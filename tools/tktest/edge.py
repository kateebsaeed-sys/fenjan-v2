import asyncio, time
from playwright.async_api import async_playwright
from harness import route, BASE, INIT, S, wait_sel
import func
from func import page, join, until, check, fails, Q

async def hide(p, h=True):
    await p.evaluate(f"Object.defineProperty(document,'hidden',{{get:()=>{str(h).lower()},configurable:true}}); Object.defineProperty(document,'visibilityState',{{get:()=>'{'hidden' if h else 'visible'}',configurable:true}}); document.dispatchEvent(new Event('visibilitychange'))")

async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await br.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        await ctx.add_init_script(INIT); await ctx.route("**/*", route)
        host = await page(ctx, BASE + "trick.html" + Q, "host")
        await host.click("[data-a=create][data-v=phone]")
        await wait_sel(host, "#nm"); await host.fill("#nm", "سعيد"); await host.click("[data-a=esave]")
        await until(host, "TK.S.code.length === 4"); code = await S(host, "S.code")
        p1 = await join(ctx, code, "سارة"); p2 = await join(ctx, code, "علي")
        pages = [host, p1, p2]
        await until(host, "Object.keys(TK.S.g.pl).length === 3")
        await host.click("[data-a=cfg][data-v=start]")
        await until(host, "TK.S.g.ph === 'pick'")
        pk = await S(host, "S.g.pk"); picker = [p for p in pages if await S(p, "S.me.pid") == pk][0]
        await wait_sel(picker, "[data-a=pc]"); await picker.click("[data-a=pc] >> nth=0")
        for p in pages: await wait_sel(p, "#fk", 25)
        # p2 leaves the page (phone locked) during write; the others answer
        await hide(p2)
        await until(host, "Object.values(TK.S.players).some(p => p.w === 1)", 5, "away flag reaches host")
        t0 = time.time()
        for p in (host, p1):
            await p.fill("#fk", "خدعة " + p.name); await p.click("[data-a=sendf]")
        await until(host, "TK.S.g.ph === 'vote'", 10, "vote starts without the away player")
        check(time.time() - t0 < 5, f"round moves on without waiting for the locked phone ({time.time()-t0:.1f}s, timer was 20s)")
        await hide(p2, False)
        await until(host, "Object.values(TK.S.players).every(p => !p.w)", 5, "back")
        for p in pages: await wait_sel(p, ".votebtns button", 25)
        for p in pages: await p.click(".votebtns button >> nth=0")
        for p in pages: await wait_sel(p, ".reveal2", 25)
        r = await S(host, "S.g.r")
        # double tap on «المتابعة»
        await host.dblclick(".admbar [data-a=adm][data-v=skip]")
        await asyncio.sleep(2.5)
        ph = await S(host, "S.g.ph")
        check(ph == "score", f"double-tap on «المتابعة» moves one screen only (now: {ph})")
        await host.click(".admbar [data-a=adm][data-v=skip]")
        await until(host, f"TK.S.g.ph === 'pick' && TK.S.g.r === {r+1}", 8)
        check(True, "next press moves to next round")
        # picker away during pick -> auto pick after ~4s
        pk = await S(host, "S.g.pk"); picker = [p for p in pages if await S(p, "S.me.pid") == pk][0]
        await asyncio.sleep(0.8)
        t0 = time.time(); await hide(picker)
        await until(host, "TK.S.g.ph === 'write'", 15, "auto pick")
        check(time.time() - t0 < 7, f"category auto-picked {time.time()-t0:.1f}s after the picker's phone locked (was 20s)")
        await br.close()
    print("\nRESULT:", "ALL PASS" if not fails else f"FAIL {fails}")
asyncio.run(main())
