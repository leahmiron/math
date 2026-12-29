// fractions.js · שתי יחידות שברים: "היכרות עם שברים" ו"פעולות חשבון בשברים".
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בכל סרטון ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  מספר מעורב: 2{1/3}.  כפל: *.  חילוק: :.

import { rnd, pick, shuffle, Q, make } from './exercises.js';
import { knownOf } from './helpers.js';

/* ======================================================================
   עזרים
   ====================================================================== */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a * b) / gcd(a, b);
const F = (n, d = 1) => new Q(n, d);
const fr = (n, d) => `{${n}/${d}}`; // שבר כמו שהוא, בלי לצמצם
const M = v => Q.of(v).toMath(); // שבר מצומצם, או מספר שלם
const MX = v => Q.of(v).toMixed(); // מספר מעורב, כשהשבר גדול מ־1
const big = v => { const q = Q.of(v); return !q.isInt() && q.n > q.d; };
const MM = v => (big(v) ? `${M(v)} = ${MX(v)}` : M(v)); // שבר מדומה וגם מספר מעורב
const mixed = (w, n, d) => `${w}${fr(n, d)}`; // 2{1/4}
const J = v => { const q = Q.of(v); return q.d === 1 ? `${q.n}` : `(${q.n}/${q.d})`; }; // לבדיקה האוטומטית
// הרחבה למכנה L: שורה אחת לכל שבר שהמכנה שלו לא L
const expandLine = (a, b, L) => (b === L ? null : { m: `${fr(a, b)} = ${fr(`${a} * ${L / b}`, `${b} * ${L / b}`)} = ${fr(a * (L / b), L)}` });
const coprimeTo = (d, lo = 1, hi = d - 1) => { let n; do n = rnd(lo, hi); while (gcd(n, d) !== 1); return n; };

function kind(ctx, key, list) {
  const bag = ctx.bag || (ctx.bag = {});
  bag.last ||= {};
  const opts = list.length > 1 ? list.filter(t => t !== bag.last[key]) : list;
  const t = pick(opts.length ? opts : list);
  bag.last[key] = t;
  return t;
}
function choose(correct, wrongs, max = 4) {
  const out = [correct];
  for (const w of wrongs) { if (out.length >= max) break; if (w != null && w !== '' && !out.includes(w)) out.push(w); }
  const sh = shuffle(out);
  return { choices: sh, correct: sh.indexOf(correct) };
}

// מספר מעורב בתוך משפט בעברית מוצג הפוך ("1/3 2") בלי בידוד משמאל לימין
const LTR = s => `\u2066${s}\u2069`;
const NOTE_FRAC = 'כתבו שבר, למשל 3/4.';
const NOTE_ANY = `אפשר לכתוב שבר, למשל 5/3, או מספר מעורב (מספר שלם, רווח ושבר), למשל ${LTR('1 2/3')}.`;
const NOTE_MIXED = `כתבו מספר מעורב: מספר שלם, רווח ושבר, למשל ${LTR('2 1/3')}.`;
const NOTE_IMPROPER = 'כתבו שבר מדומה (בלי שלמים), למשל 7/3.';

// שאלה עם תיבת תשובה. בשתי היחידות האלה אין מספרים שליליים, ולכן אין מקש מינוס.
// answerText: מה כתוב בתיבה אחרי "הצגת הפתרון". כשמבקשים מספר מעורב, כתוב שם מספר מעורב (1 2/3) ולא 5/3.
function inp(o) {
  const a = Q.of(o.answer), w = o.want || {};
  const note = o.note !== undefined ? o.note : a.isInt() ? undefined : NOTE_ANY;
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, ...(w.form === 'mixed' || w.mixedNudge ? { answerText: a.toMixedText() } : {}), ...o, answer: a, known: knownOf(o.known, a), ...(note ? { note } : {}) });
}
// שבר שסופרים מתוך ציור או סיפור: בתיבה כתוב 6/8, כמו בפתרון, ולא 3/4 (צמצום לומדים רק אחר כך)
const counted = (n, d) => ({ answer: F(n, d), answerText: `${n}/${d}` });
// מה אומרים אחרי טעויות נפוצות בשאלה "איזה חלק": התשובה היא ans חלקים מתוך d
const REV_MSG = 'המספרים התחלפו: למטה, במכנה, כותבים לכמה חלקים מחולק השלם. למעלה, במונה, כותבים כמה חלקים לקחו.';
const partKnown = (ans, d, rest, all) => [{ v: F(d - ans, d), msg: rest }, { v: F(ans, d - ans), msg: all }, { v: F(d, ans), msg: REV_MSG }];
// כשכופלים או מחלקים את המונה ואת המכנה באותו מספר
const ADD_BOTH_MSG = 'הוספתם אותו מספר למונה ולמכנה, וזה משנה את השבר. כדי לקבל שבר שווה, כופלים את שניהם באותו מספר.';
const ONLY_NUM_MSG = 'חילקתם רק את המונה. צריך לחלק באותו מספר גם את המכנה.';
const ONLY_DEN_MSG = 'חילקתם רק את המכנה. צריך לחלק באותו מספר גם את המונה.';
const cho = o => make({ kind: 'choice', ...o });

// שמות של שברים במילים: "שלושה רבעים", "שתי חמישיות"
const DEN_WORDS = { 2: ['חצי', 'חצאים', 0], 3: ['שליש', 'שלישים', 0], 4: ['רבע', 'רבעים', 0], 5: ['חמישית', 'חמישיות', 1], 6: ['שישית', 'שישיות', 1], 7: ['שביעית', 'שביעיות', 1], 8: ['שמינית', 'שמיניות', 1], 9: ['תשיעית', 'תשיעיות', 1], 10: ['עשירית', 'עשיריות', 1] };
const NUM_M = ['', 'אחד', 'שני', 'שלושה', 'ארבעה', 'חמישה', 'שישה', 'שבעה', 'שמונה', 'תשעה', 'עשרה'];
const NUM_F = ['', 'אחת', 'שתי', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר'];
export function fracWords(n, d) {
  const [one, many, fem] = DEN_WORDS[d];
  return n === 1 ? one : `${(fem ? NUM_F : NUM_M)[n]} ${many}`;
}
const plural = d => DEN_WORDS[d] ? DEN_WORDS[d][1] : `חלקים של ${fr(1, d)}`;

const KIDS = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
const who = (not) => { let k; do k = pick(KIDS); while (not && k[0] === not.n); return { n: k[0], f: !!k[1] }; };
const g = (p, m, f) => (p.f ? f : m);

/* ======================================================================
   ציורים: פס, עיגול, רשת, ישר מספרים, קבוצות של נקודות
   ====================================================================== */
const r1 = v => +v.toFixed(1);
const wrapSVG = (w, h, body, aria) => `<svg class="fp" viewBox="0 0 ${w} ${h}" role="img" aria-label="${aria}">${body}</svg>`;
// מה צבוע: מספר (החלקים הראשונים) או קבוצה של מספרי חלקים. cls2: חלקים בצבע השני, gone: חלקים שהוסרו
function partClass(i, o) {
  if (o.gone && o.gone.has(i)) return 'fp-gone';
  if (o.on2 && o.on2.has(i)) return 'fp-on2';
  return o.on.has(i) ? 'fp-on' : 'fp-off';
}
const asSet = (on, d) => (on instanceof Set ? on : new Set(Array.from({ length: Math.min(on, d) }, (_, i) => i)));
function barBody(x, y, w, h, d, o) {
  const pw = w / d;
  let s = '';
  for (let i = 0; i < d; i++) s += `<rect class="${partClass(i, o)}" x="${r1(x + i * pw)}" y="${y}" width="${r1(pw)}" height="${h}"/>`;
  for (let i = 1; i < d; i++) s += `<line class="fp-cut" x1="${r1(x + i * pw)}" y1="${y}" x2="${r1(x + i * pw)}" y2="${y + h}"/>`;
  return s + `<rect class="fp-edge" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`;
}
function pieBody(cx, cy, r, d, o) {
  if (d === 1) return `<circle class="${partClass(0, o)}" cx="${cx}" cy="${cy}" r="${r}"/><circle class="fp-edge" cx="${cx}" cy="${cy}" r="${r}"/>`;
  let s = '';
  for (let i = 0; i < d; i++) {
    const a1 = -Math.PI / 2 + (2 * Math.PI * i) / d, a2 = a1 + (2 * Math.PI) / d;
    s += `<path class="${partClass(i, o)} fp-sec" d="M${cx},${cy} L${r1(cx + r * Math.cos(a1))},${r1(cy + r * Math.sin(a1))} A${r},${r} 0 ${a2 - a1 > Math.PI ? 1 : 0} 1 ${r1(cx + r * Math.cos(a2))},${r1(cy + r * Math.sin(a2))} Z"/>`;
  }
  return s + `<circle class="fp-edge" cx="${cx}" cy="${cy}" r="${r}"/>`;
}
// מצולע משוכלל שמחולק מהמרכז למשולשים שווים (המחומש שבסרטון)
function polyBody(cx, cy, r, d, o) {
  const at = i => { const a = -Math.PI / 2 + (2 * Math.PI * i) / d; return `${r1(cx + r * Math.cos(a))},${r1(cy + r * Math.sin(a))}`; };
  let s = '';
  for (let i = 0; i < d; i++) s += `<path class="${partClass(i, o)} fp-sec" d="M${cx},${cy} L${at(i)} L${at(i + 1)} Z"/>`;
  return o.gone ? s : s + `<polygon class="fp-edge" points="${Array.from({ length: d }, (_, i) => at(i)).join(' ')}"/>`;
}
const GRIDS = { 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3], 10: [2, 5], 12: [3, 4], 15: [3, 5], 16: [4, 4] };
function gridBody(x, y, cell, d, o) {
  const [rows, cols] = GRIDS[d];
  let s = '';
  for (let i = 0; i < d; i++) { const rr = Math.floor(i / cols), cc = i % cols; s += `<rect class="${partClass(i, o)}" x="${x + cc * cell}" y="${y + rr * cell}" width="${cell}" height="${cell}"/>`; }
  for (let c = 1; c < cols; c++) s += `<line class="fp-cut" x1="${x + c * cell}" y1="${y}" x2="${x + c * cell}" y2="${y + rows * cell}"/>`;
  for (let rr = 1; rr < rows; rr++) s += `<line class="fp-cut" x1="${x}" y1="${y + rr * cell}" x2="${x + cols * cell}" y2="${y + rr * cell}"/>`;
  return s + `<rect class="fp-edge" x="${x}" y="${y}" width="${cols * cell}" height="${rows * cell}" rx="3"/>`;
}
// צורה אחת מחולקת ל־d חלקים שווים
export function shape(d, on, o = {}) {
  const set = asSet(on, d), oo = { on: set, on2: o.on2 && asSet(o.on2, d), gone: o.gone };
  const type = o.type || (d <= 10 ? 'pie' : 'bar');
  const aria = o.aria || `צורה שמחולקת ל־${d} חלקים שווים`;
  if (type === 'pie') return wrapSVG(200, 170, pieBody(100, 85, 72, d, oo), aria);
  if (type === 'poly') return wrapSVG(200, 170, polyBody(100, 92, 78, d, oo), aria);
  if (type === 'grid' && GRIDS[d]) { const [rows, cols] = GRIDS[d], cell = Math.min(64, Math.floor(300 / cols), Math.floor(170 / rows)); return wrapSVG(cols * cell + 20, rows * cell + 20, gridBody(10, 10, cell, d, oo), aria); }
  return wrapSVG(380, 76, barBody(10, 14, 360, 48, d, oo), aria);
}
// כמה שלמים: כל אחד מחולק ל־d חלקים, וצבועים total חלקים בסך הכול (למספר מעורב ולשבר מדומה)
export function wholes(total, d, o = {}) {
  const k = Math.max(1, Math.ceil(total / d)) + (o.extra || 0);
  const type = o.type || (k <= 4 && d <= 10 ? 'pie' : 'bar');
  const aria = o.aria || `${k} שלמים, כל אחד מחולק ל־${d} חלקים שווים`;
  let body = '';
  if (type === 'pie') {
    const r = k <= 2 ? 60 : k === 3 ? 52 : 44, step = 2 * r + 18, W = k * step + 12;
    for (let j = 0; j < k; j++) body += pieBody(12 + r + 3 + j * step, r + 12, r, d, { on: asSet(Math.max(0, Math.min(d, total - j * d)), d) });
    return wrapSVG(W, 2 * r + 24, body, aria);
  }
  const h = 34, gap = 12;
  for (let j = 0; j < k; j++) body += barBody(10, 10 + j * (h + gap), 360, h, d, { on: asSet(Math.max(0, Math.min(d, total - j * d)), d) });
  return wrapSVG(380, 20 + k * h + (k - 1) * gap, body, aria);
}
// כמה פסים זה מתחת לזה, עם תווית מימין לכל פס (שברים שווים, חיבור)
export function bars(rows, o = {}) {
  const h = 34, gap = 16, lw = o.labels ? 64 : 0, W = 380 + lw;
  let body = '';
  rows.forEach((r, j) => {
    const y = 10 + j * (h + gap);
    body += barBody(10, y, 360, h, r.d, { on: asSet(r.on, r.d), on2: r.on2 != null ? asSet(r.on2, r.d) : null });
    if (o.labels && r.lab) body += `<text class="fp-lab" x="${380 + lw / 2}" y="${y + h / 2 + 6}" text-anchor="middle">${r.lab}</text>`;
  });
  return wrapSVG(W, 20 + rows.length * h + (rows.length - 1) * gap, body, o.aria || 'פסים שמחולקים לחלקים שווים');
}
// ישר מספרים מ־0 עד max, מחולק לקטעים של 1/d, עם נקודה
export function fracLine(d, max, mark, o = {}) {
  const W = 440, pad = 34, y = 30, H = o.labelAll ? 84 : 66, sc = (W - 2 * pad) / max;
  const X = v => r1(pad + v * sc);
  let s = `<line class="nl-line" x1="${pad - 14}" y1="${y}" x2="${W - pad + 14}" y2="${y}"/>`;
  for (let k = 0; k <= max * d; k++) {
    const v = k / d, whole = k % d === 0;
    s += `<line class="nl-tick${whole ? ' z' : ''}" x1="${X(v)}" y1="${y - (whole ? 9 : 6)}" x2="${X(v)}" y2="${y + (whole ? 9 : 6)}"/>`;
    if (whole) s += `<text class="nl-lab z" x="${X(v)}" y="${y + 30}" text-anchor="middle">${k / d}</text>`;
    else if (o.labelAll) s += `<text class="fp-small" x="${X(v)}" y="${y + 28}" text-anchor="middle">${k % d}</text><line class="fp-fbar" x1="${X(v) - 6}" y1="${y + 32}" x2="${X(v) + 6}" y2="${y + 32}"/><text class="fp-small" x="${X(v)}" y="${y + 47}" text-anchor="middle">${d}</text>`;
  }
  if (mark != null) s += `<circle class="nl-pt" cx="${X(Q.of(mark).valueOf())}" cy="${y}" r="7"/>`;
  return wrapSVG(W, H, s, o.aria || `ישר מספרים מ־0 עד ${max}, מחולק לקטעים שווים`);
}
// total נקודות ב־groups קבוצות שוות; הקבוצות הראשונות (on) צבועות
export function dotGroups(total, groups, on = 0) {
  const per = total / groups, cols = per <= 4 ? 2 : per <= 9 ? 3 : 4, rows = Math.ceil(per / cols), cell = 22;
  const gw = cols * cell + 14, gh = rows * cell + 14, gap = 10, W = groups * gw + (groups - 1) * gap + 8;
  let s = '';
  for (let k = 0; k < groups; k++) {
    const gx = 4 + k * (gw + gap), lit = k < on;
    s += `<rect class="fp-grp${lit ? ' on' : ''}" x="${gx}" y="4" width="${gw}" height="${gh}" rx="10"/>`;
    for (let i = 0; i < per; i++) s += `<circle class="fp-dot${lit ? ' on' : ''}" cx="${gx + 7 + (i % cols) * cell + cell / 2}" cy="${4 + 7 + Math.floor(i / cols) * cell + cell / 2}" r="7.5"/>`;
  }
  return wrapSVG(W, gh + 8, s, `${total} עיגולים ב־${groups} קבוצות שוות`);
}
// לכמה חלקים באמת חותכים: פיצה, ושוקולד בשורות של קוביות
const PIZZA = [4, 6, 8, 10, 12], CHOC = [4, 6, 8, 10, 12];
const scatter = (n, d) => new Set(shuffle(Array.from({ length: d }, (_, i) => i)).slice(0, n));

/* ======================================================================
   יחידה א · היכרות עם שברים
   ====================================================================== */

