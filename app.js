// app.js · ממשק האתר: מסך הבית (כל היחידות), מסך יחידה, מסך שלב (סרטון ותרגול), ומבחן סיכום.
import { UNITS, unitById } from './units.js';
import { checkAnswer, exprLetters, pick } from './exercises.js';
import { widgetFor } from './widgets.js';
import { mathHTML, pieces, NB } from './helpers.js';
import * as sync from './sync.js';

const app = document.getElementById('app');
const foot = document.getElementById('foot');
const who = document.getElementById('who');

/* ---------- טקסט ומתמטיקה ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// הסימן של זווית מצויר, כי לא בכל מחשב יש גופן שכולל אותו
const ANGLE = { '∢': 'M18 3 L2 9.5 L18 16 M11.5 5.6 A8 8 0 0 1 11.5 13.4', '∠': 'M17 3 L3 16 L18 16' };
function inl(s) {
  let o = '';
  for (const ch of s) {
    if (/[a-zA-Z]/.test(ch)) o += `<i>${ch}</i>`;
    else if (ANGLE[ch]) o += `<svg class="ang" viewBox="0 0 20 19" role="img" aria-label="זווית"><path d="${ANGLE[ch]}"/></svg>`;
    else if (ch === '-') o += '−';
    else if (ch === '*') o += '·';
    else if (ch === '<') o += '&lt;';
    else if (ch === '>') o += '&gt;';
    else if (ch === '&') o += '&amp;';
    else o += ch;
  }
  return o;
}
const renderMath = s => mathHTML(String(s), inl); // גם שברים, חזקות ושורשים
const M = s => (String(s).length > 8 ? `<span class="m long" dir="ltr">${pieces(String(s), inl)}</span>` : `<span class="m" dir="ltr">${renderMath(s)}</span>`);
const rich = t => String(t).replace(/ (?=₪)/g, NB).split('$').map((part, i, P) => {
  if (i % 2 === 0) return esc(part).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const end = part.length > 8 && P[i + 1] && P[i + 1].match(/^[.,:;?!)"]+/); // סימן פיסוק נשאר ליד הביטוי הארוך, ולא יורד לבדו לשורה הבאה
  if (end) P[i + 1] = P[i + 1].slice(end[0].length);
  return end ? `<span class="nw">${M(part)}${esc(end[0])}</span>` : M(part);
}).join('');

/* ---------- התקדמות: בדפדפן, ואחרי כניסה גם בגיליון של המורה ---------- */
const DEFAULT_LEVELS = [1, 1, 2, 2, 3, 2, 3, 2, 3, 3];
const guestKey = u => `bekesev:${u.id}:v1`;
const metaOf = u => ({ id: u.id, title: u.title, steps: u.steps.map(s => s.title), n: u.practice.n, testN: u.test.n });
function loadGuest(u) {
  try { const p = JSON.parse(localStorage.getItem(guestKey(u))); if (p && p.steps) return sync.cleanProgress(p); } catch (e) { /* אין גישה לאחסון */ }
  return sync.emptyProgress();
}
let user = sync.enabled ? sync.currentUser() : null;
let welcome = false;
const progs = {}; // ההתקדמות בכל יחידה, לפי המזהה שלה
function progOf(u) {
  if (!progs[u.id]) progs[u.id] = user ? sync.mergeProgress(sync.readCache(u.id, user), null) : loadGuest(u);
  return progs[u.id];
}
const forgetAll = () => Object.keys(progs).forEach(k => delete progs[k]);
function onMerged(u, server) {
  if (!user) return;
  progs[u.id] = sync.mergeProgress(progOf(u), server);
  sync.writeCache(u.id, user, progs[u.id]);
}
function save(u) {
  const p = progOf(u);
  if (user) { sync.writeCache(u.id, user, p); sync.queueSave(user, metaOf(u), p, server => onMerged(u, server)); return; }
  try { localStorage.setItem(guestKey(u), JSON.stringify(p)); } catch (e) { /* ממשיכים בלי לשמור */ }
}
const st = (u, i) => (progOf(u).steps[i] ||= { seen: false, best: 0, of: 0, done: false, rounds: 0 });
const doneCount = u => u.steps.filter((_, i) => progOf(u).steps[i]?.done).length;
const nextIdx = u => u.steps.findIndex((_, i) => !progOf(u).steps[i]?.done);
const firstName = name => String(name).trim().split(/\s+/)[0];
// תוצאה טובה יותר: אחוז גבוה יותר של תשובות נכונות, ובשוויון, סבב ארוך יותר
const better = (s, o, bs, bo) => !bs || s * bo > bs * o || (s * bo === bs * o && o > bo);

/* ---------- ניווט ----------
   #                        מסך הבית
   #<יחידה>                  מסך היחידה, למשל #negatives-1
   #<יחידה>/step-3           שלב 3
   #<יחידה>/test             מבחן הסיכום
   #step-3, #test            כתובות ישנות של יחידת המשוואות */
let view = 'home', unit = null, backTo = '';
const unitHref = u => `#${u.id}`;
const stepHref = (u, i) => `#${u.id}/step-${i + 1}`;
const testHref = u => `#${u.id}/test`;
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const legacy = h.match(/^(step-\d+|test)$/);
  if (legacy) { history.replaceState(null, '', `#equations-1/${legacy[1]}`); return route(); }
  if (h === 'login') { showLogin(); return; }
  backTo = h ? `#${h}` : '';
  const m = h.match(/^([a-z0-9-]+)(?:\/(?:step-(\d+)|(test)))?$/);
  const u = m && unitById(m[1]);
  unit = u;
  if (u && m[2] && u.steps[+m[2] - 1]) { view = 'step'; showStep(u, +m[2] - 1); }
  else if (u && m[3]) { view = 'test'; showTest(u); }
  else if (u && !m[2]) { view = 'unit'; showUnit(u); }
  else { view = 'home'; unit = null; showHome(); }
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
addEventListener('hashchange', route);
const rerender = () => { if (view === 'home') showHome(); else if (view === 'unit' && unit) showUnit(unit); };

