/* Fenjan V2 layer: new home flow (menu → sections → categories → teams), Omani skin hooks,
   and Fenjan the host (poses + voice) reacting to the game. Loaded after the main script;
   it re-binds a few view functions and wraps render(), the game rules are untouched. */
{
const FJ = "fj/";
const POSES = {
  welcome:"welcome", thinking:"thinking", correct:"correct", wrong:"wrong", win:"win",
  q_scratch:"q_scratch", q_coffee:"q_coffee", q_watch:"q_watch", q_point:"q_point",
  a_present:"a_present", a_card:"a_card",
  laugh:"fn/laugh", nervous:"fn/nervous", talk:"fn/talk", hot:"fn/hot",
  "fa:welcome":"fa/welcome", "fa:thinking":"fa/thinking", "fa:correct":"fa/correct", "fa:wrong":"fa/wrong",
  "fa:win":"fa/win", "fa:talk":"fa/talk", "fa:argue":"fa/argue", "fa:pour":"fa/pour"
};
/* Fenjan (fn) and Fenjana (fa) share the host spot; whoever speaks steps in */
const QPOOL = {fn:["thinking","q_scratch","q_coffee","q_watch","q_point"], fa:["fa:thinking","fa:talk"]};
const APOOL = {fn:["a_present","a_card"], fa:["fa:talk","fa:welcome"]};
const have = new Set();             // poses whose image actually loaded
const LINES = {
  fn1:"يا حيّ الله بالشباب! أنا فنجان، خويكم في اللعب والتحديات! مستعدين؟ يلا نبدأ!",
  fn2:"كفوووو! عليك علوم! شكلك شارب دلة قهوة كاملة!", fn3:"هاااه؟ موه ذي الإجابة؟ ما عليه، الجايات أكثر!",
  fn4:"بعدكم تفكروا؟ أروح أسوي لكم قهوة وأرجع؟", fn5:"أووووه! ستمية نقطة! هذي يبغالها مخ صاحي!",
  fn6:"هيه هيه! الوقت يروح! باقي لكم خمس ثواني!", fn7:"كفوووو والله! تستاهلوا الفوز يا أبطال!",
  fn8:"هاااه! تعادل؟ تو موه نسوي؟", fn9:"لو كل إجابة صحيحة عليها فنجان قهوة، كان خلّصتوا البن اللي في عُمان!",
  fn10:"صح! كفو عليكم!", fn11:"لا لا لا… مب هي!", fn12:"ولا أحد عرفها؟! حتى أنا كنت بتلخبط فيها!",
  fn13:"ثلاث صح ورا بعض؟! منو معلّمكم؟!", fn14:"اختاروا أقسامكم على كيفكم، وأنا جاهز بالأسئلة!",
  fn15:"ست فئات بس! اختاروا زين، ترا ما في رجعة!", fn16:"يلا حطّوا أسماء فرقكم، وخلّوها أسماء تخوّف!",
  fn17:"ألو؟ في أحد هني؟ القهوة بردت!", fn18:"فنجانة تقول إني أسألها؟ لا تصدقونها، هي اللي تنقل مني!",
  fa1:"يا هلا والله! نوّرتونا يا جماعة! أنا فنجانة، ومستعدة أشوف من أذكى فريق فيكم!",
  fa2:"يا سلام عليكم! كذا الشطارة ولا بلاش! حتى فنجان ما كان بيعرف يجاوب!", fa3:"أوووه! ما عليه، تصير تصير! شدّوا حيلكم!",
  fa4:"موه السالفة؟ بعدكم تفكروا؟ أحس السؤال دوّخكم شوي!", fa5:"ستمية نقطة! هذا السؤال يبغاله تركيز… ورّوني منو البطل فيكم!",
  fa6:"يا ويلي! خمس ثواني بس! يلا يلا، قولوا أي شي!", fa7:"مبرووووك يا أبطال! فزتوا وبجدارة!",
  fa8:"تعادل؟! ولا واحد يبغى يتنازل! أنا وفنجان بنحكم بينكم!",
  fa9:"بقولكم سر… فنجان يقول إنه يعرف كل الأجوبة، بس بيني وبينكم، يسألني قبل كل لعبة!",
  fa10:"صح عليكم! برافو!", fa11:"قريبة… بس مب هي!", fa12:"ولا أحد؟! يعني السؤال غلبكم كلكم؟ هالنقطة تروح للقهوة!",
  fa13:"ثالث جواب صح ورا بعض؟! إنتوا مب طبيعيين اليوم!", fa14:"اختاروا الأقسام اللي تحبونها، وأنا عندي لكم أسئلة تحمّس!",
  fa15:"اختاروا ست فئات… وأنا بشوف ذوقكم!", fa16:"حطّوا أسماء فرقكم! وخلّوها حلوة، مب فريق واحد وفريق اثنين!",
  fa17:"يا جماعة… صرت أعدّ حبات البن من الملل! يلا اضغطوا شي!", fa18:"نص الوقت راح يا جماعة! فكّروا بسرعة، ترا فنجان بدا يتثاوب!",
  fa19:"يلا يا أبطال! أنا واثقة فيكم، ورّونا شطارتكم!"
};
/* [voice key, speaker, pose (null = a thinking pose)] for each moment of the game */
const LN = {
  start:[["fn1","fn","welcome"],["fa1","fa","fa:welcome"]],
  correct:[["fn2","fn","correct"],["fn10","fn","correct"],["fa2","fa","fa:correct"],["fa10","fa","fa:correct"]],
  none:[["fn3","fn","wrong"],["fn11","fn","wrong"],["fn12","fn","wrong"],["fa3","fa","fa:wrong"],["fa11","fa","fa:wrong"],["fa12","fa","fa:wrong"]],
  streak:[["fn13","fn","laugh"],["fa13","fa","fa:correct"]],
  joke:[["fn9","fn","laugh"]], cheer:[["fa19","fa","fa:correct"]], secret:[["fa9","fa","fa:talk"]],
  q600:[["fn5","fn",null],["fa5","fa",null]],
  half:[["fn4","fn",null],["fa4","fa",null],["fa18","fa",null]],
  five:[["fn6","fn","q_watch"],["fa6","fa","fa:thinking"]],
  win:[["fn7","fn","win"],["fa7","fa","fa:win"]],
  tie:[["fn8","fn","correct"],["fa8","fa","fa:talk"]],
  sections:[["fn14","fn","welcome"],["fa14","fa","fa:welcome"]],
  cats:[["fn15","fn","talk"],["fa15","fa","fa:talk"]],
  teams:[["fn16","fn","welcome"],["fa16","fa","fa:talk"]],
  idle:[["fn17","fn","q_coffee"],["fa17","fa","fa:thinking"]]
};

/* ---------- groups (same lists as the original home page) ---------- */
const OMAN = ["history","geo","places","heritage","people","omecon","ompolitics","omproverbs","omfood","omsports","omnumbers"], ISL = ["surah","reciters","qcomplete","qsaid","qwords","prophets","sahaba","seerah","qwomen","qnums"], FOOT = ["whoami","transfers","guessclub","wc","fbrules","fbnick","fbnums","stadiums","gulfball","fbk-general","fbk-nation","fbk-ksa","fbk-crests","fbk-retired","fbk-afc","fbk-coach","fbk-youth","fbk-laliga","fbk-kuwait","fbk-missing","fbk-epl","fbk-clasico","fbk-egypt","fbk-caf","fbk-afcon","fbk-numbers","fbk-natkits","fbk-ucl","fbk-seriea","fbk-career","fbk-jordan","fbk-wc26","fbk-copa","fbk-real","fbk-bio","fbk-clubkits","fbk-celeb","fbk-euro","fbk-barca"], GEOG = ["dg-passport", "dg-landmark", "dg-wonders", "flags", "dg-world", "dg-maps", "dg-ksa", "dg-kw", "dg-sy", "dg-jo", "dg-capcur", "dg-bh", "dg-us", "dg-currency", "dg-eg", "dg-airport", "dg-ly", "dg-levant", "dg-leaders", "dg-om", "dg-europe", "dg-iq", "dg-dress", "dg-oldflags", "dg-lb", "dg-city", "dg-kwareas", "dg-qa", "dg-ps", "dg-flagdesc", "dg-ae", "anthem"], MIND = ["mind-riddles","mind-logic","mind-math","mind-seq","mind-words","mind-emoji","mind-trick","mind-odd"], PICS = ["pics","pics-anime","pics-oman","pics-tribes"], WK = ["wk-football","wk-anime","wk-heritage","wk-jobs","wk-daily","wk-animals","wk-sports","wk-ramadan","wk-spacetoon","wk-shows","wk-celebs"], LANG = ["lang-fr","lang-es","lang-tr","lang-ja","lang-hi"], ENG = ["en-jobs","en-fruits","en-veg","en-animals","en-birds","en-food","en-clothes","en-vehicles","en-objects","en-tech","en-body","en-nature","en-sports","en-places","en-feelings","en-actions","en-colors","en-family","en-opposites","en-phrases","en-idioms","en-grammar","en-vocab"], FAME = ["fm-leaders","fm-genius","fm-legends","fm-actors","fm-singers","fm-sports","fm-social"];
const isGen = c => ["gk","econ","politics"].includes(c.id) || (!ENG.includes(c.id) && /شاعر/.test(c.name));
const RKS = window.RK_IDS || [], HLS = window.HL_IDS || [];
const GROUPS = [
  {k:"private", h:"برايفت 🔒", f:c=>!!c.priv},
  {k:"oman", h:"فئات عُمان", f:c=>OMAN.includes(c.id)},
  {k:"general", h:"ثقافة عامة", f:isGen},
  {k:"islamic", h:"إسلاميات", f:c=>ISL.includes(c.id)},
  {k:"football", h:"كرة القدم", f:c=>FOOT.includes(c.id)},
  {k:"geo", h:"دول وجغرافيا", f:c=>GEOG.includes(c.id), sort:(a,b)=>GEOG.indexOf(a.id)-GEOG.indexOf(b.id)},
  {k:"langs", h:"اللغات", f:c=>LANG.includes(c.id)},
  {k:"english", h:"الإنجليزي", f:c=>ENG.includes(c.id), sort:(a,b)=>ENG.indexOf(a.id)-ENG.indexOf(b.id)},
  {k:"fame", h:"مشاهير", f:c=>FAME.includes(c.id)},
  {k:"mind", h:"ألعاب العقل", f:c=>MIND.includes(c.id)},
  {k:"pics", h:"تحدي الصور", f:c=>PICS.includes(c.id)},
  {k:"wk", h:"ولا كلمة", f:c=>WK.includes(c.id)},
  {k:"rank", h:"رتب 🏆", f:c=>RKS.includes(c.id), sort:(a,b)=>RKS.indexOf(a.id)-RKS.indexOf(b.id)},
  {k:"hl", h:"التقييمات ⭐", f:c=>HLS.includes(c.id), sort:(a,b)=>HLS.indexOf(a.id)-HLS.indexOf(b.id)},
  {k:"group", h:"فئات القروب", f:c=>![...OMAN,...ISL,...FOOT,...GEOG,...MIND,...PICS,...WK,...LANG,...ENG,...FAME,...RKS,...HLS].includes(c.id) && !isGen(c) && !c.priv}
];
const groupCats = g => { const l = allCats().filter(g.f); return g.sort ? l.sort(g.sort) : l; };
window.FJ_GROUPS = GROUPS; window.FJ_groupCats = groupCats;

/* ---------- background + host elements ---------- */
const bg = document.createElement("div"); bg.className = "fjbg"; bg.style.backgroundImage = ""; document.body.prepend(bg);
const host = document.createElement("div"); host.className = "fjh"; host.setAttribute("aria-live","polite");
host.innerHTML = `<div class="bub" id="fjbub"></div><div class="fjst"><div class="fjsh"></div><div class="fjb" id="fjbody">${Object.keys(POSES).map(k=>`<img data-p="${k}" alt="" src="${FJ+POSES[k]}.webp">`).join("")}</div></div><div class="ctl"><button id="fjskip" hidden>تخطّي ⏭</button><button id="fjmute"></button><button id="fjoff" title="إخفاء فنجان وفنجانة">🙈 إخفاء</button></div>`;
document.body.appendChild(host);
host.querySelectorAll("img").forEach(im => { im.onload = () => have.add(im.dataset.p); im.onerror = () => im.remove(); });
const $ = id => document.getElementById(id);
const pick = (pool, avoid) => { const l = pool.filter(p=>have.has(p) && p!==avoid); return l.length ? l[Math.random()*l.length|0] : (have.has(pool[0]) ? pool[0] : "welcome"); };

let curPose = "welcome", who = "fn", hideT = 0;
const whoOf = p => String(p).startsWith("fa:") ? "fa" : "fn";
function pose(p, text, fx){
  if(!have.has(p)){
    if(whoOf(p)==="fa") p = have.has("fa:welcome") ? "fa:welcome" : "welcome";
    else if(p!=="welcome") p = p.startsWith("a_") ? "welcome" : p.startsWith("q_") ? "thinking" : "welcome";
  }
  const b = $("fjbody"), w = whoOf(p);
  if(w!==who){ who = w; host.classList.toggle("isfa", w==="fa"); b.classList.remove("swap"); void b.offsetWidth; b.classList.add("swap"); setTimeout(()=>b.classList.remove("swap"), 600); }
  curPose = p;
  host.querySelectorAll("#fjbody img").forEach(m => m.classList.toggle("on", m.dataset.p===p));
  b.classList.remove("jump","shake");
  if(fx){ void b.offsetWidth; b.classList.add(fx); setTimeout(()=>b.classList.remove(fx), 900); }
  if(text!==undefined){ $("fjbub").textContent = text; host.classList.remove("fjpop"); void host.offsetWidth; host.classList.add("fjpop"); }
}
const rest = () => who==="fa" ? "fa:welcome" : "welcome";
function peek(ms){ if(!document.body.classList.contains("fj-side") && (ui.view==="question"||ui.view==="lq")) return; host.classList.add("fjpeek"); clearTimeout(hideT); if(ms) hideT = setTimeout(()=>{ if(!src) host.classList.remove("fjpeek"); }, ms); }
function unpeek(){ clearTimeout(hideT); hideT = setTimeout(()=>host.classList.remove("fjpeek"), 900); }

/* ---------- voice (Web Audio: unlocked by the first tap, then plays anytime) ---------- */
let muted = false; try{ muted = localStorage.getItem("fj-mute")==="1"; }catch(e){}
/* "بدون فنجان": hides Fenjan and Fenjana everywhere (no character, no voice, no scenes) for anyone who'd rather not see them */
let off = false; try{ off = localStorage.getItem("fj-off")==="1"; }catch(e){}
function applyOff(){ document.body.classList.toggle("fj-off", off); setSide(); }
let ctx = null, src = null, after = null, tok = 0; const buf = {}, loading = {};
function paintMute(){ $("fjmute").textContent = muted ? "🔇 الصوت" : "🔊 الصوت"; }
paintMute();
function load(k){
  if(buf[k]) return Promise.resolve(buf[k]);
  if(!ctx) return Promise.reject(new Error("locked"));
  return loading[k] || (loading[k] = fetch(FJ+"v/"+k+".mp3").then(r=>{ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(a=>new Promise((ok,no)=>ctx.decodeAudioData(a,ok,no))).then(b=>buf[k]=b).catch(e=>{ delete loading[k]; throw e; }));
}
const CORE = ["fn1","fa1","fn2","fn10","fa2","fa10","fn3","fn11","fn12","fa3","fa11","fa12","fn5","fa5","fn6","fa6","fn4","fa4","fa18","fn7","fa7","fn8","fa8"];
function unlock(){
  if(ctx || muted) { if(ctx && ctx.state!=="running") ctx.resume(); return; }
  try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); ctx.resume(); }catch(e){ return; }
  CORE.forEach(k=>load(k).catch(()=>{}));
}
document.addEventListener("pointerdown", unlock, true);
document.addEventListener("keydown", unlock, true);
function stopVoice(){ tok++; if(src){ src.onended=null; try{src.stop()}catch(e){} src=null; } $("fjbody").classList.remove("talk"); $("fjskip").hidden = true; }
function say(k, then){
  stopVoice(); after = then || null; const my = tok;
  if(off){ setTimeout(() => { if(my!==tok) return; const t=after; after=null; t&&t(); }, 0); return; }
  if(!$("fjbub").textContent) $("fjbub").textContent = LINES[k] || "";
  const fin = () => { if(my!==tok) return; const t=after; after=null; t&&t(); };
  if(muted || !ctx){ setTimeout(fin, 300); unpeek(); return; }
  load(k).then(b => {
    if(my!==tok || muted) return;
    if(ctx.state!=="running") ctx.resume();
    src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination);
    const body = $("fjbody"); setTimeout(()=>{ if(src && my===tok) body.classList.add("talk"); }, 500);
    $("fjskip").hidden = false; peek();
    src.onended = () => { src = null; body.classList.remove("talk"); $("fjskip").hidden = true; unpeek(); fin(); };
    src.start();
  }).catch(()=>{ setTimeout(fin, 300); unpeek(); });
}
/* one line for a moment of the game: picks a speaker (not the same line twice in a row) */
const lastLine = {};
function react(kind, fx, then){
  const all = LN[kind], l = all.length>1 ? all.filter(x=>x[0]!==lastLine[kind]) : all;
  const c = l[Math.random()*l.length|0]; lastLine[kind] = c[0];
  pose(c[2] || pick(QPOOL[c[1]], curPose), LINES[c[0]], fx); say(c[0], then);
}
$("fjskip").onclick = () => { const t = after; after = null; stopVoice(); unpeek(); t && t(); };
function setOff(v){ off = v; try{ localStorage.setItem("fj-off", off?"1":"0"); }catch(e){} if(off){ stopVoice(); endScene(); } applyOff(); render(); }
$("fjoff").onclick = () => setOff(true);
$("fjmute").onclick = () => { muted = !muted; try{ localStorage.setItem("fj-mute", muted?"1":"0"); }catch(e){} if(muted){ stopVoice(); endScene(); } else unlock(); paintMute(); };
/* a question's own clip always wins over the hosts */
document.addEventListener("play", e => { if(e.target && /^(audio|video)$/i.test(e.target.tagName)) stopVoice(); }, true);
/* side column on wide landscape screens, pop-in host on phones */
const sideMQ = matchMedia("(min-width:760px) and (min-aspect-ratio:5/4)");
const setSide = () => document.body.classList.toggle("fj-side", sideMQ.matches && !off);
applyOff(); sideMQ.addEventListener ? sideMQ.addEventListener("change", setSide) : sideMQ.addListener(setSide);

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
  const mini = p => off ? "" : `<img class="fjmini" src="${FJ+p}.webp" alt="">`;
  if(s==="menu") return `<div class="view fjmenuv">${topbarFJ("")}
    <div class="fjmenu">
      <img class="fjbiglogo" src="fj/logo.webp" alt="فنجان · لعبة الجمعات العُمانية"><div class="fjtag">كل سؤال فنجان، وكل جواب نقطة</div>
      ${mini("welcome")}
      <div class="fjmodes">
        <button class="fjmode cat" data-fj="sections"><img class="fjmodelogo" src="fj/logo-cats-s.webp" alt="لعبة الفئات"><p>٦ فئات، ٣٦ سؤال، ومعاهم ٣ وسائل مساعدة</p><span class="gbtn">العب الآن ▶</span></button>
        <button class="fjmode let" data-act="lettersmenu"><img class="fjmodelogo" src="fj/logo-letters-s.webp" alt="لعبة الحروف"><p>تحدي سرعة وذكاء وربط الحروف</p><span class="gbtn">العب الآن ▶</span></button>
        <a class="fjmode trk" href="trick.html"><img class="fjmodelogo" src="fj/logo-trick-s.webp" alt="لعبة الخدعة"><p>كل واحد من جواله: اكتب جواب مزيّف واخدع الباقين</p><span class="gbtn">العب الآن ▶</span></a>
      </div>
      <div class="fjsmall">
        ${canResume ? `<button data-act="resume"><span>↺</span>كمّل اللعبة</button>` : ""}
        <button data-fj="priv"><span>🔒</span>برايفت</button>
        <button data-fj="quick"><span>🎲</span>فئات عشوائية</button>
        <button data-fj="help"><span>📖</span>وسائل المساعدة</button>
        <button data-fj="fjoff"><span>${off?"☕":"🙈"}</span>${off?"رجّع فنجان":"بدون فنجان"}</button>
      </div>
      ${ui.fjHelp ? `<div class="fjhelp">${HELPERS.map(h=>`<div><b>${h.i} ${esc(h.n)}</b>${esc(h.d)}</div>`).join("")}<div><b>🎭 ولا كلمة</b>امسح الباركود، شوف الصورة، ومثّلها: 60 ثم 40 ثم 30 ثانية</div></div>` : ""}
    </div></div>`;
  if(s==="sections") return `<div class="view">${topbarFJ("")}
    <div class="fjtitle"><img class="fjpagelogo" src="fj/logo-cats-s.webp" alt="لعبة الفئات"><h2>اختيار الأقسام</h2><p>اختاروا القسم، وبعدها الفئات اللي تبون تلعبون فيها</p></div>
    <div class="fjpanel"><div class="fjsec">${privCard()}${GROUPS.filter(g=>g.k!=="private" && groupCats(g).length).map(g=>{
      const n = groupCats(g).filter(c=>ui.pickCats.includes(c.id)).length;
      return `<button class="fjcard ${n?"on":""}" data-fj="group:${g.k}"><img src="${FJ}g/${g.k}.webp" alt=""><span class="nm">${g.h}</span><span class="ct">${n?`اخترتوا ${n}`:`${groupCats(g).length} فئة`}</span></button>`; }).join("")}</div>
      ${tray()}</div></div>`;
  if(s==="priv"){
    const PV = window.FJP, on = PV && PV.unlocked(), n = ui.pickCats.length, cats = on ? allCats().filter(c=>c.priv) : [];
    return `<div class="view">${topbarFJ("")}
    <div class="fjtitle"><h2>برايفت 🔒</h2><p>${on?"أسئلتكم الخاصة، ما يشوفها إلا اللي عنده الكود":"أسئلة خاصة لعائلتك وربعك، ما تنفتح إلا بالكود الخاص"}</p></div>
    <div class="fjpanel">${PV ? PV.panel() : `<p class="pvnote">جاري التحميل…</p>`}
      ${cats.length ? `<div class="fjcats">${cats.map(c=>{ const q = questionsOf(c.id).length, sel = ui.pickCats.includes(c.id);
        return `<button class="fjcard ${sel?"on":""}" data-act="pick" data-id="${esc(c.id)}" ${(q<6 || (n>=6 && !sel))?"disabled":""}>${catVisual(c,"")}<span class="nm">${esc(c.name)}</span><span class="ct">${q<6?`فيها ${q} من 6`:`${Math.max(q, ((window.FJPACKN||{})[c.id]||0)*6)} سؤال`}</span></button>`; }).join("")}</div>` : ""}
      ${on ? tray(true) : `<div class="fjrow"><button class="rbtn" data-fj="sections">→ الأقسام</button></div>`}</div></div>`;
  }
  if(s.startsWith("group:")){
    const g = GROUPS.find(x=>x.k===s.slice(6)) || GROUPS[0], n = ui.pickCats.length;
    return `<div class="view">${topbarFJ("")}
    <div class="fjtitle"><h2>${g.h}</h2><p>اختاروا الفئات من هذا القسم</p></div>
    <div class="fjpanel"><div class="fjcats">${groupCats(g).map(c=>{ const q = questionsOf(c.id).length, on = ui.pickCats.includes(c.id);
      return `<button class="fjcard ${on?"on":""}" data-act="pick" data-id="${esc(c.id)}" ${(q<6 || (n>=6 && !on))?"disabled":""}>${catVisual(c,"")}<span class="nm">${esc(c.name)}</span><span class="ct">${q<6?`فيها ${q} من 6`:`${Math.max(q, ((window.FJPACKN||{})[c.id]||0)*6)} سؤال`}</span></button>`; }).join("")}</div>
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
function privCard(){
  const PV = window.FJP, on = PV && PV.unlocked(), l = on ? allCats().filter(c=>c.priv) : [], n = l.filter(c=>ui.pickCats.includes(c.id)).length;
  return `<button class="fjcard ${n?"on":""}" data-fj="priv"><img src="${FJ}g/private.webp" alt=""><span class="nm">برايفت 🔒</span><span class="ct">${n?`اخترتوا ${n}`:on?`${l.length} فئة`:"بالكود الخاص"}</span></button>`;
}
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
    else if(v==="sections"||v==="teams"||v==="priv"||v.startsWith("group:")) goSub(v);
    else if(v==="quick"){ ui.pickCats = shuffle(allCats().filter(c=>questionsOf(c.id).length>=6).map(c=>c.id)).slice(0,6); goSub("teams"); }
    else if(v==="help"){ ui.fjHelp = !ui.fjHelp; render(); }
    else if(v==="fjoff") setOff(!off);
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
let lastQ = null, streak = 0, mid = false, warned = false, lastView = null, lastSub = null;
let G = {bet:false, sc2:false, sc4:false, secret:false, scenes:0, lastSceneAt:-9};   // per-game flags
const spoke = {}; const once = (k, ms) => { const n = Date.now(); if(spoke[k] && n-spoke[k] < (ms||180000)) return false; spoke[k] = n; return true; };
function qInfo(){
  if(ui.view==="question" && game && game.cur){
    const t = game.board[game.cur.cat][game.cur.idx], q = curQ() || {};
    const media = !!document.getElementById("qmedia") || qType(q)==="charade";
    return {key:"g:"+game.cur.cat+":"+game.cur.idx, pts:t.pts, media, revealed:game.cur.revealed, ask:game.cur.phase==="ask"};
  }
  if(ui.view==="lq" && lg && lg.cur) return {key:"l:"+lg.cur.i+":"+lg.cur.qid, pts:0, media:false, revealed:lg.cur.revealed, ask:true};
  return null;
}
const usedTiles = () => game ? Object.values(game.board).flat().filter(t=>t.used).length : 0;
const allTiles = () => game ? Object.values(game.board).flat().length : 0;
function afterAward(t){
  const next = () => maybeScene();
  if(t===null){ streak = 0; react("none", "shake", next); return; }
  streak++;
  const gap = game ? Math.abs(game.teams[0].score-game.teams[1].score) : 0;
  if(streak===3 || streak===6) react("streak", "jump", next);
  else if(!G.secret && usedTiles()>=6 && Math.random()<.15){ G.secret = true; react("secret", "jump", ()=>{ pose("laugh", LINES.fn18, "jump"); say("fn18", next); peek(6000); }); }
  else if(gap>=1000 && Math.random()<.25) react("cheer", "jump", next);
  else if(Math.random()<.1) react("joke", "jump", next);
  else react("correct", "jump", next);
}
function endReact(){
  const [a,b] = game.teams, tie = a.score===b.score;
  if(G.bet && !tie && !muted && ctx){ pose(rest(), ""); setTimeout(()=>{ if(ui.view==="end") playScene(5); }, 900); return; }
  react(tie?"tie":"win", "jump");
}
function afterRender(){
  const v = ui.view, s = sub();
  const p = pending; pending = null;
  const qi = qInfo();
  if(p && (p.k==="award" || p.k==="laward")){
    const t = p.t==="none" ? null : +p.t;
    if(v==="end") endReact();
    else if(p.k==="laward" && lg && lg.winner!==null) react("win", "jump");
    else afterAward(t);
    peek(4500); lastQ = null; return;
  }
  if(p && p.k==="start"){
    if(v==="board"){ G = {bet:false, sc2:false, sc4:false, secret:false, scenes:0, lastSceneAt:-9}; streak = 0; }
    let seen = false; try{ seen = localStorage.getItem("fj-sc1")==="1"; }catch(e){}
    if(v==="board" && !seen && !muted && ctx){ try{ localStorage.setItem("fj-sc1","1"); }catch(e){} pose(rest(), ""); playScene(1); return; }
    react("start", "jump"); if(v==="letters") $("fjbub").textContent = "يلا! اختاروا الحرف وابدأوا!"; peek(5000); return;
  }
  if(qi){
    if(qi.key!==lastQ){ lastQ = qi.key; mid = false; warned = false; if(!document.body.classList.contains("fj-side")) host.classList.remove("fjpeek");
      if(qi.pts===600 && !qi.media && qi.ask) react("q600");
      else { pose(pick(QPOOL[who],curPose), ["شدّوا حيلكم!","فكروا زين…","منو يعرف الإجابة؟","ركّزوا يا أبطال!"][Math.random()*4|0]); peek(3000); }
    }
    if(p && p.k==="reveal"){ stopVoice(); pose(pick(APOOL[who]), "تفضلوا الإجابة!", "jump"); peek(3500); }
    return;
  }
  if(v!==lastView || s!==lastSub){
    lastQ = null;
    const T = {menu:"يا حيّ الله! اختاروا اللعبة", sections:"اختاروا أقسامكم المفضلة للمنافسة!", teams:"يلا نجهّز الفرق… منو التحدي اليوم؟"};
    if(v==="home"){
      const k = s==="sections" ? "sections" : s.startsWith("group:") ? "cats" : s==="teams" ? "teams" : null;
      if(k && ctx && !muted && once(k)) react(k);
      else pose(rest(), s.startsWith("group:") ? "اختاروا اللي يناسب لعبتكم!" : T[s] || "");
    }
    else if(v==="board"){ pose(who==="fa" ? "fa:talk" : have.has("q_point")?"q_point":"welcome", `دور ${game.teams[game.turn].name}، اختاروا فئة!`); }
    else if(v==="letters") pose(rest(), lg && lg.winner===null ? `دور ${lg.teams[lg.turn]} يختار الحرف` : "");
    else if(v==="end"){ const [a,b] = game.teams; pose(a.score===b.score?"correct":"win", a.score===b.score?"تعادل!":"كفو والله!"); }
    else pose(rest(), "");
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
  if(!mid && timer.total>=30 && timer.left===Math.floor(timer.total/2)){ mid = true; if(!src && Math.random()<.6) react("half"); }
  if(!warned && timer.total>=15 && timer.left===5){ warned = true; react("five", "shake"); }
};

/* nobody touched anything for a while on a menu or the board */
let lastAct = Date.now();
["pointerdown","keydown"].forEach(e => document.addEventListener(e, () => { lastAct = Date.now(); }, true));
setInterval(() => {
  if(document.hidden || src || sceneOn || muted || off || !ctx) return;
  if((ui.view==="board" || ui.view==="home") && Date.now()-lastAct > 50000){ lastAct = Date.now(); react("idle"); peek(6000); }
}, 5000);

/* ---------- cinematic scenes: the two walk in, bicker, and walk off (always skippable) ---------- */
/* t = when each line starts in the clip (seconds); each line: [speaker, pose, text] */
const SCENES = {
  1:{in:{fn:0, fa:3.2}, t:[0,4.06,7.55,11.04], L:[
    ["fn","welcome","يا حيّ الله بالشباب! أنا فنجان، وهذي…"],
    ["fa","argue","وأنا فنجانة! والأذكى بعد 😏"],
    ["fn","laugh","الأذكى؟ اللي أمس حسبت الصقر حمامة!"],
    ["fa","argue","كان بعيد! يلا نبدأ قبل لا يفضحني أكثر!"]]},
  2:{t:[0,3.75,6.05,9.14,12.63], L:[
    ["fn","talk","فنجانة، وين القهوة اللي وعدتيني فيها؟"],
    ["fa","pour","هذي هي، تفضّل… أووبس!"],
    ["fn","burnt","حاااار! صبّيتيها عليّ!"],
    ["fa","correct","عادي، إنت فنجان أصلاً!"],
    ["fn","nervous","…صح والله 😅"]]},
  3:{t:[0,5.68,11.22,13.65,16.43], L:[
    ["fn","argue","فنجانة، أراهنك إن الفريق الأول بيفوز اليوم."],
    ["fa","argue","وأنا أقول الثاني! واللي يخسر يسوي القهوة أسبوع كامل."],
    ["fn","nervous","أسبوع كامل؟… خليني أفكر شوي."],
    ["fa","correct","شفتوا؟ خاف!"],
    ["fn","crossed","ما خفت! بس… القهوة غالية هالأيام."]]},
  4:{t:[0,5.02,7.06,12.18,16.05], L:[
    ["fn","hot","أوف، الحر اليوم! أحس القهوة اللي فيني بتغلي."],
    ["fa","correct","لا تشتكي، إنت مصنوع للحر!"],
    ["fn","talk","زين، بس على الأقل شغّلوا لي المكيف!"],
    ["fa","talk","يا جماعة، لا تشغلونه… خلّوه يتبخّر شوي 🤭"],
    ["fn","burnt","هاه؟! سمعتش!"]]},
  5:{t:[0,3.89,9.71,12.79,15.78], L:[
    ["fn","win","مبروك للفايزين! واليوم القهوة عليكم!"],
    ["fa","argue","لا لا، القهوة على فنجان… لأنه خسر الرهان!"],
    ["fn","nervous","هاه؟! أي رهان؟ ما أذكر شي!"],
    ["fa","correct","شفتوا؟ يتهرّب!"],
    ["fn","laugh","خلاص خلاص… الحلوى عليكم، والقهوة عليّ!"]]}
};
const FNART = {welcome:"welcome", win:"win", correct:"correct", wrong:"wrong", thinking:"thinking"};
const art = (w, p) => FJ + (w==="fa" ? "fa/"+p : (FNART[p] || "fn/"+p)) + ".webp";
const sc = document.createElement("div"); sc.className = "fjsc"; sc.hidden = true;
sc.innerHTML = `<div class="fjsc-dim"></div><button class="fjsc-skip">تخطّي المشهد ⏭</button>
  <div class="fjsc-stage"><div class="act fa"><div class="sb"></div><div class="bd"><img alt="فنجانة"></div></div><div class="act fn"><div class="sb"></div><div class="bd"><img alt="فنجان"></div></div></div>`;
document.body.appendChild(sc);
const A = {fa:sc.querySelector(".act.fa"), fn:sc.querySelector(".act.fn")};
let sceneOn = false, scTimers = [], scSrc = null, scDone = null;
const later = (ms, f) => scTimers.push(setTimeout(f, ms));
function actPose(w, p){ A[w].querySelector("img").src = art(w, p); }
function walk(w, where, ms){ const a = A[w]; actPose(w, "walk"); a.classList.add("walking"); a.style.transitionDuration = ms+"ms"; a.dataset.at = where; later(ms, () => a.classList.remove("walking")); }
function bubble(w, text){ ["fa","fn"].forEach(k => { const b = A[k].querySelector(".sb"); if(k===w){ b.textContent = text; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop","on"); A[k].classList.add("talk"); } else { b.classList.remove("on"); A[k].classList.remove("talk"); } }); }
function playScene(n, done){
  const S = SCENES[n]; if(!S || sceneOn || muted || off || !ctx) { done && done(); return; }
  sceneOn = true; scDone = done || null; G.scenes++; G.lastSceneAt = usedTiles();
  stopVoice(); host.classList.add("fjhide");
  S.L.forEach(([w,p]) => { const im = new Image(); im.src = art(w, p); }); ["fa","fn"].forEach(w => { const im = new Image(); im.src = art(w, "walk"); });
  load("sc"+n).then(b => {
    if(!sceneOn) return;
    ["fa","fn"].forEach(w => { A[w].className = "act "+w; A[w].dataset.at = "off"; A[w].querySelector(".sb").className = "sb"; A[w].style.transitionDuration = "0ms"; });
    sc.hidden = false; void sc.offsetWidth; sc.classList.add("on");
    const WALK = 1300, inn = S.in || {fn:0, fa:0};
    ["fa","fn"].forEach(w => later(inn[w]*1000 + 40, () => walk(w, "in", WALK)));
    later(WALK + 60, () => { if(!inn.fa) actPose("fa", "welcome"); if(!inn.fn) actPose("fn", "welcome"); });
    later(WALK*.85, () => {
      if(!sceneOn) return;
      if(ctx.state!=="running") ctx.resume();
      scSrc = ctx.createBufferSource(); scSrc.buffer = b; scSrc.connect(ctx.destination);
      scSrc.onended = () => { scSrc = null; later(500, exitScene); };
      scSrc.start();
      S.L.forEach(([w, p, text], i) => later(S.t[i]*1000, () => {
        if(!A[w].classList.contains("walking")) actPose(w, p);
        else later(400, () => actPose(w, p));
        bubble(w, text);
        if(p==="burnt" || p==="hot") { A[w].classList.remove("shake"); void A[w].offsetWidth; A[w].classList.add("shake"); }
      }));
    });
  }).catch(() => endScene());
}
function exitScene(){
  if(!sceneOn) return;
  bubble(null, ""); ["fa","fn"].forEach(w => { A[w].classList.add("leaving"); walk(w, "off", 1300); });
  later(1350, endScene);
}
function endScene(){
  if(!sceneOn) return; sceneOn = false;
  scTimers.forEach(clearTimeout); scTimers = [];
  if(scSrc){ scSrc.onended = null; try{ scSrc.stop(); }catch(e){} scSrc = null; }
  sc.classList.remove("on"); setTimeout(()=>{ if(!sceneOn) sc.hidden = true; }, 350);
  host.classList.remove("fjhide");
  const d = scDone; scDone = null; d && d();
}
sc.querySelector(".fjsc-skip").onclick = e => { e.stopPropagation(); endScene(); };
/* scenes come between turns on the board, never during a question */
function maybeScene(){
  if(ui.view!=="board" || !game || sceneOn || muted || !ctx) return;
  const u = usedTiles(), all = allTiles();
  if(u - G.lastSceneAt < 3 || G.scenes >= 3) return;
  if(!G.bet && u >= Math.floor(all/2)){ G.bet = true; playScene(3); return; }
  if(!G.sc2 && u >= 8){ G.sc2 = true; if(Math.random()<.6) { playScene(2); return; } }
  if(!G.sc4 && u >= Math.floor(all*.72)){ G.sc4 = true; if(Math.random()<.6) { playScene(4); return; } }
}
/* warm the clip a scene is about to need */
setInterval(() => { if(!ctx || muted || ui.view!=="board" || !game) return; const u = usedTiles(), all = allTiles();
  if(u>=6) load("sc2").catch(()=>{}); if(u>=all/2-3) load("sc3").catch(()=>{}); if(u>=all*.72-3) load("sc4").catch(()=>{}); if(G.bet) load("sc5").catch(()=>{}); }, 4000);
setTimeout(() => { if(ctx && !muted) load("sc1").catch(()=>{}); }, 1500);
document.addEventListener("pointerdown", () => { if(ctx && !muted) { let seen=false; try{ seen = localStorage.getItem("fj-sc1")==="1"; }catch(e){} if(!seen) load("sc1").catch(()=>{}); } }, {once:false, passive:true});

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
