// בדיקה אוטומטית של היחידה "משפט פיתגורס". כל תשובה מחושבת כאן מחדש, רק לפי מה שכתוב בשאלה ומה שרואים בציור.
// בציורים נמדד כל קו: האורך שלו צריך להתאים למספר שכתוב לידו, והסימן של הזווית הישרה צריך להיות באמת על זווית של 90 מעלות.
// שורות שיש בהן a או c נבדקות עם האורך האמיתי של הצלע. node _dev/tests/test_pythagoras.mjs [כמה פעמים] [שלב] [stats]
import { GEN, TEST_PLAN, UNIT } from '../../pythagoras.js';
import { fig } from '../../shapes.js';
import { checkAnswer } from '../../exercises.js';
import { N, only, run, finish, fail, ev, close, letters, mathParts, strings, checkNumbers, checkNumber, checkChoiceList, checkBoxesQ, readPlane, readPts, readLines, picSlips, outSlips, chainSlips } from './lib_check.mjs';

const seen = {}; // כמה פעמים נבדק כל סוג של שאלה
const no = s => { if (!/^[\d.,]+$/.test(s)) throw new Error('not a number: ' + s); return +s.replace(/,/g, ''); };
const nums = s => mathParts(s).filter(m => /^[\d.,]+$/.test(m)).map(no); // המספרים שכתובים בשאלה, לפי הסדר
const must = (v, what) => { if (v == null || Number.isNaN(v)) throw new Error('cannot find ' + what); return v; };
const sq = v => v * v, whole = v => close(v, Math.round(v)), sorted = l => [...l].sort((a, b) => a - b), same = (a, b) => a.length === b.length && a.every((v, i) => close(v, b[i]));
const near = (a, b, e = 0.35) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= e, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const angle = (O, A, B) => { const [u, w] = [sub(A, O), sub(B, O)]; return (Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w))))) * 180) / Math.PI; };

