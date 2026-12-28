// בדיקת ממשק ליחידת השברים העשרוניים: מסך הבית, מסך היחידה, כל שלב (שאלה, פתרון, תשובות נכונות),
// מקש הנקודה, כללי צורת התשובה, השלבים עם ההסבר הכתוב, ומבחן הסיכום.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = 'http://127.0.0.1:8765/index.html';
const OUT = '/home/claude/tests/shots/decimals';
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
    const ex = window.__ex, a = ex.answer;
    return { kind: ex.kind, correct: ex.correct, n: ex.choices ? ex.choices.length : 0, want: ex.want || {}, dot: !!ex.dot,
      dec: ex.answerText || null, text: a && a.toText ? a.toText() : null, isInt: a ? a.d === 1 : null, num: a ? a.n : null, den: a ? a.d : null,
      known: (ex.known || []).map(k => k.v.toText()) };
  });
  async function answer(correct = true) {
    const i = await info();
    if (i.kind === 'choice') await page.click(`.choice[data-k="${correct ? i.correct : (i.correct + 1) % i.n}"]`);
    else await page.fill('input.ans', correct ? (i.dec || i.text) : '999');
    await page.click('[data-a="check"]');
    return i;
  }
  const fb = () => page.textContent('.fb');
  const good = async () => /נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(await fb());
  async function findQ(step, pred, tries = 50) {
    for (let k = 0; k < tries; k++) {
      await page.goto(BASE + '#');
      await page.goto(BASE + `#decimals/step-${step}`);
      await page.click('#start');
      await page.waitForSelector('.qcard');
      const i = await info();
      if (pred(i)) return i;
    }
    return null;
  }
  const lastDot = () => page.$$eval('.dots .dot', els => { const d = els.find(e => /\b(ok|help|bad)\b/.test(e.className)); return d ? d.className : ''; });

  // 1. מסך הבית: שש יחידות, השברים העשרוניים שלישיים
  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  const titles = await page.$$eval('.unit-card .uc-title', els => els.map(e => e.textContent));
  const want = ['היכרות עם שברים', 'פעולות חשבון בשברים', 'שברים עשרוניים', 'אחוזים', 'הנחות, התייקרויות ושינוי באחוזים', 'מספרים שליליים', 'ביטויים אלגבריים', 'משוואות עם נעלם אחד', 'משוואות עם שברים ובעיות מילוליות'];
  if (titles.join('|') !== want.join('|')) errors.push('home titles: ' + titles.join('|'));

  // 2. מסך היחידה
  await page.goto(BASE + '#decimals');
  await page.waitForSelector('.steps .step');
  const steps = await page.$$eval('.steps .step', els => els.length);
  if (steps !== 8) errors.push(`decimals: ${steps} steps`);
  const links = await page.$$eval('.tip a', els => els.map(a => a.getAttribute('href')));
  if (links.join('|') !== '#fractions-1') errors.push('tips: ' + links.join('|'));
  if (!(await page.$('.hero-art svg'))) errors.push('no hero art');
  const metas = await page.$$eval('.steps .st-meta', els => els.map(e => e.textContent));
  if (!/הסבר קצר/.test(metas[1]) || !/הסבר קצר/.test(metas[2]) || !/סרטון 1:51/.test(metas[4])) errors.push('step metas: ' + metas.join(' | '));
  if (!/בשלבים שאין להם סרטון קוראים הסבר קצר/.test(await page.textContent('.hero .lead'))) errors.push('unit lead text');

  // 3. שלבים 2 ו־3: הסבר בלי סרטון. שלב 5: סרטון ואחריו "בקיצור"
  await page.goto(BASE + '#decimals/step-2');
  await page.waitForSelector('.lesson-card');
  if (await page.$('.video-card')) errors.push('step 2 shows a video card');
  if ((await page.$$('.lesson-card svg')).length !== 1 || (await page.$$('.lesson-card .sm')).length < 6) errors.push('step 2 lesson content');
  await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-s2.png` });
  await page.goto(BASE + '#decimals/step-3');
  await page.waitForSelector('.lesson-card');
  if (await page.$('.video-card')) errors.push('step 3 shows a video card');
  if (!/קראתי את ההסבר/.test(await page.textContent('#start'))) errors.push('step 3 start button');
  if ((await page.$$('.lesson-card svg')).length !== 3) errors.push('step 3 lesson pictures');
  await page.goto(BASE + '#decimals/step-5');
  await page.waitForSelector('.lesson-card');
  if (!(await page.$('.video-card'))) errors.push('step 5 has no video');
  if (!/בקיצור/.test(await page.textContent('.lesson-card h2'))) errors.push('step 5 summary heading');
  if (!/צפיתי בסרטון/.test(await page.textContent('#start'))) errors.push('step 5 start button');

  // 4. כל שלב: שאלה שגויה והפתרון, ואחר כך תשובות נכונות
  for (let s = 1; s <= 8; s++) {
    await page.goto(BASE + '#');
    await page.goto(BASE + `#decimals/step-${s}`);
    await page.click('#start');
    await page.waitForSelector('.qcard');
    let i = await answer(false);
    await page.click('[data-a="show"]');
    await page.waitForSelector('.sol:not([hidden])');
    if (i.kind === 'input') {
      const shown = await page.inputValue('input.ans');
      if (shown !== (i.dec || i.text)) errors.push(`step ${s}: solution filled ${shown}, expected ${i.dec || i.text}`);
    }
    for (let q = 1; q < 10; q++) {
      await page.click('[data-a="next"]');
      if (await page.$('.result')) break;
      await page.waitForSelector('.qcard');
      i = await answer(true);
      if (!(await good())) errors.push(`step ${s} q${q + 1}: correct answer rejected (${i.dec || i.text}) ${await fb()}`);
      if (i.kind === 'input') {
        const keys = await page.$$eval('.key', els => els.map(e => e.dataset.k));
        if (keys.includes('-')) errors.push(`step ${s}: minus key shown`);
        if (i.want.form === 'dec' && (!keys.includes('.') || keys.includes('/'))) errors.push(`step ${s}: keys for a decimal answer: ${keys.join(' ')}`);
        if (i.want.simplest && (!keys.includes('/') || keys.includes('.'))) errors.push(`step ${s}: keys for a fraction answer: ${keys.join(' ')}`);
        if (i.want.form === 'dec' && (await page.getAttribute('input.ans', 'inputmode')) !== 'decimal') errors.push(`step ${s}: inputmode`);
      }
    }
  }

  // 5. מקש הנקודה מכניס נקודה במקום הסמן
  let i = await findQ(4, x => x.kind === 'input' && x.dot && x.dec && x.dec.includes('.'));
  if (!i) errors.push('no decimal question for the dot key');
  else {
    const [a, b] = i.dec.split('.');
    await page.fill('input.ans', a);
    await page.click('.key[data-k="."]');
    await page.type('input.ans', b);
    if ((await page.inputValue('input.ans')) !== i.dec) errors.push('dot key: ' + await page.inputValue('input.ans'));
    await page.click('[data-a="check"]');
    if (!(await good())) errors.push('dot key answer rejected: ' + await fb());
    await page.screenshot({ path: `${OUT}/rule-dot-key.png` });
  }
  // 6. שבר במקום מספר עשרוני: בשלב 2 זו טעות עם הסבר, בשאר השלבים רק בקשה
  i = await findQ(2, x => x.kind === 'input' && x.want.form === 'dec' && x.want.strict && !x.isInt);
  if (!i) errors.push('no strict decimal question');
  else {
    await page.fill('input.ans', i.text); await page.click('[data-a="check"]');
    if (!/כמספר עשרוני/.test(await fb()) || !(await page.$('.fb.bad'))) errors.push('strict decimal message: ' + await fb());
    await page.fill('input.ans', i.dec); await page.click('[data-a="check"]');
    if (!/לא נספרת/.test(await fb()) || !/help/.test(await lastDot())) errors.push('strict decimal should not count: ' + await fb());
    await page.screenshot({ path: `${OUT}/rule-strict-dec.png` });
  }
  i = await findQ(6, x => x.kind === 'input' && x.want.form === 'dec' && !x.want.strict && !x.isInt);
  if (!i) errors.push('no non-strict decimal question');
  else {
    await page.fill('input.ans', i.text); await page.click('[data-a="check"]');
    if (!/כמספר עשרוני/.test(await fb()) || !(await page.$('.fb.info'))) errors.push('nudge decimal message: ' + await fb());
    await page.fill('input.ans', i.dec); await page.click('[data-a="check"]');
    if (!(await good()) || /לא נספרת/.test(await fb()) || !/\bok\b/.test(await lastDot())) errors.push('nudge decimal should still count: ' + await fb());
  }
  // 7. פסיק במקום נקודה, ופסיק של אלפים
  i = await findQ(4, x => x.kind === 'input' && x.dec && x.dec.includes('.'));
  if (i) { await page.fill('input.ans', i.dec.replace('.', ',')); await page.click('[data-a="check"]'); if (!(await good())) errors.push('comma answer rejected: ' + await fb()); }
  i = await findQ(5, x => x.kind === 'input' && x.dec && /^\d{4,}$/.test(x.dec), 80);
  if (i) { await page.fill('input.ans', i.dec.replace(/(\d)(\d{3})$/, '$1,$2')); await page.click('[data-a="check"]'); if (!(await good())) errors.push('thousands comma rejected: ' + await fb()); }
  // 8. טעות נפוצה עם הסבר (בכפל: מספר לא נכון של ספרות אחרי הנקודה)
  i = await findQ(6, x => x.kind === 'input' && x.known.length > 0);
  if (!i) errors.push('no known-mistake question');
  else {
    const k = i.known[0].split('/');
    const dec = (+k[0] / (+k[1] || 1)).toString();
    await page.fill('input.ans', dec); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.bad')) || (await fb()).length < 40) errors.push('known mistake message: ' + await fb());
    await page.screenshot({ path: `${OUT}/rule-known.png` });
  }
  // 9. סבב שנכשל בשלב עם הסבר: הכפתור "לקרוא שוב את ההסבר"
  await page.goto(BASE + '#');
  await page.goto(BASE + '#decimals/step-3');
  await page.click('#start');
  for (let q = 0; q < 4; q++) { await page.waitForSelector('.qcard'); await answer(false); await page.click('[data-a="show"]'); await page.click('[data-a="next"]'); if (await page.$('.result')) break; }
  await page.waitForSelector('.result');
  if (!/לקרוא שוב את ההסבר/.test(await page.textContent('.result'))) errors.push('retry button text: ' + await page.textContent('.result .actions'));
  await page.click('[data-act="video"]');

  // 10. מבחן הסיכום
  await page.goto(BASE + '#decimals/test');
  await page.click('#start');
  for (let q = 0; q < 10; q++) { await page.waitForSelector('.qcard'); await answer(true); await page.click('[data-a="next"]'); }
  await page.waitForSelector('.result');
  if (!/עברת/.test(await page.textContent('.result'))) errors.push('test not passed');
  await page.goto(BASE + '#decimals');
  await page.waitForSelector('.steps');
  await page.screenshot({ path: `${OUT}/05-unit-after.png`, fullPage: true });

  // 11. טלפון ומצב כהה
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'he-IL', colorScheme: 'dark' });
  await mob.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
  const m = await mob.newPage();
  await m.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
  m.on('pageerror', e => errors.push('mobile pageerror: ' + e.message));
  await m.goto(BASE + '#decimals/step-3');
  await m.waitForSelector('.lesson-card');
  await m.screenshot({ path: `${OUT}/06-mobile-lesson.png`, fullPage: true });
  const over = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (over) errors.push('mobile: horizontal overflow');
  for (const s of [7, 1]) {
    await m.goto(BASE + '#');
    await m.goto(BASE + `#decimals/step-${s}`);
    await m.click('#start');
    await m.waitForSelector('.qcard');
    await m.evaluate(() => { const ex = window.__ex; if (ex.kind === 'choice') document.querySelectorAll('.choice')[(ex.correct + 1) % ex.choices.length].click(); else document.querySelector('input.ans').value = '999'; });
    await m.click('[data-a="check"]');
    await m.click('[data-a="show"]');
    await m.waitForSelector('.sol:not([hidden])');
    await m.screenshot({ path: `${OUT}/07-mobile-s${s}.png`, fullPage: true });
    if (await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) errors.push(`mobile step ${s}: horizontal overflow`);
  }

  console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'DECIMALS UI OK');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
