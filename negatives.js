// negatives.js · היחידה "מספרים שליליים": מבנה היחידה, ציור ציר המספרים, ומחוללי התרגילים.
//
// כל מחולל מקבל (level, ctx) ומחזיר תרגיל חדש עם מספרים אקראיים, כמו ב־exercises.js.
// התרגילים נכתבו במיוחד לאתר הזה, לפי מה שמוסבר בכל סרטון ובאותם מונחים.
// דגש מיוחד: חיסור של מספר שלילי, כללי הסימנים בכפל ובחילוק, וההבדל בין מינוס כפעולה למינוס כסימן של מספר.

import { rnd, pick, shuffle, Q, make } from './exercises.js';
import { knownOf, mh, tx } from './helpers.js';

/* ---------- עזרים ---------- */
const abs = Math.abs;
const P = n => (n < 0 ? `(${n})` : String(n)); // מספר שלילי באמצע תרגיל: בסוגריים
const SV = n => (n < 0 ? `\u2212${-n}` : String(n)); // מספר לתווית בציור
const rndSign = (a, b) => (Math.random() < 0.5 ? -1 : 1) * rnd(a, b);
// שאלה. known: מה אומרים אחרי טעות נפוצה. בלי תרגיל ליד התיבה כותבים לידה מילה (word), אחרת היא עומדת לבד בצד שמאל
const q = ({ word = 'התשובה:', ...o }) => make({ ...(o.kind === 'choice' ? { label: '' } : o.label ? {} : { label: word, labelDir: 'rtl' }), ...o, ...(o.known ? { known: knownOf(o.known, o.answer) } : {}) });
const flip = (ans, why) => ({ v: -ans, msg: `המספר נכון, אבל הסימן לא. ${why}` }); // הטעות הכי נפוצה כאן
const NAMES = [['נועה', 1], ['מאיה', 1], ['תמר', 1], ['שירה', 1], ['יעל', 1], ['איתי', 0], ['עומר', 0], ['יונתן', 0], ['עידו', 0], ['רועי', 0]];
function who() { const [n, f] = pick(NAMES); return { n, f: !!f, he: f ? 'היא' : 'הוא', his: f ? 'שלה' : 'שלו' }; }
const verb = (w, m, f) => (w.f ? f : m);

// בוחר סוג שאלה, בלי לחזור על הסוג של השאלה הקודמת מאותו מחולל
function kind(ctx, key, list) {
  const bag = ctx.bag || (ctx.bag = {});
  bag.last ||= {};
  const opts = list.length > 1 ? list.filter(t => t !== bag.last[key]) : list;
  const t = pick(opts.length ? opts : list);
  bag.last[key] = t;
  return t;
}
// שאלה אמריקאית: התשובה הנכונה ועוד כמה שגויות, בסדר אקראי
function choose(correct, wrongs, max = 4) {
  const out = [correct];
  for (const w of wrongs) {
    if (out.length >= max) break;
    if (w != null && w !== '' && !out.includes(w)) out.push(w);
  }
  const sh = shuffle(out);
  return { choices: sh, correct: sh.indexOf(correct) };
}
// "חשבו": תרגיל קצר נכתב ליד התיבה, תרגיל ארוך מעליה
function calc(e, ans, o = {}) {
  const short = e.replace(/[{}]/g, '').length <= 24;
  return q({ prompt: short ? 'חשבו:' : `חשבו:\n$${e}$`, ...(short ? { label: `${e} =` } : {}), answer: Q.of(ans), check: { expr: e }, ...o });
}

/* ---------- ציר המספרים ----------
   points: [{ v, tag, cls }]    נקודות על הציר (tag: מה כתוב מעל הנקודה)
   arrows: [{ from, to, label, level, cls }]   חצים מעל הציר (תזוזה ימינה או שמאלה) */
export function numberLine({ min = -6, max = 6, tick = 1, every = 1, points = [], arrows = [], aria = 'ציר המספרים' } = {}) {
  const W = 460, pad = 30, sc = (W - 2 * pad) / (max - min);
  const X = v => +(pad + (v - min) * sc).toFixed(1);
  const lv = arrows.reduce((m, a) => Math.max(m, (a.level || 0) + 1), 0);
  const tags = points.some(p => p.tag != null), below = tags && lv > 0; // כשיש חצים, התגיות נכתבות מתחת לציר
  const y = 14 + lv * 30 + (tags && !lv ? 18 : 0) + 8, H = y + 34 + (below ? 20 : 0);
  const o = [`<svg class="nl" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">`];
  o.push(`<line class="nl-line" x1="${pad - 18}" y1="${y}" x2="${W - pad + 18}" y2="${y}"/>`);
  o.push(`<path class="nl-end" d="M${W - pad + 26},${y} l-10,-5.5 v11 z M${pad - 26},${y} l10,-5.5 v11 z"/>`);
  const first = Math.ceil(min / tick) * tick;
  for (let v = first; v <= max + 1e-9; v += tick) {
    const x = X(v), big = v === 0 || v % every === 0;
    o.push(`<line class="nl-tick${v === 0 ? ' z' : ''}" x1="${x}" y1="${y - (big ? 7 : 4)}" x2="${x}" y2="${y + (big ? 7 : 4)}"/>`);
    if (big) o.push(`<text class="nl-lab${v === 0 ? ' z' : ''}" x="${x}" y="${y + 25}" text-anchor="middle">${SV(v)}</text>`);
  }
  arrows.forEach(a => {
    const ay = y - 18 - (a.level || 0) * 30, x1 = X(a.from), x2 = X(a.to), dir = x2 >= x1 ? 1 : -1, cls = a.cls || '';
    o.push(`<line class="nl-drop" x1="${x1}" y1="${ay}" x2="${x1}" y2="${y}"/><line class="nl-drop" x1="${x2}" y1="${ay}" x2="${x2}" y2="${y}"/>`);
    o.push(`<line class="nl-arr ${cls}" x1="${x1}" y1="${ay}" x2="${(x2 - dir * 9).toFixed(1)}" y2="${ay}"/>`);
    o.push(`<path class="nl-arrh ${cls}" d="M${x2},${ay} l${-dir * 11},-6.5 v13 z"/>`);
    if (a.label) o.push(`<text class="nl-alab ${cls}" x="${((x1 + x2) / 2).toFixed(1)}" y="${ay - 8}" text-anchor="middle">${a.label}</text>`);
  });
  points.forEach(p => {
    const x = X(p.v);
    o.push(`<circle class="nl-pt ${p.cls || ''}" cx="${x}" cy="${y}" r="6.5"/>`);
    if (p.tag != null) o.push(`<text class="nl-tag" x="${x}" y="${below ? y + 47 : y - 13}" text-anchor="middle">${p.tag}</text>`);
  });
  o.push('</svg>');
  return o.join('');
}
// ציר שמתאים למספרים האלה (כולל 0), עם תוויות צפופות או מרווחות לפי האורך
function lineFor(vals, o = {}) {
  let min = Math.floor(Math.min(0, ...vals)) - 1, max = Math.ceil(Math.max(0, ...vals)) + 1;
  if (max - min < 8) { const add = 8 - (max - min); min -= Math.ceil(add / 2); max += Math.floor(add / 2); }
  const span = max - min;
  const tick = span <= 30 ? 1 : span <= 80 ? 5 : 10;
  if (tick > 1) { min = Math.floor(min / tick) * tick; max = Math.ceil(max / tick) * tick; }
  const every = span <= 14 ? 1 : span <= 26 ? 2 : span <= 60 ? 10 : span <= 120 ? 20 : 50;
  return numberLine({ min, max, tick, every, ...o });
}
// חץ אחד: מ־from זזים by צעדים
const hop = (from, by, o = {}) => ({ from, to: from + by, label: (by > 0 ? '+' : '\u2212') + abs(by), ...o });
const more = n => (n === 1 ? 'ונשאר עוד צעד אחד' : `ונשארו עוד $${n}$ צעדים`);
const canDraw = (...vals) => Math.max(0, ...vals) - Math.min(0, ...vals) <= 24;

// חישוב שלב אחרי שלב, כמו ביחידה "סדר פעולות חשבון": ליד כל שורה כתוב מה מחשבים בה. «…» הוא החלק שמחשבים עכשיו
const stepsTable = rows => `<div class="wk" role="group" aria-label="החישוב, פעולה אחרי פעולה">${rows.map(([note, e], i) => `<div class="wk-r"><span class="wk-n">${note}</span><span class="wk-m" dir="ltr"><span class="wk-eq">${i ? '=' : ''}</span>${mh(e).replace(/«/g, '<span class="wk-now">').replace(/»/g, '</span>')}</span></div>`).join('')}</div>`;

const LEFT = 'על ציר המספרים, מספר שנמצא שמאלה יותר הוא קטן יותר.';
const SIGN_RULE = 'סימנים שווים נותנים תשובה חיובית, וסימנים שונים נותנים תשובה שלילית.';
const NEGS = n => ['', 'מספר שלילי אחד', 'שני מספרים שליליים', 'שלושה מספרים שליליים', 'ארבעה מספרים שליליים'][n] || `${n} מספרים שליליים`;

function bankQ(level) {
  const s = level === 3 ? rnd(2, 12) * 10 : pick([10, 20, 30, 40, 50]), p = s + (level === 3 ? rnd(1, 9) * 10 + 5 : pick([10, 20, 30, 40])), r = s - p, w = who();
  return q({
      prompt: `בחשבון הבנק של ${w.n} היו $${s}$ ₪. ${verb(w, 'הוא שילם', 'היא שילמה')} $${p}$ ₪, והבנק הסכים שהחשבון יירד מתחת לאפס. כמה כסף יש עכשיו בחשבון? (חוב כותבים כמספר שלילי)`,
      label: 'בחשבון:', labelDir: 'rtl', suffix: '₪', answer: Q.of(r), check: { expr: `${s} - ${p}` },
      known: [flip(r, 'זה חוב, וחוב כותבים כמספר שלילי, עם מינוס לפני המספר.'), { v: s + p, msg: `חיברתם. ${verb(w, 'הוא שילם', 'היא שילמה')} מהחשבון, ולכן הסכום בחשבון יורד.` }],
      hints: [`אחרי ש${verb(w, 'הוא שילם', 'היא שילמה')} $${s}$ ₪ מתוך הסכום, בחשבון יש $0$.`, `נשאר לשלם עוד $${p - s}$ ₪, וזה כבר חוב לבנק.`, `חוב של $${p - s}$ ₪ כותבים כך: $${r}$.`],
      solution: [
        { t: `מתחילים ב־$${s}$ ומורידים $${p}$:` },
        { m: `${s} - ${p} = ${r}` },
        { t: `כלומר בחשבון יש $${r}$ ₪: ל${w.n} יש חוב של $${p - s}$ ₪ לבנק.` },
      ],
    });
}

/* ======================================================================
   שלב 1 · מה זה מספר שלילי   (סרטון: מדחום, חשבון בנק, 3 − 4 = −1, 2 − 8 = −6)
   ====================================================================== */
