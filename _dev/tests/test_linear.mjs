// בדיקה אוטומטית של היחידה "הפונקציה הקווית". התשובות מחושבות כאן מחדש, רק לפי מה שכתוב בשאלה ומה שרואים בציור ובטבלה.
import { GEN, TEST_PLAN, UNIT } from '../../linear.js';
import { plane } from '../../plane.js';
import { N, only, run, finish, fail, ev, close, letters, mathParts, checkNumbers, checkNumber, checkChoiceList, checkGridQ, checkBoxesQ, checkLineExpr, readPlane, readRows, readPts, eqAt, picSlips, outSlips, chainSlips } from './lib_check.mjs';

const seen = {}; // כמה פעמים נבדק כל סוג של שאלה
const hit = k => { seen[k] = (seen[k] || 0) + 1; };
const nums = s => mathParts(s).filter(m => /^-?[\d.]+$/.test(m)).map(Number);
const eqs = s => mathParts(s).filter(m => /^y = /.test(m));
const ask = ex => ex.prompt.split('\n').pop(); // השורה של השאלה
const HE = ['א', 'ב', 'ג'];
const frac = v => { for (const d of [1, 2, 3, 4]) { const n = Math.round(v * d); if (Math.abs(v - n / d) < 0.012) return n / d; } return v; }; // המספרים מהציור מעוגלים
const slopeOf = l => frac(l.m);
const two = ([a, b], [c, d]) => (d - b) / (c - a); // שיפוע לפי שתי נקודות
const through = (m, [x, y]) => t => y + m * (t - x); // ישר לפי שיפוע ונקודה
const onLine = (r, f) => r.every(([x, y]) => close(f(x), y));
const coefs = e => { const b = eqAt(e, 0); return [eqAt(e, 1) - b, b]; }; // [m, b]
const lineOfPic = svg => { const R = readPlane(svg); if (R.lines.length !== 1) throw new Error(`${R.lines.length} lines in the picture`); return R.lines[0]; };
// כמה זמן, או כמה שיעורים, כניסות ומתקנים
const count = s => (/(דקה|שעה|כניסה) אחת|(יום|שבוע|שיעור|מתקן) אחד/.test(s) ? 1 : /(שתי|שני) (דקות|כניסות|שיעורים|מתקנים)|שעתיים|יומיים|שבועיים/.test(s) ? 2 : nums(s)[0]);
// "אחרי $3$ דקות יש בה $40$ ליטרים, ואחרי $5$ דקות יש בה $66$ ליטרים." -> [[3, 40], [5, 66]]
const timed = p => { const m = p.match(/אחרי ([^\n]*?), ואחרי ([^\n]*?)\.(\n|$)/); if (!m) throw new Error('no two times in the story'); return [m[1], m[2]].map(s => [count(s), nums(s).pop()]); };
// "הצעה א: $30$ ₪ לכל שיעור." -> [המחיר של כל אחד, הסכום הקבוע]
const deals = p => [...p.matchAll(/(?:הצעה|תחנה) [אב]: ([^\n]*)\./g)].map(m => nums(m[1])).map(n => (n.length === 1 ? [n[0], 0] : [n[1], n[0]]));
const price = ([a, b], k) => a * k + b;
// שתי ההצעות בציור, לפי השמות שלהן
const offersIn = svg => { const R = readPlane(svg); return ['הצעה א', 'הצעה ב'].map(n => { const l = R.polys.find(q => q.tag === n), P = l.pts, m = two(P[0], P[P.length - 1]); return [Math.round(m * 4) / 4, P[0][1]]; }); };

