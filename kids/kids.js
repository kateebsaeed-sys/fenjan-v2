/* فنجان الأطفال — النواة: الحالة، الصوت، التنقل، المدينة، المكافآت، قسم الوالدين.
   كل شيء يحفظ على جهاز الطفل فقط (localStorage). لا تسجيل، لا إعلانات، لا تتبع. */
(function () {
"use strict";
const F = window.FK;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------------ الحالة */
const KEY = "fenjan_kids_v1";
const DEF = { v: 1, name: "", guide: "fn", stage: 0, stars: 0, leaves: 0, done: {}, best: {}, stories: {}, time: {},
  limit: 0, sound: true, voice: true, videos: true, wear: "", gallery: [], deeds: {}, quran: {}, visited: {}, created: today() };
let S;
try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = Object.assign({}, DEF); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }

/* ------------------------------------------------------------------ الصوت: نطق + مؤثرات */
let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch (e) { voices = []; } }
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function say(text, lang = "ar") {
  if (!S.voice || !("speechSynthesis" in window) || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[\u{1F000}-\u{1FFFF}☀-➿]/gu, ""));
    const v = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang === "ar" ? "ar" : "en"));
    u.lang = v ? v.lang : (lang === "ar" ? "ar-SA" : "en-US");
    if (v) u.voice = v;
    u.rate = lang === "ar" ? 0.9 : 0.85; u.pitch = 1.15;
    speechSynthesis.speak(u);
  } catch (e) { /* no speech */ }
}
let AC;
function sfx(kind) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const seq = { ok: [[660, .09], [880, .12]], no: [[300, .12], [240, .16]], pop: [[520, .05]], win: [[523, .1], [659, .1], [784, .1], [1047, .22]], tick: [[900, .03]] }[kind] || [[440, .1]];
    let t = AC.currentTime;
    seq.forEach(([f, d]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === "no" ? "triangle" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); t += d * .9;
    });
  } catch (e) { /* no audio */ }
}

/* ------------------------------------------------------------------ صور الشخصيات */
const CH = { fn: { name: "فنجان", img: k => `img/ch/fn-${k}.webp` }, fa: { name: "فنجانة", img: k => `img/ch/fa-${k}.webp` } };
const guideImg = (k = "welcome", who) => CH[who || S.guide].img(k);
/* any <img data-fb="emoji"> falls back to a big emoji when the file is missing */
document.addEventListener("error", e => {
  const t = e.target;
  if (t.tagName === "IMG" && t.dataset.fb != null && !t.dataset.failed) {
    t.dataset.failed = 1;
    const s = document.createElement("span"); s.className = (t.className || "") + " fb"; s.textContent = t.dataset.fb; t.replaceWith(s);
  }
}, true);

/* ------------------------------------------------------------------ التنقل */
const app = $("#app");
let stack = [];
let cleanup = null;
function go(name, arg, push = true) {
  if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
  try { speechSynthesis.cancel(); } catch (e) {}
  if (push && stack.length && stack[stack.length - 1].name === name && JSON.stringify(stack[stack.length - 1].arg) === JSON.stringify(arg)) push = false;
  if (push) stack.push({ name, arg });
  if (overLimit() && !["parents", "rest", "lock"].includes(name)) { name = "rest"; }
  window.scrollTo(0, 0);
  (SCREENS[name] || SCREENS.city)(arg);
}
function back() {
  stack.pop();
  const p = stack.pop();
  if (p) go(p.name, p.arg); else go(S.stage ? "city" : "welcome");
}
function onCleanup(fn) { const prev = cleanup; cleanup = () => { prev && prev(); fn(); }; }

function topbar(title, opts = {}) {
  return `<header class="top">
    ${opts.noBack ? "" : `<button class="ib back" data-a="back" aria-label="رجوع">➜</button>`}
    <h1 class="tt">${esc(title)}</h1>
    <div class="tstars" title="نجومي">⭐ <b>${S.stars}</b></div>
  </header>`;
}

