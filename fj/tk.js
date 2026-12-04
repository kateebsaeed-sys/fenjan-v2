/* لعبة الخدعة (فنجان V2)
   شاشة كبيرة (التلفاز) تعرض فقط، وكل لاعب يلعب من جواله بعد ما يمسح الباركود.
   - الحالة كاملة في وثيقة الغرفة tk/{CODE} (حقل s = JSON)، والتلفاز هو الحكم: هو اللي يكتبها.
   - كل لاعب له وثيقة tk/{CODE}/p/{pid}: اسمه وشخصيته وجوابه المزيّف وتصويته واختياره للفئة.
   - الجواب الصح ما ينكتب في وثيقة الغرفة إلا وقت الكشف.
   - ?local=1 يشغّل اللعبة بدون Firebase (بين تبويبات نفس المتصفح) للتجربة. */
(function(){
"use strict";
const app = document.getElementById("app");
const LOCAL = /[?&]local=1/.test(location.search);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
const lsGet = k => { try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } };
const lsSet = (k, v) => { try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => "abcdefghijkmnpqrstuvwxyz23456789"[x & 31]).join("");
const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), x => CODE_ABC[x % CODE_ABC.length]).join("");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const arNum = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const plus = n => `<span dir="ltr" class="plus">+${arNum(n)}</span>`;

/* ---------- الأسئلة ---------- */
const CATS = window.TK_CATS || [];
const Q = {}; CATS.forEach(c => c.qs.forEach((x, i) => { const id = c.id + "-" + i; Q[id] = {id, cat:c.id, q:x[0], a:x[1], alt:x[2] || [], img:x[3] || ""}; }));
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
function norm(s){
  return String(s || "").toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean).map(w => w.length > 3 ? w.replace(/^(ال|وال)/, "") : w).join(" ");
}
function isRight(text, q){
  const n = norm(text); if(!n) return false;
  return [q.a, ...q.alt].map(norm).some(x => x && (x === n || (x.length >= 4 && n.includes(x)) || (n.length >= 4 && x.includes(n) && n.length >= x.length * 0.6)));
}
// نوع الجواب يطلع تحت السؤال (اسم ثنائي، رقم، سنة، كلمتين…) بدل الفراغات
const PERSON = new Set(window.TK_PERSON || []);
function kindHint(qid){
  const q = Q[qid], a = String(q.a).trim(), w = a.split(/\s+/).length;
  if(/^[\d٠-٩][\d٠-٩.,\s-]*$/.test(a)){
    if(/^\d{4}$/.test(a) && /سنة/.test(q.q)) return "📅 الجواب سنة";
    if(/-/.test(a)) return "🔢 الجواب نتيجة بالأرقام";
    return "🔢 الجواب رقم";
  }
  if(/^[A-Za-z]$/.test(a)) return "🔤 الجواب حرف إنجليزي";
  if(/^[A-Za-z][A-Za-z\s]*$/.test(a)) return "🔤 الجواب كلمة بالإنجليزي";
  if(PERSON.has(qid)) return w === 2 ? "👤 الجواب اسم ثنائي" : w === 3 ? "👤 الجواب اسم ثلاثي" : w === 1 ? "👤 الجواب اسم شخص" : `👤 الجواب اسم من ${arNum(w)} كلمات`;
  return w === 1 ? "✍️ الجواب كلمة وحدة" : w === 2 ? "✍️ الجواب كلمتين" : `✍️ الجواب ${arNum(w)} كلمات`;
}
const CAT_COL = ["#e8792b","#2d5bb8","#178a48","#c0202d","#7b2c8f","#1aa39a","#b07a12","#e0528a","#3a6ea8","#8d1b2a","#4a8a2a","#a64c10","#5b3fb5","#0c6c66"];
const catCol = id => CAT_COL[Math.max(0, CATS.findIndex(c => c.id === id)) % CAT_COL.length];
const catTag = id => { const c = CAT[id] || {}; return `<div class="qcat" style="background:${catCol(id)}">${c.icon || ""} ${esc(c.name || "")}</div>`; };
// شريط «الجولة» يطيح على الشاشة أول ما يبدأ السؤال، مثل «كلك»
function inIntro(){
  const g = S.g; if(!g || g.ph !== "write" || !g.end) return false;
  return g.end - syncNow() > g.wt * 1000;
}
function roundBanner(){ return ""; }
function introPage(){
  const g = S.g, c = CAT[g.cat] || {};
  return `<div class="intro" style="--cc:${catCol(g.cat)}"><div class="iband"><span>الجولة ${arNum(g.r)}</span></div>
    <div class="icat">${cover(g.cat)}</div><small>${arNum(g.r)} من ${arNum(g.R)}</small></div>`;
}
// صف اللاعبين وقت الكتابة والتصويت: ✓ على اللي جاوب
function whoRow(){
  const g = S.g, field = g.ph === "write" ? "fk" : "vk";
  return `<div class="whorow">${order(g).filter(id => pdoc(id)).map(id => { const d = pdoc(id), ok = d && d[field] === g.key;
    return `<span class="who ${ok ? "ok" : ""}">${avHTML(g.pl[id].a)}<i>${esc(g.pl[id].n)}</i>${d && d.w ? `<b class="away">👀</b>` : ""}</span>`; }).join("")}</div>`;
}
const hintHTML = h => h ? `<div class="qhint">${esc(h)}</div>` : "";
const picHTML = img => (window.tkPicHTML && img) ? window.tkPicHTML(img) : "";

/* ---------- الشخصيات: فنجان أو فنجانة + لبس + إكسسوار + لون ---------- */
const BASES = {
  fn: {n:"فنجان", o:["دشداشة وكمة","مصر وبشت","نينجا","بطل خارق","ساموراي","طيّار","رائد فضاء","طبّاخ","لاعب كورة"]},
  fa: {n:"فنجانة", o:["اللبس العماني","لبس العيد","فتاة سحرية","بطلة خارقة","محاربة","طيّارة","رائدة فضاء","عالمة","رسّامة"]}
};
const COLORS = [["عنابي","#8d1b2a","#5e1019"],["ذهبي","#f2b632","#b07a12"],["أخضر","#178a48","#0a5233"],["أزرق","#2d5bb8","#173a80"],
  ["بنفسجي","#7b2c8f","#4b1659"],["تركوازي","#1aa39a","#0c6c66"],["برتقالي","#e8792b","#a64c10"],["وردي","#e0528a","#9c2457"]];
/* مكان العيون والفم في صورة الشخصية (نسبة مئوية من مربع الصورة)، انقاس من الصور نفسها */
const FACES = {"fn-0":[53.3,53.2,51.4],"fn-1":[50.5,52.9,51.3],"fn-2":[49.1,52.9,51.3],"fn-3":[53.3,48.7,51.4],"fn-4":[50.4,48.9,51.3],"fn-5":[49.1,49.0,51.3],"fn-6":[52.5,49.5,48.2],"fn-7":[50.4,49.2,51.5],"fn-8":[48.8,48.9,51.3],"fa-0":[53.0,46.4,53.2],"fa-1":[50.4,46.4,53.2],"fa-2":[46.8,46.4,52.9],"fa-3":[53.0,43.0,53.1],"fa-4":[50.5,43.0,53.2],"fa-5":[47.4,43.1,52.9],"fa-6":[52.8,44.8,53.2],"fa-7":[50.1,43.7,53.3],"fa-8":[48.1,45.1,53.3]};
function faceOf(b, o){ const f = FACES[b + "-" + o] || [50, 50, 51]; return {ex:f[0], ey:f[1], ew:f[2], my:f[1] + f[2]*0.235}; }
const ACC = [
  {n:"بدون", svg:() => ""},
  {n:"نظارة", svg:f => glasses(f, "none", "#3a1410")},
  {n:"نظارة شمسية", svg:f => glasses(f, "#1d1a22", "#111")},
  {n:"نظارة نجوم", svg:f => starGlasses(f)},
  {n:"شنب", only:"fn", svg:f => { const y = f.ey + f.ew*0.15, w = f.ew*0.2; return `<path d="M${f.ex} ${y-1.5} c-${w*0.35} -3.2 -${w*0.85} -3 -${w} 1.2 c${w*0.3} 1.2 ${w*0.7} 1.8 ${w} 0.4 c${w*0.3} 1.4 ${w*0.7} 0.8 ${w} -0.4 c-${w*0.15} -4.2 -${w*0.65} -4.4 -${w} -1.2z" fill="#2b1810"/>`; }},
  {n:"خدود", svg:f => `<ellipse cx="${f.ex-f.ew*0.33}" cy="${f.ey+7}" rx="4.5" ry="2.6" fill="#ff6f8f" opacity=".55"/><ellipse cx="${f.ex+f.ew*0.33}" cy="${f.ey+7}" rx="4.5" ry="2.6" fill="#ff6f8f" opacity=".55"/>`},
  {n:"فيونكة", svg:f => bow(f.ex, f.my + 17, "#c0202d")},
  {n:"ميدالية", svg:f => `<path d="M${f.ex-6} ${f.my+12} l6 12 l6 -12" fill="none" stroke="#2d5bb8" stroke-width="3"/><circle cx="${f.ex}" cy="${f.my+27}" r="5.5" fill="#f2b632" stroke="#8a5a10" stroke-width="1.4"/><path d="M${f.ex} ${f.my+24.2} l1 2 2.2.3 -1.6 1.5.4 2.2 -2 -1.1 -2 1.1.4 -2.2 -1.6 -1.5 2.2 -.3z" fill="#fff4dc"/>`},
  {n:"قلب", svg:f => `<path d="M${f.ex+f.ew*0.42} ${f.ey-12} c-2.5 -4 -8 -1.5 -5 3 l5 5 5 -5 c3 -4.5 -2.5 -7 -5 -3z" fill="#e0528a" stroke="#fff" stroke-width="1"/>`}
];
function glasses(f, fill, stroke){
  const r = f.ew * 0.16, dx = f.ew * 0.22;
  return `<g fill="${fill}" stroke="${stroke}" stroke-width="1.6" ${fill !== "none" ? 'fill-opacity=".9"' : ""}><circle cx="${f.ex-dx}" cy="${f.ey}" r="${r}"/><circle cx="${f.ex+dx}" cy="${f.ey}" r="${r}"/></g><path d="M${f.ex-dx+r} ${f.ey-1} q${dx-r} -3 ${2*(dx-r)} 0" fill="none" stroke="${stroke}" stroke-width="1.6"/>`;
}
function star(cx, cy, R, fill){ let p = ""; for(let i=0;i<10;i++){ const r = i % 2 ? R*0.45 : R, a = Math.PI/5*i - Math.PI/2; p += (i ? "L" : "M") + (cx + r*Math.cos(a)).toFixed(1) + " " + (cy + r*Math.sin(a)).toFixed(1); } return `<path d="${p}z" fill="${fill}" stroke="#7d4a05" stroke-width="1" fill-opacity=".92"/>`; }
function starGlasses(f){ const dx = f.ew * 0.22; return star(f.ex-dx, f.ey, f.ew*0.2, "#f2b632") + star(f.ex+dx, f.ey, f.ew*0.2, "#f2b632") + `<path d="M${f.ex-4} ${f.ey-1} h8" stroke="#7d4a05" stroke-width="1.6"/>`; }
function bow(x, y, c){ return `<path d="M${x} ${y} l-8 -5 v10z M${x} ${y} l8 -5 v10z" fill="${c}" stroke="#5e1019" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2.2" fill="${c}" stroke="#5e1019" stroke-width="1"/>`; }

