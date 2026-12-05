/* Fenjan V2: question packs (باقات الأسئلة), 3 Dec 2026.
   Every category is cut into fixed numbered packs of 6 questions (2 easy, 2 medium, 2 hard).
   On the teams screen the players keep "تلقائي" (the normal unseen-first pick) or choose a pack number
   per category. Packs never change when new questions are appended at the end of a category, so a family
   can remember "we played pack 3" and carry on from any device. ✓ marks packs already played on this device.
   Loaded after v2.js. Game rules untouched.
   Since the paywall (5 Dec 2026) only pack 1 ships in the page: fj/pay.js replaces FJPACKS.packsOf/played
   with the server's pack counts and the packs this account already played. */
{
const LVS = [1, 2, 3], PER = 2;

/* stable order: built-in questions by their number, custom ones by creation time */
function ordered(catId){
  const qs = questionsOf(catId);
  const num = q => +String(q.id).split("-").pop() || 0;
  const b = qs.filter(q => q.builtin).sort((x, y) => num(x) - num(y));
  const c = qs.filter(q => !q.builtin).sort((x, y) => (x.created || 0) - (y.created || 0) || String(x.id).localeCompare(String(y.id)));
  return b.concat(c);
}

const cache = {};
function packsOf(catId){
  const all = ordered(catId), sig = all.length + ":" + ((all[all.length - 1] || {}).id || "");
  if(cache[catId] && cache[catId].sig === sig) return cache[catId].packs;
  const n = Math.floor(all.length / 6);
  const packs = [...Array(n)].map(() => []), spare = [];
  const byLv = {1: [], 2: [], 3: []};
  all.forEach(q => (byLv[q.level] || byLv[1]).push(q));
  // the k-th pair of each level goes to pack k; what is left fills packs short on a level
  LVS.forEach(lv => byLv[lv].forEach((q, i) => { const k = Math.floor(i / PER); if(k < n) packs[k].push({lv, q}); else spare.push({lv, q}); }));
  packs.forEach(p => LVS.forEach(lv => {
    while(p.filter(s => s.lv === lv).length < PER && spare.length){
      let bi = 0;
      spare.forEach((s, i) => { if(Math.abs(s.lv - lv) < Math.abs(spare[bi].lv - lv)) bi = i; });
      p.push({lv, q: spare.splice(bi, 1)[0].q});
    }
  }));
  packs.forEach(p => p.sort((x, y) => x.lv - y.lv));
  cache[catId] = {sig, packs};
  return packs;
}
const played = (pack, used) => pack.filter(s => isUsed(s.q, used)).length >= 3;
window.FJPACKS = {packsOf, played};

/* a chosen pack replaces the normal pick for that category */
const _pq = pickQuestions;
pickQuestions = function(catId, used, takenKeys){
  const k = (ui.fjPacks || {})[catId], p = k != null && window.FJPACKS.packsOf(catId)[k];
  if(!p || !p.length) return _pq(catId, used, takenKeys);
  p.forEach(s => qKeys(s.q).forEach(x => takenKeys && takenKeys.add(x)));
  return p.map(s => ({qid: s.q.id, pts: LEVEL_PTS[s.lv], used: false, by: null}));
};
/* after a game starts, every chosen pack moves on to the next number, ready for "لعبة جديدة" */
const _sg = startGame;
startGame = function(){
  _sg();
  const P = ui.fjPacks || {};
  Object.keys(P).forEach(c => {
    if(P[c] == null) return;
    const n = window.FJPACKS.packsOf(c).length;
    P[c] = n ? (P[c] + 1) % n : null;
  });
};

function panel(){
  const P = ui.fjPacks || (ui.fjPacks = {}), cats = ui.pickCats;
  if(!cats.length) return "";
  const chosen = cats.filter(c => P[c] != null).length;
  let h = `<div class="fjpacks"><button class="fjpkh" data-fj="pkopen" aria-expanded="${!!ui.fjPkOpen}">📦 باقات الأسئلة
    <small>${chosen ? `اخترتوا باقات لـ${chosen} ${chosen > 2 ? "فئات" : "فئة"}` : "تلقائي"}</small><span>${ui.fjPkOpen ? "▴" : "▾"}</span></button>`;
  if(ui.fjPkOpen){
    const used = usedSet();
    h += `<p class="fjpkhint">✨ تلقائي: فنجان يختار أسئلة ما شفتوها. أو اختاروا رقم باقة، وكل باقة فيها 6 أسئلة ثابتة.<br>تذكّروا رقم الباقة، وكمّلوا من أي جهاز. ✓ يعني انلعبت على هذا الجهاز.</p>`;
    h += cats.map(c => {
      const cat = catById(c) || {}, ps = window.FJPACKS.packsOf(c), done = ps.map(p => window.FJPACKS.played(p, used)), fresh = done.filter(x => !x).length;
      return `<div class="fjpk"><div class="fjpkn"><b>${esc(cat.name || "")}</b><small>${fresh ? `${fresh} من ${ps.length} باقات جديدة` : `انلعبت كل الباقات`}</small>
        <button class="fjpkr" data-fj="pkreset" data-c="${esc(c)}" title="امسح سجل هذي الفئة على هذا الجهاز">↺ من جديد</button></div>
        <div class="fjpkc"><button data-fj="pk" data-c="${esc(c)}" data-k="a" aria-pressed="${P[c] == null}">✨ تلقائي</button>${ps.map((p, i) =>
          `<button data-fj="pk" data-c="${esc(c)}" data-k="${i}" aria-pressed="${P[c] === i}" class="${done[i] ? "done" : ""}">${i + 1}${done[i] ? "<i>✓</i>" : ""}</button>`).join("")}</div></div>`;
    }).join("");
  }
  return h + `</div>`;
}

const _vh = vHome;
vHome = function(){
  const h = _vh();
  if((ui.fjs || "menu") !== "teams") return h;
  const P = ui.fjPacks || {};
  Object.keys(P).forEach(c => { if(!ui.pickCats.includes(c)) delete P[c]; });
  return h.replace('<div class="fjrow" style="margin-top:18px"><button class="rbtn" data-fj="sections">', m => panel() + m);
};

document.addEventListener("click", e => {
  const f = e.target.closest("[data-fj]"); if(!f) return;
  const v = f.dataset.fj;
  if(v !== "pk" && v !== "pkopen" && v !== "pkreset") return;
  e.stopPropagation(); e.preventDefault();
  const P = ui.fjPacks || (ui.fjPacks = {}), c = f.dataset.c;
  if(v === "pkopen") ui.fjPkOpen = !ui.fjPkOpen;
  else if(v === "pk") P[c] = f.dataset.k === "a" ? null : +f.dataset.k;
  else if(v === "pkreset"){ forgetUsed(questionsOf(c)); P[c] = null; }
  render();
}, true);
}
