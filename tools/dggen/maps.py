import json, math
from PIL import Image, ImageDraw, ImageFilter
d=json.load(open('ne50.geojson'))
A1,A2,A3,A4=1.340264,-0.081106,0.000893,0.003796; M=math.sqrt(3)/2
def ee(lon,lat):
    l=math.radians(lon); p=math.radians(lat); t=math.asin(M*math.sin(p)); t2=t*t; t6=t2**3
    x=l*math.cos(t)/(M*(A1+3*A2*t2+t6*(7*A3+9*A4*t2))); y=t*(A1+A2*t2+t6*(A3+A4*t2)); return x,y
XM=ee(180,0)[0]; YM=ee(0,90)[1]
def render(code, path, W=1200, H=600, bg=(238,233,224), land=(168,168,168), hi=(230,92,0), crop=None):
    S=3; img=Image.new('RGB',(W*S,H*S),bg); dr=ImageDraw.Draw(img)
    def P(lon,lat):
        x,y=ee(lon,lat); return ((x/XM+1)/2*W*S*0.96+W*S*0.02, (1-y/YM)/2*H*S*0.96+H*S*0.02)
    def polys(g):
        return [g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    target=[]
    for f in d['features']:
        pr=f['properties']
        if pr['ADM0_A3']=='ATA': continue
        isT = pr['ADM0_A3']==code
        for poly in polys(f['geometry']):
            pts=[P(*c[:2]) for c in poly[0]]
            if isT: target.append(pts)
            else: dr.polygon(pts, fill=land, outline=(150,150,150))
    for pts in target: dr.polygon(pts, fill=hi, outline=(120,40,0))
    img=img.resize((W,H),Image.LANCZOS)
    img.save(path, quality=88)
if __name__=='__main__':
    for c in ['ITA','AUS','JPN','CHL','MNG','KAZ']: render(c, f'out/map-{c}.jpg')

def render2(code, path, W=1200, H=600, zoom=False):
    bg=(238,233,224); land=(168,168,168); hi=(230,92,0)
    S=3
    feats=[f for f in d['features'] if f['properties']['ADM0_A3']!='ATA']
    def polys(g): return [g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    allp=[]
    for f in feats:
        for poly in polys(f['geometry']): allp.append((f['properties']['ADM0_A3'] in (code if isinstance(code,(list,tuple,set)) else [code]),[ee(*c[:2]) for c in poly[0]]))
    if zoom:
        tp=[p for t,ring in allp if t for p in ring]
        # largest polygon bbox for target (ignore far islands)
        rings=[ring for t,ring in allp if t]; big=max(rings,key=len)
        bx=[p[0] for p in big]; by=[p[1] for p in big]; bc=((min(bx)+max(bx))/2,(min(by)+max(by))/2); bs=max(max(bx)-min(bx),max(by)-min(by))
        keep=[r for r in rings if abs(sum(p[0] for p in r)/len(r)-bc[0])<bs*1.5 and abs(sum(p[1] for p in r)/len(r)-bc[1])<bs*1.5]
        xs=[p[0] for r in keep for p in r]; ys=[p[1] for r in keep for p in r]
        cx=(min(xs)+max(xs))/2; cy=(min(ys)+max(ys))/2; span=max((max(xs)-min(xs))*1.6,(max(ys)-min(ys))*1.25*W/H,0.25)
        x0,x1=cx-span/2,cx+span/2; sy=span*H/W; y0,y1=cy-sy/2,cy+sy/2
    else:
        x0,x1,y0,y1=-XM*1.02,XM*1.02,-YM*1.02,YM*1.02
    def P(p): return ((p[0]-x0)/(x1-x0)*W*S, (y1-p[1])/(y1-y0)*H*S)
    img=Image.new('RGB',(W*S,H*S),bg); dr=ImageDraw.Draw(img)
    tg=[]
    for t,ring in allp:
        pts=[P(p) for p in ring]
        if t: tg.append(pts)
        else: dr.polygon(pts,fill=land,outline=(140,140,140),width=S if zoom else 1)
    for pts in tg: dr.polygon(pts,fill=hi,outline=(110,35,0),width=2*S)
    if not zoom:
        big=max(tg,key=len); xs=[p[0] for p in big]; ys=[p[1] for p in big]
        cx=(min(xs)+max(xs))/2; cy=(min(ys)+max(ys))/2; r=max(max(xs)-min(xs),max(ys)-min(ys))/2+18*S
        dr.ellipse([cx-r,cy-r,cx+r,cy+r],outline=(200,16,46),width=4*S)
    img.resize((W,H),Image.LANCZOS).save(path,quality=88)
