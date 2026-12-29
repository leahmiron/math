// בדיקה של היחידה "זוויות". כל תרגיל נבדק רק לפי מה שהילד רואה: הטקסט, והציור, שנמדד כאן מחדש מתוך ה־SVG שלו.
// התשובה הנכונה מחושבת כאן בנפרד: מודדים בציור את הזווית שעליה שואלים (הכול מצויר במידות אמיתיות), או מחשבים מתוך המספרים שבשאלה.
// node test_angles.mjs [כמה מכל רמה] [שם של שלב] [stats: גם כמה תרגילים שונים יש, אילו תשובות יצאו, ואילו משפטים אף כלל לא בודק]
import { GEN, TEST_PLAN, UNIT, artAn } from '../../angles.js';
import { N, only, fail, close, ev, mathParts, strings, badPic, checkNumbers, checkNumber, checkBoxesQ, checkChoiceList, readLines, chainSlips, run, finish } from './lib_check.mjs';

const STATS = process.argv.includes('stats');

/* ======================================================================
   קוראים ציור: קווים, זוויות, מספרים ואותיות. y כלפי מעלה
   ====================================================================== */
const RAD = Math.PI / 180;
const dirOf = (v, p) => (Math.atan2(p[1] - v[1], p[0] - v[0]) / RAD + 360) % 360;
const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const turn = (a, b) => (((b - a) % 360) + 360) % 360;
const apart = (a, b) => Math.min(turn(a, b), turn(b, a)); // כמה מעלות יש בין שני כיוונים
const plain = s => String(s).replace(/<[^>]*>/g, '').replace(/\u2212/g, '-').trim();
const bare = s => String(s).replace(/[$\u2060\u2066\u2069\u200e]/g, ''); // הטקסט בלי הסימונים
const wide = s => [...String(s)].reduce((w, c) => w + (c === '°' ? 6.5 : c === ' ' ? 4.5 : /[A-Z]/.test(c) ? 11.5 : 9.8), 0);
const onSeg = ([p, q], v, e = 0.35) => Math.abs(far(p, v) + far(v, q) - far(p, q)) < (e * e * 2) / Math.max(1, Math.min(far(p, v), far(v, q))) + 0.02;
function crossing([p, q], [a, b]) { // המקום שבו שני קטעים נפגשים, אם הם נפגשים
  const [x1, y1, x2, y2] = [q[0] - p[0], q[1] - p[1], b[0] - a[0], b[1] - a[1]], d = x1 * y2 - y1 * x2;
  if (Math.abs(d) < 1e-6) return null;
  const t = ((a[0] - p[0]) * y2 - (a[1] - p[1]) * x2) / d, s = ((a[0] - p[0]) * y1 - (a[1] - p[1]) * x1) / d;
  return t > -0.004 && t < 1.004 && s > -0.004 && s < 1.004 ? [p[0] + t * x1, p[1] + t * y1] : null;
}
const cutsBox = ([x0, y0, x1, y1], p, q) => { let a = 0, b = 1; for (const [c, d, l, h] of [[p[0], q[0] - p[0], x0, x1], [p[1], q[1] - p[1], y0, y1]]) { if (Math.abs(d) < 1e-9) { if (c < l || c > h) return false; continue; } const [s, t] = [(l - c) / d, (h - c) / d].sort((u, v) => u - v); a = Math.max(a, s); b = Math.min(b, t); if (a > b) return false; } return true; };

