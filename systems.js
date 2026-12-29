// systems.js · היחידה "שתי משוואות עם שני נעלמים" (כיתה ח׳): זוג שמתאים לשתי המשוואות, פתרון בעזרת גרף, הצבה, בידוד והצבה,
// חיבור וחיסור של משוואות, כפל של משוואה, אין פתרון או אינסוף פתרונות, ובעיות מילוליות.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בסרטונים ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  כפל: *.  זוג: $(3, 2)$.
//
// משוואה היא { a, b, c }, כלומר ax + by = c.  flip: כותבים קודם את האיבר עם y.
// כשאות אחת כבר לבד: { v, m, n, rev }.  v היא האות שלבד, m הוא המספר שכופלים באות השנייה, ו־n הוא המספר שבלי אות. rev: כותבים אותו קודם, למשל y = 7 - 2x

import { rnd, rndNZ, pick, shuffle, term, expr, Q, Poly, SPECIAL_OPTS } from './exercises.js';
import { plane } from './plane.js';
import { abs, r1, kind, kid, g, neg, sg, side, put, tx, pt, num, exprQ, pairQ, tableQ, gridQ, cho, choT, choP, fixed, choose, mt, txt, svgw, xyTable, numbered } from './helpers.js';
import { val, P, spot, S4, line, gridOf, apart, near, why } from './lines.js';
import { swapCards } from './expressions.js';

/* ======================================================================
   עזרים
   ====================================================================== */
const U = { x: 'y', y: 'x' }; // האות השנייה
const IS_K = '$k$ הוא מספר כלשהו.'; // שאלה עם אות נוספת אומרת קודם מה האות (לבקשת ליה)
const NTH = ['הראשונה', 'השנייה'];
const left = E => expr(E.flip ? [[E.b, 'y'], [E.a, 'x']] : [[E.a, 'x'], [E.b, 'y']]);
const right = S => side(S.m, S.n, S.rev, U[S.v]);
const eq = E => (E.v ? `${E.v} = ${right(E)}` : `${left(E)} = ${E.c}`);
const both = (E, F) => `$${eq(E)}$\n$${eq(F)}$`;
const at = (p, v) => p[v === 'x' ? 0 : 1]; // המספר של האות v בזוג
const C = (a, b, [x, y], flip) => ({ a, b, c: a * x + b * y, flip }); // משוואה שהזוג מתאים לה
const alone = (v, m, p, rev) => { const n = at(p, v) - m * at(p, U[v]); return { v, m, n, rev: !!rev && m < 0 && n > 0 }; }; // v לבד, והזוג מתאים לה
const std = E => (!E.v ? E : E.v === 'y' ? { a: -E.m, b: 1, c: E.n } : { a: 1, b: -E.m, c: E.n });
const coef = (E, v) => (v === 'x' ? std(E).a : std(E).b); // המקדם של האות v
const fits = (E, [x, y]) => { const { a, b, c } = std(E); return near(a * x + b * y, c); };
const same = (p, q) => near(p[0], q[0]) && near(p[1], q[1]);
const det = (E, F) => std(E).a * std(F).b - std(F).a * std(E).b;
const cross = (E, F) => !near(det(E, F), 0); // יש בדיוק פתרון אחד
const crossAt = (E, F) => { const [p, q, d] = [std(E), std(F), det(E, F)]; return [(p.c * q.b - q.c * p.b) / d || 0, (p.a * q.c - q.a * p.c) / d || 0]; }; // הפתרון
// הזוג שהוא הפתרון: ברמה 1 מספרים חיוביים, ברמה 2 גם שליליים, וברמה 3 לפחות מספר שלילי אחד
function point(level) {
  for (;;) {
    const p = level === 1 ? [rnd(1, 9), rnd(1, 9)] : level === 2 ? [rnd(-4, 9), rnd(-4, 9)] : [rnd(-7, 9), rnd(-7, 9)];
    if (p[0] && p[1] && abs(p[0]) !== abs(p[1]) && (level < 3 || p[0] < 0 || p[1] < 0)) return p;
  }
}

/* ---------- הצבה של זוג ---------- */
// הזוג באגף שמאל של משוואה: "3 * 2 - 4 * (-1)"
function plug(E, [x, y]) {
  const ts = E.flip ? [[E.b, y], [E.a, x]] : [[E.a, x], [E.b, y]];
  return ts.map(([c, n], i) => { const t = abs(c) === 1 ? (i || c < 0 ? neg(n) : `${n}`) : `${abs(c)} * ${neg(n)}`; return i ? `${sg(c)} ${t}` : `${c < 0 ? '-' : ''}${t}`; }).join(' ');
}
const calcAt = (E, p) => (E.v ? `${put(E.m, E.n, at(p, U[E.v]), E.rev)}` : plug(E, p));
const value = (E, p) => (E.v ? E.m * at(p, U[E.v]) + E.n : E.a * p[0] + E.b * p[1]);
const worked = (E, p) => { const s = calcAt(E, p), v = `${value(E, p)}`; return s === v ? v : `${s} = ${v}`; }; // "2 * 3 + 1 = 7"
const show = (E, p) => (E.v ? `${at(p, E.v)} = ${calcAt(E, p)}` : `${plug(E, p)} = ${E.c}`); // המשוואה, אחרי ההצבה של זוג שמתאים לה
const okIn = (E, p, i) => ({ ok: `בדיקה במשוואה ${NTH[i]}:\n$${show(E, p)}$ ✓` });
const okBoth = (E, F, p) => ({ ok: `בדיקה בשתי המשוואות:\n$${show(E, p)}$\n$${show(F, p)}$ ✓` });
const DONE = 'הפתרון הוא הזוג:';
// מה לומר על זוג לא נכון שמתאים רק לאחת המשוואות
const tell = (E, F, p, more = '') => q => (same(q, [p[1], p[0]]) ? null : fits(E, q) ? `הזוג הזה מתאים למשוואה הראשונה, אבל לא לשנייה.${more}` : fits(F, q) ? `הזוג הזה מתאים למשוואה השנייה, אבל לא לראשונה.${more}` : null);

/* ---------- צעדים של פתרון ---------- */
// פותרים av + b = c. המשוואה עצמה כבר כתובה
const solve1 = (a, b, c, v) => [
  ...(b ? [{ t: `${b > 0 ? `מחסרים $${b}$ משני האגפים` : `מוסיפים $${-b}$ לשני האגפים`}:` }, { m: `${term(a, v)} = ${c - b}` }] : []),
  ...(a === 1 ? [] : [{ t: `מחלקים את שני האגפים ב־$${neg(a)}$:` }, { m: `${v} = ${(c - b) / a}` }]),
];
// מציבים את הביטוי של S במשוואה E, ונשארת אות אחת.  one: המשוואה אחרי ההצבה, open: אחרי פתיחת הסוגריים, sum: אחרי הכינוס
function putIn(S, E) {
  const v = S.v, u = U[v], k = coef(E, v), h = coef(E, u), { c } = std(E), first = (v === 'x') !== !!E.flip, r = right(S), K = abs(k);
  const bare = k === 1 ? first || r[0] !== '-' : k === -1 && !S.n && S.m > 0; // אפשר בלי סוגריים
  const body = K === 1 ? (bare ? r : `(${r})`) : S.n ? `${K}(${r})` : `${K} * ${S.m < 0 ? `(${r})` : r}`;
  const ts = S.rev ? [[k * S.n], [k * S.m, u]] : [[k * S.m, u], [k * S.n]], A = h + k * S.m, B = k * S.n;
  const one = first ? `${k < 0 ? '-' : ''}${body} ${sg(h)} ${term(abs(h), u)}` : `${term(h, u)} ${sg(k)} ${body}`;
  return { u, v, k, A, B, c, one, open: expr(first ? [...ts, [h, u]] : [[h, u], ...ts]), sum: side(A, B, A < 0 && B > 0, u) };
}
const reduce = q => [
  { m: `${q.one} = ${q.c}` },
  ...(q.open === q.one ? [] : [{ t: q.one.includes('(') ? `פותחים את הסוגריים${q.k < 0 ? '. שימו לב לסימנים' : ''}:` : 'כופלים:' }, { m: `${q.open} = ${q.c}` }]),
  { t: 'מכנסים איברים דומים:' }, { m: `${q.sum} = ${q.c}` },
];
// ההצבה בציור: הביטוי ששווה לאות שלבד נכנס במקום האות במשוואה E. בשורה השלישית: המשוואה שמקבלים
export function subPic(S, E) {
  const r = right(S), q = putIn(S, E), o = [], len = t => [...t].reduce((w, c) => w + (c === ' ' ? 6.5 : c === '.' ? 6 : /[()]/.test(c) ? 8.5 : 13.3), 0);
  const cutAt = (t, w, i) => [t.slice(0, i), w, t.slice(i + w.length)], row = (y, parts, cls) => {
    let x = 12; const c = [];
    parts.forEach((t, i) => {
      const box = i === 1, w = len(t.trim()) + (box ? 14 : 0);
      if (!t.trim()) return;
      if (t[0] === ' ') x += 7;
      if (box) o.push(`<rect class="${cls}" x="${r1(x)}" y="${y - 25}" width="${r1(w)}" height="34" rx="8"/>`);
      o.push(txt(x + w / 2, y, mt(t.trim()), 'ex-num')); c[i] = x + w / 2;
      x += w + (t.endsWith(' ') ? 7 : 3);
    });
    return { c: c[1], end: x };
  };
  const old = `${left(E)} = ${q.c}`, now = `${q.one} = ${q.c}`, first = (S.v === 'x') !== !!E.flip;
  const a = row(32, [`${S.v} = `, r, ''], 'ex-a'), b = row(110, cutAt(old, S.v, old.indexOf(S.v)), 'ex-ring'), d = row(166, cutAt(now, r, first ? now.indexOf(r) : now.lastIndexOf(r)), 'ex-a');
  o.push(`<path class="ex-arr" d="M${r1(a.c)},45 C${r1(a.c)},62 ${r1(b.c)},54 ${r1(b.c)},70"/><path class="nl-arrh" d="M${r1(b.c)},80 l-6,-10 h12 z"/>`);
  return svgw(Math.max(a.end, b.end, d.end) + 10, 180, o.join(''), `${S.v} שווה ל־${tx(r)}. כותבים את זה במקום ${S.v} במשוואה ${tx(old)}, ומקבלים ${tx(now)}`, 1.1);
}
const backTo = (S, p, where = '') => { const u = U[S.v], n = at(p, u), s = calcAt(S, p), v = `${at(p, S.v)}`; return [{ t: `מציבים $${n}$ במקום $${u}$${where}, ומוצאים את $${S.v}$:` }, { m: `${S.v} = ${s}` }, ...(s === v ? [] : [{ m: `${S.v} = ${v}` }])]; };
const end = (p, E, i) => [{ t: DONE }, { m: pt(...p) }, okIn(E, p, i)];
// i: איפה כתובה המשוואה S, 0 או 1
function bySubst(S, E, p, i) {
  const q = putIn(S, E);
  return [{ t: `במשוואה ${NTH[i]} $${S.v}$ כבר לבד. לכן אפשר לכתוב במשוואה ${NTH[1 - i]} את $${right(S)}$ במקום $${S.v}$:` }, ...reduce(q), ...solve1(q.A, q.B, q.c, q.u), ...backTo(S, p, ` במשוואה ${NTH[i]}`), ...end(p, E, 1 - i)];
}
// מבודדים את v במשוואה E: הצעדים, והמשוואה שמתקבלת
function isolate(E, v) {
  const u = U[v], k = coef(E, v), h = coef(E, u), S = { v, m: -h / k, n: E.c / k };
  S.rev = S.m < 0 && S.n > 0;
  return { S, steps: [{ t: `${h > 0 ? `מחסרים $${term(h, u)}$ משני האגפים` : `מוסיפים $${term(-h, u)}$ לשני האגפים`}:` }, { m: `${term(k, v)} = ${side(-h, E.c, h > 0 && E.c > 0, u)}` }, ...(k === 1 ? [] : [{ t: `מחלקים את שני האגפים ב־$${neg(k)}$:` }, { m: eq(S) }])] };
}
const easy = (E, v) => { const k = coef(E, v); return k === 1 ? `ליד $${v}$ לא כתוב מספר, ולכן קל לבודד אותו` : k === -1 ? `ליד $${v}$ כתוב רק מינוס, ולכן קל לבודד אותו` : `כל המספרים מתחלקים ב־$${abs(k)}$, ולכן קל לבודד את $${v}$`; };
// מבודדים את v במשוואה E, שכתובה במקום i, ומציבים במשוואה F
function byIsolate(E, F, p, i, v) {
  const { S, steps } = isolate(E, v), q = putIn(S, F);
  return [{ t: `במשוואה ${NTH[i]} ${easy(E, v)}.` }, ...steps, { t: `מציבים את $${right(S)}$ במקום $${v}$ במשוואה ${NTH[1 - i]}:` }, ...reduce(q), ...solve1(q.A, q.B, q.c, q.u), ...backTo(S, p), ...end(p, F, 1 - i)];
}
/* ---------- מחברים או מחסרים משוואות ---------- */
const times = (E, k) => ({ a: E.a * k, b: E.b * k, c: E.c * k });
const join = (E, G, op) => { const s = op === '+' ? 1 : -1; return { a: E.a + s * G.a, b: E.b + s * G.b, c: E.c + s * G.c }; };
const gone = (E, G, op) => { const R = join(E, G, op); return !R.a === !R.b ? null : R.a ? 'y' : 'x'; }; // האות שנעלמת, אם בדיוק אות אחת נעלמת
// שתי המשוואות זו מתחת לזו, ומתחת לקו התוצאה. אות שנעלמת מחוקה בקו
export function colPic(E, G, op) {
  const R = join(E, G, op), rows = [E, G, R], len = s => [...s].reduce((w, c) => w + (c === '.' ? 5 : 10.6), 0), T = (x, y, s, a = 'end') => `<text class="fn-n" x="${r1(x)}" y="${r1(y)}" text-anchor="${a}">${mt(s)}</text>`;
  const xs = rows.map(e => (e.a ? term(e.a, 'x') : '')), ys = rows.map(e => (e.b ? term(e.a ? abs(e.b) : e.b, 'y') : '')), cs = rows.map(e => `${e.c}`), [w1, w2, w3] = [xs, ys, cs].map(l => Math.max(...l.map(len)));
  const X1 = 40 + w1, X2 = X1 + 30 + w2, X3 = X2 + 38 + w3, Y = k => 26 + 34 * k + (k === 2 ? 10 : 0), ly = Y(1) + 13, o = [];
  const cut = (x, k, t) => o.push(`<line class="sy-cut" x1="${r1(x - len(t) - 3)}" y1="${Y(k) + 3}" x2="${r1(x + 3)}" y2="${Y(k) - 16}"/>`);
  rows.forEach((e, k) => {
    if (e.a) o.push(T(X1, Y(k), xs[k]));
    if (e.a && e.b) o.push(T(X1 + 15, Y(k), sg(e.b), 'middle'));
    o.push(T(X2, Y(k), e.b ? ys[k] : e.a ? '' : '0'), T(X2 + 19, Y(k), '=', 'middle'), T(X3, Y(k), cs[k]));
    if (k < 2 && !R.a) cut(X1, k, xs[k]);
    if (k < 2 && !R.b) cut(X2, k, ys[k]);
  });
  o.push(T(15, Y(1), op, 'middle'), `<line class="co-line" x1="4" y1="${ly}" x2="${r1(X3 + 6)}" y2="${ly}"/>`);
  return svgw(X3 + 12, Y(2) + 12, o.join(''), `שתי המשוואות זו מתחת לזו. כש${op === '+' ? 'מחברים' : 'מחסרים'} אותן מקבלים ${tx(eq(R))}`, 1.15);
}
const plainRow = E => ({ a: E.a, b: E.b, c: E.c });
// מציבים את הערך n של האות u במשוואה E. left: האגף השמאלי אחרי ההצבה והחישוב, steps: עד שמוצאים את האות השנייה
function backIn(E, u, n) {
  const v = U[u], k = coef(E, u), h = coef(E, v), w = k * n, first = (u === 'x') !== !!E.flip, K = abs(k);
  const one = first ? `${k < 0 ? '-' : ''}${K === 1 ? (k < 0 ? neg(n) : n) : `${K} * ${neg(n)}`} ${sg(h)} ${term(abs(h), v)}` : `${term(h, v)} ${sg(k)} ${K === 1 ? neg(n) : `${K} * ${neg(n)}`}`;
  const sum = expr(first ? [[w], [h, v]] : [[h, v], [w]]);
  return { left: sum, steps: [{ m: `${one} = ${E.c}` }, ...(sum === one ? [] : [{ m: `${sum} = ${E.c}` }]), ...solve1(h, w, E.c, v)] };
}
const simpler = (Es, v) => { const s = E => abs(coef(E, v)) * 2 + (coef(E, v) < 0); return s(Es[1]) < s(Es[0]) ? 1 : 0; }; // באיזו משוואה קל יותר למצוא את v
// מחברים או מחסרים את E ואת G. base: המשוואות שבשאלה (אם כפלו אותן קודם), names: איך קוראים ל־E ול־G
function byCombine(E, G, op, p, base = [E, G], names = NTH) {
  const v = gone(E, G, op), u = U[v]; let [A, B, nA, nB] = [E, G, ...names];
  if (op === '-' && coef(join(A, B, op), u) < 0) [A, B, nA, nB] = [B, A, nB, nA]; // כדי שהמקדם שנשאר יהיה חיובי
  const R = join(A, B, op), i = simpler(base, v), n = at(p, u);
  return [
    { t: `${op === '-' ? `מחסרים מהמשוואה ${nA} את המשוואה ${nB}` : names === NTH ? 'מחברים את שתי המשוואות' : `מחברים את המשוואה ${nA} עם המשוואה ${nB}`}, ו־$${v}$ נעלם:` }, { svg: colPic(plainRow(A), plainRow(B), op) }, ...solve1(coef(R, u), 0, R.c, u),
    { t: `מציבים $${n}$ במקום $${u}$ במשוואה ${NTH[i]}, ומוצאים את $${v}$:` }, ...backIn(base[i], u, n).steps, ...end(p, base[1 - i], 1 - i),
  ];
}
// כופלים את המשוואות ב־ks (1: לא כופלים), ואז מחברים או מחסרים
function byScale(E, G, ks, op, p) {
  const Es = [E, G], N2 = Es.map((e, i) => times(e, ks[i]));
  return [...Es.flatMap((e, i) => (ks[i] === 1 ? [] : [{ t: `כופלים את שני האגפים של המשוואה ${NTH[i]} ב־$${neg(ks[i])}$:` }, { m: eq(N2[i]) }])), ...byCombine(...N2, op, p, Es, NTH.map((s, i) => (ks[i] === 1 ? s : ks[1 - i] === 1 ? 'החדשה' : `החדשה ${s}`)))];
}
const solveQ = (E, F, p, o) => pairQ({ prompt: `פתרו את מערכת המשוואות:\n${both(E, F)}`, answer: p, check: { sys: [eq(E), eq(F)] }, explain: tell(E, F, p, o.more), ...o, boxes: { layout: 'eqs', ...o.boxes } });