/* ------------------------------------------------------------------ وقت اللعب */
function minutesToday() { return Math.floor((S.time[today()] || 0) / 60); }
function overLimit() { return S.limit > 0 && minutesToday() >= S.limit && !sessionStorage.getItem("fk_unlock"); }
setInterval(() => {
  if (document.hidden || !S.stage) return;
  S.time[today()] = (S.time[today()] || 0) + 15;
  const keys = Object.keys(S.time).sort(); while (keys.length > 60) delete S.time[keys.shift()];
  save();
  const cur = stack[stack.length - 1];
  if (overLimit() && cur && !["parents", "rest", "lock"].includes(cur.name)) go("rest");
}, 15000);

/* ------------------------------------------------------------------ المكافآت */
function treeLevel(l = S.leaves) { return l < 3 ? 0 : l < 8 ? 1 : l < 16 ? 2 : l < 30 ? 3 : 4; }
const TREE_NAMES = ["بذرة صغيرة", "نبتة خضراء", "شجيرة", "شجرة كبيرة", "شجرة مثمرة"];
function sectionOf(actId) { return F.SECTIONS.find(s => s.acts.some(a => a.id === actId)); }
function reward(actId, stars) {
  stars = Math.max(1, Math.min(3, stars | 0));
  const beforeStars = S.stars, beforeTree = treeLevel();
  S.stars += stars; S.leaves += 1;
  S.done[actId] = (S.done[actId] || 0) + 1;
  S.best[actId] = Math.max(S.best[actId] || 0, stars);
  save();
  const unlocked = [...F.WARDROBE, ...F.HOME_ITEMS].filter(([n]) => beforeStars < n && S.stars >= n);
  const sec = sectionOf(actId);
  const badge = sec && F.BADGES.find(b => b[0] === sec.id);
  const secDone = sec && actsFor(sec).every(a => S.done[a.id]);
  return { stars, unlocked, grew: treeLevel() > beforeTree, badge: secDone && !S["badge_" + sec.id] ? (S["badge_" + sec.id] = 1, save(), badge) : null };
}
function actsFor(sec) { return sec.acts.filter(a => !a.st || a.st.includes(S.stage || 1)); }

/* the end-of-activity screen */
function finish(act, stars, msg) {
  const r = reward(act.id, stars);
  sfx("win");
  const lines = [];
  if (r.grew) lines.push(`🌳 شجرة المعرفة كبرت! صارت «${TREE_NAMES[treeLevel()]}»`);
  r.unlocked.forEach(([, e, n]) => lines.push(`${e} فتحت شيئًا جديدًا: ${n}`));
  if (r.badge) lines.push(`${r.badge[1]} حصلت على وسام: ${r.badge[2]}`);
  const praise = pick(["أحسنت!", "رائع!", "ممتاز!", "بطل!", "عمل جميل!", "ما شاء الله عليك!"]);
  const box = document.createElement("div");
  box.className = "modal win";
  box.innerHTML = `<div class="card pop">
      <img class="wimg" src="${guideImg("win")}" data-fb="🏆" alt="">
      <h2>${praise}</h2>
      ${msg ? `<p>${esc(msg)}</p>` : ""}
      <div class="bigstars">${[1, 2, 3].map(i => `<span class="${i <= r.stars ? "on" : ""}" style="animation-delay:${i * .15}s">⭐</span>`).join("")}</div>
      ${lines.map(l => `<p class="unl">${esc(l)}</p>`).join("")}
      <div class="row">
        <button class="btn" data-a="again">🔁 مرة ثانية</button>
        <button class="btn pri" data-a="out">✔️ تم</button>
      </div></div>`;
  confetti(box);
  document.body.appendChild(box);
  say(praise + (msg ? " " + msg : ""));
  box.addEventListener("click", e => {
    const a = e.target.closest("[data-a]"); if (!a) return;
    box.remove();
    if (a.dataset.a === "again") go("act", stack[stack.length - 1].arg, false); else back();
  });
}
function confetti(host) {
  const em = ["⭐", "✨", "🎉", "🌟", "🎈", "💛"];
  for (let i = 0; i < 26; i++) {
    const s = document.createElement("span"); s.className = "cf"; s.textContent = pick(em);
    s.style.left = rnd(100) + "%"; s.style.animationDelay = (Math.random() * .6) + "s"; s.style.fontSize = (16 + rnd(18)) + "px";
    host.appendChild(s);
  }
}
function toast(t, ms = 1800) {
  const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d);
  setTimeout(() => d.classList.add("out"), ms); setTimeout(() => d.remove(), ms + 400);
}

