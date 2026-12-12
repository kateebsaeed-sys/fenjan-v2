/* Fenjan V2 paywall (5 Dec 2026). Loaded last, after packs.js and tour.js.
   - Sign in with Google (Supabase Auth). Browsing stays open; sign-in is asked only at "ابدأ".
   - One free game per account and per device, played with pack 1 of each category (the only pack in the page).
   - Every other game costs 1 credit, a whole tournament costs 2 (first match). Credits come from activation codes.
   - The server (supabase/schema.sql, fj_start) picks the packs and sends their questions; the page keeps the
     questions of recent games in localStorage "fj_pq" so a reload in the middle of a game still works.
   Categories that are not built-in (برايفت) are played from the page as before. Letters and الخدعة are untouched. */
{
const FJSB = window.FJSB || {};               // set in the <head> of index.html, which may already have made the client
const SB_URL = FJSB.url || "https://mjvocaygevxjzwnyedii.supabase.co";
const SB_KEY = FJSB.key || "sb_publishable_cKks6wymjk90-y0BFQ41Og_GYP7q9GC";          // public "publishable" key, safe in the page
const SB_JS = FJSB.js || "fj/supabase.js?v=2.120.0";   // on this site, not a CDN: one less server to reach while signing in
/* prices (9 Dec 2026): one game = 1 OMR. Codes are sold by hand on WhatsApp until the Thawani gateway is live. */
const BUY = {wa: "96876915234", mail: "fenjan.om@gmail.com", packs: [
  {n: "لعبة وحدة", g: 1, p: "1.000"},
  {n: "باقة الفنجان", g: 3, p: "2.500"},
  {n: "باقة اللمة", g: 6, p: "4.500", best: true},
  {n: "باقة المجلس", g: 12, p: "8.000"}
]};
const LSPQ = "fj_pq", LSDEV = "fj_dev", SSRES = "fj_resume", PQ_MAX = 400;
const LSGIFT = "fj_gift", LSREF = "fj_ref";        // a gift code or a friend's invite code from the link, kept through the Google sign-in
let giftMode = false;
const lsGet = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
const lsSet = (k, v) => { try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} };

let sb = null, sbP = null, me = null, busy = false, prepared = null, forced = null, startTour = false, modalState = null;
const PACKN = window.FJPACKN || {};
const $ = id => document.getElementById(id);
const e_ = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function device(){
  let d = null; try{ d = localStorage.getItem(LSDEV); }catch(e){}
  if(!d || d.length < 8){
    d = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
    try{ localStorage.setItem(LSDEV, d); }catch(e){}
  }
  return d;
}

function loadSB(){
  if(sb) return Promise.resolve(sb);
  if(sbP) return sbP;
  sbP = new Promise((res, rej) => {
    /* one client for the whole page: the <head> of index.html starts it early (and with it the Google code exchange) */
    const ready = () => {
      try{
        sb = FJSB.client || window.supabase.createClient(SB_URL, SB_KEY, {auth: {flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}});
        FJSB.client = sb;
      }catch(e){ sbP = null; return rej(e); }
      sb.auth.onAuthStateChange((ev) => { if(ev === "SIGNED_OUT"){ me = null; chip(); } });
      res(sb);
    };
    if(window.supabase && window.supabase.createClient) return ready();
    let s = document.getElementById("fjsbjs");
    if(!s){ s = document.createElement("script"); s.id = "fjsbjs"; s.src = SB_JS; s.async = true; document.head.appendChild(s); }
    s.addEventListener("load", ready);
    s.addEventListener("error", () => { sbP = null; s.remove(); rej(new Error("net")); });
  });
  return sbP;
}
async function session(){ await loadSB(); const {data} = await sb.auth.getSession(); return data && data.session; }
async function rpc(fn, args){
  await loadSB();
  const {data, error} = await sb.rpc(fn, args || {});
  if(error){ const m = String(error.message || ""); const er = new Error(/login|JWT|not authenticated|permission denied/i.test(m) ? "login" : m); throw er; }
  return data;
}
async function refreshMe(){
  if(!(await session())){ me = null; chip(); return null; }
  try{ me = await rpc("fj_me", {p_device: device()}); }
  catch(e){ if(e.message === "login") me = null; }
  chip(); return me;
}

/* ---------- packs: counts from packmap.js, ✓ from the packs this account played ---------- */
const PK = window.FJPACKS || (window.FJPACKS = {});
const _packsOf = PK.packsOf, _played = PK.played;
PK.packsOf = function(c){
  const n = PACKN[c]; if(!n) return _packsOf ? _packsOf(c) : [];
  return [...Array(n)].map((_, k) => Object.assign([], {k, c}));
};
PK.played = function(p, used){
  if(p && p.k != null && p.c){ const pl = me && me.plays && me.plays[p.c]; return !!(pl && pl.includes(p.k)); }
  return _played ? _played(p, used) : false;
};

/* ---------- the server's questions replace the normal pick ---------- */
const _pq = pickQuestions;
pickQuestions = function(catId, used, takenKeys){
  const f = forced && forced[catId];
  if(!f) return _pq(catId, used, takenKeys);
  f.forEach(s => qKeys(qById(s.id)).forEach(x => takenKeys && takenKeys.add(x)));
  return f.map(s => ({qid: s.id, pts: LEVEL_PTS[s.lv] || LEVEL_PTS[1], used: false, by: null}));
};

