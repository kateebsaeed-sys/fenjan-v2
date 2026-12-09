/* Fenjan V2 home (9 Dec 2026)
   - Visitor landing page («لعبتك الأولى علينا», how to play, the three games, prices, FAQ, WhatsApp).
     Signed-in players (and visitors who already entered once) go straight to the games.
   - Side menu ☰ with the account, pages and settings (sound, hosts, default time, big text, reset history, install).
   - Category tools: «باقي X لعبة» on every category, «أجدد الفئات», search, Oman / Gulf filter, random pick.
   - «قسّملي الفرق», «فيه خطأ في السؤال؟», and an end screen with a summary, a shareable result card and a buy offer.
   Prices come from Supabase (fj_get_prices, supabase/home.sql); the copy below is only shown when the server
   can't be reached. Works with or without fj/pay.js (it uses window.FJPAY when the paywall is on).
   Loaded after packs.js and before tour.js. Game rules untouched. */
{
const CFG = window.FJCFG = Object.assign({
  wa: "",                                   // فنجان WhatsApp number for buying codes and support, like "9689XXXXXXX"
  mail: "fenjan.om@gmail.com",
  site: "https://kateebsaeed-sys.github.io/fenjan-v2/",
  siteLabel: "fenjan · لكل لمة فنجان",
  sbUrl: "https://mjvocaygevxjzwnyedii.supabase.co",
  sbKey: "sb_publishable_cKks6wymjk90-y0BFQ41Og_GYP7q9GC"   // public "publishable" key, safe in the page
}, window.FJCFG || {});

/* newest categories first (shown in «أجدد الفئات»). Add a new category's id at the top when it ships. */
const NEWEST = ["en-animals","en-food","en-jobs","fbk-wc26","fbk-clasico","fbk-ksa","dg-maps","wk-ramadan","wk-heritage","wk-shows","dg-om","dg-passport","en-idioms","fbk-crests"];
const OMAN = ["history","geo","places","heritage","people","omecon","ompolitics","omproverbs","omfood","omsports","omnumbers","dg-om","pics-oman","pics-tribes","wk-heritage"];
const GULF = ["gulfball","fbk-ksa","fbk-kuwait","dg-ksa","dg-kw","dg-kwareas","dg-bh","dg-qa","dg-ae"];
/* the copy of the launch prices (خطة الربح المعتمدة، 9 ديسمبر), only used when the server can't be reached */
const PRICES0 = [
  {id:"p3", name:"باقة الفنجان", games:3, price:0.5, note:"تكفي جمعة الويكند", badge:""},
  {id:"p10", name:"باقة اللمة", games:10, price:1.5, note:"للي يلعبون كل أسبوع", badge:"الأكثر طلباً"},
  {id:"p25", name:"باقة المجلس", games:25, price:3, note:"للمجالس والعائلات الكبيرة", badge:"أوفر"}
];

const LSEEN = "fj-seen", LSSECS = "fj-secs", LSBIG = "fj-big", LSPRICE = "fj-prices", LSNAMES = "fj-players", LSREP = "fj-repq";
const $ = id => document.getElementById(id);
const ls = {get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }};
const sub = () => ui.fjs || "menu";
const go = s => { ui.fjs = s; ui.view = "home"; render(); window.scrollTo({top:0}); };
const PAY = () => window.FJPAY || null;
const me = () => { const p = PAY(); return p ? p.me : null; };
const signedIn = () => { try{ return Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k)); }catch(e){ return false; } };
const qs = new URLSearchParams(location.search);
const sell = () => !!PAY() || qs.has("sell");
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const games = n => n === 1 ? "لعبة" : n === 2 ? "لعبتين" : n <= 10 ? "لعبات" : "لعبة";
const rial = p => (+p).toFixed(3);
const norm = s => String(s || "").replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase().trim();
function device(){
  let d = ls.get("fj_dev");
  if(!d || d.length < 8){ d = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2); ls.set("fj_dev", d); }
  return d;
}
function waLink(text){ return CFG.wa ? `https://wa.me/${CFG.wa}?text=${encodeURIComponent(text)}` : `mailto:${CFG.mail}?subject=${encodeURIComponent("فنجان")}&body=${encodeURIComponent(text)}`; }
const waLabel = () => CFG.wa ? "💬 كلّمنا على واتساب" : "✉️ راسلنا بالإيميل";
/* runs a game action through #app, so the game's own click handlers see it */
function appClick(attrs){ const b = document.createElement("button"); b.hidden = true; Object.assign(b.dataset, attrs); app.appendChild(b); b.click(); b.remove(); }

/* ---------- server (plain REST: visitors don't need the Supabase library) ---------- */
async function rpc(fn, args){
  const r = await fetch(`${CFG.sbUrl}/rest/v1/rpc/${fn}`, {method:"POST", headers:{"apikey":CFG.sbKey, "Content-Type":"application/json"}, body:JSON.stringify(args || {})});
  if(!r.ok) throw new Error("http " + r.status);
  return r.json();
}
let PRICES = null;
try{ const c = JSON.parse(ls.get(LSPRICE) || "null"); if(Array.isArray(c) && c.length) PRICES = c; }catch(e){}
const prices = () => PRICES || PRICES0;
const packs = () => prices().filter(p => p.games > 0).sort((a, b) => a.price - b.price);
const cheapest = () => packs()[0] || PRICES0[0];
CFG.priceLine = () => { const c = cheapest(); return `${c.name}: ${c.games} ${games(c.games)} = ${rial(c.price)} ر.ع`; };   // used by fj/pay.js
function loadPrices(){
  rpc("fj_get_prices").then(l => {
    if(!Array.isArray(l) || !l.length) return;
    const was = JSON.stringify(PRICES); PRICES = l.map(p => Object.assign({}, p, {price:+p.price, games:+p.games}));
    ls.set(LSPRICE, JSON.stringify(PRICES));
    if(was !== JSON.stringify(PRICES) && (ui.view === "end" || (ui.view === "home" && !isTyping()))) render();
  }).catch(() => {});
}

