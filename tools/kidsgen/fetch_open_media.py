# -*- coding: utf-8 -*-
"""
يجلب صورًا وقصصًا مصورة للأطفال من مصادر مفتوحة الترخيص فقط، ويحفظ مع كل ملف صاحبه ورخصته:

  stories   قصص عربية مصورة من StoryWeaver (Pratham Books) — كلها CC BY 4.0
  images    صور من Openverse (فليكر وويكيميديا ومتاحف…) بفلتر رخص الاستخدام التجاري والتعديل
  commons   صور من Wikimedia Commons مباشرة (معالم عُمان، حيوانات، …)

الاستخدام (من مجلد المشروع أو بالنقر على fetch_open_media.bat):
  python tools/kidsgen/fetch_open_media.py stories --max 40              # 40 قصة عربية (المستويات 1–3)
  python tools/kidsgen/fetch_open_media.py stories --level 1 --max 20
  python tools/kidsgen/fetch_open_media.py images  --topics oman_animals,space
  python tools/kidsgen/fetch_open_media.py commons --q "Nizwa Fort" --max 6
  python tools/kidsgen/fetch_open_media.py all                           # الكل بالإعدادات الافتراضية
  python tools/kidsgen/fetch_open_media.py probe                         # يفحص روابط StoryWeaver ويطبع ما وجده
  python tools/kidsgen/fetch_open_media.py web --q "قصة الأرنب والسلحفاة مصورة" --max 12 --topic stories_web
  python tools/kidsgen/fetch_open_media.py web --batch                   # كل عمليات البحث في sources.json ← image_searches
  python tools/kidsgen/fetch_open_media.py page "https://…/قصة"          # يحوّل صفحة قصة من أي موقع إلى قصة في التطبيق

web و page يجلبان من أي موقع في الإنترنت. كل ملف يُحفظ معه رابط مصدره في kids/media/credits.json
مع الحالة "license": "needs-permission"، حتى تعرف من أين جاء وتراسل صاحبه للترخيص.

بعد الانتهاء يشغّل build_media.py تلقائيًا ليظهر المحتوى في التطبيق (قسم «قصص من العالم»).
"""
import argparse, hashlib, html, json, re, sys, time
from pathlib import Path
from urllib.parse import quote, urlencode

import requests

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MEDIA = ROOT / "kids" / "media"
CREDITS = MEDIA / "credits.json"
UA = {"User-Agent": "FenjanKids/1.0 (free kids learning app; https://github.com/kateebsaeed-sys/fenjan-v2)"}
S = requests.Session(); S.headers.update(UA)

SW = "https://storyweaver.org.in"
SW_LICENSE = "CC BY 4.0"
SW_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"
FREE_LICENSES = {"cc0", "pdm", "by", "by-sa"}          # allows commercial use and changes (with credit)

TOPICS = {   # Openverse queries per app section (English queries return far more results)
    "oman_animals": ["arabian oryx", "green sea turtle", "dromedary camel", "falcon bird", "dolphin"],
    "oman_places": ["Nizwa fort", "Muscat Oman", "Wahiba sands", "Jebel Akhdar", "Musandam fjord", "Sur dhow"],
    "space": ["planet saturn", "full moon", "milky way", "astronaut"],
    "animals": ["elephant", "giraffe", "lion cub", "honey bee", "octopus", "coral reef fish"],
    "plants": ["date palm", "seedling sprout", "sunflower", "lemon tree"],
    "weather": ["rainbow sky", "rain clouds", "desert sandstorm"],
}


def log(*a):
    print(*a, flush=True)


def load_credits():
    if CREDITS.exists():
        return json.loads(CREDITS.read_text(encoding="utf-8"))
    return {"stories": {}, "images": {}}


def save_credits(c):
    """Merges with what is on disk first, so two runs at the same time don't erase each other's entries."""
    MEDIA.mkdir(parents=True, exist_ok=True)
    if CREDITS.exists():
        try:
            disk = json.loads(CREDITS.read_text(encoding="utf-8"))
            for k in ("stories", "images"):
                merged = dict(disk.get(k, {})); merged.update(c.get(k, {})); c[k] = merged
        except Exception:
            pass
    tmp = CREDITS.with_suffix(".tmp")
    tmp.write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(CREDITS)


