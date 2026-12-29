// כלים משותפים לבדיקות של יחידות האלגברה (אי־שוויונות והיחידות שאחריה): ניסוח, שורות חשבון נכונות, תשובות, טעויות נפוצות, תשובות לבחירה והסברים.
// הבדיקה של כל סוג תרגיל נמצאת בקובץ של היחידה, ומחשבת את התשובה בנפרד מהאתר.
import { checkAnswer } from '../../exercises.js';

export const N = +(process.argv[2] || 1500), only = (process.argv[3] || '').replace('stats', '');
let fails = 0, count = 0;
const kinds = new Map();
export const fail = (g, lv, msg, ex) => { const key = `${g} L${lv}: ${msg.replace(/[\d{}\/ .%−-]+/g, ' ').slice(0, 60)}`; if (!kinds.has(key)) { kinds.set(key, 0); console.log(`FAIL ${g} L${lv}: ${msg}\n   prompt: ${ex && ex.prompt}`); } kinds.set(key, kinds.get(key) + 1); fails++; };
export const close = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a));

/* ---------- חישוב עצמאי של מה שכתוב ---------- */
export const plainNum = s => String(s).replace(/(\d),(?=\d{3}(?!\d))/g, '$1'); // 10,000 הוא 10000
// חזקה: 3^2, (-3)^2, ({2/3})^2. בלי סוגריים המעריך שייך רק למספר שלידו, ולכן -3^2 הוא -(3^2)
function powers(s) {
  for (let i; (i = s.indexOf('^')) >= 0;) {
    let a = i - 1;
    if (s[a] === ')') for (let d = 0; a >= 0; a--) { if (s[a] === ')') d++; else if (s[a] === '(' && !--d) break; }
    else if (/\d/.test(s[a])) { while (a > 0 && /[\d.]/.test(s[a - 1])) a--; } else if (!/[a-z]/.test(s[a])) throw new Error('a power without a base: ' + s);
    const e = (s.slice(i + 1).match(/^\d+/) || [])[0];
    if (!e || a < 0) throw new Error('cannot read a power: ' + s);
    s = `${s.slice(0, a)}((${s.slice(a, i)})**${e})${s.slice(i + 1 + e.length)}`;
  }
  return s;
}
// שורש נכתב R(...) ופאי נכתב P, באותיות גדולות, כדי שלא ייספרו בתור נעלמים
export const js = s => powers(plainNum(s).replace(/[$°]/g, '').replace(/[\u2066\u2069\u200e]/g, '').replace(/\u2212/g, '-').replace(/·/g, '*')
  .replace(/(\d)\{([^{}]*)\/([^{}]*)\}/g, '($1+($2)/($3))').replace(/\{([^{}]*)\/([^{}]*)\}/g, '(($1)/($2))').replace(/:/g, '/').replace(/\s+/g, '')
  .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/√(\d+(?:\.\d+)?)/g, 'R($1)').replace(/√(?=\()/g, 'R').replace(/π/g, 'P'))
  .replace(/(\d)(?=[a-zP(])/g, '$1*').replace(/([a-zP)])(?=[\d(])/g, '$1*').replace(/\)(?=[a-zP])/g, ')*').replace(/([a-z])(?=[a-z])/g, '$1*');
const cache = new Map();
// ערך של ביטוי. vars: { x: 3, y: 1 }. אות שאין לה ערך היא שגיאה
export function ev(s, vars = {}) {
  const code = js(s);
  if (!cache.has(code)) {
    if (!code || !/^[\d+\-*/().a-zRP]+$/.test(code)) throw new Error('cannot read: ' + s);
    const names = [...new Set(code.match(/[a-z]/g) || [])];
    cache.set(code, { names, fn: Function('R', 'P', ...names, `return (${code.replace(/--/g, '- -')});`).bind(null, Math.sqrt, Math.PI) });
  }
  const { names, fn } = cache.get(code);
  for (const n of names) if (!(n in vars)) throw new Error(`no value for ${n} in ${s}`);
  return fn(...names.map(n => vars[n]));
}
export const letters = s => [...new Set(js(s).match(/[a-z]/g) || [])];
const OPS = { '<': (a, b) => a < b && !close(a, b), '>': (a, b) => a > b && !close(a, b), '≤': (a, b) => a < b || close(a, b), '≥': (a, b) => a > b || close(a, b), '=': (a, b) => close(a, b) };
export const splitRel = m => { const p = String(m).split(/([<>≤≥=])/); return p.length === 3 ? p.map(s => s.trim()) : null; };
// האם שורה עם = או עם סימן של אי־שוויון נכונה בהצבה הזו
export const holds = (m, vars) => { const p = splitRel(m); if (!p) throw new Error('not one relation: ' + m); return OPS[p[1]](ev(p[0], vars), ev(p[2], vars)); };