/* ------------------------------------------------------------------ الشاشات */
const SCREENS = {};

SCREENS.welcome = function () {
  let step = 0, who = S.guide || "fn", stage = S.stage || 0, name = S.name || "";
  function draw() {
    app.innerHTML = `<div class="welcome">
      <div class="wlogo"><img src="img/logo-kids.webp" data-fb="☕" alt=""><h1>فنجان الأطفال</h1><p>العب… واكتشف… وتعلّم!</p></div>
      ${step === 0 ? `<div class="hello">
          <img src="${guideImg("welcome", "fn")}" data-fb="👦" alt="فنجان"><img src="${guideImg("welcome", "fa")}" data-fb="👧" alt="فنجانة">
          <div class="bubble">أهلًا بك في مدينة فنجان! أنا فنجان وهذه فنجانة… من يرافقك اليوم؟</div></div>
        <div class="row">
          <button class="btn big ${who === "fn" ? "pri" : ""}" data-who="fn">👦 فنجان</button>
          <button class="btn big ${who === "fa" ? "pri" : ""}" data-who="fa">👧 فنجانة</button></div>
        <button class="btn pri wide" data-a="next">التالي ⬅</button>`
      : step === 1 ? `<h2 class="q">كم عمرك؟</h2>
        <div class="stages">${F.STAGES.map(s => `<button class="stage ${stage === s.id ? "on" : ""}" data-stage="${s.id}">
          <span class="si">${s.icon}</span><b>${s.name}</b><small>${s.age}</small><em>${s.how}</em></button>`).join("")}</div>
        <p class="hint">يستطيع ولي الأمر تغيير المرحلة لاحقًا حسب قدرات الطفل.</p>
        <div class="row"><button class="btn" data-a="prev">رجوع</button><button class="btn pri" data-a="next" ${stage ? "" : "disabled"}>التالي ⬅</button></div>`
      : `<h2 class="q">ما اسمك؟ <small>(اختياري)</small></h2>
        <input class="name" maxlength="16" placeholder="اكتب اسمك هنا" value="${esc(name)}" autocomplete="off">
        <p class="hint">الاسم يبقى على هذا الجهاز فقط ولا يُرسَل لأي مكان.</p>
        <div class="row"><button class="btn" data-a="prev">رجوع</button><button class="btn pri big" data-a="start">🚀 لنبدأ!</button></div>`}
      <p class="foot">مجاني دائمًا • بدون إعلانات • بدون اشتراكات</p></div>`;
    if (step === 0) say("أهلًا بك في مدينة فنجان! من يرافقك اليوم؟ فنجان أم فنجانة؟");
    if (step === 1) say("كم عمرك؟");
  }
  app.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    sfx("pop");
    if (b.dataset.who) { who = b.dataset.who; draw(); }
    else if (b.dataset.stage) { stage = +b.dataset.stage; draw(); }
    else if (b.dataset.a === "next") { step++; draw(); }
    else if (b.dataset.a === "prev") { step--; draw(); }
    else if (b.dataset.a === "start") {
      name = ($(".name") || {}).value || "";
      Object.assign(S, { guide: who, stage, name: name.trim().slice(0, 16) }); save();
      stack = []; go("city");
    }
  };
  draw();
};

