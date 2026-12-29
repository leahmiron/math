// order.js · היחידה "סדר פעולות חשבון": כפל וחילוק לפני חיבור וחיסור, משמאל לימין, סוגריים, קו שבר, חישוב בסדר נוח, חוק הפילוג, וסיפורים.
// היחידה הראשונה באתר, ולכן יש בה רק מספרים שלמים: בלי מספרים שליליים, בלי תוצאות שהן שבר, ובלי חזקות.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בכל שלב.
// סימון מתמטי בתוך טקסט: $...$.  כפל: *.  חילוק: :.  קו שבר: {מעל/מתחת}.
import { rnd, pick, shuffle } from './exercises.js';
import { r1, kind, kid, g, minus, tx, other, num, cho, choT, fixed, choose, mh, numbered, txt, svgw } from './helpers.js';
import { numberLine } from './negatives.js';

const sum = l => l.reduce((a, b) => a + b, 0);

/* ======================================================================
   המנוע: קוראים תרגיל, ומחשבים אותו פעולה אחרי פעולה
   ====================================================================== */
// תרגיל הוא רשימה: מספר, פעולה, מספר, פעולה, מספר. מספר: { n }. סוגריים: { in: רשימה }. קו שבר: { up, down }.
// פעולה: { o, k, of }, כלומר הפעולה o היא מספר k מתוך of פעולות כאלה באותה רשימה
export function read(src) {
  let i = 0;
  const skip = () => { while (src[i] === ' ') i++; };
  const list = end => {
    const out = [];
    for (;;) {
      skip();
      if (src[i] === '(') { i++; out.push({ in: list(')') }); i++; }
      else if (src[i] === '{') { i++; const up = list('/'); i++; const down = list('}'); i++; out.push({ up, down }); }
      else { const d = /^\d+/.exec(src.slice(i)); if (!d) throw new Error(`cannot read "${src}" at ${i}`); out.push({ n: +d[0] }); i += d[0].length; }
      skip();
      if (i >= src.length || src[i] === end) break;
      if (src[i] === '(') out.push({ o: '*', tight: true }); // כפל בלי סימן: 4(3 + 2)
      else out.push({ o: src[i++] });
    }
    out.forEach(x => { if (x.o) { const same = out.filter(y => y.o === x.o); x.k = same.indexOf(x); x.of = same.length; } });
    return out;
  };
  return list('');
}
const rank = o => (o === '*' || o === ':' ? 2 : 1);
const calc1 = (a, o, b) => (o === '+' ? a + b : o === '-' ? a - b : o === ':' ? a / b : a * b);
const NB = '\u00a0';
// התרגיל כטקסט, כמו שכותבים אותו ב־$...$
const write = l => l.map((x, i) => (x.o ? (x.tight && l[i + 1].in ? '' : ` ${x.o} `) : x.in ? `(${write(x.in)})` : x.up ? `{${write(x.up)}/${write(x.down)}}` : `${x.n}`)).join('');
// התרגיל כ־HTML. at: הפעולה שמחשבים עכשיו, והיא מודגשת. גם המספר שיצא מהפעולה הקודמת מודגש
function draw(l, at) {
  const out = l.map((x, i) => {
    if (x.o) return x.tight && l[i + 1].in ? '' : rank(x.o) === 2 ? `${NB}${minus(x.o)}${NB}` : ` ${minus(x.o)}${NB}`;
    if (x.in) {
      const one = at && at.l === x.in && x.in.length === 3; // פעולה אחרונה בסוגריים: גם הם מודגשים, כי כולם מתחלפים במספר אחד
      if (one) return `<span class="wk-now">(${draw(x.in)})</span>`;
      return `<span class="nb">(${draw(x.in, at)})</span>`; // nb: במסך צר סוגריים שלמים יורדים ביחד לשורה הבאה
    }
    if (x.up) { const f = `<span class="fr"><span class="nu">${draw(x.up, at)}</span><span class="de">${draw(x.down, at)}</span></span>`; return at && at.bar === x ? `<span class="wk-now">${f}</span>` : f; }
    return x.fresh ? `<b class="wk-new">${x.n}</b>` : `${x.n}`;
  });
  if (at && at.l === l && !at.bar) out.splice(at.k - 1, 3, `<span class="wk-now">${out.slice(at.k - 1, at.k + 2).join('')}</span>`);
  return out.join('');
}
// איזו פעולה באה עכשיו, מתוך הפעולות שברשימה. right הוא הכלל הנכון, וכל השאר הם טעויות נפוצות
const RULES = {
  right: ops => ops.find(x => rank(x.o) === 2) || ops[0],
  flat: ops => ops[0], // משמאל לימין, בלי להבחין בין הפעולות
  addFirst: ops => ops.find(x => rank(x.o) === 1) || ops[0], // חיבור וחיסור לפני כפל וחילוק
  mulFirst: ops => ops.find(x => x.o === '*') || ops.find(x => x.o === ':') || ops[0], // כפל לפני חילוק, גם כשהוא מימין
  plusFirst: ops => ops.find(x => rank(x.o) === 2) || ops.find(x => x.o === '+') || ops[0], // חיבור לפני חיסור, גם כשהוא מימין
  fromRight: ops => { const r = Math.max(...ops.map(x => rank(x.o))); return ops.filter(x => rank(x.o) === r).pop(); },
};
function next(l, rule, path) {
  for (const x of l) {
    if (x.in) return next(x.in, rule, [...path, x]);
    if (x.up) { for (const s of ['up', 'down']) if (x[s].length > 1) return next(x[s], rule, [...path, { bar: x, s }]); return { bar: x, l, path }; }
  }
  const op = RULES[rule](l.filter(x => x.o));
  return { l, k: l.indexOf(op), path };
}
// סוגריים שנשאר בהם רק מספר אחד נעלמים
function tidy(l) {
  return l.map(x => {
    if (x.in) { x.in = tidy(x.in); return x.in.length === 1 && x.in[0].n != null ? x.in[0] : x; }
    if (x.up) { x.up = tidy(x.up); x.down = tidy(x.down); }
    return x;
  });
}
const calm = l => l.forEach(x => { delete x.fresh; [x.in, x.up, x.down].forEach(q => q && calm(q)); });
/* מחשבים את התרגיל src לפי הכלל rule. כל צעד: a o b = r. after הוא התרגיל אחרי הצעד, ו־html הוא התרגיל שלפניו, עם הדגשה.
   rest: הפעולות האחרות באותה רשימה. after1: הפעולה שבאה מיד אחרי הצעד. path: הסוגריים והקווים שבתוכם נמצא הצעד. ok: כל התוצאות בדרך הן מספרים שלמים, בלי מינוס */
export function walk(src, rule = 'right', show = false) { // show: גם עם html
  let L = tidy(read(src)), ok = true;
  const steps = [];
  while (L.length > 1 || L[0].n == null) {
    const at = next(L, rule, []), html = show ? draw(L, at) : '';
    let s;
    if (at.bar) s = { a: at.bar.up[0].n, o: ':', b: at.bar.down[0].n, bar: true, op: { k: 0, of: 1 }, rest: [] };
    else { const [a, op, b] = at.l.slice(at.k - 1, at.k + 2); s = { a: a.n, o: op.o, b: b.n, op, rest: at.l.filter(x => x.o && x !== op).map(x => x.o), after1: (at.l[at.k + 2] || {}).o }; }
    s.r = calc1(s.a, s.o, s.b);
    if (!Number.isInteger(s.r) || s.r < 0) ok = false;
    calm(L);
    if (at.bar) at.l.splice(at.l.indexOf(at.bar), 1, { n: s.r, fresh: true }); else at.l.splice(at.k - 1, 3, { n: s.r, fresh: true });
    L = tidy(L);
    s.path = at.path; s.html = html; s.after = write(L);
    steps.push(s);
  }
  return { steps, value: L[0].n, ok, end: draw(L) };
}
const val = src => walk(src).value;
const op1 = s => `${s.a} ${s.o} ${s.b}`; // הפעולה של הצעד: "3 * 5"
// התרגיל בלי הסוגריים, כאילו לא שמו לב אליהם
const bare = src => { const f = l => l.flatMap(x => (x.in ? f(x.in) : [x.o ? { ...x, tight: false } : x])); return write(f(read(src))); };

/* ---------- חישוב שלב אחרי שלב: ליד כל שורה כתוב מה מחשבים בה ---------- */
const NAME = { '+': 'החיבור', '-': 'החיסור', '*': 'הכפל', ':': 'החילוק' };
const ORD = ['הראשון', 'השני', 'השלישי', 'הרביעי'], ORDS = ['הראשונים', 'השניים', 'השלישיים'];
const lastOf = s => s.path[s.path.length - 1];
const sameBox = (p, q) => !!p && !!q && (p === q || (!!p.bar && p.bar === q.bar && p.s === q.s));
// איפה נמצא הצעד: באילו סוגריים, או באיזה צד של קו השבר. all: כל הצעדים. one: השם, at: "בתוך…"
function place(s, all) {
  const p = lastOf(s);
  if (p.bar) {
    const bars = [...new Set(all.flatMap(q => q.path.filter(x => x.bar).map(x => x.bar)))], w = `${p.s === 'up' ? 'מעל הקו' : 'מתחת לקו'}${bars.length > 1 ? ' ' + ORD[bars.indexOf(p.bar)] : ''}`;
    return { one: `מה ש${w}`, at: w, of: `ש${w}` };
  }
  const outer = [...new Set(all.map(q => q.path.find(x => x.in)).filter(Boolean))];
  const w = s.path.filter(x => x.in).length > 1 ? 'סוגריים הפנימיים' : all.some(q => q.path.filter(x => x.in).length > 1 && q.path[0] === s.path[0]) ? 'סוגריים החיצוניים' : `סוגריים${outer.length > 1 ? ' ' + ORDS[outer.indexOf(p)] : ''}`;
  return { one: `ה${w}`, at: w.includes(' ') ? `ב${w}` : `בתוך ה${w}`, of: 'שבסוגריים' };
}
export function notes(S) {
  return S.map((s, i) => {
    const p = lastOf(s), name = NAME[s.o] + (s.op.of > 1 ? ' ' + ORD[s.op.k] : '');
    // כשהפעולה שמימינו היא מאותה דרגה, והסדר ביניהן חשוב, כותבים למה מתחילים דווקא ממנו
    const why = s.after1 && rank(s.after1) === rank(s.o) && [s.o, s.after1].some(o => o === '-' || o === ':') ? ', כי הוא משמאל' : '';
    const lead = i === 0 ? 'קודם' : S.length === 2 ? 'ואז' : i === S.length - 1 ? 'ובסוף' : 'אחר כך';
    if (s.bar) return `${lead} מחלקים`;
    if (!p) return `${lead} ${name}${why}`;
    const w = place(s, S);
    if (S.filter(q => sameBox(lastOf(q), p)).length === 1) return `${lead} ${w.one}`;
    if (!i || !sameBox(lastOf(S[i - 1]), p)) return `${w.at}: קודם ${name}${why}`;
    return `ואז ${name} ${w.of}`;
  });
}
const row = (note, math, eq) => `<div class="wk-r"><span class="wk-n">${note}</span><span class="wk-m" dir="ltr"><span class="wk-eq">${eq ? '=' : ''}</span><span class="m">${math}</span></span></div>`;
export function work(src) {
  const W = walk(src, 'right', true), N = notes(W.steps);
  return `<div class="wk" role="group" aria-label="החישוב, פעולה אחרי פעולה">${W.steps.map((s, i) => row(N[i], s.html, i)).join('')}${row('התוצאה', W.end, true)}</div>`;
}

// ילדים שחישבו את אותו תרגיל בדרכים שונות: [[שם, מה עשו, שורות החישוב], …]
const pads = (list, aria) => `<div class="pads" role="group" aria-label="${aria}">${list.map(([n, t, L]) => `<div class="pad"><b>${n}</b><small>${t}</small>${L.map(mh).join('')}</div>`).join('')}</div>`;

/* ======================================================================
   ציורים
   ====================================================================== */
const brace = (x1, y1, x2, y2) => (x1 === x2 ? `<path class="fp-cut" d="M${r1(x1 + 6)},${r1(y1)} h-6 V${r1(y2)} h6"/>` : `<path class="fp-cut" d="M${r1(x1)},${r1(y1 + 6)} v-6 H${r1(x2)} v6"/>`);
const cube = (x, y, u, c) => `<rect class="cb${c ? ' alt' : ''}" x="${r1(x)}" y="${r1(y)}" width="${u}" height="${u}" rx="3"/>`;
/* קוביות. כל קבוצה היא { loose: 7 }, כלומר קוביות בודדות, או { rows: [2, 3], cols: [4] }, כלומר שורות שלמות: 2 שורות בצבע אחד ו־3 בצבע שני, ובכל שורה 4 קוביות.
   כשב־cols יש שני מספרים, כל שורה מחולקת לשני צבעים. tag: מה כתוב מתחת לקבוצה. side: ליד השורות. top: מעל החלקים. c: הצבע של קבוצה שכולה בצבע אחד */
export function cubes(groups, { u = 20, aria, sep = 40 } = {}) {
  const SP = 7, GY = 5, B = groups.map(q => (q.loose ? { q, r: Math.min(q.r || 3, q.loose), get w() { return Math.ceil(q.loose / this.r) * (u + SP) - SP; }, get h() { return this.r * (u + SP) - SP; } }
    : { q, w: sum(q.cols) * u + (q.cols.length - 1) * 9, h: sum(q.rows) * (u + GY) - GY + (q.rows.length - 1) * 7 }));
  const top = groups.some(q => q.top) ? 32 : 0, H = Math.max(...B.map(b => b.h)), o = [];
  let x = 14;
  B.forEach(({ q, r, w, h }, i) => {
    if (q.side) x += 34;
    const y0 = 10 + top + (H - h) / 2;
    if (q.loose) for (let k = 0; k < q.loose; k++) o.push(cube(x + Math.floor(k / r) * (u + SP), y0 + (k % r) * (u + SP), u, q.c));
    else {
      let y = y0;
      q.rows.forEach((n, a) => {
        const y1 = y;
        for (let k = 0; k < n; k++, y += u + GY) { let X = x; q.cols.forEach((m, b) => { for (let j = 0; j < m; j++, X += u) o.push(cube(X, y, u, q.c || a % 2 || b % 2)); X += 9; }); }
        if (q.side) o.push(brace(x - 14, y1, x - 14, y - GY), txt(x - 30, (y1 + y - GY) / 2 + 6, q.side[a], 'fn-n'));
        y += 7;
      });
      if (q.top) { let X = x; q.cols.forEach((m, b) => { o.push(brace(X, y0 - 14, X + m * u, y0 - 14), txt(X + (m * u) / 2, y0 - 20, q.top[b], 'fn-n')); X += m * u + 9; }); }
    }
    if (q.tag) o.push(txt(x + w / 2, 10 + top + H + 26, minus(q.tag), 'fn-n'));
    x += w;
    if (i < B.length - 1) { if (q.plus) o.push(txt(x + sep / 2, 10 + top + H / 2 + 7, '+', 'ex-op')); x += sep; }
  });
  return svgw(x + 14, 10 + top + H + (groups.some(q => q.tag) ? 36 : 10), o.join(''), aria, 1.15);
}
const looseSay = n => (n === 1 ? 'קובייה בודדת' : `${n} קוביות בודדות`), rowsSay = (r, c) => `${r} שורות של ${c} קוביות`;
// מספרים בשורה, וקשת מעל כל זוג שנוח לחשב קודם. links: [[0, 2, '100']]
export function linkPic(list, op, links, aria) {
  const w = list.map(v => String(v).length * 14 + 26), G = 30, x = [];
  let X = 10;
  w.forEach(q => { x.push(X + q / 2); X += q + G; });
  const y = 52, h = 42, o = [];
  links.forEach(([i, j, s], n) => {
    const d = n ? 1 : -1, b = n ? y + h + 5 : y - 5, k = n ? ' alt' : '';
    o.push(`<path class="ex-arr${k}" d="M${r1(x[i])},${b} C${r1(x[i])},${b + 30 * d} ${r1(x[j])},${b + 30 * d} ${r1(x[j])},${b}"/>`, txt((x[i] + x[j]) / 2, n ? b + 42 : b - 28, s, `nl-alab${k}`));
  });
  list.forEach((v, i) => { o.push(`<rect class="ex-card" x="${r1(x[i] - w[i] / 2)}" y="${y}" width="${w[i]}" height="${h}" rx="9"/>`, txt(x[i], y + 29, v, 'ex-num')); if (i) o.push(txt(x[i] - w[i] / 2 - G / 2, y + 28, minus(op), 'ex-op')); });
  return svgw(X - G + 10, y + h + (links.length > 1 ? 56 : 10), o.join(''), aria, 1.1);
}
// סוגריים בתוך סוגריים: כל זוג סוגריים הוא מסגרת, והמספר שמעליה אומר מתי מחשבים אותה
export function nestPic(src, aria) {
  const depth = l => Math.max(0, ...l.map(x => (x.in ? 1 + depth(x.in) : 0))), D = depth(read(src)), o = [], Y = 20 + D * 17;
  let x = 10;
  const lay = (l, d) => l.forEach((q, i) => {
    if (q.in) { if (i) x += 7; const from = x, at = o.length, hh = 21 + (D - d - 1) * 17; x += 15; lay(q.in, d + 1); x += 15; o.splice(at, 0, `<rect class="nest n${D - d}" x="${r1(from)}" y="${r1(Y - hh)}" width="${r1(x - from)}" height="${2 * hh}" rx="10"/><circle class="nest-c" cx="${r1(from + 2)}" cy="${r1(Y - hh + 3)}" r="11"/>`, txt(from + 2, Y - hh + 8, D - d, 'nest-t')); return; }
    const s = q.o ? minus(q.o) : `${q.n}`, w = q.o ? 26 : s.length * 13.5; o.push(txt(x + w / 2, Y + 8, s, q.o ? 'ex-op' : 'ex-num')); x += w;
  });
  lay(read(src), 0);
  return svgw(x + 10, 2 * Y, o.join(''), aria, 1.15);
}
// קו שבר: מה שמעל הקו הוא מסגרת 1, מה שמתחתיו הוא מסגרת 2, והקו עצמו הוא החילוק
export function barPic(up, down, aria) {
  const W = 300, box = (y, s, n) => `<rect class="nest n1" x="60" y="${y}" width="150" height="42" rx="10"/><circle class="nest-c" cx="60" cy="${y + 4}" r="11"/>${txt(60, y + 9, n, 'nest-t')}${txt(135, y + 29, minus(s), 'ex-num')}`;
  return svgw(W, 136, `${box(12, up, 1)}<line class="fp-edge" x1="46" y1="68" x2="224" y2="68"/>${box(82, down, 2)}<circle class="nest-c" cx="250" cy="68" r="11"/>${txt(250, 73, 3, 'nest-t')}`, aria, 1);
}
// שקיות, ובכל אחת אותם פירות: a תפוחים ו־b אגסים
export function bags(k, a, b, aria) {
  const W = 78, H = 92, o = [];
  for (let i = 0; i < k; i++) {
    const x = 12 + i * (W + 16), y = 22;
    o.push(`<path class="ex-card" d="M${x + 6},${y} H${x + W - 6} L${x + W},${y + H - 10} Q${x + W},${y + H} ${x + W - 10},${y + H} H${x + 10} Q${x},${y + H} ${x},${y + H - 10} Z"/><path class="fp-cut" d="M${x + 24},${y} C${x + 24},${y - 20} ${x + W - 24},${y - 20} ${x + W - 24},${y}"/>`);
    for (let j = 0; j < a + b; j++) o.push(`<circle class="bag${j < a ? '' : ' alt'}" cx="${x + 19 + (j % 3) * 20}" cy="${y + 20 + Math.floor(j / 3) * 22}" r="8.5"/>`);
  }
  return svgw(12 + k * (W + 16) - 4, H + 34, o.join(''), aria, 1.05);
}

/* ======================================================================
   כלים לתרגילים
   ====================================================================== */
