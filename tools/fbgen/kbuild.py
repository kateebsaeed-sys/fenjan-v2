# فئات كرة القدم من كلك: يبني jobs و qs لـ d_kalak
import os, json
from d_common import KIT, CL
import d_kalak as D
from kover import OV, pool
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')) + '/'
jobs = []; js = {}
for cid in D.ORDER:
    cat = D.CATS[cid]; qs = []
    for i, (lv, text, ans, spec) in enumerate(cat['qs']):
        if cid == 'fbk-missing':
            Q = '?'
            path = [dict(club=(CL[c] if c else dict(n='؟', c=['#fff', '#fff'], s='solid', img='crests/k-qmark.png')), y='') for c in D.MISSING_PATH[i]]
            for it in path:
                if it['club'].get('n') == 'الأهلي': pass
            jobs.append(dict(type='trq', seed=950 + i, path=path, out=REPO + f'fj/q/{cid}-m{i}.webp'))
            qs.append([lv, text, ans, "", {"media": {"id": f"fj/q/{cid}-m{i}.webp", "kind": "image"}, "ansMedia": {"id": f"fj/q/{cid}-a{i}.webp", "kind": "image"}}])
        else:
            qs.append([lv, text, ans, ""])
        s = dict(type='sq', seed=900 + i + sum(map(ord, cid)) % 50, out=REPO + f'fj/q/{cid}-a{i}.webp')
        spec = OV.get((cid, i), spec)
        s.update({k: v for k, v in spec.items() if v is not None})
        key = s.pop('person', None); kf = s.pop('kitof', None)
        ph = f'players/k-{key}.jpg' if key else None
        if ph and os.path.exists(ph):
            s.pop('flag', None); s.update(photo=ph, tt=298, st=398)
        elif kf and kf in KIT:
            s.update(kit=KIT[kf], tt=290, st=395)
        if 'club' in s and isinstance(s['club'], str): s['club'] = CL[s['club']]; s.setdefault('tt', 285); s.setdefault('st', 395)
        if 'flag' in s and 'tt' not in s: s.update(fsz=190, ty=40, tt=255, st=372)
        if 'emoji' in s: s.setdefault('tt', 275); s.setdefault('st', 385)
        if 'flags' in s: s.setdefault('tt', 215); s.setdefault('st', 340)
        J = s; jobs.append(J)
    for k, g in enumerate(pool(cid, D.ORDER.index(cid))):
        jobs.append(dict(type='sq', seed=700 + k, wphoto=f'real/{g}.jpg', credit='صورة: ويكيميديا كومنز', big='؟', t='خمّن الجواب', tt=300, sub=cat['name'], st=398, out=REPO + f'fj/q/{cid}-q{k+1}.webp'))
    js[cid] = dict(name=cat['name'], icon=cat['icon'], qs=qs)
json.dump(jobs, open('kjobs.json', 'w', encoding='utf8'), ensure_ascii=False)
json.dump(js, open('kqs.json', 'w', encoding='utf8'), ensure_ascii=False)
print(len(jobs), sum(len(v['qs']) for v in js.values()))
