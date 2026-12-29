// בדיקה אוטומטית של היחידה "מערכת צירים וגרפים". התשובות מחושבות כאן מחדש, רק לפי מה שכתוב בשאלה ומה שרואים בציור ובטבלה.
import { GEN, TEST_PLAN, UNIT } from '../../graphs.js';
import { plane } from '../../plane.js';
import { N, only, run, finish, fail, ev, close, letters, mathParts, checkNumbers, checkNumber, checkChoiceList, checkGridQ, checkBoxesQ, checkLineExpr, readPlane, readRows, readPts, polyAt, eqAt, outSlips } from './lib_check.mjs';

const seen = {}; // כמה פעמים נבדק כל סוג של שאלה
const hit = k => { seen[k] = (seen[k] || 0) + 1; };
const nums = s => mathParts(s).filter(m => /^-?[\d.]+$/.test(m)).map(Number);
const eqs = s => mathParts(s).filter(m => /^y = /.test(m));
const eqP = (p, q) => close(p[0], q[0]) && close(p[1], q[1]);
const ask = ex => ex.prompt.split('\n').pop(); // השורה של השאלה
// "$3$ ימינה ו־$5$ למטה" -> [3, -5]
const move = s => { const d = [0, 0]; for (const [, n, w] of s.matchAll(/\$(\d+)\$ (ימינה|שמאלה|למעלה|למטה)/g)) d[/ימינה|שמאלה/.test(w) ? 0 : 1] += /ימינה|למעלה/.test(w) ? +n : -n; return d; };
// הזמן שכתוב במשפט: "בהתחלה", "כשהתחילו למדוד", "אחרי שבועיים", "בשעה $8$"
const time = s => (/בהתחלה|כשהתחילו למדוד/.test(s) ? 0 : /(שבוע|חודש) אחד|דקה אחת/.test(s) ? 1 : /שבועיים|חודשיים/.test(s) ? 2 : nums(s)[0]);
const line = (pts, x) => polyAt(pts, x);
// כל המקומות שבהם הקו השבור בגובה y
const meets = (pts, y) => { const out = []; for (let i = 1; i < pts.length; i++) { const [[a, b], [c, d]] = [pts[i - 1], pts[i]]; if (b === d) { if (b === y) out.push(NaN); continue; } const x = a + ((y - b) * (c - a)) / (d - b); if (x >= a - 1e-9 && x <= c + 1e-9 && !out.some(o => close(o, x))) out.push(x); } return out; };
const dirs = pts => pts.slice(1).map((p, i) => Math.sign(p[1] - pts[i][1]));
const HE = ['א', 'ב', 'ג', 'ד', 'ה'];

/* ---------- סימון נקודות ---------- */
function gridAnswer(g, lv, ex) {
  const p = ex.prompt, v = ex.grid.view;
  if (/^סמנו את הנקודה/.test(p)) { hit(g + ' mark'); return readPts(p); }
  if (/מלבן/.test(p)) {
    hit(g + ' rect');
    const R = readPlane(plane(v)), [A, B, C] = ['A', 'B', 'C'].map(n => R.by(n)), D = [A.x + C.x - B.x, A.y + C.y - B.y];
    if ((A.x - B.x) * (C.x - B.x) + (A.y - B.y) * (C.y - B.y)) fail(g, lv, 'not a right angle', ex);
    return [D];
  }
  if (/מראה/.test(p)) { hit(g + ' mirror'); const [[x, y]] = readPts(p), ax = p.match(/ציר ה־\$([xy])\$/)[1], A = readPlane(plane(v)).by('A'); if (!eqP([A.x, A.y], [x, y])) fail(g, lv, 'A is not where the question says', ex); return [ax === 'y' ? [-x, y] : [x, -y]]; }
  if (/שבטבלה/.test(p)) { hit(g + ' plot'); return readRows(ex.visual); }
  hit(g + ' compute');
  return nums(p).map(x => [x, eqAt(eqs(p)[0], x)]);
}

