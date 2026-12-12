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
const Q = {}; CATS.forEach(c => c.qs.forEach((x, i) => { const id = c.id + "-" + i; Q[id] = {id, cat:c.id, q:x[0], a:x[1], alt:x[2] || [], img:x[3] || "", exp:x[4] || "", dec:x[5] || []}; }));
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
function norm(s){
  return String(s || "").toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[^\p{L}\p{N}.\-]+/gu, " ").replace(/[.\-](?!\d)/g, " ")
    .trim().split(" ").filter(Boolean).map(w => w.length > 3 ? w.replace(/^(ال|وال)/, "") : w).join(" ");
}
// الجواب الصح ثابت: الجواب المزيّف ينرفض بس لو هو نفس الجواب (أو وحدة من طرق كتابته) بالضبط.
// «سورة التوبة» تنقبل كجواب مزيّف حتى لو الجواب «التوبة».
function isRight(text, q){
  const n = norm(text); if(!n) return false;
  return [q.a, ...q.alt].some(x => norm(x) === n);
}
// نوع الجواب يطلع تحت السؤال (اسم ثنائي، رقم، سنة، كلمتين…) بدل الفراغات
const PERSON = new Set(window.TK_PERSON || []);
function kindHint(qid){
  const q = Q[qid], a = String(q.a).trim(), w = a.split(/\s+/).length;
  if(/^[A-Za-z]+\d+$/.test(a)) return "🔤 الجواب حروف وأرقام بالإنجليزي";
  if(/^-?[\d٠-٩]/.test(a)){
    if(/^\d{4}$/.test(a) && /سنة/.test(q.q)) return "📅 الجواب سنة";
    if(/\d-\d/.test(a)) return "🔢 الجواب نتيجة بالأرقام";
    if(/^-/.test(a)) return "🔢 الجواب رقم (تحت الصفر)";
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
  fn: {n:"فنجان", o:["دشداشة وكمة","مصر وبشت","نينجا","بطل خارق","ساموراي","طيّار","رائد فضاء","طبّاخ","لاعب كورة",
    "قرصان","ساحر","روبوت","ديناصور","بدوي","فارس","دي جي","محقق","ملك"]},
  fa: {n:"فنجانة", o:["اللبس العماني","لبس العيد","فتاة سحرية","بطلة خارقة","محاربة","طيّارة","رائدة فضاء","عالمة","رسّامة",
    "وردة","أميرة","ساحرة","قرصانة","نجمة روك","رياضية","كاجوال","محققة","رائدة فضاء",
    "قرصانة","ساحرة","فارسة","دي جي","روبوت","ملكة","ديناصورة","محققة","غوّاصة"]}
};
// ترتيب الملابس في صفحة الشخصية (الأرقام ثابتة عشان الشخصيات المحفوظة)
const range = (a, b) => Array.from({length: b - a + 1}, (_, i) => a + i);
const OUTFIT_GROUPS = {
  fn: [["كلاسيكي", range(0, 8)], ["مغامرات ✨", range(9, 17)]],
  fa: [["بحجاب", [...range(0, 8), ...range(18, 26)]], ["بدون حجاب", range(9, 17)]]
};
const COLORS = [["عنابي","#8d1b2a","#5e1019"],["ذهبي","#f2b632","#b07a12"],["أخضر","#178a48","#0a5233"],["أزرق","#2d5bb8","#173a80"],
  ["بنفسجي","#7b2c8f","#4b1659"],["تركوازي","#1aa39a","#0c6c66"],["برتقالي","#e8792b","#a64c10"],["وردي","#e0528a","#9c2457"]];
/* مكان العيون والفم في صورة الشخصية (نسبة مئوية من مربع الصورة)، انقاس من الصور نفسها */
const FACES = {"fn-0":[53.3,53.2,51.4],"fn-1":[50.5,52.9,51.3],"fn-2":[49.1,52.9,51.3],"fn-3":[53.3,48.7,51.4],"fn-4":[50.4,48.9,51.3],"fn-5":[49.1,49.0,51.3],"fn-6":[52.5,49.5,48.2],"fn-7":[50.4,49.2,51.5],"fn-8":[48.8,48.9,51.3],"fa-0":[53.0,46.4,53.2],"fa-1":[50.4,46.4,53.2],"fa-2":[46.8,46.4,52.9],"fa-3":[53.0,43.0,53.1],"fa-4":[50.5,43.0,53.2],"fa-5":[47.4,43.1,52.9],"fa-6":[52.8,44.8,53.2],"fa-7":[50.1,43.7,53.3],"fa-8":[48.1,45.1,53.3],"fa-10":[50.7,50.6,52.0],"fa-11":[50.7,52.3,51.5],"fa-12":[50.5,49.0,51.7],"fa-13":[50.3,50.4,51.2],"fa-14":[50.6,52.6,51.5],"fa-15":[50.2,50.1,51.2],"fa-16":[50.7,50.9,51.5],"fa-17":[50.6,52.6,51.7],"fa-9":[50.6,49.3,51.7],"fn-10":[51.0,56.9,52.3],"fn-11":[50.8,58.9,51.7],"fn-12":[50.8,51.8,52.3],"fn-13":[50.8,53.9,51.5],"fn-14":[50.8,55.2,52.0],"fn-15":[50.8,50.6,51.5],"fn-16":[51.0,52.5,52.5],"fn-17":[50.6,54.1,52.3],"fn-9":[51.0,55.5,51.5],"fa-18":[50.6,51.2,52.3],"fa-19":[50.6,52.8,52.3],"fa-20":[50.6,54.3,51.2],"fa-21":[50.5,44.5,50.7],"fa-22":[50.3,45.9,50.9],"fa-23":[50.5,47.7,50.7],"fa-24":[50.6,47.9,52.0],"fa-25":[50.4,48.3,52.0],"fa-26":[50.4,49.6,52.0]};
function faceOf(b, o){ const f = FACES[b + "-" + o] || [50, 50, 51]; return {ex:f[0], ey:f[1], ew:f[2], my:f[1] + f[2]*0.235}; }
/* ---------- الإكسسوارات (فوق الشخصية) والتأثيرات (ورا الشخصية وحواليها) ----------
   مكانها محسوب من مكان العيون في كل لبس (FACES). الرقم ثابت لكل واحد عشان الشخصيات المحفوظة ما تتغيّر؛
   الترتيب في صفحة الشخصية من GROUPS. التدرّجات معرّفة مرة وحدة في trick.html (#tkdefs). */
const GEO = {"fn-0":[40.1,54.6,66.7,54.4,53.9,66.7,"#fdc877"],"fn-1":[37.1,54.4,63.9,54.2,51.1,66.4,"#fdc977"],"fn-2":[35.7,54.3,62.5,54.3,49.7,66.4,"#fec878"],"fn-3":[40.1,50.1,66.7,49.9,53.9,61.9,"#fec473"],"fn-4":[37.2,50.3,63.8,50.1,51.1,62.2,"#fdc675"],"fn-5":[36.0,50.4,62.5,50.3,49.7,62.5,"#fec374"],"fn-6":[39.7,50.1,66.2,50.1,53.8,62.2,"#fdc575"],"fn-7":[37.4,50.6,63.9,50.3,51.0,62.6,"#fdc072"],"fn-8":[35.7,50.3,62.1,50.1,49.4,62.4,"#fec475"],"fa-0":[39.9,47.9,66.4,47.8,53.5,60.3,"#fdc97e"],"fa-1":[37.1,47.9,63.8,47.9,50.8,60.3,"#fdc87e"],"fa-2":[33.6,47.9,60.1,47.9,47.2,60.3,"#fdc97f"],"fa-3":[39.9,44.6,66.4,44.7,53.5,57.1,"#fdc87e"],"fa-4":[36.9,44.7,64.2,44.6,50.8,56.9,"#fdcc83"],"fa-5":[34.3,44.7,60.8,44.6,47.9,57.1,"#fcc77d"],"fa-6":[39.3,46.2,66.2,46.4,53.2,58.8,"#fdc881"],"fa-7":[36.8,45.4,63.5,45.3,50.7,57.8,"#fdc97f"],"fa-8":[34.7,46.7,61.5,46.7,48.5,59.0,"#fdc77d"],"fa-10":[37.2,51.9,64.2,51.9,51.1,64.6,"#fdc783"],"fa-11":[37.4,53.6,64.0,53.6,51.4,66.2,"#fcc783"],"fa-12":[37.1,50.3,63.9,50.3,51.1,62.9,"#fcc783"],"fa-13":[37.1,51.7,63.6,51.7,50.8,64.4,"#fcc783"],"fa-14":[37.2,53.9,63.9,53.9,51.1,66.4,"#fbc681"],"fa-15":[36.9,51.4,63.5,51.4,50.8,64.0,"#fdc984"],"fa-16":[37.4,52.2,64.0,52.2,51.2,65.1,"#fdc886"],"fa-17":[37.2,53.9,64.0,53.9,51.2,66.8,"#fcc883"],"fa-9":[37.2,50.6,64.0,50.6,51.2,63.5,"#fcc783"],"fn-10":[37.5,58.3,64.6,58.1,51.5,70.3,"#fbc678"],"fn-11":[37.4,60.3,64.2,60.1,51.2,72.2,"#fcc67b"],"fn-12":[37.2,53.2,64.3,52.9,51.4,65.3,"#fcc779"],"fn-13":[37.5,55.3,64.2,55.1,51.5,67.2,"#fcc678"],"fn-14":[37.4,56.5,64.3,56.4,51.1,68.5,"#fbc678"],"fn-15":[37.5,51.9,64.2,51.8,51.2,64.0,"#fcc779"],"fn-16":[37.4,53.8,64.6,53.8,51.5,65.8,"#fbc678"],"fn-17":[37.1,55.4,64.2,55.4,51.2,67.4,"#fcc678"],"fn-9":[37.6,56.8,64.3,56.8,51.5,69.0,"#fcc779"],"fa-18":[37.1,52.5,64.2,52.5,51.0,64.6,"#fbcb83"],"fa-19":[37.1,54.2,64.2,54.0,50.6,66.2,"#fdcb81"],"fa-20":[37.4,55.6,63.9,55.7,50.8,67.6,"#fdcb81"],"fa-21":[37.4,45.7,63.6,46.0,50.7,57.8,"#fccd84"],"fa-22":[37.1,47.1,63.5,47.4,50.7,59.2,"#fccb83"],"fa-23":[37.4,48.9,63.6,49.0,50.7,61.0,"#fccb81"],"fa-24":[37.1,49.2,64.0,49.3,51.0,61.2,"#fbcc83"],"fa-25":[36.9,49.6,63.9,49.6,50.8,61.8,"#fdcb81"],"fa-26":[36.9,50.8,63.9,51.0,50.7,62.8,"#fccb7f"]};
/* ---------- تعابير الوجه ----------
   الوجوه المرسومة فمها مفتوح، فنغطي العين أو الفم بلون البشرة (GEO: مكان العيون والفم ولون البشرة في كل لبس،
   مقاسة من الصور نفسها) ونرسم فوقها التعبير الجديد. */
const DK = "#2a1010";
function geo(b, o){ const g = GEO[b + "-" + o] || GEO["fn-0"]; return {lx:g[0], ly:g[1], rx:g[2], ry:g[3], mx:g[4], my:g[5], sk:g[6]}; }
const patchEye = (G, x, y) => `<ellipse cx="${x}" cy="${y}" rx="7.2" ry="7.9" fill="${G.sk}" filter="url(#tkSoft)"/>`;
const patchMouth = G => `<ellipse cx="${G.mx}" cy="${G.my}" rx="9.6" ry="7.2" fill="${G.sk}" filter="url(#tkSoft)"/>`;
const smileM = (G, w = 6, d = 4) => `<path d="M${P(G.mx - w)} ${P(G.my - 2)} q${w} ${d + 2} ${2*w} 0" fill="none" stroke="${DK}" stroke-width="2" stroke-linecap="round"/>`;
const frownM = G => `<path d="M${P(G.mx - 5)} ${P(G.my + 2.5)} q5 -4.5 10 0" fill="none" stroke="${DK}" stroke-width="2" stroke-linecap="round"/>`;
const oM = (G, rx = 3, ry = 3.8) => `<ellipse cx="${G.mx}" cy="${P(G.my + 0.5)}" rx="${rx}" ry="${ry}" fill="#3a0d14" stroke="${DK}" stroke-width="1.2"/><ellipse cx="${G.mx}" cy="${P(G.my + ry*0.55)}" rx="${P(rx*0.6)}" ry="${P(ry*0.35)}" fill="#e0525f"/>`;
const happyEye = (x, y) => `<path d="M${P(x - 4.8)} ${P(y + 1.8)} q4.8 -7 9.6 0" fill="none" stroke="${DK}" stroke-width="2.3" stroke-linecap="round"/>`;
// جفن مايل: in = جهة الوسط. زاوية موجبة = زعلان (الداخل ينزل)، سالبة = حزين (الداخل يرتفع)
function lid(G, x, y, inner, slant, low){
  const o = -inner, yi = y - 7 + slant + low, yo = y - 7 - slant + low;
  return `<path d="M${P(x + o*7.5)} ${P(y - 9)} L${P(x + inner*7.5)} ${P(y - 9)} L${P(x + inner*7.5)} ${P(yi)} L${P(x + o*7.5)} ${P(yo)}z" fill="${G.sk}"/>`
    + `<path d="M${P(x + o*6.5)} ${P(yo + 0.2)} L${P(x + inner*6.5)} ${P(yi + 0.2)}" stroke="${DK}" stroke-width="2.4" stroke-linecap="round"/>`;
}
const lids = (G, slant, low) => lid(G, G.lx, G.ly, 1, slant, low) + lid(G, G.rx, G.ry, -1, slant, low);
const tear = (x, y, s = 1) => `<path d="M${x} ${y} q${-2.2*s} ${3.5*s} 0 ${5*s} q${2.2*s} ${-1.5*s} 0 ${-5*s}z" fill="#6cc8ff" stroke="#2a7fb8" stroke-width=".7"/>`;
const blush = G => `<ellipse cx="${P(G.lx - 2)}" cy="${P(G.ly + 9)}" rx="4" ry="2.3" fill="#ff6f8f" opacity=".5"/><ellipse cx="${P(G.rx + 2)}" cy="${P(G.ry + 9)}" rx="4" ry="2.3" fill="#ff6f8f" opacity=".5"/>`;
const MOODS = [
  {n:"فرحان", svg:() => ""},
  {n:"مبتسم", svg:G => patchMouth(G) + smileM(G) + blush(G)},
  {n:"يضحك", svg:G => patchEye(G, G.lx, G.ly) + patchEye(G, G.rx, G.ry) + happyEye(G.lx, G.ly) + happyEye(G.rx, G.ry) + blush(G)},
  {n:"يغمز", svg:G => patchEye(G, G.rx, G.ry) + happyEye(G.rx, G.ry) + patchMouth(G) + `<path d="M${P(G.mx - 6)} ${P(G.my - 1)} q7 5 12 -2" fill="none" stroke="${DK}" stroke-width="2" stroke-linecap="round"/>`},
  {n:"ماكر", svg:G => lids(G, 0, 3.2) + patchMouth(G) + `<path d="M${P(G.mx - 6)} ${P(G.my)} q6 2.5 10 -3.5" fill="none" stroke="${DK}" stroke-width="2.1" stroke-linecap="round"/>`},
  {n:"متفاجئ", svg:G => patchMouth(G) + oM(G, 3.4, 4.4) + `<path d="M${P(G.lx - 5)} ${P(G.ly - 11)} q5 -3 10 0 M${P(G.rx - 5)} ${P(G.ry - 11)} q5 -3 10 0" fill="none" stroke="${DK}" stroke-width="1.8" stroke-linecap="round"/>`},
  {n:"حزين", svg:G => lids(G, -2.6, 1) + patchMouth(G) + frownM(G)},
  {n:"زعلان", svg:G => lids(G, 3, 1.5) + patchMouth(G) + `<path d="M${P(G.mx - 5)} ${P(G.my + 1.5)} q5 -2.5 10 0" fill="none" stroke="${DK}" stroke-width="2.2" stroke-linecap="round"/>` + `<path d="M84 14 l4 -4 M86 18 l5 -1 M80 12 l0 -5" stroke="#e0303d" stroke-width="2" stroke-linecap="round"/>`},
  {n:"يبكي", svg:G => lids(G, -2.6, 1) + patchMouth(G) + oM(G, 4.2, 3) + tear(G.lx - 1, G.ly + 5) + tear(G.rx + 1, G.ry + 5, 1.2)},
  {n:"لسان", svg:G => patchEye(G, G.rx, G.ry) + happyEye(G.rx, G.ry) + patchMouth(G) + smileM(G, 5.5, 2.5) + `<path d="M${P(G.mx - 3)} ${P(G.my + 1.2)} v2.5 a3 3 0 0 0 6 0 v-2.5z" fill="#ff6f8f" stroke="${DK}" stroke-width="1.1"/>`},
  {n:"مغرور", svg:G => lids(G, 0, 4.2) + patchMouth(G) + `<path d="M${P(G.mx - 4)} ${P(G.my + 1)} h8" stroke="${DK}" stroke-width="2.1" stroke-linecap="round"/>`},
  {n:"مرعوب", svg:G => patchMouth(G) + `<rect x="${P(G.mx - 6)}" y="${P(G.my - 3)}" width="12" height="6.5" rx="3" fill="#fff" stroke="${DK}" stroke-width="1.6"/><path d="M${P(G.mx - 6)} ${P(G.my + 0.2)} h12 M${P(G.mx - 2)} ${P(G.my - 3)} v6.5 M${P(G.mx + 2)} ${P(G.my - 3)} v6.5" stroke="${DK}" stroke-width=".9"/>` + tear(G.rx + 7, G.ry - 6, 0.9)}
];
const ACC = [
  {n:"بدون", svg:() => ""},
  {n:"نظارة", svg:f => roundGlasses(f)},
  {n:"نظارة شمسية", svg:f => aviators(f)},
  {n:"نظارة نجوم", svg:f => shapeGlasses(f, (x, y, r) => star(x, y, r * 1.25, "url(#tkGold)"))},
  {n:"نظارة قلوب", svg:f => shapeGlasses(f, (x, y, r) => heart(x, y + r * 0.15, r * 1.15, "url(#tkPink)"))},
  {n:"خدود", svg:f => `<ellipse cx="${f.ex-f.ew*0.33}" cy="${f.ey+7}" rx="4.5" ry="2.6" fill="#ff6f8f" opacity=".55"/><ellipse cx="${f.ex+f.ew*0.33}" cy="${f.ey+7}" rx="4.5" ry="2.6" fill="#ff6f8f" opacity=".55"/>`},
  {n:"فيونكة", svg:f => bow(f.ex, f.my + 19, 1.25)},
  {n:"ميدالية", svg:f => medal(f.ex, Math.min(f.my + 12, 72))},
  {n:"قلب طاير", svg:() => heart(84, 15, 9, "url(#tkPink)") + heart(73, 7, 4.5, "url(#tkPink)")},
  {n:"نظارة المستقبل", svg:f => visor(f)},
  {n:"مونوكل", svg:f => monocle(f)},
  {n:"علم عُمان", svg:f => omanCheek(f)},
  {n:"سلسلة ذهب", svg:f => chain(f)},
  {n:"تاج", svg:() => crown(80, 14)},
  {n:"هالة", svg:() => `<ellipse cx="50" cy="7" rx="21" ry="5" fill="none" stroke="url(#tkHalo)" stroke-width="3.6" filter="url(#tkGlow)"/>`},
  {n:"فقاعة ؟", svg:() => bubble(80, 15, "؟")},
  {n:"فقاعة !", svg:() => bubble(80, 15, "!")},
  {n:"قناع مخادع", svg:f => mask(f)},
  {n:"نظارة 3D", svg:f => glasses3d(f)},
  {n:"وردة", svg:f => flower(f.ex + f.ew * 0.36, f.ey - f.ew * 0.32)},
  // الشنب واللحية: رسمات ChatGPT (fj/w/beard-N.webp) مقصوصة من نفس الوجه بفم مسكّر، وتنحط حسب مكان العيون
  {n:"شنب", only:"fn", img:1}, {n:"شنب عريض", only:"fn", img:2}, {n:"لحية", only:"fn", img:4}, {n:"سكسوكة", only:"fn", img:6},
  {n:"شنب ملفوف", only:"fn", img:3}, {n:"لحية طويلة", only:"fn", img:5}, {n:"لحية الفك", only:"fn", img:7},
  {n:"لحية خفيفة", only:"fn", img:8}, {n:"لحية مرتبة", only:"fn", img:9}
];
// صورة الشنب/اللحية مقصوصة من مربع (28..80 × 58..94) في رسمة fn-0 (عيونها في 40.1/66.7 على ارتفاع 54.5)
function beardImg(n, G){
  const k = (G.rx - G.lx) / 26.6, cx = (G.lx + G.rx) / 2, cy = (G.ly + G.ry) / 2;
  const L = cx + (28 - 53.4) * k, T = cy + (58 - 54.5) * k;
  return `<img class="bd" src="fj/w/beard-${n}.webp" alt="" draggable="false" style="left:${P(L)}%;top:${P(T)}%;width:${P(52 * k)}%">`;
}
const FX = [
  {n:"بدون", svg:() => ""},
  {n:"نار", back:true, svg:() => fire()},
  {n:"برق", svg:() => bolt(9, 30, 1) + bolt(91, 30, -1)},
  {n:"لمعة", svg:() => sparkle(13, 18, 6) + sparkle(87, 26, 4.5) + sparkle(10, 52, 3.5) + sparkle(90, 58, 5)},
  {n:"قوس قزح", back:true, svg:() => rainbow()},
  {n:"أشعة ذهبية", back:true, svg:() => rays()},
  {n:"قلوب", svg:() => heart(12, 22, 5, "url(#tkPink)") + heart(89, 14, 6.5, "url(#tkPink)") + heart(88, 48, 4, "url(#tkPink)") + heart(11, 52, 3.5, "url(#tkPink)")},
  {n:"نجوم", svg:() => star(12, 16, 6, "url(#tkGold)") + star(88, 20, 5, "url(#tkGold)") + star(90, 52, 3.5, "url(#tkGold)") + star(9, 50, 3.5, "url(#tkGold)")},
  {n:"فقاعات", svg:() => [[10,30,4],[15,18,2.5],[88,24,5],[91,45,2.8],[8,52,2.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(200,240,255,.35)" stroke="#e6fbff" stroke-width=".9"/><circle cx="${x - r*0.35}" cy="${y - r*0.35}" r="${r*0.25}" fill="#fff"/>`).join("")},
  {n:"دخان", back:true, svg:() => [[18,78,14],[82,80,15],[50,92,18],[8,62,9],[92,64,10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#efe6f5" opacity=".55"/>`).join("")},
  {n:"فضاء", back:true, svg:() => `<rect width="100" height="100" fill="url(#tkSpace)"/>` + [[12,12],[30,8],[70,10],[88,30],[8,40],[92,8],[20,30]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? .9 : 1.5}" fill="#fff"/>`).join("") + `<circle cx="84" cy="16" r="6" fill="url(#tkGold)"/><ellipse cx="84" cy="16" rx="10" ry="2.4" fill="none" stroke="#ffe9a8" stroke-width="1.2" transform="rotate(-20 84 16)"/>`},
  {n:"ثلج", svg:() => [[12,14],[86,12],[90,42],[8,46],[24,6],[72,6]].map(([x, y], i) => flake(x, y, i % 2 ? 3 : 4.5)).join("")}
];
const GROUPS = [
  ["نظارات", [1, 2, 3, 4, 9, 10, 18, 17]],
  ["الوجه والرقبة", [5, 11, 6, 7, 12, 19]],
  ["شنب ولحية", [20, 24, 21, 22, 23, 25, 26, 27, 28]],
  ["فوق الرأس", [13, 14, 8, 15, 16]]
];
const P = n => +n.toFixed(1);
function roundGlasses(f){
  const r = f.ew * 0.15, dx = f.ew * 0.22, L = f.ex - dx, R = f.ex + dx, y = f.ey;
  return `<g fill="url(#tkLens)" stroke="#2a1410" stroke-width="1.7"><circle cx="${P(L)}" cy="${P(y)}" r="${P(r)}"/><circle cx="${P(R)}" cy="${P(y)}" r="${P(r)}"/></g>`
    + `<path d="M${P(L + r)} ${P(y - 1)} q${P(dx - r)} -3 ${P(2 * (dx - r))} 0" fill="none" stroke="#2a1410" stroke-width="1.7"/>`
    + `<path d="M${P(L - r*0.5)} ${P(y - r*0.45)} l${P(r*0.35)} -${P(r*0.3)} M${P(R - r*0.5)} ${P(y - r*0.45)} l${P(r*0.35)} -${P(r*0.3)}" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>`;
}
function aviators(f){
  const dx = f.ew * 0.22, w = f.ew * 0.19, h = f.ew * 0.15, y = f.ey - 1;
  const lens = x => `<path d="M${P(x - w)} ${P(y - h*0.45)} q${P(w)} -${P(h*0.35)} ${P(2*w)} 0 q0 ${P(h*1.35)} -${P(w)} ${P(h*1.3)} q-${P(w)} 0 -${P(w)} -${P(h*1.3)}z" fill="url(#tkShade)" stroke="#d8a531" stroke-width="1.3"/>`;
  return lens(f.ex - dx) + lens(f.ex + dx) + `<path d="M${P(f.ex - dx + w)} ${P(y - h*0.45)} q${P(dx - w)} -2.4 ${P(2*(dx - w))} 0" fill="none" stroke="#d8a531" stroke-width="1.5"/>`
    + `<path d="M${P(f.ex - dx - w*0.55)} ${P(y)} l${P(w*0.5)} -${P(h*0.35)} M${P(f.ex + dx - w*0.55)} ${P(y)} l${P(w*0.5)} -${P(h*0.35)}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".65"/>`;
}
function shapeGlasses(f, draw){ const dx = f.ew * 0.22, r = f.ew * 0.16; return draw(f.ex - dx, f.ey, r) + draw(f.ex + dx, f.ey, r) + `<path d="M${P(f.ex - dx*0.45)} ${P(f.ey - 1)} h${P(dx*0.9)}" stroke="#7d4a05" stroke-width="1.7"/>`; }
function visor(f){
  const w = f.ew * 0.5, h = f.ew * 0.2, y = f.ey - h * 0.55;
  return `<rect x="${P(f.ex - w)}" y="${P(y)}" width="${P(2*w)}" height="${P(h)}" rx="${P(h/2)}" fill="url(#tkCyan)" stroke="#0b3d57" stroke-width="1.4" opacity=".93"/>`
    + `<path d="M${P(f.ex - w*0.8)} ${P(y + h*0.32)} h${P(w*0.9)}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>`
    + `<circle cx="${P(f.ex + w*0.62)}" cy="${P(y + h*0.5)}" r="1.4" fill="#ff4fd8"/>`;
}
function monocle(f){
  const x = f.ex + f.ew * 0.22, y = f.ey, r = f.ew * 0.17;
  return `<circle cx="${P(x)}" cy="${P(y)}" r="${P(r)}" fill="rgba(220,240,255,.25)" stroke="url(#tkGold)" stroke-width="2.4"/>`
    + `<path d="M${P(x + r*0.7)} ${P(y + r*0.7)} q6 10 2 22 q-2 6 3 12" fill="none" stroke="url(#tkGold)" stroke-width="1.2" stroke-dasharray="2 1.3"/>`
    + `<path d="M${P(x - r*0.5)} ${P(y - r*0.4)} l${P(r*0.35)} -${P(r*0.3)}" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`;
}
function glasses3d(f){
  const dx = f.ew * 0.22, w = f.ew * 0.17, h = f.ew * 0.14, y = f.ey - h/2;
  return `<rect x="${P(f.ex - dx - w)}" y="${P(y)}" width="${P(2*w)}" height="${P(h)}" rx="2" fill="#e0303d" fill-opacity=".8" stroke="#fff" stroke-width="1.6"/>`
    + `<rect x="${P(f.ex + dx - w)}" y="${P(y)}" width="${P(2*w)}" height="${P(h)}" rx="2" fill="#1fa7d6" fill-opacity=".8" stroke="#fff" stroke-width="1.6"/>`
    + `<path d="M${P(f.ex - dx + w)} ${P(y + 2)} h${P(2*(dx - w))}" stroke="#fff" stroke-width="2"/>`;
}
function mask(f){
  const w = f.ew * 0.46, y = f.ey, h = f.ew * 0.17, x = f.ex;
  return `<path d="M${P(x - w)} ${P(y - h*0.6)} q${P(w*0.5)} -${P(h*0.5)} ${P(w)} ${P(h*0.15)} q${P(w*0.5)} -${P(h*0.65)} ${P(w)} -${P(h*0.15)} q${P(w*0.08)} ${P(h*1.4)} -${P(w*0.42)} ${P(h*1.45)} q-${P(w*0.4)} 0 -${P(w*0.58)} -${P(h*0.55)} q-${P(w*0.18)} ${P(h*0.55)} -${P(w*0.58)} ${P(h*0.55)} q-${P(w*0.5)} -${P(h*0.05)} -${P(w*0.42)} -${P(h*1.45)}z" fill="url(#tkMask)" stroke="#2a0d33" stroke-width="1.3"/>`
    + `<ellipse cx="${P(x - w*0.45)}" cy="${P(y)}" rx="${P(w*0.2)}" ry="${P(h*0.36)}" fill="#1a0820"/><ellipse cx="${P(x + w*0.45)}" cy="${P(y)}" rx="${P(w*0.2)}" ry="${P(h*0.36)}" fill="#1a0820"/>`
    + `<path d="M${P(x - w)} ${P(y - h*0.5)} q-6 -6 -4 -12 M${P(x + w)} ${P(y - h*0.5)} q6 -6 4 -12" stroke="#f2b632" stroke-width="1.6" fill="none"/>`;
}
function omanCheek(f){
  const x = f.ex + f.ew * 0.3, y = f.ey + 6.5, w = 7.5, h = 5.5;
  return `<g transform="rotate(-8 ${P(x)} ${P(y)})"><rect x="${P(x - w/2)}" y="${P(y - h/2)}" width="${w}" height="${h}" rx="1" fill="#fff"/><rect x="${P(x - w/2)}" y="${P(y - h/2 + h/3)}" width="${w}" height="${P(h/3)}" fill="#db161b"/><rect x="${P(x - w/2)}" y="${P(y + h/2 - h/3)}" width="${w}" height="${P(h/3)}" fill="#008000"/><rect x="${P(x - w/2)}" y="${P(y - h/2)}" width="2.4" height="${h}" fill="#db161b"/></g>`;
}
function chain(f){
  const y = f.my + 13, x = f.ex;
  return `<path d="M${P(x - 15)} ${P(y - 4)} q15 16 30 0" fill="none" stroke="url(#tkGold)" stroke-width="2.4" stroke-dasharray="2.4 1"/>`
    + `<path d="M${P(x)} ${P(y + 3)} l5 5 -5 7 -5 -7z" fill="url(#tkGold)" stroke="#8a5a10" stroke-width="1"/><path d="M${P(x - 1.5)} ${P(y + 7)} l1.5 -1.8" stroke="#fff" stroke-width="1"/>`;
}
function medal(x, y){
  return `<path d="M${P(x - 7)} ${P(y)} l7 13 l7 -13" fill="none" stroke="#2d5bb8" stroke-width="3.2"/><path d="M${P(x - 4)} ${P(y)} l4 8" stroke="#e0303d" stroke-width="1.6"/>`
    + `<circle cx="${P(x)}" cy="${P(y + 17)}" r="7" fill="url(#tkGold)" stroke="#8a5a10" stroke-width="1.4"/>` + star(x, y + 17, 3.8, "#fff4dc");
}
function bow(x, y, k){
  const a = 8 * k, b = 5 * k;
  return `<path d="M${P(x)} ${P(y)} q-${P(a*0.5)} -${P(b*1.4)} -${P(a)} -${P(b)} q-${P(a*0.2)} ${P(b)} 0 ${P(2*b)} q${P(a*0.5)} ${P(b*0.4)} ${P(a)} -${P(b)}z M${P(x)} ${P(y)} q${P(a*0.5)} -${P(b*1.4)} ${P(a)} -${P(b)} q${P(a*0.2)} ${P(b)} 0 ${P(2*b)} q-${P(a*0.5)} ${P(b*0.4)} -${P(a)} -${P(b)}z" fill="url(#tkRed)" stroke="#5e1019" stroke-width="1"/><circle cx="${P(x)}" cy="${P(y)}" r="${P(2.4*k)}" fill="#e0303d" stroke="#5e1019" stroke-width="1"/>`;
}
function crown(x, y){
  return `<g transform="rotate(14 ${x} ${y})"><path d="M${x-11} ${y+6} l-2 -12 6 5 7 -9 7 9 6 -5 -2 12z" fill="url(#tkGold)" stroke="#8a5a10" stroke-width="1.3" stroke-linejoin="round"/><rect x="${x-11}" y="${y+5}" width="22" height="4" rx="1.5" fill="url(#tkGold)" stroke="#8a5a10" stroke-width="1.1"/><circle cx="${x}" cy="${y+1}" r="1.8" fill="#e0303d"/><circle cx="${x-6.5}" cy="${y+2.5}" r="1.3" fill="#2d9cdb"/><circle cx="${x+6.5}" cy="${y+2.5}" r="1.3" fill="#2d9cdb"/></g>`;
}
function bubble(x, y, t){
  return `<path d="M${x-12} ${y-9} h24 a4 4 0 0 1 4 4 v11 a4 4 0 0 1 -4 4 h-12 l-6 6 v-6 h-6 a4 4 0 0 1 -4 -4 v-11 a4 4 0 0 1 4 -4z" fill="#fff" stroke="#3a1045" stroke-width="1.5"/><text x="${x}" y="${y+6}" text-anchor="middle" font-size="15" font-weight="900" fill="#7b2c8f" font-family="Lalezar,system-ui">${t}</text>`;
}
function flower(x, y){
  let p = ""; for(let i = 0; i < 5; i++){ const a = i * 72 * Math.PI / 180; p += `<ellipse cx="${P(x + 4*Math.cos(a))}" cy="${P(y + 4*Math.sin(a))}" rx="3.6" ry="2.6" transform="rotate(${i*72} ${P(x + 4*Math.cos(a))} ${P(y + 4*Math.sin(a))})" fill="#ff8fb8" stroke="#c0306a" stroke-width=".7"/>`; }
  return p + `<circle cx="${P(x)}" cy="${P(y)}" r="2.6" fill="url(#tkGold)"/>`;
}
function heart(x, y, r, fill){ return `<path d="M${P(x)} ${P(y + r*0.9)} c-${P(r*1.6)} -${P(r*0.9)} -${P(r*1.25)} -${P(r*2.3)} 0 -${P(r*1.45)} c${P(r*1.25)} -${P(r*0.85)} ${P(r*1.6)} ${P(r*0.55)} 0 ${P(r*1.45)}z" fill="${fill}" stroke="#fff" stroke-width="${P(Math.max(.8, r*0.14))}"/>`; }
function star(cx, cy, R, fill){ let p = ""; for(let i=0;i<10;i++){ const r = i % 2 ? R*0.45 : R, a = Math.PI/5*i - Math.PI/2; p += (i ? "L" : "M") + (cx + r*Math.cos(a)).toFixed(1) + " " + (cy + r*Math.sin(a)).toFixed(1); } return `<path d="${p}z" fill="${fill}" stroke="#7d4a05" stroke-width="1" stroke-linejoin="round"/>`; }
function sparkle(x, y, r){ return `<path d="M${x} ${y-r} Q${x} ${y} ${x+r} ${y} Q${x} ${y} ${x} ${y+r} Q${x} ${y} ${x-r} ${y} Q${x} ${y} ${x} ${y-r}z" fill="#fff8c4" stroke="#f2b632" stroke-width=".8"/>`; }
function flake(x, y, r){ return `<g stroke="#fff" stroke-width="1.1" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M${x} ${y-r} V${y+r}" transform="rotate(${a} ${x} ${y})"/>`).join("")}</g>`; }
function bolt(x, y, d){ return `<path d="M${x} ${y-16} l${-6*d} 15 h${6*d} l${-5*d} 16 l${13*d} -20 h${-6*d} l${5*d} -11z" fill="url(#tkGold)" stroke="#8a5a10" stroke-width="1" stroke-linejoin="round"/>`; }
function fire(){
  return `<path d="M0 100 V70 q6 8 8 -6 q4 10 9 2 q-2 -18 8 -30 q-1 16 9 18 q2 -14 -2 -24 q14 6 14 24 q8 -8 6 -22 q12 12 10 30 q6 -2 8 -10 q8 12 4 22 q8 -4 8 -14 q8 14 4 32 V100z" fill="url(#tkFire)" opacity=".95"/>`
    + `<path d="M4 100 V82 q5 4 7 -6 q4 8 8 0 q0 -10 6 -16 q0 10 6 12 q3 -8 1 -14 q9 6 8 18 q6 -4 5 -14 q8 8 7 20 q5 -2 6 -8 q6 8 3 16 q6 -2 6 -10 q6 10 3 20z" fill="#ffe27a" opacity=".75"/>`;
}
function rainbow(){ return ["#e0303d","#ff8a1f","#f2d32e","#2fb35a","#2d8bd8","#7b4ccf"].map((c, i) => `<path d="M${4 + i*3.5} 92 A${46 - i*3.5} ${46 - i*3.5} 0 0 1 ${96 - i*3.5} 92" fill="none" stroke="${c}" stroke-width="3.6" opacity=".85"/>`).join(""); }
function rays(){ let p = ""; for(let i = 0; i < 16; i++){ const a = i * Math.PI / 8; p += `<path d="M50 55 L${P(50 + 80*Math.cos(a - .09))} ${P(55 + 80*Math.sin(a - .09))} L${P(50 + 80*Math.cos(a + .09))} ${P(55 + 80*Math.sin(a + .09))}z"/>`; } return `<g fill="#ffe08a" opacity=".55">${p}</g>`; }

function avParse(code){
  // الصيغة: لبس.ملابس.إكسسوار.لون[.تأثير] (القديمة بدون تأثير تشتغل عادي)
  const m = /^(fn|fa)\.(\d{1,2})\.(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2}))?(?:\.(\d{1,2}))?$/.exec(code || "");
  if(!m) return {b:"fn", o:0, x:0, c:0, e:0, m:0};
  return {b:m[1], o:Math.min(BASES[m[1]].o.length - 1, +m[2]), x:Math.min(ACC.length-1, +m[3]), c:Math.min(COLORS.length-1, +m[4]), e:Math.min(FX.length-1, +(m[5] || 0)), m:Math.min(MOODS.length-1, +(m[6] || 0))};
}
const avCode = a => `${a.b}.${a.o}.${a.x}.${a.c}` + (a.e || a.m ? `.${a.e || 0}` : "") + (a.m ? `.${a.m}` : "");
function avRandom(){ const b = Math.random() < .5 ? "fn" : "fa", r = n => Math.floor(Math.random() * n); return avCode({b, o: r(BASES[b].o.length), x: Math.random() < .75 ? (n => ACC[n].only && ACC[n].only !== b ? 0 : n)(r(ACC.length)) : 0, c: r(COLORS.length), e: Math.random() < .5 ? r(FX.length) : 0, m: Math.random() < .6 ? r(MOODS.length) : 0}); }
function avHTML(code, cls){
  const a = avParse(code), col = COLORS[a.c], f = faceOf(a.b, a.o), fx = FX[a.e];
  const back = a.e && fx.back ? `<svg viewBox="0 0 100 100" aria-hidden="true">${fx.svg(f)}</svg>` : "";
  const G = geo(a.b, a.o), acc = a.x && (!ACC[a.x].only || ACC[a.x].only === a.b) ? ACC[a.x] : null;
  const md = a.m ? MOODS[a.m].svg(G) : "";
  const front = (acc && acc.svg ? acc.svg(f, G) : "") + (a.e && !fx.back ? fx.svg(f) : "");
  return `<span class="av ${cls || ""}" style="--c1:${col[1]};--c2:${col[2]}">${back}<img src="fj/w/${a.b}-${a.o}.webp" alt="" draggable="false">${md ? `<svg viewBox="0 0 100 100" aria-hidden="true">${md}</svg>` : ""}${acc && acc.img ? beardImg(acc.img, G) : ""}${front ? `<svg viewBox="0 0 100 100" aria-hidden="true">${front}</svg>` : ""}</span>`;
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
const PICK_S = 20, SCORE_S = 90, INTRO = 2200, GRACE = 1300;      // النتائج والكشف بزر «المتابعة» (٩٠ ثانية احتياط لو المضيف غاب)
// مراحل الكشف (مثل «كلك»): 1 الأجوبة، 2 مين اختار كل جواب، 3 مين كتبه، 4 الجواب الصح
const REVEAL_AT = [0], REVEAL_END = 90000;      // الكشف كله مرة وحدة مثل «كلك»
function freshGame(code, keep){
  return {v:1, st:{}, code, ph:"lobby", r:0, R:10, wt:20, vt:20, cats:CATS.map(c => c.id), used: keep ? keep.used : [],
    pl: keep ? Object.fromEntries(Object.entries(keep.pl).map(([k, p]) => [k, {...p, s:0, d:0}])) : {}, kick: keep ? keep.kick : [],
    ni: keep ? keep.ni : 0, key:"", now:0, end:0,
    // «لعبة جديدة»: نفس الغرفة ونفس المضيف ونفس الإعدادات والفئات
    ...(keep ? {mode: keep.mode, adm: keep.adm, seq: keep.seq || 0, R: keep.R, wt: keep.wt, vt: keep.vt, cats: keep.cats} : {})};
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
  g.now = now; g.seq = (g.seq || 0) + 1; return g;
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
  // في الكلاسيكي التاج دايماً لجوال المضيف (اللي فتح الغرفة)، حتى لو أحد دخل قبل ما يخلّص شخصيته
  if(g.mode === "phone" && S.me && g.adm !== S.me.pid && g.pl[S.me.pid] && pdoc(S.me.pid)){ g.adm = S.me.pid; S.lastCmd = pdoc(S.me.pid).m || ""; ch = true; }
  if(g.mode === "phone" && !(g.pl[S.me.pid] && pdoc(S.me.pid))){ if(g.adm){ g.adm = ""; ch = true; } }
  else if(!g.adm || !g.pl[g.adm] || !pdoc(g.adm)){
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
  g.q = {t:Q[qid].q, img:Q[qid].img, h:kindHint(qid), e:Q[qid].exp};
  S.sec = {qid};
  S.sub = []; g.bad = {};
  setPhase(g, "write", g.wt * 1000 + INTRO);      // صفحة «الجولة N» لحالها أول، وبعدها السؤال بوقته كامل
  push();
}
// الأجوبة المزيّفة: اللي انرسلت بزر «أجب» (sent)، ومعها لين نهاية الوقت اللي انكتب وما انرسل (مسودة d تنحفظ وهو يكتب)
function fakesNow(){
  const g = S.g, q = Q[S.sec.qid], out = {}, sent = {}, bad = {};
  for(const id of active(g)){
    const p = pdoc(id); if(!p) continue;
    const f = p.fk === g.key && p.f && String(p.f).trim(), d = p.dk === g.key && p.d && String(p.d).trim();
    const t = (f || d || "").slice(0, 60); if(!t) continue;
    if(isRight(t, q)){ if(f) bad[id] = t; continue; }
    out[id] = t; if(f) sent[id] = t;
  }
  return {out, sent, bad};
}
// أجوبة فنجان المزيّفة: جوابين لو اللاعبين ٤ أو أقل، وجواب واحد لو أكثر (وما تتكرر مع جواب لاعب)
function decoys(q, taken){
  const n = active(S.g).length <= 4 ? 2 : 1;
  return shuffle(q.dec || []).filter(t => { const k = norm(t); if(!k || taken.has(k) || isRight(t, q)) return false; taken.add(k); return true; }).slice(0, n);
}
function startVote(){
  const g = S.g, q = Q[S.sec.qid], {out} = fakesNow();
  const groups = new Map();
  for(const [id, t] of Object.entries(out)){ const k = norm(t); if(!groups.has(k)) groups.set(k, {t, by:[]}); groups.get(k).by.push(id); }
  const taken = new Set([...groups.keys(), norm(q.a)]);
  const fj = decoys(q, taken).map(t => ({t, by:[], dc:1}));
  const items = shuffle([...groups.values(), ...fj, {t:q.a, by:[], tr:1}]);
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
    if(it.dc){ it.vs.forEach(id => st(id).t++); continue; }      // انخدع بجواب فنجان: بدون نقاط لأحد
    const vic = it.vs.filter(v => !it.by.includes(v));
    it.vs.forEach(v => { if(it.by.includes(v)) st(v).o++; else st(v).t++; });
    it.by.forEach(a => { const s0 = st(a); s0.f += vic.length; if(vic.length && (!s0.best || vic.length > s0.best.n)) s0.best = {t:it.t, n:vic.length}; });
    const others = active(g).filter(id => !it.by.includes(id));
    if(vic.length >= 2 && vic.length === others.length) leg = it.by;
  }
  g.rv = {items: items.map(x => ({t:x.t, by:x.by, vs:x.vs, tr:x.tr ? 1 : 0, dc:x.dc ? 1 : 0})), at: active(g), leg};      // نفس ترتيب التصويت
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
    const {sent, bad} = fakesNow(), sub = Object.keys(sent).sort();
    if(sub.join() !== (S.sub || []).join()){ S.sub = sub; render(); }
    if(JSON.stringify(bad) !== JSON.stringify(g.bad || {})){ g.bad = bad; push(); }
    // بعد نهاية الوقت ننتظر شوي (GRACE) عشان آخر حروف كتبها اللاعب في آخر ثانية توصل
    if(left <= -GRACE || doneAll(ids, id => sent[id])) return startVote();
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
// الترتيب برقم تسلسلي من المضيف (مو بساعته): لو ساعة جهاز المضيف رجعت لورا ما تعلق الجوالات
function older(a, b){ return a.seq && b.seq ? a.seq < b.seq : !!(a.now && b.now && a.now < b.now); }
function applyRoom(g2, stale, polled){
  if(S.engine) return;
  if(g2 && S.g && older(g2, S.g)) return;      // حالة أقدم من اللي عندنا (من الكاش)
  if(!g2 && polled) return;                                           // السؤال المباشر ما نعتمد عليه في قفل الغرفة، المستمع يكفي
  if(!stale) S.lastSnap = Date.now();
  if(g2 && S.g && g2.now === S.g.now && g2.seq === S.g.seq && g2.key === S.g.key) return;   // نفس الحالة، ما في داعي نرسم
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
  DB.getRoom(S.code).then(g2 => { if(g2 && (!S.g || older(S.g, g2))){ const lag = S.g && S.g.now ? g2.now - S.g.now : 0; applyRoom(g2, false, true); if(lag > 3000) S.staleSub = (S.staleSub || 0) + 1; } })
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
  // الشاشة لسه على مرحلة قديمة بعد ٣ ثواني؟ نرسم من جديد غصب
  if(S.g.key !== S.shownKey){ if(!S.lagSince) S.lagSince = Date.now(); else if(Date.now() - S.lagSince > 3000){ S.lagSince = 0; S.holding = false; lastHTML = ""; draw(); } }
  else S.lagSince = 0;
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
/* المسودة: اللي يكتبه اللاعب ينحفظ وهو يكتب (حقل d)، فلو خلص الوقت قبل ما يضغط «أجب» ينحسب جوابه.
   آخر ٤ ثواني ينرسل مع كل حرف بدون انتظار، وقبلها كل ٤٠٠ms عشان ما نكثر الكتابات. */
let draftT = null;
function draftSoon(){
  const g = S.g; if(!g || g.ph !== "write" || S.sentKey === g.key) return;
  clearTimeout(draftT);
  if(leftMs() < 4000) return draftFlush();
  draftT = setTimeout(draftFlush, 400);
}
function draftFlush(){
  clearTimeout(draftT); draftT = null;
  const g = S.g; if(!g || g.ph !== "write" || !S.code || !(g.pl || {})[S.me.pid]) return;
  const t = String(S.draft || "").trim().slice(0, 60);
  if(S.sentKey === g.key || t === (S.draftSent || "")) return;
  S.draftSent = t;
  DB.setPlayer(S.code, S.me.pid, {d: t, dk: g.key}).catch(() => { if(S.draftSent === t) S.draftSent = ""; });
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
  if(S.g.ph === "write"){ const ii = inIntro(); if(ii !== S.wasIntro){ S.wasIntro = ii; render(); return; } if(S.role === "play" && leftMs() < 1500 && S.draft) draftFlush(); }
  const l = leftMs(), t = totalMs(), s = Math.ceil(l / 1000);
  const timed = ["pick","write","vote"].includes(S.g.ph);
  // نكتب بس اللي تغيّر: كل كتابة في الصفحة تكلّف الجوال إعادة حساب ورسم
  const txt = timeTxt();
  document.querySelectorAll(".tktime").forEach(el => { if(el.textContent !== txt) el.textContent = txt; });
  const hurry = timed && s <= 5 && l > 0;      // الإنذار آخر ٥ ثواني بس (قبلها كان يشتت)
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
  {id:"oman", n:"عُمان والأمثال", ic:"🇴🇲", c:"#c0202d", cats:["tom","tomsec","tprov"]},
  {id:"odd", n:"غرائب وعجائب", ic:"🤯", c:"#b07a12", cats:["twrd","trec","tlaws","tinv","tcust"]},
  {id:"mix", n:"منوعات", ic:"❓", c:"#e0528a", cats:["tgk","tword"]},
  {id:"geo", n:"دول وجغرافيا", ic:"🗺️", c:"#e8792b", cats:["tflagimg","tgeo","tcity"]},
  {id:"hist", n:"تاريخ وإسلاميات", ic:"📜", c:"#178a48", cats:["tisl","thist"]},
  {id:"sci", n:"علوم وطبيعة", ic:"🔬", c:"#7b2c8f", cats:["tani","tzoo","tbody","tspace"]},
  {id:"fun", n:"رياضة وترفيه", ic:"⚽", c:"#2d5bb8", cats:["tfoot","tfootx","tnick","tsp","tfood","tdish"]}
];
CATS.forEach(c => { if(!SECS.some(s => s.cats.includes(c.id))) SECS[1].cats.push(c.id); });
const secOf = id => SECS.find(s => s.cats.includes(id)) || SECS[1];
const COVERS = Object.fromEntries("tgeo tflagimg tisl tani tgk tsp twrd thist tfood tbody tfoot tword tspace tom tprov tomsec trec tlaws tinv tcust tzoo tdish tcity tfootx tnick".split(" ").map(k => [k, 1]));   // أغلفة مرسومة (بالتعاون مع ChatGPT) في fj/cv/<id>.webp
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
      <div class="tvoters">${truth.vs.map((id, j) => voterAv(id, j, false)).join("")}</div>${truth.vs.length ? `<span class="tpts">${plus(2)}</span>` : ""}${g.q.e ? `<p class="texp">💡 ${esc(g.q.e)}</p>` : ""}</div>`;
  const list = `<div class="fakes ${tv ? "big" : ""}">${fakes.map((it, k) => {
      const self = it.vs.filter(v => it.by.includes(v)), gain = it.dc ? 0 : it.vs.length - self.length;
      return `<div class="fk ${it.dc ? "fjdc" : ""}" style="--k:${k}"><span class="ftag">${it.dc ? "☕ خدعة فنجان" : it.by.map(nm).join(" و ")}</span><div class="ft">${esc(it.t)}</div>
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
  const dc = rv.items.filter(x => x.dc).flatMap(x => x.vs);
  const top = rv.items.filter(x => !x.tr && !x.dc).map(x => ({x, n:x.vs.filter(v => !x.by.includes(v)).length})).sort((a, b) => b.n - a.n)[0];
  let t, img = "fn/laugh";
  if(rv.leg) { t = `${rv.leg.map(nm).join(" و ")} خدع الكل! 👑 ما شاء الله عليه`; img = "fa/win"; }
  else if(selfs.length) t = `${nm(selfs[0])} صوّت لجوابه هو 🤦‍♂️😂`;
  else if(voters && !truth.vs.length) { t = "ولا واحد عرف الصح! 😂"; img = "fn/burnt"; }
  else if(voters && truth.vs.length === voters) { t = "ما انخدع أحد… الأجوبة مكشوفة يا جماعة 😏"; img = "fa/thinking"; }
  else if(top && top.n >= 3) t = `${arNum(top.n)} صدّقوا ${top.x.by.map(nm).join(" و ")}! 🎭`;
  else if(dc.length >= 2) { t = `فنجان خدع ${arNum(dc.length)} منكم ☕😏`; img = "fn/laugh"; }
  else if(dc.length === 1) t = `${nm(dc[0])} انخدع بخدعة فنجان ☕😏`;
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
    ${(OUTFIT_GROUPS[e.b] || [["", B.o.map((_, i) => i)]]).map(([gn, ids]) => `${gn ? `<h4>${gn}</h4>` : ""}<div class="pickgrid">${ids.filter(i => B.o[i]).map(i => `<button data-a="eo" data-v="${i}" class="${e.o === i ? "on" : ""}" title="${esc(B.o[i])}">${avHTML(avCode({...e, o:i, x:0, e:0}))}<span>${esc(B.o[i])}</span></button>`).join("")}</div>`).join("")}
    <h3>التعبير</h3>
    <div class="pickgrid">${MOODS.map((x, i) => `<button data-a="em" data-v="${i}" class="${(e.m || 0) === i ? "on" : ""}">${avHTML(avCode({...e, m:i, x:0}))}<span>${esc(x.n)}</span></button>`).join("")}</div>
    <h3>الإكسسوارات</h3>
    <div class="pickgrid"><button data-a="ex" data-v="0" class="${e.x === 0 ? "on" : ""}">${avHTML(avCode({...e, x:0}))}<span>بدون</span></button></div>
    ${GROUPS.map(([gn, ids]) => [gn, ids.filter(i => !ACC[i].only || ACC[i].only === e.b)]).filter(([, ids]) => ids.length).map(([gn, ids]) => `<h4>${gn}</h4><div class="pickgrid">${ids.map(i => `<button data-a="ex" data-v="${i}" class="${e.x === i ? "on" : ""}">${avHTML(avCode({...e, x:i}))}<span>${esc(ACC[i].n)}</span></button>`).join("")}</div>`).join("")}
    <h3>التأثيرات ✨</h3>
    <div class="pickgrid">${FX.map((x, i) => `<button data-a="ee" data-v="${i}" class="${(e.e || 0) === i ? "on" : ""}">${avHTML(avCode({...e, e:i}))}<span>${esc(x.n)}</span></button>`).join("")}</div>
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
  if(sent && !badNow) return `<div class="phone withdock">${phTop()}${q}${whoRow()}
    <div class="dock"><div class="sentbox">📨 انرسل جوابك: <b>${esc(sent)}</b></div><div class="waitbar">بانتظار باقي اللاعبين</div></div></div>`;
  return `<div class="phone withdock">${roundBanner()}${phTop()}${q}${whoRow()}
    ${badNow ? `<p class="err bad">😄 جوابك طلع هو الصح! اكتب جواب مزيّف ثاني يخدعهم</p>` : S.err ? `<p class="err">${esc(S.err)}</p>` : ""}
    <div class="dock"><input id="fk" class="fakein" maxlength="60" placeholder="اكتب إجابة تخدع بها باقي اللاعبين" value="${esc(S.draft)}" autocomplete="off" enterkeyhint="send">
    <small class="autonote">✍️ اكتب لين آخر ثانية، اللي تكتبه ينحسب حتى لو ما ضغطت «أجب»</small>
    <button class="gbtn wide dark" data-a="sendf">أجب</button></div></div>`;
}
function phVote(){
  const g = S.g, p = myP();
  const q = `<div class="pq slim" style="--cc:${catCol(g.cat)}">${catTag(g.cat)}${picHTML(g.q.img)}<div class="qt">${esc(g.q.t)}</div></div>`;
  const vi = S.votedKey === g.key ? S.votedIdx : p && p.vk === g.key ? p.v : null;
  if(vi != null && g.opts && g.opts[vi] != null) return `<div class="phone withdock">${phTop()}${q}${whoRow()}<div class="dock"><div class="sentbox">🗳️ اخترت: <b>${esc(g.opts[vi])}</b></div><div class="waitbar">بانتظار باقي اللاعبين</div></div></div>`;
  return `<div class="phone withdock">${phTop()}${q}${whoRow()}${S.err ? `<p class="err">${esc(S.err)}</p>` : ""}
    <div class="dock"><span class="docktag">اختر إجابة</span><div class="votebtns grid2">${(g.opts || []).map((t, i) => `<button data-a="vote" data-v="${i}">${esc(t)}</button>`).join("")}</div></div></div>`;
}
function myResult(){
  const g = S.g, id = S.me.pid, items = g.rv.items;
  const picked = items.find(x => x.vs.includes(id)), mine = items.find(x => x.by.includes(id));
  let h = "";
  if(picked && picked.tr) h += `<div class="res good">✅ صح! <b>${plus(2)}</b></div>`;
  else if(picked && picked.dc) h += `<div class="res bad">☕ انخدعت بخدعة فنجان!</div>`;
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
/* الرسم مرة وحدة في كل إطار: لو جات أكثر من حالة أو ضغطة بنفس اللحظة نرسم مرة وحدة بس،
   بدل ما الجوال يعيد بناء الصفحة كلها كذا مرة ورا بعض (هذا كان سبب ثقل جوال المضيف) */
// (ومعه مؤقّت احتياطي: بعض المتصفحات، مثل شاشات التلفاز، تأخّر الإطارات أحياناً)
let rq = 0, rqT = 0, swapId = 0;
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
function render(){ if(!rq){ rq = requestAnimationFrame(draw); rqT = setTimeout(draw, 60); } }
function draw(){ cancelAnimationFrame(rq); clearTimeout(rqT); rq = 0; const t = performance.now(); try{ draw0(); }catch(e){ reportErr(e); } if(window.__tkPerf) window.__tkPerf.push([Math.round(performance.now() - t), S.g ? S.g.ph : ""]); }
function draw0(){
  const g = S.g;
  // مرحلة جديدة؟ نخلي الشاشة القديمة لين لحظة البداية المشتركة، عشان الكل يشوفها بنفس الوقت
  if(g && g.t0 && S.role !== "home" && !S.edit && S.shownKey && g.key !== S.shownKey){
    const w = Math.min(g.t0 - syncNow(), lead(g) + 400);
    if(!S.holding) S.holdAt = Date.now();
    // احتياط: الانتظار ما يطول أكثر من ثانيتين مهما صار في الساعة
    if(w > 30 && Date.now() - S.holdAt < 2000){ S.holding = true; clearTimeout(S.holdT); S.holdT = setTimeout(render, Math.min(w, 2000)); return; }
  }
  S.holding = false;
  if(g && g.ph === "write" && S.draftKey !== g.key){ S.draft = ""; S.draftKey = g.key; S.draftSent = ""; }
  if(g && S.admBusy && !S.admBusy.startsWith(g.key + "|")) S.admBusy = "";
  let html = S.role === "host" ? vHost() : S.role === "play" ? vPlay() : vHome();
  const k = S.role + "-" + (g ? g.key : "") + (S.edit ? "-e" : "") + (g && g.ph === "write" && inIntro() ? "-i" : "");
  html = html.replace(/^\s*<div /, `<div data-k="${k}" `);
  const bc = "r-" + S.role + (g ? " ph-" + g.ph : "") + (S.hurry && g && ["pick","write","vote"].includes(g.ph) ? " hurry" : "");
  if(document.body.className !== bc) document.body.className = bc;
  S.shownKey = g ? g.key : null;
  if(html === lastHTML){ tickTimers(); return; }
  const sc = window.scrollY, same = app.firstElementChild && app.firstElementChild.getAttribute("data-k") === k;
  const id = ++swapId;
  let done = false;
  const swap = () => {
    if(done || id !== swapId) return;    // انتنفذ، أو جات شاشة أحدث قبل ما يتنفذ هذا
    done = true;
    const t = document.createElement("template"); t.innerHTML = html;
    try{ morph(app, t.content); }catch(e){ reportErr(e); app.innerHTML = html; }
    lastHTML = html;
    if(S.role === "play" && same) window.scrollTo(0, sc);
    else if(!same) window.scrollTo(0, 0);
    tickTimers();
  };
  // انتقال ناعم: الشاشة الجديدة تطلع بتلاشي (opacity بس). شلنا View Transitions لأنها تعلق في سفاري الآيفون مع الكيبورد
  swap();
  if(!same && !RM && app.firstElementChild) app.firstElementChild.classList.add("tkin");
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
  if(a === "eb"){ S.edit.b = v; S.edit.o = Math.min(S.edit.o, BASES[v].o.length - 1); S.edit.n = (document.getElementById("nm") || {}).value ?? S.edit.n; return render(); }
  if(["eo","ex","ec","ee","em"].includes(a)){ S.edit[a[1]] = +v; S.edit.n = (document.getElementById("nm") || {}).value ?? S.edit.n; return render(); }
  if(a === "erand"){ S.edit = {n: (document.getElementById("nm") || {}).value ?? S.edit.n, ...avParse(avRandom())}; return render(); }
  if(a === "esave"){ S.edit.n = (document.getElementById("nm") || {}).value || ""; return playSave(); }
  if(a === "pc") return playSend("c", v);
  if(a === "sendf"){ const t = ((document.getElementById("fk") || {}).value || "").trim(); if(!t) return; S.draft = t; clearTimeout(draftT); return playSend("f", t); }
  if(a === "vote") return playSend("v", +v);
});
app.addEventListener("input", e => { if(e.target.id === "cq"){ S.cq = e.target.value; return render(); } if(e.target.id === "fk"){ S.draft = e.target.value; draftSoon(); } if(e.target.id === "nm" && S.edit) S.edit.n = e.target.value; if(e.target.id === "jc") S.joinCode = e.target.value.toUpperCase(); });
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
window.TK = {S, Q, avHTML, FACES, ACC, FX, MOODS, COLORS};
})();
