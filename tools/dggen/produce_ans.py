import json, re, html, sys
sys.path.insert(0,'.')
from imgproc import load, fit
from ans_q import A
from picks_ans import P
REPO='/home/claude/fenjan-v2'
R=json.load(open('/mnt/user-data/uploads/download/dg_answers.json'))
R2=json.load(open('/mnt/user-data/uploads/download/dg_answers2.json'))
P.update({'dg-world|0':('R2',1),'dg-levant|1':('R2',2),'dg-ps|4':('R2',2)})
CR=json.load(open('credits.json'))
def clean(s): return html.unescape(re.sub(r'<[^>]+>','',s or '')).strip() or 'غير معروف'
ANSK={}
for cid,l in A.items():
    for i,v in enumerate(l):
        k=f'{cid}|{i}'; name=cid[3:]
        if not v: continue
        if v.startswith('M:'):
            f=f'dg/{name}-a{i+1}.jpg'
            from PIL import Image; Image.open(f'out/amap-{cid}-{i}.jpg').save(f'{REPO}/{f}',quality=86)
            CR['ans:'+k]={'file':f,'generated':True,'mods':'خريطة مكبّرة مرسومة بالكود من Natural Earth، والدولة ملوّنة'}; ANSK[k]='ans:'+k; continue
        if v.startswith('P:'): continue
        p=P.get(k)
        if p is None: continue
        if isinstance(p,str): o=R2[p][0]
        elif isinstance(p,tuple): o=R2[k][p[1]]
        else: o=R[k][p]
        f=f'dg/{name}-a{i+1}.jpg'; im=load(o); fit(im).convert('RGB').save(f'{REPO}/{f}',quality=84,optimize=True)
        CR['ans:'+k]={'file':f,'artist':clean(o['artist']),'lic':o['lic'] or 'انظر صفحة الملف','licurl':o.get('licurl',''),'page':o['page'],'title':o['title'],'mods':'تصغير'}
        ANSK[k]='ans:'+k
json.dump(CR,open('credits.json','w'),ensure_ascii=False,indent=1)
json.dump(ANSK,open('ansk.json','w'))
print(len(ANSK))
