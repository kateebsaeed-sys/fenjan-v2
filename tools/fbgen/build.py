import os
import json, random
from d_common import KIT, CL
from d_whoami import W
from d_transfers import T
from d_clubs import G, L
from d_new import CATS, NUMS

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')) + '/'
jobs = []; js = {}
def J(**k): jobs.append(k)
def q(level, text, ans, extra=None):
    return [level, text, ans, ""] + ([extra] if extra else [])
CREDIT = None

# ---------- whoami ----------
qs = []
for i, (lv, text, ans, h1, h2, h3, fl, num, sub) in enumerate(W):
    pts = {1: (100, 50), 2: (200, 100), 3: (400, 200)}[lv]
    qs.append(q(lv, text, ans, {"hints": {"h1": h1, "h2": h2, "h3": h3, "p2": pts[0], "p3": pts[1]}}))
    kit = KIT.get(fl)
    spec = dict(type='sq', seed=100 + i, t=ans, sub=sub, out=REPO + f'fj/q/whoami-a{i}.webp')
    if num is not None and kit: spec.update(flag=fl, kit=kit, num=num, tt=290, st=395)
    else: spec.update(flag=fl, fsz=200, ty=50, tt=290, st=395)
    ph=f'players/who{i+1:02d}.jpg'
    import os
    if os.path.exists(ph): spec.update(photo=ph, tt=298, st=398)
    J(**spec)
js['whoami'] = qs
QK = [['#3a3f4b', '#23262d', '#ffe23a'], ['#ffffff', '#c9ced8', '#7a1fd0'], ['#111111', '#ffd24a', '#ffd24a'], ['#7a1fd0', '#4b10b8', '#ffffff'], ['#c60b1e', '#7d0612', '#ffffff'], ['#0a8a3a', '#05561f', '#ffffff']]
for k in range(6):
    J(type='sq', seed=200 + k, kit=QK[k], num='?', t='من أنا؟', sub='خمّن اللاعب', tt=285, st=395, out=REPO + f'fj/q/whoami-q{k+1}.webp')

# ---------- transfers ----------
qs = []
for i, (lv, ans, n1, n2, fl, num, path) in enumerate(T):
    n = 21 + i
    pre = f'tr/tr{n}'
    qs.append(q(lv, "خمّن اللاعب من خلال انتقالاته", ans, {"media": {"id": pre + "-q.jpg", "kind": "image"}, "ansMedia": {"id": pre + "-a.jpg", "kind": "image"}}))
    J(type='trq', seed=300 + i, path=[dict(club=CL[c], y=y) for c, y in path], out=REPO + pre + '-q.jpg')
    J(type='tra', seed=300 + i, name1=n1, name2=n2, flag=fl, kit=KIT[fl], num=num, fs=(120 if max(len(n1), len(n2 or '')) > 8 else 150), out=REPO + pre + '-a.jpg')
js['transfers'] = qs

# ---------- guess club ----------
qs = []; n = 40
for i, (lv, tail, ans, ck, sub, f, pl) in enumerate(G):
    pre = f'cl/cl{n}'; n += 1
    qs.append(q(lv, "خمّن النادي من جنسيات تشكيلته " + tail, ans, {"media": {"id": pre + "-q.jpg", "kind": "image"}, "ansMedia": {"id": pre + "-a.jpg", "kind": "image"}}))
    J(type='clq', seed=400 + i, f=f, p=pl, out=REPO + pre + '-q.jpg')
    J(type='cla', seed=400 + i, f=f, p=pl, club=CL[ck], sub=sub, out=REPO + pre + '-a.jpg')
rnd = random.Random(7)
for i, (lv, ans, ck) in enumerate(L):
    pre = f'cl/cl{n}'; n += 1
    word = ans[2:] if ans.startswith('ال') else ans
    letters = list(word)
    while True:
        rnd.shuffle(letters)
        if ''.join(letters) != word: break
    qs.append(q(lv, "رتّب الحروف وخمّن اسم النادي", ans, {"media": {"id": pre + "-q.jpg", "kind": "image"}, "ansMedia": {"id": pre + "-a.jpg", "kind": "image"}}))
    J(type='letq', seed=500 + i, l=letters, out=REPO + pre + '-q.jpg')
    J(type='shielda', seed=500 + i, club=CL[ck], t=ans, out=REPO + pre + '-a.jpg')
js['guessclub'] = qs

STAD = 'campnou bernabeu oldtrafford anfield lusail wembley allianz sqsc sansiro maracana westfalen emirates metropolitano parc stamford awwal kasc metlife thumama s974 bombonera monumental centenario sdf azteca celticpark jca luz etihad olimpico'.split()
# ---------- new picture categories ----------
for cid, cat in CATS.items():
    qs = []
    for i, (lv, text, ans, spec) in enumerate(cat['qs']):
        qs.append(q(lv, text, ans))
        s = dict(type='sq', seed=600 + i + hash(cid) % 50, out=REPO + f'fj/q/{cid}-a{i}.webp')
        s.update({k: v for k, v in spec.items() if v is not None})
        if 'club' in s: s['club'] = CL[s['club']]; s.setdefault('tt', 285); s.setdefault('st', 395)
        if 'flag' in s and 'tt' not in s: s.update(fsz=190, ty=40, tt=255, st=372)
        if 'emoji' in s: s.setdefault('tt', 275); s.setdefault('st', 385)
        if 'flags' in s: s.setdefault('tt', 215); s.setdefault('st', 340)
        artf = f'art/{cid}-{i:02d}.png'
        if os.path.exists(artf):
            for k in ('emoji', 'flags', 'fsz', 'ty', 'esz'): s.pop(k, None)
            s.update(art=artf, tt=305, st=400)
        if cid == 'stadiums':
            s.update(wphoto=f'stadiums/{STAD[i]}.jpg', credit='صورة: ويكيبيديا', tt=300, st=398)
            s.pop('fsz', None); s.pop('ty', None)
        J(**s)
    if cid == 'stadiums':
        for k, key in enumerate(['campnou', 'maracana', 'lusail', 'wembley', 'azteca', 'allianz']):
            J(type='sq', seed=700 + k, wphoto=f'stadiums/{key}.jpg', blur=1, big='؟', t='خمّن الملعب', tt=300, sub='ملاعب العالم', st=398, out=REPO + f'fj/q/stadiums-q{k+1}.webp')
        continue
    if os.path.exists(f'art/q-{cid}.png'):
        for k, a in enumerate([f'art/q-{cid}.png', 'art/q-tunnel.png', 'art/q-ball.png']):
            J(type='sq', seed=700 + k, art=a, t='خمّن الجواب', tt=305, sub=cat['name'], st=400, out=REPO + f'fj/q/{cid}-q{k+1}.webp')
        continue
    for k, e in enumerate(cat['pool']):
        J(type='sq', seed=700 + k, emoji=e, t='؟', tfs=150, tt=255, sub=cat['name'], st=405, out=REPO + f'fj/q/{cid}-q{k+1}.webp')
    js[cid] = qs
js['fbnums'] = [q(lv, t, a, {"type": "closest", "num": num}) for lv, t, a, num in NUMS]

json.dump(jobs, open('jobs.json', 'w', encoding='utf8'), ensure_ascii=False)
json.dump(js, open('qs.json', 'w', encoding='utf8'), ensure_ascii=False)
print(len(jobs), {k: len(v) for k, v in js.items()})
