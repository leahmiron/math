// equations2.js · היחידה "משוואות עם שברים ובעיות מילוליות": מבנה היחידה ומחוללי התרגילים.
// ההמשך של "משוואות עם נעלם אחד". התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בכל סרטון ובאותם מונחים.

import { rnd, pick, rndNZ, shuffle, Q, make, solveLin } from './exercises.js';

/* ---------- עזרים ---------- */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
const F = (n, d = 1) => new Q(n, d);
const M = v => Q.of(v).toMath(); // 5, -{3/4}
const PM = v => (Q.of(v).valueOf() < 0 ? `(${M(v)})` : M(v)); // מספר שלילי באמצע תרגיל: בסוגריים
const J = v => { const q = Q.of(v); return q.d === 1 ? `(${q.n})` : `(${q.n}/${q.d})`; }; // לבדיקה האוטומטית
const NOTE = 'אפשר לכתוב שבר, למשל 5/3, או מספר מעורב, למשל \u20661 2/3\u2069.'; // בידוד משמאל לימין, אחרת מוצג "2/3 1"
const absQ = v => (Q.of(v).valueOf() < 0 ? Q.of(v).mul(-1) : Q.of(v));
// k כפול x: x,  -x,  3x,  {3/4}x,  -{3/4}x
function cx(k, v = 'x') { k = Q.of(k); if (k.eq(1)) return v; if (k.eq(-1)) return `-${v}`; return `${M(k)}${v}`; }
// ביטוי לינארי עם מקדמים שיכולים להיות שברים: [[מקדם, 'x'], [מספר]]
function lin(terms) {
  let s = '';
  for (const [c0, v] of terms) {
    const c = Q.of(c0);
    if (c.n === 0) continue;
    const neg = c.n < 0, a = neg ? c.mul(-1) : c;
    const body = v ? (a.eq(1) ? v : `${M(a)}${v}`) : M(a);
    s += s === '' ? (neg ? '-' : '') + body : (neg ? ' - ' : ' + ') + body;
  }
  return s || '0';
}
const ans = v => { const q = Q.of(v); return !q.isInt() && Math.abs(q.n) > q.d ? `${q.toMath()} = ${q.toMixed()}` : q.toMath(); };
const eqQ = o => make({ label: 'x =', labelDir: 'ltr', ...o, ...(Q.of(o.answer).isInt() ? {} : { note: NOTE }) });
function kind(ctx, key, list) {
  const bag = ctx.bag || (ctx.bag = {});
  bag.last ||= {};
  const opts = list.length > 1 ? list.filter(t => t !== bag.last[key]) : list;
  const t = pick(opts.length ? opts : list);
  bag.last[key] = t;
  return t;
}
function choose(correct, wrongs, max = 4) {
  const out = [correct];
  for (const w of wrongs) { if (out.length >= max) break; if (w != null && w !== '' && !out.includes(w)) out.push(w); }
  const sh = shuffle(out);
  return { choices: sh, correct: sh.indexOf(correct) };
}
function coprime(minA = 2, maxA = 7, minB = 2, maxB = 9) {
  for (;;) { const a = rnd(minA, maxA), b = rnd(minB, maxB); if (a !== b && gcd(a, b) === 1) return [a, b]; }
}
// הכפלה בהופכי של המקדם: מ־k·x = r ל־x
function recipSteps(k, r, lhs) {
  const rec = F(1).div(k), x = Q.of(r).div(k);
  return [
    { t: `המקדם של $x$ הוא $${M(k)}$. נכפיל את שני האגפים בהופכי שלו, $${M(rec)}$:` },
    { m: `${PM(rec)} * ${Q.of(k).valueOf() < 0 ? `(${lhs})` : lhs} = ${PM(rec)} * ${PM(r)}` },
    { m: `x = ${ans(x)}` },
  ];
}
const KIDS = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
const ADULTS = [['אמא', 1], ['אבא', 0], ['הדודה', 1], ['הדוד', 0]];
const who = list => { const [n, f] = pick(list); return { n, f: !!f }; };
const g = (p, m, f) => (p.f ? f : m);
const yrs = t => (t === 1 ? 'שנה' : t === 2 ? 'שנתיים' : `${t} שנים`);

/* ======================================================================
   שלב 1 · מקדם שהוא שבר   (סרטון: 5x = 20,  −¾x = 10/13: מכפילים בהופכי של המקדם)
   ====================================================================== */
function fracCoef(level, ctx = {}) {
  const form = kind(ctx, 'fc', level === 1 ? ['div', 'coef', 'coef'] : level === 2 ? ['coef', 'neg', 'div'] : ['frac', 'frac', 'neg']);
  let k, r, x, lhs;
  if (form === 'div') {
    const b = rnd(2, 9), c = level === 1 ? rnd(2, 12) : rndNZ(-12, 12);
    k = F(1, b); r = F(c); x = F(b * c); lhs = `{x/${b}}`;
  } else {
    const [a, b] = coprime(2, 7, 2, 9), s = form === 'neg' || (level === 3 && Math.random() < 0.5) ? -1 : 1;
    k = F(s * a, b); lhs = cx(k);
    if (form === 'frac') {
      let p, q; do { p = rndNZ(-15, 15); q = rnd(2, 13); } while (gcd(p, q) !== 1);
      r = F(p, q); x = r.div(k);
    } else {
      const m = level === 1 ? rnd(1, 6) : rndNZ(-6, 8);
      x = F(b * m); r = k.mul(x);
    }
  }
  const rec = F(1).div(k);
  return eqQ({
    prompt: `פתרו את המשוואה:\n$${lhs} = ${M(r)}$`, answer: x, check: { lhs: `${J(k)}*x`, rhs: J(r) },
    hints: [
      form === 'div' ? `$${lhs}$ זה כמו $${cx(k)}$: המקדם של $x$ הוא $${M(k)}$.` : `המספר שכופל את $x$ נקרא המקדם של $x$. כאן המקדם הוא $${M(k)}$.`,
      `כדי לבודד את $x$ נכפיל את שני האגפים בהופכי של המקדם. ההופכי של $${M(k)}$ הוא $${M(rec)}$${form === 'div' ? '' : ' (הופכים את השבר)'}.`,
      `$x = ${PM(r)} * ${PM(rec)}$`,
    ],
    solution: [
      ...(form === 'div' ? [{ t: `$${lhs}$ זה כמו $${cx(k)}$.` }] : []),
      ...recipSteps(k, r, lhs),
      { ok: `בדיקה: $${M(k)} * ${PM(x)} = ${M(r)}$ ✓` },
    ],
  });
}

/* ======================================================================
   שלב 2 · שני שלבים עם שברים   (סרטון: 2x + 3 = −15,  −½x + ¾ = 5/6)
   ====================================================================== */
