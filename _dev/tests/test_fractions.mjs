// בדיקה אוטומטית של מחוללי שתי יחידות השברים.
import { GEN_A, GEN_B, TEST_PLAN_A, TEST_PLAN_B, UNIT_A, UNIT_B, fracWords } from '../../fractions.js';
import { checkAnswer, Q } from '../../exercises.js';

const N = +(process.argv[2] || 1500);
let fails = 0, count = 0;
const kinds = new Map();
const fail = (g, lv, msg, ex) => { const key = `${g} L${lv}: ${msg.replace(/[\d{}\/ ]+/g, ' ').slice(0, 50)}`; if (!kinds.has(key)) { kinds.set(key, 0); console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}`); } kinds.set(key, kinds.get(key) + 1); fails++; };
const evalNum = e => Function(`return (${e});`)();
const close = (a, b) => Math.abs(a - b) < 1e-9;
// ערך של ביטוי כפי שמוצג: {a/b}, 2{1/4}, :, *
function shownVal(s) {
  let e = s.trim();
  e = e.replace(/(\d+)\{(\d+)\/(\d+)\}/g, '($1+$2/$3)').replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))').replace(/:/g, '/');
  if (!/^[\d\s+\-*/().]+$/.test(e)) throw new Error('cannot eval ' + s);
  return evalNum(e);
}
const fracParts = s => { const m = s.trim().match(/^\{(\d+)\/(\d+)\}$/); return m ? [+m[1], +m[2]] : null; };
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
// מחרוזת מתמטית: כל הסוגריים המסולסלים הם שברים תקינים
const braceOk = m => !/[{}]/.test(m.replace(/\{[^{}]*\/[^{}]*\}/g, ''));
const mathParts = str => String(str).split('$').filter((_, i) => i % 2);
const strings = ex => [ex.prompt, ex.label, ex.note, ...(ex.hints || []), ...(ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok])].filter(v => v != null).map(String);

const noReply = {}, inputs = {}; // כמה שאלות בכל שלב בלי הסבר אחרי טעות נפוצה
function checkInput(g, lv, ex) {
  const a = ex.answer, w = ex.want || {};
  if (!a || typeof a.eq !== 'function') return fail(g, lv, 'no answer', ex);
  if (!(a.valueOf() > 0)) fail(g, lv, 'answer not positive ' + a.toText(), ex);
  if (a.valueOf() > 1000) fail(g, lv, 'huge answer ' + a.toText(), ex);
  if (!ex.noMinus) fail(g, lv, 'minus key shown', ex);
  if (!a.isInt() && !ex.note) fail(g, lv, 'fraction answer without the note (and the / key)', ex);
  const isBig = !a.isInt() && a.n > a.d;
  const canon = w.form === 'mixed' || w.mixedNudge ? a.toMixedText() : a.toText();
  const r = checkAnswer(ex, canon);
  if (r.status !== 'correct') fail(g, lv, `own answer ${canon} -> ${r.status} ${r.msg || ''}`, ex);
  // הצורות האחרות
  if (isBig) {
    const imp = checkAnswer(ex, a.toText()).status, mix = checkAnswer(ex, a.toMixedText()).status;
    if (w.form === 'mixed' && imp !== 'wrong') fail(g, lv, 'improper accepted where mixed required', ex);
    if (w.form === 'improper' && mix !== 'wrong') fail(g, lv, 'mixed accepted where improper required', ex);
    if (w.mixedNudge && imp !== 'format') fail(g, lv, 'improper not nudged to mixed', ex);
    if (w.form === 'mixed' || w.mixedNudge) { const o = checkAnswer(ex, `${Math.floor(a.n / a.d) - 1} ${(a.n % a.d) + a.d}/${a.d}`); if (o.status !== (w.form === 'mixed' ? 'wrong' : 'format') || !/עוד שלם/.test(o.msg)) fail(g, lv, `1 3/2 in place of 2 1/2: ${o.status} ${o.msg || ''}`, ex); }
    if (!w.form && !w.mixedNudge && (imp !== 'correct' || mix !== 'correct')) fail(g, lv, `both forms should pass: ${imp}/${mix}`, ex);
  }
  // שבר לא מצומצם
  const unsimp = a.isInt() ? `${a.n * 3}/3` : (w.form === 'mixed' || w.mixedNudge) && isBig ? `${Math.floor(a.n / a.d)} ${(a.n % a.d) * 2}/${a.d * 2}` : `${a.n * 2}/${a.d * 2}`;
  const us = checkAnswer(ex, unsimp).status;
  if (w.simplest === 'strict' && us !== 'wrong') fail(g, lv, 'unsimplified accepted (strict)', ex);
  if (w.simplest === 'nudge' && us !== 'format') fail(g, lv, `unsimplified not nudged: ${unsimp} -> ${us}`, ex);
  if (!w.simplest && !w.form && !w.mixedNudge && us !== 'correct') fail(g, lv, `unsimplified rejected without a rule: ${unsimp} -> ${us}`, ex);
  if (checkAnswer(ex, String(a.valueOf() + 1)).status === 'correct') fail(g, lv, 'wrong answer accepted', ex);
  for (const k of ex.known || []) {
    if (k.v.eq(a)) fail(g, lv, 'known mistake equals the answer', ex);
    else if (checkAnswer(ex, k.v.toText()).status !== 'wrong' || !checkAnswer(ex, k.v.toText()).msg) fail(g, lv, 'known mistake not explained', ex);
    if (/[${}*]|undefined|NaN/.test(k.msg)) fail(g, lv, `markup in the reply: ${k.msg}`, ex); // התגובה היא טקסט רגיל
    if (/(^|[^\d.])1 (חלקים|חתיכות|משולשים|קוביות|פרוסות|ילדים|שקלים|שלמים)/.test(k.msg)) fail(g, lv, `"1" with a plural in the reply: ${k.msg}`, ex);
  }
  if (!(ex.known || []).length) noReply[g] = (noReply[g] || 0) + 1;
  inputs[g] = (inputs[g] || 0) + 1;
  if (!ex.check || ex.check.val == null) return fail(g, lv, 'no check', ex);
  const v = evalNum(ex.check.val);
  if (!close(v, a.valueOf())) fail(g, lv, `check ${ex.check.val} = ${v}, answer ${a.toText()}`, ex);
  if (ex.check.also != null && !close(evalNum(ex.check.also), a.valueOf())) fail(g, lv, 'second fraction differs', ex);
  // הפתרון מסתיים בתשובה
  const lastM = [...ex.solution].reverse().find(s => s.m);
  if (lastM && /=/.test(lastM.m) && !/[<>]/.test(lastM.m) && !/מונה|מכנה/.test(ex.label || '') && !ex.check.noEnd) {
    try { const end = lastM.m.split('=').pop(); if (!close(shownVal(end), a.valueOf())) fail(g, lv, `solution ends with ${end} but answer ${a.toText()}`, ex); } catch (e) { /* שורה שאינה חשבון */ }
  }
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
    else if (ch.odd) { const v = C.map(shownVal), others = v.filter((_, i) => i !== k); if (others.some(x => !close(x, others[0])) || close(v[k], others[0])) fail(g, lv, 'odd one wrong ' + C.join(' / '), ex); }
    else if (ch.max) { const v = C.map(shownVal), m = Math.max(...v); if (!close(v[k], m) || v.filter(x => close(x, m)).length !== 1) fail(g, lv, 'max wrong', ex); }
    else if (ch.simplest) { const low = C.map(c => { const p = fracParts(c); return p && gcd(p[0], p[1]) === 1; }); if (!low[k] || low.filter(Boolean).length !== 1) fail(g, lv, 'simplest choice wrong ' + C.join(' / '), ex); }
    else if (ch.improper) { const imp = C.map(c => { const p = fracParts(c); return !!p && p[0] > p[1]; }); if (!imp[k] || imp.filter(Boolean).length !== 1) fail(g, lv, 'improper choice wrong ' + C.join(' / '), ex); }
    else if (ch.isMixed) { const mx = C.map(c => /^\d+\{\d+\/\d+\}$/.test(c)); if (!mx[k] || mx.filter(Boolean).length !== 1) fail(g, lv, 'mixed choice wrong ' + C.join(' / '), ex); }
    else if (ch.between) { const v = ch.between.valueOf(), ok = C.map(c => { const n = (c.match(/\d+/g) || []).map(Number); return n.length === 2 && n[0] < v && v < n[1]; }); if (!ok[k] || ok.filter(Boolean).length !== 1) fail(g, lv, 'between wrong ' + C.join(' / '), ex); }
    else if (ch.pair) {
      const ok = C.map(c => { const fs = c.split(',').map(s => fracParts(s)); return fs.every(Boolean) && fs.every(f => f[1] === ch.L) && close(fs[0][0] / fs[0][1], ch.pair[0].valueOf()) && close(fs[1][0] / fs[1][1], ch.pair[1].valueOf()); });
      if (!ok[k] || ok.filter(Boolean).length !== 1) fail(g, lv, 'pair wrong ' + C.join(' / '), ex);
    } else if (ch.words) {
      const m = ex.prompt.match(/איך קוראים את השבר \$\{(\d+)\/(\d+)\}\$/);
      if (m && C[k] !== fracWords(+m[1], +m[2])) fail(g, lv, 'words wrong', ex);
      if (m && C.filter(c => c === fracWords(+m[1], +m[2])).length !== 1) fail(g, lv, 'words dup', ex);
    } else fail(g, lv, 'choice without a check', ex);
  } catch (e) { fail(g, lv, 'check threw ' + e.message + ' | ' + C.join(' / '), ex); }
}

for (const [GEN, uname] of [[GEN_A, 'A'], [GEN_B, 'B']]) {
  for (const [g, fn] of Object.entries(GEN)) {
    for (const lv of [1, 2, 3]) {
      const bag = {}, seen = new Set();
      for (let i = 0; i < N; i++) {
        let ex;
        try { ex = fn(lv, { i: i % 10, bag }); } catch (e) { fail(uname + ':' + g, lv, 'threw ' + e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
        count++;
        seen.add(ex.prompt + '|' + (ex.choices || []).slice().sort().join(';') + '|' + (ex.visual || ''));
        for (const str of strings(ex)) {
          if (/undefined|NaN|null|\[object|Infinity/.test(str)) { fail(g, lv, 'bad text: ' + str.slice(0, 160), ex); break; }
          if ((str.split('$').length - 1) % 2) { fail(g, lv, 'unbalanced $: ' + str.slice(0, 160), ex); break; }
          if (/--|\+ -|- -(?!\d)|\+ \+|  /.test(str)) { fail(g, lv, 'double sign or space: ' + str.slice(0, 160), ex); break; }
        }
        const maths = [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m), ...(ex.choiceMath ? ex.choices : [])];
        for (const m of maths) if (!braceOk(m)) { fail(g, lv, 'bad braces: ' + m, ex); break; }
        if (ex.visual && (!/^<svg|^<div/.test(ex.visual) || /NaN|undefined/.test(ex.visual))) fail(g, lv, 'bad visual', ex);
        for (const s of ex.solution || []) if (s.svg && /NaN|undefined/.test(s.svg)) fail(g, lv, 'bad solution picture', ex);
        if (!ex.hints || !ex.hints.length || !ex.solution || !ex.solution.length) fail(g, lv, 'missing hints or solution', ex);
        if (ex.kind === 'choice') checkChoice(g, lv, ex); else checkInput(g, lv, ex);
      }
      if (seen.size < 12) fail(g, lv, 'low variety ' + seen.size);
    }
  }
}
for (const [U, G, P] of [[UNIT_A, GEN_A, TEST_PLAN_A], [UNIT_B, GEN_B, TEST_PLAN_B]]) {
  const bag = {};
  for (let r = 0; r < 300; r++) for (const [g, lv] of P) G[g](lv, { bag });
  if (U.test.n !== P.length || U.steps.some(s => !G[s.gen]) || Object.keys(G).length !== U.steps.length) fail('unit ' + U.id, 0, 'unit definition');
}
for (const g of Object.keys(inputs)) if ((noReply[g] || 0) > inputs[g] * 0.6) fail(g, 0, `most questions have no reply after a typical mistake: ${noReply[g]} of ${inputs[g]}`);
if (process.env.DEBUG) console.log('בלי תגובה לטעות נפוצה:', Object.keys(inputs).map(g => `${g} ${noReply[g] || 0}/${inputs[g]}`).join(', '));
console.log(`${count} exercises, ${fails} failures`);
process.exit(fails ? 1 : 0);
