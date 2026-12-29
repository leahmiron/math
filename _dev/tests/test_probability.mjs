// בדיקת היחידה "הסתברות" (probability.js): התשובה של כל שאלה מחושבת כאן בנפרד, רק לפי מה שהילד רואה: השאלה, הטבלה והציור.
import { GEN, TEST_PLAN, UNIT } from '../../probability.js';
import { fail, close, ev, mathParts, checkNumbers, checkNumber, checkBoxesQ, checkChoiceList, lastLine, run, finish } from './lib_check.mjs';

const sum = l => l.reduce((a, b) => a + b, 0), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), near = (a, b) => Math.abs(a - b) < 0.01;
const plain = s => String(s).replace(/<[^>]*>/g, '').replace(/\u2212/g, '-').replace(/\u00a0/g, ' ').trim();
const digits = s => (plain(s).match(/\d+(?:\.\d+)?/g) || []).map(Number);
const last = p => p.replace(/\*\*/g, '').replace(/\n/g, ' ').split(/(?<=[.?!]) /).filter(s => /\?/.test(s)).pop(); // המשפט עם השאלה
const first = p => p.split(/\. |\n/)[0];

/* ---------- מה כתוב בשאלה ---------- */
// הצבעים שמוזכרים, לפי הסדר. כל צבע הוא האות שכתובה על הכדור
const HUE = { אדו: 'א', כחו: 'כ', ירו: 'י', צהו: 'צ' }, CLS = { red: 'א', blue: 'כ', green: 'י', yellow: 'צ' };
const hue = s => (s.match(/אדו[םמ]|כחול|ירוק|צהוב/g) || []).map(w => HUE[w.slice(0, 3)]);
// מה יש בשק: "$3$ כדורים אדומים, $4$ כחולים וכדור ירוק אחד"
function inside(s) {
  const M = {};
  for (const m of s.matchAll(/\$(\d+)\$ (?:כדורים |גולות |סוכריות )?(אדומ|כחול|ירוק|צהוב)(?:ים|ות)|(?:כדור|גולה|סוכרייה) (אדומה|אדום|כחולה?|ירוקה?|צהובה?) (?:אחד|אחת)/g)) { const c = hue(m[2] || m[3])[0]; if (M[c]) throw new Error('a colour twice in the bag'); M[c] = m[1] ? +m[1] : 1; }
  if (!Object.keys(M).length) throw new Error('nothing in the bag');
  return M;
}
const total = M => sum(Object.values(M)), part = (M, cs) => sum(cs.map(c => M[c] || 0)) / total(M), tally = l => l.reduce((M, c) => ({ ...M, [c]: (M[c] || 0) + 1 }), {});
// אילו מספרים מתאימים: "מספר גדול מ־$4$", "לפחות $3$, אבל קטן מ־$8$", "$2$ או $5$", "מספר זוגי"
function rule(s) {
  const R = [], take = (re, f) => { s = s.replace(re, (_, v) => { R.push(f(+v)); return ' '; }); };
  take(/לא מתחלק ב־\$(\d+)\$/g, v => x => x % v !== 0); take(/מתחלק ב־\$(\d+)\$/g, v => x => x % v === 0);
  take(/גדול(?:ה|ים)? מ־\$(\d+)\$/g, v => x => x > v); take(/קט(?:ן|נה|נים) מ־\$(\d+)\$/g, v => x => x < v);
  take(/לפחות \$(\d+)\$/g, v => x => x >= v); take(/לכל היותר \$(\d+)\$/g, v => x => x <= v); take(/\$(\d+)\$ או פחות/g, v => x => x <= v);
  take(/לא \$(\d+)\$/g, v => x => x !== v); take(/אי־זוגית?/g, () => x => x % 2 === 1); take(/זוגית?/g, () => x => x % 2 === 0); take(/דו־ספרתי/g, () => x => x >= 10 && x <= 99);
  const l = digits(mathParts(s).join(' ')); if (l.length && !R.length) { if (l.length > 1 && !/ או \$\d+\$/.test(s)) throw new Error('two numbers in one condition'); R.push(x => l.includes(x)); }
  if (!R.length) throw new Error('no condition: ' + s);
  return x => R.every(f => f(x));
}
const upTo = p => (/קובייה/.test(p) ? 6 : +p.match(/המספרים \$1\$ עד \$(\d+)\$/)[1]); // כמה מספרים יש על הקובייה, על הכרטיסים או על הגלגל
const share = (n, f) => range(1, n).filter(f).length / n, set = (n, f) => range(1, n).filter(f).join(', ');
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
// ההסתברות שמשהו יקרה בפעם אחת. p: הסיפור, q: מה צריך לקרות
function single(p, q) {
  if (/מטבע/.test(p)) { if (!/(ייצא|יוצא) (עץ|פלי)/.test(q)) throw new Error('which side?'); return 1 / 2; }
  if (/קובייה/.test(p)) return share(6, rule(q));
  if (/סביבון/.test(p)) { if (!/על האות [נגהפ](?![א-ת])/.test(q)) throw new Error('which letter?'); return 1 / 4; }
  if (/ימי השבוע/.test(p)) { if (!DAYS.includes(q.match(/יום ([א-ת]+)/)[1])) throw new Error('which day?'); return 1 / 7; }
  if (/גלגל/.test(p)) { const n = +p.match(/\$(\d+)\$ חלקים שווים/)[1], v = +q.match(/יראה על \$(\d+)\$/)[1]; if (v < 1 || v > n) throw new Error('a number that is not on the wheel'); return 1 / n; }
  if (/בשק/.test(p)) return part(inside(first(p)), hue(q).slice(0, 1));
  if (/רק אחד מהם|(פתק אחד לכל ילד)|אח[דת] מהם\. מוציאים/.test(p)) return 1 / digits(p)[0];
  throw new Error('a story that is not known');
}