/* ---------- שלב 1 · מונה ומכנה   (סרטון: 3/4 מעוגה, 4 חתיכות ו־3 נאכלו) ---------- */
function numDen(level, ctx = {}) {
  const t = kind(ctx, 'nd', level === 1 ? ['which', 'which', 'pic'] : level === 2 ? ['pic', 'story', 'words'] : ['read', 'story', 'meaning']);
  if (t === 'which') {
    const d = rnd(2, 12), n = rnd(1, d - 1), askNum = Math.random() < 0.5;
    return inp({
      prompt: `מה ה${askNum ? 'מונה' : 'מכנה'} של השבר $${fr(n, d)}$?`, label: askNum ? 'המונה:' : 'המכנה:', answer: askNum ? n : d, check: { val: String(askNum ? n : d) },
      known: [{ v: askNum ? d : n, msg: askNum ? 'זה המכנה, המספר שמתחת לקו. המונה הוא המספר שמעל הקו.' : 'זה המונה, המספר שמעל הקו. המכנה הוא המספר שמתחת לקו.' }],
      hints: [askNum ? 'המונה הוא המספר שמעל קו השבר.' : 'המכנה הוא המספר שמתחת לקו השבר.', 'למשל, בשבר ${3/4}$ המונה הוא $3$, והמכנה הוא $4$.'],
      solution: [{ m: fr(n, d) }, { t: `המונה (המספר שמעל הקו) הוא $${n}$, והמכנה (המספר שמתחת לקו) הוא $${d}$.` }, { t: `לכן ה${askNum ? 'מונה' : 'מכנה'} הוא $${askNum ? n : d}$.` }],
    });
  }
  if (t === 'pic') {
    const d = level === 1 ? rnd(2, 8) : rnd(3, 10), n = rnd(1, d - 1), type = pick(['pie', 'bar']);
    return inp({
      prompt: `${type === 'pie' ? 'העוגה העגולה' : 'העוגה המלבנית'} חולקה לחתיכות שוות, והחתיכות הצבועות נאכלו. איזה שבר מתאר את החלק שנאכל?`,
      visual: shape(d, n, { type }), ...counted(n, d), note: NOTE_FRAC, check: { val: `${n}/${d}` },
      known: partKnown(n, d, 'זה החלק שנשאר. השאלה היא איזה חלק נאכל.', 'המכנה הוא מספר כל החתיכות, גם אלה שנאכלו וגם אלה שנשארו.'),
      hints: ['כמה חתיכות שוות יש בסך הכול? זה המכנה, המספר שמתחת לקו השבר.', 'כמה חתיכות צבועות? זה המונה, המספר שמעל קו השבר.', `יש $${d}$ חתיכות, ו־$${n}$ מהן צבועות.`],
      solution: [{ t: `העוגה חולקה ל־$${d}$ חתיכות שוות: זה המכנה. נאכלו $${n}$ חתיכות: זה המונה.` }, { m: fr(n, d) }, { t: `קוראים לזה "${fracWords(n, d)}".` }],
    });
  }
  if (t === 'story') {
    const it = pick([
      { a: 'פיצה חולקה', the: 'מהפיצה', pcs: 'משולשים', eq: 'שווים', of: 'מהם', ds: PIZZA },
      { a: 'עוגה חולקה', the: 'מהעוגה', pcs: 'חתיכות', eq: 'שוות', of: 'מהן' },
      { a: 'חפיסת שוקולד חולקה', the: 'מחפיסת השוקולד', pcs: 'קוביות', eq: 'שוות', of: 'מהן', ds: CHOC },
      { a: 'אבטיח נחתך', the: 'מהאבטיח', pcs: 'פרוסות', eq: 'שוות', of: 'מהן' },
    ]);
    const d = it.ds ? pick(it.ds) : rnd(3, 12), n = rnd(1, d - 1), p = who(), left = level === 3 && Math.random() < 0.5;
    const ans = left ? d - n : n, ate = g(p, 'אכל', 'אכלה');
    return inp({
      prompt: `${it.a} ל־$${d}$ ${it.pcs} ${it.eq}, ו${p.n} ${ate} $${n}$ ${it.of}. איזה חלק ${it.the} ${left ? 'נשאר' : `${p.n} ${ate}`}?`,
      ...counted(ans, d), note: NOTE_FRAC, check: { val: `${ans}/${d}` },
      known: partKnown(ans, d, left ? 'זה החלק שנאכל. השאלה היא איזה חלק נשאר.' : 'זה החלק שנשאר. השאלה היא איזה חלק נאכל.', `המכנה הוא מספר כל ה${it.pcs}, גם מה שנאכל וגם מה שנשאר.`),
      hints: [`לכמה חלקים שווים חילקו? זה המכנה: $${d}$.`, left ? `כמה ${it.pcs} נשארו? $${d} - ${n}$.` : `כמה ${it.pcs} ${p.n} ${ate}? זה המונה.`],
      solution: [{ t: `המכנה הוא מספר החלקים השווים: $${d}$.${left ? ` המונה הוא מספר ה${it.pcs} שנשארו:` : ` המונה הוא מספר החלקים ש${p.n} ${ate}: $${n}$.`}` }, ...(left ? [{ m: `${d} - ${n} = ${d - n}` }] : []), { m: fr(ans, d) }],
    });
  }
  if (t === 'words') {
    const d = rnd(2, 10), n = rnd(1, Math.min(d - 1, 10));
    return inp({
      prompt: `כתבו במספרים את השבר "${fracWords(n, d)}".`, ...counted(n, d), note: NOTE_FRAC, check: { val: `${n}/${d}` },
      known: [{ v: F(d, n), msg: `המספרים התחלפו. המילה "${DEN_WORDS[d][n === 1 ? 0 : 1]}" אומרת מה המכנה, והמכנה נכתב למטה, מתחת לקו.` }],
      hints: [`המילה "${DEN_WORDS[d][n === 1 ? 0 : 1]}" אומרת לכמה חלקים שווים חילקו: ${d === 2 ? 'לשניים' : `ל־$${d}$`}. זה המכנה.`, `כמה חלקים כאלה? זה המונה: $${n}$.`],
      solution: [{ t: `"${fracWords(n, d)}": חילקו ל־$${d}$ חלקים שווים (המכנה), ולקחו $${n}$ מהם (המונה).` }, { m: fr(n, d) }],
    });
  }
  if (t === 'read') {
    let d, n; do { d = rnd(3, 10); n = rnd(2, d - 1); } while (n > 10);
    const right = fracWords(n, d);
    const wrongs = shuffle([fracWords(d, n), d + 1 <= 10 ? fracWords(n, d + 1) : null, d - 1 > n ? fracWords(n, d - 1) : null, n + 1 < d ? fracWords(n + 1, d) : null]);
    const { choices, correct } = choose(right, wrongs);
    return cho({
      prompt: `איך קוראים את השבר $${fr(n, d)}$?`, choices, correct, check: { words: true },
      hints: [`המכנה הוא $${d}$: חילקו ל־$${d}$ חלקים, וכל חלק נקרא "${DEN_WORDS[d][0]}".`, `המונה הוא $${n}$: לקחו $${n}$ חלקים כאלה.`],
      solution: [{ t: `המכנה $${d}$ אומר שכל חלק הוא "${DEN_WORDS[d][0]}". המונה $${n}$ אומר כמה חלקים: ` + `"${right}".` }],
    });
  }
  // meaning
  const d = rnd(3, 9), n = rnd(1, d - 1), askDen = Math.random() < 0.5;
  const right = askDen ? 'לכמה חלקים שווים חילקו את העוגה' : 'כמה חלקים מהעוגה נאכלו';
  const { choices, correct } = choose(right, shuffle([askDen ? 'כמה חלקים מהעוגה נאכלו' : 'לכמה חלקים שווים חילקו את העוגה', 'כמה חלקים מהעוגה נשארו', 'כמה עוגות יש']));
  return cho({
    prompt: `דנה אכלה $${fr(n, d)}$ מהעוגה. מה אומר ה${askDen ? 'מכנה' : 'מונה'}, $${askDen ? d : n}$?`, choices, correct, check: { words: true },
    hints: [askDen ? 'המכנה הוא המספר שמתחת לקו השבר: לכמה חלקים שווים חילקו את השלם.' : 'המונה הוא המספר שמעל קו השבר: כמה חלקים לקחו.', askDen ? 'כאן השלם הוא העוגה. לכמה חלקים שווים חילקו אותה?' : 'כאן השלם הוא העוגה, ו"לקחו" זה "אכלו". כמה חלקים נאכלו?'],
    solution: [{ t: `בשבר $${fr(n, d)}$ המכנה ($${d}$) הוא מספר החלקים השווים שהעוגה חולקה להם, והמונה ($${n}$) הוא מספר החלקים שנאכלו.` }, { t: `לכן ה${askDen ? 'מכנה' : 'מונה'} אומר: ${right}.` }],
  });
}

/* ---------- שלב 2 · איזה חלק מהשלם?   (סרטון: מחומש חתוך ל־5, הורידו 2, נשארו 3/5) ---------- */
function parts(level, ctx = {}) {
  const t = kind(ctx, 'pt', level === 1 ? ['shaded', 'shaded', 'unshaded'] : level === 2 ? ['unshaded', 'left', 'shaded', 'group'] : ['line', 'left', 'group', 'shaded']);
  if (t === 'shaded' || t === 'unshaded') {
    const types = level === 1 ? ['pie', 'bar'] : ['pie', 'bar', 'grid', 'grid'];
    let type = pick(types), d;
    if (type === 'grid') d = pick([4, 6, 8, 9, 10, 12]); else d = level === 1 ? rnd(2, 8) : rnd(3, 10);
    const n = rnd(1, d - 1), on = level === 1 ? n : scatter(n, d), un = t === 'unshaded', ans = un ? d - n : n;
    return inp({
      prompt: `איזה חלק מהצורה ${un ? '**לא** צבוע' : 'צבוע'}?`, visual: shape(d, on, { type }), ...counted(ans, d), note: NOTE_FRAC, check: { val: `${ans}/${d}` },
      known: partKnown(ans, d, un ? 'זה החלק הצבוע. השאלה היא איזה חלק לא צבוע.' : 'זה החלק שלא צבוע. השאלה היא איזה חלק צבוע.', 'המכנה הוא מספר כל החלקים, גם הצבועים וגם אלה שלא צבועים.'),
      hints: [`סופרים את כל החלקים השווים: יש $${d}$. זה המכנה.`, un ? `סופרים את החלקים שלא צבועים: יש $${d - n}$. זה המונה.` : `סופרים את החלקים הצבועים: יש $${n}$. זה המונה.`],
      solution: [{ t: `בצורה יש $${d}$ חלקים שווים, ו־$${ans}$ מהם ${un ? 'לא צבועים' : 'צבועים'}:` }, { m: fr(ans, d) }],
    });
  }
  if (t === 'left') {
    const it = pick([
      { a: 'חתכו מחומש מנייר', the: 'מהמחומש', pcs: 'חתיכות', eq: 'שוות', ds: [5], type: 'poly' },
      { a: 'חתכו פיצה', the: 'מהפיצה', pcs: 'משולשים', eq: 'שווים', ds: level === 3 ? [6, 8, 10] : [4, 6, 8], type: 'pie' },
      { a: 'חתכו עוגה מלבנית', the: 'מהעוגה', pcs: 'חתיכות', eq: 'שוות', type: 'bar' },
      { a: 'שברו חפיסת שוקולד', the: 'מחפיסת השוקולד', pcs: 'קוביות', eq: 'שוות', ds: level === 3 ? [6, 8, 10, 12] : [4, 6, 8], type: 'grid' },
    ]);
    const d = it.ds ? pick(it.ds) : level === 3 ? rnd(6, 10) : rnd(4, 9), k = rnd(1, d - 1);
    const gone = new Set(Array.from({ length: k }, (_, i) => i));
    return inp({
      prompt: `${it.a} ל־$${d}$ ${it.pcs} ${it.eq}, והורידו $${k}$ ${it.pcs}. איזה חלק ${it.the} נשאר?`,
      visual: shape(d, new Set(Array.from({ length: d }, (_, i) => i).filter(i => i >= k)), { gone, type: it.type }),
      ...counted(d - k, d), note: NOTE_FRAC, check: { val: `${d - k}/${d}` },
      known: partKnown(d - k, d, 'זה החלק שהורידו. השאלה היא איזה חלק נשאר.', `המכנה הוא מספר כל ה${it.pcs} שהיו בהתחלה, גם מה שהורידו.`),
      hints: [`בהתחלה היו $${d}$ ${it.pcs}: זה המכנה.`, `כמה נשארו?\n$${d} - ${k} = ${d - k}$\nזה המונה.`],
      solution: [{ t: `היו $${d}$ ${it.pcs} ${it.eq}, והורידו $${k}$. נשארו $${d - k}$ ${it.pcs} מתוך $${d}$:` }, { m: fr(d - k, d) }],
    });
  }
  if (t === 'group') {
    const d = level === 3 ? rnd(7, 15) : rnd(5, 10), n = rnd(2, d - 2);
    const c = pick([{ x: 'סוכריות', a: 'אדומות', b: 'צהובות', of: 'מהן' }, { x: 'גולות', a: 'כחולות', b: 'ירוקות', of: 'מהן' }, { x: 'בלונים', a: 'אדומים', b: 'כחולים', of: 'מהם' }]);
    const askRest = Math.random() < 0.5, ans = askRest ? d - n : n, col = askRest ? c.b : c.a;
    return inp({
      prompt: `בשקית יש $${d}$ ${c.x}: $${n}$ ${c.a} והשאר ${c.b}. איזה חלק מה${c.x} ${col}?`,
      ...counted(ans, d), note: NOTE_FRAC, check: { val: `${ans}/${d}` },
      known: partKnown(ans, d, `זה החלק של ה${c.x} ה${askRest ? c.a : c.b}. השאלה היא על ה${col}.`, `המכנה הוא מספר כל ה${c.x} שבשקית, משני הצבעים.`),
      hints: [`השלם הוא כל ה${c.x}: יש $${d}$. זה המכנה.`, askRest ? `כמה ${c.b}? $${d} - ${n} = ${d - n}$.` : `כמה ${c.a}? $${n}$. זה המונה.`],
      solution: [{ t: `יש $${d}$ ${c.x} בסך הכול, ו־$${ans}$ ${c.of} ${col}:` }, { m: fr(ans, d) }],
    });
  }
  // line: ישר מספרים
  const d = rnd(3, 10), n = rnd(1, d - 1);
  return inp({
    prompt: 'איזה שבר מסומן בנקודה על ישר המספרים?', visual: fracLine(d, 1, F(n, d)), ...counted(n, d), note: NOTE_FRAC, check: { val: `${n}/${d}` },
    known: [{ v: F(n + 1, d), msg: 'סופרים כמה קטעים יש מ־0 עד הנקודה, ולא כמה קווים.' }, { v: F(d - n, d), msg: 'סופרים את הקטעים מ־0 עד הנקודה, ולא מהנקודה עד 1.' }, ...[F(n, d + 1), F(n, d - 1), F(n + 1, d + 1)].map(v => ({ v, msg: 'סופרים קטעים, ולא קווים. המכנה הוא מספר הקטעים שבין 0 ל־1, והמונה הוא מספר הקטעים מ־0 עד הנקודה.' }))],
    hints: [`בין $0$ ל־$1$ יש $${d}$ קטעים שווים, וכל קטע הוא $${fr(1, d)}$.`, `סופרים כמה קטעים יש מ־$0$ עד הנקודה: $${n}$.`],
    solution: [{ svg: fracLine(d, 1, F(n, d), { labelAll: true }) }, { t: `הקטע מ־$0$ עד $1$ מחולק ל־$${d}$ חלקים שווים. הנקודה נמצאת אחרי $${n}$ חלקים:` }, { m: fr(n, d) }],
  });
}

/* ---------- שלב 3 · שברים שווים   (סרטון: 1/2 = 2/4 = 4/8; 3/5 = 21/35; 5/12 = ?/36) ---------- */
function equiv(level, ctx = {}) {
  const t = kind(ctx, 'eq', level === 1 ? ['missNum', 'missNum', 'missDen'] : level === 2 ? ['missDen', 'pick', 'missNum', 'factor'] : ['big', 'pick', 'big', 'missDen']);
  const base = () => { const b = level === 1 ? rnd(2, 6) : rnd(2, 9); return [coprimeTo(b), b]; };
  if (t === 'missNum' || t === 'missDen' || t === 'big') {
    const [a, b] = t === 'big' ? (() => { const bb = rnd(5, 12); return [coprimeTo(bb), bb]; })() : base();
    const k = t === 'big' ? rnd(3, 9) : level === 1 ? rnd(2, 4) : rnd(2, 6), A = a * k, B = b * k;
    const num = t !== 'missDen';
    const pic = level === 1 && num && B <= 16 ? bars([{ d: b, on: a }, { d: B, on: 0 }], { aria: `פס של ${b} חלקים, ומתחתיו פס באותו אורך של ${B} חלקים` }) : null;
    return inp({
      prompt: `השלימו את ה${num ? 'מונה' : 'מכנה'} החסר:\n$${fr(a, b)} = ${num ? fr('?', B) : fr(A, '?')}$`, label: num ? 'המונה:' : 'המכנה:',
      ...(pic ? { visual: pic } : {}), answer: num ? A : B, check: { val: num ? `${a}/${b}*${B}` : `${A}*${b}/${a}` },
      known: num
        ? [{ v: a + B - b, msg: ADD_BOTH_MSG }, { v: a, msg: 'המכנה גדל, ולכן גם המונה צריך לגדול. כופלים אותו באותו מספר.' }, { v: k, msg: `במספר הזה כפלו את המכנה. עכשיו כופלים בו גם את המונה, ${a}.` }]
        : [{ v: b + A - a, msg: ADD_BOTH_MSG }, { v: b, msg: 'המונה גדל, ולכן גם המכנה צריך לגדול. כופלים אותו באותו מספר.' }, { v: k, msg: `במספר הזה כפלו את המונה. עכשיו כופלים בו גם את המכנה, ${b}.` }],
      hints: [num ? `במה כופלים את $${b}$ כדי לקבל $${B}$? ב־$${k}$.` : `במה כופלים את $${a}$ כדי לקבל $${A}$? ב־$${k}$.`, `כדי שהשבר לא ישתנה, כופלים גם את ה${num ? 'מונה' : 'מכנה'} באותו מספר: $${num ? a : b} * ${k}$.`],
      solution: [{ t: num ? `כדי להגיע מ־$${b}$ ל־$${B}$ כופלים את המכנה ב־$${k}$. את המונה כופלים באותו מספר:` : `כדי להגיע מ־$${a}$ ל־$${A}$ כופלים את המונה ב־$${k}$. את המכנה כופלים באותו מספר:` }, { m: `${fr(a, b)} = ${fr(`${a} * ${k}`, `${b} * ${k}`)} = ${fr(A, B)}` }, { ok: `כפלנו מונה ומכנה באותו מספר, ולכן $${fr(a, b)} = ${fr(A, B)}$ ✓` }],
    });
  }
  if (t === 'factor') {
    const [a, b] = base(), k = rnd(2, 9);
    return inp({
      prompt: `כפלו את המונה ואת המכנה של $${fr(a, b)}$ באותו מספר, וקיבלו $${fr(a * k, b * k)}$. באיזה מספר כפלו?`, answer: k, check: { val: `${b * k}/${b}`, noEnd: true },
      known: [{ v: b * k - b, msg: 'זה ההפרש בין המכנים. השאלה היא באיזה מספר כפלו.' }, { v: a * k - a, msg: 'זה ההפרש בין המונים. השאלה היא באיזה מספר כפלו.' }],
      hints: [`במה כופלים את $${b}$ כדי לקבל $${b * k}$?`, `מנסים לכפול ב־$${k}$:\n$${b} * ${k} = ${b * k}$`],
      solution: [{ t: 'בודקים במה כפלו את המכנה, ובמה כפלו את המונה:' }, { m: `${b} * ${k} = ${b * k}` }, { m: `${a} * ${k} = ${a * k}` }, { t: `בשניהם כפלו ב־$${k}$.` }],
    });
  }
  // pick: איזה שבר שווה?
  const [a, b] = base(), k = rnd(2, 5), right = fr(a * k, b * k);
  const cands = [fr(a + k, b + k), fr(a * k, b + k), fr(a, b * k), fr(a * k + 1, b * k), fr(a * k, b * k + 1), fr(a + 1, b + 1)].filter(s => { const [p, q] = s.slice(1, -1).split('/').map(Number); return !F(p, q).eq(F(a, b)); });
  const { choices, correct } = choose(right, shuffle(cands));
  return cho({
    prompt: `איזה מהשברים שווה ל־$${fr(a, b)}$?`, choices, correct, choiceMath: true, check: { eq: F(a, b) },
    hints: ['שבר שווה מקבלים כשכופלים את המונה ואת המכנה באותו מספר.', 'לחבר את אותו מספר למונה ולמכנה זה לא אותו דבר: זה משנה את השבר.'],
    solution: [{ t: `כופלים את המונה ואת המכנה ב־$${k}$:` }, { m: `${fr(a, b)} = ${fr(`${a} * ${k}`, `${b} * ${k}`)} = ${right}` }],
  });
}

/* ---------- שלב 4 · צמצום שברים   (סרטון: 48/64 = 3/4, מחלקים ב־16, או בכמה שלבים) ---------- */
function simplify(level, ctx = {}) {
  const t = kind(ctx, 'sm', level === 1 ? ['one', 'one', 'one'] : level === 2 ? ['two', 'gcd', 'two', 'already'] : ['big', 'big', 'gcd', 'already']);
  const ks = { one: [2, 3, 5], two: [4, 6, 8, 9, 10], big: [8, 12, 14, 15, 16, 18] };
  if (t === 'gcd') {
    let a, b, k; do { const q = rnd(3, 9); a = coprimeTo(q); b = q; k = level === 3 ? pick([6, 8, 9, 12, 14, 16]) : pick([4, 5, 6, 8]); } while (a === 1 && level === 3);
    const A = a * k, B = b * k;
    return inp({
      prompt: `מהו המספר הגדול ביותר שנכנס (בלי שארית) גם ב־$${A}$ וגם ב־$${B}$?`, answer: k, check: { val: String(gcd(A, B)), noEnd: true },
      known: [{ v: 1, msg: 'המספר 1 נכנס בכל מספר. חפשו מספר גדול יותר שנכנס בשניהם.' }, ...Array.from({ length: k - 2 }, (_, i) => i + 2).filter(x => k % x === 0).map(v => ({ v, msg: 'המספר הזה באמת נכנס בשניהם, אבל יש מספר גדול יותר שנכנס בשניהם.' }))],
      hints: [`רושמים את המספרים שנכנסים ב־$${A}$, ובודקים מי מהם נכנס גם ב־$${B}$.`, `מנסים את $${k}$:\n$${A} = ${a} * ${k}$\n$${B} = ${b} * ${k}$`],
      solution: [{ t: `$${k}$ נכנס בשני המספרים בלי שארית:` }, { m: `${A} = ${a} * ${k}` }, { m: `${B} = ${b} * ${k}` }, { t: `ל־$${a}$ ול־$${b}$ אין מספר משותף שנכנס בשניהם (חוץ מ־$1$), ולכן המספר הגדול ביותר שנכנס בשניהם הוא $${k}$.` }],
    });
  }
  if (t === 'already') {
    const mk = () => { const q = rnd(4, 12); return [coprimeTo(q, 2), q]; };
    const [p, q] = mk(), right = fr(p, q);
    const wrongs = [];
    while (wrongs.length < 3) { const [p2, q2] = mk(), k = pick([2, 3, 5]), s = fr(p2 * k, q2 * k); if (!wrongs.includes(s) && s !== right) wrongs.push(s); }
    const { choices, correct } = choose(right, wrongs);
    return cho({
      prompt: 'איזה מהשברים כבר מצומצם עד הסוף?', choices, correct, choiceMath: true, check: { simplest: true },
      hints: ['שבר מצומצם עד הסוף הוא שבר שאין מספר (חוץ מ־1) שנכנס גם במונה וגם במכנה.', 'בדקו כל שבר: האם המונה והמכנה זוגיים? האם שניהם מתחלקים ב־3? ב־5?'],
      solution: [{ t: `ב־$${right}$ אין מספר (חוץ מ־$1$) שנכנס גם ב־$${p}$ וגם ב־$${q}$. את שאר השברים אפשר לצמצם:` }, ...choices.filter(c => c !== right).map(c => { const [x, y] = c.slice(1, -1).split('/').map(Number), gg = gcd(x, y); return { m: `${c} = ${fr(`${x} : ${gg}`, `${y} : ${gg}`)} = ${fr(x / gg, y / gg)}` }; })],
    });
  }
  const q = t === 'one' ? rnd(3, 10) : rnd(3, 9), p = coprimeTo(q), k = pick(ks[t]), A = p * k, B = q * k;
  const steps = [];
  if (t !== 'one') { // גם בכמה שלבים, כמו בסרטון
    let x = A, y = B; const chain = [fr(x, y)];
    for (const dv of [2, 3, 5, 7]) while (x % dv === 0 && y % dv === 0) { x /= dv; y /= dv; chain.push(fr(x, y)); }
    if (chain.length > 2) steps.push({ t: 'אפשר גם בכמה שלבים: מחלקים כל פעם במספר קטן שנכנס בשניהם, עד שאי אפשר יותר:' }, { m: chain.join(' = ') });
  }
  return inp({
    prompt: `צמצמו עד הסוף:\n$${fr(A, B)}$`, label: 'השבר המצומצם:', answer: F(p, q), note: NOTE_FRAC, want: { simplest: 'strict' }, check: { val: `${A}/${B}` },
    known: [{ v: F(p, B), msg: ONLY_NUM_MSG }, { v: F(A, q), msg: ONLY_DEN_MSG }, { v: F(q, p), msg: 'המונה והמכנה התחלפו. המונה נשאר למעלה, והמכנה נשאר למטה.' }],
    hints: [t === 'one' ? `מחפשים מספר שנכנס גם ב־$${A}$ וגם ב־$${B}$.${A % 2 === 0 && B % 2 === 0 ? ' שניהם זוגיים, אז שניהם מתחלקים ב־2.' : ''}` : `מחפשים את המספר הגדול ביותר שנכנס גם ב־$${A}$ וגם ב־$${B}$. אפשר גם לצמצם בכמה שלבים.`, `שניהם מתחלקים ב־$${k}$.`, `$${A} : ${k} = ${p}$\n$${B} : ${k} = ${q}$`],
    solution: [{ t: `המספר הגדול ביותר שנכנס גם ב־$${A}$ וגם ב־$${B}$ הוא $${k}$. מחלקים בו את המונה ואת המכנה:` }, { m: `${fr(A, B)} = ${fr(`${A} : ${k}`, `${B} : ${k}`)} = ${fr(p, q)}` }, ...steps, { ok: `ל־$${p}$ ול־$${q}$ אין מספר משותף (חוץ מ־$1$), אז $${fr(p, q)}$ מצומצם עד הסוף ✓` }],
  });
}

