/* Fenjan Pro layer: new home page, day/night theme, settings sheet and side menu.
   Loaded last. It only re-binds the home "menu" screen and the top bar; the game rules are untouched.
   Settings live in localStorage "fj-pro"; sound and the hosts keep their own keys from v2.js. */
{
const KEY = "fj-pro";
const DEF = {theme:"system", motion:true, fx:true, scale:1, secs:0, fxPour:true, fxSun:true, fxLamp:true, fxBook:true, fxShatter:true, fxTrail:true, fxRipple:true, fxGlass:true, fxMagic:true};
let S = {...DEF};
try{ S = {...DEF, ...JSON.parse(localStorage.getItem(KEY) || "{}")}; }catch(e){}
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };
const root = document.documentElement;
const dq = matchMedia("(prefers-color-scheme: dark)");
const rq = matchMedia("(prefers-reduced-motion: reduce)");
const ar = n => Number(n).toLocaleString("ar-EG");
const isDark = () => S.theme==="dark" || (S.theme==="system" && dq.matches);

function apply(){
  root.classList.toggle("fj-dark", isDark());
  root.classList.toggle("fj-calm", !S.motion);
  root.classList.toggle("fj-nofx", !S.fx);
  root.style.setProperty("--fjscale", S.scale);
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = isDark() ? "#14050a" : "#5e1019";
  window.dispatchEvent(new Event("fjpro"));
}
window.FJPRO = { get S(){ return S; }, isDark: () => isDark() };
dq.addEventListener ? dq.addEventListener("change", ()=>{ apply(); paintSheet(); }) : dq.addListener(apply);
if(S.secs) ui.seconds = S.secs;
apply();

/* night sky inside the existing background layer */
const bg = document.querySelector(".fjbg");
if(bg && !bg.querySelector(".pnight")){ const n = document.createElement("div"); n.className = "pnight"; bg.appendChild(n); }

/* ---------- icons ---------- */
const I = {
  menu:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>`,
  gear:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`,
  theme:`<span class="stack"><svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></span>`
};

/* ---------- counts (cached once the store is ready) ---------- */
let countsCache = null;
function counts(){
  if(countsCache && countsCache.ready) return countsCache;
  const per = {}; Object.values(bq).forEach(q => { per[q.cat] = (per[q.cat]||0) + 1; });
  (store.qs||[]).forEach(q => { per[q.cat] = (per[q.cat]||0) + 1; });
  const P = window.FJPACKN || {};
  const cats = allCats().filter(c => !c.priv);
  let qs = 0; cats.forEach(c => { qs += Math.max(per[c.id]||0, (P[c.id]||0)*6); });
  countsCache = {cats:cats.length, qs, ready:!!store.ready};
  return countsCache;
}
const round = n => n >= 1000 ? Math.floor(n/100)*100 : n >= 100 ? Math.floor(n/10)*10 : n;

