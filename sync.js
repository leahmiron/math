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

export function cleanProgress(p) {
  const out = emptyProgress();
  if (!p || typeof p !== 'object') return out;
  const steps = p.steps && typeof p.steps === 'object' ? p.steps : {};
  for (const k of Object.keys(steps)) {
    if (!STEP_KEY.test(k)) continue;
    const s = steps[k] || {};
    out.steps[k] = { seen: !!s.seen, best: num(s.best), done: !!s.done, rounds: num(s.rounds) };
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
    const s = x.steps[k] || {}, t = y.steps[k] || {};
    out.steps[k] = {
      seen: !!(s.seen || t.seen),
      best: Math.max(s.best || 0, t.best || 0),
      done: !!(s.done || t.done),
      rounds: Math.max(s.rounds || 0, t.rounds || 0),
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
export function clearUser(unitId, u) {
  safe(() => { sessionStorage.removeItem(USER_KEY); localStorage.removeItem(USER_KEY); sessionStorage.removeItem(GUEST_KEY); });
  if (u) safe(() => { sessionStorage.removeItem(cacheKey(unitId, u)); localStorage.removeItem(cacheKey(unitId, u)); });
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
export async function login(name, unitId, register = false) {
  try { return await call({ action: 'login', name, unit: unitId, register }); }
  catch (e) { return { ok: false, error: 'network' }; }
}

// כמה מילים של ממש יש בשם (להרשמה עצמית צריך שם פרטי ושם משפחה).
export const nameWords = name => String(name).trim().split(/\s+/).filter(w => /[A-Za-z\u05D0-\u05EA]{2,}/.test(w)).length;

/* ---------- תור שמירה: שומרים אחרי כל שינוי, אחד בכל פעם, ומנסים שוב כשאין חיבור ---------- */

const FATAL = new Set(['not_found', 'duplicate', 'bad_unit', 'too_big', 'bad_request', 'bad_action']);
let job = null, timer = null, inflight = false, tries = 0, status = 'idle';
const listeners = new Set();
export const onStatus = fn => listeners.add(fn);
export const getStatus = () => status;
function setStatus(s) { status = s; listeners.forEach(fn => { try { fn(s); } catch (e) { /* ממשיכים */ } }); }

export function queueSave(user, unit, prog, onMerged, delay = 1200) {
  if (!enabled || !user) return;
  job = { user, unit, prog: JSON.parse(JSON.stringify(prog)), onMerged };
  tries = 0;
  setStatus('pending');
  clearTimeout(timer);
  timer = setTimeout(flush, delay);
}

async function flush() {
  if (inflight || !job) return;
  const cur = job;
  job = null;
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
    setStatus(job ? 'pending' : 'saved');
  } catch (e) {
    if (!job) job = cur;
    if (e.fatal) { job = null; setStatus('fatal'); }
    else { tries++; retry = true; setStatus('error'); }
  } finally {
    inflight = false;
  }
  clearTimeout(timer);
  if (retry) timer = setTimeout(flush, Math.min(60000, 2000 * 2 ** Math.min(tries, 5)));
  else if (job) timer = setTimeout(flush, 300);
}

// כשהדף נסגר או עובר לרקע, שולחים מיד את מה שעוד לא נשמר.
export function flushNow() {
  if (!job || !enabled) return;
  const cur = job;
  try { call({ action: 'save', name: cur.user.name, unit: cur.unit, progress: cur.prog }, { keepalive: true }).catch(() => {}); } catch (e) { /* לא נתמך */ }
}
export function dropPending() { job = null; clearTimeout(timer); setStatus('idle'); }

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
}
