// בדיקת ממשק לשתי יחידות השברים: מסך הבית, כל שלב (שאלה ופתרון), כללי צורת התשובה, ומבחני הסיכום.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = 'http://127.0.0.1:8765/index.html';
const OUT = '/home/claude/tests/shots/fractions';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'he-IL' });
  await ctx.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });

  const info = () => page.evaluate(() => {
    const ex = window.__ex, a = ex.answer, w = ex.want || {};
    return { kind: ex.kind, correct: ex.correct, n: ex.choices ? ex.choices.length : 0, want: w, gen: ex.prompt,
      text: a && a.toText ? a.toText() : null, mixed: a && a.toMixedText ? a.toMixedText() : null,
      isInt: a ? a.d === 1 : null, num: a ? a.n : null, den: a ? a.d : null, known: (ex.known || []).map(k => k.v.toText()) };
  });
  async function answer(correct = true) {
    const i = await info();
    if (i.kind === 'choice') await page.click(`.choice[data-k="${correct ? i.correct : (i.correct + 1) % i.n}"]`);
    else await page.fill('input.ans', correct ? (i.want.form === 'mixed' || i.want.mixedNudge ? i.mixed : i.text) : '999');
    await page.click('[data-a="check"]');
    return i;
  }
  const fb = () => page.textContent('.fb');
  const good = async () => /נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(await fb());

  // 1. מסך הבית: חמש יחידות, השברים ראשונים
  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  const titles = await page.$$eval('.unit-card .uc-title', els => els.map(e => e.textContent));
  const want = ['היכרות עם שברים', 'פעולות חשבון בשברים', 'שברים עשרוניים', 'אחוזים', 'הנחות, התייקרויות ושינוי באחוזים', 'מספרים שליליים', 'ביטויים אלגבריים', 'משוואות עם נעלם אחד', 'משוואות עם שברים ובעיות מילוליות'];
  if (titles.join('|') !== want.join('|')) errors.push('home titles: ' + titles.join('|'));
  await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true });

  // 2. מסכי היחידות והקישורים ליחידות שלפני
  for (const [id, n, tips] of [['fractions-1', 9, []], ['fractions-2', 8, ['#fractions-1']], ['equations-2', 8, ['#equations-1', '#fractions-2']]]) {
    await page.goto(BASE + '#' + id);
    await page.waitForSelector('.steps .step');
    const steps = await page.$$eval('.steps .step', els => els.length);
    if (steps !== n) errors.push(`${id}: ${steps} steps`);
    const links = await page.$$eval('.tip a', els => els.map(a => a.getAttribute('href')));
    if (links.join('|') !== tips.join('|')) errors.push(`${id} tips: ${links.join('|')}`);
    if (!(await page.$('.hero-art svg'))) errors.push(`${id}: no hero art`);
    await page.screenshot({ path: `${OUT}/02-unit-${id}.png`, fullPage: true });
  }

  // 3. כל שלב: שאלה ראשונה שגויה + פתרון, ואחר כך תשובות נכונות
  for (const [id, n] of [['fractions-1', 9], ['fractions-2', 8]]) {
    for (let s = 1; s <= n; s++) {
      await page.goto(BASE + `#${id}/step-${s}`);
      await page.click('#start');
      await page.waitForSelector('.qcard');
      await page.screenshot({ path: `${OUT}/${id}-s${s}-q.png` });
      await answer(false);
      await page.click('[data-a="show"]');
      await page.waitForSelector('.sol:not([hidden])');
      await page.screenshot({ path: `${OUT}/${id}-s${s}-sol.png`, fullPage: true });
      for (let q = 1; q < 9; q++) {
        await page.click('[data-a="next"]');
        if (await page.$('.result')) break;
        await page.waitForSelector('.qcard');
        const i = await answer(true);
        if (!(await good())) errors.push(`${id} step ${s} q${q + 1}: correct answer rejected (${i.text}) ${await fb()}`);
        // מקש קו שבר כשהתשובה שבר, ובלי מקש מינוס
        if (i.kind === 'input') {
          const keys = await page.$$eval('.key', els => els.map(e => e.dataset.k));
          if (keys.includes('-')) errors.push(`${id} step ${s}: minus key shown`);
          if (!i.isInt && !keys.includes('/')) errors.push(`${id} step ${s}: no / key for a fraction answer`);
        }
      }
    }
  }

  // 4. כללי צורת התשובה
  async function findQ(id, step, pred, tries = 40) {
    for (let k = 0; k < tries; k++) {
      await page.goto(BASE + '#'); // אותה כתובת פעמיים לא טוענת את השלב מחדש
      await page.goto(BASE + `#${id}/step-${step}`);
      await page.click('#start');
      await page.waitForSelector('.qcard');
      const i = await info();
      if (pred(i)) return i;
    }
    return null;
  }
  const lastDot = () => page.$$eval('.dots .dot', els => { const d = els.find(e => /\b(ok|help|bad)\b/.test(e.className)); return d ? d.className : ''; });
  // א. צמצום: שבר לא מצומצם נספר כניסיון
  let i = await findQ('fractions-1', 4, x => x.kind === 'input' && x.want.simplest === 'strict');
  if (!i) errors.push('no strict simplify question');
  else {
    await page.fill('input.ans', `${i.num * 2}/${i.den * 2}`); await page.click('[data-a="check"]');
    if (!/עוד אפשר לצמצם/.test(await fb())) errors.push('strict simplify message: ' + await fb());
    await page.fill('input.ans', i.text); await page.click('[data-a="check"]');
    if (!/לא נספרת/.test(await fb()) || !/help/.test(await lastDot())) errors.push('strict simplify should not count: ' + await fb());
    await page.screenshot({ path: `${OUT}/rule-strict.png` });
  }
  // ב. פעולות: שבר לא מצומצם מקבל רק בקשה לצמצם, והשאלה עדיין נספרת
  i = await findQ('fractions-2', 1, x => x.kind === 'input' && x.want.simplest === 'nudge' && !x.isInt);
  if (!i) errors.push('no nudge question');
  else {
    await page.fill('input.ans', `${i.num * 2}/${i.den * 2}`); await page.click('[data-a="check"]');
    if (!/אפשר לצמצם/.test(await fb()) || !(await page.$('.fb.info'))) errors.push('nudge message: ' + await fb());
    await page.fill('input.ans', i.text); await page.click('[data-a="check"]');
    if (!(await good()) || /לא נספרת/.test(await fb()) || !/\bok\b/.test(await lastDot())) errors.push('nudge should still count: ' + await fb());
    await page.screenshot({ path: `${OUT}/rule-nudge.png` });
  }
  // ג. מספר מעורב חובה: שבר מדומה נדחה עם הסבר
  i = await findQ('fractions-1', 8, x => x.kind === 'input' && x.want.form === 'mixed' && !x.isInt);
  if (!i) errors.push('no mixed question');
  else {
    await page.fill('input.ans', i.text); await page.click('[data-a="check"]');
    if (!/כמספר מעורב/.test(await fb()) || !(await page.$('.fb.bad'))) errors.push('mixed rule message: ' + await fb());
    await page.screenshot({ path: `${OUT}/rule-mixed.png` });
  }
  // ד. טעות נפוצה: חיבור המכנים
  i = await findQ('fractions-2', 3, x => x.kind === 'input' && x.known.length > 0);
  if (!i) errors.push('no known-mistake question');
  else {
    await page.fill('input.ans', i.known[0]); await page.click('[data-a="check"]');
    if (!/לא מחברים את המכנים/.test(await fb())) errors.push('known mistake message: ' + await fb());
    await page.screenshot({ path: `${OUT}/rule-known.png` });
  }

  // 5. מבחני הסיכום
  for (const id of ['fractions-1', 'fractions-2']) {
    await page.goto(BASE + `#${id}/test`);
    await page.click('#start');
    for (let q = 0; q < 10; q++) { await page.waitForSelector('.qcard'); await answer(true); await page.click('[data-a="next"]'); }
    await page.waitForSelector('.result');
    if (!/עברת/.test(await page.textContent('.result'))) errors.push(`${id} test not passed`);
  }
  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  await page.screenshot({ path: `${OUT}/03-home-after.png`, fullPage: true });
  const mob = await ctx.newPage();
  await mob.setViewportSize({ width: 390, height: 844 });
  await mob.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
  await mob.goto(BASE + '#fractions-1/step-2');
  await mob.click('#start');
  await mob.waitForSelector('.qcard');
  await mob.screenshot({ path: `${OUT}/04-mobile-step.png`, fullPage: true });
  await browser.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'FRACTIONS UI OK');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
