// graphs.js · היחידה "מערכת צירים וגרפים" (כיתות ז׳–ח׳): נקודות ברביע הראשון ובכל הרביעים, קריאת גרפים, גרף שמספר סיפור,
// מביטוי לטבלה, מטבלה לגרף, ומה זו פונקציה.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בסרטונים ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  כפל: *.  נקודה: $(3, 2)$.
// שאלות שבהן מסמנים נקודות או ממלאים כמה תיבות: gridQ, pairQ ו־tableQ ב־helpers.js. הציור של מערכת הצירים: plane.js.

import { rnd, pick, shuffle, term } from './exercises.js';
import { plane } from './plane.js';
import { abs, r1, kind, kid, g, after, neg, sg, str, side, put, tx, pt, num, pairQ, tableQ, gridQ, cho, choT, choP, fixed, choose, txt, svgw, xyTable, stepTable } from './helpers.js';
import { eqn, val, calc, rows, lin, eqnQ, P, list, go, LET, spot, dots, S4, linePic } from './lines.js';

/* ======================================================================
   עזרים
   ====================================================================== */
const same = (p, q) => p[0] === q[0] && p[1] === q[1];
const Q1 = { x: [0, 8], y: [0, 7] }, Q4 = { x: [-5, 5], y: [-5, 5] }; // הרביע הראשון, וכל הרביעים
const isNeg = view => view.x[0] < 0;

/* ======================================================================
   שלבים 1 ו־2 · נקודות במערכת צירים
   ====================================================================== */
const ORDER = 'המספר הראשון בסוגריים הוא קואורדינטת ה־$x$, והוא אומר כמה לזוז ימינה. המספר השני הוא קואורדינטת ה־$y$, והוא אומר כמה לזוז למעלה.';
const ORDER4 = 'המספר הראשון הוא קואורדינטת ה־$x$: מספר חיובי אומר ימינה, ומספר שלילי אומר שמאלה. המספר השני הוא קואורדינטת ה־$y$: מספר חיובי אומר למעלה, ומספר שלילי אומר למטה.';
// איך מגיעים לנקודה, במילים
const goX = x => (x ? `קואורדינטת ה־$x$ היא $${x}$, ולכן זזים מראשית הצירים ${go(x, 0)}.` : 'קואורדינטת ה־$x$ היא $0$, ולכן לא זזים ימינה ולא שמאלה.');
const goY = (y, x) => (y ? `קואורדינטת ה־$y$ היא $${y}$, ולכן זזים ${x ? 'משם' : 'מראשית הצירים'} ${go(0, y)}:` : 'קואורדינטת ה־$y$ היא $0$, ולכן לא זזים למעלה ולא למטה:');

function markQ(view, [x, y]) { // מסמנים נקודה
  return gridQ({
    prompt: `סמנו את הנקודה ${P(x, y)}.`, view, pts: [[x, y]],
    hints: [`מתחילים בראשית הצירים, במקום שבו שני הצירים נפגשים. ${isNeg(view) ? ORDER4 : ORDER}`, x && y ? `כאן זזים ${go(x, 0)}, ואז ${go(0, y)}.` : `אחד המספרים הוא $0$, ולכן זזים רק ${go(x, y)}.`],
    solution: [{ t: `${goX(x)} ${goY(y, x)}` }, { svg: plane({ ...view, walk: { to: [x, y] }, points: [spot(x, y, pt(x, y))] }) }],
  });
}
// קוראים את הקואורדינטות של נקודה. others: עוד נקודות בציור
function readQ(view, [x, y], name = 'A', others = [], known = []) {
  const flat = x && y;
  return pairQ({
    prompt: `מהן הקואורדינטות של הנקודה $${name}$?`, visual: plane({ ...view, points: [spot(x, y, name), ...others], aria: 'מערכת צירים, ובה נקודות עם שמות' }), answer: [x, y], boxes: { noMinus: !isNeg(view) }, check: { read: name }, known,
    hints: [`קודם קואורדינטת ה־$x$: הולכים מהנקודה ישר ${isNeg(view) ? 'למעלה או למטה' : 'למטה'} עד ציר ה־$x$, וקוראים את המספר.`, `אחר כך קואורדינטת ה־$y$: הולכים מהנקודה ישר ${isNeg(view) ? 'הצידה' : 'שמאלה'} עד ציר ה־$y$, וקוראים את המספר.`],
    solution: [
      { t: flat ? `מהנקודה ישר אל ציר ה־$x$ מגיעים ל־$${x}$, וישר אל ציר ה־$y$ מגיעים ל־$${y}$:` : x ? `הנקודה נמצאת על ציר ה־$x$, ולכן קואורדינטת ה־$y$ שלה היא $0$. קואורדינטת ה־$x$ היא $${x}$:` : `הנקודה נמצאת על ציר ה־$y$, ולכן קואורדינטת ה־$x$ שלה היא $0$. קואורדינטת ה־$y$ היא $${y}$:` },
      { svg: plane({ ...view, points: [spot(x, y, `${name}${pt(x, y)}`)], guides: flat ? [[x, y]] : [] }) }, { m: `${name}${pt(x, y)}` },
    ],
  });
}
function whichQ(view, target, others) { // איזו מהנקודות בציור היא הנקודה הזו
  const pts = shuffle([target, ...others]), k = pts.indexOf(target), [x, y] = target;
  return cho({
    prompt: `איזו נקודה היא ${P(x, y)}?`, visual: plane({ ...view, points: pts.map((p, i) => spot(...p, LET[i])), aria: 'מערכת צירים, ובה ארבע נקודות: A, B, C ו־D' }), ...fixed(LET, k), check: { which: [x, y] },
    hints: [isNeg(view) ? ORDER4 : ORDER, `מתחילים בראשית הצירים, וזזים ${go(x, 0)}, ואז ${go(0, y)}.`],
    solution: [{ t: `${goX(x)} ${goY(y, x)}` }, { svg: plane({ ...view, walk: { to: [x, y] }, points: pts.map((p, i) => spot(...p, LET[i], i === k ? '' : 'dim')) }) }, { t: `זו הנקודה $${LET[k]}$.` }],
  });
}
function moveQ(view, from, [dx, dy]) { // יוצאים מנקודה וזזים
  const [x, y] = from, to = [x + dx, y + dy];
  return pairQ({
    prompt: `יוצאים מהנקודה ${P(x, y)} וזזים ${go(dx, dy)}. לאיזו נקודה מגיעים?`, visual: plane({ ...view, points: [spot(x, y, pt(x, y))], aria: `מערכת צירים, ובה הנקודה ${tx(pt(x, y))}` }), answer: to, boxes: { noMinus: !isNeg(view) }, check: { sum: [from, [dx, dy]] },
    known: [{ v: [x - dx, y - dy], msg: 'זזתם בכיוון ההפוך. ימינה ולמעלה המספרים גדלים, שמאלה ולמטה הם קטנים.' }, { v: [dx, dy], msg: `אלה המספרים של התנועה. צריך לצאת מהנקודה ${tx(pt(x, y))}, ולא מראשית הצירים.` }],
    hints: ['כשזזים ימינה $x$ גדל, וכשזזים שמאלה $x$ קטן. כשזזים למעלה $y$ גדל, וכשזזים למטה $y$ קטן.', `כאן $x$ מתחיל ב־$${x}$ ${dx > 0 ? 'וגדל' : 'וקטן'} ב־$${abs(dx)}$, ו־$y$ מתחיל ב־$${y}$ ${dy > 0 ? 'וגדל' : 'וקטן'} ב־$${abs(dy)}$.`],
    solution: [{ t: 'קואורדינטת ה־$x$ החדשה:' }, { m: `${x} ${sg(dx)} ${abs(dx)} = ${to[0]}` }, { t: 'קואורדינטת ה־$y$ החדשה:' }, { m: `${y} ${sg(dy)} ${abs(dy)} = ${to[1]}` }, { svg: plane({ ...view, walk: { from, to }, points: [spot(x, y, null, 'dim'), spot(...to, pt(...to))] }) }, { t: `מגיעים לנקודה ${P(...to)}.` }],
  });
}
function backQ(view, from, [dx, dy]) { // יודעים לאן הגיעו, ומחפשים מאיפה יצאו
  const [x, y] = from, to = [x + dx, y + dy];
  return pairQ({
    prompt: `יצאנו מהנקודה $A$, זזנו ${go(dx, dy)}, והגענו לנקודה ${P(...to)}. מהן הקואורדינטות של $A$?`, visual: plane({ ...view, points: [spot(...to, pt(...to))], aria: `מערכת צירים, ובה הנקודה ${tx(pt(...to))}` }), answer: from, boxes: { noMinus: !isNeg(view) }, check: { sum: [to, [-dx, -dy]] },
    known: [{ v: [to[0] + dx, to[1] + dy], msg: 'המשכתם לזוז באותו כיוון. כדי למצוא מאיפה יצאנו, צריך לחזור אחורה.' }],
    hints: [`מתחילים מהסוף, מהנקודה ${P(...to)}, וחוזרים אחורה.`, `במקום ${go(dx, dy)}, זזים ${go(-dx, -dy)}.`],
    solution: [{ t: `חוזרים אחורה מהנקודה ${P(...to)}: ${go(-dx, -dy)}.` }, { m: `${to[0]} ${sg(-dx)} ${abs(dx)} = ${x}` }, { m: `${to[1]} ${sg(-dy)} ${abs(dy)} = ${y}` }, { svg: plane({ ...view, walk: { from: to, to: from }, points: [spot(...to, null, 'dim'), spot(x, y, `A${pt(x, y)}`)] }) }, { m: `A${pt(x, y)}` }],
  });
}
function distQ(view, a, b, drawn) { // המרחק בין שתי נקודות באותה שורה או באותו טור
  const row = a[1] === b[1], i = row ? 0 : 1, ax = row ? 'x' : 'y', cross = row ? 'y' : 'x', [lo, hi] = [a[i], b[i]].sort((p, q) => p - q), r = hi - lo, two = lo < 0 && hi > 0;
  const pts = [spot(...a, 'A'), spot(...b, 'B')];
  return num({
    prompt: `מה המרחק בין הנקודות $A${pt(...a)}$ ו־$B${pt(...b)}$?`, visual: drawn ? plane({ ...view, points: pts, aria: 'מערכת צירים, ובה הנקודות A ו־B' }) : '', answer: r, check: { val: `${hi} - (${lo})` },
    known: [
      two ? { v: abs(abs(hi) - abs(lo)), msg: `הנקודות נמצאות משני הצדדים של ציר ה־${cross}, ולכן מחברים את המרחקים שלהן מהציר.` } : { v: abs(hi + lo), msg: `המרחק הוא ההפרש בין קואורדינטות ה־${ax}, ולא הסכום שלהן.` },
      { v: r + 1, msg: 'סופרים את הצעדים בין הנקודות, ולא את הנקודות עצמן.' }, { v: r - 1, msg: 'חסר צעד אחד. סופרים את כל הצעדים מנקודה אחת עד השנייה.' }, { v: a[1 - i], msg: `זו קואורדינטת ה־${cross} של שתי הנקודות. המרחק ביניהן הוא לאורך ציר ה־${ax}.` },
    ],
    hints: [`לשתי הנקודות יש אותו $${cross}$, ולכן ${row ? 'הן באותו גובה' : 'אחת מהן בדיוק מעל השנייה'}. צריך לבדוק רק את קואורדינטת ה־$${ax}$.`, two ? `כמה צעדים יש מ־$${lo}$ עד $0$, ועוד כמה מ־$0$ עד $${hi}$?` : `כמה צעדים יש מ־$${lo}$ עד $${hi}$?`],
    solution: [
      { svg: plane({ ...view, segs: [{ pts: [a, b], cls: 'alt' }], points: pts }) },
      ...(two ? [{ t: `מ־$${lo}$ עד $0$ יש $${-lo}$ צעדים, ומ־$0$ עד $${hi}$ יש $${hi}$ צעדים:`.replace(/יש \$1\$ צעדים/g, 'יש צעד אחד') }, { m: `${-lo} + ${hi} = ${r}` }] : [{ t: `המרחק הוא ההפרש בין קואורדינטות ה־$${ax}$:` }, { m: `${hi} - ${neg(lo)} = ${r}` }]),
    ],
  });
}
function rectQ(view, [x1, x2], [y1, y2]) { // הקדקוד הרביעי של מלבן
  const c = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], m = rnd(0, 3), [D, A, B, C] = [0, 1, 2, 3].map(k => c[(m + k) % 4]);
  const up = A[0] === D[0] ? 'A' : 'C', flat = up === 'A' ? 'C' : 'A', U = up === 'A' ? A : C, where = D[1] > U[1] ? 'מעל' : 'מתחת ל', pts = [spot(...A, 'A'), spot(...B, 'B'), spot(...C, 'C')];
  return gridQ({
    prompt: 'הנקודות $A$, $B$ ו־$C$ הן שלושה קדקודים של מלבן. סמנו את הקדקוד הרביעי.', view: { ...view, points: pts, segs: [{ pts: [A, B, C], cls: 'dash' }], aria: 'מערכת צירים, ובה שלוש נקודות: A, B ו־C, ושתי צלעות של מלבן' }, pts: [D], check: { rect: [A, B, C] },
    hints: ['במלבן, כל צלע שווה לצלע שמולה ומקבילה לה. דמיינו את שתי הצלעות שחסרות.', `הקדקוד הרביעי נמצא בדיוק ${where === 'מעל' ? 'מעל' : 'מתחת'} ל־$${up}$, ובאותו גובה כמו $${flat}$.`],
    solution: [{ t: `הקדקוד הרביעי נמצא בדיוק ${where === 'מעל' ? 'מעל' : 'מתחת'} ל־$${up}$, ולכן יש לו אותו $x$. הוא באותו גובה כמו $${flat}$, ולכן יש לו אותו $y$:` }, { svg: plane({ ...view, segs: [{ pts: [A, B, C, D, A] }], points: [...pts, spot(...D, pt(...D), 'alt')] }) }],
  });
}
function lineQ(view, lv) { // שלוש נקודות על ישר אופקי או אנכי, ומחפשים עוד אחת
  const col = rnd(0, 1), [lo, hi] = isNeg(view) ? [-5, 5] : [1, 7], c = rnd(lo, hi), v = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).filter(n => n !== c).slice(0, 5), mk = (t, k = c) => (col ? [k, t] : [t, k]);
  const [t1, t2, t3] = v.slice(0, 3).sort((a, b) => a - b), ok = mk(v[3]), swap = [ok[1], ok[0]], near = mk(v[3], c + (c >= hi ? -1 : 1)), far = mk(v[1], v[4]);
  const [a, b] = col ? ['x', 'y'] : ['y', 'x'], c3 = [mk(t1), mk(t2), mk(t3)];
  return cho({
    prompt: `הנקודות ${P(...c3[0])}, ${P(...c3[1])} ו־${P(...c3[2])} נמצאות על קו ישר אחד. איזו עוד נקודה נמצאת עליו?`, ...choose(pt(...ok), [swap, near, far].map(p => pt(...p))), check: { line: c3 }, lv,
    hints: ['מה משותף לשלוש הנקודות?', `לשלושתן יש אותו $${a}$, ולכן ${col ? 'הן זו מעל זו' : 'הן באותו גובה'}.`],
    solution: [{ t: `לשלוש הנקודות יש אותו $${a}$, והוא $${c}$. לכן מתאימה הנקודה שגם ה־$${a}$ שלה הוא $${c}$:` }, { svg: plane({ ...view, lines: [col ? { at: c } : { m: 0, b: c }], points: [...c3.map(p => spot(...p)), spot(...ok, pt(...ok), 'alt')] }) }, { m: pt(...ok) }],
  });
}

// נקודה אקראית. diff: שתי הקואורדינטות שונות זו מזו
const inQ1 = (diff = true) => { for (;;) { const p = [rnd(1, 7), rnd(1, 7)]; if (!diff || p[0] !== p[1]) return p; } };
const inQ4 = (minNeg = 1) => { for (;;) { const p = [rnd(-5, 5), rnd(-5, 5)]; if (p[0] && p[1] && abs(p[0]) !== abs(p[1]) && p.filter(v => v < 0).length >= minNeg) return p; } };
const span = (lo, hi, min = 2) => { for (;;) { const a = rnd(lo, hi), b = rnd(lo, hi); if (b - a >= min) return [a, b]; } };

function points(level, ctx = {}) {
  const t = kind(ctx, 'points', level === 1 ? ['mark', 'read', 'which'] : level === 2 ? ['axisMark', 'onAxis', 'move', 'readMany', 'dist', 'mark'] : ['rect', 'scaleMark', 'scaleRead', 'back', 'line', 'dist']);
  if (t === 'mark') return markQ(Q1, inQ1());
  if (t === 'read') return readQ(Q1, inQ1());
  if (t === 'which') {
    const [x, y] = inQ1();
    return whichQ(Q1, [x, y], [[y, x], [x, other2(y, x)], [other2(x, y), y]]);
  }
  if (t === 'axisMark') return markQ(Q1, rnd(0, 1) ? [rnd(1, 7), 0] : [0, rnd(1, 7)]);
  if (t === 'onAxis') {
    const a = rnd(1, 7), onX = rnd(0, 1), good = onX ? [a, 0] : [0, a], bad = onX ? [0, a] : [a, 0], [ax, oth] = onX ? ['x', 'y'] : ['y', 'x'];
    return cho({
      prompt: `איזו מהנקודות נמצאת על ציר ה־$${ax}$?`, ...choose(pt(...good), [bad, [a, a], onX ? [a, 1] : [1, a]].map(p => pt(...p))), check: { axis: ax },
      hints: [`כדי להגיע לנקודה על ציר ה־$${ax}$, זזים מראשית הצירים רק ${onX ? 'ימינה' : 'למעלה'}.`, `על ציר ה־$${ax}$, קואורדינטת ה־$${oth}$ היא תמיד $0$.`],
      solution: [{ t: `בכל נקודה על ציר ה־$${ax}$, קואורדינטת ה־$${oth}$ היא $0$. זה המספר ${onX ? 'השני' : 'הראשון'} בסוגריים:` }, { svg: plane({ ...Q1, points: [spot(...good, pt(...good)), spot(...bad, pt(...bad), 'dim')] }) }, { m: pt(...good) }],
    });
  }
  if (t === 'move') { const x = rnd(1, 4), y = rnd(1, 4), dx = rnd(1, 7 - x), dy = rnd(1, 7 - y); return moveQ(Q1, [x, y], [dx, dy]); }
  if (t === 'readMany') { // כמה נקודות, וצריך לבחור את הנכונה
    const k = rnd(0, 2), ps = []; while (ps.length < 3) { const p = [rnd(0, 7), rnd(0, 7)]; if (p[0] !== p[1] && !ps.some(q => abs(q[0] - p[0]) + abs(q[1] - p[1]) < 3)) ps.push(p); }
    return readQ(Q1, ps[k], LET[k], ps.map((p, i) => spot(...p, LET[i], 'alt')).filter((_, i) => i !== k));
  }
  if (t === 'dist') { const c = rnd(1, 7), [a, b] = span(1, level === 2 ? 7 : 19, level === 2 ? 2 : 5), row = rnd(0, 1), big = { x: row ? [0, 20] : [0, 8], y: row ? [0, 7] : [0, 20], ...(row ? { cw: 16, ch: 26, ex: 5 } : { ch: 14, ey: 5 }) }; return distQ(level === 2 ? Q1 : big, row ? [a, c] : [c, a], row ? [b, c] : [c, b], level === 2); }
  if (t === 'rect') return rectQ(Q1, span(1, 7), span(1, 6));
  if (t === 'back') { const x = rnd(1, 7), y = rnd(1, 7); let dx, dy; do { dx = rnd(-5, 6); dy = rnd(-5, 5); } while (!dx || !dy || x + dx < 1 || x + dx > 7 || y + dy < 1 || y + dy > 7); return backQ(Q1, [x, y], [dx, dy]); }
  if (t === 'line') return lineQ(Q1, level);
  // מערכת צירים שבה כל משבצת שווה יותר מ־1
  const [sx, sy] = pick([[2, 2], [5, 5], [10, 10], [2, 5], [5, 10], [10, 5], [1, 10], [2, 10]]), skip = v => (v === 5 ? 2 : 1), view = { x: [0, 8 * sx], y: [0, 7 * sy], sx, sy, ex: skip(sx), ey: skip(sy) };
  let i, j; do { i = rnd(1, 7); j = rnd(1, 6); } while (i * sx === j * sy || (sx === 5 && i % 2 === 0 && j % 2 === 0));
  const each = `על ציר ה־$x$ כל משבצת שווה $${sx}$, ועל ציר ה־$y$ כל משבצת שווה $${sy}$.`, note = 'שימו לב למספרים שעל הצירים: כאן לא כל משבצת שווה $1$.', at = [i * sx, j * sy], q = t === 'scaleMark' ? markQ(view, at) : readQ(view, at, 'A', [], [{ v: [i, j], msg: 'ספרתם משבצות. כאן לא כל משבצת שווה 1, ולכן קוראים את המספרים שעל הצירים.' }]);
  q.hints = [note, each];
  q.solution = [{ t: each }, ...(t === 'scaleMark' ? q.solution.slice(1) : q.solution)];
  q.check = { ...q.check, scale: [sx, sy] };
  return q;
}
// מספר אחר בין 1 ל־7, שונה גם מ־no
function other2(v, no) { let r; do r = rnd(1, 7); while (r === v || r === no); return r; }

