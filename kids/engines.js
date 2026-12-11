/* فنجان الأطفال — محركات الأنشطة. كل محرك: (area, act, done(stars, msg), section) */
(function () {
"use strict";
const F = window.FK, C = window.FKC;
const { esc, rnd, pick, shuffle, say, sfx, toast } = C;
const E = {};
const stage = () => C.stage();
const starsFor = (ok, total) => total ? (ok / total >= .8 ? 3 : ok / total >= .5 ? 2 : 1) : 1;
const speak = t => `<button class="ib spk" data-say="${esc(t)}" aria-label="استمع">🔊</button>`;
document.addEventListener("click", e => { const b = e.target.closest("[data-say]"); if (b) { e.stopPropagation(); say(b.dataset.say, b.dataset.lang || "ar"); } }, true);
const guide = (k, who) => `<img class="gmini" src="${C.guideImg(k, who)}" data-fb="🧒" alt="">`;
const toArabicDigits = n => String(n);

/* ================================================================== أسئلة الاختيار */
const GEN = {
  letterStart() {
    const L = F.BANKS.letters, it = pick(L), n = stage() === 1 ? 3 : 4;
    if (Math.random() < .5) {
      const opts = shuffle([it.l, ...shuffle(L.filter(x => x.l !== it.l)).slice(0, n - 1).map(x => x.l)]);
      return { q: `بأي حرف تبدأ كلمة «${it.w}»؟`, show: it.i, o: opts, a: opts.indexOf(it.l), e: `${it.w} تبدأ بحرف ${it.l}`, big: 1 };
    }
    const others = shuffle(L.filter(x => x.l !== it.l && x.i !== it.i)).slice(0, n - 1);
    const opts = shuffle([it, ...others]);
    return { q: `أين الصورة التي تبدأ بحرف «${it.l}»؟`, o: opts.map(x => x.i), a: opts.indexOf(it), e: `${it.w} تبدأ بحرف ${it.l}` };
  },
  missing() {
    const it = pick(F.BANKS.missing), chars = [...it.w], right = chars[it.m];
    chars[it.m] = "_";
    const pool = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي".split("").filter(c => c !== right);
    const opts = shuffle([right, ...shuffle(pool).slice(0, 3)]);
    return { q: "أكمل الكلمة بالحرف الناقص", show: it.i + " " + chars.join(""), o: opts, a: opts.indexOf(right), e: "الكلمة: " + it.w, big: 1 };
  },
  count() {
    const n = 1 + rnd(stage() === 1 ? 5 : 10), em = pick(["🍎", "⭐", "🐟", "🎈", "🐪", "🌴", "🧁", "🐥"]);
    const opts = shuffle([...new Set([n, Math.max(1, n - 1), n + 1, n + 2])].slice(0, 3));
    if (!opts.includes(n)) opts[0] = n;
    return { q: `كم ${em === "🍎" ? "تفاحة" : "شيئًا"} أمامك؟`, show: em.repeat(n), o: shuffle(opts).map(String), a: -1, ans: String(n), e: `العدد ${n}`, big: 1 };
  },
  addsub() {
    const hard = stage() === 3, max = hard ? 50 : 10;
    let a = 1 + rnd(max), b = 1 + rnd(max), plus = Math.random() < .55, r;
    if (!plus && b > a) [a, b] = [b, a];
    r = plus ? a + b : a - b;
    const opts = shuffle([...new Set([r, r + 1, Math.max(0, r - 1), r + 2, r + 10])].slice(0, 4));
    const em = "🍎";
    return { q: plus ? "كم المجموع؟" : "كم الباقي؟", show: (!hard && a + b <= 12 ? `${em.repeat(a)} ${plus ? "+" : "−"} ${em.repeat(b)}\n` : "") + `${a} ${plus ? "+" : "−"} ${b} = ؟`, o: shuffle(opts).map(String), a: -1, ans: String(r), big: 1 };
  },
  mult() {
    const a = 2 + rnd(9), b = 1 + rnd(10), r = a * b;
    const opts = [...new Set([r, r + a, r - b, a * (b + 1) + 1])];
    return { q: "كم الناتج؟", show: `${a} × ${b} = ؟`, o: shuffle(opts).map(String), a: -1, ans: String(r), big: 1 };
  },
  compare() {
    let a = 1 + rnd(stage() === 1 ? 6 : 20), b = 1 + rnd(stage() === 1 ? 6 : 20); if (a === b) b++;
    const big = Math.random() < .5;
    const em = "🐟";
    const show = stage() === 1 ? [em.repeat(a), em.repeat(b)] : [String(a), String(b)];
    return { q: big ? "أي مجموعة أكثر؟" : "أي مجموعة أقل؟", o: show, a: (big ? a > b : a < b) ? 0 : 1, row: 1 };
  },
  en(act) {
    const bank = act.bank2.split("+").flatMap(k => F.BANKS[k]);
    const it = pick(bank), n = stage() === 1 ? 3 : 4;
    const opts = shuffle([it, ...shuffle(bank.filter(x => x !== it)).slice(0, n - 1)]);
    if (stage() === 3 && Math.random() < .5)
      return { q: "What is this in English?", show: it.i, o: opts.map(x => x.w), a: opts.indexOf(it), lang: "en", sayq: "What is this?", e: `${it.w} = ${it.ar}`, big: 1 };
    return { q: `Where is “${it.w}”?`, o: opts.map(x => x.i), a: opts.indexOf(it), lang: "en", sayq: it.w, e: `${it.w} = ${it.ar}` };
  },
  riddle() {
    const R = [["شيء يمشي بلا أرجل، ويبكي بلا عيون؟", "☁️ السحاب", ["🐍 الثعبان", "🚗 السيارة"]], ["بيت بلا أبواب ولا نوافذ؟", "🥚 البيضة", ["⛺ الخيمة", "📦 الصندوق"]],
      ["له عين واحدة ولا يرى؟", "🪡 الإبرة", ["🐙 الأخطبوط", "🌀 الإعصار"]], ["يكتب ولا يقرأ؟", "✏️ القلم", ["📘 الكتاب", "👦 الطالب"]],
      ["كلما أخذت منه كبر؟", "🕳️ الحفرة", ["🎈 البالون", "🍰 الكعكة"]], ["له أسنان ولا يعض؟", "🪮 المشط", ["🦈 القرش", "🐊 التمساح"]],
      ["يدور حول البيت ولا يدخله؟", "🧱 السور", ["🐈 القط", "🌬️ الهواء"]], ["تراه في الليل ولا تراه في النهار؟", "⭐ النجوم", ["🌳 الشجرة", "🏠 البيت"]],
      ["شيء إذا لمسته صاح؟", "🔔 الجرس", ["🪑 الكرسي", "🧸 الدبدوب"]], ["له رقبة وليس له رأس؟", "🍾 الزجاجة", ["🦒 الزرافة", "👕 القميص"]]];
    const [q, a, w] = pick(R), opts = shuffle([a, ...w]);
    return { q: "لغز: " + q, o: opts, a: opts.indexOf(a) };
  },
  piggy() {
    const vals = stage() === 1 ? [1] : stage() === 2 ? [1, 5] : [1, 5, 10];
    const coins = Array.from({ length: 2 + rnd(stage() === 1 ? 3 : 5) }, () => pick(vals));
    const sum = coins.reduce((t, v) => t + v, 0);
    const opts = shuffle([...new Set([sum, sum + 1, Math.max(1, sum - 1), sum + 5])].slice(0, 4));
    return { q: "كم ريالًا في الحصالة؟", show: coins.map(v => `<span class="coin c${v}">${v}</span>`).join(""), html: 1, o: opts.map(String), a: -1, ans: String(sum), e: "المجموع " + sum + " ريال. الادخار يساعدنا نحقق أحلامنا!" };
  },
};
function bankQuestions(name) {
  const st = stage();
  return (F.BANKS[name] || []).filter(q => (q.s || 1) <= st);
}
function questionsFor(act, count) {
  if (act.gen) return Array.from({ length: count }, () => GEN[act.gen](act));
  let pool = Array.isArray(act.qs) ? act.qs : bankQuestions(act.bank);
  if (Array.isArray(act.qs)) pool = pool.filter(q => (q.s || 1) <= stage());
  return shuffle(pool).slice(0, count);
}
E.quiz = function (area, act, done, opt = {}) {
  const n = opt.count || (stage() === 1 ? 4 : 5);
  const qs = opt.questions || questionsFor(act, n);
  if (!qs.length) { area.innerHTML = `<p class="empty">لا توجد أسئلة لهذه المرحلة بعد.</p>`; return; }
  let i = 0, ok = 0, tried = false;
  function draw() {
    const q = qs[i]; tried = false;
    if (q.a === -1) q.a = q.o.indexOf(q.ans);
    if (stage() === 1 && q.o.length > 3 && !q.keep) { // younger kids: 3 options
      const right = q.o[q.a]; const rest = shuffle(q.o.filter((_, k) => k !== q.a)).slice(0, 2);
      q.o = shuffle([right, ...rest]); q.a = q.o.indexOf(right); q.keep = 1;
    }
    area.innerHTML = `<div class="quiz">
      <div class="qhead">${guide("thinking")}<div class="qbox"><div class="qn">السؤال ${i + 1} من ${qs.length}</div>
        <h2 class="q" ${q.lang === "en" ? 'dir="ltr"' : ""}>${esc(q.q)}</h2></div>${speak(q.sayq || q.q).replace("<button", `<button data-lang="${q.lang || "ar"}"`)}</div>
      ${q.show ? `<div class="show ${q.big ? "big" : ""}">${q.html ? q.show : esc(q.show).replace(/\n/g, "<br>")}</div>` : ""}
      <div class="opts ${q.row ? "row2" : ""} ${q.o.every(o => [...o].length <= 3) ? "emo" : ""}">${q.o.map((o, k) => `<button class="opt" data-k="${k}" ${q.lang === "en" && /^[a-z]/i.test(o) ? 'dir="ltr"' : ""}>${esc(o)}</button>`).join("")}</div>
      <div class="fb"></div>
      <div class="dots">${qs.map((_, k) => `<i class="${k < i ? "d" : k === i ? "c" : ""}"></i>`).join("")}</div></div>`;
    setTimeout(() => say(q.sayq || q.q, q.lang || "ar"), 250);
  }
  area.onclick = e => {
    const b = e.target.closest(".opt"); if (!b || b.disabled) return;
    const q = qs[i], k = +b.dataset.k;
    if (k === q.a) {
      if (!tried) ok++;
      sfx("ok"); b.classList.add("right");
      $$opts().forEach(x => x.disabled = true);
      const fb = area.querySelector(".fb");
      fb.innerHTML = `<b>${pick(["أحسنت! 🎉", "صحيح! ⭐", "رائع! 👏", "ممتاز! 🌟"])}</b>${q.e ? `<span>${esc(q.e)}</span>` : ""}`;
      if (q.e) say(q.e);
      setTimeout(() => { i++; if (i < qs.length) draw(); else done(starsFor(ok, qs.length), `أجبت ${ok} من ${qs.length} من أول محاولة`); }, q.e ? 1900 : 1000);
    } else {
      tried = true; sfx("no"); b.classList.add("wrong"); b.disabled = true;
      area.querySelector(".fb").innerHTML = `<b class="soft">محاولة جميلة، جرّب مرة أخرى!</b>`;
      say("محاولة جميلة، جرّب مرة أخرى");
    }
  };
  const $$opts = () => [...area.querySelectorAll(".opt")];
  draw();
};

/* ================================================================== تتبع الحرف */
E.trace = function (area, act, done) {
  const L = shuffle(F.BANKS.letters).slice(0, stage() === 1 ? 3 : 5);
  let i = 0, ok = 0;
  function draw() {
    const it = L[i];
    area.innerHTML = `<div class="trace"><div class="qhead">${guide("talk")}<h2 class="q">اكتب حرف «${it.l}» فوق الخط المنقط</h2>${speak("اكتب حرف " + it.l + " مثل " + it.w)}</div>
      <div class="tw"><canvas width="600" height="600"></canvas><div class="tword">${it.i} ${it.w}</div></div>
      <div class="row"><button class="btn" data-a="clear">🧽 امسح</button><button class="btn pri" data-a="check">✔️ تم</button></div><div class="fb"></div></div>`;
    const cv = area.querySelector("canvas"), x = cv.getContext("2d");
    const glyph = it.l === "هـ" ? "ه" : it.l;
    const font = "bold 420px 'IBM Plex Sans Arabic', 'Segoe UI', sans-serif";
    function base() {
      x.clearRect(0, 0, 600, 600); x.save(); x.font = font; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillStyle = "#f2e6d0"; x.fillText(glyph, 300, 330);
      x.setLineDash([10, 12]); x.lineWidth = 4; x.strokeStyle = "#c9a76a"; x.strokeText(glyph, 300, 330); x.restore();
    }
    base();
    // mask of the letter, to score coverage
    const mk = document.createElement("canvas"); mk.width = mk.height = 150; const m = mk.getContext("2d");
    m.font = "bold 105px 'IBM Plex Sans Arabic', sans-serif"; m.textAlign = "center"; m.textBaseline = "middle"; m.fillText(glyph, 75, 82.5);
    const strokes = document.createElement("canvas"); strokes.width = strokes.height = 150; const sx = strokes.getContext("2d");
    sx.lineCap = sx.lineJoin = "round"; sx.lineWidth = 11; sx.strokeStyle = "#000";
    let down = false, last = null;
    const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 600, (ev.clientY - r.top) / r.height * 600]; };
    cv.onpointerdown = ev => { down = true; last = pos(ev); cv.setPointerCapture(ev.pointerId); };
    cv.onpointermove = ev => {
      if (!down) return; const p = pos(ev);
      x.strokeStyle = "#e3262e"; x.lineWidth = 34; x.lineCap = x.lineJoin = "round";
      x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke();
      sx.beginPath(); sx.moveTo(last[0] / 4, last[1] / 4); sx.lineTo(p[0] / 4, p[1] / 4); sx.stroke();
      last = p;
    };
    cv.onpointerup = cv.onpointercancel = () => { down = false; };
    area.onclick = e => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "clear") { base(); sx.clearRect(0, 0, 150, 150); return; }
      if (a.dataset.a === "skip") { i++; return i < L.length ? draw() : done(starsFor(ok, L.length)); }
      const md = m.getImageData(0, 0, 150, 150).data, sd = sx.getImageData(0, 0, 150, 150).data;
      let inL = 0, cov = 0, drawn = 0, out = 0;
      for (let k = 3; k < md.length; k += 4) { const isL = md[k] > 100, isS = sd[k] > 100; if (isL) { inL++; if (isS) cov++; } if (isS) { drawn++; if (!isL) out++; } }
      const c = cov / Math.max(1, inL), o = out / Math.max(1, drawn);
      const fb = area.querySelector(".fb");
      if (c > .42 && o < .6) { ok++; sfx("ok"); fb.innerHTML = "<b>أحسنت! خط جميل ✍️</b>"; setTimeout(() => { i++; i < L.length ? draw() : done(starsFor(ok, L.length)); }, 900); }
      else if (drawn < 20) { fb.innerHTML = `<b class="soft">اكتب الحرف بإصبعك فوق الخط المنقط</b>`; }
      else { sfx("no"); fb.innerHTML = `<b class="soft">قريب! حاول تغطي الحرف كله</b> <button class="btn sm" data-a="skip">التالي</button>`; }
    };
  }
  draw();
};

