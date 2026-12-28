// סורק את כל היחידות: שורות עם תרגיל באמצע משפט, או עם כמה תרגילים בשורה אחת
import { UNITS } from '../../units.js';
const only = process.argv[2] || '';
const isEq = m => /[=<>≤≥]/.test(m) && !/^\s*[=<>≤≥]\s*$/.test(m); // סימן שעומד לבד הוא לא שורת חשבון
const hits = new Map();
function scan(where, s) {
  if (typeof s !== 'string') return;
  for (const line of s.split('\n')) {
    const parts = line.split('$');
    const eqIdx = parts.map((p, i) => (i % 2 && isEq(p) ? i : -1)).filter(i => i >= 0);
    if (!eqIdx.length) continue;
    const after = parts.slice(eqIdx[0] + 1).filter((_, i) => i % 2 === 0).join('').replace(/[\s.,:?✓!()]/g, '');
    if (eqIdx.length >= 2 || after.length > 0) {
      const key = where + ' | ' + parts.map((p, i) => (i % 2 ? (isEq(p) ? 'EQ' : 'n') : p)).join('$').replace(/-?\d+(\.\d+)?/g, '#').replace(/[א-ת]{2,}/g, w => w).slice(0, 120);
      if (!hits.has(key)) hits.set(key, line.slice(0, 150));
    }
  }
}
for (const u of UNITS) {
  if (only && u.id !== only) continue;
  for (const s of u.steps) { scan(u.id + ' about', s.about); for (const b of s.lesson || []) scan(u.id + ' lesson', b.t); }
  for (const [g, fn] of Object.entries(u.gen)) for (const lv of [1, 2, 3]) {
    const bag = {};
    for (let i = 0; i < 250; i++) {
      const ex = fn(lv, { i: i % 10, bag });
      scan(`${u.id}/${g} prompt`, ex.prompt);
      for (const h of ex.hints) scan(`${u.id}/${g} hint`, h);
      for (const st of ex.solution) { scan(`${u.id}/${g} sol`, st.t); scan(`${u.id}/${g} ok`, st.ok); }
      for (const c of ex.kind === 'choice' && !ex.choiceMath ? ex.choices : []) scan(`${u.id}/${g} choice`, c);
    }
  }
}
const byUnit = {};
for (const k of hits.keys()) { const u = k.split(/[ /]/)[0]; byUnit[u] = (byUnit[u] || 0) + 1; }
if (process.argv[3] === 'list') for (const [k, v] of hits) console.log(k.split(' | ')[0] + ' | ' + v);
if (process.argv[3] === 'tpl') { // דוגמה אחת לכל תבנית: לפי המחולל, סוג הטקסט ושלוש המילים הראשונות
  const seen = new Set();
  for (const [k, v] of hits) { const t = k.split(' | ')[0] + ' ' + v.replace(/\$[^$]*\$/g, '').trim().split(/\s+/).slice(0, 3).join(' '); if (!seen.has(t)) { seen.add(t); console.log(k.split(' | ')[0] + ' | ' + v); } }
}
console.log(JSON.stringify(byUnit), hits.size);
