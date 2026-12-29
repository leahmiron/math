// percent.js · שתי יחידות: "אחוזים" (כיתות ו׳–ז׳) ו"הנחות, התייקרויות ושינוי באחוזים" (כיתות ז׳–ח׳).
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בסרטונים ובאותם מונחים.
// ברמזים ובפתרונות מראים קודם דרך קצרה בראש (10%, 5%, חצי, רבע), ואחר כך גם כפל בשבר עשרוני, כמו בסרטון.
// סימון מתמטי בתוך טקסט: $...$.  שבר: {מונה/מכנה}.  כפל: *.  חילוק: :.
// תשובה באחוזים (pct): כותבים רק את המספר, וסימן האחוז מופיע ליד התיבה.

import { rnd, pick, shuffle, Q, make } from './exercises.js';
import { D, dq, grid100, grids } from './decimals.js';
import { shape } from './fractions.js';

/* ======================================================================
   עזרים
   ====================================================================== */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const F = (n, d = 1) => new Q(n, d);
const fr = (n, d) => `{${n}/${d}}`;
const P = p => `${D(p)}%`; // 35 ← "35%"
// מחיר: שתי ספרות אחרי הנקודה כשיש אגורות. 12.6 ← "12.60"
function money(v) { const s = D(v); if (!s.includes('.')) return s; const [i, f] = s.split('.'); return f.length >= 2 ? s : `${i}.${f}0`; }
const J = v => { const q = Q.of(v); return q.d === 1 ? `${q.n}` : `(${q.n}/${q.d})`; }; // לבדיקה האוטומטית
const decs = v => { const s = D(v); return s.includes('.') ? s.split('.')[1].length : 0; };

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

const KIDS = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
const kid = () => { const k = pick(KIDS); return { n: k[0], f: !!k[1] }; };
const g = (p, m, f) => (p.f ? f : m);
// מוצר שהמחיר הזה הגיוני בשבילו: [שם, ממחיר, עד מחיר]
const GOODS = [['מחברת', 5, 25], ['כריך', 10, 45], ['ספר', 20, 120], ['כדור', 20, 150], ['משחק', 20, 250], ['חולצה', 30, 200], ['תיק', 60, 400], ['זוג נעליים', 100, 500], ['מעיל', 120, 800], ['שעון', 60, 800], ['טלפון', 400, 3000]];
const itemFor = v => { const x = Q.of(v).valueOf(); return pick(GOODS.filter(([, lo, hi]) => x >= lo && x <= hi))[0]; };

/* ---------- סוגי תשובות ---------- */
const NOTE_DEC = 'מספר עשרוני כותבים עם נקודה, למשל 0.75.';
const NOTE_FRAC = 'כתבו שבר, למשל 3/4.';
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
// מספר (שלם או עשרוני): כמה ילדים, מהו המספר... כשסופרים דברים שלמים, אין מקש נקודה
const COUNT = /^(ריבועים|תלמידים|שאלות|עמודים|מיליליטר):$/;
function num(o) {
  const a = Q.of(o.answer), { isMoney, ...rest } = o;
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, dot: true, noKeys: COUNT.test(o.label), ...rest, answer: a, answerText: isMoney ? money(a) : D(a), known: knownOf(o.known, a), want: { form: 'dec' } });
}
// מחיר בשקלים: הסימן ₪ ליד התיבה. מחיר כותבים עם שתי ספרות אחרי הנקודה, ולכן אחרי החישוב האחרון (356.5) כתוב גם: "כלומר, 356.50 ₪."
function shekel(o) {
  const a = Q.of(o.answer), s = money(a), solution = [...o.solution];
  if (s !== D(a) && !JSON.stringify(solution).includes(s)) solution.splice(solution.map(l => !!l.m).lastIndexOf(true) + 1, 0, { t: `כלומר, $${s}$ ₪.` });
  return num({ suffix: '₪', isMoney: true, ...o, solution });
}
// תשובה באחוזים
function pctIn(o) {
  const a = Q.of(o.answer);
  const auto = { v: a.div(100), msg: 'כתבתם שבר עשרוני. כאן כותבים כמה אחוזים, כלומר מספר גדול פי 100.' };
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, dot: true, pct: true, ...o, answer: a, answerText: D(a), known: knownOf([...(o.known || []), auto], a), want: { form: 'dec' } });
}
const pctN = o => pctIn({ noKeys: true, ...o }); // אחוזים שתמיד יוצאים מספר שלם
// שבר פשוט, מצומצם עד הסוף
function frac(o) {
  const a = Q.of(o.answer);
  return make({ label: 'התשובה:', labelDir: 'rtl', noMinus: true, note: NOTE_FRAC, ...o, answer: a, known: knownOf(o.known, a), want: { simplest: 'nudge' } });
}
const cho = o => make({ kind: 'choice', choiceMath: true, ...o });
const choT = o => make({ kind: 'choice', ...o });

/* ---------- דרכים לחשב ---------- */
// "כמה זה p% מ־N?" בדרך קצרה בראש: חצי, רבע, עשירית, 10% ו־5%, או 1%
function shortWay(p, N) {
  p = Q.of(p); N = Q.of(N);
  const pv = p.valueOf(), n = D(N), r = N.mul(p).div(100), R = D(r), ten = N.div(10), T = D(ten);
  const one = (txt, by) => ({ hint: `${txt}, ולכן מחלקים ב־$${by}$.`, steps: [{ t: `${txt}, ולכן מחלקים ב־$${by}$:` }, { m: `${n} : ${by} = ${R}` }] });
  if (pv === 50) return one('$50%$ זה חצי', 2);
  if (pv === 25) return one('$25%$ זה רבע', 4);
  if (pv === 20) return one('$20%$ זה חמישית', 5);
  if (pv === 10) return one('$10%$ זה עשירית', 10);
  if (pv === 1) return one('$1%$ זה מאית', 100);
  if (pv === 75) {
    const q = D(N.div(4));
    return { hint: '$75%$ זה שלושה רבעים: מחלקים ב־$4$, וכופלים ב־$3$.', steps: [{ t: '$75%$ זה שלושה רבעים. קודם רבע, כלומר מחלקים ב־$4$:' }, { m: `${n} : 4 = ${q}` }, { t: 'ושלושה רבעים זה פי $3$:' }, { m: `${q} * 3 = ${R}` }] };
  }
  if (pv === 5) {
    return { hint: '$5%$ זה חצי מ־$10%$. קודם מחשבים $10%$ (מחלקים ב־$10$), ואחר כך מחלקים ב־$2$.', steps: [{ t: `$10%$ מ־$${n}$:` }, { m: `${n} : 10 = ${T}` }, { t: '$5%$ זה חצי מזה:' }, { m: `${T} : 2 = ${R}` }] };
  }
  if (pv % 10 === 0 && pv < 100) {
    const k = pv / 10;
    return { hint: `קודם מחשבים $10%$: מחלקים ב־$10$. ו־$${pv}%$ זה פי $${k}$.`, steps: [{ t: `$10%$ מ־$${n}$:` }, { m: `${n} : 10 = ${T}` }, { t: `ו־$${pv}%$ זה פי $${k}$:` }, { m: `${T} * ${k} = ${R}` }] };
  }
  if (pv % 10 === 5 && pv < 100) {
    const k = (pv - 5) / 10, H = D(ten.div(2)), B = D(ten.mul(k));
    return {
      hint: `$${pv}%$ זה $${pv - 5}%$ ועוד $5%$. קודם מחשבים $10%$ (מחלקים ב־$10$), ו־$5%$ זה חצי מזה.`,
      steps: [{ t: `$10%$ מ־$${n}$:` }, { m: `${n} : 10 = ${T}` }, ...(k > 1 ? [{ t: `$${pv - 5}%$ זה פי $${k}$:` }, { m: `${T} * ${k} = ${B}` }] : []), { t: '$5%$ זה חצי מ־$10%$:' }, { m: `${T} : 2 = ${H}` }, { t: 'ומחברים:' }, { m: `${k > 1 ? B : T} + ${H} = ${R}` }],
    };
  }
  const O = D(N.div(100));
  return { hint: `קודם מחשבים $1%$: מחלקים ב־$100$. ו־$${P(p)}$ זה פי $${D(p)}$.`, steps: [{ t: `$1%$ מ־$${n}$:` }, { m: `${n} : 100 = ${O}` }, { t: `ו־$${P(p)}$ זה פי $${D(p)}$:` }, { m: `${O} * ${D(p)} = ${R}` }] };
}
// אותו חישוב בכפל אחד. video: כשבשלב יש סרטון שמראה את הדרך הזו
function decWay(p, N, video = true) {
  p = Q.of(p); N = Q.of(N);
  const f = D(p.div(100)), n = D(N), R = D(N.mul(p).div(100));
  return { hint: `${video ? 'או כמו בסרטון' : 'או בכפל אחד'}: כותבים את $${P(p)}$ כשבר עשרוני וכופלים:\n$${f} * ${n}$`, steps: [{ t: video ? 'ואפשר גם כמו בסרטון, בכפל אחד:' : 'ואפשר גם בכפל אחד:' }, { m: `${f} * ${n} = ${R}` }] };
}
function pctOfKnown(p, N) {
  const f = p.div(100);
  return [
    { v: N.mul(p), msg: `נראה שכפלתם ב־${D(p)} במקום ב־${D(f)}. אחוז הוא חלק מתוך 100, ולכן ${D(p)}% זה ${D(f)}.` },
    { v: N.mul(p).div(10), msg: `בדקו את השבר העשרוני: ${D(p)}% זה ${D(f)}, ולא ${D(p.div(10))}.` },
    { v: N.mul(p).div(1000), msg: `בדקו את השבר העשרוני: ${D(p)}% זה ${D(f)}, ולא ${D(p.div(1000))}.` },
    { v: N.sub(N.mul(f)), msg: `חישבתם את מה שנשאר, ${D(F(100).sub(p))}%. השאלה שואלת על ה־${D(p)}% עצמם.` },
  ];
}

// q% מהשלם הם Y, והשלם הוא X. עוברים דרך אחוז "נוח": 50%, 25%, 10%, 5% או 1%
const FRW = { 50: 'חצי', 25: 'רבע', 20: 'חמישית', 10: 'עשירית', 5: 'חלק אחד מתוך $20$', 1: 'מאית' };
function unitOf(q) {
  if (FRW[q]) return null; // q עצמו הוא שבר פשוט: השלם גדול פי 100/q
  if (q % 50 === 0) return 50;
  if (q % 10 === 0) return 10;
  if (q % 25 === 0) return 25;
  if (q % 5 === 0) return 5;
  return 1;
}
function wholeWay(q, Y, X, what = 'המספר כולו') {
  q = Q.of(q).valueOf(); Y = Q.of(Y); X = Q.of(X);
  const u = unitOf(q);
  if (!u) {
    const m = 100 / q;
    return {
      hint1: `$${q}%$ זה ${FRW[q]}, ולכן ${what} גדול פי $${m}$.`,
      hint2: `כלומר כופלים ב־$${m}$:\n$${D(Y)} * ${m}$`,
      steps: [{ t: `$${q}%$ זה ${FRW[q]}, ולכן ${what} גדול פי $${m}$:` }, { m: `${D(Y)} * ${m} = ${D(X)}` }],
    };
  }
  const k = q / u, uv = Y.div(k);
  return {
    hint1: `קודם מוצאים כמה הם $${u}%$. $${q}%$ זה פי $${k}$ מ־$${u}%$, ולכן מחלקים ב־$${k}$.`,
    hint2: `$${u}%$ הם $${D(uv)}$. ו־$100%$ הם פי $${100 / u}$.`,
    steps: [{ t: `$${q}%$ הם $${D(Y)}$. כדי לדעת כמה הם $${u}%$, מחלקים ב־$${k}$:` }, { m: `${D(Y)} : ${k} = ${D(uv)}` }, { t: `ו־$100%$ הם פי $${100 / u}$:` }, { m: `${D(uv)} * ${100 / u} = ${D(X)}` }],
  };
}
// a מתוך b באחוזים: שבר שהמכנה שלו 100, או חילוק
function pctWay(a, b) {
  const A = F(a * 100, b), gg = gcd(a, b), a1 = a / gg, b1 = b / gg;
  const chain = arr => arr.filter((x, i) => x !== arr[i - 1]).join(' = ');
  if (b === 100) return { hint2: `$${a}$ מתוך $100$ זה בדיוק $${a}%$.`, steps: [{ t: `$${a}$ מתוך $100$ זה בדיוק:` }, { m: `${fr(a, 100)} = ${a}%` }] };
  if (100 % b === 0) {
    const k = 100 / b;
    return { hint2: `מרחיבים, כלומר כופלים את המונה ואת המכנה ב־$${k}$:\n$${fr(a, b)} = ${fr(a * k, 100)}$`, steps: [{ t: 'מרחיבים את השבר כך שהמכנה יהיה $100$:' }, { m: `${fr(a, b)} = {${a} * ${k}/${b} * ${k}} = ${fr(a * k, 100)}` }, { t: `ו־$${a * k}$ מתוך $100$ זה:` }, { m: `${fr(a * k, 100)} = ${D(A)}%` }] };
  }
  if (100 % b1 === 0) {
    const k = 100 / b1, c = chain([fr(a, b), fr(a1, b1), fr(a1 * k, 100)]);
    return { hint2: `קודם מצמצמים, ואז מרחיבים:\n$${c}$`, steps: [{ t: k === 1 ? `מצמצמים ב־$${gg}$:` : `מצמצמים ב־$${gg}$, ואז מרחיבים כך שהמכנה יהיה $100$:` }, { m: c }, { t: `ו־$${a1 * k}$ מתוך $100$ זה:` }, { m: `${fr(a1 * k, 100)} = ${D(A)}%` }] };
  }
  const dec = F(a, b);
  return { hint2: `אפשר לחלק את החלק בשלם:\n$${a} : ${b} = ${D(dec)}$`, steps: [{ t: 'מחלקים את החלק בשלם:' }, { m: `${a} : ${b} = ${D(dec)}` }, { t: 'ומשבר עשרוני לאחוזים מזיזים את הנקודה שני מקומות ימינה:' }, { m: `${D(dec)} = ${D(A)}%` }] };
}

