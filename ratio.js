// ratio.js · היחידה "יחס וקנה מידה" (כיתה ז׳): מה זה יחס, צמצום, סדר וחלק מתוך הכול, כמות חסרה, חלוקה לפי יחס,
// יחס בין שלושה דברים, כמה זה ליחידה אחת, יחידות אורך, וקנה מידה.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בסרטונים ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  כפל: *.
//
// ביחידה הזו הסימן : אומר רק יחס. חילוק כותבים עם קו שבר, כמו בסרטונים: {40/5} = 8.
// יחס הוא רשימה של מספרים, [3, 5], וכותבים אותו משמאל לימין. לכן גם בציורים, מה שכתוב ראשון ביחס נמצא משמאל.

import { rnd, pick, shuffle, Q } from './exercises.js';
import { D } from './decimals.js';
import { r1, kind, kid, g, tx, num as numQ, ratioQ, tableQ, choT, cho, choP, choose, txt, svgw } from './helpers.js';

/* ======================================================================
   עזרים
   ====================================================================== */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const sum = l => l.reduce((a, b) => a + b, 0);
const low = l => { const d = l.reduce(gcd); return l.map(v => v / d); }; // היחס המצומצם
const same = (a, b) => a.every((v, i) => v * b[0] === b[i] * a[0]); // אותו יחס
const val = v => (v instanceof Q ? v : new Q(Math.round(v * 1e6), 1e6)); // שבר מדויק ← מספר עשרוני: 5/2 ← 2.5
const nu = v => D(val(v)).replace(/^\d{5,}$/, s => s.replace(/\B(?=(\d{3})+$)/g, ',')); // 50000 ← "50,000"
const rt = (...l) => l.flat().map(nu).join(' : '); // "3 : 5"
const fr = (a, b) => `{${nu(a)}/${nu(b)}}`;
const num = o => numQ({ ...(o.dot ? { answerText: nu(o.answer) } : {}), ...o, answer: val(o.answer), known: (o.known || []).filter(Boolean).map(k => ({ ...k, v: val(k.v) })) }); // תשובה שהיא מספר, גם עשרוני
const div = l => [10, 2, 3, 5, 7].find(d => l.every(v => v % d === 0)); // מספר פשוט שקל לראות שכולם מתחלקים בו: קודם 10, ואז הקטן ביותר

/* ---------- דברים שסופרים ---------- */
// אחד, רבים, בידיעה, נקבה או לא, ושם קצר לציורים
const W = (one, many, the, f = 0, s = many) => ({ one, many, the, f, s });
const cnt = (n, w) => (n === 1 ? w.one : `$${nu(n)}$ ${w.many}`); // "$3$ בנים", "בן אחד"
const say = (n, w) => cnt(n, w).replace(/\$/g, ''); // אותו דבר, בלי סימון
const and = (...l) => l.map((s, i) => (i ? (i < l.length - 1 ? ', ' : /^[$\d]/.test(s) ? ' ו־' : ' ו') : '') + s).join(''); // "$3$ בנים ובת אחת", "$3$ בנים ו־$2$ בנות"
const BOYS = W('בן אחד', 'בנים', 'הבנים'), GIRLS = W('בת אחת', 'בנות', 'הבנות', 1);
// at: איפה. a ו־b: שני סוגים. all: כולם ביחד. min ו־max: כמה הגיוני שיהיו שם ביחד
const PLACES = [
  { at: 'בחוג ציור', a: BOYS, b: GIRLS, all: W('ילד אחד', 'ילדים', 'הילדים'), min: 5, max: 36 },
  { at: 'בחווה', a: W('סוס אחד', 'סוסים', 'הסוסים'), b: W('כלב אחד', 'כלבים', 'הכלבים'), all: W('חיה אחת', 'חיות', 'החיות', 1), min: 3, max: 40 },
  { at: 'בסלסלה', a: W('תפוח אחד', 'תפוחים', 'התפוחים'), b: W('אגס אחד', 'אגסים', 'האגסים'), all: W('פרי אחד', 'פירות', 'הפירות'), min: 3, max: 40 },
  { at: 'בזר', a: W('ורד אחד', 'ורדים', 'הוורדים'), b: W('צבעוני אחד', 'צבעונים', 'הצבעונים'), all: W('פרח אחד', 'פרחים', 'הפרחים'), min: 5, max: 30 },
  { at: 'בשקית', a: W('סוכרייה אדומה אחת', 'סוכריות אדומות', 'הסוכריות האדומות', 1, 'אדומות'), b: W('סוכרייה ירוקה אחת', 'סוכריות ירוקות', 'הסוכריות הירוקות', 1, 'ירוקות'), all: W('סוכרייה אחת', 'סוכריות', 'הסוכריות', 1), min: 5, max: 70 },
  { at: 'במחרוזת', a: W('חרוז כחול אחד', 'חרוזים כחולים', 'החרוזים הכחולים', 0, 'כחולים'), b: W('חרוז לבן אחד', 'חרוזים לבנים', 'החרוזים הלבנים', 0, 'לבנים'), all: W('חרוז אחד', 'חרוזים', 'החרוזים'), min: 7, max: 90 },
  { at: 'בקופסה', a: W('עיפרון אחד', 'עפרונות', 'העפרונות'), b: W('עט אחד', 'עטים', 'העטים'), all: W('כלי כתיבה אחד', 'כלי כתיבה', 'כלי הכתיבה'), min: 3, max: 60 },
  { at: 'באקווריום', a: W('דג כתום אחד', 'דגים כתומים', 'הדגים הכתומים', 0, 'כתומים'), b: W('דג כסוף אחד', 'דגים כסופים', 'הדגים הכסופים', 0, 'כסופים'), all: W('דג אחד', 'דגים', 'הדגים'), min: 3, max: 60 },
  { at: 'על המגש', a: W('עוגיית שוקולד אחת', 'עוגיות שוקולד', 'עוגיות השוקולד', 1, 'שוקולד'), b: W('עוגיית שומשום אחת', 'עוגיות שומשום', 'עוגיות השומשום', 1, 'שומשום'), all: W('עוגייה אחת', 'עוגיות', 'העוגיות', 1), min: 6, max: 60 },
  { at: 'בחניון', a: W('מכונית אחת', 'מכוניות', 'המכוניות', 1), b: W('אופנוע אחד', 'אופנועים', 'האופנועים'), all: W('כלי רכב אחד', 'כלי רכב', 'כלי הרכב'), min: 15, max: 200 },
  { at: 'בפרדס', a: W('עץ תפוז אחד', 'עצי תפוז', 'עצי התפוז', 0, 'תפוז'), b: W('עץ לימון אחד', 'עצי לימון', 'עצי הלימון', 0, 'לימון'), all: W('עץ אחד', 'עצים', 'העצים'), min: 30, max: 400 },
  { at: 'בבית הספר', a: BOYS, b: GIRLS, all: W('תלמיד אחד', 'תלמידים', 'התלמידים'), min: 150, max: 600 },
];
// מקום שמתאים למספר הזה של דברים ביחד. לפעמים מתחילים דווקא מהסוג השני
function place(total) {
  const p = pick(PLACES.filter(q => q.min <= total && q.max >= total));
  return Math.random() < 0.5 ? p : { ...p, a: p.b, b: p.a };
}
const whole = p => ({ ...p.all, the: `כל ${p.all.the}` }); // "כל הילדים"
const btw = (a, b) => `היחס בין מספר ${a.the} למספר ${b.the}`;
const per = (p, a, q, b) => `על כל ${cnt(p, a)} יש ${cnt(q, b)}`; // "על כל $3$ בנים יש $4$ בנות"
const who = (a, b) => ({ names: [a.the, b.the] }); // של מי כל מספר ביחס
const seq = (a, b) => `הסדר הוא לפי השאלה: קודם המספר של ${a.the}, ואחריו המספר של ${b.the}.`;
const one1 = w => ({ ...w, sg: 1 }); // דבר שלא סופרים, למשל מים או צבע
const they = w => (w.sg ? (w.f ? 'היא' : 'הוא') : w.f ? 'הן' : 'הם'), them = w => (w.f ? 'מהן' : 'מהם');
// שני מספרים שונים, בלי מחלק משותף. any: גם עם מחלק משותף
function two(lo, hi, any) { for (;;) { const a = rnd(lo, hi), b = rnd(lo, hi); if (a !== b && (any || gcd(a, b) === 1)) return [a, b]; } }

/* ======================================================================
   ציורים
   ====================================================================== */
// שלוש צורות בשלושה צבעים. גם מי שלא מבדיל בין הצבעים מבדיל בין הצורות
const SHAPES = [W('עיגול אחד', 'עיגולים', 'העיגולים'), W('ריבוע אחד', 'ריבועים', 'הריבועים'), W('משולש אחד', 'משולשים', 'המשולשים')];
const shape = (k, x, y, r) => (k === 0 ? `<circle class="fp-on fp-sec" cx="${r1(x)}" cy="${r1(y)}" r="${r}"/>`
  : k === 1 ? `<rect class="fp-on2 fp-sec" x="${r1(x - r)}" y="${r1(y - r)}" width="${2 * r}" height="${2 * r}" rx="2"/>`
    : `<path class="fp-off fp-sec" d="M${r1(x)},${r1(y - r)} L${r1(x + r)},${r1(y + r)} H${r1(x - r)} z"/>`);
const each = ns => ns.flatMap((n, k) => Array(n).fill(k)); // [3, 2] ← 0, 0, 0, 1, 1
const told = ns => and(...ns.map((n, k) => say(n, SHAPES[k]))); // "3 עיגולים ו־2 ריבועים"
// שורות של צורות. rows: בכל שורה רשימה של צורות
function shapeRows(rows, aria, scale = 1) {
  const C = 38, w = Math.max(...rows.map(r => r.length)) * C + 8;
  return svgw(w, rows.length * C + 8, rows.map((r, j) => r.map((k, i) => shape(k, (w - r.length * C) / 2 + C * (i + 0.5), 4 + C * (j + 0.5), 13)).join('')).join(''), aria, scale);
}
const inRows = ns => shapeRows(ns.map((n, k) => Array(n).fill(k)), `בציור ${told(ns)}`); // כל צורה בשורה משלה
function mixed(ns, bare) { // הצורות מעורבבות
  const l = shuffle(each(ns)), w = l.length > 12 ? 6 : l.length > 8 ? 5 : l.length > 6 ? 4 : 3, rows = [];
  while (l.length) rows.push(l.splice(0, w));
  return shapeRows(rows, `בציור ${told(ns)}`, bare ? 0.85 : 1);
}
// k קבוצות שוות, ובכל אחת ns[0] עיגולים, ns[1] ריבועים, ns[2] משולשים
function groups(k, ns, aria = `${k} קבוצות, ובכל אחת ${told(ns)}`) {
  const one = each(ns), n = one.length, cols = n > 5 ? Math.ceil(n / 2) : n, C = 27, w = cols * C + 14, h = Math.ceil(n / cols) * C + 12, G = 12, line = Math.max(1, Math.min(k, Math.floor(430 / (w + G)))), o = [];
  for (let i = 0; i < k; i++) {
    const x = (i % line) * (w + G) + 3, y = Math.floor(i / line) * (h + G) + 3;
    o.push(`<rect class="fp-grp" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>`, ...one.map((s, j) => shape(s, x + 7 + C * ((j % cols) + 0.5), y + 6 + C * (Math.floor(j / cols) + 0.5), 10)));
  }
  return svgw(line * (w + G) - G + 6, Math.ceil(k / line) * (h + G) - G + 6, o.join(''), aria, 1);
}
// יחס, ומתחתיו אותו יחס אחרי שכפלו או חילקו את כל המספרים. names: של מי כל מספר. ops: מה עושים בין שורה לשורה, למשל "חלקי 5"
function ladder(names, rows, ops) {
  const CW = 116, M = 10, H = names.length ? 28 : 6, RH = 38, GAP = 44, n = rows[0].length, X = j => M + CW * (j + 0.5), Y = i => H + i * (RH + GAP), o = [];
  names.forEach((s, j) => o.push(txt(X(j), 19, s, 'fp-lab fp-rtl')));
  rows.forEach((r, i) => r.forEach((v, j) => {
    o.push(`<rect class="${v === '?' ? 'ex-ring' : 'pv-col'}" x="${X(j) - 37}" y="${Y(i)}" width="74" height="${RH}" rx="9"/>`, txt(X(j), Y(i) + 25, v === '?' ? v : nu(v), 'fn-n'));
    if (j) o.push(txt(X(j) - CW / 2, Y(i) + 25, ':', 'fn-n'));
    if (i) o.push(`<path class="ex-arr" d="M${X(j) - 24},${Y(i) - GAP + 5} V${Y(i) - 14}"/><path class="nl-arrh" d="M${X(j) - 24},${Y(i) - 4} l-6,-11 h12 z"/>`, txt(X(j) + 15, Y(i) - GAP / 2 + 5, ops[i - 1], 'nl-alab fp-rtl'));
  }));
  const say1 = r => r.join(' : ');
  return svgw(CW * n + 2 * M, Y(rows.length) - GAP + 4, o.join(''), `${names.length ? `${names.join(', ')}. ` : ''}${rows.map((r, i) => `${i ? `${ops[i - 1]}: ` : ''}${tx(say1(r))}`).join('. ')}`, 1);
}
const times = k => `כפול ${nu(k)}`, by = k => `חלקי ${nu(k)}`;
const step = (from, to) => (to[0] > from[0] ? times(to[0] / from[0]) : by(from[0] / to[0]));
const climb = (names, from, to, hide = -1) => ladder(names, [from, to.map((v, i) => (i === hide ? '?' : v))], [step(from, to)]);

/* ======================================================================
   שלב 1 · מה זה יחס   (סרטון: 10 סוסים ו־5 כלבים, 10 : 5)
   ====================================================================== */
function ratio(level, ctx = {}) {
  const t = kind(ctx, 'ratio', level === 1 ? ['pic', 'story', 'mean'] : level === 2 ? ['pic', 'story', 'which', 'rest'] : ['rest', 'more', 'slip', 'which']);
  if (t === 'pic') {
    const n = two(2, level === 1 ? 7 : 8, true), i = level === 1 ? 0 : rnd(0, 1), [A, B] = i ? [SHAPES[1], SHAPES[0]] : SHAPES, [a, b] = i ? [n[1], n[0]] : n;
    return ratioQ({
      visual: level === 1 ? inRows(n) : mixed(n), answer: [a, b], boxes: who(A, B),
      prompt: `כתבו את היחס בין מספר ${A.the} למספר ${B.the} שבציור.`,
      hints: [`סופרים כמה ${A.many} וכמה ${B.many} יש בציור.`, seq(A, B)],
      solution: [{ t: `בציור יש ${and(cnt(a, A), cnt(b, B))}.` }, { t: `${A.the} כתובים ראשונים בשאלה, ולכן כותבים קודם את המספר שלהם:` }, { m: rt(a, b) }],
      known: [{ v: [a, a + b], msg: `המספר השני שכתבתם הוא של כל הצורות ביחד. כאן צריך לכתוב רק את מספר ${B.the}.` }],
    });
  }
  if (t === 'story') {
    const [a, b] = two(3, level === 1 ? 12 : 20, true), P = place(a + b), { a: A, b: B, all } = P, turn = level === 2, [X, Y, x, y] = turn ? [B, A, b, a] : [A, B, a, b];
    return ratioQ({
      answer: [x, y], boxes: who(X, Y),
      prompt: `${P.at} יש ${and(cnt(a, A), cnt(b, B))}. כתבו את ${btw(X, Y)}.`,
      hints: ['ביחס כותבים שני מספרים, ונקודתיים ביניהם. איזה מספר צריך להיות ראשון?', seq(X, Y)],
      solution: [{ t: `קודם כותבים את מספר ${X.the}, $${x}$, ואחריו את מספר ${Y.the}, $${y}$:` }, { m: rt(x, y) }],
      known: [{ v: [x, a + b], msg: `המספר השני שכתבתם הוא של כל ${all.the} ביחד. כאן צריך לכתוב רק את מספר ${Y.the}.` }],
    });
  }
  if (t === 'mean') {
    const [a, b] = two(2, 7), P = pick(PLACES), { a: A, b: B, all } = P, d = Math.abs(a - b), [big, less] = a > b ? [A, B] : [B, A];
    return choT({
      prompt: `${P.at}, ${btw(A, B)} הוא $${rt(a, b)}$. מה אומר היחס הזה?`,
      ...choose(`${per(a, A, b, B)}.`, [`${per(b, A, a, B)}.`, `יש ${P.at} רק ${cnt(Math.max(a, b), all)}, ו־$${Math.min(a, b)}$ ${them(all)} ${A.many}.`, `מספר ${big.the} גדול ב־$${d}$ ממספר ${less.the}.`]),
      hints: [`המספר הראשון ביחס הוא של ${A.the}, והמספר השני הוא של ${B.the}.`, `חפשו משפט שיש בו $${a}$ ליד "${A.many}", ו־$${b}$ ליד "${B.many}".`],
      solution: [{ t: `המספר הראשון, $${a}$, הוא של ${A.the}. המספר השני, $${b}$, הוא של ${B.the}. לכן:` }, { t: `${per(a, A, b, B)}.` }],
    });
  }
  if (t === 'which') {
    const [a, b] = two(1, 5), i = rnd(0, 1), [A, B] = i ? [SHAPES[1], SHAPES[0]] : SHAPES, pic = (p, q) => mixed(i ? [q, p] : [p, q], true);
    const l = [[a, b], [b, a]];
    for (const p of shuffle([[a, b + 1], [a + 1, b], [a, a + b], [a + b, b], [a + 1, b + 1]])) if (l.length < 4 && !l.some(q => same(p, q))) l.push(p);
    const sh = shuffle(l);
    return choP({
      choices: sh.map(p => pic(...p)), correct: sh.indexOf(l[0]),
      prompt: `באיזה ציור היחס בין מספר ${A.the} למספר ${B.the} הוא $${rt(a, b)}$?`,
      hints: [`המספר הראשון ביחס הוא של ${A.the}, והשני של ${B.the}.`, `חפשו ציור שיש בו ${cnt(a, A)}. אחר כך בדקו כמה ${B.many} יש בו.`],
      solution: [{ t: `צריך ציור שיש בו ${and(cnt(a, A), cnt(b, B))}:` }, { svg: pic(a, b) }, { m: rt(a, b) }],
    });
  }
  if (t === 'rest') {
    const [a, b] = level === 2 ? two(3, 9) : two(5, 16), P = place(a + b), { a: A, b: B, all } = P, turn = level === 3, T = a + b, [X, Y, x, y] = turn ? [B, A, b, a] : [A, B, a, b];
    const msg = `המספר ${T} הוא של כל ${all.the} ביחד. קודם מצאו כמה ${B.many} יש.`;
    return ratioQ({
      answer: [x, y], boxes: who(X, Y),
      prompt: `${P.at} יש ${cnt(T, all)}: ${cnt(a, A)}, והשאר ${B.many}. כתבו את ${btw(X, Y)}.`,
      hints: [`קודם מוצאים כמה ${B.many} יש. כמה נשאר כשמורידים את ${A.the} מכל ${all.the}?`, seq(X, Y)],
      solution: [{ t: `קודם מוצאים כמה ${B.many} יש:` }, { m: `${T} - ${a} = ${b}` }, { t: `עכשיו כותבים את היחס. קודם ${X.the}, ואחר כך ${Y.the}:` }, { m: rt(x, y) }],
      known: [{ v: [a, T], msg }, { v: [T, a], msg }],
    });
  }
  if (t === 'more') {
    const a = rnd(7, 15), d = rnd(2, 6), up = Math.random() < 0.6 || a - d < 3, b = up ? a + d : a - d, P = place(a + b), { a: A, b: B } = P, w = up ? 'גדול' : 'קטן', wrong = up ? a - d : a + d;
    return ratioQ({
      answer: [a, b], boxes: who(A, B),
      prompt: `${P.at} יש ${cnt(a, A)}. מספר ${B.the} ${w} ב־$${d}$ ממספר ${A.the}. כתבו את ${btw(A, B)}.`,
      hints: [`קודם מוצאים כמה ${B.many} יש: $${d}$ ${up ? 'יותר' : 'פחות'} ממספר ${A.the}.`, seq(A, B)],
      solution: [{ t: `קודם מוצאים כמה ${B.many} יש:` }, { m: `${a} ${up ? '+' : '-'} ${d} = ${b}` }, { t: `עכשיו כותבים את היחס. קודם ${A.the}, ואחר כך ${B.the}:` }, { m: rt(a, b) }],
      known: [{ v: [a, d], msg: `המספר ${d} אומר רק בכמה מספר ${B.the} ${w} יותר. קודם מצאו כמה ${B.many} יש.` }, wrong > 0 && { v: [a, wrong], msg: `מספר ${B.the} ${w} ממספר ${A.the}, ולכן כאן ${up ? 'מוסיפים' : 'מחסרים'}.` }],
    });
  }
  // slip: בודקים יחס שילד כתב
  const [a, b] = two(4, 14), P = place(a + b), { a: A, b: B, all } = P, p = kid(), wrote = `${p.n} ${g(p, 'כתב', 'כתבה')}`, T = a + b, how = pick(['ok', 'turn', 'all']);
  const shown = how === 'ok' ? [a, b] : how === 'turn' ? [b, a] : [a, T], fix = (...r) => `וצריך לכתוב $${rt(...r)}$.`;
  const OK = 'אין טעות. היחס נכון.', TURN = `יש טעות. הסדר התהפך, ${fix(how === 'turn' ? [a, b] : [b, a])}`, ALL = `יש טעות. המספר השני הוא של כל ${all.the}, ${fix(a, b)}`, MORE = `יש טעות. המספר השני צריך להיות של כל ${all.the}, ${fix(a, T)}`;
  return choT({
    prompt: `${P.at} יש ${and(cnt(a, A), cnt(b, B))}. ${wrote} ש${btw(A, B)} הוא $${rt(shown)}$. האם יש טעות ביחס הזה? אם כן, מה הטעות?`,
    ...choose(how === 'ok' ? OK : how === 'turn' ? TURN : ALL, [OK, TURN, how !== 'all' && MORE].filter(s => s && !(how === 'turn' && s === TURN))),
    hints: [`כתבו בעצמכם את ${btw(A, B)}, ואחר כך השוו.`, seq(A, B)],
    solution: [{ t: `קודם כותבים את המספר של ${A.the}, ואחריו את המספר של ${B.the}:` }, { m: rt(a, b) }, { t: how === 'ok' ? `זה בדיוק היחס ש${wrote}. אין טעות.` : how === 'turn' ? `${wrote} את אותם מספרים, אבל בסדר הפוך.` : `${wrote} את מספר כל ${all.the}, $${T}$, במקום את מספר ${B.the}.` }],
  });
}

/* ======================================================================
   שלב 2 · מצמצמים יחס   (סרטון: 10 : 5, מחלקים ב־5 ומקבלים 2 : 1)
   ====================================================================== */