/* ======================================================================
   שלב 1 · זוג שמתאים לשתי המשוואות
   ====================================================================== */
const FITS = ['לשתי המשוואות', 'רק למשוואה הראשונה', 'רק למשוואה השנייה', 'לאף אחת מהן'];
const ORDER = 'בכל זוג, המספר הראשון הוא $x$ והמספר השני הוא $y$.';
const EASY = [[1, 1], [1, 1], [2, 1], [1, 2], [3, 1], [1, 3], [2, 3], [3, 2], [1, -1], [2, -1]];
function eqOf(level, p) { // משוואה שהזוג p מתאים לה
  for (;;) { const [a, b] = level === 1 ? pick(EASY) : level === 2 ? [rnd(1, 5), rndNZ(-4, 4)] : [rndNZ(-4, 5), rndNZ(-5, 5)], E = C(a, b, p); if ((a > 0 || b > 0) && E.c && abs(E.c) <= 45 && (level > 1 || E.c > 0)) return E; }
}
function twoOf(level, p) { for (;;) { const E = eqOf(level, p), F = eqOf(level, p); if (cross(E, F)) return [E, F]; } }
const nextOn = (E, [x, y], t) => { const q = Q.of(E.a).div(E.b); return [x + t * q.d, y - t * q.n]; }; // עוד זוג שלם שמתאים ל־E
function fit(level, ctx = {}) {
  const t = kind(ctx, 'fit', level === 1 ? ['one', 'which', 'fill', 'both'] : level === 2 ? ['both', 'tab', 'which', 'fill', 'row'] : ['both', 'which', 'k', 'row', 'fill']);
  if (t === 'one') { // משוואה אחת
    const p = point(1), [x, y] = p, E = eqOf(1, p), back = [y, x], bad = [back, ...shuffle([[x + 1, y], [x, y + 1], [x + 1, y + 1], [x - 1, y + 1], [x + 1, y - 1]])].filter(q => q[0] > 0 && q[1] > 0 && !fits(E, q));
    return cho({
      prompt: `איזה זוג מתאים למשוואה הזו?\n$${eq(E)}$`, ...choose(pt(...p), bad.map(q => pt(...q))), check: { one: eq(E) },
      hints: [ORDER, `מציבים כל זוג באגף שמאל, ובודקים מתי מקבלים $${E.c}$.`],
      solution: [...(fits(E, back) ? [] : [{ t: `הסדר חשוב. למשל, הזוג ${P(...back)} לא מתאים, כי כשמציבים $${y}$ במקום $x$ ו־$${x}$ במקום $y$ מקבלים:` }, { m: worked(E, back) }]), { t: `כשמציבים $${x}$ במקום $x$ ו־$${y}$ במקום $y$ מקבלים בדיוק את המספר שבאגף ימין:` }, { m: worked(E, p) }, { t: 'לכן הזוג המתאים הוא:' }, { m: pt(...p) }],
    });
  }
  if (t === 'fill') { // חסר מספר אחד בזוג
    let p, E, v; do { p = point(level); E = level === 1 ? C(rnd(1, 4), 1, p) : eqOf(level, p); v = level === 1 ? 'y' : pick(['x', 'y']); } while (level > 1 && abs(E.a) + abs(E.b) < 4);
    const u = U[v], n = at(p, u), k = coef(E, u), h = coef(E, v), a = at(p, v), S = backIn(E, u, n), wrong = (E.c - h * n) / k;
    return num({
      prompt: `הזוג $${v === 'y' ? `(${n}, ?)` : `(?, ${n})`}$ מתאים למשוואה הזו. איזה מספר חסר?\n$${eq(E)}$`, answer: a, noMinus: level === 1, check: { fill: eq(E) },
      known: [Number.isInteger(wrong) && { v: wrong, msg: `הצבתם את המספר במקום ${v}. המספר ${v === 'y' ? 'הראשון' : 'השני'} בזוג הוא ${u}.` }, abs(k) > 1 && { v: k * n, msg: `זה רק ${tx(`${k} * ${neg(n)}`)}. עכשיו צריך למצוא את ${v}.` }, { v: -a, msg: 'המספר נכון, אבל בדקו את הסימן.' }],
      hints: [`המספר ${v === 'y' ? 'הראשון' : 'השני'} בזוג הוא $${u}$. מציבים $${n}$ במקום $${u}$.`, `פותרים את המשוואה:\n$${S.left} = ${E.c}$`],
      solution: [{ t: `המספר ${v === 'y' ? 'הראשון' : 'השני'} בזוג הוא $${u}$. מציבים $${n}$ במקום $${u}$:` }, ...S.steps],
    });
  }
  if (t === 'which') { // לאילו משוואות הזוג מתאים
    const k = pick([0, 0, 0, 1, 1, 2, 2, 3]), p = point(level), [x, y] = p, off = E => { let d; do d = rndNZ(-4, 4); while (E.c + d === 0 || (level === 1 && E.c + d < 1)); return { ...E, c: E.c + d }; };
    let [E, F] = twoOf(level, p); if (k > 1) E = off(E); if (k === 1 || k === 3) F = off(F);
    const say = (G, i) => [{ t: `מציבים את הזוג במשוואה ${NTH[i]}:` }, { m: worked(G, p) }, { t: fits(G, p) ? 'זה בדיוק המספר שבאגף ימין, ולכן הזוג מתאים.' : `באגף ימין כתוב $${G.c}$, ולכן הזוג לא מתאים.` }];
    return choT({
      prompt: `לאילו משוואות מתאים הזוג ${P(x, y)}?\n${both(E, F)}`, ...fixed(FITS, k), check: { which: [eq(E), eq(F)] },
      hints: [`בכל אחת מהמשוואות, מציבים $${x}$ במקום $x$ ו־$${y}$ במקום $y$.`, `מתחילים במשוואה הראשונה. מחשבים, ובודקים אם יוצא $${E.c}$:\n$${plug(E, p)}$`],
      solution: [...say(E, 0), ...say(F, 1), { t: `התשובה: ${FITS[k]}.` }],
    });
  }
  if (t === 'both') { // איזה זוג מתאים לשתיהן
    let p, E, F, onE, onF; do { p = point(level); [E, F] = twoOf(level, p); onE = pick([nextOn(E, p, 1), nextOn(E, p, -1)]); onF = pick([nextOn(F, p, 1), nextOn(F, p, -1)]); } while (same(onE, onF) || (level === 1 && [...onE, ...onF].some(n => n < 1)) || [...onE, ...onF].some(n => abs(n) > 15));
    return cho({
      prompt: `איזה זוג מתאים לשתי המשוואות?\n${both(E, F)}`, ...choose(pt(...p), [onE, onF, [p[1], p[0]], [p[0] + 1, p[1] + 1]].map(q => pt(...q))), check: { both: [eq(E), eq(F)] },
      hints: ['הזוג צריך להתאים גם למשוואה הראשונה וגם למשוואה השנייה.', 'מתחילים במשוואה הראשונה: מציבים בה כל זוג, ומוחקים את הזוגות שלא מתאימים. אחר כך בודקים במשוואה השנייה את מה שנשאר.'],
      solution: [{ t: `הזוג ${P(...p)} מתאים למשוואה הראשונה:` }, { m: show(E, p) }, { t: 'הוא מתאים גם למשוואה השנייה:' }, { m: show(F, p) }, { t: `הזוג ${P(...onE)}, למשל, מתאים רק למשוואה הראשונה. במשוואה השנייה מקבלים:` }, { m: worked(F, onE) }, { t: 'לכן הזוג שמתאים לשתי המשוואות הוא:' }, { m: pt(...p) }],
    });
  }
  if (t === 'tab') { // כמה זוגות שמתאימים לאותה משוואה
    const a = pick([1, 1, 2, 3, -1, -2]), xs = pick([[1, 2, 3], [1, 2, 4], [2, 3, 5], [0, 1, 3], [0, 2, 4], [1, 3, 5]]), c = a > 0 ? a * xs[2] + rnd(1, 6) : rnd(1, 8), E = { a, b: 1, c, flip: a < 0 }, ys = xs.map(x => c - a * x);
    return tableQ({
      prompt: `השלימו את הטבלה, כך שכל זוג יתאים למשוואה הזו:\n$${eq(E)}$`, rows: xs.map(x => [`$${x}$`, null]), answer: ys, boxes: { noMinus: true }, check: { tab: eq(E) },
      hints: [`בשורה הראשונה מציבים $${xs[0]}$ במקום $x$, ומוצאים איזה $y$ מתאים.`, `בשורה השנייה, למשל, פותרים את המשוואה:\n$${backIn(E, 'x', xs[1]).left} = ${c}$`],
      solution: [...xs.flatMap((x, i) => [{ t: `כש־$x$ הוא $${x}$, $y$ הוא $${ys[i]}$:` }, { m: show(E, [x, ys[i]]) }]), { t: 'יש הרבה זוגות שמתאימים למשוואה אחת. אלה רק שלושה מהם:' }, { svg: xyTable(xs.map((x, i) => [x, ys[i]])) }],
    });
  }
  if (t === 'row') { // זוגות של המשוואה הראשונה: איזה מהם מתאים גם לשנייה
    let p, E, F, l; const i = rnd(0, 3);
    do { p = point(level); E = C(level === 2 ? pick([1, 2, 3]) : rndNZ(-3, 3), 1, p); F = eqOf(level, p); l = [0, 1, 2, 3].map(j => [p[0] + j - i, E.c - E.a * (p[0] + j - i)]); } while (!cross(E, F) || !E.c || (level === 2 && l.flat().some(n => n < 0)) || l.flat().some(n => abs(n) > 20));
    if (E.a < 0) E.flip = true;
    return cho({
      prompt: `בטבלה יש זוגות שמתאימים למשוואה הראשונה. איזה מהם מתאים גם למשוואה השנייה?\n${both(E, F)}`, visual: xyTable(l), ...fixed(l.map(q => pt(...q)), i), check: { row: [eq(E), eq(F)] },
      hints: ['כל הזוגות שבטבלה כבר מתאימים למשוואה הראשונה. צריך לבדוק רק את המשוואה השנייה.', `מציבים כל זוג במשוואה השנייה, ובודקים מתי מקבלים $${F.c}$.`],
      solution: [{ t: 'מציבים כל זוג במשוואה השנייה:' }, ...l.map(q => ({ m: worked(F, q) })), { t: `רק פעם אחת מקבלים $${F.c}$. הזוג הוא:` }, { m: pt(...p) }],
    });
  }
  // חסר מקדם
  let p, E, v; do { p = point(3); E = C(rndNZ(-6, 6), rndNZ(-5, 5), p); v = pick(['x', 'y']); } while (abs(coef(E, v)) < 2 || abs(at(p, v)) < 2 || !E.c || abs(E.c) > 40 || E.a < 0);
  const u = U[v], k = coef(E, v), h = coef(E, u), n = at(p, v), w = h * at(p, u), rest = term(abs(h), u), swap = (E.c - h * at(p, v)) / at(p, u);
  return num({
    prompt: `${IS_K} הזוג ${P(...p)} מתאים למשוואה הזו:\n$${v === 'x' ? `kx ${sg(h)} ${rest}` : `${term(h, u)} + ky`} = ${E.c}$\nמה הערך של $k$?`, answer: k, label: 'k =', labelDir: 'ltr', noMinus: false, check: { k: v },
    known: [Number.isInteger(swap) && { v: swap, msg: 'החלפתם בין המספרים. המספר הראשון בזוג הוא x, והשני הוא y.' }, { v: -k, msg: 'המספר נכון, אבל בדקו את הסימן.' }, { v: k * n, msg: `זה הערך של ${tx(`k * ${neg(n)}`)}. עכשיו מוצאים את k לבד.` }],
    hints: [`מציבים את הזוג במשוואה: $${p[0]}$ במקום $x$ ו־$${p[1]}$ במקום $y$. נשארת רק האות $k$.`, `פותרים את המשוואה:\n$${v === 'x' ? expr([[n, 'k'], [w]]) : expr([[w], [n, 'k']])} = ${E.c}$`],
    solution: [{ t: `מציבים $${p[0]}$ במקום $x$ ו־$${p[1]}$ במקום $y$:` }, { m: `${v === 'x' ? expr([[n, 'k'], [w]]) : expr([[w], [n, 'k']])} = ${E.c}` }, ...solve1(n, w, E.c, 'k')],
  });
}
/* ======================================================================
   שלב 2 · פתרון בעזרת גרף
   ====================================================================== */
