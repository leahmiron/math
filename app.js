// app.js · ממשק האתר: מסך היחידה, מסך שלב (סרטון ותרגול), ומבחן הסיכום.
import { UNIT } from './unit.js';
import { GEN, TEST_PLAN, LEVELS, checkAnswer, balanceSVG, pick } from './exercises.js';

const app = document.getElementById('app');
const foot = document.getElementById('foot');

/* ---------- טקסט ומתמטיקה ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function inl(s) {
  let o = '';
  for (const ch of s) {
    if (/[a-zA-Z]/.test(ch)) o += `<i>${ch}</i>`;
    else if (ch === '-') o += '−';
    else if (ch === '*') o += '·';
    else if (ch === '<') o += '&lt;';
    else if (ch === '>') o += '&gt;';
    else if (ch === '&') o += '&amp;';
    else o += ch;
  }
  return o;
}
function renderMath(s) {
  let html = '', last = 0, m;
  const re = /\{([^{}]*)\/([^{}]*)\}/g;
  while ((m = re.exec(s))) {
    html += inl(s.slice(last, m.index));
    html += `<span class="fr"><span class="nu">${inl(m[1])}</span><span class="de">${inl(m[2])}</span></span>`;
    last = re.lastIndex;
  }
  return html + inl(s.slice(last));
}
const M = s => `<span class="m" dir="ltr">${renderMath(s)}</span>`;
const rich = t => String(t).split('$').map((part, i) => (i % 2 ? M(part) : esc(part).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'))).join('');

/* ---------- התקדמות (נשמרת בדפדפן) ---------- */
const KEY = `bekesev:${UNIT.id}:v1`;
function load() {
  try { const p = JSON.parse(localStorage.getItem(KEY)); if (p && p.steps) return { test: {}, ...p }; } catch (e) { /* אין גישה לאחסון */ }
  return { steps: {}, test: {} };
}
let prog = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) { /* ממשיכים בלי לשמור */ } }
const st = i => (prog.steps[i] ||= { seen: false, best: 0, done: false, rounds: 0 });
const doneCount = () => UNIT.steps.filter((_, i) => prog.steps[i]?.done).length;
const nextIdx = () => UNIT.steps.findIndex((_, i) => !prog.steps[i]?.done);

/* ---------- ניווט ---------- */
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const m = h.match(/^step-(\d+)$/);
  if (m && UNIT.steps[+m[1] - 1]) showStep(+m[1] - 1);
  else if (h === 'test') showTest();
  else showUnit();
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
addEventListener('hashchange', route);

