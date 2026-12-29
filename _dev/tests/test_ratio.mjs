// בדיקה אוטומטית של היחידה "יחס וקנה מידה". התשובות מחושבות כאן מחדש, רק לפי מה שכתוב בשאלה ומה שרואים בציור.
// חוץ מהתשובה נבדקים גם הציורים (סופרים בהם, וקוראים את החצים, הפסים, המשבצות והסרגל), היחידות, וההסברים לטעויות נפוצות.
import { GEN, TEST_PLAN, UNIT } from '../../ratio.js';
import { checkAnswer } from '../../exercises.js';
import { N, only, run, finish, fail, ev, close, mathParts, strings, checkNumbers, checkNumber, checkChoiceList, checkBoxesQ } from './lib_check.mjs';

const seen = {}; // כמה פעמים נבדק כל סוג של שאלה
const hit = k => { seen[k] = (seen[k] || 0) + 1; };
const no = s => { if (!/^[\d.,]+$/.test(s)) throw new Error('not a number: ' + s); return +s.replace(/,/g, ''); };
const sum = l => l.reduce((a, b) => a + b, 0), gcd = (a, b) => (b ? gcd(b, a % b) : a);
const low = l => { const k = [1, 10, 100, 1000].find(m => l.every(v => close(v * m, Math.round(v * m)))), z = l.map(v => Math.round(v * k)), d = z.reduce(gcd); return z.map(v => v / d); };
const same = (a, b) => a.length === b.length && a.every((v, i) => close(v * b[0], b[i] * a[0]));
const rat = s => s.split(' : ').map(no);
const ratios = s => mathParts(s).filter(m => /^[\d.,]+( : [\d.,]+)+$/.test(m)).map(rat);
const must = (v, what) => { if (v == null || Number.isNaN(v)) throw new Error('cannot find ' + what); return v; };

/* ---------- מילים ---------- */
const ONE = { 'בן אחד': 'בנים', 'בת אחת': 'בנות', 'סוס אחד': 'סוסים', 'כלב אחד': 'כלבים', 'תפוח אחד': 'תפוחים', 'אגס אחד': 'אגסים', 'ורד אחד': 'ורדים', 'צבעוני אחד': 'צבעונים', 'סוכרייה אדומה אחת': 'סוכריות אדומות', 'סוכרייה ירוקה אחת': 'סוכריות ירוקות', 'חרוז כחול אחד': 'חרוזים כחולים', 'חרוז לבן אחד': 'חרוזים לבנים', 'חרוז ירוק אחד': 'חרוזים ירוקים',
  'עיפרון אחד': 'עפרונות', 'עט אחד': 'עטים', 'דג כתום אחד': 'דגים כתומים', 'דג כסוף אחד': 'דגים כסופים', 'עוגיית שוקולד אחת': 'עוגיות שוקולד', 'עוגיית שומשום אחת': 'עוגיות שומשום', 'מכונית אחת': 'מכוניות', 'אופנוע אחד': 'אופנועים', 'עץ תפוז אחד': 'עצי תפוז', 'עץ לימון אחד': 'עצי לימון', 'עיגול אחד': 'עיגולים', 'ריבוע אחד': 'ריבועים', 'משולש אחד': 'משולשים',
  'תפוז אחד': 'תפוזים', 'כדור אדום אחד': 'כדורים אדומים', 'כדור כחול אחד': 'כדורים כחולים', 'כדור צהוב אחד': 'כדורים צהובים', 'כבשה אחת': 'כבשים', 'תרנגולת אחת': 'תרנגולות', 'פרה אחת': 'פרות', 'נרקיס אחד': 'נרקיסים', 'ספר מתח אחד': 'ספרי מתח', 'ספר מדע אחד': 'ספרי מדע', 'ספר שירים אחד': 'ספרי שירים', 'מדריך אחד': 'מדריכים', 'שולחן אחד': 'שולחנות', 'עץ אחד': 'עצים', 'מורה אחד': 'מורים' };
const bare = s => s.trim().split(' ').map(w => w.replace(/^ה(?=[א-ת]{2})/, '').replace(/^וו/, 'ו')).join(' '); // "הסוכריות האדומות" ← "סוכריות אדומות"
// "$3$ בנים ובת אחת" ← בנים: 3, בנות: 1
function counts(s) {
  const out = new Map();
  for (const m of s.matchAll(/\$([\d.,]+)\$ ([א-ת״]+(?: [א-ת״]+)*?)(?=,| ו־\$| ו[א-ת]|[.:?]|$)/g)) out.set(m[2], no(m[1]));
  for (const [one, many] of Object.entries(ONE)) if (new RegExp(`(^|[ ו])${one}(?![א-ת])`).test(s)) out.set(many, 1);
  return out;
}
// הכמויות שהיחס ביניהן, לפי הסדר: "היחס בין מספר הבנים למספר הבנות" ← ["הבנים", "הבנות"]
function nouns(s) {
  const t = s.match(/היחס(?: המצומצם)? בין (?:מספר|כמות) (.+?), (?:מספר|כמות) (.+?) ו(?:מספר|כמות) (.+?)(?= הוא| שבציור|[.,]|$)/) || s.match(/היחס(?: המצומצם)? בין (?:מספר|כמות) (.+?) ל(?:מספר|כמות) (.+?)(?= הוא| שבציור|[.,]|$)/);
  return t && t.slice(1);
}
const asked = p => nouns(must(p.split('כתבו את ')[1], 'what to write')); // של מי היחס שצריך לכתוב
const worth = (C, x) => (/^כל /.test(x) ? sum([...C.values()]) : must(C.get(bare(x)), x)); // כמה יש מזה. "כל הילדים": ביחד

/* ---------- אורכים ---------- */
const MMS = { 'מ״מ': 1, 'ס״מ': 10, 'מטר': 1000, 'מטרים': 1000, 'ק״מ': 1e6 };
const LEN = /(?:\$([\d.,]+)\$ )?(מטרים|מטר|ק״מ|ס״מ|מ״מ)(?: (אחד))?/;
function mm(s) { const m = must(String(s).match(LEN), 'a length in ' + s); if (!m[1] && !m[3]) throw new Error('no number: ' + s); return (m[1] ? no(m[1]) : 1) * MMS[m[2]]; }
const lens = s => [...s.matchAll(/\$[\d.,]+\$ (?:מטרים|מטר|ק״מ|ס״מ|מ״מ)|(?:מטר|ק״מ|ס״מ|מ״מ) אחד/g)].map(m => mm(m[0]));