const V8 = { x: [0, 8], y: [0, 8] }, V5 = { x: [-5, 5], y: [-5, 5] }; // הרביע הראשון, וכל הרביעים
const HE = ['א', 'ב', 'ג'], F = (n, d = 1) => new Q(n, d);
const SLOPES = [1, 2, 3, -1, -2, -3, 0, F(1, 2), F(-1, 2)];
const lineEq = R => ({ v: 'y', m: R.a, n: R.b, rev: R.rev }); // המשוואה של ישר מהצורה של lines.js
const lineOf = E => { const { a, b, c } = std(E); return { a: F(-a, b), b: c / b }; }; // הישר של משוואה
const tidy = R => { const { n, d } = Q.of(R.a), s = n > 0 ? 1 : -1; return n ? { a: s * n, b: -s * d, c: -s * d * R.b } : lineEq(R); }; // אותו ישר, כתוב כמו x + y = 5
const sees = (V, [x, y]) => x >= V.x[0] && x <= V.x[1] && y >= V.y[0] && y <= V.y[1]; // הנקודה בתוך הציור
// שתי נקודות על הישר: החיתוך עם ציר ה־y, ועוד אחת שאפשר לראות בציור
const ends = (R, V = V5) => { const { n, d } = Q.of(R.a), q = [d, R.b + n]; return [[0, R.b], sees(V, q) ? q : [-d, R.b - n]]; };
const path = (R, V) => `עובר דרך הנקודות ${ends(R, V).map(q => P(...q)).join(' ו־')}`;
const wide = (a, b) => { const d = abs(Math.atan(a) - Math.atan(b)); return Math.min(d, Math.PI - d) > 0.42; }; // הזווית בין הישרים מספיק גדולה
const through = (a, [x, y]) => { const b = Q.of(a).mul(-x).add(y); return b.isInt() ? { a, b: b.n, rev: a < 0 && b.n > 0 && !!rnd(0, 1) } : null; };
const clear = (R, V) => R && (+R.a || R.b) && abs(R.b) <= 9 && gridOf(R, V).length >= 3; // בלי הישר y = 0, כי הוא נמצא בדיוק על ציר ה־x
// שני ישרים שנפגשים בנקודה שלמה p, ושקל להבדיל ביניהם. cut: שניהם חותכים את ציר ה־y בתוך הציור
function meet(V, as, cut) {
  for (;;) {
    const p = [rnd(V.x[0] + 1, V.x[1] - 1), rnd(V.y[0] + 1, V.y[1] - 1)], [a, b] = shuffle(as), Rs = [through(a, p), through(b, p)];
    if (wide(a, b) && Rs.every(R => clear(R, V) && (!cut || sees(V, [0, R.b]))) && apart(Rs, V)) return { p, Rs };
  }
}
// שלושה ישרים שכל שניים מהם נפגשים בנקודה שלמה: at[0] של א ו־ב, at[1] של א ו־ג, at[2] של ב ו־ג
function triangle() {
  for (;;) {
    const at = [0, 1, 2].map(() => [rnd(-4, 4), rnd(-4, 4)]), as = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => (at[i][0] === at[j][0] ? null : F(at[j][1] - at[i][1], at[j][0] - at[i][0])));
    if (as.some(a => !a || !SLOPES.some(s => a.eq(s))) || !wide(as[0], as[1]) || !wide(as[0], as[2]) || !wide(as[1], as[2]) || [[0, 1], [0, 2], [1, 2]].some(([i, j]) => Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]) < 2.5)) continue;
    const Rs = [through(as[0], at[0]), through(as[1], at[0]), through(as[2], at[1])];
    if (Rs.every(R => clear(R, V5)) && apart(Rs, V5)) return { at, Rs };
  }
}
const named = Es => Es.map((E, i) => `ישר ${HE[i]}: $${eq(E)}$`).join('\n');
const pic = (V, Rs, more = {}) => plane({ ...V, lines: Rs.map((R, i) => line(R, i === 1 ? 'alt' : i === 2 ? 'dash' : '', HE[i])), aria: `מערכת צירים, ובה ${Rs.length === 2 ? 'שני ישרים: א ו־ב' : 'שלושה ישרים: א, ב ו־ג'}`, ...more });
const MEET = 'כל נקודה על ישר מתאימה למשוואה שלו. הנקודה שבה שני הישרים נפגשים נמצאת על שניהם, ולכן היא מתאימה לשתי המשוואות:';
// משוואה כמו 2x + y = 4, שחותכת את שני הצירים בנקודות שלמות בתוך הציור
function cutEq() { for (;;) { const a = pick([1, 1, 2, 3]), b = rndNZ(-3, 3), c = rndNZ(-6, 6) * (abs(a * b) === 6 ? 1 : abs(a * b) === 4 ? 2 : 1), E = { a, b, c }; if (c % a === 0 && c % b === 0 && abs(c / a) <= 5 && abs(c / b) <= 5 && !(abs(a) === abs(b) && abs(a) > 1) && F(a, b).d * F(a, b).n !== 0 && Math.abs(a * b) !== 9) return E; } }
const cuts = E => [[0, E.c / E.b], [E.c / E.a, 0]];
const findCuts = (E, where = '') => [{ t: `מוצאים שתי נקודות של הישר${where}. כשמציבים $0$ במקום $x$, מקבלים:` }, { m: `${term(E.b, 'y')} = ${E.c}` }, ...(E.b === 1 ? [] : [{ m: `y = ${E.c / E.b}` }]), { t: 'כשמציבים $0$ במקום $y$, מקבלים:' }, { m: `${term(E.a, 'x')} = ${E.c}` }, ...(E.a === 1 ? [] : [{ m: `x = ${E.c / E.a}` }])];
function graph(level, ctx = {}) {
  const t = kind(ctx, 'graph', level === 1 ? ['read', 'spot', 'mark', 'read'] : level === 2 ? ['read', 'draw', 'pick', 'spot', 'mark'] : ['three', 'solve', 'draw', 'pick', 'solve']);
  const V = level === 1 ? V8 : V5, as = level === 1 ? [1, 2, 3, -1, -2, F(1, 2), F(-1, 2)] : SLOPES;
  if (t === 'read' || t === 'mark' || t === 'spot') {
    const { p, Rs } = meet(V, t === 'spot' ? as.filter(a => !(a instanceof Q)) : as), Es = Rs.map(lineEq);
    if (t === 'read') return pairQ({
      prompt: `לפי הציור, מה הפתרון של מערכת המשוואות?\n${named(Es)}`, visual: pic(V, Rs), answer: p, boxes: { layout: 'eqs', noMinus: level === 1 }, check: { sys: Es.map(eq) }, explain: tell(...Es, p),
      hints: ['הפתרון הוא זוג שמתאים לשתי המשוואות. איזו נקודה נמצאת על שני הישרים?', 'קוראים את הקואורדינטות של הנקודה שבה הישרים נפגשים. $x$ הוא כמה ימינה או שמאלה, ו־$y$ הוא כמה למעלה או למטה.'],
      solution: [{ t: MEET }, { svg: pic(V, Rs, { points: [spot(...p, pt(...p))], guides: [p] }) }, { t: DONE }, { m: pt(...p) }, okBoth(...Es, p)],
    });
    if (t === 'mark') return gridQ({
      prompt: `סמנו את הנקודה שמתאימה לשתי המשוואות:\n${named(Es)}`, view: { ...V, lines: Rs.map((R, i) => line(R, i ? 'alt' : '', HE[i])), aria: 'מערכת צירים, ובה שני ישרים: א ו־ב' }, pts: [p], check: { sys: Es.map(eq) },
      explain: ([q]) => (same(q, [p[1], p[0]]) ? null : fits(Es[0], q) ? 'הנקודה הזו נמצאת על ישר א, אבל לא על ישר ב.' : fits(Es[1], q) ? 'הנקודה הזו נמצאת על ישר ב, אבל לא על ישר א.' : null),
      hints: ['כל נקודה על ישר א מתאימה למשוואה שלו, וכל נקודה על ישר ב מתאימה למשוואה שלו.', 'מחפשים נקודה אחת שנמצאת על שני הישרים.'],
      solution: [{ t: MEET }, { svg: pic(V, Rs, { points: [spot(...p, pt(...p))] }) }, okBoth(...Es, p)],
    });
    // הנקודה A: על שני הישרים, על אחד מהם או על אף אחד
    const k = pick([0, 0, 1, 1, 2, 2, 3]), free = R => gridOf(R, V).filter(q => abs(q[0] - p[0]) + abs(q[1] - p[1]) > 1), off = [];
    for (let x = V.x[0] + 1; x < V.x[1]; x++) for (let y = V.y[0] + 1; y < V.y[1]; y++) if (Rs.every(R => abs(val(R, x) - y) > abs(R.a))) off.push([x, y]); // לא קרוב מדי לאף ישר
    const A = k === 0 ? p : k === 3 ? pick(off) : pick(free(Rs[k - 1])), CH = ['לשתי המשוואות', 'רק למשוואה של ישר א', 'רק למשוואה של ישר ב', 'לאף אחת מהן'];
    return choT({
      prompt: `לאילו משוואות מתאימה הנקודה $A$?\n${named(Es)}`, visual: pic(V, Rs, { points: [spot(...A, 'A')], aria: 'מערכת צירים, ובה שני ישרים, א ו־ב, והנקודה A' }), ...fixed(CH, k), check: { spot: Es.map(eq) },
      hints: ['כל נקודה על ישר מתאימה למשוואה שלו. נקודה שלא נמצאת על הישר לא מתאימה למשוואה.', 'על אילו ישרים נמצאת הנקודה $A$?'],
      solution: [{ t: `${['הנקודה $A$ נמצאת בדיוק במקום שבו שני הישרים נפגשים, ולכן היא מתאימה לשתי המשוואות', 'הנקודה $A$ נמצאת על ישר א, אבל לא על ישר ב', 'הנקודה $A$ נמצאת על ישר ב, אבל לא על ישר א', 'הנקודה $A$ לא נמצאת על אף אחד מהישרים'][k]}. אפשר גם להציב ולבדוק. הקואורדינטות של $A$ הן ${P(...A)}, ולכן מציבים $${A[0]}$ במקום $x$.` }, ...Es.flatMap((E, i) => [{ t: `במשוואה של ישר ${HE[i]} מקבלים:` }, { m: `y = ${calcAt(E, A)}` }, ...(calcAt(E, A) === `${value(E, A)}` ? [] : [{ m: `y = ${value(E, A)}` }])]), { t: `ה־$y$ של הנקודה $A$ הוא $${A[1]}$, ולכן התשובה היא: ${CH[k]}.` }],
    });
  }
  if (t === 'three') { // שלושה ישרים: מוצאים את הזוג הנכון
    const { at: at3, Rs } = triangle(), k = rnd(0, 2), PAIRS = [[0, 1], [0, 2], [1, 2]], [i, j] = PAIRS[k], p = at3[k], Es = Rs.map(lineEq);
    return pairQ({
      prompt: `לפי הציור, איזה זוג מתאים גם למשוואה של ישר ${HE[i]} וגם למשוואה של ישר ${HE[j]}?\n${named(Es)}`, visual: pic({ ...V5, cw: 36 }, Rs), answer: p, boxes: { layout: 'eqs' }, check: { three: [i, j] },
      known: PAIRS.map(([a, b], q) => q !== k && { v: at3[q], msg: `זו הנקודה שבה נפגשים ישר ${HE[a]} וישר ${HE[b]}.` }),
      hints: [`מסתכלים רק על ישר ${HE[i]} ועל ישר ${HE[j]}. איזו נקודה נמצאת על שניהם?`, 'קוראים את הקואורדינטות של הנקודה שבה שני הישרים האלה נפגשים.'],
      solution: [{ t: `הנקודה שבה ישר ${HE[i]} וישר ${HE[j]} נפגשים מתאימה לשתי המשוואות שלהם:` }, { svg: pic({ ...V5, cw: 36 }, Rs, { points: [spot(...p, pt(...p))] }) }, { t: 'לכן הזוג הוא:' }, { m: pt(...p) }, okBoth(Es[i], Es[j], p)],
    });
  }
  if (t === 'draw') { // ישר אחד כבר מצויר
    let E1, E2, Rs, p; do { if (level === 2) { const q = meet(V5, SLOPES, true); Rs = q.Rs; [E1, E2] = Rs.map(lineEq); } else { E1 = cutEq(); E2 = cutEq(); Rs = cross(E1, E2) ? [E1, E2].map(lineOf) : null; } p = Rs && crossAt(E1, E2); } while (!Rs || !p.every(n => Number.isInteger(n) && abs(n) <= 5) || !wide(Rs[0].a, Rs[1].a) || !apart(Rs, V5));
    const [R, S] = Rs, ps = gridOf(S, V5), s = Q.of(S.a), two = level === 2 ? ends(S) : cuts(E2);
    return gridQ({
      prompt: `הישר של המשוואה הראשונה כבר מצויר. ציירו את הישר של המשוואה השנייה: סמנו שתי נקודות שלו.\n${both(E1, E2)}`, view: { ...V5, lines: [line(R)], aria: 'מערכת צירים, ובה הישר של המשוואה הראשונה' }, mode: 'line', pts: (level === 2 ? ps : two).slice(0, 2), line: line(S), check: { draw: eq(E2) }, explain: why(S),
      hints: level === 2 ? [`${s.n === 0 ? 'במשוואה השנייה אין $x$, ולכן $y$ הוא תמיד אותו מספר.' : `בוחרים מספר במקום $x$, ומחשבים את $y$. למשל, כש־$x$ הוא $0$, $y$ הוא $${S.b}$.`}`, s.n === 0 ? `הישר עובר דרך כל הנקודות שבהן $y$ הוא $${S.b}$.` : `הישר עובר דרך ${P(...two[0])}. בוחרים עוד מספר במקום $x$, למשל $${two[1][0]}$, ומוצאים עוד נקודה.`] : ['מוצאים שתי נקודות של הישר: פעם אחת מציבים $0$ במקום $x$, ופעם אחת $0$ במקום $y$.', `כשמציבים $0$ במקום $x$ במשוואה השנייה, מקבלים:\n$${term(E2.b, 'y')} = ${E2.c}$`],
      solution: [...(level === 2 ? [{ t: s.n === 0 ? `$y$ הוא תמיד $${S.b}$, ולכן הישר אופקי:` : `מציבים שני מספרים במקום $x$ במשוואה השנייה, ומקבלים את הנקודות ${P(...two[0])} ו־${P(...two[1])}:` }] : [...findCuts(E2), { t: `הישר עובר דרך הנקודות ${P(...two[0])} ו־${P(...two[1])}:` }]), { svg: plane({ ...V5, lines: [line(R), line(S, 'alt')], points: [...(s.n === 0 ? ps.filter(q => abs(q[0] - p[0]) === 3) : two).filter(q => !same(q, p)).map(q => spot(...q, undefined, 'alt')), spot(...p, pt(...p))], aria: 'שני הישרים, והנקודה שבה הם נפגשים' }) }, { t: `שני הישרים נפגשים בנקודה ${P(...p)}. לכן זה הפתרון של מערכת המשוואות.` }],
    });
  }
  if (t === 'pick') { // איזה ציור מתאים
    for (;;) {
      const { p, Rs } = meet(S4, level === 2 ? [1, 2, -1, -2, 3, -3] : SLOPES, true), [R, S] = Rs, turn = L => ({ ...L, a: Q.of(L.a).mul(-1) }), up = (L, d) => ({ ...L, b: L.b + d });
      const W = shuffle([[turn(R), S], [R, turn(S)], [up(R, pick([-2, 2])), S], [R, up(S, pick([-2, 2]))], [{ ...R, b: -R.b }, S], [R, { ...S, b: -S.b }]]).filter(w => w.every(L => clear(L, S4) && sees(S4, [0, L.b])) && wide(w[0].a, w[1].a) && apart(w, S4)), key = w => w.map(L => `${+L.a},${L.b}`).sort().join(';');
      const list = [Rs]; for (const w of W) if (list.length < 4 && !list.some(l => key(l) === key(w))) list.push(w);
      if (list.length < 4) continue;
      const by = L => ends(L, S4).map(q => tx(pt(...q))).join(' ו־'), small = w => plane({ ...S4, lines: [line(w[0]), line(w[1], 'alt')], aria: `שני ישרים. אחד עובר דרך ${by(w[0])}, והשני דרך ${by(w[1])}` }), pics = list.map(small), Es = level === 2 ? Rs.map(lineEq) : [lineEq(R), tidy(S)];
      return choP({
        prompt: `איזה ציור מתאים לשתי המשוואות?\n${both(...Es)}`, ...choose(pics[0], pics.slice(1)), check: { pick: Es.map(eq) },
        hints: ['כל משוואה היא ישר אחד. מתחילים במשוואה הראשונה, ובודקים באילו ציורים הישר שלה מופיע.', `${R.b === S.b ? `כש־$x$ הוא $0$, $y$ הוא $${R.b}$ בשתי המשוואות.` : `כש־$x$ הוא $0$, $y$ במשוואה הראשונה הוא $${R.b}$. במשוואה השנייה הוא $${S.b}$.`} באיזה ציור הישרים חותכים כך את ציר ה־$y$, וגם עולים או יורדים כמו שצריך?`],
        solution: [{ t: `הישר של המשוואה הראשונה ${path(R, S4)}. הישר של המשוואה השנייה ${path(S, S4)}:` }, { svg: plane({ ...V5, lines: [line(R), line(S, 'alt')], points: [...[R, S].flatMap((L, i) => ends(L, S4).filter(q => !same(q, p)).map(q => spot(...q, undefined, i ? 'alt' : ''))), spot(...p, pt(...p), 'me')], aria: 'שני הישרים, והנקודה שבה הם נפגשים' }) }, { t: `הם נפגשים בנקודה ${P(...p)}. בדיקה בשתי המשוואות:` }, { m: show(Es[0], p) }, { m: show(Es[1], p) }],
      });
    }
  }
  // מוצאים לבד, במערכת צירים ריקה
  let E1, E2, p; do { E1 = rnd(0, 1) ? cutEq() : lineEq(through(pick([1, 2, -1, -2]), [0, rnd(-4, 4)])); E2 = cutEq(); p = cross(E1, E2) ? crossAt(E1, E2) : null; } while (!p || !p.every(n => Number.isInteger(n) && abs(n) <= 5) || !p[0] || !p[1] || !wide(lineOf(E1).a, lineOf(E2).a) || !apart([lineOf(E1), lineOf(E2)], V5) || (E1.v && !E1.n));
  const [R, S] = [lineOf(E1), lineOf(E2)], two = E => (E.v ? ends(lineOf(E)) : cuts(E)), name = E => two(E).map(q => P(...q)).join(' ו־');
  return gridQ({
    prompt: `סמנו את הנקודה שבה שני הישרים האלה נפגשים. כדאי לצייר אותם קודם במחברת.\n${both(E1, E2)}`, view: { ...V5, aria: 'מערכת צירים ריקה' }, pts: [p], check: { solve: [eq(E1), eq(E2)] },
    explain: ([q]) => (same(q, [p[1], p[0]]) ? null : fits(E1, q) ? 'הנקודה הזו נמצאת על הישר הראשון, אבל לא על השני.' : fits(E2, q) ? 'הנקודה הזו נמצאת על הישר השני, אבל לא על הראשון.' : null),
    hints: [`מוצאים שתי נקודות של כל ישר, ומציירים אותו. ${E1.v ? `במשוואה הראשונה מציבים מספרים קטנים במקום $x$, למשל $0$ ו־$${two(E1)[1][0]}$. במשוואה השנייה` : 'בכל משוואה'} נוח להציב $0$ במקום $x$, ואז $0$ במקום $y$.`, `הישר הראשון עובר דרך ${name(E1)}. הישר השני עובר דרך ${name(E2)}. איפה הם נפגשים?`],
    solution: [{ t: `הישר הראשון עובר דרך ${name(E1)}, והישר השני עובר דרך ${name(E2)}:` }, { svg: plane({ ...V5, lines: [line(R), line(S, 'alt')], points: [...two(E1).filter(q => !same(q, p)).map(q => spot(...q)), ...two(E2).filter(q => !same(q, p)).map(q => spot(...q, undefined, 'alt')), spot(...p, pt(...p), 'me')], aria: 'שני הישרים, והנקודה שבה הם נפגשים' }) }, { t: `הישרים נפגשים בנקודה ${P(...p)}.` }, okBoth(E1, E2, p)],
  });
}

/* ======================================================================
   שלב 3 · מציבים
   ====================================================================== */