const DIVIDE = ([a, b], k) => `$${nu(a)}$ ו־$${nu(b)}$ מתחלקים שניהם ב־$${k}$`;
function reduce(level, ctx = {}) {
  const t = kind(ctx, 'reduce', level === 1 ? ['red', 'grp', 'same'] : level === 2 ? ['red', 'miss', 'story', 'same'] : ['red', 'miss', 'slip', 'odd']);
  if (t === 'red' || t === 'story') {
    const story = t === 'story', [p, q] = two(1, level === 1 ? 5 : 9), [k1, k2] = level === 3 ? pick([[2, 6], [5, 3], [4, 4], [10, 2], [4, 6], [5, 5], [10, 3], [10, 4]]) : [pick(level === 1 ? [2, 3, 4, 5, 10] : [4, 6, 7, 8, 9, 10])], k = k1 * (k2 || 1), a = p * k, b = q * k, d = k2 ? k1 : div([a, b]);
    const P = story ? place(a + b) : null;
    return ratioQ({
      answer: [p, q], boxes: { ...(story ? who(P.a, P.b) : {}), lowest: true },
      prompt: story ? `${P.at} יש ${and(cnt(a, P.a), cnt(b, P.b))}. כתבו את ${btw(P.a, P.b)}, וצמצמו אותו עד הסוף.` : `צמצמו עד הסוף את היחס $${rt(a, b)}$.`,
      hints: [`${story ? `היחס הוא $${rt(a, b)}$. ` : ''}מחפשים מספר שגם $${a}$ וגם $${b}$ מתחלקים בו.`, d === k ? `${DIVIDE([a, b], k)}. מחלקים כל אחד מהם ב־$${k}$.` : `${DIVIDE([a, b], d)}. אחרי שמחלקים, בודקים אם אפשר לצמצם עוד.`],
      solution: k2 ? [{ t: `${DIVIDE([a, b], k1)}. מחלקים, ורואים שאפשר לצמצם עוד. ${DIVIDE([p * k2, q * k2], k2)}:` }, { svg: ladder([], [[a, b], [p * k2, q * k2], [p, q]], [by(k1), by(k2)]) }, { m: `${rt(a, b)} = ${rt(p, q)}` }]
        : [{ t: `${DIVIDE([a, b], k)}. מחלקים את שניהם ב־$${k}$:` }, { svg: climb(story ? [P.a.s, P.b.s] : [], [a, b], [p, q]) }, { m: `${rt(a, b)} = ${rt(p, q)}` }],
    });
  }
  if (t === 'grp') {
    let p, q; do [p, q] = two(1, 4); while (q < 2);
    const k = rnd(2, 5), i = rnd(0, 1), [A, B] = i ? [SHAPES[1], SHAPES[0]] : SHAPES;
    return num({
      visual: groups(k, i ? [q, p] : [p, q]), answer: q,
      prompt: `בציור יש ${and(cnt(p * k, A), cnt(q * k, B))}, והם מסודרים בקבוצות שוות. כמה ${B.many} יש על כל ${cnt(p, A)}?`,
      hints: ['הסתכלו רק על קבוצה אחת בציור.', `בקבוצה אחת יש ${cnt(p, A)}. כמה ${B.many} יש באותה קבוצה?`],
      solution: [{ t: `יש $${k}$ קבוצות שוות. מחלקים את שני המספרים ב־$${k}$, והיחס לא משתנה:` }, { m: `${rt(p * k, q * k)} = ${rt(p, q)}` }, { t: `לכן ${per(p, A, q, B)}.` }],
      known: [{ v: q * k, msg: `זה מספר ${B.the} בכל הציור. כאן שואלים רק על קבוצה אחת.` }],
    });
  }
  if (t === 'same') {
    const [p, q] = two(1, level === 1 ? 5 : 7), k = rnd(2, level === 1 ? 5 : 8), up = level === 1 || Math.random() < 0.5, A = up ? [p, q] : [p * k, q * k], R = up ? [p * k, q * k] : [p, q];
    const bad = up ? [[q * k, p * k], [p + k, q + k], [p * k, q], [p, q * k], [p * k, q * k + k]] : [[q, p], [p, q * k], [p * k - k, q * k - k], [p + 1, q + 1]];
    return cho({
      prompt: `איזה יחס שווה ליחס $${rt(A)}$?`,
      ...choose(rt(R), bad.filter(b => b.every(v => v > 0) && b[0] !== b[1] && !same(b, A)).map(b => rt(b))),
      hints: ['כשכופלים או מחלקים את שני המספרים באותו מספר, היחס לא משתנה.', `בכל תשובה בודקים ${up ? 'במה כפלו' : 'במה חילקו'} את $${A[0]}$. האם ${up ? 'כפלו' : 'חילקו'} באותו מספר גם את $${A[1]}$?`],
      solution: [{ t: `${up ? 'כופלים' : 'מחלקים'} את שני המספרים ב־$${k}$, והיחס לא משתנה:` }, { svg: climb([], A, R) }, { m: `${rt(A)} = ${rt(R)}` }],
    });
  }
  if (t === 'miss') {
    const [p, q] = two(2, 9), j = rnd(0, 1); let m = 1, k = rnd(2, 9);
    if (level === 3) do { m = rnd(2, 6); k = rnd(2, 9); } while (k % m === 0 || m % k === 0);
    const A = [p * m, q * m], R = [p * k, q * k], i = 1 - j, low1 = [p, q], added = A[j] + R[i] - A[i], shown = l => l.map((v, c) => (c === j ? '?' : v)).join(' : ');
    return num({
      answer: R[j],
      prompt: `איזה מספר חסר?\n$${rt(A)} = ${shown(R)}$`,
      hints: [...(m > 1 ? [`קודם מצמצמים עד הסוף את היחס $${rt(A)}$.`] : []), `במה כופלים את $${low1[i]}$ כדי לקבל $${R[i]}$?`, `$${low1[i]}$ כפול $${k}$ זה $${R[i]}$. לכן גם את $${low1[j]}$ כופלים ב־$${k}$.`],
      solution: [...(m > 1 ? [{ t: `קודם מצמצמים. ${DIVIDE(A, m)}:` }, { m: `${rt(A)} = ${rt(p, q)}` }] : []), { svg: climb([], [p, q], R, j) }, { t: `$${low1[i]}$ כפול $${k}$ זה $${R[i]}$. כופלים ב־$${k}$ גם את $${low1[j]}$:` }, { m: `${low1[j]} * ${k} = ${R[j]}` }],
      known: [added > 0 && { v: added, msg: `${added > A[j] ? 'הוספתם אותו מספר לשני המספרים' : 'חיסרתם אותו מספר משני המספרים'}. כאן צריך לכפול או לחלק את שניהם באותו מספר.` }],
    });
  }
  if (t === 'odd') {
    const [p, q] = two(1, 6), ks = shuffle([1, 2, 3, 4, 5, 6]), three = ks.slice(0, 3).map(k => [p * k, q * k]), k = ks[3] + 1, odd = pick([[p * k, q * k + (q > 1 ? -1 : 1)], [q * k, p * k], [p + k, q + k]].filter(r => r[0] !== r[1] && !same(r, [p, q])));
    const all = shuffle([...three, odd]);
    return cho({
      prompt: 'שלושה מהיחסים האלה שווים זה לזה. איזה יחס שונה מהם?',
      choices: all.map(r => rt(r)), correct: all.indexOf(odd),
      hints: ['מצמצמים כל יחס עד הסוף, ומשווים.', `אחרי הצמצום, שלושה מהיחסים הם $${rt(p, q)}$.`],
      solution: [{ t: `שלושה יחסים שווים ליחס $${rt(p, q)}$:` }, ...three.filter(r => r[0] !== p).map(r => ({ m: `${rt(r)} = ${rt(p, q)}` })), { t: 'היחס השונה:' }, { m: rt(odd) }],
    });
  }
  // slip: בודקים צמצום של ילד
  const [p, q] = two(2, 7), k = pick([2, 3, 4, 5, 6]), a = p * k, b = q * k, z = kid(), how = pick(['ok', 'sub', 'one', 'turn']);
  const shown = { ok: [p, q], sub: [a - k, b - k], one: rnd(0, 1) ? [p, b] : [a, q], turn: [q, p] }[how];
  const did = { sub: `${g(z, 'חיסר', 'חיסרה')} משני המספרים, וצריך לחלק את שניהם.`, one: `${g(z, 'חילק', 'חילקה')} רק מספר אחד, וצריך לחלק את שניהם.`, turn: `${g(z, 'החליף', 'החליפה')} את הסדר של המספרים.` }, S = { ok: 'אין טעות. היחס נכון.', ...Object.fromEntries(Object.entries(did).map(([h, d]) => [h, `יש טעות. ${g(z, 'הוא', 'היא')} ${d}`])) };
  return choT({
    prompt: `${z.n} ${g(z, 'צמצם', 'צמצמה')} את היחס $${rt(a, b)}$ ו${g(z, 'קיבל', 'קיבלה')} $${rt(shown)}$. האם יש טעות בצמצום הזה? אם כן, מה הטעות?`,
    ...choose(S[how], Object.values(S)),
    hints: [`צמצמו בעצמכם את היחס $${rt(a, b)}$, והשוו.`, `כדי לצמצם מחלקים את שני המספרים באותו מספר. כאן אפשר לחלק ב־$${k}$.`],
    solution: [{ t: `מחלקים את שני המספרים ב־$${k}$:` }, { m: `${rt(a, b)} = ${rt(p, q)}` }, { t: how === 'ok' ? `זה בדיוק היחס ש${z.n} ${g(z, 'קיבל', 'קיבלה')}. אין טעות.` : `${z.n} ${did[how]}` }],
  });
}

/* ======================================================================
   שלב 3 · הסדר חשוב, וגם חלק מתוך הכול   (סרטון: היחס בין הכלבים לסוסים, 5 : 10)
   ====================================================================== */
const only = P => (P.a === BOYS || P.a === GIRLS ? '' : 'רק '); // "בסלסלה יש רק 3 תפוחים ו־4 אגסים"
const FRAC = { want: { simplest: 'nudge' }, note: 'שבר כותבים עם קו נטוי: קודם המונה, ואחריו המכנה.' }; // תשובה שהיא שבר
function order(level, ctx = {}) {
  const t = kind(ctx, 'order', level === 1 ? ['swap', 'whole', 'what'] : level === 2 ? ['swap', 'toWhole', 'what', 'part'] : ['back', 'fromWhole', 'slip', 'part']);
  if (t === 'swap') {
    const [p, q] = two(1, 9), k = level === 1 ? 1 : rnd(2, 6), a = p * k, b = q * k, P = pick(PLACES), { a: A, b: B } = P;
    return ratioQ({
      answer: [q, p], boxes: { ...who(B, A), lowest: level > 1 },
      prompt: `${P.at}, ${btw(A, B)} הוא $${rt(a, b)}$. כתבו את ${btw(B, A)}${level > 1 ? ', וצמצמו אותו עד הסוף' : ''}.`,
      hints: [`עכשיו המספר הראשון הוא של ${B.the}, והשני של ${A.the}.`, level > 1 ? `לפני הצמצום היחס הוא $${rt(b, a)}$. באיזה מספר שניהם מתחלקים?` : `ביחס שבשאלה, המספר של ${B.the} הוא $${b}$. אותו כותבים ראשון.`],
      solution: [{ t: `המספר של ${B.the} הוא $${b}$, והמספר של ${A.the} הוא $${a}$. קודם כותבים את המספר של ${B.the}:` }, ...(level > 1 ? [{ m: rt(b, a) }, { t: `מצמצמים. ${DIVIDE([b, a], k)}:` }, { m: `${rt(b, a)} = ${rt(q, p)}` }] : [{ m: rt(q, p) }])],
    });
  }
  if (t === 'whole') {
    const [a, b] = two(2, 11, true), P = place(a + b), { a: A, b: B, all } = P, T = a + b, C = whole(P);
    return ratioQ({
      answer: [a, T], boxes: who(A, C),
      prompt: `${P.at} יש ${only(P)}${and(cnt(a, A), cnt(b, B))}. כתבו את ${btw(A, C)}.`,
      hints: [`המספר השני ביחס הוא של כל ${all.the} ביחד. כמה ${all.many} יש ${P.at}?`, `מחברים את מספר ${A.the} ואת מספר ${B.the}:\n$${a} + ${b} = ${T}$`],
      solution: [{ t: `קודם מוצאים כמה ${all.many} יש ביחד:` }, { m: `${a} + ${b} = ${T}` }, { t: `עכשיו כותבים את היחס. קודם ${A.the}, ואחר כך כל ${all.the}:` }, { m: rt(a, T) }],
      known: [{ v: [a, b], msg: `כתבתם את ${btw(A, B)}. כאן המספר השני הוא של כל ${all.the} ביחד.` }],
    });
  }
  if (t === 'what') {
    const [p, q] = two(1, 6), k = level === 1 ? 1 : rnd(2, 5), a = (level === 1 && p + q < 6 ? 2 : k) * p, b = (level === 1 && p + q < 6 ? 2 : k) * q, P = place(a + b), { a: A, b: B } = P, C = whole(P), T = a + b, v = new Map([[A, a], [B, b], [C, T]]);
    const all = [[A, B], [B, A], [A, C], [B, C]], [X, Y] = pick(all), ask = [v.get(X), v.get(Y)], show = level === 1 ? ask : low(ask), name = (x, y) => btw(x, y).replace('היחס ', ''), eg = all.find(c => c[0] !== X || c[1] !== Y);
    return choT({
      prompt: `${P.at} יש ${only(P)}${and(cnt(a, A), cnt(b, B))}. בין אילו שני מספרים היחס${level === 1 ? '' : ' המצומצם'} הוא $${rt(show)}$?`,
      ...choose(name(X, Y), shuffle(all.filter(c => c[0] !== X || c[1] !== Y).map(c => name(...c)))),
      hints: level === 1 ? [`ביחד יש ${cnt(T, P.all)}. האם המספר הזה מופיע ביחס?`, `המספר הראשון ביחס הוא $${show[0]}$. של מי המספר הזה?`]
        : [`כתבו כל אחד מהיחסים שבתשובות, וצמצמו אותו. ביחד יש ${cnt(T, P.all)}.`, `למשל, היחס ${name(...eg)} הוא $${rt(eg.map(w => v.get(w)))}$, ואחרי צמצום $${rt(low(eg.map(w => v.get(w))))}$. בדקו כך גם את האחרים.`],
      solution: [{ t: `יש ${and(cnt(a, A), cnt(b, B))}, וביחד ${cnt(T, P.all)}.` }, { t: `${btw(X, Y)} הוא:` }, { m: level === 1 ? rt(ask) : `${rt(ask)} = ${rt(show)}` }],
    });
  }
  if (t === 'toWhole' || t === 'fromWhole' || t === 'back') {
    const [p, q] = two(1, level === 2 ? 7 : 9), P = pick(PLACES), { a: A, b: B, all } = P, T = p + q, C = whole(P), given = t === 'toWhole' ? `${btw(A, B)} הוא $${rt(p, q)}$` : t === 'back' ? `${A.the} ${they(A)} $${fr(p, T)}$ מכל ${all.the}` : `${btw(A, C)} הוא $${rt(p, T)}$`;
    if (t === 'toWhole') {
      return ratioQ({
        answer: [p, T], boxes: who(A, C),
        prompt: `${P.at} יש ${only(P)}${A.many} ו${B.many}. ${given}. כתבו את ${btw(A, C)}.`,
        hints: [`${per(p, A, q, B)}. כמה ${all.many} יש כאן ביחד?`, `המספר הראשון הוא של ${A.the}, והמספר השני הוא של כל ${all.the} ביחד.`],
        solution: [{ t: `${per(p, A, q, B)}. ביחד:` }, { m: `${p} + ${q} = ${T}` }, { t: `לכן ${btw(A, C)} הוא:` }, { m: rt(p, T) }],
        known: [{ v: [q, T], msg: `המספר הראשון שכתבתם הוא של ${B.the}. כאן הוא צריך להיות של ${A.the}.` }, { v: [p, q], msg: `זה היחס שכתוב בשאלה. עכשיו המספר השני הוא של כל ${all.the} ביחד.` }],
      });
    }
    return ratioQ({
      answer: [p, q], boxes: who(A, B),
      prompt: `${P.at} יש ${only(P)}${A.many} ו${B.many}. ${given}. כתבו את ${btw(A, B)}.`,
      hints: [`מתוך כל $${T}$ ${all.many}, כמה ${they(all)} ${A.many}? וכמה ${they(all)} ${B.many}?`, `כל השאר ${they(B)} ${B.many}. מחסרים:\n$${T} - ${p} = ${q}$`],
      solution: [{ t: `מתוך כל $${T}$ ${all.many}, יש ${cnt(p, A)}. כל השאר ${they(B)} ${B.many}:` }, { m: `${T} - ${p} = ${q}` }, { t: `לכן ${btw(A, B)} הוא:` }, { m: rt(p, q) }],
      known: [{ v: [p, T], msg: `המספר ${T} הוא של כל ${all.the} ביחד. קודם מצאו מה המספר של ${B.the}.` }],
    });
  }
  if (t === 'part') {
    const [p, q] = two(1, level === 2 ? 8 : 5), k = level === 2 ? 1 : rnd(2, 6), a = p * k, b = q * k, T = a + b, P = level === 2 ? pick(PLACES) : place(T), { a: A, b: B, all } = P, x = new Q(a, T);
    return num({
      ...FRAC, answer: x,
      prompt: `${level === 2 ? `${P.at} יש ${only(P)}${A.many} ו${B.many}. ${btw(A, B)} הוא $${rt(p, q)}$.` : `${P.at} יש ${only(P)}${and(cnt(a, A), cnt(b, B))}.`} איזה חלק מכל ${all.the} ${they(A)} ${A.the}? כתבו שבר.`,
      hints: [level === 2 ? `${per(p, A, q, B)}. כמה ${all.many} יש כאן ביחד?` : `כמה ${all.many} יש ביחד?`, `במונה כותבים את המספר של ${A.the}, ובמכנה את המספר של כל ${all.the} ביחד.`],
      solution: [{ t: level === 2 ? `${per(p, A, q, B)}. ביחד:` : `קודם מוצאים כמה ${all.many} יש ביחד:` }, { m: `${a} + ${b} = ${T}` }, { t: `${A.the} ${they(A)} $${a}$ מתוך $${T}$:` }, { m: k > 1 ? `${fr(a, T)} = ${fr(p, p + q)}` : fr(a, T) }],
      known: [{ v: new Q(a, b), msg: `במכנה צריך לכתוב את המספר של כל ${all.the} ביחד, ולא רק של ${B.the}.` }, { v: new Q(b, T), msg: `זה החלק של ${B.the}. כאן שואלים על ${A.the}.` }],
    });
  }
  // slip: בודקים משפט על חלק מתוך הכול
  let p, q; do [p, q] = two(1, 8); while (p > q);
  const P = pick(PLACES), { a: A, b: B, all } = P, T = p + q, z = kid(), how = pick(['ok', 'part', 'part', 'other']), F = { ok: fr(p, T), part: fr(p, q), other: fr(q, T) }, is = f => `${A.the} ${they(A)} $${f}$ מכל ${all.the}.`;
  return choT({
    prompt: `${P.at} יש ${only(P)}${A.many} ו${B.many}. ${btw(A, B)} הוא $${rt(p, q)}$. ${z.n} ${g(z, 'אמר', 'אמרה')}: "${is(F[how])}" האם יש טעות במשפט הזה? אם כן, מה הטעות?`,
    ...choose(how === 'ok' ? 'אין טעות. המשפט נכון.' : `יש טעות. ${is(F.ok)}`, ['אין טעות. המשפט נכון.', ...['part', 'other'].filter(h => h !== how).map(h => `יש טעות. ${is(F[h])}`)]),
    hints: [`${per(p, A, q, B)}. כמה ${all.many} יש כאן ביחד?`, `החלק של ${A.the} הוא שבר. במכנה שלו כותבים את המספר של כל ${all.the} ביחד.`],
    solution: [{ t: `${per(p, A, q, B)}. ביחד:` }, { m: `${p} + ${q} = ${T}` }, { t: `לכן ${is(F.ok)}` }, { t: how === 'ok' ? `זה בדיוק המשפט של ${z.n}. אין טעות.` : how === 'part' ? `במשפט של ${z.n}, המכנה הוא רק המספר של ${B.the}.` : `המשפט של ${z.n} אומר מה החלק של ${B.the}, ולא של ${A.the}.` }],
  });
}

/* ======================================================================
   שלב 4 · יודעים כמות אחת ומוצאים את השנייה   (סרטון: היחס 5 : 1, 100 בנות, כמה בנים?)
   ====================================================================== */
// יחס של 1 : k. ks: כמה על כל אחד. n: כמה יש מהסוג הראשון
const ONES = [
  { at: 'בטיול', a: W('מדריך אחד', 'מדריכים', 'המדריכים'), b: W('ילד אחד', 'ילדים', 'הילדים'), ks: [6, 8, 9, 10, 12], n: [3, 9] },
  { at: 'באולם', a: W('שולחן אחד', 'שולחנות', 'השולחנות'), b: W('כיסא אחד', 'כיסאות', 'הכיסאות'), ks: [4, 6, 8, 10], n: [4, 12] },
  { at: 'בגינה', a: W('עץ אחד', 'עצים', 'העצים'), b: W('שיח אחד', 'שיחים', 'השיחים'), ks: [2, 3, 4, 5], n: [3, 12] },
  { at: 'בבית הספר', a: W('מורה אחד', 'מורים', 'המורים'), b: W('תלמיד אחד', 'תלמידים', 'התלמידים'), ks: [10, 11, 12, 15], n: [15, 40] },
];
// אותו יחס בכל אחת מכמה חבילות
const PACKS = [
  { say: 'מכינים שקיות של סוכריות. בכל שקית, ', p: PLACES[4] }, { say: 'מכינים מחרוזות. בכל מחרוזת, ', p: PLACES[5] }, { say: 'מכינים סלסלות של פירות. בכל סלסלה, ', p: PLACES[2] },
  { say: 'מכינים זרים של פרחים. בכל זר, ', p: PLACES[3] }, { say: 'מסדרים עוגיות על מגשים. על כל מגש, ', p: PLACES[8] },
];
function missing(level, ctx = {}) {
  const t = kind(ctx, 'missing', level === 1 ? ['one', 'pair', 'pair'] : level === 2 ? ['one', 'pair', 'table'] : ['total', 'unred', 'table']);
  if (t === 'one') {
    const c = pick(ONES), k = pick(c.ks), n = rnd(...c.n), up = level === 1, { a: A, b: B } = c, [K, U, x, y] = up ? [A, B, n, n * k] : [B, A, n * k, n];
    return num({
      answer: y,
      prompt: `${c.at}, ${btw(A, B)} הוא $${rt(1, k)}$. ${c.at} יש ${cnt(x, K)}. כמה ${U.many} יש ${c.at}?`,
      hints: [`היחס אומר ש${per(1, A, k, B)}.`, up ? `מספר ${B.the} גדול פי $${k}$ ממספר ${A.the}.` : `מחלקים את ${B.the} לקבוצות של $${k}$. בכל קבוצה כזו יש ${A.one}.`],
      solution: [{ t: `${per(1, A, k, B)}. ${up ? `לכן כופלים את מספר ${A.the} ב־$${k}$:` : `לכן מחלקים את מספר ${B.the} ב־$${k}$:`}` }, { m: up ? `${n} * ${k} = ${n * k}` : `${fr(n * k, k)} = ${n}` }],
      known: [up ? { v: n + k, msg: `חיברתם את שני המספרים. ${per(1, A, k, B).replace(/\$/g, '')}, ולכן צריך לכפול.` } : { v: n * k - k, msg: `חיסרתם. ${per(1, A, k, B).replace(/\$/g, '')}, ולכן צריך לחלק ב־${k}.` }],
    });
  }
  if (t === 'pair' || t === 'unred' || t === 'total') {
    const [p, q] = two(level === 1 ? 2 : 3, level === 1 ? 5 : 9), k = rnd(2, level === 1 ? 5 : 9), m = t === 'unred' ? pick([2, 3, 4].filter(v => k % v)) : 1, a = p * k, b = q * k, T = a + b, P = place(T), { a: A, b: B, all } = P;
    const total = t === 'total', head = `${P.at}, ${btw(A, B)} הוא $${rt(p * m, q * m)}$. יש שם ${cnt(a, A)}.`;
    return num({
      answer: total ? T : b,
      prompt: `${head} כמה ${total ? `${all.many} יש ${P.at} ביחד` : `${B.many} יש שם`}?`,
      hints: [...(m > 1 ? [`קודם מצמצמים עד הסוף את היחס $${rt(p * m, q * m)}$.`] : []), `במה כופלים את $${p}$ כדי לקבל $${a}$?`, `$${p}$ כפול $${k}$ זה $${a}$. לכן גם את $${q}$ כופלים ב־$${k}$.${total ? ' בסוף מחברים.' : ''}`],
      solution: [
        ...(m > 1 ? [{ t: `קודם מצמצמים. ${DIVIDE([p * m, q * m], m)}:` }, { m: `${rt(p * m, q * m)} = ${rt(p, q)}` }] : []),
        { t: `${per(p, A, q, B)}. כדי להגיע ל${cnt(a, A).replace(/^\$/, '־$')}, כופלים ב־$${k}$ את שני המספרים:` }, { svg: climb([A.s, B.s], [p, q], [a, b], 1) }, { m: `${q} * ${k} = ${b}` },
        ...(total ? [{ t: `יש ${and(cnt(a, A), cnt(b, B))}. ביחד:` }, { m: `${a} + ${b} = ${T}` }] : []),
      ],
      known: [
        total && { v: b, msg: `זה מספר ${B.the}. שואלים כמה ${all.many} יש ביחד.` },
        { v: q * m + a - p * m, msg: 'הוספתם אותו מספר לשני המספרים. ביחס כופלים את שני המספרים באותו מספר.' },
        { v: k, msg: `זה המספר שכופלים בו. עכשיו כפלו בו גם את ${q}.` },
      ],
    });
  }
  // table: אותו יחס בכמה חבילות
  const [p, q] = two(1, level === 2 ? 5 : 7), { say: intro, p: P } = pick(PACKS), { a: A, b: B } = P, top = level === 2 ? 6 : 9, ks = shuffle([...Array(top - 1)].map((_, i) => i + 2)).slice(0, 3).sort((x, y) => x - y), m = level === 2 ? 1 : ks.shift(), side = shuffle(ks.map((_, i) => i % 2));
  const rows = [[p * m, q * m], ...ks.map(k => [p * k, q * k])], holes = rows.map((r, i) => (i ? r.map((v, j) => (j === side[i - 1] ? null : `$${v}$`)) : r.map(v => `$${v}$`))), line = (k, j) => ({ m: `${[p, q][j]} * ${k} = ${[p, q][j] * k}` });
  return tableQ({
    answer: ks.map((k, i) => [p, q][side[i]] * k), head: [A.s, B.s], rows: holes, boxes: { noMinus: true },
    prompt: `${intro}${btw(A, B)} הוא $${rt(p, q)}$. השלימו את הטבלה.`,
    hints: [`בכל שורה היחס הוא $${rt(p, q)}$. במה כפלו את המספר שכבר כתוב בשורה?`, 'את המספר החסר מקבלים כשכופלים באותו מספר.'],
    solution: ks.flatMap((k, i) => { const j = side[i], o = 1 - j; return [{ t: `בשורה עם $${rows[i + 1][o]}$ ${[A, B][o].many}: $${[p, q][o]}$ כפול $${k}$ זה $${rows[i + 1][o]}$, ולכן כופלים ב־$${k}$ גם את $${[p, q][j]}$:` }, line(k, j)]; }),
  });
}