/* ---------- כניסה לפי שם ---------- */
function renderWho() {
  if (!who) return;
  if (!sync.enabled) { who.innerHTML = ''; return; }
  if (user) {
    who.innerHTML = `<span class="me" title="${esc(user.name)}">שלום, ${esc(firstName(user.name))}</span><span class="sync" id="sync"></span><button class="btn small on-brand" id="logout">יציאה</button>`;
    who.querySelector('#logout').onclick = logout;
    paintSync(sync.getStatus());
  } else {
    who.innerHTML = '<a class="btn small on-brand" href="#login">כניסה</a>';
  }
}
const SYNC_TEXT = { idle: '', pending: 'שומר…', saving: 'שומר…', saved: 'נשמר ✓', error: 'לא נשמר, מנסה שוב…', fatal: 'לא נשמר' };
function paintSync(s) {
  const el = document.getElementById('sync');
  if (!el) return;
  el.textContent = SYNC_TEXT[s] ?? '';
  el.className = `sync ${s}`;
}
sync.onStatus(paintSync);

function loginCard(inline) {
  return `<section class="login-card" aria-labelledby="login-h">
    <h2 id="login-h">כניסה</h2>
    <p>כתבו את השם המלא שלכם (שם פרטי ושם משפחה), וההתקדמות תישמר ותחכה לכם בכל מכשיר.</p>
    <form id="login-form" novalidate>
      <label class="sr" for="login-name">השם המלא</label>
      <input id="login-name" class="login-name" type="text" autocomplete="off" spellcheck="false" placeholder="השם המלא שלי" dir="auto" maxlength="60">
      <button class="btn primary" type="submit" id="login-go">כניסה</button>
      <label class="remember"><input type="checkbox" id="login-remember"> לזכור אותי במכשיר הזה (רק במכשיר שלי, לא במכשיר משותף)</label>
      <p class="login-msg" id="login-msg" role="status" aria-live="polite"></p>
    </form>
    ${inline ? '<button class="btn link" id="as-guest">להמשיך בלי כניסה</button>' : ''}
  </section>`;
}
function bindLogin(after) {
  const form = app.querySelector('#login-form');
  if (!form) return;
  form.addEventListener('submit', e => { e.preventDefault(); doLogin(form, after); });
  app.querySelector('#as-guest')?.addEventListener('click', () => { sync.chooseGuest(); rerender(); });
}
const LOGIN_ERR = {
  not_found: 'לא מצאנו את השם הזה ברשימה. כתבו את השם המלא, כמו שהוא מופיע אצל המורה.',
  duplicate: 'ברשימה יש שני ילדים עם השם הזה. בקשו מהמורה להוסיף משהו שיבדיל ביניהם.',
  network: 'אין חיבור כרגע. בדקו את האינטרנט ונסו שוב.',
  bad_name: 'כדי להירשם כותבים שם פרטי ושם משפחה, באותיות בלבד.',
  closed: 'לא מצאנו את השם הזה ברשימה. כדי להצטרף, בקשו מהמורה להוסיף אתכם.',
  too_many: 'היום נרשמו כבר הרבה ילדים חדשים. בקשו מהמורה להוסיף אתכם לרשימה.',
};
// ההתקדמות מהגיליון: ממזגים כל יחידה עם מה ששמור במכשיר. מחזיר אילו יחידות השתנו כאן, ואילו מפגרות בגיליון.
function absorb(res, askedUnit) {
  const out = { changedHere: false, behind: [] };
  for (const u of UNITS) {
    const server = res.all ? res.all[u.id] || null : u.id === askedUnit ? res.progress : undefined;
    if (server === undefined) continue;
    const local = progOf(u), merged = sync.mergeProgress(local, server);
    if (!sync.sameProgress(merged, local)) out.changedHere = true;
    if (!sync.sameProgress(merged, server)) out.behind.push(u);
    progs[u.id] = merged;
    sync.writeCache(u.id, user, merged);
  }
  return out;
}
async function doLogin(form, after, register = false) {
  const input = form.querySelector('#login-name'), go = form.querySelector('#login-go'), msg = form.querySelector('#login-msg');
  const name = input.value.replace(/\s+/g, ' ').trim();
  const say = (t, kind = 'bad') => { msg.textContent = t; msg.className = `login-msg ${kind}`; };
  if (!sync.nameKey(name)) { say('כתבו את השם המלא שלכם.'); input.focus(); return; }
  go.disabled = true; go.textContent = 'נכנסים…'; say('', '');
  const asked = (unit || UNITS[0]).id;
  const res = await sync.login(name, asked, register);
  go.disabled = false; go.textContent = 'כניסה';
  if (res && !res.ok && res.error === 'not_found' && !register) {
    if (res.signup && sync.nameWords(name) >= 2) { askToJoin(form, name, after); return; }
    say(res.signup ? 'לא מצאנו את השם הזה ברשימה. כתבו שם פרטי ושם משפחה.' : LOGIN_ERR.closed);
    input.focus(); input.select();
    return;
  }
  if (!res || !res.ok) { say(LOGIN_ERR[res && res.error] || 'משהו השתבש. נסו שוב עוד רגע.'); input.focus(); input.select(); return; }
  user = { name: res.name || name, remember: form.querySelector('#login-remember').checked };
  sync.setUser(user);
  forgetAll();
  const { behind } = absorb(res, asked);
  behind.forEach(save);
  lastRefresh = Date.now();
  welcome = res.registered ? 'joined' : 'back';
  renderWho();
  renderFoot();
  after();
}
// שם שלא ברשימה: שואלים לפני שמוסיפים, כדי שטעות הקלדה לא תיצור ילד חדש.
function askToJoin(form, name, after) {
  const msg = form.querySelector('#login-msg');
  msg.className = 'login-msg join';
  msg.innerHTML = `<span>לא מצאנו את <b>${esc(name)}</b> ברשימה. זו הפעם הראשונה שלך כאן?</span>
    <span class="join-actions"><button type="button" class="btn small primary" id="join-yes">כן, להצטרף בשם הזה</button><button type="button" class="btn small ghost" id="join-no">לא, אכתוב שוב</button></span>`;
  msg.querySelector('#join-yes').onclick = () => doLogin(form, after, true);
  msg.querySelector('#join-no').onclick = () => {
    msg.textContent = '';
    msg.className = 'login-msg';
    const input = form.querySelector('#login-name');
    input.focus();
    input.select();
  };
  msg.querySelector('#join-yes').focus();
}
function showLogin() {
  if (!sync.enabled || user) { location.hash = backTo; return; }
  view = 'login';
  document.title = 'כניסה · כאן חשבון';
  app.innerHTML = `<nav class="crumbs"><a href="${backTo || '#'}">→ חזרה</a></nav>${loginCard(false)}`;
  bindLogin(() => { location.hash = backTo || ''; });
  setTimeout(() => app.querySelector('#login-name')?.focus(), 0);
}
function logout() {
  sync.flushNow();
  sync.dropPending();
  sync.clearUser(UNITS.map(u => u.id), user);
  user = null;
  forgetAll();
  renderWho();
  renderFoot();
  if (location.hash) location.hash = ''; else route();
}

