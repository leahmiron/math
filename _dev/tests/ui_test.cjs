// בדיקת ממשק מלאה בכרום אמיתי (headless): מעבר על שלב שלם, רמזים, פתרון, מבחן, צילומי מסך.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = 'http://127.0.0.1:8765/index.html';
const OUT = '/home/claude/tests/shots';
require('fs').mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  async function newPage(viewport) {
    const ctx = await browser.newContext({ viewport, locale: 'he-IL' });
    await ctx.route(/youtube|googleapis|gstatic/, r => r.abort());
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.__debug = true; });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
    return page;
  }
  async function answer(page, correct = true) {
    const info = await page.evaluate(() => ({ kind: window.__ex.kind, ans: window.__ex.answer && window.__ex.answer.toText ? window.__ex.answer.toText() : null, correct: window.__ex.correct, n: window.__ex.choices ? window.__ex.choices.length : 0 }));
    if (info.kind === 'choice') {
      const k = correct ? info.correct : (info.correct + 1) % info.n;
      await page.click(`.choice[data-k="${k}"]`);
    } else {
      await page.fill('input.ans', correct ? info.ans : String(Number(info.ans.split('/')[0]) + 101));
    }
    await page.click('[data-a="check"]');
    return info;
  }

  // 1. מסך היחידה, מחשב וטלפון
  let page = await newPage({ width: 1280, height: 900 });
  await page.goto(BASE + '#equations-1');
  await page.waitForSelector('.steps .step');
  await page.screenshot({ path: `${OUT}/01-unit-desktop.png`, fullPage: true });
  const mob = await newPage({ width: 390, height: 844 });
  await mob.goto(BASE + '#equations-1');
  await mob.waitForSelector('.steps .step');
  await mob.screenshot({ path: `${OUT}/02-unit-mobile.png`, fullPage: true });

  // 2. שלב 1 מתחילה ועד סוף, כל התשובות נכונות
  await page.goto(BASE + '#step-1');
  await page.waitForSelector('#start');
  await page.screenshot({ path: `${OUT}/03-step1.png`, fullPage: true });
  await page.click('#start');
  for (let q = 0; q < 5; q++) {
    await page.waitForSelector('.qcard');
    if (q === 0) await page.screenshot({ path: `${OUT}/04-step1-q1.png`, fullPage: false });
    await answer(page, true);
    const fb = await page.textContent('.fb');
    if (!/נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(fb)) errors.push(`step1 q${q + 1}: unexpected feedback "${fb}"`);
    await page.click('[data-a="next"]');
  }
  await page.waitForSelector('.result');
  const resText = await page.textContent('.result');
  if (!/5\s*מתוך 5/.test(resText) || !/הושלם/.test(resText)) errors.push('step1 result unexpected: ' + resText);
  await page.screenshot({ path: `${OUT}/05-step1-result.png` });
  const stored = await page.evaluate(() => localStorage.getItem('bekesev:equations-1:v1'));
  if (!/"done":true/.test(stored)) errors.push('progress not saved: ' + stored);

  // 3. שלב 6 (שברים): תשובה שגויה, רמזים, הצגת פתרון
  await page.goto(BASE + '#step-6');
  await page.click('#start');
  await page.waitForSelector('.qcard');
  await answer(page, false);
  if (!/לא בדיוק/.test(await page.textContent('.fb'))) errors.push('wrong answer feedback missing');
  await page.click('[data-a="hint"]');
  await page.click('[data-a="hint"]');
  await page.click('[data-a="show"]');
  await page.waitForSelector('.sol:not([hidden])');
  await page.screenshot({ path: `${OUT}/06-step6-solution.png`, fullPage: true });
  // שאלה 2 ו־3: נבדוק קלט כשבר מעורב/עשרוני
  for (let q = 1; q < 10; q++) {
    await page.click('[data-a="next"]');
    await page.waitForSelector('.qcard, .result');
    if (await page.$('.result')) break;
    const info = await page.evaluate(() => ({ n: window.__ex.answer.n, d: window.__ex.answer.d }));
    if (info.d !== 1 && Math.abs(info.n) > info.d) {
      const w = Math.floor(Math.abs(info.n) / info.d), r = Math.abs(info.n) % info.d;
      await page.fill('input.ans', `${info.n < 0 ? '-' : ''}${w} ${r}/${info.d}`);
      await page.click('[data-a="check"]');
      const fb = await page.textContent('.fb');
      if (!/נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(fb)) errors.push(`mixed number rejected: ${info.n}/${info.d} → "${fb}"`);
    } else {
      await answer(page, true);
    }
  }
  if (!(await page.$('.result'))) await page.click('[data-a="next"]');
  await page.waitForSelector('.result');

  // 4. שלב 5 (מאזניים), שלב 9 (בחירה), שלב 10 (טבלה)
  for (const [step, shot] of [[5, '07-step5-balance'], [9, '08-step9-special'], [10, '09-step10-ages']]) {
    await page.goto(BASE + `#step-${step}`);
    await page.click('#start');
    await page.waitForSelector('.qcard');
    if (step === 10) { await page.click('[data-a="show"]').catch(async () => { await page.click('[data-a="hint"]'); await page.click('[data-a="hint"]'); await page.click('[data-a="hint"]'); await page.click('[data-a="show"]'); }); }
    await page.screenshot({ path: `${OUT}/${shot}.png`, fullPage: true });
  }

  // 5. בטלפון: שאלה עם קלט ופתרון
  await mob.goto(BASE + '#step-7');
  await mob.click('#start');
  await mob.waitForSelector('.qcard');
  await answer(mob, false);
  await mob.click('[data-a="show"]');
  await mob.screenshot({ path: `${OUT}/10-step7-mobile.png`, fullPage: true });

  // 6. מבחן הסיכום, כל התשובות נכונות
  await page.goto(BASE + '#test');
  await page.click('#start');
  for (let q = 0; q < 10; q++) {
    await page.waitForSelector('.qcard');
    await answer(page, true);
    await page.click('[data-a="next"]');
  }
  await page.waitForSelector('.result');
  if (!/עברת/.test(await page.textContent('.result'))) errors.push('test pass text missing');
  await page.goto(BASE + '#equations-1');
  await page.waitForSelector('.steps .step');
  await page.screenshot({ path: `${OUT}/11-unit-after.png`, fullPage: true });

  await browser.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'UI OK');
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