/* ======================================================================
   שלב 5 · מחלקים כמות לפי יחס   (סרטון: 40 תלמידים, 2 : 3. כמה בנות?)
   ====================================================================== */
const PART = W('חלק אחד', 'חלקים', 'החלקים'), CUP = W('כוס אחת', 'כוסות', 'הכוסות', 1), LITER = W('ליטר אחד', 'ליטרים', 'הליטרים'), KG = W('קילוגרם אחד', 'קילוגרמים', 'הקילוגרמים'), GRAM = W('גרם אחד', 'גרם', 'הגרמים');
// הפס: חלקים שווים לפי היחס. in: מה כתוב בכל חלק, sums: מה כתוב מתחת לכל סוג, all: מה כתוב מעל כל הפס
const FILL = ['ex-a', 'ex-b', 'fp-off'];
const shek = s => (/₪/.test(s) ? `\u200F${s}` : s); // בציור, כמו בטקסט: הסימן ₪ משמאל למספר
function bar(ns, { names = [], put = '', sums = [], all = '' } = {}) {
  const T = sum(ns), w = Math.max(23, Math.min(62, 400 / T)), M = 34, y = all ? 34 : 6, H = 38, o = [], W2 = T * w + 2 * M;
  let x = M;
  if (all) o.push(`<path class="fp-cut" d="M${M},${y - 6} v-6 H${r1(M + T * w)} v6"/>`, txt(W2 / 2, 15, shek(all), 'fp-lab fp-rtl'));
  ns.forEach((n, k) => {
    for (let i = 0; i < n; i++) o.push(`<rect class="${FILL[k]} fp-sec" x="${r1(x + i * w)}" y="${y}" width="${r1(w)}" height="${H}"/>`, put === '' ? '' : txt(x + (i + 0.5) * w, y + 25, put, 'fn-n'));
    const c = x + (n * w) / 2;
    o.push(`<path class="fp-cut" d="M${r1(x + 2)},${y + H + 5} v5 H${r1(x + n * w - 2)} v-5"/>`, txt(c, y + H + 27, names[k] ?? '', 'fp-lab fp-rtl'), sums[k] == null ? '' : txt(c, y + H + 48, shek(sums[k]), 'fn-n fp-rtl'));
    x += n * w;
  });
  return svgw(W2, y + H + (sums.length ? 56 : 34), o.join(''), `פס של ${say(T, PART)} שווים: ${and(...ns.map((n, k) => `${say(n, PART)} של ${names[k]}${sums[k] == null ? '' : ` (${sums[k]})`}`))}${put === '' ? '' : `. בכל חלק ${put}`}${all ? `. הכול ביחד: ${all}` : ''}`, 1);
}
const partsOf = (ns, ws) => `היחס הוא $${rt(ns)}$. לכן יש ${and(...ns.map((n, k) => `${cnt(n, PART)} של ${ws[k].many}`))}`;
// כמה יש ב־n חלקים, כשבכל חלק יש k
const taken = (who, n, k) => [{ t: `${who} ${cnt(n, PART)}${n === 1 ? ', ולכן' : `, ובכל חלק יש $${nu(k)}$`}:` }, { m: n === 1 ? nu(k) : `${n} * ${nu(k)} = ${nu(n * k)}` }];
// הפתרון: כמה חלקים, כמה בכל חלק, וכמה בחלקים ששואלים עליהם. u: מה מחלקים, למשל שקלים
const splitUp = (ns, ws, T, u, i) => {
  const S = sum(ns), k = T / S;
  return [{ t: `${partsOf(ns, ws)}. ביחד:` }, { m: `${ns.join(' + ')} = ${S}` }, { t: `מחלקים את כל ה־$${nu(T)}$ ל־$${S}$ חלקים שווים. בכל חלק יש:` }, { m: `${fr(T, S)} = ${nu(k)}` }, { svg: bar(ns, { names: ws.map(w => w.s), put: nu(k), all: u }) },
    ...(i == null ? [] : taken(`${ws[i].the} ${they(ws[i])}`, ns[i], k))];
};
// תערובות: מה מכינים, ממה, באיזו יחידה, יחסים מתאימים, וכמה בכל חלק
const MIXES = [
  { of: 'מיץ', from: 'מכינים מיץ מתרכיז וממים', a: one1(W('', 'תרכיז', 'התרכיז')), b: W('', 'מים', 'המים'), u: CUP, r: [[1, 3], [1, 4], [1, 5], [2, 5], [2, 7]], k: [2, 3, 4, 5, 6] },
  { of: 'צבע ירוק', from: 'מערבבים צבע כחול וצבע צהוב, ומקבלים צבע ירוק', a: one1(W('', 'צבע כחול', 'הצבע הכחול', 0, 'כחול')), b: one1(W('', 'צבע צהוב', 'הצבע הצהוב', 0, 'צהוב')), u: LITER, r: [[1, 2], [1, 3], [2, 3], [2, 5], [3, 4]], k: [2, 3, 4, 5, 6] },
  { of: 'צבע ורוד', from: 'מערבבים צבע אדום וצבע לבן, ומקבלים צבע ורוד', a: one1(W('', 'צבע אדום', 'הצבע האדום', 0, 'אדום')), b: one1(W('', 'צבע לבן', 'הצבע הלבן', 0, 'לבן')), u: LITER, r: [[1, 4], [2, 5], [3, 5], [1, 6]], k: [2, 3, 4, 5, 6] },
  { of: 'תערובת', from: 'מכינים תערובת של אגוזים וצימוקים', a: W('', 'אגוזים', 'האגוזים'), b: W('', 'צימוקים', 'הצימוקים'), u: GRAM, r: [[2, 1], [3, 2], [4, 1], [5, 3]], k: [50, 100, 150] },
];
const mixOf = (n, u, what) => (n === 1 ? `${u.one} של ${what}` : `$${nu(n)}$ ${u.many} של ${what}`); // "$20$ כוסות של מיץ"
const kids = n => { const l = []; while (l.length < n) { const p = kid(); if (!l.some(q => q.n === p.n)) l.push(p); } return l; };
const among = l => (l.every(p => p.f) ? 'ביניהן' : 'ביניהם'), got = p => `${g(p, 'קיבל', 'קיבלה')} ${p.n}`, eachOf = l => (l.every(p => p.f) ? 'כל אחת מהן' : 'כל אחד מהם');
function share(level, ctx = {}) {
  const t = kind(ctx, 'share', level === 1 ? ['part', 'mix', 'one'] : level === 2 ? ['part', 'two', 'could', 'mix'] : ['diff', 'two', 'could', 'part']);
  if (t === 'part' || t === 'one') {
    const [p, q] = two(1, level === 1 ? 4 : level === 2 ? 7 : 9), S = p + q, k = level === 1 ? rnd(2, 6) : level === 2 ? rnd(4, 9) : pick([8, 9, 11, 12, 15, 20]), T = S * k, P = place(T), { a: A, b: B, all } = P;
    if (t === 'one') {
      return num({
        answer: k, visual: bar([p, q], { names: [A.s, B.s], all: say(T, all) }),
        prompt: `${P.at} יש ${cnt(T, all)}. ${btw(A, B)} הוא $${rt(p, q)}$, ולפי היחס הזה חילקו את הפס שבציור לחלקים שווים. כמה ${all.many} יש בכל חלק?`,
        hints: ['ספרו כמה חלקים שווים יש בכל הפס.', `מחלקים את כל ה־$${T}$ במספר החלקים, $${S}$.`],
        solution: [{ t: `בפס יש ${cnt(p, PART)} של ${A.many}${/^\$/.test(cnt(q, PART)) ? ' ו־' : ' ו'}${cnt(q, PART)} של ${B.many}. ביחד:` }, { m: `${p} + ${q} = ${S}` }, { t: `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים:` }, { m: `${fr(T, S)} = ${k}` }],
        known: [{ v: p * k, msg: `זה מספר כל ${A.the}. כאן שואלים רק על חלק אחד מהפס.` }, { v: q * k, msg: `זה מספר כל ${B.the}. כאן שואלים רק על חלק אחד מהפס.` }, { v: S, msg: 'זה מספר החלקים. כאן שואלים כמה יש בכל חלק.' }],
      });
    }
    return num({
      answer: p * k,
      prompt: `${P.at} יש ${cnt(T, all)}. ${btw(A, B)} הוא $${rt(p, q)}$. כמה ${A.many} יש ${P.at}?`,
      hints: [`${per(p, A, q, B)}. כמה ${all.many} ${they(all)} ביחד?`, `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים. ${A.the} ${they(A)} ${cnt(p, PART)}.`],
      solution: splitUp([p, q], [A, B], T, say(T, all), 0),
      known: [{ v: q * k, msg: `זה מספר ${B.the}. כאן שואלים על ${A.the}.` }, p > 1 && { v: k, msg: `זה מה שיש בחלק אחד. ${A.the} ${they(A)} ${p} חלקים.` }, p > 1 && T % p === 0 && { v: T / p, msg: `חילקתם רק ב־${p}. צריך לחלק במספר של כל החלקים ביחד.` }],
    });
  }
  if (t === 'mix') {
    const M = pick(MIXES), [p, q] = pick(M.r), S = p + q, k = pick(M.k), T = S * k, i = rnd(0, 1), A = [M.a, M.b][i], n = [p, q][i];
    return num({
      answer: n * k,
      prompt: `${M.from}. היחס בין כמות ${M.a.the} לכמות ${M.b.the} הוא $${rt(p, q)}$. כמה ${M.u.many} של ${A.many} צריך כדי להכין ${mixOf(T, M.u, M.of)}?`,
      hints: [`${partsOf([p, q], [M.a, M.b])}. כמה חלקים יש ביחד?`, `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים. כמה ${M.u.many} יש בכל חלק?`],
      solution: splitUp([p, q], [M.a, M.b], T, `${say(T, M.u)} של ${M.of}`, i),
      known: [{ v: T - n * k, msg: `זו הכמות של ${[M.b, M.a][i].the}. כאן שואלים על ${A.the}.` }, n > 1 && { v: k, msg: `זו הכמות בחלק אחד. ${A.the} ${they(A)} ${n} חלקים.` }],
    });
  }
  if (t === 'two') {
    const l = kids(2), [p, q] = two(1, level === 2 ? 5 : 8), S = p + q, k = pick(level === 2 ? [4, 5, 6, 8, 10] : [7, 9, 12, 15, 20]), T = S * k, sumIs = m => `הסכום ש${got(m)}`;
    const ws = l.map(m => W('', m.n, m.n, m.f)), names = l.map(m => m.n);
    return tableQ({
      answer: [p * k, q * k], head: names, rows: [[null, null]], boxes: { noMinus: true },
      prompt: `${l[0].n} ו${l[1].n} חילקו ${among(l)} $${T}$ ₪. היחס בין ${sumIs(l[0])} לבין ${sumIs(l[1])} הוא $${rt(p, q)}$. כמה שקלים ${g({ f: l.every(m => m.f) }, 'קיבל', 'קיבלה')} ${eachOf(l)}?`,
      hints: [`${partsOf([p, q], ws)}. כמה חלקים יש ביחד?`, `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים. בכל חלק יש $${k}$ ₪.`],
      solution: [...splitUp([p, q], ws, T, `${T} ₪`), ...l.flatMap((m, i) => taken(`${m.n} ${g(m, 'קיבל', 'קיבלה')}`, [p, q][i], k))],
      known: [{ v: [q * k, p * k], msg: `הסכומים נכונים, אבל החלפתם בין ${names[0]} לבין ${names[1]}.` }],
      explain: ([a, b]) => (a + b !== T ? `ביחד הסכומים צריכים להיות ${T} שקלים. אצלכם יצא ביחד ${nu(a + b)}.` : null),
    });
  }
  if (t === 'could') {
    let p, q; do [p, q] = two(1, 7); while (p + q < 5);
    const S = p + q, P = pick(PLACES.filter(c => c.max >= 60 && c.max < 200)), { a: A, b: B, all } = P;
    if (level === 2) {
      const T = S * rnd(3, Math.floor(60 / S)), l = new Set(); while (l.size < 3) { const v = T + rnd(-9, 9); if (v > S && v % S) l.add(v); }
      return cho({
        prompt: `${P.at} יש ${only(P)}${A.many} ו${B.many}. ${btw(A, B)} הוא $${rt(p, q)}$. כמה ${all.many} ${all.f ? 'יכולות' : 'יכולים'} להיות ${P.at} בסך הכול?`,
        ...choose(`${T}`, [...l].map(String)),
        hints: [`${per(p, A, q, B)}. כמה ${all.many} ${they(all)} ביחד?`, `אפשר לחלק את כל ${all.the} לקבוצות של $${S}$. לכן המספר צריך להתחלק ב־$${S}$.`],
        solution: [{ t: `${per(p, A, q, B)}. ביחד:` }, { m: `${p} + ${q} = ${S}` }, { t: `אפשר לחלק את כל ${all.the} לקבוצות של $${S}$, ולכן המספר ${all.f ? 'שלהן' : 'שלהם'} מתחלק ב־$${S}$. מבין התשובות, רק מספר אחד מתאים:` }, { m: `${T} = ${S} * ${T / S}` }],
      });
    }
    const yes = Math.random() < 0.45, n = rnd(3, Math.floor(60 / S)); let T = S * n; if (!yes) do T = S * n + rnd(1, S - 1); while (T % p && T % q);
    const by1 = [p, q].filter(v => v > 1 && T % v === 0), no1 = [p, q].filter(v => T % v), right = yes ? `כן, כי $${T}$ מתחלק ב־$${S}$.` : `לא, כי $${T}$ לא מתחלק ב־$${S}$.`;
    return choT({
      prompt: `${P.at} יש ${only(P)}${A.many} ו${B.many}. ${btw(A, B)} הוא $${rt(p, q)}$. האם ייתכן שיש ${P.at} בדיוק ${cnt(T, all)}?`,
      ...choose(right, [yes ? (no1.length ? `לא, כי $${T}$ לא מתחלק ב־$${no1[0]}$.` : `לא, כי $${T}$ גדול מדי.`) : by1.length ? `כן, כי $${T}$ מתחלק ב־$${by1[0]}$.` : `כן, כי $${T}$ גדול מ־$${S}$.`, `אי אפשר לדעת, כי לא כתוב כמה ${A.many} יש.`]),
      hints: [`${per(p, A, q, B)}. כמה ${all.many} ${they(all)} ביחד?`, `מחלקים את כל ${all.the} לקבוצות של $${S}$. האם אפשר לחלק כך $${T}$ ${all.many}, בלי שארית?`],
      solution: [{ t: `${per(p, A, q, B)}. ביחד:` }, { m: `${p} + ${q} = ${S}` }, { t: `לכן אפשר לחלק את כל ${all.the} לקבוצות של $${S}$, בלי שארית.` }, ...(yes ? [{ m: `${fr(T, S)} = ${T / S}` }, { t: `לכן זה ייתכן: יש $${T / S}$ קבוצות של $${S}$.` }] : [{ t: `אבל $${T}$ לא מתחלק ב־$${S}$, ולכן זה לא ייתכן.` }])],
    });
  }
  // diff: יודעים בכמה סוג אחד גדול מהשני
  let p, q; do [p, q] = two(1, 9); while (q - p < 1 || q - p > 5);
  const k = pick([2, 3, 4, 5, 6, 7, 8]), d = q - p, T = (p + q) * k, P = place(T), { a: A, b: B, all } = P, i = pick([0, 1, 2]), ask = [A, B, all][i], n = [p, q, p + q][i];
  return num({
    answer: n * k,
    prompt: `${P.at}, ${btw(A, B)} הוא $${rt(p, q)}$. מספר ${B.the} גדול ב־$${d * k}$ ממספר ${A.the}. כמה ${ask.many} יש ${P.at}${i === 2 ? ' ביחד' : ''}?`,
    hints: [`${A.the} ${they(A)} ${cnt(p, PART)}, ו${B.the} ${they(B)} ${cnt(q, PART)}. מה ההפרש בחלקים?`, d === 1 ? `ההפרש הוא חלק אחד, ולכן בכל חלק יש $${k}$.` : `ההפרש הוא $${d}$ חלקים, והם שווים ביחד ל־$${d * k}$. כמה יש בכל חלק?`],
    solution: [
      { t: `${A.the} ${they(A)} ${cnt(p, PART)}, ו${B.the} ${they(B)} ${cnt(q, PART)}. ההפרש, בחלקים:` }, { m: `${q} - ${p} = ${d}` },
      ...(d === 1 ? [{ t: `ההפרש הוא חלק אחד, ולכן בכל חלק יש $${k}$.` }] : [{ t: `$${d}$ חלקים הם $${d * k}$ ${all.many}. לכן בכל חלק יש:` }, { m: `${fr(d * k, d)} = ${k}` }]),
      { svg: bar([p, q], { names: [A.s, B.s], put: `${k}` }) }, { t: i === 2 ? `ביחד יש $${p + q}$ חלקים:` : `${ask.the} ${they(ask)} ${cnt(n, PART)}:` }, { m: `${n} * ${k} = ${n * k}` },
    ],
    known: [i !== 0 && { v: p * k, msg: `זה מספר ${A.the}. שימו לב על מה שואלים.` }, i !== 1 && { v: q * k, msg: `זה מספר ${B.the}. שימו לב על מה שואלים.` }, i !== 2 && { v: (p + q) * k, msg: `זה מספר כל ${all.the} ביחד. שימו לב על מה שואלים.` }, { v: k, msg: `זה מה שיש בחלק אחד. עכשיו צריך לכפול במספר החלקים.` }],
  });
}

/* ======================================================================
   שלב 6 · יחס בין שלושה דברים   (סרטון: 20 תפוחים, 40 תפוזים ו־60 תותים, 1 : 2 : 3)
   ====================================================================== */