function intro(level, ctx = {}) {
  const t = kind(ctx, 'intro', level === 1 ? ['read', 'meaning', 'cold'] : level === 2 ? ['read', 'cold', 'bank', 'move'] : ['warm', 'moveNeg', 'moveNeg', 'bank']);
  if (t === 'read') {
    const min = level === 1 ? -7 : -11, max = level === 1 ? 3 : 4;
    let x; do x = rnd(min + 1, -1); while (x % 5 === 0);
    const seq = Array.from({ length: -x }, (_, k) => `-${k + 1}`).join(', ');
    return q({
      prompt: 'איזה מספר מסומן בנקודה?', word: 'המספר:',
      visual: numberLine({ min, max, every: 5, points: [{ v: x, tag: '?' }], aria: 'ציר מספרים עם נקודה מסומנת' }),
      answer: Q.of(x), known: [flip(x, 'הנקודה נמצאת משמאל לאפס, ולכן המספר שלילי, וכותבים לפניו מינוס.')],
      hints: ['המספרים שמשמאל ל־$0$ הם שליליים.', 'ספרו את השנתות (הקווים הקטנים) מ־$0$ שמאלה, עד הנקודה.'],
      solution: [
        { t: `נספור שנתות מ־$0$ שמאלה: $${seq}$.` },
        { svg: numberLine({ min, max, every: 1, points: [{ v: x, tag: SV(x) }] }) },
        { t: `הנקודה נמצאת $${-x}$ צעדים משמאל ל־$0$, ולכן היא מסמנת את המספר $${x}$.` },
      ],
    });
  }
  if (t === 'meaning') {
    const v = pick(['bank', 'temp', 'sea']);
    if (v === 'bank') {
      const a = pick([5, 10, 15, 20, 30, 40, 50]), w = who();
      const { choices, correct } = choose(`חוב של ${a} ₪ לבנק`, [`יש בחשבון ${a} ₪`, 'בחשבון יש בדיוק 0 ₪, בלי חוב']);
      return q({
        kind: 'choice', choices, correct,
        prompt: `בחשבון הבנק של ${w.n} כתוב $-${a}$ ₪. מה זה אומר על הכסף ${w.his}?`,
        hints: ['מספר שלילי הוא פחות מאפס: פחות מכלום.', 'בבנק, "פחות מכלום" פירושו: לא רק שאין כסף, צריך גם להחזיר.'],
        solution: [{ t: `$-${a}$ הוא $${a}$ פחות מאפס. בחשבון בנק זה אומר שאין כסף, ויש חוב של $${a}$ ₪ לבנק.` }],
      });
    }
    if (v === 'temp') {
      const a = rnd(2, 12);
      const { choices, correct } = choose(`${a} מעלות מתחת לאפס`, [`${a} מעלות מעל לאפס`, 'בדיוק 0 מעלות']);
      return q({
        kind: 'choice', choices, correct,
        prompt: `המדחום מראה $-${a}$ מעלות. מה זה אומר?`,
        hints: ['מספר שלילי הוא מספר קטן מאפס.', 'במדחום: מספר שלילי הוא טמפרטורה מתחת לאפס, קר מאוד.'],
        solution: [{ t: `$-${a}$ הוא $${a}$ פחות מאפס, כלומר ${a} מעלות מתחת לאפס.` }],
      });
    }
    const a = pick([10, 20, 30, 40, 50, 60]);
    const { choices, correct } = choose(`-${a}`, [`${a}`, '0']);
    return q({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `פני הים הם $0$. צוללת נמצאת ${a} מטר מתחת לפני הים. איזה מספר מתאר את הגובה של הצוללת?`,
      hints: ['מעל פני הים: מספרים חיוביים. מתחת לפני הים: מספרים שליליים.', 'לפני מספר שלילי כותבים מינוס.'],
      solution: [{ t: `הצוללת נמצאת ${a} מטר מתחת ל־$0$, ולכן הגובה שלה הוא $-${a}$ מטר.` }],
    });
  }
  if (t === 'cold') {
    const t0 = rnd(2, level === 1 ? 5 : 8), d = t0 + rnd(1, level === 1 ? 4 : 7), r = t0 - d;
    return q({
      prompt: `בבוקר המדחום הראה $${t0}$ מעלות. עד הלילה נהיה קר יותר, והטמפרטורה ירדה ב־$${d}$ מעלות. כמה מעלות הראה המדחום בלילה?`,
      visual: level === 1 ? lineFor([t0, r], { points: [{ v: t0, tag: 'בבוקר' }] }) : '',
      label: 'בלילה:', labelDir: 'rtl', suffix: 'מעלות', answer: Q.of(r), check: { expr: `${t0} - ${d}` },
      known: [flip(r, 'בלילה היה קר יותר מאפס, ולכן כותבים מינוס לפני המספר.'), { v: t0 + d, msg: 'חיברתם. הטמפרטורה ירדה, ולכן מחסרים.' }],
      hints: ['קר יותר: הטמפרטורה יורדת. על ציר המספרים זזים שמאלה.', `מ־$${t0}$ יורדים $${t0}$ מעלות ומגיעים ל־$0$. כמה עוד צריך לרדת?`, `צריך לרדת עוד $${d - t0}$ מעלות, מתחת לאפס.`],
      solution: [
        { t: `מתחילים ב־$${t0}$ ויורדים $${d}$ מעלות, כלומר זזים $${d}$ צעדים שמאלה:` },
        { svg: lineFor([t0, r], { arrows: [hop(t0, -d)], points: [{ v: r }] }) },
        { m: `${t0} - ${d} = ${r}` },
        { t: `בלילה המדחום הראה $${r}$ מעלות, כלומר ${-r} מעלות מתחת לאפס.` },
      ],
    });
  }
  if (t === 'bank') return bankQ(level);
  if (t === 'move') {
    const a = rnd(1, 5), b = a + rnd(1, 6), r = a - b;
    return calc(`${a} - ${b}`, r, {
      prompt: 'חשבו בעזרת ציר המספרים:',
      visual: numberLine({ min: -8, max: 6 }),
      known: [flip(r, 'זזים שמאלה ועוברים את האפס, ולכן התשובה שלילית.'), { v: a + b, msg: 'חיברתם. כאן מחסרים, כלומר זזים שמאלה.' }],
      hints: ['חיסור: זזים שמאלה על ציר המספרים.', `מתחילים ב־$${a}$. אחרי $${a}$ צעדים שמאלה מגיעים ל־$0$.`, `${b - a === 1 ? 'נשאר עוד צעד אחד' : `נשארו עוד $${b - a}$ צעדים`} שמאלה, מתחת לאפס.`],
      solution: [
        { t: `מתחילים ב־$${a}$ וזזים $${b}$ צעדים שמאלה:` },
        { svg: lineFor([a, r], { arrows: [hop(a, -b)], points: [{ v: r }] }) },
        { m: `${a} - ${b} = ${r}` },
      ],
    });
  }
  if (t === 'moveNeg') {
    const plus = Math.random() < 0.5;
    const a = rnd(plus ? 2 : 1, plus ? 8 : 7);
    let b; do b = rnd(1, plus ? 10 : 7); while (plus && b === a);
    const r = plus ? -a + b : -a - b;
    return calc(plus ? `-${a} + ${b}` : `-${a} - ${b}`, r, {
      known: plus
        ? [flip(r, `זזים ימינה מ־${tx(`-${a}`)}. באיזה צד של האפס מגיעים?`), { v: -a - b, msg: 'זזתם שמאלה. כשמחברים מספר חיובי, זזים ימינה.' }, { v: a + b, msg: `שימו לב למינוס שבהתחלה: מתחילים ב־${tx(`-${a}`)}, משמאל לאפס.` }]
        : [flip(r, 'מתחילים משמאל לאפס וזזים עוד שמאלה, ולכן התשובה שלילית.'), { v: b - a, msg: 'זזתם ימינה. כשמחסרים, זזים שמאלה.' }, { v: a - b, msg: `שימו לב למינוס שבהתחלה: מתחילים ב־${tx(`-${a}`)}, משמאל לאפס.` }],
      hints: plus
        ? [`$-${a}$ נמצא $${a}$ צעדים משמאל ל־$0$.`, `מחברים $${b}$: זזים $${b}$ צעדים ימינה.`, b > a ? `אחרי $${a}$ צעדים ימינה מגיעים ל־$0$, ${more(b - a)}.` : `${b === 1 ? 'צעד אחד ימינה לא מספיק' : `$${b}$ צעדים ימינה לא מספיקים`} כדי להגיע ל־$0$.`]
        : [`$-${a}$ נמצא $${a}$ צעדים משמאל ל־$0$.`, `מחסרים $${b}$: זזים עוד $${b}$ צעדים שמאלה.`],
      solution: [
        { t: `מתחילים ב־$-${a}$ וזזים $${b}$ צעדים ${plus ? 'ימינה' : 'שמאלה'}:` },
        { svg: lineFor([-a, r], { arrows: [hop(-a, plus ? b : -b)], points: [{ v: r }] }) },
        { m: `${plus ? `-${a} + ${b}` : `-${a} - ${b}`} = ${r}` },
      ],
    });
  }
  // warm: מתחממים ממספר שלילי
  const t0 = rnd(2, 9);
  let w; do w = rnd(2, 14); while (w === t0);
  const r = -t0 + w;
  return q({
    prompt: `בלילה המדחום הראה $-${t0}$ מעלות. עד הצהריים התחמם ב־$${w}$ מעלות. כמה מעלות הראה המדחום בצהריים?`,
    label: 'בצהריים:', labelDir: 'rtl', suffix: 'מעלות', answer: Q.of(r), check: { expr: `-${t0} + ${w}` },
    known: [flip(r, 'בדקו באיזה צד של האפס מגיעים.'), { v: -t0 - w, msg: 'התחמם, ולכן זזים ימינה, ולא שמאלה.' }, { v: t0 + w, msg: `שימו לב למינוס: בלילה היו ${t0} מעלות מתחת לאפס.` }],
    hints: ['התחמם: הטמפרטורה עולה. על ציר המספרים זזים ימינה.', `מתחילים ב־$-${t0}$ וזזים $${w}$ צעדים ימינה.`, w > t0 ? `אחרי $${t0}$ צעדים מגיעים ל־$0$, ${more(w - t0)}.` : 'עוד לא מגיעים לאפס.'],
    solution: [
      { svg: lineFor([-t0, r], { arrows: [hop(-t0, w)], points: [{ v: r }] }) },
      { m: `-${t0} + ${w} = ${r}` },
      { t: `בצהריים המדחום הראה $${r}$ מעלות.` },
    ],
  });
}

/* ======================================================================
   שלב 2 · השוואה וסידור   (סרטון: מסדרים את ‎−7, −10, −25, −30, −40, בעזרת חוב בבנק וטמפרטורה)
   ====================================================================== */
const PLACES = ['מוסקבה', 'אוסלו', 'ברלין', 'ורשה', 'הלסינקי', 'טורונטו', 'וינה']; // ערים שהחורף בהן קר, כדי שהמספרים יהיו הגיוניים
function compare(level, ctx = {}) {
  const t = kind(ctx, 'cmp', level === 1 ? ['bigger', 'bigger', 'statement'] : level === 2 ? ['bigger', 'statement', 'order', 'places'] : ['decimal', 'order', 'between', 'statement']);
  if (t === 'bigger' || t === 'statement') {
    let a, b;
    do {
      if (level === 1) [a, b] = pick([[-rnd(1, 9), rnd(0, 9)], [-rnd(1, 9), -rnd(1, 9)], [-rnd(1, 9), -rnd(1, 9)]]);
      else if (level === 2) { a = -rnd(2, t === 'bigger' ? 50 : 20); b = -rnd(2, 20); }
      else { a = -rnd(10, 60); b = rnd(0, 1) ? -rnd(10, 60) : rnd(-9, 9); }
    } while (a === b);
    if (Math.random() < 0.5) [a, b] = [b, a];
    const lo = Math.min(a, b), hi = Math.max(a, b), bothNeg = hi < 0;
    const why = bothNeg ? `חשבו על חוב: מי שחייב $${-lo}$ ₪ חייב יותר ממי שחייב $${-hi}$ ₪, ולכן $${lo}$ קטן יותר.` : 'כל מספר שלילי קטן מאפס, וקטן מכל מספר חיובי.';
    const sol = [{ svg: lineFor([a, b], { points: [{ v: lo, tag: SV(lo) }, { v: hi, tag: SV(hi), cls: 'alt' }] }) }, { t: `$${hi}$ נמצא ימינה מ־$${lo}$, ולכן:` }, { m: `${lo} < ${hi}` }];
    if (t === 'bigger') {
      const big = Math.random() < 0.5, ans = big ? hi : lo;
      const { choices, correct } = choose(String(ans), [String(big ? lo : hi)], 2);
      return q({ kind: 'choice', choiceMath: true, choices, correct, prompt: `איזה מספר ${big ? 'גדול' : 'קטן'} יותר?`, hints: [LEFT, why], solution: sol });
    }
    const right = a < b ? `${a} < ${b}` : `${a} > ${b}`, wrong = a < b ? `${a} > ${b}` : `${a} < ${b}`;
    const { choices, correct } = choose(right, [wrong, `${a} = ${b}`], 3);
    return q({
      kind: 'choice', choiceMath: true, choices, correct, prompt: `איזה סימן מתאים בין $${a}$ ל־$${b}$?`,
      hints: [LEFT, why, 'הצד הפתוח של הסימן פונה אל המספר הגדול יותר.'],
      solution: [...sol, ...(a < b ? [] : [{ t: 'אותו דבר, מהצד השני:' }, { m: right }])],
    });
  }
  if (t === 'order') {
    const set = new Set();
    while (set.size < 5) set.add(level === 2 ? -rnd(2, 50) : rnd(-30, 20));
    if (level === 3 && [...set].filter(v => v < 0).length < 2) return compare(level, ctx);
    const nums = [...set], asc = [...nums].sort((x, y) => x - y);
    const fmt = arr => arr.join(',\u2003');
    const byAbs = [...nums].sort((x, y) => abs(x) - abs(y) || x - y);
    let mixed; do mixed = shuffle(nums); while (fmt(mixed) === fmt(asc));
    const { choices, correct } = choose(fmt(asc), [fmt([...asc].reverse()), fmt(byAbs), fmt(mixed), fmt(shuffle(nums))]);
    return q({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `איך מסדרים את המספרים האלה מהקטן אל הגדול?\n$${fmt(shuffle(nums))}$`,
      hints: ['המספר הקטן ביותר הוא זה שנמצא הכי שמאלה על ציר המספרים.', 'בין המספרים השליליים, מי שרחוק יותר מאפס הוא קטן יותר. למשל:\n$-40 < -7$'],
      solution: [{ svg: lineFor(nums, { points: asc.map((v, k) => ({ v, cls: k % 2 ? 'alt' : '' })) }) }, { t: 'מהקטן (הכי שמאלה) אל הגדול (הכי ימינה):' }, { m: fmt(asc) }],
    });
  }
  if (t === 'places') {
    const names = shuffle(PLACES).slice(0, 4), temps = new Set();
    while (temps.size < 4) temps.add(rnd(-14, 6));
    const tv = [...temps];
    if (tv.filter(v => v < 0).length < 2) return compare(level, ctx);
    const cold = Math.random() < 0.6, pickT = cold ? Math.min(...tv) : Math.max(...tv), ans = names[tv.indexOf(pickT)];
    const { choices, correct } = choose(ans, names.filter(n => n !== ans));
    const order = tv.map((v, k) => [v, names[k]]).sort((x, y) => x[0] - y[0]);
    return q({
      kind: 'choice', choices, correct,
      prompt: `בבוקר חורפי אחד מדדו את הטמפרטורה בארבע ערים:\n${names.map((n, k) => `${n}: $${tv[k]}$ מעלות`).join('\n')}\nבאיזו עיר היה הכי ${cold ? 'קר' : 'חם'}?`,
      hints: [cold ? 'הכי קר = הטמפרטורה הנמוכה ביותר, כלומר המספר הקטן ביותר.' : 'הכי חם = הטמפרטורה הגבוהה ביותר, כלומר המספר הגדול ביותר.', 'בין המספרים השליליים, מי שרחוק יותר מאפס קטן יותר.'],
      solution: [{ t: 'נסדר מהקר לחם:' }, { m: order.map(x => x[0]).join(' < ') }, { t: `${order.map(x => `${x[1]} ($${x[0]}$)`).join(', ')}. הכי ${cold ? 'קר' : 'חם'}: ${ans}.` }],
    });
  }
  if (t === 'decimal') {
    const k = rnd(1, 6);
    let [a, b] = pick([[-(k + 0.5), -k], [-(k + 0.5), -(k + 1)], [-(k + 0.25), -(k + 0.75)], [-0.5, -1], [-(k + 0.2), -(k + 0.5)]]);
    if (Math.random() < 0.5) [a, b] = [b, a];
    const lo = Math.min(a, b), hi = Math.max(a, b), big = Math.random() < 0.5, ans = big ? hi : lo;
    const { choices, correct } = choose(String(ans), [String(big ? lo : hi)], 2);
    const lo0 = Math.floor(lo) - 1;
    return q({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `איזה מספר ${big ? 'גדול' : 'קטן'} יותר?`,
      hints: [LEFT, Math.floor(lo) === Math.floor(hi) && !Number.isInteger(lo)
        ? `שני המספרים נמצאים בין $${Math.ceil(hi)}$ ל־$${Math.floor(lo)}$. איזה מהם רחוק יותר מ־$0$?`
        : [lo, hi].filter(v => !Number.isInteger(v)).map(v => `$${v}$ נמצא בין $${Math.ceil(v)}$ ל־$${Math.floor(v)}$`).join(', ו־') + '.'],
      solution: [{ svg: numberLine({ min: lo0, max: Math.max(1, Math.ceil(hi) + 1), points: [{ v: lo, tag: SV(lo) }, { v: hi, tag: SV(hi), cls: 'alt' }] }) }, { t: `$${hi}$ נמצא ימינה מ־$${lo}$, ולכן:` }, { m: `${lo} < ${hi}` }],
    });
  }
  // between
  const lo = -rnd(3, 12), hi = lo + rnd(3, 7), mid = rnd(lo + 1, hi - 1);
  const wrong = [lo - rnd(1, 4), hi + rnd(1, 4), -mid, lo - rnd(5, 9)].filter(v => v <= lo || v >= hi).map(String);
  const { choices, correct } = choose(String(mid), wrong);
  return q({
    kind: 'choice', choiceMath: true, choices, correct,
    prompt: `איזה מספר נמצא בין $${lo}$ ל־$${hi}$?`,
    hints: ['דמיינו את ציר המספרים: איזה מספר נמצא ימינה מ־$' + lo + '$ ושמאלה מ־$' + hi + '$?', LEFT],
    solution: [{ svg: lineFor([lo, hi], { points: [{ v: lo, tag: SV(lo) }, { v: hi, tag: SV(hi) }, { v: mid, tag: SV(mid), cls: 'alt' }] }) }, { m: `${lo} < ${mid} < ${hi}` }],
  });
}

/* ======================================================================
   שלב 3 · מספרים נגדיים   (סרטון: מה מוסיפים ל־5 כדי לקבל 0? מוסיפים ‎−5)
   ====================================================================== */
