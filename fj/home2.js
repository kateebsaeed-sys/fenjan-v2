/* Fenjan V2 home, 9 Dec 2026: a smaller logo, a free-trial button, and every game in one 3D card deck.
   Phones: a swipeable cover-flow (the centred card faces you, the others turn away). Wide screens: a fanned hand of cards.
   On the first visit the cards are dealt from the deck with a spark burst. Loaded last (after pro.js and fx.js);
   it only swaps the hero and the old game cards of the pro home, everything else stays. */
{
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const calm = () => document.documentElement.classList.contains("fj-calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const signedIn = () => (window.FJPAY && FJPAY.signedIn()) || (() => { try{ return Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k)); }catch(e){ return false; } })();
let dealt = false;

function cards(){
  const n = allCats().filter(c => !c.priv).length;
  const me = window.FJPAY && FJPAY.me;
  const lfree = !me || me.lfree;
  return [
    /* order = right to left on screen (RTL): الخدعة on the right, then الحروف, الفئات, فنجان الأطفال on its left */
    {k:"trk", tag:"a", at:'href="trick.html"', img:"fj/logo-trick-s.webp", alt:"لعبة الخدعة", d:"كل واحد من جواله: اكتب جواب مزيّف واخدع الباقين", badge:"📱 من الجوال"},
    {k:"let", at:'data-act="lettersmenu"', img:"fj/logo-letters-s.webp", alt:"لعبة الحروف", d:"لوحة ٢٥ حرف: جاوب، خذ الخلية، وكمّل طريقك", badge: lfree ? "🎁 أول لعبة مجاناً" : "سرعة وذكاء"},
    {k:"cat", at:'data-fj="sections"', img:"fj/logo-cats-s.webp", alt:"لعبة الفئات", d:`${n ? "+" + AR(n) + " فئة" : "فئات كثيرة"}، ٣٦ سؤال، و٣ وسائل مساعدة`, badge:"الأكثر لعباً"},
    {k:"kids", tag:"a", at:'href="kids/"', img:"fj/logo-kids-s.webp", alt:"فنجان الأطفال", t:"فنجان الأطفال", d:"ألعاب وقصص وقرآن للأطفال من ٣ إلى ١٢ سنة", badge:"🧒 مجاني دائماً"},
    {k:"tour", at:'data-fj="tour"', art:"fj/tour/trophy.webp", t:"البطولة", d:"من ٣ إلى ٨ فرق، خروج المغلوب، والبطل ياخذ الكأس", badge:"🏆 تحدي كبير"},
    {k:"prv", at:'data-fj="priv"', art:"fj/g/private.webp", t:"برايفت", d:"أسئلتكم الخاصة عن عائلتكم وربعكم، للأعراس والجمعات", badge:"🔒 بالكود"}
  ];
}
function card(c, i){
  const tag = c.tag || "button";
  const face = c.img ? `<img class="hx-logo2" src="${c.img}" alt="${c.alt}" draggable="false">${c.t ? `<b class="hx-t">${c.t}</b>` : ""}`
    : `<span class="hx-art"><img src="${c.art}" alt="" draggable="false"></span><b class="hx-t">${c.t}</b>`;
  /* --p = place in the fan counted from لعبة الفئات (index 2), which is always the centre card */
  return `<${tag} class="hx-card k-${c.k}" ${c.at} style="--i:${i};--p:${i - 2}" data-i="${i}" ${tag === "button" ? 'type="button"' : ""}>
    <span class="hx-flow"><span class="hx-in"><span class="hx-face">
      <span class="hx-ring" aria-hidden="true"></span><span class="hx-pat" aria-hidden="true"></span><span class="hx-glare" aria-hidden="true"></span>
      <span class="hx-bub" aria-hidden="true">${"<i></i>".repeat(6)}</span>
      <em class="hx-badge">${c.badge}</em>
      ${face}
      <span class="hx-d">${c.d}</span>
      <span class="gbtn hx-go">العب ▶</span>
    </span></span></span></${tag}>`;
}
function hero(){
  const off = document.body.classList.contains("fj-off");
  const tag = "كل سؤال فنجان، وكل جواب نقطة".split(" ").map((w, i) => `<span style="--i:${i}">${w}</span>`).join(" ");
  const L = cards();
  return `<section class="hx ${dealt ? "" : "hx-first"}">
    <div class="hx-top">
      <div class="hx-logo"><img src="fj/logo.webp" alt="فنجان · لعبة الجمعات العُمانية"><span class="pshine" aria-hidden="true"></span>
        <svg class="psteam" viewBox="0 0 40 80" aria-hidden="true"><path d="M20 78c-8-10 8-18 0-28s8-18 0-28"/><path d="M12 78c-6-9 6-16 0-25s6-16 0-24"/><path d="M28 78c-6-9 6-16 0-25s6-16 0-24"/></svg></div>
      ${off ? "" : `<img class="hx-mini" src="fj/welcome.webp" alt="">`}
    </div>
    <p class="hx-tag">${tag}</p>
    ${signedIn() ? "" : `<button class="hx-try" data-fj="try"><span class="hx-gift" aria-hidden="true">🎁</span><span class="hx-tt"><b>جرّبوا لعبة كاملة الحين</b><small>بدون تسجيل • ٦ فئات • ٣٦ سؤال</small></span><i aria-hidden="true">◀</i><span class="hx-spark" aria-hidden="true">${"<s></s>".repeat(8)}</span></button>`}
    <div class="hx-deck ${dealt || calm() ? "" : "hx-deal"}" role="group" aria-label="ألعاب فنجان">
      <div class="hx-dust" aria-hidden="true">${"<i></i>".repeat(14)}</div>
      <div class="hx-track">${L.map(card).join("")}</div>
    </div>
    <div class="hx-dots" aria-hidden="true">${L.map((_, i) => `<button tabindex="-1" data-hxdot="${i}"></button>`).join("")}</div>
    <button class="hx-buy" type="button" data-fjpbuy>🎟️ الباقات والأسعار <small>من ١ ر.ع</small></button>
  </section>`;
}

const _v = vHome;
vHome = function(){
  const h = _v.apply(this, arguments);
  if((ui.fjs || "menu") !== "menu") return h;
  const a = h.indexOf('<section class="phero">'), b = h.indexOf('<div class="pdock">');
  if(a < 0 || b < 0) return h;
  return h.slice(0, a) + hero() + h.slice(b);
};

/* ---------- cover-flow, tilt, deal ---------- */
const wide = () => innerWidth >= 900;
function flow(deck){
  const tr = deck.querySelector(".hx-track"), cs = [...tr.children];
  if(wide()){ cs.forEach(c => { c.style.removeProperty("--d"); c.style.removeProperty("--ad"); c.style.zIndex = ""; c.classList.toggle("hx-mid", c.classList.contains("k-cat")); }); return; }
  const r = tr.getBoundingClientRect(), mid = r.left + r.width / 2;
  let best = 0, bd = 1e9;
  cs.forEach((c, i) => {
    const b = c.getBoundingClientRect(), d = Math.max(-2.2, Math.min(2.2, (b.left + b.width / 2 - mid) / b.width));
    c.style.setProperty("--d", d.toFixed(3)); c.style.setProperty("--ad", Math.abs(d).toFixed(3));
    c.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
    c.classList.toggle("hx-mid", Math.abs(d) < .5);
    if(Math.abs(d) < bd){ bd = Math.abs(d); best = i; }
  });
  deck.parentNode.querySelectorAll("[data-hxdot]").forEach((x, i) => x.classList.toggle("on", i === best));
}
function center(deck, i, smooth){
  const tr = deck.querySelector(".hx-track"), c = tr.children[i]; if(!c) return;
  const r = tr.getBoundingClientRect(), b = c.getBoundingClientRect();
  tr.scrollBy({left: (b.left + b.width / 2) - (r.left + r.width / 2), behavior: smooth ? "smooth" : "auto"});
}
function burst(deck, card){
  if(calm()) return;
  const r = card.getBoundingClientRect(), d = deck.getBoundingClientRect();
  const box = document.createElement("span"); box.className = "hx-burst";
  box.style.left = (r.left + r.width / 2 - d.left) + "px"; box.style.top = (r.top + r.height * .35 - d.top) + "px";
  box.innerHTML = [...Array(12)].map((_, k) => `<i style="--a:${k * 30 + Math.random() * 14}deg;--r:${50 + Math.random() * 60}px;--s:${.6 + Math.random() * .8}"></i>`).join("");
  deck.appendChild(box); setTimeout(() => box.remove(), 1000);
}
function init(){
  const deck = document.querySelector(".hx-deck"); if(!deck || deck.dataset.ok) return;
  deck.dataset.ok = 1;
  const tr = deck.querySelector(".hx-track");
  let raf = 0;
  const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => flow(deck)); };
  tr.addEventListener("scroll", go, {passive: true});
  addEventListener("resize", go);
  const mid = Math.max(0, [...tr.children].findIndex(c => c.classList.contains("k-cat")));  /* open on لعبة الفئات */
  center(deck, mid, false); flow(deck);
  deck.parentNode.querySelectorAll("[data-hxdot]").forEach(x => x.addEventListener("click", () => center(deck, +x.dataset.hxdot, true)));
  /* on a phone, a tap on a side card brings it to the middle first */
  tr.addEventListener("click", e => {
    const c = e.target.closest(".hx-card"); if(!c || wide() || c.classList.contains("hx-mid")) return;
    e.preventDefault(); e.stopPropagation(); center(deck, +c.dataset.i, true);
  }, true);
  /* tilt + glare under the finger or mouse */
  tr.querySelectorAll(".hx-card").forEach(c => {
    const f = c.querySelector(".hx-in");
    c.addEventListener("pointermove", e => {
      if(calm() || e.pointerType === "touch") return;
      const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      f.style.setProperty("--ry", ((x - .5) * 18).toFixed(1) + "deg"); f.style.setProperty("--rx", ((.5 - y) * 14).toFixed(1) + "deg");
      f.style.setProperty("--gx", (x * 100).toFixed(0) + "%"); f.style.setProperty("--gy", (y * 100).toFixed(0) + "%");
      f.classList.add("tilt");
    });
    c.addEventListener("pointerleave", () => { f.style.removeProperty("--rx"); f.style.removeProperty("--ry"); f.classList.remove("tilt"); });
  });
  /* deal the cards once per visit */
  if(deck.classList.contains("hx-deal")){
    dealt = true;
    [...tr.children].forEach((c, i) => setTimeout(() => burst(deck, c), 650 + i * 140));
    setTimeout(() => { deck.classList.remove("hx-deal"); flow(deck); }, 650 + 5 * 140 + 500);
  }
  dealt = true;
}
addEventListener("scroll", () => document.documentElement.classList.toggle("fj-scrolled", scrollY > 6), {passive: true});
const _render = render;
render = function(){ const r = _render.apply(this, arguments); try{ init(); }catch(e){} return r; };
if(ui.view === "home" && (ui.fjs || "menu") === "menu") render(); else init();
}
