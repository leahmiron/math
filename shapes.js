// shapes.js · ציורים של זוויות, משולשים, מרובעים, ישרים ועיגולים, וגם מד־זווית ושעון. משמש את כל היחידות בגאומטריה.
// הכול מצויר במידות האמיתיות: זווית שכתוב בה 50° היא באמת זווית של 50 מעלות.
//
// הקואורדינטות כמו במערכת צירים: y גדל כלפי מעלה.  כיוון הוא מספר של מעלות: 0 ימינה, 90 למעלה, 180 שמאלה, 270 למטה.
//
// fig({ ... }) מצייר ומחזיר svg:
//   lines:  [[P, Q, { cls, tick, par }]]       קו בין שתי נקודות. cls: dash (קו עזר), on (מודגש). tick: כמה סימנים של "קטעים שווים". par: כמה חצים של "ישרים מקבילים". ends: קו קטן בכל קצה, לקו שמראה מידה (cls: dim)
//   angles: [{ v, a, b, t, cls, r, n, sq }]    זווית שהקודקוד שלה v, מהכיוון a לכיוון b, נגד כיוון השעון. t: מה כתוב בה. cls: alt, c3 (צבעים). r: הרדיוס של הקשת. n: כמה קשתות. sq: ריבוע קטן של זווית ישרה
//   names:  [[P, 'A', dir]]                    אות ליד נקודה, בצד הפנוי (או בכיוון dir)
//   caps:   [[P, 'טקסט']]                      כיתוב בעברית, והאמצע שלו ב־P
//   lens:   [[P, Q, '5 ס״מ', { cls, side }]]   אורך או שם ליד הצלע PQ, מחוץ לצורה אם יש שם מקום. אפשר גם √85, a^2, אות או מילה. cls: alt, c3. side: 1 הוא משמאל למי שהולך מ־P ל־Q, ו־‎-1 מימין לו
//   fills:  [[[P, Q, ...], cls]]               שטח צבוע.  dots: [P] נקודות (אף תווית לא עולה עליהן).  under, top: svg נוסף, מתחת לקווים או מעליהם.  view: [x0, y0, x1, y1] מה חייב להיכנס לציור
//   bend:   [P, ...]                          נקודות על קו עגול שמצויר ב־under, כדי שהתוויות לא יעלו עליו (rim)
//   inside: [[[P, Q, ...], '24 סמ״ר', cls]]    כיתוב בתוך הצורה, קרוב לאמצע שלה, במקום שאין בו קווים
// התוויות מוצאות לבד מקום פנוי. fig.clash סופר כמה מהן בכל זאת נוגעות במשהו, ו־tidy(f) מריץ את f שוב, עם מספרים אחרים, עד שהציור נקי.
import { r1, mt } from './helpers.js';

const RAD = Math.PI / 180;
export const go = ([x, y], dir, len) => [x + len * Math.cos(dir * RAD), y + len * Math.sin(dir * RAD)]; // לאן מגיעים מהנקודה, בכיוון ובמרחק האלה
export const dirTo = ([x, y], [p, q]) => (Math.atan2(q - y, p - x) / RAD + 360) % 360; // הכיוון מנקודה לנקודה
export const turn = (a, b) => (((b - a) % 360) + 360) % 360; // כמה מעלות מסתובבים מהכיוון a לכיוון b, נגד כיוון השעון
export const mid = (P, Q, t = 0.5) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
export const dist = (P, Q) => Math.hypot(P[0] - Q[0], P[1] - Q[1]);
// הזווית שבין VP ל־VQ, זו שקטנה מ־180
export const inner = (v, P, Q, o = {}) => { const a = dirTo(v, P), b = dirTo(v, Q); return turn(a, b) <= 180.001 ? { v, a, b, ...o } : { v, a: b, b: a, ...o }; };