function avParse(code){
  const m = /^(fn|fa)\.(\d)\.(\d)\.(\d)$/.exec(code || "");
  if(!m) return {b:"fn", o:0, x:0, c:0};
  return {b:m[1], o:Math.min(8, +m[2]), x:Math.min(ACC.length-1, +m[3]), c:Math.min(COLORS.length-1, +m[4])};
}
const avCode = a => `${a.b}.${a.o}.${a.x}.${a.c}`;
function avRandom(){ return avCode({b: Math.random() < .5 ? "fn" : "fa", o: Math.floor(Math.random()*9), x: Math.floor(Math.random()*ACC.length), c: Math.floor(Math.random()*COLORS.length)}); }
function avHTML(code, cls){
  const a = avParse(code), col = COLORS[a.c], f = faceOf(a.b, a.o);
  return `<span class="av ${cls || ""}" style="--c1:${col[1]};--c2:${col[2]}"><img src="fj/w/${a.b}-${a.o}.webp" alt="" draggable="false">${a.x ? `<svg viewBox="0 0 100 100" aria-hidden="true">${ACC[a.x].svg(f)}</svg>` : ""}</span>`;
}

/* ---------- قاعدة البيانات: Firestore، أو محلي للتجربة ---------- */
const CFG = {apiKey:"AIzaSyCwfSwC4OrZPsDY2C6c9O6h34Gzl6H6hxM", authDomain:"fenjan-private.firebaseapp.com",
  projectId:"fenjan-private", appId:"1:25723014055:web:af161c6ee0d348fbf48482"};
let FB = null, fs = null;
function loadFB(){
  if(window.FBX) return Promise.resolve(window.FBX);
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "fj/fb.js?v=1"; s.onload = () => res(window.FBX); s.onerror = rej; document.head.appendChild(s); });
}
const DB = LOCAL ? (() => {
  const bc = new BroadcastChannel("tk-local"), subs = new Set();
  const fire = () => subs.forEach(f => f());
  bc.onmessage = fire; addEventListener("storage", fire);      // الرسالة أحياناً توصل قبل ما يتزامن localStorage بين التبويبات
  const K = (c, p) => "tkL:" + c + (p ? ":p:" + p : "");
  const changed = () => { bc.postMessage(1); setTimeout(fire, 0); };
  return {
    async init(){},
    async getRoom(c){ return lsGet(K(c)); },
    async setRoom(c, g){ lsSet(K(c), g); changed(); },
    async delRoom(c){ lsSet(K(c), null); changed(); },
    // ?lag=1 في الاختبار المحلي: كل تبويب تتأخر عليه الحالة بشكل عشوائي (١٠٠–١٢٠٠ms) مثل الشبكة الحقيقية
    watchRoom(c, cb){ let last = ""; const lag = /[?&]lag=1/.test(location.search) && sessionStorage.getItem("tk-me");
      const f = () => { const v = localStorage.getItem(K(c)) || ""; if(v !== last){ last = v; const g = v ? JSON.parse(v) : null; if(lag) setTimeout(() => cb(g), 100 + Math.random() * 1100); else cb(g); } }; subs.add(f); f(); return () => subs.delete(f); },
    async setPlayer(c, p, d){ lsSet(K(c, p), {...(lsGet(K(c, p)) || {}), ...d}); changed(); },
    async delPlayer(c, p){ lsSet(K(c, p), null); changed(); },
    watchPlayers(c, cb){ let last = ""; const f = () => {
        const out = []; for(let i=0;i<localStorage.length;i++){ const k = localStorage.key(i); if(k.startsWith(K(c) + ":p:")) out.push({id:k.slice(K(c).length + 3), ...lsGet(k)}); }
        const s = JSON.stringify(out.sort((a, b) => a.id < b.id ? -1 : 1)); if(s !== last){ last = s; cb(out); } };
      subs.add(f); f(); return () => subs.delete(f); }
  };
})() : {
  async init(){
    if(fs) return; FB = await loadFB();
    const ap = FB.initializeApp(CFG);
    fs = FB.initializeFirestore(ap, {localCache: FB.memoryLocalCache(), experimentalAutoDetectLongPolling: true});
  },
  async getRoom(c){ const s = await FB.getDoc(FB.doc(fs, "tk", c)); return s.exists() ? JSON.parse(s.data().s) : null; },
  async setRoom(c, g){ await FB.setDoc(FB.doc(fs, "tk", c), {s: JSON.stringify(g), t: Date.now()}); },
  async delRoom(c){ await FB.deleteDoc(FB.doc(fs, "tk", c)); },
  // لو صار خطأ في الاستماع (Firestore يوقف المستمع نهائياً بعد أي خطأ) نرجع نشترك من جديد بنفسنا
  watchRoom(c, cb, onErr){ return FB.onSnapshot(FB.doc(fs, "tk", c), s => cb(s.exists() ? JSON.parse(s.data().s) : null, s.metadata.fromCache || s.metadata.hasPendingWrites), e => { console.warn(e); netErr(); onErr && onErr(e); }); },
  async setPlayer(c, p, d){ await FB.setDoc(FB.doc(fs, "tk", c, "p", p), {...d, t: Date.now()}, {merge: true}); },
  async delPlayer(c, p){ await FB.deleteDoc(FB.doc(fs, "tk", c, "p", p)); },
  watchPlayers(c, cb, onErr){ return FB.onSnapshot(FB.collection(fs, "tk", c, "p"), s => cb(s.docs.map(d => ({id: d.id, ...d.data()}))), e => { console.warn(e); netErr(); onErr && onErr(e); }); }
};
let netBad = false;
function netErr(){ netBad = true; render(); }
/* اشتراكات تصلّح نفسها: لو المستمع مات (خطأ، أو الجوال رجع من الخلفية، أو النت رجع) نشترك من جديد */
const subs = {};
function subscribe(kind, code, cb){
  unsubscribe(kind);
  const again = () => { unsubscribe(kind); setTimeout(() => { if(S.code === code && !S.closing) subscribe(kind, code, cb); }, 1500); };
  const cb2 = (...a) => { if(netBad && !S.engine){ netBad = false; render(); } cb(...a); };
  subs[kind] = {code, cb, at: Date.now(), off: (kind === "room" ? DB.watchRoom : DB.watchPlayers)(code, cb2, again)};
}
function unsubscribe(kind){ const s = subs[kind]; if(s){ try{ s.off(); }catch(e){} delete subs[kind]; } }
function resubscribeAll(){ for(const k of Object.keys(subs)){ const s = subs[k]; subscribe(k, s.code, s.cb); } }

/* ---------- الحالة المحلية ---------- */
const S = {
  role: "home",          // home | host | play
  code: "", g: null, players: [],
  me: (LOCAL ? JSON.parse(sessionStorage.getItem("tk-me") || "null") : lsGet("tk-me")) || null,   // {pid, n, a}
  edit: null,                    // مسودة الشخصية وقت الدخول
  joinCode: "", err: "", busy: false, draft: "", sentKey: "", votedKey: "", pickedKey: "",
  offset: 0, timerH: null, hostH: null, sec: null, revealAt: 0, open: {}
};
// في وضع التجربة المحلي كل تبويب لاعب مستقل
const saveMe = () => LOCAL ? sessionStorage.setItem("tk-me", JSON.stringify(S.me)) : lsSet("tk-me", S.me);
if(!S.me || !S.me.pid){ S.me = {pid: rid(10), n: "", a: avRandom()}; saveMe(); }

/* ---------- التلفاز: الحكم ---------- */
// في وضع التجربة المحلي كل تبويب له مفتاحه، عشان تبويبات اللاعبين ما تحسب نفسها المضيف
const HOST_KEY = LOCAL ? "tk-host-" + (sessionStorage.getItem("tkTab") || (sessionStorage.setItem("tkTab", Math.random().toString(36).slice(2)), sessionStorage.getItem("tkTab"))) : "tk-host";
const PICK_S = 20, SCORE_S = 90, INTRO = 2200;      // النتائج والكشف بزر «المتابعة» (٩٠ ثانية احتياط لو المضيف غاب)
// مراحل الكشف (مثل «كلك»): 1 الأجوبة، 2 مين اختار كل جواب، 3 مين كتبه، 4 الجواب الصح
const REVEAL_AT = [0], REVEAL_END = 90000;      // الكشف كله مرة وحدة مثل «كلك»
function freshGame(code, keep){
  return {v:1, st:{}, code, ph:"lobby", r:0, R:10, wt:20, vt:20, cats:CATS.map(c => c.id), used: keep ? keep.used : [],
    pl: keep ? Object.fromEntries(Object.entries(keep.pl).map(([k, p]) => [k, {...p, s:0, d:0}])) : {}, kick: keep ? keep.kick : [],
    ni: keep ? keep.ni : 0, key:"", now:0, end:0};
}
// وضعين مثل «كلك»: tv = شاشة كبيرة تعرض بس، phone = المضيف يفتح من جواله ويلعب، والكل على الجوالات
async function hostCreate(mode){
  S.busy = true; S.err = ""; render();
  try{
    await DB.init();
    let code = "";
    for(let i=0;i<6;i++){ const c = newCode(); if(!(await DB.getRoom(c))){ code = c; break; } }
    if(!code) throw new Error("no code");
    S.g = freshGame(code); S.g.mode = mode === "phone" ? "phone" : "tv"; S.sec = {};
    await DB.setRoom(code, stamp(S.g));
    hostAttach(code);
    if(S.g.mode === "phone") S.edit = {n:S.me.n, ...avParse(S.me.a)};
  }catch(e){ console.error(e); S.err = "ما قدرنا ننشئ الغرفة. تأكد من النت وحاول مرة ثانية."; }
  S.busy = false; render();
}
async function hostResume(saved){
  S.busy = true; render();
  try{
    await DB.init();
    const g = await DB.getRoom(saved.code);
    if(!g){ lsSet(HOST_KEY, null); S.err = "هذي الغرفة انقفلت. افتح غرفة جديدة."; S.busy = false; history.replaceState(null, "", location.pathname + location.search); return render(); }
    S.g = g; S.sec = saved.sec || {}; S.lastCmd = saved.lc || "";
    hostAttach(saved.code);
    if(g.mode === "phone" && !g.pl[S.me.pid]) S.edit = {n:S.me.n, ...avParse(S.me.a)};
  }catch(e){ S.err = "ما قدرنا نرجّع الغرفة."; }
  S.busy = false; render();
}
function hostAttach(code){
  S.engine = true; S.code = code;
  S.role = S.g.mode === "phone" ? "play" : "host";
  const want = S.role === "host" ? "#host" : "#" + code;
  if(location.hash !== want) history.replaceState(null, "", location.pathname + location.search + want);
  subscribe("players", code, list => { S.players = list; S.lastPl = Date.now(); hostSync(); });
  startTicker();
  keepAwake();
  save();
}
// عدّاد التلفاز داخل Worker: كروم يبطّئ مؤقتات التبويب لو انخفى، والـWorker أقل تأثر
function startTicker(){
  if(S.hostH) return;
  try{
    const w = new Worker(URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),200)"], {type:"text/javascript"})));
    w.onmessage = hostTick; S.hostH = w;
  }catch(e){ S.hostH = setInterval(hostTick, 200); }
}
let wake = null;
async function keepAwake(){ try{ if("wakeLock" in navigator && !wake && document.visibilityState === "visible"){ wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => wake = null); } }catch(e){} }
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if(document.hidden){ hiddenAt = Date.now(); return; }
  const long = hiddenAt && Date.now() - hiddenAt > 4000; hiddenAt = 0;
  if(S.engine){
    // المضيف رجع من الخلفية: نثبّت الشاشة، ونرجع نسمع للاعبين من جديد (الاتصال ممكن مات وهو مقفل)، ونرسل الحالة فوراً
    keepAwake();
    if(long && !LOCAL) resubscribeAll();
    if(S.g){ flush(); hostTick(); }
    return;      // المضيف هو الحكم: ما ياخذ الحالة من قاعدة البيانات أبداً (كانت تمسح تغييراته اللي لسه ما انرسلت)
  }
  if(S.role === "play" && S.code) keepAwake();
  if(S.role === "play" && S.code && !LOCAL){
    S.clk = [];        // الساعة ممكن تكون اتغيّرت وهو مقفل
    if(long) resubscribeAll();
    pollRoom();
  }
});
// سفاري يرجّع الصفحة من الذاكرة (زر الرجوع) والاتصالات مقطوعة: نرجع نشترك
addEventListener("pageshow", e => { if(e.persisted && S.code && !LOCAL){ resubscribeAll(); if(S.engine) flush(); else pollRoom(); } });
addEventListener("online", () => { if(S.code && !LOCAL){ resubscribeAll(); if(S.engine) flush(); else pollRoom(); } });
function save(){ lsSet(HOST_KEY, {code:S.code, g:S.g, sec:S.sec, lc:S.lastCmd, at:Date.now()}); }
let saveT = null;
function saveSoon(){ if(!saveT) saveT = setTimeout(() => { saveT = null; if(!S.closing) save(); }, 500); }
function stamp(g){
  const now = Date.now();
  // لو الكتابة تأخرت (شبكة بطيئة)، نأجّل بداية المرحلة شوي عشان توصل الكل قبل لحظة القلب
  if(g.t0 && g.key !== S.pushedKey){
    const need = now + lead(g) * 0.7;
    if(g.t0 < need){ const d = need - g.t0; g.t0 += d; if(g.end) g.end += d; if(g.rv && g.rv.t0) g.rv.t0 += d; }
    S.pushedKey = g.key;
  }
  g.now = now; return g;
}
/* ---------- المزامنة ----------
   - كتابة وحدة بس في الطريق: لو الشبكة بطيئة ما تتكدّس كتابات قديمة، وأول ما توصل نرسل أحدث حالة.
   - كل مرحلة جديدة لها وقت بداية مشترك (g.t0) بعد LEAD من الآن، فكل الأجهزة (التلفاز والجوالات)
     تقلب الشاشة بنفس اللحظة بدل ما كل جهاز يقلب أول ما توصله الحالة.
   - ساعة كل جوال تتصحّح على ساعة المضيف بأقل فرق شفناه (اللي وصلت فيه الحالة أسرع شي). */
