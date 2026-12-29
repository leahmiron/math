// בדיקת מסכים ליחידה "זוויות": כל מה שב־lib_ui.cjs, ועוד הציורים של כל סוגי השאלות עם הגודל האמיתי של האותיות (אף מספר לא נוגע בקו או במספר אחר,
// ובטלפון צר הכול נשאר קריא), שני ציורים זה ליד זה, קריאה מהשורה הלא נכונה של מד־הזווית, טבלה עם שלוש תיבות, חישוב מתחת לציור, ו"x =" ליד התיבה.
const { runUnitUI } = require('./lib_ui.cjs');
runUnitUI({
  id: 'angles-1', title: 'זוויות', steps: 11, final: 12, tips: ['#equations-1'],
  video: { 1: ['XOWm034pb3c', '3:33'], 2: ['shr0TEj6STE', '3:49'], 3: ['A33VhwqNN1o', '3:12'], 4: ['K3ObhfdxCQ0', '2:56'], 5: ['K3ObhfdxCQ0', '1:32'], 7: ['oyQLyRnV4Nk', '3:25'], 8: ['asT1LJvHXkg', '3:03'], 10: ['-_2WOH80jVg', '1:34'], 11: ['w6rh4LuxpnM', '6:05'] },
  extra: async ({ page, open, fb, good, findQ, cut, overflow, err, OUT }) => {
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = (p = page) => p.click('[data-a="check"]');
    const says = async (re, why, p = page) => { if (!re.test(await fb(p))) err(`${why}: ${await fb(p)}`); };
    const passes = async (why, p = page) => { if (!(await good(p))) err(`${why}: ${await fb(p)}`); };
    const narrow = await open({ viewport: { width: 320, height: 700 } });

    // כמה ציורים מכל סוג של שאלה, במקום של הציור בכרטיס השאלה. הרוחב של כל תווית נמדד בדפדפן, ולא מוערך
    const pictures = p => p.evaluate(async () => {
      const { GEN, artAn } = await import('/angles.js'), { UNITS } = await import('/units.js'), out = {}, seen = {}, host = document.querySelector('.qcard'), box = document.createElement('div');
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
          if (Math.max(w, h) < 80 || w > innerWidth - 20) bad(`a picture of ${Math.round(w)} by ${Math.round(h)} pixels`);
          if (T.length) small = Math.min(small, (17 * w) / vw);
          const L = [...s.querySelectorAll('.an-l')].map(l => l.getAttribute('d').match(/-?[\d.]+,-?[\d.]+/g).map(q => q.split(',').map(Number)));
          T.forEach((t, i) => {
            const [x0, y0, x1, y1] = t.r;
            if (x0 < vx - 0.5 || x1 > vx + vw + 0.5 || y0 < vy - 0.5 || y1 > vy + vh + 0.5) bad(`"${t.s}" is cut`);
            if (L.some(l => cross([x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5], l))) bad(`a line crosses "${t.s}"`);
            for (const u of T.slice(i + 1)) if (Math.min(u.r[2], x1) - Math.max(u.r[0], x0) > 0 && Math.min(u.r[3], y1) - Math.max(u.r[1], y0) > 0) bad(`"${t.s}" and "${u.s}" cover each other`);
          });
        }
      };
      for (const [g, f] of Object.entries(GEN)) for (const lv of [1, 2, 3]) for (let i = 0, bag = {}; i < 240; i++) {
        if (i % 10 === 0) bag = {};
        const ex = f(lv, { i: i % 10, bag }), k = `${g} ${ex.check.k}`;
        if ((seen[k] = (seen[k] || 0) + 1) > 6) continue;
        for (const h of [ex.visual, ...(ex.choiceSvg ? ex.choices : []), ...ex.solution.map(s => s.svg)]) if (h) look(h, k);
      }
      UNITS.find(u => u.id === 'angles-1').steps.forEach((s, i) => s.lesson.forEach(b => { if (b.svg) look(b.svg, `lesson ${i + 1}`); }));
      look(artAn(), 'the unit');
      box.outerHTML = '';
      return { bad: Object.keys(out), n, kinds: Object.keys(seen).length, small: Math.round(small * 10) / 10 };
    });
    for (const [p, where, least] of [[page, 'desktop', 17], [narrow, 'phone', 10.5]]) {
      await findQ(4, q => q.visual, p);
      const r = await pictures(p);
      r.bad.slice(0, 12).forEach(m => err(`${where}, ${m}`));
      if (r.kinds < 100 || r.n < 800) err(`${where}: only ${r.n} pictures of ${r.kinds} kinds`);
      if (r.small < least) err(`${where}: letters of ${r.small} pixels in a picture`);
      console.log(`${where}: ${r.n} pictures of ${r.kinds} kinds, letters of at least ${r.small} pixels`);
    }

    // שתי זוויות זה ליד זה: במחשב באותה שורה, ולכל אחת כיתוב מתחתיה. בטלפון צר הן יכולות לרדת שורה, ושום דבר לא נחתך
    for (const p of [page, narrow]) {
      const i = await findQ(1, q => /^איזו זווית גדולה יותר/.test(q.prompt), p);
      const R = await p.$$eval('.qcard .an-row > div', l => l.map(e => { const [r, s, t] = [e, e.querySelector('svg'), e.querySelector('span')].map(x => x.getBoundingClientRect()); return { mid: (s.left + s.right) / 2, cap: (t.left + t.right) / 2, under: t.top - s.bottom, l: r.left, r: r.right }; }));
      if (R.length !== 2 || R.some(q => Math.abs(q.mid - q.cap) > 3 || q.under < -2 || q.l < 0 || q.r > (p === page ? 1280 : 320))) err('two angles, the captions: ' + JSON.stringify(R));
      if (p === page && Math.abs(R[0].l - R[1].l) < 50) err('two angles are not side by side');
      if (await overflow(p)) err('two angles: horizontal overflow');
      await shot(`01-two${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the bigger angle rejected', p);
    }
    // ארבעה ציורים לבחירה
    for (const p of [page, narrow]) {
      const i = await findQ(2, q => q.pics, p);
      if ((await p.$$('.choices .choice svg')).length !== 4 || (await cut(p)).length || (await overflow(p))) err('four pictures to choose from');
      await shot(`02-pictures${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right picture rejected', p);
    }
    // מד־זווית: מי שקורא את השורה הלא נכונה מקבל הסבר
    let i = await findQ(3, q => /^כמה מעלות יש בזווית שבציור\?$/.test(q.prompt) && q.visual);
    await page.fill('input.ans', String(180 - i.ans)); await check(); await says(/שתי שורות של מספרים/, 'the wrong row of the protractor'); await shot('03-protractor');
    await page.fill('input.ans', i.ans); await check(); await passes('the protractor answer rejected');
    if (!/מעלות/.test(await page.$eval('input.ans', e => e.parentElement.textContent))) err('no "מעלות" next to the box');
    await findQ(3, q => /^כמה מעלות יש בזווית שבציור\?$/.test(q.prompt) && q.visual, narrow); await shot('03-protractor-phone', narrow);
    if (await overflow(narrow)) err('protractor: horizontal overflow');
    // שלוש תיבות בטבלה: כל הזוויות סביב נקודת מפגש אחת
    i = await findQ(6, q => q.boxes && q.boxes.length === 3);
    const fill = async v => { const l = await page.$$('input.cell'); for (let t = 0; t < 2; t++) for (let k = 0; k < 3; k++) await l[k].fill(v[k]); };
    await fill([i.boxes[1], i.boxes[1], i.boxes[1]]); await check(); await says(/רק הזווית שממול שווה לזווית 1/, 'all the angles equal');
    await fill(i.boxes); await check(); await passes('the table rejected'); await shot('06-table');
    // חישוב של כמה שורות מתחת לציור
    for (const [step, pred] of [[8, q => /האם יש בחישוב/.test(q.prompt)], [11, q => /האם יש כאן טעות/.test(q.prompt)]]) for (const p of [page, narrow]) {
      i = await findQ(step, pred, p);
      const R = await p.$$eval('.qcard .visual > *', l => l.map(e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom, r.left, r.right].map(Math.round); }));
      if (R.length !== 2 || R[0][1] > R[1][0] + 2) err(`step ${step}, a calculation under a picture: ${JSON.stringify(R)}`);
      if (await overflow(p)) err(`step ${step}: horizontal overflow`);
      await shot(`${String(step).padStart(2, '0')}-mistake${p === page ? '' : '-phone'}`, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right choice rejected', p);
    }
    // x ליד התיבה, ומי שכתב את הזווית במקום את x מקבל הסבר
    i = await findQ(11, q => /מצאו את \$x\$/.test(q.prompt) && q.known.some(k => /השאלה היא על x/.test(k.msg)));
    if (!/x\s*=/.test(await page.$eval('input.ans', e => e.parentElement.textContent))) err('no "x =" next to the box');
    await page.fill('input.ans', i.known.find(k => /השאלה היא על x/.test(k.msg)).v); await check(); await says(/השאלה היא על x/, 'the angle instead of x');
    await page.fill('input.ans', i.ans); await check(); await passes('x rejected'); await shot('11-x');
    await narrow.context().close();
  },
});