/* ---------- home ---------- */
let introDone = false;
const _vHome = vHome;
vHome = function(){
  if((ui.fjs || "menu") !== "menu") return _vHome.apply(this, arguments);
  const saved = lsGet(LS), canResume = saved && saved.board && Object.values(saved.board).flat().some(t=>!t.used);
  const off = document.body.classList.contains("fj-off");
  const intro = !introDone && S.motion && !rq.matches; introDone = true;
  if(intro){ root.classList.add("pbgintro"); setTimeout(()=>root.classList.remove("pbgintro"), 2400); }
  const c = counts();
  const tag = "كل سؤال فنجان، وكل جواب نقطة".split(" ").map((w,i)=>`<span style="--i:${i}">${w}</span>`).join(" ");
  const covered = allCats().filter(x => !x.priv && (x.cover || COVERS[x.id]));
  const half = Math.ceil(Math.min(covered.length, 32) / 2);
  const rowA = covered.slice(0, half), rowB = covered.slice(half, half*2);
  const tile = x => `<button data-fj="sections" tabindex="-1">${catVisual(x,"")}<span class="nm">${esc(x.name)}</span></button>`;
  const row = (l, cls, d) => l.length ? `<div class="prow ${cls}" style="--d:${d}s" aria-hidden="true">${l.map(tile).join("")}${l.map(tile).join("")}</div>` : "";
  return `<div class="view fjmenuv pro ${intro?"pintro":""}">
  <header class="pnav">
    <div class="pnav-s">
      <button class="picon" data-pro="menu" aria-label="القائمة" aria-controls="pmenu">${I.menu}</button>
      <img class="pnav-logo" src="fj/logo-s.webp" alt="فنجان">
      <nav class="pnav-links" aria-label="الألعاب"><button data-fj="sections">الفئات</button><button data-act="lettersmenu">الحروف</button><a href="trick.html">الخدعة</a><button data-fj="priv">برايفت</button></nav>
    </div>
    <div class="pnav-e">
      <button class="picon" data-pro="theme" aria-label="${isDark()?"الوضع النهاري":"الوضع الليلي"}">${I.theme}</button>
      <button class="picon" data-pro="settings" aria-label="الإعدادات" aria-controls="psheet">${I.gear}</button>
    </div>
  </header>

  <section class="phero">
    <div class="plogo">
      <img src="fj/logo.webp" alt="فنجان · لعبة الجمعات العُمانية">
      <span class="pshine" aria-hidden="true"></span>
      <svg class="psteam" viewBox="0 0 40 80" aria-hidden="true"><path d="M20 78c-8-10 8-18 0-28s8-18 0-28"/><path d="M12 78c-6-9 6-16 0-25s6-16 0-24"/><path d="M28 78c-6-9 6-16 0-25s6-16 0-24"/></svg>
    </div>
    <p class="ptag">${tag}</p>
    <p class="pmeta">${c.cats ? `<b>${ar(c.cats)}</b> فئة و<b>+${ar(round(c.qs))}</b> سؤال، تلعبونها فريقين في المجلس` : "لعبة أسئلة للجمعات والعائلة والربع"}</p>
    ${off ? "" : `<img class="fjmini" src="fj/welcome.webp" alt="">`}
  </section>

  <div class="fjmodes pmodes">
    <button class="fjmode cat" style="--i:0" data-fj="sections"><span class="pglare"></span><img class="fjmodelogo" src="fj/logo-cats-s.webp" alt="لعبة الفئات"><p>٦ فئات، ٣٦ سؤال، ومعاهم ٣ وسائل مساعدة</p><span class="gbtn">العب الآن ▶</span></button>
    <button class="fjmode let" style="--i:1" data-act="lettersmenu"><span class="pglare"></span><img class="fjmodelogo" src="fj/logo-letters-s.webp" alt="لعبة الحروف"><p>تحدي سرعة وذكاء وربط الحروف</p><span class="gbtn">العب الآن ▶</span></button>
    <a class="fjmode trk" style="--i:2" href="trick.html"><span class="pglare"></span><img class="fjmodelogo" src="fj/logo-trick-s.webp" alt="لعبة الخدعة"><p>كل واحد من جواله: اكتب جواب مزيّف واخدع الباقين</p><span class="gbtn">العب الآن ▶</span></a>
  </div>

  <div class="pdock">
    ${canResume ? `<button class="hot" data-act="resume"><span>↺</span>كمّل اللعبة</button>` : ""}
    <button data-fj="quick"><span>🎲</span>فئات عشوائية</button>
    <button data-fj="priv"><span>🔒</span>برايفت</button>
    <button data-pro="tohelp"><span>📖</span>وسائل المساعدة</button>
    <button data-fj="fjoff"><span>${off?"☕":"🙈"}</span>${off?"رجّع فنجان":"بدون فنجان"}</button>
  </div>

  <section class="psec" id="phelp">
    <h2>دليل اللعب</h2>
    <p class="sub">اقلبوا الصفحات: خطوات اللعبة ووسائل المساعدة</p>
    ${window.FJFX ? FJFX.book() : ""}
  </section>

  ${rowA.length ? `<section class="psec ptrailzone">
    <h2>من الفئات</h2>
    <p class="sub">حرّكوا الماوس أو إصبعكم هنا، وكل أسبوع تنزل فئات جديدة</p>
    <div class="pribbon">${row(rowA,"",70)}${row(rowB,"rev",80)}</div>
    <div class="pcenter"><button class="gbtn" data-fj="sections">تصفّح كل الفئات ▶</button></div>
  </section>` : ""}

  <footer class="pfoot"><img src="fj/logo-s.webp" alt="فنجان"><span>لعبة الجمعات العُمانية</span><button data-pro="settings">الإعدادات</button><button data-pro="menu">كل الألعاب</button><a class="plegal" href="privacy.html">الخصوصية</a><a class="plegal" href="terms.html">الشروط</a></footer>
  </div>`;
};