const QUADS = ['ברביע הראשון', 'ברביע השני', 'ברביע השלישי', 'ברביע הרביעי'], quadOf = ([x, y]) => (y > 0 ? (x > 0 ? 0 : 1) : x < 0 ? 2 : 3);
const AREAS = [{ x: 3, y: 4.3, text: 'הרביע הראשון' }, { x: -3, y: 4.3, text: 'הרביע השני' }, { x: -3, y: -4.6, text: 'הרביע השלישי' }, { x: 3, y: -4.6, text: 'הרביע הרביעי' }];
const quadPic = (points = []) => plane({ ...Q4, points, areas: AREAS, aria: 'מערכת צירים עם השמות של ארבעת הרביעים' });
const SIGN = ['שתי הקואורדינטות חיוביות', '$x$ שלילי ו־$y$ חיובי', 'שתי הקואורדינטות שליליות', '$x$ חיובי ו־$y$ שלילי'];
const ROUND = 'הרביע הראשון נמצא למעלה מימין. ממשיכים ממנו נגד כיוון השעון: השני למעלה משמאל, השלישי למטה משמאל, והרביעי למטה מימין.';

function quads(level, ctx = {}) {
  const t = kind(ctx, 'quads', level === 1 ? ['mark', 'read', 'which'] : level === 2 ? ['quad', 'inQuad', 'axis', 'where', 'move', 'read'] : ['mirror', 'dist', 'rect', 'back', 'mirror', 'signs']);
  if (t === 'mark') return markQ(Q4, inQ4());
  if (t === 'read') return readQ(Q4, inQ4(level === 1 ? 1 : 2));
  if (t === 'which') { const [x, y] = inQ4(); return whichQ(Q4, [x, y], [[-x, y], [x, -y], [y, x]]); }
  if (t === 'axis') { const v = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]); return rnd(0, 1) ? markQ(Q4, rnd(0, 1) ? [v, 0] : [0, v]) : readQ(Q4, rnd(0, 1) ? [v, 0] : [0, v]); }
  if (t === 'quad') {
    const p = shuffle([rnd(1, 5), rnd(1, 3)]).map(v => v * pick([1, -1])), [x, y] = [p[0], Math.sign(p[1]) * Math.min(3, abs(p[1]))], k = quadOf([x, y]);
    return choT({
      prompt: `באיזה רביע נמצאת הנקודה ${P(x, y)}?`, ...fixed(QUADS, k), check: { quad: [x, y] },
      hints: [ROUND, `כדי להגיע לנקודה זזים ${go(x, 0)}, ואז ${go(0, y)}.`],
      solution: [{ t: `זזים ${go(x, 0)}, ואז ${go(0, y)}:` }, { svg: quadPic([spot(x, y, pt(x, y))]) }, { t: `הנקודה נמצאת ${QUADS[k]}.` }],
    });
  }
  if (t === 'inQuad') {
    const a = rnd(1, 5), b = other2(a, a), k = rnd(0, 3), all = [[a, b], [-a, b], [-a, -b], [a, -b]].map(p => pt(...p));
    return cho({
      prompt: `איזו נקודה נמצאת ${QUADS[k]}?`, ...choose(all[k], all), check: { inQuad: k },
      hints: [ROUND, `${QUADS[k]}, ${SIGN[k]}.`],
      solution: [{ svg: quadPic() }, { t: `${QUADS[k]}, ${SIGN[k]}. לכן הנקודה היא:` }, { m: all[k] }],
    });
  }
  if (t === 'where') {
    const v = rnd(1, 6), list = [[[v, 0], 'על ציר ה־$x$, מימין לראשית הצירים'], [[-v, 0], 'על ציר ה־$x$, משמאל לראשית הצירים'], [[0, v], 'על ציר ה־$y$, מעל ראשית הצירים'], [[0, -v], 'על ציר ה־$y$, מתחת לראשית הצירים']], k = rnd(0, 3), [x, y] = list[k][0];
    return choT({
      prompt: `איפה נמצאת הנקודה ${P(x, y)}?`, ...fixed(list.map(l => l[1]), k), check: { where: [x, y] },
      hints: [x ? 'קואורדינטת ה־$y$ היא $0$, ולכן לא זזים למעלה ולא למטה.' : 'קואורדינטת ה־$x$ היא $0$, ולכן לא זזים ימינה ולא שמאלה.', `מתחילים בראשית הצירים, וזזים רק ${go(x, y)}.`],
      solution: [{ t: `זזים מראשית הצירים רק ${go(x, y)}:` }, { svg: plane({ ...Q4, x: [-6, 6], y: [-6, 6], cw: 28, points: [spot(x, y, pt(x, y))] }) }, { t: `הנקודה נמצאת ${list[k][1]}.` }],
    });
  }
  if (t === 'move') { for (;;) { const [x, y] = [rnd(-4, 4), rnd(-4, 4)], [dx, dy] = [rnd(-7, 7), rnd(-6, 6)], to = [x + dx, y + dy]; if (abs(dx) > 1 && dy && to.every(v => abs(v) <= 5) && (dx < 0 || dy < 0) && to.some(v => v < 0) && !same(to, [dx, dy]) && abs(to[0]) !== abs(to[1])) return moveQ(Q4, [x, y], [dx, dy]); } }
  if (t === 'back') { for (;;) { const from = inQ4(), [dx, dy] = [rnd(-6, 6), rnd(-6, 6)], to = [from[0] + dx, from[1] + dy]; if (dx && dy && to.every(v => abs(v) <= 5)) return backQ(Q4, from, [dx, dy]); } }
  if (t === 'dist') { const c = pick([-4, -3, -2, 2, 3, 4]), two = rnd(0, 3) > 0, a = two ? -rnd(1, 5) : -rnd(3, 5), b = two ? rnd(1, 5) : -1, row = rnd(0, 1); return distQ(Q4, row ? [a, c] : [c, a], row ? [b, c] : [c, b], false); }
  if (t === 'rect') { for (;;) { const xs = span(-5, 5, 3), ys = span(-5, 5, 3); if (xs[0] < 0 && ys[0] < 0) return rectQ(Q4, xs, ys); } }
  if (t === 'signs') { // נקודה שלא יודעים את המספרים שלה, רק את הסימנים
    const k = rnd(1, 3), ks = shuffle([0, 1, 2, 3].filter(i => i !== k)), h = rnd(0, 1), word = v => (v > 0 ? 'חיובי' : 'שלילי'), [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k];
    return choT({
      prompt: h ? `בנקודה $A$, קואורדינטת ה־$x$ ${word(sx)}ת וקואורדינטת ה־$y$ ${word(sy)}ת. באיזה רביע נמצאת הנקודה?` : `הנקודה $A$ נמצאת ${QUADS[k]}. מה אפשר לומר על הקואורדינטות שלה?`,
      ...(h ? fixed(QUADS, k) : choose(SIGN[k], ks.map(i => SIGN[i]))), check: { signs: k },
      hints: ['קואורדינטת ה־$x$ חיובית מימין לראשית הצירים, ושלילית משמאל לה. קואורדינטת ה־$y$ חיובית מעליה, ושלילית מתחתיה.', h ? `${sx > 0 ? 'ימינה' : 'שמאלה'} ו${sy > 0 ? 'למעלה' : 'למטה'}: איזה רביע נמצא שם?` : `${QUADS[k]} הנקודות נמצאות ${sy > 0 ? 'למעלה' : 'למטה'} ו${sx > 0 ? 'מימין' : 'משמאל'}.`],
      solution: [{ svg: quadPic([spot(sx * 2, sy * 2, 'A')]) }, { t: h ? `$x$ ${word(sx)} אומר ${sx > 0 ? 'ימינה' : 'שמאלה'}, ו־$y$ ${word(sy)} אומר ${sy > 0 ? 'למעלה' : 'למטה'}. הנקודה נמצאת ${QUADS[k]}.` : `${QUADS[k]}, ${SIGN[k]}.` }],
    });
  }
  // השתקפות: ציר ה־x או ציר ה־y הוא כמו מראה
  const [x, y] = inQ4(0), inY = rnd(0, 1), to = inY ? [-x, y] : [x, -y], [ax, stay, chg] = inY ? ['y', 'y', 'x'] : ['x', 'x', 'y'], d = inY ? x : y;
  return gridQ({
    prompt: `ציר ה־$${ax}$ הוא כמו מראה. סמנו את ההשתקפות של הנקודה $A${pt(x, y)}$.`, view: { ...Q4, points: [spot(x, y, 'A')], aria: 'מערכת צירים, ובה הנקודה A' }, pts: [to], check: { mirror: [[x, y], ax] },
    known: [{ v: inY ? [x, -y] : [-x, y], msg: `זו ההשתקפות של A כשהמראה היא ציר ה־${chg}. כאן המראה היא ציר ה־${ax}.` }, { v: [-x, -y], msg: `כאן השתנו שני הסימנים. כשהמראה היא ציר ה־${ax}, רק קואורדינטת ה־${chg} משתנה.` }, { v: [x, y], msg: 'זו הנקודה A עצמה. ההשתקפות שלה נמצאת מעבר לציר.' }],
    hints: [`ההשתקפות נמצאת בצד השני של ציר ה־$${ax}$, ${inY ? 'באותו גובה' : 'בדיוק מול $A$'}, ובאותו מרחק מהציר.`, `הנקודה $A$ נמצאת ${go(inY ? d : 0, inY ? 0 : d).replace(/ (.+)$/, ' צעדים $1')} מציר ה־$${ax}$.`.replace('$1$ צעדים', 'צעד אחד')],
    solution: [{ t: `קואורדינטת ה־$${stay}$ לא משתנה. ההשתקפות נמצאת בצד השני של ציר ה־$${ax}$, ולכן הסימן של קואורדינטת ה־$${chg}$ מתהפך:` }, { svg: plane({ ...Q4, segs: [{ pts: [[x, y], to], cls: 'dash' }], points: [spot(x, y, `A${pt(x, y)}`), spot(...to, pt(...to), 'alt')] }) }],
  });
}

/* ======================================================================
   שלב 3 · קוראים גרף
   ====================================================================== */
