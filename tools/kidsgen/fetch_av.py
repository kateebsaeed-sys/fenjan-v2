# -*- coding: utf-8 -*-
"""
يحمّل الأناشيد والفيديوهات والقرآن لفنجان الأطفال من أي مكان في الإنترنت، ويحفظ مع كل ملف رابط مصدره.

  quran       تلاوات آية بآية من everyayah.com للسور القصيرة في التطبيق + نص المصحف (فيعمل «قرآني» بدون إنترنت)
  quran-full  سور كاملة (ملف لكل سورة) من mp3quran.net لأي قارئ:  quran-full --reciter "العفاسي" --surahs 1,112-114
  youtube     بحث في يوتيوب (أي فيديو، أو برخصة المشاع فقط مع --cc-only)
  batch       كل عمليات البحث والقنوات والروابط في sources.json دفعة وحدة
  channels    القنوات وقوائم التشغيل في sources.json
  url         أي رابط يدعمه yt-dlp (يوتيوب، فيسبوك، إنستغرام، تيك توك، ساوندكلاود، ومئات المواقع)

أمثلة (أو انقر fetch_av.bat):
  python tools/kidsgen/fetch_av.py quran
  python tools/kidsgen/fetch_av.py quran-full --reciter "الحصري" --surahs 78-114
  python tools/kidsgen/fetch_av.py youtube --q "أناشيد أطفال إسلامية" --max 10 --audio
  python tools/kidsgen/fetch_av.py youtube --q "تعليم الحروف العربية للأطفال" --max 5
  python tools/kidsgen/fetch_av.py batch
  python tools/kidsgen/fetch_av.py url "https://youtu.be/XXXX" --audio

كل ملف يُسجّل في kids/media/av.json مع رابطه واسم القناة و "license": "needs-permission"،
حتى تراجع التراخيص من مكان واحد (والتطبيق يعرض اسم القناة تحت كل فيديو).
فلاتر سلامة الأطفال باقية: يتخطى البث المباشر والمقيّد بالعمر والطويل والعناوين غير المناسبة.

يحتاج: pip install -r tools/kidsgen/requirements.txt  ، و ffmpeg للدمج وتحويل الصوت إلى mp3.
"""
import argparse, json, re, shutil, sys, time
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
KIDS = ROOT / "kids"
MEDIA = KIDS / "media"
AV = MEDIA / "av.json"
SOURCES = HERE / "sources.json"
UA = {"User-Agent": "FenjanKids/1.0 (free kids learning app)"}

# the short surahs used in the app (keep in sync with QURAN in kids/data/content.js)
SURAHS = {1: 7, 112: 4, 113: 5, 114: 6, 108: 3, 103: 3, 110: 3, 109: 6, 111: 5, 107: 7, 106: 4, 105: 5, 97: 5}
DEFAULT_RECITERS = ["Husary_Muallim_128kbps", "Minshawy_Teacher_128kbps"]

MAX_MIN = 12          # skip videos longer than this (minutes)
MAX_HEIGHT = 480      # keeps the site light; GitHub Pages is not a video host
BLOCK_WORDS = re.compile(r"horror|scary|prank|\bamv\b|ilahi|ilahisi|çocuk|remix|tiktok|frozen|elsa|إلسا|ديزني|disney|سانتا|santa|halloween|هالوين|قتل|ماشطة|تزلزل|عذاب القبر|فيلم سينمائي|لطمية|لطميات|عاشوراء|أئمتي|ائمتي|ردود|مناظرة|مرعب|رعب|مقلب|عنف|violence|gun|shoot", re.I)


def log(*a):
    print(*a, flush=True)


def load_av():
    return json.loads(AV.read_text(encoding="utf-8")) if AV.exists() else {"items": {}}


def save_av(d):
    MEDIA.mkdir(parents=True, exist_ok=True)
    AV.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")