/* ======================================================================
   ציורים
   ====================================================================== */
const r1 = v => +v.toFixed(1);
const svgw = (w, h, body, aria, scale) => `<svg class="fp${scale ? ' nat' : ''}" viewBox="0 0 ${r1(w)} ${r1(h)}"${scale ? ` style="max-width:${Math.round(w * scale)}px"` : ''} role="img" aria-label="${aria}">${body}</svg>`;

// פס שמחולק ל־n חלקים שווים, on מהם צבועים. top: תווית מעל החלק הצבוע. bottom: תווית מתחת לפס כולו
function partsBar(n, on, o = {}) {
  const W = 360, x0 = 10, y = o.top ? 34 : 10, h = 42, c = W / n;
  let s = '';
  for (let i = 0; i < n; i++) s += `<rect class="${i < on ? 'fp-on' : 'fp-off'}" x="${r1(x0 + i * c)}" y="${y}" width="${r1(c)}" height="${h}"/>`;
  for (let i = 1; i < n; i++) s += `<line class="fp-cut" x1="${r1(x0 + i * c)}" y1="${y}" x2="${r1(x0 + i * c)}" y2="${y + h}"/>`;
  s += `<rect class="fp-edge" x="${x0}" y="${y}" width="${W}" height="${h}" rx="2"/>`;
  if (o.top) s += `<text class="fp-lab" x="${r1(x0 + (on * c) / 2)}" y="${y - 10}" text-anchor="middle">${o.top}</text>`;
  if (o.bottom) s += `<text class="fp-lab" x="${x0 + W / 2}" y="${y + h + 26}" text-anchor="middle">${o.bottom}</text>`;
  return svgw(W + 20, y + h + (o.bottom ? 36 : 10), s, o.aria || `פס שמחולק ל־${n} חלקים שווים, ו־${on} מהם צבועים`, 1.2);
}
// הנחה: פס של המחיר המלא, והחלק של ההנחה בקו מקווקו. התייקרות: המחיר הקודם, ואחריו התוספת.
// הפס מתחיל מימין, כמו שקוראים בעברית: מה שמשלמים מימין, וההנחה (או התוספת) משמאל
export function changeBar(p, dir, o = {}) {
  const x0 = 10, y = 12, h = 44, ty = y + h + 24;
  let s = '', W;
  if (dir === 'down') {
    W = 360;
    const w1 = (W * (100 - p)) / 100, w2 = W - w1;
    s += `<rect class="fp-gone" x="${x0}" y="${y}" width="${r1(w2)}" height="${h}"/>`;
    s += `<rect class="fp-on" x="${r1(x0 + w2)}" y="${y}" width="${r1(w1)}" height="${h}"/>`;
    s += `<rect class="fp-edge" x="${x0}" y="${y}" width="${W}" height="${h}" rx="2"/>`;
    s += `<text class="fp-lab fp-rtl" x="${r1(x0 + w2 + w1 / 2)}" y="${ty}" text-anchor="middle">משלמים ${100 - p}%</text>`;
    s += `<text class="fp-small fp-rtl" x="${r1(x0 + w2 / 2)}" y="${ty}" text-anchor="middle">הנחה ${p}%</text>`;
  } else {
    const w1 = 300, w2 = 3 * p;
    s += `<rect class="fp-on2" x="${x0}" y="${y}" width="${r1(w2)}" height="${h}"/>`;
    s += `<rect class="fp-on" x="${r1(x0 + w2)}" y="${y}" width="${w1}" height="${h}"/>`;
    s += `<rect class="fp-edge" x="${x0}" y="${y}" width="${r1(w2)}" height="${h}" rx="2"/>`;
    s += `<rect class="fp-edge" x="${r1(x0 + w2)}" y="${y}" width="${w1}" height="${h}" rx="2"/>`;
    s += `<text class="fp-lab fp-rtl" x="${r1(x0 + w2 + w1 / 2)}" y="${ty}" text-anchor="middle">המחיר הקודם, 100%</text>`;
    s += `<text class="fp-small" x="${r1(x0 + w2 / 2)}" y="${ty}" text-anchor="middle">+${p}%</text>`;
    W = w1 + w2;
  }
  const aria = o.aria || (dir === 'down' ? `פס של המחיר המלא: משלמים ${100 - p}% ממנו, ו־${p}% הם ההנחה` : `פס של המחיר הקודם, 100%, ואחריו תוספת של ${p}%`);
  return svgw(W + 20, ty + 12, s, aria, 1.2);
}
export const artP1 = () => `<div class="fd-one">${grid100(25, { block: [5, 5], aria: 'ריבוע של 100 ריבועים קטנים, ורבע ממנו צבוע' })}</div>`;
export const artP2 = () => `<div class="fd-bar">${changeBar(25, 'down', { aria: 'פס של המחיר המלא: משלמים 75% ממנו, ו־25% הם ההנחה' })}</div>`;

/* ======================================================================
   יחידה א׳, שלב 1: מה זה אחוז?
   ====================================================================== */
const CAKE = { 50: [1, 2, 'חצי עוגה'], 25: [1, 4, 'רבע עוגה'], 10: [1, 10, 'עשירית מהעוגה'], 100: [1, 1, 'העוגה כולה'], 20: [1, 5, 'חמישית מהעוגה'], 75: [3, 4, 'שלושה רבעים מהעוגה'] };
function colsText(N) {
  const a = Math.floor(N / 10), b = N % 10;
  if (!a) return b === 1 ? 'צבוע ריבוע קטן אחד מתוך $100$:' : `צבועים $${b}$ ריבועים קטנים מתוך $100$:`;
  const cols = a === 1 ? 'צבועה עמודה מלאה אחת, כלומר $10$ ריבועים' : `צבועות $${a}$ עמודות מלאות, כלומר $${10 * a}$ ריבועים`;
  return `${cols}${b ? `, ועוד ${b === 1 ? 'ריבוע אחד' : `$${b}$ ריבועים`}` : ''}. בסך הכול $${N}$ ריבועים מתוך $100$:`;
}
function meaning(level, ctx = {}) {
  const t = kind(ctx, 'mn', level === 1 ? ['grid', 'count', 'cake', 'grid'] : level === 2 ? ['notShaded', 'strip', 'candy', 'cake'] : ['over', 'strip', 'candy', 'notShaded']);
  if (t === 'grid' || t === 'notShaded') {
    const N = level === 1 ? rnd(1, 9) * 10 + rnd(1, 9) : rnd(3, 97), not = t === 'notShaded', ans = not ? 100 - N : N, a = Math.floor(N / 10);
    return pctN({
      prompt: not ? 'כמה אחוזים מהריבוע **לא** צבועים?' : 'כמה אחוזים מהריבוע צבועים?',
      visual: grid100(N), answer: ans, check: { val: `${ans}` },
      known: not
        ? [{ v: N, msg: 'זה החלק הצבוע. השאלה שואלת על החלק שלא צבוע.' }]
        : [{ v: 100 - N, msg: 'זה החלק שלא צבוע. השאלה שואלת על החלק הצבוע.' }, ...(a ? [{ v: a, msg: 'זה מספר העמודות המלאות. כל עמודה היא 10 ריבועים, כלומר 10%.' }] : [])],
      hints: not
        ? ['כל הריבוע הוא $100%$.', 'ספרו כמה ריבועים צבועים (כל עמודה מלאה היא $10$), וחסרו מ־$100$.']
        : ['הריבוע הגדול מחולק ל־$100$ ריבועים קטנים, ולכן כל ריבוע קטן הוא $1%$.', 'כל עמודה מלאה היא $10$ ריבועים, כלומר $10%$. ספרו את העמודות המלאות, ואחר כך את הריבועים הנוספים.'],
      solution: not
        ? [{ t: `צבועים $${N}$ ריבועים, כלומר $${N}%$. כל הריבוע הוא $100%$, ולכן לא צבועים:` }, { m: `100% - ${N}% = ${ans}%` }]
        : [{ t: colsText(N) }, { m: `${fr(N, 100)} = ${N}%` }],
    });
  }
  if (t === 'count') {
    const p = rnd(5, 95);
    return num({
      prompt: `ריבוע גדול מחולק ל־$100$ ריבועים קטנים. כמה ריבועים קטנים צריך לצבוע, כדי שיהיו צבועים $${p}%$ מהריבוע?`,
      label: 'ריבועים:', answer: p, check: { val: `${p}` },
      visual: grid100(0, { aria: 'ריבוע שמחולק ל־100 ריבועים קטנים, ואף אחד מהם לא צבוע' }),
      known: [{ v: 100 - p, msg: `זה מספר הריבועים שיישארו לא צבועים. כמה צריך לצבוע כדי שיהיו ${p}%?` }],
      hints: ['אחוז פירושו "מתוך $100$". הריבוע מחולק ל־$100$ ריבועים קטנים, ולכן כל ריבוע קטן הוא $1%$.', `$${p}%$ זה $${p}$ מתוך $100$.`],
      solution: [{ t: `$${p}%$ זה $${p}$ מתוך $100$. הריבוע מחולק בדיוק ל־$100$ ריבועים, ולכן צובעים $${p}$ מהם:` }, { svg: grid100(p) }],
    });
  }
  if (t === 'cake') {
    const p = pick(level === 1 ? [50, 25, 10, 100] : [20, 75, 50, 25, 10]), [a, b, word] = CAKE[p], k = kid();
    const others = shuffle(Object.keys(CAKE).map(Number).filter(x => x !== p)).map(x => CAKE[x][2]);
    return choT({
      prompt: `${k.n} ${g(k, 'אכל', 'אכלה')} $${p}%$ מעוגה. כמה ${g(k, 'הוא אכל', 'היא אכלה')}?`,
      ...chooseS(word, others), check: { text: word },
      hints: [`$${p}%$ זה $${p}$ מתוך $100$.`, `כתבו כשבר וצמצמו:\n$${p}% = ${fr(p, 100)}$`],
      solution: p === 100 ? [{ m: `100% = ${fr(100, 100)} = 1` }, { t: 'כלומר העוגה כולה.' }] : [{ m: `${p}% = ${fr(p, 100)} = ${fr(a, b)}` }, { t: `כלומר ${word}.` }],
    });
  }
  if (t === 'strip') {
    const d = level === 2 ? 10 : pick([4, 5, 20, 2, 4, 5]), k = rnd(1, d - 1), each = 100 / d, ans = k * each;
    return pctN({
      prompt: 'כמה אחוזים מהפס צבועים?',
      visual: shape(d, k, { type: 'bar', aria: `פס שמחולק ל־${d} חלקים שווים, ו־${k} מהם צבועים` }),
      answer: ans, check: { val: `${k} * 100 / ${d}` },
      known: [{ v: k, msg: `זה מספר החלקים הצבועים. כל חלק הוא ${each}% מהפס.` }, { v: 100 - ans, msg: 'זה החלק שלא צבוע.' }],
      hints: ['כל הפס הוא $100%$.', `הפס מחולק ל־$${d}$ חלקים שווים, ולכן כל חלק הוא:\n$100% : ${d} = ${each}%$`],
      solution: [{ t: `כל חלק הוא $${each}%$ מהפס, ו${k === 1 ? 'צבוע חלק אחד' : `צבועים $${k}$ חלקים`}:` }, { m: `${k} * ${each}% = ${ans}%` }],
    });
  }
  if (t === 'candy') {
    if (level === 2) {
      const a = rnd(11, 89), y = 100 - a;
      return pctN({
        prompt: `בשקית יש $100$ סוכריות: $${a}$ אדומות, והשאר צהובות. כמה אחוזים מהסוכריות צהובות?`,
        answer: y, check: { val: `100 - ${a}` },
        known: [{ v: a, msg: 'זה האחוז של הסוכריות האדומות. השאלה שואלת על הצהובות.' }],
        hints: ['כל הסוכריות בשקית הן $100%$, וכל סוכרייה היא $1%$.', `כמה סוכריות צהובות יש?\n$100 - ${a}$`],
        solution: [{ t: 'הסוכריות הצהובות:' }, { m: `100 - ${a} = ${y}` }, { t: `$${y}$ סוכריות מתוך $100$ הן:` }, { m: `${fr(y, 100)} = ${y}%` }],
      });
    }
    const a = rnd(10, 50), b = rnd(10, 89 - a), y = 100 - a - b;
    return pctN({
      prompt: `בשקית יש $100$ סוכריות: $${a}$ אדומות, $${b}$ ירוקות, והשאר צהובות. כמה אחוזים מהסוכריות צהובות?`,
      answer: y, check: { val: `100 - ${a} - ${b}` },
      known: [{ v: 100 - a, msg: 'שכחתם להוריד את הסוכריות הירוקות.' }, { v: 100 - b, msg: 'שכחתם להוריד את הסוכריות האדומות.' }, { v: a, msg: 'זה האחוז של הסוכריות האדומות.' }, { v: b, msg: 'זה האחוז של הסוכריות הירוקות.' }],
      hints: ['כל הסוכריות בשקית הן $100%$, וכל סוכרייה היא $1%$.', `כמה סוכריות צהובות יש?\n$100 - ${a} - ${b}$`],
      solution: [{ t: 'הסוכריות הצהובות:' }, { m: `100 - ${a} - ${b} = ${y}` }, { t: `$${y}$ סוכריות מתוך $100$ הן:` }, { m: `${fr(y, 100)} = ${y}%` }],
    });
  }
  // over: יותר משלם אחד
  const k = rnd(1, 99);
  return pctN({
    prompt: 'כל ריבוע גדול הוא שלם אחד, כלומר $100%$. כמה אחוזים צבועים בסך הכול?',
    visual: grids([{ on: 100, lab: '' }, { on: k, lab: '' }], { aria: `שני ריבועים של 100: אחד צבוע כולו, ובשני ${k === 1 ? 'צבוע ריבוע קטן אחד' : `צבועים ${k} ריבועים קטנים`}` }),
    answer: 100 + k, check: { val: `100 + ${k}` },
    known: [{ v: k, msg: 'זה רק הריבוע שלא כולו צבוע. יש גם ריבוע שצבוע כולו, וזה עוד 100%.' }],
    hints: ['ריבוע אחד צבוע כולו: זה $100%$.', 'ספרו כמה ריבועים קטנים צבועים בריבוע השני, והוסיפו ל־$100%$.'],
    solution: [{ t: `ריבוע אחד צבוע כולו: $100%$. בריבוע השני צבועים עוד $${k}%$. ביחד:` }, { m: `100% + ${k}% = ${100 + k}%` }, { t: 'יותר מ־$100%$, כי צבוע יותר משלם אחד.' }],
  });
}