def get_json(url, **kw):
    for attempt in range(3):
        try:
            r = S.get(url, timeout=30, **kw)
            if r.status_code == 429:
                time.sleep(10 * (attempt + 1)); continue
            if r.ok and "json" in r.headers.get("content-type", ""):
                return r.json()
            return None
        except requests.RequestException:
            time.sleep(3)
    return None


def download(url, out, max_mb=15):
    out = Path(out)
    if out.exists() and out.stat().st_size > 0:
        return True
    try:
        with S.get(url, timeout=60, stream=True) as r:
            if not r.ok:
                return False
            out.parent.mkdir(parents=True, exist_ok=True)
            n = 0
            with open(out, "wb") as f:
                for chunk in r.iter_content(65536):
                    n += len(chunk)
                    if n > max_mb * 1024 * 1024:
                        f.close(); out.unlink(missing_ok=True); return False
                    f.write(chunk)
        return to_webp(out)
    except requests.RequestException:
        return False


def to_webp(path, max_side=1000):
    """Shrinks big pictures so the site stays fast on weak connections."""
    try:
        from PIL import Image
        im = Image.open(path)
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
        im.thumbnail((max_side, max_side))
        im.save(path, "WEBP", quality=82, method=6)
        return True
    except Exception:
        return path.exists()


def names(lst):
    return "، ".join(x.get("name", "") for x in (lst or []) if isinstance(x, dict) and x.get("name"))


def clean_text(t):
    t = re.sub(r"<br\s*/?>", "\n", t or "", flags=re.I)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"[ \t]+", " ", html.unescape(t)).strip()


# ------------------------------------------------------------------ StoryWeaver
def sw_search(level, page, per=24):
    q = [("languages[]", "Arabic"), ("page", page), ("per_page", per)]
    if level:
        q.append(("levels[]", str(level)))
    return get_json(f"{SW}/api/v1/books-search?" + urlencode(q))


def find_pages(obj):
    """Looks through any JSON answer for a list of pages that have text and/or a picture."""
    best = []
    def walk(o):
        nonlocal best
        if isinstance(o, list) and len(o) >= 2 and all(isinstance(x, dict) for x in o):
            pages = []
            for x in o:
                flat = json.dumps(x, ensure_ascii=False)
                imgs = re.findall(r'https?://[^"\\]+?\.(?:jpe?g|png|webp)', flat)
                txt = ""
                for k in ("content", "text", "html", "page_content", "pageContent", "body"):
                    if isinstance(x.get(k), str):
                        txt = clean_text(x[k]); break
                if imgs or txt:
                    pages.append({"img": max(imgs, key=lambda u: ("size7" in u, "size6" in u, len(u))) if imgs else "", "text": txt})
            if len(pages) > len(best):
                best = pages
        if isinstance(o, dict):
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(obj)
    return best


_BR = {}


def browser_get(url):
    """GET through the Fenjan Chrome window (tools/start_chrome.bat), so the user's StoryWeaver sign-in is used."""
    try:
        if "page" not in _BR:
            from playwright.sync_api import sync_playwright
            _BR["pw"] = sync_playwright().start()
            b = _BR["pw"].chromium.connect_over_cdp("http://127.0.0.1:9222")
            _BR["page"] = b.contexts[0].new_page()
            _BR["page"].goto(SW + "/", wait_until="domcontentloaded")
        st, txt = _BR["page"].evaluate("async u => { const r = await fetch(u, {credentials: 'include', headers: {Accept: 'application/json'}}); return [r.status, await r.text()]; }", url)
        if st == 401 and not _BR.get("warned"):
            _BR["warned"] = 1
            log("\n*** StoryWeaver needs a sign-in to give story pages. Sign in (free) at storyweaver.org.in in the Fenjan Chrome window, then run again. ***\n")
        return json.loads(txt) if st == 200 else None
    except Exception as e:
        if not _BR.get("nochrome"):
            _BR["nochrome"] = 1
            log(f"(Chrome window not reachable: {str(e)[:80]}. Run tools/start_chrome.bat to get story pages.)")
        return None


def sw_pages(book):
    """Tries the StoryWeaver endpoints that return a story's pages. Returns [] when none answers."""
    slug, sid = book.get("slug", ""), book.get("id", "")
    url = f"{SW}/api/v1/stories/{slug}/read"
    for j in (get_json(url), None if _BR.get("nochrome") else browser_get(url)):
        if j:
            pages = find_pages(j)
            if pages:
                return pages
    return []