/* - المرحلة الجديدة (مفتاح جديد) تنرسل فوراً بدون انتظار، حتى لو فيه كتابة في الطريق، عشان ما يتأخر أحد.
   - لو كتابة علقت أكثر من 4 ثواني (نت ضعيف) ما نوقف عليها، نرسل الأحدث.
   - LEAD: كم نسبق لحظة القلب المشتركة. في الوضع الكلاسيكي (جوالات بس) قصيرة عشان الضغطة تحس فيها فوراً. */
let pushT = null, lastPush = 0, inFlight = 0, inFlightAt = 0, dirty = false;
const PUSH_GAP = 250, BEAT = 2500, STUCK = 4000;
const lead = g => (g || S.g || {}).mode === "phone" ? 450 : 800;
function push(){
  if(S.closing) return;
  saveSoon(); render();
  if(S.g && S.g.key !== S.flushedKey) return flush();
  if(inFlight && Date.now() - inFlightAt < STUCK){ dirty = true; return; }
  if(pushT) return;
  pushT = setTimeout(flush, Math.max(0, lastPush + PUSH_GAP - Date.now()));
}
function flush(){
  clearTimeout(pushT); pushT = null; if(S.closing || !S.g) return;
  inFlight++; inFlightAt = Date.now(); dirty = false; lastPush = Date.now(); S.flushedKey = S.g.key;
  DB.setRoom(S.code, stamp(S.g)).then(() => { if(netBad){ netBad = false; render(); } })
    .catch(e => { console.warn(e); netBad = true; render(); dirty = true; })
    .finally(() => { inFlight = Math.max(0, inFlight - 1); if(dirty && !pushT && !inFlight) pushT = setTimeout(flush, Math.max(0, lastPush + PUSH_GAP - Date.now())); });
}
// نبضة كل ثانيتين ونص عشان الجوالات تصحّح ساعتها وتعرف إن المضيف موجود حتى لو ما تغيّر شي
setInterval(() => {
  if(!S.engine || !S.g || S.closing || pushT || Date.now() - lastPush < BEAT - 200) return;
  if(inFlight && Date.now() - inFlightAt < STUCK) return;
  flush();
}, 500);
function clockSample(g, stale){
  if(!g || !g.now || stale) return;
  const t = Date.now(), o = t - g.now;
  S.clk = (S.clk || []).filter(x => t - x.at < 90000); S.clk.push({o, at:t});
  S.offset = Math.min(...S.clk.map(x => x.o));
}
const syncNow = () => Date.now() - (S.engine ? 0 : S.offset);
const order = g => Object.keys(g.pl).sort((a, b) => g.pl[a].i - g.pl[b].i);
const pdoc = id => S.players.find(p => p.id === id);
function active(g){ return order(g).filter(id => pdoc(id)); }      // اللاعبين اللي وثيقتهم موجودة
function setPhase(g, ph, ms){
  g.ph = ph; g.key = g.r + "-" + ph + "-" + rid(3);
  g.t0 = Date.now() + lead(g);                    // الكل يقلب الشاشة بهاللحظة
  g.end = ms ? g.t0 + ms : 0;
  S.said5 = false;
}
function hostSync(){
  const g = S.g; if(!g) return;
  let ch = false;
  for(const p of S.players){
    if(g.kick.includes(p.id)) continue;
    if(!g.pl[p.id] && p.n){ g.pl[p.id] = {n:String(p.n).slice(0, 14), a:p.a, s:0, d:0, i:g.ni++}; ch = true; }
    else if(g.pl[p.id] && (g.pl[p.id].n !== p.n || g.pl[p.id].a !== p.a) && p.n){ g.pl[p.id].n = String(p.n).slice(0, 14); g.pl[p.id].a = p.a; ch = true; }
  }
  if(g.ph === "lobby"){ for(const id of Object.keys(g.pl)) if(!pdoc(id)){ delete g.pl[id]; ch = true; } }
  // المضيف (👑): أول لاعب يدخل، ويدير اللعبة من جواله مثل «كلك»
  if(!g.adm || !g.pl[g.adm] || !pdoc(g.adm)){
    const first = order(g).find(id => pdoc(id));
    if((first || "") !== (g.adm || "")){ g.adm = first || ""; S.lastCmd = first ? (pdoc(first).m || "") : ""; ch = true; }
  }
  const ad = g.adm && pdoc(g.adm);
  if(ad && ad.m && ad.m !== S.lastCmd){
    S.lastCmd = ad.m; save();
    const [cmd, arg, , k] = String(ad.m).split("|");
    // «المتابعة» مربوطة بالمرحلة اللي انضغطت فيها: لو انضغطت مرتين ما تقفز مرحلتين
    const ok = ["start","rounds","wt","again","cat","allcats","rand"].includes(cmd) || (cmd === "skip" && (g.ph === "score" || g.ph === "reveal") && (!k || k === g.key));
    if(ok){ if(ch) push(); hostAct(cmd, arg); return hostTick(); }
  }
  if(ch) push(); else render();
  hostTick();
}
function playable(g){ const used = new Set(g.used); return g.cats.filter(id => CAT[id] && CAT[id].qs.some((_, i) => !used.has(id + "-" + i))); }
function startGame(){
  const g = S.g;
  if(active(g).length < 2) return;
  for(const id of Object.keys(g.pl)) if(!pdoc(id)) delete g.pl[id];
  Object.values(g.pl).forEach(p => { p.s = 0; p.d = 0; });
  g.r = 0; nextRound();
}
function nextRound(){
  const g = S.g, ids = active(g), cats = playable(g);
  if(g.r >= g.R || !cats.length || ids.length < 2) return endGame();
  g.r++;
  Object.values(g.pl).forEach(p => p.d = 0);
  g.pk = ids[(g.r - 1) % ids.length];
  g.ch = shuffle(cats).slice(0, 5);
  delete g.q; delete g.opts; delete g.rv; delete g.a; delete g.sub; delete g.vot; S.sub = []; S.vot = []; g.bad = {}; g.cat = "";
  setPhase(g, "pick", PICK_S * 1000);
  push();
}
function startWrite(catId){
  const g = S.g, used = new Set(g.used);
  const c = CAT[catId] || CAT[playable(g)[0]];
  const left = c.qs.map((_, i) => c.id + "-" + i).filter(id => !used.has(id));
  const qid = left[Math.floor(Math.random() * left.length)];
  g.used.push(qid); g.cat = c.id;
  g.q = {t:Q[qid].q, img:Q[qid].img, h:kindHint(qid)};
  S.sec = {qid};
  S.sub = []; g.bad = {};
  setPhase(g, "write", g.wt * 1000 + INTRO);      // صفحة «الجولة N» لحالها أول، وبعدها السؤال بوقته كامل
  push();
}
function fakesNow(){
  const g = S.g, q = Q[S.sec.qid], out = {}, bad = {};
  for(const id of active(g)){
    const p = pdoc(id);
    if(p && p.fk === g.key && p.f && String(p.f).trim()){
      const t = String(p.f).trim().slice(0, 60);
      if(isRight(t, q)) bad[id] = t; else out[id] = t;
    }
  }
  return {out, bad};
}
function startVote(){
  const g = S.g, q = Q[S.sec.qid], {out} = fakesNow();
  const groups = new Map();
  for(const [id, t] of Object.entries(out)){ const k = norm(t); if(!groups.has(k)) groups.set(k, {t, by:[]}); groups.get(k).by.push(id); }
  const items = shuffle([...groups.values(), {t:q.a, by:[], tr:1}]);
  S.sec.items = items;
  g.opts = items.map(x => x.t);
  S.vot = [];
  if(items.length < 2){ return startReveal(); }
  setPhase(g, "vote", g.vt * 1000);
  push();
}
function hideOpt(i){
  const g = S.g; if(g.ph !== "vote" || !S.sec.items || S.sec.items[i].tr) return;
  S.sec.items.splice(i, 1); g.opts = S.sec.items.map(x => x.t);
  const k = g.key; setPhase(g, "vote", Math.max(8000, g.end - Date.now() - lead(g)));     // مفتاح جديد عشان الكل يعيد التصويت
  S.vot = []; void k;
  push();
}
function startReveal(){
  const g = S.g, items = S.sec.items || [{t:Q[S.sec.qid].a, by:[], tr:1}];
  items.forEach(x => x.vs = []);
  for(const id of active(g)){
    const p = pdoc(id);
    if(p && p.vk === g.key && Number.isInteger(p.v) && items[p.v]) items[p.v].vs.push(id);
  }
  const gain = {};
  const add = (id, n) => { if(g.pl[id]) gain[id] = (gain[id] || 0) + n; };
  for(const it of items){ if(it.tr) it.vs.forEach(id => add(id, 2)); else it.by.forEach(a => add(a, it.vs.filter(v => !it.by.includes(v)).length)); }
  for(const [id, n] of Object.entries(gain)){ g.pl[id].s += n; g.pl[id].d = n; }
  const truth = items.find(x => x.tr);
  // إحصائيات للألقاب والجوائز (منفصلة عن النقاط)
  g.st = g.st || {};
  const st = id => g.st[id] || (g.st[id] = {f:0, c:0, t:0, o:0, best:null});
  let leg = null;
  for(const it of items){
    if(it.tr){ it.vs.forEach(id => st(id).c++); continue; }
    const vic = it.vs.filter(v => !it.by.includes(v));
    it.vs.forEach(v => { if(it.by.includes(v)) st(v).o++; else st(v).t++; });
    it.by.forEach(a => { const s0 = st(a); s0.f += vic.length; if(vic.length && (!s0.best || vic.length > s0.best.n)) s0.best = {t:it.t, n:vic.length}; });
    const others = active(g).filter(id => !it.by.includes(id));
    if(vic.length >= 2 && vic.length === others.length) leg = it.by;
  }
  g.rv = {items: items.map(x => ({t:x.t, by:x.by, vs:x.vs, tr:x.tr ? 1 : 0})), at: active(g), leg};      // نفس ترتيب التصويت
  g.a = truth.t;
  setPhase(g, "reveal", 0);
  g.rv.t0 = g.t0;
  g.end = g.t0 + REVEAL_END;
  S.revealAt = g.rv.t0; S.lastStep = 0;
  push();
}
function toScores(){ setPhase(S.g, "score", SCORE_S * 1000); push(); }
function endGame(){
  const g = S.g;
  setPhase(g, "end", 0);
  push();
}
// الكل خلّص؟ اللي جواله مقفل أو طالع من الصفحة (👀) ما ننتظره، بشرط إن فيه واحد على الأقل خلّص
function doneAll(ids, ok){
  const here = ids.filter(id => !(pdoc(id) || {}).w || ok(id));
  return here.length > 0 && here.every(ok) && ids.some(ok);
}
function hostTick(){
  const g = S.g; if(!g || !S.engine) return;
  const now = Date.now(), left = g.end ? g.end - now : Infinity, ids = active(g);
  if(g.ph === "pick"){
    const p = pdoc(g.pk);
    if(p && p.ck === g.key && g.ch.includes(p.c)) return startWrite(p.c);
    // صاحب الدور طلع من الصفحة (جواله انقفل): ما ننتظره ٢٠ ثانية، نختار عنه بعد ٤ ثواني
    if(left <= 0 || !p || (p.w && now - g.t0 > 4000)) return startWrite(g.ch[Math.floor(Math.random() * g.ch.length)]);
  }
  else if(g.ph === "write"){
    const {out, bad} = fakesNow(), sub = Object.keys(out).sort();
    if(sub.join() !== (S.sub || []).join()){ S.sub = sub; render(); }
    if(JSON.stringify(bad) !== JSON.stringify(g.bad || {})){ g.bad = bad; push(); }
    if(left <= 0 || doneAll(ids, id => out[id])) return startVote();
  }
  else if(g.ph === "vote"){
    const items = S.sec.items || [];
    const can = ids;
    const vot = can.filter(id => { const p = pdoc(id); return p && p.vk === g.key && Number.isInteger(p.v) && items[p.v]; }).sort();
    if(vot.join() !== (S.vot || []).join()){ S.vot = vot; render(); }
    if(left <= 0 || doneAll(can, id => vot.includes(id))) return startReveal();
  }
  else if(g.ph === "reveal"){
    const step = revStep();
    if(step !== S.lastStep){ S.lastStep = step; render(); }
    if(now - g.rv.t0 > REVEAL_END) return toScores();
    void step;
  }
  else if(g.ph === "score"){ if(left <= 0) return nextRound(); }
  tickTimers();
}
function hostAct(a, v){
  const g = S.g;
  if(a === "start") startGame();
  else if(a === "rounds") { g.R = +v; push(); }
  else if(a === "wt") { g.wt = +v; push(); }
  else if(a === "cat") { g.cats = g.cats.includes(v) ? g.cats.filter(x => x !== v) : [...g.cats, v]; push(); }
  else if(a === "allcats") { g.cats = g.cats.length === CATS.length ? [] : CATS.map(c => c.id); push(); }
  else if(a === "rand") { g.cats = shuffle(CATS.map(c => c.id)).slice(0, 6); push(); }
  else if(a === "kick") { delete g.pl[v]; g.kick.push(v); DB.delPlayer(S.code, v).catch(() => {}); push(); }
  else if(a === "skip" && g.ph === "score") nextRound();
  else if(a === "skip" && g.ph === "reveal") toScores();
  else if(a === "skip-any") {
    if(g.ph === "pick") startWrite(g.ch[0]);
    else if(g.ph === "write") startVote();
    else if(g.ph === "vote") startReveal();
    else if(g.ph === "reveal") toScores();
    else if(g.ph === "score") nextRound();
  }
  else if(a === "end" && S.g.ph === "score") endGame();
  else if(a === "again") { S.g = freshGame(S.code, g); S.sec = {}; push(); }
  else if(a === "close") {
    lsSet(HOST_KEY, null); if(S.hostH && S.hostH.terminate) S.hostH.terminate(); else clearInterval(S.hostH);
    S.closing = true; clearTimeout(pushT); Object.keys(subs).forEach(unsubscribe);
    const code = S.code, ids = S.players.map(p => p.id);
    Promise.allSettled([...ids.map(id => DB.delPlayer(code, id)), code ? DB.delRoom(code) : null])
      .finally(() => { history.replaceState(null, "", location.pathname + location.search); location.reload(); });
  }
  else if(a === "full") { const d = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen && d.requestFullscreen()).catch?.(() => {}); }
}