function opposite(level, ctx = {}) {
  const t = kind(ctx, 'opp', level === 1 ? ['opp', 'zero'] : level === 2 ? ['sign', 'pair', 'zero', 'opp'] : ['minusX', 'double', 'zero', 'sign']);
  const big = level === 1 ? 12 : level === 2 ? 60 : 300;
  if (t === 'opp' || t === 'zero') {
    const a = Math.random() < 0.6 ? -rnd(1, big) : rnd(1, big);
    const pic = abs(a) <= 8 ? [{ svg: numberLine({ min: -9, max: 9, every: 3, points: [{ v: a, tag: SV(a) }, { v: -a, tag: SV(-a), cls: 'alt' }] }) }] : [];
    const sol = [...pic, { t: `$${-a}$ נמצא באותו מרחק מ־$0$ כמו $${a}$, בצד השני. ובאמת:` }, { m: `${a} + ${P(-a)} = 0` }];
    if (t === 'opp') {
      return q({
        prompt: `מה המספר הנגדי ל־$${a}$?`, word: 'המספר:', answer: Q.of(-a), known: [{ v: a, msg: 'זה אותו מספר. המספר הנגדי נמצא באותו מרחק מאפס, אבל בצד השני.' }, { v: 0, msg: 'אפס הוא מה שיוצא כשמחברים את המספר ואת הנגדי שלו. מה המספר הנגדי עצמו?' }],
        hints: ['המספר הנגדי נמצא באותו מרחק מ־$0$, אבל בצד השני.', `כשמחברים מספר והנגדי שלו מקבלים $0$:\n$${a} + ? = 0$`],
        solution: sol,
      });
    }
    return q({
      prompt: `איזה מספר צריך להוסיף ל־$${a}$ כדי לקבל $0$?\n$${a} + ? = 0$`, word: 'המספר:', answer: Q.of(-a), known: [{ v: a, msg: 'אם מוסיפים את אותו מספר מתרחקים מאפס. צריך לזוז לכיוון השני.' }],
      hints: [a > 0 ? `מ־$${a}$ צריך לזוז $${a}$ צעדים שמאלה כדי להגיע ל־$0$.` : `מ־$${a}$ צריך לזוז $${-a}$ צעדים ימינה כדי להגיע ל־$0$.`, 'מה שצריך להוסיף הוא המספר הנגדי.'],
      solution: sol,
    });
  }
  if (t === 'sign') {
    const a = rnd(2, level === 2 ? 30 : 99);
    return calc(`-(-${a})`, a, {
      known: [flip(a, `המינוס שלפני הסוגריים אומר: המספר הנגדי. מה הנגדי ל־${tx(`-${a}`)}?`)],
      hints: ['המינוס שמחוץ לסוגריים פירושו: "המספר הנגדי ל־".', `מה המספר הנגדי ל־$-${a}$?`],
      solution: [{ t: `$-(-${a})$ פירושו: המספר הנגדי ל־$-${a}$.` }, { t: `הנגדי ל־$-${a}$ הוא $${a}$ (באותו מרחק מ־$0$, בצד השני). ולכן:` }, { m: `-(-${a}) = ${a}` }],
    });
  }
  if (t === 'pair') {
    const a = rnd(2, 15);
    const { choices, correct } = choose(`$-${a}$ ו־$${a}$`, shuffle([`$-${a}$ ו־$-${a}$`, `$-${a}$ ו־$${a + 1}$`, `$0$ ו־$${a}$`, `$${a}$ ו־$${a}$`]));
    return q({
      kind: 'choice', choices, correct,
      prompt: 'איזה זוג הוא זוג של מספרים נגדיים?',
      hints: ['מספרים נגדיים נמצאים באותו מרחק מ־$0$, משני הצדדים.', 'בדקו: האם הסכום של שני המספרים הוא $0$?'],
      solution: [{ t: `$-${a}$ ו־$${a}$ נמצאים שניהם $${a}$ צעדים מ־$0$, משני הצדדים, והסכום שלהם $0$:` }, { m: `-${a} + ${a} = 0` }],
    });
  }
  if (t === 'minusX') {
    const a = rnd(2, 40), x = Math.random() < 0.7 ? -a : a;
    return q({
      prompt: `האות $x$ כתובה כאן במקום מספר:\n$x = ${x}$\nכמה זה $-x$?`, known: [{ v: x, msg: `זה ${tx('x')} עצמו. השאלה שואלת על ${tx('-x')}, המספר הנגדי שלו.` }], label: '-x =', answer: Q.of(-x), check: { expr: `-(${x})` },
      hints: ['$-x$ פירושו: המספר הנגדי ל־$x$.', `כאן:\n$x = ${x}$\nמה הנגדי ל־$${x}$?`],
      solution: [{ t: 'מציבים את המספר במקום $x$, בתוך סוגריים:' }, { m: `-x = -(${x}) = ${-x}` }, { t: `$-x$ הוא הנגדי של $x$, ולכן ${x < 0 ? 'כש־$x$ שלילי, $-x$ חיובי' : 'כש־$x$ חיובי, $-x$ שלילי'}.` }],
    });
  }
  // double: שלושה מינוסים
  const a = rnd(2, 40);
  return calc(`-(-(-${a}))`, -a, {
    known: [flip(-a, 'יש כאן שלושה מינוסים. שניים מהם מבטלים זה את זה, ואחד נשאר.')],
    hints: ['מתחילים מהסוגריים הפנימיים, ומתקדמים החוצה.', `הסוגריים הפנימיים:\n$-(-${a}) = ${a}$\nומה הנגדי ל־$${a}$?`],
    solution: [{ t: 'שני המינוסים הפנימיים מבטלים זה את זה, ונשאר מינוס אחד:' }, { m: `-(-(-${a})) = -(${a}) = -${a}` }],
  });
}

/* ======================================================================
   שלב 4 · ערך מוחלט   (סרטון: |5| = 5,  |−10| = 10: המרחק מאפס)
   ====================================================================== */
function absval(level, ctx = {}) {
  const t = kind(ctx, 'abs', level === 1 ? ['abs', 'dist', 'abs'] : level === 2 ? ['abs', 'which', 'cmp'] : ['inside', 'sum', 'negabs', 'cmp']);
  const DIST = 'ערך מוחלט הוא המרחק של המספר מ־$0$. מרחק אף פעם לא שלילי.';
  if (t === 'abs') {
    const a = Math.random() < 0.7 ? -rnd(1, level === 1 ? 12 : 99) : rnd(1, level === 1 ? 12 : 99);
    return calc(`|${a}|`, abs(a), {
      known: [flip(abs(a), 'ערך מוחלט הוא מרחק, ומרחק הוא אף פעם לא מספר שלילי.')],
      hints: [DIST, a < 0 ? `$${a}$ נמצא $${-a}$ צעדים משמאל ל־$0$.` : `$${a}$ נמצא $${a}$ צעדים מימין ל־$0$.`],
      solution: [
        ...(abs(a) <= 10 ? [{ svg: lineFor([a], { arrows: [{ from: 0, to: a, label: String(abs(a)) }], points: [{ v: a }] }) }] : []),
        { t: `$${a}$ נמצא במרחק $${abs(a)}$ מ־$0$, ולכן:` }, { m: `|${a}| = ${abs(a)}` },
      ],
    });
  }
  if (t === 'dist') {
    let x; do x = rnd(-9, 6); while (x === 0 || x % 5 === 0);
    if (x > 0 && Math.random() < 0.6) x = -x;
    return q({
      prompt: 'מה הערך המוחלט של המספר שמסומן בנקודה? (כלומר: מה המרחק שלו מ־$0$?)',
      visual: numberLine({ min: -10, max: 7, every: 5, points: [{ v: x, tag: '?' }] }),
      answer: Q.of(abs(x)), known: [flip(abs(x), 'ערך מוחלט הוא מרחק, ומרחק הוא אף פעם לא מספר שלילי.')],
      hints: [DIST, 'ספרו כמה צעדים יש בין $0$ לנקודה.'],
      solution: [{ svg: numberLine({ min: -10, max: 7, every: 1, arrows: [{ from: 0, to: x, label: String(abs(x)) }], points: [{ v: x, tag: SV(x) }] }) }, { t: `המספר המסומן הוא $${x}$, והוא נמצא $${abs(x)}$ צעדים מ־$0$:` }, { m: `|${x}| = ${abs(x)}` }],
    });
  }
  if (t === 'which') {
    const k = rnd(2, 25);
    const { choices, correct } = choose(`$${k}$ ו־$-${k}$`, [`רק $${k}$`, `רק $-${k}$`, `$0$ ו־$${k}$`]);
    return q({
      kind: 'choice', choices, correct,
      prompt: `לאילו מספרים יש ערך מוחלט $${k}$?`,
      hints: [DIST, `אילו מספרים נמצאים במרחק $${k}$ מ־$0$? חפשו משני הצדדים של $0$.`],
      solution: [{ t: `גם $${k}$ וגם $-${k}$ נמצאים במרחק $${k}$ מ־$0$:` }, { m: `|${k}| = ${k}` }, { m: `|-${k}| = ${k}` }],
    });
  }
  if (t === 'cmp') {
    let a, b;
    do {
      a = -rnd(2, 30);
      b = pick([-rnd(2, 30), rnd(2, 30), -a]);
    } while (a === b);
    if (Math.random() < 0.5) [a, b] = [b, a];
    const A = abs(a), B = abs(b), rel = A > B ? '>' : A < B ? '<' : '=';
    const opts = ['>', '<', '='].map(r => `|${a}| ${r} |${b}|`);
    const { choices, correct } = choose(`|${a}| ${rel} |${b}|`, opts.filter(o => o !== `|${a}| ${rel} |${b}|`), 3);
    const twist = a < 0 && b < 0 ? [{ ok: `שימו לב: $${Math.min(a, b)}$ קטן מ־$${Math.max(a, b)}$, אבל הערך המוחלט שלו גדול יותר, כי הוא רחוק יותר מ־$0$.` }] : [];
    return q({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `איזה סימן מתאים בין $|${a}|$ ל־$|${b}|$?`,
      hints: ['קודם מחשבים כל ערך מוחלט לבד.', `אלה הערכים המוחלטים:\n$|${a}| = ${A}$\n$|${b}| = ${B}$\nעכשיו משווים ביניהם.`],
      solution: [{ t: 'מחשבים כל ערך מוחלט לבד:' }, { m: `|${a}| = ${A}` }, { m: `|${b}| = ${B}` }, { t: 'ולכן:' }, { m: `|${a}| ${rel} |${b}|` }, ...twist],
    });
  }
  if (t === 'inside') {
    const b = rnd(2, 20), c = b + rnd(3, 20), rev = Math.random() < 0.3;
    const e = rev ? `|${c} - ${b}|` : `|${b} - ${c}|`, inner = rev ? c - b : b - c;
    return calc(e, c - b, {
      known: [{ v: b - c, msg: 'זה מה שיוצא בין הקווים. עכשיו מחשבים את הערך המוחלט שלו, והוא אף פעם לא שלילי.' }, { v: b + c, msg: 'חיברתם. בין הקווים כתוב חיסור.' }],
      hints: ['קודם מחשבים את מה שבין הקווים.', `בין הקווים יוצא:\n$${rev ? `${c} - ${b}` : `${b} - ${c}`} = ${inner}$`, `מה המרחק של $${inner}$ מ־$0$?`],
      solution: [{ t: 'קודם מה שבין הקווים, ואז הערך המוחלט:' }, { m: `${e} = |${inner}| = ${c - b}` }],
    });
  }
  if (t === 'sum') {
    const a = rnd(2, 15), b = (Math.random() < 0.5 ? -1 : 1) * rnd(2, 15);
    return calc(`|-${a}| + |${b}|`, a + abs(b), {
      known: [{ v: b - a, msg: 'חיברתם את המספרים עצמם. קודם מחשבים כל ערך מוחלט לבד, ורק אחר כך מחברים.' }, { v: -a - abs(b), msg: 'ערך מוחלט הוא אף פעם לא שלילי, ולכן גם הסכום כאן לא שלילי.' }],
      hints: ['מחשבים כל ערך מוחלט לבד, ואחר כך מחברים.', `אלה הערכים המוחלטים:\n$|-${a}| = ${a}$\n$|${b}| = ${abs(b)}$\nעכשיו מחברים אותם.`],
      solution: [{ t: 'מחשבים כל ערך מוחלט לבד, ואז מחברים:' }, { m: `|-${a}| + |${b}| = ${a} + ${abs(b)} = ${a + abs(b)}` }],
    });
  }
  // negabs: המינוס שמחוץ לערך המוחלט
  const a = rnd(2, 30), inside = Math.random() < 0.7 ? -a : a;
  return calc(`-|${inside}|`, -a, {
    known: [flip(-a, 'לפני הקווים יש עוד מינוס, והוא נשאר גם אחרי שמחשבים את הערך המוחלט.')],
    hints: [`קודם מחשבים את הערך המוחלט:\n$|${inside}| = ${a}$`, 'לפני הקווים יש מינוס, והוא נשאר. מה התשובה עם המינוס?'],
    solution: [{ t: 'קודם הערך המוחלט, ואז המינוס שלפניו:' }, { m: `-|${inside}| = -${a}` }, { ok: 'הערך המוחלט עצמו לא שלילי, אבל המינוס שלפניו הופך את התשובה לשלילית.' }],
  });
}

/* ======================================================================
   שלב 5 · חיבור מספרים שליליים   (סרטון: ‎−15 + (−46) + (−29) = −90, עם חצים)
   ====================================================================== */
function addNeg(level, ctx = {}) {
  const t = kind(ctx, 'addNeg', level === 1 ? ['two', 'two', 'debt'] : level === 2 ? ['two', 'debt', 'two'] : ['three', 'missing', 'two']);
  if (t === 'two') {
    const [m, M] = level === 1 ? [1, 7] : level === 2 ? [5, 60] : [20, 250];
    const a = rnd(m, M), b = rnd(m, level === 1 ? Math.min(M, 11 - a) : M), s = a + b;
    const pic = canDraw(-s) ? [{ svg: lineFor([-s], { arrows: [{ from: 0, to: -a, label: SV(-a) }, { from: -a, to: -s, label: SV(-b), level: 1, cls: 'alt' }], points: [{ v: -s }] }) }] : [];
    return calc(`-${a} + (-${b})`, -s, {
      known: [flip(-s, 'זזים רק שמאלה מאפס, ולכן התשובה שלילית.'), { v: b - a, msg: 'גם המספר השני שלילי, ולכן זזים עוד שמאלה, ולא ימינה.' }, { v: a - b, msg: 'שני המספרים שליליים, ולכן מחברים את המרחקים מאפס, ולא מחסרים אותם.' }],
      visual: level === 1 ? numberLine({ min: -12, max: 2, every: 2 }) : '',
      hints: ['שני המספרים שליליים: מתחילים משמאל לאפס, וזזים עוד שמאלה.', `מחברים את המרחקים מ־$0$:\n$${a} + ${b} = ${s}$`, 'זזנו רק שמאלה, ולכן התשובה שלילית.'],
      solution: [...pic, { t: `חץ אחד שמאלה באורך $${a}$, ואחריו עוד חץ שמאלה באורך $${b}$. ביחד $${s}$ צעדים שמאלה:` }, { m: `${a} + ${b} = ${s}` }, { m: `-${a} + (-${b}) = -${s}` }],
    });
  }
  if (t === 'debt') {
    const w = who(), a = rnd(level === 1 ? 2 : 10, level === 1 ? 10 : 90), b = rnd(level === 1 ? 2 : 10, level === 1 ? 10 : 90);
    return q({
      prompt: `בחשבון הבנק של ${w.n} היה חוב של $${a}$ ₪. ${verb(w, 'הוא שילם', 'היא שילמה')} מהחשבון עוד $${b}$ ₪. איזה מספר כתוב עכשיו בחשבון? (חוב כותבים כמספר שלילי)`,
      label: 'בחשבון:', labelDir: 'rtl', suffix: '₪', answer: Q.of(-(a + b)), check: { expr: `-${a} + (-${b})` },
      known: [flip(-(a + b), 'זה חוב, וחוב כותבים כמספר שלילי.'), { v: b - a, msg: 'גם התשלום הוציא כסף מהחשבון, ולכן החוב גדל.' }, { v: a - b, msg: 'החוב גדל: מחברים את החוב הקודם ואת התשלום.' }],
      hints: [`חוב של $${a}$ ₪ הוא $-${a}$, ותשלום של $${b}$ ₪ מוסיף לחשבון $-${b}$.`, `מחברים את שני החובות:\n$-${a} + (-${b})$`],
      solution: [{ t: 'מחברים את החוב הקודם ואת התשלום. שניהם מספרים שליליים:' }, { m: `-${a} + (-${b}) = -${a + b}` }, { t: `ביחד חוב של $${a + b}$ ₪, כלומר $-${a + b}$ ₪.` }],
    });
  }
  if (t === 'three') {
    const a = rnd(5, 60), b = rnd(5, 60), c = rnd(5, 60), s = a + b + c;
    return calc(`-${a} + (-${b}) + (-${c})`, -s, {
      known: [flip(-s, 'כל המספרים שליליים, ולכן גם התשובה שלילית.')],
      hints: ['כל המספרים שליליים, ולכן התשובה שלילית.', `מחברים את המרחקים מ־$0$:\n$${a} + ${b} + ${c} = ${s}$`],
      solution: [{ t: 'כל המספרים שליליים: מחברים את המרחקים מ־$0$, והתשובה שלילית.' }, { m: `${a} + ${b} + ${c} = ${s}` }, { m: `-${a} + (-${b}) + (-${c}) = -${s}` }],
    });
  }
  // missing
  const a = rnd(3, 30), c = a + rnd(2, 30);
  return q({
    prompt: `איזה מספר חסר?\n$-${a} + ? = -${c}$`, word: 'המספר החסר:', answer: Q.of(a - c), check: { expr: `-${a} + (${a - c})`, equals: -c },
    known: [flip(a - c, 'זזים שמאלה, ולכן המספר החסר שלילי.'), { v: -a - c, msg: `חיברתם את שני המרחקים מאפס. כאן צריך לדעת כמה צעדים יש מ־${tx(`-${a}`)} עד ${tx(`-${c}`)}.` }],
    hints: [`כדי להגיע מ־$-${a}$ ל־$-${c}$ זזים שמאלה.`, `כמה צעדים?\n$${c} - ${a} = ${c - a}$`, 'זזים שמאלה, ולכן המספר החסר שלילי.'],
    solution: [{ t: `מ־$-${a}$ ל־$-${c}$ זזים $${c - a}$ צעדים שמאלה, כלומר מוסיפים $-${c - a}$:` }, { m: `-${a} + (-${c - a}) = -${c}` }],
  });
}

