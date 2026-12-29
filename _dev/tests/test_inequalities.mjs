// בדיקה אוטומטית של היחידה "אי־שוויונות". הפתרונות נבדקים בהצבה של הרבה מספרים בשאלה עצמה, בלי להשתמש בחישוב של האתר.
import { GEN, TEST_PLAN, UNIT } from '../../inequalities.js';
import { checkAnswer, parseIneq, Ineq, Q } from '../../exercises.js';
import { N, run, finish, fail, ev, holds, splitRel, letters, mathParts, checkNumbers, checkNumber, checkChoiceList, lastLine, wrongKnown, close } from './lib_check.mjs';

/* ---------- קבוצת הפתרונות של מה שכתוב ---------- */
// מוצאים איפה שני האגפים שווים, ובודקים בנקודה הזו ומשני הצדדים שלה: "110" הוא x קטן או שווה לגבול
function solve(m) {
  const [l, op, r] = splitRel(m), v = letters(l + '+' + r)[0], d = x => ev(l, { [v]: x }) - ev(r, { [v]: x }), k = d(1) - d(0);
  if (close(k, 0)) throw new Error('no letter: ' + m);
  const at = -d(0) / k, test = x => (holds(`${l} ${op} ${r}`, { [v]: x }) ? 1 : 0);
  return { at, key: `${test(at - 0.37)}${test(at)}${test(at + 0.37)}` };
}
const KEY = { '100': '<', '110': '≤', '001': '>', '011': '≥' };
const same = (a, b) => a.key === b.key && close(a.at, b.at);
const opOf = s => KEY[s.key];
const ofIneq = a => solve(`x ${a.op} ${a.v.toMath()}`);
const relIn = str => mathParts(str).filter(m => /[<>≤≥]/.test(m) && /[a-z]/.test(m) && !/^\s*[<>≤≥]\s*$/.test(m));
const words = { 'קטן מ': '<', 'גדול מ': '>', 'קטן או שווה ל': '≤', 'גדול או שווה ל': '≥' };
const wordOp = s => { const m = s.match(/(קטן|גדול)( או שווה)? (מ|ל)־/); return m && words[`${m[1]}${m[2] || ''} ${m[3]}`]; };
const lastNum = s => +mathParts(s).pop();

