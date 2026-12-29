// בדיקה אוטומטית של מחוללי היחידה "מספרים שליליים": אלפי תרגילים אקראיים בכל שלב ובכל רמה.
import { GEN, TEST_PLAN, UNIT, numberLine } from '../../negatives.js';
import { checkAnswer } from '../../exercises.js';

let fails = 0, count = 0;
const fail = (g, lv, msg, ex) => { if (fails < 40) console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}\n   label: ${ex && ex.label}`); fails++; };

// מחשב ערך של תרגיל כפי שהוא מוצג: {a/b} שבר, : חילוק, [ ] סוגריים, |x| ערך מוחלט
function evalExpr(e) {
  let s = e;
  for (let k = 0; k < 5; k++) s = s.replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))');
  s = s.replace(/:/g, '/').replace(/\[/g, '(').replace(/\]/g, ')');
  for (let k = 0; k < 5; k++) s = s.replace(/\|([^|]*)\|/g, 'Math.abs($1)');
  if (/[^0-9+\-*/(). Mathabs]/.test(s)) throw new Error('bad chars in ' + s);
  return Function(`return (${s});`)();
}
const strings = ex => [ex.prompt, ex.label, ex.suffix, ex.visual, ...(ex.hints || []), ...(ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok, st.svg])].filter(v => v != null).map(String);

for (const [g, fn] of Object.entries(GEN)) {
  for (const lv of [1, 2, 3]) {
    const bag = {};
    const seenPrompts = new Set();
    for (let k = 0; k < 2500; k++) {
      let ex;
      try { ex = fn(lv, { i: k % 10, bag }); } catch (e) { fail(g, lv, 'threw ' + e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
      count++;
      seenPrompts.add(ex.prompt + '|' + ex.label + '|' + (ex.choices || []).slice().sort().join(';'));
      for (const str of strings(ex)) {
        if (/undefined|NaN|null|\[object/.test(str)) { fail(g, lv, 'bad text: ' + str.slice(0, 120), ex); break; }
        if (!/^<svg/.test(str) && (str.split('$').length - 1) % 2) { fail(g, lv, 'unbalanced $: ' + str.slice(0, 120), ex); break; }
        if (/--|\+ -|- -(?!\d)/.test(str.replace(/<[^>]+>/g, ''))) { fail(g, lv, 'double sign without parentheses: ' + str.slice(0, 120), ex); break; }
      }
      if (!ex.hints || ex.hints.length < 1) fail(g, lv, 'no hints', ex);
      if (!ex.solution || ex.solution.length < 1) fail(g, lv, 'no solution', ex);
      if (ex.kind === 'choice') {
        if (!Array.isArray(ex.choices) || ex.choices.length < 2) fail(g, lv, 'choices', ex);
        if (!(ex.correct >= 0 && ex.correct < ex.choices.length)) fail(g, lv, 'correct index', ex);
        if (new Set(ex.choices).size !== ex.choices.length) fail(g, lv, 'duplicate choices ' + ex.choices.join(' / '), ex);
        // בשאלות של "איזה תרגיל שווה": רק תשובה אחת שווה בערך
        if (ex.choiceMath && /שווה ל־\$/.test(ex.prompt)) {
          const target = evalExpr(ex.prompt.match(/שווה ל־\$([^$]+)\$/)[1]);
          ex.choices.forEach((c, i) => {
            let v; try { v = evalExpr(c.replace(/ \+ \.\.\./, '')); } catch (e) { return; }
            if ((Math.abs(v - target) < 1e-9) !== (i === ex.correct)) fail(g, lv, `choice "${c}" = ${v}, target ${target}, correct=${i === ex.correct}`, ex);
          });
        }
        // בשאלות השוואה ("איזה סימן מתאים"), בודקים שרק התשובה הנכונה באמת נכונה
        if (ex.choiceMath && /איזה סימן מתאים/.test(ex.prompt)) {
          ex.choices.forEach((c, i) => {
            const m = c.match(/^(.*) ([<>=]) (.*)$/);
            const L = evalExpr(m[1]), R = evalExpr(m[3]);
            const truth = m[2] === '<' ? L < R : m[2] === '>' ? L > R : L === R;
            if (truth !== (i === ex.correct)) fail(g, lv, `statement "${c}" truth=${truth} correct=${i === ex.correct}`, ex);
          });
        }
        if (ex.choiceMath && /(גדול|קטן) יותר\?/.test(ex.prompt)) {
          const vals = ex.choices.map(Number), big = /גדול/.test(ex.prompt);
          const want = big ? Math.max(...vals) : Math.min(...vals);
          if (vals[ex.correct] !== want) fail(g, lv, 'bigger/smaller wrong', ex);
        }
        if (ex.choiceMath && /מהקטן אל הגדול/.test(ex.prompt)) {
          const arr = ex.choices[ex.correct].split(',').map(x => Number(x.trim()));
          if (arr.some((v, i) => i && v <= arr[i - 1])) fail(g, lv, 'order not ascending', ex);
        }
      } else {
        if (!ex.answer || typeof ex.answer.eq !== 'function') { fail(g, lv, 'no answer', ex); continue; }
        if (!Number.isInteger(ex.answer.valueOf())) fail(g, lv, 'non-integer answer ' + ex.answer.toText(), ex);
        if (Math.abs(ex.answer.valueOf()) > 5000) fail(g, lv, 'huge answer', ex);
        const c = checkAnswer(ex, ex.answer.toText());
        if (c.status !== 'correct') fail(g, lv, 'own answer not accepted', ex);
        const wrongC = checkAnswer(ex, String(ex.answer.valueOf() + 1));
        if (wrongC.status !== 'wrong') fail(g, lv, 'wrong answer accepted', ex);
        if (ex.check && ex.check.expr) {
          let v; try { v = evalExpr(ex.check.expr); } catch (e) { fail(g, lv, 'eval ' + e.message, ex); continue; }
          const want = ex.check.equals != null ? ex.check.equals : ex.answer.valueOf();
          if (Math.abs(v - want) > 1e-9) fail(g, lv, `expr ${ex.check.expr} = ${v} but expected ${want}`, ex);
        } else if (!/פעולות חיסור|מספרים שליליים:/.test(ex.label) && !/הנגדי|מסומן|להוסיף|ערך מוחלט של המספר/.test(ex.prompt)) {
          fail(g, lv, 'input question without check.expr', ex);
        }
      }
    }
    if (seenPrompts.size < 15) fail(g, lv, `low variety: ${seenPrompts.size} different questions`);
  }
}

// מבחן הסיכום
const bag = {};
for (let r = 0; r < 300; r++) for (const [g, lv] of TEST_PLAN) { const ex = GEN[g](lv, { bag }); if (!ex || !ex.prompt) fail(g, lv, 'test question'); }
if (UNIT.test.n !== TEST_PLAN.length) fail('unit', 0, 'test n');
if (UNIT.steps.some(s => !GEN[s.gen])) fail('unit', 0, 'missing generator');
const svg = numberLine({ min: -5, max: 5, points: [{ v: -3, tag: '?' }], arrows: [{ from: 0, to: -3, label: 'x' }] });
if (/NaN/.test(svg)) fail('svg', 0, 'NaN in svg');

console.log(`${count} exercises, ${fails} failures`);
process.exit(fails ? 1 : 0);
