// inequalities.js · היחידה "אי־שוויונות" (כיתה ח׳): הסימנים, הצבה, ציר המספרים, חיבור וחיסור, כפל וחילוק במספר חיובי ובמספר שלילי,
// כמה שלבים (גם נעלם בשני האגפים וסוגריים), וסיפורים עם "לפחות" ו"לכל היותר".
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בסרטונים ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  כפל: *.  הסימנים: < > ≤ ≥.
// תשובה שהיא אי־שוויון: answer הוא Ineq, ו־ineq אומר איזו אות כתובה לידו (ראו checkIneq ב־exercises.js).

import { rnd, rndNZ, pick, shuffle, term, Q, Ineq, turn } from './exercises.js';
import { numberLine } from './negatives.js';
import { abs, r1, kind, kid, g, minus, neg, sg, str, side, put, tx, num, ineqQ, cho, choT, choP, fixed, choose, txt, svgw } from './helpers.js';

/* ======================================================================
   ציורים
   ====================================================================== */
const spoken = v => (v < 0 ? `מינוס ${-v}` : `${v}`); // בתיאור של ציור
// ציר מספרים עם אי־שוויון: עיגול ריק או מלא במספר at, וקו מודגש לכיוון הפתרונות. small: ציור קטן, לתשובות לבחירה
export function rayLine(op, at, { min, max, tick = 1, every = 1, small = false } = {}) {
  const W = small ? 300 : 400, pad = 28, y = 22, H = 62, span = small ? 3 : 5;
  min ??= Math.floor(at) - span + (small ? 0 : 1);
  max ??= Math.ceil(at) + span - (small ? 0 : 1);
  const X = v => r1(pad + ((v - min) * (W - 2 * pad)) / (max - min)), up = op === '>' || op === '≥', open = op === '<' || op === '>', x = X(at);
  const o = [`<svg class="nl" viewBox="0 0 ${W} ${H}" role="img" aria-label="ציר מספרים: ${open ? 'עיגול ריק' : 'עיגול מלא'} ב־${spoken(at)}, וקו מודגש ${up ? 'ימינה' : 'שמאלה'}">`];
  o.push(`<line class="nl-line" x1="12" y1="${y}" x2="${W - 12}" y2="${y}"/><path class="nl-end" d="M${W - 4},${y} l-10,-5.5 v11 z M4,${y} l10,-5.5 v11 z"/>`);
  for (let v = Math.ceil(min / tick) * tick; v <= max + 1e-9; v += tick) {
    const big = Number.isInteger(v / every);
    o.push(`<line class="nl-tick${v === 0 ? ' z' : ''}" x1="${X(v)}" y1="${y - (big ? 7 : 4)}" x2="${X(v)}" y2="${y + (big ? 7 : 4)}"/>`);
    if (big) o.push(`<text class="nl-lab${v === 0 ? ' z' : ''}" x="${X(v)}" y="${y + 28}" text-anchor="middle">${minus(v)}</text>`);
  }
  const end = up ? W - 14 : 14;
  o.push(`<line class="nl-ray" x1="${x}" y1="${y}" x2="${end}" y2="${y}"/><path class="nl-arrh" d="M${up ? W - 1 : 1},${y} l${up ? -17 : 17},-10 v20 z"/>`);
  o.push(`<circle class="nl-circ${open ? ' open' : ''}" cx="${x}" cy="${y}" r="7.5"/>`);
  return o.join('') + '</svg>';
}
const ray = (a, o) => rayLine(a.op, a.v.valueOf(), o);
// שני מספרים שעוברים יחד אותה פעולה: a < b, ומעל כל אחד חץ למקום החדש שלו
function movePair(from, to, label, aria) {
  const all = [...from, ...to, 0], min = Math.min(...all) - 1, max = Math.max(...all) + 1;
  return numberLine({ min, max, aria, arrows: from.map((f, i) => ({ from: f, to: to[i], label, level: i, cls: i ? 'alt' : '' })), points: from.flatMap((f, i) => [{ v: f, cls: 'ex-from' }, { v: to[i], cls: i ? 'alt' : '' }]) });
}
// שתי ערימות של קוביות, והסימן ביניהן: הצד הפתוח פונה אל הערימה הגדולה
function pilePic(a, b) {
  const C = 20, G = 3, base = 78, o = [];
  const pile = (x0, n) => { for (let k = 0; k < n; k++) o.push(`<rect class="bl-cube" x="${x0 + (k % 4) * (C + G)}" y="${base - (Math.floor(k / 4) + 1) * (C + G)}" width="${C}" height="${C}" rx="2"/>`); o.push(txt(x0 + (Math.min(n, 4) * (C + G) - G) / 2, base + 22, n)); };
  const wa = Math.min(a, 4) * (C + G), s = 24 + wa + 14;
  pile(24, a);
  o.push(a > b ? `<path class="in-sign" d="M${s},${base - 62} L${s + 46},${base - 32} L${s},${base - 2}"/>` : `<path class="in-sign" d="M${s + 46},${base - 62} L${s},${base - 32} L${s + 46},${base - 2}"/>`);
  pile(s + 66, b);
  return svgw(s + 66 + Math.min(b, 4) * (C + G) + 20, base + 34, o.join(''), `${a} קוביות מצד שמאל, ${b} קוביות מצד ימין, והצד הפתוח של הסימן פונה אל ${Math.max(a, b)}`, 1.1);
}

/* ======================================================================
   עזרים
   ====================================================================== */
const OPS = ['<', '>', '≤', '≥'];
const MEAN = { '<': 'קטן מ', '>': 'גדול מ', '≤': 'קטן או שווה ל', '≥': 'גדול או שווה ל' };
const mean = (op, n, v = 'x') => `$${v}$ ${MEAN[op]}־$${n}$`; // "$x$ גדול מ־$5$"
const strict = op => op === '<' || op === '>';
const holds = (op, l, r) => (op === '<' ? l < r : op === '>' ? l > r : op === '≤' ? l <= r : l >= r);
const M = q => Q.of(q).toMath();
const I = (op, v) => new Ineq(op, v);
const OPEN = 'הצד הפתוח של הסימן פונה תמיד אל המספר הגדול יותר.';
const EQ_LINE = 'הקו שמתחת לסימן אומר "או שווה".';
const four = (n, correct, make4) => { const c = choose(make4(correct), OPS.filter(op => op !== correct).map(make4)); return c; };

const move = (c, v) => (c > 0 ? `נחסר $${term(c, v)}$ משני האגפים` : `נוסיף $${term(-c, v)}$ לשני האגפים`); // איבר עם x, או מספר כשאין v

// מספר מתוך הפתרון, לבדיקה: 0 כשאפשר, ואחרת הכי קרוב. step: כשצריך מספר שמתחלק ב־step
function sample(ans, step = 1) {
  if (ans.has(0) && ans.v.n !== 0) return 0;
  const v = ans.v.valueOf() / step;
  return (ans.up ? Math.floor(v) + 1 : Math.ceil(v) - 1) * step || 0;
}
// שורת בדיקה: L ו־R מקבלות מספר ומחזירות את מה שכתוב בכל אגף, l ו־r את הערכים
function tryIt(ans, op, L, l, R, r, step) {
  const n = sample(ans, step), a = l(n), b = r(n), line = `${L(n)} ${op} ${R(n)}`, short = `${a} ${op} ${b}`;
  return { ok: `בדיקה: ניקח מספר שמתאים לתשובה, למשל $${n}$, ונציב:\n$${line}$${line === short ? '' : `\n$${short}$`} ✓` };
}

// פותרים ax + b op cx + d, צעד אחר צעד. long: כל שורה בפירוט. why: מזכירים למה הסימן משתנה או לא
function solveIneq({ a, b = 0, op, c = 0, d = 0 }, { v = 'x', long = false, why = true } = {}) {
  const S = [], onRight = a === 0;
  let k, r, o = op;
  const divide = () => {
    if (k === 1) return;
    S.push({ t: `נחלק את שני האגפים ב־$${neg(k)}$${k < 0 ? '. זה מספר שלילי, ולכן הסימן מתהפך:' : why ? '. זה מספר חיובי, ולכן הסימן לא משתנה:' : ':'}` });
    if (k < 0) o = turn(o);
    if (long) S.push({ m: onRight ? `{${r}/${k}} ${o} {${term(k, v)}/${k}}` : `{${term(k, v)}/${k}} ${o} {${r}/${k}}` });
  };
  if (onRight) { // b op cx + d
    k = c; r = b - d;
    if (d) { S.push({ t: `${move(d)}:` }); S.push({ m: `${r} ${op} ${term(c, v)}` }); }
    divide();
    const q = new Q(r, k), ans = I(turn(o), q), last = `${M(q)} ${o} ${v}`;
    if (!S.length || S[S.length - 1].m !== last) S.push({ m: last });
    S.push({ t: `זה אומר ש${mean(ans.op, M(q), v).replace(/^\$/, '־$')}:` }, { m: ans.toMath(v) });
    return { steps: S, ans };
  }
  k = a - c; r = d - b;
  if (c) { S.push({ t: `${move(c, v)}:` }); S.push({ m: `${str(k, b, v)} ${op} ${d}` }); }
  if (b) {
    S.push({ t: `${move(b)}:` });
    if (long && !c) S.push({ m: `${str(a, b, v)} ${sg(-b)} ${abs(b)} ${op} ${d} ${sg(-b)} ${abs(b)}` });
    S.push({ m: `${term(k, v)} ${op} ${r}` });
  }
  divide();
  const ans = I(o, new Q(r, k));
  if (!S.length || S[S.length - 1].m !== ans.toMath(v)) S.push({ m: ans.toMath(v) });
  if (!ans.v.isInt() && ans.v.terminates()) S.push({ t: 'אפשר לכתוב גם כמספר עשרוני:' }, { m: `${v} ${o} ${ans.v.valueOf()}` });
  return { steps: S, ans };
}
const drawn = ans => ({ svg: ray(ans) });

/* ======================================================================
   שלב 1 · מה זה אי־שוויון
   ====================================================================== */
