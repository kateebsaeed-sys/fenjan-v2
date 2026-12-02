/* Fenjan V2 layer: new home flow (menu → sections → categories → teams), Omani skin hooks,
   and Fenjan the host (poses + voice) reacting to the game. Loaded after the main script;
   it re-binds a few view functions and wraps render(), the game rules are untouched. */
{
const FJ = "fj/";
const POSES = {
  welcome:"welcome", thinking:"thinking", correct:"correct", wrong:"wrong", win:"win",
  q_scratch:"q_scratch", q_coffee:"q_coffee", q_watch:"q_watch", q_point:"q_point",
  a_present:"a_present", a_card:"a_card"
};
const QPOOL = ["thinking","q_scratch","q_coffee","q_watch","q_point"];
const APOOL = ["a_present","a_card"];
const have = new Set();             // poses whose image actually loaded
const LINES = {1:"يا حيّ الله بالشباب! أنا فنجان، خويكم في اللعب!",2:"كفوووو! عليك علوم!",3:"هاااه؟ ما عليه، الجايات أكثر!",4:"بعدكم تفكروا؟ أروح أسوي لكم قهوة؟",5:"ستمية نقطة! هذي يبغالها مخ صاحي!",6:"الوقت يروح! بسرعة!",7:"كفوووو والله! تستاهلوا الفوز!",8:"تعادل؟ تو موه نسوي؟",9:"لو كل إجابة صحيحة عليها فنجان قهوة، خلّصتوا البن!"};

/* ---------- groups (same lists as the original home page) ---------- */
const OMAN = ["history","geo","places","heritage","people","omecon","ompolitics","omproverbs","omfood","omsports","omnumbers"], ISL = ["surah","reciters","qcomplete","qsaid","qwords","prophets","sahaba","seerah","qwomen","qnums"], FOOT = ["whoami","transfers","guessclub"], GEOG = ["anthem","flags"], MIND = ["mind-riddles","mind-logic","mind-math","mind-seq","mind-words","mind-emoji","mind-trick","mind-odd"], PICS = ["pics","pics-anime","pics-oman","pics-tribes"], WK = ["wk-football","wk-anime"], LANG = ["lang-fr","lang-es","lang-tr","lang-ja","lang-hi"], ENG = ["en-jobs","en-fruits","en-veg","en-animals","en-birds","en-food","en-clothes","en-vehicles","en-objects","en-tech","en-body","en-nature","en-sports","en-places","en-feelings","en-actions","en-colors","en-family","en-opposites","en-phrases","en-idioms","en-grammar","en-vocab"], FAME = ["fm-leaders","fm-genius","fm-legends","fm-actors","fm-singers","fm-sports","fm-social"];
const isGen = c => ["gk","econ","politics"].includes(c.id) || (!ENG.includes(c.id) && /شاعر/.test(c.name));
const GROUPS = [
  {k:"oman", h:"فئات عُمان", f:c=>OMAN.includes(c.id)},
  {k:"general", h:"ثقافة عامة", f:isGen},
  {k:"islamic", h:"إسلاميات", f:c=>ISL.includes(c.id)},
  {k:"football", h:"كرة القدم", f:c=>FOOT.includes(c.id)},
  {k:"geo", h:"جغرافيا", f:c=>GEOG.includes(c.id)},
  {k:"langs", h:"اللغات", f:c=>LANG.includes(c.id)},
  {k:"english", h:"الإنجليزي", f:c=>ENG.includes(c.id), sort:(a,b)=>ENG.indexOf(a.id)-ENG.indexOf(b.id)},
  {k:"fame", h:"مشاهير", f:c=>FAME.includes(c.id)},
  {k:"mind", h:"ألعاب العقل", f:c=>MIND.includes(c.id)},
  {k:"pics", h:"تحدي الصور", f:c=>PICS.includes(c.id)},
  {k:"wk", h:"ولا كلمة", f:c=>WK.includes(c.id)},
  {k:"group", h:"فئات القروب", f:c=>![...OMAN,...ISL,...FOOT,...GEOG,...MIND,...PICS,...WK,...LANG,...ENG,...FAME].includes(c.id) && !isGen(c)}
];
const groupCats = g => { const l = allCats().filter(g.f); return g.sort ? l.sort(g.sort) : l; };

/* ---------- background + host elements ---------- */
const bg = document.createElement("div"); bg.className = "fjbg"; bg.style.backgroundImage = ""; document.body.prepend(bg);
const host = document.createElement("div"); host.className = "fjh"; host.setAttribute("aria-live","polite");
host.innerHTML = `<div class="bub" id="fjbub"></div><div class="fjst"><div class="fjsh"></div><div class="fjb" id="fjbody">${Object.keys(POSES).map(k=>`<img data-p="${k}" alt="" src="${FJ+POSES[k]}.webp">`).join("")}</div></div><div class="ctl"><button id="fjskip" hidden>تخطّي ⏭</button><button id="fjmute"></button></div>`;
document.body.appendChild(host);
host.querySelectorAll("img").forEach(im => { im.onload = () => have.add(im.dataset.p); im.onerror = () => im.remove(); });
const $ = id => document.getElementById(id);
const pick = (pool, avoid) => { const l = pool.filter(p=>have.has(p) && p!==avoid); return l.length ? l[Math.random()*l.length|0] : (have.has(pool[0]) ? pool[0] : "welcome"); };

let curPose = "welcome", hideT = 0;
function pose(p, text, fx){
  if(!have.has(p) && p!=="welcome") p = p.startsWith("a_") ? "welcome" : p.startsWith("q_") ? "thinking" : p;
  curPose = p;
  host.querySelectorAll("#fjbody img").forEach(m => m.classList.toggle("on", m.dataset.p===p));
  const b = $("fjbody"); b.classList.remove("jump","shake");
  if(fx){ void b.offsetWidth; b.classList.add(fx); setTimeout(()=>b.classList.remove(fx), 900); }
  if(text!==undefined){ $("fjbub").textContent = text; host.classList.remove("fjpop"); void host.offsetWidth; host.classList.add("fjpop"); }
}
function peek(ms){ if(!document.body.classList.contains("fj-side") && (ui.view==="question"||ui.view==="lq")) return; host.classList.add("fjpeek"); clearTimeout(hideT); if(ms) hideT = setTimeout(()=>{ if(!src) host.classList.remove("fjpeek"); }, ms); }
function unpeek(){ clearTimeout(hideT); hideT = setTimeout(()=>host.classList.remove("fjpeek"), 900); }

/* ---------- voice (Web Audio: unlocked by the first tap, then plays anytime) ---------- */
let muted = false; try{ muted = localStorage.getItem("fj-mute")==="1"; }catch(e){}
let ctx = null, src = null, after = null; const buf = {};
function paintMute(){ $("fjmute").textContent = muted ? "🔇 صوت فنجان" : "🔊 صوت فنجان"; }
paintMute();
function unlock(){
  if(ctx || muted) { if(ctx && ctx.state!=="running") ctx.resume(); return; }
  try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); ctx.resume(); }catch(e){ return; }
  for(let i=1;i<=9;i++) fetch(FJ+"v"+i+".mp3").then(r=>r.arrayBuffer()).then(a=>new Promise((ok,no)=>ctx.decodeAudioData(a,ok,no))).then(b=>buf[i]=b).catch(()=>{});
}
document.addEventListener("pointerdown", unlock, true);
document.addEventListener("keydown", unlock, true);
function stopVoice(){ if(src){ src.onended=null; try{src.stop()}catch(e){} src=null; } $("fjbody").classList.remove("talk"); $("fjskip").hidden = true; }
function say(n, then){
  stopVoice(); after = then || null;
  if(!$("fjbub").textContent) $("fjbub").textContent = LINES[n] || "";
  if(muted || !ctx || !buf[n]){ if(then) setTimeout(()=>{ const t=after; after=null; t&&t(); }, 300); unpeek(); return; }
  if(ctx.state!=="running") ctx.resume();
  src = ctx.createBufferSource(); src.buffer = buf[n]; src.connect(ctx.destination);
  const b = $("fjbody"); setTimeout(()=>{ if(src) b.classList.add("talk"); }, 650);
  $("fjskip").hidden = false; peek();
  src.onended = () => { src = null; b.classList.remove("talk"); $("fjskip").hidden = true; unpeek(); const t=after; after=null; t&&t(); };
  src.start();
}
$("fjskip").onclick = () => { const t = after; after = null; stopVoice(); unpeek(); t && t(); };
$("fjmute").onclick = () => { muted = !muted; try{ localStorage.setItem("fj-mute", muted?"1":"0"); }catch(e){} if(muted) stopVoice(); else unlock(); paintMute(); };
/* a question's own clip always wins over Fenjan */
document.addEventListener("play", e => { if(e.target && /^(audio|video)$/i.test(e.target.tagName)) stopVoice(); }, true);