SCREENS.city = function () {
  stack = [{ name: "city" }];
  const hi = S.name ? `أهلًا يا ${S.name}!` : "أهلًا يا بطل!";
  const st = F.STAGES.find(s => s.id === S.stage) || F.STAGES[0];
  const wear = S.wear ? `<span class="wear">${S.wear}</span>` : "";
  app.innerHTML = `<div class="city">
    <header class="ctop">
      <button class="me" data-go="closet"><img src="${guideImg("welcome")}" data-fb="🧒" alt="">${wear}</button>
      <div class="hi"><b>${esc(hi)}</b><small>${st.icon} ${st.name}</small></div>
      <button class="chip" data-go="tree">🌳 ${S.leaves}</button>
      <div class="chip gold">⭐ ${S.stars}</div>
      <button class="ib lock" data-go="lock" aria-label="قسم الوالدين">🔒</button>
    </header>
    <div class="sky"><span class="sun">☀️</span><span class="cl c1">☁️</span><span class="cl c2">☁️</span><span class="bird">🕊️</span></div>
    <div class="greet">
      <img src="${guideImg("welcome", "fn")}" data-fb="👦" alt=""><div class="bubble">${esc(hi)} إلى أين نذهب اليوم؟</div><img src="${guideImg("welcome", "fa")}" data-fb="👧" alt="">
    </div>
    <main class="blocks">${F.SECTIONS.map((s, i) => {
      const acts = actsFor(s), n = acts.filter(a => S.done[a.id]).length;
      return `<button class="bld" style="--c:${s.c};--d:${i * 60}ms" data-go="section" data-id="${s.id}">
        <div class="roof"></div>
        <div class="bimg"><img src="img/b/${s.id}.webp" data-fb="${s.i}" alt=""></div>
        <b>${s.n}</b><small>${s.d}</small>
        <div class="prog"><i style="width:${acts.length ? Math.round(n / acts.length * 100) : 0}%"></i></div>
        ${S["badge_" + s.id] ? `<span class="badge">${F.BADGES.find(b => b[0] === s.id)[1]}</span>` : ""}
      </button>`; }).join("")}
    </main>
    <div class="road"><span>🚗</span><span>🚌</span></div>
    <nav class="dock">
      <button data-go="tree"><span>🌳</span>شجرة المعرفة</button>
      <button data-go="closet"><span>👕</span>خزانتي</button>
      <button data-go="house"><span>🏠</span>منزلي</button>
      <button data-go="act" data-sec="deen" data-act="deeds"><span>🌱</span>عمل الخير</button>
    </nav>
  </div>`;
  app.onclick = e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    sfx("pop");
    if (b.dataset.go === "section") go("section", b.dataset.id);
    else if (b.dataset.go === "act") go("act", { sec: b.dataset.sec, act: b.dataset.act });
    else go(b.dataset.go);
  };
};

SCREENS.section = function (id) {
  const s = F.SECTIONS.find(x => x.id === id); if (!s) return go("city");
  const acts = actsFor(s);
  app.innerHTML = `<div class="sec" style="--c:${s.c}">${topbar(s.n)}
    <div class="shead"><img src="${guideImg("talk", s.g)}" data-fb="${s.i}" alt=""><div class="bubble">${esc(s.d)}… اختر نشاطًا!</div></div>
    <main class="acts">${acts.map(a => `<button class="act" data-id="${a.id}">
      <span class="ai">${a.i}</span><b>${esc(a.n)}</b>
      <span class="ast">${S.best[a.id] ? "⭐".repeat(S.best[a.id]) : "<em>جديد</em>"}</span></button>`).join("")}</main></div>`;
  say(s.n);
  app.onclick = e => {
    if (e.target.closest("[data-a=back]")) return back();
    const b = e.target.closest(".act"); if (!b) return;
    sfx("pop"); go("act", { sec: id, act: b.dataset.id });
  };
};

SCREENS.act = function ({ sec, act }) {
  const s = F.SECTIONS.find(x => x.id === sec);
  const a = s && s.acts.find(x => x.id === act); if (!a) return go("city");
  app.innerHTML = `<div class="play" style="--c:${s.c}">${topbar(a.n)}<main class="stage-area"></main></div>`;
  app.onclick = e => { if (e.target.closest("[data-a=back]")) back(); };
  const area = $(".stage-area");
  const eng = window.FKE[a.eng];
  if (!eng) { area.innerHTML = `<p class="empty">قريبًا…</p>`; return; }
  eng(area, a, (stars, msg) => finish(a, stars, msg), s);
};