/* ======================================================================
   שלב 6 · חיבור מספרים עם סימנים שונים   (סרטון: 15 + (−46) + 29 = −2)
   ====================================================================== */
function mixedHints(x, y) {
  const A = abs(x), B = abs(y), far = A > B ? x : y, d = abs(A - B), r = x + y;
  return [
    'למספרים יש סימנים שונים: אחד מזיז ימינה, ואחד מזיז שמאלה.',
    `המרחקים מ־$0$ הם $${A}$ ו־$${B}$. ההפרש ביניהם:\n$${Math.max(A, B)} - ${Math.min(A, B)} = ${d}$`,
    r === 0 ? 'המרחקים שווים, ולכן הם מבטלים זה את זה.' : `הסימן של התשובה הוא כמו של המספר שרחוק יותר מ־$0$, $${far}$, ולכן התשובה ${r < 0 ? 'שלילית' : 'חיובית'}.`,
  ];
}
const mixedKnown = (x, y) => {
  const A = abs(x), B = abs(y), far = A > B ? x : y, s = x + y, BOTH = 'חיברתם את המרחקים מאפס. למספרים יש סימנים שונים, כלומר זזים לכיוונים הפוכים, ולכן מחסרים.';
  return [flip(s, `הסימן של התשובה הוא כמו של המספר שרחוק יותר מאפס, ${tx(String(far))}.`), { v: A + B, msg: BOTH }, { v: -A - B, msg: BOTH }];
};
function mixedSol(x, y) {
  const r = x + y, A = abs(x), B = abs(y);
  const pic = canDraw(x, r) ? [{ svg: lineFor([x, r], { arrows: [{ from: 0, to: x, label: SV(x) }, { from: x, to: r, label: (y > 0 ? '+' : '\u2212') + abs(y), level: 1, cls: 'alt' }], points: [{ v: r }] }) }] : [];
  return [...pic, { t: r === 0 ? 'המרחקים מ־$0$ שווים, ולכן התשובה $0$:' : 'ההפרש בין המרחקים:' }, ...(r === 0 ? [] : [{ m: `${Math.max(A, B)} - ${Math.min(A, B)} = ${abs(A - B)}` }, { t: `${A > B ? `$${x}$` : `$${y}$`} רחוק יותר מ־$0$, ולכן התשובה ${r < 0 ? 'שלילית' : 'חיובית'}:` }]), { m: `${x} + ${P(y)} = ${r}` }];
}
function addMixed(level, ctx = {}) {
  const t = kind(ctx, 'mix', level === 1 ? ['two', 'two', 'word'] : level === 2 ? ['two', 'sign', 'word', 'two'] : ['three', 'word', 'two', 'sign']);
  const [m, M] = level === 1 ? [1, 9] : level === 2 ? [5, 60] : [20, 300];
  if (t === 'two' || t === 'sign') {
    let a, b; do { a = rnd(m, M); b = rnd(m, M); } while (a === b && t === 'two');
    const negFirst = Math.random() < 0.5, x = negFirst ? -a : a, y = negFirst ? b : -b, e = `${x} + ${P(y)}`, r = x + y;
    if (t === 'two') {
      return calc(e, r, { visual: level === 1 ? numberLine({ min: -10, max: 10, every: 2 }) : '', known: mixedKnown(x, y), hints: mixedHints(x, y), solution: mixedSol(x, y) });
    }
    const word = r > 0 ? 'התשובה חיובית' : r < 0 ? 'התשובה שלילית' : 'התשובה היא אפס';
    const { choices, correct } = choose(word, ['התשובה חיובית', 'התשובה שלילית', 'התשובה היא אפס'], 3);
    return q({
      kind: 'choice', choices, correct,
      prompt: `בלי לחשב עד הסוף: מה הסימן של התשובה?\n$${e}$`,
      hints: ['הסימן של התשובה הוא כמו של המספר שרחוק יותר מ־$0$.', `מי רחוק יותר מ־$0$: $${x}$ או $${y}$?`],
      solution: [{ t: r === 0 ? `המרחקים שווים ($${a}$), ולכן התשובה $0$.` : `$${abs(x) > abs(y) ? x : y}$ רחוק יותר מ־$0$, ולכן התשובה ${r < 0 ? 'שלילית' : 'חיובית'}. ובאמת:` }, { m: `${e} = ${r}` }],
    });
  }
  if (t === 'word') {
    const v = pick(level === 1 ? ['temp', 'lift'] : ['shop', 'temp', 'lift', 'shop']);
    if (v === 'lift') {
      const a = rnd(1, 4), b = rnd(1, level === 1 ? 6 : 14), r = -a + b;
      return q({
        prompt: `בבניין יש חניונים מתחת לקרקע: קומה $-1$, קומה $-2$ וכן הלאה. קומת הקרקע היא $0$. מעלית יצאה מקומה $-${a}$ ועלתה $${b}$ קומות. לאיזו קומה הגיעה?`,
        label: 'קומה:', labelDir: 'rtl', answer: Q.of(r), check: { expr: `-${a} + ${b}` }, known: mixedKnown(-a, b),
        hints: ['עולים: זזים למעלה, כמו ימינה על ציר המספרים.', ...mixedHints(-a, b).slice(1)],
        solution: [...mixedSol(-a, b), { t: r === 0 ? 'המעלית הגיעה לקומת הקרקע.' : `המעלית הגיעה לקומה $${r}$.` }],
      });
    }
    if (v === 'temp') {
      const a = rnd(2, level === 1 ? 6 : 15), b = rnd(2, level === 1 ? 9 : 25), r = -a + b;
      return q({
        prompt: `בבוקר המדחום הראה $-${a}$ מעלות. עד הצהריים התחמם ב־$${b}$ מעלות. כמה מעלות הראה בצהריים?`,
        label: 'בצהריים:', labelDir: 'rtl', suffix: 'מעלות', answer: Q.of(r), check: { expr: `-${a} + ${b}` }, known: mixedKnown(-a, b),
        hints: mixedHints(-a, b), solution: mixedSol(-a, b),
      });
    }
    const big = level === 3 ? 900 : 300, a = rnd(2, big / 10) * 10, b = rnd(2, big / 10) * 10;
    const lossFirst = Math.random() < 0.5, x = lossFirst ? -a : a, y = lossFirst ? b : -b, r = x + y;
    return q({
      prompt: lossFirst
        ? `ביום ראשון הדוכן בשוק הפסיד $${a}$ ₪, וביום שני הוא הרוויח $${b}$ ₪. מה הרווח הכולל בשני הימים? (הפסד כותבים כמספר שלילי)`
        : `ביום ראשון הדוכן בשוק הרוויח $${a}$ ₪, וביום שני הוא הפסיד $${b}$ ₪. מה הרווח הכולל בשני הימים? (הפסד כותבים כמספר שלילי)`,
      label: 'הרווח:', labelDir: 'rtl', suffix: '₪', answer: Q.of(r), check: { expr: `${x} + ${P(y)}` }, known: mixedKnown(x, y),
      hints: [`הפסד הוא רווח שלילי: הפסד של $${lossFirst ? a : b}$ ₪ הוא $-${lossFirst ? a : b}$.`, ...mixedHints(x, y).slice(1)],
      solution: [...mixedSol(x, y), { t: r < 0 ? `כלומר בשני הימים יחד הדוכן הפסיד $${-r}$ ₪.` : r > 0 ? `כלומר בשני הימים יחד הדוכן הרוויח $${r}$ ₪.` : 'כלומר בשני הימים יחד הדוכן לא הרוויח ולא הפסיד.' }],
    });
  }
  // three: כמו בסרטון
  const a = rnd(5, 40), b = rnd(10, 80), c = rnd(5, 40), ab = a - b, r = ab + c;
  return calc(`${a} + (-${b}) + ${c}`, r, {
    known: [{ v: a + b + c, msg: `שימו לב למינוס: המספר השני הוא ${tx(`-${b}`)}.` }, { v: ab - c, msg: 'את המספר השלישי מחברים, ולא מחסרים.' }, { v: b - a + c, msg: `בדקו את הסימן אחרי החיבור הראשון: ${tx(`-${b}`)} רחוק יותר מאפס.` }].filter((k, i) => i < 2 || b > a),
    hints: ['מחשבים בזוגות, משמאל לימין.', `קודם שני המספרים הראשונים:\n$${a} + (-${b}) = ${ab}$`, `ועכשיו מוסיפים את השלישי:\n$${ab} + ${c}$`],
    solution: [{ t: 'קודם שני המספרים הראשונים:' }, { m: `${a} + (-${b}) = ${ab}` }, { t: 'ועכשיו מוסיפים את המספר השלישי:' }, { m: `${ab} + ${c} = ${r}` }],
  });
}

/* ======================================================================
   שלב 7 · חיסור: יורדים מתחת לאפס   (סרטון, חלק ראשון: 1 − 3 = −2,  5 − 12 = −7,  −3 + 5 = 2)
   ====================================================================== */
function subPos(level, ctx = {}) {
  const t = kind(ctx, 'sub', level === 1 ? ['small', 'small', 'cold'] : level === 2 ? ['mid', 'negMinus', 'mirror', 'cold'] : ['big', 'negMinus', 'same', 'bank']);
  if (t === 'small' || t === 'mid' || t === 'big') {
    const a = t === 'small' ? rnd(0, 5) : t === 'mid' ? rnd(1, 15) : rnd(10, 60);
    const b = a + (t === 'small' ? rnd(1, 6) : t === 'mid' ? rnd(1, 15) : rnd(5, 60)), r = a - b;
    return calc(`${a} - ${b}`, r, {
      visual: t === 'small' ? numberLine({ min: -8, max: 6 }) : '',
      known: [flip(r, `מחסרים מספר גדול יותר: מתחילים ב־${a} ועוברים את האפס, ולכן התשובה שלילית.`), { v: a + b, msg: 'חיברתם. כאן מחסרים.' }],
      hints: ['חיסור: זזים שמאלה על ציר המספרים.', a === 0 ? `מתחילים ב־$0$ וזזים $${b}$ צעדים שמאלה.` : `אחרי $${a}$ צעדים שמאלה מגיעים ל־$0$. כמה צעדים נשארו?\n$${b} - ${a} = ${b - a}$`, 'עכשיו נמצאים משמאל לאפס. איזה סימן כותבים לפני המספר?'],
      solution: [
        ...(canDraw(a, r) ? [{ svg: lineFor([a, r], { arrows: [hop(a, -b)], points: [{ v: r }] }) }] : []),
        { t: a === 0 ? `מתחילים ב־$0$ וזזים $${b}$ צעדים שמאלה:` : `מ־$${a}$ זזים $${a}$ צעדים עד $0$, ועוד $${b - a}$ צעדים מתחת לאפס:` },
        { m: `${a} - ${b} = ${r}` },
        ...(a > 0 ? [{ ok: `בדיקה:\n$${b} - ${a} = ${b - a}$\nב־$${a} - ${b}$ יוצא המספר הנגדי: אותו מרחק מ־$0$, בצד השני.` }] : []),
      ],
    });
  }
  if (t === 'negMinus') {
    const a = rnd(1, level === 2 ? 15 : 80), b = rnd(1, level === 2 ? 15 : 80), s = a + b;
    return calc(`-${a} - ${b}`, -s, {
      known: [flip(-s, 'מתחילים משמאל לאפס וזזים עוד שמאלה, ולכן התשובה שלילית.'), { v: b - a, msg: 'זזתם ימינה. כשמחסרים, זזים שמאלה.' }, { v: a - b, msg: `שימו לב למינוס שבהתחלה: מתחילים ב־${tx(`-${a}`)}, משמאל לאפס.` }],
      hints: [`$-${a}$ נמצא משמאל ל־$0$. מחסרים $${b}$, ולכן זזים עוד שמאלה.`, `זה כמו החיבור הזה, אבל בצד השלילי:\n$${a} + ${b} = ${s}$`],
      solution: [...(canDraw(-s) ? [{ svg: lineFor([-a, -s], { arrows: [hop(-a, -b)], points: [{ v: -s }] }) }] : []), { t: `מתחילים $${a}$ צעדים משמאל ל־$0$, וזזים עוד $${b}$ שמאלה: ביחד $${s}$ צעדים משמאל ל־$0$.` }, { m: `-${a} - ${b} = -${s}` }],
    });
  }
  if (t === 'mirror') {
    const a = rnd(2, 20), b = a + rnd(2, 20);
    return q({
      prompt: `ידוע ש:\n$${b} - ${a} = ${b - a}$\nכמה זה $${a} - ${b}$?`, label: `${a} - ${b} =`, answer: Q.of(a - b), check: { expr: `${a} - ${b}` },
      known: [flip(a - b, 'עכשיו מתחילים במספר הקטן ועוברים את האפס, ולכן התשובה שלילית.')],
      hints: [`ב־$${b} - ${a}$ מתחילים במספר הגדול. ב־$${a} - ${b}$ מתחילים במספר הקטן ויורדים מתחת לאפס.`, `אותו מרחק ($${b - a}$), בכיוון ההפוך.`],
      solution: [{ t: `שני התרגילים נותנים מרחק של $${b - a}$, אבל ב־$${a} - ${b}$ יורדים מתחת לאפס:` }, { m: `${a} - ${b} = ${a - b}` }],
    });
  }
  if (t === 'cold') {
    const neg = level >= 2 && Math.random() < 0.6, t0 = neg ? -rnd(2, 8) : rnd(2, 6), d = neg ? rnd(2, 10) : t0 + rnd(1, 6), r = t0 - d;
    return q({
      prompt: `בערב המדחום הראה $${t0}$ מעלות. עד הבוקר הטמפרטורה ירדה ב־$${d}$ מעלות. כמה מעלות הראה המדחום בבוקר?`,
      label: 'בבוקר:', labelDir: 'rtl', suffix: 'מעלות', answer: Q.of(r), check: { expr: `${t0} - ${d}` },
      known: [flip(r, 'בבוקר היה קר יותר מאפס, ולכן כותבים מינוס לפני המספר.'), { v: t0 + d, msg: 'הטמפרטורה ירדה, ולכן זזים שמאלה, ולא ימינה.' }],
      hints: ['ירדה: זזים שמאלה על ציר המספרים.', neg ? `מ־$${t0}$ זזים עוד $${d}$ צעדים שמאלה.` : `מ־$${t0}$ יורדים $${t0}$ מעלות עד $0$, ${more(d - t0)} שמאלה.`],
      solution: [{ svg: lineFor([t0, r], { arrows: [hop(t0, -d)], points: [{ v: r }] }) }, { m: `${t0} - ${d} = ${r}` }],
    });
  }
  if (t === 'same') {
    const a = rnd(2, 15); let b; do b = rnd(2, 15); while (b === a);
    const { choices, correct } = choose(`${b} - ${a}`, [`${a} - ${b}`, `-${a} - ${b}`, `-${b} - ${a}`]);
    return q({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `איזה תרגיל שווה ל־$-${a} + ${b}$?`,
      hints: [`ב־$-${a} + ${b}$ מתחילים ב־$-${a}$ וזזים $${b}$ צעדים ימינה.`, `אפשר להחליף את הסדר בחיבור:\n$-${a} + ${b} = ${b} + (-${a})$\nולחבר מספר שלילי זה כמו לחסר.`],
      solution: [{ t: 'בחיבור אפשר להחליף את הסדר, ולחבר מספר שלילי זה כמו לחסר:' }, { m: `-${a} + ${b} = ${b} + (-${a}) = ${b} - ${a} = ${b - a}` }, { t: `כמו בסרטון: $-3 + 5$ זה כמו $5 - 3$.` }],
    });
  }
  // bank: חשבון בנק שיורד מתחת לאפס
  return bankQ(3);
}

