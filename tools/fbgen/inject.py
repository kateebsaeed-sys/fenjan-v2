import json
R='/home/claude/fenjan-v2/'
s=open(R+'index.html',encoding='utf8').read()
qs=json.load(open('/home/claude/gen/qs.json',encoding='utf8'))
def line(q): return '  '+json.dumps(q,ensure_ascii=False)
def bounds(cid):
    i=s.find('{id:"%s"'%cid); j=s.find('\n ]}',i); return i,j
i,j=bounds('whoami'); head=s[i:s.find('qs:[',i)+4]
s=s[:i]+head+'\n'+',\n'.join(line(q) for q in qs['whoami'])+s[j:]
for cid in ['transfers','guessclub']:
    i,j=bounds(cid); s=s[:j]+',\n'+',\n'.join(line(q) for q in qs[cid])+s[j:]
meta={'wc':("تاريخ كأس العالم","🏆"),'fbrules':("قوانين وتحكيم","🟨"),'fbnick':("ألقاب كروية","🏷️"),'fbnums':("كرة بالأرقام","🔢"),'stadiums':("ملاعب العالم","🏟️"),'gulfball':("كرة الخليج والعرب","🌴")}
i,j=bounds('guessclub'); end=j+len('\n ]}'); assert s[end]==','
s=s[:end]+''.join(',\n {id:"%s", name:"%s", icon:"%s", qs:[\n%s\n ]}'%(k,n,ic,',\n'.join(line(q) for q in qs[k])) for k,(n,ic) in meta.items())+s[end:]
old='FOOT = ["whoami","transfers","guessclub"]'; new='FOOT = ["whoami","transfers","guessclub","wc","fbrules","fbnick","fbnums","stadiums","gulfball"]'
assert s.count(old)==1; s=s.replace(old,new)
open(R+'index.html','w',encoding='utf8').write(s)
v=open(R+'fj/v2.js',encoding='utf8').read(); assert v.count(old)==1
open(R+'fj/v2.js','w',encoding='utf8').write(v.replace(old,new))
a=open(R+'fj/art.js',encoding='utf8').read()
a=a.replace('"wk-football"];','"wk-football", "wc", "fbrules", "fbnick", "fbnums", "stadiums", "gulfball"];')
a=a.replace('"omfood":{"pool":9,"ans":true}}','"omfood":{"pool":9,"ans":true},"whoami":{"pool":6,"ans":true},"wc":{"pool":6,"ans":true},"fbrules":{"pool":6,"ans":true},"fbnick":{"pool":6,"ans":true},"stadiums":{"pool":6,"ans":true},"gulfball":{"pool":6,"ans":true}}')
assert '"whoami":{"pool"' in a and '"gulfball"];' in a
open(R+'fj/art.js','w',encoding='utf8').write(a)
print('ok')
