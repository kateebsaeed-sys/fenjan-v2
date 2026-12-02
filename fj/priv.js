/* Fenjan Private (برايفت): a family's own categories and questions, opened by a private code.
   - The code never leaves the device. From it we derive (1) the space id and (2) an AES-256 key.
   - Every category, question, file and the shared "seen" list is encrypted in the browser before
     it is written to Firestore, so the database (and its owner) only ever holds ciphertext.
   - A space works only after its id is listed in reg/{sid} (done by the Fenjan admin, later by
     the subscription system). The admin only ever sees the id, never the code or the key.
   This file gives the old question editor the same db/assets API it had in Claude, so the
   editor screens are reused unchanged. Loaded after v2.js. */
(function(){
const CFG = {apiKey:"AIzaSyCwfSwC4OrZPsDY2C6c9O6h34Gzl6H6hxM", authDomain:"fenjan-private.firebaseapp.com",
  projectId:"fenjan-private", appId:"1:25723014055:web:af161c6ee0d348fbf48482"};
const LSK = "fenjan-priv-code";
const ALPH = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";             // Crockford base32: no I, L, O, U
const MAP = {cats:"c", qs:"q", meta:"m", assets:"a"};          // collection names in Firestore
const CH = 700000;                                             // bytes of ciphertext per file chunk doc
const enc = new TextEncoder(), dec = new TextDecoder();
const P = window.FJP = {on:false, busy:false, err:"", ok:"", show:false, mode:"", fresh:null, sid:""};
let FB = null, fs = null, sid = "", key = null, code = "";

/* ---------- code + crypto ---------- */
const normCode = s => String(s||"").toUpperCase().replace(/O/g,"0").replace(/[IL]/g,"1").replace(/U/g,"V").replace(/[^0-9A-Z]/g,"");
const fmtCode = c => (c.match(/.{1,4}/g)||[]).join("-");
function newCode(){ return Array.from(crypto.getRandomValues(new Uint8Array(16)), x => ALPH[x & 31]).join(""); }   // 80 bits
const b64 = u8 => { let s = ""; for(let i=0;i<u8.length;i+=0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i+0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), x => ALPH[x & 31]).join("");
async function sidOf(c){
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("fenjan-sid|"+c)));
  return Array.from(h.slice(0,16), x => x.toString(16).padStart(2,"0")).join("");
}
async function keyOf(c){
  const base = await crypto.subtle.importKey("raw", enc.encode(c), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", salt:enc.encode("fenjan-key|v1"), iterations:200000, hash:"SHA-256"},
    base, {name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]);
}
async function seal(col, id, obj){            // the doc path is bound in, so docs can't be swapped around
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv, additionalData:enc.encode(col+"/"+id)}, key, enc.encode(JSON.stringify(obj))));
  return {v:1, iv:b64(iv), ct:b64(ct), t:Date.now()};
}
async function open(col, id, raw){
  const pt = await crypto.subtle.decrypt({name:"AES-GCM", iv:unb64(raw.iv), additionalData:enc.encode(col+"/"+id)}, key, unb64(raw.ct));
  return JSON.parse(dec.decode(pt));
}

/* ---------- Firestore (loaded only when someone opens a private space) ---------- */
function loadFB(){
  if(window.FBX) return Promise.resolve(window.FBX);
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "fj/fb.js?v=1"; s.onload = () => res(window.FBX); s.onerror = rej; document.head.appendChild(s); });
}
async function connect(){
  FB = await loadFB();
  if(fs) return;
  const app = FB.initializeApp(CFG);
  try{ fs = FB.initializeFirestore(app, {localCache: FB.persistentLocalCache({tabManager: FB.persistentMultipleTabManager()})}); }
  catch(e){ fs = FB.initializeFirestore(app, {}); }
}
const dref = (col, id) => FB.doc(fs, "sp", sid, col, id);