// בטעינה (ואחרי חזרה לדף): מביאים מהגיליון את ההתקדמות העדכנית, למקרה שהילד תרגל במכשיר אחר.
let lastRefresh = 0;
async function refresh() {
  if (!user) return;
  const u = user, asked = (unit || UNITS[0]).id;
  lastRefresh = Date.now();
  const res = await sync.login(u.name, asked);
  if (user !== u) return;
  if (res.ok) {
    const { changedHere, behind } = absorb(res, asked);
    behind.forEach(save);
    if (changedHere) rerender();
  } else if (res.error === 'not_found' || res.error === 'duplicate') {
    sync.clearUser(UNITS.map(x => x.id), user);
    user = null;
    forgetAll();
    renderWho();
    renderFoot();
    route();
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && user && Date.now() - lastRefresh > 60000) refresh();
});

/* ---------- מסך הבית: כל היחידות ---------- */
function greeting() {
  const askLogin = sync.enabled && !user && !sync.guestChosen();
  const hello = user && welcome ? `<p class="welcome" role="status">שלום, ${esc(firstName(user.name))}! ${welcome === 'joined' ? 'נרשמת, ו' : ''}מעכשיו ההתקדמות שלך נשמרת, ואפשר להמשיך מכל מכשיר.</p>` : '';
  welcome = false;
  return { askLogin, html: askLogin ? loginCard(true) : hello };
}
function showHome() {
  document.title = 'כאן חשבון · מתמטיקה בעברית, בקצב שלי';
  const g = greeting();
  app.innerHTML = `
  ${g.html}
  <section class="intro-band">
    <h1>כאן חשבון</h1>
    <p class="lead">בכל שלב צופים בסרטון קצר בעברית, בדרך כלל של אקדמיית קהאן, או קוראים הסבר קצר, ואחריו מתרגלים עם רמזים ופתרון מלא, עד שזה יושב טוב. לומדים לבד, בקצב שלכם.</p>
  </section>
  <h2 class="sec">היחידות</h2>
  <p class="sec-note">מומלץ ללמוד לפי הסדר: כל יחידה נשענת על היחידות שלפניה.</p>
  <ol class="units">${UNITS.map(unitCard).join('')}</ol>`;
  if (g.askLogin) bindLogin(() => { showHome(); window.scrollTo(0, 0); });
}
function unitCard(u, k) {
  const n = u.steps.length, done = doneCount(u), started = Object.keys(progOf(u).steps).length > 0, all = done === n;
  const chip = all ? (progOf(u).test.done ? 'הושלמה ✓' : 'נשאר מבחן הסיכום') : started ? 'בתהליך' : '';
  return `<li class="unit-card ${all ? 'done' : started ? 'started' : ''}"><a href="${unitHref(u)}">
    <span class="uc-num" aria-hidden="true">${k + 1}</span>
    <span class="uc-main">
      <span class="kicker">${n} שלבים</span>
      <span class="uc-title">${esc(u.title)}</span>
      <span class="uc-blurb">${esc(u.blurb || '')}</span>
      <span class="overall"><span class="bar" role="progressbar" aria-label="שלבים שהושלמו ביחידה ${esc(u.title)}" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${n}"><span style="width:${Math.round((done / n) * 100)}%"></span></span><span>${done} מתוך ${n} שלבים הושלמו</span></span>
    </span>
    ${chip ? `<span class="chip">${chip}</span>` : ''}
  </a></li>`;
}