// משוואה שבה אות אחת כבר לבד, ומשוואה רגילה
function soloPair(level) {
  for (;;) {
    const p = point(level), v = level === 1 ? 'y' : pick(['y', 'y', 'x']), S = alone(v, level === 1 ? rnd(1, 3) : pick([-3, -2, -1, 1, 2, 3, 4]), p, true);
    const h = level === 3 ? rndNZ(-5, 5) : rnd(1, level === 1 ? 4 : 5), k = level === 1 ? 1 : level === 2 ? rnd(2, 4) : pick([-4, -3, -2, -1, 2, 3]), E = v === 'y' ? C(h, k, p) : C(k, h, p), q = putIn(S, E);
    if (abs(S.n) > 12 || (level === 1 && (S.n < 0 || (S.m === 1 && !S.n))) || (level > 1 && !S.n && S.m === 1) || !q.A || abs(q.A) > 15 || !E.c || abs(E.c) > 60 || (E.a < 0 && E.b < 0)) continue;
    if (E.a < 0) E.flip = true;
    return { p, S, E, q };
  }
}
const nameKid = () => { const c = kid(); return { ...c, did: g(c, 'פתר', 'פתרה') }; };
function subst(level, ctx = {}) {
  const t = kind(ctx, 'subst', level === 1 ? ['after', 'full', 'back', 'full'] : level === 2 ? ['full', 'two', 'after', 'full'] : ['full', 'two', 'fix', 'full']);
  if (t === 'two') { // בשתי המשוואות אותה אות לבד
    let p, S, T, v; do { p = point(level); v = pick(['y', 'y', 'x']); const [m1, m2] = shuffle(level === 2 ? [1, 2, 3, 4, 5] : [-4, -3, -2, -1, 1, 2, 3, 4, 5]); S = alone(v, m1, p, true); T = alone(v, m2, p, true); } while (abs(S.n) > 20 || abs(T.n) > 20 || !S.n || !T.n || (S.m < 0 && T.m < 0));
    const u = U[v], [A, B] = S.m > T.m ? [S, T] : [T, S], d = A.m - B.m, eq2 = `${right(A)} = ${right(B)}`; // הביטוי עם המקדם הגדול באגף שמאל
    return solveQ(S, T, p, {
      hints: [`בשתי המשוואות $${v}$ כבר לבד. לכן שני הביטויים שווים זה לזה.`, `כותבים משוואה שבה יש רק $${u}$:\n$${eq2}$`],
      solution: [{ t: `$${v}$ שווה גם לביטוי שבמשוואה הראשונה וגם לביטוי שבמשוואה השנייה. לכן שני הביטויים שווים:` }, { m: eq2 }, { t: `${B.m > 0 ? `מחסרים $${term(B.m, u)}$ משני האגפים` : `מוסיפים $${term(-B.m, u)}$ לשני האגפים`}:` }, { m: `${side(d, A.n, false, u)} = ${B.n}` }, ...solve1(d, A.n, B.n, u), ...backTo(S, p, ' במשוואה הראשונה'), ...end(p, T, 1)],
    });
  }
  const { p, S, E, q } = soloPair(level === 1 || t === 'back' ? 1 : level), i = level > 1 && rnd(0, 1) ? 1 : 0, two = i ? [E, S] : [S, E], v = S.v, u = U[v], r = right(S);
  if (t === 'full') return solveQ(...two, p, {
    boxes: { noMinus: level === 1 }, more: ' בדקו שוב את ההצבה ואת החישובים.',
    hints: [`במשוואה ${NTH[i]} $${v}$ כבר לבד. מה אפשר לכתוב במקום $${v}$ במשוואה ${NTH[1 - i]}?`, `מציבים את $${r}$ במקום $${v}$, ומקבלים משוואה שבה יש רק $${u}$:\n$${q.one} = ${q.c}$`],
    solution: bySubst(S, E, p, i),
  });
  if (t === 'back') { // אות אחת כבר ידועה
    const n = at(p, u), a = at(p, v);
    return num({
      prompt: `במערכת המשוואות הזו כבר מצאו ש־$${u}$ הוא $${n}$:\n${both(...two)}\nמה הערך של $${v}$?`, answer: a, label: `${v} =`, labelDir: 'ltr', check: { back: eq(S) },
      known: [S.n && { v: S.m * n, msg: `${S.m === 1 ? `זה הערך של ${u}` : `זה רק ${tx(put(S.m, 0, n))}`}. חסר עוד המספר שבלי אות.` }, { v: (S.m + S.n) * n, msg: `קודם כופלים את ${u}, ורק אחר כך מוסיפים את ${S.n}.` }],
      hints: [`באיזו משוואה הכי קל למצוא את $${v}$?`, `מציבים $${n}$ במקום $${u}$ במשוואה ${NTH[i]}:\n$${v} = ${calcAt(S, p)}$`],
      solution: [{ t: `במשוואה ${NTH[i]} $${v}$ כבר לבד. מציבים בה $${n}$ במקום $${u}$:` }, { m: `${v} = ${calcAt(S, p)}` }, { m: `${v} = ${a}` }],
    });
  }
  if (t === 'after') { // איזו משוואה מקבלים אחרי ההצבה
    const { a, b, c } = E, k = coef(E, v), h = coef(E, u), good = `${q.one} = ${c}`, first = v === 'x';
    const bare = S.rev ? r : `${S.m < 0 ? `(${term(S.m, u)})` : term(S.m, u)} ${sg(S.n)} ${abs(S.n)}`, lost = S.n && abs(k) > 1 ? (first ? `${k} * ${bare} ${sg(h)} ${term(abs(h), u)}` : `${term(h, u)} ${sg(k)} ${abs(k)} * ${bare}`) : null; // בלי סוגריים
    const swap = `${first ? `${term(k, v)} ${sg(h)} ` : ''}${abs(h) === 1 ? `(${r})` : `${first ? abs(h) : h}(${r})`}${first ? '' : ` ${sg(k)} ${term(abs(k), v)}`}`; // במקום האות הלא נכונה
    const plain = abs(k) > 1 ? (first ? `(${r}) ${sg(h)} ${term(abs(h), u)}` : `${term(h, u)} ${sg(k)} (${r})`) : `${term(h, u)} + ${term(S.m, u)}`;
    return cho({
      prompt: `${both(...two)}\nלפי המשוואה ${NTH[i]}, $${v}$ שווה ל־$${r}$. מציבים את $${r}$ במקום $${v}$ במשוואה ${NTH[1 - i]}. איזו משוואה מקבלים?`, ...choose(good, [lost, swap, plain, (S.n || q.A !== S.m) && r].filter(Boolean).map(s => `${s} = ${c}`)), check: { after: [eq(S), eq(E)] },
      hints: [`מעתיקים את המשוואה ${NTH[1 - i]}, וכותבים את $${r}$ בדיוק במקום שבו כתוב $${v}$.`, abs(k) > 1 ? `במשוואה ${NTH[1 - i]} כתוב $${term(k, v)}$. כלומר, כופלים ב־$${neg(k)}$ את כל הביטוי, ולכן צריך סוגריים.` : `כל שאר המשוואה ${NTH[1 - i]} נשארת כמו שהיא.`],
      solution: [{ t: `כותבים במשוואה ${NTH[1 - i]} את $${r}$ במקום $${v}$${abs(k) > 1 ? `. כופלים ב־$${neg(k)}$ את כל הביטוי, ולכן הוא בתוך סוגריים` : ''}:` }, { svg: subPic(S, E) }, { t: 'המשוואה שמקבלים היא:' }, { m: good }],
    });
  }
  return fixQ();
}
// פתרון עם טעות באחת השורות
function fixQ() {
  for (;;) {
    const p = point(2), S = alone('y', pick([1, 1, 2, 3, -1, -2]), p, true), k = pick([-3, -2, 2, 3]), h = rnd(2, 7), E = C(h, k, p), q = putIn(S, E), { m, n } = S, who = nameKid();
    if (!n || abs(n) > 9 || q.A < 2 || abs(E.c) > 40 || !E.c || m * k + h === m + h || S.rev) continue;
    const row = (a, b, c) => `${side(a, b, false)} = ${c}`, open = (a, b) => `${expr([[h, 'x'], [a, 'x'], [b]])} = ${E.c}`;
    // כל שורה נכונה לפי השורה שלפניה, חוץ מאחת
    const w = rnd(0, 3), R = [];
    let [one, a, b, c] = [`${q.one} = ${E.c}`, k * m, k * n, E.c], why;
    if (w === 0) { [one, a, b] = [`${h}x ${sg(k)} (${right(S)}) = ${E.c}`, Math.sign(k) * m, Math.sign(k) * n]; why = `בשורה 1 שכחו לכפול ב־$${neg(k)}$. במקום $y$ מציבים $${right(S)}$, אבל במשוואה כתוב $${term(k, 'y')}$. השורה הנכונה היא:`; }
    R.push(one);
    if (w === 1) { b = k < 0 ? -b : n; why = k < 0 ? `בשורה 2 יש טעות בסימן. כופלים את $${neg(n)}$ ב־$${neg(k)}$, ומקבלים $${k * n}$. השורה הנכונה היא:` : `בשורה 2 כפלו ב־$${k}$ רק את האיבר הראשון שבסוגריים. צריך לכפול גם את $${neg(n)}$. השורה הנכונה היא:`; }
    R.push(open(a, b));
    let A = h + a; if (w === 2) { A = h - a; why = `בשורה 3 יש טעות בכינוס של האיברים עם $x$. השורה הנכונה היא:`; }
    if (A < 1 || (w === 2 && a === 0)) continue;
    R.push(row(A, b, c));
    let d = c - b; if (w === 3) { d = c + b; why = b > 0 ? `בשורה 4 צריך לחסר $${b}$ משני האגפים, ולא להוסיף. השורה הנכונה היא:` : `בשורה 4 צריך להוסיף $${-b}$ לשני האגפים, ולא לחסר. השורה הנכונה היא:`; }
    R.push(`${term(A, 'x')} = ${d}`);
    const right4 = [`${q.one} = ${E.c}`, open(k * m, k * n), row(h + k * m, k * n, E.c), `${term(h + k * m, 'x')} = ${E.c - k * n}`];
    if (R[w] === right4[w] || new Set(R).size < 4) continue;
    return choT({
      prompt: `${who.n} ${who.did} את מערכת המשוואות הזו:\n${both(S, E)}\nבאחת מהשורות של הפתרון יש טעות. באיזו שורה?`, visual: numbered(R, 'הפתרון, שורה אחרי שורה'), ...fixed(['שורה 1', 'שורה 2', 'שורה 3', 'שורה 4'], w), check: { fix: w },
      hints: ['בודקים כל שורה מול השורה שלפניה. בשורה 1 בודקים את ההצבה: האם הביטוי של $y$ נכנס בדיוק במקום $y$?', 'בשורה 2 פותחים סוגריים, בשורה 3 מכנסים איברים דומים, ובשורה 4 עושים אותו הדבר בשני האגפים. איפה זה לא נעשה נכון?'],
      solution: [{ t: why }, { m: right4[w] }, ...(w < 3 ? [{ t: 'ממשיכים מכאן:' }, ...right4.slice(w + 1).map(m => ({ m }))] : []), ...solve1(h + k * m, 0, E.c - k * n, 'x').slice(0, 2), { t: `לכן התשובה היא: שורה ${w + 1}.` }],
    });
  }
}

/* ======================================================================
   שלב 4 · קודם מבודדים ואז מציבים
   ====================================================================== */
const soloQ = (S, o) => exprQ({ label: `${S.v} =`, labelDir: 'ltr', answer: new Poly({ [U[S.v]]: S.m, '': S.n }), expr: { vars: [U[S.v]], short: true }, ...o }); // תשובה שהיא ביטוי, אחרי "y =" או "x ="
const polyOf = (S, m, n) => new Poly({ [U[S.v]]: m, '': n });
// משוואה שקל לבודד בה את v, ומשוואה רגילה.  k: המקדם של v
function isoEq(level, p, v) {
  for (;;) {
    const k = level === 1 ? 1 : level === 2 ? pick([1, 1, -1]) : pick([-1, 2, 3, -2, 1]), h = (level === 1 ? rnd(1, 4) : rndNZ(-4, 4)) * (abs(k) > 1 ? abs(k) : 1), E = v === 'y' ? C(h, k, p) : C(k, h, p);
    if (!E.c || abs(E.c) > 30 || (E.a < 0 && E.b < 0) || (abs(k) > 1 && abs(h) > 9)) continue;
    if (E.a < 0) E.flip = true;
    return E;
  }
}
const hard = ({ a, b, c }) => [[a, b], [b, a]].every(([k, h]) => abs(k) > 1 && (h % k || c % k)); // אי אפשר לבודד אף אות בלי שברים
function isoPair(level) {
  for (;;) {
    const p = point(level), v = pick(['x', 'y']), E = isoEq(level, p, v), k = level === 1 ? rnd(2, 4) : pick([-4, -3, -2, 2, 3, 4, 5]), h = level === 1 ? rnd(1, 5) : rndNZ(-5, 5), F2 = v === 'y' ? C(h, k, p) : C(k, h, p);
    if (!cross(E, F2) || !F2.c || abs(F2.c) > 60 || (F2.a < 0 && F2.b < 0) || abs(coef(F2, U[v])) === 1 || (abs(coef(E, v)) > 1 && !hard(F2))) continue; // רק במשוואה אחת קל לבודד
    const q = putIn(isolate(E, v).S, F2);
    if (!q.A || abs(q.A) > 16 || abs(q.B) > 90) continue;
    if (F2.a < 0) F2.flip = true;
    return { p, v, E, F: F2, q };
  }
}
const PLACES = ['$x$ במשוואה הראשונה', '$y$ במשוואה הראשונה', '$x$ במשוואה השנייה', '$y$ במשוואה השנייה'];
function isolateQ(level, ctx = {}) {
  const t = kind(ctx, 'isolate', level === 1 ? ['iso', 'full', 'where', 'full'] : level === 2 ? ['iso', 'full', 'easy', 'full', 'where'] : ['full', 'iso', 'full', 'easy']);
  if (t === 'iso') {
    const v = level === 1 ? pick(['y', 'y', 'x']) : pick(['x', 'y']), p = point(level), E = isoEq(level, p, v), { S, steps } = isolate(E, v), u = U[v], k = coef(E, v), h = coef(E, u);
    return soloQ(S, {
      prompt: `בודדו את $${v}$ במשוואה הזו:\n$${eq(E)}$`, check: { iso: eq(E), v },
      known: [{ v: polyOf(S, h / k, S.n), msg: k > 0 ? `צריך ${h > 0 ? 'לחסר' : 'להוסיף'} את האיבר עם ${u}, ולכן הסימן שלו מתהפך.` : `בדקו שוב את הסימן של האיבר עם ${u}.` }, abs(k) > 1 && { v: polyOf(S, S.m, E.c), msg: `מחלקים ב־${abs(k)} את כל האיברים באגף, גם את ${tx(E.c)}.` }, abs(k) > 1 && { v: polyOf(S, -h, S.n), msg: `מחלקים ב־${abs(k)} את כל האיברים באגף, גם את האיבר עם ${u}.` }, abs(k) > 1 && { v: polyOf(S, -h, E.c), msg: `זה הערך של ${tx(term(k, v))}. עוד צריך לחלק ב־${tx(neg(k))}.` }, k === -1 && { v: polyOf(S, -S.m, -S.n), msg: `זה הערך של ${tx(`-${v}`)}, ולא של ${v}. צריך להפוך את הסימן של כל האיברים.` }],
      hints: [`רוצים שבאגף אחד יישאר רק $${v}$. מה עושים בשני האגפים, כדי שהאיבר $${term(h, u)}$ ייעלם משם?`, `${h > 0 ? `מחסרים $${term(h, u)}$ משני האגפים` : `מוסיפים $${term(-h, u)}$ לשני האגפים`}.${k === 1 ? '' : ` אחר כך מחלקים את שני האגפים ב־$${neg(k)}$.`}`],
      solution: steps,
    });
  }
  if (t === 'easy') { // איזו אות הכי קל לבודד
    let i, E, N;
    do { const p = point(level), k = level === 3 && rnd(0, 1) ? -1 : 1, h = pick([-5, -4, -3, 2, 3, 4, 5, 6]); i = rnd(0, 3); E = i % 2 ? C(abs(h), k, p) : C(1, h, p); N = C(rnd(2, 7), pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]), p); } while (!hard(N) || !cross(E, N) || !E.c || !N.c || abs(E.c) > 60 || abs(N.c) > 60);
    const v = i % 2 ? 'y' : 'x', { steps } = isolate(E, v), two = i > 1 ? [N, E] : [E, N];
    return choT({
      prompt: `רוצים לבודד אות אחת באחת המשוואות. איפה הכי קל לעשות את זה?\n${both(...two)}`, ...fixed(PLACES, i), check: { easy: two.map(eq) },
      hints: ['הכי קל לבודד אות שלא צריך לחלק בשבילה.', 'מסתכלים על המספר שכתוב ליד כל אות. מחפשים אות שלא כתוב לידה מספר.'],
      solution: [{ t: `ליד ${PLACES[i]} ${coef(E, v) === 1 ? 'לא כתוב מספר' : 'כתוב רק מינוס, בלי מספר'}. לכן קל לבודד אותו:` }, ...steps, { t: `בשאר המקומות צריך לחלק במספר, ואז מקבלים שברים. לכן התשובה היא: ${PLACES[i]}.` }],
    });
  }
  const { p, v, E, F: F2, q } = isoPair(level), u = U[v], i = rnd(0, 1), two = i ? [F2, E] : [E, F2], { S } = isolate(E, v), k = coef(E, v), h = coef(E, u);
  if (t === 'where') { // לאן מציבים
    const ps = [[1 - i, v], [i, v], [1 - i, u]], say = ([j, l]) => `במשוואה ${NTH[j]}, במקום $${l}$`;
    return choT({
      prompt: `כבר בידדו את $${v}$ במשוואה ${NTH[i]}. איפה מציבים עכשיו את הביטוי שקיבלו?\n${both(...two)}\nהביטוי שקיבלו:\n$${eq(S)}$`, ...choose(say(ps[0]), ps.slice(1).map(say)), check: { where: [i, v] },
      hints: [`הביטוי שקיבלו שווה ל־$${v}$. לכן אפשר לכתוב אותו רק במקום $${v}$.`, `הביטוי בא מהמשוואה ${NTH[i]}. אם מציבים אותו שוב באותה משוואה, לא לומדים שום דבר חדש.`],
      solution: [{ t: `הביטוי בא מהמשוואה ${NTH[i]}, ולכן מציבים אותו במשוואה ${NTH[1 - i]}, במקום $${v}$:` }, { svg: subPic(S, F2) }, { t: `נשארה משוואה שבה יש רק $${u}$, ואפשר לפתור אותה. אם היינו מציבים שוב במשוואה ${NTH[i]}, היינו מקבלים שוויון שתמיד נכון, ולא היינו מוצאים את $${u}$.` }],
    });
  }
  return solveQ(...two, p, {
    boxes: { noMinus: level === 1 }, more: ' בדקו שוב את הבידוד ואת ההצבה.',
    hints: [`קודם מבודדים אות אחת. מחפשים ${abs(k) === 1 ? 'אות שלא כתוב לידה מספר' : 'משוואה שכל המספרים שלה מתחלקים באותו מספר'}.`, `מבודדים את $${v}$ במשוואה ${NTH[i]}, ומציבים במשוואה ${NTH[1 - i]}:\n$${eq(S)}$`],
    solution: byIsolate(E, F2, p, i, v),
  });
}

/* ======================================================================
   שלב 5 · מחברים או מחסרים משוואות
   ====================================================================== */