# ------------------------------------------------------------------ Quran
def fetch_quran(reciters):
    s = requests.Session(); s.headers.update(UA)
    total = 0
    for rec in reciters:
        d = MEDIA / "quran" / rec
        d.mkdir(parents=True, exist_ok=True)
        files = ["001001.mp3"] + [f"{n:03d}{a:03d}.mp3" for n, cnt in SURAHS.items() for a in range(1, cnt + 1)]
        log(f"[quran] {rec}: {len(files)} files")
        for f in files:
            out = d / f
            if out.exists() and out.stat().st_size > 1000:
                continue
            for attempt in range(3):
                try:
                    r = s.get(f"https://everyayah.com/data/{rec}/{f}", timeout=60)
                    if r.ok and len(r.content) > 1000:
                        out.write_bytes(r.content); total += 1; break
                    log(f"    missing on server: {rec}/{f} ({r.status_code})"); break
                except requests.RequestException:
                    time.sleep(3)
            time.sleep(.2)
    log(f"[quran] new files: {total}")
    # text (Uthmani), so the app shows the surahs offline
    text = {}
    for n in SURAHS:
        try:
            j = s.get(f"https://api.alquran.cloud/v1/surah/{n}/quran-uthmani", timeout=30).json()
            ay = [a["text"].replace("\ufeff", "").strip() for a in j["data"]["ayahs"]]
            if n not in (1, 9):
                w = ay[0].split(" ")
                if "بِسْمِ" in w[0] or "بسم" in w[0]:
                    ay[0] = " ".join(w[4:])
            text[n] = ay
        except Exception as e:
            log(f"    text of surah {n} not fetched: {e}")
    if text:
        (KIDS / "data" / "quran.js").write_text(
            "/* نص المصحف (الرسم العثماني) من api.alquran.cloud — يكتبه fetch_av.py */\nwindow.FK_QURAN = "
            + json.dumps(text, ensure_ascii=False) + ";\n", encoding="utf-8")
        log(f"[quran] text saved for {len(text)} surahs -> kids/data/quran.js")


# ------------------------------------------------------------------ YouTube (yt-dlp)
def ydl_opts(audio, outdir):
    o = {
        "outtmpl": str(outdir / "%(id)s.%(ext)s"),
        "writethumbnail": True, "quiet": True, "no_warnings": True, "noplaylist": True,
        "restrictfilenames": True, "ignoreerrors": True,
        "postprocessors": [{"key": "FFmpegThumbnailsConvertor", "format": "jpg"}] if shutil.which("ffmpeg") else [],
    }
    if audio:
        o["format"] = "bestaudio[ext=m4a]/bestaudio"
        if shutil.which("ffmpeg"):
            o["postprocessors"].append({"key": "FFmpegExtractAudio", "preferredcodec": "mp3", "preferredquality": "128"})
    else:
        o["format"] = f"best[ext=mp4][height<={MAX_HEIGHT}]/bv*[ext=mp4][height<={MAX_HEIGHT}]+ba[ext=m4a]/best[height<={MAX_HEIGHT}]"
        o["merge_output_format"] = "mp4"
    return o


def ok_for_kids(info, need_cc=False, max_min=None):
    if not info or info.get("is_live") or (info.get("age_limit") or 0) > 0:
        return False, "live or age-restricted"
    if (info.get("duration") or 0) > (max_min or MAX_MIN) * 60:
        return False, "too long"
    if BLOCK_WORDS.search((info.get("title") or "") + " " + (info.get("description") or "")[:400]):
        return False, "unsuitable words"
    if need_cc and "creative commons" not in (info.get("license") or "").lower():
        return False, "not Creative Commons"
    return True, ""


