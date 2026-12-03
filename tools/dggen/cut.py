import sys, numpy as np
from PIL import Image
def cut(path):
    im=Image.open(path).convert('RGB'); a=np.asarray(im).astype(int); H,W,_=a.shape
    cream=(abs(a[:,:,0]-245)<22)&(abs(a[:,:,1]-236)<22)&(abs(a[:,:,2]-217)<26)
    def runs(frac):
        idx=np.where(frac>0.85)[0]; segs=[]; 
        for i in idx:
            if segs and i==segs[-1][1]+1: segs[-1][1]=i
            else: segs.append([i,i])
        return segs
    def bounds(frac,N):
        s=runs(frac)
        # content intervals between cream runs
        edges=[0]+[x for seg in s for x in seg]+[N-1]
        cells=[]; prev=0
        for seg in s:
            if seg[0]-prev>N*0.2: cells.append((prev,seg[0]))
            prev=seg[1]+1
        if N-prev>N*0.2: cells.append((prev,N))
        return cells
    cols=bounds(cream.mean(0),W); rows=bounds(cream.mean(1),H)
    if len(cols)!=3 or len(rows)!=3:
        cols=[(int(W*i/3),int(W*(i+1)/3)) for i in range(3)]; rows=[(int(H*i/3),int(H*(i+1)/3)) for i in range(3)]
    out=[]
    for r in rows:
        for c in cols:
            p=im.crop((c[0]+4,r[0]+4,c[1]-4,r[1]-4)).resize((402,402),Image.LANCZOS); out.append(p)
    return out
if __name__=='__main__':
    ps=cut(sys.argv[1]); print(len(ps))
