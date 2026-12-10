# -*- coding: utf-8 -*-
"""
يجلب الصور الحقيقية لقسمي «رتب» و«التقييمات» من الإنترنت (بدون فلتر ترخيص).

    pip install ddgs pillow requests
    python tools/rkgen/fetch_rk_images.py            # كل الصور الناقصة
    python tools/rkgen/fetch_rk_images.py --only club-  # فقط الأسماء التي تبدأ بـ club-
    python tools/rkgen/fetch_rk_images.py --dry      # يعرض ما سيجلبه فقط
    python tools/rkgen/fetch_rk_images.py --redo a,b # يحذف هذه الصور ويجلبها من جديد

إذا كان للعنصر حقل "url" في rk_data.json (مثل الأعلام من ويكيميديا) تُجلب الصورة منه مباشرة بدل البحث.
مواقع الصور ذات العلامة المائية (alamy, shutterstock ...) تُتخطّى، والبوسترات العريضة أو المعروضة على جدار تُرفض.

الصور تُحفظ في rk/<slug>.png|jpg ، والمصادر في rk/sources.csv ، والموجود يُتخطّى.
بعد الانتهاء شغّل:  python tools/rkgen/build_rkdata.py
"""
import argparse, csv, io, json, sys, time
from pathlib import Path
import requests
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "rk"
DATA = Path(__file__).with_name("rk_data.json")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}
# Wikimedia asks for a descriptive User-Agent
WM_UA = {"User-Agent": "FenjanImageFetcher/1.1 (https://github.com/kateebsaeed-sys/fenjan-v2)"}
# stock / print shops that stamp watermarks or show posters framed on a wall
BLOCK = ("alamy", "shutterstock", "dreamstime", "123rf", "istockphoto", "gettyimages", "depositphotos",
         "fineartamerica", "pixels.com", "vectorstock", "etsy", "redbubble", "displate", "posterlounge",
         "allposters", "ebay", "amazon.", "walmart", "teepublic", "zazzle", "mockup")

def collect():
    seen = {}
    d = json.loads(DATA.read_text(encoding="utf-8"))
    for c in d["rank"]:
        for q in c["questions"]:
            for it in q["items"]:
                seen.setdefault(it["img"], (it["find"], it.get("kind", "poster"), it.get("url", "")))
    for c in d["hl"]:
        for q in c["questions"]:
            for s in (q["a"], q["b"]):
                seen.setdefault(s["img"], (s["find"], s.get("kind", "poster"), s.get("url", "")))
    return seen

def exists(slug):
    return any((OUT / f"{slug}{e}").exists() for e in (".png", ".jpg", ".webp"))

def search(query, kind):
    from ddgs import DDGS
    kw = dict(max_results=12)
    if kind == "logo":
        kw["type_image"] = "transparent"
    elif kind in ("poster",):
        kw["layout"] = "Tall"
    elif kind == "flag":
        kw["layout"] = "Wide"
    with DDGS() as d:
        try:
            return list(d.images(query, **kw))
        except Exception:
            kw.pop("type_image", None); kw.pop("layout", None)
            return list(d.images(query, **kw))

def save(img, slug, kind):
    img.load()
    if kind in ("logo", "flag"):
        img.thumbnail((256, 256))
        p = OUT / f"{slug}.png"; img.convert("RGBA").save(p, optimize=True)
    else:
        w = 400 if kind == "poster" else 480
        img.thumbnail((w, w * 2))
        p = OUT / f"{slug}.jpg"; img.convert("RGB").save(p, quality=85, optimize=True)
    return p

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default=""); ap.add_argument("--redo", default=""); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    OUT.mkdir(exist_ok=True)
    redo = [x for x in a.redo.split(",") if x]
    backups = {}  # the old picture is kept aside and put back if the new one can't be fetched
    for slug in redo:
        for e in (".png", ".jpg", ".webp"):
            f = OUT / f"{slug}{e}"
            if f.exists():
                bak = f.with_name(f.name + ".bak"); f.replace(bak); backups.setdefault(slug, []).append((bak, f))
    todo = [(s, f, k, u) for s, (f, k, u) in collect().items() if s.startswith(a.only) and not exists(s) and (not redo or s in redo)]
    print(f"{len(todo)} صورة ناقصة")
    log = OUT / "sources.csv"
    new = not log.exists()
    fh = open(log, "a", newline="", encoding="utf-8")
    w = csv.writer(fh)
    if new: w.writerow(["slug", "query", "url", "page"])
    ok = 0; failed = []
    for i, (slug, find, kind, direct) in enumerate(todo, 1):
        print(f"[{i}/{len(todo)}] {slug}  <-  {direct or find}", flush=True)
        if a.dry: continue
        done = False
        if direct:
            try:
                resp = requests.get(direct, headers=WM_UA, timeout=20)
                resp.raise_for_status()
                save(Image.open(io.BytesIO(resp.content)), slug, kind)
                w.writerow([slug, "(direct)", resp.url, direct]); fh.flush()
                ok += 1; done = True
            except Exception as e:
                print("   خطأ في الرابط المباشر:", e, "— نجرب البحث")
        if not done:
            try:
                for r in search(find + (" png transparent" if kind == "logo" and "logo" in find else ""), kind):
                    url = r.get("image") or ""
                    if any(b in (url + " " + r.get("url", "")).lower() for b in BLOCK):
                        continue
                    try:
                        resp = requests.get(url, headers=UA, timeout=15)
                        img = Image.open(io.BytesIO(resp.content))
                    except Exception:
                        continue
                    if min(img.size) < (120 if kind in ("logo", "flag") else 250):
                        continue
                    ar = img.size[0] / img.size[1]
                    if kind == "logo" and not (0.75 <= ar <= 1.35):
                        continue
                    if kind == "poster" and not (0.55 <= ar <= 0.8):  # real posters are tall (about 2:3)
                        continue
                    save(img, slug, kind)
                    w.writerow([slug, find, url, r.get("url", "")]); fh.flush()
                    ok += 1; done = True; break
            except Exception as e:
                print("   خطأ بحث:", e)
        if not done:
            failed.append(slug); print("   ✗ ما انجلبت")
        time.sleep(1.2)
    fh.close()
    for slug, pairs in backups.items():
        for bak, orig in pairs:
            if slug in failed or (a.dry and bak.exists()):
                bak.replace(orig)   # keep the old picture
            else:
                bak.unlink(missing_ok=True)
    print(f"\nتم: {ok} ، فشل: {len(failed)}", failed if failed else "")
    print("الخطوة التالية: python tools/rkgen/build_rkdata.py")

if __name__ == "__main__":
    main()
