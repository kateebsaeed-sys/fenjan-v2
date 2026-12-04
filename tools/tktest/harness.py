"""Test harness for لعبة الخدعة (LOCAL mode, no server: files are served through Playwright routing).
Simulates phones (mobile viewport, CPU throttling) in classic mode: host phone + N players.
Measures: flip spread between devices, time from tap to screen change, long tasks on each device, JS errors.
"""
import asyncio, json, mimetypes, os, sys, time, statistics
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(os.environ.get("ROOT", str(Path(__file__).resolve().parents[2])))
BASE = "http://fenjan.test/"
CPU = float(os.environ.get("CPU", "4"))
LAG = os.environ.get("LAG", "1") == "1"
N = int(os.environ.get("N", "3"))          # players besides host
ROUNDS = int(os.environ.get("ROUNDS", "3"))
MODE = os.environ.get("MODE", "phone")

INIT = r"""
(() => {
  window.__lt = []; window.__tkPerf = []; window.__flips = []; window.__err = [];
  addEventListener('error', e => __err.push(String(e.message)));
  addEventListener('unhandledrejection', e => __err.push('rej ' + String(e.reason)));
  try{ new PerformanceObserver(l => l.getEntries().forEach(e => __lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({type:'longtask', buffered:true}); }catch(e){}
  window.__loaf = [];
  try{ new PerformanceObserver(l => l.getEntries().forEach(e => { if(e.duration > 80) __loaf.push({d:Math.round(e.duration), st:Math.round(e.startTime), render:Math.round(e.renderStart ? e.startTime + e.duration - e.renderStart : 0), sl:Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), scripts:e.scripts.map(x => [x.invoker, x.sourceFunctionName, Math.round(x.duration), Math.round(x.forcedStyleAndLayoutDuration)]).slice(0,4), k: (document.querySelector('#app>[data-k]')||{}).getAttribute?.('data-k')}); })).observe({type:'long-animation-frame', buffered:true}); }catch(e){}
  let last = '';
  const chk = () => { const a = document.getElementById('app'); const k = a && a.firstElementChild && a.firstElementChild.getAttribute('data-k') || ''; if(k !== last){ last = k; __flips.push([k, Date.now()]); } };
  new MutationObserver(chk).observe(document, {subtree:true, childList:true, attributes:true, attributeFilter:['data-k']});
  // frame gaps (jank): record frames longer than 50ms
  window.__taps = []; let tapT = 0;
  addEventListener('click', e => { if(e.target.closest('[data-a]')) tapT = performance.now(); }, true);
  new MutationObserver(() => { if(tapT){ __taps.push(Math.round(performance.now() - tapT)); tapT = 0; } }).observe(document, {subtree:true, childList:true, characterData:true, attributes:true});
  window.__frames = []; let lf = 0; const fr = t => { if(lf && t - lf > 50) __frames.push(Math.round(t - lf)); lf = t; requestAnimationFrame(fr); }; requestAnimationFrame(fr);
})();
"""

async def route(r):
    url = r.request.url
    if not url.startswith(BASE):
        if "fonts.g" in url or "jsdelivr" in url:
            return await r.abort()
        return await r.continue_()
    p = url[len(BASE):].split("?")[0].split("#")[0] or "index.html"
    f = ROOT / p
    if not f.exists():
        return await r.fulfill(status=404, body="nf")
    ct = mimetypes.guess_type(str(f))[0] or "application/octet-stream"
    await r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ct})

async def newpage(ctx, url, name):
    pg = await ctx.new_page()
    pg.name = name
    pg.on("console", lambda m: m.type in ("error",) and print(f"[{name}] console.{m.type}: {m.text}"))
    pg.on("pageerror", lambda e: print(f"[{name}] PAGEERROR {e}"))
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send("Emulation.setCPUThrottlingRate", {"rate": CPU if name == "host" else 1})
    await pg.goto(url)
    return pg

async def S(pg, expr):
    return await pg.evaluate(f"(() => {{ const S = TK.S; return {expr}; }})()")

async def wait_ph(pg, ph, timeout=40):
    t = time.time()
    while time.time() - t < timeout:
        if await S(pg, "S.g && S.g.ph") == ph and await pg.evaluate("document.querySelector('#app > [data-k]')?.getAttribute('data-k') || ''") != "":
            return True
        await asyncio.sleep(0.05)
    raise Exception(f"{pg.name} timeout waiting {ph} (now {await S(pg, 'S.g && S.g.ph')})")

async def wait_sel(pg, sel, timeout=30):
    await pg.wait_for_selector(sel, timeout=timeout * 1000, state="visible")

async def tap_measure(pg, sel, others, change_check, label):
    """click sel on pg, then measure how long until each page shows change_check true"""
    t0 = time.time()
    await pg.click(sel, timeout=15000)
    res = {}
    pend = [pg] + others
    while pend and time.time() - t0 < 30:
        for p in list(pend):
            if await p.evaluate(change_check):
                res[p.name] = round((time.time() - t0) * 1000)
                pend.remove(p)
        await asyncio.sleep(0.02)
    for p in pend: res[p.name] = None
    print(f"  {label}: " + ", ".join(f"{k}={v}ms" for k, v in res.items()))
    return res

