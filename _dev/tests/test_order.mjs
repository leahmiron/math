// בדיקה אוטומטית של היחידה "סדר פעולות חשבון". כל תרגיל מחושב כאן מחדש, פעולה אחרי פעולה, רק לפי מה שכתוב בשאלה ומה שרואים בציור.
// החישוב נעשה כאן על הטקסט עצמו, ולא בעזרת המנוע של order.js, כדי שטעות במנוע לא תוכל להסתתר.
import { GEN, TEST_PLAN, UNIT, artO } from '../../order.js';
import { checkAnswer } from '../../exercises.js';
import { N, only, run, finish, fail, ev, close, lastLine, mathParts, checkNumbers, checkNumber, checkChoiceList, readLines } from './lib_check.mjs';

const seen = {}, miss = {}; // כמה פעמים נבדק כל סוג של שאלה, ואילו משפטים שום כלל לא בדק
const hit = k => { seen[k] = (seen[k] || 0) + 1; };
const lost = (what, s) => { const key = `${what}: ${s.replace(/\u2066[^\u2069]*\u2069/g, '#').replace(/\$[^$]*\$/g, '$').replace(/\d+/g, 'N')}`; (miss[key] ??= [0, s])[0]++; };
const uniq = L => new Set(L).size === L.length;

/* ---------- הצעד הבא, לפי סדר הפעולות. עובדים על הטקסט: "20 - (2 + 3 * 4)" ---------- */
const RANK = { '*': 2, ':': 2, '+': 1, '-': 1 }, SAY = { '+': 'החיבור', '-': 'החיסור', '*': 'הכפל', ':': 'החילוק' }, NTH = ['הראשון', 'השני', 'השלישי', 'הרביעי'], NTHS = ['הראשונים', 'השניים', 'השלישיים'];
const calc = (a, o, b) => (o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : a / b);
const norm = s => s.replace(/\u2212/g, '-').replace(/·/g, '*').replace(/([\d)}])(?=[({])/g, '$1 * ').replace(/\)(?=\d)/g, ') * ').replace(/\((\d+)\)/g, '$1').trim(); // 4(3 + 2) הוא 4 * (3 + 2)
const flat = s => norm(s).replace(/[()]/g, ''); // בלי הסוגריים
const ONE = /^\d+$/;
function nextStep(s) {
  const stack = []; let at = null;
  for (let i = 0; i < s.length && !at; i++) {
    if ('({'.includes(s[i])) stack.push({ c: s[i], start: i, from: i + 1, n: [...s.slice(0, i)].filter(c => '({'.includes(c)).length });
    else if (')/}'.includes(s[i])) {
      const t = stack[stack.length - 1], seg = s.slice(t.from, i);
      if (!ONE.test(seg)) at = { ...t, to: i, box: s[i] === ')' ? 'in' : s[i] === '/' ? 'up' : 'down', deep: stack.filter(q => q.c === '(').length };
      else if (s[i] === '/') { t.from = i + 1; t.up = seg; } else if (s[i] === '}') return { a: +t.up, o: ':', b: +seg, bar: true, from: t.start, to: i + 1, n: t.n, box: 'bar', T: [] };
      else stack.pop();
    }
  }
  if (!at) at = { from: 0, to: s.length, box: 'top', n: -1, deep: 0 };
  const T = s.slice(at.from, at.to).split(' ');
  let k = T.findIndex(t => RANK[t] === 2); if (k < 0) k = 1;
  const p = at.from + T.slice(0, k - 1).join(' ').length + (k > 1 ? 1 : 0), whole = at.box === 'in' && T.length === 3; // פעולה אחרונה בסוגריים: גם הם נעלמים
  return { a: +T[k - 1], o: T[k], b: +T[k + 1], from: whole ? at.start : p, to: whole ? at.to + 1 : p + T.slice(k - 1, k + 2).join(' ').length, n: at.n, box: at.box, deep: at.deep, T, k };
}
// כל הצעדים. show: השורה כמו שהיא צריכה להיראות, [ ] סביב הפעולה המודגשת ו־# לפני המספר החדש. id: באילו סוגריים או באיזה צד של קו נמצא הצעד
const memo = new Map();
function solve(src) {
  if (memo.has(src)) return memo.get(src);
  let s = norm(src), fresh = -1, ids = [...s].filter(c => '({'.includes(c)).map((_, i) => i);
  const steps = [], mark = (from, to) => [...s, ''].map((c, i) => (i === to ? ']' : '') + (i === from ? '[' : '') + (i === fresh ? '#' : '') + c).join('');
  for (let i = 0; !ONE.test(s); i++) {
    if (i > 20) throw new Error('cannot solve ' + src);
    const q = nextStep(s); q.r = calc(q.a, q.o, q.b); q.op = `${q.a} ${q.o} ${q.b}`; q.before = s; q.show = mark(q.from, q.to);
    q.id = q.box === 'top' ? 'top' : `${ids[q.n]}${q.box}`;
    if (q.bar || (q.box === 'in' && q.T.length === 3)) ids = ids.filter((_, j) => j !== q.n);
    s = s.slice(0, q.from) + q.r + s.slice(q.to); fresh = q.from; q.after = s; steps.push(q);
  }
  const R = { steps, value: +s, end: '#' + s };
  if (memo.size > 40000) memo.clear();
  memo.set(src, R); return R;
}
// מה צריך להיות כתוב ליד כל שורה
function sayings(src) {
  const S = solve(src).steps, all = norm(src), outer = [], bars = []; let d = 0, n = -1, deepIn = {};
  for (const c of all) { if (c === '(') { n++; if (!d) outer.push(n); else deepIn[outer[outer.length - 1]] = 1; d++; } else if (c === ')') d--; else if (c === '{') bars.push(++n); }
  return S.map((s, i) => {
    const mine = S.filter(q => q.id === s.id), twins = mine.filter(q => q.o === s.o && !q.bar), op = SAY[s.o] + (twins.length > 1 ? ' ' + NTH[twins.indexOf(s)] : ''), right = s.T[s.k + 2];
    const why = right && RANK[right] === RANK[s.o] && /[-:]/.test(s.o + right) ? ', כי הוא משמאל' : '', lead = !i ? 'קודם' : S.length === 2 ? 'ואז' : i === S.length - 1 ? 'ובסוף' : 'אחר כך';
    if (s.bar) return `${lead} מחלקים`;
    if (s.box === 'top') return `${lead} ${op}${why}`;
    const no = parseInt(s.id), side = s.box === 'up' ? 'מעל הקו' : 'מתחת לקו', which = bars.length > 1 ? ' ' + NTH[bars.indexOf(no)] : '';
    const name = s.box !== 'in' ? side + which : s.deep > 1 ? 'סוגריים הפנימיים' : deepIn[no] ? 'סוגריים החיצוניים' : outer.length > 1 ? 'סוגריים ' + NTHS[outer.indexOf(no)] : 'סוגריים';
    if (mine.length === 1) return `${lead} ${s.box === 'in' ? 'ה' + name : 'מה ש' + name}`;
    if (!i || S[i - 1].id !== s.id) return `${s.box !== 'in' ? name : name === 'סוגריים' ? 'בתוך הסוגריים' : 'ב' + name}: קודם ${op}${why}`;
    return `ואז ${op} ${s.box === 'in' ? 'שבסוגריים' : 'ש' + name}`;
  });
}