const TRIOS = [
  { at: 'בחנות', l: [W('תפוח אחד', 'תפוחים', 'התפוחים'), W('תפוז אחד', 'תפוזים', 'התפוזים'), W('אגס אחד', 'אגסים', 'האגסים')], all: W('פרי אחד', 'פירות', 'הפירות') },
  { at: 'בקופסה', l: [W('כדור אדום אחד', 'כדורים אדומים', 'הכדורים האדומים', 0, 'אדומים'), W('כדור כחול אחד', 'כדורים כחולים', 'הכדורים הכחולים', 0, 'כחולים'), W('כדור צהוב אחד', 'כדורים צהובים', 'הכדורים הצהובים', 0, 'צהובים')], all: W('כדור אחד', 'כדורים', 'הכדורים') },
  { at: 'בחווה', l: [W('כבשה אחת', 'כבשים', 'הכבשים', 1), W('תרנגולת אחת', 'תרנגולות', 'התרנגולות', 1), W('פרה אחת', 'פרות', 'הפרות', 1)], all: W('חיה אחת', 'חיות', 'החיות', 1) },
  { at: 'בגינה', l: [W('ורד אחד', 'ורדים', 'הוורדים'), W('נרקיס אחד', 'נרקיסים', 'הנרקיסים'), W('צבעוני אחד', 'צבעונים', 'הצבעונים')], all: W('פרח אחד', 'פרחים', 'הפרחים') },
  { at: 'במחרוזת', l: [W('חרוז כחול אחד', 'חרוזים כחולים', 'החרוזים הכחולים', 0, 'כחולים'), W('חרוז לבן אחד', 'חרוזים לבנים', 'החרוזים הלבנים', 0, 'לבנים'), W('חרוז ירוק אחד', 'חרוזים ירוקים', 'החרוזים הירוקים', 0, 'ירוקים')], all: W('חרוז אחד', 'חרוזים', 'החרוזים') },
  { at: 'על המדף', l: [W('ספר מתח אחד', 'ספרי מתח', 'ספרי המתח', 0, 'מתח'), W('ספר מדע אחד', 'ספרי מדע', 'ספרי המדע', 0, 'מדע'), W('ספר שירים אחד', 'ספרי שירים', 'ספרי השירים', 0, 'שירים')], all: W('ספר אחד', 'ספרים', 'הספרים') },
];
const trio = () => { const t = pick(TRIOS); return { ...t, l: shuffle(t.l) }; };
const btw3 = ([a, b, c]) => `היחס בין מספר ${a.the}, מספר ${b.the} ומספר ${c.the}`;
const seq3 = ([a, b, c]) => `הסדר הוא לפי השאלה: קודם המספר של ${a.the}, אחר כך של ${b.the}, ובסוף של ${c.the}.`;
const who3 = l => ({ names: l.map(w => w.the) });
// שלושה מספרים שונים, בלי מספר שכולם מתחלקים בו
function triple(lo, hi, ok = () => true) { for (;;) { const l = [0, 0, 0].map(() => rnd(lo, hi)); if (new Set(l).size === 3 && l.reduce(gcd) === 1 && ok(l)) return l; } }
const list = l => l.map((v, i) => (i ? (i === l.length - 1 ? ' ו־' : ', ') : '') + `$${nu(v)}$`).join(''); // "$4$, $6$ ו־$8$"
function three(level, ctx = {}) {
  const t = kind(ctx, 'three', level === 1 ? ['pic', 'story', 'red'] : level === 2 ? ['turn', 'pair', 'red', 'story'] : ['know', 'red', 'pair', 'know']);
  if (t === 'pic') {
    const n = triple(1, 5, l => sum(l) > 5), o = shuffle([0, 1, 2]), ws = o.map(i => SHAPES[i]), a = o.map(i => n[i]);
    return ratioQ({
      visual: mixed(n), answer: a, boxes: who3(ws),
      prompt: `כתבו את ${btw3(ws)} שבציור.`,
      hints: ['סופרים כל צורה לחוד.', seq3(ws)],
      solution: [{ t: `בציור יש ${and(...a.map((v, i) => cnt(v, ws[i])))}. כותבים את המספרים לפי הסדר שבשאלה:` }, { m: rt(a) }],
    });
  }
  if (t === 'story' || t === 'red') {
    const n = triple(1, level === 1 ? 5 : 7), k = level === 1 ? pick([2, 3, 5, 10]) : level === 2 ? pick([4, 5, 6, 8, 10]) : pick([12, 15, 20, 25, 30]), a = n.map(v => v * k), P = trio(), story = t === 'story', plain = story && level === 1, d = div(a);
    return ratioQ({
      answer: plain ? a : n, boxes: { ...(story ? who3(P.l) : {}), lowest: !plain },
      prompt: story ? `${P.at} יש ${and(...a.map((v, i) => cnt(v, P.l[i])))}. כתבו את ${btw3(P.l)}${plain ? '' : ', וצמצמו אותו עד הסוף'}.` : `צמצמו עד הסוף את היחס $${rt(a)}$.`,
      hints: plain ? ['כותבים שלושה מספרים, ונקודתיים ביניהם.', seq3(P.l)] : [`${story ? `היחס הוא $${rt(a)}$. ` : ''}מחפשים מספר ששלושת המספרים מתחלקים בו.`, d === k ? `שלושת המספרים מתחלקים ב־$${k}$. מחלקים כל אחד מהם ב־$${k}$.` : `שלושת המספרים מתחלקים ב־$${d}$. אחרי שמחלקים, בודקים אם אפשר לצמצם עוד.`],
      solution: plain ? [{ t: 'כותבים את שלושת המספרים לפי הסדר שבשאלה:' }, { m: rt(a) }]
        : [{ t: `${list(a)} מתחלקים ב־$${k}$. מחלקים את שלושתם:` }, { svg: climb(story ? P.l.map(w => w.s) : [], a, n) }, { t: 'היחס המצומצם:' }, { m: rt(n) }],
    });
  }
  if (t === 'turn') {
    const n = triple(1, 9), P = trio(), o = pick([[2, 1, 0], [1, 2, 0], [2, 0, 1], [1, 0, 2], [0, 2, 1]]), ws = o.map(i => P.l[i]), a = o.map(i => n[i]);
    return ratioQ({
      answer: a, boxes: who3(ws),
      prompt: `${P.at}, ${btw3(P.l)} הוא $${rt(n)}$. כתבו את ${btw3(ws)}.`,
      hints: ['קודם מוצאים ביחס שבשאלה של מי כל מספר.', `המספר של ${ws[0].the} הוא $${a[0]}$. הוא צריך להיות ראשון.`],
      solution: [{ t: `המספר של ${P.l[0].the} הוא $${n[0]}$, של ${P.l[1].the} הוא $${n[1]}$, ושל ${P.l[2].the} הוא $${n[2]}$. עכשיו כותבים אותם לפי הסדר החדש:` }, { m: rt(a) }],
    });
  }
  if (t === 'pair') {
    const big = level === 3; let n, i, j; do { n = triple(1, 9); [i, j] = shuffle([0, 1, 2]); } while ((gcd(n[i], n[j]) > 1) !== big);
    const P = trio(), A = P.l[i], B = P.l[j], a = [n[i], n[j]], r = low(a);
    return ratioQ({
      answer: r, boxes: { ...who(A, B), lowest: big },
      prompt: `${P.at}, ${btw3(P.l)} הוא $${rt(n)}$. כתבו את ${btw(A, B)}${big ? ', וצמצמו אותו עד הסוף' : ''}.`,
      hints: [`עכשיו צריך רק שני מספרים: של ${A.the} ושל ${B.the}.`, big ? `לפני הצמצום היחס הוא $${rt(a)}$. באיזה מספר שניהם מתחלקים?` : `המספר הראשון הוא של ${A.the}, והשני של ${B.the}.`],
      solution: [{ t: `המספר של ${A.the} הוא $${a[0]}$, והמספר של ${B.the} הוא $${a[1]}$:` }, { m: rt(a) }, ...(big ? [{ t: `מצמצמים. ${DIVIDE(a, a[0] / r[0])}:` }, { m: `${rt(a)} = ${rt(r)}` }] : [])],
    });
  }
  // know: יודעים כמה יש מסוג אחד, ומוצאים סוג אחר
  const n = triple(2, 9), [i, j] = shuffle([0, 1, 2]), k = rnd(3, 9), P = trio(), A = P.l[i], B = P.l[j];
  return num({
    answer: n[j] * k,
    prompt: `${P.at}, ${btw3(P.l)} הוא $${rt(n)}$. יש שם ${cnt(n[i] * k, A)}. כמה ${B.many} יש שם?`,
    hints: [`מסתכלים רק על שני מספרים ביחס: $${n[i]}$ של ${A.the}, ו־$${n[j]}$ של ${B.the}.`, `במה כופלים את $${n[i]}$ כדי לקבל $${n[i] * k}$? באותו מספר כופלים גם את $${n[j]}$.`],
    solution: [{ t: `ביחס, המספר של ${A.the} הוא $${n[i]}$. כדי לקבל $${n[i] * k}$, כופלים ב־$${k}$ את שלושת המספרים:` }, { svg: ladder(P.l.map(w => w.s), [n, n.map((v, c) => (c === j ? '?' : v * k))], [times(k)]) }, { t: `המספר של ${B.the} ביחס הוא $${n[j]}$:` }, { m: `${n[j]} * ${k} = ${n[j] * k}` }],
    known: [{ v: n[3 - i - j] * k, msg: `זה מספר ${P.l[3 - i - j].the}. כאן שואלים על ${B.the}.` }, { v: n[j] + n[i] * k - n[i], msg: 'הוספתם אותו מספר לכל המספרים. ביחס כופלים את כולם באותו מספר.' }, { v: k, msg: `זה המספר שכופלים בו. עכשיו כפלו בו את ${n[j]}.` }],
  });
}

/* ======================================================================
   שלב 7 · מחלקים בין שלושה   (סרטון: 51 חיות, 2 : 5 : 10. כמה תרנגולות?)
   ====================================================================== */
const SIDES = ['הקצרה', 'האמצעית', 'הארוכה'];
const MIX3 = [
  { of: 'גרנולה', from: 'מכינים גרנולה משיבולת שועל, מאגוזים ומצימוקים', l: [one1(W('', 'שיבולת שועל', 'שיבולת השועל', 1)), W('', 'אגוזים', 'האגוזים'), W('', 'צימוקים', 'הצימוקים')], u: GRAM, r: [[5, 2, 1], [6, 3, 1], [4, 2, 1], [5, 3, 2]], k: [50, 100] },
  { of: 'סלט פירות', from: 'מכינים סלט פירות מתפוחים, מבננות ומענבים', l: [W('', 'תפוחים', 'התפוחים'), W('', 'בננות', 'הבננות', 1), W('', 'ענבים', 'הענבים')], u: GRAM, r: [[3, 2, 1], [2, 3, 1], [5, 3, 2], [4, 3, 1]], k: [50, 100, 150] },
  { of: 'צבע כתום בהיר', from: 'מערבבים צבע אדום, צבע צהוב וצבע לבן, ומקבלים צבע כתום בהיר', l: [one1(W('', 'צבע אדום', 'הצבע האדום', 0, 'אדום')), one1(W('', 'צבע צהוב', 'הצבע הצהוב', 0, 'צהוב')), one1(W('', 'צבע לבן', 'הצבע הלבן', 0, 'לבן'))], u: LITER, r: [[1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 5]], k: [2, 3, 4, 5] },
];
function share3(level, ctx = {}) {
  const t = kind(ctx, 'share3', level === 1 ? ['part', 'mix', 'one'] : level === 2 ? ['part', 'all', 'mix', 'sides'] : ['back', 'sides', 'diff', 'all']);
  if (t === 'part' || t === 'one') {
    const n = triple(1, level === 1 ? 5 : 8), S = sum(n), k = level === 1 ? rnd(2, 5) : rnd(3, 9), T = S * k, P = trio(), i = rnd(0, 2), A = P.l[i];
    if (t === 'one') {
      return num({
        answer: k, visual: bar(n, { names: P.l.map(w => w.s), all: say(T, P.all) }),
        prompt: `${P.at} יש ${cnt(T, P.all)}. ${btw3(P.l)} הוא $${rt(n)}$, ולפי היחס הזה חילקו את הפס שבציור לחלקים שווים. כמה ${P.all.many} יש בכל חלק?`,
        hints: ['כמה חלקים שווים יש בכל הפס?', `מחלקים את כל ה־$${T}$ במספר החלקים, $${S}$.`],
        solution: [{ t: 'מחברים את שלושת המספרים שביחס, כדי לדעת כמה חלקים יש:' }, { m: `${n.join(' + ')} = ${S}` }, { t: `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים:` }, { m: `${fr(T, S)} = ${k}` }],
        known: [{ v: S, msg: 'זה מספר החלקים. כאן שואלים כמה יש בכל חלק.' }, { v: n[i] * k, msg: `זה מספר כל ${A.the}. כאן שואלים רק על חלק אחד מהפס.` }],
      });
    }
    return num({
      answer: n[i] * k,
      prompt: `${P.at} יש ${cnt(T, P.all)}. ${btw3(P.l)} הוא $${rt(n)}$. כמה ${A.many} יש ${P.at}?`,
      hints: ['כמה חלקים יש ביחד? מחברים את שלושת המספרים שביחס.', `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים. ${A.the} ${they(A)} ${cnt(n[i], PART)}.`],
      solution: splitUp(n, P.l, T, say(T, P.all), i),
      known: [n[i] > 1 && { v: k, msg: `זה מה שיש בחלק אחד. ${A.the} ${they(A)} ${n[i]} חלקים.` }, ...[0, 1, 2].filter(j => j !== i).map(j => ({ v: n[j] * k, msg: `זה מספר ${P.l[j].the}. כאן שואלים על ${A.the}.` }))],
    });
  }
  if (t === 'mix') {
    const M = pick(MIX3), n = pick(M.r), S = sum(n), k = pick(M.k), T = S * k, i = rnd(0, 2), A = M.l[i];
    return num({
      answer: n[i] * k,
      prompt: `${M.from}. היחס בין כמות ${M.l[0].the}, כמות ${M.l[1].the} וכמות ${M.l[2].the} הוא $${rt(n)}$. כמה ${M.u.many} של ${A.many} צריך כדי להכין ${mixOf(T, M.u, M.of)}?`,
      hints: ['כמה חלקים יש ביחד? מחברים את שלושת המספרים שביחס.', `מחלקים את כל ה־$${nu(T)}$ ל־$${S}$ חלקים שווים. ${A.the} ${they(A)} ${cnt(n[i], PART)}.`],
      solution: splitUp(n, M.l, T, `${say(T, M.u)} של ${M.of}`, i),
      known: [n[i] > 1 && { v: k, msg: `זו הכמות בחלק אחד. ${A.the} ${they(A)} ${n[i]} חלקים.` }, ...[0, 1, 2].filter(j => j !== i).map(j => ({ v: n[j] * k, msg: `זו הכמות של ${M.l[j].the}. כאן שואלים על ${A.the}.` }))],
    });
  }
  if (t === 'sides') {
    const n = triple(2, 7, l => { const [a, b, c] = l.sort((x, y) => x - y); return a + b > c + 0.5; }), S = sum(n), k = level === 2 ? rnd(2, 5) : pick([3, 4, 6, 7, 8]), T = S * k, i = pick([0, 2]), ws = SIDES.map(x => ({ ...W('', `הצלע ${x}`, `הצלע ${x}`, 1, x.slice(1)), sg: 1 }));
    return num({
      answer: n[i] * k, suffix: 'ס״מ',
      prompt: `ההיקף של משולש, כלומר הסכום של שלוש הצלעות שלו, הוא $${T}$ ס״מ. היחס בין אורכי הצלעות הוא $${rt(n)}$. מה האורך של הצלע ${SIDES[i]}?`,
      hints: ['כמה חלקים יש ביחד? מחברים את שלושת המספרים שביחס.', `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים. הצלע ${SIDES[i]} היא $${n[i]}$ חלקים.`],
      solution: [{ t: 'מחברים את שלושת המספרים שביחס, כדי לדעת כמה חלקים יש:' }, { m: `${n.join(' + ')} = ${S}` }, { t: `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים. בכל חלק יש:` }, { m: `${fr(T, S)} = ${k}` }, { svg: bar(n, { names: ws.map(w => w.s), put: `${k}`, all: `${T} ס״מ` }) }, ...taken(`הצלע ${SIDES[i]} היא`, n[i], k)],
      known: [{ v: k, msg: `זה האורך של חלק אחד. הצלע ${SIDES[i]} היא ${n[i]} חלקים.` }, ...[0, 1, 2].filter(j => j !== i).map(j => ({ v: n[j] * k, msg: `זה האורך של הצלע ${SIDES[j]}. כאן שואלים על הצלע ${SIDES[i]}.` }))],
    });
  }
  // שלושה ילדים מחלקים ביניהם כסף
  const l = kids(3), n = triple(1, level === 2 ? 5 : 7), S = sum(n), k = pick(level === 2 ? [4, 5, 6, 10] : [6, 8, 10, 12, 15]), T = S * k, names = l.map(m => m.n), ws = l.map(m => W('', m.n, m.n, m.f)), got1 = m => `${m.n} ${g(m, 'קיבל', 'קיבלה')}`;
  const intro = `${names[0]}, ${names[1]} ו${names[2]} חילקו ${among(l)}`, rel = `היחס בין הסכום של ${names[0]}, הסכום של ${names[1]} והסכום של ${names[2]} הוא $${rt(n)}$.`;
  if (t === 'all') {
    return tableQ({
      answer: n.map(v => v * k), head: names, rows: [[null, null, null]], boxes: { noMinus: true },
      prompt: `${intro} $${T}$ ₪. ${rel} כמה שקלים ${g({ f: l.every(m => m.f) }, 'קיבל', 'קיבלה')} ${eachOf(l)}?`,
      hints: ['כמה חלקים יש ביחד? מחברים את שלושת המספרים שביחס.', `מחלקים את כל ה־$${T}$ ל־$${S}$ חלקים שווים. בכל חלק יש $${k}$ ₪.`],
      solution: [...splitUp(n, ws, T, `${T} ₪`), ...l.flatMap((m, i) => taken(got1(m), n[i], k))],
      explain: v => (sum(v) !== T ? `ביחד הסכומים צריכים להיות ${T} שקלים. אצלכם יצא ביחד ${nu(sum(v))}.` : null),
    });
  }
  if (t === 'back') {
    const i = rnd(0, 2), a = n[i] * k, first = n[i] === 1 ? [{ t: `${got1(l[i])} חלק אחד, ולכן בכל חלק יש $${k}$ ₪.` }] : [{ t: `${got1(l[i])} $${n[i]}$ חלקים, שהם $${a}$ ₪. בכל חלק יש:` }, { m: `${fr(a, n[i])} = ${k}` }];
    return num({
      answer: T, suffix: '₪',
      prompt: `${intro} סכום של כסף. ${rel} ${got1(l[i])} $${a}$ ₪. כמה כסף חילקו בסך הכול?`,
      hints: [`${got1(l[i])} ${cnt(n[i], PART)}. כמה שקלים יש בכל חלק?`, `כמה חלקים יש ביחד? מחברים:\n$${n.join(' + ')} = ${S}$`],
      solution: [...first, { t: 'כמה חלקים יש ביחד:' }, { m: `${n.join(' + ')} = ${S}` }, { svg: bar(n, { names, put: `${k}` }) }, { t: `$${S}$ חלקים, ובכל חלק יש $${k}$ ₪:` }, { m: `${S} * ${k} = ${T}` }],
      known: [{ v: a * S, msg: `הסכום ${a} הוא לא חלק אחד. קודם מצאו כמה יש בחלק אחד.` }, { v: k, msg: 'זה מה שיש בחלק אחד. שואלים כמה כסף היה בסך הכול.' }, { v: T - a, msg: `זה מה שקיבלו ${l.every((m, c) => c === i || m.f) ? 'שתי הילדות האחרות' : 'שני הילדים האחרים'}. הוסיפו גם את הסכום של ${names[i]}.` }],
    });
  }
  // diff
  const o = [0, 1, 2].sort((a, b) => n[a] - n[b]), [lo, , hi] = o, j = rnd(0, 2), d = n[hi] - n[lo];
  return num({
    answer: n[j] * k, suffix: '₪',
    prompt: `${intro} סכום של כסף. ${rel} ${got1(l[hi])} $${d * k}$ ₪ יותר מ${names[lo]}. כמה כסף ${got(l[j])}?`,
    hints: [`${got1(l[hi])} ${cnt(n[hi], PART)}, ו${got1(l[lo])} ${cnt(n[lo], PART)}. מה ההפרש בחלקים?`, `ההפרש הוא $${d}$ חלקים, והם שווים ביחד ל־$${d * k}$ ₪. כמה יש בכל חלק?`],
    solution: [{ t: `${got1(l[hi])} ${cnt(n[hi], PART)}, ו${got1(l[lo])} ${cnt(n[lo], PART)}. ההפרש, בחלקים:` }, { m: `${n[hi]} - ${n[lo]} = ${d}` }, { t: `$${d}$ חלקים הם $${d * k}$ ₪. לכן בכל חלק יש:` }, { m: `${fr(d * k, d)} = ${k}` }, { svg: bar(n, { names, put: `${k}` }) }, ...taken(got1(l[j]), n[j], k)],
    known: [n[j] > 1 && { v: k, msg: `זה מה שיש בחלק אחד. ${got1(l[j])} ${n[j]} חלקים.` }, ...[0, 1, 2].filter(c => c !== j).map(c => ({ v: n[c] * k, msg: `זה הסכום של ${names[c]}. כאן שואלים על ${names[j]}.` }))],
  });
}

/* ======================================================================
   שלב 8 · כמה זה ליחידה אחת: מחירים ומתכונים
   ====================================================================== */
