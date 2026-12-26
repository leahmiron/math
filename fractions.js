// fractions.js · שתי יחידות שברים: "היכרות עם שברים" ו"פעולות חשבון בשברים".
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בכל סרטון ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  מספר מעורב: 2{1/3}.  כפל: *.  חילוק: :.

import { rnd, pick, shuffle, Q, make } from './exercises.js';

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
function inp(o) {
  const a = Q.of(o.answer);
  const note = o.note !== undefined ? o.note : a.isInt() ? undefined : NOTE_ANY;
  const known = (o.known || []).filter(k => !k.v.eq(a)); // טעות "נפוצה" שיוצאת בדיוק התשובה לא נחשבת טעות
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, ...o, answer: a, known, ...(note ? { note } : {}) });
}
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
      hints: [askNum ? 'המונה הוא המספר שמעל קו השבר.' : 'המכנה הוא המספר שמתחת לקו השבר.'],
      solution: [{ m: fr(n, d) }, { t: `המונה (המספר שמעל הקו) הוא $${n}$, והמכנה (המספר שמתחת לקו) הוא $${d}$.` }, { t: `לכן ה${askNum ? 'מונה' : 'מכנה'} הוא $${askNum ? n : d}$.` }],
    });
  }
  if (t === 'pic') {
    const d = level === 1 ? rnd(2, 8) : rnd(3, 10), n = rnd(1, d - 1), type = pick(['pie', 'bar']);
    return inp({
      prompt: `${type === 'pie' ? 'העוגה העגולה' : 'העוגה המלבנית'} חולקה לחתיכות שוות, והחתיכות הצבועות נאכלו. איזה שבר מתאר את החלק שנאכל?`,
      visual: shape(d, n, { type }), answer: F(n, d), note: NOTE_FRAC, check: { val: `${n}/${d}` },
      hints: ['כמה חתיכות שוות יש בסך הכול? זה המכנה, המספר שמתחת לקו השבר.', 'כמה חתיכות צבועות? זה המונה, המספר שמעל קו השבר.', `יש $${d}$ חתיכות, ו־$${n}$ מהן צבועות.`],
      solution: [{ t: `העוגה חולקה ל־$${d}$ חתיכות שוות: זה המכנה. נאכלו $${n}$ חתיכות: זה המונה.` }, { m: fr(n, d) }, { t: `קוראים לזה "${fracWords(n, d)}".` }],
    });
  }
  if (t === 'story') {
    const it = pick([
      { a: 'פיצה חולקה', the: 'מהפיצה', pcs: 'משולשים', eq: 'שווים', of: 'מהם' },
      { a: 'עוגה חולקה', the: 'מהעוגה', pcs: 'חתיכות', eq: 'שוות', of: 'מהן' },
      { a: 'חפיסת שוקולד חולקה', the: 'מחפיסת השוקולד', pcs: 'קוביות', eq: 'שוות', of: 'מהן' },
      { a: 'אבטיח נחתך', the: 'מהאבטיח', pcs: 'פרוסות', eq: 'שוות', of: 'מהן' },
    ]);
    const d = rnd(3, 12), n = rnd(1, d - 1), p = who(), left = level === 3 && Math.random() < 0.5;
    const ans = left ? d - n : n, ate = g(p, 'אכל', 'אכלה');
    return inp({
      prompt: `${it.a} ל־$${d}$ ${it.pcs} ${it.eq}, ו${p.n} ${ate} $${n}$ ${it.of}. איזה חלק ${it.the} ${left ? 'נשאר' : `${p.n} ${ate}`}?`,
      answer: F(ans, d), note: NOTE_FRAC, check: { val: `${ans}/${d}` },
      hints: [`לכמה חלקים שווים חילקו? זה המכנה: $${d}$.`, left ? `כמה ${it.pcs} נשארו? $${d} - ${n}$.` : `כמה ${it.pcs} ${p.n} ${ate}? זה המונה.`],
      solution: [{ t: `המכנה הוא מספר החלקים השווים: $${d}$.${left ? ` המונה הוא מספר ה${it.pcs} שנשארו:` : ` המונה הוא מספר החלקים ש${p.n} ${ate}: $${n}$.`}` }, ...(left ? [{ m: `${d} - ${n} = ${d - n}` }] : []), { m: fr(ans, d) }],
    });
  }
  if (t === 'words') {
    const d = rnd(2, 10), n = rnd(1, Math.min(d - 1, 10));
    return inp({
      prompt: `כתבו במספרים את השבר "${fracWords(n, d)}".`, answer: F(n, d), note: NOTE_FRAC, check: { val: `${n}/${d}` },
      hints: [`"${DEN_WORDS[d][n === 1 ? 0 : 1]}" אומר לכמה חלקים שווים חילקו: ${d === 2 ? 'לשניים' : `ל־${d}`}. זה המכנה.`, `כמה חלקים כאלה? זה המונה: $${n}$.`],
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
    hints: [askDen ? 'המכנה הוא המספר שמתחת לקו השבר: לכמה חלקים שווים חילקו את השלם.' : 'המונה הוא המספר שמעל קו השבר: כמה חלקים לקחו.'],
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
      prompt: `איזה חלק מהצורה ${un ? '**לא** צבוע' : 'צבוע'}?`, visual: shape(d, on, { type }), answer: F(ans, d), note: NOTE_FRAC, check: { val: `${ans}/${d}` },
      hints: [`סופרים את כל החלקים השווים: יש $${d}$. זה המכנה.`, un ? `סופרים את החלקים הלבנים: יש $${d - n}$. זה המונה.` : `סופרים את החלקים הצבועים: יש $${n}$. זה המונה.`],
      solution: [{ t: `בצורה יש $${d}$ חלקים שווים, ו־$${ans}$ מהם ${un ? 'לא צבועים' : 'צבועים'}:` }, { m: fr(ans, d) }],
    });
  }
  if (t === 'left') {
    const it = pick([
      { a: 'חתכו מחומש מנייר', the: 'מהמחומש', pcs: 'חתיכות', eq: 'שוות', d: 5, type: 'pie' },
      { a: 'חתכו פיצה', the: 'מהפיצה', pcs: 'משולשים', eq: 'שווים', type: 'pie' },
      { a: 'חתכו עוגה מלבנית', the: 'מהעוגה', pcs: 'חתיכות', eq: 'שוות', type: 'bar' },
      { a: 'שברו חפיסת שוקולד', the: 'מחפיסת השוקולד', pcs: 'קוביות', eq: 'שוות', type: 'bar' },
    ]);
    const d = it.d || (level === 3 ? rnd(6, 10) : rnd(4, 9)), k = rnd(1, d - 1);
    const gone = new Set(Array.from({ length: k }, (_, i) => i));
    return inp({
      prompt: `${it.a} ל־$${d}$ ${it.pcs} ${it.eq}, והורידו $${k}$ ${it.pcs}. איזה חלק ${it.the} נשאר?`,
      visual: shape(d, new Set(Array.from({ length: d }, (_, i) => i).filter(i => i >= k)), { gone, type: it.type }),
      answer: F(d - k, d), note: NOTE_FRAC, check: { val: `${d - k}/${d}` },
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
      answer: F(ans, d), note: NOTE_FRAC, check: { val: `${ans}/${d}` },
      hints: [`השלם הוא כל ה${c.x}: יש $${d}$. זה המכנה.`, askRest ? `כמה ${c.b}? $${d} - ${n} = ${d - n}$.` : `כמה ${c.a}? $${n}$. זה המונה.`],
      solution: [{ t: `יש $${d}$ ${c.x} בסך הכול, ו־$${ans}$ ${c.of} ${col}:` }, { m: fr(ans, d) }],
    });
  }
  // line: ישר מספרים
  const d = rnd(3, 10), n = rnd(1, d - 1);
  return inp({
    prompt: 'איזה שבר מסומן בנקודה על ישר המספרים?', visual: fracLine(d, 1, F(n, d)), answer: F(n, d), note: NOTE_FRAC, check: { val: `${n}/${d}` },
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
      hints: [num ? `במה כופלים את $${b}$ כדי לקבל $${B}$? ב־$${k}$.` : `במה כופלים את $${a}$ כדי לקבל $${A}$? ב־$${k}$.`, `כדי שהשבר לא ישתנה, כופלים גם את ה${num ? 'מונה' : 'מכנה'} באותו מספר: $${num ? a : b} * ${k}$.`],
      solution: [{ t: num ? `כדי להגיע מ־$${b}$ ל־$${B}$ כופלים את המכנה ב־$${k}$. את המונה כופלים באותו מספר:` : `כדי להגיע מ־$${a}$ ל־$${A}$ כופלים את המונה ב־$${k}$. את המכנה כופלים באותו מספר:` }, { m: `${fr(a, b)} = ${fr(`${a} * ${k}`, `${b} * ${k}`)} = ${fr(A, B)}` }, { ok: `כפלנו מונה ומכנה באותו מספר, ולכן $${fr(a, b)} = ${fr(A, B)}$ ✓` }],
    });
  }
  if (t === 'factor') {
    const [a, b] = base(), k = rnd(2, 9);
    return inp({
      prompt: `כפלו את המונה ואת המכנה של $${fr(a, b)}$ באותו מספר, וקיבלו $${fr(a * k, b * k)}$. באיזה מספר כפלו?`, answer: k, check: { val: `${b * k}/${b}`, noEnd: true },
      hints: [`במה כופלים את $${b}$ כדי לקבל $${b * k}$?`, `$${b} * ${k} = ${b * k}$`],
      solution: [{ m: `${b} * ${k} = ${b * k}` }, { m: `${a} * ${k} = ${a * k}` }, { t: `כפלו ב־$${k}$.` }],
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
      hints: [`רושמים את המספרים שנכנסים ב־$${A}$, ובודקים מי מהם נכנס גם ב־$${B}$.`, `$${A} = ${a} * ${k}$\n$${B} = ${b} * ${k}$`],
      solution: [{ m: `${A} = ${a} * ${k}` }, { m: `${B} = ${b} * ${k}` }, { t: `ל־$${a}$ ול־$${b}$ אין מספר משותף שנכנס בשניהם (חוץ מ־$1$), ולכן המספר הגדול ביותר שנכנס בשניהם הוא $${k}$.` }],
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
      solution: [showRed(P.a), showRed(P.b), { t: same ? `שני השברים שווים ל־$${fr(P.p, P.q)}$, ולכן הם שווים.` : `יצאו שני שברים שונים ($${fr(P.p, P.q)}$ ו־$${M(F(P.p2, P.q2))}$), ולכן השברים לא שווים.` }],
    });
  }
  if (t === 'common') {
    const P = equalPair(level, true);
    return inp({
      prompt: `צמצמו את שני השברים עד הסוף. לאיזה שבר מצומצם שניהם שווים?\n$${fr(...P.a)}$ ו־$${fr(...P.b)}$`, label: 'השבר המצומצם:', answer: F(P.p, P.q), note: NOTE_FRAC, want: { simplest: 'strict' }, check: { val: `${P.a[0]}/${P.a[1]}`, also: `${P.b[0]}/${P.b[1]}` },
      hints: [`מה המספר הגדול ביותר שנכנס גם ב־$${P.a[0]}$ וגם ב־$${P.a[1]}$?`, `$${fr(...P.a)}$ מצטמצם ל־$${fr(P.p, P.q)}$. בדקו שגם השבר השני מצטמצם לאותו שבר.`],
      solution: [showRed(P.a), showRed(P.b), { ok: `שניהם שווים ל־$${fr(P.p, P.q)}$ ✓` }],
    });
  }
  if (t === 'pick') {
    const q = rnd(3, 9), p = coprimeTo(q), k = level === 1 ? pick([2, 3, 4, 5]) : pick([6, 7, 8, 9, 15]), A = p * k, B = q * k, right = fr(p, q);
    const cands = shuffle([fr(p + 1, q), fr(p, q + 1), q - 1 > p ? fr(p, q - 1) : null, p > 1 ? fr(p - 1, q) : null, fr(p + 1, q + 1)]).filter(s => s && (() => { const [x, y] = s.slice(1, -1).split('/').map(Number); return x < y && !F(x, y).eq(F(p, q)); })());
    const { choices, correct } = choose(right, cands);
    return cho({
      prompt: `לאיזה שבר שווה $${fr(A, B)}$?`, choices, correct, choiceMath: true, check: { eq: F(A, B) },
      hints: [`מצמצמים את $${fr(A, B)}$ עד הסוף.`, `גם $${A}$ וגם $${B}$ מתחלקים ב־$${k}$.`],
      solution: [{ m: `${fr(A, B)} = ${fr(`${A} : ${k}`, `${B} : ${k}`)} = ${right}` }],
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
    solution: [...choices.map(c => { const [x, y] = c.slice(1, -1).split('/').map(Number); return showRed([x, y]); }), { t: `השבר $${odd}$ הוא היחיד שלא שווה ל־$${fr(p, q)}$.` }],
  });
}

