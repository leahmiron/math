// בדיקה אוטומטית של היחידה "שתי משוואות עם שני נעלמים". התשובות מחושבות כאן מחדש, רק לפי מה שכתוב בשאלה ומה שרואים בציור ובטבלה.
// חוץ מהתשובה נבדק גם כל צעד בפתרון: האם מה שכתוב לפני השורה ("מחסרים 6 משני האגפים") באמת מוביל מהשורה הקודמת לשורה הזו.
import { GEN, TEST_PLAN, UNIT } from '../../systems.js';
import { checkAnswer } from '../../exercises.js';
import { plane } from '../../plane.js';
import { N, only, run, finish, fail, ev, close, letters, lastLine, mathParts, splitRel, checkNumbers, checkNumber, checkChoiceList, checkGridQ, checkBoxesQ, checkLineExpr, readPlane, readRows, readPts, picSlips, outSlips } from './lib_check.mjs';

const seen = {}; // כמה פעמים נבדק כל סוג של שאלה
const hit = k => { seen[k] = (seen[k] || 0) + 1; };
const nums = s => mathParts(s).filter(m => /^-?[\d.]+$/.test(m)).map(Number);
const eqP = (p, q) => close(p[0], q[0]) && close(p[1], q[1]);
const HE = ['א', 'ב', 'ג'], NTH = { 'הראשונה': 0, 'השנייה': 1 }, other = { x: 'y', y: 'x' };

/* ---------- משוואות ---------- */
// "3x - 2y = 5" -> { a: 3, b: -2, c: 5 }, כלומר ax + by = c. קוראים את המקדמים מהצבה של מספרים
function eqOf(m) {
  const p = splitRel(m);
  if (!p || p[1] !== '=') throw new Error('not an equation: ' + m);
  const f = (x, y) => ev(p[0], { x, y }) - ev(p[2], { x, y }), c = f(0, 0), a = f(1, 0) - c, b = f(0, 1) - c;
  if (!close(f(2, 3), 2 * a + 3 * b + c)) throw new Error('not linear: ' + m);
  return { a, b, c: -c || 0, m };
}
const isEq = m => /=/.test(m) && letters(m.replace(/=/g, '+0+')).some(l => l === 'x' || l === 'y') && !/k/.test(m);
const eqsIn = s => mathParts(s).filter(isEq).map(eqOf);
const on = (E, [x, y]) => close(E.a * x + E.b * y, E.c);
const det = (E, F) => E.a * F.b - E.b * F.a;
const solve = (E, F) => { const d = det(E, F); if (close(d, 0)) throw new Error(`no single solution: ${E.m} and ${F.m}`); return [(E.c * F.b - F.c * E.b) / d || 0, (E.a * F.c - F.a * E.c) / d || 0]; };
const sameLine = (E, F) => close(det(E, F), 0) && close(E.a * F.c, F.a * E.c) && close(E.b * F.c, F.b * E.c);
const count = (E, F) => (!close(det(E, F), 0) ? 0 : sameLine(E, F) ? 2 : 1); // 0: פתרון אחד, 1: אין פתרון, 2: אינסוף
const twins = (E, F) => close(E.a, F.a) && close(E.b, F.b) && close(E.c, F.c); // בדיוק אותה משוואה
const alone = E => (/^\s*[xy]\s*=/.test(E.m) ? E.m.trim()[0] : null); // האות שלבד, אם יש

