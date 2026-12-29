// plane.js · מערכת צירים: הציור, והמידות שלו (כדי שאפשר יהיה לסמן בו נקודה). משמש את היחידות "מערכת צירים וגרפים" והלאה.
//
// המידות של הציור ("view"):
//   x: [מ, עד], y: [מ, עד]      הטווח של כל ציר
//   sx, sy                      כמה שווה כל משבצת (ברירת המחדל: 1)
//   ex, ey                      כותבים מספר כל כמה משבצות (ברירת המחדל: 1)
//   cw, ch                      הרוחב והגובה של משבצת בציור.  small: ציור קטן, לתשובות לבחירה
//   titles: { x, y }            כותרות בעברית במקום השמות x ו־y, למשל "השעה" ו"הטמפרטורה"
//   bare                        בלי משבצות ובלי מספרים: גרף שמספר רק סיפור
// מה מציירים:
//   points: [{ x, y, tag, cls }]     נקודות. cls: alt, me (סימון של הילד), bad, dim. התווית (tag) נכתבת במקום הכי פנוי ליד הנקודה
//   segs:   [{ pts, cls, dots, tag }] קו שעובר בין נקודות. cls: alt, hl, dash. tag: השם שלו, מימין לסוף הקו
//   lines:  [{ m, b, cls, tag, near }] ישר לכל רוחב הציור, והשם שלו.  ישר אנכי: { at }.  ישר שנמצא בדיוק על ישר אחר: cls: 'alt same'.  near: ליד איזה x כותבים את השם, כשרוצים לבחור לבד
//   walk:   { from, to, tags, over } הדרך לנקודה: קודם ימינה או שמאלה, ואז למעלה או למטה. tags: מה כותבים ליד כל אחד משני החצים. over: מעל החץ הראשון
//   guides: [[x, y]]                 קווים מקווקווים מהנקודה אל הצירים.  areas: [{ x, y, text, dx, dy }] טקסט בתוך הציור (dx, dy: הזזה קטנה)
//   parts:  [{ x, y, text }]         שם של חלק בקו: אות ליד האמצע שלו.  raw: (X, Y) => svg  ציור נוסף, מתחת לנקודות
import { minus, r1 } from './helpers.js';

const len = v => minus(v).length;
export function geom(v) {
  const [x0, x1] = v.x, [y0, y1] = v.y, sx = v.sx || 1, sy = v.sy || 1, cw = v.cw || (v.small ? 20 : 34), ch = v.ch || cw, t = v.titles || {};
  const L = v.bare ? 14 : x0 < 0 ? 20 : 20 + 9 * Math.max(len(y0), len(y1)), R = 26 + 9.4 * Math.max(0, ...(v.segs || []).map(s => (s.tag || '').length)), T = t.y ? 46 : 28, B = (v.bare ? 8 : y0 < 0 ? 20 : 30) + (t.x ? 22 : 0);
  const nx = Math.round((x1 - x0) / sx), ny = Math.round((y1 - y0) / sy);
  const X = a => L + ((a - x0) / sx) * cw, Y = a => T + ((y1 - a) / sy) * ch;
  return {
    x0, x1, y0, y1, sx, sy, cw, ch, nx, ny, L, T, W: L + nx * cw + R, H: T + ny * ch + B, X, Y,
    ax: X(Math.min(Math.max(0, x0), x1)), ay: Y(Math.min(Math.max(0, y0), y1)), // איפה עוברים הצירים
    at(px, py) { // הנקודה הכי קרובה על הרשת, או null כשלחצו מחוץ לה
      const i = Math.round((px - L) / cw), j = Math.round((py - T) / ch);
      return i < 0 || j < 0 || i > nx || j > ny ? null : [x0 + i * sx, y1 - j * sy];
    },
  };
}
// הקטע של הישר y = mx + b שנמצא בתוך הציור
export function clip(G, { m, b, at }) {
  if (at != null) return [[at, G.y0], [at, G.y1]];
  const inY = y => y >= G.y0 - 1e-9 && y <= G.y1 + 1e-9, out = [];
  for (const x of [G.x0, G.x1]) if (inY(m * x + b)) out.push([x, m * x + b]);
  if (m) for (const y of [G.y0, G.y1]) { const x = (y - b) / m; if (x > G.x0 && x < G.x1) out.push([x, y]); }
  return out.sort((p, q) => p[0] - q[0]).filter((p, i, a) => !i || i === a.length - 1);
}
const head = (x, y, dx, dy, s, cls) => { // ראש של חץ בכיוון (dx, dy)
  const a = `${r1(x - dx * s - dy * s * 0.6)},${r1(y - dy * s + dx * s * 0.6)}`, b = `${r1(x - dx * s + dy * s * 0.6)},${r1(y - dy * s - dx * s * 0.6)}`;
  return `<path class="${cls}" d="M${r1(x)},${r1(y)} L${a} L${b} z"/>`;
};

