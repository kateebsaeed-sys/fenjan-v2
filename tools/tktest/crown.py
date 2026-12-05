import asyncio
from playwright.async_api import async_playwright
from harness import route, BASE, INIT, S, wait_sel
from func import page, join, until, check, fails, Q
async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await br.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
        await ctx.add_init_script(INIT); await ctx.route("**/*", route)
        host = await page(ctx, BASE + "trick.html" + Q, "host")
        await host.click("[data-a=create][data-v=phone]")
        await until(host, "TK.S.code.length === 4"); code = await S(host, "S.code")
        p1 = await join(ctx, code, "سارة")          # يدخل قبل ما المضيف يخلّص شخصيته
        await until(host, "Object.keys(TK.S.g.pl).length === 1")
        check(await S(host, "S.g.adm") in ("", None), "player who joins first does NOT get the crown")
        await host.fill("#nm", "سعيد"); await host.click("[data-a=esave]")
        await until(host, "TK.S.g.adm === TK.S.me.pid", 5)
        check(True, "crown goes to the host phone once it saves")
        await until(p1, "!document.querySelector('[data-a=cfg][data-v=cat]:not([disabled])')", 5)
        check(True, "player cannot edit categories")
        await br.close()
    print("RESULT:", "ALL PASS" if not fails else fails)
asyncio.run(main())