/* ---------- מסך היחידה ---------- */
function showUnit() {
  document.title = `${UNIT.title} · בקצב שלי`;
  const n = UNIT.steps.length, done = doneCount(), nx = nextIdx(), started = Object.keys(prog.steps).length > 0;
  const cta = nx === -1
    ? `<a class="btn accent big" href="#test">${prog.test.done ? 'לעשות שוב את מבחן הסיכום' : 'כל השלבים הושלמו! למבחן הסיכום'} ←</a>`
    : `<a class="btn primary big" href="#step-${nx + 1}">${started ? 'להמשיך' : 'להתחיל'}: שלב ${nx + 1} ←</a>`;
  app.innerHTML = `
  <section class="hero">
    <div class="hero-text">
      <p class="kicker">${UNIT.grade} · ${n} שלבים</p>
      <h1>${esc(UNIT.title)}</h1>
      <p class="lead">בכל שלב צופים בסרטון קצר של אקדמיית קהאן בעברית, ואחריו מתרגלים עד שזה יושב טוב. לומדים לבד, בקצב שלכם.</p>
      <div class="overall">
        <div class="bar" role="progressbar" aria-label="שלבים שהושלמו" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${n}"><span style="width:${Math.round((done / n) * 100)}%"></span></div>
        <span>${done} מתוך ${n} שלבים הושלמו</span>
      </div>
      ${cta}
    </div>
    <div class="hero-art" aria-hidden="true">${balanceSVG(2, 3, 1, 7, 'x')}<p class="m-cap">${M('2x + 3 = x + 7')}</p></div>
  </section>
  <section class="how" aria-label="איך זה עובד">
    <div><b>1</b><span>צופים בסרטון</span></div>
    <div><b>2</b><span>מתרגלים ${UNIT.practice.n} שאלות, עם רמזים ופתרון מלא</span></div>
    <div><b>3</b><span>${UNIT.practice.pass} נכונות מתוך ${UNIT.practice.n}, והשלב הושלם</span></div>
  </section>
  <h2 class="sec">השלבים</h2>
  <ol class="steps">${UNIT.steps.map((s, i) => stepItem(s, i, nx)).join('')}</ol>
  ${testCard()}`;
}
function stepItem(s, i, nx) {
  const p = prog.steps[i] || {};
  const cls = p.done ? 'done' : i === nx ? 'next' : p.seen ? 'started' : '';
  const chip = p.done ? 'הושלם ✓' : i === nx ? 'הצעד הבא' : p.seen ? 'בתהליך' : '';
  return `<li class="step ${cls}"><a href="#step-${i + 1}">
    <span class="num" aria-hidden="true">${p.done ? '✓' : i + 1}</span>
    <span class="st-main"><span class="st-title">${esc(s.title)}</span>
    <span class="st-meta">סרטון ${s.video.dur} דק׳ · ${UNIT.practice.n} שאלות${p.best ? ` · התוצאה הכי טובה: ${p.best} מתוך ${UNIT.practice.n}` : ''}</span></span>
    ${chip ? `<span class="chip">${chip}</span>` : ''}
  </a></li>`;
}
function testCard() {
  const t = prog.test || {};
  return `<a class="test-card ${t.done ? 'done' : ''}" href="#test">
    <span class="num" aria-hidden="true">${t.done ? '✓' : '★'}</span>
    <span class="st-main"><span class="st-title">${UNIT.test.title}</span>
    <span class="st-meta">${UNIT.test.n} שאלות, אחת מכל שלב. כדי לעבור צריך ${UNIT.test.pass} נכונות${t.best ? ` · התוצאה הכי טובה: ${t.best} מתוך ${UNIT.test.n}` : ''}</span></span>
    ${t.done ? '<span class="chip">עבר ✓</span>' : ''}
  </a>`;
}

/* ---------- מסך שלב ---------- */
const EMBED = !/claude/i.test(location.hostname);
function videoHTML(v) {
  const url = `https://www.youtube.com/watch?v=${v.id}`;
  const player = EMBED
    ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1&hl=iw" title="${esc(v.title)}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : `<a class="video ph" href="${url}" target="_blank" rel="noopener"><span class="play" aria-hidden="true">▶</span><span>בטיוטה הזו הסרטון נפתח ביוטיוב. באתר עצמו הוא יתנגן כאן, בתוך הדף.</span></a>`;
  return `${player}<p class="vmeta">הסרטון: ${esc(v.title)} · ${v.dur} דק׳ · <a href="${url}" target="_blank" rel="noopener">פתיחה ביוטיוב</a></p>`;
}

