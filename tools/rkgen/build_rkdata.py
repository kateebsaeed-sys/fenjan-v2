# -*- coding: utf-8 -*-
"""
Builds fj/rkdata.js (the «رتب» and «التقييمات» sections) from tools/rkgen/rk_data.json.

    python tools/rkgen/build_rkdata.py            # writes fj/rkdata.js
    python tools/rkgen/build_rkdata.py --check    # only validates, writes nothing

rk_data.json shape
  rank: [ {id, name, icon, questions:[ {level, q, unit, dec, order:"desc"|"asc", asof, src,
            items:[ {n, v, img, find} ... 5 items ] } ] } ]
        - the game shows the items shuffled; the correct order is by value (desc = biggest first).
  hl:   [ {id, name, icon, unit, dec, sq(optional: square pictures), questions:[ {level, asof, src,
            unit(optional), dec(optional), a:{n, v, img, find}, b:{n, v, img, find}} ] } ]
        - A is shown on the right with its value, B on the left with its value hidden;
          the teams say if B is higher or lower than A.
Images live in rk/<img>.png|jpg|webp (fetch_rk_images.py downloads them).
"""
import argparse, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = Path(__file__).with_name("rk_data.json")
OUT = ROOT / "fj" / "rkdata.js"
IMG = ROOT / "rk"


def img_path(slug):
    if not slug:
        return ""
    for ext in (".png", ".jpg", ".webp"):
        if (IMG / f"{slug}{ext}").exists():
            return f"rk/{slug}{ext}"
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--data", default=str(DATA))
    ap.add_argument("--out", default=str(OUT))
    a = ap.parse_args()
    d = json.loads(Path(a.data).read_text(encoding="utf-8"))
    cats, rk_ids, hl_ids, problems, missing = [], [], [], [], set()

    for c in d.get("rank", []):
        qs = []
        for qi, q in enumerate(c["questions"]):
            items = list(q["items"])
            rev = q.get("order", "desc") == "desc"
            items.sort(key=lambda it: it["v"], reverse=rev)
            vals = [it["v"] for it in items]
            if len(set(vals)) != len(vals):
                problems.append(f'{c["id"]} #{qi+1}: tied values {vals}')
            if len(items) < 3:
                problems.append(f'{c["id"]} #{qi+1}: needs 3+ items')
            rimgs = []
            for it in items:
                p = img_path(it.get("img"))
                if it.get("img") and not p:
                    missing.add(it["img"])
                rimgs.append(p)
            opts = {"type": "rank", "items": [it["n"] for it in items], "rn": vals, "runit": q.get("unit", ""),
                    "rdec": q.get("dec", 0)}
            if any(rimgs):
                opts["rimgs"] = rimgs
            note = " · ".join(x for x in (f'الأرقام: {q["asof"]}' if q.get("asof") else "", f'المصدر: {q["src"]}' if q.get("src") else "") if x)
            if note:
                opts["credit"] = note
            qs.append([q["level"], q["q"], "، ".join(opts["items"]), "", opts])
        cats.append({"id": c["id"], "name": c["name"], "icon": c.get("icon", "🏆"), "qs": qs})
        rk_ids.append(c["id"])

    for c in d.get("hl", []):
        qs = []
        for qi, q in enumerate(c["questions"]):
            A, B = q["a"], q["b"]
            unit, dec = q.get("unit", c["unit"]), q.get("dec", c.get("dec", 0))  # a question may override the category's unit/decimals
            if A["v"] == B["v"]:
                problems.append(f'{c["id"]} #{qi+1}: equal values')
            elif round(A["v"], dec) == round(B["v"], dec):
                problems.append(f'{c["id"]} #{qi+1}: values look equal when shown with {dec} decimals')
            for s in (A, B):
                if s.get("img") and not img_path(s["img"]):
                    missing.add(s["img"])
            hl = {"a": {"n": A["n"], "v": A["v"], "img": img_path(A.get("img"))},
                  "b": {"n": B["n"], "v": B["v"], "img": img_path(B.get("img"))}, "unit": unit, "dec": dec}
            if c.get("sq"):
                hl["sq"] = True
            text = f'هل «{B["n"]}» أعلى أم أقل من «{A["n"]}» في {unit}؟'
            ans = "أعلى" if B["v"] > A["v"] else "أقل"
            opts = {"type": "hl", "hl": hl}
            note = " · ".join(x for x in (f'الأرقام: {q["asof"]}' if q.get("asof") else "", f'المصدر: {q["src"]}' if q.get("src") else "") if x)
            if note:
                opts["credit"] = note
            qs.append([q["level"], text, ans, "", opts])
        cats.append({"id": c["id"], "name": c["name"], "icon": c.get("icon", "⭐"), "qs": qs})
        hl_ids.append(c["id"])

    for c in cats:
        texts = [q[1] for q in c["qs"]]
        for t in sorted(set(x for x in texts if texts.count(x) > 1)):
            problems.append(f'{c["id"]}: two questions share the text «{t}» (the game treats them as one, so a 600/400 tile goes missing)')
        lv = [q[0] for q in c["qs"]]
        if len(lv) < 6 or not all(lv.count(k) >= 2 for k in (1, 2, 3)):
            problems.append(f'{c["id"]}: needs at least 6 questions with 2 of each level (has {lv})')

    print(f"{len(cats)} categories, {sum(len(c['qs']) for c in cats)} questions")
    if missing:
        print(f"{len(missing)} pictures not downloaded yet (run fetch_rk_images.py): {', '.join(sorted(missing)[:12])}...")
    for p in problems:
        print("PROBLEM:", p)
    if a.check:
        sys.exit(1 if problems else 0)
    js = ("/* generated by tools/rkgen/build_rkdata.py from tools/rkgen/rk_data.json; do not edit by hand */\n"
          f"window.RK_CATS={json.dumps(cats, ensure_ascii=False, separators=(',', ':'))};\n"
          f"window.RK_IDS={json.dumps(rk_ids)};window.HL_IDS={json.dumps(hl_ids)};\n")
    Path(a.out).write_text(js, encoding="utf-8")
    print("written", a.out)


if __name__ == "__main__":
    main()
