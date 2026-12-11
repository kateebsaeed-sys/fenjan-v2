# -*- coding: utf-8 -*-
"""
Fenjan image runner: sends the jobs in jobs.json to ChatGPT one by one, in the Chrome
window opened by start_chrome.bat, and saves every result.

  run.bat                 -> runs all remaining jobs (stops by itself when something is wrong)
  run.bat --max 10        -> at most 10 jobs this time
  run.bat --only trick    -> one group only (characters, trick, covers, football, english, questions, answers)
  run.bat --dry           -> shows what it would do, sends nothing

Progress is kept in state.json, so you can stop (Ctrl+C) and run again: finished jobs are skipped.
Everything is written to run.log.
"""
import argparse, base64, json, random, re, sys, time
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
JOBS = HERE / "jobs.json"
STATE = HERE / "state.json"
LOG = HERE / "run.log"
SHOTS = HERE / "screens"

CDP = "http://127.0.0.1:9222"
HOME = "https://chatgpt.com/"
PROJECT = "https://chatgpt.com/g/g-p-6b0c1fb703a081919293583ad03abbbe/project"  # new chats go into the «لعبة فنجان» project

PAUSE = (70, 150)          # seconds between jobs (random) — keeps the pace human
IMAGE_TIMEOUT = 420        # seconds to wait for one image
TEXT_TIMEOUT = 600         # seconds to wait for a long text answer
LIMIT_SLEEP = 45 * 60      # when ChatGPT says the image limit is reached
MAX_LIMIT_WAITS = 4        # after that many waits in a row, stop
MAX_FAILS_IN_ROW = 3       # stop after this many failures in a row (probably the page changed)

# ChatGPT changes its page often. If the runner stops with "selector", these are the lines to fix.
SEL = {
    "box": ['div.ProseMirror[contenteditable="true"]', '#prompt-textarea', '[role="textbox"][contenteditable="true"]', "textarea"],
    "send": ['button[aria-label*="Send"]', '[data-testid="send-button"]', 'button[aria-label*="إرسال"]'],
    "stop": ['button[aria-label*="Stop"]', '[data-testid="stop-button"]', 'button[aria-label*="إيقاف"]'],
    "file": ['input[type="file"][accept="image/*"]:not([capture])', 'input[type="file"][accept*="image"]:not([capture])', 'input[type="file"]:not([capture])'],
    "gen_img": ['button[data-testid="generated-image-preview"] img', 'img[alt^="Generated image"]'],
    "response": ['[data-response-body]', '[data-message-author-role="assistant"]'],
    "turn_busy": ['[data-talvt-turn-state]:not([data-talvt-turn-state="complete"])'],
    "attach_busy": ['[role="progressbar"]', '[aria-busy="true"]'],
}
CHALLENGE = re.compile(r"verify you are human|are you a robot|unusual activity|تحقق من أنك|challenges\.cloudflare", re.I)
LIMITED = re.compile(r"(hit|reached).{0,40}limit|limit.{0,40}(image|generation)|try again (later|in)|rate limit|وصلت.{0,20}الحد|الحد الأقصى", re.I)
LOGGED_OUT = re.compile(r"/auth/|login|log-in", re.I)


def log(msg):
    line = f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {msg}"
    print(line, flush=True)
    with LOG.open("a", encoding="utf-8") as f:
        f.write(line + "\n")


class Stop(Exception):
    """Stops the whole run; the message tells the user what to do."""


def load_state():
    if STATE.exists():
        return json.loads(STATE.read_text(encoding="utf-8"))
    return {"done": {}, "failed": {}, "chat_urls": {}, "spawned": []}


def save_state(st):
    tmp = STATE.with_suffix(".tmp")
    tmp.write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(STATE)


def first(page, key, timeout=8000, state="visible"):
    """The first selector of SEL[key] that is on the page."""
    end = time.time() + timeout / 1000
    while time.time() < end:
        for s in SEL[key]:
            loc = page.locator(s)
            try:
                n = loc.count()
            except Exception:
                n = 0
            if n:
                cand = loc.last if key in ("gen_img", "response") else loc.first
                if state != "visible" or cand.is_visible():
                    return cand
        time.sleep(0.4)
    return None