/* ---------- שלב 6 · גדול, קטן או שווה?   (סרטון: 21/28 ו־6/9: מצמצמים, מכנה משותף 12, 9/12 > 8/12) ---------- */
const cmpWord = (x, y) => (Q.of(x).valueOf() < Q.of(y).valueOf() ? '<' : Q.of(x).eq(y) ? '=' : '>');
function cmpChoice(A, B) {
  const sA = fr(...A), sB = fr(...B), list = ['<', '>', '='].map(op => `${sA} ${op} ${sB}`);
  return { choices: list, correct: ['<', '>', '='].indexOf(cmpWord(F(...A), F(...B))) };
}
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
      hints: [`אפשר להביא את כל השברים למכנה $${d}$, ואז להשוות את המונים.`],
      solution: [{ t: `נביא את כל השברים למכנה $${d}$:` }, ...arr.map(([s, v]) => ({ m: `${s} = ${fr(v.n * (d / v.d), d)}` })), { t: `המונה הגדול ביותר הוא של $${max[0]}$.` }],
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
      prompt: 'איזה סדר נכון, מהשבר הקטן לגדול?', choices, correct, choiceMath: true, check: { stmt: true },
      hints: [`מביאים את כל השברים למכנה משותף: $${d}$.`, 'כשהמכנים שווים, השבר עם המונה הקטן הוא הקטן.'],
      solution: [{ t: `נביא למכנה $${d}$:` }, ...arr.map(([s, v]) => ({ m: `${s} = ${fr(v.n * (d / v.d), d)}` })), { t: 'משווים את המונים:' }, { m: right }],
    });
  }
  let A, B, sol;
  if (t === 'sameDen') {
    const d = rnd(3, 12); let a, b; do { a = rnd(1, d - 1); b = rnd(1, d - 1); } while (a === b);
    A = [a, d]; B = [b, d];
    sol = [{ t: `למכנים יש אותו מספר, $${d}$, אז החלקים באותו גודל. משווים את המונים: $${a} ${cmpWord(a, b)} ${b}$.` }];
  } else if (t === 'sameNum') {
    const a = level === 1 ? 1 : rnd(1, 5); let b, c; do { b = rnd(a + 1, 12); c = rnd(a + 1, 12); } while (b === c);
    A = [a, b]; B = [a, c];
    sol = [{ t: `המונים שווים ($${a}$). כשמחלקים לחלקים רבים יותר, כל חלק קטן יותר: $${fr(1, Math.max(b, c))}$ קטן מ־$${fr(1, Math.min(b, c))}$.` }, { t: `לכן השבר עם המכנה הגדול יותר ($${Math.max(b, c)}$) הוא הקטן יותר.` }];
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
        { t: `ולכן $${fr(...A)} ${cmpWord(rA, rB)} ${fr(...B)}$.` }];
    }
    if (!A) {
      A = [a, b]; B = [e, c];
      const L = lcm(b, c);
      sol = [{ t: `המכנים שונים. נביא אותם למכנה משותף: המספר הקטן ביותר ששניהם נכנסים בו הוא $${L}$.${b === L || c === L ? ` (המכנה $${L}$ כבר מתאים.)` : ''}` }, ...[expandLine(a, b, L), expandLine(e, c, L)].filter(Boolean), { t: `עכשיו משווים את המונים: $${a * (L / b)} ${cmpWord(a * (L / b), e * (L / c))} ${e * (L / c)}$.` }];
    }
  }
  const { choices, correct } = cmpChoice(A, B);
  return cho({
    prompt: `מה נכון?`, choices, correct, choiceMath: true, check: { stmt: true },
    hints: [t === 'sameDen' ? 'כשהמכנים שווים, משווים את המונים.' : t === 'sameNum' ? 'כשהמונים שווים: מה גדול יותר, חלק אחד מתוך 3 או חלק אחד מתוך 8?' : 'מביאים את שני השברים למכנה משותף, ואז משווים את המונים.', 'הסימן > אומר "גדול מ־", והחוד שלו פונה אל המספר הקטן.'],
    solution: [...sol, { m: choices[correct] }],
  });
}

