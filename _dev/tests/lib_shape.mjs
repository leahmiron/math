// קריאה של ציורים של צורות (shapes.js) רק לפי מה שרואים בהם: קווים, קווים עגולים, שטחים צבועים, ריבועי יחידה ומה שכתוב לידם.
// הציורים הם במידות האמיתיות, ולכן אפשר למדוד אותם: read מוצא את קנה המידה מתוך האורכים שכתובים, ובודק שכולם מתאימים לאותו קנה מידה.
const pts = s => [...s.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]);
const plain = s => s.replace(/<[^>]*>/g, '').replace(/\u2212/g, '-').replace(/[\u00a0\u2066\u2069\u200e]/g, ' ').trim();
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const near = (a, b, e = 0.03) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
export const shoelace = p => Math.abs(p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + (x * b - a * y) / 2; }, 0));
export const svgs = html => String(html).split(/(?=<svg)/).filter(s => s.startsWith('<svg'));
const inside = ([x, y], F) => F.reduce((c, [a, b], i) => { const [p, q] = F[(i + 1) % F.length]; return (b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a ? !c : c; }, false);
const offLine = (p, [a, b]) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / (dist(a, b) || 1);
const along = (p, [a, b]) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (dist(a, b) || 1);
const WIDE = s => [...s].reduce((w, c) => w + (/[\d?]/.test(c) ? 10.4 : c === ' ' ? 4.5 : /[׳.,]/.test(c) ? 4.8 : c === '״' ? 8.2 : c === 'ר' ? 10 : 11.6), 0); // נמדד בדפדפן, בגופן של האתר
// המרחק מהתווית (מלבן) לקו
const boxGap = (r, [a, b]) => { let m = Infinity; for (let i = 0; i <= 80; i++) { const x = a[0] + ((b[0] - a[0]) * i) / 80, y = a[1] + ((b[1] - a[1]) * i) / 80; m = Math.min(m, Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]))); } return m; };

// מסלול של ישרים וקשתות (M L H V A z), בתור רשימות של נקודות. כל קשת הופכת להרבה קטעים קצרים, ולכן אפשר למדוד אורכים ושטחים
export function trace(d) {
  const out = []; let at = [0, 0], cur = null;
  for (const [, c, rest] of d.matchAll(/([MLHVAz])([^MLHVAz]*)/g)) {
    const v = (rest.match(/-?[\d.]+/g) || []).map(Number), to = p => { cur.p.push(p); at = p; };
    if (c === 'M') { cur = { p: [], arcs: [] }; out.push(cur); to(v.slice(0, 2)); for (let i = 2; i < v.length; i += 2) to(v.slice(i, i + 2)); }
    if (c === 'L') for (let i = 0; i < v.length; i += 2) to(v.slice(i, i + 2));
    if (c === 'H') to([v[0], at[1]]);
    if (c === 'V') to([at[0], v[0]]);
    if (c === 'A') {
      const [r, , , big, sweep, x, y] = v, [a, b] = [at, [x, y]], q = dist(a, b) / 2, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], h = Math.sqrt(Math.max(0, r * r - q * q)), k = (big !== sweep ? 1 : -1) * (h / (2 * q));
      const o = [m[0] - k * (b[1] - a[1]), m[1] + k * (b[0] - a[0])], t0 = Math.atan2(a[1] - o[1], a[0] - o[0]); let t = Math.atan2(b[1] - o[1], b[0] - o[0]) - t0;
      if (sweep && t < 0) t += 2 * Math.PI; if (!sweep && t > 0) t -= 2 * Math.PI;
      cur.arcs.push({ o, r, len: Math.abs(t) * r });
      for (let i = 1; i <= 90; i++) cur.p.push(i === 90 ? b : [o[0] + r * Math.cos(t0 + (t * i) / 90), o[1] + r * Math.sin(t0 + (t * i) / 90)]);
      at = b;
    }
  }
  return out;
}