const GOODS = [ // p: המחיר של אחד, בשקלים
  { w: W('מחברת אחת', 'מחברות', 'המחברות', 1), p: [4, 9] }, { w: W('עט אחד', 'עטים', 'העטים'), p: [3, 8] }, { w: W('לחמנייה אחת', 'לחמניות', 'הלחמניות', 1), p: [3, 6] }, { w: W('כרטיס אחד', 'כרטיסים', 'הכרטיסים'), p: [15, 40] },
  { w: W('בקבוק מים אחד', 'בקבוקי מים', 'בקבוקי המים'), p: [4, 9] }, { w: W('כדור אחד', 'כדורים', 'הכדורים'), p: [12, 30] }, { w: W('בלון אחד', 'בלונים', 'הבלונים'), p: [2, 5] }, { w: W('חולצה אחת', 'חולצות', 'החולצות', 1), p: [20, 50] },
];
const nis = v => nu(v).replace(/\.(\d)$/, '.$10'); // מחיר: 4.5 ← "4.50"
const cost = (n, w) => (n === 1 ? 'עולה' : w.f ? 'עולות' : 'עולים'), costs = (n, w) => `${cnt(n, w)} ${cost(n, w)}`; // "$4$ מחברות עולות"
const NIS = { suffix: '₪', dot: true };
const added = (a, b) => `${b > a ? 'הוספתם' : 'חיסרתם'} ${nis(Math.abs(b - a))}`; // מי שהוסיף את ההפרש במקום לכפול
const RECIPES = [ // w: ממה, per: כמה צריך לאדם אחד
  { of: 'פנקייקים', w: W('כוס קמח אחת', 'כוסות קמח', '', 1), per: [0.5] }, { of: 'שקשוקה', w: W('ביצה אחת', 'ביצים', '', 1), per: [1.5, 2] }, { of: 'סלט', w: W('עגבנייה אחת', 'עגבניות', '', 1), per: [0.5, 1.5] },
  { of: 'מרק', w: W('גזר אחד', 'גזרים', ''), per: [0.5, 1.5] }, { of: 'לימונדה', w: W('לימון אחד', 'לימונים', ''), per: [0.5, 1.5] }, { of: 'טוסטים', w: W('פרוסת גבינה אחת', 'פרוסות גבינה', '', 1), per: [1.5, 2] },
];
const DRIVES = [{ who: 'מכונית נוסעת', f: 1, v: [60, 70, 80, 90, 100] }, { who: 'רוכב אופניים נוסע', f: 0, v: [12, 14, 15, 16, 18, 20] }, { who: 'רכבת נוסעת', f: 1, v: [90, 110, 120, 150] }, { who: 'מטיילת הולכת', f: 1, v: [3, 4, 5] }];
function unitRate(level, ctx = {}) {
  const t = kind(ctx, 'unitRate', level === 1 ? ['one', 'many', 'speed'] : level === 2 ? ['many', 'recipe', 'deal', 'speed'] : ['juice', 'back', 'many', 'deal']);
  if (t === 'one' || t === 'many' || t === 'back') {
    const half = level === 3 || (level === 2 && Math.random() < 0.5), G = pick(half ? GOODS.filter(x => x.p[1] < 10) : GOODS), w = G.w, c0 = rnd(...G.p), c = c0 > 10 ? 5 * Math.round(c0 / 5) : c0 + (half ? 0.5 : 0), n = half ? pick([2, 4, 6, 8]) : rnd(3, level === 1 ? 6 : 9), T = n * c;
    const unit = [{ t: `קודם מוצאים כמה עולה ${w.one}. מחלקים את המחיר ב־$${n}$:` }, { m: `{${nis(T)}/${n}} = ${nis(c)}` }], first = `אבל ${w.one} עולה יותר משקל אחד. קודם מצאו כמה עולה ${w.one}.`;
    if (t === 'one') {
      return num({
        ...NIS, answer: c,
        prompt: `${costs(n, w)} $${nis(T)}$ ₪. כמה עולה ${w.one}?`,
        hints: [`כל ${w.the} ${cost(n, w)} אותו דבר, ולכן מחלקים את המחיר לחלקים שווים.`, `מספר החלקים הוא מספר ${w.the}, $${n}$.`],
        solution: [{ t: `מחלקים את המחיר של כל ${w.the} ב־$${n}$:` }, { m: `{${nis(T)}/${n}} = ${nis(c)}` }],
        known: [{ v: T - n, msg: `חיסרתם ${n}. כדי למצוא כמה עולה ${w.one}, צריך לחלק ב־${n}.` }, { v: T * n, msg: `כפלתם ב־${n}. ${w.one} עולה פחות מכל ${w.the} ביחד, ולכן צריך לחלק.` }],
      });
    }
    if (t === 'back') {
      let m; do m = rnd(3, 14); while (m === n || (c * m) % 1);
      const M = c * m;
      return num({
        answer: m,
        prompt: `${costs(n, w)} $${nis(T)}$ ₪. כמה ${w.many} אפשר לקנות ב־$${nis(M)}$ ₪?`,
        hints: [`קודם מוצאים כמה עולה ${w.one}.`, `${w.one} עולה $${nis(c)}$ ₪. כמה פעמים $${nis(c)}$ נכנס ב־$${nis(M)}$?`],
        solution: [...unit, { t: `עכשיו מחלקים את $${nis(M)}$ במחיר של ${w.one}:` }, { m: `{${nis(M)}/${nis(c)}} = ${m}` }],
        known: [n + M - T > 0 && { v: n + M - T, msg: `${added(T, M)}, כמו ההפרש בין המחירים. ${first}` }],
      });
    }
    let m; do m = rnd(2, level === 1 ? 10 : 12); while (m === n || m % n === 0 || (level > 1 && n % m === 0));
    return num({
      ...NIS, answer: c * m, answerText: nis(c * m),
      prompt: `${costs(n, w)} $${nis(T)}$ ₪. כמה ${cost(m, w)} ${cnt(m, w)}?`,
      hints: [`קודם מוצאים כמה עולה ${w.one}.`, `${w.one} עולה $${nis(c)}$ ₪. עכשיו כופלים ב־$${m}$.`],
      solution: [...unit, { t: `${costs(m, w)} פי $${m}$:` }, { m: `${m} * ${nis(c)} = ${nis(c * m)}` }],
      known: [{ v: T + m - n, msg: `${added(n, m)}, כמו ההפרש בין מספרי ${w.the}. ${first}` }, { v: c, msg: `זה המחיר של ${w.one}. שואלים על ${m} ${w.many}.` }],
    });
  }
  if (t === 'recipe') {
    const R = pick(RECIPES), w = R.w, c = pick(R.per), ns = shuffle(c % 1 ? [2, 4, 6, 8, 10, 12, 14] : [3, 4, 5, 6, 8, 9, 10]), n = ns[0], m = ns.find(v => v % n && n % v) || ns[1], a = n * c, b = m * c;
    return num({
      dot: true, answer: b,
      prompt: `כדי להכין ${R.of} ל־$${n}$ אנשים צריך ${cnt(a, w)}. כמה ${w.many} צריך כדי להכין ${R.of} ל־$${m}$ אנשים?`,
      hints: [`קודם מוצאים כמה ${w.many} צריך לאדם אחד.`, `מחלקים ב־$${n}$ כדי לדעת כמה צריך לאדם אחד, ואחר כך כופלים ב־$${m}$.`],
      solution: [{ t: `קודם מוצאים כמה ${w.many} צריך לאדם אחד. מחלקים ב־$${n}$:` }, { m: `${fr(a, n)} = ${nu(c)}` }, { t: `ל־$${m}$ אנשים צריך פי $${m}$:` }, { m: `${m} * ${nu(c)} = ${nu(b)}` }],
      known: [a + m - n > 0 && { v: a + m - n, msg: `${added(n, m)}, כמו ההפרש בין מספרי האנשים. אבל לאדם אחד לא צריך בדיוק ${w.one}. קודם מצאו כמה צריך לאדם אחד.` }, { v: c, msg: `זו הכמות לאדם אחד. שואלים על ${m} אנשים.` }],
    });
  }
  if (t === 'speed') {
    const R = pick(DRIVES), v = pick(R.v), n = rnd(2, 4), m = pick([2, 3, 5, 6].filter(x => x !== n && (x < 6 || (v > 5 && v < 30)) && (level === 1 || (x % n && n % x)))), it = R.f ? 'היא עוברת' : 'הוא עובר', hours = x => (x === 2 ? 'שעתיים' : `$${x}$ שעות`), inH = x => (x === 2 ? 'בשעתיים' : `ב־$${x}$ שעות`);
    return num({
      answer: v * m, suffix: 'ק״מ',
      prompt: `${R.who} במהירות קבועה. ${inH(n)} ${it} $${v * n}$ ק״מ. כמה ק״מ ${it} ${inH(m)}?`,
      hints: [`קודם מוצאים כמה ק״מ ${it} בשעה אחת.`, `בשעה אחת ${it} $${v}$ ק״מ. עכשיו כופלים ב־$${m}$.`],
      solution: [{ t: `קודם מוצאים כמה ק״מ ${it} בשעה אחת. מחלקים ב־$${n}$:` }, { m: `${fr(v * n, n)} = ${v}` }, { t: `${inH(m)} ${it} פי $${m}$:` }, { m: `${m} * ${v} = ${v * m}` }],
      known: [{ v, msg: `זה המרחק בשעה אחת. שואלים על ${hours(m).replace(/\$/g, '')}.` }],
    });
  }
  if (t === 'deal') {
    const { w, p } = pick(GOODS.filter(x => x.p[1] < 10)), k = pick([0, 1, 0, 1, 2]), c1 = rnd(p[0] + 1, p[1]) + (level === 3 ? pick([0, 0.5]) : 0), c2 = c1 + [1, -1, 0][k] * (level === 3 ? 0.5 : 1); let n, m; do { n = rnd(2, 8); m = rnd(2, 8); } while (n === m || (c1 * n) % 1 || (c2 * m) % 1);
    const SHOP = ['בחנות הראשונה', 'בחנות השנייה'], cheap = `${w.one} ${w.f ? 'זולה' : 'זול'} יותר`, C = [`${SHOP[0]}.`, `${SHOP[1]}.`, `המחיר של ${w.one} שווה בשתי החנויות.`];
    return choT({
      prompt: `${SHOP[0]} ${costs(n, w)} $${nis(c1 * n)}$ ₪. ${SHOP[1]} ${costs(m, w)} $${nis(c2 * m)}$ ₪. באיזו חנות ${cheap}?`,
      choices: C, correct: k,
      hints: [`אי אפשר להשוות מיד, כי מספר ${w.the} שונה. מוצאים בכל חנות כמה עולה ${w.one}.`, `${SHOP[0]}, ${w.one} עולה $${nis(c1)}$ ₪. מצאו כמה עולה ${w.one} גם ${SHOP[1]}.`],
      solution: [{ t: `${SHOP[0]}, ${w.one} עולה:` }, { m: `{${nis(c1 * n)}/${n}} = ${nis(c1)}` }, { t: `${SHOP[1]}, ${w.one} עולה:` }, { m: `{${nis(c2 * m)}/${m}} = ${nis(c2)}` }, { t: k === 2 ? C[2] : `$${nis(Math.min(c1, c2))}$ קטן מ־$${nis(Math.max(c1, c2))}$. לכן ${cheap} ${C[k]}` }],
    });
  }
  // juice: באיזה קנקן המיץ מתוק יותר
  const k = pick([0, 1, 0, 1, 2]); let a, b, x, y; do { a = rnd(2, 4); b = rnd(2, 5); x = pick([2.5, 3, 3.5, 4, 5, 6]); y = x + [1, -1, 0][k] * pick([0.5, 1]); } while (a === b || (a * x) % 1 || (b * y) % 1 || y < 2);
  const C = ['בקנקן הראשון.', 'בקנקן השני.', 'המיץ מתוק באותה מידה בשני הקנקנים.'];
  return choT({
    prompt: `מכינים מיץ מתרכיז וממים בשני קנקנים. בקנקן הראשון יש $${a}$ כוסות תרכיז ו־$${a * x}$ כוסות מים. בקנקן השני יש $${b}$ כוסות תרכיז ו־$${b * y}$ כוסות מים. באיזה קנקן המיץ מתוק יותר?`,
    choices: C, correct: k,
    hints: ['התרכיז הוא המתוק. מוצאים בכל קנקן כמה כוסות מים יש על כל כוס תרכיז.', `בקנקן הראשון יש $${nu(x)}$ כוסות מים על כל כוס תרכיז. מצאו כמה יש בקנקן השני.`],
    solution: [{ t: 'בקנקן הראשון, על כל כוס תרכיז יש:' }, { m: `${fr(a * x, a)} = ${nu(x)}` }, { t: 'בקנקן השני, על כל כוס תרכיז יש:' }, { m: `${fr(b * y, b)} = ${nu(y)}` }, { t: k === 2 ? 'על כל כוס תרכיז יש אותו מספר של כוסות מים. לכן המיץ מתוק באותה מידה בשני הקנקנים.' : `כשיש פחות מים על כל כוס תרכיז, המיץ מתוק יותר. לכן הוא מתוק יותר ${C[k]}` }],
  });
}

/* ======================================================================
   שלב 9 · יחידות אורך   (סרטון: 0.05 ק״מ הם 50 מטרים, ו־50 מטרים הם 5000 ס״מ)
   ====================================================================== */
const rd = v => Math.round(v * 1e6) / 1e6; // 2.3 * 100 הוא 230 בדיוק
// השם הקצר הוא היחידה עצמה: "בכל מטר"
const KM = W('ק״מ אחד', 'ק״מ', ''), METER = W('מטר אחד', 'מטרים', '', 0, 'מטר'), CM = W('ס״מ אחד', 'ס״מ', ''), MM = W('מ״מ אחד', 'מ״מ', '');
const len = (v, u) => (v === 1 ? u.one : `$${nu(v)}$ ${v % 1 ? u.s : u.many}`); // "מטר אחד", "$3$ מטרים", "$2.5$ מטר"
const inU = u => (u === METER ? 'במטרים' : `ב${u.many}`); // "כמה זה בס״מ?"
// שתי יחידות. k: כמה מהקטנה יש באחת מהגדולה
const KM_M = { big: KM, small: METER, k: 1000 }, M_CM = { big: METER, small: CM, k: 100 }, CM_MM = { big: CM, small: MM, k: 10 };
const toSmall = (v, { big, small, k }) => [{ t: `בכל ${big.s} יש $${k}$ ${small.many}, ולכן כופלים ב־$${k}$:` }, { m: `${nu(v)} * ${k} = ${nu(v * k)}` }];
const toBig = (v, { big, small, k }) => [{ t: `כל $${k}$ ${small.many} הם ${big.one}, ולכן מחלקים ב־$${k}$:` }, { m: `${fr(v, k)} = ${nu(v / k)}` }];
const SENSE = new Map([[MM, 'מ״מ הוא המרחק בין שני קווים קטנים בסרגל'], [CM, 'ס״מ הוא בערך הרוחב של אצבע'], [METER, 'מטר הוא בערך צעד גדול אחד'], [KM, 'ק״מ הוא בערך הליכה של רבע שעה']]);
const SIZES = [ // מה מודדים, וכמה זה בערך
  ['האורך של עיפרון', 17, CM], ['האורך של מזלג', 20, CM], ['הגובה של ספר', 24, CM], ['האורך של נעל', 25, CM],
  ['הגובה של דלת', 2, METER], ['האורך של כיתה', 8, METER], ['האורך של מכונית', 4, METER], ['האורך של בריכת שחייה', 25, METER], ['הגובה של בניין של $5$ קומות', 15, METER],
  ['האורך של נמלה', 5, MM], ['העובי של מטבע', 2, MM], ['האורך של גרגר אורז', 7, MM],
  ['המרחק בין ירושלים לתל אביב', 60, KM], ['האורך של הכינרת', 21, KM], ['האורך של מסלול לטיול באופניים', 12, KM],
];
const TALES = { // [יחידות, סיפור, אורך]. down: עוברים ליחידה קטנה יותר. up: לגדולה יותר
  down: [
    p => [M_CM, `${p.n} ${g(p, 'קפץ', 'קפצה')} למרחק של`, rnd(13, 29) / 10], p => [M_CM, `הגובה של ${p.n} הוא`, rnd(121, 168) / 100], () => [M_CM, 'האורך של שולחן הוא', rnd(11, 24) / 10],
    () => [KM_M, 'המרחק מהבית לבית הספר הוא', rnd(3, 28) / 10], p => [KM_M, `${p.n} ${g(p, 'רץ', 'רצה')}`, rnd(5, 17) / 4], () => [CM_MM, 'האורך של מסמר הוא', rnd(15, 75) / 10],
  ],
  up: [
    () => [M_CM, 'האורך של חבל הוא', rnd(12, 98) * 10], () => [M_CM, 'הרוחב של חלון הוא', rnd(8, 24) * 10], () => [KM_M, 'האורך של רחוב הוא', rnd(3, 19) * 100],
    p => [KM_M, `${p.n} ${g(p, 'הלך', 'הלכה')}`, rnd(5, 19) * 250], () => [CM_MM, 'האורך של חיפושית הוא', rnd(8, 27)],
  ],
};
const TWO_LONG = [[M_CM, 'הסרט האדום', 'הסרט הכחול'], [M_CM, 'החבל הלבן', 'החבל השחור'], [KM_M, 'מסלול ההליכה', 'מסלול הריצה'], [CM_MM, 'המסמר', 'הבורג']];
// שני אורכים: s ביחידה הקטנה ו־v בגדולה, כשהיחס ביניהם יוצא פשוט
function twoUnits({ k }) { for (;;) { const v = rnd(1, k === 10 ? 6 : 4), s = rnd(1, 40) * (k === 10 ? 1 : k / 20), n = low([s, v * k]); if (s % k && s < 1.5 * v * k && Math.max(...n) <= 10 && n[0] < s) return { v, s, n }; } }
const sameUnit = (v, U) => (v === 1 ? [{ t: `קודם עוברים לאותה יחידה. ${U.big.one} הוא $${U.k}$ ${U.small.many}.` }] : [{ t: `קודם עוברים לאותה יחידה. ${toSmall(v, U)[0].t}` }, toSmall(v, U)[1]]);
function lengths(level, ctx = {}) {
  const t = kind(ctx, 'lengths', level === 1 ? ['fit', 'down', 'up'] : level === 2 ? ['down', 'up', 'longer'] : ['far', 'near', 'ratio', 'slip']);
  if (t === 'fit') {
    const [what, v, u] = pick(SIZES), all = [MM, CM, METER, KM];
    return choT({
      prompt: `מה ${what}, בערך?`, choices: all.map(x => `$${v}$ ${x.many}.`), correct: all.indexOf(u),
      hints: [`${SENSE.get(CM)}, ו${SENSE.get(METER)}.`, `${SENSE.get(KM)}, ו${SENSE.get(MM)}.`],
      solution: [{ t: `${SENSE.get(u)}. לכן ${what} הוא בערך $${v}$ ${u.many}.` }],
    });
  }
  if (t === 'down' || t === 'up') {
    const dn = t === 'down'; let U, tale, v;
    if (level === 1) { U = pick([M_CM, M_CM, KM_M, CM_MM]); v = rnd(2, U === KM_M ? 9 : 12) * (dn ? 1 : U.k); } else do [U, tale, v] = pick(TALES[t])(kid()); while (v % (dn ? 1 : U.k) === 0);
    const { big, small, k } = U, [from, to] = dn ? [big, small] : [small, big], bad = [10, 100, 1000].filter(x => x !== k);
    return num({
      dot: true, answer: dn ? v * k : v / k, suffix: to.many,
      prompt: tale ? `${tale} ${len(v, from)}. כמה זה ${inU(to)}?` : dn ? `כמה ${to.many} יש ב־${len(v, from)}?` : `כמה ${to.many} הם ${len(v, from)}?`,
      hints: dn ? [`${small.s} קטן יותר מ${big.s}, ולכן צריך לקבל מספר גדול יותר. כופלים או מחלקים?`, `בכל ${big.s} יש $${k}$ ${small.many}.`] : [`${big.s} גדול יותר מ${small.s}, ולכן צריך לקבל מספר קטן יותר. כופלים או מחלקים?`, `כל $${k}$ ${small.many} הם ${big.one}.`],
      solution: dn ? toSmall(v, U) : toBig(v, U),
      known: dn ? [{ v: v / k, msg: `חילקתם. ${small.s} קטן יותר מ${big.s}, ולכן צריך לקבל מספר גדול יותר.` }, ...bad.map(x => ({ v: v * x, msg: `בכל ${big.s} יש ${k} ${small.many}, ולכן כופלים ב־${k}.` }))]
        : [{ v: v * k, msg: `כפלתם. ${big.s} גדול יותר מ${small.s}, ולכן צריך לקבל מספר קטן יותר.` }, ...bad.map(x => ({ v: v / x, msg: `כל ${k} ${small.many} הם ${big.one}, ולכן מחלקים ב־${k}.` }))],
    });
  }
  if (t === 'longer') {
    const U = pick([M_CM, M_CM, KM_M, CM_MM]), { big, small, k } = U, a = U === CM_MM ? rnd(15, 95) / 10 : rnd(3, 48) / 10, full = rd(a * k), how = pick([1, -1, 1, -1, 0]), d = (k / 10) * rnd(1, Math.min(3, full / (k / 10) - 1));
    const b = how === 0 ? full : how < 0 ? full + d : full % 10 === 0 && Math.random() < 0.4 ? full / 10 : full - d, A = len(a, big), B = len(b, small), l = shuffle([A, B]), C = [...l.map(s => `${s}.`), 'האורכים שווים.'], won = how > 0 ? A : B;
    return choT({
      prompt: `מה ארוך יותר: ${l[0]} או ${l[1]}?`, choices: C, correct: how ? l.indexOf(won) : 2,
      hints: ['היחידות שונות, ולכן אי אפשר להשוות מיד את המספרים. קודם עוברים לאותה יחידה.', `בכל ${big.s} יש $${k}$ ${small.many}. כמה ${small.many} הם ${A}?`],
      solution: [{ t: `עוברים לאותה יחידה. ${toSmall(a, U)[0].t}` }, toSmall(a, U)[1], { t: how ? `$${nu(full)}$ ${how > 0 ? 'גדול' : 'קטן'} מ־$${nu(b)}$. לכן האורך הגדול יותר הוא ${won}.` : 'זה בדיוק המספר השני. לכן האורכים שווים.' }],
    });
  }
  if (t === 'far' || t === 'near') {
    const v = pick([rnd(2, 9) / 100, rnd(1, 9) / 10, rnd(11, 49) / 10, rnd(2, 9)]), m = rd(v * 1000), c = rd(v * 100000), two = 'בכל ק״מ יש 1000 מטרים, ובכל מטר יש 100 ס״מ';
    return t === 'far' ? num({
      dot: true, answer: c, suffix: 'ס״מ',
      prompt: `כמה ס״מ יש ב־${len(v, KM)}?`,
      hints: ['עוברים בשני צעדים: קודם מק״מ למטרים, ואחר כך ממטרים לס״מ.', `${len(v, KM)} הם ${len(m, METER)}. עכשיו עוברים לס״מ.`],
      solution: [{ t: 'קודם עוברים למטרים. בכל ק״מ יש $1000$ מטרים:' }, { m: `${nu(v)} * 1000 = ${nu(m)}` }, { t: 'אחר כך עוברים לס״מ. בכל מטר יש $100$ ס״מ:' }, { m: `${nu(m)} * 100 = ${nu(c)}` }],
      known: [{ v: m, msg: 'זה המספר במטרים. עכשיו עוברים ממטרים לס״מ.' }, { v: v * 100, msg: `${two}. צריך לכפול בשניהם.` }, { v: v * 10000, msg: `${two}. צריך לכפול בשניהם.` }],
    }) : num({
      dot: true, answer: v, suffix: 'ק״מ',
      prompt: `כמה ק״מ הם ${len(c, CM)}?`,
      hints: ['עוברים בשני צעדים: קודם מס״מ למטרים, ואחר כך ממטרים לק״מ.', `${len(c, CM)} הם ${len(m, METER)}. עכשיו עוברים לק״מ.`],
      solution: [{ t: 'קודם עוברים למטרים. כל $100$ ס״מ הם מטר אחד:' }, { m: `${fr(c, 100)} = ${nu(m)}` }, { t: 'אחר כך עוברים לק״מ. כל $1000$ מטרים הם ק״מ אחד:' }, { m: `${fr(m, 1000)} = ${nu(v)}` }],
      known: [{ v: m, msg: 'זה המספר במטרים. עכשיו עוברים ממטרים לק״מ.' }, { v: c / 1000, msg: `${two}. צריך לחלק בשניהם.` }, { v: c / 10000, msg: `${two}. צריך לחלק בשניהם.` }],
    });
  }
  const [U, X, Y] = pick(TWO_LONG), { v, s, n } = twoUnits(U), { big, small, k } = U, turn = t === 'ratio' && Math.random() < 0.4, ord = l => (turn ? l.slice().reverse() : l), nums = ord([s, v * k]), r = ord(n);
  const end = [{ t: `עכשיו כותבים את היחס, ומצמצמים. ${DIVIDE(nums, nums[0] / r[0])}:` }, { m: `${rt(nums)} = ${rt(r)}` }];
  if (t === 'ratio') {
    const L = ord([len(s, small), len(v, big)]);
    return ratioQ({
      answer: r, boxes: { names: [X, Y], lowest: true },
      prompt: `האורך של ${X} הוא ${L[0]}, והאורך של ${Y} הוא ${L[1]}. כתבו את היחס בין האורך של ${X} לאורך של ${Y}, וצמצמו אותו עד הסוף.`,
      hints: [`שני האורכים צריכים להיות באותה יחידה. קודם כותבים את שניהם ${inU(small)}.`, `${inU(small)}, היחס הוא $${rt(nums)}$. באיזה מספר שניהם מתחלקים?`],
      solution: [...sameUnit(v, U), ...end],
      known: [{ v: ord([s, v]), msg: `האורכים לא באותה יחידה. קודם כתבו את שניהם ${inU(small)}.` }],
    });
  }
  // slip: יחס בין אורכים, בלי לעבור לאותה יחידה
  const z = kid(), ok = Math.random() < 0.4, raw = low([s, v]), shown = ok ? n : raw, wrote = `${z.n} ${g(z, 'כתב', 'כתבה')}`, OK = 'אין טעות. היחס נכון.', fix = (why, l) => `יש טעות. ${why}היחס הנכון הוא $${rt(l)}$.`;
  return choT({
    prompt: `${wrote} שהיחס בין ${len(s, small)} ל${v === 1 ? big.one : `־${len(v, big)}`} הוא $${rt(shown)}$. האם יש טעות ביחס הזה? אם כן, מה הטעות?`,
    ...choose(ok ? OK : fix('האורכים לא באותה יחידה. ', n), ok ? [fix('', raw), fix('הסדר התהפך. ', [n[1], n[0]])] : [OK, fix('הסדר התהפך. ', [raw[1], raw[0]])]),
    hints: ['בודקים קודם אם שני האורכים באותה יחידה.', `כתבו את שני האורכים ${inU(small)}, ואז כתבו את היחס בעצמכם.`],
    solution: [...sameUnit(v, U), ...end, { t: ok ? `זה בדיוק היחס ש${wrote}. אין טעות.` : `${wrote} את היחס בלי לעבור לאותה יחידה.` }],
  });
}

/* ======================================================================
   שלב 10 · מה זה קנה מידה
   ====================================================================== */
