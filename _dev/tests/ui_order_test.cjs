// בדיקת מסכים ליחידה "סדר פעולות חשבון": כל מה שב־lib_ui.cjs, ועוד טבלת הצעדים (ההדגשה, קו השבר, המקום של החישוב במחשב ובטלפון),
// שני הילדים שחישבו זה ליד זה, הודעה למי שחישב בסדר לא נכון, הסימנים עם השמות שלהם, שאלות של "האם יש בחישוב שלה טעות", וסיפור עם ציור.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'order-1', title: 'סדר פעולות חשבון', steps: 9, tips: [],
  video: { 1: ['qJIj8aoCkCI', '4:00'], 2: ['qJIj8aoCkCI', '0:40'], 3: ['uYtl1d9eOhs', '2:54'], 4: ['LSBh5nu3CHg', '4:38'], 6: ['dQY_pClvO5c', '1:40'], 7: ['Apyc-MstuGI', '2:15'], 8: ['fMv-Ohilfig', '2:11'] },
  extra: async ({ page, open, fb, good, findQ, cut, overflow, err, OUT, BASE }) => {
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = () => page.click('[data-a="check"]');
    const says = async (re, why) => { if (!re.test(await fb())) err(`${why}: ${await fb()}`); };
    const passes = async why => { if (!(await good())) err(`${why}: ${await fb()}`); };
    // טבלת הצעדים, כמו שהיא נראית: כל החישובים מתחילים באותו מקום, ההסברים מימין, וההדגשה לא נחתכת בין שתי שורות ולא מכסה את קו השבר
    const table = (p, phone) => p.evaluate(phone => [...document.querySelectorAll('.wk')].flatMap(w => {
      const out = [], R = [...w.querySelectorAll('.wk-r')], box = e => e.getBoundingClientRect(), left = R.map(r => box(r.querySelector('.wk-m .m')).left), say = w.textContent.slice(0, 60);
      if (Math.max(...left) - Math.min(...left) > 1.5) out.push(`the calculations do not start at one place (${left.map(Math.round)}): ${say}`);
      if (!phone && R.some(r => { const t = document.createRange(); t.selectNodeContents(r.querySelector('.wk-n')); return t.getBoundingClientRect().left < box(r.querySelector('.wk-m .m')).right + 20; })) out.push('a note too close to its calculation: ' + say);
      for (const e of w.querySelectorAll('.wk-now, .nb')) if (e.getClientRects().length > 1 && getComputedStyle(e).display === 'inline') out.push('parentheses or a highlight on two lines: ' + e.textContent);
      for (const e of w.querySelectorAll('.nu > .wk-now')) { const n = box(e.parentElement), bar = n.bottom - parseFloat(getComputedStyle(e.parentElement).borderBottomWidth); if (box(e).bottom > bar - 1) out.push('the highlight covers the fraction bar: ' + say); }
      for (const e of w.querySelectorAll('.de > .wk-now')) if (box(e).top < box(e.parentElement).top + 1) out.push('the highlight covers the fraction bar: ' + say);
      const last = R[R.length - 1]; if (last.querySelector('.wk-n').textContent !== 'התוצאה' || !last.querySelector('.wk-new')) out.push('the last row: ' + say);
      if (R.slice(0, -1).some(r => r.querySelectorAll('.wk-now').length !== 1)) out.push('one highlight in every row: ' + say);
      return out;
    }), phone);
    const tables = async (p, where, phone = false) => { for (const m of await table(p, phone)) err(`${where}: ${m}`); };

    // ההסברים: נועה ואיתי זה ליד זה, וכל טבלאות הצעדים, במחשב ובטלפון צר
    const narrow = await open({ viewport: { width: 320, height: 700 } });
    for (const [p, name] of [[page, 'desktop'], [narrow, 'phone']]) for (let s = 1; s <= 9; s++) {
      await p.goto(BASE + `#order-1/step-${s}`); await p.waitForSelector('.lesson-card');
      await tables(p, `${name} lesson ${s}`, name === 'phone');
      if (s !== 1) continue;
      const P = await p.$$eval('.pad', l => l.map(e => { const r = e.getBoundingClientRect(); return [r.top, r.left, r.right]; }));
      if (P.length !== 2 || Math.abs(P[0][0] - P[1][0]) > 1 || P[1][2] > P[0][1]) err(`${name}: the two children are not side by side: ${JSON.stringify(P)}`);
    }
    // מי שמחבר לפני שכופל מקבל הסבר, ואחר כך התשובה הנכונה מתקבלת
    let i = await findQ(1, q => /^חשבו:\n\$\d+ \+ \d+ \* \d+\$/.test(q.prompt) && q.known.some(k => /^הכפל בא לפני החיבור/.test(k.msg)));
    await page.fill('input.ans', i.known.find(k => /^הכפל בא לפני החיבור/.test(k.msg)).v); await check(); await says(/הכפל בא לפני החיבור\. קודם מחשבים את/, 'a wrong order'); await shot('01-wrong-order');
    await page.fill('input.ans', i.ans); await check(); await passes('the answer rejected');
    await tables(page, 'question 1');
    // איזו פעולה חסרה: סימן ושם
    i = await findQ(1, q => /^איזו פעולה חסרה/.test(q.prompt));
    const signs = await page.$$eval('.choices .choice', l => l.map(c => c.textContent.replace(/\s+/g, ' ').trim())); if (signs.length !== 4 || !/חיבור/.test(signs[0]) || !/חיסור/.test(signs[1]) || !/כפל/.test(signs[2]) || !/חילוק/.test(signs[3])) err('the four signs: ' + signs);
    await page.click(`.choice[data-k="${i.correct}"]`); await check(); await passes('the sign rejected'); await shot('01-sign');
    // האם יש בחישוב שלה טעות: מספרי השורות בצד, והחישוב במרכז. שלושת המצבים
    for (const k of [0, 1, 2]) {
      i = await findQ(3, [q => /האם יש בחישוב/.test(q.prompt) && q.correct === 0, q => /האם יש בחישוב/.test(q.prompt) && q.correct === 1, q => /האם יש בחישוב/.test(q.prompt) && q.correct === 2][k]);
      const gaps = await page.$$eval('.ln', l => l.map(e => { const [r, n, m] = [e, e.querySelector('.ln-n'), e.querySelector('.m')].map(x => x.getBoundingClientRect()); return [n.left - m.right, Math.abs(m.left + m.right - r.left - r.right) / 2]; }));
      if (gaps.length < 2 || gaps.some(([d, off]) => d < 24 || off > 2)) err('the numbers of the lines: ' + JSON.stringify(gaps));
      await page.click(`.choice[data-k="${(k + 1) % 3}"]`); await check(); if (await good()) err('a wrong choice accepted'); await page.click('[data-a="show"]'); await page.waitForSelector('.sol:not([hidden])'); await tables(page, `mistake ${k}`); await shot(`03-mistake-${k}`);
    }
    // סוגריים בתוך סוגריים וקו שבר: הפתרון במחשב, ואותו דבר בטלפון צר
    for (const [step, pred, name] of [[4, q => /^חשבו:/.test(q.prompt) && q.prompt.length > 38, 'nested'], [5, q => /^חשבו:/.test(q.prompt) && (q.prompt.match(/[-+*]/g) || []).length >= 3, 'bar']]) for (const p of [page, narrow]) {
      i = await findQ(step, pred, p); await p.fill('input.ans', '777'); await p.click('[data-a="check"]'); await p.click('[data-a="show"]'); await p.waitForSelector('.sol:not([hidden]) .wk');
      await tables(p, `${name}, ${p === page ? 'desktop' : 'phone'}`, p !== page); if (await overflow(p)) err(`${name}: horizontal overflow :: ${i.prompt}`); await shot(`0${step}-${name}${p === page ? '' : '-phone'}`, p);
    }
    // סיפור עם ציור של שקיות, וסכום בשקלים
    i = await findQ(9, q => /שקיות\. בכל שקית/.test(q.prompt) && q.kind !== 'choice'); if (!(await page.$('.visual svg')) || (await cut(page)).length) err('the bags'); await page.fill('input.ans', i.ans); await check(); await passes('the story rejected'); await shot('09-bags');
    i = await findQ(9, q => /₪/.test(q.prompt) && q.kind !== 'choice'); if (!/₪/.test(await page.textContent('.answer, .ans-row, .qcard'))) err('no ₪ next to the box'); await page.fill('input.ans', i.ans); await check(); await passes('the price rejected');
    await narrow.context().close();
  },
});
