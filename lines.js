// lines.js · ישרים: המשוואה y = ax + b, ערכים, טבלה, נקודות וציור.
// משמש את היחידות "מערכת צירים וגרפים", "הפונקציה הקווית" ו"שתי משוואות עם שני נעלמים".
//
// ישר הוא { a, b, rev }. השיפוע a הוא מספר שלם או שבר (Q), ו־b הוא מספר שלם. rev: כותבים קודם את המספר, למשל y = 10 - 2x
import { pick, Q, Poly } from './exercises.js';
import { plane, clip } from './plane.js';
import { through } from './widgets.js';
import { abs, side, put, tx, pt, exprQ } from './helpers.js';

export const eqn = ({ a, b, rev }) => `y = ${side(a, b, rev)}`;
export const val = ({ a, b }, x) => Q.of(a).mul(x).add(b).valueOf();
export const calc = (R, x) => { const s = put(R.a, R.b, x, R.rev), v = `${val(R, x)}`; return s === v ? v : `${s} = ${v}`; }; // "3 * 2 + 1 = 7"
export const rows = (R, xs) => xs.map(x => [x, val(R, x)]);
export const lin = (a, b) => new Poly({ x: a, '': b });
export const eqnQ = o => exprQ({ label: 'y =', expr: { vars: ['x'], short: true }, ...o }); // תשובה שהיא ביטוי, אחרי "y ="
export const P = (x, y) => `$${pt(x, y)}$`;
export const list = xs => xs.map(x => `$${x}$`).join(', ').replace(/, (?=[^,]*$)/, ' ו־'); // "$1$, $2$ ו־$3$"
export const go = (dx, dy) => [dx && `$${abs(dx)}$ ${dx > 0 ? 'ימינה' : 'שמאלה'}`, dy && `$${abs(dy)}$ ${dy > 0 ? 'למעלה' : 'למטה'}`].filter(Boolean).join(' ו־'); // "$3$ ימינה ו־$5$ למעלה"
export const LET = ['A', 'B', 'C', 'D'];
export const near = (a, b) => abs(a - b) < 1e-9;

/* ---------- ציורים ---------- */
export const spot = (x, y, tag, cls) => ({ x, y, tag, cls });
export const dots = (R, xs, tag) => xs.map(x => spot(x, val(R, x), tag ? pt(x, val(R, x)) : undefined));
export const S4 = { x: [-4, 4], y: [-4, 4], small: true, cw: 22, ex: 2, ey: 2 }; // ציור קטן, לתשובות לבחירה
export const line = (R, cls, tag) => ({ m: Q.of(R.a).valueOf(), b: R.b, cls, tag }); // בשביל lines של plane
export const linePic = R => { const { n, d } = Q.of(R.a); return plane({ ...S4, lines: [line(R)], aria: `גרף: ישר שעובר דרך ${tx(pt(0, R.b))} ודרך ${tx(pt(d, n + R.b))}` }); };
// הנקודות של הישר שנמצאות על הרשת, בתוך הציור
export const gridOf = (R, V) => { const out = []; for (let x = V.x[0]; x <= V.x[1]; x++) { const y = val(R, x); if (Number.isInteger(y) && y >= V.y[0] && y <= V.y[1]) out.push([x, y]); } return out; };
// קל להבדיל בין הישרים שבציור: לכל ישר יש קצה שרחוק מכל הישרים האחרים, ושם כותבים את השם שלו
export function apart(Rs, V, gap = 0.75) {
  const ls = Rs.map(R => line(R)), far = ([x, y], { m, b }) => abs(m * x + b - y) / Math.hypot(m, 1) >= gap;
  return ls.every(l => clip({ x0: V.x[0], x1: V.x[1], y0: V.y[0], y1: V.y[1] }, l).some(p => ls.every(o => o === l || far(p, o))));
}
// ישר אקראי עם לפחות min נקודות על הרשת בתוך הציור
export function lineIn(V, as, bs, min = 3) { for (;;) { const R = { a: pick(as), b: pick(bs) }; if (gridOf(R, V).length >= min) return R; } }
// למה הישר שהילד סימן לא נכון. A: הנקודה שהוא צריך לעבור בה. בלי A: נקודת החיתוך עם ציר ה־y
export function why(R, A) {
  const m = Q.of(R.a).valueOf(), [x0, y0] = A || [0, R.b], place = A ? 'עובר דרך A' : 'חותך את ציר ה־y במקום הנכון';
  return pts => {
    const L = through(pts);
    if (L.at != null) return 'שתי הנקודות שסימנתם נמצאות זו מעל זו, ולכן הישר שלכם אנכי.';
    const on = near(L.m * x0 + L.b, y0);
    if (near(L.m, m)) return A ? 'השיפוע של הישר שלכם נכון, אבל הישר לא עובר דרך A.' : `השיפוע של הישר שלכם נכון, אבל הישר צריך לחתוך את ציר ה־y בנקודה ${tx(pt(0, R.b))}.`;
    if (on && near(L.m, -m)) return `הישר שלכם ${place}, אבל הוא ${L.m > 0 ? 'עולה במקום לרדת' : 'יורד במקום לעלות'}.`;
    return on ? `הישר שלכם ${place}, אבל השיפוע שלו לא נכון.` : null;
  };
}