/* ---------- מסך היחידה ---------- */
const rule = u => `${u.practice.pass} נכונות${u.practice.quick ? `, או ${u.practice.quick} הראשונות ברצף` : ''}, והשלב הושלם`;
function showUnit(u) {
  document.title = `${u.title} · כאן חשבון`;
  const p = progOf(u), n = u.steps.length, done = doneCount(u), nx = nextIdx(u), started = Object.keys(p.steps).length > 0;
  const cta = nx === -1
    ? `<a class="btn accent big" href="${testHref(u)}">${p.test.done ? 'לעשות שוב את מבחן הסיכום' : 'כל השלבים הושלמו! למבחן הסיכום'} ←</a>`
    : `<a class="btn primary big" href="${stepHref(u, nx)}">${started ? 'להמשיך' : 'להתחיל'}: שלב ${nx + 1} ←</a>`;
  const pres = [].concat(u.prereq || []).map(r => ({ ...r, unit: unitById(r.id) })).filter(r => r.unit);
  const g = greeting();
  app.innerHTML = `
  ${g.html}
  <nav class="crumbs"><a href="#">→ כל היחידות</a></nav>
  <section class="hero">
    <div class="hero-text">
      <p class="kicker">${n} שלבים</p>
      <h1>${esc(u.title)}</h1>
      <p class="lead">${videoLead(u)}, ואחריו מתרגלים עד שזה יושב טוב. לומדים לבד, בקצב שלכם.</p>
      <div class="overall">
        <div class="bar" role="progressbar" aria-label="שלבים שהושלמו" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${n}"><span style="width:${Math.round((done / n) * 100)}%"></span></div>
        <span>${done} מתוך ${n} שלבים הושלמו</span>
      </div>
      ${cta}
    </div>
    <div class="hero-art" aria-hidden="true">${u.art()}<p class="m-cap">${M(u.cap)}</p></div>
  </section>
  ${pres.length ? `<p class="tip">${pres.map(r => `${esc(r.text)} <a href="${unitHref(r.unit)}">${esc(r.unit.title)}</a>.`).join(' ')}</p>` : ''}
  <section class="how" aria-label="איך זה עובד">
    <div><b>1</b><span>${u.steps.every(s => s.video) ? 'צופים בסרטון' : 'צופים בסרטון, או קוראים הסבר קצר'}</span></div>
    <div><b>2</b><span>מתרגלים עד ${u.practice.n} שאלות, עם רמזים ופתרון מלא</span></div>
    <div><b>3</b><span>${rule(u)}</span></div>
  </section>
  <h2 class="sec">השלבים</h2>
  <ol class="steps">${u.steps.map((s, i) => stepItem(u, s, i, nx)).join('')}</ol>
  ${testCard(u)}`;
  if (g.askLogin) bindLogin(() => { showUnit(u); window.scrollTo(0, 0); });
}
function stepItem(u, s, i, nx) {
  const p = progOf(u).steps[i] || {};
  const cls = p.done ? 'done' : i === nx ? 'next' : p.seen ? 'started' : '';
  const chip = p.done ? 'הושלם ✓' : i === nx ? 'הצעד הבא' : p.seen ? 'בתהליך' : '';
  return `<li class="step ${cls}"><a href="${stepHref(u, i)}">
    <span class="num" aria-hidden="true">${p.done ? '✓' : i + 1}</span>
    <span class="st-main"><span class="st-title">${esc(s.title)}</span>
    <span class="st-meta">${s.video ? `סרטון ${s.video.dur} דק׳` : (s.lesson || []).some(b => b.svg) ? 'הסבר קצר עם ציורים' : 'הסבר קצר'}${NB}· עד ${u.practice.n} שאלות${p.best ? `${NB}· התוצאה הכי טובה: ${p.best} מתוך ${p.of || u.practice.n}` : ''}</span></span>
    ${chip ? `<span class="chip">${chip}</span>` : ''}
  </a></li>`;
}
function testCard(u) {
  const t = progOf(u).test || {};
  return `<a class="test-card ${t.done ? 'done' : ''}" href="${testHref(u)}">
    <span class="num" aria-hidden="true">${t.done ? '✓' : '★'}</span>
    <span class="st-main"><span class="st-title">${u.test.title}</span>
    <span class="st-meta">${u.test.n} שאלות מכל השלבים. כדי לעבור צריך ${u.test.pass} נכונות${t.best ? `${NB}· התוצאה הכי טובה: ${t.best} מתוך ${u.test.n}` : ''}</span></span>
    ${t.done ? '<span class="chip">עבר ✓</span>' : ''}
  </a>`;
}

