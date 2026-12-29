// "היקף ושטח": כל תשובה מחושבת כאן בנפרד מהאתר. התשובות נמדדות מתוך הציור עצמו (lib_shape.mjs): קנה המידה נלקח מהאורכים שכתובים בו,
// ולפיו מודדים את ההיקף, את השטח ואת הצלע שמסומנת בסימן שאלה. בסיפורים קוראים גם את המספרים שבשאלה.
// node test_area.mjs [כמה שאלות בכל רמה] [שם של מחולל אחד]
import * as AREA from '../../area.js';
import { run, finish, fail, close, ev, plainNum, mathParts, checkNumber, checkNumbers, checkBoxesQ, checkChoiceList } from './lib_check.mjs';
import { read, svgs, shapeSlips, shoelace, dist, near, loop } from './lib_shape.mjs';

const clean = s => String(s).replace(/\u00a0/g, ' ').replace(/\u2060/g, '');
const nums = s => mathParts(clean(s)).map(plainNum).filter(q => /^\d+(\.\d+)?$/.test(q)).map(Number);
const per = F => F.around / F.k, area = F => F.painted / F.k ** 2, box = F => { const p = F.fills.flatMap(f => f.p).concat(F.outline.flatMap(l => l.p)), [x, y] = [p.map(q => q[0]), p.map(q => q[1])]; return (Math.max(...x) - Math.min(...x)) * (Math.max(...y) - Math.min(...y)); };
const byGrid = F => F.painted / F.step ** 2;
const TIMES = { פעמיים: 2, 'שלוש פעמים': 3, 'ארבע פעמים': 4 }, WORDS = { 'מטר אחד': 1, ארבעה: 4 };
const say = s => { for (const k in WORDS) if (clean(s).includes(k)) return WORDS[k]; };
class Bad extends Error {}
const same = (a, b, what) => { if (!near(a, b, 0.015)) throw new Bad(`${what}: written ${b}, measured ${a.toFixed(2)}`); };
// האורך של הקו שמסומן בסימן שאלה. k: כמה פיקסלים ביחידה אחת. v: התשובה של האתר, כדי לבחור בין קו שלם לחלק שלו
const ask = (F, k, v) => { const l = F.labels.filter(q => q.s === '?'); if (!l.length) throw new Bad('no "?" in the picture'); for (const q of l) { const m = q.lens.map(x => x / k); if (!m.some(x => near(x, v, 0.02))) throw new Bad(`"?" is beside ${[...new Set(m.map(x => x.toFixed(1)))].slice(0, 4)}, the answer is ${v}`); } return v; };
const P = F => per(F), A = F => area(F), G = F => byGrid(F);
const qPer = (F, T, v) => { same(per(F), T[0], 'perimeter'); return ask(F, F.k, v); }, qArea = (F, T, v) => { same(area(F), T[0], 'area'); return ask(F, F.k, v); };
const byText = (F, T, v) => ask(F, Math.sqrt(F.painted / T[0]), v); // בציור אין אורכים, רק השטח ידוע