/* side column on wide landscape screens, pop-in host on phones */
const sideMQ = matchMedia("(min-width:760px) and (min-aspect-ratio:5/4)");
const setSide = () => document.body.classList.toggle("fj-side", sideMQ.matches);
setSide(); sideMQ.addEventListener ? sideMQ.addEventListener("change", setSide) : sideMQ.addListener(setSide);

/* ---------- small helpers ---------- */
const sub = () => ui.fjs || "menu";
const goSub = s => { ui.fjs = s; ui.view = "home"; render(); window.scrollTo({top:0}); };
/* ---------- official logo (1 Dec) ---------- */
{
const _tb = topbar;
topbar = function(extra){ return _tb(extra).replace(/<span><span class="logo">[\s\S]*?<\/small><\/span>/, '<img class="fjlogo" src="fj/logo-s.webp" alt="فنجان · لعبة الجمعات العُمانية">').replace('class="brand"','class="brand haslogo"'); };
}
const logoBar = () => `<button class="fjhome" data-fj="menu" aria-label="الرئيسية">⌂</button>`;
function topbarFJ(extra){ return topbar(extra).replace('<div class="topbar">', `<div class="topbar">${logoBar()}`); }

/* ---------- home screens ---------- */
const _vHome = vHome;
vHome = function(){
  const s = sub();
  const saved = lsGet(LS), canResume = saved && saved.board && Object.values(saved.board).flat().some(t=>!t.used);
  const mini = p => `<img class="fjmini" src="${FJ+p}.webp" alt="">`;
  if(s==="menu") return `<div class="view fjmenuv">${topbarFJ("")}
    <div class="fjmenu">
      <img class="fjbiglogo" src="fj/logo.webp" alt="فنجان · لعبة الجمعات العُمانية"><div class="fjtag">كل سؤال فنجان، وكل جواب نقطة</div>
      ${mini("welcome")}
      <div class="fjmodes">
        <button class="fjmode cat" data-fj="sections"><img class="fjmodelogo" src="fj/logo-cats-s.webp" alt="لعبة الفئات"><p>٦ فئات، ٣٦ سؤال، ومعاهم ٣ وسائل مساعدة</p><span class="gbtn">العب الآن ▶</span></button>
        <button class="fjmode let" data-act="lettersmenu"><img class="fjmodelogo" src="fj/logo-letters-s.webp" alt="لعبة الحروف"><p>تحدي سرعة وذكاء وربط الحروف</p><span class="gbtn">العب الآن ▶</span></button>
      </div>
      <div class="fjsmall">
        ${canResume ? `<button data-act="resume"><span>↺</span>كمّل اللعبة</button>` : ""}
        <button data-fj="quick"><span>🎲</span>فئات عشوائية</button>
        <button data-fj="help"><span>📖</span>وسائل المساعدة</button>
      </div>
      ${ui.fjHelp ? `<div class="fjhelp">${HELPERS.map(h=>`<div><b>${h.i} ${esc(h.n)}</b>${esc(h.d)}</div>`).join("")}<div><b>🎭 ولا كلمة</b>امسح الباركود، شوف الشخص، ومثّله: 60 ثم 40 ثم 30 ثانية</div></div>` : ""}
    </div></div>`;
  if(s==="sections") return `<div class="view">${topbarFJ("")}
    <div class="fjtitle"><img class="fjpagelogo" src="fj/logo-cats-s.webp" alt="لعبة الفئات"><h2>اختيار الأقسام</h2><p>اختاروا القسم، وبعدها الفئات اللي تبون تلعبون فيها</p></div>
    <div class="fjpanel"><div class="fjsec">${GROUPS.filter(g=>groupCats(g).length).map(g=>{
      const n = groupCats(g).filter(c=>ui.pickCats.includes(c.id)).length;
      return `<button class="fjcard ${n?"on":""}" data-fj="group:${g.k}"><img src="${FJ}g/${g.k}.webp" alt=""><span class="nm">${g.h}</span><span class="ct">${n?`اخترتوا ${n}`:`${groupCats(g).length} فئة`}</span></button>`; }).join("")}</div>
      ${tray()}</div></div>`;
  if(s.startsWith("group:")){
    const g = GROUPS.find(x=>x.k===s.slice(6)) || GROUPS[0], n = ui.pickCats.length;
    return `<div class="view">${topbarFJ("")}
    <div class="fjtitle"><h2>${g.h}</h2><p>اختاروا الفئات من هذا القسم</p></div>
    <div class="fjpanel"><div class="fjcats">${groupCats(g).map(c=>{ const q = questionsOf(c.id).length, on = ui.pickCats.includes(c.id);
      return `<button class="fjcard ${on?"on":""}" data-act="pick" data-id="${esc(c.id)}" ${(q<6 || (n>=6 && !on))?"disabled":""}>${catVisual(c,"")}<span class="nm">${esc(c.name)}</span><span class="ct">${q<6?`فيها ${q} من 6`:`${q} سؤال`}</span></button>`; }).join("")}</div>
      ${tray(true)}</div></div>`;
  }
  if(s==="teams") return `<div class="view">${topbarFJ("")}
    <div class="fjtitle"><h2>إعداد الفرق</h2><p>جهّزوا الفرق وابدأوا التحدي!</p></div>
    <div class="fjpanel">
      <div class="fjteams">
        <div class="fjteam a"><span class="sh">🦁</span><h3>الفريق الأول</h3><input id="teamA" class="team-in" value="${esc(ui.teamA)}" maxlength="24" aria-label="اسم الفريق الأول"></div>
        <div class="fjvs">VS</div>
        <div class="fjteam b"><span class="sh">🦅</span><h3>الفريق الثاني</h3><input id="teamB" class="team-in b" value="${esc(nameB(ui.teamB,false))}" maxlength="24" aria-label="اسم الفريق الثاني"></div>
      </div>
      <div class="fjtitle" style="margin:18px auto 0"><p style="border-radius:14px">⏳ مدة السؤال</p></div>
      <div class="fjtime">${[30,45,60,90,120].map(x=>`<button data-fj="secs:${x}" aria-pressed="${x==ui.seconds}">${x}<small>ثانية</small></button>`).join("")}</div>
      <div class="fjrow" style="margin-top:18px"><button class="rbtn" data-fj="sections">→ الفئات (${ui.pickCats.length}/6)</button><button class="gbtn" data-act="start" ${ui.pickCats.length!==6?"disabled":""}>ابدأ التحدي ▶</button></div>
    </div></div>`;
  return _vHome();
};
function tray(inGroup){
  const n = ui.pickCats.length;
  const slots = [...Array(6)].map((_,i)=>{ const id = ui.pickCats[i], c = id && catById(id);
    return c ? `<button class="fjslot on" data-act="pick" data-id="${esc(id)}" title="${esc(c.name)}" aria-label="شيل ${esc(c.name)}">${catVisual(c,"")}<span class="x">✕</span></button>` : `<span class="fjslot">+</span>`; }).join("");
  return `<div class="fjtray"><div class="lab">الفئات المختارة <span class="cnt">${n} / 6</span></div><div class="fjslots">${slots}</div>
    <div class="fjrow">${inGroup?`<button class="rbtn" data-fj="sections">→ الأقسام</button>`:""}
      <button class="rbtn" data-act="homerand">🎲 عشوائي</button>${n?`<button class="rbtn" data-act="clearpicks">مسح</button>`:""}
      <button class="gbtn" data-fj="teams" ${n!==6?"disabled":""}>${n===6?"التالي: الفرق ✓":`باقي ${6-n}`}</button></div></div>`;
}

