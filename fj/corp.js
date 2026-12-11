/* Fenjan V2, 11 Dec 2026: a big "schools, companies and events" card on the home page.
   It opens a page about Fenjan for organisations, with one WhatsApp button that sends a ready message.
   Loaded after home2.js. Uses the WhatsApp number from pay.js (FJPAY is not needed). */
{
const WA = "96876915234";
const KINDS = [
  {k:"school", i:"🏫", t:"مدرسة", msg:"مدرسة"},
  {k:"company", i:"🏢", t:"شركة أو جهة حكومية", msg:"شركة / جهة"},
  {k:"event", i:"🎉", t:"فعالية أو مناسبة", msg:"فعالية / مناسبة"}
];
let pick = "school";

function card(){
  return `<button type="button" class="cx-card" data-fj="corp" aria-label="فنجان للمدارس والشركات والفعاليات">
    <span class="cx-shine" aria-hidden="true"></span>
    <span class="cx-ic" aria-hidden="true"><i>🏫</i><i>🏢</i><i>🎉</i></span>
    <span class="cx-tx"><small>مدرسة؟ شركة؟ فعالية؟</small><b>فنجان لجهتكم</b><em>مسابقات بين الفصول والأقسام • أسئلة خاصة فيكم • أسعار جملة</em></span>
    <span class="cx-go" aria-hidden="true">اعرف أكثر ◀</span>
  </button>`;
}

function page(){
  const K = KINDS.find(x => x.k === pick);
  const text = `السلام عليكم، أنا من ${K.msg} وأبغى أعرف عن باقات فنجان للجهات.\nالاسم:\nعدد المشاركين تقريباً:\nالموعد:`;
  return `<div class="cx-bg" data-cx="close"></div><div class="cx-sheet" role="dialog" aria-modal="true" aria-labelledby="cxh">
    <button class="cx-x" data-cx="close" aria-label="إغلاق">✕</button>
    <div class="cx-top"><span class="cx-ic big" aria-hidden="true"><i>🏫</i><i>🏢</i><i>🎉</i></span>
      <h2 id="cxh">فنجان لجهتكم</h2><p>لعبة مسابقات عُمانية جاهزة على الشاشة الكبيرة: فرق، نقاط، ضحك، وتعلّم.</p></div>
    <div class="cx-tabs" role="tablist">${KINDS.map(x => `<button role="tab" aria-selected="${x.k === pick}" data-cx="kind" data-k="${x.k}"><span>${x.i}</span>${x.t}</button>`).join("")}</div>
    <ul class="cx-list">${(pick === "school" ? [
        ["🏆", "مسابقات بين الفصول", "بطولة من ٣ إلى ٨ فرق، خروج المغلوب، والفائز ياخذ الكأس على الشاشة."],
        ["📚", "أسئلة من المنهج", "نجهّز لكم فئات خاصة بأسئلتكم (برايفت) تفتحونها بكود."],
        ["🎟️", "رصيد للمدرسة كلها", "أكواد بعدد المعلمين أو الفصول، بسعر الجملة."]
      ] : pick === "company" ? [
        ["🤝", "بناء الفريق", "الأقسام تتنافس في جو حماسي، والكل يشارك."],
        ["🏢", "أسئلة عن شركتكم", "فئة خاصة عن تاريخكم ومنتجاتكم وموظفيكم."],
        ["🎟️", "أكواد للموظفين", "هدية للموظفين يلعبونها مع أهلهم، بسعر الجملة."]
      ] : [
        ["🎤", "فقرة جاهزة للمسرح", "شاشة كبيرة، مقدّم، وفرق من الجمهور."],
        ["💍", "أعراس وجمعات", "أسئلة خاصة عن العرسان أو العائلة (برايفت)."],
        ["🇴🇲", "مناسبات وطنية", "فئات عُمانية جاهزة: تاريخ، ولايات، تراث."]
      ]).map(([i, t, d]) => `<li><span>${i}</span><div><b>${t}</b><small>${d}</small></div></li>`).join("")}</ul>
    <a class="cx-wa" href="https://wa.me/${WA}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>
      <span><b>كلمونا على واتساب</b><small>نرد عليكم بعرض يناسب عددكم وموعدكم</small></span></a>
    <p class="cx-note">الأسعار حسب عدد المشاركين والأكواد. نقدر نجهّز كل شي قبل الموعد.</p>
  </div>`;
}

let box = null;
function open(){
  if(!box){ box = document.createElement("div"); box.id = "cxbox"; document.body.appendChild(box); }
  box.innerHTML = page(); box.classList.add("on"); document.documentElement.classList.add("cx-lock");
  const f = box.querySelector(".cx-tabs [aria-selected=true]"); f && f.focus({preventScroll: true});
}
function close(){ if(box){ box.classList.remove("on"); box.innerHTML = ""; } document.documentElement.classList.remove("cx-lock"); }

window.addEventListener("click", e => {
  const t = e.target.closest && e.target.closest('[data-fj="corp"],[data-cx]'); if(!t) return;
  e.preventDefault(); e.stopPropagation();
  if(t.dataset.fj === "corp") return open();
  const a = t.dataset.cx;
  if(a === "close") return close();
  if(a === "kind"){ pick = t.dataset.k; open(); }
}, true);
window.addEventListener("keydown", e => { if(e.key === "Escape" && box && box.classList.contains("on")) close(); });

/* the card goes on the home page, under the game cards */
const _v = vHome;
vHome = function(){
  const h = _v.apply(this, arguments);
  if((ui.fjs || "menu") !== "menu") return h;
  const b = h.indexOf('<div class="pdock">');
  return b < 0 ? h + card() : h.slice(0, b) + card() + h.slice(b);
};
window.FJCORP = {open, close};
if(ui.view === "home" && (ui.fjs || "menu") === "menu") render();   // the home page was drawn before this file loaded

const css = document.createElement("style");
css.textContent = `
.cx-card{position:relative;display:flex;align-items:center;gap:14px;width:min(640px,calc(100% - 24px));margin:22px auto 6px;padding:18px 18px 18px 16px;direction:rtl;text-align:right;cursor:pointer;
  border-radius:26px;border:3px solid #ffd877;color:#fff;font:inherit;overflow:hidden;
  background:radial-gradient(120% 140% at 100% 0%,#1d6f8f 0%,#123a5c 45%,#2a0f3d 100%);
  box-shadow:0 6px 0 #0c2238,0 18px 40px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.25);transition:transform .2s ease,box-shadow .2s ease}
.cx-card:hover{transform:translateY(-3px) scale(1.01);box-shadow:0 9px 0 #0c2238,0 24px 50px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.25)}
.cx-card:active{transform:translateY(3px);box-shadow:0 2px 0 #0c2238,0 10px 24px rgba(0,0,0,.4)}
.cx-card:focus-visible{outline:4px solid #fff;outline-offset:3px}
.cx-shine{position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.28) 50%,transparent 65%);transform:translateX(130%);animation:cxsh 4s ease-in-out infinite;pointer-events:none}
@keyframes cxsh{55%,100%{transform:translateX(-130%)}}
.cx-ic{position:relative;display:block;flex:none;width:78px;height:78px}
.cx-ic i{position:absolute;font-style:normal;font-size:34px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.4));animation:cxbob 2.4s ease-in-out infinite}
.cx-ic i:nth-child(1){right:0;top:0}.cx-ic i:nth-child(2){left:0;top:16px;animation-delay:-.8s}.cx-ic i:nth-child(3){right:20px;bottom:-4px;animation-delay:-1.6s;font-size:30px}
@keyframes cxbob{50%{transform:translateY(-6px) rotate(-6deg)}}
.cx-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cx-tx small{color:#9ee7ff;font-weight:700;font-size:14px}
.cx-tx b{font-size:26px;line-height:1.2;color:#ffd877;text-shadow:0 2px 0 rgba(0,0,0,.35)}
.cx-tx em{font-style:normal;font-size:13.5px;opacity:.92;line-height:1.5}
.cx-go{flex:none;align-self:flex-end;background:linear-gradient(180deg,#ffe089,#e9a92a);color:#4a1508;border:2px solid #fff2c4;border-radius:999px;padding:7px 14px;font-weight:800;font-size:14px;white-space:nowrap;box-shadow:0 3px 0 #8a5a12}
@media (max-width:520px){.cx-card{flex-wrap:wrap;padding:16px}.cx-ic{width:64px;height:64px}.cx-ic i{font-size:28px}.cx-tx b{font-size:23px}.cx-go{width:100%;text-align:center;padding:9px}}
#cxbox{position:fixed;inset:0;z-index:260;display:none}
#cxbox.on{display:block}
html.cx-lock{overflow:hidden}
.cx-bg{position:absolute;inset:0;background:rgba(10,4,14,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
.cx-sheet{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 20px));max-height:calc(100% - 24px);overflow:auto;direction:rtl;
  background:radial-gradient(120% 90% at 100% 0%,#1d6f8f 0%,#123a5c 50%,#2a0f3d 100%);color:#fff;border:3px solid #ffd877;border-radius:26px;padding:22px 18px 18px;
  box-shadow:0 30px 80px rgba(0,0,0,.6);animation:cxin .35s cubic-bezier(.2,.9,.3,1.2)}
@keyframes cxin{from{opacity:0;transform:translate(-50%,-44%) scale(.94)}}
.cx-x{position:absolute;top:10px;left:10px;width:38px;height:38px;border-radius:50%;border:2px solid #ffd877;background:rgba(0,0,0,.3);color:#fff;font-size:17px;cursor:pointer}
.cx-top{text-align:center}.cx-top .cx-ic.big{margin:0 auto;width:96px;height:84px}
.cx-top h2{margin:6px 0 4px;font-size:30px;color:#ffd877}.cx-top p{margin:0 auto 14px;max-width:420px;opacity:.95;line-height:1.6}
.cx-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.cx-tabs button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border-radius:16px;border:2px solid rgba(255,216,119,.5);background:rgba(0,0,0,.25);color:#fff;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer}
.cx-tabs button span{font-size:26px}
.cx-tabs button[aria-selected=true]{background:linear-gradient(180deg,#ffe089,#e9a92a);color:#4a1508;border-color:#fff2c4}
.cx-list{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}
.cx-list li{display:flex;gap:12px;align-items:flex-start;background:rgba(255,255,255,.08);border:1px solid rgba(255,216,119,.3);border-radius:16px;padding:10px 12px}
.cx-list li>span{font-size:26px;line-height:1}.cx-list b{display:block;color:#ffd877;font-size:16px}.cx-list small{opacity:.92;line-height:1.55}
.cx-wa{display:flex;align-items:center;justify-content:center;gap:12px;padding:14px;border-radius:20px;background:linear-gradient(180deg,#3be27a,#18a84c);color:#fff;text-decoration:none;border:2px solid #c8ffd9;box-shadow:0 5px 0 #0c6a2e}
.cx-wa:active{transform:translateY(3px);box-shadow:0 2px 0 #0c6a2e}
.cx-wa span{display:flex;flex-direction:column}.cx-wa b{font-size:19px}.cx-wa small{opacity:.95}
.cx-note{text-align:center;font-size:12.5px;opacity:.8;margin:10px 0 0}
@media (prefers-reduced-motion:reduce){.cx-shine,.cx-ic i,.cx-sheet{animation:none}}
html.fj-calm .cx-shine,html.fj-calm .cx-ic i{animation:none}`;
document.head.appendChild(css);
}