const LW = [[/[°]/, 7.5], [/ /, 4.5], [/[A-Z]/, 12.5], [/[.,׳']/, 4.8], [/["״]/, 8.4], [/√/, 14], [/[ויןז]/, 6], [/[גנ]/, 8.2], [/[אהחטמםסעצקשת]/, 11.8], [/[א-ת]/, 10]]; // כמה מקום תופס כל תו, לפי הגופן של האתר
const wide = s => [...String(s).replace('^', '')].reduce((w, c) => w + (LW.find(q => q[0].test(c)) || [0, 10.8])[1], 0); // הרוחב של תווית, בערך
const meet = (r, s) => Math.min(r[2], s[2]) > Math.max(r[0], s[0]) && Math.min(r[3], s[3]) > Math.max(r[1], s[1]);
const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
function cuts(r, [p, q]) { // האם הקו עובר דרך המלבן
  let t0 = 0, t1 = 1;
  for (const i of [0, 1]) {
    const d = q[i] - p[i];
    if (Math.abs(d) < 1e-9) { if (p[i] < r[i] || p[i] > r[i + 2]) return false; continue; }
    const [a, b] = [(r[i] - p[i]) / d, (r[i + 2] - p[i]) / d].sort((u, v) => u - v);
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return false;
  }
  return true;
}

function cross(p, q, [a, b]) { // האם שני קטעים חותכים זה את זה
  const side = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  return side(p, q, a) * side(p, q, b) < 0 && side(a, b, p) * side(a, b, q) < 0;
}

// המרחק ממלבן של תווית אל קו. skip: נקודות של הקו שלא מתחשבים בהן
const gap = (r, [[a, b], [p, q]], skip) => { let m = Infinity; for (let i = 0; i <= 24; i++) { const x = a + ((p - a) * i) / 24, y = b + ((q - b) * i) / 24; if (!skip || !skip([x, y])) m = Math.min(m, Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]))); } return m; };
const within = ([x, y], F) => F.reduce((c, [a, b], i) => { const [p, q] = F[(i + 1) % F.length]; return (b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a ? !c : c; }, false); // האם הנקודה בתוך המצולע

// תווית שיש בה שורש (√85), חזקה (a^2), אות, מספר עם יחידה (5 ס״מ) או מילה. x, y: האמצע של התווית
function label(x, y, s, cls = '') {
  const t = String(s), root = t.match(/^√(\d+)$/), heb = /[א-ת]/.test(t), at = root ? x + 7 : x;
  const body = heb ? t : mt(t).replace(/\^(\d+)/g, '<tspan class="an-e" dy="-7">$1</tspan>');
  return `${root ? `<path class="an-rt${cls && ` ${cls}`}" d="M${r1(x - wide(t) / 2)},${r1(y)} l3,-2 l4,8.5 l4.5,-18.5 H${r1(x + wide(t) / 2 + 1)}"/>` : ''}<text class="an-t len${heb ? ' heb' : ''}${cls && ` ${cls}`}" x="${r1(at)}" y="${r1(y + 6)}" text-anchor="middle">${root ? root[1] : body}</text>`;
}

export function fig({ lines = [], angles = [], names = [], caps = [], lens = [], fills = [], bend = [], inside = [], dots = [], under = '', top = '', view, aria, scale = 1.2, cls = '' }) {
  const wedge = [], line = [], arc = [], text = [], segs = [], curve = [], busy = [], V = [Infinity, Infinity, -Infinity, -Infinity];
  const S = ([x, y]) => [x, -y], see = (x, y) => { V[0] = Math.min(V[0], x); V[1] = Math.min(V[1], y); V[2] = Math.max(V[2], x); V[3] = Math.max(V[3], y); };
  const at = P => { const [x, y] = S(P); see(x, y); return `${r1(x)},${r1(y)}`; };
  if (view) { see(view[0], -view[1]); see(view[2], -view[3]); }
  for (const P of bend) { curve.push(S(P)); see(...S(P)); }
  for (const P of dots) { const [x, y] = S(P); busy.push([x - 4.5, y - 4.5, x + 4.5, y + 4.5]); } // גם נקודה תופסת מקום
  for (const [l, c] of fills) wedge.push(`<path class="an-f${c ? ' ' + c : ''}" d="M${l.map(at).join(' L')} z"/>`);
  for (const [P, Q, o = {}] of lines) {
    const d = dirTo(P, Q);
    line.push(`<path class="an-l${o.cls ? ' ' + o.cls : ''}" d="M${at(P)} L${at(Q)}"/>`);
    segs.push([S(P), S(Q)]);
    for (let i = 0; i < (o.tick || 0); i++) { const m = go(mid(P, Q), d, (i - (o.tick - 1) / 2) * 6), a = go(m, d + 90, 7), b = go(m, d - 90, 7); line.push(`<path class="an-k" d="M${at(a)} L${at(b)}"/>`); segs.push([S(a), S(b)]); }
    if (o.ends) for (const E of [P, Q]) line.push(`<path class="an-l dim" d="M${at(go(E, d + 90, 6))} L${at(go(E, d - 90, 6))}"/>`);
    for (let i = 0; i < (o.par || 0); i++) { const m = go(mid(P, Q, o.at || 0.5), d, i * 7), a = go(m, d + 145, 11), b = go(m, d - 145, 11); line.push(`<path class="an-k" d="M${at(a)} L${at(m)} L${at(b)}"/>`); segs.push([S(a), S(b)]); }
  }
  const labels = [], arcs = [], said = [];
  for (const A of angles) {
    const from = curve.length;
    const s = turn(A.a, A.b) || 360, c = A.cls ? ' ' + A.cls : '', r = A.r || (s < 32 ? 44 : s < 58 ? 36 : 28), p = (q, d) => at(go(A.v, d, q));
    if (A.sq) {
      const q = 15, k = go(go(A.v, A.a, q), A.b, q);
      wedge.push(`<path class="an-w${c}" d="M${at(A.v)} L${p(q, A.a)} L${at(k)} L${p(q, A.b)} z"/>`);
      arc.push(`<path class="an-sq${c}" d="M${p(q, A.a)} L${at(k)} L${p(q, A.b)}"/>`);
      curve.push(S(k), S(go(A.v, A.a, q)), S(go(A.v, A.b, q)));
    } else {
      const half = A.a + s / 2, sweep = q => `A${q},${q} 0 0 0 ${p(q, half)} A${q},${q} 0 0 0 ${p(q, A.b)}`; // שתי קשתות, כדי שגם זווית גדולה מ־180 תצויר נכון
      wedge.push(`<path class="an-w${c}" d="M${at(A.v)} L${p(r, A.a)} ${sweep(r)} z"/>`);
      for (let i = 0; i < (A.n || 1); i++) arc.push(`<path class="an-arc${c}" d="M${p(r + 5 * i, A.a)} ${sweep(r + 5 * i)}"/>`);
      for (let d = 0; d <= s; d += 6) curve.push(S(go(A.v, A.a + d, r + 5 * ((A.n || 1) - 1))));
    }
    for (const [x, y] of curve.slice(from)) see(x, y);
    arcs.push({ A, r: A.sq ? 22 : r + 5 * ((A.n || 1) - 1), arc: curve.slice(from) });
    if (A.t != null) labels.push({ s, ...arcs[arcs.length - 1] });
  }
  const cost = r => 10 * segs.filter(q => cuts(grow(r, 2.5), q)).length + 10 * busy.filter(b => meet(grow(r, 2), b)).length + (curve.some(([x, y]) => x > r[0] - 1 && x < r[2] + 1 && y > r[1] - 1 && y < r[3] + 1) ? 4 : 0);
  const rect = ([x, y], w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
  const put = (list, w, h, draw, bad = () => 0) => { // המקום הראשון שלא מסתיר כלום. אם אין כזה: המקום שמסתיר הכי מעט
    let best = null;
    for (const [P, more, dir] of list) { const r = rect(S(P), w, h), k = cost(r) + bad(P, r, dir), c = k * 100 + more; if (!best || c < best[0]) best = [c, r, k]; if (best[0] < 100 && more > best[0]) break; }
    const [, r, k] = best, x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2;
    fig.clash += k;
    busy.push(r); see(r[0], r[1]); see(r[2], r[3]);
    text.push(draw(x, y));
    return r;
  };
  // מה כתוב בכל זווית: על הקו שחוצה אותה, או קצת לידו, ותמיד בתוך הזווית. bad: שאף קו לא יפריד בין המספר לזווית שלו, ושהמספר לא יהיה קרוב מדי למספר אחר או לזווית אחרת.
  // הקשת הקרובה ביותר לכל מספר היא הקשת שלו, ובהפרש ברור כשהזווית האחרת באותו צבע. קשת גדולה יותר מאותו קודקוד לא מפריעה, כשהיא נמצאת אחרי המספר
  for (const { A, s, r, arc } of labels) {
    const w = wide(A.t), h = 13, list = [], near = (q, l) => Math.min(...l.map(([x, y]) => Math.hypot(Math.max(0, q[0] - x, x - q[2]), Math.max(0, q[1] - y, y - q[3]))));
    for (let d = 0; d < 130; d += 3) for (const k of [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3]) { const m = A.a + s * (0.5 + k); list.push([go(A.v, m, r + 5 + d + Math.abs(Math.cos(m * RAD)) * w / 2 + Math.abs(Math.sin(m * RAD)) * h / 2), d + Math.abs(k) * 12, m]); }
    const bad = (P, q, m) => { const c = S(P), v = S(go(A.v, m, 4)), own = near(q, arc), after = b => dist(b.A.v, A.v) < 1 && b.r > dist(P, A.v); return segs.filter(l => cross(v, c, l)).length * 10 + (said.some(b => meet([q[0] - 10, q[1] - 6, q[2] + 10, q[3] + 6], b)) ? 4 : 0) + (arcs.some(b => b.A !== A && !after(b) && near(q, b.arc) < own + ((b.A.cls || '') === (A.cls || '') ? 5 : 0)) ? 4 : 0); };
    said.push(put(list.sort((p, q) => p[1] - q[1]), w, h, (x, y) => `<text class="an-t${A.cls ? ' ' + A.cls : ''}" x="${r1(x)}" y="${r1(y + 6)}" text-anchor="middle">${mt(A.t)}</text>`, bad));
  }
  for (const [P, s] of caps) { const w = 8.6 * [...s].length; put([[P, 0]], w, 15, (x, y) => `<text class="an-cap" x="${r1(x)}" y="${r1(y + 5)}" text-anchor="middle">${s}</text>`); }
  // אורכים ליד הצלעות: באמצע הצלע, ובצד שהצורה לא נמצאת בו
  if (lens.length) {
    const all = lines.flatMap(l => [l[0], l[1]]), O = [0, 1].map(i => all.reduce((t, P) => t + P[i], 0) / (all.length || 1)), told = [], tight = (P, q) => (told.some(b => meet([q[0] - 9, q[1] - 3, q[2] + 9, q[3] + 3], b)) ? 4 : 0); // שני אורכים לא נכתבים צמוד זה לזה, כדי שלא ייראו כמו מספר אחד
    // האורך שייך לקו שלו: אף קו אחר לא קרוב אליו יותר, ואף קו לא מפריד ביניהם
    const own = (A, B) => { const [a, b] = [S(A), S(B)], len = dist(a, b) || 1, off = c => Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / len, rest = segs.filter(l => off(l[0]) > 0.5 || off(l[1]) > 0.5); return (P, r, t) => { const m = gap(r, [a, b]); return rest.some(l => gap(r, l, c => off(c) < 4) < m + 4) ? 4 : rest.some(l => cross(S(P), S(mid(A, B, t)), l)) ? 10 : 0; }; };
    for (const [P, Q, s, o = {}] of lens) {
      const w = wide(s), h = 14, d = dirTo(P, Q), left = turn(d, dirTo(mid(P, Q), O)) < 180, out = o.side || (left ? -1 : 1), list = [];
      for (const e of [0, 3, 7, 12]) for (const k of [0, 0.07, -0.07, 0.14, -0.14, 0.22, -0.22]) for (const q of o.side ? [out] : [out, -out]) {
        const n = d + 90 * q, m = n * RAD;
        list.push([go(mid(P, Q, 0.5 + k), n, 6 + e + Math.abs(Math.cos(m)) * w / 2 + Math.abs(Math.sin(m)) * h / 2), e * 2 + Math.abs(k) * 70 + (q === out ? 0 : 45), 0.5 + k]);
      }
      const mine = own(P, Q);
      told.push(put(list.sort((p, q) => p[1] - q[1]), w, h, (x, y) => label(x, y, s, o.cls), (p, r, t) => tight(p, r) + mine(p, r, t)));
    }
  }
  for (const [F, s, c = ''] of inside) { // כיתוב בתוך הצורה: מתחילים מהאמצע ומתרחקים, עד שיש מקום
    const C = [0, 1].map(i => F.reduce((t, P) => t + P[i], 0) / F.length), list = [];
    for (let d = 0; d <= 90; d += 6) for (let a = 0; a < (d ? 360 : 1); a += 30) { const P = go(C, a, d); if (within(P, F)) list.push([P, d]); }
    if (list.length) put(list, wide(s), 14, (x, y) => label(x, y, s, c));
  }
  // האותיות של הנקודות: בצד שאין בו קווים
  for (const [P, s, dir] of names) {
    const w = wide(s), h = 13; let [ux, uy] = [0, 0];
    for (const [A, B] of lines) for (const Q of dist(A, P) < 1 ? [B] : dist(B, P) < 1 ? [A] : Math.abs(dist(A, P) + dist(P, B) - dist(A, B)) < 0.05 ? [A, B] : []) { const d = dirTo(P, Q) * RAD; ux += Math.cos(d); uy += Math.sin(d); }
    const out = dir ?? (Math.hypot(ux, uy) > 0.2 ? (Math.atan2(-uy, -ux) / RAD + 360) % 360 : 270), list = [];
    for (const e of [0, 3, 7, 12, 18]) for (let k = 0; k <= 180; k += 15) for (const q of k && k < 180 ? [k, -k] : [k]) { const m = (out + q) * RAD; list.push([go(P, out + q, 7 + e + Math.abs(Math.cos(m)) * w / 2 + Math.abs(Math.sin(m)) * h / 2), k * 0.4 + e * 3]); }
    put(list.sort((p, q) => p[1] - q[1]), w, h, (x, y) => `<text class="an-n" x="${r1(x)}" y="${r1(y + 6)}" text-anchor="middle">${mt(s)}</text>`);
  }
  const dot = dots.map(P => { const [x, y] = S(P); see(x, y); return `<circle class="an-dot" cx="${r1(x)}" cy="${r1(y)}" r="4"/>`; }).join('');
  const [x0, y0, W, H] = [V[0] - 7, V[1] - 7, V[2] - V[0] + 14, V[3] - V[1] + 14];
  return `<svg class="fp nat an${cls ? ' ' + cls : ''}" viewBox="${r1(x0)} ${r1(y0)} ${r1(W)} ${r1(H)}" style="max-width:${Math.round(W * scale)}px" role="img" aria-label="${aria}">${under}${wedge.join('')}${line.join('')}${arc.join('')}${dot}${top}${text.join('')}</svg>`;
}

fig.clash = 0;
export function tidy(f, tries = 60) {
  let best, low = Infinity;
  for (let i = 0; i < tries && low; i++) { fig.clash = 0; const r = f(); if (fig.clash < low) { low = fig.clash; best = r; } }
  fig.clash = low;
  return best;
}
// כמה ציורים זה ליד זה, ומתחת לכל אחד השם שלו. במסך צר הם יורדים שורה
export const row = (list, aria) => `<div class="an-row" role="group" aria-label="${aria}">${list.map(([svg, name]) => `<div style="width:${svg.match(/max-width:(\d+)px/)[1]}px">${svg}<span>${name}</span></div>`).join('')}</div>`;

/* ---------- צורות ---------- */
// מסובבים ומגדילים כך שהצורה תיכנס במלבן w על h
export function fit(P, { w = 240, h = 180, rot = 0, flip = false } = {}) {
  let Q = P.map(([x, y]) => (flip ? [-x, y] : [x, y])).map(([x, y]) => { const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD); return [x * c - y * s, x * s + y * c]; });
  const xs = Q.map(q => q[0]), ys = Q.map(q => q[1]), k = Math.min(w / (Math.max(...xs) - Math.min(...xs)), h / (Math.max(...ys) - Math.min(...ys)));
  return Q.map(([x, y]) => [x * k, y * k]);
}
// משולש לפי הזוויות שלו: [A, B, C]. הצלע AB היא הבסיס
export const tri = (A, B, o) => fit([[0, 0], [1, 0], go([0, 0], A, Math.sin(B * RAD) / Math.sin((A + B) * RAD))], o);
// מצולע קמור לפי הזוויות שלו, לפי הסדר (נגד כיוון השעון). len: האורכים של הצלעות, חוץ מהשתיים האחרונות, שנקבעות לבד. מחזיר null אם אין מצולע כזה, או אם אחת הצלעות קצרה מדי
export function polygon(angs, len, o = {}) {
  const n = angs.length, dir = [0], P = [[0, 0]], u = i => [Math.cos(dir[i] * RAD), Math.sin(dir[i] * RAD)];
  for (let i = 1; i < n; i++) dir.push(dir[i - 1] + 180 - angs[i]);
  for (let i = 0; i < n - 2; i++) P.push(go(P[i], dir[i], len[i]));
  const [x, y] = P[n - 2], [a, b] = u(n - 2), [c, d] = u(n - 1), det = a * d - b * c, s = (-x * d + y * c) / det, t = (-a * y + b * x) / det;
  if (Math.min(s, t) < (o.min || 0.5) || Math.max(s, t) > 2) return null;
  return fit([...P, go(P[n - 2], dir[n - 2], s)], o);
}

/* ---------- מד־זווית ----------
   rays: הכיוונים של השוקיים.  names: האותיות [ליד השוק הראשונה, ליד הקודקוד, ליד השוק השנייה]
   בשורה הפנימית ה־0 מימין, ובשורה החיצונית ה־0 משמאל, כמו במד־זווית אמיתי */
export function protractor(rays, { names, aria, scale = 1.25 }) {
  const R = 160, O = [0, 0], p = (d, r) => go(O, d, r).map((v, i) => r1(i ? -v : v)).join(','), num = [], tick = [];
  for (let d = 0; d <= 180; d += 5) {
    tick.push(`<path class="an-pt" d="M${p(d, R)} L${p(d, R - (d % 10 ? 6 : 10))}"/>`);
    if (d % 10 === 0) for (const [r, n, c] of [[137, 180 - d, ''], [113, d, ' in']]) { const [x, y] = go(O, d, r); num.push(`<text class="an-pn${c}" transform="translate(${r1(x)} ${r1(-y)}) rotate(${r1(90 - d)})" y="4" text-anchor="middle">${n}</text>`); }
  }
  const body = `<path class="an-pb" d="M${-R},14 L${-R},0 A${R},${R} 0 0 1 ${R},0 L${R},14 z"/><path class="an-pl" d="M${-R},0 L${R},0 M${p(180, 97)} A97,97 0 0 1 ${p(0, 97)}"/>${tick.join('')}`;
  const ends = rays.map(d => go(O, d, R + 14));
  return fig({ under: body, top: num.join(''), view: [-R, -16, R, R], lines: ends.map(e => [O, e, { cls: 'on' }]), dots: [O], names: names ? [[ends[0], names[0], rays[0]], [O, names[1], 270], [ends[1], names[2], rays[1]]] : [], aria, scale });
}

/* ---------- שעון: תמיד בשעה עגולה. mark: מסמנים את הזווית הקטנה שבין המחוגים ---------- */
export const clockAngle = h => Math.min(h % 12, 12 - (h % 12)) * 30;
export function clock(h, { mark = true, aria, scale = 1.15 } = {}) {
  const O = [0, 0], dir = 90 - 30 * h, num = [], R = 92;
  for (let n = 1; n <= 12; n++) { const [x, y] = go(O, 90 - 30 * n, 75), a = go(O, 90 - 30 * n, R), b = go(O, 90 - 30 * n, R - 6); num.push(`<path class="an-pt" d="M${r1(a[0])},${r1(-a[1])} L${r1(b[0])},${r1(-b[1])}"/><text class="an-cn" x="${r1(x)}" y="${r1(-y + 5.5)}" text-anchor="middle">${n}</text>`); }
  const hands = [[60, 90, 'an-hand'], [40, dir, 'an-hand hour']].map(([l, d, c]) => { const [x, y] = go(O, d, l); return `<path class="${c}" d="M0,0 L${r1(x)},${r1(-y)}"/>`; }).join('');
  return fig({ under: `<circle class="an-face" r="${R}"/>${num.join('')}`, top: `${hands}<circle class="an-dot" r="5"/>`, view: [-R, -R, R, R], angles: mark && h % 12 ? [h % 12 <= 6 ? { v: O, a: dir, b: 90, cls: 'c3', r: 24 } : { v: O, a: 90, b: dir, cls: 'c3', r: 24 }] : [], aria: aria || `שעון שמראה את השעה ${h}:00`, scale });
}

/* ---------- צורות לפי המידות שלהן, ריבועי יחידה ועיגולים ("היקף ושטח", "מעגל ועיגול") ---------- */
// מגדילים כמה נקודות ביחד, ומסובבים אותן, כך שייכנסו ב־w על h. pts: { A: [x, y], ... } או רשימה, במידות של השאלה (ס״מ, מטרים).
// מחזיר [הנקודות, כמה פיקסלים הם יחידה אחת]. max: לא יותר מזה, כדי שצורה קטנה לא תיראה ענקית
export function scaled(pts, { w = 250, h = 170, max = 60, rot = 0, flip = false } = {}) {
  const keys = Object.keys(pts), c = Math.cos(rot * RAD), s = Math.sin(rot * RAD), T = keys.map(q => { const [x, y] = pts[q], a = flip ? -x : x; return [a * c - y * s, a * s + y * c]; });
  const xs = T.map(q => q[0]), ys = T.map(q => q[1]), k = Math.min(w / (Math.max(...xs) - Math.min(...xs) || 1), h / (Math.max(...ys) - Math.min(...ys) || 1), max), out = T.map(([x, y]) => [x * k, y * k]);
  return [Array.isArray(pts) ? out : Object.fromEntries(keys.map((q, i) => [q, out[i]])), k];
}
// השטח של מצולע. חיובי כשהפינות רשומות נגד כיוון השעון
export const areaOf = P => P.reduce((t, [x, y], i) => { const [a, b] = P[(i + 1) % P.length]; return t + (x * b - a * y) / 2; }, 0);
// ריבועי יחידה. list: [[עמודה, שורה, חצי]] מלמטה ומשמאל. חצי: 1 עד 4, הפינה שבה נמצאת הזווית הישרה של המשולש (1 למטה משמאל, ואז נגד כיוון השעון). u: הצלע של ריבוע אחד
export const cells = (list, u, cls = '') => list.map(([x, y, half]) => {
  const C = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], P = half ? [0, 1, 3].map(i => C[(half - 1 + i) % 4]) : C;
  return `<path class="ar-u${cls && ` ${cls}`}" d="M${P.map(([a, b]) => `${r1(a * u)},${r1(-b * u)}`).join(' L')} z"/>`;
}).join('');
// רשת של משבצות, מ־(0, 0) עד (n, m)
export const mesh = (n, m, u, [x, y] = [0, 0]) => `<path class="ar-g" d="${[...Array(n + 1)].map((_, i) => `M${r1(x + i * u)},${r1(-y)} V${r1(-y - m * u)}`).join(' ')} ${[...Array(m + 1)].map((_, i) => `M${r1(x)},${r1(-y - i * u)} H${r1(x + n * u)}`).join(' ')}"/>`;
// קשת מהכיוון a לכיוון b, נגד כיוון השעון (בלי a ו־b: מעגל שלם)
const arcD = (c, r, a, b, move = 'M') => { const p = d => { const [x, y] = go(c, d, r); return `${r1(x)},${r1(-y)}`; }, m = (a + b) / 2, f = b > a ? 0 : 1; return `${move}${p(a)} A${r1(r)},${r1(r)} 0 0 ${f} ${p(m)} A${r1(r)},${r1(r)} 0 0 ${f} ${p(b)}`; };
export const rim = (c, r, a = 0, b = 360) => { const n = Math.max(2, Math.ceil((b - a) / 2.5)); return Array.from({ length: n + 1 }, (_, i) => go(c, a + ((b - a) * i) / n, r)); };
export const arcLine = (c, r, a = 0, b = 360, cls = '') => `<path class="ar-c${cls && ` ${cls}`}" d="${arcD(c, r, a, b)}"/>`;
// עיגול צבוע, גזרה שלו (a עד b), או טבעת (hole: הרדיוס של החור)
export const disc = (c, r, { a = 0, b = 360, hole = 0, cls = '' } = {}) => { const full = b - a >= 360, [x, y] = c; return `<path class="ar-d${cls && ` ${cls}`}" fill-rule="evenodd" d="${full ? '' : `M${r1(x)},${r1(-y)} `}${arcD(c, r, a, b, full ? 'M' : 'L')} z${hole ? ` ${arcD(c, hole, 0, 360)} z` : ''}"/>`; };