/* ---------- שלב 5 · האם השברים שווים?   (סרטון: 30/45 ו־54/81, שניהם 2/3) ---------- */
function equalPair(level, same) {
  const q = rnd(3, 9), p = coprimeTo(q);
  const ks = level === 1 ? [1, 2, 3, 4] : level === 2 ? [2, 3, 4, 5, 6] : [5, 6, 7, 8, 9, 12, 15];
  let k1, k2; do { k1 = pick(ks); k2 = pick(ks); } while (k1 === k2);
  let p2 = p, q2 = q;
  if (!same) { do { [p2, q2] = pick([[p + 1, q], [p, q + 1], [p - 1, q], [p + 1, q + 1], [p, q - 1]]); } while (p2 < 1 || q2 <= p2 || F(p2, q2).eq(F(p, q))); }
  return { a: [p * k1, q * k1], b: [p2 * k2, q2 * k2], p, q, p2, q2, k1, k2 };
}
function sameValue(level, ctx = {}) {
  const t = kind(ctx, 'sv', level === 1 ? ['yesno', 'pick', 'yesno'] : level === 2 ? ['yesno', 'common', 'pick'] : ['odd', 'yesno', 'common']);
  const showRed = ([x, y]) => { const gg = gcd(x, y); return gg === 1 ? { t: `את $${fr(x, y)}$ אי אפשר לצמצם.` } : { m: `${fr(x, y)} = ${fr(`${x} : ${gg}`, `${y} : ${gg}`)} = ${fr(x / gg, y / gg)}` }; };
  if (t === 'yesno') {
    const same = Math.random() < 0.5, P = equalPair(level, same);
    const yes = 'כן, הם שווים', no = 'לא, הם לא שווים', choices = [yes, no];
    return cho({
      prompt: `האם השברים $${fr(...P.a)}$ ו־$${fr(...P.b)}$ שווים?`, choices, correct: same ? 0 : 1, check: { same: [F(...P.a), F(...P.b)] },
      hints: ['הדרך הפשוטה: מצמצמים את שני השברים עד הסוף, ובודקים אם יצא אותו שבר.', `$${fr(...P.a)}$ מצטמצם ל־$${fr(P.p, P.q)}$.`],
      solution: [{ t: 'מצמצמים את שני השברים עד הסוף:' }, showRed(P.a), showRed(P.b), { t: same ? `שני השברים שווים ל־$${fr(P.p, P.q)}$, ולכן הם שווים.` : `יצאו שני שברים שונים ($${fr(P.p, P.q)}$ ו־$${M(F(P.p2, P.q2))}$), ולכן השברים לא שווים.` }],
    });
  }
  if (t === 'common') {
    const P = equalPair(level, true);
    return inp({
      prompt: `צמצמו את שני השברים עד הסוף. לאיזה שבר מצומצם שניהם שווים?\n$${fr(...P.a)}$ ו־$${fr(...P.b)}$`, label: 'השבר המצומצם:', answer: F(P.p, P.q), note: NOTE_FRAC, want: { simplest: 'strict' }, check: { val: `${P.a[0]}/${P.a[1]}`, also: `${P.b[0]}/${P.b[1]}` },
      known: [P.a, P.b].flatMap(([x, y]) => [{ v: F(P.p, y), msg: ONLY_NUM_MSG }, { v: F(x, P.q), msg: ONLY_DEN_MSG }]),
      hints: [`מה המספר הגדול ביותר שנכנס גם ב־$${P.a[0]}$ וגם ב־$${P.a[1]}$?`, `$${fr(...P.a)}$ מצטמצם ל־$${fr(P.p, P.q)}$. בדקו שגם השבר השני מצטמצם לאותו שבר.`],
      solution: [{ t: 'מחלקים את המונה ואת המכנה באותו מספר, עד שאי אפשר לצמצם יותר:' }, showRed(P.a), showRed(P.b), { ok: `שניהם שווים ל־$${fr(P.p, P.q)}$ ✓` }],
    });
  }
  if (t === 'pick') {
    const q = rnd(3, 9), p = coprimeTo(q), k = level === 1 ? pick([2, 3, 4, 5]) : pick([6, 7, 8, 9, 15]), A = p * k, B = q * k, right = fr(p, q);
    const cands = shuffle([fr(p + 1, q), fr(p, q + 1), q - 1 > p ? fr(p, q - 1) : null, p > 1 ? fr(p - 1, q) : null, fr(p + 1, q + 1)]).filter(s => s && (() => { const [x, y] = s.slice(1, -1).split('/').map(Number); return x < y && !F(x, y).eq(F(p, q)); })());
    const { choices, correct } = choose(right, cands);
    return cho({
      prompt: `לאיזה שבר שווה $${fr(A, B)}$?`, choices, correct, choiceMath: true, check: { eq: F(A, B) },
      hints: [`מצמצמים את $${fr(A, B)}$ עד הסוף.`, `גם $${A}$ וגם $${B}$ מתחלקים ב־$${k}$.`],
      solution: [{ t: `מחלקים את המונה ואת המכנה ב־$${k}$:` }, { m: `${fr(A, B)} = ${fr(`${A} : ${k}`, `${B} : ${k}`)} = ${right}` }],
    });
  }
  // odd: איזה שבר לא שווה לשאר?
  const q = rnd(3, 9), p = coprimeTo(q), ks = shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
  const eqs = ks.slice(0, 3).map(k => fr(p * k, q * k));
  let p2, q2; do { [p2, q2] = pick([[p + 1, q], [p, q + 1], [p + 1, q + 1]]); } while (F(p2, q2).eq(F(p, q)));
  const odd = fr(p2 * ks[3], q2 * ks[3]);
  const { choices, correct } = choose(odd, eqs);
  return cho({
    prompt: 'שלושה מהשברים שווים זה לזה, ואחד לא. איזה שבר לא שווה לשאר?', choices, correct, choiceMath: true, check: { odd: true },
    hints: ['מצמצמים כל שבר עד הסוף.', `שלושה מהם מצטמצמים ל־$${fr(p, q)}$.`],
    solution: [{ t: 'מצמצמים כל אחד מהשברים עד הסוף:' }, ...choices.map(c => { const [x, y] = c.slice(1, -1).split('/').map(Number); return showRed([x, y]); }), { t: `השבר $${odd}$ הוא היחיד שלא שווה ל־$${fr(p, q)}$.` }],
  });
}

/* ---------- שלב 6 · גדול, קטן או שווה?   (סרטון: 21/28 ו־6/9: מצמצמים, מכנה משותף 12, 9/12 > 8/12) ---------- */
const cmpWord = (x, y) => (Q.of(x).valueOf() < Q.of(y).valueOf() ? '<' : Q.of(x).eq(y) ? '=' : '>');
function cmpChoice(A, B) {
  const sA = fr(...A), sB = fr(...B), list = ['<', '>', '='].map(op => `${sA} ${op} ${sB}`);
  return { choices: list, correct: ['<', '>', '='].indexOf(cmpWord(F(...A), F(...B))) };
}
const toDen = (arr, d) => arr.map(([s, v]) => [s, fr(v.n * (d / v.d), d)]).filter(([s, x]) => s !== x).map(([s, x]) => ({ m: `${s} = ${x}` })); // שבר שכבר כתוב עם המכנה הזה לא צריך שורה
function compare(level, ctx = {}) {
  const t = kind(ctx, 'cp', level === 1 ? ['sameDen', 'sameNum', 'sameDen'] : level === 2 ? ['multiple', 'sameNum', 'biggest', 'multiple'] : ['cross', 'order', 'cross', 'equalish']);
  if (t === 'biggest') {
    const d = pick([6, 8, 10, 12]), divs = [2, 3, 4, 5, 6].filter(x => d % x === 0);
    const set = new Map();
    while (set.size < 4) { const b = pick([...divs, d]), a = rnd(1, b - 1); const v = F(a, b); if (![...set.values()].some(u => u.eq(v))) set.set(fr(a, b), v); }
    const arr = [...set.entries()], max = arr.reduce((m, e) => (e[1].valueOf() > m[1].valueOf() ? e : m));
    const choices = shuffle(arr.map(e => e[0]));
    return cho({
      prompt: 'איזה שבר הכי גדול?', choices, correct: choices.indexOf(max[0]), choiceMath: true, check: { max: true },
      hints: [`אפשר לכתוב את כל השברים עם המכנה $${d}$, ואז להשוות את המונים.`, 'כשהמכנים שווים, השבר עם המונה הגדול ביותר הוא הגדול ביותר.'],
      solution: [{ t: `כותבים את כל השברים עם המכנה $${d}$:` }, ...toDen(arr, d), { t: `המונה הגדול ביותר הוא $${max[1].n * (d / max[1].d)}$, ולכן השבר הכי גדול הוא $${max[0]}$.` }],
    });
  }
  if (t === 'order') {
    const d = pick([6, 8, 12]), divs = [2, 3, 4, 6].filter(x => d % x === 0 && x < d);
    const vals = new Map();
    while (vals.size < 3) { const b = pick([...divs, d]), a = rnd(1, b - 1), v = F(a, b); if (![...vals.values()].some(u => u.eq(v))) vals.set(fr(a, b), v); }
    const arr = [...vals.entries()].sort((x, y) => x[1].valueOf() - y[1].valueOf()), right = arr.map(e => e[0]).join(' < ');
    const perms = [[0, 2, 1], [1, 0, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]].map(pp => pp.map(i => arr[i][0]).join(' < '));
    const { choices, correct } = choose(right, shuffle(perms));
    return cho({
      prompt: (([x, y, z]) => `איך מסדרים את השברים $${x}$, $${y}$ ו־$${z}$ מהקטן אל הגדול?`)(shuffle(arr.map(e => e[0]))), choices, correct, choiceMath: true, check: { stmt: true },
      hints: [`כותבים את כל השברים עם אותו מכנה: $${d}$.`, 'כשהמכנים שווים, השבר עם המונה הקטן ביותר הוא הקטן ביותר.'],
      solution: [{ t: `כותבים את כל השברים עם המכנה $${d}$:` }, ...toDen(arr, d), { t: 'עכשיו משווים את המונים:' }, { m: arr.map(([, v]) => v.n * (d / v.d)).join(' < ') }, { t: 'ולכן:' }, { m: right }],
    });
  }
  let A, B, sol;
  if (t === 'sameDen') {
    const d = rnd(3, 12); let a, b; do { a = rnd(1, d - 1); b = rnd(1, d - 1); } while (a === b);
    A = [a, d]; B = [b, d];
    sol = [{ t: `לשני השברים יש אותו מכנה, $${d}$, ולכן כל החלקים באותו גודל. משווים רק את המונים:` }, { m: `${a} ${cmpWord(a, b)} ${b}` }, { t: 'ולכן:' }];
  } else if (t === 'sameNum') {
    const a = level === 1 ? 1 : rnd(1, 5); let b, c; do { b = rnd(a + 1, 12); c = rnd(a + 1, 12); } while (b === c);
    A = [a, b]; B = [a, c];
    sol = [{ t: `המונים שווים ($${a}$). כשמחלקים לחלקים רבים יותר, כל חלק קטן יותר: $${fr(1, Math.max(b, c))}$ קטן מ־$${fr(1, Math.min(b, c))}$.` }, { t: `לכן השבר עם המכנה הגדול יותר ($${Math.max(b, c)}$) הוא הקטן יותר:` }];
  } else {
    let b, c, a, e;
    if (t === 'multiple') { do { b = rnd(2, 6); c = b * rnd(2, 3); a = coprimeTo(b); e = coprimeTo(c); } while (F(a, b).eq(F(e, c))); }
    else if (t === 'cross') { do { [b, c] = pick([[3, 4], [2, 3], [3, 5], [4, 5], [5, 6], [4, 6], [6, 8], [6, 9], [8, 12], [2, 5]]); a = coprimeTo(b); e = coprimeTo(c); } while (F(a, b).eq(F(e, c))); }
    else { // equalish: לפעמים שווים, אחרי צמצום (כמו בסרטון)
      const q = rnd(3, 7), p = coprimeTo(q), k1 = rnd(2, 7), k2 = rnd(2, 7), same = Math.random() < 0.5 && k1 !== k2;
      const q2 = q, p2 = same ? p : (p + 1 < q ? p + 1 : p - 1 || 1);
      A = [p * k1, q * k1]; B = [p2 * k2, q2 * k2];
      const rA = F(...A), rB = F(...B), L = lcm(rA.d, rB.d);
      sol = [{ t: 'קודם מצמצמים את שני השברים:' }, { m: `${fr(...A)} = ${M(rA)}` }, { m: `${fr(...B)} = ${M(rB)}` },
        ...(rA.d === rB.d ? [] : [{ t: `מכנה משותף: $${L}$.` }, { m: `${M(rA)} = ${fr(rA.n * (L / rA.d), L)}` }, { m: `${M(rB)} = ${fr(rB.n * (L / rB.d), L)}` }]),
        { t: 'ולכן:' }];
    }
    if (!A) {
      A = [a, b]; B = [e, c];
      const L = lcm(b, c);
      sol = [{ t: `המכנים שונים, ולכן כותבים את השברים עם אותו מכנה (מכנה משותף). ${b === L || c === L ? `$${Math.min(b, c)}$ נכנס ב־$${L}$, ולכן מספיק לשנות שבר אחד:` : `המספר הקטן ביותר שגם $${b}$ וגם $${c}$ נכנסים בו הוא $${L}$:`}` }, ...[expandLine(a, b, L), expandLine(e, c, L)].filter(Boolean), { t: 'עכשיו משווים את המונים:' }, { m: `${a * (L / b)} ${cmpWord(a * (L / b), e * (L / c))} ${e * (L / c)}` }, { t: 'ולכן:' }];
    }
  }
  const { choices, correct } = cmpChoice(A, B);
  return cho({
    prompt: `איזה סימן מתאים בין $${fr(...A)}$ ל־$${fr(...B)}$?`, choices, correct, choiceMath: true, check: { stmt: true },
    hints: [t === 'sameDen' ? 'כשהמכנים שווים, משווים את המונים.' : t === 'sameNum' ? 'כשהמונים שווים, חושבים על פיצות. מה גדול יותר: משולש מפיצה שחתכו ל־3 משולשים, או משולש מפיצה שחתכו ל־8?' : 'מביאים את שני השברים למכנה משותף, ואז משווים את המונים.', 'הצד הפתוח של הסימן פונה אל המספר הגדול יותר, והחוד אל המספר הקטן יותר.'],
    solution: [...sol, { m: choices[correct] }],
  });
}

/* ---------- שלב 7 · ממספר מעורב לשבר מדומה   (סרטון: 2½ = 5/2, 4⅔ = 14/3, 2¼ = 9/4) ---------- */
function toImproper(level, ctx = {}) {
  const t = kind(ctx, 'ti', level === 1 ? ['count', 'convert', 'which'] : level === 2 ? ['convert', 'num', 'convert', 'which'] : ['convert', 'story', 'convert']);
  const make3 = () => { const d = t === 'story' ? pick([6, 8, 10, 12]) : level === 1 ? rnd(2, 5) : level === 2 ? rnd(2, 9) : rnd(5, 12), w = t === 'story' ? rnd(2, 6) : level === 1 ? rnd(1, 3) : level === 2 ? rnd(2, 6) : rnd(3, 9); return [w, coprimeTo(d), d]; };
  if (t === 'which') {
    const improperQ = Math.random() < 0.5;
    if (improperQ) {
      const d = rnd(2, 9), n = rnd(d + 1, 3 * d), right = fr(n, d);
      const wrongs = shuffle([fr(rnd(1, d - 1), d), fr(rnd(1, 4), rnd(5, 9)), fr(d - 1 > 0 ? d - 1 : 1, d), fr(1, d)]);
      const { choices, correct } = choose(right, wrongs.filter(s => s !== right));
      return cho({
        prompt: 'איזה מהשברים הוא שבר מדומה?', choices, correct, choiceMath: true, check: { improper: true },
        hints: ['בשבר מדומה המונה גדול מהמכנה.', 'שבר כזה גדול מ־1.'],
        solution: [{ t: `ב־$${right}$ המונה ($${n}$) גדול מהמכנה ($${d}$), ולכן זה שבר מדומה. הוא גדול מ־1.` }],
      });
    }
    const [w, n, d] = make3(), right = mixed(w, n, d);
    const { choices, correct } = choose(right, shuffle([fr(w * d + n, d), fr(n, d), String(w + 1), fr(w, d + 1)]));
    return cho({
      prompt: 'איזה מהמספרים הוא מספר מעורב?', choices, correct, choiceMath: true, check: { isMixed: true },
      hints: ['מספר מעורב הוא מספר שלם ושבר יחד, כמו שתיים וחצי.', 'חפשו מספר שכתוב בו קודם מספר שלם, ומיד אחריו שבר.'],
      solution: [{ t: `$${right}$ הוא מספר שלם ($${w}$) ועוד שבר ($${fr(n, d)}$): זה מספר מעורב.` }],
    });
  }
  const [w, n, d] = make3(), N = w * d + n, words = DEN_WORDS[d] ? DEN_WORDS[d][1] : 'חלקים';
  const sol = [{ t: `כל שלם הוא $${fr(d, d)}$, אז $${w}$ שלמים הם $${w * d}$ ${words}:` }, { m: `${w} * ${d} = ${w * d}` }, { t: `ועוד $${n}$: ביחד $${N}$ ${words}.` }, { m: `${mixed(w, n, d)} = ${fr(`${w} * ${d} + ${n}`, d)} = ${fr(N, d)}` }];
  const slips = [{ v: w * d, msg: 'אלה רק החלקים של השלמים. צריך להוסיף גם את המונה של השבר.' }, { v: n, msg: 'זה רק המונה של השבר. צריך להוסיף גם את החלקים של השלמים.' }, { v: w + n, msg: 'קודם כופלים את המספר השלם במכנה, ואחר כך מוסיפים את המונה.' },
    { v: w * n + d, msg: 'כופלים את המספר השלם במכנה, ולא במונה.' }, { v: (w + n) * d, msg: 'קודם כופלים את המספר השלם במכנה, ורק אחר כך מוסיפים את המונה.' }];
  if (t === 'count') {
    return inp({
      prompt: `כמה ${words} יש ב־$${mixed(w, n, d)}$?`, label: `${words}:`, visual: wholes(N, d), answer: N, check: { val: `(${w}+${n}/${d})*${d}`, noEnd: true }, known: slips,
      hints: [`כל עוגה שלמה מחולקת ל־$${d}$ חלקים.`, `$${w}$ עוגות שלמות הן $${w * d}$ חלקים:\n$${w} * ${d} = ${w * d}$\nועוד $${n}$.`],
      solution: sol,
    });
  }
  if (t === 'num') {
    return inp({
      prompt: `כותבים את $${mixed(w, n, d)}$ כשבר מדומה עם המכנה $${d}$. מה יהיה המונה?`, label: 'המונה:', answer: N, check: { val: `(${w}+${n}/${d})*${d}`, noEnd: true }, known: slips,
      hints: ['כופלים את המספר השלם במכנה, ומוסיפים את המונה.', `מחשבים:\n$${w} * ${d} + ${n}$`],
      solution: sol,
    });
  }
  if (t === 'story') {
    const p = who();
    return inp({
      prompt: `במסיבה של ${p.n} אכלו $${w}$ פיצות שלמות ועוד $${fr(n, d)}$ פיצה. כל פיצה הייתה חתוכה ל־$${d}$ משולשים שווים. כמה משולשים אכלו בסך הכול?`, label: 'משולשים:', answer: N, check: { val: `(${w}+${n}/${d})*${d}` },
      known: [{ v: w * d, msg: 'אלה רק המשולשים של הפיצות השלמות. צריך להוסיף גם את מה שאכלו מהפיצה הנוספת.' }, ...slips.slice(2)],
      hints: [`בכל פיצה שלמה יש $${d}$ משולשים.`, `המשולשים של $${w}$ הפיצות השלמות, ועוד $${n}$ משולשים:\n$${w} * ${d} + ${n}$`],
      solution: [{ t: `בכל פיצה $${d}$ משולשים. כמה משולשים יש ב־$${w}$ פיצות שלמות, ועוד $${n}$ משולשים?` }, { m: `${w} * ${d} + ${n} = ${N}` }, { t: `כלומר $${mixed(w, n, d)} = ${fr(N, d)}$.` }],
    });
  }
  return inp({
    prompt: `כתבו את $${mixed(w, n, d)}$ כשבר מדומה.`, label: 'שבר מדומה:', answer: F(N, d), note: NOTE_IMPROPER, want: { form: 'improper' }, check: { val: `${w}+${n}/${d}` },
    known: [...slips.map(k => ({ ...k, v: F(k.v, d) })), { v: F(w * n, d), msg: 'מספר מעורב הוא מספר שלם ועוד שבר, ולא מספר שלם כפול שבר.' }],
    ...(level === 1 ? { visual: wholes(N, d) } : {}),
    hints: ['המכנה לא משתנה. את המונה מקבלים כך: כופלים את המספר השלם במכנה, ומוסיפים את המונה.', `המונה של השבר המדומה:\n$${w} * ${d} + ${n} = ${N}$`],
    solution: sol,
  });
}

