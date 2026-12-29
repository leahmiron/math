// decimals.js · היחידה "שברים עשרוניים": השלבים, הציורים ומחוללי התרגילים.
// ציורים: רשת של 100 ריבועים, ישר מספרים עשרוני, טבלת ערך המקום, תרגיל במאונך, חילוק ארוך והזזת הנקודה.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בכל סרטון ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  כפל: *.  חילוק: :.

import { rnd, pick, shuffle, Q, make } from './exercises.js';
import { shape } from './fractions.js';

/* ======================================================================
   עזרים
   ====================================================================== */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const F = (n, d = 1) => new Q(n, d);
const fr = (n, d) => `{${n}/${d}}`; // שבר כמו שהוא, בלי לצמצם
const LTR = s => `\u2066${s}\u2069`;

// שבר (מסוג Q) ← מספר עשרוני כמחרוזת, בלי אפסים מיותרים: 7/8 ← "0.875"
export function D(v) {
  const q = Q.of(v);
  let t = q.d;
  while (t % 2 === 0) t /= 2;
  while (t % 5 === 0) t /= 5;
  if (t !== 1) throw new Error(`not a terminating decimal: ${q.toText()}`);
  let k = 0, p = 1;
  while (p % q.d) { p *= 10; k++; }
  const N = q.n * (p / q.d);
  let s = String(Math.abs(N));
  if (k) { s = s.padStart(k + 1, '0'); s = `${s.slice(0, -k)}.${s.slice(-k)}`; }
  return (N < 0 ? '-' : '') + s;
}
// מחרוזת ← שבר: "3.45" ← 345/100
export const dq = s => { const [i, f = ''] = String(s).split('.'); return F(parseInt(i + f, 10), 10 ** f.length); };
const decs = v => { const s = D(v); return s.includes('.') ? s.split('.')[1].length : 0; };
// מספר קבוע של ספרות אחרי הנקודה (מחירים): 12.4 ← "12.40"
const fix = (v, k) => { const [i, f = ''] = D(v).split('.'); return k ? `${i}.${f.padEnd(k, '0')}` : i; };
// מספר עשרוני אקראי עם בדיוק k ספרות אחרי הנקודה (הספרה האחרונה לא אפס)
function rdec(lo, hi, k) {
  const i = rnd(lo, hi);
  if (!k) return F(i);
  let f;
  do f = rnd(1, 10 ** k - 1); while (f % 10 === 0);
  return F(i * 10 ** k + f, 10 ** k);
}
// מחיר אקראי בשקלים, בקפיצות של 10 אגורות
const price = (lo, hi) => { let a; do a = rnd(lo * 10, hi * 10); while (a % 10 === 0); return F(a, 10); };
const J = v => { const q = Q.of(v); return q.d === 1 ? `${q.n}` : `(${q.n}/${q.d})`; }; // לבדיקה האוטומטית

function kind(ctx, key, list) {
  const bag = ctx.bag || (ctx.bag = {});
  bag.last ||= {};
  const opts = list.length > 1 ? list.filter(t => t !== bag.last[key]) : list;
  const t = pick(opts.length ? opts : list);
  bag.last[key] = t;
  return t;
}
// תשובות לבחירה: [מחרוזת, ערך]. מסננים תשובות שגויות שהערך שלהן שווה לנכונה או לאחרת.
function chooseV(correct, wrongs, max = 4) {
  const out = [correct];
  for (const w of wrongs) {
    if (out.length >= max) break;
    if (!w || w[1] == null) continue;
    const v = Q.of(w[1]);
    if (v.valueOf() <= 0 || out.some(o => o[0] === w[0] || Q.of(o[1]).eq(v))) continue;
    out.push(w);
  }
  const sh = shuffle(out);
  return { choices: sh.map(o => o[0]), correct: sh.indexOf(correct) };
}
function chooseS(correct, wrongs, max = 4) {
  const out = [correct];
  for (const w of wrongs) { if (out.length >= max) break; if (w && !out.includes(w)) out.push(w); }
  const sh = shuffle(out);
  return { choices: sh, correct: sh.indexOf(correct) };
}

const NUM_F = ['', 'אחת', 'שתי', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע'];
const PLACE = { 2: 'מאות', 1: 'עשרות', 0: 'אחדות', '-1': 'עשיריות', '-2': 'מאיות', '-3': 'אלפיות' };
const PLACE1 = { 2: 'מאה', '-1': 'עשירית', '-2': 'מאית', '-3': 'אלפית' };
// "שלוש עשיריות", "עשירית אחת"
const cnt = (k, p) => (k === 1 ? `${PLACE1[p]} אחת` : `${NUM_F[k]} ${PLACE[p]}`);
const digWord = k => (k === 1 ? 'ספרה אחת' : k === 2 ? 'שתי ספרות' : k === 3 ? 'שלוש ספרות' : k === 4 ? 'ארבע ספרות' : `${k} ספרות`);
const placesWord = k => (k === 1 ? 'מקום אחד' : k === 2 ? 'שני מקומות' : 'שלושה מקומות');
const zeros = k => (k === 1 ? 'אפס אחד' : k === 2 ? 'שני אפסים' : 'שלושה אפסים');

const KIDS = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
const kid = () => { const k = pick(KIDS); return { n: k[0], f: !!k[1] }; };
// שני ילדים מאותו מין, כדי שהשאלה "מי ..." תהיה פשוטה
function kidPair() {
  const f = Math.random() < 0.5 ? 1 : 0, two = shuffle(KIDS.filter(k => k[1] === f)).slice(0, 2);
  return two.map(k => ({ n: k[0], f: !!k[1] }));
}
const g = (p, m, f) => (p.f ? f : m);

/* ---------- סוגי שאלות ---------- */
const NOTE_DEC = 'מספר עשרוני כותבים עם נקודה, למשל 2.75.';
const NOTE_FRAC = 'כתבו שבר, למשל 3/4.';
const NOTE_ANY = `אפשר לכתוב שבר, למשל 11/4, או מספר מעורב (מספר שלם, רווח ושבר), למשל ${LTR('2 3/4')}.`;
function knownOf(list, a) {
  const out = [];
  for (const k of list || []) {
    if (!k || k.v == null) continue;
    const v = Q.of(k.v);
    if (v.valueOf() <= 0 || v.eq(a) || out.some(o => o.v.eq(v))) continue; // טעות "נפוצה" שיוצאת בדיוק התשובה לא נחשבת טעות
    out.push({ v, msg: k.msg });
  }
  return out;
}
// תשובה שהיא מספר (שלם או עשרוני), עם מקש נקודה. מחיר: shekels(r), ואז גם בתיבה כתוב 22.10 ולא 22.1
// strict: שבר במקום מספר עשרוני נחשב טעות (כשזה בדיוק מה שמתרגלים). אחרת רק מבקשים לכתוב עם נקודה.
function num(o) {
  const a = Q.of(o.answer), { strict, ...rest } = o;
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, dot: true, note: NOTE_DEC, ...rest, answer: a, answerText: o.answerText || D(a), known: knownOf(o.known, a), want: { form: 'dec', ...(strict ? { strict: true } : {}) } });
}
const shekels = r => ({ suffix: '₪', answer: r, answerText: fix(r, 2) });
// תשובה שהיא שבר (משבר עשרוני לשבר פשוט). שבר שלא צומצם: רק מבקשים לצמצם
function frac(o) {
  const a = Q.of(o.answer);
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, note: a.n > a.d ? NOTE_ANY : NOTE_FRAC, ...o, answer: a, known: knownOf(o.known, a), want: { simplest: 'nudge' } });
}
// תשובה שהיא ספרה אחת
const digit = o => make({ label: 'הספרה:', labelDir: 'rtl', noMinus: true, ...o, answer: Q.of(o.answer) });
const cho = o => make({ kind: 'choice', choiceMath: true, ...o });

/* ======================================================================
   ציורים
   ====================================================================== */
const r1 = v => +v.toFixed(1);
// scale: גודל מרבי ביחס לגודל הטבעי, כדי שציור קטן לא יתנפח ושציור גבוה לא יתכווץ
const svgw = (w, h, body, aria, scale) => `<svg class="fp${scale ? ' nat' : ''}" viewBox="0 0 ${r1(w)} ${r1(h)}"${scale ? ` style="max-width:${Math.round(w * scale)}px"` : ''} role="img" aria-label="${aria}">${body}</svg>`;