// קו שבור אקראי על הרשת. shape: U עולה, F קבוע, D יורד. מחזיר נקודות [i, j] במשבצות
function zig(shape, nx, ny, { start, end, steep = 5, peak = 0 }) {
  const n = shape.length;
  for (;;) {
    const xs = [0, ...shuffle(Array.from({ length: nx - 1 }, (_, i) => i + 1)).slice(0, n - 1).sort((a, b) => a - b), nx], ys = [rnd(...start)];
    for (const s of shape) ys.push(ys[ys.length - 1] + (s === 'F' ? 0 : (s === 'U' ? 1 : -1) * rnd(1, 7)));
    const m = [...shape].map((_, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    if (ys.some(y => y < 0 || y > ny) || Math.max(...ys) < peak || ys[n] < end[0] || ys[n] > end[1] || m.some((v, i) => abs(v) > steep || (i && v === m[i - 1]))) continue;
    return xs.map((x, i) => [x, ys[i]]);
  }
}
// הערך של הקו השבור במקום i
function valAt(nodes, i) {
  const k = Math.max(1, nodes.findIndex(p => p[0] >= i)), [a, b] = nodes[k - 1], [c, d] = nodes[k];
  return b + ((d - b) * (i - a)) / (c - a);
}
const whole = v => Math.abs(v - Math.round(v)) < 1e-9;
// כל המקומות שבהם הגרף עובר בצומת של הרשת
const gridPts = nodes => Array.from({ length: nodes[nodes.length - 1][0] + 1 }, (_, i) => [i, valAt(nodes, i)]).filter(([, j]) => whole(j)).map(([i, j]) => [i, Math.round(j)]);
// איפה הגרף בגובה j. null כשהוא נשאר בגובה הזה לאורך קטע
function crossings(nodes, j) {
  const out = [];
  for (let k = 1; k < nodes.length; k++) {
    const [[a, b], [c, d]] = [nodes[k - 1], nodes[k]];
    if (b === d) { if (b === j) return null; continue; }
    const x = a + ((j - b) * (c - a)) / (d - b);
    if (x >= a - 1e-9 && x <= c + 1e-9 && !out.some(o => abs(o - x) < 1e-9)) out.push(x);
  }
  return out;
}
const hour = x => `בשעה $${x}$`, minute = after('דקה אחת', '', 'דקות'), weeks = after('שבוע אחד', 'שבועיים', 'שבועות'), week = x => (x ? weeks(x) : 'כשהתחילו למדוד'); // צמח לא מתחיל מאפס, ולכן אומרים מתי התחילו
// הסיפורים. at: השאלה "כמה היה" בלי הזמן. t: איך אומרים את הזמן. say: מה אומרת נקודה על הגרף
const READ = [
  () => ({
    view: { x: [6, 20], sx: 2, y: [0, 20], sy: 2, ey: 2, titles: { x: 'השעה', y: 'הטמפרטורה (במעלות)' } }, shapes: ['UUDD', 'UUD', 'UDD', 'UFD'], start: [2, 4], end: [2, 5], peak: 6,
    intro: 'הגרף מראה את הטמפרטורה ביום חורף אחד.', t: hour, find: 'את השעה', unit: 'מעלות', tu: '', at: 'מה הייתה הטמפרטורה', when: y => `באיזו שעה הייתה הטמפרטורה $${y}$ מעלות?`, top: 'מה הייתה הטמפרטורה הגבוהה ביותר?', topAt: 'באיזו שעה הייתה הטמפרטורה הגבוהה ביותר?',
    diff: (a, b, up) => `בכמה מעלות ${up ? 'עלתה' : 'ירדה'} הטמפרטורה בין השעה $${a}$ לשעה $${b}$?`, long: y => `במשך כמה שעות הייתה הטמפרטורה גבוהה מ־$${y}$ מעלות?`, twice: y => `הטמפרטורה הייתה $${y}$ מעלות פעמיים. באיזו שעה זה קרה בפעם השנייה?`,
    say: (x, y) => `${hour(x)} הייתה הטמפרטורה $${y}$ מעלות.`, span: 'שעות',
  }),
  () => {
    const t = week;
    return {
      view: { x: [0, 8], y: [0, 20], sy: 2, ey: 2, titles: { x: 'השבועות', y: 'הגובה של הצמח (בס״מ)' } }, shapes: ['UUU', 'UUF', 'UFU', 'UU'], start: [1, 2], end: [6, 10], steep: 3,
      intro: 'הגרף מראה את הגובה של צמח, שבוע אחרי שבוע.', t, find: 'את מספר השבועות', unit: 'ס״מ', tu: 'שבועות', at: 'מה היה הגובה של הצמח', when: y => `אחרי כמה שבועות הגיע הצמח לגובה של $${y}$ ס״מ?`,
      diff: (a, b) => `בכמה ס״מ גדל הצמח בין שבוע $${a}$ לשבוע $${b}$?`, say: (x, y) => `${t(x)} היה הגובה של הצמח $${y}$ ס״מ.`, span: 'שבועות',
    };
  },
  () => ({
    view: { x: [0, 40], sx: 5, y: [0, 200], sy: 20, ey: 2, ex: 2, titles: { x: 'הדקות', y: 'המים באמבטיה (בליטרים)' } }, shapes: ['UFD', 'UUFD'], start: [0, 0], end: [0, 0], peak: 6,
    intro: 'הגרף מראה כמה מים היו באמבטיה.', t: minute, find: 'את מספר הדקות', unit: 'ליטרים', tu: 'דקות', at: 'כמה ליטרים היו באמבטיה', when: y => `אחרי כמה דקות היו באמבטיה $${y}$ ליטרים?`, top: 'כמה ליטרים היו באמבטיה כשהיא הייתה הכי מלאה?',
    diff: (a, b, up) => `כמה ליטרים ${up ? 'נוספו לאמבטיה' : 'יצאו מהאמבטיה'} בין דקה $${a}$ לדקה $${b}$?`, long: y => `במשך כמה דקות היו באמבטיה יותר מ־$${y}$ ליטרים?`, twice: y => `פעמיים היו באמבטיה $${y}$ ליטרים. אחרי כמה דקות זה קרה בפעם השנייה?`,
    say: (x, y) => `${minute(x)} היו באמבטיה $${y}$ ליטרים.`, span: 'דקות',
  }),
  () => {
    const t = after('חודש אחד', 'חודשיים', 'חודשים'), p = kid();
    return {
      view: { x: [0, 8], y: [0, 500], sy: 50, ey: 2, titles: { x: 'החודשים', y: 'הסכום בקופה (בשקלים)' } }, shapes: ['UUDU', 'UFU', 'UUU', 'UDU'], start: [0, 3], end: [4, 10], steep: 4,
      intro: `הגרף מראה כמה כסף היה בקופת החיסכון של ${p.n}.`, t, find: 'את מספר החודשים', unit: 'שקלים', tu: 'חודשים', at: 'כמה שקלים היו בקופה', when: y => `אחרי כמה חודשים היו בקופה $${y}$ שקלים?`,
      diff: (a, b, up) => `בכמה שקלים ${up ? 'גדל' : 'קטן'} הסכום שבקופה בין חודש $${a}$ לחודש $${b}$?`, say: (x, y) => `${t(x)} היו בקופה $${y}$ שקלים.`, span: 'חודשים',
    };
  },
  () => ({
    view: { x: [0, 40], sx: 5, y: [0, 1000], sy: 100, ey: 2, ex: 2, titles: { x: 'הדקות', y: 'הגובה (במטרים)' } }, shapes: ['UFD', 'UUFD', 'UUD', 'UDD'], start: [0, 0], end: [0, 0], peak: 5, steep: 4,
    intro: 'כדור פורח המריא, ואחר כך נחת. הגרף מראה את הגובה שלו.', t: minute, find: 'את מספר הדקות', unit: 'מטרים', tu: 'דקות', at: 'באיזה גובה היה הכדור הפורח', when: y => `אחרי כמה דקות היה הכדור הפורח בגובה של $${y}$ מטרים?`, top: 'מה היה הגובה הגדול ביותר של הכדור הפורח?', topAt: 'אחרי כמה דקות היה הכדור הפורח הכי גבוה?',
    diff: (a, b, up) => `בכמה מטרים ${up ? 'עלה' : 'ירד'} הכדור הפורח בין דקה $${a}$ לדקה $${b}$?`, long: y => `במשך כמה דקות היה הכדור הפורח גבוה מ־$${y}$ מטרים?`, twice: y => `הכדור הפורח היה פעמיים בגובה של $${y}$ מטרים. אחרי כמה דקות זה קרה בפעם השנייה?`,
    say: (x, y) => `${minute(x)} היה הכדור הפורח בגובה של $${y}$ מטרים.`, span: 'דקות',
  }),
  () => ({
    view: { x: [10, 18], y: [0, 50], sy: 5, ey: 2, titles: { x: 'השעה', y: 'מספר האנשים' } }, shapes: ['UUDD', 'UDD', 'UUD', 'UDUD'], start: [0, 3], end: [0, 4], peak: 5,
    intro: 'הגרף מראה כמה אנשים היו בספרייה.', t: hour, find: 'את השעה', unit: 'אנשים', tu: '', at: 'כמה אנשים היו בספרייה', when: y => `באיזו שעה היו בספרייה $${y}$ אנשים?`, top: 'מה היה המספר הגדול ביותר של אנשים בספרייה?', topAt: 'באיזו שעה היו בספרייה הכי הרבה אנשים?',
    diff: (a, b, up) => `בכמה ${up ? 'גדל' : 'קטן'} מספר האנשים בספרייה בין השעה $${a}$ לשעה $${b}$?`, long: y => `במשך כמה שעות היו בספרייה יותר מ־$${y}$ אנשים?`, twice: y => `פעמיים היו בספרייה $${y}$ אנשים. באיזו שעה זה קרה בפעם השנייה?`,
    say: (x, y) => `${hour(x)} היו בספרייה $${y}$ אנשים.`, span: 'שעות',
  }),
].map(f => () => { const c = f(), v = c.view; v.sx ||= 1; v.cw = 36; v.ch = 22; c.nx = (v.x[1] - v.x[0]) / v.sx; c.X = i => v.x[0] + i * v.sx; c.Y = j => v.y[0] + j * v.sy; return c; });

// השאלות. כל אחת מקבלת סיפור וקו שבור, ומחזירה null כשהגרף הזה לא מתאים לה
const OVER = 'על הציר האופקי', UP = 'על הציר האנכי';
const graphOf = (c, nodes, more = {}) => plane({ ...c.view, segs: [{ pts: nodes.map(([i, j]) => [c.X(i), c.Y(j)]) }, ...(more.segs || [])], points: more.points || [], guides: more.guides || [], aria: more.aria || 'גרף: קו שמחבר נקודות במערכת צירים' });
const dot = (c, [i, j], tag, cls = 'alt') => ({ x: c.X(i), y: c.Y(j), tag, cls });
const ASK = {
  at(c, nodes, lv) {
    const list = gridPts(nodes).filter(([i, j]) => (lv === 1 ? j % 2 === 0 : j % 2 === 1 || !nodes.some(n => n[0] === i)) && j > 0);
    if (!list.length) return null;
    const p = pick(list), [x, y] = [c.X(p[0]), c.Y(p[1])], half = c.view.sy;
    return num({
      prompt: `${c.intro}\n${c.at} ${c.t(x)}?`, visual: graphOf(c, nodes), answer: y, suffix: c.unit, check: { at: x },
      known: [{ v: p[1], msg: 'ספרתם משבצות. צריך לקרוא את המספרים שעל הציר האנכי.' }, p[1] % 2 && { v: y - half, msg: `הקו נמצא באמצע, בין שני מספרים שכתובים על הציר. כל משבצת שווה ${half}.` }, p[1] % 2 && { v: y + half, msg: `הקו נמצא באמצע, בין שני מספרים שכתובים על הציר. כל משבצת שווה ${half}.` }],
      hints: [x === c.view.x[0] ? 'ההתחלה היא בצד שמאל של הגרף, על הציר האנכי.' : `מוצאים ${c.find} ${OVER}, ועולים משם ישר למעלה עד הגרף.`, `מהנקודה שעל הגרף הולכים ישר שמאלה אל הציר האנכי, וקוראים את המספר.${p[1] % 2 ? ` כל משבצת שווה $${half}$.` : ''}`],
      solution: [{ t: `${x === c.view.x[0] ? 'ההתחלה היא על הציר האנכי' : `מוצאים את $${x}$ ${OVER}, ועולים עד הגרף`}. משם הולכים אל הציר האנכי:`.replace('הציר האנכי. משם הולכים אל הציר האנכי:', 'הציר האנכי, בקצה השמאלי של הגרף:') }, { svg: graphOf(c, nodes, { points: [dot(c, p)], guides: [[x, y]] }) }, { t: c.say(x, y).replace(/\.$/, '') + '.' }],
    });
  },
  top(c, nodes) {
    const m = Math.max(...nodes.map(p => p[1])), p = nodes.find(q => q[1] === m);
    if (!c.top) return null;
    return num({
      prompt: `${c.intro}\n${c.top}`, visual: graphOf(c, nodes), answer: c.Y(m), suffix: c.unit, check: { top: 1 },
      known: [{ v: c.X(p[0]), msg: 'זה המספר שעל הציר האופקי. כאן שואלים על הציר האנכי.' }],
      hints: ['מחפשים את המקום הכי גבוה בגרף.', 'מהמקום הכי גבוה הולכים ישר שמאלה אל הציר האנכי, וקוראים את המספר.'],
      solution: [{ t: 'זה המקום הכי גבוה בגרף:' }, { svg: graphOf(c, nodes, { points: [dot(c, p)], guides: [[c.X(p[0]), c.Y(m)]] }) }, { t: c.say(c.X(p[0]), c.Y(m)) }],
    });
  },
  topAt(c, nodes) {
    const m = Math.max(...nodes.map(p => p[1])), ps = nodes.filter(q => q[1] === m), p = ps[0];
    if (!c.topAt || ps.length > 1) return null;
    return num({
      prompt: `${c.intro}\n${c.topAt}`, visual: graphOf(c, nodes), answer: c.X(p[0]), suffix: c.tu, check: { topAt: 1 },
      known: [{ v: c.Y(m), msg: 'זה המספר שעל הציר האנכי. כאן שואלים מתי, ולכן קוראים את המספר שעל הציר האופקי.' }],
      hints: ['מחפשים את המקום הכי גבוה בגרף.', 'שואלים מתי זה קרה. לכן יורדים מהמקום הכי גבוה ישר אל הציר האופקי, וקוראים את המספר.'],
      solution: [{ t: 'מהמקום הכי גבוה בגרף יורדים אל הציר האופקי:' }, { svg: graphOf(c, nodes, { points: [dot(c, p)], guides: [[c.X(p[0]), c.Y(m)]] }) }, { t: `מגיעים ל־$${c.X(p[0])}$.` }],
    });
  },
  when(c, nodes) {
    const list = gridPts(nodes).filter(([i, j]) => i > 0 && j > 0 && (crossings(nodes, j) || []).length === 1);
    if (!list.length) return null;
    const p = pick(list), [x, y] = [c.X(p[0]), c.Y(p[1])];
    return num({
      prompt: `${c.intro}\n${c.when(y)}`, visual: graphOf(c, nodes), answer: x, suffix: c.tu, check: { when: y },
      known: [x !== p[0] && { v: p[0], msg: 'ספרתם משבצות. צריך לקרוא את המספרים שעל הציר האופקי.' }],
      hints: [`כאן יודעים את המספר שעל הציר האנכי. מוצאים את $${y}$ ${UP}, והולכים ישר ימינה עד הגרף.`, 'מהנקודה שעל הגרף יורדים ישר אל הציר האופקי, וקוראים את המספר.'],
      solution: [{ t: `מוצאים את $${y}$ ${UP}, הולכים ימינה עד הגרף, ומשם יורדים אל הציר האופקי:` }, { svg: graphOf(c, nodes, { points: [dot(c, p)], guides: [[x, y]] }) }, { t: `מגיעים ל־$${x}$.` }],
    });
  },
  diff(c, nodes) {
    const g1 = gridPts(nodes).filter(([i]) => i || c.view.x[0]), list = [];
    for (const p of g1) for (const q of g1) if (q[0] - p[0] >= 2 && abs(q[1] - p[1]) >= 2) { const up = q[1] > p[1], mid = nodes.filter(n => n[0] >= p[0] && n[0] <= q[0]).map(n => n[1]), all = [p[1], ...mid, q[1]]; if (all.every((v, i) => !i || (up ? v >= all[i - 1] : v <= all[i - 1]))) list.push([p, q, up]); }
    if (!list.length) return null;
    const [p, q, up] = pick(list), [x1, y1, x2, y2] = [c.X(p[0]), c.Y(p[1]), c.X(q[0]), c.Y(q[1])], r = abs(y2 - y1);
    return num({
      prompt: `${c.intro}\n${c.diff(x1, x2, up)}`, visual: graphOf(c, nodes), answer: r, suffix: c.unit, check: { diff: [x1, x2] },
      known: [{ v: y2, msg: 'זה הערך בסוף. שואלים בכמה הוא השתנה, ולכן צריך גם את הערך בהתחלה.' }, { v: y1, msg: 'זה הערך בהתחלה. שואלים בכמה הוא השתנה, ולכן צריך גם את הערך בסוף.' }, { v: x2 - x1, msg: 'זה הזמן שעבר. שואלים כמה השתנה הערך שעל הציר האנכי.' }, { v: q[1] - p[1] > 0 ? q[1] - p[1] : p[1] - q[1], msg: 'ספרתם משבצות. צריך לקרוא את המספרים שעל הציר האנכי.' }],
      hints: [`קוראים מהגרף שני ערכים: אחד ב־$${x1}$ ואחד ב־$${x2}$.`, `ב־$${x1}$ הערך הוא $${y1}$. מה הערך ב־$${x2}$? ההפרש בין השניים הוא התשובה.`],
      solution: [{ t: `קוראים את הערך ב־$${x1}$ ואת הערך ב־$${x2}$:` }, { svg: graphOf(c, nodes, { points: [dot(c, p), dot(c, q)], guides: [[x1, y1], [x2, y2]] }) }, { t: `הערכים הם $${y1}$ ו־$${y2}$. מחשבים את ההפרש:` }, { m: `${Math.max(y1, y2)} - ${Math.min(y1, y2)} = ${r}` }],
    });
  },
  long(c, nodes) {
    if (!c.long) return null;
    const m = Math.max(...nodes.map(p => p[1])), ok = [];
    for (let j = 1; j < m; j++) { const x = crossings(nodes, j); if (x && x.length === 2 && x.every(whole) && x[1] - x[0] >= 2 && valAt(nodes, (x[0] + x[1]) / 2) > j) ok.push([j, Math.round(x[0]), Math.round(x[1])]); }
    if (!ok.length) return null;
    const [j, a, b] = pick(ok), [y, x1, x2] = [c.Y(j), c.X(a), c.X(b)];
    return num({
      prompt: `${c.intro}\n${c.long(y)}`, visual: graphOf(c, nodes), answer: x2 - x1, suffix: c.span, check: { long: y },
      known: [{ v: x2, msg: `זה המקום שבו הגרף חוזר ל־${y}. צריך לחשב כמה זמן עבר מהפעם הראשונה עד הפעם השנייה.` }, { v: b - a, msg: 'ספרתם משבצות. צריך לקרוא את המספרים שעל הציר האופקי.' }],
      hints: [`מוצאים את $${y}$ ${UP}, והולכים ימינה. בשני מקומות הגרף עובר בגובה הזה.`, `ביניהם הגרף גבוה יותר. המקום הראשון הוא $${x1}$. מה המקום השני, וכמה זמן עבר ביניהם?`],
      solution: [{ t: `הגרף נמצא מעל $${y}$ בין $${x1}$ ל־$${x2}$:` }, { svg: graphOf(c, nodes, { segs: [{ pts: [[c.view.x[0], y], [c.view.x[1], y]], cls: 'alt dash' }], points: [dot(c, [a, j]), dot(c, [b, j])] }) }, { t: 'מחשבים כמה זמן עבר:' }, { m: `${x2} - ${x1} = ${x2 - x1}` }],
    });
  },
  twice(c, nodes) {
    if (!c.twice) return null;
    const m = Math.max(...nodes.map(p => p[1])), ok = [];
    for (let j = 1; j < m; j++) { const x = crossings(nodes, j); if (x && x.length === 2 && x.every(whole)) ok.push([j, Math.round(x[0]), Math.round(x[1])]); }
    if (!ok.length) return null;
    const [j, a, b] = pick(ok), [y, x1, x2] = [c.Y(j), c.X(a), c.X(b)];
    return num({
      prompt: `${c.intro}\n${c.twice(y)}`, visual: graphOf(c, nodes), answer: x2, suffix: c.tu, check: { twice: y },
      known: [{ v: x1, msg: 'זה המקום הראשון. שואלים על הפעם השנייה.' }, { v: x2 - x1, msg: 'זה הזמן שעבר בין שתי הפעמים. שואלים מתי הייתה הפעם השנייה.' }, { v: b, msg: 'ספרתם משבצות. צריך לקרוא את המספרים שעל הציר האופקי.' }],
      hints: [`מוצאים את $${y}$ ${UP}, והולכים ימינה. בשני מקומות הגרף עובר בגובה הזה.`, 'מהמקום השני יורדים ישר אל הציר האופקי, וקוראים את המספר.'],
      solution: [{ t: `הולכים ימינה מ־$${y}$ ${UP}, ופוגשים את הגרף פעמיים. מהמקום השני יורדים אל הציר האופקי:` }, { svg: graphOf(c, nodes, { segs: [{ pts: [[c.view.x[0], y], [c.view.x[1], y]], cls: 'alt dash' }], points: [dot(c, [a, j]), dot(c, [b, j])], guides: [[x2, y]] }) }, { t: `מגיעים ל־$${x2}$.` }],
    });
  },
  say(c, nodes) { // מה אומרת נקודה שעל הגרף
    const list = gridPts(nodes).filter(([i, j]) => c.X(i) > 1 && i > 0 && j > 0 && c.X(i) !== c.Y(j));
    if (!list.length) return null;
    const p = pick(list), [i, j] = p, [x, y] = [c.X(i), c.Y(j)], i2 = i + (i < c.nx ? 1 : -1), j2 = j + (j < 9 ? 1 : -1);
    if (valAt(nodes, i2) === j) return null;
    const q = choose(c.say(x, y), [c.say(y, x), c.say(x, c.Y(j2)), c.say(c.X(i2), y)]);
    return choT({
      prompt: `${c.intro}\nמה אומרת הנקודה ${P(x, y)} שעל הגרף?`, visual: graphOf(c, nodes, { points: [dot(c, p, pt(x, y))] }), ...q, check: { say: [x, y] },
      hints: ['קואורדינטת ה־$x$ היא המספר שעל הציר האופקי, וקואורדינטת ה־$y$ היא המספר שעל הציר האנכי. קראו מה כתוב ליד כל ציר.', `כאן $${x}$ הוא המספר שעל הציר האופקי, "${c.view.titles.x}", ו־$${y}$ הוא המספר שעל הציר האנכי, "${c.view.titles.y.replace(/ \(.*/, '')}".`],
      solution: [{ svg: graphOf(c, nodes, { points: [dot(c, p, pt(x, y))], guides: [[x, y]] }) }, { t: `${OVER} כתוב "${c.view.titles.x}", ו${UP} כתוב "${c.view.titles.y}". לכן הנקודה אומרת:` }, { t: c.say(x, y) }],
    });
  },
};
// שני גרפים באותה מערכת צירים: איפה הם נפגשים, ומה ההפרש ביניהם
function twoGraphs() {
  const money = rnd(0, 1), p = kid(); let p2; do p2 = kid(); while (p2.n === p.n);
  const t = money ? after('חודש אחד', 'חודשיים', 'חודשים') : week;
  const [n1, n2] = money ? [p.n, p2.n] : ['צמח א', 'צמח ב'], sy = money ? 50 : 2;
  const c = { view: { x: [0, 8], y: [0, 10 * sy], sx: 1, sy, ey: 2, cw: 36, ch: 22, titles: money ? { x: 'החודשים', y: 'הסכום בקופה (בשקלים)' } : { x: 'השבועות', y: 'הגובה (בס״מ)' } }, X: i => i, Y: j => j * sy };
  let m1, m2, i0, j0, f1, f2; // קו 1 תלול יותר, ומתחיל נמוך יותר
  do { [m2, m1] = [pick([0.25, 0.5, 1]), pick([0.5, 1, 1.5, 2])]; i0 = rnd(2, 6); j0 = rnd(3, 8); f1 = i => j0 + m1 * (i - i0); f2 = i => j0 + m2 * (i - i0); } while (m1 - m2 < 0.5 || [f1, f2].some(f => f(0) < 0 || !whole(f(0)) || !whole(f(8)) || f(8) > 10));
  const lines = (more = {}) => plane({ ...c.view, segs: [{ pts: [[0, c.Y(f1(0))], [8, c.Y(f1(8))]], tag: n1 }, { pts: [[0, c.Y(f2(0))], [8, c.Y(f2(8))]], cls: 'alt', tag: n2 }, ...(more.segs || [])], points: more.points || [], guides: more.guides || [], aria: `שני גרפים באותה מערכת צירים: ${n1} ו${money ? '' : '־'}${n2}`.replace('ו־צמח', 'וצמח') });
  const intro = money ? `הגרפים מראים כמה כסף היה בקופות החיסכון של ${n1} ושל ${n2}.` : 'הגרפים מראים את הגובה של שני צמחים.';
  if (rnd(0, 1)) return num({
    prompt: `${intro}\n${money ? 'אחרי כמה חודשים היה בשתי הקופות אותו סכום?' : 'אחרי כמה שבועות היו שני הצמחים באותו גובה?'}`, visual: lines(), answer: i0, suffix: money ? 'חודשים' : 'שבועות', check: { meet: 1 },
    known: [{ v: c.Y(j0), msg: `זה המספר שעל הציר האנכי. שואלים אחרי כמה ${money ? 'חודשים' : 'שבועות'}, ולכן קוראים את הציר האופקי.` }],
    hints: [`כשיש ${money ? 'אותו סכום' : 'אותו גובה'}, שני הגרפים נמצאים באותה נקודה.`, 'מהנקודה שבה הגרפים נפגשים יורדים ישר אל הציר האופקי.'],
    solution: [{ t: 'הגרפים נפגשים בנקודה אחת. יורדים ממנה אל הציר האופקי:' }, { svg: lines({ points: [{ x: i0, y: c.Y(j0) }], guides: [[i0, c.Y(j0)]] }) }, { t: `מגיעים ל־$${i0}$.` }],
  });
  const list = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => i !== i0 && whole(f1(i)) && whole(f2(i)) && abs(f1(i) - f2(i)) * sy !== i), i = pick(list), hi = i > i0, [u, d] = hi ? [n1, n2] : [n2, n1], [yu, yd] = [c.Y(Math.max(f1(i), f2(i))), c.Y(Math.min(f1(i), f2(i)))], r = yu - yd;
  return num({
    prompt: `${intro}\n${money ? `${t(i)} היה בקופה של ${u} יותר כסף מאשר בקופה של ${d}. בכמה שקלים יותר?` : `בכמה ס״מ היה ${u} גבוה מ${d} ${t(i)}?`}`, visual: lines(), answer: r, suffix: money ? 'שקלים' : 'ס״מ', check: { gap: i },
    known: [{ v: yu, msg: `זה רק ${money ? `הסכום של ${u}` : `הגובה של ${u}`}. שואלים מה ההפרש בין שני הגרפים.` }, { v: yd, msg: `זה רק ${money ? `הסכום של ${d}` : `הגובה של ${d}`}. שואלים מה ההפרש בין שני הגרפים.` }, { v: r / sy, msg: 'ספרתם משבצות. צריך לקרוא את המספרים שעל הציר האנכי.' }],
    hints: [i ? `מוצאים את $${i}$ ${OVER}, ועולים ישר למעלה. פוגשים שם את שני הגרפים.` : 'ההתחלה היא בצד שמאל של הגרף, על הציר האנכי.', 'קוראים את הערך של כל גרף, ומחשבים את ההפרש.'],
    solution: [{ t: 'קוראים את שני הערכים:' }, { svg: lines({ points: [{ x: i, y: c.Y(f1(i)) }, { x: i, y: c.Y(f2(i)), cls: 'alt' }], guides: i ? [[i, yu], [i, yd]] : [] }) }, { t: `הערכים הם $${yu}$ ו־$${yd}$. מחשבים את ההפרש:` }, { m: `${yu} - ${yd} = ${r}` }],
  });
}
function reading(level, ctx = {}) {
  const t = kind(ctx, 'reading', level === 1 ? ['at', 'top', 'at'] : level === 2 ? ['at', 'when', 'diff', 'say', 'topAt'] : ['long', 'twice', 'two', 'diff', 'two']);
  if (t === 'two') return twoGraphs();
  for (;;) {
    const c = pick(READ)(), q = ASK[t](c, zig(pick(c.shapes), c.nx, 10, c), level);
    if (q) return q;
  }
}

/* ======================================================================
   שלב 4 · הגרף מספר סיפור
   ====================================================================== */
const PART = ['א', 'ב', 'ג', 'ד', 'ה'];
const slopes = nodes => nodes.slice(1).map((p, i) => (p[1] - nodes[i][1]) / (p[0] - nodes[i][0]));
// האותיות של החלקים, ליד האמצע של כל חלק
const partTags = nodes => nodes.slice(1).map(([c, d], i) => { const [a, b] = nodes[i]; return { x: (a + c) / 2, y: (b + d) / 2, text: PART[i] }; });
// הליכה: המרחק מהבית לפי הדקות. כל משבצת היא 5 דקות ו־100 מטרים, ולכן שיפוע 1 הוא 20 מטרים בדקה
const WALK = { x: [0, 40], sx: 5, y: [0, 800], sy: 100, cw: 36, ch: 26, titles: { x: 'הדקות', y: 'המרחק מהבית (במטרים)' } };
const WX = i => 5 * i, WY = j => 100 * j;
const walkPic = (nodes, more = {}) => plane({ ...WALK, segs: [{ pts: nodes.map(([i, j]) => [WX(i), WY(j)]) }, ...(more.hl || []).map(k => ({ pts: [nodes[k], nodes[k + 1]].map(([i, j]) => [WX(i), WY(j)]), cls: 'hl' }))], points: more.points || [], guides: more.guides || [], parts: more.tags === false ? [] : partTags(nodes).map(a => ({ ...a, x: WX(a.x), y: WY(a.y) })), aria: 'גרף של המרחק מהבית לפי הזמן, והחלקים שלו מסומנים באותיות' });
// מסלול הליכה: כל המהירויות שונות זו מזו, ואף אחת לא מהירה מדי. מקום העצירה רחוק מהבית
function walkNodes(shape) {
  for (;;) {
    const nodes = zig(shape, 8, 8, { start: [0, 0], end: shape.endsWith('D') ? [0, 0] : [1, 8], steep: 4 }), m = slopes(nodes).filter(v => v).map(abs);
    if (new Set(m).size === m.length && m.every(v => whole(v * 20 / 5)) && nodes.every(([, j], i) => !i || i === nodes.length - 1 || j >= 2)) return nodes;
  }
}
const PLACES = [['לחברה', 'אצל החברה'], ['לספרייה', 'בספרייה'], ['לגן המשחקים', 'בגן המשחקים'], ['לחנות', 'בחנות']];
// דברים שמשתנים עם הזמן, בשביל "עולה, יורד או לא משתנה"
const TREND = [ // from: השעה או הדקה שבה הגרף מתחיל
  () => ({ intro: 'הגרף מראה את הטמפרטורה בחרמון ביום חורף אחד.', y: 'הטמפרטורה (במעלות)', of: 'לטמפרטורה', w: ['הטמפרטורה עולה', 'הטמפרטורה יורדת', 'הטמפרטורה לא משתנה'], x: 'השעה', at: 'השעה', from: 8, shapes: ['UFD', 'FUD', 'UFU', 'FUF', 'UDF'], start: [1, 5] }),
  () => ({ intro: 'הגרף מראה את גובה המים בגיגית.', y: 'גובה המים (בס״מ)', of: 'לגובה המים', w: ['גובה המים עולה', 'גובה המים יורד', 'גובה המים לא משתנה'], x: 'הדקות', at: 'דקה', from: 0, shapes: ['UFD', 'UDF', 'DFU', 'FUD', 'UFU', 'DUF', 'DFD', 'FUF'], start: [1, 6] }),
  () => { const p = kid(); return { intro: `הגרף מראה כמה ${g(p, 'רחוק', 'רחוקה')} ${p.n} מהבית לאורך היום.`, y: 'המרחק מהבית (בק״מ)', of: 'למרחק מהבית', w: ['המרחק מהבית גדל', 'המרחק מהבית קטן', 'המרחק מהבית לא משתנה'], x: 'השעה', at: 'השעה', from: 8, shapes: ['UFD', 'UDF', 'UFU', 'FUD', 'FUF'], start: [0, 0] }; },
];
const DIRS = ['הגרף עולה', 'הגרף יורד', 'הגרף אופקי'], dirOf = (a, b) => (b > a ? 0 : b < a ? 1 : 2);

// סיפורים קצרים. לכל סיפור צורה: U עולה, F קבוע, D יורד. ציר אחד: אותו נושא, כדי שכל התשובות יתאימו לאותו ציור
const FLOW = { // [צורה, מה קרה]
  home: { y: 'המרחק מהבית', from: { D: 1 }, tell: p => [
    ['UFD', `${p.n} ${g(p, 'הלך', 'הלכה')} לגן המשחקים, ${g(p, 'שיחק', 'שיחקה')} שם ${g(p, 'וחזר', 'וחזרה')} הביתה.`],
    ['UD', `${p.n} ${g(p, 'הלך', 'הלכה')} עד תיבת הדואר, ומיד ${g(p, 'חזר', 'חזרה')} הביתה.`],
    ['FU', `${p.n} ${g(p, 'חיכה', 'חיכתה')} בבית, ואחר כך ${g(p, 'יצא', 'יצאה')} לדרך.`],
    ['DF', `${p.n} ${g(p, 'חזר', 'חזרה')} מבית הספר ${g(p, 'ונשאר', 'ונשארה')} בבית.`],
    ['UFU', `${p.n} ${g(p, 'הלך', 'הלכה')} קצת, ${g(p, 'נח', 'נחה')} על ספסל, ואחר כך ${g(p, 'המשיך', 'המשיכה')} להתרחק מהבית.`],
    ['DFD', `${p.n} ${g(p, 'חזר', 'חזרה')} מבית הספר הביתה, ובדרך ${g(p, 'עצר', 'עצרה')} לנוח.`],
  ] },
  bath: { y: 'כמות המים באמבטיה', from: { D: 1 }, tell: () => [
    ['UFD', 'מילאו את האמבטיה, התרחצו, ואחר כך הוציאו את כל המים.'],
    ['UF', 'מילאו את האמבטיה, ואז סגרו את הברז.'],
    ['UD', 'מילאו את האמבטיה, ומיד הוציאו את כל המים.'],
    ['FD', 'האמבטיה הייתה מלאה, ורק אחרי כמה זמן הוציאו את המים.'],
    ['UFU', 'פתחו את הברז, סגרו אותו לכמה דקות, ואז המשיכו למלא.'],
    ['DFU', 'הוציאו את כל המים, חיכו קצת, ואז מילאו את האמבטיה שוב.'],
  ] },
  phone: { y: 'הסוללה של הטלפון', from: { D: 1 }, tell: () => [
    ['DU', 'השתמשו בטלפון עד שהסוללה כמעט נגמרה, ומיד חיברו אותו למטען.'],
    ['DFU', 'השתמשו בטלפון, כיבו אותו לכמה שעות, ואז חיברו אותו למטען.'],
    ['UF', 'הטעינו את הטלפון עד שהיה מלא, והשאירו אותו מחובר למטען.'],
    ['UD', 'הטעינו את הטלפון, ואז השתמשו בו עד שהסוללה נגמרה.'],
    ['UFD', 'הטעינו את הטלפון, השאירו אותו מלא במטען, ואחר כך השתמשו בו.'],
    ['DFD', 'השתמשו בטלפון, כיבו אותו לכמה שעות, ואחר כך השתמשו בו שוב.'],
  ] },
  lift: { y: 'הגובה של המעלית', from: { D: 1 }, tell: () => [
    ['UFU', 'המעלית עלתה, עצרה בקומה אחת, והמשיכה לעלות.'],
    ['UFD', 'המעלית עלתה לקומה האחרונה, עמדה שם, וירדה.'],
    ['DFD', 'המעלית ירדה, עצרה בקומה אחת, והמשיכה לרדת.'],
    ['DFU', 'המעלית ירדה לקומת הכניסה, עמדה שם, ועלתה.'],
    ['FU', 'המעלית עמדה בקומת הכניסה, ואז עלתה.'],
    ['FD', 'המעלית עמדה בקומה האחרונה, ואז ירדה.'],
  ] },
};
const WORDS = { U: 'עולה', F: 'אופקי', D: 'יורד' };
const inWords = shape => [...shape].map(s => WORDS[s]).join(', ואז '); // "עולה, ואז אופקי, ואז יורד"
// גרף בלי מספרים. הגבהים קבועים לכל צורה, כדי שההבדל בין הציורים יהיה רק בצורה
function bareNodes(shape) {
  const w = { 2: [0, 5, 10], 3: [0, 3.6, 6.6, 10] }[shape.length], start = shape[0] === 'D' || shape === 'FD' ? 8 : 0, ys = [start];
  [...shape].forEach((s, i) => { const y = ys[i], last = i === shape.length - 1, more = [...shape.slice(i + 1)].includes(s); ys.push(s === 'F' ? y : s === 'U' ? (more ? 4 : 8) : more ? 4 : 0); });
  return ys.map((y, i) => [w[i], y]);
}
const bare = (shape, titles, big) => plane({ x: [0, 10], y: [0, 9], bare: true, cw: big ? 24 : 13, ch: big ? 16 : 10, titles: big ? titles : undefined, names: ['', ''], segs: [{ pts: bareNodes(shape) }], aria: `גרף: ${inWords(shape)}` });

function story(level, ctx = {}) {
  const t = kind(ctx, 'story', level === 1 ? ['trend', 'part', 'trend'] : level === 2 ? ['pics', 'tell', 'still', 'part', 'home'] : ['fast', 'rate', 'pics', 'total', 'tell', 'rate']);
  if (t === 'trend' || (t === 'part' && level === 1)) { // עולה, יורד או לא משתנה
    const c = pick(TREND)(), nodes = zig(pick(c.shapes), 8, 8, { start: c.start, end: [0, 8] }).map(([a, b]) => [a + c.from, b]), k = rnd(0, nodes.length - 2), [p, q] = [nodes[k], nodes[k + 1]], d = dirOf(p[1], q[1]);
    const view = { x: [c.from, c.from + 8], y: [0, 8], cw: 34, ch: 24, titles: { x: c.x, y: c.y } }, draw = (hl, tags) => plane({ ...view, segs: [{ pts: nodes }, ...(hl ? [{ pts: [p, q], cls: 'hl' }] : [])], parts: tags ? partTags(nodes) : [], aria: `גרף: ${c.y}` });
    if (t === 'trend') return choT({
      prompt: `${c.intro}\nמה קורה ${c.of} בין ${c.at} $${p[0]}$ ל${c.at.replace(/^ה/, '')} $${q[0]}$?`, visual: draw(), ...fixed(c.w, d), check: { trend: [p[0], q[0]] },
      hints: [`מוצאים על הציר האופקי את $${p[0]}$ ואת $${q[0]}$, ומסתכלים רק על החלק של הגרף שביניהם.`, 'קוראים את הגרף משמאל לימין: האם הקו עולה, יורד או אופקי?'],
      solution: [{ t: 'קוראים משמאל לימין את החלק המודגש:' }, { svg: draw(true) }, { t: `${DIRS[d]}, ולכן ${c.w[d]}.` }],
    });
    const ds = slopes(nodes).map(m => dirOf(0, m)); // באיזה חלק... תשובה אחת בלבד
    const only = [0, 1, 2].filter(v => ds.filter(x => x === v).length === 1), v = pick(only), i = ds.indexOf(v);
    return partQ({ prompt: `${c.intro}\nבאיזה חלק של הגרף ${c.w[v]}?`, n: ds.length, k: i, visual: draw(false, true), check: { dir: v }, hints: ['קוראים את הגרף משמאל לימין.', `מחפשים חלק שבו ${DIRS[v]}.`], solution: [{ svg: plane({ ...view, segs: [{ pts: nodes }, { pts: [nodes[i], nodes[i + 1]], cls: 'hl' }], parts: partTags(nodes), aria: `גרף: ${c.y}` }) }, { t: `${v === 2 ? 'רק חלק אחד אופקי' : `רק בחלק אחד ${DIRS[v]}`}. זה חלק ${PART[i]}.` }] });
  }
  if (t === 'pics' || t === 'tell') {
    const key = pick(['home', 'home', 'bath', 'phone', 'lift']), F = FLOW[key], all = shuffle(F.tell(kid())), [shape, say] = all[0], titles = { x: 'הזמן', y: F.y };
    const steps = [{ t: `עוברים על הסיפור לפי הסדר. ${{ home: 'כשמתרחקים מהבית הגרף עולה, כשחוזרים הוא יורד, וכשנמצאים במקום אחד הוא אופקי.', bath: 'כשממלאים הגרף עולה, כשמוציאים מים הוא יורד, וכשלא נוגעים במים הוא אופקי.', phone: 'כשמטעינים הגרף עולה, כשמשתמשים בטלפון הוא יורד, וכשהסוללה לא משתנה הוא אופקי.', lift: 'כשהמעלית עולה גם הגרף עולה, כשהיא יורדת הוא יורד, וכשהיא עומדת הוא אופקי.' }[key]}` }];
    const hints = [`הציר האופקי הוא הזמן, והציר האנכי הוא "${F.y}". קוראים משמאל לימין.`, { home: 'מתי מתרחקים מהבית? מתי מתקרבים? מתי נמצאים במקום אחד?', bath: 'מתי יש יותר ויותר מים? מתי יש פחות ופחות? מתי הכמות לא משתנה?', phone: 'מתי הסוללה מתמלאת? מתי היא מתרוקנת? מתי היא לא משתנה?', lift: 'מתי המעלית עולה? מתי היא יורדת? מתי היא עומדת?' }[key]];
    if (t === 'tell') {
      const q = choose(say, all.slice(1).map(a => a[1]));
      return choT({ prompt: 'איזה סיפור מתאים לגרף?', visual: bare(shape, titles, true), ...q, check: { tell: shape }, hints, solution: [...steps, { t: `כאן הגרף ${inWords(shape)}. הסיפור שמתאים:` }, { t: say }] });
    }
    const near = { UFD: ['UD', 'DFU', 'UF'], UD: ['UFD', 'DU', 'UF'], FU: ['UF', 'UFU', 'FD'], DF: ['FD', 'UF', 'DFD'], UFU: ['UF', 'UFD', 'DFD'], DFD: ['DF', 'DFU', 'UFU'], UF: ['FU', 'DF', 'UFD'], FD: ['DF', 'FU', 'UFD'], DFU: ['DU', 'UFD', 'DF'], DU: ['UD', 'DFU', 'DF'] }[shape];
    return choP({ prompt: `${say}\nבציור, הציר האופקי הוא הזמן, והציר האנכי הוא "${F.y}". איזה גרף מתאים לסיפור?`, ...choose(bare(shape), near.map(n => bare(n))), check: { shape }, hints, solution: [...steps, { t: `לכן הגרף ${inWords(shape)}:` }, { svg: bare(shape, titles, true) }] });
  }
  // הליכה עם מספרים
  const p = kid(), [to, there] = pick(PLACES), nodes = walkNodes(t === 'part' || t === 'fast' ? pick(['UFD', 'UFUD', 'UFDD', 'UUFD']) : t === 'rate' ? pick(['UFD', 'UUFD', 'UFUD']) : 'UFD'), m = slopes(nodes);
  const intro = `${p.n} ${g(p, 'יצא', 'יצאה')} מהבית ${g(p, 'וחזר', 'וחזרה')}. הגרף מראה את המרחק ${g(p, 'שלו', 'שלה')} מהבית.`;
  if (t === 'part') {
    const ds = m.map(v => dirOf(0, v)), v = pick([0, 1, 2].filter(x => ds.filter(y => y === x).length === 1)), i = ds.indexOf(v), q = [`${g(p, 'התרחק', 'התרחקה')} ${p.n} מהבית`, `${g(p, 'התקרב', 'התקרבה')} ${p.n} הביתה`, `${g(p, 'עמד', 'עמדה')} ${p.n} במקום אחד`][v];
    return partQ({ prompt: `${intro}\nבאיזה חלק ${q}?`, n: m.length, k: i, visual: walkPic(nodes), check: { dir: v }, hints: ['קוראים את הגרף משמאל לימין. המרחק מהבית כתוב על הציר האנכי.', ['כשמתרחקים מהבית, המרחק גדל והגרף עולה.', 'כשמתקרבים הביתה, המרחק קטן והגרף יורד.', 'כשעומדים במקום אחד, המרחק לא משתנה והגרף אופקי.'][v]], solution: [{ t: ['כשהמרחק מהבית גדל, הגרף עולה:', 'כשהמרחק מהבית קטן, הגרף יורד:', 'כשהמרחק מהבית לא משתנה, הגרף אופקי:'][v] }, { svg: walkPic(nodes, { hl: [i] }) }, { t: `זה חלק ${PART[i]}.` }] });
  }
  if (t === 'fast') {
    const i = m.map(abs).indexOf(Math.max(...m.map(abs)));
    return partQ({
      prompt: `${intro}\nבאיזה חלק ${g(p, 'הלך', 'הלכה')} ${p.n} הכי מהר?`, n: m.length, k: i, visual: walkPic(nodes), check: { fast: 1 },
      hints: [`הולכים מהר כשעוברים הרבה מטרים במעט זמן. לא חשוב אם ${g(p, 'הוא מתרחק', 'היא מתרחקת')} מהבית או ${g(p, 'חוזר', 'חוזרת')}.`, 'בגרף, הליכה מהירה היא קו תלול יותר.'],
      solution: [{ t: 'מחשבים כמה מטרים בכל דקה, בכל חלק:' }, { table: { head: ['החלק', 'מטרים', 'דקות', 'מטרים בכל דקה'], rows: m.map((v, k) => [PART[k], `$${WY(abs(nodes[k + 1][1] - nodes[k][1]))}$`, `$${WX(nodes[k + 1][0] - nodes[k][0])}$`, `$${abs(v) * 20}$`]) } }, { svg: walkPic(nodes, { hl: [i] }) }, { t: `הקו התלול ביותר הוא חלק ${PART[i]}.` }],
    });
  }
  if (t === 'rate') { // כמה מטרים בכל דקה בחלק אחד
    const list = m.map((v, k) => k).filter(k => m[k]), i = pick(list), [[a, b], [c, d]] = [nodes[i], nodes[i + 1]], dist = WY(abs(d - b)), time = WX(c - a), r = dist / time;
    return num({
      prompt: `${intro}\nכמה מטרים ${g(p, 'הלך', 'הלכה')} ${p.n} בכל דקה בחלק ${PART[i]}?`, visual: walkPic(nodes), answer: r, suffix: 'מטרים', check: { rate: i },
      known: [{ v: dist, msg: `זה המרחק בכל החלק, ב־${time} דקות. שואלים כמה מטרים בכל דקה.` }, b && d > b && whole(WY(d) / time) && { v: WY(d) / time, msg: `בתחילת החלק ${g(p, 'הוא כבר היה', 'היא כבר הייתה')} במרחק ${WY(b)} מטרים מהבית. מחשבים רק כמה השתנה המרחק בחלק הזה.` }],
      hints: [`כמה מטרים השתנה המרחק בחלק ${PART[i]}, וכמה דקות זה לקח?`, `המרחק השתנה ב־$${dist}$ מטרים, וזה לקח $${time}$ דקות. כמה זה בכל דקה?`],
      solution: [{ svg: walkPic(nodes, { hl: [i] }) }, { t: `בחלק ${PART[i]} המרחק מהבית השתנה:` }, { m: `${WY(Math.max(b, d))} - ${WY(Math.min(b, d))} = ${dist}` }, { t: 'הזמן שעבר:' }, { m: `${WX(c)} - ${WX(a)} = ${time}` }, { t: 'מחלקים את המטרים במספר הדקות:' }, { m: `${dist} : ${time} = ${r}` }],
    });
  }
  const top = nodes[1][1], x1 = WX(nodes[1][0]), x2 = WX(nodes[2][0]), tale = `${p.n} ${g(p, 'הלך', 'הלכה')} ${to} ${g(p, 'וחזר', 'וחזרה')} הביתה. הגרף מראה את המרחק ${g(p, 'שלו', 'שלה')} מהבית.`;
  if (t === 'still') return num({ // כמה זמן עמדו במקום אחד
    prompt: `${tale}\nכמה דקות ${g(p, 'היה', 'הייתה')} ${p.n} ${there}?`, visual: walkPic(nodes, { tags: false }), answer: x2 - x1, suffix: 'דקות', check: { still: 1 },
    known: [{ v: x2, msg: `זה הזמן מהיציאה מהבית. ${g(p, 'הוא הגיע', 'היא הגיעה')} רק אחרי ${x1} דקות.` }, { v: x1, msg: 'זה הזמן שלקחה ההליכה לשם. שואלים כמה זמן המרחק לא השתנה.' }, { v: 40 - x2, msg: 'זה הזמן שלקחה הדרך חזרה. שואלים כמה זמן המרחק לא השתנה.' }],
    hints: [`כל הזמן ש${p.n} ${there}, המרחק מהבית לא משתנה. איך זה נראה בגרף?`, `החלק האופקי מתחיל בדקה $${x1}$. באיזו דקה הוא נגמר?`],
    solution: [{ t: `${there[0] === 'א' ? 'אצל החברה' : `כש${p.n} ${there}`} המרחק מהבית לא משתנה, והגרף אופקי:`.replace(/^אצל החברה המרחק/, `כש${p.n} אצל החברה המרחק`) }, { svg: walkPic(nodes, { hl: [1], tags: false }) }, { t: `החלק האופקי מתחיל בדקה $${x1}$ ונגמר בדקה $${x2}$:` }, { m: `${x2} - ${x1} = ${x2 - x1}` }],
  });
  if (t === 'home') return num({ // כמה זמן לקחה הדרך חזרה
    prompt: `${tale}\nכמה דקות נמשכה הדרך חזרה?`, visual: walkPic(nodes, { tags: false }), answer: 40 - x2, suffix: 'דקות', check: { back: 1 },
    known: [{ v: 40, msg: 'זה הזמן מהיציאה מהבית ועד החזרה. שואלים רק על הדרך חזרה.' }, { v: x1, msg: 'זה הזמן של הדרך הלוך. שואלים על הדרך חזרה.' }, { v: x2, msg: `זו הדקה שבה ${g(p, 'הוא התחיל', 'היא התחילה')} לחזור. כמה זמן עבר עד שהמרחק היה 0?` }],
    hints: ['בדרך חזרה המרחק מהבית קטן, והגרף יורד.', `הגרף מתחיל לרדת בדקה $${x2}$. מתי המרחק מהבית הוא $0$?`],
    solution: [{ t: 'בדרך חזרה הגרף יורד, עד שהמרחק מהבית הוא $0$:' }, { svg: walkPic(nodes, { hl: [2], tags: false }) }, { t: `הדרך חזרה מתחילה בדקה $${x2}$ ונגמרת בדקה $40$:` }, { m: `40 - ${x2} = ${40 - x2}` }],
  });
  return num({ // כמה מטרים בסך הכול
    prompt: `${tale}\nכמה מטרים ${g(p, 'הלך', 'הלכה')} ${p.n} בסך הכול, הלוך וחזור?`, visual: walkPic(nodes, { tags: false }), answer: WY(2 * top), suffix: 'מטרים', check: { total: 1 },
    known: [{ v: WY(top), msg: 'זה המרחק רק לכיוון אחד. צריך להוסיף גם את הדרך חזרה.' }, { v: 40, msg: 'זה מספר הדקות. שואלים על המטרים.' }],
    hints: ['מה היה המרחק הגדול ביותר מהבית? זו הדרך הלוך.', 'גם בדרך חזרה הולכים את אותו מרחק.'],
    solution: [{ t: `המרחק הגדול ביותר מהבית הוא $${WY(top)}$ מטרים:` }, { svg: walkPic(nodes, { points: [{ x: x1, y: WY(top), cls: 'alt' }], guides: [[x1, WY(top)]], tags: false }) }, { t: 'זו הדרך הלוך, וזו גם הדרך חזרה:' }, { m: `${WY(top)} + ${WY(top)} = ${WY(2 * top)}` }],
  });
}
const partQ = ({ n, k, ...o }) => choT({ ...o, ...fixed(PART.slice(0, n).map(c => `חלק ${c}`), k) });

/* ======================================================================
   שלב 5 · מביטוי לטבלה
   ====================================================================== */
const EACH = 'מציבים כל ערך של $x$ במשוואה, ומחשבים את $y$:';
function rule(level) { // רמה 1: מספרים חיוביים. רמה 2: גם מחסרים. רמה 3: גם מקדם שלילי
  const a = level === 3 && rnd(0, 1) ? -rnd(1, 4) : rnd(2, level === 1 ? 5 : 6), b = level === 1 ? rnd(0, 9) : pick([-7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8]);
  return { a, b, rev: a < 0 && b > 0 };
}
// טעויות נפוצות בהצבה: מחברים במקום לכפול, או מוסיפים לפני שכופלים
const slips = (R, f) => [
  { v: f(x => (x === 0 ? R.a + R.b : val(R, x))), msg: `כשכופלים ב־0 מקבלים 0, ולא ${tx(R.a)}.` },
  { v: f(x => (x < 0 ? R.a * -x + R.b : val(R, x))), msg: R.a > 0 ? 'שימו לב לסימנים: כשכופלים מספר חיובי במספר שלילי, יוצא מספר שלילי.' : 'שימו לב לסימנים: כשכופלים שני מספרים שליליים, יוצא מספר חיובי.' },
  R.b && { v: f(x => R.a * (x + R.b)), msg: 'קודם כופלים, ורק אחר כך מוסיפים או מחסרים.' },
  { v: f(x => R.a + x + R.b), msg: `${tx(term(R.a, 'x'))} זה ${tx(R.a)} כפול x, ולא חיבור.` },
].filter(Boolean);
function fillQ(R, xs, given) { // given: כמה שורות כבר מלאות
  return tableQ({
    prompt: `השלימו את הטבלה לפי המשוואה:\n$${eqn(R)}$`, rows: xs.map((x, i) => [`$${x}$`, i < given ? `$${val(R, x)}$` : null]), answer: xs.slice(given).map(x => val(R, x)), boxes: { noMinus: xs.every(x => val(R, x) >= 0) }, check: { rule: eqn(R), xs: xs.slice(given) },
    known: slips(R, f => xs.slice(given).map(f)),
    hints: ['בכל שורה מציבים את $x$ במשוואה, ומחשבים את $y$.', given ? `השורה הראשונה כבר מלאה:\n$${calc(R, xs[0])}$` : `למשל, כש־$x$ הוא $${xs[0]}$ מחשבים:\n$${put(R.a, R.b, xs[0], R.rev)}$`],
    solution: [{ t: EACH }, ...xs.map(x => ({ m: calc(R, x) })), { svg: xyTable(rows(R, xs)) }],
  });
}
// סיפורים: מתחילים מ־b, וכל פעם מוסיפים a (או מורידים). [המחיר של אחד, ההתחלה, הסיפור, השאלה, מה זה y]
const RULES = [
  () => { const a = rnd(5, 12), b = pick([20, 25, 30, 40]); return { a, b, tell: `הכניסה ללונה פארק עולה $${b}$ ₪, וכל מתקן עולה $${a}$ ₪.`, ask: 'כתבו משוואה למחיר $y$, בשקלים, של כניסה ו־$x$ מתקנים.', per: 'בכל מתקן', first: 'הכניסה' }; },
  () => { const a = rnd(3, 6), b = rnd(10, 15); return { a, b, tell: `נסיעה במונית עולה $${b}$ ₪ בהתחלה, ועוד $${a}$ ₪ לכל קילומטר.`, ask: 'כתבו משוואה למחיר $y$, בשקלים, של נסיעה של $x$ קילומטרים.', per: 'בכל קילומטר', first: 'המחיר בהתחלה' }; },
  () => { const p = kid(), a = pick([10, 15, 20, 25]), b = pick([30, 50, 60, 80]); return { a, b, tell: `ל${p.n} יש $${b}$ ₪ בקופה. בכל שבוע ${g(p, 'הוא מוסיף', 'היא מוסיפה')} עוד $${a}$ ₪.`, ask: 'כתבו משוואה לסכום $y$ שיהיה בקופה אחרי $x$ שבועות.', per: 'בכל שבוע', first: 'מה שיש כבר בקופה' }; },
  () => { const a = rnd(2, 4), b = rnd(5, 12); return { a, b, tell: `הגובה של צמח הוא $${b}$ ס״מ. בכל שבוע הוא גדל ב־$${a}$ ס״מ.`, ask: 'כתבו משוואה לגובה $y$ של הצמח, בס״מ, אחרי $x$ שבועות.', per: 'בכל שבוע', first: 'הגובה בהתחלה' }; },
  () => { const a = -rnd(2, 3), b = pick([18, 20, 24, 25]); return { a, b, tell: `הגובה של נר הוא $${b}$ ס״מ. כשהוא דולק, הוא מתקצר ב־$${-a}$ ס״מ בכל שעה.`, ask: 'כתבו משוואה לגובה $y$ של הנר, בס״מ, אחרי $x$ שעות.', per: 'בכל שעה', first: 'הגובה בהתחלה' }; },
  () => { const a = -pick([5, 10, 15]), b = pick([100, 120, 150]); return { a, b, tell: `בכרטיס לבריכה יש $${b}$ ₪. כל כניסה עולה $${-a}$ ₪.`, ask: 'כתבו משוואה לסכום $y$ שיישאר בכרטיס אחרי $x$ כניסות.', per: 'בכל כניסה', first: 'הסכום בהתחלה' }; },
];
function table(level, ctx = {}) {
  const t = kind(ctx, 'table', level === 1 ? ['one', 'fill', 'fill'] : level === 2 ? ['fill', 'back', 'fit', 'story', 'one'] : ['fill', 'write', 'wrong', 'back', 'story', 'fit']);
  if (t === 'one') {
    const R = rule(level), x = level === 1 ? rnd(2, 9) : pick([-5, -4, -3, -2, -1, 0]), v = val(R, x);
    return num({
      prompt: `$${eqn(R)}$\nמה הערך של $y$ כש־$x$ הוא $${x}$?`, answer: v, noMinus: level === 1, check: { val: `${R.a} * (${x}) + (${R.b})` }, known: slips(R, f => f(x)),
      hints: [`מציבים $${x}$ במקום $x$.`, `מחשבים:\n$${put(R.a, R.b, x, R.rev)}$`], solution: [{ t: `מציבים $${x}$ במקום $x$:` }, { m: `y = ${put(R.a, R.b, x, R.rev)}` }, { m: `y = ${v}` }],
    });
  }
  if (t === 'fill') {
    const R = rule(level), xs = level === 1 ? pick([[0, 1, 2, 3], [0, 1, 2, 5], [1, 2, 3, 4], [0, 2, 4, 6]]) : level === 2 ? pick([[-2, -1, 0, 1], [-1, 0, 1, 2], [-3, -1, 0, 2]]) : pick([[-2, 0, 1, 3], [-3, -1, 1, 4], [-2, -1, 0, 5]]);
    return fillQ(R, xs, level === 1 ? 1 : 0);
  }
  if (t === 'back') { // יודעים את y, ומחפשים את x
    const R = rule(level), x = level === 2 ? rnd(2, 9) : pick([-5, -4, -3, -2, 2, 3, 4, 6]), v = val(R, x), S = [{ t: `מציבים $${v}$ במקום $y$, ופותרים:` }, { m: `${side(R.a, R.b, R.rev)} = ${v}` }];
    if (R.b) S.push({ t: `${R.b > 0 ? `מחסרים $${R.b}$ משני האגפים` : `מוסיפים $${-R.b}$ לשני האגפים`}:` }, { m: `${term(R.a, 'x')} = ${v - R.b}` });
    if (R.a !== 1) S.push({ t: `מחלקים את שני האגפים ב־$${neg(R.a)}$:` }, { m: `x = ${x}` });
    return num({
      prompt: `$${eqn(R)}$\nאיזה $x$ מתאים כש־$y$ הוא $${v}$?`, answer: x, label: 'x =', labelDir: 'ltr', noMinus: false, check: { back: [R.a, R.b, v] },
      known: [{ v: val(R, v), msg: `הצבתם ${tx(v)} במקום x. כאן ${tx(v)} הוא הערך של y.` }, R.b && whole((v + R.b) / R.a) && { v: (v + R.b) / R.a, msg: `כדי להיפטר מה־${tx(`${sg(R.b)} ${abs(R.b)}`)} עושים את הפעולה ההפוכה בשני האגפים.` }].filter(Boolean),
      hints: [`כאן יודעים את $y$, ולא את $x$. מציבים $${v}$ במקום $y$, ומקבלים משוואה עם נעלם אחד.`, `פותרים את המשוואה:\n$${side(R.a, R.b, R.rev)} = ${v}$`], solution: S,
    });
  }
  if (t === 'fit') { // איזו משוואה מתאימה לטבלה
    const R = rule(level), xs = level === 2 ? [1, 2, 3, 4] : pick([[-1, 0, 1, 2], [-2, -1, 1, 3]]), first = xs[0], at = val(R, first), others = [], push = (a, b) => { const o = { a, b, rev: a < 0 && b > 0 }; if (a && xs.some(x => val(o, x) !== val(R, x)) && !others.some(q => eqn(q) === eqn(o))) others.push(o); };
    push(R.a + 1, at - (R.a + 1) * first); // מתאימה רק לשורה הראשונה
    push(R.a, R.b + pick([1, 2, -1])); push(R.b, R.a); push(R.a - 1, at - (R.a - 1) * first); push(-R.a, R.b); push(R.a + 2, R.b);
    return cho({
      prompt: 'איזו משוואה מתאימה לכל השורות בטבלה?', visual: xyTable(rows(R, xs)), ...choose(eqn(R), others.map(eqn)), check: { fit: rows(R, xs) },
      hints: ['מציבים $x$ מאחת השורות בכל משוואה, ובודקים אם יוצא $y$ שבטבלה.', 'משוואה שמתאימה לשורה אחת עדיין לא מתאימה לכולן. בודקים גם שורה נוספת.'],
      solution: [{ t: 'בודקים את כל השורות במשוואה שמתאימה:' }, ...xs.map(x => ({ m: calc(R, x) })), { t: 'כל התוצאות מופיעות בטבלה, ולכן המשוואה היא:' }, { m: eqn(R) }],
    });
  }
  if (t === 'story') {
    const s = pick(RULES.slice(0, level === 2 ? 4 : 6))(), { a, b } = s, R = { a, b, rev: a < 0 }, add = a > 0 ? 'מוסיפים' : 'מורידים';
    return eqnQ({
      prompt: `${s.tell}\n${s.ask}`, answer: lin(a, b), check: { story: [a, b] },
      known: [{ v: lin(b, a), msg: `החלפתם בין שני המספרים. כופלים את x במספר ש${add} ${s.per}.` }, { v: lin(a, 0), msg: `זה רק החלק שמשתנה. חסר המספר הקבוע: ${s.first}.` }, { v: lin(abs(a), b), msg: 'כאן הסכום או הגובה קטן בכל פעם, ולכן מחסרים.' }, { v: lin(0, a + b), msg: 'חסר x. המשוואה צריכה להתאים לכל מספר, ולא רק לאחד.' }],
      hints: [`מה המספר הקבוע, שלא תלוי ב־$x$? וכמה ${add} ${s.per}?`, `נסו עם מספרים. כש־$x$ הוא $2$ מחשבים:\n$${put(a, b, 2, R.rev)}$\nמה כותבים כשבמקום $2$ יש $x$?`],
      solution: [{ t: `המספר הקבוע הוא $${b}$. ${s.per} ${add} $${abs(a)}$, ולכן כופלים את $${abs(a)}$ ב־$x$:` }, { m: eqn(R) }],
    });
  }
  if (t === 'write') { // כותבים משוואה לפי טבלה
    const R = rule(3), xs = pick([[0, 1, 2, 3], [0, 1, 2, 4], [-1, 0, 1, 2]]), i = xs.indexOf(0);
    return eqnQ({
      prompt: 'כתבו משוואה שמתאימה לכל השורות בטבלה.', visual: xyTable(rows(R, xs)), answer: lin(R.a, R.b), check: { fit: rows(R, xs) },
      known: [{ v: lin(R.b, R.a), msg: 'החלפתם בין המספרים. הציבו x מאחת השורות ובדקו אם יוצא ה־y שבטבלה.' }, { v: lin(R.a, 0), msg: 'הקפיצה נכונה. עכשיו בדקו את השורה שבה x הוא 0, ומצאו מה עוד צריך להוסיף או להחסיר.' }, { v: lin(-R.a, R.b), msg: `בדקו את הסימן: כש־x גדל, האם y גדל או קטן?` }],
      hints: ['מסתכלים על השורה שבה $x$ הוא $0$. ה־$y$ שלה הוא המספר שבלי $x$.', `כש־$x$ גדל ב־$1$, $y$ ${R.a > 0 ? 'גדל' : 'קטן'} ב־$${abs(R.a)}$. זה המספר שכופלים ב־$x$.`],
      solution: [{ t: `כש־$x$ הוא $0$, $y$ הוא $${R.b}$. כש־$x$ גדל ב־$1$, $y$ ${R.a > 0 ? 'גדל' : 'קטן'} ב־$${abs(R.a)}$:` }, { svg: xyTable(rows(R, xs), { on: i }) }, { m: `y = ${str(R.a, R.b)}` }],
    });
  }
  // בטבלה יש טעות אחת
  const R = rule(3), xs = pick([[-1, 0, 1, 2], [-2, 0, 1, 3], [0, 1, 2, 3]]), i = rnd(0, 3), x = xs[i], good = val(R, x);
  let bad = pick([R.a + x + R.b, R.a * (x + R.b), -good, R.a * -x + R.b, good + 2]);
  if (bad === good) bad = good + pick([2, -2, 3]);
  const shown = rows(R, xs).map((r, k) => (k === i ? [r[0], bad] : r));
  return cho({
    prompt: `הטבלה מתאימה למשוואה הזו, אבל בשורה אחת יש טעות:\n$${eqn(R)}$\nבאיזו שורה?`, visual: xyTable(shown), ...fixed(xs.map(v => `x = ${v}`), i), check: { wrong: [R.a, R.b] },
    hints: ['מציבים את $x$ של כל שורה במשוואה, ובודקים אם יוצא $y$ שבטבלה.', `למשל, בשורה שבה $x$ הוא $${xs[(i + 1) % 4]}$, המספר נכון:\n$${calc(R, xs[(i + 1) % 4])}$`],
    solution: [{ t: EACH }, ...xs.map(v => ({ m: calc(R, v) })), { t: `רק בשורה אחת כתוב מספר אחר: במקום $${good}$ כתוב שם $${bad}$. זו השורה שבה:` }, { m: `x = ${x}` }],
  });
}

/* ======================================================================
   שלב 6 · מטבלה לגרף
   ====================================================================== */
const TO_PT = 'כל שורה בטבלה היא נקודה: קודם $x$, ואחריו $y$.';
// ישר שעובר בנקודות של הרשת, וכל הנקודות שלו נמצאות בציור
function ruleIn(view, xs, slopesList, bs) { for (;;) { const R = { a: pick(slopesList), b: pick(bs) }; R.rev = R.a < 0 && R.b > 0; if (xs.every(x => val(R, x) >= view.y[0] && val(R, x) <= view.y[1])) return R; } }
function plot(level, ctx = {}) {
  const t = kind(ctx, 'plot', level === 1 ? ['plot', 'read', 'plot'] : level === 2 ? ['compute', 'on', 'match', 'odd', 'miss', 'read'] : ['compute', 'match', 'missX', 'on', 'odd', 'compute']);
  const V = level === 1 ? { x: [0, 6], y: [0, 9], ch: 30 } : { x: [-4, 4], y: [-6, 6], ch: 28, cw: 34 }, line = (R, more = {}) => plane({ ...V, lines: [{ m: R.a, b: R.b }], ...more });
  if (t === 'plot' || t === 'compute') {
    const xs = level === 1 ? pick([[0, 1, 2, 3], [1, 2, 3, 4], [0, 2, 3, 5]]) : level === 2 ? pick([[0, 1, 2], [1, 2, 3], [-1, 0, 1]]) : pick([[-2, -1, 0, 1], [-1, 0, 1, 2], [-2, 0, 1, 3]]), R = ruleIn(V, xs, level === 1 ? [1, 1, 2, 2, 3] : level === 2 ? [1, 2, 2, 3] : [-3, -2, -1, 2, 3], level === 1 ? [0, 1, 2, 3, 4] : [-4, -3, -2, -1, 1, 2, 3, 4]);
    const comp = t === 'compute', table2 = { svg: xyTable(rows(R, xs)) };
    return gridQ({
      prompt: comp ? `$${eqn(R)}$\nסמנו את הנקודות של הגרף שבהן $x$ הוא ${list(xs)}.` : 'סמנו במערכת הצירים את כל הנקודות שבטבלה.', visual: comp ? '' : xyTable(rows(R, xs)), view: V, mode: 'points', pts: xs.map(x => [x, val(R, x)]), check: comp ? { compute: eqn(R), xs } : { plot: 1 },
      hints: comp ? ['קודם מחשבים את $y$ של כל נקודה: מציבים כל $x$ במשוואה.', `למשל:\n$${calc(R, xs[0])}$\nזו הנקודה ${P(xs[0], val(R, xs[0]))}.`] : [TO_PT, `השורה הראשונה היא הנקודה ${P(xs[0], val(R, xs[0]))}.`],
      solution: [...(comp ? [{ t: EACH }, ...xs.map(x => ({ m: calc(R, x) })), table2] : [{ t: `${TO_PT} הנקודות הן ${xs.map(x => P(x, val(R, x))).join(', ').replace(/, (?=\$\([^$]*\$$)/, ' ו־')}:` }]), { svg: line(R, { lines: [{ m: R.a, b: R.b, cls: 'dash' }], points: dots(R, xs) }) }, { t: 'שימו לב: כל הנקודות נמצאות על ישר אחד.' }],
    });
  }
  if (t === 'read') { // טבלה לפי גרף
    const xs = level === 1 ? pick([[0, 1, 2], [0, 1, 3], [1, 2, 4]]) : pick([[-1, 0, 2], [-2, 0, 1], [-1, 1, 2]]), R = ruleIn(V, xs, level === 1 ? [1, 2, 2, 3] : [-2, -1, 1, 2, 3], level === 1 ? [0, 1, 2, 3, 4] : [-3, -2, -1, 1, 2, 3]);
    return tableQ({
      prompt: 'השלימו את הטבלה לפי הגרף.', visual: line(R), rows: xs.map(x => [`$${x}$`, null]), answer: xs.map(x => val(R, x)), boxes: { noMinus: level === 1 }, check: { read: xs },
      hints: ['בכל שורה מוצאים את $x$ על ציר ה־$x$, והולכים ישר למעלה או למטה עד הגרף. משם הולכים אל ציר ה־$y$.', `למשל, כש־$x$ הוא $${xs[0]}$ מגיעים לנקודה ${P(xs[0], val(R, xs[0]))}.`],
      solution: [{ t: 'מוצאים את הנקודות של הגרף, וקוראים את ה־$y$ של כל נקודה:' }, { svg: line(R, { points: dots(R, xs, true) }) }, { svg: xyTable(rows(R, xs)) }],
    });
  }
  if (t === 'match') { // איזה גרף מתאים למשוואה
    let R, near;
    do { R = { a: pick([-2, -1, 1, 2]), b: pick([-2, -1, 1, 2]) }; near = shuffle([[-R.a, R.b], [R.a, -R.b], [-R.a, -R.b], [R.a > 0 ? 3 - R.a : -3 - R.a, R.b]]).map(([a, b]) => ({ a, b })); } while (0);
    R.rev = R.a < 0 && R.b > 0;
    return choP({
      prompt: `איזה גרף מתאים למשוואה הזו?\n$${eqn(R)}$`, ...choose(linePic(R), near.map(linePic)), check: { match: [R.a, R.b] },
      hints: ['מחשבים שתי נקודות, למשל כש־$x$ הוא $0$ וכש־$x$ הוא $1$, ומחפשים את הגרף שעובר בשתיהן.', `הנקודה הראשונה:\n$${calc(R, 0)}$\nהגרף עובר דרך ${P(0, R.b)}.`],
      solution: [{ t: 'מחשבים שתי נקודות:' }, { svg: xyTable(rows(R, [0, 1])) }, { t: `מחפשים את הגרף שעובר דרך ${P(0, R.b)} ודרך ${P(1, R.a + R.b)}:` }, { svg: plane({ ...S4, small: false, cw: 30, ex: 1, ey: 1, lines: [{ m: R.a, b: R.b }], points: dots(R, [0, 1], true) }) }],
    });
  }
  const R = rule(level);
  if (t === 'on') { // איזו נקודה נמצאת על הגרף
    const x = level === 2 ? rnd(1, 5) : pick([-3, -2, -1, 2, 3, 4]), y = val(R, x), w = [[y, x], [x, y + pick([1, 2, -1])], [x + 1, y], [x, R.a + x + R.b], [-x, y]].filter(([p, q]) => val(R, p) !== q).map(p => pt(...p));
    return cho({
      prompt: `איזו נקודה נמצאת על הגרף של המשוואה הזו?\n$${eqn(R)}$`, ...choose(pt(x, y), w), check: { on: [R.a, R.b] },
      hints: ['נקודה נמצאת על הגרף כשהקואורדינטות שלה מתאימות למשוואה. מציבים את ה־$x$ של הנקודה במשוואה, ובודקים אם יוצא ה־$y$ שלה.', `למשל, כש־$x$ הוא $${x}$, מחשבים:\n$${put(R.a, R.b, x, R.rev)}$`],
      solution: [{ t: `מציבים $${x}$ במקום $x$:` }, { m: `y = ${put(R.a, R.b, x, R.rev)}` }, { m: `y = ${y}` }, { t: 'לכן הנקודה הזו נמצאת על הגרף:' }, { m: pt(x, y) }],
    });
  }
  if (t === 'odd') { // נקודה אחת לא במקום
    const xs = [-1, 0, 1, 2], Q = ruleIn({ y: [-5, 5] }, xs, level === 2 ? [1, 2] : [-2, -1, 2, 3], [-3, -2, -1, 1, 2, 3]), i = rnd(0, 3), off = pick([1, 2, -1, -2].filter(d => abs(val(Q, xs[i]) + d) <= 6)), ps = xs.map((x, k) => [x, val(Q, x) + (k === i ? off : 0)]), [x, y] = ps[i];
    const pic = more => plane({ ...V, points: ps.map((p, k) => spot(...p, LET[k], more && k === i ? 'bad' : '')), ...more, aria: 'מערכת צירים, ובה ארבע נקודות: A, B, C ו־D' });
    return cho({
      prompt: `סימנו ארבע נקודות של הגרף, אבל אחת מהן לא במקום. איזו?\n$${eqn(Q)}$`, visual: pic(), ...fixed(LET, i), check: { odd: [Q.a, Q.b] },
      hints: ['לכל נקודה קוראים את ה־$x$ שלה, מציבים אותו במשוואה, ובודקים אם יוצא ה־$y$ שלה.', `למשל, $${LET[(i + 1) % 4]}$ במקום הנכון:\n$${calc(Q, xs[(i + 1) % 4])}$`],
      solution: [{ t: `בנקודה $${LET[i]}$, קואורדינטת ה־$x$ היא $${x}$. מציבים אותה במשוואה:` }, { m: calc(Q, x) }, { t: `אבל קואורדינטת ה־$y$ של $${LET[i]}$ בציור היא $${y}$:` }, { svg: pic({ lines: [{ m: Q.a, b: Q.b, cls: 'dash' }] }) }, { t: `הנקודה שלא במקום היא $${LET[i]}$.` }],
    });
  }
  if (t === 'miss') { // חסרה קואורדינטת ה־y
    const x = pick([-4, -3, -2, -1, 3, 4, 5]), y = val(R, x);
    return num({
      prompt: `הנקודה $(${x}, ?)$ נמצאת על הגרף של המשוואה הזו:\n$${eqn(R)}$\nאיזה מספר חסר?`, answer: y, label: 'המספר החסר:', noMinus: false, check: { val: `${R.a} * (${x}) + (${R.b})` }, known: slips(R, f => f(x)),
      hints: [`המספר החסר הוא קואורדינטת ה־$y$. מציבים במשוואה $${x}$ במקום $x$.`, `מחשבים:\n$${put(R.a, R.b, x, R.rev)}$`], solution: [{ t: `מציבים $${x}$ במקום $x$:` }, { m: `y = ${put(R.a, R.b, x, R.rev)}` }, { m: `y = ${y}` }],
    });
  }
  const x = pick([-3, -2, -1, 2, 3, 4, 5]), y = val(R, x); // חסרה קואורדינטת ה־x
  return num({
    prompt: `הנקודה $(?, ${y})$ נמצאת על הגרף של המשוואה הזו:\n$${eqn(R)}$\nאיזה מספר חסר?`, answer: x, label: 'המספר החסר:', noMinus: false, check: { back: [R.a, R.b, y] },
    known: [{ v: val(R, y), msg: `הצבתם ${tx(y)} במקום x. אבל ${tx(y)} הוא ה־y של הנקודה.` }],
    hints: [`המספר החסר הוא קואורדינטת ה־$x$. יודעים ש־$y$ הוא $${y}$, ולכן מציבים $${y}$ במקום $y$.`, `פותרים את המשוואה:\n$${side(R.a, R.b, R.rev)} = ${y}$`],
    solution: [{ t: `מציבים $${y}$ במקום $y$, ופותרים:` }, { m: `${side(R.a, R.b, R.rev)} = ${y}` }, { t: `${R.b > 0 ? `מחסרים $${R.b}$ משני האגפים` : `מוסיפים $${-R.b}$ לשני האגפים`}:` }, { m: `${term(R.a, 'x')} = ${y - R.b}` }, ...(R.a === 1 ? [] : [{ t: `מחלקים את שני האגפים ב־$${neg(R.a)}$:` }, { m: `x = ${x}` }])],
  });
}

/* ======================================================================
   שלב 7 · מה זו פונקציה
   ====================================================================== */
const YES = 'כן, לכל $x$ יש בדיוק $y$ אחד', NO = 'לא, יש $x$ שיש לו שני ערכים שונים של $y$', NO2 = 'לא, יש $y$ שמתאים לשני ערכים שונים של $x$';
const FUNC = 'בפונקציה, לכל $x$ יש בדיוק $y$ אחד. מותר שלשני ערכים של $x$ יהיה אותו $y$.';
const distinct = (n, lo, hi) => shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, n);
// זוגות (x, y). rep: 'x' יש x עם שני ערכים, 'y' יש y שחוזר, '' בלי חזרות
function pairs(rep, n = 4, hi = 9) {
  const xs = distinct(n, 1, hi), ys = distinct(n, 1, hi), i = rnd(0, n - 2), j = rnd(i + 1, n - 1);
  if (rep === 'x') xs[j] = xs[i]; else if (rep === 'y') ys[j] = ys[i];
  return { ps: xs.map((x, k) => [x, ys[k]]), i, j };
}
// חצים מ־x ל־y
function arrows(ps, hl) {
  const xs = [...new Set(ps.map(p => p[0]))], ys = [...new Set(ps.map(p => p[1]))].sort((a, b) => a - b), H = 44 + Math.max(xs.length, ys.length) * 34, mid = 30 + (H - 34) / 2, at = (l, k) => mid + (k - (l.length - 1) / 2) * 34, o = [];
  for (const [cx, name] of [[70, 'x'], [250, 'y']]) o.push(`<ellipse class="fn-set" cx="${cx}" cy="${mid}" rx="44" ry="${r1((H - 40) / 2)}"/>`, `<text class="pl-name" x="${cx}" y="16" text-anchor="middle">${name}</text>`);
  xs.forEach((x, k) => o.push(txt(58, at(xs, k) + 6, x, 'fn-n')));
  ys.forEach((y, k) => o.push(txt(262, at(ys, k) + 6, y, 'fn-n')));
  for (const [x, y] of ps) { const y1 = at(xs, xs.indexOf(x)), y2 = at(ys, ys.indexOf(y)), d = Math.hypot(160, y2 - y1), ux = 160 / d, uy = (y2 - y1) / d, c = hl === x ? ' alt' : ''; o.push(`<line class="fn-arr${c}" x1="76" y1="${r1(y1)}" x2="${r1(244 - ux * 8)}" y2="${r1(y2 - uy * 8)}"/><path class="fn-head${c}" d="M${r1(246)},${r1(y2)} L${r1(246 - ux * 12 - uy * 6)},${r1(y2 - uy * 12 + ux * 6)} L${r1(246 - ux * 12 + uy * 6)},${r1(y2 - uy * 12 - ux * 6)} z"/>`); }
  return svgw(320, H, o.join(''), 'חצים מהערכים של x אל הערכים של y', 1.15);
}
// גרפים בלי מספרים: פונקציות, וקווים שאינם גרף של פונקציה
const curve = f => Array.from({ length: 41 }, (_, i) => f(i / 40));
const SHAPES = [
  [1, 'ישר עולה', () => [[1, 1], [9, 8]]], [1, 'ישר יורד', () => [[1, 8], [9, 1.5]]], [1, 'ישר אופקי', () => [[0.5, 5], [9.5, 5]]], [1, 'קו שיורד ואז עולה', () => [[1, 8], [5, 1.5], [9, 8]]], [1, 'קו שעולה, יורד ושוב עולה', () => [[1, 1.5], [3.6, 6.5], [6.4, 2.5], [9, 8]]],
  [1, 'קשת שעולה ואז יורדת', () => curve(t => [1 + 8 * t, 1 + 28 * t * (1 - t)])],
  [0, 'עיגול', () => curve(t => [5 + 3.2 * Math.cos(2 * Math.PI * t), 4.5 + 3.6 * Math.sin(2 * Math.PI * t)])], [0, 'ישר אנכי', () => [[5, 0.6], [5, 8.6]]], [0, 'קו שהולך ימינה וחוזר שמאלה', () => [[2, 8], [8, 4.5], [2, 1]]], [0, 'קשת ששוכבת על הצד', () => curve(t => [2 + 26 * (t - 0.5) ** 2, 1 + 7.4 * t])], [0, 'קו שהולך ימינה, חוזר שמאלה ושוב ימינה', () => [[2, 1], [7.6, 3.4], [2.6, 5.4], [8, 8.2]]],
];
const cutAt = { 'עיגול': 5, 'ישר אנכי': 5, 'קו שהולך ימינה וחוזר שמאלה': 4, 'קשת ששוכבת על הצד': 5, 'קו שהולך ימינה, חוזר שמאלה ושוב ימינה': 5 };
const shapePic = ([, name, f], big, cut) => plane({ x: [0, 10], y: [0, 9], bare: true, cw: big ? 20 : 13, ch: big ? 16 : 11, segs: [{ pts: f() }, ...(cut ? [{ pts: [[cut, 0.2], [cut, 8.9]], cls: 'alt dash' }] : [])], aria: `גרף: ${name}` });
const MAPS = {
  yes: ['לכל ילד בכיתה מתאימים את חודש הלידה שלו.', 'לכל מילה מתאימים את מספר האותיות שלה.', 'לכל מוצר בחנות מתאימים את המחיר שלו.', 'לכל מספר מתאימים את המספר הגדול ממנו ב־$5$.', 'לכל ספר מתאימים את מספר העמודים שלו.', 'לכל ילד בכיתה מתאימים את הגובה שלו היום.'],
  no: ['לכל חודש מתאימים את הילדים בכיתה שנולדו בו.', 'לכל מספר אותיות מתאימים את המילים שזה האורך שלהן.', 'לכל מחיר מתאימים את המוצרים בחנות שזה המחיר שלהם.', 'לכל מספר מתאימים את כל המספרים הגדולים ממנו.', 'לכל ילד בכיתה מתאימים את החברים שלו.', 'לכל אות מתאימים את המילים שמתחילות בה.'],
};
function func(level, ctx = {}) {
  const t = kind(ctx, 'func', level === 1 ? ['table', 'arrows', 'machine'] : level === 2 ? ['graph', 'dup', 'arrows', 'words', 'machine'] : ['add', 'graph', 'words', 'write', 'notgraph']);
  if (t === 'table' || t === 'arrows') {
    const rep = pick(['x', 'x', 'y', level === 1 ? '' : 'y']), { ps, i, j } = pairs(rep), s = t === 'table' ? shuffle(ps) : ps, no = rep === 'x', draw = on => (t === 'table' ? xyTable(s, { on: -1 }) : arrows(ps, on));
    return choT({
      prompt: t === 'table' ? 'האם הטבלה מתארת פונקציה?' : 'כל חץ מתאים ל־$x$ ערך של $y$. האם זו פונקציה?', visual: draw(), ...fixed([YES, NO, NO2], no ? 1 : 0), check: { func: s, rep },
      hints: ['בפונקציה, לכל $x$ יש בדיוק $y$ אחד. מותר ש־$y$ יחזור על עצמו.', t === 'table' ? 'האם יש $x$ שמופיע ביותר משורה אחת? אם כן, בדקו אם ה־$y$ שלו שונה.' : 'האם יש $x$ שיוצאים ממנו שני חצים?'],
      solution: no
        ? [...(t === 'arrows' ? [{ svg: draw(ps[i][0]) }] : []), { t: `כש־$x$ הוא $${ps[i][0]}$ יש שני ערכים שונים של $y$: $${ps[i][1]}$ ו־$${ps[j][1]}$. לכן זו לא פונקציה.` }]
        : [{ t: `כל $x$ מופיע פעם אחת, ולכן לכל $x$ יש בדיוק $y$ אחד. ${rep === 'y' ? `$y$ הוא $${ps[i][1]}$ פעמיים, וזה מותר. ` : ''}זו פונקציה.` }],
    });
  }
  if (t === 'machine') { // כלל במילים
    const a = rnd(2, 6), b = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]), x = rnd(3, 10), y = a * x + b, back = level === 2 && rnd(0, 1), how = `${b > 0 ? `ומוסיפה $${b}$` : `ומחסרת $${-b}$`}`;
    if (back) return num({
      prompt: `פונקציה לוקחת מספר, כופלת אותו ב־$${a}$ ${how}. יצא $${y}$. איזה מספר הכניסו?`, answer: x, check: { val: `(${y} - (${b})) / ${a}` },
      known: [{ v: a * y + b, msg: `חישבתם מה יוצא כשמכניסים ${y}. כאן ${y} הוא מה שיצא, וצריך לחזור אחורה.` }], hints: ['עושים את הפעולות ההפוכות, מהסוף להתחלה.', `קודם ${b > 0 ? 'מחסרים' : 'מוסיפים'} $${abs(b)}$, ואחר כך מחלקים ב־$${a}$.`],
      solution: [{ t: `חוזרים אחורה. קודם ${b > 0 ? 'מחסרים' : 'מוסיפים'} $${abs(b)}$:` }, { m: `${y} ${sg(-b)} ${abs(b)} = ${a * x}` }, { t: `אחר כך מחלקים ב־$${a}$:` }, { m: `${a * x} : ${a} = ${x}` }],
    });
    return num({
      prompt: `פונקציה לוקחת מספר, כופלת אותו ב־$${a}$ ${how}. מכניסים $${x}$. איזה מספר יוצא?`, answer: y, check: { val: `${a} * ${x} + (${b})` },
      known: [{ v: a * (x + b), msg: 'הסדר חשוב: קודם כופלים, ורק אחר כך מוסיפים או מחסרים.' }, { v: a * x, msg: `עצרתם אחרי הכפל. הפונקציה גם ${b > 0 ? 'מוסיפה' : 'מחסרת'} ${abs(b)}.` }, { v: x + b, msg: `שכחתם לכפול ב־${a}.` }], hints: [`מתחילים מ־$${x}$, ועושים את הפעולות לפי הסדר.`, `קודם כופלים:\n$${a} * ${x} = ${a * x}$`],
      solution: [{ t: `כופלים את $${x}$ ב־$${a}$:` }, { m: `${a} * ${x} = ${a * x}` }, { t: `${b > 0 ? 'מוסיפים' : 'מחסרים'} $${abs(b)}$:` }, { m: `${a * x} ${sg(b)} ${abs(b)} = ${y}` }],
    });
  }
  if (t === 'write') {
    const a = rnd(2, 7), b = pick([-8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7, 9]);
    return eqnQ({
      prompt: `פונקציה לוקחת מספר $x$, כופלת אותו ב־$${a}$ ${b > 0 ? `ומוסיפה $${b}$` : `ומחסרת $${-b}$`}. $y$ הוא המספר שיוצא. כתבו משוואה ל־$y$.`, answer: lin(a, b), check: { story: [a, b] },
      known: [{ v: lin(a, a * b), msg: `קודם כופלים את x ב־${a}, ורק אחר כך ${b > 0 ? 'מוסיפים' : 'מחסרים'} ${abs(b)}. לא צריך סוגריים.` }, { v: lin(a, -b), msg: `הפונקציה ${b > 0 ? 'מוסיפה' : 'מחסרת'} ${abs(b)}. בדקו את הסימן.` }, { v: lin(1, a + b), msg: `הפונקציה כופלת ב־${a}, ולא מוסיפה ${a}.` }],
      hints: [`כופלים את $x$ ב־$${a}$. איך כותבים את זה?`, `התחלה:\n$y = ${a}x$\nעכשיו ${b > 0 ? 'מוסיפים' : 'מחסרים'} $${abs(b)}$.`], solution: [{ t: `כופלים את $x$ ב־$${a}$, ${b > 0 ? `ומוסיפים $${b}$` : `ומחסרים $${-b}$`}:` }, { m: `y = ${str(a, b)}` }],
    });
  }
  if (t === 'dup') { // איזה x מקבל שני ערכים
    const { ps, i, j } = pairs('x', 5), x = ps[i][0];
    return num({
      prompt: 'הטבלה הזו לא מתארת פונקציה, כי יש בה $x$ שיש לו שני ערכים שונים של $y$. איזה $x$?', visual: xyTable(ps), answer: x, label: 'x =', labelDir: 'ltr', check: { dup: ps },
      known: [ps[i][1], ps[j][1]].filter(v => !ps.some(p => p[0] === v)).map(v => ({ v, msg: 'זה ערך של y. מחפשים מספר בעמודה של x.' })),
      hints: ['מסתכלים רק על העמודה של $x$. איזה מספר מופיע בה פעמיים?', 'בודקים שבשתי השורות האלה ה־$y$ שונה.'], solution: [{ t: `$${x}$ מופיע פעמיים בעמודה של $x$: פעם אחת עם $${ps[i][1]}$, ופעם אחת עם $${ps[j][1]}$. לכן:` }, { m: `x = ${x}` }],
    });
  }
  if (t === 'add') { // איזה זוג אפשר להוסיף
    const { ps } = pairs('', 4), xs = ps.map(p => p[0]), fresh = distinct(9, 1, 9).find(v => !xs.includes(v)), used = shuffle(ps), other3 = used.slice(0, 3).map(([x, y]) => pt(x, distinct(9, 1, 9).find(v => v !== y))), good = pt(fresh, pick(ps)[1]);
    return cho({
      prompt: 'הטבלה הזו מתארת פונקציה. איזה זוג אפשר להוסיף לה, כך שהיא עדיין תתאר פונקציה?', visual: xyTable(ps), ...choose(good, other3), check: { add: ps },
      hints: ['בפונקציה, לכל $x$ יש בדיוק $y$ אחד.', 'בודקים את המספר הראשון בכל זוג. אם הוא כבר מופיע בטבלה עם $y$ אחר, אי אפשר להוסיף את הזוג.'],
      solution: [{ t: `ה־$x$ של שאר הזוגות כבר מופיע בטבלה, עם $y$ אחר. רק $${fresh}$ הוא $x$ חדש. מותר שה־$y$ שלו כבר מופיע בטבלה:` }, { m: good }],
    });
  }
  if (t === 'words') {
    const yes = pick(MAPS.yes), key = yes.split(' ')[1], no = shuffle(MAPS.no);
    return choT({
      prompt: 'איזו התאמה היא פונקציה?', ...choose(yes, no), check: { words: key }, hints: ['בפונקציה, לכל דבר מתאימים בדיוק דבר אחד.', 'בכל התאמה, חשבו על דוגמה: האם יכולות להיות לה כמה תשובות?'],
      solution: [{ t: 'בשאר ההתאמות יכולות להיות כמה תשובות. רק כאן יש תמיד תשובה אחת:' }, { t: yes }],
    });
  }
  // איזה גרף הוא של פונקציה, ואיזה לא
  const want = t === 'graph' ? 1 : 0, good = pick(SHAPES.filter(s => s[0] === want)), wrong = shuffle(SHAPES.filter(s => s[0] !== want)).slice(0, 3), notF = want ? pick(wrong) : good;
  return choP({
    prompt: want ? 'איזה מהקווים הוא גרף של פונקציה?' : 'איזה מהקווים הוא לא גרף של פונקציה?', ...choose(shapePic(good), wrong.map(s => shapePic(s))), check: { graph: want },
    hints: [FUNC, 'מדמיינים קו אנכי, מלמעלה למטה, ומזיזים אותו לאורך הציור. אם הוא פוגש את הגרף ביותר מנקודה אחת, יש $x$ עם יותר מ־$y$ אחד.'],
    solution: want
      ? [{ t: 'כאן כל קו אנכי פוגש את הגרף לכל היותר פעם אחת, ולכן לכל $x$ יש רק $y$ אחד:' }, { svg: shapePic(good, true, 4) }, { t: 'ולמשל כאן אותו $x$ מקבל יותר מ־$y$ אחד:' }, { svg: shapePic(notF, true, cutAt[notF[1]]) }]
      : [{ t: 'כאן יש קו אנכי שפוגש את הגרף ביותר מנקודה אחת. לכן יש $x$ עם יותר מ־$y$ אחד, וזה לא גרף של פונקציה:' }, { svg: shapePic(good, true, cutAt[good[1]]) }],
  });
}