/* ---------- מה צריכה להיות התשובה, לפי הציור והמספרים שבשאלה ---------- */
// F: הציור הראשון. T: המספרים שבשאלה, לפי הסדר. v: התשובה של האתר. all: כל הציורים. s: השאלה
const WANT = {
  per: {
    tri: P, rect: P, square: P, quad: P, ribbon: P, iso: P, regular: P, inside: P, mixed: P,
    invSquare: (F, T, v) => ask(F, F.around / T[0], v), invRect: qPer, invTri: qPer, invIso: qPer,
    laps: (F, T, v, all, s) => per(F) * TIMES[Object.keys(TIMES).find(k => s.includes(k))],
    wire: (F, T, v, [a, b]) => { same(a.lens[0].v, T[0], 'side'); if (!b.q || a.q) throw new Bad('the "?" is not in the second picture'); return per(a) / b.outline.length; },
    compare: (F, T, v, [a, b], s) => { const d = per(a) - per(b), big = s.includes('ההיקף של הריבוע גדול'); if (d > 0 !== big) throw new Bad('the other shape is bigger'); if (!near(dist(...a.outline[0].p), dist(...a.outline[1].p))) throw new Bad('the first shape is not a square'); return Math.abs(d); },
    gate: (F, T, v, all, s) => per(F) - (T[0] ?? say(s)),
  },
  steps: { all: P, per: P, squares: (F, T) => { same(shoelace(loop(F)) / F.k ** 2, T[0] * T[1] ** 2, 'number of squares'); return per(F); }, stairs: P, notch: P, fence: P, outer: P, inv: qPer, flat: (F, T, v) => ask(F, F.k, v), tall: (F, T, v) => ask(F, F.k, v), both: (F, T, v) => ask(F, F.k, v) },
  count: {
    count: F => F.count, shape: F => F.count, halves: F => F.count, hole: F => F.count, odd: F => F.count,
    edge: F => shoelace(loop(F)) / shoelace(F.cells[0].p), missing: F => shoelace(loop(F)) / shoelace(F.cells[0].p) - F.count,
    words: (F, T) => T[1] * T[2], big: (F, T) => { same(F.lens[0].v, T[0], 'side of a square'); same(F.lens[0].lens[0], F.step, 'grid'); return F.count * T[0] ** 2; },
  },
  rect: {
    rect: A, square: A, cover: A, dec: A, split: A, inv: qArea, root: byText, mixed: (F, T) => T[0] * 100 * T[1], sqPer: (F, T) => (T[0] / 4) ** 2,
    fit: (F, T) => { same(Math.sqrt(shoelace(F.fills.find(f => f.cls === 'c3').p)) / F.k, T[0], 'small square'); return area(F) / T[0] ** 2; },
  },
  vs: {
    table: F => [per(F), area(F)], grid: F => [F.around / F.step, F.count], story: (F, T, v, all, s) => (/מ״ר של/.test(s) ? area(F) : per(F)),
    double: (F, T, v, [a, b], s) => { same(per(b) / per(a), T[0], 'every side'); return /ההיקף/.test(s) ? per(b) / per(a) : area(b) / area(a); },
    toPer: (F, T) => { same(area(F), T[0], 'area'); return per(F); }, toArea: (F, T) => { same(per(F), T[0], 'perimeter'); return area(F); },
    longer: F => shoelace(F.fills.find(f => f.cls === 'alt').p) / F.k ** 2,
  },
  right: { legs: A, three: A, turned: A, odd: A, story: A, grid: G, half: (F, T) => (F.painted / box(F)) * T[0], inv: qArea, perTri: (F, T) => { same(per(F), T[0], 'perimeter'); return area(F); }, halfSq: byText },
  para: { base: A, slant: A, outside: A, turned: A, story: A, grid: G, same: (F, T, v, [a, b]) => (T[0] * b.painted) / a.painted, inv: qArea, both: F => [per(F), area(F)], pairs: (F, T, v) => ask(F, F.k, v) },
  tri: { inside: A, outside: A, sides: A, turned: A, story: A, grid: G, halfPar: (F, T) => { const l = F.outline.slice(0, 4); return (F.painted / shoelace(l.map(q => q.p[0]))) * T[0]; }, inv: qArea, pairs: (F, T, v) => ask(F, F.k, v), quad: (F, T) => { if (!F.lines.some(l => near(dist(...l.p) / F.k, T[0], 0.02))) throw new Bad('no line of this length'); return area(F); } },
  trap: { parts: A, base: A, split: A, sides: A, turned: A, story: A, grid: G, invH: qArea, invB: qArea, both: F => [per(F), area(F)] },
  dia: {
    diag: A, halves: F => (2 * F.lens[0].v * 2 * F.lens[1].v) / 2, kite: A, asPara: A, story: A, square: A, grid: G, inv: qArea, sqInv: byText, both: F => [per(F), area(F)],
    boxed: (F, T) => (F.painted / shoelace(F.outline.slice(0, 4).map(l => l.p[0]))) * T[0], four: (F, T) => (shoelace(F.outline.slice(0, 4).map(l => l.p[0])) / F.painted) * T[0],
  },
  mix: {
    two: A, house: A, hole: A, full: A, gap: A, tee: A, corner: A, shade: A, plus: A, inv: qArea, both: F => [per(F), area(F)],
    path: (F, T, v, all, s) => { const w = T[2] ?? say(s); same(box(F) / F.k ** 2, (T[0] + 2 * w) * (T[1] + 2 * w), 'pool and path'); return area(F); },
    frame: (F, T) => { same((F.painted / F.k ** 2) + (T[1] - 2 * T[0]) * (T[2] - 2 * T[0]), T[1] * T[2], 'frame'); return box(F) / F.k ** 2 - area(F); },
  },
  story: {
    cost: (F, T) => area(F) * T[2], fence: (F, T) => per(F) * T[2], four: (F, T, v, all, s) => area(F) * say(s), bags: (F, T) => area(F) / T[0], paint: (F, T) => { same(area(F), T[0] * T[1] - T[2] * T[3], 'wall'); return area(F) / T[4]; },
    tiles: (F, T) => area(F) / (T[2] / 100) ** 2, toCm: (F, T) => { same(area(F), 1e4, 'a square metre'); return T[0] * area(F); }, toM: (F, T) => T[0] / T[1], dunam: (F, T) => area(F) / T[0], sail: (F, T) => area(F) * T[2],
    waste: (F, T, v, all, s) => area(F) * (1 + +clean(s).match(/\$(\d+)%\$/)[1] / 100), walls: (F, T) => { same(area(F), 2 * (T[0] + T[1]) * T[2], 'four walls'); return area(F) - T[3]; },
    total: (F, T) => area(F) * T[2] + per(F) * T[3], budget: (F, T, v) => { same(area(F), T[2] / T[1], 'area'); return ask(F, F.k, v); }, pathCost: (F, T) => { same(box(F) / F.k ** 2, (T[0] + 2) * (T[1] + 2), 'pool and path'); return area(F) * T[2]; },
  },
};