// ריבוע שמחולק ל־100 ריבועים קטנים. צובעים עמודה אחרי עמודה: כל עמודה היא עשירית
export function grid100(on, o = {}) {
  const c = o.cell || 15, x0 = o.x ?? 10, y0 = o.y ?? 10;
  let s = '';
  for (let i = 0; i < 100; i++) {
    const col = Math.floor(i / 10), row = i % 10, lit = o.block ? col < o.block[0] && row < o.block[1] : i < on;
    s += `<rect class="${lit ? 'fp-on' : 'fp-off'}" x="${x0 + col * c}" y="${y0 + row * c}" width="${c}" height="${c}"/>`;
  }
  for (let k = 1; k < 10; k++) {
    s += `<line class="fp-thin" x1="${x0}" y1="${y0 + k * c}" x2="${x0 + 10 * c}" y2="${y0 + k * c}"/>`;
    s += `<line class="fp-cut" x1="${x0 + k * c}" y1="${y0}" x2="${x0 + k * c}" y2="${y0 + 10 * c}"/>`;
  }
  s += `<rect class="fp-edge" x="${x0}" y="${y0}" width="${10 * c}" height="${10 * c}" rx="2"/>`;
  return o.raw ? s : svgw(10 * c + 2 * x0, 10 * c + 2 * y0, s, o.aria || `ריבוע שמחולק ל־100 ריבועים קטנים, ו־${on} מהם צבועים`, 1.3);
}
// כמה ריבועים של 100, זה ליד זה, עם תווית מתחת לכל אחד
export function grids(items, o = {}) {
  const c = 13, gw = 10 * c, gap = 40, W = items.length * gw + (items.length - 1) * gap + 20, H = gw + (items.some(it => it.lab) ? 54 : 20);
  let s = '';
  items.forEach((it, j) => {
    const x = 10 + j * (gw + gap);
    s += grid100(it.on, { cell: c, x, y: 10, raw: true });
    if (it.lab) s += `<text class="fp-lab" x="${x + gw / 2}" y="${gw + 42}" text-anchor="middle">${it.lab}</text>`;
  });
  return svgw(W, H, s, o.aria || 'ריבועים של 100', 1.2);
}
// ישר מספרים עשרוני מ־lo עד hi, עם שנתות כל step.
// lab: 'ends' (רק בקצוות), 'mid' (קצוות ואמצע), 'all'. marks: [{ v, lab, cls, up }]
export function decLine(lo, hi, step, o = {}) {
  lo = Q.of(lo); hi = Q.of(hi); step = Q.of(step);
  const n = Math.round(hi.sub(lo).div(step).valueOf());
  const W = 460, pad = 32, y = o.marks && o.marks.some(m => m.lab) ? 52 : 30, H = y + 38;
  const X = v => r1(pad + Q.of(v).sub(lo).div(hi.sub(lo)).valueOf() * (W - 2 * pad));
  let s = `<line class="nl-line" x1="${pad - 14}" y1="${y}" x2="${W - pad + 14}" y2="${y}"/>`;
  for (let k = 0; k <= n; k++) {
    const v = lo.add(step.mul(k)), end = k === 0 || k === n, mid = 2 * k === n;
    const big = end || (o.lab === 'mid' && mid) || v.isInt();
    s += `<line class="nl-tick${big ? ' z' : ''}" x1="${X(v)}" y1="${y - (big ? 10 : 6)}" x2="${X(v)}" y2="${y + (big ? 10 : 6)}"/>`;
    const show = o.lab === 'all' || end || (o.lab === 'mid' && mid);
    if (show) s += `<text class="nl-lab${big ? ' z' : ''}" x="${X(v)}" y="${y + 32}" text-anchor="middle">${D(v)}</text>`;
  }
  for (const m of o.marks || []) {
    s += `<circle class="nl-pt${m.cls ? ` ${m.cls}` : ''}" cx="${X(m.v)}" cy="${y}" r="7"/>`;
    if (m.lab) s += `<text class="nl-tag" x="${X(m.v)}" y="${y - (m.up ? 34 : 16)}" text-anchor="middle">${m.lab}</text>`;
  }
  return svgw(W, H, s, o.aria || `ישר מספרים מ־${D(lo)} עד ${D(hi)}`);
}
// טבלת ערך המקום. rows: מספרים (מחרוזות). hl: מקום מודגש (למשל -1 לעשיריות). pad: אפסים משלימים בסוף
const PV = [[2, 'מאות'], [1, 'עשרות'], [0, 'אחדות'], [-1, 'עשיריות'], [-2, 'מאיות'], [-3, 'אלפיות']];
export function pvChart(rows, o = {}) {
  const parts = rows.map(r => { const [i, f = ''] = String(r).split('.'); return { i, f }; });
  const hiP = Math.max(0, ...parts.map(p => p.i.length - 1)), loP = Math.min(-1, ...parts.map(p => -p.f.length));
  const cols = PV.filter(([p]) => p <= hiP && p >= loP);
  const cw = 66, x0 = 6, hh = 30, rh = 40, top = 4, W = cols.length * cw + 2 * x0, H = top + hh + rows.length * rh + 8;
  let s = '';
  cols.forEach(([p, name], j) => {
    const x = x0 + j * cw, hl = o.hl === p ? ' hl' : '';
    s += `<rect class="pv-col${hl}" x="${x}" y="${top + hh}" width="${cw}" height="${rows.length * rh}"/>`;
    s += `<rect class="pv-head${hl}" x="${x}" y="${top}" width="${cw}" height="${hh}"/>`;
    s += `<text class="pv-name${hl}" x="${x + cw / 2}" y="${top + hh / 2 + 5}" text-anchor="middle">${name}</text>`;
  });
  const jt = cols.findIndex(([p]) => p === -1);
  parts.forEach((pt, r) => {
    const y = top + hh + r * rh + rh / 2 + 8;
    cols.forEach(([p], j) => {
      let d = '', padded = false;
      if (p >= 0) { const k = pt.i.length - 1 - p; if (k >= 0) d = pt.i[k]; }
      else { const k = -p - 1; if (k < pt.f.length) d = pt.f[k]; else if (o.pad) { d = '0'; padded = true; } }
      if (d) s += `<text class="pv-d${padded ? ' pad' : ''}" x="${x0 + j * cw + cw / 2}" y="${y}" text-anchor="middle">${d}</text>`;
    });
    if (jt > 0) s += `<circle class="pv-pt" cx="${x0 + jt * cw}" cy="${y - 1}" r="3.8"/>`;
  });
  return svgw(W, H, s, o.aria || 'טבלת ערך המקום', 1.05);
}
// תרגיל במאונך, נקודה מתחת לנקודה. אפסים שהשלמנו בסוף מופיעים בכתום
export function colOp(a, b, op, res) {
  const rows = [D(a), D(b), D(res)].map(t => { const [i, f = ''] = t.split('.'); return { i, f }; });
  const I = Math.max(...rows.map(r => r.i.length)), Fd = Math.max(...rows.map(r => r.f.length));
  const cw = 26, x0 = 44, rh = 38, W = x0 + (I + Fd) * cw + 22;
  const X = j => x0 + j * cw + cw / 2;
  const Y = k => 32 + k * rh + (k === 2 ? 14 : 0);
  let s = '';
  rows.forEach((r, k) => {
    const y = Y(k), ip = r.i.padStart(I, ' ');
    for (let j = 0; j < I; j++) if (ip[j] !== ' ') s += `<text class="co-d" x="${X(j)}" y="${y}" text-anchor="middle">${ip[j]}</text>`;
    for (let j = 0; j < Fd; j++) { const d = r.f[j]; s += `<text class="co-d${d == null ? ' pad' : ''}" x="${X(I + j)}" y="${y}" text-anchor="middle">${d == null ? '0' : d}</text>`; }
    if (Fd) s += `<circle class="co-pt" cx="${x0 + I * cw}" cy="${y - 1}" r="3.6"/>`;
    if (k === 1) s += `<text class="co-d" x="${x0 - 18}" y="${y}" text-anchor="middle">${op === '-' ? '−' : '+'}</text>`;
  });
  const ly = Y(1) + 13;
  s += `<line class="co-line" x1="${x0 - 30}" y1="${ly}" x2="${x0 + (I + Fd) * cw + 6}" y2="${ly}"/>`;
  return svgw(W, Y(2) + 14, s, `תרגיל במאונך: ${D(a)} ${op === '-' ? 'פחות' : 'ועוד'} ${D(b)}`, 1.05);
}
// חילוק ארוך, כמו בסרטונים: המחלק משמאל, המנה למעלה, והנקודה של המנה בדיוק מעל הנקודה של המחולק.
// dividend: מחרוזת, divisor: מספר שלם. אפסים שמוסיפים בסוף כדי להמשיך לחלק מופיעים בכתום
export function longDiv(dividend, divisor) {
  const a = dq(dividend), qv = a.div(divisor);
  const [ip, fp0 = ''] = String(dividend).split('.');
  const need = Math.max(fp0.length, decs(qv)), added = need - fp0.length, fp = fp0.padEnd(need, '0');
  const dg = (ip + fp).split('').map(Number), pi = ip.length, n = dg.length;
  const cur = [], qd = [];
  let rem = 0;
  for (let i = 0; i < n; i++) { const c = rem * 10 + dg[i]; cur.push(c); qd.push(Math.floor(c / divisor)); rem = c % divisor; }
  const first = qd.findIndex(q => q > 0), start = Math.min(first, pi - 1);
  let lastNZ = -1;
  qd.forEach((q, i) => { if (q > 0) lastNZ = i; });
  const rows = [];
  for (let i = start; i < n; i++) {
    if (!qd[i]) continue;
    if (rows.length) rows.push({ s: String(cur[i]), end: i });
    rows.push({ s: String(qd[i] * divisor), end: i, minus: true });
    if (i === lastNZ) rows.push({ s: String(cur[i] - qd[i] * divisor), end: i });
  }
  const ds = String(divisor), cw = 24, rh = 32, xs = 22 + ds.length * 14 + 18;
  const X = i => xs + i * cw + cw / 2;
  const yQ = 28, yBar = 40, yA = 68, ptX = xs + pi * cw;
  let s = '';
  for (let i = start; i < n; i++) s += `<text class="ld-d q" x="${X(i)}" y="${yQ}" text-anchor="middle">${qd[i]}</text>`;
  if (need) s += `<circle class="ld-pt q" cx="${ptX}" cy="${yQ - 1}" r="3.2"/>`;
  for (let i = 0; i < n; i++) s += `<text class="ld-d${i >= n - added ? ' pad' : ''}" x="${X(i)}" y="${yA}" text-anchor="middle">${dg[i]}</text>`;
  if (need) s += `<circle class="ld-pt" cx="${ptX}" cy="${yA - 1}" r="3.2"/>`;
  s += `<text class="ld-d" x="${xs - 18}" y="${yA}" text-anchor="end">${ds}</text>`;
  s += `<path class="ld-br" d="M${xs - 10},${yBar} q 10,${(yA - yBar + 12) / 2} 0,${yA - yBar + 12}"/>`;
  s += `<line class="ld-br" x1="${xs - 10}" y1="${yBar}" x2="${X(n - 1) + cw / 2 + 4}" y2="${yBar}"/>`;
  rows.forEach((r, k) => {
    const y = yA + (k + 1) * rh, L = r.s.length, c0 = r.end - L + 1;
    for (let j = 0; j < L; j++) s += `<text class="ld-d" x="${X(c0 + j)}" y="${y}" text-anchor="middle">${r.s[j]}</text>`;
    if (r.minus) {
      s += `<text class="ld-d" x="${r1(X(c0) - cw * 0.85)}" y="${y}" text-anchor="middle">−</text>`;
      s += `<line class="ld-line" x1="${r1(X(c0) - cw * 1.2)}" y1="${y + 9}" x2="${X(r.end) + cw / 2}" y2="${y + 9}"/>`;
    }
  });
  return svgw(X(n - 1) + cw / 2 + 14, yA + rows.length * rh + 16, s, `חילוק ארוך: ${dividend} לחלק ל־${divisor}`, 1.05);
}
// הזזת הנקודה בכפל או בחילוק ב־10, 100, 1000: הספרות נשארות במקום, והנקודה קופצת.
// הנקודה הישנה מקווקוות, החדשה מלאה. אפסים שמשלימים בכתום, ואפס שכבר לא צריך בהיר
export function shiftPic(numStr, k, dir) {
  const [ip, fp = ''] = String(numStr).split('.');
  const dg = ip + fp, len = dg.length, p = ip.length, p2 = dir === 'r' ? p + k : p - k;
  const lo = Math.min(0, p2 - 1), hi = Math.max(len, p2);
  let firstSig = 0;
  while (firstSig < len && dg[firstSig] === '0') firstSig++;
  const cw = 32, x0 = 14, y = 72;
  const X = c => x0 + (c - lo) * cw + cw / 2, B = b => x0 + (b - lo) * cw;
  let s = '';
  for (let c = lo; c < hi; c++) {
    const inOrig = c >= 0 && c < len, gone = inOrig && c < firstSig && c < p2 - 1;
    s += `<text class="sh-d${inOrig ? '' : ' pad'}${gone ? ' gone' : ''}" x="${X(c)}" y="${y}" text-anchor="middle">${inOrig ? dg[c] : '0'}</text>`;
  }
  const step = dir === 'r' ? 1 : -1;
  for (let j = 0; j < k; j++) {
    const b1 = B(p + j * step), b2 = B(p + (j + 1) * step);
    s += `<path class="sh-arc" d="M${b1},${y - 24} Q${(b1 + b2) / 2},${y - 50} ${b2},${y - 24}"/>`;
  }
  // ראש החץ, בכיוון שבו הקשת האחרונה נגמרת
  const bt = B(p2), dx = step * cw, dy = 52, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const tx = bt, ty = y - 21, bx = tx - ux * 10, by = ty - uy * 10;
  s += `<path class="sh-head" d="M${r1(tx)},${r1(ty)} L${r1(bx - uy * 5)},${r1(by + ux * 5)} L${r1(bx + uy * 5)},${r1(by - ux * 5)} Z"/>`;
  s += `<circle class="sh-old" cx="${B(p)}" cy="${y - 1}" r="4.6"/>`;
  s += `<circle class="sh-new" cx="${bt}" cy="${y - 1}" r="4.6"/>`;
  return svgw(x0 * 2 + (hi - lo) * cw, y + 14, s, `הנקודה העשרונית זזה ${k === 1 ? 'מקום אחד' : `${k} מקומות`} ${dir === 'r' ? 'ימינה' : 'שמאלה'}`, 1.6);
}
// ציור לראש מסך היחידה
export const artD = () => `<div class="fd-one">${grid100(35, { aria: 'ריבוע של 100 ריבועים קטנים, ו־35 מהם צבועים' })}</div>`;

/* ======================================================================
   שלב 1 · עשיריות, מאיות ואלפיות   (סרטון: ערך המקום של 3 ב־654.213)
   ====================================================================== */
const digitAt = (s, p) => { const [i, f = ''] = s.split('.'); if (p >= 0) { const k = i.length - 1 - p; return k >= 0 ? +i[k] : null; } const k = -p - 1; return k < f.length ? +f[k] : null; };
const placeVal = p => (p >= 0 ? F(10 ** p) : F(1, 10 ** -p));
// מספר עם ספרות שונות זו מזו (בלי אפס), כדי ששאלה על "הספרה 3" תהיה חד־משמעית
const distinctNum = (ni, nf) => { const d = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, ni + nf); return `${d.slice(0, ni).join('')}.${d.slice(ni).join('')}`; };
const PLACE_HINT = 'מיד אחרי הנקודה באות העשיריות, אחריהן המאיות, ואחריהן האלפיות. משמאל לנקודה: אחדות, עשרות ומאות.';
const cols = (a, b) => (a === 1 ? 'עמודה שלמה אחת (עשירית אחת)' : `$${a}$ עמודות שלמות ($${a}$ עשיריות)`) + (b ? ` ועוד ${b === 1 ? 'ריבוע אחד (מאית אחת)' : `$${b}$ ריבועים ($${b}$ מאיות)`}` : '');

function place(level, ctx = {}) {
  const t = kind(ctx, 'pl', level === 1 ? ['pic10', 'pic100', 'digitAt'] : level === 2 ? ['pic100', 'placeOf', 'valueOf', 'build'] : ['build', 'expand', 'valueOf', 'placeOf']);
  if (t === 'pic10') {
    const k = rnd(1, 9), a = F(k, 10);
    return num({
      prompt: 'הפס מחולק ל־10 חלקים שווים. איזה מספר עשרוני מתאר את החלק הצבוע?',
      visual: shape(10, k, { type: 'bar', aria: `פס שמחולק ל־10 חלקים שווים, ו־${k} מהם צבועים` }),
      answer: a, check: { val: `${k}/10` },
      known: [{ v: F(10 - k, 10), msg: 'זה החלק שלא צבוע. השאלה היא על החלק הצבוע.' }, { v: F(k), msg: 'כל חלק הוא עשירית, ולא שלם. לכן כותבים את הספרה אחרי הנקודה.' }, { v: F(k, 100), msg: 'כל חלק הוא עשירית, ולא מאית. לכן כותבים את הספרה מיד אחרי הנקודה.' }],
      hints: [`כל חלק הוא עשירית אחת:\n$${fr(1, 10)} = 0.1$`, `כמה חלקים צבועים? $${k}$, כלומר ${cnt(k, -1)}.`],
      solution: [{ t: `הפס מחולק ל־10 חלקים שווים, ו־$${k}$ מהם צבועים: $${fr(k, 10)}$ מהפס.` }, { m: `${fr(k, 10)} = ${D(a)}` }, { t: `קוראים לזה "${cnt(k, -1)}". הספרה $${k}$ נמצאת במקום העשיריות, הראשון אחרי הנקודה.` }],
    });
  }
  if (t === 'pic100') {
    let m;
    if (level >= 2 && Math.random() < 0.3) m = rnd(1, 9);
    else do m = rnd(11, 98); while (m % 10 === 0);
    const a = Math.floor(m / 10), b = m % 10, v = F(m, 100);
    return num({
      prompt: 'הריבוע הגדול מחולק ל־100 ריבועים קטנים ושווים. איזה מספר עשרוני מתאר את החלק הצבוע?',
      visual: grid100(m), answer: v, check: { val: `${m}/100` },
      known: a ? [{ v: F(100 - m, 100), msg: 'זה החלק שלא צבוע. השאלה היא על החלק הצבוע.' }, { v: F(m, 10), msg: `כל ריבוע קטן הוא מאית, ולכן צבועות ${m} מאיות. אחרי הנקודה צריך שתי ספרות.` }, { v: F(m), msg: `זה מספר הריבועים הצבועים. כל ריבוע הוא מאית, ולכן צבועות ${m} מאיות.` }] : [{ v: F(m, 10), msg: `כתבתם ${cnt(m, -1)}, כלומר ${D(F(m, 10))}. אבל כאן כל ריבוע קטן הוא רק מאית. מה כותבים במקום העשיריות כשאין אף עמודה שלמה?` }],
      hints: [`כל ריבוע קטן הוא מאית אחת:\n$${fr(1, 100)} = 0.01$\nוכל עמודה שלמה היא 10 מאיות, כלומר עשירית אחת: $0.1$.`, a ? `כמה עמודות שלמות צבועות? $${a}$. וכמה ריבועים צבועים אחריהן? $${b}$.` : `אין אף עמודה שלמה, כלומר אין עשיריות. כמה ריבועים צבועים? $${m}$.`],
      solution: [{ t: a ? `צבועים $${m}$ ריבועים מתוך 100: ${cols(a, b)}.` : `${m === 1 ? 'צבוע רק ריבוע אחד' : `צבועים רק $${m}$ ריבועים`} מתוך 100, כלומר ${cnt(m, -2)}, ואין אף עמודה שלמה.` }, { m: `${fr(m, 100)} = ${D(v)}` }, ...(a ? [] : [{ t: 'אין עשיריות, ולכן במקום העשיריות כותבים $0$.' }])],
    });
  }
  if (t === 'digitAt') {
    const s = D(rdec(1, 99, 3));
    const p = pick([-1, -2, -3, -1, -2, 0]);
    let d = digitAt(s, p);
    if (d === 0) return place(level, ctx);
    return digit({
      prompt: `במספר $${s}$, איזו ספרה נמצאת במקום ה${PLACE[p]}?`,
      answer: d, check: { val: String(d) },
      known: [-1, -2, -3, 0, 1].map(pp => ({ pp, dd: digitAt(s, pp) })).filter(({ pp, dd }) => pp !== p && Number.isInteger(dd) && dd !== d).map(({ pp, dd }) => ({ v: F(dd), msg: `הספרה ${dd} נמצאת במקום ה${PLACE[pp]}. השאלה היא על מקום ה${PLACE[p]}.` })),
      hints: [PLACE_HINT, p < 0 ? `ה${PLACE[p]} הן ה${p === -1 ? 'ראשונות' : p === -2 ? 'שניות' : 'שלישיות'} אחרי הנקודה.` : 'האחדות הן הספרה שמשמאל לנקודה, מיד לפניה.'],
      solution: [{ svg: pvChart([s], { hl: p }) }, { t: `במקום ה${PLACE[p]} נמצאת הספרה $${d}$.` }],
    });
  }
  if (t === 'placeOf') {
    const s = distinctNum(level === 2 ? rnd(1, 2) : 3, 3);
    const p = pick(level === 2 ? [-1, -2, -3, -2] : [-1, -2, -3, 0, 1]);
    const d = digitAt(s, p), right = PLACE[p];
    const others = shuffle(PV.map(x => x[1]).filter(nm => nm !== right && (Math.abs(PV.find(x => x[1] === nm)[0] - p) <= 3)));
    return cho({
      prompt: `במספר $${s}$, באיזה מקום נמצאת הספרה $${d}$?`, choiceMath: false,
      ...chooseS(right, others), check: { place: { num: s, digit: d } },
      hints: [PLACE_HINT, `סִפרו: כמה ספרות יש בין הנקודה לבין הספרה $${d}$?`],
      solution: [{ svg: pvChart([s], { hl: p }) }, { t: `הספרה $${d}$ נמצאת במקום ה${right}.` }],
    });
  }
  if (t === 'valueOf') {
    const p = pick(level === 2 ? [-1, -2, -2, -3] : [-2, -3, -3, 1]), s = distinctNum(p >= 1 ? 2 : rnd(1, 2), 3);
    const d = digitAt(s, p), v = placeVal(p).mul(d);
    const wrongs = [p + 1, p - 1, p + 2, p - 2].map(pp => { const w = placeVal(pp).mul(d); return pp >= -3 ? [D(w), w] : null; }).concat([[String(d), F(d)]]);
    return cho({
      prompt: `כמה שווה הספרה $${d}$ במספר $${s}$?`,
      ...chooseV([D(v), v], wrongs), check: { eq: v },
      hints: [PLACE_HINT, `באיזה מקום נמצאת הספרה $${d}$? אם היא במקום ה${PLACE[-1]}, היא שווה ${cnt(d, -1)}.`],
      solution: [{ svg: pvChart([s], { hl: p }) }, { t: `הספרה $${d}$ נמצאת במקום ה${PLACE[p]}, ולכן היא שווה ${p < 0 ? cnt(d, p) : `$${D(v)}$`}:` }, { m: p < 0 ? `${fr(d, 10 ** -p)} = ${D(v)}` : D(v) }],
    });
  }
  if (t === 'build') {
    // ספרה לכל מקום. ברמה 2: שלמים, עשיריות ומאיות. ברמה 3: גם עשרות ואלפיות. לפעמים חסר מקום באמצע
    const placesAll = level === 2 ? [0, -1, -2] : [1, 0, -1, -2, -3];
    const dg = {};
    for (const p of placesAll) dg[p] = rnd(2, 9);
    const gapP = level === 2 ? (Math.random() < 0.5 ? -1 : null) : pick([-1, -2, -2, null]);
    if (gapP != null) dg[gapP] = 0;
    let v = F(0);
    for (const p of placesAll) v = v.add(placeVal(p).mul(dg[p]));
    const present = placesAll.filter(p => dg[p]);
    const words = Math.random() < 0.5;
    let shown;
    if (words) {
      const ws = present.map(p => cnt(dg[p], p));
      shown = ws.length > 1 ? `${ws.slice(0, -1).join(', ')} ו${ws[ws.length - 1]}` : ws[0];
    } else {
      shown = present.map(p => (p === 1 ? `${dg[p]} * 10` : p === 0 ? `${dg[p]}` : fr(dg[p], 10 ** -p))).join(' + ');
    }
    // טעות נפוצה: לדלג על המקום החסר
    const s = D(v), [ii, ff = ''] = s.split('.');
    const squeezed = gapP != null ? dq(`${ii}.${ff.replace(/0/g, '')}`) : null;
    return num({
      prompt: words ? `כתבו כמספר עשרוני: ${shown}.` : `כתבו כמספר עשרוני:\n$${shown}$`,
      answer: v, check: { val: J(v) },
      known: squeezed ? [{ v: squeezed, msg: 'שימו לב למקום שחסר: אם אין בו כלום, כותבים בו 0. כל ספרה צריכה להיות במקום שלה.' }] : [],
      hints: [`כתבו כל ספרה במקום שלה. ${PLACE_HINT}`, gapP != null ? `אין ${PLACE[gapP]}, ולכן במקום ה${PLACE[gapP]} כותבים $0$.` : 'אין שום מקום ריק, אז פשוט כותבים את הספרות לפי הסדר.'],
      solution: [{ svg: pvChart([s], {}) }, ...(gapP != null ? [{ t: `במקום ה${PLACE[gapP]} אין כלום, ולכן כותבים שם $0$.` }] : []), { m: words ? s : `${shown} = ${s}` }],
    });
  }
  // expand: איזה תרגיל שווה למספר?
  const w = rnd(2, 9), d = rnd(1, 9), p = pick([-2, -3]), v = F(w).add(placeVal(p).mul(d));
  const term = pp => `${w} + ${fr(d, 10 ** -pp)}`;
  return cho({
    prompt: `איזה תרגיל שווה ל־$${D(v)}$?`,
    ...chooseV([term(p), v], [[term(p + 1), F(w).add(placeVal(p + 1).mul(d))], [term(p === -2 ? -3 : -1), F(w).add(placeVal(p === -2 ? -3 : -1).mul(d))], [`${w * 10} + ${fr(d, 10)}`, F(w * 10).add(F(d, 10))], [`${w} + ${d}`, F(w + d)]]),
    check: { eq: v },
    hints: [PLACE_HINT, `באיזה מקום נמצאת הספרה $${d}$ ב־$${D(v)}$?`],
    solution: [{ svg: pvChart([D(v)], { hl: p }) }, { t: `ב־$${D(v)}$ יש $${w}$ שלמים, והספרה $${d}$ נמצאת במקום ה${PLACE[p]}: ${cnt(d, p)}.` }, { m: `${D(v)} = ${term(p)}` }],
  });
}

