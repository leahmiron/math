// expressions.js · היחידה "ביטויים אלגבריים" (כיתה ז׳): משתנה, הצבה, ממילים לביטוי, חוקיות, ביטויים שווים,
// כינוס איברים דומים וחוק הפילוג. בלי חזקות, כי אין עדיין באתר יחידה על חזקות.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בסרטונים ובאותם מונחים.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  כפל: *.  חילוק: :.
// תשובה שהיא ביטוי: answer הוא Poly, ו־expr אומר אילו אותיות ומקשים יש ליד התיבה (ראו checkExpr ב־exercises.js).

import { rnd, pick, shuffle, expr, Q, Poly, parseExpr, make } from './exercises.js';
import { numberLine } from './negatives.js';

/* ======================================================================
   עזרים
   ====================================================================== */
// סוג השאלה הבאה: עוברים על כל הסוגים לפני שחוזרים על אחד מהם
function kind(ctx, key, list) {
  const bag = ctx.bag || (ctx.bag = {}), decks = (bag.decks ||= {}), last = (bag.last ||= {});
  if (!decks[key] || !decks[key].length) {
    const d = shuffle(list);
    if (d.length > 1 && d[d.length - 1] === last[key]) d.unshift(d.pop());
    decks[key] = d;
  }
  return (last[key] = decks[key].pop());
}
const KIDS = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
const kid = () => { const k = pick(KIDS); return { n: k[0], f: !!k[1] }; };
const g = (p, m, f) => (p.f ? f : m);
const other = (n, a, b) => { let v; do v = rnd(a, b); while (v === n); return v; };

const lin = (a, b = 0, v = 'x') => new Poly({ [v]: a, '': b }); // ax + b
const str = (a, b = 0, v = 'x') => expr([[a, v], [b]]); // הכתיב שלו: "3x + 2"
const neg = v => (v < 0 ? `(${v})` : `${v}`); // מספר שלילי בתוך תרגיל: בסוגריים
const sg = b => (b < 0 ? '-' : '+');
const abs = Math.abs;
const times = n => (n === 2 ? 'פעמיים' : `$${n}$ פעמים`), timesT = n => times(n).replace(/\$/g, ''); // timesT: בתוך הודעה, בלי $
const fixed = (choices, correct) => ({ choices, correct }); // תשובות בסדר קבוע
// הכתיב של תשובה: 5x + 3, או 4 - 2x כשרק המספר חיובי
function fmt(p) {
  const l = Poly.of(p).keys().map(k => [p.coef(k).valueOf(), k || undefined]), i = l.findIndex(t => t[0] > 0);
  if (i > 0) l.unshift(...l.splice(i, 1));
  return expr(l);
}
// טעויות נפוצות, בלי כאלה שיוצאות במקרה בדיוק התשובה
function knownOf(list, a) {
  const T = a instanceof Poly ? Poly : Q, out = [];
  for (const k of list || []) {
    if (!k) continue;
    const v = T.of(k.v);
    if (!v.eq(a) && !out.some(o => o.v.eq(v))) out.push({ v, msg: k.msg });
  }
  return out;
}
// תשובה שהיא מספר
function num(o) {
  const a = Q.of(o.answer);
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, ...o, answer: a, known: knownOf(o.known, a) });
}
// תשובה שהיא ביטוי. expr: { vars, short, parens, tip }
function exq(o) {
  const a = Poly.of(o.answer);
  return make({ label: 'הביטוי:', labelDir: 'rtl', ...o, answer: a, answerText: o.answerText || fmt(a), known: knownOf(o.known, a), expr: { vars: ['x'], ...o.expr } });
}
// הביטוי הכי קצר: בלי סוגריים ובלי איברים דומים
const shortq = o => exq({ ...o, expr: { short: true, ...o.expr } });
const cho = o => make({ kind: 'choice', choiceMath: true, ...o });
const choT = o => make({ kind: 'choice', ...o });
// תשובות לבחירה: [טקסט, ערך]. הערך (מספר או Poly) רק מוודא שתשובה שגויה לא שווה לנכונה או לתשובה אחרת
function choose(correct, wrongs, max = 4) {
  const out = [correct];
  const same = (a, b) => a[0] === b[0] || (a[1] != null && b[1] != null && Poly.of(a[1]).eq(b[1]));
  for (const w of wrongs) { if (out.length >= max) break; if (w && !out.some(o => same(o, w))) out.push(w); }
  const sh = shuffle(out);
  return { choices: sh.map(o => o[0]), correct: sh.indexOf(correct) };
}
// בפעם הראשונה בסבב שכותבים ביטוי בתיבה, מזכירים איך
const NOTE = 'אפשר להקליד, או ללחוץ על הכפתורים שליד התיבה.';
const withNote = fn => (level, ctx = {}) => {
  const q = fn(level, ctx), bag = ctx.bag || {};
  if (q.expr && ctx.i != null && (bag.noteAt ?? ctx.i) === ctx.i) { bag.noteAt = ctx.i; q.note = NOTE; }
  return q;
};
// ביטוי או מספר שלילי בתוך הודעה: בידוד משמאל לימין, אחרת הסדר מתהפך
const tx = s => `\u2066${String(s).replace(/-/g, '\u2212').replace(/\*/g, '·')}\u2069`;
const glued = (a, x) => `${a}x הוא ${a} כפול x. לא כותבים את הספרה ${x} ליד הספרה ${a}.`;

/* ======================================================================
   ציורים
   ====================================================================== */
const r1 = v => +v.toFixed(1);
const minus = s => String(s).replace(/-/g, '\u2212').replace(/\*/g, '·');
const mt = s => minus(s).replace(/[a-z]/g, c => `<tspan class="ex-i">${c}</tspan>`); // בתוך ציור
const mh = s => `<span class="m">${minus(s).replace(/[a-z]/g, c => `<i>${c}</i>`)}</span>`; // בתוך טבלה
const svgw = (w, h, body, aria, scale) => `<svg class="fp${scale ? ' nat' : ''}" viewBox="0 0 ${r1(w)} ${r1(h)}"${scale ? ` style="max-width:${Math.round(w * scale)}px"` : ''} role="img" aria-label="${aria}">${body}</svg>`;
const txt = (x, y, s, cls = 'fp-lab', o = '') => `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="middle"${o}>${s}</text>`;