/* ---------- שלב 8 · משבר מדומה למספר מעורב   (סרטון: 23/5 = 4⅗, 17/8 = 2⅛, 5/2 = 2½) ---------- */
function toMixed(level, ctx = {}) {
  const t = kind(ctx, 'tm', level === 1 ? ['pic', 'convert', 'pic'] : level === 2 ? ['convert', 'whole', 'convert', 'between'] : ['convert', 'story', 'between', 'convert']);
  const d = t === 'story' ? pick([4, 6, 8]) : level === 1 ? rnd(2, 5) : level === 2 ? rnd(2, 9) : rnd(4, 12), w = t === 'story' ? rnd(2, 6) : level === 1 ? rnd(1, 2) : level === 2 ? rnd(1, 5) : rnd(3, 9), r = coprimeTo(d), N = w * d + r;
  const sol = [{ t: `כמה פעמים $${d}$ נכנס ב־$${N}$? $${w}$ פעמים:` }, { m: `${w} * ${d} = ${w * d}` }, { t: 'השארית:' }, { m: `${N} - ${w * d} = ${r}` }, { t: `כלומר יש $${w}$ שלמים, ועוד $${r}$ חלקים של $${fr(1, d)}$:` }, { m: `${fr(N, d)} = ${mixed(w, r, d)}` }];
  const slips = [{ v: w, msg: 'אלה רק השלמים. מה שנשאר נכתב כשבר, אחרי השלמים.' }, { v: F(r * d + w, d), msg: 'השלמים והשארית התחלפו. קודם כותבים כמה פעמים המכנה נכנס במונה, ומה שנשאר נכתב במונה של השבר.' }, { v: F(w * r + d, r), msg: 'השבר התהפך. מה שנשאר נכתב למעלה, במונה, והמכנה נשאר למטה.' }];
  if (t === 'whole') {
    const W = rnd(2, 9), D = rnd(2, 9);
    return inp({
      prompt: `השבר $${fr(W * D, D)}$ שווה למספר שלם. לאיזה?`, answer: W, check: { val: `${W * D}/${D}` },
      hints: [`כמה פעמים $${D}$ נכנס ב־$${W * D}$?`, `זה תרגיל חילוק:\n$${W * D} : ${D}$`],
      solution: [{ t: `$${D}$ נכנס ב־$${W * D}$ בדיוק $${W}$ פעמים, בלי שארית ($${W} * ${D} = ${W * D}$):` }, { m: `${fr(W * D, D)} = ${W}` }],
    });
  }
  if (t === 'between') {
    const right = `בין $${w}$ ל־$${w + 1}$`;
    const { choices, correct } = choose(right, shuffle([`בין $${w - 1}$ ל־$${w}$`, `בין $${w + 1}$ ל־$${w + 2}$`, `בין $${d}$ ל־$${d + 1}$`, `בין $${r}$ ל־$${r + 1}$`]));
    return cho({
      prompt: `בין אילו שני מספרים שלמים נמצא השבר $${fr(N, d)}$?`, choices, correct, check: { between: F(N, d) },
      hints: [`כתבו את $${fr(N, d)}$ כמספר מעורב.`, `כמספר מעורב:\n$${fr(N, d)} = ${mixed(w, r, d)}$`],
      solution: [...sol, { t: `זה יותר מ־$${w}$ ופחות מ־$${w + 1}$.` }],
    });
  }
  if (t === 'story') {
    const p = who();
    return inp({
      prompt: `במסיבה של ${p.n} אכלו $${N}$ משולשים של פיצה. כל משולש הוא $${fr(1, d)}$ פיצה. כמה פיצות אכלו בסך הכול? כתבו כמספר מעורב.`, label: 'פיצות:', answer: F(N, d), note: NOTE_MIXED, want: { form: 'mixed' }, check: { val: `${N}/${d}` }, known: slips,
      hints: [`$${d}$ משולשים כאלה הם פיצה שלמה. כמה פיצות שלמות אפשר להרכיב מ־$${N}$ משולשים?`, `אפשר להרכיב $${w}$ פיצות שלמות:\n$${w} * ${d} = ${w * d}$\nכמה משולשים נשארים?\n$${N} - ${w * d} = ${r}$`],
      solution: sol,
    });
  }
  return inp({
    prompt: t === 'pic' ? `כל עיגול הוא עוגה שלמה, והחלקים הצבועים הם ביחד $${fr(N, d)}$ עוגה. כתבו את השבר כמספר מעורב.` : `כתבו את $${fr(N, d)}$ כמספר מעורב.`, label: 'מספר מעורב:',
    ...(t === 'pic' ? { visual: wholes(N, d) } : {}), answer: F(N, d), note: NOTE_MIXED, want: { form: 'mixed' }, check: { val: `${N}/${d}` }, known: slips,
    hints: [`כמה פעמים $${d}$ נכנס ב־$${N}$? זה מספר השלמים.`, `$${w} * ${d} = ${w * d}$\nמה נשאר?`, `נשארים:\n$${N} - ${w * d} = ${r}$\nכלומר $${fr(r, d)}$.`],
    solution: sol,
  });
}

/* ---------- שלב 9 · שבר מכמות   (סרטון: שליש מ־48 = 16) ---------- */
function ofQty(level, ctx = {}) {
  const t = kind(ctx, 'oq', level === 1 ? ['unit', 'unit', 'nonunit'] : level === 2 ? ['nonunit', 'story', 'unit', 'time'] : ['rest', 'inverse', 'story', 'time']);
  if (t === 'time') {
    const [what, total, unit, opts] = pick([['שעה', 60, 'דקות', [2, 3, 4, 5, 6, 10, 12]], ['יום', 24, 'שעות', [2, 3, 4, 6, 8, 12]], ['שנה', 12, 'חודשים', [2, 3, 4, 6]], ['מטר', 100, 'סנטימטרים', [2, 4, 5, 10]]]);
    const b = pick(opts), a = level === 2 ? coprimeTo(b) : coprimeTo(b, 1), s = total / b;
    return inp({
      prompt: `כמה ${unit} יש ב־$${fr(a, b)}$ ${what}?`, label: `${unit}:`, answer: a * s, check: { val: `${a}/${b}*${total}` },
      known: [{ v: s, msg: `זה רק חלק אחד. צריך לקחת ${a} חלקים כאלה.` }, { v: total - a * s, msg: `זה מה שחסר כדי להגיע ל־${total}. השאלה היא על החלק עצמו.` }],
      hints: [`ב${what} יש $${total}$ ${unit}.`, `$${fr(1, b)}$ ${what} הם $${s}$ ${unit}:\n$${total} : ${b} = ${s}$`],
      solution: [{ t: `ב${what} יש $${total}$ ${unit}. מחלקים ל־$${b}$ חלקים שווים:` }, { m: `${total} : ${b} = ${s}` }, ...(a > 1 ? [{ t: `לוקחים $${a}$ חלקים כאלה:` }, { m: `${a} * ${s} = ${a * s}` }] : []), { t: `כלומר $${fr(a, b)}$ ${what} הם $${a * s}$ ${unit}.` }],
    });
  }
  const b = level === 1 ? rnd(2, 5) : rnd(2, 8), s = level === 1 ? rnd(2, 5) : t === 'rest' ? rnd(Math.max(2, Math.ceil(16 / b)), Math.floor(40 / b)) : t === 'inverse' ? rnd(Math.max(2, Math.ceil(12 / b)), Math.floor(40 / b)) : t === 'story' ? rnd(Math.max(3, Math.ceil(20 / b)), Math.floor(120 / b)) : rnd(2, 12), T = b * s; // בכיתה עד 40 תלמידים, ובחוג עד 40 ילדים
  const a = t === 'unit' ? 1 : coprimeTo(b), part = a * s;
  const slips = [{ v: s, msg: `זה רק חלק אחד מתוך ${b}. צריך לקחת ${a} חלקים כאלה.` }, { v: F(T * b, a), msg: 'מחלקים במכנה וכופלים במונה, ולא להפך.' }];
  const core = [{ t: `מחלקים את $${T}$ ל־$${b}$ חלקים שווים:` }, { m: `${T} : ${b} = ${s}` }, ...(a > 1 ? [{ t: `$${fr(a, b)}$ זה $${a}$ חלקים כאלה:` }, { m: `${a} * ${s} = ${part}` }] : [])];
  if (t === 'unit' || t === 'nonunit') {
    return inp({
      prompt: `כמה זה $${fr(a, b)}$ מ־$${T}$?`, ...(level === 1 && T <= 24 ? { visual: dotGroups(T, b, a) } : {}), answer: part, check: { val: `${a}/${b}*${T}` },
      known: [...slips, { v: T - part, msg: 'זה מה שנשאר אחרי שלוקחים את החלק. השאלה היא על החלק עצמו.' }],
      hints: [`$${fr(1, b)}$ מ־$${T}$: מחלקים את $${T}$ ל־$${b}$ חלקים שווים.`, `כל חלק הוא:\n$${T} : ${b} = ${s}$${a > 1 ? `\nועכשיו לוקחים $${a}$ חלקים כאלה.` : ''}`],
      solution: [...core, { ok: `$${fr(a, b)}$ מ־$${T}$ זה $${part}$ ✓` }],
    });
  }
  if (t === 'story') {
    const p = who();
    return inp({
      prompt: `ל${p.n} יש $${T}$ שקלים. ${g(p, 'הוא רוצה', 'היא רוצה')} לחסוך $${fr(a, b)}$ מהכסף לטיול. כמה שקלים ${g(p, 'הוא יחסוך', 'היא תחסוך')}?`, label: 'שקלים:', answer: part, check: { val: `${a}/${b}*${T}` },
      known: [...slips, { v: T - part, msg: `זה הכסף שיישאר. השאלה היא כמה שקלים ${g(p, 'הוא יחסוך', 'היא תחסוך')}.` }],
      hints: [`מחלקים את $${T}$ השקלים ל־$${b}$ חלקים שווים.`, `כל חלק הוא $${s}$ שקלים.`],
      solution: [...core, { t: `${p.n} ${g(p, 'יחסוך', 'תחסוך')} $${part}$ שקלים.` }],
    });
  }
  if (t === 'rest') {
    const boys = Math.random() < 0.5;
    return inp({
      prompt: `בכיתה יש $${T}$ תלמידים, ו־$${fr(a, b)}$ מהם ${boys ? 'בנים' : 'בנות'}. כמה ${boys ? 'בנות' : 'בנים'} יש בכיתה?`, answer: T - part, check: { val: `${T}-${a}/${b}*${T}` },
      known: [{ v: part, msg: `זה מספר ה${boys ? 'בנים' : 'בנות'}. השאלה היא כמה ${boys ? 'בנות' : 'בנים'} יש.` }, { v: s, msg: `זה רק חלק אחד מתוך ${b}. קודם מוצאים כמה הם ${a} חלקים כאלה, ואחר כך כמה נשארו.` }],
      hints: [`קודם מחשבים כמה ${boys ? 'בנים' : 'בנות'}: $${fr(a, b)}$ מ־$${T}$.`, `$${fr(a, b)}$ מ־$${T}$ זה $${part}$. כל השאר הם ${boys ? 'בנות' : 'בנים'}.`],
      solution: [...core, { t: `יש $${part}$ ${boys ? 'בנים' : 'בנות'}, ולכן ${boys ? 'בנות' : 'בנים'} יש:` }, { m: `${T} - ${part} = ${T - part}` }],
    });
  }
  // inverse: חלק ידוע, מוצאים את השלם
  const A = level === 3 ? coprimeTo(b) : 1, P = A * s;
  return inp({
    prompt: `היום הגיעו לחוג $${P}$ ילדים, והם $${fr(A, b)}$ מכל הילדים שבחוג. כמה ילדים יש בחוג בסך הכול?`, label: 'ילדים:', answer: T, check: { val: `${P}/${A}*${b}` },
    known: [{ v: s, msg: `זה מספר הילדים בחלק אחד. בכל החוג יש ${b} חלקים כאלה.` }, { v: F(P * A, b), msg: `חישבתם חלק מתוך ${P} הילדים. אבל הם כבר החלק, ומחפשים את כל הילדים שבחוג.` }, { v: P * b, msg: `קודם מוצאים כמה ילדים יש בחלק אחד: מחלקים ב־${A}.` }],
    hints: [A > 1 ? `מחלקים את החוג ל־$${b}$ חלקים שווים. $${A}$ חלקים כאלה הם $${P}$ ילדים. כמה ילדים בחלק אחד?` : `מחלקים את החוג ל־$${b}$ חלקים שווים. חלק אחד הוא $${P}$ ילדים.`, A > 1 ? `$${P} : ${A} = ${s}$\nובכל החוג יש $${b}$ חלקים כאלה.` : `בכל החוג יש $${b}$ חלקים כאלה: $${b} * ${s}$.`],
    solution: [...(A > 1 ? [{ t: `$${P}$ הילדים שהגיעו הם $${A}$ חלקים מתוך $${b}$. לכן בחלק אחד יש:` }, { m: `${P} : ${A} = ${s}` }] : [{ t: `$${P}$ הילדים שהגיעו הם חלק אחד מתוך $${b}$.` }]), { t: `בכל החוג יש $${b}$ חלקים כאלה:` }, { m: `${b} * ${s} = ${T}` }, { ok: `בדיקה: $${fr(A, b)}$ מ־$${T}$ זה $${P}$ ✓` }],
  });
}

/* ======================================================================
   יחידה ב · פעולות חשבון בשברים
   ====================================================================== */
// מתוצאה לא מצומצמת לצורה הפשוטה: צמצום, ואם צריך גם מספר מעורב
function tidy(n, d, o = {}) {
  const S = [], gg = gcd(n, d), q = F(n, d);
  if (d === 1) return [{ m: `${fr(n, 1)} = ${n}` }]; // מכנה 1: זה מספר שלם
  if (gg > 1) { S.push({ t: `אפשר לצמצם: גם המונה וגם המכנה מתחלקים ב־$${gg}$.` }); S.push({ m: `${fr(n, d)} = ${fr(`${n} : ${gg}`, `${d} : ${gg}`)} = ${M(q)}` }); }
  if (big(q) && o.mixed !== false) { S.push({ t: `$${M(q)}$ גדול מ־1. כמספר מעורב:` }); S.push({ m: `${M(q)} = ${MX(q)}` }); }
  return S;
}
const ADD_DEN_MSG = 'לא מחברים את המכנים! קודם מביאים את השברים למכנה משותף, ואז מחברים רק את המונים.';
const SAME_DEN_MSG = 'המכנה לא משתנה: מחברים או מחסרים רק את המונים.';
const SUB_DEN_MSG = 'לא מחסרים את המכנים! קודם מביאים את השברים למכנה משותף, ואז מחסרים רק את המונים.';
const range = (a, b) => new Set(Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i));

/* ---------- שלב 1 · חיבור וחיסור כשהמכנה שווה   (סרטון: 1/4 + 1/4, 2/5 + 1/5, 3/7 − 2/7) ---------- */
function sameDen(level, ctx = {}) {
  const t = kind(ctx, 'sd', level === 1 ? ['add', 'sub', 'add'] : level === 2 ? ['three', 'storyAdd', 'sub', 'add'] : ['oneMinus', 'storyLeft', 'three', 'sub']);
  const d = /^story/.test(t) ? pick([6, 8, 10, 12]) : level === 1 ? rnd(3, 9) : rnd(4, 12); // פיצה חותכים ל־6 עד 12 משולשים
  const opSol = (terms, ops, r) => [
    { t: `ל${terms.length > 2 ? 'כל' : 'שני'} השברים יש אותו מכנה, $${d}$. לכן המכנה נשאר $${d}$, ו${ops.every(o => o === '+') ? 'מחברים' : ops.every(o => o === '-') ? 'מחסרים' : 'מחשבים'} רק את המונים:` },
    { m: `${terms.map((a, i) => (i ? ` ${ops[i - 1]} ` : '') + fr(a, d)).join('')} = ${fr(terms.map((a, i) => (i ? ` ${ops[i - 1]} ` : '') + a).join(''), d)} = ${fr(r, d)}` },
    ...tidy(r, d),
  ];
  if (t === 'add' || t === 'sub') {
    let a, b;
    if (t === 'add') { do { a = rnd(1, d - 1); b = rnd(1, d - 1); } while (a + b > (level === 1 ? d - 1 : d + 3) || a + b === d); }
    else { a = rnd(2, d - 1); b = rnd(1, a - 1); }
    const r = t === 'add' ? a + b : a - b, op = t === 'add' ? '+' : '-';
    return inp({
      prompt: `חשבו:\n$${fr(a, d)} ${op} ${fr(b, d)}$`, ...(level === 1 && t === 'add' ? { visual: bars([{ d, on: a, on2: range(a, a + b) }], { aria: `פס של ${d} חלקים: ${a} חלקים בצבע אחד ו־${b} בצבע אחר` }) } : {}),
      answer: F(r, d), want: { simplest: 'nudge' }, check: { val: `${a}/${d}${op}${b}/${d}` },
      known: t === 'add' ? [{ v: F(a + b, 2 * d), msg: SAME_DEN_MSG }] : [],
      hints: ['כשהמכנים שווים, המכנה נשאר כמו שהוא.', `${t === 'add' ? 'מחברים' : 'מחסרים'} רק את המונים: $${a} ${op} ${b} = ${r}$.`],
      solution: opSol([a, b], [op], r),
    });
  }
  if (t === 'three') {
    let a, b, c; do { a = rnd(1, d - 2); b = rnd(1, d - 2); c = rnd(1, d - 2); } while (a + b + c > (level === 2 ? d : d + 4) || a + b + c === d);
    const r = a + b + c;
    return inp({
      prompt: `חשבו:\n$${fr(a, d)} + ${fr(b, d)} + ${fr(c, d)}$`, answer: F(r, d), want: { simplest: 'nudge' }, check: { val: `${a}/${d}+${b}/${d}+${c}/${d}` },
      known: [{ v: F(r, 3 * d), msg: SAME_DEN_MSG }],
      hints: ['כל המכנים שווים, אז המכנה נשאר.', `מחברים את המונים: $${a} + ${b} + ${c} = ${r}$.`],
      solution: opSol([a, b, c], ['+', '+'], r),
    });
  }
  if (t === 'oneMinus') {
    const a = rnd(1, d - 1);
    return inp({
      prompt: `חשבו:\n$1 - ${fr(a, d)}$`, answer: F(d - a, d), want: { simplest: 'nudge' }, check: { val: `1-${a}/${d}` },
      known: [{ v: F(a, d), msg: 'זה החלק שמחסרים. השאלה היא כמה נשאר מהשלם.' }, ...(a > 1 ? [{ v: F(a - 1, d), msg: `חיסרתם את 1 מהמונה. אבל 1 הוא שלם אחד, כלומר ${d} חלקים מתוך ${d}, וממנו מחסרים ${a} חלקים.` }] : [])],
      hints: [`שלם אחד הוא $${fr(d, d)}$: כל $${d}$ החלקים.`, `עכשיו המכנים שווים, ומחסרים:\n$${fr(d, d)} - ${fr(a, d)}$`],
      solution: [{ t: `שלם אחד הוא $${fr(d, d)}$. עכשיו המכנים שווים:` }, { m: `1 - ${fr(a, d)} = ${fr(d, d)} - ${fr(a, d)} = ${fr(d - a, d)}` }, ...tidy(d - a, d)],
    });
  }
  // סיפור: פיצה
  const p1 = who(), p2 = who(p1);
  let a, b; do { a = rnd(1, d - 2); b = rnd(1, d - 2); } while (a + b >= d);
  const left = t === 'storyLeft', r = left ? d - a - b : a + b;
  return inp({
    prompt: `${p1.n} ${g(p1, 'אכל', 'אכלה')} $${fr(a, d)}$ מהפיצה, ו${p2.n} ${g(p2, 'אכל', 'אכלה')} $${fr(b, d)}$ מהפיצה. ${left ? 'איזה חלק מהפיצה נשאר?' : 'איזה חלק מהפיצה נאכל בסך הכול?'}`,
    answer: F(r, d), want: { simplest: 'nudge' }, check: { val: left ? `1-${a}/${d}-${b}/${d}` : `${a}/${d}+${b}/${d}` },
    known: left ? [{ v: F(a + b, d), msg: 'זה החלק שנאכל. השאלה היא כמה מהפיצה נשאר.' }] : [{ v: F(a + b, 2 * d), msg: SAME_DEN_MSG }],
    hints: [...(left ? [] : ['מחברים את שני החלקים שנאכלו. המכנים שווים, ולכן מחברים רק את המונים.']), `כמה נאכל בסך הכול?\n$${fr(a, d)} + ${fr(b, d)} = ${fr(a + b, d)}$`, ...(left ? [`הפיצה כולה היא $${fr(d, d)}$. כמה נשאר?`] : [])],
    solution: left
      ? [{ t: 'קודם מחשבים כמה נאכל:' }, { m: `${fr(a, d)} + ${fr(b, d)} = ${fr(a + b, d)}` }, { t: `הפיצה כולה היא $${fr(d, d)}$, ולכן נשאר:` }, { m: `${fr(d, d)} - ${fr(a + b, d)} = ${fr(r, d)}` }, ...tidy(r, d)]
      : opSol([a, b], ['+'], r),
  });
}

