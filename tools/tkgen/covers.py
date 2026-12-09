# -*- coding: utf-8 -*-
"""يولّد أغلفة أنيقة (textless) للفئات الجديدة في fj/cv/<id>.webp.
الاسم العربي يرسمه الكود فوق الغلاف (عنصر .cvt)، مثل باقي الفئات.
التصميم: تدرّج قطري بلون القسم + إيموجي كبير + توهج + تظليل سفلي للنص.
"""
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "../../fj/cv")
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
SZ = 768

# (id, emoji, base color hex) — الألوان مستوحاة من ألوان أقسام اللعبة
CV = [
 ("tomsec","🇴🇲","#c0202d"),
 ("trec","🏆","#b07a12"),
 ("tlaws","⚖️","#8a6d12"),
 ("tinv","💡","#c58a10"),
 ("tcust","🌍","#9c6a16"),
 ("tzoo","🦥","#7b2c8f"),
 ("tdish","🍲","#2d5bb8"),
 ("tcity","🏙️","#e8792b"),
 ("tfootx","🎯","#2457a8"),
 ("tnick","🎽","#1f6fb0"),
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

def diag_gradient(top, bot):
    base = Image.new("RGB",(SZ,SZ),top)
    px = base.load()
    for y in range(SZ):
        for x in range(0,SZ,1):
            # diagonal factor
            t = ((x*0.4 + y*0.9)/(SZ*1.3))
            t = max(0.0,min(1.0,t))
            px[x,y] = mix(top,bot,t)
    return base

def radial_glow(color, cx, cy, r, alpha):
    g = Image.new("L",(SZ,SZ),0)
    dr = ImageDraw.Draw(g)
    dr.ellipse([cx-r,cy-r,cx+r,cy+r], fill=alpha)
    g = g.filter(ImageFilter.GaussianBlur(r*0.5))
    col = Image.new("RGB",(SZ,SZ),color)
    return col, g

def make(cid, ch, hexcol):
    c = hex2rgb(hexcol)
    top = lighten(c,0.28)
    bot = darken(c,0.45)
    img = diag_gradient(top, bot).convert("RGBA")
    # توهج علوي ناعم
    gcol, gmask = radial_glow(lighten(c,0.55), int(SZ*0.32), int(SZ*0.30), int(SZ*0.5), 150)
    img.paste(gcol, (0,0), gmask)
    # حلقات زخرفية خفيفة
    deco = Image.new("RGBA",(SZ,SZ),(0,0,0,0))
    dd = ImageDraw.Draw(deco)
    for i,rr in enumerate(range(int(SZ*0.18), int(SZ*0.62), 46)):
        a = 26 if i%2==0 else 14
        dd.ellipse([SZ*0.5-rr, SZ*0.34-rr, SZ*0.5+rr, SZ*0.34+rr], outline=(255,255,255,a), width=3)
    img = Image.alpha_composite(img, deco)
    # الإيموجي الكبير
    em = emoji_img(ch)
    scale = int(SZ*0.42)/em.height
    em = em.resize((int(em.width*scale), int(em.height*scale)), Image.LANCZOS)
    # ظل للإيموجي
    sh = Image.new("RGBA",(SZ,SZ),(0,0,0,0))
    ex = (SZ-em.width)//2; ey = int(SZ*0.20)
    shimg = Image.new("RGBA", em.size, (0,0,0,0)); shimg.paste((0,0,0,120), (0,0), em)
    sh.paste(shimg, (ex+6, ey+10), shimg)
    sh = sh.filter(ImageFilter.GaussianBlur(8))
    img = Image.alpha_composite(img, sh)
    img.paste(em, (ex, ey), em)
    # تظليل سفلي لمكان اسم الفئة (الكود يكتب الاسم فوقه)
    grad = Image.new("L",(SZ,SZ),0)
    gp = grad.load()
    for y in range(SZ):
        t = max(0.0,(y-SZ*0.52)/(SZ*0.48))
        gp_val = int(170*t)
        for x in range(SZ): gp[x,y]=gp_val
    shade = Image.new("RGBA",(SZ,SZ),darken(c,0.6)+(0,))
    img.paste(Image.new("RGB",(SZ,SZ),darken(c,0.6)), (0,0), grad)
    # إطار داخلي خفيف
    fr = ImageDraw.Draw(img)
    fr.rounded_rectangle([6,6,SZ-6,SZ-6], radius=48, outline=(255,255,255,60), width=4)
    # vignette
    vig = Image.new("L",(SZ,SZ),0)
    ImageDraw.Draw(vig).rounded_rectangle([0,0,SZ,SZ],radius=48,fill=255)
    out = img.convert("RGB")
    out.save(os.path.join(OUT, cid+".webp"), "WEBP", quality=88, method=6)
    return os.path.getsize(os.path.join(OUT, cid+".webp"))

os.makedirs(OUT, exist_ok=True)
for cid,ch,col in CV:
    sz = make(cid,ch,col)
    print(f"{cid}.webp  {sz//1024} KB")
print("done")