/* ---------- «باقي X لعبة»: packs of this category not played yet (on this account / device) ---------- */
let USED = null;
function left(id){
  const P = window.FJPACKS; if(!P) return null;
  let ps; try{ ps = P.packsOf(id); }catch(e){ return null; }
  if(!ps || !ps.length) return null;
  const u = USED || (USED = usedSet());
  return ps.filter(p => !P.played(p, u)).length;
}
const leftLabel = n => n ? `باقي ${n} ${games(n)}` : "انلعبت كلها ↺";
function badges(h){
  return h.replace(/(data-act="pick" data-id="([^"]+)"[^>]*>[\s\S]*?<span class="ct">)([^<]*)(<\/span>)/g, (m, a, id, txt, b) => {
    if(/^فيها/.test(txt)) return m;
    const n = left(id); if(n == null) return m;
    return a + `<i class="fhleft ${n ? "" : "done"}">${leftLabel(n)}</i>` + b;
  });
}

/* ---------- one category card (same look as the group screens) ---------- */
function card(c, extra){
  const q = questionsOf(c.id).length, on = ui.pickCats.includes(c.id), full = ui.pickCats.length >= 6;
  const n = left(c.id);
  const ct = q < 6 ? `فيها ${q} من 6` : n == null ? `${q} سؤال` : `<i class="fhleft ${n ? "" : "done"}">${leftLabel(n)}</i>`;
  return `<button class="fjcard ${on ? "on" : ""} ${extra || ""}" data-act="pick" data-id="${esc(c.id)}" ${(q < 6 || (full && !on)) ? "disabled" : ""}>${catVisual(c, "")}<span class="nm">${esc(c.name)}</span><span class="ct">${ct}</span></button>`;
}
const playable = () => allCats().filter(c => !c.priv && questionsOf(c.id).length >= 6);
function filtered(){
  const q = norm(ui.fhq), r = ui.fhreg || "all";
  const G = window.FJ_GROUPS || [];
  let l = playable();
  if(r === "oman") l = l.filter(c => OMAN.includes(c.id));
  else if(r === "gulf") l = l.filter(c => GULF.includes(c.id));
  else if(r === "new") l = NEWEST.map(id => l.find(c => c.id === id)).filter(Boolean);
  if(q){
    const words = q.split(/\s+/).filter(Boolean);
    l = l.filter(c => { const g = G.find(x => x.k !== "private" && x.f(c)), hay = norm(c.name + " " + (g ? g.h : "")); return words.every(w => hay.includes(w)); });
  }
  return l;
}
function results(){
  const l = filtered();
  if(!l.length) return `<p class="fhempty">ما لقينا فئة بهالاسم 🤔 جرّبوا كلمة ثانية</p>`;
  return `<p class="fhcount">${AR(l.length)} ${l.length > 10 ? "فئة" : l.length > 2 ? "فئات" : "فئة"}</p><div class="fjcats">${l.map(c => card(c)).join("")}</div>`;
}
function tools(){
  const r = ui.fhreg || "all";
  const chip = (k, t) => `<button data-fh="reg:${k}" aria-pressed="${r === k}">${t}</button>`;
  return `<div class="fhtools">
    <label class="fhsearch"><span aria-hidden="true">🔍</span><input id="fhq" type="search" autocomplete="off" placeholder="دوّروا على فئة…" value="${esc(ui.fhq || "")}" aria-label="بحث عن فئة">${ui.fhq ? `<button data-fh="clearq" aria-label="مسح البحث">✕</button>` : ""}</label>
    <div class="fhchips">${chip("all", "الكل")}${chip("oman", "🇴🇲 عُمان")}${chip("gulf", "🌴 الخليج")}${chip("new", "✨ الجديد")}<button class="fhrand" data-fh="rand">🎲 فئات عشوائية</button></div>
  </div>`;
}
function newest(){
  const l = NEWEST.map(id => playable().find(c => c.id === id)).filter(Boolean).slice(0, 10);
  if(!l.length) return "";
  return `<div class="fhnew"><div class="fhnewh"><b>✨ أجدد الفئات</b><button data-fh="reg:new">شوفوها كلها ◀</button></div><div class="fhnewrow">${l.map(c => card(c, "fhnewc")).join("")}</div></div>`;
}
/* random six: categories with games left first, inside the chosen filter */
function randomSix(){
  const base = (ui.fhreg && ui.fhreg !== "all") || ui.fhq ? filtered() : playable();
  const pool = base.length >= 6 ? base : playable();
  const fresh = shuffle(pool.filter(c => left(c.id) !== 0)), rest = shuffle(pool.filter(c => left(c.id) === 0));
  return fresh.concat(rest).slice(0, 6).map(c => c.id);
}

