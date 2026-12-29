// בדיקת מסכים ליחידה "משפט פיתגורס": כל מה שב־lib_ui.cjs, ועוד הציורים של כל סוגי השאלות עם הגודל האמיתי של האותיות (אף אורך לא נוגע בקו או באורך אחר,
// וכל אורך קרוב לקו שלו יותר מאשר לקו אחר), טבלת החישוב עם ארבע תיבות, שורשים בתוך תשובות לבחירה, "בין … ל־…", רשימת הריבועים, חישוב עם מספרי שורות,
// ציורים לבחירה, ושאלה שיש בה כמה שורות. במחשב, ובטלפון צר.
const { runUnitUI } = require('./lib_ui.cjs');
const V = 'DWVuxDj-o90';
runUnitUI({
  id: 'pythagoras-1', title: 'משפט פיתגורס', steps: 10, final: 10, tips: ['#powers-1', '#area-1', '#graphs-1'],
  video: { 1: [V, '2:18'], 3: [V, '2:56'], 4: ['klMs-W6qCD0', '1:02'], 5: ['V2XUkq1Ff8c', '3:32'], 6: ['jy824tZFKOQ', '4:32'], 7: ['MDMQj41LF38', '3:00'] },
  extra: async ({ page, open, fillBoxes, fb, good, findQ, cut, overflow, err, OUT }) => {
    const shot = async (n, p = page) => (await p.$('.qcard')).screenshot({ path: `${OUT}/${n}.png` }), check = (p = page) => p.click('[data-a="check"]');
    const says = async (re, why, p = page) => { if (!re.test(await fb(p))) err(`${why}: ${await fb(p)}`); };
    const passes = async (why, p = page) => { if (!(await good(p))) err(`${why}: ${await fb(p)}`); };
    const asks = async (re, why, p = page) => { if (!(await p.$('.fb.info')) || !re.test(await fb(p))) err(`${why}: ${await fb(p)}`); }; // רק בקשה, לא טעות
    const narrow = await open({ viewport: { width: 320, height: 700 } });

    // כמה ציורים מכל סוג של שאלה, במקום של הציור בכרטיס השאלה. הרוחב של כל תווית נמדד בדפדפן, ולא מוערך
    const pictures = p => p.evaluate(async () => {
      const { GEN, UNIT, artY } = await import('/pythagoras.js'), out = {}, seen = {}, host = document.querySelector('.qcard'), box = document.createElement('div');
      let n = 0, small = Infinity;
      box.className = 'visual'; host.append(box);
      const tone = Object.fromEntries([['', '--arrow'], ['alt', '--arrow-2'], ['c3', '--brand']].map(([k, v]) => { box.style.color = `var(${v})`; return [k, getComputedStyle(box).color]; })); box.style.color = '';
      const cross = ([x0, y0, x1, y1], [p, q]) => { // האם הקו עובר דרך המלבן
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
          const T = [...s.querySelectorAll('.an-t, .an-n, .an-cap')].map(t => { const b = t.getBBox(), c = b.y + b.height / 2, r = t.previousElementSibling, k = r && r.classList.contains('an-rt') ? r.getBBox() : null; return { s: (k ? '√' : '') + t.textContent, r: [k ? Math.min(b.x, k.x) : b.x, c - 6, k ? Math.max(b.x + b.width, k.x + k.width) : b.x + b.width, c + 6] }; });
          for (const t of s.querySelectorAll('.an-t, .an-cap')) { // הצבע: סגול הוא מה שיודעים, כתום מה שמחפשים, ירוק מה שמצאנו. ומילים ויחידות נקראות מימין לשמאל
            const c = getComputedStyle(t), [l, k] = [t.classList.contains('len'), ['alt', 'c3'].find(x => t.classList.contains(x)) || ''];
            if (l && c.fill !== tone[k]) bad(`the colour of "${t.textContent}" is ${c.fill}`);
            if (/[א-ת]/.test(t.textContent) && c.direction !== 'rtl') bad(`"${t.textContent}" is not from right to left`);
          }
          if (Math.max(w, h) < 80 || w > innerWidth - 20) bad(`a picture of ${Math.round(w)} by ${Math.round(h)} pixels`);
          if (T.length) small = Math.min(small, (17 * w) / vw);
          const L = [...s.querySelectorAll('.an-l:not(.none), .sc-dim')].map(l => l.getAttribute('d').match(/-?[\d.]+,-?[\d.]+/g).slice(0, 2).map(q => q.split(',').map(Number)));
          T.forEach((t, i) => {
            const [x0, y0, x1, y1] = t.r;
            if (x0 < vx - 0.5 || x1 > vx + vw + 0.5 || y0 < vy - 0.5 || y1 > vy + vh + 0.5) bad(`"${t.s}" is cut`);
            if (L.some(l => cross([x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5], l))) bad(`a line crosses "${t.s}"`);
            for (const u of T.slice(i + 1)) if (Math.min(u.r[2], x1) - Math.max(u.r[0], x0) > 0 && Math.min(u.r[3], y1) - Math.max(u.r[1], y0) > 0) bad(`"${t.s}" and "${u.s}" cover each other`);
          });
        }
        for (const s of box.querySelectorAll('svg.pl')) { // המספרים שעל הצירים לא צמודים זה לזה: −1 ו־0 צמודים נראים כמו −10
          n++;
          const N = [...s.querySelectorAll('.pl-n')].map(t => { const b = t.getBBox(), c = b.y + b.height / 2; return [t.textContent, b.x, c - 5.5, b.x + b.width, c + 5.5]; });
          N.forEach((p, i) => N.slice(i + 1).forEach(q => { const dx = Math.max(p[1], q[1]) - Math.min(p[3], q[3]), dy = Math.max(p[2], q[2]) - Math.min(p[4], q[4]); if (dy < 0 ? dx < 5 : dx < 0 && dy < 1) out[`${name}: the numbers "${p[0]}" and "${q[0]}" on the axes are too close`] = 1; }));
        }
      };
      for (const [g, f] of Object.entries(GEN)) for (const lv of [1, 2, 3]) for (let i = 0, bag = {}; i < 260; i++) {
        if (i % 10 === 0) bag = {};
        const ex = f(lv, { i: i % 10, bag }), k = `${g} ${ex.check.k}`;
        if ((seen[k] = (seen[k] || 0) + 1) > 9) continue;
        for (const h of [ex.visual, ...(ex.choiceSvg ? ex.choices : []), ...ex.solution.map(s => s.svg)]) if (h) look(h, k);
      }
      UNIT.steps.forEach((s, i) => s.lesson.forEach(b => { if (b.svg) look(b.svg, `lesson ${i + 1}`); }));
      look(artY(), 'the unit');
      box.outerHTML = '';
      return { bad: Object.keys(out), n, kinds: Object.keys(seen).length, small: Math.round(small * 10) / 10 };
    });
    await Promise.all([[page, 'desktop', 16.5], [narrow, 'phone', 10.5]].map(async ([p, where, least]) => { // המחשב והטלפון נבדקים באותו זמן
      await findQ(3, q => q.visual, p);
      const r = await pictures(p);
      r.bad.slice(0, 12).forEach(m => err(`${where}, ${m}`));
      if (r.kinds < 100 || r.n < 800) err(`${where}: only ${r.n} pictures of ${r.kinds} kinds`);
      if (r.small < least) err(`${where}: letters of ${r.small} pixels in a picture`);
      console.log(`${where}: ${r.n} pictures of ${r.kinds} kinds, letters of at least ${r.small} pixels`);
    }));

    await Promise.all([page, narrow].map(async p => {
      const at = p === page ? '' : '-phone', fits = async why => { const c = await cut(p); if (c.length) err(`${why}${at}: text outside a picture: ${c.join(', ')}`); if (await overflow(p)) err(`${why}${at}: horizontal overflow`); };
      const cells = () => p.$$eval('.qcard input.cell', l => l.map(x => { const r = x.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, w: r.width, fits: x.scrollWidth <= x.clientWidth + 1 }; }));
      // טבלת החישוב של היתר: ארבע תיבות משמאל לימין, והסבר למי שכפל ב־2
      let i = await findQ(3, q => q.layout === 'table', p), c = await cells();
      if (c.length !== 4 || c.some((x, k) => k && x.left < c[k - 1].right - 1) || c.some(x => x.left < 0 || x.right > (p === page ? 1280 : 320))) err('the table of a calculation: ' + JSON.stringify(c));
      const roots = await p.$$eval('.qcard table th', l => l.map(t => t.textContent)); if (roots.length !== 4 || !/c/.test(roots[3])) err('the heads of the table: ' + roots);
      await fillBoxes(p, [String(2 * Math.sqrt(+i.boxes[0])), ...i.boxes.slice(1)]); await check(p); await says(/כפלתם ב־2/, 'a square as twice the number', p); await fits('the table'); await shot('03-table' + at, p);
      await fillBoxes(p, i.boxes); await check(p); await passes('the table of a calculation rejected', p);
      // תיבה אחת עם "c =" משמאל לה, ורשימת הריבועים מתחת לציור
      i = await findQ(3, q => q.label === 'c =' && /\d\d/.test(q.ans) && +q.ans > 12, p);
      const box = await p.$eval('.qcard input.ans', x => x.getBoundingClientRect().left), lab = await p.$eval('.qcard .ans-row', r => { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.textContent.includes('c')) { const g = document.createRange(); g.selectNode(n); return g.getBoundingClientRect().right; } return null; });
      if (lab == null || lab > box + 1) err(`"c =" should be on the left of the box: ${lab}, ${box}`);
      const list = await p.$$eval('.qcard .py-sq > span', l => l.map(x => { const r = x.getBoundingClientRect(); return { l: r.left, r: r.right, t: x.textContent }; }));
      if (list.length < 4 || list.some(x => x.l < 0 || x.r > (p === page ? 1280 : 320))) err('the list of squares: ' + JSON.stringify(list)); await fits('one side'); await shot('03-side' + at, p);
      await p.fill('input.ans', String(+i.ans * +i.ans)); await check(p); await says(/הריבוע של היתר/, 'the square of the answer', p); await p.fill('input.ans', i.ans); await check(p); await passes('the longest side rejected', p);
      // תשובות שהן שורש: הקו של השורש מכסה את המספר
      i = await findQ(4, q => /מה האורך המדויק/.test(q.prompt), p);
      const rt = await p.$$eval('.choice .rt', l => l.map(e => { const s = e.querySelector('svg').getBoundingClientRect(), n = e.querySelector(':scope > span'), t = n.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(n); const x = r.getBoundingClientRect(); return Math.abs(s.right - t.left) < 1.5 && Math.abs(s.top - t.top) < 1.5 && x.left > t.left - 0.5 && x.right < t.right + 0.5; })); if (!rt.length || rt.includes(false)) err('roots in the choices: ' + rt); await fits('roots'); await shot('04-roots' + at, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('an exact root rejected', p);
      // בין אילו שני מספרים: הסדר, והריבועים במקום המספרים
      i = await findQ(4, q => q.layout === 'words', p); await fillBoxes(p, i.boxes.slice().reverse()); await check(p); await asks(/כתבו קודם את הקטן/, 'turned numbers', p);
      await fillBoxes(p, i.boxes.map(v => String(v * v))); await check(p); await says(/אלה הריבועים שמשני הצדדים/, 'squares instead of numbers', p); await fits('between two numbers'); await shot('04-between' + at, p);
      await fillBoxes(p, i.boxes); await check(p); await passes('two numbers rejected', p);
      // חישוב עם מספרי שורות
      i = await findQ(5, q => /האם יש בחישוב/.test(q.prompt) && !/אין טעות/.test(q.prompt), p); if ((await p.$$('.qcard .visual .ln-n')).length < 2) err('no line numbers'); await fits('lines of a calculation'); await shot('05-lines' + at, p);
      await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the mistake rejected', p);
      // שלושה ציורים לבחירה, בשני שלבים
      for (const [step, n] of [[3, 3], [6, 3], [10, 3]]) { i = await findQ(step, q => q.pics, p); if ((await p.$$('.choices .choice svg')).length !== n) err(`step ${step}: ${n} pictures expected`); await fits(`pictures of step ${step}`); await shot(`${String(step).padStart(2, '0')}-pictures${at}`, p); await p.click(`.choice[data-k="${i.correct}"]`); await check(p); await passes('the right picture rejected', p); }
      // שני הניצבים במערכת צירים, והסבר למי שהחליף ביניהם
      i = await findQ(9, q => q.layout === 'words' && /הניצבים/.test(q.prompt), p); if (!/AC[^A-Z]*BC/.test(await p.textContent('.ans-row'))) err('names of the two legs: ' + await p.textContent('.ans-row'));
      await fillBoxes(p, i.boxes.slice().reverse()); await check(p); await says(/החלפתם בין שני הניצבים/, 'turned legs', p); await fits('the two legs'); await shot('09-legs' + at, p); await fillBoxes(p, i.boxes); await check(p); await passes('the two legs rejected', p);
      // משווים שני מספרים, ואורכים שכתובים בכמה שורות
      for (const re of ['השלימו אותם', 'באיזה קודקוד נמצאת']) { i = await findQ(10, `q => q.prompt.includes('${re}')`, p); await fits(re); await shot(`10-${re.length}${at}`, p); if (i.boxes) { await fillBoxes(p, i.boxes); } else { if (!/AB = \d+/.test(await p.textContent('.qcard'))) err('lengths in the question'); await p.click(`.choice[data-k="${i.correct}"]`); } await check(p); await passes(re + ' rejected', p); }
      // סיפור עם יחידות
      i = await findQ(6, q => /הגובה של העץ לפני/.test(q.prompt), p); await fits('a story'); await p.fill('input.ans', i.known[0].v); await check(p); await says(/גם החלק שנשאר עומד/, 'only a part of the tree', p); await shot('06-tree' + at, p); await p.fill('input.ans', i.ans); await check(p); await passes('a story rejected', p);
    }));
  },
});