/* ======================================================================
   הסברים כתובים
   ====================================================================== */
// מכונה: מספר נכנס, עושים איתו משהו, ומספר יוצא
function machinePic(x, op, y) {
  const a = (x1, x2) => `<line class="fn-arr" x1="${x1}" y1="46" x2="${x2 - 8}" y2="46"/><path class="fn-head" d="M${x2},46 l-12,-7 v14 z"/>`;
  return svgw(360, 92, `<rect class="fn-box" x="118" y="18" width="124" height="56" rx="12"/>${txt(180, 53, op, 'fn-t')}${txt(42, 53, x, 'fn-n')}${txt(42, 82, 'x', 'pl-name')}${txt(318, 53, y, 'fn-n')}${txt(318, 82, 'y', 'pl-name')}${a(62, 112)}${a(248, 298)}`, `מכונה: נכנס ${x}, ויוצא ${y}`, 1.15);
}
const POINTS_LESSON = [
  { t: 'מערכת צירים בנויה משני קווי מספרים. ציר ה־$x$ הוא אופקי (שוכב), וציר ה־$y$ הוא אנכי (עומד). הם נפגשים ב־$0$, במקום שנקרא **ראשית הצירים**.' },
  { t: 'לכל נקודה יש שני מספרים. קוראים להם **קוֹאוֹרְדִּינָטוֹת**. למשל:' },
  { m: '(3, 5)' },
  { t: 'המספר הראשון הוא קואורדינטת ה־$x$, והוא אומר כמה לזוז ימינה. המספר השני הוא קואורדינטת ה־$y$, והוא אומר כמה לזוז למעלה.' },
  { t: 'כשרוצים לסמן נקודה, מתחילים תמיד בראשית הצירים. כדי להגיע לנקודה $(3, 5)$ זזים $3$ ימינה, ומשם $5$ למעלה:' },
  { svg: plane({ ...Q1, walk: { to: [3, 5] }, points: [spot(3, 5, pt(3, 5))], aria: 'מערכת צירים: מראשית הצירים זזים 3 ימינה ו־5 למעלה' }) },
  { h: 'הסדר חשוב' },
  { t: 'תמיד כותבים קודם את $x$, ואחריו את $y$. אם מחליפים את הסדר, מגיעים לנקודה אחרת. למשל, בנקודה $(2, 6)$ זזים $2$ ימינה ו־$6$ למעלה, אבל בנקודה $(6, 2)$ זזים $6$ ימינה ו־$2$ למעלה:' },
  { svg: plane({ ...Q1, points: [spot(2, 6, pt(2, 6)), spot(6, 2, pt(6, 2), 'alt')], aria: 'מערכת צירים, ובה שתי נקודות שונות: הסדר של המספרים הפוך' }) },
  { h: 'איך קוראים נקודה?' },
  { t: 'לפעמים הנקודה כבר מסומנת, וצריך למצוא את הקואורדינטות שלה. קודם הולכים מהנקודה ישר אל ציר ה־$x$, וקוראים את המספר שכתוב שם. אחר כך הולכים מהנקודה ישר אל ציר ה־$y$, וקוראים את המספר שכתוב שם. למשל, מהנקודה $A$ מגיעים ל־$6$ על ציר ה־$x$, ול־$4$ על ציר ה־$y$:' },
  { svg: plane({ ...Q1, points: [spot(6, 4, 'A')], guides: [[6, 4]], aria: 'מערכת צירים, וקווים מנקודה אחת אל שני הצירים' }) },
  { t: 'לכן הקואורדינטות של $A$ הן $(6, 4)$.' },
  { h: 'נקודות על הצירים' },
  { t: 'כשאחת הקואורדינטות היא $0$, בכיוון הזה לא זזים בכלל, ולכן הנקודה נמצאת על אחד הצירים. למשל, בנקודה $(5, 0)$ זזים $5$ ימינה ולא עולים, ולכן היא על ציר ה־$x$. בנקודה $(0, 3)$ לא זזים ימינה, רק עולים $3$, ולכן היא על ציר ה־$y$:' },
  { svg: plane({ ...Q1, points: [spot(5, 0, pt(5, 0)), spot(0, 3, pt(0, 3), 'alt')], aria: 'מערכת צירים: נקודה אחת על ציר ה־x ונקודה אחת על ציר ה־y' }) },
  { h: 'לא תמיד כל משבצת שווה $1$' },
  { t: 'לפעמים כל משבצת שווה יותר מ־$1$. לכן לא סופרים משבצות, אלא קוראים את המספרים שכתובים על הצירים. למשל, כאן כל משבצת שווה $10$. מהנקודה $A$ מגיעים ל־$40$ על ציר ה־$x$, ול־$30$ על ציר ה־$y$:' },
  { svg: plane({ x: [0, 80], sx: 10, y: [0, 50], sy: 10, points: [spot(40, 30, 'A')], guides: [[40, 30]], aria: 'מערכת צירים שבה כל משבצת שווה 10' }) },
  { t: 'לכן הקואורדינטות של $A$ הן $(40, 30)$.' },
  { h: 'עוד שם לקואורדינטות' },
  { t: 'בספרי לימוד ובמבחנים כתוב לפעמים **שיעורי הנקודה**. אלה הקואורדינטות של הנקודה, רק בשם אחר. למשל, "שיעור ה־$x$" הוא קואורדינטת ה־$x$.' },
];
const QUADS_LESSON = [
  { t: 'כשקואורדינטה היא מספר שלילי, זזים בכיוון ההפוך: שמאלה במקום ימינה, או למטה במקום למעלה.' },
  { t: 'למשל, בסרטון מסמנים את הנקודה $(6, -8)$. קואורדינטת ה־$x$ היא $6$, ולכן זזים $6$ ימינה. קואורדינטת ה־$y$ היא $-8$, מספר שלילי, ולכן זזים משם $8$ למטה:' },
  { svg: plane({ x: [-3, 8], y: [-9, 3], cw: 28, ch: 24, walk: { to: [6, -8] }, points: [spot(6, -8, pt(6, -8), undefined)], aria: 'מערכת צירים: מראשית הצירים זזים 6 ימינה ו־8 למטה' }) },
  { t: 'בטבלה הזו רואים לאן זזים בכל מקרה:' },
  { table: { head: ['הקואורדינטה', 'חיובית', 'שלילית', 'אפס'], rows: [['$x$', 'ימינה', 'שמאלה', 'לא זזים'], ['$y$', 'למעלה', 'למטה', 'לא זזים']] } },
  { h: 'ארבעת הרביעים' },
  { t: 'הצירים מחלקים את מערכת הצירים לארבעה חלקים, שנקראים **רביעים**. הראשון נמצא למעלה מימין, וממשיכים ממנו נגד כיוון השעון:' },
  { svg: quadPic() },
  { t: 'כשרוצים לדעת באיזה רביע נמצאת נקודה, בודקים לאן זזים לפי הקואורדינטות שלה. למשל, בנקודה $(-3, 2)$ זזים שמאלה ולמעלה, ולכן היא נמצאת ברביע השני.' },
  { t: 'נקודה שנמצאת על אחד הצירים לא שייכת לאף רביע. למשל, הנקודה $(0, 4)$ נמצאת על ציר ה־$y$, בין הרביע הראשון לשני.' },
  { h: 'מראה' },
  { t: 'נדמיין שציר ה־$y$ הוא מראה. ההשתקפות של הנקודה $(3, 2)$ נמצאת באותו גובה ובאותו מרחק מהציר, אבל בצד השני. לכן ה־$y$ נשאר $2$, וה־$x$ הופך מ־$3$ ל־$-3$. ההשתקפות היא הנקודה $(-3, 2)$:' },
  { svg: plane({ ...Q4, segs: [{ pts: [[3, 2], [-3, 2]], cls: 'dash' }], points: [spot(3, 2, pt(3, 2)), spot(-3, 2, pt(-3, 2), 'alt')], aria: 'מערכת צירים: נקודה וההשתקפות שלה משני הצדדים של ציר ה־y' }) },
  { h: 'מרחק משני הצדדים של הציר' },
  { t: 'מה המרחק בין שתי הנקודות שבציור? סופרים כמה צעדים יש מהנקודה הראשונה עד הציר, ומוסיפים את מספר הצעדים מהציר עד הנקודה השנייה. כאן יש $3$ צעדים מכל צד:' },
  { m: '3 + 3 = 6' },
  { t: 'המרחק בין שתי הנקודות הוא $6$.' },
];
const DAY = [[6, 8], [10, 12], [14, 18], [20, 10]], dayPic = (more = {}) => plane({ x: [6, 20], sx: 2, y: [0, 20], sy: 2, ey: 2, cw: 38, ch: 22, titles: { x: 'השעה', y: 'הטמפרטורה (במעלות)' }, segs: [{ pts: DAY }], aria: 'גרף של הטמפרטורה לפי השעה', ...more });
const READ_LESSON = [
  { t: 'גרף מראה איך דבר אחד משתנה כשדבר אחר משתנה. לפני שקוראים אותו, בודקים מה כתוב ליד כל ציר. כאן השעה כתובה על הציר האופקי, והטמפרטורה על הציר האנכי:' },
  { svg: dayPic() },
  { h: 'כמה היה?' },
  { t: 'מה הייתה הטמפרטורה בשעה $10$? מוצאים את $10$ על הציר האופקי, עולים עד הגרף, והולכים משם אל הציר האנכי. הטמפרטורה הייתה $12$ מעלות.' },
  { svg: dayPic({ points: [spot(10, 12, null, 'alt')], guides: [[10, 12]] }) },
  { h: 'מתי זה קרה?' },
  { t: 'באיזו שעה הייתה הטמפרטורה $18$ מעלות? כאן מתחילים מהציר האנכי: מוצאים עליו את $18$, הולכים ימינה עד הגרף, ויורדים משם אל הציר האופקי. זה קרה בשעה $14$, וזו גם הייתה הטמפרטורה הגבוהה ביותר.' },
  { svg: dayPic({ points: [spot(14, 18, null, 'alt')], guides: [[14, 18]] }) },
  { h: 'בכמה זה השתנה?' },
  { t: 'בכמה מעלות עלתה הטמפרטורה בין השעה $10$ לשעה $14$? קודם קוראים מהגרף את שני הערכים: בשעה $10$ היו $12$ מעלות, ובשעה $14$ היו $18$ מעלות. אחר כך מחסרים, כדי למצוא את ההפרש:' },
  { m: '18 - 12 = 6' },
  { t: 'הטמפרטורה עלתה ב־$6$ מעלות.' },
  { h: 'שני גרפים ביחד' },
  { t: 'לפעמים מציירים שני גרפים באותה מערכת צירים, כדי להשוות ביניהם. למשל, כאן רואים איך גדלו שני צמחים. מתי הם היו באותו גובה? מחפשים את המקום שבו שני הגרפים נפגשים, ויורדים ממנו אל הציר האופקי:' },
  { svg: plane({ x: [0, 8], y: [0, 20], sy: 2, ey: 2, cw: 36, ch: 20, titles: { x: 'השבועות', y: 'הגובה (בס״מ)' }, segs: [{ pts: [[0, 2], [8, 18]], tag: 'צמח א' }, { pts: [[0, 6], [8, 14]], cls: 'alt', tag: 'צמח ב' }], points: [spot(4, 10)], guides: [[4, 10]], aria: 'גרפים של שני צמחים שנפגשים אחרי 4 שבועות' }) },
  { t: 'הגרפים נפגשים אחרי $4$ שבועות. אז הגובה של שני הצמחים היה $10$ ס״מ.' },
];
const TRIP = [[0, 0], [2, 4], [4, 4], [8, 0]];
const STORY_LESSON = [
  { t: 'קוראים את הגרף משמאל לימין, כמו סיפור לפי הזמן. נועה הלכה לחברה וחזרה הביתה. הציר האופקי מראה כמה דקות עברו, והציר האנכי מראה כמה רחוק נועה נמצאת מהבית:' },
  { svg: walkPic(TRIP) },
  { t: '**חלק א:** הגרף עולה. המרחק מהבית גדל, כלומר נועה מתרחקת מהבית.' },
  { t: '**חלק ב:** הגרף אופקי. המרחק לא משתנה, כלומר נועה נמצאת במקום אחד.' },
  { t: '**חלק ג:** הגרף יורד. המרחק מהבית קטן, כלומר נועה חוזרת הביתה.' },
  { t: '**שימו לב:** הגרף הוא לא ציור של הדרך. קו שעולה לא אומר שנועה עלתה על הר, אלא שהמרחק שלה מהבית גדל.' },
  { h: 'מהר או לאט?' },
  { t: 'ככל שהקו תלול יותר, השינוי מהיר יותר. למשל, באיזה חלק נועה הלכה מהר יותר, בדרך לחברה או בדרך חזרה? כדי לדעת, מחשבים כמה מטרים היא הלכה בכל דקה.' },
  { t: 'בחלק א היא הלכה $400$ מטרים ב־$10$ דקות:' },
  { m: '400 : 10 = 40' },
  { t: 'אלה $40$ מטרים בכל דקה. בחלק ג היא הלכה $400$ מטרים ב־$20$ דקות:' },
  { m: '400 : 20 = 20' },
  { t: 'אלה רק $20$ מטרים בכל דקה. לכן בחלק א היא הלכה מהר יותר, וגם הקו שם תלול יותר.' },
];
const TABLE_LESSON = [
  { t: 'בתוכנית הבסיסית משלמים $20$ דולר לחודש, ועוד $8$ דולר לכל שיעור. בכל שורה בטבלה מחשבים מחיר אחד:' },
  { table: { keep: true, head: ['מספר השיעורים', 'החישוב', 'המחיר (בדולרים)'], rows: [0, 1, 2, 3].map(n => [`$${n}$`, `$20 + 8 * ${n}$`, `$${20 + 8 * n}$`]) } },
  { h: 'משוואה אחת לכל השורות' },
  { t: 'בכל השורות עושים אותו חישוב, ורק מספר השיעורים משתנה. לכן כותבים $x$ במקום מספר השיעורים, ו־$y$ במקום המחיר:' },
  { m: 'y = 20 + 8x' },
  { t: 'בחיבור אפשר להחליף את הסדר, ולכן זו אותה משוואה:' },
  { m: 'y = 8x + 20' },
  { t: 'בסרטון בחרו באותיות $s$ ו־$c$. כאן נכתוב $x$ ו־$y$, כמו השמות של הצירים.' },
  { h: 'ממשוואה לטבלה' },
  { t: 'ועכשיו להפך: יש רק משוואה, וממלאים טבלה. למשל:' },
  { m: 'y = 2x + 3' },
  { t: 'בוחרים כמה מספרים, גם $0$ וגם מספרים שליליים. בכל שורה מציבים מספר אחד במקום $x$ ומחשבים. התוצאה היא $y$. למשל, כשמציבים $2$ במקום $x$, מחשבים $2 * 2 + 3$ ומקבלים $7$:' },
  { svg: xyTable([-1, 0, 1, 2].map(x => [x, put(2, 3, x), 2 * x + 3]), { head: ['x', '2x + 3', 'y'], aria: 'טבלה: בכל שורה x, החישוב ו־y' }) },
  { h: 'מה אפשר לראות בטבלה' },
  { t: 'בכל פעם ש־$x$ גדל ב־$1$, $y$ גדל ב־$2$. זה המספר שכופלים ב־$x$:' },
  { svg: stepTable(rows({ a: 2, b: 3 }, [-1, 0, 1, 2])) },
  { t: 'כש־$x$ הוא $0$, $y$ הוא $3$. זה המספר שמוסיפים. כך אפשר למצוא את המשוואה גם כשיש רק טבלה.' },
  { h: 'יודעים את $y$, ומחפשים את $x$' },
  { t: 'נחזור לשיעורי היוגה. בחודש אחד שילמתם $60$ דולר. בכמה שיעורים השתתפתם? המחיר הוא $y$, ולכן מציבים $60$ במקום $y$, ופותרים משוואה:' },
  { m: '8x + 20 = 60' },
  { t: 'מחסרים $20$ משני האגפים:' },
  { m: '8x = 40' },
  { t: 'מחלקים את שני האגפים ב־$8$:' },
  { m: 'x = 5' },
  { t: 'השתתפתם ב־$5$ שיעורים.' },
];
const G1 = { a: 2, b: -1 }, G1V = { x: [-3, 5], y: [-5, 8], cw: 34, ch: 26 };
const PLOT_LESSON = [
  { t: 'בסרטון כל שיעור יוגה עולה $12$ דולר. רושמים בטבלה כמה עולים שיעור אחד, שני שיעורים וכן הלאה:' },
  { svg: xyTable([[1, 12], [2, 24], [3, 36], [4, 48]]) },
  { t: 'כל שורה בטבלה היא נקודה: קודם $x$, ואחריו $y$. למשל, מהשורה הראשונה מקבלים את הנקודה $(1, 12)$. כך מסמנים נקודה לכל שורה:' },
  { svg: plane({ x: [0, 6], y: [0, 60], sy: 12, titles: { x: 'מספר השיעורים', y: 'המחיר (בדולרים)' }, points: [1, 2, 3, 4].map(x => spot(x, 12 * x, pt(x, 12 * x))), lines: [{ m: 12, b: 0, cls: 'dash' }], aria: 'מערכת צירים עם ארבע נקודות על ישר אחד' }) },
  { t: 'כל הנקודות נמצאות על ישר אחד, כי כל שיעור נוסף מעלה את המחיר באותו סכום: $12$ דולר.' },
  { h: 'ממשוואה לגרף' },
  { t: 'אפשר לצייר גרף גם כשיש רק משוואה. למשל:' },
  { m: 'y = 2x - 1' },
  { t: 'קודם ממלאים טבלה: בוחרים כמה מספרים, מציבים כל אחד מהם במקום $x$ ומחשבים. התוצאה היא $y$:' },
  { svg: xyTable([-1, 0, 1, 2].map(x => [x, put(2, -1, x), 2 * x - 1]), { head: ['x', '2x - 1', 'y'], aria: 'טבלה: בכל שורה x, החישוב ו־y' }) },
  { t: 'אחר כך מסמנים נקודה לכל שורה בטבלה, ובסוף מעבירים קו ישר שעובר בכל הנקודות. הקו הזה הוא הגרף של המשוואה:' },
  { svg: plane({ ...G1V, lines: [{ m: 2, b: -1 }], points: dots(G1, [-1, 0, 1, 2]), aria: 'הגרף של המשוואה: ישר שעובר בארבע הנקודות שבטבלה' }) },
  { h: 'האם הנקודה נמצאת על הגרף?' },
  { t: 'כשרוצים לבדוק אם נקודה נמצאת על הגרף, מציבים את ערך ה־$x$ שלה במשוואה, ובודקים אם מה שיוצא הוא ערך ה־$y$ של הנקודה.' },
  { t: 'למשל, נבדוק את הנקודה $(4, 7)$. ערך ה־$x$ שלה הוא $4$, ולכן מציבים $4$ במקום $x$:' },
  { m: 'y = 2 * 4 - 1' },
  { m: 'y = 7' },
  { t: 'יצא $7$, וזה בדיוק ערך ה־$y$ של הנקודה. לכן הנקודה $(4, 7)$ נמצאת על הגרף.' },
  { t: 'עכשיו נבדוק את הנקודה $(3, 6)$. ערך ה־$x$ שלה הוא $3$, ולכן מציבים $3$ במקום $x$:' },
  { m: 'y = 2 * 3 - 1' },
  { m: 'y = 5' },
  { t: 'יצא $5$, אבל ערך ה־$y$ של הנקודה הוא $6$. לכן הנקודה $(3, 6)$ לא נמצאת על הגרף.' },
  { t: 'רואים את זה גם בציור. הישר עובר דרך הנקודה $(4, 7)$, אבל לא דרך הנקודה $(3, 6)$:' },
  { svg: plane({ ...G1V, lines: [{ m: 2, b: -1 }], points: [spot(4, 7, pt(4, 7)), spot(3, 6, pt(3, 6), 'alt')], aria: 'הגרף של המשוואה, ושתי נקודות: אחת על הגרף ואחת לידו' }) },
];
const FUNC_LESSON = [
  { t: '**פונקציה** מתאימה לכל $x$ בדיוק $y$ אחד. בסרטון מתאימים לכל שם את הגובה של הילד. לכל ילד יש רק גובה אחד, ולכן זו פונקציה.' },
  { t: 'אפשר לחשוב על פונקציה כמו על מכונה. המכונה הזו כופלת כל מספר ב־$2$, ואז מוסיפה $3$. כשמכניסים $4$, תמיד יוצא $11$:' },
  { svg: machinePic(4, '· 2 + 3', 11) },
  { h: 'בציור עם חצים' },
  { t: 'כל חץ מחבר בין $x$ לבין $y$ שמתאים לו. כשרוצים לבדוק אם זו פונקציה, סופרים כמה חצים יוצאים מכל $x$. כאן יוצא מכל $x$ בדיוק חץ אחד, ולכן זו פונקציה. מותר ששני חצים יגיעו לאותו $y$:' },
  { svg: arrows([[1, 5], [2, 7], [3, 7], [4, 9]]) },
  { t: 'וכאן יוצאים שני חצים מ־$2$. יש לו שני ערכים שונים של $y$, ולכן זו לא פונקציה:' },
  { svg: arrows([[1, 5], [2, 7], [2, 9], [4, 6]], 2) },
  { h: 'בטבלה' },
  { t: 'כשרוצים לבדוק אם טבלה מתארת פונקציה, מחפשים $x$ שמופיע ביותר משורה אחת, ובודקים אם יש לו ערכים שונים של $y$.' },
  { t: 'למשל, בטבלה הזו $3$ מופיע פעמיים בעמודה של $x$: פעם אחת עם $5$, ופעם אחת עם $8$. לכן היא לא מתארת פונקציה:' },
  { svg: xyTable([[1, 4], [3, 5], [3, 8], [6, 9]], { on: [1, 2] }) },
  { t: 'ובטבלה הזו $7$ מופיע פעמיים, אבל בעמודה של $y$. זה מותר, כי לכל $x$ יש עדיין רק $y$ אחד. לכן היא מתארת פונקציה:' },
  { svg: xyTable([[1, 4], [2, 7], [5, 7], [6, 9]], { on: [1, 2] }) },
  { h: 'בגרף' },
  { t: 'כשרוצים לבדוק אם קו הוא גרף של פונקציה, מדמיינים קו אנכי (עומד), מזיזים אותו לאורך הציור, ובודקים בכמה נקודות הוא פוגש את הגרף.' },
  { t: 'למשל, כאן הקו האנכי פוגש את הגרף רק בנקודה אחת, בכל מקום. לכל $x$ יש $y$ אחד, ולכן זה גרף של פונקציה:' },
  { svg: shapePic(SHAPES[3], true, 3) },
  { t: 'וכאן הוא פוגש את הגרף בשתי נקודות. לאותו $x$ יש שני ערכים של $y$, ולכן זה לא גרף של פונקציה:' },
  { svg: shapePic(SHAPES[6], true, 5) },
  { h: 'איך כותבים פונקציה?' },
  { t: 'לפעמים, למשל בספרי לימוד, כותבים $f(x)$ במקום $y$:' },
  { m: 'f(x) = 2x + 1' },
  { t: 'זה אותו הדבר כמו:' },
  { m: 'y = 2x + 1' },
  { t: 'כאן באתר נכתוב תמיד $y$.' },
];