/* ---------- landing page (new visitors) ---------- */
function counts(){
  const P = window.FJPACKN || {}, l = allCats().filter(c => !c.priv);
  const q = l.reduce((s, c) => s + Math.max(questionsOf(c.id).length, (P[c.id] || 0) * 6), 0);
  return {cats: l.length, qs: Math.floor(q / 500) * 500};
}
const FAQ = [
  ["هل أقدر أجرّب فنجان مجاناً؟", "إيه. أول لعبة فئات علينا لكل حساب: ٦ فئات و٣٦ سؤال، بدون أي دفع."],
  ["ليش أسجّل دخول؟", "الدخول بضغطة وحدة بحساب Google، بدون كلمة سر ولا رسائل تحقق. نحفظ فيه رصيدكم والأسئلة اللي لعبتوها، عشان ما تتكرر عليكم حتى لو غيّرتوا الجهاز."],
  ["كيف أشتري لعبات؟", "اختاروا الباقة وكلمونا، ويوصلكم كود تفعيل. اكتبوه في «حسابي» وينضاف الرصيد على طول."],
  ["هل الرصيد ينتهي؟", "لا. اللعبات اللي في رصيدكم ما تنتهي، العبوها وقت ما تبون."],
  ["كم تنحسب البطولة؟", "البطولة كاملة بكل مبارياتها تنحسب لعبتين من الرصيد، من ٣ إلى ٨ فرق."],
  ["هل تتكرر الأسئلة؟", "كل فئة مقسومة لباقات أسئلة، والرقم «باقي كذا لعبة» على الفئة يقول لكم كم مرة تقدرون تلعبونها قبل ما تتكرر."],
  ["نقدر نلعب على التلفزيون؟", "إيه. افتحوا فنجان في متصفح التلفزيون أو اعكسوا شاشة الجوال. وفي لعبة الخدعة كل واحد يلعب من جواله."],
  ["انقطع النت وسط اللعبة؟", "اللعبة تنحفظ في جهازكم، وتكمّلونها من زر «كمّل اللعبة» بدون ما ينخصم الرصيد مرة ثانية."],
  ["الكود ما اشتغل؟", "تأكدوا إنه مكتوب مثل FJ-XXXX-XXXX، وكل كود ينستخدم مرة وحدة بس. لو ما اشتغل كلمونا ونحلّها."],
  ["انخصم رصيدي بسبب خلل؟", "كلمونا وارسلوا الإيميل اللي دخلتوا فيه، ونرجّع اللعبة لرصيدكم."]
];
function priceCards(){
  return `<div class="fhprices">${prices().map(p => {
    const per = p.games ? p.price / p.games : 0;
    return `<div class="fhprice ${p.badge ? "hot" : ""}">${p.badge ? `<span class="fhbadge">${esc(p.badge)}</span>` : ""}
      <h4>${esc(p.name)}</h4><div class="fhpg">${p.games ? `<b>${AR(p.games)}</b> ${games(p.games)}` : `<b>∞</b> لعب مفتوح`}</div>
      <div class="fhpp"><b>${rial(p.price)}</b> ر.ع</div>${p.games ? `<small>اللعبة بـ${rial(per)} ر.ع</small>` : ""}${p.note ? `<p>${esc(p.note)}</p>` : ""}
      <button class="gbtn" data-fh="buy" data-p="${esc(p.id)}">اشترِ</button></div>`; }).join("")}</div>`;
}
function landing(){
  const n = counts(), c = cheapest(), off = document.body.classList.contains("fj-off");
  const fen = p => off ? "" : `<img src="fj/${p}.webp" alt="" loading="lazy">`;
  return `<div class="view fhland">
  <header class="fhhero">
    <img class="fhlogo" src="fj/logo.webp" alt="فنجان · لعبة الجمعات العُمانية">
    <div class="fjtag">لكل لمة فنجان</div>
    <p class="fhlead">ثلاث ألعاب جماعية للجمعات بهوية عُمانية: <b>الفئات</b> و<b>الحروف</b> و<b>الخدعة</b>.<br>بدون تحميل، على الجوال أو التلفزيون.</p>
    <button class="gbtn fhcta" data-fh="try">🎁 لعبتكم الأولى علينا، جرّبوها</button>
    <div class="fhhook">☕ ${AR(c.games)} ${games(c.games)} بـ${rial(c.price)} ر.ع، أرخص من كوب قهوة</div>
    <div class="fhlinks"><a href="#fh-how">كيف تلعبون؟</a><a href="#fh-price">الأسعار</a><a href="#fh-faq">الأسئلة الشائعة</a>${PAY() ? `<button data-fh="login">عندي حساب، أدخل</button>` : ""}</div>
  </header>

  <section id="fh-how" class="fhsec"><div class="fjtitle"><h2>كيف تلعبون فنجان؟</h2></div>
    <ol class="fhsteps">
      <li>${fen("welcome")}<b>١. اجمعوا ربعكم</b><span>فريقين أو أكثر، وإذا تبون نقسمكم إحنا بالقرعة.</span></li>
      <li>${fen("thinking")}<b>٢. اختاروا اللعبة</b><span>الفئات أو الحروف أو الخدعة، واختاروا الفئات اللي تحبونها.</span></li>
      <li>${fen("win")}<b>٣. ابدأوا التحدي</b><span>فنجان وفنجانة يقدّمون ويحمّسون، والفايز ياخذ الكأس.</span></li>
    </ol></section>

  <section class="fhsec"><div class="fjtitle"><h2>ثلاث ألعاب في مكان واحد</h2></div>
    <div class="fhgames">
      <div class="fjmode cat"><img class="fjmodelogo" src="fj/logo-cats-s.webp" alt="لعبة الفئات"><ul><li>٦ فئات، ٣٦ سؤال بثلاث مستويات</li><li>وسائل مساعدة وبطولة لين ٨ فرق</li><li>عُمان، كرة، إسلاميات، ولا كلمة، وأكثر</li></ul><button class="gbtn" data-fh="try">جرّبوها مجاناً</button></div>
      <div class="fjmode let"><img class="fjmodelogo" src="fj/logo-letters-s.webp" alt="لعبة الحروف"><ul><li>لوحة حروف، وكل حرف سؤال</li><li>اربطوا طريقكم قبل الفريق الثاني</li><li>سرعة وذكاء وتحدي</li></ul><button class="gbtn" data-fh="letters">العبوها</button></div>
      <div class="fjmode trk"><img class="fjmodelogo" src="fj/logo-trick-s.webp" alt="لعبة الخدعة"><ul><li>كل واحد يلعب من جواله</li><li>اكتب جواب مزيّف يقنع الباقين</li><li>اللي يخدع أكثر يفوز</li></ul><a class="gbtn" href="trick.html">العبوها</a></div>
    </div></section>

  <section class="fhsec"><div class="fhwhy">
    <div><b>🇴🇲</b><span>هوية عُمانية من الأساس، مب فئات مضافة</span></div>
    <div><b>${AR(n.cats)}</b><span>فئة جاهزة للعب</span></div>
    <div><b>${n.qs.toLocaleString("ar-EG")}</b><span>سؤال وأكثر، والجديد يوصل باستمرار</span></div>
    <div><b>⚡</b><span>دخول بضغطة Google، بدون كلمة سر</span></div>
  </div></section>

  <section id="fh-price" class="fhsec"><div class="fjtitle"><h2>الأسعار</h2><p>أول لعبة مجانية لكل حساب، والرصيد ما ينتهي</p></div>
    ${priceCards()}
    <p class="fhfine">البطولة كاملة = لعبتين من الرصيد · الأسعار بالريال العُماني</p></section>

  <section id="fh-faq" class="fhsec"><div class="fjtitle"><h2>الأسئلة الشائعة</h2></div>
    <div class="fhfaq">${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section>

  <section class="fhsec fhend">
    <h3>جاهزين للجمعة الجاية؟</h3>
    <button class="gbtn fhcta" data-fh="try">🎁 لعبتكم الأولى علينا، جرّبوها</button>
    <a class="fhwa" href="${waLink("السلام عليكم، عندي سؤال عن فنجان")}" target="_blank" rel="noopener">${waLabel()}</a>
  </section>
  </div>`;
}