/* ---------- הטקסט ---------- */
const braceOk = m => !/[{}]/.test(m.replace(/\{[^{}]*\/[^{}]*\}/g, ''));
export const mathParts = str => String(str).split('$').filter((_, i) => i % 2);
const cells = st => (st.table ? [...st.table.head, ...st.table.rows.flat()] : st.frac || []);
export const strings = ex => [ex.prompt, ex.label, ex.note, ...(ex.hints || []), ...(ex.choiceSvg ? [] : ex.choices || []), ...(ex.solution || []).flatMap(st => [st.t, st.m, st.ok, ...cells(st)]), ...(ex.boxes?.head || []), ...(ex.boxes?.rows || []).flat()].filter(v => v != null).map(String);
export const maths = ex => [...strings(ex).flatMap(mathParts), ...(ex.solution || []).filter(s => s.m).map(s => s.m), ...(ex.choiceMath ? ex.choices : [])];
const PLURAL = 'ריבועים|תלמידים|שאלות|עמודים|ילדים|שקלים|חלקים|סוכריות|פעמים|קילומטרים|מדבקות|כיסאות|נקודות|חבילות|קופסאות|שקיות|מחברות|עפרונות|שנים|שבועות|קלפים|חברים|כדורים|ליטרים|דקות|שעות|ימים|ארגזים|פרקים|אוטובוסים|כניסות|השקיות|משבצות|יחידות|צעדים|כרטיסים|חולצות|מטבעות|שוקולדים|מספריים';
const ONE_PLURAL = new RegExp(`(^|[^\\d.,])\\$?1\\$? (${PLURAL})`);
// ביטוי בתוך הודעה בעברית, בלי בידוד: הסדר שלו מתהפך על המסך
const flipped = msg => /(^|[^\da-z\u2066])\d+\s*[-+\u2212·*:=<>≤≥]\s*[\da-z(]|(^|[\s־"(])[-\u2212]\d|[<>≤≥=^√]/.test(msg.replace(/\u2066[^\u2069]*\u2069/g, 'ח'));
const BAD = /undefined|NaN|null|\[object|Infinity/;

export function checkText(g, lv, ex) {
  if (/מה נכון/.test(ex.prompt)) fail(g, lv, 'a vague question, ask directly', ex);
  for (const str of strings(ex)) {
    if (BAD.test(str)) { fail(g, lv, 'bad text: ' + str.slice(0, 160), ex); break; }
    if ((str.split('$').length - 1) % 2) { fail(g, lv, 'unbalanced $: ' + str.slice(0, 160), ex); break; }
    if (/--|[+*-] [-+*]( |[a-z])|- -|\+ -|  |(?<![-+*:=<>≤≥]) [.,?](?! )|־־|־ | ־(?!\$)/.test(str.replace(/([-+*:]) \? (?=[-+*:] )/g, '$1 7 ').replace(/ \? /g, ' ').replace(/, \?\)/g, ')'))) { fail(g, lv, 'double sign or space: ' + str.slice(0, 160), ex); break; }
    if (ONE_PLURAL.test(str)) { fail(g, lv, 'one + plural: ' + str.slice(0, 160), ex); break; }
    if (/פי \$1\$/.test(str)) { fail(g, lv, 'times one: ' + str.slice(0, 160), ex); break; }
    if (/[<>≤≥]/.test(str.split('$').filter((_, i) => !(i % 2)).join('')) && !ex.choices?.includes(str) && !(ex.solution || []).some(s => s.m === str)) { fail(g, lv, 'a sign outside $ is mirrored: ' + str.slice(0, 160), ex); break; }
  }
  for (const m of maths(ex)) {
    if (!braceOk(m)) { fail(g, lv, 'bad braces: ' + m, ex); break; }
    if (/(^|[^\d*.])1[a-zπ(]|(^|[^\d.])0[a-zπ]|(^|[^\d.])0\d/.test(plainNum(m))) { fail(g, lv, 'odd term: ' + m, ex); break; }
    if (/[א-ת]/.test(m)) { fail(g, lv, 'Hebrew inside math: ' + m, ex); break; }
  }
  for (const m of [...mathParts(ex.prompt), ...(ex.choiceMath ? ex.choices : [])]) if (/[+-] 0(?![\d.])/.test(m)) { fail(g, lv, 'adding zero: ' + m, ex); break; }
  for (const k of [...(ex.known || []), ...(ex.near || [])]) {
    if (/[$*{}]/.test(k.msg)) fail(g, lv, 'math markup in a feedback message: ' + k.msg, ex);
    if (flipped(k.msg)) fail(g, lv, 'expression without isolation in a message: ' + k.msg, ex);
    if (BAD.test(k.msg) || /  /.test(k.msg)) fail(g, lv, 'bad message: ' + k.msg, ex);
    if (ONE_PLURAL.test(k.msg)) fail(g, lv, 'one + plural in a message: ' + k.msg, ex);
  }
  if (!ex.hints || ex.hints.length < 2 || !ex.solution || !ex.solution.length) { fail(g, lv, 'missing hints or solution', ex); return false; }
  if (ex.hints.some(h => /^\$[^$]*\$$/.test(h.trim()))) fail(g, lv, 'hint without words', ex);
  if (new Set(ex.hints).size !== ex.hints.length) fail(g, lv, 'the same hint twice', ex);
  return true;
}
export const badPic = s => typeof s !== 'string' || !/^<svg|^<div/.test(s) || /NaN|undefined|null|Infinity/.test(s) || !/aria-label="[^"]+"/.test(s);
export function checkPics(g, lv, ex) {
  if (ex.visual && badPic(ex.visual)) fail(g, lv, 'bad visual', ex);
  for (const s of ex.solution || []) if ('svg' in s && badPic(s.svg)) fail(g, lv, 'bad solution picture', ex);
  if (ex.choiceSvg) for (const c of ex.choices) if (badPic(c)) fail(g, lv, 'bad choice picture', ex);
}
// שורה שמתחילה ב־"=" ממשיכה את החישוב של השורה שלפניה, ולכן הערך שלהן שווה
export function goSlips(blocks) {
  const out = []; let prev = null;
  for (const b of blocks || []) {
    if (b.h) prev = null;
    if (!b.m) continue;
    const go = /^\s*=/.test(b.m), parts = b.m.split('=').map(p => p.trim()).filter(Boolean);
    if (letters(b.m.replace(/[=<>≤≥]/g, '+0+').replace(/^\s*\+0\+/, '')).length || /[<>≤≥?]/.test(b.m)) { if (go) out.push('cannot follow ' + b.m); prev = null; continue; }
    if (go && prev == null) out.push('a line that continues nothing: ' + b.m);
    if (go && prev != null && parts.some(p => !close(ev(p), prev))) out.push(`${b.m} is not equal to the line before it`);
    prev = ev(parts[parts.length - 1]);
  }
  return out;
}
// שורות של מספרים בלבד: שוויון או אי־שוויון צריכים להיות נכונים. skip: שורות שמותר להן להיות לא נכונות
export function checkNumbers(g, lv, ex, skip = () => false) {
  const a = ex.answer != null && ex.answer.valueOf && !ex.ineq ? ex.answer.valueOf() : null;
  const fromSolution = new Set(maths({ solution: ex.solution }));
  if ((ex.solution || []).some(b => /^\s*=/.test(b.m || ''))) for (const w of goSlips(ex.solution)) fail(g, lv, w, ex);
  for (const m0 of [...fromSolution, ...(ex.hints || []).flatMap(mathParts)]) {
    if (!/[=<>≤≥]/.test(m0) || /^\s*[=<>≤≥]\s*$/.test(m0) || /^\s*=/.test(m0)) continue;
    const m = typeof a === 'number' ? m0.replace(/\?/g, String(a)) : m0;
    if (/\?/.test(m) || letters(m.replace(/[=<>≤≥]/g, '+0+')).length || skip(m0)) continue;
    const parts = m.split('=');
    try {
      if (/[<>≤≥]/.test(m)) { if (!holds(m, {})) fail(g, lv, 'false line: ' + m0, ex); } else if (parts.slice(1).some(p => !close(ev(parts[0]), ev(p)))) fail(g, lv, 'false equality: ' + m0, ex);
    } catch (e) { fail(g, lv, `cannot read a line: ${m0} (${e.message})`, ex); }
  }
}
export const lastLine = ex => { const l = [...ex.solution].reverse().find(s => s.m); return l && l.m; };

/* ---------- תשובה בתיבה ---------- */
const wrongKnown = (g, lv, ex, show) => {
  for (const k of ex.known) {
    if (k.v.eq(ex.answer)) fail(g, lv, 'known mistake equals the answer', ex);
    const s = show(k.v), r = checkAnswer(ex, s);
    if (r.status !== 'wrong' || r.msg !== k.msg) fail(g, lv, `known mistake not explained: ${s} -> ${r.status} ${r.msg}`, ex);
  }
};
export function checkNumber(g, lv, ex, { whole = false, max = 2000 } = {}) {
  const a = ex.answer, v = a.valueOf(), s = ex.want?.form === 'dec' && ex.answerText ? ex.answerText : a.toText();
  if (whole && !a.isInt()) fail(g, lv, 'answer is not whole ' + s, ex);
  if (v < 0 && ex.noMinus) fail(g, lv, 'negative answer without the minus key', ex);
  if (!a.isInt() && !/dec|\//.test(JSON.stringify(ex.want || '') + (ex.note || '')) && !ex.dot && !ex.slash && whole) fail(g, lv, 'fraction answer', ex);
  if (Math.abs(v) > max) fail(g, lv, 'huge answer ' + s, ex);
  if (checkAnswer(ex, s).status !== 'correct') fail(g, lv, 'own answer rejected ' + s, ex);
  if (checkAnswer(ex, String(v + 1)).status === 'correct') fail(g, lv, 'wrong answer accepted', ex);
  if ((ex.hints[0].includes(`$${a.toMath()}$`) || (ex.pi && ex.hints[0].includes(`$${a.toMath()}π$`))) && `${ex.prompt} ${ex.label}`.indexOf(`${a.toMath()}`) < 0) fail(g, lv, 'the first hint gives the answer', ex);
  wrongKnown(g, lv, ex, q => q.toText());
  // תשובה עם π: הסימן כבר כתוב ליד התיבה, ולכן מי שכתב גם אותו לא טעה. בשאלה בלי π מבקשים לכתוב רק מספר
  if (checkAnswer(ex, `${s}π`).status !== (ex.pi ? 'correct' : 'format')) fail(g, lv, `"${s}π" gives ${checkAnswer(ex, `${s}π`).status}`, ex);
  // הפתרון מסתיים בתשובה
  const end = ex.solution[ex.solution.length - 1], tail = end.m ? end.m.split(/[=<>≤≥]/).pop() : mathParts(end.t || end.ok || '').pop();
  try { if (tail == null || !close(ev(tail.split('=').pop()) * (ex.pct ? 100 : 1), ex.pi ? v * Math.PI : v)) throw 0; } catch (e) { fail(g, lv, `solution ends with "${end.m || end.t || end.ok}" but the answer is ${s}`, ex); }
}
export { wrongKnown };

/* ---------- קריאה של ציורים וטבלאות, רק לפי מה שרואים ---------- */
const attr = (s, k) => { const m = s.match(new RegExp(`(?:^|\\s)${k}="(-?[\\d.]+)"`)); return m ? +m[1] : NaN; };
const plain = s => s.replace(/<[^>]*>/g, '').replace(/\u2212/g, '-').replace(/\u00a0/g, ' ').trim();
// מערכת צירים: הקנה מידה נלקח מהמספרים שעל הצירים. כל מספר צריך להיות ליד קו של הרשת, במרחקים שווים
const CHAR = { '(': 5.4, ')': 5.4, ',': 4.4, ' ': 4.4, '.': 4.4 }, wide = s => [...String(s)].reduce((q, c) => q + (CHAR[c] || 8.7), 0); // הרוחב של תווית, בערך
export function readPlane(svg) {
  const T = [...svg.matchAll(/<text class="([^"]+)"([^>]*)>(.*?)<\/text>/g)].map(m => ({ cls: m[1], x: attr(m[2], 'x'), y: attr(m[2], 'y'), end: /text-anchor="end"/.test(m[2]), start: /text-anchor="start"/.test(m[2]), s: plain(m[3]) }));
  const grid = (svg.match(/class="pl-g" d="([^"]+)"/) || [, ''])[1], gx = [...grid.matchAll(/M([\d.]+),[\d.]+ V/g)].map(m => +m[1]), gy = [...grid.matchAll(/M[\d.]+,([\d.]+) H/g)].map(m => +m[1]).sort((a, b) => a - b);
  const nums = T.filter(t => /^pl-n( |$)/.test(t.cls)), near = (l, v) => { const k = l.reduce((b, p) => (Math.abs(p - v) < Math.abs(b - v) ? p : b)); if (Math.abs(k - v) > 7) throw new Error('a number that is not next to a grid line'); return k; };
  const scale = (list, lines, key) => {
    const at = list.map(t => [near(lines, t[key] - (key === 'y' ? 5 : 0)), +t.s]), [a, b] = [at[0], at[at.length - 1]], m = (b[1] - a[1]) / (b[0] - a[0]), f = p => a[1] + (p - a[0]) * m;
    if (at.length < 2 || at.some(([p, v]) => !close(Math.round(f(p) * 100) / 100, v) && Math.abs(f(p) - v) > Math.abs(m) * 0.5)) throw new Error('numbers on an axis are not evenly spaced');
    return { f, step: Math.abs(m) * (lines[1] - lines[0]) };
  };
  const sx = scale(nums.filter(t => !t.end), gx, 'x'), sy = scale(nums.filter(t => t.end && t.s !== '0'), gy, 'y'), snap = (v, st) => { const r = Math.round(v / st), k = Math.abs(v / st - r) < 0.03 ? r * st : v; return +k.toFixed(6); };
  const X = p => snap(sx.f(p), sx.step), Y = p => snap(sy.f(p), sy.step), cls = c => c.replace(/^pl-\w+ ?/, '');
  const points = [...svg.matchAll(/<circle class="(pl-pt[^"]*)" cx="([\d.]+)" cy="([\d.]+)"/g)].map(m => ({ px: +m[2], py: +m[3], x: X(+m[2]), y: Y(+m[3]), cls: cls(m[1]) }));
  const polys = [...svg.matchAll(/<polyline class="(pl-line[^"]*)" points="([^"]+)"/g)].map(m => ({ cls: cls(m[1]), pts: m[2].split(' ').map(q => q.split(',').map(Number)).map(([a, b]) => [X(a), Y(b)]), raw: m[2].split(' ').map(q => q.split(',').map(Number)) }));
  const lines = [...svg.matchAll(/<line class="(pl-line[^"]*)" ([^>]*)\/>/g)].map(m => { const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(k => attr(m[2], k)), [p, q] = [[sx.f(x1), sy.f(y1)], [sx.f(x2), sy.f(y2)]], up = Math.abs(x2 - x1) < 0.2, a = up ? null : (q[1] - p[1]) / (q[0] - p[0]); return { cls: cls(m[1]), at: up ? X(x1) : null, m: up ? null : Math.round(a * 100) / 100, b: up ? null : Math.round((p[1] - a * p[0]) * 20) / 20, raw: [[x1, y1], [x2, y2]] }; });
  // כל שם שייך לנקודה, לקו או לחלק הקרוב אליו ביותר
  const w = t => wide(t.s), mid = t => [t.start || / he( |$)/.test(t.cls) ? t.x + w(t) / 2 : t.end ? t.x - w(t) / 2 : t.x, t.y - 6], tags = T.filter(t => /^pl-tag/.test(t.cls));
  const gap = (t, [px, py]) => { const [cx, cy] = mid(t); return Math.hypot(Math.max(0, Math.abs(px - cx) - w(t) / 2), Math.max(0, Math.abs(py - cy) - 7)); };
  for (const t of tags) if (points.length) { const p = points.reduce((b, q) => (gap(t, [q.px, q.py]) < gap(t, [b.px, b.py]) ? q : b)); if (gap(t, [p.px, p.py]) < 16) { if (p.tag) throw new Error('two names for one point'); p.tag = t.s; t.used = 1; } }
  const ltags = T.filter(t => /^pl-ltag/.test(t.cls)), seg = (t, [[a, b], [c, d]]) => { const [cx, cy] = mid(t), L = (c - a) ** 2 + (d - b) ** 2, k = Math.max(0, Math.min(1, ((cx - a) * (c - a) + (cy - b) * (d - b)) / L)); return Math.hypot(cx - a - k * (c - a), cy - b - k * (d - b)); };
  const all = [...polys.map(p => ({ o: p, d: t => Math.min(...p.raw.slice(1).map((q, i) => seg(t, [p.raw[i], q]))) })), ...lines.map(l => ({ o: l, d: t => seg(t, l.raw) }))];
  for (const t of ltags) { const d = Math.min(...all.map(q => q.d(t))), c = all.filter(q => q.d(t) < d + 0.5), n = c.find(q => !q.o.tag); if (!n) throw new Error('two names for one line'); n.o.tag = t.s; } // שני ישרים באותו מקום: שם לכל אחד
  const parts = tags.filter(t => !t.used && /^[א-ה]$/.test(t.s)).map(t => { const p = polys[0], ds = p.raw.slice(1).map((q, i) => seg(t, [p.raw[i], q])); return { name: t.s, k: ds.indexOf(Math.min(...ds)) }; });
  if (tags.some(t => !t.used && !/^[א-ה]$/.test(t.s))) throw new Error('a name far from its point');
  // הדרך בין שתי נקודות: ההתחלה, הסוף, והמספרים שליד החצים
  const at = svg.match(/<line class="pl-walk" x1="([\d.]+)" y1="([\d.]+)"/), tip = c => svg.match(new RegExp(`<path class="pl-whead${c}" d="M([\\d.]+),([\\d.]+)`)), end = tip(' alt') || tip('');
  const walk = at && { from: [X(+at[1]), Y(+at[2])], to: [X(+end[1]), Y(+end[2])], tags: T.filter(t => /^pl-wtag/.test(t.cls)).map(t => +t.s) };
  return { points, polys, lines, parts, walk, titles: T.filter(t => t.cls === 'pl-title').map(t => t.s), by: n => points.find(p => p.tag === n), X: sx, Y: sy };
}
// טבלה עם חצים: השורות, ומה שכתוב ליד כל חץ
export function readSteps(svg) {
  const T = [...svg.matchAll(/<text class="([^"]+)"[^>]*>(.*?)<\/text>/g)].map(m => [m[1], +plain(m[2])]), of = c => T.filter(t => t[0] === c).map(t => t[1]), v = of('fn-n');
  return { rows: v.filter((_, i) => i % 2 === 0).map((x, i) => [x, v[2 * i + 1]]), dx: of('pl-wtag'), dy: of('pl-wtag alt') };
}
// הציורים בפתרון ובהסבר: המספרים שליד החצים, והקואורדינטות שליד הנקודות, נכונות
// תוויות שמסתירות זו את זו בציור של מערכת צירים. m: בכמה פיקסלים מותר להן לגעת
export function hiddenTags(svg, m = 3) {
  const all = [...svg.matchAll(/<text class="(pl-[a-z]+)([^"]*)" x="([-\d.]+)" y="([-\d.]+)" text-anchor="(\w+)">(.*?)<\/text>/g)].map(([, cls, more, x, y, a, s]) => {
    const t = s.replace(/<[^>]*>/g, ''), he = / he/.test(more), w = wide(t) * (cls === 'pl-n' ? 0.93 : 1), l = a === 'middle' ? +x - w / 2 : a === 'end' && !he ? +x - w : +x;
    return { cls, t, r: [l, +y - 11.5, l + w, +y + 0.5] };
  }).filter(q => q.cls !== 'pl-title' && q.cls !== 'pl-name'), out = [];
  all.forEach((p, i) => all.slice(i + 1).forEach(q => { if ((p.cls !== 'pl-n' || q.cls !== 'pl-n') && Math.min(p.r[2], q.r[2]) - Math.max(p.r[0], q.r[0]) > m && Math.min(p.r[3], q.r[3]) - Math.max(p.r[1], q.r[1]) > m) out.push(`"${p.t}" and "${q.t}" cover each other`); }));
  return out;
}
export function picSlips(svg) {
  const out = [], num2 = (a, b) => close(a[0], b[0]) && close(a[1], b[1]);
  if (/class="ex-arr/.test(svg) && /class="pv-head"/.test(svg)) { const S = readSteps(svg); if (S.rows.length < 2 || S.dx.length !== S.rows.length - 1 || S.rows.slice(1).some((r, i) => !close(r[0] - S.rows[i][0], S.dx[i]) || !close(r[1] - S.rows[i][1], S.dy[i]))) out.push('wrong steps next to a table'); }
  if (!/class="pl-g"/.test(svg)) return out;
  out.push(...hiddenTags(svg));
  const R = readPlane(svg), W = R.walk, on = ([x, y]) => R.lines.some(l => (l.at != null ? close(l.at, x) : Math.abs(l.m * x + l.b - y) < 0.12));
  if (W && W.tags.length) { const d = [W.to[0] - W.from[0], W.to[1] - W.from[1]].filter((v, i) => !i || v); if (d.length !== W.tags.length || d.some((v, i) => !close(v, W.tags[i]))) out.push(`arrows ${W.tags} for a walk of ${d}`); if (R.lines.length && !(on(W.from) && on(W.to))) out.push('the arrows do not start and end on the line'); }
  for (const p of R.points) if (p.tag && /^\(-?[\d.]+, -?[\d.]+\)$/.test(p.tag) && !num2(readPts(p.tag)[0], [p.x, p.y])) out.push(`${p.tag} is drawn at ${p.x}, ${p.y}`);
  return out;
}
// כל נקודה נמצאת בתוך הציור שלה: גם הנקודות שמצוירות, וגם הנקודות שכתובות ממש לפני הציור
export function outSlips(blocks) {
  const out = [];
  blocks.forEach((b, i) => {
    const box = b.svg && /class="pl-g"/.test(b.svg) && b.svg.match(/class="pl-bg" x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/); if (!box) return;
    const [l, t, w, h] = box.slice(1).map(Number), R = readPlane(b.svg), [x0, x1, y0, y1] = [R.X.f(l), R.X.f(l + w), R.Y.f(t + h), R.Y.f(t)], away = ([x, y]) => x < x0 - 0.05 || x > x1 + 0.05 || y < y0 - 0.05 || y > y1 + 0.05, say = (i && (blocks[i - 1].t || blocks[i - 1].m)) || '';
    for (const p of R.points) if (away([p.x, p.y])) out.push(`the point ${p.x}, ${p.y} is drawn outside the grid`);
    for (const p of readPts(say)) if (away(p)) out.push(`(${p.join(', ')}) is written before a picture that does not reach it`);
  });
  return out;
}
// שורות של פתרון משוואה: לשתי שורות שבאות זו אחרי זו, עם אותה אות אחת, יש אותו פתרון
export function chainSlips(blocks) {
  const out = []; let prev = null;
  for (const b of blocks) {
    if (b.h) prev = null;
    if (!b.m) continue;
    const p = b.m.split('='), l = p.length === 2 ? letters(p.join('+')) : [];
    if (l.length !== 1 || /^\s*y\s*$/.test(p[0]) || l[0] === 'y') { prev = null; continue; }
    const f = v => ev(p[0], { [l[0]]: v }) - ev(p[1], { [l[0]]: v }), k = f(1) - f(0), root = -f(0) / k;
    if (close(k, 0)) { prev = null; continue; }
    if (prev && prev.l === l[0] && !close(prev.root, root)) out.push(`${prev.m} and ${b.m} have different solutions`);
    prev = { l: l[0], root, m: b.m };
  }
  return out;
}
// חישוב עם שורות ממוספרות (numbered ב־helpers.js): מה שכתוב בכל שורה. המספרים בצד צריכים להיות לפי הסדר
export const readLines = html => [...html.matchAll(/<span class="ln-n">(.*?)<\/span><span class="ln-m"><span class="m(?: long)?" dir="ltr">(.*?)<\/span><\/span>(?=<\/div>)/g)].map((m, i) => { if (m[1] !== `שורה ${i + 1}`) throw new Error('the line numbers are not in order'); return plain(m[2].replace(/<sup[^>]*>(.*?)<\/sup>/g, '^$1').replace(/<span class="rt"><svg.*?<\/svg><span>([^<]*)<\/span><\/span>/g, '√($1)').replace(/<span class="nu">(.*?)<\/span><span class="de">(.*?)<\/span>/g, '{$1/$2}')).replace(/·/g, '*').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); });
// שורות של טבלה שמצוירת ב־HTML, כמספרים ("?" נשאר כמו שהוא)
export const readRows = html => [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<td>(.*?)<\/td>/g)].map(c => plain(c[1])).map(v => (v === '?' ? v : +v))).filter(r => r.length);
export const readPts = s => [...String(s).replace(/\u2212/g, '-').matchAll(/\((-?[\d.]+), (-?[\d.]+)\)/g)].map(m => [+m[1], +m[2]]);
// הערך של קו שבור במקום x
export function polyAt(pts, x) { for (let i = 1; i < pts.length; i++) { const [[a, b], [c, d]] = [pts[i - 1], pts[i]]; if (x >= a - 1e-9 && x <= c + 1e-9) return b + ((d - b) * (x - a)) / (c - a); } throw new Error('outside the graph: ' + x); }
export const eqAt = (m, x) => { const [l, r] = m.split('='); if (l.trim() !== 'y') throw new Error('not y = ...: ' + m); return ev(r, { x }); };