def count(page, key):
    for s in SEL[key]:
        try:
            n = page.locator(s).count()
        except Exception:
            n = 0
        if n:
            return n
    return 0


def screenshot(page, name):
    SHOTS.mkdir(exist_ok=True)
    p = SHOTS / f"{datetime.now():%m%d-%H%M%S}-{name}.png"
    try:
        page.screenshot(path=str(p))
    except Exception:
        pass
    return p


def check_page(page):
    if LOGGED_OUT.search(page.url) and "chatgpt.com/c/" not in page.url:
        raise Stop("ChatGPT is not signed in in this window. Sign in in the Chrome window, then run again.")
    try:
        body = page.inner_text("body", timeout=3000)[:20000]
    except Exception:
        body = ""
    if CHALLENGE.search(body) or page.locator('iframe[src*="challenges.cloudflare"]').count():
        screenshot(page, "challenge")
        raise Stop("ChatGPT is asking to verify you are human. Do it yourself in the Chrome window, then run again.")
    return body


# ------------------------------------------------------------------ chats
def open_chat(page, st, key, chats, dry):
    """Opens the chat for this job. Returns True when it is a brand-new chat."""
    url = st["chat_urls"].get(key)
    if url:
        page.goto(url, wait_until="domcontentloaded")
        time.sleep(4)
        return False
    title = (chats.get(key) or {}).get("title")
    if title:
        found = find_chat_by_title(page, title)
        if found:
            st["chat_urls"][key] = found
            if not dry:
                save_state(st)
            log(f"chat «{title}» found: {found}")
            return False
        log(f"chat «{title}» not found, starting a new one")
    page.goto(PROJECT, wait_until="domcontentloaded")
    time.sleep(5)
    if not first(page, "box", 15000):
        page.goto(HOME, wait_until="domcontentloaded")
        time.sleep(5)
    return True


def find_chat_by_title(page, title):
    page.goto(HOME, wait_until="domcontentloaded")
    time.sleep(4)
    page.keyboard.press("Control+k")
    time.sleep(1.5)
    page.keyboard.type(title, delay=40)
    time.sleep(3)
    for a in page.locator('[role="dialog"] a').all():
        try:
            txt = a.inner_text().strip()
        except Exception:
            continue
        if txt.startswith(title):
            a.click()
            for _ in range(20):
                time.sleep(1)
                if "/c/" in page.url:
                    return page.url.split("?")[0]
            break
    page.keyboard.press("Escape")
    return None


# ------------------------------------------------------------------ sending
def attach(page, files):
    if not files:
        return
    inp = first(page, "file", 10000, state="attached")
    if not inp:
        raise Stop("selector: could not find the upload button (SEL['file']).")
    inp.set_input_files([str(HERE / f) for f in files])
    time.sleep(3)
    end = time.time() + 90
    while time.time() < end and count(page, "attach_busy"):
        time.sleep(1)
    time.sleep(2)


def send(page, text):
    box = first(page, "box", 20000)
    if not box:
        raise Stop("selector: could not find the message box (SEL['box']).")
    box.click()
    time.sleep(0.5)
    # paste the whole prompt at once (typing 2000 characters is slow and can trigger shortcuts)
    box.fill(text)
    time.sleep(1)
    btn = first(page, "send", 8000)
    if btn and btn.is_enabled():
        btn.click()
    else:
        page.keyboard.press("Enter")
    time.sleep(3)


RESP_IDS = "() => [...document.querySelectorAll('[data-response-body]')].map(e => e.getAttribute('data-response-body'))"


def response_ids(page):
    try:
        return set(page.evaluate(RESP_IDS))
    except Exception:
        return set()


