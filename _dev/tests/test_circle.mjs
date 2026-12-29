// "מעגל ועיגול": כל תשובה מחושבת כאן בנפרד מהאתר. מה שמצויר נמדד מתוך הציור (lib_shape.mjs): קנה המידה נלקח מהאורכים שכתובים בו,
// ולפיו מודדים את הרדיוס, את הקו העגול ואת השטח הצבוע. בסיפורים בלי ציור, המילים שבשאלה אומרות אם המספר הוא הרדיוס או הקוטר.
// node test_circle.mjs [כמה שאלות בכל רמה] [שם של מחולל אחד]
import * as CIRCLE from '../../circle.js';
import { checkAnswer } from '../../exercises.js';
import { run, finish, fail, close, ev, plainNum, mathParts, checkNumber, checkNumbers, checkBoxesQ, checkChoiceList } from './lib_check.mjs';
import { read, svgs, shapeSlips, shoelace, dist, near } from './lib_shape.mjs';

const PI = Math.PI, P3 = 3.14;
const clean = s => String(s).replace(/\u00a0/g, ' ').replace(/\u2060/g, '');
const nums = s => mathParts(clean(s)).map(plainNum).filter(q => /^\d+(\.\d+)?π?$/.test(q) && q !== 'π' && q !== '3.14').map(parseFloat); // 12π נקרא 12. ה־3.14 של "חשבו עם 3.14" לא נספר
class Bad extends Error {}
const same = (a, b, what) => { if (!near(a, b, 0.012)) throw new Bad(`${what}: written ${b}, measured ${a.toFixed(2)}`); };
const only = (list, what) => { if (list.length !== 1) throw new Bad(`${list.length} of ${what}, expected one`); return list[0]; };

/* ---------- מה מודדים בציור ---------- */
const C = F => F.arcs.reduce((b, a) => (a.r > b.r ? a : b)); // הקו העגול הגדול
const R = F => C(F).r / F.k, drawn = F => F.arcs.filter(a => a.cls !== 'dash');
const alt = F => (F.discs.filter(d => d.cls === 'alt').reduce((t, d) => t + d.area, 0) + F.fills.filter(f => f.cls === 'alt').reduce((t, f) => t + shoelace(f.p), 0)) / F.k ** 2; // כל מה שצבוע בכתום
const round = F => drawn(F).reduce((t, a) => t + a.len, 0) / F.k, straight = F => F.outline.reduce((t, l) => t + dist(...l.p), 0) / F.k;
const ask = (F, k, v) => { const q = only(F.labels.filter(l => l.s === '?'), '"?" in the picture'), m = q.lens.map(x => x / k); if (!m.some(x => near(x, v, 0.012))) throw new Bad(`"?" is beside ${[...new Set(m.map(x => x.toFixed(2)))].slice(0, 4)}, the answer is ${v}`); return v; };
const nameAt = (F, p) => Object.entries(F.names).reduce((b, [n, q]) => (dist(q, p) < b[1] ? [n, dist(q, p)] : b), ['', 24])[0]; // האות שליד נקודה
const line = (F, name) => only(F.lines.filter(l => l.p.map(p => nameAt(F, p)).sort().join('') === [...name].sort().join('')), 'lines called ' + name);
const onC = (F, p) => Math.abs(dist(p, C(F).c) - C(F).r) < 0.8, atO = (F, p) => dist(p, C(F).c) < 0.8;
const passes = (F, [a, b]) => { const o = C(F).c; return Math.abs(dist(a, o) + dist(o, b) - dist(a, b)) < 0.3; }; // הקטע עובר דרך המרכז
const isRad = (F, p) => (atO(F, p[0]) && onC(F, p[1])) || (atO(F, p[1]) && onC(F, p[0])), isDia = (F, p) => p.every(q => onC(F, q)) && passes(F, p);

