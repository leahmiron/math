// בדיקה אוטומטית של מחוללי יחידת השברים העשרוניים.
import { GEN, TEST_PLAN, UNIT, D, dq } from '../../decimals.js';
import { checkAnswer, Q } from '../../exercises.js';

const N = +(process.argv[2] || 1500);
let fails = 0, count = 0;
const kinds = new Map();
const fail = (g, lv, msg, ex) => { const key = `${g} L${lv}: ${msg.replace(/[\d{}\/ .]+/g, ' ').slice(0, 50)}`; if (!kinds.has(key)) { kinds.set(key, 0); console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}`); } kinds.set(key, kinds.get(key) + 1); fails++; };
const evalNum = e => Function(`return (${e});`)();
const close = (a, b) => Math.abs(a - b) < 1e-9;
function shownVal(s) {
  let e = s.trim();
  e = e.replace(/(\d+)\{(\d+)\/(\d+)\}/g, '($1+$2/$3)').replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))').replace(/:/g, '/');
  if (!/^[\d\s+\-*/().]+$/.test(e)) throw new Error('cannot eval ' + s);
  return evalNum(e);
}
const braceOk = m => !/[{}]/.test(m.replace(/\{[^{}]*\/[^{}]*\}/g, ''));
const mathParts = str => String(str).split('$').filter((_, i) => i % 2);
const strings = ex => [ex.prompt, ex.label, ex.note, ...(ex.hints || []), ...(ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok])].filter(v => v != null).map(String);
const PLACES = { 2: 'מאות', 1: 'עשרות', 0: 'אחדות', '-1': 'עשיריות', '-2': 'מאיות', '-3': 'אלפיות' };
// מספרים שמופיעים במתמטיקה: בלי אפס מוביל מיותר (05.3) ובלי נקודה בלי ספרות
const numOk = m => !/(^|[^\d.])0\d/.test(m) && !/\d\.(?!\d)/.test(m) && !/(^|[^\d])\.\d/.test(m);

function checkInput(g, lv, ex) {
  const a = ex.answer, w = ex.want || {};
  if (!a || typeof a.eq !== 'function') return fail(g, lv, 'no answer', ex);
  if (!(a.valueOf() > 0)) fail(g, lv, 'answer not positive ' + a.toText(), ex);
  if (a.valueOf() > 100000) fail(g, lv, 'huge answer ' + a.toText(), ex);
  if (!ex.noMinus) fail(g, lv, 'minus key shown', ex);
  if (w.form === 'dec') {
    if (!ex.dot) fail(g, lv, 'decimal answer without the dot key', ex);
    if (!ex.note) fail(g, lv, 'decimal answer without the note', ex);
    let s;
    try { s = D(a); } catch (e) { return fail(g, lv, 'answer does not terminate ' + a.toText(), ex); }
    if (s.split('.')[1] && s.split('.')[1].length > 4) fail(g, lv, 'answer with more than 4 decimals ' + s, ex);
    const r = checkAnswer(ex, s);
    if (r.status !== 'correct') fail(g, lv, `own answer ${s} -> ${r.status} ${r.msg || ''}`, ex);
    const z = s.includes('.') ? `${s}0` : `${s}.0`;
    if (checkAnswer(ex, z).status !== 'correct') fail(g, lv, `trailing zero ${z} rejected`, ex);
    if (s.includes('.') && checkAnswer(ex, s.replace('.', ',')).status !== 'correct') fail(g, lv, `comma ${s.replace('.', ',')} rejected`, ex);
    if (!a.isInt()) {
      const fs = checkAnswer(ex, a.toText()).status;
      if (w.strict && fs !== 'wrong') fail(g, lv, 'fraction accepted where a decimal is practiced: ' + fs, ex);
      if (!w.strict && fs !== 'format') fail(g, lv, 'fraction not nudged to decimal: ' + fs, ex);
    }
  } else if (w.simplest) {
    const canon = a.toText(), r = checkAnswer(ex, canon);
    if (r.status !== 'correct') fail(g, lv, `own answer ${canon} -> ${r.status}`, ex);
    if (!a.isInt() && a.n > a.d && checkAnswer(ex, a.toMixedText()).status !== 'correct') fail(g, lv, 'mixed form rejected', ex);
    const us = checkAnswer(ex, `${a.n * 2}/${a.d * 2}`).status;
    if (us !== 'format') fail(g, lv, `unsimplified not nudged: ${us}`, ex);
    if (!ex.note) fail(g, lv, 'fraction answer without the note', ex);
    if (ex.dot) fail(g, lv, 'dot key on a fraction question', ex);
  } else {
    if (!a.isInt()) fail(g, lv, 'non-integer answer without a form rule', ex);
    if (checkAnswer(ex, a.toText()).status !== 'correct') fail(g, lv, 'own integer answer rejected', ex);
  }
  if (checkAnswer(ex, String(a.valueOf() + 1)).status === 'correct') fail(g, lv, 'wrong answer accepted', ex);
  for (const k of ex.known || []) {
    if (k.v.eq(a)) fail(g, lv, 'known mistake equals the answer', ex);
    let txt;
    try { txt = D(k.v); } catch (e) { txt = k.v.toText(); }
    const r = checkAnswer(ex, txt);
    if (r.status !== 'wrong' || !r.msg) fail(g, lv, `known mistake not explained: ${txt} -> ${r.status}`, ex);
  }
  if (!ex.check || ex.check.val == null) return fail(g, lv, 'no check', ex);
  const v = evalNum(ex.check.val);
  if (!close(v, a.valueOf())) fail(g, lv, `check ${ex.check.val} = ${v}, answer ${a.toText()}`, ex);
  const lastM = [...ex.solution].reverse().find(s => s.m);
  if (lastM && /=/.test(lastM.m) && !/[<>]/.test(lastM.m)) {
    try { const end = lastM.m.split('=').pop(); if (!close(shownVal(end), a.valueOf())) fail(g, lv, `solution ends with ${end} but answer ${a.toText()}`, ex); } catch (e) { fail(g, lv, 'last line not arithmetic: ' + lastM.m, ex); }
  } else if (lastM && !/[<>=]/.test(lastM.m)) {
    try { if (!close(shownVal(lastM.m), a.valueOf())) fail(g, lv, `solution ends with ${lastM.m}`, ex); } catch (e) { /* */ }
  }
  // כל מספר עשרוני בפתרון ובשאלה כתוב תקין
  for (const m of [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m)]) if (!numOk(m)) { fail(g, lv, 'odd number format: ' + m, ex); break; }
}

function checkChoice(g, lv, ex) {
  const C = ex.choices, k = ex.correct;
  if (!(k >= 0 && k < C.length) || new Set(C).size !== C.length || C.length < 2) return fail(g, lv, 'choices ' + C.join(' / '), ex);
  const ch = ex.check || {};
  try {
    if (ch.eq) { const hits = C.map(c => close(shownVal(c), ch.eq.valueOf())); if (!hits[k] || hits.filter(Boolean).length !== 1) fail(g, lv, 'eq choices ' + C.join(' / '), ex); }
    else if (ch.stmt) {
      const truth = C.map(c => { const parts = c.split(/\s(<|>|=)\s/); let ok = true; for (let i = 1; i < parts.length; i += 2) { const x = shownVal(parts[i - 1]), y = shownVal(parts[i + 1]), op = parts[i]; ok = ok && (op === '<' ? x < y - 1e-12 : op === '>' ? x > y + 1e-12 : close(x, y)); } return ok; });
      if (!truth[k] || truth.filter(Boolean).length !== 1) fail(g, lv, 'stmt choices ' + C.join(' / ') + ' truth ' + truth, ex);
    } else if (ch.same) { const eq = ch.same[0].eq(ch.same[1]); if ((k === 0) !== eq || !C[0].startsWith('כן')) fail(g, lv, 'yes/no wrong', ex); }
    else if (ch.max || ch.min) { const v = C.map(shownVal), m = ch.max ? Math.max(...v) : Math.min(...v); if (!close(v[k], m) || v.filter(x => close(x, m)).length !== 1) fail(g, lv, 'max/min wrong ' + C.join(' / '), ex); }
    else if (ch.ratio) { const hits = C.map(c => close(shownVal(c), ch.ratio.valueOf())); if (!hits[k] || hits.filter(Boolean).length !== 1) fail(g, lv, 'ratio wrong', ex); }
    else if (ch.between) { const [lo, hi] = ch.between.map(x => x.valueOf()), ok = C.map(c => { const v = shownVal(c); return v > lo + 1e-12 && v < hi - 1e-12; }); if (!ok[k] || ok.filter(Boolean).length !== 1) fail(g, lv, 'between wrong ' + C.join(' / '), ex); }
    else if (ch.place) {
      const { num, digit } = ch.place, [i, f] = num.split('.'), at = i.indexOf(String(digit)), af = f.indexOf(String(digit));
      if ((at >= 0) + (af >= 0) !== 1 || num.split(String(digit)).length !== 2) fail(g, lv, 'digit not unique', ex);
      const p = at >= 0 ? i.length - 1 - at : -(af + 1);
      if (C[k] !== PLACES[p] || C.filter(c => c === PLACES[p]).length !== 1) fail(g, lv, `place wrong: ${C[k]} vs ${PLACES[p]}`, ex);
    } else if (ch.who) {
      const { vals, want, names, same } = ch.who, [x, y] = vals.map(v => v.valueOf());
      const exp = close(x, y) ? same : (want === 'max' ? x > y : x < y) ? names[0] : names[1];
      if (C[k] !== exp) fail(g, lv, `who wrong: ${C[k]} vs ${exp}`, ex);
    } else fail(g, lv, 'choice without a check', ex);
  } catch (e) { fail(g, lv, 'check threw ' + e.message + ' | ' + C.join(' / '), ex); }
}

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
        if (/\$1\$ (עמודות|ריבועים|קטעים|ספרות|מקומות|חתיכות|כוסות|שקיות)/.test(str)) { fail(g, lv, 'one + plural: ' + str.slice(0, 160), ex); break; }
      }
      const maths = [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m), ...(ex.choiceMath ? ex.choices : [])];
      for (const m of maths) if (!braceOk(m)) { fail(g, lv, 'bad braces: ' + m, ex); break; }
      if (ex.visual && (!/^<svg|^<div/.test(ex.visual) || /NaN|undefined/.test(ex.visual))) fail(g, lv, 'bad visual', ex);
      for (const s of ex.solution || []) if (s.svg && /NaN|undefined|Infinity/.test(s.svg)) fail(g, lv, 'bad solution picture', ex);
      if (!ex.hints || !ex.hints.length || !ex.solution || !ex.solution.length) fail(g, lv, 'missing hints or solution', ex);
      if (ex.kind === 'choice') checkChoice(g, lv, ex); else checkInput(g, lv, ex);
    }
    if (seen.size < 12) fail(g, lv, 'low variety ' + seen.size);
  }
}
{
  const bag = {};
  for (let r = 0; r < 300; r++) for (const [g, lv] of TEST_PLAN) GEN[g](lv, { bag });
  if (UNIT.test.n !== TEST_PLAN.length || UNIT.steps.some(s => !GEN[s.gen]) || Object.keys(GEN).length !== UNIT.steps.length) fail('unit', 0, 'unit definition');
  for (const s of UNIT.steps) {
    if (!s.video && !s.lesson) fail('unit', 0, 'step without video or lesson: ' + s.title);
    for (const b of s.lesson || []) if (b.svg && /NaN|undefined/.test(b.svg)) fail('unit', 0, 'bad lesson picture');
  }
}
console.log(`${count} exercises, ${fails} failures`);
process.exit(fails ? 1 : 0);
