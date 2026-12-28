import { GEN, D } from '../../decimals.js';
const which = (process.argv[2] || '').split(','), per = +(process.argv[3] || 2);
for (const g of which) for (const lv of [1, 2, 3]) { const bag = {}; for (let i = 0; i < per; i++) {
  const ex = GEN[g](lv, { i, bag });
  let a = '';
  if (ex.kind !== 'choice') { try { a = D(ex.answer); } catch (e) { a = ex.answer.toText(); } }
  console.log(`--- ${g} L${lv} ${ex.kind}${ex.visual ? ' [pic]' : ''}${ex.want ? ' want:' + JSON.stringify(ex.want) : ''}${ex.suffix ? ' suf:' + ex.suffix : ''}`);
  console.log('Q: ' + ex.prompt.replace(/\n/g, ' ⏎ ') + (ex.kind === 'input' ? `  [${ex.label}]` : ''));
  if (ex.kind === 'choice') console.log('C: ' + ex.choices.map((c, k) => (k === ex.correct ? '✓' : '') + c).join(' | '));
  else console.log('A: ' + a + ((ex.known || []).length ? '  known: ' + ex.known.map(k => { try { return D(k.v); } catch (e) { return k.v.toText(); } }).join(',') : ''));
  console.log('H: ' + ex.hints.join(' ⟩ '));
  console.log('S: ' + ex.solution.map(s => s.t || (s.m ? `[${s.m}]` : s.ok || (s.svg ? '<svg>' : ''))).join(' ⟩ '));
} }