function cacheQs(qs){
  let c = {}; try{ c = JSON.parse(localStorage.getItem(LSPQ) || "{}") || {}; }catch(e){}
  qs.forEach(q => { delete c[q.id]; c[q.id] = q.d; });
  const ks = Object.keys(c); if(ks.length > PQ_MAX) ks.slice(0, ks.length - PQ_MAX).forEach(k => delete c[k]);
  try{ localStorage.setItem(LSPQ, JSON.stringify(c)); }catch(e){}
}
function tourKey(){ try{ const t = JSON.parse(localStorage.getItem("fj-tour")); return t && t.at ? "t" + t.at : null; }catch(e){ return null; } }

/* a tournament match is started from a button with data-tour; note it before tour.js handles the click */
window.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest('[data-act="start"]');
  if(b && !b.disabled) startTour = !!b.dataset.tour;
}, true);

/* the Google sign-in leaves the page: remember the chosen categories to come back to the same screen */
function keepSetup(){
  try{ sessionStorage.setItem(SSRES, JSON.stringify({cats: ui.pickCats, packs: ui.fjPacks || {}, a: ui.teamA, b: ui.teamB, secs: ui.seconds, tour: startTour})); }catch(e){}
}
function sig(kind, cats, packs){ return kind + "|" + cats.join(",") + "|" + JSON.stringify(packs); }
function current(){
  const kind = startTour ? "tour" : "game";
  /* every built-in category needs a sign-in and a game from the balance, even one whose questions are still only in the page
     (رتب / التقييمات, 10 Dec 2026); only the players' own private categories (برايفت) and the free guest trial
     categories (try-*, fj/trial.js) stay outside */
  const BIDS = typeof BUILTIN_IDS !== "undefined" ? BUILTIN_IDS : new Set();
  const trial = c => !!(window.FJTRY && FJTRY.isTry(c));
  const cats = ui.pickCats.filter(c => !trial(c) && (PACKN[c] || BIDS.has(c)));
  const P = ui.fjPacks || {}, packs = {};
  cats.forEach(c => { packs[c] = P[c] == null ? null : P[c]; });
  return {kind, cats, packs, s: sig(kind, cats, packs)};
}

const _sg = startGame;
startGame = function(){
  const cur = current();
  if(!cur.cats.length){ forced = null; return _sg.apply(this, arguments); }        // only private categories
  if(prepared && prepared.s === cur.s){
    const p = prepared; prepared = null; forced = p.forced;
    try{ _sg.apply(this, arguments); } finally { forced = null; startTour = false; }
    toast(p.mode === "bonus" ? "🎁 هذي لعبتكم المجانية الهدية (كل ٣ شهور)، استمتعوا!" : p.mode === "free" ? "🎁 هذي لعبتكم المجانية، استمتعوا!" : p.cost ? `🎟️ انخصمت ${p.cost === 2 ? "لعبتين" : "لعبة"} • باقي في رصيدكم ${p.credits}` : "");
    return;
  }
  prepare(cur);
};

function hasToken(){ try{ return Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k)); }catch(e){ return false; } }
async function prepare(cur){
  if(busy) return; busy = true;
  try{
    /* not signed in on this device: show the Google button straight away, and load the sign-in library behind it */
    if(!sb && !hasToken()){ keepSetup(); open("login"); loadSB().catch(() => {}); return; }
    /* we already know this account has no free game and no credits: show the packages now, no trip to the server */
    if(me && cur.kind === "game" && !me.free && !me.bonus && me.credits < 1){ chip(); return open("credits"); }
    open("loading");
    let s; try{ s = await session(); }catch(e){ return open("neterr"); }
    if(!s){ keepSetup(); return open("login"); }
    let r;
    try{
      r = await rpc("fj_start", {p_device: device(), p_kind: cur.kind, p_cats: cur.cats, p_packs: cur.packs, p_tour: cur.kind === "tour" ? (tourKey() || "t0") : null});
    }catch(e){
      if(e.message === "login"){ keepSetup(); return open("login"); }
      return open("neterr");
    }
    if(me){ me.credits = r.credits; if(r.plays) me.plays = r.plays; }
    if(!r.ok){
      if(!me) await refreshMe();
      chip();
      return open(r.reason === "tour_full" ? "tourfull" : cur.kind === "tour" ? "credits-tour" : "credits");
    }
    if((r.mode === "free" || r.mode === "bonus") && me){ me.free = false; me.bonus = false; }
    (r.qs || []).forEach(q => fjAddQ(q.id, q.d));
    cacheQs(r.qs || []);
    const f = {};
    (r.qs || []).forEach(q => (f[q.cat] = f[q.cat] || []).push(q));
    Object.values(f).forEach(a => a.sort((x, y) => x.slot - y.slot));
    prepared = {s: cur.s, forced: f, mode: r.mode, cost: r.cost, credits: r.credits};
    close(); chip();
    busy = false;
    startGame();
  } finally { busy = false; }
}

