// בדיקה אוטומטית של כל מחוללי התרגילים: אלפי תרגילים מכל סוג ומכל רמה.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../exercises.js', import.meta.url), 'utf8');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const { GEN, Q, parseAnswer, checkAnswer, TEST_PLAN, LEVELS, SPECIAL_OPTS } = mod;

const N_PER = +(process.argv[2] || 3000);
let fails = 0, total = 0;
const errs = {};
const stats = {};
function fail(name, msg, ex) {
  fails++;
  const list = (errs[name] ||= []);
  if (list.length < 6) list.push(msg + ' :: ' + JSON.stringify(ex?.prompt ?? ''));
}
function allStrings(ex) {
  const out = [ex.prompt, ...(ex.hints || []), ex.note || ''];
  if (ex.choiceMath) out.push(...ex.choices.map(c => '$' + c + '$')); else if (ex.choices) out.push(...ex.choices);
  for (const s of ex.solution) {
    if (s.t) out.push(s.t);
    if (s.m) out.push('$' + s.m + '$');
    if (s.ok) out.push(s.ok);
    if (s.table) { out.push(...s.table.head); s.table.rows.forEach(r => out.push(...r)); }
  }
  return out;
}
const mathParts = str => str.split('$').filter((_, i) => i % 2);

for (const [name, gen] of Object.entries(GEN)) {
  for (const level of [1, 2, 3]) {
    for (let k = 0; k < N_PER; k++) {
      const ctx = { i: k % 7, bag: {} };
      let ex;
      total++;
      try { ex = gen(level, ctx); } catch (e) { fail(name, `throw L${level}: ${e.message}`); continue; }
      const key = `${name} L${level}`;
      for (const h of ex.hints) if (!/[א-ת]/.test(h.replace(/\$[^$]*\$/g, ''))) fail(name, 'hint without words: ' + h, ex);
      for (const [j, q] of (ex.known || []).entries()) { // תגובה אחרי טעות: טקסט פשוט, לא על התשובה הנכונה, וכל טעות פעם אחת
        if (!(q.v instanceof Q)) { fail(name, 'known value is not Q', ex); continue; }
        if (/[$*{}]|undefined|NaN/.test(q.msg) || !/[א-ת]/.test(q.msg)) fail(name, 'known text: ' + q.msg, ex);
        if (/(^|[^\u2066])-\d/.test(q.msg)) fail(name, 'negative number without tx: ' + q.msg, ex);
        if (q.v.eq(ex.answer)) fail(name, 'known is the right answer: ' + q.msg, ex);
        if (ex.known.slice(0, j).some(o => o.v.eq(q.v))) fail(name, 'known twice: ' + q.msg, ex);
        if (checkAnswer(ex, q.v.toText()).msg !== q.msg) fail(name, 'reply not shown: ' + q.msg, ex);
      }
      if (!ex.prompt || ex.hints.length < 2 || ex.solution.length < 2) fail(name, 'structure', ex);
      for (const t of allStrings(ex)) {
        if (/undefined|NaN|\[object|Infinity|null/.test(t)) fail(name, 'bad text: ' + t, ex);
        if ((t.split('$').length - 1) % 2) fail(name, 'unbalanced $: ' + t, ex);
        const textParts = t.split('$').filter((_, j) => j % 2 === 0).join(' ');
        if (/\d\s*[+\-=*]\s*\d/.test(textParts)) fail(name, 'arithmetic outside $: ' + t, ex);
        if (/[a-zA-Z]/.test(textParts)) fail(name, 'latin letter outside $: ' + t, ex);
        for (const m of mathParts(t)) {
          if (/--|\+ -|- -|\+\s*\+|(^|[^0-9{/])1[a-z]|(^|[^0-9])0[a-z]/.test(m)) fail(name, 'math style: ' + m, ex);
          if (/(^|\s)[+-] 0(\s|$)/.test(m)) fail(name, 'zero term: ' + m, ex);
          let br = 0, pr = 0, bad = false;
          for (const ch of m) { if (ch === '{') br++; if (ch === '}') br--; if (ch === '(') pr++; if (ch === ')') pr--; if (br < 0 || pr < 0) bad = true; }
          if (bad || br || pr) fail(name, 'unbalanced math: ' + m, ex);
          if (/[+\-*]\s*$/.test(m.trim()) || (/^\s*[+*=]/.test(m) && !/^[+-] ?\d*[a-z]?$/.test(m.trim()))) fail(name, 'dangling operator: ' + m, ex);
        }
      }
      const c = ex.check || {};
      if (ex.kind === 'input') {
        const ans = ex.answer;
        if (!(ans instanceof Q)) { fail(name, 'answer not Q', ex); continue; }
        const A = Q.of(c.a), B = Q.of(c.b), C = Q.of(c.c), D = Q.of(c.d);
        if (A.eq(C)) fail(name, 'degenerate a==c', ex);
        if (!A.mul(ans).add(B).eq(C.mul(ans).add(D))) fail(name, `wrong answer ${ans.toText()} for ${JSON.stringify(c)}`, ex);
        const ms = ex.solution.filter(s => s.m).map(s => s.m);
        const v = ex.label && /^[a-z] =$/.test(ex.label) ? ex.label[0] : 'x';
        if (!ms.some(m => m.startsWith(`${v} = ${ans.toMath()}`) || (m.startsWith(`${v} = `) && m.endsWith(` = ${ans.toMath()}`)))) fail(name, 'final line missing: ' + ms.slice(-2).join(' | '), ex);
        if (checkAnswer(ex, ans.toText()).status !== 'correct') fail(name, 'checker rejects ' + ans.toText(), ex);
        if (!ans.isInt() && checkAnswer(ex, ans.toMixedText()).status !== 'correct') fail(name, 'checker rejects mixed ' + ans.toMixedText(), ex);
        if (checkAnswer(ex, ans.add(1).toText()).status !== 'wrong') fail(name, 'checker accepts a wrong answer', ex);
        if (Math.abs(ans.valueOf()) > 110) fail(name, 'answer too big ' + ans.toText(), ex);
        if (c.kind === 'age' && !(ans.isInt() && ans.valueOf() > 0 && ans.valueOf() < 80)) fail(name, 'bad age ' + ans.toText(), ex);
        const s = (stats[key] ||= { n: 0, neg: 0, frac: 0, max: 0 });
        s.n++; if (ans.valueOf() < 0) s.neg++; if (!ans.isInt()) s.frac++; s.max = Math.max(s.max, Math.abs(ans.valueOf()));
      } else {
        if (!(ex.choices && ex.correct >= 0 && ex.correct < ex.choices.length)) fail(name, 'bad choice index', ex);
        if (new Set(ex.choices).size !== ex.choices.length) fail(name, 'duplicate choices', ex);
        if (ex.choices.length < 3) fail(name, 'too few choices', ex);
        if (c.kind === 'special') {
          const t = c.a === c.c ? (c.b === c.d ? 'inf' : 'none') : 'one';
          const label = { one: 'פתרון אחד', none: 'אין פתרון', inf: 'אינסוף פתרונות' }[t];
          if (t !== c.type || SPECIAL_OPTS[ex.correct] !== label) fail(name, `special mismatch ${t}/${c.type}`, ex);
          const s = (stats[key] ||= { n: 0, one: 0, none: 0, inf: 0 }); s.n++; s[t]++;
        }
        if (c.kind === 'balance-eq') {
          const want = `${c.a === 0 ? '' : ''}`; // התשובה הנכונה נבנית מאותם מספרים, ראו למטה
          const chosen = ex.choices[ex.correct];
          const [L, R] = chosen.split(' = ');
          const ev = (side, y) => side.split(' ').join('').replace(/(\d*)y/g, (_, k) => `+${(k || 1) * y}`);
          const val = side => Function(`return ${ev(side, c.y)}`)();
          if (val(L) !== val(R)) fail(name, 'balance correct choice not balanced: ' + chosen, ex);
          for (const [j, ch] of ex.choices.entries()) {
            if (j === ex.correct) continue;
            const [l2, r2] = ch.split(' = ');
            if (val(l2) === val(r2)) fail(name, 'balance distractor also true for y: ' + ch, ex);
          }
        }
      }
    }
  }
}

// בדיקת קריאת תשובות
const cases = [['5', '5'], ['-5', '-5'], ['\u22125', '-5'], ['5/3', '5/3'], ['-5/3', '-5/3'], ['5/-3', '-5/3'], ['1 2/3', '5/3'], ['-1 2/3', '-5/3'], ['x=7', '7'], ['x = -7/2', '-7/2'], ['2,5', '5/2'], ['2.5', '5/2'], ['.5', '1/2'], [' 12 ', '12'], ['\u200e-3', '-3'], ['(-5)/3', '-5/3'], ['y = 4', '4']];
for (const [inp, exp] of cases) { const p = parseAnswer(inp); if (!p.ok || p.value.toText() !== exp) { fails++; console.log('parse fail', JSON.stringify(inp), p.ok && p.value.toText()); } }
for (const bad of ['', 'abc', '5/0', '-', '1/2/3', 'x', '.', '3x', '5..2']) { const p = parseAnswer(bad); if (p.ok) { fails++; console.log('parse should fail', JSON.stringify(bad)); } }
// "5." (נקודה בלי ספרות אחריה) נקרא כ־5, ו"2,500" כ־2500
for (const [raw, v] of [['5.', 5], ['2,500', 2500], ['2,5', 2.5], ['0,125', 0.125]]) { const p = parseAnswer(raw); if (!p.ok || Math.abs(p.value - v) > 1e-12) { fails++; console.log('parse', JSON.stringify(raw), '->', p.ok ? p.value.valueOf() : p.reason); } }
const fake = { answer: new Q(5, 3) };
if (checkAnswer(fake, '1.67').status !== 'format') { fails++; console.log('close decimal not flagged'); }
if (checkAnswer({ answer: new Q(3, 2) }, '1.5').status !== 'correct') { fails++; console.log('1.5 rejected'); }

console.log(JSON.stringify(errs, null, 1).slice(0, 8000));
console.log(JSON.stringify(stats));
console.log(`total ${total}, fails ${fails}`);
process.exit(fails ? 1 : 0);