/* ---------- signed-in bar on the games menu ---------- */
function meBar(){
  const m = me(); if(!m) return "";
  const name = esc((m.email || "").split("@")[0]);
  const bal = m.free ? `🎁 لعبتكم المجانية جاهزة` : `🎟️ رصيدكم <b>${AR(m.credits)}</b> ${games(m.credits)}`;
  return `<div class="fhme"><span>أهلاً ${name} 👋</span><span>${bal}</span><button data-fh="buy">＋ اشحن</button></div>`;
}

/* ---------- home screens ---------- */
const _vHome = vHome;
vHome = function(){
  USED = null;
  const s = sub();
  if(s === "landing") return landing();
  let h = _vHome.apply(this, arguments);
  if(s === "menu"){
    h = h.replace(/(<div class="fjtag">[\s\S]*?<\/div>)/, `$1${meBar()}`).replace('data-fj="quick"', 'data-fh="quick"');
  }
  if(s === "sections"){
    const a = h.indexOf('<div class="fjsec">'), b = h.indexOf('<div class="fjtray">');
    const filt = !!(ui.fhq || (ui.fhreg && ui.fhreg !== "all"));
    if(a > -1 && b > a){
      const inner = filt ? `<div id="fhres">${results()}</div>` : `<div id="fhres" hidden></div>` + h.slice(a, b);
      h = h.slice(0, a) + (filt ? "" : newest()) + tools() + inner + h.slice(b);
    }
  }
  if(s === "teams"){
    h = h.replace('<div class="fjtitle" style="margin:18px auto 0">', `<div class="fhsplitrow"><button class="rbtn" data-fh="split">🎲 قسّملي الفرق</button></div>$&`);
  }
  return badges(h);
};

/* ---------- question screens: «فيه خطأ في السؤال؟» ---------- */
const REPBTN = `<div class="fhrepw"><button data-fh="report">🚩 فيه خطأ في السؤال؟</button></div>`;
const _vQ = vQuestion;
vQuestion = function(){ const h = _vQ.apply(this, arguments); return h.replace(/<\/div>\s*$/, REPBTN + "</div>"); };
const _vLQ = vLQ;
vLQ = function(){ const h = _vLQ.apply(this, arguments); return h.replace(/<\/div>\s*$/, REPBTN + "</div>"); };

/* ---------- end screen: summary, share card, buy offer ---------- */
function summary(){
  if(!game) return null;
  const tiles = game.cats.flatMap(c => (game.board[c] || []).map(t => Object.assign({c}, t))).filter(t => t.used);
  const per = [0, 1].map(i => {
    const mine = tiles.filter(t => t.by === i), byCat = {};
    mine.forEach(t => byCat[t.c] = (byCat[t.c] || 0) + (t.pts || 0));
    const best = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a])[0];
    return {n: mine.length, best: best ? (catById(best) || {}).name : ""};
  });
  return {played: tiles.length, none: tiles.filter(t => t.by == null).length, per};
}
function offer(){
  if(!sell()) return "";
  const m = me(), c = cheapest();
  const bal = m && !m.free ? `<small>رصيدكم الحين: ${AR(m.credits)} ${games(m.credits)}</small>` : "";
  return `<div class="fhoffer"><div><b>عجبتكم؟ ☕</b><span>${esc(c.name)}: ${AR(c.games)} ${games(c.games)} بـ${rial(c.price)} ر.ع، والرصيد ما ينتهي</span>${bal}</div>
    <button class="gbtn" data-fh="buy">اشتروا رصيد</button></div>`;
}
const _vEnd = vEnd;
vEnd = function(){
  let h = _vEnd.apply(this, arguments);
  if(!game || game.tour) return h;
  const s = summary(), [a, b] = game.teams;
  const sm = s ? `<div class="fhsum">
      <div><b>${AR(s.played)}</b><small>سؤال انلعب</small></div>
      <div><b>${AR(s.per[0].n)}</b><small>جواب صح لـ${esc(a.name)}</small></div>
      <div><b>${AR(s.per[1].n)}</b><small>جواب صح لـ${esc(b.name)}</small></div>
      <div><b>${AR(s.none)}</b><small>ولا أحد عرفها</small></div>
    </div>${s.per.some(p => p.best) ? `<p class="fhbest">${[0, 1].filter(i => s.per[i].best).map(i => `أقوى فئة لـ${esc(game.teams[i].name)}: <b>${esc(s.per[i].best)}</b>`).join(" · ")}</p>` : ""}` : "";
  h = h.replace('<div class="fjrow"><button class="rbtn" data-fj="menu">', `${sm}<div class="fhshare"><button class="gbtn" data-fh="share">📸 شاركوا النتيجة</button></div>${offer()}$&`);
  return h;
};