const CM_IN = { 'ס״מ': 1, 'מ׳': 100, 'מ״מ': 0.1 };
// unit: 'ס״מ' כשבאותו ציור יש גם מטרים וגם ס״מ, והכול נמדד בס״מ
export function read(svg, { unit } = {}) {
  const lines = [...svg.matchAll(/<path class="an-l([^"]*)" d="M([^"]*)"\/>/g)].map(m => ({ cls: m[1].trim(), p: pts(m[2]) })).filter(l => l.p.length === 2 && !(l.cls === 'dim' && dist(...l.p) < 13));
  const fills = [...svg.matchAll(/<path class="an-f([^"]*)" d="M([^"]*) z"\/>/g)].map(m => ({ cls: m[1].trim(), p: pts(m[2]) }));
  const cells = [...svg.matchAll(/<path class="ar-u([^"]*)" d="M([^"]*) z"\/>/g)].map(m => ({ cls: m[1].trim(), p: pts(m[2]) }));
  const labels = [...svg.matchAll(/<text class="an-t len([^"]*)" x="([-\d.]+)" y="([-\d.]+)"[^>]*>(.*?)<\/text>/g)].map(m => { const s = plain(m[4]), w = WIDE(s) / 2, [x, y] = [+m[2], +m[3] - 6]; return { cls: m[1].replace('heb', '').trim(), s, at: [x, y], r: [x - w, y - 7, x + w, y + 7] }; });
  const names = Object.fromEntries([...svg.matchAll(/<text class="an-n" x="([-\d.]+)" y="([-\d.]+)"[^>]*>(.*?)<\/text>/g)].map(m => [plain(m[3]), [+m[1], +m[2] - 6]]));
  const squares = [...svg.matchAll(/<path class="an-sq[^"]*" d="M([^"]*)"\/>/g)].map(m => pts(m[1]));
  const ticks = [...svg.matchAll(/<path class="an-k" d="M([^"]*)"\/>/g)].map(m => pts(m[1]));
  // קווים עגולים: המרכז, הרדיוס והאורך. עיגולים צבועים (גם גזרה, טבעת, או צורה שיש בה קשת): השטח, בלי החורים
  const arcs = [...svg.matchAll(/<path class="ar-c([^"]*)" d="([^"]*)"\/>/g)].map(m => { const [t] = trace(m[2]), [a] = t.arcs; return { cls: m[1].trim(), p: t.p, c: a.o, r: a.r, len: t.arcs.reduce((q, b) => q + b.len, 0) }; });
  const discs = [...svg.matchAll(/<path class="ar-d([^"]*)"[^>]*? d="([^"]*)"\/>/g)].map(m => { const T = trace(m[2]), S = T.map(t => shoelace(t.p)), big = Math.max(...S); return { cls: m[1].trim(), parts: T, area: 2 * big - S.reduce((a, b) => a + b, 0) }; });
  const dots = [...svg.matchAll(/<circle class="an-dot" cx="([-\d.]+)" cy="([-\d.]+)"/g)].map(m => [+m[1], +m[2]]);
  const mesh = (svg.match(/class="ar-g" d="([^"]*)"/) || [, ''])[1], gx = [...mesh.matchAll(/M(-?[\d.]+),-?[\d.]+ V/g)].map(m => +m[1]);
  // הקווים שכל תווית יכולה להיות שייכת אליהם: הקו הקרוב ביותר, או קטע שלו בין שני חיתוכים עם קווים אחרים
  const all = lines.map(l => l.p), cross = (A, B) => { const d = (A[1][0] - A[0][0]) * (B[1][1] - B[0][1]) - (A[1][1] - A[0][1]) * (B[1][0] - B[0][0]); if (Math.abs(d) < 1e-6) return null; const t = ((B[0][0] - A[0][0]) * (B[1][1] - B[0][1]) - (B[0][1] - A[0][1]) * (B[1][0] - B[0][0])) / d, u = ((B[0][0] - A[0][0]) * (A[1][1] - A[0][1]) - (B[0][1] - A[0][1]) * (A[1][0] - A[0][0])) / d; return t > -0.02 && t < 1.02 && u > -0.02 && u < 1.02 ? t : null; };
  for (const L of labels) {
    const d = lines.map(l => boxGap(L.r, l.p)), da = arcs.map(a => (a.cls === 'on' ? '' : a.cls || 'ink') !== L.cls ? Infinity : Math.min(...a.p.map(([x, y]) => Math.hypot(Math.max(L.r[0] - x, 0, x - L.r[2]), Math.max(L.r[1] - y, 0, y - L.r[3]))))), ma = Math.min(...da), m = Math.min(...d); L.gap = Math.min(m, ma); L.lens = []; L.lines = [];
    if (ma < m - 1.2) { L.arc = arcs[da.indexOf(ma)]; L.lens.push(L.arc.len); } // התווית קרובה יותר לקו עגול, והצבע שלהם שווה
    if (!L.arc) lines.forEach((l, i) => {
      if (d[i] > m + 1.2) return;
      const T = [0, 1, ...all.filter(q => q !== l.p).map(q => cross(l.p, q)).filter(t => t != null)].map(t => Math.min(1, Math.max(0, t))).sort((a, b) => a - b), len = dist(...l.p), at = along(L.at, l.p) / len;
      L.lines.push(l); L.lens.push(len);
      T.forEach((a, k) => T.slice(k + 1).forEach(b => { if (b - a > 0.05 && at > a - 0.02 && at < b + 0.02) L.lens.push((b - a) * len); }));
    });
    const v = L.s.replace(/,(?=\d{3})/g, '').match(/^(\d+(?:\.\d+)?)(?: (ס״מ|מ׳|מ״מ))?$/), a = L.s.match(/^(\d+(?:\.\d+)?) (סמ״ר|מ״ר)$/);
    if (v) { L.v = +v[1] * (unit ? CM_IN[v[2]] / CM_IN[unit] : 1); L.u = v[2]; } else if (a) L.area = +a[1];
  }
  const F = { svg, lines, fills, cells, labels, names, squares, ticks, arcs, discs, dots, step: gx.length > 1 ? Math.abs(gx[1] - gx[0]) : null, aria: (svg.match(/aria-label="([^"]*)"/) || [])[1] || '' };
  F.lens = labels.filter(l => l.v != null); F.q = labels.find(l => l.s === '?');
  // קנה המידה: פיקסלים ליחידה אחת. כל האורכים שכתובים צריכים להתאים לו
  const fit = k => F.lens.every(l => l.lens.some(q => near(q / k, l.v, 0.025)));
  F.k = F.lens.length ? F.lens.slice().sort((a, b) => a.lens.length - b.lens.length)[0].lens.map((q, _, l) => q / F.lens.slice().sort((a, b) => a.lens.length - b.lens.length)[0].v).find(fit) : null;
  F.fits = !F.lens.length || F.k != null;
  F.outline = lines.filter(l => !/dash|dim/.test(l.cls)); // הקווים הרצופים
  F.around = F.outline.reduce((t, l) => t + dist(...l.p), 0);
  F.solid = fills.filter(f => !fills.some(g => g !== f && shoelace(g.p) >= shoelace(f.p) - 0.5 && g !== f && (shoelace(g.p) > shoelace(f.p) + 0.5 || fills.indexOf(g) < fills.indexOf(f)) && f.p.every(p => inside(p, g.p) || g.p.some((q, i) => offLine(p, [q, g.p[(i + 1) % g.p.length]]) < 0.6 && along(p, [q, g.p[(i + 1) % g.p.length]]) > -0.6 && along(p, [q, g.p[(i + 1) % g.p.length]]) < dist(q, g.p[(i + 1) % g.p.length]) + 0.6)))); // בלי חלקים שצבועים על צורה גדולה יותר
  F.painted = F.solid.reduce((t, f) => t + shoelace(f.p), 0);
  F.count = cells.reduce((t, c) => t + (c.p.length === 3 ? 0.5 : 1), 0);
  return F;
}
// הקווים הרצופים, בתור מצולע אחד (או null, אם הם לא מסלול סגור אחד)
export function loop(F) {
  const L = F.outline.map(l => l.p), out = [L[0]?.[0]]; let at = L[0]?.[1]; if (!L.length) return null;
  const left = L.slice(1); while (left.length) { const i = left.findIndex(l => dist(l[0], at) < 0.7 || dist(l[1], at) < 0.7); if (i < 0) return null; const [l] = left.splice(i, 1); out.push(at); at = dist(l[0], at) < 0.7 ? l[1] : l[0]; }
  return dist(at, out[0]) < 0.7 ? out : null;
}
// טעויות בציור: אורך שלא מתאים לקנה המידה, סימון של זווית ישרה במקום שאין בו כזו, ריבועי יחידה שיוצאים מהצורה
export function shapeSlips(svg, { unit } = {}) {
  const out = [], F = read(svg, { unit });
  if (!F.fits) out.push(`lengths that do not fit one scale: ${F.lens.map(l => `${l.s} (${l.lens.map(q => q.toFixed(0)).join(' or ')} px)`).join(', ')}`);
  for (const l of F.labels) if (l.gap > 22 && (l.v != null || l.s === '?')) out.push(`the label ${l.s} is far from every line`);
  for (const q of F.squares) if (q.length === 3) { const [a, k, b] = q, v = [a[0] + b[0] - k[0], a[1] + b[1] - k[1]], dot = (a[0] - v[0]) * (b[0] - v[0]) + (a[1] - v[1]) * (b[1] - v[1]); // v הקודקוד. שני קווים צריכים לצאת ממנו או לעבור בו, בכיוונים של הסימון
    if (Math.abs(dot) > 4) out.push('a right angle mark that is not square');
    for (const p of [a, b]) if (!F.lines.some(l => offLine(v, l.p) < 1.2 && offLine(p, l.p) < 1.2 && along(p, l.p) > -1 && along(p, l.p) < dist(...l.p) + 1)) out.push('a right angle mark away from its lines'); }
  if (F.cells.length && F.outline.length) { const P = loop(F); if (P) for (const c of F.cells) { const m = [0, 1].map(i => c.p.reduce((t, q) => t + q[i], 0) / c.p.length); if (!inside(m, P)) { out.push('a unit square outside the shape'); break; } } }
  return out;
}
