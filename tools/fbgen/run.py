import json, sys, os, io, asyncio
from playwright.async_api import async_playwright
from PIL import Image

# usage: run.py jobs.json   ; each job {out: path, fmt: 'webp'|'jpg', ...render data}
async def main(path):
    jobs = json.load(open(path, encoding='utf8'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 1200}, device_scale_factor=1)
        await pg.goto('file://' + os.path.abspath('tpl.html'))
        await pg.evaluate("document.fonts.load('80px Lalezar')"); await pg.evaluate("document.fonts.load('900 80px Cairo')")
        for j in jobs:
            await pg.evaluate('d=>render(d)', j)
            await pg.wait_for_function("[...document.images].every(i=>i.complete)")
            await pg.evaluate("document.fonts.ready")
            png = await pg.locator('#c').screenshot()
            im = Image.open(io.BytesIO(png)).convert('RGB')
            os.makedirs(os.path.dirname(j['out']), exist_ok=True)
            if j['out'].endswith('.webp'): im.save(j['out'], 'WEBP', quality=84, method=6)
            else: im.save(j['out'], 'JPEG', quality=86, optimize=True)
        await b.close()
    print('rendered', len(jobs))
asyncio.run(main(sys.argv[1]))
