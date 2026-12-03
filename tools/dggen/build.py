# Builds the «دول وجغرافيا» section into the fenjan-v2 working copy.
import json, re, sys, os
sys.path.insert(0, '/home/claude/dg')
from content import CATS
REPO = '/home/claude/fenjan-v2'
CR = json.load(open('/home/claude/dg/credits.json'))   # image key -> {file, artist, lic, page, mods}
ANSK = json.load(open('/home/claude/dg/ansk.json')) if os.path.exists('/home/claude/dg/ansk.json') else {}

def credit_line(keys):
    out = []
    for k in keys:
        c = CR.get(k)
        if not c: continue
        if c.get('user'): continue
        if c.get('generated'):
            out.append('الخريطة: مرسومة من بيانات Natural Earth (ملكية عامة)')
        else:
            out.append(f"الصورة: {c['artist']} — {c['lic']} — ويكيميديا كومنز")
    out = list(dict.fromkeys(out))
    return ' · '.join(out)

def js(s): return json.dumps(s, ensure_ascii=False)

blocks = []
for cid, name, icon, short, qs in CATS:
    rows = []
    for i, (lv, q, a, acc, src, qk, ak) in enumerate(qs):
        if not ak: ak = ANSK.get(f'{cid}|{i}')
        acc2 = [x for x in acc if x not in a]
        ans = a + (f" — يُقبل أيضاً: {'، '.join(acc2)}" if acc2 else "")
        ex = {"src": src}
        if qk and qk in CR: ex["media"] = {"id": CR[qk]['file'], "kind": "image"}
        if ak and ak in CR:
            f = CR[ak].get('afile') or CR[ak]['file']
            ex["ansMedia"] = {"id": f, "kind": "image"}
        cl = credit_line([k for k in (qk, ak) if k])
        if cl: ex["credit"] = cl
        e = ""
        rows.append(f"  [{lv}, {js(q)}, {js(ans)}, {js(e)}, {js(ex)}]")
    blocks.append(f' {{id:{js(cid)}, name:{js(name)}, icon:{js(icon)}, qs:[\n' + ",\n".join(rows) + "\n ]}")

html = open(f'{REPO}/index.html', encoding='utf8').read()
MARK_A, MARK_B = "/* dg:begin */", "/* dg:end */"
html = re.sub(re.escape(MARK_A) + r".*?" + re.escape(MARK_B) + r"\n", "", html, flags=re.S)
start = html.index("const BUILTIN = [")
end = html.index("\n];", start)
ins = "\n" + MARK_A + "\n" + ",\n".join(blocks) + ",\n" + MARK_B
# BUILTIN's last entry has no trailing comma; add one before our block
before = html[:end].rstrip()
if not before.endswith(","): before += ","
html = before + ins + html[end:]
ids = [c[0] for c in CATS]
order = ["dg-passport","dg-landmark","dg-wonders","flags","dg-world","dg-maps","dg-ksa","dg-kw","dg-sy","dg-jo","dg-capcur","dg-bh","dg-us","dg-currency","dg-eg","dg-airport","dg-ly","dg-levant","dg-leaders","dg-om","dg-europe","dg-iq","dg-dress","dg-oldflags","dg-lb","dg-city","dg-kwareas","dg-qa","dg-ps","dg-flagdesc","dg-ae","anthem"]
assert set(order) == set(ids) | {"flags","anthem"}, set(order) ^ (set(ids)|{"flags","anthem"})
geog = js(order)
html = re.sub(r'GEOG = \[[^\]]*\]', 'GEOG = ' + geog, html)
html = html.replace('{h:"جغرافيا", cls:"g"', '{h:"دول وجغرافيا", cls:"g"')
open(f'{REPO}/index.html', 'w', encoding='utf8').write(html)

v2 = open(f'{REPO}/fj/v2.js', encoding='utf8').read()
v2 = re.sub(r'GEOG = \[[^\]]*\]', 'GEOG = ' + geog, v2)
v2 = v2.replace('{k:"geo", h:"جغرافيا", f:c=>GEOG.includes(c.id)}', '{k:"geo", h:"دول وجغرافيا", f:c=>GEOG.includes(c.id), sort:(a,b)=>GEOG.indexOf(a.id)-GEOG.indexOf(b.id)}')
open(f'{REPO}/fj/v2.js', 'w', encoding='utf8').write(v2)

art = open(f'{REPO}/fj/art.js', encoding='utf8').read()
m = re.search(r'window\.FJ_COVERS=(\[.*?\]);', art)
cov = json.loads(m.group(1))
for i in ids:
    if os.path.exists(f'{REPO}/fj/c/{i}.webp') and i not in cov: cov.append(i)
art = art.replace(m.group(0), 'window.FJ_COVERS=' + json.dumps(cov, ensure_ascii=False) + ';')
mq = re.search(r'window\.FJ_QART=(\{.*\});', art)
qa = json.loads(mq.group(1))
for cid, name, icon, short, qs in CATS:
    if not all(q[5] for q in qs): qa[cid] = {"pool": 6, "ans": False, "pcat": "dgpool"}
art = art.replace(mq.group(0), 'window.FJ_QART=' + json.dumps(qa, ensure_ascii=False) + ';')
open(f'{REPO}/fj/art.js', 'w', encoding='utf8').write(art)
print("categories", len(CATS), "questions", sum(len(c[4]) for c in CATS))