/* the result card: a 1080×1350 picture for WhatsApp / Snap / Instagram */
const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function rr(x, X, y, w, h, r){ X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }
function fit(X, t, max, size, font, wt){ let s = size; do{ X.font = `${wt || ""} ${s}px ${font}`; s -= 2; }while(X.measureText(t).width > max && s > 20); return t; }
async function cardBlob(){
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const X = cv.getContext("2d"), D = '"Lalezar","IBM Plex Sans Arabic",sans-serif', B = '"IBM Plex Sans Arabic",sans-serif';
  try{ await Promise.all([document.fonts.load(`80px Lalezar`), document.fonts.load(`700 30px "IBM Plex Sans Arabic"`)]); }catch(e){}
  const off = document.body.classList.contains("fj-off");
  const [bg, logo, fen] = await Promise.all([img("fj/bg-p.webp"), img("fj/logo.webp"), off ? null : img("fj/win.webp")]);
  if(bg){ const r = Math.max(W / bg.width, H / bg.height); X.drawImage(bg, (W - bg.width * r) / 2, (H - bg.height * r) / 2, bg.width * r, bg.height * r); }
  const g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(74,12,21,.55)"); g.addColorStop(.35, "rgba(74,12,21,.82)"); g.addColorStop(1, "rgba(40,6,10,.96)");
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  X.strokeStyle = "#e5b655"; X.lineWidth = 14; rr(22, X, 22, W - 44, H - 44, 46); X.stroke();
  if(logo){ const w = 430, h = logo.height * w / logo.width; X.drawImage(logo, (W - w) / 2, 46, w, h); }
  const [a, b] = game.teams, tie = a.score === b.score, win = a.score > b.score ? a : b;
  X.direction = "rtl"; X.textAlign = "center"; X.textBaseline = "middle";
  X.fillStyle = "#ffe7b0"; X.font = `700 40px ${B}`; X.fillText(tie ? "النتيجة" : "🏆 الفريق الفائز", W / 2, 470);
  X.fillStyle = "#ffd877"; X.shadowColor = "rgba(0,0,0,.45)"; X.shadowOffsetY = 5;
  fit(X, tie ? "تعادل!" : win.name, W - 160, 110, D); X.fillText(tie ? "تعادل!" : win.name, W / 2, 560); X.shadowColor = "transparent";
  [[a, 1, "#9b1d30"], [b, 0, "#16934f"]].forEach(([t, right, col]) => {
    const w = 430, x = right ? W - 90 - w : 90, y = 650;
    X.fillStyle = col; rr(x, X, y, w, 230, 34); X.fill(); X.strokeStyle = "#e5b655"; X.lineWidth = 6; X.stroke();
    X.fillStyle = "#fff4dc"; fit(X, t.name, w - 40, 44, D); X.fillText(t.name, x + w / 2, y + 62);
    X.fillStyle = "#ffd877"; X.font = `110px ${D}`; X.fillText(AR(t.score), x + w / 2, y + 160);
  });
  const names = game.cats.map(c => (catById(c) || {}).name).filter(Boolean).slice(0, 6);
  X.font = `700 30px ${B}`; let y = 925;
  X.fillStyle = "#ffe7b0"; X.fillText("الفئات اللي لعبناها", W / 2, y); y += 62;
  const rows = [names.slice(0, 3), names.slice(3, 6)];
  rows.forEach(r => {
    if(!r.length) return;
    const ws = r.map(t => Math.min(300, X.measureText(t).width + 44)), total = ws.reduce((s, v) => s + v, 0) + (r.length - 1) * 16;
    let x = W / 2 + total / 2;
    r.forEach((t, i) => { const w = ws[i]; X.fillStyle = "rgba(255,244,220,.12)"; rr(x - w, X, y - 28, w, 56, 28); X.fill(); X.strokeStyle = "rgba(229,182,85,.8)"; X.lineWidth = 2; X.stroke();
      X.fillStyle = "#fff4dc"; fit(X, t, w - 30, 28, B, 700); X.fillText(t, x - w / 2, y + 1); x -= w + 16; });
    y += 72;
  });
  if(fen){ const h = 230, w = fen.width * h / fen.height; X.drawImage(fen, 60, H - h - 40, w, h); }
  X.fillStyle = "#ffd877"; X.font = `56px ${D}`; X.fillText("لكل لمة فنجان", W / 2 + 90, H - 130);
  X.fillStyle = "#ffe7b0"; X.font = `600 28px ${B}`; X.direction = "ltr"; X.fillText(CFG.site.replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2 + 90, H - 76);
  return new Promise(ok => cv.toBlob(ok, "image/png"));
}
function resultText(){
  const [a, b] = game.teams, tie = a.score === b.score, w = a.score > b.score ? a : b;
  return `☕ نتيجة لعبة فنجان\n${a.name}: ${a.score}\n${b.name}: ${b.score}\n${tie ? "تعادل!" : "🏆 الفايز: " + w.name}\n\nلكل لمة فنجان: ${CFG.site}`;
}
let shareFile = null;
async function share(){
  modal(`<h3>بطاقة النتيجة</h3><div class="fhspin"></div><p>نجهّز الصورة…</p>`);
  let blob = null; try{ blob = await cardBlob(); }catch(e){ console.warn(e); }
  if(!blob){ modal(`<h3>ما قدرنا نرسم الصورة 😕</h3><a class="gbtn" href="https://wa.me/?text=${encodeURIComponent(resultText())}" target="_blank" rel="noopener">أرسلوا النتيجة كتابة بالواتساب</a>`); return; }
  shareFile = new File([blob], "fenjan-result.png", {type:"image/png"});
  const url = URL.createObjectURL(blob), can = navigator.canShare && navigator.canShare({files:[shareFile]});
  modal(`<h3>بطاقة النتيجة 📸</h3><img class="fhcardimg" src="${url}" alt="بطاقة نتيجة اللعبة">
    <div class="fhbtns">${can ? `<button class="gbtn" data-fh="sharefile">شاركوها</button>` : ""}<a class="${can ? "rbtn" : "gbtn"}" href="${url}" download="fenjan-result.png">⬇️ حمّلوا الصورة</a>
    <a class="rbtn" href="https://wa.me/?text=${encodeURIComponent(resultText())}" target="_blank" rel="noopener">💬 النتيجة كتابة</a></div>`);
}