// ארבעה מספרים, ורק אחד מהם פתרון של ax + b op d. rev: כותבים קודם את המספר
function whichParams(level) {
  for (;;) {
    const a = level === 1 ? pick([1, 1, 2, 3]) : level === 2 ? rnd(2, 5) : pick([-1, -2, -3, 2, 3]), n0 = level === 3 ? rnd(-5, 6) : rnd(level === 1 ? 2 : 1, 8), b = a < 0 ? rnd(4, 15) : level === 1 && a > 1 ? 0 : rndNZ(level === 1 ? -6 : -9, 9), op = pick(OPS), d = a * n0 + b;
    if (d <= (level === 3 ? -12 : 0) || (level < 3 && n0 < 3)) continue;
    const up = (op === '>' || op === '≥') === a > 0, dir = up ? 1 : -1; // לאיזה כיוון נמצאים הפתרונות
    const good = strict(op) ? n0 + dir * pick([1, 1, 2, 3]) : n0 + dir * pick([0, 0, 1, 2]);
    const pool = strict(op) ? [n0, ...shuffle([1, 2, 3, 4]).slice(0, 2).map(k => n0 - dir * k)] : shuffle([1, 2, 3, 4]).slice(0, 3).map(k => n0 - dir * k);
    if (level < 3 && [good, ...pool].some(n => n < 0)) continue;
    return { a, b, op, d, rev: a < 0, good, list: [good, ...pool], n0 };
  }
}
function trialTable({ a, b, op, d, rev }, list) {
  const L = side(a, b, rev);
  return { table: { head: ['$x$', `$${L}$`, 'מתאים?'], rows: list.map(n => { const v = a * n + b, ok = holds(op, v, d); return [`$${n}$`, `$${put(a, b, n, rev)}${put(a, b, n, rev) === String(v) ? '' : ` = ${v}`}$`, ok ? 'כן ✓' : 'לא']; }) } };
}
function signs(level, ctx = {}) {
  const t = kind(ctx, 'signs', level === 1 ? ['write', 'compare', 'which', 'which'] : level === 2 ? ['read', 'which', 'edge', 'int', 'which'] : ['which', 'count', 'int', 'edge', 'compare', 'which']);
  if (t === 'write') {
    const n = rnd(2, 20), op = pick(OPS);
    return cho({
      prompt: `איך כותבים בסימנים: "${mean(op, n)}"?`, ...four(n, op, o => `x ${o} ${n}`), check: { is: [op, n] },
      hints: [OPEN, strict(op) ? 'כאן לא כתוב "או שווה", ולכן אין קו מתחת לסימן.' : EQ_LINE],
      solution: [{ t: op === '>' || op === '≥' ? `$x$ הוא הגדול, ולכן הצד הפתוח של הסימן פונה אל $x$.${strict(op) ? '' : ` ${EQ_LINE}`}` : `$x$ הוא הקטן, ולכן הצד הפתוח של הסימן פונה אל $${n}$.${strict(op) ? '' : ` ${EQ_LINE}`}` }, { m: `x ${op} ${n}` }],
    });
  }
  if (t === 'read') {
    const n = rndNZ(-9, 15), op = pick(OPS), rev = Math.random() < 0.6, text = o => mean(o, n), line = rev ? `${n} ${turn(op)} x` : `x ${op} ${n}`, big = op === '>' || op === '≥' ? '$x$' : `$${n}$`;
    return choT({
      prompt: `מה אומר אי־השוויון הזה?\n$${line}$`, ...four(n, op, text), check: { is: [op, n], words: true },
      hints: [OPEN, `הצד הפתוח פונה כאן אל ${big}. מה זה אומר על $x$?`],
      solution: [{ t: `הצד הפתוח של הסימן פונה אל ${big}, ולכן ${big} הוא הגדול.${strict(op) ? '' : ` ${EQ_LINE}`}` }, { t: `כלומר: ${text(op)}.` }],
    });
  }
  if (t === 'compare') {
    let a, b, L, e = '';
    if (level === 1) { do { [a, b] = pick([[rnd(1, 12), rnd(1, 12)], [rnd(-9, -1), rnd(0, 9)], [rnd(-9, -1), rnd(-9, -1)], [rnd(-9, -1), rnd(-9, -1)]]); } while (a === b); if (Math.random() < 0.5) [a, b] = [b, a]; L = `${a}`; } else { // ביטוי מספרי באגף אחד
      const p = rnd(2, 9), q = rnd(2, 9);
      [L, a] = pick([[`${p} - ${p + q}`, -q], [`${p} * (-${q})`, -p * q], [`-${p} - ${q}`, -p - q], [`-${p} + ${q}`, q - p]]);
      b = a + pick([-3, -2, -1, 0, 1, 2, 3]);
      e = `${L} = ${a}`;
    }
    const s = a < b ? '<' : a > b ? '>' : '=', [lo, hi] = a < b ? [a, b] : [b, a];
    return cho({
      prompt: `איזה סימן צריך לכתוב במקום סימן השאלה?\n$${L} ? ${b}$`, ...fixed(['<', '=', '>'], ['<', '=', '>'].indexOf(s)), check: { cmp: [L, b] },
      hints: [...(e ? ['קודם חשבו את אגף שמאל.'] : []), 'על ציר המספרים, המספר שנמצא שמאלה יותר הוא הקטן יותר.', OPEN],
      solution: [...(e ? [{ t: 'קודם נחשב את אגף שמאל:' }, { m: e }] : []), ...(a === b ? [{ t: 'שני האגפים שווים:' }] : [{ t: `$${lo}$ נמצא על ציר המספרים משמאל ל־$${hi}$, ולכן $${lo}$ קטן יותר:` }]), { m: `${L} ${s} ${b}` }],
    });
  }
  if (t === 'which') {
    const p = whichParams(level), { a, b, op, d, rev, good, list, n0 } = p, L = side(a, b, rev), bad = list.find(n => n !== good && n !== n0) ?? list.find(n => n !== good), v = a * bad + b;
    return cho({
      prompt: `איזה מספר הוא פתרון של אי־השוויון הזה?\n$${L} ${op} ${d}$`, ...choose(String(good), list.slice(1).map(String)), check: { sol: true },
      hints: ['הציבו כל מספר במקום $x$, חשבו את אגף שמאל, ובדקו אם יוצא משהו נכון.', `למשל, נציב $${bad}$:\n$${put(a, b, bad, rev)}${put(a, b, bad, rev) === String(v) ? '' : ` = ${v}`}$\nהאם $${v}$ ${MEAN[op]}־$${d}$?`],
      solution: [{ t: `נציב כל מספר במקום $x$, ונבדוק אם אגף שמאל ${MEAN[op]}־$${d}$:` }, trialTable(p, list.slice().sort((x, y) => x - y)), { t: `רק מספר אחד מתאים: $${good}$` }],
    });
  }
  if (t === 'edge') { // בדיוק על הגבול
    const a = level === 2 ? pick([1, 2, 3]) : rnd(2, 6), n = level === 2 ? rnd(2, 8) : rndNZ(-6, 8), b = rndNZ(-9, 9), op = pick(OPS), d = a * n + b, big = op === '>' || op === '≥', cmp = big ? 'גדול' : 'קטן';
    const no = `לא, כי $${d}$ לא ${cmp} מ־$${d}$`, yes = `כן, כי הסימן $${op}$ כולל גם מספרים שווים`;
    const c = strict(op) ? choose(no, ['כן, כי שני האגפים שווים', `כן, כי $${d}$ ${cmp} מ־$${d}$`]) : choose(yes, [no, 'לא, כי שני האגפים שווים']);
    return choT({
      prompt: `מציבים $${n}$ במקום $x$ באי־השוויון הזה:\n$${str(a, b)} ${op} ${d}$\nובשני האגפים יוצא $${d}$. האם $${n}$ הוא פתרון?`, ...c, check: { edge: [n, op] },
      hints: [`אחרי ההצבה מקבלים את המספר $${d}$ בשני הצדדים של הסימן.`, strict(op) ? 'מתחת לסימן אין קו. מה זה אומר?' : 'מתחת לסימן יש קו. מה הוא אומר?'],
      solution: strict(op)
        ? [{ t: 'נציב:' }, { m: `${put(a, b, n)} = ${d}` }, { t: `הסימן $${op}$ אומר "${cmp} מ", בלי "או שווה". המספר $${d}$ לא ${cmp} מעצמו, ולכן $${n}$ הוא לא פתרון.` }]
        : [{ t: 'נציב:' }, { m: `${put(a, b, n)} = ${d}` }, { t: `הסימן $${op}$ אומר "${cmp} או שווה ל". שני האגפים שווים, ולכן $${n}$ הוא פתרון.` }],
    });
  }
  if (t === 'int') {
    const op = pick(OPS), up = op === '>' || op === '≥', half = level === 3 && Math.random() < 0.4;
    const n = half ? new Q(2 * rnd(-6, 8) + 1, 2) : Q.of(level === 2 ? rnd(2, 15) : rnd(-12, -2)), v = n.valueOf(), rev = level === 3 && Math.random() < 0.5;
    const ans = half ? (up ? Math.ceil(v) : Math.floor(v)) : strict(op) ? v + (up ? 1 : -1) : v, shown = half ? String(v) : n.toMath(), line = rev ? `${shown} ${turn(op)} x` : `x ${op} ${shown}`;
    const word = up ? 'הכי קטן' : 'הכי גדול', back = half ? (up ? Math.floor(v) : Math.ceil(v)) : v, step = up ? 1 : -1; // בפתרון נקודות ולא עיגול וקו: את הסימון הזה לומדים רק בשלב 2
    return num({
      prompt: `מה המספר השלם ${word} שמתאים לאי־השוויון הזה?\n$${line}$`, label: 'המספר:', answer: ans, noMinus: level === 2, check: { int: [op, v] },
      hints: [rev ? `קוראים מהצד של $x$: ${mean(op, shown)}.` : `קוראים: ${mean(op, shown)}.`, half ? `$${shown}$ הוא לא מספר שלם. אילו מספרים שלמים נמצאים משני הצדדים שלו?` : strict(op) ? `האם $${shown}$ עצמו מתאים? הסימן כאן בלי "או שווה".` : `האם $${shown}$ עצמו מתאים? שימו לב לקו שמתחת לסימן.`],
      known: half
        ? [{ v: back, msg: `${tx(back)} ${up ? 'קטן' : 'גדול'} מ־${tx(v)}, ולכן הוא לא מתאים.` }]
        : strict(op)
          ? [{ v, msg: `${tx(v)} לא ${up ? 'גדול' : 'קטן'} מ־${tx(v)}, ולכן הוא עצמו לא מתאים.` }, { v: v + (up ? -1 : 1), msg: `${tx(v + (up ? -1 : 1))} ${up ? 'קטן' : 'גדול'} מ־${tx(v)}, ולכן הוא לא מתאים.` }]
          : [{ v: v + (up ? 1 : -1), msg: `הסימן ${tx(op)} אומר "${MEAN[op].replace(/ ל$/, '')}", ולכן גם ${tx(v)} עצמו מתאים.` }],
      solution: [{ t: `אי־השוויון אומר ש${mean(op, shown).replace(/^\$/, '־$')}.` }, { t: `${half ? '' : strict(op) ? `$${shown}$ עצמו לא מתאים. ` : `גם $${shown}$ עצמו מתאים. `}המספרים השלמים שמתאימים הם $${ans}$, $${ans + step}$, $${ans + 2 * step}$ וכן הלאה:` }, { svg: numberLine({ min: Math.min(ans, ans + 5 * step) - (up ? 3 : 0), max: Math.max(ans, ans + 5 * step) + (up ? 0 : 3), points: [0, 1, 2, 3, 4, 5].map(k => ({ v: ans + k * step })), aria: `ציר מספרים: ${spoken(ans)} וכל המספרים השלמים ש${up ? 'מימין' : 'משמאל'} לו מסומנים` }) }, { t: `המספר השלם ${word} שמתאים הוא $${ans}$` }],
    });
  }
  // count: כמה מהמספרים ברשימה הם פתרונות
  for (;;) {
    const p = whichParams(3), { a, b, op, d, rev, n0 } = p, from = n0 - rnd(1, 4), list = Array.from({ length: 6 }, (_, k) => from + k), ok = list.filter(n => holds(op, a * n + b, d));
    if (ok.length < 2 || ok.length > 5) continue;
    const wrong = list.filter(n => holds(strict(op) ? (op === '<' ? '≤' : '≥') : op === '≤' ? '<' : '>', a * n + b, d)).length, L = side(a, b, rev);
    return num({
      prompt: `כמה מהמספרים האלה הם פתרונות של אי־השוויון?\n$${L} ${op} ${d}$\nהמספרים: $${list.join(', ')}$`, label: 'מספר הפתרונות:', answer: ok.length, check: { count: list },
      hints: ['הציבו כל אחד מהמספרים במקום $x$, ובדקו אם יוצא משהו נכון.', `כשמציבים $${n0}$, שני האגפים שווים. האם הסימן $${op}$ כולל גם מספרים שווים?`],
      known: [{ v: wrong, msg: strict(op) ? `כשמציבים ${tx(n0)}, שני האגפים שווים, והסימן ${tx(op)} לא כולל שוויון. לכן לא סופרים אותו.` : `כשמציבים ${tx(n0)}, שני האגפים שווים, והסימן ${tx(op)} כולל גם שוויון. לכן סופרים גם אותו.` }],
      solution: [{ t: `נציב כל מספר במקום $x$, ונבדוק אם אגף שמאל ${MEAN[op]}־$${d}$:` }, trialTable(p, list), { t: `המספרים שמתאימים: $${ok.join(', ')}$. יחד: $${ok.length}$` }],
    });
  }
}

/* ======================================================================
   שלב 2 · אי־שוויון על ציר המספרים   (סרטון: x < 4, עיגול ריק וקו שמאלה)
   ====================================================================== */