/* ---------- סימון נקודות ---------- */
function gridAnswer(g, lv, ex) {
  const p = ex.prompt, e = eqs(p)[0], R = readPlane(plane(ex.grid.view)), A = R.by('A');
  const far = f => [-6, 0, 6].map(x => [x, f(x)]); // נקודות שקובעות את הישר
  if (/^מציירים את הישר הזה/.test(p)) { hit('draw start'); return [[0, eqAt(e, 0)]]; }
  if (/^הנקודה \$A\$ נמצאת על הישר/.test(p)) { hit('draw next'); if (!close(eqAt(e, A.x), A.y)) fail(g, lv, 'A is not on the line', ex); const x = A.x + +p.match(/שנמצאת \$(\d+)\$ ימינה/)[1]; return [[x, eqAt(e, x)]]; }
  if (/^ציירו את הישר הזה/.test(p)) { hit('draw ' + (/x/.test(e) ? 'line' : 'flat')); return far(x => eqAt(e, x)); }
  if (/^השיפוע של ישר הוא/.test(p)) { hit('slope mark'); return far(through(ev(mathParts(p)[0]), [A.x, A.y])); }
  if (/^ציירו ישר שמקביל/.test(p)) { hit('parallel draw'); const l = R.lines[0], f = through(slopeOf(l), [A.x, A.y]); if (Math.abs(f(0) - l.b) < 0.5) fail(g, lv, 'A is on the given line', ex); return far(f); }
  if (/^סמנו את שתי הנקודות שבהן/.test(p)) { hit('cross mark'); const [m, b] = coefs(e); return [[0, b], [Math.round((-b / m) * 1e6) / 1e6, 0]]; }
  throw new Error('a drawing question that the test does not know: ' + p);
}

/* ---------- כמה תיבות ---------- */
function boxAnswer(g, lv, ex) {
  const p = ex.prompt, B = ex.boxes, e = eqs(p)[0];
  if (B.layout === 'table') {
    const cell = c => (c == null ? null : mathParts(c).length ? +mathParts(c)[0] : c), r = B.rows.map(l => l.map(cell));
    if (/^עוברים מהנקודה/.test(p)) { hit('twoPts change'); const [a, b] = readPts(p); if (r[0][0] !== a[0] || r[0][1] !== a[1] || r[1][0] !== b[0] || r[1][1] !== b[1]) fail(g, lv, 'the table does not show the points', ex); return [b[0] - a[0], b[1] - a[1]]; }
    if (/^השלימו את הטבלה, ומצאו/.test(p)) { hit('cross table'); const [m, b] = coefs(e); if (r[0][0] !== 0 || r[1][1] !== 0) fail(g, lv, 'not the two axes', ex); return [b, -b / m]; }
    const full = r.filter(c => c[1] != null), f = through(two(full[0], full[1]), full[0]);
    if (!onLine(full, f)) fail(g, lv, 'the rows are not on one line', ex);
    hit(/חסר/.test(p) ? 'rate missing' : 'rate story table');
    if (!/חסר/.test(p) && (full.length !== 2 || f(1) - f(0) <= 0)) fail(g, lv, 'the story grows, the table does not', ex);
    return r.filter(c => c[1] == null).map(c => f(c[0]));
  }
  if (/^הנקודה .* נמצאת על ישר שהשיפוע/.test(p)) { hit('slope step'); const [a] = readPts(p), m = ev(mathParts(p)[1]), n = +mathParts(p)[2], dx = /שמאלה/.test(p) ? -n : n; return [a[0] + dx, a[1] + m * dx]; }
  const ax = p.match(/חותך את ציר ה־\$([xy])\$/)[1];
  if (!e) { hit('cross read'); const l = lineOfPic(ex.visual); return ax === 'y' ? [0, l.b] : [Math.round(-l.b / l.m), 0]; }
  hit(`${g} meets ${ax}`);
  const [m, b] = coefs(e);
  return ax === 'y' ? [0, b] : [-b / m, 0];
}