function showStep(i) {
  const s = UNIT.steps[i], p = st(i), n = UNIT.steps.length;
  p.seen = true;
  save();
  document.title = `${s.title} · בקצב שלי`;
  app.innerHTML = `
  <nav class="crumbs"><a href="#">→ כל השלבים</a></nav>
  <header class="step-head">
    <p class="kicker">שלב ${i + 1} מתוך ${n}${p.done ? ' · <span class="ok">הושלם ✓</span>' : ''}</p>
    <h1>${esc(s.title)}</h1>
    <p class="lead">${rich(s.about)}</p>
  </header>
  <section class="video-card" id="video">${videoHTML(s.video)}</section>
  <section class="practice-intro" id="practice">
    <h2>תרגול</h2>
    <p>${UNIT.practice.n} שאלות. כדי להשלים את השלב צריך ${UNIT.practice.pass} תשובות נכונות בניסיון הראשון ובלי רמז. ברמזים ובפתרון המלא אפשר להיעזר כמה שרוצים, ככה לומדים.</p>
    <button class="btn primary big" id="start">צפיתי בסרטון, אפשר לתרגל ←</button>
  </section>
  <nav class="step-nav">
    ${i > 0 ? `<a href="#step-${i}">→ לשלב הקודם</a>` : '<span></span>'}
    ${i < n - 1 ? `<a href="#step-${i + 2}">לשלב הבא ←</a>` : '<a href="#test">למבחן הסיכום ←</a>'}
  </nav>`;
  document.getElementById('start').onclick = () => startPractice(i);
}