/* ---------- board / question / end: original markup, new home button + end screen ---------- */
const _vBoard = vBoard; vBoard = () => _vBoard().replace('<div class="topbar">', `<div class="topbar">${logoBar()}`);
const _vQuestion = vQuestion; vQuestion = () => _vQuestion().replace('<div class="topbar">', `<div class="topbar">${logoBar()}`);
vEnd = function(){
  const [a,b] = game.teams, tie = a.score===b.score, w = a.score>b.score ? 0 : 1;
  return `<div class="view">${topbarFJ("")}
  <section class="fjend">
    <div class="fjtitle"><h2>${tie?"تعادل!":"الفريق الفائز"}</h2></div>
    <div class="ban ${tie?"tie":""}"><div class="cup">🏆</div><h1>${tie?"ما فيه فايز… تعادل!":esc(game.teams[w].name)}</h1></div>
    <div class="fjscores"><div class="${!tie&&w===0?"w":""}"><span>${esc(a.name)}</span><b>${a.score}</b></div><div class="b ${!tie&&w===1?"w":""}"><span>${esc(b.name)}</span><b>${b.score}</b></div></div>
    <div class="fjrow"><button class="rbtn" data-fj="menu">⌂ الرئيسية</button><button class="gbtn" data-act="again">لعبة جديدة بنفس الفرق ↻</button></div>
  </section></div>`;
};

