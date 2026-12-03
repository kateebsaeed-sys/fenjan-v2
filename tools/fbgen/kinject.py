import json, re
R='/home/claude/fenjan-v2/'
import sys; sys.path.insert(0,R+'tools/fbgen'); import d_kalak as D
js=json.load(open(R+'tools/fbgen/kqs.json',encoding='utf8'))
s=open(R+'index.html',encoding='utf8').read()
s=re.sub(r'/\* fbk:begin \*/.*?/\* fbk:end \*/\n?','',s,flags=re.S)
i=s.find('{id:"gulfball"'); j=s.find('\n ]}',i)+len('\n ]}'); assert s[j]==','
line=lambda q:'  '+json.dumps(q,ensure_ascii=False)
blk=''.join('\n {id:"%s", name:"%s", icon:"%s", qs:[\n%s\n ]},'%(c,js[c]['name'],js[c]['icon'],',\n'.join(line(q) for q in js[c]['qs'])) for c in D.ORDER)
s=s[:j+1]+'\n/* fbk:begin */'+blk+'\n/* fbk:end */'+s[j+1:]
old='"stadiums","gulfball"]'; new='"stadiums","gulfball",'+','.join('"%s"'%c for c in D.ORDER)+']'
for p in ['index.html','fj/v2.js']:
    t=s if p=='index.html' else open(R+p,encoding='utf8').read()
    t=re.sub(r'"stadiums","gulfball"(,"fbk-[^\]]*)?\]',new,t); assert t.count(new)==1,p
    if p=='index.html': s=t
    else: open(R+p,'w',encoding='utf8').write(t)
open(R+'index.html','w',encoding='utf8').write(s)
a=open(R+'fj/art.js',encoding='utf8').read()
m=re.search(r'window\.FJ_QART=(\{.*\});',a); q=json.loads(m.group(1))
for c in D.ORDER: q[c]={"pool":6,"ans":True}
a=a[:m.start(1)]+json.dumps(q,ensure_ascii=False)+a[m.end(1):]
open(R+'fj/art.js','w',encoding='utf8').write(a); print('ok')
