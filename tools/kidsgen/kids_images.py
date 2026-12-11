# -*- coding: utf-8 -*-
"""
يولّد صور «فنجان الأطفال» من حسابك في ChatGPT، بنفس نافذة Chrome ونفس المشغّل (tools/fenjan_runner.py)
اللي استخدمناها لأغلفة الفئات:

  - شعار فنجان الأطفال                  -> kids/img/logo-kids.webp
  - 9 مبانٍ لمدينة فنجان                -> kids/img/b/<القسم>.webp
  - صفحات القصص الأصلية (8 قصص)         -> kids/img/st/<القصة>-<الصفحة>.webp
  - صفحات قصص الأنبياء (بدون رسم الأنبياء) -> kids/img/st/pr-<id>-<الصفحة>.webp

طريقة التشغيل (على جهازك):
  1) شغّل tools/start_chrome.bat وخلّ النافذة مفتوحة (ChatGPT مسجّل دخول فيها).
  2) tools/kidsgen/kids_images.bat                     -> كل الصور الناقصة
     tools/kidsgen/kids_images.bat --group buildings   -> المجموعة وحدها (logo, buildings, stories, prophets)
     tools/kidsgen/kids_images.bat --only st-amana-1   -> صورة وحدة باسمها (تنعاد حتى لو موجودة)
     tools/kidsgen/kids_images.bat --max 3             -> تجربة بثلاث صور
     tools/kidsgen/kids_images.bat --dry               -> يعرض القائمة بس

التطبيق يعرض الصورة تلقائيًا أول ما تنحفظ في مكانها، وقبلها يعرض الإيموجي.
الصور الأصلية من ChatGPT تنحفظ في gen/kids/<id>.png، والتقدّم في kids_images_state.json:
توقف متى ما تبي (Ctrl+C) وشغّل من جديد، والخالص ما ينعاد. ما يشتغل منه إلا نسخة وحدة في نفس الوقت.

نصوص القصص تُقرأ من kids/data/content.js نفسه، فأي قصة جديدة تضيفها هناك يطلع لها طلب صور تلقائيًا.
"""
import argparse, json, random, re, shutil, subprocess, sys, time
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent            # tools/kidsgen
ROOT = HERE.parents[1]                            # project folder
KIDS = ROOT / "kids"
sys.path.insert(0, str(HERE.parent))              # tools/ (fenjan_runner.py lives there)
import fenjan_runner as fr                        # noqa: E402

fr.HERE = HERE                                    # refs are attached relative to this folder
fr.STATE = HERE / "kids_images_state.json"
fr.LOG = HERE / "kids_images.log"
fr.SHOTS = HERE / "screens"
RAW = ROOT / "gen" / "kids"
LOCK = HERE / "kids_images.lock"

CHAR_REFS = {"fn": ["refs/fenjan.png"], "fa": ["refs/fenjana.png"], "both": ["refs/fenjan.png", "refs/fenjana.png"]}

STYLE = (
    "Children's picture-book illustration for 'Fenjan Kids', a free Arabic learning app for children aged 3-12 in Oman. "
    "Match EXACTLY the cartoon style of the attached character references: bold clean black outlines, glossy soft cel shading, "
    "warm saturated colours, cute chibi proportions with big round eyes, friendly and joyful mood. "
    "Fenjan is a small Omani boy in a white dishdasha, an embroidered kumma cap, a red-and-gold cape and a small khanjar at the belt; "
    "Fenjana is a small Omani girl in a deep red embroidered dress and headscarf with gold details. "
    "Keep their faces, clothes and colours identical to the references in every image. "
    "Setting details are Omani when it fits (palm trees, forts, mountains, sea, old souq, dallah coffee pot). "
    "Child-safe, modest, no scary elements. ABSOLUTELY no text, no letters, no numbers, no logos, no watermark, no real people. "
)
FIRST = ("This chat makes illustrations for one children's app, one by one, always in the same style and with the same "
         "characters as the attached references. ")

BUILDINGS = {
    "school": "a cheerful little school building with a red roof, a big round clock, pencils and an alphabet-block garden in front",
    "library": "a fairy-tale library shaped like a stack of giant colourful books with a purple roof, glowing windows and a reading bench",
    "lab": "a green science lab building with a small dome telescope on top, bubbling flasks in the windows and a little rocket model",
    "deen": "a peaceful small white mosque with a turquoise dome and a minaret, palm trees, a crescent moon and soft evening light (no people)",
    "iq": "a playful golden puzzle tower built from jigsaw pieces and rubik-like cubes, a maze garden in front",
    "oman": "a mini Omani fort with round towers and a wooden door, a waving red-white-green flag, mountains and a dhow boat behind",
    "art": "a pink art studio house with a paint-palette roof, giant crayons as columns and rainbow paint splashes",
    "life": "a cosy family house next to a small supermarket and a zebra crossing with a traffic light, a little vegetable garden",
    "family": "a colourful circus-like family game tent in maroon and gold with flags, balloons and a big board game on the ground",
}
BUILDING_STYLE = ("Draw ONE building for the kids' city map, seen from a 3/4 front view, centred, filling most of a wide landscape "
                  "frame (3:2), on a soft sunny background of sky and grass, same cartoon style as the references. No characters. The building: ")