/* ======================================================================
   שלב 2 · משבר פשוט לשבר עשרוני ולהפך   (סרטון: 7/8 = 0.875 בחילוק ארוך)
   ====================================================================== */
const TO10 = { 2: 10, 5: 10, 4: 100, 20: 100, 25: 100, 50: 100, 8: 1000, 40: 1000, 125: 1000, 200: 1000, 250: 1000 };
const concatMistake = (n, d) => (n < d ? dq(`0.${n}${d}`) : null); // 3/4 ← 0.34
const CONCAT_MSG = 'שבר עשרוני הוא לא "המונה ואחריו המכנה". קודם כותבים את השבר עם מכנה 10, 100 או 1000.';
// צמצום עד הסוף, בצעד אחד
// צמצום שלב אחרי שלב, ב־5 או ב־2 (המכנה הוא 10, 100 או 1000), עד שאי אפשר יותר
function simpSteps(n, d) {
  const c = gcd(n, d);
  if (c === 1) return [{ t: 'אי אפשר לצמצם: אין מספר (חוץ מ־1) שנכנס גם במונה וגם במכנה.' }];
  const by = [], chain = [fr(n, d)];
  let a = n, b = d;
  while (gcd(a, b) > 1) { const k = a % 5 === 0 && b % 5 === 0 ? 5 : 2; a /= k; b /= k; by.push(k); chain.push(fr(a, b)); }
  if (by.length === 1) return [{ t: `מצמצמים: מחלקים את המונה ואת המכנה ב־$${c}$.` }, { m: `${fr(n, d)} = ${fr(`${n} : ${c}`, `${d} : ${c}`)} = ${fr(n / c, d / c)}` }];
  const said = by.map((k, i) => `${i === 0 ? '' : k === by[i - 1] ? 'שוב ' : 'אחר כך '}ב־$${k}$`); // "ב־5, שוב ב־5 ואחר כך ב־2"
  return [{ t: `מצמצמים שלב אחרי שלב, עד שאי אפשר יותר. מחלקים את המונה ואת המכנה ${said.slice(0, -1).join(', ')} ו${said[said.length - 1]}. (אפשר גם בבת אחת, ב־$${c}$.)` }, { m: chain.join(' = ') }];
}
function convert(level, ctx = {}) {
  const t = kind(ctx, 'cv', level === 1 ? ['den10', 'toFrac', 'eqDec'] : level === 2 ? ['den10', 'expand', 'toFrac', 'eqFrac'] : ['expand', 'toFrac', 'expand', 'den10']);
  if (t === 'den10') {
    const D10 = level === 1 ? 10 : pick([100, 100, 1000, 10]), k = Math.log10(D10);
    let n;
    if (D10 === 10) n = level === 1 ? rnd(1, 9) : rnd(11, 59);
    else if (D10 === 100) n = pick([rnd(1, 9), rnd(11, 99), rnd(101, 499)]);
    else n = pick([rnd(1, 9), rnd(11, 99), rnd(101, 999)]);
    if (n % 10 === 0) n += 1;
    const v = F(n, D10);
    return num({
      prompt: `כתבו את השבר $${fr(n, D10)}$ כמספר עשרוני.`, strict: true,
      answer: v, check: { val: `${n}/${D10}` },
      known: [D10 > 10 && n < D10 / 10 ? { v: F(n, D10 / 10), msg: `זה ${LTR(`${n}/${D10 / 10}`)}. במכנה ${D10} יש ${zeros(k)}, ולכן אחרי הנקודה צריך ${digWord(k)}.` } : null],
      hints: [`במכנה $${D10}$ יש ${zeros(k)}, ולכן אחרי הנקודה צריך בדיוק ${digWord(k)}.`, n < D10 / 10 ? `ב־$${n}$ יש פחות ספרות, אז משלימים אפסים אחרי הנקודה, לפני ה־$${n}$.` : `הספרה האחרונה של $${n}$ צריכה להיות במקום ה${PLACE[-k]}.`],
      solution: [{ t: `המכנה $${D10}$ אומר ${D10 === 10 ? 'עשיריות' : D10 === 100 ? 'מאיות' : 'אלפיות'}: ${zeros(k)} במכנה, ולכן ${digWord(k)} אחרי הנקודה.` }, { m: `${fr(n, D10)} = ${D(v)}` }],
    });
  }
  if (t === 'toFrac') {
    let s;
    if (level === 1) s = `0.${rnd(1, 9)}`;
    else if (level === 2) s = pick([`0.${pick(['25', '75', '05', '35', '45', '15', '65', '85', '12', '24', '36', '48', '08', '02'])}`, D(rdec(0, 0, 2))]);
    else s = pick([`${rnd(1, 4)}.${pick(['5', '25', '75', '2', '4', '6', '8'])}`, `0.${pick(['125', '375', '625', '875', '025', '075', '004'])}`]);
    const v = dq(s), [ii, ff] = s.split('.'), k = ff.length, n = parseInt(ii + ff, 10), D10 = 10 ** k;
    const steps = simpSteps(n, D10);
    return frac({
      prompt: `כתבו את $${s}$ כשבר פשוט, מצומצם עד הסוף.`,
      answer: v, check: { val: `${n}/${D10}` },
      known: [{ v: F(n, D10 * 10), msg: `המכנה גדול מדי. הספרה האחרונה נמצאת במקום ה${PLACE[-k]}, ולכן המכנה הוא ${D10}.` }, { v: F(n, D10 / 10), msg: `המכנה קטן מדי. הספרה האחרונה נמצאת במקום ה${PLACE[-k]}, ולכן המכנה הוא ${D10}.` }, n > 1 ? { v: F(1, n), msg: `המספר שאחרי הנקודה נכתב למעלה, במונה. המכנה הוא ${D10}, כי הספרה האחרונה נמצאת במקום ה${PLACE[-k]}.` } : null],
      hints: [`הספרה האחרונה נמצאת במקום ה${PLACE[-k]}, ולכן המכנה הוא $${D10}$:\n$${s} = ${fr(n, D10)}$`, gcd(n, D10) > 1 ? `עכשיו צמצמו: איזה מספר נכנס גם ב־$${n}$ וגם ב־$${D10}$?` : 'האם אפשר לצמצם?'],
      solution: [{ t: `הספרה האחרונה נמצאת במקום ה${PLACE[-k]}, ולכן כותבים את המספר כ${PLACE[-k]}:` }, { m: `${s} = ${fr(n, D10)}` }, ...steps, ...(v.n > v.d && !v.isInt() ? [{ t: `ואפשר לכתוב גם כמספר מעורב: $${v.toMixed()}$.` }] : [])],
    });
  }
  if (t === 'expand') {
    const dens = level === 2 ? [2, 5, 4, 20, 25, 50] : [4, 20, 25, 8, 40, 125, 200, 250];
    const d = pick(dens);
    let n;
    do n = level === 3 && Math.random() < 0.3 ? rnd(d + 1, 2 * d - 1) : rnd(1, d - 1); while (gcd(n, d) !== 1);
    const T = TO10[d], m = T / d, v = F(n, d);
    return num({
      prompt: `כתבו את $${fr(n, d)}$ כמספר עשרוני.`, strict: true,
      answer: v, check: { val: `${n}/${d}` },
      known: [{ v: concatMistake(n, d), msg: CONCAT_MSG }],
      hints: [`הרחיבו את השבר כך שהמכנה יהיה $${T}$: בכמה צריך לכפול את $${d}$?`, `$${d} * ${m} = ${T}$\nכפלו גם את המונה ב־$${m}$.`],
      solution: [{ t: `מרחיבים למכנה $${T}$: כופלים את המונה ואת המכנה ב־$${m}$.` }, { m: `${fr(n, d)} = ${fr(`${n} * ${m}`, `${d} * ${m}`)} = ${fr(n * m, T)}` }, { t: `ועכשיו כותבים כמספר עשרוני: ${T === 10 ? 'עשיריות' : T === 100 ? 'מאיות' : 'אלפיות'}, ${digWord(Math.log10(T))} אחרי הנקודה.` }, { m: `${fr(n * m, T)} = ${D(v)}` }],
    });
  }
  if (t === 'eqDec') {
    const k = rnd(1, 9), v = F(k, 10);
    return cho({
      prompt: `איזה מספר עשרוני שווה ל־$${fr(k, 10)}$?`,
      ...chooseV([D(v), v], [[D(F(k, 100)), F(k, 100)], [D(F(k, 1000)), F(k, 1000)], [String(k), F(k)], [`${k}.1`, dq(`${k}.1`)]]),
      check: { eq: v },
      hints: ['המכנה $10$ אומר עשיריות: ספרה אחת אחרי הנקודה.', `כמה עשיריות יש כאן? $${k}$. ואין אף שלם, ולכן לפני הנקודה כותבים $0$.`],
      solution: [{ t: `$${fr(k, 10)}$ זה ${cnt(k, -1)}: הספרה $${k}$ במקום הראשון אחרי הנקודה.` }, { m: `${fr(k, 10)} = ${D(v)}` }],
    });
  }
  // eqFrac: איזה שבר שווה למספר העשרוני?
  const d = pick([2, 4, 5, 20, 25, 50]);
  let n;
  do n = rnd(1, d - 1); while (gcd(n, d) !== 1);
  const v = F(n, d), T = TO10[d], m = n * (T / d);
  return cho({
    prompt: `איזה שבר שווה ל־$${D(v)}$?`,
    ...chooseV([fr(n, d), v], [[fr(m, T * 10), F(m, T * 10)], [fr(m, T / 10 >= 1 ? T / 10 : 1), F(m, T / 10 >= 1 ? T / 10 : 1)], [fr(d, n), F(d, n)], [fr(n, d + 1), F(n, d + 1)], [fr(1, m), F(1, m)]]),
    check: { eq: v },
    hints: [`כתבו את $${D(v)}$ כשבר שהמכנה שלו $${T}$, ואז צמצמו.`, `השבר לפני הצמצום:\n$${D(v)} = ${fr(m, T)}$`],
    solution: [{ t: `הספרה האחרונה נמצאת במקום ה${PLACE[1 - String(T).length]}, ולכן המכנה הוא $${T}$:` }, { m: `${D(v)} = ${fr(m, T)}` }, ...simpSteps(m, T)],
  });
}

