# -*- coding: utf-8 -*-
"""
يجلب الصور الحقيقية لقسمي «رتب» و«التقييمات» من الإنترنت (بدون فلتر ترخيص).

    pip install ddgs pillow requests
    python tools/rkgen/fetch_rk_images.py            # كل الصور الناقصة
    python tools/rkgen/fetch_rk_images.py --only club-  # فقط الأسماء التي تبدأ بـ club-
    python tools/rkgen/fetch_rk_images.py --dry      # يعرض ما سيجلبه فقط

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

def collect():
    seen = {}
    d = json.loads(DATA.read_text(encoding="utf-8"))
    for c in d["rank"]:
        for q in c["questions"]:
            for it in q["items"]:
                seen.setdefault(it["img"], (it["find"], it.get("kind", "poster")))
    for c in d["hl"]:
        for q in c["questions"]:
            for s in (q["a"], q["b"]):
                seen.setdefault(s["img"], (s["find"], s.get("kind", "poster")))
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
    for slug in redo:
        for e in (".png", ".jpg", ".webp"):
            (OUT / f"{slug}{e}").unlink(missing_ok=True)
    todo = [(s, f, k) for s, (f, k) in collect().items() if s.startswith(a.only) and not exists(s) and (not redo or s in redo)]
    print(f"{len(todo)} صورة ناقصة")
    log = OUT / "sources.csv"
    new = not log.exists()
    fh = open(log, "a", newline="", encoding="utf-8")
    w = csv.writer(fh)
    if new: w.writerow(["slug", "query", "url", "page"])
    ok = 0; failed = []
    for i, (slug, find, kind) in enumerate(todo, 1):
        print(f"[{i}/{len(todo)}] {slug}  <-  {find}", flush=True)
        if a.dry: continue
        done = False
        try:
            for r in search(find + (" png transparent" if kind == "logo" and "logo" in find else ""), kind):
                url = r.get("image")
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
                save(img, slug, kind)
                w.writerow([slug, find, url, r.get("url", "")]); fh.flush()
                ok += 1; done = True; break
        except Exception as e:
            print("   خطأ بحث:", e)
        if not done:
            failed.append(slug); print("   ✗ ما انجلبت")
        time.sleep(1.2)
    fh.close()
    print(f"\nتم: {ok} ، فشل: {len(failed)}", failed if failed else "")
    print("الخطوة التالية: python tools/rkgen/build_rkdata.py")

if __name__ == "__main__":
    main()
