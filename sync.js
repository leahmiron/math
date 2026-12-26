// sync.js · כניסה לפי שם, ושמירת ההתקדמות בגיליון של המורה (דרך Google Apps Script).
// כשאין כתובת לשמירה, האתר עובד בלי כניסה, וההתקדמות נשמרת רק בדפדפן.

const DEFAULT_API = 'https://script.google.com/macros/s/AKfycbw28DZF08d3eAES2Hb5vrvjW6cmYv6--fcKomTZrl_crhVVpP_ul9oM_gONLwSaW4D1dA/exec';
export const API = (typeof window !== 'undefined' && window.__BEKESEV_API__) || DEFAULT_API;
export const enabled = /^https:\/\//.test(API);

/* ---------- שמות והתקדמות (אותו חישוב כמו בקוד של הגיליון) ---------- */

// מפתח השוואה לשם: בלי ניקוד, גרשיים, מקפים ורווחים כפולים, אותיות סופיות כרגילות, וסדר המילים לא משנה.
export function nameKey(s) {
  const t = String(s ?? '').normalize('NFC')
    .replace(/[\u05BE\-\u2010-\u2015_.,·/\\]+/g, ' ')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[ךםןףץ]/g, c => ({ 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c]))
    .replace(/['"`´‘’“”׳״]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return t ? t.split(' ').sort().join(' ') : '';
}

const STEP_KEY = /^\d{1,2}$/;
const num = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 100000) : 0; };
export const emptyProgress = () => ({ steps: {}, test: { best: 0, done: false, tries: 0 } });
// best: התוצאה הכי טובה בשלב, of: מתוך כמה שאלות היה הסבב הזה.
// בגרסה הקודמת כל סבב היה 7 שאלות, ולכן תוצאה ישנה בלי of נחשבת "מתוך 7".
const LEGACY_OF = 7;
function stepOf(s) {
  const best = num(s.best);
  let of = num(s.of) || (best ? LEGACY_OF : 0);
  if (of < best) of = best;
  return { seen: !!s.seen, best, of, done: !!s.done, rounds: num(s.rounds) };
}
// התוצאה הטובה מבין שתיים: אחוז גבוה יותר של תשובות נכונות, ובשוויון, הסבב הארוך יותר
function betterRound(s, t) {
  if (!t.best) return s;
  if (!s.best) return t;
  const a = s.best * t.of, b = t.best * s.of;
  if (a !== b) return a > b ? s : t;
  return s.of >= t.of ? s : t;
}

export function cleanProgress(p) {
  const out = emptyProgress();
  if (!p || typeof p !== 'object') return out;
  const steps = p.steps && typeof p.steps === 'object' ? p.steps : {};
  for (const k of Object.keys(steps)) {
    if (!STEP_KEY.test(k)) continue;
    out.steps[k] = stepOf(steps[k] || {});
  }
  const t = p.test && typeof p.test === 'object' ? p.test : {};
  out.test = { best: num(t.best), done: !!t.done, tries: num(t.tries) };
  return out;
}

// מיזוג של שתי גרסאות: תמיד לוקחים את הטוב מבין השתיים, כך ששום התקדמות לא נמחקת.
export function mergeProgress(a, b) {
  const x = cleanProgress(a), y = cleanProgress(b), out = emptyProgress();
  const keys = [...new Set([...Object.keys(x.steps), ...Object.keys(y.steps)])].sort((m, n) => m - n);
  for (const k of keys) {
    const s = x.steps[k] || stepOf({}), t = y.steps[k] || stepOf({}), b = betterRound(s, t);
    out.steps[k] = {
      seen: !!(s.seen || t.seen),
      best: b.best,
      of: b.of,
      done: !!(s.done || t.done),
      rounds: Math.max(s.rounds, t.rounds),
    };
  }
  out.test = { best: Math.max(x.test.best, y.test.best), done: x.test.done || y.test.done, tries: Math.max(x.test.tries, y.test.tries) };
  return out;
}

export const sameProgress = (a, b) => JSON.stringify(cleanProgress(a)) === JSON.stringify(cleanProgress(b));

/* ---------- מי מחובר (במכשיר משותף: רק עד שסוגרים את הדפדפן) ---------- */

const USER_KEY = 'bekesev:user';
const GUEST_KEY = 'bekesev:guest';
const safe = (fn, dflt) => { try { return fn(); } catch (e) { return dflt; } };
const store = remember => (remember ? localStorage : sessionStorage);
const cacheKey = (unitId, u) => `bekesev:${unitId}:v1:u:${nameKey(u.name)}`;

