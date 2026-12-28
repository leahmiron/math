// בדיקת ממשק בכרום אמיתי: מסך הבית, כמה יחידות, כתובות ישנות, וכללי התרגול החדשים (עד 10, 7 נכונות, או 5 ראשונות ברצף).
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = 'http://127.0.0.1:8765/index.html';
const OUT = '/home/claude/tests/shots/units';
require('fs').mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  async function newPage(viewport, scheme = 'light') {
    const ctx = await browser.newContext({ viewport, locale: 'he-IL', colorScheme: scheme });
    await ctx.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
    return page;
  }
  async function answer(page, correct = true) {
    const info = await page.evaluate(() => ({ kind: window.__ex.kind, ans: window.__ex.answer && window.__ex.answer.toText ? window.__ex.answer.toText() : null, correct: window.__ex.correct, n: window.__ex.choices ? window.__ex.choices.length : 0 }));
    if (info.kind === 'choice') await page.click(`.choice[data-k="${correct ? info.correct : (info.correct + 1) % info.n}"]`);
    else await page.fill('input.ans', correct ? info.ans : String(Number(info.ans.split('/')[0]) + 101));
    await page.click('[data-a="check"]');
  }
  async function miss(page) { await answer(page, false); await page.click('[data-a="show"]'); }
  const goodFb = async page => /נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(await page.textContent('.fb'));

  // 1. מסך הבית
  const page = await newPage({ width: 1280, height: 900 });
  await page.goto(BASE);
  await page.waitForSelector('.units .unit-card');
  const cards = await page.$$eval('.unit-card .uc-title', els => els.map(e => e.textContent));
  if (cards.join('|') !== 'היכרות עם שברים|פעולות חשבון בשברים|שברים עשרוניים|אחוזים|הנחות, התייקרויות ושינוי באחוזים|מספרים שליליים|ביטויים אלגבריים|משוואות עם נעלם אחד|משוואות עם שברים ובעיות מילוליות') errors.push('home cards: ' + cards.join('|'));
  await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true });
  const mob = await newPage({ width: 390, height: 844 });
  await mob.goto(BASE);
  await mob.waitForSelector('.units .unit-card');
  await mob.screenshot({ path: `${OUT}/02-home-mobile.png`, fullPage: true });

  // 2. כתובת ישנה מובילה לשלב הנכון ביחידת המשוואות
  await page.goto(BASE + '#step-3');
  await page.waitForSelector('#start');
  if (!/#equations-1\/step-3$/.test(page.url())) errors.push('legacy link not redirected: ' + page.url());
  if (!/משוואות בשני שלבים/.test(await page.textContent('h1'))) errors.push('legacy link wrong step');

  // 3. מסכי היחידות
  await page.goto(BASE + '#negatives-1');
  await page.waitForSelector('.steps .step');
  const nSteps = await page.$$eval('.steps .step', els => els.length);
  if (nSteps !== 11) errors.push('negatives steps: ' + nSteps);
  await page.screenshot({ path: `${OUT}/03-negatives-unit.png`, fullPage: true });
  await page.goto(BASE + '#equations-1');
  await page.waitForSelector('.tip a');
  if ((await page.getAttribute('.tip a', 'href')) !== '#negatives-1') errors.push('tip link');
  await page.screenshot({ path: `${OUT}/04-equations-unit.png`, fullPage: true });

  // 4. 5 ראשונות נכונות ברצף: מסיימים מיד
  await page.goto(BASE + '#negatives-1/step-1');
  await page.click('#start');
  for (let q = 0; q < 5; q++) {
    await page.waitForSelector('.qcard');
    await answer(page, true);
    if (!(await goodFb(page))) errors.push(`quick q${q + 1} feedback`);
    const label = await page.textContent('[data-a="next"]');
    if ((q === 4) !== /לסיכום/.test(label)) errors.push(`quick q${q + 1} next label: ${label}`);
    await page.click('[data-a="next"]');
  }
  await page.waitForSelector('.result');
  let res = await page.textContent('.result');
  if (!/5\s*מתוך 5/.test(res) || !/הושלם/.test(res) || !/ברצף/.test(res)) errors.push('quick pass result: ' + res);
  await page.screenshot({ path: `${OUT}/05-quick-pass.png` });
  let stored = JSON.parse(await page.evaluate(() => localStorage.getItem('bekesev:negatives-1:v1')));
  if (!(stored.steps[0].done && stored.steps[0].best === 5 && stored.steps[0].of === 5)) errors.push('quick pass stored: ' + JSON.stringify(stored.steps[0]));

  // 5. טעות בהתחלה, ואחר כך 7 נכונות: עוברים אחרי 8 שאלות
  await page.goto(BASE + '#negatives-1/step-2');
  await page.click('#start');
  await page.waitForSelector('.qcard');
  await miss(page);
  await page.click('[data-a="next"]');
  for (let q = 1; q < 8; q++) {
    await page.waitForSelector('.qcard');
    await answer(page, true);
    await page.click('[data-a="next"]');
  }
  await page.waitForSelector('.result');
  res = await page.textContent('.result');
  if (!/7\s*מתוך 8/.test(res) || !/הושלם/.test(res)) errors.push('7 of 8 result: ' + res);
  stored = JSON.parse(await page.evaluate(() => localStorage.getItem('bekesev:negatives-1:v1')));
  if (!(stored.steps[1].done && stored.steps[1].best === 7 && stored.steps[1].of === 8)) errors.push('7/8 stored: ' + JSON.stringify(stored.steps[1]));

  // 6. ארבע טעויות: הסבב נגמר, כי כבר אי אפשר להגיע ל־7
  await page.goto(BASE + '#negatives-1/step-3');
  await page.click('#start');
  for (let q = 0; q < 4; q++) {
    await page.waitForSelector('.qcard');
    await miss(page);
    await page.click('[data-a="next"]');
  }
  await page.waitForSelector('.result');
  res = await page.textContent('.result');
  if (!/0\s*מתוך 4/.test(res) || !/כבר אי אפשר/.test(res)) errors.push('early stop result: ' + res);
  await page.screenshot({ path: `${OUT}/06-early-stop.png` });
  stored = JSON.parse(await page.evaluate(() => localStorage.getItem('bekesev:negatives-1:v1')));
  if (stored.steps[2].done) errors.push('early stop marked done');

  // 7. כל שלב ביחידה החדשה: השאלה הראשונה, ואחר כך הפתרון המלא
  for (let s = 1; s <= 11; s++) {
    await page.goto(BASE + `#negatives-1/step-${s}`);
    await page.click('#start');
    await page.waitForSelector('.qcard');
    await page.screenshot({ path: `${OUT}/step${String(s).padStart(2, '0')}-q.png` });
    await miss(page);
    await page.waitForSelector('.sol:not([hidden])');
    await page.screenshot({ path: `${OUT}/step${String(s).padStart(2, '0')}-sol.png`, fullPage: true });
    // עוד כמה שאלות בכל שלב: נכון / לא נכון
    for (let q = 1; q < 6; q++) {
      await page.click('[data-a="next"]');
      const done = await page.$('.result');
      if (done) break;
      await page.waitForSelector('.qcard');
      await answer(page, q % 2 === 0);
      if (q % 2 === 0 && !(await goodFb(page))) errors.push(`step ${s} q${q + 1}: correct answer rejected`);
      if (q % 2) await page.click('[data-a="show"]');
    }
  }

  // 8. מבחן הסיכום של היחידה החדשה, הכול נכון
  await page.goto(BASE + '#negatives-1/test');
  await page.click('#start');
  for (let q = 0; q < 12; q++) {
    await page.waitForSelector('.qcard');
    if (!/מתוך 12/.test(await page.textContent('.qnum'))) errors.push('test question count');
    await answer(page, true);
    await page.click('[data-a="next"]');
  }
  await page.waitForSelector('.result');
  if (!/עברת/.test(await page.textContent('.result'))) errors.push('negatives test pass text missing');

  // 9. התקדמות ישנה (סבבים של 7) נשמרת ומוצגת "מתוך 7"
  const old = await newPage({ width: 1280, height: 900 });
  await old.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('bekesev:equations-1:v1', JSON.stringify({ steps: { 0: { seen: true, best: 6, done: true, rounds: 2 }, 1: { seen: true, best: 3, done: false, rounds: 1 } }, test: {} })); sessionStorage.setItem('seeded', '1'); } });
  await old.goto(BASE + '#equations-1');
  await old.waitForSelector('.steps .step');
  const meta = await old.$$eval('.steps .st-meta', els => els.slice(0, 2).map(e => e.textContent));
  if (!/6 מתוך 7/.test(meta[0]) || !/3 מתוך 7/.test(meta[1])) errors.push('legacy results: ' + meta.join(' | '));
  const home = await old.goto(BASE) && await old.waitForSelector('.unit-card');
  const eqCard = await old.textContent('.unit-card:nth-child(8)');
  if (!/1 מתוך 10 שלבים/.test(eqCard)) errors.push('home card progress: ' + eqCard);

  // 10. מצב כהה ובטלפון
  const dark = await newPage({ width: 390, height: 844 }, 'dark');
  await dark.goto(BASE + '#negatives-1/step-6');
  await dark.click('#start');
  await dark.waitForSelector('.qcard');
  await dark.screenshot({ path: `${OUT}/10-dark-mobile-q.png`, fullPage: true });
  await miss(dark);
  await dark.screenshot({ path: `${OUT}/11-dark-mobile-sol.png`, fullPage: true });

  // 11. הכיתה לא מופיעה בשום מסך (לבקשת ליה): דף הבית, היחידות, השלבים והמבחנים
  const GRADE = /כית(?:ה|ות)\s+[א-ת]{1,2}[׳']/;
  const all = await newPage({ width: 1280, height: 900 });
  await all.goto(BASE);
  await all.waitForSelector('.units .unit-card');
  const screens = { 'דף הבית': await all.innerHTML('body') };
  const hashes = await all.evaluate(async () => (await import('./units.js')).UNITS.flatMap(u => [u.id, `${u.id}/test`, ...u.steps.map((_, i) => `${u.id}/step-${i + 1}`)]));
  for (const h of hashes) screens[h] = await all.evaluate(x => new Promise(done => { addEventListener('hashchange', () => done(document.body.innerHTML), { once: true }); location.hash = x; }), h);
  for (const [name, html] of Object.entries(screens)) if (GRADE.test(html)) errors.push(`grade shown in ${name}: ${html.match(GRADE)[0]}`);

  await browser.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'UNITS UI OK');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