/* ======================================================================
   יחידה א׳, שלב 2: אחוז, שבר ושבר עשרוני
   ====================================================================== */
const TOFRAC_2 = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 5, 15, 35, 45, 12, 18, 24, 36, 48, 64, 85, 95, 4, 8];
const coprime = b => { let a; do a = rnd(1, b - 1); while (gcd(a, b) !== 1); return a; };
const OF100 = { t: 'אחוז פירושו "מתוך $100$", ולכן כותבים שבר שהמכנה שלו $100$:' };
const twoDig = () => rnd(1, 9) * 10 + rnd(1, 9); // 11..99, בלי אפס בסוף
function pctConvert(level, ctx = {}) {
  const t = kind(ctx, 'pc', level === 1 ? ['toDec', 'fromDec'] : level === 2 ? ['toDecSmall', 'fromDec2', 'toFrac', 'fromFrac'] : ['fromFrac8', 'toDecBig', 'fromDecBig', 'match', 'cmp', 'toFrac']);
  if (t === 'toDec') {
    const p = twoDig(), a = F(p, 100);
    return num({
      prompt: `כתבו $${P(p)}$ כשבר עשרוני.`, note: NOTE_DEC, answer: a, check: { val: `${p} / 100` },
      known: [{ v: p, msg: 'כתבתם את מספר האחוזים. כדי לקבל שבר עשרוני מחלקים ב־100, כלומר מזיזים את הנקודה שני מקומות שמאלה.' }, { v: F(p, 10), msg: 'הזזתם את הנקודה רק מקום אחד. אחוז הוא חלק מתוך 100, ולכן מזיזים אותה שני מקומות שמאלה.' }],
      hints: [`אחוז פירושו "מתוך $100$", ולכן:\n$${P(p)} = ${fr(p, 100)}$`, `$${p}$ מאיות כותבים עם שתי ספרות אחרי הנקודה. או בקיצור: מזיזים את הנקודה שני מקומות שמאלה.`],
      solution: [OF100, { m: `${P(p)} = ${fr(p, 100)} = ${D(a)}` }, { t: 'בקיצור: מזיזים את הנקודה שני מקומות שמאלה.' }],
    });
  }
  if (t === 'toDecSmall') {
    const small = Math.random() < 0.6, p = small ? rnd(2, 9) : rnd(1, 9) * 10, a = F(p, 100);
    return num({
      prompt: `כתבו $${P(p)}$ כשבר עשרוני.`, note: NOTE_DEC, answer: a, check: { val: `${p} / 100` },
      known: small
        ? [{ v: F(p, 10), msg: `בדקו: ${p}% זה ${p} מאיות, לא ${p} עשיריות. הספרה ${p} צריכה להיות במקום המאיות.` }, { v: p, msg: 'כתבתם את מספר האחוזים. כדי לקבל שבר עשרוני מחלקים ב־100.' }]
        : [{ v: F(p, 1000), msg: `בדקו: ${p}% זה ${p} מאיות, כלומר ${p === 10 ? 'עשירית אחת' : `${p / 10} עשיריות`}.` }, { v: p, msg: 'כתבתם את מספר האחוזים. כדי לקבל שבר עשרוני מחלקים ב־100.' }, { v: p / 10, msg: 'כתבתם מספר שלם. אחוז הוא חלק מתוך 100, ולכן יוצא פחות מ־1.' }],
      hints: [`אחוז פירושו "מתוך $100$", ולכן:\n$${P(p)} = ${fr(p, 100)}$`, small ? `$${p}$ מאיות: הספרה $${p}$ צריכה להיות במקום המאיות, ולכן במקום העשיריות כותבים אפס.` : `$${p}$ מאיות זה ${p === 10 ? 'עשירית אחת' : `$${p / 10}$ עשיריות`}.`],
      solution: [OF100, { m: `${P(p)} = ${fr(p, 100)} = ${D(a)}` }, ...(small ? [{ t: 'כשחסרה ספרה, משלימים אפס במקום העשיריות.' }] : [])],
    });
  }
  if (t === 'fromDec') {
    const xy = twoDig(), d = F(xy, 100);
    return pctIn({
      prompt: `כתבו את $${D(d)}$ באחוזים.`, answer: xy, check: { val: `${J(d)} * 100` },
      known: [{ v: F(xy, 10), msg: 'הזזתם את הנקודה רק מקום אחד ימינה. כדי לעבור לאחוזים מזיזים אותה שני מקומות ימינה, כלומר כופלים ב־100.' }],
      hints: [`$${D(d)}$ זה $${xy}$ מאיות, כלומר $${xy}$ מתוך $100$.`, 'בקיצור: מזיזים את הנקודה שני מקומות ימינה (כופלים ב־$100$).'],
      solution: [{ t: `$${D(d)}$ זה $${xy}$ מאיות, כלומר $${xy}$ מתוך $100$:` }, { m: `${D(d)} = ${fr(xy, 100)} = ${xy}%` }],
    });
  }
  if (t === 'fromDec2') {
    const tenth = Math.random() < 0.55, k = tenth ? rnd(1, 9) : rnd(2, 9), d = F(k, tenth ? 10 : 100), ans = tenth ? 10 * k : k;
    return pctIn({
      prompt: `כתבו את $${D(d)}$ באחוזים.`, answer: ans, check: { val: `${J(d)} * 100` },
      known: tenth
        ? [{ v: k, msg: 'בדקו כמה מקומות זזה הנקודה: לאחוזים מזיזים אותה שני מקומות ימינה, וכשחסרה ספרה משלימים אפס.' }]
        : [{ v: 10 * k, msg: `בדקו באיזה מקום נמצאת הספרה ${k}: במקום העשיריות או במקום המאיות?` }],
      hints: tenth ? [`$${D(d)}$ זה ${k === 1 ? 'עשירית אחת' : `$${k}$ עשיריות`}. כמה מאיות זה?`, `משלימים אפס בסוף:\n$${D(d)} = ${D(d)}0$`] : [`$${D(d)}$ זה $${k}$ מאיות, כלומר $${k}$ מתוך $100$.`, 'מזיזים את הנקודה שני מקומות ימינה.'],
      solution: tenth ? [{ t: 'משלימים אפס בסוף, כדי לקרוא את המספר במאיות:' }, { m: `${D(d)} = ${D(d)}0 = ${fr(ans, 100)} = ${ans}%` }] : [{ t: `$${D(d)}$ זה $${k}$ מאיות, כלומר $${k}$ מתוך $100$:` }, { m: `${D(d)} = ${fr(k, 100)} = ${k}%` }],
    });
  }
  if (t === 'toFrac') {
    let p;
    if (level === 2) p = pick(TOFRAC_2);
    else do p = rnd(2, 98); while (gcd(p, 100) === 1 || TOFRAC_2.includes(p));
    const gg = gcd(p, 100), a = F(p, 100);
    return frac({
      prompt: `כתבו $${P(p)}$ כשבר פשוט, מצומצם עד הסוף.`, answer: a, check: { val: `${p} / 100` },
      hints: [`אחוז פירושו "מתוך $100$":\n$${P(p)} = ${fr(p, 100)}$`, `עכשיו מצמצמים: המונה והמכנה מתחלקים ב־$${gg}$.`],
      solution: [OF100, { m: `${P(p)} = ${fr(p, 100)}` }, { t: `מצמצמים ב־$${gg}$: מחלקים את המונה ואת המכנה ב־$${gg}$.` }, { m: `${fr(p, 100)} = ${fr(p / gg, 100 / gg)}` }],
    });
  }
  if (t === 'fromFrac') {
    const b = pick([2, 4, 5, 10, 20, 25, 50, 4, 5]), a = coprime(b), k = 100 / b, ans = a * k;
    return pctIn({
      prompt: `כתבו את $${fr(a, b)}$ באחוזים.`, answer: ans, check: { val: `${a} * 100 / ${b}` },
      known: [{ v: a, msg: 'כתבתם רק את המונה. קודם מרחיבים את השבר כך שהמכנה יהיה 100.' }],
      hints: [`מרחיבים את השבר כך שהמכנה יהיה $100$: כופלים את המונה ואת המכנה ב־$${k}$.`, `אחרי ההרחבה:\n$${fr(a, b)} = ${fr(ans, 100)}$\nכמה זה באחוזים?`],
      solution: [{ t: 'מרחיבים את השבר, כך שהמכנה יהיה $100$:' }, { m: `${fr(a, b)} = {${a} * ${k}/${b} * ${k}} = ${fr(ans, 100)}` }, { t: `ו־$${ans}$ מתוך $100$ זה:` }, { m: `${fr(ans, 100)} = ${ans}%` }],
    });
  }
  if (t === 'fromFrac8') {
    const b = pick([8, 8, 40]), a = b === 8 ? pick([1, 3, 5, 7]) : pick([1, 3, 7, 9, 11, 13, 17, 19, 21, 23, 27, 29, 31, 33, 37, 39]);
    const k = 1000 / b, dec = F(a, b), ans = dec.mul(100);
    return pctIn({
      prompt: `כתבו את $${fr(a, b)}$ באחוזים.`, answer: ans, check: { val: `${a} * 100 / ${b}` },
      known: [{ v: dec.mul(10), msg: 'הזזתם את הנקודה רק מקום אחד ימינה. לאחוזים מזיזים אותה שני מקומות.' }, { v: dec.mul(1000), msg: 'הזזתם את הנקודה שלושה מקומות. לאחוזים מזיזים אותה שני מקומות ימינה.' }],
      hints: [`$${b}$ לא נכנס ב־$100$ בלי שארית, אבל נכנס ב־$1000$: מרחיבים פי $${k}$, ומקבלים שבר עשרוני.`, `קודם כותבים כשבר עשרוני:\n$${fr(a, b)} = ${fr(a * k, 1000)} = ${D(dec)}$\nועכשיו עוברים לאחוזים.`],
      solution: [{ t: `מרחיבים פי $${k}$, כך שהמכנה יהיה $1000$, וכותבים שבר עשרוני:` }, { m: `${fr(a, b)} = ${fr(a * k, 1000)} = ${D(dec)}` }, { t: 'ומשבר עשרוני לאחוזים מזיזים את הנקודה שני מקומות ימינה:' }, { m: `${D(dec)} = ${D(ans)}%` }],
    });
  }
  if (t === 'toDecBig') {
    const p = dq(pick(['120', '125', '150', '175', '200', '250', '110', '105', '130', '300', '12.5', '2.5', '7.5', '0.5'])), a = p.div(100);
    return num({
      prompt: `כתבו $${P(p)}$ כשבר עשרוני.`, note: NOTE_DEC, answer: a, check: { val: `${J(p)} / 100` },
      known: [{ v: p, msg: 'כתבתם את מספר האחוזים. כדי לקבל שבר עשרוני מחלקים ב־100.' }, { v: p.div(10), msg: 'הזזתם את הנקודה רק מקום אחד. מזיזים אותה שני מקומות שמאלה.' }, { v: p.div(1000), msg: 'הזזתם את הנקודה שלושה מקומות. מזיזים אותה שני מקומות שמאלה.' }],
      hints: [`$${P(p)}$ זה $${D(p)}$ מתוך $100$, ולכן מחלקים ב־$100$.`, 'מזיזים את הנקודה שני מקומות שמאלה. כשחסרות ספרות, משלימים אפסים.'],
      solution: [OF100, { m: `${P(p)} = ${fr(D(p), 100)} = ${D(a)}` }, ...(p.valueOf() > 100 ? [{ t: 'יותר מ־$100%$, ולכן יוצא יותר מ־$1$.' }] : [])],
    });
  }
  if (t === 'fromDecBig') {
    const d = dq(pick(['1.2', '1.25', '1.5', '1.75', '2', '2.5', '3', '1.05', '0.125', '0.375', '0.05', '1.1'])), ans = d.mul(100);
    return pctIn({
      prompt: `כתבו את $${D(d)}$ באחוזים.`, answer: ans, check: { val: `${J(d)} * 100` },
      known: [{ v: d.mul(10), msg: 'הזזתם את הנקודה רק מקום אחד ימינה. לאחוזים מזיזים אותה שני מקומות.' }, { v: d.mul(1000), msg: 'הזזתם את הנקודה שלושה מקומות. לאחוזים מזיזים אותה שני מקומות ימינה.' }],
      hints: ['מזיזים את הנקודה שני מקומות ימינה, כלומר כופלים ב־$100$.', `כשחסרה ספרה אחרי הנקודה, משלימים אפס. התרגיל:\n$${D(d)} * 100$`],
      solution: [{ t: 'כדי לעבור לאחוזים כופלים ב־$100$:' }, { m: `${D(d)} * 100 = ${D(ans)}` }, { t: 'ולכן:' }, { m: `${D(d)} = ${D(ans)}%` }, ...(d.valueOf() > 1 ? [{ t: 'יותר מ־$1$, ולכן יותר מ־$100%$.' }] : [])],
    });
  }
  if (t === 'match') {
    const p = pick([40, 25, 75, 20, 60, 5, 50, 80, 30, 70, 90, 2, 8, 4]), a = F(p, 100);
    const right = Math.random() < 0.5 && a.d !== 100 ? [a.toMath(), a] : [D(a), a];
    const wrongs = shuffle([[D(F(p, 1000)), F(p, 1000)], [D(F(p, 10)), F(p, 10)], [String(p), F(p)], [fr(1, p), F(1, p)]]);
    return cho({
      prompt: `איזה מספר שווה ל־$${P(p)}$?`, ...chooseV(right, wrongs), check: { eq: a },
      hints: [`אחוז פירושו "מתוך $100$", ולכן:\n$${P(p)} = ${fr(p, 100)}$`, 'כתבו את השבר כשבר עשרוני, או צמצמו אותו, ובדקו איזו תשובה מתאימה.'],
      solution: [OF100, { m: `${P(p)} = ${fr(p, 100)} = ${D(a)}` }, ...(a.d !== 100 ? [{ t: 'ובצמצום:' }, { m: `${fr(p, 100)} = ${a.toMath()}` }] : [])],
    });
  }
  // cmp: מה גדול יותר, שבר עשרוני או אחוזים?
  const v = pick(['trap', 'trap', 'same', 'tiny']);
  let x, p;
  if (v === 'trap') { const k = rnd(2, 8); x = F(k, 10); do p = 10 * k + rnd(-9, 9); while (p % 10 === 0); }
  else if (v === 'same') { x = pick([F(rnd(2, 9), 100), F(twoDig(), 100), F(rnd(1, 9), 10)]); p = x.mul(100).valueOf(); }
  else { const k = rnd(2, 9); x = F(k, 100); p = pick([10 * k, k + 10 * rnd(1, 8)]); }
  const y = F(p, 100), sx = `$${D(x)}$`, sy = `$${P(p)}$`, same = 'הם שווים';
  const correct = x.eq(y) ? same : x.valueOf() > y.valueOf() ? sx : sy;
  const op = x.eq(y) ? '=' : x.valueOf() > y.valueOf() ? '>' : '<';
  return choT({
    prompt: `מה גדול יותר, $${D(x)}$ או $${P(p)}$?`,
    ...chooseS(correct, [sx, sy, same].filter(c => c !== correct)), check: { cmp: { x, y, names: [sx, sy, same] } },
    hints: ['כתבו גם את האחוזים כשבר עשרוני, ואז השוו.', `האחוזים כשבר עשרוני:\n$${P(p)} = ${D(y)}$`],
    solution: [{ t: 'כותבים את האחוזים כשבר עשרוני:' }, { m: `${P(p)} = ${D(y)}` }, { t: 'ועכשיו משווים:' }, { m: `${D(x)} ${op} ${D(y)}` }],
  });
}

