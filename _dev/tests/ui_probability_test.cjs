// בדיקת מסכים ליחידה "הסתברות": כל מה שב־lib_ui.cjs, ועוד: הציורים של כל סוגי השאלות עם הגודל האמיתי של האותיות (lib_draw.cjs),
// גלגלים לבחירה, שבר שלא צומצם, מספר עשרוני או אחוזים במקום שבר (רק בקשה, לא טעות), המילה "לא" המודגשת,
// טבלת 6 על 6 והשלמת טבלה (גם במסך צר), ודיאגרמות עץ בשאלה ובפתרון.
const { runUnitUI } = require('./lib_ui.cjs');
const { drawings } = require('./lib_draw.cjs');
const id = 'probability-1';
runUnitUI({
  id, title: 'הסתברות', steps: 9, final: 10, tips: ['#fractions-1', '#fractions-2'],
  video: { 1: ['SRbDum2j5f0', '3:02'], 2: ['9l60RIjlW2c', '2:56'], 3: ['Gna9EnTgdKc', '2:53'], 4: ['z4Zzs1BdLW0', '2:21'], 5: ['jcrOYZ4wJV0', '2:10'], 6: ['SRbDum2j5f0', '1:54'], 7: ['sY4Wvno1nLI', '1:40'], 8: ['dMVefpqeWyI', '3:32'], 9: ['dMVefpqeWyI', '2:48'] },
  extra: async ({ page, open, fb, good, start, findQ, fillBoxes, shown, cut, overflow, err, OUT }) => {
    const narrow = await open({ viewport: { width: 320, height: 700 } }), name = p => (p === page ? '' : '-phone'), both = async f => { for (const p of [page, narrow]) await f(p); };
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/x-${n}${name(p)}.png` }), check = (p = page) => p.click('[data-a="check"]');
    const says = async (re, why, p = page) => { if (!re.test(await fb(p))) err(`${why}: ${await fb(p)}`); };
    const passes = async (why, p = page) => { if (!(await good(p))) err(`${why}: ${await fb(p)}`); };
    const asks = async (re, why, p = page) => { if (!(await p.$('.fb.info')) || (await p.$('.fb.bad'))) err(`${why}: counted as a mistake`); await says(re, why, p); };
    const fits = async (why, p) => { if (await overflow(p)) err(`${why}: horizontal overflow`); if ((await cut(p)).length) err(`${why}: text outside a picture`); const s = await p.evaluate(() => [...document.querySelectorAll('.qcard .scroll')].some(e => e.scrollWidth > e.clientWidth + 1)); if (s) err(`${why}: the table has to be scrolled`); };
    const solve = async p => { await p.fill('input.ans', '777'); await check(p); await p.click('[data-a="show"]'); await p.waitForSelector('.sol:not([hidden])'); };
    await drawings({ id, per: 60, least: 700, kinds: 16 }, { page, narrow, start, err });

    // באיזה גלגל לכל המספרים אותו סיכוי: כמה גלגלים לבחירה
    await both(async p => {
      const i = await findQ(1, q => q.pics, p), n = (await p.$$('.choices .choice svg')).length;
      if (n < 2 || n !== i.n) err(`wheels: ${n} pictures to choose from`);
      await fits('wheels', p); await p.click(`.choice[data-k="${(i.correct + 1) % i.n}"]`); await check(p); if (!(await p.$('.fb.bad'))) err('a wrong wheel was not marked');
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right wheel rejected', p); await shot('01-wheels', p);
    });
    // שבר שלא צומצם מתקבל. מספר עשרוני או אחוזים במקום שבר: רק בקשה
    let i = await findQ(2, q => /כתבו שבר\.$/.test(q.prompt) && q.visual && !(100 % Number(q.ans.split('/')[1])));
    const [a, b] = i.ans.split('/').map(Number);
    await page.fill('input.ans', String((100 * a) / b)); await check(); await asks(/אלה האחוזים, והם נכונים/, 'percent instead of a fraction'); await shot('02-percent');
    await page.fill('input.ans', String(a / b)); await check(); await asks(/שבר/, 'a decimal instead of a fraction');
    await page.fill('input.ans', `${3 * a}/${3 * b}`); await check(); await passes(`${3 * a}/${3 * b} was rejected`);
    // נקודות על הציר מ־0 עד 1
    await both(async p => { i = await findQ(3, q => /איזו נקודה על הציר/.test(q.prompt), p); await fits('points', p); await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right point rejected', p); await shot('03-points', p); });
    // שלב 5: המילה "לא" מודגשת בשאלה
    await both(async p => { await findQ(5, q => /\*\*לא\*\*/.test(q.prompt), p); const t = await p.$$eval('.qcard strong, .qcard b', l => l.map(e => e.textContent.trim())); if (!t.includes('לא')) err('the word לא is not bold: ' + t.join('|')); if (/\*\*/.test(await p.textContent('.qcard'))) err('asterisks in the question'); await shot('05-not', p); });
    // הטבלה של שתי קוביות: 36 משבצות, בלי לגלול
    await both(async p => {
      i = await findQ(7, q => /הסכום שלהן בכל אחת מהאפשרויות/.test(q.prompt), p); const n = await p.$$eval('.qcard .tbl.pr-grid tbody td', l => l.filter(c => !c.closest('.sol, .lesson-card')).length); if (n !== 36) err(`the table of two dice has ${n} cells`);
      await fits('two dice', p); await solve(p); await fits('two dice, solution', p); if (!(await p.$('.sol .tbl .on'))) err('no marked cells in the solution of two dice'); await shot('07-dice', p);
    });
    // השלמת טבלה של אפשרויות, והפתרון שממלא אותה
    await both(async p => { i = await findQ(7, q => q.layout === 'table', p); await fits('fill the grid', p); await fillBoxes(p, i.boxes.map((v, k) => (k ? v : String(+v + 1)))); await check(p); if (!(await p.$('.fb.bad'))) err('a wrong number in the grid was not marked'); await fillBoxes(p, i.boxes); await check(p); await passes('the right grid rejected', p); await shot('07-fill', p); });
    await both(async p => { i = await findQ(7, q => q.layout === 'table', p); await fillBoxes(p, i.boxes.map(() => '777')); await check(p); await p.click('[data-a="show"]'); await p.waitForSelector('.sol:not([hidden])'); await shown(p, i, 'fill the grid'); await fits('fill the grid, solution', p); });
    // דיאגרמות עץ: מספר חסר על ענף, והדרכים שמחברים
    for (const [step, pred, what] of [[8, q => /במקום סימן השאלה/.test(q.prompt), 'branch'], [9, q => q.kind !== 'choice' && q.visual, 'sum']]) await both(async p => {
      i = await findQ(step, pred, p); if (!(await p.$('.visual .pr-br'))) err(`${what}: no tree in the question`);
      await fits(what, p); await solve(p); await fits(`${what}, solution`, p); await shot(`0${step}-${what}`, p);
      if (what === 'sum' && !(await p.$('.sol .pr-br.on, .visual .pr-br.on'))) err('no marked branches in the solution');
    });
    await narrow.context().close();
  },
});
