# Packs everything the website needs from kids/ (without the big videos) into gen/kids_site.zip
import zipfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
K = ROOT / "kids"
out = ROOT / "gen" / "kids_site.zip"
out.parent.mkdir(exist_ok=True)
n = 0
with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as z:
    for p in K.rglob("*"):
        rel = p.relative_to(K).as_posix()
        if p.is_file() and not rel.startswith("media/videos/"):
            z.write(p, "kids/" + rel); n += 1
print(n, "files ->", out, round(out.stat().st_size / 1e6, 1), "MB")
