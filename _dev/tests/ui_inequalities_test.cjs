// בדיקת מסכים ליחידה "אי־שוויונות": כל מה שב־lib_ui.cjs, ועוד תשובה שהיא אי־שוויון (כפתורי הסימנים, הקלדה של סימן, מקלדת עברית, תשובה לא גמורה וטעות נפוצה) ותשובות שהן ציורים.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'inequalities-1', title: 'אי־שוויונות', steps: 7, tips: ['#equations-1', '#negatives-1'],
  video: { 2: ['txsqcyRg-ls', '1:34'], 3: ['Qrzzn8Efoa0', '3:00'], 5: ['a9Lvla2U1xY', '2:36'], 6: ['EdMAlOHOWPQ', '2:40'], 7: ['Gkdhumh2P4I', '2:09'] },
  extra: async ({ page, info, fb, good, findQ, err, OUT }) => {
    const sel = () => page.$$eval('.sign.sel', els => els.map(e => e.dataset.s).join('')), shot = async n => (await page.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` });
    // בלי סימן, ובלי מספר: רק בקשה, לא טעות
    let i = await findQ(3, x => x.ineq);
    await page.fill('input.ans', i.num); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.info')) || !/חסר סימן/.test(await fb())) err('no sign: ' + await fb());
    await page.click(`.sign[data-s="${i.op}"]`); await page.fill('input.ans', ''); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.info')) || !/חסר מספר/.test(await fb())) err('no number: ' + await fb());
    await shot('05-ineq-row');
    await page.fill('input.ans', i.num); await page.click('[data-a="check"]');
    if (!(await good()) || /לא נספרת/.test(await fb())) err('asking for a missing part should not count as a try: ' + await fb());
    if (await page.$('.sign:not([disabled])')) err('the signs stay active after the answer');
    // מקלידים את הסימן והאות בתיבה, גם במקלדת עברית וגם עם =
    i = await findQ(3, x => x.ineq && /[≤≥]/.test(x.op));
    await page.click('input.ans');
    await page.keyboard.type(`ס ${i.op === '≤' ? '<' : '>'}=${i.num}`);
    if ((await sel()) !== i.op || (await page.inputValue('input.ans')).trim() !== i.num) err(`typed sign: selected ${await sel()}, box ${await page.inputValue('input.ans')}`);
    await page.click('[data-a="check"]');
    if (!(await good())) err('typed inequality rejected: ' + await fb());
    // הפוך: 3 < x
    i = await findQ(3, x => x.ineq);
    await page.fill('input.ans', `${i.num} ${{ '<': '>', '>': '<', '≤': '≥', '≥': '≤' }[i.op]} x`); await page.click('[data-a="check"]');
    if (!(await good())) err('reversed inequality rejected: ' + await fb());
    // טעות נפוצה: לא הפכו את הסימן
    i = await findQ(5, x => x.ineq && /^[^{]*-\d+x/.test(x.prompt.split('$')[1]) && x.known.length > 1);
    const turned = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }[i.op];
    await page.click(`.sign[data-s="${turned}"]`); await page.fill('input.ans', i.num); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.bad')) || !/להפוך את הסימן/.test(await fb())) err('sign that was not turned: ' + await fb());
    await shot('07-known');
    await page.click('[data-a="show"]');
    if ((await sel()) !== i.op || (await page.inputValue('input.ans')) !== i.num) err('the solution did not fill the answer');
    // ארבעה ציורים לבחירה
    i = await findQ(2, x => x.pics);
    if ((await page.$$('.choices.pics svg')).length !== 4) err('picture choices');
    await shot('06-pictures');
    await page.click(`.choice[data-k="${i.correct}"]`); await page.click('[data-a="check"]');
    if (!(await good())) err('picture choice rejected');
    await shot('06-pictures-done');
  },
});