const circle = op => (strict(op) ? 'עיגול ריק' : 'עיגול מלא');
const way = op => (op === '>' || op === '≥' ? 'ימינה' : 'שמאלה');
const circleWhy = (op, n) => (strict(op) ? `המספר $${n}$ עצמו לא מתאים, ולכן העיגול ריק.` : `גם המספר $${n}$ עצמו מתאים, ולכן העיגול מלא.`);
function line(level, ctx = {}) {
  const t = kind(ctx, 'line', level === 1 ? ['pick', 'pick', 'read'] : level === 2 ? ['pick', 'write', 'inPic', 'write'] : ['pickRev', 'write', 'half', 'intPic']);
  const op = pick(OPS), up = op === '>' || op === '≥';
  if (t === 'pick' || t === 'pickRev') {
    const n = level === 1 ? rnd(1, 9) : rnd(-9, 9), rev = t === 'pickRev', ineq = rev ? `${n} ${turn(op)} x` : `x ${op} ${n}`;
    return choP({
      prompt: `איזה ציור מתאים לאי־השוויון הזה?\n$${ineq}$`, ...four(n, op, o => rayLine(o, n, { small: true })), check: { pics: [op, n] },
      hints: [rev ? `$x$ נמצא באגף ימין. קוראים מהצד של $x$: ${mean(op, n)}.` : `האם $${n}$ עצמו מתאים? אם כן, העיגול מלא. אם לא, העיגול ריק.`, `איפה נמצאים המספרים ש${up ? 'גדולים' : 'קטנים'} מ־$${n}$, מימין לו או משמאל לו?`, ...(rev ? [`האם $${n}$ עצמו מתאים? אם כן, העיגול מלא. אם לא, העיגול ריק.`] : [])],
      solution: [...(rev ? [{ t: `קוראים מהצד של $x$: ${mean(op, n)}.` }] : []), { t: `${circleWhy(op, n)} המספרים ש${up ? 'גדולים' : 'קטנים'} מ־$${n}$ נמצאים ${up ? 'מימין' : 'משמאל'} לו, ולכן הקו הולך ${way(op)}:` }, { svg: rayLine(op, n) }],
    });
  }
  if (t === 'read' || t === 'write') {
    const far = level === 3, n = level === 1 ? rnd(1, 9) : rndNZ(-8, 8);
    let o = {};
    if (far) { const lo = Math.floor((n - 1) / 5) * 5 - (up ? 0 : 5); o = { min: Math.min(lo, n - 4), max: Math.min(lo, n - 4) + 14, every: 5 }; }
    const base = {
      prompt: 'איזה אי־שוויון מתאים לציור?', visual: rayLine(op, n, o),
      hints: [`באיזה מספר נמצא העיגול? ${far ? 'לא כל המספרים כתובים, אז ספרו את השנתות.' : 'הוא מלא או ריק?'}`, `הקו הולך ${way(op)}, אל המספרים ש${up ? 'גדולים' : 'קטנים'} יותר. ${far ? 'והעיגול, הוא מלא או ריק?' : ''}`.trim()],
      solution: [{ t: `העיגול נמצא ב־$${n}$. הקו הולך ${way(op)}, אל המספרים ש${up ? 'גדולים' : 'קטנים'} מ־$${n}$.` }, { t: `${strict(op) ? 'העיגול ריק, ולכן' : 'העיגול מלא, ולכן גם'} $${n}$ עצמו ${strict(op) ? 'לא ' : ''}מתאים:` }, { m: `x ${op} ${n}` }],
    };
    if (t === 'read') return cho({ ...base, ...four(n, op, o2 => `x ${o2} ${n}`), check: { is: [op, n], pic: true } });
    return ineqQ({ ...base, answer: I(op, n), check: { pic: true }, known: [{ v: I(turn(op), n), msg: `הקו בציור הולך ${way(op)}, אל המספרים ש${up ? 'גדולים' : 'קטנים'} מ־${tx(n)}.` }, { v: I(strict(op) ? (up ? '≥' : '≤') : up ? '>' : '<', n), msg: strict(op) ? `העיגול בציור ריק, ולכן ${tx(n)} עצמו לא מתאים.` : `העיגול בציור מלא, ולכן גם ${tx(n)} עצמו מתאים.` }] });
  }
  if (t === 'half') {
    const lo = rnd(-6, 6), q = new Q(2 * lo + 1, 2), v = q.valueOf(), off = v < 0 ? v - 1 : v + 1;
    return ineqQ({
      prompt: 'איזה אי־שוויון מתאים לציור?', visual: rayLine(op, v, { tick: 0.5 }), answer: I(op, q), check: { pic: true },
      hints: [`העיגול נמצא בדיוק באמצע, בין $${lo}$ ל־$${lo + 1}$. איזה מספר זה?`, `הקו הולך ${way(op)}, והעיגול ${strict(op) ? 'ריק' : 'מלא'}.`],
      known: [{ v: I(op, new Q(2 * off, 2)), msg: `העיגול נמצא בין ${tx(lo)} ל־${tx(lo + 1)}.` }, { v: I(turn(op), q), msg: `המספר נכון, אבל הקו בציור הולך ${way(op)}, אל המספרים ש${up ? 'גדולים' : 'קטנים'} יותר.` }],
      solution: [{ t: `העיגול נמצא בדיוק באמצע, בין $${lo}$ ל־$${lo + 1}$, כלומר ב־$${v}$.` }, { t: `הקו הולך ${way(op)}, והעיגול ${strict(op) ? 'ריק' : 'מלא'}:` }, { m: `x ${op} ${v}` }],
    });
  }
  if (t === 'inPic') { // איזה מספר מתאים לציור
    const n = rnd(-5, 7), dir = up ? 1 : -1, good = strict(op) ? n + dir * rnd(1, 6) : Math.random() < 0.5 ? n : n + dir * rnd(1, 6);
    const bad = shuffle([1, 2, 3, 5]).slice(0, 3).map(k => n - dir * k);
    return cho({
      prompt: 'איזה מהמספרים האלה מתאים לציור?', visual: rayLine(op, n), ...choose(String(good), [...(strict(op) ? [n] : []), ...bad].map(String)), check: { inPic: true },
      hints: ['חפשו כל מספר על הציר. האם הוא נמצא על הקו המודגש?', strict(op) ? 'שימו לב לעיגול: הוא ריק, ולכן המספר שלו לא מתאים.' : 'שימו לב לעיגול: הוא מלא, ולכן גם המספר שלו מתאים.'],
      solution: [{ t: `הקו המודגש מתחיל ב־$${n}$ והולך ${way(op)}. ${circleWhy(op, n)}` }, { t: `לכן המספר שמתאים הוא $${good}$` }],
    });
  }
  // intPic: המספר השלם הראשון על הקו
  const half = Math.random() < 0.5, lo = rnd(-6, 6), v = half ? lo + 0.5 : lo, ans = half ? (up ? lo + 1 : lo) : strict(op) ? (up ? lo + 1 : lo - 1) : lo, word = up ? 'הכי קטן' : 'הכי גדול';
  return num({
    prompt: `מה המספר השלם ${word} שמתאים לציור?`, visual: rayLine(op, v, { tick: half ? 0.5 : 1 }), label: 'המספר:', answer: ans, noMinus: false, check: { int: [op, v] },
    hints: [half ? 'העיגול נמצא בין שני מספרים שלמים. מי מהם נמצא על הקו המודגש?' : 'באיזה מספר נמצא העיגול? הוא מלא או ריק?', `הקו הולך ${way(op)}. מה המספר השלם הראשון שהוא עובר בו?`],
    known: half ? [{ v: up ? lo : lo + 1, msg: `${tx(up ? lo : lo + 1)} נמצא מחוץ לקו המודגש.` }] : strict(op) ? [{ v: lo, msg: `העיגול ריק, ולכן ${tx(lo)} עצמו לא מתאים.` }] : [{ v: up ? lo + 1 : lo - 1, msg: `העיגול מלא, ולכן גם ${tx(lo)} עצמו מתאים.` }],
    solution: [{ t: half ? `העיגול נמצא באמצע, בין $${lo}$ ל־$${lo + 1}$, והקו הולך ${way(op)}.` : `העיגול נמצא ב־$${lo}$, והקו הולך ${way(op)}. ${circleWhy(op, lo)}` }, { t: `המספר השלם הראשון שמתאים הוא $${ans}$` }],
  });
}

/* ======================================================================
   שלב 3 · חיבור וחיסור בשני האגפים   (סרטון: x − 5 < 35  →  x < 40)
   ====================================================================== */
const ALONE = 'המטרה היא להשאיר את $x$ לבד באגף אחד, בדיוק כמו במשוואה.';
const SAME = 'לאיזה אי־שוויון יש בדיוק אותם פתרונות כמו לאי־השוויון הזה?';
// ציור של הפתרון, לבחירה מתוך ארבעה: הפתרון, צד הפוך, עיגול אחר, ומספר אחר
function pickSolution(ans, otherNum) {
  const p = (op, v) => rayLine(op, v, { small: true }), o = strict(ans.op) ? (ans.up ? '≥' : '≤') : ans.up ? '>' : '<', v = ans.v.valueOf();
  return choose(p(ans.op, v), [p(turn(ans.op), v), p(ans.op, otherNum), p(o, v)]);
}
function addSub(level, ctx = {}) {
  const t = kind(ctx, 'addSub', level === 1 ? ['plus', 'minus', 'plus', 'minus'] : level === 2 ? ['plusNeg', 'minusNeg', 'first', 'draw'] : ['right', 'draw', 'keep', 'right', 'minusNeg']);
  const op = level === 1 ? pick(['<', '>', '<', '>', '≤', '≥']) : pick(OPS);
  if (t === 'keep') { // מה קורה לאי־שוויון כשמוסיפים או מחסרים
    const n = rndNZ(-6, 9), c = rnd(2, 9), s = pick([1, -1]), res = n + s * c, e = `x ${sg(s)} ${c}`;
    return cho({
      prompt: `${SAME}\n$x ${op} ${n}$`, ...choose(`${e} ${op} ${res}`, [`${e} ${turn(op)} ${res}`, `${e} ${op} ${n}`, `${e} ${op} ${n - s * c}`]), check: { follows: [op, n] },
      hints: [`מה עשו ל־$x$ כדי לקבל $${e}$?`, `אותו דבר צריך לעשות גם ל־$${n}$. ומה קורה לסימן?`],
      solution: [{ t: `${s > 0 ? 'נוסיף' : 'נחסר'} $${c}$ ${s > 0 ? 'לשני האגפים' : 'משני האגפים'}. הסימן לא משתנה:` }, { m: `${e} ${op} ${n} ${sg(s)} ${c}` }, { m: `${e} ${op} ${res}` }],
    });
  }
  for (;;) {
    const minusForm = t === 'minus' || t === 'minusNeg' || ((t === 'right' || t === 'draw') && Math.random() < 0.5), first = t === 'first', b = (minusForm ? -1 : 1) * rnd(2, level === 1 ? 12 : 15);
    const v = level === 1 ? rnd(1, 15) : t === 'draw' ? rnd(-8, 9) : t === 'plusNeg' || first ? rnd(-12, 6) : rndNZ(-10, 12), d = v + b;
    if (d === 0 || (level === 1 && d < 1) || (t === 'draw' && abs(d + b - v) < 2)) continue;
    const L = first ? `${b} + x` : str(1, b), right = t === 'right', q = right ? `${d} ${turn(op)} ${L}` : `${L} ${op} ${d}`, ans = I(op, v), B = abs(b);
    const undo = b > 0 ? `נחסר $${B}$ משני האגפים` : `נוסיף $${B}$ לשני האגפים`;
    const steps = right
      ? solveIneq({ a: 0, b: d, op: turn(op), c: 1, d: b }).steps
      : [{ t: `${undo}. הסימן לא משתנה:` }, { m: `${L} ${sg(-b)} ${B} ${op} ${d} ${sg(-b)} ${B}` }, { m: ans.toMath() }];
    const check = right ? tryIt(ans, turn(op), () => `${d}`, () => d, n => put(1, b, n), n => n + b) : tryIt(ans, op, n => (first ? `${b} + ${neg(n)}` : put(1, b, n)), n => n + b, () => `${d}`, () => d);
    const hints = [right ? 'הפעם $x$ נמצא באגף ימין. גם כאן המטרה היא להשאיר אותו לבד.' : ALONE, `כדי להיפטר ${first ? `מ־$${b}$` : `מה־$${sg(b)} ${B}$`}, ${b > 0 ? `מחסרים $${B}$ משני האגפים` : `מוסיפים $${B}$ לשני האגפים`}. הסימן לא משתנה.`];
    const known = [
      { v: I(op, d + b), msg: b > 0 ? `כדי להיפטר מהמספר ${B} שמחברים ל־x, מחסרים ${B} משני האגפים. כאן חיברתם.` : `כדי להיפטר מהמספר ${B} שמחסרים מ־x, מוסיפים ${B} לשני האגפים. כאן חיסרתם.` },
      { v: I(turn(op), v), msg: right ? `המספר נכון. יוצא ${tx(`${v} ${turn(op)} x`)}. קראו את זה מהצד של x: האם הוא הגדול או הקטן?` : `כש${b > 0 ? 'מחסרים' : 'מוסיפים'} אותו מספר בשני האגפים, הסימן לא מתהפך.` },
    ];
    if (t === 'draw') {
      return choP({ prompt: `פתרו, ובחרו את הציור של הפתרון:\n$${q}$`, ...pickSolution(ans, d + b), check: { pics: [op, v], solve: true }, hints: [...hints, `${circle(op)} או מלא? הקו ימינה או שמאלה?`.replace('עיגול ריק או מלא', 'העיגול ריק או מלא').replace('עיגול מלא או מלא', 'העיגול ריק או מלא')], solution: [...steps, check, { t: `${circleWhy(op, v)} הקו הולך ${way(op)}:` }, drawn(ans)] });
    }
    return ineqQ({ prompt: `פתרו:\n$${q}$`, answer: ans, check: { solve: true }, hints, known, solution: [...steps, check] });
  }
}

/* ======================================================================
   שלב 4 · כפל וחילוק בשני האגפים, במספר חיובי   (הסבר כתוב)
   ====================================================================== */
