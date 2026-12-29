// בדיקת מסכים ליחידה "היקף ושטח": כל מה שב־lib_ui.cjs, ועוד הציורים של כל סוגי השאלות עם הגודל האמיתי של האותיות (גם בטלפון צר),
// היקף ושטח בשתי תיבות, היחידה שליד התיבה, מספרים גדולים עם פסיק, ארבעה ציורים לבחירה, שני ציורים זה ליד זה, וחישוב מתחת לציור.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'area-1', title: 'היקף ושטח', steps: 12, final: 12, tips: ['#angles-1', '#powers-1'],
  video: { 1: ['ZB5kAS65V0s', '1:53'], 2: ['y65NMNZwA6o', '3:03'], 3: ['ZB5kAS65V0s', '2:35'], 4: ['SCOrIOm6idw', '3:12'], 5: ['SCOrIOm6idw', '1:32'], 6: ['SCOrIOm6idw', '2:14'], 8: ['SCOrIOm6idw', '1:36'], 9: ['y65NMNZwA6o', '2:39'], 11: ['B1JvjTbfUHE', '3:02'] },
  extra: async ({ page, open, fb, good, findQ, fillBoxes, cut, overflow, pictures, err, OUT }) => {
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = (p = page) => p.click('[data-a="check"]');
    const says = async (re, why, p = page) => { if (!re.test(await fb(p))) err(`${why}: ${await fb(p)}`); };
    const passes = async (why, p = page) => { if (!(await good(p))) err(`${why}: ${await fb(p)}`); };
    const narrow = await open({ viewport: { width: 320, height: 700 } });
    await pictures({ file: 'area.js', art: 'artAr', kinds: 135, least: 900 }, { page, narrow, step: 1 });

    // היקף ושטח בשתי תיבות: במחשב באותה שורה ועם רווח ביניהן, ובטלפון צר כל אחת בשורה משלה. מי שהחליף ביניהם מקבל הסבר
    for (const p of [page, narrow]) {
      const i = await findQ(5, q => q.boxes, p), R = await p.$$eval('.qcard .ans-row.apart .nbox', l => l.map(e => { const r = e.getBoundingClientRect(); return { top: r.top, l: r.left, r: r.right, s: e.textContent }; }));
      if (R.length !== 2 || !/היקף \((ס״מ|מ׳)\)/.test(R[0].s) || !/שטח \((סמ״ר|מ״ר)\)/.test(R[1].s)) err('two boxes: ' + JSON.stringify(R));
      else if (p === page ? Math.abs(R[0].top - R[1].top) > 2 || R[0].l - R[1].r < 20 : R[1].top - R[0].top < 30) err('two boxes, places: ' + JSON.stringify(R));
      if (await overflow(p)) err('two boxes: horizontal overflow');
      await fillBoxes(p, [i.boxes[1], i.boxes[0]]); await check(p); await says(/החלפתם/, 'the perimeter and the area changed places', p);
      await fillBoxes(p, i.boxes); await check(p); await passes('two boxes rejected', p);
      await shot(`05-boxes${p === page ? '' : '-phone'}`, p);
    }
    // היחידה כתובה ליד התיבה, ומי שחישב היקף במקום שטח מקבל הסבר
    let i = await findQ(4, q => /מה השטח/.test(q.prompt) && q.known.some(k => /היקף/.test(k.msg)));
    if (!/סמ״ר|מ״ר/.test(await page.$eval('input.ans', e => e.parentElement.textContent))) err('no unit of area next to the box');
    await page.fill('input.ans', i.known.find(k => /היקף/.test(k.msg)).v); await check(); await says(/היקף/, 'the perimeter instead of the area'); await shot('04-perimeter');
    await page.fill('input.ans', i.ans); await check(); await passes('the area rejected');
    // מספר גדול: אפשר לכתוב אותו עם פסיק ובלי פסיק
    for (const f of [v => v, v => v.replace(/\B(?=(\d{3})+$)/g, ',')]) { i = await findQ(12, q => /^\d{1,3},?\d{3}$/.test(q.ans || '')); await page.fill('input.ans', f(i.ans.replace(/,/g, ''))); await check(); await passes(`${f(i.ans)} rejected`); }
    await shot('12-comma');
    // ארבעה ציורים לבחירה: באיזה מהם הקו הצבוע הוא גובה
    for (const p of [page, narrow]) {
      i = await findQ(8, q => q.pics, p);
      if ((await p.$$('.choices .choice svg')).length !== i.n || (await cut(p)).length || (await overflow(p))) err('pictures to choose from');
      await shot(`08-pictures${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right picture rejected', p);
    }
    // שתי צורות זו ליד זו, וחישוב מתחת לציור
    for (const [step, pred, name] of [[5, q => /לאיזה מהם|לאיזו מהן|איזו צורה/.test(q.prompt) && q.visual, 'two'], [6, q => /האם יש בחישוב טעות/.test(q.prompt), 'mistake'], [11, q => /האם יש בחישוב טעות/.test(q.prompt), 'mistake']]) for (const p of [page, narrow]) {
      i = await findQ(step, pred, p);
      if ((await overflow(p)) || (await cut(p)).length) err(`step ${step}, ${name}: overflow`);
      await shot(`${String(step).padStart(2, '0')}-${name}${p === page ? '' : '-phone'}`, p);
      if (i.kind === 'choice') { await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes(`step ${step}: the right choice rejected`, p); }
    }
    await narrow.context().close();
  },
});
