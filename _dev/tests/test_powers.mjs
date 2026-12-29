// בדיקת היחידה "חזקות ושורשים" (powers.js): התשובה של כל שאלה מחושבת כאן בנפרד, רק לפי מה שהילד רואה: השאלה, הציור והשורות של החישוב.
import { GEN, TEST_PLAN, UNIT } from '../../powers.js';
import { checkAnswer } from '../../exercises.js';
import { fail, close, ev, plainNum, mathParts, checkNumbers, checkNumber, checkBoxesQ, checkChoiceList, readLines, lastLine, run, finish } from './lib_check.mjs';

const isSq = n => n >= 0 && Number.isInteger(Math.sqrt(n));
const nums = s => (plainNum(s).replace(/\u2212/g, '-').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const texts = svg => [...svg.matchAll(/<text class="([^"]*)" x="([-\d.]+)" y="([-\d.]+)"[^>]*>(.*?)<\/text>/g)].map(m => ({ cls: m[1], x: +m[2], y: +m[3], s: m[4].replace(/<tspan class="po-e" dy="[^"]*">(.*?)<\/tspan>/g, '^$1').replace(/<[^>]*>/g, '').replace(/\u2212/g, '-') }));
const count = (s, re) => (s.match(re) || []).length;
const power = s => { const m = s.match(/^\(?(-?\d+)\)?\^(\d+)$/); if (!m) throw new Error('not a power: ' + s); return [+m[1], +m[2]]; };
const sign = (a, b) => (close(a, b) ? '=' : a < b ? '<' : '>');
const WORD = { פעמיים: 2, שלוש: 3, ארבע: 4, חמש: 5, שש: 6 };

/* ---------- ציורים ---------- */
export function picSlips(svg) {
  const T = texts(svg), out = [];
  if (/class="po-tile/.test(svg) && !/class="fa-brace"/.test(svg)) { // משבצות: המספרים ליד הצלעות מתאימים
    const R = [...svg.matchAll(/<rect class="po-tile[^"]*" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g)].map(m => m.slice(1).map(Number)), xs = new Set(R.map(r => r[0])).size, ys = new Set(R.map(r => r[1])).size;
    const inside = T.filter(t => / in$/.test(t.cls)).map(t => +plainNum(t.s)).find(v => v > 0), sides = T.filter(t => t.cls === 'po-n').map(t => t.s);
    if (R.length > 1 && !/לעומת/.test(svg) && (R.length !== xs * ys || !sides.every(s => s === '?' || +s === xs || +s === ys))) out.push(`tiles ${xs} x ${ys}, numbers ${sides}`);
    if (R.length === 1 && !sides.every(s => s === '?' || (+s) ** 2 === inside)) out.push(`a square of ${inside} tiles with sides ${sides}`);
  }
  if (/class="po-cube/.test(svg)) { const top = count(svg, /class="po-cube top"/g), all = count(svg, /class="po-cube/g); if (!isSq(top) || all !== 3 * top) out.push('a broken cube'); }
  if (/class="pv-col/.test(svg)) { // סולם: כל שורה נכונה, וכל חץ נכון
    const L = ladderOf(svg); L.rows.forEach(r => { if (r.v !== '?' && r.b ** r.e !== r.v) out.push(`a wrong row ${r.b}^${r.e} = ${r.v}`); });
    if (L.rows.some((r, i) => i && (r.e !== L.rows[i - 1].e - 1 || r.b !== L.rows[0].b)) || L.down.some(s => s !== '-1') || L.div.some(s => s !== `:${L.rows[0].b}`) || L.down.length !== L.rows.length - 1 || L.div.length !== L.rows.length - 1) out.push('wrong arrows in a ladder');
  }
  if (/class="ex-card/.test(svg)) { // זוגות של מינוסים
    const c = count(svg, /class="ex-(card|ring)"/g), p = T.filter(t => t.s === 'זוג').length, lone = T.filter(t => t.s === 'נשאר לבד').length;
    if (2 * p + lone !== c || lone !== c % 2 || T.filter(t => /^-\d+$/.test(t.s)).length !== c) out.push('wrong pairs of minuses');
  }
  if (/class="nl-pt" /.test(svg) && /class="po-rt/.test(svg)) { // שורש על הציר
    const at = +svg.match(/<circle class="nl-pt" cx="([\d.]+)"/)[1], tick = [...svg.matchAll(/<line class="nl-tick" x1="([\d.]+)" y1="([\d.]+)" x2="[\d.]+" y2="([\d.]+)"/g)].filter(m => m[3] - m[2] > 12).map(m => +m[1]), lab = T.filter(t => t.cls === 'po-n' && t.y > 100).map(t => +t.s), roots = T.filter(t => /^po-n/.test(t.cls) && t.y < 100).map(t => +plainNum(t.s));
    const v = lab[0] + (at - tick[0]) / (tick[1] - tick[0]); // לפי הסדר: k^2, (k+1)^2, והשורש עצמו
    if (tick.length !== 2 || lab[1] !== lab[0] + 1 || roots[0] !== lab[0] ** 2 || roots[1] !== lab[1] ** 2 || Math.abs(v - Math.sqrt(roots[2])) > 0.01) out.push(`a root drawn at ${v}, numbers ${roots}`);
  }
  return out;
}
const ladderOf = svg => { const T = texts(svg), P = T.filter(t => /\^/.test(t.s)), V = T.filter(t => t.cls === 'po-n' && !/[\^=]/.test(t.s)); return { rows: P.map(p => { const [b, e] = p.s.split('^').map(Number), v = V.find(q => Math.abs(q.y - p.y) < 3).s; return { b, e, v: v === '?' ? v : +plainNum(v) }; }), down: T.filter(t => t.cls === 'pl-wtag').map(t => t.s), div: T.filter(t => t.cls === 'pl-wtag alt').map(t => t.s) }; };