/* ---------- שלב 7 · ממספר מעורב לשבר מדומה   (סרטון: 2½ = 5/2, 4⅔ = 14/3, 2¼ = 9/4) ---------- */
function toImproper(level, ctx = {}) {
  const t = kind(ctx, 'ti', level === 1 ? ['count', 'convert', 'which'] : level === 2 ? ['convert', 'num', 'convert', 'which'] : ['convert', 'story', 'convert']);
  const make3 = () => { const d = level === 1 ? rnd(2, 5) : level === 2 ? rnd(2, 9) : rnd(5, 12), w = level === 1 ? rnd(1, 3) : level === 2 ? rnd(2, 6) : rnd(3, 9); return [w, coprimeTo(d), d]; };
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
      hints: ['מספר מעורב הוא מספר שלם ושבר יחד, כמו שתיים וחצי.'],
      solution: [{ t: `$${right}$ הוא מספר שלם ($${w}$) ועוד שבר ($${fr(n, d)}$): זה מספר מעורב.` }],
    });
  }
  const [w, n, d] = make3(), N = w * d + n, words = DEN_WORDS[d] ? DEN_WORDS[d][1] : 'חלקים';
  const sol = [{ t: `כל שלם הוא $${fr(d, d)}$, אז $${w}$ שלמים הם $${w * d}$ ${words}:` }, { m: `${w} * ${d} = ${w * d}` }, { t: `ועוד $${n}$: ביחד $${N}$ ${words}.` }, { m: `${mixed(w, n, d)} = ${fr(`${w} * ${d} + ${n}`, d)} = ${fr(N, d)}` }];
  if (t === 'count') {
    return inp({
      prompt: `כמה ${words} יש ב־$${mixed(w, n, d)}$?`, label: `${words}:`, visual: wholes(N, d), answer: N, check: { val: `(${w}+${n}/${d})*${d}`, noEnd: true },
      hints: [`כל עוגה שלמה מחולקת ל־$${d}$ חלקים.`, `$${w}$ עוגות שלמות הן $${w * d}$ חלקים:\n$${w} * ${d} = ${w * d}$\nועוד $${n}$.`],
      solution: sol,
    });
  }
  if (t === 'num') {
    return inp({
      prompt: `כותבים את $${mixed(w, n, d)}$ כשבר מדומה עם המכנה $${d}$. מה יהיה המונה?`, label: 'המונה:', answer: N, check: { val: `(${w}+${n}/${d})*${d}`, noEnd: true },
      hints: ['כופלים את המספר השלם במכנה, ומוסיפים את המונה.', `$${w} * ${d} + ${n}$`],
      solution: sol,
    });
  }
  if (t === 'story') {
    const p = who();
    return inp({
      prompt: `ל${p.n} יש $${w}$ פיצות שלמות ועוד $${fr(n, d)}$ פיצה. כל פיצה חתוכה ל־$${d}$ משולשים שווים. כמה משולשים יש ל${p.n}?`, label: 'משולשים:', answer: N, check: { val: `(${w}+${n}/${d})*${d}` },
      hints: [`בכל פיצה שלמה יש $${d}$ משולשים.`, `$${w} * ${d} + ${n}$`],
      solution: [{ t: `בכל פיצה $${d}$ משולשים. כמה משולשים יש ב־$${w}$ פיצות שלמות, ועוד $${n}$ משולשים?` }, { m: `${w} * ${d} + ${n} = ${N}` }, { t: `כלומר $${mixed(w, n, d)} = ${fr(N, d)}$.` }],
    });
  }
  return inp({
    prompt: `כתבו את $${mixed(w, n, d)}$ כשבר מדומה.`, label: 'שבר מדומה:', answer: F(N, d), note: NOTE_IMPROPER, want: { form: 'improper' }, check: { val: `${w}+${n}/${d}` },
    ...(level === 1 ? { visual: wholes(N, d) } : {}),
    hints: ['המכנה לא משתנה. את המונה מקבלים כך: כופלים את המספר השלם במכנה, ומוסיפים את המונה.', `$${w} * ${d} + ${n} = ${N}$`],
    solution: sol,
  });
}