/* ================================================================== رتّب الجملة */
E.sentence = function (area, act, done) {
  const list = shuffle(F.BANKS.sentences).slice(0, 4);
  let i = 0, ok = 0;
  function draw() {
    const words = list[i].split(" "); let picked = [], tried = false;
    const sh = shuffle(words.map((w, k) => ({ w, k })));
    const r = () => {
      area.innerHTML = `<div class="sent"><div class="qhead">${guide("thinking")}<h2 class="q">رتّب الكلمات لتكوّن جملة</h2></div>
        <div class="line">${picked.map(p => `<span class="wd on">${esc(p.w)}</span>`).join("") || "<em>اضغط الكلمات بالترتيب…</em>"}</div>
        <div class="pool">${sh.map((p, k) => `<button class="wd" data-k="${k}" ${picked.includes(p) ? "disabled" : ""}>${esc(p.w)}</button>`).join("")}</div>
        <div class="row"><button class="btn" data-a="undo">↩️ تراجع</button></div><div class="fb"></div></div>`;
    };
    r();
    area.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.a === "undo") { picked.pop(); return r(); }
      if (b.dataset.k == null) return;
      sfx("pop"); picked.push(sh[+b.dataset.k]); r();
      if (picked.length === words.length) {
        if (picked.map(p => p.w).join(" ") === words.join(" ")) {
          if (!tried) ok++; sfx("ok"); say(list[i]);
          area.querySelector(".fb").innerHTML = "<b>جملة صحيحة! 🎉</b>";
          setTimeout(() => { i++; i < list.length ? draw() : done(starsFor(ok, list.length)); }, 1400);
        } else { tried = true; sfx("no"); area.querySelector(".fb").innerHTML = `<b class="soft">الترتيب غير صحيح، جرّب مرة أخرى</b>`; setTimeout(() => { picked = []; r(); }, 1100); }
      }
    };
  }
  draw();
};

/* ================================================================== قارئ القصص */
function storyReader(area, s, done, opts = {}) {
  let p = 0; const hist = [];
  const pages = s.p;
  function page() {
    const pg = pages[p];
    if (pg.choice) {
      area.innerHTML = `<div class="story"><div class="spage choice">${guide("thinking", s.c)}<h2>${esc(pg.choice)}</h2>
        <div class="opts">${pg.a.map(([t, to]) => `<button class="opt wide" data-to="${to}">${esc(t)}</button>`).join("")}</div></div></div>`;
      say(pg.choice); return;
    }
    const [scene, text, next] = pg;
    const img = opts.imgs ? opts.imgs[p] : `img/st/${s.id}-${p + 1}.webp`;
    area.innerHTML = `<div class="story">
      <div class="spage"><div class="scene">${img ? `<img src="${esc(img)}" data-fb="${esc(scene)}" alt="">` : `<span class="fb">${esc(scene)}</span>`}</div>
        <p class="stext" ${opts.dir ? `dir="${opts.dir}"` : ""}>${esc(text)}</p></div>
      <div class="snav"><button class="btn" data-a="prev" ${hist.length ? "" : "disabled"}>➡ السابق</button>
        ${speak(text)}<span class="pn">${p + 1} / ${pages.length}</span>
        <button class="btn pri" data-a="next">${next === undefined && p === pages.length - 1 ? "النهاية 🎉" : "التالي ⬅"}</button></div>
      ${opts.credit ? `<p class="credit">${opts.credit}</p>` : ""}</div>`;
    if (opts.autoSay !== false) setTimeout(() => say(text, opts.lang || "ar"), 300);
  }
  area.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.to) { sfx("pop"); hist.push(p); p = +b.dataset.to; return page(); }
    if (b.dataset.a === "prev" && hist.length) { p = hist.pop(); return page(); }
    if (b.dataset.a === "next") {
      const cur = pages[p];
      if (Array.isArray(cur) && cur[2] !== undefined) { hist.push(p); p = cur[2]; sfx("pop"); return page(); }
      if (p < pages.length - 1) { hist.push(p); p++; sfx("pop"); return page(); }
      C.S.stories[s.id] = (C.S.stories[s.id] || 0) + 1; C.save();
      done(3, "قرأت قصة «" + (s.t || s.n) + "»");
    }
  };
  page();
}
E.story = function (area, act, done) { const s = F.STORIES.find(x => x.id === act.story); storyReader(area, s, done); };

/* ================================================================== رتّب الأحداث */
E.order = function (area, act, done) {
  const sets = shuffle(F.ORDERS[act.set]).slice(0, 3);
  let i = 0, ok = 0;
  function draw() {
    const set = sets[i]; let got = [], tried = false;
    const sh = shuffle(set.items.map((t, k) => ({ t, k })));
    const r = () => {
      area.innerHTML = `<div class="order"><div class="qhead">${guide("thinking")}<h2 class="q">${esc(set.t)}</h2>${speak(set.t + "، اضغط بالترتيب")}</div>
        <ol class="slots">${set.items.map((_, k) => `<li>${got[k] ? esc(got[k].t) : "<em>؟</em>"}</li>`).join("")}</ol>
        <div class="pool">${sh.map((p, k) => `<button class="card-o" data-k="${k}" ${got.includes(p) ? "disabled" : ""}>${esc(p.t)}</button>`).join("")}</div><div class="fb"></div></div>`;
    };
    r();
    area.onclick = e => {
      const b = e.target.closest("[data-k]"); if (!b) return;
      const p = sh[+b.dataset.k];
      if (p.k === got.length) { got.push(p); sfx("ok"); r(); say(p.t.replace(/^\S+\s/, ""));
        if (got.length === set.items.length) { if (!tried) ok++; area.querySelector(".fb").innerHTML = "<b>ترتيب صحيح! 🎉</b>"; setTimeout(() => { i++; i < sets.length ? draw() : done(starsFor(ok, sets.length)); }, 1300); }
      } else { tried = true; sfx("no"); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 500); }
    };
  }
  draw();
};