def save_item(av, info, audio, outdir, credit, license_, kind=""):
    vid = info["id"]
    ext = "mp3" if audio and shutil.which("ffmpeg") else ("m4a" if audio else "mp4")
    f = next((p for p in outdir.glob(f"{vid}.*") if p.suffix[1:] in ("mp3", "m4a", "mp4", "webm")), None)
    if not f:
        return
    thumb = next((p for p in outdir.glob(f"{vid}.*") if p.suffix.lower() in (".jpg", ".webp", ".png")), None)
    av["items"][vid] = {"type": "audio" if audio else "video", "title": info.get("title"), "dur": info.get("duration"),
                        "file": f"media/{outdir.name}/{f.name}", "thumb": f"media/{outdir.name}/{thumb.name}" if thumb else "",
                        "channel": info.get("channel") or info.get("uploader"), "url": info.get("webpage_url"),
                        "license": license_, "credit": credit, "kind": kind or ("song" if audio else "video")}
    save_av(av)


def youtube_search(q, max_n, audio, cc_only=False, max_min=None, kind=""):
    import yt_dlp
    av = load_av()
    outdir = MEDIA / ("songs" if audio else "videos")
    outdir.mkdir(parents=True, exist_ok=True)
    got = 0
    with yt_dlp.YoutubeDL({"quiet": True, "extract_flat": True, "skip_download": True}) as y:
        res = y.extract_info(f"ytsearch{max_n * 8}:{q}", download=False) or {}
    entries = [e for e in (res.get("entries") or []) if e and e.get("id")]
    log(f"[youtube] {len(entries)} results for «{q}»" + (", keeping Creative Commons only" if cc_only else ""))
    with yt_dlp.YoutubeDL(ydl_opts(audio, outdir)) as y:
        for e in entries:
            if got >= max_n:
                break
            if e["id"] in av["items"]:
                continue
            info = y.extract_info(f"https://www.youtube.com/watch?v={e['id']}", download=False)
            good, why = ok_for_kids(info, cc_only, max_min)
            if not good:
                continue
            cc = "creative commons" in (info.get("license") or "").lower()
            log(f"    ✓ {info.get('title')}  —  {info.get('channel')}" + ("  (CC BY)" if cc else ""))
            y.download([info["webpage_url"]])
            save_item(av, info, audio, outdir, f"«{info.get('title')}» — {info.get('channel')}" + (" (CC BY)" if cc else ""),
                      "CC BY (YouTube)" if cc else "needs-permission", kind)
            got += 1
    log(f"[youtube] downloaded {got}")


def from_channels(max_each, audio_default):
    import yt_dlp
    if not SOURCES.exists():
        sys.exit("sources.json is missing")
    src = json.loads(SOURCES.read_text(encoding="utf-8"))
    av = load_av()
    for ch in src.get("channels", []):
        if ch.get("skip"):
            continue
        audio = ch.get("audio", audio_default)
        outdir = MEDIA / ("songs" if audio else "videos"); outdir.mkdir(parents=True, exist_ok=True)
        log(f"[channel] {ch['name']} ({ch['url']})")
        with yt_dlp.YoutubeDL({"quiet": True, "extract_flat": True, "playlistend": max_each * 3}) as y:
            res = y.extract_info(ch["url"], download=False) or {}
        n = 0
        with yt_dlp.YoutubeDL(ydl_opts(audio, outdir)) as y:
            for e in res.get("entries") or []:
                if n >= ch.get("max", max_each) or not e or not e.get("id") or e["id"] in av["items"]:
                    continue
                info = y.extract_info(e.get("url") or f"https://www.youtube.com/watch?v={e['id']}", download=False)
                good, why = ok_for_kids(info, False, ch.get("max_min"))
                if not good:
                    continue
                y.download([info["webpage_url"]])
                save_item(av, info, audio, outdir, f"«{info.get('title')}» — {ch['name']}",
                          ch.get("license", "needs-permission"))
                n += 1
                log(f"    ✓ {info.get('title')}")