/* מגרילים תרגיל לפי תבנית: n הוא מספר, m הוא מספר גדול יותר, ו־k הוא מספר קטן, לכפל ולחילוק. למשל 'm - k * n'.
   חוזרים עד שכל התוצאות בדרך הן מספרים שלמים ונוחים, ואין שני מספרים שווים זה ליד זה. ok: עוד תנאי */
function get(tpl, { n = [2, 12], m = [13, 40], k = [2, 6], max = 100, ok } = {}) {
  const R = { n, m, k };
  for (let i = 0; i < 50000; i++) {
    const s = tpl.replace(/[nmk]/g, c => rnd(...R[c]));
    if (s.match(/\d+/g).some((v, j, L) => j && v === L[j - 1])) continue;
    const W = walk(s);
    if (W.ok && W.steps.every(q => q.r >= 1 && q.r <= max && (rank(q.o) === 1 || (q.a > 1 && q.b > 1 && (q.o === ':' ? q.r > 1 && q.b <= 12 : Math.min(q.a, q.b) <= 10)))) && (!ok || ok(s, W))) return s;
  }
  throw new Error(`no exercise for ${tpl}`);
}
const BOTH = { 1: 'חיבור וחיסור', 2: 'כפל וחילוק' };
const FIRST = 'כפל וחילוק מחשבים לפני חיבור וחיסור.', LTR = 'משמאל לימין';
const inWord = s => (lastOf(s) ? (lastOf(s).bar ? (lastOf(s).s === 'up' ? 'שמעל הקו' : 'שמתחת לקו') : s.path.filter(x => x.in).length > 1 ? 'שבסוגריים הפנימיים' : 'שבסוגריים') : '');
// הכלל שחשוב בתרגיל הזה, במשפט אחד
function ruleOf(src) {
  const S = walk(src).steps, f = S[0], p = lastOf(f), two = f.rest.some(o => rank(o) < rank(f.o));
  if (S.some(s => s.bar)) return `קו שבר הוא כמו סוגריים: קודם מחשבים את כל מה שמעל הקו ואת כל מה שמתחתיו, ורק אחר כך מחלקים.`;
  if (f.path.filter(x => x.in).length > 1) return `מתחילים מהסוגריים הפנימיים ביותר, ומתקדמים החוצה.`;
  if (p) return `קודם מחשבים את מה שבתוך הסוגריים.${two ? ` גם בתוך הסוגריים, ${FIRST.replace('.', '')}.` : ''}`;
  if (two) return `${FIRST}${f.rest.some(o => rank(o) === rank(f.o)) ? ` כשיש כמה פעולות כאלה, מחשבים אותן ${LTR}.` : ''}`;
  if (S.some(s => s.rest.some(o => rank(o) < rank(s.o)))) return FIRST;
  return `${BOTH[rank(f.o)]} הם באותה דרגה, ולכן מחשבים ${LTR}.`;
}
const full = (src, lead) => [{ t: lead || `${ruleOf(src)}`.replace(/\.$/, ':') }, { svg: work(src) }, { m: `${src} = ${val(src)}` }];
/* הטעויות הנפוצות בחישוב של src: סדר לא נכון, התעלמות מהסוגריים, או רק חלק מהחישוב. שם הטעות נקבע לפי הצעד הראשון שבו הסדר שונה */
const parting = (S, X) => S.findIndex((s, i) => !X[i] || op1(s) !== op1(X[i]));
const strays = (src, X) => X.ok && X.steps.every(s => s.r > 0) && X.value !== val(src) && parting(walk(src).steps, X.steps) >= 0; // חישוב בסדר אחר, עם תוצאה אחרת
function slips(src) {
  const W = walk(src), S = W.steps, out = [], add = (v, msg) => { if (Number.isInteger(v) && v >= 0) out.push({ v, msg }); };
  for (const r of ['flat', 'addFirst', 'plusFirst', 'mulFirst', 'fromRight']) {
    const X = walk(src, r), i = parting(S, X.steps);
    if (i < 0 || !X.steps[i] || !X.ok) continue; // חילוק שלא יוצא מספר שלם: אף ילד לא ימשיך משם
    const s = S[i], x = X.steps[i];
    add(X.value, rank(s.o) > rank(x.o) ? `${NAME[s.o]} בא לפני ${NAME[x.o]}. קודם מחשבים את ${tx(op1(s))}.` : `${BOTH[rank(s.o)]} מחשבים לפי הסדר, ${LTR}. קודם מחשבים את ${tx(op1(s))}.`);
  }
  if (/\(/.test(src)) add(val(bare(src)), 'שימו לב לסוגריים. קודם מחשבים את כל מה שבתוכם.');
  S.slice(0, -1).forEach(s => add(s.r, `זו רק התוצאה של ${tx(op1(s))}. עכשיו ממשיכים עם שאר התרגיל.`));
  return out;
}
// רמזים: הכלל, הפעולה הראשונה, ומה נשאר אחריה
function clues(src) {
  const S = walk(src).steps, f = S[0], h = [ruleOf(src)];
  if (S.length > 1) h.push(`קודם מחשבים את ${NAME[f.o]}${inWord(f) ? ' ' + inWord(f) : ''}:\n$${op1(f)} = ${f.r}$`, `${S.length > 2 ? 'עכשיו התרגיל הוא' : 'עכשיו נשאר לחשב'}:\n$${f.after}$`);
  if (S.length > 3) h.push(`אחרי עוד ${S.length - 2 > 2 ? 'כמה פעולות' : 'פעולה אחת'} נשאר:\n$${S.length - 2 > 2 ? S[S.length - 2].after : S[1].after}$`);
  return h;
}
const TIGHT = 'כשמספר או סוגריים כתובים צמוד לסוגריים, בלי סימן ביניהם, הכוונה היא לכפל.';
const calcQ = (src, { tight, ...o } = {}) => num({ prompt: `חשבו:\n$${src}$`, answer: val(src), hints: tight ? [TIGHT, ...clues(src).slice(1)] : clues(src), solution: full(src, tight && `${TIGHT} קודם מחשבים את מה שבסוגריים:`), known: slips(src), ...o });
// "מה מחשבים קודם?" התשובות מופיעות בסדר שבו הן כתובות בתרגיל
const NO_MATTER = 'לא משנה. בכל סדר יוצאת אותה תוצאה';
function whatQ(src, X, lead) {
  const s = walk(src).steps[0], x = X.steps[0], flat = ` ${bare(src).replace(/[{}]/g, '').replace(/\//g, ' : ')} `, at = q => flat.indexOf(` ${op1(q)} `);
  const list = [s, x].sort((a, b) => at(a) - at(b)).map(q => `$${op1(q)}$`);
  return choT({
    prompt: `מה מחשבים קודם בתרגיל הזה?\n$${src}$`, ...fixed([...list, NO_MATTER], list.indexOf(`$${op1(s)}$`)),
    hints: [ruleOf(src), 'אם לא בטוחים, אפשר לחשב בשני הסדרים, ולבדוק אם יוצאת אותה תוצאה.'],
    solution: [...full(src, lead), { t: `אם מתחילים מ־$${op1(x)}$, יוצאת תוצאה אחרת, $${X.value}$, והיא לא נכונה.` }],
  });
}
/* מישהו חישב תרגיל. האם יש טעות, ואם כן מה הטעות? (הניסוח של ליה)
   X: הצעדים בסדר הלא נכון. בחלק מהשאלות אין טעות, ובחלק הסדר נכון אבל יש טעות בתוצאה של אחת השורות */
function mistakeQ(src, X, why) {
  const S = walk(src).steps, i = parting(S, X), c = kid(), e = pick([0, 0, 1, 1, 1, 2]), last = S.length - 1;
  const lines = L => L.map(s => `${op1(s)} = ${s.r}`);
  let shown = lines(e === 1 ? X : S), bad = rnd(0, last), right = '';
  if (e === 2) { // טעות בחישוב באחת השורות. כל השורות שאחריה ממשיכות עם המספר הלא נכון
    let L = null;
    for (let t = 0; t < 200 && !L; t++) { bad = rnd(0, last); L = slipped(src, bad); }
    if (!L) return mistakeQ(src, X, why);
    shown = L.map(s => `${op1(s)} = ${s.r}`); right = `${op1(L[bad])} = ${calc1(L[bad].a, L[bad].o, L[bad].b)}`;
  }
  const [yes, no] = e === 1 ? [S[i], X[i]] : [X[i], S[i]];
  const say = ['אין טעות. החישוב נכון', `הסדר לא נכון. את $${op1(yes)}$ צריך לחשב לפני $${op1(no)}$`, `הסדר נכון, אבל התוצאה בשורה ${bad + 1} לא נכונה`];
  return choT({
    prompt: `${c.n} ${g(c, 'חישב', 'חישבה')} את התרגיל הזה:\n$${src}$\nהאם יש בחישוב ${g(c, 'שלו', 'שלה')} טעות? אם כן, מה הטעות?`, visual: numbered(shown, 'החישוב, שורה אחרי שורה'), ...fixed(say, e),
    hints: [`בודקים שני דברים: אם הסדר נכון, ואם התוצאה של כל שורה נכונה.`, ruleOf(src)],
    solution: e === 1 ? full(src, `${c.n} ${g(c, 'חישב', 'חישבה')} את $${op1(X[i])}$ לפני $${op1(S[i])}$. ${why || (rank(S[i].o) > rank(X[i].o) ? `אבל ${NAME[S[i].o]} בא לפני ${NAME[X[i].o]}.` : `אבל ${BOTH[rank(S[i].o)]} מחשבים ${LTR}.`)} החישוב הנכון:`)
      : e === 2 ? [{ t: `הסדר נכון, אבל בשורה ${bad + 1} התוצאה לא נכונה. צריך להיות:` }, { m: right }, { t: 'החישוב הנכון:' }, { svg: work(src) }, { m: `${src} = ${val(src)}` }]
        : [{ t: 'מחשבים את התרגיל בעצמנו, ומשווים:' }, { svg: work(src) }, { t: 'הסדר נכון, וגם התוצאה של כל שורה נכונה. לכן אין טעות.' }],
  });
}
// החישוב הנכון של src, אבל בצעד bad יש טעות בתוצאה: בכפל פעם אחת יותר מדי או פחות מדי, בחילוק 1 יותר או פחות, ובחיבור ובחיסור 1 או 10
const SLIP = { '*': f => pick([f.a, f.b, -f.a, -f.b]), ':': () => pick([1, -1]), '+': () => pick([1, -1, 10, -10]), '-': () => pick([1, -1, 10, -10]) };
function slipped(src, bad) {
  let s = src;
  const out = [];
  for (let i = 0; i < 12; i++) {
    const W = walk(s), f = W.steps[0];
    if (!f) return null;
    const r = f.r + (i === bad ? SLIP[f.o](f) : 0);
    if (!Number.isInteger(r) || r < 1 || (i === bad && (r === f.r || r === f.a || r === f.b))) return null;
    out.push({ a: f.a, o: f.o, b: f.b, r });
    if (W.steps.length === 1) return out;
    s = replaceFirst(s, r);
  }
  return null;
}
// מחליפים את הפעולה הראשונה שמחשבים במספר r
function replaceFirst(src, r) {
  const L = tidy(read(src)), at = next(L, 'right', []);
  if (at.bar) at.l.splice(at.l.indexOf(at.bar), 1, { n: r }); else at.l.splice(at.k - 1, 3, { n: r });
  return write(tidy(L));
}
// איזו פעולה חסרה? src עם ? במקום פעולה אחת. מחזיר את הפעולות שנותנות את התוצאה r
const SIGNS = ['+', '-', '*', ':'], SIGN_SAY = ['חיבור', 'חיסור', 'כפל', 'חילוק'];
const fits = (tpl, r) => SIGNS.filter(o => { const W = walk(tpl.replace('?', o)); return W.steps.every(s => Number.isFinite(s.r)) && W.value === r; });
function signQ(tpl, op, o = {}) {
  const src = tpl.replace('?', op), r = val(src);
  return choT({
    prompt: `איזו פעולה חסרה?\n$${tpl} = ${r}$`, ...fixed(SIGNS.map((o, i) => `$${o}$ (${SIGN_SAY[i]})`), SIGNS.indexOf(op)), // ליד הסימן גם השם שלו, כי נקודה לבד קשה לראות
    hints: ['אפשר לנסות כל אחת מארבע הפעולות, ולבדוק מתי יוצאת התוצאה הנכונה.', o.hint || ruleOf(src)],
    solution: [{ t: 'מנסים כל פעולה. מחשבים בכל פעם לפי סדר הפעולות, ומחפשים את התוצאה הנכונה. זו הפעולה שמתאימה:' }, { svg: work(src) }, { m: `${src} = ${r}` }],
  });
}

/* ======================================================================
   שלב 1 · קודם כפל וחילוק, אחר כך חיבור וחיסור   (סרטון: 7 + 3 · 5 = 22)
   ====================================================================== */
const odd = (s, rule = 'flat') => walk(s, rule).value !== val(s); // הסדר משנה כאן את התוצאה
function first(level, ctx = {}) {
  const t = kind(ctx, 'first', level === 1 ? ['calc', 'what', 'cubes'] : level === 2 ? ['calc', 'mistake', 'cubes', 'last', 'calc'] : ['calc', 'blank', 'sign', 'biggest', 'mistake']);
  if (t === 'calc') {
    const f = kind(ctx, 'first-f', level === 1 ? ['n + k * n', 'm - k * n', 'n + m : k', 'm - m : k', 'k * n + n', 'm : k + n'] : level === 2 ? ['k * n + k * n', 'k * n - m : k', 'm : k + k * n', 'n + k * n - n', 'k * n - k * n', 'n + k * n + n'] : ['100 - k * n', 'm + k * n', 'm - m : k', 'm + k * n + k * n', 'k * n + m : k + n', 'k * n + k * n - n']);
    return calcQ(level < 3 ? get(f, { n: [2, 10], max: level === 1 ? 60 : 99 }) : get(f, { n: [3, 12], m: [25, 95], k: [3, 9], max: 250 }));
  }
  if (t === 'what') { const s = get(kind(ctx, 'first-w', ['n + k * n', 'm - k * n', 'k * n + n', 'n + m : k', 'm - m : k']), { n: [2, 9], max: 60, ok: s => strays(s, walk(s, 'addFirst')) }); return whatQ(s, walk(s, 'addFirst')); }
  if (t === 'mistake') { const s = get(kind(ctx, 'first-m', level === 2 ? ['n + k * n', 'm - k * n', 'm - m : k', 'n + k * n - n'] : ['k * n + k * n', 'm - k * n', 'k * n - m : k', 'n + k * n - n', 'm + m : k']), { n: [3, 12], k: [2, 6], m: [16, 60], max: 150, ok: s => ['flat', 'addFirst'].some(r => strays(s, walk(s, r))) }); return mistakeQ(s, walk(s, ['flat', 'addFirst'].find(r => strays(s, walk(s, r)))).steps); }
  if (t === 'cubes') return cubesQ(level);
  if (t === 'last') { // שלוש פעולות: כפל, חילוק, וחיבור או חיסור
    const s = get(pick(['k * n + m : k', 'm : k + k * n', 'k * n - m : k', 'm - m : k * k', 'm : k * k + n']), { max: 90 }), S = walk(s).steps, ops = read(s).filter(x => x.o).map(x => x.o), end = S[S.length - 1];
    return choT({
      prompt: `איזו פעולה מחשבים אחרונה בתרגיל הזה?\n$${s}$`, ...fixed(ops.map(o => NAME[o]), ops.indexOf(end.o)),
      hints: [FIRST, `יש כאן גם כפל וגם חילוק. איזו פעולה נשארת אחרי שמחשבים את שניהם?`],
      solution: [...full(s, `${FIRST.replace('.', '')}, ולכן ${NAME[end.o]} נשאר לסוף:`)],
    });
  }
  if (t === 'sign') { for (;;) { const op = pick(SIGNS), f = rank(op) === 2 ? pick(['m ? k + n', 'n ? k + n', 'm ? k - n']) : pick(['m ? k * n', 'n ? k * n', 'm ? n : k']), s = get(f.replace('?', op), { max: 120 }), tpl = signAt(s, f, op); if (fits(tpl, val(s)).length === 1) return signQ(tpl, op); } }
  if (t === 'biggest') { // אותם שלושה מספרים, בפעולות אחרות
    for (;;) {
      const [a, b, c] = [rnd(2, 9), rnd(2, 9), rnd(2, 9)], L = shuffle([`${a} + ${b} * ${c}`, `${a} * ${b} + ${c}`, `${a} * ${b} - ${c}`, `${b} * ${c} - ${a}`, `${a} + ${b} + ${c}`]).slice(0, 3), v = L.map(val), top = Math.max(...v);
      if (new Set([a, b, c]).size < 3 || new Set(v).size < 3 || Math.min(...v) < 1 || v.filter(q => q > top - 12).length < 2) continue;
      return cho({
        prompt: 'באיזה תרגיל יוצאת התוצאה הגדולה ביותר?', ...fixed(L, v.indexOf(top)),
        hints: ['מחשבים כל אחד מהתרגילים, ומשווים בין התוצאות.', `${FIRST} למשל, בתרגיל הראשון מתחילים כך:\n$${op1(walk(L[0]).steps[0])}$`],
        solution: [{ t: 'מחשבים כל תרגיל. קודם כפל, ואחר כך חיבור או חיסור:' }, ...L.map((s, i) => ({ m: `${s} = ${v[i]}` })), { t: `התוצאה הגדולה ביותר היא $${top}$.` }],
      });
    }
  }
  // blank: חסר מספר
  const f = kind(ctx, 'first-b', ['a', 'b', 'c']), b = rnd(3, 9), c = other(b, 2, 9), p = b * c, a = f === 'c' ? p + rnd(4, 30) : rnd(4, 30);
  if (f === 'a') {
    const r = a + p;
    return blankQ(`? + ${b} * ${c}`, r, a, {
      hints: [`קודם מחשבים את הכפל:\n$${b} * ${c} = ${p}$`, `עכשיו מחפשים מספר שאם מוסיפים לו $${p}$, מקבלים $${r}$.`],
      steps: [{ t: 'קודם מחשבים את הכפל:' }, { m: `${b} * ${c} = ${p}` }, { t: `עכשיו מחפשים מספר שאם מוסיפים לו $${p}$, מקבלים $${r}$. כדי למצוא אותו, מחסרים:` }, { m: `${r} - ${p} = ${a}` }],
      known: [{ v: r % c ? r - b : r / c - b, msg: `הכפל בא לפני החיבור. קודם מחשבים את ${tx(`${b} * ${c}`)}.` }],
    });
  }
  const r = f === 'b' ? a + p : a - p, sg = f === 'b' ? '+' : '-';
  return blankQ(`${a} ${sg} ? * ${c}`, r, b, {
    hints: [`קודם מוצאים כמה צריך לצאת בכפל. אחר כך מחפשים את המספר החסר.`, `הכפל צריך לתת:\n$${f === 'b' ? `${r} - ${a}` : `${a} - ${r}`} = ${p}$`],
    steps: [{ t: f === 'b' ? `מתחילים מ־$${a}$, מוסיפים את תוצאת הכפל, ומקבלים $${r}$. לכן תוצאת הכפל היא:` : `מתחילים מ־$${a}$, מחסרים את תוצאת הכפל, ונשארים עם $${r}$. לכן תוצאת הכפל היא:` }, { m: `${f === 'b' ? `${r} - ${a}` : `${a} - ${r}`} = ${p}` }, { t: `איזה מספר כפול $${c}$ נותן $${p}$? כדי למצוא אותו, מחלקים:` }, { m: `${p} : ${c} = ${b}` }],
    known: [{ v: p, msg: `זו התוצאה של הכפל. עכשיו צריך למצוא איזה מספר כפול ${c} נותן ${p}.` }],
  });
}
// מחזירים את סימן השאלה למקום של הפעולה op, לפי התבנית f
function signAt(s, f, op) { const k = f.split(' ').filter(w => w.length === 1 && '+-*:?'.includes(w)).indexOf('?'), T = s.split(' '); let n = -1; return T.map(w => ('+-*:'.includes(w) && ++n === k ? '?' : w)).join(' '); }
// חסר מספר בתרגיל: src עם ? במקום המספר x, ו־r היא התוצאה
function blankQ(src, r, x, { hints, steps, known }) {
  const done = src.replace('?', x);
  return num({
    prompt: `איזה מספר חסר?\n$${src} = ${r}$`, answer: x, hints, known: known.filter(k => Number.isInteger(k.v) && k.v >= 0),
    solution: [...steps, { ok: `בדיקה:\n$${done} = ${r}$ ✓` }, { t: `המספר החסר הוא $${x}$.` }],
  });
}
// ציור של קוביות, ובוחרים את התרגיל שמתאים לו
function cubesQ(level) {
  for (;;) {
    let a, b, c, d, right, wrong, pic, say, v;
    if (level === 1) { // קוביות בודדות ושורות שלמות
      [a, b, c] = [rnd(2, 7), rnd(2, 4), rnd(3, 6)];
      const back = Math.random() < 0.4, L = [{ loose: a, r: b }, { rows: [b], cols: [c], c: 1 }];
      right = back ? `${b} * ${c} + ${a}` : `${a} + ${b} * ${c}`;
      wrong = shuffle([back ? `${b} + ${c} * ${a}` : `${a} * ${b} + ${c}`, `${a} + ${b} + ${c}`, `${b} * ${a} + ${c}`, `${a} * ${c} + ${b}`]);
      pic = cubes(back ? L.reverse() : L, { aria: `${looseSay(a)}, ועוד ${rowsSay(b, c)}` }); say = `בציור יש $${a}$ קוביות בודדות, ועוד $${b}$ שורות של $${c}$ קוביות.`;
    } else { // שתי קבוצות של שורות
      [a, b, c, d] = [rnd(2, 4), rnd(2, 5), rnd(2, 4), rnd(2, 5)];
      right = `${a} * ${b} + ${c} * ${d}`; wrong = shuffle([`${a} + ${b} * ${c} + ${d}`, `${a} * ${c} + ${b} * ${d}`, `${a} + ${b} + ${c} + ${d}`, `${a} * ${d} + ${c} * ${b}`]);
      pic = cubes([{ rows: [a], cols: [b] }, { rows: [c], cols: [d], c: 1 }], { aria: `${rowsSay(a, b)}, ועוד ${rowsSay(c, d)}` }); say = `בציור יש $${a}$ שורות של $${b}$ קוביות, ועוד $${c}$ שורות של $${d}$ קוביות.`;
    }
    v = val(right);
    wrong = wrong.filter((s, i) => val(s) !== v && wrong.findIndex(q => val(q) === val(s)) === i);
    if (wrong.length < 2) continue;
    return cho({
      prompt: 'איזה תרגיל מתאר את כל הקוביות שבציור?', visual: pic, ...choose(right, wrong, 4),
      hints: ['כשיש כמה שורות שוות, כותבים אותן ככפל: מספר השורות, כפול מספר הקוביות בכל שורה.', level === 1 ? 'כמה קוביות בודדות יש בציור? כמה שורות יש, וכמה קוביות בכל שורה?' : 'בציור יש שתי קבוצות. כמה שורות יש בכל קבוצה, וכמה קוביות בכל שורה?'],
      solution: [{ t: `${say} שורות שוות כותבים ככפל:` }, { m: right }, { t: 'קודם מחשבים כמה קוביות יש בשורות, ורק אחר כך מחברים:' }, { m: `${right} = ${v}` }],
    });
  }
}

/* ======================================================================
   שלב 2 · משמאל לימין   (סרטון: 1 + 2 − 3 + 4 − 1 = 3)
   ====================================================================== */
// סיפורים שבהם מורידים b ומוסיפים c, לפי הסדר שבו הדברים קרו. rev: קודם מוסיפים, ורק אחר כך מורידים
const FLOW = [
  () => ({ n: [15, 40], start: a => `באוטובוס היו $${a}$ נוסעים.`, seq: (b, c) => `בתחנה הראשונה ירדו $${b}$, ובתחנה השנייה עלו${NB}$${c}$.`, rev: (b, c) => `בתחנה הראשונה עלו $${c}$, ובתחנה השנייה ירדו${NB}$${b}$.`, ask: 'כמה נוסעים יש עכשיו באוטובוס?' }),
  () => { const p = kid(); return { n: [15, 40], start: a => `על המדף היו $${a}$ ספרים.`, seq: (b, c) => `בבוקר ${p.n} ${g(p, 'לקח', 'לקחה')} $${b}$ ספרים, ובצהריים ${g(p, 'החזיר', 'החזירה')}${NB}$${c}$.`, ask: 'כמה ספרים יש עכשיו על המדף?' }; },
  () => ({ n: [20, 60], start: a => `בחניון היו $${a}$ מכוניות.`, seq: (b, c) => `בשעה הראשונה יצאו $${b}$ מכוניות, ובשעה השנייה נכנסו${NB}$${c}$.`, rev: (b, c) => `בשעה הראשונה נכנסו $${c}$ מכוניות, ובשעה השנייה יצאו${NB}$${b}$.`, ask: 'כמה מכוניות יש עכשיו בחניון?' }),
  () => { const p = kid(); return { n: [40, 90], start: a => `ל${p.n} היו $${a}$ ₪.`, seq: (b, c) => `ביום ראשון ${g(p, 'הוא קנה', 'היא קנתה')} ספר ב־$${b}$ ₪, וביום שני ${g(p, 'קיבל', 'קיבלה')} מתנה של $${c}$ ₪.`, rev: (b, c) => `ביום ראשון ${g(p, 'הוא קיבל', 'היא קיבלה')} מתנה של $${c}$ ₪, וביום שני ${g(p, 'קנה', 'קנתה')} ספר ב־$${b}$ ₪.`, ask: `כמה שקלים יש ${g(p, 'לו', 'לה')} עכשיו?`, big: 1 }; },
];
function leftRight(level, ctx = {}) {
  const t = kind(ctx, 'lr', level === 1 ? ['calc', 'story', 'what'] : level === 2 ? ['calc', 'mistake', 'mixed', 'what', 'calc'] : ['mixed', 'blank', 'same', 'sign', 'mistake']);
  const tricky = s => ['plusFirst', 'mulFirst', 'fromRight'].some(r => odd(s, r)), wrongWay = s => ['plusFirst', 'mulFirst', 'fromRight'].map(r => walk(s, r)).find(X => strays(s, X));
  if (t === 'calc' || t === 'mixed') {
    const f = t === 'mixed' ? kind(ctx, 'lr-x', level === 2 ? ['m - k * n + n', 'm - m : k + n', 'm : k * k + n', 'm - m : k * k'] : ['m - m : k * k + n', 'k * n - n + m : k', 'm - k * n + m : k', 'm : k * k - n + n', 'm - m : k * k - n'])
      : kind(ctx, 'lr-f', level === 1 ? ['m - n + n', 'm : k * k', 'm - n - n', 'm : k : k'] : ['m - n + n - n', 'm - n - n + n', 'm : k * k : k', 'm : k * n', 'm - n + n + n', 'm : k : k * k']);
    return calcQ(get(f, { m: level === 3 ? [20, 80] : [12, 48], n: [2, 12], k: [2, level === 3 ? 8 : 6], max: level === 3 ? 150 : 100, ok: tricky }));
  }
  if (t === 'what') { const s = get(kind(ctx, 'lr-w', level === 1 ? ['m - n + n', 'm : k * k', 'm - n - n'] : ['m - n + n', 'm : k * k', 'm : k : k', 'm - n - n']), { m: [12, 48], ok: s => !!wrongWay(s) && op1(walk(s).steps[0]) !== op1(wrongWay(s).steps[0]) }); return whatQ(s, wrongWay(s)); }
  if (t === 'mistake') { const s = get(kind(ctx, 'lr-m', level === 2 ? ['m - n + n', 'm : k * k', 'm - n - n', 'm - n + n - n'] : ['m - n + k * n', 'm - m : k * k', 'm : k * k + n', 'm - k * n + n', 'm : k * k - n']), { m: [16, 60], max: 100, ok: s => !!wrongWay(s) }); return mistakeQ(s, wrongWay(s).steps); }
  if (t === 'story') {
    const F = pick(FLOW)(), rev = F.rev && Math.random() < 0.3, a = rnd(...F.n), b = F.big ? rnd(12, a - 8) : rnd(3, 12), c = other(b, F.big ? 10 : 2, F.big ? 40 : 12), s = rev ? `${a} + ${c} - ${b}` : `${a} - ${b} + ${c}`, v = val(s);
    return num({
      prompt: `${F.start(a)} ${(rev ? F.rev : F.seq)(b, c)}\n${F.ask}`, answer: v,
      hints: ['כתבו את הסיפור כתרגיל אחד, לפי הסדר שבו הדברים קרו. מה מתווסף, ומה יורד?', `זה התרגיל שמתאים לסיפור:\n$${s}$`, `מחשבים משמאל לימין. קודם:\n$${op1(walk(s).steps[0])} = ${walk(s).steps[0].r}$`],
      solution: full(s, 'כותבים את הסיפור כתרגיל, לפי הסדר שבו הדברים קרו, ומחשבים משמאל לימין:'),
      known: [{ v: a - b - c, msg: `את ה־${c} מוסיפים, ולא מורידים.` }, { v: a + b + c, msg: `את ה־${b} מורידים, ולא מוסיפים.` }, { v: a - b, msg: `צריך עוד להוסיף את ה־${c}.` }, { v: a + c, msg: `צריך עוד להוריד את ה־${b}.` }],
    });
  }
  if (t === 'same') { // לאיזה תרגיל יש אותה תוצאה?
    for (;;) {
      const a = rnd(20, 60), b = rnd(3, 15), c = other(b, 2, 12), s = `${a} - ${b} + ${c}`, v = val(s), right = pick([`${a} + ${c} - ${b}`, b > c ? `${a} - ${b - c}` : `${a} + ${c - b}`]), W = [`${a} - ${b + c}`, `${a} - ${c} + ${b}`, `${a} + ${b} + ${c}`, `${a} + ${b} - ${c}`].filter(q => walk(q).ok && val(q) !== v);
      const wrong = W.filter((q, i) => W.findIndex(z => val(z) === val(q)) === i);
      if (wrong.length < 2) continue;
      const C = choose(right, wrong, 4);
      return cho({
        prompt: `באיזה תרגיל יוצאת אותה תוצאה כמו בתרגיל הזה?\n$${s}$`, ...C,
        hints: [`קודם מחשבים את התרגיל הזה, משמאל לימין:\n$${s}$`, `התוצאה שלו היא $${v}$. עכשיו מחשבים כל אחת מהתשובות, ומחפשים את אותה תוצאה.`],
        solution: [{ t: 'מחשבים משמאל לימין:' }, { m: `${s} = ${v}` }, { t: 'מחשבים גם את התשובות:' }, ...C.choices.map(q => ({ m: `${q} = ${val(q)}` })), { t: `אותה תוצאה יוצאת בתרגיל $${right}$.` }],
      });
    }
  }
  if (t === 'sign') { for (;;) { const [f, op] = pick([['m ? k * k', ':'], ['m - n ? n', '+'], ['m - n ? n', '-'], ['m : k ? k', '*'], ['m : k ? k', ':'], ['m ? n + n', '-']]), s = get(f.replace('?', op), { m: [16, 72], max: 150 }), tpl = signAt(s, f, op); if (fits(tpl, val(s)).length === 1) return signQ(tpl, op); } }
  // blank: a - ? + c = r
  const x = rnd(3, 15), c = other(x, 2, 14), a = rnd(32, 60), plus = Math.random() < 0.6, r = plus ? a - x + c : a - x - c;
  const mid = a - x, back = plus ? `${r} - ${c}` : `${r} + ${c}`;
  return blankQ(`${a} - ? ${plus ? '+' : '-'} ${c}`, r, x, {
    hints: [`הולכים מהסוף להתחלה. לפני ש${plus ? 'הוסיפו' : 'הורידו'} את ה־$${c}$, כמה היה?`, `לפני הפעולה האחרונה היה:\n$${back} = ${mid}$`],
    steps: [{ t: `הפעולה האחרונה היא ${plus ? 'החיבור' : 'החיסור'} של $${c}$, ואחריה יוצא $${r}$. לכן לפניה היה:` }, { m: `${back} = ${mid}` }, { t: `כלומר, הורידו מ־$${a}$ מספר, ונשאר $${mid}$. המספר הוא:` }, { m: `${a} - ${mid} = ${x}` }],
    known: [{ v: a - r - c, msg: `בדקו שוב. קודם מורידים מ־${a} את המספר החסר, ורק אחר כך ${plus ? 'מוסיפים' : 'מורידים'} ${c}.` }, { v: mid, msg: `זה המספר שנשאר אחרי החיסור. כמה הורידו מ־${a} כדי להגיע אליו?` }],
  });
}

/* ======================================================================
   שלב 3 · סוגריים   (סרטון: 8 + (5)(4) − (6 + 10 : 2) + 44 = 61)
   ====================================================================== */
const noParens = s => walk(bare(s)); // כאילו לא שמו לב לסוגריים
function parens(level, ctx = {}) {
  const t = kind(ctx, 'par', level === 1 ? ['calc', 'cubes', 'what'] : level === 2 ? ['calc', 'mistake', 'drop', 'tight', 'calc'] : ['calc', 'where', 'blank', 'mistake', 'calc']);
  const far = s => noParens(s).value !== val(s);
  if (t === 'calc') {
    const f = kind(ctx, 'par-f', level === 1 ? ['(n + n) * k', 'k * (n - n)', 'm - (n + n)', '(n + n) : k', 'm - (n - n)', 'm : (n - n)'] : level === 2 ? ['m - (n + k * k)', '(n + m : k) * k', '(n + n) * (n - n)', 'k * (k * n - n)', 'm - k * (n - n)', 'k * (n + n) - n', '(m - k * n) : k'] : ['n + k * n - (n + m : k)', 'm - (n + k * n) + n', '(m - n) : k + k * (n + n)', 'n + k * k - (n + m : k) + m', '(k * n - n) : k + m : k']);
    return calcQ(get(f, { m: level === 1 ? [14, 48] : [18, 70], n: [2, 12], k: [2, 6], max: level === 3 ? 160 : 100, ok: far }));
  }
  if (t === 'tight') return calcQ(get(kind(ctx, 'par-t', ['k(n + n)', 'k(n - n) + n', '(n + n)(n - n)', 'm - k(n - n)', 'k(n + n) - n']), { n: [2, 9], m: [20, 60], max: 100, ok: far }), { tight: true });
  if (t === 'what') { const s = get(kind(ctx, 'par-w', ['(n + n) * k', 'k * (n - n)', 'm - (n + n)', 'k * (n + n)', 'm - (n - n)']), { m: [14, 40], max: 90, ok: s => strays(s, noParens(s)) && op1(noParens(s).steps[0]) !== op1(walk(s).steps[0]) }); return whatQ(s, noParens(s)); }
  if (t === 'mistake') { const s = get(kind(ctx, 'par-m', level === 2 ? ['(n + n) * k', 'k * (n - n)', 'm - (n + n)', 'm - (n - n)', '(n + n) : k'] : ['m - (n + k * n)', 'k * (n + n) - n', 'k * (n + m : k)', 'm - k * (n - n)', '(m - n) : k + n']), { m: [16, 60], max: 120, ok: s => strays(s, noParens(s)) }); return mistakeQ(s, noParens(s).steps, 'אבל קודם מחשבים את מה שבסוגריים.'); }
  if (t === 'cubes') return parenCubesQ();
  if (t === 'drop') { // סוגריים מיותרים: הפעולה שבתוכם מחושבת קודם גם בלעדיהם
    for (;;) {
      const [a, b, c] = [rnd(6, 20), rnd(2, 6), rnd(2, 6)], right = pick([`${a} + (${b} * ${c})`, `${a} - (${b} * ${c})`, `(${a} * ${b}) - ${c}`, `(${a} + ${b}) - ${c}`, `(${b} * ${c}) + ${a}`]), W = shuffle([`(${a} + ${b}) * ${c}`, `${a} - (${b} + ${c})`, `${a} * (${b} + ${c})`, `(${a} - ${b}) * ${c}`, `${a} - (${b} - ${c})`]).filter(s => walk(s).ok && val(s) > 0 && walk(s).steps[0].r > 0 && noParens(s).ok && noParens(s).value !== val(s)).slice(0, 2);
      if (new Set([a, b, c]).size < 3 || !walk(right).ok || val(right) < 1 || W.length < 2) continue;
      const C = choose(right, W), line = s => [{ m: `${s} = ${val(s)}` }, { m: `${bare(s)} = ${val(bare(s))}` }];
      return cho({
        prompt: 'באיזה תרגיל אפשר למחוק את הסוגריים, והתוצאה לא תשתנה?', ...C,
        hints: ['מחשבים כל תרגיל פעמיים: פעם עם הסוגריים, ופעם בלעדיהם.', 'בודקים אם הפעולה שבסוגריים מחושבת ראשונה גם לפי הסדר הרגיל.'],
        solution: [{ t: 'בתרגיל הזה התוצאה לא משתנה:' }, ...line(right), { t: `גם בלי הסוגריים מתחילים מ־$${op1(walk(right).steps[0])}$, ולכן הסוגריים מיותרים. בשני התרגילים האחרים התוצאה משתנה:` }, ...W.flatMap(line), { t: 'לכן התשובה היא:' }, { m: right }],
      });
    }
  }
  if (t === 'where') { // לאן צריך להוסיף סוגריים?
    for (;;) {
      const f = pick([['m - n + k * k', '(m - n + k) * k', 'm - (n + k) * k', 'm - (n + k * k)'], ['n + k * n - k', '(n + k) * n - k', 'n + k * (n - k)', '(n + k) * (n - k)'], ['k * n + m : k', 'k * (n + m) : k', '(k * n + m) : k', 'k * (n + m : k)'], ['m - k * n - k', '(m - k) * n - k', 'm - k * (n - k)', '(m - k) * (n - k)']]);
      const N = { m: [rnd(14, 40)], n: [rnd(3, 9)], k: [rnd(2, 6), rnd(2, 5)] }, put = s => { let i = 0; return s.replace(/[mnk]/g, c => (c === 'k' ? N.k[Math.min(i++, 1)] : N[c][0])); };
      const [base, ...L] = f.map(put), v = L.map(val), D = base.match(/\d+/g);
      if (new Set(D).size < D.length) continue; // כל מספר מופיע פעם אחת
      if (L.some(s => !walk(s).ok || val(s) > 200) || new Set([val(base), ...v]).size < 4) continue;
      const C = shuffle(L), right = pick(C), r = val(right);
      return cho({
        prompt: `הוסיפו סוגריים לתרגיל הזה, כך שהתוצאה תהיה $${r}$:\n$${base}$\nאיזה תרגיל מקבלים?`, ...fixed(C, C.indexOf(right)),
        hints: ['אפשר לחשב כל אחד מהתרגילים שבתשובות, ולבדוק איפה יוצאת התוצאה הזו.', 'בכל אחד מהם מתחילים ממה שבתוך הסוגריים.'],
        solution: [{ t: 'מחשבים כל תרגיל. קודם את מה שבסוגריים:' }, ...C.map(s => ({ m: `${s} = ${val(s)}` })), { t: `התוצאה $${r}$ יוצאת כאן:` }, { m: `${right} = ${r}` }],
      });
    }
  }
  // blank: חסר מספר בתוך הסוגריים
  const f = kind(ctx, 'par-b', ['a', 'b', 'c', 'd']), c = rnd(2, 8), s = rnd(4, 12), x = f === 'd' ? s + rnd(3, 12) : rnd(2, s - 2 > 9 ? 9 : s - 2), a = f === 'a' || f === 'c' ? s - x : f === 'b' ? s + x : x - s, big = f === 'c' ? s + rnd(5, 30) : 0;
  const [src, r, box, last] = f === 'a' ? [`(${a} + ?) * ${c}`, s * c, `${s * c} : ${c}`, `${s} - ${a}`] : f === 'b' ? [`${c} * (${a} - ?)`, c * s, `${c * s} : ${c}`, `${a} - ${s}`] : f === 'c' ? [`${big} - (? + ${a})`, big - s, `${big} - ${big - s}`, `${s} - ${a}`] : [`(? - ${a}) * ${c}`, s * c, `${s * c} : ${c}`, `${s} + ${a}`];
  const inside = src.match(/\((.*?)\)/)[1];
  return blankQ(src, r, x, {
    hints: [`קודם מוצאים כמה צריך לצאת בתוך הסוגריים. אחר כך מחפשים את המספר החסר.`, `בתוך הסוגריים צריך לצאת:\n$${box} = ${s}$`],
    steps: [{ t: f === 'c' ? `מ־$${big}$ מורידים את כל מה שבסוגריים, ונשאר $${r}$. לכן בסוגריים צריך לצאת:` : `מה שבסוגריים, כפול $${c}$, נותן $${r}$. לכן בסוגריים צריך לצאת:` }, { m: `${box} = ${s}` }, { t: `עכשיו רואים איזה מספר חסר בסוגריים:\n$${inside} = ${s}$` }, { m: `${last} = ${x}` }],
    known: [{ v: s, msg: `זה כל מה שצריך לצאת בסוגריים. עכשיו מצאו את המספר החסר שבתוכם.` }, ...(f === 'a' ? [{ v: (r - a) / c, msg: 'קודם מחשבים את מה שבסוגריים, ורק אחר כך כופלים.' }] : f === 'c' ? [{ v: big - r + a, msg: `בסוגריים יש חיבור, ולכן גם ${a} יורד מ־${big}.` }] : [])],
  });
}
// שורות בשני צבעים: (a + b) · c, מול a + b · c
function parenCubesQ() {
  for (;;) {
    const [a, b, c] = [rnd(1, 4), rnd(1, 4), rnd(3, 6)], both = Math.random() < 0.65, X = Math.max(2, a), Y = Math.max(2, b);
    const right = both ? `(${X} + ${Y}) * ${c}` : `${X} + ${Y} * ${c}`, v = val(right);
    const wrong = shuffle([both ? `${X} + ${Y} * ${c}` : `(${X} + ${Y}) * ${c}`, `${X} * ${Y} + ${c}`, `(${X} + ${c}) * ${Y}`, `${X} * (${Y} + ${c})`]).filter((s, i, L) => val(s) !== v && L.findIndex(q => val(q) === val(s)) === i);
    const must = both ? `${X} + ${Y} * ${c}` : `(${X} + ${Y}) * ${c}`;
    if (val(must) === v || wrong.length < 3 || X === Y) continue;
    const C = choose(right, [must, ...wrong.filter(s => s !== must && val(s) !== val(must))], 4);
    return cho({
      prompt: 'באיזה תרגיל מחשבים כמה קוביות יש בציור?', visual: cubes(both ? [{ rows: [X, Y], cols: [c] }] : [{ loose: X, r: Y }, { rows: [Y], cols: [c], c: 1 }], { aria: both ? `${X + Y} שורות של ${c} קוביות: ${X} שורות בצבע אחד ו־${Y} שורות בצבע שני` : `${looseSay(X)}, ועוד ${rowsSay(Y, c)}` }), ...C,
      hints: ['כמה שורות יש בציור, וכמה קוביות בכל שורה? האם יש גם קוביות בודדות?', both ? 'יש שורות בשני צבעים. קודם סופרים כמה שורות יש ביחד.' : 'הקוביות הבודדות לא נמצאות בתוך שורות, ולכן לא כופלים אותן.'],
      solution: both ? [{ t: `יש $${X}$ שורות בצבע אחד ו־$${Y}$ שורות בצבע שני, ובכל שורה $${c}$ קוביות. קודם מחברים את השורות, ואחר כך כופלים. כדי שהחיבור יהיה ראשון, צריך סוגריים:` }, { svg: work(right) }, { m: `${right} = ${v}` }]
        : [{ t: `יש $${X}$ קוביות בודדות, ועוד $${Y}$ שורות של $${c}$ קוביות. כופלים רק את השורות, ולכן לא צריך סוגריים:` }, { svg: work(right) }, { m: `${right} = ${v}` }],
    });
  }
}

/* ======================================================================
   שלב 4 · סוגריים בתוך סוגריים   (סרטון: 7 · 2 + (7 + 3 · (5 − 2)) : 4 · 2 = 22)
   ====================================================================== */
const DEEP = /\(([^()]*)\)/; // הסוגריים הפנימיים הראשונים
const pairsOf = s => { const T = bare(s).split(' '), L = []; for (let i = 0; i + 2 < T.length; i += 2) L.push(T.slice(i, i + 3).join(' ')); return L; }; // כל הפעולות שכתובות בתרגיל, לפי הסדר
const noInner = s => walk(s.replace(DEEP, '$1')); // כאילו לא שמו לב לסוגריים הפנימיים
function nested(level, ctx = {}) {
  const t = kind(ctx, 'nes', level === 1 ? ['calc', 'what', 'next'] : level === 2 ? ['calc', 'next', 'mistake', 'calc', 'what'] : ['calc', 'blank', 'mistake', 'calc', 'next']);
  const far = s => noInner(s).value !== val(s) && noParens(s).value !== val(s);
  if (t === 'calc') {
    const f = kind(ctx, 'nes-f', level === 1 ? ['m - (m - (n - n))', 'k * (m - (n + n))', '(m - (n - n)) * k', 'm - (m - (n + n))', '(m - (n + n)) * k'] : level === 2 ? ['k * (m - (n + k * k))', '((n + n) * k - n) : k', 'm - k * (m - (n + n))', 'm - (m - (n + m : k))', 'n + (m - (n - n)) : k', '((n - n) * k + n) * k'] : ['k * k + (n + k * (n - n)) : k * k', 'm - (n + k * (n - n)) : k', '(m - (n + n) : k) * k', 'n + k * (m - (k * n - n))', 'k * (n + k * (n - n)) - m']);
    const s = get(f, { m: level === 1 ? [10, 30] : [14, 60], n: [2, 12], k: [2, 5], max: level === 3 ? 150 : 100, ok: far });
    return calcQ(s, { known: [...(noInner(s).ok ? [{ v: noInner(s).value, msg: 'מתחילים מהסוגריים הפנימיים. קודם מחשבים את כל מה שבתוכם.' }] : []), ...slips(s)] });
  }
  if (t === 'what') { // שלוש פעולות לבחירה, לפי הסדר שבו הן כתובות
    const s = get(kind(ctx, 'nes-w', level === 1 ? ['m - (m - (n - n))', 'k * (m - (n + n))', 'm - (m - (n + n))'] : ['m - (n + k * (n - n))', 'k * (m - (n + n)) + n', 'm - k * (m - (n + n))']), { m: [10, 40], max: 99, ok: s => far(s) && new Set(pairsOf(s)).size === pairsOf(s).length }), L = pairsOf(s), right = op1(walk(s).steps[0]);
    const skip = L.find(q => q !== right), list = L.length > 3 ? L.filter(q => q !== skip) : L; // רק שלוש תשובות
    return cho({
      prompt: `מה מחשבים קודם בתרגיל הזה?\n$${s}$`, ...fixed(list, list.indexOf(right)),
      hints: ['כשיש סוגריים בתוך סוגריים, מתחילים מהסוגריים שאין בתוכם סוגריים אחרים.', 'מצאו את המקום האחרון שבו נפתחים סוגריים, ואת המקום שבו הם נסגרים. מה כתוב ביניהם?'],
      solution: full(s),
    });
  }
  if (t === 'next') { // איך נראה התרגיל אחרי הצעד הראשון?
    for (;;) {
      const s = get(kind(ctx, 'nes-n', level === 1 ? ['m - (m - (n - n))', 'k * (m - (n + n))', 'm - (m - (n + n))'] : ['m - k * (m - (n + n))', 'k * (m - (n + n)) - n', 'm - (n + k * (n - n))', '(m - (n - n)) : k + n']), { m: [12, 50], max: 100, ok: far }), f = walk(s).steps[0], put = x => s.replace(DEEP, String(x)), right = put(f.r);
      const wrong = [right.replace(DEEP, '$1'), put(f.o === '-' ? f.a + f.b : Math.abs(f.a - f.b)), s.replace(DEEP, `${f.a}`), put(`${f.r}`).replace(String(f.r), `${f.b}`)].filter((q, i, L) => q !== right && L.indexOf(q) === i && val(q) !== val(right)).slice(0, 3);
      if (wrong.length < 3) continue;
      return cho({
        prompt: `מחשבים קודם את הסוגריים הפנימיים. איך נראה התרגיל אחר כך?\n$${s}$`, ...choose(right, wrong),
        hints: [`אלה הסוגריים הפנימיים:\n$(${op1(f)})$`, 'במקום הסוגריים הפנימיים כותבים את התוצאה שלהם. כל השאר נשאר כמו שהיה, גם הסוגריים החיצוניים.'],
        solution: [{ t: 'מחשבים את הסוגריים הפנימיים:' }, { m: `${op1(f)} = ${f.r}` }, { t: `כותבים $${f.r}$ במקומם. הסוגריים החיצוניים נשארים, כי עוד לא חישבנו אותם:` }, { m: right }],
      });
    }
  }
  if (t === 'mistake') { const s = get(kind(ctx, 'nes-m', level === 2 ? ['m - (m - (n - n))', 'k * (m - (n - n))', 'k * (m - (n + n))', 'm - (m - (n + n))'] : ['m - k * (n - (n - n))', '(m - (n - n)) : k + n', 'm - (n + k * (n - n))', 'k * (m - (n + n)) - n']), { m: [12, 60], max: 150, ok: s => strays(s, noInner(s)) }); return mistakeQ(s, noInner(s).steps, 'אבל מתחילים מהסוגריים הפנימיים.'); }
  // blank: c * (a - (? + b)) = r, או a - (b - (? - c)) = r
  const c = rnd(2, 6), x = rnd(2, 9), b = rnd(2, 9), s = x + b, a = s + rnd(2, 10), out = a - s, r = c * out;
  return blankQ(`${c} * (${a} - (? + ${b}))`, r, x, {
    hints: ['הולכים מבחוץ פנימה: קודם מוצאים כמה צריך לצאת בסוגריים החיצוניים, ואחר כך בפנימיים.', `בסוגריים החיצוניים צריך לצאת:\n$${r} : ${c} = ${out}$`, `בסוגריים הפנימיים צריך לצאת:\n$${a} - ${out} = ${s}$`],
    steps: [{ t: `מה שבסוגריים החיצוניים, כפול $${c}$, נותן $${r}$. לכן יוצא בהם:` }, { m: `${r} : ${c} = ${out}` }, { t: `מ־$${a}$ מורידים את הסוגריים הפנימיים, ונשאר $${out}$. לכן בפנימיים יוצא:` }, { m: `${a} - ${out} = ${s}` }, { t: `המספר החסר ועוד $${b}$ הם $${s}$:` }, { m: `${s} - ${b} = ${x}` }],
    known: [{ v: s, msg: `זה מה שצריך לצאת בסוגריים הפנימיים. עכשיו מצאו את המספר החסר שבתוכם.` }, { v: out, msg: `זה מה שצריך לצאת בסוגריים החיצוניים. המשיכו משם אל הסוגריים הפנימיים.` }],
  });
}

/* ======================================================================
   שלב 5 · קו שבר במקום חילוק
   ====================================================================== */
const unbar = s => s.replace(/\{([^{}\/]*)\/([^{}\/]*)\}/g, '$1 : $2'); // כאילו הקו מחלק רק את המספרים שלידו
const flatBar = s => { // בשורה אחת, עם סוגריים במקום הקו
  const side = q => (/ [-+*:] /.test(q) ? `(${q})` : q);
  return s.replace(/\{([^{}\/]*)\/([^{}\/]*)\}/g, (_, a, b) => `${side(a)} : ${side(b)}`);
};
function bar(level, ctx = {}) {
  const t = kind(ctx, 'bar', level === 1 ? ['calc', 'same', 'what'] : level === 2 ? ['calc', 'toBar', 'mistake', 'calc', 'same'] : ['calc', 'mistake', 'blank', 'calc', 'toBar']);
  const far = s => walk(unbar(s)).value !== val(s);
  if (t === 'calc') {
    const f = kind(ctx, 'bar-f', level === 1 ? ['{n + m/k}', '{m - n/k}', '{m/n + n}', '{m/n - n}'] : level === 2 ? ['{m + n/n - n}', 'n + {m + n/k}', '{n + k * n/k}', 'm - {m - n/k}', '{m - n/n + n}', 'k * {m + n/k}'] : ['{k * n + n/n - n}', '{m - k * n/n - k}', '{m + n/k} + {m - n/k}', 'm - k * {m + n/k}', '{k * n - n/k} : k', '{m + n/k * k}']);
    const s = get(f, { m: level === 1 ? [12, 40] : [14, 60], n: [2, 12], k: [2, 6], max: level === 3 ? 150 : 100, ok: far }), u = walk(unbar(s));
    return calcQ(s, { known: [...(u.ok ? [{ v: u.value, msg: 'קו השבר הוא כמו סוגריים. קודם מחשבים את כל מה שמעל הקו ואת כל מה שמתחתיו, ורק אחר כך מחלקים.' }] : []), ...slips(s)] });
  }
  if (t === 'what') { const s = get(kind(ctx, 'bar-w', ['{n + m/k}', '{m - n/k}', '{m/n + n}', '{m/n - n}']), { m: [12, 40], ok: s => strays(s, walk(unbar(s))) && op1(walk(unbar(s)).steps[0]) !== op1(walk(s).steps[0]) }); return whatQ(s, walk(unbar(s)), `קו שבר הוא כמו סוגריים, ולכן מתחילים ממה שכתוב ${lastOf(walk(s).steps[0]).s === 'up' ? 'מעל הקו' : 'מתחת לקו'}:`); }
  if (t === 'mistake') { const s = get(kind(ctx, 'bar-m', level === 2 ? ['{n + m/k}', '{m - n/k}', '{m/n + n}', 'n + {m + n/k}'] : ['{m + n/k} - n', '{m - n/k} * k', '{k * n + n/k}', 'm - {m - n/k}']), { m: [12, 60], max: 120, ok: s => strays(s, walk(unbar(s))) }); return mistakeQ(s, walk(unbar(s)).steps, 'אבל קו שבר הוא כמו סוגריים, ולכן מתחילים מכל מה שמעל הקו או מתחתיו.'); }
  if (t === 'same') { // איזה תרגיל, בלי קו שבר, הוא אותו תרגיל?
    for (;;) {
      const s = get(pick(level === 1 ? ['{m + n/k}', '{m - n/k}', '{m/n + n}'] : ['{m + n/n - n}', '{m - n/n + n}', '{m/n + n}', 'n + {m + n/k}']), { m: [16, 60], n: [2, 12], ok: far }), right = flatBar(s), T = bare(right).split(' ');
      const [a, o1, b, o2, c, o3, d] = T, W = T.length === 5 ? [T.join(' '), o1 === ':' ? `(${a} : ${b}) ${o2} ${c}` : `${a} ${o1} (${b} : ${c})`, o1 === ':' ? `${b} : (${a} ${o2} ${c})` : `${a} : ${c} ${o1} ${b}`, o1 === ':' ? `(${a} ${o2} ${b}) : ${c}` : `${c} : (${a} ${o1} ${b})`] : o1 === '+' && o2 === '+' ? [T.join(' '), `(${a} + ${b} + ${c}) : ${d}`, `${a} + ${b} + (${c} : ${d})`] : [T.join(' '), `(${a} ${o1} ${b}) : ${c} ${o3} ${d}`, `${a} ${o1} ${b} : (${c} ${o3} ${d})`];
      const wrong = W.filter((q, i) => { const w = walk(q); return Number.isFinite(w.value) && w.value !== val(s) && W.findIndex(z => val(z) === w.value) === i; });
      if (wrong.length < 2) continue;
      return cho({
        prompt: `איך כותבים את התרגיל הזה בשורה אחת, בלי קו שבר?\n$${s}$`, ...choose(right, wrong, 4),
        hints: ['קו שבר הוא כמו סוגריים: מחשבים קודם את כל מה שמעליו ואת כל מה שמתחתיו.', 'כשכותבים את אותו תרגיל בשורה אחת, צריך לשים בסוגריים כל חלק שיש בו יותר ממספר אחד.'],
        solution: [{ t: 'כל חלק שיש בו יותר ממספר אחד כותבים בסוגריים, ובמקום קו השבר כותבים סימן של חילוק:' }, { m: right }, { t: 'בשני התרגילים יוצאת אותה תוצאה:' }, { m: `${s} = ${val(s)}` }, { m: `${right} = ${val(s)}` }],
      });
    }
  }
  if (t === 'toBar') { // מסוגריים לקו שבר
    for (;;) {
      const s = get(pick(['(m + n) : (n - n)', '(m - n) : (n + n)', '(m + n) : k', '(m - n) : k']), { m: [16, 60], n: [2, 12] }), T = bare(s).split(' '), [a, o1, b, , c, o3, d] = T, four = T.length === 7;
      const right = four ? `{${a} ${o1} ${b}/${c} ${o3} ${d}}` : `{${a} ${o1} ${b}/${c}}`, wrong = four ? [`${a} ${o1} {${b}/${c} ${o3} ${d}}`, `{${a} ${o1} ${b}/${c}} ${o3} ${d}`, `${a} ${o1} {${b}/${c}} ${o3} ${d}`] : [`${a} ${o1} {${b}/${c}}`, `{${a}/${c}} ${o1} ${b}`, `{${c}/${a} ${o1} ${b}}`];
      if (wrong.some(q => val(q) === val(s))) continue;
      return cho({
        prompt: `איך כותבים את התרגיל הזה עם קו שבר?\n$${s}$`, ...choose(right, wrong, 4),
        hints: ['כל מה שמחלקים נכתב מעל הקו. כל מה שמחלקים בו נכתב מתחת לקו.', four ? 'יש כאן שני זוגות סוגריים. הזוג הראשון עובר אל מעל הקו, והזוג השני אל מתחת לקו.' : 'מה שבסוגריים עובר כולו אל מעל הקו.'],
        solution: [{ t: `מה שלפני סימן החילוק נכתב מעל הקו, ומה שאחריו נכתב מתחת לקו. הסוגריים כבר לא נחוצים, כי הקו עצמו מראה מה מחשבים קודם:` }, { m: right }, { t: 'בשני התרגילים יוצאת אותה תוצאה:' }, { m: `${s} = ${val(s)}` }, { m: `${right} = ${val(s)}` }],
      });
    }
  }
  // blank: חסר מספר מעל הקו
  const c = rnd(2, 8), r = rnd(3, 10), T = c * r, plus = Math.random() < 0.6, b = rnd(2, plus ? T - 2 > 15 ? 15 : T - 2 : 12), x = plus ? T - b : T + b;
  return blankQ(`{? ${plus ? '+' : '-'} ${b}/${c}}`, r, x, {
    hints: ['קודם מוצאים כמה צריך לצאת מעל הקו. אחר כך מחפשים את המספר החסר.', `מעל הקו צריך לצאת:\n$${r} * ${c} = ${T}$`],
    steps: [{ t: `מה שמעל הקו, חלקי $${c}$, הוא $${r}$. לכן מעל הקו צריך לצאת:` }, { m: `${r} * ${c} = ${T}` }, { t: plus ? `המספר החסר ועוד $${b}$ הם $${T}$:` : `כשמורידים $${b}$ מהמספר החסר, נשאר $${T}$:` }, { m: `${plus ? `${T} - ${b}` : `${T} + ${b}`} = ${x}` }],
    known: [{ v: T, msg: `זה כל מה שצריך לצאת מעל הקו. עכשיו מצאו את המספר החסר.` }, { v: plus ? c * (r - b) : c * (r + b), msg: 'קו השבר מחלק את כל מה שמעליו, ולא רק את המספר החסר.' }],
  });
}

/* ======================================================================
   שלב 6 · חיבור בסדר שנוח   (סרטון: 5 + 8 + 5 = 5 + 5 + 8 = 18)
   ====================================================================== */
const roundish = v => v % 10 === 0;
const EASY = 'חשבו בדרך שנוחה לכם:';
// a + b + c בסדר אקראי, אבל בלי שהזוג הנוח יהיה בהתחלה
const apart = (p, q, z) => pick([[p, z, q], [q, z, p], [z, p, q], [z, q, p]]);
function addEasy(level, ctx = {}) {
  const t = kind(ctx, 'add', level === 1 ? ['three', 'pair', 'swap', 'three'] : level === 2 ? ['four', 'minus', 'near', 'same', 'pair'] : ['four', 'minus', 'near', 'same', 'mistake']);
  if (t === 'three' || t === 'pair') {
    for (;;) {
      const R = level === 1 ? pick([20, 30, 40, 50, 60, 100]) : pick([60, 80, 100, 100, 200]), a = rnd(3, R - 3), c = R - a, b = rnd(5, level === 1 ? 40 : 90), L = apart(a, c, b);
      if (roundish(a) || roundish(b) || roundish(a + b) || roundish(b + c) || a === c) continue;
      const v = R + b, s = L.join(' + '), [i, j] = [L.indexOf(a), L.indexOf(c)].sort(), two = `${L[i]} + ${L[j]}`;
      const sol = [{ t: `הסכום של $${L[i]}$ ושל $${L[j]}$ הוא מספר עגול, ולכן נוח להתחיל מהם:` }, { svg: linkPic(L, '+', [[i, j, R]], `המספרים ${L.join(', ')}. קשת מחברת את ${L[i]} ואת ${L[j]}, שהסכום שלהם הוא ${R}`) }, { m: `${two} = ${R}` }, { m: `${R} + ${b} = ${v}` }];
      if (t === 'pair') {
        const P = [`${L[0]} + ${L[1]}`, `${L[0]} + ${L[2]}`, `${L[1]} + ${L[2]}`];
        return cho({
          prompt: `רוצים לחשב בראש את התרגיל הזה. איזה זוג הכי נוח לחבר קודם?\n$${s}$`, ...fixed(P, P.indexOf(two)),
          hints: ['מחפשים שני מספרים שהסכום שלהם הוא מספר עגול, כלומר מספר שנגמר ב־$0$.', 'מסתכלים על הספרה האחרונה של כל מספר. אילו שתי ספרות אחרונות נותנות יחד $10$?'],
          solution: sol,
        });
      }
      return num({
        prompt: `${EASY}\n$${s}$`, answer: v, solution: sol,
        hints: ['מחפשים שני מספרים שהסכום שלהם הוא מספר עגול, כלומר מספר שנגמר ב־$0$. מותר לשנות את הסדר, כי יש כאן רק חיבור.', `זה הזוג הנוח:\n$${two} = ${R}$`, `עכשיו נשאר לחשב:\n$${R} + ${b}$`],
        known: [{ v: v - 10, msg: `חסרה לכם עשרת אחת. בדקו שוב: ${tx(two)} הם ${R}.` }, { v: v + 10, msg: `יש לכם עשרת אחת יותר מדי. בדקו שוב: ${tx(two)} הם ${R}.` }, { v: R, msg: `זה הסכום של שני מספרים. צריך עוד להוסיף ${b}.` }],
      });
    }
  }
  if (t === 'swap') { // איפה מותר להחליף את הסדר?
    const k = rnd(2, 9), m = k * rnd(2, 9), L = shuffle([`${m} + ${k}`, `${m} - ${k}`, `${m} : ${k}`]);
    return cho({
      prompt: 'באיזה תרגיל אפשר להחליף את המקום של שני המספרים, והתוצאה לא תשתנה?', ...fixed(L, L.indexOf(`${m} + ${k}`)),
      hints: ['כותבים כל תרגיל גם בסדר ההפוך, ובודקים מה יוצא.', `נסו קודם את החיסור: מתחילים מ־$${k}$, ורוצים להוריד $${m}$. האם זה אותו דבר כמו להוריד $${k}$ מ־$${m}$?`],
      solution: [{ t: 'בחיבור הסדר לא משנה:' }, { m: `${m} + ${k} = ${m + k}` }, { m: `${k} + ${m} = ${m + k}` }, { t: `בחיסור הסדר חשוב. להוריד $${k}$ מ־$${m}$ זה לא כמו להוריד $${m}$ מ־$${k}$. גם בחילוק הסדר חשוב. לחלק $${m}$ ל־$${k}$ חלקים זה לא כמו לחלק $${k}$ ל־$${m}$ חלקים.` }, { t: 'לכן התשובה היא:' }, { m: `${m} + ${k}` }],
    });
  }
  if (t === 'four') { // שני זוגות נוחים
    for (;;) {
      const [R, S] = [pick(level === 2 ? [20, 30, 40, 50, 100] : [100, 100, 200, 50]), pick(level === 2 ? [20, 30, 50, 100] : [50, 100, 100, 40])], a = rnd(3, R - 3), b = rnd(3, S - 3), [c, d] = [R - a, S - b], L = pick([[a, b, c, d], [a, b, d, c], [b, a, c, d]]);
      if ([a, b, c, d, a + b, a + d, b + c, c + d].some(roundish) || new Set(L).size < 4) continue;
      const v = R + S, s = L.join(' + '), ix = (p, q) => [L.indexOf(p), L.indexOf(q)].sort(), P = [[...ix(a, c), R], [...ix(b, d), S]], say = ([i, j, q]) => `${L[i]} + ${L[j]} = ${q}`;
      return num({
        prompt: `${EASY}\n$${s}$`, answer: v,
        hints: ['מחפשים זוגות שהסכום שלהם הוא מספר עגול, כלומר מספר שנגמר ב־$0$. יש כאן שני זוגות כאלה.', `זה זוג אחד:\n$${say(P[0])}$`, `וזה הזוג השני:\n$${say(P[1])}$`],
        solution: [{ t: 'יש כאן שני זוגות שהסכום שלהם הוא מספר עגול:' }, { svg: linkPic(L, '+', P, `המספרים ${L.join(', ')}. קשת אחת מחברת את ${L[P[0][0]]} ואת ${L[P[0][1]]}, וקשת שנייה את ${L[P[1][0]]} ואת ${L[P[1][1]]}`) }, ...P.map(p => ({ m: say(p) })), { m: `${R} + ${S} = ${v}` }],
        known: [{ v: v - 10, msg: 'חסרה לכם עשרת אחת. בדקו שוב את הסכום של כל זוג.' }, { v: v + 10, msg: 'יש לכם עשרת אחת יותר מדי. בדקו שוב את הסכום של כל זוג.' }, { v: R, msg: 'זה הסכום של זוג אחד. צריך להוסיף גם את הזוג השני.' }, { v: S, msg: 'זה הסכום של זוג אחד. צריך להוסיף גם את הזוג השני.' }],
      });
    }
  }
  if (t === 'minus') { // מספר זז ביחד עם הסימן שלפניו
    for (;;) {
      const R = pick(level === 2 ? [20, 30, 40, 50] : [60, 80, 100, 100, 200]), late = level === 3 && Math.random() < 0.5; // late: a - b + c, ונוח לחבר קודם את c
      let a, b, c, s, move, mid;
      if (late) { a = rnd(12, R - 12); c = R - a; b = rnd(6, a - 3); s = `${a} - ${b} + ${c}`; move = `${a} + ${c} - ${b}`; mid = `${R} - ${b}`; }
      else { c = rnd(3, level === 2 ? 9 : 48); a = R + c; b = rnd(12, level === 2 ? 60 : 90); s = `${a} + ${b} - ${c}`; move = `${a} - ${c} + ${b}`; mid = `${R} + ${b}`; }
      if ([a, b, c, a + b, late ? a - b : b - c].some(roundish) || b === c || a === b) continue;
      const v = val(s), two = late ? `${a} + ${c}` : `${a} - ${c}`;
      return num({
        prompt: `${EASY}\n$${s}$`, answer: v,
        hints: ['מותר לשנות את הסדר, בתנאי שכל מספר זז ביחד עם הסימן שלפניו.', `${late ? 'מוסיפים' : 'מחסרים'} קודם את $${c}$, כי אז יוצא מספר עגול:\n$${two} = ${R}$`, `עכשיו נשאר לחשב:\n$${mid}$`],
        solution: [{ t: `$${c}$ זז ביחד עם סימן ה${late ? 'חיבור' : 'חיסור'} שלפניו:` }, { m: `${s} = ${move}` }, { t: 'עכשיו מחשבים משמאל לימין:' }, { m: `${two} = ${R}` }, { m: `${mid} = ${v}` }],
        known: [{ v: late ? a - b - c : a + b + c, msg: `לפני ${c} כתוב סימן של ${late ? 'חיבור, ולכן מוסיפים' : 'חיסור, ולכן מחסרים'} אותו.` }, { v: v - 10, msg: `חסרה לכם עשרת אחת. כדאי להתחיל מ־${tx(two)}, כי יוצא מספר עגול, ומשם קל להמשיך.` }, { v: v + 10, msg: `יש לכם עשרת אחת יותר מדי. כדאי להתחיל מ־${tx(two)}, כי יוצא מספר עגול, ומשם קל להמשיך.` }],
      });
    }
  }
  // near, same, mistake: מספר שקרוב למספר עגול, 48 + 99 = 48 + 100 − 1
  let N, d, x, a;
  do { N = pick(level === 2 ? [20, 30, 50, 100] : [50, 100, 100, 200, 300]); d = pick([1, 1, 2]); x = N - d; a = rnd(12, level === 2 ? 80 : 180); } while (roundish(a) || (a % 10) + (x % 10) < 10 || a === x);
  const v = a + x, over = `${a} + ${N}`, extra = d === 1 ? 'הוספנו $1$ יותר מדי, ומורידים אותו' : `הוספנו $${d}$ יותר מדי, ומורידים אותם`;
  if (t === 'same') {
    return cho({
      prompt: `באיזה תרגיל יוצאת אותה תוצאה כמו בתרגיל הזה?\n$${a} + ${x}$`, ...choose(`${over} - ${d}`, shuffle([`${over} + ${d}`, `${over}`, `${a} - ${d} + ${x}`])),
      hints: [`$${x}$ קרוב מאוד ל־$${N}$. בכמה הוא קטן ממנו?`, `אם מוסיפים $${N}$ במקום $${x}$, מוסיפים $${d}$ יותר מדי. איך מתקנים את זה?`],
      solution: [{ t: `מוסיפים $${N}$ במקום $${x}$, כי זה קל יותר. אבל אז ${extra}:` }, { m: `${a} + ${x} = ${over} - ${d}` }, { t: 'בשני התרגילים יוצאת אותה תוצאה:' }, { m: `${a} + ${x} = ${v}` }, { m: `${over} - ${d} = ${v}` }],
    });
  }
  if (t === 'mistake') {
    const c = kid(), bad = Math.random() < 0.6, end = bad ? `${a + N} + ${d}` : `${a + N} - ${d}`, fix = bad ? `${a + N} - ${d}` : `${a + N} + ${d}`;
    return choT({
      prompt: `${c.n} ${g(c, 'חישב', 'חישבה')} את התרגיל הזה:\n$${a} + ${x}$\nהאם יש בחישוב ${g(c, 'שלו', 'שלה')} טעות? אם כן, מה הטעות?`, visual: numbered([`${over} = ${a + N}`, `${end} = ${val(end)}`], 'החישוב, שורה אחרי שורה'),
      ...fixed(['אין טעות. החישוב נכון', `יש טעות בשורה 2. צריך לחשב $${fix}$`, `יש טעות בשורה 1. אסור להוסיף $${N}$ במקום $${x}$`], bad ? 1 : 0),
      hints: [`${g(c, 'הוא הוסיף', 'היא הוסיפה')} $${N}$ במקום $${x}$, כי זה קל יותר. האם זה יותר מדי, או פחות מדי?`, `בודקים מה צריך לעשות עם ה־$${d}$: להוסיף או להוריד?`],
      solution: [{ t: `מותר להוסיף $${N}$ במקום $${x}$, אם מתקנים אחר כך. $${N}$ גדול מ־$${x}$ ב־$${d}$, כלומר הוספנו $${d}$ יותר מדי, וצריך להוריד:` }, { m: `${over} = ${a + N}` }, { m: `${a + N} - ${d} = ${v}` }, { t: bad ? `${c.n} ${g(c, 'הוסיף', 'הוסיפה')} במקום להוריד, ולכן יש טעות בשורה 2.` : `כך בדיוק ${c.n} ${g(c, 'חישב', 'חישבה')}, ולכן אין טעות.` }],
    });
  }
  return num({
    prompt: `${EASY}\n$${a} + ${x}$`, answer: v,
    hints: [`$${x}$ קרוב מאוד ל־$${N}$. קל יותר להוסיף $${N}$.`, `מוסיפים $${N}$:\n$${over} = ${a + N}$`, `הוספנו $${d}$ יותר מדי. מה עושים עכשיו?`],
    solution: [{ t: `$${x}$ קרוב ל־$${N}$, ולכן מוסיפים קודם $${N}$:` }, { m: `${over} = ${a + N}` }, { t: `${extra}:` }, { m: `${a + N} - ${d} = ${v}` }],
    known: [{ v: a + N, msg: `הוספתם ${N}, וזה ${d} יותר מדי. עכשיו צריך להוריד ${d}.` }, { v: a + N + d, msg: `כשמוסיפים ${N} במקום ${x}, מוסיפים יותר מדי. לכן בסוף מורידים ${d}, ולא מוסיפים.` }, { v: v - 10, msg: `חסרה לכם עשרת אחת. בדקו שוב: ${tx(over)} הם ${a + N}.` }],
  });
}

/* ======================================================================
   שלב 7 · כפל בסדר שנוח   (סרטון: (12 · 3) · 10 = 12 · (3 · 10) = 360)
   ====================================================================== */
const TENS = [[2, 5], [5, 2], [4, 5], [5, 4], [5, 6], [5, 8]], HUNDREDS = [[4, 25], [25, 4], [2, 50], [50, 2], [5, 20], [20, 5]];
// a · b, ופירוק של a כך שיוצא זוג נוח: 16 · 5 = 8 · 2 · 5
const SPLITS = [[14, 7, 2, 5], [16, 8, 2, 5], [18, 9, 2, 5], [12, 6, 2, 5], [24, 12, 2, 5], [22, 11, 2, 5], [28, 7, 4, 5], [12, 3, 4, 25], [16, 4, 4, 25], [24, 6, 4, 25], [28, 7, 4, 25], [36, 9, 4, 25], [14, 7, 2, 50], [18, 9, 2, 50], [12, 6, 2, 15], [14, 7, 2, 15], [8, 4, 2, 15], [6, 3, 2, 35], [8, 4, 2, 35], [6, 3, 2, 45], [15, 3, 5, 8], [35, 7, 5, 6], [15, 3, 5, 12], [25, 5, 5, 6]];
function mulEasy(level, ctx = {}) {
  const t = kind(ctx, 'mul', level === 1 ? ['three', 'pair', 'boxes', 'three'] : level === 2 ? ['three', 'split', 'factor', 'same', 'factor'] : ['four', 'factor', 'same', 'order', 'split']);
  if (t === 'three' || t === 'pair') {
    for (;;) {
      const [a, c] = pick(level === 1 ? TENS : [...HUNDREDS, ...TENS]), R = a * c, b = rnd(3, R === 100 ? 12 : level === 1 ? 14 : 19), L = apart(a, c, b);
      if (new Set(L).size < 3 || b === 10 || [a * b, b * c].some(q => q % 100 === 0 || (R < 100 && roundish(q))) || (b === 5 && R < 100)) continue;
      const v = R * b, s = L.join(' * '), [i, j] = [L.indexOf(a), L.indexOf(c)].sort(), two = `${L[i]} * ${L[j]}`;
      const sol = [{ t: `המכפלה של $${L[i]}$ ושל $${L[j]}$ היא מספר עגול, ולכן נוח להתחיל מהם:` }, { svg: linkPic(L, '*', [[i, j, R]], `המספרים ${L.join(', ')}. קשת מחברת את ${L[i]} ואת ${L[j]}, שהמכפלה שלהם היא ${R}`) }, { m: `${two} = ${R}` }, { m: `${R} * ${b} = ${v}` }];
      if (t === 'pair') {
        const P = [`${L[0]} * ${L[1]}`, `${L[0]} * ${L[2]}`, `${L[1]} * ${L[2]}`];
        return cho({
          prompt: `רוצים לחשב בראש את התרגיל הזה. איזה זוג הכי נוח לכפול קודם?\n$${s}$`, ...fixed(P, P.indexOf(two)),
          hints: ['מחפשים שני מספרים שכשכופלים אותם יוצא מספר עגול, כלומר מספר שנגמר ב־$0$.', 'כדאי לחפש זוג שבו אחד המספרים הוא $5$, והשני הוא מספר זוגי.'],
          solution: sol,
        });
      }
      return num({
        prompt: `${EASY}\n$${s}$`, answer: v, solution: sol,
        hints: ['כשיש רק כפל, מותר לשנות את הסדר. מחפשים שני מספרים שכשכופלים אותם יוצא מספר עגול.', `זה הזוג הנוח:\n$${two} = ${R}$`, `עכשיו נשאר לחשב:\n$${R} * ${b}$`],
        known: [{ v: v / 10, msg: 'חסר לכם אפס בסוף. בדקו שוב את הכפל האחרון.' }, { v: v * 10, msg: 'יש לכם אפס אחד יותר מדי. בדקו שוב את הכפל האחרון.' }, { v: R + b, msg: `בסוף צריך לכפול ב־${b}, ולא לחבר.` }, { v: R, msg: `זו רק המכפלה של שני מספרים. צריך עוד לכפול ב־${b}.` }],
      });
    }
  }
  if (t === 'boxes') { // ארגזים, ובכל אחד שורות של קוביות
    for (;;) {
      const [k, r, c] = [rnd(2, 4), rnd(2, 4), rnd(3, 6)], right = `${k} * ${r} * ${c}`, v = val(right), wrong = shuffle([`${k} + ${r} * ${c}`, `${k} * ${r} + ${c}`, `${k} + ${r} + ${c}`]);
      if (new Set([k, r, c]).size < 3 || k * c > 15 || new Set([v, ...wrong.map(val)]).size < 4) continue;
      return cho({
        prompt: 'איזה תרגיל מתאר את כל הקוביות שבציור?', visual: crates(k, r, c), ...choose(right, wrong),
        hints: ['כמה ארגזים יש, כמה שורות יש בכל ארגז, וכמה קוביות יש בכל שורה?', `בארגז אחד יש $${r}$ שורות של $${c}$ קוביות, כלומר:\n$${r} * ${c}$`],
        solution: [{ t: `יש $${k}$ ארגזים. בכל ארגז $${r}$ שורות, ובכל שורה $${c}$ קוביות. לכן כופלים את שלושת המספרים:` }, { m: `${right} = ${v}` }, { t: 'אפשר לכפול בכל סדר. למשל, קודם סופרים כמה שורות יש בכל הארגזים:' }, { m: `${k} * ${r} = ${k * r}` }, { m: `${k * r} * ${c} = ${v}` }],
      });
    }
  }
  if (t === 'four') { // ארבעה מספרים, ובהם זוג נוח
    for (;;) {
      const [a, c] = pick([...HUNDREDS, ...TENS.slice(0, 2)]), R = a * c, [b, d] = [rnd(2, 9), rnd(2, 9)], L = pick([[a, b, c, d], [b, a, d, c], [a, b, d, c], [b, a, c, d]]), v = R * b * d;
      if (new Set(L).size < 4 || b * d > (R === 100 ? 20 : 63) || [a * b, a * d, b * c, c * d, b * d].some(roundish)) continue;
      const s = L.join(' * '), ix = (p, q) => [L.indexOf(p), L.indexOf(q)].sort(), [i, j] = ix(a, c), [p, q] = ix(b, d), two = `${L[i]} * ${L[j]}`, rest = `${L[p]} * ${L[q]}`;
      return num({
        prompt: `${EASY}\n$${s}$`, answer: v,
        hints: ['כשיש רק כפל, מותר לשנות את הסדר. מחפשים שני מספרים שכשכופלים אותם יוצא מספר עגול.', `זה הזוג הנוח:\n$${two} = ${R}$`, `כופלים גם את שני המספרים האחרים:\n$${rest} = ${b * d}$`],
        solution: [{ t: `המכפלה של $${L[i]}$ ושל $${L[j]}$ היא מספר עגול:` }, { svg: linkPic(L, '*', [[i, j, R], [p, q, b * d]], `המספרים ${L.join(', ')}. קשת אחת מחברת את ${L[i]} ואת ${L[j]}, וקשת שנייה את ${L[p]} ואת ${L[q]}`) }, { m: `${two} = ${R}` }, { m: `${rest} = ${b * d}` }, { m: `${R} * ${b * d} = ${v}` }],
        known: [{ v: v / 10, msg: 'חסר לכם אפס בסוף. בדקו שוב את הכפל האחרון.' }, { v: R + b * d, msg: 'את שתי התוצאות צריך לכפול, ולא לחבר.' }, { v: R * b, msg: `שכחתם לכפול גם ב־${d}.` }, { v: R * d, msg: `שכחתם לכפול גם ב־${b}.` }],
      });
    }
  }
  if (t === 'order') { // כשיש גם חילוק, מחשבים משמאל לימין
    const s = get('m : k * k', { m: [24, 90], k: [2, 6], max: 120, ok: s => strays(s, walk(s, 'mulFirst')) });
    return mistakeQ(s, walk(s, 'mulFirst').steps, 'אבל כשיש בתרגיל גם חילוק, מחשבים משמאל לימין.');
  }
  // split, factor, same: מפרקים מספר אחד
  const [a, u, w, b] = pick(SPLITS.filter(q => (level === 2 ? q[0] * q[3] <= 200 || q[3] === 25 : q[0] * q[3] >= 90))), R = w * b, v = a * b, back = Math.random() < 0.35, s = back ? `${b} * ${a}` : `${a} * ${b}`, chain = `${u} * ${w} * ${b}`;
  const sol = [{ t: `מפרקים את $${a}$, כדי לקבל זוג נוח:` }, { m: `${a} = ${u} * ${w}` }, { t: `כופלים קודם את $${w}$ ואת $${b}$, כי יוצא מספר עגול:` }, { m: `${w} * ${b} = ${R}` }];
  if (t === 'split') {
    return num({
      prompt: `רוצים לחשב בראש את $${a} * ${b}$, ולכן מפרקים את $${a}$. איזה מספר חסר?\n$${a} * ${b} = ${u} * ? * ${b}$`, answer: w,
      hints: [`במקום $${a}$ כתבו כפל של שני מספרים. אחד מהם הוא $${u}$.`, `איזה מספר כפול $${u}$ נותן $${a}$?`],
      solution: [{ t: `$${a}$ הוא כפל של $${u}$ במספר החסר. כדי למצוא אותו, מחלקים:` }, { m: `${a} : ${u} = ${w}` }, { t: 'עכשיו קל לחשב את התרגיל, כי מתחילים מהזוג הנוח:' }, { m: `${w} * ${b} = ${R}` }, { m: `${u} * ${R} = ${v}` }, { t: `המספר החסר הוא $${w}$.` }],
      known: [{ v: a - u, msg: `בין המספרים כתוב סימן של כפל, ולא של חיבור. איזה מספר כפול ${u} נותן ${a}?` }, { v: R, msg: `זה כבר ${tx(`${w} * ${b}`)}. המספר החסר הוא רק מה שכופלים ב־${u}.` }],
    });
  }
  if (t === 'same') {
    const right = `${u} * ${R}`, wrong = shuffle([`${a} * ${R}`, `${u} * ${b}`, `${a * w} * ${R}`, `${u} * ${w + b}`]).filter(q => val(q) !== v);
    return cho({
      prompt: `באיזה תרגיל יוצאת אותה תוצאה כמו בתרגיל הזה?\n$${s}$`, ...choose(right, wrong.slice(0, 3)),
      hints: [`אפשר לפרק את $${a}$ לכפל של שני מספרים, כך שאחד מהם כפול $${b}$ יהיה מספר עגול.`, `$${a}$ הם:\n$${u} * ${w}$`],
      solution: [...sol, { t: 'לכן זה אותו תרגיל:' }, { m: `${s} = ${right}` }, { m: `${right} = ${v}` }],
    });
  }
  return num({
    prompt: `${EASY}\n$${s}$`, answer: v,
    hints: [`אפשר לפרק את $${a}$ לכפל של שני מספרים, כך שיהיה זוג נוח עם $${b}$.`, `$${a}$ הם:\n$${u} * ${w}$`, `כופלים קודם את הזוג הנוח:\n$${w} * ${b} = ${R}$`],
    solution: [...sol, { t: 'עכשיו נשאר:' }, { m: `${u} * ${R} = ${v}` }],
    known: [{ v: u * b, msg: `כפלתם רק ב־${u}. צריך לכפול גם ב־${w}.` }, { v: a * R, msg: `כבר השתמשתם ב־${w}, ולכן נשאר לכפול רק ב־${u}, ולא ב־${a}.` }, { v: v / 10, msg: 'חסר לכם אפס בסוף. בדקו שוב את הכפל האחרון.' }],
  });
}
// ארגזים, ובכל אחד r שורות של c קוביות
export function crates(k, r, c) {
  const u = 17, W = c * u + 20, H = r * (u + 5) + 15, o = [];
  for (let i = 0; i < k; i++) {
    const x = 12 + i * (W + 16);
    o.push(`<rect class="ex-card" x="${x}" y="10" width="${W}" height="${H}" rx="8"/>`);
    for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) o.push(cube(x + 10 + b * u, 20 + a * (u + 5), u, i % 2));
  }
  return svgw(12 + k * (W + 16) - 4, H + 20, o.join(''), `${k} ארגזים. בכל ארגז ${r} שורות של ${c} קוביות`, 1.15);
}