/* ---------- ציורים וטבלאות ---------- */
const at = (s, k) => { const m = s.match(new RegExp(`(?:^|\\s)${k}="(-?[\\d.]+)"`)); return m ? +m[1] : NaN; };
const texts = svg => [...svg.matchAll(/<text(?: class="([^"]*)")? x="([-\d.]+)" y="([-\d.]+)"[^>]*>(.*?)<\/text>/g)].map(m => ({ cls: m[1] || '', x: +m[2], y: +m[3], s: plain(m[4]) }));
const say = svg => svg.match(/aria-label="([^"]*)"/)[1];
const isBag = s => /class="pr-bag"/.test(s), isWheel = s => /class="pr-w[ "]/.test(s), isDice = s => /class="pr-die/.test(s), isLine = s => /class="pr-ax"/.test(s), isGrid = s => /class="tbl pr-grid/.test(s), isTree = s => /class="pr-br/.test(s), isStrip = s => /class="pr-s /.test(s);
function readBag(svg) {
  const B = [...svg.matchAll(/<g class="pr-b (\w+)( dim)?"><circle[^>]*\/><text[^>]*>(.)<\/text><\/g>/g)].map(m => { if (CLS[m[1]] !== m[3]) throw new Error('a letter on a ball of another colour'); return { c: m[3], dim: !!m[2] }; });
  const M = tally(B.map(b => b.c)), S = say(svg), W = { א: 'אדומים', כ: 'כחולים', י: 'ירוקים', צ: 'צהובים' };
  if (digits(S)[0] !== B.length || Object.entries(M).some(([c, k]) => !S.includes(`${k} ${W[c]}`))) throw new Error('the description of the bag is wrong');
  return B;
}
// הגלגל: איזה חלק מהעיגול תופס כל אחד מהחלקים, ומה כתוב עליו
function readWheel(svg) {
  const TAU = 2 * Math.PI, turn = (x, y, cx, cy) => (Math.atan2(x - cx, cy - y) + TAU) % TAU, T = texts(svg).filter(t => /pr-wn/.test(t.cls)); let O;
  const P = [...svg.matchAll(/<path class="pr-w([^"]*)" d="M([\d.]+),([\d.]+) L([\d.]+),([\d.]+) A[\d.]+,[\d.]+ 0 (\d) 1 ([\d.]+),([\d.]+) Z"\/>/g)].map(m => {
    const [cx, cy, x1, y1, big, x2, y2] = m.slice(2).map(Number), a = turn(x1, y1, cx, cy), w = (turn(x2, y2, cx, cy) - a + TAU) % TAU; O = [cx, cy];
    if ((w > Math.PI + 0.01) !== !!big && Math.abs(w - Math.PI) > 0.01) throw new Error('a broken part of the wheel');
    return { mid: (a + w / 2) % TAU, w: w / TAU, on: / on/.test(m[1]), c: CLS[(m[1].match(/red|blue|green|yellow/) || [])[0]] };
  });
  if (Math.abs(sum(P.map(q => q.w)) - 1) > 0.01) throw new Error('the parts are not a whole wheel');
  const gap = (a, b) => Math.min(Math.abs(a - b), TAU - Math.abs(a - b));
  for (const t of T) { const g = turn(t.x, t.y - 5, ...O), q = P.reduce((s, r) => (gap(r.mid, g) < gap(s.mid, g) ? r : s)); if (q.name) throw new Error('two names on one part'); q.name = t.s; }
  if (P.some(q => !q.name || (q.c && hue(q.name)[0] !== q.c))) throw new Error('a part with a wrong name');
  if (gap(P[0].mid, 0) > 0.01) throw new Error('the arrow is on a line'); // החץ נמצא למעלה, באמצע של החלק הראשון
  const same = P.every(q => near(q.w, P[0].w)), S = say(svg), cut = +(S.match(/מקווקווים ל־(\d+) חלקים שווים/) || [])[1];
  if (cut ? P.some(q => !near(q.w * cut, Math.round(q.w * cut))) : / שווים/.test(S) && same === /לא שווים/.test(S)) throw new Error('the description of the wheel is wrong');
  return { P, same };
}
const readDice = svg => [...svg.matchAll(/<g class="pr-die([^"]*)"><rect[^>]*\/>((?:<circle[^>]*\/>)+)<\/g>/g)].map(m => ({ k: m[2].split('<circle').length - 1, on: / on/.test(m[1]), dim: / dim/.test(m[1]) }));
// הציר מ־0 עד 1: השם והמקום של כל נקודה
function readLine(svg) {
  const T = texts(svg), a = T.find(t => t.s === '0'), b = T.find(t => t.s === '1' && Math.abs(t.y - a.y) < 1), f = x => (x - a.x) / (b.x - a.x);
  const P = [...svg.matchAll(/<circle class="pr-pt([^"]*)" cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => { const t = T.filter(q => Math.abs(q.x - m[2]) < 1 && q.y < +m[3]); if (t.length !== 1) throw new Error('a point without one name'); return { name: t[0].s, v: f(+m[2]), on: / on/.test(m[1]) }; });
  const S = say(svg); for (const q of P) if (!S.includes(`${q.name} ב־${+q.v.toFixed(2)}`)) throw new Error('the description of the line is wrong: ' + S);
  return P;
}
const rows = html => [...html.matchAll(/<tr([^>]*)>(.*?)<\/tr>/g)].map(r => [...r[2].matchAll(/<t[hd]([^>]*)>(.*?)<\/t[hd]>/g)].map(c => ({ s: plain(c[2]), on: /class="on"/.test(c[1] + r[1]) })));
const readTall = html => rows(html).slice(1).map(r => ({ cat: r[0].s, v: +r[1].s }));
const readT = html => { const [a, b] = rows(html); return { v: a.slice(1).map(q => +q.s), f: b.slice(1).map(q => +q.s), on: b.slice(1).map((q, i) => (q.on ? i : -1)).filter(i => i >= 0) }; };
// טבלה של כל האפשרויות. בכל משבצת: מה בתחילת השורה, מה בראש העמודה ומה כתוב בה
function readGrid(html) {
  const [h, ...R] = rows(html), sign = h[0].s, B = h.slice(1).map(q => q.s), cells = R.flatMap(r => r.slice(1).map((q, j) => ({ a: r[0].s, b: B[j], s: q.s, on: q.on })));
  for (const c of cells) if (c.s !== (sign === '+' ? String(+c.a + +c.b) : sign === '·' ? String(c.a * c.b) : `${c.a}, ${c.b}`)) throw new Error(`the cell of ${c.a} and ${c.b} shows ${c.s}`);
  return { sign, rows: R.length, cols: B.length, cells };
}
// דיאגרמת עץ. A: הענפים שיוצאים מההתחלה, ולכל אחד מהם kids: הענפים שיוצאים ממנו. p: המספר שכתוב ליד הענף, end: המכפלה שכתובה מתחת
function readTree(svg) {
  const T = texts(svg), num = T.filter(t => /^da-n/.test(t.cls)), used = new Set(), L = [];
  for (const m of svg.matchAll(/<line class="pr-fr[^"]*"([^>]*)\/>/g)) {
    const x = (at(m[1], 'x1') + at(m[1], 'x2')) / 2, y = at(m[1], 'y1'), [t, b] = [-4.5, 15.5].map(d => num.find(q => Math.abs(q.x - x) < 0.3 && Math.abs(q.y - y - d) < 0.3)); used.add(t).add(b); L.push({ x, y: y - 1.5, s: `${t.s}/${b.s}`, v: t.s / b.s });
  }
  for (const t of num) if (!used.has(t)) L.push({ x: t.x, y: t.y - 6, s: t.s, v: t.s === '?' ? null : +t.s });
  const nodes = [...svg.matchAll(/<rect class="pr-nd([^"]*)" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => { const x = +m[2] + m[4] / 2, y = +m[3]; return { x, y, h: +m[5], on: / on/.test(m[1]), c: CLS[(m[1].match(/red|blue|green|yellow/) || [])[0]], name: T.find(t => !/^da-n/.test(t.cls) && Math.abs(t.x - x) < 0.3 && Math.abs(t.y - y - 18) < 1).s }; });
  const br = [...svg.matchAll(/<line class="pr-br([^"]*)"([^>]*)\/>/g)].map(m => { const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(k => at(m[2], k)), n = nodes.find(q => Math.abs(q.x - x2) < 0.3 && Math.abs(q.y - y2) < 0.3); return { x1, y1, x2, y2, on: / on/.test(m[1]), node: n, name: n.name, x: (x1 + x2) / 2, y: (y1 + y2) / 2 }; });
  const foot = Math.max(...br.map(b => b.y2)) + 26;
  for (const l of L) {
    if (l.y > foot) { const b = br.find(q => q.y2 > foot - 40 && Math.abs(q.x2 - l.x) < 0.3); if (b.end != null) throw new Error('two products under one path'); b.end = l.v; continue; }
    const b = br.reduce((s, q) => (Math.hypot(q.x - l.x, q.y - l.y) < Math.hypot(s.x - l.x, s.y - l.y) ? q : s)); if (b.s) throw new Error('two numbers on one branch'); b.s = l.s; b.p = l.v;
  }
  if (br.length !== 6 || br.some(b => !b.s || b.on !== b.node.on)) throw new Error('a branch without a number');
  const top = Math.min(...br.map(b => b.y1)), A = br.filter(b => b.y1 === top).sort((a, b) => b.x2 - a.x2);
  for (const a of A) { a.kids = br.filter(b => b.y1 > top && Math.abs(b.x1 - a.x2) < 0.3).sort((p, q) => q.x2 - p.x2); if (a.kids.length !== 2) throw new Error('a node without two branches'); }
  for (const F of [A, ...A.map(a => a.kids)]) if (F.every(b => b.p != null) && !close(sum(F.map(b => b.p)), 1)) throw new Error('two branches that are not 1 together');
  for (const a of A) { if (a.on !== a.kids.some(k => k.on)) throw new Error('a marked path that is cut'); for (const k of a.kids) if (k.end != null && !close(k.end, a.p * k.p)) throw new Error(`the product under the tree is ${k.end}`); }
  return A;
}
function readStrip(svg) {
  const R = [...svg.matchAll(/<rect class="pr-s (\w)"([^>]*)\/>/g)].map(m => ({ c: m[1], x: at(m[2], 'x'), w: at(m[2], 'width') })), W = sum(R.map(r => r.w)), S = say(svg), n = digits(S)[0], k = S.split(': ')[1].split(', ').map(q => +q.match(/ (\d+)$/)[1]);
  if (sum(k) !== n || R.some((r, i) => Math.abs(r.w / W - k[i] / n) > 0.005)) throw new Error('a strip with wrong parts');
  const L = [...svg.matchAll(/<line class="pr-sl"([^>]*)\/>/g)].map(m => (at(m[1], 'x1') - R[0].x) / (W / n)); if (L.some(v => Math.abs(v - Math.round(v)) > 0.03) || (L.length && L.length !== n - R.length)) throw new Error('a strip with parts that are not equal');
  return R;
}
// מה שמצויר בפתרון ובהסבר נכון בפני עצמו
export function picSlips(svg) {
  try {
    if (isBag(svg)) readBag(svg);
    if (isWheel(svg)) readWheel(svg);
    if (isDice(svg)) { const D = readDice(svg), S = say(svg), [a, b] = S.split('מודגשות'); if (digits(a).join() !== D.map(d => d.k).join() || (b && digits(b).join() !== D.filter(d => d.on).map(d => d.k).join())) return ['the description of the dice is wrong']; }
    if (isLine(svg)) readLine(svg);
    if (isGrid(svg)) readGrid(svg);
    if (isTree(svg)) readTree(svg);
    if (isStrip(svg)) readStrip(svg);
  } catch (e) { return [e.message]; }
  return [];
}