def cover_url(book):
    ci = book.get("coverImage") or {}
    sizes = sorted((x for x in ci.get("sizes") or [] if isinstance(x, dict) and x.get("url")), key=lambda x: x.get("width", 0))
    for x in sizes:
        if x.get("width", 0) >= 500:
            return x["url"]
    return sizes[-1]["url"] if sizes else ci.get("url")


def fetch_stories(max_n=30, level=0):
    cr = load_credits()
    got, page = 0, 1
    levels = [level] if level else [1, 2, 3]
    for lv in levels:
        page = 1
        while got < max_n:
            res = sw_search(lv, page)
            data = (res or {}).get("data") or []
            if not data:
                break
            for b in data:
                if got >= max_n:
                    break
                slug = b.get("slug")
                if not slug or (slug in cr["stories"] and cr["stories"][slug].get("pages")):
                    continue
                d = MEDIA / "stories" / slug
                log(f"[story L{lv}] {b.get('title')}  ({slug})")
                cov = cover_url(b)
                if cov:
                    download(cov, d / "cover.webp")
                pages = sw_pages(b)
                saved = []
                for n, pg in enumerate(pages, 1):
                    item = {"text": pg["text"]}
                    if pg["img"] and download(pg["img"], d / f"p{n:02d}.webp"):
                        item["img"] = f"media/stories/{slug}/p{n:02d}.webp"
                    saved.append(item)
                credit = (f"«{b.get('title')}» — تأليف: {names(b.get('authors'))}، رسم: {names(b.get('illustrators'))}"
                          + (f"، النص الأصلي: {names(b.get('original_authors'))}" if b.get("original_authors") else "")
                          + f"، نشر: {(b.get('publisher') or {}).get('name', 'StoryWeaver')}. {SW_LICENSE} عبر StoryWeaver.")
                cr["stories"][slug] = {
                    "id": str(b.get("id")), "title": b.get("title"), "level": b.get("level"), "desc": b.get("description"),
                    "cover": f"media/stories/{slug}/cover.webp" if (d / "cover.webp").exists() else "",
                    "pages": saved, "url": f"{SW}/stories/{slug}", "license": SW_LICENSE, "license_url": SW_LICENSE_URL,
                    "credit": credit, "source": "StoryWeaver"}
                save_credits(cr)
                got += 1
                log(f"    {len(saved)} pages" if saved else "    pages not available from the API: the app will open the story on StoryWeaver")
                time.sleep(1.5)
            page += 1
        if got >= max_n:
            break
    log(f"stories saved this run: {got}")


def probe():
    res = sw_search(1, 1, 2)
    if not res:
        log("StoryWeaver search did not answer."); return
    b = res["data"][0]
    log("search ok:", b["title"], b["slug"])
    for url in (f"{SW}/api/v1/stories/{b['slug']}", f"{SW}/api/v1/stories/{b['id']}", f"{SW}/api/v1/stories/{b['slug']}/read",
                f"{SW}/api/v1/books/{b['slug']}", f"{SW}/api/v1/stories/{b['id']}/pages"):
        r = S.get(url, timeout=30)
        log(r.status_code, url, r.headers.get("content-type", ""), (len(find_pages(r.json())) if "json" in r.headers.get("content-type", "") else ""))


# ------------------------------------------------------------------ Openverse
def fetch_openverse(topics, per_query=4):
    cr = load_credits()
    for topic in topics:
        for q in TOPICS.get(topic, [topic]):
            j = get_json("https://api.openverse.org/v1/images/?" + urlencode(
                {"q": q, "license": ",".join(sorted(FREE_LICENSES - {"pdm"})), "license_type": "commercial,modification",
                 "page_size": 20, "mature": "false"}))
            n = 0
            for it in (j or {}).get("results", []):
                if n >= per_query:
                    break
                if (it.get("license") or "").lower() not in FREE_LICENSES or not it.get("url"):
                    continue
                key = "ov-" + it["id"]
                if key in cr["images"]:
                    continue
                fn = f"{re.sub(r'[^a-z0-9]+', '-', q.lower()).strip('-')}-{it['id'][:8]}.webp"
                out = MEDIA / "img" / topic / fn
                if download(it["url"], out):
                    cr["images"][key] = {"file": f"media/img/{topic}/{fn}", "topic": topic, "query": q, "title": it.get("title"),
                                         "creator": it.get("creator"), "license": f"CC {it['license'].upper()} {it.get('license_version') or ''}".strip(),
                                         "license_url": it.get("license_url"), "source": it.get("foreign_landing_url"),
                                         "attribution": it.get("attribution")}
                    n += 1
                    log(f"[img] {topic}: {it.get('title')!s:.50} — {it.get('creator')} ({it['license']})")
                time.sleep(.5)
            save_credits(cr)


