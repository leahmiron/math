// בדיקת מסכים ליחידה "חזקות ושורשים": כל מה שב־lib_ui.cjs, ועוד: המעריך קטן וגבוה, הקו של השורש מכסה את כל מה שמתחתיו, תיבות של בסיס ומעריך
// (הפוכות, או חזקה אחרת ששווה לאותו מספר), "בין __ ל־__", מספר עם פסיק, מקש המינוס, שברים ומספרים עשרוניים, ומה כתוב אחרי טעויות נפוצות.
const { runUnitUI } = require('./lib_ui.cjs');
const ORDER = require('./home_titles.cjs').includes('סדר פעולות חשבון');
runUnitUI({
  id: 'powers-1', title: 'חזקות ושורשים', steps: 11, final: 11, tips: ['#negatives-1', ...(ORDER ? ['#order-1'] : [])],
  video: { 1: ['-8cB2R7cmu4', '1:44'], 2: ['5PjeE_LSzjY', '1:55'], 4: ['-8cB2R7cmu4', '2:01'], 5: ['-8cB2R7cmu4', '2:55'], 7: ['MAdxA3L1YWg', '2:17'], 8: ['pOdn3CHFczs', '1:21'], 11: ['-IenYvOpLd4', '1:37'] },
  extra: async ({ page, fillBoxes, fb, good, findQ, cut, err, OUT }) => {
    const shot = async n => (await page.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = () => page.click('[data-a="check"]'), write = async v => { await page.fill('input.ans', v); await check(); };
    const says = async (re, why, kind = 'bad') => { if (!re.test(await fb()) || !(await page.$(`.fb.${kind}`))) err(`${why}: ${await fb()}`); };
    const passes = async why => { if (!(await good())) err(`${why}: ${await fb()}`); };
    // כל חזקה ושורש על המסך: המעריך קטן וגבוה מהבסיס, והקו של השורש ארוך כמו מה שמתחתיו
    const look = async where => {
      const bad = await page.evaluate(() => {
        const out = [], R = e => e.getBoundingClientRect(), before = e => { const r = document.createRange(), t = e.previousSibling; if (!t) return null; if (t.nodeType === 3) { r.setStart(t, t.length - 1); r.setEnd(t, t.length); return r.getBoundingClientRect(); } return R(t); };
        for (const s of document.querySelectorAll('.qcard sup, .lesson-card sup')) { const a = R(s), b = before(s); if (!a.width) continue; if (!b || a.top + a.height / 2 > b.top + b.height * 0.45 || a.left < b.right - 2 || a.left > b.right + 6) out.push(`exponent ${s.parentElement.textContent}`); }
        for (const e of document.querySelectorAll('.qcard .rt, .lesson-card .rt')) { const [v, t] = [R(e.querySelector('svg')), R(e.querySelector(':scope > span'))], r = document.createRange(); if (!v.width) continue; r.selectNodeContents(e.querySelector(':scope > span')); const x = r.getBoundingClientRect(); if (Math.abs(v.right - t.left) > 1.5 || Math.abs(v.top - t.top) > 1.5 || x.left < t.left - 0.5 || x.right > t.right + 0.5 || v.bottom < x.bottom - 6) out.push(`root ${e.textContent}`); }
        return out;
      });
      if (bad.length) err(`${where}: ${[...new Set(bad)].slice(0, 4).join(' | ')}`);
    };
    // ההסברים: כל החזקות והשורשים
    for (const s of [1, 3, 4, 6, 8, 10, 11]) { await page.goto(`${page.url().split('#')[0]}#powers-1/step-${s}`); await page.waitForSelector('.lesson-card'); await look(`lesson ${s}`); }
    // בסיס ומעריך: התיבה השנייה קטנה וגבוהה. תיבות הפוכות, חזקה אחרת ששווה, מעריך שגוי
    let i = await findQ(2, q => q.layout === 'pow' && /^כתבו בתור חזקה/.test(q.prompt) && q.boxes.join() === '4,3');
    const [A, B] = await page.$$eval('.qcard input.cell', l => l.map(b => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; }));
    if (!(B.l >= A.r - 1 && B.l < A.r + 14 && B.b < A.b - 8 && B.w < A.w)) err('the boxes of a power: ' + JSON.stringify([A, B]));
    if ((await page.$$('.qcard .key')).length) err('keys are not needed for a power');
    await fillBoxes(page, ['3', '4']); await check(); await says(/הסדר התהפך/, 'swapped boxes'); await shot('02-swapped');
    await fillBoxes(page, ['2', '6']); await check(); await says(/נכון ש־.*שווה לכפל הזה/, 'an equal power', 'info'); await shot('02-equal-power');
    if (!(await page.$('.fb sup'))) err('a power inside the feedback');
    await fillBoxes(page, ['4', '4']); await check(); await says(/הבסיס נכון/, 'a wrong exponent');
    await fillBoxes(page, ['4', '3']); await check(); await passes('the power rejected');
    // מספר גדול: עם פסיק ובלי פסיק, והפתרון עם פסיק
    for (const v of ['100,000', '100000']) { await findQ(4, q => q.known.length && q.ans === '100,000' && /^חשבו/.test(q.prompt)); await write(v); await passes(`${v} rejected`); }
    await findQ(4, q => q.ans === '100,000' && /^חשבו/.test(q.prompt)); await write('50'); await says(/כפלתם 10 ב־5/, '10 times 5'); await page.click('[data-a="show"]'); if ((await page.inputValue('input.ans')) !== '100,000') err('the solution without a comma'); await shot('04-ten');
    await findQ(4, q => q.ans === '1,000,000' && /^חשבו/.test(q.prompt)); await page.fill('input.ans', '1,000,000'); if (await page.$eval('input.ans', b => b.scrollWidth > b.clientWidth + 1)) err('a million does not fit in the box'); await check(); await passes('a million rejected');
    i = await findQ(4, q => /בסולם/.test(q.prompt)); await write(i.known[i.known.length - 1].v.replace(/^-.*/, '7')); if (await good()) err('a wrong step accepted'); await write(i.ans); await passes('ladder rejected'); await look('ladder'); await shot('04-ladder');
    // בסיס שלילי: מקש המינוס, וסימן שגוי
    i = await findQ(5, q => /^-\d+$/.test(q.ans) && /^חשבו/.test(q.prompt));
    await write(i.ans.slice(1)); await says(/המספר נכון, אבל הסימן לא/, 'a wrong sign'); await look('negative base'); await shot('05-sign');
    await page.fill('input.ans', ''); await page.click('.key[data-k="-"]'); await page.type('input.ans', i.ans.slice(1)); await check(); await passes('the minus key');
    await findQ(5, q => /לכמה מהחזקות/.test(q.prompt)); await look('four powers'); await shot('05-count');
    // מינוס וסוגריים
    i = await findQ(6, q => q.label === '-3^2 ='); await write('9'); await says(/בלי סוגריים, המעריך שייך רק ל־3/, '-3^2 = 9'); await page.click('[data-a="show"]'); await look('-3^2'); await shot('06-solution');
    // סדר הפעולות: תרגיל עם קו שבר, וחישוב של כמה שורות
    i = await findQ(7, q => /\{\d+\^2 [-+] \d+\/\d+\}/.test(q.label)); await look('a power above a fraction bar'); await write('777'); await page.click('[data-a="show"]'); await look('fraction bar solution'); await shot('07-fraction');
    i = await findQ(7, q => q.visual && /האם יש בחישוב/.test(q.prompt)); await look('numbered lines'); await page.click(`.choice[data-k="${(i.correct + 1) % i.n}"]`); await check(); await page.click('[data-a="show"]'); await look('numbered lines, solution'); await shot('07-lines');
    // שורש: חצי, והמספר השלילי
    i = await findQ(8, q => q.ans === '8' && /^חשבו/.test(q.prompt)); await look('root'); await write('32'); await says(/שורש הוא לא חצי/, 'half'); await write('-8'); await says(/שאינו שלילי/, 'the negative root'); await shot('08-root'); await write('8'); await passes('root rejected');
    await findQ(8, q => q.ans === '1,000' && /^חשבו/.test(q.prompt)); await look('a big root'); await write('1000'); await passes('1000 rejected'); await shot('08-million');
    // בין שני מספרים: הקטן מימין, אחרי "בין"
    i = await findQ(9, q => q.layout === 'words' && /√20\$/.test(q.prompt));
    const W = await page.$$eval('.qcard input.cell, .qcard .nbox .lab', l => l.map(e => [e.className.includes('lab') ? e.textContent : 'box', Math.round(e.getBoundingClientRect().left)]));
    if (W.map(w => w[0]).join() !== 'בין,box,ל־,box' || W.some((w, k) => k && w[1] >= W[k - 1][1])) err('the words between the boxes: ' + JSON.stringify(W));
    await fillBoxes(page, ['5', '4']); await check(); await says(/כתבו קודם את הקטן/, 'swapped', 'info');
    await fillBoxes(page, ['3', '6']); await check(); await says(/שבאים זה אחרי זה/, 'too wide', 'info');
    await fillBoxes(page, ['16', '25']); await check(); await says(/אלה הריבועים/, 'the squares'); await shot('09-squares');
    await fillBoxes(page, ['4', '5']); await check(); await passes('4 and 5 rejected');
    i = await findQ(9, q => /איזו נקודה/.test(q.prompt)); await page.click(`.choice[data-k="${i.correct}"]`); await check(); await passes('the point rejected'); await shot('09-line');
    // תרגיל שלם מתחת לשורש: הקו מעל הכול
    await findQ(10, q => /^√\((9 \+ 16|16 \+ 9)\) =$/.test(q.label)); await look('a long root'); await write('7'); await says(/מכל מספר בנפרד/, '3 + 4'); await page.click('[data-a="show"]'); await look('a long root, solution'); await shot('10-under');
    i = await findQ(10, q => /^√\(\d\^2 \+ \d\^2\) =$/.test(q.label)); await look('squares under a root'); await write(i.label.match(/\d(?=\^)/g).reduce((a, b) => a + +b, 0) + ''); await says(/אי אפשר לבטל את הריבועים/, 'the root of two squares');
    i = await findQ(10, q => q.visual && /האם יש בחישוב/.test(q.prompt)); await look('numbered roots'); await shot('10-lines');
    // שברים: שבר לא מצומצם, שבר עשרוני, ושבר רגיל במקום מספר עשרוני
    i = await findQ(11, q => q.ans === '1/4' && /^חשבו/.test(q.prompt) && /√/.test(q.prompt)); await look('root of a fraction'); await write('2/8'); if (await page.$('.fb.bad')) err('2/8 marked as a mistake: ' + await fb()); await shot('11-nudge');
    i = await findQ(11, q => /^חשבו:\n\$0\.\d\^2\$/.test(q.prompt)); await look('decimal'); await write(i.known[0].v); await shot('11-decimal'); await write(i.ans); await passes('decimal rejected');
    i = await findQ(11, q => q.ans === '0.5' && /√0\.25/.test(q.prompt)); await write('1/2'); if (await good()) err('1/2 accepted where a decimal is asked'); if (await page.$('.fb.bad')) err('1/2 marked as a mistake: ' + await fb()); await write('.5'); await shot('11-half');
    i = await findQ(11, q => q.visual); await look('painted fraction'); await write(i.ans); await passes('painted fraction rejected'); if ((await cut(page)).length) err('text outside the painted square: ' + (await cut(page)).join()); await shot('11-painted');
    for (const d of [2, 3, 4, 5, 10]) { await findQ(11, `q => q.visual && q.ans === '1/${d * d}'`); if ((await cut(page)).length) err(`text outside the painted square 1/${d}: ${(await cut(page)).join()}`); if (d === 10) await shot('11-painted-10'); }
    for (const [n, q] of [['11-hole', q => /\?/.test(q.prompt) && /\(\{/.test(q.prompt)], ['11-choices', q => /לאיזה תרגיל/.test(q.prompt)], ['11-cube', q => /\)\^3/.test(q.prompt)]]) { await findQ(11, q); await look(n); await shot(n); }
  },
});
