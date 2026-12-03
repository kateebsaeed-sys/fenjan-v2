# يبني فئات «ولا كلمة» الجديدة في index.html (بين /* wk:begin */ و /* wk:end */)
# ويقص الصور الجماعية لـ wk/<hash>.jpg، والأغلفة لـ fj/c/wk-*.webp.
# الاستعمال: python3 tools/wkgen/build.py <مجلد الصور الجماعية>
import sys, os, re, json, hashlib, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content import DRAWN, REAL, COVERS
import importlib.util
_sp = importlib.util.spec_from_file_location('dgcut', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dggen', 'cut.py'))
_m = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(_m); cut = _m.cut
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SHEETS = sys.argv[1] if len(sys.argv) > 1 else '/mnt/user-data/uploads/download'
REALDIR = os.path.join(os.path.dirname(__file__), 'real')      # صور صاحب المشروع: real/<cid>-<n>.jpg
BASE = "https://kateebsaeed-sys.github.io/fenjan-v2/w/#"

def h8(cid, name): return hashlib.sha1(f"fenjan-wk|{cid}|{name}".encode()).hexdigest()[:8]
def b64u(s): return base64.urlsafe_b64encode(s.encode()).decode().rstrip('=')
def save_fit(im, path, size=640):
    # صورة حقيقية: ما نقص منها شي، نحطها كاملة فوق نسخة مغبّشة منها
    from PIL import ImageFilter
    im = im.convert('RGB'); w, h = im.size; s = max(w, h)
    bg = im.resize((size, size)).filter(ImageFilter.GaussianBlur(24))
    k = size / s; fg = im.resize((max(1, round(w*k)), max(1, round(h*k))), Image.LANCZOS)
    bg.paste(fg, ((size-fg.width)//2, (size-fg.height)//2)); bg.save(path, 'JPEG', quality=84, optimize=True, progressive=True)
def save_jpg(im, path, size=640):
    im = im.convert('RGB'); w, h = im.size; s = min(w, h)
    im = im.crop(((w-s)//2, (h-s)//2, (w-s)//2+s, (h-s)//2+s)).resize((size, size), Image.LANCZOS)
    im.save(path, 'JPEG', quality=84, optimize=True, progressive=True)

cats = []   # (cid, name, rows)
# الأمثال جمل طويلة، والقاعدة كلمة أو كلمتين: الفئة موقّفة (الرسومات محفوظة في الصور الجماعية)
OFF = {'wk-proverbs'}
def entry(cid, q, lvl, name):
    k = h8(cid, name)
    return k, f'  [{lvl},{json.dumps(q, ensure_ascii=False)},{json.dumps(name, ensure_ascii=False)},"",{{"type": "charade", "img": "wk/{k}.jpg", "qrLink": "{BASE}{k}-{b64u(name)}"}}],'

for cid, name, q, items in DRAWN:
    if cid in OFF: continue
    tiles = []
    for part in (1, 2):
        p = os.path.join(SHEETS, f'sheet_{cid}-{part}.png')
        if not os.path.exists(p): tiles = None; break
        tiles += cut(p)
    if tiles is None: print('missing sheets:', cid); continue
    rows = []
    for (lvl, ar, _), t in zip(items, tiles):
        k, row = entry(cid, q, lvl, ar); save_jpg(t, f'{ROOT}/wk/{k}.jpg'); rows.append(row)
    cats.append((cid, name, rows))

for cid, name, q, items in REAL:
    rows = []
    for i, (lvl, ar, _) in enumerate(items, 1):
        src = next((os.path.join(REALDIR, f) for f in sorted(os.listdir(REALDIR)) if re.fullmatch(rf'{cid}-{i}\.(jpe?g|png|webp)', f)), None) if os.path.isdir(REALDIR) else None
        if not src: continue
        k, row = entry(cid, q, lvl, ar); save_fit(Image.open(src), f'{ROOT}/wk/{k}.jpg'); rows.append(row)
    if len(rows) >= 6: cats.append((cid, name, rows))
    else: print('real images not ready:', cid, len(rows))

# الأغلفة: القناع الذهبي (نفس غلاف كرة القدم والأنمي) + رمز الفئة
cov = []
ORDER = ["wk-heritage","wk-jobs","wk-daily","wk-animals","wk-sports","wk-ramadan","wk-proverbs","wk-spacetoon","wk-shows"]
p = os.path.join(SHEETS, 'sheet_covers3-1.png')
if os.path.exists(p):
    for cid, t in zip(ORDER, cut(p)):
        t.convert('RGB').resize((402, 402), Image.LANCZOS).save(f'{ROOT}/fj/c/{cid}.webp', 'WEBP', quality=86, method=6); cov.append(cid)
p = os.path.join(SHEETS, 'sheet_covers3-3.png')
if os.path.exists(p):
    im = Image.open(p).convert('RGB'); w, h = im.size; s2 = min(w, h)
    im.crop(((w-s2)//2, (h-s2)//2, (w-s2)//2+s2, (h-s2)//2+s2)).resize((402, 402), Image.LANCZOS).save(f'{ROOT}/fj/c/wk-celebs.webp', 'WEBP', quality=86, method=6); cov.append('wk-celebs')
cov = [c for c in cov if c not in OFF]

# index.html
ix = open(f'{ROOT}/index.html', encoding='utf-8').read()
ix = ix.replace('https://kateebsaeed-sys.github.io/fenjan/w/#', BASE)
blk = '/* wk:begin */\n' + ''.join(f' {{id:"{cid}", name:{json.dumps(n, ensure_ascii=False)}, icon:"🎭", qs:[\n' + '\n'.join(r) + '\n ]},\n' for cid, n, r in cats) + ' /* wk:end */\n'
if '/* wk:begin */' in ix:
    ix = re.sub(r'/\* wk:begin \*/.*?/\* wk:end \*/\n', lambda m: blk, ix, flags=re.S)
else:
    i = ix.index('{id:"wk-anime"'); j = ix.index(' ]},\n', i) + len(' ]},\n'); ix = ix[:j] + ' ' + blk + ix[j:]
ids = ["wk-football", "wk-anime"] + [c for c, _, _ in cats]
WK = 'WK = ' + json.dumps(ids, ensure_ascii=False).replace(', ', ',')
ix = re.sub(r'WK = \[[^\]]*\]', WK, ix)
open(f'{ROOT}/index.html', 'w', encoding='utf-8').write(ix)
v2 = open(f'{ROOT}/fj/v2.js', encoding='utf-8').read()
v2 = re.sub(r'WK = \[[^\]]*\]', WK, v2)
open(f'{ROOT}/fj/v2.js', 'w', encoding='utf-8').write(v2)

# FJ_COVERS
art = open(f'{ROOT}/fj/art.js', encoding='utf-8').read()
m = re.search(r'window\.FJ_COVERS=(\[[^\]]*\])', art); arr = json.loads(m.group(1))
for c in cov:
    if c not in arr: arr.append(c)
art = art[:m.start(1)] + json.dumps(arr, ensure_ascii=False) + art[m.end(1):]
open(f'{ROOT}/fj/art.js', 'w', encoding='utf-8').write(art)
print('categories:', [(c, len(r)) for c, _, r in cats]); print('covers:', cov)

# تنظيف: صور wk/ اللي ما عاد لها سؤال (بعد تغيير الأسماء)
ix = open(f'{ROOT}/index.html', encoding='utf-8').read()
gone = [f for f in os.listdir(f'{ROOT}/wk') if f.endswith('.jpg') and f'wk/{f}' not in ix]
for f in gone: os.remove(f'{ROOT}/wk/{f}')
print('removed unused:', len(gone))
