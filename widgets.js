// widgets.js · דרכים מיוחדות לענות: סימון נקודות במערכת צירים, וכמה תיבות ביחד (קואורדינטות של נקודה, או תאים בטבלה).
// לכל אחת: html, bind(card, { enter, focus }), value() לבדיקה, fill() לפתרון, wrong(תוצאה) ו־lock().
import { plane, geom } from './plane.js';

export const widgetFor = (ex, rich) => (ex.grid ? gridWidget(ex) : ex.boxes ? boxesWidget(ex, rich) : null);

/* ---------- מערכת צירים שמסמנים בה ----------
   ex.grid: { view, mode }.  mode: 'point' נקודה אחת, 'points' כמה נקודות (count), 'line' שתי נקודות שהישר עובר דרכן */
const same = (p, q) => p[0] === q[0] && p[1] === q[1];
export const through = ([[a, b], [c, d]]) => (a === c ? { at: a } : { m: (d - b) / (c - a), b: b - (a * (d - b)) / (c - a) });
function gridWidget(ex) {
  const { view, mode = 'point' } = ex.grid, count = mode === 'point' ? 1 : mode === 'line' ? 2 : ex.grid.count, G = geom(view);
  const what = mode === 'point' ? 'לוחצים כדי לסמן את הנקודה' : mode === 'line' ? 'לוחצים כדי לסמן שתי נקודות של הישר' : `לוחצים כדי לסמן ${count} נקודות`;
  let pts = [], bad = [], cur = null, locked = false, box, live, bar, status;
  const draw = (say = '') => {
    const mine = pts.map(p => ({ x: p[0], y: p[1], cls: bad.some(b => same(b, p)) ? 'bad' : 'me' }));
    box.innerHTML = plane({ ...view, cls: 'live', points: [...(view.points || []), ...mine], lines: [...(view.lines || []), ...(mode === 'line' && pts.length === 2 ? [{ ...through(pts), cls: 'me' }] : [])], cursor: locked ? null : cur, aria: view.aria || 'מערכת צירים' });
    if (say) live.textContent = say;
    if (status) status.textContent = pts.length ? `סימנתם ${pts.length} מתוך ${count}` : '';
  };
  const place = p => {
    const i = pts.findIndex(q => same(q, p));
    bad = [];
    if (mode === 'point') pts = [p];
    else if (i >= 0) pts.splice(i, 1); // לחיצה על נקודה שכבר סומנה מוחקת אותה
    else if (pts.length < count) pts.push(p);
    else { draw(`כבר סימנתם ${count} נקודות. לוחצים על נקודה כדי למחוק אותה.`); if (status) status.textContent = `כבר סימנתם ${count} נקודות. כדי למחוק נקודה, לוחצים עליה.`; return; }
    draw(i >= 0 && mode !== 'point' ? 'הנקודה נמחקה' : `סומנה הנקודה (${p[0]}, ${p[1]})`);
  };
  return {
    html: `<div class="grid-ans"><div class="grid-box" tabindex="0" role="application" aria-label="מערכת צירים. ${what}. במקלדת: מזיזים עם החצים${mode === 'point' ? '' : ' ומסמנים ברווח'}."></div>${mode === 'point' ? '' : '<div class="grid-bar"><span class="grid-status"></span><button type="button" class="btn small ghost" data-clear>ניקוי</button></div>'}<span class="sr" aria-live="polite"></span></div>`,
    bind(card, { enter }) {
      box = card.querySelector('.grid-box'); live = card.querySelector('.grid-ans .sr'); bar = card.querySelector('.grid-bar'); status = card.querySelector('.grid-status');
      draw();
      const spot = e => { const svg = box.querySelector('svg'), r = svg.getBoundingClientRect(); return G.at(((e.clientX - r.left) * G.W) / r.width, ((e.clientY - r.top) * G.H) / r.height); };
      box.addEventListener('click', e => { if (locked) return; const p = spot(e); if (p) { cur = null; place(p); } });
      box.addEventListener('pointermove', e => { // בעכבר: עיגול במקום שבו תסומן הנקודה
        if (locked || e.pointerType !== 'mouse') return;
        const p = spot(e);
        if ((p && cur && same(p, cur)) || (!p && !cur)) return;
        cur = p; draw();
      });
      box.addEventListener('pointerleave', () => { if (!locked && cur && document.activeElement !== box) { cur = null; draw(); } });
      box.addEventListener('keydown', e => {
        const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (e.key === 'Enter') { e.preventDefault(); return enter(); }
        if (locked || (!d && e.key !== ' ')) return;
        e.preventDefault();
        const now = cur || (mode === 'point' && pts[0]) || [Math.max(0, G.x0), Math.max(0, G.y0)];
        if (!d) { cur = now; return place(now); }
        cur = [Math.min(G.x1, Math.max(G.x0, now[0] + d[0] * G.sx)), Math.min(G.y1, Math.max(G.y0, now[1] + d[1] * G.sy))];
        if (mode === 'point') place(cur); else draw(`${cur[0]}, ${cur[1]}`);
      });
      card.querySelector('[data-clear]')?.addEventListener('click', () => { if (!locked) { pts = []; bad = []; draw('הכול נמחק'); } });
    },
    focus() { box.focus({ preventScroll: true }); },
    value: () => pts.map(p => p.slice()),
    fill() { pts = ex.answer.pts.map(p => p.slice()); bad = []; draw(); },
    wrong(r) { bad = r.bad || []; draw(); },
    lock() { locked = true; cur = null; draw(); box.classList.add('done'); if (bar) bar.hidden = true; },
  };
}

