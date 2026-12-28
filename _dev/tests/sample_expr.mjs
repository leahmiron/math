// מדפיס דוגמאות לקריאה: node sample_expr.mjs [מחולל] [רמה] [כמה]
import { GEN } from '../../expressions.js';
const [, , only, lvl, n = '3'] = process.argv;
for (const [g, fn] of Object.entries(GEN)) {
  if (only && only !== g) continue;
  for (const lv of lvl ? [+lvl] : [1, 2, 3]) {
    const bag = {};
    for (let i = 0; i < +n; i++) {
      const ex = fn(lv, { i, bag });
      console.log(`\n=== ${g} L${lv} ===\n${ex.prompt}${ex.visual ? '\n[ציור] ' + (ex.visual.match(/aria-label="([^"]*)"/)?.[1] || ex.visual.replace(/<\/tr>/g, ' ‖ ').replace(/<\/t[hd]>/g, ' | ').replace(/<[^>]*>/g, '')) : ''}`);
      if (ex.kind === 'choice') ex.choices.forEach((c, k) => console.log(`   ${k === ex.correct ? '(*)' : '( )'} ${c}`));
      else console.log(`   ${ex.label} ${ex.answerText || ex.answer.toText()}${ex.expr ? `   [מקשים: ${ex.expr.vars.join(' ')}${ex.expr.parens ? ' ( )' : ''}${ex.expr.short ? ', קצר' : ''}]` : ''}`);
      ex.hints.forEach((h, k) => console.log(`   רמז ${k + 1}: ${h.replace(/\n/g, ' ⏎ ')}`));
      console.log('   פתרון: ' + ex.solution.map(s => (s.svg ? '[ציור]' : s.t || s.m || s.ok)).join('  →  '));
      for (const k of ex.known || []) console.log(`   אם כתבו ${k.v.toText()}: ${k.msg}`);
    }
  }
}