/* ======================================================================
   שלב 8 · חוק הפילוג עם מספרים   (סרטון: 5(9 − 4) = 5 · 9 − 5 · 4 = 25)
   ====================================================================== */
function distrib(level, ctx = {}) {
  const t = kind(ctx, 'dis', level === 1 ? ['calc', 'cubes', 'fill', 'calc'] : level === 2 ? ['calc', 'near', 'common', 'mistake', 'fill'] : ['near', 'common', 'less', 'mistake', 'calc']);
  if (t === 'cubes') { // שורות בשני צבעים
    for (;;) {
      const [r, a, b] = [rnd(2, 5), rnd(4, 9), rnd(2, 4)], right = `${r} * ${a} + ${r} * ${b}`, v = val(right), wrong = shuffle([`${r} * ${a} + ${b}`, `${r} + ${a} * ${b}`, `${a} * ${b} + ${r}`, `${r} + ${a} + ${b}`]).filter((s, i, L) => val(s) !== v && L.findIndex(q => val(q) === val(s)) === i);
      if (new Set([r, a, b]).size < 3 || wrong.length < 3) continue;
      return cho({
        prompt: 'בציור יש קוביות בשני צבעים. איזה תרגיל מתאר את כל הקוביות?', visual: cubes([{ rows: [r], cols: [a, b] }], { u: 19, aria: `${r} שורות. בכל שורה ${a} קוביות בצבע אחד ו־${b} קוביות בצבע שני` }), ...choose(right, wrong),
        hints: ['סופרים לחוד את הקוביות של כל צבע: כמה שורות, וכמה קוביות מהצבע הזה בכל שורה?', `בצבע הראשון יש $${r}$ שורות של $${a}$ קוביות, כלומר:\n$${r} * ${a}$`],
        solution: [{ t: `בצבע אחד יש $${r}$ שורות של $${a}$, ובצבע השני $${r}$ שורות של $${b}$. מחברים:` }, { m: `${right} = ${v}` }, { t: `אפשר לספור גם אחרת. בכל שורה יש ביחד $${a + b}$ קוביות:` }, { m: `${r} * (${a} + ${b}) = ${r} * ${a + b} = ${v}` }],
      });
    }
  }
  if (t === 'fill') { // חסר מספר בפירוק
    const r = rnd(3, 9), T = pick(level === 1 ? [10] : [20, 30, 40]), b = other(r, 2, 9), x = T + b, ask = Math.random() < 0.6 ? 'b' : 'T', w = ask === 'b' ? b : T, line = ask === 'b' ? `${r} * ${x} = ${r} * ${T} + ${r} * ?` : `${r} * ${x} = ${r} * ? + ${r} * ${b}`;
    return num({
      prompt: `מפרקים את $${x}$ לשני חלקים, כדי לחשב בראש. איזה מספר חסר?\n$${line}$`, answer: w,
      hints: [`את $${x}$ מפרקים לשני מספרים שהסכום שלהם הוא $${x}$. אחד מהם הוא $${ask === 'b' ? T : b}$.`, `חסר המספר שאם מוסיפים לו $${ask === 'b' ? T : b}$, מקבלים $${x}$.`],
      solution: [{ t: `מפרקים את $${x}$:` }, { m: `${x} = ${T} + ${b}` }, { t: `כופלים כל חלק ב־$${r}$, ומחברים:` }, { m: `${r} * ${x} = ${r} * ${T} + ${r} * ${b}` }, { m: `${r} * ${x} = ${r * T} + ${r * b} = ${r * x}` }, { t: `המספר החסר הוא $${w}$.` }],
      known: [{ v: r * w, msg: `זה כבר ${tx(`${r} * ${w}`)}. ה־${r} כתוב בתרגיל, וחסר רק המספר שליד סימן הכפל.` }, { v: x, msg: `את ${x} מפרקים לשני חלקים. חסר רק אחד מהם.` }],
    });
  }
  if (t === 'common' || t === 'less') { // אותו מספר מופיע בשני הכפלים
    for (;;) {
      const minusCase = t === 'less', r = rnd(level === 2 ? 3 : 6, level === 2 ? 9 : 25), R = pick(level === 2 ? [10, 10, 20] : minusCase ? [10, 10, 20] : [10, 20, 100]), a = minusCase ? R + rnd(3, 37) : rnd(3, R - 2), b = minusCase ? a - R : R - a, v = r * R;
      if (v > 2000 || r === R || a === b || a === r || b === r || roundish(a) || roundish(b) || (R === 100 && r > 9)) continue;
      const turn = level === 3 && Math.random() < 0.5, o = minusCase ? '-' : '+', s = turn ? `${a} * ${r} ${o} ${b} * ${r}` : `${r} * ${a} ${o} ${r} * ${b}`;
      return num({
        prompt: `${EASY}\n$${s}$`, answer: v,
        hints: [`יש מספר אחד שמופיע בשני הכפלים. איזה מספר?`, `$${r}$ מופיע פעמיים, ולכן אפשר לכתוב אותו פעם אחת, לפני סוגריים:\n$${r} * (${a} ${o} ${b})$`],
        solution: [{ t: `$${r}$ מופיע בשני הכפלים. $${a}$ פעמים $${r}$${minusCase ? `, פחות $${b}$ פעמים $${r}$, הם` : ` ועוד $${b}$ פעמים $${r}$ הם ביחד`} $${R}$ פעמים $${r}$:` }, { m: `${s} = ${r} * (${a} ${o} ${b})` }, { m: `${r} * (${a} ${o} ${b}) = ${r} * ${R} = ${v}` }],
        known: [{ v: R, msg: `זה מה שיוצא בסוגריים. צריך עוד לכפול ב־${r}.` }, { v: 2 * r * R, msg: `את ה־${r} כופלים רק פעם אחת, אחרי שמחשבים את הסוגריים.` }, ...slips(s)],
      });
    }
  }
  if (t === 'near') { // 7 · 98 = 7 · 100 − 7 · 2
    let r, N, d;
    do { r = rnd(3, 9); N = pick(level === 2 ? [20, 30, 50, 100] : [100, 100, 200, 60, 80]); d = pick([1, 1, 2, 3]); } while (r === d || r * N > 1600);
    const x = N - d, v = r * x, back = Math.random() < 0.25, s = back ? `${x} * ${r}` : `${r} * ${x}`;
    return num({
      prompt: `${EASY}\n$${s}$`, answer: v,
      hints: [`$${x}$ קרוב מאוד ל־$${N}$:\n$${x} = ${N} - ${d}$`, `כופלים ב־$${r}$ גם את $${N}$ וגם את $${d}$:\n$${r} * ${N} - ${r} * ${d}$`, `$${r}$ פעמים $${N}$ הם:\n$${r} * ${N} = ${r * N}$`],
      solution: [{ t: `$${x}$ הוא $${N}$ פחות $${d}$. לכן כופלים ב־$${r}$ את $${N}$, ומורידים $${r}$ פעמים $${d}$:` }, { m: `${r} * ${x} = ${r} * ${N} - ${r} * ${d}` }, { m: `${r} * ${N} = ${r * N}` }, { m: `${r} * ${d} = ${r * d}` }, { m: `${r * N} - ${r * d} = ${v}` }],
      known: [{ v: r * N - d, msg: `הורדתם ${d} רק פעם אחת. צריך להוריד ${r} פעמים ${d}, כלומר ${r * d}.` }, { v: r * N, msg: `זה ${tx(`${r} * ${N}`)}. עכשיו צריך להוריד ${r} פעמים ${d}.` }, { v: r * N + r * d, msg: `${x} קטן מ־${N}, ולכן בסוף מורידים, ולא מוסיפים.` }],
    });
  }
  if (t === 'mistake') return partsMistakeQ(level);
  // calc: 6 · 23 = 6 · 20 + 6 · 3
  const r = rnd(3, level === 3 ? 12 : 9), T = level === 1 ? pick([10, 10, 20]) : level === 2 ? pick([20, 30, 40, 50]) : pick([30, 40, 60, 70, 100]), b = rnd(2, level === 1 ? 6 : 7), x = T + b, v = r * x, back = Math.random() < 0.3, s = back ? `${x} * ${r}` : `${r} * ${x}`;
  return num({
    prompt: `${EASY}\n$${s}$`, answer: v,
    hints: [`מפרקים את $${x}$ לשני מספרים שקל לכפול:\n$${x} = ${T} + ${b}$`, `כופלים ב־$${r}$ כל אחד מהם:\n$${r} * ${T} + ${r} * ${b}$`, `החלק הראשון הוא:\n$${r} * ${T} = ${r * T}$`],
    solution: [{ t: `מפרקים את $${x}$ ל־$${T}$ ועוד $${b}$, כופלים כל חלק ב־$${r}$, ומחברים:` }, ...(level === 1 && r * (T + b) <= 130 && T === 10 ? [{ svg: cubes([{ rows: [r], cols: [T, b], side: [r], top: [T, b] }], { u: 17, aria: `${r} שורות. בכל שורה ${T} קוביות בצבע אחד ו־${b} בצבע שני` }) }] : []), { m: `${r} * ${x} = ${r} * ${T} + ${r} * ${b}` }, { m: `${r} * ${T} = ${r * T}` }, { m: `${r} * ${b} = ${r * b}` }, { m: `${r * T} + ${r * b} = ${v}` }],
    known: [{ v: r * T + b, msg: `כפלתם ב־${r} רק את ${T}. צריך לכפול ב־${r} גם את ${b}.` }, { v: r * T, msg: `זה ${tx(`${r} * ${T}`)}. צריך עוד להוסיף ${r} פעמים ${b}.` }, { v: v - 10, msg: `חסרה לכם עשרת אחת. בדקו שוב את החיבור: ${tx(`${r * T} + ${r * b}`)}.` }],
  });
}
// מישהו פירק מספר וכפל. האם יש טעות, ואם כן מה הטעות?
function partsMistakeQ(level) {
  const c = kid(), less = level === 3 && Math.random() < 0.5, r = rnd(3, 9), T = less ? pick([50, 100]) : pick(level === 2 ? [10, 20, 30] : [30, 40, 60]), b = less ? pick([1, 2]) : other(r, 2, 6), x = less ? T - b : T + b, o = less ? '-' : '+', v = r * x, e = pick([0, 1, 1, 2]);
  const lines = e === 0 ? [`${r} * ${T} = ${r * T}`, `${r} * ${b} = ${r * b}`, `${r * T} ${o} ${r * b} = ${v}`] : e === 1 ? [`${r} * ${T} = ${r * T}`, `${r * T} ${o} ${b} = ${val(`${r * T} ${o} ${b}`)}`] : [`${r} * ${T} = ${r * T}`, `${r} * ${b} = ${r * b}`, `${r * T} ${less ? '+' : '-'} ${r * b} = ${less ? r * T + r * b : r * T - r * b}`];
  return choT({
    prompt: `${c.n} ${g(c, 'חישב', 'חישבה')} את התרגיל הזה:\n$${r} * ${x}$\nהאם יש בחישוב ${g(c, 'שלו', 'שלה')} טעות? אם כן, מה הטעות?`, visual: numbered(lines, 'החישוב, שורה אחרי שורה'),
    ...fixed(['אין טעות. החישוב נכון', `${g(c, 'הוא שכח', 'היא שכחה')} לכפול ב־$${r}$ גם את${NB}$${b}$`, `בסוף צריך ${(e === 2) === less ? 'לחסר, ולא לחבר' : 'לחבר, ולא לחסר'}`], e),
    hints: [`במקום $${x}$ אפשר לכתוב $${T} ${o} ${b}$. את שני המספרים צריך לכפול ב־$${r}$.`, `חשבו את התרגיל בעצמכם, והשוו לכל שורה. מתחילים כך:\n$${r} * ${T} = ${r * T}$`],
    solution: [{ t: `מפרקים את $${x}$, וכופלים ב־$${r}$ את שני החלקים:` }, { m: `${r} * ${x} = ${r} * ${T} ${o} ${r} * ${b}` }, { m: `${r} * ${x} = ${r * T} ${o} ${r * b} = ${v}` }, { t: e === 0 ? `כך בדיוק ${c.n} ${g(c, 'חישב', 'חישבה')}, ולכן אין טעות.` : e === 1 ? `${c.n} ${g(c, 'כפל', 'כפלה')} ב־$${r}$ רק את $${T}$, ולכן יש טעות.` : `${c.n} ${less ? g(c, 'חיבר', 'חיברה') : g(c, 'חיסר', 'חיסרה')} בסוף במקום ${less ? 'לחסר' : 'לחבר'}, ולכן יש טעות.` }],
  });
}