/* ================================================================== بطاقات التعلم + اختبار */
function cardsView(area, title, cards, onEnd, endLabel = "اختبر نفسك 🎯") {
  let i = 0;
  function draw() {
    const [em, t] = cards[i];
    area.innerHTML = `<div class="learn"><div class="lcard pop"><div class="lem">${em}</div><p>${esc(t)}</p>${speak(t)}</div>
      <div class="dots">${cards.map((_, k) => `<i class="${k < i ? "d" : k === i ? "c" : ""}"></i>`).join("")}</div>
      <div class="snav"><button class="btn" data-a="prev" ${i ? "" : "disabled"}>➡ السابق</button>
      <button class="btn pri" data-a="next">${i === cards.length - 1 ? endLabel : "التالي ⬅"}</button></div></div>`;
    setTimeout(() => say(t), 250);
  }
  area.onclick = e => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    sfx("pop");
    if (b.dataset.a === "prev") { i--; draw(); }
    else if (i < cards.length - 1) { i++; draw(); } else onEnd();
  };
  draw();
}
E.learn = function (area, act, done) {
  const sc = F.SCIENCE[act.sci];
  cardsView(area, sc.name, sc.cards, () => {
    const qs = typeof sc.quiz === "string" ? bankQuestions(sc.quiz) : sc.quiz.filter(q => (q.s || 1) <= stage());
    E.quiz(area, act, done, { questions: shuffle(qs).slice(0, stage() === 1 ? 3 : 4) });
  });
};
E.cards = function (area, act, done) {
  const t = F.OMAN_TOPICS.find(x => x.id === act.topic);
  cardsView(area, t.n, t.cards, () => done(2, "تعرّفت على " + t.n), "أنهيت! ⭐");
};
E.offline = function (area, act, done) {
  const list = shuffle(F.OFFLINE.filter(o => o.startsWith("🧪") || o.startsWith("🌈") || o.startsWith("🌙") || o.startsWith("🧁"))).concat(["🧲 تجربة: أي الأشياء في البيت يجذبها المغناطيس؟", "🧊 تجربة: أين يذوب مكعب الثلج أسرع: في الشمس أم في الظل؟", "🥚 تجربة: هل تطفو البيضة في الماء العادي؟ وفي الماء المالح؟"]);
  area.innerHTML = `<div class="offl">${guide("talk", "fa")}<h2 class="q">تجارب آمنة مع والديك 🧪</h2><p class="hint">نفّذها مع شخص كبير، بعيدًا عن الشاشة!</p>
    <ul class="exp">${list.map((o, k) => `<li><span>${esc(o)}</span><button class="btn sm" data-k="${k}">جرّبناها ✓</button></li>`).join("")}</ul></div>`;
  area.onclick = e => { const b = e.target.closest("[data-k]"); if (b) done(3, "عالم صغير! جربت تجربة حقيقية"); };
};