/* ---------- account chip ---------- */
function chip(){
  let c = $("fjacct");
  if(!c){
    c = document.createElement("button"); c.id = "fjacct"; c.type = "button";
    c.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); openAccount(); });
    document.body.appendChild(c);
  }
  const show = ui.view === "home";
  c.hidden = !show;
  if(!show) return;
  /* sit inside the screen's own top bar, next to the menu and settings buttons, so it never covers them and scrolls with the page */
  const host = document.querySelector("#app .pnav-e") || document.querySelector("#app .topbar .row");
  if(!sb && !sbP && (ui.fjs === "teams" || ui.fjs === "sections")) setTimeout(() => loadSB().catch(() => {}), 400);   // ready before "ابدأ"
  if(host){ if(c.parentNode !== host) host.appendChild(c); c.classList.add("in"); }
  else { if(c.parentNode !== document.body) document.body.appendChild(c); c.classList.remove("in"); }
  if(!me) c.innerHTML = `<span>👤</span><b>دخول</b>`;
  else c.innerHTML = me.free ? `<span>🎁</span><b>لعبة مجانية</b>` : `<span>🎟️</span><b>${me.credits}</b><small>${me.credits === 1 ? "لعبة" : me.credits === 2 ? "لعبتين" : "لعبات"}</small>`;
}
const _render = render;
render = function(){ const r = _render.apply(this, arguments); try{ chip(); }catch(e){} return r; };

async function openAccount(){
  if(!sb && !hasToken()){ open("login"); loadSB().catch(() => {}); return; }
  /* the balance on the chip is already known: open the account straight away and refresh it quietly behind */
  if(me){
    open("account");
    refreshMe().then(() => { if(modalState === "account" && me) open("account"); }).catch(() => {});
    return;
  }
  open("wait");
  let s; try{ s = await session(); }catch(e){ return open("neterr"); }
  if(!s) return open("login");
  await refreshMe();
  if(modalState === "wait") open(me ? "account" : "neterr");
}