/* ======================================================================
   שלב 9 · מסיפור לתרגיל
   ====================================================================== */
/* כל סיפור: say הסיפור, ask השאלה, ex התרגיל, wrong תרגילים אחרים עם אותם מספרים, first מה מחשבים קודם ולמה, money: התשובה בשקלים.
   אף פעם אין תשובה של 1, והמספרים מתאימים למציאות */
const nis = v => `$${v}$ ₪`;
const TALES = {
  1: [
    () => { const p = kid(), a = rnd(3, 6), b = rnd(4, 9), c = pick([25, 30, 35, 40, 45, 60]); return { say: `${p.n} ${g(p, 'קנה', 'קנתה')} $${a}$ מחברות, כל אחת ב־${nis(b)}, וגם קלמר ב־${nis(c)}.`, ask: `כמה שקלים ${g(p, 'הוא שילם', 'היא שילמה')} בסך הכול?`, ex: `${a} * ${b} + ${c}`, wrong: [`${a} * (${b} + ${c})`, `${a} + ${b} + ${c}`, `(${a} + ${b}) * ${c}`], first: 'קודם מחשבים כמה עולות כל המחברות, ואחר כך מוסיפים את הקלמר. הכפל מחושב קודם גם בלי סוגריים.', money: 1 }; },
    () => { const p = kid(), a = rnd(3, 6), b = rnd(6, 12), T = pick([50, 100]); if (a * b > T - 5) return null; return { say: `${p.n} ${g(p, 'קנה', 'קנתה')} $${a}$ גלידות, כל אחת ב־${nis(b)}, ו${g(p, 'שילם', 'שילמה')} בשטר של ${nis(T)}.`, ask: `כמה עודף ${g(p, 'הוא קיבל', 'היא קיבלה')}?`, ex: `${T} - ${a} * ${b}`, wrong: [`(${T} - ${a}) * ${b}`, `${T} - ${a} - ${b}`, `${T} - (${a} + ${b})`, `${a} * ${b} + ${T}`], first: 'קודם מחשבים כמה עולות כל הגלידות, ואחר כך מחסרים. הכפל מחושב קודם גם בלי סוגריים.', money: 1 }; },
    () => { const k = rnd(3, 5), a = rnd(3, 6), b = other(a, 2, 5); return { say: `יש $${k}$ שקיות. בכל שקית $${a}$ תפוחים ו־$${b}$ אגסים.`, ask: 'כמה פירות יש בכל השקיות?', ex: `${k} * (${a} + ${b})`, wrong: [`${k} * ${a} + ${b}`, `${k} + ${a} + ${b}`, `${k} + ${a} * ${b}`], first: 'קודם מחשבים כמה פירות יש בשקית אחת, ואחר כך כופלים במספר השקיות. כדי שהחיבור יהיה ראשון, צריך סוגריים.', pic: bags(k, a, b, `${k} שקיות, ובכל שקית ${a} עיגולים בצבע אחד ו־${b} עיגולים בצבע שני`) }; },
    () => { const p = kid(), k = rnd(3, 6), q = rnd(3, 8), b = rnd(2, 6), a = k * q + b; return { say: `ל${p.n} היו $${a}$ סוכריות. ${g(p, 'הוא אכל', 'היא אכלה')} $${b}$, ואת כל השאר ${g(p, 'חילק', 'חילקה')} שווה בשווה ל־$${k}$ חברים.`, ask: 'כמה סוכריות קיבל כל חבר?', ex: `(${a} - ${b}) : ${k}`, wrong: [`${a} - ${b} : ${k}`, `${a} : ${k} - ${b}`, `${a} : (${k} + ${b})`, `(${a} + ${b}) : ${k}`], first: 'קודם מחשבים כמה סוכריות נשארו, ואחר כך מחלקים. כדי שהחיסור יהיה ראשון, צריך סוגריים.' }; },
  ],
  2: [
    () => { const a = rnd(2, 5), b = rnd(2, 4), x = pick([20, 25, 30]), y = pick([40, 45, 50]); return { say: `כרטיס לילד עולה ${nis(x)}, וכרטיס למבוגר עולה ${nis(y)}. משפחה קנתה $${a}$ כרטיסים לילדים ו־$${b}$ כרטיסים למבוגרים.`, ask: 'כמה שקלים היא שילמה בסך הכול?', ex: `${a} * ${x} + ${b} * ${y}`, wrong: [`(${a} + ${b}) * (${x} + ${y})`, `${a} * ${y} + ${b} * ${x}`, `${a} * (${x} + ${b}) * ${y}`], first: 'קודם מחשבים כמה עולים הכרטיסים לילדים וכמה עולים הכרטיסים למבוגרים, ואחר כך מחברים. שני הכפלים מחושבים קודם גם בלי סוגריים.', money: 1 }; },
    () => { const p = kid(), k = rnd(3, 6), a = rnd(20, 35), b = rnd(8, 15); return { say: `${p.n} ${g(p, 'הזמין', 'הזמינה')} חברים לסרט, ו${g(p, 'קנה', 'קנתה')} $${k}$ כרטיסים. כל כרטיס עולה ${nis(a)}, ולכל אחד ${g(p, 'קנה', 'קנתה')} גם פופקורן ב־${nis(b)}.`, ask: `כמה שקלים ${g(p, 'הוא שילם', 'היא שילמה')} בסך הכול?`, ex: `${k} * (${a} + ${b})`, wrong: [`${k} * ${a} + ${b}`, `${k} + ${a} + ${b}`, `(${k} + ${a}) * ${b}`], first: 'קודם מחשבים כמה עולה הכול לאדם אחד, ואחר כך כופלים. כדי שהחיבור יהיה ראשון, צריך סוגריים.', money: 1 }; },
    () => { const a = rnd(12, 30), b = rnd(12, 30), k = rnd(4, 9); if ((a + b) % k || (a + b) / k < 3) return null; return { say: `באו לטיול $${a}$ בנים ו־$${b}$ בנות, והתחלקו לקבוצות. בכל קבוצה היו $${k}$ ילדים.`, ask: 'כמה קבוצות היו?', ex: `(${a} + ${b}) : ${k}`, wrong: [`${a} + ${b} : ${k}`, `${a} : ${k} + ${b}`, `${k} * (${a} + ${b})`], first: 'קודם מחשבים כמה ילדים באו ביחד, ואחר כך מחלקים. כדי שהחיבור יהיה ראשון, צריך סוגריים.' }; },
    () => { const a = rnd(3, 6), b = pick([6, 8, 10, 12]), k = rnd(3, 6); if ((a * b) % k || a === k || a * b / k < 2) return null; return { say: `אפו $${a}$ מגשים של עוגיות, ובכל מגש $${b}$ עוגיות. את כל העוגיות חילקו שווה בשווה ל־$${k}$ קופסאות.`, ask: 'כמה עוגיות יש בכל קופסה?', ex: `${a} * ${b} : ${k}`, wrong: [`${a} + ${b} : ${k}`, `(${a} + ${b}) : ${k}`, `${a} * ${b} * ${k}`, `${a} * ${b} - ${k}`], first: 'קודם מחשבים כמה עוגיות יש בכל המגשים, ואחר כך מחלקים. מחשבים משמאל לימין, ולכן לא צריך סוגריים.' }; },
    () => { const p = kid(), k = rnd(3, 5), a = pick([30, 35, 40, 45, 60]), d = pick([5, 8, 10]); return { say: `חולצה עולה ${nis(a)}. במבצע יש הנחה של ${nis(d)} על כל חולצה, ו${p.n} ${g(p, 'קנה', 'קנתה')} $${k}$ חולצות.`, ask: `כמה שקלים ${g(p, 'הוא שילם', 'היא שילמה')}?`, ex: `${k} * (${a} - ${d})`, wrong: [`${k} * ${a} - ${d}`, `${a} - ${k} * ${d}`, `${k} * (${a} + ${d})`], first: 'קודם מחשבים כמה עולה חולצה אחת אחרי ההנחה, ואחר כך כופלים. כדי שהחיסור יהיה ראשון, צריך סוגריים.', money: 1 }; },
  ],
  3: [
    () => { const p = kid(), k = rnd(3, 6), a = rnd(4, 9), b = rnd(8, 15), T = pick([100, 200]); if (k * (a + b) > T - 6) return null; return { say: `${p.n} ${g(p, 'קנה', 'קנתה')} $${k}$ מתנות. בכל מתנה יש ספר קטן ב־${nis(b)} ועט ב־${nis(a)}. ${g(p, 'הוא שילם', 'היא שילמה')} בשטר של ${nis(T)}.`, ask: `כמה עודף ${g(p, 'הוא קיבל', 'היא קיבלה')}?`, ex: `${T} - ${k} * (${b} + ${a})`, wrong: [`${T} - ${k} * ${b} + ${a}`, `(${T} - ${k}) * (${b} + ${a})`, `${T} - (${k} * ${b} + ${a})`], first: 'קודם מחשבים כמה עולה מתנה אחת, אחר כך כופלים במספר המתנות, ובסוף מחסרים מהשטר. צריך סוגריים רק סביב החיבור.', money: 1 }; },
    () => { const p = kid(), a = rnd(2, 5), b = rnd(6, 12), k = rnd(3, 6), q = rnd(4, 12), T = a * b + k * q; if (T > 90 || T < 35 || T % 5) return null; return { say: `ל${p.n} היו ${nis(T)}. ${g(p, 'הוא קנה', 'היא קנתה')} $${a}$ חוברות ב־${nis(b)} כל אחת, ואת שאר הכסף ${g(p, 'חילק', 'חילקה')} שווה בשווה ל־$${k}$ קופות חיסכון.`, ask: 'כמה שקלים יש בכל קופה?', ex: `(${T} - ${a} * ${b}) : ${k}`, wrong: [`${T} - ${a} * ${b} : ${k}`, `(${T} - ${a}) * ${b} : ${k}`, `${T} : ${k} - ${a} * ${b}`], first: 'קודם מחשבים כמה עולות כל החוברות, אחר כך כמה כסף נשאר, ובסוף מחלקים. כדי שהחיסור יהיה לפני החילוק, צריך סוגריים.', money: 1 }; },
    () => { const a = rnd(3, 6), b = rnd(6, 10), c = rnd(3, 6), d = other(b, 4, 9), x = rnd(5, 15); return { say: `באולם יש $${a}$ שורות של $${b}$ כיסאות, ועוד $${c}$ שורות של $${d}$ כיסאות. $${x}$ כיסאות שבורים.`, ask: 'על כמה כיסאות אפשר לשבת?', ex: `${a} * ${b} + ${c} * ${d} - ${x}`, wrong: [`(${a} + ${c}) * (${b} + ${d}) - ${x}`, `${a} * ${b} + ${c} * (${d} - ${x})`, `${a} * (${b} + ${c}) * ${d} - ${x}`, `${a} * ${b} + ${c} * ${d} + ${x}`], first: 'קודם מחשבים כמה כיסאות יש בכל חלק של האולם, אחר כך מחברים, ובסוף מורידים את השבורים. לא צריך סוגריים.' }; },
    () => { const k = rnd(4, 8), a = rnd(20, 28), b = rnd(3, 6), c = rnd(2, 4); return { say: `לטיול יצאו $${k}$ אוטובוסים. בכל אוטובוס $${a}$ ילדים ו־$${c}$ מורים. בדרך הצטרפו עוד $${b}$ הורים.`, ask: 'כמה ילדים, מורים והורים יש ביחד בטיול?', ex: `${k} * (${a} + ${c}) + ${b}`, wrong: [`${k} * (${a} + ${c} + ${b})`, `${k} * ${a} + ${c} + ${b}`, `${k} + ${a} + ${c} + ${b}`], first: 'קודם מחשבים כמה ילדים ומורים יש באוטובוס אחד, אחר כך כופלים במספר האוטובוסים, ובסוף מוסיפים את ההורים. צריך סוגריים רק סביב החיבור הראשון.' }; },
  ],
};
function tale(level, key, ctx) {
  const list = TALES[level], i = +kind(ctx, key, list.map((_, j) => String(j)));
  for (;;) {
    const T = list[i]();
    if (!T || !walk(T.ex).ok || val(T.ex) < 2) continue;
    const N = T.ex.match(/\d+/g);
    if (new Set(N).size < N.length) continue; // כל מספר מופיע פעם אחת, וכך ברור מאיפה הוא בא
    const v = val(T.ex), W = T.wrong.filter((s, k, L) => { const w = walk(s); return w.ok && w.value !== v && L.findIndex(q => val(q) === w.value) === k; });
    if (W.length >= 2) return { ...T, W, v };
  }
}
function story(level, ctx = {}) {
  const t = kind(ctx, 'story', level === 1 ? ['which', 'calc', 'calc'] : level === 2 ? ['which', 'calc', 'back', 'calc'] : ['which', 'calc', 'back', 'calc']);
  if (t === 'back') return storyBackQ(level);
  const T = tale(level, 'tale', ctx), v = T.v, unit = T.money ? { suffix: '₪' } : {};
  if (t === 'which') {
    return cho({
      prompt: `${T.say} ${T.ask}\nאיזה תרגיל מתאים לסיפור?`, ...(T.pic ? { visual: T.pic } : {}), ...choose(T.ex, shuffle(T.W), 4),
      hints: ['מה צריך לחשב קודם בסיפור, ומה אחר כך?', 'בודקים בכל תרגיל מה מחשבים בו קודם. אם צריך לחבר או לחסר לפני שכופלים או מחלקים, צריך סוגריים.'],
      solution: [{ t: T.first }, { m: T.ex }, { t: 'והתוצאה היא:' }, { svg: work(T.ex) }, { m: `${T.ex} = ${v}` }],
    });
  }
  return num({
    prompt: `${T.say}\n${T.ask}`, answer: v, ...unit, ...(T.pic ? { visual: T.pic } : {}),
    hints: ['מה צריך לחשב קודם בסיפור, ומה אחר כך? נסו לכתוב תרגיל אחד לכל הסיפור.', `זה התרגיל שמתאים לסיפור:\n$${T.ex}$`, `קודם מחשבים:\n$${op1(walk(T.ex).steps[0])} = ${walk(T.ex).steps[0].r}$`],
    solution: [{ t: T.first }, { svg: work(T.ex) }, { m: `${T.ex} = ${v}` }],
    known: [...T.W.map(s => ({ v: val(s), msg: `זו התוצאה של ${tx(s)}. קראו שוב את הסיפור: מה צריך לחשב קודם?` })), ...slips(T.ex)],
  });
}
// איזה סיפור מתאים לתרגיל?  [הקופסאות, קופסה אחת, מין דקדוקי (1 נקבה), מה יש בהן, ועוד מה, השם של שניהם ביחד]
const PACKS = [['שקיות', 'שקית', 1, 'תפוחים', 'אגסים', 'פירות'], ['קלמרים', 'קלמר', 0, 'עפרונות', 'טושים', 'כלי כתיבה'], ['קופסאות', 'קופסה', 1, 'קוביות אדומות', 'קוביות כחולות', 'קוביות'], ['ארגזים', 'ארגז', 0, 'בקבוקי מים', 'בקבוקי מיץ', 'בקבוקים']];
function storyBackQ(level) {
  for (;;) {
    const [k, a, b] = [rnd(3, 6), rnd(4, 9), rnd(2, 5)], [boxes, box, fem, x, y, all] = pick(PACKS), each = fem ? 'בכל אחת' : 'בכל אחד', has = `יש $${k}$ ${boxes}, ו${each} $${a}$ ${x}`;
    if (new Set([k, a, b]).size < 3 || a - b < 1) continue;
    const S = [[`${k} * (${a} + ${b})`, `${has} ו־$${b}$ ${y}. כמה ${all} יש בסך הכול?`], [`${k} * ${a} + ${b}`, `${has}. על השולחן יש עוד $${b}$ ${y}. כמה ${all} יש בסך הכול?`], [`${k} * ${a} - ${b}`, `${has}. הוציאו $${b}$ ${x} מ${box} ${fem ? 'אחת' : 'אחד'}. כמה ${x} נשארו בסך הכול?`], [`${k} * (${a} - ${b})`, `${has}. הוציאו $${b}$ ${x} מכל ${box}. כמה ${x} נשארו בסך הכול?`]];
    const L = level === 2 ? S.slice(0, 3) : S, [ex, say] = pick(L), C = shuffle(L).map(q => q[1]), f = walk(ex).steps[0], plus = ex.includes('+');
    return choT({
      prompt: `איזה סיפור מתאים לתרגיל הזה?\n$${ex}$`, choices: C, correct: C.indexOf(say),
      hints: ['מה מחשבים קודם בתרגיל הזה? חפשו סיפור שבו צריך לחשב קודם את אותו דבר.', `קודם מחשבים:\n$${op1(f)}$`],
      solution: [{ t: f.o === '*' ? `בתרגיל הזה קודם מחשבים $${op1(f)}$, כלומר כמה ${x} יש ביחד בכל ה${boxes}. אחר כך ${plus ? 'מוסיפים' : 'מורידים'} $${b}$ רק פעם אחת.` : `בתרגיל הזה קודם מחשבים $${op1(f)}$, כלומר ${plus ? `כמה ${all} יש` : `כמה ${x} נשארו`} ב${box} ${fem ? 'אחת' : 'אחד'}. אחר כך כופלים במספר ה${boxes}, $${k}$.` }, { t: `זה הסיפור שמתאים:\n${say}` }, { m: `${ex} = ${val(ex)}` }],
    });
  }
}

