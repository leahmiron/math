// בדיקת ממשק ליחידת הביטויים האלגבריים: מסך הבית, מסך היחידה, ההסברים והציורים, כל שלב (שאלה, רמזים, פתרון, תשובות נכונות),
// תשובה שהיא ביטוי (מקשים, מקלדת עברית, ביטוי שאפשר לקצר, טעות נפוצה), מבחן הסיכום, וטלפון במצב כהה.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = 'http://127.0.0.1:8765/index.html';
const OUT = '/home/claude/tests/shots/expressions';
require('fs').mkdirSync(OUT, { recursive: true });
const VIDEO = { 1: ['QWZrdD07Fs8', '3:17'], 3: ['iHc1UOdBTwE', '2:08'], 5: ['s_WukUp4KGQ', '4:54'], 7: ['pLpjvbk2Tx8', '4:32'], 8: ['EK-BZ9Vt9ck', '5:03'] };
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  const open = async opts => {
    const ctx = await browser.newContext({ locale: 'he-IL', ...opts });
    await ctx.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
    const p = await ctx.newPage();
    await p.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
    p.on('pageerror', e => errors.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
    return p;
  };
  const page = await open({ viewport: { width: 1280, height: 900 } });
  const info = (p = page) => p.evaluate(() => {
    const ex = window.__ex, a = ex.answer;
    return { kind: ex.kind, correct: ex.correct, n: ex.choices ? ex.choices.length : 0, expr: ex.expr || null, prompt: ex.prompt, hints: ex.hints.length, visual: !!ex.visual,
      ans: ex.answerText || (a && a.toText ? a.toText() : null), known: (ex.known || []).map(k => ({ v: k.v.toText ? k.v.toText() : String(k.v), msg: k.msg })) };
  });
  async function answer(correct = true) {
    const i = await info();
    if (i.kind === 'choice') await page.click(`.choice[data-k="${correct ? i.correct : (i.correct + 1) % i.n}"]`);
    else await page.fill('input.ans', correct ? i.ans : i.expr ? `99${i.expr.vars[0]} + 98` : '999');
    await page.click('[data-a="check"]');
    return i;
  }
  const fb = () => page.textContent('.fb');
  const good = async () => /נכון|מצוין|יפה|בדיוק|כל הכבוד/.test(await fb()) && !(await page.$('.fb.bad')) && !(await page.$('.fb.info'));
  const start = async (step, p = page) => { await p.goto(BASE + '#'); await p.goto(BASE + `#expressions-1/step-${step}`); await p.click('#start'); await p.waitForSelector('.qcard'); };
  async function findQ(step, pred, tries = 80) {
    for (let k = 0; k < tries; k++) { await start(step); const i = await info(); if (pred(i)) return i; }
    errors.push(`step ${step}: no such question`);
    return null;
  }
  const overflow = p => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  // טקסט שיוצא מגבולות הציור
  const cut = p => p.evaluate(() => [...document.querySelectorAll('.visual svg, .hero-art svg')].flatMap(s => {
    const b = s.getBoundingClientRect();
    return [...s.querySelectorAll('text')].filter(t => { const r = t.getBoundingClientRect(); return r.width && (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 2 || r.bottom > b.bottom + 2); }).map(t => t.textContent);
  }));

  // 1. מסך הבית: היחידה אחרי המספרים השליליים ולפני המשוואות
  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  const titles = await page.$$eval('.unit-card .uc-title', els => els.map(e => e.textContent));
  if (titles.length !== 9 || titles.slice(5, 8).join('|') !== 'מספרים שליליים|ביטויים אלגבריים|משוואות עם נעלם אחד') errors.push('home titles: ' + titles.join('|'));
  await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true });

  // 2. מסך היחידה, והקישור אליה מיחידת המשוואות
  await page.goto(BASE + '#expressions-1');
  await page.waitForSelector('.steps .step');
  const metas = await page.$$eval('.steps .st-meta', els => els.map(e => e.textContent));
  if (metas.length !== 9) errors.push('steps: ' + metas.length);
  metas.forEach((m, k) => { if (!(VIDEO[k + 1] ? m.includes('סרטון ' + VIDEO[k + 1][1]) : /הסבר קצר עם ציורים/.test(m))) errors.push(`step ${k + 1} meta: ${m}`); });
  if ((await page.$$eval('.tip a', els => els.map(a => a.getAttribute('href')))).join('|') !== '#negatives-1') errors.push('tip link');
  if (!(await page.$('.hero-art svg'))) errors.push('no hero art');
  await page.screenshot({ path: `${OUT}/02-unit.png`, fullPage: true });
  await page.goto(BASE + '#equations-1');
  await page.waitForSelector('.tip a');
  if ((await page.$$eval('.tip a', els => els.map(a => a.getAttribute('href')))).join('|') !== '#negatives-1|#expressions-1') errors.push('equations-1 tip links');

  // 3. ההסברים
  for (let s = 1; s <= 9; s++) {
    await page.goto(BASE + `#expressions-1/step-${s}`);
    await page.waitForSelector('.lesson-card');
    const v = VIDEO[s], card = await page.$('.video-card');
    if (!!v !== !!card) errors.push(`step ${s}: video card`);
    if (v && !(await card.innerHTML()).includes(v[0])) errors.push(`step ${s}: wrong video`);
    if (!(v ? /בקיצור/ : /הסבר קצר/).test(await page.textContent('.lesson-card h2'))) errors.push(`step ${s}: lesson heading`);
    if (!(await page.$('.lesson-card svg'))) errors.push(`step ${s}: no picture in the lesson`);
    const c = await cut(page);
    if (c.length) errors.push(`step ${s}: text outside a lesson picture: ${c.join(', ')}`);
    await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-${s}.png` });
  }

  // 4. כל שלב: שאלה עם כל הרמזים, תשובה שגויה והפתרון, ואחר כך תשובות נכונות
  for (let s = 1; s <= 9; s++) {
    await start(s);
    for (let h = 0; h < 6; h++) { const b = await page.$('[data-a="hint"]:not([hidden]):not([disabled])'); if (!b) break; await b.click(); }
    let i = await answer(false);
    if (!(await page.$('.fb.bad'))) errors.push(`step ${s}: a wrong answer was not marked: ${await fb()}`);
    await page.click('[data-a="show"]');
    await page.waitForSelector('.sol:not([hidden])');
    if (i.kind === 'input' && (await page.inputValue('input.ans')) !== i.ans) errors.push(`step ${s}: solution filled ${await page.inputValue('input.ans')}, expected ${i.ans}`);
    await (await page.$('.qcard')).screenshot({ path: `${OUT}/04-step-${s}-solution.png` });
    for (let q = 1; q < 10; q++) {
      await page.click('[data-a="next"]');
      if (await page.$('.result')) break;
      await page.waitForSelector('.qcard');
      i = await info();
      if (i.kind === 'input') {
        const keys = await page.$$eval('.key', els => els.map(e => e.dataset.k));
        if (i.expr && !i.expr.vars.concat(['+', '-']).every(k => keys.includes(k))) errors.push(`step ${s}: keys ${keys.join(' ')}`);
        if (!i.expr && keys.some(k => k !== '-')) errors.push(`step ${s}: keys of a number ${keys.join(' ')}`);
      }
      const c = await cut(page);
      if (c.length) errors.push(`step ${s}: text outside a picture: ${c.join(', ')} :: ${i.prompt}`);
      if (q === 5 || q === 9) await (await page.$('.qcard')).screenshot({ path: `${OUT}/04-step-${s}-q${q + 1}.png` });
      await answer(true);
      if (!(await good())) errors.push(`step ${s} q${q + 1}: correct answer rejected (${i.ans}) ${await fb()}`);
    }
  }

  // 5. כתיבת ביטוי במקשים שעל המסך, ובמקלדת עברית
  let i = await findQ(7, x => x.expr && x.expr.vars.join() === 'x');
  if (i) {
    await page.click('.key[data-k="x"]'); await page.click('.key[data-k="+"]'); await page.click('.key[data-k="-"]');
    if ((await page.inputValue('input.ans')) !== 'x+-') errors.push('on-screen keys wrote ' + await page.inputValue('input.ans'));
    await (await page.$('.qcard')).screenshot({ path: `${OUT}/05-keys.png` });
    await page.fill('input.ans', '');
    await page.type('input.ans', i.ans.replace(/x/g, 'ס'));
    if ((await page.inputValue('input.ans')) !== i.ans) errors.push('Hebrew keyboard wrote ' + await page.inputValue('input.ans'));
    await page.click('[data-a="check"]');
    if (!(await good())) errors.push('Hebrew keyboard answer rejected: ' + await fb());
  }
  // 6. ביטוי שווה שאפשר לקצר: רק בקשה, לא טעות
  i = await findQ(7, x => x.expr && /^\d+x \+ \d+$/.test(x.ans));
  if (i) {
    const [, a, b] = i.ans.match(/^(\d+)x \+ (\d+)$/);
    await page.fill('input.ans', `${a - 1}x + x + ${b}`); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.info')) || !/קצר יותר/.test(await fb())) errors.push('an answer that can be shorter: ' + await fb());
    await (await page.$('.qcard')).screenshot({ path: `${OUT}/06-shorter.png` });
    await page.fill('input.ans', i.ans); await page.click('[data-a="check"]');
    if (!(await good()) || /לא נספרת/.test(await fb())) errors.push('asking for a shorter form should not count as a try: ' + await fb());
  }
  // 7. טעות נפוצה: כופלים רק את האיבר הראשון שבסוגריים
  i = await findQ(8, x => x.expr && x.known.length > 0);
  if (i) {
    await page.fill('input.ans', i.known[0].v); await page.click('[data-a="check"]');
    if (!(await page.$('.fb.bad')) || !(await fb()).includes(i.known[0].msg)) errors.push('known mistake message: ' + await fb());
    await (await page.$('.qcard')).screenshot({ path: `${OUT}/07-known.png` });
  }

  // 8. מבחן הסיכום
  await page.goto(BASE + '#expressions-1/test');
  await page.click('#start');
  for (let q = 0; q < 10; q++) { await page.waitForSelector('.qcard'); await answer(true); await page.click('[data-a="next"]'); }
  await page.waitForSelector('.result');
  if (!/עברת/.test(await page.textContent('.result'))) errors.push('test not passed');
  await page.goto(BASE + '#expressions-1');
  await page.waitForSelector('.steps');
  await page.screenshot({ path: `${OUT}/08-unit-after.png`, fullPage: true });

  // 9. טלפון: מצב כהה, ומסך צר במיוחד
  const mob = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' }), narrow = await open({ viewport: { width: 320, height: 640 } });
  await mob.goto(BASE + '#expressions-1');
  await mob.waitForSelector('.steps');
  await mob.screenshot({ path: `${OUT}/09-mobile-unit.png`, fullPage: true });
  for (let s = 1; s <= 9; s++) for (const [p, name] of [[mob, 'mobile'], [narrow, 'narrow']]) {
    await p.goto(BASE + `#expressions-1/step-${s}`);
    await p.waitForSelector('.lesson-card');
    await p.screenshot({ path: `${OUT}/09-${name}-lesson-${s}.png`, fullPage: true });
    if (await overflow(p)) errors.push(`${name} lesson ${s}: horizontal overflow`);
    for (let k = 0; k < 3; k++) {
      await start(s, p);
      const m = await info(p);
      if (m.kind === 'choice') await p.click(`.choice[data-k="${(m.correct + 1) % m.n}"]`); else await p.fill('input.ans', '999');
      await p.click('[data-a="check"]');
      await p.click('[data-a="show"]');
      await p.waitForSelector('.sol:not([hidden])');
      if (k === 0) await p.screenshot({ path: `${OUT}/10-${name}-step-${s}.png`, fullPage: true });
      if (await overflow(p)) errors.push(`${name} step ${s}: horizontal overflow :: ${m.prompt}`);
    }
  }

  console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'EXPRESSIONS UI OK');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
