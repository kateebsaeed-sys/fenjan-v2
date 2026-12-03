/* Fenjan V2: team emblems library (animals). Each emblem brings its own colour;
   the chosen pair paints the team cards, score boxes, tiles, letter cells and buttons.
   Loaded after v2.js. Game rules untouched. */
{
const TEAMS = [
  {k:"falcon",   n:"الصقور",    c:"#9b1d30", d:"#5a0f1a"},
  {k:"leopard",  n:"النمور",    c:"#16934f", d:"#0a5230"},
  {k:"horse",    n:"الخيل",     c:"#2456c9", d:"#132f78"},
  {k:"gazelle",  n:"الغزلان",   c:"#e8b02a", d:"#a07408", l:1},
  {k:"lion",     n:"الأسود",    c:"#d92b2b", d:"#851313"},
  {k:"shark",    n:"القروش",    c:"#22336e", d:"#0e1736"},
  {k:"oryx",     n:"المها",     c:"#efe7d2", d:"#bfae8a", l:1},
  {k:"ibex",     n:"الوعول",    c:"#7434ad", d:"#41186b"},
  {k:"fox",      n:"الثعالب",   c:"#ee7414", d:"#9e4507"},
  {k:"turtle",   n:"السلاحف",   c:"#17a8a9", d:"#0b6566"},
  {k:"eagle",    n:"العقبان",   c:"#3a3a40", d:"#111114"},
  {k:"dolphin",  n:"الدلافين",  c:"#3fa9ea", d:"#1a6aa0"},
  {k:"flamingo", n:"الفلامنجو", c:"#e2559a", d:"#982861"},
  {k:"camel",    n:"الجمال",    c:"#86512a", d:"#4a2b12"},
  {k:"wolf",     n:"الذئاب",    c:"#8f98a6", d:"#545c68"},
  {k:"chameleon",n:"الحرابي",   c:"#86c932", d:"#4b7d12", l:1},
  {k:"caracal",  n:"الوشق",     c:"#b8622f", d:"#6e3412"},
  {k:"saluki",   n:"السلوقي",   c:"#6f7d2c", d:"#3f4714"}
];
const byK = k => TEAMS.find(t=>t.k===k);
const LST = "fj-teamlogos";
const saved = lsGet(LST) || {};
ui.logoA = byK(saved.a) ? saved.a : "falcon";
ui.logoB = byK(saved.b) && saved.b!==ui.logoA ? saved.b : (ui.logoA==="leopard" ? "horse" : "leopard");
ui.fjPick = null;

/* default / emblem-made names get replaced when the emblem changes; a typed name is kept */
const DEF = ["الفريق الأحمر","الفريق البنفسجي","الفريق الذهبي","الفريق الأخضر","الفريق الأول","الفريق الثاني",""];
const autoName = s => DEF.includes((s||"").trim()) || TEAMS.some(t=>(s||"").trim()==="فريق "+t.n);
const nm = t => "فريق "+t.n;
if(autoName(ui.teamA)) ui.teamA = nm(byK(ui.logoA));
if(autoName(ui.teamB)) ui.teamB = nm(byK(ui.logoB));

function paint(){
  const a = byK(ui.logoA), b = byK(ui.logoB), r = document.documentElement.style;
  r.setProperty("--ta", a.c); r.setProperty("--ta2", a.d); r.setProperty("--tafg", a.l?"#2a1c05":"#fff");
  r.setProperty("--tb", b.c); r.setProperty("--tb2", b.d); r.setProperty("--tbfg", b.l?"#2a1c05":"#fff");
}
paint();
function setLogo(side, k){
  const t = byK(k); if(!t) return;
  const other = side==="a" ? ui.logoB : ui.logoA;
  if(k===other){ // swap instead of refusing
    if(side==="a"){ ui.logoB = ui.logoA; if(autoName(ui.teamB)) ui.teamB = nm(byK(ui.logoB)); }
    else { ui.logoA = ui.logoB; if(autoName(ui.teamA)) ui.teamA = nm(byK(ui.logoA)); }
  }
  if(side==="a"){ ui.logoA = k; if(autoName(ui.teamA)) ui.teamA = nm(t); }
  else { ui.logoB = k; if(autoName(ui.teamB)) ui.teamB = nm(t); }
  lsSet(LST, {a:ui.logoA, b:ui.logoB}); paint();
}
const img = (k, cls) => `<img class="${cls===undefined?"tlogo":cls}" src="fj/t/${k}.webp" alt="">`;

/* emblem button + the picker sheet */
const emblemBtn = side => `<button class="fjemb" data-fj="tpick:${side}" aria-label="غيّر شعار ${side==="a"?"الفريق الأول":"الفريق الثاني"}">${img(side==="a"?ui.logoA:ui.logoB,"")}<span>غيّر الشعار</span></button>`;
function pickerHTML(){
  const side = ui.fjPick; if(!side) return "";
  const mine = side==="a" ? ui.logoA : ui.logoB, other = side==="a" ? ui.logoB : ui.logoA;
  return `<div class="fjpickbg" data-fj="tclose"><div class="fjpick" role="dialog" aria-label="اختيار الشعار">
    <div class="fjpickh"><h3>اختاروا شعار ${side==="a"?"الفريق الأول":"الفريق الثاني"}</h3><button class="rbtn" data-fj="tclose" aria-label="إغلاق">✕</button></div>
    <div class="fjpickg">${TEAMS.map(t=>`<button class="fjpo ${t.k===mine?"on":""}" data-fj="tset:${side}:${t.k}" style="--c:${t.c};--d:${t.d}">
      ${img(t.k,"")}<span>${t.n}</span>${t.k===other?`<em>${side==="a"?"الفريق الثاني":"الفريق الأول"}</em>`:""}</button>`).join("")}</div>
    <p class="fjpickn">اللون يتغيّر مع الشعار. لو اخترتوا شعار الفريق الثاني، يتبادلون.</p>
  </div></div>`;
}

/* categories game: team setup screen */
const _vh = vHome;
vHome = function(){
  let h = _vh();
  if((ui.fjs||"menu")!=="teams") return h;
  h = h.replace('<span class="sh">🦁</span>', emblemBtn("a")).replace('<span class="sh">🦅</span>', emblemBtn("b"));
  return h.replace(/<\/div>\s*$/, pickerHTML()+"</div>");
};

/* letters game: setup screen */
const _vls = vLSetup;
vLSetup = function(){
  let h = _vls();
  h = h.replace(/<label>الفريق الأحمر: يوصّل من اليمين لليسار(<input[^>]*>)<\/label>/, (m,inp)=>`<div class="fjlteam a">${emblemBtn("a")}<label>الفريق الأول: يوصّل من اليمين لليسار ↔${inp}</label></div>`)
       .replace(/<label>الفريق الذهبي: يوصّل من فوق لتحت(<input[^>]*>)<\/label>/, (m,inp)=>`<div class="fjlteam b">${emblemBtn("b")}<label>الفريق الثاني: يوصّل من فوق لتحت ↕${inp}</label></div>`);
  return h.replace(/<\/div>\s*$/, pickerHTML()+"</div>");
};

document.addEventListener("click", e => {
  const f = e.target.closest("[data-fj]"); if(!f) return;
  const v = f.dataset.fj;
  if(!/^t(pick|set|close)/.test(v)) return;
  if(v==="tclose" && f.classList.contains("fjpickbg") && e.target!==f) return; // clicks inside the sheet
  e.stopPropagation(); e.preventDefault();
  if(v.startsWith("tpick:")) ui.fjPick = v.slice(6);
  else if(v.startsWith("tset:")){ const [,s,k] = v.split(":"); setLogo(s,k); ui.fjPick = null; }
  else ui.fjPick = null;
  render();
}, true);
document.addEventListener("keydown", e => { if(e.key==="Escape" && ui.fjPick){ ui.fjPick = null; render(); } });

/* emblems next to the names wherever scores show */
const _r = render;
render = function(){
  _r.apply(this, arguments);
  const ks = [ui.logoA, ui.logoB];
  document.querySelectorAll(".score .tm").forEach((tm,i)=>{ const nmEl = tm.querySelector(".nm"); if(nmEl && !nmEl.querySelector(".tlogo")) nmEl.insertAdjacentHTML("afterbegin", img(ks[i?1:0])); });
  document.querySelectorAll(".fjscores > div").forEach((d,i)=>{ if(!d.querySelector(".tlogo")) d.insertAdjacentHTML("afterbegin", img(ks[i?1:0])); });
  const w = document.querySelector(".lwin"); if(w && !w.querySelector(".tlogo")) w.insertAdjacentHTML("afterbegin", img(ks[w.classList.contains("b")?1:0]));
  const ban = document.querySelector(".fjend .ban:not(.tie) .cup");
  if(ban && game){ const [a,b] = game.teams; ban.innerHTML = img(ks[a.score>b.score?0:1],"tlogo big"); }
  const glow = (el, t) => { if(!el) return; const c = byK(t ? ui.logoB : ui.logoA); el.classList.add("fjturn"); el.style.setProperty("--tc", c.c); };
  if(ui.view==="board" && game) glow(document.querySelector(".view.game > .board"), game.turn);
  if(ui.view==="letters" && lg && lg.winner===null) glow(document.querySelector(".view.game > .hexwrap"), lg.turn);
  document.querySelectorAll('.who [data-t="0"],.who [data-t="1"]').forEach(btn=>{ if(!btn.querySelector(".tlogo")) btn.insertAdjacentHTML("afterbegin", img(ks[+btn.dataset.t])); });
};
window.FJ_TEAMS = TEAMS; window.FJ_paint = paint;
}
