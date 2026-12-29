// בטלפון שום דבר לא נחתך: בכל היחידות, ברוחב 360 ו־320, בודקים את ההסברים ואת כל סוגי השאלות עם הרמזים והפתרונות.
// node _dev/tests/ui_narrow_test.cjs [כמה שאלות בכל רמה] [מזהה יחידה]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = 'http://127.0.0.1:8765/index.html';
const N = +process.argv[2] || 25, ONLY = process.argv[3];

// רץ בדפדפן. מה יוצא מהכרטיס, או נחתך וצריך לגלול הצידה כדי לראות אותו
const cut = (box, L, R) => {
  const out = [], text = e => e.textContent.replace(/\s+/g, ' ').slice(0, 80);
  for (const s of box.querySelectorAll('.scroll, .sm')) if (s.scrollWidth > s.clientWidth + 1) out.push(`נחתך ${s.scrollWidth - s.clientWidth}px: ${text(s)}`);
  for (const e of box.querySelectorAll('*')) {
    if (e.closest('.scroll, .sm, .sr') || (e.closest('svg') && e.tagName !== 'svg')) continue;
    const r = e.getBoundingClientRect(), over = Math.round(Math.max(L - r.left, r.right - R));
    if (r.width && over > 1) { out.push(`יוצא מהכרטיס ${over}px: ${text(e)}`); break; }
  }
  return out;
};
// רץ בדפדפן. כל סוגי השאלות של יחידה אחת, כל אחת עם הרמזים והפתרון
const questions = async ([id, n, cutSrc]) => {
  const { rich, solHTML, choicesHTML, inputHTML, ineqHTML } = await import('/app.js'), { widgetFor } = await import('/widgets.js'), { unitById } = await import('/units.js');
  const cut = eval(cutSrc), u = unitById(id), bad = {}, host = document.createElement('div');
  host.className = 'practice';
  document.getElementById('app').replaceChildren(host);
  u.steps.forEach((step, k) => {
    for (const lv of [1, 2, 3]) for (let i = 0, bag = {}; i < n; i++) {
      const ex = u.gen[step.gen](lv, { i: i % 10, bag }), W = widgetFor(ex, rich), type = Object.values(bag.last || {})[0] ?? ex.kind;
      host.innerHTML = `<div class="qcard"><div class="prompt">${rich(ex.prompt)}</div>${ex.visual ? `<div class="visual">${ex.visual}</div>` : ''}${W ? W.html : ex.kind === 'choice' ? choicesHTML(ex) : ex.ineq ? ineqHTML(ex) : inputHTML(ex)}${ex.hints.map(h => `<div class="hint"><b>רמז:</b> ${rich(h)}</div>`).join('')}<div class="sol">${solHTML(ex.solution)}</div></div>`;
      if (W) { W.bind(host, { enter() {} }); W.fill(); W.lock(); }
      for (const x of host.querySelectorAll('input.cell')) if (x.scrollWidth > x.clientWidth + 1) bad[`שלב ${k + 1}, ${type}, רמה ${lv}, תיבות`] ??= `המספר לא נכנס לתיבה: ${x.value}`;
      const ans = host.querySelector('#ans'); // התשובה, כמו שהיא מוצגת אחרי "הצגת הפתרון"
      if (ans) { ans.value = ex.ineq ? ex.answer.v.toText() : ex.answerText || ex.answer.toText(); if (ans.scrollWidth > ans.clientWidth + 1) bad[`שלב ${k + 1}, ${type}, רמה ${lv}, תיבת התשובה`] ??= `המספר לא נכנס לתיבה: ${ans.value}`; }
      const r = host.getBoundingClientRect(), pad = parseFloat(getComputedStyle(host).paddingLeft);
      for (const x of cut(host, r.left + pad, r.right - pad)) bad[`שלב ${k + 1}, ${type}, רמה ${lv}`] ??= x;
    }
  });
  return Object.entries(bad).map(([k, v]) => `${id} ${k}: ${v}`);
};

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  let pages = 0;
  const open = async width => {
    const ctx = await browser.newContext({ locale: 'he-IL', viewport: { width, height: 800 } });
    await ctx.route(/youtube|googleapis|gstatic|script\.google/, r => r.abort());
    // הפונקציות שמציירות שאלה הן פנימיות. רק בבדיקה הן נגישות גם מבחוץ
    await ctx.route('**/app.js', async r => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()) + '\nexport { rich, solHTML, choicesHTML, inputHTML, ineqHTML };\n' }); });
    const p = await ctx.newPage();
    await p.addInitScript(() => { window.__BEKESEV_API__ = 'off'; });
    p.on('pageerror', e => errors.push('pageerror: ' + e.message));
    return p;
  };
  await Promise.all([360, 320].map(async w => {
    const p = await open(w);
    await p.goto(BASE);
    await p.waitForSelector('.unit-card');
    const units = (await p.$$eval('.unit-card a', l => l.map(a => a.getAttribute('href').slice(1)))).filter(u => !ONLY || u === ONLY);
    for (const id of units) {
      await p.goto(`${BASE}#${id}`);
      await p.waitForSelector('.steps .step');
      const n = await p.$$eval('.steps .step', l => l.length);
      for (let s = 1; s <= n; s++) {
        await p.goto(`${BASE}#${id}/step-${s}`);
        await p.waitForSelector('#start');
        const r = await p.evaluate(src => [...document.querySelectorAll('.lesson-card, .practice-intro')].flatMap(c => { const b = c.getBoundingClientRect(); return eval(src)(c, b.left, b.right); }), `(${cut})`);
        r.forEach(x => errors.push(`${w}: ${id} שלב ${s}, ההסבר: ${x}`));
        pages++;
      }
      (await p.evaluate(questions, [id, N, `(${cut})`])).forEach(x => errors.push(`${w}: ${x}`));
    }
  }));
  await browser.close();
  console.log(errors.length ? 'NARROW FAILED\n' + errors.join('\n') : `NARROW OK (${pages} pages)`);
  process.exit(errors.length ? 1 : 0);
})();
