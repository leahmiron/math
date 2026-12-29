// הציורים של "נתונים וממוצע" ושל "הסתברות" (da-… ו־pr-…): כמה תרגילים מכל שלב ומכל רמה, במקום של הציור בכרטיס השאלה, עם האותיות האמיתיות.
// שום מילה או צורה לא יוצאת מהציור, אף מילה לא נוגעת במילה אחרת, והאותיות מספיק גדולות גם בטלפון צר. טבלה או רשימה לא צריך לגלול.
// בדיאגרמת עץ: כל שם נמצא בתוך האליפסה שלו, ואף מספר לא יושב על ענף. בגלגל: כל מילה בתוך החלק שלה, ולא מתחת לחץ. בשק: כל כדור בתוך השק.
// בדיאגרמת עמודות ועל ציר: אף מילה לא נוגעת בעמודה.

const look = async ([id, per, min]) => {
  const { UNITS } = await import('/units.js'), u = UNITS.find(x => x.id === id), seen = new Map(), card = document.querySelector('.qcard'), box = document.createElement('div');
  let n = 0, small = Infinity; const kinds = new Set();
  card.append(box);
  const num = (e, k) => +e.getAttribute(k);
  const cut = (q, [x1, y1, x2, y2]) => { for (let k = 0; k <= 60; k++) { const x = x1 + ((x2 - x1) * k) / 60, y = y1 + ((y2 - y1) * k) / 60; if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1) return true; } return false; };
  const show = (html, where, cls) => {
    if (!/^\s*</.test(html)) return;
    box.className = cls; box.innerHTML = cls === 'choices pics' ? `<button type="button" class="choice"><span class="radio"></span><span class="ctext">${html}</span></button>`.repeat(2) : html;
    const say = (w, s = '') => { const k = `${where}: ${w}`; if (!seen.has(k)) seen.set(k, { s, n: 0 }); seen.get(k).n++; };
    if (box.scrollWidth > box.clientWidth + 1) say('wider than its place', `${box.scrollWidth} > ${box.clientWidth}`);
    for (const e of box.querySelectorAll('.scroll')) if (e.scrollWidth > e.clientWidth + 1) say('has to be scrolled', `${e.scrollWidth} > ${e.clientWidth}`);
    for (const s of box.querySelectorAll('svg')) {
      n++;
      const V = s.viewBox.baseVal, scale = s.getBoundingClientRect().width / V.width, pt = s.createSVGPoint();
      const inside = (path, x, y) => { pt.x = x; pt.y = y; return path.isPointInFill(pt); };
      const T = [...s.querySelectorAll('text')].filter(t => t.textContent.trim()).map(t => {
        const q = t.getBBox(), fs = parseFloat(getComputedStyle(t).fontSize), y = num(t, 'y'), low = /[קךןףץ,]/.test(t.textContent) ? 0.2 : 0;
        small = Math.min(small, fs * scale);
        if (fs * scale < min) say(`letters of ${(fs * scale).toFixed(1)} pixels`, t.textContent);
        return { t, s: t.textContent, x: num(t, 'x'), y, x0: q.x + 0.5, x1: q.x + q.width - 0.5, y0: y - fs * 0.7, y1: y + fs * low };
      });
      T.forEach((a, i) => {
        if (a.x0 < V.x - 0.5 || a.x1 > V.x + V.width + 0.5 || a.y0 < V.y - 0.5 || a.y1 > V.y + V.height + 0.5) say('a word is cut', a.s);
        for (const c of T.slice(i + 1)) if (Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0) > 0 && Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0) > 0) say('two words that touch', `${a.s} | ${c.s}`);
      });
      for (const e of s.querySelectorAll('rect, circle, path, line, ellipse')) { const q = e.getBBox(); if (q.x < V.x - 0.6 || q.y < V.y - 0.6 || q.x + q.width > V.x + V.width + 0.6 || q.y + q.height > V.y + V.height + 0.6) say(`a shape is cut: ${e.getAttribute('class')}`, [q.x, q.y, q.width, q.height].map(Math.round).join()); }
      // עמודות
      const bars = [...s.querySelectorAll('.da-bar')].map(e => e.getBBox());
      for (const a of T) if (bars.some(q => Math.min(a.x1, q.x + q.width) - Math.max(a.x0, q.x) > 1 && Math.min(a.y1, q.y + q.height) - Math.max(a.y0, q.y) > 1)) say('a word on a bar', a.s);
      const stems = [...s.querySelectorAll('.da-stem, .pr-lead, .pr-fr')].map(l => ['x1', 'y1', 'x2', 'y2'].map(k => num(l, k)));
      for (const a of T) if (stems.some(l => cut(a, l))) say('a line crosses a word', a.s);
      // דיאגרמת עץ
      const L = [...s.querySelectorAll('.pr-br')].map(l => ['x1', 'y1', 'x2', 'y2'].map(k => num(l, k))), nd = [...s.querySelectorAll('.pr-nd')].map(e => e.getBBox());
      for (const a of T) {
        const own = nd.find(q => a.x > q.x && a.x < q.x + q.width && a.y > q.y && a.y < q.y + q.height);
        if (own) { if (a.x0 < own.x + 3 || a.x1 > own.x + own.width - 3) say('a name that is too wide for its oval', a.s); } else if (L.some(l => cut(a, l))) say('a number on a branch', a.s);
      }
      nd.forEach((a, i) => nd.slice(i + 1).forEach(c => { if (Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x) > -3 && Math.abs(a.y - c.y) < 5) say('two ovals that touch', `${Math.round(a.x)} ${Math.round(c.x)}`); }));
      // גלגל
      const hub = s.querySelector('.pr-hub');
      if (hub) {
        const cx = num(hub, 'cx'), cy = num(hub, 'cy'), W = [...s.querySelectorAll('path.pr-w')], R = +W[0].getAttribute('d').match(/A([\d.]+)/)[1];
        for (const a of T) {
          if (!a.t.getAttribute('class').includes('pr-wn')) continue;
          const C = [[a.x0, a.y0], [a.x1, a.y0], [a.x0, a.y1], [a.x1, a.y1]], own = W.find(w => inside(w, (a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2));
          if (C.some(([x, y]) => Math.hypot(x - cx, y - cy) > R - 2)) say('a word that leaves the wheel', a.s);
          if (!own || C.some(([x, y]) => !inside(own, x, y))) say('a word on two parts of the wheel', a.s);
          if (Math.abs(a.x - cx) < 8 && a.y0 < cy - R + 11) say('a word under the arrow', a.s);
        }
      }
      // שק עם כדורים
      const bag = s.querySelector('.pr-bag');
      if (bag) for (const c of s.querySelectorAll('.pr-b circle')) {
        const x = num(c, 'cx'), y = num(c, 'cy'), r = num(c, 'r') + 1;
        if (Array.from({ length: 12 }, (_, k) => (k * Math.PI) / 6).some(f => !inside(bag, x + r * Math.cos(f), y + r * Math.sin(f)))) say('a ball that leaves the bag', `${s.querySelectorAll('.pr-b').length} balls`);
      }
    }
  };
  u.steps.forEach((st, i) => {
    for (const q of st.lesson || []) if (q.svg) show(q.svg, `lesson ${i + 1}`, 'visual');
    for (const lv of [1, 2, 3]) for (let k = 0, bag = {}; k < per; k++) {
      if (k % 10 === 0) bag = {};
      const ex = u.gen[st.gen](lv, { i: k % 10, bag }), where = `${st.gen} ${Object.keys(ex.check)[0]}`;
      if (ex.visual) { kinds.add(where); show(ex.visual, where, 'visual'); }
      for (const q of ex.solution) if (q.svg) show(q.svg, `${where}, solution`, 'visual');
      if (ex.choiceSvg) for (const c of ex.choices) show(c, `${where}, choices`, 'choices pics');
    }
  });
  show(u.art(), 'the unit', 'visual');
  box.outerHTML = '';
  return { bad: [...seen].map(([k, { s, n }]) => `${k} (${n}): ${s}`), n, kinds: kinds.size, small: Math.round(small * 10) / 10 };
};

// step: שלב כלשהו, כדי לפתוח כרטיס של שאלה. least: כמה ציורים, וכמה סוגים של שאלה עם ציור, צריכים להיות
exports.drawings = async ({ id, per = 40, least, kinds, step = 1 }, { page, narrow, start, err }) => {
  await Promise.all([[page, 'desktop', 13.5], [narrow, 'phone', 10.5]].map(async ([p, where, min]) => {
    await start(step, p);
    const r = await p.evaluate(look, [id, per, min]);
    r.bad.slice(0, 15).forEach(m => err(`${where}, ${m}`));
    if (r.n < least || r.kinds < kinds) err(`${where}: only ${r.n} pictures of ${r.kinds} kinds`);
    console.log(`${where}: ${r.n} pictures of ${r.kinds} kinds, letters of at least ${r.small} pixels`);
  }));
};