/* ======================================================================
   שלב 8 · חיסור של מספר שלילי   (סרטון, המשך: 2 − (−3) = 5,  −7 − (−2) = −5,  3 − (−3) = 6)
   ====================================================================== */
function subNeg(level, ctx = {}) {
  const t = kind(ctx, 'subNeg', level === 1 ? ['basic', 'rewrite', 'basic'] : level === 2 ? ['negneg', 'count', 'basic', 'rewrite'] : ['temp', 'chain', 'negneg', 'height']);
  const TWO = 'בתרגיל יש שני מינוסים צמודים: הראשון הוא פעולת חיסור, והשני הוא הסימן של המספר השלילי.';
  const FLIP = 'לחסר מספר שלילי זה כמו לחבר את הנגדי שלו: שני המינוסים מתבטלים.';
  if (t === 'basic') {
    const [m, M] = level === 1 ? [1, 9] : level === 2 ? [1, 30] : [10, 99];
    const a = rnd(m, M), b = rnd(m, M);
    return calc(`${a} - (-${b})`, a + b, {
      known: [{ v: a - b, msg: 'יש כאן שני מינוסים צמודים. לחסר מספר שלילי זה כמו לחבר.' }, flip(a + b, 'מתחילים במספר חיובי וזזים ימינה, ולכן התשובה חיובית.'), { v: b - a, msg: 'גם המספר הראשון חיובי. לחסר מספר שלילי זה כמו לחבר, ולכן מחברים את שני המספרים.' }],
      hints: [TWO, FLIP, `כלומר, במקום לחסר מחברים:\n$${a} - (-${b}) = ${a} + ${b}$`],
      solution: [{ t: 'לחסר מספר שלילי זה כמו לחבר:' }, { m: `${a} - (-${b}) = ${a} + ${b} = ${a + b}` }, { ok: `אפשר לחשוב על זה כך: אם מוחקים לכם חוב של $${b}$ ₪, זה כמו לקבל $${b}$ ₪.` }],
    });
  }
  if (t === 'negneg') {
    const M = level === 2 ? 12 : 60, a = rnd(1, M), b = Math.random() < 0.15 ? a : rnd(1, M), r = -a + b;
    return calc(`-${a} - (-${b})`, r, {
      known: [{ v: -a - b, msg: 'יש כאן שני מינוסים צמודים. לחסר מספר שלילי זה כמו לחבר.' }, { v: a + b, msg: `שימו לב למינוס שבהתחלה: מתחילים ב־${tx(`-${a}`)}.` }, flip(r, `אחרי השינוי, התרגיל הוא ${tx(`-${a} + ${b}`)}. איזה מהמספרים רחוק יותר מאפס?`)],
      hints: ['המינוס האמצעי הוא פעולת חיסור. המינוס שבתוך הסוגריים הוא הסימן של המספר.', `לחסר $-${b}$ זה כמו לחבר $${b}$:\n$-${a} - (-${b}) = -${a} + ${b}$`, 'עכשיו זה חיבור של מספרים עם סימנים שונים.'],
      solution: [{ t: 'קודם הופכים את החיסור של המספר השלילי לחיבור:' }, { m: `-${a} - (-${b}) = -${a} + ${b}` }, ...(canDraw(-a, r) ? [{ svg: lineFor([-a, r], { arrows: [hop(-a, b)], points: [{ v: r }] }) }] : []), { m: `-${a} + ${b} = ${r}` }],
    });
  }
  if (t === 'rewrite') {
    const a = rnd(2, 15), negA = Math.random() < 0.5, A = negA ? `-${a}` : `${a}`;
    let b; do b = rnd(2, 15); while (b === a);
    const { choices, correct } = choose(`${A} + ${b}`, shuffle([`${A} - ${b}`, negA ? `${a} + ${b}` : `-${a} + ${b}`, `${negA ? a : `-${a}`} - ${b}`, `-${a} - ${b}`]));
    return q({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `איזה תרגיל שווה ל־$${A} - (-${b})$?`,
      hints: [TWO, FLIP],
      solution: [{ t: 'המספר הראשון נשאר כמו שהוא. החיסור של $-' + b + '$ הופך לחיבור של $' + b + '$:' }, { m: `${A} - (-${b}) = ${A} + ${b} = ${(negA ? -a : a) + b}` }],
    });
  }
  if (t === 'count') {
    // תרגיל עם כמה מינוסים: מינוס בין שני מספרים הוא פעולה, מינוס בתחילת התרגיל או אחרי סוגר פותח הוא סימן
    const n = rnd(2, 3), terms = [], parts = [];
    let first = rnd(1, 9) * (Math.random() < 0.6 ? -1 : 1);
    parts.push(String(first));
    const roles = first < 0 ? ['sign'] : [];
    for (let k = 0; k < n; k++) {
      const op = Math.random() < 0.65 ? '-' : '+', v = rnd(1, 9) * (Math.random() < 0.5 ? -1 : 1);
      if (op === '-') roles.push('op');
      if (v < 0) roles.push('sign');
      parts.push(` ${op} ${P(v)}`); terms.push(v);
    }
    if (!roles.includes('op') || !roles.includes('sign')) return subNeg(level, ctx);
    const e = parts.join(''), ops = roles.filter(r => r === 'op').length, signs = roles.length - ops, askOps = Math.random() < 0.6;
    return q({
      prompt: `בתרגיל הזה יש ${roles.length} סימני מינוס:\n$${e}$\nכמה מהמינוסים הם ${askOps ? 'פעולות חיסור' : 'סימנים של מספרים שליליים'}?`,
      label: askOps ? 'פעולות חיסור:' : 'מספרים שליליים:', labelDir: 'rtl', noKeys: true, answer: Q.of(askOps ? ops : signs),
      known: [{ v: askOps ? signs : ops, msg: askOps ? 'זה מספר הסימנים של מספרים שליליים. השאלה שואלת על פעולות החיסור: מינוס שבא בין שני מספרים.' : 'זה מספר פעולות החיסור. השאלה שואלת על הסימנים: מינוס בתחילת התרגיל, או מיד אחרי פתיחת סוגריים.' }, { v: roles.length, msg: 'זה מספר כל המינוסים בתרגיל. השאלה שואלת רק על חלק מהם.' }],
      hints: ['מינוס שבא בין שני מספרים הוא פעולת חיסור.', 'מינוס בתחילת התרגיל, או מיד אחרי סוגר פותח, הוא סימן של מספר שלילי.'],
      solution: [{ t: `בתרגיל $${e}$:` }, { t: `פעולות חיסור (מינוס בין שני מספרים): $${ops}$. סימנים של מספרים שליליים (מינוס בתחילת התרגיל או בתוך סוגריים): $${signs}$.` }],
    });
  }
  if (t === 'temp') {
    const l = rnd(2, 15), h = rnd(2, 20);
    return q({
      prompt: `בלילה המדחום הראה $-${l}$ מעלות, ובצהריים $${h}$ מעלות. בכמה מעלות התחמם?`,
      label: 'התחמם ב־', labelDir: 'rtl', suffix: 'מעלות', answer: Q.of(h + l), check: { expr: `${h} - (-${l})` },
      known: [{ v: h - l, msg: 'בין שתי הטמפרטורות נמצא האפס. כמה מעלות עולים עד האפס, וכמה עוד אחריו?' }, { v: l - h, msg: 'בין שתי הטמפרטורות נמצא האפס. כמה מעלות עולים עד האפס, וכמה עוד אחריו?' }],
      hints: ['ההפרש בין שתי טמפרטורות: הגבוהה פחות הנמוכה.', `כלומר מחשבים:\n$${h} - (-${l})$`, `לחסר מספר שלילי זה כמו לחבר:\n$${h} + ${l}$`],
      solution: [...(canDraw(-l, h) ? [{ svg: lineFor([-l, h], { arrows: [{ from: -l, to: h, label: String(h + l) }], points: [{ v: -l, tag: SV(-l) }, { v: h, tag: SV(h), cls: 'alt' }] }) }] : []), { t: 'מחשבים את ההפרש, הגבוהה פחות הנמוכה:' }, { m: `${h} - (-${l}) = ${h} + ${l} = ${h + l}` }, { t: `מ־$-${l}$ עד $0$ יש $${l}$ מעלות, ומ־$0$ עד $${h}$ עוד $${h}$: ביחד $${h + l}$.` }],
    });
  }
  if (t === 'height') {
    const a = rnd(1, 12) * 10, h = rnd(2, 60) * 10;
    return q({
      prompt: `פני הים הם $0$. נקודה א׳ נמצאת $${a}$ מטר מתחת לפני הים (בגובה $-${a}$), ונקודה ב׳ נמצאת בגובה $${h}$ מטר. בכמה מטרים נקודה ב׳ גבוהה יותר?`,
      label: 'גבוהה יותר ב־', labelDir: 'rtl', suffix: 'מטר', answer: Q.of(h + a), check: { expr: `${h} - (-${a})` },
      known: [{ v: h - a, msg: 'הנקודות נמצאות משני הצדדים של פני הים. כמה מטרים יש מנקודה א׳ עד פני הים, וכמה עוד מעליהם?' }, { v: a - h, msg: 'הנקודות נמצאות משני הצדדים של פני הים. כמה מטרים יש מנקודה א׳ עד פני הים, וכמה עוד מעליהם?' }],
      hints: ['ההפרש בין שני גבהים: הגבוה פחות הנמוך.', `כלומר מחשבים:\n$${h} - (-${a})$`, `לחסר מספר שלילי זה כמו לחבר:\n$${h} + ${a}$`],
      solution: [{ t: 'מחשבים את ההפרש, הגבוה פחות הנמוך:' }, { m: `${h} - (-${a}) = ${h} + ${a} = ${h + a}` }, { t: `מ־$-${a}$ עד פני הים יש $${a}$ מטר, ומשם עוד $${h}$ מטר: ביחד $${h + a}$ מטר.` }],
    });
  }
  // chain: שלושה מספרים
  const a = rnd(2, 20), b = rnd(2, 20), c = rnd(2, 20), form = rnd(0, 1);
  const e = form ? `${a} - (-${b}) - ${c}` : `-${a} - (-${b}) + ${c}`, mid = form ? a + b : -a + b, r = form ? a + b - c : -a + b + c;
  const now = form ? `${a} + ${b} - ${c}` : `-${a} + ${b} + ${c}`;
  return calc(e, r, {
    known: [{ v: r - 2 * b, msg: `לחסר ${tx(`-${b}`)} זה כמו לחבר ${b}. בדקו שוב את ההתחלה.` }, { v: form ? r + 2 * c : r - 2 * c, msg: `בדקו שוב את הסימן שלפני ${c}.` }],
    hints: ['קודם הופכים את החיסור של המספר השלילי לחיבור.', `עכשיו התרגיל הוא:\n$${now}$`, 'מחשבים אותו משמאל לימין.'],
    solution: [{ t: 'החיסור של המספר השלילי הופך לחיבור:' }, { m: `${e} = ${now}` }, { t: 'ומחשבים משמאל לימין:' }, { m: `${now} = ${mid} ${form ? '-' : '+'} ${c} = ${r}` }],
  });
}

/* ======================================================================
   שלב 9 · כפל וחילוק: כללי הסימנים   (סרטון: ‎(−2)·(−2) = 4,  (−4)·3 = −12,  9 : (−3) = −3)
   ====================================================================== */