/* ---------- תשובות לבחירה ---------- */
const mark = (F, a, b) => F.ticks.filter(t => { const m = [(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2]; return Math.abs(dist(a, m) + dist(m, b) - dist(a, b)) < 0.8; }).length;
const sidesOf = F => F.outline.map(l => ({ p: l.p, len: dist(...l.p), n: mark(F, ...l.p) }));
const letterAt = (F, p) => Object.entries(F.names).reduce((b, [n, q]) => (dist(q, p) < b[1] ? [n, dist(q, p)] : b), ['', 1e9])[0];
// הקו הצבוע הוא הגובה: הוא מגיע לקו של הצלע התחתונה בזווית ישרה, ויוצא מהפינה שמולה או מהצלע שמולה
const isHeight = F => { const [hot] = F.lines.filter(l => l.cls === 'on'), y = Math.max(...F.outline.flatMap(l => l.p.map(q => q[1]))), top = Math.min(...F.outline.flatMap(l => l.p.map(q => q[1]))), ys = hot.p.map(q => q[1]); return Math.abs(hot.p[0][0] - hot.p[1][0]) < 0.5 && Math.abs(Math.max(...ys) - y) < 0.6 && Math.abs(Math.min(...ys) - top) < 0.6; };
const BIG = /הרצפה של הכיתה|מגרש|קיר|פארק/, SMALL = /בול|דף|טלפון|קלף/, AROUND = /מסביב/, COVER = /לכסות|לצבוע|לשתול/;
// איזו מהתשובות נכונה. מחזיר פונקציה שבודקת תשובה אחת
const RIGHT = {
  per: { pick: (F, T, all, s) => c => near(per(read(c)), T[0], 0.012) },
  steps: { cut: (F, T, [a, b]) => { const d = per(b) - per(a); return c => (Math.abs(d) < 0.3 ? /נשאר/ : d > 0 ? /גדל/ : /קטן/).test(c); } },
  count: {
    unit: (F, T, all, s) => { if (BIG.test(s) === SMALL.test(s)) throw new Bad('is it big or small?'); return c => c.startsWith(BIG.test(s) ? 'מ״ר' : 'סמ״ר'); },
    meaning: (F, T, all, s) => c => c.includes(`$${T[0]}$ ריבועים`) && c.includes(/סמ״ר/.test(s) ? 'סנטימטר אחד' : 'מטר אחד'),
    compare: (F, T, [a, b]) => c => (a.count === b.count ? /שווים/ : a.count > b.count ? /א׳/ : /ב׳/).test(c),
    pickArea: (F, T) => c => read(c).count === T[1], move: (F, T, [a, b]) => c => (a.count === b.count ? /לא השתנה/ : /גדל|קטן/).test(c),
  },
  rect: { expr: F => c => close(ev(c), Math.round(area(F))) },
  vs: {
    need: (F, T, all, s) => { if (AROUND.test(s) === COVER.test(s)) throw new Bad('around or inside?'); return c => c.includes(AROUND.test(s) ? 'ההיקף' : 'השטח'); },
    unit: (F, T, all, s) => { const w = clean(s).split('מה ')[1].startsWith('ההיקף'), m = clean(s).match(/\$(\d+)\$ (מ״ר|סמ״ר|מ׳|ס״מ)/g).find(q => /ר$/.test(q) !== w); return c => clean(c) === m; },
    what: (F, T, all, s) => { const v = ev(clean(s).split('$')[1].split('=')[1]); return c => (near(v, area(F), 0.01) ? /^את השטח/ : near(v, per(F), 0.01) ? /^את ההיקף/ : /^לא/).test(c); },
    sameArea: (F, T, [a, b]) => { [a, b].forEach(q => same(area(q), T[0], 'area')); return c => (per(a) > per(b) ? /א׳/ : /ב׳/).test(c); },
    samePer: (F, T, all, s, ex) => { const l = ex.choices.map(c => read(c)); l.forEach(q => same(per(q), T[0], 'perimeter')); const m = Math.max(...l.map(area)); return c => area(read(c)) > m - 0.4; },
    cut: (F, T, [a, b]) => { same(per(b), per(a), 'perimeter after the cut'); if (!(area(b) < area(a) - 1)) throw new Bad('the area did not change'); return c => c === 'ההיקף לא השתנה, והשטח קטן'; },
  },
  right: { expr: F => c => near(ev(c), area(F), 0.01), compare: (F, T, [a, b]) => { const d = area(a) - area(b); return c => (Math.abs(d) < 0.3 ? /שווים/ : d > 0 ? /לריבוע/ : /למשולש/).test(c); } },
  para: { which: () => c => isHeight(read(c)), expr: F => c => near(ev(c), area(F), 0.01), push: (F, T, [a, b]) => { same(per(b), per(a), 'perimeter after the push'); if (!(shoelace(loop(b)) / b.k ** 2 < shoelace(loop(a)) / a.k ** 2 - 1)) throw new Bad('the area did not change'); return c => c === 'ההיקף לא השתנה, והשטח קטן'; } },
  tri: { which: () => c => isHeight(read(c)), expr: F => c => near(ev(c), area(F), 0.01), same: (F, T, [a, b]) => { const d = area(a) - area(b); return c => (Math.abs(d) < 0.3 ? /שווים/ : d > 0 ? /א׳/ : /ב׳/).test(c); } },
  trap: {
    expr: F => c => near(ev(c), area(F), 0.01),
    names: F => { const l = F.outline.map(q => ({ n: q.p.map(p => letterAt(F, p)).sort().join(''), d: Math.atan2(q.p[1][1] - q.p[0][1], q.p[1][0] - q.p[0][0]) })), par = []; l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (Math.abs(Math.sin(a.d - b.d)) < 0.02) par.push(a.n, b.n); })); if (par.length !== 2) throw new Bad('not one pair of parallel sides'); return c => mathParts(c).map(n => [...n].sort().join('')).sort().join() === par.sort().join(); },
  },
  dia: {
    expr: F => c => near(ev(c), area(F), 0.01),
    which: (F, T, all, s) => c => { const Q = read(c), S = sidesOf(Q), [a, b, d, e] = S.map(q => q.n); for (const x of S) for (const y of S) if (x.n && x.n === y.n && !near(x.len, y.len, 0.02)) throw new Bad('marks on sides that are not equal'); return /מעוין/.test(s) ? a && a === b && b === d && d === e : a && b && a !== d && ((a === b && d === e) || (b === d && a === e)); },
  },
  mix: { expr: F => c => close(ev(c), Math.round(area(F))) },
  story: { cheaper: (F, T) => { const b = (100 / T[1]) ** 2 * T[3]; return c => (T[0] < b ? /א׳/ : T[0] > b ? /ב׳/ : /שווה/).test(c); } },
};
// חישוב שכתוב בשאלה: האם הוא נכון, ואם לא, מה הטעות. כל תשובה נבדקת לפי מה שכתוב בה
function slip(F, line, c) {
  const [l, r] = line.split('='), v = ev(l), a = area(F), p = per(F), n = l.match(/\d+(\.\d+)?/g).map(Number), is = (x, y) => near(x, y, 0.008), of = F.lens.map(q => q.v), slants = F.outline.filter(q => Math.min(Math.abs(q.p[0][0] - q.p[1][0]), Math.abs(q.p[0][1] - q.p[1][1])) > 3).map(q => dist(...q.p) / F.k), goal = /ההיקף שלה/.test(F.s) ? p : a;
  if (!close(v, ev(r))) throw new Bad('the line itself is not equal: ' + line);
  if (/^אין טעות/.test(c)) return is(v, goal);
  if (is(v, goal)) return false;
  if (/זה ההיקף/.test(c)) return is(v, p) && /^[^*]*$|4 \*/.test(l);
  const times = l.includes('*'), half = l.includes('{1/2}'), slant = times && slants.some(s => n.some(q => near(q, s, 0.015)));
  if (/שני מלבנים כאלה/.test(c)) return is(v, 2 * a) && times;
  if (/חצי מהמלבן, ולא של כולו/.test(c)) return is(v, a / 2) && times;
  if (/לכפול את האורך ברוחב, ולא לחבר/.test(c)) return !times; // נכון תמיד כשחיברו, ולכן כשחיברו את כל ארבע הצלעות התשובה הזו לא יכולה להופיע ליד "זה ההיקף"
  if (/זה השטח של מלבן שלם, וצריך לקחת חצי/.test(c)) return is(v, 2 * a) && times;
  if (/(כפלה?) בצלע הארוכה/.test(c)) return times && n.includes(Math.max(...of));
  if (/(כפלה?) בצלע ה?אלכסונית, וצריך לכפול בגובה/.test(c)) return slant;
  if (/(לקחה?) חצי, ובמקבילית לא לוקחים/.test(c)) return half && is(v, a / 2);
  if (/(כפלה?) בסיס בגובה, ושכחה? לקחת חצי|(כפלה?) אלכסון באלכסון, ושכחה? לקחת חצי/.test(c)) return times && !half && is(v, 2 * a);
  if (/(שכחה?) לקחת חצי$/.test(c)) return times && !half;
  if (/רק בבסיס אחד, וצריך לחבר/.test(c)) return times && !l.includes('(');
  if (/(כפלה?) צלע בצלע/.test(c)) return times && n.length === 2 && n[0] === n[1] && slants.some(s => near(s, n[0], 0.015));
  if (/נספר פעמיים/.test(c)) return v > a && !is(v, box(F) / F.k ** 2) && l.includes('*');
  if (/מלבן שלם, וצריך להוריד/.test(c)) return is(v, box(F) / F.k ** 2);
  if (/רק את הצלעות שכתוב לידן/.test(c)) return is(v, of.reduce((x, y) => x + y, 0)) && !l.includes('*');
  if (/צלע אחת פעמיים/.test(c)) return F.outline.some(q => Math.abs(v - p - dist(...q.p) / F.k) < 0.2) && !is(v, of.reduce((x, y) => x + y, 0));
  if (/לכפול את הצלעות, ולא לחבר/.test(c)) return false; // בהיקף מחברים, ולכן זו אף פעם לא הטעות
  throw new Bad('a mistake that the test does not know: ' + c);
}

