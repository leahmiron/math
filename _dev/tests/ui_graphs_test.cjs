// בדיקת מסכים ליחידה "מערכת צירים וגרפים": כל מה שב־lib_ui.cjs, ועוד סימון נקודות (עכבר, מקלדת, ניקוי, לחיצה שנייה, נקודה שגויה), כמה תיבות ביחד, מקש המינוס, וציורים לבחירה.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'graphs-1', title: 'מערכת צירים וגרפים', steps: 7, tips: ['#negatives-1', '#expressions-1'],
  video: { 2: ['jBpz33orhIU', '2:08'], 5: ['OBAyK8e2GgY', '7:08'], 6: ['CqcWpc45ggY', '3:01'], 7: ['nVqJwFj-H_Q', '4:40'] },
  extra: async ({ page, info, mark, marked, fillBoxes, fb, good, findQ, err, OUT }) => {
    const shot = async n => (await page.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = () => page.click('[data-a="check"]');
    const only = async (want, why) => { const m = (await marked(page)).join(' '); if (m !== want.map(p => p.join()).sort().join(' ')) err(`${why}: marked ${m}`); };
    // נקודה אחת: בלי סימון יש רק בקשה, לחיצה חדשה מזיזה את הנקודה, וטעות נפוצה מקבלת הסבר
    let i = await findQ(1, x => x.grid && /^סמנו/.test(x.prompt) && Math.max(...x.grid.pts[0]) < 8); // גם הנקודה ההפוכה בתוך הציור
    const [[x, y]] = i.grid.pts;
    await check();
    if (!(await page.$('.fb.info')) || !/לחצו על מערכת הצירים/.test(await fb())) err('nothing marked: ' + await fb());
    await mark(page, [[y, x]]); await only([[y, x]], 'first click');
    await check();
    if (!(await page.$('.fb.bad')) || !/הסדר התהפך/.test(await fb()) || !(await page.$('.grid-box .pl-pt.bad'))) err('swapped point: ' + await fb());
    await shot('05-swapped');
    await mark(page, [[x, y]]); await only([[x, y]], 'a new click moves the point');
    await check();
    if (!(await good())) err('marked point rejected: ' + await fb());
    await mark(page, [[y, x]]); await only([[x, y]], 'a click after the answer changes the point');
    // במקלדת: חצים, ו־Enter בודק
    i = await findQ(2, q => q.grid && /^סמנו/.test(q.prompt));
    const [[a, b]] = i.grid.pts;
    await page.focus('.grid-box');
    for (let k = 0; k < Math.abs(a); k++) await page.keyboard.press(a > 0 ? 'ArrowRight' : 'ArrowLeft');
    for (let k = 0; k < Math.abs(b); k++) await page.keyboard.press(b > 0 ? 'ArrowUp' : 'ArrowDown');
    await only([[a, b]], 'keyboard');
    if (!(await page.textContent('.grid-ans .sr')).includes(`(${a}, ${b})`)) err('screen reader text: ' + await page.textContent('.grid-ans .sr'));
    await page.keyboard.press('Enter');
    if (!(await good())) err('keyboard point rejected: ' + await fb());
    // כמה נקודות: חסרות נקודות, לחיצה שנייה מוחקת, ניקוי, ונקודה שגויה אחת
    i = await findQ(6, q => q.grid && q.grid.pts.length === 4);
    const pts = i.grid.pts;
    await mark(page, pts.slice(0, 3)); await check();
    if (!(await page.$('.fb.info')) || !/רק 3/.test(await fb())) err('three of four points: ' + await fb());
    await mark(page, [pts[0]]); await only(pts.slice(1, 3), 'a second click removes');
    await page.click('[data-clear]'); await only([], 'clear');
    const off = [pts[3][0], pts[3][1] + (pts[3][1] > 8 ? -1 : 1)];
    await mark(page, [...pts.slice(0, 3), off]);
    await mark(page, [pts[3]]); await only([...pts.slice(0, 3), off], 'a fifth point');
    if (!/כבר סימנתם 4/.test(await page.textContent('.grid-status'))) err('a fifth point: ' + await page.textContent('.grid-status'));
    await check();
    if (!(await page.$('.fb.bad')) || !/נקודה אחת לא במקום/.test(await fb()) || (await page.$$('.grid-box .pl-pt.bad')).length !== 1) err('one wrong point: ' + await fb());
    await shot('06-one-wrong');
    await mark(page, [off, pts[3]]); await check();
    if (!(await good())) err('four points rejected: ' + await fb());
    if (await page.isVisible('.grid-bar')) err('the clear button stays after the answer');
    await shot('06-points-done');
    // שתי תיבות: Enter עובר לתיבה הבאה, מקש המינוס, תיבה ריקה, סדר הפוך ותיבה שגויה אחת
    i = await findQ(2, q => q.layout === 'point' && q.boxes[0].startsWith('-') && !q.boxes[1].startsWith('-') && q.boxes[1] !== '0' && /^מהן הקואורדינטות/.test(q.prompt));
    const cells = await page.$$('input.cell');
    await cells[0].click(); await page.click('.key[data-k="-"]'); await page.keyboard.type(i.boxes[0].slice(1));
    if ((await cells[0].inputValue()) !== i.boxes[0]) err('minus key: ' + await cells[0].inputValue());
    await check();
    if (!(await page.$('.fb.info')) || !/בשתי התיבות/.test(await fb())) err('an empty box: ' + await fb());
    await cells[0].click(); await page.keyboard.press('Enter'); await page.keyboard.type(i.boxes[1]);
    if ((await cells[1].inputValue()) !== i.boxes[1]) err('Enter does not move to the next box');
    await fillBoxes(page, [i.boxes[1], i.boxes[0]]); await check();
    if (!(await page.$('.fb.bad')) || !/הסדר התהפך/.test(await fb())) err('swapped boxes: ' + await fb());
    await fillBoxes(page, [i.boxes[0], '9']); await check();
    if ((await page.$$('input.cell.bad')).length !== 1 || !/קואורדינטת ה־x נכונה/.test(await fb())) err('one wrong box: ' + await fb());
    await shot('07-one-box-wrong');
    await fillBoxes(page, i.boxes); await page.keyboard.press('Enter');
    if (!(await good())) err('boxes rejected: ' + await fb());
    // טבלה
    i = await findQ(5, q => q.layout === 'table' && q.boxes.length === 3);
    await fillBoxes(page, [i.boxes[0], '888', i.boxes[2]]); await check();
    if ((await page.$$('input.cell.bad')).length !== 1 || !/מספר אחד לא נכון/.test(await fb())) err('one wrong cell: ' + await fb());
    await shot('07-table');
    await fillBoxes(page, i.boxes); await check();
    if (!(await good())) err('table rejected: ' + await fb());
    // משוואה: אפשר לכתוב גם את ה־y
    i = await findQ(5, q => q.expr);
    await page.fill('input.ans', 'y = ' + i.ans); await check();
    if (!(await good())) err('a full equation rejected: ' + await fb());
    // ציורים לבחירה
    for (const [step, name] of [[4, 'story'], [6, 'lines'], [7, 'shapes']]) {
      i = await findQ(step, q => q.pics);
      const n = (await page.$$('.choices.pics svg')).length;
      if (n !== i.n || n < 3) err(`picture choices in step ${step}: ${n}`);
      await page.click(`.choice[data-k="${i.correct}"]`); await check();
      if (!(await good())) err(`picture choice rejected in step ${step}`);
      await shot('08-pictures-' + name);
    }
  },
});