/* ================================================================== قرآني */
const QCACHE = "fk_quran_";
async function surahText(n) {
  if (window.FK_QURAN && window.FK_QURAN[n]) return window.FK_QURAN[n].map(t => t.replace(/\uFEFF/g, ""));
  try { const c = localStorage.getItem(QCACHE + n); if (c) return JSON.parse(c); } catch (e) {}
  const r = await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`);
  const j = await r.json();
  let ay = j.data.ayahs.map(a => a.text);
  if (n !== 1 && n !== 9) { const w = ay[0].split(" "); if (w[0].includes("بِسْمِ") || w[0].includes("بسم")) ay[0] = w.slice(4).join(" "); }
  try { localStorage.setItem(QCACHE + n, JSON.stringify(ay)); } catch (e) {}
  return ay;
}
function ayahUrl(rec, s, a) {
  const f = String(s).padStart(3, "0") + String(a).padStart(3, "0") + ".mp3";
  const local = window.FK_MEDIA && window.FK_MEDIA.quranLocal && window.FK_MEDIA.quranLocal[rec];
  return local ? `media/quran/${rec}/${f}` : `https://everyayah.com/data/${rec}/${f}`;
}
E.quran = function (area, act, done) {
  let rec = localStorage.getItem("fk_rec") || F.RECITERS[0].id, rep = 1;
  const audio = new Audio(); C.onCleanup(() => { audio.pause(); audio.src = ""; });
  function list() {
    audio.pause();
    area.innerHTML = `<div class="qlist"><div class="qhead">${guide("talk", "fn")}<h2 class="q">قرآني 📖</h2></div>
      <div class="surahs">${F.QURAN.map(s => `<button class="sura" data-n="${s.n}"><b>سورة ${s.name}</b><small>${s.ay} آيات</small>${C.S.quran[s.n] ? "<span>⭐</span>" : ""}</button>`).join("")}</div>
      <p class="hint">يحتاج الاستماع إلى إنترنت، إلا إذا حمّل ولي الأمر التلاوات مسبقًا.</p></div>`;
  }
  async function open(n) {
    const s = F.QURAN.find(x => x.n === n);
    area.innerHTML = `<div class="sura-v"><h2 class="q">سورة ${s.name}</h2><p class="empty">جارٍ التحميل…</p></div>`;
    let ay;
    try { ay = await surahText(n); } catch (e) { area.innerHTML = `<div class="sura-v"><h2 class="q">سورة ${s.name}</h2><p class="empty">تحتاج اتصالًا بالإنترنت لعرض السورة أول مرة.</p><button class="btn" data-a="list">رجوع للسور</button></div>`; return; }
    let cur = -1, times = 0, playing = false;
    area.innerHTML = `<div class="sura-v"><div class="qtools">
        <button class="btn sm" data-a="list">⬅ السور</button>
        <select class="rec">${F.RECITERS.map(r => `<option value="${r.id}" ${r.id === rec ? "selected" : ""}>${r.n}</option>`).join("")}</select>
        <select class="rep"><option value="1">مرة</option><option value="3">كرر 3 مرات</option><option value="5">كرر 5 مرات</option></select></div>
      <h2 class="q">سورة ${s.name}</h2>
      ${n !== 1 && n !== 9 ? `<p class="basm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>` : ""}
      <div class="ayat">${ay.map((t, k) => `<span class="ayah" data-k="${k}">${esc(t)} <i>﴿${(k + 1).toLocaleString("ar-EG")}﴾</i></span>`).join(" ")}</div>
      <div class="meaning"><b>المعنى المبسط:</b> ${esc(s.m)}</div>
      <div class="row"><button class="btn pri big" data-a="play">▶️ استمع</button><button class="btn" data-a="mem">⭐ حفظتها</button></div>
      <p class="hint">اضغط أي آية لتسمعها وحدها.</p></div>`;
    area.querySelector(".rec").onchange = ev => { rec = ev.target.value; localStorage.setItem("fk_rec", rec); };
    area.querySelector(".rep").onchange = ev => { rep = +ev.target.value; };
    const mark = () => area.querySelectorAll(".ayah").forEach((el, k) => el.classList.toggle("on", k === cur));
    function playAyah(k, single) {
      cur = k; mark();
      const src = (k === -1) ? ayahUrl(rec, 1, 1) : ayahUrl(rec, n, k + 1);
      audio.src = src; audio.play().catch(() => toast("تعذّر تشغيل الصوت. تأكد من الاتصال."));
      audio.onended = () => {
        if (k === -1) return playAyah(0);
        times++;
        if (times < rep) return playAyah(k, single);
        times = 0;
        if (!single && k + 1 < ay.length) playAyah(k + 1); else { playing = false; cur = -1; mark(); setBtn(); }
      };
    }
    const setBtn = () => { const b = area.querySelector("[data-a=play]"); if (b) b.textContent = playing ? "⏸️ إيقاف" : "▶️ استمع"; };
    area.onclick = e => {
      const b = e.target.closest("[data-a]"), a = e.target.closest(".ayah");
      if (a) { playing = true; setBtn(); times = 0; return playAyah(+a.dataset.k, true); }
      if (!b) return;
      if (b.dataset.a === "list") { area.onclick = lclick; return list(); }
      if (b.dataset.a === "play") { if (playing) { audio.pause(); playing = false; } else { playing = true; times = 0; playAyah(n === 1 || n === 9 ? 0 : -1); } setBtn(); }
      if (b.dataset.a === "mem") { audio.pause(); C.S.quran[n] = 1; C.save(); done(3, "حفظت سورة " + s.name + "، بارك الله فيك"); }
    };
  }
  const lclick = e => { const b = e.target.closest(".sura"); if (b) open(+b.dataset.n); };
  area.onclick = lclick;
  list();
};

E.salah = function (area, act, done) {
  const cards = [["🕌", "الصلاة عماد الدين، ونصليها خمس مرات في اليوم."], ...F.PRAYERS.map(([e, n, r]) => [e, `صلاة ${n}: ${r} ركعات`.replace("2 ركعات", "ركعتان")]), ["💧", "قبل الصلاة نتوضأ، ونصلي بملابس نظيفة ونستقبل القبلة."]];
  cardsView(area, "صلاتي", cards, () => {
    const qs = shuffle(F.PRAYERS).slice(0, 4).map(([e, n, r]) => ({ q: `كم ركعة في صلاة ${n}؟`, show: e, o: ["2", "3", "4"], a: ["2", "3", "4"].indexOf(String(r)) }));
    E.quiz(area, act, done, { questions: qs });
  });
};
E.prophets = function (area, act, done) {
  area.innerHTML = `<div class="plist"><div class="qhead">${guide("talk", "fn")}<h2 class="q">قصص أنبياء الله</h2></div>
    <div class="surahs">${F.PROPHETS.map(p => `<button class="sura" data-id="${p.id}"><span class="big">${p.i}</span><b>${p.n}</b></button>`).join("")}</div>
    <p class="hint">قصص مبسطة للأطفال، تحتاج مراجعة مختص قبل النشر.</p></div>`;
  area.onclick = e => { const b = e.target.closest("[data-id]"); if (!b) return; const p = F.PROPHETS.find(x => x.id === b.dataset.id); storyReader(area, { id: "pr-" + p.id, t: p.n, c: "fn", p: p.p }, done, { imgs: p.p.map((_, k) => `img/st/pr-${p.id}-${k + 1}.webp`) }); };
};
E.adhkar = function (area, act, done) {
  const seen = new Set();
  area.innerHTML = `<div class="adhkar"><div class="qhead">${guide("talk", "fa")}<h2 class="q">أذكاري اليومية</h2></div>
    <div class="dk">${F.ADHKAR.map((d, k) => `<button class="dcard" data-k="${k}"><span>${d.i}</span><small>${esc(d.t)}</small><b>${esc(d.d)}</b></button>`).join("")}</div>
    <p class="hint">اضغط كل بطاقة لتسمعها.</p></div>`;
  area.onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; const d = F.ADHKAR[+b.dataset.k]; say(d.t + ": " + d.d); b.classList.add("on"); seen.add(b.dataset.k);
    if (seen.size === F.ADHKAR.length) setTimeout(() => done(3, "تعلمت الأذكار اليومية"), 1500); };
};
E.deeds = function (area, act, done) {
  const d = C.today(); let seed = [...d].reduce((t, c) => t * 31 + c.charCodeAt(0), 7);
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const list = F.GOOD_DEEDS.slice().sort(() => r() - .5).slice(0, 3);
  const st = C.S.deeds[d] || [];
  function draw() {
    area.innerHTML = `<div class="deeds"><div class="qhead">${guide("win", "fa")}<h2 class="q">تحديات الخير لليوم 🌱</h2></div>
      <ul class="exp">${list.map((t, k) => `<li class="${st.includes(k) ? "ok" : ""}"><span>${esc(t)}</span><button class="btn sm" data-k="${k}" ${st.includes(k) ? "disabled" : ""}>${st.includes(k) ? "✅ أنجزته" : "أنجزته"}</button></li>`).join("")}</ul>
      <p class="hint">تحديات جديدة كل يوم. اطلب من أمك أو أبيك أن يشهدا معك! 😊</p></div>`;
  }
  area.onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; st.push(+b.dataset.k); C.S.deeds = { [d]: st }; C.save(); sfx("ok"); draw();
    if (st.length === list.length) done(3, "أنجزت كل تحديات الخير اليوم!"); else toast("أحسنت! 🌟"); };
  draw();
};
E.ramadan = function (area, act, done) {
  const cards = [["🌙", "رمضان شهر الصيام، نصوم فيه من الفجر حتى المغرب."], ["🍲", "السحور وجبة قبل الفجر تعطينا الطاقة للصيام."], ["🌴", "نفطر عند أذان المغرب، ومن السنة الإفطار على التمر."],
    ["🕌", "في ليالي رمضان يصلي الناس التراويح في المساجد."], ["🤲", "رمضان شهر القرآن والدعاء ومساعدة المحتاجين."], ["🎁", "زكاة الفطر نعطيها للفقراء قبل صلاة العيد ليفرح الجميع."],
    ["🎉", "في العيد نلبس الجديد ونصلي صلاة العيد ونزور الأهل."], ["💰", "العيدية هدية جميلة من الكبار للأطفال."], ["💬", "نهنئ الناس: «عيدكم مبارك» و«كل عام وأنتم بخير»."]];
  cardsView(area, "رمضان والعيد", cards, () => E.quiz(area, act, done, { questions: [
    { q: "متى نصوم في رمضان؟", o: ["من الفجر حتى المغرب", "طوال اليوم والليل", "في الليل فقط"], a: 0 },
    { q: "على ماذا نفطر عادة؟", show: "🌴", o: ["التمر", "الحلوى الغازية", "الشوكولاتة"], a: 0 },
    { q: "ماذا نقول في العيد؟", o: ["عيدكم مبارك", "تصبح على خير", "مع السلامة"], a: 0 }] }));
};

/* ================================================================== الذاكرة */
E.memory = function (area, act, done, opt = {}) {
  const pairs = stage() === 1 ? 3 : stage() === 2 ? 6 : 8;
  const ems = shuffle(F.MEMORY_SETS[act.set || "animals"]).slice(0, pairs);
  const cards = shuffle([...ems, ...ems].map((e, k) => ({ e, k })));
  let open = [], found = 0, moves = 0, lock = false;
  const players = opt.players || 0; let turn = 0; const score = [0, 0];
  area.innerHTML = `<div class="mem">${players ? `<div class="teams"><span class="t0 on">الفريق الأول: <b>0</b></span><span class="t1">الفريق الثاني: <b>0</b></span></div>` : `<div class="qhead">${guide("thinking")}<h2 class="q">اقلب بطاقتين متشابهتين</h2></div>`}
    <div class="grid g${cards.length}">${cards.map((c, i) => `<button class="mc" data-i="${i}"><span class="f">${c.e}</span><span class="b">☕</span></button>`).join("")}</div>
    <p class="hint">المحاولات: <b class="mv">0</b></p></div>`;
  area.onclick = e => {
    const b = e.target.closest(".mc"); if (!b || lock || b.classList.contains("open")) return;
    b.classList.add("open"); sfx("pop"); open.push(b);
    if (open.length < 2) return;
    moves++; area.querySelector(".mv").textContent = moves;
    const [a, c] = open; lock = true;
    if (cards[a.dataset.i].e === cards[c.dataset.i].e) {
      setTimeout(() => { a.classList.add("got"); c.classList.add("got"); sfx("ok"); open = []; lock = false; found++;
        if (players) { score[turn]++; area.querySelector(".t" + turn + " b").textContent = score[turn]; }
        if (found === pairs) setTimeout(() => players ? done(3, score[0] === score[1] ? "تعادل! كلكم أبطال" : `فاز ${score[0] > score[1] ? "الفريق الأول" : "الفريق الثاني"} بـ ${Math.max(...score)} أزواج`) : done(moves <= pairs * 1.6 ? 3 : moves <= pairs * 2.5 ? 2 : 1, `أنهيت في ${moves} محاولة`), 500);
      }, 400);
    } else setTimeout(() => { a.classList.remove("open"); c.classList.remove("open"); open = []; lock = false;
      if (players) { turn = 1 - turn; area.querySelectorAll(".teams span").forEach((s, k) => s.classList.toggle("on", k === turn)); } }, 850);
  };
};
E.duel = (area, act, done) => E.memory(area, Object.assign({}, act, { set: "oman" }), done, { players: 2 });

/* ================================================================== المتاهة (مولّد) */
E.maze = function (area, act, done) {
  const N = [0, 5, 8, 12][stage()];
  const walls = []; // walls[y][x] = [top,right,bottom,left]
  for (let y = 0; y < N; y++) { walls.push([]); for (let x = 0; x < N; x++) walls[y].push([1, 1, 1, 1]); }
  const seen = new Set(["0,0"]), st = [[0, 0]];
  const D = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]];
  while (st.length) {
    const [x, y] = st[st.length - 1];
    const nb = shuffle(D).filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < N && ny < N && !seen.has(nx + "," + ny); });
    if (!nb.length) { st.pop(); continue; }
    const [dx, dy, w, o] = nb[0]; walls[y][x][w] = 0; walls[y + dy][x + dx][o] = 0; seen.add((x + dx) + "," + (y + dy)); st.push([x + dx, y + dy]);
  }
  let px = 0, py = 0, steps = 0;
  area.innerHTML = `<div class="maze"><div class="qhead">${guide("thinking")}<h2 class="q">ساعد ${C.CH[C.S.guide].name} يصل إلى الدلة ☕</h2></div>
    <canvas width="600" height="600"></canvas>
    <div class="pad"><button data-d="0">⬆️</button><div><button data-d="1">➡️</button><button data-d="3">⬅️</button></div><button data-d="2">⬇️</button></div>
    <p class="hint">استخدم الأسهم أو اسحب بإصبعك على المتاهة.</p></div>`;
  const cv = area.querySelector("canvas"), x = cv.getContext("2d"), cs = 600 / N;
  function draw() {
    x.fillStyle = "#fffaf0"; x.fillRect(0, 0, 600, 600);
    x.strokeStyle = "#5e1019"; x.lineWidth = Math.max(4, 18 - N); x.lineCap = "round";
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const [t, r, b, l] = walls[y][xx], X = xx * cs, Y = y * cs; x.beginPath();
      if (t) { x.moveTo(X, Y); x.lineTo(X + cs, Y); } if (r) { x.moveTo(X + cs, Y); x.lineTo(X + cs, Y + cs); }
      if (b) { x.moveTo(X, Y + cs); x.lineTo(X + cs, Y + cs); } if (l) { x.moveTo(X, Y); x.lineTo(X, Y + cs); } x.stroke();
    }
    x.font = `${cs * .7}px serif`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("☕", (N - .5) * cs, (N - .5) * cs);
    x.fillText(C.S.guide === "fa" ? "👧" : "👦", (px + .5) * cs, (py + .5) * cs + 2);
  }
  function move(d) {
    if (walls[py][px][d]) { sfx("tick"); return; }
    px += D[d][0]; py += D[d][1]; steps++; sfx("pop"); draw();
    if (px === N - 1 && py === N - 1) { cleanupKeys(); done(3, "وصلت إلى الدلة!"); }
  }
  const key = e => { const m = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key]; if (m != null) { e.preventDefault(); move(m); } };
  document.addEventListener("keydown", key); const cleanupKeys = () => document.removeEventListener("keydown", key); C.onCleanup(cleanupKeys);
  area.onclick = e => { const b = e.target.closest("[data-d]"); if (b) move(+b.dataset.d); };
  let sx = 0, sy = 0;
  cv.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => {
    if (!e.buttons && e.pointerType === "mouse") return;
    const dx = e.clientX - sx, dy = e.clientY - sy, th = cv.getBoundingClientRect().width / N * .6;
    if (Math.abs(dx) > th || Math.abs(dy) > th) { move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); sx = e.clientX; sy = e.clientY; }
  });
  cv.style.touchAction = "none";
  draw();
};

/* ================================================================== أكمل النمط */
E.pattern = function (area, act, done) {
  const sets = [["🔴", "🔵"], ["🍎", "🍌", "🍇"], ["⭐", "⭐", "🌙"], ["🐱", "🐶"], ["🟩", "🟨", "🟥"], ["☀️", "🌙"], ["🐪", "🌴", "🌴"]];
  const qs = Array.from({ length: stage() === 1 ? 4 : 5 }, () => {
    if (stage() === 3 && Math.random() < .45) {
      const a = 1 + rnd(10), d = pick([2, 3, 5, 10]), seq = [0, 1, 2, 3].map(k => a + k * d), r = a + 4 * d;
      return { q: "ما الرقم التالي؟", show: seq.join("، ") + "، ؟", o: shuffle([r, r + 1, r - d, r + d]).map(String), a: -1, ans: String(r), big: 1 };
    }
    const unit = pick(sets.filter(s => stage() > 1 || s.length <= 2 || s[0] === s[1]));
    const len = unit.length * (stage() === 1 ? 2 : 3) + rnd(unit.length);
    const seq = Array.from({ length: len }, (_, k) => unit[k % unit.length]), r = unit[len % unit.length];
    const pool = [...new Set([...unit, ...pick(sets)])];
    const opts = shuffle([r, ...shuffle(pool.filter(x => x !== r)).slice(0, 2)]);
    return { q: "ما الذي يأتي بعد ذلك؟", show: seq.join(" ") + " ❓", o: opts, a: opts.indexOf(r) };
  });
  E.quiz(area, act, done, { questions: qs });
};

/* ================================================================== تذكّر الألوان */
E.simon = function (area, act, done) {
  const target = [0, 4, 6, 8][stage()], cols = [["#e3262e", 330], ["#178a48", 440], ["#1f6fb2", 550], ["#e8a913", 660]];
  let seq = [], inp = 0, busy = true;
  area.innerHTML = `<div class="simon"><div class="qhead">${guide("thinking")}<h2 class="q">شاهد الألوان ثم كرّرها بنفس الترتيب</h2></div>
    <div class="spad">${cols.map(([c], k) => `<button class="sp" data-k="${k}" style="--c:${c}"></button>`).join("")}</div>
    <p class="hint">الطول: <b class="ln">0</b> / ${target}</p><button class="btn pri" data-a="go">▶️ ابدأ</button></div>`;
  const pads = [...area.querySelectorAll(".sp")];
  function flash(k, ms = 420) { pads[k].classList.add("lit"); tone(cols[k][1]); setTimeout(() => pads[k].classList.remove("lit"), ms); }
  function tone(f) { if (!C.S.sound) return; try { const a = window.__ac || (window.__ac = new AudioContext()); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.value = .15; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .25); } catch (e) {} }
  function next() {
    seq.push(rnd(4)); inp = 0; busy = true; area.querySelector(".ln").textContent = seq.length - 1;
    seq.forEach((k, i) => setTimeout(() => flash(k), 700 + i * (stage() === 1 ? 800 : 600)));
    setTimeout(() => { busy = false; }, 700 + seq.length * (stage() === 1 ? 800 : 600));
  }
  area.onclick = e => {
    if (e.target.closest("[data-a=go]")) { e.target.remove(); seq = []; return next(); }
    const b = e.target.closest(".sp"); if (!b || busy) return;
    const k = +b.dataset.k; flash(k, 200);
    if (k !== seq[inp]) { busy = true; sfx("no"); const got = seq.length - 1; setTimeout(() => done(starsFor(got, target), `تذكرت ${got} ألوان`), 600); return; }
    inp++;
    if (inp === seq.length) { area.querySelector(".ln").textContent = seq.length; if (seq.length >= target) { busy = true; setTimeout(() => done(3, "ذاكرة قوية!"), 500); } else { busy = true; setTimeout(next, 700); } }
  };
};

/* ================================================================== اكتشف المخفي */
E.find = function (area, act, done) {
  const pool = ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🐦", "🐤", "🦆", "🦉", "🐴", "🦄", "🐝", "🐛", "🦋", "🐌", "🐞", "🐢", "🐍", "🦖", "🐙", "🦀", "🐠", "🐬", "🐳", "🐪", "🦒", "🐘", "🦓"];
  const n = [0, 9, 16, 30][stage()], rounds = 5; let r = 0, t0 = Date.now();
  function draw() {
    const items = shuffle(pool).slice(0, n), target = pick(items);
    area.innerHTML = `<div class="find"><div class="qhead">${guide("thinking")}<h2 class="q">أين ${target}؟</h2><span class="pn">${r + 1} / ${rounds}</span></div>
      <div class="fgrid c${n}">${items.map(e => `<button class="fi" data-e="${e}" style="transform:rotate(${rnd(40) - 20}deg)">${e}</button>`).join("")}</div></div>`;
    area.onclick = e => { const b = e.target.closest(".fi"); if (!b) return;
      if (b.dataset.e === target) { sfx("ok"); b.classList.add("right"); r++; setTimeout(() => r < rounds ? draw() : done((Date.now() - t0) / 1000 < rounds * 6 ? 3 : 2, "عين المستكشف!"), 500); }
      else { sfx("no"); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400); } };
  }
  draw();
};

/* ================================================================== ركّب الصورة (تبديل القطع) */
E.puzzle = function (area, act, done) {
  const n = stage() + 1, imgs = ["fn-win", "fa-win", "fn-welcome", "fa-welcome", "fa-thinking", "fn-thinking"];
  const src = `img/ch/${pick(imgs)}.webp`;
  let order = shuffle([...Array(n * n).keys()]); while (order.every((v, i) => v === i)) order = shuffle(order);
  let sel = null, moves = 0;
  function draw() {
    area.innerHTML = `<div class="puz"><div class="qhead">${guide("thinking")}<h2 class="q">بدّل القطع لتكمل الصورة</h2></div>
      <div class="pz" style="--n:${n}">${order.map((v, i) => `<button class="pc ${sel === i ? "sel" : ""}" data-i="${i}" style="background-image:url(${src});background-position:${(v % n) / (n - 1) * 100}% ${Math.floor(v / n) / (n - 1) * 100}%"></button>`).join("")}</div>
      <div class="pzref"><img src="${src}" alt=""><small>الصورة الكاملة</small></div></div>`;
  }
  area.onclick = e => {
    const b = e.target.closest(".pc"); if (!b) return; const i = +b.dataset.i;
    if (sel === null) { sel = i; sfx("pop"); return draw(); }
    [order[sel], order[i]] = [order[i], order[sel]]; sel = null; moves++; sfx("pop"); draw();
    if (order.every((v, k) => v === k)) setTimeout(() => done(moves <= n * n ? 3 : 2, "ركّبت الصورة!"), 400);
  };
  draw();
};

/* ================================================================== ابحث عن الاختلاف (مولّد) */
E.diff = function (area, act, done) {
  const n = [0, 3, 4, 5][stage()], k = [0, 2, 3, 4][stage()];
  const pool = ["🌴", "🐪", "☀️", "🏰", "⛵", "🐟", "🌸", "🍎", "🎈", "🐢", "🦅", "⭐", "🌙", "☕", "🕌", "🐬"];
  const a = Array.from({ length: n * n }, () => pick(pool)), b = a.slice();
  const idx = shuffle([...a.keys()]).slice(0, k);
  idx.forEach(i => { let e; do e = pick(pool); while (e === a[i]); b[i] = e; });
  const found = new Set();
  area.innerHTML = `<div class="diff"><div class="qhead">${guide("thinking")}<h2 class="q">اكتشف ${k} اختلافات في الصورة الثانية</h2></div>
    <div class="dpair"><div class="dg" style="--n:${n}">${a.map(e => `<span>${e}</span>`).join("")}</div>
    <div class="dg two" style="--n:${n}">${b.map((e, i) => `<button data-i="${i}">${e}</button>`).join("")}</div></div>
    <p class="hint">وجدت: <b class="fc">0</b> / ${k}</p></div>`;
  let miss = 0;
  area.onclick = e => { const t = e.target.closest("[data-i]"); if (!t) return; const i = +t.dataset.i;
    if (idx.includes(i) && !found.has(i)) { found.add(i); t.classList.add("found"); sfx("ok"); area.querySelector(".fc").textContent = found.size; if (found.size === k) setTimeout(() => done(miss < 2 ? 3 : miss < 5 ? 2 : 1, "عين حادة!"), 500); }
    else if (!idx.includes(i)) { miss++; sfx("no"); t.classList.add("shake"); setTimeout(() => t.classList.remove("shake"), 400); } };
};

/* ================================================================== خريطة عُمان */
// simplified outline (lon, lat) — for children, not for navigation
const OM_MAIN = [[56.37, 24.98], [56.62, 24.48], [57.15, 23.95], [57.8, 23.78], [58.6, 23.63], [59.0, 23.15], [59.4, 22.75], [59.82, 22.5], [59.65, 22.15], [59.2, 21.6], [58.85, 21.0], [58.45, 20.45], [57.85, 20.25], [57.8, 19.6], [57.7, 19.0], [57.15, 18.9], [56.6, 18.55], [56.35, 17.95], [55.45, 17.85], [55.1, 17.35], [54.6, 16.98], [54.0, 16.95], [53.6, 16.7], [53.1, 16.65], [52.0, 19.0], [55.0, 20.0], [55.65, 22.0], [55.2, 22.7], [55.6, 23.4], [55.8, 24.05], [56.0, 24.55]];
const OM_MUS = [[56.08, 26.05], [56.25, 26.4], [56.45, 26.3], [56.4, 25.9], [56.2, 25.65], [56.1, 25.8]];
// label offsets so the crowded north stays readable
const LBL = { musandam: [46, 5], buraimi: [-46, 4], nbatinah: [0, -20], dhahirah: [-44, 6], sbatinah: [-8, -20], dakhiliyah: [-22, 28], muscat: [30, -16], nsharqiyah: [4, 30], ssharqiyah: [6, -20] };
function proj([lon, lat]) { return [(lon - 51.6) / (60.2 - 51.6) * 400 + 10, (26.6 - lat) / (26.6 - 16.4) * 480 + 10]; }
E.map = function (area, act, done) {
  const visited = C.S.visited; let mode = "explore", qOrder = [], qi = 0, ok = 0, miss = false;
  const path = pts => "M" + pts.map(p => proj(p).map(v => v.toFixed(1)).join(" ")).join(" L") + " Z";
  function draw(info) {
    area.innerHTML = `<div class="omap"><div class="qhead">${guide("talk", "fn")}<h2 class="q">${mode === "quiz" ? `أين محافظة <b>${qOrder[qi].n}</b>؟` : "اضغط على أي محافظة لتزورها"}</h2></div>
      <div class="mapwrap"><svg viewBox="0 0 420 500" class="msvg"><path d="${path(OM_MAIN)}" class="land"/><path d="${path(OM_MUS)}" class="land"/>
        ${F.OMAN.map(g => { const [x, y] = proj([g.dlon || g.lon, g.dlat || g.lat]); const [lx, ly] = LBL[g.id] || [0, 30]; return `<g class="pin ${visited[g.id] ? "v" : ""}" data-id="${g.id}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><circle r="14"/><text y="5" text-anchor="middle">${g.i}</text>${mode === "explore" ? `<text class="pl" x="${lx}" y="${ly}" text-anchor="middle">${g.n}</text>` : ""}</g>`; }).join("")}
      </svg>${info || ""}</div>
      <p class="hint">زرت ${Object.keys(visited).length} من ${F.OMAN.length} محافظة • خريطة مبسطة للأطفال</p>
      <div class="row"><button class="btn ${mode === "quiz" ? "pri" : ""}" data-a="mode">${mode === "quiz" ? "🗺️ استكشاف" : "🎯 تحدي: أين تقع؟"}</button></div></div>`;
  }
  function info(g) {
    return `<div class="ginfo pop"><button class="x" data-a="close">✖</button><h3>${g.i} ${g.n}</h3><ul>${g.f.map(f => `<li>${esc(f)}</li>`).join("")}</ul>${speak(g.n + ". " + g.f.join(". "))}</div>`;
  }
  area.onclick = e => {
    const a = e.target.closest("[data-a]"), p = e.target.closest(".pin");
    if (a && a.dataset.a === "close") return draw();
    if (a && a.dataset.a === "mode") { mode = mode === "quiz" ? "explore" : "quiz"; qOrder = shuffle(F.OMAN).slice(0, stage() === 1 ? 4 : 6); qi = 0; ok = 0; draw(); if (mode === "quiz") say("أين محافظة " + qOrder[0].n); return; }
    if (!p) return;
    const g = F.OMAN.find(x => x.id === p.dataset.id);
    if (mode === "quiz") {
      if (g === qOrder[qi]) { if (!miss) ok++; miss = false; sfx("ok"); qi++; if (qi >= qOrder.length) return done(starsFor(ok, qOrder.length), "تعرف خريطة عُمان!"); draw(); say("أين محافظة " + qOrder[qi].n); }
      else { miss = true; sfx("no"); toast("هذه " + g.n + "، جرّب مرة أخرى"); }
      return;
    }
    sfx("pop"); visited[g.id] = 1; C.save(); draw(info(g)); say(g.n + ". " + g.f[0]);
    if (Object.keys(visited).length === F.OMAN.length && !C.S.mapDone) { C.S.mapDone = 1; C.save(); setTimeout(() => done(3, "زرت كل محافظات عُمان!"), 2500); }
  };
  draw();
};

/* ================================================================== الرسم */
const PALETTE = ["#1f1b2b", "#e3262e", "#f28c28", "#e8a913", "#178a48", "#1f6fb2", "#6a2c9e", "#d9468f", "#8b5a2b", "#ffffff", "#7fd3f7", "#b6e388"];
function addToGallery(item) { const g = C.S.gallery; g.unshift(Object.assign({ d: C.today() }, item)); while (g.length > 12) g.pop(); C.save(); }
function canvasPad(area, title, opts = {}) {
  area.innerHTML = `<div class="drawp"><div class="qhead">${guide("talk", "fa")}<h2 class="q">${esc(title)}</h2>${opts.extra || ""}</div>
    <div class="tools">${PALETTE.map((c, k) => `<button class="sw ${k ? "" : "on"}" data-c="${c}" style="--c:${c}"></button>`).join("")}
      <span class="sep"></span>${[6, 14, 28].map((w, k) => `<button class="sz ${k === 1 ? "on" : ""}" data-w="${w}"><i style="width:${w / 1.4 + 4}px;height:${w / 1.4 + 4}px"></i></button>`).join("")}
      <button class="tb" data-t="eraser">🧽</button>${opts.stickers === false ? "" : `<button class="tb" data-t="stk">⭐</button>`}<button class="tb" data-t="undo">↩️</button><button class="tb" data-t="clear">🗑️</button></div>
    <div class="stk hidden">${F.STICKERS.map(s => `<button data-s="${s}">${s}</button>`).join("")}</div>
    <canvas class="pad" width="900" height="640"></canvas>
    <div class="row">${opts.buttons || `<button class="btn pri" data-t="save">💾 احفظ في معرضي</button>`}</div></div>`;
  const cv = area.querySelector("canvas.pad"), x = cv.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 640);
  let col = PALETTE[0], w = 14, eraser = false, sticker = null, down = false, last = null; const hist = [];
  const snap = () => { hist.push(x.getImageData(0, 0, 900, 640)); if (hist.length > 15) hist.shift(); };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 900, (e.clientY - r.top) / r.height * 640]; };
  cv.style.touchAction = "none";
  cv.onpointerdown = e => { snap(); const p = pos(e);
    if (sticker) { x.font = "80px serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(sticker, ...p); sfx("pop"); return; }
    down = true; last = p; cv.setPointerCapture(e.pointerId); x.beginPath(); x.fillStyle = eraser ? "#fff" : col; x.arc(p[0], p[1], w / 2, 0, 7); x.fill(); };
  cv.onpointermove = e => { if (!down) return; const p = pos(e); x.strokeStyle = eraser ? "#fff" : col; x.lineWidth = eraser ? w * 2 : w; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { down = false; };
  area.querySelector(".tools").onclick = e => {
    const b = e.target.closest("button"); if (!b) return; sfx("pop");
    if (b.dataset.c) { col = b.dataset.c; eraser = false; sticker = null; area.querySelectorAll(".sw").forEach(s => s.classList.toggle("on", s === b)); }
    if (b.dataset.w) { w = +b.dataset.w; area.querySelectorAll(".sz").forEach(s => s.classList.toggle("on", s === b)); }
    if (b.dataset.t === "eraser") { eraser = !eraser; sticker = null; b.classList.toggle("on", eraser); }
    if (b.dataset.t === "stk") area.querySelector(".stk").classList.toggle("hidden");
    if (b.dataset.t === "undo" && hist.length) x.putImageData(hist.pop(), 0, 0);
    if (b.dataset.t === "clear") { snap(); x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 640); }
  };
  area.querySelector(".stk").onclick = e => { const b = e.target.closest("[data-s]"); if (!b) return; sticker = sticker === b.dataset.s ? null : b.dataset.s; area.querySelectorAll(".stk button").forEach(s => s.classList.toggle("on", s.dataset.s === sticker)); };
  return { cv, x, data: () => cv.toDataURL("image/jpeg", .7) };
}
E.draw = function (area, act, done) {
  const p = canvasPad(area, "ارسم ما تحب! 🎨");
  area.querySelector("[data-t=save]").onclick = () => { addToGallery({ type: "img", data: p.data() }); toast("حُفظت في معرضك 🖼️"); done(3, "رسمة جميلة!"); };
};
E.coloring = function (area, act, done) {
  function list() {
    area.innerHTML = `<div class="clist"><div class="qhead">${guide("talk", "fa")}<h2 class="q">اختر صفحة لتلوينها</h2></div>
      <div class="cpages">${F.COLORING.map(c => `<button class="cpg" data-id="${c.id}"><svg viewBox="0 0 320 300">${c.svg}</svg><b>${c.n}</b></button>`).join("")}</div></div>`;
  }
  function open(id) {
    const c = F.COLORING.find(x => x.id === id); let col = PALETTE[1];
    area.innerHTML = `<div class="color"><div class="tools">${PALETTE.map((p, k) => `<button class="sw ${k === 1 ? "on" : ""}" data-c="${p}" style="--c:${p}"></button>`).join("")}</div>
      <svg viewBox="0 0 320 300" class="csvg">${c.svg}</svg>
      <p class="hint">اختر لونًا ثم اضغط على أي جزء من الرسمة.</p>
      <div class="row"><button class="btn" data-a="list">⬅ الصفحات</button><button class="btn pri" data-a="save">💾 احفظ</button></div></div>`;
    const svg = area.querySelector(".csvg");
    [...svg.children].forEach(el => { el.setAttribute("fill", "#fff"); el.setAttribute("stroke", "#1f1b2b"); el.setAttribute("stroke-width", "3"); });
    area.onclick = e => {
      const s = e.target.closest("[data-c]"); if (s) { col = s.dataset.c; area.querySelectorAll(".sw").forEach(z => z.classList.toggle("on", z === s)); return; }
      const a = e.target.closest("[data-a]");
      if (a && a.dataset.a === "list") { area.onclick = lclick; return list(); }
      if (a && a.dataset.a === "save") { addToGallery({ type: "svg", data: svg.outerHTML }); toast("حُفظت في معرضك 🖼️"); return done(3, "تلوين رائع!"); }
      if (e.target.parentNode === svg) { e.target.setAttribute("fill", col); sfx("pop"); }
    };
  }
  const lclick = e => { const b = e.target.closest(".cpg"); if (b) open(b.dataset.id); };
  area.onclick = lclick; list();
};
E.comic = function (area, act, done) {
  const scenes = ["🏫", "🏰", "🏖️", "🌙", "🏜️", "🌳", "🚀", "🏠"]; const panels = [0, 1, 2].map(k => ({ bg: scenes[k], who: k % 2 ? "fa" : "fn", t: "" }));
  function draw() {
    area.innerHTML = `<div class="comic"><div class="qhead">${guide("talk", "fa")}<h2 class="q">اصنع قصتك المصورة في 3 مربعات</h2></div>
      <div class="panels">${panels.map((p, k) => `<div class="panel"><div class="pbg">${p.bg}</div><img src="${C.guideImg("talk", p.who)}" data-fb="${p.who === "fa" ? "👧" : "👦"}" alt="">
        <textarea data-k="${k}" maxlength="70" placeholder="ماذا يقول؟">${esc(p.t)}</textarea>
        <div class="pctl"><button class="btn sm" data-bg="${k}">🖼️ المكان</button><button class="btn sm" data-who="${k}">🔁 الشخصية</button></div></div>`).join("")}</div>
      <div class="row"><button class="btn pri" data-a="save">💾 احفظ قصتي</button></div></div>`;
  }
  area.oninput = e => { const t = e.target.closest("textarea"); if (t) panels[+t.dataset.k].t = t.value; };
  area.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.bg) { const p = panels[+b.dataset.bg]; p.bg = scenes[(scenes.indexOf(p.bg) + 1) % scenes.length]; draw(); }
    if (b.dataset.who) { const p = panels[+b.dataset.who]; p.who = p.who === "fn" ? "fa" : "fn"; draw(); }
    if (b.dataset.a === "save") { addToGallery({ type: "comic", data: panels }); toast("حُفظت قصتك 📚"); done(3, "مؤلف صغير!"); }
  };
  draw();
};
E.gallery = function (area) {
  const g = C.S.gallery;
  area.innerHTML = `<div class="gal">${g.length ? g.map(it => `<div class="gi">${it.type === "img" ? `<img src="${it.data}" alt="">` : it.type === "svg" ? it.data : `<div class="mini-comic">${it.data.map(p => `<div><span>${p.bg}</span><small>${esc(p.t)}</small></div>`).join("")}</div>`}<small>${it.d}</small></div>`).join("")
    : `<p class="empty">معرضك فارغ… ارسم أو لوّن واحفظ أعمالك هنا! 🎨</p>`}</div>`;
};

/* ================================================================== الحياة اليومية */
E.sort = function (area, act, done) {
  const s = F.SORTS[act.set]; const items = shuffle(s.items).slice(0, stage() === 1 ? 6 : 9);
  let i = 0, ok = 0, tried = false;
  function draw() {
    const [em] = items[i]; tried = false;
    area.innerHTML = `<div class="sortg"><div class="qhead">${guide("thinking")}<h2 class="q">${esc(s.t)}</h2><span class="pn">${i + 1} / ${items.length}</span></div>
      <div class="item-big pop" draggable="false">${em}</div>
      <div class="bins">${s.bins.map(([e, t], k) => `<button class="bin" data-k="${k}"><span>${e}</span><b>${esc(t)}</b></button>`).join("")}</div><div class="fb"></div></div>`;
  }
  area.onclick = e => {
    const b = e.target.closest(".bin"); if (!b) return;
    if (+b.dataset.k === items[i][1]) { if (!tried) ok++; sfx("ok"); b.classList.add("right"); i++; setTimeout(() => i < items.length ? draw() : done(starsFor(ok, items.length)), 450); }
    else { tried = true; sfx("no"); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400); area.querySelector(".fb").innerHTML = `<b class="soft">فكّر مرة أخرى 🤔</b>`; }
  };
  draw();
};
E.piggy = (area, act, done) => E.quiz(area, Object.assign({}, act, { gen: "piggy" }), done);
E.shop = function (area, act, done) {
  const rounds = 3; let r = 0, ok = 0;
  function round() {
    const need = shuffle(F.SHOP).slice(0, stage() === 1 ? 2 : 3); let basket = [];
    const total = need.reduce((t, x) => t + x[2], 0);
    const shelf = shuffle([...need, ...shuffle(F.SHOP.filter(x => !need.includes(x))).slice(0, 4)]);
    function draw() {
      area.innerHTML = `<div class="shop"><div class="qhead">${guide("talk")}<div><h2 class="q">قائمة المشتريات</h2>
        <div class="list">${need.map(n => `<span class="${basket.includes(n) ? "got" : ""}">${n[0]} ${n[1]}</span>`).join("")}</div></div></div>
        <div class="shelf">${shelf.map((it, k) => `<button class="prod ${basket.includes(it) ? "in" : ""}" data-k="${k}"><span>${it[0]}</span><b>${it[1]}</b>${stage() > 1 ? `<small>${it[2]} ر.ع</small>` : ""}</button>`).join("")}</div>
        <div class="basket">🧺 ${basket.map(b => b[0]).join(" ")}</div><div class="fb"></div></div>`;
    }
    function pay() {
      if (stage() === 1) { ok++; sfx("win"); r++; return r < rounds ? round() : done(3, "تسوّقت بنجاح!"); }
      let paid = 0;
      const drawPay = () => {
        area.innerHTML = `<div class="shop"><div class="qhead">${guide("thinking")}<h2 class="q">المجموع ${stage() === 3 ? "؟" : total + " ر.ع"} — ادفع بالعملات</h2></div>
          ${stage() === 3 ? `<p class="hint">احسب المجموع بنفسك: ${need.map(n => `${n[1]} ${n[2]}`).join(" + ")}</p>` : ""}
          <div class="coins">${[1, 5].map(v => `<button class="coin c${v}" data-v="${v}">${v}</button>`).join("")}</div>
          <div class="paid">دفعت: <b>${paid}</b> ر.ع</div>
          <div class="row"><button class="btn" data-a="reset">↩️ من جديد</button><button class="btn pri" data-a="done">✔️ ادفع</button></div><div class="fb"></div></div>`;
      };
      drawPay();
      area.onclick = e => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.v) { paid += +b.dataset.v; sfx("pop"); return drawPay(); }
        if (b.dataset.a === "reset") { paid = 0; return drawPay(); }
        if (b.dataset.a === "done") {
          if (paid === total) { ok++; sfx("ok"); r++; say("أحسنت! دفعت المبلغ الصحيح"); setTimeout(() => r < rounds ? round() : done(starsFor(ok, rounds), "بائع السوق سعيد بك!"), 900); }
          else { sfx("no"); area.querySelector(".fb").innerHTML = `<b class="soft">${paid > total ? "دفعت أكثر من المطلوب" : "المبلغ ناقص"}، جرّب مرة أخرى</b>`; }
        }
      };
    }
    draw(); say("اشترِ " + need.map(n => n[1]).join(" و "));
    area.onclick = e => {
      const b = e.target.closest(".prod"); if (!b) return;
      const it = shelf[+b.dataset.k];
      if (basket.includes(it)) return;
      if (!need.includes(it)) { sfx("no"); toast("هذا ليس في القائمة"); return; }
      basket.push(it); sfx("ok"); draw();
      if (basket.length === need.length) setTimeout(pay, 600);
    };
  }
  round();
};
E.road = function (area, act, done) {
  const rounds = 4; let r = 0, ok = 0, green = false, car = false, timer;
  area.innerHTML = `<div class="roadg"><div class="qhead">${guide("thinking")}<h2 class="q">اعبر فقط عندما يكون الرجل أخضر 🟢 ولا توجد سيارة!</h2></div>
    <div class="street"><div class="light"><span class="r on"></span><span class="g"></span></div><div class="lane"><span class="carx">🚗</span></div><div class="zebra"></div><span class="kid">${C.S.guide === "fa" ? "👧" : "👦"}</span></div>
    <div class="row"><button class="btn pri big" data-a="cross">🚶 اعبر</button></div><p class="hint">العبور: <b class="rc">0</b> / ${rounds}</p><div class="fb"></div></div>`;
  const L = area.querySelector(".light"), carEl = area.querySelector(".carx");
  function cycle() {
    green = !green; L.querySelector(".r").classList.toggle("on", !green); L.querySelector(".g").classList.toggle("on", green);
    if (!green && Math.random() < .8) { car = true; carEl.classList.remove("go"); void carEl.offsetWidth; carEl.classList.add("go"); setTimeout(() => car = false, 1800); }
    timer = setTimeout(cycle, green ? 2200 + rnd(1500) : 1800 + rnd(1800));
  }
  timer = setTimeout(cycle, 1500); C.onCleanup(() => clearTimeout(timer));
  let tried = false;
  area.onclick = e => {
    if (!e.target.closest("[data-a=cross]")) return;
    const fb = area.querySelector(".fb");
    if (green && !car) { if (!tried) ok++; tried = false; r++; sfx("ok"); area.querySelector(".kid").classList.add("walk"); setTimeout(() => area.querySelector(".kid").classList.remove("walk"), 900);
      area.querySelector(".rc").textContent = r; fb.innerHTML = "<b>عبور آمن! 👏</b>"; say("عبور آمن");
      if (r >= rounds) { clearTimeout(timer); setTimeout(() => done(starsFor(ok, rounds), "بطل السلامة المرورية!"), 800); } }
    else { tried = true; sfx("no"); fb.innerHTML = `<b class="soft">انتظر! الإشارة حمراء 🔴</b>`; say("انتظر! الإشارة حمراء"); }
  };
};
E.farm = function (area, act, done) {
  const steps = [["🕳️", "احفر"], ["🌰", "ازرع البذرة"], ["💧", "اسقِ"], ["☀️", "انتظر الشمس"], ["🧺", "اقطف"]];
  const stagesE = ["🟫", "🟫", "🌱", "🌿", "🍅", "🧺"]; const plants = 3; let p = 0, s = 0, mist = 0;
  function draw() {
    area.innerHTML = `<div class="farm"><div class="qhead">${guide("talk", "fa")}<h2 class="q">المزارع الصغير: ازرع ${plants} نبتات طماطم</h2></div>
      <div class="field">${Array.from({ length: plants }, (_, k) => `<span class="${k === p ? "cur" : ""}">${k < p ? "🍅" : k === p ? stagesE[s] : "🟫"}</span>`).join("")}</div>
      <div class="opts">${shuffle(steps.map((x, k) => [x, k])).map(([[e, t], k]) => `<button class="opt" data-k="${k}">${e}<small>${t}</small></button>`).join("")}</div><div class="fb"></div></div>`;
  }
  area.onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return;
    if (+b.dataset.k === s) { sfx("ok"); s++; if (s === steps.length) { p++; s = 0; if (p === plants) return done(mist < 2 ? 3 : mist < 5 ? 2 : 1, "حصدت محصولك!"); } draw(); }
    else { mist++; sfx("no"); area.querySelector(".fb").innerHTML = `<b class="soft">ليس الآن… ما الخطوة التالية؟</b>`; } };
  draw();
};

/* ================================================================== ألعاب العائلة */
function teamsBar(sc) { return `<div class="teams"><span>الفريق الأول: <b>${sc[0]}</b></span><span>الفريق الثاني: <b>${sc[1]}</b></span></div>`; }
function countdown(el, sec, onEnd) {
  let t = sec; el.textContent = t; const iv = setInterval(() => { t--; el.textContent = t; if (t <= 5 && t > 0) sfx("tick"); if (t <= 0) { clearInterval(iv); sfx("no"); onEnd && onEnd(); } }, 1000);
  C.onCleanup(() => clearInterval(iv)); return () => clearInterval(iv);
}
function familyRounds(area, done, rounds, render) {
  const sc = [0, 0]; let r = 0;
  const next = () => { if (r >= rounds) return done(3, sc[0] === sc[1] ? "تعادل! كلكم أبطال 🎉" : `فاز ${sc[0] > sc[1] ? "الفريق الأول" : "الفريق الثاني"}!`); render(r, sc, k => { if (k != null) sc[k]++; r++; next(); }); };
  next();
}
E.charades = function (area, act, done) {
  let cat = null;
  area.innerHTML = `<div class="fam"><h2 class="q">🎭 التمثيل الصامت</h2><p class="hint">واحد يمثّل بدون كلام، والفريق يخمّن خلال 60 ثانية.</p>
    <div class="cats">${Object.keys(F.CHARADES).map(c => `<button class="btn big" data-c="${c}">${c}</button>`).join("")}</div></div>`;
  area.onclick = e => {
    const b = e.target.closest("[data-c]"); if (!b) return; cat = b.dataset.c;
    const words = shuffle(F.CHARADES[cat]);
    familyRounds(area, done, 6, (r, sc, end) => {
      area.innerHTML = `<div class="fam">${teamsBar(sc)}<h3>دور ${r % 2 ? "الفريق الثاني" : "الفريق الأول"} — جولة ${r + 1} / 6</h3>
        <div class="secret"><button class="btn big" data-a="show">👀 اضغط ليرى الممثل الكلمة</button></div>
        <div class="timer">60</div>
        <div class="row"><button class="btn pri" data-a="got">✅ خمّنوها!</button><button class="btn" data-a="skip">⏭️ تخطّي</button></div></div>`;
      let stop = null;
      area.onclick = ev => { const a = ev.target.closest("[data-a]"); if (!a) return;
        if (a.dataset.a === "show") { area.querySelector(".secret").innerHTML = `<div class="word">${esc(words[r % words.length])}</div><small>اضغط مرة أخرى للإخفاء</small>`; area.querySelector(".secret").onclick = () => { area.querySelector(".secret").innerHTML = "🤫"; }; if (!stop) stop = countdown(area.querySelector(".timer"), 60); }
        if (a.dataset.a === "got") { stop && stop(); sfx("ok"); end(r % 2); }
        if (a.dataset.a === "skip") { stop && stop(); end(null); } };
    });
  };
};
E.drawguess = function (area, act, done) {
  const words = shuffle(F.DRAW_WORDS);
  familyRounds(area, done, 4, (r, sc, end) => {
    const pad = canvasPad(area, `جولة ${r + 1} / 4 — ${r % 2 ? "الفريق الثاني" : "الفريق الأول"} يرسم`, {
      stickers: false, extra: `<div class="timer">75</div>`,
      buttons: `<button class="btn" data-g="word">👀 الكلمة للرسام</button><button class="btn pri" data-g="got">✅ خمّنوها</button><button class="btn" data-g="skip">⏭️ لم يعرفوها</button>` });
    area.insertAdjacentHTML("afterbegin", teamsBar(sc));
    const stop = countdown(area.querySelector(".timer"), 75);
    area.querySelector(".row").onclick = e => { const g = e.target.closest("[data-g]"); if (!g) return;
      if (g.dataset.g === "word") { toast("ارسم: " + words[r], 2500); return; }
      stop(); toast("الكلمة كانت: " + words[r], 2000); setTimeout(() => end(g.dataset.g === "got" ? r % 2 : null), 900); };
  });
};
E.reveal = function (area, act, done) {
  const list = shuffle(F.REVEAL);
  familyRounds(area, done, 6, (r, sc, end) => {
    const tiles = shuffle([...Array(16).keys()]); let shown = 0;
    area.innerHTML = `<div class="fam">${teamsBar(sc)}<h3>خمّن الصورة — جولة ${r + 1} / 6</h3>
      <div class="rv"><span class="rvem">${list[r]}</span><div class="cover">${Array.from({ length: 16 }, (_, k) => `<i data-t="${k}"></i>`).join("")}</div></div>
      <div class="row"><button class="btn" data-a="more">🔍 اكشف قطعة</button></div>
      <div class="row"><button class="btn pri" data-a="t0">الفريق الأول عرفها</button><button class="btn pri" data-a="t1">الفريق الثاني عرفها</button><button class="btn" data-a="none">لا أحد</button></div></div>`;
    area.onclick = e => { const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "more" && shown < 16) { area.querySelector(`[data-t="${tiles[shown++]}"]`).classList.add("off"); sfx("pop"); return; }
      area.querySelectorAll(".cover i").forEach(i => i.classList.add("off"));
      setTimeout(() => end(a.dataset.a === "t0" ? 0 : a.dataset.a === "t1" ? 1 : null), 1100); };
  });
};
E.famquiz = function (area, act, done) {
  const banks = ["oman", "sea", "colors", "deen", "odd", "feelings", "traffic"];
  const qs = shuffle(banks.flatMap(b => bankQuestions(b))).slice(0, 8);
  familyRounds(area, done, qs.length, (r, sc, end) => {
    const q = qs[r];
    area.innerHTML = `<div class="fam">${teamsBar(sc)}<h3>سؤال ${r + 1} / ${qs.length} — دور ${r % 2 ? "الفريق الثاني" : "الفريق الأول"}</h3>
      <h2 class="q">${esc(q.q)}</h2>${q.show ? `<div class="show">${esc(q.show)}</div>` : ""}
      <div class="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join("")}</div><div class="fb"></div></div>`;
    say(q.q);
    area.onclick = e => { const b = e.target.closest(".opt"); if (!b) return; const right = +b.dataset.k === q.a;
      area.querySelectorAll(".opt").forEach((x, k) => { x.disabled = true; if (k === q.a) x.classList.add("right"); }); if (!right) b.classList.add("wrong");
      sfx(right ? "ok" : "no"); setTimeout(() => end(right ? r % 2 : null), 1300); };
  });
};
E.letterGame = function (area, act, done) {
  const letters = "أبتجحدرزسشصعفقكلمنهوي".split("");
  familyRounds(area, done, 3, (r, sc, end) => {
    const L = pick(letters);
    area.innerHTML = `<div class="fam">${teamsBar(sc)}<h3>لعبة الحروف — جولة ${r + 1} / 3</h3><div class="bigletter">${L}</div>
      <p>اكتبوا على ورقة كلمات تبدأ بحرف <b>${L}</b>:</p><div class="lcats">${["👤 اسم", "🐾 حيوان", "🌿 نبات", "🪑 جماد", "🌍 بلاد"].map(c => `<span>${c}</span>`).join("")}</div>
      <div class="timer">60</div><div class="row"><button class="btn pri" data-a="t0">الفريق الأول أكثر</button><button class="btn pri" data-a="t1">الفريق الثاني أكثر</button><button class="btn" data-a="none">تعادل</button></div></div>`;
    say("حرف " + L);
    const stop = countdown(area.querySelector(".timer"), 60);
    area.onclick = e => { const a = e.target.closest("[data-a]"); if (!a) return; stop(); end(a.dataset.a === "t0" ? 0 : a.dataset.a === "t1" ? 1 : null); };
  });
};