/* ======================================================================
   יחידה א׳, שלב 3: כמה זה אחוז מכמות?
   ====================================================================== */
// [p, N חייב להתחלק ב־m, מ־, עד]
const OF_SETS = {
  1: [[50, 2, 10, 200], [25, 4, 8, 200], [10, 10, 20, 500]],
  2: [[20, 5, 10, 300], [30, 10, 20, 500], [40, 10, 20, 500], [60, 10, 20, 300], [70, 10, 20, 300], [75, 4, 8, 200], [5, 20, 20, 400], [15, 20, 20, 400], [1, 100, 100, 900], [80, 10, 20, 300], [90, 10, 20, 300]],
  3: [[35, 20, 20, 400], [45, 20, 20, 400], [65, 20, 20, 300], [15, 10, 10, 90], [35, 10, 10, 90], [12, 25, 25, 400], [8, 25, 25, 400], [4, 25, 25, 500], [2, 50, 50, 900], [95, 20, 20, 400]],
};
function pickOf(level) {
  const [p, m, lo, hi] = pick(OF_SETS[level]);
  let N;
  do N = m * rnd(Math.ceil(lo / m), Math.floor(hi / m)); while (N === 100 && level > 1 && p !== 1);
  return { p: F(p), N: F(N), r: F(p * N, 100) };
}
// זוג (p, N) מתוך Ns, כך שהתשובה יוצאת שלמה (או עם ספרה אחת אחרי הנקודה, כשמותר)
function pairFor(level, Ns, half = false) {
  const ps = [...new Set(OF_SETS[level].map(s => s[0]))], pairs = [];
  for (const p of ps) for (const N of Ns) { const r = F(p * N, 100); if (r.isInt() || (half && r.mul(10).isInt())) pairs.push([p, N]); }
  const [p, N] = pick(pairs);
  return { p: F(p), N: F(N), r: F(p * N, 100) };
}
const range = (lo, hi, step = 1) => { const a = []; for (let x = lo; x <= hi; x += step) a.push(x); return a; };
const ACTS = [['מגיעים לבית הספר באופניים', 'מגיעים באופניים'], ['משחקים כדורגל', 'משחקים כדורגל'], ['נולדו בקיץ', 'נולדו בקיץ'], ['הולכים לחוג שחייה', 'הולכים לחוג שחייה']];
function pctOf(level, ctx = {}) {
  const t = kind(ctx, 'of', level === 1 ? ['plain', 'plain', 'story'] : level === 2 ? ['plain', 'story', 'which', 'story'] : ['story', 'plain', 'which', 'story']);
  if (t === 'which') {
    const { p, N, r } = pickOf(level), f = p.div(100);
    const wrongs = [[`${D(p)} * ${D(N)}`, p.mul(N)], [`${D(p.div(10))} * ${D(N)}`, p.mul(N).div(10)], [`${D(N)} : ${D(p)}`, N.div(p)], [`${D(N)} - ${D(p)}`, N.sub(p)]];
    return cho({
      prompt: `איזה תרגיל מחשב כמה זה $${P(p)}$ מ־$${D(N)}$?`,
      ...chooseV([`${D(f)} * ${D(N)}`, r], shuffle(wrongs)), check: { eq: r },
      hints: [`כותבים את $${P(p)}$ כשבר עשרוני: ${p.eq(1) ? 'מאית אחת' : `$${D(p)}$ מאיות`}.`, `כשבר עשרוני:\n$${P(p)} = ${D(f)}$\nבאיזה תרגיל כופלים ב־$${D(f)}$?`],
      solution: [{ t: `$${P(p)}$ זה ${p.eq(1) ? 'מאית אחת' : `$${D(p)}$ מאיות`}, כלומר:` }, { m: `${P(p)} = ${D(f)}` }, { t: 'וכופלים:' }, { m: `${D(f)} * ${D(N)} = ${D(r)}` }],
    });
  }
  let o, prompt, maker = num;
  if (t === 'story') {
    const tpl = pick(['class', 'price', 'test', 'juice']);
    if (tpl === 'class') {
      o = pairFor(level, range(20, 40));
      const [act, short] = pick(ACTS);
      prompt = `בכיתה יש $${D(o.N)}$ תלמידים, ו־$${P(o.p)}$ מהם ${act}. כמה תלמידים ${short}?`;
      o.label = 'תלמידים:';
    } else if (tpl === 'price') {
      o = pairFor(level, range(40, 400, 10), level === 3);
      prompt = `המחיר של ${itemFor(o.N)} הוא $${D(o.N)}$ ₪. כמה שקלים הם $${P(o.p)}$ מהמחיר?`;
      maker = shekel;
    } else if (tpl === 'test') {
      o = pairFor(level, [20, 25, 40, 50]);
      const k = kid();
      prompt = o.p.valueOf() < 50 // אחוז נמוך מתאים לטעויות, ואחוז גבוה לתשובות נכונות
        ? `במבחן יש $${D(o.N)}$ שאלות, ו${k.n} ${g(k, 'טעה', 'טעתה')} ב־$${P(o.p)}$ מהן. בכמה שאלות ${g(k, 'הוא טעה', 'היא טעתה')}?`
        : `במבחן יש $${D(o.N)}$ שאלות, ו${k.n} ${g(k, 'ענה', 'ענתה')} נכון על $${P(o.p)}$ מהן. על כמה שאלות ${g(k, 'הוא ענה', 'היא ענתה')} נכון?`;
      o.label = 'שאלות:';
    } else {
      o = pairFor(level, [200, 250, 300, 400, 500, 600, 750, 1000]);
      prompt = `בבקבוק יש $${D(o.N)}$ מיליליטר משקה, ו־$${P(o.p)}$ ממנו מיץ תפוזים. כמה מיליליטר מיץ תפוזים יש בבקבוק?`;
      o.label = 'מיליליטר:';
    }
  } else {
    o = pickOf(level);
    prompt = `כמה זה $${P(o.p)}$ מ־$${D(o.N)}$?`;
  }
  const { p, N, r } = o, sw = shortWay(p, N), dw = decWay(p, N);
  return maker({
    prompt, ...(o.label ? { label: o.label } : {}), answer: r, check: { val: `${J(p)} * ${J(N)} / 100` },
    known: pctOfKnown(p, N),
    hints: [sw.hint, dw.hint],
    solution: [...sw.steps, ...dw.steps],
  });
}

/* ======================================================================
   יחידה א׳, שלב 4: מוצאים את השלם (בלי משוואה)
   ====================================================================== */
// [p, השלם חייב להתחלק ב־m], כך שכל החישובים יוצאים שלמים
const WHOLE_SETS = {
  1: [[50, 2], [25, 4], [10, 10]],
  2: [[20, 5], [30, 10], [40, 10], [75, 4], [60, 10], [5, 20], [80, 10], [25, 4]],
  3: [[15, 20], [35, 20], [12, 100], [4, 100], [45, 20], [70, 10], [90, 10], [65, 20], [8, 100]],
};
function pickWhole(level, lo, hi, minR = 1) {
  const opts = [];
  for (const [p, m] of WHOLE_SETS[level]) for (let x = Math.ceil(lo / m) * m; x <= hi; x += m) if ((p * x) / 100 >= minR) opts.push([p, x]);
  const [p, X] = pick(opts);
  return { p, X: F(X), r: F(p * X, 100) };
}
const CLASS_ACTS = ['שמשחקים כדורגל', 'שנולדו בחורף', 'שיש להם כלב', 'שמנגנים על כלי נגינה'];
function whole(level, ctx = {}) {
  const t = kind(ctx, 'wh', level === 1 ? ['plain', 'plain2'] : level === 2 ? ['plain', 'class', 'plain2', 'book'] : ['book', 'save', 'class', 'plain']);
  let o, prompt, what = 'המספר כולו', label = 'המספר:', maker = num;
  if (t === 'class') {
    o = pickWhole(level, 20, 40, 2);
    prompt = `בכיתה יש $${D(o.r)}$ תלמידים ${pick(CLASS_ACTS)}, והם $${P(o.p)}$ מכל התלמידים בכיתה. כמה תלמידים יש בכיתה?`;
    what = 'מספר התלמידים בכיתה'; label = 'תלמידים:';
  } else if (t === 'book') {
    o = pickWhole(level, 80, 400, 2);
    const k = kid();
    prompt = `${k.n} ${g(k, 'קרא', 'קראה')} כבר $${D(o.r)}$ עמודים, שהם $${P(o.p)}$ מהספר. כמה עמודים יש בספר?`;
    what = 'מספר העמודים בספר'; label = 'עמודים:';
  } else if (t === 'save') {
    o = pickWhole(level, 400, 1500, 10);
    const k = kid();
    prompt = `${k.n} ${g(k, 'חסך', 'חסכה')} כבר $${D(o.r)}$ ₪, שהם $${P(o.p)}$ מהמחיר של ${pick(['אופניים', 'טאבלט', 'גיטרה', 'מצלמה'])}. מה המחיר?`;
    what = 'המחיר'; label = 'התשובה:'; maker = shekel;
  } else {
    o = pickWhole(level, level === 1 ? 10 : 20, level === 1 ? 200 : level === 2 ? 400 : 900);
    prompt = t === 'plain' ? `$${P(o.p)}$ ממספר הם $${D(o.r)}$. מהו המספר?` : `$${D(o.r)}$ הם $${P(o.p)}$ מאיזה מספר?`;
  }
  const { p, X, r } = o, ww = wholeWay(p, r, X, what);
  return maker({
    prompt, label, answer: X, check: { val: `${J(r)} * 100 / ${p}` },
    known: [{ v: r.mul(p).div(100), msg: `חישבתם ${p}% מ־${D(r)}. אבל ${D(r)} הוא רק חלק מהשלם (${p}% ממנו), ולכן השלם גדול יותר.` }, { v: r.mul(p), msg: 'כפלתם במספר האחוזים. במקום זה, מצאו קודם כמה הם 10% (או 1%), ואחר כך את 100%.' }],
    hints: [ww.hint1, ww.hint2],
    solution: [...ww.steps, { ok: `בדיקה: $${P(p)}$ מ־$${D(X)}$ הם $${D(r)}$ ✓` }],
  });
}

/* ======================================================================
   יחידה א׳, שלב 5: איזה אחוז?
   ====================================================================== */