/* ---------- שתי פעולות אחת אחרי השנייה ---------- */
// לכל פעולה: מה יכול לצאת, ומה ההסתברות. 1 הוא סל או רמזור ירוק
function stages(p) {
  const bag = s => { const M = inside(s), n = total(M); return Object.entries(M).map(([c, k]) => [c, k / n]); }, hit = v => [[1, v], [0, 1 - v]], d = mathParts(p).filter(m => /^(\{\d+\/\d+\}|0\.\d+)$/.test(m)).map(m => ev(m));
  if (/בשק א׳ יש/.test(p)) { const [a, b] = p.split(/(?=בשק ב׳ יש)/); if (!/כדור אחד משק א׳, ואחר כך כדור אחד משק ב׳/.test(p)) throw new Error('what is taken?'); return [bag(a), bag(first(b))]; }
  if (/בשק יש/.test(p)) { if (!/מחזירים אותו לשק, ואז מוציאים שוב/.test(p)) throw new Error('the ball does not go back'); const b = bag(first(p)); return [b, b]; }
  if (/מטבע הוגן, ואחר כך מטילים קובייה/.test(p)) return [[['עץ', 1 / 2], ['פלי', 1 / 2]], range(1, 6).map(k => [k, 1 / 6])];
  if (/הרמזור השני יהיה ירוק היא/.test(p) || /ואחר כך [א-ת]+ זורקת? פעם אחת/.test(p)) return [hit(d[0]), hit(d[1])];
  if (/בכל זריקה\. ה(וא|יא) זורקת? פעמיים/.test(p)) return [hit(d[0]), hit(d[0])];
  throw new Error('a story that is not known');
}
// אילו זוגות מתאימים למה ששואלים
function pairRule(q) {
  const h = hue(q), n = (u, v) => (u === h[0]) + (v === h[0]), k = (u, v) => u + v;
  if (/רמזור/.test(q)) { if (/ששני הרמזורים יהיו ירוקים/.test(q)) return (u, v) => k(u, v) === 2; if (/שאף אחד משני הרמזורים לא יהיה ירוק/.test(q)) return (u, v) => k(u, v) === 0; }
  if (/אותו צבע/.test(q)) return (u, v) => u === v;
  if (/צבעים שונים/.test(q)) return (u, v) => u !== v;
  if (/לפחות כדור אחד/.test(q)) return (u, v) => n(u, v) >= 1;
  if (/לכל היותר כדור אחד/.test(q)) return (u, v) => n(u, v) <= 1;
  if (/לא יוצא אף כדור/.test(q)) return (u, v) => n(u, v) === 0;
  if (/שני הכדורים/.test(q)) return (u, v) => n(u, v) === 2;
  if (/לא משנה באיזה סדר/.test(q)) return (u, v) => (u === h[0] && v === h[1]) || (u === h[1] && v === h[0]);
  if (/הכדור (הראשון|משק א׳) יהיה/.test(q)) return (u, v) => u === h[0] && v === h[1];
  if (/במטבע/.test(q)) { const s = q.match(/במטבע ייצא (עץ|פלי)/)[1], f = rule(q.split('ובקובייה')[1]); return (u, v) => u === s && f(v); }
  if (/בדיוק (פעם אחת|אח[דת] מה[םן])/.test(q)) return (u, v) => k(u, v) === 1;
  if (/לפחות (פעם אחת|אח[דת] מה[םן])/.test(q)) return (u, v) => k(u, v) >= 1;
  if (/לכל היותר פעם אחת/.test(q)) return (u, v) => k(u, v) <= 1;
  if (/[ית]קלע בשתי הזריקות/.test(q)) return (u, v) => k(u, v) === 2;
  if (/[ית]חטיא בשתי הזריקות/.test(q)) return (u, v) => k(u, v) === 0;
  if (/[ית]קלע בזריקה הראשונה ו[ית]חטיא בשנייה/.test(q)) return (u, v) => u === 1 && v === 0;
  if (/[ית]חטיא בזריקה הראשונה ו[ית]קלע בשנייה/.test(q)) return (u, v) => u === 0 && v === 1;
  throw new Error('a question that is not known: ' + q);
}
const chance2 = ([A, B], f) => sum(A.flatMap(([u, p]) => B.filter(([v]) => f(u, v)).map(([, q]) => p * q)));
// מה שכתוב בעיגול שבסוף ענף: אילו תוצאות הוא כולל
function nodeRule(name, D) {
  if (D.every(([v]) => v === 0 || v === 1)) { const k = { סל: 1, החטאה: 0, ירוק: 1, 'לא ירוק': 0 }[name]; if (k == null) throw new Error('a node with the name ' + name); return v => v === k; }
  if (typeof D[0][0] === 'number') { const k = digits(name)[0]; return /^לא/.test(name) ? v => v !== k : /^מעל/.test(name) ? v => v > k : /^עד/.test(name) ? v => v <= k : v => v === k; }
  return hue(name).length ? v => v === hue(name)[0] : v => v === name;
}
// העץ שמצויר מתאים לסיפור. f: אילו דרכים צריכות להיות מודגשות
function treeSlips(svg, [A, B], f) {
  const out = [], T = readTree(svg), odds = (D, n) => sum(D.filter(([v]) => nodeRule(n, D)(v)).map(q => q[1]));
  for (const a of T) {
    if (a.p != null && !close(a.p, odds(A, a.name))) out.push(`the branch ${a.name} has the number ${a.s}`);
    for (const b of a.kids) {
      if (b.p != null && !close(b.p, odds(B, b.name))) out.push(`the second branch ${b.name} has the number ${b.s}`);
      if (!f) { if (b.on) out.push('a marked path in the question'); continue; }
      const ok = A.filter(([u]) => nodeRule(a.name, A)(u)).flatMap(([u]) => B.filter(([v]) => nodeRule(b.name, B)(v)).map(([v]) => f(u, v))); if (ok.some(k => k !== ok[0])) out.push('the tree does not answer the question');
      if (b.on !== ok[0]) out.push(`the path ${a.name}, ${b.name} is ${b.on ? '' : 'not '}marked`);
    }
  }
  return out;
}