/* ======================================================================
   ייצוא
   ====================================================================== */
export const GEN = { points, quads, reading, story, table, plot, func };
export const TEST_PLAN = [['points', 3], ['quads', 2], ['quads', 3], ['reading', 2], ['reading', 3], ['story', 3], ['table', 3], ['plot', 2], ['plot', 3], ['func', 2]];
export const artG = () => plane({ x: [-3, 5], y: [-3, 4], cw: 36, ch: 30, lines: [{ m: 1, b: -1 }], points: [spot(3, 2, pt(3, 2)), spot(-1, -2, null, 'alt'), spot(1, 0, null, 'alt')], aria: 'מערכת צירים, ובה ישר שעובר בשלוש נקודות' });

export const UNIT = {
  id: 'graphs-1',
  title: 'מערכת צירים וגרפים',
  grade: 'כיתות ז׳–ח׳',
  blurb: 'מסמנים נקודות, קוראים גרפים ומספרים לפיהם סיפור, עוברים ממשוואה לטבלה ולגרף, ומגלים מה זו פונקציה.',
  prereq: [{ id: 'negatives-1', text: 'מתקשים עם מספרים שליליים? כדאי לעבור קודם על היחידה' }, { id: 'expressions-1', text: 'עדיין לא הצבתם מספרים במקום אותיות? כדאי לעבור קודם על היחידה' }],
  steps: [
    { title: 'נקודות במערכת צירים', gen: 'points', about: 'איך מסבירים למישהו איפה בדיוק נמצאת נקודה? מציירים שני צירים עם מספרים, אחד לרוחב ואחד לגובה. לציור הזה קוראים **מערכת צירים**. למשל, כדי להגיע לנקודה $(3, 5)$ זזים $3$ ימינה ו־$5$ למעלה.', lesson: POINTS_LESSON },
    { title: 'גם מספרים שליליים', gen: 'quads', about: 'עד עכשיו זזנו רק ימינה ולמעלה. אם ממשיכים את הצירים גם שמאלה ולמטה, מגיעים אל המספרים השליליים. בסרטון מסמנים את הנקודה $(6, -8)$.', video: { id: 'jBpz33orhIU', title: 'סימון נקודה עם זוג ערכים', dur: '2:08' }, lesson: QUADS_LESSON },
    { title: 'קוראים גרף', gen: 'reading', about: '**גרף** הוא ציור שמראה איך משהו משתנה. למשל, איך הטמפרטורה משתנה במשך היום. אפשר לקרוא ממנו כמה היה, מתי זה קרה, ובכמה זה השתנה.', lesson: READ_LESSON },
    { title: 'הגרף מספר סיפור: עולה, יורד או קבוע', gen: 'story', about: 'אפשר להבין מהצורה של הגרף מה קרה, גם בלי לקרוא מספרים. קו שעולה, קו שיורד וקו אופקי מספרים מתי התרחקו מהבית, מתי נחו, ומתי הלכו הכי מהר.', lesson: STORY_LESSON },
    { title: 'מביטוי לטבלה', gen: 'table', about: 'כמה יעלו שיעורי יוגה החודש? זה תלוי במספר השיעורים. בסרטון מחשבים את המחיר לכל מספר של שיעורים, ורושמים אותו בטבלה. אחר כך כותבים משוואה אחת שמתאימה לכל השורות.', video: { id: 'OBAyK8e2GgY', title: 'תוכניות סופר יוגה - משתנים בסיסיים ומשוואות', part: 'עד 7:08', dur: '7:08', end: 428 }, lesson: TABLE_LESSON },
    { title: 'מטבלה לגרף', gen: 'plot', about: 'כל שורה בטבלה היא נקודה במערכת הצירים. מסמנים את הנקודות, ומגלים איזה קו עובר בכולן. בסרטון ממשיכים עם שיעורי היוגה מהשלב הקודם.', video: { id: 'CqcWpc45ggY', title: 'תוכניות סופר יוגה - נקודות תווי', part: 'מ־0:15 עד 3:16', dur: '3:01', start: 15, end: 196 }, lesson: PLOT_LESSON },
    { title: 'מה זו פונקציה', gen: 'func', about: '**פונקציה** היא כמו מכונה: מכניסים $x$, ויוצא $y$ אחד. לאותו $x$ תמיד יוצא אותו $y$. איך מזהים פונקציה בטבלה, בציור עם חצים ובגרף?', video: { id: 'nVqJwFj-H_Q', title: 'יחסים פונקציונליים 1', dur: '4:40' }, lesson: FUNC_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN.length, pass: 8 },
};