SCREENS.tree = function () {
  const lvl = treeLevel(), l = S.leaves;
  const leafN = Math.min(l, 60), fruits = lvl >= 4 ? Math.min(Math.floor(l / 5), 24) : 0;
  let leaves = "", seed = 7;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const size = [0, 40, 70, 100, 120][lvl];
  for (let i = 0; i < leafN && lvl > 0; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * size; leaves += `<span class="lf" style="left:calc(50% + ${Math.cos(a) * d}px);top:${150 - size * .2 + Math.sin(a) * d * .75}px;animation-delay:${i * 30}ms">${r() < .12 ? "🌸" : "🍃"}</span>`; }
  for (let i = 0; i < fruits; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * size * .9; leaves += `<span class="fr" style="left:calc(50% + ${Math.cos(a) * d}px);top:${150 - size * .2 + Math.sin(a) * d * .7}px">${pick(["🍎", "🍊", "🍋", "🍐"])}</span>`; }
  app.innerHTML = `<div class="treeScr">${topbar("شجرة المعرفة")}
    <div class="treebox lv${lvl}">
      ${lvl === 0 ? `<div class="seed">🌰</div>` : `<div class="trunk" style="height:${[0, 40, 90, 130, 150][lvl]}px;width:${[0, 8, 16, 24, 30][lvl]}px"></div>${leaves}`}
      <div class="soil"></div>
    </div>
    <h2>${TREE_NAMES[lvl]}</h2>
    <p class="hint">كل نشاط تكمله أو قصة تقرؤها تضيف ورقة جديدة 🍃<br>وشجرتك تبقى محفوظة حتى لو غبت عن اللعب مدة طويلة.</p>
    <div class="stats3"><div><b>${S.leaves}</b>ورقة</div><div><b>${S.stars}</b>نجمة</div><div><b>${Object.keys(S.stories).length}</b>قصة</div></div>
  </div>`;
  say("شجرة المعرفة. " + TREE_NAMES[lvl]);
  app.onclick = e => { if (e.target.closest("[data-a=back]")) back(); };
};

SCREENS.closet = function () {
  app.innerHTML = `<div class="closet">${topbar("خزانة " + CH[S.guide].name)}
    <div class="avatar"><img src="${guideImg("welcome")}" data-fb="🧒" alt="">${S.wear ? `<span class="wear big">${S.wear}</span>` : ""}</div>
    <div class="row"><button class="btn ${S.guide === "fn" ? "pri" : ""}" data-g="fn">👦 فنجان</button><button class="btn ${S.guide === "fa" ? "pri" : ""}" data-g="fa">👧 فنجانة</button></div>
    <h3>الإكسسوارات</h3>
    <div class="items">${F.WARDROBE.map(([n, e, t]) => { const open = S.stars >= n;
      return `<button class="item ${open ? "" : "locked"} ${S.wear === e ? "on" : ""}" data-w="${open ? e : ""}"><span>${open ? e : "🔒"}</span><small>${open ? t : "⭐ " + n}</small></button>`; }).join("")}</div>
    <h3>أوسمة المستكشف</h3>
    <div class="items">${F.BADGES.map(([id, e, t]) => `<div class="item ${S["badge_" + id] ? "" : "locked"}"><span>${S["badge_" + id] ? e : "🔒"}</span><small>${t}</small></div>`).join("")}</div>
    <p class="hint">لا صناديق حظ ولا شراء بالمال: كل شيء هنا تفتحه بالتعلم فقط.</p></div>`;
  app.onclick = e => {
    if (e.target.closest("[data-a=back]")) return back();
    const g = e.target.closest("[data-g]"); if (g) { S.guide = g.dataset.g; save(); return go("closet", null, false); }
    const w = e.target.closest("[data-w]"); if (w && w.dataset.w) { S.wear = S.wear === w.dataset.w ? "" : w.dataset.w; save(); sfx("pop"); go("closet", null, false); }
    else if (w) toast("اجمع المزيد من النجوم لتفتحه ⭐");
  };
};

