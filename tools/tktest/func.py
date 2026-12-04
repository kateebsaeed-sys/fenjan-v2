"""Functional scenarios for لعبة الخدعة in LOCAL mode (no server)."""
import asyncio, os, sys, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
from harness import route, BASE, INIT, S, wait_sel

LAG = os.environ.get("LAG", "1") == "1"
Q = "?local=1" + ("&lag=1" if LAG else "")
fails = []
def check(cond, msg):
    print(("  ✓ " if cond else "  ✗ FAIL ") + msg)
    if not cond: fails.append(msg)

async def page(ctx, url, name):
    pg = await ctx.new_page(); pg.name = name
    pg.on("pageerror", lambda e: (print(f"[{name}] PAGEERROR {e}"), fails.append(f"pageerror {name}: {e}")))
    await pg.goto(url); return pg

async def join(ctx, code, name):
    p = await page(ctx, BASE + "trick.html" + Q + "#" + code, name)
    await wait_sel(p, "#nm"); await p.fill("#nm", name); await p.click("[data-a=esave]")
    return p

async def ph(p):
    return await S(p, "S.g && S.g.ph")

async def until(p, expr, t=30, msg=""):
    t0 = time.time()
    while time.time() - t0 < t:
        try:
            if await p.evaluate(expr): return True
        except Exception: pass
        await asyncio.sleep(0.1)
    raise Exception(f"timeout {p.name}: {msg or expr}")

async def play_round(pages, adm, host_tv=None, reload_hook=None):
    eng = host_tv or adm
    await until(eng, "TK.S.g.ph === 'pick'", msg="pick")
    pk = await S(eng, "S.g.pk")
    picker = [p for p in pages if await S(p, "S.me.pid") == pk][0]
    await wait_sel(picker, "[data-a=pc]")
    await picker.click("[data-a=pc] >> nth=0")
    await until(picker, "!!document.querySelector('.pickbtn.on') || !!document.querySelector('.intro')", 5, "pick feedback")
    for p in pages: await wait_sel(p, "#fk", 25)
    for j, p in enumerate(pages):
        await p.fill("#fk", f"خدعة {p.name} {time.time()%1000:.0f}")
        await p.click("[data-a=sendf]")
        await p.wait_for_selector(".sentbox", timeout=3000)
        if reload_hook and j == 1 and reload_hook.get("write"):
            await p.reload(); await p.wait_for_selector(".sentbox, .votebtns", timeout=15000)
            check(True, f"{p.name} still sees its sent answer after reload (write)")
    for p in pages: await wait_sel(p, ".votebtns button", 25)
    for j, p in enumerate(pages):
        await p.click(".votebtns button >> nth=0")
        await p.wait_for_selector(".sentbox", timeout=3000)
        if reload_hook and j == 0 and reload_hook.get("vote"):
            await p.reload(); await p.wait_for_selector(".dock .sentbox, .reveal2", timeout=15000)
            check(True, f"{p.name} still sees its vote after reload")
    for p in pages + ([host_tv] if host_tv else []): await wait_sel(p, ".reveal2", 25)
    await asyncio.sleep(0.3)
    if host_tv: await host_tv.click(".row [data-a=skip]")
    else: await adm.click(".admbar [data-a=adm][data-v=skip]")
    for p in pages: await wait_sel(p, ".results", 15)
    await asyncio.sleep(0.3)
    if host_tv: await host_tv.click(".row [data-a=skip]")
    else: await adm.click(".admbar [data-a=adm][data-v=skip]")

async def set_rounds(p, n):
    await p.click('[data-a=tog][data-v=settings]')
    await p.click(f'[data-a=cfg][data-v=rounds][data-x="{n}"]')