/* ---------- הבדיקה של כל שאלה ---------- */
const kindsSeen = {};
function each(g, lv, ex) {
  const id = ex.check?.k, s = clean(ex.prompt), T = nums(ex.prompt), v = ex.answer?.valueOf?.(); (kindsSeen[g] ||= new Set()).add(id);
  checkNumbers(g, lv, ex);
  try {
    const mixedUnits = q => /[\d.] מ׳</.test(q) && /ס״מ</.test(q), all = svgs(ex.visual || '').map(q => read(q, { unit: mixedUnits(q) ? 'ס״מ' : undefined }));
    all.forEach(F => { F.s = s; });
    for (const [where, h] of [['picture', ex.visual], ...ex.solution.map(b => ['solution picture', b.svg]), ...(ex.choiceSvg ? ex.choices.map(c => ['choice picture', c]) : [])]) for (const q of svgs(h || '')) for (const w of shapeSlips(q, { unit: mixedUnits(q) ? 'ס״מ' : undefined })) fail(g, lv, `${id}, ${where}: ${w}`, ex);
    // מה שכתוב בתוך הצורה הוא באמת השטח שלה
    for (const F of all) for (const l of F.labels) if (l.area && F.k && !/[\d.] מ״ר/.test(l.s)) same(area(F), l.area, 'the area inside');
    // כשההיקף והשטח הם אותו מספר, מי שמתבלבל ביניהם לא יגלה את זה. בודקים רק צורות שאפשר לדעת את ההיקף שלהן: כל הצלעות כתובות, או שכל הפינות ישרות
    const F0 = all[0], ring = F0 && F0.k && !F0.step && !/per|steps/.test(g) && loop(F0), told = ring && (F0.outline.every(l => F0.lens.some(q => q.lines.includes(l))) || F0.outline.every(l => Math.min(Math.abs(l.p[0][0] - l.p[1][0]), Math.abs(l.p[0][1] - l.p[1][1])) < 0.5));
    if (told && near(F0.around / F0.k, shoelace(ring) / F0.k ** 2, 0.004)) fail(g, lv, `${id}: the perimeter and the area are the same number`, ex);
    if (ex.kind === 'choice') {
      if (!checkChoiceList(g, lv, ex, { min: 3 })) return;
      const test = id === 'mistake' ? c => slip(all[0], clean(s.split('$')[1]), clean(c)) : RIGHT[g]?.[id] && (f => c => f(ex.choiceSvg ? c : clean(c)))(RIGHT[g][id](all[0], T, all, s, ex));
      if (!test) return fail(g, lv, 'no check for the choices of ' + id, ex);
      const ok = ex.choices.map(c => !!test(c)), n = ok.filter(Boolean).length;
      if (n !== 1 || !ok[ex.correct]) fail(g, lv, `${id}: marked ${ex.correct + 1}, but the right choices are ${ok.map((q, i) => (q ? i + 1 : 0)).filter(Boolean).join() || 'none'}`, ex);
      return;
    }
    const f = WANT[g]?.[id]; if (!f) return fail(g, lv, 'no check for ' + id, ex);
    const w = f(all[0], T, v, all, s);
    if (Array.isArray(w)) {
      const own = ex.answer.vals.map(q => q.valueOf()); own.forEach((q, i) => { if (!near(w[i], q, 0.012)) fail(g, lv, `${id}: box ${i + 1} is ${q}, measured ${w[i].toFixed(2)}`, ex); });
      return checkBoxesQ(g, lv, ex, own, { max: 1000 });
    }
    if (!near(w, v, 0.012) || (v < 60 && Math.abs(w - v) > 0.34)) fail(g, lv, `${id}: the answer is ${v}, measured ${w.toFixed(2)}`, ex);
    checkNumber(g, lv, ex, { max: 1e5 });
  } catch (e) { if (!(e instanceof Bad)) throw e; fail(g, lv, `${id}: ${e.message}`, ex); }
}
const [mod, KEY] = [{ GEN: AREA.GEN, TEST_PLAN: AREA.TEST_PLAN, UNIT: AREA.UNIT }, 'KINDS'];
run(mod, each, { variety: 40 });
// כל סוג של שאלה באמת הופיע
for (const [g, K] of Object.entries(AREA[KEY])) if (kindsSeen[g]) for (const k of Object.keys(K)) if (!kindsSeen[g].has(k)) fail(g, 0, `the kind ${k} never appears`, { prompt: '' });
// הציורים שבהסברים
for (const st of AREA.UNIT.steps) for (const b of st.lesson) for (const q of svgs(b.svg || '')) for (const w of shapeSlips(q)) fail('lesson', 0, `${st.title}: ${w}`, { prompt: b.t || '' });
finish();