// קופסאות וקוביות, כמו בציור המאזניים: קופסה היא x, וקובייה קטנה היא 1. groups: [{ x: 3 }, { n: 2 }, ...]
function tiles(groups, { labels = false } = {}) {
  const B = 34, C = 16, G = 4, P = 28, o = [];
  let x = 8;
  groups.forEach((gr, i) => {
    if (i) { o.push(txt(x + P / 2 - G / 2, 8 + B / 2 + 6, '+')); x += P; }
    const x0 = x;
    if (gr.x) for (let j = 0; j < gr.x; j++) { o.push(`<rect class="bl-box" x="${x}" y="8" width="${B}" height="${B}" rx="5"/>${txt(x + B / 2, 8 + B / 2 + 6, 'x', 'bl-boxt')}`); x += B + G; }
    else {
      const cols = Math.ceil(gr.n / 2);
      for (let j = 0; j < gr.n; j++) {
        const cx = x + Math.floor(j / 2) * (C + G), cy = gr.n === 1 ? 8 + (B - C) / 2 : 7 + (j % 2) * (C + G);
        o.push(`<rect class="bl-cube" x="${cx}" y="${cy}" width="${C}" height="${C}" rx="2"/>${txt(cx + C / 2, cy + C - 3.5, '1', 'ex-one')}`);
      }
      x += cols * (C + G);
    }
    if (labels) o.push(txt((x0 + x - G) / 2, 8 + B + 24, mt(gr.x ? expr([[gr.x, 'x']]) : gr.n)));
  });
  const many = (n, one, all) => (n === 1 ? one : `${n} ${all}`), list = groups.every(gr => gr.x === 1) ? [{ x: groups.length }] : groups;
  const aria = list.map(gr => (gr.x ? many(gr.x, 'קופסה אחת של x', 'קופסאות של x') : many(gr.n, 'קובייה אחת של 1', 'קוביות של 1'))).join(', ');
  return svgw(x + 4, 8 + B + (labels ? 34 : 10), o.join(''), aria, 1.25);
}
// כרטיסים: האות מתחלפת במספר. tokens: ['3', '*', 'x', '+', '5'], sub: { x: 4 }
export function swapCards(tokens, sub) {
  const o = [], isOp = t => ['+', '-', '*', '(', ')'].includes(t);
  let x = 10;
  for (const t of tokens) {
    const v = sub[t], w = isOp(t) ? 24 : v < 0 ? 58 : 42, c = x + w / 2;
    if (isOp(t)) o.push(txt(c, 38, minus(t), 'ex-op'), txt(c, 122, minus(t), 'ex-op'));
    else {
      o.push(v == null
        ? `<rect class="ex-card" x="${x}" y="8" width="${w}" height="44" rx="7"/>${txt(c, 38, t, 'ex-num')}<rect class="ex-card" x="${x}" y="92" width="${w}" height="44" rx="7"/>${txt(c, 122, t, 'ex-num')}`
        : `<rect class="bl-box" x="${x}" y="8" width="${w}" height="44" rx="7"/>${txt(c, 37, t, 'bl-boxt ex-big')}<path class="ex-arr" d="M${c},56 V82"/><path class="nl-arrh" d="M${c},90 l-6,-10 h12 z"/><rect class="bl-cube" x="${x}" y="92" width="${w}" height="44" rx="7"/>${txt(c, 122, minus(neg(v)), 'ex-num on')}`);
    }
    x += w + 6;
  }
  return svgw(x + 4, 146, o.join(''), `כרטיסים של הביטוי: במקום ${Object.entries(sub).map(([k, v]) => `${k} כותבים ${v}`).join(', ובמקום ')}`, 1.1);
}
// מלבן שהרוחב שלו מחולק לחלקים. inner: בכל חלק כתוב השטח שלו
export function areaModel(h, parts, { inner = true } = {}) {
  const x0 = 40, y0 = 34, H = 88, o = [];
  let x = x0;
  parts.forEach((p, i) => {
    const w = typeof p === 'number' ? 40 + 9 * Math.min(p, 9) : 150, a = typeof p === 'number' ? h * p : expr([[h * (parseInt(p, 10) || 1), p.slice(-1)]]);
    o.push(`<rect class="fp-off" x="${x}" y="${y0}" width="${w}" height="${H}"/><rect class="${i ? 'ex-b' : 'ex-a'}" x="${x}" y="${y0}" width="${w}" height="${H}"/>`, txt(x + w / 2, y0 - 10, mt(p)));
    if (inner) o.push(txt(x + w / 2, y0 + H / 2 + 7, mt(a), 'ex-num'));
    if (i) o.push(`<line class="fp-cut" x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + H}"/>`);
    x += w;
  });
  o.push(`<rect class="fp-edge" x="${x0}" y="${y0}" width="${x - x0}" height="${H}" rx="2"/>`, txt(x0 - 16, y0 + H / 2 + 6, h));
  return svgw(x + 14, y0 + H + 10, o.join(''), `מלבן: הגובה ${h}, והרוחב מחולק ל־${parts.join(' ועוד ')}`, 1.15);
}
// חצים מהמספר שלפני הסוגריים אל כל אחד מהאיברים שבתוכם. tokens: מה שכתוב, from: המקום של המספר, to: המקומות של האיברים
// join: 1 כשהמינוס שלפני המספר כופל יחד איתו
function arcs(tokens, from, to, { join = 0 } = {}) {
  const o = [], c = [];
  let x = 16;
  for (const t of tokens) {
    const w = t === '(' || t === ')' ? 13 : ['+', '-'].includes(t) ? 32 : 15 * t.length + 5;
    c.push(x + w / 2);
    o.push(txt(x + w / 2, 92, mt(t), 'ex-num'));
    x += w;
  }
  const a = join ? (c[from] + c[from - join]) / 2 + 4 : c[from];
  if (join) o.unshift(`<rect class="ex-ring" x="${r1(c[from - join] - 13)}" y="66" width="${r1(c[from] - c[from - join] + 25)}" height="35" rx="9"/>`);
  to.forEach((j, i) => { const top = i ? 4 : 30, k = i ? ' alt' : ''; o.push(`<path class="ex-arr${k}" d="M${r1(a)},62 C${r1(a)},${top} ${r1(c[j])},${top} ${r1(c[j])},58"/><path class="nl-arrh${k}" d="M${r1(c[j])},67 l-6,-10 h12 z"/>`); });
  return svgw(x + 16, 108, o.join(''), `${tokens.join(' ')}. חץ מהמספר שלפני הסוגריים לכל אחד מהאיברים שבתוכם`, 1.25);
}
// מצולע עם אורכי צלעות. pts: הקודקודים לפי הסדר, labels: האורכים של הצלעות באותו סדר
function figure(pts, labels, aria) {
  const n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n, o = [];
  o.push(`<polygon class="ex-fig" points="${pts.map(p => p.join(',')).join(' ')}"/>`);
  labels.forEach((l, i) => {
    const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
    if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
    const far = 15 + (String(l).length > 2 ? abs(nx) * 14 : 0);
    o.push(txt(mx + nx * far, my + ny * far + 6, mt(l)));
  });
  return svgw(300, 170, o.join(''), aria, 1);
}
const SHAPES = {
  tri: [[150, 28], [232, 138], [68, 138]],
  rect: [[60, 32], [240, 32], [240, 132], [60, 132]],
  square: [[98, 32], [202, 32], [202, 136], [98, 136]],
  pent: [[150, 22], [208, 64], [186, 134], [114, 134], [92, 64]],
  hex: [[120, 28], [180, 28], [212, 82], [180, 136], [120, 136], [88, 82]],
};
// טבלה של שתי שורות או יותר. בתא הראשון בכל שורה: הכותרת
const table = rows => `<div class="scroll"><table class="tbl ex-t"><tbody>${rows.map(r => `<tr>${r.map((c, j) => (j ? `<td>${mh(c)}</td>` : `<th scope="row">${/[א-ת]/.test(c) ? c : mh(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

// צורות שגדלות: a פריטים בכל צעד, ועוד b שיש כבר בהתחלה. sticks: קווים [x1, y1, x2, y2, האם מההתחלה]
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
const PATTERNS = {
  sq: {
    a: 3, b: 1, item: 'גפרורים', start: 'הגפרור שפותח את השורה', intro: 'בונים שורה של ריבועים מגפרורים.', u: 46, w: n => n, h: 1,
    sticks: n => [[0, 0, 0, 1, 1], ...row(n, i => [[i, 0, i + 1, 0], [i, 1, i + 1, 1], [i + 1, 0, i + 1, 1]])],
  },
  tri: {
    a: 2, b: 1, item: 'גפרורים', start: 'הגפרור שפותח את השורה', intro: 'בונים שורה של משולשים מגפרורים.', u: 52, w: n => (n + 1) / 2, h: 0.87,
    sticks: n => [[0, 0.87, 0.5, 0, 1], ...row(n, i => { const up = i % 2 === 0, x = i / 2; return [[x, up ? 0.87 : 0, x + 1, up ? 0.87 : 0], [x + 0.5, up ? 0 : 0.87, x + 1, up ? 0.87 : 0]]; })],
  },
  house: {
    a: 5, b: 1, item: 'גפרורים', start: 'הגפרור שפותח את השורה', intro: 'בונים שורה של בתים מגפרורים.', u: 46, w: n => n, h: 1.7,
    sticks: n => [[0, 0.7, 0, 1.7, 1], ...row(n, i => [[i, 0.7, i + 0.5, 0], [i + 0.5, 0, i + 1, 0.7], [i, 0.7, i + 1, 0.7], [i, 1.7, i + 1, 1.7], [i + 1, 0.7, i + 1, 1.7]])],
  },
  two: {
    a: 5, b: 2, item: 'גפרורים', start: 'שני הגפרורים שפותחים את השורות', intro: 'בונים שתי שורות צמודות של ריבועים מגפרורים.', u: 40, w: n => n, h: 2,
    sticks: n => [[0, 0, 0, 1, 1], [0, 1, 0, 2, 1], ...row(n, i => [[i, 0, i + 1, 0], [i, 1, i + 1, 1], [i, 2, i + 1, 2], [i + 1, 0, i + 1, 1], [i + 1, 1, i + 1, 2]])],
  },
  seats: {
    a: 2, b: 2, item: 'כיסאות', start: 'שני הכיסאות שבקצוות', intro: 'מצמידים שולחנות בשורה, ומסביב מסדרים כיסאות.', u: 40, w: n => n + 0.9, h: 1.9,
    tables: n => row(n, i => [[0.45 + i, 0.45, 1, 1]]), chairs: n => [[0.13, 0.95, 1], [n + 0.77, 0.95, 1], ...row(n, i => [[0.95 + i, 0.13], [0.95 + i, 1.77]])],
  },
  long: {
    a: 4, b: 2, item: 'כיסאות', start: 'שני הכיסאות שבקצוות', intro: 'מצמידים שולחנות ארוכים בשורה, ומסביב מסדרים כיסאות.', u: 28, w: n => 2 * n + 0.9, h: 1.9,
    tables: n => row(n, i => [[0.45 + 2 * i, 0.45, 2, 1]]), chairs: n => [[0.13, 0.95, 1], [2 * n + 0.77, 0.95, 1], ...row(n, i => [[0.95 + 2 * i, 0.13], [1.95 + 2 * i, 0.13], [0.95 + 2 * i, 1.77], [1.95 + 2 * i, 1.77]])],
  },
  plus: {
    a: 4, b: 1, item: 'נקודות', start: 'הנקודה שבאמצע', intro: 'מסדרים נקודות בצורת פלוס, ובכל פעם מאריכים את ארבע הזרועות.', u: 17, w: n => 2 * n, h: 6,
    dots: n => [[n, 3, 1], ...row(n, i => [[n - 1 - i, 3], [n + 1 + i, 3], [n, 2 - i], [n, 4 + i]])],
  },
  corner: {
    a: 2, b: 1, item: 'נקודות', start: 'הנקודה שבפינה', intro: 'מסדרים נקודות בצורת פינה, ובכל פעם מאריכים את שני הצדדים.', u: 22, w: n => n, h: 3,
    dots: n => [[0, 3, 1], ...row(n, i => [[0, 2 - i], [i + 1, 3]])],
  },
};
// הצורות זו ליד זו, מימין לשמאל. hl: מה שיש כבר בהתחלה צבוע אחרת
function patternPic(type, ns = [1, 2, 3], { hl = false } = {}) {
  const P = PATTERNS[type], u = P.u, gap = 34, pad = 14, o = [], W = ns.reduce((s, n) => s + P.w(n) * u + gap, 2 * pad - gap), top = 12, fs = r1(Math.max(14, W / 27));
  let right = W - pad;
  for (const n of ns) {
    const x0 = right - P.w(n) * u, X = v => r1(x0 + v * u), Y = v => r1(top + v * u), on = f => (f && hl ? ' on' : '');
    if (P.sticks) for (const [x1, y1, x2, y2, f] of P.sticks(n)) {
      const L = Math.hypot(x2 - x1, y2 - y1), dx = ((x2 - x1) / L) * (3.5 / u), dy = ((y2 - y1) / L) * (3.5 / u);
      o.push(`<line class="ex-stick${on(f)}" x1="${X(x1 + dx)}" y1="${Y(y1 + dy)}" x2="${X(x2 - dx)}" y2="${Y(y2 - dy)}"/><circle class="ex-head" cx="${X(x2 - dx)}" cy="${Y(y2 - dy)}" r="2.9"/>`);
    }
    if (P.tables) for (const [x, y, w, h] of P.tables(n)) o.push(`<rect class="ex-table" x="${X(x)}" y="${Y(y)}" width="${r1(w * u)}" height="${r1(h * u)}" rx="3"/>`);
    if (P.chairs) for (const [x, y, f] of P.chairs(n)) o.push(`<circle class="ex-chair${on(f)}" cx="${X(x)}" cy="${Y(y)}" r="${r1(Math.min(u * 0.17, 6))}"/>`);
    if (P.dots) for (const [x, y, f] of P.dots(n)) o.push(`<circle class="ex-dot${on(f)}" cx="${X(x)}" cy="${Y(y)}" r="6"/>`);
    o.push(txt(x0 + (P.w(n) * u) / 2, top + P.h * u + 15 + fs, `צורה ${n}`, 'fp-small fp-rtl', ` style="font-size:${fs}px"`));
    right = x0 - gap;
  }
  return svgw(W, top + P.h * u + 24 + fs, o.join(''), `${P.intro} בציור רואים את צורות ${ns.join(', ')}`, 1.15);
}
// ציר מספרים: מתחילים ב־from, וזזים by צעדים
function hopLine(from, by) {
  const to = from + by, lo = Math.min(0, from, to), hi = Math.max(0, from, to);
  if (hi - lo > 16) return null;
  let min = lo - 1, max = hi + 1;
  while (max - min < 9) { min--; if (max - min < 9) max++; }
  const every = max - min > (min < -9 ? 10 : 13) ? 5 : 1, tag = v => (v % every ? { tag: String(v).replace('-', '\u2212') } : {});
  return numberLine({ min, max, every, arrows: [{ from, to, label: `${by > 0 ? '+' : '\u2212'}${abs(by)}` }], points: [...(from % every ? [{ v: from, ...tag(from), cls: 'ex-from' }] : []), { v: to, ...tag(to) }], aria: `ציר מספרים: מתחילים ב־${from}, זזים ${abs(by)} ${by > 0 ? 'ימינה' : 'שמאלה'}, ומגיעים ל־${to}` });
}

/* ======================================================================
   1 · מה זה משתנה?
   ====================================================================== */
const MEAN = {
  mul: { e: k => `${k}x`, t: k => `כופלים אותו ב־${k}`, h: ['כשמספר ואות כתובים צמוד, יש ביניהם סימן כפל שלא כותבים.'], s: k => [{ t: `בין $${k}$ ל־$x$ יש סימן כפל שלא כותבים:` }, { m: `${k}x = ${k} * x` }, { t: `כלומר כופלים אותו ב־$${k}$.` }] },
  add: { e: k => `x + ${k}`, t: k => `מוסיפים לו ${k}`, h: ['הסתכלו על הסימן שבין $x$ למספר.'], s: k => [{ t: `הסימן שבין $x$ ל־$${k}$ הוא פלוס, ולכן מוסיפים לו $${k}$.` }] },
  sub: { e: k => `x - ${k}`, t: k => `מורידים ממנו ${k}`, h: ['הסתכלו על הסימן שבין $x$ למספר.'], s: k => [{ t: `הסימן שבין $x$ ל־$${k}$ הוא מינוס, ולכן מורידים ממנו $${k}$.` }] },
  div: { e: k => `{x/${k}}`, t: k => `מחלקים אותו ב־${k}`, h: ['קו של שבר הוא סימן של חילוק.'], s: k => [{ t: 'קו של שבר הוא סימן של חילוק:' }, { m: `{x/${k}} = x : ${k}` }, { t: `כלומר מחלקים אותו ב־$${k}$.` }] },
};
// סיפורים שהביטוי שלהם קצר. at: מנסים קודם עם מספר במקום האות
const COUNT = {
  boxes: () => { const k = rnd(3, 9); return { p: `בכל קופסה יש $x$ עפרונות. כמה עפרונות יש ב־$${k}$ קופסאות?`, a: k, at: ['אם בכל קופסה היו $10$ עפרונות', `${k} * 10`], w: `כופלים את מספר העפרונות שבקופסה ב־$${k}$:` }; },
  tickets: () => { const k = rnd(3, 9); return { p: `כרטיס לסרט עולה $x$ ₪. כמה עולים $${k}$ כרטיסים?`, a: k, at: ['אם כרטיס היה עולה $40$ ₪', `${k} * 40`], w: `כופלים את המחיר של כרטיס אחד ב־$${k}$:` }; },
  pages: () => { const k = rnd(3, 9), p = kid(); return { p: `${p.n} ${g(p, 'קורא', 'קוראת')} $x$ עמודים בכל יום. כמה עמודים ${g(p, 'הוא יקרא', 'היא תקרא')} ב־$${k}$ ימים?`, a: k, at: [`אם ${g(p, 'הוא היה קורא', 'היא הייתה קוראת')} $10$ עמודים בכל יום`, `${k} * 10`], w: `כופלים את מספר העמודים של יום אחד ב־$${k}$:` }; },
  wheels: () => ({ p: 'לכל מכונית יש $4$ גלגלים. כמה גלגלים יש ל־$n$ מכוניות?', a: 4, v: 'n', at: ['אם היו $10$ מכוניות', '4 * 10'], w: 'כופלים את מספר המכוניות ב־$4$:' }),
  weeks: () => ({ p: 'בכל שבוע יש $7$ ימים. כמה ימים יש ב־$n$ שבועות?', a: 7, v: 'n', at: ['אם היו $10$ שבועות', '7 * 10'], w: 'כופלים את מספר השבועות ב־$7$:' }),
  legs: () => ({ p: 'לכל עכביש יש $8$ רגליים. כמה רגליים יש ל־$n$ עכבישים?', a: 8, v: 'n', at: ['אם היו $10$ עכבישים', '8 * 10'], w: 'כופלים את מספר העכבישים ב־$8$:' }),
  sides: () => { const [t, k, w] = pick([['pent', 5, 'מחומש'], ['hex', 6, 'משושה'], ['square', 4, 'ריבוע']]); return { p: `כל הצלעות של ה${w} באורך $x$. מה ההיקף שלו?`, a: k, fig: figure(SHAPES[t], Array(k).fill('x'), `${w} שכל הצלעות שלו באורך x`), at: ['אם כל צלע הייתה באורך $10$', `${k} * 10`], w: `ההיקף הוא האורך של כל הצלעות ביחד. יש $${k}$ צלעות שוות, ולכן כופלים ב־$${k}$:` }; },
  more: () => { const k = rnd(3, 12), p = kid(); return { p: `ל${p.n} היו $x$ גולות, ו${g(p, 'הוא קיבל', 'היא קיבלה')} עוד $${k}$. כמה גולות יש ${g(p, 'לו', 'לה')} עכשיו?`, a: 1, b: k, at: [`אם ${g(p, 'היו לו', 'היו לה')} $10$ גולות`, `10 + ${k}`], w: `מוסיפים $${k}$ למה שהיה בהתחלה:` }; },
  less: () => { const k = rnd(6, 18), p = kid(); return { p: `ל${p.n} היו $x$ ₪, ו${g(p, 'הוא קנה', 'היא קנתה')} גלידה ב־$${k}$ ₪. כמה כסף נשאר ${g(p, 'לו', 'לה')}?`, a: 1, b: -k, at: [`אם ${g(p, 'היו לו', 'היו לה')} $50$ ₪`, `50 - ${k}`], w: `מורידים $${k}$ ממה שהיה בהתחלה:` }; },
};
function countQ(ctx) {
  const s = COUNT[kind(ctx, 'v1c', Object.keys(COUNT))](), v = s.v || 'x', b = s.b || 0, e = str(s.a, b, v), n = s.at[1].match(/\d+/g).find((d, i, l) => (b ? i === 0 : i === l.length - 1));
  return shortq({
    prompt: s.p, visual: s.fig, answer: lin(s.a, b, v), check: { poly: b ? `${v} + (${b})` : `${s.a} * ${v}` }, expr: { vars: [v], tip: 'כתבו אותו בעזרת כפל ובדקו שוב.' },
    known: b
      ? [{ v: lin(1, -b, v), msg: b > 0 ? 'מספר הגולות גדל, ולכן מוסיפים ולא מורידים.' : 'הכסף התמעט, ולכן מורידים ולא מוסיפים.' }, ...(b < 0 ? [{ v: lin(-1, -b, v), msg: `הסדר הפוך. מתחילים ב־${v}, ומורידים ממנו ${-b}.` }] : []), { v: lin(abs(b), 0, v), msg: 'כאן לא כופלים. בדקו מה קרה בסיפור: הוסיפו או הורידו?' }]
      : [{ v: lin(1, s.a, v), msg: `זה כפל ולא חיבור: אותו מספר חוזר שוב ושוב, בסך הכול ${s.a} פעמים.` }],
    hints: [`נסו קודם עם מספר. ${s.at[0]}, היינו מחשבים:\n$${s.at[1]}$`, `עכשיו כותבים $${v}$ במקום $${n}$${b ? '.' : ', ומשמיטים את סימן הכפל.'}`],
    solution: b ? [{ t: s.w }, { m: e }] : [{ t: s.w }, { m: `${s.a} * ${v}` }, { t: 'ובלי סימן הכפל:' }, { m: e }],
  });
}
const INTERPRET = {
  notebooks: () => { const k = rnd(3, 9); return { p: `מחברת אחת עולה $a$ ₪. מה מייצג הביטוי $${k}a$?`, ok: `המחיר של ${k} מחברות`, no: ['מספר המחברות', `המחיר של מחברת אחת ועוד ${k} ₪`, 'המחיר של מחברת אחת'], h: ['האות $a$ מייצגת את המחיר של מחברת אחת.', `$${k}a$ הוא $${k}$ כפול המחיר של מחברת אחת.`], s: `$${k}a$ הוא $${k}$ כפול המחיר של מחברת אחת, כלומר המחיר של $${k}$ מחברות.` }; },
  pencils: () => { const k = rnd(2, 6); return { p: `בכיתה יש $n$ תלמידים, וכל תלמיד קיבל $${k}$ עפרונות. מה מייצג הביטוי $${k}n$?`, ok: 'מספר העפרונות שקיבלה כל הכיתה', no: ['מספר התלמידים בכיתה', 'מספר העפרונות שקיבל כל תלמיד', `מספר התלמידים ועוד ${k}`], h: ['האות $n$ מייצגת את מספר התלמידים.', `$${k}n$ הוא $${k}$ כפול מספר התלמידים. וכמה עפרונות קיבל כל תלמיד?`], s: `כל תלמיד קיבל $${k}$ עפרונות, ולכן $${k}n$ הוא מספר העפרונות שקיבלה כל הכיתה.` }; },
  floors: () => { const k = rnd(2, 6); return { p: `בבניין יש $n$ קומות, ובכל קומה $${k}$ דירות. מה מייצג הביטוי $${k}n$?`, ok: 'מספר הדירות בכל הבניין', no: ['מספר הדירות בקומה אחת', 'מספר הקומות בבניין', `מספר הקומות ועוד ${k}`], h: ['האות $n$ מייצגת את מספר הקומות.', `$${k}n$ הוא $${k}$ כפול מספר הקומות. וכמה דירות יש בכל קומה?`], s: `בכל קומה יש $${k}$ דירות, ולכן $${k}n$ הוא מספר הדירות בכל הבניין.` }; },
  age: () => { const k = rnd(3, 9), p = kid(), up = pick([true, false]); return { p: `${p.n} ${g(p, 'בן', 'בת')} $x$. מה מייצג הביטוי $x ${up ? '+' : '-'} ${k}$?`, ok: `הגיל ${g(p, 'שלו', 'שלה')} ${up ? 'בעוד' : 'לפני'} ${k} שנים`, no: [`הגיל ${g(p, 'שלו', 'שלה')} ${up ? 'לפני' : 'בעוד'} ${k} שנים`, `פי ${k} מהגיל ${g(p, 'שלו', 'שלה')} היום`, `הגיל ${g(p, 'שלו', 'שלה')} היום`], h: [`האות $x$ מייצגת את הגיל ${g(p, 'שלו', 'שלה')} היום.`, up ? `מוסיפים $${k}$ לגיל של היום. מתי זה יהיה הגיל?` : `מורידים $${k}$ מהגיל של היום. מתי זה היה הגיל?`], s: up ? `מוסיפים $${k}$ לגיל של היום, וזה הגיל ${g(p, 'שלו', 'שלה')} בעוד $${k}$ שנים.` : `מורידים $${k}$ מהגיל של היום, וזה הגיל ${g(p, 'שלו', 'שלה')} לפני $${k}$ שנים.` }; },
  book: () => { const p = kid(); return { p: `ל${p.n} יש $100$ ₪, וספר אחד עולה $b$ ₪. מה מייצג הביטוי $100 - b$?`, ok: 'הכסף שיישאר אחרי שקונים ספר אחד', no: ['המחיר של ספר אחד', 'המחיר של 100 ספרים', 'הכסף שיש לפני הקנייה'], h: ['האות $b$ מייצגת את המחיר של ספר אחד.', 'מתחילים ב־$100$ ₪, ומורידים את המחיר של ספר אחד.'], s: 'מתחילים ב־$100$ ₪, ומורידים את המחיר של ספר אחד. מה שיוצא הוא הכסף שנשאר.' }; },
};
const INTERPRET2 = {
  pens: () => { const [a, w] = pick([[2, 'שני'], [3, 'שלושה'], [4, 'ארבעה']]); return { p: `עיפרון עולה $a$ ₪, ומחק עולה $b$ ₪. מה מייצג הביטוי $${a}a + b$?`, ok: `המחיר של ${w} עפרונות ומחק אחד`, no: [`המחיר של עיפרון אחד ו${w === 'שני' ? 'שני' : w} מחקים`, `המחיר של ${w} עפרונות ו${w} מחקים`, `המחיר של ${a + 1} עפרונות`], h: [`$${a}a$ הוא $${a}$ כפול המחיר של עיפרון אחד.`, 'ולפני $b$ אין מספר. כמה מחקים קונים?'], s: `$${a}a$ הוא המחיר של ${w} עפרונות. לפני $b$ אין מספר, ולכן זה המחיר של מחק אחד.` }; },
  pool: () => ({ p: 'כרטיס לבריכה עולה $a$ ₪ למבוגר ו־$b$ ₪ לילד. מה מייצג הביטוי $2a + 3b$?', ok: 'המחיר לשני מבוגרים ושלושה ילדים', no: ['המחיר לשלושה מבוגרים ושני ילדים', 'המחיר למבוגר אחד וילד אחד', 'מספר האנשים שנכנסו לבריכה'], h: ['$2a$ הוא $2$ כפול המחיר למבוגר.', '$3b$ הוא $3$ כפול המחיר לילד.'], s: '$2a$ הוא המחיר לשני מבוגרים, ו־$3b$ הוא המחיר לשלושה ילדים.' }),
  diff: () => ({ p: 'בכיתה יש $a$ בנות ו־$b$ בנים. מה מייצג הביטוי $a - b$?', ok: 'בכמה יש יותר בנות מבנים', no: ['כמה ילדים יש בכיתה', 'פי כמה יש יותר בנות מבנים', 'כמה בנות יש בכיתה'], h: ['$a$ הוא מספר הבנות, ו־$b$ הוא מספר הבנים.', 'חיסור של שני מספרים אומר בכמה אחד מהם גדול מהשני.'], s: 'מורידים את מספר הבנים ממספר הבנות. כך יודעים בכמה יש יותר בנות.' }),
  sum: () => ({ p: 'בכיתה יש $a$ בנות ו־$b$ בנים. מה מייצג הביטוי $a + b$?', ok: 'כמה ילדים יש בכיתה', no: ['בכמה יש יותר בנות מבנים', 'פי כמה יש יותר בנות מבנים', 'כמה בנות יש בכיתה'], h: ['$a$ הוא מספר הבנות, ו־$b$ הוא מספר הבנים.', 'מה מקבלים כשמחברים את שניהם?'], s: 'מחברים את הבנות ואת הבנים, ומקבלים את כל הילדים שבכיתה.' }),
};
function interpretQ(s) {
  return choT({ prompt: s.p, ...choose([s.ok], s.no.map(x => [x])), check: { text: s.ok }, hints: s.h, solution: [{ t: s.h[0] }, { t: s.s }] });
}
function variable(level, ctx = {}) {
  const t = kind(ctx, `v${level}`, [['mean', 'repeat', 'count', 'val', 'count'], ['plus', 'interpret', 'table', 'share', 'one', 'sumVal'], ['two', 'interpret2', 'back', 'sumVal2', 'story']][level - 1]);
  if (t === 'mean') {
    const op = kind(ctx, 'v1m', Object.keys(MEAN)), k = rnd(2, 9), M = MEAN[op];
    return choT({
      prompt: `האות $x$ מייצגת מספר. מה עושים למספר הזה בביטוי $${M.e(k)}$?`,
      ...choose([M.t(k)], Object.keys(MEAN).filter(o => o !== op).map(o => [MEAN[o].t(k)])), check: { text: M.t(k) },
      hints: [...M.h, `נסו עם מספר. אם $x$ הוא $${op === 'div' ? 5 * k : 10}$, אז הביטוי הוא:\n$${{ mul: `${k} * 10`, add: `10 + ${k}`, sub: `10 - ${k}`, div: `${5 * k} : ${k}` }[op]}$`],
      solution: M.s(k),
    });
  }
  if (t === 'repeat') {
    const n = rnd(3, 6), e = Array(n).fill('x').join(' + ');
    return shortq({
      prompt: `כתבו בקיצור, בעזרת כפל:\n$${e}$`, visual: tiles(Array(n).fill({ x: 1 })), answer: lin(n), check: { same: e }, expr: { tip: 'כתבו אותו בעזרת כפל ובדקו שוב.' },
      known: [{ v: lin(1, n), msg: `x + ${n} פירושו להוסיף ${n}. כאן x חוזר ${n} פעמים, וזה כפל.` }],
      hints: ['ספרו כמה פעמים מופיע $x$.', `$x$ מופיע $${n}$ פעמים, כלומר $${n}$ כפול $x$. את סימן הכפל לא כותבים.`],
      solution: [{ t: `$x$ מופיע $${n}$ פעמים, כלומר $${n}$ כפול $x$. את סימן הכפל לא כותבים:` }, { m: `${n} * x = ${n}x` }],
    });
  }
  if (t === 'count') return countQ(ctx);
  if (t === 'val') {
    const a = rnd(2, 9), x = rnd(2, 9);
    return num({
      prompt: `כמה שווה הביטוי $${a}x$ כאשר $x = ${x}$?`, answer: a * x, check: { val: `${a} * ${x}` },
      known: [{ v: 10 * a + x, msg: glued(a, x) }, { v: a + x, msg: `בין ${a} ל־x יש סימן כפל, ולא פלוס.` }],
      hints: [`בין $${a}$ ל־$x$ יש סימן כפל שלא כותבים.`, `כותבים $${x}$ במקום $x$:\n$${a} * ${x}$`],
      solution: [{ t: `כותבים $${x}$ במקום $x$, ולא שוכחים את סימן הכפל:` }, { m: `${a} * ${x} = ${a * x}` }],
    });
  }
  if (t === 'plus') {
    const n = rnd(2, 4), b = rnd(2, 9), xs = Array(n).fill('x').join(' + '), e = pick([true, false]) ? `${xs} + ${b}` : `${b} + ${xs}`;
    return shortq({
      prompt: `כתבו בקיצור:\n$${e}$`, answer: lin(n, b), check: { same: e }, expr: { tip: 'כתבו את האיקסים בעזרת כפל ובדקו שוב.' },
      known: [{ v: lin(n + b), msg: `המספר ${b} הוא לא עוד ${b} פעמים x. הוא נשאר לבד.` }, { v: lin(1, n + b), msg: `x חוזר ${timesT(n)}, וזה כפל.` }, { v: lin(1, b), msg: `x מופיע ${timesT(n)}, ולא פעם אחת.` }],
      hints: ['ספרו כמה פעמים מופיע $x$, וכתבו את זה בעזרת כפל.', `$x$ מופיע ${times(n)}, כלומר $${n}x$. המספר $${b}$ נשאר לבד.`],
      solution: [{ t: `$x$ מופיע ${times(n)}, כלומר $${n}x$. המספר $${b}$ נשאר לבד:` }, { m: str(n, b) }],
    });
  }
  if (t === 'interpret') return interpretQ(INTERPRET[kind(ctx, 'v2i', Object.keys(INTERPRET))]());
  if (t === 'interpret2') return interpretQ(INTERPRET2[kind(ctx, 'v3i', Object.keys(INTERPRET2))]());
  if (t === 'table') {
    const mul = pick([true, false]), k = rnd(3, 9), xs = pick([[2, 3, 5, 10], [1, 2, 4, 10], [2, 4, 5, 7]]), f = x => (mul ? k * x : x + k), x0 = xs[0];
    return shortq({
      prompt: 'לכל מספר שבשורה הראשונה עושים את אותה פעולה, והתוצאה כתובה מתחתיו. איזה ביטוי מתאים לשורה השנייה?',
      visual: table([['x', ...xs], ['התוצאה', ...xs.map(f)]]), answer: mul ? lin(k) : lin(1, k), check: { table: xs.map(x => [x, f(x)]) },
      known: [{ v: mul ? lin(1, f(x0) - x0) : lin(1, -k), msg: 'הביטוי הזה לא מתאים לכל העמודות. בדקו אותו גם בעמודה השנייה.' }, ...(f(x0) % x0 === 0 ? [{ v: lin(f(x0) / x0), msg: 'הביטוי הזה מתאים רק לעמודה הראשונה. בדקו גם עמודה אחרת.' }] : [])],
      hints: [`איך מגיעים מ־$${x0}$ ל־$${f(x0)}$? חשבו גם על כפל וגם על חיבור.`, `בדקו בעוד עמודה: מ־$${xs[1]}$ מגיעים ל־$${f(xs[1])}$. ${mul ? 'כאן כופלים.' : 'כאן מוסיפים את אותו מספר.'}`],
      solution: [{ t: `בכל עמודה ${mul ? `כופלים ב־$${k}$` : `מוסיפים $${k}$`}. למשל:` }, { m: mul ? `${k} * ${xs[1]} = ${f(xs[1])}` : `${xs[1]} + ${k} = ${f(xs[1])}` }, { t: 'ולכן הביטוי הוא:' }, { m: mul ? `${k}x` : `x + ${k}` }],
    });
  }
  if (t === 'share') {
    const k = rnd(3, 6), w = pick(['סוכריות', 'קלפים', 'מדבקות', 'עוגיות']);
    return cho({
      prompt: `מחלקים $x$ ${w} שווה בשווה ל־$${k}$ ילדים. כמה ${w} מקבל כל ילד?`, ...choose([`{x/${k}}`], [[`${k}x`], [`x - ${k}`], [`{${k}/x}`]]), check: { same: `{x/${k}}` },
      hints: [`נסו עם מספר. אם היו $${10 * k}$ ${w}, היינו מחשבים:\n$${10 * k} : ${k}$`, 'חילוק כותבים בעזרת קו של שבר: מה שמחלקים נמצא למעלה.'],
      solution: [{ t: `מחלקים את $x$ ב־$${k}$. חילוק כותבים כך:` }, { m: `x : ${k} = {x/${k}}` }],
    });
  }
  if (t === 'one') {
    const v = pick(['x', 'n', 'a']);
    return cho({
      prompt: `איזה ביטוי שווה תמיד ל־$${v}$, לא משנה איזה מספר הוא $${v}$?`, ...choose([`1 * ${v}`], [[`${v} + 1`], [`${v} - 1`], [`0 * ${v}`]]), check: { same: v },
      hints: [`נסו עם מספר. למשל, כתבו $7$ במקום $${v}$ בכל אחד מהביטויים.`, 'כשכופלים מספר ב־$1$, הוא לא משתנה.'],
      solution: [{ t: `כשכופלים מספר ב־$1$, הוא לא משתנה. לכן $${v}$ לבד הוא כמו:` }, { m: `1 * ${v}` }],
    });
  }
  if (t === 'sumVal' || t === 'sumVal2') {
    const n = rnd(3, 4), x = rnd(3, 9), b = t === 'sumVal2' ? rnd(2, 9) : 0, xs = Array(n).fill('x').join(' + '), e = b ? `${xs} + ${b}` : xs, S = n * x + b;
    return num({
      prompt: `כמה שווה הביטוי $${e}$ כאשר $x = ${x}$?`, answer: S, check: { val: e.replace(/x/g, `${x}`) },
      known: b
        ? [{ v: x + b, msg: `x מופיע ${n} פעמים, ולא פעם אחת.` }, { v: (n + b) * x, msg: `המספר ${b} הוא לא עוד ${b} פעמים x. מוסיפים אותו פעם אחת.` }, { v: n * x, msg: `כמעט! לא לשכוח להוסיף גם את ${b}.` }]
        : [{ v: n + x, msg: `x מופיע ${n} פעמים, ולכן כופלים ב־${n}.` }, { v: x, msg: `x מופיע ${n} פעמים, ולא פעם אחת.` }],
      hints: [`כל $x$ בביטוי הוא אותו מספר, $${x}$.`, `$x$ מופיע $${n}$ פעמים:\n$${n} * ${x}${b ? ` + ${b}` : ''}$`],
      solution: [{ t: `$x$ מופיע $${n}$ פעמים, ובכל פעם הוא $${x}$:` }, { m: `${n} * ${x} = ${n * x}` }, ...(b ? [{ t: `ומוסיפים $${b}$:` }, { m: `${n * x} + ${b} = ${S}` }] : [])],
    });
  }
  if (t === 'two') {
    const a = rnd(2, 4), b = other(a, 2, 4), l = [...Array(a).fill('a'), ...Array(b).fill('b')], e = (pick([true, false]) ? l : shuffle(l)).join(' + ');
    return shortq({
      prompt: `כתבו בקיצור:\n$${e}$`, answer: new Poly({ a, b }), check: { same: e }, expr: { vars: ['a', 'b'], tip: 'כתבו אותו בעזרת כפל ובדקו שוב.' },
      known: [{ v: new Poly({ ab: a + b }), msg: 'לכל אות יש מספר משלה, ולכן סופרים כל אות לחוד.' }, { v: new Poly({ a: b, b: a }), msg: 'החלפתם בין האותיות. ספרו שוב כמה פעמים מופיעה כל אות.' }, { v: lin(a + b, 0, 'a'), msg: 'לכל אות יש מספר משלה, ולכן סופרים כל אות לחוד.' }],
      hints: ['לכל אות יש מספר משלה, ולכן סופרים כל אות לחוד.', `$a$ מופיע ${times(a)}, כלומר $${a}a$. עכשיו ספרו כמה פעמים מופיע $b$.`],
      solution: [{ t: `$a$ מופיע ${times(a)}, ו־$b$ מופיע ${times(b)}:` }, { m: `${a}a + ${b}b` }],
    });
  }
  if (t === 'back') {
    const a = rnd(3, 9), x = rnd(3, 9);
    return num({
      prompt: `הביטוי $${a}x$ שווה עכשיו ל־$${a * x}$. איזה מספר הוא $x$?`, answer: x, check: { val: `${a * x} / ${a}` },
      known: [{ v: a * x - a, msg: `${a}x הוא ${a} כפול x, ולכן לא מחסרים. ${a} כפול איזה מספר זה ${a * x}?` }],
      hints: [`$${a}x$ הוא $${a}$ כפול $x$.`, `$${a}$ כפול איזה מספר זה $${a * x}$?`],
      solution: [{ t: `$${a}$ כפול איזה מספר זה $${a * x}$? אפשר לחלק:` }, { m: `${a * x} : ${a} = ${x}` }],
    });
  }
  // story: כפל ועוד מספר בודד
  const k = rnd(3, 8), b = rnd(2, 9), p = kid();
  const s = pick([
    { p: `בכל חבילה יש $x$ מדבקות. ל${p.n} יש $${k}$ חבילות מלאות ועוד $${b}$ מדבקות. כמה מדבקות יש ${g(p, 'לו', 'לה')} בסך הכול?`, at: 'אם בכל חבילה היו $10$ מדבקות', w: `ב־$${k}$ החבילות יש $${k}x$ מדבקות. מוסיפים עוד $${b}$:`, no: `${b} המדבקות הנוספות הן מדבקות בודדות, ולא עוד ${b} חבילות.` },
    { p: `באולם יש $${k}$ שורות מלאות עם $x$ כיסאות בכל שורה, ובצד עומדים עוד $${b}$ כיסאות. כמה כיסאות יש באולם?`, at: 'אם בכל שורה היו $10$ כיסאות', w: `ב־$${k}$ השורות יש $${k}x$ כיסאות. מוסיפים עוד $${b}$:`, no: `${b} הכיסאות שבצד הם כיסאות בודדים, ולא עוד ${b} שורות.` },
  ]);
  return shortq({
    prompt: s.p, answer: lin(k, b), check: { poly: `${k} * x + ${b}` },
    known: [{ v: lin(k + b), msg: s.no }, { v: lin(1, k + b), msg: `זה כפל: x חוזר ${k} פעמים.` }, { v: lin(b, k), msg: 'החלפתם בין המספרים. מה חוזר שוב ושוב, ומה מוסיפים פעם אחת?' }, { v: lin(k), msg: `כמעט! לא לשכוח את ה־${b} הנוספים.` }],
    hints: [`נסו קודם עם מספר. ${s.at}, היינו מחשבים:\n$${k} * 10 + ${b}$`, 'עכשיו כותבים $x$ במקום $10$, ומשמיטים את סימן הכפל.'],
    solution: [{ t: s.w }, { m: str(k, b) }],
  });
}

/* ======================================================================
   2 · מציבים מספר במקום האות
   ====================================================================== */
const FORMULA = {
  taxi: () => { const x = rnd(3, 12); return { p: `המחיר של נסיעה במונית, בשקלים, הוא $4x + 12$. האות $x$ מייצגת את מספר הקילומטרים. כמה עולה נסיעה של $${x}$ קילומטרים?`, a: 4, b: 12, x }; },
  candle: () => { const x = rnd(2, 8); return { p: `הגובה של נר דולק, בסנטימטרים, הוא $20 - 2t$. האות $t$ מייצגת את מספר השעות שהנר דולק. מה הגובה שלו אחרי $${x}$ שעות?`, a: -2, b: 20, x, v: 't' }; },
  party: () => { const x = rnd(8, 20); return { p: `המחיר של מסיבת יום הולדת, בשקלים, הוא $30n + 200$. האות $n$ מייצגת את מספר הילדים. כמה עולה מסיבה של $${x}$ ילדים?`, a: 30, b: 200, x, v: 'n' }; },
};
const SUBST = [['axb', 'ax_b', 'b_ax', 'div'], ['paren', 'b_minus', 'fracPlus', 'fracAll', 'twice', 'formula'], ['two', 'paren2', 'compare', 'which', 'rect', 'two']];
// התשובה אף פעם לא זהה למספר שמציבים. אחרת גם מי שרק מעתיק אותו עונה נכון
function notCopied(build) {
  let ex; do ex = build(); while (ex.answer && [...ex.prompt.matchAll(/\$[a-z] = (-?\d+)\$/g)].some(m => +m[1] === ex.answer.valueOf()));
  return ex;
}
const subst = (level, ctx = {}) => { const t = kind(ctx, `s${level}`, SUBST[level - 1]); return notCopied(() => substOf(t, ctx)); };
function substOf(t, ctx) {
  const put = (x, v = 'x') => `כותבים $${x}$ במקום $${v}$`;
  if (t === 'axb' || t === 'b_ax') {
    const a = rnd(2, 6), x = rnd(2, 9), b = rnd(2, 12), m = a * x, r = m + b, rev = t === 'b_ax', e = rev ? `${b} + ${a}x` : `${a}x + ${b}`, s = rev ? `${b} + ${a} * ${x}` : `${a} * ${x} + ${b}`;
    return num({
      prompt: `חשבו את הביטוי $${e}$ כאשר $x = ${x}$.`, answer: r, check: { val: s },
      known: [{ v: m, msg: `כמעט! לא לשכוח להוסיף גם את ${b}.` }, { v: 10 * a + x + b, msg: glued(a, x) }, { v: rev ? (b + a) * x : a * (x + b), msg: 'קודם כופלים, ורק אחר כך מחברים.' }, { v: a + x + b, msg: `בין ${a} ל־x יש סימן כפל, ולא פלוס.` }],
      hints: [`${put(x)}. בין $${a}$ ל־$x$ יש כפל:\n$${s}$`, `קודם הכפל:\n$${a} * ${x} = ${m}$`],
      solution: [{ t: `${put(x)}:` }, { m: s }, { t: 'קודם כפל, ואחר כך חיבור:' }, { m: `${rev ? `${b} + ${m}` : `${m} + ${b}`} = ${r}` }],
    });
  }
  if (t === 'ax_b') {
    const a = rnd(3, 7), x = rnd(3, 9), m = a * x, b = rnd(2, Math.min(12, m - 1)), r = m - b;
    return num({
      prompt: `חשבו את הביטוי $${a}x - ${b}$ כאשר $x = ${x}$.`, answer: r, check: { val: `${a} * ${x} - ${b}` },
      known: [{ v: m, msg: `כמעט! לא לשכוח להוריד ${b}.` }, { v: 10 * a + x - b, msg: glued(a, x) }, { v: m + b, msg: `בסוף מורידים ${b}, ולא מוסיפים.` }, ...(x > b ? [{ v: a * (x - b), msg: 'קודם כופלים, ורק אחר כך מחסרים.' }] : [])],
      hints: [`${put(x)}. בין $${a}$ ל־$x$ יש כפל:\n$${a} * ${x} - ${b}$`, `קודם הכפל:\n$${a} * ${x} = ${m}$`],
      solution: [{ t: `${put(x)}:` }, { m: `${a} * ${x} - ${b}` }, { t: 'קודם כפל, ואחר כך חיסור:' }, { m: `${m} - ${b} = ${r}` }],
    });
  }
  if (t === 'div') {
    const a = rnd(2, 6), r = rnd(2, 9), x = a * r;
    return num({
      prompt: `חשבו את הביטוי $\{x/${a}\}$ כאשר $x = ${x}$.`, answer: r, check: { val: `${x} / ${a}` },
      known: [{ v: x - a, msg: 'קו של שבר הוא חילוק, ולא חיסור.' }, { v: x * a, msg: 'קו של שבר הוא חילוק, ולא כפל.' }],
      hints: ['קו של שבר הוא סימן של חילוק.', `${put(x)}:\n$${x} : ${a}$`],
      solution: [{ t: `${put(x)}. קו של שבר הוא חילוק:` }, { m: `{${x}/${a}} = ${x} : ${a} = ${r}` }],
    });
  }
  if (t === 'paren') {
    const a = rnd(2, 5), x = rnd(2, 8), b = rnd(2, 7), r = a * (x + b);
    return num({
      prompt: `חשבו את הביטוי $${a}(x + ${b})$ כאשר $x = ${x}$.`, answer: r, check: { val: `${a} * (${x} + ${b})` },
      known: [{ v: a * x + b, msg: 'קודם מחשבים את מה שבתוך הסוגריים, ורק אחר כך כופלים.' }, { v: a + x + b, msg: `לפני הסוגריים יש סימן כפל שלא כותבים: ${a} כפול מה שבסוגריים.` }],
      hints: [`${put(x)}. גם לפני סוגריים יש כפל שלא כותבים:\n$${a} * (${x} + ${b})$`, `קודם מה שבתוך הסוגריים:\n$${x} + ${b} = ${x + b}$`],
      solution: [{ t: `${put(x)}:` }, { m: `${a} * (${x} + ${b})` }, { t: 'קודם מה שבתוך הסוגריים, ואחר כך כפל:' }, { m: `${a} * ${x + b} = ${r}` }],
    });
  }
  if (t === 'b_minus') {
    const a = rnd(2, 5), x = rnd(2, 6), m = a * x, b = m + rnd(2, 15), r = b - m;
    return num({
      prompt: `חשבו את הביטוי $${b} - ${a}x$ כאשר $x = ${x}$.`, answer: r, check: { val: `${b} - ${a} * ${x}` },
      known: [{ v: (b - a) * x, msg: 'קודם כופלים, ורק אחר כך מחסרים.' }, { v: b - a - x, msg: `בין ${a} ל־x יש סימן כפל, ולא פלוס.` }, ...(b > 10 * a + x ? [{ v: b - 10 * a - x, msg: glued(a, x) }] : [])],
      hints: [`${put(x)}:\n$${b} - ${a} * ${x}$`, `קודם הכפל:\n$${a} * ${x} = ${m}$`],
      solution: [{ t: `${put(x)}:` }, { m: `${b} - ${a} * ${x}` }, { t: 'קודם כפל, ואחר כך חיסור:' }, { m: `${b} - ${m} = ${r}` }],
    });
  }
  if (t === 'fracPlus') {
    const a = rnd(2, 5), q = rnd(2, 9), x = a * q, b = rnd(2, 9), r = q + b;
    return num({
      prompt: `חשבו את הביטוי $\{x/${a}\} + ${b}$ כאשר $x = ${x}$.`, answer: r, check: { val: `${x} / ${a} + ${b}` },
      known: [...((x + b) % a === 0 ? [{ v: (x + b) / a, msg: `רק x נמצא מעל קו השבר. את ${b} מוסיפים אחרי שמחלקים.` }] : []), { v: q, msg: `כמעט! לא לשכוח להוסיף ${b}.` }],
      hints: [`${put(x)}. קו של שבר הוא חילוק:\n$${x} : ${a} + ${b}$`, `קודם החילוק:\n$${x} : ${a} = ${q}$`],
      solution: [{ t: `${put(x)}:` }, { m: `{${x}/${a}} + ${b}` }, { t: 'קודם חילוק, ואחר כך חיבור:' }, { m: `${q} + ${b} = ${r}` }],
    });
  }
  if (t === 'fracAll') {
    const a = rnd(2, 5), r = rnd(3, 9), b = rnd(2, a * r - 2), x = a * r - b;
    return num({
      prompt: `חשבו את הביטוי $\{x + ${b}/${a}\}$ כאשר $x = ${x}$.`, answer: r, check: { val: `(${x} + ${b}) / ${a}` },
      known: [...(b % a === 0 ? [{ v: x + b / a, msg: `מחלקים ב־${a} את כל מה שמעל הקו, ולא רק את ${b}.` }] : []), ...(x % a === 0 ? [{ v: x / a + b, msg: `מחלקים ב־${a} את כל מה שמעל הקו, ולא רק את x.` }] : []), { v: x + b, msg: `כמעט! עכשיו מחלקים ב־${a}.` }],
      hints: [`${put(x)}. קודם מחשבים את כל מה שמעל הקו:\n$${x} + ${b} = ${x + b}$`, `קו של שבר הוא חילוק, ולכן עכשיו מחלקים ב־$${a}$.`],
      solution: [{ t: `${put(x)}, ומחשבים קודם את מה שמעל הקו:` }, { m: `{${x} + ${b}/${a}} = {${x + b}/${a}}` }, { t: 'ואז מחלקים:' }, { m: `${x + b} : ${a} = ${r}` }],
    });
  }
  if (t === 'twice') {
    const a = rnd(2, 5), x = rnd(3, 9), m = a * x, r = m + x;
    return num({
      prompt: `חשבו את הביטוי $${a}x + x$ כאשר $x = ${x}$.`, answer: r, check: { val: `${a} * ${x} + ${x}` },
      known: [{ v: m, msg: 'האות x מופיעה פעמיים. בסוף מוסיפים אותה עוד פעם.' }, { v: 10 * a + 2 * x, msg: glued(a, x) }, { v: m + 1, msg: `גם ה־x השני הוא ${x}, ולא 1.` }],
      hints: [`אותה אות היא אותו מספר בכל הביטוי. לכן כותבים $${x}$ בשני המקומות:\n$${a} * ${x} + ${x}$`, `קודם הכפל:\n$${a} * ${x} = ${m}$`],
      solution: [{ t: `אותה אות היא אותו מספר, ולכן כותבים $${x}$ בשני המקומות:` }, { m: `${a} * ${x} + ${x}` }, { t: 'קודם כפל, ואחר כך חיבור:' }, { m: `${m} + ${x} = ${r}` }],
    });
  }
  if (t === 'formula') {
    const f = FORMULA[kind(ctx, 's2f', Object.keys(FORMULA))](), { a, b, x } = f, v = f.v || 'x', up = a > 0, k = abs(a), m = k * x, r = b + a * x, s = up ? `${k} * ${x} + ${b}` : `${b} - ${k} * ${x}`;
    return num({
      prompt: f.p, answer: r, check: { val: s },
      known: [{ v: up ? k * (x + b) : (b - k) * x, msg: 'קודם כופלים, ורק אחר כך מחברים או מחסרים.' }, { v: m, msg: `כמעט! זה רק ${k} כפול ${x}. המשיכו לחשב.` }],
      hints: [`${put(x, v)}:\n$${s}$`, `קודם הכפל:\n$${k} * ${x} = ${m}$`],
      solution: [{ t: `${put(x, v)}:` }, { m: s }, { t: `קודם כפל, ואחר כך ${up ? 'חיבור' : 'חיסור'}:` }, { m: `${up ? `${m} + ${b}` : `${b} - ${m}`} = ${r}` }],
    });
  }
  if (t === 'two') {
    const p = rnd(2, 5), q = rnd(2, 5), a = rnd(2, 9), b = other(a, 2, 9), minusQ = p * a > q * b && pick([true, false]), op = minusQ ? '-' : '+', r = p * a + (minusQ ? -1 : 1) * q * b;
    return num({
      prompt: `חשבו את הביטוי $${p}a ${op} ${q}b$ כאשר:\n$a = ${a}$\n$b = ${b}$`, answer: r, check: { val: `${p} * ${a} ${op} ${q} * ${b}` },
      known: [{ v: p * b + (minusQ ? -1 : 1) * q * a, msg: `החלפתם בין האותיות. במקום a כותבים ${a}, ובמקום b כותבים ${b}.` }, { v: 10 * p + a + (minusQ ? -1 : 1) * (10 * q + b), msg: 'בין המספר לאות יש סימן כפל שלא כותבים.' }],
      hints: [`כל אות מתחלפת במספר שלה:\n$${p} * ${a} ${op} ${q} * ${b}$`, `קודם מחשבים את שני הכפלים:\n$${p} * ${a} = ${p * a}$\n$${q} * ${b} = ${q * b}$`],
      solution: [{ t: `כותבים $${a}$ במקום $a$, ו־$${b}$ במקום $b$:` }, { m: `${p} * ${a} ${op} ${q} * ${b}` }, { t: `קודם שני הכפלים, ואחר כך ${minusQ ? 'חיסור' : 'חיבור'}:` }, { m: `${p * a} ${op} ${q * b} = ${r}` }],
    });
  }
  if (t === 'paren2') {
    const a = rnd(2, 5), b = rnd(2, 6), d = rnd(2, 7), x = b + d, c = rnd(2, 12), r = a * d + c;
    return num({
      prompt: `חשבו את הביטוי $${a}(x - ${b}) + ${c}$ כאשר $x = ${x}$.`, answer: r, check: { val: `${a} * (${x} - ${b}) + ${c}` },
      known: [{ v: a * x - b + c, msg: 'קודם מחשבים את מה שבתוך הסוגריים.' }, { v: a * (d + c), msg: `את ${c} מוסיפים רק אחרי הכפל.` }, { v: a * d, msg: `כמעט! לא לשכוח להוסיף ${c}.` }],
      hints: [`${put(x)}:\n$${a} * (${x} - ${b}) + ${c}$`, `קודם סוגריים, אחר כך כפל, ובסוף חיבור. בסוגריים יוצא:\n$${x} - ${b} = ${d}$`],
      solution: [{ t: `${put(x)}:` }, { m: `${a} * (${x} - ${b}) + ${c}` }, { t: 'קודם מה שבתוך הסוגריים:' }, { m: `${a} * ${d} + ${c}` }, { t: 'אחר כך כפל, ובסוף חיבור:' }, { m: `${a * d} + ${c} = ${r}` }],
    });
  }
  if (t === 'compare') {
    let a, b, c, d, x, L, R;
    do { a = rnd(2, 4); c = rnd(5, 7); x = rnd(2, 6); b = rnd(1, 9); d = rnd(1, 9); L = a * x + b; R = c * x - d; } while (R < 1 || abs(L - R) > 6);
    const e1 = `${a}x + ${b}`, e2 = `${c}x - ${d}`, k = L > R ? 0 : L < R ? 1 : 2;
    return choT({
      prompt: `איזה ביטוי גדול יותר כאשר $x = ${x}$?`, ...fixed([`$${e1}$`, `$${e2}$`, 'הם שווים'], k), check: { cmp: [e1, e2, x] },
      hints: [`${put(x)} בשני הביטויים, ומחשבים כל אחד לחוד.`, `הביטוי הראשון:\n$${a} * ${x} + ${b} = ${L}$`],
      solution: [{ t: 'הביטוי הראשון:' }, { m: `${a} * ${x} + ${b} = ${L}` }, { t: 'הביטוי השני:' }, { m: `${c} * ${x} - ${d} = ${R}` }, { t: k === 2 ? 'התוצאות שוות, ולכן כאן הביטויים שווים.' : `${k ? 'הביטוי השני' : 'הביטוי הראשון'} גדול יותר.` }],
    });
  }
  if (t === 'which') {
    const a = rnd(2, 6), x = rnd(3, 9), b = rnd(2, 12), r = a * x + b, near = shuffle([x - 2, x - 1, x + 1, x + 2, x + 3]).slice(0, 3);
    return cho({
      prompt: `איזה מספר צריך להציב במקום $x$, כדי שהביטוי $${a}x + ${b}$ יהיה שווה ל־$${r}$?`,
      ...choose([`${x}`, x], near.map(v => [`${v}`, v])), check: { val: `(${r} - ${b}) / ${a}` },
      hints: ['נסו את המספרים אחד אחד: מציבים כל מספר בביטוי, ובודקים מה יוצא.', `למשל, אם מציבים $${near[0]}$, יוצא:\n$${a} * ${near[0]} + ${b} = ${a * near[0] + b}$`],
      solution: [{ t: `מציבים $${x}$ במקום $x$:` }, { m: `${a} * ${x} + ${b} = ${r}` }, { t: `זה בדיוק מה שחיפשנו, ולכן המספר הוא $${x}$.` }],
    });
  }
  // rect: היקף של מלבן
  const a = rnd(4, 12), b = other(a, 2, 11), r = 2 * (a + b);
  return num({
    prompt: `ההיקף של מלבן שהצלעות שלו הן $a$ ו־$b$ הוא $2(a + b)$. מה ההיקף כאשר:\n$a = ${a}$\n$b = ${b}$`, visual: figure(SHAPES.rect, ['a', 'b', 'a', 'b'], 'מלבן שהצלעות שלו הן a ו־b'),
    answer: r, check: { val: `2 * (${a} + ${b})` },
    known: [{ v: 2 * a + b, msg: 'כופלים ב־2 את כל מה שבתוך הסוגריים.' }, { v: a + b, msg: 'זה רק מה שבתוך הסוגריים. עכשיו כופלים ב־2.' }, { v: a * b, msg: 'זה השטח. השאלה היא על ההיקף, לפי הביטוי.' }],
    hints: [`כל אות מתחלפת במספר שלה:\n$2 * (${a} + ${b})$`, `קודם מה שבתוך הסוגריים:\n$${a} + ${b} = ${a + b}$`],
    solution: [{ t: `כותבים $${a}$ במקום $a$, ו־$${b}$ במקום $b$:` }, { m: `2 * (${a} + ${b})` }, { t: 'קודם מה שבתוך הסוגריים, ואחר כך כפל:' }, { m: `2 * ${a + b} = ${r}` }],
  });
}

/* ======================================================================
   3 · מציבים מספר שלילי
   ====================================================================== */
const SUBST_NEG = [['x_plus', 'x_minus', 'ax', 'b_plus'], ['axb', 'ax_b', 'b_minus', 'opp', 'b_ax'], ['b_ax', 'paren', 'two', 'negCoef', 'frac', 'two']];
const substNeg = (level, ctx = {}) => { const t = kind(ctx, `n${level}`, SUBST_NEG[level - 1]); return notCopied(() => substNegOf(t, level, ctx)); };
function substNegOf(t, level, ctx) {
  const q = o => num({ noMinus: false, ...o });
  const put = (x, v = 'x') => `כותבים $${x}$ במקום $${v}$, בתוך סוגריים`;
  const line = (from, by) => { const s = hopLine(from, by); return s ? [{ svg: s }] : []; };
  const FORGOT = x => `נראה ששכחתם את המינוס. המספר שמציבים הוא ${tx(x)}.`;
  if (t === 'x_plus' || t === 'b_plus') {
    const x = -rnd(2, 9), b = rnd(2, 9), r = x + b, rev = t === 'b_plus';
    return q({
      prompt: `חשבו את הביטוי $${rev ? `${b} + x` : `x + ${b}`}$ כאשר $x = ${x}$.`, answer: r, check: { val: `${x} + ${b}` },
      known: [{ v: b - x, msg: FORGOT(x) }, { v: -r, msg: 'המספר נכון, אבל הסימן לא. באיזה צד של האפס נמצאת התשובה?' }, { v: x - b, msg: `מוסיפים ${b}, ולכן זזים על ציר המספרים ימינה.` }],
      hints: rev ? [`${put(x)}:\n$${b} + (${x})$`, `לחבר מספר שלילי זה כמו לחסר:\n$${b} - ${-x}$`] : [`כותבים $${x}$ במקום $x$:\n$${x} + ${b}$`, `על ציר המספרים מתחילים ב־$${x}$, וזזים $${b}$ צעדים ימינה.`],
      solution: rev ? [{ t: `${put(x)}:` }, { m: `${b} + (${x}) = ${b} - ${-x} = ${r}` }, ...line(b, x)] : [{ t: `כותבים $${x}$ במקום $x$:` }, { m: `${x} + ${b} = ${r}` }, ...line(x, b)],
    });
  }
  if (t === 'x_minus') {
    const x = -rnd(2, 9), b = rnd(2, 9), r = x - b;
    return q({
      prompt: `חשבו את הביטוי $x - ${b}$ כאשר $x = ${x}$.`, answer: r, check: { val: `${x} - ${b}` },
      known: [{ v: x + b, msg: `מורידים ${b}, ולכן זזים על ציר המספרים שמאלה.` }, { v: -x - b, msg: FORGOT(x) }, { v: -r, msg: 'המספר נכון, אבל הסימן לא. מתחילים מתחת לאפס, ועוד יורדים.' }],
      hints: [`כותבים $${x}$ במקום $x$:\n$${x} - ${b}$`, `על ציר המספרים מתחילים ב־$${x}$, וזזים $${b}$ צעדים שמאלה.`],
      solution: [{ t: `כותבים $${x}$ במקום $x$:` }, { m: `${x} - ${b} = ${r}` }, ...line(x, -b)],
    });
  }
  if (t === 'ax') {
    const a = rnd(2, 9), x = -rnd(2, 9), r = a * x;
    return q({
      prompt: `חשבו את הביטוי $${a}x$ כאשר $x = ${x}$.`, answer: r, check: { val: `${a} * (${x})` },
      known: [{ v: -r, msg: 'חיובי כפול שלילי נותן תשובה שלילית.' }, { v: a + x, msg: `בין ${a} ל־x יש סימן כפל, ולא חיבור.` }],
      hints: [`${put(x)}:\n$${a} * (${x})$`, 'סימנים שונים, ולכן התשובה שלילית.'],
      solution: [{ t: `${put(x)}:` }, { m: `${a} * (${x}) = ${r}` }, { t: 'סימנים שונים, ולכן התשובה שלילית.' }],
    });
  }
  if (t === 'opp') {
    const x = -rnd(2, 12), b = pick([0, rnd(2, 9)]), r = -x + b;
    return q({
      prompt: `חשבו את הביטוי $${b ? `-x + ${b}` : '-x'}$ כאשר $x = ${x}$.`, answer: r, check: { val: `-(${x}) + ${b}` },
      known: [{ v: x + b, msg: `לפני x יש מינוס, ולכן צריך את המספר הנגדי ל־${tx(x)}.` }, ...(b ? [{ v: -x, msg: `כמעט! לא לשכוח להוסיף ${b}.` }] : [])],
      hints: [`${put(x)}. המינוס שהיה לפני $x$ נשאר:\n$-(${x})${b ? ` + ${b}` : ''}$`, `מינוס לפני סוגריים פירושו המספר הנגדי:\n$-(${x}) = ${-x}$`],
      solution: [{ t: `${put(x)}. המינוס שהיה לפני $x$ נשאר:` }, { m: `-(${x})${b ? ` + ${b}` : ''}` }, { t: `המספר הנגדי ל־$${x}$ הוא $${-x}$:` }, { m: b ? `${-x} + ${b} = ${r}` : `-(${x}) = ${r}` }],
    });
  }
  if (t === 'axb' || t === 'ax_b') {
    const up = t === 'axb', a = rnd(2, 5), x = -rnd(2, 6), m = a * x, b = up ? rnd(2, 15) : rnd(2, 9), r = up ? m + b : m - b;
    return q({
      prompt: `חשבו את הביטוי $${a}x ${up ? '+' : '-'} ${b}$ כאשר $x = ${x}$.`, answer: r, check: { val: `${a} * (${x}) ${up ? '+' : '-'} ${b}` },
      known: [{ v: up ? b - m : -m - b, msg: FORGOT(x) }, { v: up ? a * (x + b) : a * (x - b), msg: `קודם כופלים, ורק אחר כך ${up ? 'מחברים' : 'מחסרים'}.` }, { v: up ? m - b : m + b, msg: up ? `מוסיפים ${b}, ולכן זזים על ציר המספרים ימינה.` : `מורידים ${b}, ולכן זזים על ציר המספרים שמאלה.` }, { v: -r, msg: 'המספר נכון, אבל הסימן לא. באיזה צד של האפס נמצאת התשובה?' }],
      hints: [`${put(x)}:\n$${a} * (${x}) ${up ? '+' : '-'} ${b}$`, `קודם הכפל. חיובי כפול שלילי נותן תשובה שלילית:\n$${a} * (${x}) = ${m}$`],
      solution: [{ t: `${put(x)}:` }, { m: `${a} * (${x}) ${up ? '+' : '-'} ${b}` }, { t: `קודם כפל, ואחר כך ${up ? 'חיבור' : 'חיסור'}:` }, { m: `${m} ${up ? '+' : '-'} ${b} = ${r}` }, ...line(m, up ? b : -b)],
    });
  }
  if (t === 'b_minus') {
    const x = -rnd(2, 9), b = rnd(2, 9), r = b - x;
    return q({
      prompt: `חשבו את הביטוי $${b} - x$ כאשר $x = ${x}$.`, answer: r, check: { val: `${b} - (${x})` },
      known: [{ v: b + x, msg: 'מחסרים מספר שלילי, ושני המינוסים ביחד הם פלוס.' }, { v: -r, msg: 'המספר נכון, אבל הסימן לא. לחסר מספר שלילי זה כמו להוסיף.' }],
      hints: [`${put(x)}:\n$${b} - (${x})$`, `לחסר מספר שלילי זה כמו לחבר:\n$${b} + ${-x}$`],
      solution: [{ t: `${put(x)}:` }, { m: `${b} - (${x})` }, { t: 'לחסר מספר שלילי זה כמו לחבר:' }, { m: `${b} + ${-x} = ${r}` }],
    });
  }
  if (t === 'b_ax') {
    const minusA = level === 3, a = rnd(2, 5), x = -rnd(2, 5), b = rnd(2, 15), m = a * x, r = minusA ? b - m : b + m, op = minusA ? '-' : '+';
    return q({
      prompt: `חשבו את הביטוי $${b} ${op} ${a}x$ כאשר $x = ${x}$.`, answer: r, check: { val: `${b} ${op} ${a} * (${x})` },
      known: [{ v: minusA ? b + m : b - m, msg: minusA ? 'מחסרים מספר שלילי, ושני המינוסים ביחד הם פלוס.' : FORGOT(x) }, { v: (minusA ? b - a : b + a) * x, msg: `קודם כופלים, ורק אחר כך ${minusA ? 'מחסרים' : 'מחברים'}.` }],
      hints: [`${put(x)}:\n$${b} ${op} ${a} * (${x})$`, `קודם הכפל:\n$${a} * (${x}) = ${m}$`, ...(minusA ? [`עכשיו מחסרים מספר שלילי, וזה כמו לחבר:\n$${b} + ${-m}$`] : [])],
      solution: [{ t: `${put(x)}:` }, { m: `${b} ${op} ${a} * (${x})` }, { t: 'קודם כפל:' }, { m: `${b} ${op} (${m})` }, { t: minusA ? 'לחסר מספר שלילי זה כמו לחבר:' : 'לחבר מספר שלילי זה כמו לחסר:' }, { m: `${b} ${minusA ? '+' : '-'} ${-m} = ${r}` }],
    });
  }
  if (t === 'paren') {
    const a = rnd(2, 5), x = -rnd(3, 9), b = rnd(1, -x - 1), s = x + b, r = a * s;
    return q({
      prompt: `חשבו את הביטוי $${a}(x + ${b})$ כאשר $x = ${x}$.`, answer: r, check: { val: `${a} * (${x} + ${b})` },
      known: [{ v: a * x + b, msg: 'קודם מחשבים את מה שבתוך הסוגריים, ורק אחר כך כופלים.' }, { v: -r, msg: 'חיובי כפול שלילי נותן תשובה שלילית.' }, { v: a * (b - x), msg: FORGOT(x) }],
      hints: [`כותבים $${x}$ במקום $x$:\n$${a} * (${x} + ${b})$`, `קודם מה שבתוך הסוגריים:\n$${x} + ${b} = ${s}$`],
      solution: [{ t: `כותבים $${x}$ במקום $x$:` }, { m: `${a} * (${x} + ${b})` }, { t: 'קודם מה שבתוך הסוגריים, ואחר כך כפל:' }, { m: `${a} * (${s}) = ${r}` }],
    });
  }
  if (t === 'two') {
    const p = rnd(2, 4), form = kind(ctx, 'n3t', ['pab', 'amb', 'mpb']);
    let a, b, e, s, r, st, kn;
    if (form === 'pab') { a = -rnd(2, 6); b = rnd(2, 9); e = `${p}a + b`; s = `${p} * (${a}) + ${b}`; r = p * a + b; st = [{ t: 'קודם כפל, ואחר כך חיבור:' }, { m: `${p * a} + ${b} = ${r}` }]; kn = [{ v: -p * a + b, msg: FORGOT(a) }, { v: p * b + a, msg: 'החלפתם בין האותיות.' }]; }
    else if (form === 'amb') { a = -rnd(2, 9); b = -other(-a, 2, 9); e = 'a - b'; s = `${a} - (${b})`; r = a - b; st = [{ t: 'לחסר מספר שלילי זה כמו לחבר:' }, { m: `${a} + ${-b} = ${r}` }]; kn = [{ v: a + b, msg: 'מחסרים מספר שלילי, ושני המינוסים ביחד הם פלוס.' }, { v: b - a, msg: 'החלפתם בין האותיות.' }]; }
    else { a = rnd(2, 6); b = -rnd(2, 6); e = `a - ${p}b`; s = `${a} - ${p} * (${b})`; r = a - p * b; st = [{ t: 'קודם כפל:' }, { m: `${a} - (${p * b})` }, { t: 'לחסר מספר שלילי זה כמו לחבר:' }, { m: `${a} + ${-p * b} = ${r}` }]; kn = [{ v: a + p * b, msg: 'מחסרים מספר שלילי, ושני המינוסים ביחד הם פלוס.' }]; }
    return q({
      prompt: `חשבו את הביטוי $${e}$ כאשר:\n$a = ${a}$\n$b = ${b}$`, answer: r, check: { val: s }, known: kn,
      hints: [`כל אות מתחלפת במספר שלה, ומספר שלילי שבא אחרי סימן כותבים בסוגריים:\n$${s}$`, form === 'amb' ? 'לחסר מספר שלילי זה כמו לחבר.' : `קודם הכפל:\n$${form === 'pab' ? `${p} * (${a}) = ${p * a}` : `${p} * (${b}) = ${p * b}`}$`],
      solution: [{ t: `כותבים $${a}$ במקום $a$, ו־$${b}$ במקום $b$:` }, { m: s }, ...st],
    });
  }
  if (t === 'negCoef') {
    const a = rnd(2, 5), x = -rnd(2, 6), b = rnd(2, 9), m = -a * x, r = m + b;
    return q({
      prompt: `חשבו את הביטוי $-${a}x + ${b}$ כאשר $x = ${x}$.`, answer: r, check: { val: `-${a} * (${x}) + ${b}` },
      known: [{ v: -m + b, msg: 'שלילי כפול שלילי נותן תשובה חיובית.' }, { v: m - b, msg: `בסוף מוסיפים ${b}, ולא מורידים.` }],
      hints: [`${put(x)}:\n$-${a} * (${x}) + ${b}$`, `קודם הכפל. שלילי כפול שלילי נותן תשובה חיובית:\n$-${a} * (${x}) = ${m}$`],
      solution: [{ t: `${put(x)}:` }, { m: `-${a} * (${x}) + ${b}` }, { t: 'קודם כפל. שלילי כפול שלילי הוא חיובי:' }, { m: `${m} + ${b} = ${r}` }],
    });
  }
  // frac
  const a = rnd(2, 5), k = -rnd(2, 7), x = a * k, b = rnd(2, 8), r = k - b;
  return q({
    prompt: `חשבו את הביטוי $\{x/${a}\} - ${b}$ כאשר $x = ${x}$.`, answer: r, check: { val: `(${x}) / ${a} - ${b}` },
    known: [{ v: k + b, msg: `מורידים ${b}, ולכן זזים על ציר המספרים שמאלה.` }, { v: -k - b, msg: 'שלילי חלקי חיובי נותן תשובה שלילית.' }, { v: -r, msg: 'המספר נכון, אבל הסימן לא. באיזה צד של האפס נמצאת התשובה?' }],
    hints: [`כותבים $${x}$ במקום $x$. קו של שבר הוא חילוק:\n$${x} : ${a} - ${b}$`, `קודם החילוק. סימנים שונים, ולכן התוצאה שלילית:\n$${x} : ${a} = ${k}$`],
    solution: [{ t: `כותבים $${x}$ במקום $x$:` }, { m: `{${x}/${a}} - ${b}` }, { t: 'קודם חילוק, ואחר כך חיסור:' }, { m: `${k} - ${b} = ${r}` }, ...line(k, -b)],
  });
}

/* ======================================================================
   4 · ממילים לביטוי
   ====================================================================== */
const BY = (k, up) => `"${up ? 'גדול' : 'קטן'} ב־${k}" פירושו ${up ? 'להוסיף' : 'להוריד'} ${k}. "${up ? 'גדול' : 'קטן'} פי ${k}" פירושו ${up ? 'לכפול' : 'לחלק'} ב־${k}.`;
const PARTS = { 2: 'חצי מהמספר', 3: 'שליש מהמספר', 4: 'רבע מהמספר' };
// סיפור עם סכום קבוע, ועוד (או פחות) סכום שחוזר שוב ושוב: c + a·v
const STORY = {
  taxi: () => { const c = rnd(10, 15), a = rnd(3, 6); return { p: `בנסיעה במונית משלמים $${c}$ ₪ בהתחלה, ועוד $${a}$ ₪ על כל קילומטר. כמה עולה נסיעה של $x$ קילומטרים?`, c, a, at: 'בנסיעה של $10$ קילומטרים היינו מחשבים', each: `על $x$ קילומטרים משלמים $${a}x$ ₪`, add: `ועוד $${c}$ ₪ בהתחלה`, once: 'את המחיר שבהתחלה משלמים רק פעם אחת.' }; },
  savings: () => { const c = pick([20, 30, 40, 50, 60]), a = pick([5, 10, 15]), p = kid(); return { p: `בקופת החיסכון של ${p.n} יש $${c}$ ₪, ובכל שבוע ${g(p, 'הוא מוסיף', 'היא מוסיפה')} $${a}$ ₪. כמה כסף יהיה בקופה אחרי $n$ שבועות?`, c, a, v: 'n', at: 'אחרי $10$ שבועות היינו מחשבים', each: `ב־$n$ שבועות נוספים $${a}n$ ₪`, add: `ובהתחלה כבר היו $${c}$ ₪`, once: 'הכסף שהיה בהתחלה נספר רק פעם אחת.' }; },
  pool: () => { const c = pick([40, 50, 60]), a = rnd(6, 12); return { p: `כרטיס חבר בבריכה עולה $${c}$ ₪ לחודש, ועל כל כניסה משלמים עוד $${a}$ ₪. כמה משלמים בחודש שבו נכנסים $n$ פעמים?`, c, a, v: 'n', at: 'אם היו נכנסים $10$ פעמים, היינו מחשבים', each: `על $n$ כניסות משלמים $${a}n$ ₪`, add: `ועוד $${c}$ ₪ לכרטיס`, once: 'את כרטיס החבר משלמים רק פעם אחת בחודש.' }; },
  change: () => { const c = pick([100, 200]), a = rnd(4, 12), p = kid(); return { p: `${p.n} ${g(p, 'קונה', 'קונה')} $x$ מחברות ב־$${a}$ ₪ כל אחת, ${g(p, 'ומשלם', 'ומשלמת')} בשטר של $${c}$ ₪. כמה עודף ${g(p, 'הוא יקבל', 'היא תקבל')}?`, c, a: -a, at: 'אם היו קונים $5$ מחברות, היינו מחשבים', by: 5, each: `$x$ מחברות עולות $${a}x$ ₪`, add: `ואת זה מורידים מ־$${c}$ ₪`, once: '' }; },
  candle: () => { const c = pick([15, 20, 25, 30]), a = rnd(2, 3); return { p: `נר בגובה $${c}$ ס״מ מתקצר ב־$${a}$ ס״מ בכל שעה שהוא דולק. מה הגובה שלו, בסנטימטרים, אחרי $t$ שעות?`, c, a: -a, v: 't', at: 'אחרי $4$ שעות היינו מחשבים', by: 4, each: `ב־$t$ שעות הנר מתקצר ב־$${a}t$ ס״מ`, add: `ואת זה מורידים מ־$${c}$ ס״מ`, once: '' }; },
};
function words(level, ctx = {}) {
  const t = kind(ctx, `w${level}`, [
    ['more', 'less', 'times', 'sum', 'prod', 'part', 'age', 'reverse'],
    ['think', 'story', 'story', 'story', 'perim', 'cards'],
    ['thinkP', 'friends', 'three', 'frac', 'twoVars', 'next3', 'perim3'],
  ][level - 1]);
  if (t === 'more' || t === 'less') {
    const k = rnd(3, 12), up = t === 'more', a = lin(1, up ? k : -k);
    return exq({
      prompt: `כתבו ביטוי למספר ש${up ? 'גדול' : 'קטן'} ב־$${k}$ מ־$x$.`, answer: a, check: { poly: `x ${up ? '+' : '-'} ${k}` },
      known: [{ v: lin(k), msg: BY(k, up) }, { v: lin(1, up ? -k : k), msg: `המספר צריך להיות ${up ? 'גדול' : 'קטן'} יותר מ־x, ולכן ${up ? 'מוסיפים ולא מורידים' : 'מורידים ולא מוסיפים'}.` }, ...(up ? [] : [{ v: lin(-1, k), msg: `הסדר הפוך. מתחילים ב־x, ומורידים ממנו ${k}.` }])],
      hints: [`"${up ? 'גדול' : 'קטן'} ב־" פירושו ${up ? 'להוסיף' : 'להוריד'}. "${up ? 'גדול' : 'קטן'} פי" פירושו ${up ? 'לכפול' : 'לחלק'}.`, `מתחילים ב־$x$, ${up ? 'ומוסיפים לו' : 'ומורידים ממנו'} $${k}$.`],
      solution: [{ t: `מתחילים ב־$x$, ${up ? 'ומוסיפים לו' : 'ומורידים ממנו'} $${k}$:` }, { m: fmt(a) }],
    });
  }
  if (t === 'times' || t === 'prod' || t === 'sum') {
    const k = rnd(2, 9), mul = t !== 'sum', a = mul ? lin(k) : lin(1, k);
    return exq({
      prompt: t === 'times' ? `כתבו ביטוי למספר שגדול פי $${k}$ מ־$x$.` : `כתבו ביטוי ל${mul ? 'מכפלה' : 'סכום'} של $x$ ו־$${k}$.`, answer: a, check: { poly: mul ? `${k} * x` : `x + ${k}` },
      known: [{ v: mul ? lin(1, k) : lin(k), msg: t === 'times' ? BY(k, true) : mul ? 'מכפלה היא תוצאה של כפל. תוצאה של חיבור נקראת סכום.' : 'סכום הוא תוצאה של חיבור. תוצאה של כפל נקראת מכפלה.' }],
      hints: [t === 'times' ? '"גדול פי" פירושו לכפול. "גדול ב־" פירושו להוסיף.' : mul ? 'מכפלה היא תוצאה של כפל.' : 'סכום הוא תוצאה של חיבור.', mul ? `כופלים את $x$ ב־$${k}$. את המספר כותבים לפני האות, בלי סימן כפל.` : `מחברים את $x$ ואת $${k}$.`],
      solution: [{ t: mul ? `כופלים את $x$ ב־$${k}$, ולא כותבים את סימן הכפל:` : `מחברים את $x$ ואת $${k}$:` }, { m: fmt(a) }],
    });
  }
  if (t === 'part') {
    const k = rnd(2, 6), w = PARTS[k] && pick([true, true, false]) ? `ל${PARTS[k]} $x$` : `למספר שקטן פי $${k}$ מ־$x$`;
    return cho({
      prompt: `איזה ביטוי מתאים ${w}?`, ...choose([`{x/${k}}`], [[`x - ${k}`], [`${k}x`], [`{${k}/x}`]]), check: { same: `{x/${k}}` },
      hints: [`כדי לקבל מספר קטן פי $${k}$, מחלקים ב־$${k}$.`, 'חילוק כותבים בעזרת קו של שבר: מה שמחלקים נמצא למעלה.'],
      solution: [{ t: `מחלקים את $x$ ב־$${k}$:` }, { m: `x : ${k} = {x/${k}}` }],
    });
  }
  if (t === 'age') {
    const p = kid(), s = kind(ctx, 'w1a', ['next', 'before', 'sister', 'parent']), k = s === 'parent' ? rnd(3, 5) : rnd(3, 9), me = `${p.n} ${g(p, 'בן', 'בת')} $x$. `;
    const S = {
      next: { p: `${me}${g(p, 'בן כמה הוא יהיה', 'בת כמה היא תהיה')} בעוד $${k}$ שנים?`, a: lin(1, k), h: `בעוד $${k}$ שנים ${g(p, 'הוא יהיה', 'היא תהיה')} ${g(p, 'גדול', 'גדולה')} יותר ב־$${k}$ מהיום.` },
      before: { p: `${me}${g(p, 'בן כמה הוא היה', 'בת כמה היא הייתה')} לפני $${k}$ שנים?`, a: lin(1, -k), h: `לפני $${k}$ שנים ${g(p, 'הוא היה', 'היא הייתה')} ${g(p, 'צעיר', 'צעירה')} יותר ב־$${k}$ מהיום.` },
      sister: { p: `${me}אחותו גדולה ממנו ב־$${k}$ שנים. בת כמה אחותו?`.replace(/אחותו/g, g(p, 'אחותו', 'אחותה')).replace('ממנו', g(p, 'ממנו', 'ממנה')), a: lin(1, k), h: `"גדולה ב־$${k}$ שנים" פירושו להוסיף $${k}$.` },
      parent: { p: `${me}אבא ${g(p, 'שלו מבוגר ממנו', 'שלה מבוגר ממנה')} פי $${k}$. בן כמה אבא ${g(p, 'שלו', 'שלה')}?`, a: lin(k), h: `"מבוגר פי $${k}$" פירושו לכפול ב־$${k}$.` },
    }[s], op = { next: `x + ${k}`, before: `x - ${k}`, sister: `x + ${k}`, parent: `${k} * x` }[s];
    return exq({
      prompt: S.p, answer: S.a, check: { poly: op },
      known: [
        { v: s === 'parent' ? lin(1, k) : lin(k), msg: s === 'parent' || s === 'sister' ? BY(k, true) : `בכל שנה הגיל משתנה ב־1, ולכן ${s === 'before' ? 'מורידים' : 'מוסיפים'} ${k} ולא כופלים.` },
        { v: lin(1, s === 'before' ? k : -k), msg: s === 'before' ? 'פעם הגיל היה קטן יותר, ולכן מורידים.' : `הגיל צריך להיות גדול יותר, ולכן ${s === 'parent' ? `כופלים ב־${k}` : 'מוסיפים'}.` },
        ...(s === 'before' ? [{ v: lin(-1, k), msg: `הסדר הפוך. מתחילים ב־x, ומורידים ממנו ${k}.` }] : [])],
      hints: [`נסו קודם עם מספר. מה הייתה התשובה אם ${p.n} ${g(p, 'היה בן', 'הייתה בת')} $12$?`, S.h],
      solution: [{ t: S.h }, { m: fmt(S.a) }],
    });
  }
  if (t === 'reverse') {
    const k = rnd(3, 9), L = [[`x + ${k}`, `מספר שגדול ב־${k} מ־$x$`, 'הסימן הוא פלוס, ולכן המספר גדול ב־'], [`x - ${k}`, `מספר שקטן ב־${k} מ־$x$`, 'הסימן הוא מינוס, ולכן המספר קטן ב־'], [`${k}x`, `מספר שגדול פי ${k} מ־$x$`, 'יש כאן כפל, ולכן המספר גדול פי '], [`{x/${k}}`, `מספר שקטן פי ${k} מ־$x$`, 'קו של שבר הוא חילוק, ולכן המספר קטן פי ']], i = kind(ctx, 'w1r', [0, 1, 2, 3]);
    return choT({
      prompt: `איזה תיאור במילים מתאים לביטוי $${L[i][0]}$?`, ...choose([L[i][1]], L.filter((_, j) => j !== i).map(o => [o[1]])), check: { text: L[i][1] },
      hints: ['איזו פעולה עושים כאן למספר $x$: חיבור, חיסור, כפל או חילוק?', '"ב־" מתאים לחיבור ולחיסור. "פי" מתאים לכפל ולחילוק.'],
      solution: [{ t: `${L[i][2]}$${k}$.` }],
    });
  }
  if (t === 'think') {
    const a = rnd(2, 9), b = rnd(2, 12), up = pick([true, false]), A = lin(a, up ? b : -b);
    return exq({
      prompt: `חושבים על מספר $x$, כופלים אותו ב־$${a}$, ואז ${up ? 'מוסיפים' : 'מורידים'} $${b}$. כתבו ביטוי לתוצאה.`, answer: A, check: { poly: `${a} * x ${up ? '+' : '-'} ${b}` }, expr: { parens: true },
      known: [{ v: lin(a, up ? a * b : -a * b), msg: `קודם כופלים את x, ורק אחר כך ${up ? 'מוסיפים' : 'מורידים'}. לכן לא צריך כאן סוגריים.` }, { v: lin(1, up ? a + b : a - b), msg: `כופלים ב־${a}, ולא מוסיפים ${a}.` }],
      hints: ['כתבו את הפעולות לפי הסדר. מה כתוב אחרי הכפל?', `אחרי הכפל יש $${a}x$. עכשיו ${up ? 'מוסיפים' : 'מורידים'} $${b}$.`],
      solution: [{ t: 'אחרי הכפל:' }, { m: `${a}x` }, { t: `ועכשיו ${up ? 'מוסיפים' : 'מורידים'} $${b}$:` }, { m: fmt(A) }],
    });
  }
  if (t === 'story') {
    const s = STORY[kind(ctx, 'w2s', Object.keys(STORY))](), { a, c } = s, v = s.v || 'x', up = a > 0, k = abs(a), by = s.by || 10, A = lin(a, c, v), e = up ? `${k}${v} + ${c}` : `${c} - ${k}${v}`;
    return exq({
      prompt: s.p, answer: A, answerText: e, check: { poly: `${c} + (${a}) * ${v}` }, expr: { vars: [v] },
      known: up
        ? [{ v: lin(c, a, v), msg: 'החלפתם בין המספרים. מה חוזר שוב ושוב, ומה יש רק פעם אחת?' }, { v: lin(a + c, 0, v), msg: s.once }, { v: lin(a, 0, v), msg: `כמעט! לא לשכוח להוסיף גם את ${c}.` }, { v: lin(1, a + c, v), msg: `זה כפל: ה־${k} חוזר שוב ושוב.` }]
        : [{ v: lin(k, -c, v), msg: `הסדר הפוך. מתחילים ב־${c}, ומורידים.` }, { v: lin(k, c, v), msg: `מתחילים ב־${c}, ואז נשאר פחות. לכן מורידים ולא מוסיפים.` }, { v: lin(c - k, 0, v), msg: `קודם כופלים ${k} ב־${v}, ורק אחר כך מורידים מ־${c}.` }, { v: lin(-1, c - k, v), msg: `זה כפל: ה־${k} חוזר שוב ושוב.` }],
      hints: [`נסו קודם עם מספר. ${s.at}:\n$${up ? `${k} * ${by} + ${c}` : `${c} - ${k} * ${by}`}$`, `עכשיו כותבים $${v}$ במקום $${by}$, ומשמיטים את סימן הכפל.`],
      solution: [{ t: `${s.each}, ${s.add}:` }, { m: e }],
    });
  }
  if (t === 'perim') {
    const k = rnd(3, 12), tri = pick([true, false]), A = tri ? lin(2, k) : lin(2, 2 * k), sides = tri ? ['x', k, 'x'] : ['x', k, 'x', k];
    return exq({
      prompt: `כתבו ביטוי להיקף של ה${tri ? 'משולש' : 'מלבן'}.`, visual: figure(tri ? SHAPES.tri : SHAPES.rect, sides, `${tri ? 'משולש' : 'מלבן'} שאורכי הצלעות שלו הם ${sides.join(', ')}`),
      answer: A, check: { poly: sides.join(' + ') }, expr: { parens: true },
      known: tri ? [{ v: lin(1, k), msg: 'יש שתי צלעות באורך x, וצריך לספור את שתיהן.' }, { v: lin(2 + k), msg: `הצלע השלישית היא המספר ${k}, ולא ${k} פעמים x.` }] : [{ v: lin(1, k), msg: 'זה רק חצי מההיקף. למלבן יש ארבע צלעות.' }, { v: lin(k), msg: 'זה השטח. היקף הוא הסכום של כל הצלעות.' }, { v: lin(2, k), msg: `יש גם שתי צלעות באורך ${k}, וצריך לספור את שתיהן.` }],
      hints: ['היקף הוא הסכום של כל הצלעות.', `מחברים את כל הצלעות:\n$${sides.join(' + ')}$`],
      solution: [{ t: 'מחברים את כל הצלעות:' }, { m: sides.join(' + ') }, { t: 'ובקיצור:' }, { m: fmt(A) }],
    });
  }
  if (t === 'cards') {
    const p = kid(); let q; do q = kid(); while (q.n === p.n);
    const a = rnd(2, 5), b = rnd(2, 9), up = pick([true, false]), A = lin(a, up ? b : -b);
    return exq({
      prompt: `ל${p.n} יש $x$ קלפים. ל${q.n} יש פי $${a}$ קלפים ${g(p, 'ממנו', 'ממנה')}, ${up ? 'ועוד' : 'פחות'} $${b}$. כמה קלפים יש ל${q.n}?`, answer: A, check: { poly: `${a} * x ${up ? '+' : '-'} ${b}` },
      known: [{ v: lin(1, up ? a + b : a - b), msg: `"פי ${a}" פירושו לכפול ב־${a}.` }, { v: lin(a, up ? -b : b), msg: `בדקו את הסימן: ${up ? 'מוסיפים' : 'מורידים'} ${b}.` }, { v: lin(a), msg: `כמעט! לא לשכוח את ה־${b}.` }],
      hints: [`"פי $${a}$" פירושו לכפול ב־$${a}$. כמה זה פי $${a}$ מ־$x$?`, `פי $${a}$ מ־$x$ זה $${a}x$. עכשיו ${up ? 'מוסיפים' : 'מורידים'} $${b}$.`],
      solution: [{ t: `פי $${a}$ מ־$x$ זה $${a}x$, ו${up ? 'מוסיפים' : 'מורידים'} $${b}$:` }, { m: fmt(A) }],
    });
  }
  if (t === 'thinkP') {
    const a = rnd(2, 6), b = rnd(2, 9), up = pick([true, true, false]), e = `${a}(x ${up ? '+' : '-'} ${b})`;
    return exq({
      prompt: `חושבים על מספר $x$, ${up ? 'מוסיפים לו' : 'מורידים ממנו'} $${b}$, ואת התוצאה כופלים ב־$${a}$. כתבו ביטוי למה שיוצא.`, answer: lin(a, up ? a * b : -a * b), answerText: e, check: { poly: `${a} * (x ${up ? '+' : '-'} ${b})` }, expr: { parens: true },
      known: [{ v: lin(a, up ? b : -b), msg: `כך כופלים רק את x. צריך לכפול ב־${a} את כל התוצאה, ולכן שמים אותה בסוגריים.` }],
      hints: ['כתבו את הפעולות לפי הסדר. מה כתוב לפני הכפל?', `לפני הכפל יש $x ${up ? '+' : '-'} ${b}$. כופלים את כל זה ב־$${a}$, ולכן צריך סוגריים.`],
      solution: [{ t: 'לפני הכפל:' }, { m: `x ${up ? '+' : '-'} ${b}` }, { t: `כופלים את כל התוצאה ב־$${a}$, ולכן שמים אותה בסוגריים:` }, { m: e }],
    });
  }
  if (t === 'friends') {
    const a = rnd(3, 6), b = pick([8, 10, 12, 15]), s = pick([
      { p: `כרטיס לסרט עולה $x$ ₪, ופופקורן עולה $${b}$ ₪. $${a}$ חברים קנו, כל אחד, כרטיס ופופקורן. כמה שילמו כולם ביחד?`, one: 'חבר אחד', many: 'חברים', no: `כך קונים רק פופקורן אחד. כל אחד מ־${a} החברים קנה גם פופקורן.` },
      { p: `כרטיס למוזאון עולה $x$ ₪, ומדריך קולי עולה $${b}$ ₪. $${a}$ מבקרים קנו, כל אחד, כרטיס ומדריך קולי. כמה שילמו כולם ביחד?`, one: 'מבקר אחד', many: 'מבקרים', no: `כך קונים רק מדריך קולי אחד. כל אחד מ־${a} המבקרים קנה גם מדריך.` },
    ]), e = `${a}(x + ${b})`;
    return exq({
      prompt: s.p, answer: lin(a, a * b), answerText: e, check: { poly: `${a} * (x + ${b})` }, expr: { parens: true },
      known: [{ v: lin(a, b), msg: s.no }, { v: lin(1, b), msg: `זה המחיר של ${s.one}. כמה שילמו כולם?` }, { v: lin(1, a * b), msg: 'גם הכרטיס נקנה כמה פעמים, ולא רק פעם אחת.' }],
      hints: [`כמה שילם ${s.one}?`, `${s.one} שילם $x + ${b}$. כופלים את כל זה ב־$${a}$, ולכן צריך סוגריים.`],
      solution: [{ t: `${s.one} שילם:` }, { m: `x + ${b}` }, { t: `$${a}$ ${s.many} שילמו פי $${a}$, ולכן שמים את כל המחיר הזה בסוגריים:` }, { m: e }],
    });
  }
  if (t === 'three') {
    const p = kid(); let q, r; do q = kid(); while (q.n === p.n); do r = kid(); while (r.n === p.n || r.n === q.n);
    const b = rnd(3, 9), a = rnd(2, 3), A = lin(2 + a, b), girls = p.f && q.f && r.f, each = girls ? 'לכל אחת מהשלוש' : 'לכל אחד מהשלושה';
    return exq({
      prompt: `ל${p.n} יש $x$ מדבקות. ל${q.n} יש $${b}$ מדבקות יותר מאשר ל${p.n}, ול${r.n} יש פי $${a}$ מדבקות מאשר ל${p.n}. כמה מדבקות יש ל${girls ? 'שלושתן' : 'שלושתם'} ביחד?`, answer: A, check: { poly: `x + (x + ${b}) + ${a} * x` }, expr: { parens: true },
      known: [{ v: lin(1 + a, b), msg: `לא לשכוח גם את המדבקות של ${p.n}.` }, { v: lin(a, b), msg: `כתבו כמה יש ${each}, ואז חברו את הכול. ל${q.n} יש ${tx(`x + ${b}`)}.` }],
      hints: [`כתבו כמה יש ${each}, ואחר כך חברו.`, `ל${q.n} יש $x + ${b}$, ול${r.n} יש $${a}x$. חברו את שניהם למדבקות של ${p.n}.`],
      solution: [{ t: `ל${p.n} יש $x$, ל${q.n} יש $x + ${b}$, ול${r.n} יש $${a}x$. ביחד:` }, { m: `x + x + ${b} + ${a}x` }, { t: 'ובקיצור:' }, { m: fmt(A) }],
    });
  }
  if (t === 'frac') {
    const k = rnd(2, 5), b = k * rnd(2, 4), e = `{x + ${b}/${k}}`;
    return cho({
      prompt: `חושבים על מספר $x$, מוסיפים לו $${b}$, ואת התוצאה מחלקים ב־$${k}$. איזה ביטוי מתאים?`, ...choose([e], [[`{x/${k}} + ${b}`], [`x + {${b}/${k}}`], [`${k}(x + ${b})`]]), check: { same: e },
      hints: [`מחלקים ב־$${k}$ את כל התוצאה, ולא רק חלק ממנה.`, 'כל מה שמחלקים צריך להיות מעל קו השבר.'],
      solution: [{ t: `לפני החילוק יש $x + ${b}$. מחלקים את כל זה ב־$${k}$, ולכן כל זה נמצא מעל קו השבר:` }, { m: e }],
    });
  }
  if (t === 'twoVars') {
    const a = rnd(2, 6), b = other(a, 2, 6), s = pick([['עיפרון', 'מחק', 'עפרונות', 'מחקים', 'עולה', 'עולים'], ['תפוח', 'בננה', 'תפוחים', 'בננות', 'עולה', 'עולים'], ['כדור', 'חבל', 'כדורים', 'חבלים', 'עולה', 'עולים']]);
    return exq({
      prompt: `${s[0]} ${s[4]} $a$ ₪, ו${s[1]} ${s[4]} $b$ ₪. כמה ${s[5]} ביחד $${a}$ ${s[2]} ו־$${b}$ ${s[3]}?`, answer: new Poly({ a, b }), check: { poly: `${a} * a + ${b} * b` }, expr: { vars: ['a', 'b'] },
      known: [{ v: new Poly({ a: b, b: a }), msg: `החלפתם. כמה ${s[2]} קונים, וכמה ${s[3]}?` }, { v: new Poly({ a: 1, b: 1, '': a + b }), msg: 'מספר הדברים שקונים כופל את המחיר.' }, { v: new Poly({ ab: a + b }), msg: 'המחירים שונים, ולכן מחשבים כל סוג לחוד ואז מחברים.' }, { v: new Poly({ ab: a * b }), msg: 'המחירים שונים, ולכן מחשבים כל סוג לחוד ואז מחברים.' }],
      hints: [`כמה ${s[5]} רק ה${s[2]}? וכמה רק ה${s[3]}?`, `ה${s[2]} ${s[5]} $${a}a$, וה${s[3]} ${s[5]} $${b}b$. עכשיו מחברים.`.replace('בננות עולים', 'בננות עולות')],
      solution: [{ t: `ה${s[2]} ${s[5]} $${a}a$, וה${s[3]} ${s[5]} $${b}b$. ביחד:`.replace('בננות עולים', 'בננות עולות') }, { m: `${a}a + ${b}b` }],
    });
  }
  if (t === 'next3') {
    const n = pick([2, 3]), w = n === 2 ? 'שני' : 'שלושה', ex = n === 2 ? '$7$ ו־$8$' : '$7$, $8$ ו־$9$', A = lin(n, (n * (n - 1)) / 2), l = ['x', '(x + 1)', '(x + 2)'].slice(0, n);
    return exq({
      prompt: `${w} מספרים עוקבים הם מספרים שבאים זה אחרי זה, כמו ${ex}. הקטן מביניהם הוא $x$. כתבו ביטוי לסכום של ${n === 2 ? 'שניהם' : 'שלושתם'}.`, answer: A, check: { poly: l.join(' + ') }, expr: { parens: true },
      known: [{ v: lin(n), msg: 'אלה לא אותם מספרים. כל מספר גדול ב־1 מהקודם.' }, { v: lin(1, 1), msg: `זה רק המספר השני. עכשיו מחברים את ${n === 2 ? 'שני' : 'שלושת'} המספרים.` }, ...(n === 3 ? [{ v: lin(3, 2), msg: 'המספר השני גדול מ־x ב־1, והשלישי גדול מ־x ב־2.' }] : [])],
      hints: [`אם המספר הקטן הוא $x$, המספר שבא אחריו הוא $x + 1$.${n === 3 ? ' ומה בא אחריו?' : ''}`, `מחברים את ${n === 2 ? 'שניהם' : 'שלושתם'}:\n$${l.join(' + ')}$`],
      solution: [{ t: `המספרים הם $x$, ${n === 2 ? 'ו־$x + 1$' : '$x + 1$ ו־$x + 2$'}. הסכום:`.replace('$x$, ו־', '$x$ ו־') }, { m: l.join(' + ') }, { t: 'ובקיצור:' }, { m: fmt(A) }],
    });
  }
  // perim3: צלע אחת ארוכה מהשנייה
  const b = rnd(2, 9), A = lin(4, 2 * b), top = `x + ${b}`;
  return exq({
    prompt: `אורך המלבן גדול ב־$${b}$ מהרוחב שלו. כתבו ביטוי להיקף של המלבן.`, visual: figure(SHAPES.rect, [top, 'x', top, 'x'], `מלבן שהצלעות שלו הן x ועוד ${b}, ו־x`), answer: A, check: { poly: `2 * (x + ${b}) + 2 * x` }, expr: { parens: true },
    known: [{ v: lin(2, b), msg: 'זה רק חצי מההיקף. למלבן יש ארבע צלעות.' }, { v: lin(4, b), msg: `יש שתי צלעות ארוכות, ובכל אחת מהן יש עוד ${b}.` }],
    hints: ['היקף הוא הסכום של כל ארבע הצלעות.', `מחברים את כל הצלעות:\n$${top} + x + ${top} + x$`],
    solution: [{ t: 'מחברים את כל הצלעות:' }, { m: `${top} + x + ${top} + x` }, { t: `יש כאן $4$ פעמים $x$, ופעמיים $${b}$:` }, { m: fmt(A) }],
  });
}

/* ======================================================================
   5 · מגלים חוקיות
   ====================================================================== */
function pattern(level, ctx = {}) {
  const t = kind(ctx, `p${level}`, [['next', 'step', 'use'], ['far', 'choice', 'means', 'table'], ['general', 'inverse', 'rule', 'general', 'hundred']][level - 1]);
  const type = kind(ctx, 'ptype', Object.keys(PATTERNS)), P = PATTERNS[type], { a, b, item } = P, f = n => a * n + b, big = ['long', 'two'].includes(type), show = [1, 2, 3];
  const vis = patternPic(type, show), hl = { svg: patternPic(type, show, { hl: true }) }, e = `${a}n + ${b}`;
  const START = `ועוד ${P.start}`, fem = item === 'נקודות', gn = (m, f) => (fem ? f : m); // "ועוד הגפרור שפותח את השורה"
  if (t === 'next') {
    const n = pick([4, 5]), r = f(n);
    return num({
      prompt: `${P.intro} כמה ${item} יהיו בצורה מספר $${n}$?`, visual: vis, answer: r, check: { val: `${a} * ${n} + ${b}` },
      known: [{ v: f(3), msg: `זה מספר ה${item} בצורה 3. השאלה היא על צורה ${n}.` }, { v: a * n, msg: `לא לשכוח את מה שיש כבר בהתחלה: ${P.start}.` }, ...(n === 5 ? [{ v: f(4), msg: `זה מספר ה${item} בצורה 4. השאלה היא על צורה 5.` }] : [])],
      hints: [`ספרו כמה ${item} יש בכל צורה. כמה ${gn('נוספים', 'נוספות')} בכל פעם?`, `בצורה $3$ יש $${f(3)}$ ${item}, ובכל צורה ${gn('נוספים', 'נוספות')} עוד $${a}$.`],
      solution: [{ t: `בצורות $1$, $2$ ו־$3$ יש $${f(1)}$, $${f(2)}$ ו־$${f(3)}$ ${item}. בכל פעם ${gn('נוספים', 'נוספות')} $${a}$:` }, ...(n === 5 ? [{ m: `${f(3)} + ${a} + ${a} = ${r}` }] : [{ m: `${f(3)} + ${a} = ${r}` }])],
    });
  }
  if (t === 'step') {
    return num({
      prompt: `${P.intro} כמה ${item} מוסיפים בכל פעם, כדי לעבור לצורה הבאה?`, visual: vis, answer: a, check: { val: `${f(2)} - ${f(1)}` },
      known: [{ v: f(1), msg: `זה מספר ה${item} בצורה 1. כמה מוסיפים כדי להגיע לצורה 2?` }, { v: f(2), msg: `זה מספר ה${item} בצורה 2. כמה מתוכם ${gn('חדשים', 'חדשות')}?` }],
      hints: [`ספרו כמה ${item} יש בצורה $1$, וכמה בצורה $2$.`, `ההפרש ביניהן הוא מה שהוספנו:\n$${f(2)} - ${f(1)}$`],
      solution: [{ t: `בצורה $1$ יש $${f(1)}$ ${item}, ובצורה $2$ יש $${f(2)}$. הוספנו:` }, { m: `${f(2)} - ${f(1)} = ${a}` }, hl],
    });
  }
  if (t === 'use') {
    const n = pick([6, 7, 8, 9, 10, 20]), r = f(n);
    return num({
      prompt: `${P.intro} מספר ה${item} בצורה מספר $n$ הוא $${e}$. כמה ${item} יש בצורה מספר $${n}$?`, visual: vis, answer: r, check: { val: `${a} * ${n} + ${b}` },
      known: [{ v: a * (n + b), msg: 'קודם כופלים, ורק אחר כך מחברים.' }, { v: a + n + b, msg: `בין ${a} ל־n יש סימן כפל, ולא פלוס.` }, { v: a * n, msg: `כמעט! לא לשכוח להוסיף ${b}.` }],
      hints: [`כותבים $${n}$ במקום $n$:\n$${a} * ${n} + ${b}$`, `קודם הכפל:\n$${a} * ${n} = ${a * n}$`],
      solution: [{ t: `כותבים $${n}$ במקום $n$:` }, { m: `${a} * ${n} + ${b} = ${r}` }],
    });
  }
  if (t === 'far' || t === 'hundred') {
    const n = t === 'far' ? pick([8, 9, 10]) : pick([50, 100]), r = f(n);
    return num({
      prompt: `${P.intro} כמה ${item} יהיו בצורה מספר $${n}$? (לא צריך לצייר את כולן)`, visual: vis, answer: r, check: { val: `${a} * ${n} + ${b}` },
      known: [{ v: a * n, msg: `לא לשכוח את מה שיש כבר בהתחלה: ${P.start}.` }, { v: f(1) * n, msg: `לא בכל צורה יש ${f(1)} ${item} ${gn('חדשים', 'חדשות')}. ספרו כמה מוסיפים בכל פעם.` }, { v: a * n + f(1), msg: `בצורה 1 יש כבר ${f(1)} ${item}, ולכן ספרתם חלק ${gn('מהם', 'מהן')} פעמיים. מה היה שם לפני הצורה הראשונה?` }, { v: a * (n - 1) + b, msg: `זה מספר ה${item} בצורה ${n - 1}.` }],
      hints: [`כמה ${item} מוסיפים בכל צורה? ומה יש כבר בהתחלה?`, `בכל צורה מוסיפים $${a}$ ${item}. בצורה מספר $${n}$ הוספנו $${n}$ פעמים, ${START}.`],
      solution: [hl, { t: `בכל צורה מוסיפים $${a}$ ${item}, ובצורה מספר $${n}$ הוספנו $${n}$ פעמים. ${START}:` }, { m: `${a} * ${n} + ${b} = ${r}` }],
    });
  }
  if (t === 'choice') {
    return cho({
      prompt: `${P.intro} איזה ביטוי מתאים למספר ה${item} בצורה מספר $n$?`, visual: vis,
      ...choose([e, lin(a, b, 'n')], shuffle([[`n + ${a}`, lin(1, a, 'n')], [`${a + b}n`, lin(a + b, 0, 'n')], [`${a}n`, lin(a, 0, 'n')], [`${a}n + ${a + b}`, lin(a, a + b, 'n')], [`${a}(n + ${b})`, lin(a, a * b, 'n')]])), check: { same: e },
      hints: ['הציבו $1$ במקום $n$, ובדקו אם יוצא המספר של צורה $1$. אחר כך בדקו גם את צורה $2$.', `בצורה $1$ יש $${f(1)}$ ${item}, ובצורה $2$ יש $${f(2)}$.`],
      solution: [hl, { t: `בכל צורה מוסיפים $${a}$ ${item}, ולכן יש $${a}n$. ${START}:` }, { m: e }],
    });
  }
  if (t === 'means') {
    const q = pick(['a', 'b', 'n']), twin = a === b; // ב־2n + 2 יש פעמיים 2, ולכן אומרים איזה מהם
    const T = { a: `כמה ${item} מוסיפים בכל צורה`, b: P.start, n: 'מספר הצורה' }, first = `כמה ${item} יש בצורה הראשונה`, all = `כמה ${item} יש בציור כולו`;
    return choT({
      prompt: `${P.intro} מספר ה${item} בצורה מספר $n$ הוא $${e}$. מה מייצג${q === 'n' ? 'ת האות $n$' : ` המספר $${q === 'a' ? a : b}$${!twin ? '' : q === 'a' ? ' שלפני $n$' : ' שאחרי הפלוס'}`} בביטוי?`, visual: vis,
      ...choose([T[q]], [...['a', 'b', 'n'].filter(k => k !== q).map(k => [T[k]]), [q === 'n' ? all : first]]), check: { text: T[q] },
      hints: [q === 'n' ? 'בצורה מספר $1$ מציבים $1$ במקום $n$, ובצורה מספר $2$ מציבים $2$.' : `הציבו $1$ במקום $n$. מה צריך לחבר כדי לקבל את מספר ה${item} בצורה $1$?`, q === 'n' ? `${twin ? 'שני המספרים' : `המספרים $${a}$ ו־$${b}$`} נשארים אותו דבר בכל הצורות. רק $n$ משתנה מצורה לצורה.` : `בכל צורה מוסיפים $${a}$ ${item}. ${b === 1 ? `${P.start} היה שם עוד קודם.`.replace(/^הנקודה(.*) היה/, 'הנקודה$1 הייתה') : `${P.start} היו שם עוד קודם.`}`],
      solution: [hl, { t: `${twin ? `ה־$${a}$ שלפני $n$` : `$${a}$`} הוא מספר ה${item} שמוסיפים בכל צורה, $n$ הוא מספר הצורה, ${twin ? `וה־$${b}$ שאחרי הפלוס` : `ו־$${b}$`} זה מה שיש כבר בהתחלה: ${P.start}.` }],
    });
  }
  if (t === 'table') {
    const n = pick([5, 6]), r = f(n), ns = [1, 2, 3, 4];
    return num({
      prompt: `בטבלה כתוב כמה ${item} יש בכל צורה. כמה ${item} יהיו בצורה מספר $${n}$?`, visual: table([['מספר הצורה', ...ns], [item, ...ns.map(f)]]), answer: r, check: { val: `${f(1)} + ${a} * ${n - 1}` },
      known: [{ v: a * n, msg: 'הקפיצות נכונות. בדקו את החישוב גם בצורה 1: האם יוצא המספר שבטבלה?' }, { v: f(n - 1), msg: `זה המספר של צורה ${n - 1}.` }, { v: f(4), msg: `זה המספר של צורה 4. השאלה היא על צורה ${n}.` }],
      hints: ['בכמה גדל המספר מצורה לצורה?', `בכל פעם ${gn('נוספים', 'נוספות')} $${a}$. בצורה $4$ יש $${f(4)}$, והמשיכו משם.`],
      solution: [{ t: `בכל פעם ${gn('נוספים', 'נוספות')} $${a}$. ממשיכים מצורה $4$:` }, { m: `${f(4)} + ${Array(n - 4).fill(a).join(' + ')} = ${r}` }],
    });
  }
  if (t === 'general') {
    return exq({
      prompt: `${P.intro} כתבו ביטוי למספר ה${item} בצורה מספר $n$.`, visual: vis, answer: lin(a, b, 'n'), check: { poly: `${a} * n + ${b}` }, expr: { vars: ['n'], parens: true },
      known: [{ v: lin(1, a, 'n'), msg: `מוסיפים ${a} בכל צורה, ולכן כופלים את n ב־${a}.` }, { v: lin(a + b, 0, 'n'), msg: 'זה מתאים רק לצורה 1. בדקו גם את צורה 2.' }, { v: lin(a, 0, 'n'), msg: `כמעט! לא לשכוח את מה שיש כבר בהתחלה: ${P.start}.` }, { v: lin(a, a + b, 'n'), msg: `בדקו את צורה 1: לפי הביטוי יוצא ${2 * a + b}, אבל בציור יש ${a + b}.` }],
      hints: [`כמה ${item} מוסיפים בכל צורה? המספר הזה כופל את $n$.`, `מוסיפים $${a}$ בכל צורה, כלומר $${a}n$. עכשיו מוסיפים את מה שיש כבר בהתחלה: ${P.start}.`],
      solution: [hl, { t: `בכל צורה מוסיפים $${a}$ ${item}, ולכן יש $${a}n$. ${START}:` }, { m: e }],
    });
  }
  if (t === 'inverse') {
    const n = rnd(6, 20), r = f(n);
    return num({
      prompt: `${P.intro} מספר ה${item} בצורה מספר $n$ הוא $${e}$. באיזו צורה יהיו $${r}$ ${item}?`, label: 'צורה מספר:', visual: vis, answer: n, check: { val: `(${r} - ${b}) / ${a}` },
      known: [{ v: a * r + b, msg: `${r} הוא מספר ה${item}, ולא מספר הצורה. צריך למצוא את n.` }, { v: r - b, msg: `כמעט! עכשיו מחלקים ב־${a}, כי בכל צורה מוסיפים ${a}.` }],
      hints: [`קודם מורידים את מה שהיה בהתחלה: ${P.start}.\n$${r} - ${b} = ${r - b}$`, `כל צורה מוסיפה $${a}$ ${item}. כמה פעמים $${a}$ נכנס ב־$${r - b}$?`],
      solution: [{ t: `מורידים את מה שהיה בהתחלה: ${P.start}.` }, { m: `${r} - ${b} = ${r - b}` }, { t: `כל צורה מוסיפה $${a}$, ולכן מחלקים ב־$${a}$:` }, { m: `${r - b} : ${a} = ${n}` }],
    });
  }
  // rule: ביטוי לפי טבלה בלבד
  const A = rnd(2, 6), first = pick([1, 2, 3, 4, 5, 6, 7, 8].filter(v => v !== A)), B = first - A, F = n => A * n + B, ns = [1, 2, 3, 4], ex = expr([[A, 'n'], [B]]);
  return exq({
    prompt: 'המספרים בשורה השנייה גדלים תמיד באותה קפיצה. כתבו ביטוי למספר שנמצא במקום ה־$n$.', visual: table([['המקום', ...ns], ['המספר', ...ns.map(F)]]), answer: lin(A, B, 'n'), check: { table: ns.map(n => [n, F(n)]), v: 'n' }, expr: { vars: ['n'], parens: true },
    known: [{ v: lin(A, first, 'n'), msg: `בדקו את המקום הראשון: לפי הביטוי יוצא ${A + first}, אבל בטבלה כתוב ${first}.` }, { v: lin(1, A, 'n'), msg: `הקפיצה היא ${A} בכל פעם, ולכן כופלים את n ב־${A}.` }, { v: lin(A, 0, 'n'), msg: `הקפיצות נכונות. עכשיו בדקו את המקום הראשון: יוצא ${A}, אבל בטבלה כתוב ${first}.` }, { v: lin(first, 0, 'n'), msg: 'זה מתאים רק למקום הראשון. בדקו גם את המקום השני.' }],
    hints: [`בכמה גדל המספר בכל פעם? המספר הזה כופל את $n$.`, `הקפיצה היא $${A}$, ולכן מתחילים ב־$${A}n$. במקום הראשון זה נותן $${A}$, אבל בטבלה כתוב $${first}$. מה צריך ${B > 0 ? 'להוסיף' : 'להוריד'}?`],
    solution: [{ t: `בכל פעם המספר גדל ב־$${A}$, ולכן כותבים $${A}n$. במקום הראשון זה נותן $${A}$, אבל בטבלה כתוב $${first}$, ולכן ${B > 0 ? 'מוסיפים' : 'מורידים'} $${abs(B)}$:` }, { m: ex }, { t: 'בודקים במקום הרביעי:' }, { m: `${A} * 4 ${sg(B)} ${abs(B)} = ${F(4)}` }, { t: 'מתאים לטבלה, ולכן הביטוי הוא:' }, { m: ex }],
  });
}

/* ======================================================================
   6 · ביטויים שווים
   ====================================================================== */
// q: הביטוי בשאלה. ok: כתיב אחר שלו. no: כתיבים שנראים דומים אבל שונים. p: הערך
const SAME = {
  sum: () => { const n = rnd(3, 5); return { q: Array(n).fill('x').join(' + '), p: lin(n), ok: `${n}x`, no: [[`x + ${n}`, lin(1, n)], [`${n + 1}x`, lin(n + 1)], [`{x/${n}}`]], why: `$x$ מופיע $${n}$ פעמים, וזה $${n}$ כפול $x$:` }; },
  mul: () => { const n = rnd(3, 5); return { q: `${n}x`, p: lin(n), ok: Array(n).fill('x').join(' + '), no: [[`x + ${n}`, lin(1, n)], [`x - ${n}`, lin(1, -n)], [`{x/${n}}`]], why: `$${n}x$ הוא $${n}$ כפול $x$, כלומר $${n}$ פעמים $x$:` }; },
  swap: () => { const k = rnd(2, 9); return { q: `${k} + x`, p: lin(1, k), ok: `x + ${k}`, no: [[`${k}x`, lin(k)], [`x - ${k}`, lin(1, -k)], [`${k} - x`, lin(-1, k)]], why: 'בחיבור אפשר להחליף את הסדר, והתוצאה לא משתנה:' }; },
  order: () => { const k = rnd(3, 9); return { q: `x * ${k}`, p: lin(k), ok: `${k}x`, no: [[`x + ${k}`, lin(1, k)], [`{x/${k}}`], [`${k} - x`, lin(-1, k)]], why: 'בכפל אפשר להחליף את הסדר, והתוצאה לא משתנה:' }; },
  swap2: () => { const a = rnd(2, 5), k = other(a, 2, 9); return { q: `${k} + ${a}x`, p: lin(a, k), ok: `${a}x + ${k}`, no: [[`${k}x + ${a}`, lin(k, a)], [`${a + k}x`, lin(a + k)], [`${a}x - ${k}`, lin(a, -k)]], why: 'בחיבור אפשר להחליף את הסדר, והתוצאה לא משתנה:' }; },
};
const SAME2 = {
  paren: () => { const a = rnd(2, 5), b = rnd(a === 2 ? 3 : 2, 6); return { q: `${a}(x + ${b})`, p: lin(a, a * b), ok: `${a}x + ${a * b}`, no: [[`${a}x + ${b}`, lin(a, b)], [`x + ${a * b}`, lin(1, a * b)], [`${a}x + ${a + b}`, lin(a, a + b)]], why: `כופלים ב־$${a}$ גם את $x$ וגם את $${b}$:` }; },
  back: () => { const a = rnd(2, 5), b = rnd(2, 6); return { q: `${a}x + ${a * b}`, p: lin(a, a * b), ok: `${a}(x + ${b})`, no: [[`${a}(x + ${a * b})`, lin(a, a * a * b)], [`${a + a * b}x`, lin(a + a * b)], [`${a}(x + ${b + 1})`, lin(a, a * (b + 1))]], why: `אם כופלים ב־$${a}$ גם את $x$ וגם את $${b}$, מקבלים בדיוק את הביטוי הזה:` }; },
  times: () => { const a = rnd(2, 5), b = rnd(a === 2 ? 3 : 2, 5); return { q: `${a} * ${b}x`, p: lin(a * b), ok: `${a * b}x`, no: [[`${a + b}x`, lin(a + b)], [`${b}x + ${a}`, lin(b, a)], [`${a}${b}x`, lin(10 * a + b)]], why: `$${a}$ פעמים $${b}x$ זה $${a} * ${b}$ פעמים $x$:` }; },
  minus: () => { const k = rnd(3, 12); return { q: `${k} - x`, p: lin(-1, k), ok: `-x + ${k}`, no: [[`x - ${k}`, lin(1, -k)], [`${k} + x`, lin(1, k)], [`${k}x`, lin(k)]], why: 'אפשר לשנות את הסדר, אם כל מספר שומר על הסימן שלפניו:' }; },
  middle: () => { const k = rnd(3, 9); return { q: `x + ${k} + x`, p: lin(2, k), ok: `2x + ${k}`, no: [[`${k + 2}x`, lin(k + 2)], [`2x + ${2 * k}`, lin(2, 2 * k)], [`x + ${k + 2}`, lin(1, k + 2)]], why: `$x$ מופיע פעמיים, ו־$${k}$ מופיע פעם אחת:` }; },
};
const at = (p, x) => p.coef('x').valueOf() * x + p.coef().valueOf();
const val10 = e => at(parseExpr(e).poly, 10);
const plug = (e, x) => e.replace(/(\d)\(/g, '$1 * (').replace(/(\d)x/g, '$1 * x').replace(/x/g, neg(x)); // "3(x + 2)" עם 4 ← "3 * (4 + 2)"
// שני ביטויים: שווים תמיד, שווים רק במספר אחד (c), או אף פעם
function pair(type) {
  if (type === 'always') {
    const k = rnd(2, 9), a = rnd(2, 5), b = rnd(2, 6);
    const [e1, e2, p, why] = pick([
      [`x + ${k}`, `${k} + x`, lin(1, k), 'בחיבור אפשר להחליף את הסדר, והתוצאה לא משתנה.'],
      [`x + x + ${k}`, `2x + ${k}`, lin(2, k), '$x + x$ זה פעמיים $x$, כלומר $2x$.'],
      [`${a}(x + ${b})`, `${a}x + ${a * b}`, lin(a, a * b), `אם כופלים ב־$${a}$ גם את $x$ וגם את $${b}$, מקבלים את הביטוי השני.`],
    ]);
    return { e1, e2, p1: p, p2: p, why };
  }
  if (type === 'never') {
    const a = pick([1, 1, 2, 3]), b = rnd(1, 9), d = other(b, 1, 9);
    return { e1: str(a, b), e2: str(a, d), p1: lin(a, b), p2: lin(a, d), why: `$${a === 1 ? 'x' : `${a}x`}$ זהה בשני הביטויים, אבל פעם מוסיפים לו $${b}$ ופעם $${d}$. לכן התוצאות תמיד שונות.` };
  }
  if (pick([true, false, false])) { const k = rnd(3, 9); return { e1: `x - ${k}`, e2: `${k} - x`, p1: lin(1, -k), p2: lin(-1, k), c: k }; }
  const m = rnd(2, 4), c = rnd(2, 6), k = c * (m - 1);
  return { e1: `x + ${k}`, e2: `${m}x`, p1: lin(1, k), p2: lin(m), c };
}
const both = (P, x) => [{ t: `מציבים $${x}$ בביטוי הראשון:` }, { m: `${plug(P.e1, x)} = ${at(P.p1, x)}` }, { t: 'ובביטוי השני:' }, { m: `${plug(P.e2, x)} = ${at(P.p2, x)}` }].map(s => (s.m ? { m: s.m.replace(/^(-?\d+) = \1$/, '$1') } : s));
function equiv(level, ctx = {}) {
  const t = kind(ctx, `e${level}`, [['same', 'yesno', 'same', 'fill'], ['same', 'yesno', 'missing', 'when', 'same'], ['odd', 'when', 'proof', 'notPerim', 'coincide', 'odd']][level - 1]);
  if (t === 'same') {
    const S = level === 1 ? SAME : SAME2, s = S[kind(ctx, `e${level}s`, Object.keys(S))]();
    const x = [2, 3, 5, 10].find(v => s.no.every(n => !n[1] || at(n[1], v) !== at(s.p, v)));
    return cho({
      prompt: `איזה ביטוי שווה ל־$${s.q}$, לכל מספר שנציב במקום $x$?`, ...choose([s.ok, s.p], s.no), check: { same: s.q },
      hints: [`ביטויים שווים נותנים אותה תוצאה. הציבו $${x}$ במקום $x$ בביטוי שבשאלה, ואחר כך בכל אחת מהתשובות.`, `כשמציבים $${x}$ בביטוי שבשאלה יוצא $${at(s.p, x)}$. באיזו תשובה יוצא אותו דבר?`],
      solution: [{ t: s.why }, { m: `${s.q} = ${s.ok}` }],
    });
  }
  if (t === 'yesno') {
    const yes = kind(ctx, 'ey', [true, false, false]), P = pair(yes ? 'always' : 'once'), w = P.c ? other(P.c, 1, 6) : rnd(1, 4), w2 = P.c || other(w, 1, 6), no = v => `לא. התוצאות שונות, למשל כש־$x = ${v}$`;
    return choT({
      prompt: `האם הביטויים $${P.e1}$ ו־$${P.e2}$ שווים זה לזה, לכל מספר שנציב במקום $x$?`, ...(() => { const l = shuffle([w, w2]); return fixed(['כן, הם שווים תמיד', no(l[0]), no(l[1])], yes ? 0 : l.indexOf(w) + 1); })(), check: { yesno: [P.e1, P.e2] },
      hints: ['הביטויים שווים תמיד רק אם כל מספר שנציב נותן אותה תוצאה בשניהם.', `הציבו $${w}$ בשני הביטויים, ואחר כך גם $${w2}$. מה יוצא?`],
      solution: yes ? [{ t: P.why }, { t: 'לכן הם שווים תמיד. למשל:' }, ...both(P, w)] : [...both(P, w), { t: 'התוצאות שונות, ולכן הביטויים לא שווים תמיד.' }, { t: `כש־$x$ הוא $${P.c}$ יוצאת במקרה אותה תוצאה, אבל זה לא מספיק.` }],
    });
  }
  if (t === 'fill') {
    const a = rnd(2, 5), b = rnd(2, 6), xs = [1, 2, 3, 5], miss = rnd(1, 3), f = x => a * (x + b), r = f(xs[miss]), up = pick([true, false]);
    const line = (e, hide) => [e, ...xs.map((x, i) => (hide && i === miss ? '?' : f(x)))];
    return num({
      prompt: 'שני הביטויים בטבלה שווים זה לזה, לכל מספר שמציבים. איזה מספר חסר?', label: 'המספר החסר:', visual: table([['x', ...xs], line(`${a}(x + ${b})`, up), line(`${a}x + ${a * b}`, !up)]), answer: r, check: { val: `${a} * (${xs[miss]} + ${b})` },
      known: [{ v: f(xs[miss] - 1), msg: 'הסתכלו על העמודה של המספר החסר, ועל הביטוי השני.' }],
      hints: ['ביטויים שווים נותנים תמיד אותה תוצאה.', 'הסתכלו באותה עמודה, בשורה של הביטוי השני.'],
      solution: [{ t: 'הביטויים שווים, ולכן בכל עמודה יש אותה תוצאה. אפשר גם לחשב:' }, { m: `${a} * (${xs[miss]} + ${b}) = ${a} * ${xs[miss] + b} = ${r}` }],
    });
  }
  if (t === 'missing') {
    const a = rnd(2, 6), b = rnd(2, 7), up = pick([true, false]), r = a * b, e = `${a}(x ${up ? '+' : '-'} ${b})`;
    return num({
      prompt: `איזה מספר צריך לבוא במקום סימן השאלה, כדי שהביטויים יהיו שווים לכל $x$?\n$${e} = ${a}x ${up ? '+' : '-'} ?$`, label: 'המספר:', answer: r, check: { val: `${a} * ${b}` },
      known: [{ v: b, msg: `הציבו 10 במקום x בשני הצדדים, ובדקו: האם יוצא אותו דבר?` }, { v: a + b, msg: `הציבו 10 במקום x בשני הצדדים, ובדקו: האם יוצא אותו דבר?` }],
      hints: ['הציבו מספר נוח, למשל $10$, במקום $x$ בשני הצדדים.', `בצד שמאל יוצא:\n$${a} * (10 ${up ? '+' : '-'} ${b}) = ${a * (up ? 10 + b : 10 - b)}$`, `ובצד ימין $${a}x$ הוא $${10 * a}$. כמה צריך ${up ? 'להוסיף' : 'להוריד'}?`],
      solution: [{ t: 'מציבים $10$ במקום $x$ בביטוי הראשון:' }, { m: `${a} * (10 ${up ? '+' : '-'} ${b}) = ${a * (up ? 10 + b : 10 - b)}` }, { t: `בביטוי השני יש $${10 * a}$, ו${up ? 'מוסיפים' : 'מורידים'} את המספר החסר. לכן המספר החסר הוא:` }, { m: up ? `${a * (10 + b)} - ${10 * a} = ${r}` : `${10 * a} - ${a * (10 - b)} = ${r}` }],
    });
  }
  if (t === 'when') {
    const type = kind(ctx, 'ew', ['once', 'always', 'once', 'never']), P = pair(type), c = P.c || rnd(2, 5), c2 = other(c, 1, 7), only = v => `רק כש־$x = ${v}$`, l = shuffle([c, c2]);
    return choT({
      prompt: `מתי הביטויים $${P.e1}$ ו־$${P.e2}$ נותנים אותה תוצאה?`, ...fixed(['תמיד, לכל מספר', only(l[0]), only(l[1]), 'אף פעם'], type === 'always' ? 0 : type === 'never' ? 3 : l.indexOf(c) + 1), check: { when: [P.e1, P.e2] },
      hints: [`הציבו $${c}$ בשני הביטויים, ואחר כך גם $${c2}$. מה יוצא?`, 'אם יוצאת אותה תוצאה רק במספר אחד, הביטויים לא שווים תמיד. אם היא יוצאת תמיד, חפשו למה.'],
      solution: type === 'once' ? [...both(P, c), { t: 'כאן יוצאת אותה תוצאה. אבל במספר אחר:' }, ...both(P, c2)] : [...both(P, c), { t: P.why }],
    });
  }
  if (t === 'odd') {
    const a = rnd(2, 5), b = rnd(2, 6), k = rnd(4, 9);
    const [ok, no, why] = [
      () => [[`${a}(x + ${b})`, `${a}x + ${a * b}`, `${a * b} + ${a}x`], `${a}x + ${b}`, `כופלים ב־$${a}$ גם את $${b}$, ולכן צריך להיות שם $${a * b}$ ולא $${b}$.`],
      () => [[`x + x + ${2 * b}`, `2x + ${2 * b}`, `2(x + ${b})`], `2x + ${b}`, `ב־$2(x + ${b})$ כופלים ב־$2$ גם את $${b}$, ולכן צריך להוסיף $${2 * b}$ ולא $${b}$.`],
      () => [[`${a} * ${b + 1}x`, `${a * (b + 1)}x`, Array(a).fill(`${b + 1}x`).join(' + ')], `${a + b + 1}x`, `$${a}$ פעמים $${b + 1}x$ זה כפל, ולא חיבור של $${a}$ ו־$${b + 1}$.`],
      () => [[`${k} - x`, `-x + ${k}`, `${k - 1} - x + 1`], `x - ${k}`, `שם מורידים את $x$ מ־$${k}$, וכאן ההפך: מורידים $${k}$ מ־$x$.`],
    ][kind(ctx, 'eo', [0, 1, 2, 3])]();
    const sh = shuffle([...ok, no]);
    return cho({
      prompt: 'שלושה מהביטויים שווים תמיד, ואחד שונה מהם. איזה ביטוי שונה?', choices: sh, correct: sh.indexOf(no), check: { odd: true },
      hints: ['הציבו את אותו מספר בכל הביטויים, למשל $10$. באיזה מהם יוצאת תוצאה אחרת?', `כשמציבים $10$ בביטוי $${ok[0]}$, יוצא:\n$${plug(ok[0], 10)} = ${val10(ok[0])}$`],
      solution: [{ t: 'מציבים $10$ בביטוי השונה:' }, { m: `${plug(no, 10)} = ${val10(no)}` }, { t: `ובשלושת האחרים יוצא $${val10(ok[0])}$. ${why}` }],
    });
  }
  if (t === 'proof') {
    const p = kid(), P = pair('once'), w = other(P.c, 1, 6);
    return choT({
      prompt: `${p.n} ${g(p, 'הציב', 'הציבה')} $${P.c}$ במקום $x$ בביטויים $${P.e1}$ ו־$${P.e2}$, ובשניהם יצא $${at(P.p1, P.c)}$. ${g(p, 'הוא אומר', 'היא אומרת')}: "אז הביטויים שווים תמיד". האם זה נכון?`,
      ...choose([`לא. התוצאות שונות, למשל כש־$x = ${w}$`], [['כן, כי מספיק לבדוק מספר אחד'], [`לא, כי ${g(p, 'הוא טעה', 'היא טעתה')} בחישוב`], [`כן, כי $${P.c}$ מופיע בשני הביטויים`]].slice(0, 2)), check: { proof: [P.e1, P.e2, P.c, w] },
      hints: ['כדי שביטויים יהיו שווים תמיד, הם צריכים לתת אותה תוצאה בכל מספר, ולא רק במספר אחד.', `הציבו גם מספר אחר, למשל $${w}$. מה יוצא?`],
      solution: [{ t: 'מספר אחד לא מספיק. ננסה מספר אחר.' }, ...both(P, w), { t: 'התוצאות שונות, ולכן הביטויים לא שווים תמיד.' }],
    });
  }
  if (t === 'notPerim') {
    const b = rnd(3, 9), no = pick([`2x + ${b}`, `${b}x`, `x + ${b}`, `2(x + ${2 * b})`]), ok = [`2x + ${2 * b}`, `2(x + ${b})`, `x + ${b} + x + ${b}`], sh = shuffle([...ok, no]);
    const WHY = { [`2x + ${b}`]: `חסרה בו עוד צלע של $${b}$.`, [`${b}x`]: 'הוא מתאים לשטח של המלבן, ולא להיקף.', [`x + ${b}`]: 'יש בו רק שתי צלעות, ולמלבן יש ארבע.', [`2(x + ${2 * b})`]: `כופלים ב־$2$ גם את $${2 * b}$, וזה יותר מדי.` };
    return cho({
      prompt: 'שלושה מהביטויים מתאימים להיקף של המלבן, ואחד לא. איזה ביטוי לא מתאים?', visual: figure(SHAPES.rect, ['x', b, 'x', b], `מלבן שהצלעות שלו הן x ו־${b}`), choices: sh, correct: sh.indexOf(no), check: { odd: true },
      hints: ['היקף הוא הסכום של כל ארבע הצלעות.', `בהיקף יש פעמיים $x$ ופעמיים $${b}$. בדקו כל ביטוי.`],
      solution: [{ t: 'ההיקף הוא הסכום של כל הצלעות:' }, { m: `x + ${b} + x + ${b} = 2x + ${2 * b}` }, { t: `וגם $2(x + ${b})$ נותן את אותה תוצאה. הביטוי שלא מתאים הוא $${no}$: ${WHY[no]}` }],
    });
  }
  // coincide: המספר היחיד שנותן אותה תוצאה
  let P; do P = pair('once'); while (P.c > 7);
  const l = shuffle([P.c - 1, P.c + 1, P.c + 2, P.c - 2, P.c + 3].filter(v => v > 0)).slice(0, 3);
  return cho({
    prompt: `הביטויים $${P.e1}$ ו־$${P.e2}$ לא שווים תמיד, אבל יש מספר אחד שנותן אותה תוצאה בשניהם. איזה מספר?`, ...choose([`${P.c}`, P.c], l.map(v => [`${v}`, v])), check: { coincide: [P.e1, P.e2] },
    hints: ['הציבו כל אחד מהמספרים בשני הביטויים, ובדקו מתי יוצאת אותה תוצאה.', `למשל, כשמציבים $${l[0]}$ יוצא בביטוי הראשון $${at(P.p1, l[0])}$, ובשני $${at(P.p2, l[0])}$.`],
    solution: [...both(P, P.c), { t: `בשניהם יצא $${at(P.p1, P.c)}$, ולכן המספר הוא $${P.c}$.` }],
  });
}

/* ======================================================================
   7 · כינוס איברים דומים
   ====================================================================== */
// terms: [[מקדם, אות?], ...]. בונה את השאלה, הרמזים והפתרון לפי האיברים.
// lead: מה מחברים כשהשאלה היא סיפור או ציור, למשל "היקף הוא הסכום של כל הצלעות:"
function collectQ({ prompt, terms, known = [], visual, extra, lead }) {
  const vars = [...new Set(terms.map(t => t[1]).filter(Boolean))].sort(), e = expr(terms), sum = l => l.reduce((s, t) => s + t[0], 0);
  const groups = [...vars, undefined].map(v => ({ v, l: terms.filter(t => t[1] === v) })).filter(o => o.l.length), A = new Poly(Object.fromEntries(groups.map(o => [o.v || '', sum(o.l)])));
  const one = groups.length === 1, signs = terms.some(t => t[0] < 0), busy = groups.filter(o => o.l.length > 1), sorted = expr(groups.flatMap(o => o.l));
  // טעות בסימן של איבר אחד. בסיפור ובציור אין סימנים שאפשר לטעות בהם
  const flips = lead ? [] : terms.map((t, i) => {
    const w = A.add(new Poly({ [t[1] || '']: -2 * t[0] }));
    return i && w.keys().length >= A.keys().length ? { v: w, msg: `בדקו את הסימן שלפני ${expr([[abs(t[0]), t[1]]])}. ${t[0] < 0 ? 'יש שם מינוס, ולכן מחסרים.' : 'יש שם פלוס, ולכן מחברים.'}` } : null;
  });
  const TWO = `איברים עם ${vars[0]} ומספרים הם סוגים שונים, ולכן לא מחברים אותם ביחד.`;
  const mixed = !one && vars.length === 1 ? [{ v: lin(sum(terms), 0, vars[0]), msg: TWO }, { v: lin(0, sum(terms)), msg: TWO }] : [];
  const name = v => (v ? `האיברים עם $${v}$` : 'המספרים'), calc = o => `${expr(o.l)} = ${expr([[sum(o.l), o.v]])}`;
  return shortq({
    prompt: prompt || `כנסו איברים דומים:\n$${e}$`, visual, answer: A, check: { same: e }, expr: { vars },
    known: [...known, ...mixed, ...flips],
    hints: [
      ...(lead ? [`${lead}\n$${e}$`] : []),
      one ? `בכל האיברים יש $${vars[0]}$, ולכן מספיק לחשב כמה $${vars[0]}$ יש ביחד.` : `מחברים כל סוג לחוד: ${groups.map((o, i) => `${i ? 'ו' : ''}${o.v ? `איברים עם $${o.v}$ ביחד` : 'מספרים ביחד'}`).join(', ')}.${signs ? ' הסימן שלפני כל איבר הולך איתו.' : ''}`,
      ...(extra ? [extra] : []),
      ...(one ? [`מחשבים את המספרים שלפני $${vars[0]}$:\n$${expr(terms.map(t => [t[0]]))}$`] : busy.slice(0, 2).map(o => `${name(o.v)}:\n$${calc(o)}$`)),
    ],
    solution: [
      ...(lead ? [{ t: lead }, { m: e }] : []),
      ...(!one && sorted !== e ? [{ t: `מסדרים כל סוג לחוד${signs ? ', והסימן שלפני כל איבר הולך איתו' : ''}:` }, { m: sorted }] : []),
      ...busy.flatMap(o => [{ t: `${o.v ? 'מכנסים את' : 'מחשבים את'} ${name(o.v)}:` }, { m: calc(o) }]),
      ...(one ? [] : [{ t: 'ביחד:' }, { m: fmt(A) }]),
    ],
  });
}
function collect(level, ctx = {}) {
  const t = kind(ctx, `c${level}`, [['xx', 'one', 'minus', 'num', 'tiles'], ['four', 'signs', 'oneMinus', 'perim', 'story', 'signs'], ['two', 'below', 'cancel', 'six', 'two', 'signs3']][level - 1]);
  const v = level === 1 ? 'x' : pick(['x', 'x', 'x', 'n', 'y', 'a']);
  if (t === 'xx') { const a = rnd(2, 9), b = rnd(2, 9); return collectQ({ terms: [[a, v], [b, v]], known: [{ v: lin(a * b, 0, v), msg: `מחברים את המספרים שלפני ה־${v}, ולא כופלים אותם.` }] }); }
  if (t === 'one') { const a = rnd(2, 9), l = pick([[[1, v], [a, v]], [[a, v], [1, v]]]); return collectQ({ terms: l, known: [{ v: lin(a, 0, v), msg: `${v} לבד הוא פעם אחת ${v}, וצריך לספור גם אותו.` }], extra: `$${v}$ לבד הוא פעם אחת $${v}$, ולכן סופרים גם אותו.` }); }
  if (t === 'minus') { const b = rnd(2, 6), a = b + rnd(2, 7); return collectQ({ terms: [[a, v], [-b, v]], known: [{ v: lin(a - b, -b, v), msg: `האיבר השני הוא ${b}${v}, ולא המספר ${b}. לכן לא נשאר מספר בלי ${v}.` }] }); }
  if (t === 'num') { const a = rnd(2, 6), b = rnd(2, 6), c = rnd(2, 9); return collectQ({ terms: pick([[[a, v], [c], [b, v]], [[c], [a, v], [b, v]], [[a, v], [b, v], [c]]]) }); }
  if (t === 'tiles') {
    const a = rnd(1, 3), b = rnd(1, 3), c = rnd(1, 5), d = rnd(1, 5);
    return collectQ({ prompt: 'כל קופסה היא $x$, וכל קובייה קטנה היא $1$. כתבו את הביטוי הכי קצר שמתאים לציור.', lead: 'כותבים מה רואים בציור, משמאל לימין:', visual: tiles([{ x: a }, { n: c }, { x: b }, { n: d }]), terms: [[a, 'x'], [c], [b, 'x'], [d]] });
  }
  if (t === 'four') { const l = [[rnd(2, 7), v], [rnd(2, 9)], [rnd(1, 7), v], [rnd(2, 9)]]; return collectQ({ terms: pick([l, [l[1], l[0], l[2], l[3]], [l[1], l[0], l[3], l[2]]]) }); }
  if (t === 'signs' || t === 'signs3') {
    const b = rnd(2, 5), a = b + rnd(1, 6), c = rnd(2, 9), d = other(c, 2, 12), k = pick([0, 1, 2]);
    return collectQ({ terms: k === 0 ? [[a, v], [-c], [-b, v], [d]] : k === 1 ? [[a, v], [c], [-b, v], [-d]] : [[d], [a, v], [-c], [-b, v]] });
  }
  if (t === 'oneMinus') { const a = rnd(3, 9), c = rnd(2, 9); return collectQ({ terms: pick([[[a, v], [-1, v], [c]], [[a, v], [c], [-1, v]]]), known: [{ v: lin(a, c, v), msg: `מ־${a}${v} מורידים ${v} אחד.` }, { v: lin(a, c - 1, v), msg: `מורידים ${v} אחד, ולא את המספר 1.` }], extra: `$${v}$ לבד הוא פעם אחת $${v}$, ולכן מורידים $${v}$ אחד.` }); }
  if (t === 'perim') {
    const a = rnd(2, 4), b = rnd(2, 6), c = rnd(3, 9), tri = pick([true, false]);
    return collectQ(tri
      ? { lead: 'היקף הוא הסכום של כל הצלעות:', prompt: 'כתבו את הביטוי הכי קצר להיקף של המשולש.', visual: figure(SHAPES.tri, [`x + ${b}`, c, `${a}x`], `משולש שהצלעות שלו הן ${a}x, x ועוד ${b}, ו־${c}`), terms: [[a, 'x'], [1, 'x'], [b], [c]] }
      : { lead: 'היקף הוא הסכום של כל הצלעות:', prompt: 'כתבו את הביטוי הכי קצר להיקף של המלבן.', visual: figure(SHAPES.rect, [`${a}x`, c, `${a}x`, c], `מלבן שהצלעות שלו הן ${a}x ו־${c}`), terms: [[a, 'x'], [c], [a, 'x'], [c]], known: [{ v: lin(a, c), msg: 'זה רק חצי מההיקף. למלבן יש ארבע צלעות.' }] });
  }
  if (t === 'story') {
    const p = kid(); let q; do q = kid(); while (q.n === p.n);
    const both = p.f && q.f ? 'שתיהן' : 'שניהם', a = rnd(2, 5), b = other(a, 2, 5), c = rnd(2, 9), d = other(c, 2, 9), w = pick([['חבילה', 'חבילות', 'מדבקות'], ['קופסה', 'קופסאות', 'עפרונות'], ['שקית', 'שקיות', 'גולות']]);
    return collectQ({ prompt: `בכל ${w[0]} יש $x$ ${w[2]}. ל${p.n} יש $${a}$ ${w[1]} ועוד $${c}$ ${w[2]}, ול${q.n} יש $${b}$ ${w[1]} ועוד $${d}$ ${w[2]}. כתבו את הביטוי הכי קצר למספר ה${w[2]} של ${both} ביחד.`, lead: `מחברים את מה שיש ל${both}:`, terms: [[a, 'x'], [c], [b, 'x'], [d]] });
  }
  if (t === 'two') {
    const a = rnd(2, 6), b = rnd(2, 6), c = rnd(2, 6), d = rnd(1, 5), up = pick([true, false]);
    return collectQ({ terms: up ? [[a, 'a'], [b, 'b'], [c, 'a'], [d, 'b']] : [[a + c, 'a'], [b, 'b'], [-c, 'a'], [d, 'b']], known: [{ v: new Poly({ ab: up ? a + b + c + d : a + b + d }), msg: 'a ו־b הם סוגים שונים, ולכן לא מחברים אותם ביחד.' }] });
  }
  if (t === 'below') { const a = rnd(2, 5), b = a + rnd(2, 5), c = rnd(2, 12); return collectQ({ terms: pick([[[a, v], [c], [-b, v]], [[c], [a, v], [-b, v]]]), known: [{ v: lin(b - a, c, v), msg: `מורידים יותר ממה שיש, ולכן מספר ה־${v} יוצא שלילי.` }] }); }
  if (t === 'cancel') {
    const a = rnd(2, 9), c = rnd(2, 9), all = pick([true, false]);
    return all
      ? collectQ({ terms: [[a, v], [c], [-a, v]], known: [{ v: lin(1, c, v), msg: `${a}${v} פחות ${a}${v} זה 0. לא נשאר ${v} בכלל.` }], extra: `אם מורידים את כל מה שיש, לא נשאר $${v}$ בכלל.` })
      : collectQ({ terms: [[a, v], [c], [rnd(2, 5), v], [-c]], extra: 'אם מוסיפים מספר ואחר כך מורידים אותו, הוא מתבטל.' });
  }
  const a = rnd(2, 5), b = rnd(2, 5), c = rnd(3, 9), d = other(c, 2, 9); // six
  return collectQ({ terms: [[1, v], [c], [a, v], [-d], [b, v]] });
}

/* ======================================================================
   8 · חוק הפילוג
   ====================================================================== */
function distrib(level, ctx = {}) {
  const t = kind(ctx, `d${level}`, [['fill', 'open', 'area', 'open'], ['minus', 'coef', 'right', 'mental', 'numFirst', 'area2'], ['neg', 'negMinus', 'reverse', 'three', 'sign', 'coefMinus']][level - 1]);
  const v = level === 1 ? 'x' : pick(['x', 'x', 'x', 'n', 'y', 'a']);
  const o = (e, A, q) => shortq({ prompt: `פתחו את הסוגריים:\n$${e}$`, answer: A, check: { same: e }, expr: { vars: [v] }, ...q });
  if (t === 'fill') {
    const a = rnd(2, 9), b = other(a, 2, 9), up = pick([true, true, false]), op = up ? '+' : '-';
    return num({
      prompt: `איזה מספר צריך לבוא במקום סימן השאלה?\n$${a}(x ${op} ${b}) = ${a}x ${op} ?$`, label: 'המספר:', answer: a * b, check: { val: `${a} * ${b}` },
      known: [{ v: b, msg: `ה־${a} כופל את כל מה שבסוגריים, ולכן כופלים בו גם את ${b}.` }, { v: a + b, msg: `כופלים את ${b} ב־${a}, ולא מחברים.` }],
      hints: ['המספר שלפני הסוגריים כופל כל אחד מהאיברים שבתוכם.', `$${a}$ כפול $x$ כבר כתוב. נשאר לחשב:\n$${a} * ${b}$`],
      solution: [{ t: `$${a}$ כופל גם את $x$ וגם את $${b}$. את $${a}x$ כבר כתבו, ונשאר:` }, { m: `${a} * ${b} = ${a * b}` }],
    });
  }
  if (t === 'open' || t === 'minus' || t === 'numFirst' || t === 'right') {
    const a = rnd(2, 9), b = other(a, 2, 9), up = t !== 'minus', s = up ? 1 : -1, op = up ? '+' : '-', A = lin(a, s * a * b, v), e = t === 'numFirst' ? `${a}(${b} + ${v})` : t === 'right' ? `(${v} + ${b}) * ${a}` : `${a}(${v} ${op} ${b})`;
    return o(e, A, {
      known: [{ v: lin(a, s * b, v), msg: `ה־${a} כופל את כל מה שבסוגריים, ולכן כופלים בו גם את ${b}.` }, { v: lin(1, s * a * b, v), msg: `ה־${a} כופל את כל מה שבסוגריים, ולכן כופלים בו גם את ${v}.` }, { v: lin(a, s * (a + b), v), msg: `כופלים את ${b} ב־${a}, ולא מחברים.` }, { v: lin(a, -s * a * b, v), msg: `בתוך הסוגריים יש ${up ? 'פלוס' : 'מינוס'}, והוא נשאר.` }, { v: lin(a + a * b, 0, v), msg: `${a}${v} ו־${a * b} הם לא איברים דומים, ולכן לא מחברים אותם.` }],
      hints: [`המספר $${a}$ כופל כל אחד מהאיברים שבסוגריים${t === 'right' ? ', גם כשהוא כתוב אחרי הסוגריים' : ''}.`, `כותבים את הכפל של כל איבר:\n$${t === 'numFirst' ? `${a} * ${b} + ${a} * ${v}` : `${a} * ${v} ${op} ${a} * ${b}`}$`],
      solution: [{ t: `כופלים ב־$${a}$ גם את $${v}$ וגם את $${b}$:` }, { m: t === 'numFirst' ? `${a} * ${b} + ${a} * ${v}` : `${a} * ${v} ${op} ${a} * ${b}` }, { m: t === 'numFirst' ? `${a * b} + ${a}${v}` : fmt(A) }],
      ...(t === 'numFirst' ? { answerText: `${a * b} + ${a}${v}` } : {}),
    });
  }
  if (t === 'area' || t === 'area2') {
    const a = rnd(2, 7), b = other(a, 2, 8), c = t === 'area' ? 1 : rnd(2, 4), A = lin(a * c, a * b), w = c === 1 ? 'x' : `${c}x`;
    return shortq({
      prompt: 'השטח של מלבן הוא האורך שלו כפול הרוחב שלו. כתבו ביטוי לשטח של המלבן כולו, בלי סוגריים.', visual: areaModel(a, [w, b], { inner: false }), answer: A, check: { same: `${a}(${w} + ${b})` },
      known: [{ v: lin(a * c, b), msg: `גם בחלק השני הגובה הוא ${a}, ולכן השטח שלו הוא ${a} כפול ${b}.` }, { v: lin(2 * c, 2 * a + 2 * b), msg: 'זה ההיקף. השאלה היא על השטח.' }, { v: lin(c, a * b), msg: `גם בחלק הראשון הגובה הוא ${a}, ולכן כופלים אותו ב־${a}.` }],
      hints: ['המלבן מחולק לשני חלקים. מחשבים את השטח של כל חלק לחוד, ומחברים.', `השטח של החלק הראשון הוא $${a} * ${w}$, ושל החלק השני $${a} * ${b}$.`],
      solution: [{ svg: areaModel(a, [w, b]) }, { t: 'מחברים את השטחים של שני החלקים:' }, { m: `${a} * ${w} + ${a} * ${b}` }, { m: fmt(A) }],
    });
  }
  if (t === 'coef' || t === 'coefMinus') {
    const a = rnd(2, 6), c = other(a, 2, 5), b = other(a, 2, 9), s = t === 'coef' ? 1 : -1, op = s > 0 ? '+' : '-', A = lin(a * c, s * a * b, v);
    return o(`${a}(${c}${v} ${op} ${b})`, A, {
      known: [{ v: lin(a + c, s * a * b, v), msg: `${a} כפול ${c}${v} זה כפל, ולא חיבור.` }, { v: lin(a * c, s * b, v), msg: `ה־${a} כופל את כל מה שבסוגריים, ולכן כופלים בו גם את ${b}.` }, { v: lin(a * c, -s * a * b, v), msg: `בתוך הסוגריים יש ${s > 0 ? 'פלוס' : 'מינוס'}, והוא נשאר.` }, { v: lin(c, s * a * b, v), msg: `ה־${a} כופל את כל מה שבסוגריים, ולכן כופלים בו גם את ${c}${v}.` }],
      hints: [`המספר $${a}$ כופל כל אחד מהאיברים שבסוגריים.`, `כותבים את הכפל של כל איבר:\n$${a} * ${c}${v} ${op} ${a} * ${b}$`, `$${a}$ פעמים $${c}${v}$ זה:\n$${a} * ${c}${v} = ${a * c}${v}$`],
      solution: [{ t: `כופלים ב־$${a}$ גם את $${c}${v}$ וגם את $${b}$:` }, { m: `${a} * ${c}${v} ${op} ${a} * ${b}` }, { m: fmt(A) }],
    });
  }
  if (t === 'mental') {
    const a = rnd(3, 9), near = pick([100, 100, 50, 200]), d = rnd(1, 3), up = pick([true, false]), n = up ? near + d : near - d, r = a * n;
    return num({
      prompt: `חשבו בראש, בעזרת חוק הפילוג:\n$${a} * ${n}$`, answer: r, check: { val: `${a} * ${n}` },
      known: [{ v: up ? a * near + d : a * near - d, msg: `כופלים ב־${a} גם את ה־${d} ש${up ? 'מוסיפים' : 'מורידים'}.` }, { v: a * near, msg: `זה ${a} כפול ${near}. עכשיו ${up ? 'מוסיפים' : 'מורידים'} ${a} כפול ${d}.` }, { v: up ? a * near - a * d : a * near + a * d, msg: `${n} ${up ? 'גדול' : 'קטן'} מ־${near}, ולכן ${up ? 'מוסיפים' : 'מורידים'} בסוף.` }],
      hints: [`$${n}$ זה $${near} ${up ? '+' : '-'} ${d}$.`, `כופלים ב־$${a}$ כל אחד מהם:\n$${a} * ${near} ${up ? '+' : '-'} ${a} * ${d}$`],
      solution: [{ t: `כותבים את $${n}$ בתור $${near} ${up ? '+' : '-'} ${d}$, וכופלים ב־$${a}$ כל אחד מהם:` }, { m: `${a} * ${near} ${up ? '+' : '-'} ${a} * ${d}` }, { m: `${a * near} ${up ? '+' : '-'} ${a * d} = ${r}` }],
    });
  }
  if (t === 'neg' || t === 'negMinus') {
    const a = rnd(2, 6), b = other(a, 2, 9), s = t === 'neg' ? 1 : -1, op = s > 0 ? '+' : '-', A = lin(-a, -s * a * b, v);
    return o(`-${a}(${v} ${op} ${b})`, A, {
      known: [{ v: lin(-a, s * a * b, v), msg: s > 0 ? `המינוס כופל גם את ${b}: שלילי כפול חיובי נותן שלילי.` : 'שלילי כפול שלילי נותן חיובי, ולכן האיבר השני חיובי.' }, { v: lin(-a, s * b, v), msg: `ה־${a} והמינוס שלפניו כופלים את כל מה שבסוגריים, גם את ${b}.` }, { v: lin(a, s * a * b, v), msg: 'לפני הסוגריים יש מינוס, וגם הוא כופל.' }, { v: lin(a, -s * a * b, v), msg: `גם ${v} נכפל במינוס.` }],
      hints: [`כופלים ב־$-${a}$ כל אחד מהאיברים שבסוגריים, ושמים לב לסימנים.`, `האיבר הראשון הוא $-${a}${v}$. עכשיו האיבר השני:\n$-${a} * ${neg(s * b)} = ${-s * a * b}$`],
      solution: [{ t: `כופלים ב־$-${a}$ את האיבר הראשון:` }, { m: `-${a} * ${v} = -${a}${v}` }, { t: 'ואת האיבר השני:' }, { m: `-${a} * ${neg(s * b)} = ${-s * a * b}` }, { t: 'ביחד:' }, { m: `-${a}${v} ${sg(-s * b)} ${a * b}` }], answerText: `-${a}${v} ${sg(-s * b)} ${a * b}`,
    });
  }
  if (t === 'reverse') {
    const a = rnd(2, 7), b = rnd(2, 9), up = pick([true, false]), op = up ? '+' : '-';
    return num({
      prompt: `איזה מספר צריך לבוא במקום סימן השאלה?\n$${a}${v} ${op} ${a * b} = ${a}(${v} ${op} ?)$`, label: 'המספר:', answer: b, check: { val: `${a * b} / ${a}` },
      known: [{ v: a * b, msg: `אם פותחים את הסוגריים, ה־${a} כופל גם את המספר הזה. כמה צריך להיות שם כדי שייצא ${a * b}?` }, { v: a * b - a, msg: `מחלקים ב־${a}, ולא מחסרים.` }],
      hints: [`אם פותחים את הסוגריים, $${a}$ כופל את המספר החסר, וצריך לצאת $${a * b}$.`, `$${a}$ כפול איזה מספר זה $${a * b}$?`],
      solution: [{ t: `$${a}$ כפול המספר החסר הוא $${a * b}$, ולכן:` }, { m: `${a * b} : ${a} = ${b}` }],
    });
  }
  if (t === 'three') {
    const a = rnd(2, 5), c = other(a, 2, 4), b = other(a, 2, 9), l = pick([[[c, 'x'], [1, 'y'], [b]], [[1, 'x'], [c, 'y'], [b]], [[1, 'x'], [c, 'y'], [-b]]]), A = new Poly({ x: a * l[0][0], y: a * l[1][0], '': a * l[2][0] }), e = `${a}(${expr(l)})`, first = new Poly({ x: a * l[0][0], y: l[1][0], '': l[2][0] });
    return shortq({
      prompt: `פתחו את הסוגריים:\n$${e}$`, answer: A, check: { same: e }, expr: { vars: ['x', 'y'] },
      known: [{ v: first, msg: `ה־${a} כופל כל אחד משלושת האיברים, ולא רק את הראשון.` }, { v: A.add(new Poly({ '': l[2][0] - a * l[2][0] })), msg: `כופלים ב־${a} גם את המספר ${b}.` }],
      hints: ['יש בסוגריים שלושה איברים, והמספר שלפני הסוגריים כופל כל אחד מהם.', `כותבים את הכפל של כל איבר:\n$${a} * ${expr([l[0]])} + ${a} * ${expr([l[1]])} ${sg(l[2][0])} ${a} * ${b}$`],
      solution: [{ t: `כופלים ב־$${a}$ כל אחד משלושת האיברים:` }, { m: `${a} * ${expr([l[0]])} + ${a} * ${expr([l[1]])} ${sg(l[2][0])} ${a} * ${b}` }, { m: fmt(A) }],
    });
  }
  // sign: מינוס לפני סוגריים, בלי מספר
  const b = rnd(2, 12), s = pick([1, -1]), op = s > 0 ? '+' : '-', A = lin(-1, -s * b, v), res = s > 0 ? `-${v} - ${b}` : `-${v} + ${b}`;
  return o(`-(${v} ${op} ${b})`, A, {
    known: [{ v: lin(-1, s * b, v), msg: `המינוס שייך לכל מה שבסוגריים, ולכן גם הסימן של ${b} מתהפך.` }, { v: lin(1, s * b, v), msg: 'לפני הסוגריים יש מינוס, והוא הופך את הסימן של כל איבר.' }],
    hints: ['מינוס לפני סוגריים הוא כמו כפל ב־$-1$: הוא הופך את הסימן של כל אחד מהאיברים.', `$${v}$ נהפך ל־$-${v}$. ומה קורה לסימן של $${b}$?`],
    solution: [{ t: 'המינוס הופך את הסימן של כל אחד מהאיברים שבסוגריים:' }, { m: res }], answerText: res,
  });
}

/* ======================================================================
   9 · סוגריים וכינוס ביחד
   ====================================================================== */
// parts: [מקדם, אות?] לאיבר רגיל, או { k, in: [[c, v], [b]] } לסוגריים שכפולים ב־k
function expandQ({ parts, prompt, known = [], visual, extraHint }) {
  const one = p => (Array.isArray(p) ? expr([p]) : `${p.k === 1 ? '' : p.k === -1 ? '-' : p.k}(${expr(p.in)})`);
  const join = l => l.reduce((s, x) => (s === '' ? x : x.startsWith('-') ? `${s} - ${x.slice(1)}` : `${s} + ${x}`), '');
  const e = join(parts.map(one)), open = parts.flatMap(p => (Array.isArray(p) ? [p] : p.in.map(([c, v]) => [c * p.k, v]))), sum = v => open.filter(t => t[1] === v).reduce((s, t) => s + t[0], 0);
  const v = open.find(t => t[1])[1], xs = open.filter(t => t[1]), ns = open.filter(t => !t[1]), A = lin(sum(v), sum(undefined), v), r = fmt(A), br = parts.filter(p => !Array.isArray(p));
  const wrong = []; // לא כפלו את האיבר השני, או טעו בסימן שלו
  for (const p of br) {
    const [c2] = p.in[1];
    if (abs(p.k) > 1) wrong.push({ v: A.add(lin(0, c2 * Math.sign(p.k) - c2 * p.k)), msg: `ה־${abs(p.k)} שלפני הסוגריים כופל גם את ${abs(c2)}.` });
    if (p.k < 0) wrong.push({ v: A.add(lin(0, -2 * c2 * p.k)), msg: `לפני הסוגריים ${br.length > 1 ? (p === br[0] ? 'הראשונים ' : 'השניים ') : ''}יש מינוס, והוא הופך גם את הסימן של ${abs(c2)}.` });
  }
  return shortq({
    prompt: prompt || `פתחו את הסוגריים, וכנסו איברים דומים:\n$${e}$`, visual, answer: A, check: { same: e }, expr: { vars: [v] }, known: [...known, ...wrong],
    hints: [
      `קודם פותחים את הסוגריים${br.length > 1 ? ', כל אחד לחוד' : br[0].k < 0 ? ', יחד עם המינוס שלפניהם' : ''}:\n$${one(br[0])} = ${expr(br[0].in.map(([c, w]) => [c * br[0].k, w]))}$`,
      ...(br.length > 1 ? [`ובסוגריים השניים${br[1].k < 0 ? ', יחד עם המינוס שלפניהם' : ''}:\n$${one(br[1])} = ${expr(br[1].in.map(([c, w]) => [c * br[1].k, w]))}$`] : []),
      ...(extraHint ? [extraHint] : []),
      `עכשיו מכנסים איברים דומים:\n$${expr(open)}$`,
    ],
    solution: [
      { t: `פותחים את הסוגריים${br.some(p => p.k < 0) ? '. שימו לב למינוס שלפני הסוגריים, הוא כופל את כל מה שבתוכם' : ''}:` }, { m: expr(open) },
      { t: xs.length < 2 ? 'מחשבים את המספרים:' : ns.length < 2 ? `מכנסים את האיברים עם $${v}$:` : `מכנסים את האיברים עם $${v}$, ומחשבים את המספרים:` }, ...(xs.length > 1 ? [{ m: `${expr(xs)} = ${expr([[sum(v), v]])}` }] : []), ...(ns.length > 1 ? [{ m: `${expr(ns)} = ${sum(undefined)}` }] : []),
      { t: 'ביחד:' }, { m: r },
    ],
  });
}
function expand(level, ctx = {}) {
  const t = kind(ctx, `x${level}`, [['thenX', 'thenNum', 'numThen'], ['twoP', 'lessX', 'minusIn', 'numThen2', 'cinema'], ['minusP', 'justMinus', 'twoMinus', 'value', 'minusP2']][level - 1]);
  const v = level === 1 ? 'x' : pick(['x', 'x', 'x', 'n', 'y', 'a']), P = (k, b, c = 1) => ({ k, in: [[c, v], [b]] });
  if (t === 'thenX') return expandQ({ parts: [P(rnd(2, 6), rnd(2, 7)), [rnd(2, 6), v]] });
  if (t === 'thenNum') { const a = rnd(2, 6), b = rnd(2, 7), c = rnd(2, 9); return expandQ({ parts: [P(a, b), [c]], known: [{ v: lin(a, a * (b + c), v), msg: `ה־${a} כופל רק את מה שבסוגריים. את ${c} מוסיפים פעם אחת.` }] }); }
  if (t === 'numThen' || t === 'numThen2') { const c = rnd(2, 9), a = rnd(2, 5), b = t === 'numThen' ? rnd(2, 7) : -rnd(2, 7); return expandQ({ parts: [[c], P(a, b)], known: [{ v: lin(c + a, (c + a) * b, v), msg: `קודם כופלים את הסוגריים ב־${a}, ורק אחר כך מוסיפים את ${c}.` }] }); }
  if (t === 'twoP') { const a = rnd(2, 5), b = rnd(1, 6); return expandQ({ parts: [P(a, b), P(other(a, 2, 5), pick([1, 1, -1]) * other(b, 1, 6))] }); }
  if (t === 'lessX') { const a = rnd(3, 7); return expandQ({ parts: [P(a, rnd(2, 6)), [-rnd(1, a - 1), v]] }); }
  if (t === 'minusIn') return expandQ({ parts: [P(rnd(2, 6), -rnd(2, 6)), [rnd(2, 6), v]] });
  if (t === 'cinema') {
    const a = rnd(3, 6), b = pick([8, 10, 12, 15]);
    const q = expandQ({ parts: [{ k: a, in: [[1, 'x'], [b]] }, [1, 'x']], prompt: `כרטיס לסרט עולה $x$ ₪, ופופקורן עולה $${b}$ ₪. $${a}$ חברים קנו, כל אחד, כרטיס ופופקורן, וחבר נוסף קנה רק כרטיס. כתבו את הביטוי הכי קצר למה ששילמו כולם ביחד.`, known: [{ v: lin(a + 1, (a + 1) * b), msg: 'החבר הנוסף קנה רק כרטיס, בלי פופקורן.' }, { v: lin(a, a * b), msg: 'לא לשכוח את החבר הנוסף, שקנה רק כרטיס.' }] });
    return { ...q, hints: [`$${a}$ החברים שילמו $${a}(x + ${b})$. והחבר הנוסף?`, `ביחד זה $${a}(x + ${b}) + x$. עכשיו פותחים את הסוגריים:\n$${a}x + ${a * b} + x$`], solution: [{ t: `$${a}$ החברים שילמו $${a}(x + ${b})$, והחבר הנוסף שילם $x$. ביחד:` }, { m: `${a}(x + ${b}) + x` }, ...q.solution] };
  }
  if (t === 'minusP' || t === 'minusP2') {
    const a = rnd(2, 5), b = rnd(2, 6), num1 = t === 'minusP', c = num1 ? a * b + rnd(1, 12) : a + rnd(1, 5);
    return expandQ({ parts: [num1 ? [c] : [c, v], P(-a, pick([1, 1, -1]) * b)], known: num1 ? [{ v: lin(c - a, (c - a) * b, v), msg: `קודם כופלים את הסוגריים ב־${a}, ורק אחר כך מחסרים מ־${c}.` }] : [] });
  }
  if (t === 'justMinus') { const c = rnd(3, 9); return expandQ({ parts: [[c, v], P(-1, pick([1, -1]) * rnd(2, 9))], extraHint: 'מינוס לפני סוגריים הופך את הסימן של כל אחד מהאיברים שבתוכם.' }); }
  if (t === 'twoMinus') { const a = rnd(3, 6), c = rnd(2, a - 1); return expandQ({ parts: [P(a, rnd(1, 6)), P(-c, pick([1, -1]) * rnd(1, 6))] }); }
  // value: קודם מפשטים, ואז מציבים
  const a = rnd(3, 6), b = rnd(2, 6), d = a - 1, x = pick([10, 20, 50, 100]) - a * b, X = x > 1 ? x : 100 - a * b, r = X + a * b, e = `${a}(x + ${b}) - ${d}x`;
  return num({
    prompt: `קצרו קודם את הביטוי $${e}$, ואז חשבו אותו כאשר $x = ${X}$.`, answer: r, check: { val: `${a} * (${X} + ${b}) - ${d} * ${X}` },
    known: [{ v: X + b, msg: `ה־${a} כופל גם את ${b}.` }, { v: a * (X + b), msg: `זה רק הכפל של הסוגריים. עוד לא הורדתם ${d} פעמים x.` }],
    hints: [`פותחים את הסוגריים:\n$${a}x + ${a * b} - ${d}x$`, `מכנסים איברים דומים, ונשאר ביטוי קצר: $x + ${a * b}$. עכשיו מציבים.`],
    solution: [{ t: 'פותחים את הסוגריים:' }, { m: `${a}x + ${a * b} - ${d}x` }, { t: 'מכנסים איברים דומים:' }, { m: `x + ${a * b}` }, { t: `ורק עכשיו מציבים $${X}$ במקום $x$:` }, { m: `${X} + ${a * b} = ${r}` }],
  });
}

/* ======================================================================
   הסברים כתובים
   ====================================================================== */
const VARIABLE_LESSON = [
  { t: 'מחברת אחת עולה $8$ ₪. כמה משלמים? זה תלוי במספר המחברות:' },
  { table: { head: ['מספר המחברות', 'המחיר בשקלים'], rows: [['$1$', '$8 * 1$'], ['$2$', '$8 * 2$'], ['$3$', '$8 * 3$'], ['$x$', '$8 * x$']] } },
  { t: 'האות $x$ היא **משתנה**: היא באה במקום מספר, והמספר הזה יכול להשתנות. $8 * x$ הוא **ביטוי אלגברי**.' },
  { h: 'איך כותבים?' },
  { t: 'כותבים קודם את המספר ואחריו את האות, בלי סימן הכפל:' },
  { m: '8 * x = 8x' },
  { table: { head: ['הביטוי', 'מה עושים למספר $x$'], rows: [['$3x$', 'כופלים אותו ב־$3$'], ['$x + 3$', 'מוסיפים לו $3$'], ['$x - 3$', 'מורידים ממנו $3$'], ['${x/3}$', 'מחלקים אותו ב־$3$']] } },
  { h: 'אותה אות, אותו מספר' },
  { t: 'כשמחברים את אותה אות כמה פעמים, אפשר לכתוב כפל:' },
  { svg: tiles([{ x: 1 }, { x: 1 }, { x: 1 }, { x: 1 }]) },
  { m: 'x + x + x + x = 4x' },
  { t: 'ו־$x$ לבד הוא פעם אחת $x$. לא כותבים את ה־$1$:' },
  { m: '1 * x = x' },
  { h: 'שימו לב' },
  { t: 'אם $x$ הוא $4$, אז $3x$ הוא $3$ כפול $4$, ולא $34$:' },
  { m: '3 * 4 = 12' },
];
const SUBST_LESSON = [
  { t: 'הביטוי $3x + 5$ אומר מה לעשות: לוקחים מספר, כופלים אותו ב־$3$, ומוסיפים $5$. כשיודעים איזה מספר הוא $x$, אפשר לחשב.' },
  { h: 'איך מציבים?' },
  { t: 'כותבים את המספר במקום האות. למשל, כש־$x$ הוא $4$:' },
  { svg: swapCards(['3', '*', 'x', '+', '5'], { x: 4 }) },
  { t: 'בין $3$ ל־$x$ יש סימן כפל שלא כותבים. אחרי שמציבים מספר, חייבים לכתוב אותו.' },
  { t: 'עכשיו מחשבים לפי סדר הפעולות, קודם כפל ואחר כך חיבור:' },
  { m: '3 * 4 + 5' },
  { m: '12 + 5 = 17' },
  { h: 'כשיש סוגריים' },
  { t: 'קודם מחשבים את מה שבתוך הסוגריים. למשל, $2(x + 3)$ כש־$x$ הוא $4$:' },
  { m: '2 * (4 + 3)' },
  { m: '2 * 7 = 14' },
  { h: 'כשיש קו של שבר' },
  { t: 'קו של שבר הוא חילוק. למשל, ${x/2} + 1$ כש־$x$ הוא $10$:' },
  { m: '{10/2} + 1' },
  { m: '5 + 1 = 6' },
  { h: 'כשהאות מופיעה פעמיים, וכשיש שתי אותיות' },
  { t: 'אותה אות היא אותו מספר בכל הביטוי. למשל, $2x + x$ כש־$x$ הוא $5$:' },
  { m: '2 * 5 + 5 = 15' },
  { t: 'לכל אות יש מספר משלה. למשל, $2a + b$ כש־$a$ הוא $3$ ו־$b$ הוא $4$:' },
  { m: '2 * 3 + 4 = 10' },
];
const NEG_LESSON = [
  { t: 'בסרטון מציבים מספרים בביטוי $x + 5$. כש־$x$ הוא $1$ יוצא $6$, וכש־$x$ הוא $-7$ יוצא:' },
  { m: '-7 + 5 = -2' },
  { h: 'שמים סוגריים' },
  { t: 'כשיש סימן לפני המספר השלילי, כותבים את המספר בסוגריים. למשל, $2x + 5$ כש־$x$ הוא $-3$:' },
  { svg: swapCards(['2', '*', 'x', '+', '5'], { x: -3 }) },
  { t: 'קודם כפל, ואחר כך חיבור:' },
  { m: '2 * (-3) + 5' },
  { m: '-6 + 5 = -1' },
  { svg: hopLine(-6, 5) },
  { h: 'כשיש מינוס לפני האות' },
  { t: 'המינוס שבביטוי נשאר, והמספר השלילי בא אחריו עם המינוס שלו. למשל, $4 - x$ כש־$x$ הוא $-6$:' },
  { m: '4 - (-6) = 4 + 6 = 10' },
  { t: 'ובביטוי $-x$, כש־$x$ הוא $-7$, יוצא המספר הנגדי:' },
  { m: '-(-7) = 7' },
  { h: 'קודם כפל' },
  { t: 'למשל, $5 - 3x$ כש־$x$ הוא $-2$:' },
  { m: '5 - 3 * (-2)' },
  { m: '5 - (-6)' },
  { t: 'לחסר מספר שלילי זה כמו לחבר:' },
  { m: '5 + 6 = 11' },
];
const WORDS_LESSON = [
  { h: '"ב־" או "פי"?' },
  { table: { head: ['במילים', 'הביטוי'], rows: [['גדול **ב־**$5$ מ־$x$', '$x + 5$'], ['קטן **ב־**$5$ מ־$x$', '$x - 5$'], ['גדול **פי** $5$ מ־$x$', '$5x$'], ['קטן **פי** $5$ מ־$x$', '${x/5}$'], ['חצי מ־$x$', '${x/2}$']] } },
  { t: '"ב־" מתאים לחיבור ולחיסור, ו"פי" מתאים לכפל ולחילוק.' },
  { h: 'מסיפור לביטוי' },
  { t: 'בנסיעה במונית משלמים $12$ ₪ בהתחלה, ועוד $4$ ₪ על כל קילומטר. כמה עולה נסיעה של $x$ קילומטרים?' },
  { t: 'לא בטוחים? מנסים קודם עם מספר. בנסיעה של $10$ קילומטרים היינו מחשבים:' },
  { m: '4 * 10 + 12' },
  { t: 'עכשיו כותבים $x$ במקום $10$, ומשמיטים את סימן הכפל:' },
  { m: '4x + 12' },
  { t: 'מה שחוזר שוב ושוב ($4$ ₪ לכל קילומטר) כופל את האות. מה שקורה רק פעם אחת ($12$ ₪ בהתחלה) נשאר לבד.' },
  { h: 'גם מציור' },
  { t: 'היקף הוא הסכום של כל הצלעות. במלבן הזה:' },
  { svg: figure(SHAPES.rect, ['x', 5, 'x', 5], 'מלבן שהצלעות שלו הן x ו־5') },
  { m: 'x + 5 + x + 5 = 2x + 10' },
  { h: 'מתי צריך סוגריים?' },
  { t: 'כשכופלים תוצאה של חיבור או חיסור. למשל, כרטיס לסרט עולה $x$ ₪, ופופקורן עולה $10$ ₪. חבר אחד משלם $x + 10$, ושלושה חברים משלמים פי $3$:' },
  { m: '3(x + 10)' },
  { t: 'בלי הסוגריים, $3x + 10$ הוא המחיר של שלושה כרטיסים ורק פופקורן אחד.' },
];
const PATTERN_LESSON = [
  { t: 'בונים שורה של ריבועים מגפרורים:' },
  { svg: patternPic('sq', [1, 2, 3]) },
  { table: { head: ['מספר הצורה', '$1$', '$2$', '$3$', '$4$'], rows: [['גפרורים', '$4$', '$7$', '$10$', '$13$']] } },
  { t: 'בכל צורה נוספים $3$ גפרורים. ולפני כולם יש גפרור אחד שפותח את השורה. בציור הוא צבוע בצבע אחר:' },
  { svg: patternPic('sq', [1, 2, 3], { hl: true }) },
  { t: 'בצורה מספר $n$ הוספנו $n$ פעמים $3$ גפרורים, ועוד הגפרור שפותח את השורה:' },
  { m: '3n + 1' },
  { t: 'בודקים בצורה שכבר ספרנו, למשל צורה $3$:' },
  { m: '3 * 3 + 1 = 10' },
  { h: 'למה זה טוב?' },
  { t: 'אפשר לדעת כמה גפרורים יש בצורה מספר $100$, בלי לצייר אותה:' },
  { m: '3 * 100 + 1 = 301' },
  { h: 'איך מוצאים את הביטוי?' },
  { t: '**קודם:** בכמה גדל המספר בכל צורה? המספר הזה כופל את $n$.' },
  { t: '**אחר כך:** מה צריך להוסיף או להוריד, כדי שגם צורה $1$ תתאים?' },
];
const EQUIV_LESSON = [
  { t: 'למשל, הביטויים $2(x + 3)$ ו־$2x + 6$ **שווים**. כל מספר שמציבים במקום $x$ נותן בשניהם אותה תוצאה:' },
  { table: { head: ['$x$', '$1$', '$2$', '$5$'], rows: [['$2(x + 3)$', '$8$', '$10$', '$16$'], ['$2x + 6$', '$8$', '$10$', '$16$']] } },
  { m: '2(x + 3) = 2x + 6' },
  { h: 'איך מגלים שביטויים לא שווים?' },
  { t: 'מספיק מספר אחד שנותן תוצאות שונות. למשל, $x + 4$ ו־$4x$ כש־$x$ הוא $2$. בביטוי הראשון:' },
  { m: '2 + 4 = 6' },
  { t: 'ובשני:' },
  { m: '4 * 2 = 8' },
  { t: 'התוצאות שונות, ולכן הביטויים לא שווים.' },
  { h: 'איך יודעים שביטויים שווים תמיד?' },
  { t: 'כאן מספר אחד לא מספיק. הביטויים $x + 2$ ו־$3x$ נותנים אותה תוצאה כש־$x$ הוא $1$: בשניהם יוצא $3$. אבל כש־$x$ הוא $2$, יוצא בראשון $4$ ובשני $6$.' },
  { t: 'לכן מחפשים סיבה. למשל, את ההיקף של המלבן הזה אפשר לכתוב בשלוש דרכים:' },
  { svg: figure(SHAPES.rect, ['x', 4, 'x', 4], 'מלבן שהצלעות שלו הן x ו־4') },
  { m: 'x + 4 + x + 4' },
  { m: '2x + 8' },
  { m: '2(x + 4)' },
  { t: 'זה אותו היקף, ולכן שלושת הביטויים שווים תמיד.' },
];
const COLLECT_LESSON = [
  { t: 'בביטוי $3x + 2 + 2x + 1$ יש ארבעה **איברים**, משני סוגים. מחברים כל סוג לחוד:' },
  { svg: tiles([{ x: 3 }, { n: 2 }, { x: 2 }, { n: 1 }], { labels: true }) },
  { m: '3x + 2x + 2 + 1' },
  { m: '5x + 3' },
  { t: 'זה הביטוי הכי קצר. $5x + 3$ הוא לא $8x$, כי $x$ ומספר הם סוגים שונים. אפשר לבדוק: כש־$x$ הוא $2$, הביטוי $5x + 3$ נותן $13$, אבל $8x$ נותן $16$.' },
  { h: 'הסימן הולך עם האיבר' },
  { t: 'כשמשנים את הסדר, כל איבר לוקח איתו את הסימן שלפניו:' },
  { m: '7x - 2 - 3x + 6' },
  { m: '7x - 3x - 2 + 6' },
  { m: '4x + 4' },
  { h: 'כש־$x$ לבד' },
  { t: 'המספר שלפני האות נקרא **מקדם**. ל־$x$ לבד אין מספר, והמקדם שלו הוא $1$:' },
  { m: 'x + 4x = 5x' },
  { h: 'כשיש שתי אותיות' },
  { t: 'גם $a$ ו־$b$ הם סוגים שונים, ולכן מחברים כל אות לחוד:' },
  { m: '2a + 3b + 4a = 6a + 3b' },
];
const DISTRIB_LESSON = [
  { t: 'השטח של מלבן הוא האורך שלו כפול הרוחב שלו. במלבן הזה הצלע העליונה היא $x + 2$ והצלע שבצד היא $3$, ולכן השטח הוא $3(x + 2)$. אפשר גם לחשב את השטח של כל חלק לחוד, ולחבר:' },
  { svg: areaModel(3, ['x', 2]) },
  { m: '3(x + 2) = 3x + 6' },
  { t: 'זה **חוק הפילוג** (קוראים לו גם תכונת הפילוג): המספר שלפני הסוגריים כופל כל אחד מהאיברים שבתוכם.' },
  { svg: arcs(['3', '(', 'x', '+', '2', ')'], 0, [2, 4]) },
  { h: 'טעות נפוצה' },
  { t: 'לפעמים כופלים רק את האיבר הראשון, וכותבים $3x + 2$. בודקים עם מספר, למשל כש־$x$ הוא $1$. עם הסוגריים יוצא:' },
  { m: '3 * (1 + 2) = 9' },
  { t: 'ובביטוי $3x + 2$ יוצא משהו אחר:' },
  { m: '3 * 1 + 2 = 5' },
  { h: 'כשיש מינוס' },
  { t: 'מינוס שנמצא בתוך הסוגריים נשאר:' },
  { m: '4(x - 5) = 4x - 20' },
  { t: 'כשכופלים במספר שלילי, הסימן של כל איבר מתהפך:' },
  { m: '-2(x + 3) = -2x - 6' },
  { m: '-2(x - 3) = -2x + 6' },
];
const EXPAND_LESSON = [
  { t: 'קודם פותחים את הסוגריים:' },
  { svg: arcs(['3', '(', 'x', '+', '2', ')', '+', '4x'], 0, [2, 4]) },
  { m: '3(x + 2) + 4x = 3x + 6 + 4x' },
  { t: 'ואחר כך מכנסים איברים דומים:' },
  { m: '3x + 6 + 4x = 7x + 6' },
  { h: 'כשיש מספר לפני הכפל' },
  { t: 'בביטוי $5 + 2(x + 3)$ רק $2$ כופל את הסוגריים. לכן לא מחברים קודם $5$ ו־$2$, אלא פותחים סוגריים:' },
  { m: '5 + 2(x + 3) = 5 + 2x + 6' },
  { t: 'ומכנסים:' },
  { m: '5 + 2x + 6 = 2x + 11' },
  { h: 'כשיש מינוס לפני הסוגריים' },
  { t: 'כופלים ב־$2$ יחד עם המינוס שלפניו, ולכן הסימן של כל איבר מתהפך:' },
  { svg: arcs(['10', '-', '2', '(', 'x', '+', '3', ')'], 2, [4, 6], { join: 1 }) },
  { m: '10 - 2(x + 3) = 10 - 2x - 6' },
  { t: 'ומכנסים:' },
  { m: '10 - 2x - 6 = 4 - 2x' },
  { t: 'אותו דבר גם כשיש רק מינוס, בלי מספר:' },
  { m: '5x - (x - 4) = 5x - x + 4' },
  { m: '5x - x + 4 = 4x + 4' },
  { h: 'למה זה טוב?' },
  { t: 'בביטוי קצר קל יותר להציב. למשל, $3(x + 2) - 2x$ הוא בעצם $x + 6$. לכן כש־$x$ הוא $94$ רואים מיד שיוצא $100$.' },
];

/* ======================================================================
   ייצוא
   ====================================================================== */
export const GEN = Object.fromEntries(Object.entries({ variable, subst, substNeg, words, pattern, equiv, collect, distrib, expand }).map(([k, fn]) => [k, withNote(fn)]));
export const TEST_PLAN = [['variable', 3], ['subst', 3], ['substNeg', 3], ['words', 2], ['words', 3], ['pattern', 2], ['equiv', 2], ['collect', 3], ['distrib', 2], ['expand', 2]];
export const artE = () => `<div class="fd-bar">${areaModel(3, ['x', 2])}</div>`;
export const UNIT = {
  id: 'expressions-1',
  title: 'ביטויים אלגבריים',
  grade: 'כיתה ז׳',
  blurb: 'חישובים שיש בהם אות במקום מספר: מציבים מספר במקום האות, עוברים מסיפור לביטוי, מגלים חוקיות, ומקצרים ביטויים ארוכים.',
  prereq: { id: 'negatives-1', text: 'ביחידה הזו יש גם מספרים שליליים. מתקשים איתם? כדאי לעבור קודם על היחידה' },
  steps: [
    { title: 'מה זה משתנה?', gen: 'variable', about: 'יש מספרים שמשתנים, ויש מספרים שעוד לא יודעים. במקום מספר כזה אפשר לכתוב אות, והאות הזו נקראת **משתנה**. בסרטון מלצר מרוויח $10$ דולר בשעה ועוד טיפים, כלומר כסף שהלקוחות מוסיפים. הטיפים משתנים משעה לשעה, ולכן במקום המספר שלהם כותבים אות:\n$10 + t$', video: { id: 'QWZrdD07Fs8', title: 'משתנה אלגברי', dur: '3:17' }, lesson: VARIABLE_LESSON },
    { title: 'מציבים מספר במקום האות', gen: 'subst', about: 'כשיודעים איזה מספר צריך לבוא במקום האות, כותבים אותו במקומה ומחשבים. לזה קוראים **הצבה**. למשל, כמה שווה הביטוי $3x + 5$ כאשר $x$ הוא $4$?\n$3 * 4 + 5 = 17$', lesson: SUBST_LESSON },
    { title: 'מציבים מספר שלילי', gen: 'substNeg', about: 'גם מספר שלילי אפשר לכתוב במקום האות. כותבים אותו יחד עם המינוס שלו, בתוך סוגריים, כדי שהמינוס לא יתבלבל עם הסימן שלפניו. למשל, הביטוי $5 - 3x$ כאשר $x$ הוא $-2$:\n$5 - 3 * (-2) = 11$', video: { id: 'iHc1UOdBTwE', title: 'משתנים ביטויים ומשוואות', part: 'מ־0:22 עד 2:30', dur: '2:08', start: 22, end: 150 }, lesson: NEG_LESSON },
    { title: 'ממילים לביטוי', gen: 'words', about: 'מתרגמים משפט או סיפור לביטוי. למשל, לדנה יש $x$ קלפים, ולאח שלה יש $3$ קלפים יותר. מספר הקלפים של האח הוא:\n$x + 3$', lesson: WORDS_LESSON },
    { title: 'מגלים חוקיות', gen: 'pattern', about: 'כשצורה גדלה תמיד באותו מספר, אפשר לכתוב ביטוי שמתאים לכל הצורות. בסרטון בונים שורה של בתים: הבית הראשון צריך $6$ מקלות, וכל בית נוסף עוד $5$. לכן ב־$n$ בתים יש:\n$5n + 1$', video: { id: 's_WukUp4KGQ', title: 'סדרת תבניות - 2', dur: '4:54' }, lesson: PATTERN_LESSON },
    { title: 'ביטויים שווים', gen: 'equiv', about: 'ביטויים שווים נותנים אותה תוצאה לכל מספר שנציב. $x + x + x$ ו־$3x$ שווים תמיד. $x + 3$ ו־$3x$ לא שווים.', lesson: EQUIV_LESSON },
    { title: 'כינוס איברים דומים', gen: 'collect', about: 'בביטוי ארוך יש לפעמים כמה חלקים מאותו סוג: כמה חלקים עם $x$, וכמה מספרים לבד. כל חלק כזה נקרא **איבר**, וחלקים מאותו סוג נקראים **איברים דומים**. מחברים כל סוג לחוד, ומקבלים ביטוי קצר יותר ששווה לביטוי הארוך. למשל:\n$2x + 1 + 7x + 5 = 9x + 6$', video: { id: 'pLpjvbk2Tx8', title: 'איחוד ביטויים 1', dur: '4:32' }, lesson: COLLECT_LESSON },
    { title: 'חוק הפילוג', gen: 'distrib', about: 'המספר שלפני הסוגריים כופל כל אחד מהאיברים שבתוכם. בסרטון רואים את זה עם מספרים, וזה עובד גם עם אותיות. למשל:\n$4(8 + 3) = 4 * 8 + 4 * 3$\n$3(x + 2) = 3x + 6$', video: { id: 'EK-BZ9Vt9ck', title: 'חוק הפילוג (מתוקן)', dur: '5:03' }, lesson: DISTRIB_LESSON },
    { title: 'סוגריים וכינוס ביחד', gen: 'expand', about: 'קודם פותחים את הסוגריים, ואחר כך מכנסים איברים דומים. למשל:\n$3(x + 2) + 4x = 7x + 6$', lesson: EXPAND_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: 10, pass: 8 },
};