// שתי משוואות שאות אחת מהן נעלמת כשעושים את הפעולה op
function comboPair(level, op, v = level === 1 ? 'y' : pick(['x', 'y'])) {
  for (;;) {
    const p = point(level), k = rnd(1, level === 1 ? 4 : 6) * (level > 1 && v === 'y' && rnd(0, 1) ? -1 : 1), s = level === 1 && rnd(0, 1) ? -1 : 1, hs = [0, 1].map(() => (level === 1 ? rnd(1, 5) : level === 2 ? rnd(1, 6) * (v === 'x' && rnd(0, 1) ? -1 : 1) : rndNZ(-7, 7)));
    const ks = [s * k, op === '+' ? -s * k : s * k], [E, G] = [0, 1].map(i => (v === 'y' ? C(hs[i], ks[i], p) : C(ks[i], hs[i], p)));
    if (gone(E, G, op) !== v || gone(E, G, op === '+' ? '-' : '+') || !E.c || !G.c || abs(E.c) > 60 || abs(G.c) > 60 || (level === 1 && (E.c < 0 || G.c < 0)) || (E.a < 0 && E.b < 0) || (G.a < 0 && G.b < 0) || E.a < 0 || (level < 3 && G.a < 0 && op === '-')) continue;
    return { p, E, G, v };
  }
}
const OPS = ['לחבר את שתי המשוואות', 'לחסר משוואה אחת מהשנייה', 'גם חיבור וגם חיסור לא יעלימו אות'];
const plus = (E, G, v, op = '+') => { const [k, h] = [coef(E, v), coef(G, v) * (op === '+' ? 1 : -1)], q = coef(G, v); return `${term(k, v)} ${op === '+' ? `${sg(h)} ${term(abs(h), v)}` : `- ${q < 0 ? `(${term(q, v)})` : term(q, v)}`} = ${k + h ? term(k + h, v) : 0}`; }; // "3x + 2x = 5x"
function combine(level, ctx = {}) {
  const t = kind(ctx, 'combine', level === 1 ? ['gone', 'full', 'sum', 'full'] : level === 2 ? ['op', 'full', 'diff', 'full', 'sum'] : ['full', 'diff', 'full', 'op']);
  if (t === 'gone') { // איזו אות נעלמת כשמחברים
    const k = pick([0, 1, 1, 2]), p = point(1); let E, G;
    do { const c = rnd(1, 5), [h1, h2] = [rnd(1, 5), rnd(1, 5)]; [E, G] = k === 0 ? [C(c, h1, p), C(-c, h2, p)] : k === 1 ? [C(h1, c, p), C(h2, -c, p)] : pick([[C(c, h1, p), C(c, h2, p)], [C(h1, c, p), C(h2, c, p)], [C(h1, c, p), C(h2, -c - 1, p)]]); } while (!E.c || !G.c || !cross(E, G) || gone(E, G, '+') !== [ 'x', 'y', null][k]);
    if (rnd(0, 1) && k) [E, G] = [G, E];
    return choT({
      prompt: `מחברים את שתי המשוואות. איזו אות נעלמת?\n${both(E, G)}`, ...fixed(['$x$', '$y$', 'אף אות לא נעלמת'], k), check: { gone: [eq(E), eq(G)] },
      hints: ['מחברים את האיברים עם $x$ לחוד, ואת האיברים עם $y$ לחוד.', 'אות נעלמת כשהמספרים שלידה הפוכים, למשל $3$ ו־$-3$. הסכום שלהם הוא $0$.'],
      solution: [{ t: 'מחברים את האיברים עם $x$:' }, { m: plus(E, G, 'x') }, { t: 'מחברים את האיברים עם $y$:' }, { m: plus(E, G, 'y') }, { t: k === 2 ? 'אף אחד מהסכומים הוא לא $0$, ולכן אף אות לא נעלמת.' : `לכן האות שנעלמת היא $${k ? 'y' : 'x'}$.` }],
    });
  }
  if (t === 'op') { // לחבר, לחסר או שאי אפשר
    const k = rnd(0, 2); let E, G; do { if (k < 2) ({ E, G } = comboPair(level, k ? '-' : '+')); else [E, G] = twoOf(level, point(level)); } while (k === 2 && (['+', '-'].some(o => gone(E, G, o)) || abs(E.a) === 1 && abs(G.a) === 1));
    const v = k < 2 ? gone(E, G, k ? '-' : '+') : null;
    return choT({
      prompt: `רוצים שאחת האותיות תיעלם. מה צריך לעשות?\n${both(E, G)}`, ...fixed(OPS, k), check: { op: [eq(E), eq(G)] },
      hints: ['משווים את המספרים שליד $x$ בשתי המשוואות, ואחר כך את המספרים שליד $y$.', 'אם ליד אות כתובים מספרים הפוכים, כמו $3$ ו־$-3$, מחברים. אם כתוב אותו מספר בשתי המשוואות, מחסרים.'],
      solution: k < 2
        ? [{ t: `ליד $${v}$ ${k ? `כתוב אותו מספר בשתי המשוואות, $${coef(E, v)}$` : `כתובים המספרים ההפוכים $${coef(E, v)}$ ו־$${coef(G, v)}$`}. לכן צריך ${k ? 'לחסר' : 'לחבר'}, ו־$${v}$ נעלם:` }, { m: plus(E, G, v, k ? '-' : '+') }, { t: `התשובה: ${OPS[k]}.` }]
        : [{ t: `ליד $x$ כתובים $${E.a}$ ו־$${G.a}$, וליד $y$ כתובים $${E.b}$ ו־$${G.b}$. אלה לא אותם מספרים וגם לא מספרים הפוכים. לכן גם חיבור וגם חיסור לא יעלימו אות. במקרה כזה צריך קודם לכפול את המשוואות במספרים מתאימים.` }],
    });
  }
  if (t === 'sum' || t === 'diff') { // מה מקבלים
    const op = t === 'sum' ? '+' : '-', { E, G, v } = comboPair(level, op, level < 3 ? 'y' : undefined), u = U[v], R = join(E, G, op), S = join(E, G, op === '+' ? '-' : '+'), k = coef(R, u), good = eq(R), left2 = expr(v === 'y' ? [[k, u], [2 * coef(E, v), v]] : [[2 * coef(E, v), v], [k, u]]);
    const W = [`${term(k, u)} = ${S.c}`, coef(S, u) && `${term(coef(S, u), u)} = ${R.c}`, `${left2} = ${R.c}`, coef(S, u) && `${term(coef(S, u), u)} = ${S.c}`].filter(Boolean);
    return cho({
      prompt: `${op === '+' ? 'מחברים את שתי המשוואות' : 'מחסרים מהמשוואה הראשונה את המשוואה השנייה'}. איזו משוואה מקבלים?\n${both(E, G)}`, ...choose(good, W), check: { join: [eq(E), eq(G), op] },
      hints: [`${op === '+' ? 'מחברים' : 'מחסרים'} את האיברים עם $x$ לחוד, את האיברים עם $y$ לחוד, ואת המספרים באגף ימין לחוד.`, `באיברים עם $${v}$ מקבלים $0$, ולכן $${v}$ נעלם. מה נשאר?`],
      solution: [{ t: `כותבים את המשוואות זו מתחת לזו, ו${op === '+' ? 'מחברים' : 'מחסרים'} כל עמודה לחוד:` }, { svg: colPic(E, G, op) }, { t: 'המשוואה שמקבלים היא:' }, { m: good }],
    });
  }
  const op = level === 1 ? '+' : level === 2 ? pick(['+', '-']) : pick(['+', '-', '-']), { p, E, G, v } = comboPair(level, op), u = U[v], steps = byCombine(E, G, op, p), R = join(E, G, op), s = op === '-' && coef(R, u) < 0 ? -1 : 1;
  return solveQ(E, G, p, {
    boxes: { noMinus: level === 1 }, more: ' בדקו שוב את החישובים.',
    hints: ['מסתכלים על המספרים שליד $x$ ועל המספרים שליד $y$. איזו אות נעלמת כשמחברים את המשוואות או מחסרים אותן?', `${op === '+' ? 'מחברים את שתי המשוואות' : `מחסרים מהמשוואה ${NTH[s < 0 ? 1 : 0]} את המשוואה ${NTH[s < 0 ? 0 : 1]}`}. $${v}$ נעלם, ומקבלים:\n$${term(s * coef(R, u), u)} = ${s * R.c}$`],
    solution: steps,
  });
}

/* ======================================================================
   שלב 6 · קודם כופלים
   ====================================================================== */
const gcd = (a, b) => (b ? gcd(b, a % b) : abs(a));
// באילו מספרים לכפול כל משוואה, כדי שהמקדם של v יהיה אותו מספר (או מספר הפוך), ומה עושים אחר כך
function scaleBy(E, G, v) { const [a, b] = [coef(E, v), coef(G, v)], q = gcd(a, b); return { ks: [abs(b) / q, abs(a) / q], op: a * b > 0 ? '-' : '+' }; }
// one: מספיק לכפול משוואה אחת. אחרת צריך לכפול את שתיהן
function scalePair(level, one) {
  for (;;) {
    const p = point(level === 1 ? 1 : level), v = pick(['x', 'y']), m = rnd(2, level === 1 ? 3 : 5), a = level === 1 ? 1 : rnd(1, 3), [k1, k2] = one ? [a, a * m * (rnd(0, 1) ? 1 : -1)] : pick([[2, 3], [3, 2], [2, 5], [5, 2], [3, 4], [4, 3], [3, 5], [5, 3]]);
    const hs = [0, 1].map(() => (level === 1 ? rnd(1, 4) : rndNZ(-5, 6))), sgn = !one && level > 1 && rnd(0, 1) ? -1 : 1, [E0, G0] = v === 'y' ? [C(hs[0], k1, p), C(hs[1], k2 * sgn, p)] : [C(k1, hs[0], p), C(k2 * sgn, hs[1], p)], Es = one && rnd(0, 1) ? [G0, E0] : [E0, G0], { ks, op } = scaleBy(...Es, v);
    const w = U[v], alt = scaleBy(...Es, w), N2 = Es.map((e, i) => times(e, ks[i]));
    if (!cross(...Es) || Es.some(e => !e.c || abs(e.c) > 50 || (e.a < 0 && e.b < 0) || (level === 1 && e.c < 0)) || Es[0].a < 0 || gone(...N2, op) !== v || ['+', '-'].some(o => gone(...Es, o))) continue;
    if (alt.ks[0] * alt.ks[1] <= ks[0] * ks[1] || (!one && alt.ks.includes(1))) continue; // האות השנייה לא קלה יותר
    if (N2.some(e => abs(e.c) > 150) || abs(coef(join(...N2, op), w)) > 30) continue;
    return { p, v, E: Es[0], G: Es[1], ks, op };
  }
}
function scale(level, ctx = {}) {
  const t = kind(ctx, 'scale', level === 1 ? ['mul', 'by', 'full', 'mul'] : level === 2 ? ['full', 'by', 'full', 'mul'] : ['full2', 'by2', 'full', 'full2']);
  if (t === 'mul') { // כופלים את כל המשוואה
    let E, k; do { E = eqOf(level, point(level)); k = level === 1 ? rnd(2, 5) : pick([-5, -4, -3, -2, 2, 3, 4, 6]); } while (abs(E.c * k) > 120 || E.a < 0);
    const R = times(E, k), e = o => eq({ ...R, ...o });
    return cho({
      prompt: `כופלים את שני האגפים של המשוואה הזו ב־$${neg(k)}$. איזו משוואה מקבלים?\n$${eq(E)}$`, ...choose(eq(R), [e({ c: E.c }), e({ b: E.b }), k < 0 ? e({ b: -R.b }) : null, k < 0 ? e({ c: -R.c }) : null, e({ a: E.a + k, b: E.b + k, c: E.c + k })].filter(s => s && !/^0 /.test(s))), check: { mul: [eq(E), k] },
      hints: ['כופלים כל איבר במשוואה, בשני האגפים.', `מתחילים באיבר הראשון:\n$${k} * ${E.a === 1 ? 'x' : `${E.a}x`} = ${term(R.a, 'x')}$`],
      solution: [{ t: `כופלים ב־$${neg(k)}$ את האיבר עם $x$, את האיבר עם $y$ וגם את המספר שבאגף ימין:` }, { m: `${k} * ${E.a === 1 ? 'x' : `${E.a}x`} = ${term(R.a, 'x')}` }, { m: `${k} * ${E.b === 1 ? 'y' : E.b > 0 ? `${E.b}y` : `(${term(E.b, 'y')})`} = ${term(R.b, 'y')}` }, { m: `${k} * ${neg(E.c)} = ${R.c}` }, { t: 'המשוואה שמקבלים היא:' }, { m: eq(R) }],
    });
  }
  if (t === 'by') { // באיזה מספר כופלים, כדי שאות תיעלם כשמחברים
    let q, i, a, b, k; do { q = scalePair(level, true); i = q.ks[0] > 1 ? 0 : 1; [a, b] = [q.E, q.G].map(e => coef(e, q.v)); if (i) [a, b] = [b, a]; k = -b / a; } while (level === 1 && k < 0);
    const { v, E, G } = q, N2 = times(i ? G : E, k);
    return num({
      prompt: `רוצים לחבר את שתי המשוואות, כך ש־$${v}$ ייעלם. באיזה מספר צריך לכפול קודם את המשוואה ${NTH[i]}?\n${both(E, G)}`, answer: k, noMinus: level === 1, check: { by: [eq(E), eq(G), v, i] },
      known: [{ v: -k, msg: `אחרי כפל במספר הזה, ליד ${v} יהיה כתוב אותו מספר בשתי המשוואות. כדי ש־${v} ייעלם בחיבור, המספרים צריכים להיות הפוכים.` }, { v: b, msg: `זה המספר שליד ${v} במשוואה ${NTH[1 - i]}. בכמה צריך לכפול את ${tx(term(a, v))} כדי לקבל ${tx(term(-b, v))}?` }, { v: -b, msg: `זה המספר שצריך להיות ליד ${v} אחרי הכפל. בכמה צריך לכפול את ${tx(term(a, v))} כדי לקבל אותו?` }],
      hints: [`במשוואה ${NTH[1 - i]} כתוב $${term(b, v)}$. כדי ש־$${v}$ ייעלם בחיבור, במשוואה ${NTH[i]} צריך להיות $${term(-b, v)}$.`, `במשוואה ${NTH[i]} כתוב עכשיו $${term(a, v)}$. בכמה צריך לכפול אותו כדי לקבל $${term(-b, v)}$?`],
      solution: [{ t: `במשוואה ${NTH[1 - i]} כתוב $${term(b, v)}$, ולכן במשוואה ${NTH[i]} צריך להיות $${term(-b, v)}$. כופלים את המשוואה ${NTH[i]}, ומקבלים:` }, { m: eq(N2) }, { t: `המספר שכופלים בו הוא:` }, { m: `${-b} : ${neg(a)} = ${k}` }],
    });
  }
  if (t === 'by2') { // באילו מספרים כופלים את שתי המשוואות
    const { v, E, G, ks: [k, h] } = scalePair(3, false), [a, b] = [coef(E, v), coef(G, v)], w = U[v], say = ([i, j]) => `את הראשונה ב־$${i}$, ואת השנייה ב־$${j}$`, good = ([i, j]) => abs(i * a) === abs(j * b), W = [[h, k], [abs(coef(G, w)), abs(coef(E, w))], [k, k], [h, h], [k + 1, h]].filter(q => !good(q) && !q.every(n => n === 1));
    return choT({
      prompt: `רוצים ש־$${v}$ ייעלם כשמחברים את המשוואות או מחסרים אותן. באילו מספרים כדאי לכפול קודם את שתי המשוואות?\n${both(E, G)}`, ...choose(say([k, h]), W.map(say)), check: { by2: [eq(E), eq(G), v] },
      hints: [`אחרי הכפל, ליד $${v}$ צריך להיות אותו מספר בשתי המשוואות (או מספרים הפוכים).`, `עכשיו כתובים ליד $${v}$ המספרים $${a}$ ו־$${b}$. איזה מספר מתחלק גם ב־$${abs(a)}$ וגם ב־$${abs(b)}$?`],
      solution: [{ t: `המספר $${abs(a) * k}$ מתחלק גם ב־$${abs(a)}$ וגם ב־$${abs(b)}$. כופלים את המשוואה הראשונה ב־$${k}$:` }, { m: eq(times(E, k)) }, { t: `כופלים את המשוואה השנייה ב־$${h}$:` }, { m: eq(times(G, h)) }, { t: `עכשיו אפשר ${a * b > 0 ? 'לחסר' : 'לחבר'} את המשוואות, ו־$${v}$ ייעלם. לכן כדאי לכפול ${say([k, h])}.` }],
    });
  }
  const one = t === 'full', { p, v, E, G, ks, op } = scalePair(level, one), i = ks[0] > 1 ? 0 : 1, a = abs(coef(E, v)) * ks[0];
  return solveQ(E, G, p, {
    boxes: { noMinus: level === 1 }, more: ' בדקו שוב את הכפל ואת החישובים.',
    hints: one ? ['כשמחברים או מחסרים עכשיו, אף אות לא נעלמת. באיזה מספר אפשר לכפול אחת מהמשוואות, כדי שאות אחת תיעלם?', `כופלים את המשוואה ${NTH[i]} ב־$${ks[i]}$, ואז ${op === '+' ? 'מחברים' : 'מחסרים'}:\n$${eq(times([E, G][i], ks[i]))}$`]
      : [`כאן כופלים את שתי המשוואות. מסתכלים על המספרים שליד $${v}$, בלי הסימן, ומחפשים מספר שמתחלק גם ב־$${abs(coef(E, v))}$ וגם ב־$${abs(coef(G, v))}$.`, `המספר הוא $${a}$. לכן כופלים את המשוואה הראשונה ב־$${ks[0]}$ ואת השנייה ב־$${ks[1]}$, ואז ${op === '+' ? 'מחברים' : 'מחסרים'}.`],
    solution: byScale(E, G, ks, op, p),
  });
}

/* ======================================================================
   שלב 7 · אין פתרון או אינסוף פתרונות
   ====================================================================== */