/* ---------- כמה תיבות ביחד ----------
   ex.boxes: { layout: 'point' } קואורדינטות של נקודה, { layout: 'eqs', names: ['x', 'y'] } לכל אות תיבה,
   { layout: 'pow' } בסיס, ומעריך בתיבה קטנה שלמעלה, { layout: 'words', words: ['בין', 'ל־'], names } תיבה אחרי כל מילה,
   { layout: 'ratio' } יחס: שתי תיבות או שלוש, ונקודתיים ביניהן, { layout: 'table', head, rows } טבלה. תא שהוא null הוא תיבה.
   dir: 'rtl' טבלה מימין לשמאל, שהעמודה הראשונה שלה היא שמות השורות.
   apart (רק ב־words): שתי שאלות נפרדות, ולכן יש רווח ביניהן, ובטלפון כל אחת בשורה משלה.  pi (רק ב־words): הסימן π ליד כל תיבה.  dot, slash: מקשים נוספים.  noMinus: בלי מקש מינוס.  wide: תיבות רחבות, למספרים גדולים */
const NTH = ['הראשון', 'השני', 'השלישי'], big = (v, dot) => (dot ? String(v.valueOf()) : v.toText()).replace(/^\d{5,}$/, n => n.replace(/\B(?=(\d{3})+$)/g, ',')); // 50000 ← "50,000", ועם מקש נקודה 7/2 ← "3.5"
function boxesWidget(ex, rich) {
  const B = ex.boxes, KEY = { '-': ['−', 'מינוס'], '/': ['/', 'קו שבר'], '.': ['.', 'נקודה עשרונית'] };
  const names = B.names || (B.layout === 'table' ? null : ['x', 'y']), rtl = B.dir === 'rtl';
  let i = 0;
  const cell = name => `<input class="ans cell${B.wide ? ' wide' : ''}" data-i="${i++}" type="text" inputmode="${B.noMinus ? 'numeric' : 'text'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" dir="ltr" aria-label="${name}">`;
  const lab = s => `<span class="lab">${rich(`$${s}$`)}</span>`;
  const ks = [B.noMinus ? '' : '-', B.slash ? '/' : '', B.dot ? '.' : ''].filter(Boolean), keys = ks.length ? `<span class="keys" dir="ltr">${ks.map(k => `<button type="button" class="key" data-k="${k}" aria-label="${KEY[k][1]}">${KEY[k][0]}</button>`).join('')}</span>` : '';
  const html = B.layout === 'point'
    ? `<div class="ans-row side" dir="ltr"><span class="nbox" dir="ltr">${lab('(')}${cell('קואורדינטת ה־x')}${lab(',')}${cell('קואורדינטת ה־y')}${lab(')')}</span>${keys}</div>`
    : B.layout === 'eqs'
      ? `<div class="ans-row side" dir="ltr"><span class="nbox" dir="ltr">${names.map(n => `${lab(`${n} =`)}${cell(`הערך של ${n}`)}`).join('<span class="gap"></span>')}</span>${keys}</div>`
      : B.layout === 'pow'
      ? `<div class="ans-row side" dir="ltr"><span class="nbox pow" dir="ltr">${cell('הבסיס')}${cell('המעריך')}</span>${keys}</div>`
      : B.layout === 'words'
      ? `<div class="ans-row${B.apart ? ' apart' : ''}" dir="rtl"><span class="nbox">${B.words.map((w, k) => `<span class="lab">${w}</span>${B.pi ? '<span class="suffix pct" aria-hidden="true">π</span>' : ''}${cell(names[k])}`).join(B.apart ? '</span><span class="nbox">' : '')}</span>${keys}</div>`
      : B.layout === 'ratio'
      ? `<div class="ans-row" dir="rtl"><span class="lab">${B.label || 'היחס:'}</span><span class="nbox ratio" dir="ltr">${ex.answer.vals.map((_, k) => cell(`המספר ${NTH[k]} ביחס`)).join(lab(':'))}</span>${keys}</div>`
      : `<div class="scroll"><table class="tbl ${rtl ? `fq${/[א-ת]/.test(B.head[1]) ? ' tall' : ''}` : B.side ? 'pr-grid' : 'xy'} fill" dir="${rtl ? 'rtl' : 'ltr'}"><thead><tr>${B.head.map(h => `<th scope="col">${rich(h)}</th>`).join('')}</tr></thead><tbody>${B.rows.map(r => `<tr>${r.map((c, j) => (c == null ? `<td>${cell((B.side ? `עמודה ${B.head[j]}, שורה ${r[0]}` : [B.head[j], r.find(x => x != null)].filter(Boolean).join(', בשורה ')).replace(/\$/g, ''))}</td>` : (rtl || B.side) && !j ? `<th scope="row">${rich(c)}</th>` : `<td>${rich(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>${keys ? `<div class="ans-row" dir="rtl">${keys}</div>` : ''}`;
  let list = [], last = null;
  return {
    html,
    bind(card, { enter }) {
      list = [...card.querySelectorAll('input.cell')]; last = list[0];
      list.forEach((x, k) => {
        x.addEventListener('focus', () => { last = x; });
        x.addEventListener('input', () => {
          x.classList.remove('bad');
          if (B.layout !== 'ratio' || !x.value.includes(':')) return;
          const ps = x.value.split(':'); // כתבו נקודתיים: עוברים לתיבה הבאה
          ps.forEach((s, j) => { const y = list[k + j]; if (y && (!j || s.trim())) y.value = s.trim(); });
          list[Math.min(k + ps.length - 1, list.length - 1)].focus();
        });
        x.addEventListener('keydown', e => { // Enter עובר לתיבה הריקה הבאה, ובסוף בודק
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const next = [...list.slice(k + 1), ...list.slice(0, k)].find(y => !y.value.trim());
          if (next && !x.readOnly) next.focus(); else enter();
        });
      });
      card.querySelectorAll('.key[data-k]').forEach(b => b.addEventListener('click', () => {
        if (last.readOnly) return;
        const a = last.selectionStart ?? last.value.length, z = last.selectionEnd ?? a;
        last.value = last.value.slice(0, a) + b.dataset.k + last.value.slice(z);
        last.focus();
        try { last.setSelectionRange(a + 1, a + 1); } catch (e) { /* לא נתמך */ }
      }));
    },
    focus() { list[0].focus({ preventScroll: true }); },
    value: () => list.map(x => x.value),
    fill() { list.forEach((x, k) => { x.value = big(ex.answer.vals[k], B.dot); x.classList.remove('bad'); }); },
    wrong(r) { list.forEach((x, k) => x.classList.toggle('bad', (r.bad || []).includes(k))); },
    lock() { list.forEach(x => { x.readOnly = true; }); },
  };
}