/* ---------- modal + side menu ---------- */
function modal(inner){
  let m = $("fhmodal");
  if(!m){ m = document.createElement("div"); m.id = "fhmodal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); document.body.appendChild(m);
    m.addEventListener("click", e => { if(e.target === m || e.target.closest("[data-fh=close]")) closeModal(); }); }
  m.innerHTML = `<div class="fhcard"><button class="fhx" data-fh="close" aria-label="إغلاق">✕</button>${inner}</div>`;
  m.hidden = false;
}
const closeModal = () => { const m = $("fhmodal"); if(m) m.hidden = true; };
function buy(){
  const p = PAY();
  if(p){ closeModal(); closeMenu(); return p.account(); }
  modal(`<h3>اشحنوا رصيدكم 🎟️</h3><p>اختاروا الباقة وكلمونا، ويوصلكم كود تفعيل ينضاف لرصيدكم على طول.</p>${priceCards().replace(/data-fh="buy" data-p="([^"]+)"/g, 'data-fh="order" data-p="$1"')}
    <p class="fhfine">أول لعبة مجانية لكل حساب · البطولة كاملة = لعبتين</p>`);
}
function order(id){
  const p = prices().find(x => x.id === id) || cheapest();
  window.open(waLink(`السلام عليكم، أبغى أشتري ${p.name}${p.games ? ` (${p.games} ${games(p.games)})` : ""} بـ${rial(p.price)} ر.ع`), "_blank", "noopener");
}

/* «قسّملي الفرق» */
function splitUI(res){
  const names = ls.get(LSNAMES) || "";
  const tA = (($("teamA") || {}).value || ui.teamA || "الفريق الأول").trim(), tB = (($("teamB") || {}).value || nameB(ui.teamB, false)).trim();
  modal(`<h3>🎲 قسّملي الفرق</h3><p>اكتبوا أسماء اللاعبين (كل اسم في سطر)، أو عددهم بس.</p>
    <textarea id="fhnames" rows="6" placeholder="سعيد&#10;أحمد&#10;مريم&#10;… أو اكتبوا رقم مثل 8">${esc(names)}</textarea>
    <div class="fhbtns"><button class="gbtn" data-fh="dosplit">قسّم ${res ? "من جديد 🔄" : "الحين"}</button></div>
    ${res ? `<div class="fhteams2"><div class="a"><b>${esc(tA)}</b>${res[0].map(n => `<span>${esc(n)}</span>`).join("")}</div><div class="b"><b>${esc(tB)}</b>${res[1].map(n => `<span>${esc(n)}</span>`).join("")}</div></div>
      <div class="fhbtns"><a class="rbtn" href="https://wa.me/?text=${encodeURIComponent(`☕ فرق فنجان\n${tA}: ${res[0].join("، ")}\n${tB}: ${res[1].join("، ")}`)}" target="_blank" rel="noopener">💬 أرسلوها للقروب</a><button class="rbtn" data-fh="close">تمام ✓</button></div>` : ""}`);
}
function doSplit(){
  const raw = ($("fhnames") || {}).value || ""; ls.set(LSNAMES, raw);
  let l = raw.split(/[\n،,]+/).map(s => s.trim()).filter(Boolean);
  if(l.length === 1 && /^\d+$/.test(l[0])){ const n = Math.min(40, +l[0]); l = [...Array(n)].map((_, i) => `لاعب ${AR(i + 1)}`); }
  if(l.length < 2){ const t = $("fhnames"); if(t){ t.focus(); t.placeholder = "اكتبوا اسمين على الأقل"; } return; }
  const s = shuffle(l), half = Math.ceil(s.length / 2), first = Math.random() < .5;
  const A = s.slice(0, half), Bt = s.slice(half);
  splitUI(first ? [A, Bt] : [Bt, A]);
}

/* «فيه خطأ في السؤال؟» */
const REASONS = ["الجواب غلط", "السؤال غير واضح أو فيه خطأ إملائي", "الصورة أو المقطع ما يشتغل", "السؤال مكرر", "شي ثاني"];
function repQ(){
  if(ui.view === "question" && game && game.cur){ const q = curQ() || {}; return {qid: q.id || game.board[game.cur.cat][game.cur.idx].qid, cat: game.cur.cat, q: q.q || "", a: q.a || ""}; }
  if(ui.view === "lq" && lg && lg.cur){ const q = qById(lg.cur.qid) || {}; return {qid: lg.cur.qid || "", cat: "letters", q: q.q || "", a: q.a || ""}; }
  return null;
}
let repCur = null;
function reportUI(){
  repCur = repQ(); if(!repCur) return;
  modal(`<h3>🚩 فيه خطأ في السؤال؟</h3><p>شكراً إنكم تنبهونا. وش المشكلة؟</p>
    <div class="fhreasons">${REASONS.map((r, i) => `<label><input type="radio" name="fhr" value="${esc(r)}" ${i ? "" : "checked"}><span>${r}</span></label>`).join("")}</div>
    <textarea id="fhnote" rows="3" maxlength="500" placeholder="تفاصيل زيادة (اختياري): مثلاً الجواب الصحيح"></textarea>
    <div class="fhbtns"><button class="gbtn" data-fh="sendrep">أرسل البلاغ</button><button class="rbtn" data-fh="close">إلغاء</button></div><p class="fhmsg" id="fhrepmsg" role="status"></p>`);
}
function queue(){ try{ return JSON.parse(ls.get(LSREP) || "[]") || []; }catch(e){ return []; } }
async function sendRep(r){ const res = await rpc("fj_report", r); if(!res || !res.ok) throw new Error((res && res.reason) || "fail"); }
async function sendReport(){
  const sel = document.querySelector('input[name="fhr"]:checked'), note = ($("fhnote") || {}).value || "", msg = $("fhrepmsg");
  if(!repCur || !sel) return;
  const r = {p_qid: repCur.qid, p_cat: repCur.cat, p_reason: sel.value, p_note: note.trim(), p_q: repCur.q, p_a: repCur.a, p_device: device()};
  if(msg) msg.textContent = "لحظة…";
  try{ await sendRep(r); modal(`<h3>وصل بلاغكم ✅</h3><p>بنراجع السؤال ونصلّحه. شكراً لكم!</p><div class="fhbtns"><button class="gbtn" data-fh="close">رجوع للسؤال</button></div>`); }
  catch(e){
    const q = queue(); q.push(r); ls.set(LSREP, JSON.stringify(q.slice(-30)));
    modal(`<h3>انحفظ بلاغكم 📝</h3><p>ما قدرنا نرسله الحين، وبنرسله تلقائياً أول ما يرجع الاتصال.</p>
      <div class="fhbtns"><button class="gbtn" data-fh="close">رجوع للسؤال</button><a class="rbtn" href="${waLink(`بلاغ عن سؤال في فنجان (${r.p_qid}): ${r.p_reason}. ${r.p_note}`)}" target="_blank" rel="noopener">${waLabel()}</a></div>`);
  }
}
async function flushReports(){
  const q = queue(); if(!q.length) return;
  const keep = [];
  for(const r of q){ try{ await sendRep(r); }catch(e){ keep.push(r); } }
  ls.set(LSREP, JSON.stringify(keep));
}