/* ======================================================================
   ההסברים הכתובים
   ====================================================================== */
const V = src => ({ svg: work(src) });
const LESSON = {
  first: [
    { t: 'נועה ואיתי חישבו את אותו תרגיל, $7 + 3 * 5$, אבל לא באותו סדר:' },
    { svg: pads([['נועה', 'התחילה מהחיבור', ['7 + 3 = 10', '10 * 5 = 50']], ['איתי', 'התחיל מהכפל', ['3 * 5 = 15', '7 + 15 = 22']]], 'שתי דרכים לחשב את אותו תרגיל') },
    { t: 'יצאו שתי תוצאות שונות. כדי שכולם יקבלו אותה תוצאה, יש כלל אחד לכולם: **קודם מחשבים כפל וחילוק, ורק אחר כך חיבור וחיסור.** לפי הכלל הזה, איתי צודק:' },
    V('7 + 3 * 5'),
    { t: 'בכל שורה, מה שמחשבים עכשיו מודגש בצהוב. בשורה הבאה כתובה במקומו התוצאה, וכל שאר התרגיל נשאר כמו שהיה.' },
    { h: 'למה כפל לפני חיבור?' },
    { t: 'כפל הוא דרך קצרה לכתוב שורות שוות. למשל, $3 * 5$ הן $3$ שורות של $5$ קוביות. לכן $7 + 3 * 5$ הן $7$ קוביות בודדות, ועוד $3$ שורות של $5$:' },
    { svg: cubes([{ loose: 7, r: 3, tag: '7' }, { rows: [3], cols: [5], c: 1, tag: '3 * 5' }], { aria: '7 קוביות בודדות, ועוד 3 שורות של 5 קוביות' }) },
    { t: 'כדי לדעת כמה קוביות יש ביחד, קודם מחשבים כמה יש בשורות, $15$, ואז מוסיפים את $7$ הקוביות הבודדות. ביחד יש $22$ קוביות.' },
    { h: 'גם עם חיסור ועם חילוק' },
    { t: 'חילוק מחשבים לפני חיסור, גם כשהוא כתוב אחריו. למשל:' },
    V('20 - 12 : 4'),
    { t: 'כשיש גם כפל וגם חילוק, מחשבים את שניהם, ורק אחר כך מחברים או מחסרים:' },
    V('2 * 6 + 8 : 4'),
  ],
  leftRight: [
    { t: 'חיבור וחיסור הם **באותה דרגה**, כלומר אף אחד מהם לא קודם לשני. כשיש בתרגיל רק חיבור וחיסור, מחשבים אותם לפי הסדר שבו הם כתובים, משמאל לימין.' },
    { t: 'למשל, באוטובוס היו $10$ נוסעים. בתחנה הראשונה ירדו $4$, ובתחנה השנייה עלו $3$. כדי לדעת כמה נוסעים יש עכשיו, מחשבים לפי הסדר:' },
    V('10 - 4 + 3'),
    { svg: numberLine({ min: 0, max: 12, tick: 1, every: 2, arrows: [{ from: 10, to: 6, label: '\u22124' }, { from: 6, to: 9, label: '+3', level: 1, cls: 'alt' }], points: [{ v: 9 }], aria: 'ציר מספרים: מתחילים ב־10, זזים 4 שמאלה אל 6, ואז 3 ימינה אל 9' }) },
    { t: 'עכשיו יש באוטובוס $9$ נוסעים. מה היה קורה אם היינו מתחילים מהחיבור? היה יוצא $4 + 3$, ואז $10 - 7$, כלומר רק $3$ נוסעים. זה לא מתאים לסיפור, כי $3$ הנוסעים האחרונים עלו, ולא ירדו.' },
    { h: 'גם כפל וחילוק' },
    { t: 'גם כפל וחילוק הם באותה דרגה. כשהם כתובים זה אחרי זה, מחשבים אותם משמאל לימין. למשל, מחלקים $24$ קוביות ל־$4$ שורות שוות, ולוקחים $2$ שורות:' },
    { svg: cubes([{ rows: [2, 2], cols: [6], side: ['2', '2'] }], { aria: '24 קוביות ב־4 שורות של 6. שתי שורות בצבע אחד, ושתי שורות בצבע שני' }) },
    V('24 : 4 * 2'),
    { h: 'כשיש בתרגיל פעולות משתי הדרגות' },
    { t: 'קודם מחשבים את כל הכפל והחילוק, משמאל לימין. אחר כך מחשבים את כל החיבור והחיסור, משמאל לימין:' },
    V('20 - 8 : 2 * 3 + 1'),
  ],
  parens: [
    { t: 'לפעמים רוצים לחשב חיבור לפני כפל. איך אומרים את זה בתרגיל? בעזרת סוגריים: **את מה שבתוך הסוגריים מחשבים לפני כל שאר התרגיל.** למשל:' },
    V('(7 + 3) * 5'),
    { t: 'בלי הסוגריים היינו מתחילים מהכפל, והתוצאה הייתה אחרת:' },
    { m: '7 + 3 * 5 = 22' },
    { h: 'איך זה נראה בקוביות?' },
    { t: 'ב־$(2 + 3) * 4$ מחברים קודם את השורות: $2$ שורות ועוד $3$ שורות הן $5$ שורות, ובכל שורה $4$ קוביות. ביחד יש $20$ קוביות:' },
    { svg: cubes([{ rows: [2, 3], cols: [4], side: ['2', '3'], tag: '(2 + 3) * 4' }], { aria: '5 שורות של 4 קוביות: 2 שורות בצבע אחד ו־3 שורות בצבע שני' }) },
    { t: 'ב־$2 + 3 * 4$ אין סוגריים. לכן ה־$2$ הוא רק שתי קוביות בודדות, וביחד יש $14$ קוביות:' },
    { svg: cubes([{ loose: 2, r: 3, tag: '2' }, { rows: [3], cols: [4], c: 1, tag: '3 * 4' }], { aria: '2 קוביות בודדות, ועוד 3 שורות של 4 קוביות' }) },
    { h: 'כמה פעולות בתוך הסוגריים' },
    { t: 'גם בתוך הסוגריים שומרים על הסדר: קודם כפל וחילוק, ואחר כך חיבור וחיסור. ממשיכים לשאר התרגיל רק כשנשאר בסוגריים מספר אחד:' },
    V('20 - (2 + 3 * 4)'),
    { h: 'כפל בלי סימן' },
    { t: 'כשמספר כתוב צמוד לסוגריים, בלי סימן ביניהם, הכוונה היא לכפל. למשל, $4(3 + 2)$ הוא $4$ כפול מה שבסוגריים:' },
    V('4(3 + 2)'),
    { h: 'הסדר המלא' },
    { table: { head: ['מתי', 'מה מחשבים'], rows: [['קודם', 'מה שבתוך הסוגריים'], ['אחר כך', 'כפל וחילוק, משמאל לימין'], ['ובסוף', 'חיבור וחיסור, משמאל לימין']] } },
  ],
  nested: [
    { t: 'בתרגיל $20 - (10 - (5 - 2))$ יש סוגריים בתוך סוגריים. במה מתחילים? בסוגריים **הפנימיים**, אלה שאין בתוכם סוגריים אחרים. כאן אלה $(5 - 2)$.' },
    { svg: nestPic('20 - (10 - (5 - 2))', 'התרגיל 20 פחות סוגריים, 10 פחות סוגריים, 5 פחות 2. מסגרת מספר 1 מקיפה את הסוגריים הפנימיים, ומסגרת מספר 2 את החיצוניים') },
    { t: 'בציור, כל זוג סוגריים הוא מסגרת. מתחילים ממסגרת $1$, ורק אחר כך עוברים למסגרת $2$:' },
    V('20 - (10 - (5 - 2))'),
    { t: 'כל זוג סוגריים שסיימנו לחשב נעלם, ובמקומו נשאר מספר אחד. כך התרגיל נהיה קצר יותר בכל שורה.' },
    { h: 'כשיש עוד פעולות בסוגריים החיצוניים' },
    { t: 'אחרי שמחשבים את הסוגריים הפנימיים, מחשבים את כל מה שנשאר בסוגריים החיצוניים, לפי הסדר הרגיל:' },
    V('2 * (3 + 4 * (6 - 1))'),
    { h: 'סוגריים מרובעים' },
    { t: 'יש ספרים שבהם הסוגריים החיצוניים הם מרובעים. זה בדיוק אותו תרגיל. הצורה השונה רק עוזרת לראות איזה סוגר שייך לאיזה:' },
    { m: '20 - [10 - (5 - 2)]' },
  ],
  bar: [
    { t: 'עד עכשיו כתבנו חילוק עם שתי נקודות. אפשר לכתוב אותו גם עם קו: מה שמחלקים כתוב מעל הקו, והמספר שמחלקים בו כתוב מתחתיו. לקו הזה קוראים **קו שבר**. למשל, כך כותבים את התרגיל $12 : 3$:' },
    { m: '{12/3} = 12 : 3 = 4' },
    { t: 'לפעמים כתוב מעל הקו או מתחתיו תרגיל שלם. במה מתחילים? מחשבים את כל מה שמעל הקו, מחשבים את כל מה שמתחתיו, ורק בסוף מחלקים:' },
    { svg: barPic('12 + 8', '7 - 3', 'קו שבר. מעליו 12 ועוד 8, במסגרת מספר 1. מתחתיו 7 פחות 3, במסגרת מספר 2. ליד הקו עצמו כתוב המספר 3') },
    V('{12 + 8/7 - 3}'),
    { h: 'קו שבר הוא כמו סוגריים' },
    { t: 'כשכותבים את אותו תרגיל בשורה אחת, צריך להוסיף סוגריים, כדי שיהיה ברור מה מחשבים קודם:' },
    { m: '{12 + 8/4} = (12 + 8) : 4 = 5' },
    { t: 'בלי הסוגריים היינו מתחילים מהחילוק $8 : 4$, וזה כבר תרגיל אחר:' },
    { m: '12 + 8 : 4 = 14' },
    { h: 'כשיש עוד משהו ליד הקו' },
    { t: 'גם כאן הקו עובד כמו סוגריים. קודם מחשבים את כל החלק שכתוב עם קו שבר, ורק אחר כך את שאר התרגיל:' },
    V('3 + {10 + 6/4}'),
  ],
  addEasy: [
    { t: 'כשמחשבים משמאל לימין, התוצאה תמיד נכונה. אבל כשיש בתרגיל **רק חיבור**, מותר לחבר בכל סדר, ואפשר לבחור סדר שנוח לחשב בראש.' },
    { t: 'למשל, רוצים לחשב את $37 + 18 + 63$. מחפשים שני מספרים שהסכום שלהם הוא מספר עגול, כלומר מספר שנגמר ב־$0$. כאן $37$ ועוד $63$ הם $100$, ולכן מתחילים מהם:' },
    { svg: linkPic([37, 18, 63], '+', [[0, 2, 100]], 'המספרים 37, 18 ו־63. קשת מחברת את 37 ואת 63, שהסכום שלהם הוא 100') },
    { m: '37 + 18 + 63 = 37 + 63 + 18' },
    { m: '100 + 18 = 118' },
    { t: 'לכלל הזה קוראים **חוק החילוף**: בחיבור מותר להחליף את המקום של המספרים, והתוצאה לא משתנה.' },
    { h: 'ומה עם חיסור?' },
    { t: 'בחיסור אי אפשר סתם להחליף בין המספרים. להוריד $4$ מ־$10$ זה לא כמו להוריד $10$ מ־$4$. אבל כשיש בתרגיל חיבור וחיסור, מותר להזיז מספר **ביחד עם הסימן שלפניו**. למשל, כאן נוח להוריד קודם את ה־$6$:' },
    { m: '36 + 17 - 6 = 36 - 6 + 17' },
    { m: '30 + 17 = 47' },
    { h: 'מספר שקרוב למספר עגול' },
    { t: 'רוצים לחשב את $48 + 99$. קל יותר להוסיף $100$, אבל אז הוספנו $1$ יותר מדי, ולכן מורידים אותו בסוף:' },
    { m: '48 + 100 = 148' },
    { m: '148 - 1 = 147' },
  ],
  mulEasy: [
    { t: 'גם כשיש בתרגיל **רק כפל**, מותר לכפול בכל סדר. למשל, רוצים לחשב את $5 * 17 * 2$. לא נוח להתחיל מ־$5 * 17$, אבל $5$ כפול $2$ הם $10$, ומשם קל להמשיך:' },
    { svg: linkPic([5, 17, 2], '*', [[0, 2, 10]], 'המספרים 5, 17 ו־2. קשת מחברת את 5 ואת 2, שהמכפלה שלהם היא 10') },
    { m: '5 * 17 * 2 = 5 * 2 * 17' },
    { m: '10 * 17 = 170' },
    { h: 'למה זה נכון?' },
    { t: 'בציור יש $2$ ארגזים. בכל ארגז $3$ שורות, ובכל שורה $4$ קוביות:' },
    { svg: crates(2, 3, 4) },
    { t: 'אפשר לספור קודם כמה שורות יש בשני הארגזים, $2 * 3$, ולכפול ב־$4$. ואפשר לספור קודם כמה קוביות יש בארגז אחד, $3 * 4$, ולכפול ב־$2$. אלה אותן קוביות, ולכן יוצאת אותה תוצאה:' },
    { m: '(2 * 3) * 4 = 6 * 4 = 24' },
    { m: '2 * (3 * 4) = 2 * 12 = 24' },
    { t: 'לכלל הזה קוראים **חוק הקיבוץ**: כשיש רק כפל, מותר לבחור איזה זוג כופלים קודם.' },
    { h: 'זוגות שכדאי לזכור' },
    { table: { head: ['הזוג', 'התוצאה'], rows: [['$2 * 5$', '$10$'], ['$4 * 5$', '$20$'], ['$2 * 50$', '$100$'], ['$4 * 25$', '$100$'], ['$5 * 20$', '$100$']] } },
    { h: 'כשאין זוג נוח, אפשר ליצור אותו' },
    { t: 'רוצים לחשב את $16 * 5$. חסר לנו $2$, כדי שיהיה לנו $2 * 5$. אבל $16$ הם $8 * 2$, ולכן:' },
    { m: '16 * 5 = 8 * 2 * 5' },
    { m: '8 * 10 = 80' },
    { h: 'שימו לב: רק כשיש רק כפל' },
    { t: 'כשיש בתרגיל גם חילוק, למשל $24 : 4 * 2$, מחשבים משמאל לימין, כמו שלמדנו בשלב $2$.' },
  ],
  distrib: [
    { t: 'רוצים לחשב בראש את $6 * 23$. מפרקים את $23$ לשני מספרים שקל לכפול, $20$ ועוד $3$. כופלים כל אחד מהם ב־$6$, ומחברים:' },
    { m: '6 * 23 = 6 * 20 + 6 * 3' },
    { m: '120 + 18 = 138' },
    { t: 'לכלל הזה קוראים **חוק הפילוג**. למה הוא נכון? בציור יש $6$ שורות, ובכל שורה $23$ קוביות: $20$ בצבע אחד ו־$3$ בצבע שני.' },
    { svg: cubes([{ rows: [6], cols: [20, 3], side: ['6'], top: ['20', '3'] }], { u: 15, aria: '6 שורות. בכל שורה 20 קוביות בצבע אחד ו־3 קוביות בצבע שני' }) },
    { t: 'בצבע אחד יש $6 * 20$ קוביות, ובצבע השני $6 * 3$ קוביות. כשמחברים אותן, מקבלים את כל הקוביות שבציור.' },
    { h: 'מספר שקרוב למספר עגול' },
    { t: 'רוצים לחשב את $7 * 98$. המספר $98$ הוא $100$ פחות $2$. לכן כופלים ב־$7$ את $100$, ומורידים $7$ פעמים $2$:' },
    { m: '7 * 98 = 7 * 100 - 7 * 2' },
    { m: '700 - 14 = 686' },
    { h: 'ובכיוון ההפוך' },
    { t: 'בתרגיל $8 * 17 + 8 * 3$ המספר $8$ מופיע בשני הכפלים. $8$ שורות של $17$ ועוד $8$ שורות של $3$ הן $8$ שורות של $20$:' },
    { m: '8 * 17 + 8 * 3 = 8 * (17 + 3)' },
    { m: '8 * 20 = 160' },
  ],
  story: [
    { t: 'כשכותבים סיפור כתרגיל, שואלים: מה צריך לחשב קודם? אחר כך בודקים אם זה גם מה שמחשבים קודם לפי סדר הפעולות. אם לא, מוסיפים סוגריים.' },
    { h: 'סיפור בלי סוגריים' },
    { t: 'מאיה קנתה $3$ מחברות, כל אחת ב־$5$ ₪, ותיק ב־$40$ ₪. כמה היא שילמה? קודם מחשבים כמה עולות המחברות, ואחר כך מוסיפים את התיק:' },
    V('3 * 5 + 40'),
    { t: 'לפי סדר הפעולות, הכפל ממילא מחושב קודם. לכן לא צריך סוגריים. מאיה שילמה $55$ ₪.' },
    { h: 'סיפור עם סוגריים' },
    { t: 'יש $3$ שקיות, ובכל שקית $4$ תפוחים ו־$2$ אגסים. כמה פירות יש בכל השקיות?' },
    { svg: bags(3, 4, 2, '3 שקיות, ובכל שקית 4 עיגולים בצבע אחד ו־2 עיגולים בצבע שני') },
    { t: 'קודם מחשבים כמה פירות יש בשקית אחת, $4 + 2$, ורק אחר כך כופלים ב־$3$. כדי שהחיבור יהיה לפני הכפל, צריך סוגריים:' },
    V('3 * (4 + 2)'),
    { t: 'בלי הסוגריים היה יוצא $3 * 4 + 2$, כלומר $14$. זה מתאים לסיפור אחר: $3$ שקיות עם $4$ תפוחים בכל אחת, ועוד $2$ אגסים מחוץ לשקיות.' },
  ],
};

