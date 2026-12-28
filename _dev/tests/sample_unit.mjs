// מדפיס דוגמאות לקריאה: node sample_unit.mjs <מזהה היחידה> [מחולל] [רמה] [כמה]
import { UNITS } from '../../units.js';
const [, , id, only, lvl, n = '3'] = process.argv;
const unit = UNITS.find(u => u.id === id);
if (!unit) { console.log('היחידות: ' + UNITS.map(u => u.id).join(', ')); process.exit(1); }
const pic = s => s.replace(/<svg[^>]*aria-label="([^"]*)"[\s\S]*?<\/svg>/g, '[$1]').replace(/<\/tr>/g, ' ‖ ').replace(/<\/t[hd]>/g, ' | ').replace(/<[^>]*>/g, '');
const table = t => [t.head, ...t.rows].map(r => r.join(' | ')).join(' ‖ ');
for (const [g, fn] of Object.entries(unit.gen)) {
  if (only && only !== 'all' && only !== g) continue;
  for (const lv of lvl ? [+lvl] : [1, 2, 3]) {
    const bag = {};
    for (let i = 0; i < +n; i++) {
      const ex = fn(lv, { i, bag });
      console.log(`\n=== ${g} L${lv} ===\n${ex.prompt}${ex.visual ? '\n[ציור] ' + pic(ex.visual) : ''}`);
      if (ex.kind === 'choice') ex.choices.forEach((c, k) => console.log(`   ${k === ex.correct ? '(*)' : '( )'} ${ex.choiceSvg ? pic(c) : c}`));
      else console.log(`   ${ex.ineq ? ex.ineq.v : ex.label} ${ex.answerText || ex.answer.toText()}${ex.note ? `   [${ex.note}]` : ''}`);
      ex.hints.forEach((h, k) => console.log(`   רמז ${k + 1}: ${h.replace(/\n/g, ' ⏎ ')}`));
      console.log('   פתרון: ' + ex.solution.map(s => (s.svg ? pic(s.svg) : s.table ? `{${table(s.table)}}` : (s.t || s.m || s.ok).replace(/\n/g, ' ⏎ '))).join('  →  '));
      for (const k of ex.known || []) console.log(`   אם כתבו ${k.v.toText()}: ${k.msg}`);
    }
  }
}