const HOW_MANY = 'כמה פתרונות יש למערכת המשוואות?';
const WHY = [
  'הישרים נפגשים בנקודה אחת. רק היא מתאימה לשתי המשוואות, ולכן יש פתרון אחד.',
  'הישרים מקבילים ולא נפגשים אף פעם. אין אף זוג שמתאים לשתי המשוואות, ולכן אין פתרון.',
  'שתי המשוואות הן של אותו ישר. כל נקודה על הישר מתאימה לשתיהן, ולכן יש אינסוף פתרונות.',
];
const LEFT_OVER = 'יש אינסוף פתרונות אם נשאר שוויון שתמיד נכון, כמו $3 = 3$.\nאין פתרון אם נשאר שוויון לא נכון, כמו $0 = 5$.\nיש פתרון אחד אם נשארה אות אחת.';
// משוואה כמו 2x + 3y = 7, ועוד משוואה: k = 0 פתרון אחד, 1 אין פתרון, 2 אינסוף פתרונות.  K: בכמה כפלו
function stdPair(level, k) {
  for (;;) {
    const a = rnd(1, 4), b = rndNZ(-5, 5), c = rndNZ(-9, 12), K = level === 2 ? rnd(2, 4) : pick([-3, -2, -1, 2, 3, 4]), E = { a, b, c }, L = times(E, K);
    if (gcd(gcd(a, b), c) !== 1 || (a === 1 && abs(b) === 1 && level === 3)) continue;
    const G = k === 2 ? L : k === 1 ? { ...L, c: pick([c, L.c + pick([-5, -3, -2, 2, 3, 5]), -L.c]) } : { ...L, b: pick([-L.b, L.b + 1, L.b - 1]) };
    if (!G.b || !G.c || (k === 1 && G.c === L.c) || (k === 0 && (G.b === L.b || !cross(E, G)))) continue;
    if (G.a < 0 && G.b > 0) G.flip = true;
    return { E, G, K, L };
  }
}
function special(level, ctx = {}) {
  const t = kind(ctx, 'special', level === 1 ? ['pic', 'eqs', 'end', 'eqs'] : level === 2 ? ['eqs', 'std', 'end', 'pic', 'std'] : ['std', 'pickEq', 'findK', 'std', 'findK']);
  const k = kind(ctx, 'count', [0, 1, 1, 2, 2]); // כל סוג של תשובה מופיע בכל סבב
  if (t === 'pic') { // לפי ציור
    let R, S; do { const m = meet(V5, SLOPES.filter(a => +a !== 0)); [R, S] = m.Rs; if (k) S = { ...R, b: k === 1 ? R.b + pick([-5, -4, -3, 3, 4, 5]) : R.b }; } while (!clear(S, V5));
    const Es = [lineEq(R), k === 2 || rnd(0, 1) ? tidy(S) : lineEq(S)];
    return choT({
      prompt: `${HOW_MANY}\n${named(Es)}`, visual: plane({ ...V5, lines: [line(R, '', 'א'), line(S, k === 2 ? 'alt same' : 'alt', 'ב')], aria: 'מערכת צירים, ובה הישרים של שתי המשוואות' }), ...fixed(SPECIAL_OPTS, k), check: { pic: Es.map(eq) },
      hints: ['פתרון הוא זוג שמתאים לשתי המשוואות, כלומר נקודה שנמצאת על שני הישרים.', 'כמה נקודות נמצאות גם על ישר א וגם על ישר ב?'],
      solution: [{ t: k === 2 ? 'בציור ישר ב נמצא בדיוק על ישר א.' : k ? 'לשני הישרים יש אותו שיפוע.' : 'לישרים יש שיפועים שונים.' }, { t: WHY[k] }],
    });
  }
  if (t === 'eqs') { // לפי השיפוע והמספר שבלי x. rev: שתי משוואות עם y לבד, paren: אחת עם סוגריים, std: אחת עם x ו־y באותו אגף
    const way = level === 1 ? 'rev' : pick(['paren', 'std']); let m, n, q, S;
    do {
      m = pick([-5, -4, -3, -2, 2, 3, 4, 5]); q = pick([-3, -2, -1, 1, 2, 3, 4]); n = way === 'paren' ? m * q : pick([-8, -6, -5, -3, -2, -1, 1, 2, 3, 4, 5, 7, 9]);
      S = { a: k ? m : pick([-m, m + 1, m - 1, m + 2]), b: k === 2 ? n : k === 1 ? pick([-9, -7, -4, -1, 1, 3, 5, 6, 8, 10]) : pick([n, n, -4, -2, 1, 3, 6]) }; S.rev = S.b > 0 && (k === 2 ? way === 'rev' : !!rnd(0, 1));
    } while (!S.a || (k === 1 && S.b === n) || (k === 2 && way === 'rev' && n < 0));
    const R = { a: m, b: n }, two = [way === 'paren' ? `y = ${m}(x ${sg(q)} ${abs(q)})` : eq(lineEq(R)), way === 'std' ? eq({ a: -S.a, b: 1, c: S.b, flip: true }) : eq(lineEq(S))];
    const open = way === 'paren' ? [{ t: 'פותחים את הסוגריים במשוואה הראשונה:' }, { m: eq(lineEq(R)) }] : way === 'std' ? [{ t: `מבודדים את $y$ במשוואה השנייה. ${S.a > 0 ? `מוסיפים $${term(S.a, 'x')}$ לשני האגפים` : `מחסרים $${term(-S.a, 'x')}$ משני האגפים`}:` }, { m: eq(lineEq({ ...S, rev: false })) }] : [];
    return choT({
      prompt: `${HOW_MANY}\n$${two[0]}$\n$${two[1]}$`, ...fixed(SPECIAL_OPTS, k), check: { eqs: two },
      hints: [way === 'rev' ? 'כל משוואה היא ישר. משווים את השיפועים של שני הישרים: האם הם נפגשים?' : `קודם כותבים את שתי המשוואות באותה צורה. ${way === 'paren' ? 'במשוואה הראשונה פותחים את הסוגריים' : 'במשוואה השנייה מבודדים את $y$'}.`, 'אם השיפועים שונים, הישרים נפגשים בנקודה אחת. אם השיפועים שווים, משווים גם את המספרים שבלי $x$: האם זה אותו ישר, או שני ישרים מקבילים?'],
      solution: [...open, { t: k === 0 ? `השיפוע של הישר הראשון הוא $${m}$, והשיפוע של השני הוא $${S.a}$.` : k === 1 ? `לשני הישרים יש אותו שיפוע, $${m}$, אבל המספרים שבלי $x$ שונים: $${n}$ ו־$${S.b}$.` : `גם השיפוע, $${m}$, וגם המספר שבלי $x$, $${n}$, שווים בשתי המשוואות.` }, { t: WHY[k] }],
    });
  }
  if (t === 'end') { // מה אומרת השורה שקיבלו בסוף
    const v = pick(['x', 'y']), c = pick([2, 3, 4, 5, 6, 7, 8, 9, 12]), d = pick([-6, -4, -3, -2, 0, 0, 0, 0, 1].filter(n => n !== c)), zero = rnd(0, 1), l = k === 0 ? (zero ? `${pick([2, 3, 4, 5, 6, 7])}${v} = 0` : `${v} = ${pick([-c, c])}`) : k === 1 ? (rnd(0, 2) ? `${d} = ${c}` : `${c} = ${d}`) : pick([`0 = 0`, `${c} = ${c}`, `${-c} = ${-c}`]), who = nameKid();
    return choT({
      prompt: `${who.n} ${who.did} נכון מערכת של שתי משוואות, ובסוף ${g(who, 'קיבל', 'קיבלה')} את השורה הזו:\n$${l}$\nכמה פתרונות יש למערכת?`, ...fixed(SPECIAL_OPTS, k), check: { end: l },
      hints: [k ? 'שתי האותיות נעלמו. האם השוויון שנשאר נכון?' : `האות $${v}$ לא נעלמה. האם אפשר למצוא מהשורה הזו את הערך שלה?`, LEFT_OVER],
      solution: [{ t: k === 0 ? `${zero ? `מהשורה הזו מוצאים ש־$${v}$ הוא $0$. גם $0$ הוא מספר, כמו כל מספר אחר.` : `מהשורה הזו יודעים מה הערך של $${v}$.`} מציבים אותו באחת המשוואות, ומוצאים גם את $${U[v]}$. לכן יש פתרון אחד.` : k === 1 ? 'שתי האותיות נעלמו, ונשאר שוויון לא נכון. אין אף זוג שיכול להפוך אותו לנכון, ולכן אין פתרון.' : 'שתי האותיות נעלמו, ונשאר שוויון שתמיד נכון. זה קורה כששתי המשוואות הן של אותו ישר, ולכן יש אינסוף פתרונות.' }],
    });
  }
  if (t === 'std') {
    const { E, G, K, L } = stdPair(level, k), back = rnd(0, 1), two = back ? [G, E] : [E, G], [nE, nG] = back ? ['השנייה', 'הראשונה'] : NTH;
    return choT({
      prompt: `${HOW_MANY}\n${both(...two)}`, ...fixed(SPECIAL_OPTS, k), check: { std: two.map(eq) },
      hints: [`באיזה מספר אפשר לכפול את המשוואה ${nE}, כדי שהאיבר עם $x$ יהיה כמו במשוואה ${nG}?`, `כופלים את המשוואה ${nE} ב־$${neg(K)}$, ומשווים אותה למשוואה ${nG}:\n$${eq(L)}$`],
      solution: [{ t: `כופלים את שני האגפים של המשוואה ${nE} ב־$${neg(K)}$:` }, { m: eq(L) }, ...(k === 2 ? [{ t: `זו בדיוק המשוואה ${nG}. לכן כל זוג שמתאים למשוואה אחת מתאים גם לשנייה, ויש אינסוף פתרונות.` }] : [{ t: `מחסרים ממנה את המשוואה ${nG}:` }, { svg: colPic(plainRow(L), plainRow(G), '-') }, { t: k === 1 ? 'שתי האותיות נעלמו, ונשאר שוויון לא נכון. לכן אין אף זוג שמתאים לשתי המשוואות, ואין פתרון.' : 'רק $x$ נעלם. מהמשוואה שנשארה מוצאים את $y$, ואחר כך מוצאים את $x$. לכן יש פתרון אחד.' }])],
    });
  }
  if (t === 'pickEq') { // איזו משוואה לצרף
    const { E, K, L } = stdPair(3, 2), want = rnd(1, 2), none = { ...L, c: pick([L.c + 1, L.c - 1, L.c + 4, E.c === L.c ? L.c + 2 : E.c].filter(c => c)) }, one = { ...L, b: -L.b }, one2 = { a: E.a, b: E.b + (E.b === -1 ? 2 : 1), c: L.c }, W = [want === 1 ? L : none, one, one2].map(eq), good = want === 1 ? none : L;
    return cho({
      prompt: `איזו משוואה צריך לצרף למשוואה הזו, כדי שלמערכת ${want === 1 ? 'לא יהיה פתרון' : 'יהיו אינסוף פתרונות'}?\n$${eq(E)}$`, ...choose(eq(good), W), check: { pickEq: [eq(E), want] },
      hints: [want === 1 ? 'אין פתרון כשהאגפים השמאליים שווים, אבל האגפים הימניים שונים.' : 'יש אינסוף פתרונות כששתי המשוואות הן בעצם אותה משוואה.', `אולי כפלו קודם את המשוואה במספר. למשל, כופלים אותה ב־$${neg(K)}$:\n$${eq(L)}$`],
      solution: [{ t: `כופלים את המשוואה ב־$${neg(K)}$:` }, { m: eq(L) }, { t: want === 1 ? 'מחפשים משוואה עם אותו אגף שמאלי, ועם מספר אחר באגף ימין. שתי המשוואות האלה לא יכולות להתקיים ביחד:' : 'זו אותה משוואה בכתיבה אחרת. כל זוג שמתאים לאחת מהן מתאים גם לשנייה:' }, { m: eq(good) }],
    });
  }
  // מה הערך של k, כשיודעים כמה פתרונות יש
  const none = rnd(0, 1);
  if (none && rnd(0, 1)) {
    const a = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]), [b, c] = shuffle([-9, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]), top = lineEq({ a, b, rev: b > 0 && !!rnd(0, 1) });
    return num({
      prompt: `${IS_K} למערכת המשוואות הזו אין פתרון:\n$${eq(top)}$\n$y = kx ${sg(c)} ${abs(c)}$\nמה הערך של $k$?`, answer: a, label: 'k =', labelDir: 'ltr', noMinus: false, check: { findK: 'solo' },
      known: [{ v: b, msg: 'זה המספר שבלי x. צריך להשוות את השיפועים, המספרים שכופלים ב־x.' }, { v: -a, msg: 'השיפועים צריכים להיות שווים, עם אותו סימן.' }],
      hints: ['כשאין פתרון, הישרים של שתי המשוואות מקבילים.', 'לישרים מקבילים יש אותו שיפוע. מה השיפוע של הישר הראשון?'],
      solution: [{ t: `כשאין פתרון, הישרים מקבילים, ולכן יש להם אותו שיפוע. השיפוע של הישר הראשון הוא $${a}$, ולכן:` }, { m: `k = ${a}` }],
    });
  }
  let q; do q = stdPair(3, none ? 1 : 2); while (abs(q.K) === 1);
  const { E, G, K, L } = q, where = none ? 'b' : pick(['b', 'c']), a = L[where], Gk = where === 'c' ? `${left(G)} = k` : `${term(G.a, 'x')} + ky = ${G.c}`;
  return num({
    prompt: `${IS_K} למערכת המשוואות הזו ${none ? 'אין פתרון' : 'יש אינסוף פתרונות'}:\n$${eq(E)}$\n$${Gk}$\nמה הערך של $k$?`, answer: a, label: 'k =', labelDir: 'ltr', noMinus: false, check: { findK: where },
    known: [{ v: E[where], msg: 'זה המספר במשוואה הראשונה. בדקו בכמה כפלו את המשוואה.' }, { v: -a, msg: 'המספר נכון, אבל בדקו את הסימן.' }],
    hints: [`מסתכלים על האיברים עם $x$. בכמה צריך לכפול את המשוואה הראשונה כדי לקבל $${term(G.a, 'x')}$?`, `כופלים את המשוואה הראשונה ב־$${neg(K)}$:\n$${eq(L)}$`],
    solution: [{ t: `כדי שיהיה $${term(G.a, 'x')}$ גם במשוואה הראשונה, כופלים אותה ב־$${neg(K)}$:` }, { m: eq(L) }, { t: none ? 'כשאין פתרון, האגפים השמאליים שווים והאגפים הימניים שונים. לכן:' : 'כשיש אינסוף פתרונות, שתי המשוואות הן אותה משוואה. לכן:' }, { m: `k = ${a}` }],
  });
}

/* ======================================================================
   שלב 8 · בעיות מילוליות
   ====================================================================== */