/* ======================================================================
   מבנה היחידה
   ====================================================================== */
export const UNIT = {
  id: 'order-1',
  title: 'סדר פעולות חשבון',
  grade: 'כיתות ה׳–ז׳',
  blurb: 'מה מחשבים קודם, משמאל לימין, סוגריים, קו שבר, וחישוב נוח בראש.',
  steps: [
    { title: 'קודם כפל וחילוק, אחר כך חיבור וחיסור', gen: 'first', about: 'כשיש בתרגיל אחד גם חיבור וגם כפל, אפשר לחשב אותו בשתי דרכים, ויוצאות שתי תוצאות שונות. לכן יש כלל שאומר מה מחשבים קודם. בסרטון רואים את זה בתרגיל $7 + 3 * 5$.\nבסרטון כתוב הסימן × לכפל והסימן ÷ לחילוק. באתר הזה כותבים כפל כך: $3 * 5$, וחילוק כך: $12 : 4$. בסרטון מזכירים גם סוגריים, שיגיעו בשלב $3$, וחזקות, שלא יופיעו ביחידה הזו.', video: { id: 'qJIj8aoCkCI', title: 'מבוא לסדר הפעולות', part: 'עד 4:00', dur: '4:00', end: 240 }, lesson: LESSON.first },
    { title: 'משמאל לימין', gen: 'leftRight', about: 'מה עושים כשיש בתרגיל רק חיבור וחיסור? אף אחד מהם לא קודם לשני, ולכן מחשבים לפי הסדר, משמאל לימין. כך גם כשיש רק כפל וחילוק.\nבסרטון הקצר רואים את זה בתרגיל $1 + 2 - 3 + 4 - 1$. שם אומרים שהפעולות הן "באותה רמת עדיפות", וזה בדיוק אותו רעיון. למעלה על הלוח כתוב עדיין הסוף של תרגיל אחר, ואפשר להתעלם ממנו.', video: { id: 'qJIj8aoCkCI', title: 'מבוא לסדר הפעולות', part: 'מ־7:35 עד 8:15', dur: '0:40', start: 455, end: 495 }, lesson: LESSON.leftRight },
    { title: 'סוגריים', gen: 'parens', about: 'סוגריים אומרים מה לחשב לפני כל שאר התרגיל. כך אפשר, למשל, לחבר לפני שכופלים.\nבסרטון פותרים שלב אחרי שלב את התרגיל $8 + (5)(4) - (6 + 10 : 2) + 44$. כשאין סימן בין הסוגריים, הכוונה היא לכפל: $(5)(4)$ הם $5 * 4$.', video: { id: 'uYtl1d9eOhs', title: 'סדר הפעולות', part: 'מ־1:33 עד הסוף', dur: '2:54', start: 93 }, lesson: LESSON.parens },
    { title: 'סוגריים בתוך סוגריים', gen: 'nested', about: 'לפעמים יש בתוך הסוגריים עוד זוג סוגריים. מתחילים מהסוגריים הפנימיים, ומתקדמים החוצה.\nכך עושים גם בסרטון, בתרגיל ארוך: $7 * 2 + (7 + 3 * (5 - 2)) : 4 * 2$. גם תרגיל ארוך נהיה פשוט, כשמחשבים רק פעולה אחת בכל שורה.', video: { id: 'LSBh5nu3CHg', title: 'הרחבה של סדר פעולות החשבון', part: 'מ־0:42 עד הסוף', dur: '4:38', start: 42 }, lesson: LESSON.nested },
    { title: 'קו שבר במקום חילוק', gen: 'bar', about: 'את התרגיל $12 : 3$ אפשר לכתוב גם כך: ${12/3}$. כשיש מעל הקו או מתחתיו יותר ממספר אחד, מחשבים קודם את כל מה שמעליו ואת כל מה שמתחתיו, ורק אחר כך מחלקים.', lesson: LESSON.bar },
    { title: 'חיבור בסדר שנוח', gen: 'addEasy', about: 'כשיש בתרגיל רק חיבור, מותר לשנות את הסדר, והתוצאה לא משתנה. כך אפשר לבחור סדר שקל לחשב בראש.\nבסרטון מחברים את $5 + 8 + 5$ בכמה סדרים, ובכל פעם יוצאת אותה תוצאה. לכלל הזה קוראים "חוק החילוף". בסרטון הוא נקרא "חוק החילופיות", וזה אותו כלל.', video: { id: 'dQY_pClvO5c', title: 'חוק החילופיות בחיבור', dur: '1:40' }, lesson: LESSON.addEasy },
    { title: 'כפל בסדר שנוח', gen: 'mulEasy', about: 'גם כשיש בתרגיל רק כפל, מותר לבחור מה כופלים קודם, והתוצאה לא משתנה.\nבסרטון כופלים את $12$, $3$ ו־$10$ בשתי דרכים. לכלל הזה קוראים "חוק הקיבוץ". בסרטון הוא נקרא "חוק ההצטרפות", וזה אותו כלל.', video: { id: 'Apyc-MstuGI', title: 'חוק הקיבוץ של הכפל', dur: '2:15' }, lesson: LESSON.mulEasy },
    { title: 'מפרקים מספר וכופלים: חוק הפילוג', gen: 'distrib', about: 'איך כופלים בראש $6 * 23$? מפרקים את $23$ ל־$20$ ועוד $3$, כופלים כל חלק ב־$6$, ומחברים. לכלל הזה קוראים "חוק הפילוג".\nבסרטון רואים אותו עם חיסור, בתרגיל $5(9 - 4)$. בהתחלה מזכירים שם סרטון קודם, ואין צורך לראות אותו.', video: { id: 'fMv-Ohilfig', title: 'תכונות הפילוג 2 (מתוקן)', dur: '2:11' }, lesson: LESSON.distrib },
    { title: 'מסיפור לתרגיל', gen: 'story', about: 'בסיפור מהחיים צריך להחליט לבד אילו פעולות עושים, ובאיזה סדר. כותבים את כל הסיפור כתרגיל אחד, ובודקים אם צריך סוגריים.', lesson: LESSON.story },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: 10, pass: 8 },
};
export const GEN = { first, leftRight, parens, nested, bar, addEasy, mulEasy, distrib, story };
// מבחן הסיכום: שאלה מכל שלב, ושתיים על סוגריים
export const TEST_PLAN = [['first', 2], ['leftRight', 2], ['parens', 2], ['parens', 3], ['nested', 2], ['bar', 2], ['addEasy', 2], ['mulEasy', 2], ['distrib', 2], ['story', 2]];
// הציור של הכרטיס בדף הבית: ב־7 + 3 · 5 מתחילים ממסגרת 1
export const artO = () => nestPic('7 + (3 * 5)', 'התרגיל 7 ועוד 3 כפול 5. מסגרת עם המספר 1 מקיפה את הכפל, כי אותו מחשבים קודם');
