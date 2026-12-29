// בדיקת מסכים ליחידה "שתי משוואות עם שני נעלמים": כל מה שב־lib_ui.cjs, ועוד שתי התיבות של x ושל y (זוג שמתאים רק למשוואה אחת, זוג הפוך, הזוג הנכון),
// סימון של נקודת המפגש, ציור של ישר, ביטוי אחרי "x =", טבלה, k, תשובות שהן שתי משוואות, וסיפורים.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'systems-1', title: 'שתי משוואות עם שני נעלמים', steps: 8, tips: ['#equations-1', '#linear-1'],
  video: { 1: ['pV70m-pZanU', '1:29'], 2: ['pcaSgNciz9w', '3:35'], 3: ['FNMEFZpnjd4', '4:06'], 4: ['86PV8zbReY8', '3:19'], 5: ['-tjAH9KAIV4', '5:22'], 6: ['28OjiSqEqek', '4:08'], 7: ['YVwBiArFR_c', '1:12'], 8: ['3sZDVSwRiiA', '5:27'] },
  extra: async ({ page, mark, marked, fillBoxes, fb, good, findQ, cut, err, OUT }) => {
    const shot = async n => (await page.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = () => page.click('[data-a="check"]');
    const says = async (re, why) => { if (!re.test(await fb())) err(`${why}: ${await fb()}`); };
    const passes = async why => { if (!(await good())) err(`${why}: ${await fb()}`); };
    const num = s => (s === '' ? 1 : s === '-' ? -1 : +s);
    // פותרים מערכת: זוג שמתאים רק למשוואה הראשונה, רק לשנייה, זוג הפוך, ובסוף הזוג הנכון
    let i = await findQ(5, q => q.layout === 'eqs' && /^פתרו/.test(q.prompt) && (q.prompt.match(/\$-?\d*x [+-] \d*y = -?\d+\$/g) || []).length === 2 && q.boxes[0] !== '-' + q.boxes[1]);
    const E = [...i.prompt.matchAll(/\$(-?\d*)x ([+-]) (\d*)y = -?\d+\$/g)].map(m => [num(m[1]), num(m[2] === '-' ? '-' + m[3] : m[3])]), [x, y] = i.boxes.map(Number);
    const labels = await page.$$eval('.qcard input.cell', l => l.map(b => [b.getBoundingClientRect().left, b.getBoundingClientRect().top])), text = (await page.textContent('.qcard')).replace(/\s+/g, ' ');
    if (labels.length !== 2 || !/x\s*=/.test(text) || !/y\s*=/.test(text) || labels[0][0] > labels[1][0]) err('the two boxes: ' + JSON.stringify(labels));
    for (const k of [0, 1]) {
      const [p, q] = E[k], t = x + q === y && y - p === x ? 2 : 1; // אם יצא במקרה הזוג ההפוך (y, x), לוקחים זוג אחר. על זוג הפוך יש הסבר משלו
      await fillBoxes(page, [x + t * q, y - t * p].map(String)); await check();
      await says(k ? /מתאים למשוואה השנייה, אבל לא לראשונה/ : /מתאים למשוואה הראשונה, אבל לא לשנייה/, `a pair that fits only equation ${k + 1}`);
      if (!k) await shot('05-one-equation');
    }
    if (x !== y) { await fillBoxes(page, [y, x].map(String)); await check(); await says(/החלפתם בין x ל־y/, 'a swapped pair'); }
    await fillBoxes(page, i.boxes); await check(); await passes('the solution rejected');
    await shot('05-solved');
    // סימון הנקודה שמתאימה לשתי המשוואות
    i = await findQ(2, q => q.grid && q.grid.mode === 'point' && /^סמנו את הנקודה שמתאימה/.test(q.prompt));
    const p = i.grid.pts[0], on = await page.evaluate(() => { const { grid, answer } = window.__ex, l = grid.view.lines[0], v = grid.view; for (let a = v.x[0]; a <= v.x[1]; a++) { const b = l.m * a + l.b; if (Number.isInteger(b) && b >= v.y[0] && b <= v.y[1] && !answer.has([a, b]) && !answer.has([b, a])) return [a, b]; } return null; });
    if (on) { await mark(page, [on]); await check(); await says(/נמצאת על ישר א, אבל לא על ישר ב/, 'a point on one line'); await shot('02-one-line'); }
    await mark(page, [p]); await check(); await passes('the meeting point rejected');
    if ((await marked(page)).join() !== p.join()) err('the marked point: ' + await marked(page));
    // ציור של הישר השני, כשהישר הראשון כבר מצויר
    i = await findQ(2, q => q.grid && q.grid.mode === 'line');
    await mark(page, i.grid.pts); await check(); await passes('the second line rejected');
    if ((await page.$$('.grid-box .pl-line')).length !== 2) err('both lines should be in the picture');
    await shot('02-second-line');
    // ציורים לבחירה, ומערכת צירים ריקה
    i = await findQ(2, q => q.pics);
    if ((await page.$$('.choices.pics svg')).length !== i.n) err('picture choices');
    await page.click(`.choice[data-k="${i.correct}"]`); await check(); await passes('picture choice rejected');
    await shot('02-pictures');
    i = await findQ(2, q => q.grid && /כדאי לצייר/.test(q.prompt));
    if (await page.$('.grid-box .pl-line')) err('the lines are already drawn');
    await mark(page, i.grid.pts); await check(); await passes('the meeting point rejected in an empty picture');
    // מבודדים אות: כותבים את כל המשוואה, גם בסדר הפוך. סימן שגוי מקבל הסבר
    for (const v of ['x', 'y']) {
      i = await findQ(4, v === 'x' ? q => q.expr && /בודדו את \$x\$/.test(q.prompt) && /^\d+y \+ \d+$/.test(q.ans) : q => q.expr && /בודדו את \$y\$/.test(q.prompt) && /^\d+x \+ \d+$/.test(q.ans));
      const [, a, b] = i.ans.match(/^(\d+)[xy] \+ (\d+)$/), u = v === 'x' ? 'y' : 'x';
      await page.fill('input.ans', `-${a}${u} + ${b}`); await check(); await says(/הסימן/, 'a wrong sign');
      await page.fill('input.ans', `${v} = ${b} + ${a}${u}`); await check(); await passes(`"${v} = " rejected`);
      const keys = await page.$$eval('.key', l => l.map(k => k.dataset.k)); if (!keys.includes(u) || keys.includes(v)) err(`the letter keys: ${keys}`);
      await shot(`04-alone-${v}`);
    }
    // טבלה, מספר חסר, הערך של k
    i = await findQ(1, q => q.layout === 'table'); await fillBoxes(page, i.boxes); await check(); await passes('table rejected'); await shot('01-table');
    i = await findQ(1, q => /הערך של \$k\$/.test(q.prompt)); await page.fill('input.ans', i.ans); await check(); await passes('k rejected'); await shot('01-k');
    i = await findQ(7, q => /הערך של \$k\$/.test(q.prompt) && /אינסוף/.test(q.prompt)); await page.fill('input.ans', i.known[0].v); await check(); if (await good()) err('a wrong k accepted'); await page.fill('input.ans', i.ans); await check(); await passes('k rejected');
    // חישוב עם מספרי שורות: המספרים בצד, והחישוב בדיוק במרכז (לבקשת ליה)
    await findQ(3, q => /באיזו שורה/.test(q.prompt)); await shot('03-lines');
    const gaps = await page.$$eval('.ln', l => l.map(e => { const [r, n, m] = [e, e.querySelector('.ln-n'), e.querySelector('.m')].map(x => x.getBoundingClientRect()); return [n.left - m.right, Math.abs(m.left + m.right - r.left - r.right) / 2]; }));
    if (gaps.length !== 4 || gaps.some(([d, off]) => d < 24 || off > 2)) err('the numbers of the lines: ' + JSON.stringify(gaps));
    // תשובות שהן שתי משוואות: כל משוואה בשורה משלה
    i = await findQ(8, q => q.kind === 'choice' && /אילו שתי משוואות/.test(q.prompt));
    const rows = await page.$$eval('.choices .choice', l => l.map(c => c.querySelectorAll('br').length)); if (rows.some(n => n !== 1) || rows.length !== i.n) err('two equations in a choice: ' + rows);
    await page.click(`.choice[data-k="${i.correct}"]`); await check(); await passes('two equations rejected'); await shot('08-two-equations');
    // סיפור עם שאלה על מספר אחד: המספר השני מקבל הסבר
    i = await findQ(8, q => q.kind !== 'choice' && !q.boxes && /₪/.test(q.prompt));
    await page.fill('input.ans', i.known[0].v); await check(); await says(/אבל השאלה היא על/, 'the other number'); await shot('08-other-number');
    await page.fill('input.ans', i.ans); await check(); await passes('the number rejected');
    // הציורים בפתרונות: הצבה, ומשוואות זו מתחת לזו
    for (const [step, name] of [[3, 'substitution'], [6, 'columns']]) {
      i = await findQ(step, step === 3 ? q => / מציבים את .* במקום /.test(q.prompt) : q => q.layout === 'eqs');
      if (step === 3) await page.click(`.choice[data-k="${(i.correct + 1) % i.n}"]`); else await fillBoxes(page, ['77', '77']);
      await check(); await page.click('[data-a="show"]'); await page.waitForSelector('.sol:not([hidden]) svg');
      const c = await cut(page); if (c.length) err(`text outside the ${name} picture: ${c.join(', ')}`);
      await shot(`0${step}-${name}`);
    }
  },
});