function mulPos(level, ctx = {}) {
  const t = kind(ctx, 'mulPos', level === 1 ? ['mul', 'div', 'mul'] : level === 2 ? ['mulNeg', 'divNeg', 'mul', 'draw'] : ['frac', 'right', 'coef', 'scale', 'draw', 'mulNeg']);
  const op = pick(OPS);
  if (t === 'scale') { // נתון x > 4: מה אפשר להגיד על 3x
    const n = rndNZ(-6, 9), k = rnd(2, 6), bad = n + k === n * k ? n * k + k : n + k;
    return cho({
      prompt: `${SAME}\n$x ${op} ${n}$`, ...choose(`${k}x ${op} ${k * n}`, [`${k}x ${turn(op)} ${k * n}`, `${k}x ${op} ${n}`, `${k}x ${op} ${bad}`]), check: { follows: [op, n] },
      hints: [`מה עשו ל־$x$ כדי לקבל $${k}x$?`, `אותו דבר צריך לעשות גם ל־$${n}$. ומה קורה לסימן?`],
      solution: [{ t: `נכפול את שני האגפים ב־$${k}$. זה מספר חיובי, ולכן הסימן לא משתנה:` }, { m: `${k} * x ${op} ${k} * ${neg(n)}` }, { m: `${k}x ${op} ${k * n}` }],
    });
  }
  if (t === 'div' || t === 'divNeg') {
    const k = rnd(2, level === 1 ? 6 : 9), d = level === 1 ? rnd(1, 10) : rnd(-9, -1), v = k * d, ans = I(op, v);
    return ineqQ({
      prompt: `פתרו:\n$\{x/${k}} ${op} ${d}$`, answer: ans, check: { solve: true },
      hints: [`$x$ מחולק ב־$${k}$. מה הפעולה ההפוכה לחילוק?`, `כופלים את שני האגפים ב־$${k}$. זה מספר חיובי, ולכן הסימן לא משתנה.`],
      known: [{ v: I(turn(op), v), msg: `כפלנו ב־${k}, שהוא מספר חיובי, ולכן הסימן לא מתהפך.` }, { v: I(op, new Q(d, k)), msg: `x מחולק ב־${k}, ולכן כופלים את שני האגפים ב־${k}, ולא מחלקים.` }, { v: I(op, d + k), msg: `x מחולק ב־${k}, ולכן כופלים את שני האגפים ב־${k}, ולא מוסיפים ${k}.` }],
      solution: [{ t: `$x$ מחולק ב־$${k}$, ולכן נכפול את שני האגפים ב־$${k}$. זה מספר חיובי, ולכן הסימן לא משתנה:` }, { m: `${k} * {x/${k}} ${op} ${k} * ${neg(d)}` }, { m: ans.toMath() }, tryIt(ans, op, n => `{${n}/${k}}`, n => n / k, () => `${d}`, () => d, k)],
    });
  }
  if (t === 'coef') { // {2x/3} < 8
    const [p, q] = pick([[2, 3], [3, 4], [2, 5], [3, 2], [3, 5], [5, 2], [4, 3]]), m = rndNZ(-4, 6), d = p * m, v = q * m, ans = I(op, v);
    return ineqQ({
      prompt: `פתרו:\n$\{${p}x/${q}} ${op} ${d}$`, answer: ans, check: { solve: true },
      hints: [`יש כאן שני צעדים. קודם נפטרים מהמכנה: כופלים את שני האגפים ב־$${q}$.`, `אחרי הכפל יוצא:\n$${p}x ${op} ${d * q}$`, `עכשיו מחלקים את שני האגפים ב־$${p}$.`],
      known: [{ v: I(turn(op), v), msg: `כפלנו וחילקנו במספרים חיוביים, ולכן הסימן לא מתהפך.` }, { v: I(op, new Q(d * p, q)), msg: `קודם כופלים ב־${q}, כדי להיפטר מהמכנה, ואז מחלקים ב־${p}.` }],
      solution: [{ t: `נכפול את שני האגפים ב־$${q}$, כדי להיפטר מהמכנה. הסימן לא משתנה:` }, { m: `${p}x ${op} ${d * q}` }, { t: `נחלק את שני האגפים ב־$${p}$. גם זה מספר חיובי:` }, { m: ans.toMath() }, tryIt(ans, op, n => `{${p} * ${neg(n)}/${q}}`, n => (p * n) / q, () => `${d}`, () => d, q)],
    });
  }
  for (;;) { // ax op d
    const a = rnd(2, 9), right = t === 'right';
    let d;
    if (t === 'frac') { do d = rndNZ(-12, 30); while (d % a === 0 || abs(d) < 3); if (![2, 4, 5].includes(new Q(d, a).d)) continue; } else {
      const v = t === 'mulNeg' ? rnd(-9, -1) : t === 'draw' ? rnd(-6, 8) : level === 1 ? rnd(1, 12) : right ? rndNZ(-9, 9) : rnd(1, 12);
      d = a * v;
    }
    if (t === 'draw' && abs(d - a - d / a) < 1) continue;
    const q = right ? `${d} ${turn(op)} ${a}x` : `${a}x ${op} ${d}`, r = right ? solveIneq({ a: 0, b: d, op: turn(op), c: a, d: 0 }, { long: true }) : solveIneq({ a, op, d }, { long: true }), ans = r.ans;
    const check = right ? tryIt(ans, turn(op), () => `${d}`, () => d, n => put(a, 0, n), n => a * n) : tryIt(ans, op, n => put(a, 0, n), n => a * n, () => `${d}`, () => d);
    const hints = [`$x$ מוכפל ב־$${a}$. מה הפעולה ההפוכה לכפל?`, `מחלקים את שני האגפים ב־$${a}$. זה מספר חיובי, ולכן הסימן לא משתנה${d < 0 ? `, גם אם באגף השני יש מספר שלילי` : ''}.`, ...(t === 'frac' ? [`$${d}$ לא מתחלק ב־$${a}$, ולכן התשובה היא שבר או מספר עשרוני.`] : [])];
    if (t === 'draw') {
      const wrong = d - a >= ans.v - 12 && d - a <= ans.v + 12 ? d - a : -ans.v || 3;
      return choP({ prompt: `פתרו, ובחרו את הציור של הפתרון:\n$${q}$`, ...pickSolution(ans, wrong), check: { pics: [op, ans.v.valueOf()], solve: true }, hints: [...hints, 'העיגול ריק או מלא? הקו ימינה או שמאלה?'], solution: [...r.steps, check, { t: `${circleWhy(op, ans.v.n)} הקו הולך ${way(op)}:` }, drawn(ans)] });
    }
    return ineqQ({
      prompt: `פתרו:\n$${q}$`, answer: ans, check: { solve: true }, hints,
      known: [
        { v: I(turn(op), ans.v), msg: right ? `המספר נכון. יוצא ${tx(`${ans.v.toText()} ${turn(op)} x`)}. קראו את זה מהצד של x: האם הוא הגדול או הקטן?` : `חילקנו ב־${a}, שהוא מספר חיובי, ולכן הסימן לא מתהפך.${d < 0 ? ` המינוס של ${tx(d)} לא משנה את זה.` : ''}` },
        { v: I(op, d - a), msg: `${a}x הוא ${a} כפול x. לכן מחלקים ב־${a}, ולא מחסרים ${a}.` },
        { v: I(op, d * a), msg: `x מוכפל ב־${a}, ולכן מחלקים את שני האגפים ב־${a}, ולא כופלים.` },
      ],
      solution: [...r.steps, check],
    });
  }
}

/* ======================================================================
   שלב 5 · מחלקים במספר שלילי, והסימן מתהפך   (סרטון: x > 5, ואז −x < −5)
   ====================================================================== */
const FLIP = 'כשמחלקים או כופלים את שני האגפים במספר שלילי, הסימן מתהפך.';
function flip(level, ctx = {}) {
  const t = kind(ctx, 'flip', level === 1 ? ['nums', 'one', 'mul', 'mul'] : level === 2 ? ['mul', 'div', 'plain', 'which', 'mul'] : ['right', 'frac', 'plain', 'mistake', 'draw', 'div']);
  const op = pick(OPS);
  if (t === 'nums') { // שני מספרים, כופלים במספר שלילי
    let a, b; do { a = rnd(-8, 9); b = rnd(-8, 9); } while (a === b || !a || !b);
    const k = pick([-1, -1, -2, -3]), s = a < b ? '<' : '>', from = a < b ? [a, b] : [b, a];
    return cho({
      prompt: `נתון:\n$${a} ${s} ${b}$\nכופלים את שני המספרים ב־$(${k})$. מה מקבלים?`, ...choose(`${k * a} ${turn(s)} ${k * b}`, [`${k * a} ${s} ${k * b}`, `${k * a} = ${k * b}`]), check: { trueLine: true },
      hints: [`חשבו כל אחד מהמספרים:\n$${neg(a)} * (${k}) = ${k * a}$\n$${neg(b)} * (${k}) = ${k * b}$`, 'מי משני המספרים החדשים נמצא יותר שמאלה על ציר המספרים? הוא הקטן.'],
      solution: [{ t: 'נכפול:' }, { m: `${neg(a)} * (${k}) = ${k * a}` }, { m: `${neg(b)} * (${k}) = ${k * b}` }, ...(k === -1 ? [{ svg: movePair(from, from.map(v => k * v), '', `ציר מספרים: כל מספר עובר לצד השני של האפס`) }] : []), { t: 'הסדר התהפך, ולכן גם הסימן מתהפך:' }, { m: `${k * a} ${turn(s)} ${k * b}` }],
    });
  }
  if (t === 'which') { // באיזה מהם הופכים את הסימן
    const a = rnd(2, 9), m = rnd(2, 9), o = pick(OPS), neg1 = pick([`-${a}x ${o} ${a * m}`, `-${a}x ${o} -${a * m}`, `{x/-${a}} ${o} ${m}`]);
    return cho({
      prompt: 'באיזה מאי־השוויונות האלה צריך להפוך את הסימן כשפותרים?', ...choose(neg1, shuffle([`${a}x ${o} -${a * m}`, `x - ${a} ${o} ${m}`, `x + ${a} ${o} -${m}`, `{x/${a}} ${o} -${m}`])), check: { flips: true },
      hints: ['חשבו מה עושים לשני האגפים בכל אחד מהם: מוסיפים, מחסרים, מחלקים או כופלים?', 'הופכים את הסימן רק כשכופלים או מחלקים במספר שלילי.'],
      solution: [{ t: 'כשמוסיפים או מחסרים, הסימן לא משתנה. כשמחלקים או כופלים במספר חיובי, הוא לא משתנה גם אם באגף השני יש מספר שלילי.' }, { t: `רק כאן ${neg1.startsWith('{') ? 'כופלים' : 'מחלקים'} במספר שלילי, $(-${a})$, ולכן הופכים את הסימן:` }, { m: neg1 }],
    });
  }
  if (t === 'mistake') { // מה הטעות בפתרון
    const p = kid(), a = rnd(2, 6), v = rndNZ(-7, 8), d = -a * v, both = Math.random() < 0.35, shown = both ? I(turn(op), v) : I(op, v), good = I(turn(op), v);
    const ok = 'אין טעות. התשובה נכונה', right = both ? ok : `${g(p, 'הוא חילק', 'היא חילקה')} במספר שלילי, ולא ${g(p, 'הפך', 'הפכה')} את הסימן`;
    return choT({
      prompt: `${p.n} ${g(p, 'פתר', 'פתרה')} את אי־השוויון הזה:\n$-${a}x ${op} ${d}$\nוהתשובה ${g(p, 'שלו', 'שלה')} היא:\n$${shown.toMath()}$\nהאם יש בתשובה ${g(p, 'שלו', 'שלה')} טעות? אם כן, מה הטעות?`, ...choose(right, [both ? `${g(p, 'הוא הפך', 'היא הפכה')} את הסימן, ולא היה צריך` : ok, `${g(p, 'הוא חילק', 'היא חילקה')} במקום להוסיף $${a}$ לשני האגפים`, `המספר לא נכון. הוא צריך להיות $${-v}$`]), check: { mistake: [a, op, d, both] },
      hints: [`במה צריך לחלק את שני האגפים כדי להשאיר את $x$ לבד?`, FLIP],
      solution: [{ t: `מחלקים את שני האגפים ב־$(-${a})$. זה מספר שלילי, ולכן הסימן מתהפך:` }, { m: good.toMath() }, tryIt(good, op, n => put(-a, 0, n), n => -a * n || 0, () => `${d}`, () => d), { t: both ? `גם ${g(p, 'הוא הפך', 'היא הפכה')} את הסימן, ולכן אין טעות.` : `לכן הטעות היא ש${g(p, 'הוא לא הפך', 'היא לא הפכה')} את הסימן.` }],
    });
  }
  if (t === 'div') { // {x/-3} < 2
    const k = -rnd(2, 8), d = rndNZ(-8, 8), v = k * d, ans = I(turn(op), v);
    return ineqQ({
      prompt: `פתרו:\n$\{x/${k}} ${op} ${d}$`, answer: ans, check: { solve: true },
      hints: [`$x$ מחולק ב־$(${k})$, ולכן כופלים את שני האגפים ב־$(${k})$.`, `$(${k})$ הוא מספר שלילי. מה קורה לסימן?`],
      known: [{ v: I(op, v), msg: `כפלנו ב־${tx(k)}, שהוא מספר שלילי. לכן צריך גם להפוך את הסימן.` }, { v: I(turn(op), -v), msg: `הפכתם את הסימן, וזה נכון. בדקו שוב את הכפל: כמה זה ${tx(`${neg(d)} * (${k})`)}?` }],
      solution: [{ t: `נכפול את שני האגפים ב־$(${k})$. זה מספר שלילי, ולכן הסימן מתהפך:` }, { m: `(${k}) * {x/${k}} ${turn(op)} (${k}) * ${neg(d)}` }, { m: ans.toMath() }, tryIt(ans, op, n => `{${n}/${k}}`, n => n / k || 0, () => `${d}`, () => d, -k)],
    });
  }
  if (t === 'plain') { // להשוואה: כאן לא הופכים
    const a = rnd(2, 9), v = rnd(-9, -1), d = a * v, r = solveIneq({ a, op, d }, { long: true });
    return ineqQ({
      prompt: `פתרו:\n$${a}x ${op} ${d}$`, answer: r.ans, check: { solve: true },
      hints: [`כדי להשאיר את $x$ לבד, מחלקים את שני האגפים ב־$${a}$.`, `$${a}$ הוא מספר חיובי או שלילי? לפי זה יודעים אם הופכים את הסימן.`],
      known: [{ v: I(turn(op), v), msg: `חילקנו ב־${a}, שהוא מספר חיובי, ולכן הסימן לא מתהפך. המינוס של ${tx(d)} לא משנה את זה.` }, { v: I(op, -v), msg: `הסימן נכון. בדקו שוב את החילוק: כמה זה ${tx(`${d} : ${a}`)}?` }],
      solution: [...r.steps, tryIt(r.ans, op, n => put(a, 0, n), n => a * n, () => `${d}`, () => d)],
    });
  }
  for (;;) { // -ax op d
    const a = t === 'one' ? 1 : rnd(2, 9), right = t === 'right';
    let d;
    if (t === 'frac') { d = rndNZ(-25, 25); if (d % a === 0 || ![2, 4, 5].includes(new Q(d, a).d)) continue; } else d = -a * (level === 1 && t === 'mul' ? pick([rnd(-9, -1), rnd(-9, -1), rnd(1, 9)]) : t === 'draw' ? rndNZ(-6, 6) : rndNZ(-9, 9));
    const A = term(-a, 'x'), q = right ? `${d} ${op} ${A}` : `${A} ${op} ${d}`, r = right ? solveIneq({ a: 0, b: d, op, c: -a, d: 0 }, { long: true }) : solveIneq({ a: -a, op, d }, { long: a > 1 }), ans = r.ans, v = ans.v, noFlip = I(turn(ans.op), v);
    const check = right ? tryIt(ans, op, () => `${d}`, () => d, n => put(-a, 0, n), n => -a * n || 0) : tryIt(ans, op, n => put(-a, 0, n), n => -a * n || 0, () => `${d}`, () => d);
    const hints = [a === 1 ? 'כדי לקבל $x$ במקום $-x$, מחלקים (או כופלים) את שני האגפים ב־$(-1)$.' : `כדי להשאיר את $x$ לבד, מחלקים את שני האגפים ב־$(-${a})$.`, `$(-${a})$ הוא מספר שלילי. מה קורה לסימן?`];
    if (t === 'draw') return choP({ prompt: `פתרו, ובחרו את הציור של הפתרון:\n$${q}$`, ...pickSolution(ans, -v), check: { pics: [ans.op, v.valueOf()], solve: true }, hints: [...hints, 'העיגול ריק או מלא? הקו ימינה או שמאלה?'], solution: [...r.steps, check, { t: `${circleWhy(ans.op, v.n)} הקו הולך ${way(ans.op)}:` }, drawn(ans)] });
    return ineqQ({
      prompt: `פתרו:\n$${q}$`, answer: ans, check: { solve: true }, hints,
      known: [
        { v: noFlip, msg: right ? `חילקנו ב־${tx(-a)}, ולכן הסימן מתהפך ויוצא ${tx(`${v.toText()} ${turn(op)} x`)}. עכשיו קראו מהצד של x: האם הוא הגדול או הקטן?` : `חילקנו ב־${tx(-a)}, שהוא מספר שלילי. לכן צריך גם להפוך את הסימן.` },
        { v: I(ans.op, new Q(-v.n, v.d)), msg: 'הסימן נכון. בדקו אם המספר צריך להיות חיובי או שלילי.' },
        { v: I(noFlip.op, new Q(-v.n, v.d)), msg: `מחלקים ב־${tx(-a)}, ולא ב־${a}. בדקו שוב את המספר, ואל תשכחו להפוך את הסימן.` },
      ],
      solution: [...r.steps, check],
    });
  }
}