/* gear on every other screen */
const _tb = topbar;
topbar = function(extra){
  return _tb(extra).replace('<div class="row">', `<div class="row"><button class="pgear" data-pro="menu" aria-label="القائمة">${I.menu}</button><button class="pgear" data-pro="settings" aria-label="الإعدادات">${I.gear}</button>`);
};

/* ---------- overlays ---------- */
const scrim = document.createElement("div"); scrim.className = "pscrim";
const menu = document.createElement("aside"); menu.id = "pmenu"; menu.className = "ppanel"; menu.setAttribute("aria-label","القائمة"); menu.setAttribute("role","dialog"); menu.setAttribute("aria-modal","true");
const sheet = document.createElement("aside"); sheet.id = "psheet"; sheet.className = "ppanel"; sheet.setAttribute("aria-label","الإعدادات"); sheet.setAttribute("role","dialog"); sheet.setAttribute("aria-modal","true");
document.body.append(scrim, menu, sheet);
let openEl = null, lastFocus = null;

function paintMenu(){
  const saved = lsGet(LS), canResume = saved && saved.board && Object.values(saved.board).flat().some(t=>!t.used);
  const items = [
    `<button data-fj="menu" data-close><i>⌂</i>الرئيسية</button>`,
    canResume ? `<button data-act="resume" data-close><i>↺</i>كمّل اللعبة</button>` : "",
    `<hr>`,
    `<button data-fj="sections" data-close><i>🃏</i>لعبة الفئات<small>٦ فئات</small></button>`,
    `<button data-act="lettersmenu" data-close><i>🔠</i>لعبة الحروف<small>خلايا</small></button>`,
    `<a href="trick.html"><i>🎭</i>لعبة الخدعة<small>من الجوال</small></a>`,
    `<hr>`,
    `<button data-fj="quick" data-close><i>🎲</i>فئات عشوائية</button>`,
    `<button data-fj="priv" data-close><i>🔒</i>برايفت</button>`,
    `<button data-pro="tohelp" data-close><i>📖</i>وسائل المساعدة</button>`,
    `<hr>`,
    `<button data-pro="account" data-close><i>👤</i>حسابي</button>`,
    `<button data-pro="settings"><i>⚙️</i>الإعدادات</button>`
  ].filter(Boolean);
  menu.innerHTML = `<header><img src="fj/logo-s.webp" alt="فنجان"><button class="x" data-pro="close" aria-label="إغلاق">✕</button></header>
    <nav class="pmenu-list">${items.map((h,i)=>h.replace(/^<(\w+)/, `<$1 style="--i:${i}"`)).join("")}</nav>`;
}

