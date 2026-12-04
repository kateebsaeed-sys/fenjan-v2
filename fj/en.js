/* English section pictures.
   window.FJ_EN = {cat:{q:[...], d:[...], a:[...]}} (filled by en-data.js)
   q: question index with a 3D emoji picture      -> fj/e/<cat>-<n>.webp (replaces the emoji)
   d: question index with a Fenjan drawing         -> fj/e/<cat>-<n>.webp (replaces the emoji, framed card)
   a: word question with a drawing for the answer  -> fj/e/<cat>-a<n>.webp (shown after "reveal")
   3D emoji: Microsoft Fluent UI Emoji (MIT), see fj/e/LICENSE-fluentui-emoji.txt */
{
const EN = window.FJ_EN || {};
const sets = {};
Object.entries(EN).forEach(([c, o]) => { sets[c] = {q:new Set(o.q||[]), d:new Set(o.d||[]), a:new Set(o.a||[])}; });
const numOf = q => +String(q.id).split("-").pop();
const pick = (q, k) => { const s = sets[q && q.cat]; if(!s || !q.builtin) return -1; const n = numOf(q); return s[k].has(n) ? n : -1; };

const _mh = mediaHTML;
mediaHTML = function(q, cur){
  if(q && q.e && !mediaOf(q)){
    let n = pick(q, "q"), cls = "fjeimg";
    if(n < 0){ n = pick(q, "d"); cls = "fjedraw"; }
    if(n >= 0) return `<img class="qimg ${cls}" src="fj/e/${q.cat}-${n}.webp" alt="صورة السؤال" onerror="this.nextElementSibling.hidden=false;this.remove()"><div class="qemoji" hidden>${esc(q.e)}</div>`;
  }
  return _mh(q, cur);
};

const _vq = vQuestion;
vQuestion = function(){
  let h = _vq();
  const cur = game && game.cur; if(!cur || !cur.revealed) return h;
  const t = game.board[cur.cat][cur.idx], q = qById(t.qid) || {};
  const n = pick(q, "a");
  if(n >= 0) h = h.replace('<div class="answer">', `<img class="qimg fjaimg" src="fj/e/${q.cat}-a${n}.webp" alt="" onerror="this.remove()"><div class="answer">`);
  return h;
};
}