// [השלם, החלק חייב להתחלק ב־m]
const WP_SETS = {
  1: [[100, 1], [10, 1], [50, 1], [20, 1], [25, 1], [4, 1], [5, 1], [2, 1]],
  2: [[40, 2], [200, 2], [80, 4], [12, 3], [8, 2], [30, 3], [60, 3], [300, 3], [16, 4]],
};
function pickWP(level, bs) {
  const opts = [];
  for (const [b, m] of WP_SETS[level]) if (!bs || bs.includes(b)) for (let a = m; a < b; a += m) opts.push([a, b]);
  return pick(opts);
}
function whatPct(level, ctx = {}) {
  const t = kind(ctx, 'wp', level === 1 ? ['plain', 'test', 'plain', 'shots'] : level === 2 ? ['plain', 'test', 'class', 'shots'] : ['over', 'half', 'class', 'over', 'plain']);
  let a, b, prompt;
  const k = kid();
  if (t === 'over') {
    b = pick([20, 25, 40, 50, 80, 60]);
    const ratios = [F(11, 10), F(6, 5), F(5, 4), F(7, 5), F(3, 2), F(7, 4)].filter(q => q.mul(b).isInt());
    a = pick(ratios).mul(b).valueOf();
    prompt = `בשנה שעברה היו בחוג $${b}$ ילדים, והשנה יש $${a}$. מספר הילדים השנה הוא כמה אחוזים מהמספר בשנה שעברה?`;
  } else if (t === 'half') {
    b = pick([8, 40, 8]);
    a = b === 8 ? pick([1, 3, 5, 7]) : pick([1, 3, 7, 9, 11, 13, 17, 19, 21, 23, 27, 29, 31, 33, 37, 39]);
    prompt = `$${a}$ מתוך $${b}$ הם כמה אחוזים?`;
  } else {
    const L = level === 3 ? 2 : level;
    const two = ab => (ab[0] < 2 ? [2 * ab[0], 2 * ab[1]] : ab); // בסיפור: לפחות 2, כדי שלא יהיה "1 זריקות"
    if (t === 'test') { [a, b] = two(pickWP(L, L === 1 ? [10, 20, 25, 50] : [40, 80, 12, 30, 60, 16])); prompt = `במבחן היו $${b}$ שאלות, ו${k.n} ${g(k, 'ענה', 'ענתה')} נכון על $${a}$ מהן. על כמה אחוזים מהשאלות ${g(k, 'הוא ענה', 'היא ענתה')} נכון?`; }
    else if (t === 'class') { [a, b] = two(pickWP(L, L === 1 ? [20, 25, 50] : [40, 30, 12, 16, 80, 60])); prompt = `${b > 40 ? 'בשכבה' : 'בכיתה'} יש $${b}$ תלמידים, ו־$${a}$ מהם יצאו לטיול. כמה אחוזים מהתלמידים יצאו לטיול?`; }
    else if (t === 'shots') { [a, b] = two(pickWP(L, L === 1 ? [10, 20, 25, 50] : [40, 80, 12, 30, 16, 8])); prompt = `${k.n} ${g(k, 'זרק', 'זרקה')} $${b}$ פעמים לסל, ו־$${a}$ זריקות נכנסו. כמה אחוזים מהזריקות נכנסו?`; }
    else { [a, b] = pickWP(L); prompt = `$${a}$ מתוך $${b}$ הם כמה אחוזים?`; }
  }
  const A = F(a * 100, b), way = pctWay(a, b);
  return pctIn({
    prompt, answer: A, check: { val: `${a} * 100 / ${b}` },
    known: [{ v: F(b * 100, a), msg: `נראה שחילקתם הפוך. מחלקים את החלק בשלם: את ${a} ב־${b}.` }, { v: a, msg: `זה החלק עצמו. כדי לדעת כמה אחוזים זה, בודקים איזה חלק הוא מתוך ${b}.` }, ...(a < b ? [{ v: F(100).sub(A), msg: `חישבתם את האחוז של מה שנשאר. השאלה שואלת על ה־${a}.` }] : [])],
    hints: b === 100 ? ['אחוז פירושו "מתוך $100$".', way.hint2] : [t === 'over' ? `כותבים כשבר: המספר של השנה מתוך המספר של שנה שעברה, $${fr(a, b)}$. ועכשיו מחפשים שבר שווה שהמכנה שלו $100$.` : `כותבים כשבר, החלק מתוך השלם: $${fr(a, b)}$. ועכשיו מחפשים שבר שווה שהמכנה שלו $100$.`, way.hint2],
    solution: b === 100 ? way.steps : [{ t: t === 'over' ? 'משווים את המספר של השנה למספר של שנה שעברה. כשבר:' : `$${a}$ מתוך $${b}$ זה:` }, { m: fr(a, b) }, ...way.steps],
  });
}

/* ======================================================================
   יחידה ב׳, שלב 1: הנחה והתייקרות
   ====================================================================== */
const CH_SETS = {
  1: [[10, 10], [20, 10], [25, 4], [50, 2]],
  2: [[15, 20], [30, 10], [40, 10], [5, 20], [75, 4], [20, 5], [10, 10], [60, 10]],
  3: [[12, 25], [35, 20], [8, 25], [4, 25], [15, 10], [45, 20], [6, 50], [35, 10]],
};
function pickCh(level, lo = 20, hi = level === 1 ? 300 : 500) {
  const opts = [];
  for (const [p, m] of CH_SETS[level]) for (let x = Math.ceil(lo / m) * m; x <= hi; x += m) opts.push([p, x]);
  const [p, N] = pick(opts);
  return { p: F(p), N: F(N), r: F(p * N, 100) };
}
const downKnown = (N, p, r) => [
  { v: r, msg: 'זה גובה ההנחה. כדי לדעת כמה משלמים, מחסרים אותה מהמחיר.' },
  { v: N.sub(p), msg: `הורדתם ${D(p)} שקלים. אבל ההנחה היא ${D(p)} אחוזים מהמחיר, וזה לא אותו דבר.` },
  { v: N.add(r), msg: 'הוספתם את ההנחה למחיר. בהנחה המחיר יורד, ולכן מחסרים.' },
];
const upKnown = (N, p, r) => [
  { v: r, msg: 'זו רק התוספת. המחיר החדש הוא המחיר הקודם ועוד התוספת.' },
  { v: N.add(p), msg: `הוספתם ${D(p)} שקלים. אבל המחיר עלה ב־${D(p)} אחוזים, וזה לא אותו דבר.` },
  { v: N.sub(r), msg: 'חיסרתם. כשמחיר מתייקר הוא עולה, ולכן מוסיפים.' },
];
function change(level, ctx = {}) {
  const t = kind(ctx, 'ch', level === 1 ? ['amount', 'after', 'up'] : level === 2 ? ['after', 'up', 'amount', 'after', 'up'] : ['after', 'up', 'salary', 'after']);
  if (t === 'salary') {
    const N = F(pick([4000, 5000, 6000, 7500, 8000, 9000])), p = F(pick([2, 3, 4, 5, 6, 8, 10, 12])), r = N.mul(p).div(100), k = kid(), sw = shortWay(p, N);
    return shekel({
      prompt: `${k.n} ${g(k, 'הרוויח', 'הרוויחה')} $${D(N)}$ ₪ בחודש, והמשכורת ${g(k, 'שלו', 'שלה')} עלתה ב־$${P(p)}$. כמה ${g(k, 'הוא מרוויח', 'היא מרוויחה')} עכשיו?`,
      answer: N.add(r), check: { val: `${J(N)} * (100 + ${J(p)}) / 100` },
      known: [{ v: r, msg: 'זו רק העלייה. המשכורת החדשה היא המשכורת הקודמת ועוד העלייה.' }, { v: N.add(p), msg: `הוספתם ${D(p)} שקלים. אבל המשכורת עלתה ב־${D(p)} אחוזים, וזה לא אותו דבר.` }, { v: N.sub(r), msg: 'חיסרתם. המשכורת עלתה, ולכן מוסיפים.' }],
      hints: [`קודם מחשבים בכמה שקלים עלתה המשכורת, כלומר $${P(p)}$ מ־$${D(N)}$.`, sw.hint, `העלייה היא $${money(r)}$ ₪. מוסיפים אותה למשכורת:\n$${D(N)} + ${D(r)}$`],
      solution: [{ t: `קודם: בכמה שקלים עלתה המשכורת? מחשבים $${P(p)}$ מ־$${D(N)}$.` }, ...sw.steps, { t: 'ומוסיפים למשכורת:' }, { m: `${D(N)} + ${D(r)} = ${D(N.add(r))}` }],
    });
  }
  const { p, N, r } = pickCh(level), item = itemFor(N), sw = shortWay(p, N);
  if (t === 'amount') {
    return shekel({
      prompt: `המחיר של ${item} הוא $${D(N)}$ ₪, ובחנות יש הנחה של $${P(p)}$. כמה שקלים ההנחה?`,
      answer: r, check: { val: `${J(N)} * ${J(p)} / 100` },
      known: [{ v: N.sub(r), msg: 'זה המחיר אחרי ההנחה. השאלה שואלת כמה שקלים ההנחה עצמה.' }, ...pctOfKnown(p, N)],
      hints: [`ההנחה היא $${P(p)}$ מהמחיר. ${sw.hint}`, decWay(p, N, false).hint],
      solution: [...sw.steps, { t: `כלומר ההנחה היא $${money(r)}$ ₪.` }],
    });
  }
  const up = t === 'up', res = up ? N.add(r) : N.sub(r);
  return shekel({
    prompt: up ? `המחיר של ${item} היה $${D(N)}$ ₪, והוא עלה ב־$${P(p)}$. מה המחיר עכשיו?` : `המחיר של ${item} הוא $${D(N)}$ ₪, ובחנות יש הנחה של $${P(p)}$. כמה משלמים אחרי ההנחה?`,
    answer: res, check: { val: `${J(N)} * (100 ${up ? '+' : '-'} ${J(p)}) / 100` },
    known: up ? upKnown(N, p, r) : downKnown(N, p, r),
    hints: [`קודם מחשבים כמה שקלים ${up ? 'ההתייקרות' : 'ההנחה'}, כלומר $${P(p)}$ מ־$${D(N)}$.`, sw.hint, up ? `ההתייקרות היא $${money(r)}$ ₪. מוסיפים אותה למחיר:\n$${D(N)} + ${D(r)}$` : `ההנחה היא $${money(r)}$ ₪. מחסרים אותה מהמחיר:\n$${D(N)} - ${D(r)}$`],
    solution: [{ t: up ? `קודם: בכמה שקלים עלה המחיר? מחשבים $${P(p)}$ מ־$${D(N)}$.` : `קודם: כמה שקלים ההנחה? מחשבים $${P(p)}$ מ־$${D(N)}$.` }, ...sw.steps, { t: up ? 'ומוסיפים למחיר:' : 'ומחסרים מהמחיר:' }, { m: `${D(N)} ${up ? '+' : '-'} ${D(r)} = ${D(res)}` }],
  });
}

/* ======================================================================
   יחידה ב׳, שלב 2: בכפל אחד
   ====================================================================== */
const FDOWN = { 1: [10, 20, 25, 50, 30, 40], 2: [15, 5, 35, 12, 60, 75], 3: [15, 5, 35, 12, 8, 45] };
const FUP = { 1: [10, 20, 50, 25], 2: [15, 5, 30, 12, 40], 3: [15, 5, 8, 12, 35, 6] };
function factor(level, ctx = {}) {
  const t = kind(ctx, 'fa', level === 1 ? ['stay', 'mult', 'stayUp', 'multUp'] : level === 2 ? ['apply', 'whichEx', 'multUp', 'applyUp', 'mult'] : ['reverse', 'applyUp', 'apply', 'whichEx', 'reverse']);
  if (t === 'stay' || t === 'stayUp') {
    const up = t === 'stayUp', p = pick(up ? FUP[level] : FDOWN[level]), ans = up ? 100 + p : 100 - p;
    return pctIn({
      prompt: up ? `אחרי התייקרות של $${P(p)}$, המחיר החדש הוא כמה אחוזים מהמחיר הקודם?` : `אחרי הנחה של $${P(p)}$, כמה אחוזים מהמחיר המלא משלמים?`,
      answer: ans, check: { val: `100 ${up ? '+' : '-'} ${p}` },
      known: [{ v: p, msg: up ? 'זו רק התוספת. המחיר החדש הוא 100% מהמחיר הקודם, ועוד התוספת.' : 'זה גובה ההנחה. השאלה שואלת כמה אחוזים מהמחיר נשארים לתשלום.' }],
      hints: up ? ['המחיר הקודם הוא $100%$.', `מוסיפים לו את ההתייקרות:\n$100% + ${P(p)}$`] : ['המחיר המלא הוא $100%$.', `ההנחה מורידה ממנו:\n$100% - ${P(p)}$`],
      solution: up ? [{ t: 'המחיר הקודם הוא $100%$, ומוסיפים לו:' }, { m: `100% + ${P(p)} = ${ans}%` }] : [{ t: 'המחיר המלא הוא $100%$. אחרי ההנחה נשאר לשלם:' }, { m: `100% - ${P(p)} = ${ans}%` }],
    });
  }
  if (t === 'mult' || t === 'multUp') {
    const up = t === 'multUp', p = pick(up ? FUP[level] : FDOWN[level]), q = up ? 100 + p : 100 - p, f = F(q, 100);
    return num({
      prompt: up ? `במה כופלים את המחיר, כדי לקבל את המחיר אחרי התייקרות של $${P(p)}$?` : `במה כופלים את המחיר, כדי לקבל את המחיר אחרי הנחה של $${P(p)}$?`,
      note: NOTE_DEC, answer: f, check: { val: `${q} / 100` },
      known: up
        ? [{ v: F(p, 100), msg: `בכפל ב־${D(F(p, 100))} מקבלים רק את התוספת. המחיר החדש הוא ${q}% מהמחיר הקודם.` }, { v: F(100 - p, 100), msg: 'זה הכפל של הנחה. בהתייקרות המחיר עולה, ולכן כופלים במספר גדול מ־1.' }, { v: q, msg: `כתבו את ${q}% כשבר עשרוני.` }]
        : [{ v: F(p, 100), msg: `בכפל ב־${D(F(p, 100))} מקבלים את ההנחה עצמה. אחרי ההנחה משלמים ${q}% מהמחיר.` }, { v: F(100 + p, 100), msg: 'זה הכפל של התייקרות. בהנחה המחיר יורד, ולכן כופלים במספר קטן מ־1.' }, { v: q, msg: `כתבו את ${q}% כשבר עשרוני.` }],
      hints: [up ? `אחרי התייקרות של $${P(p)}$, המחיר הוא $${q}%$ מהמחיר הקודם.` : `אחרי הנחה של $${P(p)}$ משלמים $${q}%$ מהמחיר.`, `כותבים את $${q}%$ כשבר עשרוני.`],
      solution: [{ t: up ? `אחרי התייקרות של $${P(p)}$ המחיר הוא:` : `אחרי הנחה של $${P(p)}$ משלמים:` }, { m: `100% ${up ? '+' : '-'} ${P(p)} = ${q}%` }, { t: 'וכשבר עשרוני:' }, { m: `${q}% = ${D(f)}` }],
    });
  }
  if (t === 'reverse') {
    const f = dq(pick(['0.9', '0.85', '0.75', '0.6', '0.95', '0.8', '0.7', '0.65', '0.88', '1.2', '1.05', '1.15', '1.5', '1.3', '1.08', '1.25', '1.12']));
    const fp = f.mul(100), down = f.valueOf() < 1, ans = down ? F(100).sub(fp) : fp.sub(100);
    return pctIn({
      prompt: `כדי לחשב מחיר חדש, כפלו את המחיר הקודם ב־$${D(f)}$. בכמה אחוזים המחיר ${down ? 'ירד' : 'עלה'}?`,
      answer: ans, check: { val: down ? `100 - ${J(f)} * 100` : `${J(f)} * 100 - 100` },
      known: [{ v: fp, msg: `המחיר החדש הוא ${D(fp)}% מהמחיר הקודם. השאלה היא בכמה אחוזים הוא ${down ? 'ירד' : 'עלה'}.` }],
      hints: [`$${D(f)}$ זה $${D(fp)}%$: המחיר החדש הוא $${D(fp)}%$ מהמחיר הקודם.`, down ? 'כמה חסר עד $100%$?' : 'בכמה זה יותר מ־$100%$?'],
      solution: [{ t: `כותבים את $${D(f)}$ באחוזים:` }, { m: `${D(f)} = ${D(fp)}%` }, { t: down ? `המחיר החדש הוא $${D(fp)}%$ מהקודם. כדי לדעת בכמה אחוזים הוא ירד, מחסרים מ־$100%$:` : `המחיר החדש הוא $${D(fp)}%$ מהקודם. כדי לדעת בכמה אחוזים הוא עלה, מחסרים $100%$:` }, { m: down ? `100% - ${D(fp)}% = ${D(ans)}%` : `${D(fp)}% - 100% = ${D(ans)}%` }],
    });
  }
  // apply, applyUp, whichEx: מחיר, אחוז, וכפל אחד
  const up = t === 'applyUp' || (t === 'whichEx' && Math.random() < 0.5);
  let p, N;
  do { ({ p, N } = pickCh(level)); } while (level > 1 && p.valueOf() === 50);
  const q = up ? F(100).add(p) : F(100).sub(p), f = q.div(100), res = N.mul(f), item = itemFor(N);
  if (t === 'whichEx') {
    const other = up ? F(100).sub(p).div(100) : F(100).add(p).div(100);
    const wrongs = [[`${D(N)} * ${D(p.div(100))}`, N.mul(p).div(100)], [`${D(N)} * ${D(other)}`, N.mul(other)], [`${D(N)} * ${D(p.div(10))}`, N.mul(p).div(10)], [`${D(N)} ${up ? '+' : '-'} ${D(p)}`, up ? N.add(p) : N.sub(p)]];
    return cho({
      prompt: `איזה תרגיל נותן את המחיר אחרי ${up ? 'התייקרות' : 'הנחה'} של $${P(p)}$, אם המחיר היה $${D(N)}$ ₪?`,
      ...chooseV([`${D(N)} * ${D(f)}`, res], shuffle(wrongs)), check: { eq: res },
      hints: [up ? `אחרי התייקרות של $${P(p)}$, המחיר הוא $${D(q)}%$ מהמחיר הקודם.` : `אחרי הנחה של $${P(p)}$ משלמים $${D(q)}%$ מהמחיר.`, `כשבר עשרוני:\n$${D(q)}% = ${D(f)}$\nבאיזה תרגיל כופלים ב־$${D(f)}$?`],
      solution: [{ t: up ? `המחיר החדש הוא $${D(q)}%$ מהקודם:` : `משלמים $${D(q)}%$ מהמחיר:` }, { m: `${D(q)}% = ${D(f)}` }, { t: 'ולכן כופלים:' }, { m: `${D(N)} * ${D(f)} = ${D(res)}` }],
    });
  }
  return shekel({
    prompt: up ? `המחיר של ${item} היה $${D(N)}$ ₪, והוא עלה ב־$${P(p)}$. חשבו בכפל אחד: מה המחיר עכשיו?` : `המחיר של ${item} הוא $${D(N)}$ ₪, ובחנות יש הנחה של $${P(p)}$. חשבו בכפל אחד: כמה משלמים?`,
    answer: res, check: { val: `${J(N)} * ${J(f)}` },
    known: up ? upKnown(N, p, N.mul(p).div(100)) : downKnown(N, p, N.mul(p).div(100)),
    hints: [up ? `אחרי התייקרות של $${P(p)}$ המחיר הוא $${D(q)}%$ מהמחיר הקודם, כלומר כופלים ב־$${D(f)}$.` : `אחרי הנחה של $${P(p)}$ משלמים $${D(q)}%$ מהמחיר, כלומר כופלים ב־$${D(f)}$.`, `התרגיל הוא:\n$${D(N)} * ${D(f)}$`],
    solution: [{ t: up ? `המחיר החדש הוא $${D(q)}%$ מהקודם, ולכן כופלים ב־$${D(f)}$:` : `משלמים $${D(q)}%$ מהמחיר, ולכן כופלים ב־$${D(f)}$:` }, { m: `${D(N)} * ${D(f)} = ${D(res)}` }],
  });
}