LOGO = ("Design a square app icon / logo emblem for 'Fenjan Kids': Fenjan and Fenjana (exactly as in the references) smiling and "
        "peeking out of a big golden Omani fenjan coffee cup decorated with maroon filigree, small stars and a crescent around, "
        "playful and bright, white background, no text at all.")


# ------------------------------------------------------------------ content from kids/data/content.js
def load_content():
    """Reads window.FK from kids/data/content.js (with node if installed, otherwise through the Chrome window)."""
    js = (KIDS / "data" / "content.js").read_text(encoding="utf-8")
    pick = "JSON.stringify({STORIES:FK.STORIES,PROPHETS:FK.PROPHETS})"
    if shutil.which("node"):
        code = "global.window={};" + js + ";const FK=window.FK;process.stdout.write(" + pick + ")"
        r = subprocess.run(["node", "-e", code], capture_output=True, text=True, encoding="utf-8")
        if r.returncode == 0:
            return json.loads(r.stdout)
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.connect_over_cdp(fr.CDP)
            pg = b.contexts[0].new_page()
            pg.goto("about:blank")
            pg.add_script_tag(content=js)
            data = json.loads(pg.evaluate("() => { const FK = window.FK; return " + pick + "; }"))
            pg.close()
            return data
    except Exception as e:
        print("Could not read kids/data/content.js. Install Node.js, or start tools/start_chrome.bat first.\n", e)
        sys.exit(1)


def scene_of(text):
    """A short English-free description is fine: ChatGPT understands Arabic. We pass the page text as the scene."""
    return re.sub(r"[«»]", '"', text)


def build_jobs():
    c = load_content()
    jobs = [{"id": "logo", "group": "logo", "chat": "kids_logo", "prompt": STYLE + LOGO, "refs": CHAR_REFS["both"],
             "final": "kids/img/logo-kids.webp", "size": (512, 512)}]
    for bid, scene in BUILDINGS.items():
        jobs.append({"id": f"b-{bid}", "group": "buildings", "chat": "kids_buildings",
                     "prompt": STYLE + BUILDING_STYLE + scene, "refs": CHAR_REFS["both"],
                     "final": f"kids/img/b/{bid}.webp", "size": (480, 384)})
    for s in c["STORIES"]:
        who = s.get("c", "fn")
        title = s["t"]
        for n, page in enumerate(s["p"], 1):
            if isinstance(page, dict):          # a choice page has no picture
                continue
            emoji, text = page[0], page[1]
            both = "فنجانة" in text and re.search(r"فنجان(?!ة)", text) is not None
            refs = CHAR_REFS["both"] if both else CHAR_REFS["fa" if who == "fa" else "fn"]
            prompt = (STYLE + f"Story «{title}», page {n}. Landscape 3:2 picture-book page. Illustrate this moment "
                      f"(the text is Arabic; do not write it in the image): {scene_of(text)} "
                      f"(mood hint: {emoji}). Keep the same characters, clothes and setting as the earlier pages of this story.")
            jobs.append({"id": f"st-{s['id']}-{n}", "group": "stories", "chat": f"kids_st_{s['id']}", "prompt": prompt,
                         "refs": refs, "final": f"kids/img/st/{s['id']}-{n}.webp", "size": (960, 600)})
    for pr in c["PROPHETS"]:
        for n, (emoji, text) in enumerate(pr["p"], 1):
            prompt = (STYLE.split("Fenjan is a small")[0] +
                      "IMPORTANT: this is an Islamic story for children. NEVER draw any prophet or any human face or figure: "
                      "show only places, nature, animals, objects and light (e.g. a ship on the waves, a whale in the sea, "
                      "a desert at night under the stars). Landscape 3:2. No text. "
                      f"Illustrate this moment (Arabic text, do not write it): {scene_of(text)} (hint: {emoji}).")
            jobs.append({"id": f"pr-{pr['id']}-{n}", "group": "prophets", "chat": f"kids_pr_{pr['id']}", "prompt": prompt,
                         "refs": [], "final": f"kids/img/st/pr-{pr['id']}-{n}.webp", "size": (960, 600)})
    for j in jobs:
        j.update({"kind": "image", "first_prefix": FIRST, "out": str(RAW / f"{j['id']}.png")})
    return jobs


# ------------------------------------------------------------------ helpers
def keep_awake():
    if sys.platform == "win32":
        import ctypes
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)


