// סורק את כל היחידות: שורות עם תרגיל באמצע משפט, או עם כמה תרגילים בשורה אחת. בודק גם שלמספרים של נקודה קוראים "קואורדינטות" ולא "שיעורים",
// שאותו קטע של סרטון לא מופיע פעמיים, שהתגובות אחרי טעות נפוצה (known) הן משפטים רגילים, שליד כל תיבת תשובה כתוב משהו,
// ושמה שמופיע בתיבה אחרי "הצגת הפתרון" מתקבל באתר כתשובה נכונה (כשמבקשים מספר מעורב, 5/2 לא מתקבל)
import { readFileSync } from 'node:fs';
import { UNITS } from '../../units.js';
import { checkAnswer } from '../../exercises.js';
const only = process.argv[2] || '';
const isEq = m => /[=<>≤≥]/.test(m) && !/^\s*[=<>≤≥]\s*$/.test(m); // סימן שעומד לבד הוא לא שורת חשבון
const hits = new Map();
const OLD = /שיעורי? ה־|השיעורים (של|שונים|חיוביים|שליליים)|(אותו|כל|איזה) שיעור \$|שיעורי ה?נקוד/, NOTE = 'רק בשם אחר'; // NOTE: המשפט היחיד שמספר שיש גם שם אחר
const word = (where, line) => { if (OLD.test(line) && !line.includes(NOTE)) hits.set(where + ' | שיעור', line.trim().slice(0, 150)); };
// תגובה אחרי טעות מוצגת כמו שהיא: סימון כמו $ או {3/4} היה נראה לילד בתור סימנים מוזרים
const MANY = 'חלקים|חתיכות|משולשים|קוביות|פרוסות|ילדים|תלמידים|שקלים|שלמים|מקומות|ספרות|קטעים|מעלות|צעדים|עמודות|ריבועים|שנים|שאלות|מטרים|קילומטרים|קבוצות|ליטרים|דקות|שעות|ימים';
const ONE = new RegExp(`(^|[^\\d.,/])1 (${MANY})`);
function reply(where, msg) {
  const m = String(msg).replace(/[\u2066\u2069\u200e]/g, '');
  const why = /[$*{}]|undefined|NaN|null|\[object/.test(m) ? 'סימון בתגובה' : ONE.test(m) ? '1 עם רבים' : !/[א-ת]/.test(m) || !/[.!?:]$/.test(m) ? 'לא משפט שלם' : /  | [.,]/.test(m) ? 'רווח מיותר' : '';
  if (why) hits.set(`${where} | ${why}`, m.slice(0, 150));
}
function scan(where, s) {
  if (typeof s !== 'string') return;
  for (const line of s.split('\n')) {
    word(where, line);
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
for (const f of ['exercises.js', 'widgets.js', 'app.js']) readFileSync(new URL('../../' + f, import.meta.url), 'utf8').split('\n').forEach((l, i) => word(`${f}/${i + 1}`, l));
for (const u of UNITS) {
  if (only && u.id !== only) continue;
  for (const s of u.steps) { scan(u.id + ' about', s.about); for (const b of s.lesson || []) scan(u.id + ' lesson', b.t); }
  for (const [g, fn] of Object.entries(u.gen)) for (const lv of [1, 2, 3]) {
    const bag = {};
    for (let i = 0; i < 250; i++) {
      const ex = fn(lv, { i: i % 10, bag });
      scan(`${u.id}/${g} prompt`, ex.prompt);
      if (ex.kind !== 'choice' && !ex.label && !ex.boxes && !ex.ineq && !ex.grid) hits.set(`${u.id}/${g} label | בלי תווית`, ex.prompt.slice(0, 150)); // תיבה בלי תווית עומדת לבד בצד שמאל
      if (ex.answer && ex.kind !== 'choice' && !ex.boxes && !ex.ineq && !ex.grid) { const own = ex.answerText || ex.answer.toText(); if (checkAnswer(ex, own).status !== 'correct') hits.set(`${u.id}/${g} box | תשובה שמוצגת ולא מתקבלת`, `${own} :: ${ex.prompt.slice(0, 120)}`); }
      for (const h of ex.hints) scan(`${u.id}/${g} hint`, h);
      for (const k of ex.known || []) { word(`${u.id}/${g} known`, k.msg || ''); reply(`${u.id}/${g} known`, k.msg); }
      for (const st of ex.solution) { scan(`${u.id}/${g} sol`, st.t); scan(`${u.id}/${g} ok`, st.ok); }
      for (const c of ex.kind === 'choice' && !ex.choiceMath ? ex.choices : []) scan(`${u.id}/${g} choice`, c);
    }
  }
}
// סרטונים: מאיזו שנייה ועד איזו שנייה רואים בכל שלב. חפיפה של יותר מכמה שניות היא חזרה
const KNOWN = ['iHc1UOdBTwE']; // 0:22 עד 2:30 מופיע גם ב"ביטויים אלגבריים" וגם ב"משוואות עם שברים". אלה יחידות רחוקות זו מזו, וליה ביקשה להשאיר את החזרה
const shown = [], secs = d => { const [m, s] = d.split(':').map(Number); return m * 60 + s; };
for (const u of UNITS) u.steps.forEach(({ video: v }, i) => {
  if (!v) return;
  const a = v.start || 0, b = a + secs(v.dur), old = shown.find(o => o.id === v.id && Math.min(o.b, b) - Math.max(o.a, a) > 5);
  if (old && !KNOWN.includes(v.id)) hits.set(`${u.id} video ${i + 1}`, `אותו קטע של ${v.id} מופיע גם ב־${old.where}`);
  shown.push({ id: v.id, a, b, where: `${u.id}, שלב ${i + 1}` });
});
const byUnit = {};
for (const k of hits.keys()) { const u = k.split(/[ /]/)[0]; byUnit[u] = (byUnit[u] || 0) + 1; }
if (process.argv[3] === 'list') for (const [k, v] of hits) console.log(k.split(' | ')[0] + ' | ' + v);
if (process.argv[3] === 'tpl') { // דוגמה אחת לכל תבנית: לפי המחולל, סוג הטקסט ושלוש המילים הראשונות
  const seen = new Set();
  for (const [k, v] of hits) { const t = k.split(' | ')[0] + ' ' + v.replace(/\$[^$]*\$/g, '').trim().split(/\s+/).slice(0, 3).join(' '); if (!seen.has(t)) { seen.add(t); console.log(k.split(' | ')[0] + ' | ' + v); } }
}
console.log(JSON.stringify(byUnit), hits.size);
process.exit(hits.size ? 1 : 0);
