# -*- coding: utf-8 -*-
"""يولّد من data.py:
  - out/cats.js.txt : كتلة JS للصق في fj/tkq.js (الفئات الجديدة)
  - out/person.txt  : معرفات الأسئلة التي جوابها اسم شخص (تضاف لـ TK_PERSON)
  - out/images.md   : قائمة الصور لكل سؤال (المطلوب/المصدر/الترخيص/سبب عدم الكشف)
  - out/fetch.json  : قائمة الصور المطلوب جلبها (stem, term) لأتمتة التحميل
"""
import json, os, importlib.util
HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location("data", os.path.join(HERE, "data.py"))
data = importlib.util.module_from_spec(spec); spec.loader.exec_module(data)
CATS = data.CATS
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)

def jstr(s):
    return json.dumps(s, ensure_ascii=False)

def jarr(a):
    return "[" + ", ".join(jstr(x) for x in a) + "]"

# الصور التي جُلبت فعلاً وطابقت الموضوع (الباقي يبقى نصياً بغلاف الفئة)
KEEP = {"tdish-tikka","tomsec-desert","tomsec-rose","tinv-cola","tinv-corn","tinv-jeans",
        "tinv-chips","tinv-cone","tdish-ftoast","tdish-burger","tdish-danish","tdish-shawarma"}

# ---- JS block ----
blocks = []
for c in CATS:
    qs = []
    for q in c["qs"]:
        img = ("q:" + q["img"]["stem"]) if (q["img"] and q["img"]["stem"] in KEEP) else ""
        # [q, a, [alt], img, exp]
        qs.append("[\n  " + jstr(q["q"]) + ",\n  " + jstr(q["a"]) + ",\n  " + jarr(q["alt"]) +
                  ",\n  " + jstr(img) + ",\n  " + jstr(q["exp"]) + "\n]")
    block = "{\n" + f'"id": {jstr(c["id"])},\n"name": {jstr(c["name"])},\n"icon": {jstr(c["icon"])},\n"qs": [\n' + ",\n".join(qs) + "\n]\n}"
    blocks.append(block)
js = ",\n".join(blocks)
open(os.path.join(HERE, "out/cats.js.txt"), "w", encoding="utf-8").write(js)

# ---- PERSON ids ----
person = []
for c in CATS:
    for i, q in enumerate(c["qs"]):
        if q.get("person"):
            person.append(f'{c["id"]}-{i}')
open(os.path.join(HERE, "out/person.txt"), "w", encoding="utf-8").write(", ".join(jstr(p) for p in person))

# ---- images ----
fetch = []
lines = ["# قائمة صور أسئلة الخدعة (الفئات الجديدة)\n",
         "القاعدة: نضع صورة فقط إذا كانت تعطي سياقاً **بدون كشف الجواب**. ",
         "في أسئلة «مَن/أي شيء هو X» تكشف صورة الشيء الجواب، فتبقى نصية ويظهر غلاف الفئة.\n"]
img_count = 0
for c in CATS:
    withimg = [ (i,q) for i,q in enumerate(c["qs"]) if q["img"] ]
    lines.append(f"\n## {c['icon']} {c['name']} (`{c['id']}`)")
    if not withimg:
        lines.append(f"- كل الأسئلة ({len(c['qs'])}) **نصية** تعتمد غلاف الفئة. صورة الشيء تكشف الجواب أو ترخيصها غير آمن تجارياً (لاعبون/شعارات).")
    else:
        lines.append(f"- {len(withimg)} سؤال بصورة حقيقية (سياق غير كاشف)، والباقي نصي بغلاف الفئة.")
        for i,q in withimg:
            im = q["img"]; img_count += 1
            stem = im["stem"]
            fetch.append({"stem": stem, "term": im["term"], "cat": c["id"], "qidx": i})
            status = "✅ مرفقة (Unsplash)" if stem in KEEP else "⏳ للمراجعة (الأولى غير مطابقة، تبقى نصية مؤقتاً)"
            lines.append(f"  - **{c['id']}-{i}** · `{stem}.webp` · {status} · بحث: _{im['term']}_ · ترخيص: {im['lic']} · لماذا آمنة: {im['why']}")
open(os.path.join(HERE, "out/images.md"), "w", encoding="utf-8").write("\n".join(lines))
open(os.path.join(HERE, "out/fetch.json"), "w", encoding="utf-8").write(json.dumps(fetch, ensure_ascii=False, indent=1))

print("JS bytes:", len(js))
print("PERSON ids:", len(person), "->", person)
print("images to fetch:", img_count)
for f in fetch: print("  ", f["stem"], "|", f["term"])