/* ---------- db shim with the API the editor uses: collection().onSnapshot/doc(), doc(path).set/update/delete/onSnapshot ---------- */
const cache = {cats:new Map(), qs:new Map(), meta:new Map(), assets:new Map()};
const emit = {};                       // list listeners, re-fed from the cache right after a local write
const fromCache = name => ({docs:[...cache[name]].map(([id, c]) => ({id, data:() => c.data}))});
async function putDoc(name, id, data){
  const raw = await seal(MAP[name], id, data);
  cache[name].set(id, {iv:raw.iv, data});
  if(emit[name]) emit[name](fromCache(name));
  await FB.setDoc(dref(MAP[name], id), raw);
}
function docApi(name, id){
  return {
    id,
    set: data => putDoc(name, id, data),
    update: patch => putDoc(name, id, {...((cache[name].get(id)||{}).data || {}), ...patch}),
    delete: () => { cache[name].delete(id); if(emit[name]) emit[name](fromCache(name)); return FB.deleteDoc(dref(MAP[name], id)); },
    onSnapshot(cb, err){
      return FB.onSnapshot(dref(MAP[name], id), async s => {
        if(!s.exists()) return cb({exists:false, data:() => undefined});
        try{ const raw = s.data(), data = await open(MAP[name], id, raw); cache[name].set(id, {iv:raw.iv, data}); cb({exists:true, data:() => data}); }
        catch(e){ if(err) err(e); }
      }, err);
    }
  };
}
function listenCol(name, cb, err){
  const m = cache[name]; let seq = 0;
  emit[name] = cb;
  return FB.onSnapshot(FB.collection(fs, "sp", sid, MAP[name]), async s => {
    const my = ++seq;
    const out = await Promise.all(s.docs.map(async d => {
      const raw = d.data(), c = m.get(d.id);
      if(c && c.iv===raw.iv) return {id:d.id, data:c.data};
      try{ const data = await open(MAP[name], d.id, raw); m.set(d.id, {iv:raw.iv, data}); return {id:d.id, data}; }
      catch(e){ return null; }                          // unreadable doc: skip it, never break the list
    }));
    if(my !== seq) return;
    const ids = new Set(s.docs.map(d => d.id)); for(const k of [...m.keys()]) if(!ids.has(k)) m.delete(k);
    cb({docs: out.filter(Boolean).map(o => ({id:o.id, data:() => o.data}))});
  }, err);
}
const shim = {
  collection: name => ({ onSnapshot: (cb, err) => listenCol(name, cb, err), doc: () => docApi(name, rid()) }),
  doc: path => { const [name, id] = path.split("/"); return docApi(name, id); }
};

