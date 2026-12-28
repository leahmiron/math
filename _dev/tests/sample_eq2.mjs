import { GEN } from '../../equations2.js';
const want = process.argv[2] ? process.argv[2].split(',') : Object.keys(GEN);
for (const g of want) for (const lv of [1, 2, 3]) {
  const bag = {}, seen = new Set();
  for (let k = 0; k < 40 && seen.size < 3; k++) {
    const ex = GEN[g](lv, { i: k, bag });
    const key = (bag.last && Object.values(bag.last).join()) || '';
    if (seen.has(key)) continue; seen.add(key);
    const strip = s => String(s ?? '').replace(/<svg[\s\S]*?<\/svg>/g, '[ציור]');
    console.log(`--- ${g} L${lv} [${key}] ${ex.kind}`);
    console.log('Q: ' + strip(ex.prompt).replace(/\n/g, ' ⏎ ') + (ex.label ? `  [${ex.label}]` : '') + (ex.suffix ? ` (${ex.suffix})` : '') + (ex.visual ? ' +ציור' : ''));
    if (ex.choices) console.log('C: ' + ex.choices.map((c, i) => (i === ex.correct ? '✓' : '') + c).join(' | '));
    else console.log('A: ' + ex.answer.toText());
    console.log('H: ' + ex.hints.join(' || '));
    console.log('S: ' + ex.solution.map(s => s.m ? `[${s.m}]` : s.svg ? '[ציור]' : (s.t || s.ok)).join(' ⟩ '));
  }
}
