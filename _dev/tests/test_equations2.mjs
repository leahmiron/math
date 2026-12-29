// בדיקה אוטומטית של מחוללי היחידה "משוואות עם שברים ובעיות מילוליות".
import { GEN, TEST_PLAN, UNIT } from '../../equations2.js';
import { checkAnswer, Q } from '../../exercises.js';

let fails = 0, count = 0;
const fail = (g, lv, msg, ex) => { if (fails < 40) console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}`); fails++; };
// מחשב ביטוי JS עם x (הצבה של שבר מדויק דרך מספר עשרוני; סובלנות קטנה)
const evalAt = (e, x) => Function('x', `return (${e});`)(x);
// משוואה כפי שמוצגת (לשאלות הבחירה של "איזו משוואה מתאימה"): ממירים לתחביר JS
function shownToJs(side) {
  let s = side;
  for (let k = 0; k < 4; k++) s = s.replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))');
  s = s.replace(/(\d|\))\s*(x|\()/g, '$1*$2').replace(/x\s*\(/g, 'x*(');
  return s;
}
const strings = ex => [ex.prompt, ex.label, ex.note, ...(ex.hints || []), ...(ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok, ...(st.table ? [...st.table.head, ...st.table.rows.flat()] : [])])].filter(v => v != null).map(String);

for (const [g, fn] of Object.entries(GEN)) {
  for (const lv of [1, 2, 3]) {
    const bag = {}, seen = new Set();
    for (let k = 0; k < 2500; k++) {
      let ex;
      try { ex = fn(lv, { i: k % 10, bag }); } catch (e) { fail(g, lv, 'threw ' + e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
      count++;
      seen.add(ex.prompt + '|' + (ex.choices || []).slice().sort().join(';'));
      for (const str of strings(ex)) {
        if (/undefined|NaN|null|\[object|Infinity/.test(str)) { fail(g, lv, 'bad text: ' + str.slice(0, 140), ex); break; }
        if ((str.split('$').length - 1) % 2) { fail(g, lv, 'unbalanced $: ' + str.slice(0, 140), ex); break; }
        if (/--|\+ -|- -(?!\d)|\+ \+/.test(str)) { fail(g, lv, 'double sign: ' + str.slice(0, 140), ex); break; }
        if (/\u0020\{|\u200b|\u200e/.test(str.replace(/ \{/g, '')) && /\$\s\{/.test(str)) { fail(g, lv, 'space after $: ' + str.slice(0, 140), ex); break; }
      }
      if (!ex.hints || ex.hints.length < 2 || !ex.solution || !ex.solution.length) fail(g, lv, 'missing hints or solution', ex);
      for (const h of ex.hints) if (!/[א-ת]/.test(h.replace(/\$[^$]*\$/g, ''))) fail(g, lv, 'hint without words: ' + h, ex);
      for (const [j, q] of (ex.known || []).entries()) { // תגובה אחרי טעות: טקסט פשוט, לא על התשובה הנכונה, וכל טעות פעם אחת
        if (!(q.v instanceof Q)) { fail(g, lv, 'known value is not Q', ex); continue; }
        if (/[$*{}]|undefined|NaN/.test(q.msg) || !/[א-ת]/.test(q.msg)) fail(g, lv, 'known text: ' + q.msg, ex);
        if (/(^|[^\u2066])-\d/.test(q.msg)) fail(g, lv, 'negative number without tx: ' + q.msg, ex);
        if (q.v.eq(ex.answer)) fail(g, lv, 'known is the right answer: ' + q.msg, ex);
        if (ex.known.slice(0, j).some(o => o.v.eq(q.v))) fail(g, lv, 'known twice: ' + q.msg, ex);
        if (checkAnswer(ex, q.v.toText()).msg !== q.msg) fail(g, lv, 'reply not shown: ' + q.msg, ex);
      }
      if (ex.kind === 'choice') {
        if (!(ex.correct >= 0 && ex.correct < ex.choices.length) || new Set(ex.choices).size !== ex.choices.length) fail(g, lv, 'choices ' + ex.choices.join(' / '), ex);
        if (ex.check && ex.check.story) { // רק המשוואה הנכונה מתקיימת בתשובה של הסיפור
          const S = ex.check.story;
          ex.choices.forEach((c, i) => {
            const [L, R] = c.split(' = ');
            const ok = Math.abs(evalAt(shownToJs(L), S.x) - evalAt(shownToJs(R), S.x)) < 1e-9;
            if (ok !== (i === ex.correct)) fail(g, lv, `story choice "${c}" holds=${ok} correct=${i === ex.correct}`, ex);
          });
        }
        continue;
      }
      if (!ex.answer || typeof ex.answer.eq !== 'function') { fail(g, lv, 'no answer', ex); continue; }
      if (checkAnswer(ex, ex.answer.toText()).status !== 'correct') fail(g, lv, 'own answer rejected', ex);
      if (!ex.answer.isInt() && checkAnswer(ex, ex.answer.toMixedText()).status !== 'correct') fail(g, lv, 'mixed form rejected', ex);
      if (checkAnswer(ex, String(ex.answer.valueOf() + 1)).status === 'correct') fail(g, lv, 'wrong answer accepted', ex);
      if (!ex.answer.isInt() && !ex.note) fail(g, lv, 'fraction answer without the note (and the / key)', ex);
      if (Math.abs(ex.answer.valueOf()) > 400) fail(g, lv, 'huge answer ' + ex.answer.toText(), ex);
      if (ex.labelDir === 'rtl' && ex.noKeys && ex.answer.valueOf() < 0) fail(g, lv, 'negative answer but no minus key', ex);
      if (ex.check && ex.check.lhs) {
        const x = ex.answer.valueOf(), L = evalAt(ex.check.lhs, x), R = evalAt(ex.check.rhs, x);
        if (!(Math.abs(L - R) < 1e-9)) fail(g, lv, `check fails: ${ex.check.lhs} = ${L}, ${ex.check.rhs} = ${R} at x = ${ex.answer.toText()}`, ex);
      } else if (ex.check && ex.check.story) {
        if (ex.check.story.x !== ex.answer.valueOf()) fail(g, lv, 'story answer mismatch', ex);
      } else fail(g, lv, 'no check', ex);
      // אם הפתרון נגמר ב־x = ..., שיתאים לתשובה
      const lastX = [...ex.solution].reverse().find(s => s.m && /^x = /.test(s.m));
      if (lastX) {
        const val = lastX.m.replace(/^x = /, '').split(' = ')[0].trim();
        const m = val.match(/^(-?)\{(\d+)\/(\d+)\}$/);
        const v = m ? (m[1] ? -1 : 1) * (+m[2] / +m[3]) : Number(val);
        if (Number.isFinite(v) && Math.abs(v - ex.answer.valueOf()) > 1e-9) fail(g, lv, `solution ends with ${lastX.m} but answer ${ex.answer.toText()}`, ex);
      }
    }
    if (seen.size < 12) fail(g, lv, 'low variety ' + seen.size);
  }
}
const bag = {};
for (let r = 0; r < 300; r++) for (const [g, lv] of TEST_PLAN) GEN[g](lv, { bag });
if (UNIT.test.n !== TEST_PLAN.length || UNIT.steps.some(s => !GEN[s.gen])) fail('unit', 0, 'unit definition');
console.log(`${count} exercises, ${fails} failures`);
process.exit(fails ? 1 : 0);
