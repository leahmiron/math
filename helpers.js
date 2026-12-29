// helpers.js · עזרים משותפים למחוללי התרגילים של יחידות האלגברה (אי־שוויונות והיחידות שאחריה):
// סוגי שאלות, שמות, טעויות נפוצות, תשובות לבחירה, וטקסט ומספרים בתוך ציורים.
import { rnd, pick, shuffle, term, expr, Q, Vals, Ratio, Marks, make } from './exercises.js';

export const abs = Math.abs;
export const r1 = v => +v.toFixed(1);

/* ---------- סוג השאלה הבאה ---------- */
// עוברים על כל הסוגים לפני שחוזרים על אחד מהם. סוג שכתוב פעמיים ברשימה מופיע פי שניים
export function kind(ctx, key, list) {
  const bag = ctx.bag || (ctx.bag = {}), decks = (bag.decks ||= {}), last = (bag.last ||= {}), id = `${key}:${list}`; // לכל רמה ערימה משלה
  if (!decks[id] || !decks[id].length) decks[id] = shuffle(list);
  const d = decks[id];
  if (d.length > 1 && d[d.length - 1] === last[key]) d.unshift(d.pop()); // לא אותו סוג פעמיים ברצף
  return (last[key] = d.pop());
}

/* ---------- שמות, ולשון לפי הילד או הילדה ---------- */
const KIDS = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
export const kid = () => { const k = pick(KIDS); return { n: k[0], f: !!k[1] }; };
export const g = (p, m, f) => (p.f ? f : m);
// הזמן בסיפור: "בהתחלה", "אחרי שבוע אחד", "אחרי שבועיים", "אחרי $5$ שבועות"
export const after = (one, two, many) => x => (x === 0 ? 'בהתחלה' : x === 1 ? `אחרי ${one}` : x === 2 && two ? `אחרי ${two}` : `אחרי $${x}$ ${many}`);

/* ---------- מספרים וביטויים בטקסט ---------- */
export const minus = s => String(s).replace(/-/g, '\u2212').replace(/\*/g, '·');
export const neg = v => (v < 0 ? `(${v})` : `${v}`); // מספר שלילי בתוך תרגיל: בסוגריים
export const sg = b => (b < 0 ? '-' : '+');
export const str = (a, b = 0, v = 'x') => expr([[a, v], [b]]); // ax + b
const lead = (q, v) => (q.isInt() ? term(q.n, v) : q.toMath() + v); // המקדם והאות: 3x, -x, {1/2}x
// ax + b, או b + ax כשהמספר קודם (rev). a יכול להיות גם שבר (Q)
export function side(a, b, rev, v = 'x') {
  const q = Q.of(a);
  if (q.n === 0) return `${b}`;
  if (rev && b) return `${b} ${sg(q.n)} ${lead(q.n < 0 ? q.mul(-1) : q, v)}`;
  return `${lead(q, v)}${b ? ` ${sg(b)} ${abs(b)}` : ''}`;
}
// הצבה של n ב־ax + b, או ב־b + ax כשהמספר קודם (rev): "3 * 2 - 1"
export function put(a, b, n, rev) {
  const q = Q.of(a);
  if (q.n === 0) return `${b}`;
  const t = k => (k.eq(1) ? neg(n) : `${k.toMath()} * ${neg(n)}`);
  if (rev && b) return `${b} ${sg(q.n)} ${t(q.n < 0 ? q.mul(-1) : q)}`;
  return `${q.eq(1) ? n : q.eq(-1) && n ? `-${neg(n)}` : `${q.toMath()} * ${neg(n)}`}${b ? ` ${sg(b)} ${abs(b)}` : ''}`;
}
// ביטוי, מספר שלילי או סימן בתוך הודעה (בלי $): בידוד משמאל לימין, אחרת הסדר מתהפך
export const tx = s => `\u2066${minus(s)}\u2069`;
export const other = (n, a, b) => { let v; do v = rnd(a, b); while (v === n); return v; };