/* ======================================================================
   שלב 6 · כמה שלבים, גם עם סוגריים   (סרטון: −3p − 7 < p + 9  →  p > −4)
   ====================================================================== */
const moveMsg = b => `כדי להיפטר מה־${tx(`${sg(b)} ${abs(b)}`)}, ${b > 0 ? 'מחסרים' : 'מוסיפים'} ${abs(b)} ${b > 0 ? 'משני' : 'לשני'} האגפים.`;
function multi(level, ctx = {}) {
  const t = kind(ctx, 'multi', level === 1 ? ['axb', 'axb', 'xdivb', 'axbNeg'] : level === 2 ? ['baxc', 'both', 'paren', 'both'] : ['bothNeg', 'parenBoth', 'minusParen', 'bothFrac', 'baxc']);
  const op = pick(OPS);
  if (t === 'xdivb') {
    const k = rnd(2, 6), m = rndNZ(-3, 8), b = rndNZ(-8, 8), d = m + b, v = k * m, ans = I(op, v);
    return ineqQ({
      prompt: `פתרו:\n$\{x/${k}} ${sg(b)} ${abs(b)} ${op} ${d}$`, answer: ans, check: { solve: true },
      hints: [`יש כאן שני שלבים. קודם נפטרים מה־$${sg(b)} ${abs(b)}$.`, `אחרי הצעד הראשון יוצא:\n$\{x/${k}} ${op} ${m}$`, `עכשיו כופלים את שני האגפים ב־$${k}$.`],
      known: [{ v: I(turn(op), v), msg: `כפלנו ב־${k}, שהוא מספר חיובי, ולכן הסימן לא מתהפך.` }, { v: I(op, d * k - b), msg: `קודם ${b > 0 ? 'מחסרים' : 'מוסיפים'} ${abs(b)}, ורק אחר כך כופלים ב־${k}.` }],
      solution: [{ t: `שלב 1: ${move(b)}:` }, { m: `{x/${k}} ${op} ${m}` }, { t: `שלב 2: נכפול את שני האגפים ב־$${k}$. זה מספר חיובי, ולכן הסימן לא משתנה:` }, { m: ans.toMath() }, tryIt(ans, op, n => `{${n}/${k}} ${sg(b)} ${abs(b)}`, n => n / k + b, () => `${d}`, () => d, k)],
    });
  }
  for (;;) {
    let a, b, c = 0, d, L, R, Ls, Rs, open = [], known = [], rev = false, hint1; // L, R: מה שכתוב. Ls, Rs: אחרי הצבה
    const v = level === 1 ? (t === 'axbNeg' ? rnd(-9, -1) : rnd(1, 9)) : rndNZ(-6, 8);
    if (t === 'axb' || t === 'axbNeg') {
      a = rnd(2, 8); b = rndNZ(-12, 12); d = a * v + b;
      L = str(a, b); Ls = n => put(a, b, n);
      hint1 = `יש כאן שני שלבים. קודם נפטרים מה־$${sg(b)} ${abs(b)}$, ואחר כך מחלקים.`;
      known.push({ v: I(op, new Q(d + b, a)), msg: moveMsg(b) });
    } else if (t === 'baxc') {
      a = -rnd(1, 7); b = rnd(2, 20); d = a * v + b; rev = true;
      L = side(a, b, true); Ls = n => put(a, b, n, true);
      hint1 = `קודם מחסרים $${b}$ משני האגפים. המינוס נשאר עם $${term(-a, 'x')}$.`;
    } else if (t === 'both' || t === 'bothNeg' || t === 'bothFrac') {
      if (t === 'bothNeg') { a = rnd(-3, 5); c = a + rnd(2, 6); if (!a || !c) continue; } else { c = rndNZ(-3, 5); a = c + rnd(2, 6); if (!a) continue; }
      b = rndNZ(-12, 12);
      if (t === 'bothFrac') { const q = pick([2, 4, 5]); if ((a - c) % q) continue; let p; do p = rndNZ(-3 * q, 4 * q); while (new Q(p, q).d !== q); d = b + ((a - c) * p) / q; } else d = (a - c) * v + b;
      L = str(a, b); R = str(c, d); Ls = n => put(a, b, n); Rs = n => put(c, d, n);
      hint1 = `$x$ מופיע בשני האגפים. קודם ${c > 0 ? 'מחסרים' : 'מוסיפים'} $${term(abs(c), 'x')}$ ${c > 0 ? 'משני' : 'לשני'} האגפים, כדי ש־$x$ יישאר רק באגף שמאל.`;
    } else if (t === 'paren') { // m(x + p) op d
      const m = pick([2, 3, 4, 5, -2, -3]), p = rndNZ(-6, 7);
      a = m; b = m * p; d = m * (v + p); if (d === 0) continue;
      L = `${m}(${str(1, p)})`; Ls = n => `${m} * (${n} ${sg(p)} ${abs(p)})`;
      open = [{ t: `נפתח סוגריים. $${neg(m)}$ כופל כל אחד מהאיברים:` }, { m: `${str(a, b)} ${op} ${d}` }];
      hint1 = `פותחים סוגריים: $${neg(m)}$ כופל גם את $x$ וגם את $${p}$.`;
      known.push({ v: I(m < 0 ? turn(op) : op, new Q(d - p, m)), msg: `המספר ${tx(m)} כופל כל אחד מהאיברים שבסוגריים, גם את ${tx(p)}.` });
    } else if (t === 'parenBoth') { // m(x + p) op cx + d
      const m = rnd(2, 6), p = rndNZ(-5, 6);
      c = rndNZ(-3, 5); a = m; if (a - c < 2) continue;
      b = m * p; d = (a - c) * v + b;
      L = `${m}(${str(1, p)})`; R = str(c, d); Ls = n => `${m} * (${n} ${sg(p)} ${abs(p)})`; Rs = n => put(c, d, n);
      open = [{ t: 'נפתח סוגריים:' }, { m: `${str(a, b)} ${op} ${R}` }];
      hint1 = `קודם פותחים סוגריים: $${m}$ כופל גם את $x$ וגם את $${p}$.`;
      known.push({ v: I(op, new Q(d - p, a - c)), msg: `המספר ${m} כופל כל אחד מהאיברים שבסוגריים, גם את ${tx(p)}.` });
    } else { // minusParen: e − m(x + p) op d
      const m = rnd(1, 5), p = rndNZ(-6, 6), e = rnd(3, 20);
      a = -m; b = e - m * p; d = a * v + b; if (!b) continue;
      L = `${e} - ${m === 1 ? '' : m}(${str(1, p)})`; Ls = n => `${e} - ${m === 1 ? '' : `${m} * `}(${n} ${sg(p)} ${abs(p)})`;
      const pp = -m * p, opened = `${e} - ${term(m, 'x')} ${sg(pp)} ${abs(pp)}`;
      open = [{ t: `נפתח סוגריים. שימו לב למינוס שלפניהם, הוא משנה את הסימן של כל איבר:` }, { m: `${opened} ${op} ${d}` }, { t: 'נחבר את המספרים באגף שמאל:' }, { m: `${side(a, b, true)} ${op} ${d}` }];
      rev = true;
      hint1 = `קודם פותחים סוגריים. $${neg(-m)}$ כופל גם את $x$ וגם את $${p}$.`;
      const bad = e + -m * -p; // פתיחה בלי להפוך את הסימן של האיבר השני
      known.push({ v: I(turn(op), new Q(d - bad, a)), msg: `בדקו את פתיחת הסוגריים: ${tx(`(-${m}) * ${neg(p)} = ${pp}`)}.` });
    }
    R ??= `${d}`; Rs ??= () => `${d}`;
    if (abs(d) > 45 || (d === 0 && c) || (t !== 'both' && t !== 'bothNeg' && t !== 'bothFrac' && t !== 'parenBoth' && d === 0 && level < 3)) continue;
    const r = solveIneq({ a, b, op, c, d }, { why: false }), ans = r.ans, k = a - c;
    known.push(k < 0 ? { v: I(op, ans.v), msg: `בסוף מחלקים ב־${tx(k)}, שהוא מספר שלילי. לכן צריך גם להפוך את הסימן.` } : { v: I(turn(op), ans.v), msg: k > 1 ? `בסוף מחלקים ב־${k}, שהוא מספר חיובי, ולכן הסימן לא מתהפך.` : 'לא חילקנו במספר שלילי, ולכן הסימן לא מתהפך.' });
    if (c && !open.length) {
      known.push({ v: I(k < 0 ? turn(op) : op, new Q(d + b, k)), msg: moveMsg(b) });
      if (a + c) known.push({ v: I(a + c < 0 ? turn(op) : op, new Q(d - b, a + c)), msg: `באגף ימין כתוב ${tx(term(c, 'x'))}. כדי להיפטר ממנו, ${c > 0 ? 'מחסרים' : 'מוסיפים'} ${term(abs(c), 'x')} ${c > 0 ? 'משני' : 'לשני'} האגפים.` });
    }
    const lastStep = [...r.steps].filter(s => s.m).map(s => s.m).find(m => m === `${term(k, 'x')} ${op} ${d - b}`);
    const hints = [hint1, ...(lastStep && abs(k) > 1 ? [`אחרי שמסדרים את האגפים, יוצא:\n$${lastStep}$`] : []), k < 0 ? `בסוף מחלקים ב־$(${k})$. זה מספר שלילי, אז מה קורה לסימן?` : k > 1 ? `בסוף מחלקים את שני האגפים ב־$${k}$.` : 'אחר כך מעבירים את המספרים לאגף ימין.'];
    return ineqQ({
      prompt: `פתרו:\n$${L} ${op} ${R}$`, answer: ans, check: { solve: true }, hints, known,
      solution: [...open, ...r.steps, tryIt(ans, op, Ls, n => a * n + b, Rs, n => c * n + d)],
    });
  }
}

/* ======================================================================
   שלב 7 · סיפורים עם "לפחות" ו"לכל היותר"   (סרטון: מרצפות ב־3 דולר, פחות מ־1000 דולר)
   ====================================================================== */