/* ---------- modal ---------- */
const G_ICON = `<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
function buyHTML(){
  const gw = g => g === 1 ? "لعبة" : g === 2 ? "لعبتين" : g <= 10 ? g + " لعبات" : g + " لعبة";
  const one = +BUY.packs[0].p / BUY.packs[0].g;
  const row = k => {
    const t = giftMode ? `أبغى أشتري ${k.n} (${gw(k.g)} بـ${k.p} ر.ع) من فنجان هدية لشخص 🎁` : `أبغى أشتري ${k.n} (${gw(k.g)} بـ${k.p} ر.ع) من فنجان`;
    const save = Math.round((1 - (+k.p / k.g) / one) * 100);
    const inner = `<span class="fjp-pn"><span>${e_(k.n)}</span>${k.best ? ' <i>الأكثر طلباً</i>' : ""}${save >= 5 ? `<em>وفّر ${save}٪</em>` : ""}</span><span class="fjp-pg">${e_(gw(k.g))}</span><b class="fjp-pp">${e_(k.p)} ر.ع</b>`;
    return BUY.wa ? `<a class="fjp-pk${k.best ? " best" : ""}" href="https://wa.me/${e_(BUY.wa)}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="fjp-pk">${inner}</div>`;
  };
  const corp = "السلام عليكم، أبغى أعرف عن باقات فنجان للجهات (مدرسة / شركة / فعالية)";
  return `<div class="fjp-buy"><b>🎟️ اشترِ رصيد لعبات</b>
    ${BUY.wa ? `<div class="fjp-tabs" role="tablist"><button type="button" role="tab" aria-selected="${!giftMode}" data-fjp="gift-off">لي</button><button type="button" role="tab" aria-selected="${giftMode}" data-fjp="gift-on">🎁 هدية لشخص</button></div>` : ""}
    <div class="fjp-pks">${BUY.packs.map(row).join("")}</div>
    <small>${!BUY.wa ? `للشراء تواصل معنا: <span dir="ltr">${e_(BUY.mail)}</span>` : giftMode ? "اضغط الباقة وتوصلك رسالة واتساب. بعد الدفع نرسل لك رابط هدية ترسله لمن تبي، ويتفعّل له بضغطة." : "اضغط الباقة وتوصلك رسالة واتساب، وبعد الدفع يوصلك كود تفعّله هنا."}</small>
    <small>الرصيد ما ينتهي • البطولة كاملة = لعبتين</small>
    ${BUY.wa ? `<a class="fjp-corp" href="https://wa.me/${e_(BUY.wa)}?text=${encodeURIComponent(corp)}" target="_blank" rel="noopener">🏢 مدرسة أو شركة أو فعالية؟ عندنا باقات خاصة</a>` : ""}</div>`;
}
function inviteLink(){ return me && me.ref ? location.origin + location.pathname + "?ref=" + me.ref : ""; }
function inviteHTML(){
  if(!me || !me.ref) return "";
  return `<div class="fjp-inv"><b>👫 ادعُ صديق وخذ لعبة</b>
    <small>أرسل رابطك لصديق. لما يسجّل ويلعب لعبته المجانية الأولى، تنضاف لك لعبة مجانية.</small>
    <button type="button" class="fjp-gold" data-fjp="invite">أرسل رابط الدعوة</button>
    <small>${me.refs ? `انضم بدعوتك: <b>${me.refs}</b> ${me.refs === 1 ? "صديق" : "أصدقاء"} 🎉` : "ما انضم أحد بدعوتك بعد"}</small></div>`;
}
function codeHTML(){
  return `<form class="fjp-code" data-fjp="redeem"><input id="fjpcode" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="FJ-XXXX-XXXX" aria-label="كود التفعيل"><button class="fjp-gold" type="submit">فعّل</button></form><p class="fjp-msg" id="fjpmsg" role="status"></p>`;
}
/* in-app browsers (Instagram, Snapchat, TikTok, Facebook...): Google refuses to sign in there, so send people to Safari / Chrome */
function inApp(){ const u = navigator.userAgent || ""; return /Instagram|FBAN|FBAV|FB_IAB|Snapchat|musical_ly|BytedanceWebview|TikTok|Line\/|LinkedInApp|Twitter/i.test(u); }
function googleBtn(){
  if(!inApp()) return `<button class="fjp-google" data-fjp="google">${G_ICON}<span>ادخل بحساب Google</span></button>`;
  const android = /Android/i.test(navigator.userAgent), url = location.href.split("#")[0];
  const chrome = "intent://" + url.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;end";
  return `<div class="fjp-inapp"><b>⚠️ افتحوا فنجان في ${android ? "Chrome" : "Safari"}</b>
    <small>Google ما يسمح بتسجيل الدخول من داخل هذا التطبيق. ${android ? "اضغطوا الزر:" : "اضغطوا ⋯ أو ↗ فوق واختاروا «فتح في Safari»، أو انسخوا الرابط:"}</small>
    ${android ? `<a class="fjp-google" href="${e_(chrome)}">🌐<span>افتح في Chrome</span></a>` : ""}
    <button class="fjp-gold" data-fjp="copylink">📋 انسخ رابط فنجان</button><p class="fjp-msg" id="fjpmsg" role="status"></p></div>`;
}
/* when the next free game (every 3 months) is ready */
function nextHTML(){
  if(!me || me.free || !me.bonus_next) return "";
  const d = Math.max(1, Math.ceil((new Date(me.bonus_next) - Date.now()) / 864e5));
  return `<div><b>⏳ ${d}</b><small>${d === 1 ? "يوم" : d === 2 ? "يومين" : d <= 10 ? "أيام" : "يوم"} على لعبتك المجانية الجاية</small></div>`;
}
function body(st){
  const n = me ? me.credits : 0;
  switch(st){
    case "loading": return `<div class="fjp-spin" aria-hidden="true"></div><p>لحظة… نجهّز أسئلتكم</p>`;
    case "wait": return `<div class="fjp-spin" aria-hidden="true"></div><p>لحظة…</p>`;
    case "buy": return `${buyHTML()}${me ? `<p class="fjp-sub">عندك كود؟ اكتبه هنا:</p>${codeHTML()}` : ""}<button class="fjp-link" data-fjp="close">رجوع</button>`;
    case "neterr": return `<h3>ما قدرنا نتصل 😕</h3><p>تأكدوا من الإنترنت وجربوا مرة ثانية.</p><button class="fjp-gold" data-fjp="close">تمام</button>`;
    case "login": return `<h3>سجّل دخولك عشان تبدأ</h3><p>🎁 أول لعبة <b>مجانية</b> لكل حساب، وبعدها <b>لعبة مجانية كل ٣ شهور</b>.</p>
      ${googleBtn()}<small class="fjp-note">ضغطة وحدة بس، وفنجان يتذكركم على هذا الجهاز.</small>
      <small class="fjp-note">نستخدم حسابك بس عشان نحفظ رصيدك والأسئلة اللي لعبتوها. <a href="privacy.html" style="color:#ffe7b0">سياسة الخصوصية</a> • <a href="terms.html" style="color:#ffe7b0">الشروط</a></small>
      <button class="fjp-try" data-fjp="try">🎮 أو جرّبوا لعبة جاهزة الحين بدون تسجيل</button>
      <button class="fjp-link" data-fjp="buy">🎟️ شوف الباقات والأسعار</button>`;
    case "trialdone": return `<div class="fjp-big">🎉</div><h3>عجبتكم التجربة؟</h3><p>سجّلوا دخولكم وخذوا <b>لعبة فئات كاملة مجانية</b> تختارون فئاتها بنفسكم من أكثر من ١٥٠ فئة، و<b>لعبة حروف مجانية</b> بعد.</p>
      ${googleBtn()}
      <button class="fjp-link" data-fjp="close">لاحقاً</button>`;
    case "letters": return `<h3>لعبة الحروف 🔤</h3><p>سجّل دخولك وخذ <b>أول لعبة حروف مجانية</b>، وبعدها كل لعبة من رصيدك.</p>
      ${googleBtn()}
      <button class="fjp-try" data-fjp="try">🎮 أو جرّبوا لعبة الفئات التجريبية بدون تسجيل</button>`;
    case "credits": case "credits-tour": case "credits-letters": return `<h3>${st === "credits-tour" ? "البطولة تحتاج لعبتين من رصيدكم" : st === "credits-letters" ? "لعبة الحروف المجانية انلعبت 🔤" : "خلصت لعباتكم 🎟️"}</h3>
      <p>${st === "credits-tour" ? "البطولة كاملة بكل مبارياتها تنحسب لعبتين بس." : st === "credits-letters" ? "الرصيد واحد لكل الألعاب: لعبة الحروف بلعبة من رصيدكم." : "اللعبة المجانية انلعبت، وكل لعبة جديدة تحتاج رصيد."} رصيدكم الحين: <b>${n}</b></p>
      ${buyHTML()}<p class="fjp-sub">عندك كود؟ اكتبه هنا:</p>${codeHTML()}<button class="fjp-link" data-fjp="close">رجوع</button>`;
    case "gift": return `<div class="fjp-big">🎁</div><h3>وصلتك هدية من فنجان!</h3>
      <p>سجّل دخولك بحساب Google، والكود <b dir="ltr">${e_(lsGet(LSGIFT) || "")}</b> يتفعّل لك على طول.</p>
      ${googleBtn()}
      <small class="fjp-note"><a href="privacy.html" style="color:#ffe7b0">سياسة الخصوصية</a> • <a href="terms.html" style="color:#ffe7b0">الشروط</a></small>`;
    case "tourfull": return `<h3>البطولة خلصت مبارياتها</h3><p>ابدأوا بطولة جديدة من شاشة البطولة.</p><button class="fjp-gold" data-fjp="close">تمام</button>`;
    case "resume": return `<h3>أهلاً ${e_((me && me.email || "").split("@")[0])} 👋</h3>
      <p>${me && me.free ? "🎁 عندكم لعبة مجانية جاهزة." : `رصيدكم: <b>${n}</b>`}</p>
      <p class="fjp-msg" id="fjpmsg" role="status"></p><button class="fjp-gold" data-fjp="go">ابدأ اللعب ▶</button><button class="fjp-link" data-fjp="close">لاحقاً</button>`;
    case "account": return `<h3>حسابي</h3><p class="fjp-mail" dir="ltr">${e_(me.email || "")}</p>
      <div class="fjp-bal"><div><b>${n}</b><small>لعبات في رصيدك</small></div>${me.free ? `<div><b>🎁</b><small>لعبة فئات مجانية</small></div>` : ""}${nextHTML()}${me.lfree ? `<div><b>🔤</b><small>لعبة حروف مجانية</small></div>` : ""}</div>
      ${buyHTML()}<p class="fjp-sub">عندك كود؟ اكتبه هنا:</p>${codeHTML()}${inviteHTML()}
      <div class="fjp-row">${me.admin ? `<a class="fjp-link" href="admin.html">⚙️ صفحة المالك</a>` : ""}<button class="fjp-link" data-fjp="signout">تسجيل خروج</button><button class="fjp-link" data-fjp="close">إغلاق</button></div>`;
  }
  return "";
}
function open(st){
  modalState = st;
  let m = $("fjpay");
  if(!m){
    m = document.createElement("div"); m.id = "fjpay"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.addEventListener("click", onModal); m.addEventListener("submit", onModal);
    document.body.appendChild(m);
  }
  m.innerHTML = `<div class="fjp-card">${st === "loading" || st === "wait" ? "" : `<button class="fjp-x" data-fjp="close" aria-label="إغلاق">✕</button>`}${body(st)}</div>`;
  m.hidden = false;
}
function close(){ const m = $("fjpay"); if(m) m.hidden = true; modalState = null; }

