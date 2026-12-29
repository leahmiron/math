// בדיקת מסכים משותפת ליחידות האלגברה (אי־שוויונות והיחידות שאחריה): מסך הבית, מסך היחידה, ההסברים והציורים, כל שלב
// (שאלה, רמזים, תשובה שגויה, פתרון, תשובות נכונות), מבחן הסיכום, וטלפון (רגיל, צר ובמצב כהה).
// כל יחידה מוסיפה בדיקות משלה בפונקציה extra.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const HOME = require('./home_titles.cjs');
const BASE = 'http://127.0.0.1:8765/index.html';

// video: { מספר השלב: [מזהה הסרטון, האורך שמוצג] }.  tips: הקישורים ליחידות שלפני.  final: כמה שאלות יש במבחן הסיכום
exports.runUnitUI = async ({ id, title, steps, video, tips, final = 10, extra = async () => {} }) => {
  const OUT = `/home/claude/tests/shots/${id}`;
  require('fs').mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [], err = m => errors.push(m);
  const open = async opts => {
    const ctx = await browser.newContext({ locale: 'he-IL', ...opts });
    await ctx.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
    const p = await ctx.newPage();
    p.setDefaultTimeout(8000);
    await p.addInitScript(() => { window.__debug = true; window.__BEKESEV_API__ = 'off'; });
    p.on('pageerror', e => err('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) err('console: ' + m.text()); });
    return p;
  };
  const page = await open({ viewport: { width: 1280, height: 900 } });
  // מה צריך לדעת על תרגיל (הפונקציה רצה בדפדפן)
  const describe = ex => {
    const a = ex.answer;
    return { kind: ex.kind, correct: ex.correct, n: ex.choices ? ex.choices.length : 0, pics: !!ex.choiceSvg, ineq: ex.ineq || null, op: a && a.op, num: a && a.v && a.v.toText ? a.v.toText() : null,
      grid: ex.grid ? { mode: ex.grid.mode || 'point', pts: a.pts } : null, boxes: ex.boxes ? a.vals.map(v => v.toText()) : null, layout: ex.boxes ? ex.boxes.layout : null, expr: !!ex.expr,
      prompt: ex.prompt, label: ex.label || '', hints: ex.hints.length, visual: !!ex.visual, ans: ex.answerText || (a && a.toText ? a.toText() : null), known: (ex.known || []).map(k => ({ v: k.v.toText ? k.v.toText() : String(k.v), pts: k.v.pts, vals: k.v.vals ? k.v.vals.map(v => v.toText()) : null, msg: k.msg })) };
  };
  const info = (p = page) => p.evaluate(`(${describe})(window.__ex)`);
  // לוחצים על נקודות במערכת הצירים שמסמנים בה: בעכבר, ובטלפון באצבע
  async function mark(p, pts, touch = false) {
    for (const [x, y] of pts) {
      const at = await p.evaluate(async ([x, y]) => {
        await Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))); // השאלה מפסיקה לזוז
        const { geom } = await import('/plane.js'), svg = document.querySelector('.grid-box svg'), G = geom(window.__ex.grid.view);
        svg.scrollIntoView({ block: 'center', behavior: 'instant' });
        let r = svg.getBoundingClientRect(), still = 0; // מחכים שהדף יפסיק לגלול
        while (still < 3) { await new Promise(f => setTimeout(f, 20)); const q = svg.getBoundingClientRect(); still = q.top === r.top && q.left === r.left ? still + 1 : 0; r = q; }
        return [r.left + (G.X(x) * r.width) / G.W, r.top + (G.Y(y) * r.height) / G.H];
      }, [x, y]);
      if (touch) await p.touchscreen.tap(...at); else await p.mouse.click(...at);
    }
  }
  // הנקודות שמסומנות עכשיו, לפי הציור
  const marked = p => p.evaluate(async () => { const { geom } = await import('/plane.js'), G = geom(window.__ex.grid.view); return [...document.querySelectorAll('.grid-box .pl-pt.me, .grid-box .pl-pt.bad')].map(c => { const [x, y] = [+c.getAttribute('cx'), +c.getAttribute('cy')]; return G.at(x, y).join(); }).sort(); });
  const fillBoxes = async (p, vals) => {
    const l = await p.$$('input.cell'); if (l.length !== vals.length) err(`${l.length} boxes, ${vals.length} answers`);
    for (let t = 0; t < 3; t++) { // רגע אחרי שהשאלה מופיעה האתר מעביר את הסמן לתיבה הראשונה, ולכן מוודאים שכל מספר נכתב בתיבה שלו
      for (let k = 0; k < l.length; k++) await l[k].fill(vals[k]);
      if ((await p.$$eval('input.cell', c => c.map(x => x.value))).join() === vals.join()) return;
    }
  };
  // תשובה נכונה או שגויה, לפי סוג השאלה. סוגים חדשים: answerers[סוג](p, i, correct)
  const answerers = {
    choice: (p, i, ok) => p.click(`.choice[data-k="${ok ? i.correct : (i.correct + 1) % i.n}"]`),
    ineq: async (p, i, ok) => { await p.click(`.sign[data-s="${i.op}"]`); await p.fill('input.ans', ok ? i.num : '777'); },
    input: (p, i, ok) => p.fill('input.ans', ok ? i.ans : '777'),
    boxes: (p, i, ok) => fillBoxes(p, ok ? i.boxes : i.boxes.map(() => '777')),
    grid: async (p, i, ok) => {
      if (ok) return mark(p, i.grid.pts, p.touch);
      const off = await p.evaluate(() => { const ex = window.__ex, { x, y, sx = 1, sy = 1 } = ex.grid.view, out = [], n = ex.answer.pts.length; for (let b = y[1]; b >= y[0] && out.length < n; b -= sy) for (let a = x[0]; a <= x[1] && out.length < n; a += sx) if (!ex.answer.has([a, b]) && !(ex.known || []).some(k => k.v.has && k.v.has([a, b]))) { out.push([a, b]); break; } return out; });
      return mark(p, off, p.touch);
    },
  };
  const worth = s => { const [a, b = 1] = s.replace(/,/g, '').split('/'); return a / b; }; // 50,000 ו־50000, 3.5 ו־7/2
  const typeOf = i => (i.kind === 'choice' ? 'choice' : i.ineq ? 'ineq' : i.grid ? 'grid' : i.boxes ? 'boxes' : 'input');
  // אחרי "הצגת הפתרון": התשובה הנכונה כתובה או מסומנת
  async function shown(p, i, where) {
    const t = typeOf(i);
    if (t === 'input' && (await p.inputValue('input.ans')) !== i.ans) err(`${where}: solution filled ${await p.inputValue('input.ans')}, expected ${i.ans}`);
    if (t === 'boxes') { const v = await p.$$eval('input.cell', l => l.map(x => x.value)); if (v.map(worth).join() !== i.boxes.map(worth).join()) err(`${where}: solution filled ${v}, expected ${i.boxes}`); if (await p.$('input.cell:not([readonly])')) err(`${where}: a box stays open after the solution`); }
    if (t === 'grid') { const m = await marked(p); if (m.join(' ') !== i.grid.pts.map(q => q.join()).sort().join(' ')) err(`${where}: solution marked ${m.join(' ')}, expected ${i.grid.pts.join(' ')}`); }
  }
  async function answer(correct = true, p = page) {
    const i = await info(p);
    await answerers[typeOf(i)](p, i, correct);
    await p.click('[data-a="check"]');
    return i;
  }
  const fb = (p = page) => p.textContent('.fb');
  const good = async (p = page) => !!(await p.$('.fb.good')) && !(await p.$('.fb.bad')) && !(await p.$('.fb.info'));
  const start = async (step, p = page) => { await p.goto(BASE + '#'); await p.goto(BASE + `#${id}/step-${step}`); await p.click('#start'); await p.waitForSelector('.qcard'); };
  // פותחים שלב עם שאלה שמתאימה לתנאי, מכל רמה. pred רצה בדפדפן, ולכן היא לא יכולה להשתמש במשתנים של הבדיקה
  async function findQ(step, pred, p = page) {
    await p.goto(BASE + '#');
    const ok = await p.evaluate(`(async () => {
      const { UNITS } = await import('/units.js'), u = UNITS.find(x => x.id === '${id}'), g = u.steps[${step - 1}].gen, f = u.gen[g].__own || u.gen[g];
      for (let i = 0; i < 6000; i++) { const ex = f(1 + (i % 3), { i: i % 10, bag: {} }); if ((${pred})((${describe})(ex))) { let once = ex; u.gen[g] = (lv, ctx) => { const e = once || f(lv, ctx); once = null; return e; }; u.gen[g].__own = f; return true; } }
      return false;
    })()`);
    if (!ok) { err(`step ${step}: no such question: ${pred}`); throw new Error(`step ${step}: no such question: ${pred}`); }
    await start(step, p);
    return info(p);
  }
  const overflow = p => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  // טקסט שיוצא מגבולות הציור
  const cut = p => p.evaluate(() => [...document.querySelectorAll('.visual svg, .hero-art svg, .choices svg, .sol svg, .grid-ans svg')].flatMap(s => {
    const b = s.getBoundingClientRect();
    return [...s.querySelectorAll('text')].filter(t => { const r = t.getBoundingClientRect(); return r.width && (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 2 || r.bottom > b.bottom + 2); }).map(t => t.textContent);
  }));

  // ציורים של צורות (shapes.js): כמה מכל סוג של שאלה, במקום של הציור בכרטיס השאלה. הרוחב של כל תווית נמדד בדפדפן, ולא מוערך.
  // אף תווית לא נחתכת ולא נוגעת בקו, בקו עגול או בתווית אחרת. file: הקובץ של היחידה, art: הציור של היחידה. kinds, least: כמה סוגים וכמה ציורים צריכים להיות
  const measure = ([file, art, id]) => (async () => {
    const mod = await import(`/${file}`), { UNITS } = await import('/units.js'), out = {}, seen = {}, host = document.querySelector('.qcard'), box = document.createElement('div');
    let n = 0, small = Infinity;
    box.className = 'visual'; host.append(box);
    const cross = ([x0, y0, x1, y1], [p, q]) => {
      let a = 0, b = 1;
      for (const [c, d, l, h] of [[p[0], q[0] - p[0], x0, x1], [p[1], q[1] - p[1], y0, y1]]) {
        if (Math.abs(d) < 1e-9) { if (c < l || c > h) return false; continue; }
        const [s, t] = [(l - c) / d, (h - c) / d].sort((u, v) => u - v);
        a = Math.max(a, s); b = Math.min(b, t);
        if (a > b) return false;
      }
      return true;
    };
    const look = (html, name) => {
      box.innerHTML = html;
      for (const s of box.querySelectorAll('svg.an')) {
        n++;
        const bad = m => { out[`${name}: ${m}`] = 1; }, [vx, vy, vw, vh] = s.getAttribute('viewBox').split(' ').map(Number), { width: w, height: h } = s.getBoundingClientRect();
        const T = [...s.querySelectorAll('.an-t, .an-n, .an-cap')].map(t => { const b = t.getBBox(), c = b.y + b.height / 2; return { s: t.textContent, r: [b.x, c - 6, b.x + b.width, c + 6] }; });
        if (Math.max(w, h) < 75 || w > innerWidth - 20) bad(`a picture of ${Math.round(w)} by ${Math.round(h)} pixels`);
        if (T.length) small = Math.min(small, (17 * w) / vw);
        const L = [...s.querySelectorAll('.an-l')].map(l => l.getAttribute('d').match(/-?[\d.]+,-?[\d.]+/g).map(q => q.split(',').map(Number)));
        for (const c of s.querySelectorAll('.ar-c')) { const m = c.getTotalLength(), P = Array.from({ length: 73 }, (_, i) => { const q = c.getPointAtLength((m * i) / 72); return [q.x, q.y]; }); P.slice(1).forEach((q, i) => L.push([P[i], q])); }
        T.forEach((t, i) => {
          const [x0, y0, x1, y1] = t.r;
          if (x0 < vx - 0.5 || x1 > vx + vw + 0.5 || y0 < vy - 0.5 || y1 > vy + vh + 0.5) bad(`"${t.s}" is cut`);
          if (L.some(l => cross([x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5], l))) bad(`a line crosses "${t.s}"`);
          for (const u of T.slice(i + 1)) if (Math.min(u.r[2], x1) - Math.max(u.r[0], x0) > 0 && Math.min(u.r[3], y1) - Math.max(u.r[1], y0) > 0) bad(`"${t.s}" and "${u.s}" cover each other`);
        });
      }
    };
    for (const [g, f] of Object.entries(mod.GEN)) for (const lv of [1, 2, 3]) for (let i = 0, bag = {}; i < 240; i++) {
      if (i % 10 === 0) bag = {};
      const ex = f(lv, { i: i % 10, bag }), k = `${g} ${ex.check.k}`;
      if ((seen[k] = (seen[k] || 0) + 1) > 6) continue;
      for (const h of [ex.visual, ...(ex.choiceSvg ? ex.choices : []), ...ex.solution.map(s => s.svg)]) if (h) look(h, k);
    }
    UNITS.find(u => u.id === id).steps.forEach((s, i) => s.lesson.forEach(b => { if (b.svg) look(b.svg, `lesson ${i + 1}`); }));
    look(mod[art](), 'the unit');
    box.outerHTML = '';
    return { bad: Object.keys(out), n, kinds: Object.keys(seen).length, small: Math.round(small * 10) / 10 };
  })();
  // step: שלב שיש בו שאלה עם ציור. המקום של הציור בכרטיס שלה הוא המקום שבו נמדדים כל הציורים
  const pictures = async ({ file, art, kinds, least }, { page: wide, narrow, step }) => {
    for (const [p, where, min] of [[wide, 'desktop', 17], [narrow, 'phone', 10.5]]) {
      await findQ(step, q => q.visual, p);
      const r = await p.evaluate(measure, [file, art, id]);
      r.bad.slice(0, 12).forEach(m => err(`${where}, ${m}`));
      if (r.kinds < kinds || r.n < least) err(`${where}: only ${r.n} pictures of ${r.kinds} kinds`);
      if (r.small < min) err(`${where}: letters of ${r.small} pixels in a picture`);
      console.log(`${where}: ${r.n} pictures of ${r.kinds} kinds, letters of at least ${r.small} pixels`);
    }
  };

  // כמה דפים במקביל, כדי שהבדיקה תהיה מהירה
  const inParallel = async (jobs, width) => { const q = jobs.slice(); await Promise.all(Array.from({ length: Math.min(width, q.length) }, async () => { while (q.length) { try { await q.shift()(); } catch (e) { err('stopped: ' + e.stack.split('\n').filter(l => /Error|Timeout|waiting for|tests\//.test(l)).slice(0, 5).join(' | ')); } } })); };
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
      if (!(await page.$('.lesson-card svg, .lesson-card .tbl'))) err(`step ${s}: no picture and no table in the lesson`);
      const c = await cut(page);
      if (c.length) err(`step ${s}: text outside a lesson picture: ${c.join(', ')}`);
      await (await page.$('.lesson-card')).screenshot({ path: `${OUT}/03-lesson-${s}.png` });
    }

    // 4. הבדיקות של היחידה עצמה
    await extra({ page, open, info, answer, answerers, mark, marked, fillBoxes, shown, fb, good, start, findQ, overflow, cut, pictures, err, OUT, BASE });

    // 5. מבחן הסיכום
    await page.goto(BASE + `#${id}/test`);
    await page.click('#start');
    for (let q = 0; q < final; q++) { await page.waitForSelector('.qcard'); await answer(true); if (!(await good())) err(`test q${q + 1}: ${await fb()} :: ${(await info()).prompt}`); await page.click('[data-a="next"]'); }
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
    await shown(p, i, `step ${s}`);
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
    p.touch = name === 'mobile';
    if (s === 1) { await p.goto(BASE + `#${id}`); await p.waitForSelector('.steps'); await p.screenshot({ path: `${OUT}/09-${name}-unit.png`, fullPage: true }); }
    await p.goto(BASE + `#${id}/step-${s}`);
    await p.waitForSelector('.lesson-card');
    await p.screenshot({ path: `${OUT}/09-${name}-lesson-${s}.png`, fullPage: true });
    if (await overflow(p)) err(`${name} lesson ${s}: horizontal overflow`);
    for (let k = 0; k < 4; k++) {
      await start(s, p);
      const m = await answer(false, p);
      if (!(await p.$('.fb.bad'))) err(`${name} step ${s}: a wrong answer was not marked: ${await fb(p)} :: ${m.prompt}`);
      await p.click('[data-a="show"]');
      await p.waitForSelector('.sol:not([hidden])');
      await shown(p, m, `${name} step ${s}`);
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
