// בדיקת מסכים ליחידה "זוויות": כל מה שב־lib_ui.cjs, ועוד הציורים של כל סוגי השאלות עם הגודל האמיתי של האותיות (אף מספר לא נוגע בקו או במספר אחר,
// ובטלפון צר הכול נשאר קריא), שני ציורים זה ליד זה, קריאה מהשורה הלא נכונה של מד־הזווית, טבלה עם שלוש תיבות, חישוב מתחת לציור, ו"x =" ליד התיבה.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'angles-1', title: 'זוויות', steps: 11, final: 12, tips: ['#equations-1'],
  video: { 1: ['XOWm034pb3c', '3:33'], 2: ['shr0TEj6STE', '3:49'], 3: ['A33VhwqNN1o', '3:12'], 4: ['K3ObhfdxCQ0', '2:56'], 5: ['K3ObhfdxCQ0', '1:32'], 7: ['oyQLyRnV4Nk', '3:25'], 8: ['asT1LJvHXkg', '3:03'], 10: ['-_2WOH80jVg', '1:34'], 11: ['w6rh4LuxpnM', '6:05'] },
  extra: async ({ page, open, fb, good, findQ, cut, overflow, pictures, err, OUT }) => {
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = (p = page) => p.click('[data-a="check"]');
    const says = async (re, why, p = page) => { if (!re.test(await fb(p))) err(`${why}: ${await fb(p)}`); };
    const passes = async (why, p = page) => { if (!(await good(p))) err(`${why}: ${await fb(p)}`); };
    const narrow = await open({ viewport: { width: 320, height: 700 } });

    // כל סוגי הציורים, במחשב ובטלפון צר
    await pictures({ file: 'angles.js', art: 'artAn', kinds: 100, least: 800 }, { page, narrow, step: 4 });

    // שתי זוויות זה ליד זה: במחשב באותה שורה, ולכל אחת כיתוב מתחתיה. בטלפון צר הן יכולות לרדת שורה, ושום דבר לא נחתך
    for (const p of [page, narrow]) {
      const i = await findQ(1, q => /^איזו זווית גדולה יותר/.test(q.prompt), p);
      const R = await p.$$eval('.qcard .an-row > div', l => l.map(e => { const [r, s, t] = [e, e.querySelector('svg'), e.querySelector('span')].map(x => x.getBoundingClientRect()); return { mid: (s.left + s.right) / 2, cap: (t.left + t.right) / 2, under: t.top - s.bottom, l: r.left, r: r.right }; }));
      if (R.length !== 2 || R.some(q => Math.abs(q.mid - q.cap) > 3 || q.under < -2 || q.l < 0 || q.r > (p === page ? 1280 : 320))) err('two angles, the captions: ' + JSON.stringify(R));
      if (p === page && Math.abs(R[0].l - R[1].l) < 50) err('two angles are not side by side');
      if (await overflow(p)) err('two angles: horizontal overflow');
      await shot(`01-two${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the bigger angle rejected', p);
    }
    // ארבעה ציורים לבחירה
    for (const p of [page, narrow]) {
      const i = await findQ(2, q => q.pics, p);
      if ((await p.$$('.choices .choice svg')).length !== 4 || (await cut(p)).length || (await overflow(p))) err('four pictures to choose from');
      await shot(`02-pictures${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right picture rejected', p);
    }
    // מד־זווית: מי שקורא את השורה הלא נכונה מקבל הסבר
    let i = await findQ(3, q => /^כמה מעלות יש בזווית שבציור\?$/.test(q.prompt) && q.visual);
    await page.fill('input.ans', String(180 - i.ans)); await check(); await says(/שתי שורות של מספרים/, 'the wrong row of the protractor'); await shot('03-protractor');
    await page.fill('input.ans', i.ans); await check(); await passes('the protractor answer rejected');
    if (!/מעלות/.test(await page.$eval('input.ans', e => e.parentElement.textContent))) err('no "מעלות" next to the box');
    await findQ(3, q => /^כמה מעלות יש בזווית שבציור\?$/.test(q.prompt) && q.visual, narrow); await shot('03-protractor-phone', narrow);
    if (await overflow(narrow)) err('protractor: horizontal overflow');
    // שלוש תיבות בטבלה: כל הזוויות סביב נקודת מפגש אחת
    i = await findQ(6, q => q.boxes && q.boxes.length === 3);
    const fill = async v => { const l = await page.$$('input.cell'); for (let t = 0; t < 2; t++) for (let k = 0; k < 3; k++) await l[k].fill(v[k]); };
    await fill([i.boxes[1], i.boxes[1], i.boxes[1]]); await check(); await says(/רק הזווית שממול שווה לזווית 1/, 'all the angles equal');
    await fill(i.boxes); await check(); await passes('the table rejected'); await shot('06-table');
    // חישוב של כמה שורות מתחת לציור
    for (const [step, pred] of [[8, q => /האם יש בחישוב/.test(q.prompt)], [11, q => /האם יש כאן טעות/.test(q.prompt)]]) for (const p of [page, narrow]) {
      i = await findQ(step, pred, p);
      const R = await p.$$eval('.qcard .visual > *', l => l.map(e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom, r.left, r.right].map(Math.round); }));
      if (R.length !== 2 || R[0][1] > R[1][0] + 2) err(`step ${step}, a calculation under a picture: ${JSON.stringify(R)}`);
      if (await overflow(p)) err(`step ${step}: horizontal overflow`);
      await shot(`${String(step).padStart(2, '0')}-mistake${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right choice rejected', p);
    }
    // x ליד התיבה, ומי שכתב את הזווית במקום את x מקבל הסבר
    i = await findQ(11, q => /מצאו את \$x\$/.test(q.prompt) && q.known.some(k => /השאלה היא על x/.test(k.msg)));
    if (!/x\s*=/.test(await page.$eval('input.ans', e => e.parentElement.textContent))) err('no "x =" next to the box');
    await page.fill('input.ans', i.known.find(k => /השאלה היא על x/.test(k.msg)).v); await check(); await says(/השאלה היא על x/, 'the angle instead of x');
    await page.fill('input.ans', i.ans); await check(); await passes('x rejected'); await shot('11-x');
    await narrow.context().close();
  },
});