/* ---------- טבלת הצעדים: מה מודגש, מה יצא, ומה כתוב ליד ---------- */
// שורה של הטבלה כטקסט. [ ] הוא מה שמחשבים עכשיו, ו־# # הוא המספר שיצא בשורה הקודמת
const TAG = { rt: ['√(', ')'], fr: ['{', '}'], nu: ['', '/'], de: ['', ''], 'wk-now': ['[', ']'], 'wk-new': ['#', '#'], m: ['', ''], '': ['', ''] };
function untag(html) {
  let out = ''; const st = [];
  for (const t of html.replace(/<svg.*?<\/svg>/g, '').match(/<[^>]+>|[^<]+/g) || []) {
    if (t[0] !== '<') out += t; else if (t[1] === '/') out += st.pop();
    else { const q = /^<sup/.test(t) ? ['^', ''] : TAG[(t.match(/class="([^"]*)"/) || ['', ''])[1]]; if (!q) throw new Error('unknown tag ' + t); out += q[0]; st.push(q[1]); }
  }
  return out.replace(/\u00a0/g, ' ').replace(/\u2212/g, '-').replace(/·/g, '*');
}
const isTable = s => /^<div class="wk"/.test(s || '');
const readTable = html => html.split('<div class="wk-r">').slice(1).map(r => { const m = r.match(/^<span class="wk-n">(.*?)<\/span><span class="wk-m" dir="ltr"><span class="wk-eq">(=?)<\/span>(.*)<\/span><\/div>(?:<\/div>)?$/), s = untag(m[3]); return { note: m[1], eq: m[2], s, bare: s.replace(/[[\]#]/g, '') }; });
const PART = { // מה כתוב ליד השורה, ומה צריך להיות מודגש בה
  'שתי החזקות': X => X.length === 2 && X.every(isPow), 'שני השורשים': X => X.length === 2 && X.every(isRoot), 'החזקה והשורש': X => X.length === 2 && isPow(X[0]) !== isPow(X[1]) && isRoot(X[0]) !== isRoot(X[1]), 'השורש והחזקה': X => X.length === 2 && isRoot(X[0]) && isPow(X[1]),
  'החזקה': X => X.length === 1 && isPow(X[0]), 'השורש': X => X.length === 1 && isRoot(X[0]), 'הסוגריים': X => X.length === 1 && /^\([^()]* [-+] [^()]*\)$/.test(X[0]), 'החיבור': X => oneOp(X, '+'), 'החיסור': X => oneOp(X, '-'), 'הכפל': X => oneOp(X, '*'), 'החילוק': X => oneOp(X, ':'), 'מחלקים': X => X.length === 1 && /^\{\d+\/\d+\}$/.test(X[0]),
};
const isPow = x => /^(\d+|\(-?\d+\))\^\d+$/.test(x), isRoot = x => /^√\(\d+\)$/.test(x), oneOp = (X, o) => X.length === 1 && (X[0].replace(/^\((.*)\)$/, '$1').match(/ [-+*:] /g) || []).join() === ` ${o} `;
export function tableSlips(html, e) {
  const R = readTable(html), out = [], no = w => out.push(`${w} (${R.map(r => r.s).join(' | ')})`), norm = s => s.replace(/√\(([\d,]+)\)/g, '√$1').replace(/ /g, '');
  if (norm(R[0].bare) !== norm(e)) no(`the table starts with ${R[0].bare} and not with ${e}`);
  R.forEach((r, k) => {
    if (r.eq !== (k ? '=' : '')) no('= in the wrong row');
    if (!close(ev(r.bare), ev(e))) no(`row ${k + 1} has another value`);
    const X = [...r.s.replace(/#/g, '').matchAll(/\[([^\]]*)\]/g)].map(m => m[1]), Y = R[k + 1] && [...R[k + 1].s.replace(/[[\]]/g, '').matchAll(/#([^#]*)#/g)].map(m => m[1]);
    if (k === R.length - 1) { if (X.length || r.note !== 'התוצאה' || !/^#-?[\d,.]+#$/.test(r.s)) no('the last row is not a result'); return; }
    if (!k && /#/.test(r.s)) no('a new number in the first row');
    if (!X.length || X.length !== Y.length) return no(`row ${k + 1}: ${X.length} parts, ${Y.length} results`);
    X.forEach((x, i) => { if (!/^(-?[\d,.]+|\(-[\d,.]+\))$/.test(Y[i]) || !close(ev(x), ev(Y[i]))) no(`row ${k + 1}: ${x} is not ${Y[i]}`); });
    const A = r.s.replace(/#/g, '').replace(/\[[^\]]*\]/g, '@'), B = R[k + 1].s.replace(/[[\]]/g, '').replace(/#[^#]*#/g, '@'); if (A !== B) no(`row ${k + 1}: the rest of the exercise changed, ${A} -> ${B}`);
    // הסדר נכון: מחוץ למה שמודגש אין פעולה שבאה קודם. בתוך סוגריים, שורש או קו שבר מותר תמיד
    const into = /√\([^)]*@|\{[^/]*@|\([^)]*@/.test(A) || /^\(|^\{/.test(X[0]), rest = A.replace(/\(-\d+\)/g, '7');
    if (!into && X.every(x => / [-+] /.test(x)) && /[*:^√({]/.test(rest)) no(`row ${k + 1}: too early`);
    if (!into && X.every(x => / [*:] /.test(x)) && /[\^√({]/.test(rest)) no(`row ${k + 1}: too early`);
    if (!into && X.every(x => /[\^√]/.test(x)) && /[\^√]|\([^)]* [-+*:] /.test(rest)) no(`row ${k + 1}: too early`);
    // מה שכתוב ליד
    const name = Object.keys(PART).find(n => r.note.includes(n)); if (!name || !PART[name](X)) no(`row ${k + 1}: "${r.note}" near ${X.join(' and ')}`);
    const under = /√\([^)]*@/.test(A), up = /\{[^/]*@/.test(A), inside = /(^|[^√])\([^)]*@/.test(A) || (/^\(.*\)$/.test(X[0]) && name !== 'הסוגריים');
    if (/מתחת לשורש/.test(r.note) !== under || /מעל הקו/.test(r.note) !== up || /בסוגריים|בתוך הסוגריים/.test(r.note) !== inside) no(`row ${k + 1}: "${r.note}" is in another place`);
    const n = R.length - 1, lead = !k ? /^(קודם|(מעל הקו|מתחת לשורש|בתוך הסוגריים): קודם) / : n === 2 ? /^ואז / : k === n - 1 ? /^ובסוף / : /^(אחר כך|ואז) /; if (!lead.test(r.note)) no(`row ${k + 1}: "${r.note}" starts with another word`);
  });
  return out;
}

/* ---------- סיפורים: קוראים אותם מהטקסט ---------- */
function readStory(p) {
  const n = nums(p.replace(/\$/g, ''));
  if (/מקפלים דף/.test(p)) return [2, n[0]];
  if (/חיידק/.test(p)) return [2, n[n.length - 1]];
  if (/הודעה/.test(p)) return [n[0], { שלישי: 3, רביעי: 4, חמישי: 5 }[p.match(/ביום ה(שלישי|רביעי|חמישי)\?/)[1]]];
  if (/מגירות|בניינים/.test(p)) return n.slice(0, 3).every(v => v === n[0]) ? [n[0], 3] : null;
  if (/שורות/.test(p)) return n[0] === n[1] ? [n[0], 2] : null;
  throw new Error('unknown story');
}
const readTale = p => { const n = nums(p.replace(/\$/g, '')); if (/דפים|עוגות/.test(p)) return n[1] === n[2] ? n[0] * n[1] ** 2 : NaN; return n[0] === n[1] ? n[0] ** 2 + n[2] : NaN; };

/* ---------- טעות בחישוב של ילד ---------- */
const SAY = { none: /^אין טעות/, times: /הבסיס במעריך|את המספר ב־\$2\$/, less: /מופיע בכפל/, swap: /בין הבסיס למעריך/, half: /חצי מ־|ב־\$2\$, במקום להוציא/, quarter: /רבע מ־/, square: /בעצמו$/, mulFirst: /כפל(ה)? לפני/, split: /כל מספר/, timesExp: /הבסיס במעריך/, addFirst: /חיבר(ה)? לפני/, pull: /מתחת לשורש מספר/, sign: /המינוס (לא שייך|נמצא בתוך)/ };
const right = ex => ex.choices[ex.correct];
function checkSlip(g, lv, ex, k) { // k: מה הטעות, כמו שהבדיקה מצאה
  if (!SAY[k].test(right(ex).replace(/\$(\d+)\$ בעצמו/, 'בעצמו'))) fail(g, lv, `the mistake is ${k}, but the marked answer is "${right(ex)}"`, ex);
  if (!checkChoiceList(g, lv, ex, { min: 3 })) return;
  const others = Object.keys(SAY).filter(q => q !== k && SAY[q].test(right(ex)));
  if (k !== 'none' && ex.choices.filter(c => SAY.none.test(c)).length !== 1) fail(g, lv, 'no "no mistake" option', ex);
  return others;
}

function each(g, lv, ex) {
  const C = ex.check, p = ex.prompt, M = mathParts(p), shown = [...M, ex.label || ''].join(' ; ');
  checkNumbers(g, lv, ex, m => /\?/.test(m) || (C.slip && M.includes(m)));
  for (const s of [ex.visual, ...ex.solution.map(q => q.svg)]) if (s && /^<svg/.test(s)) for (const w of picSlips(s)) fail(g, lv, w, ex);
  const table = (ex.solution.find(q => isTable(q.svg)) || {}).svg;
  if (table) for (const w of tableSlips(table, C.lines ? readLines(ex.visual)[0] : C.calc || lastLine(ex).split(' = ')[0])) fail(g, lv, w, ex);
  if ((g === 'order' || g === 'mix') && !table && !('first' in C || 'cmp' in C || ('tale' in C && ex.kind === 'choice') || /^\(?√(\d+)(\)\^2| \* √\1)$/.test(C.calc))) fail(g, lv, 'no table of steps', ex);
  const val = v => { if (!close(ex.answer.valueOf(), v)) fail(g, lv, `answer ${ex.answer.toText()}, expected ${v}`, ex); checkNumber(g, lv, ex, { max: 1e6 }); };
  const only = f => { const ok = ex.choices.map(f); if (checkChoiceList(g, lv, ex, { min: 2 }) && (ok.filter(Boolean).length !== 1 || !ok[ex.correct])) fail(g, lv, `choices that fit: ${ex.choices.filter((_, i) => ok[i]).join(' / ')}, marked ${right(ex)}`, ex); };
  if ('calc' in C) {
    const word = p.match(/כמה זה \$(\d+)\$ (בריבוע|בשלישית)\?/), e = word ? `${word[1]}^${word[2] === 'בריבוע' ? 2 : 3}` : C.calc;
    if (!word && !shown.includes(C.calc)) fail(g, lv, `the exercise ${C.calc} is not on the screen`, ex);
    if (C.given) { const line = M.find(m => m.startsWith(C.given)), [L, R] = line.split('='); if (!close(ev(L), ev(R))) fail(g, lv, 'the given line is false', ex); }
    return val(ev(e));
  }
  if ('hole' in C) {
    if (!M.includes(C.hole)) fail(g, lv, 'the line is not in the question', ex);
    const [L, R] = C.hole.split('='), fits = v => { try { return close(ev(L.replace('?', v)), ev(R)); } catch (e) { return false; } }, a = ex.answer.valueOf(), exp = /\^\?/.test(L);
    if (!fits(a)) fail(g, lv, 'the answer does not fit', ex);
    const range = exp ? [0, 40] : /√\?/.test(L) ? [0, 400] : [-30, 130], all = []; for (let v = range[0]; v <= range[1]; v++) if (v !== a && fits(v)) all.push(v);
    if (all.length && !(all.length === 1 && all[0] === -a && a > 0 && /\{/.test(L))) fail(g, lv, 'other numbers fit too: ' + all, ex);
    return val(a);
  }
  if ('cmp' in C) {
    const [L, R] = M.find(m => / \? /.test(m)).split(' ? '), want = sign(ev(L), ev(R));
    if (ex.choices.join() !== '<,=,>' || right(ex) !== want) fail(g, lv, `sign ${right(ex)}, expected ${want}`, ex);
    if (ex.solution[ex.solution.length - 1].m !== `${L} ${want} ${R}`) fail(g, lv, 'the solution ends with another line', ex);
    return;
  }
  if ('same' in C) { // תרגיל שאומר אותו דבר: אותו ערך, ואותה צורה (כפל או חיבור)
    const E = C.same, v = ev(E); only(c => close(ev(c), v));
    const words = p.match(/"\$(\d+)\$ (?:בחזקת \$(\d+)\$|(בריבוע)|(בשלישית))"/), names = p.match(/הבסיס שלה הוא \$(\d+)\$, והמעריך שלה הוא \$(\d+)\$/);
    const q = words ? `${words[1]}^${words[2] || (words[3] ? 2 : 3)}` : names ? `${names[1]}^${names[2]}` : M.find(m => close(ev(m), v));
    if (!q || !close(ev(q), v)) fail(g, lv, 'the question shows something else', ex);
    if (words || names) { if (right(ex) !== q) fail(g, lv, 'the marked power is not the one in words', ex); }
    return;
  }
  if ('name' in C) { const [b, e] = power(M[0]), base = /מה הבסיס/.test(p); if (base === /מה המעריך/.test(p)) fail(g, lv, 'unclear question', ex); return val(base ? b : e); }
  if ('pow' in C) {
    const f = M[0].split('*').map(s => +s); if (new Set(f).size !== 1) fail(g, lv, 'different factors', ex);
    checkBoxesQ(g, lv, ex, [f[0], f.length]);
    const sw = checkAnswer(ex, [String(f.length), String(f[0])]); if (sw.status !== 'wrong' || !sw.msg) fail(g, lv, 'swapped boxes not explained', ex);
    return;
  }
  if ('base' in C) { const n = nums(p); if (n[1] !== ex.answer.vals[0].valueOf() || n[1] ** ex.answer.vals[1].valueOf() !== n[0]) fail(g, lv, 'the power does not give the number', ex); return checkBoxesQ(g, lv, ex, [n[1], Math.round(Math.log(n[0]) / Math.log(n[1]))]); }
  if ('story' in C) {
    const S = readStory(p); if (!S) return fail(g, lv, 'numbers in the story are different', ex);
    const v = S[0] ** S[1]; if (ex.kind === 'choice') return only(c => close(ev(c), v)); return val(v);
  }
  if ('tale' in C) { const v = readTale(p); if (ex.kind === 'choice') return only(c => close(ev(c), v)); return val(v); }
  if ('lines' in C) {
    const L = readLines(ex.visual); if (L.length !== C.lines.length) fail(g, lv, 'lines are missing', ex);
    const V = L.map(l => ev(l.replace(/^=\s*/, ''))), at = V.findIndex((v, i) => i && !close(v, V[i - 1])), end = readTable(table).pop().bare;
    if (!close(ev(end), V[0]) || !ex.solution[ex.solution.length - 1].t.includes(`$${end}$`)) fail(g, lv, 'the right calculation is not right', ex);
    if (at >= 0 && V.slice(at + 1).some((v, i) => !close(v, V[at + i]))) fail(g, lv, 'more than one mistake', ex);
    if (at < 0) return checkSlip(g, lv, ex, 'none');
    // מה השתנה בין שתי השורות, לפי הצורה שלהן
    const X = L[at - 1].replace(/^=\s*/, ''), Y = L[at].replace(/^=\s*/, ''); let k;
    if (g === 'order') k = /^\(\d+ \+ \d+\)\^2/.test(X) && /^\d+\^2 \+ \d+\^2/.test(Y) ? 'split' : /^\d+ \* \d+\^2/.test(X) && /^\d+\^2/.test(Y) ? 'mulFirst' : /\+ \d+\^3$/.test(X) && !/\^/.test(Y) ? 'timesExp' : /^\d+ \+ \d+ \* \d+$/.test(X) && /^\d+ \* \d+$/.test(Y) ? 'addFirst' : null;
    else k = /^√\(\d+ [-+] \d+\)$/.test(X) && /^√\(?\d+\)? [-+] √/.test(Y) ? 'split' : /^√\(?\d+\)? \+ \d+$/.test(X) && /^√\(\d+ \+ \d+\)$/.test(Y) ? 'pull' : /^\d+ \* √/.test(X) && /^\d+ \* \d+ \+/.test(Y) ? 'half' : /^\d+ \+ \d+ \* \d+$/.test(X) && /^\d+ \* \d+$/.test(Y) ? 'addFirst' : null;
    if (!k) return fail(g, lv, `unknown mistake: ${X} -> ${Y}`, ex);
    if (k === 'half') { const n = +X.match(/√\(?(\d+)/)[1], h = +Y.match(/\* (\d+)/)[1]; if (h !== n / 2) fail(g, lv, 'not half', ex); }
    return checkSlip(g, lv, ex, k);
  }
  if ('slip' in C) {
    const [E, R] = M.find(m => m.includes('=')).split('=').map(s => s.trim()), v = ev(E), s = ev(R); let k;
    if (close(v, s)) k = 'none';
    else if (g === 'meaning') { const [b, e] = power(E), W = { times: b * e, less: b ** (e - 1), swap: e ** b }; k = Object.keys(W).filter(q => W[q] === s); if (k.length !== 1) return fail(g, lv, 'the mistake is not clear', ex); k = k[0]; if (k === 'less') { const w = right(ex).match(/בכפל (?:(פעמיים)|(\S+) פעמים), ולא (?:(פעמיים)|(\S+) פעמים)/); if (WORD[w[1] || w[2]] !== e - 1 || WORD[w[3] || w[4]] !== e) fail(g, lv, 'wrong count in the answer', ex); } } else if (g === 'paren') { k = close(s, -v) ? 'sign' : Math.abs(s) === 2 * Math.sqrt(Math.abs(v)) ? 'times' : null; if (k === 'sign' && nums(right(ex)).pop() !== v) fail(g, lv, 'the marked answer has a wrong number', ex); } else { const n = nums(E)[0]; k = s === n / 2 ? 'half' : s === n / 4 ? 'quarter' : s === n * n ? 'square' : null; }
    if (!k) return fail(g, lv, 'unknown mistake', ex);
    checkSlip(g, lv, ex, k);
    // רק תשובה אחת יכולה להיות נכונה: אין עוד תשובה עם המספר הנכון
    if (g === 'paren' && ex.choices.filter((c, i) => i !== ex.correct && nums(c).length && /צריכה להיות/.test(c) && nums(c).pop() === v).length) fail(g, lv, 'another choice is right too', ex);
    return;
  }
  if ('reads' in C) { const [b, e] = power(M[0]); if (right(ex) !== `$${b}$ ${e === 2 ? 'בריבוע' : 'בשלישית'}`) fail(g, lv, 'wrong name', ex); checkChoiceList(g, lv, ex); return; }
  if ('tiles' in C) return val(count(ex.visual, /class="po-tile/g));
  if ('cube' in C) { const n = ex.visual ? Math.sqrt(count(ex.visual, /class="po-cube top"/g)) : nums(p)[0]; return val(n ** 3); }
  if ('square' in C && ex.kind === 'choice') return only(c => isSq(+c) === C.square);
  if ('square' in C) { const n = nums(p); if (n[0] ** 2 !== n[1] || !/מספר שלילי/.test(p)) fail(g, lv, 'bad question', ex); return val(-Math.sqrt(n[2])); }
  if ('side' in C && ex.kind !== 'choice') { const n = nums(p)[0]; if (!isSq(n)) fail(g, lv, 'not a square', ex); return val(Math.sqrt(n)); }
  if ('grow' in C) { const n = nums(p); if (n[0] !== n[1] || n[2] !== n[3]) fail(g, lv, 'not squares', ex); return val(n[2] ** 2 - n[0] ** 2); }
  if ('ladder' in C) { const L = ladderOf(ex.visual), r = L.rows.filter(q => q.v === '?'); if (r.length !== 1) fail(g, lv, 'one number should be missing', ex); return val(r[0].b ** r[0].e); }
  if ('ratio' in C) return val(ev(M[0]) / ev(M[1]));
  if ('is' in C) {
    const v = Array.isArray(C.is) ? C.is[0] / C.is[1] : C.is, said = g === 'tens' && lv ? null : M;
    if (said && 'side' in C) { if (Math.sqrt(nums(p)[0]) !== v) fail(g, lv, 'another number in the question', ex); } else if (said && !said.some(m => close(ev(m), v))) fail(g, lv, 'another number in the question', ex);
    if (g === 'tens' && !M.length && !{ 'מאה?': 100, 'אלף?': 1000, 'עשרת אלפים?': 1e4, 'מאה אלף?': 1e5, 'מיליון?': 1e6 }[p.replace('איזו חזקה שווה ל', '')]) fail(g, lv, 'unknown name', ex);
    if (g === 'tens' && !M.length && { 'מאה?': 100, 'אלף?': 1000, 'עשרת אלפים?': 1e4, 'מאה אלף?': 1e5, 'מיליון?': 1e6 }[p.replace('איזו חזקה שווה ל', '')] !== v) fail(g, lv, 'wrong name', ex);
    return only(c => close(ev(c), v));
  }
  if ('sign' in C) { const v = ev(M[0]); if (ex.choices.join() !== 'חיובית,שלילית,אי אפשר לדעת בלי לחשב' || ex.correct !== (v > 0 ? 0 : 1)) fail(g, lv, 'wrong sign', ex); return; }
  if ('count' in C) { if (M.length !== 4 || new Set(M).size !== 4) fail(g, lv, 'four powers expected', ex); return val(M.filter(m => ev(m) < 0).length); }
  if ('negative' in C) return only(c => ev(c) < 0);
  if (g === 'paren' && 'inside' in C) { const m = M[0].match(/^(?:\((-\d+)\)|-(\d+))\^2$/); return only(c => +c === +(m[1] || m[2])); }
  if ('first' in C) {
    const e = M[0], b = e.match(/\(([^)]*)\)/), want = b ? `את החיבור: $${b[1]}$` : `את החזקה: $${e.match(/\d+\^\d+/)[0]}$`;
    if (right(ex) !== want) fail(g, lv, `first is "${want}", marked "${right(ex)}"`, ex); checkChoiceList(g, lv, ex, { min: 2 });
    const [l, r] = ex.solution[ex.solution.length - 1].m.split('='); if (l.trim() !== e || !close(ev(l), ev(r))) fail(g, lv, 'the next step is wrong', ex); return;
  }
  if ('asks' in C) { const n = nums(M[0])[0]; return only(c => c === `איזה מספר כפול עצמו נותן $${n}$?`); }
  if ('nonNeg' in C) { const n = ev(M[M.length - 1]); return only(c => c === `$${n}$`); }
  if ('whole' in C) return only(c => Number.isInteger(ev(c)));
  if ('root' in C) { const n = nums(M[0])[0], k = Math.floor(Math.sqrt(n)); if (isSq(n)) fail(g, lv, 'a whole root', ex); checkBoxesQ(g, lv, ex, [k, k + 1]); for (const [l, st] of [[[k + 1, k], 'format'], [[k * k, (k + 1) ** 2], 'wrong'], [[Math.max(0, k - 1), k + 1], 'format'], [[k + 1, k + 2], 'wrong']]) { const r = checkAnswer(ex, l.map(String)); if (r.status !== st || !r.msg) fail(g, lv, `boxes ${l}: ${r.status} ${r.msg}`, ex); } return; }
  if ('squares' in C) { const n = nums(M[0])[0]; return only(c => { const [a, b] = nums(c.replace(/\$/g, '')); return a < n && n < b && isSq(a) && isSq(b) && Math.sqrt(b) === Math.sqrt(a) + 1; }); }
  if (g === 'between' && 'inside' in C) { const [a, b] = nums(p.replace(/\$/g, '')); if (b !== a + 1) fail(g, lv, 'not neighbours', ex); return only(c => ev(c) > a && ev(c) < b); }
  if ('near' in C) { const r = ev(M[0]); if (Math.abs(r - Math.round(r)) > 0.499) fail(g, lv, 'too close to the middle', ex); return val(Math.round(r)); }
  if ('onLine' in C) {
    const r = ev(M[0]), S = ex.visual, tick = [...S.matchAll(/<line class="nl-tick[^"]*" x1="([\d.]+)"/g)].map(m => +m[1]), lab = [...S.matchAll(/<text class="nl-lab[^"]*" x="([\d.]+)"[^>]*>(\d+)</g)].map(m => [+m[1], +m[2]]);
    const P = [...S.matchAll(/<circle class="nl-pt[^"]*" cx="([\d.]+)"/g)].map(m => +m[1]), tag = [...S.matchAll(/<text class="nl-tag" x="([\d.]+)"[^>]*>(.)</g)].map(m => [+m[1], m[2]]), f = x => lab[0][1] + ((x - lab[0][0]) * (lab[1][1] - lab[0][1])) / (lab[1][0] - lab[0][0]);
    if (lab.length !== tick.length || P.length !== 4 || ex.choices.join() !== 'א,ב,ג,ד') fail(g, lv, 'bad picture', ex);
    const fit = tag.filter(t => Math.abs(f(t[0]) - r) < 0.02).map(t => t[1]); if (fit.length !== 1 || fit[0] !== right(ex)) fail(g, lv, `the point is ${fit}, marked ${right(ex)}`, ex);
    if (new Set(P.map(x => Math.floor(f(x)))).size !== 4) fail(g, lv, 'two points between the same numbers', ex); return;
  }
  if ('step' in C) { const r = ev(M[0]), up = /שגדול/.test(p); if (up === /שקטן/.test(p)) fail(g, lv, 'unclear', ex); return val(up ? Math.ceil(r) : Math.floor(r)); }
  if ('between' in C) { const a = ev(M[0]), b = ev(M[1]); return val(Math.floor(b) - Math.floor(a)); }
  if ('most' in C) { const n = nums(p)[0], k = Math.floor(Math.sqrt(n)); return val(/יישארו/.test(p) ? n - k * k : k); }
  if ('part' in C) { const on = count(ex.visual, /class="po-tile"/g), all = count(ex.visual, /class="po-tile/g); return val(on / all); }
  fail(g, lv, 'no check for ' + Object.keys(C), ex);
}

let tables = 0;
for (const s of UNIT.steps) for (const b of s.lesson) if (b.svg) { const T = isTable(b.svg); tables += T; for (const w of T ? tableSlips(b.svg, readTable(b.svg)[0].bare) : picSlips(b.svg)) fail('lesson', 0, `${s.title}: ${w}`); }
if (tables !== 4) fail('lesson', 0, `${tables} tables of steps in the lessons`);
for (const w of picSlips((await import('../../powers.js')).artW())) fail('art', 0, w);
run({ GEN, TEST_PLAN, UNIT }, each, { types: ex => Object.keys(ex.check).filter(k => k !== 'given').join('+') + (ex.kind === 'choice' ? '*' : '') });
finish();