/* ---------- המילים שבשאלה ---------- */
// האם המספר שבסיפור הוא הקוטר או הרדיוס
const BY_D = /הקוטר של|מצד אחד לצד השני, ועוברים בדיוק במרכז/, BY_R = /הרדיוס של|חבל של|למרחק של|בין החוד לעיפרון|המחוג הארוך/;
const rad = (s, v) => { const q = clean(s).split(/מה הקוטר|מה הרדיוס/)[0], d = BY_D.test(q), r = BY_R.test(q); if (d === r) throw new Bad('is it the radius or the diameter?'); return d ? v / 2 : v; };
const wants = s => { const m = clean(s).match(/מה (?:הרדיוס|הקוטר)/g) || []; return only(m, 'questions about a radius or a diameter') === 'מה הקוטר' ? 2 : 1; }; // 2: שואלים על הקוטר
const AROUND = /מסביב|להקיף|בסיבוב אחד|לאורך השפה/, COVER = /לכסות|לצבוע|משקה|שותלים|מכסים|פורסים/, HOW = { שתי: 2, שלוש: 3, ארבע: 4, שני: 2, שלושה: 3, ארבעה: 4 };
const say = (s, re) => { const m = clean(s).match(re); if (!m || !HOW[m[1]]) throw new Bad('no number in words'); return HOW[m[1]]; };