# ------------------------------------------------------------------ any website (web image search + story pages)
BLOCK = ("alamy", "shutterstock", "dreamstime", "123rf", "istockphoto", "gettyimages", "depositphotos", "vectorstock")


def fetch_web(query, max_n=12, topic="web"):
    """Image search on the whole web (DuckDuckGo). Skips stock sites that stamp watermarks."""
    from ddgs import DDGS
    cr = load_credits()
    with DDGS() as d:
        try:
            res = list(d.images(query, max_results=max_n * 3, safesearch="on"))
        except Exception as e:
            log("search failed:", e); return
    n = 0
    for r in res:
        if n >= max_n:
            break
        url = r.get("image") or ""
        if not url or any(b in (url + " " + r.get("url", "")).lower() for b in BLOCK):
            continue
        key = "web-" + hashlib.md5(url.encode()).hexdigest()[:12]
        if key in cr["images"]:
            continue
        base = re.sub(r"[^0-9A-Za-z\u0600-\u06FF]+", "-", query)[:40].strip("-")
        fn = base + "-" + key[4:12] + ".webp"
        if download(url, MEDIA / "img" / topic / fn):
            cr["images"][key] = {"file": f"media/img/{topic}/{fn}", "topic": topic, "query": query, "title": r.get("title"),
                                 "creator": r.get("source") or "", "license": "needs-permission", "source": r.get("url"), "image_url": url}
            n += 1
            log(f"[web] {topic}: {str(r.get('title'))[:60]}  ({r.get('url', '')[:60]})")
        time.sleep(.4)
    save_credits(cr)
    log(f"[web] «{query}»: {n} images")


def fetch_page(url, title=""):
    """Turns a story page from any website into a story in the app: its big pictures + its paragraphs, in order."""
    from html.parser import HTMLParser
    from urllib.parse import urljoin
    r = S.get(url, timeout=40)
    r.encoding = r.apparent_encoding or "utf-8"

    class P(HTMLParser):
        def __init__(self):
            super().__init__(); self.items = []; self.skip = 0; self.buf = None; self.title = ""; self.in_title = False
        def handle_starttag(self, tag, a):
            a = dict(a)
            if tag in ("script", "style", "nav", "footer", "header", "aside", "form"):
                self.skip += 1
            if self.skip:
                return
            if tag == "title":
                self.in_title = True
            if tag == "img":
                src = a.get("data-src") or a.get("data-lazy-src") or a.get("src") or ""
                if src and not src.startswith("data:") and not re.search(r"logo|icon|avatar|sprite|ads?[/_-]|banner|emoji", src, re.I):
                    self.items.append(("img", urljoin(url, src)))
            if tag in ("p", "h2", "h3", "li"):
                self.buf = []
        def handle_endtag(self, tag):
            if tag in ("script", "style", "nav", "footer", "header", "aside", "form") and self.skip:
                self.skip -= 1
            if tag == "title":
                self.in_title = False
            if tag in ("p", "h2", "h3", "li") and self.buf is not None:
                t = re.sub(r"\s+", " ", "".join(self.buf)).strip()
                if len(t) > 15:
                    self.items.append(("text", t))
                self.buf = None
        def handle_data(self, d):
            if self.in_title:
                self.title += d
            if self.buf is not None and not self.skip:
                self.buf.append(d)

    ps = P(); ps.feed(r.text)
    slug = "web-" + hashlib.md5(url.encode()).hexdigest()[:10]
    d = MEDIA / "stories" / slug
    pages, cur = [], {"text": "", "img": ""}
    for kind, val in ps.items:
        if kind == "img":
            if cur["img"] or cur["text"]:
                pages.append(cur); cur = {"text": "", "img": ""}
            n = len(pages) + 1
            if download(val, d / f"p{n:02d}.webp"):
                from PIL import Image
                try:
                    w, h = Image.open(d / f"p{n:02d}.webp").size
                except Exception:
                    w = h = 0
                if w >= 250 and h >= 180:
                    cur["img"] = f"media/stories/{slug}/p{n:02d}.webp"
                else:
                    (d / f"p{n:02d}.webp").unlink(missing_ok=True)
        else:
            cur["text"] = (cur["text"] + "\n" + val).strip() if len(cur["text"]) < 260 else cur["text"]
            if len(cur["text"]) >= 260:
                pages.append(cur); cur = {"text": "", "img": ""}
    if cur["img"] or cur["text"]:
        pages.append(cur)
    pages = [p for p in pages if p["img"] or p["text"]][:40]
    if not pages:
        log("no pictures or paragraphs found on that page"); return
    cr = load_credits()
    t = title or html.unescape(ps.title).split("|")[0].split(" - ")[0].strip() or url
    first_img = next((p["img"] for p in pages if p["img"]), "")
    cr["stories"][slug] = {"id": slug, "title": t, "level": "", "cover": first_img, "pages": pages, "url": url,
                           "license": "needs-permission", "credit": f"المصدر: {url}", "source": url}
    save_credits(cr)
    log(f"[page] «{t}»: {len(pages)} pages, {sum(1 for p in pages if p['img'])} pictures")


