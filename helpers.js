// helpers.js · עזרים משותפים למחוללי התרגילים של יחידות האלגברה (אי־שוויונות והיחידות שאחריה):
// סוגי שאלות, שמות, טעויות נפוצות, תשובות לבחירה, וטקסט ומספרים בתוך ציורים.
import { rnd, pick, shuffle, expr, Q, make } from './exercises.js';

export const abs = Math.abs;
export const r1 = v => +v.toFixed(1);

/* ---------- סוג השאלה הבאה ---------- */
// עוברים על כל הסוגים לפני שחוזרים על אחד מהם. סוג שכתוב פעמיים ברשימה מופיע פי שניים
export function kind(ctx, key, list) {
  const bag = ctx.bag || (ctx.bag = {}), decks = (bag.decks ||= {}), last = (bag.last ||= {});
  if (!decks[key] || !decks[key].length) {
    const d = shuffle(list);
    if (d.length > 1 && d[d.length - 1] === last[key]) d.unshift(d.pop());
    decks[key] = d;
  }
  return (last[key] = decks[key].pop());
}

/* ---------- שמות, ולשון לפי הילד או הילדה ---------- */
const KIDS = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
export const kid = () => { const k = pick(KIDS); return { n: k[0], f: !!k[1] }; };
export const g = (p, m, f) => (p.f ? f : m);

/* ---------- מספרים וביטויים בטקסט ---------- */
export const minus = s => String(s).replace(/-/g, '\u2212').replace(/\*/g, '·');
export const neg = v => (v < 0 ? `(${v})` : `${v}`); // מספר שלילי בתוך תרגיל: בסוגריים
export const sg = b => (b < 0 ? '-' : '+');
export const str = (a, b = 0, v = 'x') => expr([[a, v], [b]]); // ax + b
// ביטוי, מספר שלילי או סימן בתוך הודעה (בלי $): בידוד משמאל לימין, אחרת הסדר מתהפך
export const tx = s => `\u2066${minus(s)}\u2069`;
export const other = (n, a, b) => { let v; do v = rnd(a, b); while (v === n); return v; };

/* ---------- סוגי שאלות ---------- */
// טעויות נפוצות, בלי כאלה שיוצאות במקרה בדיוק התשובה ובלי כפולות. T: Q, Poly או Ineq
export function knownOf(list, a) {
  const out = [];
  for (const k of list || []) {
    if (!k) continue;
    const v = a instanceof Q ? Q.of(k.v) : k.v;
    if (!v.eq(a) && !out.some(o => o.v.eq(v))) out.push({ v, msg: k.msg });
  }
  return out;
}
export function num(o) { // תשובה שהיא מספר
  const a = Q.of(o.answer);
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, ...o, answer: a, known: knownOf(o.known, a) });
}
export function ineqQ(o) { // תשובה שהיא אי־שוויון
  return make({ ...o, label: '', ineq: { v: o.v || 'x' }, known: knownOf(o.known, o.answer) });
}
export const cho = o => make({ kind: 'choice', choiceMath: true, ...o }); // תשובות שהן חשבון
export const choT = o => make({ kind: 'choice', ...o }); // תשובות שהן טקסט
export const choP = o => make({ kind: 'choice', choiceSvg: true, ...o }); // תשובות שהן ציורים
export const fixed = (choices, correct) => ({ choices, correct }); // תשובות בסדר קבוע
// תשובה נכונה ועוד עד שלוש שגויות, בסדר אקראי. תשובות שגויות זהות נכנסות רק פעם אחת
export function choose(correct, wrongs, max = 4) {
  const out = [correct];
  for (const w of wrongs) { if (out.length >= max) break; if (w != null && !out.includes(w)) out.push(w); }
  const sh = shuffle(out);
  return { choices: sh, correct: sh.indexOf(correct) };
}

/* ---------- ציורים ---------- */
export const mt = s => minus(s).replace(/[a-z]/g, c => `<tspan class="ex-i">${c}</tspan>`); // חשבון בתוך ציור
export const txt = (x, y, s, cls = 'fp-lab', o = '') => `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="middle"${o}>${s}</text>`;
export const svgw = (w, h, body, aria, scale) => `<svg class="fp${scale ? ' nat' : ''}" viewBox="0 0 ${r1(w)} ${r1(h)}"${scale ? ` style="max-width:${Math.round(w * scale)}px"` : ''} role="img" aria-label="${aria}">${body}</svg>`;
