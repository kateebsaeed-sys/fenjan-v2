import sys, json, numpy as np
from PIL import Image
# usage: cut.py sheet.png name1,name2,...  -> art/<name>.png (9 cells, row-major; empty name = skip)
def runs(idx):
    r = []; s = p = None
    for i in idx:
        if s is None: s = p = i
        elif i == p + 1: p = i
        else: r.append((s, p)); s = p = i
    if s is not None: r.append((s, p))
    return r
def bounds(frac, n):
    idx = np.where(frac > 0.75)[0]
    gaps = [g for g in runs(idx) if 0.15 * n < (g[0] + g[1]) / 2 < 0.85 * n]
    # keep the two gaps nearest the thirds
    cuts = []
    for t in (n / 3, 2 * n / 3):
        best = min(gaps, key=lambda g: abs((g[0] + g[1]) / 2 - t)) if gaps else None
        if best and abs((best[0] + best[1]) / 2 - t) < n * 0.06: cuts.append(best)
        else: cuts.append((int(t) - 4, int(t) + 4))
    edge = [g for g in runs(idx) if g[0] == 0]; e0 = edge[0][1] + 1 if edge else 0
    edge = [g for g in runs(idx) if g[1] == n - 1]; e1 = edge[0][0] if edge else n
    return [(e0, cuts[0][0]), (cuts[0][1] + 1, cuts[1][0]), (cuts[1][1] + 1, e1)]
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(int)
m = (a.min(axis=2) > 200) & ((a.max(axis=2) - a.min(axis=2)) < 45)
xs = bounds(m.mean(axis=0), a.shape[1]); ys = bounds(m.mean(axis=1), a.shape[0])
names = sys.argv[2].split(',')
k = 0
for y0, y1 in ys:
    for x0, x1 in xs:
        if k < len(names) and names[k]:
            c = im.crop((x0 + 3, y0 + 3, x1 - 3, y1 - 3)).resize((400, 400), Image.LANCZOS)
            c.save(f'art/{names[k]}.png')
        k += 1
print(xs, ys)