/* ---------- מספר ---------- */
function number(g, lv, ex) {
  const p = ex.prompt, q = ask(ex), e = eqs(p)[0], bad = why => fail(g, lv, why, ex);
  if (/^הקצב בטבלה הזו קבוע/.test(p)) { hit('rate table'); const r = readRows(ex.visual), m = two(r[0], r[1]); if (!onLine(r, through(m, r[0]))) bad('the rate is not constant'); if (/קטן/.test(p) !== m < 0) bad('the wrong direction'); return Math.abs(m); }
  if (/, ואחרי /.test(p)) { // סיפור עם שני זמנים
    const [a, b] = timed(p), m = two(a, b), f = through(m, a), down = /מתקצר|מתרוקנת/.test(p);
    if (!Number.isInteger(m) || down !== m < 0 || b[0] <= a[0]) bad('the story and the numbers do not fit');
    if (/בכל (דקה|שעה|יום|שבוע)\?$/.test(q)) { hit('rate story'); return Math.abs(m); }
    if (/עמוד/.test(p) || !/כבר היו |כבר היה |^שתלו |^הדליקו |^ניתקו /.test(p)) bad('the story does not say how it starts'); // ספר, למשל, מתחילים בעמוד הראשון
    if (/כשפתחו את הברז\?$|כששתלו אותו\?$|כשהדליקו אותו\?$|כשניתקו את הטלפון\?$|לפני שהתחילה? (לחסוך|להוסיף)\?$/.test(q)) { hit('rate first'); return f(0); }
    hit('rate later');
    const t = count(q.match(/אחרי (.*)\?$/)[1]);
    if (t <= b[0] || f(t) <= 0) bad('a later time that does not make sense');
    return f(t);
  }
  if (/^מה השיפוע של הישר\?$/.test(p)) {
    hit('slope read');
    const R = readPlane(ex.visual), l = lineOfPic(ex.visual), m = slopeOf(l);
    if (R.points.length && (R.points.length !== 2 || !close(two(...R.points.map(c => [c.x, c.y])), m))) bad('the points do not fit the line');
    return m;
  }
  if (g === 'slope') { hit('slope units'); const P = readPlane(ex.visual).polys[0].pts, m = Math.round(two(P[0], P[P.length - 1]) * 2) / 2; if (/מתקצר|מאבדת/.test(p) !== m < 0) bad('the wrong direction'); return Math.abs(m); }
  if (/^ישר עובר דרך הנקודות .* מה השיפוע שלו\?$/.test(p)) { hit('twoPts slope'); return two(...readPts(p)); }
  if (/^ישר ששיפועו/.test(p)) { hit('twoPts missing'); const m = ev(mathParts(p)[0]), [a] = readPts(p); return through(m, a)(+p.match(/\((-?\d+), \?\)/)[1]); }
  if (/^מה השיפוע של הישר הזה/.test(p)) { hit('coef slope'); return coefs(e)[0]; }
  if (/מה הערך של \$b\$\?$/.test(p)) { hit('write b'); const [a] = readPts(p), m = ev(e.match(/^y = (.*) \+ b$/)[1], { x: 1 }); return a[1] - m * a[0]; }
  if (/^שני הישרים האלה מקבילים/.test(p)) { hit('parallel m'); const [m, b] = coefs(e), s = eqs(p)[1].match(/^y = mx ([+-]) (\d+)$/); if (!s || +(s[1] + s[2]) === b) bad('the second line'); return m; }
  if (/^\$y = .*\nכאן \$y\$ הוא/.test(p)) { hit('cross story'); const [m, b] = coefs(e); if (m >= 0 || b <= 0) bad('the story does not run out'); return -b / m; }
  if (/^הגרף מראה את המחיר בשתי הצעות\. באיזה/.test(p)) { hit('offers meet'); const [A, B] = offersIn(ex.visual); return Math.round(((B[1] - A[1]) / (A[0] - B[0])) * 100) / 100; }
  const D = deals(p), of = s => D[/(הצעה|תחנה) ב/.test(s) ? 1 : 0];
  if (D.length !== 2) throw new Error('a number question that the test does not know: ' + p);
  if (/^כמה שקלים יחסוך/.test(q)) { hit('offers save'); const k = count(q); return Math.abs(price(D[0], k) - price(D[1], k)); }
  if (/יעלו אותו הדבר\?$|שווה\?$/.test(q)) { hit(/תחנות/.test(p) ? 'offers taxis' : 'offers even'); return (D[1][1] - D[0][1]) / (D[0][0] - D[1][0]); }
  if (/^ל\S+ יש/.test(q)) { hit('offers budget'); return (nums(q)[0] - of(q)[1]) / of(q)[0]; }
  if (/^כמה (עולים|עולות|עולה|משלם) /.test(q)) { hit('offers cost'); return price(of(q), count(q)); }
  throw new Error('a number question that the test does not know: ' + p);
}