const some = (n, one, many) => (n === 1 ? one : n === 2 ? `${/ אחת$/.test(one) ? 'שתי' : 'שני'} ${many}` : `$${n}$ ${many}`); // מחברת אחת, שתי מחברות, 3 מחברות
// סיפור: שתי משוואות E ו־G, והזוג p.  tell: הסיפור, let: מה מסמנות האותיות, about: על מה כל משוואה, how: איך כותבים את המשוואה השנייה,
// bad: טעויות נפוצות במשוואה השנייה, q ו־u: שאלה על מספר אחד, והיחידות שלו, say: התשובה במילים, all: שתי התשובות במשפט אחד
const differ = (a, b) => { for (;;) { const p = [rnd(...a), rnd(...b)]; if (p[0] !== p[1]) return p; } }; // שני מספרים שונים. כשהם שווים, גם משוואה לא נכונה יכולה להתאים להם
const total = (c, d, p, o) => ({ p, E: C(1, 1, p), G: C(c, d, p), bad: [{ a: d, b: c, c: c * p[0] + d * p[1] }, { a: 1, b: 1, c: c * p[0] + d * p[1] }, { a: c, b: d, c: p[0] + p[1] }], ...o });
const STORIES = {
  tickets() {
    const p = differ([4, 12], [2, 6]), [c, d] = pick([[20, 35], [25, 40], [30, 45], [30, 50], [40, 60]]);
    return total(c, d, p, {
      tell: `קנו $${p[0] + p[1]}$ כרטיסים לגן החיות, לילדים ולמבוגרים. כרטיס לילד עולה $${c}$ ₪, וכרטיס למבוגר עולה $${d}$ ₪. כל הכרטיסים ביחד עלו $${c * p[0] + d * p[1]}$ ₪.`, let: ['מספר הכרטיסים לילדים', 'מספר הכרטיסים למבוגרים'], about: ['מספר הכרטיסים', 'המחיר שלהם'],
      how: `המחיר של $x$ כרטיסים לילדים הוא $${c}x$, והמחיר של $y$ כרטיסים למבוגרים הוא $${d}y$.`, q: ['כמה כרטיסים לילדים קנו?', 'כמה כרטיסים למבוגרים קנו?'], u: ['כרטיסים', 'כרטיסים'], say: [n => `קנו $${n}$ כרטיסים לילדים`, n => `קנו $${n}$ כרטיסים למבוגרים`], all: `קנו $${p[0]}$ כרטיסים לילדים ו־$${p[1]}$ כרטיסים למבוגרים`,
    });
  },
  coins() {
    const p = differ([3, 14], [2, 10]), w = kid();
    return total(2, 5, p, {
      tell: `בקופה של ${w.n} יש $${p[0] + p[1]}$ מטבעות, רק של $2$ ₪ ושל $5$ ₪. ביחד יש בקופה $${2 * p[0] + 5 * p[1]}$ ₪.`, let: ['מספר המטבעות של $2$ ₪', 'מספר המטבעות של $5$ ₪'], about: ['מספר המטבעות', 'הסכום שלהם בשקלים'],
      how: 'הסכום של $x$ מטבעות של $2$ ₪ הוא $2x$, והסכום של $y$ מטבעות של $5$ ₪ הוא $5y$.', q: ['כמה מטבעות של $2$ ₪ יש בקופה?', 'כמה מטבעות של $5$ ₪ יש בקופה?'], u: ['מטבעות', 'מטבעות'], say: [n => `מספר המטבעות של $2$ ₪ הוא $${n}$`, n => `מספר המטבעות של $5$ ₪ הוא $${n}$`], all: `בקופה יש $${p[0]}$ מטבעות של $2$ ₪ ו־$${p[1]}$ מטבעות של $5$ ₪`,
    });
  },
  wheels() {
    const p = differ([6, 25], [3, 12]);
    return total(4, 2, p, {
      tell: `בחניון יש $${p[0] + p[1]}$ כלי רכב, רק מכוניות ואופנועים. לכל מכונית יש $4$ גלגלים, ולכל אופנוע יש $2$ גלגלים. ביחד יש להם $${4 * p[0] + 2 * p[1]}$ גלגלים.`, let: ['מספר המכוניות', 'מספר האופנועים'], about: ['מספר כלי הרכב', 'מספר הגלגלים'],
      how: 'ל־$x$ מכוניות יש $4x$ גלגלים, ול־$y$ אופנועים יש $2y$ גלגלים.', q: ['כמה מכוניות יש בחניון?', 'כמה אופנועים יש בחניון?'], u: ['מכוניות', 'אופנועים'], say: [n => `בחניון יש $${n}$ מכוניות`, n => `בחניון יש $${n}$ אופנועים`], all: `בחניון יש $${p[0]}$ מכוניות ו־$${p[1]}$ אופנועים`,
    });
  },
  baskets() {
    const p = differ([4, 9], [2, 6]), w = kid();
    return total(2, 3, p, {
      tell: `במשחק כדורסל ${w.n} ${g(w, 'קלע', 'קלעה')} $${p[0] + p[1]}$ סלים, רק של $2$ נקודות ושל $3$ נקודות. ביחד ${g(w, 'הוא צבר', 'היא צברה')} $${2 * p[0] + 3 * p[1]}$ נקודות.`, let: ['מספר הסלים של $2$ נקודות', 'מספר הסלים של $3$ נקודות'], about: ['מספר הסלים', 'מספר הנקודות'],
      how: 'על $x$ סלים של $2$ נקודות מקבלים $2x$ נקודות, ועל $y$ סלים של $3$ נקודות מקבלים $3y$ נקודות.', q: [`כמה סלים של $2$ נקודות ${g(w, 'הוא קלע', 'היא קלעה')}?`, `כמה סלים של $3$ נקודות ${g(w, 'הוא קלע', 'היא קלעה')}?`], u: ['סלים', 'סלים'], say: [n => `מספר הסלים של $2$ נקודות הוא $${n}$`, n => `מספר הסלים של $3$ נקודות הוא $${n}$`], all: `${w.n} ${g(w, 'קלע', 'קלעה')} $${p[0]}$ סלים של $2$ נקודות ו־$${p[1]}$ סלים של $3$ נקודות`,
    });
  },
  tables() {
    const p = differ([4, 12], [3, 10]), [c, d] = pick([[4, 6], [2, 4], [4, 8]]);
    return total(c, d, p, {
      tell: `במסעדה יש $${p[0] + p[1]}$ שולחנות. ליד כל שולחן קטן יש $${c}$ כיסאות, וליד כל שולחן גדול יש $${d}$ כיסאות. ביחד יש במסעדה $${c * p[0] + d * p[1]}$ כיסאות.`, let: ['מספר השולחנות הקטנים', 'מספר השולחנות הגדולים'], about: ['מספר השולחנות', 'מספר הכיסאות'],
      how: `ליד $x$ שולחנות קטנים יש $${c}x$ כיסאות, וליד $y$ שולחנות גדולים יש $${d}y$ כיסאות.`, q: ['כמה שולחנות קטנים יש במסעדה?', 'כמה שולחנות גדולים יש במסעדה?'], u: ['שולחנות', 'שולחנות'], say: [n => `במסעדה יש $${n}$ שולחנות קטנים`, n => `במסעדה יש $${n}$ שולחנות גדולים`], all: `במסעדה יש $${p[0]}$ שולחנות קטנים ו־$${p[1]}$ שולחנות גדולים`,
    });
  },
  // שתי קניות. באותו מספר של עטים: מספיק לחסר. אחרת: קודם כופלים
  shop(level) {
    const T = pick([{ one: ['מחברת אחת', 'עט אחד'], many: ['מחברות', 'עטים'], the: ['מחברת', 'עט'], x: [5, 9], y: [2, 6] }, { one: ['מנת פלאפל אחת', 'מיץ אחד'], many: ['מנות פלאפל', 'מיצים'], the: ['מנת פלאפל', 'מיץ'], x: [18, 25], y: [6, 10] }, { one: ['כדור אחד', 'משרוקית אחת'], many: ['כדורים', 'משרוקיות'], the: ['כדור', 'משרוקית'], x: [20, 35], y: [6, 12] }]);
    for (;;) {
      const p = differ(T.x, T.y), [a, b, c, d] = [rnd(1, 5), rnd(1, 4), rnd(1, 5), rnd(1, 4)], E = C(a, b, p), G = C(c, d, p), buy = (m, n, s) => `${some(m, T.one[0], T.many[0])} ו${n > 2 ? '־' : ''}${some(n, T.one[1], T.many[1])} עולים ביחד $${s}$ ₪.`;
      if (!cross(E, G) || E.c === G.c || a + b < 3 || c + d < 3 || (level < 3 ? b !== d : b === d || a === c)) continue;
      return {
        p, E, G, bad: [{ a: d, b: c, c: G.c }, { a: 1, b: 1, c: G.c }, { a: c, b: d, c: E.c }], tell: `${buy(a, b, E.c)}\n${buy(c, d, G.c)}`, let: T.the.map(s => `המחיר של ${s}, בשקלים`), about: ['הקנייה הראשונה', 'הקנייה השנייה'],
        how: `המחיר של ${some(c, T.one[0], T.many[0])} הוא $${term(c, 'x')}$, והמחיר של ${some(d, T.one[1], T.many[1])} הוא $${term(d, 'y')}$.`, q: T.the.map(s => `כמה שקלים עולה ${s}?`), u: ['₪', '₪'], say: T.the.map(s => n => `המחיר של ${s} הוא $${n}$ ₪`),
      };
    }
  },
  numbers() {
    const y = rnd(3, 20), x = y + rnd(2, 15), p = [x, y];
    return {
      p, E: C(1, 1, p), G: C(1, -1, p), bad: [{ a: 1, b: -1, c: x + y }, { v: 'x', m: x - y, n: 0 }, { a: -1, b: 1, c: x - y, flip: true }], tell: `הסכום של שני מספרים הוא $${x + y}$, וההפרש ביניהם הוא $${x - y}$.`, let: ['המספר הגדול', 'המספר הקטן'], about: ['הסכום', 'ההפרש'],
      how: 'כדי לקבל את ההפרש, מחסרים מהמספר הגדול, $x$, את המספר הקטן, $y$.', q: ['מה המספר הגדול?', 'מה המספר הקטן?'], u: ['', ''], say: [n => `המספר הגדול הוא $${n}$`, n => `המספר הקטן הוא $${n}$`],
    };
  },
  cards() {
    const A = kid(); let B; do B = kid(); while (B.n === A.n);
    const x = rnd(8, 25), d = rnd(3, 12), p = [x, x + d];
    return {
      p, E: C(1, 1, p), G: { v: 'y', m: 1, n: d }, bad: [{ v: 'x', m: 1, n: d }, { v: 'y', m: d, n: 0 }, { a: 1, b: 1, c: d }], tell: `ל${A.n} ול${B.n} יש ביחד $${2 * x + d}$ קלפים. ל${B.n} יש $${d}$ קלפים יותר מאשר ל${A.n}.`, let: [`מספר הקלפים של ${A.n}`, `מספר הקלפים של ${B.n}`], about: ['כל הקלפים ביחד', 'ההפרש'],
      how: `ל${B.n} יש יותר קלפים. לכן מוסיפים $${d}$ למספר הקלפים של ${A.n}, $x$, ומקבלים את $y$.`, q: [`כמה קלפים יש ל${A.n}?`, `כמה קלפים יש ל${B.n}?`], u: ['קלפים', 'קלפים'], say: [n => `ל${A.n} יש $${n}$ קלפים`, n => `ל${B.n} יש $${n}$ קלפים`],
    };
  },
  ages() {
    const A = kid(), m = rnd(3, 5), x = m === 5 ? rnd(6, 8) : m === 4 ? rnd(7, 11) : rnd(10, 15), p = [x, m * x], par = pick([['אימא', 'מבוגרת'], ['אבא', 'מבוגר']]);
    return {
      p, E: C(1, 1, p), G: { v: 'y', m, n: 0 }, bad: [{ v: 'x', m, n: 0 }, { v: 'y', m: 1, n: m }, { a: 1, b: 1, c: m }], tell: `${par[0]} של ${A.n} ${par[1]} ${g(A, 'ממנו', 'ממנה')} פי $${m}$. סכום שני הגילים הוא $${x + m * x}$.`, let: [`הגיל של ${A.n}`, `הגיל של ${par[0]}`], about: ['סכום הגילים', 'ההשוואה בין הגילים'],
      how: `כופלים ב־$${m}$ את הגיל של ${A.n}, $x$, ומקבלים את הגיל של ${par[0]}, $y$.`, q: [`${g(A, 'בן', 'בת')} כמה ${A.n}?`, `${g({ f: par[0] === 'אימא' }, 'בן', 'בת')} כמה ${par[0]} של ${A.n}?`], u: ['', ''], say: [n => `${A.n} ${g(A, 'בן', 'בת')} $${n}$`, n => `${par[0]} ${g({ f: par[0] === 'אימא' }, 'בן', 'בת')} $${n}$`],
    };
  },
  rect() {
    const y = rnd(3, 12), d = rnd(2, 8), p = [y + d, y];
    return {
      p, E: C(2, 2, p), G: { v: 'x', m: 1, n: d }, bad: [{ v: 'y', m: 1, n: d }, { v: 'x', m: d, n: 0 }, { a: 1, b: 1, c: d }], tell: `ההיקף של מלבן, כלומר הסכום של ארבע הצלעות שלו, הוא $${2 * (p[0] + y)}$ ס״מ. האורך של המלבן גדול ב־$${d}$ ס״מ מהרוחב שלו.`, let: ['האורך של המלבן, בס״מ', 'הרוחב של המלבן, בס״מ'], about: ['ההיקף', 'ההפרש בין האורך לרוחב'],
      how: `האורך גדול יותר. לכן מוסיפים $${d}$ לרוחב, $y$, ומקבלים את האורך, $x$.`, q: ['מה האורך של המלבן?', 'מה הרוחב של המלבן?'], u: ['ס״מ', 'ס״מ'], say: [n => `האורך של המלבן הוא $${n}$ ס״מ`, n => `הרוחב של המלבן הוא $${n}$ ס״מ`],
    };
  },
};
// בוחרים דרך: הצבה כשאות אחת כבר לבד, חיבור או חיסור כשאות נעלמת, בידוד כשיש אות בלי מספר, ואחרת כופלים קודם
function solveAny(E, G, p) {
  if (E.v) return bySubst(E, G, p, 0);
  if (G.v) return bySubst(G, E, p, 1);
  for (const op of ['+', '-']) if (gone(E, G, op)) return byCombine(E, G, op, p);
  const ways = [[E, G, 0], [G, E, 1]].flatMap(([A, B, i]) => ['x', 'y'].filter(v => coef(A, v) === 1).map(v => ({ A, B, i, v, q: putIn(isolate(A, v).S, B) }))).sort((a, b) => (a.q.A < 0) - (b.q.A < 0) || abs(a.q.A) - abs(b.q.A));
  if (ways.length) { const { A, B, i, v } = ways[0]; return byIsolate(A, B, p, i, v); }
  const v = ['x', 'y'].map(l => [l, scaleBy(E, G, l)]).sort((a, b) => a[1].ks[0] * a[1].ks[1] - b[1].ks[0] * b[1].ks[1])[0][1];
  return byScale(E, G, v.ks, v.op, p);
}
const letters = S => `$x$ הוא ${S.let[0]}, ו־$y$ הוא ${S.let[1]}.`;
function words(level, ctx = {}) {
  const t = kind(ctx, 'words', level === 1 ? ['second', 'full', 'eqs', 'full'] : level === 2 ? ['full', 'eqs', 'full', 'second'] : ['num', 'full', 'num', 'eqs']);
  const S = STORIES[kind(ctx, 'story', level === 1 ? ['numbers', 'cards', 'ages', 'coins', 'baskets'] : level === 2 ? ['tickets', 'coins', 'wheels', 'baskets', 'tables', 'shop', 'rect'] : ['tickets', 'shop', 'wheels', 'tables', 'shop', 'coins', 'rect'])](level), { E, G, p } = S;
  const each = 'מחפשים בסיפור שני דברים שיודעים, וכותבים משוואה על כל אחד מהם.', facts = `משוואה אחת היא על ${S.about[0]}, והשנייה על ${S.about[1]}.`;
  if (t === 'second') { // מה המשוואה השנייה
    return cho({
      prompt: `${S.tell}\n${letters(S)}\nהמשוואה הראשונה היא על ${S.about[0]}:\n$${eq(E)}$\nאיזו משוואה מתאימה גם היא לסיפור?`, ...choose(eq(G), S.bad.map(eq)), check: { second: eq(E) },
      hints: [`המשוואה הראשונה היא על ${S.about[0]}. המשוואה השנייה צריכה להיות על ${S.about[1]}.`, S.how],
      solution: [{ t: `המשוואה השנייה היא על ${S.about[1]}. ${S.how}` }, { t: 'המשוואה היא:' }, { m: eq(G) }],
    });
  }
  if (t === 'eqs') { // אילו שתי משוואות
    const swap = !G.v && S.E.b === 1 && S.E.a === 1 ? [{ ...E, c: G.c }, { ...G, c: E.c }] : [E, S.bad[2]], W = [[E, S.bad[0]], [E, S.bad[1]], swap].map(l => both(...l));
    return choT({
      prompt: `${S.tell}\n${letters(S)}\nאילו שתי משוואות מתאימות לסיפור?`, ...choose(both(E, G), W), check: { eqs: 1 },
      hints: [`${each} ${facts}`, S.how],
      solution: [{ t: `המשוואה הראשונה היא על ${S.about[0]}:` }, { m: eq(E) }, { t: `המשוואה השנייה היא על ${S.about[1]}. ${S.how} המשוואה היא:` }, { m: eq(G) }],
    });
  }
  const write = [{ t: `כותבים משוואה על ${S.about[0]}, ומשוואה על ${S.about[1]}:` }, { m: eq(E) }, { m: eq(G) }], steps = solveAny(E, G, p);
  if (t === 'num') { // שואלים רק על מספר אחד, והילד בוחר את האותיות
    const i = rnd(0, 1), plainLet = j => S.let[j].replace(/\$|, ב(שקלים|ס״מ)$/g, '');
    return num({
      prompt: `${S.tell}\n${S.q[i]}`, answer: p[i], suffix: S.u[i], check: { num: i },
      known: [{ v: p[1 - i], msg: `מצאתם את ${plainLet(1 - i)}, אבל השאלה היא על ${plainLet(i)}.` }],
      hints: [`בוחרים אותיות לשני המספרים שלא יודעים. למשל, ${letters(S)}`, `${facts} המשוואות הן:\n$${eq(E)}$\n$${eq(G)}$`],
      solution: [{ t: `בוחרים אותיות: ${letters(S)}` }, ...write, ...steps, { t: `${S.say[i](p[i])}.` }],
    });
  }
  return pairQ({
    prompt: `${S.tell}\n${letters(S)}\nמצאו את $x$ ואת $y$.`, answer: p, boxes: { layout: 'eqs', noMinus: true }, check: { story: 1 }, explain: tell(E, G, p),
    hints: [`${each} ${facts}`, `המשוואות הן:\n$${eq(E)}$\n$${eq(G)}$`],
    solution: [...write, ...steps, { t: `כלומר, ${S.all || `${S.say[0](p[0])}, ו${S.say[1](p[1])}`}.` }],
  });
}

/* ======================================================================
   הסברים כתובים
   ====================================================================== */
