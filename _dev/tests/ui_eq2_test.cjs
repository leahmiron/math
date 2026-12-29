// בדיקת ממשק ליחידה השלישית: כל שלב (שאלה ופתרון), סבב שעובר, מבחן סיכום, ומסך הבית עם שלוש יחידות.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const HOME = require('./home_titles.cjs');
const BASE = 'http://127.0.0.1:8765/index.html';
const OUT = '/home/claude/tests/shots/eq2';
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
  async function answer(correct = true) {
    const info = await page.evaluate(() => ({ kind: window.__ex.kind, ans: window.__ex.answer && window.__ex.answer.toText ? window.__ex.answer.toText() : null, mixed: window.__ex.answer && window.__ex.answer.toMixedText ? window.__ex.answer.toMixedText() : null, correct: window.__ex.correct, n: window.__ex.choices ? window.__ex.choices.length : 0 }));
    if (info.kind === 'choice') await page.click(`.choice[data-k="${correct ? info.correct : (info.correct + 1) % info.n}"]`);
    else await page.fill('input.ans', correct ? (Math.random() < 0.5 ? info.mixed : info.ans) : '999');
    await page.click('[data-a="check"]');
  }
  const good = async () => /נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(await page.textContent('.fb'));

  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  const titles = await page.$$eval('.unit-card .uc-title', els => els.map(e => e.textContent));
  if (titles.join('|') !== HOME.join('|')) errors.push('home titles: ' + titles.join('|'));
  await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true });
  await page.goto(BASE + '#equations-2');
  await page.waitForSelector('.steps .step');
  if ((await page.$$eval('.tip a', els => els.map(a => a.getAttribute('href')))).join('|') !== '#equations-1|#fractions-2') errors.push('prereq links');
  await page.screenshot({ path: `${OUT}/02-unit.png`, fullPage: true });

  for (let s = 1; s <= 8; s++) {
    await page.goto(BASE + `#equations-2/step-${s}`);
    await page.click('#start');
    await page.waitForSelector('.qcard');
    await page.screenshot({ path: `${OUT}/step${s}-q.png` });
    await answer(false);
    await page.click('[data-a="show"]');
    await page.waitForSelector('.sol:not([hidden])');
    await page.screenshot({ path: `${OUT}/step${s}-sol.png`, fullPage: true });
    for (let q = 1; q < 9; q++) {
      await page.click('[data-a="next"]');
      if (await page.$('.result')) break;
      await page.waitForSelector('.qcard');
      await answer(true);
      if (!(await good())) errors.push(`step ${s} q${q + 1}: correct answer rejected`);
    }
  }
  // שלב 3: סבב מלא, 5 ראשונות נכונות
  await page.goto(BASE + '#equations-2/step-3');
  await page.click('#start');
  for (let q = 0; q < 5; q++) { await page.waitForSelector('.qcard'); await answer(true); await page.click('[data-a="next"]'); }
  await page.waitForSelector('.result');
  if (!/5\s*מתוך 5/.test(await page.textContent('.result'))) errors.push('quick pass in unit 3');
  // מבחן הסיכום
  await page.goto(BASE + '#equations-2/test');
  await page.click('#start');
  for (let q = 0; q < 10; q++) { await page.waitForSelector('.qcard'); await answer(true); await page.click('[data-a="next"]'); }
  await page.waitForSelector('.result');
  if (!/עברת/.test(await page.textContent('.result'))) errors.push('unit 3 test not passed');
  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  await page.screenshot({ path: `${OUT}/03-home-after.png`, fullPage: true });
  await browser.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'EQ2 UI OK');
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
