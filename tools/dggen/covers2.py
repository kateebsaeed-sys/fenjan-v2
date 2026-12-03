from cut import cut
import json
U='/mnt/user-data/uploads/download/'
M={1:['dg-passport','dg-landmark','dg-wonders','dg-currency','dg-airport','dg-maps','dg-flagdesc','dg-oldflags','dg-city'],
   2:['dg-dress','dg-world','dg-capcur','dg-leaders','dg-europe','dg-levant','dg-ksa','dg-kw','dg-sy'],
   3:['dg-jo','dg-bh','dg-us','dg-eg','dg-ly','dg-iq','dg-lb','dg-qa','dg-ps'],
   4:['dg-ae','dg-om','dg-kwareas']}
CR=json.load(open('credits.json'))
n=0
for s,ids in M.items():
    ps=cut(f'{U}sheet_dgc0{s}.png')
    for i,cid in enumerate(ids):
        ps[i].save(f'/home/claude/fenjan-v2/fj/c/{cid}.webp',quality=88); n+=1
        CR['cover:'+cid]={'file':f'fj/c/{cid}.webp','generated':True,'drawn':True,'source':f'رسمة ChatGPT بأسلوب فنجان (sheet_dgc0{s}.png، الخانة {i+1})','mods':'قص 402×402 webp'}
json.dump(CR,open('credits.json','w'),ensure_ascii=False,indent=1)
print(n)