/* ---------- שתי קוביות ושני מטבעות ---------- */
function diceRule(q) {
  const f = /סכום|מכפלה/.test(q) && !/מספר אחר/.test(q) && rule(q);
  if (/סכום/.test(q) && f) return (a, b) => f(a + b);
  if (/מכפלה/.test(q)) return (a, b) => f(a * b);
  const v = digits(q)[0];
  if (/שני מספרים שונים/.test(q)) return (a, b) => a !== b;
  if (/אותו מספר/.test(q)) return (a, b) => a === b;
  if (/לפחות באחת מהקוביות (יצא|ייצא)/.test(q)) return (a, b) => a === v || b === v;
  if (/באף אחת מהקוביות לא ייצא|לא יצא .* באף קובייה/.test(q)) return (a, b) => a !== v && b !== v;
  if (/בשתי הקוביות ייצאו מספרים זוגיים/.test(q)) return (a, b) => a % 2 === 0 && b % 2 === 0;
  if (/בשתי הקוביות ייצאו מספרים קטנים מ/.test(q)) return (a, b) => a < v && b < v;
  if (/ההפרש בין שני המספרים/.test(q)) return (a, b) => Math.abs(a - b) === v;
  if (/האדומה גדול יותר/.test(q)) return (a, b) => a > b;
  if (/הכחולה גדול יותר, או ששני המספרים שווים/.test(q)) return (a, b) => a <= b;
  return null;
}
const D6 = range(1, 6).flatMap(a => range(1, 6).map(b => [a, b])), ways = s => D6.filter(([a, b]) => a + b === s).length;
function coinRule(q) {
  const s = (q.match(/על (עץ|פלי)/) || [])[1];
  if (/אותו צד/.test(q)) return (a, b) => a === b;
  if (/עץ אחד ופלי אחד/.test(q)) return (a, b) => a !== b;
  if (/לפחות (מטבע אחד|פעם אחת)/.test(q)) return (a, b) => a === s || b === s;
  if (/ששני המטבעות ייפלו|שבשתי הפעמים הוא ייפול/.test(q)) return (a, b) => a === s && b === s;
  throw new Error('a question that is not known: ' + q);
}

// המשפטים שברמזים ובפתרון: "$3$ אפשרויות מתוך $6$ מתאימות", "המספרים שמתאימים הם $2, 4, 6$", "מתאימים כל המספרים מ־$4$ עד $12$"
function claims(ex, v, l) {
  const out = [], B = [...ex.hints.map(t => ({ t })), ...ex.solution];
  B.forEach((b, i) => {
    const t = b.t || '', next = (B[i + 1] || {}).m || '', k = t.match(/(?:\$(\d+)\$|(רק אפשרות אחת)|(כל)|(אף אחת)) ?(?:אפשרויות )?(?:מתוך |מ־)?\$(\d+)\$ (?:האפשרויות )?(?:לא )?(?:מתאימות|מתאימה), ולכן ההסתברות היא/);
    if (k) { const a = k[1] ? +k[1] : k[2] ? 1 : k[3] ? +k[5] : 0; if (!next.startsWith(`{${a}/${k[5]}}`)) out.push(`"${t}" before ${next}`); if (v != null && !close(a / k[5], v)) out.push(`"${t}", but the answer is ${v}`); }
    if (!l) return;
    const m = t.match(/המספרים שמתאימים הם(?: \$([\d, ]+)\$( וכן הלאה, עד \$(\d+)\$)?|:)/), a = m && (m[1] || (/^[\d, ]+$/.test(next) ? next : '')).split(', ').map(Number);
    if (m && (m[2] ? a.some((x, j) => x !== l[j]) || +m[3] !== l[l.length - 1] : a.join() !== l.join())) out.push(`"${t}" ${m[1] ? '' : next}, but the numbers are ${l}`);
    const r = t.match(/מתאימים (?:כל )?המספרים מ־\$(\d+)\$ עד \$(\d+)\$/); if (r && (l.length !== r[2] - r[1] + 1 || +r[1] !== l[0] || +r[2] !== l[l.length - 1])) out.push(`"${t}", but the numbers are ${l}`);
    const c = t.match(/אלה \$(\d+)\$ מספרים\.$/); if (c && +c[1] !== l.length) out.push(`"${t}", but there are ${l.length}`);
  });
  return out;
}