/* ---------- תשובה שמסמנים במערכת צירים ---------- */
// want: הנקודות הנכונות, כמו שהבדיקה חישבה אותן
export function checkGridQ(g, lv, ex, want, plane) {
  const A = ex.answer, v = ex.grid.view, st = p => checkAnswer(ex, p), key = l => l.map(p => p.join()).sort().join(' '), inside = ([x, y]) => x >= v.x[0] && x <= v.x[1] && y >= v.y[0] && y <= v.y[1];
  const own = A.pts, steps = p => [p[0] / (v.sx || 1), p[1] / (v.sy || 1)];
  if (A.mode !== 'line' && key(own) !== key(want)) fail(g, lv, `answer ${key(own)}, expected ${key(want)}`, ex);
  if (A.mode === 'line' && (own.length !== 2 || !want.every(p => A.has(p)))) fail(g, lv, `line ${key(own)}, expected ${key(want)}`, ex);
  if (own.some(p => !inside(p) || steps(p).some(n => !close(n, Math.round(n))))) fail(g, lv, 'a point that cannot be marked: ' + key(own), ex);
  if (st(own).status !== 'correct' || st(own.slice().reverse()).status !== 'correct') fail(g, lv, 'own points rejected', ex);
  if (st([]).status !== 'format' || (own.length > 1 && st(own.slice(1)).status !== 'format')) fail(g, lv, 'missing points not flagged', ex);
  const [x, y] = own[0], off = [[x + (v.sx || 1), y], [x, y - (v.sy || 1)]].find(p => !A.has(p)), r = st([off, ...own.slice(1)]);
  if (r.status !== 'wrong' || !r.bad || key(r.bad) !== key([off])) fail(g, lv, 'wrong point accepted or not marked', ex);
  if (A.mode !== 'line' && !r.msg) fail(g, lv, 'wrong point without a message', ex);
  for (const k of ex.known || []) { const q = st(k.v.pts); if (q.status !== 'wrong' || q.msg !== k.msg) fail(g, lv, `known mistake not explained: ${key(k.v.pts)} -> ${q.status} ${q.msg}`, ex); if (!k.v.pts.every(inside)) fail(g, lv, 'a known mistake outside the picture', ex); }
  if (A.mode === 'point' && !ex.prompt.includes(`(${x}, ${y})`) && ex.hints[0].includes(`(${x}, ${y})`)) fail(g, lv, 'the first hint gives the answer', ex);
  const before = readPlane(plane(v));
  if (before.points.some(p => A.has([p.x, p.y])) && A.mode !== 'line') fail(g, lv, 'the answer is already in the picture', ex);
  const end = [...ex.solution].reverse().find(s => s.svg && /class="pl[ "]/.test(s.svg)), R = readPlane(end.svg);
  if (A.mode !== 'line' && !own.every(p => R.points.some(q => close(q.x, p[0]) && close(q.y, p[1])))) fail(g, lv, 'the solution picture does not show the answer', ex);
}

