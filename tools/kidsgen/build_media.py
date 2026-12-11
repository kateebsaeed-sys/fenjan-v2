# -*- coding: utf-8 -*-
"""
يكتب kids/data/media.js من كل ما حمّلته السكربتات (القصص، الأناشيد، الفيديوهات، التلاوات)،
فيظهر في التطبيق. يشتغل تلقائيًا بعد fetch_open_media.py و fetch_av.py، وتقدر تشغّله وحده.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIDS = HERE.parents[1] / "kids"
MEDIA = KIDS / "media"
# keep in sync with fetch_av.SURAHS
SURAHS = {1: 7, 112: 4, 113: 5, 114: 6, 108: 3, 103: 3, 110: 3, 109: 6, 111: 5, 107: 7, 106: 4, 105: 5, 97: 5}


def main():
    out = {"stories": [], "videos": [], "songs": [], "quranLocal": {}, "images": []}
    cr = MEDIA / "credits.json"
    if cr.exists():
        c = json.loads(cr.read_text(encoding="utf-8"))
        for slug, s in c.get("stories", {}).items():
            pages = [p for p in s.get("pages", []) if p.get("text") or p.get("img")]
            out["stories"].append({"id": slug, "title": s["title"], "level": s.get("level"), "cover": s.get("cover"),
                                   "pages": pages, "url": s.get("url"), "credit": s.get("credit")})
        out["images"] = [{"file": i["file"], "topic": i["topic"], "credit": f"{i.get('title') or ''} — {i.get('creator') or ''} ({i.get('license')})"}
                         for i in c.get("images", {}).values() if (KIDS / i["file"]).exists()]
    av = MEDIA / "av.json"
    if av.exists():
        import re
        for key, it in json.loads(av.read_text(encoding="utf-8")).get("items", {}).items():
            if it.get("type") == "audio" and (KIDS / it.get("file", "~")).exists():
                out["songs"].append(it); continue
            # every video is shown embedded from YouTube (no file on the site): it plays from YouTube and counts as a view
            m = re.search(r"(?:v=|youtu\.be/)([\w-]{11})", it.get("url") or "")
            yt = it.get("yt") or (m.group(1) if m else None)
            if yt and it.get("type") in ("video", "embed"):
                out["videos"].append({"type": "embed", "yt": yt, "title": it.get("title"), "dur": it.get("dur"),
                                      "channel": it.get("channel"), "kind": it.get("kind") or "edu", "topic": it.get("topic", ""),
                                      "thumb": f"https://i.ytimg.com/vi/{yt}/hqdefault.jpg",
                                      "credit": f"من قناة {it.get('channel') or ''} على يوتيوب"})
    q = MEDIA / "quran"
    if q.exists():
        need = ["001001.mp3"] + [f"{n:03d}{a:03d}.mp3" for n, cnt in SURAHS.items() for a in range(1, cnt + 1)]
        for d in q.iterdir():
            if d.is_dir() and all((d / f).exists() for f in need):
                out["quranLocal"][d.name] = True
    js = ("/* يكتبه tools/kidsgen/build_media.py تلقائيًا بعد التحميل. لا تعدّله يدويًا. */\nwindow.FK_MEDIA = "
          + json.dumps(out, ensure_ascii=False, indent=1) + ";\n")
    (KIDS / "data" / "media.js").write_text(js, encoding="utf-8")
    print(f"kids/data/media.js: {len(out['stories'])} stories, {len(out['videos'])} videos (YouTube embeds), {len(out['songs'])} songs, "
          f"{len(out['images'])} images, local Quran: {', '.join(out['quranLocal']) or 'none'}")


if __name__ == "__main__":
    main()