/* ======================================================================
   שלב 3 · גדול, קטן או שווה?   (הסבר כתוב, בלי סרטון)
   ====================================================================== */
// זוג מספרים להשוואה. רמה 1: עשיריות שונות. רמה 2: "מלכודת": המספר הארוך הוא הקטן, או שוויון עם אפס בסוף. רמה 3: אלפיות
function comparePair(level, whole) { // whole: מספר השלמים, כשהסיפור צריך מספרים מציאותיים
  const w = whole ?? (level === 1 ? rnd(0, 9) : rnd(0, 5));
  if (level === 1) {
    if (Math.random() < 0.3) { const a = rdec(1, 9, 1), b = F(Math.floor(a.valueOf()) + pick([-1, 1]) * rnd(1, 2)).add(F(rnd(1, 9), 10)); if (b.valueOf() > 0) return [D(a), D(b)]; }
    let t1 = rnd(1, 9), t2;
    do t2 = rnd(1, 9); while (t2 === t1);
    return [D(F(w * 10 + t1, 10)), D(F(w * 10 + t2, 10))];
  }
  const r = Math.random();
  if (r < 0.2) { const a = rdec(w, w, 1), s = D(a); return shuffle([s, `${s}0`]); } // שווים: 0.5 ו־0.50
  if (level === 2) {
    const t = rnd(2, 9), x = F(w * 10 + t, 10), y = F(w * 100 + (t - 1) * 10 + rnd(1, 9), 100); // 0.3 מול 0.25
    if (Math.random() < 0.3) { const u = rnd(1, 9); return shuffle([D(F(w * 100 + u, 100)), D(F(w * 10 + u, 10))]); } // 0.07 מול 0.7
    return shuffle([D(x), D(y)]);
  }
  const t = rnd(2, 9), x = F(w * 10 + t, 10), y = F(w * 1000 + (t - 1) * 100 + rnd(10, 99), 1000);
  if (Math.random() < 0.35) { const h = rnd(10, 98), a = F(w * 100 + h, 100), b = F(w * 1000 + h * 10 + rnd(1, 9), 1000); return shuffle([D(a), D(b)]); } // 0.45 מול 0.451
  return shuffle([D(x), D(y)]);
}
const padTo = (s, k) => { const [i, f = ''] = s.split('.'); return k ? `${i}.${f.padEnd(k, '0')}` : i; };
const nDec = s => (s.includes('.') ? s.split('.')[1].length : 0);
// המקום הראשון (משמאל) שבו המספרים שונים
function firstDiff(a, b) {
  const k = Math.max(nDec(a), nDec(b)), A = padTo(a, k), B = padTo(b, k);
  const [ai, af = ''] = A.split('.'), [bi, bf = ''] = B.split('.');
  if (+ai !== +bi) return 0;
  for (let j = 0; j < k; j++) if (af[j] !== bf[j]) return -(j + 1);
  return null;
}
function cmpSolution(a, b) {
  const va = dq(a), vb = dq(b), k = Math.max(nDec(a), nDec(b)), p = firstDiff(a, b);
  const sign = va.eq(vb) ? '=' : va.valueOf() > vb.valueOf() ? '>' : '<';
  const same = nDec(a) === nDec(b);
  const out = [{ t: same ? `בשני המספרים יש ${digWord(k)} אחרי הנקודה, אז משווים ספרה אחרי ספרה, משמאל לימין:` : 'משלימים אפסים בסוף (בכתום), כך שבשני המספרים יהיה אותו מספר של ספרות אחרי הנקודה, ומשווים ספרה אחרי ספרה, משמאל לימין:' }, { svg: pvChart([a, b], { hl: p, pad: true }) }];
  if (p === null) out.push({ t: 'כל הספרות שוות. האפס בסוף לא משנה את המספר, ולכן:' });
  else if (p === 0) out.push({ t: `כבר בשלמים יש הבדל: $${Math.floor(va.valueOf())}$ לעומת $${Math.floor(vb.valueOf())}$. לכן:` });
  else out.push({ t: `${p === -1 ? 'השלמים שווים' : p === -2 ? 'השלמים והעשיריות שווים' : 'השלמים, העשיריות והמאיות שווים'}. במקום ה${PLACE[p]} יש $${digitAt(padTo(a, k), p)}$ לעומת $${digitAt(padTo(b, k), p)}$, ולכן:` });
  out.push({ m: `${a} ${sign} ${b}` });
  return out;
}
const CMP_HINT = 'השלימו אפסים בסוף, כך שבשני המספרים יהיה אותו מספר של ספרות אחרי הנקודה. אחר כך השוו ספרה אחרי ספרה, משמאל לימין.';
const CMP_MANY = CMP_HINT.replace('בשני המספרים', 'בכל המספרים'); // כשיש יותר משני מספרים
const cmpHint1 = (a, b) => (nDec(a) === nDec(b) ? 'השוו ספרה אחרי ספרה, משמאל לימין.' : CMP_HINT);
// הרמז השני: המספרים אחרי השלמת אפסים, או (כשאין מה להשלים) מאיפה להתחיל
const cmpHint2 = (a, b) => (nDec(a) === nDec(b) ? 'בשני המספרים יש אותו מספר של ספרות אחרי הנקודה. השוו קודם את השלמים, ואם הם שווים, את העשיריות.' : `אחרי שמשלימים אפסים:\n$${a} = ${padTo(a, Math.max(nDec(a), nDec(b)))}$\n$${b} = ${padTo(b, Math.max(nDec(a), nDec(b)))}$`);

function compare(level, ctx = {}) {
  const t = kind(ctx, 'cmp', level === 1 ? ['sign', 'line', 'same'] : level === 2 ? ['sign', 'extreme', 'story', 'line'] : ['order', 'extreme', 'between', 'line', 'sign']);
  if (t === 'sign') {
    const [a, b] = comparePair(level);
    const va = dq(a), vb = dq(b), right = va.eq(vb) ? `${a} = ${b}` : va.valueOf() > vb.valueOf() ? `${a} > ${b}` : `${a} < ${b}`;
    const all = [`${a} > ${b}`, `${a} < ${b}`, `${a} = ${b}`];
    return cho({
      prompt: `איזה סימן מתאים בין $${a}$ ל־$${b}$?`, choices: all, correct: all.indexOf(right), check: { stmt: true },
      hints: [cmpHint1(a, b), cmpHint2(a, b)],
      solution: cmpSolution(a, b),
    });
  }
  if (t === 'same') {
    const a = rdec(0, 9, rnd(1, 2)), s = D(a);
    const mode = pick(['zero', 'zero', 'shift']);
    const b = mode === 'zero' ? `${s}0` : D(Q.of(a).div(10)); // 0.6 ו־0.60, או 0.6 ו־0.06
    const yes = mode === 'zero';
    return cho({
      prompt: `האם $${s}$ ו־$${b}$ שווים?`, choiceMath: false,
      choices: ['כן, הם שווים', 'לא, הם לא שווים'], correct: yes ? 0 : 1, check: { same: [dq(s), dq(b)] },
      hints: [CMP_HINT, 'אפס בסוף, אחרי כל הספרות שאחרי הנקודה, לא משנה את המספר. אבל אפס שנכנס באמצע מזיז ספרות למקום אחר.'],
      solution: [{ svg: pvChart([s, b], { pad: true }) }, { t: yes ? `כל ספרה נמצאת באותו מקום בשני המספרים. האפס בסוף לא משנה כלום.` : `בטבלה רואים שהספרות זזו מקום: ב־$${b}$ הן נמצאות במקום אחר, ולכן המספר קטן פי 10.` }, { m: yes ? `${s} = ${b}` : `${s} > ${b}` }],
    });
  }
  if (t === 'extreme') {
    // ארבעה מספרים עם אותן ספרות, במקומות שונים
    const w = rnd(0, 3), d1 = rnd(1, 8), d2 = rnd(1, 9);
    const base = [`${w}.${d1}${d2}`, `${w}.${d1 + 1}`, `${w}.${d1}0${d2}`, `${w}.0${d1}${d2}`, `${w}.${d1}${d2}${rnd(1, 9)}`];
    const vals = [...new Map(base.map(s => [D(dq(s)), dq(s)])).entries()];
    const pickd = shuffle(vals).slice(0, 4);
    const wantMax = level === 3 ? Math.random() < 0.5 : true;
    const ext = pickd.reduce((m, x) => (wantMax ? (x[1].valueOf() > m[1].valueOf() ? x : m) : (x[1].valueOf() < m[1].valueOf() ? x : m)));
    const sh = shuffle(pickd.map(x => x[0]));
    return cho({
      prompt: wantMax ? 'איזה מספר הכי גדול?' : 'איזה מספר הכי קטן?',
      choices: sh, correct: sh.indexOf(ext[0]), check: wantMax ? { max: true } : { min: true },
      hints: [CMP_MANY, 'קודם משווים את הספרה הראשונה אחרי הנקודה, כלומר את העשיריות. אם העשיריות שוות, משווים את המאיות.'],
      solution: [{ t: 'משלימים אפסים, כך שלכולם יהיה אותו מספר של ספרות אחרי הנקודה:' }, { svg: pvChart(sh, { pad: true }) }, { t: `המספר הכי ${wantMax ? 'גדול' : 'קטן'} הוא $${ext[0]}$.` }],
    });
  }
  if (t === 'order') {
    const w = rnd(0, 3), d1 = rnd(2, 8), d2 = rnd(1, 9);
    const set = shuffle([`${w}.${d1}`, `${w}.${d1 - 1}${d2}`, `${w}.${d1}0${d2}`, `${w}.0${d1}`, `${w}.${d1}${d2}`]).slice(0, 3);
    const uniq = [...new Set(set.map(s => D(dq(s))))];
    if (uniq.length < 3) return compare(level, ctx);
    const asc = uniq.slice().sort((x, y) => dq(x).valueOf() - dq(y).valueOf());
    const chain = arr => arr.join(' < ');
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(p => chain(p.map(i => asc[i])));
    const byLen = chain(asc.slice().sort((x, y) => x.length - y.length || x.localeCompare(y))); // הסדר "לפי האורך": המלכודת
    return cho({
      prompt: (([x, y, z]) => `איך מסדרים את המספרים $${x}$, $${y}$ ו־$${z}$ מהקטן אל הגדול?`)(shuffle(asc)),
      ...chooseS(chain(asc), shuffle([byLen, ...perms.slice(1)])), check: { stmt: true },
      hints: [CMP_MANY, 'מצאו קודם את המספר הקטן מכולם.'],
      solution: [{ t: 'משלימים אפסים בסוף (בכתום), ומשווים ספרה אחרי ספרה, משמאל לימין:' }, { svg: pvChart(asc, { pad: true }) }, { t: 'מהקטן אל הגדול:' }, { m: chain(asc) }],
    });
  }
  if (t === 'between') {
    const W = rnd(0, 4), tt = rnd(1, 8), lo = F(W * 10 + tt, 10), hi = lo.add(F(1, 10)), u = rnd(1, 9), right = lo.add(F(u, 100));
    const ls = D(lo), hs = D(hi);
    const cands = [`${W}.${u}${tt}`, D(hi.add(F(u, 100))), `${W}.0${tt}${u}`, D(F(W * 10 + u, 10)), D(lo.mul(10)), `${W + 1}.${tt}${u}`, D(lo.add(F(u, 1000)).sub(F(1, 10)))]
      .filter(c => c && !/^-/.test(c)).map(c => [D(dq(c)), dq(c)]).filter(([, v]) => v.valueOf() > 0 && !(v.valueOf() > lo.valueOf() && v.valueOf() < hi.valueOf()));
    return cho({
      prompt: `איזה מספר נמצא בין $${ls}$ לבין $${hs}$?`,
      ...chooseV([D(right), right], shuffle(cands)), check: { between: [lo, hi] },
      hints: [`כתבו את שני המספרים עם שתי ספרות אחרי הנקודה: $${padTo(ls, 2)}$ ו־$${padTo(hs, 2)}$. אילו מספרים יש ביניהם?`, `כל המספרים שביניהם מתחילים ב־$${ls}$, ויש להם עוד ספרה (לא $0$) אחרי ה־$${tt}$.`],
      solution: [{ t: 'כותבים את שני המספרים עם שתי ספרות אחרי הנקודה:' }, { m: `${ls} = ${padTo(ls, 2)}` }, { m: `${hs} = ${padTo(hs, 2)}` }, { t: `ביניהם נמצאים $${D(lo.add(F(1, 100)))}$, $${D(lo.add(F(2, 100)))}$ וכן הלאה, עד $${D(lo.add(F(9, 100)))}$.` }, { svg: decLine(lo, hi, F(1, 100), { marks: [{ v: right, lab: D(right) }] }) }, { m: `${ls} < ${D(right)} < ${hs}` }],
    });
  }
  if (t === 'story') {
    const tpl = pick(['jump', 'run', 'weight', 'bottle']);
    const [a, b] = comparePair(2, { jump: rnd(2, 4), run: rnd(9, 12), weight: rnd(1, 2), bottle: rnd(0, 1) }[tpl]), va = dq(a), vb = dq(b), eq = va.eq(vb);
    let prompt, names, sameTxt, wantMax;
    if (tpl === 'jump' || tpl === 'run') {
      const [p1, p2] = kidPair(), f = p1.f;
      names = [p1.n, p2.n];
      if (tpl === 'jump') { prompt = `בתחרות קפיצה לרוחק, ${p1.n} ${g(p1, 'קפץ', 'קפצה')} $${a}$ מטר, ו${p2.n} ${g(p2, 'קפץ', 'קפצה')} $${b}$ מטר. מי ${f ? 'קפצה' : 'קפץ'} רחוק יותר?`; sameTxt = f ? 'שתיהן קפצו אותו מרחק' : 'שניהם קפצו אותו מרחק'; wantMax = true; }
      else { prompt = `בריצה של 60 מטר, ${p1.n} ${g(p1, 'רץ', 'רצה')} $${a}$ שניות, ו${p2.n} ${g(p2, 'רץ', 'רצה')} $${b}$ שניות. מי ${f ? 'הייתה מהירה' : 'היה מהיר'} יותר?`; sameTxt = f ? 'שתיהן רצו באותה מהירות' : 'שניהם רצו באותה מהירות'; wantMax = false; }
    } else if (tpl === 'weight') {
      names = ['שקית הקמח', 'שקית הסוכר'];
      prompt = `שקית קמח שוקלת $${a}$ קילוגרם, ושקית סוכר שוקלת $${b}$ קילוגרם. איזו שקית כבדה יותר?`; sameTxt = 'הן שוקלות אותו דבר'; wantMax = true;
    } else {
      names = ['הבקבוק הכחול', 'הבקבוק האדום'];
      prompt = `בבקבוק הכחול יש $${a}$ ליטר מים, ובבקבוק האדום יש $${b}$ ליטר מים. באיזה בקבוק יש יותר מים?`; sameTxt = 'בשניהם יש אותה כמות'; wantMax = true;
    }
    const winner = eq ? sameTxt : (wantMax ? va.valueOf() > vb.valueOf() : va.valueOf() < vb.valueOf()) ? names[0] : names[1];
    const choices = [...names, sameTxt];
    return cho({
      prompt, choiceMath: false, choices, correct: choices.indexOf(winner), check: { who: { vals: [va, vb], want: wantMax ? 'max' : 'min', names, same: sameTxt } },
      hints: [cmpHint1(a, b), tpl === 'run' ? 'בריצה, מי שרץ פחות שניות הוא המהיר יותר.' : cmpHint2(a, b)],
      solution: [...cmpSolution(a, b), { t: eq ? `המספרים שווים: ${sameTxt}.` : tpl === 'run' ? `מי שרץ פחות שניות הוא המהיר יותר, ולכן התשובה היא: ${winner}.` : `לכן התשובה היא: ${winner}.` }],
    });
  }
  // line: איזה מספר מסמנת הנקודה?
  const hund = level === 3 && Math.random() < 0.6;
  const lo = hund ? rdec(0, 3, 1) : F(level === 1 ? rnd(0, 3) : rnd(0, 9)), step = hund ? F(1, 100) : F(1, 10), hi = lo.add(step.mul(10));
  const k = rnd(1, 9), v = lo.add(step.mul(k));
  return num({
    prompt: 'איזה מספר מסמנת הנקודה על ישר המספרים?', strict: true,
    visual: decLine(lo, hi, step, { lab: level === 1 ? 'mid' : 'ends', marks: [{ v }] }),
    answer: v, check: { val: J(v) },
    known: [{ v: lo.add(step.mul(k + 1)), msg: `סופרים כמה קטעים יש מ־${D(lo)} עד הנקודה, ולא כמה קווים.` }, { v: lo.add(step.mul(k).div(10)), msg: `בדקו כמה שווה כל קטע: בין ${D(lo)} לבין ${D(hi)} יש 10 קטעים, ולכן כל קטע הוא ${hund ? 'מאית' : 'עשירית'}, ${D(step)}.` }, { v: hi.sub(step.mul(k)), msg: `סופרים את הקטעים מ־${D(lo)} ימינה, ולא מ־${D(hi)} שמאלה.` }],
    hints: [`בין $${D(lo)}$ לבין $${D(hi)}$ יש 10 קטעים שווים. כל קטע הוא ${hund ? 'מאית' : 'עשירית'}: $${D(step)}$.`, `הנקודה נמצאת ${k === 1 ? 'קטע אחד' : `$${k}$ קטעים`} אחרי $${D(lo)}$.`],
    solution: [{ t: `כל קטע הוא $${D(step)}$, והנקודה נמצאת ${k === 1 ? 'קטע אחד' : `$${k}$ קטעים`} אחרי $${D(lo)}$:` }, { m: `${D(lo)} + ${k} * ${D(step)} = ${D(v)}` }],
  });
}