/* ---------- תשובות לבחירה ---------- */
// מה אומר כל משפט: 'per' הוא המספר שכופלים ב־x, ו־'first' הוא המספר שבלי x. נכתב כאן בנפרד, לפי קריאה של המשפטים
const SAYS = [
  [/^כל (קילומטר|מתקן|כניסה) (עולה|עולות)/, 'per'], [/^הצמח גדל .* בכל שבוע$/, 'per'], [/ (חוסך|חוסכת) .* בכל שבוע$/, 'per'], [/^הנר מתקצר ב.* בכל שעה$/, 'per'],
  [/^לפני שמתחילים לנסוע/, 'first'], [/^כששתלו את הצמח/, 'first'], [/^לפני שהתחילה? לחסוך/, 'first'], [/^בהתחלה היו/, 'first'], [/^הכניסה עולה/, 'first'], [/כשהדליקו אותו היה/, 'first'],
  [/^הנסיעה היא של|^שתלו את הצמח לפני|כבר \$\d+\$ (שבועות|שעות)$|^אפשר לעלות על|^כבר השתמשו/, 'x'], [/^כל הנסיעה עולה|היום הוא|^היום יש|עולים ביחד|עכשיו הוא|^עכשיו נשארו/, 'y'],
];
const meaning = s => { const l = SAYS.filter(([r]) => r.test(s)); if (l.length !== 1) throw new Error(`${l.length} meanings for the sentence: ${s}`); return l[0][1]; };
function choice(g, lv, ex) {
  if (!checkChoiceList(g, lv, ex)) return;
  const C = ex.choices, k = ex.correct, p = ex.prompt, q = ask(ex), E = eqs(p), bad = why => fail(g, lv, `${why}: ${ex.choiceSvg ? '' : C.join(' / ')} (${k})`, ex);
  const pickOne = (name, list) => { hit(`${g} ${name}`); if (list.length !== C.length || !list[k] || list.filter(Boolean).length !== 1) bad(name); };
  const sign = [/חיובי|עולה/, /שלילי|יורד/, /\$0\$|אופקי/], dir = m => (m > 0 ? 0 : m < 0 ? 1 : 2);
  if (/^באיזו טבלה הקצב קבוע/.test(p)) return pickOne('constant', C.map(s => { const r = readRows(s); if (r.length !== 4 || r.some((c, i) => i && c[0] <= r[i - 1][0])) bad('a table that is not in order'); return onLine(r, through(two(r[0], r[1]), r[0])); }));
  if (/^הקצב בטבלה הזו קבוע\. מה קורה/.test(p)) { const r = readRows(ex.visual), m = two(r[0], r[1]); if (!onLine(r, through(m, r[0]))) bad('the rate is not constant'); return pickOne('up or down', C.map(s => (/^גדל/.test(s) ? 1 : -1) * nums(s)[0] === m)); }
  if (/^מה אפשר לומר על השיפוע/.test(p)) { const d = dir(slopeOf(lineOfPic(ex.visual))); return pickOne('sign', C.map(s => sign[d].test(s))); }
  if (/^לאיזה ישר יש שיפוע/.test(p) && ex.choiceSvg) { const m = ev(mathParts(p)[0]); return pickOne('picture', C.map(s => close(slopeOf(lineOfPic(s)), m))); }
  if (/^לאיזה ישר יש/.test(p)) {
    const R = readPlane(ex.visual), m = HE.map(h => slopeOf(R.lines.find(l => l.tag === h)));
    if (C.join() !== HE.map(h => `ישר ${h}`).join()) bad('the names of the lines');
    if (/שיפוע \$/.test(p)) return pickOne('named', m.map(v => close(v, ev(mathParts(p)[0]))));
    if (m.some(v => v <= 0)) bad('not all the lines go up');
    return pickOne('steepest', m.map(v => v === (/הגדול/.test(p) ? Math.max(...m) : Math.min(...m))));
  }
  if (/^איזה תרגיל נותן את השיפוע/.test(p)) { const m = two(...readPts(p)); return pickOne('expression', C.map(s => close(ev(s), m))); }
  if (/^ישר עובר דרך הנקודות .* מה אפשר לומר על השיפוע שלו\?$/.test(p)) { const [a, b] = readPts(p), i = a[0] === b[0] ? 3 : dir(two(a, b)); return pickOne(['up', 'down', 'flat', 'vertical'][i], C.map(s => (i === 3 ? /אין לישר הזה שיפוע/.test(s) : sign[i].test(s)))); }
  if (/איזו עוד נקודה נמצאת עליו/.test(p)) { const [a, b] = readPts(p), f = through(two(a, b), a); return pickOne('on the line', C.map(s => { const [t] = readPts(s); return close(f(t[0]), t[1]); })); }
  if (/האם יש בחישוב (שלו|שלה) טעות\? אם כן, מה הטעות\?$/.test(p)) {
    const [[x1, y1], [x2, y2]] = readPts(p), line = mathParts(p).find(m => /=/.test(m)), [l, r] = line.split(' = '), n = l.match(/^\{(-?\d+) ([+-]) \(?(-?\d+)\)?\/(-?\d+) ([+-]) \(?(-?\d+)\)?\}$/);
    if (!n || !close(ev(l), ev(r))) return bad('the shown calculation');
    const [u, v, s, t] = [n[1], n[3], n[4], n[6]].map(Number), is = (a, b, c, d) => u === a && v === b && s === c && t === d;
    const say = [[/^אין טעות\. החישוב נכון$/, is(y2, y1, x2, x1) && n[2] + n[5] === '--'], [/את הערכים של \$x\$ למעלה, ואת הערכים של \$y\$ למטה$/, is(x2, x1, y2, y1) && n[2] + n[5] === '--'], [/מנקודה אחת למעלה, ומהנקודה השנייה למטה$/, is(y2, y1, x1, x2) && n[2] + n[5] === '--'], [/במקום לחסר$/, n[2] + n[5] === '++']];
    if (/^אין טעות/.test(C[k]) !== close(ev(l), two([x1, y1], [x2, y2]))) bad('the result and the answer do not agree');
    return pickOne('check', C.map(c => say.find(([w]) => w.test(c))[1]));
  }
  if (/^איזה ישר מתאים למשוואה/.test(p)) { const [m, b] = coefs(E[0]); return pickOne('picture', C.map(s => { const l = lineOfPic(s); return close(slopeOf(l), m) && close(l.b, b); })); }
  if (/^איזו משוואה מתאימה לישר/.test(p)) { const l = lineOfPic(ex.visual); return pickOne('equation', C.map(e => { const [m, b] = coefs(e); return close(slopeOf(l), m) && close(l.b, b); })); }
  if (/^בלי לצייר/.test(p)) { const d = dir(coefs(E[0])[0]); return pickOne('direction', C.map(s => sign[d].test(s))); }
  if (/^זה הגרף של הישר/.test(p)) { const l = lineOfPic(ex.visual), w = v => (v > 0 ? 'חיובי' : 'שלילי'); if (!l.b || !l.m) bad('a zero'); return pickOne('signs', C.map(s => s === `$m$ ${w(l.m)} ו־$b$ ${w(l.b)}`)); }
  if (/מה אומר המספר/.test(p)) { const [m, b] = coefs(E[0]), n = nums(q).pop(); if (n !== m && n !== b) bad('a number that is not in the equation'); if (C.some(s => nums(s).pop() !== Math.abs(n))) bad('a sentence with another number'); return pickOne('meaning', C.map(s => meaning(s) === (n === m ? 'per' : 'first'))); }
  if (/^\S+ (צייר|ציירה) את הישר הזה/.test(p)) {
    const l = lineOfPic(ex.visual), w = slopeOf(l), [m, b] = coefs(E[0]), same = w * m > 0;
    return pickOne('mistake', C.map(s => (/במקום הלא נכון/.test(s) ? !close(l.b, b) : /צריך לעלות/.test(s) ? w < 0 && m > 0 : /צריך לרדת/.test(s) ? w > 0 && m < 0 : /תלול מדי/.test(s) ? same && Math.abs(w) > Math.abs(m) + 1e-6 : same && Math.abs(w) < Math.abs(m) - 1e-6)));
  }
  if (/מה מציבים במשוואה/.test(p)) { const ax = p.match(/חותך את ציר ה־\$([xy])\$/)[1]; return pickOne('rule', C.map(s => s === `$0$ במקום $${ax === 'x' ? 'y' : 'x'}$`)); }
  if (/^איזה ישר חותך את ציר ה־\$x\$ בנקודה/.test(p)) { const [[x, y]] = readPts(p); if (y) bad('not on the x axis'); return pickOne('which', C.map(e => close(eqAt(e, x), 0))); }
  if (/^איזה ישר מקביל לישר הזה/.test(p)) { const [m, b] = coefs(E[0]); return pickOne('which', C.map(e => { const [n, c] = coefs(e); if (close(n, m) && close(c, b)) bad('the same line'); return close(n, m); })); }
  if (/איזה ישר מקביל לו\?$/.test(p)) { const [a, b] = readPts(p), m = two(a, b); return pickOne('by points', C.map(e => { const [n] = coefs(e); if (close(n, m) && close(eqAt(e, a[0]), a[1])) bad('the same line'); return close(n, m); })); }
  if (/^איזה ישר בציור מקביל לישר א\?$/.test(p)) { const R = readPlane(ex.visual), [a, b, c] = HE.map(h => slopeOf(R.lines.find(l => l.tag === h))), w = [close(a, b), close(a, c)]; hit(`parallel picture ${w[0] || w[1] ? 'yes' : 'none'}`); return pickOne('picture', C.map(s => (s === 'ישר ב' ? w[0] : s === 'ישר ג' ? w[1] : s === 'אף אחד מהם' && !w[0] && !w[1]))); }
  if (/^האם שני הישרים האלה מקבילים\?/.test(p)) { const [[m, b], [n, c]] = E.map(coefs), i = !close(m, n) ? 1 : close(b, c) ? 2 : 0; hit(`parallel relation ${['parallel', 'meet', 'same'][i]}`); return pickOne('relation', C.map(s => [/^כן, הישרים מקבילים$/, /^לא, הישרים נפגשים בנקודה אחת$/, /^לא, שתי המשוואות הן של אותו ישר$/][i].test(s))); }
  // הצעות
  const cheap = (A, B, x) => (close(price(A, x), price(B, x)) ? 2 : price(A, x) < price(B, x) ? 0 : 1), names = [/^הצעה א$/, /^הצעה ב$/, /עולות אותו הדבר$/];
  if (/^הגרף מראה את המחיר בשתי הצעות\. איזו/.test(p)) { const [A, B] = offersIn(ex.visual), i = cheap(A, B, count(p)); return pickOne(`graph ${['a', 'b', 'same'][i]}`, C.map(s => names[i].test(s))); }
  const D = deals(p);
  if (/^איזו הצעה זולה יותר/.test(q)) { const i = cheap(...D, count(q)); return pickOne(`cheaper ${['a', 'b', 'same'][i]}`, C.map(s => names[i].test(s))); }
  if (/^מתי הצעה [אב] זולה יותר/.test(q)) {
    const i = /הצעה א/.test(q) ? 0 : 1, xs = Array.from({ length: 41 }, (_, x) => x / 2).filter(x => x > 0), won = xs.map(x => cheap(...D, x) === i); // בודקים כל מספר בנפרד
    return pickOne('when', C.map(s => { const n = nums(s)[0], f = /^תמיד$/.test(s) ? () => true : /^אף פעם$/.test(s) ? () => false : /יותר מ|ארוכה מ/.test(s) ? x => x > n : /פחות מ|קצרה מ/.test(s) ? x => x < n : null; return xs.every((x, j) => f(x) === won[j]); }));
  }
  throw new Error('a choice question that the test does not know: ' + p);
}

