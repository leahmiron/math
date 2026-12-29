// בדיקת מסכים ליחידה "הפונקציה הקווית": כל מה שב־lib_ui.cjs, ועוד ציור של ישר לפי שתי נקודות (נכון, אנכי, שיפוע שגוי), שיפוע שהוא שבר, כתיבת משוואה, טבלה וציורים לבחירה.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'linear-1', title: 'הפונקציה הקווית', steps: 9, tips: ['#graphs-1', '#equations-1'],
  video: { 1: ['JSuw0pTIzt4', '4:01'], 2: ['_WHNWVQIkHE', '2:21'], 3: ['GHOUVigW1lY', '3:21'], 4: ['MfvDDCZu6w4', '1:31'], 5: ['MfvDDCZu6w4', '1:29'], 6: ['_MzlWbvfcgk', '3:38'], 7: ['WLfIIS0NliE', '1:03'], 8: ['_G0e-Vjj01w', '3:48'], 9: ['CqcWpc45ggY', '2:29'] },
  extra: async ({ page, mark, fillBoxes, fb, good, findQ, err, OUT }) => {
    const shot = async n => (await page.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = () => page.click('[data-a="check"]');
    const says = async (re, why) => { if (!re.test(await fb())) err(`${why}: ${await fb()}`); };
    // מציירים ישר לפי משוואה: נקודה אחת, ישר אנכי, ישר עם שיפוע שגוי, ושתי נקודות אחרות של הישר הנכון
    let i = await findQ(5, q => q.grid && q.grid.mode === 'line' && /^ציירו/.test(q.prompt) && /y = -?\d*x [+-]/.test(q.prompt));
    const [, k, op, c] = i.prompt.match(/y = (-?\d*)x ([+-]) (\d+)/), m = k === '' ? 1 : k === '-' ? -1 : +k, b = op === '-' ? -c : +c, on = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(x => [x, m * x + b]).filter(([, y]) => Math.abs(y) <= 6);
    await mark(page, [on[0]]); await check();
    if (!(await page.$('.fb.info'))) err('one point is enough for a line: ' + await fb());
    await page.click('[data-clear]');
    await mark(page, [[0, b], [0, b > 0 ? b - 1 : b + 1]]); await check(); await says(/אנכי/, 'a vertical line');
    if (!(await page.$('.grid-box .pl-line'))) err('the line of the child is not drawn');
    await shot('05-vertical');
    await page.click('[data-clear]');
    await mark(page, [[0, b], [1, b > 0 ? b - Math.abs(m) - 1 : b + Math.abs(m) + 1]]); await check(); await says(/השיפוע שלו לא נכון|במקום ל/, 'a wrong slope');
    await page.click('[data-clear]');
    await mark(page, [on[0], on[on.length - 1]]); await check();
    if (!(await good())) err('two other points of the line rejected: ' + await fb());
    await shot('05-line');
    // שיפוע שהוא שבר: מקש "/" ומקש המינוס
    i = await findQ(2, q => q.kind !== 'choice' && !q.grid && !q.boxes && /^-\d+\/\d+$/.test(q.ans || ''));
    await page.click('input.ans'); await page.click('.key[data-k="-"]'); await page.keyboard.type(i.ans.slice(1, i.ans.indexOf('/'))); await page.click('.key[data-k="/"]'); await page.keyboard.type(i.ans.slice(i.ans.indexOf('/') + 1));
    if ((await page.inputValue('input.ans')) !== i.ans) err('fraction keys: ' + await page.inputValue('input.ans'));
    await check();
    if (!(await good())) err('a fraction rejected: ' + await fb());
    await shot('02-fraction');
    // כותבים משוואה: שיפוע שגוי, רק המספר שבלי x, ומשוואה שלמה בסדר הפוך
    i = await findQ(6, q => q.expr && /^\d+x \+ \d+$/.test(q.ans));
    const [, a, d] = i.ans.match(/^(\d+)x \+ (\d+)$/);
    await page.fill('input.ans', `${+a + 5}x + ${d}`); await check(); await says(/שכופלים ב־x/, 'a wrong slope in an equation');
    await page.fill('input.ans', `y = ${d} + ${a}x`); await check();
    if (!(await good())) err('an equation in the other order rejected: ' + await fb());
    await shot('06-equation');
    // נקודת חיתוך: שתי תיבות, והסדר חשוב
    i = await findQ(7, q => q.layout === 'point' && /ציר ה־\$y\$/.test(q.prompt));
    await fillBoxes(page, [i.boxes[1], i.boxes[0]]); await check();
    if (!(await page.$('.fb.bad'))) err('swapped coordinates accepted');
    await fillBoxes(page, i.boxes); await check();
    if (!(await good())) err('intersection rejected: ' + await fb());
    // טבלה של שינוי
    i = await findQ(3, q => q.layout === 'table');
    await fillBoxes(page, i.boxes); await check();
    if (!(await good())) err('table rejected: ' + await fb());
    await shot('03-table');
    // ציורים לבחירה
    for (const [step, name] of [[1, 'tables'], [2, 'lines'], [4, 'lines']]) {
      i = await findQ(step, q => q.pics);
      const n = (await page.$$('.choices.pics svg, .choices.pics table')).length;
      if (n !== i.n || n < 3) err(`picture choices in step ${step}: ${n}`);
      await page.click(`.choice[data-k="${i.correct}"]`); await check();
      if (!(await good())) err(`picture choice rejected in step ${step}`);
      await shot(`0${step}-pictures-${name}`);
    }
  },
});
