import asyncio, os
from playwright.async_api import async_playwright
REPO = '/home/claude/fenjan-v2/'
IDS = ["whoami", "transfers", "guessclub", "wc", "fbrules", "fbnick", "fbnums", "stadiums", "gulfball"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + REPO + 'index.html'); await pg.wait_for_timeout(2500)
        r = await pg.evaluate('ids=>ids.map(id=>{const c=BUILTIN.find(c=>c.id===id); return [id,c&&c.qs.length,c&&[1,2,3].map(l=>c.qs.filter(q=>q[0]==l).length).join("/")]})', IDS)
        print(r); print('page errors', errs[:5])
        files = await pg.evaluate('''ids=>{const out=[];BUILTIN.filter(c=>ids.includes(c.id)).forEach(c=>c.qs.forEach((q,i)=>{const e=q[4]||{}; if(e.media) out.push(e.media.id,e.ansMedia.id); else if(FJ_QART[c.id]) out.push(`fj/q/${c.id}-a${i}.webp`)})); return out}''', IDS)
        miss = [f for f in files if not os.path.exists(REPO + f)]
        print('files', len(files), 'missing', miss[:8])
        await b.close()
asyncio.run(main())