/* ---------- תשובה בכמה תיבות ---------- */
export function checkBoxesQ(g, lv, ex, want, { max = 200 } = {}) {
  const V = ex.answer.vals, own = V.map(v => v.toText()), st = l => checkAnswer(ex, l);
  if (V.length !== want.length || V.some((v, i) => !close(v.valueOf(), want[i]))) fail(g, lv, `answer ${own}, expected ${want}`, ex);
  if (V.some(v => !v.isInt() && ![2, 4, 5].includes(v.d)) || V.some(v => Math.abs(v.valueOf()) > max)) fail(g, lv, 'awkward answer ' + own, ex);
  if (ex.boxes.noMinus && V.some(v => v.valueOf() < 0)) fail(g, lv, 'negative answer without the minus key', ex);
  if (V.some(v => !v.isInt()) && !ex.boxes.slash && !ex.boxes.dot) fail(g, lv, 'fraction without a key', ex);
  if (st(own).status !== 'correct' || st(own.map(s => s.replace('-', '\u2212'))).status !== 'correct') fail(g, lv, 'own answer rejected ' + own, ex);
  if (ex.boxes.pi && st(own.map(s => `${s}π`)).status !== 'correct') fail(g, lv, 'an answer with the π sign is rejected', ex);
  if (st(own.map(() => '')).status !== 'format' || (own.length > 1 && st(['', ...own.slice(1)]).status !== 'format')) fail(g, lv, 'empty boxes not flagged', ex);
  own.forEach((s, i) => { const r = st(own.map((q, k) => (k === i ? '999' : q))); if (r.status !== 'wrong' || !r.bad || r.bad.join() !== String(i)) fail(g, lv, 'wrong box accepted or not marked', ex); });
  for (const k of ex.known || []) { const l = k.v.vals.map(v => v.toText()), r = st(l); if (r.status !== 'wrong' || r.msg !== k.msg) fail(g, lv, `known mistake not explained: ${l} -> ${r.status} ${r.msg}`, ex); }
  if (ex.boxes.layout === 'table' && (ex.boxes.rows.flat().filter(c => c == null).length !== V.length || ex.boxes.rows.some(r => r.length !== ex.boxes.head.length))) fail(g, lv, 'the table does not fit the answer', ex);
}

