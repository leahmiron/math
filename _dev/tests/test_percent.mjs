// בדיקה אוטומטית של מחוללי שתי יחידות האחוזים.
import { GEN_A, TEST_PLAN_A, UNIT_A, GEN_B, TEST_PLAN_B, UNIT_B } from '../../percent.js';
import { D } from '../../decimals.js';
import { checkAnswer, Q } from '../../exercises.js';

const N = +(process.argv[2] || 1500);
let fails = 0, count = 0;
const kinds = new Map();
const fail = (g, lv, msg, ex) => { const key = `${g} L${lv}: ${msg.replace(/[\d{}\/ .%]+/g, ' ').slice(0, 50)}`; if (!kinds.has(key)) { kinds.set(key, 0); console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}`); } kinds.set(key, kinds.get(key) + 1); fails++; };
const evalNum = e => Function(`return (${e});`)();
const close = (a, b) => Math.abs(a - b) < 1e-9;
// ערך של ביטוי כמו שהוא מוצג. pct: מה עושים עם הסימן % (strip: מורידים, div: מחלקים ב־100)
function shownVal(s, pct = 'div') {
  let e = String(s).trim().replace(/\$/g, '');
  e = e.replace(/(\d+(?:\.\d+)?)%/g, pct === 'strip' ? '$1' : '($1/100)');
  e = e.replace(/(\d+)\{(\d+)\/(\d+)\}/g, '($1+$2/$3)').replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))').replace(/:/g, '/');
  if (!/^[\d\s+\-*/().]+$/.test(e)) throw new Error('cannot eval ' + s);
  return evalNum(e);
}
const braceOk = m => !/[{}]/.test(m.replace(/\{[^{}]*\/[^{}]*\}/g, ''));
const mathParts = str => String(str).split('$').filter((_, i) => i % 2);
const strings = ex => [ex.prompt, ex.label, ex.note, ...(ex.hints || []), ...(ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok])].filter(v => v != null).map(String);
const numOk = m => !/(^|[^\d.])0\d/.test(m) && !/\d\.(?!\d)/.test(m) && !/(^|[^\d])\.\d/.test(m);
const ONE_PLURAL = /(^|[^\d.])\$1\$ (עמודות|ריבועים|קטעים|ספרות|מקומות|חתיכות|תלמידים|שאלות|עמודים|ילדים|שקלים|חלקים|סוכריות|מאיות|עשיריות|זריקות|פעמים|קילומטרים)/;

function checkInput(g, lv, ex) {
  const a = ex.answer, w = ex.want || {};
  if (!a || typeof a.eq !== 'function') return fail(g, lv, 'no answer', ex);
  if (!(a.valueOf() > 0)) fail(g, lv, 'answer not positive ' + a.toText(), ex);
  if (a.valueOf() > 20000) fail(g, lv, 'huge answer ' + a.toText(), ex);
  if (!ex.noMinus) fail(g, lv, 'minus key shown', ex);
  if (ex.noKeys && !a.isInt()) fail(g, lv, 'no dot key, but the answer is not whole', ex);
  if (w.form === 'dec') {
    if (!ex.dot) fail(g, lv, 'decimal answer without the dot key', ex);
    let s;
    try { s = D(a); } catch (e) { return fail(g, lv, 'answer does not terminate ' + a.toText(), ex); }
    if (s.split('.')[1] && s.split('.')[1].length > 4) fail(g, lv, 'answer with more than 4 decimals ' + s, ex);
    if (ex.suffix === '₪' && s.split('.')[1] && s.split('.')[1].length > 2) fail(g, lv, 'money with more than 2 decimals ' + s, ex);
    for (const txt of [s, ex.answerText, s.includes('.') ? `${s}0` : `${s}.0`, ...(s.includes('.') ? [s.replace('.', ',')] : [])]) {
      const r = checkAnswer(ex, txt);
      if (r.status !== 'correct') fail(g, lv, `own answer ${txt} -> ${r.status} ${r.msg || ''}`, ex);
    }
    if (ex.pct) {
      for (const txt of [`${s}%`, `${s} %`]) if (checkAnswer(ex, txt).status !== 'correct') fail(g, lv, `answer with % sign ${txt} rejected`, ex);
      if (ex.suffix) fail(g, lv, 'percent answer with a suffix', ex);
    } else if (checkAnswer(ex, `${s}%`).status !== 'format') fail(g, lv, '% sign not flagged on a non-percent answer', ex);
    if (!a.isInt() && checkAnswer(ex, a.toText()).status !== 'format') fail(g, lv, 'fraction not nudged to decimal', ex);
  } else if (w.simplest) {
    const canon = a.toText(), r = checkAnswer(ex, canon);
    if (r.status !== 'correct') fail(g, lv, `own answer ${canon} -> ${r.status}`, ex);
    if (checkAnswer(ex, `${a.n * 2}/${a.d * 2}`).status !== 'format') fail(g, lv, 'unsimplified not nudged', ex);
    if (!ex.note) fail(g, lv, 'fraction answer without the note', ex);
    if (ex.dot) fail(g, lv, 'dot key on a fraction question', ex);
    try { if (checkAnswer(ex, D(a)).status !== 'format') fail(g, lv, 'decimal not nudged to fraction', ex); } catch (e) { /* */ }
  } else fail(g, lv, 'input without a form rule', ex);
  if (checkAnswer(ex, String(a.valueOf() + 1)).status === 'correct') fail(g, lv, 'wrong answer accepted', ex);
  for (const k of ex.known || []) {
    if (k.v.eq(a)) fail(g, lv, 'known mistake equals the answer', ex);
    if (/\$/.test(k.msg)) fail(g, lv, 'math markup in a feedback message: ' + k.msg, ex);
    let txt;
    try { txt = D(k.v); } catch (e) { txt = k.v.toText(); }
    const r = checkAnswer(ex, txt);
    if (r.status !== 'wrong' || !r.msg) fail(g, lv, `known mistake not explained: ${txt} -> ${r.status}`, ex);
  }
  if (!ex.check || ex.check.val == null) return fail(g, lv, 'no check', ex);
  const v = evalNum(ex.check.val);
  if (!close(v, a.valueOf())) fail(g, lv, `check ${ex.check.val} = ${v}, answer ${a.toText()}`, ex);
  // השורה האחרונה בפתרון מסתיימת בתשובה
  const lastM = [...ex.solution].reverse().find(s => s.m);
  if (lastM && /=/.test(lastM.m) && !/[<>]/.test(lastM.m)) {
    const end = lastM.m.split('=').pop();
    try { if (!close(shownVal(end, ex.pct ? 'strip' : 'div'), a.valueOf())) fail(g, lv, `solution ends with ${end} but answer ${a.toText()}`, ex); } catch (e) { fail(g, lv, 'last line not arithmetic: ' + lastM.m, ex); }
    if (ex.pct && !/%\s*$/.test(lastM.m)) fail(g, lv, 'percent answer, last line without %: ' + lastM.m, ex);
  }
  for (const m of [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m)]) if (!numOk(m)) { fail(g, lv, 'odd number format: ' + m, ex); break; }
}

// כל שוויון בפתרון וברמזים נכון
function checkEqualities(g, lv, ex) {
  const lines = [...(ex.solution || []).filter(s => s.m).map(s => s.m), ...strings(ex).flatMap(mathParts)];
  for (const m of lines) {
    if (!/=/.test(m) || /[a-zA-Z<>]/.test(m)) continue;
    const parts = m.split('=');
    let vals;
    try { vals = parts.map(p => shownVal(p)); } catch (e) { continue; }
    if (vals.some(x => !close(x, vals[0]) && Math.abs(x - vals[0]) > 1e-9 * Math.max(1, Math.abs(x)))) { fail(g, lv, 'false equality: ' + m, ex); return; }
  }
}

function checkChoice(g, lv, ex) {
  const C = ex.choices, k = ex.correct;
  if (!(k >= 0 && k < C.length) || new Set(C).size !== C.length || C.length < 2) return fail(g, lv, 'choices ' + C.join(' / '), ex);
  const ch = ex.check || {};
  try {
    if (ch.eq) { const hits = C.map(c => close(shownVal(c), ch.eq.valueOf())); if (!hits[k] || hits.filter(Boolean).length !== 1) fail(g, lv, 'eq choices ' + C.join(' / '), ex); }
    else if (ch.text) { if (C[k] !== ch.text) fail(g, lv, 'text choice wrong', ex); }
    else if (ch.cmp) {
      const { x, y, names } = ch.cmp, exp = x.eq(y) ? names[2] : x.valueOf() > y.valueOf() ? names[0] : names[1];
      if (C[k] !== exp) fail(g, lv, `cmp wrong: ${C[k]} vs ${exp}`, ex);
      if (!x.eq(y) && close(x.valueOf(), y.valueOf())) fail(g, lv, 'cmp too close', ex);
    } else fail(g, lv, 'choice without a check', ex);
  } catch (e) { fail(g, lv, 'check threw ' + e.message + ' | ' + C.join(' / '), ex); }
}

function runUnit(label, GEN, TEST_PLAN, UNIT) {
  for (const [g, fn] of Object.entries(GEN)) {
    for (const lv of [1, 2, 3]) {
      const bag = {}, seen = new Set();
      for (let i = 0; i < N; i++) {
        let ex;
        try { ex = fn(lv, { i: i % 10, bag }); } catch (e) { fail(g, lv, 'threw ' + e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
        count++;
        seen.add(ex.prompt + '|' + (ex.choices || []).slice().sort().join(';') + '|' + (ex.visual || ''));
        for (const str of strings(ex)) {
          if (/undefined|NaN|null|\[object|Infinity/.test(str)) { fail(g, lv, 'bad text: ' + str.slice(0, 160), ex); break; }
          if ((str.split('$').length - 1) % 2) { fail(g, lv, 'unbalanced $: ' + str.slice(0, 160), ex); break; }
          if (/--|\+ -|- -(?!\d)|\+ \+|  /.test(str)) { fail(g, lv, 'double sign or space: ' + str.slice(0, 160), ex); break; }
          if (ONE_PLURAL.test(str)) { fail(g, lv, 'one + plural: ' + str.slice(0, 160), ex); break; }
          if (/פי \$1\$|ב־\$1\$ מקומות/.test(str)) { fail(g, lv, 'times one: ' + str.slice(0, 160), ex); break; }
        }
        const maths = [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m), ...(ex.choiceMath ? ex.choices : [])];
        for (const m of maths) if (!braceOk(m)) { fail(g, lv, 'bad braces: ' + m, ex); break; }
        if (ex.visual && (!/^<svg|^<div/.test(ex.visual) || /NaN|undefined/.test(ex.visual))) fail(g, lv, 'bad visual', ex);
        for (const s of ex.solution || []) if (s.svg && /NaN|undefined|Infinity/.test(s.svg)) fail(g, lv, 'bad solution picture', ex);
        if (!ex.hints || !ex.hints.length || !ex.solution || !ex.solution.length) fail(g, lv, 'missing hints or solution', ex);
        checkEqualities(g, lv, ex);
        if (ex.kind === 'choice') checkChoice(g, lv, ex); else checkInput(g, lv, ex);
      }
      if (seen.size < 12) fail(g, lv, 'low variety ' + seen.size);
    }
  }
  const bag = {};
  for (let r = 0; r < 300; r++) for (const [g, lv] of TEST_PLAN) GEN[g](lv, { bag });
  if (UNIT.test.n !== TEST_PLAN.length || UNIT.steps.some(s => !GEN[s.gen]) || Object.keys(GEN).length !== UNIT.steps.length) fail(label, 0, 'unit definition');
  for (const s of UNIT.steps) {
    if (!s.video && !s.lesson) fail(label, 0, 'step without video or lesson: ' + s.title);
    for (const b of s.lesson || []) if (b.svg && /NaN|undefined/.test(b.svg)) fail(label, 0, 'bad lesson picture');
    for (const b of s.lesson || []) for (const m of [b.m, ...mathParts(b.t || '')]) if (m && /=/.test(m) && !/[a-zA-Z<>?]/.test(m)) {
      try { const vals = m.split('=').map(p => shownVal(p)); if (vals.some(x => !close(x, vals[0]))) fail(label, 0, 'false equality in lesson: ' + m); } catch (e) { /* */ }
    }
  }
}
runUnit('unitA', GEN_A, TEST_PLAN_A, UNIT_A);
runUnit('unitB', GEN_B, TEST_PLAN_B, UNIT_B);
console.log(`${count} exercises, ${fails} failures`);
process.exit(fails ? 1 : 0);