/* ---------- מסך שלב ---------- */
const EMBED = !/claude/i.test(location.hostname), YT = 'https://www.youtube-nocookie.com';
const mmss = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
function videoHTML(v) {
  const url = `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ''}`;
  const range = `${v.start ? `&start=${v.start}` : ''}${v.end ? `&end=${v.end}` : ''}${v.start ? `&enablejsapi=1&origin=${encodeURIComponent(location.origin)}` : ''}`; // enablejsapi: בשביל replayPart
  const name = `${v.title}${v.part ? ` (${v.part})` : ''}`;
  const player = EMBED
    ? `<div class="video"><iframe src="${YT}/embed/${v.id}?rel=0&modestbranding=1&hl=iw${range}" title="${esc(name)}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : `<a class="video ph" href="${url}" target="_blank" rel="noopener"><span class="play" aria-hidden="true">▶</span><span>בטיוטה הזו הסרטון נפתח ביוטיוב. באתר עצמו הוא יתנגן כאן, בתוך הדף${v.end ? `, וייעצר ב־${mmss(v.end)}` : ''}.</span></a>`;
  return `${player}<p class="vmeta">הסרטון: ${esc(name)} · ${v.by ? `מהערוץ "${esc(v.by)}" · ` : ''}${v.dur} דק׳ · <a href="${url}" target="_blank" rel="noopener">פתיחה ביוטיוב</a></p>`;
}

// חלק שמתחיל באמצע סרטון: כשהוא נגמר, מחזירים את הנגן לתחילת החלק. בלי זה, "הפעלה מחדש" ביוטיוב מתחילה את כל הסרטון מ־0:00
function replayPart(v) {
  const f = app.querySelector('.video iframe');
  if (!f || !v.start) return;
  const say = o => f.contentWindow && f.contentWindow.postMessage(JSON.stringify(o), '*'), act = (func, ...args) => say({ event: 'command', func, args });
  let heard = false;
  const hear = e => {
    if (!f.isConnected) return removeEventListener('message', hear); // עברו למסך אחר
    if (e.source !== f.contentWindow || e.origin !== YT) return;
    if (!heard) { heard = true; act('addEventListener', 'onStateChange'); }
    let d = {};
    try { d = JSON.parse(e.data) || {}; } catch { /* הודעה אחרת של הנגן */ }
    if (d.event === 'onStateChange' && d.info === 0) act('cueVideoById', { videoId: v.id, startSeconds: v.start, endSeconds: v.end });
  };
  addEventListener('message', hear);
  f.addEventListener('load', () => { // מבקשים מהנגן להודיע מה קורה בו, עד שהוא עונה
    let n = 0;
    const t = setInterval(() => (heard || ++n > 40 || !f.isConnected ? clearInterval(t) : say({ event: 'listening', id: 1, channel: 'widget' })), 250);
  });
}

// משפט הפתיחה במסך היחידה: כמה מהשלבים יש להם סרטון
function videoLead(u) {
  const n = u.steps.length, v = u.steps.filter(s => s.video).length, KHAN = `צופים בסרטון קצר ${u.steps.some(s => s.video && s.video.by) ? '' : 'של אקדמיית קהאן '}בעברית`; // by: סרטון של ערוץ אחר
  if (v === n) return `בכל שלב ${KHAN}`;
  if (v === 0) return 'בכל שלב קוראים הסבר קצר עם ציורים';
  if (v * 2 > n) return `ברוב השלבים ${KHAN}, ו${n - v > 1 ? 'בשלבים שאין להם' : 'בשלב שאין לו'} סרטון קוראים הסבר קצר עם ציורים`;
  return `${v === 1 ? 'בשלב אחד' : 'בחלק מהשלבים'} ${KHAN}, ובשאר השלבים קוראים הסבר קצר עם ציורים`;
}
// הסבר כתוב: בשלב שאין לו סרטון מדובב, או כסיכום קצר אחרי הסרטון
function lessonHTML(blocks, afterVideo) {
  return `<h2>${afterVideo ? 'בקיצור' : 'הסבר קצר'}</h2>` + blocks.map(b => {
    if (b.h) return `<h3>${rich(b.h)}</h3>`;
    if (b.m) return `<div class="sm">${M(b.m)}</div>`;
    if (b.svg) return `<div class="visual">${b.svg}</div>`;
    if (b.ok) return `<p class="sok">${rich(b.ok)}</p>`;
    if (b.table) return tableHTML(b.table);
    if (b.frac) return `<div class="sm" dir="rtl">${rich(b.frac[0])} = <span class="fr"><span class="nu">${rich(b.frac[1])}</span><span class="de">${rich(b.frac[2])}</span></span></div>`; // נוסחה במילים: [מה מחשבים, המונה, המכנה]
    return `<p>${rich(b.t)}</p>`;
  }).join('');
}

function showStep(u, i) {
  const s = u.steps[i], p = st(u, i), n = u.steps.length, pr = u.practice;
  p.seen = true;
  save(u);
  document.title = `${s.title} · כאן חשבון`;
  app.innerHTML = `
  <nav class="crumbs"><a href="${unitHref(u)}">→ ${esc(u.title)}: כל השלבים</a></nav>
  <header class="step-head">
    <p class="kicker">שלב ${i + 1} מתוך ${n}${p.done ? ' · <span class="ok">הושלם ✓</span>' : ''}</p>
    <h1>${esc(s.title)}</h1>
    <p class="lead">${rich(s.about)}</p>
  </header>
  ${s.video ? `<section class="video-card" id="video">${videoHTML(s.video)}</section>` : ''}
  ${s.lesson ? `<section class="lesson-card" id="${s.video ? 'lesson' : 'video'}">${lessonHTML(s.lesson, !!s.video)}</section>` : ''}
  <section class="practice-intro" id="practice">
    <h2>תרגול</h2>
    <p>עד ${pr.n} שאלות. כדי להשלים את השלב צריך ${pr.pass} תשובות נכונות בניסיון הראשון ובלי רמז${pr.quick ? `, ומי שעונה נכון על ${pr.quick} השאלות הראשונות ברצף מסיים מיד` : ''}. ברמזים ובפתרון המלא אפשר להיעזר כמה שרוצים, ככה לומדים.</p>
    <button class="btn primary big" id="start">${s.video ? 'צפיתי בסרטון' : 'קראתי את ההסבר'}, אפשר לתרגל ←</button>
  </section>
  <nav class="step-nav">
    ${i > 0 ? `<a href="${stepHref(u, i - 1)}">→ לשלב הקודם</a>` : '<span></span>'}
    ${i < n - 1 ? `<a href="${stepHref(u, i + 1)}">לשלב הבא ←</a>` : `<a href="${testHref(u)}">למבחן הסיכום ←</a>`}
  </nav>`;
  if (s.video) replayPart(s.video);
  document.getElementById('start').onclick = () => startPractice(u, i);
}

function startPractice(u, i) {
  const s = u.steps[i], host = document.getElementById('practice');
  const { n, pass, quick = 0 } = u.practice, levels = u.levels || DEFAULT_LEVELS;
  st(u, i).rounds++;
  save(u);
  const last = i === u.steps.length - 1;
  const nextLink = cls => (last ? `<a class="btn ${cls}" href="${testHref(u)}">למבחן הסיכום ←</a>` : `<a class="btn ${cls}" href="${stepHref(u, i + 1)}">לשלב הבא ←</a>`);
  runPractice(host, {
    n, pass, quick, stopEarly: true,
    // אחרי שאלה שלא הצליחה, השאלה הבאה קלה ברמה אחת
    make: (k, bag, prev) => { let lv = levels[k] || 3; if (prev && prev !== 'ok') lv = Math.max(1, lv - 1); return u.gen[s.gen](lv, { i: k, bag }); },
    onFinish: (score, of, ok) => { const p = st(u, i); if (better(score, of, p.best, p.of)) { p.best = score; p.of = of; } if (ok) p.done = true; save(u); },
    passTitle: 'כל הכבוד! השלב הושלם ✓',
    retryText: s.video ? 'אפשר לצפות שוב בסרטון, או לנסות סבב חדש עם שאלות חדשות.' : 'אפשר לקרוא שוב את ההסבר, או לנסות סבב חדש עם שאלות חדשות.',
    endHTML: ok => (ok
      ? `${nextLink('primary')}<button class="btn ghost" data-act="again">עוד סבב תרגול</button>`
      : `<button class="btn primary" data-act="again">סבב חדש</button><button class="btn ghost" data-act="video">${s.video ? 'לצפות שוב בסרטון' : 'לקרוא שוב את ההסבר'}</button>${nextLink('ghost')}`),
    again: () => startPractice(u, i),
  });
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- מבחן הסיכום ---------- */
function showTest(u) {
  document.title = `${u.test.title}: ${u.title} · כאן חשבון`;
  app.innerHTML = `
  <nav class="crumbs"><a href="${unitHref(u)}">→ ${esc(u.title)}: כל השלבים</a></nav>
  <header class="step-head">
    <p class="kicker">סוף היחידה</p>
    <h1>${u.test.title}</h1>
    <p class="lead">${u.test.n} שאלות מכל השלבים של היחידה. כדי לעבור צריך ${u.test.pass} תשובות נכונות בניסיון הראשון ובלי רמז.</p>
  </header>
  <section class="practice-intro" id="practice">
    <button class="btn primary big" id="start">להתחיל את המבחן ←</button>
  </section>`;
  document.getElementById('start').onclick = () => startTest(u);
}
function startTest(u) {
  const host = document.getElementById('practice'), p = progOf(u);
  p.test.tries = (p.test.tries || 0) + 1;
  save(u);
  runPractice(host, {
    title: u.test.title, n: u.test.n, pass: u.test.pass,
    make: (k, bag) => u.gen[u.plan[k][0]](u.plan[k][1], { bag }),
    onFinish: (score, of, ok) => { const t = progOf(u).test; t.best = Math.max(t.best || 0, score); if (ok) t.done = true; save(u); },
    passTitle: 'עברת את מבחן הסיכום! ✓',
    retryText: 'אפשר לחזור לשלבים ולתרגל עוד, או לנסות שוב.',
    endHTML: ok => (ok
      ? `<a class="btn primary" href="#">לכל היחידות</a><button class="btn ghost" data-act="again">מבחן נוסף</button>`
      : `<button class="btn primary" data-act="again">לנסות שוב</button><a class="btn ghost" href="${unitHref(u)}">חזרה לשלבים</a>`),
    again: () => startTest(u),
  });
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- רכיב התרגול ---------- */
const PRAISE = ['נכון! ✓', 'מצוין! ✓', 'יפה מאוד! ✓', 'בדיוק! ✓', 'כל הכבוד! ✓'];
let hintNoteShown = false;

const KEYS = { '-': ['−', 'מינוס'], '+': ['+', 'פלוס'], '/': ['/', 'קו שבר'], '.': ['.', 'נקודה עשרונית'], '(': ['(', 'פתיחת סוגריים'], ')': [')', 'סגירת סוגריים'] };
const keysHTML = list => (list.length ? `<span class="keys" dir="ltr">${list.map(k => `<button type="button" class="key" data-k="${k}" aria-label="${KEYS[k] ? KEYS[k][1] : k}">${KEYS[k] ? KEYS[k][0] : `<i>${k}</i>`}</button>`).join('')}</span>` : '');
function inputHTML(ex) {
  const rtl = ex.labelDir === 'rtl', e = ex.expr;
  const label = ex.label ? `<label class="lab" for="ans">${rtl ? esc(ex.label) : M(ex.label)}</label>` : '';
  const minus = !ex.noKeys && !ex.noMinus, dot = !ex.noKeys && !!ex.dot, slash = !ex.noKeys && !!ex.note && !ex.dot;
  // תשובה שהיא ביטוי: מקשים לאותיות ולסימנים, כך שבטלפון מספיקה מקלדת המספרים
  const keys = keysHTML(e ? [...e.vars, '+', '-', ...(e.slash ? ['/'] : []), ...(e.parens ? ['(', ')'] : [])] : [minus && '-', slash && '/', dot && '.'].filter(Boolean));
  // סימן האחוז תמיד מימין לתיבה, כמו ב"30%", וכך גם π, כמו ב"6π". בשורה מימין לשמאל זה אומר לפני התיבה
  const pct = ex.pct || ex.pi ? `<span class="suffix pct" aria-hidden="true">${ex.pi ? 'π' : '%'}</span>` : '';
  const box = `<input id="ans" class="ans${e ? ' expr' : ''}" type="text" inputmode="${ex.dot || e ? 'decimal' : 'text'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" dir="ltr" aria-label="${e ? 'הביטוי' : ex.pct ? 'התשובה, באחוזים' : ex.pi ? 'המספר שלפני פאי' : 'התשובה'}">`;
  return `<div class="ans-row" dir="${rtl ? 'rtl' : 'ltr'}">${label}${pct ? `<span class="pbox">${rtl ? pct + box : box + pct}</span>` : box}${ex.suffix ? `<span class="suffix">${esc(ex.suffix)}</span>` : ''}${keys}</div>`;
}
// תשובה שהיא אי־שוויון: כפתור לכל סימן, ותיבה למספר
const SIGNS = [['<', 'קטן מ'], ['≤', 'קטן או שווה ל'], ['>', 'גדול מ'], ['≥', 'גדול או שווה ל']];
function ineqHTML(ex) {
  const signs = SIGNS.map(([s, name]) => `<button type="button" class="key sign" role="radio" aria-checked="false" data-s="${esc(s)}" aria-label="${name}">${esc(s)}</button>`).join('');
  return `<div class="ans-row" dir="ltr"><span class="lab">${M(ex.ineq.v)}</span><span class="signs" role="radiogroup" aria-label="הסימן">${signs}</span><span class="nbox"><input id="ans" class="ans" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" dir="ltr" aria-label="המספר">${keysHTML(['-', '/'])}</span></div>`;
}
function choicesHTML(ex) {
  return `<div class="choices${ex.choiceSvg ? ' pics' : ''}" role="radiogroup" aria-label="תשובות">${ex.choices.map((c, k) =>
    `<button type="button" class="choice" role="radio" aria-checked="false" data-k="${k}"><span class="radio" aria-hidden="true"></span><span class="ctext">${ex.choiceSvg ? c : ex.choiceMath ? M(c) : rich(c)}</span></button>`).join('')}</div>`;
}
function tableHTML(tb) {
  const head = tb.head.map(h => `<th scope="col">${rich(h)}</th>`).join('');
  const rows = tb.rows.map(r => `<tr>${r.map((c, j) => (j ? `<td>${rich(c)}</td>` : `<th scope="row">${rich(c)}</th>`)).join('')}</tr>`).join('');
  return `<div class="scroll"><table class="tbl${tb.keep ? ' keep' : ''}"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`; // keep: כל חישוב נשאר בשורה אחת
}
function solHTML(steps) {
  return '<h3>הפתרון, צעד אחר צעד</h3>' + steps.map(s => {
    if (s.m) return `<div class="sm">${M(s.m)}</div>`;
    if (s.svg) return `<div class="visual">${s.svg}</div>`;
    if (s.ok) return `<p class="sok">${rich(s.ok)}</p>`;
    if (s.table) return tableHTML(s.table);
    return `<p>${rich(s.t)}</p>`;
  }).join('');
}
function insertAt(input, ch) {
  const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a;
  input.value = input.value.slice(0, a) + ch + input.value.slice(b);
  input.focus();
  try { input.setSelectionRange(a + 1, a + 1); } catch (e) { /* לא נתמך */ }
}