async function onModal(ev){
  const t = ev.target.closest("[data-fjp]") || (ev.target === $("fjpay") ? {dataset: {fjp: "bg"}} : null);
  if(!t) return;
  const a = t.dataset.fjp;
  if(ev.type === "click" && a === "redeem") return;
  ev.preventDefault(); ev.stopPropagation();
  if(a === "bg"){ if(modalState !== "loading" && modalState !== "wait") close(); return; }
  if(a === "close"){ close(); try{ sessionStorage.removeItem(SSRES); }catch(e){} return; }
  if(a === "try"){ close(); window.FJTRY && FJTRY.start(); return; }
  if(a === "gift-on" || a === "gift-off"){
    giftMode = a === "gift-on";
    const inp = $("fjpcode"), v = inp ? inp.value : ""; open(modalState); const i2 = $("fjpcode"); if(i2) i2.value = v;
    return;
  }
  if(a === "invite"){
    const url = inviteLink(); if(!url) return;
    const text = "تعال جرّب فنجان، لعبة الجمعات العُمانية ☕ أول لعبة مجانية:";
    if(navigator.share){ try{ await navigator.share({title: "فنجان", text, url}); }catch(e){} return; }
    try{ await navigator.clipboard.writeText(text + " " + url); toast("✓ انسخ رابط الدعوة، أرسله لصديقك"); }
    catch(e){ prompt("انسخ رابط الدعوة:", url); }
    return;
  }
  if(a === "go"){ close(); try{ sessionStorage.removeItem(SSRES); }catch(e){} if(ui.pickCats.length === 6) startGame(); return; }
  if(a === "copylink"){
    const u = location.href.split("#")[0], m = $("fjpmsg");
    try{ await navigator.clipboard.writeText(u); if(m) m.textContent = "✓ انسخ الرابط، الصقوه في Safari أو Chrome"; }
    catch(e){ prompt("انسخ الرابط:", u); }
    return;
  }
  if(a === "google"){
    try{
      await loadSB();
      await sb.auth.signInWithOAuth({provider: "google", options: {redirectTo: location.origin + location.pathname}});
    }catch(e){ open("neterr"); }
    return;
  }
  if(a === "buy"){ giftMode = false; open("buy"); return; }
  if(a === "signout"){ try{ await loadSB(); await sb.auth.signOut(); }catch(e){} me = null; chip(); close(); render(); return; }
  if(a === "redeem"){
    const inp = $("fjpcode"), msg = $("fjpmsg"), code = (inp && inp.value || "").trim();
    if(!code){ msg.textContent = "اكتب الكود أول"; return; }
    msg.textContent = "لحظة…"; msg.className = "fjp-msg";
    let r;
    try{ r = await rpc("fj_redeem", {p_code: code}); }catch(e){ msg.textContent = e.message === "login" ? "سجّل دخولك أول" : "ما قدرنا نتصل، جرّب مرة ثانية"; return; }
    if(r.ok){
      if(me) me.credits = r.credits;
      const was = modalState;
      chip();
      open(was === "account" ? "account" : "resume");
      const m2 = $("fjpmsg"); if(m2){ m2.textContent = `✅ انضاف لرصيدكم ${r.added} ${r.added === 1 ? "لعبة" : r.added === 2 ? "لعبتين" : "لعبات"}`; m2.className = "fjp-msg ok"; }
    } else {
      msg.className = "fjp-msg bad";
      msg.textContent = r.reason === "used" ? "هذا الكود مستخدم من قبل" : r.reason === "wait" ? "محاولات كثيرة، جرّب بعد ساعة" : "الكود غلط، تأكد منه";
    }
  }
}