/* ======================================================================
   שלב 4 · חיבור וחיסור   (סרטון: 5.73 − 0.0821, נקודה מתחת לנקודה ואפסים בסוף)
   ====================================================================== */
// טעות נפוצה: מיישרים את הספרות מימין, ולא את הנקודות. 3.5 + 1.27 ← 1.62
function misAligned(a, b, op) {
  const pa = decs(a), pb = decs(b);
  if (pa === pb) return null;
  const k = Math.max(pa, pb), A = Q.of(a).mul(10 ** pa).valueOf(), B = Q.of(b).mul(10 ** pb).valueOf();
  const r = op === '+' ? A + B : A - B;
  return r > 0 ? F(r, 10 ** k) : null;
}
const MIS_MSG = 'נראה שהספרות יושרו מימין, ולא לפי הנקודה. כתבו את המספרים זה מתחת לזה כך שהנקודות יהיו אחת מתחת לשנייה, והשלימו אפסים בסוף.';
// עוד טעויות נפוצות: נקודה שנשכחה, חיבור שעובר את השלם בלי להעביר (3.7 + 2.6 ← 5.13), וחיסור של הספרה הקטנה מהגדולה בכל טור (5.2 - 2.7 ← 3.5)
function colSlips(a, b, op, r) {
  const k = Math.max(decs(a), decs(b)), T = 10 ** k, A = Q.of(a).mul(T).valueOf(), B = Q.of(b).mul(T).valueOf(), out = [];
  if (!k) return out;
  if (op === '+') {
    const f = (A % T) + (B % T), whole = Math.floor(A / T) + Math.floor(B / T);
    if (f >= T) out.push({ v: F(whole * T * 10 + f, T * 10), msg: `${T} ${k === 1 ? 'עשיריות' : k === 2 ? 'מאיות' : 'אלפיות'} הן שלם אחד. מעבירים אותו לשלמים, ולא כותבים עוד ספרה אחרי הנקודה.` });
  } else {
    let v = 0;
    for (let i = 0, x = A, y = B; x > 0 || y > 0; i++, x = Math.floor(x / 10), y = Math.floor(y / 10)) v += Math.abs((x % 10) - (y % 10)) * 10 ** i;
    out.push({ v: F(v, T), msg: 'בטור שבו הספרה למעלה קטנה מהספרה שמתחתיה לא הופכים את הסדר, אלא פורטים מהטור שמשמאל.' });
  }
  out.push({ v: Q.of(r).mul(T), msg: 'חסרה נקודה. היא יורדת לתשובה, בדיוק מתחת לנקודות שמעליה.' });
  return out;
}
function addSubSol(a, b, op, r, end) {
  const pad = decs(a) !== decs(b);
  return [
    { t: pad ? 'כותבים את המספרים זה מתחת לזה, נקודה מתחת לנקודה, ומשלימים אפסים בסוף (בכתום):' : 'כותבים את המספרים זה מתחת לזה, נקודה מתחת לנקודה:' },
    { svg: colOp(a, b, op, r) },
    { t: `${op === '+' ? 'מחברים' : 'מחסרים'} כמו במספרים רגילים, טור אחרי טור מימין, ומורידים את הנקודה לתשובה.` },
    { m: end || `${D(a)} ${op} ${D(b)} = ${D(r)}` },
  ];
}
function addSub(level, ctx = {}) {
  const t = kind(ctx, 'as', level === 1 ? ['add', 'sub', 'add', 'sub'] : level === 2 ? ['add2', 'sub2', 'money'] : ['sub3', 'money', 'length', 'missing']);
  if (t === 'add' || t === 'add2') {
    let a, b;
    if (t === 'add') { const k = Math.random() < 0.7 ? 1 : 2; a = rdec(0, 9, k); b = rdec(0, 9, k); }
    else if (Math.random() < 0.25) { a = F(rnd(2, 20)); b = rdec(0, 9, rnd(1, 2)); }
    else { a = rdec(0, 20, 1); b = rdec(0, 9, 2); }
    if (Math.random() < 0.5) [a, b] = [b, a];
    const r = a.add(b);
    return num({
      prompt: `חשבו:\n$${D(a)} + ${D(b)}$`, answer: r, check: { val: `${J(a)} + ${J(b)}` },
      known: [{ v: misAligned(a, b, '+'), msg: MIS_MSG }, ...colSlips(a, b, '+', r)].filter(k => k.v),
      hints: ['כתבו את המספרים זה מתחת לזה, נקודה מתחת לנקודה.', decs(a) !== decs(b) ? `השלימו אפסים בסוף: $${padTo(D(a), Math.max(decs(a), decs(b)))} + ${padTo(D(b), Math.max(decs(a), decs(b)))}$.` : 'חברו טור אחרי טור, מימין לשמאל, ואל תשכחו להעביר לטור הבא כשהסכום עובר את 9.'],
      solution: addSubSol(a, b, '+', r),
    });
  }
  if (t === 'sub' || t === 'sub2' || t === 'sub3') {
    let a, b;
    if (t === 'sub') { const k = Math.random() < 0.7 ? 1 : 2; a = rdec(2, 9, k); b = rdec(0, Math.floor(a.valueOf()) - 1, k); }
    else if (t === 'sub2') {
      if (Math.random() < 0.35) { a = F(rnd(3, 12)); b = rdec(1, a.valueOf() - 1, rnd(1, 2)); }
      else { a = rdec(2, 15, pick([1, 2])); b = rdec(0, Math.floor(a.valueOf()) - 1, decs(a) === 1 ? 2 : 1); }
    } else {
      if (Math.random() < 0.4) { a = F(pick([10, 20, 5, 8])); b = rdec(1, a.valueOf() - 1, 2); }
      else { a = rdec(3, 12, pick([1, 2])); b = rdec(0, 2, 3); }
    }
    const r = a.sub(b);
    const wholeMinus = a.isInt() ? F(a.valueOf() - Math.floor(b.valueOf())).add(b.sub(Math.floor(b.valueOf()))) : null; // 6 − 2.4 ← 4.4
    return num({
      prompt: `חשבו:\n$${D(a)} - ${D(b)}$`, answer: r, check: { val: `${J(a)} - ${J(b)}` },
      known: [{ v: misAligned(a, b, '-'), msg: MIS_MSG }, { v: wholeMinus, msg: `צריך לחסר גם את הספרות שאחרי הנקודה. בשביל זה כותבים ${padTo(D(a), decs(b))} במקום ${D(a)}, ופורטים.` }, ...colSlips(a, b, '-', r)].filter(k => k.v),
      hints: [`כתבו את המספרים זה מתחת לזה, נקודה מתחת לנקודה${decs(a) === decs(b) ? '' : ', והשלימו אפסים בסוף'}.`, a.isInt() ? `ב־$${D(a)}$ הנקודה "מסתתרת" בסוף, ומשלימים אפסים:\n$${D(a)} = ${padTo(D(a), decs(b))}$\nאחר כך מחסרים, עם פריטה (השאלה), כמו בסרטון.` : 'אם הספרה למעלה קטנה מהספרה שמתחתיה, פורטים (שואלים) מהטור שמשמאל, כמו בסרטון.'],
      solution: addSubSol(a, b, '-', r),
    });
  }
  if (t === 'money') {
    const p = kid(), sum = Math.random() < 0.5;
    if (sum) {
      const [i1, i2] = shuffle([['מחברת', 3, 15], ['עט', 2, 9], ['ספר', 25, 60], ['מספריים', 5, 18], ['קלמר', 12, 40], ['דבק', 3, 9]]).slice(0, 2);
      const x = price(i1[1], i1[2]), y = price(i2[1], i2[2]), r = x.add(y);
      return num({
        prompt: `${p.n} ${g(p, 'קנה', 'קנתה')} ${i1[0]} ב־$${fix(x, 2)}$ ₪ ו${i2[0]} ב־$${fix(y, 2)}$ ₪. כמה ${g(p, 'הוא שילם', 'היא שילמה')} בסך הכול?`,
        label: 'בסך הכול:', ...shekels(r), check: { val: `${J(x)} + ${J(y)}` },
        hints: ['מחברים את שני המחירים, נקודה מתחת לנקודה.', `התרגיל הוא:\n$${fix(x, 2)} + ${fix(y, 2)}$`],
        solution: addSubSol(x, y, '+', r, `${fix(x, 2)} + ${fix(y, 2)} = ${fix(r, 2)}`),
      });
    }
    const bill = pick([20, 50, 100, 50]), x = price(Math.round(bill * 0.3), bill - 1), r = F(bill).sub(x);
    return num({
      prompt: `${p.n} ${g(p, 'קנה', 'קנתה')} בחנות דברים ב־$${fix(x, 2)}$ ₪, ו${g(p, 'שילם', 'שילמה')} בשטר של $${bill}$ ₪. כמה עודף ${g(p, 'הוא קיבל', 'היא קיבלה')}?`,
      label: 'העודף:', ...shekels(r), check: { val: `${bill} - ${J(x)}` },
      known: [{ v: F(bill - Math.floor(x.valueOf())).add(x.sub(Math.floor(x.valueOf()))), msg: `צריך לחסר גם את האגורות. בשביל זה כותבים ${bill}.00 במקום ${bill}.` }],
      hints: [`העודף הוא $${bill} - ${fix(x, 2)}$.`, `כתבו $${bill}$ כ־$${bill}.00$, ואז חסרו נקודה מתחת לנקודה.`],
      solution: addSubSol(F(bill), x, '-', r, `${bill} - ${fix(x, 2)} = ${fix(r, 2)}`),
    });
  }
  if (t === 'length') {
    const a = rdec(2, 6, 1), b = rdec(0, Math.floor(a.valueOf()) - 1, 2), r = a.sub(b);
    const it = pick([['חבל', 'חתכו ממנו'], ['סרט מתנה', 'גזרו ממנו'], ['צינור', 'חתכו ממנו']]);
    return num({
      prompt: `אורכו של ${it[0]} הוא $${D(a)}$ מטר. ${it[1]} חתיכה באורך $${D(b)}$ מטר. כמה מטרים נשארו?`,
      label: 'נשארו:', suffix: 'מטר', answer: r, check: { val: `${J(a)} - ${J(b)}` },
      known: [{ v: misAligned(a, b, '-'), msg: MIS_MSG }],
      hints: [`מחסרים: $${D(a)} - ${D(b)}$.`, `השלימו אפס: $${padTo(D(a), 2)} - ${D(b)}$.`],
      solution: addSubSol(a, b, '-', r),
    });
  }
  // missing: איזה מספר חסר?
  const a = rdec(1, 8, pick([1, 2])), c = F(Math.ceil(a.valueOf()) + rnd(1, 5)), r = c.sub(a);
  return num({
    prompt: `איזה מספר חסר?\n$${D(a)} + ? = ${D(c)}$`, label: 'המספר החסר:', answer: r, check: { val: `${J(c)} - ${J(a)}` },
    hints: [`מה צריך להוסיף ל־$${D(a)}$ כדי להגיע ל־$${D(c)}$? כדי למצוא את זה, מחסרים את $${D(a)}$ מ־$${D(c)}$.`, `התרגיל הוא:\n$${D(c)} - ${D(a)}$`],
    solution: [...addSubSol(c, a, '-', r), { ok: `בדיקה: $${D(a)} + ${D(r)} = ${D(c)}$ ✓` }],
  });
}

/* ======================================================================
   שלב 5 · כפל וחילוק ב־10, 100 ו־1000   (סרטון: 99.061 · 10 = 990.61, ו־99.061 : 100 = 0.99061)
   ====================================================================== */