SCREENS.house = function () {
  app.innerHTML = `<div class="house">${topbar("منزلي")}
    <div class="room">${F.HOME_ITEMS.map(([n, e], i) => S.stars >= n ? `<span class="hi${i}" style="--i:${i}">${e}</span>` : "").join("")}
      <img class="rguide" src="${guideImg("welcome")}" data-fb="🧒" alt=""></div>
    <div class="items">${F.HOME_ITEMS.map(([n, e, t]) => `<div class="item ${S.stars >= n ? "" : "locked"}"><span>${S.stars >= n ? e : "🔒"}</span><small>${S.stars >= n ? t : "⭐ " + n}</small></div>`).join("")}</div>
    <p class="hint">كلما تعلمت أكثر، زيّنت منزلك أكثر!</p></div>`;
  app.onclick = e => { if (e.target.closest("[data-a=back]")) back(); };
};

SCREENS.rest = function () {
  app.innerHTML = `<div class="rest"><img src="${guideImg("talk")}" data-fb="😴" alt="">
    <h2>وقت الراحة! 🌙</h2><p>لعبت اليوم ${minutesToday()} دقيقة. عيناك تحتاجان راحة.</p>
    <div class="card offline"><b>اقتراح بعيدًا عن الشاشة:</b><p>${esc(pick(F.OFFLINE))}</p></div>
    <button class="btn" data-go="lock">🔒 ولي الأمر</button></div>`;
  say("وقت الراحة! نلتقي غدًا إن شاء الله");
  app.onclick = e => { if (e.target.closest("[data-go]")) go("lock"); };
};

/* parent gate: a multiplication a young child can't do */
SCREENS.lock = function () {
  const a = 3 + rnd(7), b = 3 + rnd(7);
  const opts = shuffle([a * b, a * b + a, a * b - b, a * b + 2]);
  app.innerHTML = `<div class="lockScr">${topbar("قسم الوالدين")}
    <p>هذا القسم لولي الأمر. أجب للمتابعة:</p><h2 class="q">${a} × ${b} = ؟</h2>
    <div class="opts">${opts.map(o => `<button class="opt" data-v="${o}">${o}</button>`).join("")}</div></div>`;
  app.onclick = e => {
    if (e.target.closest("[data-a=back]")) return back();
    const o = e.target.closest("[data-v]"); if (!o) return;
    if (+o.dataset.v === a * b) { stack.pop(); go("parents"); } else { sfx("no"); back(); }
  };
};