const FIT_LESSON = [
  { t: 'במשוואה הזו יש שתי אותיות:' },
  { m: '5x + 2y = 7' },
  { t: 'לכן צריך שני מספרים: אחד במקום $x$, ואחד במקום $y$. כותבים אותם ביחד בסוגריים, קודם את $x$ ואחריו את $y$, וקוראים להם **זוג**.' },
  { t: 'כשרוצים לבדוק אם זוג מתאים למשוואה, מציבים בה את שני המספרים, ובודקים אם יוצא המספר שבאגף ימין. למשל, בסרטון בודקים את הזוג $(3, -4)$. מציבים $3$ במקום $x$ ו־$-4$ במקום $y$:' },
  { svg: swapCards(['5', '*', 'x', '+', '2', '*', 'y'], { x: 3, y: -4 }) },
  { m: '5 * 3 + 2 * (-4) = 7' },
  { t: 'יצא $7$, וזה בדיוק המספר שבאגף ימין. לכן הזוג $(3, -4)$ **מתאים** למשוואה.' },
  { t: 'הוא לא היחיד: גם הזוג $(1, 1)$ מתאים, וגם הזוג $(-1, 6)$. למשוואה אחת עם שתי אותיות מתאימים הרבה זוגות.' },
  { h: 'שתי משוואות ביחד' },
  { t: 'עכשיו מחפשים זוג אחד שמתאים לשתי משוואות:' },
  { m: 'x + y = 7' },
  { m: 'x - y = 3' },
  { t: 'נבדוק את הזוג $(4, 3)$. מציבים $4$ במקום $x$ ו־$3$ במקום $y$, קודם במשוואה הראשונה ואחר כך בשנייה:' },
  { m: '4 + 3 = 7' },
  { m: '4 - 3 = 1' },
  { t: 'למשוואה הראשונה הזוג מתאים. אבל במשוואה השנייה יצא $1$ ולא $3$, ולכן הוא לא מתאים לשתיהן.' },
  { t: 'עכשיו נבדוק את הזוג $(5, 2)$ באותה דרך:' },
  { m: '5 + 2 = 7' },
  { m: '5 - 2 = 3' },
  { t: 'הזוג $(5, 2)$ מתאים לשתי המשוואות.' },
  { t: 'לשתי משוואות ביחד קוראים **מערכת משוואות**. הזוג שמתאים לשתיהן הוא **הפתרון** של המערכת.' },
];
const GRAPH_LESSON = [
  { t: 'כל משוואה כזו היא ישר במערכת צירים, וכל נקודה על הישר מתאימה למשוואה שלו. לכן, כשרוצים למצוא זוג שמתאים לשתי משוואות, מציירים את שני הישרים ומחפשים נקודה שנמצאת על שניהם.' },
  { t: 'למשל, אלה המשוואות שבסרטון:' },
  { m: 'y = 3x - 6' },
  { m: 'y = -x + 6' },
  { svg: plane({ x: [-2, 7], y: [-7, 7], cw: 40, ch: 24, lines: [{ m: 3, b: -6, tag: 'y = 3x - 6', near: 1.2 }, { m: -1, b: 6, cls: 'alt', tag: 'y = -x + 6', near: 1.4 }], points: [spot(3, 3, pt(3, 3))], aria: 'שני ישרים שנפגשים בנקודה (3, 3)' }) },
  { t: 'הנקודה $(3, 3)$ נמצאת על שני הישרים, ולכן היא מתאימה לשתי המשוואות. זה הפתרון של מערכת המשוואות.' },
  { t: 'בציור אפשר לטעות קצת, ולכן כדאי לבדוק. מציבים $3$ במקום $x$ ו־$3$ במקום $y$, קודם במשוואה הראשונה ואחר כך בשנייה:' },
  { m: '3 = 3 * 3 - 6' },
  { m: '3 = -3 + 6' },
  { t: 'שני השוויונות נכונים, ולכן הפתרון נכון.' },
  { h: 'כש־$y$ לא לבד' },
  { t: 'לפעמים $y$ לא נמצא לבד באגף אחד. גם משוואה כזו היא ישר. למשל:' },
  { m: 'x + 2y = 4' },
  { t: 'כדי לצייר ישר צריך שתי נקודות, והכי קל למצוא אותן כשמציבים $0$.' },
  { t: 'כשמציבים $0$ במקום $x$, מקבלים:' },
  { m: '2y = 4' },
  { m: 'y = 2' },
  { t: 'לכן הישר עובר דרך הנקודה $(0, 2)$.' },
  { t: 'כשמציבים $0$ במקום $y$, מקבלים:' },
  { m: 'x = 4' },
  { t: 'לכן הישר עובר גם דרך הנקודה $(4, 0)$. מסמנים את שתי הנקודות, ומעבירים דרכן ישר:' },
  { svg: plane({ x: [-3, 6], y: [-2, 4], lines: [line(lineOf({ a: 1, b: 2, c: 4 }))], points: [spot(0, 2, pt(0, 2)), spot(4, 0, pt(4, 0))], aria: 'הישר של המשוואה x + 2y = 4' }) },
];
const S1 = { v: 'y', m: 2, n: 1 }, G1 = { a: 3, b: 1, c: 16 }, S2 = { v: 'y', m: 1, n: 3 }, G2 = { a: 4, b: 2, c: 18 }, S3 = { v: 'y', m: 4, n: -17.5 }, G3 = { a: 2, b: 1, c: 6.5, flip: true };
const sysLines = (...Es) => Es.map(E => ({ m: eq(E) }));
const withPic = (l, S, E) => { const { one, c } = putIn(S, E); return l.map(b => (b.m === `${one} = ${c}` ? { svg: subPic(S, E) } : b)); }; // ההצבה בציור, במקום השורה שלה
const SUBST_LESSON = [
  { t: 'כשבאחת המשוואות אות אחת כבר לבד, קל למצוא את הפתרון. לוקחים את הביטוי ששווה לאות הזו, וכותבים אותו במקומה במשוואה השנייה. כך נשארת רק אות אחת. למשל:' },
  ...sysLines(S1, G1), ...withPic(bySubst(S1, G1, [3, 7], 0), S1, G1),
  { t: 'לדרך הזו קוראים **שיטת ההצבה**.' },
  { h: 'כשצריך סוגריים' },
  { t: 'לפעמים כתוב מספר ליד האות שמציבים במקומה. למשל, במשוואה השנייה כאן כתוב $2y$:' },
  ...sysLines(S2, G2), { t: 'המספר $2$ כופל את כל מה שמציבים במקום $y$, ולכן כותבים את הביטוי בתוך סוגריים. מציבים $x + 3$ במקום $y$:' }, ...withPic(reduce(putIn(S2, G2)), S2, G2), ...solve1(6, 6, 18, 'x'), ...backTo(S2, [2, 5], ' במשוואה הראשונה'),
  { t: DONE }, { m: pt(2, 5) },
  { t: 'בסרטון פותרים באותה דרך את שתי המשוואות האלה:' },
  ...sysLines(S3, G3), { t: 'הפתרון שלהן הוא הזוג $(4, -1.5)$.' },
  { h: 'כשאותה אות לבד בשתי המשוואות' },
  { t: 'לפעמים אותה אות כבר לבד בשתי המשוואות. למשל:' },
  { m: 'y = 3x - 4' },
  { m: 'y = x + 2' },
  { t: '$y$ שווה גם לביטוי שבמשוואה הראשונה וגם לביטוי שבמשוואה השנייה. לכן שני הביטויים שווים:' },
  { m: '3x - 4 = x + 2' },
  { t: 'מחסרים $x$ משני האגפים:' },
  { m: '2x - 4 = 2' },
  { t: 'מוסיפים $4$ לשני האגפים:' },
  { m: '2x = 6' },
  { t: 'מחלקים את שני האגפים ב־$2$:' },
  { m: 'x = 3' },
  ...backTo({ v: 'y', m: 1, n: 2 }, [3, 5], ' במשוואה השנייה'),
  { t: DONE }, { m: pt(3, 5) },
];
const E4 = { a: -1, b: 1, c: 5, flip: true }, G4 = { a: 9, b: 3, c: 15 }, E5 = { a: 1, b: -4, c: 5 }, E6 = { a: 2, b: -1, c: 7 };
const ISOLATE_LESSON = [
  { t: 'לפעמים אף אות לא נמצאת לבד. אז קודם מבודדים אחת מהן, כלומר משאירים אותה לבד באגף אחד, ורק אחר כך מציבים. למשל, אלה המשוואות שבסרטון:' },
  ...sysLines(E4, G4), ...withPic(byIsolate(E4, G4, [0, 5], 0, 'y'), isolate(E4, 'y').S, G4),
  { t: 'שימו לב: $x$ יצא $0$. גם $0$ הוא מספר, ולכן זה פתרון רגיל.' },
  { h: 'איזו אות מבודדים?' },
  { t: 'הכי קל לבודד אות שלא כתוב לידה מספר, כי אז לא צריך לחלק. למשל, במשוואה הזו לא כתוב מספר ליד $x$, ולכן מבודדים את $x$:' },
  { m: eq(E5) }, ...isolate(E5, 'x').steps,
  { h: 'כשיש מינוס לפני האות' },
  { t: 'לפעמים כתוב מינוס לפני האות שרוצים לבודד. למשל, נבודד את $y$ במשוואה הזו:' },
  { m: eq(E6) }, ...isolate(E6, 'y').steps,
  { t: 'כשמחלקים ב־$(-1)$, הסימן של כל האיברים מתהפך: $7$ הפך ל־$-7$, ו־$-2x$ הפך ל־$2x$.' },
];
const E7 = { a: 3, b: 4, c: 2.5 }, G7 = { a: 5, b: -4, c: 25.5 }, E8 = { a: 5, b: 2, c: 19 }, G8 = { a: 3, b: 2, c: 13 };
const COMBINE_LESSON = [
  { t: 'לפעמים אפשר למצוא את הפתרון בלי לבודד אף אות. למשל, אלה המשוואות שבסרטון:' },
  ...sysLines(E7, G7),
  { t: 'במשוואה הראשונה כתוב $4y$, ובשנייה כתוב $-4y$. הסכום שלהם הוא $0$. לכן, אם מחברים את שתי המשוואות, נשאר רק $x$.' }, ...byCombine(E7, G7, '+', [3.5, -2]),
  { t: 'למה מותר לחבר משוואות? כי שני האגפים של משוואה שווים זה לזה. כשמוסיפים אותם לשני האגפים של משוואה אחרת, מוסיפים לשניהם אותו מספר, ולכן השוויון נשאר נכון.' },
  { h: 'מתי מחסרים?' },
  { t: 'כשליד אחת האותיות כתוב אותו מספר בשתי המשוואות, מחסרים. למשל, כאן כתוב $2y$ בשתי המשוואות. אם מחסרים $2y$ מ־$2y$, מקבלים $0$:' },
  ...sysLines(E8, G8), ...byCombine(E8, G8, '-', [3, 2]),
];
const E9 = { a: 5, b: -10, c: 15 }, G9 = { a: 3, b: -2, c: 3 }, E10 = { a: 2, b: 3, c: 12 }, G10 = { a: 5, b: 2, c: 19 };
const SCALE_LESSON = [
  { t: 'לפעמים אף אות לא נעלמת, לא כשמחברים ולא כשמחסרים. למשל, אלה המשוואות שבסרטון:' },
  ...sysLines(E9, G9),
  { t: 'במשוואה הראשונה כתוב $-10y$, ובשנייה כתוב $-2y$. אם כופלים את המשוואה השנייה ב־$(-5)$, מקבלים בה $10y$. הסכום של $-10y$ ו־$10y$ הוא $0$, ולכן אחרי הכפל אפשר לחבר. חשוב לכפול את כל האיברים, בשני האגפים.' }, ...byScale(E9, G9, [1, -5], '+', [0, -1.5]),
  { t: 'אפשר גם לכפול ב־$5$, ואז לחסר. הפתרון יוצא אותו דבר.' },
  { h: 'כופלים את שתי המשוואות' },
  { t: 'לפעמים צריך לכפול את שתי המשוואות, כל אחת במספר אחר. למשל:' },
  ...sysLines(E10, G10),
  { t: 'ליד $y$ כתובים $3$ ו־$2$. המספר $6$ מתחלק בשניהם, ולכן כופלים כך שבשתי המשוואות יהיה $6y$: את הראשונה כופלים ב־$2$, ואת השנייה ב־$3$.' }, ...byScale(E10, G10, [2, 3], '-', [3, 2]),
  { t: 'המספר שכתוב ליד אות נקרא **מקדם**. כאן כפלנו כדי שהמקדמים של $y$ יהיו שווים, ולכן קוראים לדרך הזו **השוואת מקדמים**.' },
];
const twoPic = (R, S, more) => plane({ x: [-4, 5], y: [-4, 5], cw: 30, lines: [line(R), line(S, more.same ? 'alt same' : 'alt')], ...more });
const E11 = { a: 5, b: -4, c: 1 }, G11 = { a: -10, b: 8, c: -30 }, L11 = times(E11, 2);
const E13 = { a: 1, b: 1, c: 3 }, G13 = { a: 2, b: 2, c: 6 }, L13 = times(E13, 2);
const SPECIAL_LESSON = [
  { h: 'פתרון אחד' },
  { t: 'כשהשיפועים שונים, הישרים נפגשים בנקודה אחת, ולכן יש פתרון אחד. למשל, כאן השיפועים הם $1$ ו־$-1$:' },
  { m: 'y = x + 1' }, { m: 'y = -x + 3' },
  { svg: twoPic({ a: 1, b: 1 }, { a: -1, b: 3 }, { points: [spot(1, 2, pt(1, 2))], aria: 'שני ישרים שנפגשים בנקודה אחת' }) },
  { t: 'הפתרון הוא הזוג $(1, 2)$.' },
  { h: 'אין פתרון' },
  { t: 'כשהשיפועים שווים אבל המספרים שבלי $x$ שונים, הישרים מקבילים. למשל, כאן שני השיפועים הם $2$:' },
  { m: 'y = 2x + 1' }, { m: 'y = 2x - 3' },
  { svg: twoPic({ a: 2, b: 1 }, { a: 2, b: -3 }, { aria: 'שני ישרים מקבילים' }) },
  { t: 'הישרים לא נפגשים אף פעם. לכן אין זוג שמתאים לשתי המשוואות, כלומר אין פתרון.' },
  { h: 'אינסוף פתרונות' },
  { t: 'לפעמים שתי המשוואות הן אותו ישר, רק בכתיבה אחרת. למשל, כאן כפלו את המשוואה הראשונה ב־$2$, וקיבלו את השנייה:' },
  { m: 'y = 2x + 1' }, { m: '2y = 4x + 2' },
  { svg: twoPic({ a: 2, b: 1 }, { a: 2, b: 1 }, { same: true, aria: 'שני הישרים נמצאים בדיוק באותו מקום' }) },
  { t: 'כל נקודה על הישר מתאימה לשתי המשוואות. לכן יש אינסוף פתרונות.' },
  { h: 'איך רואים את זה בלי לצייר?' },
  { t: 'פותרים כרגיל, ורואים מה נשאר. למשל, אלה המשוואות שבסרטון:' },
  ...sysLines(E11, G11), { t: 'כופלים את שני האגפים של המשוואה הראשונה ב־$2$:' }, { m: eq(L11) }, { t: 'מחברים אותה עם המשוואה השנייה:' }, { svg: colPic(L11, G11, '+') },
  { t: 'שתי האותיות נעלמו, ונשאר שוויון לא נכון: $0$ לא שווה ל־$-28$. זה לא משתנה, ולא חשוב אילו מספרים מציבים. לכן אין פתרון.' },
  { t: 'ומה קורה כששתי המשוואות הן אותו ישר? למשל:' },
  ...sysLines(E13, G13), { t: 'כופלים את שני האגפים של המשוואה הראשונה ב־$2$:' }, { m: eq(L13) }, { t: 'מחסרים ממנה את המשוואה השנייה:' }, { svg: colPic(L13, G13, '-') },
  { t: 'שוב שתי האותיות נעלמו, אבל הפעם נשאר שוויון שתמיד נכון. לכן יש אינסוף פתרונות.' },
];
const E12 = { a: 1, b: 1, c: 7 }, G12 = { a: 25, b: 40, c: 220 };
// הכרטיסים שקנו: n כרטיסים במחיר c בכל שורה, והחישוב לידם
const ticketsPic = rows => svgw(388, 14 + 50 * rows.length, rows.map(([n, c], j) => `${Array.from({ length: n }, (_, i) => `<rect class="${j ? 'ex-b' : 'ex-a'}" x="${8 + 62 * i}" y="${10 + 50 * j}" width="56" height="36" rx="7"/>${txt(36 + 62 * i, 34 + 50 * j, `${c} ₪`, 'fp-lab fp-rtl')}`).join('')}${txt(322, 35 + 50 * j, `${mt(`${n} * ${c} = ${n * c}`)}`, 'fn-n')}`).join(''), rows.map(([n, c]) => `${n} כרטיסים של ${c} ₪`).join(', ועוד '), 1.1);
const WORDS_LESSON = [
  { t: 'קנו $7$ כרטיסים לגן החיות, לילדים ולמבוגרים. כרטיס לילד עולה $25$ ₪, וכרטיס למבוגר עולה $40$ ₪. כל הכרטיסים ביחד עלו $220$ ₪. כמה כרטיסים קנו מכל סוג?' },
  { h: 'בוחרים אותיות' },
  { t: 'יש כאן שני מספרים שלא יודעים, ולכן צריך שתי אותיות: $x$ הוא מספר הכרטיסים לילדים, ו־$y$ הוא מספר הכרטיסים למבוגרים.' },
  { h: 'כותבים שתי משוואות' },
  { t: 'מסדרים בטבלה את מה שיודעים. כל כרטיס לילד עולה $25$ ₪, ולכן $x$ כרטיסים לילדים עולים $25x$ ₪. באותה דרך, $y$ כרטיסים למבוגרים עולים $40y$ ₪:' },
  { table: { head: ['', 'כמה כרטיסים', 'כמה הם עולים'], rows: [['לילדים', '$x$', '$25x$'], ['למבוגרים', '$y$', '$40y$'], ['ביחד', '$7$', '$220$']] } },
  { t: 'מכל עמודה כותבים משוואה אחת. המשוואה הראשונה היא על מספר הכרטיסים. ביחד קנו $7$ כרטיסים:' },
  { m: eq(E12) },
  { t: 'המשוואה השנייה היא על המחיר. ביחד שילמו $220$ ₪:' },
  { m: eq(G12) },
  { h: 'פותרים' },
  { t: 'אפשר לבחור כל דרך שלמדנו. כאן קל לבודד אות ולהציב.' }, ...solveAny(E12, G12, [4, 3]).slice(0, -3),
  { h: 'בודקים ועונים' },
  { t: '$x$ הוא $4$ ו־$y$ הוא $3$. כלומר, קנו $4$ כרטיסים לילדים ו־$3$ כרטיסים למבוגרים. ביחד אלה באמת $7$ כרטיסים:' },
  { svg: ticketsPic([[4, 25], [3, 40]]) },
  { t: 'גם המחיר מתאים. הכרטיסים לילדים עלו $100$ ₪, והכרטיסים למבוגרים עלו $120$ ₪:' },
  { m: '100 + 120 = 220' },
];

/* ======================================================================
   ייצוא
   ====================================================================== */
export const GEN = { fit, graph, subst, isolate: isolateQ, combine, scale, special, words };
export const TEST_PLAN = [['fit', 3], ['graph', 2], ['subst', 3], ['isolate', 3], ['combine', 2], ['combine', 3], ['scale', 2], ['scale', 3], ['special', 3], ['words', 3]];
export const artS = () => plane({ x: [-1, 7], y: [-1, 6], cw: 36, ch: 28, lines: [{ m: 1, b: 1 }, { m: -1, b: 5, cls: 'alt' }], points: [spot(2, 3, pt(2, 3))], aria: 'שני ישרים שנפגשים בנקודה (2, 3)' });

export const UNIT = {
  id: 'systems-1',
  title: 'שתי משוואות עם שני נעלמים',
  grade: 'כיתה ח׳',
  blurb: 'מחפשים זוג מספרים שמתאים לשתי משוואות ביחד: בעזרת גרף, בהצבה, ובחיבור וחיסור של משוואות. בסוף פותרים בעיות מילוליות.',
  prereq: [{ id: 'equations-1', text: 'מתקשים לפתור משוואה עם נעלם אחד? כדאי לעבור קודם על היחידה' }, { id: 'linear-1', text: 'עדיין לא ציירתם ישר לפי משוואה? כדאי לעבור קודם על היחידה' }],
  steps: [
    { title: 'זוג שמתאים לשתי המשוואות', gen: 'fit', about: 'חידה: הסכום של שני מספרים הוא $7$, וההפרש ביניהם הוא $3$. אילו מספרים אלה? כל אחד משני הרמזים הוא משוואה עם שתי אותיות, ומחפשים זוג של מספרים שמתאים לשתי המשוואות. בסרטון מתחילים ממשוואה אחת, ובודקים אם הזוג $(3, -4)$ מתאים לה:\n$5x + 2y = 7$', video: { id: 'pV70m-pZanU', title: 'פתרונות זוג סדורים של משוואות', dur: '1:29' }, lesson: FIT_LESSON },
    { title: 'פתרון בעזרת גרף', gen: 'graph', about: 'אפשר למצוא את הפתרון גם בציור. כל משוואה היא ישר, והנקודה שבה שני הישרים נפגשים מתאימה לשתי המשוואות. בסרטון מציירים שני ישרים, ומוצאים את הנקודה הזו.', video: { id: 'pcaSgNciz9w', title: 'פתירת משוואות לינאריות באמצעים גרפיים', part: 'מ־4:25 עד 8:00', dur: '3:35', start: 265, end: 480 }, lesson: GRAPH_LESSON },
    { title: 'מציבים', gen: 'subst', about: 'קשה לפתור משוואה שיש בה שתי אותיות. אבל כשאות אחת כבר לבד, אפשר לכתוב במקומה את הביטוי ששווה לה. אז נשארת רק אות אחת, ומשוואה כזו אתם כבר יודעים לפתור.', video: { id: 'FNMEFZpnjd4', title: 'דוגמא 2: פתרון מערכות על-ידי החלפה', dur: '4:06' }, lesson: SUBST_LESSON },
    { title: 'קודם מבודדים ואז מציבים', gen: 'isolate', about: 'מה עושים כשאף אות לא נמצאת לבד? קודם מבודדים אחת מהן, ואז מציבים. בסרטון עושים את זה צעד אחר צעד.', video: { id: '86PV8zbReY8', title: 'דוגמא 3: פתרון מערכות על-ידי החלפה', part: 'עד 3:19', dur: '3:19', end: 199 }, lesson: ISOLATE_LESSON },
    { title: 'מחברים או מחסרים משוואות', gen: 'combine', about: 'לפעמים אפשר לחבר את שתי המשוואות, ואות אחת פשוט נעלמת. בסרטון רואים איך זה קורה, ולמה מותר לעשות את זה.', video: { id: '-tjAH9KAIV4', title: 'פתרון מערכת משוואות על-ידי דרך השלילה', part: 'עד 5:22', dur: '5:22', end: 322 }, lesson: COMBINE_LESSON },
    { title: 'קודם כופלים', gen: 'scale', about: 'ומה אם שום אות לא נעלמת? כופלים קודם את אחת המשוואות במספר מתאים, ואז מחברים או מחסרים.', video: { id: '28OjiSqEqek', title: 'פתרון מערכות של משוואות על ידי הכפלה', part: 'מ־0:13 עד 4:21', dur: '4:08', start: 13, end: 261 }, lesson: SCALE_LESSON },
    { title: 'אין פתרון או אינסוף פתרונות', gen: 'special', about: 'שני ישרים לא תמיד נפגשים בנקודה אחת. מה קורה כשהם מקבילים, ומה קורה כשהם בעצם אותו ישר? בסרטון שתי האותיות נעלמות.', video: { id: 'YVwBiArFR_c', title: 'סוגים מיוחדים של משוואות לינאריות', part: 'מ־4:16 עד 5:28', dur: '1:12', start: 256, end: 328 }, lesson: SPECIAL_LESSON },
    { title: 'בעיות מילוליות', gen: 'words', about: 'יש סיפורים שבהם לא יודעים שני מספרים. בוחרים אות לכל מספר, וכותבים שתי משוואות.\nבסרטון משווים בין שתי תוכניות של שיעורי יוגה, ומחפשים מתי הן עולות אותו דבר. לא יודעים את מספר הפגישות, $s$, ולא את המחיר, $C$.\nבתוכנית הניסיון משלמים $12$ דולר לכל פגישה:\n$C = 12s$\nבתוכנית הבסיס משלמים $20$ דולר מראש, ועוד $8$ דולר לכל פגישה:\n$C = 20 + 8s$\nשימו לב: בדקה 5:11 נאמר בטעות "נוריד 4s". צריך להוריד $8s$, כמו שכתוב על הלוח.', video: { id: '3sZDVSwRiiA', title: 'תוכניות סופר יוגה - פתרון מערכות והחלפה', part: 'מ־2:46', dur: '5:27', start: 166 }, lesson: WORDS_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: 10, pass: 8 },
};