/* ---------- שני הציורים המיוחדים של היחידה ---------- */
const texts = (svg, cls) => [...svg.matchAll(/<text class="([^"]+)" x="([-\d.]+)" y="([-\d.]+)"[^>]*>(.*?)<\/text>/g)].filter(m => m[1] === cls).map(m => ({ x: +m[2], y: +m[3], s: m[4].replace(/<[^>]*>/g, '').replace(/\u2212/g, '-').replace(/·/g, '*') }));
const rowsOf = T => [...new Set(T.map(t => t.y))].sort((a, b) => a - b).map(y => T.filter(t => t.y === y).sort((a, b) => a.x - b.x));
// שתי משוואות זו מתחת לזו ומתחתן התוצאה: הפעולה, שלוש המשוואות, ואילו איברים מחוקים בקו
function readCols(svg) {
  if (!/class="co-line"/.test(svg) || !/class="fn-n"/.test(svg)) return null;
  const R = rowsOf(texts(svg, 'fn-n')), op = R[1][0].s, lines = R.map((r, i) => r.slice(i === 1 ? 1 : 0)), cut = [...svg.matchAll(/<line class="sy-cut" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map(m => m.slice(1).map(Number)).map(([x1, y1, x2, y2]) => {
    const x = (x1 + x2) / 2, y = (y1 + y2) / 2 + 6, t = lines.flat().filter(q => /[xy]/.test(q.s)).reduce((b, q) => (Math.abs(q.y - y) * 3 + Math.abs(q.x - 10 - x) < Math.abs(b.y - y) * 3 + Math.abs(b.x - 10 - x) ? q : b));
    return `${lines.findIndex(l => l.includes(t))}${t.s.slice(-1)}`;
  });
  return { op, rows: lines.map(l => l.map(t => t.s).join(' ')), cut: cut.sort() };
}
function colSlips(svg) {
  const C = readCols(svg); if (!C) return [];
  const coefs = m => (isEq(m) ? eqOf(m) : { a: 0, b: 0, c: +m.split('=')[1] }), [E, G, R] = C.rows.map(coefs), s = C.op === '+' ? 1 : -1, out = [];
  if (!/^[+-]$/.test(C.op) || !close(E.a + s * G.a, R.a) || !close(E.b + s * G.b, R.b) || !close(E.c + s * G.c, R.c)) out.push(`wrong columns: ${C.rows.join(' | ')} with ${C.op}`);
  const want = [0, 1].flatMap(i => [[R.a, E.a, 'x'], [R.b, E.b, 'y']].filter(([r, e]) => close(r, 0) && !close(e, 0)).map(([, , l]) => `${i}${l}`)).sort();
  if (want.join() !== C.cut.join()) out.push(`crossed out ${C.cut}, expected ${want}: ${C.rows.join(' | ')}`);
  return out;
}
// הצבה: המשוואה שבה אות לבד, המשוואה שמציבים בה, והתוצאה
const readSub = svg => (/class="ex-ring"/.test(svg) && /class="ex-num"/.test(svg) ? rowsOf(texts(svg, 'ex-num')).map(r => r.map(t => t.s).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')')) : null);
function subSlips(svg) {
  const R = readSub(svg); if (!R) return [];
  if (R.length !== 3) return ['a substitution picture with ' + R.length + ' rows'];
  const [S, E, Z] = R.map(m => m.split('=').map(s => s.trim())), v = S[0], u = other[v], out = [];
  for (const t of [-3, 0, 1, 2, 7]) { const p = { [u]: t, [v]: ev(S[1], { [u]: t }) }; if (!close(ev(Z[0], { [u]: t }), ev(E[0], p)) || !close(ev(Z[1]), ev(E[1]))) { out.push(`wrong substitution: ${R.join(' | ')}`); break; } }
  if (letters(Z.join('+')).join() !== u) out.push(`${v} is still there: ${R[2]}`);
  return out;
}

/* ---------- כל צעד בפתרון ---------- */
const PTS = [[0, 0], [1, 0], [0, 1], [2, 3], [-3, 5], [7, -2]];
const sides = m => { const p = m.split('='); if (p.length !== 2) throw new Error('not one equality: ' + m); return p.map(q => (x, y) => ev(q, { x, y })); };
const alike = (f, h) => PTS.every(([x, y]) => close(f(x, y), h(x, y)));
const change = (m, how) => sides(m).map(f => (x, y) => how(f(x, y), x, y));
// blocks: הפתרון או ההסבר.  sys: שתי המשוואות, אם יש.  miss: לכאן נכנסים המשפטים שאף כלל לא בדק את השורה שאחריהם
const miss = {};
function stepSlips(blocks, sys = []) {
  const out = []; let prev = null, scaled = {}, full = null; // full: המשוואה האחרונה עם שתי האותיות
  const expect = (m, want, why) => { const got = sides(m); if (!want.every((w, i) => alike(w, got[i]))) out.push(`${why} does not give ${m}`); };
  blocks.forEach((b, i) => {
    if (b.h) { prev = null; scaled = {}; }
    if (b.svg) {
      const C = readCols(b.svg), S = readSub(b.svg), t = blocks[i - 1]?.t || '';
      if (C) {
        // השורות של הציור הן המשוואות שעליהן מדברים לפניו
        const nth = [...t.matchAll(/המשוואה (החדשה )?(הראשונה|השנייה)|המשוואה (החדשה)(?! ה)/g)].map(q => (q[3] ? Object.values(scaled)[0] : q[1] ? scaled[NTH[q[2]]] : sys[NTH[q[2]]]?.m)), rows = C.rows;
        if (nth.length === 2 && nth.every(Boolean) && !nth.every((m, k) => twins(eqOf(m), eqOf(rows[k])))) out.push(`"${t}" but the picture shows ${rows.join(' | ')}`);
        if (/מחברים/.test(t) && C.op !== '+' || /מחסרים/.test(t) && C.op !== '-') out.push(`"${t}" but the picture has ${C.op}`);
        const g = t.match(/ו־\$([xy])\$ נעלם/); if (g && /[xy]/.test(rows[2]) && letters(rows[2]).includes(g[1])) out.push(`${g[1]} does not vanish in ${rows[2]}`);
      }
      prev = C ? C.rows[2] : S ? S[2] : null;
    }
    const start = b.t?.match(/^במשוואה (הראשונה|השנייה) (ליד|כל המספרים)/); // מכאן עובדים על המשוואה הזו
    if (start && sys[NTH[start[1]]]) prev = sys[NTH[start[1]]].m;
    if (!b.m || !/=/.test(b.m)) return;
    if (/k/.test(b.m)) { prev = b.m; return; }
    const t = blocks[i - 1]?.t, T = t && t.replace(/\.$/, ''), arg = T && T.match(/\$([^$]*)\$/)?.[1], from = blocks[i - 1]?.m || blocks[i - 1]?.svg ? prev : null;
    let q;
    try {
      if (!t) { if (from && isEq(from) && isEq(b.m) && !sys.some(E => E.m === b.m)) { const [A, B] = [eqOf(from), eqOf(b.m)]; if (!sameLine(A, B)) out.push(`${from} and ${b.m} are different`); } } else if ((q = T.match(/^(מחסרים|מוסיפים) \$([^$]*)\$ (משני|לשני) האגפים:$|$^/))) {
        const s = q[1] === 'מחסרים' ? -1 : 1, e = q[2];
        if (prev) expect(b.m, change(prev, (v, x, y) => v + s * ev(e, { x, y })), `${prev}, ${T}`);
      } else if ((q = T.match(/^מבודדים את \$([xy])\$ במשוואה (הראשונה|השנייה)\. (מוסיפים|מחסרים) \$([^$]*)\$ (?:משני|לשני) האגפים:$/))) {
        const k = q[3] === 'מחסרים' ? -1 : 1; if (sys[NTH[q[2]]]) expect(b.m, change(sys[NTH[q[2]]].m, (v, x, y) => v + k * ev(q[4], { x, y })), T);
        if (!new RegExp(`^${q[1]} =`).test(b.m)) out.push(`${q[1]} is not alone in ${b.m}`);
      } else if ((q = T.match(/כופלים (?:את שני האגפים של )?(?:את )?(?:ה?משוואה(?: (הראשונה|השנייה))?|אותה) ב־\$([^$]*)\$:$/))) { // גם "כדי שיהיה 12x גם במשוואה הראשונה, כופלים אותה ב־4:"
        const E = sys[NTH[q[1]] ?? 0]; if (E) { expect(b.m, change(E.m, v => v * ev(q[2])), `${E.m}, ${T}`); if (q[1]) scaled[NTH[q[1]]] = b.m; }
        const w = T.match(/^כדי שיהיה \$([^$]*x)\$/); if (w && !close(eqOf(b.m).a, ev(w[1], { x: 1 }))) out.push(`${w[1]} is not in ${b.m}`);
        const d = T.match(/^המספר \$(\d+)\$ מתחלק גם ב־\$(\d+)\$ וגם ב־\$(\d+)\$/); if (d && (d[1] % d[2] || d[1] % d[3])) out.push(T);
      } else if ((q = T.match(/^במשוואה (הראשונה|השנייה) כתוב \$([^$]*)\$, ולכן במשוואה (הראשונה|השנייה) צריך להיות \$([^$]*)\$\. כופלים את המשוואה (הראשונה|השנייה), ומקבלים:$/))) {
        const [A, B, l] = [sys[NTH[q[1]]], sys[NTH[q[3]]], letters(q[2])[0]], has = (E, t) => close(l === 'x' ? E.a : E.b, ev(t, { [l]: 1 })), R = eqOf(b.m);
        if (q[1] === q[3] || q[3] !== q[5] || !has(A, q[2]) || !has(R, q[4]) || !sameLine(B, R) || !close(ev(q[2], { [l]: 1 }), -ev(q[4], { [l]: 1 }))) out.push(`"${T}" ${b.m}`);
      } else if ((q = T.match(/^במשוואה (הראשונה|השנייה) \$([xy])\$ כבר לבד\. מציבים בה \$(-?\d+)\$ במקום \$([xy])\$:$/))) {
        const E = sys[NTH[q[1]]]; if (alone(E) !== q[2] || q[4] === q[2]) out.push(T); expect(b.m, sides(E.m).map(f => (x, y) => f(q[4] === 'x' ? +q[3] : x, q[4] === 'y' ? +q[3] : y)), T);
      } else if (/^פותחים את הסוגריים במשוואה הראשונה:$/.test(T)) expect(b.m, sides(sys[0].m), T);
      else if ((q = T.match(/כשמציבים \$0\$ במקום \$([xy])\$, מקבלים:$/))) {
        const E = sys[1] || eqOf(full); expect(b.m, sides(E.m).map(f => (x, y) => f(q[1] === 'x' ? 0 : x, q[1] === 'y' ? 0 : y)), `${E.m}, ${T}`);
      } else if ((q = T.match(/^מחברים את האיברים עם \$([xy])\$:$|^ליד \$([xy])\$ (?:כתוב אותו מספר בשתי המשוואות, \$(-?\d+)\$|כתובים המספרים ההפוכים \$(-?\d+)\$ ו־\$(-?\d+)\$)\. לכן צריך (לחסר|לחבר), ו־\$([xy])\$ נעלם:$/))) {
        const l = q[1] || q[2], [m, n] = sys.map(E => (l === 'x' ? E.a : E.b)), k = q[6] === 'לחסר' ? -1 : 1;
        expect(b.m, [(x, y) => m * (l === 'x' ? x : y) + k * n * (l === 'x' ? x : y), (x, y) => (m + k * n) * (l === 'x' ? x : y)], T);
        if (q[2] && (q[7] !== l || !close(m + k * n, 0) || +(q[3] ?? q[4]) !== m || +(q[3] ?? q[5]) !== n)) out.push(T);
      } else if (/^כופלים ב־\$[^$]*\$ את האיבר עם \$x\$, את האיבר עם \$y\$ וגם את המספר שבאגף ימין:$/.test(T)) {
        const L = blocks.slice(i, i + 3).map(q => q.m), k = ev(arg), E = sys[0], W = [x => k * E.a * x, (x, y) => k * E.b * y, () => k * E.c]; L.forEach((m, j) => { if (!sides(m).every(f => alike(f, W[j]))) out.push(`${m} after "${T}"`); });
      } else if (/^\$[xy]\$ שווה גם לביטוי שבמשוואה הראשונה וגם לביטוי שבמשוואה השנייה\. לכן שני הביטויים שווים:$/.test(T)) {
        const e = sys.map(E => E.m.split('=')[1].trim()), got = b.m.split('=').map(w => w.trim()); if (e.slice().sort().join() !== got.slice().sort().join() || alone(sys[0]) !== alone(sys[1]) || alone(sys[0]) !== T[1]) out.push(`${b.m} after "${T}"`);
      } else if (/^מחלקים את שני האגפים ב־\$[^$]*\$:$/.test(T)) { if (prev) expect(b.m, change(prev, v => v / ev(arg)), `${prev}, ${T}`); } else if (/^(מכנסים איברים דומים|פותחים את הסוגריים(\. שימו לב לסימנים)?|כופלים):$/.test(T)) { if (prev) expect(b.m, sides(prev), `${prev}, ${T}`); } else if ((q = T.match(/^כופלים את שני האגפים של המשוואה (הראשונה|השנייה) ב־\$([^$]*)\$:$/))) {
        const k = NTH[q[1]];
        if (sys[k]) { expect(b.m, change(sys[k].m, v => v * ev(q[2])), `${sys[k].m}, ${T}`); scaled[k] = b.m; }
      } else if ((q = T.match(/מציבים(?: בה)? \$(-?[\d.]+)\$ במקום \$([xy])\$(?: במשוואה (הראשונה|השנייה))?(, ומוצאים את \$([xy])\$)?:$/)) && (q[3] || q[4])) {
        const E = q[3] && sys[NTH[q[3]]];
        if (E) expect(b.m, sides(E.m).map(f => (x, y) => f(q[2] === 'x' ? +q[1] : x, q[2] === 'y' ? +q[1] : y)), `${E.m}, ${T}`);
      } else if ((q = T.match(/לכתוב במשוואה (הראשונה|השנייה) את \$([^$]*)\$ במקום \$([xy])\$:$|^מציבים את \$([^$]*)\$ במקום \$([xy])\$ במשוואה (הראשונה|השנייה):$/))) {
        const E = sys[NTH[q[1] || q[6]]], e = q[2] || q[4], v = q[3] || q[5];
        if (E) expect(b.m, sides(E.m).map(f => (x, y) => { const w = ev(e, { x, y }); return v === 'x' ? f(w, y) : f(x, w); }), `${E.m}, ${T}`);
      } else { const key = t.replace(/\$[^$]*\$/g, '$'); (miss[key] ??= [0, t, b.m])[0]++; }
    } catch (e) { out.push(`cannot follow the step "${T || ''}" ${b.m}: ${e.message}`); }
    prev = b.m; if (isEq(b.m) && letters(b.m.replace('=', '+')).length === 2) full = b.m;
  });
  return out;
}
// "בדיקה במשוואה השנייה: 3 * 1 + 2 = 5": זו באמת המשוואה הזו, אחרי ההצבה של הפתרון
function okSlips(blocks, sys, p) {
  const out = [];
  for (const b of blocks) if (b.ok) {
    const which = /בשתי המשוואות/.test(b.ok) ? [0, 1] : [NTH[b.ok.match(/במשוואה (הראשונה|השנייה)/)?.[1]]], L = mathParts(b.ok);
    if (which.length !== L.length || which.some(k => !sys[k])) { out.push('a check of an unknown equation: ' + b.ok); continue; }
    which.forEach((k, i) => { const w = sides(sys[k].m).map(f => f(...p)), got = L[i].split('=').map(s => ev(s)); if (!w.every((v, j) => close(v, got[j]))) out.push(`"${b.ok}" is not ${sys[k].m} at (${p})`); });
  }
  return out;
}

// שורות של מספרים בלבד, אחרי "הזוג (3, 5) מתאים למשוואה הראשונה:": זו באמת המשוואה הזו, אחרי ההצבה של הזוג הזה
function pairSlips(ex) {
  const E = eqsIn(ex.prompt), out = [], rows = ex.visual && /<table/.test(ex.visual) ? readRows(ex.visual) : null; let q = readPts(ex.prompt)[0], k = 0, r = 0;
  ex.solution.forEach((b, i) => {
    if (b.t) {
      const l = readPts(b.t), w = b.t.match(/\$(-?\d+)\$ במקום \$x\$ ו־\$(-?\d+)\$ במקום \$y\$/) || b.t.match(/^כש־\$x\$ הוא \$(-?\d+)\$, \$y\$ הוא \$(-?\d+)\$:$/), n = [...b.t.matchAll(/[בל]משוואה (הראשונה|השנייה)/g)].pop();
      if (l.length) [q] = l; else if (w) q = [+w[1], +w[2]];
      if (n) k = NTH[n[1]];
      if (/מתאים רק למשוואה הראשונה/.test(b.t) && !(on(E[0], q) && !on(E[1], q))) out.push(b.t);
      if (/^באגף ימין כתוב/.test(b.t) && (on(E[k], q) || nums(b.t)[0] !== E[k].c)) out.push(b.t);
      if (/^זה בדיוק המספר שבאגף ימין|מתאים למשוואה הראשונה:$|^הוא מתאים גם/.test(b.t) && !on(E[k], q)) out.push(b.t);
      if (/^הסדר חשוב/.test(b.t) && on(E[0], q)) out.push(b.t);
    }
    if (!b.m || !/=/.test(b.m) || isEq(b.m) || /k/.test(b.m)) return;
    const p = rows ? rows[r++] : q, v = b.m.split('=').map(m => ev(m)), e = E[E.length > 1 ? k : 0];
    if (!close(v[0], e.a * p[0] + e.b * p[1]) || !close(v[1], v[0])) out.push(`${b.m} is not ${e.m} at (${p})`);
  });
  return out;
}

/* ---------- סיפורים: שתי המשוואות נכתבות כאן מחדש, לפי המספרים שבסיפור ---------- */
const amount = s => (/ (אחד|אחת)(?= |$)/.test(s) ? 1 : /^(שני|שתי) /.test(s) ? 2 : +s.match(/\$(\d+)\$/)[1]);
function story(p) {
  const L = p.split('\n'), n = nums(L[0]), q = n => p.match(new RegExp(n));
  const total = ([k, c, d, s], names) => ({ E: { a: 1, b: 1, c: k }, F: { a: c, b: d, c: s }, names });
  if (/כרטיסים לגן החיות/.test(p)) return total(n, ['לילדים', 'למבוגרים']);
  if (/^בקופה של/.test(p)) return total(n, ['של $2$ ₪', 'של $5$ ₪']);
  if (/^בחניון יש/.test(p)) return total(n, ['מכוניות', 'אופנועים']);
  if (/^במשחק כדורסל/.test(p)) return total(n, ['של $2$ נקודות', 'של $3$ נקודות']);
  if (/^במסעדה יש/.test(p)) return total(n, ['קטנים', 'גדולים']);
  if (/^הסכום של שני מספרים/.test(p)) return { E: { a: 1, b: 1, c: n[0] }, F: { a: 1, b: -1, c: n[1] }, names: ['הגדול', 'הקטן'] };
  if (/קלפים יותר מאשר ל/.test(p)) { const [, A, B] = q('^ל(\\S+) ול(\\S+) יש ביחד'), [, C, D] = q('ל(\\S+) יש \\$\\d+\\$ קלפים יותר מאשר ל(\\S+)\\.'); if (C !== B || D !== A) throw new Error('the names in the story'); return { E: { a: 1, b: 1, c: n[0] }, F: { a: -1, b: 1, c: n[1] }, names: [A, B] }; }
  if (/ פי \$\d+\$\. סכום שני הגילים/.test(p)) { const [, par, A] = q('^(\\S+) של (\\S+) מבוגר'); return { E: { a: 1, b: 1, c: n[1] }, F: { a: -n[0], b: 1, c: 0 }, names: [A, par] }; }
  if (/^ההיקף של מלבן/.test(p)) return { E: { a: 2, b: 2, c: n[0] }, F: { a: 1, b: -1, c: n[1] }, names: ['האורך', 'הרוחב'] };
  if (/עולים ביחד/.test(L[0])) {
    const buy = l => { const m = l.match(/^(.*?) ו(־\$\d+\$ .*?|\S+ .*?) עולים ביחד \$(\d+)\$ ₪\.$/); return { a: amount(m[1]), b: amount(m[2]), c: +m[3], w: [m[1], m[2]] }; }, [E, F] = [buy(L[0]), buy(L[1])];
    if (E.c === F.c) throw new Error('two purchases with the same price');
    return { E, F, names: null };
  }
  throw new Error('a story that the test does not know: ' + p);
}
// הזוג, לפי הסיפור. בודקים גם שהאותיות מסומנות לפי הסדר של הסיפור
function pairOf(g, lv, ex) {
  const p = ex.prompt, S = story(p), v = solve(S.E, S.F), let2 = p.match(/\$x\$ הוא (.*), ו־\$y\$ הוא (.*)\./);
  if (v.some(n => !Number.isInteger(n) || n < 1)) fail(g, lv, `the story gives ${v}`, ex);
  if (let2 && S.names && !S.names.every((n, i) => let2[i + 1].includes(n))) fail(g, lv, 'the letters do not fit the story', ex);
  if (/מטבעות|סלים|כרטיסים|שולחנות|גלגלים/.test(p) && v.some(n => n < 2)) fail(g, lv, 'one coin with plural words', ex);
  if (/^(אימא|אבא) של/.test(p) && (v[1] - v[0] < 18 || v[1] - v[0] > 45)) fail(g, lv, `ages ${v}`, ex);
  return { ...S, v };
}

/* ---------- מספרים ---------- */
function number(g, lv, ex) {
  const p = ex.prompt, E = eqsIn(p), bad = why => fail(g, lv, why, ex);
  if (/איזה מספר חסר\?/.test(p)) { hit('fit fill'); const m = p.match(/\$\((-?\d+|\?), (-?\d+|\?)\)\$/), x = m[1] === '?'; return x ? (E[0].c - E[0].b * +m[2]) / E[0].a : (E[0].c - E[0].a * +m[1]) / E[0].b; }
  if (/\$k\$/.test(p) && !/^\$k\$ הוא מספר כלשהו\. [^\n]*:\n[^]*\nמה הערך של \$k\$\?$/.test(p)) bad('the question does not say first what k is'); // לבקשת ליה
  if (/^\$k\$ הוא מספר כלשהו\. הזוג /.test(p)) { hit('fit k'); const [[x, y]] = readPts(p), m = mathParts(p).find(s => /k[xy]/.test(s)), [l, r] = m.split('='), f = k => ev(l, { x, y, k }) - ev(r); return -f(0) / (f(1) - f(0)); }
  if (/^במערכת המשוואות הזו כבר מצאו/.test(p)) { hit('subst back'); const [, u, n] = p.match(/מצאו ש־\$([xy])\$ הוא \$(-?\d+)\$/), v = solve(...E); if (!close(v[u === 'x' ? 0 : 1], +n)) bad('the known letter is wrong'); return v[u === 'x' ? 1 : 0]; }
  if (/^רוצים לחבר את שתי המשוואות/.test(p)) { hit('scale by'); const v = p.match(/כך ש־\$([xy])\$/)[1] === 'x' ? 'a' : 'b', i = NTH[p.match(/את המשוואה (הראשונה|השנייה)\?/)[1]]; return -E[1 - i][v] / E[i][v]; }
  if (/^\$k\$ הוא מספר כלשהו\. למערכת המשוואות הזו/.test(p)) {
    const none = /אין פתרון/.test(p); hit(`special findK ${none ? 'none' : 'many'}`);
    const [A, B] = mathParts(p).filter(m => /=/.test(m)), F = eqOf(A), at = k => eqOf(B.replace(/kx/, `(${k})x`).replace(/ky/, `(${k})y`).replace(/= k$/, `= ${k}`)); // בודקים כל מספר
    const good = Array.from({ length: 401 }, (_, i) => i - 200).filter(k => { try { return count(F, at(k)) === (none ? 1 : 2); } catch { return false; } });
    if (good.length !== 1) bad(`${good.length} values of k fit`);
    return good[0];
  }
  if (g !== 'words') throw new Error('a number question that the test does not know: ' + p);
  hit('words number');
  const { v, names } = pairOf(g, lv, ex), q = p.split('\n').pop();
  if (names) { const w = names.map(n => q.includes(n.replace(/ים$|ות$/, ''))); if (/^(בן|בת) כמה/.test(q)) return v[/ של /.test(q) ? 1 : 0]; if (w[0] === w[1]) throw new Error('which number? ' + q); return v[w[0] ? 0 : 1]; }
  const word = q.match(/^כמה שקלים עולה (.*)\?$/)[1], items = p.split('\n')[1]; // "כמה שקלים עולה מחברת?"
  const first = [['מחברת', 0], ['עט', 1], ['מנת פלאפל', 0], ['מיץ', 1], ['כדור', 0], ['משרוקית', 1]].find(([w]) => w === word); if (!first || !items) throw new Error('what is it? ' + q);
  return v[first[1]];
}

/* ---------- תשובות לבחירה ---------- */
const PLACE = s => { const [, v, n] = s.match(/^\$([xy])\$ במשוואה (הראשונה|השנייה)$/); return [NTH[n], v]; };
const linesOf = svg => readPlane(svg).lines;
const drawnIs = (l, E) => (E.b === 0 ? close(l.at, E.c / E.a) : Math.abs(l.m + E.a / E.b) < 0.02 && Math.abs(l.b - E.c / E.b) < 0.11);
function choice(g, lv, ex) {
  if (!checkChoiceList(g, lv, ex)) return;
  const C = ex.choices, k = ex.correct, p = ex.prompt, E = eqsIn(p), bad = why => fail(g, lv, `${why}: ${ex.choiceSvg ? '' : C.join(' / ')} (${k})`, ex);
  const pickOne = (name, list) => { hit(`${g} ${name}`); if (list.length !== C.length || !list[k] || list.filter(Boolean).length !== 1) bad(name); };
  const pairs = () => C.map(s => readPts(s)[0]), which = [/^לשתי המשוואות$/, /^רק למשוואה (הראשונה|של ישר א)$/, /^רק למשוואה (השנייה|של ישר ב)$/, /^לאף אחת מהן$/], fit4 = q => { const [a, b] = E.map(e => on(e, q)); return a && b ? 0 : a ? 1 : b ? 2 : 3; };
  const howMany = [/^פתרון אחד$/, /^אין פתרון$/, /^אינסוף פתרונות$/];
  if (/^איזה זוג מתאים למשוואה הזו/.test(p)) return pickOne('one', pairs().map(q => on(E[0], q)));
  if (/^איזה זוג מתאים לשתי המשוואות/.test(p)) { pickOne('both', pairs().map(q => E.every(e => on(e, q)))); if (!pairs().some((q, i) => i !== k && on(E[0], q)) || !pairs().some((q, i) => i !== k && on(E[1], q))) bad('no pair that fits only one equation'); return; }
  if (/^לאילו משוואות מתאים הזוג/.test(p)) { const i = fit4(readPts(p)[0]); hit(`fit which ${i}`); return pickOne('which', C.map(s => which[i].test(s))); }
  if (/^בטבלה יש זוגות/.test(p)) { const R = readRows(ex.visual); if (!R.every(r => on(E[0], r))) bad('a row that does not fit the first equation'); if (!pairs().every((q, i) => eqP(q, R[i]))) bad('the choices are not the rows'); return pickOne('row', R.map(r => on(E[1], r))); }
  if (/^לאילו משוואות מתאימה הנקודה/.test(p)) {
    const R = readPlane(ex.visual), A = R.by('A'); E.forEach((e, i) => { if (!drawnIs(R.lines.find(l => l.tag === HE[i]), e)) bad(`line ${HE[i]} is not ${e.m}`); });
    const i = fit4([A.x, A.y]); hit(`graph spot ${i}`);
    ex.solution.forEach((b, j) => { const w = b.t?.match(/^במשוואה של ישר ([אב]) מקבלים:$/); if (w && !close(ev(ex.solution[j + 1].m.split('=')[1]), (E[HE.indexOf(w[1])].c - E[HE.indexOf(w[1])].a * A.x) / E[HE.indexOf(w[1])].b)) bad(`${ex.solution[j + 1].m} for line ${w[1]}`); });
    if (R.lines.some((l, j) => !on(E[j], [A.x, A.y]) && Math.abs(l.m * A.x + l.b - A.y) < 0.8)) bad('A is too close to a line');
    return pickOne('spot', C.map(s => which[i].test(s)));
  }
  if (/^איזה ציור מתאים לשתי המשוואות/.test(p)) { const v = solve(...E), L = ex.solution.filter(b => b.m).map(b => b.m); if (L.length !== 2 || !E.every((e, i) => sides(e.m).every((f, j) => close(f(...v), ev(L[i].split('=')[j]))))) bad('the check in the solution'); }
  if (/^איזה ציור מתאים לשתי המשוואות/.test(p)) return pickOne('pick', C.map(s => { const L = linesOf(s); return L.length === 2 && (drawnIs(L[0], E[0]) && drawnIs(L[1], E[1]) || drawnIs(L[1], E[0]) && drawnIs(L[0], E[1])); }));
  if (/\nלפי המשוואה .* מציבים את /.test(p)) {
    const [, i, v, r, r2, v2, j] = p.match(/\nלפי המשוואה (הראשונה|השנייה), \$([xy])\$ שווה ל־\$([^$]+)\$\. מציבים את \$([^$]+)\$ במקום \$([xy])\$ במשוואה (הראשונה|השנייה)\. איזו משוואה מקבלים\?$/), S = E[NTH[i]], F = E[NTH[j]], e = S.m.split('=')[1];
    if (i === j || alone(S) !== v || v2 !== v || r2 !== r || r !== e.trim()) bad('which equation is substituted');
    const want = sides(F.m).map(f => (x, y) => { const w = ev(e, { x, y }); return v === 'x' ? f(w, y) : f(x, w); });
    return pickOne('after', C.map(c => { const s = sides(c); return want.every((w, q) => alike(w, s[q])); }));
  }
  if (/יש טעות\. באיזו שורה\?/.test(p)) {
    const L = [...p.matchAll(/שורה (\d): \$([^$]*)\$/g)].map(m => m[2]), e = E[0].m.split('=')[1], S = sides(E[1].m).map(f => x => f(x, ev(e, { x }))), same = (a, b) => [0, 1, 2, 5].every(x => close(a(x), b(x))), F = L.map(sides), fn = m => m.map(f => x => f(x, 0));
    const ok = [fn(F[0]).every((f, i) => same(f, S[i])), ...[1, 2].map(i => fn(F[i]).every((f, q) => same(f, fn(F[i - 1])[q]))), sameLine(eqOf(L[2]), eqOf(L[3]))]; // כל שורה מול השורה שלפניה
    hit(`subst fix ${ok.indexOf(false) + 1}`);
    const own = mathParts(ex.solution.filter(b => b.m).map(b => `$${b.m}$`).join(' ')), v = solve(...E); if (!own.filter(isEq).every(m => on(eqOf(m), v))) bad('the corrected lines do not lead to the solution');
    return pickOne('fix', C.map((c, i) => c === `שורה ${i + 1}` && !ok[i]));
  }
  if (/^רוצים לבודד אות אחת/.test(p)) {
    const co = C.map(PLACE).map(([i, v]) => { const e = E[i], [c, h] = v === 'x' ? [e.a, e.b] : [e.b, e.a]; return { c, whole: Number.isInteger(h / c) && Number.isInteger(e.c / c) }; });
    return pickOne('easy', co.map(q => { if (Math.abs(q.c) !== 1 && q.whole) bad('another letter is easy too'); return Math.abs(q.c) === 1; }));
  }
  if (/^כבר בידדו את/.test(p)) {
    const [, v, n] = p.match(/^כבר בידדו את \$([xy])\$ במשוואה (הראשונה|השנייה)/), [A, B, S] = E; if (alone(S) !== v || !sameLine(S, [A, B][NTH[n]])) bad('the isolated expression');
    return pickOne('where', C.map(s => { const [, m, w] = s.match(/^במשוואה (הראשונה|השנייה), במקום \$([xy])\$$/); return m !== n && w === v; }));
  }
  if (/^מחברים את שתי המשוואות\. איזו אות/.test(p)) { const [x, y] = [E[0].a + E[1].a, E[0].b + E[1].b].map(n => close(n, 0)), i = x && !y ? 0 : y && !x ? 1 : !x && !y ? 2 : -1; hit(`combine gone ${i}`); return pickOne('gone', C.map(s => s === ['$x$', '$y$', 'אף אות לא נעלמת'][i])); }
  if (/^רוצים שאחת האותיות תיעלם/.test(p)) { const z = s => close(E[0].a + s * E[1].a, 0) || close(E[0].b + s * E[1].b, 0), i = z(1) ? 0 : z(-1) ? 1 : 2; if (z(1) && z(-1)) bad('both ways work'); hit(`combine op ${i}`); if (i === 2 && nums(ex.solution[0].t).join() !== [E[0].a, E[1].a, E[0].b, E[1].b].join()) bad('the numbers in the solution'); return pickOne('op', C.map(s => [/^לחבר /, /^לחסר /, /^גם חיבור וגם חיסור לא/][i].test(s))); }
  if (/^(מחברים את שתי המשוואות|מחסרים מהמשוואה הראשונה את המשוואה השנייה)\. איזו משוואה מקבלים/.test(p)) { const s = /^מחברים/.test(p) ? 1 : -1, R = { a: E[0].a + s * E[1].a, b: E[0].b + s * E[1].b, c: E[0].c + s * E[1].c }; return pickOne(s > 0 ? 'sum' : 'diff', C.map(c => twins(eqOf(c), R))); }
  if (/^כופלים את שני האגפים של המשוואה הזו/.test(p)) { const n = ev(p.match(/הזו ב־\$([^$]*)\$/)[1]), R = { a: E[0].a * n, b: E[0].b * n, c: E[0].c * n }; return pickOne('mul', C.map(c => twins(eqOf(c), R))); }
  if (/^רוצים ש־\$[xy]\$ ייעלם/.test(p)) { const v = p.match(/ש־\$([xy])\$/)[1] === 'x' ? 'a' : 'b'; return pickOne('by2', C.map(s => { const [i, j] = nums(s); return close(Math.abs(E[0][v] * i), Math.abs(E[1][v] * j)); })); }
  if (/^כמה פתרונות יש למערכת המשוואות/.test(p)) {
    const i = count(...E), way = ex.visual ? 'pic' : alone(E[0]) && !ex.solution.some(b => b.svg) && alone(E[1]) ? 'eqs' : alone(E[0]) ? 'eqs' : 'std'; hit(`special ${way} ${['one', 'none', 'many'][i]}`);
    const said = ex.solution.map(b => b.t || '').join(' '), M = E.map(e => [-e.a / e.b, e.c / e.b]), is = (s, ...v) => { const n = nums(s); if (n.length !== v.length || v.some((q, j) => !close(q, n[j]))) bad(`"${s}" but the numbers are ${v}`); };
    for (const s of said.split(/\. /)) { if (/^השיפוע של הישר הראשון הוא/.test(s)) is(s, M[0][0], M[1][0]); if (/^לשני הישרים יש אותו שיפוע, \$/.test(s)) is(s, M[0][0], M[0][1], M[1][1]); if (/^גם השיפוע/.test(s)) is(s, M[0][0], M[0][1]); }
    if (ex.visual) { const L = linesOf(ex.visual); if (L.length !== 2) bad(L.length + ' lines'); E.forEach((e, j) => { if (!drawnIs(L.find(l => l.tag === HE[j]), e)) bad(`line ${HE[j]} is not ${e.m}`); }); }
    return pickOne(way, C.map(s => howMany[i].test(s)));
  }
  if (/כמה פתרונות יש למערכת\?$/.test(p)) { const l = mathParts(p).pop(), q = l.split('='), i = letters(l.replace('=', '+')).length ? 0 : close(ev(q[0]), ev(q[1])) ? 2 : 1; hit(`special end ${['one', 'none', 'many'][i]}`); return pickOne('end', C.map(s => howMany[i].test(s))); }
  if (/^איזו משוואה צריך לצרף/.test(p)) { const i = /לא יהיה פתרון/.test(p) ? 1 : 2; hit(`special pickEq ${i}`); return pickOne('pickEq', C.map(c => count(E[0], eqOf(c)) === i)); }
  // סיפורים
  const S = pairOf(g, lv, ex);
  if (/איזו משוואה מתאימה גם היא לסיפור\?$/.test(p)) { if (!sameLine(E[0], S.E)) bad('the first equation is not the first fact'); return pickOne('second', C.map(c => { const e = eqOf(c), t = sameLine(e, S.F); if (!t && on(e, S.v)) bad(`${c} is true too`); return t; })); }
  if (/אילו שתי משוואות מתאימות לסיפור\?$/.test(p)) return pickOne('two equations', C.map(c => { const e = eqsIn(c), t = e.length === 2 && sameLine(e[0], S.E) && sameLine(e[1], S.F); if (!t && e.every(q => on(q, S.v))) bad(`${c} is true too`); return t; }));
  throw new Error('a choice question that the test does not know: ' + p);
}

/* ---------- שתי תיבות וטבלה ---------- */
function boxAnswer(g, lv, ex) {
  const p = ex.prompt, E = eqsIn(p), B = ex.boxes, bad = why => fail(g, lv, why, ex);
  if (B.layout === 'table') { hit('fit table'); return B.rows.map(r => +mathParts(r[0])[0]).map(x => (E[0].c - E[0].a * x) / E[0].b); }
  if (B.layout !== 'eqs') throw new Error('an unknown layout');
  let sys = E.slice(0, 2), v;
  if (/^לפי הציור/.test(p)) {
    const L = linesOf(ex.visual); E.forEach((e, j) => { if (!drawnIs(L.find(l => l.tag === HE[j]), e)) bad(`line ${HE[j]} is not ${e.m}`); });
    if (L.length !== E.length) bad('the number of lines');
    if (E.length === 3) { const w = [...p.split('\n')[0].matchAll(/של ישר ([אבג])/g)].map(m => HE.indexOf(m[1])); hit('graph three'); sys = w.map(i => E[i]); } else hit('graph read');
  } else if (/^פתרו את מערכת המשוואות:\n/.test(p)) hit(`${g} solve`); else if (/מצאו את \$x\$ ואת \$y\$\.$/.test(p)) { hit('words story'); const S = pairOf(g, lv, ex); return S.v; } else throw new Error('a question with two boxes that the test does not know: ' + p);
  v = solve(...sys);
  // תשובה שמתאימה רק לאחת המשוואות מקבלת הסבר, וגם זוג בסדר הפוך
  const say = q => checkAnswer(ex, q.map(String)), swap = [v[1], v[0]];
  if (!eqP(swap, v) && ![...ex.known || []].length) { const r = say(swap); if (!/החלפתם בין x ל־y/.test(r.msg || '')) bad(`swapped pair: ${r.msg}`); }
  if (E.length === 2) sys.forEach((e, i) => { const f = sys[1 - i], t = [1, 2, 3, -1, -2, -3, 4, 5].map(n => [v[0] + n * e.b, v[1] - n * e.a]).find(q => q.every(Number.isInteger) && !on(f, q) && !eqP(q, swap)); if (t && !new RegExp(i ? 'מתאים למשוואה השנייה, אבל לא לראשונה' : 'מתאים למשוואה הראשונה, אבל לא לשנייה').test(say(t).msg || '')) bad(`(${t}) fits only one equation: ${say(t).msg}`); });
  return v;
}

/* ---------- סימון במערכת צירים ---------- */
function gridAnswer(g, lv, ex) {
  const p = ex.prompt, E = eqsIn(p), R = readPlane(plane(ex.grid.view)), bad = why => fail(g, lv, why, ex);
  if (/^סמנו את הנקודה שמתאימה לשתי המשוואות/.test(p)) { hit('graph mark'); E.forEach((e, i) => { if (!drawnIs(R.lines.find(l => l.tag === HE[i]), e)) bad(`line ${HE[i]} is not ${e.m}`); }); return [solve(...E)]; }
  if (/^סמנו את הנקודה שבה שני הישרים האלה נפגשים/.test(p)) { hit('graph alone'); if (R.lines.length) bad('the lines are already there'); return [solve(...E)]; }
  if (/^הישר של המשוואה הראשונה כבר מצויר/.test(p)) { hit('graph draw'); if (R.lines.length !== 1 || !drawnIs(R.lines[0], E[0])) bad('the first line'); return [-6, 0, 6].map(x => [x, (E[1].c - E[1].a * x) / E[1].b]); }
  throw new Error('a drawing question that the test does not know: ' + p);
}

/* ---------- הכול ביחד ---------- */
// הזוג שהוא הפתרון, אם השאלה עוסקת במערכת עם פתרון אחד
function solution(ex) {
  const p = ex.prompt, E = eqsIn(p).slice(0, 2);
  if (/^(הסכום|ל\S+ ול|בקופה|במשחק|אימא|אבא|קנו|בחניון|במסעדה|ההיקף)|עולים ביחד/.test(p)) { const S = story(p), v = solve(S.E, S.F), M = ex.solution.filter(b => b.m && isEq(b.m)).slice(0, 2).map(b => eqOf(b.m)); return { sys: eqsIn(ex.prompt).length > 1 ? E : M, v }; }
  return E.length === 2 && count(...E) === 0 ? { sys: E, v: solve(...E) } : { sys: E, v: null };
}
run({ GEN, TEST_PLAN, UNIT }, (g, lv, ex) => {
  const fake = m => g === 'special' && /^-?\d+ = -?\d+$/.test(m); // "0 = 5": שוויון לא נכון, שמסבירים עליו
  checkNumbers(g, lv, ex, fake);
  for (const s of [ex.visual, ...(ex.choiceSvg ? ex.choices : []), ...ex.solution.map(b => b.svg)].filter(Boolean)) for (const w of [...picSlips(s), ...colSlips(s), ...subSlips(s)]) fail(g, lv, w, ex);
  const { sys, v } = solution(ex);
  for (const w of [...outSlips(ex.solution), ...stepSlips(ex.solution, sys)]) fail(g, lv, w, ex);
  // כל שורה עם אותיות נכונה כשמציבים את הפתרון. חוץ מהשאלות שבהן מציבים 0 או את הנקודה A
  if (v && !['fit', 'special'].includes(g) && !(g === 'graph' && /הישר של המשוואה הראשונה|הנקודה \$A\$|לפי הציור, איזה זוג/.test(ex.prompt))) {
    for (const m of [...ex.solution.filter(b => b.m).map(b => b.m), ...ex.hints.flatMap(mathParts)].filter(m => /=/.test(m) && isEq(m))) if (!on(eqOf(m), v) && !/כש/.test(ex.hints.find(h => h.includes(`$${m}$`)) || '')) fail(g, lv, `${m} is false at (${v})`, ex);
    for (const w of okSlips(ex.solution, sys, v)) fail(g, lv, w, ex);
  }
  if (g === 'fit') for (const w of pairSlips(ex)) fail(g, lv, w, ex);
  if (g === 'words') { // המשוואות שבפתרון הן בדיוק שני הדברים שיודעים מהסיפור
    const S = story(ex.prompt), M = ex.solution.filter(b => b.m && isEq(b.m)).map(b => eqOf(b.m));
    if (/^איזו משוואה/.test(ex.prompt.split('\n').pop()) ? !sameLine(M[0], S.F) : !sameLine(M[0], S.E) || !sameLine(M[1], S.F)) fail(g, lv, 'the equations in the solution do not fit the story', ex);
    if (ex.kind === 'choice') for (const t of mathParts(ex.hints[1]).filter(m => /^\d+[xy]$/.test(m))) if (!close(ev(t, { x: 1, y: 1 }), t.includes('x') ? S.F.a : S.F.b) && !close(ev(t, { x: 1, y: 1 }), -(t.includes('x') ? S.F.a : S.F.b))) fail(g, lv, `${t} in the hint`, ex);
  }
  if (ex.kind === 'choice') {
    const good = ex.choiceSvg ? '' : ex.choices[ex.correct].replace(/\$/g, ''), said = ex.solution.map(b => b.t || b.m || '').join('\n').replace(/\$/g, '');
    if (!said.includes(good.split('\n')[0]) || (ex.choiceMath && lastLine(ex) !== good)) fail(g, lv, `the solution does not say the answer "${good}"`, ex);
    return choice(g, lv, ex);
  }
  if (ex.grid) return checkGridQ(g, lv, ex, gridAnswer(g, lv, ex), plane);
  if (ex.boxes) return checkBoxesQ(g, lv, ex, boxAnswer(g, lv, ex));
  if (ex.expr) {
    const [E] = eqsIn(ex.prompt), l = ex.prompt.match(/^בודדו את \$([xy])\$/)[1], u = other[l]; hit(`isolate ${l}`);
    if (ex.label !== `${l} =` || ex.expr.vars.join() !== u) fail(g, lv, 'the letter next to the box', ex);
    return checkLineExpr(g, lv, ex, t => (l === 'y' ? (E.c - E.a * t) / E.b : (E.c - E.b * t) / E.a), { v: l, u });
  }
  const want = number(g, lv, ex), a = ex.answer.valueOf();
  if (g !== 'words') checkNumber(g, lv, ex, { whole: true });
  else { checkNumber(g, lv, ex, { whole: true }); if (!ex.known.length) fail(g, lv, 'the other number has no message', ex); }
  if (!close(want, a)) fail(g, lv, `answer ${ex.answer.toText()}, expected ${want}`, ex);
}, {
  types: ex => (ex.kind === 'choice' ? (ex.choiceSvg ? 'pictures' : 'choice') : ex.grid ? 'grid' : ex.boxes ? 'boxes' : ex.expr ? 'expression' : 'number'), variety: 40,
  line: () => true, // שורות עם אותיות בהסברים נבדקות כאן למטה
});

/* ---------- ההסברים: כל צעד, כל ציור, וכל בדיקה ---------- */
let wrong = 0;
const no = m => { wrong++; console.log('FAIL lesson: ' + m); };
for (const s of UNIT.steps) {
  // מחלקים את ההסבר לדוגמאות: כל דוגמה מתחילה בשתי משוואות זו אחרי זו
  const L = s.lesson, starts = L.map((b, i) => (b.m && isEq(b.m) && L[i + 1]?.m && isEq(L[i + 1].m) && !L[i - 1]?.m && (/שתי המשוואות הן אותו ישר\? למשל:$/.test(L[i - 1]?.t) || !sameLine(eqOf(b.m), eqOf(L[i + 1].m)) && count(eqOf(b.m), eqOf(L[i + 1].m)) !== 2) ? i : -1)).filter(i => i >= 0);
  for (const b of L) if (b.svg) for (const w of [...picSlips(b.svg), ...colSlips(b.svg), ...subSlips(b.svg)]) no(`${s.title}: ${w}`);
  for (const w of [...outSlips(L), ...stepSlips(starts.length ? L.slice(0, starts[0]) : L)]) no(`${s.title}: ${w}`);
  starts.forEach((i, k) => {
    const part = L.slice(i, starts[k + 1]), end = part.findIndex(b => b.h), P2 = end < 0 ? part : part.slice(0, end), sys = [eqOf(part[0].m), eqOf(part[1].m)];
    hit('lesson example');
    for (const w of stepSlips(P2.slice(2), sys)) no(`${s.title}: ${w}`);
    if (count(...sys) === 0) {
      const v = solve(...sys);
      for (const b of P2) if (b.m && isEq(b.m) && !on(eqOf(b.m), v)) no(`${s.title}: ${b.m} is false at (${v})`);
      for (const w of okSlips(P2, sys, v)) no(`${s.title}: ${w}`);
      const R = P2.filter(b => b.svg && /class="pl-g"/.test(b.svg)).flatMap(b => { const r = readPlane(b.svg); if (r.lines.length === 2 && !sys.every((e, j) => drawnIs(r.lines[j], e))) no(`${s.title}: the lines do not fit ${sys.map(e => e.m)}`); return r.points; });
      if (R.length && !R.some(q => eqP([q.x, q.y], v))) no(`${s.title}: the solution is not in the picture`);
      const said = P2.flatMap(b => [...readPts(b.m || ''), ...(/פתרון שלהן|הזוג \$\(5, 2\)\$|הנקודה \$\(3, 3\)\$/.test(b.t || '') ? readPts(b.t).slice(-1) : [])]);
      if (said.length && !eqP(said[said.length - 1], v)) no(`${s.title}: says ${said[said.length - 1]}, the solution is ${v}`);
    }
    for (const b of P2) if (b.m && !isEq(b.m) && /=/.test(b.m) && !/^0 = 0$/.test(b.m) && !close(...b.m.split('=').map(q => ev(q)))) no(`${s.title}: ${b.m}`);
  });
}
const WANT = Object.entries({
  fit: ['one', 'which', 'which 0', 'which 1', 'which 2', 'which 3', 'fill', 'both', 'table', 'row', 'k'],
  graph: ['read', 'spot', 'spot 0', 'spot 1', 'spot 2', 'spot 3', 'mark', 'draw', 'pick', 'three', 'alone'],
  subst: ['after', 'solve', 'back', 'fix', 'fix 1', 'fix 2', 'fix 3', 'fix 4'],
  isolate: ['x', 'y', 'solve', 'where', 'easy'],
  combine: ['gone', 'gone 0', 'gone 1', 'gone 2', 'solve', 'sum', 'diff', 'op', 'op 0', 'op 1', 'op 2'],
  scale: ['mul', 'by', 'solve', 'by2'],
  special: ['pic one', 'pic none', 'pic many', 'eqs one', 'eqs none', 'eqs many', 'std one', 'std none', 'std many', 'end one', 'end none', 'end many', 'pickEq 1', 'pickEq 2', 'findK none', 'findK many'],
  words: ['second', 'two equations', 'story', 'number'],
}).flatMap(([g, l]) => l.map(t => `${g} ${t}`));
if (N >= 200 && !only) for (const w of [...WANT, 'lesson example']) if (!seen[w]) no('no such question was checked: ' + w);
if (process.argv.includes('stats')) { console.table(seen); for (const [n, t, m] of Object.values(miss)) console.log(`${n} לא נבדק לפי כלל: ${t} | ${m}`); }
finish(wrong);