function signHints(x, y, opSym, A, B, R) {
  const same = (x < 0) === (y < 0), word = opSym === '*' ? 'כופלים' : 'מחלקים';
  return [`קודם ${word} בלי הסימנים:\n$${A} ${opSym} ${B} = ${R}$`, `ועכשיו הסימן: ${SIGN_RULE}`, `כאן הסימנים ${same ? 'שווים' : 'שונים'}, ולכן התשובה ${same ? 'חיובית' : 'שלילית'}.`];
}
const signKnown = (x, y, ans) => flip(ans, (x < 0) === (y < 0) ? 'לשני המספרים יש אותו סימן, ולכן התשובה חיובית.' : 'לשני המספרים יש סימנים שונים, ולכן התשובה שלילית.');
function mulSign(level, ctx = {}) {
  const t = kind(ctx, 'mul', level === 1 ? ['mul', 'mul', 'signQ'] : level === 2 ? ['div', 'mul', 'repeat', 'div'] : ['missing', 'zero', 'div', 'mul']);
  const M = level === 1 ? 9 : level === 2 ? 12 : 15;
  const signs = () => pick([[-1, 1], [1, -1], [-1, -1]]);
  if (t === 'mul') {
    const A = rnd(2, M), B = rnd(2, M), [s1, s2] = signs(), x = s1 * A, y = s2 * B, r = x * y;
    const rep = x < 0 && y > 0 && B <= 4 ? [{ ok: `כמו בסרטון: $${P(x)} * ${B}$ זה $${x}$, ${B === 2 ? 'פעמיים' : `$${B}$ פעמים`}. לכן התשובה שלילית.` }] : [];
    return calc(`${P(x)} * ${P(y)}`, r, {
      known: [signKnown(x, y, r), { v: x + y, msg: 'חיברתם. כאן כופלים.' }],
      hints: signHints(x, y, '*', A, B, A * B),
      solution: [{ t: 'בלי הסימנים:' }, { m: `${A} * ${B} = ${A * B}` }, { t: `הסימנים ${(x < 0) === (y < 0) ? 'שווים, ולכן התשובה חיובית' : 'שונים, ולכן התשובה שלילית'}:` }, { m: `${P(x)} * ${P(y)} = ${r}` }, ...rep],
    });
  }
  if (t === 'div') {
    const Qt = rnd(2, M), D = rnd(2, level === 3 ? 12 : 9), [s1, s2] = signs(), x = s1 * Qt * D, y = s2 * D, r = x / y;
    return calc(`${P(x)} : ${P(y)}`, r, {
      known: [signKnown(x, y, r)],
      hints: signHints(x, y, ':', Qt * D, D, Qt),
      solution: [{ t: 'בלי הסימנים:' }, { m: `${Qt * D} : ${D} = ${Qt}` }, { t: `הסימנים ${(x < 0) === (y < 0) ? 'שווים, ולכן התשובה חיובית' : 'שונים, ולכן התשובה שלילית'}:` }, { m: `${P(x)} : ${P(y)} = ${r}` }, { ok: 'בחילוק יש אותם כללים כמו בכפל.' }],
    });
  }
  if (t === 'signQ') {
    const A = rnd(11, 49), B = rnd(11, 49), [s1, s2] = signs(), x = s1 * A, y = s2 * B, same = s1 === s2;
    const e = Math.random() < 0.7 ? `${P(x)} * ${P(y)}` : `${P(x * B)} : ${P(y)}`;
    const { choices, correct } = choose(same ? 'התשובה חיובית' : 'התשובה שלילית', ['התשובה חיובית', 'התשובה שלילית', 'התשובה היא אפס'], 3);
    return q({
      kind: 'choice', choices, correct,
      prompt: `בלי לחשב: מה הסימן של התשובה?\n$${e}$`,
      hints: [SIGN_RULE, `האם לשני המספרים יש אותו סימן?`],
      solution: [{ t: `לשני המספרים יש סימנים ${same ? 'שווים' : 'שונים'}, ולכן התשובה ${same ? 'חיובית' : 'שלילית'}.` }],
    });
  }
  if (t === 'repeat') {
    const a = rnd(2, 9), b = rnd(2, 4), x = -a;
    const { choices, correct } = choose(Array(b).fill(P(x)).join(' + '), [Array(b).fill(a).join(' + '), Array(b).fill(P(x)).join(' - '), Array(b).fill(P(x)).join(' * ')]);
    return q({
      kind: 'choice', choiceMath: true, choices, correct,
      prompt: `איזה תרגיל שווה ל־$${P(x)} * ${b}$?`,
      hints: [`כפל הוא חיבור חוזר. למשל, $5 * ${b}$ זה $5$ ועוד $5$, עד שיש $${b}$ פעמים $5$.`, `$${P(x)} * ${b}$ זה $${x}$, ${b === 2 ? 'פעמיים' : `$${b}$ פעמים`}. איזה תרגיל מתאים לזה?`],
      solution: [{ t: `$${P(x)} * ${b}$ הוא $${x}$, ${b === 2 ? 'פעמיים' : `$${b}$ פעמים`}:` }, { m: `${P(x)} * ${b} = ${Array(b).fill(P(x)).join(' + ')}` }, { ok: 'חיבור של מספרים שליליים נותן מספר שלילי, וזה מתאים לכלל: סימנים שונים, תשובה שלילית.' }],
    });
  }
  if (t === 'missing') {
    const A = rnd(2, 12), B = rnd(2, 12), [s1, s2] = signs(), x = s1 * A, y = s2 * B, z = x * y, divForm = Math.random() < 0.4;
    if (divForm) {
      return q({
        prompt: `איזה מספר חסר?\n$? : ${P(x)} = ${y}$`, word: 'המספר החסר:', answer: Q.of(z), check: { expr: `${z} / ${P(x)}`, equals: y }, known: [flip(z, `בדקו: כשמחלקים את המספר שכתבתם ב־${tx(String(x))}, האם יוצא ${tx(String(y))}?`)],
        hints: [`בלי הסימנים: איזה מספר חלקי $${A}$ נותן $${B}$?\n$${A} * ${B} = ${A * B}$`, `ועכשיו הסימן: ${SIGN_RULE}`],
        solution: [{ t: `המספר החסר הוא $${P(x)} * ${P(y)}$:` }, { m: `${P(x)} * ${P(y)} = ${z}` }, { t: 'בדיקה:' }, { m: `${P(z)} : ${P(x)} = ${y}` }],
      });
    }
    return q({
      prompt: `איזה מספר חסר?\n$${P(x)} * ? = ${z}$`, word: 'המספר החסר:', answer: Q.of(y), check: { expr: `${P(x)} * ${P(y)}`, equals: z }, known: [flip(y, `בדקו: כשכופלים את ${tx(String(x))} במספר שכתבתם, האם יוצא ${tx(String(z))}?`)],
      hints: [`בלי הסימנים: $${A}$ כפול כמה נותן $${A * B}$?`, `ועכשיו הסימן: ${SIGN_RULE} איזה סימן צריך כדי לקבל $${z}$?`],
      solution: [{ t: 'בלי הסימנים:' }, { m: `${A} * ${B} = ${A * B}` }, { t: `התוצאה $${z}$ ${z > 0 ? 'חיובית, ולכן לשני המספרים יש אותו סימן' : 'שלילית, ולכן לשני המספרים יש סימנים שונים'}. $${x}$ הוא מספר ${x > 0 ? 'חיובי' : 'שלילי'}, ולכן ${z > 0 ? 'גם ' : ''}המספר החסר ${y > 0 ? 'חיובי' : 'שלילי'}:` }, { m: `${P(x)} * ${P(y)} = ${z}` }],
    });
  }
  // zero
  const a = rnd(2, 30), x = -a, form = rnd(0, 2);
  const e = form === 0 ? `0 * ${P(x)}` : form === 1 ? `${P(x)} * 0` : `0 : ${P(x)}`;
  return calc(e, 0, {
    known: [{ v: x, msg: form === 2 ? 'מחלקים כאן את אפס. אם אין מה לחלק, כמה מקבלים?' : 'כשכופלים באפס, התוצאה היא תמיד אפס.' }, { v: a, msg: form === 2 ? 'מחלקים כאן את אפס. אם אין מה לחלק, כמה מקבלים?' : 'כשכופלים באפס, התוצאה היא תמיד אפס.' }],
    hints: ['$0$ הוא לא חיובי ולא שלילי.', form === 2 ? '$0$ חלקי כל מספר (שאינו $0$) הוא $0$.' : '$0$ כפול כל מספר הוא $0$, גם כשהמספר שלילי.'],
    solution: [{ m: `${e} = 0` }, { t: form === 2 ? 'אם מחלקים $0$ לכמה חלקים שרוצים, כל חלק הוא $0$.' : 'אפס כפול כל דבר הוא עדיין אפס.' }],
  });
}

/* ======================================================================
   שלב 10 · כפל וחילוק של כמה מספרים   (סרטון: ‎(−7·3) : (−1) = 21,  (−2)·(−7)·(−1) = −14,  0 : (−5) = 0)
   ====================================================================== */
function prodSteps(fs) {
  const lines = []; let acc = fs[0];
  for (let k = 1; k < fs.length; k++) {
    const rest = fs.slice(k + 1).map(P);
    lines.push({ m: [P(acc) + ' * ' + P(fs[k]), ...rest].join(' * ') + ' = ' + (rest.length ? [P(acc * fs[k]), ...rest].join(' * ') : String(acc * fs[k])) });
    acc *= fs[k];
  }
  return { lines, value: acc };
}
function mulMulti(level, ctx = {}) {
  const t = kind(ctx, 'multi', level === 1 ? ['three', 'count', 'three'] : level === 2 ? ['frac', 'three', 'zeroDiv', 'count'] : ['four', 'lr', 'frac', 'zeroDiv']);
  const COUNT = 'את הסימן אפשר לדעת גם בספירה של המינוסים: אם יש מספר זוגי של מינוסים (2 או 4) התשובה חיובית, ואם יש מספר אי־זוגי (1 או 3) היא שלילית.';
  if (t === 'three' || t === 'four') {
    const n = t === 'three' ? 3 : 4, M = level === 1 ? 5 : level === 2 ? 7 : 4;
    let fs; do fs = Array.from({ length: n }, () => rndSign(1, M)); while (!fs.some(v => v < 0) || fs.filter(v => abs(v) === 1).length > 1);
    const { lines, value } = prodSteps(fs), negs = fs.filter(v => v < 0).length;
    return calc(fs.map(P).join(' * '), value, {
      known: [flip(value, `ספרו את המספרים השליליים: יש כאן ${NEGS(negs)}, ולכן התשובה ${negs % 2 ? 'שלילית' : 'חיובית'}.`)],
      hints: ['כופלים בזוגות, משמאל לימין.', `קודם שני המספרים הראשונים:\n$${P(fs[0])} * ${P(fs[1])} = ${fs[0] * fs[1]}$`, COUNT],
      solution: [{ t: 'כופלים בזוגות, משמאל לימין:' }, ...lines, { ok: `בדיקה בספירה: יש כאן ${NEGS(negs)}, מספר ${negs % 2 ? 'אי־זוגי' : 'זוגי'}, ולכן התשובה ${negs % 2 ? 'שלילית' : 'חיובית'}.` }],
    });
  }
  if (t === 'count') {
    const zero = level === 2 && Math.random() < 0.2;
    let fs; do fs = Array.from({ length: 4 }, () => rndSign(11, 59)); while (!fs.some(v => v < 0));
    if (zero) fs[rnd(0, 3)] = 0;
    const negs = fs.filter(v => v < 0).length, ans = zero ? 'התשובה היא אפס' : negs % 2 ? 'התשובה שלילית' : 'התשובה חיובית';
    const { choices, correct } = choose(ans, ['התשובה חיובית', 'התשובה שלילית', 'התשובה היא אפס'], 3);
    return q({
      kind: 'choice', choices, correct,
      prompt: `בלי לחשב: מה הסימן של התשובה?\n$${fs.map(P).join(' * ')}$`,
      hints: zero ? ['שימו לב לכל המספרים בתרגיל.', '$0$ כפול כל מספר הוא $0$.'] : ['כל שני מינוסים מבטלים זה את זה.', COUNT],
      solution: [{ t: zero ? 'אחד המספרים הוא $0$, ולכן כל המכפלה היא $0$.' : `יש כאן ${NEGS(negs)}. ${negs % 2 ? 'מספר אי־זוגי של מינוסים: אחד נשאר בלי זוג, והתשובה שלילית.' : 'מספר זוגי של מינוסים: כולם מתבטלים בזוגות, והתשובה חיובית.'}` }],
    });
  }
  if (t === 'frac') {
    const top = level === 3 && Math.random() < 0.5;
    if (top) { // מספר אחד במונה, מכפלה במכנה
      const a = rndSign(2, 6), b = rndSign(2, 5), r = rndSign(2, 6), n = a * b * r;
      const e = `{${n}/${P(a)} * ${P(b)}}`;
      return calc(e, r, {
        known: [signKnown(n, a * b, r)],
        hints: ['קו השבר הוא חילוק. קודם מחשבים את המכנה, כלומר את מה שמתחת לקו.', `המכנה:\n$${P(a)} * ${P(b)} = ${a * b}$`, `ועכשיו מחלקים:\n$${P(n)} : ${P(a * b)}$`],
        solution: [{ t: 'קו השבר הוא חילוק. קודם המכנה:' }, { m: `${P(a)} * ${P(b)} = ${a * b}` }, { t: 'ועכשיו מחלקים:' }, { m: `${P(n)} : ${P(a * b)} = ${r}` }],
      });
    }
    let a, b, c; do { a = rndSign(2, 9); b = rndSign(2, 6); c = pick([-1, -2, -3, 2, 3, -4, 4]); } while ((a * b) % c !== 0);
    const n = a * b, r = n / c, e = `{${P(a)} * ${P(b)}/${c}}`;
    return calc(e, r, {
      known: [signKnown(n, c, r)],
      hints: ['קו השבר הוא חילוק. קודם מחשבים את המונה, כלומר את מה שמעל הקו.', `המונה:\n$${P(a)} * ${P(b)} = ${n}$`, `ועכשיו מחלקים:\n$${P(n)} : ${P(c)}$`],
      solution: [{ t: 'קו השבר הוא חילוק. קודם המונה:' }, { m: `${P(a)} * ${P(b)} = ${n}` }, { t: 'ועכשיו מחלקים:' }, { m: `${P(n)} : ${P(c)} = ${r}` }],
    });
  }
  if (t === 'zeroDiv') {
    const a = rnd(2, 30), byZero = Math.random() < 0.5, x = -a;
    const e = byZero ? `${P(x)} : 0` : `0 : ${P(x)}`;
    const NO = 'אין תשובה: אי אפשר לחלק ב־$0$';
    const { choices, correct } = choose(byZero ? NO : '$0$', [byZero ? '$0$' : NO, `$${x}$`, `$${a}$`]);
    return q({
      kind: 'choice', choices, correct,
      prompt: `כמה זה $${e}$?`,
      hints: byZero ? ['בדקו במה מחלקים.', 'לחלק ב־$0$ אי אפשר. אין לזה תשובה (זה "לא מוגדר").'] : ['בדקו מה מחלקים.', '$0$ חלקי כל מספר (שאינו $0$) הוא $0$.'],
      solution: byZero ? [{ t: `מחלקים ב־$0$, ואת זה אי אפשר לעשות: לתרגיל $${e}$ אין תשובה.` }] : [{ t: '$0$ חלקי כל מספר שאינו $0$ הוא $0$:' }, { m: `${e} = 0` }],
    });
  }
  // lr: חילוק וכפל משמאל לימין
  const b = rndSign(2, 6), qv = rndSign(2, 7), c = rndSign(2, 5), a = b * qv, r = qv * c;
  return calc(`${P(a)} : ${P(b)} * ${P(c)}`, r, {
    known: [{ v: new Q(a, b * c), msg: 'כשיש כפל וחילוק מחשבים משמאל לימין. קודם החילוק, ואחר כך הכפל.' }, flip(r, `קודם ${tx(`${P(a)} : ${P(b)}`)}, ואחר כך כופלים. בדקו את הסימן בכל אחד מהשלבים.`)],
    hints: ['כפל וחילוק מחשבים לפי הסדר, משמאל לימין.', `קודם החילוק:\n$${P(a)} : ${P(b)} = ${qv}$`, `ואחר כך הכפל:\n$${P(qv)} * ${P(c)}$`],
    solution: [{ t: 'משמאל לימין: קודם החילוק, ואחר כך הכפל.' }, { m: `${P(a)} : ${P(b)} * ${P(c)} = ${P(qv)} * ${P(c)} = ${r}` }],
  });
}

/* ======================================================================
   שלב 11 · סדר פעולות החשבון   (סרטון: ‎−1 · [−7 + 2 · (3 + 2)] − 5² = −28)
   ====================================================================== */