/* ---------- שלב 2 · מכנה משותף   (סרטון: 8 ו־6: הכפולות 6, 12, 18, 24 ו־8, 16, 24; 2/8 = 6/24, 5/6 = 20/24) ---------- */
const PAIRS = {
  1: [[2, 4], [3, 6], [4, 8], [2, 6], [5, 10], [2, 3], [2, 5], [3, 4]],
  2: [[3, 5], [4, 5], [4, 6], [6, 8], [6, 9], [3, 9], [2, 7], [4, 10]],
  3: [[8, 12], [9, 12], [10, 15], [6, 10], [12, 16], [6, 15], [4, 6, 8], [2, 3, 4], [3, 4, 6]],
};
function multiplesLine(dens, L) {
  const D = Math.max(...dens), mult = [];
  for (let m = D; m <= L; m += D) mult.push(m);
  const others = dens.filter(x => x !== D);
  if (L === D) return [{ t: `המכנה הגדול הוא $${D}$, והוא מתחלק גם ב־$${others.join('$ וגם ב־$')}$. לכן הוא עצמו המכנה המשותף הקטן ביותר: $${L}$.` }];
  return [{ t: `רושמים את הכפולות של המכנה הגדול, $${D}$: $${mult.join(', ')}$.` }, { t: `הכפולה הראשונה שמתחלקת גם ב־$${others.join('$ וגם ב־$')}$ היא $${L}$. זה המכנה המשותף הקטן ביותר.` }];
}
function lcd(level, ctx = {}) {
  const t = kind(ctx, 'lc', level === 1 ? ['find', 'expand', 'find'] : level === 2 ? ['find', 'expand', 'pair'] : ['find', 'pair', 'expand']);
  let dens = pick(t === 'find' ? PAIRS[level] : PAIRS[level].filter(x => x.length === 2));
  dens = shuffle(dens);
  const L = dens.reduce(lcm), nums = dens.map(b => coprimeTo(b));
  if (t === 'find') {
    const prod = dens.reduce((x, y) => x * y, 1), wrongs = [prod, 2 * L].filter(v => v !== L);
    return inp({
      prompt: `מהו המכנה המשותף הקטן ביותר של השברים ${dens.map((b, i) => `$${fr(nums[i], b)}$`).join(dens.length === 3 ? ', ' : ' ו־').replace(/, (\$[^$]*\$)$/, ' ו־$1')}?`,
      label: 'המכנה המשותף:', answer: L, check: { val: String(dens.reduce(lcm)) },
      known: wrongs.map(v => ({ v: F(v), msg: 'זה מכנה משותף, אבל לא הקטן ביותר. חפשו מספר קטן יותר שכל המכנים נכנסים בו.' })),
      hints: [`מחפשים את המספר הקטן ביותר ש־$${dens.slice(0, -1).join('$, $')}$ ו־$${dens[dens.length - 1]}$ נכנסים בו בלי שארית.`, `רושמים את הכפולות של $${Math.max(...dens)}$ ובודקים כל אחת.`],
      solution: multiplesLine(dens, L),
    });
  }
  const [b, d] = dens, [a, c] = nums;
  if (t === 'expand') {
    const target = b === L ? d : b, num = target === b ? a : c;
    return inp({
      prompt: `המכנה המשותף של $${fr(a, b)}$ ו־$${fr(c, d)}$ הוא $${L}$. השלימו:\n$${fr(num, target)} = ${fr('?', L)}$`, label: 'המונה:', answer: num * (L / target), check: { val: `${num}/${target}*${L}` },
      known: [{ v: num + L - target, msg: ADD_BOTH_MSG }, { v: num, msg: 'המכנה גדל, ולכן גם המונה צריך לגדול. כופלים אותו באותו מספר.' }, { v: L / target, msg: `במספר הזה כפלו את המכנה. עכשיו כופלים בו גם את המונה, ${num}.` }],
      hints: [`במה כופלים את $${target}$ כדי לקבל $${L}$? ב־$${L / target}$.`, `כופלים גם את המונה: $${num} * ${L / target}$.`],
      solution: [{ t: `כדי להגיע מ־$${target}$ ל־$${L}$ כופלים ב־$${L / target}$. כופלים ב־$${L / target}$ גם את המונה:` }, expandLine(num, target, L), { ok: `כפלנו את המונה ואת המכנה באותו מספר, אז השבר לא השתנה ✓` }],
    });
  }
  // pair
  const right = `${fr(a * (L / b), L)}, ${fr(c * (L / d), L)}`;
  const wrongs = [`${fr(a, L)}, ${fr(c, L)}`, `${fr(a * (2 * L / b), 2 * L)}, ${fr(c * (2 * L / d), 2 * L)}`, b === L ? `${fr(a, L)}, ${fr(c, L)}` : `${fr(a * (L / b), L)}, ${fr(c, L)}`, `${fr(a * d, L)}, ${fr(c * b, L)}`];
  const { choices, correct } = choose(right, shuffle(wrongs).filter(w => w !== right));
  return cho({
    prompt: `איך כותבים את $${fr(a, b)}$ ואת $${fr(c, d)}$ עם המכנה המשותף הקטן ביותר?`, choices, correct, choiceMath: true, check: { pair: [F(a, b), F(c, d)], L },
    hints: [`המכנה המשותף הקטן ביותר של $${b}$ ו־$${d}$ הוא $${L}$.`, 'כשכופלים את המכנה, חייבים לכפול גם את המונה באותו מספר.'],
    solution: [...multiplesLine([b, d], L), expandLine(a, b, L), expandLine(c, d, L)].filter(Boolean),
  });
}

