// בדיקת מסכים משותפת ליחידות האלגברה (אי־שוויונות והיחידות שאחריה): מסך הבית, מסך היחידה, ההסברים והציורים, כל שלב
// (שאלה, רמזים, תשובה שגויה, פתרון, תשובות נכונות), מבחן הסיכום, וטלפון (רגיל, צר ובמצב כהה).
// כל יחידה מוסיפה בדיקות משלה בפונקציה extra.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const HOME = require('./home_titles.cjs');
const BASE = 'http://127.0.0.1:8765/index.html';

// video: { מספר השלב: [מזהה הסרטון, האורך שמוצג] }.  tips: הקישורים ליחידות שלפני
exports.runUnitUI = async ({ id, title, steps, video, tips, extra = async () => {} }) => {
  const OUT = `/home/claude/tests/shots/${id}`;
  require('fs').mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [], err = m => errors.push(m);
  const open = async opts => {
    const ctx = await browser.newContext({ locale: 'he-IL', ...opts });
    await ctx.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
    const p = await ctx.newPage();
    await p.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
    p.on('pageerror', e => err('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) err('console: ' + m.text()); });
    return p;
  };
  const page = await open({ viewport: { width: 1280, height: 900 } });
  const info = (p = page) => p.evaluate(() => {
    const ex = window.__ex, a = ex.answer;
    return { kind: ex.kind, correct: ex.correct, n: ex.choices ? ex.choices.length : 0, pics: !!ex.choiceSvg, ineq: ex.ineq || null, op: a && a.op, num: a && a.v && a.v.toText ? a.v.toText() : null,
      grid: ex.grid ? { kind: ex.grid.kind || 'point', pts: ex.grid.answer } : null, pair: ex.pair ? { x: a.x.toText(), y: a.y.toText() } : null, fill: ex.fill ? ex.fill.answers.map(String) : null, line: ex.line || null,
      prompt: ex.prompt, hints: ex.hints.length, visual: !!ex.visual, ans: ex.answerText || (a && a.toText ? a.toText() : null), known: (ex.known || []).map(k => ({ v: k.v.toText ? k.v.toText() : String(k.v), msg: k.msg })) };
  });
  // תשובה נכונה או שגויה, לפי סוג השאלה. סוגים חדשים: answerers[סוג](p, i, correct)
  const answerers = {
    choice: (p, i, ok) => p.click(`.choice[data-k="${ok ? i.correct : (i.correct + 1) % i.n}"]`),
    ineq: async (p, i, ok) => { await p.click(`.sign[data-s="${i.op}"]`); await p.fill('input.ans', ok ? i.num : '777'); },
    input: (p, i, ok) => p.fill('input.ans', ok ? i.ans : '777'),
  };
  const typeOf = i => (i.kind === 'choice' ? 'choice' : i.ineq ? 'ineq' : i.grid ? 'grid' : i.pair ? 'pair' : i.fill ? 'fill' : i.line ? 'line' : 'input');
  async function answer(correct = true, p = page) {
    const i = await info(p);
    await answerers[typeOf(i)](p, i, correct);
    await p.click('[data-a="check"]');
    return i;
  }
  const fb = (p = page) => p.textContent('.fb');
  const good = async (p = page) => !!(await p.$('.fb.good')) && !(await p.$('.fb.bad')) && !(await p.$('.fb.info'));
  const start = async (step, p = page) => { await p.goto(BASE + '#'); await p.goto(BASE + `#${id}/step-${step}`); await p.click('#start'); await p.waitForSelector('.qcard'); };
  async function findQ(step, pred, tries = 80, p = page) {
    for (let k = 0; k < tries; k++) { await start(step, p); const i = await info(p); if (pred(i)) return i; }
    err(`step ${step}: no such question`);
    return null;
  }
  const overflow = p => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  // טקסט שיוצא מגבולות הציור
  const cut = p => p.evaluate(() => [...document.querySelectorAll('.visual svg, .hero-art svg, .choices svg, .sol svg, .grid-ans svg')].flatMap(s => {
    const b = s.getBoundingClientRect();
    return [...s.querySelectorAll('text')].filter(t => { const r = t.getBoundingClientRect(); return r.width && (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 2 || r.bottom > b.bottom + 2); }).map(t => t.textContent);
  }));

  // כמה דפים במקביל, כדי שהבדיקה תהיה מהירה
  const inParallel = async (jobs, width) => { const q = jobs.slice(); await Promise.all(Array.from({ length: Math.min(width, q.length) }, async () => { while (q.length) await q.shift()(); })); };
  const range = Array.from({ length: steps }, (_, k) => k + 1);

  // 1. מסך הבית
  const screens = async () => {
    await page.goto(BASE);
    await page.waitForSelector('.unit-card');
    const titles = await page.$$eval('.unit-card .uc-title', els => els.map(e => e.textContent));
    if (titles.join('|') !== HOME.join('|')) err('home titles: ' + titles.join('|'));
    await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: true });

    // 2. מסך היחידה
    await page.goto(BASE + `#${id}`);
    await page.waitForSelector('.steps .step');
    if ((await page.textContent('h1')).trim() !== title) err('unit title: ' + await page.textContent('h1'));
    const metas = await page.$$eval('.steps .st-meta', els => els.map(e => e.textContent));
    if (metas.length !== steps) err('steps: ' + metas.length);
    metas.forEach((m, k) => { if (!(video[k + 1] ? m.includes('סרטון ' + video[k + 1][1]) : /הסבר קצר עם ציורים/.test(m))) err(`step ${k + 1} meta: ${m}`); });
    const links = (await page.$$eval('.tip a', els => els.map(a => a.getAttribute('href')))).join('|');
    if (links !== tips.join('|')) err('tip links: ' + links);
    if (!(await page.$('.hero-art svg'))) err('no hero art');
    if ((await cut(page)).length) err('text outside the hero picture: ' + (await cut(page)).join(', '));
    await page.screenshot({ path: `${OUT}/02-unit.png`, fullPage: true });

    // 3. ההסברים
    for (const s of range) {
      await page.goto(BASE + `#${id}/step-${s}`);
      await page.waitForSelector('.lesson-card');
      const v = video[s], card = await page.$('.video-card');
      if (!!v !== !!card) err(`step ${s}: video card`);
      if (v && !(await card.innerHTML()).includes(v[0])) err(`step ${s}: wrong video`);
      if (!(v ? /בקיצור/ : /הסבר קצר/).test(await page.textContent('.lesson-card h2'))) err(`step ${s}: lesson heading`);
      if (!(await page.$('.lesson-card svg'))) err(`step ${s}: no picture in the lesson`);
      const c = await cut(page);
      if (c.length) err(`step ${s}: text outside a lesson picture: ${c.join(', ')}`);
      await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-${s}.png` });
    }

    // 4. הבדיקות של היחידה עצמה
    await extra({ page, open, info, answer, answerers, fb, good, start, findQ, overflow, cut, err, OUT, BASE });

    // 5. מבחן הסיכום
    await page.goto(BASE + `#${id}/test`);
    await page.click('#start');
    for (let q = 0; q < 10; q++) { await page.waitForSelector('.qcard'); await answer(true); if (!(await good())) err(`test q${q + 1}: ${await fb()} :: ${(await info()).prompt}`); await page.click('[data-a="next"]'); }
    await page.waitForSelector('.result');
    if (!/עברת/.test(await page.textContent('.result'))) err('test not passed');
    await page.goto(BASE + `#${id}`);
    await page.waitForSelector('.steps');
    await page.screenshot({ path: `${OUT}/08-unit-after.png`, fullPage: true });
  };

  // 6. כל שלב: שאלה עם כל הרמזים, תשובה שגויה והפתרון, ואחר כך תשובות נכונות
  const practice = s => async () => {
    const p = await open({ viewport: { width: 1280, height: 900 } });
    await start(s, p);
    for (let h = 0; h < 6; h++) { const b = await p.$('[data-a="hint"]:not([hidden]):not([disabled])'); if (!b) break; await b.click(); }
    let i = await answer(false, p);
    if (!(await p.$('.fb.bad'))) err(`step ${s}: a wrong answer was not marked: ${await fb(p)} :: ${i.prompt}`);
    await p.click('[data-a="show"]');
    await p.waitForSelector('.sol:not([hidden])');
    if (typeOf(i) === 'input' && (await p.inputValue('input.ans')) !== i.ans) err(`step ${s}: solution filled ${await p.inputValue('input.ans')}, expected ${i.ans}`);
    await (await p.$('.qcard')).screenshot({ path: `${OUT}/04-step-${s}-solution.png` });
    for (let q = 1; q < 10; q++) {
      await p.click('[data-a="next"]');
      if (await p.$('.result')) break;
      await p.waitForSelector('.qcard');
      i = await info(p);
      let c = await cut(p);
      if (c.length) err(`step ${s}: text outside a picture: ${c.join(', ')} :: ${i.prompt}`);
      if (q === 3 || q === 5 || q === 8) await (await p.$('.qcard')).screenshot({ path: `${OUT}/04-step-${s}-q${q + 1}.png` });
      await answer(true, p);
      if (!(await good(p))) err(`step ${s} q${q + 1}: correct answer rejected (${i.ans}) ${await fb(p)} :: ${i.prompt}`);
      if (q === 6) { const b = await p.$('[data-a="show"]:not([hidden])'); if (b) { await b.click(); c = await cut(p); if (c.length) err(`step ${s}: text outside a solution picture: ${c.join(', ')} :: ${i.prompt}`); } }
    }
    await p.context().close();
  };

  // 7. טלפון: מצב כהה, ומסך צר במיוחד
  const phone = (s, name) => async () => {
    const p = await open(name === 'mobile' ? { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true } : { viewport: { width: 320, height: 640 } });
    if (s === 1) { await p.goto(BASE + `#${id}`); await p.waitForSelector('.steps'); await p.screenshot({ path: `${OUT}/09-${name}-unit.png`, fullPage: true }); }
    await p.goto(BASE + `#${id}/step-${s}`);
    await p.waitForSelector('.lesson-card');
    await p.screenshot({ path: `${OUT}/09-${name}-lesson-${s}.png`, fullPage: true });
    if (await overflow(p)) err(`${name} lesson ${s}: horizontal overflow`);
    for (let k = 0; k < 4; k++) {
      await start(s, p);
      const m = await answer(false, p);
      await p.click('[data-a="show"]');
      await p.waitForSelector('.sol:not([hidden])');
      if (k < 2) await p.screenshot({ path: `${OUT}/10-${name}-step-${s}-${k}.png`, fullPage: true });
      if (await overflow(p)) err(`${name} step ${s}: horizontal overflow :: ${m.prompt}`);
    }
    await p.context().close();
  };
  await inParallel([screens, ...range.map(practice), ...range.flatMap(s => [phone(s, 'mobile'), phone(s, 'narrow')])], 4);

  console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : `${id} UI OK`);
  await browser.close();
  process.exit(errors.length ? 1 : 0);
};