const ORDER = 'סדר הפעולות: קודם סוגריים, אחר כך כפל וחילוק (משמאל לימין), ובסוף חיבור וחיסור (משמאל לימין).';
// כל תבנית מחזירה את התרגיל, מה מחשבים קודם, שורות הפתרון ([מה מחשבים, התרגיל]), התשובה, וטעויות נפוצות
const RES = v => ['התוצאה', `${v}`];
const SUB = (a, v) => (v < 0 ? [['ואז החיסור', `«${a} - ${P(v)}»`], ['החיסור הופך לחיבור', `«${a} + ${-v}»`]] : [['ואז החיסור', `«${a} - ${v}»`]]);
const mulFirst = (e, op) => `הכפל בא לפני ${op}. קודם מחשבים את ${tx(e)}.`;
const minusMsg = v => `התוצאה כאן היא ${tx(String(v))}, מספר שלילי. כשמחסרים מספר שלילי, זה כמו לחבר.`;
const TEMPLATES = {
  addMul() {
    const a = rndSign(1, 12), b = rndSign(2, 6), c = rndSign(2, 6), bc = b * c, m = `${P(b)} * ${P(c)}`;
    return { e: `${a} + ${m}`, first: `${m} = ${bc}`, rows: [['קודם הכפל', `${a} + «${m}»`], ['ואז החיבור', `«${a} + ${P(bc)}»`]], ans: a + bc,
      known: [{ v: (a + b) * c, msg: mulFirst(m, 'החיבור') }, { v: a - bc, msg: `בדקו את הסימן של ${tx(m)}.` }] };
  },
  subMul() {
    const a = rndSign(1, 12), b = rndSign(2, 6), c = rndSign(2, 6), bc = b * c, m = `${P(b)} * ${P(c)}`;
    return { e: `${a} - ${m}`, first: `${m} = ${bc}`, rows: [['קודם הכפל', `${a} - «${m}»`], ...SUB(a, bc)], ans: a - bc,
      known: [{ v: (a - b) * c, msg: mulFirst(m, 'החיסור') }, { v: a + bc, msg: bc < 0 ? minusMsg(bc) : `התוצאה של הכפל היא ${bc}, ואותה מחסרים.` }] };
  },
  parenMul() {
    const a = rndSign(1, 9), b = rndSign(1, 9), c = rndSign(2, 6), s = a + b, m = `${a} + ${P(b)}`;
    return { e: `(${m}) * ${P(c)}`, first: `${m} = ${s}`, rows: [['קודם הסוגריים', `«(${m})» * ${P(c)}`], ['ואז הכפל', `«${P(s)} * ${P(c)}»`]], ans: s * c,
      known: [{ v: a + b * c, msg: 'שימו לב לסוגריים. קודם מחשבים את מה שבתוכם.' }, ...(s ? [signKnown(s, c, s * c)] : [])] };
  },
  divAdd() {
    const a = rndSign(1, 15), c = rndSign(2, 6), qv = rndSign(2, 6), b = c * qv, m = `${P(b)} : ${P(c)}`;
    return { e: `${a} + ${m}`, first: `${m} = ${qv}`, rows: [['קודם החילוק', `${a} + «${m}»`], ['ואז החיבור', `«${a} + ${P(qv)}»`]], ans: a + qv,
      known: [{ v: new Q(a + b, c), msg: `החילוק בא לפני החיבור. קודם מחשבים את ${tx(m)}.` }, { v: a - qv, msg: `בדקו את הסימן של ${tx(m)}.` }] };
  },
  twoProducts() {
    const a = rndSign(2, 6), b = rndSign(2, 6), c = rndSign(2, 6), d = rndSign(2, 6), m = `${P(a)} * ${P(b)}`, k = `${P(c)} * ${P(d)}`;
    return { e: `${m} + ${k}`, first: `${m} = ${a * b}`, rows: [['קודם הכפל הראשון', `«${m}» + ${k}`], ['אחר כך הכפל השני', `${a * b} + «${k}»`], ['ובסוף החיבור', `«${a * b} + ${P(c * d)}»`]], ans: a * b + c * d,
      known: [{ v: a * b - c * d, msg: `בדקו את הסימן של ${tx(k)}.` }, { v: c * d - a * b, msg: `בדקו את הסימן של ${tx(m)}.` }, { v: -a * b - c * d, msg: `בדקו את הסימנים בשני תרגילי הכפל. ${SIGN_RULE}` }] };
  },
  video() {
    const k = pick([-1, -2, 2, 3, -3]), a = -rnd(2, 9), b = rnd(2, 4), c = rnd(1, 5), d = rnd(1, 5), e2 = rnd(5, 30);
    const s = c + d, bs = b * s, inner = a + bs, kv = k * inner;
    return { e: `${P(k)} * [${a} + ${b} * (${c} + ${d})] - ${e2}`, first: `${c} + ${d} = ${s}`, ans: kv - e2,
      rows: [['קודם הסוגריים הפנימיים', `${P(k)} * [${a} + ${b} * «(${c} + ${d})»] - ${e2}`], ['אחר כך הכפל שבסוגריים', `${P(k)} * [${a} + «${b} * ${s}»] - ${e2}`], ['ואז החיבור שבסוגריים', `${P(k)} * «[${a} + ${bs}]» - ${e2}`], ['אחר כך הכפל', `«${P(k)} * ${P(inner)}» - ${e2}`], ['ובסוף החיסור', `«${kv} - ${e2}»`]],
      known: [{ v: k * (a + b) * s - e2, msg: `גם בתוך הסוגריים המרובעים הכפל בא לפני החיבור. קודם ${tx(`${b} * ${s}`)}, ורק אחר כך מחברים.` }, { v: -kv - e2, msg: `בדקו את הסימן של ${tx(`${P(k)} * ${P(inner)}`)}.` }, { v: kv + e2, msg: `בסוף מחסרים ${e2}, ולא מחברים.` }] };
  },
  subParen() {
    const a = rndSign(1, 20), b = rnd(2, 5), c = rnd(1, 9), d = c + rnd(1, 8), cd = c - d, bcd = b * cd, m = `${b} * ${P(cd)}`;
    return { e: `${a} - ${b} * (${c} - ${d})`, first: `${c} - ${d} = ${cd}`, rows: [['קודם הסוגריים', `${a} - ${b} * «(${c} - ${d})»`], ['אחר כך הכפל', `${a} - «${m}»`], ...SUB(a, bcd)], ans: a - bcd,
      known: [{ v: (a - b) * cd, msg: mulFirst(m, 'החיסור') }, { v: a + bcd, msg: minusMsg(bcd) }, { v: a - b * c - d, msg: 'שימו לב לסוגריים. קודם מחשבים את כל מה שבתוכם.' }] };
  },
  mixDiv() {
    const a = rndSign(2, 6), b = rndSign(2, 6), d = rndSign(2, 5), qv = rndSign(2, 6), c = d * qv, ab = a * b, m = `${P(a)} * ${P(b)}`, k = `${P(c)} : ${P(d)}`;
    return { e: `${m} - ${k}`, first: `${m} = ${ab}`, rows: [['קודם הכפל', `«${m}» - ${k}`], ['אחר כך החילוק', `${ab} - «${k}»`], ...SUB(ab, qv)], ans: ab - qv,
      known: [{ v: ab + qv, msg: qv < 0 ? minusMsg(qv) : `התוצאה של החילוק היא ${qv}, ואותה מחסרים.` }, { v: -ab - qv, msg: `בדקו את הסימן של ${tx(m)}.` }] };
  },
};
function order(level, ctx = {}) {
  const t = kind(ctx, 'order', level === 1 ? ['addMul', 'parenMul', 'first', 'addMul'] : level === 2 ? ['subMul', 'divAdd', 'twoProducts', 'parenMul'] : ['video', 'subParen', 'mixDiv', 'subMul']);
  if (t === 'first') {
    const paren = Math.random() < 0.5, a = rndSign(1, 9), b = rndSign(2, 6), c = -rnd(2, 6);
    const e = paren ? `(${a} + ${P(b)}) * ${P(c)}` : `${a} + ${P(b)} * ${P(c)}`;
    const right = paren ? `את מה שבסוגריים: $${a} + ${P(b)}$` : `את הכפל: $${P(b)} * ${P(c)}$`;
    const wrong = paren ? `את הכפל: $${P(b)} * ${P(c)}$` : `את החיבור: $${a} + ${P(b)}$`;
    const { choices, correct } = choose(right, [wrong], 2);
    const v = paren ? (a + b) * c : a + b * c;
    return q({
      kind: 'choice', choices, correct,
      prompt: `מה מחשבים קודם בתרגיל $${e}$?`,
      hints: [ORDER, paren ? `בתוך הסוגריים $(${a} + ${P(b)})$ יש פעולה.` : 'הסוגריים כאן רק עוטפים מספר שלילי, ואין בתוכם פעולה. מה קודם: כפל או חיבור?'],
      solution: [{ t: paren ? 'סוגריים שיש בתוכם פעולה באים לפני הכול:' : 'הכפל בא לפני החיבור:' }, { svg: stepsTable(paren ? [['קודם הסוגריים', `«(${a} + ${P(b)})» * ${P(c)}`], ['ואז הכפל', `«${P(a + b)} * ${P(c)}»`], RES(v)] : [['קודם הכפל', `${a} + «${P(b)} * ${P(c)}»`], ['ואז החיבור', `«${a} + ${P(b * c)}»`], RES(v)]) }],
    });
  }
  let T; do T = TEMPLATES[t](); while (!(T.e + T.rows.map(x => x[1]).join(' ') + T.ans).includes('-'));
  return calc(T.e, T.ans, {
    known: T.known,
    hints: [ORDER, `קודם מחשבים:\n$${T.first}$`, ...(T.rows.length > 2 ? [`השורה הבאה היא:\n$${T.rows[1][1].replace(/[«»]/g, '')}$`] : [])],
    solution: [{ t: 'בכל שורה מחשבים רק פעולה אחת:' }, { svg: stepsTable([...T.rows, RES(T.ans)]) }, { m: `${T.e} = ${T.ans}` }],
  });
}

/* ======================================================================
   הסברים כתובים, מתחת לסרטונים
   ====================================================================== */