async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"])
        ctx = await br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ar")
        await ctx.add_init_script(INIT)
        await ctx.route("**/*", route)
        q = "?local=1" + ("&lag=1" if LAG else "")
        host = await newpage(ctx, BASE + "trick.html" + q, "host")
        await host.click(f'[data-a=create][data-v={MODE}]')
        pages = []
        if MODE == "phone":
            await wait_sel(host, "#nm"); await host.fill("#nm", "مضيف"); await host.click('[data-a=esave]')
            pages.append(host)
        await host.wait_for_function("TK.S.code && TK.S.code.length === 4")
        code = await S(host, "S.code")
        print("room", code, "CPU", CPU, "LAG", LAG)
        for i in range(N):
            p = await newpage(ctx, BASE + "trick.html" + q + "#" + code, f"p{i+1}")
            await wait_sel(p, "#nm"); await p.fill("#nm", f"لاعب{i+1}"); await p.click('[data-a=esave]')
            pages.append(p)
        adm = pages[0] if MODE == "phone" else host
        await adm.wait_for_function(f"Object.keys(TK.S.g.pl).length === {len(pages)}", timeout=20000)
        await asyncio.sleep(0.5)
        # 3 rounds quick
        start_sel = '[data-a=cfg][data-v=rounds][data-x="5"]'
        await asyncio.sleep(0.3)
        others = [p for p in pages if p is not adm]
        metrics = {"pick": [], "send": [], "vote": [], "next": []}
        await tap_measure(adm, '[data-a=cfg][data-v=start]', others + ([host] if MODE != "phone" else []), "TK.S.g && TK.S.g.ph === 'pick' && !!document.querySelector('.turn')", "start→pick")
        for r in range(ROUNDS):
            print(f"round {r+1}")
            await wait_ph(adm, "pick")
            pk = await S(adm, "S.g.pk")
            picker = None
            for p in pages:
                if await S(p, "S.me.pid") == pk: picker = p
            await asyncio.sleep(0.4)
            rest = [p for p in pages if p is not picker]
            m = await tap_measure(picker, '[data-a=pc]', rest, "!!document.querySelector('.intro, .pq, .qbox')", f"pick by {picker.name} → intro visible")
            metrics["pick"].append(m)
            # write answers
            for p in pages: await wait_sel(p, "#fk", 20)
            for j, p in enumerate(pages):
                await p.fill("#fk", f"جواب مزيف {j} {r}")
                t0 = time.time(); await p.click('[data-a=sendf]')
                await p.wait_for_selector(".sentbox, .votebtns", timeout=15000)
                metrics["send"].append(round((time.time() - t0) * 1000))
            # vote
            for p in pages: await wait_sel(p, ".votebtns button", 25)
            for p in pages:
                t0 = time.time(); await p.click(".votebtns button >> nth=0")
                await p.wait_for_selector(".dock .waitbar, .reveal2", timeout=15000)
                metrics["vote"].append(round((time.time() - t0) * 1000))
            for p in pages: await wait_sel(p, ".reveal2", 25)
            await asyncio.sleep(1.0)
            m = await tap_measure(adm, '.admbar [data-a=adm][data-v=skip]', others, "!!document.querySelector('.results') && !document.querySelector('.reveal2')", "skip reveal→score")
            metrics["next"].append(m)
            await asyncio.sleep(0.8)
            if r < ROUNDS - 1:
                m = await tap_measure(adm, '.admbar [data-a=adm][data-v=skip]', others, "!!document.querySelector('.turn')", "skip score→pick")
                metrics["next"].append(m)
        # report
        print("\n=== REPORT ===")
        print("send tap→feedback ms:", metrics["send"], "median", statistics.median(metrics["send"]))
        print("vote tap→feedback ms:", metrics["vote"], "median", statistics.median(metrics["vote"]))
        allp = pages + ([host] if MODE != "phone" else [])
        flips = {p.name: await p.evaluate("__flips") for p in allp}
        # spread per key (base key without role prefix)
        bykey = {}
        for nm, fl in flips.items():
            for k, t in fl:
                kk = k.split("-", 1)[1] if "-" in k else k
                bykey.setdefault(kk, {})[nm] = t
        spreads = [max(v.values()) - min(v.values()) for k, v in bykey.items() if len(v) == len(allp) and k]
        if spreads: print("flip spread ms: median", statistics.median(spreads), "max", max(spreads), "n", len(spreads))
        for p in allp:
            lt = await p.evaluate("__lt"); fr = await p.evaluate("__frames"); er = await p.evaluate("__err")
            tot = sum(d for _, d in lt)
            pf = await p.evaluate("__tkPerf")
            if pf:
                ds = sorted(d for d, _ in pf); byph = {}
                for d, ph in pf: byph.setdefault(ph, []).append(d)
                print(f"{p.name}: draws={len(ds)} median={statistics.median(ds)}ms p90={ds[int(len(ds)*.9)]}ms max={ds[-1]}ms | by phase max: " + ", ".join(f"{k}:{max(v)}({len(v)})" for k, v in byph.items()))
            if p.name == "host":
                lo = await p.evaluate("__loaf")
                for e in sorted(lo, key=lambda x: -x['d'])[:8]: print("   LOAF", e)
            tp = await p.evaluate("__taps"); print(f"{p.name}: tap→first DOM change ms: median {statistics.median(tp) if tp else '-'} max {max(tp or [0])} n {len(tp)}")
            print(f"{p.name}: longtasks={len(lt)} total={tot}ms max={max([d for _, d in lt] or [0])}ms | janky frames(>50ms)={len(fr)} worst={max(fr or [0])}ms | errors={er[:3]}")
        await br.close()

if __name__ == "__main__":
    asyncio.run(main())
