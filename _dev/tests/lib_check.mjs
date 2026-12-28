// כלים משותפים לבדיקות של יחידות האלגברה (אי־שוויונות והיחידות שאחריה): ניסוח, שורות חשבון נכונות, תשובות, טעויות נפוצות, תשובות לבחירה והסברים.
// הבדיקה של כל סוג תרגיל נמצאת בקובץ של היחידה, ומחשבת את התשובה בנפרד מהאתר.
import { checkAnswer } from '../../exercises.js';

export const N = +(process.argv[2] || 1500), only = process.argv[3] || '';
let fails = 0, count = 0;
const kinds = new Map();
export const fail = (g, lv, msg, ex) => { const key = `${g} L${lv}: ${msg.replace(/[\d{}\/ .%−-]+/g, ' ').slice(0, 60)}`; if (!kinds.has(key)) { kinds.set(key, 0); console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}`); } kinds.set(key, kinds.get(key) + 1); fails++; };
export const close = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a));

/* ---------- חישוב עצמאי של מה שכתוב ---------- */
export const js = s => String(s).replace(/\$/g, '').replace(/[\u2066\u2069\u200e]/g, '').replace(/\u2212/g, '-').replace(/·/g, '*')
  .replace(/(\d)\{([^{}]*)\/([^{}]*)\}/g, '($1+($2)/($3))').replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))').replace(/:/g, '/').replace(/\s+/g, '')
  .replace(/(\d)(?=[a-z(])/g, '$1*').replace(/([a-z)])(?=[\d(])/g, '$1*').replace(/\)(?=[a-z])/g, ')*').replace(/([a-z])(?=[a-z])/g, '$1*');
const cache = new Map();
// ערך של ביטוי. vars: { x: 3, y: 1 }. אות שאין לה ערך היא שגיאה
export function ev(s, vars = {}) {
  const code = js(s);
  if (!cache.has(code)) {
    if (!code || !/^[\d+\-*/().a-z]+$/.test(code)) throw new Error('cannot read: ' + s);
    const names = [...new Set(code.match(/[a-z]/g) || [])];
    cache.set(code, { names, fn: Function(...names, `return (${code.replace(/--/g, '- -')});`) });
  }
  const { names, fn } = cache.get(code);
  for (const n of names) if (!(n in vars)) throw new Error(`no value for ${n} in ${s}`);
  return fn(...names.map(n => vars[n]));
}
export const letters = s => [...new Set(js(s).match(/[a-z]/g) || [])];
const OPS = { '<': (a, b) => a < b && !close(a, b), '>': (a, b) => a > b && !close(a, b), '≤': (a, b) => a < b || close(a, b), '≥': (a, b) => a > b || close(a, b), '=': (a, b) => close(a, b) };
export const splitRel = m => { const p = String(m).split(/([<>≤≥=])/); return p.length === 3 ? p.map(s => s.trim()) : null; };
// האם שורה עם = או עם סימן של אי־שוויון נכונה בהצבה הזו
export const holds = (m, vars) => { const p = splitRel(m); if (!p) throw new Error('not one relation: ' + m); return OPS[p[1]](ev(p[0], vars), ev(p[2], vars)); };

/* ---------- הטקסט ---------- */
const braceOk = m => !/[{}]/.test(m.replace(/\{[^{}]*\/[^{}]*\}/g, ''));
export const mathParts = str => String(str).split('$').filter((_, i) => i % 2);
const cells = st => (st.table ? [...st.table.head, ...st.table.rows.flat()] : []);
export const strings = ex => [ex.prompt, ex.label, ex.note, ...(ex.hints || []), ...(ex.choiceSvg ? [] : ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok, ...cells(st)])].filter(v => v != null).map(String);
export const maths = ex => [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m), ...(ex.choiceMath ? ex.choices : [])];
const PLURAL = 'ריבועים|תלמידים|שאלות|עמודים|ילדים|שקלים|חלקים|סוכריות|פעמים|קילומטרים|מדבקות|כיסאות|נקודות|חבילות|קופסאות|שקיות|מחברות|עפרונות|שנים|שבועות|קלפים|חברים|כדורים|ליטרים|דקות|שעות|ימים|ארגזים|פרקים|אוטובוסים|כניסות|השקיות|משבצות|יחידות|צעדים|כרטיסים|חולצות|מטבעות|שוקולדים|מספריים';
const ONE_PLURAL = new RegExp(`(^|[^\\d.,])\\$?1\\$? (${PLURAL})`);
// ביטוי בתוך הודעה בעברית, בלי בידוד: הסדר שלו מתהפך על המסך
const flipped = msg => /(^|[^\da-z\u2066])\d+\s*[-+\u2212·*:=<>≤≥]\s*[\da-z(]|(^|[\s־"(])[-\u2212]\d|[<>≤≥=]/.test(msg.replace(/\u2066[^\u2069]*\u2069/g, 'ח'));
const BAD = /undefined|NaN|null|\[object|Infinity/;

export function checkText(g, lv, ex) {
  for (const str of strings(ex)) {
    if (BAD.test(str)) { fail(g, lv, 'bad text: ' + str.slice(0, 160), ex); break; }
    if ((str.split('$').length - 1) % 2) { fail(g, lv, 'unbalanced $: ' + str.slice(0, 160), ex); break; }
    if (/--|[+*-] [-+*]( |[a-z])|- -|\+ -|  |(?<![-+=<>≤≥]) [.,?](?! )|־־|־ | ־(?!\$)/.test(str.replace(/ \? /g, ' '))) { fail(g, lv, 'double sign or space: ' + str.slice(0, 160), ex); break; }
    if (ONE_PLURAL.test(str)) { fail(g, lv, 'one + plural: ' + str.slice(0, 160), ex); break; }
    if (/פי \$1\$/.test(str)) { fail(g, lv, 'times one: ' + str.slice(0, 160), ex); break; }
    if (/[<>≤≥]/.test(str.split('$').filter((_, i) => !(i % 2)).join('')) && !ex.choices?.includes(str) && !(ex.solution || []).some(s => s.m === str)) { fail(g, lv, 'a sign outside $ is mirrored: ' + str.slice(0, 160), ex); break; }
  }
  for (const m of maths(ex)) {
    if (!braceOk(m)) { fail(g, lv, 'bad braces: ' + m, ex); break; }
    if (/(^|[^\d*.])1[a-z(]|(^|[^\d.])0[a-z]|(^|[^\d.])0\d/.test(m)) { fail(g, lv, 'odd term: ' + m, ex); break; }
    if (/[א-ת]/.test(m)) { fail(g, lv, 'Hebrew inside math: ' + m, ex); break; }
  }
  for (const m of [...mathParts(ex.prompt), ...(ex.choiceMath ? ex.choices : [])]) if (/[+-] 0(?![\d.])/.test(m)) { fail(g, lv, 'adding zero: ' + m, ex); break; }
  for (const k of ex.known || []) {
    if (/[$*{}]/.test(k.msg)) fail(g, lv, 'math markup in a feedback message: ' + k.msg, ex);
    if (flipped(k.msg)) fail(g, lv, 'expression without isolation in a message: ' + k.msg, ex);
    if (BAD.test(k.msg) || /  /.test(k.msg)) fail(g, lv, 'bad message: ' + k.msg, ex);
    if (ONE_PLURAL.test(k.msg)) fail(g, lv, 'one + plural in a message: ' + k.msg, ex);
  }
  if (!ex.hints || ex.hints.length < 2 || !ex.solution || !ex.solution.length) { fail(g, lv, 'missing hints or solution', ex); return false; }
  if (ex.hints.some(h => /^\$[^$]*\$$/.test(h.trim()))) fail(g, lv, 'hint without words', ex);
  if (new Set(ex.hints).size !== ex.hints.length) fail(g, lv, 'the same hint twice', ex);
  return true;
}
export const badPic = s => typeof s !== 'string' || !/^<svg|^<div/.test(s) || /NaN|undefined|null|Infinity/.test(s) || !/aria-label="[^"]+"/.test(s);
export function checkPics(g, lv, ex) {
  if (ex.visual && badPic(ex.visual)) fail(g, lv, 'bad visual', ex);
  for (const s of ex.solution || []) if ('svg' in s && badPic(s.svg)) fail(g, lv, 'bad solution picture', ex);
  if (ex.choiceSvg) for (const c of ex.choices) if (badPic(c)) fail(g, lv, 'bad choice picture', ex);
}
// שורות של מספרים בלבד: שוויון או אי־שוויון צריכים להיות נכונים. skip: שורות שמותר להן להיות לא נכונות
export function checkNumbers(g, lv, ex, skip = () => false) {
  const a = ex.answer != null && ex.answer.valueOf && !ex.ineq && !ex.pair ? ex.answer.valueOf() : null;
  const fromSolution = new Set(maths({ solution: ex.solution }));
  for (const m0 of [...fromSolution, ...(ex.hints || []).flatMap(mathParts)]) {
    if (!/[=<>≤≥]/.test(m0) || /^\s*[=<>≤≥]\s*$/.test(m0)) continue;
    const m = typeof a === 'number' ? m0.replace(/\?/g, String(a)) : m0;
    if (/\?/.test(m) || letters(m.replace(/[=<>≤≥]/g, '+0+')).length || skip(m0)) continue;
    const parts = m.split('=');
    try {
      if (/[<>≤≥]/.test(m)) { if (!holds(m, {})) fail(g, lv, 'false line: ' + m0, ex); } else if (parts.slice(1).some(p => !close(ev(parts[0]), ev(p)))) fail(g, lv, 'false equality: ' + m0, ex);
    } catch (e) { fail(g, lv, `cannot read a line: ${m0} (${e.message})`, ex); }
  }
}
export const lastLine = ex => { const l = [...ex.solution].reverse().find(s => s.m); return l && l.m; };

/* ---------- תשובה בתיבה ---------- */
const wrongKnown = (g, lv, ex, show) => {
  for (const k of ex.known) {
    if (k.v.eq(ex.answer)) fail(g, lv, 'known mistake equals the answer', ex);
    const s = show(k.v), r = checkAnswer(ex, s);
    if (r.status !== 'wrong' || r.msg !== k.msg) fail(g, lv, `known mistake not explained: ${s} -> ${r.status} ${r.msg}`, ex);
  }
};
export function checkNumber(g, lv, ex, { whole = false, max = 2000 } = {}) {
  const a = ex.answer, v = a.valueOf(), s = a.toText();
  if (whole && !a.isInt()) fail(g, lv, 'answer is not whole ' + s, ex);
  if (v < 0 && ex.noMinus) fail(g, lv, 'negative answer without the minus key', ex);
  if (!a.isInt() && !/dec|\//.test(JSON.stringify(ex.want || '') + (ex.note || '')) && !ex.dot && !ex.slash && whole) fail(g, lv, 'fraction answer', ex);
  if (Math.abs(v) > max) fail(g, lv, 'huge answer ' + s, ex);
  if (checkAnswer(ex, s).status !== 'correct') fail(g, lv, 'own answer rejected ' + s, ex);
  if (checkAnswer(ex, String(v + 1)).status === 'correct') fail(g, lv, 'wrong answer accepted', ex);
  if (ex.hints[0].includes(`$${a.toMath()}$`) && ex.prompt.indexOf(`${a.toMath()}`) < 0) fail(g, lv, 'the first hint gives the answer', ex);
  wrongKnown(g, lv, ex, q => q.toText());
  // הפתרון מסתיים בתשובה
  const end = ex.solution[ex.solution.length - 1], tail = end.m ? end.m.split(/[=<>≤≥]/).pop() : mathParts(end.t || end.ok || '').pop();
  try { if (tail == null || !close(ev(tail.split('=').pop()), v)) throw 0; } catch (e) { fail(g, lv, `solution ends with "${end.m || end.t || end.ok}" but the answer is ${s}`, ex); }
}
export { wrongKnown };

/* ---------- תשובות לבחירה ---------- */
export function checkChoiceList(g, lv, ex, { min = 3, max = 4 } = {}) {
  const C = ex.choices, k = ex.correct;
  if (!(k >= 0 && k < C.length) || new Set(C).size !== C.length || C.length < min || C.length > max) { fail(g, lv, 'choices ' + (ex.choiceSvg ? C.length : C.join(' / ')), ex); return false; }
  return true;
}

/* ---------- הרצה של כל המחוללים ---------- */
export function run({ GEN, TEST_PLAN, UNIT }, each, { types: typeOf = ex => (ex.kind === 'choice' ? 'choice' : 'input'), variety = 40, line } = {}) {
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
        const ty = typeOf(ex);
        types[ty] = (types[ty] || 0) + 1;
        checkPics(g, lv, ex);
        if (!checkText(g, lv, ex)) continue;
        try { each(g, lv, ex); } catch (e) { fail(g, lv, 'check threw ' + e.message, ex); }
      }
      show[`${g} L${lv}`] = `${seen.size} different, ${Object.entries(types).map(([k, v]) => `${k} ${Math.round((100 * v) / N)}%`).join(', ')}`;
      if (N >= 500 && seen.size < variety) fail(g, lv, 'low variety ' + seen.size);
    }
  }
  if (process.argv.includes('stats')) console.table(show);
  if (!only) checkLessons({ GEN, TEST_PLAN, UNIT }, line);
}

/* ---------- היחידה וההסברים הכתובים ---------- */
// line(m, step): האם שורה עם אותיות נכונה. מחזיר false אם היא לא נכונה
export function checkLessons({ GEN, TEST_PLAN, UNIT }, line = () => true) {
  for (let r = 0; r < 200; r++) { const bag = {}; for (const [g, lv] of TEST_PLAN) { const ex = GEN[g](lv, { bag }); if (ex.note && /לוחצים|כותבים כל/.test(ex.note)) fail(g, lv, 'typing note in the test', ex); } }
  if (UNIT.test.n !== TEST_PLAN.length || UNIT.steps.some(s => !GEN[s.gen]) || Object.keys(GEN).length !== UNIT.steps.length) fail('unit', 0, 'unit definition');
  if (!/^[a-z0-9-]{1,40}$/.test(UNIT.id) || UNIT.title.length > 80 || UNIT.steps.some(s => s.title.length > 60)) fail('unit', 0, 'id or titles too long for the server');
  if (new Set(TEST_PLAN.map(p => p[0])).size !== UNIT.steps.length) fail('unit', 0, 'a stage is missing from the final test');
  for (const s of UNIT.steps) {
    if (!s.lesson) fail('unit', 0, 'step without a lesson: ' + s.title);
    if (s.video && !(s.video.id && s.video.title && s.video.dur)) fail('unit', 0, 'video without details: ' + s.title);
    for (const b of s.lesson) {
      if ('svg' in b && badPic(b.svg)) fail('unit', 0, 'bad lesson picture in ' + s.title);
      if (b.table && b.table.rows.some(r => r.length !== b.table.head.length)) fail('unit', 0, 'table with uneven rows in ' + s.title);
      if (!b.h && !b.t && !b.m && !b.svg && !b.ok && !b.table) fail('unit', 0, 'empty block in ' + s.title);
    }
    for (const str of [s.about, ...s.lesson.flatMap(b => [b.h, b.t, b.ok, ...cells(b)])].filter(Boolean)) {
      if ((str.split('$').length - 1) % 2 || /undefined|  |־־|־ /.test(str)) fail('unit', 0, 'bad lesson text: ' + str);
      if (/[<>≤≥]/.test(str.split('$').filter((_, i) => !(i % 2)).join(''))) fail('unit', 0, 'a sign outside $ in a lesson: ' + str);
      if (str.split('**').some((p, i) => i % 2 && /\$/.test(p))) fail('unit', 0, 'bold text with math inside: ' + str);
    }
    for (const m of [...mathParts(s.about), ...s.lesson.flatMap(b => [b.m, ...mathParts(b.t || ''), ...mathParts(b.ok || '')])].filter(Boolean)) {
      if (!braceOk(m) || /[א-ת]/.test(m)) fail('unit', 0, 'bad lesson math: ' + m);
      if (!/[=<>≤≥]/.test(m) || /^\s*[=<>≤≥]\s*$/.test(m)) continue;
      try { if (!letters(m.replace(/[=<>≤≥]/g, '+0+')).length ? (/[<>≤≥]/.test(m) ? !holds(m, {}) : m.split('=').slice(1).some(p => !close(ev(m.split('=')[0]), ev(p)))) : line(m, s) === false) fail('unit', 0, `false line in the lesson "${s.title}": ${m}`); } catch (e) { fail('unit', 0, `cannot read a lesson line: ${m} (${e.message})`); }
    }
  }
}
export function finish(more = 0) {
  fails += more;
  console.log(`${count} exercises, ${fails} failures`);
  process.exit(fails ? 1 : 0);
}