const planOf = s => ({ of: `תוכנית של ${s}`, the: 'התוכנית', at: 'בתוכנית' }), sketchOf = s => ({ of: `ציור של ${s}`, the: 'הציור', at: 'בציור' }), MAP = { of: 'מפה', the: 'המפה', at: 'במפה' };
const PLANS = [ // ks: בין אילו מספרים קנה מידה מתאים לגודל של הדבר הזה
  { ...sketchOf('ארון'), ks: [10, 40] }, { ...planOf('כיתה'), ks: [20, 100] }, { ...planOf('בית'), ks: [50, 200] }, { ...planOf('גינה'), ks: [50, 500] },
  { ...planOf('מגרש'), ks: [100, 1000] }, { ...sketchOf('בניין'), ks: [100, 500] }, { ...sketchOf('גשר'), ks: [100, 1000] }, { ...planOf('שכונה'), ks: [500, 2000] },
];
const fits = k => pick(PLANS.filter(P => k >= P.ks[0] && k <= P.ks[1]));
const scaleBoxes = (P, o) => ({ names: [P.the, 'המציאות'], label: 'קנה המידה:', lowest: true, ...o });
// כמה מהמציאות יש בס״מ אחד של הציור: במטרים, ובמפה בק״מ
const oneCm = (k, P) => [{ t: `לפי קנה המידה, ס״מ אחד ${P.at} הוא $${nu(k)}$ ס״מ במציאות. ${P === MAP ? 'קודם עוברים למטרים' : 'עוברים למטרים'}:` }, { m: `${fr(k, 100)} = ${nu(k / 100)}` }, ...(P === MAP ? [{ t: 'אחר כך עוברים לק״מ:' }, { m: `${fr(k / 100, 1000)} = ${nu(k / 1e5)}` }] : [])];
const BUGS = [ // mm: האורך האמיתי, במ״מ
  { n: 'נמלה', the: 'הנמלה', f: 1, mm: [3, 8] }, { n: 'חיפושית', the: 'החיפושית', f: 1, mm: [5, 12] }, { n: 'זבוב', the: 'הזבוב', f: 0, mm: [6, 10] }, { n: 'דבורה', the: 'הדבורה', f: 1, mm: [10, 14] }, { n: 'גרגר אורז', the: 'גרגר האורז', f: 0, mm: [6, 8] },
];
function scale(level, ctx = {}) {
  const t = kind(ctx, 'scale', level === 1 ? ['mean', 'one', 'times'] : level === 2 ? ['one', 'write', 'bigger', 'mean'] : ['write', 'one', 'grow', 'bigger']), far = level === 3, U = far ? KM : METER;
  if (t === 'mean') {
    const k = pick(level === 1 ? [10, 20, 50, 100, 200] : [25, 40, 150, 250, 300, 400, 500]), P = fits(k);
    return choT({
      prompt: `קנה המידה של ${P.of} הוא $${rt(1, k)}$. מה זה אומר?`,
      ...choose(`כל ס״מ ${P.at} הוא $${k}$ ס״מ במציאות.`, [`כל ס״מ במציאות הוא $${k}$ ס״מ ${P.at}.`, `כל ס״מ ${P.at} הוא $${k}$ מטרים במציאות.`, `האורך במציאות גדול ב־$${k}$ ס״מ מהאורך ${P.at}.`]),
      hints: [`המספר הראשון בקנה המידה הוא של ${P.the}, והשני של המציאות.`, 'שני המספרים בקנה המידה הם באותה יחידה.'],
      solution: [{ t: `המספר הראשון, $1$, הוא של ${P.the}. המספר השני, $${k}$, הוא של המציאות. שניהם באותה יחידה, ולכן:` }, { t: `כל ס״מ ${P.at} הוא $${k}$ ס״מ במציאות.` }],
    });
  }
  if (t === 'one') {
    const k = pick(far ? [10000, 20000, 25000, 50000, 100000, 200000, 250000, 300000, 500000, 1000000] : level === 1 ? [100, 200, 300, 400, 500, 1000] : [20, 40, 50, 150, 250, 350, 2000]), a = k / (far ? 1e5 : 100), P = far ? MAP : fits(k);
    return num({
      dot: true, answer: a, suffix: U.many,
      prompt: `קנה המידה של ${P.of} הוא $${rt(1, k)}$. כמה ${U.many} במציאות הם ס״מ אחד ${P.at}?`,
      hints: [`לפי קנה המידה, ס״מ אחד ${P.at} הוא $${nu(k)}$ ס״מ במציאות.`, far ? 'עוברים בשני צעדים: קודם מס״מ למטרים, ואחר כך ממטרים לק״מ.' : 'עכשיו עוברים מס״מ למטרים. כל $100$ ס״מ הם מטר אחד.'],
      solution: oneCm(k, P),
      known: [{ v: k, msg: `זה המספר בס״מ. עכשיו עוברים ל${U.many}.` }, far && { v: k / 100, msg: 'זה המספר במטרים. עכשיו עוברים לק״מ.' }, far && { v: k / 1000, msg: 'כל 100 ס״מ הם מטר אחד, וכל 1000 מטרים הם ק״מ אחד. צריך לחלק בשניהם.' }, { v: k / (far ? 1e4 : 10), msg: far ? 'כל 100 ס״מ הם מטר אחד, וכל 1000 מטרים הם ק״מ אחד. צריך לחלק בשניהם.' : 'כל 100 ס״מ הם מטר אחד, ולכן מחלקים ב־100.' }],
    });
  }
  if (t === 'times') {
    const k = pick([10, 20, 25, 30, 40, 50, 100, 200]), P = fits(k);
    return ratioQ({
      answer: [1, k], boxes: scaleBoxes(P),
      prompt: `ב${P.of}, כל האורכים קטנים פי $${k}$ מהאורכים במציאות. כתבו את קנה המידה.`,
      hints: [`אם האורך ${P.at} הוא ס״מ אחד, כמה ס״מ הוא במציאות?`, `קודם כותבים את האורך ${P.at}, ואחריו את האורך במציאות.`],
      solution: [{ t: `האורכים במציאות גדולים פי $${k}$. לכן ס״מ אחד ${P.at} הוא $${k}$ ס״מ במציאות, וקנה המידה הוא:` }, { m: rt(1, k) }],
    });
  }
  if (t === 'write') {
    const d = pick(far ? [0.1, 0.2, 0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10] : [0.5, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 20]), k = rd(d * (far ? 1e5 : 100)), P = far ? MAP : fits(k);
    return ratioQ({
      answer: [1, k], boxes: scaleBoxes(P, far ? { wide: true } : {}),
      prompt: `ב${P.of}, כל ס״מ הוא ${len(d, U)} במציאות. כתבו את קנה המידה.`,
      hints: [`שני המספרים בקנה המידה צריכים להיות באותה יחידה. כמה ס״מ הם ${len(d, U)}?`, `קודם כותבים את האורך ${P.at}, ס״מ אחד, ואחריו את האורך במציאות, בס״מ.`],
      solution: [...(far ? [{ t: 'קודם עוברים לאותה יחידה. מק״מ למטרים כופלים ב־$1000$:' }, { m: `${nu(d)} * 1000 = ${nu(d * 1000)}` }, { t: 'ממטרים לס״מ כופלים ב־$100$:' }, { m: `${nu(d * 1000)} * 100 = ${nu(k)}` }] : [{ t: `קודם עוברים לאותה יחידה. ${toSmall(d, M_CM)[0].t}` }, toSmall(d, M_CM)[1]]), { t: `ס״מ אחד ${P.at} הוא $${nu(k)}$ ס״מ במציאות. לכן קנה המידה הוא:` }, { m: rt(1, k) }],
      known: [d !== 1 && { v: [val(1), val(d)], msg: `האורכים לא באותה יחידה. קודם מצאו כמה ס״מ הם ${tx(nu(d))} ${d % 1 ? U.s : U.many}.` }, far && { v: [val(1), val(d * 1000)], msg: 'המספר השני שכתבתם הוא במטרים. צריך לכתוב אותו בס״מ.' }, ...(far ? [1e4, 1e6] : [10, 1000]).map(x => ({ v: [val(1), val(d * x)], msg: far ? 'בכל ק״מ יש 1000 מטרים, ובכל מטר יש 100 ס״מ. בדקו שוב כמה ס״מ יצאו.' : 'בכל מטר יש 100 ס״מ. בדקו שוב כמה ס״מ יצאו.' }))],
    });
  }
  if (t === 'bigger') {
    const [k1, k2] = shuffle(far ? [20000, 25000, 50000, 100000, 200000, 250000, 500000] : [20, 25, 50, 100, 200, 250, 500]), L = far ? 1000000 : 1000, i = k1 < k2 ? 0 : 1, N = ['הראשונה', 'השנייה'], C = [...N.map(s => `${far ? 'במפה' : 'בתוכנית'} ${s}.`), far ? 'האורך שלו שווה בשתי המפות.' : 'הבית באותו גודל בשתי התוכניות.'];
    return choT({
      prompt: far ? `יש שתי מפות של אותו אזור. קנה המידה של המפה הראשונה הוא $${rt(1, k1)}$, ושל המפה השנייה $${rt(1, k2)}$. באיזו מפה אותו כביש ארוך יותר?` : `מציירים שתי תוכניות של אותו בית. קנה המידה של התוכנית הראשונה הוא $${rt(1, k1)}$, ושל התוכנית השנייה $${rt(1, k2)}$. באיזו תוכנית הבית גדול יותר?`,
      choices: C, correct: i,
      hints: ['קנה המידה אומר פי כמה הקטינו את המציאות. איפה הקטינו יותר?', far ? 'בדקו כביש באורך $10$ ק״מ, כלומר $1,000,000$ ס״מ. כמה ס״מ הוא בכל מפה?' : 'בדקו קיר באורך $10$ מטרים, כלומר $1000$ ס״מ. כמה ס״מ הוא בכל תוכנית?'],
      solution: [
        { t: far ? 'בודקים למשל כביש באורך $10$ ק״מ, כלומר $1,000,000$ ס״מ. במפה הראשונה הוא קטן פי ' + `$${nu(k1)}$, והאורך שלו בס״מ:` : `בודקים למשל קיר באורך $10$ מטרים, כלומר $1000$ ס״מ. בתוכנית הראשונה הוא קטן פי $${k1}$, והאורך שלו בס״מ:` }, { m: `${fr(L, k1)} = ${nu(L / k1)}` },
        { t: `${far ? 'במפה' : 'בתוכנית'} השנייה הוא קטן פי $${nu(k2)}$:` }, { m: `${fr(L, k2)} = ${nu(L / k2)}` },
        { t: `ככל שמקטינים פחות, הציור יוצא גדול יותר. לכן ${far ? 'הכביש ארוך יותר' : 'הבית גדול יותר'} ${C[i]}` },
      ],
    });
  }
  // grow: ציור שגדול יותר מהמציאות
  const b = pick(BUGS), k = pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]), real = `מ${b.the} ${g(b, 'האמיתי', 'האמיתית')}`, right = `הציור גדול פי $${k}$ ${real}.`;
  return choT({
    prompt: `קנה המידה של ציור של ${b.n} הוא $${rt(k, 1)}$. מה זה אומר?`,
    ...choose(right, [`הציור קטן פי $${k}$ ${real}.`, `הציור ארוך ב־$${k}$ ס״מ ${real}.`, `כל ס״מ בציור הוא $${k}$ ס״מ במציאות.`]),
    hints: ['המספר הראשון בקנה המידה הוא של הציור, והשני של המציאות.', `$${k}$ ס״מ בציור הם ס״מ אחד במציאות. מה גדול יותר, הציור או המציאות?`],
    solution: [{ t: `המספר הראשון, $${k}$, הוא של הציור. לכן $${k}$ ס״מ בציור הם ס״מ אחד במציאות.` }, { t: right }],
  });
}

/* ======================================================================
   שלב 11 · מהמפה למציאות ובחזרה
   ====================================================================== */
const REAL = [ // מה מודדים, באיזה ציור, ובין כמה לכמה מטרים זה במציאות
  { P: planOf('בית'), what: 'אורך הסלון', m: [4, 9] }, { P: planOf('בית'), what: 'רוחב המטבח', m: [2, 4] }, { P: planOf('בית ספר'), what: 'אורך הכיתה', m: [6, 10] }, { P: planOf('בית ספר'), what: 'אורך המסדרון', m: [15, 60] }, { P: planOf('גינה'), what: 'אורך השביל', m: [10, 80] },
  { P: planOf('בריכה'), what: 'אורך הבריכה', m: [12, 50] }, { P: planOf('מגרש'), what: 'אורך המגרש', m: [20, 100] }, { P: sketchOf('בניין'), what: 'גובה הבניין', m: [9, 60] }, { P: sketchOf('מגדל'), what: 'גובה המגדל', m: [20, 100] },
];
const ROADS = [ // אותו דבר במפה, בק״מ
  { P: MAP, what: 'אורך השביל', m: [1, 8] }, { P: MAP, what: 'המרחק בין בית הספר לבריכה', m: [1, 5] }, { P: MAP, what: 'המרחק בין שני הכפרים', m: [2, 30] }, { P: MAP, what: 'המרחק בין שתי הערים', m: [10, 120] }, { P: MAP, what: 'אורך הכביש', m: [3, 60] },
];
// u: כמה מהמציאות יש בס״מ אחד, k: המספר שבקנה המידה, c: האורך בציור, r: האורך במציאות
function sized(list, us, cs) { for (;;) { const X = pick(list), u = pick(us), c = pick(cs), r = rd(u * c), far = X.P === MAP; if (r >= X.m[0] && r <= X.m[1]) return { ...X, U: far ? KM : METER, k: rd(u * (far ? 1e5 : 100)), u, c, r }; } }
const isReal = (u, U, P) => (u === 1 ? `כל ס״מ ${P.at} הוא ${U.one} במציאות` : `כל ס״מ ${P.at} הוא ${len(u, U)} במציאות`);
const toReal = ({ P, k, u, U, c, r }) => [...oneCm(k, P), { t: `${isReal(u, U, P)}. לכן ${len(c, CM)} ${P.at} הם:` }, { m: `${nu(c)} * ${nu(u)} = ${nu(r)}` }];
const FROM1 = [1, 2, 3, 4, 5, 10], WHOLE = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12];

/* ---------- ציורים של אורכים, תוכניות ומפות ---------- */
const he = s => String(s).replace(/\$/g, ''); // הטקסט בלי סימון, בשביל ציור
const flat = (x1, x2, y) => `<path class="ex-arr" d="M${r1(x1 + 7)},${r1(y)} H${r1(x2 - 7)}"/><path class="nl-arrh" d="M${r1(x1)},${r1(y)} l10,-5 v10 z M${r1(x2)},${r1(y)} l-10,-5 v10 z"/>`; // קו מידה, עם חץ בכל קצה
const upright = (y1, y2, x) => `<path class="ex-arr" d="M${r1(x)},${r1(y1 + 7)} V${r1(y2 - 7)}"/><path class="nl-arrh" d="M${r1(x)},${r1(y1)} l-5,10 h10 z M${r1(x)},${r1(y2)} l-5,-10 h10 z"/>`;
// סולם היחידות: כשיורדים ליחידה קטנה יותר כופלים, וכשעולים לגדולה יותר מחלקים
function unitSteps() {
  const L = [KM, METER, CM, MM], K = [1000, 100, 10], BW = 96, BH = 36, G = 52, c = 150, y = i => 4 + i * (BH + G), o = [];
  L.forEach((u, i) => {
    o.push(`<rect class="pv-col" x="${c - BW / 2}" y="${y(i)}" width="${BW}" height="${BH}" rx="9"/>`, txt(c, y(i) + 24, u.s, 'fn-n fp-rtl'));
    if (!i) return;
    const a = y(i) - G, b = y(i), m = (a + b) / 2 + 6;
    o.push(`<path class="ex-arr" d="M${c - 22},${a + 5} V${b - 14}"/><path class="nl-arrh" d="M${c - 22},${b - 4} l-6,-11 h12 z"/>`, txt(c - 78, m, times(K[i - 1]), 'nl-alab fp-rtl'));
    o.push(`<path class="ex-arr alt" d="M${c + 22},${b - 5} V${a + 14}"/><path class="nl-arrh alt" d="M${c + 22},${a + 4} l-6,11 h12 z"/>`, txt(c + 78, m, by(K[i - 1]), 'nl-alab alt fp-rtl'));
  });
  return svgw(2 * c, y(4) - G + 4, o.join(''), 'סולם של יחידות אורך. מק״מ למטר כופלים ב־1000, ממטר לס״מ כופלים ב־100, ומס״מ למ״מ כופלים ב־10. בכיוון ההפוך מחלקים', 1.1);
}
// תוכנית על משבצות של ס״מ: w על h משבצות. top ו־side: מה כתוב ליד האורך וליד הרוחב
function planPic(w, h, { top = '', side = '', what = 'חדר' } = {}) {
  const C = 28, M = 8, cols = w + (side ? 5 : 2), rows = h + 2.5, X = M + C, Y = M + 1.5 * C, xr = X + w * C, yb = Y + h * C, y1 = M + rows * C, o = [];
  for (let i = 0; i <= cols; i++) o.push(`<path class="pl-g" d="M${M + i * C},${M} V${y1}"/>`);
  for (let j = 0; j <= h + 2; j++) o.push(`<path class="pl-g" d="M${M},${M + (j + 0.5) * C} H${M + cols * C}"/>`);
  o.push(`<rect class="ex-a" x="${X}" y="${Y}" width="${w * C}" height="${h * C}"/><rect class="fp-edge" x="${X}" y="${Y}" width="${w * C}" height="${h * C}"/>`);
  if (top) o.push(flat(X, xr, Y - 9), txt((X + xr) / 2, Y - 18, top, 'pl-ltag he'));
  if (side) o.push(upright(Y, yb, xr + 12), txt(xr + 62, (Y + yb) / 2 + 6, side, 'pl-ltag he'));
  o.push(`<path class="fp-cut" d="M${M},${y1 + 5} v6 H${M + C} v-6"/>`, txt(M + C + 38, y1 + 17, 'ס״מ אחד', 'fp-lab fp-rtl'));
  return svgw(2 * M + cols * C, y1 + 26, o.join(''), `תוכנית של ${what} על משבצות. הצלע של כל משבצת היא ס״מ אחד. לאורך יש ${w} משבצות, ולרוחב ${h}`, 1.05);
}
// מפה עם שני כפרים, וסרגל שמתחיל בכפר א. d: המרחק במפה, בס״מ
function mapPic(d) {
  const C = 31, N = 10, M = 34, w = N * C + 2 * M + 16, x = v => r1(M + v * C), Y = 62, R = 96, o = [];
  o.push(`<rect class="ex-card" x="1" y="1" width="${w - 2}" height="${R - 14}" rx="12"/>`);
  o.push(`<path class="pl-line" d="M${x(0)},${Y} H${x(d)}"/><path class="pl-guide" d="M${x(0)},${Y} V${R} M${x(d)},${Y} V${R}"/>`);
  ['א', 'ב'].forEach((n, i) => o.push(`<circle class="pl-pt" cx="${x(i * d)}" cy="${Y}" r="8"/>`, txt(x(i * d), Y - 16, `כפר ${n}`, 'pl-tag fp-rtl')));
  o.push(`<rect class="pv-col hl" x="${M - 14}" y="${R}" width="${N * C + 58}" height="44" rx="5"/>`);
  for (let i = 0; i <= 2 * N; i++) o.push(`<path class="fp-cut" d="M${x(i / 2)},${R} v${i % 2 ? 8 : 14}"/>`, i % 2 ? '' : txt(x(i / 2), R + 32, i / 2, 'fp-lab'));
  o.push(txt(x(N) + 26, R + 32, 'ס״מ', 'fp-small fp-rtl'));
  return svgw(w, R + 48, o.join(''), `מפה עם שני כפרים, א ו־ב, וסרגל. כפר א ליד המספר 0 בסרגל, וכפר ב ליד המספר ${nu(d)}`, 1.05);
}
// אותו דבר פעמיים: משמאל בציור, ומימין במציאות. a ו־b: האורכים שכותבים. tall: מודדים גובה, grow: הציור גדול יותר מהמציאות (מספר: בדיוק לפי היחס הזה)
const ICONS = { // רוחב, גובה וצורה
  table: [100, 50, 'M0,0 H100 V9 H0 z M9,9 V50 H17 V9 M83,9 V50 H91 V9'], bed: [100, 44, 'M0,2 V44 H6 V35 H94 V44 H100 V16 H94 V22 H6 V2 z M10,22 V15 H32 V22'], bench: [100, 40, 'M0,10 H100 V18 H0 z M12,18 V40 H19 V18 M81,18 V40 H88 V18'],
  closet: [60, 100, 'M0,0 H60 V96 H0 z M30,0 V96 M25,44 V54 M35,44 V54 M5,96 V100 M55,96 V100'], door: [46, 100, 'M0,0 H46 V100 H0 z M35,52 H41'], chair: [46, 100, 'M0,0 H6 V52 H46 V60 H42 V100 H36 V60 H6 V100 H0 z'],
  house: [100, 86, 'M12,44 V86 H88 V44 M0,44 L50,2 L100,44 z M42,86 V60 H58 V86 M22,54 H34 V66 H22 z M66,54 H78 V66 H66 z'],
  bug: [100, 56, 'M20,28 C22,4 86,0 100,28 C86,56 22,52 20,28 z M20,28 H100 M21,20 C8,15 0,23 0,28 C0,33 8,41 21,36 M38,9 L32,0 M58,6 V-3 M78,9 L85,0 M38,47 L32,56 M58,50 V59 M78,47 L85,56 M6,19 L2,9 M6,37 L2,47'],
};
function pairPic(icon, a, b, { tall, grow } = {}) {
  const [iw, ih, d] = ICONS[icon], z = tall ? 1.5 : 1.9, S = grow ? [z, z * (grow < 1 ? grow : 0.28)] : [z * 0.32, z], P = tall ? 70 : 0, top = 30, H = ih * z, o = [], lab = [a, b]; let x = 8;
  S.forEach((s, i) => {
    const w = iw * s, h = ih * s, box = Math.max(w, 74), x0 = x + P + (box - w) / 2, y0 = top + H - h;
    o.push(txt(x0 + w / 2, y0 - 12, i ? 'במציאות' : 'בציור', 'fp-lab fp-rtl'), `<g transform="translate(${r1(x0)} ${r1(y0)}) scale(${r1(s * 100) / 100})"><path class="ex-fig" vector-effect="non-scaling-stroke" d="${d}"/></g>`);
    o.push(...(tall ? [upright(y0, y0 + h, x0 - 14), txt(x0 - 50, y0 + h / 2 + 6, lab[i], 'pl-ltag he')] : [flat(x0, x0 + w, top + H + 14), txt(x0 + w / 2, top + H + 38, lab[i], 'pl-ltag he')]));
    x += P + box + 34;
  });
  return svgw(x - 26, top + H + (tall ? 8 : 46), o.join(''), `אותו דבר פעמיים. בציור: ${a}, ובמציאות: ${b}`, 1);
}

// אותו בית בשתי תוכניות. ks: פי כמה הקטינו בכל אחת. הגדלים כאן הם באמת לפי היחס ביניהן
function twoPlans(ks) {
  const [iw, ih, d] = ICONS.house, Z = 1.7, H = ih * Z, o = []; let x = 10;
  ks.forEach(k => {
    const s = (Z * Math.min(...ks)) / k, w = iw * s, box = Math.max(w, 90);
    o.push(`<g transform="translate(${r1(x + (box - w) / 2)} ${r1(8 + H - ih * s)}) scale(${r1(s * 1000) / 1000})"><path class="ex-fig" vector-effect="non-scaling-stroke" d="${d}"/></g>`, txt(x + box / 2, H + 34, rt(1, k), 'fn-n'));
    x += box + 40;
  });
  return svgw(x - 30, H + 44, o.join(''), `אותו בית בשתי תוכניות: אחת בקנה מידה ${tx(rt(1, ks[0]))}, ואחת קטנה יותר בקנה מידה ${tx(rt(1, ks[1]))}`, 1);
}
// תוכנית של חדר, במבט מלמעלה: קירות, דלת פתוחה, מיטה, ארון ושולחן עם כיסא
function roomPlan() {
  const box = (x, y, w, h, s) => `<rect class="ex-fig" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>${s ? txt(x + w / 2, y + h / 2 + 5, s, 'fp-small fp-rtl') : ''}`;
  return svgw(276, 186, `<path class="fp-off" d="M8,8 H268 V178 H8 z"/><path class="fp-cut" style="stroke-width:6" d="M64,178 H8 V8 H268 V178 H112"/><path class="fp-cut" d="M64,178 V130"/><path class="pl-guide" d="M64,130 A48,48 0 0 1 112,178"/>`
    + box(170, 16, 90, 52, 'מיטה') + box(238, 22, 16, 40) + box(16, 16, 74, 34, 'שולחן') + box(42, 54, 22, 20) + box(214, 104, 46, 66, 'ארון') + txt(104, 122, 'דלת', 'fp-small fp-rtl'),
  'תוכנית של חדר, כמו שרואים אותו מלמעלה: הקירות, הדלת, מיטה, ארון, ושולחן עם כיסא', 1);
}
// n מחברות בשורה: המחיר של כולן למעלה, והמחיר של כל אחת למטה
function priceRow(n, one, all) {
  const C = 64, M = 10, w = n * C + 2 * M, o = [`<path class="fp-cut" d="M${M + 6},30 v-6 H${w - M - 6} v6"/>`, txt(w / 2, 16, shek(`${all} ₪`), 'fp-lab fp-rtl')];
  for (let i = 0; i < n; i++) {
    const x = M + C * i + 13;
    o.push(`<path class="ex-fig" d="M${x},38 h38 v50 h-38 z M${x + 8},38 v50 M${x + 16},53 h14 M${x + 16},62 h14"/>`, txt(x + 19, 110, shek(`${one} ₪`), 'pl-ltag he'));
  }
  return svgw(w, 118, o.join(''), `${n} מחברות בשורה. כולן ביחד עולות ${all} ₪, וכל אחת עולה ${one} ₪`, 1);
}

