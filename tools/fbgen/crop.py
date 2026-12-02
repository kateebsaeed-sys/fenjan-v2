import cv2, numpy as np, sys, json
from PIL import Image
# usage: crop.py '{"01":"/path.png", ...}'
m=json.loads(sys.argv[1])
cas=cv2.CascadeClassifier('haar.xml')
for n,p in m.items():
    im=Image.open(p).convert('RGB'); W,H=im.size
    g=cv2.cvtColor(np.array(im),cv2.COLOR_RGB2GRAY)
    fs=cas.detectMultiScale(g,1.1,5,minSize=(int(W*.06),int(W*.06)))
    if len(fs):
        x,y,w,h=max(fs,key=lambda r:r[2]); cx,cy=x+w/2,y+h/2; bw=min(W,max(w*3.2,W*.45))
    else:
        cx,cy=W/2,H*.25; bw=W*.8; print('noface',n)
    bh=bw*1.15
    if bh>H: bh=H; bw=min(W,bh/1.15)
    x0=max(0,min(W-bw,cx-bw/2)); y0=max(0,min(H-bh,cy-bh*.38))
    im.crop((int(x0),int(y0),int(x0+bw),int(y0+bh))).resize((400,460),Image.LANCZOS).save(f'players/who{n}.jpg',quality=92)
