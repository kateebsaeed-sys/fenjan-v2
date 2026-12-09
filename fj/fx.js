/* Fenjan effects layer (loaded after pro.js).
   Pour scroll, sunset scroll, night lantern, flip book, glass shatter, photo trail, water ripple, liquid glass.
   Every effect has its own switch in the settings sheet, and all of them stop with reduced motion. */
{
const P = window.FJPRO;
const root = document.documentElement;
const rq = matchMedia("(prefers-reduced-motion: reduce)");
const fine = matchMedia("(hover:hover) and (pointer:fine)");
const ar = n => Number(n).toLocaleString("ar-EG");
const clamp = (v, a=0, b=1) => Math.min(b, Math.max(a, v));
const smooth = t => t*t*(3-2*t);
const live = () => P.S.fx && P.S.motion && !rq.matches;
const on = k => live() && P.S[k] !== false;
const isHome = () => ui.view==="home" && (ui.fjs||"menu")==="menu";

/* ---------- SVG filters for liquid glass and water ---------- */
const defs = document.createElementNS("http://www.w3.org/2000/svg","svg");
defs.setAttribute("width","0"); defs.setAttribute("height","0"); defs.setAttribute("aria-hidden","true"); defs.style.position = "absolute";
defs.innerHTML = `
  <filter id="pglass" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.02" numOctaves="2" seed="7" result="n"/><feGaussianBlur in="n" stdDeviation="2" result="b"/><feDisplacementMap in="SourceGraphic" in2="b" scale="38" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="pwater" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.02" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter>`;
document.body.appendChild(defs);

/* ---------- background layers: sunset, lantern, coffee ---------- */
const bg = document.querySelector(".fjbg");
const wave = (amp, per, ph) => { let d = `M0 ${40+Math.sin(ph)*amp}`; for(let x=20; x<=2400; x+=20) d += ` L${x} ${(40+Math.sin(x/per*2*Math.PI+ph)*amp).toFixed(1)}`; return d + " V90 H0Z"; };
const fx = document.createElement("div"); fx.className = "pfx"; fx.setAttribute("aria-hidden","true");
fx.innerHTML = `<div class="psun"></div><div class="plamp"></div>
  <div class="ppour"><svg class="pwave" viewBox="0 0 2400 90" preserveAspectRatio="none"><path class="w2" d="${wave(9,600,1.3)}"/><path class="w1" d="${wave(12,600,0)}"/></svg>
  <span class="pcrema"></span>${Array.from({length:9},(_,i)=>`<i style="--x:${8+i*10.5}%;--d:${3+i%4}s;--s:${4+(i*7)%9}px;--w:${(i*1.3)%4}s"></i>`).join("")}</div>`;
(bg ? bg.after(fx) : document.body.prepend(fx));

let fill = 0, sun = 0, sraf = 0;
function onScroll(){
  if(sraf) return;
  sraf = requestAnimationFrame(() => { sraf = 0;
    const home = isHome(), dark = P.isDark();
    const max = root.scrollHeight - innerHeight, p = home && max > 0 ? clamp(scrollY / max) : 0;
    fill = on("fxPour") ? smooth(clamp((p - .1) / .82)) : 0;
    sun = on("fxSun") && !dark ? smooth(clamp(p / .6)) : 0;
    fx.style.setProperty("--fill", fill.toFixed(4));
    fx.style.setProperty("--sun", sun.toFixed(4));
    if(bg){ bg.style.filter = sun > .001 ? `sepia(${(sun*.35).toFixed(3)}) saturate(${(1+sun*.35).toFixed(3)}) brightness(${(1-sun*.28).toFixed(3)}) hue-rotate(${(-sun*14).toFixed(1)}deg)` : ""; }
    root.classList.toggle("p-poured", fill > .55);
  });
}
addEventListener("scroll", onScroll, {passive:true});
addEventListener("resize", onScroll);

/* lantern follows the pointer (or the last touch) */
let lx = innerWidth/2, ly = innerHeight*.32;
addEventListener("pointermove", e => { lx = e.clientX; ly = e.clientY; if(root.classList.contains("p-lamp")){ fx.style.setProperty("--lx", lx+"px"); fx.style.setProperty("--ly", ly+"px"); } }, {passive:true});

function sync(){
  root.classList.toggle("p-lamp", on("fxLamp") && P.isDark() && isHome());
  root.classList.toggle("p-glass", on("fxGlass"));
  root.classList.toggle("p-home", isHome());
  fx.style.setProperty("--lx", lx+"px"); fx.style.setProperty("--ly", ly+"px");
  onScroll();
}
addEventListener("fjpro", sync);

/* ---------- flip book ----------
   Cover, contents, the three steps, the helpers, one page per section with its picture, then the end.
   Desktop shows two-page spreads (leaf fronts on the left, backs on the right); phones show one page at a time. */
const SECT = {
  private:"أسئلة تكتبونها بنفسكم عن عائلتكم وربعكم، وما تنفتح إلا بالكود الخاص. مثالية للأعراس والجمعات الخاصة.",
  oman:"تاريخ عُمان وولاياتها ومعالمها وتراثها وأمثالها وأكلاتها. القسم اللي يبيّن منو ولد البلد صدق.",
  general:"اقتصاد وسياسة ومعلومات عامة من كل مكان. أسئلة تنفع أي جمعة وأي عمر.",
  islamic:"خمّن السورة، أكمل الآية، الأنبياء والصحابة والسيرة. يعرفها الصغير قبل الكبير.",
  football:"لاعبين وأندية وانتقالات وشعارات وكؤوس، من دوري الخليج لين كأس العالم.",
  geo:"خمّن الدولة من علمها أو جوازها أو عملتها أو معالمها، وعواصم وخرائط.",
  langs:"كلمة من الفرنسي أو الإسباني أو التركي أو الياباني أو الهندي، وعليكم المعنى.",
  english:"كلمات إنجليزية بالصور: مهن وفواكه وحيوانات وأماكن. ممتازة للصغار اللي يتعلمون.",
  fame:"قادة وعلماء ونجوم هوليوود ومغنين وأبطال رياضة ومشاهير السوشال. شوف الصورة وقول منو.",
  mind:"ألغاز وحزاوي، حساب ذهني، أكمل التسلسل، وخمّن بالإيموجي. تحتاج تفكير مب حفظ.",
  pics:"صورة قدامكم، وعليكم تعرفون وش هي أو وين هي: صور عشوائية وأنمي وعُمان.",
  wk:"واحد يمثّل بدون ولا كلمة والباقين يخمنون: ٦٠ ثم ٤٠ ثم ٣٠ ثانية. ضحك مضمون.",
  group:"فئات أضافها لاعبين فنجان، وتزيد مع الوقت."
};
let PG = [];
function PAGES(){
  const H = HELPERS, groups = (window.FJ_GROUPS||[]).map(g => ({g, cats: window.FJ_groupCats ? FJ_groupCats(g) : []}))
    .filter(x => x.g.k==="private" || x.cats.length);
  const cov = allCats().filter(c => !c.priv && (c.cover || COVERS[c.id])).slice(0, 3);
  const pages = [
    {k:"pcover", h:`<img src="fj/logo-s.webp" alt=""><h3>دليل اللعب</h3><p>اقلبوا الصفحة</p>`},
    {k:"toc"},   // filled below once page numbers are known
    {h:`<span class="pn">١</span><h3>اختاروا ٦ فئات</h3><p>من أي قسم تبونه، أو خلّوها عشوائية.</p><div class="pthumbs">${cov.map(c=>catVisual(c,"")).join("")}</div>`},
    {h:`<span class="pn">٢</span><h3>سمّوا الفريقين</h3><p>حددوا اسم كل فريق، واختاروا مدة السؤال من ٣٠ ثانية لين دقيقتين.</p><div class="pvs"><b>🦁</b><i>VS</i><b>🦅</b></div>`},
    {h:`<span class="pn">٣</span><h3>جاوبوا واجمعوا النقاط</h3><p>٣٦ سؤال بثلاث مستويات، والفريق اللي يجمع أكثر يفوز.</p><div class="ppts"><b>٢٠٠</b><b>٤٠٠</b><b>٦٠٠</b></div>`},
    {k:"help", h:`<h3>وسائل المساعدة</h3><p class="sm">كل وسيلة مرة وحدة لكل فريق</p>${H.slice(0,2).map(x=>`<div class="phl"><i>${x.i}</i><b>${esc(x.n)}</b><span>${esc(x.d)}</span></div>`).join("")}`},
    {h:`${H.slice(2).map(x=>`<div class="phl"><i>${x.i}</i><b>${esc(x.n)}</b><span>${esc(x.d)}</span></div>`).join("")}<div class="phl"><i>🎭</i><b>ولا كلمة</b><span>امسح الباركود، شوف الصورة، ومثّلها: ٦٠ ثم ٤٠ ثم ٣٠ ثانية</span></div>`}
  ];
  const secStart = pages.length;
  groups.forEach(({g, cats}) => {
    const name = g.h.replace(/\s*🔒/, ""), thumbs = cats.filter(c => c.cover || COVERS[c.id]).slice(0, 4);
    const go = g.k==="private" ? `data-fj="priv"` : `data-fj="group:${g.k}"`;
    pages.push({k:"sec", sec:g.k, name, h:`<div class="psecimg"><img src="fj/g/${g.k}.webp" alt="" loading="lazy"></div>
      <h3>${esc(name)}${g.k==="private"?" 🔒":""}</h3><p>${SECT[g.k] || "فئات متنوعة تنتظركم."}</p>
      ${cats.length ? `<p class="pcount">${ar(cats.length)} ${cats.length<=10?"فئات":"فئة"}${thumbs.length?":":""}</p>` : ""}
      ${thumbs.length ? `<div class="pchips">${thumbs.map(c=>`<span>${catVisual(c,"")}<b>${esc(c.name)}</b></span>`).join("")}</div>` : ""}
      <button class="rbtn" ${go}>افتح القسم</button>`});
  });
  pages.push({k:"ready", h:`<h3>جاهزين؟</h3><p>الفناجين صارت حامية، اختاروا لعبتكم.</p><button class="gbtn" data-fj="sections">لعبة الفئات ▶</button><button class="rbtn" data-act="lettersmenu">لعبة الحروف</button>`});
  if(pages.length % 2) pages.push({k:"orn", h:`<div class="porn">✦</div><p class="pquote">كل سؤال فنجان،<br>وكل جواب نقطة</p><div class="porn">✦</div>`});
  pages.push({k:"endcover", h:`<img src="fj/logo-s.webp" alt=""><p>لعبة الجمعات العُمانية</p>`});
  /* contents page */
  const row = (label, p) => `<button data-book="page:${p}"><span>${label}</span><i></i><b>${ar(p+1)}</b></button>`;
  pages[1].h = `<h3>الفهرس</h3><nav class="ptoc">${row("خطوات اللعب",2)}${row("وسائل المساعدة",5)}
    ${pages.slice(secStart).map((pg,i)=>pg.k==="sec" ? row(esc(pg.name), secStart+i) : "").join("")}${row("جاهزين؟", pages.findIndex(p=>p.k==="ready"))}</nav>`;
  return pages;
}
const single = () => innerWidth < 720;
let turned = 0, bookMode = null;
const total = () => single() ? PG.length - 1 : (PG.length - 2) / 2;
const spreadOf = p => single() ? p : Math.floor(p / 2);
const face = (pg, side, i) => `<div class="pface ${side} ${pg.k||""}" data-p="${i}"><div class="pin">${pg.h}</div>${["pcover","endcover"].includes(pg.k)?"":`<small class="pfolio">${ar(i+1)}</small>`}</div>`;
function book(){
  PG = PAGES(); bookMode = single() ? "s" : "d"; const L = PG.length;
  if(turned > total()) turned = total();
  let leaves = "", base = "";
  if(bookMode==="d"){
    base = `<div class="pbase r">${face(PG[0],"rp",0)}</div><div class="pbase l">${face(PG[L-1],"lp",L-1)}</div>`;
    for(let i=0;i<(L-2)/2;i++) leaves += `<div class="pleaf" data-i="${i}">${face(PG[2*i+1],"lp front",2*i+1)}${face(PG[2*i+2],"rp back",2*i+2)}</div>`;
  } else {
    base = `<div class="pbase full">${face(PG[L-1],"rp",L-1)}</div>`;
    for(let i=0;i<L-1;i++) leaves += `<div class="pleaf" data-i="${i}">${face(PG[i],"rp front",i)}<div class="pface back blank"></div></div>`;
  }
  return `<div class="pbookwrap ${on("fxBook")?"":"flat"}" data-mode="${bookMode}">
    <div class="pmagic" aria-hidden="true"><svg class="prunes" viewBox="0 0 400 400"><defs><path id="prc" d="M200,200 m-170,0 a170,170 0 1,1 340,0 a170,170 0 1,1 -340,0"/></defs>
      <circle cx="200" cy="200" r="186"/><circle cx="200" cy="200" r="150"/>
      <text><textPath href="#prc">✦ فنجان ✧ سؤال ✦ جواب ✧ نقطة ✦ فنجان ✧ سؤال ✦ جواب ✧ نقطة ✦ فنجان ✧ سؤال ✦ جواب ✧ نقطة</textPath></text></svg>
      <div class="pcandles">${Array.from({length:9},(_,i)=>`<span style="--x:${4+i*11.5}%;--y:${(i*37)%60}px;--d:${3.2+(i%4)*.7}s;--w:${(i*.53)%2.5}s;--h:${46+(i*13)%34}px"><i></i></span>`).join("")}</div></div>
    <div class="pbook ${bookMode==="s"?"single":""}" role="group" aria-roledescription="كتاب" aria-label="دليل اللعب">${base}${leaves}</div>
    <div class="pbooknav"><button class="rbtn" data-book="prev" aria-label="الصفحة السابقة">→ السابق</button>
      <button class="pcount2" data-book="page:1" aria-label="الفهرس"><span class="pcur"></span><small>الفهرس</small></button>
      <button class="gbtn" data-book="next" aria-label="الصفحة التالية">التالي ←</button></div>
    <p class="pbooklive" aria-live="polite"></p></div>`;
}
function paintBook(instant){
  const wrap = document.querySelector(".pbookwrap"); if(!wrap) return;
  const leaves = [...wrap.querySelectorAll(".pleaf")], n = leaves.length;
  if(instant) wrap.classList.add("instant");
  leaves.forEach((l, i) => {
    const t = i < turned; const was = l.classList.contains("turned");
    l.classList.toggle("turned", t);
    l.style.zIndex = t !== was && !instant ? 50 + Math.abs(i - turned) : (t ? 10 + i : 10 + n - i);
    if(t !== was && !instant){ l.classList.add("flipping"); setTimeout(()=>{ l.classList.remove("flipping"); l.style.zIndex = l.classList.contains("turned") ? 10+i : 10+n-i; }, 1000); }
  });
  wrap.querySelector('[data-book="prev"]').disabled = turned===0;
  wrap.querySelector('[data-book="next"]').disabled = turned===n;
  const cur = single() ? `${ar(turned+1)} / ${ar(PG.length)}` : `${ar(turned+1)} / ${ar(n+1)}`;
  wrap.querySelector(".pcur").textContent = cur;
  const live = wrap.querySelector(".pbooklive"); if(live) live.textContent = `صفحة ${cur}`;
  if(instant) requestAnimationFrame(()=>requestAnimationFrame(()=>wrap.classList.remove("instant")));
  else inkVisible(wrap);
}
/* ink: the headings on the pages now in view write themselves in */
function inkVisible(wrap){
  if(!on("fxMagic")) return;
  const vis = single() ? [turned] : [2*turned, 2*turned + 1];
  vis.forEach(p => wrap.querySelectorAll(`.pface[data-p="${p}"] .pin > h3, .pface[data-p="${p}"] .pin > p`).forEach((el, k) => {
    el.classList.remove("pink"); void el.offsetWidth; el.style.setProperty("--k", k); el.classList.add("pink");
    el.addEventListener("animationend", () => el.classList.remove("pink"), {once:true});
    setTimeout(() => el.classList.remove("pink"), 2600 + k*180); }));   // the text stays on the page after it is written
}
const turnTo = i => { const before = turned; turned = clamp(i, 0, total()); if(turned !== before){ paintBook(false); window.FJMAGIC && FJMAGIC.flip(turned > before); } };
window.FJFX = { book, turnTo };

document.addEventListener("click", e => {
  const b = e.target.closest("[data-book]");
  if(b){ const v = b.dataset.book; if(v==="next") turnTo(turned+1); else if(v==="prev") turnTo(turned-1); else if(v.startsWith("page:")) turnTo(spreadOf(+v.slice(5))); return; }
  const pg = e.target.closest(".pbook .pface");
  if(pg && !e.target.closest("button,a")){
    // Arabic book: the left page leads forward, the right page goes back
    const r = pg.getBoundingClientRect(), bk = pg.closest(".pbook").getBoundingClientRect();
    if(bookMode==="s" || r.left + r.width/2 < bk.left + bk.width/2) turnTo(turned+1); else turnTo(turned-1);
  }
  if(e.target.closest('[data-pro="tohelp"]')) setTimeout(()=>turnTo(spreadOf(5)), 450);
});
let sx = null;
document.addEventListener("pointerdown", e => { if(e.target.closest(".pbook")) sx = e.clientX; }, {passive:true});
document.addEventListener("pointerup", e => { if(sx===null) return; const dx = e.clientX - sx; sx = null; if(Math.abs(dx) > 50) turnTo(turned + (dx > 0 ? 1 : -1)); }, {passive:true});
document.addEventListener("keydown", e => { if(!document.activeElement || !document.activeElement.closest(".pbookwrap")) return;
  if(e.key==="ArrowLeft") turnTo(turned+1); else if(e.key==="ArrowRight") turnTo(turned-1); });
let lastMode = single();
addEventListener("resize", () => { if(single()!==lastMode){ lastMode = single(); turned = 0; if(isHome()) render(); } });

/* ---------- glass shatter on the way into a game ----------
   Cracks are drawn over the live page first; then one canvas copy of the screen breaks and falls
   while the next screen is already in place underneath. */
const imgCache = {};
function drawScene(W, H, dpr){
  const cv = document.createElement("canvas"); cv.width = W*dpr; cv.height = H*dpr;
  const c = cv.getContext("2d"); c.scale(dpr, dpr);
  c.fillStyle = getComputedStyle(document.body).backgroundColor || "#4a0c15"; c.fillRect(0,0,W,H);
  const cover = (im, x, y, w, h) => { const r = Math.max(w/im.naturalWidth, h/im.naturalHeight), sw = w/r, sh = h/r;
    c.drawImage(im, (im.naturalWidth-sw)/2, (im.naturalHeight-sh)/2, sw, sh, x, y, w, h); };
  const contain = (im, x, y, w, h) => { const r = Math.min(w/im.naturalWidth, h/im.naturalHeight), dw = im.naturalWidth*r, dh = im.naturalHeight*r;
    c.drawImage(im, x+(w-dw)/2, y+(h-dh)/2, dw, dh); };
  /* background photo */
  if(bg){ const url = (getComputedStyle(bg).backgroundImage.match(/url\("?(.*?)"?\)/)||[])[1];
    const im = url && (imgCache[url] || (imgCache[url] = Object.assign(new Image(), {src:url})));
    if(im && im.complete && im.naturalWidth){ c.save(); const f = getComputedStyle(bg).filter; if(f && f!=="none") c.filter = f;
      const r = bg.getBoundingClientRect(); cover(im, r.left, r.top, r.width, r.height); c.restore(); } }
  const firstColor = s => (s.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/i)||[])[0];
  const rr = (x,y,w,h,r) => { c.beginPath(); c.roundRect ? c.roundRect(x,y,w,h,Math.min(r,h/2,w/2)) : c.rect(x,y,w,h); };
  const appEl = document.getElementById("app");
  [...appEl.querySelectorAll(".view *"), ...document.querySelectorAll(".fjh .fjb img")].forEach(el => {
    const r = el.getBoundingClientRect(); if(r.bottom < 0 || r.top > H || r.width < 2 || r.height < 2) return;
    const cs = getComputedStyle(el); if(cs.visibility==="hidden" || +cs.opacity === 0) return;
    if(el.tagName==="IMG"){ if(el.complete && el.naturalWidth){ c.save(); rr(r.left,r.top,r.width,r.height,parseFloat(cs.borderTopLeftRadius)||0); c.clip();
      (cs.objectFit==="cover" ? cover : contain)(el, r.left, r.top, r.width, r.height); c.restore(); } return; }
    const fill = cs.backgroundImage!=="none" ? firstColor(cs.backgroundImage) : (cs.backgroundColor!=="rgba(0, 0, 0, 0)" ? cs.backgroundColor : null);
    const bw = parseFloat(cs.borderTopWidth)||0, rad = parseFloat(cs.borderTopLeftRadius)||0;
    if(fill || bw){ rr(r.left,r.top,r.width,r.height,rad);
      if(fill){ c.fillStyle = fill; c.fill(); }
      if(bw && cs.borderTopStyle!=="none"){ c.lineWidth = bw; c.strokeStyle = cs.borderTopColor; c.stroke(); } }
    /* text that sits directly in this element */
    const txt = [...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim();
    if(txt && el.tagName!=="svg"){ c.save(); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; c.fillStyle = cs.color; c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(txt, r.left + r.width/2, r.top + r.height/2, r.width); c.restore(); }
  });
  return cv;
}
let shattering = false;
function shatter(x, y){
  if(shattering) return; shattering = true;
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
  let scene; try{ scene = drawScene(W, H, dpr); }catch(e){ shattering = false; return; }
  /* shard geometry: a fan of triangles round the tap, then two rings of quads */
  const N = 9, ang = Array.from({length:N}, (_,i) => (i + .2 + Math.random()*.6) / N * Math.PI*2);
  const r1 = ang.map(() => 60 + Math.random()*90), r2 = ang.map(() => 220 + Math.random()*200), FAR = Math.hypot(W, H) * 1.3;
  const pt = (a, r) => [x + Math.cos(a)*r, y + Math.sin(a)*r];
  const polys = [];
  for(let i=0;i<N;i++){ const j = (i+1)%N;
    polys.push([[x,y], pt(ang[i],r1[i]), pt(ang[j],r1[j])]);
    polys.push([pt(ang[i],r1[i]), pt(ang[i],r2[i]), pt(ang[j],r2[j]), pt(ang[j],r1[j])]);
    polys.push([pt(ang[i],r2[i]), pt(ang[i],FAR), pt(ang[j],FAR), pt(ang[j],r2[j])]);
  }
  const shards = polys.map(poly => {
    const cx = poly.reduce((a,p)=>a+p[0],0)/poly.length, cy = poly.reduce((a,p)=>a+p[1],0)/poly.length;
    const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy) || 1;
    return {poly, cx, cy, tx: dx/d*(120+Math.random()*240), ty: dy/d*(80+Math.random()*160) + 640 + Math.random()*360,
      rz: (Math.random()-.5)*1.2, tilt: .4 + Math.random()*.6, delay: 260 + Math.min(d, 900)*.32 + Math.random()*80};
  });
  const cv = document.createElement("canvas"); cv.className = "pshatter"; cv.width = W*dpr; cv.height = H*dpr; cv.setAttribute("aria-hidden","true");
  document.body.appendChild(cv);
  const c = cv.getContext("2d");
  const t0 = performance.now(), DUR = 1300;
  function frame(now){
    const el = now - t0; c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
    let alive = false;
    for(const s of shards){
      const p = clamp((el - s.delay) / DUR), e = p*p;            // falls with gravity
      if(p >= 1) continue; alive = true;
      c.save(); c.globalAlpha = 1 - p*p*p;
      c.translate(s.cx + s.tx*e, s.cy + s.ty*e); c.rotate(s.rz*e); c.scale(1, 1 - s.tilt*e*.7); c.translate(-s.cx, -s.cy);
      c.beginPath(); s.poly.forEach((q,i)=> i ? c.lineTo(q[0],q[1]) : c.moveTo(q[0],q[1])); c.closePath();
      c.save(); c.clip(); c.drawImage(scene, 0, 0, W, H);
      const g = c.createLinearGradient(s.cx-80, s.cy-80, s.cx+80, s.cy+80); g.addColorStop(0,"rgba(255,255,255,.22)"); g.addColorStop(.5,"rgba(255,255,255,0)"); g.addColorStop(1,"rgba(255,255,255,.1)");
      c.fillStyle = g; c.fill(); c.restore();
      c.lineWidth = 1.3; c.strokeStyle = `rgba(255,255,255,${(.95 - p*.6).toFixed(2)})`; c.stroke();
      c.restore();
    }
    if(el < 160){ const f = 1 - el/160; c.fillStyle = `rgba(255,248,225,${(f*.35).toFixed(3)})`; c.fillRect(0,0,W,H); }
    if(alive && el < 3000) requestAnimationFrame(frame); else { cv.remove(); shattering = false; }
  }
  frame(performance.now());   // first frame right away, before the next screen paints
}
addEventListener("click", e => {
  if(!on("fxShatter") || !isHome()) return;
  const card = e.target.closest(".pmodes .fjmode, .pbook [data-fj='sections'], .pbook [data-act='lettersmenu']"); if(!card) return;
  shatter(e.clientX || innerWidth/2, e.clientY || innerHeight/2);
  if(card.tagName==="A"){ e.preventDefault(); e.stopPropagation(); const href = card.href; setTimeout(()=>{ location.href = href; }, 900); }
}, true);

