import { GEN_A, GEN_B } from '../../fractions.js';
const which = (process.argv[2] || '').split(','), per = +(process.argv[3] || 2);
const G = { ...GEN_A, ...GEN_B };
for (const g of which) for (const lv of [1, 2, 3]) { const bag = {}; for (let i = 0; i < per; i++) {
  const ex = G[g](lv, { i, bag });
  console.log(`--- ${g} L${lv} ${ex.kind}${ex.visual ? ' [pic]' : ''}${ex.want ? ' want:' + JSON.stringify(ex.want) : ''}`);
  console.log('Q: ' + ex.prompt.replace(/\n/g, ' ⏎ ') + (ex.kind === 'input' ? `  [${ex.label}]` : ''));
  if (ex.kind === 'choice') console.log('C: ' + ex.choices.map((c, k) => (k === ex.correct ? '✓' : '') + c).join(' | '));
  else console.log('A: ' + ex.answer.toText() + (ex.answer.n > ex.answer.d && ex.answer.d > 1 ? ` (${ex.answer.toMixedText()})` : ''));
  console.log('H: ' + ex.hints.join(' ⟩ '));
  console.log('S: ' + ex.solution.map(s => s.t || (s.m ? `[${s.m}]` : s.ok || (s.svg ? '<svg>' : ''))).join(' ⟩ '));
} }