/* ---------- files: encrypted once, split into chunk docs, decrypted into blob URLs on demand ---------- */
async function shrink(file){
  try{
    const bmp = await createImageBitmap(file), M = 1400;
    if(bmp.width<=M && bmp.height<=M && file.size<350000) return null;
    const s = Math.min(1, M/Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width*s); cv.height = Math.round(bmp.height*s);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    let b = await new Promise(r => cv.toBlob(r, "image/webp", 0.85));
    if(!b || b.type!=="image/webp") b = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.85));
    if(!b || b.size >= file.size) return null;
    return {buf:new Uint8Array(await b.arrayBuffer()), type:b.type};
  }catch(e){ return null; }
}
async function pool(items, n, fn){ const q = items.slice(); await Promise.all([...Array(Math.min(n, q.length))].map(async () => { while(q.length) await fn(q.shift()); })); }
async function putFile(id, buf, type){
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv, additionalData:enc.encode("k/"+id)}, key, buf));
  const n = Math.max(1, Math.ceil(ct.length/CH));
  await pool([...Array(n).keys()], 4, i => FB.setDoc(dref("k", id+"_"+i), {d:b64(ct.subarray(i*CH, (i+1)*CH))}));
  await putDoc("assets", id, {type, size:buf.length, n, fiv:b64(iv)});
}
const blobs = {}, loading = {}, bytesOf = {};
const PH = id => "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#" + id;
function swap(id, url){      // put the file into whatever is already on screen, without re-rendering (keeps clips/timers)
  document.querySelectorAll("[src]").forEach(el => {
    if(el.getAttribute("src") !== PH(id)) return;
    el.setAttribute("src", url);
    const media = el.tagName==="SOURCE" ? el.parentElement : el;
    if(media && media.load && /^(VIDEO|AUDIO)$/.test(media.tagName)) media.load();
  });
}
function getAsset(id){
  if(!loading[id]) loading[id] = (async () => {
    const s = await FB.getDoc(dref("a", id)); if(!s.exists()) throw new Error("missing");
    const meta = await open("a", id, s.data());
    const parts = await Promise.all([...Array(meta.n).keys()].map(i => FB.getDoc(dref("k", id+"_"+i)).then(x => unb64(x.data().d))));
    const all = new Uint8Array(parts.reduce((a,p) => a+p.length, 0)); let o = 0; parts.forEach(p => { all.set(p, o); o += p.length; });
    const plain = new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM", iv:unb64(meta.fiv), additionalData:enc.encode("k/"+id)}, key, all));
    bytesOf[id] = {type:meta.type, plain};
    const url = blobs[id] = URL.createObjectURL(new Blob([plain], {type:meta.type}));
    swap(id, url); return url;
  })().catch(e => { delete loading[id]; throw e; });
  return loading[id];
}
const assets = {
  async upload(file, opts){
    let type = (opts && opts.type) || file.type || "application/octet-stream", buf = null;
    if(/^image\/(png|jpeg|webp)$/.test(type)){ const r = await shrink(file); if(r){ buf = r.buf; type = r.type; } }
    if(!buf) buf = new Uint8Array(await file.arrayBuffer());
    const id = "p_" + rid();
    await putFile(id, buf, type);
    return {id, type};
  },
  async delete(id){
    let n = 1; try{ const s = await FB.getDoc(dref("a", id)); if(s.exists()) n = (await open("a", id, s.data())).n || 1; }catch(e){}
    await Promise.all([FB.deleteDoc(dref("a", id)), ...[...Array(n).keys()].map(i => FB.deleteDoc(dref("k", id+"_"+i)))]);
    if(blobs[id]){ URL.revokeObjectURL(blobs[id]); delete blobs[id]; delete loading[id]; delete bytesOf[id]; }
  },
  async list(){
    const s = await FB.getDocs(FB.collection(fs, "sp", sid, "a"));
    let bytes = 0, files = 0;
    for(const d of s.docs){ try{ bytes += (await open("a", d.id, d.data())).size || 0; files++; }catch(e){} }
    return {usage:{bytes, files, maxBytes:1073741824}};   // Firestore free tier: 1 GiB for the whole project
  }
};

/* ---------- hooks into the game ---------- */
const _blobSrc = blobSrc;
blobSrc = function(id){
  if(typeof id==="string" && id.startsWith("p_")){ if(blobs[id]) return blobs[id]; if(P.on) getAsset(id).catch(()=>{}); return PH(id); }
  return _blobSrc(id);
};
const _allCats = allCats;
allCats = function(){ const l = _allCats(); if(store.priv) l.forEach(c => { if(!c.builtin) c.priv = true; }); return l; };
const _adminCats = adminCats;
adminCats = function(){ const l = _adminCats(); return store.priv ? l.filter(c => c.priv).concat(l.filter(c => !c.priv)) : l; };
const _render = render;
render = function(){
  _render.apply(this, arguments);
  if(store.priv && ui.view==="admin"){
    const o = document.querySelector('#nc-kind option[value="charade"]'); if(o) o.remove();   // QR flow can't open private photos yet
  }
};