// סבב תרגול או מבחן. בתרגול (stopEarly) הסבב נגמר ברגע שהתוצאה ידועה:
// אחרי quick תשובות נכונות ברצף בהתחלה, אחרי pass תשובות נכונות, או כשכבר אי אפשר להגיע ל־pass.
function runPractice(host, { n, pass, quick = 0, stopEarly = false, make, onFinish, endHTML, again, passTitle, retryText, title = 'תרגול' }) {
  const S = { q: 0, res: Array(n).fill(null), bag: {}, seen: new Set(), over: '' };
  host.className = 'practice';
  host.innerHTML = `<div class="p-top"><h2>${esc(title)}</h2><div class="dots" role="list" aria-label="התקדמות בסבב"></div></div>${stopEarly ? '<p class="goal" aria-live="polite"></p>' : ''}<div class="qwrap"></div>`;
  const dotsEl = host.querySelector('.dots'), qwrap = host.querySelector('.qwrap'), goal = host.querySelector('.goal');
  const clean = () => S.res.filter(r => r === 'ok').length;
  const asked = () => S.res.filter(Boolean).length;
  const drawDots = (final = false) => {
    dotsEl.innerHTML = S.res.map((r, k) => {
      const cls = r || (final ? 'skip' : k === S.q ? 'cur' : '');
      const sym = r === 'ok' ? '✓' : r === 'help' ? '•' : r === 'bad' ? '✗' : '';
      const lab = r === 'ok' ? 'נכון' : r === 'help' ? 'נכון בעזרת רמז או ניסיון נוסף' : r === 'bad' ? 'הוצג פתרון' : final ? 'לא היה צורך' : k === S.q ? 'עכשיו' : 'עוד לא';
      return `<span class="dot ${cls}" role="listitem" title="שאלה ${k + 1}: ${lab}" aria-label="שאלה ${k + 1}: ${lab}">${sym}</span>`;
    }).join('');
    if (goal) goal.innerHTML = `נכונות בניסיון הראשון: <b>${clean()}</b> מתוך <b>${pass}</b> הדרושות${quick && asked() < quick && clean() === asked() ? ` · ${quick} הראשונות נכונות ברצף? מסיימים מיד` : ''}`;
  };
  // אחרי שענו על שאלה: האם הסבב נגמר?
  const decide = () => {
    const a = asked(), c = clean();
    if (quick && a === quick && c === quick) return 'quick';
    if (stopEarly && c >= pass) return 'pass';
    if (stopEarly && a - c > n - pass) return 'fail';
    return a >= n ? 'end' : '';
  };
  const sig = ex => `${ex.prompt}|${ex.label || ''}|${(ex.choices || []).join(';')}|${ex.visual || ''}`; // גם ציור אחר הוא שאלה אחרת
  const nextQ = () => {
    if (S.over || S.q >= n) return finish();
    drawDots();
    let ex, tries = 0;
    do ex = make(S.q, S.bag, S.q ? S.res[S.q - 1] : null); while (S.seen.has(sig(ex)) && ++tries < 12);
    S.seen.add(sig(ex));
    showQ(ex);
  };

  function showQ(ex) {
    const q = { tries: 0, hints: 0, done: false, sel: null }, W = widgetFor(ex, rich); // W: מסמנים נקודות, או כמה תיבות ביחד
    if (window.__debug) window.__ex = ex;
    qwrap.innerHTML = `
      <div class="qcard">
        <p class="qnum">שאלה ${S.q + 1}${stopEarly ? '' : ` מתוך ${n}`}</p>
        <div class="prompt">${rich(ex.prompt)}</div>
        ${ex.visual ? `<div class="visual">${ex.visual}</div>` : ''}
        ${W ? W.html : ex.kind === 'choice' ? choicesHTML(ex) : ex.ineq ? ineqHTML(ex) : inputHTML(ex)}
        ${ex.note ? `<p class="note">${rich(ex.note)}</p>` : ''}
        <div class="fb" role="status" aria-live="polite"></div>
        <div class="hints"></div>
        <div class="sol" hidden></div>
        <div class="actions">
          <button class="btn primary" data-a="check">בדיקה</button>
          <button class="btn ghost" data-a="hint">רמז</button>
          <button class="btn ghost" data-a="show" hidden>הצגת הפתרון</button>
          <button class="btn primary" data-a="next" hidden>לשאלה הבאה ←</button>
          <button class="btn link" data-a="how" hidden>איך פותרים?</button>
        </div>
      </div>`;
    const card = qwrap.firstElementChild;
    const $ = sel => card.querySelector(sel);
    const btn = a => $(`[data-a="${a}"]`);
    const input = W ? null : $('input.ans'), fb = $('.fb'), sol = $('.sol');
    const say = (msg, kind) => { fb.className = `fb ${kind}`; fb.innerHTML = mathHTML(String(msg), esc); }; // טקסט רגיל. רק חזקה ושורש מוצגים כמו בתרגיל
    const setRes = r => { S.res[S.q] = r; drawDots(); };
    const revealSol = () => { sol.innerHTML = solHTML(ex.solution); sol.hidden = false; };
    const markChoices = () => card.querySelectorAll('.choice').forEach(c => { if (+c.dataset.k === ex.correct) c.classList.add('right'); });
    const finishQ = () => {
      q.done = true;
      S.over = decide();
      ['check', 'hint', 'show'].forEach(a => { btn(a).hidden = true; });
      btn('next').hidden = false;
      btn('next').textContent = S.over ? 'לסיכום ←' : 'לשאלה הבאה ←';
      if (input) input.readOnly = true;
      if (W) W.lock();
      card.querySelectorAll('.choice, .sign').forEach(b => { b.disabled = true; });
      btn('next').focus({ preventScroll: true });
    };
    const setSign = s => {
      q.sign = s;
      card.querySelectorAll('.sign').forEach(b => { b.classList.toggle('sel', b.dataset.s === s); b.setAttribute('aria-checked', String(b.dataset.s === s)); });
    };

    if (W) {
      W.bind(card, { enter: () => (q.done ? go() : check()) });
      if (S.q > 0) setTimeout(() => W.focus(), 60);
    } else if (input) {
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (q.done) go(); else check(); } });
      card.querySelectorAll('.key[data-k]').forEach(k => k.addEventListener('click', () => { if (!q.done) insertAt(input, k.dataset.k); }));
      card.querySelectorAll('.sign').forEach(b => b.addEventListener('click', () => { if (!q.done) setSign(b.dataset.s); }));
      if (ex.ineq) input.addEventListener('input', () => { // מי שמקליד סימן: הסימן נבחר בכפתורים, והתיבה נשארת למספר
        const m = exprLetters(input.value, [ex.ineq.v]).match(/^\s*[a-z]?\s*([<>≤≥])(=?)\s*/), eq = /^\s*=\s*$/.test(input.value) && /[<>]/.test(q.sign || '');
        if (m) { setSign(m[2] ? { '<': '≤', '>': '≥' }[m[1]] || m[1] : m[1]); input.value = input.value.slice(m[0].length); }
        else if (eq) { setSign(q.sign === '<' ? '≤' : '≥'); input.value = ''; }
      });
      if (ex.expr) input.addEventListener('input', () => { // מקלדת בעברית: ס נהפכת ל־x
        const v = exprLetters(input.value, ex.expr.vars), at = input.selectionStart;
        if (v !== input.value) { input.value = v; input.setSelectionRange(at, at); }
      });
      if (S.q > 0) setTimeout(() => input.focus({ preventScroll: true }), 60);
    } else {
      card.querySelectorAll('.choice').forEach(b => b.addEventListener('click', () => {
        if (q.done) return;
        q.sel = +b.dataset.k;
        card.querySelectorAll('.choice').forEach(c => { c.classList.toggle('sel', c === b); c.classList.remove('wrong'); c.setAttribute('aria-checked', String(c === b)); });
      }));
    }

    function check() {
      let res, why = '', r = null;
      if (ex.kind === 'choice') {
        if (q.sel == null) return say('בחרו אחת מהתשובות.', 'info');
        res = q.sel === ex.correct ? 'correct' : 'wrong';
      } else {
        r = checkAnswer(ex, W ? W.value() : ex.ineq && !/[<>≤≥]/.test(input.value) ? `${q.sign || ''} ${input.value}` : input.value);
        if (r.status === 'format') return say(r.msg, 'info');
        res = r.status;
        why = r.msg || '';
      }
      if (res === 'correct') {
        const clean1 = q.tries === 0 && q.hints === 0;
        setRes(clean1 ? 'ok' : 'help');
        say(clean1 ? pick(PRAISE) : 'נכון! השאלה הזו לא נספרת, כי נעזרת ברמז או שהיה ניסיון קודם. ככה בדיוק לומדים.', 'good');
        if (ex.kind === 'choice') markChoices();
        finishQ();
        btn('how').hidden = false;
      } else {
        q.tries++;
        say(why || (q.tries === 1 ? 'לא בדיוק. נסו שוב, קחו רמז, או הציגו את הפתרון.' : 'עדיין לא. כדאי לקחת רמז או להציג את הפתרון.'), 'bad');
        btn('show').hidden = false;
        if (W) W.wrong(r);
        else if (input) { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); input.select(); }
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
        if (W) W.fill();
        else if (ex.kind === 'choice') markChoices();
        else if (ex.ineq) { setSign(ex.answer.op); input.value = ex.answer.v.toText(); }
        else input.value = ex.answerText || ex.answer.toText();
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
    drawDots(true);
    const score = clean(), of = asked(), ok = S.over === 'quick' || score >= pass;
    onFinish(score, of, ok);
    const why = ok
      ? (S.over === 'quick' ? `${quick} תשובות נכונות ברצף, כבר מההתחלה!` : `ענית נכון על ${score} שאלות בניסיון הראשון.`)
      : `${S.over === 'fail' ? `בסבב הזה כבר אי אפשר להגיע ל־${pass} תשובות נכונות, ולכן הוא נגמר. ` : ''}כדי לעבור צריך ${pass} תשובות נכונות בניסיון הראשון ובלי רמז${quick ? `, או ${quick} הראשונות נכונות ברצף` : ''}. ${retryText}`;
    qwrap.innerHTML = `<div class="result ${ok ? 'pass' : 'retry'}">
      <div class="score"><b>${score}</b><span>מתוך ${of}</span></div>
      <h3>${ok ? passTitle : score >= pass - 2 ? 'כמעט!' : 'עוד לא הפעם'}</h3>
      <p>${why}</p>
      <div class="actions">${endHTML(ok)}</div></div>`;
    if (goal) goal.remove();
    qwrap.querySelector('[data-act="again"]')?.addEventListener('click', again);
    qwrap.querySelector('[data-act="video"]')?.addEventListener('click', () => document.getElementById('video')?.scrollIntoView({ behavior: 'smooth' }));
  }
  nextQ();
}