// משפטים, ומה הסימן שמתאים להם: [המשפט, מה מייצג x, הסימן, המספר, הסבר]
const PHRASES = [
  () => { const n = pick([28, 30, 32, 34]); return [`בכיתה יכולים ללמוד לכל היותר $${n}$ תלמידים.`, 'מספר התלמידים', '≤', n]; },
  () => { const n = pick([110, 120, 130, 140]); return [`כדי לעלות על רכבת ההרים צריך גובה של $${n}$ ס״מ לפחות.`, 'הגובה בס״מ', '≥', n]; },
  () => { const n = pick([30, 50, 80, 90]); return [`ברחוב הזה מותר לנסוע במהירות של $${n}$ קמ״ש לכל היותר.`, 'המהירות בקמ״ש', '≤', n]; },
  () => { const n = pick([6, 8, 10, 12]); return [`במעלית יכולים לעלות לא יותר מ־$${n}$ אנשים.`, 'מספר האנשים', '≤', n]; },
  () => { const n = rnd(3, 6); return [`במשחק הזה צריכים להשתתף לא פחות מ־$${n}$ שחקנים.`, 'מספר השחקנים', '≥', n]; },
  () => { const n = rnd(4, 12), p = kid(); return [`${p.n} ${g(p, 'קרא', 'קראה')} השנה יותר מ־$${n}$ ספרים.`, 'מספר הספרים', '>', n]; },
  () => { const n = pick([10, 15, 20, 25]); return [`נשארו פחות מ־$${n}$ דקות עד סוף המשחק.`, 'מספר הדקות שנשארו', '<', n]; },
  () => { const n = pick([20, 23, 30]); return [`מזוודה למטוס יכולה לשקול עד $${n}$ ק״ג, כולל $${n}$.`, 'המשקל בק״ג', '≤', n]; },
  () => { const n = pick([14, 16, 18]); return [`לחוג הזה מקבלים מגיל $${n}$ ומעלה.`, 'הגיל בשנים', '≥', n]; },
  () => { const n = pick([2, 3, 4, 5]); return [`הטמפרטורה בחוץ נמוכה מ־$${n}$ מעלות.`, 'הטמפרטורה', '<', n]; },
  () => { const n = pick([60, 70, 75]); return [`כדי לעבור את המבחן צריך ציון של $${n}$ לפחות.`, 'הציון', '≥', n]; },
  () => { const n = pick([100, 200, 500]); return [`בקופסה יש יותר מ־$${n}$ חלקים.`, 'מספר החלקים', '>', n]; },
];
const PHRASE_WHY = { '≥': n => `זה אומר $${n}$ או יותר. גם $${n}$ עצמו מתאים.`, '≤': n => `זה אומר $${n}$ או פחות. גם $${n}$ עצמו מתאים.`, '>': n => `זה אומר שהמספר גדול מ־$${n}$. $${n}$ עצמו לא מתאים.`, '<': n => `זה אומר שהמספר קטן מ־$${n}$. $${n}$ עצמו לא מתאים.` };

// סיפורים. ax + b op cx + d, כמה (floor או ceil), והמילים. more(n): מה קורה עם אחד יותר או פחות
const money = n => `$${n}$ ₪`;
const STORIES = {
  cards: () => { const p = kid(), a = rnd(7, 16), b = pick([35, 39, 45, 49, 55]), d = pick([100, 120, 150, 200]); return { a, b, op: '≤', d, x: 'מספר החבילות', label: 'חבילות:', q: `ל${p.n} יש ${money(d)}. ${g(p, 'הוא קונה', 'היא קונה')} ספר ב־${money(b)}, ובשאר הכסף חבילות של קלפים. כל חבילה עולה ${money(a)}. כמה חבילות לכל היותר אפשר לקנות?`, cost: 'המחיר של הספר והחבילות יחד צריך להיות לכל היותר', over: 'כבר אין מספיק כסף' }; },
  boxes: () => { const a = pick([25, 30, 35, 40, 45]), b = pick([70, 75, 80, 85]), d = pick([400, 450, 500, 600]); return { a, b, op: '≤', d, x: 'מספר הארגזים', label: 'ארגזים:', q: `מעלית יכולה לשאת לכל היותר $${d}$ ק״ג. עולים בה עובד ששוקל $${b}$ ק״ג, וארגזים. כל ארגז שוקל $${a}$ ק״ג. כמה ארגזים לכל היותר אפשר להעלות יחד עם העובד?`, cost: 'המשקל של העובד והארגזים יחד צריך להיות לכל היותר', over: 'המשקל כבר גדול מדי' }; },
  episodes: () => { const p = kid(), a = pick([18, 22, 24, 25]), b = pick([15, 20, 25, 30]), d = pick([90, 100, 120, 150]); return { a, b, op: '≤', d, x: 'מספר הפרקים', label: 'פרקים:', q: `ל${p.n} יש $${d}$ דקות פנויות. קודם ${g(p, 'הוא מכין', 'היא מכינה')} שיעורי בית במשך $${b}$ דקות, ואחר כך ${g(p, 'רואה', 'רואה')} פרקים של סדרה. כל פרק נמשך $${a}$ דקות. כמה פרקים שלמים לכל היותר ${g(p, 'הוא יכול', 'היא יכולה')} לראות?`, cost: 'הזמן של השיעורים והפרקים יחד צריך להיות לכל היותר', over: 'כבר אין מספיק זמן' }; },
  bowling: () => { const a = pick([15, 18, 20, 22]), b = pick([80, 90, 100]), d = pick([180, 200, 220]); return { a, b, op: '≤', d, x: 'מספר הילדים', label: 'ילדים:', q: `בבאולינג משלמים ${money(b)} על המסלול, ועוד ${money(a)} לכל ילד על הנעליים. יש ${money(d)}. כמה ילדים לכל היותר יכולים לשחק?`, cost: 'המחיר של המסלול והנעליים יחד צריך להיות לכל היותר', over: 'כבר אין מספיק כסף' }; },
  bike: () => { const p = kid(), a = pick([15, 20, 25, 30, 35, 40]), b = pick([80, 100, 120, 150, 180]), d = pick([350, 400, 450, 500]); return { a, b, op: '≥', d, x: 'מספר השבועות', label: 'שבועות:', q: `ל${p.n} יש ${money(b)}, ובכל שבוע ${g(p, 'הוא חוסך', 'היא חוסכת')} עוד ${money(a)}. אופניים עולים ${money(d)}. אחרי כמה שבועות לפחות יהיה ${g(p, 'לו', 'לה')} מספיק כסף לאופניים?`, cost: 'הסכום שנחסך צריך להיות לפחות', over: 'עדיין אין מספיק כסף' }; },
  points: () => { const p = kid(), a = pick([30, 35, 40, 45, 60]), b = pick([120, 150, 180, 200, 250]), d = pick([500, 600, 700]); return { a, b, op: '≥', d, x: 'מספר האוצרות', label: 'אוצרות:', q: `כדי לעבור לשלב הבא במשחק צריך לפחות $${d}$ נקודות. ל${p.n} יש כבר $${b}$ נקודות, וכל אוצר נותן $${a}$ נקודות. כמה אוצרות לפחות צריך לאסוף?`, cost: 'מספר הנקודות צריך להיות לפחות', over: 'עדיין אין מספיק נקודות' }; },
  pages: () => { const p = kid(), a = pick([12, 15, 18, 20, 25]), b = pick([30, 45, 50, 60, 75]), d = pick([180, 200, 220, 240, 260]); return { a, b, op: '≥', d, x: 'מספר הימים', label: 'ימים:', q: `בספר יש $${d}$ עמודים. ${p.n} כבר ${g(p, 'קרא', 'קראה')} $${b}$ עמודים, ומעכשיו ${g(p, 'הוא קורא', 'היא קוראת')} $${a}$ עמודים בכל יום. אחרי כמה ימים לפחות ${g(p, 'הוא יסיים', 'היא תסיים')} את הספר?`, cost: 'מספר העמודים שנקראו צריך להיות לפחות', over: 'הספר עדיין לא נגמר' }; },
  buses: () => { const a = pick([48, 50, 53]), d = rnd(110, 230); return { a, b: 0, op: '≥', d, x: 'מספר האוטובוסים', label: 'אוטובוסים:', q: `$${d}$ ילדים ומורים יוצאים לטיול. בכל אוטובוס יש $${a}$ מקומות. כמה אוטובוסים לפחות צריך להזמין?`, cost: 'מספר המקומות צריך להיות לפחות', over: 'עדיין אין מקום לכולם' }; },
  tank: () => { const a = pick([30, 35, 40, 45]), b = pick([400, 500, 600]), d = pick([80, 100, 120]); return { a: -a, b, op: '≥', d, x: 'מספר ההשקיות', label: 'השקיות:', q: `במיכל יש $${b}$ ליטר מים. בכל השקיה של הגינה משתמשים ב־$${a}$ ליטר. רוצים שיישארו במיכל לפחות $${d}$ ליטר. כמה השקיות לכל היותר אפשר לעשות?`, cost: 'כמות המים שנשארת צריכה להיות לפחות', over: 'נשארים פחות מדי מים' }; },
  battery: () => { const p = kid(), a = pick([8, 9, 11, 12, 14, 15]), d = pick([20, 25, 30]); return { a: -a, b: 100, op: '≥', d, x: 'מספר השעות', label: 'שעות:', q: `הסוללה בטלפון של ${p.n} מלאה, $100$ אחוזים. בכל שעה של משחק היא יורדת ב־$${a}$ אחוזים. ${p.n} רוצה שיישארו לפחות $${d}$ אחוזים. כמה שעות שלמות לכל היותר אפשר לשחק?`, cost: 'מה שנשאר בסוללה צריך להיות לפחות', over: 'נשאר פחות מדי בסוללה' }; },
  gift: () => { const p = kid(), a = pick([22, 25, 28, 32, 35]), b = pick([200, 250, 300]), d = pick([40, 50, 60]); return { a: -a, b, op: '≥', d, x: 'מספר הכניסות', label: 'כניסות:', q: `בכרטיס המתנה של ${p.n} יש ${money(b)}. כל כניסה לבריכה עולה ${money(a)}. ${p.n} רוצה שיישארו בכרטיס לפחות ${money(d)}. כמה כניסות לכל היותר אפשר לקנות בכרטיס?`, cost: 'הסכום שנשאר בכרטיס צריך להיות לפחות', over: 'נשאר בכרטיס פחות מדי כסף' }; },
};
const FLOOR = ['cards', 'boxes', 'episodes', 'bowling'], CEIL = ['bike', 'points', 'pages', 'buses'], DOWN = ['tank', 'battery', 'gift'];
// סיפור שהמספרים שלו סבירים: התשובה בין 2 ל־18, ולא תמיד שלמה
function storyOf(names) {
  for (;;) {
    const s = STORIES[pick(names)](), v = (s.d - s.b) / s.a, floor = (s.op === '≤') === s.a > 0, ans = floor ? Math.floor(v + 1e-9) : Math.ceil(v - 1e-9);
    if (ans < 2 || ans > 18 || (Number.isInteger(v) && Math.random() < 0.7)) continue;
    return { ...s, v, floor, ans };
  }
}
const about = v => { const r = Math.round(v * 100) / 100; return Math.abs(r - v) < 1e-9 ? `זה $${r}$` : `זה בערך $${r}$`; };
function storyParts(s) {
  const L = side(s.a, s.b, s.b > 0), near = s.floor ? s.ans + 1 : s.ans - 1, r = s.d - s.b;
  const S = [{ t: `נסמן ב־$x$ את ${s.x}. ${s.cost} $${s.d}$:` }, { m: `${L} ${s.op} ${s.d}` }];
  if (s.b) S.push({ t: `נחסר $${s.b}$ משני האגפים:` }, { m: `${term(s.a, 'x')} ${s.op} ${r}` });
  const o = s.a < 0 ? turn(s.op) : s.op;
  S.push({ t: `נחלק את שני האגפים ב־$${neg(s.a)}$${s.a < 0 ? '. זה מספר שלילי, ולכן הסימן מתהפך' : ''}:` }, { m: `x ${o} ${Number.isInteger(s.v) ? s.v : `{${abs(r)}/${abs(s.a)}}`}` });
  const at = n => `${put(s.a, s.b, n, s.b > 0)} = ${s.a * n + s.b}`;
  if (Number.isInteger(s.v)) S.push({ t: `$x$ ${MEAN[o]}־$${s.ans}$, ולכן התשובה היא $${s.ans}$` });
  else S.push({ t: `${about(s.v)}. ${s.x} הוא מספר שלם, אז נבדוק את המספרים השלמים שמשני הצדדים. $${s.ans}$ מתאים:` }, { m: at(s.ans) }, { t: `ועם $${near}$ ${s.over}:` }, { m: at(near) }, { t: `לכן התשובה היא $${s.ans}$` });
  return { L, near, S, o };
}
function stories(level, ctx = {}) {
  const t = kind(ctx, 'stories', level === 1 ? ['phrase', 'phrase', 'phrase', 'easy'] : level === 2 ? ['toIneq', 'floor', 'ceil', 'phrase'] : ['down', 'compare', 'floor', 'ceil', 'toIneq']);
  if (t === 'phrase') {
    const deck = ((ctx.bag ||= {}).phr ||= shuffle([...PHRASES.keys()])), [text, what, op, n] = PHRASES[deck.pop() ?? rnd(0, PHRASES.length - 1)]();
    return cho({
      prompt: `${text}\nנסמן ב־$x$ את ${what}. איזה אי־שוויון מתאים?`, ...four(n, op, o => `x ${o} ${n}`), check: { is: [op, n], phrase: true },
      hints: [`האם $x$ יכול להיות בדיוק $${n}$?`, `האם $x$ יכול להיות גדול מ־$${n}$, או קטן מ־$${n}$?`],
      solution: [{ t: PHRASE_WHY[op](n) }, { m: `x ${op} ${n}` }],
    });
  }
  if (t === 'compare') { // מנוי מול כניסה רגילה
    for (;;) {
      const c = pick([25, 28, 30, 32, 35]), a = pick([10, 12, 15, 18, 20]), b = pick([40, 50, 60, 70, 80, 90]), v = b / (c - a), ans = Math.floor(v + 1e-9) + 1;
      if (c - a < 8 || ans < 3 || ans > 12) continue;
      const place = pick([['לקיר טיפוס', 'כניסות', 'כניסה'], ['לבריכה', 'כניסות', 'כניסה'], ['לפארק הטרמפולינות', 'כניסות', 'כניסה']]), at = n => [`${b} + ${a} * ${n} = ${b + a * n}`, `${c} * ${n} = ${c * n}`];
      return num({
        prompt: `כל כניסה ${place[0]} עולה ${money(c)}. מי שקונה מנוי משלם ${money(b)} פעם אחת, ועוד ${money(a)} על כל כניסה. החל מכמה כניסות המנוי זול יותר?`, label: 'כניסות:', answer: ans, check: { val: `Math.floor(${b} / (${c} - ${a}) + 1e-9) + 1` },
        hints: [`נסמן ב־$x$ את מספר הכניסות. עם מנוי משלמים $${b} + ${a}x$, ובלי מנוי $${c}x$.`, `המנוי זול יותר כאשר:\n$${b} + ${a}x < ${c}x$`, `אחרי שמחסרים $${a}x$ משני האגפים, יוצא:\n$${b} < ${c - a}x$`],
        known: Number.isInteger(v) ? [{ v, msg: `ב־${v} כניסות המחיר שווה בשתי הדרכים. מחפשים מתי המנוי כבר זול יותר.` }] : [{ v: ans - 1, msg: `ב־${ans - 1} כניסות המנוי עדיין יקר יותר: ${b + a * (ans - 1)} מול ${c * (ans - 1)}.` }],
        solution: [{ t: 'נסמן ב־$x$ את מספר הכניסות. המנוי זול יותר כאשר:' }, { m: `${b} + ${a}x < ${c}x` }, { t: `נחסר $${a}x$ משני האגפים:` }, { m: `${b} < ${c - a}x` }, { t: `נחלק את שני האגפים ב־$${c - a}$:` }, { m: `${Number.isInteger(v) ? v : `{${b}/${c - a}}`} < x` }, { t: Number.isInteger(v) ? `כלומר $x$ גדול מ־$${v}$, והמספר השלם הראשון שמתאים הוא $${ans}$. נבדוק. עם מנוי:` : `${about(v)}, ולכן המספר השלם הראשון שמתאים הוא $${ans}$. נבדוק. עם מנוי:` }, { m: at(ans)[0] }, { t: 'בלי מנוי:' }, { m: at(ans)[1] }, { t: `לכן המנוי זול יותר החל מכניסה מספר $${ans}$` }],
      });
    }
  }
  const s = storyOf(t === 'easy' ? ['buses', 'bowling', 'cards'] : t === 'floor' ? FLOOR : t === 'ceil' ? CEIL : t === 'down' ? DOWN : level === 2 ? [...FLOOR, 'bike', 'points', 'pages'] : [...DOWN, ...FLOOR]), { L, near, S } = storyParts(s);
  if (t === 'toIneq') {
    const a = abs(s.a), wrong = s.a < 0 ? [`${L} ${turn(s.op)} ${s.d}`, `${a}x - ${s.b} ${s.op} ${s.d}`, `${s.b} + ${a}x ${s.op} ${s.d}`] : [`${L} ${turn(s.op)} ${s.d}`, `${s.a} + ${s.b}x ${s.op} ${s.d}`, `${s.a + s.b}x ${s.op} ${s.d}`];
    return cho({
      prompt: `${s.q}\nנסמן ב־$x$ את ${s.x}. איזה אי־שוויון מתאים לסיפור?`, ...choose(`${L} ${s.op} ${s.d}`, wrong), check: { sameAs: [s.a, s.b, s.op, s.d] },
      hints: [`מה חוזר על עצמו? ${s.a < 0 ? 'מה שיורד בכל פעם' : 'מה שמוסיפים בכל פעם'} כופל את $x$. מה שקורה רק פעם אחת נשאר לבד.`, `${s.cost} $${s.d}$. איזה סימן מתאים?`],
      solution: [{ t: `$${a}$ כופל את $x$, כי הוא חוזר בכל פעם. $${s.b}$ מופיע רק פעם אחת.` }, { t: `${s.cost} $${s.d}$, ולכן הסימן הוא $${s.op}$:` }, { m: `${L} ${s.op} ${s.d}` }],
    });
  }
  return num({
    prompt: s.q, label: s.label, answer: s.ans, check: { val: `Math.${s.floor ? 'floor' : 'ceil'}((${s.d} - ${s.b}) / ${s.a} ${s.floor ? '+' : '-'} 1e-9)` },
    hints: [`נסמן ב־$x$ את ${s.x}. ${s.cost} $${s.d}$.`, `אי־השוויון שמתאים לסיפור:\n$${L} ${s.op} ${s.d}$`, ...(s.b ? [`אחרי שמחסרים $${s.b}$ משני האגפים, יוצא:\n$${term(s.a, 'x')} ${s.op} ${s.d - s.b}$`] : []), 'התשובה צריכה להיות מספר שלם. חשבו איזה מספר שלם מתאים לסיפור.'],
    known: [{ v: near, msg: `עם ${near} ${s.over}. בדקו: ${tx(`${put(s.a, s.b, near, s.b > 0)} = ${s.a * near + s.b}`)}.` }],
    solution: S,
  });
}