const UNITS = [
  { q: v => `כמה סנטימטרים הם $${D(v)}$ מטר?`, f: 100, dir: 'r', suf: 'סנטימטרים', gen: () => rdec(0, 4, pick([1, 2])), why: 'במטר אחד יש $100$ סנטימטרים, ולכן כופלים ב־$100$.' },
  { q: v => `כמה מטרים הם $${D(v)}$ סנטימטרים?`, f: 100, dir: 'l', suf: 'מטר', gen: () => F(pick([rnd(101, 399), rnd(11, 99), rnd(2, 9)])), why: 'במטר אחד יש $100$ סנטימטרים, ולכן מחלקים ב־$100$.' },
  { q: v => `כמה גרם הם $${D(v)}$ קילוגרם?`, f: 1000, dir: 'r', suf: 'גרם', gen: () => rdec(0, 5, pick([1, 2])), why: 'בקילוגרם אחד יש $1000$ גרם, ולכן כופלים ב־$1000$.' },
  { q: v => `כמה קילוגרם הם $${D(v)}$ גרם?`, f: 1000, dir: 'l', suf: 'קילוגרם', gen: () => F(pick([rnd(11, 99) * 10 + pick([0, 5]), rnd(101, 999), rnd(1001, 2999)])), why: 'בקילוגרם אחד יש $1000$ גרם, ולכן מחלקים ב־$1000$.' },
  { q: v => `כמה מטרים הם $${D(v)}$ קילומטר?`, f: 1000, dir: 'r', suf: 'מטר', gen: () => rdec(1, 9, 1), why: 'בקילומטר אחד יש $1000$ מטרים, ולכן כופלים ב־$1000$.' },
  { q: v => `כמה שקלים הם $${D(v)}$ אגורות?`, f: 100, dir: 'l', suf: '₪', gen: () => F(pick([rnd(11, 99), rnd(101, 999)])), why: 'בשקל אחד יש $100$ אגורות, ולכן מחלקים ב־$100$.' },
];
function powSol(x, f, dir, r) {
  const k = Math.log10(f), [ip, fp = ''] = D(x).split('.');
  const padded = dir === 'r' ? fp.length < k : ip.length - k < 1; // האם חסרות ספרות, ומשלימים אפסים
  return [
    { t: `${dir === 'r' ? 'כופלים' : 'מחלקים'} ב־$${f}$: הנקודה זזה ${placesWord(k)} ${dir === 'r' ? 'ימינה' : 'שמאלה'}, מקום אחד לכל אפס.${padded ? ' חסרות ספרות, אז משלימים אפסים (בכתום).' : ''}` },
    { svg: shiftPic(D(x), k, dir) },
    { m: `${D(x)} ${dir === 'r' ? '*' : ':'} ${f} = ${D(r)}` },
  ];
}
function powKnown(x, f, dir) {
  const wrongDir = dir === 'r' ? Q.of(x).div(f) : Q.of(x).mul(f);
  const r = dir === 'r' ? Q.of(x).mul(f) : Q.of(x).div(f);
  return [
    { v: wrongDir, msg: dir === 'r' ? 'הנקודה זזה לכיוון הלא נכון: כשכופלים ב־10, 100 או 1000, המספר גדל, והנקודה זזה ימינה.' : 'הנקודה זזה לכיוון הלא נכון: כשמחלקים, המספר נעשה קטן יותר, והנקודה זזה שמאלה.' },
    { v: r.mul(10), msg: `כמה אפסים יש ב־${f}? הנקודה זזה מקום אחד לכל אפס.` },
    { v: r.div(10), msg: `כמה אפסים יש ב־${f}? הנקודה זזה מקום אחד לכל אפס.` },
  ];
}
function pow10(level, ctx = {}) {
  const t = kind(ctx, 'pw', level === 1 ? ['mul', 'div', 'mul', 'div'] : level === 2 ? ['mul', 'div', 'which', 'units'] : ['div', 'units', 'which', 'mul']);
  if (t === 'mul' || t === 'div') {
    const f = level === 1 ? pick([10, 100]) : pick([10, 100, 1000, 100]), dir = t === 'mul' ? 'r' : 'l', k = Math.log10(f);
    let x;
    if (dir === 'r') x = level === 1 ? rdec(0, 20, rnd(1, 2)) : pick([rdec(0, 9, rnd(1, 3)), rdec(0, 0, 1), F(rnd(2, 40))]);
    else if (level === 1) x = pick([F(rnd(11, 99)), rdec(10, 99, 1), F(rnd(101, 999))]);
    else do x = pick([rdec(0, 99, 1), F(rnd(2, 9)), F(rnd(11, 99)), rdec(0, 9, 2)]); while (decs(x) + k > 4); // בלי יותר מארבע ספרות אחרי הנקודה
    const r = dir === 'r' ? x.mul(f) : x.div(f);
    return num({
      prompt: `חשבו:\n$${D(x)} ${dir === 'r' ? '*' : ':'} ${f}$`, answer: r, check: { val: `${J(x)} ${dir === 'r' ? '*' : '/'} ${f}` },
      known: powKnown(x, f, dir),
      hints: [`ב־$${f}$ יש ${zeros(k)}, ולכן הנקודה זזה ${placesWord(k)}. ${dir === 'r' ? 'בכפל המספר גדל, ולכן היא זזה ימינה.' : 'בחילוק המספר נעשה קטן יותר, ולכן היא זזה שמאלה.'}`, x.isInt() ? `ב־$${D(x)}$ הנקודה "מסתתרת" בסוף:\n$${D(x)} = ${D(x)}.0$` : 'אם חסרות ספרות, משלימים אפסים.'],
      solution: powSol(x, f, dir, r),
    });
  }
  if (t === 'which') {
    const f = pick([10, 100, 1000]), dir = Math.random() < 0.5 ? 'r' : 'l', x = rdec(1, 30, rnd(1, 2)), r = dir === 'r' ? x.mul(f) : x.div(f);
    const opts = [10, 100, 1000, 10000];
    const ch = shuffle(opts.map(String));
    return cho({
      prompt: `באיזה מספר צריך ${dir === 'r' ? 'לכפול' : 'לחלק'}?\n$${D(x)} ${dir === 'r' ? '*' : ':'} ? = ${D(r)}$`,
      choices: ch, correct: ch.indexOf(String(f)), check: { ratio: F(f) },
      hints: ['כמה מקומות זזה הנקודה? כל מקום הוא אפס אחד.', `הנקודה זזה ${placesWord(Math.log10(f))} ${dir === 'r' ? 'ימינה' : 'שמאלה'}.`],
      solution: [...powSol(x, f, dir, r).slice(1), { t: `הנקודה זזה ${placesWord(Math.log10(f))}, ולכן ${dir === 'r' ? 'כפלו' : 'חילקו'} ב־$${f}$: ${zeros(Math.log10(f))}.` }],
    });
  }
  // units: המרת יחידות מידה
  const u = pick(UNITS), x = u.gen(), r = u.dir === 'r' ? x.mul(u.f) : x.div(u.f);
  return num({
    prompt: u.q(x), label: 'התשובה:', suffix: u.suf, answer: r, check: { val: `${J(x)} ${u.dir === 'r' ? '*' : '/'} ${u.f}` },
    known: powKnown(x, u.f, u.dir),
    hints: [u.why, `הנקודה זזה ${placesWord(Math.log10(u.f))} ${u.dir === 'r' ? 'ימינה' : 'שמאלה'}.`],
    solution: [{ t: u.why }, ...powSol(x, u.f, u.dir, r)],
  });
}

/* ======================================================================
   שלב 6 · כפל שברים עשרוניים   (סרטון: 75.18 · 0.97, מתעלמים מהנקודות וסופרים ספרות)
   ====================================================================== */
const intOf = v => Q.of(v).mul(10 ** decs(v)).valueOf(); // 7.5 ← 75
// כפל של שני מספרים שלמים, עם פירוק כשהשני דו־ספרתי: 75 · 12 = 75 · 10 + 75 · 2
function intMulLine(A, B) {
  if (A < 10 || B < 10) return { m: `${A} * ${B} = ${A * B}` };
  const [x, y] = B < A ? [A, B] : [B, A], tens = Math.floor(y / 10) * 10, ones = y % 10;
  if (!ones) return { m: `${x} * ${y} = ${x * y}` };
  return { m: `${x} * ${y} = ${x} * ${tens} + ${x} * ${ones} = ${x * tens} + ${x * ones} = ${x * y}` };
}
function mulSol(a, b, r, end) {
  const A = intOf(a), B = intOf(b), pa = decs(a), pb = decs(b), k = pa + pb, P = A * B;
  const raw = String(P).padStart(k + 1, '0'), withPt = k ? `${raw.slice(0, -k)}.${raw.slice(-k)}` : raw;
  const lead = String(P).length < k, zeroFirst = String(P).length === k, trail = k && /0$/.test(withPt);
  return [
    { t: `מתעלמים מהנקודות וכופלים כמו במספרים רגילים:` },
    intMulLine(A, B),
    { t: `סופרים ספרות אחרי הנקודה: ${pa ? `ב־$${D(a)}$ יש ${digWord(pa)}` : `ב־$${D(a)}$ אין`}, ${pb ? `וב־$${D(b)}$ יש ${digWord(pb)}` : `וב־$${D(b)}$ אין`}. ביחד ${digWord(k)}, ולכן גם בתשובה ${digWord(k)} אחרי הנקודה${lead ? '. חסרות ספרות, אז משלימים אפסים מקדימה, כמו בסרטון' : zeroFirst ? ', ולפני הנקודה כותבים $0$' : ''}: $${withPt}$${trail ? (/00$/.test(withPt) ? ', ואת האפסים שבסוף אפשר למחוק' : ', ואת האפס שבסוף אפשר למחוק') : ''}.` },
    { m: end || `${D(a)} * ${D(b)} = ${D(r)}` },
  ];
}
function mulKnown(a, b) {
  const r = Q.of(a).mul(b);
  return [{ v: r.mul(10), msg: 'בדקו כמה ספרות יש אחרי הנקודה בשני המספרים יחד: בתשובה צריך בדיוק אותו מספר של ספרות אחרי הנקודה.' }, { v: r.div(10), msg: 'בדקו כמה ספרות יש אחרי הנקודה בשני המספרים יחד: בתשובה צריך בדיוק אותו מספר של ספרות אחרי הנקודה.' }];
}
function mul(level, ctx = {}) {
  const t = kind(ctx, 'mu', level === 1 ? ['byWhole', 'tenths', 'pickOne'] : level === 2 ? ['tenths', 'general', 'money', 'byWhole'] : ['general', 'money', 'area', 'general']);
  if (t === 'byWhole' || t === 'tenths' || t === 'general') {
    let a, b;
    if (t === 'byWhole') { a = rdec(0, level === 1 ? 4 : 12, level === 1 ? 1 : pick([1, 2])); b = F(rnd(2, 9)); }
    else if (t === 'tenths') { a = rdec(0, level === 1 ? 0 : 2, 1); b = rdec(0, 0, 1); }
    else {
      do { a = rdec(0, 12, pick([1, 2])); b = rdec(0, 3, 1); } while (intOf(a) * intOf(b) > 9999 || intOf(a) > 999 || intOf(a) < 2);
      if (level === 3 && Math.random() < 0.3) { a = rdec(0, 0, 2); b = rdec(0, 0, 1); }
    }
    if (Math.random() < 0.5) [a, b] = [b, a];
    const r = a.mul(b);
    return num({
      prompt: `חשבו:\n$${D(a)} * ${D(b)}$`, answer: r, check: { val: `${J(a)} * ${J(b)}` },
      known: mulKnown(a, b),
      hints: [`מתעלמים מהנקודות וכופלים:\n$${intOf(a)} * ${intOf(b)}$`, `סופרים כמה ספרות יש אחרי הנקודה בשני המספרים יחד: ${digWord(decs(a) + decs(b))}.`],
      solution: mulSol(a, b, r),
    });
  }
  if (t === 'pickOne') {
    const a = rdec(0, 0, 1), b = rdec(0, 0, 1), r = a.mul(b);
    return cho({
      prompt: `מה התוצאה של התרגיל?\n$${D(a)} * ${D(b)}$`,
      ...chooseV([D(r), r], [[D(r.mul(10)), r.mul(10)], [D(r.mul(100)), r.mul(100)], [D(r.div(10)), r.div(10)]]), check: { eq: r },
      hints: [`מתעלמים מהנקודות וכופלים:\n$${intOf(a)} * ${intOf(b)} = ${intOf(a) * intOf(b)}$`, 'בכל אחד מהמספרים יש ספרה אחת אחרי הנקודה, ולכן בתשובה צריך שתי ספרות אחרי הנקודה.'],
      solution: mulSol(a, b, r),
    });
  }
  if (t === 'money') {
    const it = pick([['קילו עגבניות', 'קילו'], ['קילו תפוחים', 'קילו'], ['קילו בננות', 'קילו'], ['מטר בד', 'מטר']]);
    const x = price(3, 12), w = level === 2 ? F(rnd(2, 5)) : pick([F(3, 2), F(5, 2), F(rnd(2, 5)), F(rnd(11, 29), 10)]), r = x.mul(w), p = kid();
    return num({
      prompt: `${it[0]} עולה $${fix(x, 2)}$ ₪. ${p.n} ${g(p, 'קנה', 'קנתה')} $${D(w)}$ ${it[1]}. כמה ${g(p, 'הוא שילם', 'היא שילמה')}?`,
      label: 'המחיר:', ...shekels(r), check: { val: `${J(x)} * ${J(w)}` },
      known: mulKnown(x, w),
      hints: [`כופלים את המחיר בכמות:\n$${D(x)} * ${D(w)}$`, `מתעלמים מהנקודות וכופלים:\n$${intOf(x)} * ${intOf(w)}$\nאחר כך סופרים ספרות אחרי הנקודה.`],
      solution: mulSol(x, w, r, `${D(x)} * ${D(w)} = ${fix(r, 2)}`),
    });
  }
  // area: שטח של מלבן
  const a = rdec(2, 8, 1), b = rdec(1, 5, 1), r = a.mul(b);
  return num({
    prompt: `גינה מלבנית באורך $${D(a)}$ מטר וברוחב $${D(b)}$ מטר. מה השטח שלה? (שטח של מלבן: אורך כפול רוחב)`,
    label: 'השטח:', suffix: 'מ״ר', answer: r, check: { val: `${J(a)} * ${J(b)}` },
    known: mulKnown(a, b),
    hints: [`השטח הוא:\n$${D(a)} * ${D(b)}$`, `מתעלמים מהנקודות וכופלים:\n$${intOf(a)} * ${intOf(b)}$\nבשני המספרים יחד יש שתי ספרות אחרי הנקודה.`],
    solution: mulSol(a, b, r),
  });
}

/* ======================================================================
   שלב 7 · חילוק במספר שלם   (סרטון: 103.075 : 25 = 4.123, הנקודה עולה למנה)
   ====================================================================== */