const PLOTS = { 0.5: ['חדר רחצה', 'חדר הרחצה'], 1: ['חדר', 'החדר'], 2: ['גינה', 'הגינה'], 3: ['אולם', 'האולם'], 5: ['מגרש', 'המגרש'] }; // כמה מטרים כל ס״מ, ומה מתאים לגודל הזה
const plot = us => { const u = pick(us), w = rnd(4, 8), [of, the] = PLOTS[u]; return { u, k: u * 100, w, h: rnd(2, Math.min(5, w - 1)), of, the, P: planOf(of), U: METER }; };
const CELL = 'הצלע של כל משבצת היא ס״מ אחד';
function mapReal(level, ctx = {}) {
  const t = kind(ctx, 'mapReal', level === 1 ? ['real', 'grid', 'draw'] : level === 2 ? ['real', 'draw', 'both', 'map'] : ['ruler', 'map', 'back', 'grow']), HALF = [...WHOLE, 2.5, 3.5, 4.5];
  if (t === 'grid') {
    const R = plot([1, 2]), i = rnd(0, 1), c = [R.w, R.h][i], dim = ['אורך', 'רוחב'][i], { u, k, the, of, P } = R, note = [{ t: `סופרים משבצות: ${dim} ${the} בתוכנית הוא $${c}$ ס״מ.` }];
    return num({
      dot: true, answer: c * u, suffix: 'מטרים', visual: planPic(R.w, R.h, { top: 'אורך', side: 'רוחב', what: of }),
      prompt: `בתוכנית של ${of}, ${CELL}. קנה המידה הוא $${rt(1, k)}$. מה ${dim} ${the} במציאות, במטרים?`,
      hints: [`ספרו את המשבצות ליד המילה "${dim}". כמה ס״מ זה בתוכנית?`, `לפי קנה המידה, כל ס״מ בתוכנית הוא $${k}$ ס״מ במציאות. כמה מטרים זה?`],
      solution: [...note, ...toReal({ ...R, c, r: c * u })],
      known: [{ v: [R.h, R.w][i] * u, msg: `זה ה${['רוחב', 'אורך'][i]}. שואלים על ה${dim}.` }, { v: c, msg: 'זה המספר בתוכנית, בס״מ. עכשיו מצאו כמה זה במציאות.' }, { v: c * k, msg: 'זה המספר בס״מ. עכשיו עוברים למטרים.' }],
    });
  }
  if (t === 'both') {
    const R = plot([0.5, 2, 3, 5]), { u, k, w, h, the, of, P } = R, v2 = (a, b) => [val(a), val(b)];
    return tableQ({
      visual: planPic(w, h, { top: 'אורך', side: 'רוחב', what: of }), answer: v2(w * u, h * u), head: ['אורך', 'רוחב'], rows: [[null, null]], boxes: { noMinus: true, dot: true },
      prompt: `בתוכנית של ${of}, ${CELL}. קנה המידה הוא $${rt(1, k)}$. מה האורך ומה הרוחב של ${the} במציאות, במטרים?`,
      hints: ['ספרו משבצות: כמה ס״מ האורך בתוכנית, וכמה ס״מ הרוחב?', `${isReal(u, METER, P)}.`],
      solution: [...oneCm(k, P), { t: `${isReal(u, METER, P)}. האורך בתוכנית הוא $${w}$ ס״מ, ולכן האורך במציאות:` }, { m: `${w} * ${nu(u)} = ${nu(w * u)}` }, { t: `הרוחב בתוכנית הוא $${h}$ ס״מ, ולכן הרוחב במציאות:` }, { m: `${h} * ${nu(u)} = ${nu(h * u)}` }],
      known: [{ v: v2(h * u, w * u), msg: 'המספרים נכונים, אבל החלפתם בין האורך לרוחב.' }, { v: v2(w, h), msg: 'אלה המספרים בתוכנית, בס״מ. עכשיו מצאו כמה זה במציאות.' }, { v: v2(w * k, h * k), msg: 'אלה המספרים בס״מ. עכשיו עוברים למטרים.' }],
    });
  }
  if (t === 'grow') {
    let b, s, k; do { b = pick(BUGS); s = rnd(...b.mm); k = pick([4, 5, 6, 8, 10, 15, 20]); } while ((s * k) % 5 || s * k > 150);
    return num({
      dot: true, answer: (s * k) / 10, suffix: 'ס״מ',
      prompt: `קנה המידה של ציור של ${b.n} הוא $${rt(k, 1)}$. האורך האמיתי של ${b.the} הוא $${s}$ מ״מ. מה האורך ${g(b, 'שלו', 'שלה')} בציור, בס״מ?`,
      hints: [`לפי קנה המידה, הציור גדול פי $${k}$ מהמציאות.`, `קודם מוצאים כמה מ״מ האורך בציור. אחר כך עוברים לס״מ: כל $10$ מ״מ הם ס״מ אחד.`],
      solution: [{ t: `הציור גדול פי $${k}$ מהמציאות, ולכן כופלים ב־$${k}$:` }, { m: `${s} * ${k} = ${s * k}` }, { t: `האורך בציור הוא $${s * k}$ מ״מ. כל $10$ מ״מ הם ס״מ אחד, ולכן מחלקים ב־$10$:` }, { m: `${fr(s * k, 10)} = ${nu((s * k) / 10)}` }],
      known: [{ v: s * k, msg: 'זה המספר במ״מ. עכשיו עוברים לס״מ.' }, { v: s / 10, msg: 'זה האורך האמיתי, בס״מ. הציור גדול יותר מהמציאות.' }],
    });
  }
  if (t === 'ruler') {
    const R = sized([{ P: MAP, m: [2, 50] }], [0.5, 2, 3, 4, 5], [3, 4, 5, 6, 7, 8, 9, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5]);
    return num({
      dot: true, answer: R.r, suffix: 'ק״מ', visual: mapPic(R.c),
      prompt: `קנה המידה של המפה הוא $${rt(1, R.k)}$. מה המרחק בין שני הכפרים במציאות, בק״מ?`,
      hints: ['קודם קוראים בסרגל שבציור: כמה ס״מ יש במפה בין כפר א לכפר ב?', `לפי הסרגל, המרחק במפה הוא ${len(R.c, CM)}. עכשיו מוצאים כמה ק״מ במציאות הם ס״מ אחד במפה.`],
      solution: [{ t: `לפי הסרגל, המרחק במפה הוא ${len(R.c, CM)}.` }, ...toReal(R)],
      known: [{ v: R.c, msg: 'זה המרחק במפה, בס״מ. עכשיו מצאו כמה זה במציאות.' }, { v: R.u, msg: `זה רק ס״מ אחד של המפה. המרחק במפה הוא ${he(len(R.c, CM))}.` }],
    });
  }
  const R = t === 'real' ? (level === 1 ? sized(REAL, FROM1, WHOLE) : sized(REAL, [0.2, 0.5, 1.5, 2.5, 4, 6, 8], HALF)) : t === 'draw' ? sized(REAL, level === 1 ? FROM1.slice(1) : [0.5, 1.5, 2.5, 4], WHOLE) : t === 'map' ? sized(ROADS, level === 2 ? [0.5, 1, 2, 5] : [0.2, 0.5, 1.5, 2.5, 3, 4, 10], level === 2 ? WHOLE : HALF) : sized(ROADS, [0.5, 2, 2.5, 3, 4, 5, 10], WHOLE);
  const { P, what, U, u, k, c, r } = R, one = `קודם מוצאים כמה ${U.many} במציאות הם ס״מ אחד ${P.at}.`;
  if (t === 'real' || t === 'map') {
    return num({
      dot: true, answer: r, suffix: U.many,
      prompt: `קנה המידה של ${P.of} הוא $${rt(1, k)}$. ${what} ${P.at} הוא ${len(c, CM)}. מה ${what} במציאות, ${inU(U)}?`,
      hints: [one, `${isReal(u, U, P)}. ${what} ${P.at} הוא ${len(c, CM)}.`],
      solution: toReal(R),
      known: [{ v: c * k, msg: `זה המספר בס״מ. עכשיו עוברים ל${U.many}.` }, U === KM && { v: (c * k) / 100, msg: 'זה המספר במטרים. עכשיו עוברים לק״מ.' }, { v: u, msg: `זה רק ס״מ אחד של ${P.the}. ${what} ${P.at} הוא ${he(len(c, CM))}.` }],
    });
  }
  return num({ // draw, back: מהמציאות לציור
    dot: true, answer: c, suffix: 'ס״מ',
    prompt: `במציאות, ${what} הוא ${len(r, U)}. קנה המידה של ${P.the} הוא $${rt(1, k)}$. כמה ס״מ הוא ${what} ${P.at}?`,
    hints: [one, `${isReal(u, U, P)}. כמה ס״מ צריך בשביל ${len(r, U)}?`],
    solution: [...oneCm(k, P), { t: `${isReal(u, U, P)}. לכן מחלקים ב־$${nu(u)}$:` }, { m: `${fr(r, u)} = ${c}` }],
    known: [{ v: r * u, msg: `כפלתם. צריך לבדוק כמה פעמים יש ${he(len(u, U))} ב־${he(len(r, U))}, ולכן מחלקים.` }, { v: r, msg: `זה המספר במציאות. ${P.at}, ${he(isReal(u, U, P).replace(` ${P.at}`, ''))}.` }],
  });
}

/* ======================================================================
   שלב 12 · מוצאים את קנה המידה
   ====================================================================== */
const OBJ = [ // cm: הגודל האמיתי, בס״מ. tall: מודדים גובה
  { the: 'השולחן', f: 0, pic: 'table', cm: [90, 200] }, { the: 'המיטה', f: 1, pic: 'bed', cm: [160, 210] }, { the: 'הספסל', f: 0, pic: 'bench', cm: [100, 200] }, { the: 'הארון', f: 0, pic: 'closet', tall: 1, cm: [160, 240] }, { the: 'הדלת', f: 1, pic: 'door', tall: 1, cm: [200, 220] }, { the: 'הכיסא', f: 0, pic: 'chair', tall: 1, cm: [80, 110] },
];
const PAIRS = [ // שני דברים באותו ציור, והגובה שלהם במציאות, במטרים
  { of: 'רחוב', a: 'הבית', b: 'העץ', A: [4, 12], B: [3, 18] }, { of: 'רחוב', a: 'הבניין', b: 'הבית', A: [12, 40], B: [4, 12] }, { of: 'פארק', a: 'העץ', b: 'המגלשה', A: [5, 20], B: [2, 6] }, { of: 'נמל', a: 'המגדלור', b: 'הספינה', A: [15, 50], B: [8, 40] },
];
const RAW = 'האורכים לא באותה יחידה. קודם כתבו את שניהם בס״מ.';
// הסוף של הפתרון: היחס בין הציור למציאות, מצומצם. a: האורך בציור, b: האורך במציאות, באותה יחידה
const toScale = (a, b, at, dim = 'אורך') => [{ t: `כותבים קודם את ה${dim} ${at}, ואחריו את ה${dim} במציאות, ומצמצמים. ${DIVIDE([a, b], Math.min(a, b))}:` }, { m: `${rt(a, b)} = ${rt(low([a, b]))}` }];
function findScale(level, ctx = {}) {
  const t = kind(ctx, 'findScale', level === 1 ? ['same', 'times', 'same'] : level === 2 ? ['m', 'grid', 'slip', 'm'] : ['km', 'grow', 'other', 'slip']);
  if (t === 'same' || t === 'times') {
    let O, k, c; do { O = pick(OBJ); k = pick([10, 20, 25, 30, 40, 50]); c = rnd(2, 12); } while (c * k < O.cm[0] || c * k > O.cm[1]);
    const s = c * k, dim = O.tall ? 'גובה' : 'אורך', head = `במציאות, ${dim} ${O.the} הוא $${s}$ ס״מ. בציור הוא $${c}$ ס״מ.`, visual = pairPic(O.pic, `${c} ס״מ`, `${s} ס״מ`, { tall: O.tall });
    if (t === 'times') {
      return num({
        visual, answer: k,
        prompt: `${head} פי כמה ${O.the} ${g(O, 'האמיתי', 'האמיתית')} ${O.tall ? g(O, 'גבוה', 'גבוהה') : g(O, 'ארוך', 'ארוכה')} יותר מ${O.the} שבציור?`,
        hints: [`במה כופלים את $${c}$ כדי לקבל $${s}$?`, `מחלקים את ה${dim} במציאות ב${dim} שבציור.`],
        solution: [{ t: `מחלקים את ה${dim} במציאות ב${dim} שבציור:` }, { m: `${fr(s, c)} = ${k}` }],
        known: [{ v: s - c, msg: 'חיסרתם. "פי כמה" שואל במה כופלים, ולכן מחלקים.' }],
      });
    }
    return ratioQ({
      visual, answer: [1, k], boxes: scaleBoxes(sketchOf('')),
      prompt: `${head} כתבו את קנה המידה של הציור.`,
      hints: [`קנה המידה הוא יחס. קודם כותבים את ה${dim} בציור, ואחריו את ה${dim} במציאות.`, `לפני הצמצום, היחס הוא $${rt(c, s)}$. באיזה מספר שניהם מתחלקים?`],
      solution: toScale(c, s, 'בציור', dim),
    });
  }
  if (t === 'm' || t === 'slip') {
    const slip = t === 'slip', R = sized(REAL, slip ? [2, 3, 4, 5, 10] : level === 2 ? [0.5, 1, 2, 2.5, 3, 4, 5, 10] : [2], WHOLE), { P, what, k, u, c, r } = R, work = [...sameUnit(r, M_CM), ...toScale(c, rd(r * 100), P.at, what.split(' ')[0])];
    if (slip) {
      const z = kid(), ok = Math.random() < 0.4, wrote = `${z.n} ${g(z, 'כתב', 'כתבה')}`, OK = 'אין טעות. קנה המידה נכון.', fix = (why, l) => `יש טעות. ${why}קנה המידה הנכון הוא $${rt(l)}$.`;
      return choT({
        prompt: `במציאות, ${what} הוא ${len(r, METER)}. ${P.at} הוא $${c}$ ס״מ. ${wrote} שקנה המידה הוא $${rt(1, ok ? k : u)}$. האם יש טעות בקנה המידה הזה? אם כן, מה הטעות?`,
        ...choose(ok ? OK : fix('האורכים לא באותה יחידה. ', [1, k]), ok ? [fix('', [1, u]), fix('הסדר התהפך. ', [k, 1])] : [OK, fix('הסדר התהפך. ', [u, 1])]),
        hints: ['בודקים קודם אם שני האורכים באותה יחידה.', `כמה ס״מ הם ${len(r, METER)}? כתבו את היחס בעצמכם, וצמצמו.`],
        solution: [...work, { t: ok ? `זה בדיוק קנה המידה ש${wrote}. אין טעות.` : `${wrote} את היחס בלי לעבור לאותה יחידה.` }],
      });
    }
    return ratioQ({
      answer: [1, k], boxes: scaleBoxes(P),
      prompt: `במציאות, ${what} הוא ${len(r, METER)}. ${P.at} הוא $${c}$ ס״מ. כתבו את קנה המידה של ${P.the}.`,
      hints: [`שני האורכים צריכים להיות באותה יחידה. כמה ס״מ הם ${len(r, METER)}?`, `לפני הצמצום, היחס הוא $${rt(c, r * 100)}$. באיזה מספר שניהם מתחלקים?`],
      solution: work,
      known: [{ v: [val(c), val(r)], msg: RAW }, ...[10, 1000].map(x => ({ v: [val(c), val(r * x)], msg: 'בכל מטר יש 100 ס״מ. בדקו שוב כמה ס״מ יצאו.' }))],
    });
  }
  if (t === 'grid') {
    const { u, k, w, h, of, the, P } = plot([0.5, 1, 2, 3, 5]), r = w * u;
    return ratioQ({
      visual: planPic(w, h, { top: he(len(r, METER)), what: of }), answer: [1, k], boxes: scaleBoxes(P),
      prompt: `בתוכנית של ${of}, ${CELL}. במציאות, אורך ${the} הוא ${len(r, METER)}. כתבו את קנה המידה של התוכנית.`,
      hints: ['ספרו משבצות לאורך החץ. כמה ס״מ זה בתוכנית?', `בתוכנית האורך הוא $${w}$ ס״מ. עכשיו כתבו גם את האורך במציאות בס״מ.`],
      solution: [{ t: `סופרים משבצות: אורך ${the} בתוכנית הוא $${w}$ ס״מ.` }, ...sameUnit(r, M_CM), ...toScale(w, rd(r * 100), 'בתוכנית')],
      known: [{ v: [val(w), val(r)], msg: RAW }],
    });
  }
  if (t === 'km') {
    const { what, k, u, c, r } = sized(ROADS, [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10], WHOLE);
    return ratioQ({
      answer: [1, k], boxes: scaleBoxes(MAP, { wide: true }),
      prompt: `במציאות, ${what} הוא ${len(r, KM)}. במפה הוא $${c}$ ס״מ. כתבו את קנה המידה של המפה.`,
      hints: ['קודם מוצאים כמה ק״מ במציאות הם ס״מ אחד במפה.', `${isReal(u, KM, MAP)}. כמה ס״מ הם ${len(u, KM)}?`],
      solution: [{ t: `קודם מוצאים כמה ק״מ במציאות הם ס״מ אחד במפה. מחלקים ב־$${c}$:` }, { m: `${fr(r, c)} = ${nu(u)}` }, { t: 'עכשיו עוברים לס״מ. מק״מ למטרים כופלים ב־$1000$:' }, { m: `${nu(u)} * 1000 = ${nu(u * 1000)}` }, { t: 'ממטרים לס״מ כופלים ב־$100$:' }, { m: `${nu(u * 1000)} * 100 = ${nu(k)}` }, { t: `ס״מ אחד במפה הוא $${nu(k)}$ ס״מ במציאות. לכן קנה המידה הוא:` }, { m: rt(1, k) }],
      known: [{ v: [val(c), val(r)], msg: RAW }, { v: [val(c), val(r * 1000)], msg: 'המספר השני שכתבתם הוא במטרים. צריך לכתוב אותו בס״מ.' }, ...[1e4, 1e6].map(x => ({ v: [val(c), val(r * x)], msg: 'בכל ק״מ יש 1000 מטרים, ובכל מטר יש 100 ס״מ. בדקו שוב כמה ס״מ יצאו.' }))],
    });
  }
  if (t === 'grow') {
    let b, s, k; do { b = pick(BUGS); s = rnd(...b.mm); k = pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]); } while ((s * k) % 10 || s * k > 160 || s * k < 20);
    const c = (s * k) / 10;
    return ratioQ({
      visual: b.n === 'חיפושית' ? pairPic('bug', `${c} ס״מ`, `${s} מ״מ`, { grow: true }) : undefined, answer: [k, 1], boxes: scaleBoxes(sketchOf('')),
      prompt: `האורך של ${b.the} הוא $${s}$ מ״מ במציאות, ו־$${c}$ ס״מ בציור. כתבו את קנה המידה של הציור.`,
      hints: [`שני האורכים צריכים להיות באותה יחידה. כמה מ״מ הם $${c}$ ס״מ?`, `לפני הצמצום, היחס הוא $${rt(s * k, s)}$. קודם האורך בציור, ואחריו האורך במציאות.`],
      solution: [...sameUnit(c, CM_MM), ...toScale(s * k, s, 'בציור')],
      known: [{ v: [c, s], msg: 'האורכים לא באותה יחידה. קודם כתבו את שניהם במ״מ.' }],
    });
  }
  // other: מוצאים לפי דבר אחד כמה מטרים הוא ס״מ אחד, ואז מוצאים את הגובה של דבר אחר
  let O, u, c1, c2; do { O = pick(PAIRS); u = pick([0.5, 1.5, 2, 2.5, 3, 4, 5]); c1 = rnd(2, 10); c2 = rnd(2, 12); } while (c1 === c2 || c1 * u < O.A[0] || c1 * u > O.A[1] || c2 * u < O.B[0] || c2 * u > O.B[1]);
  const r = rd(c1 * u), a = rd(c2 * u), P = sketchOf(O.of);
  return num({
    dot: true, answer: a, suffix: 'מטרים',
    prompt: `ב${P.of} הכול מצויר באותו קנה מידה. הגובה של ${O.a} הוא ${len(r, METER)} במציאות, ו־$${c1}$ ס״מ בציור. הגובה של ${O.b} בציור הוא $${c2}$ ס״מ. מה הגובה של ${O.b} במציאות, במטרים?`,
    hints: [`לפי ${O.a}, מוצאים כמה מטרים במציאות הם ס״מ אחד בציור.`, `${isReal(u, METER, P)}. הגובה של ${O.b} בציור הוא $${c2}$ ס״מ.`],
    solution: [{ t: `לפי ${O.a}, מוצאים כמה מטרים במציאות הם ס״מ אחד בציור. מחלקים ב־$${c1}$:` }, { m: `${fr(r, c1)} = ${nu(u)}` }, { t: `${isReal(u, METER, P)}. לכן הגובה של ${O.b} במציאות, במטרים:` }, { m: `${c2} * ${nu(u)} = ${nu(a)}` }],
    known: [r + c2 - c1 > 0 && { v: r + c2 - c1, msg: `${added(c1, c2)}, כמו ההפרש בין הגבהים בציור. אבל ס״מ אחד בציור הוא לא מטר אחד במציאות. קודם מצאו כמה מטרים הוא.` }, { v: u, msg: `זה רק ס״מ אחד של הציור. הגובה של ${O.b} בציור הוא ${c2} ס״מ.` }],
  });
}

/* ======================================================================
   ההסברים
   ====================================================================== */
