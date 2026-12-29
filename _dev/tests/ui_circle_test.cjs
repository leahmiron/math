// בדיקת מסכים ליחידה "מעגל ועיגול": כל מה שב־lib_ui.cjs, ועוד הציורים של כל סוגי השאלות עם הגודל האמיתי של האותיות (גם בטלפון צר),
// הסימן π שליד התיבה, תשובה שכתבו בה גם את הסימן, תשובה מעוגלת או עם 3.14 במקום π (רק בקשה, לא טעות), שתי תיבות עם π, וארבעה ציורים לבחירה.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'circle-1', title: 'מעגל ועיגול', steps: 4, final: 10, tips: ['#area-1', '#decimals'],
  video: { 1: ['CNgLAvEJeWg', '2:01'], 2: ['jLcGjYpE_XU', '5:43'], 3: ['pf-oqfwYYNI', '2:58'] },
  extra: async ({ page, open, fb, good, findQ, fillBoxes, cut, overflow, pictures, err, OUT }) => {
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = (p = page) => p.click('[data-a="check"]');
    const says = async (re, why, p = page) => { if (!re.test(await fb(p))) err(`${why}: ${await fb(p)}`); };
    const passes = async (why, p = page) => { if (!(await good(p))) err(`${why}: ${await fb(p)}`); };
    const asks = async (re, why, p = page) => { if (!(await p.$('.fb.info')) || (await p.$('.fb.bad'))) err(`${why}: counted as a mistake`); await says(re, why, p); };
    const narrow = await open({ viewport: { width: 320, height: 700 } });
    await pictures({ file: 'circle.js', art: 'artCi', kinds: 55, least: 400 }, { page, narrow, step: 1 });

    // π כתוב ליד התיבה, בצד שבו קוראים אותו אחרי המספר: [6]π
    for (const p of [page, narrow]) {
      const i = await findQ(2, q => /השאירו את \$π\$/.test(q.prompt) && !q.boxes, p);
      const [b, s] = await p.evaluate(() => { const b = document.querySelector('input.ans'), s = [...b.parentElement.querySelectorAll('.suffix')].find(e => e.textContent === 'π'); return [b, s].map(e => e && (r => ({ l: r.left, r: r.right, t: r.top, b: r.bottom }))(e.getBoundingClientRect())); });
      if (!s || s.l < b.r - 1 || s.l > b.r + 24 || s.t > b.b || s.b < b.t) err('the π sign is not next to the box: ' + JSON.stringify([b, s]));
      if (await overflow(p)) err('the π box: horizontal overflow');
      const v = +i.ans;
      await p.fill('input.ans', (v * 3.14).toFixed(2)); await check(p); await asks(/משאירים את π/, '3.14 instead of π', p); await shot(`02-instead${p === page ? '' : '-phone'}`, p);
      await p.fill('input.ans', `${v}π`); await check(p); await passes('an answer with the sign rejected', p);
    }
    // עם 3.14: תשובה מעוגלת היא רק בקשה, וגם תשובה עם הסימן π
    let i = await findQ(3, q => /חשבו עם \$3\.14\$/.test(q.prompt) && /\.\d/.test(q.ans || '') && q.visual);
    await page.fill('input.ans', String(Math.round(i.ans))); await check(); await asks(/בלי לעגל/, 'a rounded answer'); await shot('03-rounded');
    await page.fill('input.ans', `${i.ans}π`); await check(); await asks(/בלי הסימן π/, 'π in a number answer');
    await page.fill('input.ans', i.ans); await check(); await passes('the number rejected');
    // היקף ושטח בשתי תיבות, עם π
    for (const p of [page, narrow]) {
      i = await findQ(3, q => q.boxes, p);
      if ((await p.$$eval('.qcard .nbox .suffix', l => l.map(e => e.textContent).join())) !== 'π,π' || (await overflow(p))) err('two boxes with π');
      await fillBoxes(p, [i.boxes[1], i.boxes[0]]); await check(p); await says(/החלפתם/, 'the perimeter and the area changed places', p);
      await fillBoxes(p, i.boxes.map(v => `${v}π`)); await check(p); await passes('two boxes with π rejected', p);
      await shot(`03-boxes${p === page ? '' : '-phone'}`, p);
    }
    // ארבעה ציורים לבחירה, ושני עיגולים זה ליד זה
    for (const p of [page, narrow]) {
      i = await findQ(1, q => q.pics, p);
      if ((await p.$$('.choices .choice svg')).length !== 4 || (await cut(p)).length || (await overflow(p))) err('four pictures to choose from');
      await shot(`01-pictures${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right picture rejected', p);
      for (const [step, pred, name] of [[3, q => /איפה מקבלים יותר פיצה/.test(q.prompt), 'pizza'], [4, q => /האם יש בחישוב טעות/.test(q.prompt), 'mistake']]) {
        i = await findQ(step, pred, p);
        if ((await overflow(p)) || (await cut(p)).length) err(`${name}: overflow`);
        await shot(`0${step}-${name}${p === page ? '' : '-phone'}`, p);
        await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes(`${name}: the right choice rejected`, p);
      }
    }
    await narrow.context().close();
  },
});
