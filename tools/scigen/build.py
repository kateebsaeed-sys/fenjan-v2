"""Rebuild the astronomy block and register it in the existing category selectors."""

import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
CONTENT = Path(__file__).with_name("content.json")
OPEN, CLOSE = "/* sci:begin */", "/* sci:end */"


def js(value):
    return json.dumps(value, ensure_ascii=False)


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected exactly one occurrence of {old!r}")
    return text.replace(old, new, 1)


def configure(text, anchor, addition):
    return text if addition in text else replace_once(text, anchor, anchor + "\n" + addition)


def build():
    category = json.loads(CONTENT.read_text(encoding="utf-8"))
    cid = category["id"]
    questions = category["questions"]
    if sorted(q["level"] for q in questions) != [1, 1, 2, 2, 3, 3]:
        raise ValueError("A category must have two questions at each difficulty.")
    rows = []
    for i, question in enumerate(questions, 1):
        answer = question["answer"]
        if question["accepted"]:
            answer += " — يُقبل أيضاً: " + "، ".join(question["accepted"])
        image = f"sci/a{i:02}.webp"
        if not (ROOT / image).is_file() or not question["src"].startswith("https://"):
            raise ValueError(f"Missing image or source on question {i}.")
        extra = {
            "src": [question["src"]],
            "ansMedia": {"id": image, "kind": "image"},
            "credit": question["credit"],
        }
        rows.append("  " + js([question["level"], question["question"], answer, question["explain"], extra]))

    block = (
        f"{OPEN}\n {{id:{js(cid)}, name:{js(category['name'])}, icon:{js(category['icon'])}, qs:[\n"
        + ",\n".join(rows) + f"\n ]}},\n{CLOSE}"
    )
    index = ROOT / "index.html"
    html = index.read_text(encoding="utf-8")
    if OPEN in html:
        html = re.sub(re.escape(OPEN) + r".*?" + re.escape(CLOSE), lambda _: block, html, count=1, flags=re.S)
    else:
        end = html.index("\n];", html.index("const BUILTIN = ["))
        html = html[:end] + "\n" + block + html[end:]
    html = configure(html, "/* ---------- Built-in questions (level 1 = 200, 2 = 400, 3 = 600) ---------- */", 'const SCI = ["sci01"];')
    html = configure(html, '    {h:"ثقافة عامة", cls:"g", list: cats.filter(isGen)},', '    {h:"علوم", cls:"g", list: cats.filter(c=>SCI.includes(c.id))},')
    if "list: cats.filter(c=>!SCI.includes(c.id)" not in html:
        html = replace_once(html, "list: cats.filter(c=>!MIND.includes(c.id)", "list: cats.filter(c=>!SCI.includes(c.id) && !MIND.includes(c.id)")
    for old, new in (('fj/art.js"', 'fj/art.js?v=sci1"'), ('fj/v2.js?v=1203tr"', 'fj/v2.js?v=1203tr-sci1"')):
        if new not in html:
            html = replace_once(html, old, new)
    index.write_text(html, encoding="utf-8")

    v2_file = ROOT / "fj/v2.js"
    v2 = v2_file.read_text(encoding="utf-8")
    v2 = configure(v2, '  {k:"general", h:"ثقافة عامة", f:isGen},', '  {k:"science", h:"علوم", f:c=>SCI.includes(c.id)},')
    if "...ENG,...FAME,...SCI]" not in v2:
        v2 = replace_once(v2, "...ENG,...FAME].includes(c.id)", "...ENG,...FAME,...SCI].includes(c.id)")
    v2_file.write_text(v2, encoding="utf-8")

    art_file = ROOT / "fj/art.js"
    art = art_file.read_text(encoding="utf-8")
    covers = re.search(r"window\.FJ_COVERS=(\[.*?\]);", art)
    pools = re.search(r"window\.FJ_QART=(\{.*\});", art)
    cover_list = json.loads(covers[1])
    pool_map = json.loads(pools[1])
    if cid not in cover_list:
        cover_list.append(cid)
    pool_map[cid] = {"pool": 6, "ans": False}
    art = replace_once(art, covers[0], "window.FJ_COVERS=" + js(cover_list) + ";")
    art = replace_once(art, pools[0], "window.FJ_QART=" + js(pool_map) + ";")
    art_file.write_text(art, encoding="utf-8")


if __name__ == "__main__":
    build()