/* ======================================================================
   יחידה ב׳, שלב 3: בכמה אחוזים זה השתנה?
   ====================================================================== */
const PC_A = { 1: [20, 40, 50, 80, 100, 200, 10, 30, 60], 2: [40, 60, 75, 80, 120, 150, 200, 250, 300, 400] };
const PC_P = { 1: [10, 20, 25, 50], 2: [5, 15, 20, 25, 30, 40, 60, 75] };
const TRAPS = [[80, 100], [100, 80], [40, 50], [50, 40], [60, 75], [75, 60], [120, 150], [150, 120], [160, 200], [200, 160], [20, 25], [25, 20], [16, 20], [20, 16], [80, 60], [40, 30], [80, 90], [40, 45], [200, 150]];
function pctChange(level, ctx = {}) {
  const t = kind(ctx, 'pg', ['price', 'club', 'price', 'run']);
  let A, B;
  if (level === 3) [A, B] = pick(TRAPS);
  else {
    const opts = [];
    for (const a of PC_A[level]) for (const p of PC_P[level]) if ((a * p) % 100 === 0) { opts.push([a, a + (a * p) / 100]); if (p < 100) opts.push([a, a - (a * p) / 100]); }
    [A, B] = pick(opts);
  }
  const up = B > A, c = Math.abs(B - A), hi = Math.max(A, B), lo = Math.min(A, B), ans = F(c * 100, A), k = kid();
  const ctxT = t === 'club' && hi <= 60 ? 'club' : t === 'run' && hi <= 60 ? 'run' : 'price';
  const prompt = ctxT === 'club'
    ? `בחוג היו $${A}$ ילדים, ועכשיו יש $${B}$. בכמה אחוזים ${up ? 'גדל' : 'קטן'} מספר הילדים?`
    : ctxT === 'run'
      ? `בשבוע שעבר ${k.n} ${g(k, 'רכב', 'רכבה')} על אופניים $${A}$ קילומטרים, והשבוע $${B}$ קילומטרים. בכמה אחוזים ${up ? 'גדל' : 'קטן'} המרחק?`
      : `המחיר של ${itemFor(A)} ${up ? 'עלה' : 'ירד'} מ־$${A}$ ₪ ל־$${B}$ ₪. בכמה אחוזים הוא ${up ? 'עלה' : 'ירד'}?`;
  const way = pctWay(c, A);
  return pctIn({
    prompt, answer: ans, check: { val: `${c} * 100 / ${A}` },
    known: [{ v: F(c * 100, B), msg: 'חילקתם במה שיש אחרי השינוי. האחוזים של השינוי מחושבים תמיד ממה שהיה לפני השינוי.' }, { v: F(B * 100, A), msg: `${B} הם ${D(F(B * 100, A))}% מ־${A}. השאלה היא רק על השינוי: בכמה זה ${up ? 'יותר' : 'פחות'} מ־100%.` }, { v: c, msg: 'זה השינוי עצמו, לא באחוזים. עכשיו בודקים איזה אחוז הוא מתוך מה שהיה לפני השינוי.' }],
    hints: [`קודם מחשבים בכמה זה השתנה:\n$${hi} - ${lo}$`, `עכשיו בודקים איזה אחוז זה מתוך מה שהיה **לפני** השינוי, $${A}$.`],
    solution: [{ t: 'קודם מחשבים את השינוי:' }, { m: `${hi} - ${lo} = ${c}` }, { t: `איזה אחוז הוא $${c}$ מתוך $${A}$, מה שהיה לפני השינוי?` }, ...way.steps],
  });
}

/* ======================================================================
   יחידה ב׳, שלב 4: מה היה המחיר לפני?
   ====================================================================== */
const OR_SETS = {
  1: { down: [[50, 2], [25, 4], [20, 10], [10, 10]], up: [[10, 10], [25, 4], [50, 2], [20, 10]] },
  2: { down: [[30, 10], [40, 10], [15, 20], [5, 20], [60, 10], [75, 4]], up: [[15, 20], [5, 20], [30, 10], [40, 10], [12, 100]] },
  3: { down: [[35, 20], [12, 100], [8, 100], [45, 20], [30, 10], [15, 20]], up: [[8, 100], [12, 100], [35, 20], [6, 100], [4, 100]] },
};
const FRUITS = [['גויאבות', 'היו עולות'], ['אפרסקים', 'היו עולים'], ['תפוזים', 'היו עולים'], ['אגסים', 'היו עולים']];
function original(level, ctx = {}) {
  const t = kind(ctx, 'or', level === 1 ? ['down', 'up', 'down'] : level === 2 ? ['down', 'up', 'down', 'up'] : ['fruit', 'down', 'salary', 'up']);
  let p, X, up, prompt, what = 'המחיר המקורי';
  const k = kid();
  if (t === 'fruit') {
    up = false; p = 30; X = F(pick([12, 15, 18, 24, 30, 36]));
    const [fruit, verb] = pick(FRUITS), n = pick([4, 5, 6, 8]);
    const Y = X.mul(70).div(100);
    prompt = `${k.n} ${g(k, 'קנה', 'קנתה')} $${n}$ ${fruit} בהנחה של $30%$, ו${g(k, 'שילם', 'שילמה')} $${money(Y)}$ ₪. כמה ${verb} ה${fruit} האלה בלי ההנחה?`;
  } else if (t === 'salary') {
    up = true; p = pick([2, 4, 5, 8, 10, 12, 20]); X = F(pick([4000, 5000, 6000, 8000]));
    const Y = X.mul(100 + p).div(100);
    prompt = `אחרי העלאה של $${p}%$, ${k.n} ${g(k, 'מרוויח', 'מרוויחה')} $${D(Y)}$ ₪ בחודש. כמה ${g(k, 'הוא הרוויח', 'היא הרוויחה')} לפני ההעלאה?`;
    what = 'הסכום';
  } else {
    up = t === 'up';
    const set = OR_SETS[level][up ? 'up' : 'down'], hi = level === 1 ? 300 : level === 2 ? 400 : 600, opts = [];
    for (const [pp, m] of set) for (let x = Math.ceil(20 / m) * m; x <= hi; x += m) opts.push([pp, x]);
    const [pp, x] = pick(opts);
    p = pp; X = F(x);
    const Y = X.mul(up ? 100 + p : 100 - p).div(100), item = itemFor(X);
    prompt = up ? `אחרי התייקרות של $${p}%$, המחיר של ${item} הוא $${money(Y)}$ ₪. מה היה המחיר לפני ההתייקרות?` : `אחרי הנחה של $${p}%$, המחיר של ${item} הוא $${money(Y)}$ ₪. מה היה המחיר לפני ההנחה?`;
  }
  const q = up ? 100 + p : 100 - p, f = F(q, 100), Y = X.mul(f), ww = wholeWay(q, Y, X, what);
  const sal = t === 'salary';
  const first = up
    ? `אחרי ${sal ? 'העלאה' : 'התייקרות'} של $${p}%$, ${sal ? 'המשכורת החדשה היא' : 'המחיר החדש הוא'} $${q}%$ מ${sal ? 'המשכורת הקודמת' : 'המחיר המקורי'}. כלומר, $${q}%$ ${sal ? 'מהמשכורת הקודמת' : 'מהמחיר המקורי'} הם $${money(Y)}$ ₪.`
    : `אחרי הנחה של $${p}%$ משלמים $${q}%$ מהמחיר המקורי. כלומר, $${q}%$ מהמחיר המקורי הם $${money(Y)}$ ₪.`;
  return shekel({
    prompt, answer: X, check: { val: `${J(Y)} * 100 / ${q}` },
    known: up
      ? [{ v: Y.mul(100 - p).div(100), msg: `הורדתם ${p}% מהסכום החדש. אבל ${sal ? 'ההעלאה' : 'ההתייקרות'} הייתה ${p}% מהסכום המקורי, שהוא קטן יותר.` }, { v: Y.sub(p), msg: `הורדתם ${p} שקלים. אבל העלייה הייתה ${p} אחוזים, וזה לא אותו דבר.` }]
      : [{ v: Y.mul(100 + p).div(100), msg: `הוספתם ${p}% מהמחיר אחרי ההנחה. אבל ההנחה הייתה ${p}% מהמחיר המקורי, שהוא גדול יותר.` }, { v: Y.add(p), msg: `הוספתם ${p} שקלים. אבל ההנחה הייתה ${p} אחוזים, וזה לא אותו דבר.` }],
    hints: [first, ww.hint1, `או כמו בסרטון, במשוואה. קוראים ל${sal ? 'משכורת הקודמת' : 'מחיר המקורי'} $x$:\n$${D(f)}x = ${D(Y)}$`],
    solution: [{ t: first }, ...ww.steps, { t: `או כמו בסרטון, במשוואה. קוראים ל${sal ? 'משכורת הקודמת' : 'מחיר המקורי'} $x$:` }, { m: `${D(f)}x = ${D(Y)}` }, { m: `x = ${D(Y)} : ${D(f)} = ${D(X)}` }],
  });
}

/* ======================================================================
   יחידה ב׳, שלב 5: שינוי אחרי שינוי
   ====================================================================== */