/* ---------- קריאה של ציורים ---------- */
const texts = svg => [...svg.matchAll(/<text class="([^"]+)" x="([-\d.]+)" y="([-\d.]+)"[^>]*>(.*?)<\/text>/g)].map(m => ({ cls: m[1], x: +m[2], y: +m[3], s: m[4].replace(/<[^>]*>/g, '').replace(/[\u200f\u200e]/g, '').trim() }));
const rects = svg => [...svg.matchAll(/<rect class="([^"]+)" x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => ({ cls: m[1], x: +m[2], y: +m[3], w: +m[4], h: +m[5] }));
const NAMES = ['עיגולים', 'ריבועים', 'משולשים'];
function shapesOf(svg) { // כל צורה, והמקום שלה
  return [...[...svg.matchAll(/<circle class="fp-on fp-sec" cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => ({ k: 0, x: +m[1], y: +m[2] })), ...rects(svg).filter(r => r.cls === 'fp-on2 fp-sec').map(r => ({ k: 1, x: r.x + r.w / 2, y: r.y + r.h / 2 })),
    ...[...svg.matchAll(/<path class="fp-off fp-sec" d="M([\d.]+),([\d.]+) L([\d.]+),([\d.]+)/g)].map(m => ({ k: 2, x: +m[1], y: (+m[2] + +m[4]) / 2 }))];
}
const inPic = svg => { const l = shapesOf(svg); return new Map(NAMES.map((n, k) => [n, l.filter(s => s.k === k).length])); };
function groupsOf(svg) { // כמה יש מכל צורה בקבוצה אחת. כל הקבוצות צריכות להיות אותו דבר
  const S = shapesOf(svg), G = rects(svg).filter(r => r.cls === 'fp-grp').map(r => S.filter(s => s.x > r.x && s.x < r.x + r.w && s.y > r.y && s.y < r.y + r.h)), c = G.map(l => NAMES.map((_, k) => l.filter(s => s.k === k).length));
  if (sum(c.map(sum)) !== S.length || c.some(l => l.join() !== c[0].join())) throw new Error('the groups are not equal');
  return { n: G.length, one: c[0] };
}
// יחס ומתחתיו אותו יחס: כל השורות, ומה שכתוב ליד החצים
function ladderSlips(svg) {
  if (!/class="nl-alab/.test(svg) || !/width="74"/.test(svg)) return null;
  const T = texts(svg), B = rects(svg).filter(r => r.w === 74), ys = [...new Set(B.map(b => b.y))].sort((a, b) => a - b), xs = [...new Set(B.map(b => b.x))].sort((a, b) => a - b), at = (x, y, w, h) => T.filter(t => t.x > x && t.x < x + w && t.y > y && t.y < y + h);
  const rows = ys.map(y => xs.map(x => { const c = at(x, y, 74, 38); if (c.length !== 1) throw new Error('a box without one number'); return c[0].s === '?' ? '?' : no(c[0].s); })), out = [];
  rows.slice(1).forEach((r, i) => xs.forEach((x, j) => {
    const op = at(x, ys[i] + 38, 116, 44).filter(t => /^nl-alab/.test(t.cls)), m = op.length === 1 && op[0].s.match(/^(כפול|חלקי) ([\d.,]+)$/); if (!m) return out.push('an arrow without a label');
    if (rows[i][j] !== '?' && r[j] !== '?' && !close(m[1] === 'כפול' ? rows[i][j] * no(m[2]) : rows[i][j] / no(m[2]), r[j])) out.push(`${rows[i][j]} ${m[0]} is not ${r[j]}`);
  }));
  if (ys.some(y => T.filter(t => t.s === ':' && t.y > y && t.y < y + 38).length !== xs.length - 1)) out.push('missing : in a row');
  return { out, rows, names: T.filter(t => t.cls === 'fp-lab fp-rtl').sort((a, b) => a.x - b.x).map(t => t.s) };
}
// פס של חלקים שווים: כמה חלקים מכל סוג, מה כתוב בכל חלק, והשמות, הסכומים וכל הפס
function readBar(svg) {
  const R = rects(svg).filter(r => r.h === 38 && / fp-sec$/.test(r.cls)).sort((a, b) => a.x - b.x); if (!R.length || shapesOf(svg).length) return null;
  const T = texts(svg), kinds = [...new Set(R.map(r => r.cls))], n = kinds.map(c => R.filter(r => r.cls === c).length), put = T.filter(t => t.cls === 'fn-n').map(t => t.s), y = R[0].y;
  if (R.some((r, i) => i && Math.abs(r.x - R[i - 1].x - r.w) > 0.3) || kinds.some((c, k) => R.slice(sum(n.slice(0, k)), sum(n.slice(0, k + 1))).some(r => r.cls !== c))) throw new Error('the parts of the bar are not in order');
  if (new Set(put).size > 1 || (put.length && put.length !== R.length)) throw new Error('not every part has the same number');
  const below = T.filter(t => t.y > y + 38).sort((a, b) => a.x - b.x), top = T.filter(t => t.y < y);
  return { n, put: put.length ? no(put[0]) : null, names: below.filter(t => /^fp-lab/.test(t.cls)).map(t => t.s), sums: below.filter(t => /^fn-n/.test(t.cls)).map(t => t.s), all: top[0] && top[0].s };
}
function readPlan(svg) { // כמה משבצות לאורך ולרוחב
  const r = rects(svg).find(q => q.cls === 'ex-a'); if (!r || !/class="pl-g"/.test(svg)) return null;
  const xs = [...svg.matchAll(/class="pl-g" d="M([\d.]+),[\d.]+ V/g)].map(m => +m[1]), ys = [...svg.matchAll(/class="pl-g" d="M[\d.]+,([\d.]+) H/g)].map(m => +m[1]), on = (l, v) => l.some(q => Math.abs(q - v) < 0.01), C = xs[1] - xs[0];
  if (!on(xs, r.x) || !on(xs, r.x + r.w) || !on(ys, r.y) || !on(ys, r.y + r.h) || Math.abs(ys[1] - ys[0] - C) > 0.01) throw new Error('the plan is not on the grid lines');
  const T = texts(svg).filter(t => t.cls === 'pl-ltag he');
  return { w: Math.round(r.w / C), h: Math.round(r.h / C), top: (T.find(t => t.y < r.y) || {}).s, side: (T.find(t => t.x > r.x + r.w) || {}).s };
}
function readMap(svg) { // מה שקוראים בסרגל ליד כפר ב
  if (!/כפר ב/.test(svg)) return null;
  const T = texts(svg), N1 = T.filter(t => t.cls === 'fp-lab' && /^\d+$/.test(t.s)), a = N1[0], b = N1[N1.length - 1], f = x => +a.s + ((x - a.x) * (+b.s - +a.s)) / (b.x - a.x), P = [...svg.matchAll(/<circle class="pl-pt" cx="([\d.]+)"/g)].map(m => f(+m[1]));
  if (N1.some(t => Math.abs(f(t.x) - +t.s) > 0.02)) throw new Error('the ruler is not even');
  if (Math.abs(P[0]) > 0.02 || T.find(t => t.s === 'כפר א').x > T.find(t => t.s === 'כפר ב').x) throw new Error('village A is not at 0');
  return Math.round(P[1] * 2) / 2;
}
function readPair(svg) { // אותו דבר בציור ובמציאות: מה כתוב ליד כל אחד מהם
  const T = texts(svg), h = ['בציור', 'במציאות'].map(s => T.find(t => t.s === s)); if (!h[0] || !h[1]) return null;
  const l = T.filter(t => t.cls === 'pl-ltag he').sort((a, b) => a.x - b.x), z = [...svg.matchAll(/scale\(([\d.]+)\)/g)].map(m => +m[1]), len = s => mm(s.replace(/^([\d.,]+) /, '$$$1$ '));
  if (h[0].x > h[1].x || l.length !== 2 || z.length !== 2) throw new Error('a pair in the wrong order');
  return { draw: len(l[0].s), real: len(l[1].s), bigger: z[0] > z[1] };
}

/* ---------- מה התשובה הנכונה ---------- */
// num: מספר. ratio: יחס. table: כמה מספרים. pick: איזו תשובה נכונה (פונקציה שבודקת כל אחת מהתשובות)
const OK = 'אין טעות';
const perSays = s => { const m = s.match(/^על כל (.+) יש (.+)\.$/); return m && [counts(m[1]), counts(m[2])].map(c => [...c][0]); };
const people = p => p.match(/ל־\$(\d+)\$ אנשים/g).map(s => +s.match(/\d+/)[0]);
const hours = p => [...p.matchAll(/בשעתיים|ב־\$(\d+)\$ שעות/g)].map(m => (m[1] ? +m[1] : 2));
const SIZE = { 'האורך של עיפרון': 170, 'האורך של מזלג': 200, 'הגובה של ספר': 240, 'האורך של נעל': 260, 'הגובה של דלת': 2000, 'האורך של כיתה': 8000, 'האורך של מכונית': 4300, 'האורך של בריכת שחייה': 25000, 'הגובה של בניין של $5$ קומות': 16000, 'האורך של נמלה': 5, 'העובי של מטבע': 2, 'האורך של גרגר אורז': 7, 'המרחק בין ירושלים לתל אביב': 6e7, 'האורך של הכינרת': 2.1e7, 'האורך של מסלול לטיול באופניים': 1.5e7 };
const CHECK = {
  ratio(p, ex) {
    let m; const [r] = ratios(p);
    if (/שבציור\.$/.test(p)) { hit('ratio pic'); const c = inPic(ex.visual); return { ratio: asked(p).map(x => worth(c, x)) }; }
    if (/מה אומר היחס הזה\?$/.test(p)) { hit('ratio mean'); const n = nouns(p).map(bare); return { pick: c => { const s = perSays(c); return !!s && s.every(([w, v], i) => w === n[i] && v === r[i]); } }; }
    if (/^באיזה ציור/.test(p)) { hit('ratio which'); const n = nouns(p).map(bare); return { pick: svg => { const c = inPic(svg); return same(n.map(w => c.get(w)), r); } }; }
    if ((m = p.match(/ יש (.+?): (.+?), והשאר (.+?)\. כתבו/))) { hit('ratio rest'); const T = [...counts(m[1]).values()][0], c = counts(m[2]), a = [...c.values()][0]; c.set(m[3], T - a); return { ratio: asked(p).map(x => worth(c, x)) }; }
    if ((m = p.match(/ יש (.+?)\. מספר (.+?) (גדול|קטן) ב־\$(\d+)\$ ממספר (.+?)\. כתבו/))) { hit('ratio more'); const c = counts(m[1]); c.set(bare(m[2]), c.get(bare(m[5])) + (m[3] === 'גדול' ? 1 : -1) * +m[4]); return { ratio: asked(p).map(x => worth(c, x)) }; }
    const c = counts(p.split('. ')[0] + '.');
    if (/האם יש טעות/.test(p)) {
      const want = nouns(p).map(x => worth(c, x)), T = sum([...c.values()]); hit('ratio slip');
      return { pick: s => (r.join() === want.join() ? s.startsWith(OK) : s.includes(`$${want.join(' : ')}$`) && (r[1] === T ? /המספר השני הוא של כל/ : /הסדר התהפך/).test(s)) };
    }
    hit('ratio story');
    return { ratio: asked(p).map(x => worth(c, x)) };
  },
  reduce(p, ex) {
    let m; const [r, s] = ratios(p);
    if (/^צמצמו עד הסוף/.test(p)) { hit('reduce red'); return { ratio: low(r) }; }
    if ((m = p.match(/^בציור יש (.+?), והם מסודרים בקבוצות שוות\. כמה (.+?) יש על כל (.+?)\?$/))) {
      hit('reduce grp'); const G = groupsOf(ex.visual), all = counts(m[1] + '.'), one = new Map(NAMES.map((n, k) => [n, G.one[k]])), [[w, v]] = [...counts(m[3])];
      if ([...all].some(([n, q]) => one.get(n) * G.n !== q) || one.get(w) !== v) fail('reduce', 1, 'the picture does not fit the question', ex);
      return { num: one.get(m[2]) };
    }
    if (/^איזה יחס שווה/.test(p)) { hit('reduce same'); return { pick: c => same(rat(c), r) }; }
    if ((m = p.match(/^איזה מספר חסר\?\n\$(.+?) = (.+?)\$$/))) { hit('reduce miss'); const a = rat(m[1]), b = m[2].split(' : '), j = b.indexOf('?'); return { num: (a[j] * no(b[1 - j])) / a[1 - j] }; }
    if (/^שלושה מהיחסים/.test(p)) { hit('reduce odd'); const l = ex.choices.map(rat); return { pick: c => l.filter(q => same(q, rat(c))).length === 1 }; }
    if (/האם יש טעות/.test(p)) {
      hit('reduce slip'); const [a, b] = r, w = low(r), how = s.join() === w.join() ? /^אין טעות/ : same([s[1], s[0]], r) ? /את הסדר/ : a - s[0] === b - s[1] ? /(חיסר|חיסרה) משני/ : (s[0] === a) !== (s[1] === b) ? /רק מספר אחד/ : null;
      return { pick: c => how.test(c) };
    }
    hit('reduce story'); const c = counts(p.split('. ')[0] + '.');
    return { ratio: low(asked(p).map(x => worth(c, x))) };
  },
  order(p, ex) {
    let m; const [r] = ratios(p), n = nouns(p);
    if (/^בין אילו|בין אילו שני מספרים/.test(p)) { hit('order what'); const c = counts(p.split('. ')[0] + '.'), full = !/המצומצם/.test(p); return { pick: s => { const v = nouns(`היחס ${s}`).map(x => worth(c, x)); return full ? v.join() === r.join() : same(v, r); } }; }
    if (/איזה חלק מכל/.test(p)) {
      hit('order part'); const w = bare(p.match(/איזה חלק מכל .+? (?:הם|הן) (.+?)\? כתבו שבר\.$/)[1]), c = r ? new Map(n.map((x, i) => [bare(x), r[i]])) : counts(p.split('. ')[0] + '.');
      return { num: worth(c, w) / sum([...c.values()]), frac: true };
    }
    if (/האם יש טעות/.test(p)) {
      hit('order slip'); const T = sum(r), said = p.match(/: "(.+?) (?:הם|הן) \$(\{.+?\})\$ מכל/), i = n.indexOf(said[1]), right = `{${r[i]}/${T}}`;
      return { pick: s => (close(ev(said[2]), r[i] / T) ? s.startsWith(OK) : s.includes(`${said[1]} `) && s.includes(right)) };
    }
    const c = r ? new Map() : counts(p.split('. ')[0] + '.');
    if ((m = p.match(/\. (.+?) (?:הם|הן) \$\{(\d+)\/(\d+)\}\$ מכל .+?\. כתבו/))) { hit('order back'); const a = asked(p); if (a[0] !== m[1]) throw new Error('order'); return { ratio: [+m[2], m[3] - m[2]] }; }
    if (!r) { hit('order whole'); return { ratio: asked(p).map(x => worth(c, x)) }; }
    if (/^כל /.test(n[1])) { hit('order fromWhole'); const a = asked(p); if (a[0] !== n[0]) throw new Error('order'); return { ratio: [r[0], r[1] - r[0]] }; }
    n.forEach((x, i) => c.set(bare(x), r[i]));
    hit(/^כל /.test(asked(p)[1]) ? 'order toWhole' : 'order swap');
    const v = asked(p).map(x => worth(c, x));
    return { ratio: /וצמצמו/.test(p) ? low(v) : v };
  },
  missing(p, ex) {
    const [r] = ratios(p), n = nouns(p).map(bare);
    if (/השלימו את הטבלה/.test(p)) {
      hit('missing table'); const c = [];
      for (const row of ex.boxes.rows) { const v = row.map(x => (x == null ? null : no(x.replace(/\$/g, '')))), j = v.indexOf(null); if (j < 0) { if (!same(v, r)) fail('missing', 2, 'a full row with another ratio', ex); } else c.push((r[j] * v[1 - j]) / r[1 - j]); }
      if (ex.boxes.head.some((h, i) => !n[i].endsWith(h))) fail('missing', 2, 'the columns are not in the order of the ratio', ex);
      return { table: c };
    }
    const c = counts(p.split('$. ')[1].split(' כמה ')[0]), [[w, v]] = [...c], i = n.indexOf(w), k = v / r[i], ask = p.match(/כמה (.+?) יש (?:שם|.+? ביחד|[^?]+)\?$/)[1], j = n.indexOf(ask);
    hit(r[0] === 1 && !/שם/.test(p) ? 'missing one' : / ביחד\?$/.test(p) ? 'missing total' : low(r).join() === r.join() ? 'missing pair' : 'missing unred');
    if (/ ביחד\?$/.test(p)) return { num: sum(r) * k };
    if (j < 0 || j === i) throw new Error('who is asked');
    return { num: r[j] * k };
  },
  share(p, ex) {
    let m; const [r] = ratios(p), S = sum(r);
    if ((m = p.match(/^(.+?) ו(.+?) חילקו (ביניהם|ביניהן) \$(\d+)\$ ₪\. היחס בין הסכום שקיבלה? (.+?) לבין הסכום שקיבלה? (.+?) הוא/))) { hit('share two'); if (m[1] !== m[5] || m[2] !== m[6] || ex.boxes.head.join() !== [m[1], m[2]].join()) fail('share', 2, 'names in another order', ex); return { table: r.map(v => (v * m[4]) / S) }; }
    const n = nouns(p).map(bare);
    if ((m = p.match(/כמה (?:.+?) של (.+?) צריך כדי להכין (?:\$([\d,]+)\$ )/))) { hit('share mix'); return { num: (r[must(n.indexOf(m[1]) + 1 || null, m[1]) - 1] * no(m[2])) / S }; }
    if (/האם ייתכן/.test(p)) { hit('share could'); const T = +p.match(/בדיוק \$(\d+)\$/)[1], yes = T % S === 0; return { pick: c => (yes ? /^כן/.test(c) && c.includes(`ב־$${S}$`) : /^לא/.test(c) && c.includes(`לא מתחלק ב־$${S}$`)) }; }
    if (/יכול(ים|ות) להיות/.test(p)) { hit('share could'); return { pick: c => +c % S === 0 }; }
    if ((m = p.match(/\. מספר (.+?) גדול ב־\$(\d+)\$ ממספר (.+?)\. כמה (.+?) יש/))) { hit('share diff'); const i = n.indexOf(bare(m[1])), j = n.indexOf(bare(m[3])), k = +m[2] / (r[i] - r[j]), a = n.indexOf(m[4]); return { num: k * (/ ביחד\?$/.test(p) ? S : r[must(a < 0 ? null : a, m[4])]) }; }
    const T = [...counts(p.split('. ')[0] + '.').values()][0];
    if (/כמה .+? יש בכל חלק\?$/.test(p)) { hit('share one'); const B = readBar(ex.visual); if (B.n.join() !== r.join() || no(B.all.match(/\d+/)[0]) !== T || B.names.some((s, i) => !n[i].endsWith(s))) fail('share', 1, 'the bar does not fit the question', ex); return { num: T / S }; }
    hit('share part'); const ask = p.match(/\. כמה (.+?) יש /)[1];
    return { num: (r[must(n.indexOf(ask) + 1 || null, ask) - 1] * T) / S };
  },
  three(p, ex) {
    const [r] = ratios(p), n = nouns(p);
    if (/שבציור\.$/.test(p)) { hit('three pic'); const c = inPic(ex.visual); return { ratio: asked(p).map(x => worth(c, x)) }; }
    if (/^צמצמו/.test(p)) { hit('three red'); return { ratio: low(r) }; }
    if (r && /כתבו את/.test(p)) { const c = new Map(n.map((x, i) => [bare(x), r[i]])), v = asked(p).map(x => worth(c, x)); hit(v.length === 3 ? 'three turn' : 'three pair'); return { ratio: /וצמצמו/.test(p) ? low(v) : v }; }
    if (r) { hit('three know'); const b = n.map(bare), [[w, v]] = [...counts(p.match(/יש שם (.+?)\. כמה/)[1] + '.')], ask = p.match(/כמה (.+?) יש שם\?$/)[1]; return { num: (r[must(b.indexOf(ask) + 1 || null, ask) - 1] * v) / r[b.indexOf(w)] }; }
    hit('three story'); const c = counts(p.split('. ')[0] + '.'), v = asked(p).map(x => worth(c, x));
    return { ratio: /וצמצמו/.test(p) ? low(v) : v };
  },
  share3(p, ex) {
    let m; const [r] = ratios(p), S = sum(r);
    if (/^ההיקף של משולש/.test(p)) {
      hit('share3 sides'); const T = +p.match(/הוא \$(\d+)\$ ס״מ/)[1], a = r.map(v => (v * T) / S).sort((x, y) => x - y);
      if (a[0] + a[1] <= a[2]) fail('share3', 2, 'no such triangle', ex);
      return { num: /הקצרה\?$/.test(p) ? a[0] : a[2] };
    }
    if ((m = p.match(/^(.+?), (.+?) ו(.+?) חילקו (?:ביניהם|ביניהן) (.+?)\. היחס בין הסכום של (.+?), הסכום של (.+?) והסכום של (.+?) הוא/))) {
      const w = m.slice(1, 4), t = p.split('$. ')[1]; if (w.join() !== m.slice(5, 8).join()) fail('share3', 2, 'names in another order', ex);
      if (/^כמה שקלים/.test(t)) { hit('share3 all'); if (ex.boxes.head.join() !== w.join()) fail('share3', 2, 'the table is in another order', ex); return { table: r.map(v => (v * no(m[4].match(/\$(\d+)\$/)[1])) / S) }; }
      const [, who, v] = t.match(/^(.+?) קיבלה? \$(\d+)\$ ₪/), i = w.indexOf(who);
      if (/כמה כסף חילקו בסך הכול\?$/.test(p)) { hit('share3 back'); return { num: (v / r[i]) * S }; }
      hit('share3 diff'); const from = t.match(/ ₪ יותר מ(.+?)\. כמה כסף קיבלה? (.+?)\?$/), k = v / (r[i] - r[w.indexOf(from[1])]);
      return { num: k * r[w.indexOf(from[2])] };
    }
    const n = nouns(p).map(bare);
    if ((m = p.match(/כמה (?:.+?) של (.+?) צריך כדי להכין \$([\d,]+)\$/))) { hit('share3 mix'); return { num: (r[must(n.indexOf(m[1]) + 1 || null, m[1]) - 1] * no(m[2])) / S }; }
    const T = [...counts(p.split('. ')[0] + '.').values()][0];
    if (/כמה .+? יש בכל חלק\?$/.test(p)) { hit('share3 one'); const B = readBar(ex.visual); if (B.n.join() !== r.join() || no(B.all.match(/\d+/)[0]) !== T || B.names.some((s, i) => !n[i].endsWith(s))) fail('share3', 1, 'the bar does not fit the question', ex); return { num: T / S }; }
    hit('share3 part'); const ask = p.match(/\. כמה (.+?) יש /)[1];
    return { num: (r[must(n.indexOf(ask) + 1 || null, ask) - 1] * T) / S };
  },
  unitRate(p) {
    let m; const v = mathParts(p).map(no);
    if (/באיזו חנות/.test(p)) { hit('unit deal'); const [a, b] = [v[1] / v[0], v[3] / v[2]]; return { pick: c => (close(a, b) ? /שווה בשתי/ : a < b ? /^בחנות הראשונה/ : /^בחנות השנייה/).test(c) }; }
    if (/באיזה קנקן/.test(p)) { hit('unit juice'); const [a, b] = [v[1] / v[0], v[3] / v[2]]; return { pick: c => (close(a, b) ? /באותה מידה/ : a < b ? /^בקנקן הראשון/ : /^בקנקן השני/).test(c) }; }
    if (/אפשר לקנות/.test(p)) { hit('unit back'); return { num: v[2] / (v[1] / v[0]) }; }
    if (/אנשים/.test(p)) { hit('unit recipe'); const [a, b] = people(p), q = p.match(/אנשים צריך \$([\d.]+)\$/); return { num: ((q ? no(q[1]) : 1) / a) * b }; }
    if (/מהירות קבועה/.test(p)) { hit('unit speed'); const [a, b] = hours(p), d = +p.match(/ \$(\d+)\$ ק״מ\. /)[1]; return { num: (d / a) * b }; }
    if ((m = p.match(/^\$(\d+)\$ (.+?) (?:עולים|עולות) \$([\d.]+)\$ ₪\. כמה (?:עולים|עולות|עולה) (.+?)\?$/))) {
      const c = no(m[3]) / m[1], q = m[4].match(/^\$(\d+)\$ (.+)$/); hit(q ? 'unit many' : 'unit one');
      if (q ? q[2] !== m[2] : !/ אח(ד|ת)$/.test(m[4])) throw new Error('two different things');
      return { num: q ? c * q[1] : c };
    }
  },
  lengths(p) {
    let m; const L = lens(p);
    if ((m = p.match(/^מה (.+?), בערך\?$/))) { hit('len fit'); const s = must(SIZE[m[1]], m[1]); return { pick: c => { const v = mm(c); return v > s / 2 && v < s * 2; } }; }
    if (/^מה ארוך יותר/.test(p)) { hit('len longer'); const [a, b] = L; return { pick: c => (/שווים/.test(c) ? close(a, b) : !close(a, b) && close(mm(c), Math.max(a, b))) }; }
    if ((m = p.match(/^האורך של (.+?) הוא .+?, והאורך של (.+?) הוא .+?\. כתבו את היחס בין האורך של (.+?) לאורך של (.+?), וצמצמו/))) { hit('len ratio'); if (m[1] !== m[3] || m[2] !== m[4]) throw new Error('another order'); return { ratio: low(L) }; }
    if (/האם יש טעות/.test(p)) { hit('len slip'); const [r] = ratios(p), w = low(L); return { pick: c => (r.join() === w.join() ? c.startsWith(OK) : /האורכים לא באותה יחידה/.test(c) && c.includes(`$${w.join(' : ')}$`)) }; }
    const to = (p.match(/^כמה (.+?) (?:יש ב|הם )/) || p.match(/כמה זה ב(.+?)\?$/))[1]; hit(/^כמה/.test(p) && Math.abs(Math.log10(L[0] / MMS[to]) - Math.log10(no((p.match(/\$([\d.,]+)\$/) || [, '1'])[1]))) > 4.5 ? 'len two steps' : 'len one step');
    return { num: L[0] / MMS[to], max: 1e6 };
  },
  scale(p) {
    let m; const [r, s] = ratios(p);
    if (/מה זה אומר\?$/.test(p) && r[0] > 1) { hit('scale grow'); return { pick: c => c.startsWith(`הציור גדול פי $${r[0]}$ `) }; }
    if (/מה זה אומר\?$/.test(p)) { hit('scale mean'); return { pick: c => { const q = c.match(/^כל ס״מ (?:בתוכנית|בציור) הוא \$(\d+)\$ ס״מ במציאות\.$/); return !!q && +q[1] === r[1]; } }; }
    if ((m = p.match(/כמה (מטרים|ק״מ) במציאות הם ס״מ אחד/))) { hit('scale one'); return { num: (r[1] * 10) / MMS[m[1]] }; }
    if (/כל האורכים קטנים פי/.test(p)) { hit('scale times'); return { ratio: [1, no(mathParts(p)[0])] }; }
    if ((m = p.match(/כל ס״מ הוא (.+?) במציאות\. כתבו את קנה המידה\.$/))) { hit('scale write'); return { ratio: [1, mm(m[1]) / 10] }; }
    if (/(גדול|ארוך) יותר\?$/.test(p)) { hit('scale bigger'); return { pick: c => (r[1] < s[1] ? /הראשונה/ : /השנייה/).test(c) }; }
  },
  mapReal(p, ex) {
    let m; const [r] = ratios(p), k = r[1] / r[0], plan = ex.visual && readPlan(ex.visual), U = s => MMS[s.match(/ב(מטרים|ק״מ|ס״מ)\?$/)[1]];
    if (plan && /מה האורך ומה הרוחב/.test(p)) { hit('map both'); if (plan.top !== 'אורך' || plan.side !== 'רוחב' || ex.boxes.head.join() !== 'אורך,רוחב') fail('mapReal', 2, 'length and width are mixed', ex); return { table: [plan.w, plan.h].map(v => (v * 10 * k) / MMS['מטרים']) }; }
    if (plan) { hit('map grid'); const d = p.match(/ מה (אורך|רוחב) /)[1]; if (plan.top !== 'אורך' || plan.side !== 'רוחב') fail('mapReal', 1, 'length and width are mixed', ex); return { num: ((d === 'אורך' ? plan.w : plan.h) * 10 * k) / U(p) }; }
    if (ex.visual) { hit('map ruler'); return { num: (readMap(ex.visual) * 10 * k) / U(p) }; }
    if (r[0] > 1) { hit('map grow'); return { num: (mm(p.match(/הוא (\$\d+\$ מ״מ)/)[1]) / k) / U(p) }; }
    if ((m = p.match(/^במציאות, (.+?) הוא (\$?[^.]+?(?:\.\d+)?\$? ?[א-ת״]*)\. קנה המידה/)) || /^במציאות/.test(p)) { hit('map back'); return { num: lens(p.split(' קנה המידה')[0])[0] / k / 10 }; }
    m = p.match(/\$\. (.+?) (במפה|בתוכנית|בציור) הוא (.+?)\. מה (.+?) במציאות/); hit('map real'); if (m[1] !== m[4]) throw new Error('two different lengths');
    return { num: (mm(m[3]) * k) / U(p) };
  },
  findScale(p, ex) {
    const L = lens(p), P = ex.visual && readPair(ex.visual), plan = ex.visual && readPlan(ex.visual), wrong = () => fail('findScale', 1, 'the picture does not fit the question', ex);
    if (P) { if (![P.draw, P.real].every(v => L.some(q => close(q, v))) || P.bigger !== P.draw > P.real) wrong(); }
    if (/^בציור של .+? הכול מצויר/.test(p)) { hit('find other'); const [a, b, c] = L; return { num: ((c * a) / b) / 1000 }; }
    if (plan) { hit('find grid'); if (!close(mm(plan.top.replace(/^([\d.,]+) /, '$$$1$ ')), L[1])) wrong(); return { ratio: low([plan.w * 10, L[1]]) }; }
    if (/^האורך של .+? במציאות, ו־/.test(p)) { hit('find grow'); if (P && !(close(P.draw, L[1]) && close(P.real, L[0]))) wrong(); return { ratio: low([L[1], L[0]]) }; }
    const [real, draw] = L; if (P && !(close(P.draw, draw) && close(P.real, real))) wrong();
    if (/^במציאות, .+ פי כמה /.test(p)) { hit('find times'); return { num: real / draw }; }
    const w = low([draw, real]);
    if (/האם יש טעות/.test(p)) { hit('find slip'); const [r] = ratios(p); return { pick: c => (r.join() === w.join() ? c.startsWith(OK) : /האורכים לא באותה יחידה/.test(c) && ratios(c)[0].join() === w.join()) }; }
    hit(/במפה/.test(p) ? 'find km' : 'find m'); return { ratio: w };
  },
};

/* ---------- בדיקה של כל שאלה ---------- */
const show = v => String(+v.toFixed(6)).replace(/^\d{5,}$/, s => s.replace(/\B(?=(\d{3})+$)/g, ',')), say = l => l.map(show).join(' : ');
const isRatio = s => /^[\d.,]+( : [\d.,]+)+$/.test(s);
// הציורים בפתרון: חצים נכונים, פס שמתאים ליחס, והשמות לפי הסדר של היחס
function drawn(g, lv, ex) {
  for (const s of ex.solution) if (s.svg) {
    const L = ladderSlips(s.svg), B = !L && readBar(s.svg);
    if (L) { L.out.forEach(o => fail(g, lv, 'ladder: ' + o, ex)); if (L.names.length && !(ex.prompt.match(/היחס בין[^$]+?(?= הוא|[.,] ?(?:וצמצמו|$)|\.)/g) || []).some(q => { const n = (nouns(q) || []).map(bare); return n.length === L.names.length && n.every((x, i) => x.endsWith(L.names[i])); }) && g !== 'missing') fail(g, lv, `names over the numbers: ${L.names}`, ex); }
    if (B) {
      const r = ratios(ex.prompt)[0]; if (B.n.join() !== r.join()) fail(g, lv, `a bar of ${B.n} for ${r}`, ex);
      if (B.all && !close(no(B.all.match(/[\d,]+/)[0]), B.put * sum(B.n))) fail(g, lv, `a bar of ${B.all} with ${B.put} in every part`, ex);
      const n = nouns(ex.prompt); if (n && B.names.some((x, i) => !bare(n[i]).endsWith(x))) fail(g, lv, `names under the bar: ${B.names}`, ex);
    }
  }
}
// משפטים שחוזרים בהרבה שאלות: "כל ס״מ בתוכנית הוא 2 מטרים במציאות", "בכל מטר יש 100 ס״מ", "12 ו־8 מתחלקים שניהם ב־4"
function facts(g, lv, ex, k) {
  for (const s of [...strings(ex).filter(t => !ex.choices?.includes(t)), ...(ex.known || []).map(q => q.msg.replace(/(\d[\d.,]*)(?= )/g, '$$$1$'))]) {
    for (const m of s.matchAll(/(?:כל )?ס״מ(?: אחד)? (?:בתוכנית|בציור|במפה) הוא (\$[\d.,]+\$ [א-ת״]+|[א-ת״]+ אחד) במציאות/g)) if (k && !close(mm(m[1]), k * 10)) fail(g, lv, `one cm is not ${m[1]} for 1 : ${k}`, ex);
    for (const m of s.matchAll(/בכל (ק״מ|מטר|ס״מ) יש \$([\d,]+)\$ (מטרים|ס״מ|מ״מ)/g)) if (MMS[m[1]] !== no(m[2]) * MMS[m[3]]) fail(g, lv, 'wrong units: ' + m[0], ex);
    for (const m of s.matchAll(/כל \$([\d,]+)\$ (מטרים|ס״מ|מ״מ) הם (ק״מ|מטר|ס״מ) אחד/g)) if (MMS[m[3]] !== no(m[1]) * MMS[m[2]]) fail(g, lv, 'wrong units: ' + m[0], ex);
    for (const m of s.matchAll(/\$([\d.,]+)\$ ו־\$([\d.,]+)\$ מתחלקים שניהם ב־\$([\d.,]+)\$/g)) if ([m[1], m[2]].some(v => no(v) % no(m[3]) > 1e-9) || no(m[3]) < 2) fail(g, lv, 'cannot be divided: ' + m[0], ex);
    // אחרי מספר שלם "מטרים", ואחרי מספר עם נקודה "מטר". פסיק רק במספרים של 5 ספרות ויותר
    if (/\$\d[\d,]*\$ מטר(?!ים)|\$\d+\.\d+\$ מטרים/.test(s)) fail(g, lv, 'metres: ' + s, ex);
    if (COMMA.test(s)) fail(g, lv, 'a comma in a number: ' + s, ex);
    if (/\$1\$ (מטר|ק״מ|ס״מ|מ״מ)/.test(s)) fail(g, lv, 'write "one": ' + s, ex);
  }
}
const COMMA = /(?<![\d.])\d{5,}|(?<![\d,])\d,\d{3}(?![\d,])|\d,\d{1,2}(?!\d)/; // 50000, 5,000 או 5,00
const lastOf = ex => ex.solution[ex.solution.length - 1];
const scaleOf = ex => { const p = ex.prompt, r = /קנה (?:ה)?מידה/.test(p) && ratios(p)[0]; return r && !/האם יש טעות|שתי מפות|שתי תוכניות/.test(p) ? r[1] / r[0] : ex.boxes?.label === 'קנה המידה:' ? ex.answer.vals[1].valueOf() / ex.answer.vals[0].valueOf() : null; };
run({ GEN, TEST_PLAN, UNIT }, (g, lv, ex) => {
  const w = CHECK[g](ex.prompt, ex, lv);
  if (!w) return fail(g, lv, 'a question that the test does not know', ex);
  checkNumbers(g, lv, ex); drawn(g, lv, ex); facts(g, lv, ex, scaleOf(ex));
  if ('num' in w) {
    const v = ex.answer.valueOf(), t = ex.answerText || ex.answer.toText();
    if (ex.kind === 'choice' || !close(v, w.num)) return fail(g, lv, `answer ${t}, expected ${w.num}`, ex);
    checkNumber(g, lv, ex, { whole: !w.frac && !ex.dot, max: w.max || 2000 });
    if (checkAnswer(ex, t).status !== 'correct') fail(g, lv, 'the shown answer is rejected: ' + t, ex);
    if (!w.frac && /\//.test(t)) fail(g, lv, 'the solution button would write a fraction: ' + t, ex);
    if (ex.suffix === '₪' && v % 1 && !/\.\d\d$/.test(t)) fail(g, lv, 'a price without two digits: ' + t, ex);
    // "זה מספר הבנים": המספר שבהודעה הוא באמת של הבנים
    const n = nouns(ex.prompt), r = ratios(ex.prompt)[0];
    if (n && r && r.length === n.length) { const i = n.findIndex(x => !/^כל /.test(x) && ex.prompt.includes(`כמה ${bare(x)} `)), part = i >= 0 ? v / r[i] : null; for (const q of ex.known) { const m = q.msg.match(/^זה מספר (?:כל )?(.+?)\./), j = m ? n.indexOf(m[1]) : -1; if (part && j >= 0 && !/ביחד|חלק\?$/.test(ex.prompt) && !close(q.v.valueOf(), r[j] * part)) fail(g, lv, `${q.v.valueOf()} is not ${m[1]}`, ex); } }
  } else if (w.ratio) {
    const A = ex.answer.vals.map(v => v.valueOf()), B = ex.boxes, st = l => checkAnswer(ex, l.map(show)), twice = A.map(v => v * 2), end = lastOf(ex).m, back = [A[1], A[0], ...A.slice(2)];
    if (B.layout !== 'ratio' || A.join() !== w.ratio.map(v => +v.toFixed(6)).join()) return fail(g, lv, `answer ${say(A)}, expected ${say(w.ratio)}`, ex);
    checkBoxesQ(g, lv, ex, w.ratio, { max: 2e6 });
    if (!!B.lowest !== /צמצמו|קנה המידה/.test(ex.prompt)) fail(g, lv, 'reducing is asked in only one place', ex);
    if (B.lowest && low(A).join() !== A.join()) fail(g, lv, 'the answer can be reduced', ex);
    if (st(twice).status !== (B.lowest ? 'format' : 'correct') || (B.lowest && !/לצמצם/.test(st(twice).msg))) fail(g, lv, `an equal ratio ${say(twice)}: ${st(twice).status} ${st(twice).msg}`, ex);
    if (st(back).status !== 'wrong' || !st(back).msg) fail(g, lv, `reversed ${say(back)}: ${st(back).status}`, ex);
    if (st(A.map((v, i) => (i ? v : 0))).status !== 'wrong') fail(g, lv, 'zero in a ratio', ex);
    if (!end || end.split(' = ').pop() !== say(A)) fail(g, lv, `solution ends with ${end}, answer ${say(A)}`, ex);
    if (ex.hints[0].includes(`$${say(A)}$`)) fail(g, lv, 'the first hint gives the answer', ex);
    // השמות של התיבות הם לפי הסדר שבשאלה
    const n = /כתבו את היחס/.test(ex.prompt) && asked(ex.prompt); if (n && B.names?.join() !== n.join()) fail(g, lv, `box names ${B.names}, expected ${n}`, ex);
  } else if (w.table) {
    checkBoxesQ(g, lv, ex, w.table, { max: 1000 });
    const e = ex.explain && ex.explain(w.table.map(v => v + 1)); if (ex.explain && !/ביחד/.test(e)) fail(g, lv, 'no explanation for a wrong total', ex);
  } else {
    if (ex.kind !== 'choice' || !checkChoiceList(g, lv, ex)) return;
    const right = ex.choices.map((c, i) => (w.pick(c) ? i : -1)).filter(i => i >= 0);
    if (right.length !== 1 || right[0] !== ex.correct) fail(g, lv, `right choices ${right.map(i => (ex.choiceSvg ? i : ex.choices[i]))}, marked ${ex.choiceSvg ? ex.correct : ex.choices[ex.correct]}`, ex);
    if (!ex.choiceSvg && ex.hints[0].includes(ex.choices[ex.correct].replace(/\.$/, '')) && !/^\$?\d+\$?$/.test(ex.choices[ex.correct])) fail(g, lv, 'the first hint gives the answer', ex);
  }
});

/* ---------- ההסברים: הציורים, היחידות והסרטונים ---------- */
let more = 0; const bad = (s, why) => { more++; console.log(`FAIL lesson "${s.title}": ${why}`); };
if (!only) for (const s of UNIT.steps) {
  const pics = s.lesson.filter(b => b.svg);
  if (!pics.length) bad(s, 'no picture');
  for (const b of pics) {
    const L = ladderSlips(b.svg), B = !L && readBar(b.svg), P = readPair(b.svg), D = readPlan(b.svg);
    if (L) L.out.forEach(o => bad(s, 'ladder: ' + o));
    if (B && B.all && !close(no(B.all.match(/[\d,]+/)[0]), B.put * sum(B.n))) bad(s, 'bar');
    if (B && B.sums.length && B.sums.some((t, i) => no(t.match(/[\d,]+/)[0]) !== B.n[i] * B.put)) bad(s, 'sums under the bar');
    if (P && P.bigger !== P.draw > P.real) bad(s, 'the bigger picture is on the wrong side');
    if (D && (D.top !== `${D.w} ס״מ` || D.side !== `${D.h} ס״מ`)) bad(s, 'a plan with wrong lengths');
  }
  const all = s.lesson.flatMap(b => [b.t, b.ok]).filter(Boolean).concat(s.about);
  for (const t of all) if (/\$\d[\d,]*\$ מטר(?!ים)|\$\d+\.\d+\$ מטרים/.test(t) || COMMA.test(t)) bad(s, 'units or commas: ' + t);
  if (s.video) { const { start = 0, end, dur, part } = s.video, sec = q => { const [a, b] = q.split(':'); return a * 60 + +b; }; if (end && sec(dur) !== end - start) bad(s, `duration ${dur} for ${start}-${end}`); const t = (part.match(/\d+:\d\d/g) || []).map(sec); if (start ? t[0] !== start || (end && t[1] !== end) : t[0] !== end) bad(s, `part ${part} for ${start}-${end}`); }
}
if (process.argv.includes('stats')) console.table(seen);
const KINDS = 'ratio pic,ratio story,ratio mean,ratio which,ratio rest,ratio more,ratio slip,reduce red,reduce story,reduce grp,reduce same,reduce miss,reduce odd,reduce slip,order swap,order whole,order what,order toWhole,order fromWhole,order back,order part,order slip,missing one,missing pair,missing total,missing unred,missing table,share part,share one,share mix,share two,share could,share diff,three pic,three story,three red,three turn,three pair,three know,share3 part,share3 one,share3 mix,share3 sides,share3 all,share3 back,share3 diff,unit one,unit many,unit back,unit recipe,unit speed,unit deal,unit juice,len fit,len one step,len two steps,len longer,len ratio,len slip,scale mean,scale one,scale times,scale write,scale bigger,scale grow,map real,map grid,map both,map back,map ruler,map grow,find m,find times,find slip,find grid,find km,find grow,find other'.split(',');
if (!only && N >= 100) for (const k of KINDS) if (!seen[k]) { more++; console.log('FAIL no question of the kind: ' + k); }
if (!only) for (const k of Object.keys(seen)) if (!KINDS.includes(k)) { more++; console.log('FAIL a kind that is not in the list: ' + k); }
finish(more);