/* ---------- כמה תיבות ---------- */
function boxAnswer(g, lv, ex) {
  const p = ex.prompt, B = ex.boxes, xs = B.layout === 'table' ? B.rows.filter(r => r[1] == null).map(r => +mathParts(r[0])[0]) : [];
  if (/^מהן הקואורדינטות/.test(p)) { hit(g + ' read'); const q = readPlane(ex.visual).by(mathParts(p)[0]); return [q.x, q.y]; }
  if (/^יוצאים/.test(p)) { hit(g + ' move'); const [[x, y]] = readPts(p), [dx, dy] = move(p), [q] = readPlane(ex.visual).points; if (!eqP([q.x, q.y], [x, y])) fail(g, lv, 'the start is not in the picture', ex); return [x + dx, y + dy]; }
  if (/^יצאנו/.test(p)) { hit(g + ' back'); const [[x, y]] = readPts(p), [dx, dy] = move(p); return [x - dx, y - dy]; }
  if (/לפי המשוואה/.test(p)) { hit(g + ' fill'); for (const [a, b] of B.rows) if (b != null && !close(+mathParts(b)[0], eqAt(eqs(p)[0], +mathParts(a)[0]))) fail(g, lv, 'a given row is wrong', ex); return xs.map(x => eqAt(eqs(p)[0], x)); }
  hit(g + ' readTable');
  const l = readPlane(ex.visual).lines[0];
  return xs.map(x => l.m * x + l.b);
}