/* ---------- מה צריכה להיות התשובה ---------- */
// F: הציור הראשון. T: המספרים שבשאלה. v: התשובה של האתר. all: כל הציורים. s: השאלה. p: פאי, או 3.14 כשזה מה שביקשו
const WANT = {
  rad: {
    dia: F => 2 * R(F), rad: F => R(F), half: F => R(F),
    same: (F, T, v) => { for (const n of ['OA', 'OB']) if (!isRad(F, line(F, n).p)) throw new Bad(`${n} is not a radius`); return ask(F, F.k, v); },
    boxed: (F, T, v, all, s) => { const side = dist(...F.outline[0].p); same(side / C(F).r, 2, 'side against radius'); return /מה הרדיוס/.test(s) ? R(F) : side / F.k; },
    story: (F, T, v, all, s) => rad(s, T[0]) * wants(s),
    touch: (F, T, v) => { const [a, b] = F.arcs; same(dist(a.c, b.c), a.r + b.r, 'the circles touch'); same(dist(...line(F, 'AB').p), dist(a.c, b.c), 'AB'); return ask(F, F.k, v); },
    row: (F, T, v, all, s) => { if (F.arcs.length !== say(s, /יש (\S+) עיגולים/)) throw new Bad('number of circles'); const l = Math.max(...F.outline.map(q => dist(...q.p))); same(F.arcs.reduce((t, a) => t + 2 * a.r, 0), l, 'the circles fill the rectangle'); return ask(F, F.k, v); },
    nested: (F, T, v) => { const [a, b] = F.arcs; same(2 * a.r / F.k, T[0], 'big diameter'); if (Math.abs(dist(a.c, b.c) - b.r) > 0.6 || Math.abs(dist(a.c, b.c) + b.r - a.r) > 0.6) throw new Bad('the small circle does not pass through O and touch the big one'); return ask(F, F.k, v); },
    gap: (F, T) => { const [a, b] = F.arcs, k = (2 * a.r) / T[0]; same((2 * b.r) / k, T[1], 'small diameter'); same(dist(...F.lines.find(l => l.cls === 'alt').p), a.r - b.r, 'the orange line'); return (a.r - b.r) / k; },
    tri: F => { const l = ['OA', 'OB', 'AB'].map(n => line(F, n).p); if (!isRad(F, l[0]) || !isRad(F, l[1])) throw new Bad('OA and OB are not radii'); return l.reduce((t, q) => t + dist(...q), 0) / F.k; },
  },
  circ: {
    piD: round, piR: round, dec: round, decR: round,
    wheel: (F, T, v) => { same((2 * C(F).r) / F.k, T[0], 'diameter'); same(dist(...F.lines.find(l => l.cls === 'alt').p), C(F).len, 'the way of one turn'); return ask(F, F.k, v); },
    invPi: (F, T, v) => ask(F, C(F).len / (T[0] * PI), v),
    story: (F, T, v, all, s, p) => 2 * rad(s, T[0]) * p,
    inv: (F, T, v, all, s, p) => (T[0] / p) * (wants(s) / 2),
    turns: (F, T, v, all, s, p) => (/כמה סיבובים/.test(s) ? T[1] / (T[0] * p) : T[0] * p * T[1]),
    double: (F, T, v, [a, b]) => { same(b.arcs[0].r / a.arcs[0].r, T[0], 'the radius'); return b.arcs[0].len / a.arcs[0].len; },
    square: F => { same(dist(...F.outline[0].p), 2 * C(F).r, 'side against diameter'); return straight(F) - round(F); },
    laps: (F, T, v, all, s, p) => 2 * rad(s, T[0]) * p * T[1],
  },
  area: {
    piR: alt, dec: alt, piD: alt, decD: alt,
    both: F => [2 * R(F), R(F) ** 2],
    story: (F, T, v, all, s, p) => rad(s, T[0]) ** 2 * p,
    inv: (F, T, v) => ask(F, Math.sqrt(F.discs[0].area / (T[0] * PI)), v),
    double: (F, T, v, [a, b]) => { same(b.arcs[0].r / a.arcs[0].r, T[0], 'the radius'); return b.discs[0].area / a.discs[0].area; },
    perToArea: (F, T) => (T[0] / 2) ** 2, areaToPer: (F, T) => 2 * Math.sqrt(T[0]),
  },
  parts: {
    half: F => { same(C(F).len, PI * C(F).r, 'half a circle'); return alt(F); }, quarter: F => { same(C(F).len, (PI / 2) * C(F).r, 'a quarter of a circle'); return alt(F); },
    ring: alt, halfD: alt, window: alt, hole: alt, four: alt, move: alt,
    halfPer: F => round(F) + straight(F), quarterPer: F => round(F) + straight(F), winPer: F => round(F) + straight(F), track: F => round(F) + straight(F),
    path: (F, T, v, all, s) => { const w = T[1] ?? (/ברוחב של מטר אחד/.test(s) ? 1 : NaN); same(Math.min(...F.arcs.map(a => a.r)) / F.k, T[0], 'the pool'); same(R(F), T[0] + w, 'the pool and the path'); return alt(F); },
    slice: (F, T, v, all, s, p) => { if (F.lines.length !== T[1]) throw new Bad('number of slices'); const cut = only(F.discs.filter(d => d.cls === 'alt'), 'orange slices'); return (cut.area / F.discs.find(d => d.cls !== 'alt').area) * rad(s, T[0]) ** 2 * p; },
    price: (F, T, v, all, s, p) => { if (AROUND.test(s) === COVER.test(s)) throw new Bad('around or inside?'); const r = rad(s, T[0]); return (AROUND.test(s) ? 2 * r * p : r * r * p) * T[1]; },
    invHalf: (F, T, v) => { same(C(F).len, PI * C(F).r, 'half a circle'); return ask(F, Math.sqrt(F.discs[0].area / (T[0] * PI)), v); },
  },
};

