// exercises.js · מחוללי תרגילים ליחידה "משוואות עם נעלם אחד"
//
// כל מחולל מקבל (level, ctx) ומחזיר תרגיל חדש עם מספרים אקראיים.
//   level: 1 קל, 2 בינוני, 3 מאתגר
//   ctx:   { i: מספר השאלה בסבב (0..9), bag: אובייקט שנשמר לאורך הסבב }
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  מספר מעורב: 1{2/3}.  כפל: *.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בכל סרטון ובאותם מונחים.

/* ---------- אקראיות ---------- */
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const rndNZ = (a, b) => { let v; do v = rnd(a, b); while (v === 0); return v; };
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- שברים ---------- */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export class Q {
  constructor(n, d = 1) {
    if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error(`bad fraction ${n}/${d}`);
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    this.n = n / g || 0; // "|| 0" הופך ‎-0 ל־0
    this.d = d / g;
  }
  static of(x) { return x instanceof Q ? x : new Q(x, 1); }
  add(o) { o = Q.of(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Q.of(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Q.of(o); return new Q(this.n * o.n, this.d * o.d); }
  div(o) { o = Q.of(o); return new Q(this.n * o.d, this.d * o.n); }
  eq(o) { o = Q.of(o); return this.n === o.n && this.d === o.d; }
  isInt() { return this.d === 1; }
  valueOf() { return this.n / this.d; }
  terminates() { let d = this.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; }
  toMath() { return this.d === 1 ? String(this.n) : `${this.n < 0 ? '-' : ''}{${Math.abs(this.n)}/${this.d}}`; }
  toMixed() {
    const a = Math.abs(this.n);
    if (this.d === 1 || a < this.d) return this.toMath();
    return `${this.n < 0 ? '-' : ''}${Math.floor(a / this.d)}{${a % this.d}/${this.d}}`;
  }
  toText() { return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`; }
  toMixedText() {
    const a = Math.abs(this.n);
    if (this.d === 1 || a < this.d) return this.toText();
    return `${this.n < 0 ? '-' : ''}${Math.floor(a / this.d)} ${a % this.d}/${this.d}`;
  }
}

/* ---------- עיצוב ביטויים ---------- */
const N = x => Q.of(x).toMath();
const P = x => (Q.of(x).valueOf() < 0 ? `(${N(x)})` : N(x)); // מספר שלילי בתוך תרגיל: בסוגריים
const fr = (n, d) => `{${n}/${d}}`;
export function term(c, v) {
  if (!v) return String(c);
  if (c === 1) return v;
  if (c === -1) return `-${v}`;
  return `${c}${v}`;
}
// terms: [[מקדם, משתנה?], ...]  איברים שהמקדם שלהם 0 לא מוצגים
export function expr(terms) {
  let s = '';
  for (const [c, v] of terms) {
    if (c === 0) continue;
    const abs = Math.abs(c), body = v ? (abs === 1 ? v : `${abs}${v}`) : String(abs);
    s += s === '' ? (c < 0 ? '-' : '') + body : (c < 0 ? ' - ' : ' + ') + body;
  }
  return s || '0';
}
const lin = (a, b, v = 'x') => expr([[a, v], [b]]);
// הצבת מספר במקום המשתנה: [[20],[-7,'x']] עם 2 → "20 - 7 * 2"
function subst(terms, xv) {
  let s = '';
  for (const [c, v] of terms) {
    if (c === 0) continue;
    const abs = Math.abs(c), body = v ? (abs === 1 ? P(xv) : `${abs} * ${P(xv)}`) : String(abs);
    s += s === '' ? (c < 0 ? '-' : '') + body : (c < 0 ? ' - ' : ' + ') + body;
  }
  return s || '0';
}
const valOf = (terms, xv) => terms.reduce((acc, [c, v]) => acc.add(v ? Q.of(xv).mul(c) : Q.of(c)), new Q(0));
const sgn = n => (n < 0 ? '-' : '+');
const years = t => (t === 1 ? 'שנה' : t === 2 ? 'שנתיים' : `${t} שנים`);
const byYears = t => (t === 1 ? 'בשנה' : t === 2 ? 'בשנתיים' : `ב־${t} שנים`);

const moveTerm = (c, v = 'x') => (c > 0 ? `נחסר $${term(c, v)}$ משני האגפים` : `נוסיף $${term(-c, v)}$ לשני האגפים`);
const moveConst = b => (b > 0 ? `נחסר $${b}$ משני האגפים` : `נוסיף $${-b}$ לשני האגפים`);
export const SIGN_NOTE = 'שימו לב לסימנים: מינוס חלקי מינוס נותן פלוס, ופלוס חלקי מינוס נותן מינוס.';
const SIGN_WORDS = SIGN_NOTE.split(': ')[1]; // אותו כלל, בלי הפתיחה
const BOTH = 'וכל מה שעושים באגף אחד עושים גם באגף השני.';
// תגובה אחרי טעות היא טקסט פשוט, בלי $. ביטוי או מספר שלילי בתוכה: בידוד משמאל לימין, אחרת הסדר מתהפך
const tx = s => LTR(String(s).replace(/-/g, '\u2212').replace(/\*/g, '·'));
// טעויות נפוצות, בלי כאלה שיוצאות במקרה בדיוק התשובה ובלי כפולות
function slips(ans, list) {
  const out = [];
  for (const k of list) { const v = Q.of(k.v); if (!v.eq(ans) && !out.some(o => o.v.eq(v))) out.push({ v, msg: k.msg }); }
  return out;
}
const signSlip = ans => ({ v: Q.of(ans).mul(-1), msg: 'המספר נכון, אבל הסימן לא. חשבו שוב: התשובה חיובית או שלילית?' });
// טעות באיבר שצריך לבטל: הוסיפו אותו במקום לחסר, או להפך
const undoMsg = (c, v) => (c > 0 ? `כדי לבטל את ${term(c, v)} מחסרים אותו משני האגפים, ולא מוסיפים.` : `במשוואה כתוב ${tx(term(c, v))}. כדי לבטל אותו מוסיפים ${term(-c, v)} לשני האגפים.`);

export function make(o) {
  return { kind: 'input', label: 'x =', labelDir: 'ltr', hints: [], solution: [], ...o };
}
function checkLine(left, right, xv, v = 'x') {
  const side = terms => { const val = N(valOf(terms, xv)), s = subst(terms, xv); return s === val ? val : `${s} = ${val}`; };
  return { ok: `בדיקה: נציב $${v} = ${N(xv)}$\nאגף שמאל: $${side(left)}$\nאגף ימין: $${side(right)}$ ✓` };
}

/* ---------- פתרון משוואה ax + b = cx + d, צעד אחר צעד ----------
   strategy 'smaller': מחסרים את האיבר עם המקדם הקטן יותר (כמו בסרטון "משוואות 3"), ואז את המספרים.
   strategy 'xLeft':   קודם מעבירים את המספרים לאגף ימין, ואז את האיברים עם x לאגף שמאל (כמו ב"פתרון משוואות 2"). */
export function solveLin({ a, b, c, d }, { v = 'x', strategy = 'smaller', mixed = false, explicit = false, note = false } = {}) {
  if (a === c) throw new Error('solveLin: a === c');
  const S = [];
  let k, r, side;
  if (strategy === 'smaller' && c > a) { // הנעלם נשאר באגף ימין
    if (a !== 0) {
      S.push({ t: moveTerm(a, v) + (note && a > 0 ? ` (ולא $${term(c, v)}$, כדי שלא יישאר מינוס לפני $${v}$)` : '') + ':' });
      if (explicit) S.push({ m: `${expr([[a, v], [b]])} ${sgn(-a)} ${term(Math.abs(a), v)} = ${expr([[c, v], [d]])} ${sgn(-a)} ${term(Math.abs(a), v)}` });
      S.push({ m: `${N(b)} = ${expr([[c - a, v], [d]])}` });
    }
    if (d !== 0) { S.push({ t: moveConst(d) + ':' }); S.push({ m: `${N(b - d)} = ${term(c - a, v)}` }); }
    k = c - a; r = b - d; side = 'right';
  } else if (strategy === 'smaller') { // הנעלם נשאר באגף שמאל
    if (c !== 0) {
      S.push({ t: moveTerm(c, v) + (note && c > 0 ? ` (ולא $${term(a, v)}$, כדי שלא יישאר מינוס לפני $${v}$)` : '') + ':' });
      if (explicit) S.push({ m: `${expr([[a, v], [b]])} ${sgn(-c)} ${term(Math.abs(c), v)} = ${expr([[c, v], [d]])} ${sgn(-c)} ${term(Math.abs(c), v)}` });
      S.push({ m: `${expr([[a - c, v], [b]])} = ${N(d)}` });
    }
    if (b !== 0) { S.push({ t: moveConst(b) + ':' }); S.push({ m: `${term(a - c, v)} = ${N(d - b)}` }); }
    k = a - c; r = d - b; side = 'left';
  } else { // xLeft
    if (b !== 0) { S.push({ t: moveConst(b) + ':' }); S.push({ m: `${term(a, v)} = ${expr([[c, v], [d - b]])}` }); }
    if (c !== 0) { S.push({ t: moveTerm(c, v) + ':' }); S.push({ m: `${term(a - c, v)} = ${N(d - b)}` }); }
    k = a - c; r = d - b; side = 'left';
  }
  const ans = new Q(r, k);
  let fin = ans.toMath();
  if (mixed && !ans.isInt() && Math.abs(ans.n) > ans.d) fin += ` = ${ans.toMixed()}`;
  const lastM = () => { for (let j = S.length - 1; j >= 0; j--) if (S[j].m) return S[j].m; return ''; };
  if (k !== 1) {
    S.push({ t: `נחלק את שני האגפים ב־$${P(k)}$` + (k < 0 ? `. ${SIGN_NOTE}` : ':') });
    S.push({ m: side === 'left' ? `${fr(term(k, v), k)} = ${fr(r, k)}` : `${fr(r, k)} = ${fr(term(k, v), k)}` });
  }
  if (side === 'right') {
    if (lastM() !== `${fin} = ${v}`) S.push({ m: `${fin} = ${v}` });
    S.push({ t: 'כלומר:' });
  }
  if (lastM() !== `${v} = ${fin}`) S.push({ m: `${v} = ${fin}` });
  return { steps: S, answer: ans };
}

/* ======================================================================
   שלב 1 · חיבור וחיסור בשני האגפים   (סרטון: x + 7 = 10,  a − 5 = −2)
   ====================================================================== */
function addSub(level) {
  const v = level === 1 ? 'x' : pick(['x', 'x', 'x', 'a', 'y', 'm']);
  const form = pick(level === 1 ? ['plus', 'minus'] : level === 2 ? ['plus', 'aplus', 'minusNeg', 'minusNeg'] : ['rightPlus', 'plusNeg', 'minusNeg', 'rightMinus']);
  const isMinus = form === 'minus' || form === 'minusNeg' || form === 'rightMinus', onRight = form === 'rightPlus' || form === 'rightMinus';
  let a, x, b;
  for (;;) {
    a = rnd(2, 15);
    if (form === 'plus') x = rnd(1, 20);
    else if (form === 'minus') x = rnd(a + 1, a + 15);
    else if (form === 'plusNeg') x = rnd(-12, -1);
    else x = rndNZ(-8, 15);
    b = isMinus ? x - a : x + a;
    if (b !== 0) break;
  }
  const L = form === 'aplus' ? `${a} + ${v}` : `${v} ${isMinus ? '-' : '+'} ${a}`, side = s => (onRight ? `${b} = ${s}` : `${s} = ${b}`);
  const calc = expr([[b], [isMinus ? a : -a]]), undo = `${L} ${isMinus ? '+' : '-'} ${a}`; // מה שנשאר באגף השני, והאגף של הנעלם אחרי הפעולה
  const put = form === 'aplus' ? `${a} + ${P(x)}` : `${N(x)} ${isMinus ? '-' : '+'} ${a}`;
  return make({
    prompt: `פתרו את המשוואה:\n$${side(L)}$`, label: `${v} =`, answer: Q.of(x), v,
    known: slips(x, [
      { v: isMinus ? b - a : b + a, msg: isMinus ? `כאן חיסרתם ${a}. כדי לבטל חיסור צריך להוסיף ${a}, ובשני האגפים.` : `כאן הוספתם ${a}. כדי לבטל חיבור צריך לחסר ${a}, ובשני האגפים.` },
      { v: b, msg: `${tx(b)} הוא מה שיוצא אחרי ש${isMinus ? 'מחסרים' : 'מוסיפים'} ${a}. איזה מספר היה שם לפני זה?` },
      signSlip(x),
    ]),
    hints: [
      onRight ? `הפעם $${v}$ נמצא באגף ימין. גם כאן רוצים להשאיר אותו לבד. איזה מספר נמצא איתו?` : `רוצים להשאיר את $${v}$ לבד באגף שמאל. איזה מספר נמצא איתו?`,
      isMinus ? `מ־$${v}$ מחסרים $${a}$. כדי לבטל את זה מוסיפים $${a}$, ${BOTH}` : `ל־$${v}$ מוסיפים $${a}$. כדי לבטל את זה מחסרים $${a}$, ${BOTH}`,
      `נשאר לחשב:\n$${onRight ? `${calc} = ${v}` : `${v} = ${calc}`}$`,
    ],
    solution: [
      { t: `${isMinus ? `נוסיף $${a}$ לשני אגפי המשוואה` : `נחסר $${a}$ משני אגפי המשוואה`}, כדי להשאיר את $${v}$ לבד:` },
      { m: onRight ? `${calc} = ${undo}` : `${undo} = ${calc}` },
      { t: `${isMinus ? `לחסר $${a}$ ואז להוסיף $${a}$` : `להוסיף $${a}$ ואז לחסר $${a}$`} זה כמו לא לעשות כלום, ולכן $${v}$ נשאר לבד:` },
      ...(onRight ? [{ m: `${x} = ${v}` }, { t: 'זו אותה משוואה כמו:' }] : []),
      { m: `${v} = ${x}` },
      { ok: `בדיקה: $${side(put)}$ ✓` },
    ],
    check: onRight ? { a: 0, b, c: 1, d: isMinus ? -a : a } : { a: 1, b: isMinus ? -a : a, c: 0, d: b },
  });
}

/* ======================================================================
   שלב 2 · כפל וחילוק בשני האגפים   (סרטון: מאזניים, 3x = 9 → מחלקים ב־3)
   ====================================================================== */
function mulDiv(level) {
  const form = pick(level === 1 ? ['mul'] : level === 2 ? ['mul', 'div'] : ['mulNeg', 'divNeg', 'rightMul']);
  if (form === 'mul' || form === 'mulNeg' || form === 'rightMul') {
    const a = form === 'mulNeg' ? rnd(-9, -2) : rnd(2, 9), x = level === 1 ? rnd(1, 12) : rndNZ(-9, 12), b = a * x;
    const ax = term(a, 'x'), right = form === 'rightMul';
    return make({
      prompt: `פתרו את המשוואה:\n$${right ? `${b} = ${ax}` : `${ax} = ${b}`}$`, answer: Q.of(x),
      known: slips(x, [
        { v: b - a, msg: `${tx(a)} כופל את x. כדי לבטל כפל צריך לחלק, ולא לחסר.` },
        { v: b * a, msg: `כאן כפלתם עוד פעם ב־${tx(a)}. כדי לבטל כפל צריך לחלק.` },
        a < 0 ? { v: -x, msg: `המספר נכון, אבל הסימן לא. ${SIGN_WORDS}` } : signSlip(x),
      ]),
      hints: [
        `$${ax}$ זה $${P(a)}$ כפול $x$. המספר שכופל את $x$ נקרא **המקדם** של $x$, וכאן הוא $${a}$.`,
        `כדי לבטל כפל מחלקים. נחלק את שני האגפים ב־$${P(a)}$.`,
        `נשאר לחשב:\n$${right ? `${fr(b, a)} = x` : `x = ${fr(b, a)}`}$`,
      ],
      solution: [
        { t: `$x$ מוכפל ב־$${P(a)}$. כדי להישאר עם $x$ לבד, נחלק את שני אגפי המשוואה ב־$${P(a)}$` + (a < 0 ? `. ${SIGN_NOTE}` : ':') },
        { m: right ? `${fr(b, a)} = ${fr(ax, a)}` : `${fr(ax, a)} = ${fr(b, a)}` },
        ...(right ? [{ m: `${x} = x` }, { t: 'כלומר:' }] : []),
        { m: `x = ${x}` },
        { ok: `בדיקה: $${a} * ${P(x)} = ${b}$ ✓` },
      ],
      check: right ? { a: 0, b, c: a, d: 0 } : { a, b: 0, c: 0, d: b },
    });
  }
  // div, divNeg:  x/a = b
  const a = rnd(2, 9), b = form === 'divNeg' ? rnd(-9, -1) : rnd(1, 12), x = a * b;
  return make({
    prompt: `פתרו את המשוואה:\n$${fr('x', a)} = ${b}$`, answer: Q.of(x),
    known: slips(x, [
      { v: new Q(b, a), msg: `כאן חילקתם עוד פעם ב־${a}. כדי לבטל חילוק צריך לכפול.` },
      { v: b + a, msg: `x מחולק ב־${a}. כדי לבטל חילוק צריך לכפול, ולא להוסיף.` },
      { v: b, msg: `${tx(b)} הוא מה שיוצא אחרי שמחלקים את x ב־${a}. איזה מספר היה שם לפני החילוק?` },
      signSlip(x),
    ]),
    hints: [`קו השבר הוא סימן של חילוק: $x$ מחולק ב־$${a}$.`, `כדי לבטל חילוק כופלים. נכפיל את שני האגפים ב־$${a}$.`, `נשאר לחשב:\n$x = ${a} * ${P(b)}$`],
    solution: [
      { t: `$x$ מחולק ב־$${a}$. כדי להישאר עם $x$ לבד, נכפיל את שני אגפי המשוואה ב־$${a}$:` },
      { m: `${a} * ${fr('x', a)} = ${a} * ${P(b)}` },
      { m: `x = ${x}` },
      { ok: `בדיקה: $${fr(N(x), a)} = ${b}$ ✓` },
    ],
    check: { a: new Q(1, a), b: 0, c: 0, d: b },
  });
}

/* ======================================================================
   שלב 3 · משוואות בשני שלבים   (סרטון: ‎-16 = x/4 + 2)
   ====================================================================== */
function twoStep(level) {
  const form = pick(level === 1 ? ['axb'] : level === 2 ? ['axmb', 'xdivb'] : ['cxdivb', 'baxc', 'cxdivb']);
  const TWO = first => `יש כאן שני שלבים: קודם נשאיר את $${first}$ לבד, ואחר כך את $x$.`;
  for (;;) {
    let q, hints, sol, chk, x, known;
    if (form === 'axb' || form === 'axmb') {
      const a = rnd(2, level === 1 ? 6 : 8);
      x = level === 1 ? rnd(1, 10) : rndNZ(-5, 10);
      const bAbs = rnd(1, level === 1 ? 15 : 12), b = form === 'axb' ? bAbs : -bAbs;
      const c = a * x + b, rest = expr([[c], [-b]]);
      q = `${lin(a, b)} = ${c}`;
      hints = [TWO(`${a}x`), `${moveConst(b)}, ונשאר:\n$${a}x = ${rest}$`, `עכשיו נחלק את שני האגפים ב־$${a}$.`];
      known = [
        { v: c - b, msg: `זה ${a}x. נשאר עוד שלב: מחלקים ב־${a}.` },
        { v: new Q(c + b, a), msg: b > 0 ? `כאן הוספתם ${b}. כדי לבטל חיבור צריך לחסר ${b}.` : `כאן חיסרתם ${-b}. כדי לבטל חיסור צריך להוסיף ${-b}.` },
        { v: new Q(c, a).sub(b), msg: `קודם ${b > 0 ? 'מחסרים' : 'מוסיפים'} ${bAbs}, ורק אחר כך מחלקים. אם מחלקים קודם, צריך לחלק ב־${a} גם את ${bAbs}.` },
        { v: new Q(c, a), msg: `לא לשכוח את ${tx(`${sgn(b)} ${bAbs}`)}. קודם מבטלים אותו, ורק אחר כך מחלקים.` },
        { v: c - b - a, msg: `${a} כופל את x, ולכן בשלב השני מחלקים ולא מחסרים.` },
      ];
      sol = [
        { t: `שלב 1: ${moveConst(b)}:` },
        { m: `${a}x = ${rest}` },
        { m: `${a}x = ${c - b}` },
        { t: `שלב 2: נחלק את שני האגפים ב־$${a}$:` },
        { m: `${fr(a + 'x', a)} = ${fr(c - b, a)}` },
        { m: `x = ${x}` },
        { ok: `בדיקה: $${a} * ${P(x)} ${sgn(b)} ${bAbs} = ${c}$ ✓` },
      ];
      chk = { a, b, c: 0, d: c };
    } else if (form === 'xdivb' || form === 'cxdivb') { // x/a + b = c, או כמו בסרטון: c = x/a + b
      const right = form === 'cxdivb', a = right ? rnd(2, 8) : rnd(2, 6), qv = right ? rndNZ(-10, 10) : rndNZ(-6, 8), b = right ? rndNZ(-6, 10) : rnd(1, 10), c = qv + b;
      if (right && c === 0) continue;
      x = a * qv;
      const xa = fr('x', a), full = `${xa} ${sgn(b)} ${Math.abs(b)}`, rest = expr([[c], [-b]]), eq = (l, r) => (right ? `${r} = ${l}` : `${l} = ${r}`);
      q = eq(full, c);
      hints = [
        `${right ? 'הנעלם נמצא הפעם באגף ימין. ' : ''}${TWO(xa)}`,
        `${moveConst(b)}, ונשאר:\n$${eq(xa, rest)}$`,
        `עכשיו נכפיל את שני האגפים ב־$${a}$.`,
      ];
      known = [
        { v: qv, msg: `זה מה שיוצא אחרי שמחלקים את x ב־${a}. נשאר עוד שלב: כופלים ב־${a}.` },
        { v: a * (c + b), msg: b > 0 ? `כאן הוספתם ${b}. כדי לבטל חיבור צריך לחסר ${b}.` : `כאן חיסרתם ${-b}. כדי לבטל חיסור צריך להוסיף ${-b}.` },
        { v: a * c - b, msg: `קודם ${b > 0 ? 'מחסרים' : 'מוסיפים'} ${Math.abs(b)}, ורק אחר כך כופלים. אם כופלים קודם, צריך לכפול ב־${a} גם את ${Math.abs(b)}.` },
        { v: a * c, msg: `לא לשכוח את ${tx(`${sgn(b)} ${Math.abs(b)}`)}. קודם מבטלים אותו, ורק אחר כך כופלים.` },
        { v: new Q(qv, a), msg: `כדי לבטל חילוק כופלים, ולא מחלקים עוד פעם.` },
      ];
      sol = [
        { t: `שלב 1: ${moveConst(b)}:` },
        { m: eq(xa, rest) },
        { m: eq(xa, qv) },
        { t: `שלב 2: נכפיל את שני האגפים ב־$${a}$:` },
        { m: eq('x', `${a} * ${P(qv)}`) },
        ...(right ? [{ m: `${x} = x` }, { t: 'כלומר:' }] : []),
        { m: `x = ${x}` },
        { ok: `בדיקה: $${fr(N(x), a)} ${sgn(b)} ${Math.abs(b)} = ${P(qv)} ${sgn(b)} ${Math.abs(b)} = ${c}$ ✓` },
      ];
      chk = right ? { a: 0, b: c, c: new Q(1, a), d: b } : { a: new Q(1, a), b, c: 0, d: c };
    } else { // baxc:  b − ax = c
      const a = rnd(2, 7), b = rnd(5, 20);
      x = rndNZ(-6, 9);
      const c = b - a * x, rest = expr([[c], [-b]]);
      q = `${b} - ${a}x = ${c}`;
      hints = [`${TWO(`-${a}x`)} שימו לב: המינוס שייך ל־$${a}x$.`, `נחסר $${b}$ משני האגפים, ונשאר:\n$-${a}x = ${rest}$`, `עכשיו נחלק את שני האגפים ב־$(-${a})$. ${SIGN_NOTE}`];
      known = [
        { v: -x, msg: `המספר נכון, אבל הסימן לא. לפני ${a}x יש מינוס, ולכן מחלקים ב־${tx(-a)}.` },
        { v: c - b, msg: `זה ${tx(`-${a}x`)}. נשאר עוד שלב: מחלקים ב־${tx(-a)}.` },
        { v: b - c, msg: `זה ${a}x. נשאר עוד שלב: מחלקים ב־${a}.` },
        { v: new Q(c + b, a), msg: `כאן חיברתם את ${b} ואת ${tx(c)}. כדי לבטל את ${b} צריך לחסר אותו משני האגפים.` },
        { v: new Q(c + b, -a), msg: `כאן חיברתם את ${b} ואת ${tx(c)}. כדי לבטל את ${b} צריך לחסר אותו משני האגפים.` },
      ];
      sol = [
        { t: `שלב 1: נחסר $${b}$ משני האגפים. המינוס שלפני $${a}x$ נשאר:` },
        { m: `-${a}x = ${rest}` },
        { m: `-${a}x = ${c - b}` },
        { t: `שלב 2: נחלק את שני האגפים ב־$(-${a})$. ${SIGN_NOTE}` },
        { m: `${fr(`-${a}x`, -a)} = ${fr(c - b, -a)}` },
        { m: `x = ${x}` },
        { ok: `בדיקה: $${b} - ${a} * ${P(x)} = ${c}$ ✓` },
      ];
      chk = { a: -a, b, c: 0, d: c };
    }
    return make({ prompt: `פתרו את המשוואה:\n$${q}$`, answer: Q.of(x), known: slips(x, [...known, signSlip(x)]), hints, solution: sol, check: chk });
  }
}

/* ======================================================================
   שלב 4 · כינוס איברים דומים   (סרטון: 3 תפוחים ועוד 7 תפוחים; 4a + 2a = 6a; 5x − 2x = 3x)
   ====================================================================== */
export function choicesFrom(correct, wrong, fallback = []) {
  const out = [correct];
  for (const w of [...wrong, ...fallback]) {
    if (out.length === 4) break;
    if (w && w !== '0' && !out.includes(w)) out.push(w);
  }
  const sh = shuffle(out);
  return { choices: sh, correct: sh.indexOf(correct) };
}

function likeSimplify(level) {
  const v = pick(['x', 'a', 'y', 'm']);
  const times = n => (n === 1 ? `פעם אחת $${v}$` : n === 2 ? `פעמיים $${v}$` : `$${n}$ פעמים $${v}$`), apples = n => (n === 1 ? 'תפוח אחד' : n === 2 ? 'שני תפוחים' : `${n} תפוחים`);
  const ASK = 'איזה ביטוי מקבלים אחרי שמכנסים את האיברים הדומים?';
  if (level === 1) {
    const p = rnd(2, 9), q = rnd(1, 8);
    const plus = p <= q || Math.random() < 0.6;
    const e = plus ? `${term(p, v)} + ${term(q, v)}` : `${term(p, v)} - ${term(q, v)}`;
    const correct = term(plus ? p + q : p - q, v);
    const wrong = plus ? [term(p * q, v), String(p + q), term(p - q || p + q + 1, v)] : [term(p + q, v), String(p - q), term(q - p, v)];
    const { choices, correct: ci } = choicesFrom(correct, wrong, [term(p + q + 2, v), term(p + q - 1 || 11, v)]);
    return make({
      kind: 'choice', choiceMath: true, choices, correct: ci,
      prompt: `${ASK}\n$${e}$`,
      hints: [
        `איברים דומים הם איברים עם אותה אות, למשל $3${v}$ ו־$2${v}$. אפשר לחבר אותם ולחסר אותם.`,
        plus ? `יש כאן ${times(p)}, ועוד ${times(q)}. כמה פעמים $${v}$ יש ביחד?` : `יש כאן ${times(p)}, ומורידים ${q === 1 ? 'אחד' : q === 2 ? 'שניים' : `$${q}$`} מהם. כמה נשאר?`,
      ],
      solution: [
        { t: plus
          ? `חשבו על תפוחים: ${apples(p)} ועוד ${apples(q)} הם ביחד ${apples(p + q)}. גם כאן, ${times(p)} ועוד ${times(q)} הם ביחד ${times(p + q)}:`
          : `חשבו על תפוחים: היו ${apples(p)}, הורידו ${q === 1 ? 'אחד' : q === 2 ? 'שניים' : q}, ${p - q === 1 ? 'ונשאר תפוח אחד' : `ונשארו ${apples(p - q)}`}. אותו דבר עם $${v}$:` },
        { m: `${e} = ${correct}` },
      ],
      check: { kind: 'simplify' },
    });
  }
  for (;;) {
    const p = rnd(2, 8), q = rndNZ(-6, 7), c = rndNZ(-9, 9), d = rndNZ(-9, 9);
    if (p + q === 0 || c + d === 0 || q === 1 && p === 1) continue;
    const e = expr([[p, v], [c], [q, v], [d]]);
    const correct = expr([[p + q, v], [c + d]]);
    const wrong = [expr([[p + q + c + d, v]]), expr([[p + q, v], [c - d]]), expr([[p - q, v], [c + d]]), expr([[p + q, v], [-(c + d)]])];
    const { choices, correct: ci } = choicesFrom(correct, wrong, [expr([[p + q + 1, v], [c + d]]), expr([[p + q, v], [c + d + 1]])]);
    return make({
      kind: 'choice', choiceMath: true, choices, correct: ci,
      prompt: `${ASK}\n$${e}$`,
      hints: [
        `יש כאן שני סוגים של איברים: איברים עם $${v}$, ומספרים לבד. מכנסים כל סוג לחוד, והסימן שלפני כל איבר הולך איתו.`,
        `האיברים עם $${v}$:\n$${expr([[p, v], [q, v]])} = ${term(p + q, v)}$`,
        `והמספרים:\n$${expr([[c], [d]])} = ${c + d}$`,
      ],
      solution: [
        { t: 'נסדר את האיברים כך שהאיברים הדומים יהיו זה ליד זה. כל איבר זז יחד עם הסימן שלפניו:' },
        { m: expr([[p, v], [q, v], [c], [d]]) },
        { t: `נכנס את האיברים עם $${v}$:` },
        { m: `${expr([[p, v], [q, v]])} = ${term(p + q, v)}` },
        { t: 'נחשב את המספרים:' },
        { m: `${expr([[c], [d]])} = ${c + d}` },
        { t: 'ולכן:' },
        { m: `${e} = ${correct}` },
      ],
      check: { kind: 'simplify' },
    });
  }
}

function likeSolve(level) {
  for (;;) {
    if (level <= 2) {
      const p = rnd(1, 7), q = rnd(1, 7), x = rnd(1, 9), k = p + q, c = k * x;
      const e = expr([[p, 'x'], [q, 'x']]);
      const r = solveLin({ a: k, b: 0, c: 0, d: c });
      const only = (n, m) => (n > 1 ? [{ v: new Q(c, n), msg: m === 1 ? 'x לבד הוא פעם אחת x, וצריך לספור גם אותו.' : `כאן חילקתם רק ב־${n}. קודם מכנסים: ביחד יש ${k} פעמים x.` }] : []);
      return make({
        prompt: `פתרו את המשוואה:\n$${e} = ${c}$`, answer: Q.of(x),
        known: slips(x, [...only(p, q), ...only(q, p), { v: new Q(c, p * q), msg: 'מחברים את המספרים שלפני ה־x, ולא כופלים אותם.' }, { v: c - k, msg: `${k} כופל את x, ולכן מחלקים ולא מחסרים.` }]),
        hints: ['באגף שמאל יש שני איברים עם $x$. קודם מכנסים אותם לאיבר אחד.', `אחרי שמכנסים, המשוואה היא:\n$${term(k, 'x')} = ${c}$`, `עכשיו נחלק את שני האגפים ב־$${k}$.`],
        solution: [{ t: 'נכנס איברים דומים באגף שמאל:' }, { m: `${term(k, 'x')} = ${c}` }, ...r.steps, checkLine([[p, 'x'], [q, 'x']], [[c]], x)],
        check: { a: k, b: 0, c: 0, d: c },
      });
    }
    const p = rnd(2, 8), q = rndNZ(-6, 6), x = rndNZ(-5, 9), c = rndNZ(-12, 12), k = p + q;
    if (k <= 0 || k === 1 && Math.random() < 0.7) continue;
    const d = k * x + c;
    if (Math.abs(d) > 60) continue;
    const left = [[p, 'x'], [c], [q, 'x']];
    const r = solveLin({ a: k, b: c, c: 0, d });
    return make({
      prompt: `פתרו את המשוואה:\n$${expr(left)} = ${d}$`, answer: Q.of(x),
      known: slips(x, [
        { v: new Q(d, k), msg: `לא לשכוח את ${tx(`${sgn(c)} ${Math.abs(c)}`)} שבאגף שמאל. קודם מבטלים אותו.` },
        { v: new Q(d + c, k), msg: undoMsg(c) },
        ...(k > 1 ? [{ v: d - c, msg: `זה ${k}x. נשאר עוד שלב: מחלקים ב־${k}.` }] : []),
        ...(p !== q ? [{ v: new Q(d - c, p - q), msg: `בדקו את הסימן שלפני ${term(Math.abs(q), 'x')}: ${q < 0 ? 'יש שם מינוס, ולכן מחסרים אותו' : 'יש שם פלוס, ולכן מחברים אותו'}.` }] : []),
        signSlip(x),
      ]),
      hints: [
        'באגף שמאל יש שני איברים עם $x$. קודם מכנסים אותם, וכל אחד לוקח איתו את הסימן שלפניו.',
        `אחרי שמכנסים, המשוואה היא:\n$${lin(k, c)} = ${d}$`,
        `${moveConst(c)}${k > 1 ? `, ואחר כך נחלק את שני האגפים ב־$${k}$` : ''}.`,
      ],
      solution: [{ t: 'נכנס איברים דומים באגף שמאל:' }, { m: `${lin(k, c)} = ${d}` }, ...r.steps, checkLine(left, [[d]], x)],
      check: { a: k, b: c, c: 0, d },
    });
  }
}

function likeTerms(level, ctx = {}) {
  const i = ctx.i ?? 99;
  const simplify = level === 1 || (level === 2 && (i === 2 || i === 4));
  return simplify ? likeSimplify(level) : likeSolve(level);
}

/* ======================================================================
   שלב 5 · נעלם בשני האגפים: המאזניים   (סרטון: 3y + 3 = y + 7)
   ====================================================================== */
function balanceParams(level) {
  for (;;) {
    let a, c;
    if (level === 1) { c = 1; a = rnd(2, 3); } else { a = rnd(2, 4); c = rnd(1, a - 1); if (level === 3 && Math.random() < 0.5) [a, c] = [c, a]; }
    const y = rnd(1, level === 1 ? 3 : 4), sBig = rnd(level === 1 ? 0 : 1, 4);
    const big = Math.max(a, c), small = Math.min(a, c), sSmall = (big - small) * y + sBig;
    if (sSmall > 12) continue;
    return a > c ? { a, b: sBig, c, d: sSmall, y } : { a, b: sSmall, c, d: sBig, y };
  }
}

// ציור מאזניים: משמאל a קופסאות ו־b קוביות, מימין c קופסאות ו־d קוביות
export function balanceSVG(a, b, c, d, v = 'y') {
  const load = (x, n) => [x ? (x === 1 ? 'קופסה אחת' : `${x} קופסאות`) : '', n ? (n === 1 ? 'קובייה אחת' : `${n} קוביות`) : ''].filter(Boolean).join(' ועוד ');
  const W = 420, H = 232, cx = 210, beamY = 52, panY = 168, arm = 128;
  const out = [`<svg class="balance" viewBox="0 0 ${W} ${H}" role="img" aria-label="מאזניים מאוזנים. בצד שמאל ${load(a, b)}, ובצד ימין ${load(c, d)}.">`];
  out.push(`<path class="bl-stand" d="M${cx - 44},${H - 4} L${cx + 44},${H - 4} L${cx + 9},${beamY + 6} L${cx - 9},${beamY + 6} Z"/>`);
  out.push(`<rect class="bl-beam" x="${cx - arm - 12}" y="${beamY - 6}" width="${2 * arm + 24}" height="12" rx="6"/>`);
  out.push(`<circle class="bl-pin" cx="${cx}" cy="${beamY}" r="7"/>`);
  for (const s of [-1, 1]) {
    const px = cx + s * arm;
    out.push(`<path class="bl-str" d="M${px},${beamY} L${px - 74},${panY} M${px},${beamY} L${px + 74},${panY}"/>`);
    out.push(`<path class="bl-pan" d="M${px - 82},${panY} L${px + 82},${panY} Q${px},${panY + 28} ${px - 82},${panY} Z"/>`);
  }
  out.push(pile(cx - arm, panY, a, b, v), pile(cx + arm, panY, c, d, v));
  out.push('</svg>');
  return out.join('');
}
function pile(px, panY, boxes, cubes, v) {
  const bw = 24, bh = 28, gap = 4, cw = 12, cg = 2, perRow = 4;
  const boxesW = boxes ? boxes * bw + (boxes - 1) * gap : 0;
  const cols = Math.min(cubes, perRow), cubesW = cols ? cols * cw + (cols - 1) * cg : 0;
  const total = boxesW + (boxes && cubes ? 8 : 0) + cubesW;
  const x0 = px - total / 2, out = [];
  for (let k = 0; k < boxes; k++) {
    const x = x0 + k * (bw + gap), y = panY - bh;
    out.push(`<rect class="bl-box" x="${x}" y="${y}" width="${bw}" height="${bh}" rx="4"/><text class="bl-boxt" x="${x + bw / 2}" y="${y + bh / 2 + 6}" text-anchor="middle">${v}</text>`);
  }
  const cx0 = x0 + boxesW + (boxes && cubes ? 8 : 0);
  for (let k = 0; k < cubes; k++) {
    const row = Math.floor(k / perRow), col = k % perRow;
    out.push(`<rect class="bl-cube" x="${cx0 + col * (cw + cg)}" y="${panY - (row + 1) * (cw + cg)}" width="${cw}" height="${cw}" rx="2"/>`);
  }
  return out.join('');
}

function balance(level, ctx = {}) {
  const i = ctx.i ?? 99;
  const { a, b, c, d, y } = balanceParams(level);
  const v = 'y', L = lin(a, b, v), R = lin(c, d, v);
  const visual = balanceSVG(a, b, c, d, v);
  const legend = `המאזניים מאוזנים. כל הקופסאות שוקלות אותו דבר, $${v}$ ק״ג כל אחת, וכל קובייה קטנה שוקלת קילוגרם אחד.`;
  const big = Math.max(a, c), small = Math.min(a, c), leftBig = a > c;
  const sBig = leftBig ? b : d, sSmall = leftBig ? d : b;
  const boxes = n => (n === 1 ? 'קופסה אחת' : `${n} קופסאות`), cubes = n => (n === 1 ? 'קובייה אחת' : `${n} קוביות`);
  const sideVal = (n, s) => (s === 0 ? `${n} * ${y}` : `${n === 1 ? '' : `${n} * `}${y} + ${s}`);
  const solve = [
    { t: `נוריד ${boxes(small)} מכל צד (כלומר נחסר $${term(small, v)}$ משני האגפים). המאזניים נשארים מאוזנים:` },
    { m: leftBig ? `${lin(big - small, sBig, v)} = ${sSmall}` : `${sSmall} = ${lin(big - small, sBig, v)}` },
  ];
  if (sBig > 0) solve.push({ t: `נוריד ${cubes(sBig)} מכל צד:` }, { m: leftBig ? `${term(big - small, v)} = ${sSmall - sBig}` : `${sSmall - sBig} = ${term(big - small, v)}` });
  if (big - small > 1) solve.push({ t: `נחלק את מה שיש בכל צד ל־${big - small} חלקים שווים (נחלק את שני האגפים ב־$${big - small}$):` }, { m: `${v} = ${fr(sSmall - sBig, big - small)} = ${y}` });
  else if (solve[solve.length - 1].m !== `${v} = ${y}`) solve.push({ t: 'כלומר:' }, { m: `${v} = ${y}` });
  const okL = { ok: `בדיקה, בקילוגרמים:\nבצד שמאל: $${sideVal(a, b)} = ${a * y + b}$\nבצד ימין: $${sideVal(c, d)} = ${c * y + d}$ ✓` };
  const each = n => (n === 1 ? `שוקלת $${v}$ ק״ג` : `כל אחת שוקלת $${v}$ ק״ג`);
  const read = { t: `בצד שמאל יש ${boxes(a)} (${each(a)})${b ? ` ועוד ${cubes(b)}` : ''}, ובצד ימין ${boxes(c)}${d ? ` ועוד ${cubes(d)}` : ''}. המאזניים מאוזנים, ולכן:` };

  if (i === 0 || i === 3) { // איזו משוואה מתאימה למאזניים?
    const correct = `${L} = ${R}`;
    const cand = [[a, d, c, b], [b, a, d, c], [a, b, c, d + 1], [a - 1, b, c, d], [a + c, b, 0, d], [a, b + 1, c, d]]
      .filter(([A, B, C, D]) => A >= 0 && C >= 0 && !(A === C && B === D) && !(A !== C && new Q(D - B, A - C).eq(y)))
      .map(([A, B, C, D]) => `${lin(A, B, v)} = ${lin(C, D, v)}`);
    const { choices, correct: ci } = choicesFrom(correct, shuffle(cand));
    return make({
      kind: 'choice', choiceMath: true, choices, correct: ci, visual,
      prompt: `${legend}\nאיזו משוואה מתאימה למאזניים?`,
      hints: [`כמה קופסאות וכמה קוביות יש בצד שמאל? כל קופסה היא $${v}$, וכל קובייה היא $1$.`, `בצד שמאל, בקילוגרמים, יש:\n$${L}$`, `ובצד ימין יש:\n$${R}$\nהמאזניים מאוזנים, ולכן שני הצדדים שווים.`],
      solution: [read, { m: correct }, { t: 'ואם רוצים גם לפתור:' }, ...solve, okL],
      check: { a, b, c, d, kind: 'balance-eq', y },
    });
  }
  return make({
    visual, label: `${v} =`, suffix: 'ק״ג', noMinus: true, answer: Q.of(y),
    prompt: `${legend} המשוואה של המאזניים היא:\n$${L} = ${R}$\nכמה שוקלת קופסה אחת?`,
    known: slips(y, [
      ...(big - small > 1 ? [{ v: sSmall - sBig, msg: `זה המשקל של ${boxes(big - small)} ביחד. כמה שוקלת קופסה אחת?` }] : []),
      ...(sBig ? [{ v: new Q(sSmall, big - small), msg: `לא לשכוח להוריד גם ${cubes(sBig)} מכל צד.` }] : []),
      { v: new Q(sSmall - sBig, big + small), msg: 'יש קופסאות בשני הצדדים. לא מחברים אותן, אלא מורידים מכל צד אותו מספר של קופסאות.' },
      { v: new Q(sSmall + sBig, big - small), msg: 'מורידים קוביות מכל צד, ולא מוסיפים.' },
    ]),
    hints: [
      `נוריד ${boxes(small)} מכל צד, כך שהקופסאות יישארו רק בצד אחד.`,
      sBig > 0 ? `עכשיו נוריד ${cubes(sBig)} מכל צד.` : 'עכשיו נשארו רק קוביות בצד אחד.',
      big - small > 1 ? `נחלק את שני הצדדים ל־${big - small} חלקים שווים.` : 'קופסה אחת שווה למספר הקוביות שנשארו בצד השני.',
    ],
    solution: [read, { m: `${L} = ${R}` }, ...solve, okL],
    check: { a, b, c, d },
  });
}

/* ======================================================================
   שלב 6 · משוואות 3   (סרטון: 2x + 3 = 5x − 2  →  x = 5/3 = 1 2/3)
   ====================================================================== */
function bothSides(level) {
  for (;;) {
    let a, c, b, d, xq;
    const fracShare = level === 2 ? 0.45 : 0.55;
    if (level === 1 || Math.random() > fracShare) { // פתרון שלם (ברמה 3 גם שלילי)
      a = rnd(1, 9); c = rnd(1, 9); if (a === c) continue;
      const x = level === 3 ? rndNZ(-5, 8) : rnd(1, 8);
      b = level === 3 ? rndNZ(-12, 12) : rnd(1, 12); d = (a - c) * x + b;
      if (d === 0 || Math.abs(d) > 40 || (level < 3 && d < 1)) continue;
      xq = Q.of(x);
    } else {
      const qd = pick([2, 3, 3, 4, 5]);
      let p; do p = rnd(1, 3 * qd); while (p % qd === 0);
      if (level === 3 && Math.random() < 0.35) p = -p;
      const ks = [1, 2].filter(k => k * qd <= 8);
      const diff = (Math.random() < 0.5 ? 1 : -1) * pick(ks) * qd;
      c = rnd(1, 9); a = c + diff; if (a < 1 || a > 9) continue;
      b = level === 2 ? rnd(1, 12) : rndNZ(-12, 12);
      d = b + (diff / qd) * p;
      if (d === 0 || Math.abs(d) > 40 || (level === 2 && d < 1)) continue;
      xq = new Q(p, qd);
    }
    const left = [[a, 'x'], [b]], right = [[c, 'x'], [d]];
    const r = solveLin({ a, b, c, d }, { strategy: 'smaller', mixed: true, explicit: true, note: true });
    if (!r.answer.eq(xq)) throw new Error('bothSides: answer mismatch');
    const small = Math.min(a, c), k = Math.abs(a - c), near = c > a ? d : b, far = c > a ? b : d; // near: המספר שנשאר באגף של x
    return make({
      prompt: `פתרו את המשוואה:\n$${expr(left)} = ${expr(right)}$`, answer: xq,
      note: 'אפשר לכתוב שבר, למשל 5/3, או מספר מעורב, למשל \u20661 2/3\u2069.', // בידוד משמאל לימין, אחרת מוצג "2/3 1"
      known: slips(xq, [
        { v: new Q(d - b, a + c), msg: `האיברים עם x נמצאים בשני אגפים. כדי שיישארו רק באגף אחד מחסרים ${term(small, 'x')} משני האגפים, ולא מחברים.` },
        { v: new Q(b - d, a + c), msg: `האיברים עם x נמצאים בשני אגפים. כדי שיישארו רק באגף אחד מחסרים ${term(small, 'x')} משני האגפים, ולא מחברים.` },
        { v: new Q(far + near, k), msg: undoMsg(near) },
        ...(k > 1 ? [{ v: far - near, msg: `זה ${k}x. נשאר עוד שלב: מחלקים ב־${k}.` }, { v: new Q(far, k), msg: `לא לשכוח את ${tx(`${sgn(near)} ${Math.abs(near)}`)}. קודם מבטלים אותו, ורק אחר כך מחלקים.` }] : []),
        ...(xq.isInt() || far === near ? [] : [{ v: new Q(k, far - near), msg: 'השבר הפוך. מחלקים במספר שלפני x, ולכן הוא צריך להיות למטה.' }]),
        signSlip(xq),
      ]),
      hints: [
        `$x$ מופיע בשני האגפים, ורוצים שיישאר רק באחד מהם. ${moveTerm(small)}.`,
        `אחרי זה המשוואה היא:\n$${c > a ? `${N(b)} = ${lin(k, d)}` : `${lin(k, b)} = ${N(d)}`}$`,
        `עכשיו ${moveConst(near)}${k > 1 ? `, ובסוף נחלק את שני האגפים ב־$${k}$${level > 1 ? '. אם יוצא שבר, זה בסדר גמור' : ''}` : ''}.`,
      ],
      solution: [...r.steps, checkLine(left, right, xq)],
      check: { a, b, c, d },
    });
  }
}

/* ======================================================================
   שלב 7 · נעלם בשני האגפים עם מספרים שליליים   (סרטון: 20 − 7x = 6x − 6)
   ====================================================================== */
function negatives(level) {
  for (;;) {
    let a, b, c, x;
    if (level === 1) { a = rnd(2, 7); c = rnd(-5, -1); x = rnd(1, 6); b = rndNZ(-10, 12); }
    else if (level === 2) { a = -rnd(2, 9); c = rnd(2, 9); x = rnd(1, 6); b = rnd(5, 25); }
    else { a = rndNZ(-9, 9); c = rndNZ(-9, 9); x = rnd(-6, -1); b = rndNZ(-15, 15); }
    if (a === c) continue;
    const d = (a - c) * x + b, k = a - c;
    if (d === 0 || Math.abs(d) > 45) continue;
    if (level === 2 && d > 0) continue; // הצורה מהסרטון: 20 − 7x = 6x − 6
    const left = level === 2 || Math.random() < 0.35 ? [[b], [a, 'x']] : [[a, 'x'], [b]];
    const right = [[c, 'x'], [d]];
    const r = solveLin({ a, b, c, d }, { strategy: 'xLeft' });
    return make({
      prompt: `פתרו את המשוואה:\n$${expr(left)} = ${expr(right)}$`, answer: Q.of(x),
      known: slips(x, [
        k < 0 ? { v: -x, msg: `המספר נכון, אבל הסימן לא. ${SIGN_WORDS}` } : signSlip(x),
        ...(a + c ? [{ v: new Q(d - b, a + c), msg: undoMsg(c, 'x') }] : []),
        { v: new Q(d + b, k), msg: undoMsg(b) },
        ...(k !== 1 && k !== -1 ? [{ v: d - b, msg: `זה ${tx(term(k, 'x'))}. נשאר עוד שלב: מחלקים ב־${tx(k)}.` }] : []),
      ]),
      hints: [
        'רוצים שכל המספרים יהיו באגף אחד, וכל האיברים עם $x$ באגף השני.',
        `${moveConst(b)}, ואחר כך ${moveTerm(c)}.`,
        `אחרי זה המשוואה היא:\n$${term(k, 'x')} = ${d - b}$${k === 1 ? '' : `\nעכשיו נחלק את שני האגפים ב־$${P(k)}$.${k < 0 ? ` ${SIGN_NOTE}` : ''}`}`,
      ],
      solution: [...r.steps, checkLine(left, right, x)],
      check: { a, b, c, d },
    });
  }
}

/* ======================================================================
   שלב 8 · משוואות עם סוגריים   (סרטון: 3(x − 1) = 2(x + 3), וחידת מספרים: 5x − 3 = 3(x + 5))
   ====================================================================== */
const MALE = ['איתי', 'עומר', 'יונתן', 'עידו', 'רועי', 'אלון', 'דוד', 'אלעד'];
const FEMALE = ['נועה', 'מאיה', 'תמר', 'שירה', 'יעל', 'הילה', 'מיכל', 'דנה'];
const GM = { hu: 'הוא', ben: 'בן', shel: 'שלו', yihye: 'יהיה', haya: 'היה', mevugar: 'מבוגר', tzair: 'צעיר', omer: 'אומר' };
const GF = { hu: 'היא', ben: 'בת', shel: 'שלה', yihye: 'תהיה', haya: 'הייתה', mevugar: 'מבוגרת', tzair: 'צעירה', omer: 'אומרת' };
function person(not) { for (;;) { const f = Math.random() < 0.5, n = pick(f ? FEMALE : MALE); if (n !== not) return { n, g: f ? GF : GM }; } }
function twoPeople() { const A = person(); return [A, person(A.n)]; }
const both = (A, B, m, f) => (A.g === GF && B.g === GF ? f : m); // 'שתיהן' רק כששתיהן בנות
const distrib = (p, q) => `${p} * x ${sgn(q)} ${p} * ${Math.abs(q)}`; // 3(x − 1) → 3 * x − 3 * 1

function numberPuzzle() {
  for (;;) {
    const k2 = rnd(2, 4), k1 = rnd(k2 + 1, 7), x = rnd(2, 12), m2 = rnd(1, 8);
    const m1 = k1 * x - k2 * (x + m2);
    if (m1 < 1 || m1 > 20) continue;
    const [A, B] = twoPeople();
    const r = solveLin({ a: k1, b: -m1, c: k2, d: k2 * m2 });
    return make({
      label: 'המספר:', labelDir: 'rtl', answer: Q.of(x),
      prompt: `${A.n} ו${B.n} ${both(A, B, 'ממציאים', 'ממציאות')} חידת מספרים.\n${A.n} ${A.g.omer}: ״חשבו על מספר, כפלו אותו ב־${k1}, והורידו ${m1} מהתוצאה.״\n${B.n} ${B.g.omer}: ״חשבו על מספר, הוסיפו לו ${m2}, וכפלו את התוצאה ב־${k2}.״\nיש מספר אחד שבשתי הדרכים יוצאת ממנו אותה תוצאה. מהו המספר?`,
      known: slips(x, [
        { v: new Q(m1 + m2, k1 - k2), msg: `לפי ${B.n} כופלים ב־${k2} את כל התוצאה, גם את ${m2}. לכן צריך סוגריים.` },
        { v: k1 * x - m1, msg: 'זו התוצאה שיוצאת בשתי הדרכים. השאלה היא על המספר שחשבו עליו בהתחלה.' },
      ]),
      hints: [
        `נכתוב $x$ במקום המספר. לפי ${A.n} כופלים אותו ב־$${k1}$, ואז מחסרים $${m1}$:\n$${k1}x - ${m1}$`,
        `לפי ${B.n} קודם מוסיפים $${m2}$, ורק אחר כך כופלים את כל התוצאה ב־$${k2}$. לכן צריך סוגריים:\n$${k2}(x + ${m2})$`,
        `שתי התוצאות שוות, ולכן המשוואה היא:\n$${k1}x - ${m1} = ${k2}(x + ${m2})$\nעכשיו פותחים את הסוגריים ופותרים.`,
      ],
      solution: [
        { t: `נסמן את המספר ב־$x$. בדרך של ${A.n} מקבלים $${k1}x - ${m1}$, ובדרך של ${B.n} מקבלים $${k2}(x + ${m2})$. התוצאות שוות, ולכן:` },
        { m: `${k1}x - ${m1} = ${k2}(x + ${m2})` },
        { t: `נפתח את הסוגריים (חוק הפילוג): נכפיל ב־$${k2}$ כל אחד מהאיברים שבתוכם:` },
        { m: `${k1}x - ${m1} = ${k2}x + ${k2 * m2}` },
        ...r.steps,
        { ok: `בדיקה:\nבדרך של ${A.n}: $${k1} * ${x} - ${m1} = ${k1 * x - m1}$\nבדרך של ${B.n}: $${k2} * (${x} + ${m2}) = ${k2 * (x + m2)}$ ✓` },
      ],
      check: { a: k1, b: -m1, c: k2, d: k2 * m2 },
    });
  }
}

function parens(level) {
  if (level === 3) return numberPuzzle();
  for (;;) {
    if (level === 1) {
      const p = rnd(2, 6), q = rndNZ(-6, 8), x = rndNZ(-4, 9), n = p * (x + q);
      if (n === 0) continue;
      const r = solveLin({ a: p, b: p * q, c: 0, d: n });
      return make({
        prompt: `פתרו את המשוואה:\n$${p}(${lin(1, q)}) = ${n}$`, answer: Q.of(x),
        known: slips(x, [
          { v: new Q(n - q, p), msg: `ה־${p} שלפני הסוגריים כופל גם את ${Math.abs(q)}, ולא רק את x.` },
          { v: x + q, msg: `זה מה שיוצא בתוך הסוגריים. ומה הוא x?` },
          { v: n - p * q, msg: `זה ${p}x. נשאר עוד שלב: מחלקים ב־${p}.` },
          { v: new Q(n + p * q, p), msg: undoMsg(p * q) },
          signSlip(x),
        ]),
        hints: [
          `קודם פותחים את הסוגריים: $${p}$ כופל כל אחד מהאיברים שבתוכם. לזה קוראים חוק הפילוג.`,
          `אחרי שפותחים את הסוגריים מקבלים:\n$${p}(${lin(1, q)}) = ${lin(p, p * q)}$`,
          `עכשיו זו משוואה בשני שלבים:\n$${lin(p, p * q)} = ${n}$`,
        ],
        solution: [
          { t: `נפתח את הסוגריים (חוק הפילוג): נכפיל ב־$${p}$ כל אחד מהאיברים שבתוכם:` },
          { m: `${distrib(p, q)} = ${n}` },
          { m: `${lin(p, p * q)} = ${n}` },
          ...r.steps,
          { ok: `בדיקה: $${p} * (${N(x)} ${sgn(q)} ${Math.abs(q)}) = ${p} * ${P(x + q)} = ${n}$ ✓` },
        ],
        check: { a: p, b: p * q, c: 0, d: n },
      });
    }
    const p = rnd(2, 6), rr = rnd(2, 6);
    if (p === rr) continue;
    const x = rndNZ(-5, 9), q = rndNZ(-6, 6), num = (p - rr) * x + p * q;
    if (num % rr !== 0) continue;
    const s = num / rr;
    if (s === 0 || Math.abs(s) > 9) continue;
    const r = solveLin({ a: p, b: p * q, c: rr, d: rr * s }), k = Math.abs(p - rr);
    return make({
      prompt: `פתרו את המשוואה:\n$${p}(${lin(1, q)}) = ${rr}(${lin(1, s)})$`, answer: Q.of(x),
      known: slips(x, [
        { v: new Q(s - q, p - rr), msg: 'המספר שלפני הסוגריים כופל כל אחד מהאיברים שבתוכם: גם את x וגם את המספר.' },
        { v: x + q, msg: `זה מה שיוצא בתוך הסוגריים שבאגף שמאל. ומה הוא x?` },
        ...(k > 1 ? [{ v: k * x, msg: `זה ${k}x. נשאר עוד שלב: מחלקים ב־${k}.` }] : []),
        signSlip(x),
      ]),
      hints: [
        'קודם פותחים את הסוגריים בשני האגפים: המספר שלפני הסוגריים כופל כל אחד מהאיברים שבתוכם. לזה קוראים חוק הפילוג.',
        `אחרי שפותחים את הסוגריים, המשוואה היא:\n$${lin(p, p * q)} = ${lin(rr, rr * s)}$`,
        `עכשיו פותרים כמו בשלבים הקודמים. קודם ${moveTerm(Math.min(p, rr))}.`,
      ],
      solution: [
        { t: 'נפתח את הסוגריים בשני האגפים (חוק הפילוג). כל מספר שלפני סוגריים כופל כל אחד מהאיברים שבתוכם:' },
        { m: `${distrib(p, q)} = ${distrib(rr, s)}` },
        { m: `${lin(p, p * q)} = ${lin(rr, rr * s)}` },
        ...r.steps,
        { ok: `בדיקה:\nאגף שמאל: $${p} * (${N(x)} ${sgn(q)} ${Math.abs(q)}) = ${p} * ${P(x + q)} = ${p * (x + q)}$\nאגף ימין: $${rr} * (${N(x)} ${sgn(s)} ${Math.abs(s)}) = ${rr} * ${P(x + s)} = ${rr * (x + s)}$ ✓` },
      ],
      check: { a: p, b: p * q, c: rr, d: rr * s },
    });
  }
}

/* ======================================================================
   שלב 9 · מקרים מיוחדים   (סרטון: 8(3x + 10) = 28x − 14 − 4x  →  80 = −14, אין פתרון)
   ====================================================================== */
export const SPECIAL_OPTS = ['פתרון אחד', 'אין פתרון', 'אינסוף פתרונות'];
const SPECIAL_IDX = { one: 0, none: 1, inf: 2 };

function specialEq(level, type) {
  for (;;) {
    if (level === 1) {
      const a = rnd(2, 9);
      if (type === 'none') {
        const b = rndNZ(-9, 12); let e; do e = rndNZ(-9, 12); while (e === b);
        const right = Math.random() < 0.5 ? [[a, 'x'], [e]] : [[e], [a, 'x']];
        return { eq: `${lin(a, b)} = ${expr(right)}`, A: a, B: b, C: a, D: e, simp: [] };
      }
      if (type === 'inf') {
        const c = rnd(1, 5), b = rndNZ(-9, 12);
        const right = Math.random() < 0.5 ? [[a + c, 'x'], [b]] : [[b], [a + c, 'x']];
        return { eq: `${expr([[a, 'x'], [b], [c, 'x']])} = ${expr(right)}`, A: a + c, B: b, C: a + c, D: b, simp: [{ t: 'נכנס איברים דומים באגף שמאל:' }, { m: `${lin(a + c, b)} = ${expr(right)}` }] };
      }
      const c = rnd(1, 9); if (c === a) continue;
      const x = rndNZ(-5, 6), b = rndNZ(-9, 12), e = (a - c) * x + b;
      if (e === 0 || Math.abs(e) > 40) continue;
      return { eq: `${lin(a, b)} = ${lin(c, e)}`, A: a, B: b, C: c, D: e, simp: [] };
    }
    if (level === 2) { // כמו בסרטון: k(mx + n) = (km + j)x + e − jx
      const k = rnd(2, 8), m = rnd(1, 4), n = rnd(1, 9), j = rnd(2, 6);
      const A = k * m, B = k * n;
      let C, D, right;
      if (type === 'one') {
        let i2; do i2 = rnd(2, 7); while (i2 === j);
        C = A + j - i2;
        const x = rndNZ(-5, 6); D = (A - C) * x + B;
        if (D === 0 || Math.abs(D) > 60) continue;
        right = [[A + j, 'x'], [D], [-i2, 'x']];
      } else {
        C = A;
        if (type === 'inf') D = B; else { do D = rndNZ(-15, 20); while (D === B); }
        right = [[A + j, 'x'], [D], [-j, 'x']];
      }
      const left = `${k}(${lin(m, n)})`;
      return {
        eq: `${left} = ${expr(right)}`, A, B, C, D,
        simp: [
          { t: `נקצר כל אגף. באגף שמאל נפתח את הסוגריים (חוק הפילוג), ובאגף ימין נכנס איברים דומים:` },
          { m: `${lin(A, B)} = ${lin(C, D)}` },
        ],
      };
    }
    // level 3: k(mx + n) = h(gx + f)
    const k = rnd(2, 6), m = rnd(1, 4), n = rndNZ(-6, 8), h = rnd(2, 6), g = rnd(1, 4), f = rndNZ(-6, 8);
    const A = k * m, B = k * n, C = h * g, D = h * f;
    if (k === h) continue;
    const t = A !== C ? 'one' : B === D ? 'inf' : 'none';
    if (t !== type) continue;
    if (t === 'one' && !new Q(D - B, A - C).isInt()) continue;
    return {
      eq: `${k}(${lin(m, n)}) = ${h}(${lin(g, f)})`, A, B, C, D,
      simp: [{ t: 'נפתח את הסוגריים בשני האגפים (חוק הפילוג):' }, { m: `${lin(A, B)} = ${lin(C, D)}` }],
    };
  }
}

function special(level, ctx = {}) {
  const bag = ctx.bag || {};
  if (!bag.types) bag.types = shuffle(['one', 'none', 'inf', 'one', 'none', 'inf', 'none', 'one', 'inf', 'none']);
  const type = ctx.i != null && ctx.i < bag.types.length ? bag.types[ctx.i] : pick(['one', 'none', 'inf']);
  const { eq, A, B, C, D, simp } = specialEq(level, type);
  const sol = [...simp];
  if (A === C) {
    sol.push({ t: moveTerm(A) + '. עכשיו אין $x$ באף אגף, ונשאר:' }, { m: `${B} = ${D}` });
    sol.push(B === D
      ? { t: 'השוויון הזה תמיד נכון, לא משנה איזה מספר כותבים במקום $x$. לכן כל מספר הוא פתרון: **אינסוף פתרונות**.' }
      : { t: 'השוויון הזה אף פעם לא נכון, לא משנה איזה מספר כותבים במקום $x$. לכן אין מספר שמתאים: **אין פתרון**.' });
  } else {
    const r = solveLin({ a: A, b: B, c: C, d: D });
    sol.push(...r.steps, { t: `$x$ נשאר במשוואה, ולכן יש לה פתרון אחד: $x = ${r.answer.toMath()}$.` });
  }
  return make({
    kind: 'choice', choices: SPECIAL_OPTS, correct: SPECIAL_IDX[type],
    prompt: `כמה פתרונות יש למשוואה?\n$${eq}$`,
    hints: [
      level === 1 ? 'מסתכלים על כל אגף לחוד. אם יש בו איברים דומים, מכנסים אותם. כמה פעמים $x$ יש בכל אגף?' : `קודם מקצרים כל אגף: פותחים סוגריים${level === 2 ? ', ומכנסים איברים דומים' : ''}. כמה פעמים $x$ יש בכל אגף?`,
      'מחסרים את האיבר עם $x$ משני האגפים. האם $x$ עדיין מופיע במשוואה?',
      'אם $x$ נשאר במשוואה, יש פתרון אחד.\nאם נשאר שוויון בלי $x$, והוא תמיד נכון, יש אינסוף פתרונות. למשל:\n$5 = 5$\nאם נשאר שוויון בלי $x$, והוא אף פעם לא נכון, אין פתרון. למשל:\n$80 = -14$',
    ],
    solution: sol,
    check: { a: A, b: B, c: C, d: D, kind: 'special', type },
  });
}

/* ======================================================================
   שלב 10 · בעיות גיל   (סרטון: עלי, x + 4 = 3x; וטבלה "היום / לפני שנתיים")
   ====================================================================== */
const AGE = { label: 'גיל:', labelDir: 'rtl', noKeys: true };

function ageT1() { // בעוד t שנים הגיל יהיה פי k מהגיל היום
  const A = person(), k = rnd(2, 5);
  let x, t; do { x = rnd(2, 12); t = (k - 1) * x; } while (t > 30);
  const r = solveLin({ a: 1, b: t, c: k, d: 0 });
  return make({
    ...AGE, answer: Q.of(x),
    prompt: `בעוד ${years(t)}, הגיל של ${A.n} יהיה פי ${k} מהגיל ${A.g.shel} היום.\n${A.g.ben} כמה ${A.n} היום?`,
    known: slips(x, [
      { v: x + t, msg: `זה הגיל של ${A.n} בעוד ${years(t)}. השאלה היא על הגיל היום.` },
      { v: new Q(t, k), msg: `${t} הוא לא פי ${k} מהגיל היום. פי ${k} מהגיל היום זה הגיל היום ועוד ${t}.` },
      { v: t, msg: `${t} הוא מספר השנים שיעברו, ולא הגיל.` },
    ]),
    hints: [
      `נסמן ב־$x$ את הגיל של ${A.n} היום. ${A.g.ben} כמה ${A.n} ${A.g.yihye} בעוד ${years(t)}?`,
      `בעוד ${years(t)} הגיל יהיה $x + ${t}$. לפי השאלה זה פי ${k} מהגיל היום, כלומר $${k}x$.`,
      `לכן המשוואה היא:\n$x + ${t} = ${k}x$`,
    ],
    solution: [
      { t: `נסמן ב־$x$ את הגיל של ${A.n} היום.` },
      { t: `בעוד ${years(t)} ${A.n} ${A.g.yihye} ${A.g.ben} $x + ${t}$. לפי השאלה זה פי ${k} מהגיל היום, כלומר $${k}x$:` },
      { m: `x + ${t} = ${k}x` },
      ...r.steps,
      { ok: `בדיקה: היום ${A.n} ${A.g.ben} ${x}. בעוד ${years(t)} ${A.g.yihye} ${A.g.ben} ${x + t}, וזה באמת פי ${k} מ־${x} ✓` },
    ],
    check: { a: 1, b: t, c: k, d: 0, kind: 'age' },
  });
}

function ageT2() { // A מבוגר מ־B ב־d שנים; לפני t שנים A היה פי k מ־B
  const [A, B] = twoPeople(), k = rnd(2, 5), b0 = rnd(2, 6), t = rnd(1, 6);
  const d = (k - 1) * b0, X = k * b0 + t;
  const r = solveLin({ a: 1, b: -t, c: k, d: -k * (d + t) });
  return make({
    ...AGE, answer: Q.of(X),
    prompt: `${A.n} ${A.g.mevugar} מ${B.n} ${byYears(d)}. לפני ${years(t)}, הגיל של ${A.n} היה פי ${k} מהגיל של ${B.n}.\n${A.g.ben} כמה ${A.n} היום?`,
    known: slips(X, [
      { v: X - d, msg: `זה הגיל של ${B.n} היום. השאלה היא על ${A.n}.` },
      { v: X - t, msg: `זה הגיל של ${A.n} לפני ${years(t)}. השאלה היא על הגיל היום.` },
      { v: X - d - t, msg: `זה הגיל של ${B.n} לפני ${years(t)}. השאלה היא על ${A.n}, ועל הגיל היום.` },
    ]),
    hints: [
      `נסמן ב־$x$ את הגיל של ${A.n} היום. אז הגיל של ${B.n} היום הוא $x - ${d}$.`,
      `לפני ${years(t)} ${A.n} ${A.g.haya} ${A.g.ben} $x - ${t}$, ו${B.n} ${B.g.haya} ${B.g.ben} $x - ${d + t}$.`,
      `הגיל של ${A.n} היה אז פי ${k} מהגיל של ${B.n}, ולכן המשוואה היא:\n$x - ${t} = ${k}(x - ${d + t})$`,
    ],
    solution: [
      { t: `נסמן ב־$x$ את הגיל של ${A.n} היום. ${B.n} ${B.g.tzair} מ${A.n} ${byYears(d)}, ולכן הגיל של ${B.n} היום הוא $x - ${d}$. לפני ${years(t)} ${both(A, B, 'שניהם היו צעירים', 'שתיהן היו צעירות')} יותר ${byYears(t)}:` },
      { table: { head: ['', 'היום', `לפני ${years(t)}`], rows: [[A.n, '$x$', `$x - ${t}$`], [B.n, `$x - ${d}$`, `$x - ${d + t}$`]] } },
      { t: `לפני ${years(t)}, הגיל של ${A.n} היה פי ${k} מהגיל של ${B.n}:` },
      { m: `x - ${t} = ${k}(x - ${d + t})` },
      { t: 'נפתח את הסוגריים:' },
      { m: `x - ${t} = ${lin(k, -k * (d + t))}` },
      ...r.steps,
      { ok: `בדיקה: היום ${A.n} ${A.g.ben} ${X} ו${B.n} ${B.g.ben} ${X - d}. לפני ${years(t)} הגילים היו ${X - t} ו־${X - d - t}, ו־${X - t} הוא באמת פי ${k} מ־${X - d - t} ✓` },
    ],
    check: { a: 1, b: -t, c: k, d: -k * (d + t), kind: 'age' },
  });
}

function ageT3() { // סכום הגילים
  const [A, B] = twoPeople(), x = rnd(3, 15), d = rnd(1, 8), S = 2 * x + d;
  const r = solveLin({ a: 2, b: d, c: 0, d: S });
  return make({
    ...AGE, answer: Q.of(x),
    prompt: `סכום הגילים של ${A.n} ושל ${B.n} הוא ${S}. ${A.n} ${A.g.mevugar} מ${B.n} ${byYears(d)}.\n${B.g.ben} כמה ${B.n}?`,
    known: slips(x, [
      { v: x + d, msg: `זה הגיל של ${A.n}. השאלה היא על ${B.n}.` },
      { v: 2 * x, msg: `זה פעמיים הגיל של ${B.n}. נשאר עוד שלב: מחלקים ב־2.` },
      { v: S - d === 2 * x ? S : S - d, msg: `${S} הוא סכום הגילים של ${both(A, B, 'שניהם', 'שתיהן')} ביחד.` },
      { v: new Q(S, 2), msg: `חצי מהסכום מתאים רק אם ${both(A, B, 'שניהם', 'שתיהן')} באותו גיל. אבל ${A.n} ${A.g.mevugar} ${byYears(d)}.` },
    ]),
    hints: [
      `נסמן ב־$x$ את הגיל של ${B.n}. ${A.g.ben} כמה ${A.n}?`,
      `${A.n} ${A.g.ben} $x + ${d}$. עכשיו מחברים את שני הגילים.`,
      `סכום הגילים הוא $${S}$, ולכן המשוואה היא:\n$x + (x + ${d}) = ${S}$`,
    ],
    solution: [
      { t: `נסמן ב־$x$ את הגיל של ${B.n}. ${A.n} ${A.g.mevugar} מ${B.n} ${byYears(d)}, ולכן ${A.g.hu} ${A.g.ben} $x + ${d}$. סכום הגילים:` },
      { m: `x + (x + ${d}) = ${S}` },
      { t: 'נכנס איברים דומים:' },
      { m: `2x + ${d} = ${S}` },
      ...r.steps,
      { ok: `בדיקה: ${B.n} ${B.g.ben} ${x} ו${A.n} ${A.g.ben} ${x + d}. ביחד: $${x} + ${x + d} = ${S}$ ✓` },
    ],
    check: { a: 2, b: d, c: 0, d: S, kind: 'age' },
  });
}

function ageT4() { // A פי k מ־B; בעוד t שנים פי 2
  const [A, B] = twoPeople();
  let x, k, t; do { x = rnd(2, 8); k = rnd(3, 5); t = (k - 2) * x; } while (k * x > 45);
  const r = solveLin({ a: k, b: t, c: 2, d: 2 * t });
  return make({
    ...AGE, answer: Q.of(x),
    prompt: `הגיל של ${A.n} היום הוא פי ${k} מהגיל של ${B.n}. בעוד ${years(t)}, הגיל של ${A.n} יהיה פי 2 מהגיל של ${B.n}.\n${B.g.ben} כמה ${B.n} היום?`,
    known: slips(x, [
      { v: k * x, msg: `זה הגיל של ${A.n} היום. השאלה היא על ${B.n}.` },
      { v: x + t, msg: `זה הגיל של ${B.n} בעוד ${years(t)}. השאלה היא על הגיל היום.` },
      { v: k * x + t, msg: `זה הגיל של ${A.n} בעוד ${years(t)}. השאלה היא על ${B.n}, ועל הגיל היום.` },
    ]),
    hints: [
      `נסמן ב־$x$ את הגיל של ${B.n} היום. אז הגיל של ${A.n} היום הוא $${k}x$.`,
      `בעוד ${years(t)} ${B.n} ${B.g.yihye} ${B.g.ben} $x + ${t}$, ו${A.n} ${A.g.yihye} ${A.g.ben} $${k}x + ${t}$.`,
      `הגיל של ${A.n} יהיה אז פי 2 מהגיל של ${B.n}, ולכן המשוואה היא:\n$${k}x + ${t} = 2(x + ${t})$`,
    ],
    solution: [
      { t: `נסמן ב־$x$ את הגיל של ${B.n} היום. אז הגיל של ${A.n} היום הוא $${k}x$. בעוד ${years(t)} ${both(A, B, 'שניהם יהיו מבוגרים', 'שתיהן יהיו מבוגרות')} יותר ${byYears(t)}:` },
      { table: { head: ['', 'היום', `בעוד ${years(t)}`], rows: [[B.n, '$x$', `$x + ${t}$`], [A.n, `$${k}x$`, `$${k}x + ${t}$`]] } },
      { t: `בעוד ${years(t)}, הגיל של ${A.n} יהיה פי 2 מהגיל של ${B.n}:` },
      { m: `${k}x + ${t} = 2(x + ${t})` },
      { t: 'נפתח את הסוגריים:' },
      { m: `${k}x + ${t} = 2x + ${2 * t}` },
      ...r.steps,
      { ok: `בדיקה: היום ${B.n} ${B.g.ben} ${x} ו${A.n} ${A.g.ben} ${k * x}. בעוד ${years(t)} הגילים יהיו ${x + t} ו־${k * x + t}, ו־${k * x + t} הוא באמת פי 2 מ־${x + t} ✓` },
    ],
    check: { a: k, b: t, c: 2, d: 2 * t, kind: 'age' },
  });
}

function ages(level) {
  if (level === 1) return ageT1();
  if (level === 2) return pick([ageT1, ageT3])();
  return pick([ageT2, ageT4])();
}

/* ---------- קריאת תשובה ובדיקה ---------- */
// comma: 'auto' (פסיק עם שלוש ספרות אחריו, כמו 2,500, הוא מפריד אלפים; כל פסיק אחר הוא נקודה עשרונית),
// 'dot' (כל פסיק הוא נקודה עשרונית) או 'thousands' (פסיק במבנה של אלפים הוא מפריד אלפים)
export function parseAnswer(raw, comma = 'auto') {
  let s = String(raw ?? '').trim();
  if (!s) return { ok: false, reason: 'empty' };
  s = s.replace(/[\u2212\u2013\u2014\u2010\u2011\u05BE]/g, '-').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ');
  s = s.replace(/^[a-zA-Z]\s*=\s*/, '').replace(/\s*=\s*[a-zA-Z]$/, '').trim();
  if (s.includes(',')) {
    const grouped = /^-?\s*[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s);
    s = grouped && comma !== 'dot' ? s.replace(/,/g, '') : s.replace(/,/g, '.');
  }
  s = s.replace(/^(-?\s*\d+)\.$/, '$1'); // נקודה בסוף בלי ספרות אחריה, למשל "5."

  s = s.replace(/^\+\s*/, '');
  if (/^\d+(\.\d+)?\s*-$/.test(s)) s = '-' + s.replace(/\s*-$/, ''); // מינוס שנכתב אחרי המספר, למשל 5-
  let m;
  if ((m = s.match(/^(-?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/))) { // מספר מעורב
    const w = +m[2], n = +m[3], d = +m[4];
    if (d === 0) return { ok: false, reason: 'bad' };
    return { ok: true, value: new Q((m[1] ? -1 : 1) * (w * d + n), d), form: 'mixed', lowest: n > 0 && n < d && gcd(n, d) === 1, over: n > d };
  }
  if ((m = s.match(/^\(?\s*(-?)\s*(\d+)\s*\)?\s*\/\s*\(?\s*(-?)\s*(\d+)\s*\)?$/))) { // שבר
    const n = +m[2] * (m[1] ? -1 : 1), d = +m[4] * (m[3] ? -1 : 1);
    if (d === 0) return { ok: false, reason: 'bad' };
    return { ok: true, value: new Q(n, d), form: 'frac', lowest: gcd(n, d) === 1 };
  }
  if ((m = s.match(/^(-?)\s*(\d*)(?:\.(\d+))?$/)) && (m[2] || m[3])) { // שלם או עשרוני
    const ip = m[2] || '0', fp = m[3] || '';
    const num = parseInt(ip + fp, 10) * (m[1] ? -1 : 1);
    return { ok: true, value: new Q(num, 10 ** fp.length), form: fp ? 'dec' : 'int', lowest: !fp };
  }
  return { ok: false, reason: 'bad' };
}

// ex.want (לא חובה) קובע איך צריך לכתוב תשובה שהערך שלה נכון:
//   simplest: 'strict' (שבר לא מצומצם נחשב טעות) או 'nudge' (רק מבקשים לצמצם, בלי לספור טעות)
//   form: 'mixed' (חובה מספר מעורב) או 'improper' (חובה שבר מדומה, בלי שלמים)
//   mixedNudge: מבקשים לכתוב שבר גדול מ־1 כמספר מעורב, בלי לספור טעות
function formIssue(w, p, a) {
  if (w.form === 'dec') { // ביחידת השברים העשרוניים: התשובה צריכה להיות מספר עשרוני (או שלם)
    if (p.form !== 'frac' && p.form !== 'mixed') return null;
    if (a.isInt()) return { status: 'format', msg: 'נכון! עכשיו כתבו את התשובה כמספר שלם, בלי קו שבר, ובדקו שוב.' };
    return w.strict
      ? { status: 'wrong', msg: 'הערך נכון, אבל צריך לכתוב אותו כמספר עשרוני, עם נקודה, למשל 0.75. נסו שוב.' }
      : { status: 'format', msg: 'נכון! עכשיו כתבו את התשובה כמספר עשרוני, עם נקודה (למשל 0.75), ובדקו שוב.' };
  }
  if (p.form === 'dec' && !a.isInt()) return { status: 'format', msg: 'כתבו את התשובה כשבר, למשל 3/4, ולא כמספר עשרוני.' };
  if (w.form === 'mixed' && !a.isInt() && p.form !== 'mixed') return { status: 'wrong', msg: 'הערך נכון, אבל צריך לכתוב אותו כמספר מעורב: מספר שלם, רווח ושבר, למשל \u20662 1/3\u2069. נסו שוב.' };
  if ((w.form === 'mixed' || w.mixedNudge) && p.over) return { status: w.form === 'mixed' ? 'wrong' : 'format', msg: 'הערך נכון, אבל השבר שליד המספר השלם גדול מ־1, כלומר יש בו עוד שלם. הוסיפו אותו למספר השלם, ובדקו שוב.' }; // 1 3/2 במקום 2 1/2
  if (w.form === 'improper' && p.form === 'mixed') return { status: 'wrong', msg: 'הערך נכון, אבל צריך לכתוב אותו כשבר מדומה, בלי שלמים, למשל 7/3. נסו שוב.' };
  if (w.simplest && !p.lowest) {
    return w.simplest === 'strict'
      ? { status: 'wrong', msg: 'השבר שכתבתם שווה לתשובה, אבל עוד אפשר לצמצם אותו. נסו שוב.' }
      : { status: 'format', msg: 'כמעט! התשובה נכונה, אבל אפשר לצמצם אותה. צמצמו עד הסוף ובדקו שוב.' };
  }
  if (w.mixedNudge && !a.isInt() && Math.abs(a.n) > a.d && p.form === 'frac') return { status: 'format', msg: 'נכון! עכשיו כתבו את התשובה כמספר מעורב, למשל \u20661 2/3\u2069, ובדקו שוב.' };
  return null;
}

/* ---------- תשובה שהיא ביטוי, למשל 7x + 3 ----------
   Poly הוא ביטוי אחרי פתיחת סוגריים וכינוס איברים: המקדם של כל אות, ותחת '' המספר שבלי אות.
   7x + 3 הוא new Poly({ x: 7, '': 3 }) */
export class Poly {
  constructor(t = {}) {
    this.t = {};
    for (const k of Object.keys(t).sort((a, b) => (a === '') - (b === '') || (a < b ? -1 : 1))) { const c = Q.of(t[k]); if (c.n !== 0) this.t[k] = c; }
  }
  static of(x) { return x instanceof Poly ? x : new Poly({ '': x }); }
  coef(k = '') { return this.t[k] || new Q(0); }
  keys() { return Object.keys(this.t); }
  add(o) { const t = { ...this.t }; o = Poly.of(o); for (const k of o.keys()) t[k] = this.coef(k).add(o.t[k]); return new Poly(t); }
  mul(o) {
    let out = new Poly();
    o = Poly.of(o);
    for (const a of this.keys()) for (const b of o.keys()) out = out.add(new Poly({ [[...a + b].sort().join('')]: this.t[a].mul(o.t[b]) }));
    return out;
  }
  sub(o) { return this.add(Poly.of(o).mul(-1)); }
  eq(o) { return this.sub(o).keys().length === 0; }
  isConst() { return this.keys().every(k => k === ''); }
  toText() {
    let s = '';
    for (const k of this.keys()) {
      const c = this.t[k], n = Math.abs(c.n), body = k ? `${n === 1 ? '' : n}${k}${c.d === 1 ? '' : `/${c.d}`}` : `${n}${c.d === 1 ? '' : `/${c.d}`}`;
      s += s === '' ? (c.n < 0 ? '-' : '') + body : (c.n < 0 ? ' - ' : ' + ') + body;
    }
    return s || '0';
  }
}
// כשהמקלדת בעברית, המקש של x כותב ס. מקבלים את האות שהילד התכוון אליה.
const HEB_KEY = { x: 'ס', y: 'ט', a: 'ש', b: 'נ', n: 'מ', m: 'צ', t: 'א' };
export function exprLetters(raw, vars) {
  let s = String(raw ?? '');
  for (const v of vars) s = s.split(HEB_KEY[v] || v).join(v).split(v.toUpperCase()).join(v);
  return s;
}
// קריאת ביטוי: + − כפל וחילוק, סוגריים, וכפל בלי סימן (3x, 2(x + 1)).
// parens: יש סוגריים. dup: אותו סוג של איבר מופיע יותר מפעם אחת. calc: נשאר כפל של מספרים. order: x3 במקום 3x. one: 1x
export function parseExpr(raw, vars = ['x']) {
  let s = exprLetters(raw, vars).replace(/[\u2212\u2013\u2014\u2010\u2011\u05BE]/g, '-').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[×·⋅∙•]/g, '*').replace(/[÷:]/g, '/').trim().replace(/^=\s*|\s*=$/g, '');
  if (!s) return { ok: false, reason: 'empty' };
  if (s.includes('=')) return { ok: false, reason: 'equation' };
  const other = (s.match(/[a-z]/gi) || []).find(c => !vars.includes(c));
  if (other) return { ok: false, reason: 'letter', letter: other };
  if (/\d\s+[\d.,]/.test(s)) return { ok: false, reason: 'bad' };
  s = s.replace(/\s+/g, '').replace(/,/g, '.');
  if (/^[^(]*\)/.test(s)) s = s.replace(/[()]/g, c => (c === '(' ? ')' : '(')); // במקלדת עברית הסוגריים הפוכים
  const f = { parens: false, calc: false, order: false, one: false, zero: false }, terms = [];
  let i = 0, depth = 0;
  const bad = () => { throw new Error('bad'); };
  function factor() {
    let m;
    if (s[i] === '(') {
      i++; depth++; f.parens = true;
      const p = sum();
      depth--;
      if (s[i++] !== ')') bad();
      return { p, kind: 'paren' };
    }
    if ((m = s.slice(i).match(/^(\d*)(?:\.(\d+))?/)) && m[0]) { i += m[0].length; const fp = m[2] || ''; return { p: Poly.of(new Q(parseInt((m[1] || '0') + fp, 10), 10 ** fp.length)), kind: 'num', one: m[0] === '1' }; }
    if (vars.includes(s[i])) return { p: new Poly({ [s[i++]]: 1 }), kind: 'var' };
    return bad();
  }
  function term() {
    let a = factor(), p = a.p;
    for (;;) {
      const c = s[i], op = c === '*' || c === '/';
      if (!op && !(c && (c === '(' || /[\d.]/.test(c) || vars.includes(c)))) return p;
      if (op) i++;
      let neg = false;
      if (op && s[i] === '-') { neg = true; i++; }
      const b = factor();
      if (a.kind === 'num' && b.kind === 'num' && !(c === '/' && !(p.coef().n % b.p.coef().n === 0))) f.calc = true;
      if (a.kind === 'var' && b.kind === 'num' && c !== '/') f.order = true;
      if (a.one && b.kind === 'var') f.one = true;
      if (c === '/') { if (!b.p.isConst() || b.p.coef().n === 0) bad(); p = p.mul(new Q(neg ? -1 : 1).div(b.p.coef())); } else p = p.mul(neg ? b.p.mul(-1) : b.p);
      a = b;
    }
  }
  function sum() {
    let out = new Poly(), first = true;
    while (first || s[i] === '+' || s[i] === '-') {
      let sg = 1;
      if (s[i] === '+' || s[i] === '-') sg = s[i++] === '-' ? -1 : 1;
      first = false;
      const p = term();
      if (!depth) { terms.push(p.keys().join('+')); if (!p.keys().length) f.zero = true; }
      out = out.add(p.mul(sg));
    }
    return out;
  }
  try {
    const poly = sum();
    if (i < s.length) bad();
    return { ok: true, poly, ...f, dup: new Set(terms).size !== terms.length };
  } catch (e) { return { ok: false, reason: 'bad' }; }
}
const LTR = s => `\u2066${s}\u2069`; // ביטוי בתוך משפט בעברית, בלי שהסדר יתהפך
// ex.expr: { vars: האותיות שבביטוי, short: חובה לפתוח סוגריים ולכנס עד הסוף, tip: מה לעשות כשהביטוי לא קצר, parens: מקשים של סוגריים, slash: מקש של קו שבר }
function checkExpr(ex, raw) {
  const own = { 'y =': /^\s*[yYט]\s*=/, 'x =': /^\s*[xXס]\s*=/ }[ex.label];
  if (own) raw = String(raw ?? '').replace(own, ''); // כתבו את כל המשוואה, גם את האות שליד התיבה
  const { vars, short } = ex.expr, p = parseExpr(raw, vars), v = vars[0], sample = LTR(`3${v} + 2`);
  if (!p.ok) {
    return { status: 'format', msg: {
      empty: 'כתבו ביטוי בתיבה, ואז לחצו על "בדיקה".',
      equation: 'כאן כותבים רק ביטוי, בלי סימן שוויון.',
      letter: `בביטוי הזה ${vars.length > 1 ? `האותיות הן ${vars.join(' ו־')}` : `האות היא ${v}`}, ולא ${p.letter}.`,
      bad: `לא הצלחתי לקרוא את הביטוי. כתבו אותו למשל כך: ${sample}.`,
    }[p.reason] };
  }
  const a = ex.answer, d = p.poly.sub(a);
  if (d.keys().length === 0) {
    if (p.order) return { status: 'format', msg: `נכון! רק נהוג לכתוב קודם את המספר ואחריו את האות, למשל ${LTR(`3${v}`)}. תקנו ובדקו שוב.` };
    if (short && p.parens) return { status: 'format', msg: 'הביטוי שכתבתם שווה, אבל יש בו עדיין סוגריים. פתחו אותם ובדקו שוב.' };
    if (short && (p.dup || p.calc || p.zero)) return { status: 'format', msg: p.dup ? `הביטוי שכתבתם שווה, אבל אפשר לכתוב אותו קצר יותר. ${ex.expr.tip || 'כנסו איברים דומים ובדקו שוב.'}` : 'כמעט! נשאר עוד משהו לחשב. כתבו את הביטוי הכי קצר שאפשר, ובדקו שוב.' };
    if (short && p.one) return { status: 'format', msg: `נכון! במקום ${LTR(`1${v}`)} כותבים פשוט ${v}. תקנו ובדקו שוב.` };
    return { status: 'correct' };
  }
  for (const k of ex.known || []) if (p.poly.eq(k.v)) return { status: 'wrong', msg: k.msg }; // טעות נפוצה: מסבירים מה קרה
  if (p.poly.isConst() && !a.isConst()) return { status: 'wrong', msg: `התשובה כאן היא ביטוי עם ${v}, ולא מספר, כי לא יודעים איזה מספר הוא ${v}.` };
  if (!p.parens && !p.dup && a.keys().length > 1) { // חלק מהביטוי נכון: אומרים איזה חלק לבדוק
    const abs = (x, k) => Math.abs(x.coef(k).valueOf()), all = [...new Set([...a.keys(), ...p.poly.keys()])];
    if (all.every(k => abs(a, k) === abs(p.poly, k))) return { status: 'wrong', msg: 'המספרים נכונים, אבל אחד הסימנים לא. בדקו איפה צריך פלוס ואיפה מינוס.' };
    if (d.isConst()) return { status: 'wrong', msg: `${vars.length > 1 ? 'האיברים עם האותיות נכונים' : `החלק עם ${v} נכון`}. בדקו שוב את המספר שבלי אות.` };
    if (vars.length === 1 && d.coef().n === 0) return { status: 'wrong', msg: `המספר שבלי אות נכון. בדקו שוב ${own ? `את המספר שכופלים ב־${v}` : `כמה ${v} יש ביחד`}.` };
  }
  return { status: 'wrong' };
}

/* ---------- תשובה שהיא אי־שוויון, למשל x > 3 ----------
   ex.ineq: { v: האות }.  op הוא אחד מהסימנים < > ≤ ≥, ו־v הוא המספר שבצד השני */
const TURN = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
export const turn = op => TURN[op]; // הסימן אחרי שהוא מתהפך
export class Ineq {
  constructor(op, v) {
    if (!TURN[op]) throw new Error(`bad sign ${op}`);
    this.op = op;
    this.v = Q.of(v);
  }
  get up() { return this.op === '>' || this.op === '≥'; } // הפתרונות גדולים מהמספר
  get strict() { return this.op === '<' || this.op === '>'; } // המספר עצמו הוא לא פתרון
  eq(o) { return this.op === o.op && this.v.eq(o.v); }
  has(n) { const d = Q.of(n).sub(this.v).valueOf(); return d === 0 ? !this.strict : d > 0 === this.up; } // האם n הוא פתרון
  toMath(x = 'x') { return `${x} ${this.op} ${this.v.toMath()}`; }
  toText() { return `${this.op} ${this.v.toText()}`; }
}
// קריאת אי־שוויון: "x > 3", "> 3" או "3 < x". גם <= ו־>= מהמקלדת
export function parseIneq(raw, letter = 'x') {
  const s = exprLetters(raw, [letter]).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[≦⩽]|<\s*=|=\s*</g, '≤').replace(/[≧⩾]|>\s*=|=\s*>/g, '≥').trim();
  if (!s) return { ok: false, reason: 'empty' };
  const signs = s.match(/[<>≤≥]/g) || [];
  if (!signs.length) return { ok: false, reason: 'sign' };
  const [l, r] = s.split(signs[0]).map(t => t.trim()), left = l === letter || l === '';
  if (signs.length > 1 || (!left && r !== letter)) return { ok: false, reason: 'bad' };
  if (left && !r) return { ok: false, reason: 'number' };
  const p = parseAnswer(left ? r : l);
  return p.ok ? { ok: true, value: new Ineq(left ? signs[0] : TURN[signs[0]], p.value), form: p.form } : { ok: false, reason: 'bad' };
}
function checkIneq(ex, raw) {
  const p = parseIneq(raw, ex.ineq.v), a = ex.answer;
  if (!p.ok) {
    return { status: 'format', msg: {
      empty: 'לחצו על אחד הסימנים, כתבו מספר בתיבה, ואז לחצו על "בדיקה".',
      sign: 'חסר סימן. לחצו על אחד הסימנים שליד התיבה.',
      number: 'חסר מספר. כתבו אותו בתיבה.',
      bad: `לא הצלחתי לקרוא את התשובה. לחצו על אחד הסימנים, וכתבו בתיבה מספר אחד, למשל 4, ${LTR('\u22123')} או ${LTR('5/2')}.`,
    }[p.reason] };
  }
  const u = p.value;
  if (u.eq(a)) return { status: 'correct' };
  for (const k of ex.known || []) if (u.eq(k.v)) return { status: 'wrong', msg: k.msg }; // טעות נפוצה: מסבירים מה קרה
  if (u.v.eq(a.v)) { // המספר נכון, והסימן לא
    if (u.up !== a.up) return { status: 'wrong', msg: 'המספר נכון, אבל הסימן פונה לצד הלא נכון. בחרו מספר, הציבו אותו באי־השוויון שבשאלה, ובדקו אם הוא מתאים.' };
    return { status: 'wrong', msg: `כמעט! המספר נכון, והסימן פונה לצד הנכון. עכשיו בדקו את ${LTR(a.v.toText().replace('-', '\u2212'))} עצמו: האם גם הוא מתאים לאי־השוויון?` };
  }
  if (p.form === 'dec' && !a.v.terminates() && Math.abs(u.v - a.v) < 0.011) return { status: 'format', msg: 'כמעט! את המספר הזה אי אפשר לכתוב בדיוק עם נקודה. כתבו אותו כשבר, למשל 5/3.' };
  if (u.op === a.op) return { status: 'wrong', msg: 'הסימן נכון, אבל המספר לא. בדקו שוב את החישוב.' };
  return { status: 'wrong' };
}

/* ---------- תשובה של כמה מספרים ביחד: קואורדינטות של נקודה, ערכים של שתי אותיות, או תאים של טבלה ---------- */
export class Vals {
  constructor(vals) { this.vals = vals.map(v => Q.of(v)); }
  eq(o) { return o.vals.length === this.vals.length && this.vals.every((v, i) => v.eq(o.vals[i])); }
  toText() { return `(${this.vals.map(v => v.toText()).join(', ')})`; }
}
/* ---------- תשובה שהיא יחס של שני מספרים או שלושה ----------
   2 : 3 ו־4 : 6 הם אותו יחס, ולכן eq משווה את היחס ולא את המספרים */
export class Ratio extends Vals {
  eq(o) { const [a, b] = [this.vals, o.vals]; return a.length === b.length && [...a, ...b].every(v => v.n > 0) && a.every((v, i) => v.mul(b[0]).eq(b[i].mul(a[0]))); }
  get lowest() { return this.vals.every(v => v.isInt()) && this.vals.reduce((d, v) => gcd(d, v.n), 0) === 1; } // מצומצם עד הסוף
  toText() { return this.vals.map(v => v.toText()).join(' : '); }
}
// ex.boxes: { names: של מי כל מספר, לפי הסדר, lowest: צריך לצמצם עד הסוף }
function checkRatio(ex, u) {
  const A = ex.answer.vals, r = new Ratio(u), { names, lowest } = ex.boxes, same = (p, q) => new Ratio(p).eq(new Ratio(q));
  if (r.eq(ex.answer)) {
    if (!lowest || r.lowest) return { status: 'correct' };
    return { status: 'format', msg: u.every(v => v.isInt()) ? 'היחס שכתבתם נכון, אבל אפשר לצמצם אותו עוד. צמצמו עד הסוף ובדקו שוב.' : 'היחס שכתבתם נכון. עכשיו כתבו אותו במספרים שלמים, ובדקו שוב.' };
  }
  const bad = A.map((v, i) => i).filter(i => !u[i].eq(A[i])), wrong = msg => ({ status: 'wrong', msg, bad });
  if (u.some(v => v.n <= 0)) return wrong('ביחס כותבים רק מספרים שגדולים מאפס.');
  for (const k of ex.known || []) if (r.eq(k.v)) return wrong(k.msg); // טעות נפוצה: מסבירים מה קרה
  const why = ex.explain && ex.explain(u.map(v => v.valueOf()));
  if (why) return wrong(why);
  if (A.length === 2) return same([u[1], u[0]], A) ? wrong(names ? `הסדר התהפך: המספר הראשון הוא של ${names[0]}, והשני של ${names[1]}.` : 'הסדר התהפך. כשמצמצמים יחס, הסדר של המספרים לא משתנה.') : wrong();
  if ([[0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].some(p => same(p.map(i => u[i]), A))) return wrong(`המספרים נכונים, אבל הסדר לא.${names ? ` קודם כותבים את המספר של ${names[0]}, אחר כך של ${names[1]}, ובסוף של ${names[2]}.` : ''}`);
  return wrong();
}

// raws: מה שכתוב בכל תיבה. bad: אילו תיבות לא נכונות (מסמנים אותן באדום)
function checkBoxes(ex, raws) {
  const A = ex.answer.vals, { layout, names = ['x', 'y'] } = ex.boxes, ps = raws.map(r => parseAnswer(ex.boxes.pi ? String(r ?? '').replace(/\s*π\s*/g, '') : r));
  if (ps.some(p => p.reason === 'empty')) return { status: 'format', msg: `${A.length === 1 ? 'כתבו מספר בתיבה' : `כתבו מספר ${A.length === 2 ? 'בשתי התיבות' : 'בכל התיבות'}`}, ואז לחצו על "בדיקה".` };
  if (ps.some(p => !p.ok)) return { status: 'format', msg: 'לא הצלחתי לקרוא את אחת התשובות. כתבו בכל תיבה מספר, למשל 4 או ‎-3.' };
  if (layout === 'ratio') return checkRatio(ex, ps.map(p => p.value));
  const u = ps.map(p => p.value), bad = A.map((v, i) => i).filter(i => !u[i].eq(A[i])), one = bad.length === 1;
  if (!bad.length) return { status: 'correct' };
  const wrong = msg => ({ status: 'wrong', msg, bad });
  const known = on => (ex.known || []).find(k => on.every(i => k.v.vals[i].eq(u[i]))), slip = known(u.map((_, i) => i)) || (layout === 'table' && known(bad)); // בטבלה מספיק שהתיבות השגויות מתאימות לאותה טעות
  if (slip) return wrong(slip.msg);
  const why = ex.explain && ex.explain(u.map(v => v.valueOf()));
  if (why) return why.ask ? { status: 'format', msg: why.ask } : wrong(why); // { ask }: רק בקשה לכתוב אחרת, בלי לספור טעות
  if (layout === 'table') return A.length === 1 ? wrong() : wrong(one ? 'מספר אחד לא נכון. הוא מסומן באדום.' : `${bad.length} מספרים לא נכונים. הם מסומנים באדום.`);
  const swapped = u[0].eq(A[1]) && u[1].eq(A[0]), signs = bad.every(i => u[i].eq(A[i].mul(-1)));
  if (layout === 'point') {
    if (swapped) return wrong('הסדר התהפך: קודם כותבים את קואורדינטת ה־x (ימינה או שמאלה), ואחריה את קואורדינטת ה־y (למעלה או למטה).');
    if (signs) return wrong(one ? `המספר נכון, אבל בדקו את הסימן של קואורדינטת ה־${names[bad[0]]}.` : 'המספרים נכונים, אבל בדקו שוב את הסימנים.');
    if (one) return wrong(bad[0] ? 'קואורדינטת ה־x נכונה, אבל קואורדינטת ה־y לא. בדקו שוב כמה למעלה או למטה.' : 'קואורדינטת ה־y נכונה, אבל קואורדינטת ה־x לא. בדקו שוב כמה ימינה או שמאלה.');
    return wrong();
  }
  if (swapped) return wrong(`הערכים נכונים, אבל החלפתם בין ${names[0]} ל־${names[1]}.`);
  if (one) return wrong(`הערך של ${names[1 - bad[0]]} נכון, אבל הערך של ${names[bad[0]]} לא.`);
  return wrong();
}

/* ---------- תשובה שמסמנים במערכת צירים ----------
   mode: 'point' נקודה אחת, 'points' כל הנקודות שב־pts, 'line' שתי נקודות על הישר line ({ m, b }, או { at } לישר אנכי).
   pts: הנקודות שמראים בפתרון */
export class Marks {
  constructor(mode, pts, line = null) { Object.assign(this, { mode, pts, line }); }
  has([x, y]) { const l = this.line; return l ? (l.at != null ? x === l.at : Math.abs(l.m * x + l.b - y) < 1e-9) : this.pts.some(p => p[0] === x && p[1] === y); }
  eq(o) { return this.mode === o.mode && this.pts.length === o.pts.length && o.pts.every(p => this.has(p)); }
  toText() { return this.pts.map(p => `(${p.join(', ')})`).join(' '); }
}
function checkGrid(ex, pts) {
  const A = ex.answer, need = A.mode === 'line' ? 2 : A.pts.length, single = A.mode === 'point';
  if (!pts.length) return { status: 'format', msg: `לחצו על מערכת הצירים כדי לסמן ${single ? 'את הנקודה' : 'את הנקודות'}, ואז לחצו על "בדיקה".` };
  if (pts.length < need) return { status: 'format', msg: `צריך לסמן ${need === 2 ? 'שתי' : need} נקודות, ובינתיים סימנתם ${pts.length === 1 ? 'רק אחת' : `רק ${pts.length}`}.` };
  const bad = pts.filter(p => !A.has(p));
  if (!bad.length) return { status: 'correct' };
  const wrong = msg => ({ status: 'wrong', msg, bad }), [x, y] = pts[0], [a, b] = A.pts[0];
  for (const k of ex.known || []) if (single && k.v.has([x, y])) return wrong(k.msg);
  const why = ex.explain && ex.explain(pts);
  if (why) return wrong(why);
  if (!single) {
    if (bad.length === pts.length && A.mode === 'points' && bad.every(([p, q]) => A.has([q, p]))) return wrong('הסדר התהפך: קואורדינטת ה־x אומרת כמה לזוז ימינה או שמאלה, וקואורדינטת ה־y כמה למעלה או למטה.');
    return wrong(bad.length === 1 ? 'נקודה אחת לא במקום. היא מסומנת באדום.' : `${bad.length === 2 ? 'שתי' : bad.length} נקודות לא במקום. הן מסומנות באדום.`);
  }
  if (x === b && y === a) return wrong('הסדר התהפך: קואורדינטת ה־x אומרת כמה לזוז ימינה או שמאלה, וקואורדינטת ה־y כמה למעלה או למטה.');
  if (x === a) return wrong('קואורדינטת ה־x של הנקודה שסימנתם נכונה, אבל קואורדינטת ה־y לא. בדקו שוב כמה למעלה או למטה.');
  if (y === b) return wrong('קואורדינטת ה־y של הנקודה שסימנתם נכונה, אבל קואורדינטת ה־x לא. בדקו שוב כמה ימינה או שמאלה.');
  return wrong();
}

export function checkAnswer(ex, raw) {
  if (ex.expr) return checkExpr(ex, raw);
  if (ex.ineq) return checkIneq(ex, raw);
  if (ex.boxes) return checkBoxes(ex, raw);
  if (ex.grid) return checkGrid(ex, raw);
  if (/%/.test(String(raw ?? ''))) { // סימן אחוז: בתשובה באחוזים מתעלמים ממנו, ובשאר התשובות מבקשים לכתוב בלעדיו
    if (!ex.pct) return { status: 'format', msg: 'בשאלה הזו כותבים רק מספר, בלי הסימן %.' };
    raw = String(raw).replace(/%/g, '');
  }
  if (/π/.test(String(raw ?? ''))) { // הסימן π: כשהוא כבר כתוב ליד התיבה מתעלמים ממנו, ובשאר התשובות מבקשים מספר
    if (!ex.pi) return { status: 'format', msg: 'בשאלה הזו כותבים רק מספר, בלי הסימן π.' };
    raw = String(raw).replace(/\s*π\s*/g, '');
  }
  let p = parseAnswer(raw);
  if (/,/.test(String(raw ?? ''))) { // "2,500": מפריד אלפים או נקודה עשרונית? מקבלים את הקריאה שמתאימה לתשובה
    for (const c of ['thousands', 'dot']) { const q = parseAnswer(raw, c); if (q.ok && q.value.eq(ex.answer)) { p = q; break; } }
  }
  const decUnit = ex.want && ex.want.form === 'dec';
  if (!p.ok) return { status: 'format', msg: p.reason === 'empty' ? 'כתבו תשובה בתיבה, ואז לחצו על "בדיקה".' : decUnit ? 'לא הצלחתי לקרוא את התשובה. כתבו מספר, למשל 4 או 2.75.' : (ex.want ? 'לא הצלחתי לקרוא את התשובה. כתבו מספר, למשל 4, שבר כמו 3/4, או מספר מעורב כמו \u20662 1/3\u2069.' : 'לא הצלחתי לקרוא את התשובה. כתבו מספר, למשל 4, ‎-3 או 5/3.') };
  if (p.value.eq(ex.answer)) return (ex.want && formIssue(ex.want, p, ex.answer)) || { status: 'correct' };
  for (const k of ex.known || []) if (p.value.eq(k.v)) return { status: 'wrong', msg: k.msg }; // טעות נפוצה: מסבירים מה קרה
  for (const k of ex.near || []) if (Math.abs(p.value - k.v) <= k.d) return { status: 'format', msg: k.msg }; // תשובה נכונה שכתובה אחרת (מעוגלת, או עם 3.14 במקום π): רק מבקשים לכתוב כמו שצריך
  if (p.form === 'dec' && !ex.answer.terminates() && Math.abs(p.value - ex.answer) < 0.011) {
    return { status: 'format', msg: 'כמעט! את התשובה הזו אי אפשר לכתוב בדיוק כמספר עשרוני. כתבו אותה כשבר, למשל 5/3.' };
  }
  return { status: 'wrong' };
}

/* ---------- ייצוא ---------- */
export const GEN = { addSub, mulDiv, twoStep, likeTerms, balance, bothSides, negatives, parens, special, ages };
// מבחן הסיכום: שאלה אחת מכל שלב
export const TEST_PLAN = [['addSub', 3], ['mulDiv', 3], ['twoStep', 3], ['likeTerms', 3], ['balance', 2], ['bothSides', 2], ['negatives', 2], ['parens', 2], ['special', 2], ['ages', 2]];
// רמת הקושי בכל שאלה בסבב תרגול (עד 10 שאלות). כבר בחמש הראשונות יש שאלה מאתגרת.
export const LEVELS = [1, 1, 2, 2, 3, 2, 3, 2, 3, 3];