/* ---------- שלב 8 · משבר מדומה למספר מעורב   (סרטון: 23/5 = 4⅗, 17/8 = 2⅛, 5/2 = 2½) ---------- */
function toMixed(level, ctx = {}) {
  const t = kind(ctx, 'tm', level === 1 ? ['pic', 'convert', 'pic'] : level === 2 ? ['convert', 'whole', 'convert', 'between'] : ['convert', 'story', 'between', 'convert']);
  const d = t === 'story' ? rnd(3, 8) : level === 1 ? rnd(2, 5) : level === 2 ? rnd(2, 9) : rnd(4, 12), w = level === 1 ? rnd(1, 2) : level === 2 ? rnd(1, 5) : rnd(3, 9), r = coprimeTo(d), N = w * d + r;
  const sol = [{ t: `כמה פעמים $${d}$ נכנס ב־$${N}$? $${w}$ פעמים:` }, { m: `${w} * ${d} = ${w * d}` }, { t: 'השארית:' }, { m: `${N} - ${w * d} = ${r}` }, { t: `כלומר יש $${w}$ שלמים, ועוד $${r}$ חלקים של $${fr(1, d)}$:` }, { m: `${fr(N, d)} = ${mixed(w, r, d)}` }];
  if (t === 'whole') {
    const W = rnd(2, 9), D = rnd(2, 9);
    return inp({
      prompt: `השבר $${fr(W * D, D)}$ שווה למספר שלם. לאיזה?`, answer: W, check: { val: `${W * D}/${D}` },
      hints: [`כמה פעמים $${D}$ נכנס ב־$${W * D}$?`],
      solution: [{ t: `$${D}$ נכנס ב־$${W * D}$ בדיוק $${W}$ פעמים, בלי שארית ($${W} * ${D} = ${W * D}$):` }, { m: `${fr(W * D, D)} = ${W}` }],
    });
  }
  if (t === 'between') {
    const right = `בין $${w}$ ל־$${w + 1}$`;
    const { choices, correct } = choose(right, shuffle([`בין $${w - 1}$ ל־$${w}$`, `בין $${w + 1}$ ל־$${w + 2}$`, `בין $${d}$ ל־$${d + 1}$`, `בין $${r}$ ל־$${r + 1}$`]));
    return cho({
      prompt: `בין אילו שני מספרים שלמים נמצא השבר $${fr(N, d)}$?`, choices, correct, check: { between: F(N, d) },
      hints: [`כתבו את $${fr(N, d)}$ כמספר מעורב.`, `$${fr(N, d)} = ${mixed(w, r, d)}$`],
      solution: [...sol, { t: `זה יותר מ־$${w}$ ופחות מ־$${w + 1}$.` }],
    });
  }
  if (t === 'story') {
    const words = DEN_WORDS[d] ? DEN_WORDS[d][1] : 'חלקים', p = who();
    return inp({
      prompt: `ל${p.n} יש $${N}$ ${d === 2 ? 'חצאים' : words} של פיצה (כל ${DEN_WORDS[d][2] ? 'אחת' : 'אחד'} $${fr(1, d)}$ פיצה). כמה פיצות זה? כתבו כמספר מעורב.`, label: 'פיצות:', answer: F(N, d), note: NOTE_MIXED, want: { form: 'mixed' }, check: { val: `${N}/${d}` },
      hints: [`$${d}$ חלקים כאלה הם פיצה שלמה. כמה פיצות שלמות אפשר להרכיב מ־$${N}$ חלקים?`, `$${w} * ${d} = ${w * d}$\nונשארים $${r}$ חלקים.`],
      solution: sol,
    });
  }
  return inp({
    prompt: t === 'pic' ? `בציור יש $${fr(N, d)}$ עוגה. כתבו את זה כמספר מעורב.` : `כתבו את $${fr(N, d)}$ כמספר מעורב.`, label: 'מספר מעורב:',
    ...(t === 'pic' ? { visual: wholes(N, d) } : {}), answer: F(N, d), note: NOTE_MIXED, want: { form: 'mixed' }, check: { val: `${N}/${d}` },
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
      prompt: `כמה ${unit} הם $${fr(a, b)}$ ${what}?`, label: `${unit}:`, answer: a * s, check: { val: `${a}/${b}*${total}` },
      hints: [`ב${what} יש $${total}$ ${unit}.`, `$${fr(1, b)}$ ${what} הם $${s}$ ${unit}:\n$${total} : ${b} = ${s}$`],
      solution: [{ t: `ב${what} יש $${total}$ ${unit}. מחלקים ל־$${b}$ חלקים שווים:` }, { m: `${total} : ${b} = ${s}` }, ...(a > 1 ? [{ t: `לוקחים $${a}$ חלקים כאלה:` }, { m: `${a} * ${s} = ${a * s}` }] : []), { t: `כלומר $${fr(a, b)}$ ${what} הם $${a * s}$ ${unit}.` }],
    });
  }
  const b = level === 1 ? rnd(2, 5) : rnd(2, 8), s = level === 1 ? rnd(2, 5) : t === 'rest' ? rnd(Math.max(2, Math.ceil(16 / b)), Math.floor(40 / b)) : rnd(2, 12), T = b * s; // בכיתה עד 40 תלמידים
  const a = t === 'unit' ? 1 : coprimeTo(b), part = a * s;
  const core = [{ t: `מחלקים את $${T}$ ל־$${b}$ חלקים שווים:` }, { m: `${T} : ${b} = ${s}` }, ...(a > 1 ? [{ t: `$${fr(a, b)}$ זה $${a}$ חלקים כאלה:` }, { m: `${a} * ${s} = ${part}` }] : [])];
  if (t === 'unit' || t === 'nonunit') {
    return inp({
      prompt: `כמה זה $${fr(a, b)}$ מ־$${T}$?`, ...(level === 1 && T <= 24 ? { visual: dotGroups(T, b, a) } : {}), answer: part, check: { val: `${a}/${b}*${T}` },
      hints: [`$${fr(1, b)}$ מ־$${T}$: מחלקים את $${T}$ ל־$${b}$ חלקים שווים.`, `$${T} : ${b} = ${s}$${a > 1 ? `\nועכשיו לוקחים $${a}$ חלקים כאלה.` : ''}`],
      solution: [...core, { ok: `$${fr(a, b)}$ מ־$${T}$ זה $${part}$ ✓` }],
    });
  }
  if (t === 'story') {
    const p = who();
    return inp({
      prompt: `ל${p.n} יש $${T}$ שקלים. ${g(p, 'הוא רוצה', 'היא רוצה')} לחסוך $${fr(a, b)}$ מהכסף לטיול. כמה שקלים ${g(p, 'יחסוך', 'תחסוך')}?`, label: 'שקלים:', answer: part, check: { val: `${a}/${b}*${T}` },
      hints: [`מחלקים את $${T}$ השקלים ל־$${b}$ חלקים שווים.`, `כל חלק הוא $${s}$ שקלים.`],
      solution: [...core, { t: `${p.n} ${g(p, 'יחסוך', 'תחסוך')} $${part}$ שקלים.` }],
    });
  }
  if (t === 'rest') {
    const boys = Math.random() < 0.5;
    return inp({
      prompt: `בכיתה יש $${T}$ תלמידים, ו־$${fr(a, b)}$ מהם ${boys ? 'בנים' : 'בנות'}. כמה ${boys ? 'בנות' : 'בנים'} יש בכיתה?`, answer: T - part, check: { val: `${T}-${a}/${b}*${T}` },
      hints: [`קודם מחשבים כמה ${boys ? 'בנים' : 'בנות'}: $${fr(a, b)}$ מ־$${T}$.`, `$${fr(a, b)}$ מ־$${T}$ זה $${part}$. כל השאר הם ${boys ? 'בנות' : 'בנים'}.`],
      solution: [...core, { t: `יש $${part}$ ${boys ? 'בנים' : 'בנות'}, ולכן ${boys ? 'בנות' : 'בנים'} יש:` }, { m: `${T} - ${part} = ${T - part}` }],
    });
  }
  // inverse: חלק ידוע, מוצאים את השלם
  const A = level === 3 ? coprimeTo(b) : 1, P = A * s;
  return inp({
    prompt: `$${fr(A, b)}$ מהתלמידים בבית הספר הם $${P}$ תלמידים. כמה תלמידים יש בבית הספר?`, label: 'תלמידים:', answer: T, check: { val: `${P}/${A}*${b}` },
    hints: [A > 1 ? `$${A}$ חלקים הם $${P}$ תלמידים. כמה תלמידים בחלק אחד?` : `חלק אחד מתוך $${b}$ הוא $${P}$ תלמידים.`, A > 1 ? `$${P} : ${A} = ${s}$\nובכל בית הספר יש $${b}$ חלקים כאלה.` : `בכל בית הספר יש $${b}$ חלקים כאלה: $${b} * ${s}$.`],
    solution: [...(A > 1 ? [{ t: `$${A}$ חלקים (מתוך $${b}$) הם $${P}$ תלמידים, אז בחלק אחד יש:` }, { m: `${P} : ${A} = ${s}` }] : [{ t: `חלק אחד מתוך $${b}$ הוא $${s}$ תלמידים.` }]), { t: `בבית הספר יש $${b}$ חלקים כאלה:` }, { m: `${b} * ${s} = ${T}` }, { ok: `בדיקה: $${fr(A, b)}$ מ־$${T}$ זה $${P}$ ✓` }],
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
const range = (a, b) => new Set(Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i));

/* ---------- שלב 1 · חיבור וחיסור כשהמכנה שווה   (סרטון: 1/4 + 1/4, 2/5 + 1/5, 3/7 − 2/7) ---------- */
function sameDen(level, ctx = {}) {
  const t = kind(ctx, 'sd', level === 1 ? ['add', 'sub', 'add'] : level === 2 ? ['three', 'storyAdd', 'sub', 'add'] : ['oneMinus', 'storyLeft', 'three', 'sub']);
  const d = level === 1 ? rnd(3, 9) : rnd(4, 12);
  const opSol = (terms, ops, r) => [
    { t: `למכנים יש אותו מספר, $${d}$, אז המכנה נשאר $${d}$ ו${ops.every(o => o === '+') ? 'מחברים' : ops.every(o => o === '-') ? 'מחסרים' : 'מחשבים'} רק את המונים:` },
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
      hints: [`שלם אחד הוא $${fr(d, d)}$: כל $${d}$ החלקים.`, `$${fr(d, d)} - ${fr(a, d)}$`],
      solution: [{ t: `שלם אחד הוא $${fr(d, d)}$. עכשיו למכנים יש אותו מספר:` }, { m: `1 - ${fr(a, d)} = ${fr(d, d)} - ${fr(a, d)} = ${fr(d - a, d)}` }, ...tidy(d - a, d)],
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
    hints: [`יחד הם אכלו $${fr(a, d)} + ${fr(b, d)} = ${fr(a + b, d)}$.`, ...(left ? [`הפיצה כולה היא $${fr(d, d)}$. כמה נשאר?`] : [])],
    solution: left
      ? [{ m: `${fr(a, d)} + ${fr(b, d)} = ${fr(a + b, d)}` }, { t: `הפיצה כולה היא $${fr(d, d)}$, ולכן נשאר:` }, { m: `${fr(d, d)} - ${fr(a + b, d)} = ${fr(r, d)}` }, ...tidy(r, d)]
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
      hints: [`מחפשים את המספר הקטן ביותר ש־$${dens.join('$, $')}$ נכנסים בו בלי שארית.`, `רושמים את הכפולות של $${Math.max(...dens)}$ ובודקים כל אחת.`],
      solution: multiplesLine(dens, L),
    });
  }
  const [b, d] = dens, [a, c] = nums;
  if (t === 'expand') {
    const target = b === L ? d : b, num = target === b ? a : c;
    return inp({
      prompt: `המכנה המשותף של $${fr(a, b)}$ ו־$${fr(c, d)}$ הוא $${L}$. השלימו:\n$${fr(num, target)} = ${fr('?', L)}$`, label: 'המונה:', answer: num * (L / target), check: { val: `${num}/${target}*${L}` },
      hints: [`במה כופלים את $${target}$ כדי לקבל $${L}$? ב־$${L / target}$.`, `כופלים גם את המונה: $${num} * ${L / target}$.`],
      solution: [expandLine(num, target, L), { ok: `כפלנו את המונה ואת המכנה באותו מספר, אז השבר לא השתנה ✓` }],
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
    S.push({ t: `המכנים שונים. המכנה המשותף הקטן ביותר של $${b}$ ו־$${d}$ הוא $${L}$.${b === L || d === L ? ` (המכנה $${L}$ כבר מתאים.)` : ''}` });
    [expandLine(a, b, L), expandLine(c, d, L)].filter(Boolean).forEach(x => S.push(x));
    S.push({ t: `עכשיו המכנים שווים, אז ${op === '+' ? 'מחברים' : 'מחסרים'} את המונים:` });
  } else S.push({ t: `המכנים שווים, אז ${op === '+' ? 'מחברים' : 'מחסרים'} את המונים:` });
  S.push({ m: `${fr(a, b)} ${op} ${fr(c, d)} = ${fr(A, L)} ${op} ${fr(C, L)} = ${fr(R, L)}`.replace(`${fr(a, b)} ${op} ${fr(c, d)} = ${fr(a, b)} ${op} ${fr(c, d)} = `, `${fr(a, b)} ${op} ${fr(c, d)} = `) });
  return { L, A, C, R, steps: [...S, ...tidy(R, L)] };
}
function diffDen(level, ctx = {}) {
  const t = kind(ctx, 'dd', level === 1 ? ['contained', 'contained', 'containedSub'] : level === 2 ? ['coprime', 'coprimeSub', 'story', 'contained'] : ['lcm', 'lcmSub', 'story', 'coprime']);
  const sub = /Sub$/.test(t) || (t === 'story' && Math.random() < 0.5);
  const type = t === 'story' ? (level === 3 ? 'lcm' : 'coprime') : t.replace('Sub', '');
  let b, d, a, c;
  for (;;) {
    [b, d] = twoDens(type); a = coprimeTo(b); c = coprimeTo(d);
    const v = sub ? F(a, b).sub(F(c, d)) : F(a, b).add(F(c, d));
    if (sub ? v.valueOf() > 0 : v.valueOf() < 1) break;
  }
  const op = sub ? '-' : '+', { L, R, steps } = addSteps(a, b, c, d, op), ans = F(R, L);
  const known = sub ? [] : [{ v: F(a + c, b + d), msg: ADD_DEN_MSG }];
  if (t === 'story') {
    const p = who();
    const prompt = sub
      ? `בבקבוק היו $${fr(a, b)}$ ליטר מיץ. ${p.n} ${g(p, 'שתה', 'שתתה')} $${fr(c, d)}$ ליטר. כמה מיץ נשאר בבקבוק?`
      : `${p.n} ${g(p, 'הלך', 'הלכה')} $${fr(a, b)}$ ק״מ, ואחר כך עוד $${fr(c, d)}$ ק״מ. כמה ק״מ ${g(p, 'הלך', 'הלכה')} בסך הכול?`;
    return inp({
      prompt, label: sub ? 'ליטר:' : 'ק״מ:', answer: ans, want: { simplest: 'nudge' }, check: { val: `${a}/${b}${op}${c}/${d}` }, known,
      hints: [`זה התרגיל $${fr(a, b)} ${op} ${fr(c, d)}$.`, `המכנה המשותף הקטן ביותר של $${b}$ ו־$${d}$ הוא $${L}$.`],
      solution: [{ m: `${fr(a, b)} ${op} ${fr(c, d)}` }, ...steps],
    });
  }
  return inp({
    prompt: `חשבו:\n$${fr(a, b)} ${op} ${fr(c, d)}$`, answer: ans, want: { simplest: 'nudge' }, check: { val: `${a}/${b}${op}${c}/${d}` }, known,
    hints: ['קודם מביאים את שני השברים למכנה משותף.', `המכנה המשותף הקטן ביותר של $${b}$ ו־$${d}$ הוא $${L}$.`, [b !== L ? `$${fr(a, b)} = ${fr(a * (L / b), L)}$` : '', d !== L ? `$${fr(c, d)} = ${fr(c * (L / d), L)}$` : ''].filter(Boolean).join('\n')],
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
    known: [{ v: F(a + c, b + d), msg: ADD_DEN_MSG }],
    hints: [b === d ? 'המכנים שווים: מחברים את המונים.' : `קודם מביאים למכנה משותף: $${L}$.`, `יוצא $${fr(R, L)}$. המונה גדול מהמכנה, אז זה יותר מ־1.`, `כמה פעמים $${M(F(R, L)).includes('/') ? F(R, L).d : L}$ נכנס ב־$${F(R, L).n}$? זה מספר השלמים.`],
  };
  if (t === 'story') {
    return inp({ ...base, prompt: `לעוגה צריך $${fr(a, b)}$ כוס סוכר, ולקרם צריך עוד $${fr(c, d)}$ כוס. כמה כוסות סוכר צריך בסך הכול? כתבו כמספר מעורב.`, label: 'כוסות:', solution: [{ m: `${fr(a, b)} + ${fr(c, d)}` }, ...steps] });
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
    [b, d] = twoDens(type); a = coprimeTo(b); c = coprimeTo(d);
    w1 = rnd(isSub ? 2 : 1, level === 1 ? 6 : 9); w2 = rnd(1, isSub ? w1 - 1 : (level === 1 ? 6 : 9));
    const fa = F(a, b), fc = F(c, d), sumF = fa.add(fc), res = isSub ? F(w1).add(fa).sub(F(w2).add(fc)) : F(w1).add(fa).add(F(w2).add(fc));
    const carry = sumF.valueOf() > 1, borrow = fa.valueOf() < fc.valueOf();
    ok = !res.isInt() && res.valueOf() > 0 && (isSub ? (t === 'borrow' || t === 'story' ? borrow : !borrow) : (t === 'carry' ? carry : t === 'story' ? true : !carry));
  } while (!ok);
  const fa = F(a, b), fc = F(c, d), ans = isSub ? F(w1).add(fa).sub(F(w2).add(fc)) : F(w1).add(fa).add(F(w2).add(fc));
  const A = mixed(w1, a, b), C = mixed(w2, c, d), op = isSub ? '-' : '+', L = lcm(b, d);
  let sol;
  const borrowNeeded = isSub && fa.valueOf() < fc.valueOf();
  if (borrowNeeded) {
    const N1 = w1 * b + a, N2 = w2 * d + c;
    sol = [{ t: `$${fr(a, b)}$ קטן מ־$${fr(c, d)}$, אז נהפוך את שני המספרים לשברים מדומים:` }, { m: `${A} = ${fr(N1, b)}` }, { m: `${C} = ${fr(N2, d)}` }, ...addSteps(N1, b, N2, d, '-').steps];
  } else {
    const W = isSub ? w1 - w2 : w1 + w2, part = addSteps(a, b, c, d, op), fracPart = F(part.R, part.L);
    sol = [{ t: `${isSub ? 'מחסרים' : 'מחברים'} את השלמים לחוד ואת השברים לחוד.` }, { m: `${w1} ${op} ${w2} = ${W}` }, ...part.steps.filter(s => !(s.t && /גדול מ־1/.test(s.t)) && !(s.m && s.m.startsWith(`${M(fracPart)} = ${MX(fracPart)}`)))];
    if (fracPart.valueOf() > 1) {
      const extra = fracPart.sub(1);
      sol.push({ t: 'השברים יחד יוצאים יותר משלם:' }, { m: `${M(fracPart)} = ${MX(fracPart)}` }, { t: 'אז מעבירים שלם אחד לשלמים:' }, { m: `${W} + ${MX(fracPart)} = ${W + 1}${M(extra)}` });
    } else sol.push({ m: `${A} ${op} ${C} = ${MX(ans)}` });
  }
  const base = { answer: ans, note: NOTE_MIXED, want: { simplest: 'nudge', mixedNudge: true }, check: { val: `(${w1}+${a}/${b})${op}(${w2}+${c}/${d})` } };
  const hints = borrowNeeded
    ? [`$${fr(a, b)}$ קטן מ־$${fr(c, d)}$, אז אי אפשר לחסר את השברים לחוד. כדאי להפוך את שני המספרים לשברים מדומים.`, `$${A} = ${fr(w1 * b + a, b)}$\n$${C} = ${fr(w2 * d + c, d)}$`]
    : [`${isSub ? 'מחסרים' : 'מחברים'} את השלמים לחוד ואת השברים לחוד.`, b === d ? `השברים: $${fr(a, b)} ${op} ${fr(c, d)}$` : `לשברים צריך מכנה משותף: $${L}$.`];
  if (t === 'story') {
    const p = who(), q = who(p);
    const prompt = isSub
      ? `בבקבוק גדול היו $${A}$ ליטר מים. בטיול שתו $${C}$ ליטר. כמה ליטר מים נשארו?`
      : `${p.n} ${g(p, 'רכב', 'רכבה')} על אופניים $${A}$ ק״מ לבית הספר, ואחר כך $${C}$ ק״מ לבית של ${q.n}. כמה ק״מ ${g(p, 'רכב', 'רכבה')} בסך הכול?`;
    return inp({ ...base, prompt, label: isSub ? 'ליטר:' : 'ק״מ:', hints, solution: [{ m: `${A} ${op} ${C}` }, ...sol] });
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
      hints: [`$${fr(a, b)} * ${T}$ זה $${fr(a, b)}$ מ־$${T}$, כמו שלמדנו ב"שבר מכמות".`, `$${T} : ${b} = ${T / b}$${a > 1 ? `\nועכשיו לוקחים $${a}$ חלקים כאלה.` : ''}`],
      solution: [{ m: `${fr(a, b)} * ${T} = ${fr(`${a} * ${T}`, b)} = ${fr(a * T, b)} = ${(a * T) / b}` }, { t: 'או בדרך של שבר מכמות:' }, { m: `${T} : ${b} = ${T / b}` }, ...(a > 1 ? [{ m: `${a} * ${T / b} = ${(a * T) / b}` }] : [])],
    });
  }
  if (t === 'mixed') {
    const d = rnd(2, 6), n = coprimeTo(d), w = rnd(1, 4), k = rnd(2, 5), N = w * d + n;
    return inp({
      prompt: `חשבו:\n$${k} * ${mixed(w, n, d)}$`, answer: F(k * N, d), want: { simplest: 'nudge' }, check: { val: `${k}*(${w}+${n}/${d})` },
      hints: [`קודם הופכים את $${mixed(w, n, d)}$ לשבר מדומה: $${fr(N, d)}$.`, `$${k} * ${fr(N, d)} = ${fr(k * N, d)}$`],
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
      prompt: `לכל עוגה צריך $${fr(a, d)}$ כוס קמח. כמה כוסות קמח צריך ל־$${k}$ עוגות?`, label: 'כוסות:', answer: F(k * a, d), want: { simplest: 'nudge' }, check: { val: `${k}*${a}/${d}` }, known: known(k, a, d),
      hints: [`זה התרגיל $${k} * ${fr(a, d)}$.`, `$${k}$ פעמים $${fr(a, d)}$ זה $${fr(k * a, d)}$.`],
      solution: [{ m: `${k} * ${fr(a, d)}` }, ...timesSol(k, a, d)],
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
  if (t === 'half') {
    const k = pick([2, 2, 3, 4]), b = rnd(2, 9), a = coprimeTo(b), word = { 2: 'חצי', 3: 'שליש', 4: 'רבע' }[k];
    return inp({
      prompt: `כמה זה ${word} מ־$${fr(a, b)}$?`, answer: F(a, k * b), want: { simplest: 'nudge' }, check: { val: `${a}/${b}/${k}` },
      hints: [`${word} מ־משהו זה $${fr(1, k)}$ כפול המשהו.`, `$${fr(1, k)} * ${fr(a, b)}$`],
      solution: [{ t: `${word} מ־$${fr(a, b)}$ זה:` }, ...mulSol(1, k, a, b)],
    });
  }
  if (t === 'mixed') {
    const d = rnd(2, 5), n = coprimeTo(d), w = rnd(1, 3), N = w * d + n, bb = rnd(2, 9), aa = coprimeTo(bb);
    return inp({
      prompt: `חשבו:\n$${mixed(w, n, d)} * ${fr(aa, bb)}$`, answer: F(N * aa, d * bb), want: { simplest: 'nudge' }, check: { val: `(${w}+${n}/${d})*${aa}/${bb}` },
      hints: [`קודם הופכים את $${mixed(w, n, d)}$ לשבר מדומה: $${fr(N, d)}$.`, `$${fr(N, d)} * ${fr(aa, bb)}$`],
      solution: [{ m: `${mixed(w, n, d)} = ${fr(N, d)}` }, ...mulSol(N, d, aa, bb)],
    });
  }
  let a, b, c, d;
  if (t === 'basic' || t === 'story') {
    do { b = rnd(2, 9); d = rnd(2, 9); a = coprimeTo(b); c = coprimeTo(d); } while (gcd(a, d) > 1 || gcd(c, b) > 1 || (t === 'story' && Math.random() < 0.5 && gcd(c, b) === 1 && level === 3));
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
    return inp({
      prompt: `$${fr(a, b)}$ מהגינה מכוסה בפרחים, ו־$${fr(c, d)}$ מהפרחים אדומים. איזה חלק מכל הגינה מכוסה בפרחים אדומים?`, answer: F(a * c, b * d), want: { simplest: 'nudge' }, check: { val: `${a}/${b}*${c}/${d}` },
      hints: [`$${fr(c, d)}$ מתוך $${fr(a, b)}$ זה $${fr(c, d)} * ${fr(a, b)}$.`],
      solution: [{ t: `החלק של הפרחים האדומים: $${fr(c, d)}$ מתוך $${fr(a, b)}$ מהגינה.` }, ...mulSol(a, b, c, d)],
    });
  }
  return inp({
    prompt: `חשבו:\n$${fr(a, b)} * ${fr(c, d)}$`, answer: F(a * c, b * d), want: { simplest: 'nudge' }, check: { val: `${a}/${b}*${c}/${d}` },
    hints: ['כופלים מונה במונה ומכנה במכנה. בכפל לא צריך מכנה משותף.', `$${fr(`${a} * ${c}`, `${b} * ${d}`)}$`, ...(gcd(a, d) > 1 || gcd(c, b) > 1 ? ['אפשר לצמצם לפני שכופלים, ואז המספרים קטנים יותר.'] : [])],
    solution: mulSol(a, b, c, d),
  });
}

/* ---------- שלב 8 · חילוק שברים   (סרטון: לחלק בשבר זה לכפול בהופכי; 7/8 : 1/4 = 7/2; 2 : 1/3 = 6) ---------- */
function fracDiv(level, ctx = {}) {
  const t = kind(ctx, 'dv', level === 1 ? ['recip', 'wholeByUnit', 'recip'] : level === 2 ? ['fracByFrac', 'fracByWhole', 'wholeByFrac', 'wholeByUnit'] : ['mixed', 'story', 'fracByFrac', 'wholeByFrac']);
  const RECIP = 'לחלק בשבר זה לכפול בהופכי שלו: הופכים את השבר השני (המונה והמכנה מתחלפים), וכופלים.';
  const divSol = (a, b, c, d) => [{ t: `לחלק בשבר זה לכפול בהופכי שלו. ההופכי של $${fr(c, d)}$ הוא $${fr(d, c)}$:` }, { m: `${fr(a, b)} : ${fr(c, d)} = ${fr(a, b)} * ${fr(d, c)} = ${fr(`${a} * ${d}`, `${b} * ${c}`)} = ${fr(a * d, b * c)}` }, ...tidy(a * d, b * c), ...crossSteps(a, b, d, c)];
  const noFlip = (a, b, c, d) => [{ v: F(a * c, b * d), msg: 'בחילוק לא כופלים בשבר עצמו, אלא בהופכי שלו (המונה והמכנה מתחלפים).' }];
  if (t === 'recip') {
    const form = level === 1 ? pick(['frac', 'frac', 'whole']) : pick(['frac', 'mixed']);
    if (form === 'whole') {
      const k = rnd(2, 12);
      return inp({ prompt: `מה ההופכי של $${k}$?`, answer: F(1, k), note: NOTE_FRAC, check: { val: `1/${k}` }, hints: [`$${k}$ זה כמו $${fr(k, 1)}$.`, 'הופכים את השבר: המונה והמכנה מתחלפים.'], solution: [{ m: `${k} = ${fr(k, 1)}` }, { t: 'הופכים את המונה והמכנה:' }, { m: fr(1, k) }, { ok: `בדיקה: $${k} * ${fr(1, k)} = 1$ ✓` }] });
    }
    if (form === 'mixed') {
      const d = rnd(2, 7), n = coprimeTo(d), w = rnd(1, 4), N = w * d + n;
      return inp({ prompt: `מה ההופכי של $${mixed(w, n, d)}$?`, answer: F(d, N), note: NOTE_FRAC, check: { val: `1/(${w}+${n}/${d})` }, hints: ['קודם כותבים את המספר המעורב כשבר מדומה.', `$${mixed(w, n, d)} = ${fr(N, d)}$. עכשיו הופכים.`], solution: [{ m: `${mixed(w, n, d)} = ${fr(N, d)}` }, { t: 'הופכים את המונה והמכנה:' }, { m: fr(d, N) }] });
    }
    const b = rnd(2, 12), a = coprimeTo(b);
    return inp({ prompt: `מה ההופכי של $${fr(a, b)}$?`, answer: F(b, a), check: { val: `${b}/${a}` }, hints: ['כדי למצוא הופכי, מחליפים בין המונה למכנה.'], solution: [{ t: 'מחליפים בין המונה למכנה:' }, { m: `${fr(a, b)} \u2192 ${fr(b, a)}` }, ...(a > 1 && b > a ? [{ t: `אפשר לכתוב את זה גם כמספר מעורב: $${MX(F(b, a))}$.` }] : []), { ok: `בדיקה: $${fr(a, b)} * ${fr(b, a)} = 1$ ✓` }] });
  }
  if (t === 'wholeByUnit') {
    const d = rnd(2, level === 1 ? 4 : 8), k = rnd(2, level === 1 ? 3 : 6);
    return inp({
      prompt: `חשבו:\n$${k} : ${fr(1, d)}$`, ...(level === 1 ? { visual: wholes(k * d, d, { aria: `${k} עיגולים, כל אחד מחולק ל־${d} חלקים` }) } : {}), answer: k * d, check: { val: `${k}/(1/${d})` },
      hints: [`השאלה היא: כמה פעמים $${fr(1, d)}$ נכנס ב־$${k}$?`, `בכל שלם יש $${d}$ חלקים של $${fr(1, d)}$.`],
      solution: [{ t: `בכל שלם יש $${d}$ חלקים של $${fr(1, d)}$, אז ב־$${k}$ שלמים יש $${k * d}$ חלקים כאלה:` }, { m: `${k} * ${d} = ${k * d}` }, { t: 'ובדרך של ההופכי:' }, { m: `${k} : ${fr(1, d)} = ${k} * ${fr(d, 1)} = ${k * d}` }],
    });
  }
  let a, b, c, d;
  if (t === 'fracByWhole') {
    b = rnd(2, 9); a = coprimeTo(b); const k = rnd(2, 6);
    return inp({
      prompt: `חשבו:\n$${fr(a, b)} : ${k}$`, answer: F(a, b * k), want: { simplest: 'nudge' }, check: { val: `${a}/${b}/${k}` }, known: [{ v: F(a * k, b), msg: 'בחילוק לא כופלים במספר, אלא בהופכי שלו.' }],
      hints: [`$${k}$ זה $${fr(k, 1)}$, וההופכי שלו הוא $${fr(1, k)}$.`, `$${fr(a, b)} * ${fr(1, k)}$`],
      solution: [{ m: `${k} = ${fr(k, 1)}` }, ...divSol(a, b, k, 1)],
    });
  }
  if (t === 'wholeByFrac' || t === 'story') {
    d = rnd(2, 9); c = coprimeTo(d, 2 <= d - 1 ? 2 : 1); const k = c * rnd(1, 4) * (t === 'story' ? 1 : pick([1, 1, 2]));
    const wholeK = t === 'story' ? c * rnd(1, 4) : k;
    if (t === 'story') {
      const [what, unit] = pick([['ליטר מיץ', 'בקבוקים של'], ['מטר של חבל', 'חתיכות של']]);
      const K = wholeK, ansS = F(K * d, c);
      return inp({
        prompt: what === 'ליטר מיץ' ? `יש $${K}$ ליטר מיץ. כמה בקבוקים של $${fr(c, d)}$ ליטר אפשר למלא?` : `חבל באורך $${K}$ מטר חותכים לחתיכות של $${fr(c, d)}$ מטר. כמה חתיכות יוצאות?`,
        label: what === 'ליטר מיץ' ? 'בקבוקים:' : 'חתיכות:', answer: ansS, want: { simplest: 'nudge' }, check: { val: `${K}/(${c}/${d})` }, known: noFlip(K, 1, c, d),
        hints: [`זה התרגיל $${K} : ${fr(c, d)}$: כמה פעמים $${fr(c, d)}$ נכנס ב־$${K}$?`, `$${K} : ${fr(c, d)} = ${K} * ${fr(d, c)}$`],
        solution: [{ m: `${K} : ${fr(c, d)}` }, ...divSol(K, 1, c, d).map(s => (s.m ? { m: s.m.replaceAll(fr(K, 1), String(K)) } : s))],
      });
    }
    return inp({
      prompt: `חשבו:\n$${k} : ${fr(c, d)}$`, answer: F(k * d, c), want: { simplest: 'nudge' }, check: { val: `${k}/(${c}/${d})` }, known: noFlip(k, 1, c, d),
      hints: [RECIP, `$${k} * ${fr(d, c)}$`],
      solution: [{ m: `${k} = ${fr(k, 1)}` }, ...divSol(k, 1, c, d)],
    });
  }
  if (t === 'mixed') {
    for (;;) { const dd = rnd(2, 6), n = coprimeTo(dd), w = rnd(1, 3), N = w * dd + n, D = rnd(2, 10), C = coprimeTo(D); if (F(N, dd).div(F(C, D)).valueOf() < 20) { a = N; b = dd; c = C; d = D; var W = w, Nn = n; break; } }
    return inp({
      prompt: `חשבו:\n$${mixed(W, Nn, b)} : ${fr(c, d)}$`, answer: F(a * d, b * c), want: { simplest: 'nudge' }, check: { val: `(${W}+${Nn}/${b})/(${c}/${d})` }, known: noFlip(a, b, c, d),
      hints: [`קודם הופכים את $${mixed(W, Nn, b)}$ לשבר מדומה: $${fr(a, b)}$.`, RECIP],
      solution: [{ m: `${mixed(W, Nn, b)} = ${fr(a, b)}` }, ...divSol(a, b, c, d)],
    });
  }
  // fracByFrac
  do { b = rnd(2, 9); d = rnd(2, 9); a = coprimeTo(b); c = coprimeTo(d); } while (F(a, b).eq(F(c, d)));
  return inp({
    prompt: `חשבו:\n$${fr(a, b)} : ${fr(c, d)}$`, answer: F(a * d, b * c), want: { simplest: 'nudge' }, check: { val: `(${a}/${b})/(${c}/${d})` }, known: noFlip(a, b, c, d),
    hints: [RECIP, `ההופכי של $${fr(c, d)}$ הוא $${fr(d, c)}$.`, `$${fr(a, b)} * ${fr(d, c)}$`],
    solution: divSol(a, b, c, d),
  });
}

/* ======================================================================
   ייצוא
   ====================================================================== */
// "1 חלקים" ← "חלק אחד", וכדומה
const FRAC_ONE = { חצאים: 'חצי אחד', שלישים: 'שליש אחד', רבעים: 'רבע אחד', חמישיות: 'חמישית אחת', שישיות: 'שישית אחת', שביעיות: 'שביעית אחת', שמיניות: 'שמינית אחת', תשיעיות: 'תשיעית אחת', עשיריות: 'עשירית אחת' };
const ONE = [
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

export const UNIT_A = {
  id: 'fractions-1',
  title: 'היכרות עם שברים',
  grade: 'כיתות ד׳–ה׳',
  blurb: 'מונה ומכנה, שברים שווים, צמצום, השוואה, מספרים מעורבים ושבר מכמות.',
  steps: [
    { title: 'מונה ומכנה', gen: 'numDen', about: 'בשבר ${3/4}$ המכנה (המספר שמתחת לקו) אומר לכמה חלקים שווים חילקו את השלם, והמונה (המספר שמעל הקו) אומר כמה חלקים לקחו: שלושה רבעים מהעוגה.', video: { id: 'qtQjIQUO9ic', title: 'מונה ומכנה של שבר', dur: '2:31' } },
    { title: 'איזה חלק מהשלם?', gen: 'parts', about: 'חותכים מחומש ל־5 חתיכות שוות ומורידים 2: נשארו 3 חתיכות מתוך 5, כלומר ${3/5}$ מהמחומש. סופרים כמה חלקים שווים יש בסך הכול, וכמה מהם לוקחים.', video: { id: '95YB5MB5duw', title: 'זיהוי חלקי שברים', dur: '2:47' } },
    { title: 'שברים שווים', gen: 'equiv', about: '${1/2}$, ${2/4}$ ו־${4/8}$ הם אותה כמות של עוגה. כשכופלים את המונה ואת המכנה באותו מספר, מקבלים שבר שווה: ${5/12} = {15/36}$.', video: { id: '4pa-wTaBDGQ', title: 'שברים שווים', dur: '5:50' } },
    { title: 'צמצום שברים', gen: 'simplify', about: 'מחלקים את המונה ואת המכנה באותו מספר, עד שאין מספר (חוץ מ־1) שנכנס בשניהם: ${48/64} = {3/4}$.', video: { id: 'M6Ko-s2gfcg', title: 'צמצום שברים לערכים קטנים ביותר', dur: '5:42' } },
    { title: 'האם השברים שווים?', gen: 'sameValue', about: 'כדי לבדוק אם ${30/45}$ ו־${54/81}$ שווים, מצמצמים את שניהם עד הסוף. שניהם יוצאים ${2/3}$, ולכן הם שווים.', video: { id: 'aPCob8MLXg0', title: 'השוואת שברים', dur: '2:30' } },
    { title: 'גדול, קטן או שווה?', gen: 'compare', about: 'כשהמכנים שווים, משווים את המונים. כשהם שונים, מביאים למכנה משותף. למשל:\n${3/4} = {9/12}$\n${2/3} = {8/12}$\nולכן ${3/4} > {2/3}$.', video: { id: '0i0ld0FjD4k', title: 'השוואת שברים - 2', dur: '7:08' } },
    { title: 'ממספר מעורב לשבר מדומה', gen: 'toImproper', about: 'בשתיים ורבע עוגות יש 9 רבעים:\n$2{1/4} = {9/4}$\nכופלים את השלם במכנה ומוסיפים את המונה:\n$2 * 4 + 1 = 9$', video: { id: '5j7el8W5TPc', title: 'המרת מספרים מעורבים לשברים מדומים ולהיפך', part: 'החלק הראשון', dur: '5:35', end: 335 } },
    { title: 'משבר מדומה למספר מעורב', gen: 'toMixed', about: 'כמה פעמים 5 נכנס ב־23? 4 פעמים, ונשארים 3. כלומר ארבעה שלמים ועוד שלוש חמישיות:\n${23/5} = 4{3/5}$', video: { id: '5j7el8W5TPc', title: 'המרת מספרים מעורבים לשברים מדומים ולהיפך', part: 'ההמשך, מ־5:35', dur: '3:39', start: 335 } },
    { title: 'שבר מכמות', gen: 'ofQty', about: 'שליש מ־48: מחלקים את 48 לשלושה חלקים שווים, וכל חלק הוא 16. ושני שלישים? שני חלקים כאלה: 32.', video: { id: 'k8BTCjOhoBA', title: 'שברים שווים - דוגמא', dur: '4:51' } },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN_A.length, pass: 8 },
};

export const UNIT_B = {
  id: 'fractions-2',
  title: 'פעולות חשבון בשברים',
  grade: 'כיתות ה׳–ו׳',
  blurb: 'חיבור וחיסור (גם עם מכנה משותף ומספרים מעורבים), כפל וחילוק של שברים.',
  prereq: { id: 'fractions-1', text: 'זו יחידת ההמשך. כדאי לעבור קודם על היחידה' },
  steps: [
    { title: 'חיבור וחיסור, כשהמכנה שווה', gen: 'sameDen', about: 'כשהמכנים שווים, המכנה נשאר כמו שהוא, ורק מחברים (או מחסרים) את המונים: ${2/5} + {1/5} = {3/5}$.', video: { id: 'eZh3hIPjD_s', title: 'חיבור וחיסור שברים', part: 'החלק הראשון', dur: '3:11', end: 191 } },
    { title: 'מכנה משותף', gen: 'lcd', about: 'המכנה המשותף הקטן ביותר של 8 ו־6 הוא המספר הקטן ביותר ששניהם נכנסים בו: 24. אז מרחיבים:\n${2/8} = {6/24}$\n${5/6} = {20/24}$', video: { id: 'WsYVrGTA2hY', title: 'מציאת המכנה המשותף הקטן ביותר', dur: '4:42' } },
    { title: 'חיבור וחיסור, כשהמכנים שונים', gen: 'diffDen', about: 'קודם מביאים למכנה משותף, ואז מחברים את המונים: ${1/2} + {1/3} = {3/6} + {2/6} = {5/6}$.', video: { id: 'eZh3hIPjD_s', title: 'חיבור וחיסור שברים', part: 'ההמשך, מ־3:11', dur: '4:41', start: 191, end: 472 } },
    { title: 'כשהתוצאה גדולה מ־1', gen: 'sumOver1', about: 'כשהמונה גדול מהמכנה, כותבים את התשובה כמספר מעורב. למשל:\n${4/9} + {11/12} = {16/36} + {33/36} = {49/36} = 1{13/36}$', video: { id: 'LZSb-1X1-BE', title: 'חיבור שברים כמספר מעורב', dur: '4:06' } },
    { title: 'חיבור וחיסור מספרים מעורבים', gen: 'mixedOps', about: 'מחברים את השלמים לחוד ואת השברים לחוד. ואם השברים יחד יוצאים יותר משלם, מעבירים שלם אחד לשלמים. למשל:\n$2{1/4} + 1{5/8} = 3{7/8}$', video: { id: 'DZ0Yi_YtD4w', title: 'חיבור מספרים מעורבים - בעיות מילוליות', dur: '3:22' } },
    { title: 'כפל שבר במספר שלם', gen: 'wholeTimes', about: 'כותבים את המספר השלם כשבר, וכופלים מונה במונה ומכנה במכנה. למשל, שש פעמים רבע הם שישה רבעים:\n$6 * {1/4} = {6/1} * {1/4} = {6/4} = 1{1/2}$', video: { id: 'yTrADz-xF4M', title: 'הכפלת שברים ומספרים מעורבים', dur: '4:03' } },
    { title: 'כפל שברים', gen: 'fracTimes', about: 'כופלים מונה במונה ומכנה במכנה, ואפשר גם לצמצם לפני שכופלים. למשל:\n${2/3} * {1/2} = {2/6} = {1/3}$', video: { id: '-L-Dn1MI5tI', title: 'הכפלת שברים', dur: '8:26' } },
    { title: 'חילוק שברים', gen: 'fracDiv', about: 'לחלק בשבר זה לכפול בהופכי שלו:\n${7/8} : {1/4} = {7/8} * {4/1} = {7/2}$\nובשתי פיצות יש שישה שלישים, ולכן:\n$2 : {1/3} = 6$', video: { id: 'QDHl_tA-Thc', title: 'חילוק שברים', dur: '8:59' } },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN_B.length, pass: 8 },
};

// ציורים לראש מסך היחידה
export const artA = () => `<div class="fa-pair">${shape(4, 3, { type: 'pie', aria: 'עיגול שמחולק ל־4, ושלושה חלקים צבועים' })}${shape(8, 6, { type: 'bar', aria: 'פס שמחולק ל־8, ושישה חלקים צבועים' })}</div>`;
export const artB = () => bars([{ d: 2, on: 1 }, { d: 3, on2: 1, on: 0 }, { d: 6, on: 3, on2: range(3, 5) }], { aria: 'חצי ועוד שליש הם חמש שישיות' });