function toast(t){
  if(!t) return;
  let el = $("fjptoast");
  if(!el){ el = document.createElement("div"); el.id = "fjptoast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = t; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 3800);
}

/* "من جديد" on a category also forgets its packs on the server */
window.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest('[data-fj="pkreset"]'); if(!b || !me) return;
  const c = b.dataset.c;
  rpc("fj_reset_cat", {p_cat: c}).then(pl => { me.plays = pl || {}; render(); }).catch(() => {});
  if(me.plays) delete me.plays[c];
}, true);

/* ---------- letters: one shared balance for every game; the first letters game on an account is free ---------- */
let lbusy = false;
const _sl = startLetters;
startLetters = async function(){
  if(lbusy) return;
  if(!sb && !hasToken()){ open("letters"); loadSB().catch(() => {}); return; }
  if(me && !me.lfree && me.credits < 1){ chip(); return open("credits-letters"); }
  lbusy = true; open("loading");
  try{
    let s; try{ s = await session(); }catch(e){ return open("neterr"); }
    if(!s) return open("letters");
    let r;
    try{ r = await rpc("fj_start", {p_device: device(), p_kind: "letters", p_cats: [], p_packs: {}, p_tour: null}); }
    catch(e){
      if(e.message === "login") return open("letters");
      if(/kind/.test(e.message)){ close(); return _sl(); }     // server not updated yet: letters stay open
      return open("neterr");
    }
    if(me){ me.credits = r.credits; }
    if(!r.ok){ if(!me) await refreshMe(); chip(); return open("credits-letters"); }
    if(r.mode === "free" && me) me.lfree = false;
    close(); chip(); _sl();
    toast(r.mode === "free" ? "🎁 هذي لعبة الحروف المجانية، استمتعوا!" : `🎟️ انخصمت لعبة • باقي في رصيدكم ${r.credits}`);
  } finally { lbusy = false; }
};

/* ---------- a gift link (?gift=) or an invite link (?ref=) ---------- */
function readLinks(){
  let u; try{ u = new URL(location.href); }catch(e){ return; }
  const g = u.searchParams.get("gift"), r = u.searchParams.get("ref");
  if(!g && !r) return;
  if(g && /^[A-Za-z0-9-]{6,24}$/.test(g)) lsSet(LSGIFT, g.toUpperCase());
  if(r && /^[A-Za-z0-9]{4,12}$/.test(r) && !lsGet(LSREF)) lsSet(LSREF, r.toUpperCase());
  u.searchParams.delete("gift"); u.searchParams.delete("ref");
  history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
}
async function pending(){
  if(!me) return false;
  const ref = lsGet(LSREF);
  if(ref){
    try{ await rpc("fj_ref_claim", {p_code: ref}); lsSet(LSREF, null); }
    catch(e){ if(/fj_ref_claim|function/i.test(e.message)) lsSet(LSREF, null); }     // keep it only after a network error
  }
  const gift = lsGet(LSGIFT);
  if(!gift) return false;
  let r; try{ r = await rpc("fj_redeem", {p_code: gift}); }catch(e){ return false; }
  lsSet(LSGIFT, null);
  if(r.ok) me.credits = r.credits;
  chip(); open("account");
  const m = $("fjpmsg");
  if(m){
    m.className = "fjp-msg " + (r.ok ? "ok" : "bad");
    m.textContent = r.ok ? `🎁 تفعّلت الهدية! انضاف لرصيدكم ${r.added} ${r.added === 1 ? "لعبة" : r.added === 2 ? "لعبتين" : "لعبات"}`
      : r.reason === "used" ? "كود الهدية هذا مستخدم من قبل" : r.reason === "wait" ? "محاولات كثيرة، جرّب بعد ساعة" : "كود الهدية غلط";
  }
  return true;
}

