# -*- coding: utf-8 -*-
"""أغلفة طولية 3:4 أغنى للفئات الجديدة في fj/cv/<id>.webp (بأسلوب أقرب لكلك).
الاسم العربي يرسمه الكود فوق الغلاف (.cvt). التصميم: تدرّج عمودي غني + توهج +
زخارف (بقع/دوائر/أشعة) + إيموجي كبير بظل وهالة + تعتيم سفلي للاسم + إطار.
"""
import math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "../../fj/cv")
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
W, H = 600, 800  # 3:4

CV = [
 ("tomsec","🇴🇲","#c0202d"),
 ("trec","🏆","#c9971a"),
 ("tlaws","⚖️","#8a6d12"),
 ("tinv","💡","#d79514"),
 ("tcust","🌍","#2f8f6a"),
 ("tzoo","🦥","#7b2c8f"),
 ("tdish","🍲","#2d5bb8"),
 ("tcity","🏙️","#e8792b"),
 ("tfootx","🎯","#2457a8"),
 ("tnick","🎽","#1f7fb0"),
]

def hex2rgb(h): h=h.lstrip("#"); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def mix(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
def lighten(c,t): return mix(c,(255,255,255),t)
def darken(c,t): return mix(c,(0,0,0),t)

emoji_font = ImageFont.truetype(EMOJI, 109)
def emoji_img(ch):
    layer = Image.new("RGBA",(140,140),(0,0,0,0))
    ImageDraw.Draw(layer).text((6,2), ch, font=emoji_font, embedded_color=True)
    return layer.crop(layer.getbbox())

def vgrad(top, mid, bot):
    img = Image.new("RGB",(W,H))
    px = img.load()
    for y in range(H):
        t = y/(H-1)
        c = mix(top,mid,min(1,t*1.6)) if t<0.6 else mix(mid,bot,(t-0.6)/0.4)
        for x in range(W): px[x,y]=c
    return img

def make(cid, ch, hexcol, seed):
    random.seed(seed)
    c = hex2rgb(hexcol)
    top, mid, bot = lighten(c,0.33), c, darken(c,0.5)
    img = vgrad(top, mid, bot).convert("RGBA")
    # توهج علوي ناعم
    glow = Image.new("L",(W,H),0)
    ImageDraw.Draw(glow).ellipse([W*0.5-280, H*0.20-280, W*0.5+280, H*0.20+280], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(150))
    img.paste(Image.new("RGB",(W,H),lighten(c,0.5)), (0,0), glow)
    # أشعة قطرية خفيفة من الأعلى
    rays = Image.new("RGBA",(W,H),(0,0,0,0)); rd=ImageDraw.Draw(rays)
    cx,cy=W*0.5,H*0.16
    for a in range(0,360,30):
        x2=cx+math.cos(math.radians(a))*900; y2=cy+math.sin(math.radians(a))*900
        rd.line([cx,cy,x2,y2], fill=(255,255,255,10), width=26)
    rays=rays.filter(ImageFilter.GaussianBlur(6)); img=Image.alpha_composite(img,rays)
    # دوائر زخرفية حول الإيموجي
    deco=Image.new("RGBA",(W,H),(0,0,0,0)); dd=ImageDraw.Draw(deco)
    for i,rr in enumerate(range(140, 360, 40)):
        dd.ellipse([W*0.5-rr, H*0.30-rr, W*0.5+rr, H*0.30+rr], outline=(255,255,255, 22 if i%2==0 else 12), width=3)
    # بقع لامعة متفرقة
    for _ in range(26):
        x=random.randint(20,W-20); y=random.randint(20,int(H*0.78)); r=random.choice([2,2,3,4])
        dd.ellipse([x-r,y-r,x+r,y+r], fill=(255,255,255,random.randint(40,120)))
    img=Image.alpha_composite(img,deco)
    # الإيموجي الكبير بظل وهالة
    em=emoji_img(ch); scale=int(W*0.46)/em.height
    em=em.resize((int(em.width*scale),int(em.height*scale)),Image.LANCZOS)
    ex=(W-em.width)//2; ey=int(H*0.14)
    halo=Image.new("L",(W,H),0); ImageDraw.Draw(halo).ellipse([W*0.5-170,H*0.30-170,W*0.5+170,H*0.30+170],fill=120)
    halo=halo.filter(ImageFilter.GaussianBlur(70)); img.paste(Image.new("RGB",(W,H),lighten(c,0.6)),(0,0),halo)
    sh=Image.new("RGBA",(W,H),(0,0,0,0)); si=Image.new("RGBA",em.size,(0,0,0,0)); si.paste((0,0,0,140),(0,0),em)
    sh.paste(si,(ex+8,ey+14),si); sh=sh.filter(ImageFilter.GaussianBlur(10)); img=Image.alpha_composite(img,sh)
    img.paste(em,(ex,ey),em)
    # تعتيم سفلي لاسم الفئة (الكود يكتب الاسم)
    shade=Image.new("L",(W,H),0); sp=shade.load()
    for y in range(H):
        t=max(0.0,(y-H*0.52)/(H*0.48)); v=int(200*(t**1.3))
        for x in range(W): sp[x,y]=v
    img.paste(Image.new("RGB",(W,H),darken(c,0.62)),(0,0),shade)
    # إطار + vignette
    ImageDraw.Draw(img).rounded_rectangle([5,5,W-5,H-5],radius=46,outline=(255,255,255,70),width=4)
    vig=Image.new("L",(W,H),0); ImageDraw.Draw(vig).rounded_rectangle([40,40,W-40,H-40],radius=46,fill=255)
    vig=vig.filter(ImageFilter.GaussianBlur(70)); dark=Image.new("RGB",(W,H),darken(c,0.55))
    inv=Image.eval(vig,lambda a:255-a); img.paste(dark,(0,0),inv.point(lambda a:int(a*0.5)))
    img.convert("RGB").save(os.path.join(OUT,cid+".webp"),"WEBP",quality=88,method=6)
    return os.path.getsize(os.path.join(OUT,cid+".webp"))

os.makedirs(OUT,exist_ok=True)
for i,(cid,ch,col) in enumerate(CV):
    print(cid, make(cid,ch,col,i)//1024,"KB")
print("done portrait covers 600x800")