/* ======================================================================
   ההסברים הכתובים
   ====================================================================== */
const SIGNS_LESSON = [
  { svg: pilePic(8, 3) },
  { t: `${OPEN} כאן הוא פונה אל $8$:` },
  { m: '8 > 3' },
  { t: 'קוראים: $8$ גדול מ־$3$. אפשר לכתוב את זה גם בסדר הפוך, והצד הפתוח עדיין פונה אל $8$:' },
  { m: '3 < 8' },
  { t: 'קוראים: $3$ קטן מ־$8$.' },
  { h: 'כשיש גם $x$' },
  { t: 'בקופסה יש יותר מ־$5$ סוכריות, אבל לא יודעים כמה בדיוק. אם $x$ הוא מספר הסוכריות, כותבים:' },
  { m: 'x > 5' },
  { t: 'אולי יש בקופסה $6$ סוכריות, ואולי $20$. אבל לא $5$, וגם לא $3$.' },
  { h: 'ארבעה סימנים' },
  { table: { head: ['כותבים', 'קוראים'], rows: [['$x > 5$', '$x$ גדול מ־$5$'], ['$x < 5$', '$x$ קטן מ־$5$'], ['$x ≥ 5$', '$x$ גדול או שווה ל־$5$'], ['$x ≤ 5$', '$x$ קטן או שווה ל־$5$']] } },
  { t: `${EQ_LINE} כשיש קו, גם $5$ עצמו מתאים.` },
  { h: 'מה זה פתרון?' },
  { t: 'לפעמים צריך לחשב כדי לדעת אם מספר מתאים. למשל, באי־השוויון הזה:' },
  { m: '2x + 1 > 7' },
  { t: 'כשרוצים לבדוק אם מספר מתאים, מציבים אותו במקום $x$, ובודקים אם מה שיוצא באמת גדול מ־$7$. למשל, נבדוק את $4$:' },
  { m: '2 * 4 + 1 = 9' },
  { t: 'יצא $9$, ו־$9$ באמת גדול מ־$7$. לכן $4$ מתאים. מספר שמתאים נקרא **פתרון** של אי־השוויון.' },
  { t: 'עכשיו נבדוק את $3$:' },
  { m: '2 * 3 + 1 = 7' },
  { t: 'יצא $7$, ו־$7$ לא גדול מ־$7$. לכן $3$ הוא לא פתרון. אם הסימן היה $≥$, גם $3$ היה פתרון, כי $7$ שווה ל־$7$.' },
  { h: 'הרבה פתרונות' },
  { t: 'למשוואה יש בדרך כלל פתרון אחד. לאי־שוויון יש בדרך כלל אינסוף פתרונות. באי־השוויון הזה מתאים כל מספר שגדול מ־$3$: גם $4$, גם $3.5$ וגם $1000$.' },
];
const LINE_LESSON = [
  { t: 'בסרטון מסמנים את כל המספרים שקטנים מ־$4$:' },
  { m: 'x < 4' },
  { svg: rayLine('<', 4) },
  { t: 'הקו המודגש עובר על כל המספרים שמתאימים. העיגול נמצא במקום שבו הקו מתחיל, על $4$.' },
  { t: '**עיגול ריק** אומר שהמספר עצמו לא מתאים. $4$ לא קטן מ־$4$, ולכן כאן העיגול ריק.' },
  { t: '**עיגול מלא** אומר שגם המספר עצמו מתאים. זה קורה כשיש בסימן "או שווה". למשל, כאן גם $-2$ עצמו מתאים:' },
  { m: 'x ≥ -2' },
  { svg: rayLine('≥', -2) },
  { h: 'לאיזה כיוון הולך הקו?' },
  { t: 'על ציר המספרים, המספרים הגדולים יותר נמצאים מימין, והקטנים יותר משמאל. לכן "גדול מ" הולך ימינה, ו"קטן מ" הולך שמאלה. למשל, בציור הראשון $x$ קטן מ־$4$, והקו הולך מ־$4$ שמאלה.' },
  { t: 'הקו ממשיך בלי סוף. גם המספרים שבין השנתות מתאימים, למשל $-1.5$ בציור האחרון.' },
  { h: 'כש־$x$ באגף ימין' },
  { t: 'לפעמים $x$ כתוב באגף ימין. אז קוראים מהצד של $x$. למשל, כאן $3$ קטן מ־$x$, כלומר $x$ גדול מ־$3$:' },
  { m: '3 < x' },
  { t: 'לכן הקו הולך ימינה:' },
  { svg: rayLine('>', 3) },
];
const ADD_LESSON = [
  { t: 'כדי להשאיר את $x$ לבד, עושים את הפעולה ההפוכה בשני האגפים, בדיוק כמו במשוואה. למשל, בסרטון פותרים את אי־השוויון הזה:' },
  { m: 'x - 5 < 35' },
  { t: 'כאן מחסרים $5$ מ־$x$. לכן מוסיפים $5$ לשני האגפים:' },
  { m: 'x < 40' },
  { t: 'כל מספר שקטן מ־$40$ הוא פתרון.' },
  { h: 'למה הסימן לא משתנה?' },
  { t: 'נבדוק את זה עם שני מספרים. $2$ קטן מ־$5$:' },
  { m: '2 < 5' },
  { t: 'נוסיף $3$ לשניהם. $2$ מגיע ל־$5$, ו־$5$ מגיע ל־$8$:' },
  { svg: movePair([2, 5], [5, 8], '+3', 'ציר מספרים: 2 ו־5 זזים שניהם 3 ימינה, ומגיעים ל־5 ול־8') },
  { m: '5 < 8' },
  { t: 'שניהם זזו ימינה באותו מרחק, ולכן מי שהיה גדול נשאר גדול. כשמחסרים, שניהם זזים יחד שמאלה, וגם אז הסימן לא משתנה.' },
  { h: 'עוד דוגמה' },
  { t: 'הפעם מוסיפים $7$ ל־$x$:' },
  { m: 'x + 7 ≥ 4' },
  { t: 'לכן מחסרים $7$ משני האגפים:' },
  { m: 'x ≥ -3' },
  { t: 'הפתרונות הם $-3$ וכל המספרים שגדולים ממנו:' },
  { svg: rayLine('≥', -3) },
  { h: 'כש־$x$ באגף ימין' },
  { t: 'גם כש־$x$ נמצא באגף ימין, פותרים באותה דרך. למשל:' },
  { m: '9 < x + 4' },
  { t: 'מחסרים $4$ משני האגפים:' },
  { m: '5 < x' },
  { t: 'עכשיו קוראים מהצד של $x$. $5$ קטן מ־$x$, כלומר $x$ גדול מ־$5$:' },
  { m: 'x > 5' },
  { h: 'איך בודקים?' },
  { t: 'בוחרים מספר שמתאים לתשובה, מציבים אותו באי־השוויון שבשאלה, ובודקים אם יוצא משהו נכון. למשל, בתשובה האחרונה $x$ גדול מ־$5$. נבחר את $6$, ונציב אותו במקום $x$:' },
  { m: '9 < 6 + 4' },
  { m: '9 < 10' },
  { t: '$9$ באמת קטן מ־$10$, ולכן הכיוון של הסימן נכון.' },
];
const MUL_LESSON = [
  { t: 'גם כאן פותרים כמו משוואה: מחלקים את שני האגפים באותו מספר, או כופלים אותם באותו מספר. כשהמספר הזה **חיובי**, הסימן לא משתנה.' },
  { t: 'למשל, כאן $x$ מוכפל ב־$4$:' },
  { m: '4x ≥ 20' },
  { t: 'לכן מחלקים את שני האגפים ב־$4$:' },
  { m: '{4x/4} ≥ {20/4}' },
  { m: 'x ≥ 5' },
  { t: 'הפתרונות הם $5$ וכל המספרים שגדולים ממנו:' },
  { svg: rayLine('≥', 5) },
  { t: 'וכאן $x$ מחולק ב־$3$:' },
  { m: '{x/3} < 5' },
  { t: 'לכן כופלים את שני האגפים ב־$3$:' },
  { m: 'x < 15' },
  { h: 'למה הסימן לא משתנה?' },
  { t: 'נבדוק את זה עם שני מספרים. $2$ קטן מ־$3$:' },
  { m: '2 < 3' },
  { t: 'נכפול את שניהם ב־$3$. $2$ מגיע ל־$6$, ו־$3$ מגיע ל־$9$:' },
  { svg: movePair([2, 3], [6, 9], '·3', 'ציר מספרים: 2 עובר ל־6, ו־3 עובר ל־9') },
  { m: '6 < 9' },
  { t: 'שני המספרים התרחקו מאפס, אבל מי שהיה גדול נשאר גדול.' },
  { h: 'כשבאגף השני יש מספר שלילי' },
  { t: 'ומה אם יש מספר שלילי באגף השני? למשל:' },
  { m: '5x < -20' },
  { t: 'חשוב רק באיזה מספר מחלקים. כאן מחלקים ב־$5$, שהוא מספר חיובי, ולכן הסימן לא משתנה:' },
  { m: 'x < -4' },
  { h: 'כשיוצא שבר' },
  { t: 'לפעמים המספרים לא מתחלקים בדיוק. למשל:' },
  { m: '4x > 10' },
  { t: 'מחלקים את שני האגפים ב־$4$:' },
  { m: 'x > {10/4}' },
  { t: 'מצמצמים את השבר:' },
  { m: 'x > {5/2}' },
  { t: 'אפשר לכתוב את התשובה גם כמספר עשרוני:' },
  { m: 'x > 2.5' },
  { t: 'ומה קורה כשמחלקים במספר שלילי? את זה נראה בשלב הבא.' },
];
const FLIP_LESSON = [
  { t: 'בסרטון כופלים את שני האגפים במספר שלילי, ומגלים שהסימן מתהפך. נבדוק את זה עם שני מספרים. $2$ קטן מ־$5$:' },
  { m: '2 < 5' },
  { t: 'נכפול את שניהם ב־$(-1)$. $2$ עובר ל־$-2$, ו־$5$ עובר ל־$-5$:' },
  { svg: movePair([2, 5], [-2, -5], '', 'ציר מספרים: 2 עובר למינוס 2, ו־5 עובר למינוס 5') },
  { m: '-2 > -5' },
  { t: 'כל מספר עבר לצד השני של האפס. $5$ היה הכי רחוק מימין, ועכשיו $-5$ הכי רחוק משמאל. לכן הסדר התהפך: עכשיו $-2$ הוא הגדול יותר.' },
  { h: 'הכלל' },
  { t: '**כשכופלים או מחלקים את שני האגפים במספר שלילי, הופכים את הסימן.** למשל:' },
  { m: '-2x < 8' },
  { t: 'כאן $x$ מוכפל ב־$-2$. לכן מחלקים את שני האגפים ב־$(-2)$. זה מספר שלילי, ולכן גם הופכים את הסימן:' },
  { m: 'x > -4' },
  { svg: rayLine('>', -4) },
  { t: 'כדאי לבדוק עם מספר שמתאים לתשובה. $0$ גדול מ־$-4$, ולכן נציב $0$ במקום $x$ באי־השוויון שבשאלה:' },
  { m: '-2 * 0 = 0' },
  { t: 'יצא $0$, ו־$0$ באמת קטן מ־$8$. לכן $0$ הוא פתרון, והכיוון של הסימן נכון.' },
  { h: 'מתי לא הופכים?' },
  { t: 'לא הופכים כשמוסיפים או מחסרים, וגם לא כשכופלים או מחלקים במספר חיובי. למשל:' },
  { m: '2x < -8' },
  { t: 'כאן מחלקים ב־$2$, שהוא מספר חיובי. לכן הסימן נשאר, למרות שבאגף השני יש מספר שלילי:' },
  { m: 'x < -4' },
];
const MULTI_LESSON = [
  { t: 'בסרטון פותרים את אי־השוויון הזה:' },
  { m: '-3p - 7 < p + 9' },
  { t: 'מחסרים $p$ משני האגפים:' },
  { m: '-4p - 7 < 9' },
  { t: 'מוסיפים $7$ לשני האגפים:' },
  { m: '-4p < 16' },
  { t: 'מחלקים את שני האגפים ב־$(-4)$. זה מספר שלילי, ולכן הסימן מתהפך:' },
  { m: 'p > -4' },
  { t: 'כל מספר שגדול מ־$-4$ הוא פתרון:' },
  { svg: rayLine('>', -4) },
  { h: 'באיזה סדר פותרים?' },
  { t: '**1.** פותחים סוגריים, אם יש.' },
  { t: '**2.** מעבירים את האיברים עם $x$ לאגף אחד, ואת המספרים לאגף השני.' },
  { t: '**3.** מחלקים. רק כאן צריך לבדוק אם להפוך את הסימן.' },
  { h: 'דוגמה עם סוגריים' },
  { t: 'נפתור לפי הסדר הזה:' },
  { m: '3(x - 1) > x + 7' },
  { t: 'פותחים סוגריים:' },
  { m: '3x - 3 > x + 7' },
  { t: 'מחסרים $x$ משני האגפים:' },
  { m: '2x - 3 > 7' },
  { t: 'מוסיפים $3$ לשני האגפים:' },
  { m: '2x > 10' },
  { t: 'מחלקים את שני האגפים ב־$2$. זה מספר חיובי, ולכן הסימן לא משתנה:' },
  { m: 'x > 5' },
  { h: 'אפשר גם בלי להפוך' },
  { t: 'אפשר לבחור באיזה אגף יישאר $x$. משאירים אותו באגף שבו הוא מוכפל במספר הגדול יותר, ואז בסוף מחלקים במספר חיובי. למשל, כאן $5$ גדול מ־$2$, ולכן משאירים את $x$ באגף ימין:' },
  { m: '2x + 1 < 5x - 8' },
  { t: 'מחסרים $2x$ משני האגפים:' },
  { m: '1 < 3x - 8' },
  { t: 'מוסיפים $8$ לשני האגפים:' },
  { m: '9 < 3x' },
  { t: 'מחלקים את שני האגפים ב־$3$, והסימן לא משתנה:' },
  { m: '3 < x' },
  { t: 'קוראים מהצד של $x$. $3$ קטן מ־$x$, כלומר $x$ גדול מ־$3$:' },
  { m: 'x > 3' },
];
const STORY_LESSON = [
  { t: 'בסרטון קונים מרצפות. כל מרצפת עולה $3$ דולר, והמחיר צריך להיות פחות מ־$1000$ דולר. כמה מרצפות אפשר לקנות?' },
  { t: 'אם $x$ הוא מספר המרצפות, הן עולות ביחד $3x$ דולר. המחיר צריך להיות פחות מ־$1000$, ולכן כותבים:' },
  { m: '3x < 1000' },
  { t: 'מחלקים את שני האגפים ב־$3$:' },
  { m: 'x < 333{1/3}' },
  { t: 'מספר המרצפות הוא מספר שלם, ולכן אפשר לקנות לכל היותר $333$ מרצפות.' },
  { h: 'מהמילים לסימן' },
  { t: 'כדי לכתוב אי־שוויון לפי סיפור, מסתכלים על המילים שליד המספר:' },
  { table: { head: ['במילים', 'בסימנים'], rows: [['לפחות $10$', '$x ≥ 10$'], ['לכל היותר $10$', '$x ≤ 10$'], ['יותר מ־$10$', '$x > 10$'], ['פחות מ־$10$', '$x < 10$']] } },
  { t: '**שימו לב:** "לפחות $10$" נשמע כמו "פחות", אבל זה הפוך. $10$ הוא המספר הכי קטן שמותר, ולכן מתאימים $10$, $11$, $12$ וכן הלאה.' },
  { svg: rayLine('≥', 10) },
  { h: 'חושבים מה מתאים לסיפור' },
  { t: '$134$ ילדים יוצאים לטיול, ובכל אוטובוס יש $50$ מקומות. כמה אוטובוסים צריך?' },
  { t: 'אם $x$ הוא מספר האוטובוסים, יש בהם ביחד $50x$ מקומות. צריך לפחות $134$ מקומות, ולכן כותבים:' },
  { m: '50x ≥ 134' },
  { t: 'מחלקים את שני האגפים ב־$50$:' },
  { m: 'x ≥ 2.68' },
  { t: 'גם מספר האוטובוסים הוא מספר שלם. שני אוטובוסים לא מספיקים, ולכן צריך לפחות $3$ אוטובוסים.' },
  { t: 'את מספר המרצפות עיגלנו למטה, כי אסור לעבור את הסכום. את מספר האוטובוסים עיגלנו למעלה, כי צריך מקום לכולם. לכן תמיד חושבים מה מתאים לסיפור.' },
];