/* ---------- קריאת הציור עצמו: העיגול, הכיוון והמספרים שמתחת לציר ---------- */
function readPic(svg) {
  const circ = svg.match(/<circle class="nl-circ( open)?" cx="([\d.]+)"/), arr = svg.match(/nl-arrh" d="M([\d.]+)/), labs = [...svg.matchAll(/class="nl-lab[^"]*" x="([\d.]+)"[^>]*>([^<]+)</g)].map(m => [+m[1], +m[2].replace('\u2212', '-')]);
  const [x1, v1] = labs[0], [x2, v2] = labs[labs.length - 1], at = v1 + ((+circ[2] - x1) * (v2 - v1)) / (x2 - x1), up = +arr[1] > +circ[2], aria = svg.match(/aria-label="([^"]+)"/)[1];
  const n = Math.round(at * 2) / 2;
  if (Math.abs(n - at) > 0.04) throw new Error('circle between the ticks: ' + at);
  if (aria.includes('ריק') !== !!circ[1] || aria.includes('ימינה') !== up || !aria.includes(` ב־${n < 0 ? 'מינוס ' + -n : n},`)) throw new Error('description does not fit the picture: ' + aria);
  const [w] = svg.match(/viewBox="0 0 (\d+)/).slice(1).map(Number), room = up ? w - +circ[2] : +circ[2];
  if (room < 40) throw new Error('no room for the line');
  return { at: n, key: up ? (circ[1] ? '001' : '011') : circ[1] ? '100' : '110' };
}

/* ---------- תשובה שהיא אי־שוויון ---------- */
function checkIneqQ(g, lv, ex) {
  const a = ex.answer, own = a.toText(), st = s => checkAnswer(ex, s), want = ex.check.pic ? readPic(ex.visual) : solve(relIn(ex.prompt).pop());
  if (!same(want, ofIneq(a))) fail(g, lv, `answer ${own}, the question says ${opOf(want)} ${want.at}`, ex);
  const v = a.v.toText(), t = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }[a.op];
  for (const s of [own, `x${a.op}${v}`, `x ${a.op} ${v}`, `${v} ${t} x`, `ס ${a.op} ${v}`, own.replace('-', '\u2212'), own.replace('≤', '<=').replace('≥', '>=')]) if (st(s).status !== 'correct') fail(g, lv, `own answer "${s}" -> ${st(s).status} ${st(s).msg || ''}`, ex);
  if (st(`${t} ${v}`).status !== 'wrong' || !st(`${t} ${v}`).msg) fail(g, lv, 'turned sign not explained', ex);
  const weak = { '<': '≤', '>': '≥', '≤': '<', '≥': '>' }[a.op];
  if (st(`${weak} ${v}`).status !== 'wrong' || !st(`${weak} ${v}`).msg) fail(g, lv, 'equality case not explained', ex);
  if (st(`${a.op} ${a.v.add(1).toText()}`).status !== 'wrong') fail(g, lv, 'wrong number accepted', ex);
  if (st('').status !== 'format' || st(v).status !== 'format' || st(`${a.op} `).status !== 'format') fail(g, lv, 'unreadable text not flagged', ex);
  if (Math.abs(a.v.valueOf()) > 100) fail(g, lv, 'huge answer ' + own, ex);
  if (![1, 2, 4, 5].includes(a.v.d)) fail(g, lv, 'awkward fraction ' + own, ex);
  if (ex.hints[0].includes(a.toMath())) fail(g, lv, 'the first hint gives the answer', ex);
  wrongKnown(g, lv, ex, k => k.toText());
  // כל שורה בפתרון אומרת אותו דבר כמו השאלה, והאחרונה היא התשובה
  for (const s of ex.solution) if (s.m && /[a-z]/.test(s.m) && !same(solve(s.m), want)) fail(g, lv, `solution line "${s.m}" changes the solutions`, ex);
  for (const h of ex.hints) for (const m of relIn(h)) if (!same(solve(m), want)) fail(g, lv, `hint line "${m}" changes the solutions`, ex);
  const end = splitRel(lastLine(ex));
  if (!end || end[0] !== 'x' || end[1] !== a.op || !close(ev(end[2]), a.v.valueOf())) fail(g, lv, `solution ends with ${lastLine(ex)} but the answer is ${own}`, ex);
}

/* ---------- תשובה שהיא מספר ---------- */
function checkNum(g, lv, ex) {
  const c = ex.check, v = ex.answer.valueOf();
  checkNumber(g, lv, ex, { whole: true });
  if (c.int) { // המספר השלם הראשון שמתאים
    const s = ex.visual ? readPic(ex.visual) : solve(relIn(ex.prompt)[0]), up = s.key[2] === '1', fit = n => (close(n, s.at) ? s.key[1] === '1' : n > s.at === up);
    if (!fit(v) || fit(v + (up ? -1 : 1))) fail(g, lv, 'not the first whole number', ex);
    if (ex.prompt.includes(up ? 'הכי גדול' : 'הכי קטן')) fail(g, lv, 'asks for the wrong end', ex);
  } else if (c.count) {
    const m = relIn(ex.prompt)[0], list = ex.prompt.match(/המספרים: \$([^$]+)\$/)[1].split(',').map(Number);
    if (list.filter(n => holds(m, { x: n })).length !== v || list.length !== 6) fail(g, lv, 'count', ex);
  } else if (c.val) { // סיפור: המספר השלם האחרון או הראשון שמתאים לאי־השוויון, והמספרים שלו לקוחים מהסיפור
    if (!close(Function(`return (${c.val});`)(), v)) fail(g, lv, `check ${c.val}, answer ${v}`, ex);
    const m = ex.solution.find(s => s.m).m, ok = [...Array(60).keys()].filter(n => n && holds(m, { x: n })), first = Math.min(...ok), last = Math.max(...ok);
    if (first !== v && last !== v) fail(g, lv, `${m} does not lead to ${v}`, ex);
    if (first === 1 && last === 59) fail(g, lv, 'every number fits', ex);
    const given = new Set((ex.prompt.match(/\d+/g) || []).map(Number));
    for (const n of m.match(/\d+/g)) if (!given.has(+n)) fail(g, lv, `${n} is not in the story`, ex);
    if (last === v && first === 1 && /לפחות (צריך|\$|יהיה)|אחרי כמה/.test(ex.prompt.split('?')[0].split('.').pop())) fail(g, lv, 'the story asks for at least', ex);
    if (first === v && last === 59 && /לכל היותר/.test(ex.prompt.split('.').pop())) fail(g, lv, 'the story asks for at most', ex);
    if (v < 2 || v > 18) fail(g, lv, 'answer is not realistic: ' + v, ex);
  } else fail(g, lv, 'number without a check', ex);
}