/* ---------- open / create / lock ---------- */
function remembered(){ try{ return localStorage.getItem(LSK) || sessionStorage.getItem(LSK) || ""; }catch(e){ return ""; } }
async function unlock(raw, remember){
  const c = normCode(raw);
  if(c.length !== 16) throw new Error("len");
  await connect();
  const s = await sidOf(c);
  const reg = await FB.getDoc(FB.doc(fs, "reg", s));
  if(!reg.exists()) throw new Error("noreg");
  sid = s; key = await keyOf(c); code = c; P.sid = s;
  try{ (remember ? localStorage : sessionStorage).setItem(LSK, c); }catch(e){}
  store.db = shim; store.assets = assets; store.canEdit = true; store.priv = true; store.tried = true; store.ready = false;
  P.on = true;
  addLettersPack();
  shim.collection("cats").onSnapshot(s => { store.cats = s.docs.map(d => ({id:d.id, ...d.data()})); store.ready = true; scheduleRender(); }, e => console.warn(e));
  shim.collection("qs").onSnapshot(s => { store.qs = s.docs.map(d => ({id:d.id, ...d.data()})); store.ready = true; scheduleRender(); }, e => console.warn(e));
  shim.doc("meta/used").onSnapshot(d => { usedRemote = d.exists ? ((d.data()||{}).ids || []) : []; }, () => {});
}
/* the family's own letters pack: questions saved with cat "letters-priv" in the same encrypted space */
function addLettersPack(){
  if(LETTER_PACKS.priv) return;
  LETTER_PACKS.priv = {name:"حروفنا 🔒", icon:"🔒", letters:LETTERS.slice(), qs:[]};
  LETTER_PACK_IDS.push("priv");
  LETTERS_CATS.push({id:"letters-priv", name:"حروف: حروفنا 🔒", icon:"🔒", kind:"letters", pack:"priv", cover:"", builtin:true, priv:true});
}
function lock(){
  try{ localStorage.removeItem(LSK); sessionStorage.removeItem(LSK); }catch(e){}
  ui.fjs = "priv"; try{ sessionStorage.setItem("fenjan-priv-view", "1"); }catch(e){}
  location.reload();
}
const ERR = {len:"الكود 16 حرف ورقم (مثل ABCD-1234-EFGH-5678). تأكد منه.", noreg:"الكود غلط، أو المساحة ما تفعّلت لين الحين."};

/* ---------- backup: a plain (unencrypted) file the owner keeps; restore puts it back into any open space ---------- */
async function backup(){
  const usedIds = new Set();
  store.qs.forEach(q => [q.media && q.media.id, q.ansMedia && q.ansMedia.id, q.img].forEach(x => x && usedIds.add(x)));
  store.cats.forEach(c => c.cover && usedIds.add(c.cover));
  const files = {};
  for(const id of usedIds){ if(!String(id).startsWith("p_")) continue;
    try{ await getAsset(id); const f = bytesOf[id]; files[id] = {type:f.type, b64:b64(f.plain)}; }catch(e){} }
  const out = {fenjanPrivate:1, at:new Date().toISOString(), cats:store.cats, qs:store.qs, files};
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], {type:"application/json"}));
  a.download = "fenjan-private-" + new Date().toISOString().slice(0,10) + ".json";
  document.body.appendChild(a); a.click(); a.remove();
}
async function restore(file){
  const o = JSON.parse(await file.text());
  if(!o || o.fenjanPrivate !== 1) throw new Error("bad");
  for(const [id, f] of Object.entries(o.files || {})) if(/^p_[0-9A-Z]{10,40}$/.test(id) && !cache.assets.has(id)) await putFile(id, unb64(f.b64), f.type);
  const strip = x => { const {id, builtin, priv, ...rest} = x; return rest; };
  for(const c of o.cats || []) if(c.id) await putDoc("cats", c.id, strip(c));
  await pool((o.qs || []).filter(q => q.id), 6, q => putDoc("qs", q.id, strip(q)));
  return (o.qs || []).length;
}