/* ---------- תשובה שהיא ביטוי אחרי "y =" (או אחרי "x =") ---------- */
export function checkLineExpr(g, lv, ex, f, { v = 'y', u = 'x' } = {}) { // f(x): הערך הנכון. v: האות שלבד, u: האות שבביטוי
  const own = ex.answerText || ex.answer.toText(), st = s => checkAnswer(ex, s), full = `${v} = ${own}`;
  if ([-3, -1, 0, 1, 2, 5].some(x => !close(ev(own, { [u]: x }), f(x)))) fail(g, lv, `answer ${own} is not the right line`, ex);
  if (st(own).status !== 'correct' || st(full).status !== 'correct') fail(g, lv, `own answer rejected ${own}: ${st(own).msg || ''} / ${st(full).msg || ''}`, ex);
  if (st(own + ' + 1').status === 'correct' || st('').status !== 'format') fail(g, lv, 'wrong expression accepted', ex);
  wrongKnown(g, lv, ex, k => k.toText());
  const end = lastLine(ex), [l, r] = String(end).split('=');
  if (l.trim() !== v || [-2, 0, 3].some(x => !close(ev(r, { [u]: x }), f(x)))) fail(g, lv, `solution ends with ${end}, answer ${own}`, ex);
}

/* ---------- תשובות לבחירה ---------- */
export function checkChoiceList(g, lv, ex, { min = 3, max = 4 } = {}) {
  const C = ex.choices, k = ex.correct;
  if (!(k >= 0 && k < C.length) || new Set(C).size !== C.length || C.length < min || C.length > max) { fail(g, lv, 'choices ' + (ex.choiceSvg ? C.length : C.join(' / ')), ex); return false; }
  return true;
}