def single_url(url, who, audio, max_min=None):
    import yt_dlp
    av = load_av()
    outdir = MEDIA / ("songs" if audio else "videos"); outdir.mkdir(parents=True, exist_ok=True)
    with yt_dlp.YoutubeDL(ydl_opts(audio, outdir)) as y:
        info = y.extract_info(url, download=False)
        if info.get("_type") == "playlist" or info.get("entries"):
            entries = [e for e in info.get("entries") or [] if e]
            log(f"[playlist] {info.get('title')}: {len(entries)} items")
            for e in entries:
                if e.get("id") in av["items"]:
                    continue
                good, why = ok_for_kids(e, False, max_min)
                if not good:
                    log(f"    skip {e.get('title')}: {why}"); continue
                y.download([e.get("webpage_url") or e.get("url")])
                save_item(av, e, audio, outdir, f"«{e.get('title')}» — {e.get('channel') or e.get('uploader') or who}", "needs-permission")
                log("    ✓", e.get("title"))
            return
        good, why = ok_for_kids(info, False, max_min)
        if not good:
            sys.exit(f"skipped: {why}")
        y.download([url])
    save_item(av, info, audio, outdir, f"«{info.get('title')}» — {info.get('channel') or info.get('uploader') or who}",
              "needs-permission")
    log("✓", info.get("title"))


# ------------------------------------------------------------------ full surahs from mp3quran.net
def parse_range(txt):
    out = []
    for part in txt.split(","):
        part = part.strip()
        if "-" in part:
            a, b = part.split("-"); out += list(range(int(a), int(b) + 1))
        elif part:
            out.append(int(part))
    return [n for n in out if 1 <= n <= 114]


def fetch_quran_full(reciter, surahs):
    s = requests.Session(); s.headers.update(UA)
    data = s.get("https://www.mp3quran.net/api/v3/reciters?language=ar", timeout=60).json()
    rec = [r for r in data.get("reciters", []) if reciter.strip() in r.get("name", "")]
    if not rec:
        sys.exit("reciter not found. Some names: " + "، ".join(r["name"] for r in data.get("reciters", [])[:40]))
    r = rec[0]
    m = next((m for m in r.get("moshaf", []) if "حفص" in m.get("name", "")), r["moshaf"][0])
    have = {int(x) for x in str(m.get("surah_list", "")).split(",") if x.strip().isdigit()}
    d = MEDIA / "quran-full" / re.sub(r"[^\w\u0600-\u06FF]+", "_", r["name"]).strip("_")
    d.mkdir(parents=True, exist_ok=True)
    av = load_av()
    log(f"[quran-full] {r['name']} — {m.get('name')}")
    for n in surahs:
        if have and n not in have:
            log(f"    surah {n} not in this recitation"); continue
        out = d / f"{n:03d}.mp3"
        if not out.exists():
            resp = s.get(f"{m['server']}{n:03d}.mp3", timeout=300)
            if not resp.ok:
                log(f"    surah {n}: {resp.status_code}"); continue
            out.write_bytes(resp.content)
        key = f"qf-{r['id']}-{n}"
        av["items"][key] = {"type": "audio", "kind": "quran", "title": f"سورة رقم {n} — {r['name']}", "dur": None,
                            "file": f"media/quran-full/{d.name}/{out.name}", "thumb": "", "channel": r["name"],
                            "url": f"{m['server']}{n:03d}.mp3", "license": "mp3quran.net", "credit": f"تلاوة {r['name']} — mp3quran.net"}
        save_av(av)
        log(f"    ✓ {n:03d}.mp3")


def batch(audio_default, sources=None):
    src = json.loads((Path(sources) if sources else SOURCES).read_text(encoding="utf-8"))
    for q in src.get("searches", []):
        youtube_search(q["q"], q.get("max", 8), q.get("audio", audio_default), q.get("cc_only", False), q.get("max_min"), q.get("kind", ""))
    for u in src.get("urls", []):
        try:
            single_url(u["url"], u.get("name", ""), u.get("audio", audio_default), u.get("max_min"))
        except SystemExit as e:
            log("   ", e)
    from_channels(8, audio_default)