/* ---------- clicks for the new screens (before the game's own handler) ---------- */
let pending = null;   // reaction to play once the game has re-rendered
document.addEventListener("click", e => {
  const f = e.target.closest("[data-fj]");
  if(f && !f.closest(".fjh")){
    e.stopPropagation(); const v = f.dataset.fj;
    if(v==="menu"){ stopTimer(); ui.confirmEnd=false; ui.peek=false; goSub("menu"); }
    else if(v==="sections"||v==="teams"||v.startsWith("group:")) goSub(v);
    else if(v==="quick"){ ui.pickCats = shuffle(allCats().filter(c=>questionsOf(c.id).length>=6).map(c=>c.id)).slice(0,6); goSub("teams"); }
    else if(v==="help"){ ui.fjHelp = !ui.fjHelp; render(); }
    else if(v.startsWith("secs:")){ ui.seconds = +v.slice(5); render(); }
    return;
  }
  const b = e.target.closest("[data-act]"); if(!b || b.disabled) return;
  const a = b.dataset.act;
  if(a==="award") pending = {k:"award", t:b.dataset.t};
  else if(a==="laward") pending = {k:"laward", t:b.dataset.t};
  else if(a==="start" || a==="lstart") pending = {k:"start"};
  else if(a==="reveal" || a==="lreveal") pending = {k:"reveal"};
  else if(a==="home"){ ui.fjs = "menu"; }
  else if(a==="again"){ setTimeout(()=>{ ui.view="home"; ui.fjs="teams"; render(); },0); }
}, true);