/* ---------- משוואה שכותבים ---------- */
function expression(g, lv, ex) {
  const p = ex.prompt, go = (name, f) => { hit(name); checkLineExpr(g, lv, ex, f); };
  if (/^כתבו את המשוואה של הישר שבציור/.test(p)) { const l = lineOfPic(ex.visual); return go('write picture', x => slopeOf(l) * x + l.b); }
  if (/^ישר חותך את ציר ה־\$x\$ בנקודה .*, ואת ציר ה־\$y\$ בנקודה/.test(p)) { const [a, b] = readPts(p); if (a[1] || b[0] || !a[0] || !b[1]) fail(g, lv, 'a point that is not on its axis', ex); return go('cross both', through(two(a, b), a)); }
  if (/^השיפוע של ישר הוא/.test(p)) { const [a] = readPts(p); return go(/חותך את ציר ה־\$y\$/.test(p) ? 'write m and b' : 'write point', through(ev(mathParts(p)[0]), a)); }
  if (/^הנקודות שבטבלה/.test(p)) { const r = readRows(ex.visual), f = through(two(r[0], r[1]), r[0]); if (!onLine(r, f) || r.some(c => c[0] === 0)) fail(g, lv, 'the table is not a line, or shows b', ex); return go('write table', f); }
  if (/^כתבו את המשוואה של הישר שעובר דרך הנקודות/.test(p)) { const [a, b] = readPts(p); return go(a[1] === b[1] ? 'write flat, two points' : 'write two points', through(two(a, b), a)); }
  if (/^ישר אופקי עובר דרך/.test(p)) { const [a] = readPts(p); return go('write flat, one point', () => a[1]); }
  if (/^כתבו משוואה של ישר שמקביל/.test(p)) { const [a] = readPts(p), e = eqs(p)[0]; if (close(eqAt(e, a[0]), a[1])) fail(g, lv, 'the point is on the given line', ex); return go(a[0] === 0 ? 'parallel write, on the axis' : 'parallel write, any point', through(coefs(e)[0], a)); }
  if (/, ואחרי /.test(p)) { const [a, b] = timed(p), m = two(a, b); if (/מתקצר|מתרוקנת/.test(p) !== m < 0) fail(g, lv, 'the wrong direction', ex); return go('write story', through(m, a)); }
  const D = deals(p);
  if (D.length === 2 && /כתבו משוואה למחיר/.test(p)) return go('offers equation', x => price(D[/בהצעה ב\.$/.test(p) ? 1 : 0], x));
  throw new Error('a question that the test does not know: ' + p);
}