function each(g, lv, ex) {
  const C = Object.keys(ex.check)[0], p = ex.prompt, V = ex.visual || '', qs = last(p) || '', n = digits(p), M = mathParts(p), sol = ex.solution.map(q => q.svg).filter(Boolean), bad = w => fail(g, lv, w, ex);
  checkNumbers(g, lv, ex);
  for (const s of [ex.visual, ...sol, ...(ex.choiceSvg ? ex.choices : [])]) if (s) for (const w of picSlips(s)) bad(w);
  const val = (v, max = 2000, l) => {
    for (const w of claims(ex, ex.pct ? v / 100 : v, l)) bad(w);
    if (!close(ex.answer.valueOf(), v)) bad(`answer ${ex.answer.toText()}, expected ${v}`);
    checkNumber(g, lv, ex, { max });
    if (!ex.answer.isInt() && !ex.dot && ex.want?.form !== 'frac') bad('a number that is not whole, without a key for it');
    if (ex.dot && !ex.answer.isInt() && +ex.answerText !== ex.answer.valueOf()) bad('the box shows a fraction');
    if (ex.want?.form === 'frac' ? !/כתבו שבר\.|מה ההסתברות.*\?$/.test(p) : ex.pct && !/כתבו באחוזים\./.test(p)) bad('it is not said how to write the answer');
    for (const k of ex.known) if (/שזה לא יקרה[.?]|שייצא מספר שלא מתאים\./.test(k.msg) && !/שזה לא יקרה אף פעם/.test(k.msg)) { const all = C === 'about' ? n.find((_, i) => +ex.check.about === n[i]) : C === 'rate' ? ex.answer.valueOf() + k.v.valueOf() : ex.pct ? 100 : 1; if (!close(k.v.valueOf() + ex.answer.valueOf(), all)) bad(`"${k.msg}" is said about ${k.v.toText()}`); }
  };
  const only = f => { const ok = ex.choices.map(c => !!f(c)); if (checkChoiceList(g, lv, ex, { min: 3 }) && (ok.filter(Boolean).length !== 1 || !ok[ex.correct])) bad(`choices that fit: ${ok.map((k, i) => (k ? i + 1 : '')).join(' ')}, marked ${ex.correct + 1}`); };
  const same = (a, b) => [...a].sort().join() === [...b].sort().join(), right = ex.choices && ex.choices[ex.correct];
  const lit = { // מה שמודגש בציור של הפתרון הוא בדיוק מה שמתאים
    bag: cs => sol.filter(isBag).forEach(s => { if (!same(new Set(readBag(s).filter(b => !b.dim).map(b => b.c)), cs)) bad('other balls are marked'); }),
    dice: f => sol.filter(isDice).forEach(s => { if (readDice(s).some(d => d.on !== f(d.k) || d.on === d.dim)) bad('other faces are marked'); }),
    grid: f => sol.filter(isGrid).forEach(s => { if (readGrid(s).cells.some(c => c.on !== f(c.a, c.b))) bad('other cells are marked'); }),
    tree: (D, f) => sol.filter(isTree).forEach(s => treeSlips(s, D, f).forEach(bad)),
  };
  const odds = f => ex.solution.filter(b => b.table && /ההסתברות/.test(b.table.head.slice(-1)[0])).forEach(b => { const v = b.table.rows.map(r => ev(r[r.length - 1].replace(/\$/g, ''))); b.table.rows.forEach((r, i) => { if (!close(v[i], f(r[0]))) bad(`the table says that "${r[0]}" has the chance ${v[i]}`); }); if (v.some((x, i) => i && x < v[i - 1]) && v.some((x, i) => i && x > v[i - 1])) bad('the table is not in order'); }); // טבלה של הסתברויות בפתרון
  const need = k => { if (!sol.length && k) bad('no picture in the solution'); };
  switch (C) {
    /* שלב 1 */
    case 'one': {
      const v = single(p, qs); if (V) { const W = readWheel(V), t = digits(qs)[0]; if (!W.same || W.P.length !== 1 / v || W.P.map(q => +q.name).join() !== range(1, W.P.length).join() || W.P.some(q => q.on)) bad('the wheel does not fit the question'); need(1); if (sol.some(s => !same(readWheel(s).P.filter(q => q.on).map(q => +q.name), [t]))) bad('another part is marked'); }
      return val(ex.pct ? 100 * v : v);
    }
    case 'oneBack': { const v = M.map(m => ev(m)).find(q => q < 1); if (!/רק אחד מהם|פתק אחד לכל ילד/.test(p)) bad('more than one fits'); return val(1 / v); }
    case 'which': { const f = c => (/בהגרלה/.test(c) ? 1 / digits(c)[0] : single(c, c)), P = ex.choices.map(f), m = /הכי פחות סביר/.test(p) ? Math.min(...P) : Math.max(...P); odds(f); return only(c => close(P[ex.choices.indexOf(c)], m)); }
    case 'fair': if (!same(sol, sol.filter(s => readWheel(s).same && readWheel(s).P.length === readWheel(right).P.length))) bad('another wheel in the solution'); return only(c => { const W = readWheel(c); if (!W.same && Math.max(...W.P.map(q => q.w)) < 2 * Math.min(...W.P.map(q => q.w))) bad('a wheel that looks fair'); return W.same; });
    case 'unequal': {
      const [, big, w] = p.match(/החלק ה([א-ת]+) הוא (חצי|שני שלישים|שלושה רבעים) מהגלגל/), s = { חצי: 1 / 2, 'שני שלישים': 2 / 3, 'שלושה רבעים': 3 / 4 }[w], k = /ושני החלקים האחרים שווים/.test(p) ? 2 : /ושלושת החלקים האחרים שווים/.test(p) ? 3 : 0, W = readWheel(V), b = hue(big)[0], x = hue(qs)[0];
      if (W.P.length !== k + 1 || W.P.some(q => !near(q.w, q.c === b ? s : (1 - s) / k)) || x === b || !W.P.some(q => q.c === x)) bad('the wheel does not fit the question'); return val((1 - s) / k);
    }
    case 'half': { const q = p.match(/: "(.*)"\n/)[1], v = /שני חלקים שווים/.test(q) ? 1 / 2 : /ורק אחד מהם/.test(q) ? 1 / digits(q)[0] : /ימי השבוע/.test(q) ? 1 / 7 : single(q, q.split('ולכן ההסתברות ש')[1]), h = close(v, 1 / 2); if (!close(ev(lastLine(ex)), v)) bad('another probability in the solution'); return only(c => (h ? /^כן\./ : /^לא\. לשתי האפשרויות אין אותו סיכוי/).test(c)); }
    /* שלב 2 */
    case 'bag': { const B = V ? tally(readBag(V).map(b => b.c)) : inside(p), x = hue(qs); if (V && readBag(V).some(b => b.dim)) bad('the picture gives the answer'); if (!x.length || x.length >= Object.keys(B).length + (x.length < 2)) bad('all the colours fit'); need(V); lit.bag(x); return val(part(B, x)); }
    case 'nums': { const f = rule(qs), N = upTo(p); need(N === 6 && /קובייה/.test(p)); lit.dice(f); return val(share(N, f), 2000, range(1, N).filter(f)); }
    case 'letter': { const w = p.match(/המילה "([א-ת]+)"/)[1], x = qs.match(/האות ([א-ת])\?/)[1], end = { כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' }[x], k = [...w].filter(c => c === x).length; if ([...w].includes(end)) bad('the letter has two forms in the word'); if (k < 2) bad('a letter that does not repeat'); const e = ex.solution[0].t; if (digits(e)[0] !== w.length || (digits(e)[2] ?? (/פעמיים/.test(e) ? 2 : 0)) !== k) bad('the explanation counts another number'); return val(k / w.length); }
    case 'poll': { const R = readTall(V), q = R.find(r => r.cat === qs.match(/בחר ב([א-ת]+)\?/)[1]); return val(q.v / sum(R.map(r => r.v))); }
    case 'countBack': { const [N, q] = M.map(m => ev(m)); if (new Set(hue(p)).size !== 1) bad('more than one colour'); return val(N * q); }
    case 'totalBack': { const [k, q] = M.map(m => ev(m)), h = hue(p), rest = hue(qs)[0]; if (h[0] !== h[2] || h[1] === h[0] || (rest && rest !== h[1])) bad('the colours do not fit'); if (!rest && !/בסך הכול\?/.test(qs)) bad('what is asked?'); return val(rest ? k / q - k : k / q); }
    case 'twoBags': { const L = p.split('\n'), x = hue(L[2]).slice(0, 1), [a, b] = [L[0], L[1]].map(s => part(inside(s), x)); return only(c => (close(a, b) ? /לא משנה/ : a > b ? /משק א׳/ : /משק ב׳/).test(c)); }
    case 'change': { const B = inside(first(p)), x = hue(qs)[0], add = p.match(/עוד \$(\d+)\$ כדורים ([א-ת]+)/), eat = p.match(/אכלה? סוכרייה ([א-ת]+) אחת/), h = hue((add || eat).slice(-1)[0])[0]; B[h] += add ? +add[1] : -1; if (x !== h) bad('another colour is asked'); return val(part(B, [x])); }
    /* שלב 3 */
    case 'status': case 'value': {
      let v;
      if (/קובייה/.test(p)) v = share(6, rule(qs)); else if (/בשק/.test(p)) { const all = p.match(/בשק יש \$\d+\$ [א-ת]+, וכול[םן] ([א-ת]+)/); v = part(all ? { [hue(all[1])[0]]: n[0] } : inside(first(p)), hue(qs)); } else if (/^היום יום/.test(p)) { const t = p.match(/היום יום ([א-ת]+)/)[1], m = (qs.match(/מחר יהיה יום ([א-ת]+)/) || [])[1]; v = m ? +(DAYS[(DAYS.indexOf(t) + 1) % 7] === m) : /יירד גשם/.test(qs) ? 0.5 : NaN; } else { const c = digits(qs)[0]; v = [n[0], n[1]].filter(a => (/צעיר מגיל/.test(qs) ? a < c : a === c)).length / 2; }
      return C === 'value' ? val(v) : only(c => c === (v === 0 ? 'בלתי אפשרי' : v === 1 ? 'ודאי' : v > 0 && v < 1 ? 'אפשרי, אבל לא ודאי' : ''));
    }
    case 'cannot': return only(c => ev(c) < 0 || ev(c) > 1);
    case 'point': { const R = readLine(V), v = share(6, rule(qs)); if (R.map(q => q.name).join() !== 'א,ב,ג,ד' || R.some(q => q.on)) bad('the points are not in order'); if (sol.filter(isLine).some(s => readLine(s).some(q => q.on !== near(q.v, v)))) bad('another point is marked'); claims(ex, v).forEach(bad); return only(c => near(R.find(q => c === `הנקודה ${q.name}`).v, v)); }
    case 'backPoint': { const [q] = readLine(V); return only(c => near(share(6, rule(c)), q.v)); }
    case 'mostDie': { const f = c => share(6, rule(c)), P = ex.choices.map(f), m = /הכי פחות סביר/.test(p) ? Math.min(...P) : Math.max(...P); odds(f); for (const b of ex.solution) if (b.table && b.table.rows.some(r => !close(digits(r[1])[0], 6 * f(r[0])))) bad('the table counts another number'); return only(c => close(P[ex.choices.indexOf(c)], m)); }
    case 'say': { const q = ev(M[0]); if (q > 0.2 && q < 0.8) bad('it is not clear if this will happen'); return only(c => /^כנראה/.test(c) && / לא /.test(c.split(',')[0]) === q < 0.5); }
    case 'makeSure': { const x = hue(qs).slice(0, 1), want = /יהיה ודאי ש/.test(qs) ? 1 : /יהיה בלתי אפשרי ש/.test(qs) ? 0 : NaN; return only(c => { const B = inside(first(p)), h = hue(c)[0]; if (/^להוציא מהשק את כל/.test(c)) delete B[h]; else B[h] += digits(c)[0]; return part(B, x) === want; }); }
    case 'order': { const L = p.split('\n').slice(1, 4).map(s => { const t = s.slice(3), v = /מטבע|קובייה/.test(t) ? single(t, t) : part(inside(first(t)), hue(t.split('. ')[1])); return { n: s[0], v }; }).sort((a, b) => a.v - b.v); if (L[1].v - L[0].v < 0.1 || L[2].v - L[1].v < 0.1) bad('two chances that are too close'); if (!/מהסיכוי הקטן ביותר לסיכוי הגדול ביותר/.test(qs)) bad('which order?'); odds(c => L.find(q => q.n === c).v); if (ex.hints[1] !== `הסיכוי הקטן ביותר הוא של ${L[0].n}.`) bad('a wrong hint'); return only(c => c === L.map(q => q.n).join(', ')); }
    /* שלב 4 */
    case 'word': case 'bothWord': { const N = upTo(p), f = rule(qs); lit.dice(f); return val(share(N, f), 2000, range(1, N).filter(f)); }
    case 'wordList': { const f = rule(p.match(/"([^"]*)"/)[1]); claims(ex, null, range(1, 6).filter(f)).forEach(bad); return only(c => c === set(6, f)); }
    case 'tableWord': { const T = readT(V), [, w, s] = qs.match(/(לפחות|לכל היותר) (.*)\?/), k = digits(s)[0] ?? (/ אחד/.test(s) ? 1 : /^שני/.test(s) ? 2 : NaN), ok = T.v.map((x, i) => i).filter(i => (w === 'לפחות' ? T.v[i] >= k : T.v[i] <= k)); if (T.on.length || sol.map(readT).some(t => t.on.join() !== ok.join())) bad('other columns are marked'); return val(sum(ok.map(i => T.f[i])) / sum(T.f)); }
    case 'sameWord': { const N = upTo(p), q = p.match(/כמו "([^"]*)"/)[1], s = set(N, rule(q)); if (!s) bad('nothing fits'); return only(c => { if (c === `${q}.`) bad('the same sentence'); return set(N, rule(c)) === s; }); }
    case 'boundWord': { const N = upTo(p), q = p.match(/ההסתברות ש(.*?) היא/)[1], v = ev(M[M.length - 2]), R = range(1, N).filter(x => close(share(N, rule(q.replace('$x$', `$${x}$`))), v)); if (R.length !== 1 || !/\$x\$ הוא אחד מהמספרים שעל הכרטיסים/.test(p)) bad('more than one x'); return val(R[0]); }
    case 'slipWord': {
      const N = upTo(p), q = p.match(/אמרה?: "([^"]*)"\n/)[1], w = q.match(/ההסתברות ש(.*?) היא/)[1], f = rule(w), v = digits(w)[0], T = mathParts(q), said = T[T.length - 1], R = set(N, f), l = said.split(', ').map(Number), r = R.split(', ').map(Number); if (!close(ev(T[T.length - 2]), l.length / N)) bad('the list and the fraction do not fit');
      const lost = r.filter(x => !l.includes(x)), more = l.filter(x => !r.includes(x)), re = said === R ? /^אין טעות/ : !more.length && lost.join() === String(v) ? new RegExp(`לא ספרה? את \\$${v}\\$ עצמו`) : !lost.length && more.join() === String(v) ? new RegExp(`(?<!לא )ספרה? גם את \\$${v}\\$ עצמו`) : Math.max(...l) <= v && Math.min(...r) >= v ? /את המספרים הקטנים במקום את הגדולים/ : Math.min(...l) >= v && Math.max(...r) <= v ? /את המספרים הגדולים במקום את הקטנים/ : /x/; claims(ex, null, r).forEach(bad); return only(c => re.test(c));
    }
    /* שלב 5 */
    case 'not': { const v = ev(M[0]), [a, b] = p.split(/ היא \$/); if (/ לא /.test(a) || !/ לא /.test(qs)) bad('the question is not about the opposite'); for (const s of sol.filter(isStrip)) { const R = readStrip(s); if (!near(R[0].w / (R[0].w + R[1].w), v)) bad('the strip shows another number'); } return val(ex.pct ? 100 - 100 * v : 1 - v); }
    case 'notBag': { const x = hue(qs); if (!/ לא /.test(qs) || x.length !== 1) bad('which colour?'); const v = V ? part(tally(readBag(V).map(b => b.c)), x) : n[1] / n[0]; if (!V && hue(p).some(c => c !== x[0])) bad('two colours'); return val(1 - v); }
    case 'opposite': { const N = upTo(p), f = rule(p.match(/אם \*\*לא\*\* (.*), מה יצא\?/)[1]), s = set(N, x => !f(x)); return only(c => set(N, rule(c)) === s); }
    case 'third': { const [a, b] = p.split('. ').slice(1), all = hue(first(p)), v = M.map(m => ev(m)), h = hue(a), x = hue(qs)[0]; if (all.length !== 3 || !same([...h, x], all) || v.length !== 2) bad('the colours do not fit'); return val((1 - v[0] - v[1]) * (ex.pct ? 100 : 1)); }
    case 'rest': { const h = hue(p), x = hue(qs)[0]; if (new Set(h).size !== 3 || h[0] === x || !/שווה להסתברות שהוא יראה על/.test(p)) bad('the colours do not fit'); return val((100 - n[0]) / 2); }
    case 'manyTimes': { const m = p.match(/ההסתברות ש(\S+) [ית]נצח גדולה פי \$(\d+)\$ מההסתברות ש(\S+) [ית]נצח\. מה ההסתברות ש(\S+) [ית]נצח\?/), k = +m[2]; if (![m[1], m[3]].includes(m[4]) || m[1] === m[3] || !/תמיד (אחד|אחת) מה[םן] מנצחת?/.test(p)) bad('who?'); return val((m[4] === m[1] ? k : 1) / (k + 1)); }
    case 'backNot': { const [N, q] = M.map(m => ev(m)); if (new Set(hue(p)).size !== 1 || !/\*\*לא\*\*/.test(p) || / לא /.test(qs)) bad('what is asked?'); return val(N * (1 - q)); }
    case 'notCards': return val(share(upTo(p), rule(qs)));
    /* שלב 6 */
    case 'about': { const N = +p.match(/\$(\d+)\$ פעמים/)[1], v = single(p, qs); for (const t of [...ex.hints, ...ex.solution.map(b => b.t || '')]) for (const m of mathParts(t)) if (/^\{/.test(m) && !close(ev(m), v)) bad('another chance in the explanation: ' + t); return val(N * v); }
    case 'rate': { const q = +p.match(/\$(\d+)%\$/)[1], N = n.filter(v => v !== q).pop() ?? q; return val((q * N) / 100, 3000); }
    case 'exper': { if (n.length !== 2 || n[1] >= n[0]) bad('which numbers?'); return val((100 * n[1]) / n[0]); }
    case 'memory': if (/לא (ייצא|ייפול)/.test(qs)) bad('what is asked?'); return val(single(p, qs));
    case 'next': return only(c => c === 'לשניהם יש אותו סיכוי');
    case 'trust': { const R = [...p.matchAll(/(?:: |, ו?)([א-ת]+)(?: עש(?:ה|תה) אותו)? \$(\d+)\$ פעמים/g)].map(m => [m[1], +m[2]]), m = Math.max(...R.map(r => r[1])); if (R.length !== 3 || R.some(r => r[1] !== m && r[1] * 5 > m)) bad('numbers that are too close'); return only(c => R.some(r => r[1] === m && c === `של ${r[0]}`)); }
    case 'likely': { const N = +p.match(/\$(\d+)\$ פעמים/)[1], e = N * single(p, qs.length > 40 ? qs : p.split('. ').pop() + qs), D = ex.choices.map(c => Math.abs(digits(c)[0] - e)), s = [...D].sort((a, b) => a - b); if (s[1] < 4 * s[0] || ex.choices.some(c => digits(c)[0] > N)) bad('two numbers that fit'); return only(c => Math.abs(digits(c)[0] - e) === s[0]); }
    case 'exactly': { const N = +p.match(/\$(\d+)\$ פעמים/)[1], m = +qs.match(/בדיוק \$(\d+)\$ פעמים/)[1], e = N * single(p, qs.split(' בדיוק')[0]); if (!close(m, e)) bad('another number is asked'); return only(c => /^לא\. המספר כנראה יהיה קרוב/.test(c) && digits(c).every(v => v === m)); }
    case 'suspect': {
      const R = readTall(V).map(r => r.v), e = n[0] / 6, m = Math.max(...R), k = R.indexOf(m) + 1, far = Math.max(...R.map(v => Math.abs(v - e))) / e; if (R.length !== 6 || sum(R) !== n[0]) bad('the table does not add up');
      if (far > 0.12 && m < 1.5 * e) bad('it is not clear if the die is fair'); const t = digits(ex.solution[ex.solution.length - 1].t); if (far <= 0.12 ? t.join() !== String(e) : t.join() !== [k, m, e].join()) bad('other numbers in the explanation'); return only(c => (far <= 0.12 ? /^כן\./ : new RegExp(`^לא\\. \\$${k}\\$ יצא הרבה יותר`)).test(c));
    }
    case 'guessBag': { const [T, N, k] = n, v = (k / N) * T; if (Math.abs(v - Math.round(v)) > 0.25 || hue(p)[2] !== hue(qs)[0]) bad('it is not clear how many'); return val(Math.round(v)); }
    /* שלב 7 */
    case 'all': { const k = [...p.matchAll(/מטבע|קובייה|סביבון|שתי קוביות/g)].flatMap(m => ({ מטבע: 2, קובייה: 6, סביבון: 4, 'שתי קוביות': [6, 6] })[m[0]]), l = k.length ? k : n; if (l.length !== 2) bad('two numbers are needed'); return val(l[0] * l[1]); }
    case 'fillGrid': { const B = ex.boxes, x = plain(B.head[0]) === '$*$', num = s => +s.replace(/\$/g, ''), cols = B.head.slice(1).map(num), f = (a, b) => (x ? a * b : a + b), want = []; if (x !== /כופלים את שני/.test(p) || B.rows.length !== n[1] || cols.length !== n[3]) bad('the table does not fit the question'); for (const r of B.rows) r.slice(1).forEach((c, j) => { const v = f(num(r[0]), cols[j]); if (c == null) want.push(v); else if (num(c) !== v) bad('a wrong number in the table'); }); return checkBoxesQ(g, lv, ex, want); }
    case 'coins2': { const f = coinRule(qs), S = ['עץ', 'פלי'], cells = V ? readGrid(V).cells : S.flatMap(a => S.map(b => ({ a, b }))); if (cells.length !== 4 || cells.some(c => c.on)) bad('the table is not of two coins'); need(1); lit.grid(f); return val(cells.filter(c => f(c.a, c.b)).length / 4); }
    case 'grid': { const f = rule(qs), G = V && readGrid(V), cells = G ? G.cells.map(c => +c.s) : D6.map(([a, b]) => a + b); if (!/הסכום יהיה/.test(qs) || cells.length !== 36 || (G && (G.sign !== '+' || G.cells.some(c => c.on)))) bad('the table does not fit the question'); need(1); lit.grid((a, b) => f(+a + +b)); return val(cells.filter(f).length / 36); }
    case 'pair': { const f = diceRule(qs), G = V && readGrid(V); if (G && (G.sign !== '' || G.cells.length !== 36 || G.cells.some(c => c.on))) bad('the table does not fit the question'); need(1); lit.grid((a, b) => f(+a, +b)); return val((G ? G.cells.filter(c => f(...c.s.split(', ').map(Number))) : D6.filter(([a, b]) => f(a, b))).length / 36); }
    case 'small': { const f = rule(qs), G = readGrid(V), x = /המכפלה/.test(qs), up = [...p.matchAll(/המספרים \$1\$ (?:עד |ו־)\$(\d+)\$/g)].map(m => +m[1]); if ((G.sign === '·') !== x || x !== /המכפלה של שני המספרים/.test(p) || up.join() !== [G.rows, G.cols].join() || G.cells.some(c => c.on)) bad('the table does not fit the question'); need(1); lit.grid((a, b) => f(x ? a * b : +a + +b)); return val(G.cells.filter(c => f(+c.s)).length / G.cells.length); }
    case 'bestSum': { const W = ex.choices.map(c => ways(+c)), m = /הכי פחות סביר/.test(qs) ? Math.min(...W) : Math.max(...W); odds(c => ways(digits(c)[0]) / 36); need(1); lit.grid((a, b) => +a + +b === +right); return only(c => ways(+c) === m); }
    case 'twoSums': { const [s, t] = digits(qs), k = ways(s) - ways(t); lit.grid((a, b) => [s, t].includes(+a + +b)); return only(c => (k === 0 ? /אותו סיכוי/.test(c) : c === `שהסכום יהיה $${k > 0 ? s : t}$`)); }
    case 'game': {
      const [, a, A, b, B] = p.match(/([א-ת]+) מנצחת? אם (.*?), ו([א-ת]+) מנצחת? אם (.*?)\. למי/), f = diceRule(A), h = diceRule(B), k = D6.filter(([x, y]) => f(x, y)).length; if (h ? D6.some(([x, y]) => f(x, y) === h(x, y)) : !/הסכום הוא מספר אחר/.test(B)) bad('two that win together, or no one'); need(1); lit.grid((x, y) => f(+x, +y));
      return only(c => (k === 18 ? /אותו סיכוי, והמשחק הוגן/.test(c) : c === `ל${k > 18 ? a : b}`));
    }
    /* שלב 8 */
    case 'branch': { const D = stages(p), T = readTree(V), all = [...T.map(a => [a, D[0]]), ...T.flatMap(a => a.kids.map(b => [b, D[1]]))], miss = all.filter(([b]) => b.p == null); treeSlips(V, D).forEach(bad); if (miss.length !== 1) bad('one number should be missing'); const [b, S] = miss[0]; return val(sum(S.filter(([v]) => nodeRule(b.name, S)(v)).map(q => q[1]))); }
    case 'path': case 'sum': { const D = stages(p), f = pairRule(qs); if (V) treeSlips(V, D).forEach(bad); need(1); lit.tree(D, ex.solution.some(s => /^רק דרך אחת לא מתאימה/.test(s.t || '')) ? (u, v) => !f(u, v) : f); if (!sol.some(isTree)) bad('no tree in the solution'); return val(chance2(D, f)); }
    case 'calc': { const D = stages(p), f = pairRule(qs), v = chance2(D, f); lit.tree(D, f); return only(c => close(ev(c), v)); }
    case 'overOne': { const L = p.split('\n'), [l, r] = L[1].replace(/\$/g, '').split(' = '), D = stages(L[0]), q = pairRule(L[0].split('את ההסתברות ')[1]); if (!close(ev(l), ev(r)) || ev(r) <= 1) bad('the wrong answer is not above 1'); if (!close(ev(lastLine(ex).split(' = ')[0]), chance2(D, q))) bad('another calculation in the solution'); return only(c => new RegExp(`^\\$${r.replace(/[{}]/g, '\\$&')}\\$ גדול מ־\\$1\\$`).test(c)); }
    case 'three': if (!/שלוש/.test(p) || !/(בכל שלוש הפעמים|כל שלושת הכדורים)/.test(qs)) bad('three times?'); return val(single(p, qs) ** 3);
    case 'lost': { const [a, e] = M.map(m => ev(m)); if (e >= a) bad('the product is larger than the first number'); return val(e / a); }
    /* שלב 9 */
    case 'paths': { const q = p.match(/רוצים לדעת מה ההסתברות (.*?)\. אילו דרכים/)[1], D = stages(p), f = pairRule(q), side = (s, S) => S.map(r => r[0]).find(v => nodeRule(s, S)(v)); treeSlips(V, D).forEach(bad); lit.tree(D, f); return only(c => same(c.replace(/\.$/, '').split('; ').map(s => { const [u, v] = s.split(' ואז '); return `${side(u, D[0])}${side(v, D[1])}`; }), D[0].flatMap(([u]) => D[1].filter(([v]) => f(u, v)).map(([v]) => `${u}${v}`)))); }
    case 'colourGame': { const [, a, A, b, B] = p.match(/([א-ת]+) מנצחת? אם (.*?), ו([א-ת]+) מנצחת? אם (.*?)\. למי/), D = stages(p), f = pairRule(A), v = chance2(D, f), h = /כל דבר אחר/.test(B) ? null : pairRule(B); if (h && !close(chance2(D, h) + v, 1)) bad('two that win together, or no one'); lit.tree(D, f); return only(c => (close(v, 1 / 2) ? /אותו סיכוי/.test(c) : c === `ל${v > 1 / 2 ? a : b}`)); }
    case 'threeSome': if (!/שלוש פעמים/.test(p) || !/שלפחות פעם אחת/.test(qs)) bad('three times?'); return val(1 - (1 - single(p, qs)) ** 3);
    default: bad('a question that is not checked: ' + C);
  }
}

run({ GEN, TEST_PLAN, UNIT }, each, { types: ex => Object.keys(ex.check)[0] });
let slips = 0;
for (const s of UNIT.steps) for (const b of s.lesson) if (b.svg) { const w = picSlips(b.svg); if (w.length) { slips++; console.log(`FAIL lesson "${s.title}": ${w}`); } }
finish(slips);