def new_response(page, before):
    """The answer that appeared after sending (falls back to the last answer on the page)."""
    ids = [i for i in (page.evaluate(RESP_IDS) or []) if i not in before]
    if ids:
        return page.locator(f'[data-response-body="{ids[-1]}"]').last
    return first(page, "response", 1500, state="attached")


def wait_done(page, timeout, want_image, before):
    """Waits until ChatGPT finished answering. Returns (ok, reply_text, answer_locator)."""
    end = time.time() + timeout
    last_txt, stable, resp = "", 0, None
    time.sleep(8)
    while time.time() < end:
        check_page(page)
        busy = count(page, "stop") or count(page, "turn_busy")
        resp = new_response(page, before)
        txt = ""
        if resp:
            try:
                txt = resp.inner_text(timeout=3000)
            except Exception:
                txt = ""
        if want_image and resp and not busy:
            imgs = [i for i in resp.locator("img").all() if (i.get_attribute("alt") or "").startswith("Generated image")]
            if imgs and page.evaluate("i => i.complete && i.naturalWidth > 200", imgs[-1].element_handle()):
                return True, txt, imgs[-1]
        if not want_image and not busy and txt:
            stable = stable + 1 if txt == last_txt else 0
            if stable >= 3:
                return True, txt, resp
        if not busy and txt and LIMITED.search(txt[-600:]):
            return False, txt, resp
        # a short UI word like "Edit" under a picture that is still drawing is not a text-only answer
        if not busy and want_image and txt and len(txt.strip()) > 25 and txt == last_txt:
            stable += 1
            if stable >= 8:          # finished with text only (refusal, question, error)
                return False, txt, resp
        last_txt = txt
        time.sleep(4)
    return False, last_txt, resp


def save_image(page, img, out):
    data = page.evaluate("""async i => {
        const b = await fetch(i.currentSrc || i.src).then(r => r.blob());
        return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); });
    }""", img.element_handle())
    raw = base64.b64decode(data.split(",", 1)[1])
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(raw)
    return len(raw)


def code_blocks(resp):
    if not resp:
        return []
    return [c.strip() for c in resp.locator("pre").all_inner_texts() if c.strip()]


# ------------------------------------------------------------------ jobs
def run_job(page, job, st, chats, dry):
    out = Path(job["out"])
    new_chat = open_chat(page, st, job["chat"], chats, dry)
    check_page(page)
    prompt = job["prompt"]
    if new_chat and job.get("first_prefix"):
        prompt = job["first_prefix"] + prompt
    refs = job.get("refs") or []
    attach(page, refs)
    before = response_ids(page)
    send(page, prompt)
    if new_chat:
        for _ in range(30):
            if "/c/" in page.url:
                st["chat_urls"][job["chat"]] = page.url.split("?")[0]
                save_state(st)
                break
            time.sleep(1)

    if job["kind"] == "image":
        ok, txt, img = wait_done(page, IMAGE_TIMEOUT, True, before)
        if not ok:
            if LIMITED.search(txt[-600:] or ""):
                raise LimitHit(txt[-300:])
            screenshot(page, job["id"])
            raise JobFailed(txt[-400:] or "no image after waiting")
        n = save_image(page, img, out)
        log(f"OK  {job['id']} -> {out} ({n // 1024} KB)")
        return

    # text job (question table) with follow-ups
    ok, txt, resp = wait_done(page, TEXT_TIMEOUT, False, before)
    if not ok:
        if LIMITED.search(txt[-600:] or ""):
            raise LimitHit(txt[-300:])
        raise JobFailed(txt[-400:] or "no answer")
    blocks = code_blocks(resp)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(("\n\n".join(blocks) if blocks else txt), encoding="utf-8")
    log(f"OK  {job['id']} -> {out}")
    for fu in job.get("followups", []):
        time.sleep(random.uniform(20, 40))
        before = response_ids(page)
        send(page, fu["prompt"])
        ok, txt, resp = wait_done(page, TEXT_TIMEOUT, False, before)
        if not ok:
            raise JobFailed("follow-up: " + (txt[-300:] or "no answer"))
        blocks = code_blocks(resp)
        fo = Path(fu["out"])
        fo.write_text(("\n\n".join(blocks) if blocks else txt), encoding="utf-8")
        log(f"    follow-up saved -> {fo}")
        sp = fu.get("spawn")
        if sp and blocks:
            for n, b in enumerate(blocks, 1):
                jid = sp["name"].format(n=n)
                st["spawned"].append({"id": jid, "kind": "image", "chat": sp["chat"], "group": "answers",
                                      "first_prefix": sp.get("first_prefix", ""), "prompt": b,
                                      "out": sp["out"].format(n=n)})
            save_state(st)
            log(f"    {len(blocks)} answer-photo grids added to the queue")


