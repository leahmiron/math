import { GEN_A, GEN_B } from '../../percent.js';
const only = process.argv[2], lvOnly = process.argv[3];
const show = (g, lv, ex) => {
  console.log(`\n=== ${g} L${lv} ${ex.kind === 'choice' ? '[choice]' : `[${ex.pct ? '%' : ex.suffix || ex.label}]`}`);
  console.log('Q: ' + ex.prompt.replace(/\n/g, ' ⏎ '));
  if (ex.choices) console.log('   ' + ex.choices.map((c, i) => (i === ex.correct ? '*' : '') + c).join(' | '));
  else console.log('   A: ' + (ex.answerText || ex.answer.toText()) + (ex.known?.length ? '   known: ' + ex.known.map(k => k.v.toText()).join(', ') : ''));
  ex.hints.forEach((h, i) => console.log(`   H${i + 1}: ${h.replace(/\n/g, ' ⏎ ')}`));
  console.log('   S: ' + ex.solution.map(s => s.t || (s.m ? '[' + s.m + ']' : s.ok ? '(' + s.ok + ')' : '<svg>')).join(' ‖ '));
};
for (const [G, set] of [['A', GEN_A], ['B', GEN_B]]) for (const [g, fn] of Object.entries(set)) {
  if (only && g !== only) continue;
  for (const lv of [1, 2, 3]) { if (lvOnly && +lvOnly !== lv) continue; const bag = {}; for (let i = 0; i < (only ? 6 : 2); i++) show(g, lv, fn(lv, { i, bag })); }
}