const cache = new Map();
export function readFig(svg) {
  if (cache.has(svg)) return cache.get(svg);
  const P = s => { const [x, y] = s.split(',').map(Number); return [x, -y]; }, F = { bad: [] };
  const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  F.aria = (svg.match(/aria-label="([^"]*)"/) || [, ''])[1];
  F.lines = [...svg.matchAll(/<path class="an-(l|hand)([^"]*)" d="M(\S+) L(\S+)"\/>/g)].map(m => ({ cls: (m[1] === 'l' ? '' : 'hand') + m[2], p: P(m[3]), q: P(m[4]), tick: 0, par: 0 }));
  F.dots = [...svg.matchAll(/<circle class="an-dot"(?: cx="([-\d.]+)" cy="([-\d.]+)")? r/g)].map(m => [+(m[1] || 0), -(m[2] || 0)]);
  // סימונים על הקווים: קטעים שווים, וישרים מקבילים
  for (const m of svg.matchAll(/<path class="an-k" d="M(\S+) L(\S+?)(?: L(\S+?))?"\/>/g)) {
    const [a, b, c] = [m[1], m[2], m[3]].map(s => s && P(s)), at = c ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = F.lines.find(l => onSeg([l.p, l.q], at, 1));
    if (!l) F.bad.push('a mark that is not on a line'); else l[c ? 'par' : 'tick']++;
  }
  // הקווים שיוצאים מנקודה, כל אחד בכיוון המדויק שלו
  F.rays = (v, e = 0.4) => { const out = []; for (const l of F.lines) { const d = dirOf(l.p, l.q), add = x => { if (!out.some(q => apart(q, x) < 0.8)) out.push(x); }; if (far(v, l.p) < e) add(d); else if (far(v, l.q) < e) add((d + 180) % 360); else if (onSeg([l.p, l.q], v, e)) { add(d); add((d + 180) % 360); } } return out; };
  F.wedges = [...svg.matchAll(/<path class="an-w([^"]*)" d="M(\S+) L(\S+) ([AL][^z]*)z"\/>/g)].map(m => {
    const v = P(m[2]), p = P(m[3]), sq = m[4][0] === 'L', [h, e] = sq ? m[4].trim().split(' ').map(s => P(s.slice(1))) : [...m[4].matchAll(/A[\d.]+,[\d.]+ 0 0 0 (\S+)/g)].map(q => P(q[1])), raw = [dirOf(v, p), dirOf(v, h), dirOf(v, e)], rays = F.rays(v);
    const [a, b] = [raw[0], raw[2]].map(d => { const near = rays.filter(r => apart(r, d) < 0.7); if (near.length !== 1) F.bad.push('a side of an angle that is not on a drawn line'); return near[0] ?? d; });
    const size = turn(raw[0], raw[1]) + turn(raw[1], raw[2]);
    return { cls: m[1].trim(), v, a, b, sq, r: sq ? 21 : far(v, p), size: Math.abs(turn(a, b) - size) < 2 ? turn(a, b) : size };
  });
  for (const m of svg.matchAll(/<path class="an-arc([^"]*)" d="M(\S+) A[\d.]+,[\d.]+ 0 0 0 \S+ A[\d.]+,[\d.]+ 0 0 0 (\S+)"\/>/g)) { // כשיש שתי קשתות באותה זווית, הרדיוס הוא של החיצונית
    const [p, q] = [P(m[2]), P(m[3])], w = F.wedges.find(w => w.cls === m[1].trim() && !w.sq && Math.abs(far(w.v, p) - w.r) < 6 && Math.abs(far(w.v, p) - far(w.v, q)) < 0.3 && apart(dirOf(w.v, p), w.a) < 1 && apart(dirOf(w.v, q), w.b) < 1);
    if (!w) F.bad.push('an arc without an angle'); else w.out = Math.max(w.out || 0, far(w.v, p));
  }
  F.wedges.forEach(w => { if (w.sq) return; if (!w.out) F.bad.push('an angle without an arc'); w.arcs = Math.round((w.out - w.r) / 5) + 1; w.r = w.out; });
  F.texts = [...svg.matchAll(/<text class="an-(t|n|cap|cn)([^"]*)" x="([-\d.]+)" y="([-\d.]+)" text-anchor="middle">(.*?)<\/text>/g)].map(m => { const s = plain(m[5]), c = [+m[3], -(+m[4] - { t: 6, n: 6, cap: 5, cn: 5.5 }[m[1]])], w = m[1] === 'cap' ? 7.6 * s.length : m[1] === 'cn' ? 8.5 * s.length : wide(s); return { kind: m[1], cls: m[2].trim(), s, c, box: [c[0] - w / 2, c[1] - 6, c[0] + w / 2, c[1] + 6] }; });
  // כל טקסט נמצא בתוך הציור, ולא מסתיר קו או טקסט אחר
  for (const t of F.texts) {
    const [x0, y0, x1, y1] = t.box;
    if (x0 < vx - 0.5 || x1 > vx + vw + 0.5 || -y1 < vy - 0.5 || -y0 > vy + vh + 0.5) F.bad.push(`"${t.s}" is cut at the edge of the picture`);
    if (t.kind !== 'cn') for (const l of F.lines) if (cutsBox(t.box, l.p, l.q)) F.bad.push(`a line crosses "${t.s}"`);
    for (const o of F.texts) if (o !== t && Math.min(o.box[2], x1) - Math.max(o.box[0], x0) > 0.5 && Math.min(o.box[3], y1) - Math.max(o.box[1], y0) > 0.5) F.bad.push(`"${t.s}" and "${o.s}" cover each other`);
  }
  F.lines.forEach(l => { l.cls = l.cls.trim(); });
  // כל מספר נמצא מיד אחרי הקשת של הזווית שלו, ובצבע שלה. בין המספר לקודקוד לא עובר שום קו
  for (const t of F.texts.filter(t => t.kind === 't')) {
    const [x0, y0, x1, y1] = t.box, parted = p => F.lines.some(l => { const x = crossing([l.p, l.q], [p, t.c]); return x && far(x, p) > 2; }); // האם קו מפריד בין המספר לנקודה הזו
    const near = F.wedges.map(w => { let g = Infinity, p; for (let d = 3; d <= w.size - 2; d += 4) { const q = [w.v[0] + w.r * Math.cos((w.a + d) * RAD), w.v[1] + w.r * Math.sin((w.a + d) * RAD)], m = Math.hypot(Math.max(0, x0 - q[0], q[0] - x1), Math.max(0, y0 - q[1], q[1] - y1)); if (m < g) [g, p] = [m, q]; } const s = turn(w.a, dirOf(w.v, t.c)); return { w, g, p, out: far(w.v, t.c) > w.r, inside: s < w.size - 0.5 && s > 0.5 }; }).filter(q => q.out).sort((p, q) => p.g - q.g), own = near.find(q => q.w.cls === t.cls && q.inside)?.w;
    if (!own) { F.bad.push(`"${t.s}" is not inside an angle of its colour`); continue; }
    if (own.t != null) F.bad.push(`two labels in one angle: "${own.t}" and "${t.s}"`);
    const g0 = near.find(q => q.w === own).g; if (near.some(q => q.w !== own && q.g < g0 + (q.w.cls === own.cls ? 3 : -1.5) && !parted(q.p))) F.bad.push(`"${t.s}" is too close to another angle`);
    if (parted(own.v)) F.bad.push(`a line separates "${t.s}" from its angle`);
    own.t = t.s;
    if (/^\d+°$/.test(t.s) && Math.abs(parseInt(t.s) - own.size) > 0.6) F.bad.push(`${t.s} is drawn as ${own.size.toFixed(1)}`);
    if (own.sq) F.bad.push('a square and a number in the same angle');
  }
  for (const w of F.wedges) if (w.sq && Math.abs(w.size - 90) > 0.6) F.bad.push(`a square in an angle of ${w.size.toFixed(1)}`);
  // קטעים עם אותו סימון שווים, וישרים עם חצים מקבילים
  const T = F.lines.filter(l => l.tick), A = F.lines.filter(l => l.par);
  for (const p of T) for (const q of T) if (p.tick === q.tick && Math.abs(far(p.p, p.q) - far(q.p, q.q)) > 0.6) F.bad.push('equal marks on sides that are not equal');
  if (T.length === 1 || A.length === 1) F.bad.push('a mark on one line only');
  for (const p of A) for (const q of A) if (Math.min(apart(dirOf(p.p, p.q), dirOf(q.p, q.q)), apart(dirOf(p.p, p.q), dirOf(q.q, q.p))) > 0.4) F.bad.push('arrows on lines that are not parallel');
  // השמות של הנקודות: כל אות שייכת לקצה של קו, או למקום ששני קווים נפגשים בו
  const spots = [], spot = p => { if (p && !spots.some(q => far(p, q) < 0.8)) spots.push(p); };
  F.lines.forEach(l => { spot(l.p); spot(l.q); }); F.dots.forEach(spot);
  F.lines.forEach((l, i) => F.lines.slice(i + 1).forEach(m => spot(crossing([l.p, l.q], [m.p, m.q]))));
  F.pt = {};
  for (const t of F.texts.filter(t => t.kind === 'n' && /^[A-Z]$/.test(t.s))) {
    const gap = p => Math.hypot(Math.max(0, t.box[0] - p[0], p[0] - t.box[2]), Math.max(0, t.box[1] - p[1], p[1] - t.box[3])), l = spots.slice().sort((p, q) => gap(p) - gap(q));
    if (gap(l[0]) > 26) F.bad.push(`the letter ${t.s} is far from every point`);
    if (l[1] && gap(l[1]) < gap(l[0]) + 3) F.bad.push(`the letter ${t.s} is between two points`);
    if (F.pt[t.s]) F.bad.push(`two points called ${t.s}`);
    F.pt[t.s] = l[0];
  }
  // הזווית לפי השם שלה: ABC, או רק B כשיש שם זווית אחת. הגודל נמדד בציור, ותמיד עד 180
  F.angle = name => {
    const [a, v, c] = name.length === 3 ? name : [null, name, null], V = F.pt[v];
    if (!V) throw new Error(`no point ${v} in the picture`);
    const R = F.rays(V, 0.9), to = l => { if (!F.pt[l]) throw new Error(`no point ${l} in the picture`); const d = dirOf(V, F.pt[l]), r = R.find(r => apart(r, d) < 1.2); if (r == null) throw new Error(`no line from ${v} to ${l}`); return r; };
    if (name.length === 1 && R.length !== 2) throw new Error(`the name ${v} is not enough, ${R.length} lines meet there`);
    const [x, y] = name.length === 1 ? R : [to(a), to(c)], s = turn(x, y);
    return s <= 180.3 ? { v: V, a: x, b: y, size: s } : { v: V, a: y, b: x, size: 360 - s };
  };
  F.is = (w, name) => { try { const q = F.angle(name); return far(q.v, w.v) < 1 && ((apart(q.a, w.a) < 1 && apart(q.b, w.b) < 1) || (Math.abs(q.size - 180) < 0.5 && apart(q.a, w.b) < 1 && apart(q.b, w.a) < 1)); } catch { return false; } }; // האם השם הזה הוא שם של הזווית המסומנת
  F.of = name => F.wedges.find(w => F.is(w, name));
  F.by = t => F.wedges.find(w => w.t === t);
  if (/class="an-pn/.test(svg)) { // מד־זווית: בכל שורה, המספר שנמצא בכיוון הזה
    const S = [...svg.matchAll(/<text class="an-pn( in)?" transform="translate\(([-\d.]+) ([-\d.]+)\)[^>]*>(\d+)<\/text>/g)].map(m => ({ row: m[1] ? 'in' : 'out', d: dirOf([0, 0], [+m[2], -m[3]]), n: +m[4] }));
    F.scale = (row, d) => { const l = S.filter(q => q.row === row).map(q => ({ ...q, e: apart(q.d, d) })).sort((p, q) => p.e - q.e), [p, q] = l; return p.e < 0.4 ? p.n : Math.round(((p.n * q.e + q.n * p.e) / (p.e + q.e)) * 10) / 10; };
  }
  cache.set(svg, F); if (cache.size > 400) cache.clear();
  return F;
}
export const figs = html => (html.match(/<svg[\s\S]*?<\/svg>/g) || []).map(readFig);

/* ======================================================================
   כלים לכללים
   ====================================================================== */
const TYPES = ['חדה', 'ישרה', 'קהה', 'שטוחה'], typeOf = a => TYPES[a < 89.5 ? 0 : a < 90.5 ? 1 : a < 179.5 ? 2 : 3];
const nums = s => (bare(s).match(/\d+(?:\.\d+)?/g) || []).map(Number);
const angles = s => [...bare(s).matchAll(/∢([A-Z]+)/g)].map(m => m[1]); // השמות של הזוויות שכתובים בטקסט
const same = (a, b, e = 0.6) => Math.abs(a - b) <= e;
const WANT = {}, seenKinds = {}, answers = {};
// בדיוק תשובה אחת נכונה, והיא זו שמסומנת
const oneRight = (g, lv, ex, f) => { const ok = ex.choices.map((c, i) => (f(ex.choiceSvg ? c : bare(c), i) ? i : -1)).filter(i => i >= 0); if (ok.length !== 1 || ok[0] !== ex.correct) fail(g, lv, `right by the check: ${ok.map(i => (ex.choiceSvg ? i : ex.choices[i])).join(' | ') || 'none'}; by the site: ${ex.choiceSvg ? ex.correct : ex.choices[ex.correct]}`, ex); };
const says = (g, lv, ex, text) => oneRight(g, lv, ex, c => c === text);
const answer = (g, lv, ex, v) => { if (!same(ex.answer.valueOf(), v)) fail(g, lv, `answer ${ex.answer.toText()}, measured or computed here: ${Math.round(v * 100) / 100}`, ex); };
const clockGap = h => Math.min(h % 12, 12 - (h % 12)) * 30;
const HOUR = F => { const h = F.lines.find(l => l.cls === 'hand hour'), m = F.lines.find(l => l.cls === 'hand'); return [Math.round(turn(dirOf(h.p, h.q), 90) / 30) || 12, apart(dirOf(h.p, h.q), dirOf(m.p, m.q))]; }; // השעה והזווית, לפי המחוגים
const DIR = { מזרח: 0, 'צפון־מזרח': 45, צפון: 90, 'צפון־מערב': 135, מערב: 180, 'דרום־מערב': 225, דרום: 270, 'דרום־מזרח': 315 };

/* ======================================================================
   הכללים של כל סוג שאלה. F: הציור של השאלה, כמו שנקרא למעלה
   ====================================================================== */
const RULES = {
  name: {
    vertex: (r, ex, [F]) => { const [v, ...more] = Object.keys(F.pt).filter(n => F.rays(F.pt[n]).length === 2); if (more.length || Object.keys(F.pt).length !== 3) return 'the vertex is not clear'; r.says(v); },
    name: (r, ex, [F]) => r.right(c => F.is(F.wedges[0], c.slice(1))),
    crossName: (r, ex, [F]) => { const [p, q] = [...bare(ex.prompt).matchAll(/([A-Z])([A-Z]) (?:ו־|נפגשים)/g)].map(m => m.slice(1)); if (![p, q].every(([a, b]) => apart(dirOf(F.pt.H, F.pt[a]), dirOf(F.pt.H, F.pt[b])) > 179)) return 'the lines are not as the question says'; r.right(c => F.is(F.wedges[0], c.slice(1))); },
    fanName: (r, ex, [F]) => { if (F.rays(F.pt.O).length !== 3) return 'three lines expected'; r.right(c => F.is(F.wedges[0], c.slice(1))); },
    inTriangle: (r, ex, [F]) => r.right(c => F.is(F.wedges[0], c.slice(1))),
    other: (r, ex, [F]) => { const [n] = angles(ex.prompt); if (!F.is(F.wedges[0], n)) return 'the marked angle has another name'; r.right(c => c.slice(1) !== n && F.is(F.wedges[0], c.slice(1))); },
    same: (r, ex, [F]) => { const [n] = angles(ex.prompt), [, d, b, c] = bare(ex.prompt).match(/הנקודה ([A-Z]) נמצאת על הצלע ([A-Z])([A-Z])/); if (!onSeg([F.pt[b], F.pt[c]], F.pt[d], 1)) return 'the point is not on the side'; if (!F.is(F.wedges[0], n)) return 'the marked angle has another name'; r.right(c => F.is(F.of(n), c.slice(1))); },
    bigger: (r, ex, F) => { const [a, b] = F.map(f => f.wedges[0].size); r.says(same(a, b) ? 'הזוויות שוות' : a > b ? 'זווית 1' : 'זווית 2'); if (!same(a, b) && Math.abs(a - b) < 15) return 'too close to compare by eye'; },
    extreme: (r, ex, F) => { const s = F.map(f => f.wedges[0].size), k = s.indexOf(/הגדולה/.test(ex.prompt) ? Math.max(...s) : Math.min(...s)); if (s.some((a, i) => s.some((b, j) => i !== j && Math.abs(a - b) < 15))) return 'too close to compare by eye'; r.says(`זווית ${k + 1}`); },
    which: (r, ex, [F]) => { const w = F.of(angles(ex.prompt)[0]); r.says(`זווית ${w.t}`); },
    count: (r, ex, [F]) => { const n = F.rays(F.pt.O).length, l = ex.solution.flatMap(s => angles(s.t || '')).map(a => [...a].sort().join('')); r.answer((n * (n - 1)) / 2); if (new Set(l).size !== l.length || l.length !== (n * (n - 1)) / 2) return 'the solution does not list every angle once'; },
    made: (r, ex, [F]) => { const W = F.angle(angles(ex.prompt)[0]); r.right(c => { const [p, q] = angles(c).map(F.angle); return close(p.b, q.a) && close(p.a, W.a) && close(q.b, W.b) || close(q.b, p.a) && close(q.a, W.a) && close(p.b, W.b); }); },
    short: (r, ex, [F]) => { const v = angles(ex.prompt)[0], n = F.rays(F.pt[v]).length; if (!same(far(F.wedges[0].v, F.pt[v]), 0)) return 'another angle is marked'; r.right(c => (n === 2 ? /^כן, כי יש רק זווית אחת/ : /^לא, כי יש כמה זוויות/).test(c)); },
  },
  types: {
    look: (r, ex, [F]) => { const w = F.wedges[0]; if (w.sq !== (typeOf(w.size) === 'ישרה')) return 'a square only on a right angle'; for (const n of angles(ex.prompt)) if (!F.is(w, n)) return 'the marked angle has another name'; r.says(typeOf(w.size)); },
    words: (r, ex) => r.says(/קטנה מזווית ישרה/.test(ex.prompt) ? 'חדה' : /ריבוע קטן|פינה של דף/.test(ex.prompt) ? 'ישרה' : /גדולה מזווית ישרה, אבל קטנה/.test(ex.prompt) ? 'קהה' : /על קו ישר אחד/.test(ex.prompt) ? 'שטוחה' : null),
    picture: (r, ex) => { const t = ex.prompt.match(/זווית (\S+)\?/)[1]; r.right(c => { const w = figs(c)[0].wedges[0]; if (w.sq !== (typeOf(w.size) === 'ישרה')) throw new Error('a square only on a right angle'); return typeOf(w.size) === t; }); },
    clock: (r, ex, [F]) => { const [h, a] = HOUR(F); if (h !== nums(ex.prompt)[0]) return 'the clock shows another hour'; r.says(typeOf(a)); },
    findObtuse: (r, ex, [F]) => r.right(c => F.angle(c.slice(1)).size > 90.5),
    turn: (r, ex, [F]) => { const [a, b] = [...bare(ex.prompt).matchAll(/ל((?:צפון|דרום)(?:־(?:מזרח|מערב))?|מזרח|מערב)(?=[,. ])/g)].map(m => DIR[m[1]]), s = apart(a, b); if (!same(F.wedges[0].size, s) || ![a, b].every(d => F.lines.some(l => apart(dirOf(l.p, l.q), d) < 0.5))) return 'the picture shows other directions'; r.says(typeOf(s)); },
    cut: (r, ex, [F]) => { const l = F.wedges.filter(w => !w.sq || F.wedges.filter(q => q.size < w.size - 1).length < 2).map(w => typeOf(w.size)), all = /זווית שטוחה/.test(ex.prompt) ? 180 : 90, sum = F.wedges.map(w => w.size).filter((_, i) => i < 2).reduce((p, q) => p + q, 0); if (!same(sum, all, 1)) return 'the two parts do not make the whole angle'; const [p, q] = l; r.says(p === q ? `שתי זוויות ${{ חדה: 'חדות', ישרה: 'ישרות', קהה: 'קהות' }[p]}` : [p, q].sort().join() === ['חדה', 'קהה'].join() ? 'זווית חדה וזווית קהה' : null); },
    count: (r, ex, [F]) => { const t = /כמה זוויות קהות/.test(ex.prompt) ? 'קהה' : 'חדה', n = F.wedges.length; if (n !== F.lines.length || n !== (/במשולש/.test(ex.prompt) ? 3 : 4)) return 'not all the angles are marked'; r.answer(F.wedges.filter(w => typeOf(w.size) === t).length); },
    compare: (r, ex, [F]) => { const [q, n] = angles(ex.prompt); if (!F.of(q).sq) return 'the right angle is not marked'; r.says(typeOf(F.angle(n).size)); },
    claim: (r, ex) => { const s = ex.prompt.match(/"(.*)\."/)[1], ok = { 'כל זווית שגדולה מזווית ישרה היא זווית קהה': /^לא\. גם זווית שטוחה/, 'אם מאריכים את השוקיים של זווית חדה, היא יכולה להפוך לזווית קהה': /^לא\. הפתח לא משתנה/, 'כשמחלקים זווית ישרה לשתי זוויות, שתיהן חדות': /^כן\./, 'כשמניחים שתי זוויות חדות זו ליד זו, יוצאת תמיד זווית קהה': /^לא\. אם שתיהן קטנות, יוצאת זווית חדה/, 'כשמחלקים זווית קהה לשתי זוויות, שתיהן חדות': /^לא תמיד\. אפשר לחלק אותה לזווית ישרה ולזווית חדה/ }[s]; r.right(c => ok.test(c)); },
    hour: (r, ex) => { const t = ex.prompt.match(/היא זווית (\S+)\?/)[1]; r.right(c => typeOf(clockGap(nums(c)[0])) === t); },
    four: (r, ex, [F]) => { const t = /קהות/.test(ex.prompt) ? 'קהה' : 'חדה', l = F.wedges.filter(w => typeOf(w.size) === t).map(w => +w.t).sort(); if (F.wedges.length !== 4 || new Set(F.wedges.map(w => w.t)).size !== 4) return 'four numbered angles expected'; r.right(c => (/^כל ארבע/.test(c) ? l.length === 4 : nums(c).join() === l.join())); },
  },
  measure: {
    read: (r, ex, [F]) => r.answer(readOff(F)), readLeft: (r, ex, [F]) => r.answer(readOff(F)), readFive: (r, ex, [F]) => r.answer(readOff(F)),
    kindOf: (r, ex) => r.says(typeOf(nums(ex.prompt)[0])),
    fact: (r, ex) => r.answer({ 'בזווית ישרה': 90, 'בזווית שטוחה': 180, 'בסיבוב שלם': 360, 'ברבע סיבוב': 90, 'בחצי סיבוב': 180, 'בשתי זוויות ישרות ביחד': 180, 'בשלוש זוויות ישרות ביחד': 270 }[ex.prompt.match(/יש (.*)\?/)[1]]),
    guess: (r, ex, [F]) => { const s = F.wedges[0].size, l = ex.choices.map(c => nums(c)[0]); if (F.wedges[0].t) return 'the size is written'; if (l.some((a, i) => l.some((b, j) => i !== j && Math.abs(a - b) < 30))) return 'answers too close to guess'; r.right(c => same(nums(c)[0], s)); const t = bare(ex.solution.at(-2).t), lo = t.match(/גדולה מ־(\d+)/), hi = t.match(/קטנה מ־(\d+)/); if ((lo && s <= +lo[1]) || (hi && s >= +hi[1])) return 'the solution compares wrongly'; const o = l.filter(v => (!lo || v > +lo[1]) && (!hi || v < +hi[1])); if (o.length !== 1) return `the comparison leaves ${o.length} answers`; },
    clock: (r, ex, [F]) => { const [h, a] = HOUR(F); if (h !== nums(ex.prompt)[0]) return 'the clock shows another hour'; r.answer(a); },
    slice: (r, ex, [F]) => { const n = nums(ex.prompt)[0], w = F.wedges[0]; if (w.t !== '?' || F.rays([0, 0]).length !== n) return 'the pizza is cut into another number of slices'; r.answer(360 / n); if (!same(w.size, 360 / n)) return 'another angle is marked'; },
    eaten: (r, ex, [F]) => { const [n, k] = nums(ex.prompt), w = F.by('?'); if (F.rays([0, 0]).length !== n + 1 - k || !same(w.size, (360 / n) * k)) return 'the pizza does not fit the question'; r.answer((360 / n) * k); },
    between: (r, ex, [F]) => { const [a, b] = F.rays([0, 0]); if (a % 180 < 1 || b % 180 < 1) return 'one side is on 0'; const s = ['in', 'out'].map(q => Math.abs(F.scale(q, a) - F.scale(q, b))); if (s[0] !== s[1]) return 'the two rows give different angles'; r.answer(s[0]); },
    check: (r, ex, [F]) => { const said = nums(ex.prompt)[0], a = readOff(F); if (said !== a && said !== 180 - a) return 'a mistake that has no explanation'; r.right(c => (said === a ? /^אין טעות/ : /^יש טעות\. צריך לקרוא את המספר שבשורה השנייה/).test(c)); },
    rest: (r, ex, [F]) => { const a = nums(ex.prompt)[0]; if (!same(F.by(`${a}°`).size, a)) return 'the given angle is not drawn'; r.answer(F.by('?').size); r.answer(360 - a); },
    hour: (r, ex) => { const a = nums(ex.prompt)[0]; r.right(c => clockGap(nums(c)[0]) === a); },
  },
};
// הזווית לפי מד־הזווית: השוק שעל 0 קובעת את השורה, והמספר שבשורה הזו ליד השוק השנייה הוא הגודל
function readOff(F) { const R = F.rays([0, 0]); for (const row of ['in', 'out']) for (const [a, b] of [R, R.slice().reverse()]) if (F.scale(row, a) === 0 && F.scale(row, b) !== 0 && F.scale(row, b) !== 180) return F.scale(row, b); throw new Error('no side on 0'); }

/* ---------- שלבים 4 עד 11: מודדים בציור את מה ששואלים עליו ---------- */
const opp = (a, b, e = 1) => apart(a, b) > 180 - e;
// מה הקשר בין שתי זוויות, לפי המקום שלהן בלבד. tol: כמה מעלות הישרים יכולים לנטות, כשהם לא מקבילים
function relation(p, q, tol = 1) {
  if (far(p.v, q.v) < 1) return opp(p.a, q.a) && opp(p.b, q.b) ? 'קודקודיות' : (apart(p.b, q.a) < 1 && opp(p.a, q.b)) || (apart(q.b, p.a) < 1 && opp(q.a, p.b)) ? 'צמודות' : null;
  const t = dirOf(p.v, q.v), along = [p.a, p.b].some(d => apart(d, t) < 1 || opp(d, t));
  return along && apart(p.a, q.a) < tol && apart(p.b, q.b) < tol ? 'מתאימות' : opp(p.a, q.a, tol) && opp(p.b, q.b, tol) && [p.a, p.b].some(d => apart(d, t) < 1) ? 'מתחלפות' : null;
}
const isX = s => s != null && /x/.test(s), parseX = s => { const m = bare(s).match(/^(\d*)x(?: \+ (\d+))?$/); if (!m) throw new Error('cannot read ' + s); return [+(m[1] || 1), +(m[2] || 0)]; };
// הערך של x, לפי הזוויות שבציור. כל הזוויות צריכות לתת אותו x
function xOf(F) { const l = F.wedges.filter(w => isX(w.t)).map(w => { const [k, c] = parseX(w.t); return [(w.size - c) / k, 0.6 / k]; }); if (!l.length) throw new Error('no x in the picture'); const v = Math.round(l.reduce((b, q) => (q[1] < b[1] ? q : b))[0]); if (l.some(([x, e]) => Math.abs(x - v) > e)) throw new Error('different values of x in the picture: ' + l.map(q => q[0].toFixed(1))); return v; }
// השאלה הרגילה: "מה הגודל של ∢ABC?", או "הזווית שמסומנת בסימן שאלה"
const askOf = ex => { const s = bare(ex.prompt).split(/(?<=[.\n]) ?/).filter(p => /\?/.test(p)).pop(); return angles(s)[0]; };
const size = (r, ex, F) => {
  const n = askOf(ex), q = F[0].by('?'), m = n && F[0].angle(n);
  if (!n && !q) return 'nothing is asked in the picture';
  if (n && q && !F[0].is(q, n)) return `the question mark is not in the angle ${n}`;
  r.answer((m || q).size);
  if (n && F[0].wedges.some(w => F[0].is(w, n) && /^\d+°$/.test(w.t || ''))) return 'the answer is written in the picture';
};
const pickX = (r, ex, F) => { const n = askOf(ex); r.answer(n ? F[0].angle(n).size : xOf(F[0])); };
const sumIs = (r, ex, total) => { const l = nums(ex.prompt), s = l.reduce((a, b) => a + b); r.right(c => (s === total ? /^כן, כי הסכום/.test(c) && nums(c)[0] === s : /^לא, כי הסכום/.test(c) && nums(c)[0] === s)); };
const ofTwo = F => { const l = F.wedges; if (l.length !== 2) throw new Error('two marked angles expected'); return l; };
const cornerSum = F => { const n = F.lines.filter(l => !l.cls).length; return { n, sum: 180 * (n - 2), tri: F.lines.filter(l => l.cls === 'dash').length + 1 }; };

Object.assign(RULES, {
  parts: {
    sum: size, diff: size, right: size, half: size, whole: size, three: size, equal: size, overlap: size, halfPlus: size, twice: size,
    isHalf: (r, ex, [F]) => { const [ac, ab] = angles(ex.prompt), b = bare(ex.prompt).match(/הקו O([A-Z]) חוצה/)[1], bc = [...ac].find(c => c !== 'O' && c !== ab[0]), rest = F.angle(`${b}O${bc}`).size, half = same(F.angle(ab).size, rest); r.right(c => (half ? /^כן, כי גם/ : /^לא, כי ∢/).test(c) && same(nums(c)[0], rest)); if (!half && Math.abs(F.angle(ab).size - rest) < 5) return 'too close to equal'; },
  },
  adjacent: {
    next: size, three: size, right: size, half: size,
    picture: (r, ex) => r.right(c => relation(...ofTwo(figs(c)[0])) === 'צמודות'),
    which: (r, ex, [F]) => { const n = askOf(ex); if (!F.is(F.wedges[0], n)) return 'the marked angle has another name'; r.right(c => relation(F.angle(n), F.angle(c.slice(1))) === 'צמודות'); },
    type: (r, ex) => { const n = nums(ex.prompt)[0], t = n != null ? typeOf(180 - n) : { חדה: 'קהה', קהה: 'חדה', ישרה: 'ישרה' }[ex.prompt.match(/היא זווית (\S+)\./)[1]]; r.says(t); },
    times: (r, ex, F) => { const k = nums(ex.prompt)[0], [p, q] = F[0].wedges.map(w => w.size).sort((a, b) => a - b); if (relation(...F[0].wedges) !== 'צמודות' || Math.abs(q - k * p) > 1) return 'the picture does not fit the question'; r.answer(/הזווית הגדולה\?/.test(ex.prompt) ? q : p); r.answer(((180 / (k + 1)) * (/הזווית הגדולה\?/.test(ex.prompt) ? k : 1))); if (!same(F[0].by('?').size, ex.answer.valueOf())) return 'the question mark is in the other angle'; },
    more: (r, ex, F) => { const e = nums(ex.prompt)[0], big = /הזווית הגדולה\?/.test(ex.prompt); if (relation(...F[0].wedges) !== 'צמודות') return 'the angles are not adjacent'; r.answer((180 - e) / 2 + (big ? e : 0)); if (!same(F[0].by('?').size, ex.answer.valueOf())) return 'the question mark is in the other angle'; },
    line: (r, ex, [F]) => { const s = F.wedges.map(w => w.size).reduce((a, b) => a + b), t = F.wedges.map(w => parseInt(w.t)).reduce((a, b) => a + b); if (!same(s, t, 1)) return 'the picture does not fit the numbers'; r.right(c => (t === 180 ? /^כן, כי שתי הזוויות הן ביחד/ : /^לא, כי שתי הזוויות הן ביחד/).test(c) && nums(c)[0] === t); },
  },
  vertical: {
    opposite: size, around: size, either: size, threeLines: size, sum: size, withRight: size,
    which: (r, ex, [F]) => { const w = F.by('1'); r.right(c => relation(w, F.by(String(nums(c)[0]))) === 'קודקודיות'); },
    relation: (r, ex, [F]) => { const t = relation(...ofTwo(F)); r.right(c => (t ? new RegExp(`^הן ${t}, `) : /^הן לא קודקודיות ולא צמודות$/).test(c)); },
    all: (r, ex, [F]) => checkBoxesQ(r.g, r.lv, ex, [2, 3, 4].map(n => Math.round(F.by(String(n)).size))) || (nums(ex.prompt)[1] !== Math.round(F.by('1').size) ? 'angle 1 is drawn differently' : ''),
    real: (r, ex, [F]) => { const [p, q] = ofTwo(F), t = relation(p, q), side = apart(p.b, q.a) < 1 || apart(q.b, p.a) < 1; r.right(c => (t === 'קודקודיות' ? /^כן\./ : side ? /^לא\. הן נמצאות זו ליד זו/ : /^לא\. אחד הקווים מתכופף/).test(c)); },
  },
  triangle: {
    third: size, right: size, outside: size, fromOutside: size, bow: size, split: size,
    words: (r, ex) => { const [a, b] = nums(ex.prompt), all = angles(ex.prompt); if (new Set(all).size !== 3 || all[2] !== askOf(ex)) return 'three different angles expected'; r.answer(180 - a - b); },
    possible: (r, ex) => sumIs(r, ex, 180),
    times: (r, ex, F) => { const m = size(r, ex, F); if (m) return m; const v = angles(ex.prompt).map(l => F[0].angle(l).size), [p, q] = nums(ex.prompt), eq = /שוות/.test(ex.prompt); if (!same(v[0] + v[1] + v[2], 180, 1)) return 'the three angles do not make 180'; if (!(eq ? same(v[0], v[1]) && same(v[2], p * v[0], 1.5) : same(v[0], p * v[1], 1.5) && same(v[2], q * v[3], 2))) return 'the picture does not fit the text'; },
    mistake: (r, ex) => { const [a, b] = nums(ex.prompt), l = readLines(ex.visual).map(s => s.replace(/°/g, '')), ok = [a + b, 180 - a - b], bad = l.map(s => { const [p, q] = s.split('='); return [close(ev(p), +q), +q]; }), n = !bad[0][0] || bad[0][1] !== ok[0] ? 1 : !/^180 /.test(l[1]) || !bad[1][0] ? 2 : 0; if (!l[0].startsWith(`${a} + ${b}`)) return 'the lines do not fit the question'; r.right(c => (n ? c === `יש טעות בשורה ${n}` : /^אין טעות/.test(c))); },
    kinds: (r, ex) => { const s = bare(ex.prompt), ok = { 'במשולש יש זווית ישרה. אילו זוויות הן שתי האחרות?': /^שתיהן חדות$/, 'במשולש יש זווית קהה. אילו זוויות הן שתי האחרות?': /^שתיהן חדות$/, 'האם יכולות להיות במשולש שתי זוויות ישרות?': /^לא, כי אז לא נשאר כלום/, 'האם יכולות להיות במשולש שתי זוויות קהות?': /^לא, כי שתי זוויות קהות הן ביחד יותר מ־180°/, 'האם כל שלוש הזוויות של משולש יכולות להיות חדות?': /^כן\. למשל, זוויות של 50°, 60° ו־70°/ }[s]; r.right(c => ok.test(c)); },
  },
  isosceles: {
    other: size, equi: size, top: size, base: size, outside: size, double: size, kite: size, house: size,
    equal: (r, ex, [F]) => { const L = Object.keys(F.pt), a = Object.fromEntries(L.map(l => [l, F.angle(l).size])); r.right(c => { const l = angles(c); return (l.length ? l : L).every(x => same(a[x], a[(l.length ? l : L)[0]])) && (l.length ? true : L.length === 3); }); },
    isIt: (r, ex) => { const [x, y] = nums(ex.prompt), z = 180 - x - y, yes = x === y || y === z || x === z; r.right(c => (yes ? /^כן, כי הזווית השלישית היא/ : /^לא, כי הזווית השלישית היא/).test(c) && nums(c)[0] === z); },
    mistake: (r, ex, [F]) => { const t = nums(ex.prompt)[0], l = readLines(ex.visual).map(s => s.replace(/°/g, '')), ok = l[0] === `180 - ${t} = ${180 - t}` && l[1] === `${180 - t} : 2 = ${(180 - t) / 2}`, twice = l[0] === `2 * ${t} = ${2 * t}` && l[1] === `180 - ${2 * t} = ${180 - 2 * t}`; if (!ok && !twice) return 'a calculation that is not one of the two'; if (!same(F.angle(angles(ex.prompt)[1]).size, (180 - t) / 2)) return 'the picture does not fit'; r.right(c => (ok ? /^אין טעות/ : /^יש טעות\. הזווית ∢[A-Z] היא לא אחת משתי הזוויות השוות/).test(c)); },
    two: (r, ex) => { const a = nums(ex.prompt)[0], want = [[(180 - a) / 2, (180 - a) / 2], [a, 180 - 2 * a]].map(String).sort(); r.right(c => { const n = nums(c), l = []; for (let i = 0; i < n.length; i += 2) l.push(String([n[i], n[i + 1]])); return l.sort().join(';') === want.join(';'); }); },
  },
  quad: {
    fourth: size, rights: size, pair: size, outside: size, diagonal: size, pentagon: size,
    three: (r, ex, [F]) => { const l = angles(ex.prompt).map(n => F.angle(n).size); if (l.some(v => !same(v, l[0])) || !same(F.by('?').size, l[0])) return 'the three angles are not equal in the picture'; r.answer(l[0]); },
    possible: (r, ex) => sumIs(r, ex, 360),
    triangles: (r, ex, [F]) => { const { n, sum, tri } = cornerSum(F), word = { 5: 'חמש', 6: 'שש', 7: 'שבע', 8: 'שמונה' }[n]; if (tri !== n - 2 || !ex.prompt.includes(`יש ${word} צלעות`)) return 'the picture does not fit the text'; r.answer(sum); },
    wrong: (r, ex, [F]) => { const [k, , v] = nums(ex.prompt.split('\n')[1]), lines = F.lines.filter(l => l.cls === 'dash').length; if ((lines === 1 ? 2 : 4) !== k || v !== k * 180) return 'the picture does not fit the calculation'; r.right(c => (v === 360 ? /^אין טעות/ : /^יש טעות\. הזוויות שמסביב לנקודה/).test(c)); },
  },
  parallel: {
    corr: (r, ex, F) => two10(r, ex, F, 'מתאימות'), alt: (r, ex, F) => two10(r, ex, F, 'מתחלפות'), twoStep: size, between: size, zigzag: size, side: size, cut: size,
    streets: (r, ex, F) => two10(r, ex, F, /מתחלפות/.test(JSON.stringify(ex.solution)) ? 'מתחלפות' : 'מתאימות'),
    which: (r, ex, [F]) => r.right(c => relation(F.by('1'), F.by(String(nums(c)[0]))) === 'מתאימות'),
    whichAlt: (r, ex, [F]) => r.right(c => relation(F.by('1'), F.by(String(nums(c)[0]))) === 'מתחלפות'),
    relation: (r, ex, [F]) => { const t = relation(...ofTwo(F)); r.right(c => c.startsWith(`הן זוויות ${t}, `)); },
    isPar: (r, ex, [F]) => { const [p, q] = ofTwo(F), t = relation(p, q, 9), eq = p.t === q.t; if (!t) return 'the angles are neither corresponding nor alternate'; r.right(c => c === (eq ? `כן, כי הזוויות ה${t} שוות` : `לא, כי הזוויות ה${t} לא שוות`)); if (!eq && Math.abs(p.size - q.size) < 4.5) return 'too close to parallel'; },
    claim: (r, ex, [F]) => { const [p, q] = ofTwo(F), par = same(...F.lines.slice(0, 2).map(l => dirOf(l.p, l.q)), 0.4), t = relation(p, q, 16); if (par === /לא מקבילים/.test(ex.prompt)) return 'the lines are not as the question says'; r.right(c => (t !== 'מתאימות' ? /^יש טעות\. הן לא זוויות מתאימות$/ : par ? /^אין טעות/ : /^יש טעות\. הן זוויות מתאימות, אבל הן לא שוות/).test(c)); },
  },
  withX: {
    adj: pickX, adjTwo: pickX, vert: pickX, tri: pickX, triTimes: pickX, isoX: pickX, rightSplit: pickX, adjPlus: pickX, vertBoth: pickX, quadX: pickX,
    parX: (r, ex, [F]) => { const t = relation(...ofTwo(F)), x = xOf(F); if (!t) return 'the angles are neither corresponding nor alternate'; r.answer(/מה הגודל של כל אחת/.test(ex.prompt) ? F.wedges[0].size : x); },
    whichEq: (r, ex, [F]) => { const x = xOf(F); r.right(c => { const [p, q] = c.split('='); return Math.abs(ev(p, { x }) - ev(q, { x })) < 0.01; }); },
    story: (r, ex) => { const s = bare(ex.prompt), n = nums(s); r.answer(/^במשולש, הזווית הגדולה/.test(s) ? ((180 - n[1]) / (n[0] + 1)) * n[0] : /^שתי זוויות הן צמודות/.test(s) ? (180 + n[0]) / 2 : /^במשולש שווה שוקיים/.test(s) ? (180 / (2 * n[0] + 1)) * (/הזווית השלישית\?/.test(s) ? 1 : n[0]) : !/עוגה עגולה/.test(s) ? NaN : /שתי הפרוסות האחרות שוות/.test(s) ? (360 / (2 * n[0] + 1)) * n[0] : /שתי פרוסות שוות/.test(s) ? (360 / (n[0] + 2)) * n[0] : (360 / (1 + n[0] + n[1])) * n[1]); },
    mistake: (r, ex, [F]) => { const x = xOf(F), n = askOf(ex) || angles(ex.prompt)[0], said = nums(ex.prompt)[0], l = readLines(ex.visual), T = +l[0].split('=')[1], right = Math.round(F.angle(n).size); r.right(c => (T !== 180 ? /^יש טעות במשוואה/ : said === right ? /^אין טעות$/ : /^יש טעות בתשובה/).test(c)); if (T === 180 && said !== right && said !== x) return 'a mistake that has no explanation'; if (chainSlips(l.map(m => ({ m }))).length) return 'the written solution does not fit its own equation'; },
  },
});
function two10(r, ex, [F], want) { const t = relation(...ofTwo(F)); if (t !== want) return `the marked angles are ${t}, not ${want}`; return size(r, ex, [F]); }

/* ======================================================================
   המשפטים: כל טענה על זווית שיש לה שם נבדקת בציור של השאלה (ואם אין, בציור שבפתרון)
   ====================================================================== */
const A1 = '∢([A-Z]{3}|[A-Z])', AND = ' (?:ו־|ואת |ועוד )', silent = {};
const SAYS = [
  [`${A1}(?: היא| הוא|, שהיא|, היא) (\\d+)°`, (F, a, n) => same(F.angle(a).size, +n)],
  [`${A1}${AND}${A1}(?: שוות| קודקודיות)?, ולכן כל אחת מהן היא (\\d+)°`, (F, a, b, n) => [a, b].every(x => same(F.angle(x).size, +n))],
  [`${A1}${AND}${A1} (קודקודיות|צמודות|מתחלפות|מתאימות)`, (F, a, b, t) => relation(F.angle(a), F.angle(b)) === t],
  [`${A1}${AND}${A1} נמצאות זו מול זו`, (F, a, b) => relation(F.angle(a), F.angle(b)) === 'קודקודיות'],
  [`${A1}${AND}${A1} נמצאות זו ליד זו`, (F, a, b) => relation(F.angle(a), F.angle(b)) === 'צמודות'],
  [`${A1}(?:, זו|,)? (קודקודית|צמודה|מתאימה|מתחלפת) ל־${A1}`, (F, a, t, b) => relation(F.angle(a), F.angle(b)) === { קודקודית: 'קודקודיות', צמודה: 'צמודות', מתאימה: 'מתאימות', מתחלפת: 'מתחלפות' }[t]],
  [`${A1}${AND}${A1}(?: נמצאות מול הצלעות השוות, ולכן הן| הן|) שוות`, (F, a, b) => same(F.angle(a).size, F.angle(b).size)],
  [`${A1}, ${A1}${AND}${A1} שוות`, (F, ...l) => l.every(x => same(F.angle(x).size, F.angle(l[0]).size))],
  [`${A1}, ${A1}${AND}${A1} נמצאות על קו ישר אחד`, (F, ...l) => same(l.reduce((s, x) => s + F.angle(x).size, 0), 180, 1)],
  [`${A1}(?: מורכבת|, שמורכבת) מ־${A1} ומ־${A1}`, (F, w, a, b) => same(F.angle(w).size, F.angle(a).size + F.angle(b).size)],
  [`${A1}${AND}${A1} הן ביחד (\\d+)°`, (F, a, b, n) => same(F.angle(a).size + F.angle(b).size, +n, 1)],
  [`(?:הקו|השוק) O([A-Z]) (?:חוצה|מחלק) את (?:הזווית )?${A1}(?: לשתי זוויות שוות)?(?=[.,\\n: ])`, (F, m, w) => { const q = F.angle(w), d = dirOf(F.pt.O, F.pt[m]); return same(turn(q.a, d), q.size / 2); }],
  [`${A1} היא \\d+°\\. הקו O([A-Z]) חוצה אותה`, (F, w, m) => { const q = F.angle(w); return same(turn(q.a, dirOf(F.pt.O, F.pt[m])), q.size / 2); }],
  [`${A1} (?:היא זווית )?ישרה`, (F, a) => same(F.angle(a).size, 90)],
  [`הזווית הישרה ${A1}`, (F, a) => same(F.angle(a).size, 90)],
  [`(?:^|[ .])([A-Z])([A-Z]) הוא קו ישר`, (F, p, q) => straight(F, p, q)],
  [`הקווים(?: הישרים)? ([A-Z])([A-Z]) ו־([A-Z])([A-Z]) נפגשים בנקודה ([A-Z])`, (F, a, b, c, d, o) => straight(F, a, b) && straight(F, c, d) && [[a, b], [c, d]].every(([p, q]) => onSeg([F.pt[p], F.pt[q]], F.pt[o], 1))],
  [`(?:^|[ .])([A-Z])([A-Z]) ו־([A-Z])([A-Z]) הם קווים ישרים`, (F, a, b, c, d) => straight(F, a, b) && straight(F, c, d)],
  [`(?:הצלעות|גם הצלעות) ([A-Z])([A-Z]) ו־([A-Z])([A-Z]) שוות`, (F, a, b, c, d) => side(F, a, b).tick && side(F, a, b).tick === side(F, c, d).tick],
  [`הצלעות ([A-Z])([A-Z]), ([A-Z])([A-Z]) ו־([A-Z])([A-Z]) שוות`, (F, a, b, c, d, e, f) => new Set([side(F, a, b).tick, side(F, c, d).tick, side(F, e, f).tick]).size === 1 && side(F, a, b).tick],
  [`(?:הצלעות|הישרים) ([A-Z])([A-Z]) ו־([A-Z])([A-Z]) מקבילות?(?:ים)?`, (F, a, b, c, d) => parallel(F, a, b, c, d)],
  [`הקו ([A-Z])([A-Z]) מקביל לצלע ([A-Z])([A-Z])`, (F, a, b, c, d) => parallel(F, a, b, c, d)],
  [`הצלע ([A-Z])([A-Z]) (?:ממשיכה )?עד הנקודה ([A-Z])`, (F, a, b, c) => onSeg([F.pt[a], F.pt[c]], F.pt[b], 1) && straight(F, a, c)],
  [`הנקודה ([A-Z]) נמצאת על הצלע ([A-Z])([A-Z])`, (F, d, b, c) => onSeg([F.pt[b], F.pt[c]], F.pt[d], 1)],
  [`(?:במשולש|המשולש) ([A-Z])([A-Z])([A-Z])`, (F, a, b, c) => [[a, b], [b, c], [a, c]].every(([p, q]) => straight(F, p, q))],
  [`(?:במרובע|המרובע) ([A-Z])([A-Z])([A-Z])([A-Z])`, (F, a, b, c, d) => [[a, b], [b, c], [c, d], [a, d]].every(([p, q]) => straight(F, p, q))],
  [`הישרים a ו־b (לא )?מקבילים`, (F, no) => { const [p, q] = F.lines.map(l => dirOf(l.p, l.q)), d = Math.min(apart(p, q), apart(p + 180, q)); return no ? d > 4.5 : d < 0.4; }],
  [`הסימון מתחיל בקו שעובר דרך ([A-Z]) ונגמר בקו שעובר דרך ([A-Z])`, (F, p, q) => { const w = F.wedges[0], d = [p, q].map(x => dirOf(w.v, F.pt[x])); return d.some(x => apart(x, w.a) < 1) && d.some(x => apart(x, w.b) < 1); }],
  [`הזווית שליד ([A-Z]) פתוחה יותר מפינה של דף`, (F, a) => F.angle(a).size > 90.5],
].map(([re, f]) => [new RegExp(re, 'g'), f]);
const straight = (F, p, q) => { const [P, Q] = [F.pt[p], F.pt[q]]; if (!P || !Q) throw new Error(`no points ${p}, ${q} in the picture`); let at = P; for (let i = 0; i < 6; i++) { if (far(at, Q) < 1) return true; const d = dirOf(at, Q), next = F.lines.flatMap(l => [[l.p, l.q], [l.q, l.p]]).filter(([u, v]) => (far(u, at) < 1 || onSeg([u, v], at, 1)) && far(v, at) > 1 && apart(dirOf(at, v), d) < 0.7).sort((u, v) => far(v[1], at) - far(u[1], at))[0]; if (!next) return false; if (onSeg([next[0], next[1]], Q, 1)) return true; at = next[1]; } return false; };
const side = (F, a, b) => { const l = F.lines.find(l => (far(l.p, F.pt[a]) < 1 && far(l.q, F.pt[b]) < 1) || (far(l.p, F.pt[b]) < 1 && far(l.q, F.pt[a]) < 1)); if (!l) throw new Error(`no side ${a}${b}`); return l; };
const parallel = (F, a, b, c, d) => { const [p, q] = [dirOf(F.pt[a], F.pt[b]), dirOf(F.pt[c], F.pt[d])]; return Math.min(apart(p, q), apart(p + 180, q)) < 0.4; };
// הטענות על שתי הזוויות המסומנות, כשאין להן שמות
const MARKED = [[/אלה זוויות (מתאימות|מתחלפות|צמודות)/, 1], [/הזוויות (מתאימות|מתחלפות|צמודות)(?:,| והישרים)/, 1], [/לכן הן (קודקודיות|צמודות)/, 1]];
function sentences(g, lv, ex, F) {
  const all = strings({ ...ex, choices: [] });
  for (const s0 of all) for (const s1 of bare(s0).split('\n')) {
    if (/^האם /.test(s1)) continue;
    const s = s1.replace(/"[^"]*"/g, '""');
    let left = s, hit = false;
    for (const [re, f] of SAYS) for (const m of s.matchAll(re)) {
      if (!F) continue;
      hit = true; left = left.replace(m[0], '~');
      let ok; try { ok = f(F, ...m.slice(1)); } catch (e) { fail(g, lv, `cannot check "${m[0]}": ${e.message}`, ex); continue; }
      if (!ok) fail(g, lv, `not true in the picture: "${m[0]}"`, ex);
    }
    if (F && F.wedges.length === 2 && !/כש|אם |לא /.test(s) && g !== 'name') for (const [re] of MARKED) { const m = s.match(re); if (m) { hit = true; const t = relation(...F.wedges, 16); if (t !== m[1]) fail(g, lv, `the marked angles are ${t}, the text says ${m[1]}`, ex); } }
    if (STATS && /∢|צמוד|קודקודי|מתאימ|מתחלפ|מקביל|שוות/.test(left) && !/\?$/.test(left)) { const key = left.replace(/∢[A-Z]+/g, '∢').replace(/\b[A-Z]+\b/g, 'L').replace(/\d+/g, 'N'); (silent[g] ||= new Map()).set(key, (silent[g].get(key) || 0) + 1); }
  }
}

/* ---------- כל מספר בחישוב נמצא בשאלה או בציור, או שחישבו אותו קודם ---------- */
const FREE = [1, 2, 3, 90, 180, 360];
function sources(g, lv, ex, F) {
  const have = new Set([...FREE, ...nums(ex.prompt), ...(F || []).flatMap(f => [...f.wedges.flatMap(w => (w.t ? nums(w.t) : [])), ...(f.wedges.some(w => w.sq) ? [90] : [])])]);
  for (const st of ex.solution) {
    for (const s of [st.t, st.ok]) for (const n of nums(s || '')) if (st.t && /(\d+) (?:חלקים|משולשים|רווחים|זוויות)/.test(bare(s))) have.add(n);
    if (!st.m || !/=/.test(st.m)) continue;
    if (/x/.test(st.m)) { nums(st.m).forEach(n => have.add(n)); continue; }
    const [p, q] = st.m.split('=');
    for (const n of nums(p)) if (!have.has(n)) fail(g, lv, `${n} in "${st.m}" was not given and not computed before`, ex);
    nums(q).forEach(n => have.add(n));
  }
}

/* ---------- ההודעות על טעויות נפוצות: המספר באמת מתאים למה שכתוב בהודעה ---------- */
const pairs = l => l.flatMap((a, i) => l.slice(i + 1).map(b => [a, b]));
const MSG = [
  [/זה הסכום של שתי הזוויות (?:הידועות|השוות)\. עכשיו/, (v, q) => pairs(q.known).some(([a, b]) => a + b === v) || q.known.some(a => 2 * a === v)],
  [/זה הסכום של שלוש הזוויות הידועות/, (v, q) => q.known.reduce((a, b) => a + b, 0) === v],
  [/זה הסכום של ארבע הזוויות הידועות/, (v, q) => q.known.reduce((a, b) => a + b, 0) === v],
  [/^הורדתם רק זווית אחת/, (v, q) => [180, 360, ...q.known].some(t => q.all.some(a => t - a === v))],
  [/^הורדתם רק שתי זוויות/, (v, q) => pairs(q.known).some(([a, b]) => 360 - a - b === v)],
  [/^חיברתם רק שתי זוויות/, (v, q) => pairs(q.known).some(([a, b]) => a + b === v)],
  [/זה הגודל של הזווית הצמודה|זה הגודל של הזוויות שליד הזווית הידועה/, (v, q) => v === 180 - q.a],
  [/^חיסרתם\./, (v, q) => pairs(q.known).some(([a, b]) => Math.abs(a - b) === v)],
  [/^חיברתם\./, (v, q) => pairs([...q.known, 90]).some(([a, b]) => a + b === v)],
  [/^כפלתם ב־2/, (v, q) => q.known.some(a => 2 * a === v)],
  [/^חילקתם ב־2\.(?! אבל)/, (v, q) => q.known.some(a => a === 2 * v)],
  [/הן ביחד 180 מעלות, ולא 360/, (v, q) => q.x || q.known.some(a => 360 - a === v) || pairs(q.known).some(([a, b]) => 360 - a - b === v)],
  [/זווית ישרה היא 90 מעלות, ולא 180/, (v, q) => q.x || q.known.some(a => 180 - a === v)],
  [/^שכחתם להוריד (?:גם )?את הזווית הישרה/, (v, q) => q.a + 90 === v],
  [/^זה הערך של x\./, (v, q) => v === q.x], [/^זה הגודל של הזווית\. השאלה היא על x/, (v, q) => q.sizes.some(s => same(s, v))],
  [/^זה הסכום של שלוש הזוויות ביחד/, v => v === 180],
];
const messages = {};
function feedback(g, lv, ex, F) {
  const pic = (F || []).flatMap(f => f.wedges.flatMap(w => (w.t && !isX(w.t) ? nums(w.t) : w.sq ? [90] : []))), text = nums(ex.prompt), all = [...text, ...pic, ...ex.solution.flatMap(s => nums(s.m || ''))];
  const q = { a: ex.answer.valueOf(), all, sizes: (F || []).flatMap(f => f.wedges.map(w => w.size)), x: F && F[0] && F[0].wedges.some(w => isX(w.t)) ? xOf(F[0]) : null };
  for (const k of ex.known || []) {
    const v = k.v.valueOf(), msg = bare(k.msg); let hit = false;
    for (const [re, f] of MSG) if (re.test(msg)) { hit = true; if (![pic, text, [...text, ...pic]].some(known => f(v, { ...q, known }))) fail(g, lv, `the message does not fit ${v}: ${msg}`, ex); break; }
    // "זו (רק) הזווית ABC", "זו הזווית שבין A ל־B": מודדים
    const m = msg.match(/(?:זו|זה הגודל של)(?: רק)?(?: הזווית)?(?: הצמודה,)? ([A-Z]{3}|[A-Z])(?=[,. ])/), b = msg.match(/הזווית שבין ([A-Z]) ל־([A-Z])/), w = msg.match(/^זו כל הזווית שליד ([A-Z])/), e = msg.match(/^זה (?:הגודל של הזווית|הערך של) (\d*x)/);
    const name = m ? m[1] : b ? `${b[1]}O${b[2]}` : null;
    if (name && F) { hit = true; if (!same(F[0].angle(name).size, v)) fail(g, lv, `the message says that ${name} is ${v}`, ex); }
    if (w && F) { hit = true; const d = F[0].rays(F[0].pt[w[1]]), s = Math.max(...pairs(d).map(([p, r]) => apart(p, r))); if (!same(s, v)) fail(g, lv, `the whole angle at ${w[1]} is ${s}, not ${v}`, ex); }
    if (e && q.x != null) { hit = true; if ((parseInt(e[1]) || 1) * q.x !== v) fail(g, lv, `the message says that ${e[1]} is ${v}`, ex); }
    if (STATS && !hit) { const key = msg.replace(/\b[A-Z]+\b/g, 'L').replace(/\d+/g, 'N'); (messages[g] ||= new Map()).set(key, (messages[g].get(key) || 0) + 1); }
  }
}

/* ======================================================================
   הרצה
   ====================================================================== */
const NO_MEASURE = new Set(['name', 'types', 'measure']); // בשלבים האלה אין חישוב עם נתונים שנמצאים בציור
function each(g, lv, ex) {
  const k = ex.check.k, rule = RULES[g]?.[k];
  (seenKinds[g] ||= new Set()).add(k);
  if (!rule) return fail(g, lv, 'no rule for the kind ' + k, ex);
  // כל הציורים: של השאלה, של התשובות ושל הפתרון
  const V = ex.visual ? figs(ex.visual) : [], S = ex.solution.flatMap(s => (s.svg ? figs(s.svg) : [])), C = ex.choiceSvg ? ex.choices.flatMap(figs) : [];
  for (const [where, l] of [['question', V], ['solution', S], ['choices', C]]) for (const F of l) if (F.bad.length) fail(g, lv, `picture of the ${where}, ${k}: ${F.bad[0]}`, ex);
  // הטקסט שקוראים בקול לא מגלה את התשובה
  if (V.length && ex.kind !== 'choice' && !/^read|between/.test(k) && !ex.boxes) { const a = String(ex.answer.valueOf()), aria = (ex.visual.match(/aria-label="([^"]*)"/g) || []).join(' '), told = [...nums(ex.prompt), ...V.flatMap(f => f.wedges.flatMap(w => nums(w.t || '')))]; if (new RegExp(`(^|\\D)${a} מעלות`).test(aria) && !told.includes(+a)) fail(g, lv, 'the description of the picture gives the answer', ex); }
  let given = false;
  const r = { g, lv, right: f => { given = true; oneRight(g, lv, ex, f); }, says: t => { given = true; says(g, lv, ex, t); }, answer: v => { given = true; answer(g, lv, ex, v); } };
  let slip; try { slip = rule(r, ex, V); } catch (e) { slip = 'cannot check: ' + e.message; }
  if (slip) fail(g, lv, `${k}: ${slip}`, ex);
  if (!given && !ex.boxes && !slip) fail(g, lv, `${k}: the rule did not check the answer`, ex);
  if (ex.kind === 'choice') { if (!checkChoiceList(g, lv, ex)) return; const key = `${g}.${k}`, a = ex.choiceSvg ? 'picture' : bare(ex.choices[ex.correct]).replace(/\b[A-Z]+\b/g, 'L').replace(/\d+/g, 'N'); (answers[key] ||= new Map()).set(a, (answers[key].get(a) || 0) + 1); }
  else if (!ex.boxes) checkNumber(g, lv, ex, { whole: true, max: 1080 });
  if (ex.kind === 'choice') { const all = ex.solution.map(s => s.t || s.m || s.ok || '').join(' '); for (const [n] of String(ex.choices[ex.correct]).matchAll(/∢[A-Z]{1,3}/g)) if (!all.includes(n)) fail(g, lv, `${k}: the solution does not use the name that is in the right choice, ${n}`, ex); }
  checkNumbers(g, lv, ex);
  const F = V.length ? V : S;
  sentences(g, lv, ex, F.length === 1 || !ex.visual ? F[0] : V[0]);
  if (ex.kind !== 'choice' && !ex.boxes) { if (!NO_MEASURE.has(g) && ex.visual) sources(g, lv, ex, V); if (g !== 'measure' && g !== 'types' && g !== 'name') feedback(g, lv, ex, V); }
  if (g === 'withX') { // המשוואה הראשונה נכונה, וכל שורה באה מזו שלפניה
    const eqs = ex.solution.filter(s => s.m && /x/.test(s.m) && /=/.test(s.m)), bad = chainSlips(ex.solution); if (bad.length) fail(g, lv, bad[0], ex);
    if (V.length && k !== 'mistake') { const x = xOf(V[0]); for (const s of eqs) { const [p, q] = s.m.split('='); if (Math.abs(ev(p, { x }) - ev(q, { x })) > 0.01) fail(g, lv, `${s.m} is not true for x = ${x}, which the picture shows`, ex); } }
    if (/°/.test(eqs.map(s => s.m).join())) fail(g, lv, 'a degree sign inside an equation', ex);
  }
}
run({ GEN, TEST_PLAN, UNIT }, each);
// כל סוגי השאלות יצאו, ולאף סוג של שאלה עם אפשרויות אין תמיד אותה תשובה
let more = 0; const say = m => { more++; console.log('FAIL ' + m); };
for (const [g, K] of Object.entries(RULES)) if (!only || only === g) for (const k of Object.keys(K)) if (N >= 500 && !seenKinds[g]?.has(k)) say(`${g}: the kind ${k} was not seen`);
for (const [k, m] of Object.entries(answers)) { const t = [...m.values()].reduce((a, b) => a + b), top = Math.max(...m.values()) / t; if (N >= 500 && !m.has('picture') && m.size === 1 && !/^∢?[LN]$|^N°$|^זווית N$|N°? ו־N|L ו־|בשעה/.test([...m.keys()][0])) say(`${k}: always the same answer, ${[...m.keys()][0]}`); if (STATS) console.log(k.padEnd(22), t, `top ${Math.round(100 * top)}%`, [...m].map(([a, n]) => `${a.slice(0, 38)} ${n}`).join(' | ').slice(0, 260)); }
// הציורים של ההסברים ושל דף הבית
if (!only) {
  UNIT.steps.forEach((s, i) => {
    const L = s.lesson.flatMap(b => (b.svg ? figs(b.svg) : [])), torn = F => /הפינות/.test(F.aria); // הפינות שנקרעו מהמשולש מונחות זו ליד זו, בלי קווים ביניהן
    for (const F of L) for (const m of F.bad) if (!torn(F) || !/not on a drawn line/.test(m)) say(`lesson ${i + 1}, a picture: ${m}`);
    // כל טענה בהסבר נכונה באחד הציורים שלו
    for (const t of s.lesson.flatMap(b => [b.t, b.ok]).filter(Boolean).map(bare)) for (const [re, f] of SAYS) for (const m of t.matchAll(re)) {
      const ok = L.map(F => { try { return !!f(F, ...m.slice(1)); } catch { return null; } });
      if (ok.includes(false) && !ok.includes(true)) say(`lesson ${i + 1}, not true in its pictures: ${m[0]}`); else if (STATS && !ok.includes(true)) console.log(`lesson ${i + 1}, no picture for: ${m[0]}`); else if (STATS) console.log(`lesson ${i + 1}, true: ${m[0]}`);
    }
  });
  for (const F of figs(artAn())) for (const m of F.bad) say(`the picture of the unit: ${m}`); }
if (STATS) for (const [name, all] of [['משפטים שאף כלל לא בודק', silent], ['הודעות שאף כלל לא בודק', messages]]) for (const [g, m] of Object.entries(all)) { console.log(`\n${name} · ${g}`); for (const [s, n] of [...m].sort((a, b) => b[1] - a[1])) console.log(`  ${n}  ${s}`); }
finish(more);