/* ======================================================================
   ייצוא
   ====================================================================== */
// בפעם הראשונה בסבב שכותבים אי־שוויון, מזכירים איך
const NOTE = 'לוחצים על הסימן המתאים, וכותבים את המספר בתיבה.';
const withNote = fn => (level, ctx = {}) => {
  const q = fn(level, ctx), bag = ctx.bag || {};
  if (q.ineq && ctx.i != null && (bag.noteAt ?? ctx.i) === ctx.i) { bag.noteAt = ctx.i; q.note = NOTE; }
  return q;
};
export const GEN = Object.fromEntries(Object.entries({ signs, line, addSub, mulPos, flip, multi, stories }).map(([k, fn]) => [k, withNote(fn)]));
export const TEST_PLAN = [['signs', 3], ['line', 2], ['line', 3], ['addSub', 3], ['mulPos', 3], ['flip', 2], ['flip', 3], ['multi', 2], ['multi', 3], ['stories', 3]];
export const artI = () => rayLine('>', 3, { min: -1, max: 7 });

export const UNIT = {
  id: 'inequalities-1',
  title: 'אי־שוויונות',
  grade: 'כיתה ח׳',
  blurb: 'מה אומרים הסימנים, ציר המספרים, איך פותרים, מתי הסימן מתהפך, וסיפורים עם "לפחות" ו"לכל היותר".',
  prereq: [{ id: 'equations-1', text: 'אי־שוויון פותרים כמעט כמו משוואה. מתקשים עם משוואות? כדאי לעבור קודם על היחידה' }, { id: 'negatives-1', text: 'מתקשים עם מספרים שליליים? כדאי לעבור קודם על היחידה' }],
  steps: [
    { title: 'מה זה אי־שוויון', gen: 'signs', about: 'במשוואה שני האגפים שווים. ב**אי־שוויון** הם לא שווים: אגף אחד גדול יותר, והסימן מראה איזה. למשל, $8$ גדול מ־$3$:\n$8 > 3$', lesson: SIGNS_LESSON },
    { title: 'אי־שוויון על ציר המספרים', gen: 'line', about: 'לאי־שוויון יש בדרך כלל אינסוף פתרונות, ואי אפשר לכתוב את כולם. אבל אפשר להראות אותם בציור, על ציר המספרים. בסרטון עושים את זה עם אי־השוויון הזה:\n$x < 4$', video: { id: 'txsqcyRg-ls', title: 'אי שוויון על ציר מספרים', dur: '1:34' }, lesson: LINE_LESSON },
    { title: 'חיבור וחיסור בשני האגפים', gen: 'addSub', about: 'לפתור אי־שוויון זה למצוא את כל המספרים שמתאימים לו. עושים את זה כמו במשוואה: מוסיפים או מחסרים אותו מספר בשני האגפים, עד ש־$x$ נשאר לבד. הסימן לא משתנה. למשל:\n$x - 5 < 35$\n$x < 40$', video: { id: 'Qrzzn8Efoa0', title: 'חיבור וחיסור אי-שיוויונים', part: 'עד 3:00', dur: '3:00', end: 180 }, lesson: ADD_LESSON },
    { title: 'כפל וחילוק בשני האגפים', gen: 'mulPos', about: 'מה עושים כש־$x$ מוכפל במספר? מחלקים בו את שני האגפים, כמו במשוואה. אם המספר חיובי, הסימן לא משתנה. למשל:\n$4x ≥ 20$\n$x ≥ 5$', lesson: MUL_LESSON },
    { title: 'מחלקים במספר שלילי, והסימן מתהפך', gen: 'flip', about: 'עד עכשיו הסימן לא השתנה. אבל כשמחלקים או כופלים את שני האגפים במספר שלילי, הסימן מתהפך. למשל:\n$-2x < 8$\n$x > -4$\nלמה זה קורה? רואים בסרטון, ובהסבר שאחריו.', video: { id: 'a9Lvla2U1xY', title: 'פתרון אי-שיוויונים', part: 'מ־0:09 עד 2:45', dur: '2:36', start: 9, end: 165 }, lesson: FLIP_LESSON },
    { title: 'כמה שלבים, גם עם סוגריים', gen: 'multi', about: 'יש אי־שוויונות שפותרים בכמה שלבים. קודם פותחים סוגריים ומסדרים את האגפים, ורק בסוף מחלקים. אם מחלקים במספר שלילי, הופכים את הסימן. למשל:\n$7 - 2x ≥ 1$\n$-2x ≥ -6$\n$x ≤ 3$', video: { id: 'EdMAlOHOWPQ', title: 'אי שוויון רב-שלבים', part: 'עד 2:40', dur: '2:40', end: 160 }, lesson: MULTI_LESSON },
    { title: 'סיפורים עם "לפחות" ו"לכל היותר"', gen: 'stories', about: 'בסיפורים כתוב לפעמים "לפחות" או "לכל היותר". גם אלה אי־שוויונות: כותבים אותם עם סימן, פותרים, וחושבים איזה מספר מתאים לסיפור. למשל, יש $50$ ₪, וכל כרטיס עולה $12$ ₪. אם $x$ הוא מספר הכרטיסים:\n$12x ≤ 50$', video: { id: 'Gkdhumh2P4I', title: 'אי-שוויונים', dur: '2:09' }, lesson: STORY_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN.length, pass: 8 },
};