// שיפוע וקצב כותבים בקו שבר, כמו בסרטונים
const colon = b => b.m && / : /.test(b.m);
run({ GEN, TEST_PLAN, UNIT }, (g, lv, ex) => {
  checkNumbers(g, lv, ex);
  if (ex.solution.some(colon)) fail(g, lv, 'a division without a fraction bar', ex);
  for (const s of [ex.visual, ...(ex.choiceSvg ? ex.choices : []), ...ex.solution.map(b => b.svg)].filter(Boolean)) for (const w of picSlips(s)) fail(g, lv, w, ex);
  for (const w of [...outSlips(ex.solution), ...chainSlips(ex.solution)]) fail(g, lv, w, ex);
  if (ex.kind === 'choice') return choice(g, lv, ex);
  if (ex.grid) return checkGridQ(g, lv, ex, gridAnswer(g, lv, ex), plane);
  if (ex.boxes) return checkBoxesQ(g, lv, ex, boxAnswer(g, lv, ex));
  if (ex.expr) return expression(g, lv, ex);
  const want = number(g, lv, ex), a = ex.answer.valueOf();
  checkNumber(g, lv, ex);
  if (!close(want, a)) fail(g, lv, `answer ${ex.answer.toText()}, expected ${want}`, ex);
  if (!ex.answer.isInt() && !ex.slash && !/קו נטוי/.test(ex.note || '')) fail(g, lv, 'a fraction without a way to type it', ex);
}, {
  types: ex => (ex.kind === 'choice' ? (ex.choiceSvg ? 'pictures' : 'choice') : ex.grid ? 'grid' : ex.boxes ? 'boxes' : ex.expr ? 'expression' : 'number'), variety: 30,
  line: () => true, // שורות עם אותיות בהסברים נבדקות כאן למטה
});