/* ---------- الجوال: اللاعب ---------- */
async function playJoin(code){
  code = String(code || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  if(code.length !== 4){ S.err = "رمز الغرفة 4 حروف"; return render(); }
  S.busy = true; S.err = ""; render();
  try{
    await DB.init();
    const g = await DB.getRoom(code);
    if(!g){ S.err = "ما لقينا غرفة بهذا الرمز"; S.busy = false; return render(); }
    S.role = "play"; S.code = code; S.g = g; S.lastSnap = Date.now();
    if(location.hash.slice(1) !== code) history.replaceState(null, "", location.pathname + location.search + "#" + code);
    subscribe("room", code, (g2, stale) => applyRoom(g2, stale));
    subscribe("players", code, list => { S.players = list; S.lastPl = Date.now(); render(); });
    S.clk = []; S.offset = Date.now() - g.now;
    clearInterval(S.timerH); S.timerH = setInterval(tickTimers, 200);
    keepAwake();      // الآيفون يقفل الشاشة بعد ٣٠ ثانية، والجوال المقفل يفوّت اللعبة
    if(g.pl[S.me.pid] && !(g.kick || []).includes(S.me.pid)) await DB.setPlayer(code, S.me.pid, {n:S.me.n, a:S.me.a});
    else S.edit = {n:S.me.n, ...avParse(S.me.a)};
  }catch(e){ console.error(e); S.err = "صار خطأ في الاتصال. حاول مرة ثانية."; }
  S.busy = false; render();
}
function onNewKey(g){ S.draft = ""; S.err = ""; void g; }
// كل حالة توصل من المضيف (من المستمع أو من السؤال المباشر) تمر من هنا
function applyRoom(g2, stale, polled){
  if(S.engine) return;
  if(g2 && S.g && g2.now && S.g.now && g2.now < S.g.now) return;      // حالة أقدم من اللي عندنا (من الكاش)
  if(!g2 && polled) return;                                           // السؤال المباشر ما نعتمد عليه في قفل الغرفة، المستمع يكفي
  if(!stale) S.lastSnap = Date.now();
  if(g2 && S.g && g2.now === S.g.now && g2.key === S.g.key) return;   // نفس الحالة، ما في داعي نرسم
  if(g2 && S.g && g2.key !== S.g.key) onNewKey(g2);
  if(!polled) clockSample(g2, stale);
  S.g = g2; render();
}
/* الحارس: المضيف يرسل نبضة كل ٢٫٥ ثانية. لو ما وصلنا شي من المستمع ٤ ثواني، نسأل قاعدة البيانات مباشرة،
   ولو طوّل (المستمع علق) نشترك من جديد. وكذا نعرف إذا المضيف نفسه طلع (جواله انقفل) ونقول للاعبين. */
let polling = false;
function pollRoom(){
  if(polling || !S.code || S.engine || LOCAL) return;
  polling = true;
  DB.getRoom(S.code).then(g2 => { if(g2 && (!S.g || !S.g.now || g2.now > S.g.now)){ const lag = S.g && S.g.now ? g2.now - S.g.now : 0; applyRoom(g2, false, true); if(lag > 3000) S.staleSub = (S.staleSub || 0) + 1; } })
    .catch(() => {}).finally(() => { polling = false; });
}
setInterval(() => {
  if(S.role !== "play" || S.engine || !S.code || !S.g || document.hidden) return;
  const age = Date.now() - (S.lastSnap || 0);
  if(age > 4000 && Date.now() - (S.lastPoll || 0) > (hostAway() ? 6000 : 1400)){ S.lastPoll = Date.now(); pollRoom(); }
  // المستمع ميت والمضيف شغّال (السؤال المباشر جاب حالة أحدث بكثير): نشترك من جديد
  if(S.staleSub >= 2 || age > 15000 && Date.now() - ((subs.room || {}).at || 0) > 15000){ S.staleSub = 0; resubscribeAll(); }
  const away = hostAway();
  if(away !== S.wasAway){ S.wasAway = away; render(); }
}, 1500);
// المضيف ما كتب شي من ٨ ثواني (النبضة كل ٢٫٥): غالباً جواله انقفل أو طلع من الصفحة
function hostAway(){ const g = S.g; return !!(g && g.now && !S.engine && S.role === "play" && syncNow() - g.now > 8000); }
async function playSave(){
  const e = S.edit; const n = String(e.n || "").trim().slice(0, 14);
  if(!n){ S.err = "اكتب اسمك"; return render(); }
  S.me = {...S.me, n, a: avCode(e)}; saveMe();
  S.edit = null; S.err = ""; render();
  try{ await DB.setPlayer(S.code, S.me.pid, {n:S.me.n, a:S.me.a}); }catch(err){ S.err = "ما وصل، حاول مرة ثانية"; render(); }
}
async function playSend(field, val){
  const g = S.g, d = {};
  if(field === "f"){ d.f = String(val).trim().slice(0, 60); d.fk = g.key; S.sentKey = g.key; S.sentText = d.f; }
  if(field === "v"){ d.v = val; d.vk = g.key; S.votedKey = g.key; S.votedIdx = val; }
  if(field === "c"){ d.c = val; d.ck = g.key; S.pickedKey = g.key; S.picked = val; }
  S.err = ""; draw();      // الشاشة تتغيّر فوراً مع الضغطة (قبل ما تتغيّر المرحلة)، بدون ما ننتظر الشبكة
  for(let i = 0; i < 3; i++){
    try{ await DB.setPlayer(S.code, S.me.pid, d); return; }catch(e){ console.warn(e); await sleep(700); }
    if(!S.g || S.g.key !== d.fk && S.g.key !== d.vk && S.g.key !== d.ck) return;      // المرحلة خلصت
  }
  // ما وصل بعد ٣ محاولات: نرجّع الشاشة عشان يقدر يضغط مرة ثانية
  if(field === "f" && S.sentKey === d.fk) S.sentKey = "";
  if(field === "v" && S.votedKey === d.vk) S.votedKey = "";
  if(field === "c" && S.pickedKey === d.ck) S.pickedKey = "";
  S.err = "ما وصل، تأكد من النت واضغط مرة ثانية"; render();
}
function adminCmd(cmd, arg){
  if(!S.g || S.g.adm !== S.me.pid) return;
  if(cmd === "skip" && S.g.ph !== "score" && S.g.ph !== "reveal") return;
  if(cmd === "skip" && S.admBusy === S.g.key + "|skip") return;      // ضغطتين ورا بعض على نفس الشاشة
  S.admBusy = S.g.key + "|" + cmd;      // الزر يتغيّر فوراً لين تتغيّر المرحلة
  draw();
  if(S.engine) return hostAct(cmd, arg);
  const m = cmd + "|" + (arg ?? "") + "|" + rid(4) + "|" + S.g.key;
  DB.setPlayer(S.code, S.me.pid, {m}).catch(() => { S.admBusy = ""; S.err = "ما وصل الأمر، حاول مرة ثانية"; render(); });
}
const isAdm = () => S.g && S.g.adm === S.me.pid;
function admBar(){
  const g = S.g; if(!isAdm()) return "";
  if(g.ph === "lobby" || g.ph === "pick" || g.ph === "write" || g.ph === "vote") return "";
  const busy = S.admBusy === g.key + "|skip", dis = busy ? `disabled class="gbtn wide busy"` : `class="gbtn wide"`;
  if(g.ph === "reveal") return `<div class="admbar"><button ${dis} data-a="adm" data-v="skip">${busy ? "لحظة…" : "المتابعة ◀"}</button></div>`;
  if(g.ph === "end") return `<div class="admbar"><span>👑 أنت المضيف</span><button class="gbtn" data-a="adm" data-v="again">لعبة جديدة</button>${S.engine ? `<button data-a="adm" data-v="close">قفل الغرفة</button>` : ""}</div>`;
  if(g.ph !== "score") return "";
  return `<div class="admbar"><span>👑 أنت المضيف</span><button ${busy ? `disabled class="gbtn busy"` : `class="gbtn"`} data-a="adm" data-v="skip">${busy ? "لحظة…" : (g.r >= g.R ? "النتيجة النهائية" : "المتابعة") + " ◀"}</button></div>`;
}
// مثل «كلك»: لو اللاعب طلع من الصفحة وقت السؤال، شخصيته تتعلّم على الشاشة
document.addEventListener("visibilitychange", () => {
  if(S.role !== "play" || !S.g) return;
  const away = document.hidden && S.g.ph !== "lobby" && S.g.ph !== "end" ? 1 : 0;
  if(away === (S.away || 0) || !S.g.pl[S.me.pid]) return;      // نكتب بس لو تغيّر، عشان ما نرجّع وثيقة انمسحت
  S.away = away;
  DB.setPlayer(S.code, S.me.pid, {w: away}).catch(() => {});
});
const myP = () => pdoc(S.me.pid);

/* ---------- العدّاد ---------- */
// خطوة الكشف تنحسب من الوقت في كل جهاز، بدون ما التلفاز يكتب كل خطوة
function revStep(){ const g = S.g; if(!g || !g.rv || !g.rv.t0) return 0; const now = syncNow();
  const t = now - g.rv.t0; let st = 0; REVEAL_AT.forEach((x, i) => { if(t >= x) st = i + 1; }); return st; }
function leftMs(){ const g = S.g; if(!g || !g.end) return 0; return Math.max(0, g.end - syncNow()); }
function totalMs(){ const g = S.g; return g.ph === "reveal" ? REVEAL_END : g.ph === "pick" ? PICK_S*1000 : g.ph === "write" ? g.wt*1000 : g.ph === "vote" ? g.vt*1000 : g.ph === "score" ? SCORE_S*1000 : 1; }
function tickTimers(){
  if(!S.g) return;
  if(S.g.ph === "reveal"){ const st = revStep(); if(st !== S.shownStep){ S.shownStep = st; render(); return; } }
  if(S.g.ph === "write"){ const ii = inIntro(); if(ii !== S.wasIntro){ S.wasIntro = ii; render(); return; } }
  const l = leftMs(), t = totalMs(), s = Math.ceil(l / 1000);
  const timed = ["pick","write","vote"].includes(S.g.ph);
  // نكتب بس اللي تغيّر: كل كتابة في الصفحة تكلّف الجوال إعادة حساب ورسم
  const txt = timeTxt();
  document.querySelectorAll(".tktime").forEach(el => { if(el.textContent !== txt) el.textContent = txt; });
  const hurry = timed && s <= 10 && l > 0;
  if(hurry !== document.body.classList.contains("hurry")) document.body.classList.toggle("hurry", hurry);
  S.hurry = hurry;
  const p = ringP();
  document.querySelectorAll(".tkring").forEach(el => { if(el.style.getPropertyValue("--p") !== p) el.style.setProperty("--p", p); });
}
function timeTxt(){ const s = Math.ceil(leftMs() / 1000); return arNum(Math.floor(s / 60)) + ":" + arNum(String(s % 60).padStart(2, "0")); }
function ringP(){ const g = S.g; return !g || !g.end ? "1.000" : (leftMs() / totalMs()).toFixed(3); }
const ring = () => `<div class="ringw"><div class="tkring"></div><b class="tktime">${arNum(Math.ceil(leftMs()/1000))}</b></div>`;

/* ---------- الشاشات ---------- */
const logo = cls => `<img class="tklogo ${cls || ""}" src="fj/logo-trick.webp" alt="لعبة الخدعة">`;
function link(code){ return location.origin + location.pathname + (LOCAL ? "?local=1" : "") + "#" + code; }
const qrMemo = {};
function qrSVG(text){
  if(qrMemo[text]) return qrMemo[text];
  try{ const q = qrcode(0, "M"); q.addData(text, "Byte"); q.make(); return (qrMemo[text] = q.createSvgTag({cellSize:4, margin:2, scalable:true})); }catch(e){ return ""; }
}

/* --- أقسام الفئات وأغلفتها (مثل «كلك»: أقسام ملونة بأيقونة، وكل فئة لها غلاف) --- */
const SECS = [
  {id:"oman", n:"عُمان والأمثال", ic:"🇴🇲", c:"#c0202d", cats:["tom","tprov"]},
  {id:"mix", n:"منوعات", ic:"❓", c:"#e0528a", cats:["tgk","twrd","tword"]},
  {id:"geo", n:"دول وجغرافيا", ic:"🗺️", c:"#e8792b", cats:["tflagimg","tgeo"]},
  {id:"hist", n:"تاريخ وإسلاميات", ic:"📜", c:"#178a48", cats:["tisl","thist"]},
  {id:"sci", n:"علوم وطبيعة", ic:"🔬", c:"#7b2c8f", cats:["tani","tbody","tspace"]},
  {id:"fun", n:"رياضة وترفيه", ic:"⚽", c:"#2d5bb8", cats:["tfoot","tsp","tfood"]}
];
CATS.forEach(c => { if(!SECS.some(s => s.cats.includes(c.id))) SECS[1].cats.push(c.id); });
const secOf = id => SECS.find(s => s.cats.includes(id)) || SECS[1];
const COVERS = Object.fromEntries("tgeo tflagimg tisl tani tgk tsp twrd thist tfood tbody tfoot tword tspace tom tprov".split(" ").map(k => [k, 1]));   // أغلفة مرسومة (بالتعاون مع ChatGPT) في fj/cv/<id>.webp
function cover(id, cls){
  const c = CAT[id] || {}, col = catCol(id);
  const art = COVERS[id] ? `<img src="fj/cv/${id}.webp" alt="" draggable="false">` : `<span class="cvemo">${c.icon || "❓"}</span>`;
  return `<span class="cover ${cls || ""} ${COVERS[id] ? "art" : ""}" style="--cc:${col}">${art}<b class="cvt">${esc(c.name || "")}</b></span>`;
}

function vHome(){
  const saved = lsGet(HOST_KEY), canBack = saved && saved.code && Date.now() - (saved.at || 0) < 6 * 3600e3;
  return `<div class="home">
    <a class="back" href="./" aria-label="الرئيسية">⌂</a>
    ${logo("big")}
    <p class="lead">كل واحد يكتب جواب مزيّف يخدع فيه الباقين، وبعدين الكل يدوّر على الجواب الصح!</p>
    <div class="modes">
      <button class="mode m1" data-a="create" data-v="phone" ${S.busy ? "disabled" : ""}><b>كلاسيكي</b><span class="mic">📱📱📱</span><small>كل شخص يلعب على جواله، وأنت المضيف</small></button>
      <button class="mode m2" data-a="create" data-v="tv" ${S.busy ? "disabled" : ""}><b>ديوانية</b><span class="mic">📺</span><small>اربط التلفاز، والجميع يستخدم جواله</small></button>
    </div>
    <div class="card joincard">
      <h2>🔑 عندي رمز غرفة</h2>
      <div class="coderow"><input id="jc" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="ABCD" value="${esc(S.joinCode)}"><button class="gbtn" data-a="join" ${S.busy ? "disabled" : ""}>ادخل</button></div>
    </div>
    ${canBack ? `<button class="lnk" data-a="resume">أكمل اللعبة السابقة (${esc(saved.code)})</button>` : ""}
    ${S.err ? `<p class="err">${esc(S.err)}</p>` : ""}
    <details class="how"><summary>طريقة اللعب</summary>
      <ol><li>كل جولة واحد منكم يختار الفئة من خمس فئات.</li><li>يطلع سؤال، وكل واحد يكتب جواب مزيّف يقنع فيه الباقين.</li><li>تطلع كل الأجوبة مع الجواب الصح، وكل واحد يختار اللي يظنه صح.</li><li><b>نقطتين</b> لمن يختار الصح، و<b>نقطة</b> لك عن كل واحد ينخدع بجوابك.</li></ol>
    </details>
  </div>`;
}

/* --- الغرفة (نفسها في التلفاز والجوال، مثل «كلك») --- */
const canEdit = () => S.role === "host" || isAdm();
const MAXP = 12;
function panel(key, title, body, openDef){
  const open = S.open[key] ?? openDef;
  return `<section class="panel ${open ? "open" : ""}"><button class="phead" data-a="tog" data-v="${key}"><span class="chev">${open ? "▲" : "▼"}</span><b>${title}</b></button>${open ? `<div class="pbody">${body}</div>` : ""}</section>`;
}
function playersPanel(){
  const g = S.g, ids = order(g).filter(id => pdoc(id) || S.role === "host");
  return `<section class="panel players"><div class="ribbon">اللاعبون</div><div class="pcount">${arNum(String(ids.length).padStart(2, "0"))} / ${arNum(MAXP)}</div>
    <div class="pgrid">${ids.map(id => `<div class="pp big">${avHTML(g.pl[id].a)}<span class="nm">${id === g.adm ? "👑 " : ""}${esc(g.pl[id].n)}</span>${S.role === "host" ? `<button class="kick" data-a="kick" data-v="${id}" title="طلّعه">✕</button>` : ""}</div>`).join("")}
      <button class="addp" data-a="share" title="ادعُ لاعبين">＋</button></div></section>`;
}
function sharePanel(){
  return `<div class="sharebox"><div class="qr">${qrSVG(link(S.code))}</div><p>امسح الرمز للانضمام إلى الغرفة</p>
    <div class="rcode">رمز الغرفة <b>${esc(S.code)}</b></div><button class="gbtn wide" data-a="share">📤 مشاركة الرابط</button></div>`;
}
function setRow(label, sub, key, opts, cur, unit){
  const ed = canEdit();
  return `<div class="setrow"><div><b>${label}</b><small>${sub}</small></div><div class="segs">${opts.map(x => `<button data-a="cfg" data-v="${key}" data-x="${x}" class="${cur === x ? "on" : ""}" ${ed ? "" : "disabled"}>${arNum(x)}${unit || ""}</button>`).join("")}</div></div>`;
}
function settingsPanel(){
  const g = S.g;
  return setRow("الوقت لكل جولة", "عدد الثواني المسموح بها لكتابة الجواب", "wt", [15,20,30,45], g.wt, "ث")
    + setRow("عدد الجولات", "عدد الجولات في اللعبة", "rounds", [5,10,15,20], g.R);
}
function catsPanel(){
  const g = S.g, ed = canEdit(), sel = new Set(g.cats), q = norm(S.cq || "");
  const all = g.cats.length === CATS.length;
  const head = `<div class="catshead"><div class="ctabs"><span>🗂️</span><span>❓</span><span>⚽</span></div><div class="ribbon purple">الفئات</div></div>
    <div class="cattools">${ed ? `<button data-a="cfg" data-v="allcats" class="${all ? "on" : ""}">${all ? "✓ " : ""}الكل</button><button data-a="cfg" data-v="rand" title="اختيار عشوائي">🎲</button>` : ""}
      <label class="csearch">🔍<input id="cq" placeholder="ابحث عن فئة" value="${esc(S.cq || "")}" autocomplete="off"></label></div>`;
  const secs = SECS.map(s => {
    const cats = s.cats.filter(id => CAT[id] && (!q || norm(CAT[id].name).includes(q)));
    if(!cats.length) return "";
    const n = s.cats.filter(id => sel.has(id)).length, open = S.open["s-" + s.id] ?? true;
    return `<div class="csec"><button class="csh" data-a="tog" data-v="s-${s.id}" style="--sc:${s.c}"><span class="sic">${s.ic}</span><b>${s.n}</b><span class="scnt">${arNum(n)} / ${arNum(s.cats.length)}</span><span class="chev">${open ? "▲" : "▼"}</span></button>
      ${open ? `<div class="cgrid">${cats.map(id => `<button class="ctile ${sel.has(id) ? "on" : ""}" ${ed ? `data-a="cfg" data-v="cat" data-x="${id}"` : "disabled"}>${cover(id)}<span class="qn">${arNum(CAT[id].qs.length)} سؤال</span>${sel.has(id) ? `<i class="ck">✓</i>` : ""}</button>`).join("")}</div>` : ""}</div>`;
  }).join("");
  return `<section class="panel cats">${head}${secs}</section>`;
}
function lobbyBar(){
  const g = S.g, n = active(g).length, ok = n >= 2 && g.cats.length;
  const btn = canEdit() ? `<button class="gbtn wide" data-a="cfg" data-v="start" ${ok ? "" : "disabled"}>${n < 2 ? "ننتظر لاعب ثاني…" : !g.cats.length ? "اختر فئة على الأقل" : "ابدأ اللعبة"}</button>`
    : `<div class="waitadm">بانتظار ${g.pl[g.adm] ? `<b>${esc(g.pl[g.adm].n)}</b> 👑` : "المضيف"} يبدأ اللعبة…</div>`;
  return `<div class="lobbybar"><div class="lbinfo">${arNum(g.cats.length)} فئة • ${arNum(String(n).padStart(2, "0"))} لاعبين</div>${btn}</div>`;
}
function lobbyBody(){
  const tv = S.role === "host";
  return `${playersPanel()}
    ${tv ? "" : panel("share", "المشاركة", sharePanel(), isAdm() && S.g.mode === "phone")}
    ${panel("settings", "إعدادات اللعبة", settingsPanel(), false)}
    ${catsPanel()}
    ${!tv ? `<button class="lnk" data-a="eopen">غيّر شخصيتك</button>` : ""}`;
}

/* --- الشريط الفوقي: الجولة + العدّاد الدائري + الثواني (مثل «كلك») --- */
function myState(){
  const g = S.g; if(!g || !g.rv) return "";
  const it = g.rv.items.find(x => x.vs.includes(S.me.pid));
  return !it ? "none" : it.tr ? "ok" : "bad";
}
function hud(){
  const g = S.g; if(!g || !g.r) return "";
  const ph = g.ph, timed = ["pick","write","vote"].includes(ph);
  let mid = `<div class="hring"><div class="tkring" style="--p:${ringP()}"></div><span class="hic">❄</span></div>`;
  if(ph === "reveal"){ const st = S.role === "host" ? "" : myState(); mid = `<div class="hring st-${st || "x"}"><span class="hic">${st === "ok" ? "✓" : st === "bad" ? "✕" : "✦"}</span></div>`; }
  if(ph === "score" || ph === "end") mid = `<div class="hring st-crown"><span class="hic">👑</span></div>`;
  return `<div class="hud ${ph === "score" || ph === "end" ? "gold" : ""}"><span class="hround">${arNum(g.r)}/${arNum(g.R)}</span>${mid}<span class="hsec">${timed ? `<b class="tktime">${timeTxt()}</b>` : ""}</span></div>`;
}

/* --- التلفاز --- */
function tvTop(){
  return `<header class="tvtop">
    ${logo("sm")}
    <div class="roomchip">رمز الغرفة <b>${esc(S.code)}</b></div>
    ${hud()}
    <div class="tools">
      <button data-a="full" title="ملء الشاشة">⛶</button>
      <button data-a="close" title="قفل الغرفة">✕</button>
    </div>
  </header>${netBad ? `<div class="net">⚠️ في مشكلة في الاتصال… نحاول</div>` : ""}`;
}
function strip(mark){
  const g = S.g;
  return `<div class="strip">${order(g).filter(id => pdoc(id)).map(id => { const p = g.pl[id], d = pdoc(id); const m = mark ? mark(id) : "";
    return `<div class="pp ${m}">${avHTML(p.a)}${d && d.w ? `<i class="away" title="طلع من اللعبة">👀</i>` : ""}<span class="nm">${esc(p.n)}</span><span class="sc">${arNum(p.s)}</span></div>`; }).join("")}</div>`;
}
function tvLobby(){
  const url = link(S.code);
  return `<div class="tv lobby">${tvTop()}
    <div class="lobbygrid">
      <section class="joinbox">
        <h2>امسحوا الباركود وادخلوا</h2>
        <div class="qr">${qrSVG(url)}</div>
        <div class="or">أو افتحوا <b dir="ltr">${esc(url.replace(/^https?:\/\//, ""))}</b></div>
        <div class="bigcode">${esc(S.code)}</div>
      </section>
      <div class="lobbycol">${lobbyBody()}${lobbyBar()}</div>
    </div></div>`;
}
function pickList(mine, chosen){
  const g = S.g;
  return `<div class="picklist ${chosen ? "chosen" : ""}">${(g.ch || []).filter(id => CAT[id]).map(id => `<button class="pickbtn ${chosen === id ? "on" : ""}" ${mine ? `data-a="pc" data-v="${id}"` : "disabled"} style="--cc:${catCol(id)}">${cover(id, "mini")}<b>${esc(CAT[id].name)}</b>${chosen === id ? `<i class="ck">✓</i>` : ""}</button>`).join("")}</div>`;
}
function turnHead(){
  const g = S.g, p = g.pl[g.pk] || {};
  return `<div class="turn">${avHTML(p.a, "huge")}<h2>${esc(p.n || "")}</h2><span class="turntag">دور ${esc(p.n || "")}</span></div>`;
}
function tvPick(){
  return `<div class="tv">${tvTop()}<div class="stage">${turnHead()}${pickList(false)}</div>${strip()}</div>`;
}
function qBox(){ const g = S.g; return `<div class="qbox" style="--cc:${catCol(g.cat)}">${catTag(g.cat)}${picHTML(g.q.img)}<div class="qt">${esc(g.q.t)}</div>${hintHTML(g.q.h)}</div>`; }
function tvWrite(){
  const sub = new Set(S.sub || []);
  return `<div class="tv">${roundBanner()}${tvTop()}<div class="stage">
    ${qBox()}
    <p class="hint">اكتبوا إجابة تخدعون بها باقي اللاعبين… 🎭</p>
  </div>${strip(id => sub.has(id) ? "done" : "wait")}</div>`;
}
function tvVote(){
  const g = S.g, vot = new Set(S.vot || []);
  return `<div class="tv">${tvTop()}<div class="stage">
    ${qBox()}
    <div class="opts">${(g.opts || []).map(t => `<div class="opt">${esc(t)}</div>`).join("")}</div>
    <p class="hint">اختاروا الإجابة الصح من جوالاتكم</p>
  </div>${strip(id => vot.has(id) ? "done" : "wait")}</div>`;
}

/* --- الكشف (مثل «كلك»): الصح يطير لشريط «الإجابة هي»، واسم الكاتب على زاوية كل جواب، والمصوّتين ملصوقين عليه --- */
function voterAv(id, j, self){
  const g = S.g, nm = esc((g.pl[id] || {}).n || "");
  return g.pl[id] ? `<span class="vav ${self ? "self" : ""}" style="--j:${j}">${avHTML(g.pl[id].a)}<i>${nm}</i>${self ? `<em>😂 جوابه!</em>` : ""}</span>` : "";
}
function revealView(tv){
  const g = S.g, rv = g.rv, truth = rv.items.find(x => x.tr), fakes = rv.items.filter(x => !x.tr);
  const nm = id => esc((g.pl[id] || {}).n || "");
  const voted = new Set(rv.items.flatMap(x => x.vs));
  const late = order(g).filter(id => !voted.has(id) && rv.at && rv.at.includes(id));
  const ban = `<div class="truthban ${tv ? "big" : ""}"><small>الإجابة هي</small><b>${esc(truth.t)}</b>${picHTML(g.q.img)}
      <div class="tvoters">${truth.vs.map((id, j) => voterAv(id, j, false)).join("")}</div>${truth.vs.length ? `<span class="tpts">${plus(2)}</span>` : ""}</div>`;
  const list = `<div class="fakes ${tv ? "big" : ""}">${fakes.map((it, k) => {
      const self = it.vs.filter(v => it.by.includes(v)), gain = it.vs.length - self.length;
      return `<div class="fk" style="--k:${k}"><span class="ftag">${it.by.map(nm).join(" و ")}</span><div class="ft">${esc(it.t)}</div>
        ${gain ? `<span class="fpts">${plus(gain)}</span>` : ""}<div class="fvs">${it.vs.map((id, j) => voterAv(id, j, self.includes(id))).join("")}</div></div>`; }).join("")}</div>`;
  const lateRow = late.length ? `<div class="late"><span>⏰ ما لحقوا يصوّتون:</span>${late.map(id => `<span class="vav">${avHTML(g.pl[id].a)}<i>${nm(id)}</i></span>`).join("")}</div>` : "";
  const legb = rv.leg ? `<div class="legend"><span>👑</span>${rv.leg.map(id => g.pl[id] ? avHTML(g.pl[id].a, "huge") : "").join("")}<b>خدعة أسطورية!</b><small>${rv.leg.map(nm).join(" و ")} خدع الجميع</small></div>` : "";
  return `<div class="reveal2 ${rv.leg ? "gold" : ""}">${legb}${tv ? `<div class="qmini">${esc(g.q.t)}</div>` : ""}${ban}${list}${lateRow}${tv ? quip() : ""}</div>`;
}
/* --- فنجان/فنجانة مقدّمين: تعليق مكتوب حسب اللي صار (بدون صوت) --- */
function quip(){
  const g = S.g, rv = g.rv, nm = id => esc((g.pl[id] || {}).n || "");
  const truth = rv.items.find(x => x.tr), voters = rv.items.flatMap(x => x.vs).length;
  const selfs = rv.items.filter(x => !x.tr).flatMap(x => x.vs.filter(v => x.by.includes(v)));
  const top = rv.items.filter(x => !x.tr).map(x => ({x, n:x.vs.filter(v => !x.by.includes(v)).length})).sort((a, b) => b.n - a.n)[0];
  let t, img = "fn/laugh";
  if(rv.leg) { t = `${rv.leg.map(nm).join(" و ")} خدع الكل! 👑 ما شاء الله عليه`; img = "fa/win"; }
  else if(selfs.length) t = `${nm(selfs[0])} صوّت لجوابه هو 🤦‍♂️😂`;
  else if(voters && !truth.vs.length) { t = "ولا واحد عرف الصح! 😂"; img = "fn/burnt"; }
  else if(voters && truth.vs.length === voters) { t = "ما انخدع أحد… الأجوبة مكشوفة يا جماعة 😏"; img = "fa/thinking"; }
  else if(top && top.n >= 3) t = `${arNum(top.n)} صدّقوا ${top.x.by.map(nm).join(" و ")}! 🎭`;
  else return "";
  return `<div class="quip"><img src="fj/${img}.webp" alt=""><span>${t}</span></div>`;
}
/* --- الجوائز آخر اللعبة (منفصلة عن النقاط) --- */
function awards(){
  const g = S.g, st = g.st || {}, ids = Object.keys(st).filter(id => g.pl[id]);
  const best = (k, min) => { const id = ids.slice().sort((a, b) => (st[b][k] || 0) - (st[a][k] || 0))[0]; return id && (st[id][k] || 0) >= (min || 1) ? id : null; };
  const list = [];
  const f = best("f"); if(f) list.push(["🎭", "شيخ المخادعين", f, `خدع ${arNum(st[f].f)} مرة`]);
  const c = best("c"); if(c) list.push(["🕵️", "المحقق", c, `عرف الصح ${arNum(st[c].c)} مرة`]);
  const t = best("t", 2); if(t) list.push(["🐑", "الضحية الدائمة", t, `انخدع ${arNum(st[t].t)} مرات`]);
  const o = best("o"); if(o) list.push(["🤦", "صدّق نفسه", o, `صوّت لجوابه ${arNum(st[o].o)} مرة`]);
  const top = ids.filter(id => st[id].best).sort((a, b) => st[b].best.n - st[a].best.n)[0];
  const card = top ? `<div class="bestfake"><small>🏛️ أقوى خدعة في اللعبة</small><b>«${esc(st[top].best.t)}»</b><span>${esc(g.pl[top].n)} — صدّقها ${arNum(st[top].best.n)}</span></div>` : "";
  if(!list.length && !card) return "";
  return `<div class="awards">${list.map(([ic, n, id, sub], k) => `<div class="award" style="--k:${k}"><span class="aic">${ic}</span>${avHTML(g.pl[id].a)}<b>${n}</b><span class="anm">${esc(g.pl[id].n)}</span><small>${sub}</small></div>`).join("")}</div>${card}`;
}
function tvReveal(){ return `<div class="tv">${tvTop()}<div class="stage">${revealView(true)}<div class="row"><button class="gbtn" data-a="skip">المتابعة ◀</button></div></div></div>`; }

/* --- النتائج: أشرطة تقدّم و+النقاط (مثل «كلك») --- */
function results(cls){
  const g = S.g, ids = order(g).sort((a, b) => g.pl[b].s - g.pl[a].s || g.pl[a].i - g.pl[b].i);
  const max = Math.max(1, ...ids.map(id => g.pl[id].s));
  return `<div class="results ${cls || ""}"><div class="rhead"><span class="stars">⭐⭐⭐</span><b>${g.ph === "end" ? "النتائج النهائية" : "النتائج"}</b></div>
    ${ids.map((id, k) => { const p = g.pl[id], from = (Math.max(0, p.s - (p.d || 0)) / max).toFixed(3), to = (p.s / max).toFixed(3);
      return `<div class="rrow ${id === S.me.pid ? "me" : ""} ${k === 0 ? "first" : ""}" style="--k:${k}"><span class="rk">${arNum(k + 1)}</span>
        <div class="rmid"><div class="rn"><b>${esc(p.n)}</b><span class="rs">${arNum(p.s)}${p.d ? ` <i>${plus(p.d)}</i>` : ""}</span></div><div class="pbar"><i style="--from:${from};--to:${to}"></i></div></div>${avHTML(p.a)}</div>`; }).join("")}</div>`;
}
function tvScore(){
  const g = S.g;
  return `<div class="tv">${tvTop()}<div class="stage">
    ${results("tvr")}
    <div class="row"><button class="gbtn" data-a="skip">${g.r >= g.R ? "النتيجة النهائية" : "المتابعة"} ◀</button></div>
  </div></div>`;
}
function podium(){
  const g = S.g, ids = order(g).sort((a, b) => g.pl[b].s - g.pl[a].s);
  const top = ids.slice(0, 3), place = [1, 0, 2].filter(i => top[i]);
  return `<div class="podium">${place.map(i => { const p = g.pl[top[i]]; return `<div class="pod p${i + 1}">${i === 0 ? `<span class="crown">👑</span>` : ""}${avHTML(p.a, "huge")}<span class="nm">${esc(p.n)}</span><div class="blk"><b>${arNum(i + 1)}</b><span>${arNum(p.s)} نقطة</span></div></div>`; }).join("")}</div>`;
}
function tvEnd(){
  return `<div class="tv">${tvTop()}<div class="stage end">
    <h2 class="sh">🏆 انتهت اللعبة!</h2>${podium()}${awards()}${results("tvr small")}
    <div class="row"><button class="gbtn" data-a="again">لعبة جديدة بنفس اللاعبين</button><button class="lnk" data-a="close">قفل الغرفة</button></div>
  </div></div>`;
}

/* --- الجوال --- */
// تنبيه واضح لو الاتصال عندك فيه مشكلة، أو المضيف طلع (جواله انقفل أو طلع من الصفحة)
function netNote(){
  if(netBad || (typeof navigator.onLine === "boolean" && !navigator.onLine)) return `<div class="net">⚠️ في مشكلة في الاتصال عندك… نحاول</div>`;
  if(hostAway()){ const g = S.g, a = g.pl[g.adm]; return `<div class="net away">📡 ننتظر ${g.mode === "tv" ? "شاشة التلفاز" : a ? esc(a.n) + " 👑" : "المضيف"}… ${g.mode === "tv" ? "لازم صفحة اللعبة تبقى مفتوحة فيها" : "لازم اللعبة تبقى مفتوحة في جواله"}</div>`; }
  return "";
}
function phTop(){
  const g = S.g, me = g && g.pl[S.me.pid];
  if(g && g.r && g.ph !== "lobby") return `<header class="phtop game">${hud()}</header>${netNote()}`;
  return `<header class="phtop">${me ? `<div class="meav">${avHTML(me.a)}<span>${esc(me.n)}</span></div>` : logo("xs")}
    ${me ? `<b class="mypts">${arNum(me.s)}</b>` : ""}</header>${netNote()}`;
}
function phEdit(){
  const e = S.edit, B = BASES[e.b];
  return `<div class="phone edit">${phTop()}
    <h2>اختر شخصيتك</h2>
    <div class="preview">${avHTML(avCode(e), "huge")}</div>
    <input id="nm" class="namein" maxlength="14" placeholder="أدخل اسمك" value="${esc(e.n || "")}" autocomplete="off">
    <div class="seg">${Object.entries(BASES).map(([k, b]) => `<button data-a="eb" data-v="${k}" class="${e.b === k ? "on" : ""}"><img src="fj/w/${k}-0.webp" alt="">${b.n}</button>`).join("")}</div>
    <h3>اللبس</h3>
    <div class="pickgrid">${B.o.map((n, i) => `<button data-a="eo" data-v="${i}" class="${e.o === i ? "on" : ""}" title="${esc(n)}">${avHTML(avCode({...e, o:i, x:0}))}<span>${esc(n)}</span></button>`).join("")}</div>
    <h3>الإكسسوارات</h3>
    <div class="pickgrid">${ACC.map((a, i) => a.only && a.only !== e.b ? "" : `<button data-a="ex" data-v="${i}" class="${e.x === i ? "on" : ""}">${avHTML(avCode({...e, x:i}))}<span>${esc(a.n)}</span></button>`).join("")}</div>
    <h3>الألوان</h3>
    <div class="colors">${COLORS.map((c, i) => `<button data-a="ec" data-v="${i}" class="${e.c === i ? "on" : ""}" style="background:${c[1]}" title="${esc(c[0])}"></button>`).join("")}</div>
    ${S.err ? `<p class="err">${esc(S.err)}</p>` : ""}
    <div class="stick"><button class="gbtn wide" data-a="erand">🎲 عشوائي</button><button class="gbtn wide" data-a="esave">${S.g && S.g.pl[S.me.pid] ? "حفظ" : "المتابعة"} ✓</button></div>
  </div>`;
}
function phWait(msg, sub){
  const g = S.g, me = g.pl[S.me.pid];
  return `<div class="phone">${phTop()}<div class="pmid">${me ? avHTML(me.a, "huge") : ""}<h2>${msg}</h2>${sub ? `<p>${sub}</p>` : ""}</div></div>`;
}
function phLobby(){
  const g = S.g;
  return `<div class="phone lobbyph">${phTop()}${logo("mid")}${lobbyBody()}${lobbyBar()}</div>`;
}
function phPick(){
  const g = S.g, done = g.pk === S.me.pid && S.pickedKey === g.key, mine = g.pk === S.me.pid && !done;
  return `<div class="phone">${phTop()}${turnHead()}${mine ? `<h2 class="ph2">دورك! اختر الفئة</h2>` : done ? `<h2 class="ph2">✓ اخترت ${esc((CAT[S.picked] || {}).name || "")}… جاي السؤال</h2>` : ""}${S.err ? `<p class="err">${esc(S.err)}</p>` : ""}${pickList(mine, done ? S.picked : "")}</div>`;
}
function phWrite(){
  // الجواب يطلع «وصل» أول ما يضغط (بدون ما ننتظر الشبكة)، وإذا الحكم لقاه هو الجواب الصح نرجّعه يكتب غيره
  const g = S.g, p = myP(), bad = g.bad && g.bad[S.me.pid];
  const sent = (S.sentKey === g.key && S.sentText) || (p && p.fk === g.key && p.f) || "";
  const badNow = bad && sent && norm(bad) === norm(sent);
  const q = `<div class="pq" style="--cc:${catCol(g.cat)}">${catTag(g.cat)}${picHTML(g.q.img)}<div class="qt">${esc(g.q.t)}</div>${hintHTML(g.q.h)}</div>`;
  if(sent && !badNow && !S.editing) return `<div class="phone withdock">${phTop()}${q}${whoRow()}
    <div class="dock"><div class="sentbox">✓ وصل جوابك: <b>${esc(sent)}</b></div><div class="waitbar">بانتظار باقي اللاعبين</div><button class="lnk" data-a="reedit">عدّل جوابي</button></div></div>`;
  return `<div class="phone withdock">${roundBanner()}${phTop()}${q}${whoRow()}
    ${badNow ? `<p class="err">😄 هذا هو الجواب الصح! اكتب جواب مزيّف ثاني</p>` : S.err ? `<p class="err">${esc(S.err)}</p>` : ""}
    <div class="dock"><input id="fk" class="fakein" maxlength="60" placeholder="اكتب إجابة تخدع بها باقي اللاعبين" value="${esc(S.draft)}" autocomplete="off">
    <button class="gbtn wide dark" data-a="sendf">أجب</button></div></div>`;
}
function phVote(){
  const g = S.g, p = myP();
  const q = `<div class="pq slim" style="--cc:${catCol(g.cat)}">${catTag(g.cat)}${picHTML(g.q.img)}<div class="qt">${esc(g.q.t)}</div></div>`;
  const vi = S.votedKey === g.key ? S.votedIdx : p && p.vk === g.key ? p.v : null;
  if(vi != null && g.opts && g.opts[vi] != null) return `<div class="phone withdock">${phTop()}${q}${whoRow()}<div class="dock"><div class="sentbox">✓ اخترت: <b>${esc(g.opts[vi])}</b></div><div class="waitbar">بانتظار باقي اللاعبين</div></div></div>`;
  return `<div class="phone withdock">${phTop()}${q}${whoRow()}${S.err ? `<p class="err">${esc(S.err)}</p>` : ""}
    <div class="dock"><span class="docktag">اختر إجابة</span><div class="votebtns grid2">${(g.opts || []).map((t, i) => `<button data-a="vote" data-v="${i}">${esc(t)}</button>`).join("")}</div></div></div>`;
}
function myResult(){
  const g = S.g, id = S.me.pid, items = g.rv.items;
  const picked = items.find(x => x.vs.includes(id)), mine = items.find(x => x.by.includes(id));
  let h = "";
  if(picked && picked.tr) h += `<div class="res good">✅ صح! <b>${plus(2)}</b></div>`;
  else if(picked && picked.by.includes(id)) h += `<div class="res bad">😂 اخترت جوابك أنت!</div>`;
  else if(picked) h += `<div class="res bad">😅 انخدعت بجواب ${picked.by.map(x => esc((g.pl[x] || {}).n)).join(" و ")}</div>`;
  else h += `<div class="res">ما صوّتت هالمرة</div>`;
  const fooled = mine ? mine.vs.filter(v => !mine.by.includes(v)).length : 0;
  if(mine) h += fooled ? `<div class="res good">🎭 خدعت ${arNum(fooled)} ${fooled > 2 ? "لاعبين" : fooled === 2 ? "لاعبَين" : "لاعب"} <b>${plus(fooled)}</b></div>` : `<div class="res">محد انخدع بجوابك «${esc(mine.t)}»</div>`;
  return `<div class="myres">${h}</div>`;
}
function phReveal(){ const g = S.g; return `<div class="phone">${phTop()}${revealView(false)}${myResult()}${!isAdm() && g.pl[g.adm] ? `<div class="waitbar">بانتظار ${esc(g.pl[g.adm].n)} 👑 يكمل</div>` : ""}</div>`; }
function phScore(){
  const g = S.g;
  return `<div class="phone">${phTop()}${g.ph === "end" ? podium() + awards() : ""}${results()}${(g.ph === "score" || g.ph === "reveal") && !isAdm() && g.pl[g.adm] ? `<div class="waitbar">بانتظار ${esc(g.pl[g.adm].n)} 👑 يكمل</div>` : ""}</div>`;
}
function vPlay(){ const h = vPlay0(); return S.g && !S.edit && S.g.pl && S.g.pl[S.me.pid] ? h.replace(/<\/div>$/, admBar() + "</div>") : h; }
function vPlay0(){
  const g = S.g;
  if(!g) return `<div class="phone"><div class="pmid"><h2>الغرفة انقفلت</h2><p>اطلب من المضيف يفتح غرفة جديدة</p></div></div>`;
  if((g.kick || []).includes(S.me.pid)) return `<div class="phone">${phTop()}<div class="pmid"><h2>انطلعت من الغرفة</h2></div></div>`;
  if(S.edit) return phEdit();
  if(!g.pl[S.me.pid]) return phWait("لحظة…", "ندخلك الغرفة");
  if(g.ph === "lobby") return phLobby();
  if(g.ph === "pick") return phPick();
  if(g.ph === "write") return inIntro() ? introPage() : phWrite();
  if(g.ph === "vote") return phVote();
  if(g.ph === "reveal") return phReveal();
  return phScore();
}
function vHost(){
  const g = S.g;
  if(!g) return `<div class="tv">${logo("big")}</div>`;
  if(g.ph === "write" && inIntro()) return `<div class="tv">${introPage()}</div>`;
  return ({lobby:tvLobby, pick:tvPick, write:tvWrite, vote:tvVote, reveal:tvReveal, score:tvScore, end:tvEnd})[g.ph]();
}

/* ---------- الرسم ---------- */
let lastHTML = "";
// نحدّث الصفحة بأقل تغيير (بدل ما نمسحها ونرسمها من جديد): الكتابة ما تنقطع، والحركات ما تعيد، والتلفاز ما يثقل
function morph(from, to){
  const a = [...from.childNodes], b = [...to.childNodes];
  for(let i = 0; i < b.length; i++){
    const n = b[i], o = a[i];
    if(!o){ from.appendChild(n.cloneNode(true)); continue; }
    if(o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.nodeType === 1 && o.getAttribute("data-k") !== n.getAttribute("data-k"))){ from.replaceChild(n.cloneNode(true), o); continue; }
    if(o.nodeType !== 1){ if(o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; continue; }
    for(const at of [...o.attributes]) if(!n.hasAttribute(at.name)) o.removeAttribute(at.name);
    for(const at of [...n.attributes]) if(o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
    if(o.nodeName === "INPUT" || o.nodeName === "TEXTAREA"){ const v = n.getAttribute("value") || ""; if(o !== document.activeElement && o.value !== v) o.value = v; continue; }
    morph(o, n);
  }
  for(let i = a.length - 1; i >= b.length; i--) from.removeChild(a[i]);
}
const tpl = document.createElement("template");
/* الرسم مرة وحدة في كل إطار: لو جات أكثر من حالة أو ضغطة بنفس اللحظة نرسم مرة وحدة بس،
   بدل ما الجوال يعيد بناء الصفحة كلها كذا مرة ورا بعض (هذا كان سبب ثقل جوال المضيف) */
// (ومعه مؤقّت احتياطي: بعض المتصفحات، مثل شاشات التلفاز، تأخّر الإطارات أحياناً)
let rq = 0, rqT = 0;
function render(){ if(!rq){ rq = requestAnimationFrame(draw); rqT = setTimeout(draw, 60); } }
function draw(){ cancelAnimationFrame(rq); clearTimeout(rqT); rq = 0; const t = performance.now(); try{ draw0(); }catch(e){ reportErr(e); } if(window.__tkPerf) window.__tkPerf.push([Math.round(performance.now() - t), S.g ? S.g.ph : ""]); }
function draw0(){
  const g = S.g;
  // مرحلة جديدة؟ نخلي الشاشة القديمة لين لحظة البداية المشتركة، عشان الكل يشوفها بنفس الوقت
  if(g && g.t0 && S.role !== "home" && !S.edit && S.shownKey && g.key !== S.shownKey){
    const w = Math.min(g.t0 - syncNow(), lead(g) + 400);
    if(w > 30){ S.holding = true; clearTimeout(S.holdT); S.holdT = setTimeout(render, w); return; }
  }
  S.holding = false;
  if(g && g.ph === "write" && S.draftKey !== g.key){ S.draft = ""; S.draftKey = g.key; S.editing = false; }
  if(g && S.admBusy && !S.admBusy.startsWith(g.key + "|")) S.admBusy = "";
  let html = S.role === "host" ? vHost() : S.role === "play" ? vPlay() : vHome();
  const k = S.role + "-" + (g ? g.key : "") + (S.edit ? "-e" : "") + (g && g.ph === "write" && inIntro() ? "-i" : "");
  html = html.replace(/^\s*<div /, `<div data-k="${k}" `);
  const bc = "r-" + S.role + (g ? " ph-" + g.ph : "") + (S.hurry && g && ["pick","write","vote"].includes(g.ph) ? " hurry" : "");
  if(document.body.className !== bc) document.body.className = bc;
  S.shownKey = g ? g.key : null;
  if(html === lastHTML){ tickTimers(); return; }
  const sc = window.scrollY, same = app.firstElementChild && app.firstElementChild.getAttribute("data-k") === k;
  tpl.innerHTML = html; morph(app, tpl.content); lastHTML = html;
  if(S.role === "play" && same) window.scrollTo(0, sc);
  else if(!same) window.scrollTo(0, 0);
  tickTimers();
  if(DEBUG) debugBox();
}
/* الأخطاء: تنكتب في وثيقة اللاعب (حقل er) عشان نقدر نعرف المشاكل اللي تصير في جوالات الناس */
let errAt = 0;
function reportErr(e){
  console.error(e);
  const msg = String(e && (e.stack || e.message) || e).slice(0, 300);
  if(S.code && S.me && Date.now() - errAt > 20000 && !LOCAL){ errAt = Date.now(); DB.setPlayer(S.code, S.me.pid, {er: msg, ua: navigator.userAgent.slice(0, 160)}).catch(() => {}); }
}
addEventListener("error", e => reportErr(e.error || e.message));
addEventListener("unhandledrejection", e => reportErr(e.reason));
/* ?debug=1: مربع صغير فيه حالة المزامنة، للتجربة على الأجهزة الحقيقية */
const DEBUG = /[?&]debug=1/.test(location.search);
function debugBox(){
  let el = document.getElementById("tkdbg"); if(!el){ el = document.createElement("pre"); el.id = "tkdbg"; document.body.appendChild(el); }
  const g = S.g || {};
  el.textContent = `${S.role}${S.engine ? " ENGINE" : ""} ${g.ph || ""} r${g.r || 0}\noffset ${Math.round(S.offset)}ms\nsnap ${S.lastSnap ? Date.now() - S.lastSnap : "-"}ms\nhost ${g.now ? Math.round(syncNow() - g.now) : "-"}ms\nsubs ${Object.keys(subs).join(",")}`;
}
if(DEBUG) setInterval(debugBox, 500);

/* ---------- الضغطات ---------- */
app.addEventListener("click", e => {
  const b = e.target.closest("[data-a]"); if(!b) return;
  if(S.role === "play" && S.code && !wake) keepAwake();      // سفاري يبي ضغطة قبل ما يسمح يخلي الشاشة شغّالة
  // الضغطة تخص الشاشة اللي قدامه: لو المرحلة تغيّرت وشاشتها لسه ما طلعت، نتجاهلها (عشان ما تنحسب على المرحلة الجديدة)
  if(S.holding || (S.g && S.shownKey && S.g.key !== S.shownKey && S.role !== "home")) return;
  const a = b.dataset.a, v = b.dataset.v;
  if(a === "tog"){ const ch = b.querySelector(".chev"); S.open[v] = !(ch && ch.textContent === "▲"); return render(); }
  if(a === "cfg"){ if(S.role === "host") return hostAct(v, b.dataset.x); return adminCmd(v, b.dataset.x); }
  if(a === "create") return hostCreate(v);
  if(a === "share"){ const url = link(S.code); if(navigator.share) navigator.share({title:"لعبة الخدعة · فنجان", text:"ادخل غرفتي في لعبة الخدعة: " + S.code, url}).catch(() => {}); else navigator.clipboard?.writeText(url).then(() => { S.err = "انسخ الرابط ✓"; render(); setTimeout(() => { S.err = ""; render(); }, 1500); }); return; }
  if(a === "resume") return hostResume(lsGet(HOST_KEY));
  if(a === "join"){ S.joinCode = (document.getElementById("jc") || {}).value || ""; return playJoin(S.joinCode); }
  if(S.role === "host") return hostAct(a, v);
  if(a === "adm"){ return adminCmd(v, b.dataset.x); }
  if(a === "hidetoggle"){ S.hideOpen = !S.hideOpen; return render(); }
  if(a === "eopen"){ S.edit = {n:S.me.n, ...avParse(S.me.a)}; return render(); }
  if(a === "eb"){ S.edit.b = v; if(ACC[S.edit.x].only && ACC[S.edit.x].only !== v) S.edit.x = 0; S.edit.n = (document.getElementById("nm") || {}).value ?? S.edit.n; return render(); }
  if(["eo","ex","ec"].includes(a)){ S.edit[a[1]] = +v; S.edit.n = (document.getElementById("nm") || {}).value ?? S.edit.n; return render(); }
  if(a === "erand"){ S.edit = {n: (document.getElementById("nm") || {}).value ?? S.edit.n, ...avParse(avRandom())}; if(ACC[S.edit.x].only && ACC[S.edit.x].only !== S.edit.b) S.edit.x = 0; return render(); }
  if(a === "esave"){ S.edit.n = (document.getElementById("nm") || {}).value || ""; return playSave(); }
  if(a === "pc") return playSend("c", v);
  if(a === "sendf"){ const t = ((document.getElementById("fk") || {}).value || "").trim(); if(!t) return; S.draft = t; S.editing = false; return playSend("f", t); }
  if(a === "reedit"){ S.editing = true; S.draft = S.sentKey === S.g.key && S.sentText || (myP() || {}).f || ""; return render(); }
  if(a === "vote") return playSend("v", +v);
});
app.addEventListener("input", e => { if(e.target.id === "cq"){ S.cq = e.target.value; return render(); } if(e.target.id === "fk") S.draft = e.target.value; if(e.target.id === "nm" && S.edit) S.edit.n = e.target.value; if(e.target.id === "jc") S.joinCode = e.target.value.toUpperCase(); });
app.addEventListener("keydown", e => {
  if(e.key !== "Enter" || e.shiftKey) return;
  if(e.target.id === "jc"){ e.preventDefault(); S.joinCode = e.target.value; playJoin(S.joinCode); }
  if(e.target.id === "fk"){ e.preventDefault(); app.querySelector('[data-a="sendf"]')?.click(); }
  if(e.target.id === "nm"){ e.preventDefault(); e.target.blur(); }
});

/* ---------- البداية ---------- */
const h = location.hash.slice(1);
const savedHost = lsGet(HOST_KEY);
if(/^[A-Za-z]{4}$/.test(h) && savedHost && savedHost.code === h.toUpperCase() && savedHost.g && savedHost.g.mode === "phone") hostResume(savedHost);
else if(/^[A-Za-z]{4}$/.test(h)) playJoin(h);
else if(h === "host" && lsGet(HOST_KEY)) hostResume(lsGet(HOST_KEY));
else render();
window.TK = {S, avHTML, FACES, ACC, COLORS};
})();