/* ================================================================== قصص من العالم + الوسائط (من سكربتات التحميل) */
E.worldStories = function (area, act, done) {
  const M = window.FK_MEDIA || {}; const list = (M.stories || []).filter(s => !s.level || +s.level <= stage() + 1);
  if (!list.length) { area.innerHTML = `<div class="empty">${guide("talk", "fa")}<p>لا توجد قصص محمّلة بعد.</p><p class="hint">لولي الأمر: شغّل <code>tools/kidsgen/fetch_open_media.bat</code> لجلب قصص عربية مصورة مرخصة من StoryWeaver.</p></div>`; return; }
  area.innerHTML = `<div class="wlist">${list.map((s, k) => `<button class="wst" data-k="${k}"><img src="${esc(s.cover)}" data-fb="📖" alt=""><b>${esc(s.title)}</b><small>المستوى ${esc(s.level || "")}</small></button>`).join("")}</div>`;
  area.onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; const s = list[+b.dataset.k];
    if (!s.pages || !s.pages.length) { window.open(s.url, "_blank", "noopener"); return; }
    storyReader(area, { id: "w-" + s.id, t: s.title, c: "fa", p: s.pages.map(p => ["📖", p.text || ""]) }, done,
      { imgs: s.pages.map(p => p.img), credit: esc(s.credit || "") }); };
};
E.media = function (area, act, done) {
  const M = window.FK_MEDIA || {}; const list = (M.videos || []).concat(M.songs || []);
  if (!C.S.videos) { area.innerHTML = `<p class="empty">أوقف ولي الأمر الفيديوهات من قسم الوالدين.</p>`; return; }
  if (!list.length) { area.innerHTML = `<div class="empty">${guide("talk", "fn")}<p>لا توجد أناشيد أو فيديوهات بعد.</p></div>`; return; }
  const kindOf = m => m.kind === "video" ? "edu" : (m.kind || (m.type === "audio" ? "song" : "edu"));
  const GROUPS = [["story", "📚 قصص مصورة"], ["song", "🎵 أناشيد"], ["quran", "📖 تلاوات"], ["edu", "🎬 فيديوهات تعليمية"]];
  let cur = localStorage.getItem("fk_mgroup") || "story", shown = 24;
  function draw() {
    const items = list.map((m, k) => [m, k]).filter(([m]) => kindOf(m) === cur);
    area.innerHTML = `<div class="mtabs">${GROUPS.map(([g, t]) => { const n = list.filter(m => kindOf(m) === g).length;
        return n ? `<button class="${g === cur ? "on" : ""}" data-g="${g}">${t} <small>${n}</small></button>` : ""; }).join("")}</div>
      <div class="wlist">${items.slice(0, shown).map(([m, k]) => `<button class="wst" data-k="${k}"><img src="${esc(m.thumb || "")}" data-fb="${m.type === "audio" ? "🎵" : "🎬"}" alt="" loading="lazy"><b>${esc(m.title)}</b><small>${m.dur ? Math.max(1, Math.round(m.dur / 60)) + " د" : ""}${m.channel ? " • " + esc(m.channel) : ""}</small></button>`).join("")}</div>
      ${items.length > shown ? `<div class="row"><button class="btn" data-more="1">عرض المزيد (${items.length - shown})</button></div>` : ""}`;
  }
  function play(m) {
    const body = m.type === "embed"
      ? `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.yt)}?rel=0&modestbranding=1&playsinline=1&autoplay=1&hl=ar" title="${esc(m.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
      : m.type === "audio" ? `<img src="${esc(m.thumb || "")}" data-fb="🎵" alt=""><audio src="${esc(m.file)}" controls autoplay></audio>`
      : `<video src="${esc(m.file)}" poster="${esc(m.thumb || "")}" controls autoplay playsinline></video>`;
    area.innerHTML = `<div class="player">${body}<h3>${esc(m.title)}</h3><p class="credit">${esc(m.credit || "")}</p>
      <div class="row"><button class="btn" data-a="list">⬅ القائمة</button>${m.type === "embed" ? `<button class="btn pri" data-a="done">⭐ شاهدته</button>` : ""}</div></div>`;
    const el = area.querySelector("audio,video"); if (el) { C.onCleanup(() => el.pause()); el.onended = () => done(2, "استمتعت!"); }
  }
  area.onclick = e => {
    const g = e.target.closest("[data-g]"); if (g) { cur = g.dataset.g; shown = 24; localStorage.setItem("fk_mgroup", cur); return draw(); }
    if (e.target.closest("[data-more]")) { shown += 24; return draw(); }
    const a = e.target.closest("[data-a]");
    if (a && a.dataset.a === "list") return draw();
    if (a && a.dataset.a === "done") return done(2, "استمتعت بالمشاهدة!");
    const b = e.target.closest("[data-k]"); if (b) { sfx("pop"); play(list[+b.dataset.k]); }
  };
  if (!list.some(m => kindOf(m) === cur)) cur = kindOf(list[0]);
  draw();
};

window.FKE = E;
})();