function divWholeSol(A, d, q, end) {
  const added = Math.max(0, decs(q) - decs(A));
  return [
    { t: 'מחלקים בחילוק ארוך, ספרה אחרי ספרה. את הנקודה מעלים לתשובה, בדיוק מעל הנקודה של המספר שמחלקים:' },
    { svg: longDiv(D(A), d) },
    ...(added ? [{ t: `${added === 1 ? 'הוספנו אפס' : `הוספנו ${zeros(added)}`} בסוף (בכתום), כדי להמשיך לחלק עד שאין שארית.` }] : []),
    { m: end || `${D(A)} : ${d} = ${D(q)}` },
    { ok: `בדיקה: $${D(q)} * ${d} = ${D(A)}$ ✓` },
  ];
}
const divKnown = q => [{ v: Q.of(q).mul(10), msg: 'בדקו איפה הנקודה: בתשובה היא צריכה להיות בדיוק מעל הנקודה של המספר שמחלקים.' }, { v: Q.of(q).div(10), msg: 'בדקו איפה הנקודה: בתשובה היא צריכה להיות בדיוק מעל הנקודה של המספר שמחלקים.' }];
const SHARED = [['פיצה גדולה', 45, 95, 7], ['מתנה לחברה', 40, 150, 7], ['כרטיסים לסרט', 75, 150, 25], ['עוגה', 45, 140, 7]]; // מה קונים ביחד, מאיזה מחיר ועד איזה מחיר, וכמה לפחות משלם כל אחד
function divWhole(level, ctx = {}) {
  const t = kind(ctx, 'dw', level === 1 ? ['plain', 'plain'] : level === 2 ? ['small', 'zero', 'pad'] : ['two', 'share', 'cut', 'pad', 'frac']);
  if (t === 'frac') { // שבר הוא תרגיל חילוק: 7/8 = 7 : 8 = 0.875
    const [n, d] = pick([[7, 8], [3, 8], [5, 8], [1, 8], [3, 16], [7, 4], [11, 8], [9, 8], [13, 40], [7, 40], [9, 20], [17, 20], [3, 40], [13, 8]]);
    const v = F(n, d);
    return num({
      prompt: `כתבו את השבר $${fr(n, d)}$ כמספר עשרוני, בעזרת חילוק ארוך.`, strict: true,
      answer: v, check: { val: `${n}/${d}` },
      known: [{ v: concatMistake(n, d), msg: `שבר עשרוני הוא לא "המונה ואחריו המכנה". קו השבר הוא חילוק: מחלקים את ${n} ב־${d}.` }, ...divKnown(v)],
      hints: [`שבר הוא תרגיל חילוק: המונה לחלק למכנה.\n$${fr(n, d)} = ${n} : ${d}$`, 'כשנשארת שארית, מוסיפים אפס אחרי הנקודה וממשיכים לחלק.'],
      solution: [{ t: 'שבר הוא תרגיל חילוק: המונה לחלק למכנה.' }, { m: `${fr(n, d)} = ${n} : ${d}` }, { t: 'מחלקים בחילוק ארוך, ומוסיפים אפסים אחרי הנקודה (בכתום) עד שאין שארית:' }, { svg: longDiv(String(n), d) }, { m: `${fr(n, d)} = ${D(v)}` }],
    });
  }
  if (t === 'share') {
    const [it, lo, hi, each] = pick(SHARED); let n, q, total; do { n = rnd(3, 6); q = price(each, 45); total = q.mul(n); } while (total.valueOf() < lo || total.valueOf() > hi);
    return num({
      prompt: `$${n}$ חברים קנו ${it} ב־$${fix(total, 2)}$ ₪, ושילמו שווה בשווה. כמה שילם כל אחד?`,
      label: 'כל אחד שילם:', ...shekels(q), check: { val: `${J(total)} / ${n}` }, known: divKnown(q),
      hints: [`מחלקים את המחיר ל־$${n}$: $${D(total)} : ${n}$.`, 'בחילוק ארוך מעלים את הנקודה לתשובה, מעל הנקודה של המספר שמחלקים.'],
      solution: divWholeSol(total, n, q, `${D(total)} : ${n} = ${fix(q, 2)}`),
    });
  }
  if (t === 'cut') {
    const n = rnd(3, 8), q = rdec(0, 2, 2), total = q.mul(n);
    if (decs(total) === 0 || total.valueOf() < 1) return divWhole(level, ctx);
    return num({
      prompt: `חבל באורך $${D(total)}$ מטר חתכו ל־$${n}$ חתיכות שוות. מה אורכה של כל חתיכה?`,
      label: 'אורך חתיכה:', suffix: 'מטר', answer: q, check: { val: `${J(total)} / ${n}` }, known: divKnown(q),
      hints: [`מחלקים: $${D(total)} : ${n}$.`, 'אם נשארת שארית, מוסיפים אפס בסוף וממשיכים לחלק.'],
      solution: divWholeSol(total, n, q),
    });
  }
  let d, q;
  if (t === 'plain') { d = rnd(2, 9); do q = rdec(1, 9, pick([1, 1, 2])); while (decs(q.mul(d)) !== decs(q)); }
  else if (t === 'small') { d = rnd(3, 9); do q = rdec(0, 0, pick([1, 2])); while (decs(q.mul(d)) !== decs(q)); } // התשובה קטנה מ־1
  else if (t === 'zero') { d = rnd(2, 9); q = F(rnd(1, 9) * 100 + rnd(1, 9), 100); } // אפס באמצע התשובה: 1.02
  else if (t === 'pad') { d = pick([2, 4, 5, 8, 4]); do q = rdec(0, 9, pick([1, 2])); while (decs(q.mul(d)) >= decs(q)); } // צריך להוסיף אפסים
  else { d = pick([12, 15, 25, 11, 24]); do q = rdec(0, 9, pick([1, 2])); while (decs(q.mul(d)) > decs(q)); } // מחלק דו־ספרתי
  const A = q.mul(d);
  return num({
    prompt: `חשבו:\n$${D(A)} : ${d}$`, answer: q, check: { val: `${J(A)} / ${d}` }, known: divKnown(q),
    hints: ['מחלקים כמו בחילוק ארוך רגיל, ספרה אחרי ספרה. כשמגיעים לנקודה, מעלים אותה לתשובה.', decs(q) > decs(A) ? 'בסוף נשארת שארית? מוסיפים אפס אחרי הנקודה וממשיכים לחלק.' : `בסוף בדקו: כפלו את התשובה ב־$${d}$. צריך לצאת $${D(A)}$.`],
    solution: divWholeSol(A, d, q),
  });
}

/* ======================================================================
   שלב 8 · חילוק בשבר עשרוני   (סרטון: 43.23 : 3.3 = 432.3 : 33 = 13.1)
   ====================================================================== */
function divDecSol(A, B, q, end) {
  const k = decs(B), A2 = Q.of(A).mul(10 ** k), B2 = Q.of(B).mul(10 ** k).valueOf();
  const easy = A2.isInt() && A2.valueOf() <= 100 && B2 < 10;
  return [
    { t: `מזיזים את הנקודה ${placesWord(k)} ימינה בשני המספרים (כמו לכפול את שניהם ב־$${10 ** k}$), עד שהמספר שמחלקים בו נהיה שלם:` },
    { m: `${D(A)} : ${D(B)} = ${D(A2)} : ${B2}` },
    ...(easy ? [] : [{ svg: longDiv(D(A2), B2) }]),
    { m: end || `${D(A2)} : ${B2} = ${D(q)}` },
    { ok: `בדיקה: $${D(q)} * ${D(B)} = ${D(A)}$ ✓` },
  ];
}
function divDecKnown(A, B) {
  const k = decs(B), q = Q.of(A).div(B);
  return [
    { v: Q.of(A).div(Q.of(B).mul(10 ** k)), msg: 'הזזתם את הנקודה רק במספר שמחלקים בו? צריך להזיז אותה באותו מספר של מקומות גם במספר שמחלקים.' },
    { v: q.mul(10), msg: 'בדקו כמה מקומות הזזתם את הנקודה בכל מספר: בשניהם צריך להזיז אותו מספר של מקומות.' },
    { v: q.div(10), msg: 'בדקו כמה מקומות הזזתם את הנקודה בכל מספר: בשניהם צריך להזיז אותו מספר של מקומות.' },
  ];
}
function divDec(level, ctx = {}) {
  const t = kind(ctx, 'dd', level === 1 ? ['tenths', 'wholeBy', 'tenths'] : level === 2 ? ['hundredths', 'decQ', 'same'] : ['story', 'decQ', 'hundredths', 'story']);
  if (t === 'same') {
    const B = rdec(0, 0, 2), q = F(rnd(2, 12)), A = B.mul(q), k = decs(B);
    const A2 = A.mul(10 ** k), B2 = B.mul(10 ** k);
    const right = `${D(A2)} : ${D(B2)}`;
    const wrongs = [[`${D(A)} : ${D(B2)}`, A.div(B2)], [`${D(A.mul(10))} : ${D(B2)}`, A.mul(10).div(B2)], [`${D(A2.mul(10))} : ${D(B2)}`, A2.mul(10).div(B2)], [`${D(A.mul(10))} : ${D(B.mul(10))}`, A.div(B)]];
    return cho({
      prompt: `איזה תרגיל שווה לתרגיל הזה?\n$${D(A)} : ${D(B)}$`,
      ...chooseV([right, q], wrongs.filter(w => !w[1].eq(q))), check: { eq: q },
      hints: [`ב־$${D(B)}$ יש ${digWord(k)} אחרי הנקודה, ולכן מזיזים את הנקודה ${placesWord(k)} ימינה. בשני המספרים!`, `$${D(B)}$ הופך ל־$${D(B2)}$. ומה קורה ל־$${D(A)}$ כשמזיזים את הנקודה ${placesWord(k)} ימינה?`],
      solution: [{ t: `מזיזים את הנקודה ${placesWord(k)} ימינה גם ב־$${D(B)}$ וגם ב־$${D(A)}$ (כמו לכפול את שניהם ב־$${10 ** k}$):` }, { m: `${D(A)} : ${D(B)} = ${right}` }],
    });
  }
  if (t === 'story') {
    const tpl = pick(['cups', 'rope', 'bags']);
    let B, q;
    if (tpl === 'cups') { B = pick([F(1, 4), F(1, 5), F(3, 10), F(1, 2), F(3, 20)]); q = F(rnd(3, 12)); }
    else if (tpl === 'rope') { B = rdec(0, 1, 1); q = F(rnd(3, 9)); }
    else { B = price(2, 7); q = F(rnd(3, 8)); }
    const A = B.mul(q);
    const prompt = tpl === 'cups' ? `${A.valueOf() > 2 ? 'במכל' : 'בבקבוק'} יש $${D(A)}$ ליטר מיץ. כמה כוסות של $${D(B)}$ ליטר אפשר למלא?`
      : tpl === 'rope' ? `חבל באורך $${D(A)}$ מטר חותכים לחתיכות של $${D(B)}$ מטר כל אחת. כמה חתיכות יוצאות?`
        : `שקית ממתקים עולה $${fix(B, 2)}$ ₪. כמה שקיות אפשר לקנות ב־$${fix(A, 2)}$ ₪?`;
    return num({
      prompt, label: tpl === 'cups' ? 'כוסות:' : tpl === 'rope' ? 'חתיכות:' : 'שקיות:', answer: q, check: { val: `${J(A)} / ${J(B)}` },
      known: divDecKnown(A, B),
      hints: [`מחלקים: $${D(A)} : ${D(B)}$.`, `מזיזים את הנקודה ${placesWord(decs(B))} ימינה בשני המספרים.`],
      solution: divDecSol(A, B, q),
    });
  }
  let A, B, q;
  if (t === 'tenths') { B = rdec(0, level === 1 ? 0 : 1, 1); q = F(rnd(2, 9)); }
  else if (t === 'wholeBy') { B = pick([F(1, 2), F(1, 5), F(1, 10), F(1, 2)]); q = F(rnd(2, 6)).div(B); } // מספר שלם לחלק בשבר עשרוני: 3 : 0.5 = 6
  else if (t === 'hundredths') { B = pick([F(rnd(2, 9), 100), F(25, 100), F(75, 100), F(125, 100), F(12, 100), F(15, 100), F(rnd(2, 9), 100)]); q = F(rnd(2, 12)); }
  else { B = rdec(0, 2, 1); q = rdec(1, 9, 1); } // decQ: התשובה עשרונית
  A = B.mul(q);
  return num({
    prompt: `חשבו:\n$${D(A)} : ${D(B)}$`, answer: q, check: { val: `${J(A)} / ${J(B)}` },
    known: divDecKnown(A, B),
    hints: [`כדי שנחלק במספר שלם, מזיזים את הנקודה ב־$${D(B)}$ ${placesWord(decs(B))} ימינה, וגם ב־$${D(A)}$ ${placesWord(decs(B))} ימינה.${decs(A) < decs(B) ? ` כשחסרות ספרות, משלימים אפסים${A.isInt() ? ` (ב־$${D(A)}$ הנקודה "מסתתרת" בסוף)` : ''}.` : ''}`, `כלומר:\n$${D(A)} : ${D(B)} = ${D(A.mul(10 ** decs(B)))} : ${D(B.mul(10 ** decs(B)))}$`],
    solution: divDecSol(A, B, q),
  });
}

/* ======================================================================
   הסברים כתובים
   ====================================================================== */