document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-fjpbuy]"); if(!b) return;
  e.preventDefault(); giftMode = false; open("buy");
});
window.FJPAY = { open, close, signedIn: () => !!(me || hasToken()), get me(){ return me; } };

/* ---------- styles ---------- */
const css = document.createElement("style");
css.textContent = `
#fjacct{position:fixed;z-index:60;top:calc(env(safe-area-inset-top,0px) + 12px);inset-inline-end:10px;display:flex;align-items:center;gap:5px;
  background:linear-gradient(180deg,#8d1b2a,#5e1019);color:#ffe7b0;border:2px solid var(--goldline,#e5b655);border-radius:999px;padding:5px 12px;
  font:700 14px var(--display,inherit);box-shadow:0 3px 0 var(--bur3,#4a0c15);cursor:pointer}
#fjacct.in{position:static;box-shadow:0 3px 0 var(--bur3,#4a0c15);padding:4px 11px;height:40px;white-space:nowrap;flex:none;font-size:13px}
#fjacct.in b{font-size:14px}
.pnav:has(#fjacct.in){margin-inline-end:0!important}
#fjacct[hidden]{display:none}
#fjacct b{font-size:16px}#fjacct small{font-size:12px;opacity:.85}
#fjpay{position:fixed;inset:0;z-index:200;background:rgba(30,4,8,.72);display:grid;place-items:center;padding:16px}
#fjpay[hidden]{display:none}
.fjp-card{position:relative;width:min(420px,100%);max-height:calc(100vh - 32px);overflow:auto;background:linear-gradient(180deg,#7f1b29,#5a101a);color:#fff4dc;
  border:4px solid var(--goldline,#e5b655);border-radius:24px;box-shadow:0 0 0 2px #4a0c15,0 18px 40px rgba(0,0,0,.5);padding:22px 20px 18px;text-align:center;direction:rtl}
.fjp-card h3{margin:4px 0 8px;font:700 clamp(20px,5vw,24px) var(--display,inherit);color:#ffd877}
.fjp-card p{margin:6px 0 12px;line-height:1.7}
.fjp-x{position:absolute;top:8px;inset-inline-start:10px;background:none;border:0;color:#ffe7b0;font-size:18px;cursor:pointer;padding:6px}
.fjp-gold,.fjp-google,.fjp-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;border-radius:999px;font-weight:700;cursor:pointer;text-decoration:none}
.fjp-gold{background:linear-gradient(180deg,#ffe089,#e9a92a);color:#4a1508;border:2px solid #fff2c4;padding:9px 26px;font-size:17px;box-shadow:0 4px 0 #8a5a10}
.fjp-google{background:#fff;color:#3c4043;border:2px solid #fff2c4;padding:11px 22px;font-size:17px;box-shadow:0 4px 0 #8a5a10;width:100%;max-width:300px}
.fjp-btn{background:#1f8f4e;color:#fff;border:2px solid #b9f0cf;padding:8px 18px;margin-top:8px}
.fjp-link{background:none;border:0;color:#ffe7b0;text-decoration:underline;cursor:pointer;padding:8px 10px;font-size:14px}
.fjp-try{display:block;margin:12px auto 0;background:rgba(31,143,78,.22);color:#d9ffe8;border:1.5px solid #7fe0a8;border-radius:999px;padding:8px 16px;font-weight:700;font-size:14px;cursor:pointer}
.fjp-big{font-size:46px;line-height:1;animation:fjpbig .9s cubic-bezier(.3,1.6,.5,1) both}
@keyframes fjpbig{from{transform:scale(.2) rotate(-30deg);opacity:0}}
.fjp-note{display:block;margin-top:12px;opacity:.8;font-size:12.5px;line-height:1.6}
.fjp-code{display:flex;gap:8px;justify-content:center;margin:6px 0 2px}
.fjp-code input{flex:1;min-width:0;max-width:220px;border:2px solid var(--goldline,#e5b655);border-radius:14px;padding:9px 12px;font:700 17px ui-monospace,monospace;text-align:center;letter-spacing:1px;background:#fff4dc;color:#4a1508}
.fjp-msg{min-height:22px;margin:4px 0 6px;font-size:14px}.fjp-msg.ok{color:#9ff0bf}.fjp-msg.bad{color:#ffb3a8}
.fjp-buy{display:grid;gap:4px;justify-items:center;margin:8px 0 4px;padding:10px;border:1.5px dashed rgba(229,182,85,.7);border-radius:14px}
.fjp-buy small{opacity:.85}
.fjp-pks{display:grid;gap:6px;width:100%;margin:6px 0}
.fjp-pk{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.07);border:1.5px solid rgba(229,182,85,.45);color:inherit;text-decoration:none}
.fjp-pk.best{border-color:#e9a92a;background:rgba(233,169,42,.16)}
.fjp-pn{font-weight:700;text-align:start}.fjp-pn i{font-style:normal;font-size:11px;background:#e9a92a;color:#4a1508;border-radius:999px;padding:1px 7px;margin-inline-start:4px}
.fjp-pn{display:flex;flex-wrap:wrap;align-items:center;gap:3px 0}.fjp-pn>span{white-space:nowrap}.fjp-pn i{white-space:nowrap}
.fjp-pn em{font-style:normal;font-size:11px;background:#1f8f4e;color:#eafff2;border-radius:999px;padding:1px 7px;margin-inline-start:4px;white-space:nowrap}
.fjp-tabs{display:flex;gap:4px;background:rgba(74,12,21,.6);border:1.5px solid rgba(229,182,85,.5);border-radius:999px;padding:3px;margin:6px 0 2px}
.fjp-tabs button{background:none;border:0;color:#ffe7b0;border-radius:999px;padding:5px 14px;font-weight:700;font-size:14px;cursor:pointer}
.fjp-tabs button[aria-selected="true"]{background:linear-gradient(180deg,#ffe089,#e9a92a);color:#4a1508}
.fjp-corp{display:block;margin-top:6px;color:#ffe7b0;font-size:13.5px;font-weight:700}
.fjp-inv{display:grid;gap:6px;justify-items:center;margin:10px 0 4px;padding:10px;border:1.5px solid rgba(127,224,168,.6);border-radius:14px;background:rgba(31,143,78,.14)}
.fjp-inv small{opacity:.9;line-height:1.6}.fjp-inv .fjp-gold{font-size:15px;padding:7px 20px}
.fjp-pg{opacity:.85;font-size:14px}.fjp-pp{color:#ffd97a;white-space:nowrap}
.fjp-mail{opacity:.85;font-size:13px;margin-top:-4px}
.fjp-bal{display:flex;gap:10px;justify-content:center;margin:6px 0 10px}
.fjp-bal div{display:grid;background:rgba(74,12,21,.7);border:2px solid var(--goldline,#e5b655);border-radius:16px;padding:8px 18px;min-width:110px}
.fjp-bal b{font:700 30px var(--display,inherit);color:#ffd877}.fjp-bal small{font-size:12.5px}
.fjp-sub{margin:8px 0 4px!important;font-weight:700}
.fjp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:6px}
.fjp-inapp{display:flex;flex-direction:column;gap:8px;background:rgba(255,216,119,.12);border:1.5px dashed #ffd877;border-radius:14px;padding:10px 12px;margin:6px 0}.fjp-inapp b{color:#ffd877}.fjp-inapp a.fjp-google{text-decoration:none}.fjp-inapp .fjp-msg:empty{display:none}
.fjp-spin{width:46px;height:46px;margin:6px auto 4px;border-radius:50%;border:5px solid rgba(255,216,119,.25);border-top-color:#ffd877;animation:fjpspin .8s linear infinite}
@keyframes fjpspin{to{transform:rotate(1turn)}}
#fjptoast{position:fixed;z-index:210;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);transform:translate(-50%,30px);opacity:0;pointer-events:none;
  background:#4a0c15;color:#ffe7b0;border:2px solid var(--goldline,#e5b655);border-radius:999px;padding:9px 18px;font-weight:700;transition:.35s;direction:rtl;white-space:nowrap}
#fjptoast.on{opacity:1;transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){.fjp-spin{animation:none}#fjptoast{transition:none}}`;
document.head.appendChild(css);