/* ---------- side menu ☰ ---------- */
let installEv = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEv = e; });
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const btn = document.createElement("button"); btn.id = "fhmenu"; btn.type = "button"; btn.setAttribute("aria-label", "القائمة والإعدادات"); btn.innerHTML = "<span></span><span></span><span></span>";
document.body.appendChild(btn);
const dr = document.createElement("aside"); dr.id = "fhdrawer"; dr.hidden = true; dr.setAttribute("aria-label", "القائمة");
document.body.appendChild(dr);
let menuOpen = false, confirmReset = false;
function drawerHTML(){
  const p = PAY(), m = me(), muted = ls.get("fj-mute") === "1", off = ls.get("fj-off") === "1", big = ls.get(LSBIG) === "1";
  const acct = !p ? "" : m ? `<div class="fhacct"><b>${esc((m.email || "").split("@")[0])}</b><span>${m.free ? "🎁 عندكم لعبة مجانية" : `🎟️ رصيدكم ${AR(m.credits)} ${games(m.credits)}`}</span><div><button class="gbtn" data-fh="buy">اشحن رصيد</button><button class="rbtn" data-fh="account">حسابي</button></div></div>`
    : signedIn() ? `<div class="fhacct"><span>لحظة…</span></div>` : `<div class="fhacct"><span>ادخلوا عشان تحفظون رصيدكم</span><div><button class="gbtn" data-fh="login">دخول بحساب Google</button></div></div>`;
  const tog = (k, on, t, d) => `<button class="fhtog" data-fh="${k}" role="switch" aria-checked="${on}"><span><b>${t}</b>${d ? `<small>${d}</small>` : ""}</span><i></i></button>`;
  return `<div class="fhdhead"><img src="fj/logo-s.webp" alt="فنجان"><button class="fhx" data-fh="closemenu" aria-label="إغلاق القائمة">✕</button></div>
    ${acct}
    <nav class="fhnav">
      <button data-fj="menu">🏠 الألعاب</button>
      <button data-fj="sections">🗂️ لعبة الفئات</button>
      <button data-fh="letters">🔤 لعبة الحروف</button>
      <a href="trick.html">🎭 لعبة الخدعة</a>
      <button data-fj="tour">🏆 بطولة فنجان</button>
      <button data-fj="priv">🔒 برايفت</button>
    </nav>
    <h4>عن فنجان</h4>
    <nav class="fhnav">
      <button data-fh="landing">☕ تعرّف على فنجان</button>
      <button data-fh="how">📖 كيف تلعبون</button>
      <button data-fh="prices">💰 الأسعار</button>
      <button data-fh="faq">❓ الأسئلة الشائعة</button>
      <a href="${waLink("السلام عليكم، عندي سؤال عن فنجان")}" target="_blank" rel="noopener">${waLabel()}</a>
    </nav>
    <h4>الإعدادات</h4>
    <div class="fhset">
      ${tog("mute", !muted, "صوت فنجان وفنجانة", "التعليقات الصوتية أثناء اللعب")}
      ${tog("hosts", !off, "فنجان وفنجانة على الشاشة", "إخفاؤهم يخفي الصوت والمشاهد بعد")}
      ${tog("big", big, "خط أكبر", "أوضح على الجوال والتلفزيون البعيد")}
      <div class="fhsecs"><b>⏳ مدة السؤال</b><div>${[30, 45, 60, 90, 120].map(x => `<button data-fh="secs:${x}" aria-pressed="${x == ui.seconds}">${AR(x)}</button>`).join("")}</div></div>
      ${standalone() ? "" : `<button class="fhrow" data-fh="install">📲 ثبّتوا فنجان على الشاشة الرئيسية</button>`}
      <button class="fhrow ${confirmReset ? "warn" : ""}" data-fh="reset">${confirmReset ? "متأكدين؟ اضغطوا مرة ثانية للمسح" : "↺ امسحوا سجل الأسئلة على هذا الجهاز"}</button>
    </div>
    <p class="fhver">لكل لمة فنجان ☕</p>`;
}
function openMenu(){ menuOpen = true; confirmReset = false; dr.innerHTML = drawerHTML(); dr.hidden = false; void dr.offsetWidth; document.body.classList.add("fhmenu-on"); btn.setAttribute("aria-expanded", "true"); const p = PAY(); if(p && signedIn() && !me() && p.refresh) p.refresh(); }
function closeMenu(){ if(!menuOpen) return; menuOpen = false; document.body.classList.remove("fhmenu-on"); btn.setAttribute("aria-expanded", "false"); setTimeout(() => { if(!menuOpen) dr.hidden = true; }, 260); }
function paintMenu(){ if(menuOpen) dr.innerHTML = drawerHTML(); }
btn.addEventListener("click", e => { e.stopPropagation(); menuOpen ? closeMenu() : openMenu(); });
document.addEventListener("keydown", e => { if(e.key === "Escape"){ closeMenu(); closeModal(); } });
document.addEventListener("fj:me", () => { paintMenu(); if(ui.view === "home" && sub() === "menu") render(); });