/* ---------- photo trail over the categories ---------- */
let tlx = 0, tly = 0, tIdx = 0, tAlive = 0, srcs = null;
function trail(e){
  if(!on("fxTrail") || !isHome()) return;
  const zone = e.target.closest && e.target.closest(".ptrailzone"); if(!zone) return;
  if(Math.hypot(e.clientX - tlx, e.clientY - tly) < 80 || tAlive > 14) return;
  tlx = e.clientX; tly = e.clientY;
  if(!srcs){ srcs = allCats().filter(c => !c.priv && (c.cover || COVERS[c.id])).map(c => blobSrc(c.cover || COVERS[c.id])); }
  if(!srcs.length) return;
  const im = document.createElement("img"); im.className = "ptrail"; im.alt = ""; im.src = srcs[tIdx++ % srcs.length];
  im.style.left = e.clientX + "px"; im.style.top = e.clientY + "px"; im.style.setProperty("--r", ((Math.random()-.5)*24).toFixed(1)+"deg");
  document.body.appendChild(im); tAlive++;
  setTimeout(() => { im.remove(); tAlive--; }, 1100);
}
document.addEventListener("pointermove", trail, {passive:true});

/* ---------- water ripple on the background ---------- */
document.addEventListener("pointerdown", e => {
  if(!on("fxRipple") || !isHome()) return;
  if(e.target.closest("button,a,input,select,textarea,.pbook,.pribbon,.fjh,.ppanel,.pmodes,#fjacct")) return;
  const r = document.createElement("span"); r.className = "pripple"; r.style.left = e.clientX+"px"; r.style.top = e.clientY+"px";
  r.innerHTML = "<i></i><i></i><i></i>"; document.body.appendChild(r); setTimeout(()=>r.remove(), 1700);
}, {passive:true});

