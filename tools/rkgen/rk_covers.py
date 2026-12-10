# -*- coding: utf-8 -*-
"""
يولّد صور أقسام «رتب» و«التقييمات» من ChatGPT بهوية فنجان (12 صورة):
  10 أغلفة فئات  -> fj/c/<id>.webp
  2 صورة مجموعات -> fj/g/rank.webp و fj/g/hl.webp

يستخدم نفس نافذة Chrome ونفس المشغّل (tools/fenjan_runner.py) اللي استخدمناها لأغلفة الأقسام:
  1) شغّل tools/start_chrome.bat وخلّ النافذة مفتوحة (ChatGPT مسجّل دخول فيها).
  2) شغّل tools/rkgen/rk_covers.bat              -> كل الصور الناقصة
     tools/rkgen/rk_covers.bat --max 1            -> تجربة بصورة وحدة
     tools/rkgen/rk_covers.bat --only hl-anime    -> صورة وحدة باسمها (تنعاد حتى لو موجودة)
     tools/rkgen/rk_covers.bat --dry              -> يعرض القائمة بس

الصور الأصلية من ChatGPT تنحفظ في gen/rk/<id>.png، وبعدها السكربت نفسه يقصّها ويحفظها webp
في مكانها داخل fj/ ويضيف الفئات إلى قائمة الأغلفة في fj/art.js.
التقدّم في rk_covers_state.json: توقف متى ما تبي (Ctrl+C) وشغّل من جديد، والخالص ما ينعاد.
ما يشتغل منه إلا نسخة وحدة في نفس الوقت.
"""
import argparse, json, random, re, sys, time
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent            # tools/rkgen
ROOT = HERE.parents[1]                            # project folder
sys.path.insert(0, str(HERE.parent))              # tools/ (fenjan_runner.py lives there)
import fenjan_runner as fr                        # noqa: E402

fr.HERE = HERE                                    # refs are attached relative to this folder
fr.STATE = HERE / "rk_covers_state.json"
fr.LOG = HERE / "rk_covers.log"
fr.SHOTS = HERE / "screens"
RAW = ROOT / "gen" / "rk"
CHAT_KEY = "rk_covers"
LOCK = HERE / "rk_covers.lock"
REFS = ["refs/style-history.png", "refs/style-wk-football.png", "refs/style-mind-trick.png"]

STYLE = (
    "Create ONE square image (1:1) for the trivia game Fenjan, an Omani family party game. "
    "Match EXACTLY the art style of the 3 attached reference covers from the same game: bright, rich, "
    "polished digital painting like premium mobile-game key art, one big clear hero subject in the centre, "
    "warm golden cinematic light with soft glow and light rays, saturated but natural colours, a softly "
    "blurred background scene with depth, crisp detailed materials. Fenjan identity in every image: deep "
    "maroon and antique gold accents, a small touch of Omani heritage (silver filigree pattern, a brass "
    "dallah coffee pot or a small fenjan coffee cup somewhere in the scene, palm or fort far in the back) "
    "without stealing the focus. Fill the whole square, no frame, no border. "
    "ABSOLUTELY no text, no letters, no numbers, no logos, no brand marks, no real people, no famous "
    "characters from films, anime or games. The scene: "
)
FIRST = ("This chat makes covers for the game categories one by one, always in the same style as the "
         "attached references. ")

ITEMS = [
    # id, output file, scene
    ("rank", "fj/g/rank.webp",
     "a grand three-step golden winners podium on a maroon stage, a shining gold trophy on the tallest "
     "middle step, silver and bronze trophies on the lower steps, golden confetti and spotlights, "
     "blank steps with no numbers"),
    ("hl", "fj/g/hl.webp",
     "two glowing game cards facing each other on a maroon table, one with a big golden arrow pointing up "
     "and one with a big crimson arrow pointing down, a bright five-point gold star floating between them, "
     "sparkles and soft spotlights"),
    ("rk-football", "fj/c/rk-football.webp",
     "a classic football resting on top of a golden winners podium inside a floodlit stadium at night, "
     "a gold cup and medals on the lower steps, confetti in the air, the pitch glowing green"),
    ("rk-geo", "fj/c/rk-geo.webp",
     "a big antique globe on a golden podium, around it tiny models of a snowy mountain peak, a winding "
     "river and a desert dune arranged from tallest to smallest, an old map and a brass compass on the table"),
    ("rk-cars", "fj/c/rk-cars.webp",
     "three generic shiny sports cars (no brand badges) lined up on a three-step podium at a race track "
     "finish line, a chequered flag waving, golden hour light and tyre smoke"),
    ("rk-tech", "fj/c/rk-tech.webp",
     "a sleek smartphone and a laptop on a desk with glowing holographic bar charts rising from low to high "
     "above them, app-like rounded icons without logos floating around, neon blue mixed with warm gold light"),
    ("rk-movies", "fj/c/rk-movies.webp",
     "a golden film reel, a clapperboard without writing and a big box of popcorn in front of a glowing cinema "
     "screen, red velvet seats and a row of small gold trophies from big to small"),
    ("hl-anime", "fj/c/hl-anime.webp",
     "a stack of manga books with a glowing open page, cherry blossom petals swirling, a big gold rating star "
     "with up and down arrows beside it, a dreamy anime-style sunset city far behind (no characters)"),
    ("hl-movies", "fj/c/hl-movies.webp",
     "a director's chair facing a bright cinema screen showing five gold stars, popcorn and a film reel on the "
     "floor, one golden arrow pointing up and one red arrow pointing down glowing in the air"),
    ("hl-series", "fj/c/hl-series.webp",
     "a cosy living room with a big retro-modern TV glowing, a remote control and a bowl of snacks on a maroon "
     "sofa, a row of gold rating stars shining above the TV"),
    ("hl-games", "fj/c/hl-games.webp",
     "a modern game controller (no brand) floating above a stack of game boxes without titles, gold coins and "
     "sparkles bursting out, glowing up and down arrows on both sides"),
    ("hl-youtube", "fj/c/hl-youtube.webp",
     "a smartphone standing on a desk playing a video with a red rounded play-button shape on its screen "
     "(no logo), a ring light, a microphone and a notification bell, view counters drawn as glowing up-arrows"),
]


