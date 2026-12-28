import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../exercises.js', import.meta.url), 'utf8');
const { GEN } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const only = process.argv[2]; const lv = +(process.argv[3] || 0);
const plain = t => String(t).replace(/\n/g, ' / ');
for (const [name, gen] of Object.entries(GEN)) {
  if (only && name !== only) continue;
  for (const level of lv ? [lv] : [1, 2, 3]) {
    const ex = gen(level, { i: level === 1 ? 0 : 1, bag: {} });
    console.log(`\n### ${name} L${level} [${ex.kind}]`);
    console.log('Q: ' + plain(ex.prompt));
    if (ex.choices) console.log('choices: ' + ex.choices.map((c, i) => (i === ex.correct ? '*' : '') + c).join(' | '));
    else console.log('answer: ' + ex.answer.toText() + '   label: ' + ex.label + (ex.suffix ? ' ' + ex.suffix : ''));
    ex.hints.forEach((h, i) => console.log(`  hint${i + 1}: ${plain(h)}`));
    for (const s of ex.solution) {
      if (s.t) console.log('  | ' + plain(s.t));
      if (s.m) console.log('  |     ' + s.m);
      if (s.ok) console.log('  | ' + plain(s.ok));
      if (s.table) console.log('  | TABLE ' + JSON.stringify(s.table));
    }
  }
}