/* ---------- תשובות לבחירה ---------- */
const PHRASE = [['לא יותר מ־', '≤'], ['לא פחות מ־', '≥'], ['יותר מ־', '>'], ['פחות מ־', '<'], ['נמוכה מ־', '<'], ['לכל היותר', '≤'], ['לפחות', '≥'], ['ומעלה', '≥'], ['כולל', '≤']];
function checkChoice(g, lv, ex) {
  if (!checkChoiceList(g, lv, ex)) return;
  const C = ex.choices, k = ex.correct, c = ex.check || {}, bad = why => fail(g, lv, `${why}: ${ex.choiceSvg ? '' : C.join(' / ')} (${k})`, ex);
  const only = list => list[k] && list.filter(Boolean).length === 1;
  if (c.phrase) {
    const text = ex.prompt.split('\n')[0], op = PHRASE.find(([w]) => text.includes(w))[1], n = +mathParts(text)[0];
    if (!only(C.map(s => same(solve(s), solve(`x ${op} ${n}`))))) bad('phrase');
  } else if (c.is) {
    const want = c.pic ? readPic(ex.visual) : c.words ? solve(relIn(ex.prompt)[0]) : solve(`x ${wordOp(ex.prompt)} ${lastNum(ex.prompt)}`);
    if (!only(C.map(s => same(c.words ? solve(`x ${wordOp(s)} ${lastNum(s)}`) : solve(s), want)))) bad('is');
  } else if (c.cmp) {
    const [l, r] = mathParts(ex.prompt)[0].split('?'), [a, b] = [ev(l), ev(r)];
    if (C[k] !== (close(a, b) ? '=' : a < b ? '<' : '>')) bad('cmp');
  } else if (c.sol) {
    const m = relIn(ex.prompt)[0];
    if (!only(C.map(s => holds(m, { x: +s })))) bad('sol');
  } else if (c.edge) {
    const m = relIn(ex.prompt)[0], [n] = c.edge, [l, , r] = splitRel(m);
    if (!close(ev(l, { x: n }), ev(r)) || !ex.prompt.includes(`מציבים $${n}$`)) bad('not the edge');
    if (holds(m, { x: n }) !== C[k].startsWith('כן')) bad('edge');
  } else if (c.pics) {
    const want = solve(relIn(ex.prompt).pop());
    if (!only(C.map(s => same(readPic(s), want)))) bad('pics');
    for (const s of ex.solution) if (s.svg && !same(readPic(s.svg), want)) bad('picture in the solution');
  } else if (c.inPic) {
    const s = readPic(ex.visual);
    if (!only(C.map(Number).map(n => (close(n, s.at) ? s.key[1] : n > s.at ? s.key[2] : s.key[0]) === '1'))) bad('inPic');
  } else if (c.follows) {
    const want = solve(relIn(ex.prompt)[0]);
    if (!only(C.map(s => same(solve(s), want)))) bad('follows');
  } else if (c.trueLine) {
    if (!only(C.map(s => holds(s, {})))) bad('trueLine');
  } else if (c.flips) {
    if (!only(C.map(s => { const l = splitRel(s)[0]; return ev(l, { x: 1 }) < ev(l, { x: 0 }); }))) bad('flips');
  } else if (c.mistake) {
    const [q, shown] = relIn(ex.prompt), right = same(solve(q), solve(shown));
    if (right !== /^אין טעות/.test(C[k]) || (!right && !/לא הפכ|לא הפך/.test(C[k])) || C.filter(s => /^אין טעות/.test(s)).length !== 1) bad('mistake');
    if (!right && solve(q).key === solve(shown).key) bad('the shown mistake is not about the sign');
  } else if (c.sameAs) {
    const [a, b, op, d] = c.sameAs, want = solve(`${b} + ${a < 0 ? `(${a})` : a}x ${op} ${d}`);
    if (!only(C.map(s => same(solve(s), want)))) bad('sameAs');
    const given = new Set((ex.prompt.match(/\d+/g) || []).map(Number));
    for (const n of C[k].match(/\d+/g)) if (!given.has(+n)) bad(`${n} is not in the story`);
  } else bad('choice without a check');
  // שורות עם x בפתרון של שאלה שפותרים
  if (c.solve) { const want = solve(relIn(ex.prompt).pop()); for (const s of ex.solution) if (s.m && !same(solve(s.m), want)) bad(`solution line "${s.m}" changes the solutions`); }
}