function fracTwo(level, ctx = {}) {
  const form = kind(ctx, 'ft', level === 1 ? ['div', 'coef'] : level === 2 ? ['div', 'coef', 'neg'] : ['fracConst', 'fracConst', 'neg']);
  let k, c, d, x, lhsX;
  if (form === 'fracConst') {
    const [a, b] = pick([[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [3, 5]]), s = Math.random() < 0.5 ? -1 : 1;
    k = F(s * a, b); lhsX = cx(k);
    let p, q, u, w; do { q = pick([2, 3, 4, 5, 6]); p = rndNZ(-q * 2, q * 2); w = pick([2, 3, 4, 6, 8, 12]); u = rndNZ(-w * 2, w * 2); } while (gcd(p, q) !== 1 || gcd(u, w) !== 1 || F(p, q).eq(F(u, w)));
    c = F(p, q); d = F(u, w); x = d.sub(c).div(k);
  } else {
    if (form === 'div') { const b = rnd(2, 9); k = F(1, b); lhsX = `{x/${b}}`; }
    else { const [a, b] = coprime(2, 5, 2, 7); k = F(form === 'neg' ? -a : a, b); lhsX = cx(k); }
    x = F(k.d * (level === 1 ? rnd(1, 6) : rndNZ(-6, 7)));
    c = F(level === 1 ? rnd(1, 15) : rndNZ(-15, 15)); d = k.mul(x).add(c);
  }
  const rhs1 = d.sub(c), cPos = c.valueOf() > 0;
  const subLine = cPos ? `${lhsX} = ${M(d)} - ${M(c)}` : `${lhsX} = ${M(d)} + ${M(absQ(c))}`;
  const frac = !c.isInt() || !d.isInt();
  const lcdNote = frac ? [{ t: `כדי לחסר שברים, נמצא מכנה משותף (${lcm(c.d, d.d)}):` }] : [];
  return eqQ({
    prompt: `פתרו את המשוואה:\n$${lin([[k, 'x'], [c]]).replace(cx(k), lhsX)} = ${M(d)}$`, answer: x,
    check: { lhs: `${J(k)}*x + ${J(c)}`, rhs: J(d) },
    hints: [
      'קודם נפטרים מהמספר שמחובר (או מחוסר) ל־$x$, ורק אחר כך מטפלים במקדם.',
      `${cPos ? `נחסר $${M(c)}$ משני האגפים` : `נוסיף $${M(absQ(c))}$ לשני האגפים`}: $${lhsX} = ${M(rhs1)}$.`,
      `עכשיו נכפיל את שני האגפים בהופכי של המקדם, $${M(F(1).div(k))}$.`,
    ],
    solution: [
      { t: cPos ? `נחסר $${M(c)}$ משני האגפים:` : `נוסיף $${M(absQ(c))}$ לשני האגפים:` },
      { m: subLine },
      ...lcdNote,
      { m: `${lhsX} = ${M(rhs1)}` },
      ...recipSteps(k, rhs1, lhsX),
      { ok: `בדיקה: $${M(k)} * ${PM(x)} ${cPos ? '+' : '-'} ${M(absQ(c))} = ${M(d)}$ ✓` },
    ],
  });
}

/* ======================================================================
   שלב 3 · כופלים במכנה המשותף   (סרטון: ¾x + 2 = ⅜x − 4  →  כופלים ב־8)
   ====================================================================== */
function lcdEq(level, ctx = {}) {
  const form = kind(ctx, 'lcd', level === 1 ? ['sum', 'sum2'] : level === 2 ? ['video', 'sum', 'video'] : ['paren', 'video', 'paren']);
  if (form === 'sum' || form === 'sum2') {
    let b, e; do { b = rnd(2, 6); e = rnd(2, 6); } while (b === e || lcm(b, e) > 20);
    const m = lcm(b, e), t = level === 1 ? rnd(1, 5) : rndNZ(-5, 6), x = m * t;
    const minus = form === 'sum2' && m / b !== m / e, sgn = minus ? -1 : 1, cval = x / b + sgn * x / e;
    if (cval === 0) return lcdEq(level, ctx);
    const A = m / b, E = sgn * (m / e), S = A + E;
    const eq = `{x/${b}} ${minus ? '-' : '+'} {x/${e}} = ${cval}`;
    return eqQ({
      prompt: `פתרו את המשוואה:\n$${eq}$`, answer: F(x), check: { lhs: `x/${b} ${minus ? '-' : '+'} x/${e}`, rhs: `(${cval})` },
      hints: ['כדי להיפטר מהשברים, נכפול את שני האגפים במכנה המשותף הקטן ביותר.', `המכנה המשותף הקטן ביותר של $${b}$ ו־$${e}$ הוא $${m}$.`, `אחרי הכפל ב־$${m}$: $${lin([[A, 'x'], [E, 'x']]).replace(/ \+ /, ' + ').replace(/x - /, 'x - ')} = ${m * cval}$`],
      solution: [
        { t: `המכנה המשותף הקטן ביותר של $${b}$ ו־$${e}$ הוא $${m}$. נכפול את שני האגפים ב־$${m}$, ונזכור לכפול כל איבר:` },
        { m: `${m} * {x/${b}} ${minus ? '-' : '+'} ${m} * {x/${e}} = ${m} * ${PM(cval)}` },
        { m: `${A}x ${minus ? '-' : '+'} ${Math.abs(E)}x = ${m * cval}` },
        { m: `${cx(S)} = ${m * cval}` },
        ...(S === 1 ? [] : [{ t: `נחלק את שני האגפים ב־$${PM(S)}$:` }, { m: `x = ${x}` }]),
        { ok: `בדיקה: $${eq.replace(/x/g, PM(x)).replace(/\{\((-?\d+)\)\//g, '{$1/')}$, כי $${x / b} ${minus ? '-' : '+'} ${PM(x / e)} = ${cval}$ ✓` },
      ],
    });
  }
  if (form === 'video') {
    for (;;) {
      const b = pick([2, 3, 4, 5, 6, 8]), e = pick([2, 3, 4, 6, 8]), m = lcm(b, e);
      if (b === e || m > (level === 2 ? 12 : 24)) continue;
      const a = rndNZ(-7, 7), dd = rndNZ(-7, 7), k1 = F(a, b), k2 = F(dd, e);
      if (k1.eq(k2) || k1.isInt() || k2.isInt()) continue;
      const A = k1.mul(m).valueOf(), D = k2.mul(m).valueOf();
      if (level === 2 && Math.abs(A - D) > 12) continue;
      const x = m * (level === 2 ? rndNZ(-3, 4) : rndNZ(-4, 4)), c = rndNZ(-9, 9);
      const f = c + ((A - D) * x) / m;
      if (!Number.isInteger(f) || f === 0 || Math.abs(f) > 40) continue;
      const L = lin([[k1, 'x'], [c]]), R = lin([[k2, 'x'], [f]]);
      const r = solveLin({ a: A, b: m * c, c: D, d: m * f });
      return eqQ({
        prompt: `פתרו את המשוואה:\n$${L} = ${R}$`, answer: F(x), check: { lhs: `${J(k1)}*x + (${c})`, rhs: `${J(k2)}*x + (${f})` },
        hints: ['עם שברים פחות נוח לעבוד. קודם נכפול את שני האגפים במספר שייפטר מכל המכנים.', `המכנה המשותף הקטן ביותר של $${b}$ ו־$${e}$ הוא $${m}$. נכפול ב־$${m}$ כל איבר בשני האגפים.`, `אחרי הכפל: $${lin([[A, 'x'], [m * c]])} = ${lin([[D, 'x'], [m * f]])}$`],
        solution: [
          { t: `המכנה המשותף הקטן ביותר של $${b}$ ו־$${e}$ הוא $${m}$. נכפול את שני האגפים ב־$${m}$ (כל איבר!), וכך ניפטר מהשברים:` },
          { m: `${lin([[A, 'x'], [m * c]])} = ${lin([[D, 'x'], [m * f]])}` },
          { t: 'עכשיו זו משוואה רגילה:' },
          ...r.steps,
          { ok: `בדיקה: מציבים $x = ${x}$ במשוואה המקורית. אגף שמאל: $${k1.mul(x).add(c).toMath()}$, אגף ימין: $${k2.mul(x).add(f).toMath()}$ ✓` },
        ],
      });
    }
  }
  // paren: (x + p)/b = (x + q)/e
  for (;;) {
    const b = rnd(2, 6), e = rnd(2, 6);
    if (b === e) continue;
    const m = lcm(b, e), B = m / b, E = m / e, p = rndNZ(-9, 9), q = rndNZ(-9, 9);
    if (p === q) continue;
    const x = F(E * q - B * p, B - E);
    if (x.eq(0) || Math.abs(x.valueOf()) > 60 || (!x.isInt() && x.d > 6)) continue;
    const nL = lin([[1, 'x'], [p]]), nR = lin([[1, 'x'], [q]]);
    const r = solveLin({ a: B, b: B * p, c: E, d: E * q }, { mixed: true });
    return eqQ({
      prompt: `פתרו את המשוואה:\n${'$'}{${nL}/${b}} = {${nR}/${e}}${'$'}`, answer: x, check: { lhs: `(x + (${p}))/${b}`, rhs: `(x + (${q}))/${e}` },
      hints: [`נכפול את שני האגפים במכנה המשותף, $${m}$.`, `$${m}$ חלקי $${b}$ הוא $${B}$, ו־$${m}$ חלקי $${e}$ הוא $${E}$: $${B === 1 ? '' : B}(${nL}) = ${E === 1 ? '' : E}(${nR})$`, 'פותחים סוגריים (כל איבר בסוגריים מוכפל), ופותרים כרגיל.'],
      solution: [
        { t: `המכנה המשותף הקטן ביותר של $${b}$ ו־$${e}$ הוא $${m}$. נכפול את שני האגפים ב־$${m}$:` },
        { m: `${B === 1 ? '' : B}(${nL}) = ${E === 1 ? '' : E}(${nR})` },
        { t: 'נפתח סוגריים:' },
        { m: `${lin([[B, 'x'], [B * p]])} = ${lin([[E, 'x'], [E * q]])}` },
        ...r.steps,
      ],
    });
  }
}

/* ======================================================================
   שלב 4 · פרופורציה   (סרטון: 8/36 = 10/n: שברים שקולים, או כפל בהצלבה)
   ====================================================================== */
function proportion(level, ctx = {}) {
  const form = kind(ctx, 'prop', level === 1 ? ['up', 'down'] : level === 2 ? ['video', 'up', 'video'] : ['cross', 'cross2', 'video']);
  if (form === 'up' || form === 'down' || form === 'video') {
    // a/b = c/x  (או x/b = c/d): שני שברים שקולים
    let p, q; do { p = rnd(1, 9); q = rnd(2, 12); } while (gcd(p, q) !== 1 || p === q);
    let s, t; do { s = rnd(1, 6); t = rnd(1, 8); } while (s === t || (form !== 'video' && t % s !== 0 && s % t !== 0));
    const a = p * s, b = q * s, c = p * t, n = q * t; // a/b = c/n
    const xTop = form === 'down'; // x במונה: x/b2 = c2/d2
    const eq = xTop ? `{x/${n}} = {${a}/${b}}` : `{${a}/${b}} = {${c}/x}`, x = xTop ? c : n;
    const scale = xTop ? F(n, b) : F(c, a);
    return eqQ({
      prompt: `מצאו את $x$:\n$${eq}$`, answer: F(x), check: xTop ? { lhs: `x/${n}`, rhs: `${a}/${b}` } : { lhs: `${a}/${b}`, rhs: `${c}/x` },
      hints: [
        'בשני שברים שקולים, מה שעושים למונה עושים גם למכנה.',
        xTop ? `במה כופלים את $${b}$ כדי לקבל $${n}$? באותו מספר כופלים את $${a}$.` : `במה כופלים את $${a}$ כדי לקבל $${c}$? באותו מספר כופלים את $${b}$.`,
        xTop ? `אפשר גם בהצלבה: $${b} * x = ${n} * ${a}$` : `אפשר גם בהצלבה: $${a} * x = ${b} * ${c}$`,
      ],
      solution: xTop
        ? [{ t: `מ־$${b}$ ל־$${n}$ כופלים ב־$${M(scale)}$. באותו מספר כופלים את המונה:` }, { m: `x = ${a} * ${PM(scale)} = ${x}` }, { t: 'או בכפל בהצלבה:' }, { m: `${b}x = ${n * a}` }, { m: `x = {${n * a}/${b}} = ${x}` }]
        : [{ t: `מ־$${a}$ ל־$${c}$ כופלים ב־$${M(scale)}$. באותו מספר כופלים את המכנה:` }, { m: `x = ${b} * ${PM(scale)} = ${x}` }, { t: 'או בכפל בהצלבה (המונה של כל שבר כפול המכנה של השבר השני):' }, { m: `${a}x = ${b} * ${c} = ${b * c}` }, { m: `x = {${b * c}/${a}} = ${x}` }],
    });
  }
  // cross: (x + p)/a = b/c  או  a/(x + p) = b/c
  for (;;) {
    const a = rnd(2, 9), b = rnd(1, 9), c = rnd(2, 9), p = rndNZ(-8, 8), top = form === 'cross';
    if (gcd(b, c) !== 1 || b === c) continue;
    const x = top ? F(a * b, c).sub(p) : F(a * c, b).sub(p);
    if (x.eq(0) || (!x.isInt() && x.d > 9) || Math.abs(x.valueOf()) > 60) continue;
    const num = lin([[1, 'x'], [p]]);
    const eq = top ? `{${num}/${a}} = {${b}/${c}}` : `{${a}/${num}} = {${b}/${c}}`;
    const line1 = top ? `${c}(${num}) = ${a} * ${b}` : `${b}(${num}) = ${a} * ${c}`;
    const r = top ? solveLin({ a: c, b: c * p, c: 0, d: a * b }, { mixed: true }) : solveLin({ a: b, b: b * p, c: 0, d: a * c }, { mixed: true });
    return eqQ({
      prompt: `פתרו את המשוואה:\n$${eq}$`, answer: x, check: top ? { lhs: `(x + (${p}))/${a}`, rhs: `${b}/${c}` } : { lhs: `${a}/(x + (${p}))`, rhs: `${b}/${c}` },
      hints: ['כפל בהצלבה: המונה של כל שבר כפול המכנה של השבר השני.', `$${line1}$`, 'פותחים סוגריים ופותרים כרגיל.'],
      solution: [{ t: 'כפל בהצלבה:' }, { m: line1 }, { t: 'נפתח סוגריים:' }, { m: top ? `${lin([[c, 'x'], [c * p]])} = ${a * b}` : `${lin([[b, 'x'], [b * p]])} = ${a * c}` }, ...r.steps.slice(r.steps.findIndex(s => s.t))],
    });
  }
}

/* ======================================================================
   שלב 5 · מסיפור לביטוי ולמשוואה   (סרטון: משתנה, ביטוי ומשוואה; x + 5 כש־x = 1 או x = −7)
   ====================================================================== */
function words(level, ctx = {}) {
  const t = kind(ctx, 'words', level === 1 ? ['kind', 'phrase', 'eval'] : level === 2 ? ['phrase', 'story', 'eval', 'story'] : ['storySolve', 'phrase2', 'story', 'storySolve']);
  if (t === 'kind') {
    const isEq = Math.random() < 0.5, k = rnd(2, 9);
    const item = isEq ? pick([`x + ${k} = ${k + rnd(1, 9)}`, `${k}a = ${k * rnd(2, 6)}`, `y - ${k} = -${rnd(1, 9)}`]) : pick([`x + ${k}`, `${k}y - ${rnd(1, 9)}`, `{x/${k}}`, `a + b`]);
    const { choices, correct } = choose(isEq ? 'משוואה' : 'ביטוי', [isEq ? 'ביטוי' : 'משוואה'], 2);
    return make({
      kind: 'choice', choices, correct,
      prompt: `מה זה $${item}$: ביטוי או משוואה?`,
      hints: ['במשוואה יש סימן שוויון: משווים בין שני ביטויים.', 'הערך של ביטוי משתנה לפי הערך של המשתנה. במשוואה מחפשים ערך שמקיים את השוויון.'],
      solution: [{ t: isEq ? `ב־$${item}$ יש סימן שוויון: זו **משוואה**. היא משווה בין שני ביטויים.` : `ב־$${item}$ אין סימן שוויון: זה **ביטוי**. הערך שלו תלוי בערך של המשתנה.` }],
    });
  }
  if (t === 'phrase' || t === 'phrase2') {
    const k = rnd(2, 9);
    const P1 = [
      [`מספר שגדול ב־${k} מ־$x$`, `x + ${k}`, [`x - ${k}`, `${k}x`, `${k} - x`]],
      [`מספר שקטן ב־${k} מ־$x$`, `x - ${k}`, [`${k} - x`, `x + ${k}`, `{x/${k}}`]],
      [`מספר שגדול פי ${k} מ־$x$`, `${k}x`, [`x + ${k}`, `{x/${k}}`, `{${k}/x}`]],
      ['חצי מ־$x$', '{x/2}', ['2x', 'x - 2', '{2/x}']],
      ['שליש מ־$x$', '{x/3}', ['3x', 'x - 3', '{3/x}']],
      [`${k} פחות $x$`, `${k} - x`, [`x - ${k}`, `${k} + x`, `-${k} - x`]],
    ];
    const P2 = [
      [`פי 2 מ־$x$, ועוד ${k}`, `2x + ${k}`, [`2(x + ${k})`, `${k}x + 2`, `x + ${k + 2}`]],
      [`$x$ ועוד ${k}, וכל זה כפול 3`, `3(x + ${k})`, [`3x + ${k}`, `x + ${3 * k}`, `${k}(x + 3)`]],
      ['הסכום של $x$ והמספר שבא אחריו', 'x + (x + 1)', ['x + 1', '2x', 'x(x + 1)']],
      [`חצי מהסכום של $x$ ו־${k}`, `{x + ${k}/2}`, [`{x/2} + ${k}`, `2(x + ${k})`, `x + {${k}/2}`]],
      [`גיל שהוא $x$ לפני ${k} שנים, בעוד ${k} שנים`, `x + ${2 * k}`, [`x + ${k}`, `x - ${k}`, `${2 * k}x`]],
    ];
    const [txt, right, wrong] = pick(t === 'phrase' ? P1 : P2);
    const { choices, correct } = choose(right, wrong);
    return make({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `איזה ביטוי מתאים ל: ${txt}?`,
      hints: ['"גדול ב־" זה ועוד, "קטן ב־" זה פחות, "פי" זה כפל, "חצי מ־" זה חלקי 2.', 'נסו להציב מספר, למשל $x = 10$, ולבדוק איזה ביטוי מתאים לסיפור.'],
      solution: [{ t: `${txt}:` }, { m: right }, { t: 'אפשר לבדוק עם מספר: מציבים $x = 10$ ורואים שהביטוי מתאים לתיאור.' }],
    });
  }
  if (t === 'eval') {
    const x = Math.random() < 0.5 ? -rnd(1, 9) : rnd(1, 9), a = rnd(2, 5), b = rnd(1, 9), two = 2 * rnd(1, 4);
    const forms = [
      [`x + ${b}`, x + b, `${PM(x)} + ${b}`],
      [`${a}x - ${b}`, a * x - b, `${a} * ${PM(x)} - ${b}`],
      [`-${a}x + ${b}`, -a * x + b, `-${a} * ${PM(x)} + ${b}`],
      [`{x/2} + ${b}`, null, null],
    ];
    let [e, v, sub] = pick(forms);
    let xv = x;
    if (v == null) { xv = two * (Math.random() < 0.5 ? -1 : 1); v = xv / 2 + b; sub = `{${xv}/2} + ${b}`; }
    return make({
      label: '', answer: F(v), check: { lhs: `${v}`, rhs: `${v}` },
      prompt: `מה הערך של הביטוי $${e}$ כאשר $x = ${xv}$?`,
      hints: ['מציבים את המספר במקום $x$ (מספר שלילי בתוך סוגריים).', `$${sub}$`],
      solution: [{ t: `נציב $x = ${xv}$:` }, { m: `${sub} = ${v}` }],
    });
  }
  // story / storySolve: מסיפור למשוואה
  const S = pickStory();
  if (t === 'story') {
    const { choices, correct } = choose(S.eq, S.wrong);
    return make({
      kind: 'choice', choiceMath: true, choices, correct, check: { story: S },
      prompt: `${S.text}\nאיזו משוואה מתאימה לסיפור?`,
      hints: ['נסמן את מה שלא יודעים ב־$x$, ונתרגם את הסיפור משפט אחר משפט.', S.hint],
      solution: [{ t: S.explain }, { m: S.eq }, { t: `ואם פותרים: $x = ${S.x}$.` }],
    });
  }
  return make({
    label: S.label, labelDir: 'rtl', noKeys: S.x > 0, answer: F(S.x), check: { story: S },
    prompt: `${S.text}\n${S.ask}`,
    hints: ['נסמן את מה שלא יודעים ב־$x$, ונתרגם את הסיפור למשוואה.', `$${S.eq}$`, 'עכשיו פותרים את המשוואה.'],
    solution: [{ t: S.explain }, { m: S.eq }, ...S.steps, { ok: S.ok }],
  });
}
// סיפורים שהופכים למשוואה (התשובה תמיד מספר שלם)
function pickStory() {
  const k = pick(['A', 'B', 'C', 'D', 'E'])
  const w = who(KIDS);
  if (k === 'A') { // הכפלתי ב־a והוספתי b
    const a = rnd(2, 6), x = rnd(2, 12), b = rnd(1, 15), c = a * x + b;
    const r = solveLin({ a, b, c: 0, d: c });
    return { text: `${w.n} ${g(w, 'חשב', 'חשבה')} על מספר. ${g(w, 'הוא הכפיל', 'היא הכפילה')} אותו ב־${a}, ${g(w, 'הוסיף', 'הוסיפה')} ${b}, ${g(w, 'וקיבל', 'וקיבלה')} ${c}.`, ask: 'על איזה מספר חשב?'.replace('חשב', g(w, 'חשב', 'חשבה')), label: 'המספר:', eq: `${a}x + ${b} = ${c}`, wrong: [`${a}(x + ${b}) = ${c}`, `${b}x + ${a} = ${c}`, `${a}x = ${c} + ${b}`], x, hint: `"הכפיל ב־${a}" זה $${a}x$, ו"הוסיף ${b}" זה $+ ${b}$.`, explain: `נסמן את המספר ב־$x$. כפול ${a}: $${a}x$. ועוד ${b}: $${a}x + ${b}$. וזה שווה ל־${c}:`, steps: r.steps, ok: `בדיקה: $${a} * ${x} + ${b} = ${c}$ ✓` };
  }
  if (k === 'B') { // הוספתי b ואז הכפלתי ב־a
    const a = rnd(2, 5), x = rnd(1, 10), b = rnd(1, 9), c = a * (x + b);
    const r = solveLin({ a, b: a * b, c: 0, d: c });
    return { text: `${w.n} ${g(w, 'חשב', 'חשבה')} על מספר. ${g(w, 'הוא הוסיף', 'היא הוסיפה')} לו ${b}, ואת התוצאה ${g(w, 'הכפיל', 'הכפילה')} ב־${a}. ${g(w, 'הוא קיבל', 'היא קיבלה')} ${c}.`, ask: `על איזה מספר ${g(w, 'חשב', 'חשבה')}?`, label: 'המספר:', eq: `${a}(x + ${b}) = ${c}`, wrong: [`${a}x + ${b} = ${c}`, `x + ${a * b} = ${c}`, `${b}(x + ${a}) = ${c}`], x, hint: 'קודם מוסיפים, ו"את התוצאה" מכפילים: צריך סוגריים.', explain: `נסמן את המספר ב־$x$. ועוד ${b}: $x + ${b}$. את כל התוצאה מכפילים ב־${a}, ולכן צריך סוגריים:`, steps: [{ t: 'נפתח סוגריים:' }, { m: `${a}x + ${a * b} = ${c}` }, ...r.steps], ok: `בדיקה: $${a}(${x} + ${b}) = ${a} * ${x + b} = ${c}$ ✓` };
  }
  if (k === 'C') { // חצי מהמספר ועוד b
    const x = 2 * rnd(2, 15), b = rnd(1, 12), c = x / 2 + b;
    return { text: `חצי ממספר, ועוד ${b}, שווה ל־${c}.`, ask: 'מה המספר?', label: 'המספר:', eq: `{x/2} + ${b} = ${c}`, wrong: [`{x + ${b}/2} = ${c}`, `2x + ${b} = ${c}`, `{x/2} = ${c} + ${b}`], x, hint: '"חצי ממספר" זה $\u200e{x/2}$.'.replace('\u200e', ''), explain: `נסמן את המספר ב־$x$. חצי ממנו: $\u200b{x/2}$, ועוד ${b}:`.replace('\u200b', ''), steps: [{ t: `נחסר ${b} משני האגפים:` }, { m: `{x/2} = ${c - b}` }, { t: 'נכפיל את שני האגפים ב־2:' }, { m: `x = ${x}` }], ok: `בדיקה: חצי מ־${x} הוא ${x / 2}, ועוד ${b} זה ${c} ✓` };
  }
  if (k === 'D') { // ילקוט פי m ממחברת, יחד c
    const m = rnd(2, 6), x = rnd(3, 15), c = x * (m + 1);
    return { text: `מחברת עולה $x$ ש״ח, וילקוט עולה פי ${m} ממחברת. יחד הם עולים ${c} ש״ח.`, ask: 'כמה עולה מחברת?', label: 'מחברת:', eq: `x + ${m}x = ${c}`, wrong: [`${m}x = ${c}`, `x + ${m} = ${c}`, `x + x + ${m} = ${c}`], x, hint: `הילקוט עולה $${m}x$. "יחד" זה חיבור.`, explain: `מחברת: $x$. ילקוט: $${m}x$. יחד:`, steps: [{ t: 'נכנס איברים דומים:' }, { m: `${m + 1}x = ${c}` }, { t: `נחלק ב־${m + 1}:` }, { m: `x = ${x}` }], ok: `בדיקה: מחברת ${x} ש״ח, ילקוט ${m * x} ש״ח, יחד ${c} ש״ח ✓` };
  }
  // E: שני מספרים עוקבים
  const x = rnd(5, 40), c = 2 * x + 1;
  return { text: `הסכום של שני מספרים עוקבים (אחד אחרי השני) הוא ${c}. המספר הקטן הוא $x$.`, ask: 'מה המספר הקטן?', label: 'המספר הקטן:', eq: `x + (x + 1) = ${c}`, wrong: [`x + x = ${c}`, `x(x + 1) = ${c}`, `2x = ${c} + 1`], x, hint: 'המספר שבא אחרי $x$ הוא $x + 1$.', explain: 'המספר הקטן: $x$. המספר שאחריו: $x + 1$. הסכום שלהם:', steps: [{ m: `2x + 1 = ${c}` }, { m: `2x = ${c - 1}` }, { m: `x = ${x}` }], ok: `בדיקה: $${x} + ${x + 1} = ${c}$ ✓` };
}

/* ======================================================================
   שלב 6 · בעיות גיל: בעוד ולפני   (סרטון: 108 + y = 4(24 + y);  5x − 85 = 10(x − 85))
   ====================================================================== */
function agesMore(level, ctx = {}) {
  const t = kind(ctx, 'ages', level === 1 ? ['future'] : level === 2 ? ['future', 'past'] : ['past', 'future']);
  if (t === 'future') { // A בן a, B בן b. בעוד כמה שנים A יהיה בדיוק פי k מ־B?
    const A = who(ADULTS), B = who(KIDS), k = rnd(2, level === 1 ? 3 : 4);
    let b, y, a; do { b = rnd(2, 12); y = rnd(1, 12); a = k * (b + y) - y; } while (a < 22 || a > 60);
    const r = solveLin({ a: 1, b: a, c: k, d: k * b });
    return make({
      label: 'שנים:', labelDir: 'rtl', noKeys: true, answer: F(y), check: { lhs: `${a} + x`, rhs: `${k}*(${b} + x)` },
      prompt: `${A.n} ${g(A, 'בן', 'בת')} ${a}, ו${B.n} ${g(B, 'בן', 'בת')} ${b}. בעוד כמה שנים הגיל של ${A.n} יהיה בדיוק פי ${k} מהגיל של ${B.n}?`,
      hints: [`נסמן ב־$x$ את מספר השנים. בעוד $x$ שנים, ${A.n} ${g(A, 'יהיה', 'תהיה')} ${g(A, 'בן', 'בת')} $${a} + x$, ו${B.n} ${g(B, 'יהיה', 'תהיה')} ${g(B, 'בן', 'בת')} $${b} + x$.`, `"פי ${k}": $${a} + x = ${k}(${b} + x)$`, 'פותחים סוגריים ופותרים.'],
      solution: [
        { t: `נסמן ב־$x$ את מספר השנים שיעברו. נבנה טבלה:` },
        { table: { head: ['', 'היום', 'בעוד $x$ שנים'], rows: [[A.n, `$${a}$`, `$${a} + x$`], [B.n, `$${b}$`, `$${b} + x$`]] } },
        { t: `בעוד $x$ שנים, הגיל של ${A.n} יהיה פי ${k} מהגיל של ${B.n}:` },
        { m: `${a} + x = ${k}(${b} + x)` },
        { t: 'נפתח סוגריים:' },
        { m: `${a} + x = ${k * b} + ${k}x` },
        ...r.steps,
        { ok: `בדיקה: בעוד ${yrs(y)}, ${A.n} ${g(A, 'יהיה', 'תהיה')} ${g(A, 'בן', 'בת')} ${a + y} ו${B.n} ${b + y}, ובאמת $${b + y} * ${k} = ${a + y}$ ✓` },
      ],
    });
  }
  // past: היום A פי k מ־B. לפני t שנים A היה פי m מ־B. בן כמה B היום?
  for (;;) {
    const A = who(ADULTS), B = who(KIDS), k = rnd(2, 4), m = k + rnd(1, 4), tt = rnd(1, 12);
    const xr = (tt * (m - 1)) / (m - k);
    if (!Number.isInteger(xr) || xr <= tt || xr > 20 || k * xr > 70 || k * xr < 22) continue;
    const x = xr;
    const r = solveLin({ a: k, b: -tt, c: m, d: -m * tt });
    return make({
      label: 'גיל:', labelDir: 'rtl', noKeys: true, answer: F(x), check: { lhs: `${k}*x - ${tt}`, rhs: `${m}*(x - ${tt})` },
      prompt: `היום הגיל של ${A.n} גדול פי ${k} מהגיל של ${B.n}. לפני ${yrs(tt)}, הגיל של ${A.n} היה גדול פי ${m} מהגיל של ${B.n}. ${g(B, 'בן', 'בת')} כמה ${B.n} היום?`,
      hints: [`נסמן ב־$x$ את הגיל של ${B.n} היום. אז ${A.n} ${g(A, 'בן', 'בת')} $${k}x$.`, `לפני ${yrs(tt)}: ${B.n} $x - ${tt}$, ו${A.n} $${k}x - ${tt}$.`, `$${k}x - ${tt} = ${m}(x - ${tt})$`],
      solution: [
        { t: `נסמן ב־$x$ את הגיל של ${B.n} היום, ונבנה טבלה, כמו בסרטון:` },
        { table: { head: ['', 'היום', `לפני ${yrs(tt)}`], rows: [[B.n, '$x$', `$x - ${tt}$`], [A.n, `$${k}x$`, `$${k}x - ${tt}$`]] } },
        { t: `לפני ${yrs(tt)}, הגיל של ${A.n} היה פי ${m} מהגיל של ${B.n}:` },
        { m: `${k}x - ${tt} = ${m}(x - ${tt})` },
        { t: 'נפתח סוגריים:' },
        { m: `${k}x - ${tt} = ${m}x - ${m * tt}` },
        ...r.steps,
        { ok: `בדיקה: היום ${B.n} ${x} ו${A.n} ${k * x}. לפני ${yrs(tt)}: ${x - tt} ו־${k * x - tt}, ובאמת $${x - tt} * ${m} = ${k * x - tt}$ ✓` },
      ],
    });
  }
}

/* ======================================================================
   שלב 7 · בעיות מילוליות עם שברים   (סרטון: זק פי 4 מסאל ומבוגר ממנו ב־3:  z/4 = z − 3)
   ====================================================================== */
function fracWords(level, ctx = {}) {
  const t = kind(ctx, 'fw', level === 1 ? ['half', 'zak'] : level === 2 ? ['zak', 'spent', 'half'] : ['sum', 'spent', 'zak']);
  if (t === 'zak') {
    const k = rnd(2, 5), b = rnd(2, 12), a = k * b, d = a - b, B = who(KIDS);
    let A; do A = who(a >= 20 ? ADULTS : KIDS); while (A.n === B.n);
    return make({
      label: 'גיל:', labelDir: 'rtl', noKeys: true, answer: F(a), check: { lhs: `x/${k}`, rhs: `x - ${d}` },
      prompt: `הגיל של ${A.n} גדול פי ${k} מהגיל של ${B.n}, ו${A.n} ${g(A, 'מבוגר', 'מבוגרת')} מ${B.n} ב־${d} שנים. ${g(A, 'בן', 'בת')} כמה ${A.n}?`,
      hints: [`נסמן ב־$x$ את הגיל של ${A.n}. אם ${A.n} פי ${k} מ${B.n}, אז ${B.n} ${g(B, 'בן', 'בת')} $\u0020{x/${k}}$.`.replace('$\u0020', '$'), `${A.n} ${g(A, 'מבוגר', 'מבוגרת')} ב־${d} שנים, ולכן ${B.n} ${g(B, 'בן', 'בת')} גם $x - ${d}$.`, `$\u0020{x/${k}} = x - ${d}$`.replace('$\u0020', '$')],
      solution: [
        { t: `נסמן ב־$x$ את הגיל של ${A.n}. את הגיל של ${B.n} אפשר לכתוב בשתי דרכים: חלקי ${k}, או פחות ${d}. שתיהן שוות:` },
        { m: `{x/${k}} = x - ${d}` },
        { t: `נכפיל את שני האגפים ב־${k}:` },
        { m: `x = ${k}x - ${k * d}` },
        { t: `נחסר $x$ משני האגפים, ונוסיף ${k * d}:` },
        { m: `${k * d} = ${k - 1 === 1 ? '' : k - 1}x` },
        ...(k - 1 === 1 ? [] : [{ m: `x = ${a}` }]),
        { ok: `בדיקה: ${A.n} ${a} ו${B.n} ${b}: $${a} = ${k} * ${b}$, ו־$${a} - ${b} = ${d}$ ✓` },
      ],
    });
  }
  if (t === 'half') {
    const v = pick(['half', 'third']);
    if (v === 'half') { // חצי מהמספר ועוד b שווה למספר עצמו
      const b = rnd(2, 15), x = 2 * b;
      return make({
        label: 'המספר:', labelDir: 'rtl', noKeys: true, answer: F(x), check: { lhs: `x/2 + ${b}`, rhs: 'x' },
        prompt: `חצי ממספר, ועוד ${b}, שווה למספר עצמו. מה המספר?`,
        hints: ['נסמן את המספר ב־$x$. חצי ממנו: ${x/2}$.', `$\u0020{x/2} + ${b} = x$`.replace('$\u0020', '$'), 'נכפיל את שני האגפים ב־2.'],
        solution: [{ m: `{x/2} + ${b} = x` }, { t: 'נכפיל את שני האגפים ב־2 (כל איבר!):' }, { m: `x + ${2 * b} = 2x` }, { t: 'נחסר $x$ משני האגפים:' }, { m: `${2 * b} = x` }, { ok: `בדיקה: חצי מ־${x} הוא ${b}, ועוד ${b} זה ${x} ✓` }],
      });
    }
    const b = rnd(1, 8), x = 6 * b; // שליש מהמספר ועוד b שווה לחצי מהמספר
    return make({
      label: 'המספר:', labelDir: 'rtl', noKeys: true, answer: F(x), check: { lhs: `x/3 + ${b}`, rhs: 'x/2' },
      prompt: `שליש ממספר, ועוד ${b}, שווה לחצי מהמספר. מה המספר?`,
      hints: ['שליש מהמספר: ${x/3}$, חצי מהמספר: ${x/2}$.', 'המכנה המשותף של 3 ו־2 הוא 6. נכפיל את שני האגפים ב־6.', `$2x + ${6 * b} = 3x$`],
      solution: [{ m: `{x/3} + ${b} = {x/2}` }, { t: 'נכפיל את שני האגפים ב־6:' }, { m: `2x + ${6 * b} = 3x` }, { t: 'נחסר $2x$ משני האגפים:' }, { m: `${6 * b} = x` }, { ok: `בדיקה: שליש מ־${x} הוא ${x / 3}, ועוד ${b} זה ${x / 3 + b}, וזה חצי מ־${x} ✓` }],
    });
  }
  if (t === 'spent') {
    const w = who(KIDS), q = pick([2, 3, 4, 5]), unit = rnd(level === 2 ? 5 : 10, level === 2 ? 20 : 40), x = q * unit, left = x - unit;
    const book = Math.random() < 0.5, name = ['', '', 'חצי', 'שליש', 'רבע', 'חמישית'][q];
    return make({
      label: book ? 'עמודים:' : 'ש״ח:', labelDir: 'rtl', noKeys: true, answer: F(x), check: { lhs: `x - x/${q}`, rhs: `${left}` },
      prompt: book ? `${w.n} ${g(w, 'קרא', 'קראה')} ${name} מהספר, ונשארו ${g(w, 'לו', 'לה')} עוד ${left} עמודים לקרוא. כמה עמודים יש בספר?` : `${w.n} ${g(w, 'הוציא', 'הוציאה')} ${name} מהכסף ${g(w, 'שלו', 'שלה')}, ונשארו ${g(w, 'לו', 'לה')} ${left} ש״ח. כמה כסף היה ${g(w, 'לו', 'לה')} בהתחלה?`,
      hints: [`נסמן ב־$x$ את ${book ? 'מספר העמודים' : 'הכסף שהיה בהתחלה'}. ${name} ממנו: $\u0020{x/${q}}$.`.replace('$\u0020', '$'), `מה שנשאר: $x - {x/${q}} = ${left}$`, `נכפיל את שני האגפים ב־${q}.`],
      solution: [{ m: `x - {x/${q}} = ${left}` }, { t: `נכפיל את שני האגפים ב־${q}:` }, { m: `${q}x - x = ${q * left}` }, { m: `${q - 1 === 1 ? '' : q - 1}x = ${q * left}` }, ...(q - 1 === 1 ? [] : [{ m: `x = ${x}` }]), { ok: `בדיקה: ${name} מ־${x} הוא ${unit}, ו־$${x} - ${unit} = ${left}$ ✓` }],
    });
  }
  // sum: שליש מהמספר ועוד רבע ממנו
  const [b, e] = pick([[3, 4], [2, 3], [2, 5], [3, 5], [4, 6]]), m = lcm(b, e), u = rnd(1, 5), x = m * u, c = x / b + x / e;
  const nm = n => ['', '', 'חצי', 'שליש', 'רבע', 'חמישית', 'שישית'][n];
  return make({
    label: 'המספר:', labelDir: 'rtl', noKeys: true, answer: F(x), check: { lhs: `x/${b} + x/${e}`, rhs: `${c}` },
    prompt: `${nm(b)} ממספר, ועוד ${nm(e)} ממנו, הם ${c}. מה המספר?`,
    hints: [`$\u0020{x/${b}} + {x/${e}} = ${c}$`.replace('$\u0020', '$'), `המכנה המשותף של ${b} ו־${e} הוא ${m}. נכפיל ב־${m}.`],
    solution: [{ m: `{x/${b}} + {x/${e}} = ${c}` }, { t: `נכפיל את שני האגפים ב־${m}:` }, { m: `${m / b}x + ${m / e}x = ${m * c}` }, { m: `${m / b + m / e}x = ${m * c}` }, { m: `x = ${x}` }, { ok: `בדיקה: $${x / b} + ${x / e} = ${c}$ ✓` }],
  });
}

/* ======================================================================
   שלב 8 · בעיות יחס   (סרטון: 55 תלמידים ביחס 4:7. כמה בנות להוסיף כדי שהיחס יהיה 1:2?)
   ====================================================================== */
function ratioWords(level, ctx = {}) {
  const t = kind(ctx, 'ratio', level === 1 ? ['part', 'part2'] : level === 2 ? ['total', 'part'] : ['add', 'total', 'add']);
  let a, b; do { a = rnd(1, 7); b = rnd(2, 9); } while (gcd(a, b) !== 1 || a === b);
  if (t === 'part' || t === 'part2') { // יחס a:b, ידוע אחד המספרים
    const s = rnd(2, level === 1 ? 6 : 9), boys = a * s, girls = b * s, knowBoys = t === 'part';
    const known = knowBoys ? boys : girls, x = knowBoys ? girls : boys;
    const eq = knowBoys ? `{${a}/${b}} = {${boys}/x}` : `{${a}/${b}} = {x/${girls}}`;
    return make({
      label: knowBoys ? 'בנות:' : 'בנים:', labelDir: 'rtl', noKeys: true, answer: F(x), check: knowBoys ? { lhs: `${a}/${b}`, rhs: `${boys}/x` } : { lhs: `${a}/${b}`, rhs: `x/${girls}` },
      prompt: `היחס בין מספר הבנים למספר הבנות בחוג הוא ${a}:${b}. בחוג יש ${known} ${knowBoys ? 'בנים' : 'בנות'}. כמה ${knowBoys ? 'בנות' : 'בנים'} יש בחוג?`,
      hints: [`היחס ${a}:${b} פירושו: על כל ${a} בנים יש ${b} בנות.`, `במה כופלים את ${knowBoys ? a : b} כדי לקבל ${known}? באותו מספר כופלים גם את ${knowBoys ? b : a}.`, `או כפרופורציה: $${eq}$`],
      solution: [{ t: `על כל ${a} בנים יש ${b} בנות. ${known} זה פי ${s} מ־${knowBoys ? a : b}, ולכן:` }, { m: `${knowBoys ? b : a} * ${s} = ${x}` }, { t: 'אותו דבר כפרופורציה:' }, { m: eq }, { m: `x = ${x}` }],
    });
  }
  if (t === 'total') { // N ילדים ביחס a:b
    const s = rnd(2, 8), N = (a + b) * s, askGirls = Math.random() < 0.6, x = askGirls ? b * s : a * s;
    return make({
      label: askGirls ? 'בנות:' : 'בנים:', labelDir: 'rtl', noKeys: true, answer: F(x), check: { lhs: `${x}`, rhs: `${x}` },
      prompt: `בכיתה יש ${N} תלמידים. היחס בין מספר הבנים למספר הבנות הוא ${a}:${b}. כמה ${askGirls ? 'בנות' : 'בנים'} יש בכיתה?`,
      hints: [`היחס ${a}:${b} פירושו שבכל קבוצה של ${a + b} תלמידים יש ${a} בנים ו־${b} בנות.`, `כמה קבוצות של ${a + b} יש בכיתה? $${N} : ${a + b} = ${s}$`, `בכל קבוצה ${askGirls ? b : a} ${askGirls ? 'בנות' : 'בנים'}, ויש ${s} קבוצות.`],
      solution: [{ t: `בכל קבוצה של ${a + b} תלמידים יש ${a} בנים ו־${b} בנות. מספר הקבוצות:` }, { m: `${N} : ${a + b} = ${s}` }, { t: `${askGirls ? 'בנות' : 'בנים'}: ${s} קבוצות, ${askGirls ? b : a} בכל אחת:` }, { m: `${s} * ${askGirls ? b : a} = ${x}` }, { ok: `בדיקה: ${a * s} בנים ו־${b * s} בנות, יחד ${N} ✓` }],
    });
  }
  // add: כמה בנות להוסיף כדי שהיחס יהיה 1:d
  for (;;) {
    do { a = rnd(1, 7); b = rnd(2, 9); } while (gcd(a, b) !== 1 || a === b);
    const s = rnd(2, 6), boys = a * s, girls = b * s, d = rnd(2, 4), need = boys * d, gg = need - girls;
    if (gg <= 0 || gg > 30 || girls / boys >= d) continue;
    const N = boys + girls;
    return make({
      label: 'בנות:', labelDir: 'rtl', noKeys: true, answer: F(gg), check: { lhs: `${boys}/(${girls} + x)`, rhs: `1/${d}` },
      prompt: `בכיתה יש ${N} תלמידים, והיחס בין מספר הבנים למספר הבנות הוא ${a}:${b}. כמה בנות צריך להוסיף לכיתה כדי שהיחס יהיה 1:${d}?`,
      hints: [`קודם נמצא כמה בנים וכמה בנות יש: בכל קבוצה של ${a + b} יש ${a} בנים ו־${b} בנות, ויש $${N} : ${a + b} = ${s}$ קבוצות.`, `יש ${boys} בנים ו־${girls} בנות. נוסיף $x$ בנות: $\u0020{${boys}/${girls} + x} = {1/${d}}$`.replace('$\u0020', '$'), `כפל בהצלבה: $${girls} + x = ${d} * ${boys}$`],
      solution: [
        { t: `יש $${N} : ${a + b} = ${s}$ קבוצות. בנים: $${s} * ${a} = ${boys}$, בנות: $${s} * ${b} = ${girls}$.` },
        { t: `נוסיף $x$ בנות, ונרצה שהיחס יהיה 1:${d}:` },
        { m: `{${boys}/${girls} + x} = {1/${d}}` },
        { t: 'כפל בהצלבה:' },
        { m: `${girls} + x = ${need}` },
        { m: `x = ${gg}` },
        { ok: `בדיקה: ${boys} בנים ו־${girls + gg} בנות, ו־$${boys} : ${girls + gg}$ זה 1:${d} ✓` },
      ],
    });
  }
}

/* ---------- ייצוא ---------- */
export const GEN = { fracCoef, fracTwo, lcdEq, proportion, words, agesMore, fracWords, ratioWords };
export const TEST_PLAN = [['fracCoef', 2], ['fracTwo', 2], ['lcdEq', 2], ['lcdEq', 3], ['proportion', 2], ['words', 2], ['agesMore', 2], ['fracWords', 2], ['fracWords', 3], ['ratioWords', 2]];

export const UNIT = {
  id: 'equations-2',
  title: 'משוואות עם שברים ובעיות מילוליות',
  grade: 'כיתה ח׳',
  blurb: 'מקדם שהוא שבר, כפל במכנה המשותף, פרופורציה, ותרגום של סיפור למשוואה: מספרים, כסף, גילים ויחס.',
  prereq: [{ id: 'equations-1', text: 'זו יחידת ההמשך. כדאי לעבור קודם על היחידה' }, { id: 'fractions-2', text: 'מתקשים עם שברים? כדאי לעבור קודם על היחידה' }],
  steps: [
    {
      title: 'מקדם שהוא שבר', gen: 'fracCoef',
      about: 'כשהמקדם של $x$ הוא שבר, כמו ב־$-{3/4}x = 9$, מכפילים את שני האגפים בהופכי שלו ($-{4/3}$). וכך גם $\u0020{x/5} = 3$: זה כמו $\u0020{1/5}x = 3$.'.replace(/\$\u0020/g, '$'),
      video: { id: 'bP2tDxNvVBM', title: 'משוואות לינאריות 1', dur: '7:29' },
    },
    {
      title: 'משוואות בשני שלבים עם שברים', gen: 'fracTwo',
      about: 'קודם נפטרים מהמספר שמחובר ל־$x$, ואחר כך מכפילים בהופכי של המקדם. למשל $-{1/2}x + {3/4} = {5/6}$.',
      video: { id: 'z2DaYCFpGa4', title: 'משוואות לינאריות 2', dur: '6:07' },
    },
    {
      title: 'כופלים במכנה המשותף', gen: 'lcdEq',
      about: 'כשיש כמה שברים, כופלים את שני האגפים במכנה המשותף הקטן ביותר, וכל השברים נעלמים: ב־${3/4}x + 2 = {3/8}x - 4$ כופלים ב־8.',
      video: { id: 'oMGR9x0-Jus', title: 'פתרון משוואות עם ערך חלוקה - 2', dur: '4:50' },
    },
    {
      title: 'פרופורציה', gen: 'proportion',
      about: 'שני שברים שווים, ואחד המספרים חסר: $\u0020{8/36} = {10/x}$. אפשר לחשוב על שברים שקולים, או לכפול בהצלבה.'.replace(/\$\u0020/g, '$'),
      video: { id: 'tjMXifCq5-c', title: 'מציאת יחס לא ידוע', dur: '7:21' },
    },
    {
      title: 'מסיפור לביטוי ולמשוואה', gen: 'words',
      about: 'משתנה הוא מספר שיכול להשתנות. "גדול ב־5 מ־$x$" הוא הביטוי $x + 5$, ומשוואה משווה בין שני ביטויים. כך מתרגמים סיפור למשוואה.',
      video: { id: 'iHc1UOdBTwE', title: 'משתנים ביטויים ומשוואות', part: 'עד 4:31', dur: '4:31', end: 271 },
    },
    {
      title: 'בעיות גיל: בעוד ולפני', gen: 'agesMore',
      about: 'בעוד $y$ שנים כולם מתבגרים ב־$y$: טבלה של "היום" ו"בעוד" (או "לפני") עוזרת לכתוב את המשוואה, למשל $108 + y = 4(24 + y)$.',
      video: { id: 'Btu0YYwFH58', title: 'בעיות גיל מילוליות - חלק 2', dur: '9:56' },
    },
    {
      title: 'בעיות מילוליות עם שברים', gen: 'fracWords',
      about: 'זק מבוגר פי 4 מסאל, ומבוגר ממנו ב־3 שנים: הגיל של סאל הוא גם $\u0020{z/4}$ וגם $z - 3$, ולכן $\u0020{z/4} = z - 3$. עוד סיפורים כאלה: חצי, שליש ורבע.'.replace(/\$\u0020/g, '$'),
      video: { id: 'MWcEsUXNFYg', title: 'בעיות גיל מילוליות - חלק 3', dur: '4:09' },
    },
    {
      title: 'בעיות יחס', gen: 'ratioWords',
      about: 'יחס של 4:7 פירושו: בכל קבוצה של 11 יש 4 בנים ו־7 בנות. כך מוצאים כמה יש מכל סוג, ופותרים בעיות יחס עם משוואה.',
      video: { id: 'kM-ENfi3EAM', title: 'בעיות יחס מסובכות עם אלגברה בסיסית', dur: '5:12' },
    },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN.length, pass: 8 },
};