/* ---------- react to what the game just drew ---------- */
let lastQ = null, nCorrect = 0, mid = false, warned = false, lastView = null, lastSub = null;
function qInfo(){
  if(ui.view==="question" && game && game.cur){
    const t = game.board[game.cur.cat][game.cur.idx], q = curQ() || {};
    const media = !!document.getElementById("qmedia") || qType(q)==="charade";
    return {key:"g:"+game.cur.cat+":"+game.cur.idx, pts:t.pts, media, revealed:game.cur.revealed, ask:game.cur.phase==="ask"};
  }
  if(ui.view==="lq" && lg && lg.cur) return {key:"l:"+lg.cur.i+":"+lg.cur.qid, pts:0, media:false, revealed:lg.cur.revealed, ask:true};
  return null;
}
function afterRender(){
  const v = ui.view, s = sub();
  
  const p = pending; pending = null;
  const qi = qInfo();
  if(p && p.k==="award" || p && p.k==="laward"){
    const t = p.t==="none" ? null : +p.t;
    if(v==="end"){ const [a,b] = game.teams, tie = a.score===b.score; pose(tie?"correct":"win", tie?"تعادل؟ تو موه نسوي؟":`كفوووو ${game.teams[a.score>b.score?0:1].name}!`, "jump"); say(tie?8:7); }
    else if(p.k==="laward" && lg && lg.winner!==null){ pose("win", `كفوووو ${lg.teams[lg.winner]}!`, "jump"); say(7); }
    else if(t===null){ pose("wrong", "معليه، الجايات أكثر!", "shake"); say(3); }
    else { nCorrect++; const funny = nCorrect%3===0; pose("correct", funny ? LINES[9] : "كفوووو! عليك علوم!", "jump"); say(funny?9:2); }
    peek(4500); lastQ = null; return;
  }
  if(p && p.k==="start"){ pose("welcome", v==="letters" ? "يلا! اختاروا الحرف وابدأوا!" : "يا حيّ الله بالشباب! اختاروا فئة وابدأوا التحدي!", "jump"); say(1); peek(5000); return; }
  if(qi){
    if(qi.key!==lastQ){ lastQ = qi.key; mid = false; warned = false; if(!document.body.classList.contains("fj-side")) host.classList.remove("fjpeek");
      if(qi.pts===600 && !qi.media && qi.ask){ pose(pick(QPOOL,curPose), "ستمية نقطة! هذي يبغالها مخ صاحي!"); say(5); }
      else { pose(pick(QPOOL,curPose), ["شدّوا حيلكم!","فكروا زين…","منو يعرف الإجابة؟","ركّزوا يا أبطال!"][Math.random()*4|0]); peek(3000); }
    }
    if(p && p.k==="reveal"){ stopVoice(); pose(pick(APOOL), "تفضلوا الإجابة!", "jump"); peek(3500); }
    return;
  }
  if(v!==lastView || s!==lastSub){
    lastQ = null;
    const T = {menu:"يا حيّ الله! اختاروا اللعبة", sections:"اختاروا أقسامكم المفضلة للمنافسة!", teams:"يلا نجهّز الفرق… منو التحدي اليوم؟"};
    if(v==="home") pose("welcome", s.startsWith("group:") ? "اختاروا اللي يناسب لعبتكم!" : T[s] || "");
    else if(v==="board"){ pose(have.has("q_point")?"q_point":"welcome", `دور ${game.teams[game.turn].name}، اختاروا فئة!`); }
    else if(v==="letters") pose("welcome", lg && lg.winner===null ? `دور ${lg.teams[lg.turn]} يختار الحرف` : "");
    else if(v==="end"){ const [a,b] = game.teams; pose(a.score===b.score?"correct":"win", a.score===b.score?"تعادل!":"كفو والله!"); }
    else pose("welcome", "");
  }
  lastView = v; lastSub = s;
}
const _render = render;
render = function(){ _render.apply(this, arguments); try{ afterRender(); }catch(e){ console.warn("fenjan", e); } };