function paintSheet(){
  const muted = localStorage.getItem("fj-mute")==="1";
  const off = document.body.classList.contains("fj-off");
  const seg = (k, opts) => `<div class="pseg" role="group">${opts.map(([v,l])=>`<button data-set="${k}:${v}" aria-pressed="${String(S[k])===String(v)}">${l}</button>`).join("")}</div>`;
  const sw = (id, on, label, hint) => `<div class="prow2"><span><b>${label}</b>${hint?`<small>${hint}</small>`:""}</span><button class="pswitch" role="switch" aria-checked="${on}" aria-label="${label}" ${id}></button></div>`;
  sheet.innerHTML = `<header><h2>الإعدادات</h2><button class="x" data-pro="close" aria-label="إغلاق">✕</button></header>
    <div class="pset"><b>المظهر</b><p>النهاري بالألوان الأصلية، والليلي يطفي الإضاءة للجمعات بالليل</p>
      ${seg("theme", [["light","☀️ نهاري"],["dark","🌙 ليلي"],["system","📱 حسب الجهاز"]])}</div>
    <div class="pset">
      ${sw(`data-pro="mute"`, !muted, "الصوت", "صوت فنجان وفنجانة")}
      ${sw(`data-fj="fjoff"`, !off, "فنجان وفنجانة", "المضيفين على جنب الشاشة")}
    </div>
    <div class="pset">
      ${sw(`data-set="motion:${!S.motion}"`, S.motion, "الحركة", "دخول الشعار وميلان البطاقات")}
      ${sw(`data-set="fx:${!S.fx}"`, S.fx, "كل المؤثرات", "تطفيها كلها مرة وحدة لو الجهاز بطيء")}
    </div>
    <div class="pset pfxlist" ${S.fx && S.motion ? "" : "data-dim"}><b>المؤثرات</b>
      ${[["fxPour","صبّة القهوة","الفنجان يتعبّى وأنتم تنزلون في الصفحة"],["fxSun","الغروب","السماء تغرب مع النزول في الوضع النهاري"],["fxLamp","فانوس الليل","في الوضع الليلي الماوس يصير فانوس يضوي القلعة"],["fxBook","كتاب الدليل","دليل اللعب كتاب تقلبون صفحاته"],["fxMagic","لمسات السحر","شموع طايرة وغبار ذهبي يلحق الماوس وحبر يكتب العناوين"],["fxShatter","تكسّر الشاشة","الشاشة تتكسّر لما تبدأون لعبة"],["fxTrail","أثر الصور","صور الفئات تلحق الماوس"],["fxRipple","تموّج الماء","الضغط على الخلفية يموّجها"],["fxGlass","الزجاج السائل","الشريط العلوي زجاج يكسر الضوء"]]
        .map(([k,l,h])=>sw(`data-set="${k}:${S[k]===false}"`, S[k]!==false, l, h)).join("")}
    </div>
    <div class="pset"><b>مدة السؤال</b><p>الوقت اللي يبدأ فيه كل سؤال، وتقدرون تغيّرونه قبل كل لعبة</p>
      <div class="pseg" role="group">${[30,45,60,90,120].map(x=>`<button data-set="secs:${x}" aria-pressed="${ui.seconds==x}">${ar(x)}</button>`).join("")}</div></div>
    <div class="pset"><b>حجم الواجهة</b>
      <input class="prange" type="range" min="0.85" max="1.2" step="0.05" value="${S.scale}" data-range="scale" aria-label="حجم الواجهة">
      <div class="pscale"><span>أصغر</span><span>${ar(Math.round(S.scale*100))}٪</span><span>أكبر</span></div></div>
    <button class="preset" data-pro="reset">رجّع الإعدادات الأصلية</button>`;
}

function open(el){
  if(openEl && openEl!==el) openEl.classList.remove("on");
  lastFocus = openEl ? lastFocus : document.activeElement;
  (el===menu ? paintMenu : paintSheet)();
  openEl = el; el.classList.add("on"); scrim.classList.add("on"); document.body.style.overflow = "hidden";
  setTimeout(()=>{ const f = el.querySelector(".x"); f && f.focus(); }, 60);
}
function close(){
  if(!openEl) return; openEl.classList.remove("on"); scrim.classList.remove("on"); openEl = null; document.body.style.overflow = "";
  if(lastFocus && document.contains(lastFocus)) lastFocus.focus(); lastFocus = null;
}
scrim.addEventListener("click", close);
document.addEventListener("keydown", e => {
  if(e.key==="Escape" && openEl) close();
  if(e.key==="Tab" && openEl){ const f = [...openEl.querySelectorAll("button,a,input")].filter(x=>!x.disabled); if(!f.length) return;
    const a = f[0], z = f[f.length-1]; if(e.shiftKey && document.activeElement===a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey && document.activeElement===z){ e.preventDefault(); a.focus(); } }
});

/* game buttons inside the panels: the app's own handler only listens on #app, so forward them */
function forward(btn){ const t = document.createElement("button"); t.dataset.act = btn.dataset.act; t.hidden = true; app.appendChild(t); t.click(); t.remove(); }