/* ---------- magic: gold dust that follows the pointer, sparks when a page turns ----------
   One canvas for every particle; it only runs while particles are alive. */
const dust = document.createElement("canvas"); dust.className = "pdust"; dust.setAttribute("aria-hidden","true"); document.body.appendChild(dust);
const dc = dust.getContext("2d"); let parts = [], drun = false, ddpr = 1;
function sizeDust(){ ddpr = Math.min(devicePixelRatio||1, 2); dust.width = innerWidth*ddpr; dust.height = innerHeight*ddpr; }
sizeDust(); addEventListener("resize", sizeDust);
const GOLD = ["255,226,140","255,244,200","242,182,50","255,205,110"];
function emit(x, y, n, spread, up){
  for(let i=0;i<n;i++) parts.push({x, y, vx:(Math.random()-.5)*spread, vy:(up ? -Math.random()*spread : (Math.random()-.3)*spread*.6),
    life:0, max:600+Math.random()*700, s:1+Math.random()*2.6, c:GOLD[(Math.random()*GOLD.length)|0], star:Math.random()<.35, rot:Math.random()*6});
  if(parts.length > 420) parts.splice(0, parts.length-420);
  if(!drun){ drun = true; last = performance.now(); requestAnimationFrame(step); }
}
let last = 0;
function step(now){
  const dt = Math.min(48, now - last); last = now;
  dc.setTransform(ddpr,0,0,ddpr,0,0); dc.clearRect(0,0,innerWidth,innerHeight);
  dc.globalCompositeOperation = "lighter";
  parts = parts.filter(p => (p.life += dt) < p.max);
  for(const p of parts){
    p.vy += .0009*dt*8; p.vx *= .985; p.x += p.vx*dt*.06; p.y += p.vy*dt*.06;
    const a = 1 - p.life/p.max, tw = .6 + .4*Math.sin(p.life/60 + p.rot);
    dc.fillStyle = `rgba(${p.c},${(a*tw).toFixed(3)})`;
    if(p.star){ const r = p.s*2.6*a + 1; dc.save(); dc.translate(p.x,p.y); dc.rotate(p.rot + p.life/400);
      dc.beginPath(); for(let k=0;k<8;k++){ const rr = k%2 ? r*.28 : r; dc.lineTo(Math.cos(k*Math.PI/4)*rr, Math.sin(k*Math.PI/4)*rr); } dc.closePath(); dc.fill(); dc.restore(); }
    else { dc.beginPath(); dc.arc(p.x, p.y, p.s*a + .3, 0, 6.283); dc.fill(); }
  }
  dc.globalCompositeOperation = "source-over";
  if(parts.length) requestAnimationFrame(step); else { drun = false; dc.clearRect(0,0,innerWidth,innerHeight); }
}
let mlx = 0, mly = 0;
document.addEventListener("pointermove", e => {
  if(!on("fxMagic") || !isHome() || root.classList.contains("p-lamp")) return;
  const d = Math.hypot(e.clientX-mlx, e.clientY-mly); if(d < 6) return; mlx = e.clientX; mly = e.clientY;
  emit(e.clientX, e.clientY, Math.min(4, 1 + (d/14|0)), 1.4, false);
}, {passive:true});
window.FJMAGIC = { flip(fwd){
  if(!on("fxMagic")) return;
  const bk = document.querySelector(".pbook"); if(!bk) return; const r = bk.getBoundingClientRect();
  const sx = single() ? r.right - 4 : r.left + r.width/2;
  for(let k=0;k<14;k++) setTimeout(()=>emit(sx + (fwd?-1:1)*Math.random()*r.width*.25, r.top + Math.random()*r.height, 3, 2.2, true), k*45);
}};
addEventListener("fjpro", () => root.classList.toggle("p-magic", on("fxMagic")));
root.classList.toggle("p-magic", on("fxMagic"));

/* ---------- keep it in step with renders ---------- */
const _r = render;
render = function(){ const out = _r.apply(this, arguments); try{ sync(); if(isHome()) paintBook(true); srcs = null; }catch(e){ console.warn("fenjan fx", e); } return out; };
sync();
if(isHome()) render();
}
