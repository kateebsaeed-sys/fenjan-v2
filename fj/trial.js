/* Fenjan V2: the guest trial game (9 Dec 2026).
   Six fixed categories with six questions each (2 easy, 2 medium, 2 hard), the same for everyone, playable
   without signing in, as many times as people like. They are in no question pack, so the free game after
   signing in never repeats them. The categories only show while a trial game is being set up or played.
   Loaded after pay.js (which plays any category without a server pack locally). */
{
const TRY = [
 {id:"try-oman", name:"عُمان", icon:"🇴🇲", cover:"covers/heritage.jpg", qs:[
  [1,"في أي محافظة تقع مدينة صور؟","محافظة جنوب الشرقية",""],
  [1,"ما اسم الجزيرة العُمانية الكبيرة في بحر العرب المشهورة بالسلاحف؟","جزيرة مصيرة",""],
  [2,"في أي محافظة تقع ولاية خصب؟","محافظة مسندم",""],
  [2,"وش اسم موسم الأمطار والضباب في ظفار؟","الخريف",""],
  [3,"في أي سنة افتُتح جامع السلطان قابوس الأكبر في مسقط؟","2001","",{type:"closest",num:2001}],
  [3,"ما اسم القلعة العُمانية المسجّلة في قائمة اليونسكو للتراث العالمي سنة 1987؟","قلعة بهلاء",""]
 ]},
 {id:"try-isl", name:"إسلاميات", icon:"🕌", cover:"covers/isl-seerah.jpg", qs:[
  [1,"ما أطول سورة في القرآن الكريم؟","سورة البقرة",""],
  [1,"ما اسم النبي اللي التقمه الحوت؟","يونس عليه السلام",""],
  [2,"من هو الصحابي الملقّب بسيف الله المسلول؟","خالد بن الوليد",""],
  [2,"ما السورة الوحيدة اللي ما تبدأ بالبسملة؟","سورة التوبة",""],
  [3,"كم سنة لبث نوح عليه السلام في قومه حسب القرآن؟","950 سنة (ألف سنة إلا خمسين عاماً)","",{type:"closest",num:950}],
  [3,"من الصحابي اللي اهتز لموته عرش الرحمن؟","سعد بن معاذ",""]
 ]},
 {id:"try-foot", name:"كرة القدم", icon:"⚽", cover:"fj/g/football.webp", qs:[
  [1,"أي منتخب فاز بكأس العالم 2022 في قطر؟","الأرجنتين",""],
  [1,"في أي نادي لعب ليونيل ميسي أغلب مسيرته؟","برشلونة",""],
  [2,"كم مرة فاز منتخب البرازيل بكأس العالم؟","5 مرات","",{type:"closest",num:5}],
  [2,"أي منتخب فاز بكأس الخليج 25 في البصرة سنة 2023؟","العراق (فاز على عُمان في النهائي)",""],
  [3,"في أي سنة فاز منتخب عُمان بكأس الخليج لأول مرة؟","2009 (خليجي 19 في مسقط)","",{type:"closest",num:2009}],
  [3,"من هو الهدّاف التاريخي لدوري أبطال أوروبا؟","كريستيانو رونالدو",""]
 ]},
 {id:"try-mind", name:"ألغاز", icon:"🧩", cover:"fj/g/mind.webp", qs:[
  [1,"شي كل ما أخذت منه يكبر. وش هو؟","الحفرة",""],
  [1,"شي له رقبة وما له راس. وش هو؟","القارورة",""],
  [2,"أكمل: 2، 4، 8، 16، ؟","32 (كل رقم ضعف اللي قبله)","",{type:"closest",num:32}],
  [2,"يمشي بلا رجول ويبكي بلا عيون. وش هو؟","السحاب",""],
  [3,"كم مرة يتطابق عقربا الساعات والدقائق في 12 ساعة؟","11 مرة","",{type:"closest",num:11}],
  [3,"أبو أحمد عنده 4 أولاد، وكل ولد عنده أخت وحدة. كم عدد عياله كلهم؟","5 (4 أولاد وبنت وحدة)","",{type:"closest",num:5}]
 ]},
 {id:"try-geo", name:"دول العالم", icon:"🌍", cover:"covers/geo.jpg", qs:[
  [1,"ما أكبر دولة في العالم مساحةً؟","روسيا",""],
  [1,"في أي قارة تقع مصر؟","أفريقيا",""],
  [2,"ما عاصمة تركيا؟","أنقرة (مب إسطنبول)",""],
  [2,"ما أصغر دولة في العالم مساحةً؟","الفاتيكان",""],
  [3,"أي دولة فيها أكثر عدد من البحيرات في العالم؟","كندا",""],
  [3,"كم دولة في قارة أفريقيا؟","54 دولة","",{type:"closest",num:54}]
 ]},
 {id:"try-gk", name:"معلومات عامة", icon:"💡", cover:"covers/gk.jpg", qs:[
  [1,"كم يوم في السنة الكبيسة؟","366 يوم","",{type:"closest",num:366}],
  [1,"ما أكبر كوكب في المجموعة الشمسية؟","المشتري",""],
  [2,"وش الغاز اللي تمتصه النباتات من الجو؟","ثاني أكسيد الكربون",""],
  [2,"كم عظمة في جسم الإنسان البالغ؟","206 عظمة","",{type:"closest",num:206}],
  [3,"ما المعدن الوحيد اللي يكون سائل في درجة حرارة الغرفة؟","الزئبق",""],
  [3,"كم دقيقة تقريباً يحتاج ضوء الشمس عشان يوصل الأرض؟","8 دقايق تقريباً","",{type:"closest",num:8}]
 ]}
];
const IDS = TRY.map(c => c.id);
const isTry = id => IDS.includes(id);

TRY.forEach(c => {
  BUILTIN.push({id:c.id, name:c.name, icon:c.icon, qs:c.qs});
  BUILTIN_IDS.add(c.id);
  COVERS[c.id] = c.cover;
  c.qs.forEach((q, i) => fjAddQ(c.id + "-" + i, q));
});

/* the trial categories show only while a trial game is set up or played */
const on = () => (ui.pickCats || []).some(isTry) || !!(typeof game !== "undefined" && game && (game.cats || []).some(isTry));
const _all = allCats;
const CV = Object.fromEntries(TRY.map(c => [c.id, c.cover]));
allCats = function(){
  const l = _all.apply(this, arguments);
  if(!on()) return l.filter(c => !isTry(c.id));
  l.forEach(c => { if(CV[c.id] && !c.cover) c.cover = CV[c.id]; });   // a full picture, not a 3D icon
  return l;
};
const gg = (window.FJ_GROUPS || []).find(g => g.k === "group");
if(gg){ const f = gg.f; gg.f = c => !isTry(c.id) && f(c); }

function start(){
  ui.pickCats = IDS.slice(); ui.fjPacks = {}; ui.view = "home"; ui.fjs = "teams"; ui.fjTrial = true;
  render(); window.scrollTo({top:0, behavior:"smooth"});
}
window.FJTRY = {start, ids: IDS, isTry, on, active: () => ui.pickCats.length === 6 && ui.pickCats.every(isTry)};

window.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest('[data-fj="try"]'); if(!b) return;
  e.preventDefault(); e.stopPropagation(); start();
}, true);