# ------------------------------------------------------------------ Wikimedia Commons
def fetch_commons(query, max_n=6, topic="commons"):
    cr = load_credits()
    j = get_json("https://commons.wikimedia.org/w/api.php?" + urlencode({
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrsearch": f"{query} filetype:bitmap",
        "gsrlimit": max_n * 3, "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": 1000}))
    n = 0
    for pg in sorted(((j or {}).get("query") or {}).get("pages", {}).values(), key=lambda p: p.get("index", 0)):
        if n >= max_n:
            break
        ii = (pg.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "")
        if not lic or re.search(r"fair use|non-free|NC", lic, re.I):
            continue
        key = "wm-" + str(pg.get("pageid"))
        if key in cr["images"]:
            continue
        fn = re.sub(r"[^A-Za-z0-9]+", "-", pg["title"].split(":", 1)[-1].rsplit(".", 1)[0])[:60].strip("-") + ".webp"
        out = MEDIA / "img" / topic / fn
        if download(ii.get("thumburl") or ii.get("url"), out):
            artist = clean_text((meta.get("Artist") or {}).get("value", ""))
            cr["images"][key] = {"file": f"media/img/{topic}/{fn}", "topic": topic, "query": query, "title": pg["title"],
                                 "creator": artist, "license": lic, "license_url": (meta.get("LicenseUrl") or {}).get("value"),
                                 "source": ii.get("descriptionurl")}
            n += 1
            log(f"[commons] {pg['title']} — {artist} ({lic})")
        time.sleep(.5)
    save_credits(cr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["stories", "images", "commons", "web", "page", "all", "probe"])
    ap.add_argument("link", nargs="?")
    ap.add_argument("--title", default="")
    ap.add_argument("--batch", action="store_true", help="web: run every search in sources.json -> image_searches")
    ap.add_argument("--max", type=int, default=30)
    ap.add_argument("--level", type=int, default=0)
    ap.add_argument("--topics", default=",".join(TOPICS))
    ap.add_argument("--q", default="")
    ap.add_argument("--topic", default="commons")
    a = ap.parse_args()
    if a.what == "probe":
        return probe()
    if a.what in ("stories", "all"):
        fetch_stories(a.max, a.level)
    if a.what in ("images", "all"):
        fetch_openverse([t.strip() for t in a.topics.split(",") if t.strip()])
    if a.what == "commons":
        if not a.q:
            sys.exit("--q is needed, e.g. --q \"Nizwa Fort\"")
        fetch_commons(a.q, a.max, a.topic)
    if a.what == "web":
        if a.batch:
            src = json.loads((HERE / "sources.json").read_text(encoding="utf-8"))
            for it in src.get("image_searches", []):
                fetch_web(it["q"], it.get("max", 10), it.get("topic", "web"))
        elif a.q:
            fetch_web(a.q, a.max if a.max != 30 else 12, a.topic if a.topic != "commons" else "web")
        else:
            sys.exit('--q "…" or --batch is needed')
    if a.what == "page":
        if not a.link:
            sys.exit("usage: fetch_open_media.py page <url> [--title \"…\"]")
        fetch_page(a.link, a.title)
    if a.what == "all":
        for q in ["Nizwa Fort", "Bahla Fort", "Sultan Qaboos Grand Mosque", "Ras al Jinz turtle", "Arabian oryx"]:
            fetch_commons(q, 3, "oman_places")
    import build_media
    build_media.main()


if __name__ == "__main__":
    sys.path.insert(0, str(HERE))
    main()