/* ---------- כותרת תחתונה ---------- */
function renderFoot() {
  foot.innerHTML = `
    <p>רוב הסרטונים הם של <a href="https://www.khanacademy.org" target="_blank" rel="noopener">אקדמיית קהאן (Khan Academy)</a>, בדיבוב לעברית מהערוץ KhanAcademyHebrew ביוטיוב. כל החומרים של אקדמיית קהאן זמינים בחינם באתר khanacademy.org. הסרטונים שלה מוצגים כאן לשימוש לא מסחרי, לפי <a href="https://support.khanacademy.org/hc/en-us/articles/202262954-Can-I-use-Khan-Academy-s-videos-name-materials-links-" target="_blank" rel="noopener">רישיון CC BY-NC-SA</a>. האתר הזה אינו קשור לאקדמיית קהאן ואינו מטעמה.</p>
    <p>ביחידות "נתונים וממוצע" ו"הסתברות" יש גם סרטונים של הערוץ <a href="https://www.youtube.com/@matematikal-t8i" target="_blank" rel="noopener">מתמטיקל (matematikal)</a> ביוטיוב, והשם שלו כתוב ליד כל אחד מהם. הזכויות על הסרטונים האלה שייכות לערוץ. האתר הזה אינו קשור אליו ואינו מטעמו.</p>
    <p>התרגילים, הרמזים והפתרונות נכתבו במיוחד לאתר הזה. ${user
      ? `ההתקדמות של ${esc(user.name)} נשמרת, ואפשר להמשיך מכל מכשיר.`
      : `${sync.enabled ? 'בלי כניסה, ' : ''}ההתקדמות נשמרת רק בדפדפן שבמכשיר הזה.`}</p>
    ${user ? '' : '<p class="reset"><button class="btn link" id="reset">איפוס ההתקדמות במכשיר הזה</button></p>'}`;
  const reset = foot.querySelector('#reset');
  if (!reset) return;
  reset.onclick = () => {
    const p = foot.querySelector('.reset');
    p.innerHTML = 'למחוק את כל ההתקדמות במכשיר הזה, בכל היחידות? <button class="btn small danger" id="yes">כן, למחוק</button> <button class="btn small ghost" id="no">ביטול</button>';
    p.querySelector('#yes').onclick = () => { UNITS.forEach(u => { progs[u.id] = sync.emptyProgress(); save(u); }); renderFoot(); route(); };
    p.querySelector('#no').onclick = renderFoot;
  };
}

renderWho();
renderFoot();
route();
refresh();
