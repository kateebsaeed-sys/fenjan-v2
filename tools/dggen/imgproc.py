import io, base64
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw, ImageOps

def load(o):
    im = Image.open(io.BytesIO(base64.b64decode(o['data'].split(',', 1)[1])))
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg
    return im.convert('RGB')

def fit(im, maxw=1000, maxh=760):
    im = im.copy(); im.thumbnail((maxw, maxh), Image.LANCZOS); return im

def blur_boxes(im, boxes):
    """boxes in fractions (x0,y0,x1,y1) of width/height -> strong pixel blur."""
    im = im.copy(); W, H = im.size
    for b in boxes:
        x0, y0, x1, y1 = int(b[0]*W), int(b[1]*H), int(b[2]*W), int(b[3]*H)
        reg = im.crop((x0, y0, x1, y1))
        small = reg.resize((max(1, (x1-x0)//18), max(1, (y1-y0)//18)), Image.BILINEAR).resize(reg.size, Image.NEAREST)
        small = small.filter(ImageFilter.GaussianBlur(6))
        im.paste(small, (x0, y0))
    return im

def cover(im, size=400, focus=(0.5, 0.5)):
    """Fenjan house treatment for a real photo: square crop, warm grade, soft vignette."""
    im = ImageOps.fit(im, (size, size), Image.LANCZOS, centering=focus)
    im = ImageEnhance.Color(im).enhance(1.22)
    im = ImageEnhance.Contrast(im).enhance(1.06)
    warm = Image.new('RGB', im.size, (255, 196, 120))
    im = Image.blend(im, warm, 0.08)
    vig = Image.new('L', im.size, 0); d = ImageDraw.Draw(vig)
    d.ellipse([-size*0.25, -size*0.25, size*1.25, size*1.25], fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(size*0.12))
    dark = Image.new('RGB', im.size, (40, 12, 10))
    return Image.composite(im, dark, vig.point(lambda v: int(150 + v*105/255)))