/* ---------- panel shown on the برايفت screen (v2.js puts it in place) ---------- */
P.unlocked = () => P.on;
P.panel = function(){
  const st = `${P.err?`<p class="pverr">${esc(P.err)}</p>`:""}${P.ok?`<p class="pvok">${esc(P.ok)}</p>`:""}`;
  if(P.on){
    const nc = store.cats.filter(c => !BUILTIN_IDS.has(c.id)).length, nq = store.qs.length;
    return `<div class="pvbox"><div class="pvhead"><span class="pvlock">🔓</span><div><b>مساحتكم الخاصة مفتوحة</b><small>${nc} فئة · ${nq} سؤال خاص</small></div></div>
      ${P.show ? `<div class="pvcode">${fmtCode(code)}</div><p class="pvnote">هذا الكود هو المفتاح الوحيد. ما ينحفظ عندنا، فلو ضاع ما أحد يقدر يفتح الأسئلة.</p>` : ""}
      <div class="fjrow pvbtns">
        <button class="gbtn" data-act="admin">✏️ أضف وعدّل أسئلتكم</button>
        <button class="rbtn" data-act="lettersmenu">🔤 حروفنا</button>
        <button class="rbtn" data-pv="show">${P.show?"إخفاء الكود":"👁️ إظهار الكود"}</button>
        <button class="rbtn" data-pv="link">🔗 نسخ رابط الدخول</button>
        <button class="rbtn" data-pv="backup" ${P.busy?"disabled":""}>💾 نسخة احتياطية</button>
        <label class="rbtn pvfile">📥 استرجاع نسخة<input type="file" id="pv-restore" accept="application/json,.json" ${P.busy?"disabled":""}></label>
        <button class="rbtn" data-pv="lock">🔒 قفل هذا الجهاز</button>
      </div>${st}
      ${nc ? "" : `<p class="pvnote">ابدأوا بإضافة فئة من «أضف وعدّل أسئلتكم»، وكل فئة تحتاج 6 أسئلة على الأقل (2 سهل، 2 متوسط، 2 صعب) عشان تنلعب.</p>`}</div>`;
  }
  if(P.mode==="new" && P.fresh){
    return `<div class="pvbox"><div class="pvhead"><span class="pvlock">🔑</span><div><b>مساحة جديدة</b><small>الكود انصنع في جهازك هذا، وما طلع لأي مكان</small></div></div>
      <label class="pvlab">الكود الخاص (احفظه عندك)</label><div class="pvcode">${fmtCode(P.fresh.code)}</div>
      <p class="pvnote">صوّره أو اكتبه في مكان آمن. ما فيه طريقة نسترجعه لو ضاع، ولا حتى إدارة فنجان.</p>
      <label class="pvlab">رقم التفعيل (أرسله لإدارة فنجان)</label><div class="pvsid">${P.fresh.sid}</div>
      <p class="pvnote">رقم التفعيل ما يفتح الأسئلة ولا يكشف الكود. بعد ما تتفعّل المساحة، ادخلوا بالكود.</p>
      <div class="fjrow pvbtns"><button class="rbtn" data-pv="copycode">📋 نسخ الكود (لك بس)</button><button class="gbtn" data-pv="copysid">📋 نسخ رقم التفعيل</button><button class="rbtn" data-pv="back">→ رجوع للدخول</button></div>${st}</div>`;
  }
  return `<div class="pvbox"><div class="pvhead"><span class="pvlock">🔒</span><div><b>اكتب الكود</b></div></div>
    <input id="pv-code" class="pvin" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" maxlength="24" value="${esc(P.typed||"")}">
    <label class="pvrem"><input type="checkbox" id="pv-rem" ${P.rem===false?"":"checked"}> تذكّر الكود في هذا الجهاز</label>
    <div class="fjrow pvbtns"><button class="gbtn" data-pv="enter" ${P.busy?"disabled":""}>${P.busy?"جاري الفتح…":"افتح 🔓"}</button><button class="rbtn" data-pv="new">كود جديد</button></div>${st}</div>`;
};

