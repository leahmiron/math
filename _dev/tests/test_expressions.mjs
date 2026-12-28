// בדיקה אוטומטית של היחידה "ביטויים אלגבריים". ביטויים מושווים בהצבה של כמה מספרים, בחישוב נפרד מזה של האתר.
import { GEN, TEST_PLAN, UNIT } from '../../expressions.js';
import { checkAnswer, parseExpr, Poly } from '../../exercises.js';

const N = +(process.argv[2] || 1500), only = process.argv[3] || '';
let fails = 0, count = 0;
const kinds = new Map();
const fail = (g, lv, msg, ex) => { const key = `${g} L${lv}: ${msg.replace(/[\d{}\/ .%]+/g, ' ').slice(0, 50)}`; if (!kinds.has(key)) { kinds.set(key, 0); console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}`); } kinds.set(key, kinds.get(key) + 1); fails++; };
const close = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a));

/* ---------- חישוב עצמאי של מה שכתוב ---------- */
const LETTERS = ['x', 'n', 't', 'a', 'b', 'y'];
const POINTS = [[3.7, -2.3, 5.1, 1.9, -4.7, 0.6], [-1.3, 4.9, 0.7, -3.1, 2.3, 7.7], [11, 6, -8, 13, 5, -9]];
const js = s => String(s).replace(/\$/g, '').replace(/[\u2066\u2069\u200e]/g, '').replace(/\u2212/g, '-').replace(/·/g, '*')
  .replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))').replace(/:/g, '/').replace(/\s+/g, '')
  .replace(/(\d)(?=[a-z(])/g, '$1*').replace(/([a-z)])(?=[\d(])/g, '$1*').replace(/\)(?=[a-z])/g, ')*');
const cache = new Map();
function fnOf(code) {
  if (!cache.has(code)) { if (!/^[\d\s+\-*/().a-z]+$/.test(code)) throw new Error('cannot read: ' + code); cache.set(code, Function(...LETTERS, `return (${code});`)); }
  return cache.get(code);
}
const ev = (s, p) => fnOf(js(s))(...p);
const raw = (s, p) => fnOf(s.replace(/\s+/g, ''))(...p); // check.poly נכתב מראש כ־JavaScript
const same = (f, g) => POINTS.every(p => close(f(p), g(p)));
const at = (s, v, name = 'x') => ev(s, LETTERS.map(l => (l === name ? v : 0)));

const braceOk = m => !/[{}]/.test(m.replace(/\{[^{}]*\/[^{}]*\}/g, ''));
const mathParts = str => String(str).split('$').filter((_, i) => i % 2);
const strings = ex => [ex.prompt, ex.label, ex.note, ...(ex.hints || []), ...(ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok])].filter(v => v != null).map(String);
const maths = ex => [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m), ...(ex.choiceMath ? ex.choices : [])];
const ONE_PLURAL = /(^|[^\d.])\$?1\$? (ריבועים|תלמידים|שאלות|עמודים|ילדים|שקלים|חלקים|סוכריות|פעמים|קילומטרים|מדבקות|גפרורים|כיסאות|נקודות|חבילות|קופסאות|שקיות|מחברות|עפרונות|שנים|שבועות|קלפים|חברים|גירים|גולות)/;
// ביטוי בתוך הודעה בעברית, בלי בידוד: הסדר שלו מתהפך על המסך
const flipped = msg => /(^|[^\da-z\u2066])\d+\s*[-+\u2212·*]\s*[\da-z(]|(^|[\s־"(])[-\u2212]\d/.test(msg.replace(/\u2066[^\u2069]*\u2069/g, 'ח'));

function checkText(g, lv, ex) {
  for (const str of strings(ex)) {
    if (/undefined|NaN|null|\[object|Infinity/.test(str)) { fail(g, lv, 'bad text: ' + str.slice(0, 160), ex); break; }
    if ((str.split('$').length - 1) % 2) { fail(g, lv, 'unbalanced $: ' + str.slice(0, 160), ex); break; }
    if (/--|[+*-] [-+*]( |[a-z])|- -|\+ -|  |(?<![-+=]) [.,?]/.test(str)) { fail(g, lv, 'double sign or space: ' + str.slice(0, 160), ex); break; }
    if (ONE_PLURAL.test(str)) { fail(g, lv, 'one + plural: ' + str.slice(0, 160), ex); break; }
    if (/פי \$1\$/.test(str)) { fail(g, lv, 'times one: ' + str.slice(0, 160), ex); break; }
  }
  for (const m of maths(ex)) {
    if (!braceOk(m)) { fail(g, lv, 'bad braces: ' + m, ex); break; }
    if (/(^|[^\d*])1[a-z(]|(^|[^\d])0[a-z]|[+-] 0(\D|$)|(^|[^\d.])0\d/.test(m) && !/^1[a-z]$/.test(m)) { fail(g, lv, 'odd term: ' + m, ex); break; }
    if (/[א-ת]/.test(m)) { fail(g, lv, 'Hebrew inside math: ' + m, ex); break; }
  }
  for (const k of ex.known || []) {
    if (/[$*]/.test(k.msg)) fail(g, lv, 'math markup in a feedback message: ' + k.msg, ex);
    if (flipped(k.msg)) fail(g, lv, 'expression without isolation in a message: ' + k.msg, ex);
    if (/undefined|NaN|null|  /.test(k.msg)) fail(g, lv, 'bad message: ' + k.msg, ex);
  }
}
const badPic = s => typeof s !== 'string' || !/^<svg|^<div/.test(s) || /NaN|undefined|null|Infinity/.test(s);

/* ---------- כל שוויון שכתוב ברמזים ובפתרון נכון, לכל מספר ---------- */
function checkEqualities(g, lv, ex) {
  const val = ex.answer && !ex.expr && ex.answer.valueOf ? ex.answer.valueOf() : null;
  for (const m0 of maths(ex)) {
    if (!/=/.test(m0) || /[<>]/.test(m0)) continue;
    const m = val != null ? m0.replace(/\?/g, String(val)) : m0;
    if (/\?/.test(m)) continue;
    const parts = m.split('=');
    if (/^\s*[a-z]\s*$/.test(parts[0]) && parts.length === 2 && !/[a-z]/.test(parts[1])) continue; // x = 4
    try { for (const p of parts.slice(1)) if (!same(q => ev(parts[0], q), q => ev(p, q))) { fail(g, lv, 'false equality: ' + m0, ex); return; } } catch (e) { fail(g, lv, 'cannot read a line: ' + m0, ex); return; }
  }
}
const lastLine = ex => { const l = [...ex.solution].reverse().find(s => s.m); return l && l.m.split('=').pop(); };

/* ---------- תשובה שהיא מספר ---------- */
function checkNumber(g, lv, ex) {
  const a = ex.answer, v = a.valueOf(), txt = a.toText();
  if (!a.isInt()) fail(g, lv, 'answer is not whole ' + txt, ex);
  if (v < 0 && ex.noMinus) fail(g, lv, 'negative answer without the minus key', ex);
  if (Math.abs(v) > 2000) fail(g, lv, 'huge answer ' + txt, ex);
  if ([...ex.prompt.matchAll(/\$[a-z] = (-?\d+)\$/g)].some(m => +m[1] === v)) fail(g, lv, 'the answer is the number that is put in ' + txt, ex);
  if (checkAnswer(ex, txt).status !== 'correct') fail(g, lv, 'own answer rejected ' + txt, ex);
  if (checkAnswer(ex, String(v + 1)).status === 'correct') fail(g, lv, 'wrong answer accepted', ex);
  if (!ex.check || ex.check.val == null) return fail(g, lv, 'no check', ex);
  if (!close(Function(`return (${ex.check.val});`)(), v)) fail(g, lv, `check ${ex.check.val}, answer ${txt}`, ex);
  for (const k of ex.known) {
    if (k.v.eq(a)) fail(g, lv, 'known mistake equals the answer', ex);
    const r = checkAnswer(ex, k.v.toText());
    if (r.status !== 'wrong' || r.msg !== k.msg) fail(g, lv, `known mistake not explained: ${k.v.toText()} -> ${r.status} ${r.msg}`, ex);
  }
  const end = lastLine(ex);
  if (!end || !close(ev(end, POINTS[0]), v)) fail(g, lv, `solution ends with ${end} but the answer is ${txt}`, ex);
}

/* ---------- תשובה שהיא ביטוי ---------- */
function checkExprQ(g, lv, ex) {
  const { vars, short } = ex.expr, a = ex.answer, own = ex.answerText, f = p => ev(own, p), ok = s => checkAnswer(ex, s).status;
  const poly = Poly.of(a), text = poly.toText();
  if (!own || !same(f, p => ev(text, p))) return fail(g, lv, `shown answer ${own} differs from ${text}`, ex);
  for (const k of poly.keys()) if (k && !vars.includes(k)) fail(g, lv, 'letter without a key: ' + k, ex);
  for (const l of new Set((ex.prompt + ex.solution.map(s => s.m || '').join(' ')).split('$').join(' ').match(/[a-z]/g) || [])) if (!vars.includes(l)) fail(g, lv, `letter ${l} in the question, keys ${vars}`, ex);
  if (ex.kind !== 'input' || !vars.every(v => LETTERS.includes(v))) fail(g, lv, 'bad definition', ex);
  // הבדיקה העצמאית
  const c = ex.check || {};
  try {
    if (c.poly) { if (!same(f, p => raw(c.poly, p))) fail(g, lv, `check ${c.poly}, answer ${own}`, ex); }
    else if (c.same) { if (!same(f, p => ev(c.same, p))) fail(g, lv, `check ${c.same}, answer ${own}`, ex); }
    else if (c.table) { if (!c.table.every(([x, y]) => close(at(own, x, c.v || 'x'), y)) || c.table.length < 3) fail(g, lv, 'table does not match ' + own, ex); }
    else fail(g, lv, 'no check', ex);
  } catch (e) { fail(g, lv, 'check threw ' + e.message, ex); }
  // כל הדרכים לכתוב את אותה תשובה
  const heb = { x: 'ס', y: 'ט', a: 'ש', b: 'נ', n: 'מ', t: 'א' };
  const forms = [own, own.replace(/ /g, ''), own.replace(/-/g, '\u2212'), own.toUpperCase(), own.replace(/[a-z]/g, l => heb[l]), text, ` ${own} `];
  const terms = text.replace(/ - /g, ' + -').split(' + ');
  if (terms.length > 1) forms.push(terms.slice().reverse().join(' + ').replace(/\+ -/g, '- ')); // סדר הפוך
  for (const s of forms) if (ok(s) !== 'correct') fail(g, lv, `own answer "${s}" -> ${ok(s)} ${checkAnswer(ex, s).msg || ''}`, ex);
  if (short && (/\(/.test(own) || parseExpr(own, vars).dup || parseExpr(own, vars).calc)) fail(g, lv, 'the shown answer is not short: ' + own, ex);
  // שגוי, לא גמור, או לא ביטוי
  const v = vars[0], long = `${text} + ${v} - ${v}`;
  if (ok(`${text} + 1`) === 'correct' || ok(`${text} + ${v}`) === 'correct') fail(g, lv, 'wrong answer accepted', ex);
  if (ok(long) !== (short ? 'format' : 'correct')) fail(g, lv, `long form -> ${ok(long)}`, ex);
  if (short && ok(`2(${text}) - (${text})`) !== 'format') fail(g, lv, 'answer with parentheses not nudged', ex);
  if (ok('') !== 'format' || ok(`${own} = 5`) !== 'format' || ok('q + 1') !== 'format' || ok('3 +') !== 'format') fail(g, lv, 'unreadable text not flagged', ex);
  if (!a.isConst() && ok('5') !== 'wrong') fail(g, lv, 'a number instead of an expression -> ' + ok('5'), ex);
  if (!short && /\(/.test(ex.prompt.match(/\$[^$]*\$$/)?.[0] || '') && /פתחו|כנסו/.test(ex.prompt)) fail(g, lv, 'the prompt itself can be copied as the answer', ex);
  if (short) { // להעתיק את השאלה זו לא תשובה
    const inPrompt = ex.prompt.split('\n').pop().match(/^\$([^$]*)\$$/);
    if (inPrompt && !/\?/.test(inPrompt[1]) && ok(inPrompt[1]) === 'correct') fail(g, lv, 'the prompt itself is accepted: ' + inPrompt[1], ex);
  }
  for (const k of ex.known) {
    if (k.v.eq(a)) fail(g, lv, 'known mistake equals the answer', ex);
    // התגובה לטעות צריכה לכוון לפעולה הנכונה
    if (a.keys().length === 1 && a.coef().n === 0 && /לכן מוסיפים/.test(k.msg)) fail(g, lv, `reply says to add, but the answer is ${a.toText()}: ${k.msg}`, ex);
    if (a.keys().length === 2 && a.keys().every(v => a.coef(v).n === 1 || v === '') && /לכן כופלים/.test(k.msg)) fail(g, lv, `reply says to multiply, but the answer is ${a.toText()}: ${k.msg}`, ex);
    const s = k.v.toText(), r = checkAnswer(ex, s);
    if (r.status !== 'wrong' || r.msg !== k.msg) fail(g, lv, `known mistake not explained: ${s} -> ${r.status} ${r.msg}`, ex);
  }
  const end = lastLine(ex);
  if (!end || !same(f, p => ev(end, p))) fail(g, lv, `solution ends with ${end} but the answer is ${own}`, ex);
  else if (short && ok(end) !== 'correct') fail(g, lv, `last line "${end}" is not accepted as the answer`, ex);
  if (ex.hints[0].includes(`$${own}$`)) fail(g, lv, 'the first hint gives the answer', ex);
}

/* ---------- תשובות לבחירה ---------- */
function checkChoice(g, lv, ex) {
  const C = ex.choices, k = ex.correct, c = ex.check || {}, numIn = s => +(s.match(/= (-?\d+)/) || [])[1];
  if (!(k >= 0 && k < C.length) || new Set(C).size !== C.length || C.length < 3 || C.length > 4) return fail(g, lv, 'choices ' + C.join(' / '), ex);
  const bad = why => fail(g, lv, `${why}: ${C.join(' / ')} (${k})`, ex);
  // "מה מייצג המספר 2 בביטוי 2n + 2?" אפשר להבין בשתי דרכים
  const asked = ex.prompt.match(/מה מייצג המספר \$(\d+)\$ בביטוי/), inExpr = ex.prompt.match(/מספר \$n\$ הוא \$([^$]+)\$/);
  if (asked && (!inExpr || (inExpr[1].match(/\d+/g) || []).filter(v => v === asked[1]).length !== 1)) bad('which number is asked about');
  try {
    if (c.same) { const hit = C.map(s => same(p => ev(s, p), p => ev(c.same, p))); if (!hit[k] || hit.filter(Boolean).length !== 1) bad('same'); }
    else if (c.text) { if (C[k] !== c.text) bad('text'); }
    else if (c.odd) { const eq = (i, j) => same(p => ev(C[i], p), p => ev(C[j], p)), rest = C.map((_, i) => i).filter(i => i !== k); if (rest.some(i => !eq(i, rest[0])) || eq(k, rest[0])) bad('odd'); }
    else if (c.cmp) { const [x, y] = [at(c.cmp[0], c.cmp[2]), at(c.cmp[1], c.cmp[2])], want = close(x, y) ? 2 : x > y ? 0 : 1; if (k !== want) bad('cmp'); }
    else if (c.val) { if (!close(Function(`return (${c.val});`)(), +C[k])) bad('val'); }
    else if (c.coincide) { const hit = C.map(s => close(at(c.coincide[0], +s), at(c.coincide[1], +s))); if (!hit[k] || hit.filter(Boolean).length !== 1) bad('coincide'); }
    else if (c.yesno || c.when || c.proof) {
      const [e1, e2] = c.yesno || c.when || c.proof, d = v => at(e1, v) - at(e2, v), always = close(d(0), 0) && close(d(1), 0), slope = d(1) - d(0), root = close(slope, 0) ? null : -d(0) / slope;
      if (c.yesno) {
        if (always !== (k === 0)) bad('yesno');
        if (!always) C.forEach((s, i) => { if (i && (i === k) === close(d(numIn(s)), 0)) bad('yesno number'); });
      } else if (c.when) {
        const want = always ? 0 : root == null ? 3 : C.findIndex((s, i) => (i === 1 || i === 2) && close(numIn(s), root));
        if (want !== k) bad('when');
        if (root != null && (!Number.isInteger(+root.toFixed(9)) || root < 1)) bad('when root ' + root);
      } else { const [, , v, w] = c.proof; if (!close(d(v), 0) || close(d(w), 0) || numIn(C[k]) !== w) bad('proof'); }
    } else bad('choice without a check');
  } catch (e) { bad('check threw ' + e.message); }
}

const show = {};
for (const [g, fn] of Object.entries(GEN)) {
  if (only && g !== only) continue;
  for (const lv of [1, 2, 3]) {
    const seen = new Set(), types = {};
    let bag = {};
    for (let i = 0; i < N; i++) {
      if (i % 10 === 0) bag = {};
      let ex;
      try { ex = fn(lv, { i: i % 10, bag }); } catch (e) { fail(g, lv, 'threw ' + e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
      count++;
      seen.add(ex.prompt + '|' + (ex.choices || []).slice().sort().join(';') + '|' + (ex.visual || ''));
      const ty = ex.kind === 'choice' ? 'choice' : ex.expr ? 'expr' : 'number';
      types[ty] = (types[ty] || 0) + 1;
      checkText(g, lv, ex);
      if (ex.visual && badPic(ex.visual)) fail(g, lv, 'bad visual', ex);
      for (const s of ex.solution || []) if ('svg' in s && badPic(s.svg)) fail(g, lv, 'bad solution picture', ex);
      if (!ex.hints || ex.hints.length < 2 || !ex.solution || !ex.solution.length) { fail(g, lv, 'missing hints or solution', ex); continue; }
      if (ex.hints.some(h => /^\$[^$]*\$$/.test(h.trim()))) fail(g, lv, 'hint without words', ex);
      checkEqualities(g, lv, ex);
      if (ty === 'choice') checkChoice(g, lv, ex); else if (ty === 'expr') checkExprQ(g, lv, ex); else checkNumber(g, lv, ex);
    }
    show[`${g} L${lv}`] = `${seen.size} different, ${Object.entries(types).map(([k, v]) => `${k} ${Math.round((100 * v) / N)}%`).join(', ')}`;
    if (N >= 500 && seen.size < 40) fail(g, lv, 'low variety ' + seen.size);
  }
}
if (process.argv.includes('stats')) console.table(show);

/* ---------- קריאה של ביטויים שילדים מקלידים ---------- */
if (!only) {
  const ex = { expr: { vars: ['x'], short: true }, answer: new Poly({ x: 7, '': 3 }), known: [] }, st = (s, e = ex) => checkAnswer(e, s).status;
  const T = { '7x+3': 'correct', '3+7x': 'correct', '7X + 3': 'correct', '7ס+3': 'correct', '7*x+3': 'correct', '7·x + 3': 'correct', '7×x+3': 'correct', '+7x+3': 'correct', '7.0x+3': 'correct', '7 x + 3': 'correct', '=7x+3': 'correct',
    'x7+3': 'format', 'x*7+3': 'format', '4x+3x+3': 'format', '7x+1+2': 'format', '7x+3*1': 'format', '(7x+3)': 'format', '7(x)+3': 'format', '7x+3+0': 'format', '7x+3=0': 'format', '7y+3': 'format', '7x+': 'format', '7x3': 'wrong', '7x 3': 'wrong', '7x++3': 'format', '7x+3)': 'format', '((7x+3)': 'format', '': 'format', 'שבע': 'format', '7x+3x': 'wrong', '10x': 'wrong', '7x': 'wrong', '7x-3': 'wrong', '-7x+3': 'wrong', '3x+7': 'wrong', '10': 'wrong', '7 3x': 'format', '7x+3 4': 'format' };
  for (const [s, want] of Object.entries(T)) if (st(s) !== want) { fails++; console.log(`FAIL reading "${s}" -> ${st(s)} (${checkAnswer(ex, s).msg || ''}), expected ${want}`); }
  const one = { ...ex, answer: new Poly({ x: 1, '': 3 }) }, neg = { ...ex, answer: new Poly({ x: -2, '': 5 }) }, free = { ...ex, expr: { vars: ['x'] }, answer: new Poly({ x: 3, '': 6 }) }, two = { ...ex, expr: { vars: ['a', 'b'], short: true }, answer: new Poly({ a: 2, b: 3 }) };
  for (const [e, s, want] of [[one, '1x+3', 'format'], [one, 'x+3', 'correct'], [one, '3+x', 'correct'], [neg, '5-2x', 'correct'], [neg, '-2x+5', 'correct'], [neg, '5+-2x', 'format'], [neg, '5+(-2x)', 'format'], [neg, '2x-5', 'wrong'], [free, '3(x+2)', 'correct'], [free, '3*(x+2)', 'correct'], [free, '(x+2)*3', 'correct'], [free, '(x+2)3', 'correct'], [free, '3)x+2(', 'correct'], [free, ')x+2(*3', 'correct'], [free, '3)x+2(+1', 'wrong'], [free, 'x+2+x+2+x+2', 'correct'], [free, '3x+2', 'wrong'], [two, '3b+2a', 'correct'], [two, '2ש+3נ', 'correct'], [two, '5ab', 'wrong'], [two, '2a+3x', 'format']]) if (st(s, e) !== want) { fails++; console.log(`FAIL reading "${s}" -> ${st(s, e)} (${checkAnswer(e, s).msg || ''}), expected ${want}`); }
}

/* ---------- היחידה וההסברים הכתובים ---------- */
if (!only) {
  for (let r = 0; r < 300; r++) { const bag = {}; for (const [g, lv] of TEST_PLAN) { const ex = GEN[g](lv, { bag }); if (ex.note && ex.expr) fail(g, lv, 'typing note in the test', ex); } }
  if (UNIT.test.n !== TEST_PLAN.length || UNIT.steps.some(s => !GEN[s.gen]) || Object.keys(GEN).length !== UNIT.steps.length) fail('unit', 0, 'unit definition');
  for (const s of UNIT.steps) {
    if (!s.lesson) fail('unit', 0, 'step without a lesson: ' + s.title);
    const lines = [...mathParts(s.about).filter(m => /=/.test(m)), ...s.lesson.flatMap(b => [b.m, ...mathParts(b.t || '').filter(m => /=/.test(m))]).filter(Boolean)];
    for (const b of s.lesson) if ('svg' in b && badPic(b.svg)) fail('unit', 0, 'bad lesson picture in ' + s.title);
    for (const b of s.lesson) if (b.table && b.table.rows.some(r => r.length !== b.table.head.length)) fail('unit', 0, 'table with uneven rows in ' + s.title);
    for (const m of lines) {
      if (!/=/.test(m)) continue;
      const parts = m.split('=');
      try { if (parts.slice(1).some(p => !same(q => ev(parts[0], q), q => ev(p, q)))) fail('unit', 0, `false equality in the lesson "${s.title}": ${m}`); } catch (e) { fail('unit', 0, 'cannot read a lesson line: ' + m); }
    }
    for (const str of [s.about, ...s.lesson.flatMap(b => [b.h, b.t])].filter(Boolean)) if ((str.split('$').length - 1) % 2 || /undefined|  /.test(str)) fail('unit', 0, 'bad lesson text: ' + str);
  }
}
console.log(`${count} exercises, ${fails} failures`);
process.exit(fails ? 1 : 0);