const RATIO_LESSON = [
  { t: 'יחס משווה בין שתי כמויות. למשל, רוצים לכתוב את היחס בין מספר העיגולים למספר הריבועים שבציור:' },
  { svg: inRows([3, 2]) },
  { t: 'סופרים: יש $3$ עיגולים ו־$2$ ריבועים. העיגולים כתובים ראשונים, ולכן קודם כותבים את המספר שלהם. אחריו כותבים נקודתיים, ואז את מספר הריבועים:' },
  { m: '3 : 2' },
  { t: 'יחס כותבים וקוראים משמאל לימין, כמו תרגיל. קוראים אותו "שלוש לשתיים".' },
  { h: 'מה היחס אומר' },
  { t: 'היחס $3 : 2$ אומר שעל כל $3$ עיגולים יש $2$ ריבועים.' },
  { t: 'שימו לב: המספר השני הוא של הריבועים, ולא של כל הצורות ביחד.' },
];
const REDUCE_LESSON = [
  { t: 'בחווה יש $10$ סוסים (עיגולים) ו־$5$ כלבים (ריבועים). מחלקים אותם ל־$5$ קבוצות שוות:' },
  { svg: groups(5, [2, 1]) },
  { t: 'בכל קבוצה יש $2$ סוסים וכלב אחד. לכן אפשר לכתוב את אותו יחס במספרים קטנים יותר:' },
  { m: '10 : 5 = 2 : 1' },
  { h: 'איך מצמצמים יחס' },
  { t: 'מחפשים מספר ששני המספרים מתחלקים בו, ומחלקים בו את שניהם. למשל, ביחס $12 : 8$ שני המספרים מתחלקים ב־$4$:' },
  { svg: climb([], [12, 8], [3, 2]) },
  { m: '12 : 8 = 3 : 2' },
  { t: 'ל־$3$ ול־$2$ אין מספר משותף שאפשר לחלק בו (חוץ מ־$1$), ולכן היחס מצומצם עד הסוף.' },
  { t: 'אפשר גם לכפול את שני המספרים באותו מספר, והיחס לא משתנה. אבל אם מחברים או מחסרים אותו מספר, היחס כן משתנה.' },
];
const ORDER_LESSON = [
  { t: 'בסרטון כתבו את היחס בין מספר הכלבים למספר הסוסים. הכלבים כתובים ראשונים, ולכן המספר שלהם ראשון. אפשר גם לצמצם:' },
  { m: '5 : 10 = 1 : 2' },
  { t: 'על כל כלב אחד יש $2$ סוסים. זה אותו מצב כמו $2 : 1$, אבל בסדר הפוך.' },
  { h: 'יחס בין חלק לבין הכול' },
  { t: 'אפשר להשוות גם בין סוג אחד לבין כל הדברים ביחד. בציור יש $3$ עיגולים ו־$5$ ריבועים, וביחד $8$ צורות:' },
  { svg: inRows([3, 5]) },
  { table: { head: ['היחס בין…', 'היחס'], rows: [['עיגולים לריבועים', '$3 : 5$'], ['ריבועים לעיגולים', '$5 : 3$'], ['עיגולים לכל הצורות', '$3 : 8$'], ['ריבועים לכל הצורות', '$5 : 8$']] } },
  { t: 'כדי לומר איזה חלק מכל הצורות הם העיגולים, כותבים שבר. $3$ מתוך $8$ צורות הם עיגולים, ולכן החלק שלהם הוא:' },
  { m: '{3/8}' },
  { t: 'שימו לב: היחס בין העיגולים לריבועים הוא $3 : 5$, אבל העיגולים הם לא ${3/5}$ מכל הצורות. במכנה צריך להיות המספר של כולן ביחד.' },
];
const MISSING_LESSON = [
  { t: 'יודעים את היחס בין שתי כמויות, ויודעים אחת מהן. רוצים למצוא את השנייה.' },
  { t: 'למשל: היחס בין מספר הבנים למספר הבנות בחוג הוא $3 : 4$, ויש בחוג $12$ בנים. כמה בנות יש?' },
  { t: 'קודם בודקים במה כופלים את $3$ כדי לקבל $12$. כופלים ב־$4$. כדי שהיחס לא ישתנה, כופלים ב־$4$ גם את המספר של הבנות:' },
  { svg: climb(['בנים', 'בנות'], [3, 4], [12, 16]) },
  { m: '4 * 4 = 16' },
  { t: 'יש בחוג $16$ בנות.' },
  { h: 'ואם היחס לא מצומצם?' },
  { t: 'לפעמים כדאי לצמצם קודם. למשל, היחס הוא $6 : 4$, ויש $9$ בנים. קשה לראות במה כופלים את $6$ כדי לקבל $9$, ולכן קודם מצמצמים:' },
  { m: '6 : 4 = 3 : 2' },
  { t: 'עכשיו קל: $3$ כפול $3$ זה $9$, ולכן מספר הבנות הוא:' },
  { m: '2 * 3 = 6' },
];
const SHARE_LESSON = [
  { t: 'יודעים כמה יש ביחד, ויודעים את היחס. רוצים לדעת כמה יש מכל סוג. בסרטון יש $40$ תלמידים, והיחס בין מספר הבנים למספר הבנות הוא $2 : 3$.' },
  { t: 'אפשר לחשוב על זה כך: מחלקים את כל התלמידים לחלקים שווים. $2$ חלקים הם של הבנים, ו־$3$ חלקים הם של הבנות. ביחד יש $5$ חלקים, ובכל חלק יש:' },
  { m: '{40/5} = 8' },
  { svg: bar([2, 3], { names: ['בנים', 'בנות'], put: '8', all: '40 תלמידים' }) },
  { t: 'הבנים הם $2$ חלקים, ובכל חלק יש $8$ תלמידים:' },
  { m: '2 * 8 = 16' },
  { t: 'הבנות הן $3$ חלקים:' },
  { m: '3 * 8 = 24' },
  { ok: 'בדיקה: $16 + 24 = 40$ ✓' },
  { t: 'בסרטון חילקו את התלמידים ל־$8$ קבוצות, ובכל קבוצה $5$ תלמידים. כאן חילקנו אותם ל־$5$ חלקים, ובכל חלק $8$ תלמידים. החישוב הוא אותו חישוב.' },
  { h: 'איפה קל לטעות' },
  { t: 'הבנים הם $2$ חלקים מתוך $5$, ולא $2$ מתוך $3$. לכן קודם מחברים את שני המספרים שביחס, ורק אחר כך מחלקים.' },
];
const THREE_LESSON = [
  { t: 'כשמשווים בין שלוש כמויות, כותבים שלושה מספרים, לפי הסדר של המילים. היחס בין מספר התפוחים, מספר התפוזים ומספר התותים שבסרטון הוא:' },
  { m: '20 : 40 : 60' },
  { t: 'גם יחס כזה אפשר לצמצם. מחפשים מספר ששלושת המספרים מתחלקים בו, ומחלקים בו את שלושתם. כאן מחלקים ב־$20$:' },
  { svg: climb(['תפוחים', 'תפוזים', 'תותים'], [20, 40, 60], [1, 2, 3]) },
  { t: 'היחס המצומצם אומר שעל כל תפוח אחד יש $2$ תפוזים ו־$3$ תותים.' },
  { h: 'כשצריך רק שניים מהם' },
  { t: 'מתוך יחס של שלושה מספרים אפשר לקחת רק את שני המספרים שצריך. למשל, ביחס $1 : 2 : 3$ המספר של התפוזים הוא $2$ והמספר של התותים הוא $3$. לכן היחס בין מספר התפוזים למספר התותים הוא:' },
  { m: '2 : 3' },
];
const SHARE3_LESSON = [
  { t: 'כשמחלקים בין שלושה, עושים אותו דבר כמו בחלוקה בין שניים. למשל: תמר, עומר ונועה חילקו ביניהם $60$ ₪. היחס בין הסכום של תמר, הסכום של עומר והסכום של נועה הוא $1 : 2 : 3$. כמה כסף קיבל כל אחד מהם?' },
  { t: 'קודם מחברים את שלושת המספרים שביחס, כדי לדעת כמה חלקים יש:' },
  { m: '1 + 2 + 3 = 6' },
  { t: 'מחלקים את כל הכסף ל־$6$ חלקים שווים. בכל חלק יש:' },
  { m: '{60/6} = 10' },
  { svg: bar([1, 2, 3], { names: ['תמר', 'עומר', 'נועה'], put: '10', sums: ['10 ₪', '20 ₪', '30 ₪'], all: '60 ₪' }) },
  { t: 'תמר קיבלה חלק אחד, שהוא $10$ ₪. עומר קיבל $2$ חלקים, שהם $20$ ₪. נועה קיבלה $3$ חלקים, שהם $30$ ₪.' },
  { ok: 'בדיקה: $10 + 20 + 30 = 60$ ✓' },
];
const UNIT_LESSON = [
  { t: '$4$ מחברות עולות ביחד $24$ ₪, וכל המחברות עולות אותו דבר. רוצים לדעת כמה עולות $7$ מחברות.' },
  { t: 'קודם מוצאים כמה עולה מחברת אחת. מחלקים את המחיר של כולן ב־$4$:' },
  { m: '{24/4} = 6' },
  { svg: priceRow(4, 6, 24) },
  { t: 'מחברת אחת עולה $6$ ₪. עכשיו קל למצוא כמה עולה כל מספר של מחברות. $7$ מחברות עולות פי $7$:' },
  { m: '7 * 6 = 42' },
  { t: '$7$ מחברות עולות $42$ ₪.' },
  { h: 'גם במתכון' },
  { t: 'כדי להכין שקשוקה ל־$4$ אנשים צריך $6$ ביצים. כמה ביצים צריך ל־$10$ אנשים? קודם מוצאים כמה צריך לאדם אחד, ואחר כך כופלים ב־$10$. בציור רואים שהיחס לא משתנה:' },
  { svg: ladder(['אנשים', 'ביצים'], [[4, 6], [1, 1.5], [10, 15]], [by(4), times(10)]) },
  { t: 'לאדם אחד צריך $1.5$ ביצים, ול־$10$ אנשים צריך $15$ ביצים.' },
  { h: 'איפה זה זול יותר?' },
  { t: 'בחנות אחת $3$ לחמניות עולות $12$ ₪, ובחנות אחרת $5$ לחמניות עולות $15$ ₪. אי אפשר להשוות מיד, כי מספר הלחמניות שונה. לכן מוצאים כמה עולה לחמנייה אחת בכל חנות.' },
  { t: 'בחנות הראשונה:' },
  { m: '{12/3} = 4' },
  { t: 'בחנות השנייה:' },
  { m: '{15/5} = 3' },
  { t: 'לחמנייה אחת זולה יותר בחנות השנייה.' },
  { t: 'כך עושים גם עם מרחקים: אם יודעים כמה ק״מ עברו בכמה שעות, מוצאים קודם כמה ק״מ עברו בשעה אחת.' },
];
const LENGTH_LESSON = [
  { t: 'יש ארבע יחידות אורך שכדאי להכיר. כך אפשר לזכור בערך כמה גדולה כל אחת:' },
  { table: { head: ['היחידה', 'כמה זה בערך'], rows: [['מ״מ (מילימטר)', 'המרחק בין שני קווים קטנים בסרגל'], ['ס״מ (סנטימטר)', 'הרוחב של אצבע'], ['מטר', 'צעד גדול אחד'], ['ק״מ (קילומטר)', 'הליכה של רבע שעה']] } },
  { t: 'הציור מראה איך עוברים מיחידה ליחידה:' },
  { svg: unitSteps() },
  { h: 'ליחידה קטנה יותר: כופלים' },
  { t: 'כמה ס״מ הם $2.5$ מטר? בכל מטר יש $100$ ס״מ, ולכן כופלים ב־$100$:' },
  { m: '2.5 * 100 = 250' },
  { t: '$2.5$ מטר הם $250$ ס״מ. זה הגיוני: ס״מ קטן ממטר, ולכן צריך הרבה ס״מ בשביל אותו אורך.' },
  { h: 'ליחידה גדולה יותר: מחלקים' },
  { t: 'כמה ק״מ הם $3500$ מטרים? כל $1000$ מטרים הם ק״מ אחד, ולכן מחלקים ב־$1000$:' },
  { m: '{3500/1000} = 3.5' },
  { t: '$3500$ מטרים הם $3.5$ ק״מ. ק״מ גדול ממטר, ולכן צריך פחות ק״מ בשביל אותו אורך.' },
  { h: 'כשיש יחידה באמצע: שני צעדים' },
  { t: 'כמה ס״מ הם $0.3$ ק״מ? כמו בסרטון, קודם עוברים למטרים:' },
  { m: '0.3 * 1000 = 300' },
  { t: 'ואחר כך עוברים לס״מ:' },
  { m: '300 * 100 = 30,000' },
  { t: '$0.3$ ק״מ הם $30,000$ ס״מ.' },
  { h: 'יחס בין שני אורכים' },
  { t: 'כדי לכתוב יחס בין שני אורכים, שניהם צריכים להיות באותה יחידה. למשל, האורך של סרט אדום הוא $20$ ס״מ, והאורך של סרט כחול הוא מטר אחד. מטר אחד הוא $100$ ס״מ, ולכן היחס בין האורך של הסרט האדום לאורך של הסרט הכחול הוא:' },
  { m: '20 : 100 = 1 : 5' },
  { t: 'הסרט הכחול ארוך פי $5$ מהסרט האדום.' },
];
const SCALE_LESSON = [
  { t: 'רוצים לצייר בית שהאורך שלו הוא $8$ מטרים. בגודל אמיתי הוא לא ייכנס בדף, ולכן מציירים אותו קטן יותר. כדי שהציור יהיה דומה לבית, מקטינים את כל האורכים פי אותו מספר. כאן מקטינים פי $100$, ו־$8$ מטרים נהיים $8$ ס״מ:' },
  { svg: pairPic('house', '8 ס״מ', '8 מטרים') },
  { t: '(במסך אין מקום לבית בגודל אמיתי. לכן ההבדל בין שני הבתים נראה כאן קטן יותר ממה שהוא באמת.)' },
  { t: 'כל ס״מ בציור הוא $100$ ס״מ במציאות. כותבים את זה בתור יחס. קודם המספר של הציור, ואחריו המספר של המציאות:' },
  { m: '1 : 100' },
  { t: 'ליחס הזה קוראים **קנה מידה**. הוא אומר לנו פי כמה האורכים במציאות גדולים מהאורכים בציור.' },
  { t: 'שני המספרים הם באותה יחידה. לכן $1 : 100$ אומר שס״מ אחד בציור הוא $100$ ס״מ במציאות, ולא $100$ מטרים.' },
  { h: 'תוכנית ומפה' },
  { t: 'תוכנית היא ציור של בית, של חדר או של מגרש, כמו שרואים אותם מלמעלה. זו תוכנית של חדר:' },
  { svg: roomPlan() },
  { t: 'גם לתוכנית ולמפה יש קנה מידה. במפה מקטינים הרבה יותר, למשל $1 : 50,000$.' },
  { h: 'איזה ציור גדול יותר?' },
  { t: 'את אותו בית אפשר לצייר בגדלים שונים. כאן ציירו אותו פעם אחת בקנה מידה $1 : 50$, ופעם אחת בקנה מידה $1 : 200$:' },
  { svg: twoPlans([50, 200]) },
  { t: 'בציור הראשון הקטינו פי $50$, ובציור השני הקטינו פי $200$. ככל שמקטינים פחות, הציור יוצא גדול יותר.' },
  { h: 'לפעמים דווקא מגדילים' },
  { t: 'חיפושית היא קטנה, ולכן נוח לצייר אותה גדולה יותר. למשל, האורך של חיפושית הוא $2$ ס״מ, ומציירים אותה באורך $10$ ס״מ:' },
  { svg: pairPic('bug', '10 ס״מ', '2 ס״מ', { grow: 0.2 }) },
  { t: 'גם כאן כותבים קודם את הציור, ואחריו את המציאות, ומצמצמים:' },
  { m: '10 : 2 = 5 : 1' },
  { t: 'המספר הראשון גדול יותר, ולכן הציור גדול מהמציאות. הוא גדול פי $5$.' },
];
const REAL_LESSON = [
  { h: 'מהתוכנית למציאות' },
  { t: 'זו תוכנית של חדר, בקנה מידה $1 : 200$. מה האורך של החדר במציאות?' },
  { svg: planPic(3, 2, { top: '3 ס״מ', side: '2 ס״מ' }) },
  { t: 'קודם מוצאים כמה זה ס״מ אחד. לפי קנה המידה, ס״מ אחד בתוכנית הוא $200$ ס״מ במציאות. עוברים למטרים:' },
  { m: '{200/100} = 2' },
  { t: 'כל ס״מ בתוכנית הוא $2$ מטרים במציאות. האורך של החדר בתוכנית הוא $3$ ס״מ, ולכן במציאות, במטרים, הוא:' },
  { m: '3 * 2 = 6' },
  { h: 'מהמציאות לתוכנית' },
  { t: 'עכשיו רוצים לצייר באותה תוכנית גם מסדרון. האורך שלו במציאות הוא $10$ מטרים. כמה ס״מ מציירים? כל $2$ מטרים הם ס״מ אחד, ולכן מחלקים ב־$2$:' },
  { m: '{10/2} = 5' },
  { t: 'מציירים מסדרון באורך $5$ ס״מ.' },
  { h: 'במפה' },
  { t: 'במפה עושים אותו דבר, אבל המרחקים גדולים, ולכן עוברים לק״מ. למשל, במפה הזו קנה המידה הוא $1 : 50,000$, והמרחק בין שני הכפרים הוא $7$ ס״מ:' },
  { svg: mapPic(7) },
  { t: 'ס״מ אחד במפה הוא $50,000$ ס״מ במציאות. קודם עוברים למטרים:' },
  { m: '{50,000/100} = 500' },
  { t: 'אחר כך עוברים לק״מ:' },
  { m: '{500/1000} = 0.5' },
  { t: 'כל ס״מ במפה הוא $0.5$ ק״מ במציאות. לכן המרחק בין הכפרים, בק״מ, הוא:' },
  { m: '7 * 0.5 = 3.5' },
  { t: 'שימו לב: ס״מ שמצויר במסך הוא לא ס״מ אמיתי. לכן לא מודדים את המסך בסרגל. את האורכים קוראים מהמספרים או סופרים במשבצות.' },
];
const FIND_LESSON = [
  { t: 'האורך של שולחן במציאות הוא $2$ מטרים. בציור האורך שלו הוא $4$ ס״מ. מה קנה המידה של הציור?' },
  { svg: pairPic('table', '4 ס״מ', '2 מטרים') },
  { t: 'קנה המידה הוא היחס בין האורך בציור לאורך במציאות. שני האורכים צריכים להיות באותה יחידה, ולכן קודם מוצאים כמה ס״מ הם $2$ מטרים:' },
  { m: '2 * 100 = 200' },
  { t: 'עכשיו כותבים את היחס. קודם האורך בציור, ואחריו האורך במציאות. $4$ ו־$200$ מתחלקים שניהם ב־$4$, ולכן מצמצמים:' },
  { m: '4 : 200 = 1 : 50' },
  { t: 'קנה המידה הוא $1 : 50$. כל ס״מ בציור הוא $50$ ס״מ במציאות.' },
  { h: 'במפה' },
  { t: 'המרחק בין שתי ערים הוא $8$ ק״מ, ובמפה הוא $4$ ס״מ. במפה המספרים גדולים, ולכן נוח קודם למצוא כמה ק״מ במציאות הם ס״מ אחד במפה:' },
  { m: '{8/4} = 2' },
  { t: 'ס״מ אחד במפה הוא $2$ ק״מ במציאות. עכשיו מוצאים כמה ס״מ הם $2$ ק״מ. קודם עוברים למטרים:' },
  { m: '2 * 1000 = 2000' },
  { t: 'ואחר כך עוברים לס״מ:' },
  { m: '2000 * 100 = 200,000' },
  { t: 'ס״מ אחד במפה הוא $200,000$ ס״מ במציאות. לכן קנה המידה של המפה הוא:' },
  { m: '1 : 200,000' },
];

/* ---------- ייצוא ---------- */
export const GEN = { ratio, reduce, order, missing, share, three, share3, unitRate, lengths, scale, mapReal, findScale };
export const TEST_PLAN = Object.keys(GEN).map(name => [name, 2]); // שאלה אחת מכל שלב
export const artR = () => groups(2, [2, 3], 'שתי קבוצות. בכל קבוצה 2 עיגולים ו־3 ריבועים');

export const UNIT = {
  id: 'ratio-1',
  title: 'יחס וקנה מידה',
  grade: 'כיתה ז׳',
  blurb: 'להשוות בין כמויות, לחלק לפי יחס, לחשב מחירים ומתכונים, ולהבין מפות ותוכניות.',
  prereq: [{ id: 'fractions-1', text: 'מצמצמים יחס כמו שמצמצמים שבר. לא בטוחים איך? כדאי לעבור קודם על היחידה' }, { id: 'decimals', text: 'ביחידות האורך יש גם מספרים עם נקודה. לחזרה, אפשר לעבור על היחידה' }],
  steps: [
    { title: 'מה זה יחס', gen: 'ratio', about: 'בחווה יש $10$ סוסים ו־$5$ כלבים. כשרוצים להשוות בין שתי הכמויות, אפשר לכתוב את שני המספרים עם נקודתיים ביניהם: $10 : 5$. לזה קוראים **יחס**. בסרטון כותבים את היחס גם עם קו שבר: ${10/5}$.', video: { id: 'Z9vPL2GC2b8', title: 'הקדמה ליחסים', part: 'עד 1:27', dur: '1:27', end: 87 }, lesson: RATIO_LESSON },
    { title: 'מצמצמים יחס', gen: 'reduce', about: 'אפשר לחלק את החיות שבחווה ל־$5$ קבוצות שוות, ובכל קבוצה יהיו $2$ סוסים וכלב אחד. לכן היחס $10 : 5$ הוא אותו יחס כמו $2 : 1$. לכתוב את אותו יחס במספרים קטנים יותר, זה **לצמצם יחס**.', video: { id: 'Z9vPL2GC2b8', title: 'הקדמה ליחסים', part: 'מ־1:27 עד 2:45', dur: '1:18', start: 87, end: 165 }, lesson: REDUCE_LESSON },
    { title: 'הסדר חשוב, וגם חלק מתוך הכול', gen: 'order', about: 'עד עכשיו כתבנו את היחס בין מספר הסוסים למספר הכלבים. ומה היחס בין מספר הכלבים למספר הסוסים? הסדר של המספרים מתהפך. בסרטון רואים את זה.', video: { id: 'Z9vPL2GC2b8', title: 'הקדמה ליחסים', part: 'מ־2:46 עד 3:25', dur: '0:39', start: 166, end: 205 }, lesson: ORDER_LESSON },
    { title: 'יודעים כמות אחת ומוצאים את השנייה', gen: 'missing', about: 'היחס בין מספר הבנים למספר הבנות הוא $5 : 1$, כלומר על כל בת אחת יש $5$ בנים. אם יש $100$ בנות, כמה בנים יש? בסרטון קודם מצמצמים יחס, ואחר כך עונים על השאלה הזו.', video: { id: '6FJhI1MRI70', title: 'יחס: הקדמה', part: 'מ־0:22 עד 1:49', dur: '1:27', start: 22, end: 109 }, lesson: MISSING_LESSON },
    { title: 'מחלקים כמות לפי יחס', gen: 'share', about: 'יש $40$ תלמידים, והיחס בין מספר הבנים למספר הבנות הוא $2 : 3$. כמה בנות יש? הפעם יודעים רק כמה יש ביחד, ורוצים לדעת כמה יש מכל סוג. בסרטון מחלקים את התלמידים לקבוצות שוות, ובכל קבוצה $2$ בנים ו־$3$ בנות.', video: { id: 'Z9vPL2GC2b8', title: 'הקדמה ליחסים', part: 'מ־6:42 עד 11:02', dur: '4:20', start: 402, end: 662 }, lesson: SHARE_LESSON },
    { title: 'יחס בין שלושה דברים', gen: 'three', about: 'יחס אפשר לכתוב גם בין שלוש כמויות. יש $20$ תפוחים, $40$ תפוזים ו־$60$ תותים, ובסרטון כותבים את היחס ביניהם ומצמצמים אותו. בצד הלוח נשאר כתוב $1 : 5$ מחלק אחר של הסרטון. הוא לא שייך לשאלה הזו.', video: { id: 'Z9vPL2GC2b8', title: 'הקדמה ליחסים', part: 'מ־3:57 עד 6:41', dur: '2:44', start: 237, end: 401 }, lesson: THREE_LESSON },
    { title: 'מחלקים בין שלושה', gen: 'share3', about: 'היחס בין מספר הכבשים, מספר התרנגולות ומספר הפרות הוא $2 : 5 : 10$, וביחד יש $51$ חיות. כמה תרנגולות יש? בסרטון עושים את זה כמו בחלוקה בין שניים: מוצאים כמה חיות יש בקבוצה אחת, ואז כמה קבוצות כאלה יש.', video: { id: 'Z9vPL2GC2b8', title: 'הקדמה ליחסים', part: 'מ־11:03 עד הסוף', dur: '3:10', start: 663 }, lesson: SHARE3_LESSON },
    { title: 'כמה זה ליחידה אחת: מחירים ומתכונים', gen: 'unitRate', about: 'יודעים כמה עולות $4$ מחברות, ורוצים לדעת כמה עולות $7$ מחברות. הדרך הפשוטה: קודם מוצאים כמה עולה מחברת אחת. כך עושים גם במתכונים, וגם כשרוצים לדעת איפה זול יותר.', lesson: UNIT_LESSON },
    { title: 'יחידות אורך', gen: 'lengths', about: 'אורך אפשר למדוד במ״מ, בס״מ, במטרים או בק״מ. כדי להבין מפות ותוכניות, צריך לדעת לעבור מיחידה ליחידה. בסרטון מוצאים כמה ס״מ הם $0.05$ ק״מ: קודם עוברים מק״מ למטרים, ואחר כך ממטרים לס״מ.', video: { id: 'LI5tQpYizDw', title: 'המרת יחידות', part: 'מ־2:02 עד 5:24', dur: '3:22', start: 122, end: 324 }, lesson: LENGTH_LESSON },
    { title: 'מה זה קנה מידה', gen: 'scale', about: 'איך מציירים בית שלם על דף? מקטינים אותו: מקטינים את כל האורכים פי אותו מספר. כאן לומדים איך כותבים פי כמה הקטינו, ומה אומר היחס $1 : 100$ כשהוא כתוב ליד ציור.', lesson: SCALE_LESSON },
    { title: 'מהמפה למציאות ובחזרה', gen: 'mapReal', about: 'במפה מודדים $7$ ס״מ בין שני כפרים. כמה ק״מ יש ביניהם באמת? וכשרוצים לצייר מסדרון של $10$ מטרים, כמה ס״מ מציירים? בעזרת קנה המידה אפשר לענות על שתי השאלות.', lesson: REAL_LESSON },
    { title: 'מוצאים את קנה המידה', gen: 'findScale', about: 'לפעמים יש ציור או מפה, ולא כתוב ליד מה קנה המידה. אם יודעים אורך אחד גם בציור וגם במציאות, אפשר למצוא את קנה המידה לבד.', lesson: FIND_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN.length, pass: 10 },
};