class LimitHit(Exception):
    pass


class JobFailed(Exception):
    pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=0, help="at most this many jobs this run")
    ap.add_argument("--only", default="", help="comma-separated groups")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--retry-failed", action="store_true", help="try the failed jobs again")
    a = ap.parse_args()

    data = json.loads(JOBS.read_text(encoding="utf-8"))
    st = load_state()
    if a.retry_failed:
        st["failed"] = {}
    only = {g.strip() for g in a.only.split(",") if g.strip()}

    def pending():
        q = [j for j in data["jobs"] + st["spawned"]
             if j["id"] not in st["done"] and j["id"] not in st["failed"] and (not only or j.get("group") in only)]
        return [j for j in q if j["kind"] == "text" or not Path(j["out"]).exists()]

    if a.dry:
        from collections import Counter
        q = pending()
        for j in q[: (a.max or len(q))]:
            print(f"{j['id']:<22} {j['group']:<11} {j['chat']:<11} -> {j['out']}")
        print(f"\n{len(q)} jobs waiting:", dict(Counter(j['group'] for j in q)))
        return

    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try:
            browser = p.chromium.connect_over_cdp(CDP)
        except Exception:
            log("Cannot reach Chrome. Open it with start_chrome.bat first (and keep that window open).")
            sys.exit(1)
        ctx = browser.contexts[0]
        page = ctx.new_page()
        page.set_default_timeout(30000)
        done_now, fails_row, limit_waits = 0, 0, 0
        try:
            while True:
                queue = pending()
                if not queue or (a.max and done_now >= a.max):
                    break
                job = queue[0]
                log(f"--> {job['id']}  ({len(queue)} left)")
                try:
                    run_job(page, job, st, data["chats"], False)
                    st["done"][job["id"]] = datetime.now().isoformat(timespec="seconds")
                    save_state(st)
                    done_now += 1
                    fails_row, limit_waits = 0, 0
                except LimitHit as e:
                    limit_waits += 1
                    if limit_waits > MAX_LIMIT_WAITS:
                        raise Stop("ChatGPT keeps saying the limit is reached. Run again later (tomorrow).")
                    log(f"limit reached ({str(e)[:120]}). Waiting {LIMIT_SLEEP // 60} minutes…")
                    time.sleep(LIMIT_SLEEP)
                    continue
                except JobFailed as e:
                    fails_row += 1
                    st["failed"][job["id"]] = str(e)[:500]
                    save_state(st)
                    log(f"FAIL {job['id']}: {str(e)[:200]}")
                    if fails_row >= MAX_FAILS_IN_ROW:
                        raise Stop(f"{fails_row} failures in a row. Look at the screens folder and run.log.")
                wait = random.uniform(*PAUSE)
                log(f"    pause {int(wait)} s")
                time.sleep(wait)
        except Stop as e:
            log(f"STOPPED: {e}")
        except KeyboardInterrupt:
            log("stopped by you (Ctrl+C). Run again to continue.")
        finally:
            total = len(data["jobs"]) + len(st["spawned"])
            log(f"done {len(st['done'])} / {total}, failed {len(st['failed'])}")
            try:
                page.close()
            except Exception:
                pass


if __name__ == "__main__":
    main()