/* ---------- הרצה של כל המחוללים ---------- */
export function run({ GEN, TEST_PLAN, UNIT }, each, { types: typeOf = ex => (ex.kind === 'choice' ? 'choice' : 'input'), variety = 40, line } = {}) {
  const show = {};
  for (const [g, fn] of Object.entries(GEN)) {
    if (only && g !== only) continue;
    for (const lv of [1, 2, 3]) {
      const seen = new Set(), types = {};
      let bag = {};
      for (let i = 0; i < N; i++) {
        if (i % 10 === 0) bag = {};
        let ex;
        try { ex = fn(lv, { i: i % 10, bag }); } catch (e) { fail(g, lv, 'threw ' + e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
        count++;
        seen.add(ex.prompt + '|' + (ex.label || '') + '|' + (ex.choices || []).slice().sort().join(';') + '|' + (ex.visual || ''));
        const ty = typeOf(ex);
        types[ty] = (types[ty] || 0) + 1;
        checkPics(g, lv, ex);
        if (!checkText(g, lv, ex)) continue;
        try { each(g, lv, ex); } catch (e) { fail(g, lv, 'check threw ' + e.message, ex); }
      }
      show[`${g} L${lv}`] = `${seen.size} different, ${Object.entries(types).map(([k, v]) => `${k} ${Math.round((100 * v) / N)}%`).join(', ')}`;
      if (N >= 500 && seen.size < variety) fail(g, lv, 'low variety ' + seen.size);
    }
  }
  // סבב תרגול כמו באתר: הרמות מתערבבות, והזיכרון של הסבב משותף
  for (const [g, fn] of Object.entries(GEN)) if (!only || g === only) for (let r = 0; r < N / 10; r++) { const bag = {}; [1, 1, 2, 2, 3, 2, 3, 2, 3, 3].forEach((lv, i) => { try { fn(lv, { i, bag }); } catch (e) { fail(g, lv, 'threw in a round: ' + e.message); } }); }
  if (process.argv.includes('stats')) console.table(show);
  if (!only) checkLessons({ GEN, TEST_PLAN, UNIT }, line);
}

/* ---------- היחידה וההסברים הכתובים ---------- */
// line(m, step): האם שורה עם אותיות נכונה. מחזיר false אם היא לא נכונה
export function checkLessons({ GEN, TEST_PLAN, UNIT }, line = () => true) {
  for (let r = 0; r < 200; r++) { const bag = {}; for (const [g, lv] of TEST_PLAN) { const ex = GEN[g](lv, { bag }); if (ex.note && /לוחצים|כותבים כל/.test(ex.note)) fail(g, lv, 'typing note in the test', ex); } }
  if (UNIT.test.n !== TEST_PLAN.length || UNIT.steps.some(s => !GEN[s.gen]) || Object.keys(GEN).length !== UNIT.steps.length) fail('unit', 0, 'unit definition');
  if (!/^[a-z0-9-]{1,40}$/.test(UNIT.id) || UNIT.title.length > 80 || UNIT.steps.some(s => s.title.length > 60)) fail('unit', 0, 'id or titles too long for the server');
  if (new Set(TEST_PLAN.map(p => p[0])).size !== UNIT.steps.length) fail('unit', 0, 'a stage is missing from the final test');
  for (const s of UNIT.steps) {
    if (!s.lesson) fail('unit', 0, 'step without a lesson: ' + s.title);
    if (s.video && !(s.video.id && s.video.title && s.video.dur)) fail('unit', 0, 'video without details: ' + s.title);
    for (const b of s.lesson) {
      if ('svg' in b && badPic(b.svg)) fail('unit', 0, 'bad lesson picture in ' + s.title);
      if (b.table && b.table.rows.some(r => r.length !== b.table.head.length)) fail('unit', 0, 'table with uneven rows in ' + s.title);
      if (!b.h && !b.t && !b.m && !b.svg && !b.ok && !b.table && b.frac?.length !== 3) fail('unit', 0, 'empty block in ' + s.title);
    }
    if (s.lesson.some(b => /^\s*=/.test(b.m || ''))) for (const w of goSlips(s.lesson)) fail('unit', 0, `${w} (in "${s.title}")`);
    for (const str of [s.about, ...s.lesson.flatMap(b => [b.h, b.t, b.ok, ...cells(b)])].filter(Boolean)) {
      if ((str.split('$').length - 1) % 2 || /undefined|  |־־|־ /.test(str)) fail('unit', 0, 'bad lesson text: ' + str);
      if (/[<>≤≥]/.test(str.split('$').filter((_, i) => !(i % 2)).join(''))) fail('unit', 0, 'a sign outside $ in a lesson: ' + str);
      if (str.split('**').some((p, i) => i % 2 && /\$/.test(p))) fail('unit', 0, 'bold text with math inside: ' + str);
    }
    for (const m of [...mathParts(s.about), ...s.lesson.flatMap(b => [b.m, ...mathParts(b.t || ''), ...mathParts(b.ok || '')])].filter(Boolean)) {
      if (!braceOk(m) || /[א-ת]/.test(m)) fail('unit', 0, 'bad lesson math: ' + m);
      if (!/[=<>≤≥]/.test(m) || /^\s*[=<>≤≥]\s*$/.test(m) || /^\s*=/.test(m)) continue;
      try { if (!letters(m.replace(/[=<>≤≥]/g, '+0+')).length ? (/[<>≤≥]/.test(m) ? !holds(m, {}) : m.split('=').slice(1).some(p => !close(ev(m.split('=')[0]), ev(p)))) : line(m, s) === false) fail('unit', 0, `false line in the lesson "${s.title}": ${m}`); } catch (e) { fail('unit', 0, `cannot read a lesson line: ${m} (${e.message})`); }
    }
  }
}
export function finish(more = 0) {
  fails += more;
  console.log(`${count} exercises, ${fails} failures`);
  process.exit(fails ? 1 : 0);
}