/* ---------- clicks ---------- */
document.addEventListener("click", e => {
  const inDrawer = !!e.target.closest("#fhdrawer");
  if(menuOpen && !inDrawer && !e.target.closest("#fhmenu")) closeMenu();
  if(inDrawer && e.target.closest("[data-fj], a[href]")) setTimeout(closeMenu, 0);
  const f = e.target.closest("[data-fh]");
  if(!f) return;
  e.preventDefault(); e.stopPropagation();
  const v = f.dataset.fh;
  if(v === "try"){ ls.set(LSEEN, "1"); go("sections"); }
  else if(v === "letters"){ ls.set(LSEEN, "1"); closeMenu(); appClick({act:"lettersmenu"}); }
  else if(v === "login"){ closeMenu(); const p = PAY(); if(p) p.login(); }
  else if(v === "account"){ closeMenu(); const p = PAY(); if(p) p.account(); }
  else if(v === "buy") buy();
  else if(v === "order") order(f.dataset.p);
  else if(v === "landing" || v === "how" || v === "prices" || v === "faq"){
    closeMenu();
    if(v === "prices" && sub() !== "landing"){ buy(); return; }
    go("landing");
    if(v !== "landing") setTimeout(() => { const t = $(v === "how" ? "fh-how" : v === "faq" ? "fh-faq" : "fh-price"); if(t) t.scrollIntoView({behavior:"smooth"}); }, 60);
  }
  else if(v === "closemenu") closeMenu();
  else if(v === "close") closeModal();
  else if(v === "quick"){ ui.pickCats = randomSix(); go("teams"); }
  else if(v === "rand"){ ui.pickCats = randomSix(); render(); }
  else if(v.startsWith("reg:")){ const k = v.slice(4); ui.fhreg = k === ui.fhreg && k !== "all" ? "all" : k; render(); }
  else if(v === "clearq"){ ui.fhq = ""; render(); const i = $("fhq"); if(i) i.focus(); }
  else if(v === "split") splitUI(null);
  else if(v === "dosplit") doSplit();
  else if(v === "report") reportUI();
  else if(v === "sendrep") sendReport();
  else if(v === "share") share();
  else if(v === "sharefile"){ if(shareFile) navigator.share({files:[shareFile], text:"لكل لمة فنجان ☕ " + CFG.site}).catch(() => {}); }
  else if(v === "mute"){ const b = $("fjmute"); if(b) b.click(); paintMenu(); }
  else if(v === "hosts"){ appClick({fj:"fjoff"}); paintMenu(); }
  else if(v === "big"){ const on = ls.get(LSBIG) !== "1"; ls.set(LSBIG, on ? "1" : "0"); document.documentElement.classList.toggle("fh-big", on); paintMenu(); }
  else if(v.startsWith("secs:")){ ui.seconds = +v.slice(5); ls.set(LSSECS, String(ui.seconds)); paintMenu(); if(ui.view === "home") render(); }
  else if(v === "install"){
    if(installEv){ installEv.prompt(); installEv.userChoice.finally(() => { installEv = null; paintMenu(); }); }
    else modal(`<h3>📲 فنجان على شاشتكم</h3><p>${isIOS ? "من Safari: اضغطوا زر المشاركة ⬆️ وبعدها «إضافة إلى الشاشة الرئيسية»." : "من قائمة المتصفح ⋮ اختاروا «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»."}</p><div class="fhbtns"><button class="gbtn" data-fh="close">تمام</button></div>`);
  }
  else if(v === "reset"){
    if(!confirmReset){ confirmReset = true; paintMenu(); return; }
    confirmReset = false;
    try{ forgetUsed(allCats().flatMap(c => questionsOf(c.id))); }catch(err){}
    paintMenu(); if(ui.view === "home") render();
    const r = dr.querySelector('[data-fh="reset"]'); if(r) r.textContent = "✓ انمسح السجل";
  }
}, true);
/* the search box filters as you type without redrawing the page (the keyboard stays open) */
document.addEventListener("input", e => {
  if(e.target.id !== "fhq") return;
  ui.fhq = e.target.value; USED = null;
  const r = $("fhres"), grid = document.querySelector(".fjsec"), nw = document.querySelector(".fhnew");
  const on = !!(ui.fhq || (ui.fhreg && ui.fhreg !== "all"));
  if(r){ r.hidden = !on; if(on) r.innerHTML = results(); }
  if(grid) grid.hidden = on; if(nw) nw.hidden = on;
}, true);

/* ---------- render: the menu button and the Fenjan greeting on the landing page ---------- */
const _render = render;
render = function(){
  _render.apply(this, arguments);
  btn.hidden = !(ui.view === "home" || ui.view === "end");
  document.body.classList.toggle("fh-onland", ui.view === "home" && sub() === "landing");
  if(ui.view === "home" && sub() === "landing"){ const b = $("fjbub"); if(b) b.textContent = "حيّاكم! أول لعبة علينا 🎁"; }
  paintMenu();
};

/* ---------- start ---------- */
{
  const secs = +ls.get(LSSECS); if([30, 45, 60, 90, 120].includes(secs)) ui.seconds = secs;
  if(ls.get(LSBIG) === "1") document.documentElement.classList.add("fh-big");
  const back = qs.has("code"), force = qs.has("welcome") || location.hash === "#about";
  if(force || (!back && !signedIn() && !ls.get(LSEEN) && sub() === "menu" && ui.view === "home")) ui.fjs = "landing";
  /* someone who already played on this device is not a new visitor */
  if(!force && (lsGet(LS) || ls.get(LSU))) { ls.set(LSEEN, "1"); if(ui.fjs === "landing") ui.fjs = "menu"; }
  render();
  loadPrices();
  setTimeout(flushReports, 4000);
}
}