/* ---------- קריאה של ציורים, רק לפי מה שרואים ---------- */
const clean = s => s.replace(/<tspan class="an-e"[^>]*>(\d+)<\/tspan>/g, '^$1').replace(/<[^>]*>/g, '').trim();
const P = s => s.split(',').map((v, i) => (i ? -v : +v)); // בציור y גדל כלפי מטה
const poly = d => d.replace(/^M| z$/g, '').split(' L').map(P);
function pic(svg) {
  const list = (re, f) => [...svg.matchAll(re)].map(f), seg = (cls, a, b) => ({ cls: cls.trim(), a: P(a), b: P(b) });
  const lines = list(/<path class="an-l([^"]*)" d="M([-\d.,]+) L([-\d.,]+)"\/>/g, m => seg(m[1], m[2], m[3]));
  const dims = list(/<path class="sc-dim" d="M([-\d.,]+) L([-\d.,]+)M/g, m => seg('dim', m[1], m[2])); // קווים שמראים מה נמדד
  const marks = list(/<path class="an-sq" d="M([-\d.,]+) L([-\d.,]+) L([-\d.,]+)"\/>/g, m => { const [a, b, c] = [P(m[1]), P(m[2]), P(m[3])], O = sub(add(a, c), b); return { O, u: sub(a, O), w: sub(c, O) }; });
  const labels = list(/(<path class="an-rt[^>]*\/>)?<text class="an-t len([^"]*)" x="([-\d.]+)" y="([-\d.]+)" text-anchor="middle">(.*?)<\/text>/g, m => ({ s: (m[1] ? '√' : '') + clean(m[5]), cls: m[2].replace('heb', '').trim(), at: [+m[3] - (m[1] ? 7 : 0), -m[4] + 6] }));
  const names = list(/<text class="an-n[^"]*" x="([-\d.]+)" y="([-\d.]+)" text-anchor="middle">(.*?)<\/text>/g, m => ({ s: clean(m[3]), at: [+m[1], -m[2] + 5] }));
  const angles = list(/<text class="an-t" x="([-\d.]+)" y="([-\d.]+)"[^>]*>(\d+)°<\/text>/g, m => ({ v: +m[3], at: [+m[1], -m[2] + 5] }));
  return { lines, dims, marks, labels, names, angles, fills: list(/<path class="an-f([^"]*)" d="([^"]+)"\/>/g, m => ({ cls: m[1].trim(), p: poly(m[2]) })) };
}
const VAL = s => { const m = String(s ?? '').match(/^(√)?([\d,.]+)(?: (מ׳|ס״מ|ק״מ))?$/); return m ? (m[1] ? Math.sqrt(no(m[2])) : no(m[2])) : null; }; // "5", "√74" או "5 מ׳". אות או סימן שאלה: null
const WIDE = s => [...s].reduce((q, c) => q + (/[.,׳״ ]/.test(c) ? 5 : c === '√' ? 16 : 10), 0);
const gap = ({ s, at }, { a, b }, h = 7) => { if (!h) { const L = sq(len(a, b)), t = Math.max(0, Math.min(1, ((at[0] - a[0]) * (b[0] - a[0]) + (at[1] - a[1]) * (b[1] - a[1])) / L)); return len(at, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } let m = Infinity; for (let i = 0; i <= 40; i++) { const x = a[0] + ((b[0] - a[0]) * i) / 40, y = a[1] + ((b[1] - a[1]) * i) / 40; m = Math.min(m, Math.hypot(Math.max(0, Math.abs(x - at[0]) - WIDE(s) / 2), Math.max(0, Math.abs(y - at[1]) - h))); } return m; }; // המרחק של תווית מקו (h: חצי מהגובה שלה). עם h = 0: המרחק של נקודה מקו
const closest = (l, segs) => segs.reduce((q, z) => (gap(l, z) < gap(l, q) - 0.01 ? z : q)); // הקו שהתווית נמצאת לידו
const nameAt = (R, p) => must(R.names.length ? R.names.reduce((q, z) => (len(z.at, p) < len(q.at, p) ? z : q)) : null, 'a name').s;
// כל מספר בציור מתאים לאורך של הקו שלידו: אותו מספר של פיקסלים לכל יחידה. מחזיר כמה פיקסלים הם יחידה אחת
function scaleOf(pairs, what = 'a line') {
  const l = pairs.filter(([v]) => v != null), k = l.map(([v, d]) => d / v), m = Math.max(...l.map(([v]) => v)), ref = l.length ? l.find(([v]) => v === m)[1] / m : NaN;
  l.forEach(([v, d]) => { if (Math.abs(d - v * ref) > 0.5 + 0.004 * d) throw new Error(`${what} is not to scale: ${v} is ${d.toFixed(1)} pixels, at ${ref.toFixed(2)} pixels for one unit (${k.map(q => q.toFixed(2))})`); });
  return ref;
}
// הסימן של הזווית הישרה: יש קו לאורך כל צד שלו, והזווית ביניהם היא 90 מעלות. מחזיר את הקודקוד ואת הקצוות של שתי הצלעות שיוצאות ממנו
function corner(R, { O, u, w }) {
  const all = [...R.lines, ...R.dims], end = d => { const l = all.flatMap(z => (near(z.a, O) ? [z.b] : near(z.b, O) ? [z.a] : gap({ s: '', at: O }, z, 0) < 0.4 ? [z.a, z.b] : [])).filter(E => angle(O, E, add(O, d)) < 2); if (!l.length) throw new Error('a right angle mark without a line next to it'); return l.reduce((p, q) => (len(p, O) > len(q, O) ? p : q)); }, [A, B] = [end(u), end(w)];
  if (Math.abs(angle(O, A, B) - 90) > 0.7) throw new Error(`the marked angle is ${angle(O, A, B).toFixed(1)} degrees`);
  return [O, A, B];
}
// המשולש ישר הזווית שבציור: מה כתוב ליד כל אחד מהניצבים, ומה כתוב ליד היתר. scene: ציור של סיפור, שיש בו עוד קווים
function tri(svg, { scene = false } = {}) {
  const R = pic(svg); if (R.marks.length !== 1) throw new Error(`${R.marks.length} right angle marks`);
  const [O, A, B] = corner(R, R.marks[0]), S = [{ a: O, b: A }, { a: O, b: B }, { a: A, b: B }], at = q => S.findIndex(s => (near(s.a, q.a) && near(s.b, q.b)) || (near(s.a, q.b) && near(s.b, q.a)));
  if (at(S[2]) < 0 || !R.lines.some(l => at(l) === 2)) throw new Error('no line in front of the right angle');
  const T = [null, null, null], all = [...R.lines, ...R.dims];
  for (const l of R.labels) { const i = at(closest(l, scene ? S : all)); if (i >= 0) { if (T[i] != null) throw new Error('two lengths near one side'); T[i] = l.s; } else if (scene) throw new Error('a label far from the triangle'); }
  return { R, legs: T.slice(0, 2), hyp: T[2], px: S.map(s => len(s.a, s.b)), O, A, B, k: scaleOf(T.map((s, i) => [VAL(s), len(S[i].a, S[i].b)]), 'a side') };
}
// האורכים האמיתיים של שלוש הצלעות, לפי מה שכתוב בציור. בודקים שגם הצלע שחסרה מצוירת במידה הנכונה
function sides(T) {
  let [a, b, c] = [...T.legs, T.hyp].map(VAL);
  if (c == null) c = Math.hypot(must(a, 'a leg'), must(b, 'a leg')); else if (a == null && b == null) { a = b = c / Math.SQRT2; if (Math.abs(T.px[0] - T.px[1]) > 0.5) throw new Error('the legs are not equal'); } else if (a == null) a = Math.sqrt(sq(c) - sq(b)); else if (b == null) b = Math.sqrt(sq(c) - sq(a));
  scaleOf([a, b, c].map((v, i) => [v, T.px[i]]), 'a side');
  return { a, b, c, miss: [a, b].find((_, i) => VAL(T.legs[i]) == null) };
}
// משולש לפי שלוש הצלעות, בלי סימן של זווית ישרה: שלושת האורכים, והזווית שמול הצלע הארוכה
function three(svg) {
  const R = pic(svg); if (R.lines.length !== 3 || R.labels.length !== 3) throw new Error('not a triangle with three lengths');
  const L = R.labels.map(l => ({ s: l.s, z: closest(l, R.lines) })); if (new Set(L.map(l => l.z)).size !== 3) throw new Error('two lengths near one side');
  const v = L.map(l => VAL(l.s)), d = L.map(l => len(l.z.a, l.z.b)); if (v.every(q => q != null)) scaleOf(v.map((q, i) => [q, d[i]]), 'a side');
  return { R, L, v, marks: R.marks.length };
}
// כל שאר הציורים: כל מספר מתאים לקו שלידו, וכל סימן של זווית ישרה נמצא על זווית ישרה
function drawn(svg) {
  const R = pic(svg); for (const m of R.marks) corner(R, m);
  if (R.fills.length > 2 || !R.lines.length) return;
  scaleOf(R.labels.map(l => { const z = closest(l, [...R.lines, ...R.dims]); return [VAL(l.s), len(z.a, z.b)]; }));
}
const parts = html => html.split(/(?=<svg)/).filter(s => s.startsWith('<svg')).map(s => s.slice(0, s.indexOf('</svg>') + 6)).filter(s => /class="[^"]*\ban\b/.test(s));
// מערכת צירים: ליד החצים כתובים האורכים של הניצבים, והם תמיד חיוביים
const planeSlips = svg => { const W = readPlane(svg).walk, d = W && gaps(W.from, W.to), out = picSlips(svg).filter(w => !/^arrows/.test(w)); if (W && (W.tags.length !== 2 || W.tags.some((v, i) => !close(v, d[i])))) out.push(`arrows ${W.tags} for a way of ${d}`); return out; };
const isScene = svg => /class="sc-(?!dim)/.test(svg);
// משולש שעל כל צלע שלו ריבוע: השטח שכתוב בכל ריבוע, האורך שליד הצלע שלו, וכמה משבצות יש בכל שורה
function onSides(svg) {
  const R = pic(svg), [m] = R.marks, G = [...((svg.match(/<path class="py-g" d="([^"]+)"/) || [, ''])[1]).matchAll(/M([-\d.,]+) L([-\d.,]+)/g)].map(q => [P(q[1]), P(q[2])]);
  if (R.fills.length !== 3 || R.marks.length !== 1) throw new Error('not three squares');
  const S = R.fills.map(({ p }) => { const d = p.map((q, i) => len(q, p[(i + 1) % 4])); if (p.length !== 4 || d.some(v => Math.abs(v - d[0]) > 0.4) || Math.abs(angle(p[0], p[1], p[3]) - 90) > 0.5) throw new Error('not a square'); return { p, d: d[0], leg: p.some(q => near(q, m.O)) }; });
  if (S.filter(s => s.leg).length !== 2) throw new Error('the squares are not on the sides');
  const [x, y, z] = [...S.filter(s => s.leg), S.find(s => !s.leg)]; if (Math.abs(Math.hypot(x.d, y.d) - z.d) > 0.6) throw new Error('the squares do not fit the triangle');
  const mid4 = p => [0, 1].map(i => p.reduce((t, q) => t + q[i], 0) / 4), edge = ({ p }) => p.map((q, i) => ({ a: q, b: p[(i + 1) % 4] }));
  for (const l of R.labels) { const s = [x, y, z].find(q => near(mid4(q.p), l.at, 2)); if (s) s.area = l.s; else { const e = [x, y, z].map(q => Math.min(...edge(q).map(t => gap(l, t)))), i = e.indexOf(Math.min(...e)); [x, y, z][i].side = l.s; } }
  for (const s of [x, y, z]) { const E = edge(s), on = ([a, b], q) => Math.abs(gap({ s: '', at: a }, q)) < 7.6 && gap({ s: '', at: b }, q) < 7.6, inside = ([a, b]) => { const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], M = mid4(s.p); return len(a, b) > s.d - 1 && len(a, b) < s.d + 1 && len(c, M) < s.d / 2 + 0.5; }; s.n = G.filter(inside).length / 2 + 1; if (G.length && s.n > 1 && G.filter(inside).some(q => !E.some(e => on([q[0], q[0]], e)))) throw new Error('a line of the tiles is not in its square'); }
  scaleOf([x, y, z].map(s => [VAL(s.area) == null ? null : Math.sqrt(VAL(s.area)), s.d]), 'a square'); scaleOf([x, y, z].map(s => [VAL(s.side), s.d]), 'the side of a square');
  return { x, y, z };
}
// רשימת הריבועים שליד השאלה
function squares(html) {
  const m = html && html.match(/<div class="py-sq".*?<\/div>/); if (!m) return [];
  const l = [...m[0].matchAll(/<span class="m" dir="ltr">(\d+)<sup[^>]*>2<\/sup> = ([\d,]+)<\/span>/g)].map(q => [+q[1], no(q[2])]);
  if (l.length < 4 || l.some(([n, v], i) => n * n !== v || (i && l[i - 1][0] >= n))) throw new Error('a wrong list of squares: ' + l.join(' / '));
  return l.map(q => q[0]);
}

/* ---------- כלים לבדיקת תשובה ---------- */
let G, L; // המחולל והרמה שנבדקים עכשיו
const wrong = (msg, ex) => fail(G, L, msg, ex);
const is = (ex, want) => { if (!close(ex.answer.valueOf(), want)) wrong(`answer ${ex.answer.valueOf()}, expected ${want}`, ex); };
const oneOf = (ex, f, o) => { if (!checkChoiceList(G, L, ex, o)) return; const l = ex.choices.map((c, i) => (f(c, i) ? i : -1)).filter(i => i >= 0); if (l.join() !== String(ex.correct)) wrong(`right choices ${l}, marked ${ex.correct}: ${ex.choiceSvg ? '' : ex.choices.join(' / ')}`, ex); };
const isAt = (ex, k, o) => oneOf(ex, (_, i) => i === k, o); // כשסדר התשובות קבוע
const line = (m, vars) => { const p = m.split('='); return p.length > 1 && p.slice(1).every(q => close(ev(p[0], vars), ev(q, vars))); };
const val = s => ev(s, {}); // ערך של תשובה כמו √13
// חישוב עם שורות: מוצאים לבד מה לא בסדר בו. want: סוג הטעות ואיך היא נראית בשורות, לפי הסדר
const SAYS = { none: /^אין טעות\. החישוב נכון$/ };
function slip(ex, want, texts) {
  const l = readLines(ex.visual), k = Object.keys(want).find(q => want[q](l)); if (!k) throw new Error('an unknown mistake: ' + l.join(' / '));
  if (k !== ex.check.slip) wrong(`the lines show "${k}", the question says "${ex.check.slip}": ${l.join(' / ')}`, ex);
  oneOf(ex, c => ({ ...SAYS, ...texts })[k].test(c), { min: 4 });
  if (Object.values({ ...SAYS, ...texts }).some(r => ex.choices.filter(c => r.test(c)).length > 1)) wrong('two choices say the same', ex);
  return { l, k };
}
const eq = (l, want) => l.length === want.length && l.every((s, i) => s.replace(/,/g, '') === want[i]);
// המשפט "הוא/היא" והפועל מתאימים לשם שבשאלה
const FEM = /(?:^|\s)(?:היא|שלה)(?=\s|\?|\.|$)/, MASC = /(?:^|\s)(?:הוא|שלו)(?=\s|\?|\.|$)/;

/* ---------- השאלות, לפי סוג ---------- */
const HYP = ex => { const v = sides(tri(ex.visual)); return { c: v.c, a: v.a, b: v.b }; }; // חסר היתר
const legsOf = ex => { const T = tri(ex.visual); if (T.legs.some(s => VAL(s) == null) || VAL(T.hyp) != null) throw new Error('expected two known legs'); return sides(T); };
const legOf = ex => { const T = tri(ex.visual); if (T.legs.filter(s => VAL(s) == null).length !== 1 || VAL(T.hyp) == null) throw new Error('expected one missing leg'); const v = sides(T); return { ...v, a: v.miss, b: T.legs.map(VAL).find(q => q != null) }; };
const rootLine = (ex, n) => { if (!ex.choices[ex.correct].startsWith('√') || no(ex.choices[ex.correct].slice(1)) !== n) wrong(`the exact answer should be √${n}`, ex); oneOf(ex, c => close(val(c), Math.sqrt(n))); };
const pairOf = (ex, v) => { const k = Math.floor(v + 1e-9), st = l => checkAnswer(ex, l.map(String)); checkBoxesQ(G, L, ex, [k, k + 1]); if (whole(v)) wrong('the length is whole', ex); if (st([k + 1, k]).status === 'correct' || !st([k + 1, k]).msg) wrong('turned numbers are not explained', ex); if (!st([k * k, sq(k + 1)]).msg || !st([k + 1, k + 2]).msg) wrong('a common mistake is not explained', ex); };
// הסיפורים: מה ידוע, ומה חסר
const HYP_SAID = /(?:סולם|כבל) שהאורך שלו \$(\d+)\$|האורך של (?:מגלשה|החוט) הוא \$(\d+)\$|בקו ישר, הוא \$(\d+)\$/;
function told(p) { const m = p.match(HYP_SAID), l = nums(p); if (l.length !== 2) throw new Error('not two numbers in the story'); if (!m) return { a: l[0], b: l[1], c: Math.hypot(...l), find: 'c' }; const c = +(m[1] || m[2] || m[3]), b = l.find(v => v !== c); return { c, b, a: Math.sqrt(sq(c) - sq(b)), find: 'a' }; }
const ASKS_HYP = /מה האורך של ה(?:סולם|כבל|מגלשה)\?|בקו ישר(?:, מנקודת ההתחלה עד נקודת הסוף)?\?|ל(?:אורך של ה(?:סולם|כבל|מגלשה)|מרחק של הסירה מהנמל|מרחק מנקודת ההתחלה)\u00a0/;
function scene(ex, svg, v) { // הציור של הסיפור: כל המספרים מהסיפור, במקום הנכון ובמידות הנכונות
  const T = tri(svg, { scene: true }), [x, y, z] = [...T.legs, T.hyp].map(VAL);
  if (z != null && !close(z, v.c)) throw new Error('a wrong length next to the longest side'); for (const q of [x, y]) if (q != null && !close(q, v.a) && !close(q, v.b)) throw new Error('a wrong length next to a leg');
  scaleOf([[v.c, T.px[2]], [sorted([v.a, v.b])[0], sorted(T.px.slice(0, 2))[0]], [sorted([v.a, v.b])[1], sorted(T.px.slice(0, 2))[1]]], 'the story');
  return T;
}
const story = ex => {
  const v = told(ex.prompt), asks = ASKS_HYP.test(ex.prompt); if (asks !== (v.find === 'c')) throw new Error('what is asked does not fit what is known');
  is(ex, v[v.find]); const [pic1] = parts(ex.visual || ''); if (pic1) { const T = scene(ex, pic1, v); if ((v.find === 'c' ? T.hyp : T.legs.find(s => VAL(s) == null)) !== '?') throw new Error('the question mark is not on the missing side'); }
  return v;
};
// שלוש צלעות: האם הן יוצרות זווית ישרה
const rightOf = l => { const [p, q, c] = sorted(l); return { p, q, c, s: p * p + q * q, ok: p * p + q * q === c * c }; };
const pts = s => { const o = {}; for (const m of String(s).replace(/\u2212/g, '-').matchAll(/([A-Z])\((-?\d+), (-?\d+)\)/g)) o[m[1]] = [+m[2], +m[3]]; return o; };
const gaps = (A, B) => [Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1])];
const flatPic = svg => readPlane(svg.replace(/<div class="py-sq".*$/, ''));
const planeOf = ex => { const R = flatPic(ex.visual), o = {}; for (const p of R.points) if (p.tag) o[p.tag] = [p.x, p.y]; return { R, o }; };
const joined = (R, A, B) => R.polys.some(({ pts: l }) => l.slice(1).some((q, i) => (near(l[i], A, 0.01) && near(q, B, 0.01)) || (near(l[i], B, 0.01) && near(q, A, 0.01))));

const CHECK = {
  names: {
    hyp(ex) { const T = pic(ex.visual), [O] = corner(T, T.marks[0]), o = nameAt(T, O); oneOf(ex, c => c.length === 2 && !c.includes(o)); if (ex.choices.some(c => c !== [...c].sort().join(''))) wrong('letters of a side not in order', ex); },
    legs(ex) { const T = pic(ex.visual), [O] = corner(T, T.marks[0]), o = nameAt(T, O); oneOf(ex, c => mathParts(c).length === 2 && mathParts(c).every(s => s.includes(o))); },
    mark(ex) {
      const R = pic(ex.visual), on = R.lines.filter(l => l.cls === 'ask'); if (on.length !== 1 || R.lines.length !== 3) throw new Error('not one marked side');
      if (!R.marks.length) { // בלי זווית ישרה: המעלות שכתובות הן המעלות שבציור
        const V = R.lines.map(l => l.a), real = V.map((v, i) => angle(v, V[(i + 1) % 3], V[(i + 2) % 3])), said = V.map((v, i) => R.angles.reduce((q, z) => (len(z.at, v) < len(q.at, v) ? z : q)).v);
        if (R.angles.length !== 3 || said.reduce((a, b) => a + b, 0) !== 180 || said.includes(90) || said.some((q, i) => Math.abs(q - real[i]) > 0.6)) throw new Error(`angles ${said}, drawn ${real.map(q => q.toFixed(1))}`);
        return void isAt(ex, 2);
      }
      const [O] = corner(R, R.marks[0]); isAt(ex, near(on[0].a, O) || near(on[0].b, O) ? 1 : 0);
    },
    opp(ex) { const [t, s] = mathParts(ex.prompt); oneOf(ex, c => t.includes(c) && !s.includes(c)); if (t.length !== 3 || s.length !== 2 || ![...s].every(c => t.includes(c))) throw new Error('wrong names'); },
    longest(ex) { const l = nums(ex.prompt), r = rightOf(l); if (!r.ok) throw new Error('not a right triangle'); is(ex, r.c); return { a: r.p, b: r.q, c: r.c }; },
    inside(ex) {
      const T = mathParts(ex.prompt).pop(), R = pic(ex.visual), [O, A, B] = corner(R, R.marks[0]), n = [O, A, B].map(p => nameAt(R, p)), F = R.fills[0].p; if (sortedS(n) !== T || F.some(p => ![O, A, B].some(q => near(p, q)))) throw new Error('the painted triangle is not ' + T);
      oneOf(ex, c => c === sortedS(n.slice(1)));
    },
    both(ex) {
      const R = pic(ex.visual), t = R.marks.map(m => corner(R, m).map(p => nameAt(R, p))), hyp = ['ABC', 'ACD'].map(q => { const f = t.filter(l => sortedS(l) === q); if (f.length !== 1) throw new Error('no right angle in ' + q); return !'AC'.includes(f[0][0]); });
      if (!hyp[0] && !hyp[1]) throw new Error('not the longest side in any triangle'); isAt(ex, hyp[0] && hyp[1] ? 2 : hyp[0] ? 0 : 1);
    },
    angles(ex) { oneOf(ex, c => { const [a, b] = mathParts(c).map(s => +s.replace('°', '')); return a + b === 90; }); },
  },
  area: {
    count(ex) { const { x, y, z } = onSides(ex.visual), n = x.n * x.n + y.n * y.n; if (x.n < 2 || y.n < 2 || z.n !== 1 || z.area !== '?') throw new Error('wrong tiles'); scaleOf([[x.n, x.d], [y.n, y.d]], 'tiles'); is(ex, n); },
    sum(ex) { const { x, y, z } = onSides(ex.visual); if (z.area !== '?') throw new Error('no question mark'); is(ex, VAL(x.area) + VAL(y.area)); },
    diff(ex) { const { x, y, z } = onSides(ex.visual), k = [x, y].find(s => VAL(s.area) != null), q = [x, y].find(s => s.area === '?'), v = must(VAL(z.area), 'the big area') - must(VAL(k.area), 'a small area'); must(q, 'a question mark'); is(ex, v); scaleOf([[Math.sqrt(v), q.d], [Math.sqrt(VAL(z.area)), z.d]], 'the missing square'); },
    sides(ex) { const { x, y, z } = onSides(ex.visual), n = sq(VAL(x.side)) + sq(VAL(y.side)); if (z.area !== '?') throw new Error('no question mark'); is(ex, n); scaleOf([[Math.sqrt(n), z.d], [VAL(x.side), x.d]], 'the big square'); },
    trio(ex) { oneOf(ex, c => { const [a, b, d] = nums(c); if (!(a <= b && b <= d)) wrong('areas not in order', ex); return a + b === d; }); },
    back(ex) { const { x, y, z } = onSides(ex.visual); if (z.side !== '?') throw new Error('no question mark'); is(ex, Math.sqrt(VAL(x.area) + VAL(y.area))); },
    slip(ex) {
      const [a, b] = nums(ex.prompt), n = a * a + b * b;
      slip(ex, { none: l => eq(l, [`${a}^2 = ${a * a}`, `${b}^2 = ${b * b}`, `${a * a} + ${b * b} = ${n}`]), len: l => eq(l, [`${a} + ${b} = ${a + b}`, `${a + b}^2 = ${sq(a + b)}`]), twice: l => eq(l, [`${a} * 2 = ${2 * a}`, `${b} * 2 = ${2 * b}`, `${2 * a} + ${2 * b} = ${2 * (a + b)}`]) && a !== 2 && b !== 2, minus: l => eq(l, [`${a}^2 = ${a * a}`, `${b}^2 = ${b * b}`, `${b * b} - ${a * a} = ${b * b - a * a}`]) }, { len: /את האורכים, ולא את השטחים$/, twice: /ב־\$2\$, ולא בעצמו$/, minus: /את השטחים, במקום לחבר$/ });
    },
    four(ex) {
      const [S, T] = nums(ex.prompt), R = pic(ex.visual), [a, b] = R.labels.filter(l => VAL(l.s) != null).map(l => VAL(l.s)), g = R.fills.filter(f => f.cls === 'gray'), I = R.fills.find(f => f.cls === 'alt').p, k = R.lines.reduce((m, l) => Math.max(m, len(l.a, l.b)), 0) / (a + b);
      if (sq(a + b) !== S || a * b !== 2 * T || g.length !== 4 || g.some(({ p }) => Math.abs(area2(p) / (k * k) - T) > 0.15) || Math.abs(area2(I) / (k * k) - (S - 4 * T)) > 0.3) throw new Error('the picture does not fit the numbers'); is(ex, S - 4 * T);
    },
    equal(ex) { const [v] = nums(ex.prompt), up = /על אחד הניצבים הוא/.test(ex.prompt), { x, y, z } = onSides(ex.visual), l = [x, y].map(s => s.area); if (Math.abs(x.d - y.d) > 0.4 || (up ? z.area !== '?' || !l.includes(String(v)) : l.join() !== '?,?' || VAL(z.area) !== v)) throw new Error('the picture does not fit'); is(ex, up ? 2 * v : v / 2); },
  },
  hyp: {
    steps(ex) { const h = ex.boxes.head.map(s => mathParts(s)[0]), v = legsOf(ex), a = +h[0].match(/^(\d+)\^2$/)[1], b = +h[1].match(/^(\d+)\^2$/)[1]; if (!same(sorted([a, b]), sorted([v.a, v.b])) || h[2] !== 'c^2' || h[3] !== 'c') throw new Error('wrong heads'); checkBoxesQ(G, L, ex, [a * a, b * b, a * a + b * b, v.c], { max: 200 }); const st = l => checkAnswer(ex, l.map(String)); if (!st([2 * a, b * b, a * a + b * b, v.c]).msg || !st([a * a, b * b, sq(v.c), sq(v.c) / 2]).msg || !st([a * a, b * b, sq(v.c), a + b]).msg) wrong('a common mistake is not explained', ex); return v; },
    hyp(ex) { const v = legsOf(ex); is(ex, v.c); return v; },
    last(ex) { const n = +ex.prompt.match(/\$c\^2 = (\d+)\$/)[1]; is(ex, Math.sqrt(n)); return { c: Math.sqrt(n) }; },
    eq(ex) { const v = legsOf(ex); oneOf(ex, c => line(c, v)); return v; },
    letters(ex) { const T = tri(ex.visual), v = { [T.legs[0]]: 3, [T.legs[1]]: 4, [T.hyp]: 5 }, said = mathParts(ex.prompt).join(''); if (Object.keys(v).length !== 3 || !Object.keys(v).every(c => said.includes(c))) throw new Error('wrong letters'); oneOf(ex, c => line(c, v)); return v; },
    pics(ex) { const [, a, b] = ex.prompt.match(/\$(\d+)\^2 \+ (\d+)\^2 = c\^2\$/).map(Number); oneOf(ex, c => { const R = pic(c); if (!R.marks.length) { three(c); return false; } const T = tri(c); sides(T); return T.hyp === 'c' && same(sorted(T.legs.map(VAL)), sorted([a, b])); }); return { c: Math.hypot(a, b) }; },
    words(ex) { return byWords(ex); },
    slip(ex) {
      const [a, b] = nums(ex.prompt), n = a * a + b * b, c = Math.sqrt(n), top = [`c^2 = ${a}^2 + ${b}^2`, `c^2 = ${a * a} + ${b * b}`, `c^2 = ${n}`];
      slip(ex, { none: l => eq(l, [...top, `c = ${c}`]), twice: l => eq(l, [top[0], `c^2 = ${2 * a} + ${2 * b}`, `c^2 = ${2 * (a + b)}`, `c = √(${2 * (a + b)})`]) && 2 * (a + b) !== n, noRoot: l => eq(l, [...top, `c = ${n}`]), half: l => eq(l, [...top, `c = ${n / 2}`]) && n / 2 !== c, first: l => eq(l, [top[0], `c^2 = ${a + b}^2`, `c = ${a + b}`]) }, { twice: /כל ניצב ב־\$2\$, במקום בעצמו$/, noRoot: /(?:שכח|שכחה) להוציא שורש$/, half: /ב־\$2\$, במקום להוציא שורש$/, first: /את הניצבים לפני ש(?:העלה|העלתה) בריבוע$/ }); return { a, b, c };
    },
    perim(ex) { const T = tri(ex.visual); if (T.hyp != null) throw new Error('the longest side should be empty'); const v = sides(T); is(ex, v.a + v.b + v.c); return v; },
  },
  root: {
    exact(ex) { const v = legsOf(ex); if (whole(v.c)) wrong('the root is whole', ex); rootLine(ex, sq(v.a) + sq(v.b)); return v; },
    under(ex) { const v = legsOf(ex); if (whole(v.c)) wrong('the root is whole', ex); is(ex, sq(v.a) + sq(v.b)); return v; },
    between(ex) { const v = legsOf(ex); pairOf(ex, v.c); return v; },
    near(ex) { const v = legsOf(ex), n = sq(v.a) + sq(v.b), k = Math.floor(v.c); if (n - k * k === sq(k + 1) - n) throw new Error('in the middle'); is(ex, n - k * k < sq(k + 1) - n ? k : k + 1); if (Math.round(v.c) !== ex.answer.valueOf()) wrong('not the nearest', ex); return v; },
    whole(ex) { oneOf(ex, c => { const [a, b] = nums(c); return whole(Math.hypot(a, b)); }); },
    longer(ex) { const l = parts(ex.visual).map(s => tri(s)); if (l.length !== 2 || l.some(T => T.hyp != null)) throw new Error('not two triangles'); if (Math.abs(l[0].k / l[1].k - 1) > 0.02) throw new Error('the two triangles are not in the same scale'); const [p, q] = l.map(T => sides(T).c); isAt(ex, close(p, q) ? 2 : p > q ? 0 : 1); if (!close(p, q) && (l[0].px[2] > l[1].px[2]) !== p > q) throw new Error('the picture shows the opposite'); },
    slip(ex) {
      const [a, b] = nums(ex.prompt), n = a * a + b * b, top = [`c^2 = ${a}^2 + ${b}^2`, `c^2 = ${a * a} + ${b * b}`]; if (whole(Math.sqrt(n))) wrong('the root is whole', ex);
      slip(ex, { none: l => eq(l, [...top, `c^2 = ${n}`, `c = √(${n})`]), split: l => eq(l, [...top, `c = ${a} + ${b}`, `c = ${a + b}`]), noRoot: l => eq(l, [...top, `c^2 = ${n}`, `c = ${n}`]), half: l => eq(l, [...top, `c^2 = ${n}`, `c = ${n / 2}`]), twice: l => eq(l, [top[0], `c^2 = ${2 * a} + ${2 * b}`, `c^2 = ${2 * (a + b)}`, `c = √(${2 * (a + b)})`]) && 2 * (a + b) !== n }, { split: /שורש מכל ריבוע לבד, לפני ש(?:חיבר|חיברה)$/, noRoot: /(?:שכח|שכחה) להוציא שורש$/, half: /ב־\$2\$, במקום להוציא שורש$/, twice: /כל ניצב ב־\$2\$, במקום בעצמו$/ }); return { a, b, c: Math.sqrt(n) };
    },
  },
  leg: {
    leg(ex) { const v = legOf(ex); is(ex, v.a); return v; },
    op(ex) { const T = tri(ex.visual), v = sides(T), miss = T.hyp === '?' ? v.c : v.miss; if ([...T.legs, T.hyp].filter(s => s === '?').length !== 1) throw new Error('not one question mark'); oneOf(ex, c => close(val(c), sq(miss))); },
    eq(ex) { const v = legOf(ex); oneOf(ex, c => line(c, { a: v.a })); return { a: v.a }; },
    words(ex) { return byWords(ex); },
    exact(ex) { const v = legOf(ex), n = Math.round(sq(v.a)); if (whole(v.a)) wrong('the root is whole', ex); rootLine(ex, n); return v; },
    between(ex) { const v = legOf(ex); pairOf(ex, v.a); return v; },
    slip(ex) {
      const [c, b] = nums(ex.prompt), n = c * c - b * b, a = Math.sqrt(n), top = [`a^2 + ${b}^2 = ${c}^2`, `a^2 + ${b * b} = ${c * c}`, `a^2 = ${n}`]; if (!whole(a)) wrong('not whole', ex);
      slip(ex, { none: l => eq(l, [...top, `a = ${a}`]), add: l => eq(l, [`a^2 = ${b}^2 + ${c}^2`, `a^2 = ${b * b} + ${c * c}`, `a^2 = ${b * b + c * c}`, `a = √(${b * b + c * c})`]), noRoot: l => eq(l, [...top, `a = ${n}`]), len: l => eq(l, [`a = ${c} - ${b}`, `a = ${c - b}`]) }, { add: /משוואה שבה \$a\$ הוא היתר$/, noRoot: /(?:שכח|שכחה) להוציא שורש$/, len: /את האורכים, במקום את הריבועים$/ }); return { a, b, c };
    },
    mix(ex) { return byWords(ex); },
    twin(ex) { const T = tri(ex.visual), v = sides(T); if (T.legs.join() !== 'a,a' || T.hyp[0] !== '√') throw new Error('not two equal legs'); is(ex, v.a); return { a: v.a }; },
    area(ex) { const T = tri(ex.visual); if (T.legs.filter(s => s == null).length !== 1) throw new Error('one leg should be empty'); const v = sides(T); is(ex, (v.a * v.b) / 2); return { a: v.miss }; },
  },
  story: {
    ladder: story, cable: story, slide: story, bike: story, boat: story, kite: story, drone: story,
    eqs(ex) { const v = told(ex.prompt), asks = ASKS_HYP.test(ex.prompt), l = ex.prompt.match(/\u00a0\$([ac])\$\. איזו/)[1]; if (asks !== (v.find === 'c') || l !== v.find) throw new Error('what is asked does not fit what is known'); oneOf(ex, c => line(c, { [l]: v[l] })); return v; },
    draw(ex) {
      const v = told(ex.prompt), want = v.find === 'c' ? [v.a, v.b] : null; if (/בקו ישר/.test(ex.prompt.split('מחפשים')[1])) throw new Error('unexpected story');
      oneOf(ex, c => { const R = pic(c); if (R.labels.filter(l => l.s === '?').length !== 1) throw new Error('not one question mark'); if (!R.marks.length) { three(c); return false; } const T = tri(c); sides(T); return want ? T.hyp === '?' && same(sorted(T.legs.map(VAL)), sorted(want)) : VAL(T.hyp) === v.c && T.legs.some(s => VAL(s) === v.b); });
    },
    tree(ex) { const [y, x] = nums(ex.prompt), c = Math.hypot(x, y); is(ex, y + c); const [p] = parts(ex.visual || ''); if (p) scene(ex, p, { a: x, b: y, c }); return { c }; },
    truck(ex) { const [b, z, x] = nums(ex.prompt), y = Math.sqrt(z * z - x * x); is(ex, y + b); for (const s of [...parts(ex.visual), ...ex.solution.filter(q => q.svg).map(q => q.svg)]) truckPic(s, { b, z, x, y }); return { a: y }; },
    trees(ex) { const [h, k, d] = nums(ex.prompt), c = Math.hypot(d, h - k); is(ex, c); for (const s of [...parts(ex.visual), ...ex.solution.filter(q => q.svg).map(q => q.svg)]) treesPic(s, { h, k, d, c }); return { c }; },
    lawn(ex) { const [x, y] = nums(ex.prompt), c = Math.hypot(x, y); is(ex, x + y - c); scene(ex, parts(ex.visual)[0], { a: x, b: y, c }); return { c }; },
    rope(ex) { const [y, x, z] = nums(ex.prompt), c = Math.hypot(x, y); scene(ex, parts(ex.visual)[0], { a: x, b: y, c }); oneOf(ex, q => (z < c ? q === `לא. חסרים $${c - z}$ מטרים` : z === c ? q === 'כן. הוא בדיוק באורך שצריך' : q === `כן. יישארו $${z - c}$ מטרים`)); return { c }; },
    between(ex) {
      const l = nums(ex.prompt), up = /סולם/.test(ex.prompt), v = up ? { c: l[0], b: l[1], a: Math.sqrt(sq(l[0]) - sq(l[1])) } : { a: l[0], b: l[1], c: Math.hypot(...l) }; scene(ex, parts(ex.visual)[0], v); pairOf(ex, up ? v.a : v.c); return v;
    },
  },
  diag: {
    which(ex) { const R = pic(ex.visual), at = n => R.names.find(q => q.s === n).at, C = 'ABCD', d = (a, b) => len(at(a), at(b)); if (R.names.length !== 5) throw new Error('five names expected'); if (Math.abs(d('A', 'C') - d('B', 'D')) > 40 || d('A', 'C') < d('A', 'B') || d('A', 'C') < d('B', 'C')) throw new Error('not a rectangle ABCD'); oneOf(ex, c => [...c].every(q => C.includes(q)) && Math.abs(C.indexOf(c[0]) - C.indexOf(c[1])) === 2); },
    rect(ex) { const v = legsOf(ex); rectangle(ex.visual); is(ex, v.c); return v; },
    side(ex) { const v = legOf(ex); rectangle(ex.visual); is(ex, v.a); return v; },
    exact(ex) { const v = legsOf(ex); rectangle(ex.visual); if (whole(v.c)) wrong('the root is whole', ex); rootLine(ex, sq(v.a) + sq(v.b)); return v; },
    square(ex) { const s = squarePic(ex.visual); if (VAL(s.side) == null || s.diag !== 'c') throw new Error('what is written on the square'); rootLine(ex, 2 * sq(VAL(s.side))); return { c: VAL(s.side) * Math.SQRT2 }; },
    rootSide(ex) { const v = legOf(ex); rectangle(ex.visual); is(ex, v.a); return { a: v.a }; },
    screen(ex) { const [a, b] = nums(ex.prompt), c = Math.hypot(a, b); is(ex, c); const R = pic(ex.visual), l = R.lines[0]; if (R.lines.length !== 1 || !same(sorted(R.labels.map(q => VAL(q.s)).filter(q => q != null)), sorted([a, b]))) throw new Error('what is written on the screen'); const w = gaps(l.a, l.b); scaleOf([[a, w[0]], [b, w[1]]], 'the screen'); return { c }; },
    fits(ex) { const [a, b, l] = nums(ex.prompt), c = Math.hypot(a, b), m = Math.max(a, b); rectangle(ex.visual); if (l === m || l === c) throw new Error('exactly the length'); isAt(ex, l < m ? 0 : l < c ? 1 : 2); return { c }; },
    perim(ex) { const T = tri(ex.visual); rectangle(ex.visual); if (T.legs.filter(s => s == null).length !== 1) throw new Error('one side should be empty'); const v = sides(T); is(ex, 2 * (v.a + v.b)); return { a: v.miss }; },
    area(ex) { const T = tri(ex.visual); rectangle(ex.visual); if (T.legs.filter(s => s == null).length !== 1) throw new Error('one side should be empty'); const v = sides(T); is(ex, v.a * v.b); return { a: v.miss }; },
    back(ex) { const s = squarePic(ex.visual); if (s.side !== 'a' || s.diag[0] !== '√') throw new Error('what is written on the square'); is(ex, VAL(s.diag) / Math.SQRT2); return { a: VAL(s.diag) / Math.SQRT2 }; },
    between(ex) { const sqr = /של הריבוע/.test(ex.prompt), v = sqr ? (s => ({ c: VAL(s.side) * Math.SQRT2 }))(squarePic(ex.visual)) : legsOf(ex); if (!sqr) rectangle(ex.visual); pairOf(ex, v.c); return v; },
  },
  height: {
    half(ex) { const I = iso(ex.visual); is(ex, I.half === '?' ? must(I.base, 'the base') / 2 : 2 * must(I.halfV, 'half')); if ((I.half === '?') === (I.baseS === '?')) throw new Error('not one question mark'); },
    eq(ex) { const I = iso(ex.visual); if (I.high !== 'a') throw new Error('no letter on the height'); oneOf(ex, c => line(c, { a: I.h })); return { a: I.h }; },
    height(ex) { const I = iso(ex.visual); if (I.high !== 'a') throw new Error('no letter on the height'); is(ex, I.h); return { a: I.h }; },
    leg(ex) { const I = iso(ex.visual); if (I.leg !== 'c') throw new Error('no letter on the side'); is(ex, I.c); return { c: I.c }; },
    base(ex) { const I = iso(ex.visual); if (I.baseS !== '?') throw new Error('no question mark on the base'); is(ex, 2 * I.m); return { a: I.m }; },
    area(ex) { const I = iso(ex.visual); if (I.high != null) throw new Error('the height should be empty'); is(ex, I.m * I.h); return { a: I.h }; },
    perim(ex) { const I = iso(ex.visual); if (I.leg != null) throw new Error('the side should be empty'); is(ex, 2 * I.c + 2 * I.m); return { c: I.c }; },
    equi(ex) { const [s] = nums(ex.prompt), n = s * s - (s / 2) ** 2, I = iso(ex.visual, s); if (I.high !== 'a' || !close(I.c, s) || Math.abs(I.px.base / I.px.leg - 1) > 0.01) throw new Error('not an equilateral triangle'); rootLine(ex, n); return { a: Math.sqrt(n) }; },
    roof(ex) { const [w, q] = nums(ex.prompt), up = /מה הגובה של הגג/.test(ex.prompt), m = w / 2, v = up ? { c: q, h: Math.sqrt(q * q - m * m) } : { h: q, c: Math.hypot(m, q) }; for (const s of [...parts(ex.visual)]) { const I = iso(s); if (!same([I.m, I.h, I.c], [m, v.h, v.c]) || (up ? I.high : I.leg) !== '?') throw new Error('the roof does not fit the text'); } is(ex, up ? v.h : v.c); return { a: v.h, c: v.c }; },
    slip(ex) {
      const I = iso(ex.visual), { m, h, c } = I, b = 2 * m, n = h * h, bad = c * c - b * b, top = [`a^2 + ${m}^2 = ${c}^2`, `a^2 + ${m * m} = ${c * c}`, `a^2 = ${n}`];
      slip(ex, { none: l => eq(l, [...top, `a = ${h}`]), all: l => eq(l, [`a^2 + ${b}^2 = ${c}^2`, `a^2 + ${b * b} = ${c * c}`, `a^2 = ${bad}`, `a = √(${bad})`]) && bad > 0, noRoot: l => eq(l, [...top, `a = ${n}`]), add: l => eq(l, [`a^2 = ${m}^2 + ${c}^2`, `a^2 = ${m * m} + ${c * c}`, `a^2 = ${m * m + c * c}`, `a = √(${m * m + c * c})`]) }, { all: /בכל הבסיס, במקום בחצי ממנו$/, noRoot: /(?:שכח|שכחה) להוציא שורש$/, add: /משוואה שבה הגובה הוא היתר$/ }); return { a: h };
    },
  },
  dist: {
    flat(ex) { const { A, B } = pts(ex.prompt), d = gaps(A, B); samePts(ex, { A, B }); if (d[0] && d[1]) throw new Error('not on one line'); is(ex, d[0] + d[1]); if (!joined(flatPic(ex.visual), A, B)) throw new Error('no line between the points'); },
    legs(ex) { const { R, o } = planeOf(ex), [a, b] = [gaps(o.A, o.C)[0], gaps(o.B, o.C)[1]]; if (o.A[1] !== o.C[1] || o.B[0] !== o.C[0] || !joined(R, o.A, o.C) || !joined(R, o.C, o.B)) throw new Error('the corner is not in its place'); checkBoxesQ(G, L, ex, [a, b]); return { AC: a, BC: b }; },
    dist(ex) { const { R, o } = planeOf(ex), d = gaps(o.A, o.B); if (!joined(R, o.A, o.B)) throw new Error('no line between the points'); if (o.C && (o.C[0] !== o.B[0] || o.C[1] !== o.A[1])) throw new Error('the corner is not in its place'); is(ex, Math.hypot(...d)); return { c: Math.hypot(...d) }; },
    exact(ex) { const { o } = planeOf(ex), d = gaps(o.A, o.B), n = sq(d[0]) + sq(d[1]); if (whole(Math.sqrt(n))) wrong('the root is whole', ex); rootLine(ex, n); return { c: Math.sqrt(n) }; },
    zero(ex) { const { P: p } = pts(ex.prompt), { R, o } = planeOf(ex); if (!near(p, o.P, 0.01) || !joined(R, [0, 0], p)) throw new Error('the point is not in its place'); is(ex, Math.hypot(...p)); return { c: Math.hypot(...p) }; },
    far(ex) { const { R, o } = planeOf(ex), n = ['A', 'B'].map(k => sq(o[k][0]) + sq(o[k][1])); if (!joined(R, [0, 0], o.A) || !joined(R, [0, 0], o.B)) throw new Error('no lines from the origin'); isAt(ex, n[0] === n[1] ? 2 : n[0] > n[1] ? 0 : 1); const said = pts(strings({ solution: ex.solution }).join(' ')); if (!near(said.A, o.A, 0.01) || !near(said.B, o.B, 0.01)) throw new Error('other points in the solution'); },
    noPic(ex) { const { A, B } = pts(ex.prompt), c = Math.hypot(...gaps(A, B)); is(ex, c); if (/pl-g/.test(ex.visual || '')) throw new Error('a picture'); return { c }; },
    perim(ex) { const { R, o } = planeOf(ex), [a, b] = [gaps(o.A, o.C), gaps(o.B, o.C)].map(d => d[0] + d[1]), c = Math.hypot(a, b); if (![['A', 'B'], ['B', 'C'], ['A', 'C']].every(([p, q]) => joined(R, o[p], o[q])) || !close(c, Math.hypot(...gaps(o.A, o.B)))) throw new Error('not a right triangle'); is(ex, a + b + c); return { c, AC: a, BC: b }; },
    rect(ex) { const q = pts(ex.prompt), { R, o } = planeOf(ex); samePts(ex, q); if (![['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['A', 'C']].every(([a, b]) => joined(R, o[a], o[b]))) throw new Error('not a rectangle with a diagonal'); const [a, b] = [gaps(q.A, q.B), gaps(q.B, q.C)].map(d => { if (d[0] && d[1]) throw new Error('a side that is not straight'); return d[0] + d[1]; }); rootLine(ex, a * a + b * b); return { c: Math.hypot(a, b), AB: a, BC: b }; },
    slip(ex) {
      const { A, B } = pts(ex.prompt), [a, b] = gaps(A, B), n = a * a + b * b, w = Math.abs(A[0] + B[0]), m = w * w + b * b, root = v => (whole(Math.sqrt(v)) ? `c = ${Math.sqrt(v)}` : `c = √(${v})`), rest = (d, s) => [`c^2 = ${d}^2 + ${b}^2`, `c^2 = ${s}`], up = `${B[1]} - ${A[1]} = ${b}`, ok = `${-A[0]} + ${B[0]} = ${a}`, big = Math.max(-A[0], B[0]), low = Math.min(-A[0], B[0]); if (!(A[0] < 0 && B[0] > 0)) throw new Error('the points are on one side');
      slip(ex, { none: l => eq(l, [ok, up, ...rest(a, n), root(n)]), neg: l => eq(l, [`${big} - ${low} = ${w}`, up, ...rest(w, m), root(m)]) && w !== a, noRoot: l => eq(l, [ok, up, ...rest(a, n), `c = ${n}`]), add: l => eq(l, [ok, up, `c = ${a} + ${b}`, `c = ${a + b}`]) }, { neg: /באורך של הניצב הראשון$/, noRoot: /(?:שכח|שכחה) להוציא שורש$/, add: /את הניצבים, במקום את הריבועים שלהם$/ }); return { c: Math.sqrt(n) };
    },
    between(ex) { const { o } = planeOf(ex), c = Math.hypot(...gaps(o.A, o.B)); pairOf(ex, c); return { c }; },
  },
  check: {
    fill(ex) { const r = rightOf(nums(ex.prompt)), T = three(ex.visual.split('<div class="py-sq"')[0]), h = ex.boxes.head.map(s => mathParts(s)[0]); if (!same(sorted(T.v), [r.p, r.q, r.c]) || T.marks) throw new Error('the picture does not fit'); if (h[0] !== `${r.p}^2 + ${r.q}^2` || h[1] !== `${r.c}^2`) throw new Error('wrong heads'); compare(ex, r); },
    two(ex) { compare(ex, rightOf(nums(ex.prompt))); if (!/הקצרות/.test(ex.boxes.head[0]) || !/הארוכה/.test(ex.boxes.head[1])) throw new Error('wrong heads'); },
    is(ex) {
      const [p] = parts(ex.visual || ''), T = p && three(p), l = T ? T.v : nums(ex.prompt), r = rightOf(l); if (T && T.marks) throw new Error('the right angle is marked in the question'); isAt(ex, r.ok ? 0 : r.s > r.c * r.c ? 1 : 2, { min: 3 });
      for (const c of ex.choices) { const [s, z] = mathParts(c); if (ev(s) !== r.s || ev(z) !== r.c * r.c) throw new Error('wrong numbers in a choice: ' + c); }
    },
    which(ex) { oneOf(ex, c => { const T = three(c); if (T.marks) throw new Error('the right angle is marked in the question'); return rightOf(T.v).ok; }, { min: 3 }); },
    where(ex) {
      const l = Object.fromEntries([...ex.prompt.matchAll(/\$([A-C]{2}) = (\d+)\$/g)].map(m => [m[1], +m[2]])), r = rightOf(Object.values(l)); if (Object.keys(l).sort().join() !== 'AB,AC,BC') throw new Error('not three sides'); const far = Object.keys(l).find(k => l[k] === r.c); isAt(ex, r.ok ? [...'ABC'].findIndex(c => !far.includes(c)) : 3, { min: 4 });
      for (const s of ex.solution.filter(q => q.svg)) { const T = tri(s.svg), n = [T.O, T.A, T.B].map(p => nameAt(T.R, p)); if (!r.ok || far.includes(n[0]) || T.legs.some((v, i) => l[sortedS([n[0], n[i + 1]])] !== VAL(v)) || VAL(T.hyp) !== r.c) throw new Error('names or lengths in the solution picture'); }
    },
    third(ex) { const l = nums(ex.prompt), up = /^הצלע הארוכה ביותר/.test(ex.prompt), v = up ? { c: l[0], b: l[1], a: Math.sqrt(sq(l[0]) - sq(l[1])) } : { a: l[0], b: l[1], c: Math.hypot(...l) }; is(ex, up ? v.a : v.c); return v; },
    corner(ex) {
      const [a, b, m] = nums(ex.prompt), c = Math.hypot(a, b), R = pic(parts(ex.visual)[0]), room = /החדר/.test(ex.prompt); if (R.marks.length) throw new Error('the right angle is marked in the question');
      const V = R.labels.map(l => { const z = closest(l, R.lines); return [VAL(l.s), len(z.a, z.b)]; }); if (!same(sorted(V.map(q => q[0])), sorted([a, b, m]))) throw new Error('wrong lengths'); scaleOf(V, 'the corner');
      oneOf(ex, q => (m === c ? q === 'כן, הזווית ישרה' : q === `לא. כשהזווית ישרה, ${room ? 'המרחק' : 'האלכסון'} הוא $${c}$ ס״מ`)); return { c };
    },
    slip(ex) {
      const r = rightOf(nums(ex.prompt)), { p, q, c, s } = r, says = /ש(יש|אין) במשולש זווית ישרה/.exec(ex.prompt)[1] === 'יש';
      const { l, k } = slip(ex, { none: t => eq(t, [`${p}^2 + ${q}^2 = ${p * p} + ${q * q}`, `${p}^2 + ${q}^2 = ${s}`, `${c}^2 = ${c * c}`]), long: t => eq(t, [`${q}^2 + ${c}^2 = ${q * q} + ${c * c}`, `${q}^2 + ${c}^2 = ${q * q + c * c}`, `${p}^2 = ${p * p}`]), twice: t => eq(t, [`${p}^2 + ${q}^2 = ${2 * p} + ${2 * q}`, `${p}^2 + ${q}^2 = ${2 * (p + q)}`, `${c}^2 = ${2 * c}`]), first: t => eq(t, [`${p} + ${q} = ${p + q}`, `${p + q}^2 = ${sq(p + q)}`, `${c}^2 = ${c * c}`]) }, { long: /לריבוע של צלע קצרה, ולא לריבוע של הצלע הארוכה$/, twice: /כל צלע ב־\$2\$, במקום בעצמה$/, first: /את הצלעות לפני ש(?:העלה|העלתה) בריבוע$/ });
      const e = l.slice(-2).map(t => +t.split(' = ').pop()); if ((e[0] === e[1]) !== says) wrong('the decision does not follow from the lines', ex); if (k === 'none' && says !== r.ok) wrong('a right check with a wrong decision', ex); if (k !== 'none' && !r.ok) wrong('two mistakes at once', ex);
    },
    area(ex) { const r = rightOf(nums(ex.prompt)); if (!r.ok) throw new Error('not a right triangle'); is(ex, (r.p * r.q) / 2); },
  },
};
function sortedS(l) { return [...l].sort().join(''); }
function area2(p) { return Math.abs(p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + (x * b - a * y) / 2; }, 0)); }
function compare(ex, r) { // שני המספרים שמשווים ביניהם, והסברים לטעויות
  checkBoxesQ(G, L, ex, [r.s, r.c * r.c], { max: 1000 }); const st = l => checkAnswer(ex, l.map(String));
  if (!st([2 * (r.p + r.q), r.c * r.c]).msg || !st([r.s, 2 * r.c]).msg || !st([sq(r.p + r.q), r.c * r.c]).msg) wrong('a common mistake is not explained', ex);
}
function byWords(ex) { // בלי ציור: שני ניצבים, או היתר וניצב
  const l = nums(ex.prompt), up = /האורך של היתר הוא|^הצלע הארוכה ביותר/.test(ex.prompt), v = up ? { c: l[0], b: l[1], a: Math.sqrt(sq(l[0]) - sq(l[1])) } : { a: l[0], b: l[1], c: Math.hypot(...l) };
  if (l.length !== 2 || (!up && !/האורכים של הניצבים/.test(ex.prompt))) throw new Error('cannot read the question'); is(ex, up ? v.a : v.c); return v;
}
function rectangle(svg) { const R = pic(svg), E = R.lines.slice(0, 4); if (R.lines.length !== 5 || E.some((l, i) => !near(l.b, E[(i + 1) % 4].a) || Math.abs(angle(l.b, l.a, E[(i + 1) % 4].b) - 90) > 0.6)) throw new Error('not a rectangle'); }
function squarePic(svg) { rectangle(svg); const T = tri(svg), l = T.legs.filter(s => s != null); if (l.length !== 1 || Math.abs(T.px[0] - T.px[1]) > 0.4) throw new Error('not a square'); if (VAL(l[0]) != null) scaleOf([[VAL(l[0]), T.px[0]]]); return { side: l[0], diag: T.hyp }; }
// משולש שווה שוקיים: מה כתוב ליד הבסיס, חצי הבסיס, הגובה והשוק, והאורכים האמיתיים שלהם
function iso(svg, all) {
  const T = pic(svg), [D, X, Y] = corner(T, T.marks[0]), solid = T.lines.filter(l => l.cls !== 'dash' && !near(l.a, D) && !near(l.b, D)), tip = [X, Y].find(p => T.lines.some(l => l.cls === 'dash' && (near(l.a, p) || near(l.b, p)))), foot = [X, Y].find(p => p !== tip), other = [2 * D[0] - foot[0], 2 * D[1] - foot[1]];
  const legs = solid.filter(l => near(l.a, tip) || near(l.b, tip)), is2 = (l, p, q) => (near(l.a, p) && near(l.b, q)) || (near(l.a, q) && near(l.b, p)); if (legs.length !== 2 || !legs.some(l => is2(l, tip, foot)) || !legs.some(l => is2(l, tip, other))) throw new Error('not two equal sides, with the height between them');
  const out = {}; for (const l of T.labels) { const z = closest(l, [...T.lines, ...T.dims]), k = z.cls === 'dim' || is2(z, foot, other) ? 'baseS' : is2(z, tip, D) ? 'high' : is2(z, D, foot) || is2(z, D, other) ? 'half' : 'leg'; if (out[k] != null && out[k] !== l.s) throw new Error('two different lengths on one side'); out[k] = l.s; if (k === 'baseS' && z.cls === 'dim' && Math.abs(len(z.a, z.b) - 2 * len(D, foot)) > 0.4) throw new Error('the measure line is not as long as the base'); }
  let [base, halfV, h, c] = [out.baseS, out.half, out.high, out.leg].map(VAL), m = halfV ?? (base != null ? base / 2 : null); const px = { base: 2 * len(D, foot), leg: len(tip, foot), high: len(tip, D) };
  if (all) { c = all; m = all / 2; } if (m == null && h != null && c != null) m = Math.sqrt(c * c - h * h); if (h == null && c != null) h = Math.sqrt(c * c - m * m); if (c == null && h != null) c = Math.hypot(m, h);
  scaleOf([[m, px.base / 2], [h, px.high], [c, px.leg]], 'the triangle'); return { ...out, base, halfV, m, h, c, px };
}
function samePts(ex, q) { const { o } = planeOf(ex); for (const k of Object.keys(q)) if (!o[k] || !near(o[k], q[k], 0.01)) throw new Error(`the point ${k} is not in its place`); }
function truckPic(svg, { b, z, x, y }) { // הכבאית: כל המידות באותו קנה מידה
  const R = pic(svg), hyp = R.lines.find(l => l.cls === 'none'), base = R.lines.find(l => l.cls === 'dash'), O = near(base.a, hyp.a) || near(base.a, hyp.b) ? base.b : base.a, k = scaleOf([[z, len(hyp.a, hyp.b)], [x, len(base.a, base.b)]], 'the ladder'), up = R.dims.map(d => len(d.a, d.b) / k);
  if (Math.abs(angle(O, near(base.a, O) ? base.b : base.a, [O[0], O[1] + 10]) - 90) > 0.5 || !near(R.marks[0].O, O)) throw new Error('no right angle at the building'); if (!up.some(v => Math.abs(v - b) < 0.12) || !up.some(v => Math.abs(v - y) < 0.2 || Math.abs(v - y - b) < 0.2)) throw new Error('the heights are not to scale: ' + up.map(v => v.toFixed(1)));
  for (const l of R.labels.filter(q => VAL(q.s) != null)) { const d = closest(l, [hyp, base, ...R.dims]); if (Math.abs(len(d.a, d.b) / k - VAL(l.s)) > 0.2) throw new Error('a length next to the wrong line: ' + l.s); }
}
function treesPic(svg, { h, k: low, d, c }) { // שני העצים: הגבהים, המרחק והדרך של הציפור
  const R = pic(svg), fly = R.lines.find(l => l.cls !== 'dash'), px = scaleOf([[c, len(fly.a, fly.b)], [d, Math.abs(fly.a[0] - fly.b[0])], [h - low, Math.abs(fly.a[1] - fly.b[1])]], 'the trees'), tops = sorted([fly.a[1], fly.b[1]]).map(v => v / px); if (Math.abs(tops[0] - low) > 0.15 || Math.abs(tops[1] - h) > 0.15) throw new Error('the trees are not to scale');
  for (const m of R.dims) { const v = len(m.a, m.b) / px; if (![h, low, h - low].some(q => Math.abs(q - v) < 0.15)) throw new Error('a measure line of ' + v.toFixed(1)); }
  const L2 = R.labels.map(l => l.s).filter(s => VAL(s) != null).map(VAL); if (!L2.includes(d) || !L2.includes(low)) throw new Error('missing lengths');
}

/* ---------- בדיקות משותפות לכל השאלות ---------- */
const HAS = /[ac]/;
function common(g, lv, ex, vars = {}) {
  // שורות עם אותיות: מציבים את האורך האמיתי. שורות עם מעלות: בלי הסימן °
  for (const m of [...ex.solution.map(s => s.m).filter(Boolean), ...ex.solution.flatMap(s => mathParts(s.t || '')), ...ex.hints.flatMap(mathParts)]) {
    if (!/=/.test(m) || /\?/.test(m)) continue;
    if (/^[A-Z]{2} = \d+$/.test(m)) { const [k, v] = m.split(' = '); if (vars[k] !== +v) wrong('false line: ' + m, ex); continue; }
    const s = m.replace(/°/g, ''), l = letters(s.replace(/=/g, '+0+')); if (!l.length && s === m) continue;
    if (l.some(q => vars[q] == null)) { wrong(`no value for ${l} in ${m}`, ex); continue; }
    if (!line(s, vars)) wrong(`false line: ${m} (${l.map(q => `${q} = ${vars[q]}`)})`, ex);
  }
  checkNumbers(g, lv, ex, m => /°|^[A-Z]{2} = /.test(m));
  for (const w of chainSlips(ex.solution.filter(s => !/√|\(/.test(s.m || '')))) if (!/a\^2|c\^2/.test(w)) wrong(w, ex);
  // המספרים שברמזים: "הוא 25 ועוד 144", "הוא 169 פחות 25"
  if (vars.a != null || vars.c != null) for (const h of ex.hints) for (const m of h.matchAll(/(?:הוא|יוצא) \$([\d,]+)\$ (ועוד|פחות) \$([\d,]+)\$/g)) {
    const v = m[2] === 'ועוד' ? no(m[1]) + no(m[3]) : no(m[1]) - no(m[3]), ok = [vars.a, vars.b, vars.c].filter(q => q != null).some(q => close(sq(q), v) || close(q, v)); if (!ok && !/ההפרש|הדרך על השביל/.test(h)) wrong(`numbers in a hint: ${m[0]}`, ex);
  }
  // הציורים: כל מה שלא נמדד כבר
  const pics = [...parts(ex.visual || ''), ...ex.solution.filter(s => s.svg).flatMap(s => parts(s.svg)), ...(ex.choiceSvg ? ex.choices : [])];
  if (fig.clash) wrong(`${fig.clash} labels touch something in a picture`, ex);
  for (const p of pics) if (!isScene(p)) try { drawn(p); } catch (e) { wrong('a picture: ' + e.message, ex); }
  if (g === 'story' && vars.c != null) for (const s of ex.solution) if (s.svg && isScene(s.svg) && !['truck', 'trees', 'tree'].includes(ex.check.k)) try { scene(ex, s.svg, { a: vars.a, b: vars.b, c: vars.c }); } catch (e) { wrong('the solution picture: ' + e.message, ex); }
  for (const s of ex.solution) if (s.svg && /class="pl-g"/.test(s.svg)) { for (const w of planeSlips(s.svg)) wrong('a solution picture: ' + w, ex); if (vars.c != null && readPlane(s.svg).walk && !close(Math.hypot(...readPlane(s.svg).walk.tags), vars.c)) wrong('the arrows do not fit the answer', ex); }
  if (/class="pl-g"/.test(ex.visual || '')) for (const w of planeSlips(ex.visual)) wrong('a picture: ' + w, ex);
  for (const w of outSlips(ex.solution)) wrong('a solution picture: ' + w, ex);
  for (const s of [...strings(ex), (ex.visual || '').replace(/<[^>]*>/g, ' ')]) if (FOUR.test(s)) wrong('a comma in a number of four digits', ex);
  // רשימת הריבועים: יש בה כל מספר שגדול מ־12 שצריך להעלות בריבוע, או שהוא השורש. מספרים עגולים עד 100 מחשבים בראש
  const EASY = ['op', 'eq', 'eqs', 'draw', 'pics', 'letters']; // בשאלות האלה לא צריך לחשב
  const list = squares(ex.visual), text = EASY.includes(ex.check.k) ? '' : ex.solution.map(s => s.m || (s.table ? s.table.rows.flat().join(' ') : '')).join('\n'), need = new Set([...[...text.matchAll(/(?<![\d√(])(\d+)\^2/g)].map(m => +m[1]), ...[...text.matchAll(/√[\d,]+ = (\d+)/g)].map(m => +m[1])].filter(n => n > 12 && !(n % 10 === 0 && n <= 100)));
  for (const n of need) if (!list.includes(n)) wrong(`${n} squared is not in the list of squares`, ex);
  // מי שכתוב בשאלה: הוא או היא, ואותו מין בכל התשובות
  if (/טעות\?/.test(ex.prompt)) { const f = FEM.test(ex.prompt.split('האם יש')[1]), all = [...ex.choices, ...ex.solution.map(s => s.t || '')].join(' '); if (f ? /(?:^|\s)הוא (?:שכח|חיבר|כפל|חישב|כתב|חילק|חיסר|הוציא|השתמש|טעה|השווה)/.test(all) : /(?:^|\s)היא (?:שכחה|חיברה|כפלה|חישבה|כתבה|חילקה|חיסרה|הוציאה|השתמשה|טעתה|השוותה)/.test(all)) wrong('he and she are mixed', ex); if (f && MASC.test(ex.prompt.split('האם יש')[1])) wrong('he and she are mixed in the question', ex); }
}
const FOUR = /(?<![\d,])\d,\d{3}(?![\d,])/; // פסיק כותבים רק מ־10,000 והלאה, כמו בשאר האתר
function each(g, lv, ex) {
  [G, L] = [g, lv]; const k = ex.check && ex.check.k, f = CHECK[g][k]; if (!f) throw new Error('no check for ' + k);
  seen[`${g}.${k}`] = (seen[`${g}.${k}`] || 0) + 1;
  const vars = f(ex) || {}; common(g, lv, ex, vars);
  if (ex.kind === 'choice') return;
  if (ex.boxes) return;
  checkNumber(g, lv, ex, { whole: true, max: 1300 });
}

/* ---------- ההסברים הכתובים ---------- */
// שורה עם אות: מציבים את מה שיצא בסוף אותו חלק של ההסבר, ובודקים שכל השורות שלפניו נכונות
const lessonLine = (m, s) => {
  const i = s.lesson.findIndex(b => b.m === m);
  if (i < 0) return m === 'c^2 = 13' ? /\$2\$ ו־\$3\$/.test(s.about) : line(m, { a: 3, b: 4, c: 5 }); // בפתיחה
  const j = s.lesson.findIndex((b, q) => q > i && b.h), part = s.lesson.slice(i, j < 0 ? undefined : j).filter(b => b.m && letters(b.m.replace(/=/g, '+0+')).length), [v] = letters(m.replace(/=/g, '+0+')), end = part[part.length - 1].m.split('=');
  return end[0].trim() === v && line(m, { [v]: ev(end[end.length - 1]) });
};
// בפתיחה של שלב 3 האותיות גדולות, כמו בסרטון. הבודק המשותף קורא רק אותיות קטנות
const small = { ...UNIT, steps: UNIT.steps.map(s => ({ ...s, about: s.about.replace('A^2 + B^2 = C^2', 'a^2 + b^2 = c^2') })) };
run({ GEN, TEST_PLAN, UNIT: small }, each, { line: lessonLine });

let more = 0; const bad = msg => { more++; console.log('FAIL ' + msg); };
if (!only) {
  const KINDS = Object.entries(CHECK).flatMap(([g, o]) => Object.keys(o).map(k => `${g}.${k}`)); if (N >= 200) for (const k of KINDS) if (!seen[k]) bad('a kind of question that never appeared: ' + k);
  for (const t of [UNIT.title, UNIT.blurb, UNIT.intro, ...UNIT.prereq.map(p => p.text), ...UNIT.steps.map(s => s.title)]) if (/[$*^]/.test(t || '')) bad(`signs that are shown as they are: ${t}`); // כאן האתר לא מפענח $…$
  for (const s of UNIT.steps) {
    [G, L] = [s.gen, 0]; fig.clash = 0;
    for (const b of s.lesson) if (b.svg) try { for (const p of parts(b.svg)) { if (/class="py-w"/.test(p)) { if (pic(p).fills.length === 3) onSides(p); } else if (isScene(p)) { if (pic(p).marks.length) tri(p, { scene: true }); else drawn(p); } else drawn(p); } if (/class="pl-g"/.test(b.svg)) for (const w of planeSlips(b.svg)) throw new Error(w); } catch (e) { bad(`a picture in the lesson "${s.title}": ${e.message}`); }
    if ([s.about, ...s.lesson.flatMap(b => [b.t, b.m])].some(t => FOUR.test(t || ''))) bad(`a comma in a number of four digits in the lesson "${s.title}"`);
    for (const w of outSlips(s.lesson)) bad(`a picture in the lesson "${s.title}": ${w}`);
    const v = s.video, secs = d => { const [m, q] = d.split(':').map(Number); return m * 60 + q; }; if (!v) continue;
    const from = v.start || 0, to = v.end || from + secs(v.dur); if (to - from !== secs(v.dur)) bad(`video times in "${s.title}"`);
    const say = [...(v.part || '').matchAll(/(\d+:\d\d)/g)].map(m => secs(m[1])); if (v.part ? say[say.length - 1] !== to || (say.length === 2 ? say[0] !== from : from !== 0) : v.start || v.end) bad(`the part of the video is not described well in "${s.title}"`);
  }
  for (const m of 'A^2 + B^2 = C^2'.split(' ').filter(t => /[A-Z]/.test(t))) if (!UNIT.steps[2].about.includes(m)) bad('the opening of stage 3 changed');
}
if (process.argv.includes('stats')) console.table(seen);
finish(more);
