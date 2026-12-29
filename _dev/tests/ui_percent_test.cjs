// בדיקת ממשק לשתי יחידות האחוזים: מסך הבית, מסכי היחידות, ההסברים, כל שלב (שאלה, פתרון, תשובות נכונות),
// סימן האחוז ליד התיבה, תשובה עם %, טעויות נפוצות, מבחני הסיכום, וטלפון במצב כהה.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const HOME = require('./home_titles.cjs');
const BASE = 'http://127.0.0.1:8765/index.html';
const OUT = '/home/claude/tests/shots/percent';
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
    return { kind: ex.kind, correct: ex.correct, n: ex.choices ? ex.choices.length : 0, want: ex.want || {}, dot: !!ex.dot, pct: !!ex.pct, suffix: ex.suffix || '',
      ans: ex.answerText || (a && a.toText ? a.toText() : null), text: a && a.toText ? a.toText() : null, known: (ex.known || []).map(k => k.v.valueOf()) };
  });
  async function answer(correct = true) {
    const i = await info();
    if (i.kind === 'choice') await page.click(`.choice[data-k="${correct ? i.correct : (i.correct + 1) % i.n}"]`);
    else await page.fill('input.ans', correct ? i.ans : '999');
    await page.click('[data-a="check"]');
    return i;
  }
  const fb = () => page.textContent('.fb');
  const good = async () => /נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(await fb());
  async function findQ(unit, step, pred, tries = 60) {
    for (let k = 0; k < tries; k++) {
      await page.goto(BASE + '#');
      await page.goto(BASE + `#${unit}/step-${step}`);
      await page.click('#start');
      await page.waitForSelector('.qcard');
      const i = await info();
      if (pred(i)) return i;
    }
    return null;
  }

  // 1. מסך הבית
  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  const titles = await page.$$eval('.unit-card .uc-title', els => els.map(e => e.textContent));
  if (titles.join('|') !== HOME.join('|')) errors.push('home titles: ' + titles.join('|'));
  await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true });

  // 2. מסכי היחידות
  for (const [u, n, tip, metaRe] of [['percent-1', 5, '#decimals', [/סרטון 3:01/, /סרטון 3:33/, /סרטון 1:22/, /הסבר קצר/, /הסבר קצר/]], ['percent-2', 5, '#percent-1', [/הסבר קצר/, /הסבר קצר/, /הסבר קצר/, /סרטון 6:19/, /הסבר קצר/]]]) {
    await page.goto(BASE + '#' + u);
    await page.waitForSelector('.steps .step');
    const steps = await page.$$eval('.steps .step', els => els.length);
    if (steps !== n) errors.push(`${u}: ${steps} steps`);
    const links = await page.$$eval('.tip a', els => els.map(a => a.getAttribute('href')));
    if (links.join('|') !== tip) errors.push(`${u} tips: ` + links.join('|'));
    if (!(await page.$('.hero-art svg'))) errors.push(`${u}: no hero art`);
    const metas = await page.$$eval('.steps .st-meta', els => els.map(e => e.textContent));
    metaRe.forEach((re, k) => { if (!re.test(metas[k])) errors.push(`${u} step ${k + 1} meta: ${metas[k]}`); });
    const lead = await page.textContent('.hero .lead');
    if (u === 'percent-1' ? !/ברוב השלבים צופים/.test(lead) : !/בשלב אחד צופים .* ובשאר השלבים קוראים/.test(lead)) errors.push(`${u} lead: ${lead}`);
    await page.screenshot({ path: `${OUT}/02-${u}.png`, fullPage: true });
  }

  // 3. ההסברים
  await page.goto(BASE + '#percent-1/step-1');
  await page.waitForSelector('.lesson-card');
  if (!(await page.$('.video-card'))) errors.push('A1: no video');
  if (!/בקיצור/.test(await page.textContent('.lesson-card h2'))) errors.push('A1: summary heading');
  if (!(await page.$('.lesson-card table.tbl')) || (await page.$$('.lesson-card table.tbl tbody tr')).length !== 6) errors.push('A1: table');
  if ((await page.$$('.lesson-card svg')).length !== 2) errors.push('A1: lesson pictures');
  await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-A1.png` });
  await page.goto(BASE + '#percent-1/step-3');
  await page.waitForSelector('.lesson-card');
  const src = await page.$eval('.video-card iframe, .video-card a', el => el.getAttribute('src') || el.getAttribute('href')).catch(() => '');
  if (src && /embed/.test(src) && !/end=82/.test(src)) errors.push('A3: video end: ' + src);
  await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-A3.png` });
  for (const s of [4, 5]) {
    await page.goto(BASE + `#percent-1/step-${s}`);
    await page.waitForSelector('.lesson-card');
    if (await page.$('.video-card')) errors.push(`A${s}: shows a video card`);
    if (!/הסבר קצר/.test(await page.textContent('.lesson-card h2'))) errors.push(`A${s}: heading`);
    if (!/קראתי את ההסבר/.test(await page.textContent('#start'))) errors.push(`A${s}: start button`);
    if ((await page.$$('.lesson-card svg')).length !== 1) errors.push(`A${s}: lesson picture`);
    await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-A${s}.png` });
  }
  for (const s of [1, 2, 3, 4, 5]) {
    await page.goto(BASE + `#percent-2/step-${s}`);
    await page.waitForSelector('.lesson-card');
    if ((s === 4) !== !!(await page.$('.video-card'))) errors.push(`B${s}: video card`);
    await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-B${s}.png` });
  }
  if ((await page.$$eval('.lesson-card svg', e => e.length)) !== 0) errors.push('B5: unexpected picture');

  // 4. כל שלב: שאלה שגויה והפתרון, ואחר כך תשובות נכונות
  const shotPct = { done: false }, shotShekel = { done: false };
  for (const u of ['percent-1', 'percent-2']) for (let s = 1; s <= 5; s++) {
    await page.goto(BASE + '#');
    await page.goto(BASE + `#${u}/step-${s}`);
    await page.click('#start');
    await page.waitForSelector('.qcard');
    let i = await answer(false);
    await page.click('[data-a="show"]');
    await page.waitForSelector('.sol:not([hidden])');
    if (i.kind === 'input') {
      const shown = await page.inputValue('input.ans');
      if (shown !== i.ans) errors.push(`${u} step ${s}: solution filled ${shown}, expected ${i.ans}`);
    }
    for (let q = 1; q < 10; q++) {
      await page.click('[data-a="next"]');
      if (await page.$('.result')) break;
      await page.waitForSelector('.qcard');
      i = await info();
      if (i.kind === 'input') {
        const keys = await page.$$eval('.key', els => els.map(e => e.dataset.k));
        if (keys.includes('-')) errors.push(`${u} step ${s}: minus key shown`);
        const bare = await page.evaluate(() => !!window.__ex.noKeys); // סופרים דברים שלמים, למשל תלמידים: בלי מקשים
        if (bare ? keys.length : i.want.form === 'dec' && (!keys.includes('.') || keys.includes('/'))) errors.push(`${u} step ${s}: keys ${keys.join(' ')}`);
        if (i.want.simplest && (!keys.includes('/') || keys.includes('.'))) errors.push(`${u} step ${s}: fraction keys ${keys.join(' ')}`);
        await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {})))); // השאלה מפסיקה לזוז לפני שמודדים
        const [box, sign] = await page.evaluate(() => ['input.ans', '.suffix.pct'].map(q => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && { l: r.left, r: r.right, y: r.top + r.height / 2, t: e.textContent }; })); // שתי המדידות ביחד, כי הדף אולי עוד גולל
        if (i.pct) {
          if (!sign || sign.t !== '%') errors.push(`${u} step ${s}: no % sign`);
          else if (sign.l < box.r - 1 || sign.l > box.r + 30 || Math.abs(sign.y - box.y) > 12) errors.push(`${u} step ${s}: % sign not right of the box ${JSON.stringify([sign, box])}`);
          if (!shotPct.done) { shotPct.done = true; await (await page.$('.qcard')).screenshot({ path: `${OUT}/04-pct-question.png` }); }
        } else if (await page.$('.suffix.pct')) errors.push(`${u} step ${s}: % sign on a non-percent answer`);
        if (i.suffix === '₪') {
          const sh = await page.$eval('.suffix:not(.pct)', e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right }; });
          if (sh.r > box.l + 1) errors.push(`${u} step ${s}: ₪ should be left of the box`);
          if (!shotShekel.done) { shotShekel.done = true; await (await page.$('.qcard')).screenshot({ path: `${OUT}/04-shekel-question.png` }); }
        }
      }
      await answer(true);
      if (!(await good())) errors.push(`${u} step ${s} q${q + 1}: correct answer rejected (${i.ans}) ${await fb()}`);
    }
  }

  // 5. תשובה עם סימן האחוז מתקבלת, ושבר עשרוני במקום אחוזים מקבל הסבר
  let i = await findQ('percent-1', 1, x => x.kind === 'input' && x.pct);
  if (!i) errors.push('no percent question');
  else {
    await page.fill('input.ans', `${i.ans}%`); await page.click('[data-a="check"]');
    if (!(await good())) errors.push('answer with % rejected: ' + await fb());
  }
  i = await findQ('percent-1', 5, x => x.kind === 'input' && x.pct);
  if (i) {
    await page.fill('input.ans', String(+i.ans / 100)); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.bad')) || !/פי 100/.test(await fb())) errors.push('decimal instead of percent: ' + await fb());
    await page.screenshot({ path: `${OUT}/05-known-decimal.png` });
  }
  // 6. סימן אחוז בשאלה שהתשובה שלה לא באחוזים: רק בקשה, לא טעות
  i = await findQ('percent-1', 3, x => x.kind === 'input' && !x.pct);
  if (i) {
    await page.fill('input.ans', `${i.ans}%`); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.info')) || !/בלי הסימן/.test(await fb())) errors.push('% on a non-percent answer: ' + await fb());
    await page.fill('input.ans', i.ans); await page.click('[data-a="check"]');
    if (!(await good()) || /לא נספרת/.test(await fb())) errors.push('% nudge should not count as a try: ' + await fb());
  }
  // 7. טעות נפוצה: חישבו את האחוזים מהמספר הלא נכון
  i = await findQ('percent-2', 3, x => x.kind === 'input' && x.known.length > 0);
  if (i) {
    await page.fill('input.ans', String(i.known[0])); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.bad')) || (await fb()).length < 30) errors.push('known mistake message: ' + await fb());
    await page.screenshot({ path: `${OUT}/05-known-change.png` });
  }

  // 8. מבחני הסיכום
  for (const u of ['percent-1', 'percent-2']) {
    await page.goto(BASE + `#${u}/test`);
    await page.click('#start');
    for (let q = 0; q < 10; q++) { await page.waitForSelector('.qcard'); await answer(true); await page.click('[data-a="next"]'); }
    await page.waitForSelector('.result');
    if (!/עברת/.test(await page.textContent('.result'))) errors.push(`${u}: test not passed`);
  }
  await page.goto(BASE + '#percent-1');
  await page.waitForSelector('.steps');
  await page.screenshot({ path: `${OUT}/06-unit-after.png`, fullPage: true });

  // 9. טלפון ומצב כהה
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'he-IL', colorScheme: 'dark' });
  await mob.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
  const m = await mob.newPage();
  await m.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
  m.on('pageerror', e => errors.push('mobile pageerror: ' + e.message));
  for (const [u, s] of [['percent-1', 1], ['percent-1', 4], ['percent-2', 2]]) {
    await m.goto(BASE + `#${u}/step-${s}`);
    await m.waitForSelector('.lesson-card');
    await m.screenshot({ path: `${OUT}/07-mobile-lesson-${u}-${s}.png`, fullPage: true });
    if (await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) errors.push(`mobile ${u} lesson ${s}: horizontal overflow`);
  }
  for (const [u, s] of [['percent-1', 2], ['percent-2', 4], ['percent-2', 5]]) {
    await m.goto(BASE + '#');
    await m.goto(BASE + `#${u}/step-${s}`);
    await m.click('#start');
    await m.waitForSelector('.qcard');
    await m.evaluate(() => { const ex = window.__ex; if (ex.kind === 'choice') document.querySelectorAll('.choice')[(ex.correct + 1) % ex.choices.length].click(); else document.querySelector('input.ans').value = '999'; });
    await m.click('[data-a="check"]');
    await m.click('[data-a="show"]');
    await m.waitForSelector('.sol:not([hidden])');
    await m.screenshot({ path: `${OUT}/08-mobile-${u}-${s}.png`, fullPage: true });
    if (await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) errors.push(`mobile ${u} step ${s}: horizontal overflow`);
  }

  console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'PERCENT UI OK');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