export function plane(v) {
  const G = geom(v), { X, Y, x0, x1, y0, y1, sx, sy, cw, ch, nx, ny, W, H, ax, ay } = G, ex = v.ex || 1, ey = v.ey || 1, o = [];
  const left = X(x0), right = X(x1), top = Y(y1), bot = Y(y0);
  o.push(`<svg class="pl${v.small ? ' small' : ''}${v.bare ? ' bare' : ''}${v.cls ? ' ' + v.cls : ''}" viewBox="0 0 ${r1(W)} ${r1(H)}" style="max-width:${Math.round(W * (v.small ? 1.15 : 1.1))}px" role="img" aria-label="${v.aria || 'מערכת צירים'}">`);
  o.push(`<rect class="pl-bg" x="${r1(left)}" y="${r1(top)}" width="${r1(right - left)}" height="${r1(bot - top)}"/>`);
  let d = '';
  for (let i = 0; i <= nx; i++) d += `M${r1(left + i * cw)},${r1(top)} V${r1(bot)} `;
  for (let j = 0; j <= ny; j++) d += `M${r1(left)},${r1(bot - j * ch)} H${r1(right)} `;
  if (!v.bare) o.push(`<path class="pl-g" d="${d.trim()}"/>`);
  // הצירים
  o.push(`<path class="pl-ax" d="M${r1(x0 < 0 ? left - 8 : left)},${r1(ay)} H${r1(right + 12)} M${r1(ax)},${r1(y0 < 0 ? bot + 8 : bot)} V${r1(top - 12)}"/>`);
  o.push(head(right + 17, ay, 1, 0, 9, 'pl-end'), head(ax, top - 17, 0, -1, 9, 'pl-end'));
  // קווים
  for (const s of v.segs || []) o.push(`<polyline class="pl-line${s.cls ? ' ' + s.cls : ''}" points="${s.pts.map(([a, b]) => `${r1(X(a))},${r1(Y(b))}`).join(' ')}"/>`);
  for (const l of v.lines || []) {
    const p = clip(G, l);
    if (p.length < 2) continue;
    o.push(`<line class="pl-line${l.cls ? ' ' + l.cls : ''}" x1="${r1(X(p[0][0]))}" y1="${r1(Y(p[0][1]))}" x2="${r1(X(p[1][0]))}" y2="${r1(Y(p[1][1]))}"/>`);
  }
  for (const [a, b] of v.guides || []) o.push(`<path class="pl-guide" d="M${r1(X(a))},${r1(ay)} V${r1(Y(b))} H${r1(ax)}"/>`);
  // השמות של הצירים
  const t = v.titles || {}, he = (x, y, s, anchor) => o.push(`<text class="pl-title" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}">${s}</text>`);
  if (t.x) he((left + right) / 2, H - 6, t.x, 'middle'); else o.push(`<text class="pl-name" x="${r1(right + 13)}" y="${r1(ay - 10)}" text-anchor="middle">${v.names ? v.names[0] : 'x'}</text>`);
  if (t.y) he(Math.max(4, ax - 12), 16, t.y, 'end'); else o.push(`<text class="pl-name" x="${r1(ax + 13)}" y="${r1(top - 9)}" text-anchor="middle">${v.names ? v.names[1] : 'y'}</text>`);
  for (const a of v.areas || []) o.push(`<text class="pl-area" x="${r1(X(a.x) + (a.dx || 0))}" y="${r1(Y(a.y) + (a.dy || 0))}" text-anchor="middle">${a.text}</text>`);
  if (v.raw) o.push(v.raw(X, Y));
  // הדרך לנקודה: קודם לפי x, ואז לפי y
  if (v.walk) {
    const { from: [fx, fy] = [0, 0], to: [tx, ty] } = v.walk, dx = Math.sign(tx - fx), dy = Math.sign(ty - fy);
    if (dx) { o.push(`<line class="pl-walk" x1="${r1(X(fx))}" y1="${r1(Y(fy))}" x2="${r1(X(tx) - dx * 9)}" y2="${r1(Y(fy))}"/>`, head(X(tx), Y(fy), dx, 0, 12, 'pl-whead')); }
    if (dy) { o.push(`<line class="pl-walk alt" x1="${r1(X(tx))}" y1="${r1(Y(fy))}" x2="${r1(X(tx))}" y2="${r1(Y(ty) + dy * 9)}"/>`, head(X(tx), Y(ty), 0, -dy, 12, 'pl-whead alt')); }
  }
  // מספרים על הצירים
  const busy = [], lab = (x, y, s, anchor, inside) => { const w = 8.5 * minus(s).length, l = anchor === 'middle' ? x - w / 2 : x - w; busy.push([l - 5, y - 14, l + w + 5, y + 3]); o.push(`<text class="pl-n${inside ? ' in' : ''}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anchor}">${minus(s)}</text>`); };
  const near = (v, e) => { const k = Math.round(v / e) * e; return Math.abs(k - v) < 1e-9; }; // מספרים רק בכפולות, כדי שהאפס תמיד יהיה אחד מהן
  if (!v.bare) for (let i = 0; i <= nx; i++) { const a = +(x0 + i * sx).toFixed(6); if (a !== 0 && near(a / sx, ex)) lab(X(a), ay + 18, a, 'middle', y0 < 0); }
  if (!v.bare) for (let j = 0; j <= ny; j++) { const b = +(y0 + j * sy).toFixed(6); if (b !== 0 && near(b / sy, ey)) lab(ax - 7, Y(b) + 5, b, 'end', x0 < 0); }
  if (!v.bare && x0 <= 0 && y0 <= 0) lab(ax - 7, ay + (y0 < 0 || x0 < 0 ? 18 : 16), 0, 'end', x0 < 0 && y0 < 0);
  // נקודות
  for (const s of v.segs || []) if (s.dots) for (const [a, b] of s.pts) o.push(`<circle class="pl-dot${s.cls ? ' ' + s.cls : ''}" cx="${r1(X(a))}" cy="${r1(Y(b))}" r="4.5"/>`);
  // התוויות של הנקודות ושל הישרים: כל אחת במקום הכי פנוי, כדי שלא תסתיר מספר, ציר, קו או נקודה
  const lines = [[[left - 8, ay], [right + 17, ay]], [[ax, bot + 8], [ax, top - 17]]], xy = ([a, b]) => [X(a), Y(b)];
  for (const s of v.segs || []) s.pts.slice(1).forEach((p, i) => lines.push([xy(s.pts[i]), xy(p)]));
  for (const l of v.lines || []) { const p = clip(G, l); if (p.length > 1) lines.push(p.map(xy)); }
  for (const [a, b] of v.guides || []) lines.push([[X(a), ay], [X(a), Y(b)]], [[ax, Y(b)], [X(a), Y(b)]]);
  const arrows = []; // החצים של הדרך עבים, ולכן חשוב עוד יותר לא לכתוב עליהם
  if (v.walk) { const [fx, fy] = v.walk.from || [0, 0], [tx, ty] = v.walk.to; arrows.push([xy([fx, fy]), xy([tx, fy])], [xy([tx, fy]), xy([tx, ty])]); }
  for (const p of v.points || []) busy.push([X(p.x) - 7, Y(p.y) - 7, X(p.x) + 7, Y(p.y) + 7]);
  for (const a of v.areas || []) { const x = X(a.x) + (a.dx || 0), y = Y(a.y) + (a.dy || 0), w = 4.5 * a.text.length; busy.push([x - w, y - 13, x + w, y + 3]); }
  const inside = (r, [x, y]) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
  const cross = (r, [p, q]) => { for (let i = 0; i <= 40; i++) if (inside(r, [p[0] + ((q[0] - p[0]) * i) / 40, p[1] + ((q[1] - p[1]) * i) / 40])) return true; return false; };
  const hides = (r, b) => { const a = Math.min(r[2], b[2]) - Math.max(r[0], b[0]), c = Math.min(r[3], b[3]) - Math.max(r[1], b[1]); return a > 0 && c > 0 ? 1 + 8 * Math.min(1, (a * c) / 60) : 0; }; // נגיעה קלה בשוליים כמעט לא מפריעה
  const cost = r => (r[0] < 1 || r[2] > W - 1 || r[1] < 0 || r[3] > H ? 50 : 0) + busy.reduce((s, b) => s + hides(r, b), 0) + 3 * lines.filter(l => cross(r, l)).length + 7 * arrows.filter(l => cross(r, l)).length;
  const write = (cls, tag, spots, extra = () => 0) => { // spots: [x, y, anchor] לפי סדר העדיפות
    const w = [...String(tag)].reduce((a, c) => a + ('(),. '.includes(c) ? 5 : 9.2), 0), rect = ([x, y, a]) => { const l = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x; return [l - 1, y - 13, l + w + 1, y + 3]; };
    const best = spots.map((q, i) => [cost(rect(q)) + extra(rect(q)) + i * 0.5, q]).sort((a, b) => a[0] - b[0])[0][1];
    busy.push(rect(best));
    o.push(`<text class="${cls}" x="${r1(best[0])}" y="${r1(best[1])}" text-anchor="${best[2]}">${minus(tag).replace(/[xy]/g, '<tspan class="pl-v">$&</tspan>')}</text>`);
  };
  const dist = ([x, y], [p, q]) => { const dx = q[0] - p[0], dy = q[1] - p[1], k = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[0] - k * dx, y - p[1] - k * dy); };
  if (v.walk && v.walk.tags) { // ליד החצים: כמה ימינה, וכמה למעלה או למטה
    const { from: [fx, fy] = [0, 0], to: [tx, ty], tags: [a, b] } = v.walk, mx = (X(fx) + X(tx)) / 2, my = (Y(fy) + Y(ty)) / 2, under = [mx, Y(fy) + 20, 'middle'], over = [mx, Y(fy) - 9, 'middle'];
    const slide = Math.abs(Y(ty) - Y(fy)) > 1.9 * ch ? [0, -ch / 2, ch / 2] : [0]; // ליד חץ ארוך אפשר לכתוב גם קצת מעל האמצע או מתחתיו
    if (tx !== fx) write('pl-wtag', a, ty > fy && !v.walk.over ? [under, over] : [over, under]);
    if (ty !== fy) write('pl-wtag alt', b, [...slide.map(k => [X(tx) + 8, my + 5 + k, 'start']), ...slide.map(k => [X(tx) - 8, my + 5 + k, 'end'])]);
  }
  for (const p of v.points || []) o.push(`<circle class="pl-pt${p.cls ? ' ' + p.cls : ''}" cx="${r1(X(p.x))}" cy="${r1(Y(p.y))}" r="${p.r || (v.small ? 5 : 6.5)}"/>`);
  for (const p of v.points || []) if (p.tag != null) { // השם קרוב לנקודה שלו יותר מאשר לנקודות האחרות
    const x = X(p.x), y = Y(p.y), gap = (r, q) => Math.hypot(Math.max(r[0] - q[0], 0, q[0] - r[2]), Math.max(r[1] - q[1], 0, q[1] - r[3])), mine = r => ((v.points || []).some(q => q !== p && gap(r, xy([q.x, q.y])) < gap(r, [x, y]) + 5) ? 9 : 0);
    write(`pl-tag${p.cls ? ' ' + p.cls : ''}`, p.tag, [[x + 10, y - 9, 'start'], [x - 10, y - 9, 'end'], [x + 10, y + 20, 'start'], [x - 10, y + 20, 'end'], [x, y - 14, 'middle'], [x, y + 25, 'middle'], [x + 14, y + 5, 'start'], [x - 14, y + 5, 'end']], mine);
  }
  for (const p of v.parts || []) { // האות של חלק בקו: קרובה לחלק שלה יותר מאשר לחלקים האחרים
    const x = X(p.x), y = Y(p.y), all = v.segs[0].pts.slice(1).map((q, i) => [xy(v.segs[0].pts[i]), xy(q)]), own = all.reduce((a, b) => (dist([x, y], b) < dist([x, y], a) ? b : a));
    const far = r => { const c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; return all.some(s => s !== own && dist(c, s) < dist(c, own) + 4) ? 9 : 0; };
    write('pl-tag', p.text, [[x - 10, y - 5, 'end'], [x + 10, y - 5, 'start'], [x, y - 11, 'middle'], [x + 10, y + 16, 'start'], [x - 10, y + 16, 'end'], [x, y + 22, 'middle']], far);
  }
  const ends = (v.segs || []).filter(s => s.tag).map(s => { const [a, b] = s.pts[s.pts.length - 1]; return { s, x: X(a) + 11, y: Y(b) + (Y(b) > bot - 10 ? -8 : 5) }; }).sort((p, q) => p.y - q.y);
  ends.slice(1).forEach((q, i) => { const p = ends[i], more = 20 - (q.y - p.y); if (more > 0 && Math.abs(p.x - q.x) < 60) { p.y -= more / 2; q.y += more / 2; } }); // שני קווים שנגמרים קרוב: מרחיקים בין השמות
  for (const { s, x, y } of ends) o.push(`<text class="pl-ltag he${s.cls ? ' ' + s.cls : ''}" x="${r1(x)}" y="${r1(y)}" text-anchor="end">${s.tag}</text>`); // rtl: הסוף בצד שמאל
  const all = [...(v.lines || []).map(l => [l, clip(G, l).map(xy)]), ...(v.segs || []).flatMap(q => q.pts.slice(1).map((p, i) => [q, [xy(q.pts[i]), xy(p)]]))].filter(([, p]) => p.length > 1);
  for (const [l, p] of all) if (l.tag && !l.pts) { // השם של הישר: ליד אחד הקצוות שלו, וקרוב אליו יותר מאשר לקווים האחרים
    const far = r => { const c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; return all.some(([q, s]) => q !== l && dist(c, s) < dist(c, p) + 6) ? 9 : 0; };
    write(`pl-ltag${l.cls ? ' ' + l.cls : ''}`, l.tag, (l.near == null ? [0.94, 0.06, 0.86, 0.14, 0.76, 0.24] : [(X(l.near) - p[0][0]) / (p[1][0] - p[0][0])]).flatMap(k => { const x = p[0][0] + (p[1][0] - p[0][0]) * k, y = p[0][1] + (p[1][1] - p[0][1]) * k; return [[x + 10, y + 5, 'start'], [x - 10, y + 5, 'end'], [x + 6, y - 10, 'start'], [x - 6, y - 10, 'end'], [x + 6, y + 21, 'start'], [x - 6, y + 21, 'end']]; }), far);
  }
  if (v.cursor) o.push(`<circle class="pl-cur" cx="${r1(X(v.cursor[0]))}" cy="${r1(Y(v.cursor[1]))}" r="11"/>`);
  return o.join('') + '</svg>';
}
