# -*- coding: utf-8 -*-
"""يعرض تقدّم كل سكربتات فنجان الأطفال. انقر status.bat في أي وقت."""
import json, re
from pathlib import Path
HERE = Path(__file__).resolve().parent
KIDS = HERE.parents[1] / "kids"
st = json.loads((HERE / "kids_images_state.json").read_text(encoding="utf-8")) if (HERE / "kids_images_state.json").exists() else {"done": {}, "failed": {}}
TOTAL = 73
done, failed = len(st.get("done", {})), len(st.get("failed", {}))
log = (HERE / "kids_images.log").read_text(encoding="utf-8").splitlines() if (HERE / "kids_images.log").exists() else []
last = log[-1] if log else ""
left = TOTAL - done - failed
print("=" * 50)
print(f"صور ChatGPT:    {done} / {TOTAL}   (فشلت: {failed})")
if left > 0 and not last.startswith("[") or "done " in last:
    pass
if left > 0:
    print(f"   الباقي {left} صورة، تقريبًا {left * 2.5 / 60:.1f} ساعة")
else:
    print("   ✅ خلصت كل الصور")
print("   آخر سطر:", last[-90:])
cr = json.loads((KIDS / "media" / "credits.json").read_text(encoding="utf-8")) if (KIDS / "media" / "credits.json").exists() else {"stories": {}, "images": {}}
print(f"القصص المصورة:  {len(cr['stories'])}  (بصفحات: {sum(1 for s in cr['stories'].values() if s.get('pages'))})")
print(f"صور الإنترنت:   {len(cr['images'])}")
av = json.loads((KIDS / "media" / "av.json").read_text(encoding="utf-8")) if (KIDS / "media" / "av.json").exists() else {"items": {}}
a = sum(1 for v in av["items"].values() if v["type"] == "audio"); v = len(av["items"]) - a
print(f"الأناشيد: {a}    الفيديوهات: {v}")
q = KIDS / "media" / "quran"
print("القرآن:", "، ".join(d.name for d in q.iterdir()) if q.exists() else "—")
print("=" * 50)
print("التشغيل لسا شغّال؟ شوف نوافذ الأوامر: اللي خلصت مكتوب فيها DONE أو done.")