/* ---------- סוגי שאלות ---------- */
// טעויות נפוצות, בלי כאלה שיוצאות במקרה בדיוק התשובה ובלי כפולות. v הוא מאותו סוג כמו התשובה a. נקודה או כמה מספרים אפשר לכתוב כרשימה, [3, 2]
export function knownOf(list, a) {
  const out = [];
  for (const k of list || []) {
    if (!k) continue;
    const v = a instanceof Q ? Q.of(k.v) : a instanceof Vals && Array.isArray(k.v) ? new a.constructor(k.v) : a instanceof Marks && Array.isArray(k.v) ? new Marks('point', [k.v]) : k.v;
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
export const exprQ = o => make({ ...o, known: knownOf(o.known, o.answer) }); // תשובה שהיא ביטוי (Poly)
export function pairQ({ boxes, ...o }) { // שתי תיבות: קואורדינטות של נקודה, או { layout: 'eqs' } בשביל "x = , y = ". answer: [3, 2]
  const a = new Vals(o.answer);
  return make({ ...o, label: '', boxes: { layout: 'point', ...boxes }, answer: a, known: knownOf(o.known, a) });
}
export function tableQ({ head = ['$x$', '$y$'], rows, boxes, ...o }) { // טבלה למילוי: null בתוך rows הוא תיבה, ו־answer הם המספרים שחסרים, לפי הסדר
  const a = new Vals(o.answer);
  return make({ ...o, label: '', boxes: { layout: 'table', head, rows, ...boxes }, answer: a, known: knownOf(o.known, a) });
}
export function ratioQ({ boxes, ...o }) { // תשובה שהיא יחס: answer: [2, 3]. names: של מי כל מספר. lowest: מצומצם עד הסוף
  const a = new Ratio(o.answer);
  return make({ ...o, label: '', boxes: { layout: 'ratio', noMinus: true, wide: o.answer.length === 2 && o.answer.some(v => v >= 1000), ...boxes }, answer: a, known: knownOf(o.known, a) });
}
export function gridQ({ view, mode = 'point', pts, line, ...o }) { // מסמנים במערכת הצירים view: נקודה אחת, כל הנקודות pts, או שתי נקודות על הישר line
  const a = new Marks(mode, pts, line);
  return make({ ...o, label: '', grid: { view, mode, count: pts.length }, answer: a, known: knownOf(o.known, a) });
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
export const pt = (x, y) => `(${x}, ${y})`; // נקודה, בתוך $...$ או tx()
// שבר, חזקה ושורש ב־HTML:  {3/4}   5^2   (-3)^2   ({2/3})^2   √25   √(9 + 16)   √{9/16}.  leaf: איך כותבים את כל השאר.
// הסוגריים שאחרי √ לא מוצגים, כי הקו שמעל המספרים מראה עד איפה מגיע השורש
const MATH = /√(\([^()]*\)|\{[^{}]*\}|\d+(?:,\d{3})*(?:\.\d+)?|\?)|\((-?\{[^{}]*\})\)\^(\d+)|\^(\d+|\?)|\{([^{}]*)\/([^{}]*)\}/g;
export function mathHTML(s, leaf) {
  let html = '', last = 0;
  const go = t => mathHTML(t, leaf);
  for (const m of s.matchAll(MATH)) {
    html += leaf(s.slice(last, m.index));
    if (m[1]) html += `<span class="rt"><svg viewBox="0 0 10 20" preserveAspectRatio="none" role="img" aria-label="שורש"><path d="M.6,12.4 L2.9,11 L5.6,19 L10,0"/></svg><span>${go(m[1].replace(/^\((.*)\)$/, '$1'))}</span></span>`;
    else if (m[2]) html += `<span class="pb">(</span>${go(m[2])}<span class="pb">)</span><sup class="hi">${m[3]}</sup>`; // סוגריים גבוהים סביב שבר
    else html += m[4] ? `<sup>${m[4]}</sup>` : `<span class="fr"><span class="nu">${go(m[5])}</span><span class="de">${go(m[6])}</span></span>`;
    last = m.index + m[0].length;
  }
  return html + leaf(s.slice(last));
}
// חשבון בתוך HTML (טבלה, שורות של חישוב), גם עם קו שבר, חזקה ושורש
const mhp = s => minus(s).replace(/[a-z<>]/g, c => (c === '<' ? '&lt;' : c === '>' ? '&gt;' : `<i>${c}</i>`));
export const mh = s => `<span class="m" dir="ltr">${mathHTML(String(s), mhp)}</span>`;
// ביטוי ארוך: במסך צר הוא יורד שורה לפני הסימן = (ואם גם זה לא מספיק, לפני + או −), ולא נחתך. במסך רחב הוא נשאר שורה אחת
export const NB = '\u00a0';
export const pieces = (s, leaf) => s.replace(/ (?=[=<>≤≥≠] )/g, '\n').replace(/, (?![^()]*\))/g, ',\n').split('\n')
  .map(p => `<span class="mp">${mathHTML(p.replace(/^([=<>≤≥≠]) /, '$1' + NB).replace(/ ([-+]) /g, ' $1' + NB).replace(/ ([*:]) /g, NB + '$1' + NB), leaf)}</span>`).join(' ');
// חישוב של כמה שורות, כששואלים עליו: מספר השורה בצד והחישוב במרכז, כדי שמספר השורה לא יתערבב עם החישוב (לבקשת ליה)
export const numbered = (lines, aria = 'חישוב, שורה אחרי שורה') => `<div class="lines" role="group" aria-label="${aria}">${lines.map((l, i) => `<div class="ln"><span class="ln-n">שורה ${i + 1}</span><span class="ln-m">${l.length > 24 ? `<span class="m long" dir="ltr">${pieces(l, mhp)}</span>` : mh(l)}</span></div>`).join('')}</div>`;
// טבלה של x ו־y, משמאל לימין כמו בחשבון. on: השורה המודגשת, או רשימה של שורות
export const xyTable = (rows, { head = ['x', 'y'], on = -1, aria = 'טבלה של הערכים של x ושל y' } = {}) => `<div class="scroll" role="group" aria-label="${aria}"><table class="tbl xy" dir="ltr"><thead><tr>${head.map(h => `<th scope="col">${mh(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr${[].concat(on).includes(i) ? ' class="on"' : ''}>${r.map(c => `<td>${mh(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
// טבלה עם חצים: בכמה כל עמודה משתנה משורה לשורה
export function stepTable(rs) {
  const W = 84, H = 34, L = 78, T = 4, o = [], cx = [L + W / 2, L + W * 1.5], y = i => T + H * (i + 1.5);
  ['x', 'y'].forEach((h, j) => o.push(`<rect class="pv-head" x="${L + W * j}" y="${T}" width="${W}" height="${H}"/>`, txt(cx[j], T + 23, h, 'pl-name')));
  rs.forEach((r, i) => r.forEach((v, j) => o.push(`<rect class="pv-col" x="${L + W * j}" y="${y(i) - H / 2}" width="${W}" height="${H}"/>`, txt(cx[j], y(i) + 6, minus(v), 'fn-n'))));
  rs.slice(1).forEach((r, i) => [0, 1].forEach(j => {
    const s = j ? 1 : -1, x = j ? L + 2 * W + 4 : L - 4, a = y(i) + 5, b = y(i + 1) - 5, d = r[j] - rs[i][j], k = j ? ' alt' : '';
    o.push(`<path class="ex-arr${k}" d="M${x},${a} C${x + 24 * s},${a} ${x + 24 * s},${b} ${x + 9 * s},${b}"/><path class="nl-arrh${k}" d="M${x},${b} l${11 * s},-6 v12 z"/>`, txt(x + 42 * s, (a + b) / 2 + 6, `${d > 0 ? '+' : ''}${minus(d)}`, `pl-wtag${k}`));
  }));
  return svgw(2 * L + 2 * W, T * 2 + H * (rs.length + 1), o.join(''), 'טבלה של x ו־y, עם חצים שמראים בכמה כל אחד מהם משתנה משורה לשורה', 1.1);
}
export const txt = (x, y, s, cls = 'fp-lab', o = '') => `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="middle"${o}>${s}</text>`;
export const svgw = (w, h, body, aria, scale) => `<svg class="fp${scale ? ' nat' : ''}" viewBox="0 0 ${r1(w)} ${r1(h)}"${scale ? ` style="max-width:${Math.round(w * scale)}px"` : ''} role="img" aria-label="${aria}">${body}</svg>`;
