// בדיקת מסכים ליחידה "נתונים וממוצע": כל מה שב־lib_ui.cjs, ועוד: הציורים של כל סוגי השאלות עם הגודל האמיתי של האותיות (lib_draw.cjs),
// הטבלאות מימין לשמאל, השלמת טבלה (גם באצבע ובמסך צר), רשימה ארוכה, דיאגרמות לבחירה, הסימן % שנשאר ליד התיבה,
// שבר שלא צומצם, ואחוזים במקום שבר ולהפך (רק בקשה, לא טעות).
const { runUnitUI } = require('./lib_ui.cjs');
const { drawings } = require('./lib_draw.cjs');
const id = 'data-1';
runUnitUI({
  id, title: 'נתונים וממוצע', steps: 11, final: 11, tips: ['#percent-1'],
  video: { 1: ['bHy7TPdIfv0', '3:45'], 2: ['P_wU1uogkyM', '2:55'], 3: ['bHy7TPdIfv0', '2:35'], 4: ['REqWjIHiqZU', '1:57'], 5: ['c9WPbLTSNjU', '2:24'], 6: ['Rk_ZsfWYbc8', '1:03'], 7: ['yuJG1UwtrI4', '2:18'], 8: ['U1V-iejt5wU', '1:05'], 9: ['-IZZ1RubBy0', '1:27'] },
  extra: async ({ page, open, fb, good, start, findQ, fillBoxes, shown, cut, overflow, err, OUT }) => {
    const narrow = await open({ viewport: { width: 320, height: 700 } }), name = p => (p === page ? '' : '-phone'), both = async f => { for (const p of [page, narrow]) await f(p); };
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/x-${n}${name(p)}.png` }), check = (p = page) => p.click('[data-a="check"]');
    const says = async (re, why, p = page) => { if (!re.test(await fb(p))) err(`${why}: ${await fb(p)}`); };
    const passes = async (why, p = page) => { if (!(await good(p))) err(`${why}: ${await fb(p)}`); };
    const asks = async (re, why, p = page) => { if (!(await p.$('.fb.info')) || (await p.$('.fb.bad'))) err(`${why}: counted as a mistake`); await says(re, why, p); };
    const fits = async (why, p) => { if (await overflow(p)) err(`${why}: horizontal overflow`); if ((await cut(p)).length) err(`${why}: text outside a picture`); const s = await p.evaluate(() => [...document.querySelectorAll('.qcard .scroll')].some(e => e.scrollWidth > e.clientWidth + 1)); if (s) err(`${why}: the table has to be scrolled`); };
    await drawings({ id, per: 60, least: 900, kinds: 42 }, { page, narrow, start, err });

    // טבלת שכיחויות: שם השורה מימין, ושאר העמודות משמאל לו. משלימים את השכיחויות
    await both(async p => {
      const i = await findQ(4, q => q.layout === 'table', p);
      const x = await p.evaluate(() => [...document.querySelectorAll('.tbl.fq tr')].map(r => [...r.children].map(c => c.getBoundingClientRect().left)));
      if (!x.length || x.some(r => r.some((v, k) => k && v >= r[k - 1]))) err('the frequency table does not go from right to left');
      await fits('frequency table', p);
      await fillBoxes(p, i.boxes.map((v, k) => (k ? v : String(+v + 1)))); await check(p); if (!(await p.$('.fb.bad'))) err('a wrong number in the frequency table was not marked');
      await shot('04-table-wrong', p);
      await fillBoxes(p, i.boxes); await check(p); await passes('the right frequencies rejected', p); await shot('04-table', p);
    });
    // רשימה ארוכה של נתונים יורדת שורה, ולא נגללת
    await both(async p => { await findQ(4, q => /מה השכיחות של הנתון/.test(q.prompt), p); const n = await p.evaluate(() => { const l = document.querySelector('.da-list'); return l && [l.children.length, l.scrollWidth - l.clientWidth]; }); if (!n || n[0] < 8 || n[1] > 1) err('the list of values: ' + JSON.stringify(n)); await fits('list', p); await shot('04-list', p); });
    // השורה של המכפלות, ואחר כך הפתרון ממלא את הטבלה
    await both(async p => { const i = await findQ(5, q => q.layout === 'table', p); await fits('products', p); await fillBoxes(p, i.boxes); await check(p); await passes('the right products rejected', p); await shot('05-products', p); });
    await both(async p => { const i = await findQ(5, q => q.layout === 'table', p); await fillBoxes(p, i.boxes.map(() => '1')); await check(p); await p.click('[data-a="show"]'); await p.waitForSelector('.sol:not([hidden])'); await shown(p, i, 'products'); await fits('products, solution', p); });
    // דיאגרמת עמודות לפי טבלה, דיאגרמת עיגול לפי טבלה, ושני ציורים של אותם מספרים
    for (const [step, pred, what, least] of [[8, q => q.pics, 'bars', 3], [10, q => q.pics, 'pies', 3], [11, q => q.pics, 'drawn', 2]]) await both(async p => {
      const i = await findQ(step, pred, p), n = (await p.$$('.choices .choice svg')).length;
      if (n < least || n !== i.n) err(`${what}: ${n} pictures to choose from`);
      await fits(what, p); await p.click(`.choice[data-k="${(i.correct + 1) % i.n}"]`); await check(p); if (!(await p.$('.fb.bad'))) err(`${what}: a wrong picture was not marked`);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes(`${what}: the right picture rejected`, p); await shot(`${step}-${what}`, p);
    });
    // מהדיאגרמה לטבלה
    await both(async p => { const i = await findQ(8, q => q.layout === 'table', p); await fits('chart to table', p); await fillBoxes(p, i.boxes); await check(p); await passes('the right numbers from the chart rejected', p); await shot('08-to-table', p); });

    // שכיחות יחסית: שבר שלא צומצם מתקבל, ומי שכתב אחוזים במקום שבר מקבל רק בקשה
    let i = await findQ(9, q => /^שאלו|תלמידים|ילדים/.test(q.prompt) && /כתבו שבר\.$/.test(q.prompt) && q.known.length && !q.visual);
    const [, n, k] = [0, ...i.prompt.match(/\$(\d+)\$/g).map(s => s.replace(/\$/g, ''))];
    await page.fill('input.ans', `${k}/${n}`); await check(); if (!(await page.$('.fb.good')) && !(await page.$('.fb.info'))) err(`${k}/${n} was rejected: ${await fb()} :: ${i.prompt}`);
    await start(9); i = await findQ(9, q => /כתבו שבר\.$/.test(q.prompt) && !q.visual && !((100 * Number(q.ans.split('/')[0])) % Number(q.ans.split('/')[1])));
    const [a, b] = i.ans.split('/').map(Number);
    await page.fill('input.ans', String((100 * a) / b)); await check(); await asks(/אלה האחוזים, והם נכונים/, 'percent instead of a fraction'); await shot('09-percent');
    await page.fill('input.ans', i.ans); await check(); await passes('the fraction rejected after the request');
    // באחוזים: הסימן % ליד התיבה, באותה שורה, גם כשהתיבה יורדת שורה במסך צר. מספר עשרוני במקום אחוזים הוא רק בקשה
    await both(async p => {
      const i = await findQ(9, q => /כתבו באחוזים\.$/.test(q.prompt), p);
      const [q, s] = await p.evaluate(() => { const b = document.querySelector('input.ans'), s = [...b.parentElement.querySelectorAll('.suffix')].find(e => e.textContent.trim() === '%'); return [b, s].map(e => e && (r => ({ l: r.left, r: r.right, t: r.top, b: r.bottom }))(e.getBoundingClientRect())); });
      if (!s || s.t > q.b || s.b < q.t || Math.min(Math.abs(s.l - q.r), Math.abs(q.l - s.r)) > 24) err('the % sign is not next to the box: ' + JSON.stringify([q, s]));
      await fits('percent box', p);
      await p.fill('input.ans', String(+i.ans / 100)); await check(p); await asks(/כאן כותבים אותו באחוזים/, 'a decimal instead of percent', p); await shot('09-pct', p);
      await p.fill('input.ans', `${i.ans}%`); await check(p); await passes('an answer with the % sign rejected', p);
    });
    // טבלה של אחוזים, ודיאגרמת עמודות שהציר שלה לא מתחיל מ־0
    await both(async p => { const i = await findQ(9, q => q.layout === 'table', p); await fits('percent table', p); await fillBoxes(p, i.boxes); await check(p); await passes('the right percents rejected', p); await shot('09-table', p); });
    await both(async p => { const i = await findQ(11, q => q.kind !== 'choice' && q.visual, p); await fits('axis', p); await p.fill('input.ans', i.ans); await check(p); await passes('axis: the right answer rejected', p); await shot('11-axis', p); });
    await narrow.context().close();
  },
});