const sum = { table: 0 };
function checkTable(g, lv, ex) { // הטבלה של ההצבות
  for (const s of ex.solution) if (s.table) {
    sum.table++;
    const m = relIn(ex.prompt)[0], [l] = splitRel(m);
    for (const [n, calc, ok] of s.table.rows) {
      const x = +mathParts(n)[0], v = ev(l, { x });
      if (!close(ev(mathParts(calc)[0].split('=').pop()), v)) fail(g, lv, 'wrong value in the table: ' + calc, ex);
      if (holds(m, { x }) !== ok.startsWith('כן')) fail(g, lv, `wrong mark in the table: ${n} ${ok}`, ex);
    }
  }
}

run({ GEN, TEST_PLAN, UNIT }, (g, lv, ex) => {
  checkNumbers(g, lv, ex);
  checkTable(g, lv, ex);
  if (ex.kind === 'choice') checkChoice(g, lv, ex); else if (ex.ineq) checkIneqQ(g, lv, ex); else checkNum(g, lv, ex);
}, { types: ex => (ex.kind === 'choice' ? (ex.choiceSvg ? 'pictures' : 'choice') : ex.ineq ? 'ineq' : 'number') });

/* ---------- קריאה של אי־שוויון שילדים מקלידים ---------- */
let bad = 0;
const T = { 'x > 3': '> 3', '> 3': '> 3', '3 < x': '> 3', 'x>=3': '≥ 3', '=>3': '≥ 3', 'x<=-2': '≤ -2', 'X ≤ 2.5': '≤ 5/2', 'ס < -2': '< -2', '< 5/2': '< 5/2', '≥ 2 1/2': '≥ 5/2', '> 1,5': '> 3/2', '-3 ≥ x': '≤ -3', '3': 'sign', '': 'empty', '>': 'number', '3 < x < 5': 'bad', 'x > y': 'bad', '5 >': 'bad', 'x = 3': 'sign', 'שלוש': 'sign' };
for (const [s, want] of Object.entries(T)) { const r = parseIneq(s), got = r.ok ? r.value.toText() : r.reason; if (got !== want) { bad++; console.log(`FAIL reading "${s}" -> ${got}, expected ${want}`); } }
for (const [op, v, n, want] of [['>', 3, 3, false], ['≥', 3, 3, true], ['<', -2, -3, true], ['≤', new Q(5, 2), 3, false]]) if (new Ineq(op, v).has(n) !== want) { bad++; console.log('FAIL has', op, v, n); }
if (N >= 200 && !process.argv[3] && !sum.table) { bad++; console.log('FAIL no tables were checked'); }
finish(bad);