/* teams screen: say it is the free trial game */
const _vh = vHome;
vHome = function(){
  let h = _vh.apply(this, arguments);
  if(ui.fjs === "teams" && FJTRY.active())
    h = h.replace('<div class="fjpanel">', `<div class="trybanner"><span class="tryg">🎁</span><span><b>لعبة تجربة مجانية</b><small>بدون تسجيل: ٦ فئات و٣٦ سؤال جاهزة، سمّوا الفرق وابدأوا</small></span></div><div class="fjpanel">`);
  return h;
};

/* after a trial game ends: invite to sign in for a full free game */
let asked = false;
const _render = render;
render = function(){
  const r = _render.apply(this, arguments);
  if(ui.view === "end" && game && (game.cats || []).some(isTry) && !asked && window.FJPAY && !FJPAY.signedIn()){
    asked = true; setTimeout(() => { if(ui.view === "end") FJPAY.open("trialdone"); }, 2200);
  }
  if(ui.view !== "end") asked = false;
  return r;
};

const css = document.createElement("style");
css.textContent = `
.trybanner{display:flex;align-items:center;gap:12px;max-width:640px;margin:0 auto 14px;padding:10px 16px;border-radius:18px;direction:rtl;
  background:linear-gradient(100deg,#1f8f4e,#13633a);color:#fff;border:2px solid #b9f0cf;box-shadow:0 4px 0 #0b3d22,0 10px 24px rgba(0,0,0,.3);position:relative;overflow:hidden}
.trybanner::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);transform:translateX(120%);animation:trysh 3.2s ease-in-out infinite}
.trybanner b{display:block;font-size:18px}.trybanner small{opacity:.92}
.tryg{font-size:32px;animation:trybob 1.6s ease-in-out infinite}
@keyframes trysh{60%,100%{transform:translateX(-120%)}}
@keyframes trybob{50%{transform:translateY(-4px) rotate(-6deg)}}
@media (prefers-reduced-motion:reduce){.trybanner::after,.tryg{animation:none}}
html.fj-calm .trybanner::after,html.fj-calm .tryg{animation:none}`;
document.head.appendChild(css);
}