SCREENS.parents = function () {
  const st = F.STAGES.find(s => s.id === S.stage) || F.STAGES[0];
  const week = Object.entries(S.time).filter(([d]) => (Date.now() - new Date(d)) / 864e5 < 7).reduce((t, [, v]) => t + v, 0);
  const totalActs = Object.values(S.done).reduce((t, v) => t + v, 0);
  const areas = F.SECTIONS.map(s => { const acts = actsFor(s); const n = acts.filter(a => S.done[a.id]).length; return [s, acts.length ? Math.round(n / acts.length * 100) : 0]; });
  app.innerHTML = `<div class="parents">${topbar("رحلة " + (S.name || "طفلي") + " التعليمية")}
    <div class="stats3"><div><b>${minutesToday()} د</b>وقت التعلم اليوم</div><div><b>${Math.round(week / 60)} د</b>هذا الأسبوع</div><div><b>${Object.keys(S.stories).length}</b>قصص قرأها</div><div><b>${totalActs}</b>أنشطة مكتملة</div></div>
    <h3>التقدم في الأقسام</h3>
    <div class="bars">${areas.map(([s, p]) => `<div class="bar"><span>${s.i} ${s.n}</span><div><i style="width:${p}%;background:${s.c}"></i></div><b>${p}%</b></div>`).join("")}</div>
    <p class="hint">هذه المؤشرات تقيس تقدم الطفل داخل الأنشطة فقط، وليست تقييمًا لذكائه أو تشخيصًا لقدراته.</p>
    <h3>الإعدادات</h3>
    <div class="set"><label>الاسم <input id="pName" maxlength="16" value="${esc(S.name)}"></label></div>
    <div class="set"><span>المرحلة</span><div class="seg">${F.STAGES.map(s => `<button class="${S.stage === s.id ? "on" : ""}" data-stage="${s.id}">${s.icon} ${s.name}<small>${s.age}</small></button>`).join("")}</div></div>
    <div class="set"><span>مدة اللعب اليومية</span><div class="seg">${[0, 15, 20, 30, 45, 60].map(m => `<button class="${S.limit === m ? "on" : ""}" data-limit="${m}">${m ? m + " دقيقة" : "بدون حد"}</button>`).join("")}</div></div>
    <div class="set"><span>الأصوات والمؤثرات</span><button class="tog ${S.sound ? "on" : ""}" data-t="sound"></button></div>
    <div class="set"><span>قراءة الأسئلة بصوت (حسب أصوات الجهاز)</span><button class="tog ${S.voice ? "on" : ""}" data-t="voice"></button></div>
    <div class="set"><span>السماح بالفيديوهات والأناشيد</span><button class="tog ${S.videos ? "on" : ""}" data-t="videos"></button></div>
    ${overLimit() || sessionStorage.getItem("fk_unlock") ? `<div class="set"><span>انتهى وقت اليوم</span><button class="btn" data-a="unlock">افتح جلسة إضافية</button></div>` : ""}
    <h3>اقتراحات أنشطة خارج الشاشة</h3>
    <ul class="off">${shuffle(F.OFFLINE).slice(0, 4).map(o => `<li>${esc(o)}</li>`).join("")}</ul>
    <h3>الخصوصية</h3>
    <p class="hint">لا يجمع فنجان الأطفال أي بيانات: لا تسجيل، لا إعلانات، لا تتبع. التقدم محفوظ على هذا الجهاز فقط.<br>
    المحتوى الديني والتعليمي في مرحلة المراجعة من مختصين، ويسعدنا أي ملاحظة عبر واتساب فنجان.</p>
    <div class="row"><button class="btn danger" data-a="reset">🗑️ مسح تقدم الطفل</button><a class="btn" href="../">☕ فنجان العائلة</a></div>
  </div>`;
  app.onclick = e => {
    if (e.target.closest("[data-a=back]")) { S.name = ($("#pName").value || "").trim().slice(0, 16); save(); stack = []; return go("city"); }
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.stage) S.stage = +b.dataset.stage;
    else if (b.dataset.limit != null) S.limit = +b.dataset.limit;
    else if (b.dataset.t) S[b.dataset.t] = !S[b.dataset.t];
    else if (b.dataset.a === "unlock") { sessionStorage.setItem("fk_unlock", "1"); toast("تم فتح جلسة إضافية"); }
    else if (b.dataset.a === "reset") {
      if (!confirmBox()) return;
      return;
    } else return;
    S.name = ($("#pName").value || "").trim().slice(0, 16);
    save(); go("parents", null, false);
  };
  function confirmBox() {
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="card"><h3>مسح كل التقدم؟</h3><p>ستُحذف النجوم والشجرة والرسومات من هذا الجهاز ولا يمكن استرجاعها.</p>
      <div class="row"><button class="btn" data-x="no">إلغاء</button><button class="btn danger" data-x="yes">نعم، امسح</button></div></div>`;
    m.onclick = ev => { const x = ev.target.closest("[data-x]"); if (!x) return; m.remove();
      if (x.dataset.x === "yes") { localStorage.removeItem(KEY); S = Object.assign({}, DEF); stack = []; go("welcome"); } };
    document.body.appendChild(m); return false;
  }
};

/* ------------------------------------------------------------------ تصدير للمحركات */
window.FKC = { $, $$, esc, rnd, pick, shuffle, say, sfx, toast, confetti, guideImg, CH, go, back, onCleanup, today,
  get S() { return S; }, save, reward, stage: () => S.stage || 1 };

window.addEventListener("load", () => {
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  go(S.stage ? "city" : "welcome");
});
})();
