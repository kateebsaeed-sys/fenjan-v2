/* Fenjan V2: tournament mode (بطولة) for the categories game, 3 Dec 2026.
   3 to 8 teams, knock-out bracket with byes, animated draw, FIFA-style board, golden tie-break question,
   champion screen with a shareable picture. The organizer picks the categories: changing every match
   (from chosen sections) or fixed ones (each match gets the next question pack), and 2 / 4 / 6 categories
   per match or growing (2 → 4 in the semi-final → 6 in the final). Saved on the device (fj-tour).
   Loaded after packs.js. Every match is a normal game, so the game rules stay untouched. */
{
const LST = "fj-tour", FJ = "fj/", ART = FJ + "tour/";
const TEAMS = () => window.FJ_TEAMS || [];
const byK = k => TEAMS().find(t => t.k === k) || TEAMS()[0] || {k:"falcon", n:"", c:"#9b1d30", d:"#5a0f1a"};
const emb = (k, cls) => `<img class="${cls || "tlogo"}" src="${FJ}t/${k}.webp" alt="">`;
const art = (n, cls, fb) => `<img class="${cls||""}" src="${ART}${n}.webp" alt="" onerror="this.outerHTML='<span class=&quot;${cls||""} fb&quot;>${fb||"🏆"}</span>'">`;
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
let T = lsGet(LST);
const save = () => lsSet(LST, T);
const sub = () => ui.fjs || "menu";
const go = s => { ui.fjs = s; ui.view = "home"; render(); window.scrollTo({top:0}); };

/* ---------- setup draft ---------- */
function draft(){
  if(ui.tdraft) return ui.tdraft;
  const ks = TEAMS().map(t => t.k);
  ui.tdraft = {n:4, teams:[...Array(8)].map((_,i) => ({k:ks[i % ks.length], name:""})), mode:"auto", ncat:2, grow:true,
    secs:ui.seconds || 60, secs_ok:true, sections:(window.FJ_GROUPS||[]).filter(g => g.k!=="private").map(g => g.k), cats:[], step:0};
  return ui.tdraft;
}
const teamName = t => (t.name || "").trim() || "فريق " + byK(t.k).n;
const maxCats = d => d.grow ? 6 : d.ncat;
function poolCats(d){
  const G = window.FJ_GROUPS || [], gc = window.FJ_groupCats;
  const seen = new Set(), out = [];
  G.filter(g => g.k!=="private" && d.sections.includes(g.k)).forEach(g => gc(g).forEach(c => { if(!seen.has(c.id) && questionsOf(c.id).length >= 6){ seen.add(c.id); out.push(c.id); } }));
  return out;
}

/* ---------- bracket ---------- */
function build(d){
  const n = d.n, P = n <= 4 ? 4 : 8, rounds = Math.log2(P), byes = P - n;
  const order = shuffle([...Array(n).keys()]);
  // bye matches spread over both halves of the bracket
  const slots = [...Array(P/2).keys()].sort((x, y) => (x % 2) - (y % 2) || x - y), byeAt = new Set(slots.slice(0, byes));
  let k = 0;
  const r0 = [...Array(P/2).keys()].map(i => {
    const a = order[k++], b = byeAt.has(i) ? -1 : order[k++];
    return {a, b, w: b===-1 ? a : null, sa:null, sb:null, cats:null};
  });
  const R = [r0];
  for(let r = 1; r < rounds; r++) R.push([...Array(P / 2 ** (r + 1))].map(() => ({a:null, b:null, w:null, sa:null, sb:null, cats:null})));
  T = {v:1, at:Date.now(), teams:d.teams.slice(0, n).map(t => ({k:t.k, name:teamName(t)})), mode:d.mode, ncat:d.ncat, grow:d.grow,
    secs:d.secs, pool:d.mode==="auto" ? poolCats(d) : d.cats.slice(), usedCats:[], packUse:{}, packStart:{}, R, champ:null, fresh:true};
  advance(); save();
}
/* fill later rounds from the winners */
function advance(){
  T.R.forEach((round, r) => { if(!r) return; round.forEach((m, i) => {
    const f1 = T.R[r-1][2*i], f2 = T.R[r-1][2*i+1];
    m.a = f1.w; m.b = f2.w;
  }); });
  const last = T.R[T.R.length - 1][0];
  T.champ = last.w;
}
function nextMatch(){
  for(let r = 0; r < T.R.length; r++) for(let i = 0; i < T.R[r].length; i++){
    const m = T.R[r][i];
    if(m.w===null && m.a!==null && m.b!==null && m.a!==-1 && m.b!==-1) return {r, i, m};
  }
  return null;
}
const roundName = (r) => { const n = T.R[r].length; return n===1 ? "النهائي" : n===2 ? "نصف النهائي" : n===4 ? "ربع النهائي" : "الدور " + (r+1); };
const catsFor = r => T.grow ? (T.R[r].length===1 ? 6 : T.R[r].length===2 ? 4 : 2) : T.ncat;
function pickCats(r){
  const k = catsFor(r);
  if(T.mode==="fixed") return shuffle(T.pool).slice(0, Math.min(k, T.pool.length));
  let fresh = shuffle(T.pool.filter(c => !T.usedCats.includes(c)));
  if(fresh.length < k){ T.usedCats = []; fresh = fresh.concat(shuffle(T.pool.filter(c => !fresh.includes(c)))); }
  return fresh.slice(0, k);
}
function ensureCats(nm){ if(nm && !nm.m.cats){ nm.m.cats = pickCats(nm.r); save(); } return nm; }

/* ---------- start a match: a normal game with the two teams and the match categories ---------- */
let pendingTour = null;
function prepMatch(){
  const nm = ensureCats(nextMatch()); if(!nm) return false;
  const {m} = nm, A = T.teams[m.a], B = T.teams[m.b];
  ui.teamA = A.name; ui.teamB = B.name; ui.logoA = A.k; ui.logoB = B.k; window.FJ_paint && window.FJ_paint();
  ui.pickCats = m.cats.slice(); ui.seconds = T.secs;
  const P = ui.fjPacks || (ui.fjPacks = {}), PK = window.FJPACKS;
  m.cats.forEach(c => {
    if(T.mode!=="fixed" || !PK){ P[c] = null; return; }
    const ps = PK.packsOf(c); if(!ps.length){ P[c] = null; return; }
    if(T.packStart[c]==null){ const used = usedSet(); const f = ps.findIndex(p => !PK.played(p, used)); T.packStart[c] = f < 0 ? 0 : f; }
    P[c] = (T.packStart[c] + (T.packUse[c] || 0)) % ps.length;
    T.packUse[c] = (T.packUse[c] || 0) + 1;
  });
  T.usedCats = T.usedCats.concat(m.cats.filter(c => !T.usedCats.includes(c)));
  pendingTour = {r:nm.r, i:nm.i, la:A.k, lb:B.k};
  save(); return true;
}
const _sg = startGame;
startGame = function(){
  _sg();
  if(pendingTour && game){ game.tour = pendingTour; saveGame(); }
  pendingTour = null;
};
/* a fresh normal game never carries the tournament flag */
document.addEventListener("click", e => {
  const b = e.target.closest('[data-act="start"]'); if(!b || b.disabled) return;
  if(b.dataset.tour){ if(!prepMatch()){ e.stopPropagation(); e.preventDefault(); } }
  else pendingTour = null;
}, true);

/* ---------- match end ---------- */
function goldenQ(cats){
  const used = usedSet(), ok = q => qType(q)==="normal" && !mediaOf(q) && !q.items?.length && !(q.choices||[]).length && String(q.a||"").length < 60;
  let pool = cats.flatMap(c => questionsOf(c)).filter(q => ok(q) && !isUsed(q, used));
  if(!pool.length) pool = cats.flatMap(c => questionsOf(c)).filter(ok);
  if(!pool.length) pool = allCats().flatMap(c => questionsOf(c.id)).filter(q => ok(q) && !isUsed(q, used)).slice(0, 300);
  const q = pool[Math.floor(Math.random() * pool.length)];
  if(q) markUsed(q.id);
  return q ? q.id : null;
}
function finish(winner){
  const t = game.tour, m = T && T.R[t.r] && T.R[t.r][t.i]; if(!m) return;
  m.w = winner === 0 ? m.a : m.b; m.sa = game.teams[0].score; m.sb = game.teams[1].score;
  if(t.gw != null) m.gold = true;
  t.done = true; saveGame(); advance(); save();
}
const _vEnd = vEnd;
vEnd = function(){
  if(!game || !game.tour || !T) return _vEnd();
  const t = game.tour, [a, b] = game.teams, tie = a.score===b.score;
  if(tie && t.gw == null){
    if(!t.gq){ t.gq = goldenQ(game.cats); saveGame(); }
    const q = qById(t.gq);
    return `<div class="view">${topbarFJ()}
    <section class="fjend tgold">
      <div class="fjtitle"><h2>تعادل! السؤال الذهبي</h2><p>أول فريق يجاوب صح يتأهل</p></div>
      ${art("coin","tgcoin","🪙")}
      <div class="tgq">${q ? esc(q.q) : "ما لقينا سؤال، اختاروا الفايز بالقرعة 🎲"}</div>
      ${q && t.rev ? `<div class="tga">${esc(q.a)}</div>` : q ? `<button class="rbtn" data-fj="tg:rev">اكشف الإجابة 👁️</button>` : ""}
      <div class="fjrow">
        <button class="gbtn tgw a" data-fj="tg:w:0">${emb(t.la)} ${esc(a.name)} جاوب صح</button>
        <button class="gbtn tgw b" data-fj="tg:w:1">${emb(t.lb)} ${esc(b.name)} جاوب صح</button>
      </div>
      <div class="fjrow"><button class="rbtn" data-fj="tg:next">ولا أحد، سؤال ثاني ↻</button></div>
    </section></div>`;
  }
  const w = tie ? t.gw : (a.score > b.score ? 0 : 1);
  if(!t.done) finish(w);
  const champ = T.champ != null && T.champ !== -1;
  const W = game.teams[w], L = game.teams[1-w];
  return `<div class="view">${topbarFJ()}
  <section class="fjend">
    <div class="fjtitle"><h2>${champ ? "بطل البطولة!" : "تأهّل للدور الجاي"}</h2><p>${roundName(t.r)}${tie ? " · بالسؤال الذهبي" : ""}</p></div>
    <div class="ban"><div class="cup">${emb(w ? t.lb : t.la, "tlogo big")}</div><h1>${esc(W.name)}</h1></div>
    <div class="fjscores"><div class="${w===0?"w":""}"><span>${esc(a.name)}</span><b>${a.score}</b></div><div class="b ${w===1?"w":""}"><span>${esc(b.name)}</span><b>${b.score}</b></div></div>
    <p class="tout">${esc(L.name)} ودّع البطولة 👋</p>
    <div class="fjrow"><button class="gbtn" data-fj="${champ ? "tchamp" : "tboard"}">${champ ? "🏆 تتويج البطل" : "🏆 لوحة البطولة"}</button></div>
  </section></div>`;
};
function topbarFJ(){ return topbar("").replace('<div class="topbar">', `<div class="topbar"><button class="fjhome" data-fj="menu" aria-label="الرئيسية">⌂</button>`); }

/* ---------- screens ---------- */
function vSetup(){
  const d = draft();
  if(T && !T.champ && T.champ !== 0 && !ui.tnew) return vResume();
  const teamsRow = d.teams.slice(0, d.n).map((t, i) => `<div class="tteam" style="--c:${byK(t.k).c};--d:${byK(t.k).d}">
      <button class="temb" data-fj="tp:${i}" aria-label="غيّر الشعار">${emb(t.k, "")}</button>
      <input class="team-in" data-ti="${i}" value="${esc(t.name)}" placeholder="${esc("فريق " + byK(t.k).n)}" maxlength="24" aria-label="اسم الفريق ${i+1}"></div>`).join("");
  const cnt = [2,4,6].map(x => `<button data-fj="tn:${x}" aria-pressed="${!d.grow && d.ncat===x}">${AR(x)}<small>فئات</small></button>`).join("")
    + `<button data-fj="tn:g" aria-pressed="${d.grow}">📈<small>تصاعدي</small></button>`;
  const need = maxCats(d);
  let catsUI = "";
  if(d.mode==="auto"){
    catsUI = `<p class="thint">فئات عشوائية كل مباراة، من الأقسام اللي تختارونها:</p><div class="tchips">${(window.FJ_GROUPS||[]).filter(g => g.k!=="private" && window.FJ_groupCats(g).length).map(g =>
      `<button data-fj="ts:${g.k}" aria-pressed="${d.sections.includes(g.k)}">${esc(g.h)}</button>`).join("")}</div>`;
  } else {
    const sel = d.cats.map(id => catById(id)).filter(Boolean);
    catsUI = `<p class="thint">اختاروا ${AR(need)} فئات تتكرر في كل المباريات، وكل مباراة تاخذ باقة أسئلة جديدة منها.</p>
      <div class="tsel">${sel.map(c => `<button class="on" data-fj="tc:${esc(c.id)}">${esc(c.name)} ✕</button>`).join("") || `<span class="thint">ما اخترتوا شي للحين</span>`}<b>${AR(sel.length)} / ${AR(need)}</b></div>
      <div class="tgroups">${(window.FJ_GROUPS||[]).filter(g => g.k!=="private").map(g => { const l = window.FJ_groupCats(g).filter(c => questionsOf(c.id).length >= 6); if(!l.length) return "";
        const open = ui.tgOpen===g.k;
        return `<div class="tgrp"><button class="tgh" data-fj="tg:open:${g.k}" aria-expanded="${open}">${esc(g.h)} <small>${AR(l.length)}</small> ${open?"▴":"▾"}</button>${open ? `<div class="tchips">${l.map(c =>
          `<button data-fj="tc:${esc(c.id)}" aria-pressed="${d.cats.includes(c.id)}" ${!d.cats.includes(c.id) && d.cats.length>=need ? "disabled" : ""}>${esc(c.name)}</button>`).join("")}</div>` : ""}</div>`; }).join("")}</div>`;
  }
  const ready = d.mode==="auto" ? poolCats(d).length >= need : d.cats.length === need;
  return `<div class="view">${topbarFJ()}
  <div class="fjtitle">${art("trophy","ttitleart","🏆")}<h2>بطولة فنجان</h2><p>خروج المغلوب، والبطل ياخذ الكأس</p></div>
  <div class="fjpanel tsetup">
    <h3 class="th">١. عدد الفرق</h3>
    <div class="fjtime">${[3,4,5,6,7,8].map(x => `<button data-fj="tt:${x}" aria-pressed="${d.n===x}">${AR(x)}<small>فرق</small></button>`).join("")}</div>
    <h3 class="th">٢. الفرق وشعاراتها</h3>
    <div class="tteams">${teamsRow}</div>
    <h3 class="th">٣. الفئات</h3>
    <div class="fjtime tmode"><button data-fj="tm:auto" aria-pressed="${d.mode==="auto"}">🎲<small>تتبدل كل مباراة</small></button><button data-fj="tm:fixed" aria-pressed="${d.mode==="fixed"}">📌<small>فئات ثابتة</small></button></div>
    <p class="thint">كم فئة في كل مباراة؟ ${d.grow ? "(التصاعدي: فئتين في الأدوار الأولى، ٤ في نصف النهائي، و٦ في النهائي)" : ""}</p>
    <div class="fjtime">${cnt}</div>
    ${catsUI}
    <h3 class="th">٤. مدة السؤال</h3>
    <div class="fjtime">${[30,45,60,90,120].map(x => `<button data-fj="tsec:${x}" aria-pressed="${x==d.secs}">${AR(x)}<small>ثانية</small></button>`).join("")}</div>
    <div class="fjrow" style="margin-top:18px"><button class="rbtn" data-fj="sections">→ رجوع</button>
      <button class="gbtn" data-fj="tdraw" ${ready ? "" : "disabled"}>${ready ? "🎲 القرعة!" : d.mode==="fixed" ? `اختاروا ${AR(need - d.cats.length)} فئات بعد` : "اختاروا أقسام أكثر"}</button></div>
  </div>${pickerHTML()}</div>`;
}
function vResume(){
  const nm = nextMatch();
  return `<div class="view">${topbarFJ()}
  <div class="fjtitle">${art("trophy","ttitleart","🏆")}<h2>بطولة فنجان</h2><p>عندكم بطولة ما خلصت</p></div>
  <div class="fjpanel" style="text-align:center"><p>${T.teams.map(t => emb(t.k, "tmini")).join("")}</p>
    <p class="thint">${nm ? `المباراة الجاية: ${esc(T.teams[nm.m.a].name)} ضد ${esc(T.teams[nm.m.b].name)}` : ""}</p>
    <div class="fjrow"><button class="gbtn" data-fj="tboard">🏆 كمّلوا البطولة</button><button class="rbtn" data-fj="tnew">بطولة جديدة</button></div></div></div>`;
}
function pickerHTML(){
  const d = draft(); if(ui.tpick == null) return "";
  const i = ui.tpick, mine = d.teams[i].k, taken = d.teams.slice(0, d.n).map(t => t.k);
  return `<div class="fjpickbg" data-fj="tpx"><div class="fjpick" role="dialog" aria-label="اختيار الشعار">
    <div class="fjpickh"><h3>شعار الفريق ${AR(i+1)}</h3><button class="rbtn" data-fj="tpx" aria-label="إغلاق">✕</button></div>
    <div class="fjpickg">${TEAMS().map(t => { const o = taken.indexOf(t.k); return `<button class="fjpo ${t.k===mine?"on":""}" data-fj="tps:${t.k}" style="--c:${t.c};--d:${t.d}">
      ${emb(t.k, "")}<span>${t.n}</span>${o>=0 && o!==i ? `<em>الفريق ${AR(o+1)}</em>` : ""}</button>`; }).join("")}</div>
    <p class="fjpickn">لو اخترتوا شعار فريق ثاني، يتبادلون.</p></div></div>`;
}
function matchCard(m, r, i, nm){
  const live = nm && nm.r===r && nm.i===i;
  const side = (x, s, win) => {
    if(x===-1) return `<div class="tside bye"><span class="tnm">تأهل مباشر</span></div>`;
    if(x===null) return `<div class="tside tbd"><span class="tq">?</span><span class="tnm">…</span></div>`;
    const t = T.teams[x], st = m.w===null ? "" : win ? "win" : "out";
    return `<div class="tside ${st}" style="--c:${byK(t.k).c}">${emb(t.k, "")}<span class="tnm">${esc(t.name)}</span>${s!=null ? `<b>${s}</b>` : ""}</div>`;
  };
  const delay = T.fresh && r===0 ? `style="animation-delay:${i*0.35}s"` : "";
  if(m.b===-1 || m.a===-1){ const x = m.a===-1 ? m.b : m.a, t = T.teams[x];
    return `<div class="tmatch tbye ${T.fresh ? "drop" : ""}" ${delay}><div class="tside" style="--c:${byK(t.k).c}">${emb(t.k, "")}<span class="tnm">${esc(t.name)}</span><small>تأهل مباشر ⏭</small></div></div>`; }
  return `<div class="tmatch ${live?"live":""} ${T.fresh && r===0 ? "drop" : ""}" ${delay}>${side(m.a, m.sa, m.w!==null && m.w===m.a)}${side(m.b, m.sb, m.w!==null && m.w===m.b)}${m.gold ? `<i class="tgoldtag" title="بالسؤال الذهبي">🪙 ذهبي</i>` : ""}</div>`;
}
function vBoardT(){
  if(!T) return vSetup();
  const nm = ensureCats(nextMatch()), done = T.champ != null && T.champ !== -1;
  const cols = T.R.map((round, r) => `<div class="tcol"><h4>${roundName(r)}</h4><div class="tms">${round.map((m, i) => matchCard(m, r, i, nm)).join("")}</div></div>`).join("");
  const champ = done ? T.teams[T.champ] : null;
  const fin = `<div class="tcol tfinal"><h4>البطل</h4><div class="tcupbox ${done?"won":""}">${art("trophy","tcupimg","🏆")}${champ ? `<div class="tchamp">${emb(champ.k,"")}<span>${esc(champ.name)}</span></div>` : `<span class="thint">مين بياخذها؟</span>`}</div></div>`;
  const saved = lsGet(LS), inPlay = saved && saved.tour && !saved.tour.done && Object.values(saved.board||{}).flat().some(t => !t.used);
  let next = "";
  if(done) next = `<div class="tnext"><button class="gbtn" data-fj="tchamp">👑 تتويج البطل</button></div>`;
  else if(inPlay) next = `<div class="tnext"><p>مباراة ${esc(saved.teams[0].name)} و${esc(saved.teams[1].name)} شغالة</p><button class="gbtn" data-act="resume">↺ كمّلوا المباراة</button></div>`;
  else if(nm){
    const A = T.teams[nm.m.a], B = T.teams[nm.m.b];
    next = `<div class="tnext"><div class="tvs">${emb(A.k,"")}<span>${esc(A.name)}</span>${art("vs","tvsart","⚔️")}<span>${esc(B.name)}</span>${emb(B.k,"")}</div>
      <p class="thint">${roundName(nm.r)} · ${AR(nm.m.cats.length)} فئات: ${nm.m.cats.map(c => esc((catById(c)||{}).name||c)).join("، ")}</p>
      <div class="fjrow">${T.mode==="auto" ? `<button class="rbtn" data-fj="treroll">🔀 غيّروا الفئات</button>` : ""}<button class="gbtn" data-act="start" data-tour="1">▶ ابدأ المباراة</button></div></div>`;
  }
  if(T.fresh){ T.fresh = false; save(); }
  return `<div class="view">${topbarFJ()}
  <div class="fjtitle"><h2>🏆 بطولة فنجان</h2><p>${AR(T.teams.length)} فرق · ${T.mode==="fixed" ? "فئات ثابتة" : "فئات تتبدل"}</p></div>
  <div class="tbracket r${T.R.length}">${cols}${fin}</div>
  ${next}
  <div class="fjrow" style="margin-top:12px"><button class="rbtn" data-fj="menu">⌂ الرئيسية</button>${ui.tconfirm ? `<span class="thint">متأكدين؟</span><button class="rbtn" data-fj="tend:y">إيه، ألغوا البطولة</button><button class="rbtn" data-fj="tend:n">لا</button>` : `<button class="rbtn" data-fj="tend">إلغاء البطولة</button>`}</div>
  </div>`;
}
function vChamp(){
  if(!T || T.champ==null || T.champ===-1) return vBoardT();
  const c = T.teams[T.champ], fm = T.R[T.R.length-1][0], ru = T.teams[fm.a===T.champ ? fm.b : fm.a];
  const path = T.R.map((round, r) => { const m = round.find(x => x.a===T.champ || x.b===T.champ); if(!m || m.b===-1 || m.a===-1) return "";
    const me = m.a===T.champ, o = T.teams[me ? m.b : m.a]; return `<li><span>${roundName(r)}</span>${emb(o.k,"")} ${esc(o.name)} <b><bdi>${me?m.sa:m.sb}</bdi> – <bdi>${me?m.sb:m.sa}</bdi></b>${m.gold?" 🪙":""}</li>`; }).join("");
  return `<div class="view">${topbarFJ()}
  <section class="tchampv" style="--c:${byK(c.k).c};--d:${byK(c.k).d}">
    <div class="tcrown">${art("crown","tcrownimg","👑")}${emb(c.k,"tbigemb")}</div>
    <div class="fjtitle"><h2>${esc(c.name)}</h2><p>بطل بطولة فنجان 🏆</p></div>
    ${art("trophy","tbigcup","🏆")}
    <ul class="tpath">${path}</ul>
    <p class="thint">الوصيف: ${esc(ru.name)} 🥈</p>
    <div class="fjrow"><button class="gbtn" data-fj="tshare">📸 صورة البطل للواتساب</button><button class="rbtn" data-fj="tboard">🏆 اللوحة</button><button class="rbtn" data-fj="tnew">بطولة جديدة</button></div>
  </section></div>`;
}

const _vh = vHome;
vHome = function(){
  const s = sub();
  if(s==="tour") return vSetup();
  if(s==="tboard") return vBoardT();
  if(s==="tchamp") return vChamp();
  let h = _vh();
  if(s==="sections") h = h.replace('<div class="fjpanel"><div class="fjsec">', `<button class="tbanner" data-fj="tour">${art("trophy","","🏆")}<span><b>العبوها بطولة!</b><small>من ٣ إلى ٨ فرق، خروج المغلوب، والبطل ياخذ الكأس</small></span><i>◀</i></button><div class="fjpanel"><div class="fjsec">`);
  return h;
};

/* board with 2 or 4 categories fills the screen */
const _r = render;
render = function(){
  if(game && game.tour && ui.view!=="home" && (ui.logoA!==game.tour.la || ui.logoB!==game.tour.lb)){ ui.logoA = game.tour.la; ui.logoB = game.tour.lb; window.FJ_paint && window.FJ_paint(); }
  _r.apply(this, arguments);
  const b = document.querySelector(".view.game > .board"); if(b && game) b.dataset.n = game.cats.length;
  if(ui.view==="end" && game && game.tour){ const t = game.tour, [x, y] = game.teams, w = x.score===y.score ? t.gw : (x.score > y.score ? 0 : 1);
    const cup = document.querySelector(".fjend .ban .cup"); if(cup && w!=null) cup.innerHTML = emb(w ? t.lb : t.la, "tlogo big"); }
  if(ui.view==="home" && sub()==="tchamp" && T && T.champ!=null && !ui.tfw){ ui.tfw = true; try{ fireworks(8000); }catch(e){} }
  if(!(ui.view==="home" && sub()==="tchamp")) ui.tfw = false;
};

/* ---------- champion picture ---------- */
const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
async function share(){
  const c = T.teams[T.champ], col = byK(c.k), W = 1080, H = 1350;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#8d1b2a"); g.addColorStop(1, "#3a0a12"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = "#e5b655"; x.lineWidth = 18; x.strokeRect(24, 24, W-48, H-48);
  const font = getComputedStyle(document.documentElement).getPropertyValue("--display").trim() || "sans-serif";
  const [logo, cup, em, crown] = await Promise.all([loadImg(FJ+"logo.webp"), loadImg(ART+"trophy.webp"), loadImg(FJ+"t/"+c.k+".webp"), loadImg(ART+"crown.webp")]);
  if(logo){ const lw = 330; x.drawImage(logo, W/2-lw/2, 50, lw, lw*logo.height/logo.width); }
  if(cup){ x.drawImage(cup, 40, 520, 270, 270); x.save(); x.translate(W-40, 520); x.scale(-1, 1); x.drawImage(cup, 0, 0, 270, 270); x.restore(); }
  if(em) x.drawImage(em, W/2-200, 420, 400, 400);
  if(crown) x.drawImage(crown, W/2-95, 315, 190, 190);
  x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = "#ffd877";
  x.font = `bold 92px ${font}`; x.fillText(c.name, W/2, 950);
  x.fillStyle = "#fff4dc"; x.font = `bold 52px ${font}`; x.fillText("بطل بطولة فنجان 🏆", W/2, 1035);
  const fm = T.R[T.R.length-1][0], me = fm.a===T.champ, ru = T.teams[me ? fm.b : fm.a];
  if(ru && fm.sa!=null){ x.font = `40px ${font}`; x.fillStyle = "#ffe7b0"; x.fillText(`النهائي ضد ${ru.name}: ${me?fm.sa:fm.sb} – ${me?fm.sb:fm.sa}`, W/2, 1120); }
  x.font = `34px ${font}`; x.fillStyle = "#e5b655"; x.fillText(`${AR(T.teams.length)} فرق  |  ${new Date().toLocaleDateString("ar-OM", {day:"numeric", month:"long", year:"numeric"})}`, W/2, 1195);
  x.font = `30px ${font}`; x.fillStyle = "#ffe7b0"; x.fillText("العبوا فنجان: kateebsaeed-sys.github.io/fenjan-v2", W/2, 1275);
  cv.toBlob(async blob => {
    if(!blob) return;
    const file = new File([blob], "fenjan-champion.png", {type:"image/png"});
    try{ if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:"بطل فنجان"}); return; } }catch(e){ if(e && e.name==="AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "fenjan-champion.png"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }, "image/png");
}

/* ---------- clicks ---------- */
document.addEventListener("input", e => { const i = e.target.closest("[data-ti]"); if(i){ draft().teams[+i.dataset.ti].name = i.value; } }, true);
document.addEventListener("click", e => {
  const f = e.target.closest("[data-fj]"); if(!f || f.disabled) return;
  const v = f.dataset.fj;
  if(!/^(tour|tnew|tboard|tchamp|tdraw|treroll|tshare|tend|tp|tps|tpx|tt|tm|tn|ts|tc|tsec|tg)(:|$)/.test(v)) return;
  if(v==="tpx" && f.classList.contains("fjpickbg") && e.target!==f) return;
  e.stopPropagation(); e.preventDefault();
  const d = draft(), [k, a, b] = v.split(":");
  if(k==="tour"){ ui.tnew = false; go("tour"); return; }
  if(k==="tnew"){ ui.tnew = true; ui.tdraft = null; go("tour"); return; }
  if(k==="tboard"){ go("tboard"); return; }
  if(k==="tchamp"){ go("tchamp"); return; }
  if(k==="tdraw"){ build(d); ui.tnew = false; go("tboard"); return; }
  if(k==="treroll"){ const nm = nextMatch(); if(nm){ nm.m.cats = null; ensureCats(nm); } }
  else if(k==="tshare"){ share(); return; }
  else if(k==="tend"){ if(a==="y"){ T = null; lsDel(LST); ui.tconfirm = false; ui.tnew = true; go("tour"); return; } ui.tconfirm = !a; }
  else if(k==="tp") ui.tpick = +a;
  else if(k==="tpx") ui.tpick = null;
  else if(k==="tps"){ const i = ui.tpick, o = d.teams.slice(0, d.n).findIndex(t => t.k===a); if(o>=0 && o!==i) d.teams[o].k = d.teams[i].k; d.teams[i].k = a; ui.tpick = null; }
  else if(k==="tt"){ d.n = +a; const ks = d.teams.slice(0, d.n).map(t => t.k); // keep emblems unique
    d.teams.slice(0, d.n).forEach((t, i) => { if(ks.indexOf(t.k)!==i){ const fr = TEAMS().find(x => !ks.includes(x.k)); if(fr){ t.k = fr.k; ks[i] = fr.k; } } }); }
  else if(k==="tm") d.mode = a;
  else if(k==="tn"){ if(a==="g") d.grow = true; else { d.grow = false; d.ncat = +a; } d.cats = d.cats.slice(0, maxCats(d)); }
  else if(k==="ts"){ d.sections = d.sections.includes(a) ? d.sections.filter(x => x!==a) : d.sections.concat(a); }
  else if(k==="tc"){ const id = v.slice(3); d.cats = d.cats.includes(id) ? d.cats.filter(x => x!==id) : d.cats.length < maxCats(d) ? d.cats.concat(id) : d.cats; }
  else if(k==="tsec") d.secs = +a;
  else if(k==="tg"){
    if(a==="open"){ ui.tgOpen = ui.tgOpen===b ? null : b; }
    else if(game && game.tour){
      if(a==="rev") game.tour.rev = true;
      else if(a==="next"){ game.tour.gq = null; game.tour.rev = false; }
      else if(a==="w"){ game.tour.gw = +b; }
      saveGame();
    }
  }
  const y = window.scrollY; render(); window.scrollTo({top:y});
}, true);
document.addEventListener("keydown", e => { if(e.key==="Escape" && ui.tpick!=null){ ui.tpick = null; render(); } });
}