window.addEventListener("click", e => {
  const inPanel = e.target.closest(".ppanel");
  const s = e.target.closest("[data-set]");
  if(s){ const [k, v] = s.dataset.set.split(":");
    if(k==="secs"){ S.secs = +v; ui.seconds = +v; if(ui.view==="home") render(); }
    else S[k] = v==="true" ? true : v==="false" ? false : v;
    save(); apply(); paintSheet(); return; }
  const p = e.target.closest("[data-pro]");
  if(p){ const v = p.dataset.pro;
    if(v==="menu") open(menu);
    else if(v==="settings") open(sheet);
    else if(v==="close") close();
    else if(v==="theme"){ S.theme = isDark() ? "light" : "dark"; save(); apply(); p.setAttribute("aria-label", isDark()?"الوضع النهاري":"الوضع الليلي"); }
    else if(v==="mute"){ const m = document.getElementById("fjmute"); if(m) m.click(); paintSheet(); }
    else if(v==="account"){ close(); const a = document.getElementById("fjacct"); if(a){ a.hidden = false; a.click(); } }
    else if(v==="tohelp"){ close(); const go = () => { const h = document.getElementById("phelp"); h && h.scrollIntoView({behavior: S.motion ? "smooth" : "auto", block:"start"}); };
      if(ui.view!=="home" || (ui.fjs||"menu")!=="menu"){ ui.view = "home"; ui.fjs = "menu"; render(); setTimeout(go, 50); } else go(); }
    else if(v==="reset"){ S = {...DEF}; save(); apply(); paintSheet(); }
    return; }
  if(inPanel){
    const a = e.target.closest("[data-act]"); if(a){ close(); forward(a); return; }
    const f = e.target.closest("[data-fj]");
    if(f){ if(f.dataset.fj==="fjoff") setTimeout(paintSheet, 30); else close(); }
    if(e.target.closest("a[href]")) close();
  }
}, true);
document.addEventListener("input", e => {
  const r = e.target.closest("[data-range]"); if(!r) return;
  S[r.dataset.range] = +r.value; save(); apply();
  const l = sheet.querySelector(".pscale span:nth-child(2)"); if(l) l.textContent = ar(Math.round(S.scale*100)) + "٪";
});

/* ---------- pointer: card tilt + background parallax ---------- */
const fine = matchMedia("(hover:hover) and (pointer:fine)");
let raf = 0, px = 0, py = 0;
document.addEventListener("pointermove", e => {
  if(!fine.matches || !S.motion || rq.matches) return;
  const card = e.target.closest && e.target.closest(".pmodes .fjmode");
  document.querySelectorAll(".pmodes .fjmode.tilting").forEach(c => { if(c!==card){ c.classList.remove("tilting"); c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); } });
  if(card){ const r = card.getBoundingClientRect(), x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
    card.classList.add("tilting"); card.style.setProperty("--ry", ((x-.5)*12).toFixed(2)+"deg"); card.style.setProperty("--rx", ((.5-y)*10).toFixed(2)+"deg");
    card.style.setProperty("--mx", (x*100).toFixed(1)+"%"); card.style.setProperty("--my", (y*100).toFixed(1)+"%"); }
  px = e.clientX/innerWidth - .5; py = e.clientY/innerHeight - .5;
  if(!raf) raf = requestAnimationFrame(() => { raf = 0;
    if(bg && ui.view==="home" && !root.classList.contains("pbgintro")) bg.style.transform = `translate3d(${(-px*16).toFixed(1)}px,${(-py*10).toFixed(1)}px,0) scale(1.04)`;
    else if(bg) bg.style.transform = ""; });
}, {passive:true});
document.addEventListener("pointerleave", () => { if(bg) bg.style.transform = ""; });

/* repaint once the categories have loaded (counts + ribbon) */
let waited = 0;
const tick = setInterval(() => { waited++;
  if(store.ready || waited > 40){ clearInterval(tick); countsCache = null; if(ui.view==="home" && (ui.fjs||"menu")==="menu" && !openEl) render(); }
}, 250);

if(ui.view==="home") render();
}
