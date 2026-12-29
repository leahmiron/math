// בדיקת היחידה "נתונים וממוצע" (data.js): התשובה של כל שאלה מחושבת כאן בנפרד, רק לפי מה שהילד רואה: השאלה, הטבלה והציור.
import { GEN, TEST_PLAN, UNIT } from '../../data.js';
import { fail, close, ev, holds, mathParts, checkNumbers, checkNumber, checkBoxesQ, checkChoiceList, readLines, run, finish } from './lib_check.mjs';

const sum = l => l.reduce((a, b) => a + b, 0), avg = l => sum(l) / l.length, up = l => [...l].sort((a, b) => a - b), span = l => Math.max(...l) - Math.min(...l), same = (a, b) => a.length === b.length && a.every((v, i) => close(v, b[i]));
const med = l => { const s = up(l), n = s.length; return (s[Math.floor((n - 1) / 2)] + s[Math.ceil((n - 1) / 2)]) / 2; };
const plain = s => String(s).replace(/<[^>]*>/g, '').replace(/\u2212/g, '-').trim();
const WORD = { אף: 0, אחד: 1, אחת: 1, שני: 2, שתי: 2, פעמיים: 2, שלושה: 3, שלוש: 3, שלושת: 3, ארבעה: 4, ארבע: 4, ארבעת: 4, חמישה: 5, חמש: 5, חמשת: 5, שישה: 6, שש: 6, ששת: 6, שבעה: 7, שבע: 7 };
const RE = new RegExp(`-?\\d+(?:\\.\\d+)?|(?<![א-ת])[ובלמ]?(${Object.keys(WORD).sort((a, b) => b.length - a.length).join('|')})(?![א-ת])`, 'g');
// כל המספרים בטקסט, לפי הסדר, גם כשהם כתובים במילים
const nums = s => [...String(s).replace(/\u2212/g, '-').replace(/כל אח[דת]/g, '').matchAll(RE)].map(m => (m[1] ? WORD[m[1]] : +m[0]));
const digits = s => (plain(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const lists = s => mathParts(s).filter(m => /,/.test(m)).map(m => m.split(',').map(Number));
const ORD = { השלישי: 3, הרביעי: 4, החמישי: 5, השישי: 6 };

/* ---------- טבלאות ורשימות ---------- */
const rows = html => [...html.matchAll(/<tr([^>]*)>(.*?)<\/tr>/g)].map(r => [...r[2].matchAll(/<t[hd]([^>]*)>(.*?)<\/t[hd]>/g)].map(c => ({ s: plain(c[2]), on: /class="on"/.test(c[1] + r[1]) })));
const val = s => (s === '?' ? s : +s);
// טבלת שכיחויות: v הנתונים, f השכיחויות, on העמודות המודגשות
const readT = html => { const [a, b, c] = rows(html); return { v: a.slice(1).map(q => +q.s), f: b.slice(1).map(q => val(q.s)), p: c && c.slice(1).map(q => +q.s), on: b.slice(1).map((q, i) => (q.on ? i : -1)).filter(i => i >= 0), rowOn: a.slice(1).map((q, i) => (q.on ? i : -1)).filter(i => i >= 0) }; };
const readTall = html => rows(html).slice(1).map(r => ({ cat: r[0].s, v: r[1].s === '?' ? '?' : parseFloat(r[1].s), on: r[1].on }));
const readList = html => [...html.matchAll(/<span( class="on")?>(.*?)<\/span>/g)].map(m => ({ v: +plain(m[2]), on: !!m[1] }));
const all = T => T.v.flatMap((x, i) => Array(T.f[i]).fill(x));
const modes = T => { const m = Math.max(...T.f); return T.v.filter((_, i) => T.f[i] === m); };

/* ---------- ציורים ---------- */
const at = (s, k) => { const m = s.match(new RegExp(`(?:^|\\s)${k}="(-?[\\d.]+)"`)); return m ? +m[1] : NaN; };
const texts = svg => [...svg.matchAll(/<text class="([^"]*)" x="([-\d.]+)" y="([-\d.]+)" text-anchor="(\w+)">(.*?)<\/text>/g)].map(m => ({ cls: m[1], x: +m[2], y: +m[3], end: m[4] === 'end', s: plain(m[5]) }));
const rects = (svg, cls) => [...svg.matchAll(new RegExp(`<rect class="(${cls}[^"]*)"([^>]*)/>`, 'g'))].map(m => ({ cls: m[1], x: at(m[2], 'x'), y: at(m[2], 'y'), w: at(m[2], 'width'), h: at(m[2], 'height') }));
// דיאגרמת עמודות: הגובה של כל עמודה, לפי המספרים שבצד
function readBars(svg) {
  const T = texts(svg), ax = T.filter(t => t.end).map(t => [t.y - 5, +t.s]).sort((a, b) => a[1] - b[1]), [a, b] = [ax[0], ax[ax.length - 1]], f = y => a[1] + ((y - a[0]) * (b[1] - a[1])) / (b[0] - a[0]), step = ax[1][1] - ax[0][1];
  if (ax.length < 3 || ax.some(([y, v], i) => Math.abs(f(y) - v) > step / 20 || !close(v, ax[0][1] + i * step))) throw new Error('the numbers of the axis are not evenly spaced');
  const half = v => { const r = Math.round(v * 2) / 2; if (Math.abs(r - v) > step / 20) throw new Error(`a bar with the height ${v}`); return r; };
  const B = rects(svg, 'da-bar').map(r => ({ v: half(f(r.y)), foot: f(r.y + r.h), x: r.x + r.w / 2, top: r.y, on: / on/.test(r.cls) }));
  if (B.some(q => Math.abs(q.foot - a[1]) > step / 20)) throw new Error('a bar that does not start at the bottom');
  const names = T.filter(t => !t.end && t.y > a[0] + 10 && t.y < a[0] + 30); if (names.length !== B.length) throw new Error('bars without names');
  B.forEach(q => { q.cat = names.reduce((s, t) => (Math.abs(t.x - q.x) < Math.abs(s.x - q.x) ? t : s)).s; });
  const guide = svg.match(/<line class="da-line"([^>]*)\/>/), tops = T.filter(t => !t.end && t.y < a[0] - 4 && /^-?[\d.]+$/.test(t.s));
  for (const t of tops) { const q = B.find(p => Math.abs(p.x - t.x) < 2); if (!q || !close(q.v, +t.s)) throw new Error(`the number ${t.s} is above another bar`); }
  if (guide && !B.some(q => Math.abs(q.top - at(guide[1], 'y1')) < 0.2)) throw new Error('the dashed line is not at the top of a bar');
  if (B.some(q => q.v > b[1] + 1e-9)) throw new Error('a bar that is higher than the axis');
  return { bars: B, from: a[1], step, by: n => B.find(q => q.cat === n).v, T: { v: B.map(q => +q.cat), f: B.map(q => q.v) } };
}
// דיאגרמת עיגול: האחוז של כל חלק לפי הזווית שלו, והשם שכתוב לידו
function readPie(svg) {
  const TAU = 2 * Math.PI, ang = (x, y, cx, cy) => (Math.atan2(y - cy, x - cx) + Math.PI / 2 + TAU) % TAU, T = texts(svg);
  let c; const P = [...svg.matchAll(/<path class="da-pie (p\d)( dim)?" d="M([\d.]+),([\d.]+) L([\d.]+),([\d.]+) A[\d.]+,[\d.]+ 0 (\d) 1 ([\d.]+),([\d.]+) Z"\/>/g)].map(m => {
    const [cx, cy, x1, y1, big, x2, y2] = m.slice(3).map(Number); c = [cx, cy];
    const a = ang(x1, y1, cx, cy), b = ang(x2, y2, cx, cy), w = (b - a + TAU) % TAU || TAU; if ((w > Math.PI + 0.01) !== !!big && Math.abs(w - Math.PI) > 0.01) throw new Error('a broken slice');
    return { a, w, mid: (a + w / 2) % TAU, p: Math.round((w / TAU) * 1000) / 10, dim: !!m[2] };
  });
  const near = t => { const g = ang(t.x, t.y - 5, ...c); return P.reduce((s, q) => (Math.min(Math.abs(q.mid - g), TAU - Math.abs(q.mid - g)) < Math.min(Math.abs(s.mid - g), TAU - Math.abs(s.mid - g)) ? q : s)); };
  if (Math.abs(sum(P.map(q => q.p)) - 100) > 0.5 && P.length > 1) throw new Error('the slices are not a whole circle');
  for (const t of T) { const q = near(t), k = /da-n in/.test(t.cls) ? 'n' : 'cat'; if (q[k] != null) throw new Error('two labels for one slice'); q[k] = t.s; }
  for (const q of P) if (q.n && q.n !== '?' && Math.abs(parseFloat(q.n) - q.p) > 0.6) throw new Error(`a slice of ${q.p}% with the number ${q.n}`);
  if (P.length > 1 && P.some(q => !q.cat)) throw new Error('a slice without a name');
  return { P, by: n => P.find(q => q.cat === n), pct: n => +parseFloat(P.find(q => q.cat === n).n) };
}
// ערימות: כמה קוביות יש לכל ילד. '?' הוא מספר לא ידוע. line: באיזה גובה הקו המקווקו
function readTowers(svg) {
  const C = rects(svg, 'da-cube'), xs = [...new Set(C.map(r => r.x))].sort((a, b) => a - b), T = texts(svg), u = Math.min(...C.map(r => r.h)), base = Math.max(...C.map(r => r.y + r.h)), l = svg.match(/<line class="da-line"([^>]*)\/>/);
  return { line: l && Math.round((base - at(l[1], 'y1')) / u), piles: xs.map(x => { const q = C.filter(r => r.x === x), c = x + 18, near = T.filter(t => Math.abs(t.x - c) < 3); return { name: near.find(t => /[א-ת]/.test(t.s))?.s, v: near.some(t => t.s === '?') ? '?' : q.filter(r => !/ off/.test(r.cls)).length, was: q.filter(r => !/ alt/.test(r.cls)).length }; }) };
}
const readCards = svg => { const R = rects(svg, 'da-card'), T = texts(svg).filter(t => t.cls === 'da-n'); return R.map((r, i) => ({ v: val(T[i].s), on: / on/.test(r.cls) })); };
// מה שמצויר בפתרון ובהסבר נכון בפני עצמו
export function picSlips(svg) {
  const out = [];
  if (/class="da-bar/.test(svg)) readBars(svg);
  if (/class="da-pie/.test(svg) && !/class="da-rest/.test(svg)) readPie(svg);
  if (/class="da-card/.test(svg) && /החציון|class="da-brace/.test(svg)) {
    const C = readCards(svg), l = C.map(q => q.v), n = texts(svg).filter(t => t.cls === 'da-n m').map(t => +t.s), k = C.findIndex(q => q.on), r = C.length - 1 - C.map(q => q.on).lastIndexOf(true);
    if (!same(up(l), l) || !close(avg(C.filter(q => q.on).map(q => q.v)), med(l))) out.push(`a wrong median in ${l}`);
    if (n.length && n.join() !== [k, r].join()) out.push(`the numbers under the cards are ${n}`);
  }
  if (/class="tbl fq"/.test(svg)) { const T = readT(svg); if (T.p && T.p.some((v, i) => v !== T.v[i] * T.f[i])) out.push('a wrong product in the table'); }
  if (/class="da-cube[^"]*(alt|pale)/.test(svg) && !/class="da-ax/.test(svg)) { const [n, k] = nums(svg.match(/aria-label="([^"]*)"/)[1]), R = rects(svg, 'da-cube'); if (R.length !== n || R.filter(r => / alt/.test(r.cls)).length !== k) out.push('a wrong number of squares'); }
  if (/class="da-cube/.test(svg) && /class="da-ax/.test(svg)) { const T = readTowers(svg); if (/ off"/.test(svg) && !T.piles.some(q => q.v === '?') && (new Set(T.piles.map(q => q.v)).size > 1 || sum(T.piles.map(q => q.v)) !== sum(T.piles.map(q => q.was)))) out.push('cubes were lost on the way'); }
  if (/class="da-end/.test(svg)) { // הממוצע הישן, הנתון החדש והממוצע החדש: כל אחד במקום שכתוב לידו
    const T = texts(svg), ax = T.filter(t => t.cls === 'da-n m'), f = x => +ax[0].s + ((x - ax[0].x) * (ax[1].s - ax[0].s)) / (ax[1].x - ax[0].x), at = [...svg.matchAll(/<circle class="da-end" cx="([\d.]+)"/g), svg.match(/<path class="da-tip" d="M([\d.]+),/)].map(m => f(+m[1])), said = T.filter(t => /[א-ת]/.test(t.s)).map(t => nums(t.s)[0]);
    if (at.length !== 3 || !same(at.map(Math.round), said) || !same(said, nums(svg.match(/aria-label="([^"]*)"/)[1])) || said[2] <= Math.min(said[0], said[1]) || said[2] >= Math.max(said[0], said[1])) out.push(`the averages are drawn at ${at.map(Math.round)}, and the words say ${said}`);
  }
  if (/class="da-dot/.test(svg)) { // הנתונים על הציר, הממוצע והחציון
    const T = texts(svg), ax = T.filter(t => t.cls === 'da-n m'), f = x => +ax[0].s + ((x - ax[0].x) * (ax[1].s - ax[0].s)) / (ax[1].x - ax[0].x), l = [...svg.matchAll(/<circle class="da-dot" cx="([\d.]+)"/g)].map(m => f(+m[1])), tip = c => { const m = svg.match(new RegExp(`<path class="da-tip${c}" d="M([\\d.]+),`)); return m && f(+m[1]); }, w = span(l) / 100;
    if (!same(up(l).map(Math.round), up(digits(svg.match(/aria-label="([^"]*)"/)[1])))) out.push('dots in other places');
    const br = svg.match(/<path class="da-brace" d="M([\d.]+),\d+ v7 H([\d.]+)/), rg = T.find(t => /הטווח/.test(t.s)); if (br && (Math.abs(f(+br[1]) - Math.min(...l)) > w || Math.abs(f(+br[2]) - Math.max(...l)) > w || nums(rg.s)[0] !== Math.round(span(l)))) out.push('the range is drawn in another place');
    if (tip(' alt') != null && Math.abs(tip(' alt') - avg(l)) > w) out.push('the average is drawn in another place'); if (tip('') != null && Math.abs(tip('') - med(l)) > w) out.push('the median is drawn in another place');
  }
  return out;
}

/* ---------- מה שואלים על טבלה או על דיאגרמה ---------- */
const last = p => p.replace(/\n/g, ' ').split(/(?<=[.?!]) /).filter(s => /\?/.test(s)).pop();
function part(p) { // "יותר מ", "לפחות", "בין"…: אילו נתונים נכנסים
  const q = last(p), n = nums(q);
  if (/בין/.test(q)) return x => x >= n[0] && x <= n[1];
  if (/לפחות|(?<![א-ת])או יותר|ומעלה/.test(q)) return x => x >= n[0];
  if (/(יותר|גבוה|גדולים) מ/.test(q)) return x => x > n[0];
  if (/(פחות|נמוך|צעירים) מ/.test(q)) return x => x < n[0];
  return x => x === n[0];
}
const partOf = (T, ok) => sum(T.f.filter((_, i) => ok(T.v[i])));
const cat = p => [...p.matchAll(/בחרו? ב([א-ת]+)|(?<![א-ת])ב([א-ת]+) בחרו?(?![א-ת])/g)].map(m => m[1] || m[2]); // "בחרו בכלב"
const right = ex => ex.choices[ex.correct];

function each(g, lv, ex) {
  const C = Object.keys(ex.check)[0], p = ex.prompt, n = nums(p), L = lists(p), V = ex.visual || '', T = /class="tbl fq"/.test(V) ? readT(V) : null, qs = `${last(p) || ''}`;
  checkNumbers(g, lv, ex);
  for (const s of [ex.visual, ...ex.solution.map(q => q.svg)]) if (s) for (const w of picSlips(s)) fail(g, lv, w, ex);
  const val = (v, max = 2000) => { if (!close(ex.answer.valueOf(), v)) fail(g, lv, `answer ${ex.answer.toText()}, expected ${v}`, ex); checkNumber(g, lv, ex, { max }); if (!ex.answer.isInt() && !ex.dot && !/"frac"/.test(JSON.stringify(ex.want || ''))) fail(g, lv, 'a number that is not whole, without a dot key', ex); if (ex.dot && !ex.answer.isInt() && +ex.answerText !== ex.answer.valueOf()) fail(g, lv, 'the box shows a fraction', ex); };
  const only = f => { const ok = ex.choices.map(f); if (checkChoiceList(g, lv, ex, { min: 2 }) && (ok.filter(Boolean).length !== 1 || !ok[ex.correct])) fail(g, lv, `choices that fit: ${ok.map((k, i) => (k ? i + 1 : '')).join(' ')}, marked ${ex.correct + 1}`, ex); };
  const says = re => only(c => re.test(c)), move = d => (d > 0 ? /יעל/ : d < 0 ? /ירד/ : /לא ישתנ/);
  switch (C) {
    /* שלב 1 */
    case 'mean': { const l = L[0]; if (ex.kind === 'choice') { only(c => close(+c, avg(l))); if (ex.choices.some((c, i) => i !== ex.correct && +c >= Math.min(...l) && +c <= Math.max(...l))) fail(g, lv, 'a wrong choice inside the range', ex); return; } return val(avg(l)); }
    case 'towers': {
      const R = readTowers(V), k = R.piles.findIndex(q => q.v === '?'); if (R.piles.some(q => !q.name)) fail(g, lv, 'a pile without a name', ex);
      if (k < 0) return val(avg(R.piles.map(q => q.v)));
      if (R.line !== n[0] || !qs.includes(`ל${R.piles[k].name}?`)) fail(g, lv, 'the question is about something else', ex);
      return val(R.line * R.piles.length - sum(R.piles.filter((_, i) => i !== k).map(q => q.v)));
    }
    case 'total': return val(n[0] * n[1]);
    case 'who': { const [a, b] = [n[0] / n[1], n[2] / n[3]], N = [...p.matchAll(/(?:^|\. )([א-ת]+) קלעה? /g)].map(m => m[1]); if (N.join() !== ex.choices.slice(0, 2).map(c => c.slice(1)).join()) fail(g, lv, 'the names are not in order', ex); return only(c => c === (close(a, b) ? 'הממוצעים שלהם שווים' : `ל${N[a > b ? 0 : 1]}`)); }
    case 'slip': {
      const l = L[0], R = readLines(V), d = +R[1].split(' : ')[1].split(' = ')[0], s = R[0].split(' = '); if (s[0] !== l.join(' + ') || !R.every(r => holds(r, {})) || +s[1] !== sum(l)) fail(g, lv, 'the lines do not fit the list', ex);
      const zero = l.includes(0); return only(c => (d === l.length ? /^אין טעות/ : d === l.length - 1 && zero ? /לא ספרה? את \$0\$/ : new RegExp(`חילקה? ב־\\$${d}\\$, אבל`)).test(c));
    }
    /* שלב 2 */
    case 'move': { const [m, x] = digits(p); return says(move(x - m)); }
    case 'add': { const N = n.filter((_, i) => !(/בשני המבחנים הבאים/.test(p) && i === 2)), [k, m, ...x] = N.slice(0, /בשני המבחנים/.test(p) ? 4 : 3); return val((k * m + sum(x)) / (k + x.length)); }
    case 'all': { const [k, m, d] = n.filter(v => v !== 1 || !/מבחן אחד/.test(p)), one = /מבחן אחד/.test(p), e = /הורידה/.test(p) ? -1 : 1; return val(m + (e * d) / (one ? k : 1)); }
    case 'stay': return val(digits(p)[0]);
    case 'leave': return val((n[0] * n[1] - n[2]) / (n[0] - 1));
    case 'groups': { const q = /שתי קבוצות/.test(p) ? n.slice(1) : n; return val((q[0] * q[1] + q[2] * q[3]) / (q[0] + q[2])); }
    case 'slipAdd': {
      const [k, m] = n, x = digits(p)[1], R = readLines(V), s = +R[R.length - 2].split(' = ')[1], d = +R[R.length - 1].split(' : ')[1].split(' = ')[0]; if (!R.every(r => holds(r, {}))) fail(g, lv, 'a false line', ex);
      return only(c => (s === m + x ? new RegExp(`לספור אותו \\$${k}\\$ פעמים`) : s !== k * m + x ? /הסכום לא נכון/ : d === k + 1 ? /^אין טעות/ : new RegExp(`לחלק ב־\\$${k + 1}\\$, כי`)).test(c));
    }
    /* שלב 3 */
    case 'miss': { const l = L[0] || digits(p).slice(1, 3), m = L[0] && /ציונים של/.test(p) ? digits(p).pop() : digits(p)[0], k = l.length + 1; if (/ציונים של/.test(p) ? ORD[p.match(/במבחן ([א-ת]+)/)[1]] !== k : n[0] !== k) fail(g, lv, 'the count does not fit the list', ex); return val(k * m - sum(l)); }
    case 'reach': { const [m, w] = digits(p), k = n[0]; if (ORD[p.match(/המבחן ([א-ת]+)|במבחן ([א-ת]+)/).slice(1).find(Boolean)] !== k + 1) fail(g, lv, 'another exam', ex); return val((k + 1) * w - k * m, 100); }
    case 'eq': { const [k, m] = n, w = digits(p)[1], x = (k + 1) * w - k * m; return only(c => holds(c, { x }) && !holds(c, { x: x + 1 }) && new RegExp(`/${k + 1}\\}`).test(c) && c.includes(`${k} * ${m} + x`)); }
    case 'can': { const l = L[0], w = digits(p).pop(), x = 4 * w - sum(l); return only(c => (x > 100 ? /^לא/ : new RegExp(`^כן.* \\$${x}\\$\\.$`)).test(c)); }
    case 'many': return val(n[0] / n[1]);
    case 'twins': { const [m, a, b] = digits(p); return val((4 * m - a - b) / 2); }
    /* שלב 4 */
    case 'fill': { const l = readList(V).map(q => q.v), H = ex.boxes.head.slice(1).map(h => +plain(h).replace(/\$/g, '')); if (l.some(v => !H.includes(v))) fail(g, lv, 'a number without a column', ex); return checkBoxesQ(g, lv, ex, H.map(h => l.filter(v => v === h).length)); }
    case 'count': { const x = digits(p).pop(), l = readList(V); const S = readList(ex.solution.find(q => q.svg).svg); if (S.some(q => q.on !== (q.v === x)) || S.map(q => q.v).join() !== l.map(q => q.v).join()) fail(g, lv, 'other numbers are marked in the solution', ex); return val(l.filter(q => q.v === x).length); }
    case 'read': case 'part': case 'btw': { const ok = part(p), S = ex.solution.find(q => q.svg), on = readT(S.svg).on; if (on.join() !== T.v.map((x, i) => (ok(x) ? i : -1)).filter(i => i >= 0).join()) fail(g, lv, 'other columns are marked in the solution', ex); return val(partOf(T, ok)); }
    case 'allT': return val(sum(T.f));
    case 'lost': case 'lost2': { const q = T.f.filter(v => v === '?').length, S = digits(p)[0]; if (q !== (C === 'lost' ? 1 : 2) || T.on.some(i => T.f[i] !== '?')) fail(g, lv, 'the missing cell is not marked', ex); return val((S - sum(T.f.filter(v => v !== '?'))) / q); }
    case 'means': { const i = T.on[0]; if (T.on.length !== 1 || digits(p)[0] !== T.f[i]) fail(g, lv, 'another cell is marked', ex); return only(c => { const [f, v] = nums(c); return f === T.f[i] && v === T.v[i]; }); }
    case 'fit': return only(c => c === all(T).join(', '));
    /* שלב 5 */
    case 'prods': { const v = ex.boxes.head.slice(1).map(h => digits(h)[0]), f = ex.boxes.rows[0].slice(1).map(h => digits(h)[0]); return checkBoxesQ(g, lv, ex, v.map((x, i) => x * f[i])); }
    case 'sumT': return val(sum(all(T)));
    case 'meanT': return val(avg(all(T)));
    case 'exprT': return only(c => close(ev(c), avg(all(T))) && c.includes(T.v.map((x, i) => `${x} * ${T.f[i]}`).join(' + ')));
    case 'slipT': {
      const [a, b] = readLines(V), s = +a.split(' = ')[1], d = +b.split(' : ')[1].split(' = ')[0], N = all(T).length; if (![a, b].every(r => holds(r, {})) || +b.split(' : ')[0] !== s) fail(g, lv, 'a false line', ex);
      return only(c => (s === sum(T.v) ? /כל נתון רק פעם אחת/ : s !== sum(all(T)) ? /טעות בחיבור/ : d === N ? /^אין טעות/ : new RegExp(`במספר העמודות, \\$${T.v.length}\\$, ולא בסכום השכיחויות, \\$${N}\\$`)).test(c));
    }
    case 'lostMean': { const S = digits(p)[0], f = T.f.map(v => (v === '?' ? S - sum(T.f.filter(q => q !== '?')) : v)); return val(avg(all({ v: T.v, f }))); }
    /* שלב 6 */
    case 'mode': { const l = T ? null : readList(V).map(q => q.v), Q = T || { v: [...new Set(l)], f: [...new Set(l)].map(x => l.filter(v => v === x).length) }, M = modes(Q); if (M.length !== 1) fail(g, lv, 'more than one mode', ex); return val(M[0]); }
    case 'modeWord': { const R = readTall(V), m = Math.max(...R.map(q => q.v)); return only(c => c === R.filter(q => q.v === m).map(q => q.cat).join()); }
    case 'modes': { const M = modes(T); return only(c => !/אין/.test(c) && digits(c).join() === M.join() && /^רק/.test(c) === (M.length === 1)); }
    case 'range': return val(span(L[0]));
    case 'rangeT': return val(span(T.v.filter((_, i) => T.f[i] > 0)));
    case 'edge': { const [r, x] = digits(p), hi = /(הגבוהה?) ביותר\?/.test(p); if (hi !== /(הנמוך|הנמוכה) ביותר ה/.test(p)) fail(g, lv, 'the question asks what is already known', ex); return val(hi ? x + r : x - r); }
    case 'spread': { const [a, b] = L; if (!close(avg(a), avg(b))) fail(g, lv, 'the averages are not equal', ex); const N = [...p.matchAll(/\n([א-ת]+) קלעה? /g)].map(m => m[1]); return only(c => c === `של ${N[span(a) < span(b) ? 0 : 1]}`); }
    /* שלב 7 */
    case 'median': return val(med(L[0]));
    case 'push': { const l = L[0], [from, to] = digits(p.split('\n')[1]), m = l.map(v => (v === from ? to : v)), k = (a, b) => (close(a, b) ? 0 : Math.sign(b - a)), A = k(avg(l), avg(m)), B = k(med(l), med(m)), W = { 1: 'יעלה', '-1': 'ירד', 0: 'לא ישתנה' }; if (!same(up(m), m) || (/הגדול/.test(p) ? Math.max(...l) : Math.min(...l)) !== from) fail(g, lv, 'another number was changed', ex); return only(c => new RegExp(`הממוצע ${W[A]}`).test(c) && new RegExp(`החציון ${W[B]}`).test(c)); }
    case 'place': return val((n[0] + 1) / 2);
    case 'medT': return val(med(all(T)));
    case 'slipMed': { const Q = readCards(V), l = Q.map(q => q.v), on = Q.filter(q => q.on).map(q => q.v), sorted = same(up(l), l); return only(c => (!sorted ? /לא סידרה? את המספרים/ : l.length % 2 ? (close(on[0], med(l)) ? /^אין טעות/ : /x/) : /שני מספרים באמצע/).test(c)); }
    case 'lostMed': { const l = readCards(V).map(q => q.v), m = digits(p).pop(), k = l.indexOf('?'), i = l.length / 2 - 1, o = l[k === i ? i + 1 : i], x = 2 * m - o; if (![i, i + 1].includes(k) || !same(up(l.map(v => (v === '?' ? x : v))), l.map(v => (v === '?' ? x : v)))) fail(g, lv, 'the missing card is in another place', ex); return val(x); }
    /* שלב 8 */
    case 'bar': return val(readBars(V).by(cat(qs)[0]));
    case 'top': { const B = readBars(V).bars, m = (/הרבה/.test(qs) ? Math.max : Math.min)(...B.map(q => q.v)); return only(c => B.some(q => q.cat === c && q.v === m)); }
    case 'diff': { const B = readBars(V), [a, b] = qs.match(/בחרו ב([א-ת]+) מאשר ב([א-ת]+)\?/).slice(1); return val(B.by(a) - B.by(b)); }
    case 'barAll': return val(sum(readBars(V).bars.map(q => q.v)));
    case 'toTable': { const B = readBars(V), H = ex.boxes.head.slice(1).map(h => plain(h).replace(/\$/g, '')); return checkBoxesQ(g, lv, ex, H.map(h => B.by(h))); }
    case 'chartPick': return only(c => { const B = readBars(c).T; return same(B.v, T.v) && same(B.f, T.f); });
    case 'barPart': return val(partOf(readBars(V).T, part(p)));
    case 'barMean': return val(avg(all(readBars(V).T)));
    case 'barMode': { const M = modes(readBars(V).T); if (M.length !== 1) fail(g, lv, 'more than one mode', ex); return val(M[0]); }
    /* שלב 9 */
    case 'rel': return val(n[1] / n[0]);
    case 'relT': { const N = sum(T.f); return val(partOf(T, part(p)) / N); }
    case 'relPct': return val((100 * n[1]) / n[0]);
    case 'relMissing': { const R = readTall(V); if (R.some(q => q.on !== (q.v === '?'))) fail(g, lv, 'the missing row is not marked', ex); return val(100 - sum(R.filter(q => q.v !== '?').map(q => q.v))); }
    case 'relBack': return val((n[0] * n[1]) / 100);
    case 'relCmp': { const [a, b] = [...p.matchAll(/יש \$(\d+)\$ תלמידים, ו־\$(\d+)\$ מהם/g)].map(m => m[2] / m[1]); return only(c => (close(a, b) ? /שווה/ : a > b ? /א׳/ : /ב׳/).test(c)); }
    case 'relFill': { const N = n[0], f = ex.boxes.rows.map(r => digits(r[1])[0]); if (sum(f) !== N) fail(g, lv, 'the table does not add up', ex); return checkBoxesQ(g, lv, ex, f.map(v => (100 * v) / N)); }
    /* שלב 10 */
    case 'pieMost': { const P = readPie(V).P, s = up(P.map(q => q.p)), big = /הרבה/.test(qs), m = big ? s[s.length - 1] : s[0]; if (Math.abs(m - (big ? s[s.length - 2] : s[1])) < 9) fail(g, lv, 'two slices that look the same', ex); return only(c => P.some(q => q.cat === c && q.p === m)); }
    case 'pieSee': { const q = readPie(V), x = q.by(cat(p)[0]).p; if (![25, 50].includes(Math.round(x)) || q.P.some(r => r.n)) fail(g, lv, 'the slice is not a half or a quarter', ex); return val(Math.round(x)); }
    case 'pieMiss': { const q = readPie(V), x = q.by(cat(p)[0]); if (x.n !== '?') fail(g, lv, 'another slice is hidden', ex); const a = 100 - sum(q.P.filter(r => r.n !== '?').map(r => parseFloat(r.n))); if (Math.abs(a - x.p) > 0.6) fail(g, lv, 'the slice has another size', ex); return val(a); }
    case 'pieCount': return val((n[0] * readPie(V).pct(cat(qs)[0])) / 100);
    case 'pieMake': { const R = readTall(V), k = R.find(q => q.cat === p.match(/לתשובה "([א-ת]+)"/)[1]); if (!k.on) fail(g, lv, 'another row is marked', ex); return val((100 * k.v) / sum(R.map(q => q.v))); }
    case 'pieMatch': { const R = readTall(V), N = sum(R.map(q => q.v)); return only(c => { const P = readPie(c); return R.every(q => Math.abs(P.by(q.cat).p - (100 * q.v) / N) < 0.6); }); }
    case 'pieWhole': return val((n[0] * 100) / readPie(V).pct(cat(p)[0]));
    case 'pieDiff': { const q = readPie(V), [a, b] = qs.match(/בחרו ב([א-ת]+) מאשר ב([א-ת]+)\?/).slice(1); return val((n[0] * (q.pct(a) - q.pct(b))) / 100); }
    case 'pieTwo': { const S = texts(V), P = [...V.matchAll(/d="M(\d+),(\d+) L/g)].map(m => ({ x: +m[1], p: parseFloat(S.find(t => /in p0/.test(t.cls) && Math.abs(t.x - m[1]) < 60).s), n: digits(S.find(t => /תלמידים/.test(t.s) && Math.abs(t.x - m[1]) < 5).s)[0], name: S.find(t => /בית ספר/.test(t.s) && Math.abs(t.x - m[1]) < 5).s })), k = P.map(q => q.n * q.p), top = P.find(q => q.n * q.p === Math.max(...k)); return only(c => (k[0] === k[1] ? /אותו מספר/.test(c) : c === `ב${top.name}`)); }
    /* שלב 11 */
    case 'axis': { const B = readBars(V), [a, b] = qs.match(/[בל]([א-ת]+ [א-ת]׳) מאשר [בל]([א-ת]+ [א-ת]׳)\?/).slice(1); if (!B.from) fail(g, lv, 'the axis starts at 0', ex); return val(B.by(a) - B.by(b)); }
    case 'farCount': { const l = L[0], m = digits(p).pop(), k = l.filter(v => v < m).length; if (!close(avg(l), m) || k !== l.length - 1) fail(g, lv, 'the average does not fit', ex); return val(k); }
    case 'typo': { const l = L[0], m = digits(p)[l.length]; if (!close(avg(l), m)) fail(g, lv, 'the average does not fit', ex); const far = l.filter(v => v > 5 * med(l)); if (far.length !== 1) fail(g, lv, 'more than one number is far', ex); return val(far[0]); }
    case 'claim': { const B = readBars(V), k = digits(p)[0], [a, b] = p.match(/"[בל]([א-ת]+ [א-ת]׳) .* מאשר [בל]([א-ת]+ [א-ת]׳)!"/).slice(1), ok = close(B.by(a), k * B.by(b)); if (ok !== (B.from === 0)) fail(g, lv, 'the axis and the claim do not fit', ex); return only(c => (ok ? /^כן/ : new RegExp(`^לא\\. ההפרש הוא רק \\$${B.by(a) - B.by(b)}\\$`)).test(c)); }
    case 'better': { const l = L[0], near = Math.max(...l.filter(v => v < avg(l))); if (l.some(v => Math.abs(v - avg(l)) <= near - med(l))) fail(g, lv, 'the average is near one of the numbers', ex); return only(c => new RegExp(`^החציון, \\$${med(l)}\\$`).test(c)); }
    case 'without': { const l = L[0], D = digits(p), x = D.pop(), m = D.pop(); if (!close(avg(l), m) || l.filter(v => v === x).length !== 1) fail(g, lv, 'the average does not fit', ex); return val(avg(l.filter(v => v !== x))); }
    case 'gapME': return val(avg(L[0]) - med(L[0]));
    case 'sameMean': { const [a, b] = L, m = digits(p)[0], near = l => l.filter(v => Math.abs(v - m) < 2).length, q = p.match(/המשפט "([^"]*)"/)[1]; if (!close(avg(a), m) || !close(avg(b), m) || [near(a), near(b)].sort().join() !== '0,5') fail(g, lv, 'the groups do not fit', ex); const k = (near(a) === 5) === /^כולם/.test(q) ? /א׳/ : /ב׳/; return says(k); }
    case 'drawn': { const v = digits(p); return only(c => { const B = readBars(c), h = B.bars.map(q => q.v - B.from); if (!same(up(B.bars.map(q => q.v)), up(v))) fail(g, lv, 'a chart with other numbers', ex); return Math.max(...h) / Math.min(...h) > 1.5; }); }
    default: fail(g, lv, 'a question that is not checked: ' + C, ex);
  }
}

run({ GEN, TEST_PLAN, UNIT }, each, { types: ex => Object.keys(ex.check)[0], line: m => holds(m, { x: 104 }) }); // האות היחידה בהסברים היא הציון החמישי, מהסרטון
let bad = 0;
for (const s of UNIT.steps) for (const b of s.lesson) if (b.svg) { let w; try { w = picSlips(b.svg); } catch (e) { w = [e.message]; } if (w.length) { bad++; console.log(`FAIL lesson "${s.title}": ${w}`); } }
finish(bad);