/* ---------- מספר ---------- */
const UPW = /עלתה|נוספו|גדל|עלה/, DOWN = /ירדה|יצאו|קטן|ירד /;
function number(g, lv, ex) {
  const p = ex.prompt, q = ask(ex), n = nums(p);
  if (g === 'reading') {
    const R = readPlane(ex.visual);
    if (R.polys.length === 2) { // שני גרפים
      const [a, b] = R.polys, f = i => [line(a.pts, i), line(b.pts, i)], [x0, x1] = [a.pts[0][0], a.pts[a.pts.length - 1][0]];
      if (/אותו (סכום|גובה)/.test(q)) { hit('reading meet'); const same = []; for (let x = x0; x <= x1; x += 0.25) if (close(...f(x))) same.push(x); if (same.length !== 1) fail(g, lv, `the graphs meet ${same.length} times`, ex); return same[0]; }
      hit('reading gap');
      const x = time(q), [ya, yb] = f(x), first = [a.tag, b.tag].sort((s, t) => q.indexOf(s) - q.indexOf(t))[0], hi = ya > yb ? a.tag : b.tag;
      if (first !== hi) fail(g, lv, `the question says ${first} is higher, the picture says ${hi}`, ex);
      return Math.abs(ya - yb);
    }
    const P = R.polys[0].pts, ys = P.map(r => r[1]), top = Math.max(...ys);
    if (/פעמיים/.test(q)) { hit('reading twice'); const m = meets(P, nums(q)[0]); if (m.length !== 2 || m.some(isNaN)) fail(g, lv, 'not exactly twice', ex); return Math.max(...m); }
    if (/^במשך כמה/.test(q)) { hit('reading long'); const y = nums(q)[0], m = meets(P, y); if (m.length !== 2 || m.some(isNaN) || line(P, (m[0] + m[1]) / 2) <= y) fail(g, lv, 'not one stretch above', ex); return Math.abs(m[1] - m[0]); }
    if (/^(בכמה|כמה ליטרים (נוספו|יצאו))/.test(q)) { hit('reading diff'); const [a, b] = nums(q), d = line(P, b) - line(P, a); if (!(d > 0 ? UPW : DOWN).test(q)) fail(g, lv, 'the question says the wrong direction', ex); return Math.abs(d); }
    if (/(הגבוהה|הגדול) ביותר|הכי/.test(q)) { const when = /^(באיזו שעה|אחרי כמה)/.test(q); hit('reading ' + (when ? 'topAt' : 'top')); if (when && ys.filter(y => y === top).length !== 1) fail(g, lv, 'more than one top', ex); return when ? P[ys.indexOf(top)][0] : top; }
    if (/^(באיזו שעה|אחרי כמה)/.test(q)) { hit('reading when'); const m = meets(P, nums(q)[0]); if (m.length !== 1 || isNaN(m[0])) fail(g, lv, 'more than one time', ex); return m[0]; }
    hit('reading at');
    return line(P, time(q));
  }
  if (g === 'story') {
    const R = readPlane(ex.visual), P = R.polys[0].pts, d = dirs(P);
    if (!eqP(P[0], [0, 0]) || !eqP(P[P.length - 1], [40, 0])) fail(g, lv, 'the walk does not start and end at home', ex);
    if (/בכל דקה בחלק/.test(q)) { hit('story rate'); const k = R.parts.find(t => t.name === q.match(/בחלק ([א-ה])/)[1]).k; return Math.abs((P[k + 1][1] - P[k][1]) / (P[k + 1][0] - P[k][0])); }
    if (d.join() !== '1,0,-1') fail(g, lv, 'not there, stay and back', ex);
    if (/הדרך חזרה/.test(q)) { hit('story back'); return P[3][0] - P[2][0]; }
    if (/בסך הכול/.test(q)) { hit('story total'); return 2 * P[1][1]; }
    hit('story still');
    return P[2][0] - P[1][0];
  }
  if (/^מה המרחק/.test(p)) { hit(g + ' dist'); const [a, b] = readPts(p), d = [a[0] - b[0], a[1] - b[1]]; if (d[0] && d[1]) fail(g, lv, 'not in one line', ex); if (ex.visual) { const R = readPlane(ex.visual); if (!eqP([R.by('A').x, R.by('A').y], a) || !eqP([R.by('B').x, R.by('B').y], b)) fail(g, lv, 'the points are not in the picture', ex); } return Math.abs(d[0] + d[1]); }
  if (/^פונקציה לוקחת/.test(p)) {
    const a = +p.match(/כופלת אותו ב־\$(\d+)\$/)[1], b = +(p.match(/מוסיפה \$(\d+)\$/) || [0, 0])[1] - +(p.match(/מחסרת \$(\d+)\$/) || [0, 0])[1], last = n[n.length - 1];
    if (/איזה מספר הכניסו\?$/.test(p)) { hit('func machine back'); return (last - b) / a; }
    if (!/מכניסים \$\d+\$\. איזה מספר יוצא\?$/.test(p)) throw new Error('what is asked about the machine? ' + p);
    hit('func machine');
    return a * last + b;
  }
  if (/לא מתארת פונקציה/.test(p)) { hit('func dup'); const r = readRows(ex.visual), l = [...new Set(r.map(c => c[0]))].filter(x => new Set(r.filter(c => c[0] === x).map(c => c[1])).size > 1); if (l.length !== 1) fail(g, lv, 'not exactly one such x', ex); return l[0]; }
  const e = eqs(p)[0], solve = y => { const b = eqAt(e, 0), a = eqAt(e, 1) - b; return (y - b) / a; };
  if (/\(\?, /.test(p)) { hit(g + ' missing x'); return solve(+p.match(/\(\?, (-?\d+)\)/)[1]); }
  if (/, \?\)/.test(p)) { hit(g + ' missing y'); return eqAt(e, +p.match(/\((-?\d+), \?\)/)[1]); }
  if (/איזה \$x\$ מתאים/.test(p)) { hit(g + ' back'); return solve(n[n.length - 1]); }
  if (/מה הערך של \$y\$/.test(p)) { hit(g + ' value'); return eqAt(e, n[n.length - 1]); }
  throw new Error('a number question that the test does not know: ' + p);
}