const PLACE_LESSON = [
  { svg: grid100(35, { aria: 'ריבוע של 100 ריבועים קטנים, ו־35 מהם צבועים: 3 עמודות שלמות ועוד 5 ריבועים' }) },
  { t: 'הריבוע הגדול הוא שלם אחד, והוא מחולק ל־$100$ ריבועים קטנים. כל עמודה היא עשירית, וכל ריבוע קטן הוא מאית. צבועות $3$ עמודות ועוד $5$ ריבועים, כלומר $3$ עשיריות ו־$5$ מאיות:' },
  { m: '{3/10} + {5/100} = 0.35' },
  { h: 'המקומות משני הצדדים של הנקודה' },
  { svg: pvChart(['654.213'], { hl: -3, aria: 'טבלת ערך המקום של 654.213, ומקום האלפיות מודגש' }) },
  { t: 'משמאל לנקודה כותבים את השלמים: אחדות, עשרות ומאות. מימין לנקודה כותבים עשיריות, מאיות ואלפיות.' },
  { h: 'כשמקום אחד ריק' },
  { t: 'כותבים בו $0$, כדי שכל ספרה תישאר במקום שלה. למשל, ב־$7$ מאיות אין אף עשירית:' },
  { m: '{7/100} = 0.07' },
  { t: 'בסרטון מזכירים גם "חזקות של $10$". לא צריך להכיר אותן כדי להבין את השלב הזה.' },
];
const ADD_LESSON = [
  { h: 'חיבור' },
  { t: 'כמה הם $3.5 + 1.27$? כותבים נקודה מתחת לנקודה. ב־$3.5$ יש פחות ספרות אחרי הנקודה, ולכן משלימים אפס בסוף (בכתום):' },
  { svg: colOp(dq('3.5'), dq('1.27'), '+', dq('4.77')) },
  { m: '3.5 + 1.27 = 4.77' },
  { h: 'חיסור ממספר שלם' },
  { t: 'כמה הם $6 - 2.4$? ב־$6$ הנקודה "מסתתרת" בסוף, ולכן אפשר לכתוב $6.0$. אי אפשר לחסר $4$ עשיריות מ־$0$, ולכן לוקחים שלם אחד מתוך ה־$6$, ופורטים אותו ל־$10$ עשיריות:' },
  { svg: colOp(F(6), dq('2.4'), '-', dq('3.6')) },
  { m: '6 - 2.4 = 3.6' },
];
const MUL_LESSON = [
  { t: 'כמה הם $0.3 * 0.2$? קודם כופלים כאילו אין נקודות:' },
  { m: '3 * 2 = 6' },
  { t: 'ב־$0.3$ יש ספרה אחת אחרי הנקודה, וגם ב־$0.2$. ביחד אלה שתי ספרות, ולכן גם בתשובה צריך שתי ספרות אחרי הנקודה. יש לנו רק ספרה אחת, $6$, ולכן משלימים אפסים לפניה:' },
  { m: '0.3 * 0.2 = 0.06' },
  { h: 'למה זה יוצא כל כך קטן?' },
  { svg: grid100(6, { block: [3, 2], aria: 'ריבוע של 100 ריבועים קטנים. צבוע בו מלבן של 3 עמודות ו־2 שורות: 6 ריבועים' }) },
  { t: 'כל צלע של הריבוע הגדול היא $1$. הרוחב של המלבן הצבוע הוא $0.3$, והגובה שלו הוא $0.2$. יש בו רק $6$ ריבועים קטנים מתוך $100$, כלומר $6$ מאיות.' },
  { h: 'אפסים בסוף' },
  { t: 'קודם סופרים את הספרות שאחרי הנקודה, ורק אחר כך מוחקים אפסים מיותרים. למשל, $5$ כפול $4$ זה $20$, ולכן:' },
  { m: '0.5 * 0.4 = 0.20 = 0.2' },
];
const DIV_LESSON = [
  { t: 'כמה הם $7.2 : 3$? קודם מחלקים את השלמים: $3$ נכנס ב־$7$ פעמיים, ונשאר $1$. עכשיו מגיעים לנקודה, וכותבים נקודה גם בתשובה. מורידים את ה־$2$, ו־$3$ נכנס ב־$12$ ארבע פעמים:' },
  { svg: longDiv('7.2', 3) },
  { m: '7.2 : 3 = 2.4' },
  { h: 'כשנשארת שארית' },
  { t: 'מוסיפים אפס בסוף המספר שמחלקים (בכתום), וממשיכים לחלק. אפס בסוף, אחרי הנקודה, לא משנה את המספר:' },
  { svg: longDiv('7.3', 2) },
  { m: '7.3 : 2 = 3.65' },
  { h: 'גם שבר פשוט הוא תרגיל חילוק' },
  { t: 'מחלקים את המונה במכנה, ומקבלים מספר עשרוני. למשל:' },
  { m: '{7/8} = 7 : 8 = 0.875' },
];
const DIVDEC_LESSON = [
  { h: 'למה התשובה לא משתנה?' },
  { t: 'כשכופלים את שני המספרים באותו מספר, תוצאת החילוק נשארת אותו דבר. למשל, כאן כפלנו את שניהם ב־$10$:' },
  { m: '6 : 2 = 3' },
  { m: '60 : 20 = 3' },
  { h: 'התשובה יכולה להיות גדולה' },
  { t: 'כמה מטבעות של חצי שקל יש ב־$3$ שקלים? מחלקים את $3$ ב־$0.5$. ב־$3$ הנקודה "מסתתרת" בסוף, ולכן כשמזיזים אותה משלימים אפס:' },
  { m: '3 : 0.5 = 30 : 5 = 6' },
  { h: 'כשיש שתי ספרות אחרי הנקודה' },
  { t: 'מזיזים את הנקודה שני מקומות ימינה, בשני המספרים:' },
  { m: '3.6 : 0.12 = 360 : 12 = 30' },
];
const COMPARE_LESSON = [
  { h: 'משווים ספרה אחרי ספרה' },
  { t: 'עוברים על המספרים משמאל לימין. קודם משווים את השלמים, כלומר את מה שלפני הנקודה. אם הם שווים, משווים את העשיריות, ואם גם הן שוות, את המאיות.' },
  { t: 'למשל $2.4$ ו־$2.38$: בשניהם יש $2$ שלמים. בעשיריות יש $4$ לעומת $3$, ולכן:' },
  { m: '2.4 > 2.38' },
  { t: 'הצד הפתוח של הסימן פונה אל המספר הגדול יותר. ב־$2.38$ יש יותר ספרות, ובכל זאת הוא הקטן יותר.' },
  { svg: pvChart(['2.4', '2.38'], { hl: -1, pad: true, aria: 'טבלת ערך המקום: 2.40 מעל 2.38, ועמודת העשיריות מודגשת' }) },
  { h: 'המלכודת: מספר ארוך יותר הוא לא תמיד גדול יותר' },
  { t: 'מה גדול יותר, $0.3$ או $0.25$? הרבה ילדים עונים $0.25$, כי $25$ גדול מ־$3$. אבל $0.3$ זה שלוש עשיריות, ו־$0.25$ זה רק שתי עשיריות וחמש מאיות.' },
  { t: '**טריק:** משלימים אפסים בסוף, עד שבשני המספרים יש אותו מספר של ספרות אחרי הנקודה. אפס בסוף לא משנה את המספר:' },
  { m: '0.3 = 0.30' },
  { t: 'עכשיו קל לראות ש־$30$ מאיות זה יותר מ־$25$ מאיות.' },
  { svg: grids([{ on: 30, lab: '0.3 = 0.30' }, { on: 25, lab: '0.25' }], { aria: 'שני ריבועים של 100: בראשון צבועים 30 ריבועים, ובשני 25' }) },
  { m: '0.30 > 0.25' },
  { h: 'על ישר המספרים' },
  { t: 'מספר גדול יותר נמצא ימינה יותר על ישר המספרים. בין $0$ ל־$1$ יש עשר עשיריות, ו־$0.25$ נמצא בדיוק באמצע בין $0.2$ ל־$0.3$.' },
  { svg: decLine(0, 1, F(1, 10), { lab: 'all', marks: [{ v: F(1, 4), lab: '0.25', cls: 'alt', up: true }, { v: F(3, 10), lab: '0.3' }], aria: 'ישר מספרים מ־0 עד 1: הנקודה של 0.25 נמצאת משמאל לנקודה של 0.3' }) },
];
const CONVERT_LESSON = [
  { h: 'משבר עשרוני לשבר פשוט' },
  { t: 'מסתכלים באיזה מקום נמצאת הספרה האחרונה: אם היא במקום העשיריות, המכנה הוא $10$. אם היא במקום המאיות, המכנה הוא $100$.' },
  { m: '0.7 = {7/10}' },
  { m: '0.25 = {25/100}' },
  { t: 'ואם אפשר, מצמצמים, כמו ביחידה "היכרות עם שברים". למשל, $25$ ריבועים מתוך $100$ הם בדיוק רבע מהריבוע:' },
  { svg: grid100(25, { block: [5, 5], aria: 'ריבוע של 100 ריבועים קטנים: הרבע השמאלי העליון, 25 ריבועים, צבוע' }) },
  { m: '{25/100} = {1/4}' },
  { h: 'משבר פשוט לשבר עשרוני' },
  { t: 'כופלים את המונה ואת המכנה באותו מספר, כך שהמכנה יהיה $10$, $100$ או $1000$. לזה קוראים **להרחיב** את השבר. ברבעים, למשל, כופלים ב־$25$:' },
  { m: '{3/4} = {3 * 25/4 * 25} = {75/100}' },
  { t: 'ועכשיו כותבים את זה כמספר עשרוני, $75$ מאיות:' },
  { m: '{75/100} = 0.75' },
  { t: 'עוד דוגמה: בחמישיות כופלים ב־$2$:' },
  { m: '{2/5} = {4/10} = 0.4' },
  { h: 'כמה ספרות אחרי הנקודה?' },
  { t: 'כמספר האפסים במכנה. במכנה $10$ יש אפס אחד, ולכן ספרה אחת אחרי הנקודה. במכנה $100$ יש שני אפסים, ולכן שתי ספרות. כשחסרות ספרות, משלימים אפס:' },
  { m: '{7/100} = 0.07' },
];
const POW_LESSON = [
  { t: 'כשכופלים ב־$10$, ב־$100$ או ב־$1000$ המספר גדל, והנקודה זזה ימינה: מקום אחד לכל אפס. כשחסרות ספרות, משלימים אפסים (בכתום). למשל, ב־$100$ יש שני אפסים:' },
  { svg: shiftPic('3.45', 2, 'r') },
  { m: '3.45 * 100 = 345' },
  { t: 'כשמחלקים, המספר נעשה קטן יותר, והנקודה זזה שמאלה. גם כאן היא זזה מקום אחד לכל אפס:' },
  { svg: shiftPic('4.5', 2, 'l') },
  { m: '4.5 : 100 = 0.045' },
  { t: 'גם למספר שלם יש נקודה, אבל היא "מסתתרת" בסוף:' },
  { m: '7 = 7.0' },
  { t: 'ולכן:' },
  { m: '7 * 100 = 700' },
  { m: '7 : 100 = 0.07' },
];

/* ======================================================================
   ייצוא
   ====================================================================== */
export const GEN = { place, convert, compare, addSub, pow10, mul, divWhole, divDec };
export const TEST_PLAN = [['place', 2], ['convert', 2], ['compare', 3], ['addSub', 2], ['pow10', 2], ['mul', 2], ['divWhole', 2], ['divDec', 2], ['convert', 3], ['addSub', 3]];

export const UNIT = {
  id: 'decimals',
  title: 'שברים עשרוניים',
  grade: 'כיתות ה׳–ו׳',
  blurb: 'מספרים עם נקודה, כמו 2.75: מה אומרת כל ספרה, איזה שבר פשוט שווה להם, ואיך משווים, מחברים, מחסרים, כופלים ומחלקים אותם.',
  prereq: { id: 'fractions-1', text: 'שבר עשרוני הוא סוג של שבר. מתקשים עם שברים? כדאי לעבור קודם על היחידה' },
  steps: [
    { title: 'עשיריות, מאיות ואלפיות', gen: 'place', about: 'במספר עשרוני כותבים אחרי הנקודה את מה שקטן משלם אחד. הספרה הראשונה אחרי הנקודה אומרת כמה **עשיריות** יש, השנייה כמה **מאיות**, והשלישית כמה **אלפיות**. למשל, במספר $654.213$ הספרה $3$ נמצאת במקום האלפיות, ולכן היא שווה שלוש אלפיות, כלומר ${3/1000}$.', video: { id: 'HZrfdbG3Lro', title: 'ערך הנקודה העשרונית', dur: '4:00' }, lesson: PLACE_LESSON },
    { title: 'משבר פשוט לשבר עשרוני ולהפך', gen: 'convert', about: 'שבר עשרוני הוא בעצם שבר שהמכנה שלו הוא $10$, $100$ או $1000$. לכן אפשר לכתוב אותו גם כשבר פשוט, עם מונה ומכנה:\n$0.9 = {9/10}$\nואפשר גם לעבור משבר פשוט לשבר עשרוני:\n${1/2} = {5/10} = 0.5$', lesson: CONVERT_LESSON },
    { title: 'גדול, קטן או שווה?', gen: 'compare', about: 'מה גדול יותר, $0.6$ או $0.58$? משווים ספרה אחרי ספרה, משמאל לימין: קודם את השלמים, אחר כך את העשיריות, ואחר כך את המאיות. בשני המספרים יש $0$ שלמים, אבל $6$ עשיריות הן יותר מ־$5$ עשיריות. לכן:\n$0.6 > 0.58$', lesson: COMPARE_LESSON },
    { title: 'חיבור וחיסור', gen: 'addSub', about: 'כדי לחבר עשיריות עם עשיריות ומאיות עם מאיות, כותבים את המספרים זה מתחת לזה, נקודה מתחת לנקודה. אם באחד המספרים יש פחות ספרות אחרי הנקודה, משלימים אפסים בסוף. אחר כך מחברים או מחסרים כמו במספרים רגילים, ומורידים את הנקודה לתשובה. בסרטון רואים רק חיסור, והחיבור מוסבר מתחת לסרטון.', video: { id: 'DJd8jsvm2UI', title: 'חיסור שברים עשרוניים (ישן)', dur: '8:31' }, lesson: ADD_LESSON },
    { title: 'כפל וחילוק ב־10, 100 ו־1000', gen: 'pow10', about: 'כשכופלים ב־$10$, כל ספרה שווה פי $10$, ולכן הנקודה זזה מקום אחד ימינה. למשל:\n$99.061 * 10 = 990.61$\nכשמחלקים ב־$10$ היא זזה מקום אחד שמאלה. ב־$100$ היא זזה שני מקומות, וב־$1000$ שלושה מקומות.', video: { id: 'b7Q6QjwFnfo', title: 'חילוק שברים עשרוניים 2.1', dur: '1:51' }, lesson: POW_LESSON },
    { title: 'כפל שברים עשרוניים', gen: 'mul', about: 'קודם כופלים כאילו אין נקודות. אחר כך סופרים כמה ספרות יש אחרי הנקודה בשני המספרים יחד, ושמים את הנקודה כך שבתשובה יהיה אותו מספר של ספרות אחרי הנקודה. למשל:\n$0.3 * 0.2 = 0.06$', video: { id: 'UEju-7irwFo', title: 'כפל 8: כפל שברים עשרוניים (מתוקן)', dur: '9:45' }, lesson: MUL_LESSON },
    { title: 'חילוק במספר שלם', gen: 'divWhole', about: 'מחלקים בחילוק ארוך, כמו במספרים שלמים. כשמגיעים לנקודה, כותבים נקודה גם בתשובה, בדיוק מעל הנקודה של המספר שמחלקים. בסרטון פותרים את התרגיל הזה:\n$103.075 : 25 = 4.123$\nהקטע מתחיל באמצע הסרטון. איך הגיעו לתרגיל הזה? את זה לומדים בשלב הבא.', video: { id: 'wJW7zpbGDv0', title: 'חלוקת שברים עשרוניים', part: 'מ־2:29', dur: '3:03', start: 149 }, lesson: DIV_LESSON },
    { title: 'חילוק בשבר עשרוני', gen: 'divDec', about: 'איך מחלקים במספר שיש בו נקודה, למשל ב־$3.3$? הופכים אותו למספר שלם: מזיזים את הנקודה מקום אחד ימינה, ועושים אותו דבר גם במספר שמחלקים. זה כמו לכפול את שני המספרים ב־$10$, וזה לא משנה את התשובה:\n$43.23 : 3.3 = 432.3 : 33 = 13.1$', video: { id: 'kDq_txm1ZVE', title: 'חילוק מספרים עשרוניים', part: 'הדוגמה השנייה, מ־5:39', dur: '1:48', start: 339, end: 447 }, lesson: DIVDEC_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN.length, pass: 8 },
};