/* timer cues: a nudge half-way, a warning at 5 seconds */
const _paint = paintTimer;
paintTimer = function(){
  _paint.apply(this, arguments);
  const qi = qInfo(); if(!qi || qi.revealed || !qi.ask || qi.media || !timer.run) return;
  if(!mid && timer.total>=30 && timer.left===Math.floor(timer.total/2)){ mid = true; if(!src && Math.random()<.6){ pose(pick(QPOOL,curPose), LINES[4]); say(4); } }
  if(!warned && timer.total>=15 && timer.left===5){ warned = true; pose(have.has("q_watch")?"q_watch":curPose, "الوقت يروح! بسرعة!", "shake"); say(6); }
};

/* team B is green in the category game */
const _nameB = nameB;
nameB = (v, gold) => { const s = (v||"").trim(); return (!s || s==="الفريق الذهبي" || s==="الفريق البنفسجي" || s==="الفريق الأخضر") ? (gold ? "الفريق الذهبي" : "الفريق الأخضر") : s; };
if(ui.teamB==="الفريق البنفسجي") ui.teamB = "الفريق الأخضر";

render();
}

/* ---------- media bundles: some folders ship as a few JSON packs (the private link holds at most 512 files) ---------- */
{
const MAP = window.FJ_BUNDLE || {}, got = {}, loading = {};
const PIX = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const typeOf = p => /\.png$/i.test(p) ? "image/png" : "image/jpeg";
function load(name){
  if(loading[name]) return loading[name];
  return loading[name] = fetch("fj/b/"+name+".json").then(r=>r.json()).then(o=>{
    for(const k in o){ const s = atob(o[k]), a = new Uint8Array(s.length); for(let i=0;i<s.length;i++) a[i]=s.charCodeAt(i); got[k] = URL.createObjectURL(new Blob([a],{type:typeOf(k)})); }
  }).catch(()=>{ delete loading[name]; });
}
let redraw = 0;
const _blob = blobSrc;
blobSrc = function(id){
  const r = _blob(id);
  if(!MAP[r]) return r;
  if(got[r]) return got[r];
  load(MAP[r]).then(()=>{ clearTimeout(redraw); redraw = setTimeout(()=>{ if(!isTyping()) render(); }, 30); });
  return PIX;
};
/* warm the packs a game will need as soon as the board is drawn */
const _r2 = render;
render = function(){
  _r2.apply(this, arguments);
  if(ui.view==="board" && game){ const need = new Set();
    Object.values(game.board).flat().forEach(t=>{ const m = mediaOf(qById(t.qid)); if(m && MAP[m.id]) need.add(MAP[m.id]); });
    need.forEach(load); }
};
}