const INTRO_LESSON = [
  { h: 'יורדים מתחת לאפס' },
  { t: 'בערב היו $3$ מעלות, ובלילה הטמפרטורה ירדה ב־$4$ מעלות. כשהטמפרטורה יורדת, זזים שמאלה על ציר המספרים:' },
  { svg: numberLine({ min: -5, max: 5, arrows: [hop(3, -4)], points: [{ v: 3, tag: 'בערב', cls: 'alt' }, { v: -1, tag: 'בלילה' }] }) },
  { m: '3 - 4 = -1' },
  { t: 'אחרי $3$ צעדים מגיעים ל־$0$, ואחרי עוד צעד אחד מגיעים ל־$-1$. כלומר, בלילה הייתה מעלה אחת מתחת לאפס.' },
  { h: 'חוב הוא מספר שלילי' },
  { t: 'בחשבון הבנק היו $10$ ₪, ושילמו מהחשבון $30$ ₪. חסרים $20$ ₪, ואת הסכום הזה צריך להחזיר לבנק. לכן כתוב בחשבון $-20$:' },
  { m: '10 - 30 = -20' },
];
const COMPARE_LESSON = [
  { t: 'ככל שזזים שמאלה על ציר המספרים, המספרים נעשים קטנים יותר. $-5$ נמצא שמאלה מ־$-2$, ולכן הוא קטן יותר:' },
  { svg: numberLine({ min: -7, max: 4, points: [{ v: -5, tag: SV(-5) }, { v: -2, tag: SV(-2), cls: 'alt' }] }) },
  { m: '-5 < -2' },
  { t: 'הצד הפתוח של הסימן פונה אל המספר הגדול יותר.' },
  { h: 'שימו לב' },
  { t: 'בלי המינוס, $5$ גדול מ־$2$. עם המינוס זה הפוך: $-5$ קטן מ־$-2$. כך גם בטמפרטורה: כשיש $-5$ מעלות קר יותר מאשר כשיש $-2$ מעלות.' },
  { h: 'מסדרים כמה מספרים' },
  { t: 'קודם כותבים את המספרים השליליים, והראשון הוא זה שהכי רחוק מ־$0$. אחריהם $0$, ובסוף המספרים החיוביים:' },
  { m: '-30,\u2003-7,\u20030,\u20034,\u200325' },
];
const OPP_LESSON = [
  { t: 'מה צריך להוסיף ל־$5$ כדי להגיע ל־$0$? צריך לזוז $5$ צעדים שמאלה, כלומר להוסיף $-5$:' },
  { svg: numberLine({ min: -7, max: 7, arrows: [hop(5, -5)], points: [{ v: 5 }, { v: -5, cls: 'alt' }] }) },
  { m: '5 + (-5) = 0' },
  { t: '$5$ ו־$-5$ נמצאים באותו מרחק מ־$0$, אחד מכל צד. לכן הם מספרים נגדיים.' },
  { t: 'שימו לב לסוגריים: כשמספר שלילי בא אחרי סימן של פעולה, כותבים אותו בתוך סוגריים, כדי שלא יהיו שני סימנים צמודים.' },
  { h: 'מינוס לפני סוגריים' },
  { t: 'מינוס לפני סוגריים אומר: "המספר הנגדי". המספר הנגדי ל־$-5$ הוא $5$, ולכן:' },
  { m: '-(-5) = 5' },
];
const ABS_LESSON = [
  { t: '$-5$ ו־$5$ נמצאים במרחק $5$ צעדים מ־$0$, אחד מכל צד:' },
  { svg: numberLine({ min: -7, max: 7, arrows: [{ from: 0, to: -5, label: '5' }, { from: 0, to: 5, label: '5', cls: 'alt' }], points: [{ v: -5 }, { v: 5, cls: 'alt' }] }) },
  { t: 'לכן לשניהם יש אותו ערך מוחלט:' },
  { m: '|-5| = 5' },
  { m: '|5| = 5' },
  { t: 'מרחק הוא אף פעם לא מספר שלילי, ולכן גם ערך מוחלט הוא אף פעם לא מספר שלילי.' },
  { h: 'כשיש תרגיל בין הקווים' },
  { t: 'קודם מחשבים את מה שבין הקווים, ואז בודקים מה המרחק מ־$0$:' },
  { m: '|3 - 8| = |-5| = 5' },
  { h: 'כשיש מינוס לפני הקווים' },
  { t: 'המינוס הזה נשאר גם אחרי שמחשבים את הערך המוחלט:' },
  { m: '-|-5| = -5' },
];
const ADDNEG_LESSON = [
  { t: 'כמה הם $-3 + (-4)$? מתחילים ב־$0$, זזים $3$ צעדים שמאלה, ואז עוד $4$ צעדים שמאלה:' },
  { svg: lineFor([-7], { arrows: [{ from: 0, to: -3, label: SV(-3) }, { from: -3, to: -7, label: SV(-4), level: 1, cls: 'alt' }], points: [{ v: -7 }] }) },
  { m: '-3 + (-4) = -7' },
  { h: 'בלי ציור' },
  { t: 'מחברים את המרחקים מ־$0$:' },
  { m: '3 + 4 = 7' },
  { t: 'זזנו רק שמאלה, ולכן התשובה שלילית: $-7$.' },
  { t: 'כך עושים גם עם שלושה מספרים שליליים, כמו בסרטון. מחברים את כל המרחקים, והתשובה שלילית.' },
];
const MIXED_LESSON = [
  { t: 'כמה הם $4 + (-7)$? מתחילים ב־$0$, זזים $4$ צעדים ימינה, ואז $7$ צעדים שמאלה:' },
  { svg: lineFor([4, -3], { arrows: [{ from: 0, to: 4, label: '4' }, { from: 4, to: -3, label: SV(-7), level: 1, cls: 'alt' }], points: [{ v: -3 }] }) },
  { m: '4 + (-7) = -3' },
  { h: 'בלי ציור' },
  { t: 'הולכים קודם לכיוון אחד ואז חוזרים. לכן מחסרים את המרחקים מ־$0$, הגדול פחות הקטן:' },
  { m: '7 - 4 = 3' },
  { t: '$-7$ רחוק מ־$0$ יותר מ־$4$, ולכן התשובה שלילית: $-3$.' },
  { t: 'וכשהמספר החיובי רחוק יותר מ־$0$, התשובה חיובית:' },
  { m: '-4 + 7 = 3' },
];
const SUBPOS_LESSON = [
  { t: 'כמה הם $5 - 12$? מתחילים ב־$5$. אחרי $5$ צעדים שמאלה מגיעים ל־$0$, וממשיכים:' },
  { svg: lineFor([5, -7], { arrows: [hop(5, -5), hop(0, -7, { cls: 'alt' })], points: [{ v: -7 }] }) },
  { t: 'כמה צעדים נשארו אחרי האפס?' },
  { m: '12 - 5 = 7' },
  { t: 'לכן מגיעים ל־$-7$:' },
  { m: '5 - 12 = -7' },
  { h: 'כשמתחילים ממספר שלילי' },
  { t: 'ב־$-3 - 4$ מתחילים כבר משמאל לאפס, וזזים עוד $4$ צעדים שמאלה. לכן מתרחקים מ־$0$:' },
  { m: '-3 - 4 = -7' },
];
const SUBNEG_LESSON = [
  { h: 'למה זה כמו לחבר?' },
  { t: 'מתחילים מתרגילים שכבר מכירים. בכל שורה מחסרים מספר קטן יותר ב־$1$, ולכן התשובה גדולה יותר ב־$1$:' },
  { table: { head: ['התרגיל', 'התשובה'], rows: [['$2 - 2$', '$0$'], ['$2 - 1$', '$1$'], ['$2 - 0$', '$2$'], ['$2 - (-1)$', '$3$'], ['$2 - (-2)$', '$4$'], ['$2 - (-3)$', '$5$']] } },
  { t: 'בשורה האחרונה חיסרנו $-3$, ויצא בדיוק כמו לחבר $3$:' },
  { m: '2 - (-3) = 2 + 3 = 5' },
  { t: 'כך גם עם חובות: אם מוחקים לכם חוב של $3$ ₪, יש לכם $3$ ₪ יותר.' },
  { h: 'פעולה או סימן של מספר?' },
  { t: 'בתרגיל $2 - (-3)$ יש שני מינוסים. המינוס הראשון הוא פעולת חיסור, כי הוא בא בין שני מספרים. המינוס השני הוא הסימן של המספר $-3$, כי הוא בא מיד אחרי פתיחת הסוגריים.' },
  { t: 'גם מינוס בתחילת התרגיל הוא סימן של מספר. למשל, ב־$-7 - 2$ המינוס הראשון הוא הסימן של $-7$.' },
];
const MUL_LESSON = [
  { h: 'סימנים שונים: התשובה שלילית' },
  { t: '$(-4) * 3$ זה $-4$, שלוש פעמים:' },
  { m: '-4 + (-4) + (-4) = -12' },
  { h: 'סימנים שווים: התשובה חיובית' },
  { t: 'למה גם שני מספרים שליליים נותנים תשובה חיובית? בכל שורה כופלים את $-2$ במספר קטן יותר ב־$1$, והתשובה גדולה יותר ב־$2$:' },
  { table: { head: ['התרגיל', 'התשובה'], rows: [['$(-2) * 2$', '$-4$'], ['$(-2) * 1$', '$-2$'], ['$(-2) * 0$', '$0$'], ['$(-2) * (-1)$', '$2$'], ['$(-2) * (-2)$', '$4$']] } },
  { h: 'ובחילוק?' },
  { t: 'הכללים הם אותם כללים, כי חילוק וכפל הם פעולות הפוכות. למשל:' },
  { m: '9 : (-3) = -3' },
  { t: 'ואפשר לבדוק בכפל:' },
  { m: '(-3) * (-3) = 9' },
];
const MULTI_LESSON = [
  { t: 'כופלים את שני המספרים הראשונים, ואת התוצאה כופלים במספר הבא:' },
  { m: '(-2) * (-7) * (-1) = 14 * (-1) = -14' },
  { h: 'איך יודעים את הסימן בלי לחשב?' },
  { t: 'סופרים את המינוסים. כל שני מינוסים מבטלים זה את זה. לכן כשיש $2$ או $4$ מינוסים התשובה חיובית, וכשיש מינוס אחד או $3$ מינוסים התשובה שלילית. בתרגיל שלמעלה יש $3$ מינוסים.' },
  { h: 'קו שבר הוא חילוק' },
  { t: 'קודם מחשבים את מה שמעל הקו, ואז מחלקים במה שמתחתיו:' },
  { m: '{(-7) * 3/-1} = (-21) : (-1) = 21' },
  { h: 'ומה עם אפס?' },
  { t: 'כש־$0$ מחולק במספר אחר, התוצאה היא $0$:' },
  { m: '0 : (-5) = 0' },
  { t: 'אבל לחלק ב־$0$ אי אפשר. בתרגיל $(-5) : 0$ מחפשים מספר שכפול $0$ נותן $-5$, ואין מספר כזה.' },
];
const ORDER_LESSON = [
  { t: 'כדי לא להתבלבל, מחשבים רק פעולה אחת בכל שורה:' },
  { svg: stepsTable([['קודם הסוגריים', '5 - 2 * «(3 - 7)»'], ['אחר כך הכפל', '5 - «2 * (-4)»'], ['ואז החיסור', '«5 - (-8)»'], ['החיסור הופך לחיבור', '«5 + 8»'], ['התוצאה', '13']]) },
  { h: 'סוגריים שיש בהם רק מספר' },
  { t: 'בתרגיל $4 + (-3) * 2$ הסוגריים רק עוטפים את המספר $-3$, ואין בתוכם פעולה. לכן מתחילים מהכפל:' },
  { m: '4 + (-3) * 2 = 4 + (-6) = -2' },
  { h: 'סוגריים מרובעים' },
  { t: 'הסוגריים המרובעים $[ ]$ הם סוגריים רגילים. כותבים אותם כשיש סוגריים בתוך סוגריים, כדי לראות בקלות איפה כל זוג נפתח ונסגר. מתחילים מהסוגריים הפנימיים.' },
];

/* ---------- ייצוא ---------- */
// בעברית: "צעד אחד" ולא "1 צעדים", "מעלה אחת" ולא "1 מעלות"
const ONE = [
  [/= 1\$ צעדים/g, '= 1$ צעד'], [/\$1\$ צעדים/g, 'צעד אחד'],
  [/ב־\$1\$ מעלות/g, 'במעלה אחת'], [/\$1\$ מעלות/g, 'מעלה אחת'], [/(^|[\s(])1 מעלות/g, '$1מעלה אחת'],
  [/\$1\$ קומות/g, 'קומה אחת'], [/\$1\$ ₪/g, 'שקל אחד'],
];
function fixOne(ex) {
  const f = s => (typeof s === 'string' ? ONE.reduce((t, [re, to]) => t.replace(re, to), s) : s);
  ex.prompt = f(ex.prompt); ex.label = f(ex.label);
  ex.hints = ex.hints.map(f);
  if (ex.known) ex.known = ex.known.map(k => ({ ...k, msg: f(k.msg) }));
  ex.solution = ex.solution.map(st => ({ ...st, t: f(st.t), ok: f(st.ok) }));
  if (ex.choices && !ex.choiceMath) ex.choices = ex.choices.map(f);
  return ex;
}
const RAW = { intro, compare, opposite, absval, addNeg, addMixed, subPos, subNeg, mulSign, mulMulti, order };
export const GEN = Object.fromEntries(Object.entries(RAW).map(([k, fn]) => [k, (level, ctx) => fixOne(fn(level, ctx))]));
// מבחן הסיכום: שאלה מכל שלב, ושתיים מהחיסור של מספר שלילי
export const TEST_PLAN = [['intro', 2], ['compare', 3], ['opposite', 2], ['absval', 3], ['addNeg', 2], ['addMixed', 3], ['subPos', 2], ['subNeg', 2], ['subNeg', 3], ['mulSign', 2], ['mulMulti', 2], ['order', 2]];

export const UNIT = {
  id: 'negatives-1',
  title: 'מספרים שליליים',
  grade: 'כיתה ז׳',
  blurb: 'מספרים שקטנים מאפס, למשל במדחום או בחשבון בנק: איפה הם על ציר המספרים, ואיך משווים, מחברים, מחסרים, כופלים ומחלקים אותם.',
  steps: [
    {
      title: 'מה זה מספר שלילי?', gen: 'intro',
      about: 'מספר שלילי הוא מספר קטן מאפס, ולפניו כותבים מינוס. למשל, $-3$ מעלות הן 3 מעלות מתחת לאפס, ו־$-20$ ₪ בחשבון הבנק הם חוב של 20 ₪.\nעל ישר המספרים, שנקרא גם ציר המספרים, המספרים השליליים נמצאים משמאל לאפס. בסרטון קוראים לו "סרגל המספרים".',
      video: { id: 'DqsTNvJ2F38', title: 'מבוא למספרים שלילים', dur: '9:39' },
      lesson: INTRO_LESSON,
    },
    {
      title: 'השוואה וסידור', gen: 'compare',
      about: 'מה גדול יותר, $-40$ או $-7$? מי שחייב 40 ₪ חייב יותר ממי שחייב 7 ₪, ולכן $-40$ קטן יותר. על ציר המספרים, המספר הקטן יותר נמצא שמאלה יותר.',
      video: { id: 'Sj-9Qkf68dA', title: 'מיון מספרים שלילים', dur: '2:47' },
      lesson: COMPARE_LESSON,
    },
    {
      title: 'מספרים נגדיים', gen: 'opposite',
      about: 'המספרים $5$ ו־$-5$ נמצאים באותו מרחק מאפס, אחד מימין ואחד משמאל. למספרים כאלה קוראים מספרים נגדיים, וכשמחברים אותם מקבלים 0:\n$5 + (-5) = 0$',
      video: { id: 'mzZE-PsY0wk', title: 'תכונת הניגוד של החיבור', dur: '2:59' },
      lesson: OPP_LESSON,
    },
    {
      title: 'ערך מוחלט', gen: 'absval',
      about: 'כמה צעדים יש בין המספר לאפס? גם $10$ וגם $-10$ נמצאים במרחק 10 מאפס. למרחק הזה קוראים ערך מוחלט, ומסמנים אותו בשני קווים:\n$|-10| = 10$\n$|10| = 10$',
      video: { id: '30cNv8mCaGo', title: 'ערך מוחלט של מספרים שלמים', dur: '2:22' },
      lesson: ABS_LESSON,
    },
    {
      title: 'חיבור מספרים שליליים', gen: 'addNeg',
      about: 'לחבר מספר שלילי זה לזוז שמאלה. לכן כשמחברים שני מספרים שליליים זזים שמאלה, ועוד שמאלה. אפשר לחשוב על חובות: חוב של 15 ₪ ועוד חוב של 46 ₪ הם ביחד חוב של 61 ₪:\n$-15 + (-46) = -61$',
      video: { id: 'qut8hzJQZOM', title: 'חיבור מספרים שליליים', dur: '5:41' },
      lesson: ADDNEG_LESSON,
    },
    {
      title: 'חיבור מספרים עם סימנים שונים', gen: 'addMixed',
      about: 'מספר חיובי מזיז ימינה, ומספר שלילי מזיז שמאלה. מי שמזיז רחוק יותר קובע את הסימן של התשובה. למשל, היו בחשבון 15 ₪ ושילמו ממנו 46 ₪, ולכן יש עכשיו חוב של 31 ₪:\n$15 + (-46) = -31$',
      video: { id: 'zpOdVgh31H4', title: 'חיבור מספרים שלמים בעלי סימן שונה', dur: '5:32' },
      lesson: MIXED_LESSON,
    },
    {
      title: 'חיסור: יורדים מתחת לאפס', gen: 'subPos',
      about: 'לחסר זה לזוז שמאלה. אפשר להמשיך שמאלה גם אחרי האפס, ואפשר גם להתחיל ממספר שלילי. למשל:\n$5 - 12 = -7$\n$-7 - 3 = -10$',
      video: { id: '8egUQUqJpMg', title: 'חיבור וחיסור מספרים שלילים', part: 'החלק הראשון', dur: '5:16', end: 316 },
      lesson: SUBPOS_LESSON,
    },
    {
      title: 'חיסור של מספר שלילי', gen: 'subNeg',
      about: 'מה קורה כשמוחקים חוב? יש יותר כסף. לכן לחסר מספר שלילי זה כמו לחבר:\n$2 - (-3) = 2 + 3 = 5$\nנתרגל גם לזהות איזה מינוס הוא פעולת חיסור, ואיזה מינוס הוא הסימן של מספר.',
      video: { id: '8egUQUqJpMg', title: 'חיבור וחיסור מספרים שלילים', part: 'ההמשך, מ־5:16', dur: '4:01', start: 316 },
      lesson: SUBNEG_LESSON,
    },
    {
      title: 'כפל וחילוק: כללי הסימנים', gen: 'mulSign',
      about: 'כופלים או מחלקים כרגיל, בלי המינוסים, ואז קובעים את הסימן. סימנים שווים נותנים תשובה חיובית, וסימנים שונים נותנים תשובה שלילית. למשל:\n$(-2) * (-7) = 14$\n$9 : (-3) = -3$',
      video: { id: 'caPEfOo9Urc', title: 'כפל וחילוק מספרים שלילים', dur: '8:30' },
      lesson: MUL_LESSON,
    },
    {
      title: 'כפל וחילוק של כמה מספרים', gen: 'mulMulti',
      about: 'כשיש כמה מספרים, עובדים בזוגות משמאל לימין. למשל:\n$(-2) * (-7) * (-1) = 14 * (-1) = -14$\nואל תשכחו: אי אפשר לחלק ב־0.',
      video: { id: 'IWOL7UKwCic', title: 'חלוקת מספרים חיוביים ושליליים', dur: '4:51' },
      lesson: MULTI_LESSON,
    },
    {
      title: 'סדר פעולות החשבון', gen: 'order',
      about: 'גם כשיש מספרים שליליים, הסדר הוא אותו סדר: קודם סוגריים, אחר כך כפל וחילוק, ובסוף חיבור וחיסור.\nבסרטון יש גם $5^2$, "חמש בריבוע". זה פשוט $5 * 5$, כלומר 25. בתרגול כאן אין חזקות.',
      video: { id: 'YFOvtzsg2es', title: 'סדר פעולות חשבון 1', dur: '4:36' },
      lesson: ORDER_LESSON,
    },
  ],
  practice: { n: 10, pass: 7, quick: 5 },
  test: { title: 'מבחן סיכום', n: TEST_PLAN.length, pass: 10 },
  levels: [1, 1, 2, 2, 3, 2, 3, 2, 3, 3],
};
