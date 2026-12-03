# استيراد صور الأشخاص: python3 kphotos.py <مجلد فيه k-*.jpg>
# قص عمودي 4:5 متمركز على أكبر وجه (haar.xml)، ثم 800×1000 إلى players/
import sys, glob, os, json, cv2, numpy as np
from PIL import Image, ImageOps
det = cv2.CascadeClassifier('haar.xml'); log = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], 'k-*.jpg'))):
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB'); im.thumbnail((1600, 1600)); w, h = im.size
    g = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2GRAY)
    fs = det.detectMultiScale(g, 1.1, 5, minSize=(max(30, w // 25),) * 2)
    if len(fs):
        x, y, fw, fh = max(fs, key=lambda r: r[2] * r[3]); cx, cy = x + fw / 2, y + fh / 2
        th = min(h, int(fh * 3.2)); tw = int(th / 1.25)
        if tw > w: tw = w; th = int(w * 1.25)
        x0 = int(min(max(cx - tw / 2, 0), w - tw)); y0 = int(min(max(cy - th * 0.38, 0), h - th)); how = 'وجه'
    else:
        tw, th = (w, int(w * 1.25)) if w * 1.25 <= h else (int(h / 1.25), h); x0 = (w - tw) // 2; y0 = 0; how = 'منتصف'
    im.crop((x0, y0, x0 + tw, y0 + th)).resize((800, 1000), Image.LANCZOS).save('players/' + os.path.basename(f), quality=88)
    log[os.path.basename(f)] = f'قص 4:5 ({how}) من {w}×{h}: x={x0} y={y0} {tw}×{th}'
json.dump(log, open('players/k-crops.json', 'w'), ensure_ascii=False, indent=1); print(len(log), sum('منتصف' in v for v in log.values()), 'no-face')