function startPractice(i) {
  const s = UNIT.steps[i], host = document.getElementById('practice');
  const { n, pass } = UNIT.practice;
  st(i).rounds++;
  save();
  const last = i === UNIT.steps.length - 1;
  const nextLink = cls => (last ? `<a class="btn ${cls}" href="#test">למבחן הסיכום ←</a>` : `<a class="btn ${cls}" href="#step-${i + 2}">לשלב הבא ←</a>`);
  runPractice(host, {
    n, pass,
    make: (q, bag) => GEN[s.gen](LEVELS[q] || 3, { i: q, bag }),
    onFinish: score => { const p = st(i); p.best = Math.max(p.best, score); if (score >= pass) p.done = true; save(); },
    passTitle: 'כל הכבוד! השלב הושלם ✓',
    endHTML: ok => (ok
      ? `${nextLink('primary')}<button class="btn ghost" data-act="again">עוד סבב תרגול</button>`
      : `<button class="btn primary" data-act="again">סבב חדש</button><button class="btn ghost" data-act="video">לצפות שוב בסרטון</button>${nextLink('ghost')}`),
    again: () => startPractice(i),
  });
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- מבחן הסיכום ---------- */
function showTest() {
  document.title = `${UNIT.test.title} · בקצב שלי`;
  app.innerHTML = `
  <nav class="crumbs"><a href="#">→ כל השלבים</a></nav>
  <header class="step-head">
    <p class="kicker">סוף היחידה</p>
    <h1>${UNIT.test.title}</h1>
    <p class="lead">${UNIT.test.n} שאלות, אחת מכל שלב. כדי לעבור צריך ${UNIT.test.pass} תשובות נכונות בניסיון הראשון ובלי רמז.</p>
  </header>
  <section class="practice-intro" id="practice">
    <button class="btn primary big" id="start">להתחיל את המבחן ←</button>
  </section>`;
  document.getElementById('start').onclick = startTest;
}
function startTest() {
  const host = document.getElementById('practice');
  runPractice(host, {
    title: UNIT.test.title, n: UNIT.test.n, pass: UNIT.test.pass,
    make: (q, bag) => GEN[TEST_PLAN[q][0]](TEST_PLAN[q][1], { bag }),
    onFinish: score => { const t = prog.test; t.best = Math.max(t.best || 0, score); if (score >= UNIT.test.pass) t.done = true; save(); },
    passTitle: 'עברת את מבחן הסיכום! ✓',
    endHTML: ok => (ok
      ? '<a class="btn primary" href="#">חזרה לכל השלבים</a><button class="btn ghost" data-act="again">מבחן נוסף</button>'
      : '<button class="btn primary" data-act="again">לנסות שוב</button><a class="btn ghost" href="#">חזרה לשלבים</a>'),
    again: startTest,
  });
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- רכיב התרגול ---------- */
const PRAISE = ['נכון! ✓', 'מצוין! ✓', 'יפה מאוד! ✓', 'בדיוק! ✓', 'כל הכבוד! ✓'];
let hintNoteShown = false;

function inputHTML(ex) {
  const rtl = ex.labelDir === 'rtl';
  const label = ex.label ? `<label class="lab" for="ans">${rtl ? esc(ex.label) : M(ex.label)}</label>` : '';
  const keys = rtl ? '' : `<span class="keys" dir="ltr"><button type="button" class="key" data-k="-" aria-label="מינוס">−</button>${ex.note ? '<button type="button" class="key" data-k="/" aria-label="קו שבר">/</button>' : ''}</span>`;
  return `<div class="ans-row" dir="${rtl ? 'rtl' : 'ltr'}">${label}<input id="ans" class="ans" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" dir="ltr" aria-label="התשובה">${ex.suffix ? `<span class="suffix">${esc(ex.suffix)}</span>` : ''}${keys}</div>`;
}
function choicesHTML(ex) {
  return `<div class="choices" role="radiogroup" aria-label="תשובות">${ex.choices.map((c, k) =>
    `<button type="button" class="choice" role="radio" aria-checked="false" data-k="${k}"><span class="radio" aria-hidden="true"></span><span class="ctext">${ex.choiceMath ? M(c) : rich(c)}</span></button>`).join('')}</div>`;
}
function solHTML(steps) {
  return '<h3>הפתרון, צעד אחר צעד</h3>' + steps.map(s => {
    if (s.m) return `<div class="sm">${M(s.m)}</div>`;
    if (s.ok) return `<p class="sok">${rich(s.ok)}</p>`;
    if (s.table) {
      const head = s.table.head.map(h => `<th scope="col">${rich(h)}</th>`).join('');
      const rows = s.table.rows.map(r => `<tr>${r.map((c, j) => (j ? `<td>${rich(c)}</td>` : `<th scope="row">${rich(c)}</th>`)).join('')}</tr>`).join('');
      return `<div class="scroll"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    return `<p>${rich(s.t)}</p>`;
  }).join('');
}
function insertAt(input, ch) {
  const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a;
  input.value = input.value.slice(0, a) + ch + input.value.slice(b);
  input.focus();
  try { input.setSelectionRange(a + 1, a + 1); } catch (e) { /* לא נתמך */ }
}

function runPractice(host, { n, pass, make, onFinish, endHTML, again, passTitle, title = 'תרגול' }) {
  const S = { q: 0, res: Array(n).fill(null), bag: {} };
  host.className = 'practice';
  host.innerHTML = `<div class="p-top"><h2>${esc(title)}</h2><div class="dots" role="list" aria-label="התקדמות בסבב"></div></div><div class="qwrap"></div>`;
  const dotsEl = host.querySelector('.dots'), qwrap = host.querySelector('.qwrap');
  const drawDots = () => {
    dotsEl.innerHTML = S.res.map((r, k) => {
      const cls = r || (k === S.q ? 'cur' : '');
      const sym = r === 'ok' ? '✓' : r === 'help' ? '•' : r === 'bad' ? '✗' : '';
      const lab = r === 'ok' ? 'נכון' : r === 'help' ? 'נכון בעזרת רמז או ניסיון נוסף' : r === 'bad' ? 'הוצג פתרון' : k === S.q ? 'עכשיו' : 'עוד לא';
      return `<span class="dot ${cls}" role="listitem" title="שאלה ${k + 1}: ${lab}" aria-label="שאלה ${k + 1}: ${lab}">${sym}</span>`;
    }).join('');
  };
  const nextQ = () => { if (S.q >= n) return finish(); drawDots(); showQ(make(S.q, S.bag)); };

  function showQ(ex) {
    const q = { tries: 0, hints: 0, done: false, sel: null };
    if (window.__debug) window.__ex = ex;
    qwrap.innerHTML = `
      <div class="qcard">
        <p class="qnum">שאלה ${S.q + 1} מתוך ${n}</p>
        <div class="prompt">${rich(ex.prompt)}</div>
        ${ex.visual ? `<div class="visual">${ex.visual}</div>` : ''}
        ${ex.kind === 'choice' ? choicesHTML(ex) : inputHTML(ex)}
        ${ex.note ? `<p class="note">${rich(ex.note)}</p>` : ''}
        <div class="fb" role="status" aria-live="polite"></div>
        <div class="hints"></div>
        <div class="sol" hidden></div>
        <div class="actions">
          <button class="btn primary" data-a="check">בדיקה</button>
          <button class="btn ghost" data-a="hint">רמז</button>
          <button class="btn ghost" data-a="show" hidden>הצגת הפתרון</button>
          <button class="btn primary" data-a="next" hidden>${S.q + 1 < n ? 'לשאלה הבאה ←' : 'לסיכום ←'}</button>
          <button class="btn link" data-a="how" hidden>איך פותרים?</button>
        </div>
      </div>`;
    const card = qwrap.firstElementChild;
    const $ = sel => card.querySelector(sel);
    const btn = a => $(`[data-a="${a}"]`);
    const input = $('input.ans'), fb = $('.fb'), sol = $('.sol');
    const say = (msg, kind) => { fb.className = `fb ${kind}`; fb.textContent = msg; };
    const setRes = r => { S.res[S.q] = r; drawDots(); };
    const revealSol = () => { sol.innerHTML = solHTML(ex.solution); sol.hidden = false; };
    const markChoices = () => card.querySelectorAll('.choice').forEach(c => { if (+c.dataset.k === ex.correct) c.classList.add('right'); });
    const finishQ = () => {
      q.done = true;
      ['check', 'hint', 'show'].forEach(a => { btn(a).hidden = true; });
      btn('next').hidden = false;
      if (input) input.readOnly = true;
      card.querySelectorAll('.choice').forEach(b => { b.disabled = true; });
      btn('next').focus({ preventScroll: true });
    };

    if (input) {
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (q.done) go(); else check(); } });
      card.querySelectorAll('.key').forEach(k => k.addEventListener('click', () => insertAt(input, k.dataset.k)));
      if (S.q > 0) setTimeout(() => input.focus({ preventScroll: true }), 60);
    } else {
      card.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
        if (q.done) return;
        q.sel = +b.dataset.k;
        card.querySelectorAll('.choice').forEach(c => { c.classList.toggle('sel', c === b); c.classList.remove('wrong'); c.setAttribute('aria-checked', String(c === b)); });
      }));
    }

    function check() {
      let res;
      if (ex.kind === 'choice') {
        if (q.sel == null) return say('בחרו אחת מהתשובות.', 'info');
        res = q.sel === ex.correct ? 'correct' : 'wrong';
      } else {
        const r = checkAnswer(ex, input.value);
        if (r.status === 'format') return say(r.msg, 'info');
        res = r.status;
      }
      if (res === 'correct') {
        const clean = q.tries === 0 && q.hints === 0;
        setRes(clean ? 'ok' : 'help');
        say(clean ? pick(PRAISE) : 'נכון! השאלה הזו לא נספרת, כי נעזרת ברמז או שהיה ניסיון קודם. ככה בדיוק לומדים.', 'good');
        if (ex.kind === 'choice') markChoices();
        finishQ();
        btn('how').hidden = false;
      } else {
        q.tries++;
        say(q.tries === 1 ? 'לא בדיוק. נסו שוב, קחו רמז, או הציגו את הפתרון.' : 'עדיין לא. כדאי לקחת רמז או להציג את הפתרון.', 'bad');
        btn('show').hidden = false;
        if (input) { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); input.select(); }
        else card.querySelector(`.choice[data-k="${q.sel}"]`)?.classList.add('wrong');
      }
    }
    function hint() {
      if (q.hints >= ex.hints.length) return;
      const box = $('.hints'), h = document.createElement('div');
      h.className = 'hint';
      h.innerHTML = `<b>רמז ${q.hints + 1} מתוך ${ex.hints.length}:</b> ${rich(ex.hints[q.hints])}`;
      box.append(h);
      q.hints++;
      if (!hintNoteShown) {
        hintNoteShown = true;
        const note = document.createElement('p');
        note.className = 'hint-note';
        note.textContent = 'שאלה שנעזרים בה ברמז לא נספרת להשלמת השלב, אבל מותר ואפילו כדאי להיעזר.';
        box.append(note);
      }
      const b = btn('hint');
      if (q.hints >= ex.hints.length) { b.disabled = true; b.textContent = 'אין עוד רמזים'; btn('show').hidden = false; }
      else b.textContent = 'רמז נוסף';
    }
    function show() {
      revealSol();
      if (!q.done) {
        setRes('bad');
        if (ex.kind === 'choice') markChoices(); else input.value = ex.answer.toText();
        say('הנה הפתרון המלא. קראו אותו בעיון, ואחר כך המשיכו לשאלה הבאה.', 'info');
        finishQ();
      }
      sol.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    function go() { S.q++; nextQ(); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    btn('check').onclick = check;
    btn('hint').onclick = hint;
    btn('show').onclick = show;
    btn('next').onclick = go;
    btn('how').onclick = () => { revealSol(); btn('how').hidden = true; };
  }

  function finish() {
    drawDots();
    const score = S.res.filter(r => r === 'ok').length, ok = score >= pass;
    onFinish(score);
    qwrap.innerHTML = `<div class="result ${ok ? 'pass' : 'retry'}">
      <div class="score"><b>${score}</b><span>מתוך ${n}</span></div>
      <h3>${ok ? passTitle : 'כמעט!'}</h3>
      <p>${ok ? `ענית נכון על ${score} שאלות בניסיון הראשון.` : `כדי לעבור צריך ${pass} תשובות נכונות בניסיון הראשון ובלי רמז. אפשר לצפות שוב בסרטון, או לנסות סבב חדש עם שאלות חדשות.`}</p>
      <div class="actions">${endHTML(ok)}</div></div>`;
    qwrap.querySelector('[data-act="again"]')?.addEventListener('click', again);
    qwrap.querySelector('[data-act="video"]')?.addEventListener('click', () => document.getElementById('video')?.scrollIntoView({ behavior: 'smooth' }));
  }
  nextQ();
}

/* ---------- כותרת תחתונה ---------- */
function renderFoot() {
  foot.innerHTML = `
    <p>הסרטונים הם של <a href="https://www.khanacademy.org" target="_blank" rel="noopener">אקדמיית קהאן (Khan Academy)</a>, בדיבוב לעברית מהערוץ KhanAcademyHebrew ביוטיוב. כל החומרים של אקדמיית קהאן זמינים בחינם באתר khanacademy.org. הסרטונים מוצגים כאן לשימוש לא מסחרי, לפי <a href="https://support.khanacademy.org/hc/en-us/articles/202262954-Can-I-use-Khan-Academy-s-videos-name-materials-links-" target="_blank" rel="noopener">רישיון CC BY-NC-SA</a>. האתר הזה אינו קשור לאקדמיית קהאן ואינו מטעמה.</p>
    <p>התרגילים, הרמזים והפתרונות נכתבו במיוחד לאתר הזה. ההתקדמות נשמרת רק בדפדפן שבמכשיר הזה.</p>
    <p class="reset"><button class="btn link" id="reset">איפוס ההתקדמות במכשיר הזה</button></p>`;
  foot.querySelector('#reset').onclick = () => {
    const p = foot.querySelector('.reset');
    p.innerHTML = 'למחוק את כל ההתקדמות במכשיר הזה? <button class="btn small danger" id="yes">כן, למחוק</button> <button class="btn small ghost" id="no">ביטול</button>';
    p.querySelector('#yes').onclick = () => { prog = { steps: {}, test: {} }; save(); renderFoot(); route(); };
    p.querySelector('#no').onclick = renderFoot;
  };
}

renderFoot();
route();
