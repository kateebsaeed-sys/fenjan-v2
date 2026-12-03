import json, os, re, sys, html
sys.path.insert(0,'.')
from PIL import Image
from imgproc import fit, blur_boxes, cover
from content import CATS
import maps
REPO='/home/claude/fenjan-v2'
os.makedirs(f'{REPO}/dg',exist_ok=True)
meta=json.load(open('rawmeta.json'))
def clean(s): return html.unescape(re.sub(r'<[^>]+>','',s or '')).strip() or 'غير معروف'
CR={}; mods_of={}
def save(im,path,q=85):
    im=im.convert('RGB'); im.save(f'{REPO}/{path}',quality=q,optimize=True)
def openraw(k):
    p=f'raw/{k}.png' if os.path.exists(f'raw/{k}.png') else f'raw/{k}.jpg'
    return Image.open(p).convert('RGB')
special_q={'pp-us':'raw/pp-us-q.png','pp-sa':'raw/pp-sa-q.png','pp-uk':'raw/pp-uk-q.png','pp-in':'raw/pp-in-q.png','pp-br':'raw/pp-br-q.png','pp-jp':'raw/pp-jp-q.png'}
blurs={'cu-us':[(.15,.06,.85,.22),(.6,.25,.82,.37)],'cu-jp':[(.2,.02,.8,.24),(.25,.78,.75,.98)]}
for cid,name,icon,short,qs in CATS:
    if not short: continue
    for n,(lv,q,a,acc,src,qk,ak) in enumerate(qs,1):
        for k,role in ((qk,'q'),(ak,'a')):
            if not k or (k in CR and role=='q'): continue
            if k.startswith('map-'):
                f=f'dg/{short}{n}{"" if role=="q" else "a"}.jpg'
                Image.open(f'out/{k}.jpg').save(f'{REPO}/{f}',quality=86)
                CR[k]={'file':f,'generated':True,'source':'Natural Earth 1:50m Admin 0 – Countries (public domain) https://www.naturalearthdata.com/downloads/50m-cultural-vectors/','mods':'رسم بالكود: إسقاط Equal Earth، اليابسة رمادية والدولة برتقالية' + (' مع دائرة' if role=='q' else '، تكبير على الدولة')}
                continue
            m=meta[k]; base=openraw(k); mods=['تصغير']
            if role=='q' or k not in CR:
                if k in special_q: im=Image.open(special_q[k]).convert('RGB'); mods.append('إخفاء اسم الدولة المكتوب على الغلاف')
                elif k in blurs: im=blur_boxes(base,blurs[k]); mods.append('تغبيش الكتابة التي تكشف اسم الدولة')
                else: im=base
                f=f'dg/{short}{n}.jpg'; save(fit(im),f)
                CR[k]={'file':f,'artist':clean(m['artist']),'lic':m['lic'] or 'انظر صفحة الملف','licurl':m.get('licurl',''),'page':m['page'],'title':m['title'],'mods':'، '.join(mods)}
            if role=='a' and (k in special_q or k in blurs):
                f=f'dg/{short}{n}a.jpg'; save(fit(base),f); CR[k]['afile']=f; CR[k]['mods']+='؛ صورة الجواب بدون إخفاء'
# covers
cov={'dg-passport':'cv-passport','dg-landmark':'cv-landmark','dg-wonders':'cv-wonders','dg-currency':'cv-currency','dg-airport':'cv-airport','dg-flagdesc':'cv-flagdesc','dg-oldflags':'cv-oldflags','dg-city':'cv-city','dg-dress':'cv-dress','dg-world':'cv-world','dg-capcur':'cv-capcur','dg-leaders':'cv-leaders','dg-europe':'cv-europe','dg-levant':'cv-levant','dg-ksa':'cv-ksa','dg-kw':'cv-kw','dg-kwareas':'cv-kwareas','dg-sy':'cv-sy','dg-jo':'cv-jo','dg-bh':'cv-bh','dg-us':'cv-us','dg-eg':'cv-eg','dg-ly':'cv-ly','dg-iq':'cv-iq','dg-lb':'cv-lb','dg-qa':'cv-qa','dg-ps':'cv-ps','dg-ae':'cv-ae','dg-om':'cv-om'}
for cid,k in cov.items():
    m=meta[k]; im=cover(openraw(k)); im.save(f'{REPO}/fj/c/{cid}.webp',quality=86)
    CR['cover:'+cid]={'file':f'fj/c/{cid}.webp','artist':clean(m['artist']),'lic':m['lic'],'licurl':m.get('licurl',''),'page':m['page'],'title':m['title'],'mods':'قص مربع 400×400، تدرّج ألوان دافئ وإطار ظل (هوية فنجان)'}
# maps cover: stylised world from Natural Earth
from PIL import ImageDraw
W=H=400; S=3; img=Image.new('RGB',(W*S,H*S),(107,20,36)); dr=ImageDraw.Draw(img)
x0,x1=-maps.XM*1.05,maps.XM*1.05; sy=(x1-x0); y0,y1=-sy/2*0.62,sy/2*0.62+0.05
for f in maps.d['features']:
    if f['properties']['ADM0_A3']=='ATA': continue
    g=f['geometry']; P=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    hi=f['properties']['ADM0_A3']=='OMN'
    for poly in P:
        pts=[((maps.ee(*c[:2])[0]-x0)/(x1-x0)*W*S,(y1-maps.ee(*c[:2])[1])/(y1-y0)*H*S) for c in poly[0]]
        dr.polygon(pts,fill=(255,92,0) if hi else (224,176,74),outline=(140,90,30))
img=img.resize((W,H),Image.LANCZOS); img=cover(img); img.save(f'{REPO}/fj/c/dg-maps.webp',quality=88)
CR['cover:dg-maps']={'file':'fj/c/dg-maps.webp','generated':True,'source':'Natural Earth 1:50m (public domain)','mods':'خريطة العالم مرسومة بالكود بألوان فنجان، وعُمان مميزة'}
json.dump(CR,open('credits.json','w'),ensure_ascii=False,indent=1)
print(len(CR))