# ------------------------------------------------------------------ YouTube embeds (no download)
def collect_embeds(sources_file, per_query_default=12):
    """Finds videos and saves only their id, title, channel and length, to show them embedded from YouTube.
    Nothing is downloaded, so hundreds of videos cost no space, and every play counts as a view for the channel."""
    import yt_dlp
    src = json.loads(Path(sources_file).read_text(encoding="utf-8"))
    av = load_av()
    total = 0
    opts = {"quiet": True, "no_warnings": True, "skip_download": True, "ignoreerrors": True}
    for q in src.get("searches", []):
        want, kind, max_min = q.get("max", per_query_default), q.get("kind", "edu"), q.get("max_min")
        with yt_dlp.YoutubeDL(dict(opts, extract_flat=True)) as y:
            res = y.extract_info(f"ytsearch{want * 4}:{q['q']}", download=False) or {}
        got = 0
        with yt_dlp.YoutubeDL(opts) as y:
            for e in res.get("entries") or []:
                if got >= want or not e or not e.get("id"):
                    continue
                if e["id"] in av["items"]:
                    got += 1; continue
                if e["id"] in av.get("excluded", []):   # removed by review: never add again
                    continue
                if e.get("duration") and e["duration"] > (max_min or MAX_MIN) * 60:
                    continue
                if BLOCK_WORDS.search(e.get("title") or ""):
                    continue
                info = y.extract_info(f"https://www.youtube.com/watch?v={e['id']}", download=False)
                good, why = ok_for_kids(info, False, max_min)
                if not good or info.get("playable_in_embed") is False:
                    continue
                av["items"][info["id"]] = {"type": "embed", "kind": kind, "yt": info["id"], "title": info.get("title"),
                                           "dur": info.get("duration"), "channel": info.get("channel") or info.get("uploader"),
                                           "url": info.get("webpage_url"), "views": info.get("view_count"),
                                           "topic": q.get("topic", q["q"]), "license": "youtube-embed",
                                           "credit": f"من قناة {info.get('channel') or info.get('uploader')} على يوتيوب"}
                got += 1; total += 1
                save_av(av)
        log(f"[embed] «{q['q']}»: {got}")
    log(f"[embed] new videos: {total}, all embeds: {sum(1 for v in av['items'].values() if v.get('type') == 'embed')}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["quran", "quran-full", "youtube", "channels", "url", "batch", "embeds"])
    ap.add_argument("link", nargs="?")
    ap.add_argument("--reciters", default=",".join(DEFAULT_RECITERS))
    ap.add_argument("--q", default="أناشيد أطفال")
    ap.add_argument("--max", type=int, default=8)
    ap.add_argument("--audio", action="store_true", help="save audio only (songs / nasheeds)")
    ap.add_argument("--i-have-rights", dest="rights", default="", help="(optional) who gave the permission, saved in the credit")
    ap.add_argument("--cc-only", action="store_true", help="youtube: keep Creative Commons videos only")
    ap.add_argument("--max-min", type=int, default=0, help=f"skip items longer than this many minutes (default {MAX_MIN})")
    ap.add_argument("--sources", default="", help="batch: another sources file, e.g. sources_stories.json")
    ap.add_argument("--reciter", default="الحصري")
    ap.add_argument("--surahs", default="1,78-114")
    a = ap.parse_args()
    if a.what == "quran":
        fetch_quran([r.strip() for r in a.reciters.split(",") if r.strip()])
    elif a.what == "quran-full":
        fetch_quran_full(a.reciter, parse_range(a.surahs))
    elif a.what == "youtube":
        youtube_search(a.q, a.max, a.audio, a.cc_only, a.max_min or None)
    elif a.what == "embeds":
        collect_embeds(HERE / (a.sources or "sources_embeds.json"))
    elif a.what == "batch":
        batch(a.audio, (HERE / a.sources) if a.sources else None)
    elif a.what == "channels":
        from_channels(a.max, a.audio)
    elif a.what == "url":
        if not a.link:
            sys.exit("usage: fetch_av.py url <link> [--audio]")
        single_url(a.link, a.rights, a.audio, a.max_min or None)
    sys.path.insert(0, str(HERE))
    import build_media
    build_media.main()


if __name__ == "__main__":
    main()