const ok2 = v => decs(v) <= 2;
function twoChanges(level, ctx = {}) {
  const t = kind(ctx, 'tw', level === 1 ? ['upDown', 'downUp'] : level === 2 ? ['twoDown', 'twoUp', 'twoDown'] : ['total', 'cmp', 'totalUD', 'twoDown']);
  if (t === 'cmp') {
    const v = pick(['ud', 'dd']), p = pick([5, 10, 20, 25, 30, 40, 50]);
    if (v === 'ud') {
      const upFirst = Math.random() < 0.5, lower = 'נמוך יותר';
      const opts = [lower, 'בדיוק אותו מחיר', 'גבוה יותר'];
      const f1 = F(100 + (upFirst ? p : -p), 100), f2 = F(100 + (upFirst ? -p : p), 100), prod = f1.mul(f2);
      return choT({
        prompt: `מחיר ${upFirst ? 'עלה' : 'ירד'} ב־$${p}%$, ואחר כך ${upFirst ? 'ירד' : 'עלה'} ב־$${p}%$. מה המחיר עכשיו, לעומת המחיר שהיה בהתחלה?`,
        ...chooseS(lower, opts.slice(1)), check: { text: lower },
        hints: ['נסו עם מחיר של $100$ ₪.', 'השינוי השני מחושב מהמחיר החדש, לא מהמחיר שהיה בהתחלה.'],
        solution: [{ t: 'נניח שהמחיר היה $100$ ₪. אחרי השינוי הראשון:' }, { m: `100 * ${D(f1)} = ${D(f1.mul(100))}` }, { t: 'ואחרי השינוי השני, מהמחיר החדש:' }, { m: `${D(f1.mul(100))} * ${D(f2)} = ${D(prod.mul(100))}` }, { t: `${upFirst ? 'הירידה' : 'העלייה'} חושבה מסכום ${upFirst ? 'גדול' : 'קטן'} יותר, ולכן היא ${upFirst ? 'גדולה' : 'קטנה'} יותר בשקלים. לכן המחיר עכשיו נמוך יותר.` }],
      });
    }
    const p2 = p === 50 ? 20 : p, both = 2 * p2, less = `פחות מ־$${both}%$`;
    const prod = F(100 - p2, 100).mul(F(100 - p2, 100));
    return choT({
      prompt: `בחנות נתנו הנחה של $${p2}%$, ואחר כך עוד הנחה של $${p2}%$ על המחיר החדש. מה גודל ההנחה בסך הכול?`,
      ...chooseS(less, [`בדיוק $${both}%$`, `יותר מ־$${both}%$`]), check: { text: less },
      hints: ['נסו עם מחיר של $100$ ₪.', 'ההנחה השנייה היא מהמחיר אחרי ההנחה הראשונה, שהוא קטן יותר.'],
      solution: [{ t: 'נניח שהמחיר היה $100$ ₪. אחרי שתי ההנחות:' }, { m: `100 * ${D(F(100 - p2, 100))} * ${D(F(100 - p2, 100))} = ${D(prod.mul(100))}` }, { t: `המחיר ירד ב־$${D(F(100).sub(prod.mul(100)))}$ ₪, כלומר ב־$${D(F(100).sub(prod.mul(100)))}%$. זה פחות מ־$${both}%$.` }],
    });
  }
  if (t === 'total' || t === 'totalUD') {
    let p1, p2, prompt, f1, f2;
    if (t === 'total') {
      [p1, p2] = pick([[20, 10], [10, 10], [50, 20], [25, 20], [20, 20], [10, 20], [25, 10], [30, 10], [10, 50], [40, 25]]);
      f1 = F(100 - p1, 100); f2 = F(100 - p2, 100);
      prompt = `בחנות נתנו הנחה של $${p1}%$, ואחר כך עוד הנחה של $${p2}%$ על המחיר החדש. בכמה אחוזים ירד המחיר בסך הכול?`;
    } else {
      p1 = p2 = pick([10, 20, 30, 40, 50, 5]);
      f1 = F(100 + p1, 100); f2 = F(100 - p2, 100);
      prompt = `מחיר עלה ב־$${p1}%$, ואחר כך ירד ב־$${p2}%$. בכמה אחוזים הוא ירד בסך הכול, לעומת המחיר שהיה בהתחלה?`;
    }
    const y1 = f1.mul(100), y2 = y1.mul(f2), ans = F(100).sub(y2);
    return pctIn({
      prompt, answer: ans, check: { val: `100 - 100 * ${J(f1)} * ${J(f2)}` },
      known: t === 'total' ? [{ v: p1 + p2, msg: 'לא מחברים את ההנחות. ההנחה השנייה היא מהמחיר אחרי ההנחה הראשונה, ולכן היא קטנה יותר בשקלים.' }] : [{ v: y2, msg: 'זה המחיר הסופי, באחוזים מהמחיר שבהתחלה. השאלה שואלת בכמה אחוזים הוא ירד.' }],
      hints: ['נניח שהמחיר היה $100$ ₪. כמה הוא אחרי שני השינויים?', `אחרי השינוי הראשון:\n$100 * ${D(f1)} = ${D(y1)}$`],
      solution: [{ t: 'נניח שהמחיר היה $100$ ₪. אחרי השינוי הראשון:' }, { m: `100 * ${D(f1)} = ${D(y1)}` }, { t: 'אחרי השינוי השני, מהמחיר החדש:' }, { m: `${D(y1)} * ${D(f2)} = ${D(y2)}` }, { t: `המחיר ירד מ־$100$ ל־$${D(y2)}$. בכמה הוא ירד? מחסרים:` }, { m: `100 - ${D(y2)} = ${D(ans)}` }, { t: `$${D(ans)}$ מתוך $100$ זה:` }, { m: `${fr(D(ans), 100)} = ${D(ans)}%` }],
    });
  }
  let N, p1, p2, f1, f2, prompt, kn;
  for (;;) {
    if (t === 'upDown' || t === 'downUp') {
      N = F(pick([100, 200, 50, 400, 80, 120, 300, 60])); p1 = p2 = pick([10, 20, 50, 25]);
      f1 = F(100 + (t === 'upDown' ? p1 : -p1), 100); f2 = F(100 + (t === 'upDown' ? -p2 : p2), 100);
    } else {
      N = F(pick([100, 200, 400, 80, 120, 160, 300, 500, 240])); [p1, p2] = pick(t === 'twoUp' ? [[10, 10], [20, 10], [50, 20], [10, 20], [20, 25], [50, 10]] : [[20, 10], [10, 10], [25, 20], [20, 20], [50, 20], [10, 50], [25, 10], [40, 25]]);
      const s = t === 'twoUp' ? 1 : -1;
      f1 = F(100 + s * p1, 100); f2 = F(100 + s * p2, 100);
    }
    if (ok2(N.mul(f1)) && ok2(N.mul(f1).mul(f2))) break;
  }
  const y1 = N.mul(f1), y2 = y1.mul(f2), item = itemFor(N);
  if (t === 'upDown') { prompt = `המחיר של ${item} היה $${D(N)}$ ₪. הוא עלה ב־$${p1}%$, ואחר כך ירד ב־$${p2}%$. מה המחיר עכשיו?`; kn = [{ v: N, msg: 'השינוי השני מחושב מהמחיר החדש, ולכן המחיר לא חוזר בדיוק למה שהיה.' }, { v: y1, msg: 'זה המחיר אחרי העלייה בלבד. עכשיו צריך גם את הירידה.' }]; }
  else if (t === 'downUp') { prompt = `המחיר של ${item} היה $${D(N)}$ ₪. הוא ירד ב־$${p1}%$, ואחר כך עלה ב־$${p2}%$. מה המחיר עכשיו?`; kn = [{ v: N, msg: 'השינוי השני מחושב מהמחיר החדש, ולכן המחיר לא חוזר בדיוק למה שהיה.' }, { v: y1, msg: 'זה המחיר אחרי הירידה בלבד. עכשיו צריך גם את העלייה.' }]; }
  else if (t === 'twoUp') { prompt = `המחיר של ${item} היה $${D(N)}$ ₪. הוא עלה ב־$${p1}%$, ואחר כך שוב עלה ב־$${p2}%$. מה המחיר עכשיו?`; kn = [{ v: N.mul(100 + p1 + p2).div(100), msg: 'לא מחברים את האחוזים. העלייה השנייה היא מהמחיר החדש, שהוא גבוה יותר.' }, { v: y1, msg: 'זה המחיר אחרי העלייה הראשונה בלבד.' }]; }
  else { prompt = `על ${item} שעולה $${D(N)}$ ₪ קיבלו הנחה של $${p1}%$, ואחר כך עוד הנחה של $${p2}%$ על המחיר החדש. כמה שילמו?`; kn = [{ v: N.mul(100 - p1 - p2).div(100), msg: 'לא מחברים את ההנחות. ההנחה השנייה היא מהמחיר אחרי ההנחה הראשונה.' }, { v: y1, msg: 'זה המחיר אחרי ההנחה הראשונה בלבד.' }]; }
  return shekel({
    prompt, answer: y2, check: { val: `${J(N)} * ${J(f1)} * ${J(f2)}` }, known: kn,
    hints: [`קודם מחשבים את המחיר אחרי השינוי הראשון:\n$${D(N)} * ${D(f1)}$`, `השינוי השני מחושב מהמחיר **החדש**:\n$${D(y1)} * ${D(f2)}$`],
    solution: [{ t: 'אחרי השינוי הראשון:' }, { m: `${D(N)} * ${D(f1)} = ${D(y1)}` }, { t: 'השינוי השני מחושב מהמחיר החדש:' }, { m: `${D(y1)} * ${D(f2)} = ${D(y2)}` }, ...(t === 'upDown' || t === 'downUp' ? [{ t: `המחיר לא חזר ל־$${D(N)}$ ₪, כי השינוי השני חושב מסכום אחר.` }] : [])],
  });
}

/* ======================================================================
   הסברים כתובים
   ====================================================================== */