def single_instance():
    try:
        fh = open(LOCK, "a+")
        if sys.platform == "win32":
            import msvcrt
            msvcrt.locking(fh.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return fh
    except OSError:
        print("kids_images is already running in another window. Close that one first.")
        sys.exit(1)


def finish(job):
    """Crops the raw ChatGPT image to the size the app uses and saves it as webp in kids/img/."""
    from PIL import Image
    raw = Path(job["out"])
    if not raw.exists():
        return False
    im = Image.open(raw).convert("RGB")
    tw, th = job["size"]
    w, h = im.size
    if w / h > tw / th:
        nw = int(h * tw / th); x = (w - nw) // 2; im = im.crop((x, 0, x + nw, h))
    else:
        nh = int(w * th / tw); y = (h - nh) // 2; im = im.crop((0, y, w, y + nh))
    im = im.resize((tw, th), Image.LANCZOS)
    out = ROOT / job["final"]
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "WEBP", quality=84, method=6)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=0)
    ap.add_argument("--group", default="", help="logo, buildings, stories, prophets (comma-separated)")
    ap.add_argument("--only", default="", help="comma-separated job ids to (re)make")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--retry-failed", action="store_true")
    ap.add_argument("--finish-only", action="store_true", help="only crop/convert what is already in gen/kids")
    a = ap.parse_args()

    jobs = build_jobs()
    groups = {g.strip() for g in a.group.split(",") if g.strip()}
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    jobs = [j for j in jobs if (not groups or j["group"] in groups) and (not only or j["id"] in only)]
    st = fr.load_state()
    if a.retry_failed:
        st["failed"] = {}
    if only:
        for j in jobs:
            st["done"].pop(j["id"], None); st["failed"].pop(j["id"], None)
            Path(j["out"]).unlink(missing_ok=True)

    def pending():
        return [j for j in jobs if j["id"] not in st["done"] and j["id"] not in st["failed"]
                and not Path(j["out"]).exists() and (j["id"] == "logo" or not (ROOT / j["final"]).exists())]
    # (kids/img/logo-kids.webp starts as a copy of the family logo, so the logo is made even when that file exists)

    if a.dry:
        from collections import Counter
        q = pending()
        for j in q[: (a.max or None)]:
            print(f"{j['id']:<22} {j['group']:<10} -> {j['final']}")
        print(f"\n{len(q)} images waiting:", dict(Counter(j["group"] for j in q)))
        return
    if a.finish_only:
        for j in jobs:
            if finish(j):
                print("ok", j["final"])
        return

    lock = single_instance()
    keep_awake()
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        try:
            browser = p.chromium.connect_over_cdp(fr.CDP)
        except Exception:
            fr.log("Cannot reach Chrome. Run tools/start_chrome.bat first and keep that window open.")
            sys.exit(1)
        page = browser.contexts[0].new_page()
        page.set_default_timeout(30000)
        done_now = fails_row = limit_waits = 0
        chats = {}
        try:
            while True:
                keep_awake()
                queue = pending()
                if not queue or (a.max and done_now >= a.max):
                    break
                job = queue[0]
                fr.log(f"--> {job['id']}  ({len(queue)} left)")
                try:
                    fr.run_job(page, job, st, chats, False)
                    st["done"][job["id"]] = datetime.now().isoformat(timespec="seconds")
                    fr.save_state(st)
                    if finish(job):
                        fr.log(f"    saved {job['final']}")
                    done_now += 1
                    fails_row = limit_waits = 0
                except fr.LimitHit as e:
                    limit_waits += 1
                    if limit_waits > fr.MAX_LIMIT_WAITS:
                        raise fr.Stop("ChatGPT image limit keeps being reached. Run again later.")
                    fr.log(f"limit reached ({str(e)[:100]}). Waiting {fr.LIMIT_SLEEP // 60} min...")
                    time.sleep(fr.LIMIT_SLEEP)
                    continue
                except fr.JobFailed as e:
                    fails_row += 1
                    st["failed"][job["id"]] = str(e)[:500]
                    fr.save_state(st)
                    fr.log(f"FAIL {job['id']}: {str(e)[:200]}")
                    if fails_row >= fr.MAX_FAILS_IN_ROW:
                        raise fr.Stop(f"{fails_row} failures in a row. See tools/kidsgen/screens and kids_images.log.")
                if pending():
                    wait = random.uniform(*fr.PAUSE)
                    fr.log(f"    pause {int(wait)} s")
                    time.sleep(wait)
        except fr.Stop as e:
            fr.log(f"STOPPED: {e}")
        except KeyboardInterrupt:
            fr.log("stopped by you (Ctrl+C). Run again to continue.")
        finally:
            fr.log(f"done {len([j for j in jobs if j['id'] in st['done']])} / {len(jobs)}, failed {len(st['failed'])}")
            try:
                page.close()
            except Exception:
                pass
            lock.close()


if __name__ == "__main__":
    main()