async function copy(text){ try{ await navigator.clipboard.writeText(text); return true; }catch(e){ return false; } }
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-pv]"); if(!b || b.disabled) return;
  e.stopPropagation();
  const v = b.dataset.pv; P.err = ""; P.ok = "";
  if(v==="enter"){
    const inp = document.getElementById("pv-code"), rem = document.getElementById("pv-rem");
    P.typed = inp ? inp.value : ""; P.rem = rem ? rem.checked : true; P.busy = true; render();
    try{ await unlock(P.typed, P.rem); P.typed = ""; }
    catch(err){ P.err = ERR[err && err.message] || "ما قدرنا نتصل. تأكد من الإنترنت وحاول مرة ثانية."; console.warn(err); }
    P.busy = false; render();
  }
  else if(v==="new"){ const c = newCode(); P.fresh = {code:c, sid:await sidOf(c)}; P.mode = "new"; render(); }
  else if(v==="back"){ P.mode = ""; if(P.fresh) P.typed = fmtCode(P.fresh.code); render(); }
  else if(v==="copycode"){ const ok = await copy(fmtCode(P.fresh.code)); P.ok = ok ? "انتسخ الكود. احفظه عندك ولا ترسله لأحد غير اللي بيلعبون معك." : "ما قدرنا ننسخ، اكتبه بيدك."; render(); }
  else if(v==="copysid"){ const ok = await copy(P.fresh.sid); P.ok = ok ? "انتسخ رقم التفعيل. أرسله لإدارة فنجان." : "ما قدرنا ننسخ، اكتبه بيدك."; render(); }
  else if(v==="show"){ P.show = !P.show; render(); }
  else if(v==="link"){ const ok = await copy(location.origin + location.pathname + "#priv=" + fmtCode(code)); P.ok = ok ? "انتسخ الرابط. اللي يفتحه يدخل مباشرة، فأرسله بس للي تبيهم يلعبون معك." : "ما قدرنا ننسخ."; render(); }
  else if(v==="lock") lock();
  else if(v==="backup"){ P.busy = true; P.ok = "جاري تجهيز النسخة…"; render();
    try{ await backup(); P.ok = "تنزّلت النسخة. احفظها في مكان آمن، لأنها مب مشفّرة."; }catch(err){ P.err = "ما قدرنا نجهّز النسخة."; }
    P.busy = false; render(); }
}, true);
document.addEventListener("change", async e => {
  if(e.target.id !== "pv-restore") return;
  e.stopPropagation();
  const f = e.target.files && e.target.files[0]; if(!f) return;
  P.busy = true; P.err = ""; P.ok = "جاري الاسترجاع…"; render();
  try{ const n = await restore(f); P.ok = `رجعت النسخة: ${n} سؤال.`; }catch(err){ P.ok = ""; P.err = "الملف مب نسخة فنجان خاصة، أو صار خلل في الاسترجاع."; }
  P.busy = false; render();
}, true);
// from the editor, "العب الحين" goes back to the برايفت screen
document.addEventListener("click", e => {
  const b = e.target.closest('[data-act="setup"]'); if(!b || !store.priv) return;
  e.stopPropagation(); ui.view = "home"; ui.fjs = "priv"; render(); window.scrollTo({top:0});
}, true);
// "حروفنا" on the private screen opens the letters game on the family's pack
document.addEventListener("click", e => {
  const b = e.target.closest('.pvbox [data-act="lettersmenu"]'); if(b && LETTER_PACKS.priv) ui.lpack = "priv";
}, true);
// opening the editor from the private screen starts on the family's first category
document.addEventListener("click", e => {
  const b = e.target.closest('[data-act="admin"]'); if(!b || !store.priv) return;
  const first = adminCats().find(c => c.priv); if(first && !(catById(ui.adminCat)||{}).priv) ui.adminCat = first.id;
}, true);

/* ---------- hidden ways in: nothing on screen mentions the private space until a device has opened it ---------- */
function goPriv(){ ui.view = "home"; ui.fjs = "priv"; render(); window.scrollTo({top:0}); }
function fromHash(){
  const m = /^#priv(?:=([0-9A-Za-z\- ]{16,24}))?$/.exec(decodeURIComponent(location.hash || ""));
  if(!m) return false;
  history.replaceState(null, "", location.pathname + location.search);    // the code never stays in the address bar
  goPriv();
  if(m[1] && !P.on){ P.busy = true; render();
    unlock(m[1], true).catch(err => { P.err = ERR[err && err.message] || "ما قدرنا نتصل. تأكد من الإنترنت وحاول مرة ثانية."; })
      .finally(() => { P.busy = false; render(); }); }
  return true;
}
window.addEventListener("hashchange", fromHash);
let taps = [];
document.addEventListener("click", e => {
  if(!e.target.closest(".fjbiglogo")) return;
  const t = Date.now(); taps = taps.filter(x => t - x < 2500).concat(t);
  if(taps.length >= 5){ taps = []; goPriv(); }
}, true);

/* ---------- reopen a remembered space quietly on load ---------- */
try{ if(sessionStorage.getItem("fenjan-priv-view")){ sessionStorage.removeItem("fenjan-priv-view"); ui.fjs = "priv"; render(); } }catch(e){}
const saved = remembered();
fromHash();
if(saved && !P.busy && !P.on){ P.busy = true; unlock(saved, !!(function(){ try{ return localStorage.getItem(LSK); }catch(e){ return ""; } })())
  .catch(err => { P.err = ERR[err && err.message] || ""; })
  .finally(() => { P.busy = false; render(); }); }
})();