const MEANING_LESSON = [
  { t: 'בריבוע הזה צבועים $37$ ריבועים קטנים מתוך $100$, כלומר $37%$ מהריבוע:' },
  { svg: grid100(37, { aria: 'ריבוע שמחולק ל־100 ריבועים קטנים, ו־37 מהם צבועים' }) },
  { m: `37% = ${fr(37, 100)}` },
  { t: '$100%$ זה השלם כולו. ואפשר גם יותר מ־$100%$: שלם אחד, ועוד $9$ מאיות משלם נוסף, הם:' },
  { svg: grids([{ on: 100, lab: '100%' }, { on: 9, lab: '9%' }], { aria: 'שני ריבועים של 100: הראשון צבוע כולו, ובשני צבועים 9 ריבועים קטנים' }) },
  { m: '100% + 9% = 109%' },
  { h: 'כדאי לזכור' },
  { table: { head: ['אחוז', 'שבר', 'במילים'], rows: [['$50%$', '${1/2}$', 'חצי'], ['$25%$', '${1/4}$', 'רבע'], ['$75%$', '${3/4}$', 'שלושה רבעים'], ['$20%$', '${1/5}$', 'חמישית'], ['$10%$', '${1/10}$', 'עשירית'], ['$100%$', '$1$', 'השלם כולו']] } },
];
const CONVERT_LESSON = [
  { h: 'מאחוזים לשבר עשרוני' },
  { t: 'מחלקים ב־$100$, כלומר מזיזים את הנקודה שני מקומות שמאלה. במספר שלם, כמו $18$, הנקודה נמצאת בסוף:' },
  { m: `18% = ${fr(18, 100)} = 0.18` },
  { t: 'כשחסרה ספרה, משלימים אפס:' },
  { m: `7% = ${fr(7, 100)} = 0.07` },
  { h: 'משבר עשרוני לאחוזים' },
  { t: 'הפוך: כופלים ב־$100$, כלומר מזיזים את הנקודה שני מקומות ימינה:' },
  { m: '0.35 = 35%' },
  { t: 'כשיש רק ספרה אחת אחרי הנקודה, משלימים אפס בסוף:' },
  { m: '0.4 = 0.40 = 40%' },
  { h: 'משבר פשוט לאחוזים' },
  { t: 'מרחיבים את השבר כך שהמכנה יהיה $100$. בחמישיות, למשל, כופלים את המונה ואת המכנה ב־$20$:' },
  { m: `${fr(3, 5)} = ${fr(60, 100)} = 60%` },
];
const OF_LESSON = [
  { t: '$15%$ זה $15$ מאיות, כלומר $0.15$. ו"$15%$ מ־$40$" זה $0.15$ כפול $40$:' },
  { m: '0.15 * 40 = 6' },
  { h: 'דרכים קצרות, בראש' },
  { t: 'הרבה פעמים אפשר לחשב בלי כפל ארוך:' },
  { table: { head: ['כדי לחשב', 'עושים'], rows: [['$50%$', 'מחלקים ב־$2$'], ['$25%$', 'מחלקים ב־$4$'], ['$10%$', 'מחלקים ב־$10$'], ['$1%$', 'מחלקים ב־$100$'], ['$5%$', 'חצי מ־$10%$'], ['$30%$', 'פי $3$ מ־$10%$']] } },
  { t: 'למשל, $15%$ מ־$40$ זה $10%$ ועוד $5%$. קודם $10%$:' },
  { m: '40 : 10 = 4' },
  { t: '$5%$ זה חצי מזה:' },
  { m: '4 : 2 = 2' },
  { t: 'וביחד:' },
  { m: '4 + 2 = 6' },
];
const WHOLE_LESSON = [
  { h: 'מכירים חלק, ומחפשים את השלם' },
  { t: 'בכיתה יש $4$ ילדים עם משקפיים, והם $20%$ מהכיתה. כמה ילדים יש בכיתה?' },
  { svg: partsBar(10, 2, { top: '20% = 4', bottom: '100% = ?', aria: 'פס שמחולק ל־10 חלקים שווים, כל חלק 10%. שני חלקים צבועים, והם 4. כמה הוא כל הפס?' }) },
  { t: 'קודם מוצאים כמה הם $10%$. $20%$ זה פי $2$ מ־$10%$, ולכן מחלקים ב־$2$:' },
  { m: '4 : 2 = 2' },
  { t: 'ו־$100%$ הם פי $10$ מ־$10%$:' },
  { m: '2 * 10 = 20' },
  { ok: 'בדיקה: $20%$ מ־$20$ הם $4$ ✓' },
  { h: 'דרך קצרה עם שבר' },
  { t: '$20%$ זה חמישית. חמישית מהכיתה היא $4$ ילדים, ולכן בכל הכיתה יש פי $5$:' },
  { m: '4 * 5 = 20' },
  { t: 'באותו אופן: $50%$ זה חצי (השלם גדול פי $2$), $25%$ זה רבע (פי $4$), ו־$10%$ זה עשירית (פי $10$).' },
  { h: 'שימו לב' },
  { t: 'השלם גדול מהחלק. אם יצא לכם מספר קטן מ־$4$, כנראה חישבתם $20%$ מ־$4$, ולא את המספר ש־$4$ הם $20%$ ממנו.' },
];
const WHATPCT_LESSON = [
  { h: 'איזה אחוז זה?' },
  { t: 'בספר יש $40$ עמודים, ודנה קראה $12$ מהם. איזה אחוז מהספר היא קראה? כותבים שבר, החלק מתוך השלם:' },
  { m: fr(12, 40) },
  { t: 'עכשיו מצמצמים ומרחיבים, כך שהמכנה יהיה $100$:' },
  { m: `${fr(12, 40)} = ${fr(3, 10)} = ${fr(30, 100)}` },
  { t: 'ו־$30$ מתוך $100$ זה:' },
  { m: `${fr(30, 100)} = 30%` },
  { svg: partsBar(10, 3, { top: '30%', aria: 'פס שמחולק ל־10 חלקים שווים, ו־3 מהם צבועים: 12 מתוך 40 זה כמו 3 מתוך 10' }) },
  { h: 'דרך נוספת: מחלקים' },
  { t: 'מחלקים את החלק בשלם, ומקבלים שבר עשרוני:' },
  { m: '12 : 40 = 0.3' },
  { t: 'ומשבר עשרוני לאחוזים מזיזים את הנקודה שני מקומות ימינה:' },
  { m: '0.3 = 30%' },
  { h: 'שימו לב' },
  { t: 'מחלקים את החלק בשלם, ולא להפך.' },
  { t: 'לפעמים משווים מספר חדש למספר קודם. אם החדש גדול יותר, יוצא יותר מ־$100%$. למשל, השנה יש בחוג $30$ ילדים, ובשנה שעברה היו $25$:' },
  { m: `${fr(30, 25)} = ${fr(120, 100)} = 120%` },
];
const CHANGE_LESSON = [
  { h: 'הנחה' },
  { t: 'חולצה עולה $80$ ₪, ויש עליה הנחה של $25%$. קודם מחשבים כמה שקלים ההנחה. $25%$ זה רבע:' },
  { m: '80 : 4 = 20' },
  { t: 'ההנחה היא $20$ ₪, ומחסרים אותה מהמחיר:' },
  { m: '80 - 20 = 60' },
  { svg: changeBar(25, 'down') },
  { h: 'התייקרות' },
  { t: 'המחיר של ספר היה $40$ ₪, והוא התייקר ב־$10%$. כלומר, עכשיו הוא יקר יותר. $10%$ מ־$40$ הם:' },
  { m: '40 : 10 = 4' },
  { t: 'ומוסיפים את זה למחיר:' },
  { m: '40 + 4 = 44' },
  { h: 'שימו לב' },
  { t: 'הנחה של $25%$ היא לא $25$ שקלים. היא $25%$ מהמחיר.' },
];
const FACTOR_LESSON = [
  { t: 'משחק עולה $50$ ₪, ויש עליו הנחה של $20%$. משלמים $80%$ מהמחיר, ו־$80%$ זה $0.8$. לכן מספיק כפל אחד:' },
  { m: '50 * 0.8 = 40' },
  { svg: changeBar(20, 'down') },
  { t: 'המחיר של ספר היה $40$ ₪, והוא התייקר ב־$15%$. המחיר החדש הוא $115%$ מהמחיר הקודם, ו־$115%$ זה $1.15$:' },
  { m: '40 * 1.15 = 46' },
  { svg: changeBar(15, 'up') },
  { h: 'במה כופלים?' },
  { table: { head: ['השינוי', 'המחיר החדש', 'כופלים ב־'], rows: [['הנחה של $20%$', '$80%$', '$0.8$'], ['הנחה של $5%$', '$95%$', '$0.95$'], ['התייקרות של $15%$', '$115%$', '$1.15$'], ['התייקרות של $50%$', '$150%$', '$1.5$']] } },
];
const PCTCHANGE_LESSON = [
  { t: 'המחיר של כרטיס עלה מ־$50$ ₪ ל־$60$ ₪. בכמה אחוזים הוא עלה? קודם מחשבים את השינוי:' },
  { m: '60 - 50 = 10' },
  { t: 'ועכשיו בודקים איזה אחוז הוא השינוי מתוך המחיר **הקודם**:' },
  { m: `${fr(10, 50)} = ${fr(20, 100)} = 20%` },
  { svg: changeBar(20, 'up', { aria: 'פס של המחיר הקודם, 50 שקלים שהם 100%, ואחריו התוספת: 10 שקלים, שהם עוד 20%' }) },
  { h: 'שימו לב' },
  { t: 'תמיד מחלקים במה שהיה לפני השינוי. מ־$80$ ל־$100$ השינוי הוא $20$, מתוך $80$:' },
  { m: `${fr(20, 80)} = 25%` },
  { t: 'אבל מ־$100$ ל־$80$ זה אותו שינוי, מתוך $100$:' },
  { m: `${fr(20, 100)} = 20%` },
];
const ORIGINAL_LESSON = [
  { t: 'ננסה קודם בלי משוואה. למחיר שהיה לפני ההנחה קוראים המחיר המקורי. הוא השלם, כלומר $100%$, ו־$70%$ ממנו הם $12.60$ ₪:' },
  { svg: partsBar(10, 7, { top: '70% = 12.60', bottom: '100% = ?', aria: 'פס שמחולק ל־10 חלקים שווים, כל חלק 10%. שבעה חלקים צבועים, והם 12.60 שקלים. כמה הוא כל הפס?' }) },
  { t: 'כמה הם $10%$? מחלקים ב־$7$:' },
  { m: '12.6 : 7 = 1.8' },
  { t: 'ו־$100%$ הם פי $10$:' },
  { m: '1.8 * 10 = 18' },
  { t: 'המחיר המקורי היה $18$ ₪.' },
  { h: 'במשוואה, כמו בסרטון' },
  { t: 'קוראים למחיר המקורי $x$. $70%$ ממנו זה $0.7$ כפול $x$, וכותבים בקיצור $0.7x$:' },
  { m: '0.7x = 12.6' },
  { t: 'כדי למצוא את $x$, מחלקים ב־$0.7$:' },
  { m: 'x = 12.6 : 0.7 = 18' },
  { h: 'שימו לב' },
  { t: 'לא מוסיפים $30%$ ל־$12.60$. ההנחה הייתה $30%$ מהמחיר **המקורי**, שהוא גדול יותר.' },
];
const TWO_LESSON = [
  { t: 'מחיר של $100$ ₪ עלה ב־$10%$:' },
  { m: '100 * 1.1 = 110' },
  { t: 'ואחר כך ירד ב־$10%$. אבל עכשיו ה־$10%$ הם מ־$110$, ולא מ־$100$:' },
  { m: '110 * 0.9 = 99' },
  { t: 'המחיר לא חזר ל־$100$ ₪. הוא נמוך יותר, כי הירידה חושבה ממחיר גבוה יותר.' },
  { h: 'שתי הנחות' },
  { t: 'הנחה של $20%$, ואחריה עוד הנחה של $10%$ על המחיר החדש, לא נותנות ביחד הנחה של $30%$. למשל, המחיר היה $200$ ₪. אחרי ההנחה הראשונה:' },
  { m: '200 * 0.8 = 160' },
  { t: 'ואחרי ההנחה השנייה:' },
  { m: '160 * 0.9 = 144' },
  { t: 'בסך הכול המחיר ירד מ־$200$ ל־$144$, כלומר ב־$56$ ₪, שהם $28%$ מ־$200$.' },
];

/* ======================================================================
   ייצוא
   ====================================================================== */
export const GEN_A = { meaning, pctConvert, pctOf, whole, whatPct };
export const TEST_PLAN_A = [['meaning', 2], ['pctConvert', 1], ['pctConvert', 2], ['pctOf', 2], ['pctOf', 3], ['whole', 2], ['whole', 3], ['whatPct', 2], ['whatPct', 3], ['meaning', 3]];
export const UNIT_A = {
  id: 'percent-1',
  title: 'אחוזים',
  grade: 'כיתות ו׳–ז׳',
  blurb: 'מה זה אחוז, איך כותבים אותו כשבר, איך מחשבים אחוז מכמות, ואיך מוצאים את השלם או את האחוז.',
  prereq: { id: 'decimals', text: 'אחוזים נשענים על שברים עשרוניים. מתקשים איתם? כדאי לעבור קודם על היחידה' },
  steps: [
    { title: 'מה זה אחוז?', gen: 'meaning', about: 'אחוז פירושו "מתוך 100". אם מחלקים ריבוע ל־100 ריבועים קטנים וצובעים 20 מהם, צבענו $20%$ מהריבוע. ו־$100%$ זה הריבוע כולו.', video: { id: 'FRrqhrMAWAM', title: 'תיאור משמעות האחוז', dur: '3:01' }, lesson: MEANING_LESSON },
    { title: 'אחוז, שבר ושבר עשרוני', gen: 'pctConvert', about: 'אחוזים, שבר פשוט ושבר עשרוני הם שלוש דרכים לכתוב את אותו מספר. כותבים את האחוזים כשבר שהמכנה שלו 100, ומשם קל לעבור לשבר עשרוני או לצמצם. למשל:\n$18% = {18/100} = 0.18$', video: { id: 'M5WfCAzTX9E', title: 'ייצוג מספר כעשרוני, אחוזים ושבר', dur: '3:33' }, lesson: CONVERT_LESSON },
    { title: 'כמה זה אחוז מכמות?', gen: 'pctOf', about: 'למשל, כמה זה $15%$ מ־40? בסרטון כותבים את האחוזים כשבר עשרוני, וכופלים:\n$0.15 * 40 = 6$\nויש גם דרכים קצרות, שמתאימות לחישוב בראש.', video: { id: 'wvtDL03yF_Y', title: 'אחוזים', part: 'עד 1:22', dur: '1:22', end: 82 }, lesson: OF_LESSON },
    { title: 'מוצאים את השלם', gen: 'whole', about: 'הפעם יודעים רק חלק, ומחפשים את השלם. קודם מוצאים כמה הם $10%$, ואחר כך כמה הם $100%$. למשל, אם $30%$ ממספר הם 6, אז $10%$ הם 2, ו־$100%$ הם 20.', lesson: WHOLE_LESSON },
    { title: 'איזה אחוז?', gen: 'whatPct', about: 'יודעים את החלק ואת השלם, ושואלים איזה אחוז הוא החלק. כותבים שבר, החלק מתוך השלם, ומביאים אותו למכנה 100. למשל, 3 מתוך 5:\n${3/5} = {60/100} = 60%$', lesson: WHATPCT_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN_A.length, pass: 8 },
};

export const GEN_B = { change, factor, pctChange, original, twoChanges };
export const TEST_PLAN_B = [['change', 2], ['change', 3], ['factor', 2], ['factor', 3], ['pctChange', 2], ['pctChange', 3], ['original', 2], ['original', 3], ['twoChanges', 2], ['twoChanges', 3]];
export const UNIT_B = {
  id: 'percent-2',
  title: 'הנחות, התייקרויות ושינוי באחוזים',
  grade: 'כיתות ז׳–ח׳',
  blurb: 'המחיר אחרי הנחה או התייקרות, בכמה אחוזים משהו השתנה, מה היה המחיר לפני השינוי, ושני שינויים זה אחרי זה.',
  prereq: { id: 'percent-1', text: 'זו יחידת ההמשך. כדאי לעבור קודם על היחידה' },
  steps: [
    { title: 'הנחה והתייקרות', gen: 'change', about: 'הנחה מורידה את המחיר, והתייקרות מעלה אותו. קודם מחשבים בכמה שקלים המחיר משתנה. אחר כך מחסרים את הסכום הזה מהמחיר, או מוסיפים אותו.', lesson: CHANGE_LESSON },
    { title: 'בכפל אחד', gen: 'factor', about: 'אפשר לחשב את המחיר החדש בכפל אחד, בלי לחשב קודם בכמה שקלים הוא משתנה. אחרי הנחה של $20%$ משלמים $80%$ מהמחיר, ולכן כופלים ב־0.8. אחרי התייקרות של $15%$ המחיר הוא $115%$ מהמחיר הקודם, ולכן כופלים ב־1.15.', lesson: FACTOR_LESSON },
    { title: 'בכמה אחוזים זה השתנה?', gen: 'pctChange', about: 'משהו עלה או ירד, ורוצים לדעת בכמה אחוזים. קודם מחשבים בכמה הוא השתנה, ואחר כך בודקים איזה אחוז הוא השינוי מתוך מה שהיה **לפני** השינוי.', lesson: PCTCHANGE_LESSON },
    { title: 'מה היה המחיר לפני?', gen: 'original', about: 'אחרי הנחה של $30%$ שילמו 12.60 ₪. מה היה המחיר לפני ההנחה? שילמו $70%$ ממנו, ולכן $70%$ הם 12.60 ₪. מוצאים כמה הם $10%$, ואז כמה הם $100%$. בסרטון קוראים למחיר המקורי $x$ ופותרים במשוואה, אבל אפשר גם בלי משוואה.', video: { id: 'b7biadhrYCs', title: 'שאלה נוספת באחוזים', dur: '6:19' }, lesson: ORIGINAL_LESSON },
    { title: 'שינוי אחרי שינוי', gen: 'twoChanges', about: 'לפעמים מחיר משתנה פעמיים. השינוי השני מחושב מהמחיר החדש, ולא מהמחיר שהיה בהתחלה. לכן אם מחיר עלה ב־$10%$ ואחר כך ירד ב־$10%$, הוא לא חוזר למה שהיה.', lesson: TWO_LESSON },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN_B.length, pass: 8 },
};
