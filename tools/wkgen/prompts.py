import sys; sys.path.insert(0,'.')
from content import DRAWN, COVERS
STYLE = ("Create an image: a 3x3 grid of 9 separate square illustrations for an Omani family charades game called Fenjan. "
 "Thin plain cream (#F5ECD9) gutters between the 9 squares and around the edge. "
 "Style for all 9: vibrant warm painterly 3D cartoon illustration (like a modern animated film), rich saturated colors, soft golden lighting, "
 "friendly expressive cartoon characters, Omani people wear white dishdasha with kumma cap or massar turban, women wear modest colorful Omani dress with headscarf. "
 "Each square is a full scene filling its square, the action must be instantly clear. ABSOLUTELY no text, no letters, no numbers, no signs, no logos anywhere. "
 "Squares in reading order, left to right, top to bottom:\n")
out=[]
for cid,name,q,items in DRAWN:
    for h in (0,9):
        part=items[h:h+9]
        out.append((f"{cid}-{h//9+1}", STYLE+"\n".join(f"{i+1}. {d}" for i,(_,_,d) in enumerate(part))))
cv=[d for _,d in COVERS]
CST = STYLE.replace("for an Omani family charades game called Fenjan","as category covers for the charades section of an Omani family game called Fenjan")
out.append(("covers-1", CST+"\n".join(f"{i+1}. {d}" for i,d in enumerate(cv[:9]))))
out.append(("covers-2", CST.replace("3x3 grid of 9","3x3 grid of 9")+"\n".join(f"{i+1}. {d}" for i,d in enumerate(cv[9:]+[
 "a theater mask pair (comedy and tragedy) in gold on a maroon velvet background",
 "a cartoon family laughing on a majlis floor while one member mimes silently",
 "a golden hourglass next to a finger-on-lips gesture, warm stage spotlight",
 "an Omani coffee cup (fenjan) with steam shaped like a question mark, on a carpet",
 "a cartoon grandmother miming a bird flapping, children guessing excitedly",
 "a stage spotlight on an empty wooden stage with a small red curtain"]))))
import json; json.dump(out, open('prompts.json','w'), ensure_ascii=False, indent=0)
print(len(out)); print(out[0][1])