/* ---------- שלב 3 · חיבור וחיסור כשהמכנים שונים   (סרטון: 1/4 + 1/2, 1/2 + 1/3, 1/2 − 1/3) ---------- */
function twoDens(type) {
  if (type === 'contained') { const b = rnd(2, 6), d = b * (b <= 4 ? rnd(2, 3) : 2); return Math.random() < 0.5 ? [b, d] : [d, b]; }
  if (type === 'coprime') return shuffle(pick([[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [2, 7], [3, 7], [2, 9]]));
  if (type === 'same') { const d = rnd(3, 9); return [d, d]; }
  return shuffle(pick([[4, 6], [6, 8], [6, 9], [8, 12], [9, 12], [4, 10], [10, 15], [6, 10]]));
}
// a/b ± c/d, צעד אחר צעד
function addSteps(a, b, c, d, op) {
  const L = lcm(b, d), A = a * (L / b), C = c * (L / d), R = op === '+' ? A + C : A - C;
  const S = [];
  if (b !== d) {
    S.push({ t: b === L || d === L ? `המכנים שונים. $${Math.min(b, d)}$ נכנס ב־$${L}$, ולכן המכנה המשותף הוא $${L}$, ומשנים רק את אחד השברים:` : `המכנים שונים. המכנה המשותף הקטן ביותר של $${b}$ ו־$${d}$ הוא $${L}$:` });
    [expandLine(a, b, L), expandLine(c, d, L)].filter(Boolean).forEach(x => S.push(x));
    S.push({ t: `עכשיו המכנים שווים, ולכן ${op === '+' ? 'מחברים' : 'מחסרים'} רק את המונים:` });
  } else S.push({ t: `המכנים שווים, ולכן ${op === '+' ? 'מחברים' : 'מחסרים'} רק את המונים:` });
  S.push({ m: `${fr(a, b)} ${op} ${fr(c, d)} = ${fr(A, L)} ${op} ${fr(C, L)} = ${fr(R, L)}`.replace(`${fr(a, b)} ${op} ${fr(c, d)} = ${fr(a, b)} ${op} ${fr(c, d)} = `, `${fr(a, b)} ${op} ${fr(c, d)} = `) });
  return { L, A, C, R, steps: [...S, ...tidy(R, L)] };
}
function diffDen(level, ctx = {}) {
  const t = kind(ctx, 'dd', level === 1 ? ['contained', 'contained', 'containedSub'] : level === 2 ? ['coprime', 'coprimeSub', 'story', 'contained'] : ['lcm', 'lcmSub', 'story', 'coprime']);
  const sub = /Sub$/.test(t) || (t === 'story' && Math.random() < 0.5);
  const type = t === 'story' ? (level === 3 ? 'lcm' : 'coprime') : t.replace('Sub', '');
  let b, d, a, c;
  for (;;) {
    [b, d] = t === 'story' ? shuffle(pick(level === 3 ? [[4, 10], [3, 4], [4, 5], [5, 8]] : [[2, 3], [3, 4], [2, 5], [4, 5]])) : twoDens(type); // מידות של ליטר וקילומטר
    a = coprimeTo(b); c = coprimeTo(d);
    const v = sub ? F(a, b).sub(F(c, d)) : F(a, b).add(F(c, d));
    if (sub ? v.valueOf() > 0 : v.valueOf() < 1) break;
  }
  const op = sub ? '-' : '+', { L, R, steps } = addSteps(a, b, c, d, op), ans = F(R, L);
  const known = !sub ? [{ v: F(a + c, b + d), msg: ADD_DEN_MSG }] : (a - c) * (b - d) > 0 ? [{ v: F(a - c, b - d), msg: SUB_DEN_MSG }] : [];
  if (t === 'story') {
    const p = who();
    const prompt = sub
      ? `פתחו בקבוק שיש בו $${fr(a, b)}$ ליטר מיץ, ו${p.n} ${g(p, 'שתה', 'שתתה')} ממנו $${fr(c, d)}$ ליטר. כמה ליטר מיץ נשאר בבקבוק?`
      : `${p.n} ${g(p, 'הלך', 'הלכה')} $${fr(a, b)}$ ק״מ, ואחר כך עוד $${fr(c, d)}$ ק״מ. כמה ק״מ ${g(p, 'הוא הלך', 'היא הלכה')} בסך הכול?`;
    return inp({
      prompt, label: sub ? 'ליטר:' : 'ק״מ:', answer: ans, want: { simplest: 'nudge' }, check: { val: `${a}/${b}${op}${c}/${d}` }, known,
      hints: [`זה התרגיל $${fr(a, b)} ${op} ${fr(c, d)}$.`, `המכנה המשותף הקטן ביותר של $${b}$ ו־$${d}$ הוא $${L}$.`],
      solution: [{ t: 'התרגיל שמתאים לסיפור:' }, { m: `${fr(a, b)} ${op} ${fr(c, d)}` }, ...steps],
    });
  }
  return inp({
    prompt: `חשבו:\n$${fr(a, b)} ${op} ${fr(c, d)}$`, answer: ans, want: { simplest: 'nudge' }, check: { val: `${a}/${b}${op}${c}/${d}` }, known,
    hints: ['קודם כותבים את שני השברים עם אותו מכנה (מכנה משותף).', `המכנה המשותף הקטן ביותר של $${b}$ ו־$${d}$ הוא $${L}$.`, 'כותבים עם המכנה המשותף:\n' + [b !== L ? `$${fr(a, b)} = ${fr(a * (L / b), L)}$` : '', d !== L ? `$${fr(c, d)} = ${fr(c * (L / d), L)}$` : ''].filter(Boolean).join('\n')],
    solution: steps,
  });
}

/* ---------- שלב 4 · כשהתוצאה גדולה מ־1   (סרטון: 4/9 + 11/12 = 49/36 = 1 13/36) ---------- */
function sumOver1(level, ctx = {}) {
  const t = kind(ctx, 'so', level === 1 ? ['same', 'contained', 'same'] : level === 2 ? ['coprime', 'contained', 'story'] : ['lcm', 'coprime', 'story']);
  const type = t === 'story' ? (level === 3 ? 'lcm' : 'coprime') : t;
  let b, d, a, c, v;
  for (;;) {
    [b, d] = t === 'story' ? shuffle(pick([[2, 3], [3, 4], [3, 8], [2, 4], [4, 8]])) : twoDens(type); // במתכון: חצאים, שלישים, רבעים ושמיניות
    a = coprimeTo(b); c = coprimeTo(d); v = F(a, b).add(F(c, d));
    if (v.valueOf() > 1 && !v.isInt()) break;
  }
  const { L, R, steps } = addSteps(a, b, c, d, '+');
  const base = {
    answer: v, note: NOTE_MIXED, want: { simplest: 'nudge', mixedNudge: true }, check: { val: `${a}/${b}+${c}/${d}` },
    known: [{ v: F(a + c, b + d), msg: b === d ? SAME_DEN_MSG : ADD_DEN_MSG }, { v: v.sub(1), msg: 'זה רק מה שנשאר אחרי השלם. כותבים גם את השלם, לפני השבר.' }],
    hints: [b === d ? 'המכנים שווים: מחברים את המונים.' : `קודם מביאים למכנה משותף: $${L}$.`, `יוצא $${fr(R, L)}$. המונה גדול מהמכנה, אז זה יותר מ־1.`, `כמה פעמים $${M(F(R, L)).includes('/') ? F(R, L).d : L}$ נכנס ב־$${F(R, L).n}$? זה מספר השלמים.`],
  };
  if (t === 'story') {
    return inp({ ...base, prompt: `לעוגה צריך $${fr(a, b)}$ כוס סוכר, ולקרם צריך עוד $${fr(c, d)}$ כוס. כמה כוסות סוכר צריך בסך הכול? כתבו כמספר מעורב.`, label: 'כוסות:', solution: [{ t: 'התרגיל שמתאים לסיפור:' }, { m: `${fr(a, b)} + ${fr(c, d)}` }, ...steps] });
  }
  return inp({ ...base, prompt: `חשבו, וכתבו את התשובה כמספר מעורב:\n$${fr(a, b)} + ${fr(c, d)}$`, solution: steps });
}

/* ---------- שלב 5 · חיבור וחיסור מספרים מעורבים   (סרטון: 2¼ + 1⅝ = 3⅞; 1⅝ + 2 4/8 = 4⅛) ---------- */
function mixedOps(level, ctx = {}) {
  const t = kind(ctx, 'mo', level === 1 ? ['addSame', 'subSame', 'addSame'] : level === 2 ? ['addDiff', 'carry', 'subDiff', 'addSame'] : ['borrow', 'story', 'carry', 'borrow']);
  const isSub = /sub|borrow/i.test(t) || (t === 'story' && Math.random() < 0.5);
  let b, d, a, c, w1, w2, ok;
  do {
    const type = /Same|carry|borrow|story/.test(t) ? (level === 3 && Math.random() < 0.4 && t !== 'story' ? 'contained' : 'same') : Math.random() < 0.5 ? 'contained' : 'coprime';
    [b, d] = t === 'story' ? pick([[3, 3], [4, 4], [5, 5], [8, 8], [10, 10]]) : twoDens(type); a = coprimeTo(b); c = coprimeTo(d); // בסיפור: מידות של ליטר וקילומטר
    w1 = rnd(isSub ? 2 : 1, level === 1 ? 6 : 9); w2 = rnd(1, isSub ? w1 - 1 : (level === 1 ? 6 : 9));
    const fa = F(a, b), fc = F(c, d), sumF = fa.add(fc), res = isSub ? F(w1).add(fa).sub(F(w2).add(fc)) : F(w1).add(fa).add(F(w2).add(fc));
    const carry = sumF.valueOf() > 1, borrow = fa.valueOf() < fc.valueOf();
    ok = !res.isInt() && res.valueOf() > 1 && (isSub ? (t === 'borrow' || t === 'story' ? borrow : !borrow) : (t === 'carry' ? carry : t === 'story' ? true : !carry));
  } while (!ok);
  const fa = F(a, b), fc = F(c, d), ans = isSub ? F(w1).add(fa).sub(F(w2).add(fc)) : F(w1).add(fa).add(F(w2).add(fc));
  const A = mixed(w1, a, b), C = mixed(w2, c, d), op = isSub ? '-' : '+', L = lcm(b, d);
  let sol;
  const borrowNeeded = isSub && fa.valueOf() < fc.valueOf();
  if (borrowNeeded) {
    const N1 = w1 * b + a, N2 = w2 * d + c;
    sol = [{ t: `$${fr(a, b)}$ קטן מ־$${fr(c, d)}$, ולכן אי אפשר לחסר את השברים לחוד. הופכים את שני המספרים לשברים מדומים:` }, { m: `${A} = ${fr(N1, b)}` }, { m: `${C} = ${fr(N2, d)}` }, ...addSteps(N1, b, N2, d, '-').steps];
  } else {
    const W = isSub ? w1 - w2 : w1 + w2, part = addSteps(a, b, c, d, op), fracPart = F(part.R, part.L);
    sol = [{ t: `${isSub ? 'מחסרים' : 'מחברים'} את השלמים לחוד ואת השברים לחוד.` }, { m: `${w1} ${op} ${w2} = ${W}` }, ...part.steps.filter(s => !(s.t && /גדול מ־1/.test(s.t)) && !(s.m && s.m.startsWith(`${M(fracPart)} = ${MX(fracPart)}`)))];
    if (fracPart.valueOf() > 1) {
      const extra = fracPart.sub(1);
      sol.push({ t: 'השברים יחד הם יותר משלם אחד:' }, { m: `${M(fracPart)} = ${MX(fracPart)}` }, { t: `מוסיפים את זה ל־$${W}$ השלמים:` }, { m: `${W} + ${MX(fracPart)} = ${W + 1}${M(extra)}` });
    } else sol.push({ m: `${A} ${op} ${C} = ${MX(ans)}` });
  }
  const known = isSub
    ? [borrowNeeded ? { v: F(w1 - w2).add(fc.sub(fa)), msg: 'השבר הראשון קטן מהשבר השני, ולכן אי אפשר לחסר אותם לחוד. קודם הופכים את שני המספרים לשברים מדומים.' } : null, { v: F(w1 - w2), msg: 'אלה רק השלמים. צריך לחסר גם את השברים.' }]
    : [{ v: F(w1 + w2).add(F(a + c, b + d)), msg: b === d ? SAME_DEN_MSG : ADD_DEN_MSG }, fa.add(fc).valueOf() > 1 ? { v: F(w1 + w2).add(fa.add(fc).sub(1)), msg: 'השברים ביחד הם יותר משלם אחד. את השלם הזה מוסיפים לשאר השלמים.' } : null, { v: F(w1 + w2), msg: 'אלה רק השלמים. צריך לחבר גם את השברים.' }];
  const base = { answer: ans, note: NOTE_MIXED, want: { simplest: 'nudge', mixedNudge: true }, check: { val: `(${w1}+${a}/${b})${op}(${w2}+${c}/${d})` }, known };
  const hints = borrowNeeded
    ? [`$${fr(a, b)}$ קטן מ־$${fr(c, d)}$, ולכן אי אפשר לחסר את השברים לחוד. כדאי להפוך את שני המספרים לשברים מדומים.`, `כשברים מדומים:\n$${A} = ${fr(w1 * b + a, b)}$\n$${C} = ${fr(w2 * d + c, d)}$`]
    : [`${isSub ? 'מחסרים' : 'מחברים'} את השלמים לחוד ואת השברים לחוד.`, b === d ? `השברים: $${fr(a, b)} ${op} ${fr(c, d)}$` : `לשברים צריך מכנה משותף: $${L}$.`];
  if (t === 'story') {
    const p = who(), q = who(p);
    const prompt = isSub
      ? `לטיול לקחו מכל עם $${A}$ ליטר מים, ושתו ממנו $${C}$ ליטר. כמה ליטר מים נשארו במכל?`
      : `${p.n} ${g(p, 'רכב', 'רכבה')} על אופניים $${A}$ ק״מ לבית הספר, ואחר כך $${C}$ ק״מ לבית של ${q.n}. כמה ק״מ ${g(p, 'הוא רכב', 'היא רכבה')} בסך הכול?`;
    return inp({ ...base, prompt, label: isSub ? 'ליטר:' : 'ק״מ:', hints, solution: [{ t: 'התרגיל שמתאים לסיפור:' }, { m: `${A} ${op} ${C}` }, ...sol] });
  }
  return inp({ ...base, prompt: `חשבו, וכתבו את התשובה כמספר מעורב:\n$${A} ${op} ${C}$`, hints, solution: sol });
}

/* ---------- שלב 6 · כפל שבר במספר שלם   (סרטון: 6 * 1/4 = 6/4 = 3/2 = 1½) ---------- */
function wholeTimes(level, ctx = {}) {
  const t = kind(ctx, 'wt', level === 1 ? ['unit', 'nonunit', 'unit'] : level === 2 ? ['nonunit', 'video', 'ofWhole', 'story'] : ['mixed', 'story', 'ofWhole', 'video']);
  const timesSol = (k, a, d) => [{ t: 'כותבים את המספר השלם כשבר שהמכנה שלו 1, וכופלים מונה במונה ומכנה במכנה:' }, { m: `${k} * ${fr(a, d)} = ${fr(k, 1)} * ${fr(a, d)} = ${fr(`${k} * ${a}`, `1 * ${d}`)} = ${fr(k * a, d)}` }, ...tidy(k * a, d)];
  const known = (k, a, d) => [{ v: F(k * a, k * d), msg: 'כופלים רק את המונה במספר השלם. המכנה נשאר כמו שהוא.' }];
  if (t === 'ofWhole') {
    const b = rnd(2, 9), a = coprimeTo(b), T = b * rnd(2, level === 3 ? 12 : 6), first = Math.random() < 0.5;
    return inp({
      prompt: `חשבו:\n$${first ? `${fr(a, b)} * ${T}` : `${T} * ${fr(a, b)}`}$`, answer: F(a * T, b), want: { simplest: 'nudge' }, check: { val: `${a}/${b}*${T}` },
      known: [...known(T, a, b), { v: T / b, msg: `זה רק חלק אחד מתוך ${b}. צריך לקחת ${a} חלקים כאלה.` }],
      hints: [`$${fr(a, b)} * ${T}$ זה $${fr(a, b)}$ מ־$${T}$, כמו שלמדנו ב"שבר מכמות".`, `כל חלק הוא:\n$${T} : ${b} = ${T / b}$${a > 1 ? `\nועכשיו לוקחים $${a}$ חלקים כאלה.` : ''}`],
      solution: [{ t: 'כופלים את המונה במספר השלם, והמכנה נשאר כמו שהוא:' }, { m: `${fr(a, b)} * ${T} = ${fr(`${a} * ${T}`, b)} = ${fr(a * T, b)} = ${(a * T) / b}` }, { t: 'או בדרך של שבר מכמות:' }, { m: `${T} : ${b} = ${T / b}` }, ...(a > 1 ? [{ m: `${a} * ${T / b} = ${(a * T) / b}` }] : [])],
    });
  }
  if (t === 'mixed') {
    const d = rnd(2, 6), n = coprimeTo(d), w = rnd(1, 4), k = rnd(2, 5), N = w * d + n;
    return inp({
      prompt: `חשבו:\n$${k} * ${mixed(w, n, d)}$`, answer: F(k * N, d), want: { simplest: 'nudge' }, check: { val: `${k}*(${w}+${n}/${d})` },
      known: [{ v: F(k * w).add(F(n, d)), msg: 'כפלתם רק את המספר השלם. צריך לכפול גם את השבר.' }, { v: F(w).add(F(k * n, d)), msg: 'כפלתם רק את השבר. צריך לכפול גם את המספר השלם.' }],
      hints: [`קודם הופכים את $${mixed(w, n, d)}$ לשבר מדומה: $${fr(N, d)}$.`, `עכשיו כופלים:\n$${k} * ${fr(N, d)} = ${fr(k * N, d)}$`],
      solution: [{ t: 'הופכים את המספר המעורב לשבר מדומה:' }, { m: `${mixed(w, n, d)} = ${fr(N, d)}` }, ...timesSol(k, N, d), { t: 'דרך אחרת: כופלים לחוד את השלמים ואת השבר, ומחברים:' }, { m: `${k} * ${w} = ${k * w}` }, { m: `${k} * ${fr(n, d)} = ${fr(k * n, d)}` }, { m: `${k * w} + ${fr(k * n, d)} = ${MX(F(k * N, d))}` }],
    });
  }
  let k, a, d;
  if (t === 'unit') { d = rnd(3, 9); k = rnd(2, d - 1); a = 1; }
  else if (t === 'nonunit') { d = rnd(3, 9); a = coprimeTo(d, 2 <= d - 1 ? 2 : 1); k = rnd(2, 5); if (level === 1) while (k * a >= d) { k = 2; if (k * a >= d) { a = 1; } } }
  else if (t === 'video') { d = rnd(2, 6); a = 1; k = rnd(d + 1, 3 * d); if (k % d === 0) k++; }
  else { d = pick([2, 3, 4, 8]); a = coprimeTo(d); k = rnd(2, 6); } // סיפור: כוסות במתכון
  if (t === 'story') {
    return inp({
      prompt: `לכל עוגה צריך $${fr(a, d)}$ כוס שמן. כמה כוסות שמן צריך ל־$${k}$ עוגות?`, label: 'כוסות:', answer: F(k * a, d), want: { simplest: 'nudge' }, check: { val: `${k}*${a}/${d}` }, known: known(k, a, d),
      hints: [`זה התרגיל $${k} * ${fr(a, d)}$.`, `$${k}$ פעמים $${fr(a, d)}$ זה $${fr(k * a, d)}$.`],
      solution: [{ t: 'התרגיל שמתאים לסיפור:' }, { m: `${k} * ${fr(a, d)}` }, ...timesSol(k, a, d)],
    });
  }
  return inp({
    prompt: `חשבו:\n$${k} * ${fr(a, d)}$`, ...(t === 'unit' && level === 1 ? { visual: shape(d, k, { type: 'bar', aria: `פס של ${d} חלקים, ${k} מהם צבועים` }) } : {}),
    answer: F(k * a, d), want: { simplest: 'nudge' }, check: { val: `${k}*${a}/${d}` }, known: known(k, a, d),
    hints: [a === 1 ? `$${k}$ פעמים $${fr(1, d)}$ זה $${k}$ חלקים של $${fr(1, d)}$.` : `כותבים את $${k}$ כשבר: $${fr(k, 1)}$.`, `כופלים רק את המונה:\n$${k} * ${a} = ${k * a}$\nהמכנה נשאר $${d}$.`],
    solution: timesSol(k, a, d),
  });
}

/* ---------- שלב 7 · כפל שברים   (סרטון: ½ * ½ = ¼; ⅔ * ½ = ⅓; צמצום לפני הכפל: 15/21 * 14/5 = 2) ---------- */
function crossSteps(a, b, c, d) {
  const g1 = gcd(a, d), g2 = gcd(c, b);
  if (g1 === 1 && g2 === 1) return [];
  const parts = [];
  if (g1 > 1) parts.push(`$${a}$ ו־$${d}$ מתחלקים ב־$${g1}$`);
  if (g2 > 1) parts.push(`$${c}$ ו־$${b}$ מתחלקים ב־$${g2}$`);
  const A = a / g1, D = d / g1, C = c / g2, B = b / g2;
  return [{ t: `אפשר גם לצמצם לפני שכופלים, כמו בסרטון: ${parts.join(', ו־')}:` }, { m: `${fr(a, b)} * ${fr(c, d)} = ${fr(`${A} * ${C}`, `${B} * ${D}`)} = ${M(F(A * C, B * D))}` }];
}
function fracTimes(level, ctx = {}) {
  const t = kind(ctx, 'fm', level === 1 ? ['basic', 'half', 'basic'] : level === 2 ? ['cancel', 'half', 'basic', 'story'] : ['bigCancel', 'mixed', 'story', 'cancel']);
  const mulSol = (a, b, c, d) => [{ t: 'כופלים מונה במונה ומכנה במכנה:' }, { m: `${fr(a, b)} * ${fr(c, d)} = ${fr(`${a} * ${c}`, `${b} * ${d}`)} = ${fr(a * c, b * d)}` }, ...tidy(a * c, b * d), ...crossSteps(a, b, c, d)];
  const slips = (a, b, c, d) => [{ v: F(a * d, b * c), msg: 'בכפל לא הופכים את השבר השני. כופלים מונה במונה ומכנה במכנה.' }, b === d ? { v: F(a * c, b), msg: 'בכפל כופלים גם את המכנים.' } : null, { v: F(a, b).add(F(c, d)), msg: 'זה חיבור, וכאן צריך לכפול. כופלים מונה במונה ומכנה במכנה.' }, { v: F(a + c, b + d), msg: 'חיברתם את המונים ואת המכנים. צריך לכפול אותם.' }];
  if (t === 'half') {
    const k = pick([2, 2, 3, 4]), b = rnd(2, 9), a = coprimeTo(b), word = { 2: 'חצי', 3: 'שליש', 4: 'רבע' }[k];
    return inp({
      prompt: `כמה זה ${word} מ־$${fr(a, b)}$?`, answer: F(a, k * b), want: { simplest: 'nudge' }, check: { val: `${a}/${b}/${k}` },
      known: [{ v: F(a * k, b), msg: `כפלתם ב־${k}, ויצא מספר גדול יותר. ${word} מהמספר הוא פחות מהמספר עצמו.` }, F(a, b).valueOf() > 1 / k ? { v: F(a, b).sub(F(1, k)), msg: `חיסרתם ${word}. השאלה היא כמה זה ${word} מהמספר, וזה כפל.` } : null],
      hints: [`כדי למצוא ${word} ממספר, כופלים אותו ב־$${fr(1, k)}$.`, `התרגיל הוא:\n$${fr(1, k)} * ${fr(a, b)}$`],
      solution: [{ t: `${word} מ־$${fr(a, b)}$ זה $${fr(1, k)} * ${fr(a, b)}$.` }, ...mulSol(1, k, a, b)],
    });
  }
  if (t === 'mixed') {
    const d = rnd(2, 5), n = coprimeTo(d), w = rnd(1, 3), N = w * d + n, bb = rnd(2, 9), aa = coprimeTo(bb);
    return inp({
      prompt: `חשבו:\n$${mixed(w, n, d)} * ${fr(aa, bb)}$`, answer: F(N * aa, d * bb), want: { simplest: 'nudge' }, check: { val: `(${w}+${n}/${d})*${aa}/${bb}` },
      known: [{ v: F(w).add(F(n * aa, d * bb)), msg: 'כפלתם רק את השבר. קודם הופכים את המספר המעורב לשבר מדומה, ואז כופלים.' }, ...slips(N, d, aa, bb)],
      hints: [`קודם הופכים את $${mixed(w, n, d)}$ לשבר מדומה: $${fr(N, d)}$.`, `עכשיו כופלים:\n$${fr(N, d)} * ${fr(aa, bb)}$`],
      solution: [{ t: 'קודם הופכים את המספר המעורב לשבר מדומה:' }, { m: `${mixed(w, n, d)} = ${fr(N, d)}` }, ...mulSol(N, d, aa, bb)],
    });
  }
  let a, b, c, d;
  const cake = t === 'story' && Math.random() < 0.5;
  if (t === 'basic' || t === 'story') {
    do { b = cake ? pick([2, 3, 4, 6, 8]) : rnd(2, 9); d = cake ? pick([2, 3, 4]) : rnd(2, 9); a = coprimeTo(b); c = coprimeTo(d); } while ((t === 'basic' || level === 2) && (gcd(a, d) > 1 || gcd(c, b) > 1));
  } else if (t === 'cancel') {
    do { b = rnd(2, 9); d = rnd(2, 9); a = coprimeTo(b); c = coprimeTo(d); } while (gcd(a, d) === 1 && gcd(c, b) === 1);
  } else { // bigCancel
    for (;;) {
      const m = rnd(2, 7), n = rnd(2, 7), u = rnd(1, 4), v = rnd(1, 4), s = rnd(1, 4), w = rnd(1, 5);
      a = u * m; d = w * m; c = s * n; b = v * n;
      if (gcd(a, b) === 1 && gcd(c, d) === 1 && Math.max(a, b, c, d) <= 30 && a !== b && c !== d) break;
    }
  }
  if (t === 'story') {
    const p = who(), of = `$${fr(c, d)}$ מתוך $${fr(a, b)}$`;
    return inp({
      prompt: cake
        ? `בקופסה יש $${fr(a, b)}$ עוגה. ${p.n} ${g(p, 'אכל', 'אכלה')} $${fr(c, d)}$ ממה שיש בקופסה. איזה חלק מעוגה שלמה ${g(p, 'הוא אכל', 'היא אכלה')}?`
        : `ב־$${fr(a, b)}$ מהגינה יש פרחים, וב־$${fr(c, d)}$ מהחלק הזה הפרחים אדומים. באיזה חלק מכל הגינה יש פרחים אדומים?`,
      answer: F(a * c, b * d), want: { simplest: 'nudge' }, check: { val: `${a}/${b}*${c}/${d}` }, known: slips(a, b, c, d),
      hints: [`מחפשים כמה זה ${of}.`, `כמה זה ${of}? כופלים:\n$${fr(c, d)} * ${fr(a, b)}$`],
      solution: [{ t: `${cake ? `${p.n} ${g(p, 'אכל', 'אכלה')} ${of} עוגה.` : `הפרחים האדומים הם ב־${of} מהגינה.`} כדי לחשב כמה זה, כופלים.` }, ...mulSol(c, d, a, b)],
    });
  }
  return inp({
    prompt: `חשבו:\n$${fr(a, b)} * ${fr(c, d)}$`, answer: F(a * c, b * d), want: { simplest: 'nudge' }, check: { val: `${a}/${b}*${c}/${d}` }, known: slips(a, b, c, d),
    hints: ['כופלים מונה במונה ומכנה במכנה. בכפל לא צריך מכנה משותף.', `כלומר:\n$${fr(`${a} * ${c}`, `${b} * ${d}`)}$`, ...(gcd(a, d) > 1 || gcd(c, b) > 1 ? ['אפשר לצמצם לפני שכופלים, ואז המספרים קטנים יותר.'] : [])],
    solution: mulSol(a, b, c, d),
  });
}

/* ---------- שלב 8 · חילוק שברים   (סרטון: לחלק בשבר זה לכפול בהופכי; 7/8 : 1/4 = 7/2; 2 : 1/3 = 6) ---------- */
function fracDiv(level, ctx = {}) {
  const t = kind(ctx, 'dv', level === 1 ? ['recip', 'wholeByUnit', 'recip'] : level === 2 ? ['fracByFrac', 'fracByWhole', 'wholeByFrac', 'wholeByUnit'] : ['mixed', 'story', 'fracByFrac', 'wholeByFrac']);
  const RECIP = 'במקום לחלק בשבר, כופלים בהופכי שלו. ההופכי הוא השבר שמקבלים כשמחליפים בין המונה למכנה.';
  const divSol = (a, b, c, d) => [{ t: `במקום לחלק ב־$${fr(c, d)}$, כופלים בהופכי שלו. מחליפים בין המונה למכנה, וההופכי הוא $${fr(d, c)}$:` }, { m: `${fr(a, b)} : ${fr(c, d)} = ${fr(a, b)} * ${fr(d, c)} = ${fr(`${a} * ${d}`, `${b} * ${c}`)} = ${fr(a * d, b * c)}` }, ...tidy(a * d, b * c), ...crossSteps(a, b, d, c)];
  const noFlip = (a, b, c, d) => [{ v: F(a * c, b * d), msg: 'בחילוק לא כופלים בשבר עצמו, אלא בהופכי שלו: קודם מחליפים בו בין המונה למכנה.' }, { v: F(b * c, a * d), msg: 'הופכים את השבר השני, זה שמחלקים בו. המספר הראשון נשאר כמו שהוא.' }];
  if (t === 'recip') {
    const form = level === 1 ? pick(['frac', 'frac', 'whole']) : pick(['frac', 'mixed']);
    if (form === 'whole') {
      const k = rnd(2, 12);
      return inp({ prompt: `מה ההופכי של $${k}$?`, answer: F(1, k), note: NOTE_FRAC, check: { val: `1/${k}` }, known: [{ v: k, msg: 'זה אותו מספר. קודם כותבים אותו כשבר שהמכנה שלו 1, ואז מחליפים בין המונה למכנה.' }], hints: [`כותבים את $${k}$ כשבר: $${fr(k, 1)}$.`, 'כדי למצוא את ההופכי, מחליפים בין המונה למכנה.'], solution: [{ t: 'כותבים את המספר השלם כשבר שהמכנה שלו הוא $1$:' }, { m: `${k} = ${fr(k, 1)}` }, { t: 'מחליפים בין המונה למכנה, וזה ההופכי:' }, { m: fr(1, k) }, { ok: `בדיקה: $${k} * ${fr(1, k)} = 1$ ✓` }] });
    }
    if (form === 'mixed') {
      const d = rnd(2, 7), n = coprimeTo(d), w = rnd(1, 4), N = w * d + n;
      return inp({ prompt: `מה ההופכי של $${mixed(w, n, d)}$?`, answer: F(d, N), note: NOTE_FRAC, check: { val: `1/(${w}+${n}/${d})` }, known: [{ v: F(N, d), msg: 'זה אותו מספר, כתוב כשבר מדומה. עכשיו מחליפים בו בין המונה למכנה.' }, { v: F(w).add(F(d, n)), msg: 'הפכתם רק את השבר. קודם כותבים את כל המספר כשבר מדומה, ואז מחליפים בין המונה למכנה.' }], hints: ['קודם כותבים את המספר המעורב כשבר מדומה.', `$${mixed(w, n, d)} = ${fr(N, d)}$\nעכשיו מחליפים בין המונה למכנה.`], solution: [{ t: 'כותבים את המספר המעורב כשבר מדומה:' }, { m: `${mixed(w, n, d)} = ${fr(N, d)}` }, { t: 'מחליפים בין המונה למכנה, וזה ההופכי:' }, { m: fr(d, N) }] });
    }
    const b = rnd(2, 12), a = coprimeTo(b);
    return inp({ prompt: `מה ההופכי של $${fr(a, b)}$?`, answer: F(b, a), check: { val: `${b}/${a}` }, known: [{ v: F(a, b), msg: 'זה אותו שבר. בהופכי, המונה והמכנה מתחלפים.' }], hints: ['כדי למצוא את ההופכי של שבר, מחליפים בין המונה למכנה.', `המונה החדש הוא $${b}$. מה המכנה החדש?`], solution: [{ t: 'מחליפים בין המונה למכנה, וזה ההופכי:' }, { m: `${fr(a, b)} \u2192 ${fr(b, a)}` }, ...(a === 1 ? [{ t: `$${fr(b, 1)}$ הוא המספר השלם $${b}$.` }] : b > a ? [{ t: `אפשר לכתוב את זה גם כמספר מעורב: $${MX(F(b, a))}$.` }] : []), { ok: `בדיקה: $${fr(a, b)} * ${fr(b, a)} = 1$ ✓` }] });
  }
  if (t === 'wholeByUnit') {
    const d = rnd(2, level === 1 ? 4 : 8), k = rnd(2, level === 1 ? 3 : 6);
    return inp({
      prompt: `חשבו:\n$${k} : ${fr(1, d)}$`, ...(level === 1 ? { visual: wholes(k * d, d, { aria: `${k} עיגולים, כל אחד מחולק ל־${d} חלקים` }) } : {}), answer: k * d, check: { val: `${k}/(1/${d})` },
      known: [{ v: F(k, d), msg: 'בחילוק לא כופלים בשבר עצמו, אלא בהופכי שלו. חשבו כמה חלקים כאלה יש בכל שלם.' }, { v: d, msg: `זה מספר החלקים בשלם אחד. כאן יש ${k} שלמים.` }],
      hints: [`השאלה היא: כמה פעמים $${fr(1, d)}$ נכנס ב־$${k}$?`, `בכל שלם יש $${d}$ חלקים של $${fr(1, d)}$.`],
      solution: [{ t: `בכל שלם יש $${d}$ חלקים של $${fr(1, d)}$, אז ב־$${k}$ שלמים יש $${k * d}$ חלקים כאלה:` }, { m: `${k} * ${d} = ${k * d}` }, { t: 'ובדרך של ההופכי:' }, { m: `${k} : ${fr(1, d)} = ${k} * ${fr(d, 1)} = ${k * d}` }],
    });
  }
  let a, b, c, d;
  if (t === 'fracByWhole') {
    b = rnd(2, 9); a = coprimeTo(b); const k = rnd(2, 6);
    return inp({
      prompt: `חשבו:\n$${fr(a, b)} : ${k}$`, answer: F(a, b * k), want: { simplest: 'nudge' }, check: { val: `${a}/${b}/${k}` }, known: [{ v: F(a * k, b), msg: 'בחילוק לא כופלים במספר, אלא בהופכי שלו.' }, { v: F(b, a * k), msg: 'הופכים את המספר השני, זה שמחלקים בו. השבר הראשון נשאר כמו שהוא.' }, { v: F(b * k, a), msg: 'הופכים את המספר השני, זה שמחלקים בו. השבר הראשון נשאר כמו שהוא.' }],
      hints: [`$${k}$ זה $${fr(k, 1)}$, וההופכי שלו הוא $${fr(1, k)}$.`, `כופלים בהופכי:\n$${fr(a, b)} * ${fr(1, k)}$`],
      solution: [{ t: 'קודם כותבים את המספר השלם כשבר שהמכנה שלו 1:' }, { m: `${k} = ${fr(k, 1)}` }, ...divSol(a, b, k, 1)],
    });
  }
  if (t === 'wholeByFrac' || t === 'story') {
    if (t === 'story') [c, d] = pick([[1, 2], [1, 4], [3, 4], [2, 3], [2, 5], [3, 5], [3, 10]]); // מידות של ליטר ומטר
    else { d = rnd(2, 9); c = coprimeTo(d, 2 <= d - 1 ? 2 : 1); }
    const k = c * rnd(1, 4) * pick([1, 1, 2]);
    if (t === 'story') {
      const juice = Math.random() < 0.5, K = c * rnd(1, 4), ansS = F(K * d, c);
      return inp({
        prompt: juice ? `במכל יש $${K}$ ליטר מיץ. ממלאים ממנו בקבוקים של $${fr(c, d)}$ ליטר. כמה בקבוקים אפשר למלא?` : `חבל באורך $${K}$ מטר חותכים לחתיכות של $${fr(c, d)}$ מטר. כמה חתיכות יוצאות?`,
        label: juice ? 'בקבוקים:' : 'חתיכות:', answer: ansS, want: { simplest: 'nudge' }, check: { val: `${K}/(${c}/${d})` }, known: noFlip(K, 1, c, d),
        hints: [`זה התרגיל $${K} : ${fr(c, d)}$: כמה פעמים $${fr(c, d)}$ נכנס ב־$${K}$?`, `במקום לחלק, כופלים בהופכי:\n$${K} : ${fr(c, d)} = ${K} * ${fr(d, c)}$`],
        solution: [{ t: `בודקים כמה פעמים $${fr(c, d)}$ נכנס ב־$${K}$:` }, { m: `${K} : ${fr(c, d)}` }, ...divSol(K, 1, c, d).map(s => (s.m ? { m: s.m.replaceAll(fr(K, 1), String(K)) } : s))],
      });
    }
    return inp({
      prompt: `חשבו:\n$${k} : ${fr(c, d)}$`, answer: F(k * d, c), want: { simplest: 'nudge' }, check: { val: `${k}/(${c}/${d})` }, known: noFlip(k, 1, c, d),
      hints: [RECIP, `כופלים בהופכי:\n$${k} * ${fr(d, c)}$`],
      solution: [{ t: 'קודם כותבים את המספר השלם כשבר שהמכנה שלו 1:' }, { m: `${k} = ${fr(k, 1)}` }, ...divSol(k, 1, c, d)],
    });
  }
  if (t === 'mixed') {
    for (;;) { const dd = rnd(2, 6), n = coprimeTo(dd), w = rnd(1, 3), N = w * dd + n, D = rnd(2, 10), C = coprimeTo(D); if (F(N, dd).div(F(C, D)).valueOf() < 20) { a = N; b = dd; c = C; d = D; var W = w, Nn = n; break; } }
    return inp({
      prompt: `חשבו:\n$${mixed(W, Nn, b)} : ${fr(c, d)}$`, answer: F(a * d, b * c), want: { simplest: 'nudge' }, check: { val: `(${W}+${Nn}/${b})/(${c}/${d})` }, known: noFlip(a, b, c, d),
      hints: [`קודם הופכים את $${mixed(W, Nn, b)}$ לשבר מדומה: $${fr(a, b)}$.`, RECIP],
      solution: [{ t: 'קודם הופכים את המספר המעורב לשבר מדומה:' }, { m: `${mixed(W, Nn, b)} = ${fr(a, b)}` }, ...divSol(a, b, c, d)],
    });
  }
  // fracByFrac
  do { b = rnd(2, 9); d = rnd(2, 9); a = coprimeTo(b); c = coprimeTo(d); } while (F(a, b).eq(F(c, d)));
  return inp({
    prompt: `חשבו:\n$${fr(a, b)} : ${fr(c, d)}$`, answer: F(a * d, b * c), want: { simplest: 'nudge' }, check: { val: `(${a}/${b})/(${c}/${d})` }, known: noFlip(a, b, c, d),
    hints: [RECIP, `ההופכי של $${fr(c, d)}$ הוא $${fr(d, c)}$.`, `כופלים בהופכי:\n$${fr(a, b)} * ${fr(d, c)}$`],
    solution: divSol(a, b, c, d),
  });
}

/* ======================================================================
   ייצוא
   ====================================================================== */
// "1 חלקים" ← "חלק אחד", וכדומה
const FRAC_ONE = { חצאים: 'חצי אחד', שלישים: 'שליש אחד', רבעים: 'רבע אחד', חמישיות: 'חמישית אחת', שישיות: 'שישית אחת', שביעיות: 'שביעית אחת', שמיניות: 'שמינית אחת', תשיעיות: 'תשיעית אחת', עשיריות: 'עשירית אחת' };
const ONE = [
  [/נשארו \$1\$ משולשים/g, 'נשאר משולש אחד'], [/נשארו \$1\$ (חתיכות|קוביות|פרוסות)/g, (_, w) => `נשארה ${{ חתיכות: 'חתיכה', קוביות: 'קובייה', פרוסות: 'פרוסה' }[w]} אחת`],
  [/\$1\$ ליטר/g, 'ליטר אחד'], [/\$1\$ מטר/g, 'מטר אחד'],
  [/ו־\$1\$ מהם צבועים/g, 'ואחד מהם צבוע'], [/ו־\$1\$ מהם לא צבועים/g, 'ואחד מהם לא צבוע'], [/ו־\$1\$ מהן צבועות/g, 'ואחת מהן צבועה'],
  [/ו־\$1\$ מהם/g, 'ואחד מהם'], [/ו־\$1\$ מהן/g, 'ואחת מהן'], [/\$1\$ מהם/g, 'אחד מהם'], [/\$1\$ מהן/g, 'אחת מהן'],
  [/נאכלו \$1\$ חתיכות/g, 'נאכלה חתיכה אחת'], [/\$1\$ פעמים/g, 'פעם אחת'], [/\$1\$ שלמים הם/g, 'שלם אחד הוא'], [/\$1\$ שלמים/g, 'שלם אחד'],
  [/\$1\$ עוגות שלמות הן/g, 'עוגה שלמה אחת היא'], [/\$1\$ עוגות/g, 'עוגה אחת'], [/\$1\$ פיצות שלמות/g, 'פיצה שלמה אחת'],
  [/\$1\$ חלקים/g, 'חלק אחד'], [/\$1\$ חתיכות/g, 'חתיכה אחת'], [/\$1\$ משולשים/g, 'משולש אחד'], [/\$1\$ קוביות/g, 'קובייה אחת'], [/\$1\$ פרוסות/g, 'פרוסה אחת'],
  [/\$1\$ (חצאים|שלישים|רבעים|חמישיות|שישיות|שביעיות|שמיניות|תשיעיות|עשיריות)/g, (_, w) => FRAC_ONE[w]],
];
function fixOne(ex) {
  const f = s => (typeof s === 'string' ? ONE.reduce((t, [re, to]) => t.replace(re, to), s) : s);
  ex.prompt = f(ex.prompt); ex.label = f(ex.label);
  ex.hints = ex.hints.map(f);
  ex.solution = ex.solution.map(st => ({ ...st, t: f(st.t), ok: f(st.ok) }));
  if (ex.choices && !ex.choiceMath) ex.choices = ex.choices.map(f);
  return ex;
}
const wrapAll = o => Object.fromEntries(Object.entries(o).map(([k, fn]) => [k, (level, ctx) => fixOne(fn(level, ctx))]));
export const GEN_A = wrapAll({ numDen, parts, equiv, simplify, sameValue, compare, toImproper, toMixed, ofQty });
export const TEST_PLAN_A = [['numDen', 2], ['parts', 3], ['equiv', 2], ['simplify', 3], ['sameValue', 2], ['compare', 3], ['toImproper', 2], ['toMixed', 3], ['ofQty', 2], ['ofQty', 3]];
export const GEN_B = wrapAll({ sameDen, lcd, diffDen, sumOver1, mixedOps, wholeTimes, fracTimes, fracDiv });
export const TEST_PLAN_B = [['sameDen', 2], ['lcd', 2], ['diffDen', 3], ['sumOver1', 2], ['mixedOps', 3], ['wholeTimes', 2], ['fracTimes', 3], ['fracDiv', 2], ['diffDen', 2], ['fracDiv', 3]];

/* ======================================================================
   הסברים קצרים מתחת לסרטונים: מה שצריך לתרגול, ומה שהסרטון לא אומר או אומר בדרך ארוכה.
   בשלבים שהסרטון ומשפט הפתיחה כבר אומרים הכול אין הסבר (א׳ 5, ב׳ 4).
   ====================================================================== */
const LESSON_A = {
  numDen: [
    { svg: shape(4, 3, { type: 'pie', aria: 'עוגה שחולקה ל־4 חתיכות שוות, ו־3 מהן צבועות' }) },
    { t: 'העוגה חולקה ל־$4$ חתיכות שוות, ולכן המכנה הוא $4$. נאכלו $3$ חתיכות, ולכן המונה הוא $3$:' },
    { m: '{3/4}' },
    { t: 'אפשר לזכור את זה כך: "למנות" זה לספור, והמונה סופר כמה חלקים לקחו.' },
    { h: 'איך קוראים שבר?' },
    { t: 'לכל חלק יש שם, לפי מספר החלקים השווים שחילקו אליהם:' },
    { table: { head: ['מספר החלקים', 'השם של כל חלק', 'כותבים'], rows: [['$2$', 'חצי', '${1/2}$'], ['$3$', 'שליש', '${1/3}$'], ['$4$', 'רבע', '${1/4}$'], ['$5$', 'חמישית', '${1/5}$'], ['$6$', 'שישית', '${1/6}$'], ['$7$', 'שביעית', '${1/7}$'], ['$8$', 'שמינית', '${1/8}$'], ['$9$', 'תשיעית', '${1/9}$'], ['$10$', 'עשירית', '${1/10}$']] } },
    { t: 'קודם אומרים כמה חלקים לקחו, ואחר כך את השם של החלק. למשל, לשבר הזה קוראים "שתי חמישיות":' },
    { m: '{2/5}' },
  ],
  parts: [
    { svg: shape(5, 3, { type: 'poly', aria: 'מחומש שמחולק ל־5 חתיכות שוות, ו־3 מהן צבועות' }) },
    { t: 'סופרים את **כל** החלקים השווים, גם את אלה שלא צבועים: יש $5$, וזה המכנה. אחר כך סופרים את החלקים הצבועים: יש $3$, וזה המונה.' },
    { m: '{3/5}' },
    { h: 'גם קבוצה יכולה להיות השלם' },
    { t: 'בשקית יש $7$ סוכריות, ו־$2$ מהן אדומות. השלם הוא כל הסוכריות שבשקית, ולכן המכנה הוא $7$. החלק של הסוכריות האדומות הוא:' },
    { m: '{2/7}' },
    { h: 'שבר על ישר המספרים' },
    { svg: fracLine(4, 1, F(3, 4), { aria: 'ישר מספרים מ־0 עד 1, מחולק ל־4 חלקים שווים, ונקודה אחרי 3 חלקים' }) },
    { t: 'כאן השלם הוא הקטע מ־$0$ עד $1$, והוא מחולק ל־$4$ חלקים שווים. מ־$0$ עד הנקודה יש $3$ חלקים, ולכן הנקודה מסמנת את השבר:' },
    { m: '{3/4}' },
  ],
  equiv: [
    { svg: bars([{ d: 2, on: 1, lab: '1/2' }, { d: 4, on: 2, lab: '2/4' }, { d: 8, on: 4, lab: '4/8' }], { labels: true, aria: 'חצי, שני רבעים וארבע שמיניות: אותה כמות' }) },
    { t: 'בכל הפסים צבועה אותה כמות. בכל פעם חתכנו כל חלק לשניים, ולכן יש פי $2$ חלקים בסך הכול, וגם פי $2$ חלקים צבועים:' },
    { m: '{1/2} = {1 * 2/2 * 2} = {2/4}' },
    { h: 'איך מוצאים מספר חסר?' },
    { m: '{5/12} = {?/36}' },
    { t: 'קודם בודקים במה כפלו את המכנה: כפלו את $12$ ב־$3$ וקיבלו $36$. כדי שהשבר יישאר שווה, כופלים גם את המונה ב־$3$:' },
    { m: '5 * 3 = 15' },
    { t: 'לכן המספר החסר הוא $15$:' },
    { m: '{5/12} = {15/36}' },
    { h: 'כופלים, ולא מחברים' },
    { t: 'אם מוסיפים את אותו מספר למונה ולמכנה, מקבלים שבר אחר. למשל, אם מוסיפים $1$ למונה ולמכנה של ${1/2}$ מקבלים ${2/3}$, וזה יותר מחצי.' },
  ],
  simplify: [
    { t: 'לא חייבים למצוא מיד את המספר הגדול ביותר שאפשר לחלק בו. אפשר גם לצמצם בכמה צעדים קטנים. כאן מחלקים בכל צעד ב־$2$:' },
    { m: '{48/64} = {24/32} = {12/16} = {6/8} = {3/4}' },
    { t: 'את $3$ ואת $4$ כבר אי אפשר לחלק באותו מספר (חוץ מ־$1$), ולכן השבר **מצומצם עד הסוף**.' },
    { h: 'איך יודעים במה אפשר לחלק?' },
    { t: 'אם שני המספרים זוגיים, אפשר לחלק את שניהם ב־$2$.' },
    { t: 'אם שניהם נגמרים ב־$0$ או ב־$5$, אפשר לחלק את שניהם ב־$5$.' },
    { t: 'בכל מקרה אחר מנסים לחלק ב־$3$, ואחר כך ב־$7$.' },
    { h: 'מילים ששומעים בסרטון' },
    { t: '**לפשט** שבר זה לצמצם אותו. **גורם** של מספר הוא מספר שנכנס בו בלי שארית. למשל, $16$ הוא גורם של $48$, כי הוא נכנס בו בדיוק $3$ פעמים.' },
  ],
  compare: [
    { h: 'הסימנים' },
    { t: 'הצד הפתוח של הסימן פונה אל המספר הגדול יותר, והחוד אל המספר הקטן יותר. כך כותבים ש־$5$ גדול מ־$3$, או ש־$3$ קטן מ־$5$:' },
    { m: '5 > 3' },
    { m: '3 < 5' },
    { h: 'כשהמכנים שווים' },
    { t: 'כל החלקים באותו גודל, ולכן השבר עם המונה הגדול יותר הוא הגדול יותר:' },
    { m: '{5/8} > {3/8}' },
    { h: 'כשהמונים שווים' },
    { svg: bars([{ d: 4, on: 1, lab: '1/4' }, { d: 8, on: 1, lab: '1/8' }], { labels: true, aria: 'רבע גדול משמינית' }) },
    { t: 'כשמחלקים ליותר חלקים, כל חלק קטן יותר. לכן השבר עם המכנה **הגדול** יותר הוא דווקא הקטן יותר:' },
    { m: '{1/4} > {1/8}' },
    { h: 'כשגם המונים וגם המכנים שונים' },
    { t: 'כותבים את שני השברים עם אותו מכנה. למכנה כזה קוראים **מכנה משותף**. למשל, כדי להשוות בין ${3/4}$ ל־${2/3}$ מחפשים את המספר הקטן ביותר שגם $4$ וגם $3$ נכנסים בו. זה $12$:' },
    { m: '{3/4} = {3 * 3/4 * 3} = {9/12}' },
    { m: '{2/3} = {2 * 4/3 * 4} = {8/12}' },
    { t: '$9$ גדול מ־$8$, ולכן:' },
    { m: '{3/4} > {2/3}' },
    { t: 'אם אפשר לצמצם את השברים, כדאי לצמצם אותם קודם, כדי לחשב עם מספרים קטנים. בהמשך הסרטון מראים גם דרך ארוכה יותר למצוא מכנה משותף, ולא חייבים להשתמש בה.' },
  ],
  toImproper: [
    { svg: wholes(9, 4, { aria: 'שתי עוגות שלמות ועוד רבע עוגה: 9 רבעים' }) },
    { t: 'כמה רבעים יש בשתי העוגות השלמות? בכל עוגה יש $4$ רבעים:' },
    { m: '2 * 4 = 8' },
    { t: 'מוסיפים את הרבע שיש בעוגה השלישית:' },
    { m: '8 + 1 = 9' },
    { t: 'ביחד יש $9$ רבעים. המכנה לא משתנה, כי כל חלק הוא עדיין רבע:' },
    { m: '2{1/4} = {9/4}' },
    { h: 'ובלי ציור' },
    { t: 'כופלים את המספר השלם במכנה, ומוסיפים את המונה. זה המונה של השבר המדומה, והמכנה נשאר כמו שהוא. למשל:' },
    { m: '4{2/3} = {4 * 3 + 2/3} = {14/3}' },
  ],
  toMixed: [
    { svg: wholes(11, 4, { aria: '11 רבעים: שתי עוגות שלמות ועוד שלושה רבעים' }) },
    { t: 'בציור יש $11$ רבעים. כמה עוגות שלמות יש בהם? $4$ נכנס ב־$11$ פעמיים:' },
    { m: '2 * 4 = 8' },
    { t: 'כמה רבעים נשארו?' },
    { m: '11 - 8 = 3' },
    { t: 'כלומר, יש $2$ עוגות שלמות ועוד ${3/4}$ עוגה:' },
    { m: '{11/4} = 2{3/4}' },
    { h: 'כשלא נשאר כלום' },
    { t: 'אם המכנה נכנס במונה בדיוק, התשובה היא מספר שלם. למשל, $12$ רבעים הם $3$ עוגות שלמות:' },
    { m: '{12/4} = 3' },
  ],
  ofQty: [
    { svg: dotGroups(12, 3, 2) },
    { t: 'כמה הם ${2/3}$ מ־$12$ עיגולים? המכנה הוא $3$, ולכן מחלקים אותם ל־$3$ קבוצות שוות:' },
    { m: '12 : 3 = 4' },
    { t: 'המונה הוא $2$, ולכן לוקחים $2$ קבוצות:' },
    { m: '2 * 4 = 8' },
    { h: 'הדוגמה שבסרטון, בדרך קצרה' },
    { t: 'בסרטון מחפשים כמה הם ${1/3}$ מ־$48$ דולר, ובשביל זה מוצאים שבר שווה שהמכנה שלו הוא $48$. אפשר גם פשוט לחלק את $48$ ל־$3$ חלקים שווים:' },
    { m: '48 : 3 = 16' },
    { h: 'כשיודעים את החלק ומחפשים את הכול' },
    { t: 'היום הגיעו לחוג $12$ ילדים, והם ${3/5}$ מכל הילדים שבחוג. כמה ילדים יש בחוג? $12$ הילדים הם $3$ חלקים מתוך $5$, ולכן בחלק אחד יש:' },
    { m: '12 : 3 = 4' },
    { t: 'בכל החוג יש $5$ חלקים כאלה:' },
    { m: '5 * 4 = 20' },
  ],
};
const LESSON_B = {
  sameDen: [
    { svg: bars([{ d: 5, on: 2, on2: range(2, 3) }], { aria: 'שתי חמישיות ועוד חמישית אחת הן שלוש חמישיות' }) },
    { t: 'שתי חמישיות ועוד חמישית אחת הן שלוש חמישיות:' },
    { m: '{2/5} + {1/5} = {2 + 1/5} = {3/5}' },
    { t: 'וכך מחסרים:' },
    { m: '{3/7} - {2/7} = {3 - 2/7} = {1/7}' },
    { h: 'כשמחסרים משלם אחד' },
    { t: 'כמה נשאר מפיצה שלמה אחרי שאכלו ממנה ${3/8}$? כותבים את הפיצה השלמה כשבר עם אותו מכנה, $8$ שמיניות, ואז מחסרים:' },
    { m: '1 - {3/8} = {8/8} - {3/8} = {5/8}' },
    { h: 'בסוף בודקים אם אפשר לצמצם' },
    { m: '{1/4} + {1/4} = {2/4} = {1/2}' },
  ],
  lcd: [
    { h: 'איך מוצאים את המכנה המשותף?' },
    { t: 'כותבים את הכפולות של המכנה הגדול, כלומר את המספרים שמקבלים כשכופלים אותו ב־$1$, ב־$2$, ב־$3$ וכן הלאה. עוצרים בכפולה הראשונה שגם המכנה הקטן נכנס בה. למשל, המכנים הם $8$ ו־$6$, ואלה הכפולות של $8$:' },
    { m: '8, 16, 24' },
    { t: '$6$ לא נכנס ב־$8$ וגם לא ב־$16$, אבל הוא נכנס ב־$24$. לכן המכנה המשותף הוא $24$.' },
    { h: 'איך כותבים את השברים עם המכנה החדש?' },
    { t: 'בודקים במה כפלו את המכנה, וכופלים גם את המונה באותו מספר:' },
    { m: '{2/8} = {2 * 3/8 * 3} = {6/24}' },
    { m: '{5/6} = {5 * 4/6 * 4} = {20/24}' },
    { h: 'לפעמים המכנה הגדול כבר מתאים' },
    { t: 'המכנים של ${1/3}$ ושל ${5/6}$ הם $3$ ו־$6$. גם $3$ נכנס ב־$6$, ולכן $6$ הוא המכנה המשותף, ומשנים רק את השבר הראשון:' },
    { m: '{1/3} = {1 * 2/3 * 2} = {2/6}' },
    { t: 'בסרטון מראים גם דרך אחרת, עם "גורמים ראשוניים". לא חייבים ללמוד אותה, כי הדרך של הכפולות מתאימה תמיד.' },
  ],
  diffDen: [
    { svg: bars([{ d: 2, on: 1, lab: '1/2' }, { d: 3, on: 0, on2: 1, lab: '1/3' }, { d: 6, on: 3, on2: range(3, 5), lab: '5/6' }], { labels: true, aria: 'חצי ועוד שליש הם חמש שישיות' }) },
    { t: 'חצי הוא $3$ שישיות, ושליש הוא $2$ שישיות. עכשיו כל החלקים באותו גודל, ואפשר לחבר:' },
    { m: '{1/2} + {1/3} = {3/6} + {2/6} = {5/6}' },
    { t: 'וכך מחסרים:' },
    { m: '{1/2} - {1/3} = {3/6} - {2/6} = {1/6}' },
    { h: 'לא מחברים את המכנים' },
    { t: 'מי שמחבר מונה עם מונה ומכנה עם מכנה מקבל ${2/5}$. זה פחות מחצי, וזה לא ייתכן: התחלנו מחצי, והוספנו לו עוד שליש.' },
  ],
  mixedOps: [
    { h: 'חיבור' },
    { t: 'כמה הם $2{1/4} + 1{5/8}$? קודם מחברים את השלמים:' },
    { m: '2 + 1 = 3' },
    { t: 'אחר כך מחברים את השברים, עם מכנה משותף:' },
    { m: '{1/4} + {5/8} = {2/8} + {5/8} = {7/8}' },
    { t: 'וביחד:' },
    { m: '2{1/4} + 1{5/8} = 3{7/8}' },
    { h: 'כשהשברים ביחד הם יותר משלם אחד' },
    { t: 'כמה הם $1{5/8} + 2{1/2}$? השלמים ביחד הם $3$, והשברים ביחד הם:' },
    { m: '{5/8} + {4/8} = {9/8} = 1{1/8}' },
    { t: 'מוסיפים את זה ל־$3$ השלמים:' },
    { m: '3 + 1{1/8} = 4{1/8}' },
    { h: 'חיסור' },
    { t: 'גם כאן עובדים עם השלמים לחוד ועם השברים לחוד. למשל:' },
    { m: '5{3/4} - 2{1/4} = 3{2/4} = 3{1/2}' },
    { h: 'כשאי אפשר לחסר את השברים לחוד' },
    { t: 'כמה הם $4{1/5} - 1{3/5}$? אי אפשר לחסר ${3/5}$ מ־${1/5}$. לכן הופכים את שני המספרים לשברים מדומים, ואז מחסרים:' },
    { m: '4{1/5} - 1{3/5} = {21/5} - {8/5} = {13/5} = 2{3/5}' },
  ],
  wholeTimes: [
    { t: 'שלוש פעמים ${2/7}$ הן $6$ שביעיות. כופלים במספר השלם רק את המונה. המכנה לא משתנה, כי החלקים נשארים באותו גודל:' },
    { m: '3 * {2/7} = {3 * 2/7} = {6/7}' },
    { h: 'שבר כפול מספר שלם' },
    { t: 'התרגיל ${3/4} * 12$ שואל כמה הם ${3/4}$ מ־$12$. מחלקים את $12$ ל־$4$ חלקים שווים:' },
    { m: '12 : 4 = 3' },
    { t: 'ולוקחים $3$ חלקים כאלה:' },
    { m: '3 * 3 = 9' },
    { t: 'לכן:' },
    { m: '{3/4} * 12 = 9' },
    { h: 'כשאחד המספרים מעורב' },
    { t: 'קודם הופכים אותו לשבר מדומה, ואז כופלים:' },
    { m: '2 * 1{2/3} = 2 * {5/3} = {10/3} = 3{1/3}' },
  ],
  fracTimes: [
    { svg: shape(8, 3, { type: 'grid', on2: range(4, 7), aria: 'מלבן שמחולק ל־8 חלקים שווים, בשתי שורות. בכל שורה צבועים 3 חלקים מתוך 4' }) },
    { t: 'כמה זה חצי מתוך ${3/4}$? בציור צבועים ${3/4}$ מהמלבן, בשתי שורות. חצי מהם הוא שורה אחת: $3$ חלקים מתוך $8$. ובחישוב:' },
    { m: '{1/2} * {3/4} = {1 * 3/2 * 4} = {3/8}' },
    { h: 'אפשר לצמצם לפני שכופלים' },
    { t: 'אם מונה אחד ומכנה אחד מתחלקים באותו מספר, אפשר לחלק את שניהם לפני שכופלים, ואז המספרים קטנים יותר. כאן מחלקים את $15$ ואת $5$ ב־$5$, ואת $14$ ואת $21$ ב־$7$:' },
    { m: '{15/21} * {14/5} = {3/3} * {2/1} = 2' },
    { h: 'כשאחד המספרים מעורב' },
    { t: 'קודם הופכים אותו לשבר מדומה, ואז כופלים:' },
    { m: '1{1/2} * {3/5} = {3/2} * {3/5} = {9/10}' },
  ],
  fracDiv: [
    { h: 'מה זה הופכי?' },
    { t: 'מחליפים בין המונה למכנה. למשל, ההופכי של ${2/5}$ הוא ${5/2}$. כשכופלים מספר בהופכי שלו, מקבלים תמיד $1$:' },
    { m: '{2/5} * {5/2} = {10/10} = 1' },
    { t: 'מספר שלם כותבים קודם כשבר. $4$ הוא ${4/1}$, ולכן ההופכי שלו הוא ${1/4}$.' },
    { h: 'למה כופלים בהופכי?' },
    { svg: wholes(6, 3, { aria: 'שתי פיצות, וכל אחת מחולקת ל־3 חלקים שווים' }) },
    { t: 'השאלה $2 : {1/3}$ היא כמה שלישים יש בשתי פיצות. בכל פיצה יש $3$ שלישים, ולכן כופלים ב־$3$, שהוא ההופכי של ${1/3}$:' },
    { m: '2 : {1/3} = 2 * 3 = 6' },
    { h: 'איך מחלקים שבר בשבר?' },
    { t: 'את השבר הראשון לא משנים. במקום חילוק כותבים כפל, ובמקום השבר השני כותבים את ההופכי שלו:' },
    { m: '{2/3} : {5/6} = {2/3} * {6/5} = {12/15} = {4/5}' },
    { t: 'כך עושים גם כשמחלקים במספר שלם. ההופכי של $3$ הוא ${1/3}$:' },
    { m: '{1/2} : 3 = {1/2} * {1/3} = {1/6}' },
    { t: 'אם יש מספר מעורב, קודם הופכים אותו לשבר מדומה.' },
  ],
};

export const UNIT_A = {
  id: 'fractions-1',
  title: 'היכרות עם שברים',
  grade: 'כיתות ד׳–ה׳',
  blurb: 'מה אומרים המונה והמכנה, שברים שווים וצמצום, איזה שבר גדול יותר, מספרים מעורבים, ואיך מחשבים חלק מתוך כמות.',
  steps: [
    { title: 'מונה ומכנה', gen: 'numDen', about: 'חילקו עוגה ל־$4$ חתיכות שוות, ואכלו $3$ מהן. כותבים את זה כשבר: ${3/4}$. המספר שמתחת לקו הוא **המכנה**, והוא אומר לכמה חלקים שווים חילקו. המספר שמעל הקו הוא **המונה**, והוא אומר כמה חלקים לקחו.', video: { id: 'qtQjIQUO9ic', title: 'מונה ומכנה של שבר', dur: '2:31' }, lesson: LESSON_A.numDen },
    { title: 'איזה חלק מהשלם?', gen: 'parts', about: 'סופרים שני דברים: לכמה חלקים שווים מחולק השלם (זה המכנה), ובכמה חלקים כאלה מדובר (זה המונה). למשל, חתכו מחומש (צורה עם $5$ צלעות) ל־$5$ חתיכות שוות, והורידו $2$ מהן. נשארו $3$ חתיכות מתוך $5$, כלומר ${3/5}$ מהמחומש.', video: { id: '95YB5MB5duw', title: 'זיהוי חלקי שברים', dur: '2:47' }, lesson: LESSON_A.parts },
    { title: 'שברים שווים', gen: 'equiv', about: 'חצי עוגה, שני רבעים או $4$ שמיניות הם אותה כמות של עוגה. שברים שאומרים אותה כמות נקראים **שברים שווים**. כשכופלים את המונה ואת המכנה באותו מספר, מקבלים שבר שווה. למשל, כאן כפלו את שניהם ב־$3$:\n${5/12} = {15/36}$', video: { id: '4pa-wTaBDGQ', title: 'שברים שווים', dur: '5:50' }, lesson: LESSON_A.equiv },
    { title: 'צמצום שברים', gen: 'simplify', about: 'הרבה פעמים אפשר לכתוב שבר שווה במספרים קטנים יותר. לזה קוראים **לצמצם**: מחלקים את המונה ואת המכנה באותו מספר, עד שאי אפשר יותר. למשל, כאן מחלקים את שניהם ב־$16$:\n${48/64} = {3/4}$', video: { id: 'M6Ko-s2gfcg', title: 'צמצום שברים לערכים קטנים ביותר', dur: '5:42' }, lesson: LESSON_A.simplify },
    { title: 'האם השברים שווים?', gen: 'sameValue', about: 'איך יודעים אם ${30/45}$ ו־${54/81}$ שווים? מצמצמים את שניהם עד הסוף, ובודקים אם יצא אותו שבר. כאן שניהם יוצאים ${2/3}$, ולכן הם שווים.', video: { id: 'aPCob8MLXg0', title: 'השוואת שברים', dur: '2:30' } },
    { title: 'גדול, קטן או שווה?', gen: 'compare', about: 'כשלשני שברים יש אותו מכנה, משווים רק את המונים. כשהמכנים שונים, קודם כותבים את שני השברים עם אותו מכנה. למשל:\n${3/4} = {9/12}$\n${2/3} = {8/12}$\nולכן:\n${3/4} > {2/3}$', video: { id: '0i0ld0FjD4k', title: 'השוואת שברים - 2', dur: '7:08' }, lesson: LESSON_A.compare },
    { title: 'ממספר מעורב לשבר מדומה', gen: 'toImproper', about: 'שתי עוגות ועוד רבע עוגה כותבים כך: $2{1/4}$. זה מספר שלם ועוד שבר, ולמספר כזה קוראים **מספר מעורב**. אפשר לכתוב אותו גם כשבר אחד. בכל עוגה שלמה יש $4$ רבעים, ולכן ביחד יש $9$ רבעים:\n$2{1/4} = {9/4}$\nלשבר כזה, שהמונה שלו גדול מהמכנה, קוראים **שבר מדומה**.', video: { id: '5j7el8W5TPc', title: 'המרת מספרים מעורבים לשברים מדומים ולהיפך', part: 'החלק הראשון', dur: '5:35', end: 335 }, lesson: LESSON_A.toImproper },
    { title: 'משבר מדומה למספר מעורב', gen: 'toMixed', about: 'איך כותבים את ${23/5}$ כמספר מעורב? בכל שלם יש $5$ חמישיות, ולכן בודקים כמה פעמים $5$ נכנס ב־$23$: $4$ פעמים, ונשארות עוד $3$ חמישיות. כלומר:\n${23/5} = 4{3/5}$', video: { id: '5j7el8W5TPc', title: 'המרת מספרים מעורבים לשברים מדומים ולהיפך', part: 'ההמשך, מ־5:35', dur: '3:39', start: 335 }, lesson: LESSON_A.toMixed },
    { title: 'שבר מכמות', gen: 'ofQty', about: 'כמה הם שני שלישים מ־$48$? קודם מחלקים את $48$ ל־$3$ חלקים שווים, וכל חלק הוא שליש:\n$48 : 3 = 16$\nאחר כך לוקחים $2$ חלקים כאלה:\n$2 * 16 = 32$', video: { id: 'k8BTCjOhoBA', title: 'שברים שווים - דוגמא', dur: '4:51' }, lesson: LESSON_A.ofQty },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN_A.length, pass: 8 },
};

export const UNIT_B = {
  id: 'fractions-2',
  title: 'פעולות חשבון בשברים',
  grade: 'כיתות ה׳–ו׳',
  blurb: 'מחברים, מחסרים, כופלים ומחלקים שברים: קודם כשהמכנים שווים, אחר כך כשהם שונים, וגם עם מספרים מעורבים.',
  prereq: { id: 'fractions-1', text: 'זו יחידת ההמשך. כדאי לעבור קודם על היחידה' },
  steps: [
    { title: 'חיבור וחיסור, כשהמכנה שווה', gen: 'sameDen', about: 'כמה הם ${2/5}$ ועוד ${1/5}$? לשני השברים יש אותו מכנה, ולכן כל החלקים באותו גודל. המכנה נשאר כמו שהוא, ומחברים רק את המונים:\n${2/5} + {1/5} = {3/5}$\nגם בחיסור המכנה נשאר כמו שהוא, ומחסרים רק את המונים.', video: { id: 'eZh3hIPjD_s', title: 'חיבור וחיסור שברים', part: 'החלק הראשון', dur: '3:11', end: 191 }, lesson: LESSON_B.sameDen },
    { title: 'מכנה משותף', gen: 'lcd', about: 'כשהמכנים שונים, אפשר לכתוב את השברים מחדש עם אותו מכנה. למכנה כזה קוראים **מכנה משותף**. הכי נוח לבחור את המספר הקטן ביותר ששני המכנים נכנסים בו. למשל, המספר הקטן ביותר שגם $8$ וגם $6$ נכנסים בו הוא $24$:\n${2/8} = {6/24}$\n${5/6} = {20/24}$', video: { id: 'WsYVrGTA2hY', title: 'מציאת המכנה המשותף הקטן ביותר', dur: '4:42' }, lesson: LESSON_B.lcd },
    { title: 'חיבור וחיסור, כשהמכנים שונים', gen: 'diffDen', about: 'חצי ושליש הם חלקים בגודל שונה, ולכן אי אפשר לחבר אותם מיד. קודם כותבים את שניהם עם אותו מכנה, ואז מחברים רק את המונים:\n${1/2} + {1/3} = {3/6} + {2/6} = {5/6}$', video: { id: 'eZh3hIPjD_s', title: 'חיבור וחיסור שברים', part: 'ההמשך, מ־3:11', dur: '4:41', start: 191, end: 472 }, lesson: LESSON_B.diffDen },
    { title: 'כשהתוצאה גדולה מ־1', gen: 'sumOver1', about: 'לפעמים הסכום של שני שברים גדול מ־$1$. רואים את זה כשהמונה גדול מהמכנה, ואז כותבים את התשובה כמספר מעורב. למשל:\n${4/9} + {11/12} = {16/36} + {33/36} = {49/36} = 1{13/36}$\nכאן $36$ חלקים הם שלם אחד, ונשארים עוד $13$ חלקים.', video: { id: 'LZSb-1X1-BE', title: 'חיבור שברים כמספר מעורב', dur: '4:06' } },
    { title: 'חיבור וחיסור מספרים מעורבים', gen: 'mixedOps', about: 'מחברים את השלמים לחוד ואת השברים לחוד. למשל:\n$2{1/4} + 1{5/8} = 3{7/8}$\nבסרטון רואים רק חיבור. איך מחסרים? זה מוסבר מתחת לסרטון.', video: { id: 'DZ0Yi_YtD4w', title: 'חיבור מספרים מעורבים - בעיות מילוליות', dur: '3:22' }, lesson: LESSON_B.mixedOps },
    { title: 'כפל שבר במספר שלם', gen: 'wholeTimes', about: 'שש פעמים רבע הן שישה רבעים. כדי לחשב את זה בכפל, כותבים את המספר השלם כשבר, וכופלים מונה במונה ומכנה במכנה:\n$6 * {1/4} = {6/1} * {1/4} = {6/4} = 1{1/2}$', video: { id: 'yTrADz-xF4M', title: 'הכפלת שברים ומספרים מעורבים', dur: '4:03' }, lesson: LESSON_B.wholeTimes },
    { title: 'כפל שברים', gen: 'fracTimes', about: 'כמה הם שני שלישים מתוך חצי? כדי לחשב את זה, כופלים מונה במונה ומכנה במכנה. בכפל לא צריך מכנה משותף:\n${2/3} * {1/2} = {2/6} = {1/3}$\nבסרטון יש גם כמה תרגילים עם סימן מינוס. על מספרים כאלה לומדים ביחידה אחרת, ואפשר לדלג עליהם.', video: { id: '-L-Dn1MI5tI', title: 'הכפלת שברים', dur: '8:26' }, lesson: LESSON_B.fracTimes },
    { title: 'חילוק שברים', gen: 'fracDiv', about: 'כמה שלישים יש בשתי פיצות? בכל פיצה יש $3$ שלישים, ולכן ביחד יש $6$:\n$2 : {1/3} = 6$\nיש דרך שמתאימה לכל חילוק: במקום לחלק בשבר, כופלים ב**הופכי** שלו. ההופכי הוא השבר שמקבלים כשמחליפים בין המונה למכנה. למשל, ההופכי של ${1/4}$ הוא ${4/1}$:\n${7/8} : {1/4} = {7/8} * {4/1} = {28/8} = {7/2}$\nגם בסרטון הזה יש כמה תרגילים עם סימן מינוס, ואפשר לדלג עליהם.', video: { id: 'QDHl_tA-Thc', title: 'חילוק שברים', dur: '8:59' }, lesson: LESSON_B.fracDiv },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN_B.length, pass: 8 },
};

// ציורים לראש מסך היחידה
export const artA = () => `<div class="fa-pair">${shape(4, 3, { type: 'pie', aria: 'עיגול שמחולק ל־4, ושלושה חלקים צבועים' })}${shape(8, 6, { type: 'bar', aria: 'פס שמחולק ל־8, ושישה חלקים צבועים' })}</div>`;
export const artB = () => bars([{ d: 2, on: 1 }, { d: 3, on2: 1, on: 0 }, { d: 6, on: 3, on2: range(3, 5) }], { aria: 'חצי ועוד שליש הם חמש שישיות' });