export function currentUser() {
  const s = safe(() => JSON.parse(sessionStorage.getItem(USER_KEY)), null);
  if (s && s.name) return { name: s.name, remember: false };
  const l = safe(() => JSON.parse(localStorage.getItem(USER_KEY)), null);
  if (l && l.name) return { name: l.name, remember: true };
  return null;
}
export function setUser(u) {
  safe(() => { sessionStorage.removeItem(USER_KEY); localStorage.removeItem(USER_KEY); });
  safe(() => store(u.remember).setItem(USER_KEY, JSON.stringify({ name: u.name })));
}
export function clearUser(unitIds, u) {
  safe(() => { sessionStorage.removeItem(USER_KEY); localStorage.removeItem(USER_KEY); sessionStorage.removeItem(GUEST_KEY); });
  if (u) for (const id of [].concat(unitIds)) safe(() => { sessionStorage.removeItem(cacheKey(id, u)); localStorage.removeItem(cacheKey(id, u)); });
}
export const readCache = (unitId, u) => safe(() => JSON.parse(store(u.remember).getItem(cacheKey(unitId, u))), null);
export const writeCache = (unitId, u, prog) => safe(() => store(u.remember).setItem(cacheKey(unitId, u), JSON.stringify(prog)));
export const guestChosen = () => safe(() => sessionStorage.getItem(GUEST_KEY) === '1', false);
export const chooseGuest = () => safe(() => sessionStorage.setItem(GUEST_KEY, '1'));

/* ---------- תקשורת עם הגיליון ---------- */

async function call(payload, { timeout = 25000, keepalive = false } = {}) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeout) : null;
  try {
    // גוף כטקסט פשוט, כדי שהדפדפן לא ישלח בקשה מקדימה שהשרת של Google לא עונה עליה.
    const res = await fetch(API, { method: 'POST', body: JSON.stringify(payload), signal: ctl?.signal, keepalive, redirect: 'follow' });
    if (!res.ok) throw new Error(`http ${res.status}`);
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// register: ילד שלא ברשימה מוסיף את עצמו אליה (אם ההרשמה העצמית פתוחה בגיליון).
// התשובה כוללת את ההתקדמות ביחידה הזו (progress) ובכל היחידות (all).
export async function login(name, unitId, register = false) {
  try { return await call({ action: 'login', name, unit: unitId, register, all: true }); }
  catch (e) { return { ok: false, error: 'network' }; }
}

// כמה מילים של ממש יש בשם (להרשמה עצמית צריך שם פרטי ושם משפחה).
export const nameWords = name => String(name).trim().split(/\s+/).filter(w => /[A-Za-z\u05D0-\u05EA]{2,}/.test(w)).length;

/* ---------- תור שמירה: שומרים אחרי כל שינוי, בקשה אחת בכל פעם, ומנסים שוב כשאין חיבור ----------
   לכל יחידה יש מקום משלה בתור, כך ששמירה של יחידה אחת לא דורסת שמירה של יחידה אחרת. */

const FATAL = new Set(['not_found', 'duplicate', 'bad_unit', 'too_big', 'bad_request', 'bad_action']);
const jobs = new Map();
let timer = null, inflight = false, tries = 0, status = 'idle';
const listeners = new Set();
export const onStatus = fn => listeners.add(fn);
export const getStatus = () => status;
function setStatus(s) { status = s; listeners.forEach(fn => { try { fn(s); } catch (e) { /* ממשיכים */ } }); }

export function queueSave(user, unit, prog, onMerged, delay = 1200) {
  if (!enabled || !user) return;
  jobs.set(unit.id, { user, unit, prog: JSON.parse(JSON.stringify(prog)), onMerged });
  tries = 0;
  setStatus('pending');
  clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

async function flush() {
  if (inflight || !jobs.size) return;
  const [id, cur] = jobs.entries().next().value;
  jobs.delete(id);
  inflight = true;
  setStatus('saving');
  let retry = false;
  try {
    const res = await call({ action: 'save', name: cur.user.name, unit: cur.unit, progress: cur.prog });
    if (!res || !res.ok) {
      const err = new Error((res && res.error) || 'bad_response');
      err.fatal = FATAL.has(res && res.error);
      throw err;
    }
    tries = 0;
    if (cur.onMerged && res.progress) cur.onMerged(res.progress);
    setStatus(jobs.size ? 'pending' : 'saved');
  } catch (e) {
    if (!jobs.has(id)) jobs.set(id, cur); // אם בינתיים נכנסה שמירה חדשה של אותה יחידה, היא נשארת
    if (e.fatal) { jobs.delete(id); setStatus('fatal'); }
    else { tries++; retry = true; setStatus('error'); }
  } finally {
    inflight = false;
  }
  clearTimeout(timer);
  if (retry) timer = setTimeout(flush, Math.min(60000, 2000 * 2 ** Math.min(tries, 5)));
  else if (jobs.size) timer = setTimeout(flush, 300);
}

// כשהדף נסגר או עובר לרקע, שולחים מיד את מה שעוד לא נשמר.
export function flushNow() {
  if (!jobs.size || !enabled) return;
  for (const cur of jobs.values()) {
    try { call({ action: 'save', name: cur.user.name, unit: cur.unit, progress: cur.prog }, { keepalive: true }).catch(() => {}); } catch (e) { /* לא נתמך */ }
  }
}
export function dropPending() { jobs.clear(); clearTimeout(timer); setStatus('idle'); }

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
}