/* ---------- קריאה של מה שמופיע על המסך ---------- */
const text = s => s.replace(/<[^>]*>/g, '').replace(/\u00a0/g, ' ').replace(/\u2212/g, '-').replace(/·/g, '*');
// חשבון ב־HTML → טקסט, עם [ ] במקום ההדגשה הצהובה ו־# לפני המספר הצבעוני
function marked(html) {
  const stack = [], END = { 'wk-now': ']', fr: '}', nu: '/', de: '', nb: '', 'wk-new': '' }, START = { 'wk-now': '[', fr: '{', nu: '', de: '', nb: '', 'wk-new': '#' };
  const s = html.replace(/<(\/?)(\w+)(?: class="([^"]*)")?[^>]*>/g, (_, end, tag, cls) => { if (end) return END[stack.pop()]; if (!(cls in START)) throw new Error('unknown mark ' + cls); stack.push(cls); return START[cls]; });
  if (stack.length) throw new Error('unclosed marks');
  return text(s).trim();
}
const readWork = html => (/^<div class="wk"/.test(html) ? [...html.matchAll(/<div class="wk-r"><span class="wk-n">(.*?)<\/span><span class="wk-m" dir="ltr"><span class="wk-eq">(=?)<\/span><span class="m">(.*?)<\/span><\/span><\/div>/g)].map(m => ({ note: m[1], eq: m[2], show: marked(m[3]) })) : null);
const bareRow = s => norm(s.replace(/[[\]#]/g, ''));
// טבלת הצעדים מראה בדיוק את החישוב הנכון של src: כל שורה, כל הדגשה וכל הסבר
function workSlips(html, src) {
  const R = readWork(html), W = solve(src), say = sayings(src), out = [];
  if (R.length !== W.steps.length + 1) return [`${R.length} rows for ${src}`];
  W.steps.forEach((s, i) => {
    const show = R[i].show.replace(/([\d)}\]])(?=[({[]+\d)/g, '$1 * '); // 4(3 + 2)
    if (show !== s.show) out.push(`row ${i + 1} of ${src}: ${R[i].show}, expected ${s.show}`);
    if (R[i].note !== say[i]) out.push(`row ${i + 1} of ${src} says "${R[i].note}", expected "${say[i]}"`);
    if (!Number.isInteger(s.r) || s.r < 0) out.push(`${s.op} = ${s.r} in ${src}`);
  });
  const z = R[R.length - 1];
  if (z.note !== 'התוצאה' || z.show !== W.end) out.push(`the last row of ${src} is ${z.note} ${z.show}`);
  if (R.some((r, i) => (r.eq === '=') !== i > 0)) out.push('the = signs of ' + src);
  return out;
}
// הקוביות שבציור: בודדות, ושורות רצופות באותו צבע. שורות שוות שמתחילות באותו מקום הן קבוצה אחת: [כמה שורות, כמה בכל שורה, צבע]
function readCubes(svg) {
  const Q = [...svg.matchAll(/<rect class="cb( alt)?" x="([\d.]+)" y="([\d.]+)" width="(\d+)"/g)].map(m => ({ c: m[1] ? 1 : 0, x: +m[2], y: +m[3], u: +m[4] })), runs = [];
  for (const y of [...new Set(Q.map(q => q.y))]) for (const q of Q.filter(q => q.y === y).sort((a, b) => a.x - b.x)) { const r = runs[runs.length - 1]; if (r && r.y === y && r.c === q.c && close(r.end, q.x)) { r.n++; r.end = q.x + q.u; } else runs.push({ y, x: q.x, c: q.c, n: 1, end: q.x + q.u }); }
  const rows = {}; for (const r of runs) if (r.n > 1) { const k = `${r.x} ${r.n} ${r.c}`; (rows[k] ??= [0, r.n, r.c, r.x])[0]++; }
  if (Q.some((p, i) => Q.slice(i + 1).some(q => Math.abs(p.x - q.x) < p.u - 0.1 && Math.abs(p.y - q.y) < p.u - 0.1))) throw new Error('cubes on top of each other');
  return { all: Q.length, loose: runs.filter(r => r.n === 1).length, rows: Object.values(rows).sort((a, b) => a[3] - b[3]) };
}
// מספרים בכרטיסים, וקשתות שמחברות זוגות
function readLinks(svg) {
  const cards = [...svg.matchAll(/<rect class="ex-card" x="([\d.]+)" y="[\d.]+" width="(\d+)"/g)].map(m => +m[1] + m[2] / 2), nums = [...svg.matchAll(/class="ex-num"[^>]*>(\d+)</g)].map(m => +m[1]), ops = [...svg.matchAll(/class="ex-op"[^>]*>(.)</g)].map(m => text(m[1]));
  const near = x => cards.reduce((b, c, i) => (Math.abs(c - x) < Math.abs(cards[b] - x) ? i : b), 0), tags = [...svg.matchAll(/class="nl-alab[^"]*"[^>]*>(\d+)</g)].map(m => +m[1]);
  return { nums, op: ops.every(o => o === ops[0]) ? ops[0] : null, links: [...svg.matchAll(/<path class="ex-arr[^"]*" d="M([\d.]+),[\d.]+ C[\d., ]+ ([\d.]+),[\d.]+"/g)].map((m, i) => [near(+m[1]), near(+m[2]), tags[i]]) };
}
const linkSlips = svg => { if (!/class="ex-arr/.test(svg) || !/class="ex-card"/.test(svg)) return []; const L = readLinks(svg), out = []; if (!L.links.length || L.links.some(([i, j, v]) => i === j || calc(L.nums[i], L.op, L.nums[j]) !== v)) out.push('an arc joins the wrong numbers: ' + JSON.stringify(L)); if (!uniq(L.links.flatMap(l => l.slice(0, 2)))) out.push('two arcs on one number'); return out; };
const linkEx = svg => { const L = readLinks(svg); return L.nums.join(` ${L.op} `); };

/* ---------- סיפורים ---------- */
const BUY = 'קנ(?:ה|תה)', NUM = '\\$(\\d+)\\$', STORIES = [
  [`${BUY} # מחברות, כל אחת ב־# ₪, וגם קלמר ב־# ₪\\. כמה שקלים`, (a, b, c) => a * b + c],
  [`${BUY} # גלידות, כל אחת ב־# ₪, ושיל(?:ם|מה) בשטר של # ₪\\. כמה עודף`, (a, b, T) => T - a * b],
  ['^יש # שקיות\\. בכל שקית # תפוחים ו־# אגסים\\. כמה פירות יש בכל השקיות', (k, a, b) => k * (a + b)],
  ['היו # סוכריות\\. (?:הוא אכל|היא אכלה) #, ואת כל השאר חילקה? שווה בשווה ל־# חברים\\. כמה סוכריות קיבל כל חבר', (a, b, k) => (a - b) / k],
  ['^כרטיס לילד עולה # ₪, וכרטיס למבוגר עולה # ₪\\. משפחה קנתה # כרטיסים לילדים ו־# כרטיסים למבוגרים\\. כמה שקלים', (x, y, a, b) => a * x + b * y],
  [`הזמ(?:ין|ינה) חברים לסרט, ו${BUY} # כרטיסים\\. כל כרטיס עולה # ₪, ולכל אחד ${BUY} גם פופקורן ב־# ₪\\. כמה שקלים`, (k, a, b) => k * (a + b)],
  ['^באו לטיול # בנים ו־# בנות, והתחלקו לקבוצות\\. בכל קבוצה היו # ילדים\\. כמה קבוצות', (a, b, k) => (a + b) / k],
  ['^אפו # מגשים של עוגיות, ובכל מגש # עוגיות\\. את כל העוגיות חילקו שווה בשווה ל־# קופסאות\\. כמה עוגיות יש בכל קופסה', (a, b, k) => (a * b) / k],
  [`^חולצה עולה # ₪\\. במבצע יש הנחה של # ₪ על כל חולצה, ו\\S+ ${BUY} # חולצות\\. כמה שקלים`, (a, d, k) => k * (a - d)],
  [`${BUY} # מתנות\\. בכל מתנה יש ספר קטן ב־# ₪ ועט ב־# ₪\\. (?:הוא שילם|היא שילמה) בשטר של # ₪\\. כמה עודף`, (k, b, a, T) => T - k * (a + b)],
  [`היו # ₪\\. (?:הוא קנה|היא קנתה) # חוברות ב־# ₪ כל אחת, ואת שאר הכסף חילקה? שווה בשווה ל־# קופות חיסכון\\. כמה שקלים יש בכל קופה`, (T, a, b, k) => (T - a * b) / k],
  ['^באולם יש # שורות של # כיסאות, ועוד # שורות של # כיסאות\\. # כיסאות שבורים\\. על כמה כיסאות אפשר לשבת', (a, b, c, d, x) => a * b + c * d - x],
  ['^לטיול יצאו # אוטובוסים\\. בכל אוטובוס # ילדים ו־# מורים\\. בדרך הצטרפו עוד # הורים\\. כמה ילדים, מורים והורים יש ביחד', (k, a, c, b) => k * (a + c) + b],
].map(([s, f]) => [new RegExp(s.replace(/#/g, NUM)), f]);
const tale = s => { const L = STORIES.map(([r, f], i) => { const m = s.replace(/\n/g, ' ').match(r); return m && { i, v: f(...m.slice(1).map(Number)) }; }).filter(Boolean); if (L.length !== 1) throw new Error(`${L.length} stories fit: ${s}`); return L[0]; };
// סיפור לתרגיל: "יש 3 שקיות, ובכל אחת 5 תפוחים…"
function packTale(s) {
  const q = s.match(/^יש \$(\d+)\$ \S+, ובכל אח[תד] \$(\d+)\$ (.*?)(?: ו־\$(\d+)\$ (.*?))?\. (?:על השולחן יש עוד \$(\d+)\$ (.*?)\. )?(?:הוציאו \$(\d+)\$ (.*?) (מכל|משקית אחת|מקלמר אחד|מקופסה אחת|מארגז אחד).*?\. )?כמה (.*?) (יש|נשארו) בסך הכול\?$/);
  if (!q) throw new Error('cannot read the story ' + s);
  const [k, a, , b, , c, , d] = q.slice(1).map(v => (v && ONE.test(v) ? +v : v));
  return b ? k * (a + b) : c ? k * a + c : q[10] === 'מכל' ? k * (a - d) : k * a - d;
}
// סיפור של שלב 2: מה היה בהתחלה, ומה עלה וירד אחר כך
function flowTale(s) {
  const start = +s.match(/היו \$(\d+)\$/)[1]; let v = start; const rest = s.slice(s.indexOf('.') + 1), ev2 = [...rest.matchAll(/(ירדו|עלו|יצאו|נכנסו|לקחה?|החזירה?|קנ(?:ה|תה)|קיבלה?)[^$]*\$(\d+)\$/g)];
  if (ev2.length !== 2) throw new Error('two changes expected in ' + s);
  for (const [, w, n] of ev2) { v += /^(עלו|נכנסו|החזיר|קיבל)/.test(w) ? +n : -n; if (v < 0) throw new Error('below zero in ' + s); }
  return v;
}

/* ---------- טעויות נפוצות: מה שכתוב בהודעה נכון ---------- */
// כל התוצאות שאפשר לקבל כשמחשבים את המספרים בכל סדר שהוא, בלי לשים לב לסוגריים
const anyMemo = new Map();
function anyOrder(src) {
  const key = flat(src).replace(/[{}]/g, '').replace(/\//g, ' : ');
  if (anyMemo.has(key)) return anyMemo.get(key);
  const T = key.split(' '), n = (T.length + 1) / 2, S = [];
  for (let len = 1; len <= n; len++) for (let i = 0; i + len <= n; i++) { const set = new Set(); if (len === 1) set.add(+T[2 * i]); for (let k = 1; k < len; k++) for (const a of S[`${i} ${k}`]) for (const b of S[`${i + k} ${len - k}`]) set.add(+calc(a, T[2 * (i + k) - 1], b).toFixed(6)); S[`${i} ${len}`] = set; }
  if (anyMemo.size > 20000) anyMemo.clear();
  anyMemo.set(key, S[`0 ${n}`]); return S[`0 ${n}`];
}
const iso = msg => [...msg.matchAll(/\u2066([^\u2069]*)\u2069/g)].map(m => norm(m[1]));
// ההודעות של slips: הסדר, הסוגריים, או רק חלק מהחישוב
function orderMsg(k, src) {
  const v = k.v.valueOf(), S = solve(src).steps, [e] = iso(k.msg), i = S.findIndex(s => s.op === e), any = () => anyOrder(src).has(v), q = k.msg.match(/^(החיבור|החיסור|הכפל|החילוק) בא לפני (החיבור|החיסור|הכפל|החילוק)\. קודם מחשבים את/);
  if (q) return i >= 0 && SAY[S[i].o] === q[1] && RANK[S[i].o] === 2 && /החיבור|החיסור/.test(q[2]) && any();
  if (/^(חיבור וחיסור|כפל וחילוק) מחשבים לפי הסדר, משמאל לימין\. קודם מחשבים את/.test(k.msg)) return i >= 0 && RANK[S[i].o] === (/^כפל/.test(k.msg) ? 2 : 1) && any();
  if (/^שימו לב לסוגריים\. קודם מחשבים את כל מה שבתוכם\.$/.test(k.msg)) return /\(/.test(src) && close(v, ev(flat(src)));
  if (/^מתחילים מהסוגריים הפנימיים\. קודם מחשבים את כל מה שבתוכם\.$/.test(k.msg)) return /\([^()]*\(/.test(src) && any();
  if (/^קו השבר הוא כמו סוגריים\./.test(k.msg)) return /\{/.test(src) && close(v, ev(src.replace(/\{([^/]*)\/([^}]*)\}/g, '$1 : $2')));
  if (/^זו רק התוצאה של .* עכשיו ממשיכים עם שאר התרגיל\.$/.test(k.msg)) return i >= 0 && i < S.length - 1 && S.some((s, j) => j < S.length - 1 && s.op === e && s.r === v);
  return null;
}
// הודעות אחרות: [מה כתוב, האם זה נכון]. n הם המספרים שבהודעה, לפי הסדר, ו־a היא התשובה
const MSGS = [
  [/^זו התוצאה של הכפל\. עכשיו צריך למצוא איזה מספר כפול (\d+) נותן (\d+)\.$/, (v, [c, p], a) => v === p && a * c === p],
  [/^הכפל בא לפני החיבור\. קודם מחשבים את/, () => true],
  [/^את ה־(\d+) מוסיפים, ולא מורידים\.$/, (v, [c], a) => v === a - 2 * c], [/^את ה־(\d+) מורידים, ולא מוסיפים\.$/, (v, [b], a) => v === a + 2 * b],
  [/^צריך עוד להוסיף את ה־(\d+)\.$/, (v, [c], a) => v + c === a], [/^צריך עוד להוריד את ה־(\d+)\.$/, (v, [b], a) => v - b === a],
  [/^בדקו שוב\. קודם מורידים מ־(\d+) את המספר החסר, ורק אחר כך (מוסיפים|מורידים) (\d+)\.$/, () => true],
  [/^זה המספר שנשאר אחרי החיסור\. כמה הורידו מ־(\d+) כדי להגיע אליו\?$/, (v, [a0], a) => a0 - v === a],
  [/^זה כל מה שצריך לצאת בסוגריים\. עכשיו מצאו את המספר החסר שבתוכם\.$/, (v, n, a, ex) => close(ev(inside(ex.prompt).replace('?', a)), v)],
  [/^זה מה שצריך לצאת בסוגריים הפנימיים\./, (v, n, a, ex) => close(ev(ex.prompt.match(/\(([^()]*\?[^()]*)\)/)[1].replace('?', a)), v)],
  [/^זה מה שצריך לצאת בסוגריים החיצוניים\./, (v, n, a, ex) => close(ev(ex.prompt.match(/\((.*)\)/)[1].replace('?', a)), v)],
  [/^קודם מחשבים את מה שבסוגריים, ורק אחר כך כופלים\.$/, (v, n, a, ex) => { const [l, r] = blank(ex.prompt); return close(ev(flat(l).replace('?', v)), +r); }],
  [/^בסוגריים יש חיבור, ולכן גם (\d+) יורד מ־(\d+)\.$/, (v, n, a, ex) => { const [l, r] = blank(ex.prompt); return close(ev(flat(l).replace('?', v)), +r); }],
  [/^זה כל מה שצריך לצאת מעל הקו\. עכשיו מצאו את המספר החסר\.$/, (v, n, a, ex) => { const q = ex.prompt.match(/\{(.*)\/(\d+)\} = (\d+)/); return q[2] * q[3] === v; }],
  [/^קו השבר מחלק את כל מה שמעליו, ולא רק את המספר החסר\.$/, (v, n, a, ex) => { const [l, r] = blank(ex.prompt), q = l.match(/\{\? ([-+]) (\d+)\/(\d+)\}/); return close(calc(v / q[3], q[1], +q[2]), +r); }],
  [/^חסרה לכם עשרת אחת\./, (v, n, a) => v === a - 10], [/^יש לכם עשרת אחת יותר מדי\./, (v, n, a) => v === a + 10],
  [/^זה הסכום של שני מספרים\. צריך עוד להוסיף (\d+)\.$/, (v, [b], a) => v + b === a], [/^זה הסכום של זוג אחד\. צריך להוסיף גם את הזוג השני\.$/, (v, n, a, ex) => pairs(ex.prompt, '+').includes(v)],
  [/^לפני (\d+) כתוב סימן של (חיבור, ולכן מוסיפים|חיסור, ולכן מחסרים) אותו\.$/, (v, [c], a, ex) => new RegExp(`${/חיבור/.test(ex.known.find(k => k.v.valueOf() === v).msg) ? '\\+' : '-'} ${c}\\b`).test(ex.prompt) && Math.abs(v - a) === 2 * c],
  [/^הוספתם (\d+), וזה (\d+) יותר מדי\. עכשיו צריך להוריד (\d+)\.$/, (v, [M, d, e], a) => v - d === a && d === e], [/^כשמוסיפים (\d+) במקום (\d+), מוסיפים יותר מדי\. לכן בסוף מורידים (\d+), ולא מוסיפים\.$/, (v, [M, x, d], a) => M - x === d && v - 2 * d === a],
  [/^חסר לכם אפס בסוף\./, (v, n, a) => v * 10 === a], [/^יש לכם אפס אחד יותר מדי\./, (v, n, a) => v === a * 10],
  [/^בסוף צריך לכפול ב־(\d+), ולא לחבר\.$/, (v, [b], a) => (v - b) * b === a], [/^זו רק המכפלה של שני מספרים\. צריך עוד לכפול ב־(\d+)\.$/, (v, [b], a) => v * b === a],
  [/^את שתי התוצאות צריך לכפול, ולא לחבר\.$/, (v, n, a, ex) => pairs(ex.prompt, '*').some(p => p * (v - p) === a)], [/^שכחתם לכפול גם ב־(\d+)\.$/, (v, [b], a) => v * b === a],
  [/^בין המספרים כתוב סימן של כפל, ולא של חיבור\. איזה מספר כפול (\d+) נותן (\d+)\?$/, (v, [u, x], a) => u + v === x && u * a === x], [/^זה כבר .* המספר החסר הוא רק מה שכופלים ב־(\d+)\.$/, (v, n, a, ex, e) => close(ev(e[0]), v) && e[0].startsWith(a + ' ')],
  [/^כפלתם רק ב־(\d+)\. צריך לכפול גם ב־(\d+)\.$/, (v, [u, w], a) => v * w === a], [/^כבר השתמשתם ב־(\d+), ולכן נשאר לכפול רק ב־(\d+), ולא ב־(\d+)\.$/, (v, [w, u, x], a) => u * w === x && v === a * w],
  [/^זה כבר .* ה־(\d+) כתוב בתרגיל, וחסר רק המספר שליד סימן הכפל\.$/, (v, [r], a, ex, e) => close(ev(e[0]), v) && r * a === v], [/^את (\d+) מפרקים לשני חלקים\. חסר רק אחד מהם\.$/, (v, [x]) => v === x],
  [/^זה מה שיוצא בסוגריים\. צריך עוד לכפול ב־(\d+)\.$/, (v, [r], a) => v * r === a], [/^את ה־(\d+) כופלים רק פעם אחת, אחרי שמחשבים את הסוגריים\.$/, (v, n, a) => v === 2 * a],
  [/^הורדתם (\d+) רק פעם אחת\. צריך להוריד (\d+) פעמים (\d+), כלומר (\d+)\.$/, (v, [d, r, e, t], a) => d === e && r * d === t && v - (t - d) === a], [/^זה .* עכשיו צריך להוריד (\d+) פעמים (\d+)\.$/, (v, [r, d], a, ex, e) => close(ev(e[0]), v) && v - r * d === a],
  [/^(\d+) קטן מ־(\d+), ולכן בסוף מורידים, ולא מוסיפים\.$/, (v, [x, M], a) => x < M && v > a],
  [/^כפלתם ב־(\d+) רק את (\d+)\. צריך לכפול ב־(\d+) גם את (\d+)\.$/, (v, [r, T, q, b], a) => r === q && r * T + b === v && r * (T + b) === a], [/^זה .* צריך עוד להוסיף (\d+) פעמים (\d+)\.$/, (v, [r, b], a, ex, e) => close(ev(e[0]), v) && v + r * b === a],
  [/^זו התוצאה של .* קראו שוב את הסיפור: מה צריך לחשב קודם\?$/, (v, n, a, ex, e) => close(ev(e[0]), v)],
];
const inside = p => p.match(/\(([^()]*\?[^()]*)\)/)[1], blank = p => p.split('\n')[1].replace(/\$/g, '').split(' = ');
// התוצאה של כל זוג נוח בתרגיל שיש בו רק חיבור, או רק כפל
const pairs = (p, o) => { const L = mathParts(p).pop().split(` ${o} `).map(Number), out = []; L.forEach((a, i) => L.slice(i + 1).forEach(b => out.push(calc(a, o, b)))); return out; };
function knownSlips(g, lv, ex, src) {
  const a = ex.answer.valueOf();
  for (const k of ex.known) {
    const v = k.v.valueOf(), ok = src ? orderMsg(k, src) : null;
    if (ok != null) { hit('message about the order'); if (!ok) fail(g, lv, `the message is not true for ${v}: ${k.msg}`, ex); continue; }
    const free = k.msg.replace(/\u2066[^\u2069]*\u2069/g, ''), R = MSGS.filter(([r]) => r.test(k.msg)), n = [...free.matchAll(/\d+/g)].map(m => +m[0]);
    if (!R.length) { lost('message', k.msg); continue; }
    if (!R.some(([, f]) => f(v, n, a, ex, iso(k.msg)))) fail(g, lv, `the message is not true for ${v}: ${k.msg}`, ex);
    for (const e of iso(k.msg)) if (/^\d/.test(e) && !/[+\-*:]/.test(e)) fail(g, lv, 'odd message ' + k.msg, ex);
  }
}

/* ---------- רמזים ופתרונות של תרגיל שמחשבים לפי הסדר ---------- */
const PLACE = { top: '', in: ' שבסוגריים', up: ' שמעל הקו', down: ' שמתחת לקו' };
function hintSlips(ex, src) {
  const S = solve(src).steps, out = [];
  for (const h of ex.hints) {
    const [say, m] = [h.split('\n')[0], mathParts(h).pop()]; let q;
    if ((q = say.match(/^קודם מחשבים את (החיבור|החיסור|הכפל|החילוק)( ש.*)?:$/))) { const w = S[0].box === 'in' && S[0].deep > 1 ? ' שבסוגריים הפנימיים' : PLACE[S[0].box]; if (norm(m) !== `${S[0].op} = ${S[0].r}` || SAY[S[0].o] !== q[1] || (q[2] || '') !== w) out.push(h); } else if (/^עכשיו (התרגיל הוא|נשאר לחשב):$/.test(say)) { if (norm(m) !== S[0].after) out.push(h); } else if (/^אחרי עוד (פעולה אחת|כמה פעולות) נשאר:$/.test(say)) { const j = S.findIndex(s => s.after === norm(m)); if (/אחת/.test(say) ? j !== 1 : j < 2 || j !== S.length - 2) out.push(h); } else if (/^(קודם מחשבים|זה התרגיל שמתאים לסיפור|מחשבים משמאל לימין\. קודם|קודם מחשבים את התרגיל הזה, משמאל לימין):$/.test(say)) { const t = norm(m); if (t !== src && t !== norm(src) && t !== `${S[0].op} = ${S[0].r}` && t !== S[0].op) out.push(h); }
  }
  return out.map(h => `a wrong hint for ${src}: ${h}`);
}
// הכלל שכתוב ברמז ובפתרון מתאים לתרגיל
function ruleSlips(t, src) {
  const S = solve(src).steps, f = S[0], has = r => f.T.some(o => RANK[o] === r), out = [];
  if (/מתחילים מהסוגריים הפנימיים/.test(t) && !/\([^()]*\(/.test(norm(src))) out.push('no inner parentheses');
  if (/^קודם מחשבים את מה שבתוך הסוגריים/.test(t) && !/\(/.test(norm(src))) out.push('no parentheses');
  if (/^קו שבר הוא כמו סוגריים/.test(t) && !/\{/.test(src)) out.push('no fraction bar');
  if (/^(חיבור וחיסור|כפל וחילוק) הם באותה דרגה/.test(t) && (has(1) && has(2) || f.o === '*' !== /^כפל/.test(t) && RANK[f.o] !== (/^כפל/.test(t) ? 2 : 1))) out.push('not the same level');
  if (/גם בתוך הסוגריים, כפל וחילוק/.test(t) && !(f.box === 'in' && has(1) && has(2))) out.push('only one level inside the parentheses');
  if (/^כפל וחילוק מחשבים לפני חיבור וחיסור/.test(t) && !S.some(s => s.T.some(o => RANK[o] === 1) && RANK[s.o] === 2)) out.push('no two levels');
  if (/כשיש כמה פעולות כאלה, מחשבים אותן משמאל לימין/.test(t) && f.T.filter(o => RANK[o] === 2).length < 2) out.push('only one multiplication');
  return out.map(m => `${m} in ${src}, but: ${t}`);
}
const RULE = /^(מתחילים מהסוגריים הפנימיים|קודם מחשבים את מה שבתוך הסוגריים|קו שבר הוא כמו סוגריים|חיבור וחיסור הם|כפל וחילוק הם|כפל וחילוק מחשבים)/;
// כל טבלת צעדים בפתרון שייכת לתרגיל שכתוב ממש לפניה או אחריה, או בשאלה
function solutionSlips(ex, allowed) {
  const out = [], A = allowed.map(norm);
  ex.solution.forEach((b, i) => {
    if (b.svg && /^<div class="wk"/.test(b.svg)) {
      const src = bareRow(readWork(b.svg)[0].show), next = ex.solution[i + 1]?.m;
      hit('step table'); out.push(...workSlips(b.svg, src));
      if (!A.includes(src)) out.push(`a step table of ${src}, but the exercise is ${allowed.join(' or ')}`);
      if (next && norm(next) !== `${src} = ${solve(src).value}`) out.push(`after the steps of ${src}: ${next}`);
      if (ex.solution[i - 1]?.t && RULE.test(ex.solution[i - 1].t)) out.push(...ruleSlips(ex.solution[i - 1].t, src));
    }
    if (b.svg) out.push(...linkSlips(b.svg));
  });
  return out;
}
function stepCheck(g, lv, ex, src, allowed = [src]) { // תרגיל שמחשבים לפי הסדר: רמזים, כלל ופתרון
  const bad = [...hintSlips(ex, src), ...ex.hints.filter(h => RULE.test(h)).flatMap(h => ruleSlips(h, src)), ...solutionSlips(ex, allowed)];
  for (const b of bad) fail(g, lv, b, ex);
  if (solve(src).steps.some(s => !Number.isInteger(s.r) || s.r < 1 || s.r > 2000)) fail(g, lv, 'awkward numbers on the way: ' + src, ex);
}

/* ---------- משפטים עם מספרים, ברמזים ובפתרונות ---------- */
// בכל כלל # הוא מספר ו־@ הוא תרגיל. n: המספרים, לפי הסדר. c: { a: התשובה, e: התרגיל שבשאלה, own: התשובה הנכונה לבחירה, C: הקוביות שבציור, p: השאלה, m: מה שאחרי הנקודתיים }
const near10 = (x, M, d) => M % 10 === 0 && M > x && M - x <= 3 && (d == null || M - x === d), sg = (c, w, v) => new RegExp(`\\${/חיבור|מוסיפים|הוסיפו/.test(w) ? '+' : '-'} ${v}\\b`).test(c.e), all = (n, v) => n.every(q => q === v), has2 = (c, ...v) => v.every(q => c.e.match(/\d+/g).map(Number).includes(q));
const rowsAre = (c, loose, ...R) => c.C.loose === loose && c.C.rows.map(r => `${r[0]}x${r[1]}`).sort().join() === R.map(r => r.join('x')).sort().join();
const SENT = [
  ['הסכום של # ושל # הוא מספר עגול', ([a, b], c) => (a + b) % 10 === 0 && has2(c, a, b)], ['המכפלה של # ושל # היא מספר עגול', ([a, b], c) => (a * b) % 10 === 0 && has2(c, a, b)],
  ['# קרוב מאוד ל־#\\. בכמה', ([x, M], c) => near10(x, M) && has2(c, x)], ['# קרוב מאוד ל־#\\. קל יותר להוסיף #\\.', ([x, M, K], c) => near10(x, M) && M === K && has2(c, x)], ['# קרוב ל־#, ולכן מוסיפים קודם #:', ([x, M, K], c) => near10(x, M) && M === K && has2(c, x)], ['# קרוב מאוד ל־#:', ([x, M], c) => near10(x, M) && has2(c, x)],
  ['אם מוסיפים # במקום #, מוסיפים # יותר מדי', ([M, x, d], c) => near10(x, M, d) && has2(c, x)], ['מוסיפים # במקום #, כי זה קל יותר\\. אבל אז הוספנו # יותר מדי, ומורידים (אותו|אותם):', ([M, x, d], c, q) => near10(x, M, d) && has2(c, x) && (d === 1) === (q[1] === 'אותו')],
  ['הוספנו # יותר מדי, ומורידים (אותו|אותם):', ([d], c, q) => near10(c.e.split(' + ')[1] - 0, c.e.split(' + ')[1] - 0 + d) && (d === 1) === (q[1] === 'אותו')], ['הוספנו # יותר מדי\\. מה עושים עכשיו\\?', ([d], c) => roundV(+c.e.split(' + ')[1] + d)], ['מוסיפים #:', ([M], c) => roundV(M) && c.m.startsWith(`${c.e.split(' + ')[0]} + ${M} = `)],
  ['# זז ביחד עם סימן ה(חיבור|חיסור) שלפניו:', ([v], c, q) => sg(c, q[1], v)], ['(מוסיפים|מחסרים) קודם את #, כי אז יוצא מספר עגול:', ([v], c, q) => sg(c, q[1], v)],
  ['נסו קודם את החיסור: מתחילים מ־#, ורוצים להוריד #\\. האם זה אותו דבר כמו להוריד # מ־#\\?', ([k, m, k1, m1]) => k === k1 && m === m1 && m > k], ['בחיסור הסדר חשוב\\. להוריד # מ־# זה לא כמו להוריד # מ־#\\. גם בחילוק הסדר חשוב\\. לחלק # ל־# חלקים זה לא כמו לחלק # ל־# חלקים\\.', ([k, m, m1, k1, m2, k2, k3, m3]) => all([k1, k2, k3], k) && all([m1, m2, m3], m) && m > k],
  ['בודקים מה צריך לעשות עם ה־#: להוסיף או להוריד\\?', ([d], c) => roundV(+c.e.split(' + ')[1] + d)], ['(?:הוא הוסיף|היא הוסיפה) # במקום #, כי זה קל יותר', ([M, x], c) => near10(x, M) && has2(c, x)], ['מותר להוסיף # במקום #, אם מתקנים אחר כך\\. # גדול מ־# ב־#, כלומר הוספנו # יותר מדי, וצריך להוריד:', ([M, x, M1, x1, d, d1], c) => M === M1 && x === x1 && d === d1 && near10(x, M, d) && has2(c, x)],
  ['מה שמעל הקו, חלקי #, הוא #\\. לכן', ([k, r], c) => c.p.endsWith(`/${k}} = ${r}$`)], ['המספר החסר ועוד # הם #:', ([b, T], c) => c.a + b === T], ['כשמורידים # מהמספר החסר, נשאר #:', ([b, T], c) => c.a - b === T], ['המספר החסר הוא #\\.', ([x], c) => x === c.a],
  ['מפרקים את # ל־# ועוד #, כופלים כל חלק ב־#, ומחברים:', ([x, T, b, r], c) => x === T + b && has2(c, x, r)], ['מפרקים את # לשני מספרים שקל לכפול:', ([x], c) => has2(c, x) && c.m.startsWith(`${x} = `)], ['כופלים ב־# כל אחד מהם:', ([r], c) => has2(c, r) && c.m.split(' + ').every(t => t.startsWith(`${r} * `))],
  ['# מופיע פעמיים, ולכן', ([r], c) => c.e.match(/\d+/g).filter(v => +v === r).length === 2], ['את # מפרקים לשני מספרים שהסכום שלהם הוא #\\. אחד מהם הוא #\\.', ([x, y, t], c) => x === y && c.a + t === x], ['חסר המספר שאם מוסיפים לו #, מקבלים #\\.', ([t, x], c) => c.a + t === x], ['כופלים כל חלק ב־#, ומחברים:', ([r], c) => c.e.startsWith(`${r} * `)], ['מפרקים את #:', ([x], c) => has2(c, x)],
  ['# פעמים # הם:', ([r, M], c) => c.m.startsWith(`${r} * ${M} = `) && has2(c, r)], ['במקום # אפשר לכתוב @\\. את שני המספרים צריך לכפול ב־#\\.', ([x, r], c) => has2(c, x, r)], ['כופלים ב־# גם את # וגם את #:', ([r, M, d], c) => has2(c, r, M - d) && c.m === `${r} * ${M} - ${r} * ${d}`],
  ['# הוא # פחות #\\. לכן כופלים ב־# את #, ומורידים # פעמים #:', ([x, M, d, r, M1, r1, d1], c) => x === M - d && M === M1 && r === r1 && d === d1 && has2(c, x, r)], ['# מופיע בשני הכפלים\\. # פעמים # ועוד # פעמים # הם ביחד # פעמים #:', ([r, a, r1, b, r2, R, r3], c) => all([r1, r2, r3], r) && a + b === R && has2(c, r, a, b)], ['# מופיע בשני הכפלים\\. # פעמים #, פחות # פעמים #, הם # פעמים #:', ([r, a, r1, b, r2, R, r3], c) => all([r1, r2, r3], r) && a - b === R && has2(c, r, a, b)],
  ['מפרקים את #, וכופלים ב־# את שני החלקים:', ([x, r], c) => c.e === `${r} * ${x}`], ['\\S+ כפלה? ב־# רק את #, ולכן יש טעות\\.', ([r, T], c) => c.e.startsWith(`${r} * `) && roundV(T)],
  ['בצבע הראשון יש # שורות של # קוביות, כלומר:', ([r, a], c) => c.C.rows[0][0] === r && c.C.rows[0][1] === a && c.C.rows[0][2] === 0 && c.m === `${r} * ${a}`], ['אפשר לספור גם אחרת\\. בכל שורה יש ביחד # קוביות:', ([v], c) => c.C.rows.reduce((q, r) => q + r[1], 0) === v], ['בצבע אחד יש # שורות של #, ובצבע השני # שורות של #\\. מחברים:', ([r, a, r1, b], c) => rowsAre(c, 0, [r, a], [r1, b])],
  ['בציור יש # קוביות בודדות, ועוד # שורות של # קוביות\\.', ([a, b, k], c) => rowsAre(c, a, [b, k])], ['יש # קוביות בודדות, ועוד # שורות של # קוביות\\. כופלים רק את השורות', ([a, b, k], c) => rowsAre(c, a, [b, k])], ['בציור יש # שורות של # קוביות, ועוד # שורות של # קוביות\\.', ([a, b, k, d], c) => rowsAre(c, 0, [a, b], [k, d])], ['יש # שורות בצבע אחד ו־# שורות בצבע שני, ובכל שורה # קוביות\\.', ([a, b, k], c) => rowsAre(c, 0, [a, k], [b, k])],
  ['התוצאה הגדולה ביותר היא #\\.', ([v], c) => close(ev(c.own), v)], ['איזה מספר כפול # נותן #\\?', ([k, v], c) => c.a * k === v], ['עכשיו מחפשים מספר שאם מוסיפים לו #, מקבלים #\\.', ([k, r], c) => c.a + k === r], ['מתחילים מ־#, (מוסיפים|מחסרים) את תוצאת הכפל, (?:ומקבלים|ונשארים עם) #\\. לכן', ([v, r], c, q) => c.p.includes(`$${v} ${/^מוס/.test(q[1]) ? '+' : '-'} ? `) && c.p.endsWith(` = ${r}$`)],
  ['התוצאה שלו היא #\\. עכשיו', ([v], c) => close(ev(c.e), v)], ['אותה תוצאה יוצאת בתרגיל @\\.', (n, c) => c.s.includes(`$${c.own}$`)], ['כלומר, הורידו מ־# מספר, ונשאר #\\. המספר הוא:', ([v, r], c) => v - c.a === r], ['הולכים מהסוף להתחלה\\. לפני ש(הוסיפו|הורידו) את ה־#, כמה היה\\?', ([v], c, q) => sg(c, q[1], v)], ['הפעולה האחרונה היא ה(חיבור|חיסור) של #, ואחריה יוצא #\\. לכן', ([v, r], c, q) => sg(c, q[1], v) && c.p.endsWith(` = ${r}$`)],
  ['כופלים קודם את # ואת #, כי יוצא מספר עגול:', ([w, b], c) => roundV(w * b) && has2(c, b)], ['מפרקים את #, כדי לקבל זוג נוח:', ([x], c) => has2(c, x)], ['אפשר לפרק את # לכפל של שני מספרים, כך שיהיה זוג נוח עם #\\.', ([x, b], c) => has2(c, x, b) && x !== b], ['אפשר לפרק את # לכפל של שני מספרים, כך שאחד מהם כפול # יהיה מספר עגול\\.', ([x, b], c) => has2(c, x, b) && x !== b],
  ['במקום # כתבו כפל של שני מספרים\\. אחד מהם הוא #\\.', ([x, u], c) => c.a * u === x], ['# הוא כפל של # במספר החסר\\.', ([x, u], c) => c.a * u === x], ['# הם:', ([x], c) => has2(c, x) && close(ev(c.m), x)], ['בארגז אחד יש # שורות של # קוביות, כלומר:', ([r, k], c) => c.C.rows.every(q => q[0] === r && q[1] === k)], ['יש # ארגזים\\. בכל ארגז # שורות, ובכל שורה # קוביות\\.', ([k, r, m], c) => c.C.rows.length === k && c.C.rows.every(q => q[0] === r && q[1] === m)],
  ['כותבים # במקומם\\.', ([r], c) => solve(c.e).steps[0].r === r], ['מ־# מורידים את הסוגריים הפנימיים, ונשאר #\\. לכן', ([v, out], c) => c.p.includes(`(${v} - (`) && close(ev(c.p.match(/\((.*)\)/)[1].replace('?', c.a)), out)], ['מה שבסוגריים(?: החיצוניים)?, כפול #, נותן #\\. לכן', ([k, r], c) => c.p.includes(`${k} * (`) !== c.p.includes(`) * ${k} `) && c.p.endsWith(` = ${r}$`)], ['מ־# מורידים את כל מה שבסוגריים, ונשאר #\\. לכן', ([v, r], c) => c.p.includes(`$${v} - (`) && c.p.endsWith(` = ${r}$`)],
  ['גם בלי הסוגריים מתחילים מ־@, ולכן', (n, c) => c.s.includes(`$${solve(c.own).steps[0].op}$`) && c.s.includes(`$${solve(flat(c.own)).steps[0].op}$`)], ['התוצאה # יוצאת כאן:', ([v], c) => close(ev(c.own), v)], ['בתרגיל הזה קודם מחשבים @, כלומר .* אחר כך (כופלים במספר ה\\S+, #|מוסיפים # רק פעם אחת|מורידים # רק פעם אחת)\\.', ([v], c, q) => (/^כופלים/.test(q[1]) ? c.e.startsWith(`${v} * (`) : c.e.endsWith(`${/^מוס/.test(q[1]) ? '+' : '-'} ${v}`))],
  ['(מחפשים|מסתכלים|כדאי לחפש) .*(ב־#|יחד #|הוא #)', n => all(n.slice(0, 1), 0) || n[0] === 10 || n[0] === 5],
  // משפטים שנבדקים למעלה או לפי החשבון שאחריהם
  ...['אם מתחילים מ־@, יוצאת', '\\S+ חישבה? את @ לפני @', 'קודם מחשבים', 'עכשיו (התרגיל הוא|נשאר לחשב)', 'אחרי עוד', 'זה (הזוג הנוח|זוג אחד)', 'וזה הזוג השני', 'מעל הקו צריך לצאת', 'בתוך הסוגריים צריך לצאת', 'בסוגריים ה(?:חיצוניים|פנימיים) צריך לצאת', 'הכפל צריך לתת', 'לפני הפעולה האחרונה היה', 'החלק הראשון הוא', 'חשבו את התרגיל בעצמכם', 'כפל וחילוק מחשבים לפני', 'זה התרגיל שמתאים לסיפור', 'מחשבים משמאל לימין\\. קודם', 'כופלים (?:קודם את הזוג הנוח|גם את שני המספרים האחרים)', 'אלה הסוגריים הפנימיים', 'עכשיו רואים איזה מספר חסר בסוגריים', 'זה הסיפור שמתאים'].map(q => [q, () => true]),
].map(([q, f]) => [new RegExp('^' + q), f]);
function sentences(g, lv, ex, e, C) {
  const c = { a: ex.kind === 'choice' ? null : ex.answer.valueOf(), e, own: ex.kind === 'choice' && ex.choices[ex.correct], C, p: ex.prompt };
  for (const s of [...ex.hints, ...ex.solution.map(b => b.t).filter(Boolean)]) if (/\$/.test(s)) {
    const line = s.split('\n')[0], n = mathParts(line).filter(m => ONE.test(m)).map(Number), t = line.replace(/\$[^$]*\$/g, m => (/^\$\d+\$$/.test(m) ? '#' : '@')), R = SENT.filter(([r]) => r.test(t));
    if (!R.length) { lost('sentence', s); continue; }
    c.s = s; c.m = mathParts(s).pop(); hit('sentence');
    if (!R.some(([r, f]) => f(n, c, t.match(r)))) fail(g, lv, 'not true: ' + s.replace(/\n/g, ' / '), ex);
  }
}

/* ---------- השאלות עצמן ---------- */
const ORD = 'הסדר לא נכון\\. את \\$([^$]*)\\$ צריך לחשב לפני \\$([^$]*)\\$';
// ילד חישב. איפה הטעות: 0 אין, 1 בסדר, 2 בתוצאה של שורה. at: באיזו שורה
function judge(src, lines) {
  let s = norm(src), at = -1;
  for (let i = 0; i < lines.length; i++) {
    const [l, r] = lines[i].split(' = '), true1 = close(ev(l), +r), q = ONE.test(s) ? null : nextStep(s);
    if (!q) throw new Error('too many lines');
    if (`${q.a} ${q.o} ${q.b}` !== l) return { e: 1, i, want: `${q.a} ${q.o} ${q.b}`, got: l };
    if (!true1) { if (at >= 0) throw new Error('two wrong lines'); at = i; }
    s = s.slice(0, q.from) + r + s.slice(q.to);
  }
  if (!ONE.test(s)) throw new Error('the calculation stops in the middle: ' + s);
  return at < 0 ? { e: 0 } : { e: 2, i: at };
}
function mistake(g, lv, ex, src) {
  const L = readLines(ex.visual), J = judge(src, L), C = ex.choices, k = ex.correct; hit(`${g} mistake ${J.e}`);
  if (J.e !== k) return fail(g, lv, `the mistake is ${JSON.stringify(J)}, but the answer is ${C[k]}`, ex);
  if (J.e === 1) { // הסדר לא נכון: כל שורה בפני עצמה נכונה, והתוצאה בסוף אחרת
    if (L.some(l => { const [a, b] = l.split(' = '); return !close(ev(a), +b); })) fail(g, lv, 'a wrong order and also a wrong line', ex);
    if (close(+L[L.length - 1].split(' = ')[1], ev(src))) fail(g, lv, 'the wrong order gives the right answer', ex);
    if (!anyOrder(src).has(+L[L.length - 1].split(' = ')[1])) fail(g, lv, 'no such order: ' + L, ex);
  }
  const m = C[1].match(new RegExp('^' + ORD + '$')), first = J.e === 1 ? [J.want, J.got] : null;
  if (!m || (first ? m[1] !== first[0] || m[2] !== first[1] : solve(src).steps.findIndex(s => s.op === m[2]) < 0)) fail(g, lv, `the order in the choice: ${C[1]}`, ex);
  const n = +C[2].match(/^הסדר נכון, אבל התוצאה בשורה (\d) לא נכונה$/)[1]; if (J.e === 2 ? n !== J.i + 1 : n < 1 || n > L.length) fail(g, lv, 'the line in the choice: ' + C[2], ex);
  if (C[0] !== 'אין טעות. החישוב נכון') fail(g, lv, 'first choice', ex);
  const s0 = ex.solution[0].t;
  if (J.e === 1 && !s0.includes(`את $${J.got}$ לפני $${J.want}$`)) fail(g, lv, 'the solution names another mistake: ' + s0, ex);
  if (J.e === 1 && / בא לפני /.test(s0)) { const q = s0.match(/אבל (\S+) בא לפני (\S+?)\./); if (SAY[J.want.split(' ')[1]] !== q[1] || SAY[J.got.split(' ')[1]] !== q[2]) fail(g, lv, 'the solution names other operations: ' + s0, ex); }
  if (J.e === 1 && /מחשבים משמאל לימין/.test(s0) && RANK[J.want.split(' ')[1]] !== RANK[J.got.split(' ')[1]]) fail(g, lv, 'not the same level: ' + s0, ex);
  if (J.e === 2 && (!s0.includes(`בשורה ${J.i + 1} `) || !close(ev(L[J.i].split(' = ')[0]), +ex.solution[1].m.split(' = ')[1]) || ex.solution[1].m.split(' = ')[0] !== L[J.i].split(' = ')[0])) fail(g, lv, 'the solution mends another line', ex);
  stepCheck(g, lv, ex, src);
}
const oneOf = (g, lv, ex, ok, why) => { if (!checkChoiceList(g, lv, ex)) return; const L = ex.choices.map(ok); if (L.filter(Boolean).length !== 1 || !L[ex.correct]) fail(g, lv, `${why}: ${ex.choices.map((c, i) => `${c} ${L[i]}`).join(' / ')}`, ex); };
const roundV = v => v % 10 === 0;
const shapeOf = svg => { const C = readCubes(svg); return [C.loose, C.rows]; };
// הציור מתאים בדיוק לתרגיל: 7 + 3 * 5 הן 7 קוביות בודדות ו־3 שורות של 5
function drawn(svg, e) {
  const [loose, rows] = shapeOf(svg), P = e.split(' + ').map(t => t.split(' * ').map(Number)), L = P.filter(t => t.length === 1).map(t => t[0]), R = P.filter(t => t.length === 2), key = r => r.map(q => `${q[0]}x${q[1]}`).sort().join();
  return (L[0] || 0) === loose && L.length <= 1 && key(R) === key(rows);
}

run({ GEN, TEST_PLAN, UNIT }, (g, lv, ex) => {
  const p = ex.prompt, M = mathParts(p), num = ex.kind !== 'choice', src = M[M.length - 1], own = !num && ex.choices[ex.correct]; let q;
  checkNumbers(g, lv, ex);
  sentences(g, lv, ex, (/^באיזה תרגיל יוצאת אותה|^מה מחשבים|^איזה סיפור|^מחשבים קודם|^חשבו|^\S+ חישבה? את/.test(p) || num ? (M.find(m => / /.test(m)) || '') : num ? src : own || '').replace(/ = .*/, ''), ex.visual && /class="cb/.test(ex.visual) ? readCubes(ex.visual) : null);
  if (/\$\s*\.|\$\?$/.test(p.split('\n')[0]) && /:$/.test(p)) fail(g, lv, 'odd punctuation', ex);
  if (num) {
    checkNumber(g, lv, ex, { whole: true });
    if (ex.answer.valueOf() < 1) fail(g, lv, 'answer below one', ex);
    let want, order = null;
    if ((q = p.match(/^חשבו:\n\$(.*)\$$/))) { hit(`${g} calc`); order = q[1]; want = ev(order); stepCheck(g, lv, ex, order); if (close(want, ev(flat(order).replace(/\{(.*?)\/(.*?)\}/g, '$1 : $2'))) && /[({]/.test(order)) fail(g, lv, 'the parentheses change nothing', ex); } else if ((q = p.match(/^חשבו בדרך שנוחה לכם:\n\$(.*)\$$/))) { hit(`${g} easy`); order = q[1]; want = ev(order); for (const b of solutionSlips(ex, [order])) fail(g, lv, b, ex); const L = ex.solution.find(b => b.svg && /class="ex-arr/.test(b.svg)); if (L && linkEx(L.svg) !== order) fail(g, lv, 'the picture shows ' + linkEx(L.svg), ex); } else if ((q = p.match(/^איזה מספר חסר\?\n\$(.*) = (\d+)\$$/)) || (q = p.match(/איזה מספר חסר\?\n\$(.*) = (.*)\$$/))) {
      hit(`${g} blank`); const f = x => { const l = q[1].replace('?', x), r = q[2].replace('?', x); try { return close(ev(l), ev(r)); } catch { return false; } }, fit = []; for (let x = 0; x <= 300; x++) if (f(x)) fit.push(x);
      if (fit.length !== 1) return fail(g, lv, 'answers: ' + fit, ex); want = fit[0];
      const full = `${q[1]} = ${q[2]}`.replace('?', want); if (solve(full.split(' = ')[0]).steps.some(s => !Number.isInteger(s.r) || s.r < 1)) fail(g, lv, 'awkward numbers in ' + full, ex);
      const ok = ex.solution.find(b => b.ok); if (ok && norm(mathParts(ok.ok)[0]) !== norm(full)) fail(g, lv, 'the check is of another exercise: ' + ok.ok, ex);
    } else if (g === 'leftRight') { hit('leftRight story'); want = flowTale(p); const e = mathParts(ex.hints[1])[0]; if (!close(ev(e), want)) fail(g, lv, `the exercise ${e} gives ${ev(e)}, the story ${want}`, ex); stepCheck(g, lv, ex, e); } else if (g === 'story') { const T = tale(p); hit(`story ${T.i}`); want = T.v; const e = mathParts(ex.hints[1])[0]; if (!close(ev(e), want)) fail(g, lv, `the exercise ${e} gives ${ev(e)}, the story ${want}`, ex); order = e; stepCheck(g, lv, ex, e); fitsFirst(g, lv, ex, e); if (!!ex.suffix !== /₪/.test(p)) fail(g, lv, 'the unit', ex); } else return fail(g, lv, 'unknown question', ex);
    if (!close(want, ex.answer.valueOf())) fail(g, lv, `answer ${ex.answer.toText()}, expected ${want}`, ex);
    return knownSlips(g, lv, ex, order);
  }
  if (/^מה מחשבים קודם בתרגיל הזה\?/.test(p)) {
    hit(`${g} what`); if (!checkChoiceList(g, lv, ex)) return;
    const S = solve(src).steps, C = ex.choices.map(c => c.replace(/\$/g, '')), text1 = ` ${flat(src).replace(/\{(.*?)\/(.*?)\}/g, '$1 : $2')} `;
    if (C[ex.correct] !== S[0].op) fail(g, lv, `first is ${S[0].op}, not ${C[ex.correct]}`, ex);
    const at = C.filter(c => /\d/.test(c)).map(c => text1.indexOf(` ${c} `)); if (at.some(i => i < 0) || at.some((v, i) => i && v < at[i - 1])) fail(g, lv, 'the choices are not written in the exercise, or not in this order', ex);
    const z = ex.solution[ex.solution.length - 1].t; // "אם מתחילים מ־X, יוצאת תוצאה אחרת, V"
    if (/^לא משנה/.test(C[C.length - 1])) { const m = z && z.match(/^אם מתחילים מ־\$(.*)\$, יוצאת תוצאה אחרת, \$(\d+)\$, והיא לא נכונה\.$/); if (!m || !C.includes(m[1]) || m[1] === S[0].op || !close(ev(text1.replace(` ${m[1]} `, ` (${m[1]}) `)), +m[2]) || +m[2] === solve(src).value) fail(g, lv, 'the other order: ' + z, ex); }
    return stepCheck(g, lv, ex, src);
  }
  if ((q = p.match(/^\S+ חישבה? את התרגיל הזה:\n\$(.*)\$\nהאם יש בחישוב של[וה] טעות\? אם כן, מה הטעות\?$/))) {
    if (!checkChoiceList(g, lv, ex)) return;
    if (g === 'addEasy') { // מוסיפים מספר עגול, ומתקנים
      const L = readLines(ex.visual), [a, x] = q[1].split(' + ').map(Number), R = +L[0].split(' = ')[0].split(' + ')[1], fine = close(+L[1].split(' = ')[1], a + x); hit(`addEasy mistake ${fine ? 0 : 1}`);
      if (L.some(l => { const [u, v] = l.split(' = '); return !close(ev(u), +v); }) || L[0].split(' = ')[0] !== `${a} + ${R}` || R <= x || !roundV(R)) fail(g, lv, 'the lines ' + L, ex);
      if (ex.correct !== (fine ? 0 : 1)) fail(g, lv, 'the wrong choice is marked', ex);
      const c = ex.choices[1].match(/^יש טעות בשורה 2\. צריך לחשב \$(.*)\$$/)[1]; if (close(ev(c), a + x) !== !fine) fail(g, lv, 'the mended line ' + c, ex); if (!/^יש טעות בשורה 1\. אסור להוסיף/.test(ex.choices[2])) fail(g, lv, 'third choice', ex); return;
    }
    if (g === 'distrib') { // מפרקים מספר, ושוכחים לכפול חלק אחד, או טועים בסימן
      const L = readLines(ex.visual).map(l => l.split(' = ')), [r, x] = q[1].split(' * ').map(Number), T = +L[0][0].split(' * ')[1], b = Math.abs(x - T), plus = x > T, last = L[L.length - 1][0].split(' ');
      const e = L.length === 2 ? 1 : (last[1] === '+') === plus ? 0 : 2; hit(`distrib mistake ${e}`);
      if (L.some(([u, v]) => !close(ev(u), +v)) || +L[0][0].split(' * ')[0] !== r || !roundV(T) || +last[0] !== r * T || +last[2] !== (e === 1 ? b : r * b) || (e === 1 && (last[1] === '+') !== plus) || (e !== 1 && L[1][0] !== `${r} * ${b}`)) fail(g, lv, 'the lines ' + L, ex);
      if (ex.correct !== e || close(+L[L.length - 1][1], r * x) !== (e === 0)) fail(g, lv, 'the wrong choice is marked', ex);
      if (!ex.choices[1].replace(/\u00a0/g, ' ').endsWith(`לכפול ב־$${r}$ גם את $${b}$`) || !/^בסוף צריך (לחסר, ולא לחבר|לחבר, ולא לחסר)$/.test(ex.choices[2]) || (/לחסר, ולא/.test(ex.choices[2]) ? last[1] !== '+' : last[1] !== '-')) if (e !== 1 || !/^בסוף/.test(ex.choices[2])) fail(g, lv, 'the choices ' + ex.choices, ex);
      return;
    }
    return mistake(g, lv, ex, q[1]);
  }
  if (/^איזו פעולה מחשבים אחרונה/.test(p)) { hit('first last'); const S = solve(src).steps; if (own !== SAY[S[S.length - 1].o] || !uniq(ex.choices) || ex.choices.join() !== src.split(' ').filter(t => RANK[t]).map(t => SAY[t]).join()) fail(g, lv, 'the last operation', ex); return stepCheck(g, lv, ex, src); }
  if ((q = p.match(/^איזו פעולה חסרה\?\n\$(.*) = (\d+)\$$/))) {
    hit(`${g} sign`); const S = ['+', '-', '*', ':'], fit = S.filter(o => close(ev(q[1].replace('?', o)), +q[2])); if (fit.length !== 1) return fail(g, lv, 'signs that fit: ' + fit, ex);
    if (ex.correct !== S.indexOf(fit[0]) || ex.choices.join() !== '$+$ (חיבור),$-$ (חיסור),$*$ (כפל),$:$ (חילוק)') fail(g, lv, 'the sign is ' + fit, ex); return stepCheck(g, lv, ex, q[1].replace('?', fit[0]));
  }
  if (/^באיזה תרגיל יוצאת התוצאה הגדולה ביותר\?$/.test(p)) { hit('first biggest'); const v = ex.choices.map(c => ev(c)), top = Math.max(...v); if (v.some(x => x < 1)) fail(g, lv, 'below one', ex); if (!ex.solution[ex.solution.length - 1].t.includes(`$${top}$`)) fail(g, lv, 'the largest result in the solution', ex); return oneOf(g, lv, ex, c => close(ev(c), top), 'the largest'); }
  if (/^באיזה תרגיל יוצאת אותה תוצאה כמו בתרגיל הזה\?/.test(p)) { hit(`${g} same`); if (ex.choices.includes(src)) fail(g, lv, 'the same exercise', ex); if (ex.choices.some(c => ev(c) < 0)) fail(g, lv, 'below zero', ex); return oneOf(g, lv, ex, c => close(ev(c), ev(src)), 'the same result'); }
  if (/^איזה תרגיל מתאר את כל הקוביות שבציור\?$/.test(p) && g === 'mulEasy') { // ארגזים
    hit('mulEasy boxes'); const k = (ex.visual.match(/class="ex-card"/g) || []).length, C = readCubes(ex.visual), rows = C.rows.reduce((s, r) => s + r[0], 0), c = C.rows[0][1];
    if (C.loose || C.rows.length !== k || C.rows.some(r => r[1] !== c) || own !== `${k} * ${rows / k} * ${c}`) fail(g, lv, `the picture shows ${k} boxes, ${rows} rows of ${c}`, ex); return oneOf(g, lv, ex, e => close(ev(e), C.all), 'all the cubes');
  }
  if (/קוביות/.test(p) && ex.visual) { // קוביות: התרגיל הנכון מתאר בדיוק את מה שרואים
    hit(`${g} cubes`); const C = readCubes(ex.visual), s = own.match(/^\((\d+) \+ (\d+)\) \* (\d+)$/), aria = ex.visual.match(/aria-label="([^"]*)"/)[1];
    if (s ? !(C.loose === 0 && C.rows.length === 2 && C.rows.every(r => r[1] === +s[3]) && C.rows.map(r => r[0]).sort().join() === [s[1], s[2]].sort().join() && C.rows[0][3] === C.rows[1][3]) : !drawn(ex.visual, own)) fail(g, lv, `${own} is not the picture: ${JSON.stringify(shapeOf(ex.visual))}`, ex);
    if (!g.startsWith('distrib') && !s && !own.split(/ \+ | \* /).every(n => aria.includes(n))) fail(g, lv, 'the description of the picture: ' + aria, ex);
    for (const b of solutionSlips(ex, [own])) fail(g, lv, b, ex); return oneOf(g, lv, ex, e => close(ev(e), C.all), 'all the cubes');
  }
  if (/^באיזה תרגיל אפשר למחוק את הסוגריים, והתוצאה לא תשתנה\?$/.test(p)) { hit('parens drop'); if (ex.choices.some(c => !/\(/.test(c) || ev(c) < 1 || ev(flat(c)) < 0)) fail(g, lv, 'the choices', ex); return oneOf(g, lv, ex, c => close(ev(c), ev(flat(c))), 'parentheses that change nothing'); }
  if ((q = p.match(/^הוסיפו סוגריים לתרגיל הזה, כך שהתוצאה תהיה \$(\d+)\$:\n\$(.*)\$\nאיזה תרגיל מקבלים\?$/))) { hit('parens where'); if (ex.choices.some(c => flat(c) !== q[2] || !/\(/.test(c))) fail(g, lv, 'another exercise in the choices', ex); if (close(ev(q[2]), +q[1])) fail(g, lv, 'no parentheses are needed', ex); return oneOf(g, lv, ex, c => close(ev(c), +q[1]), 'the result ' + q[1]); }
  if (/^מחשבים קודם את הסוגריים הפנימיים\. איך נראה התרגיל אחר כך\?/.test(p)) { hit('nested next'); const s = solve(src).steps[0]; if (s.deep < 2 || own !== s.after) fail(g, lv, `after the first step: ${s.after}`, ex); if (norm(mathParts(ex.hints[0])[0]) !== norm(`(${s.op})`)) fail(g, lv, 'the inner parentheses in the hint', ex); return oneOf(g, lv, ex, c => close(ev(c), ev(src)), 'the same result'); }
  if (/^איך כותבים את התרגיל הזה (בשורה אחת, בלי קו שבר|עם קו שבר)\?/.test(p)) {
    const toBar = /עם קו שבר/.test(p); hit(`bar ${toBar ? 'toBar' : 'same'}`); const long = toBar ? own : src, short = toBar ? src : own;
    if (short.replace(/\((.*?)\)/g, '($1)') !== long.replace(/\{(.*?)\/(.*?)\}/g, (_, a, b) => `${/ /.test(a) ? `(${a})` : a} : ${/ /.test(b) ? `(${b})` : b}`)) fail(g, lv, `${long} is not ${short}`, ex);
    if (ex.choices.some(c => /\{/.test(c) !== toBar)) fail(g, lv, 'the kind of the choices', ex); return oneOf(g, lv, ex, c => close(ev(c), ev(src)), 'the same result');
  }
  if ((q = p.match(/^רוצים לחשב בראש את התרגיל הזה\. איזה זוג הכי נוח (לחבר|לכפול) קודם\?/))) {
    hit(`${g} pair`); const o = q[1] === 'לחבר' ? '+' : '*', L = src.split(` ${o} `); if (ex.choices.join('|') !== [`${L[0]} ${o} ${L[1]}`, `${L[0]} ${o} ${L[2]}`, `${L[1]} ${o} ${L[2]}`].join('|')) fail(g, lv, 'the pairs', ex);
    const pic = ex.solution.find(b => b.svg).svg; for (const b of linkSlips(pic)) fail(g, lv, b, ex); if (linkEx(pic) !== src) fail(g, lv, 'another exercise in the picture', ex);
    return oneOf(g, lv, ex, c => { const v = ev(c); return o === '*' && roundV(ev(own)) && ev(own) % 100 === 0 ? v % 100 === 0 : roundV(v); }, 'a round result');
  }
  if (/^באיזה תרגיל אפשר להחליף את המקום של שני המספרים, והתוצאה לא תשתנה\?$/.test(p)) { hit('addEasy swap'); return oneOf(g, lv, ex, c => { const [a, o, b] = c.split(' '); return close(calc(+a, o, +b), calc(+b, o, +a)); }, 'swap'); }
  if (/איזה תרגיל מתאים לסיפור\?$/.test(p)) { const T = tale(p); hit(`story which ${T.i}`); for (const b of solutionSlips(ex, [own])) fail(g, lv, b, ex); fitsFirst(g, lv, ex, own); return oneOf(g, lv, ex, c => close(ev(c), T.v), 'the story'); }
  if (/^איזה סיפור מתאים לתרגיל הזה\?/.test(p)) { hit(`story back ${src.replace(/\d+/g, 'n')}`); const t = ex.solution[0].t, S = solve(src).steps; if (!t.includes(`קודם מחשבים $${S[0].op}$`) || !ex.solution[1].t.includes(own)) fail(g, lv, 'the solution of the story', ex); for (const b of hintSlips(ex, src)) fail(g, lv, b, ex); return oneOf(g, lv, ex, c => close(packTale(c), ev(src)), 'the story'); }
  fail(g, lv, 'unknown question', ex);
}, { types: ex => (ex.kind === 'choice' ? 'choice' : 'number'), variety: 40 });
// "צריך סוגריים" או "לא צריך סוגריים": כמו בתרגיל
function fitsFirst(g, lv, ex, e) {
  if (ex.visual) { // שקיות עם פירות בשני צבעים
    const [k, a, b] = mathParts(ex.prompt).map(Number), n = c => (ex.visual.match(new RegExp(`class="${c}"`, 'g')) || []).length; hit('bags');
    if (n('bag') !== k * a || n('bag alt') !== k * b || n('ex-card') !== k) fail(g, lv, 'the bags in the picture', ex);
  } else if (/שקיות/.test(ex.prompt)) fail(g, lv, 'no picture of the bags', ex);
  const t = ex.solution[0].t, none = /לא צריך סוגריים|גם בלי סוגריים/.test(t), some = /צריך סוגריים/.test(t) && !/לא צריך סוגריים/.test(t);
  if (none === some || some !== /\(/.test(e)) fail(g, lv, `parentheses in ${e}: ${t}`, ex);
}

/* ---------- ההסברים הכתובים, והציור של דף הבית ---------- */
let wrong = 0;
const no = m => { wrong++; console.log('FAIL lesson: ' + m); };
// מסגרות זו בתוך זו: מספר 1 היא הפנימית
function nestSlips(svg, src) {
  const B = [...svg.matchAll(/<rect class="nest n(\d)" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => ({ n: +m[1], l: +m[2], r: +m[2] + +m[4] })), T = [...svg.matchAll(/<text class="ex-(?:num|op)" x="([\d.]+)"[^>]*>(.*?)<\/text>/g)].map(m => ({ x: +m[1], s: text(m[2]) })), out = [];
  const back = T.map((t, i) => B.filter(b => b.l < t.x && (!i || b.l > T[i - 1].x)).map(() => '(').join('') + t.s + B.filter(b => b.r > t.x && (i === T.length - 1 || b.r < T[i + 1].x)).map(() => ')').join('')).join(' ');
  if (back !== src) out.push(`the frames show ${back}, not ${src}`);
  for (const a of B) for (const b of B) if (a !== b && a.l > b.l && a.r < b.r && a.n >= b.n) out.push('an inner frame with a larger number');
  return out;
}
for (const s of UNIT.steps) {
  const L = s.lesson;
  L.forEach((b, i) => {
    if (!b.svg) return;
    if (/^<div class="wk"/.test(b.svg)) { hit('lesson steps'); for (const w of workSlips(b.svg, bareRow(readWork(b.svg)[0].show))) no(`${s.title}: ${w}`); }
    for (const w of linkSlips(b.svg)) no(`${s.title}: ${w}`);
    if (/class="cb/.test(b.svg)) { // מה שכתוב מתחת לקוביות הוא מספר הקוביות
      const tags = [...b.svg.matchAll(/class="fn-n"[^>]*>([^<]*)<\/text>/g)].map(m => norm(m[1])).filter(t => /\*|^\d+$/.test(t)), C = readCubes(b.svg), aria = b.svg.match(/aria-label="([^"]*)"/)[1]; hit('lesson cubes');
      const prod = tags.filter(t => /\*/.test(t)), want = prod.length ? tags.filter(t => /\*/.test(t) || (C.loose && +t === C.loose)).reduce((v, t) => v + ev(t), 0) : null; if (want != null && want !== C.all) no(`${s.title}: ${tags} under ${C.all} cubes`);
      const n = [...aria.matchAll(/\d+/g)].map(m => +m[0]); if (!n.length) no(`${s.title}: a picture without numbers in its description`);
    }
    if (/class="pad"/.test(b.svg)) for (const m of b.svg.matchAll(/<span class="m" dir="ltr">(.*?)<\/span>/g)) { const [l, r] = text(m[1]).split(' = '); if (!close(ev(l), +r)) no(`${s.title}: ${text(m[1])}`); }
    if (/class="nest /.test(b.svg) && !/class="fp-edge"/.test(b.svg)) { const say = L[i - 1].t.match(/\$([^$]*\([^$]*\([^$]*)\$/); for (const w of nestSlips(b.svg, say[1])) no(`${s.title}: ${w}`); hit('lesson frames'); }
  });
  // שורות שבאות זו אחרי זו: אותה תוצאה, או המשך של החישוב
  if (s.video && s.video.start && s.video.dur && s.video.end) { const [m, x] = s.video.dur.split(':').map(Number); if (s.video.end - s.video.start !== 60 * m + x) no(`${s.title}: the length of the video part`); }
}
for (const w of nestSlips(artO(), '7 + (3 * 5)')) no('home card: ' + w);
const WANT = Object.entries({
  first: ['calc', 'what', 'cubes', 'last', 'blank', 'sign', 'biggest', 'mistake 0', 'mistake 1', 'mistake 2'],
  leftRight: ['calc', 'story', 'what', 'blank', 'same', 'sign', 'mistake 0', 'mistake 1', 'mistake 2'],
  parens: ['calc', 'cubes', 'what', 'drop', 'where', 'blank', 'mistake 0', 'mistake 1', 'mistake 2'],
  nested: ['calc', 'what', 'next', 'blank', 'mistake 0', 'mistake 1', 'mistake 2'],
  bar: ['calc', 'what', 'same', 'toBar', 'blank', 'mistake 0', 'mistake 1', 'mistake 2'],
  addEasy: ['easy', 'pair', 'swap', 'same', 'mistake 0', 'mistake 1'],
  mulEasy: ['easy', 'pair', 'boxes', 'blank', 'same', 'mistake 0', 'mistake 1', 'mistake 2'],
  distrib: ['easy', 'cubes', 'blank', 'mistake 0', 'mistake 1', 'mistake 2'],
  story: [...STORIES.map((_, i) => `${i}`), ...STORIES.map((_, i) => `which ${i}`), 'back n * (n + n)', 'back n * n + n', 'back n * n - n', 'back n * (n - n)'],
}).flatMap(([g, l]) => l.map(t => `${g} ${t}`));
if (N >= 300 && !only) for (const w of [...WANT, 'step table', 'message about the order', 'sentence', 'bags', 'lesson steps', 'lesson cubes', 'lesson frames']) if (!seen[w]) no('no such question was checked: ' + w);
if (process.argv.includes('stats')) { console.table(seen); for (const [k, [n, s]] of Object.entries(miss)) console.log(`${n} לא נבדק לפי כלל: ${k} | ${s}`); }
finish(wrong);