/* ---------- ההסברים: הציורים מתאימים למשוואות שלידם, ופתרון של משוואה נכון ---------- */
let bad = 0;
const no = m => { bad++; console.log('FAIL lesson: ' + m); };
for (const s of UNIT.steps) {
  for (const w of [...s.lesson.filter(b => b.svg).flatMap(b => picSlips(b.svg)), ...outSlips(s.lesson), ...chainSlips(s.lesson)]) no(`${s.title}: ${w}`);
  s.lesson.forEach((b, i) => {
    if (colon(b)) no(`${s.title}: a division without a fraction bar, ${b.m}`);
    if (b.m && /^y = /.test(b.m) && !letters(b.m.slice(3)).every(l => 'xmb'.includes(l))) no(`${s.title}: ${b.m}`);
    if (!b.svg || !/class="pl-g"/.test(b.svg)) return;
    // המשוואות של אותו חלק: אלה שלפני הציור, ואם אין כאלה, הראשונה שאחריו
    const from = s.lesson.slice(0, i).map(c => !!c.h).lastIndexOf(true) + 1, all = l => l.filter(c => c.m && /^y = [^mb]*$/.test(c.m)).map(c => c.m), before = all(s.lesson.slice(from, i)), next = s.lesson.slice(i + 1).findIndex(c => c.h), after = all(s.lesson.slice(i + 1, next < 0 ? undefined : i + 1 + next));
    const R = readPlane(b.svg), fits = (l, e) => close(slopeOf(l), coefs(e)[0]) && close(l.b, coefs(e)[1]);
    for (const l of R.lines) if (l.tag && !fits(l, l.tag)) no(`${s.title}: ${l.tag} is not its line`);
    if (R.polys.length && before.length) R.polys.forEach((q, j) => { if (!q.pts.every(([x, y]) => Math.abs(eqAt(before[before.length - R.polys.length + j], x) - y) < 0.6)) no(`${s.title}: a graph that does not fit its equation`); });
    else if (R.lines.length === 1 && (before.length || after.length)) { const e = before.length ? before[before.length - 1] : after[0]; if (!fits(R.lines[0], e)) no(`${s.title}: the line does not fit ${e}`); }
  });
}
const WANT = Object.entries({
  rate: ['story table', 'constant', 'table', 'story', 'up or down', 'missing', 'first', 'later'],
  slope: ['picture', 'sign', 'step', 'read', 'units', 'steepest', 'mark', 'named'],
  twoPts: ['change', 'slope', 'expression', 'missing', 'flat', 'vertical', 'down', 'up', 'check', 'on the line'],
  coef: ['meets y', 'picture', 'direction', 'slope', 'equation', 'meaning', 'signs'],
  draw: ['line', 'next', 'start', 'mistake', 'flat'],
  write: ['picture', 'm and b', 'point', 'b', 'table', 'two points', 'story', 'flat, two points', 'flat, one point'],
  cross: ['rule', 'read', 'meets y', 'story', 'meets x', 'table', 'mark', 'both', 'which'],
  parallel: ['which', 'm', 'picture none', 'picture', 'picture yes', 'relation meet', 'relation', 'write, on the axis', 'draw', 'relation parallel', 'write, any point', 'by points', 'relation same'],
  offers: ['meet', 'cost', 'graph same', 'cheaper a', 'graph a', 'cheaper b', 'cheaper same', 'graph b', 'equation', 'budget', 'even', 'save', 'taxis', 'when'],
}).flatMap(([g, l]) => l.map(t => `${g} ${t}`));
if (N >= 200 && !only) for (const w of WANT) if (!seen[w]) no('no such question was checked: ' + w);
if (process.argv.includes('stats')) console.table(seen);
finish(bad);
