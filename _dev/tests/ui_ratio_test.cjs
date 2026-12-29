// בדיקת מסכים ליחידה "יחס וקנה מידה": כל מה שב־lib_ui.cjs, ועוד התיבות של יחס (□ : □): הסדר על המסך, הקלדה של נקודתיים, יחס שווה, יחס שלא צומצם
// ויחס הפוך. גם יחס של שלושה מספרים, קנה מידה עם מספרים גדולים (50,000), שבר, טבלה עם מספרים עשרוניים, ותשובות שהן ציורים.
const { runUnitUI } = require('./lib_ui.cjs');
const V = 'Z9vPL2GC2b8';
runUnitUI({
  id: 'ratio-1', title: 'יחס וקנה מידה', steps: 12, final: 12, tips: ['#fractions-1', '#decimals'],
  video: { 1: [V, '1:27'], 2: [V, '1:18'], 3: [V, '0:39'], 4: ['6FJhI1MRI70', '1:27'], 5: [V, '4:20'], 6: [V, '2:44'], 7: [V, '3:10'], 9: ['LI5tQpYizDw', '3:22'] },
  extra: async ({ page, fillBoxes, fb, good, findQ, cut, err, OUT }) => {
    const shot = async n => (await page.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = () => page.click('[data-a="check"]');
    const says = async (re, why) => { if (!re.test(await fb())) err(`${why}: ${await fb()}`); };
    const passes = async why => { if (!(await good())) err(`${why}: ${await fb()}`); };
    const asks = async (re, why) => { if (!(await page.$('.fb.info')) || !re.test(await fb())) err(`${why}: ${await fb()}`); }; // רק בקשה, לא טעות
    const cells = () => page.$$eval('.qcard input.cell', l => l.map(x => { const r = x.getBoundingClientRect(); return { v: x.value, left: r.left, top: r.top, w: r.width, fits: x.scrollWidth <= x.clientWidth + 1 }; }));
    const type = async s => { await page.click('.qcard input.cell'); await page.keyboard.type(s); };

    // שתי תיבות: המספר הראשון משמאל, ונקודתיים ביניהן. אפשר לכתוב "8:6" ברצף
    let i = await findQ(1, q => q.layout === 'ratio' && !q.visual && q.boxes[0] !== q.boxes[1]);
    let c = await cells();
    if (c.length !== 2 || c[0].left > c[1].left || Math.abs(c[0].top - c[1].top) > 2) err('the two boxes of a ratio: ' + JSON.stringify(c));
    if (!/היחס:\s*:/.test((await page.textContent('.ans-row')).replace(/\s+/g, ' '))) err('the label of a ratio: ' + await page.textContent('.ans-row'));
    await check(); await asks(/כתבו מספר בשתי התיבות/, 'empty boxes');
    await fillBoxes(page, i.boxes.slice().reverse()); await check(); await says(/הסדר התהפך: המספר הראשון הוא של/, 'a reversed ratio'); await shot('01-reversed');
    if ((await page.$$('.cell.bad')).length !== 2) err('both numbers of a reversed ratio should be marked');
    await fillBoxes(page, ['', '']); await type(i.boxes.join(':'));
    if ((await cells()).map(x => x.v).join() !== i.boxes.join()) err('typing 8:6 in the first box: ' + JSON.stringify((await cells()).map(x => x.v)));
    await check(); await passes('a ratio rejected');
    // יחס שווה: כשלא ביקשו לצמצם הוא נכון, וכשביקשו מקבלים בקשה לצמצם
    i = await findQ(1, q => q.layout === 'ratio' && !q.visual);
    await fillBoxes(page, i.boxes.map(v => String(2 * v))); await check(); await passes('an equal ratio rejected');
    i = await findQ(2, q => q.layout === 'ratio' && /^צמצמו/.test(q.prompt));
    await fillBoxes(page, i.boxes.map(v => String(2 * v))); await check(); await asks(/אפשר לצמצם אותו עוד/, 'a ratio that is not reduced'); await shot('02-not-reduced');
    await fillBoxes(page, i.boxes); await check(); await passes('a reduced ratio rejected');
    // שלושה מספרים
    i = await findQ(6, q => q.layout === 'ratio' && q.boxes.length === 3 && q.visual);
    if ((c = await cells()).length !== 3 || !(c[0].left < c[1].left && c[1].left < c[2].left)) err('three boxes: ' + JSON.stringify(c));
    await fillBoxes(page, [i.boxes[1], i.boxes[0], i.boxes[2]]); await check(); await says(/הסדר לא/, 'three numbers in another order'); await shot('06-three');
    await type(''); await fillBoxes(page, ['', '', '']); await type(i.boxes.join(' : ')); await check(); await passes('three numbers rejected');
    // קנה מידה: התיבות רחבות, ואפשר לכתוב 50000 או 50,000. בלי לעבור לאותה יחידה מקבלים הסבר
    for (const comma of [false, true]) {
      i = await findQ(12, q => q.layout === 'ratio' && /במפה/.test(q.prompt) && q.boxes[1].length >= 6);
      if (!/קנה המידה:/.test(await page.textContent('.ans-row'))) err('the label of a scale');
      if (!comma) { await fillBoxes(page, i.known[0].vals); await check(); await says(/לא באותה יחידה/, 'a scale without the same unit'); await shot('12-units'); }
      await fillBoxes(page, [i.boxes[0], comma ? i.boxes[1].replace(/\B(?=(\d{3})+$)/g, ',') : i.boxes[1]]);
      if ((await cells()).some(x => !x.fits)) err('a big number does not fit in its box');
      await check(); await passes('a scale rejected'); await shot('12-scale');
    }
    // הפתרון כותב מספר גדול עם פסיק, ומספר עשרוני עם נקודה
    i = await findQ(12, q => q.layout === 'ratio' && /במפה/.test(q.prompt)); await fillBoxes(page, ['7', '7']); await check(); await page.click('[data-a="show"]');
    if (!/^\d{1,3}(,\d{3})+$/.test((await cells())[1].v)) err('the solution of a scale: ' + (await cells())[1].v);
    i = await findQ(11, q => q.layout === 'table' && q.boxes.some(v => v.includes('/'))); await fillBoxes(page, ['77', '77']); await check(); await page.click('[data-a="show"]');
    if ((await cells()).some(x => /\//.test(x.v))) err('a fraction in a table of lengths: ' + JSON.stringify(await cells())); await shot('11-table');
    i = await findQ(9, q => q.kind !== 'choice' && !q.layout && /\.\d/.test(q.ans)); await page.fill('input.ans', i.ans); await check(); await passes('a decimal length rejected');
    const keys = await page.$$eval('.key', l => l.map(k => k.dataset.k)); if (!keys.includes('.')) err('no key for the decimal point: ' + keys);
    // איזה חלק מהכול: כותבים שבר. שבר שלא צומצם מקבל רק הצעה
    i = await findQ(3, q => /כתבו שבר/.test(q.prompt)); await page.fill('input.ans', i.known[0].v); await check(); await says(/במכנה/, 'a part of the other kind'); await shot('03-part');
    await page.fill('input.ans', i.ans); await check(); await passes('a part of the whole rejected');
    // ציורים לבחירה, הפס, ומחיר
    i = await findQ(1, q => q.pics); if ((await page.$$('.choices.pics svg')).length !== i.n) err('picture choices');
    await page.click(`.choice[data-k="${i.correct}"]`); await check(); await passes('picture choice rejected'); await shot('01-pictures');
    i = await findQ(5, q => q.visual); if ((c = await cut(page)).length) err('text outside the bar: ' + c.join(', ')); await page.fill('input.ans', i.ans); await check(); await passes('a part of the bar rejected'); await shot('05-bar');
    i = await findQ(8, q => /\.\d\d$/.test(q.ans || '')); await page.fill('input.ans', i.ans.replace(/0$/, '')); await check(); await passes('4.5 instead of 4.50 rejected'); await shot('08-price');
    // מפה עם סרגל, תוכנית על משבצות, וזוג ציורים
    for (const [step, re, name] of [[11, 'שני הכפרים במציאות', 'ruler'], [11, 'הצלע של כל משבצת', 'plan'], [12, 'בציור הוא', 'pair']]) {
      i = await findQ(step, `q => q.visual && q.prompt.includes('${re}')`);
      if ((c = await cut(page)).length) err(`text outside the picture "${name}": ${c.join(', ')}`);
      await shot(`${step}-${name}`);
    }
  },
});