def keep_awake():
    if sys.platform == "win32":
        import ctypes
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)


def single_instance():
    """Only one copy may run (two copies would send every prompt twice)."""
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
        print("rk_covers is already running in another window. Close that one first.")
        sys.exit(1)


def finish(item_id, out_rel):
    """Crops the raw ChatGPT image to the cover size used by the site and saves it as webp."""
    from PIL import Image
    raw = RAW / f"{item_id}.png"
    if not raw.exists():
        return False
    im = Image.open(raw).convert("RGB")
    w, h = im.size
    tw, th = 402, 386                                # same size as the existing covers
    target = tw / th
    if w / h > target:                               # crop the sides
        nw = int(h * target); x = (w - nw) // 2; im = im.crop((x, 0, x + nw, h))
    else:                                            # crop top/bottom
        nh = int(w / target); y = (h - nh) // 2; im = im.crop((0, y, w, y + nh))
    im = im.resize((tw, th), Image.LANCZOS)
    out = ROOT / out_rel
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "WEBP", quality=86, method=6)
    return True


def register_covers(ids):
    """Adds the category ids to window.FJ_COVERS in fj/art.js so the site shows the new covers."""
    art = ROOT / "fj" / "art.js"
    if not art.exists():
        return
    s = art.read_text(encoding="utf-8")
    m = re.search(r"window\.FJ_COVERS=(\[.*?\]);", s, re.S)
    if not m:
        return
    cur = json.loads(m.group(1))
    add = [i for i in ids if i not in cur and (ROOT / "fj" / "c" / f"{i}.webp").exists()]
    if add:
        s = s[:m.start(1)] + json.dumps(cur + add, ensure_ascii=False) + s[m.end(1):]
        art.write_text(s, encoding="utf-8")
        fr.log(f"added to fj/art.js covers: {', '.join(add)}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=0)
    ap.add_argument("--only", default="", help="comma-separated ids to (re)make")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--retry-failed", action="store_true")
    ap.add_argument("--finish-only", action="store_true", help="only crop/convert what is already in gen/rk")
    a = ap.parse_args()

    only = [x.strip() for x in a.only.split(",") if x.strip()]
    items = [it for it in ITEMS if not only or it[0] in only]
    jobs = [{"id": i, "kind": "image", "chat": CHAT_KEY, "group": "rk_covers", "first_prefix": FIRST,
             "prompt": STYLE + scene, "out": str(RAW / f"{i}.png"), "refs": REFS, "final": out}
            for i, out, scene in items]
    st = fr.load_state()
    if a.retry_failed:
        st["failed"] = {}
    if only:                                       # explicitly asked: make them again
        for j in jobs:
            st["done"].pop(j["id"], None); st["failed"].pop(j["id"], None)
            Path(j["out"]).unlink(missing_ok=True)

    def pending():
        return [j for j in jobs if j["id"] not in st["done"] and j["id"] not in st["failed"]
                and not Path(j["out"]).exists()]

    if a.finish_only or a.dry:
        if a.dry:
            for j in pending()[: (a.max or None)]:
                print(f"{j['id']:<12} -> {j['final']}")
            print(f"\n{len(pending())} images waiting")
            return
        for j in jobs:
            if finish(j["id"], j["final"]):
                print("ok", j["final"])
        register_covers([j["id"] for j in jobs if j["final"].startswith("fj/c/")])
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
        chats = {CHAT_KEY: {"title": "", "note": "rank & ratings covers"}}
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
                    if finish(job["id"], job["final"]):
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
                        raise fr.Stop(f"{fails_row} failures in a row. See tools/rkgen/screens and rk_covers.log.")
                if pending():
                    wait = random.uniform(*fr.PAUSE)
                    fr.log(f"    pause {int(wait)} s")
                    time.sleep(wait)
        except fr.Stop as e:
            fr.log(f"STOPPED: {e}")
        except KeyboardInterrupt:
            fr.log("stopped by you (Ctrl+C). Run again to continue.")
        finally:
            register_covers([j["id"] for j in jobs if j["final"].startswith("fj/c/")])
            fr.log(f"done {len([j for j in jobs if j['id'] in st['done']])} / {len(jobs)}, failed {len(st['failed'])}")
            try:
                page.close()
            except Exception:
                pass
            lock.close()


if __name__ == "__main__":
    main()