/* ---------- תשובות לבחירה: איזו מהן נכונה ---------- */
const value = c => parseFloat(plainNum(mathParts(c)[0]));
const RIGHT = {
  rad: {
    pick: (F, T, all, s) => c => { const Q = read(c), l = only(Q.lines, 'lines in a choice').p; return /הוא רדיוס/.test(s) ? isRad(Q, l) : isDia(Q, l); },
    seg: (F, T, all, s) => c => { const l = line(F, c.replace(/\$/g, '')).p; return /הוא רדיוס/.test(s) ? isRad(F, l) : isDia(F, l); },
    where: (F, T, all, s) => { const r = /הקוטר של מעגל/.test(s) ? T[0] / 2 : T[0]; return c => c === (T[1] < r ? 'בתוך המעגל' : T[1] > r ? 'מחוץ למעגל' : 'על המעגל'); },
    why: F => { const p = line(F, 'AB').p; return c => (p.every(q => onC(F, q)) ? (passes(F, p) ? /^כן/ : /^לא. הוא לא עובר דרך המרכז/) : /^לא. הוא לא מגיע/).test(c); },
    longest: (F, T) => c => value(c) > 2 * T[0],
  },
  circ: {
    times: F => { const q = C(F).len / dist(...F.lines[0].p); if (!isDia(F, F.lines[0].p)) throw new Bad('not a diameter'); return c => q > value(c) && q < value(c) + 0.5; },
    about: (F, T, all, s, ex) => { const d = 2 * rad(s, T[0]), l = ex.choices.map(c => Math.abs(value(c) - d * PI)); return c => Math.abs(value(c) - d * PI) === Math.min(...l); },
    expr: F => c => near(ev(c), (round(F) * P3) / PI, 0.004),
  },
  area: {
    squares: F => { const sq = shoelace(F.fills[0].p), q = F.discs[0].area / sq; same(Math.sqrt(sq), C(F).r, 'side against radius'); return c => (/^בדיוק/.test(c) ? near(q, value(c), 0.001) : q > value(c) && q < value(c) + 0.5); },
    expr: F => c => near(ev(c), (alt(F) * P3) / PI, 0.004),
    need: (F, T, all, s) => { if (AROUND.test(s) === COVER.test(s) && !/גלגל/.test(s)) throw new Bad('around or inside?'); return c => c === (COVER.test(s) ? 'את שטח העיגול' : 'את היקף המעגל'); },
    pizza: (F, T, [a, b], s) => { const n = say(s, /כמו (\S+) פיצות/), A = a.discs[0].area, B = b.discs.reduce((t, d) => t + d.area, 0); if (b.discs.length !== n) throw new Bad('number of pizzas'); same((2 * a.arcs[0].r) / a.k, T[0], 'big pizza'); same((2 * b.arcs[0].r) / a.k, T[1], 'small pizza'); return c => (near(A, B, 0.004) ? /^בשתי האפשרויות/ : A > B ? /^בפיצה האחת/ : /הפיצות הקטנות$/).test(c); },
  },
  parts: {},
};
// חישוב שכתוב בשאלה: האם הוא נכון, ואם לא, מה הטעות
function slip(g, F, l, c) {
  const rows = l.map(q => { const [a, b] = q.split('=').map(x => ev(x)); if (!close(a, b)) throw new Bad('the line itself is not equal: ' + q); return b; }), v = rows[rows.length - 1], is = x => near(v, x, 0.004), p = PI / P3;
  // כל תשובה אומרת מה נעשה בחישוב, ולכן בודקים את החישוב עצמו: אילו מספרים כפלו ואילו חיברו
  const n = l[0].split('=')[0].match(/\d+(\.\d+)?/g).map(Number), rad = R(F), dia = 2 * rad, at = x => n.some(q => near(q, x, 0.01));
  if (g === 'circ') { const a = round(F) / p; return /^אין טעות/.test(c) ? is(a) : /(כפלה?) את הרדיוס ב־\$3\.14\$/.test(c) ? n.length === 2 && at(rad) : /(כפלה?) גם ב־\$2\$, אבל בציור כתוב כבר הקוטר/.test(c) ? n[0] === 2 && at(dia) : null; }
  if (g === 'area') { const a = F.discs[0].area / F.k ** 2 / p; return /^אין טעות/.test(c) ? is(a) : /זה היקף המעגל/.test(c) ? is(round(F) / p) : /(כפלה?) את הקוטר בעצמו/.test(c) ? near(n[0], dia, 0.01) && n[0] === n[1] : null; }
  const [r, q] = F.arcs.map(a => a.r / F.k).sort((a, b) => b - a); same(alt(F), PI * (r * r - q * q), 'the ring');
  return /^אין טעות/.test(c) ? is(alt(F)) : /(חיסרה?) את הרדיוסים/.test(c) ? near(n[0], r, 0.01) && near(n[1], q, 0.01) : /(חיברה?) את השטחים/.test(c) ? l[0].includes('+') && near(n[0], r * r, 0.01) : null;
}