async def scenario_phone(br):
    print("== classic mode (phones): reloads, host reload, finish, host leaves")
    ctx = await br.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    await ctx.add_init_script(INIT); await ctx.route("**/*", route)
    host = await page(ctx, BASE + "trick.html" + Q, "host")
    await host.click("[data-a=create][data-v=phone]")
    await wait_sel(host, "#nm"); await host.fill("#nm", "سعيد"); await host.click("[data-a=esave]")
    await until(host, "TK.S.code.length === 4")
    code = await S(host, "S.code")
    p1 = await join(ctx, code, "سارة"); p2 = await join(ctx, code, "علي")
    pages = [host, p1, p2]
    await until(host, "Object.keys(TK.S.g.pl).length === 3")
    await set_rounds(host, 5)
    await until(p1, "TK.S.g.R === 5", 5, "rounds synced")
    check(True, "rounds setting reaches players")
    await host.click("[data-a=cfg][data-v=start]")
    await play_round(pages, host, reload_hook={"write": True, "vote": True})
    # host reload in the middle of round 2 (write phase)
    await until(host, "TK.S.g.ph === 'pick'")
    pk = await S(host, "S.g.pk"); picker = [p for p in pages if await S(p, "S.me.pid") == pk][0]
    await wait_sel(picker, "[data-a=pc]"); await picker.click("[data-a=pc] >> nth=0")
    for p in pages: await wait_sel(p, "#fk", 25)
    await host.reload()
    await until(host, "TK.S.engine === true && TK.S.g && TK.S.g.ph === 'write'", 15, "host resumes as engine")
    check(True, "host phone reload resumes as the game engine")
    for p in pages:
        await wait_sel(p, "#fk", 25); await p.fill("#fk", "بعد الرجوع " + p.name); await p.click("[data-a=sendf]")
    for p in pages: await wait_sel(p, ".votebtns button", 25)
    for p in pages: await p.click(".votebtns button >> nth=1")
    for p in pages: await wait_sel(p, ".reveal2", 25)
    await host.click(".admbar [data-a=adm][data-v=skip]")
    for p in pages: await wait_sel(p, ".results", 15)
    await host.click(".admbar [data-a=adm][data-v=skip]")
    for r in range(3): await play_round(pages, host)
    for p in pages: await wait_sel(p, ".podium", 20)
    check(True, "game reaches the end (podium) on every phone")
    # no leftover answer in new game
    await host.click(".admbar [data-a=adm][data-v=again]")
    await until(p1, "TK.S.g.ph === 'lobby'", 10)
    check(True, "new game returns everybody to the room")
    # host leaves: players get the 'waiting for host' notice
    await host.close()
    t0 = time.time()
    await until(p1, "!!document.querySelector('.net.away')", 20, "host away notice")
    check(True, f"players see 'waiting for host' notice {time.time()-t0:.1f}s after host phone closes")
    await ctx.close()

async def scenario_tv(br):
    print("== TV mode: full game, admin phone, again")
    ctx = await br.new_context(viewport={"width": 1280, "height": 720})
    await ctx.add_init_script(INIT); await ctx.route("**/*", route)
    tv = await page(ctx, BASE + "trick.html" + Q, "tv")
    await tv.click("[data-a=create][data-v=tv]")
    await until(tv, "TK.S.code.length === 4")
    code = await S(tv, "S.code")
    ps = [await join(ctx, code, n) for n in ("أحمد", "منى", "خالد")]
    await until(tv, "Object.keys(TK.S.g.pl).length === 3")
    await set_rounds(tv, 5)
    await tv.click("[data-a=cfg][data-v=start]")
    for r in range(5): await play_round(ps, ps[0], host_tv=tv)
    await wait_sel(tv, ".podium", 20)
    check(True, "TV game reaches the end")
    for p in ps: await wait_sel(p, ".podium", 20)
    # admin phone uses 'again'
    await ps[0].click(".admbar [data-a=adm][data-v=again]")
    await until(tv, "TK.S.g.ph === 'lobby'", 10)
    check(True, "admin phone command (again) works in TV mode")
    await ctx.close()

async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/google-chrome")
        for sc in (scenario_phone, scenario_tv):
            try: await sc(br)
            except Exception as e: fails.append(f"{sc.__name__}: {e}"); print("  ✗ EXCEPTION", e)
        await br.close()
    print("\nRESULT:", "ALL PASS" if not fails else f"{len(fails)} FAIL: {fails}")

if __name__ == "__main__":
    asyncio.run(main())