/* ---------- start up ---------- */
(async function boot(){
  let returning = false, hasSession = false;
  try{ returning = new URLSearchParams(location.search).has("code"); }catch(e){}
  try{ hasSession = Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k)); }catch(e){}
  readLinks();
  chip();
  if(!returning && !hasSession){
    if(lsGet(LSGIFT)){ open("gift"); loadSB().catch(() => {}); }
    /* so the Google button answers at once later: fetch the sign-in library quietly once the page has settled */
    else { const pre = () => setTimeout(() => loadSB().catch(() => {}), 1500); document.readyState === "complete" ? pre() : addEventListener("load", pre, {once: true}); }
    return;
  }
  try{
    await loadSB();
    /* getSession() waits for the client to finish the Google code exchange; one short retry is enough */
    if(returning && !(await session())) await new Promise(r => setTimeout(r, 300));
    await refreshMe();
    if(returning){
      const u = new URL(location.href); u.searchParams.delete("code"); u.searchParams.delete("state");
      history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
      let res = null; try{ res = JSON.parse(sessionStorage.getItem(SSRES) || "null"); sessionStorage.removeItem(SSRES); }catch(e){}
      if(me && res && !res.tour && Array.isArray(res.cats) && res.cats.length === 6 && ui.view === "home"){
        ui.pickCats = res.cats; ui.fjPacks = res.packs || {}; ui.teamA = res.a || ui.teamA; ui.teamB = res.b || ui.teamB; if(res.secs) ui.seconds = res.secs;
        ui.fjs = "teams"; render(); open("resume");
      }
      else if(me && !lsGet(LSGIFT)) toast(me.free ? "🎁 أهلاً! عندكم لعبة مجانية" : `🎟️ أهلاً! رصيدكم ${me.credits}`);
    }
    document.documentElement.classList.remove("fjsignin");
    if(!me && lsGet(LSGIFT)) open("gift");
    await pending();
    render();
  }catch(e){}
  finally{ document.documentElement.classList.remove("fjsignin"); }   // the "signing in" cover from index.html
})();
}