/* ---------- הבדיקה של כל שאלה ---------- */
const kindsSeen = {}, CAPS = /^[A-Z]{1,3}$/;
// מי שעיגל, או חישב עם מקש π, או הציב 3.14 כשביקשו להשאיר את π: מקבל רק בקשה, וזה לא נספר כטעות
function asksOnly(g, lv, ex, v, w) {
  const st = x => checkAnswer(ex, x), known = x => ex.known.some(k => close(k.v.valueOf(), +x)), soft = (x, what) => { if (+x === v || known(x)) return; const r = st(x); if (r.status !== 'format' || !ex.near.some(k => k.msg === r.msg)) fail(g, lv, `${what} ${x} gives ${r.status} (the answer is ${v})`, ex); };
  if (ex.pi) { soft((v * P3).toFixed(2), '3.14 instead of π:'); soft((v * PI).toFixed(2), 'the π key:'); soft((v * PI).toFixed(1), 'the π key:'); return; }
  soft(String(Math.round(v)), 'rounded'); soft(v.toFixed(1), 'rounded');
  if (w != null) { soft(w.toFixed(2), 'the π key:'); soft(w.toFixed(1), 'the π key:'); }
}
// התשובה שיוצאת במחשבון עם מקש π, כשרק בחלק מהתשובה יש π
const KEY = { square: (v, F) => { const d = F.lens[0].v; return 4 * d - PI * d; }, hole: (v, F) => F.lens[0].v ** 2 * (1 - PI / 4), four: (v, F) => F.lens[0].v ** 2 * (1 - PI / 4), window: (v, F) => { const [w, h] = F.lens.map(l => l.v); return w * h + (PI * w * w) / 8; }, halfPer: (v, F) => F.lens[0].v * (1 + PI / 2), quarterPer: (v, F) => F.lens[0].v * (2 + PI / 2), winPer: (v, F) => { const [w, h] = F.lens.map(l => l.v); return w + 2 * h + (PI * w) / 2; }, track: (v, F) => { const [s, d] = F.lens.map(l => l.v); return 2 * s + PI * d; } };
function each(g, lv, ex) {
  const id = ex.check?.k, s = clean(ex.prompt), T = nums(ex.prompt), v = ex.answer?.valueOf?.(), dec = /חשבו עם \$3\.14\$|כאן \$π\$ הוא \$3\.14\$/.test(s), leave = /השאירו את \$π\$/.test(s); (kindsSeen[g] ||= new Set()).add(id);
  checkNumbers(g, lv, ex);
  try {
    const all = svgs(ex.visual || '').map(q => read(q));
    for (const [where, h] of [['picture', ex.visual], ...ex.solution.map(b => ['solution picture', b.svg]), ...(ex.choiceSvg ? ex.choices.map(c => ['choice picture', c]) : [])]) for (const q of svgs(h || '')) for (const w of shapeSlips(q)) fail(g, lv, `${id}, ${where}: ${w}`, ex);
    // כל אות שבשאלה כתובה גם בציור
    if (all.length) for (const n of mathParts(s).filter(q => CAPS.test(q)).join('')) if (!all.some(F => F.names[n])) fail(g, lv, `${id}: the letter ${n} is not in the picture`, ex);
    // כשההיקף והשטח הם אותו מספר (רדיוס של 2), מי שמתבלבל ביניהם לא יגלה את זה. גם כשחצי מהשטח שווה להיקף של כל המעגל
    if (g !== 'rad' && !/Per$/.test(id)) for (const F of all) for (const d of F.discs) if (F.k && near((d.area / F.k ** 2) / PI, 2 * R(F), 0.004)) fail(g, lv, `${id}: the area and the perimeter are the same number`, ex);
    if (g !== 'rad' && ex.kind !== 'choice' && ex.pi && !leave) fail(g, lv, `${id}: the question does not say to keep π`, ex);
    if (ex.kind === 'choice') {
      if (!checkChoiceList(g, lv, ex, { min: id === 'need' ? 2 : 3 })) return;
      const test = id === 'mistake' ? c => { const r = slip(g, all[0], s.split('\n').filter(q => /^\$.*=.*\$$/.test(q)).map(q => q.replace(/\$/g, '')), clean(c)); if (r === null) throw new Bad('a mistake that the test does not know: ' + c); return r; } : RIGHT[g]?.[id] && (f => c => f(ex.choiceSvg ? c : clean(c)))(RIGHT[g][id](all[0], T, all, s, ex));
      if (!test) return fail(g, lv, 'no check for the choices of ' + id, ex);
      const ok = ex.choices.map(c => !!test(c)), n = ok.filter(Boolean).length;
      if (n !== 1 || !ok[ex.correct]) fail(g, lv, `${id}: marked ${ex.correct + 1}, but the right choices are ${ok.map((q, i) => (q ? i + 1 : 0)).filter(Boolean).join() || 'none'}`, ex);
      return;
    }
    const f = WANT[g]?.[id]; if (!f) return fail(g, lv, 'no check for ' + id, ex);
    const w = f(all[0], T, v, all, s, dec ? P3 : PI);
    if (Array.isArray(w)) {
      const own = ex.answer.vals.map(q => q.valueOf()); own.forEach((q, i) => { if (!near(w[i], q, 0.004)) fail(g, lv, `${id}: box ${i + 1} is ${q}, measured ${w[i].toFixed(2)}`, ex); });
      if (!ex.boxes.pi || !leave) fail(g, lv, `${id}: boxes without π`, ex);
      return checkBoxesQ(g, lv, ex, own, { max: 1000 });
    }
    // תשובה עם π: מה שנמדד הוא המספר כפול פאי. עם 3.14 ההפרש קטן מכדי לראות אותו בציור, והחישוב עצמו נבדק לפי השורות של הפתרון
    const m = ex.pi && !/ToArea|ToPer/.test(id) ? w / PI : w;
    if (!near(m, v, all.length ? 0.004 : 1e-9)) fail(g, lv, `${id}: the answer is ${v}, measured ${m.toFixed(3)}`, ex);
    if (dec && !/turns|inv/.test(id) && !/3\.14/.test(ex.solution.map(b => b.m || '').join())) fail(g, lv, `${id}: the solution does not use 3.14`, ex);
    checkNumber(g, lv, ex, { max: 1e5 });
    if (ex.pi) asksOnly(g, lv, ex, v);
    else if (ex.near) asksOnly(g, lv, ex, v, KEY[id] ? KEY[id](v, all[0]) : (v / P3) * PI);
    else if (dec && !/inv|turns/.test(id)) fail(g, lv, `${id}: no kind message for a rounded answer`, ex);
  } catch (e) { if (!(e instanceof Bad)) throw e; fail(g, lv, `${id}: ${e.message}`, ex); }
}
run({ GEN: CIRCLE.GEN, TEST_PLAN: CIRCLE.TEST_PLAN, UNIT: CIRCLE.UNIT }, each, { variety: 40 });
// כל סוג של שאלה באמת הופיע
for (const [g, K] of Object.entries(CIRCLE.KINDS)) if (kindsSeen[g]) for (const k of Object.keys(K)) if (!kindsSeen[g].has(k)) fail(g, 0, `the kind ${k} never appears`, { prompt: '' });
// הציורים שבהסברים
for (const st of CIRCLE.UNIT.steps) for (const b of st.lesson) for (const q of svgs(b.svg || '')) for (const w of shapeSlips(q)) fail('lesson', 0, `${st.title}: ${w}`, { prompt: b.t || '' });
finish();