/* ---------- תשובות לבחירה ---------- */
// איזו צורה מתאימה לכל סיפור. נכתב כאן בנפרד, לפי קריאה של הסיפור: 1 עולה, 0 לא משתנה, -1 יורד
const TALES = [
  [/לגן המשחקים, .* שם /, '1,0,-1'], [/תיבת הדואר, ומיד/, '1,-1'], [/בבית, ואחר כך (יצא|יצאה) לדרך/, '0,1'], [/מבית הספר (ונשאר|ונשארה) בבית/, '-1,0'], [/על ספסל, ואחר כך .* להתרחק/, '1,0,1'], [/ובדרך (עצר|עצרה) לנוח/, '-1,0,-1'],
  [/^מילאו את האמבטיה, התרחצו, ואחר כך הוציאו/, '1,0,-1'], [/^מילאו את האמבטיה, ואז סגרו/, '1,0'], [/^מילאו את האמבטיה, ומיד הוציאו/, '1,-1'], [/^האמבטיה הייתה מלאה, ורק אחרי/, '0,-1'], [/^פתחו את הברז, סגרו אותו לכמה דקות, ואז המשיכו/, '1,0,1'], [/^הוציאו את כל המים, חיכו קצת, ואז מילאו/, '-1,0,1'],
  [/כמעט נגמרה, ומיד חיברו/, '-1,1'], [/^השתמשו בטלפון, כיבו אותו לכמה שעות, ואז חיברו/, '-1,0,1'], [/^הטעינו .* והשאירו אותו מחובר למטען/, '1,0'], [/^הטעינו את הטלפון, ואז השתמשו/, '1,-1'], [/^הטעינו את הטלפון, השאירו אותו מלא במטען, ואחר כך/, '1,0,-1'], [/^השתמשו בטלפון, כיבו אותו לכמה שעות, ואחר כך השתמשו/, '-1,0,-1'],
  [/עצרה בקומה אחת, והמשיכה לעלות/, '1,0,1'], [/עלתה לקומה האחרונה, עמדה שם, וירדה/, '1,0,-1'], [/עצרה בקומה אחת, והמשיכה לרדת/, '-1,0,-1'], [/ירדה לקומת הכניסה, עמדה שם, ועלתה/, '-1,0,1'], [/עמדה בקומת הכניסה, ואז עלתה/, '0,1'], [/עמדה בקומה האחרונה, ואז ירדה/, '0,-1'],
];
const tale = s => { const l = TALES.filter(([r]) => r.test(s)); if (l.length !== 1) throw new Error(`${l.length} shapes for the story: ${s}`); return l[0][1]; };
const TOPIC = [[/^(המעלית)/, 'lift'], [/אמבטיה|הברז|המים/, 'bath'], [/הטלפון|בטלפון/, 'phone'], [/./, 'home']], topic = s => TOPIC.find(([r]) => r.test(s))[1];
const bareDirs = svg => dirs([...svg.matchAll(/<polyline class="pl-line" points="([^"]+)"/g)][0][1].split(' ').map(q => q.split(',').map(Number)).map(([a, b]) => [a, -b])).join();
// גרף בלי מספרים: האם יש קו אנכי שפוגש אותו ביותר מנקודה אחת
const isFunc = svg => { const pts = [...svg.matchAll(/<polyline class="pl-line" points="([^"]+)"/g)][0][1].split(' ').map(q => q.split(',').map(Number)), d = pts.slice(1).map((p, i) => p[0] - pts[i][0]); return d.every(v => v > 0.01) || d.every(v => v < -0.01); };
const FUNCS = [/חודש הלידה שלו/, /מספר האותיות שלה/, /^לכל מוצר .* המחיר שלו/, /המספר הגדול ממנו ב־/, /מספר העמודים שלו/, /הגובה שלו היום/], NOT = [/הילדים בכיתה שנולדו בו/, /המילים שזה האורך שלהן/, /המוצרים בחנות שזה המחיר/, /כל המספרים הגדולים ממנו/, /החברים שלו/, /המילים שמתחילות בה/];

function choice(g, lv, ex) {
  if (!checkChoiceList(g, lv, ex)) return;
  const C = ex.choices, k = ex.correct, p = ex.prompt, q = ask(ex), bad = why => fail(g, lv, `${why}: ${ex.choiceSvg ? '' : C.join(' / ')} (${k})`, ex);
  const pickOne = (name, list) => { hit(`${g} ${name}`); if (!list[k] || list.filter(Boolean).length !== 1) bad(name); };
  const pt = s => readPts(s)[0];
  if (/^איזו נקודה היא/.test(p)) { const [t] = readPts(p), R = readPlane(ex.visual); return pickOne('which', C.map(n => { const a = R.by(n); return eqP([a.x, a.y], t); })); }
  if (/מהנקודות נמצאת על ציר/.test(p)) { const ax = p.match(/ציר ה־\$([xy])\$/)[1]; return pickOne('axis', C.map(s => (ax === 'x' ? pt(s)[1] === 0 : pt(s)[0] === 0))); }
  if (/על קו ישר אחד/.test(p)) { const [a, b, c] = readPts(p), on = t => close((b[0] - a[0]) * (t[1] - a[1]), (b[1] - a[1]) * (t[0] - a[0])); if (!on(c)) bad('the three points are not on one line'); return pickOne('line', C.map(s => on(pt(s)))); }
  const quad = ([x, y]) => (x > 0 ? (y > 0 ? 'הראשון' : 'הרביעי') : y > 0 ? 'השני' : 'השלישי'), signs = { 'הראשון': [1, 1], 'השני': [-1, 1], 'השלישי': [-1, -1], 'הרביעי': [1, -1] };
  const said = s => (/שתי הקואורדינטות חיוביות/.test(s) ? [1, 1] : /שתי הקואורדינטות שליליות/.test(s) ? [-1, -1] : ['x', 'y'].map(v => { const m = s.match(new RegExp(`\\$${v}\\$ (חיובי|שלילי)`)); if (!m) throw new Error('no sign: ' + s); return m[1] === 'חיובי' ? 1 : -1; }));
  if (/^באיזה רביע נמצאת הנקודה/.test(p)) { const [t] = readPts(p); if (!t[0] || !t[1]) bad('a point on an axis'); return pickOne('quad', C.map(s => s.endsWith(quad(t)))); }
  if (/^איזו נקודה נמצאת ברביע/.test(p)) return pickOne('inQuad', C.map(s => p.includes(`ברביע ${quad(pt(s))}?`)));
  if (/^איפה נמצאת הנקודה/.test(p)) { const [[x, y]] = readPts(p); return pickOne('where', C.map(s => (x ? s.includes('ציר ה־$x$') && s.includes(x > 0 ? 'מימין' : 'משמאל') : s.includes('ציר ה־$y$') && s.includes(y > 0 ? 'מעל' : 'מתחת')))); }
  if (/^בנקודה \$A\$/.test(p)) { const [x, y] = said(p); return pickOne('signs', C.map(s => s.endsWith(quad([x, y])))); }
  if (/מה אפשר לומר על הקואורדינטות שלה\?$/.test(p)) { const w = signs[p.match(/ברביע (\S+?)\./)[1]]; return pickOne('signs', C.map(s => said(s).join() === w.join())); }
  if (/מה אומרת הנקודה/.test(p)) { const [[x, y]] = readPts(q), R = readPlane(ex.visual), P = R.polys[0].pts; if (!close(line(P, x), y)) bad('the point is not on the graph'); return pickOne('say', C.map(s => time(s) === x && nums(s).pop() === y)); }
  if (/^מה קורה/.test(q)) {
    const P = readPlane(ex.visual).polys[0].pts, [a, b] = nums(q), i = P.findIndex(r => r[0] === a);
    if (i < 0 || !P[i + 1] || P[i + 1][0] !== b) bad('not one part of the graph');
    const d = Math.sign(P[i + 1][1] - P[i][1]);
    return pickOne('trend', C.map(s => (/לא משתנה/.test(s) ? 0 : /עולה|גדל/.test(s) ? 1 : -1) === d));
  }
  if (/באיזה חלק/.test(q)) {
    const R = readPlane(ex.visual), P = R.polys[0].pts, d = dirs(P), m = P.slice(1).map((r, i) => Math.abs((r[1] - P[i][1]) / (r[0] - P[i][0])));
    if (R.parts.length !== d.length || R.parts.some((t, i) => t.name !== HE[i] || t.k !== i)) bad('the letters are not next to their parts: ' + JSON.stringify(R.parts));
    if (C.length !== d.length) bad('a part is missing from the choices');
    if (/הכי מהר/.test(q)) return pickOne('fast', m.map(v => close(v, Math.max(...m))));
    const w = /לא משתנה|במקום אחד/.test(q) ? 0 : /עולה|גדל|התרחק/.test(q) ? 1 : /יורד|קטן|התקרב/.test(q) ? -1 : NaN;
    return pickOne('part', d.map(v => v === w));
  }
  if (/^איזה סיפור מתאים/.test(p)) { const w = bareDirs(ex.visual); if (new Set(C.map(topic)).size !== 1) bad('stories about different things'); return pickOne('tell', C.map(s => tale(s) === w)); }
  if (/מתאים לסיפור/.test(p)) { const w = tale(p.split('\n')[0]); return pickOne('shape', C.map(s => bareDirs(s) === w)); }
  if (/מתאימה לכל השורות/.test(p)) { const r = readRows(ex.visual); return pickOne('fit', C.map(e => r.every(([x, y]) => close(eqAt(e, x), y)))); }
  if (/בשורה אחת יש טעות/.test(p)) { const r = readRows(ex.visual), e = eqs(p)[0]; return pickOne('wrong', C.map(s => { const x = +s.split('=')[1], [, y] = r.find(c => c[0] === x); return !close(eqAt(e, x), y); })); }
  if (/^איזה גרף מתאים למשוואה/.test(p)) { const e = eqs(p)[0], b = eqAt(e, 0), m = eqAt(e, 1) - b; return pickOne('match', C.map(s => { const l = readPlane(s).lines[0]; return close(l.m, m) && close(l.b, b); })); }
  if (/^איזו נקודה נמצאת על הגרף/.test(p)) { const e = eqs(p)[0]; return pickOne('on', C.map(s => close(eqAt(e, pt(s)[0]), pt(s)[1]))); }
  if (/לא במקום/.test(p)) { const e = eqs(p)[0], R = readPlane(ex.visual); return pickOne('odd', C.map(n => { const a = R.by(n); return !close(eqAt(e, a.x), a.y); })); }
  if (/מתארת פונקציה\?$|האם זו פונקציה/.test(p)) {
    let r;
    if (/<table/.test(ex.visual)) r = readRows(ex.visual); else { // החצים: כל חץ מחבר את המספר הקרוב להתחלה שלו למספר הקרוב לסוף שלו
      const t = [...ex.visual.matchAll(/<text class="fn-n" x="([\d.]+)" y="([\d.]+)"[^>]*>(\d+)</g)].map(m => [+m[1], +m[2] - 6, +m[3]]), near = (x, y) => t.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a));
      r = [...ex.visual.matchAll(/<line class="fn-arr[^"]*" x1="([\d.]+)" y1="([\d.]+)"[^>]*\/><path class="fn-head[^"]*" d="M([\d.]+),([\d.]+)/g)].map(m => [near(+m[1], +m[2])[2], near(+m[3], +m[4])[2]]);
      if (r.length < 4) bad('arrows');
    }
    const f = r.every(a => r.every(b => a[0] !== b[0] || a[1] === b[1])), h = r.some((a, i) => r.some((b, j) => i < j && a[1] === b[1] && a[0] !== b[0]));
    seen[`func ${f ? 'yes' : 'no'}${f && h ? ' (y repeats)' : ''}`] = 1 + (seen[`func ${f ? 'yes' : 'no'}${f && h ? ' (y repeats)' : ''}`] || 0);
    if (C.length !== 3 || !/^כן, לכל \$x\$/.test(C[0]) || !/^לא, יש \$x\$ שיש לו שני/.test(C[1]) || !/^לא, יש \$y\$ שמתאים לשני/.test(C[2]) || k !== (f ? 0 : 1)) bad('function or not');
    return;
  }
  if (/איזה זוג אפשר להוסיף/.test(p)) { const r = readRows(ex.visual); return pickOne('add', C.map(s => { const [x, y] = pt(s); return r.every(c => c[0] !== x || c[1] === y); })); }
  if (/^איזו התאמה היא פונקציה/.test(p)) { if (C.some(s => FUNCS.filter(r => r.test(s)).length + NOT.filter(r => r.test(s)).length !== 1)) bad('a sentence that the test does not know'); return pickOne('words', C.map(s => FUNCS.some(r => r.test(s)))); }
  if (/מהקווים הוא/.test(p)) { const no = /הוא לא גרף/.test(p); return pickOne(no ? 'not a graph' : 'graph', C.map(s => isFunc(s) !== no)); }
  throw new Error('a choice question that the test does not know: ' + p);
}

/* ---------- משוואה שכותבים לפי סיפור, לפי כלל או לפי טבלה ---------- */
function expression(g, lv, ex) {
  const p = ex.prompt;
  if (ex.visual) { hit(g + ' write'); const r = readRows(ex.visual), [a, b] = r, m = (b[1] - a[1]) / (b[0] - a[0]), f = x => a[1] + m * (x - a[0]); if (!r.every(([x, y]) => close(f(x), y))) fail(g, lv, 'the table is not a line', ex); return checkLineExpr(g, lv, ex, f); }
  const n = nums(p);
  if (/^פונקציה לוקחת/.test(p)) { hit('func write'); return checkLineExpr(g, lv, ex, x => n[0] * x + (/מוסיפה/.test(p) ? n[1] : -n[1])); }
  hit(g + ' story'); // [מה שבהתחלה, כמה בכל פעם]
  if (n.length !== 2) fail(g, lv, 'not two numbers in the story', ex);
  const down = /מתקצר|כל כניסה עולה/.test(p);
  checkLineExpr(g, lv, ex, x => n[0] + (down ? -1 : 1) * n[1] * x);
  if (down && n[0] - n[1] * 3 <= 0) fail(g, lv, 'the story runs out too fast', ex);
}

run({ GEN, TEST_PLAN, UNIT }, (g, lv, ex) => {
  checkNumbers(g, lv, ex, m => /^y = |x/.test(m));
  for (const w of outSlips(ex.solution)) fail(g, lv, w, ex);
  if (ex.kind === 'choice') return choice(g, lv, ex);
  if (ex.grid) return checkGridQ(g, lv, ex, gridAnswer(g, lv, ex), plane);
  if (ex.boxes) return checkBoxesQ(g, lv, ex, boxAnswer(g, lv, ex));
  if (ex.expr) return expression(g, lv, ex);
  const want = number(g, lv, ex);
  checkNumber(g, lv, ex, { whole: true });
  if (!close(want, ex.answer.valueOf())) fail(g, lv, `answer ${ex.answer.toText()}, expected ${want}`, ex);
}, {
  types: ex => (ex.kind === 'choice' ? (ex.choiceSvg ? 'pictures' : 'choice') : ex.grid ? 'grid' : ex.boxes ? 'boxes' : ex.expr ? 'expression' : 'number'), variety: 30,
  // שורות עם אותיות בהסברים: משוואות של ישרים. בודקים שהשורות שאחריהן מתאימות להן
  line: m => /^(y|f\(x\)) = /.test(m) || letters(m.replace(/=/g, '+')).join() === 'x',
});

/* ---------- ההסברים: הטבלאות והציורים מתאימים למשוואות שלידם ---------- */
let bad = 0;
const no = m => { bad++; console.log('FAIL lesson: ' + m); };
for (const s of UNIT.steps) {
  let e = null;
  for (const w of outSlips(s.lesson)) no(`${s.title}: ${w}`);
  for (const b of s.lesson) {
    if (b.m && /^y = .*x/.test(b.m)) e = b.m;
    if (b.h) e = /ממשוואה|מביטוי|טבלה/.test(b.h) ? e : null;
    if (b.svg && /<table/.test(b.svg) && e) {
      // x ו־y, ולפעמים גם החישוב ביניהם: "2 · (−1) + 3"
      const cells = [...b.svg.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map(r => [...r[1].matchAll(/<td>(.*?)<\/td>/gs)].map(c => c[1].replace(/<[^>]+>/g, '').replace(/\u2212/g, '-').replace(/·/g, '*'))).filter(r => r.length);
      if (!cells.length) no(`${s.title}: an empty table`);
      for (const r of cells) {
        const x = +r[0], y = +r[r.length - 1];
        if (!close(eqAt(e, x), y)) no(`${s.title}: the row ${x}, ${y} does not fit ${e}`);
        if (r.length > 2 && !(close(ev(r[1]), y) && r[1].includes(x < 0 ? `(${x})` : `${x}`))) no(`${s.title}: the calculation ${r[1]} does not fit x = ${x}, y = ${y}`);
      }
    }
    // טבלה של סיפור: מספר, החישוב והמחיר
    if (b.table && b.table.rows[0].length === 3 && b.table.rows.every(r => r.every(c => /^\$[^$א-ת]*\$$/.test(c)))) for (const r of b.table.rows.map(q => q.map(c => c.replace(/\$/g, '')))) if (!close(ev(r[1]), +r[2]) || !r[1].endsWith(`* ${r[0]}`)) no(`${s.title}: the row ${r.join(' | ')} is wrong`);
    if (b.svg && /class="pl-g"/.test(b.svg)) {
      const R = readPlane(b.svg);
      for (const p of R.points) if (p.tag && /\(/.test(p.tag) && !eqP(readPts(p.tag)[0], [p.x, p.y])) no(`${s.title}: ${p.tag} is drawn at ${p.x}, ${p.y}`);
      if (e && R.lines.length === 1 && !(close(R.lines[0].b, eqAt(e, 0)) && close(R.lines[0].m, eqAt(e, 1) - eqAt(e, 0)))) no(`${s.title}: the line does not fit ${e}`);
      if (e && R.lines.length) for (const p of R.points) if (!close(eqAt(e, p.x), p.y)) no(`${s.title}: a point that is not on ${e}`);
    }
  }
}
const WANT = ['points mark', 'points rect', 'quads mirror', 'plot plot', 'plot compute', 'points read', 'points move', 'points back', 'quads back', 'table fill', 'plot readTable', 'reading at', 'reading top', 'reading topAt', 'reading when', 'reading diff', 'reading long', 'reading twice', 'reading meet', 'reading gap', 'reading say', 'story trend', 'story part', 'story fast', 'story rate', 'story back', 'story total', 'story still', 'story tell', 'story shape', 'points dist', 'quads dist', 'func machine', 'func machine back', 'func dup', 'func add', 'func words', 'func graph', 'func not a graph', 'func write', 'func yes', 'func no', 'func yes (y repeats)', 'table back', 'table value', 'table fit', 'table wrong', 'table write', 'table story', 'plot missing x', 'plot missing y', 'plot match', 'plot on', 'plot odd', 'points which', 'points axis', 'points line', 'quads which', 'quads quad', 'quads inQuad', 'quads where', 'quads signs'];
if (N >= 200 && !only) for (const w of WANT) if (!seen[w]) no('no such question was checked: ' + w);
if (process.argv.includes('stats')) console.table(seen);
finish(bad);