/* ---------- house-style art: category covers + question/answer pictures ---------- */
{
const COV = new Set(window.FJ_COVERS || []);           // categories that have a house-style cover
const QART = window.FJ_QART || {};                       // {cat:{pool:n, ans:true}}
const _cv = catVisual;
catVisual = function(c, cls){
  if(c && COV.has(c.id)) return `<img class="${cls||""} fjcov" src="fj/c/${c.id}.webp" alt="">`;
  return _cv(c, cls);
};
const hash = s => { let h = 0; for(const ch of String(s)) h = (h*31 + ch.charCodeAt(0))|0; return Math.abs(h); };
const _vq = vQuestion;
vQuestion = function(){
  let h = _vq();
  const cur = game && game.cur; if(!cur) return h;
  const t = game.board[cur.cat][cur.idx], q = qById(t.qid) || {}, cfg = QART[q.cat];
  if(!cfg || mediaOf(q) || qType(q)!=="normal") return h;
  const n = +String(q.id).split("-").pop();
  if(!cur.revealed){
    const src = `fj/q/${cfg.pcat||q.cat}-q${hash(q.id)%cfg.pool+1}.webp`;
    h = h.replace('<div class="qtext', `<img class="qimg fjqimg" src="${src}" alt="" onerror="this.remove()"><div class="qtext`);
  } else if(cfg.ans && n>=0){
    h = h.replace('<div class="answer">', `<img class="qimg fjaimg" src="fj/q/${q.cat}-a${n}.webp" alt="" onerror="this.remove()"><div class="answer">`);
  }
  return h;
};
}
