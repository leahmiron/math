// בדיקות לקוד של הגיליון (Code.gs) ולחישובים המשותפים באתר (sync.js).
import { createRequire } from 'module';
import * as client from '../../sync.js';
import { UNITS } from '../../units.js';
const require = createRequire(import.meta.url);
const { makeEnv } = require('./gas_mock.cjs');

let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('FAIL:', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}\n   got:  ${JSON.stringify(a)}\n   want: ${JSON.stringify(b)}`);

const UNIT = { id: 'equations-1', title: 'משוואות עם נעלם אחד', steps: ['חיבור וחיסור', 'כפל וחילוק', 'שני שלבים'], n: 7, testN: 10 };

/* ---------- 1. שמות: אותו מפתח באתר ובגיליון ---------- */
{
  const env = makeEnv();
  const same = [
    ['דני כהן', '  כהן   דני '], ['דני כהן', 'דני-כהן'], ['דני כהן', 'דני כהנ'], ['ג׳ני לוי', "ג'ני לוי"], ['ג׳ני לוי', 'גני לוי'],
    ['שִׁירָה', 'שירה'], ['בן־דוד אור', 'אור בן דוד'], ['Noa Levi', 'noa  LEVI'], ['רון "רוני" אבן', 'רון רוני אבן'],
  ];
  for (const [a, b] of same) {
    eq(client.nameKey(a), client.nameKey(b), `client nameKey same: ${a} / ${b}`);
    eq(env.ctx.nameKey(a), env.ctx.nameKey(b), `server nameKey same: ${a} / ${b}`);
  }
  for (const [a, b] of [['דני כהן', 'דני'], ['דני כהן', 'דנה כהן'], ['שירה לוי', 'שירה לויה']]) ok(client.nameKey(a) !== client.nameKey(b), `different: ${a} / ${b}`);
  eq(client.nameKey('   '), '', 'blank name');
  // אותה תוצאה בדיוק בשני הצדדים, על קלטים אקראיים
  const chars = 'אבגדהוזחטיכךלמםנןסעפףצץקרשת abc-_.,׳״\'"־ְ';
  for (let i = 0; i < 3000; i++) {
    let s = '';
    const len = Math.floor(Math.random() * 18);
    for (let j = 0; j < len; j++) s += chars[Math.floor(Math.random() * chars.length)];
    if (client.nameKey(s) !== env.ctx.nameKey(s)) { ok(false, `nameKey parity: "${s}"`); break; }
  }
}

/* ---------- 2. מיזוג התקדמות: אותה תוצאה בשני הצדדים, ואף פעם לא יורד ---------- */
{
  const env = makeEnv();
  const rnd = () => {
    const p = { steps: {}, test: {} };
    for (let k = 0; k < 10; k++) if (Math.random() < 0.6) {
      const best = Math.floor(Math.random() * 8), st = { seen: Math.random() < 0.5, best, done: Math.random() < 0.3, rounds: Math.floor(Math.random() * 5) };
      if (Math.random() < 0.6) st.of = best + Math.floor(Math.random() * 4); // בלי of: תוצאה מהגרסה הקודמת (מתוך 7)
      p.steps[k] = st;
    }
    if (Math.random() < 0.5) p.test = { best: Math.floor(Math.random() * 11), done: Math.random() < 0.3, tries: Math.floor(Math.random() * 3) };
    return p;
  };
  for (let i = 0; i < 2000; i++) {
    const a = rnd(), b = rnd();
    const m1 = client.mergeProgress(a, b), m2 = JSON.parse(JSON.stringify(env.ctx.mergeProgress(a, b)));
    if (JSON.stringify(m1) !== JSON.stringify(m2)) { ok(false, `merge parity ${JSON.stringify([a, b])}`); break; }
    for (const k of Object.keys(m1.steps)) {
      const s = m1.steps[k], x = a.steps[k] || {}, y = b.steps[k] || {};
      const cx = client.cleanProgress(a).steps[k], cy = client.cleanProgress(b).steps[k];
      const ratio = t => (t && t.best ? t.best / t.of : 0);
      if (ratio(s) + 1e-12 < Math.max(ratio(cx), ratio(cy)) || (s.done !== !!(x.done || y.done)) || s.of < s.best) { ok(false, `merge lost progress at ${k}: ${JSON.stringify([x, y, s])}`); break; }
    }
  }
  eq(client.mergeProgress(null, undefined), { steps: {}, test: { best: 0, done: false, tries: 0 } }, 'merge of nothing');
  eq(client.cleanProgress({ steps: { 0: { best: 3 }, x: { best: 9 }, 7: { best: -2, rounds: 'a' } }, test: 5 }),
    { steps: { 0: { seen: false, best: 3, of: 7, done: false, rounds: 0 }, 7: { seen: false, best: 0, of: 0, done: false, rounds: 0 } }, test: { best: 0, done: false, tries: 0 } }, 'clean junk');
  // הסבב הטוב יותר: אחוז גבוה יותר, ובשוויון הסבב הארוך יותר
  const pick2 = (x, y) => { const m = client.mergeProgress({ steps: { 0: x } }, { steps: { 0: y } }).steps[0]; return `${m.best}/${m.of}`; };
  eq(pick2({ best: 5, of: 5 }, { best: 9, of: 10 }), '5/5', 'quick pass 5/5 beats 9/10');
  eq(pick2({ best: 7, of: 10 }, { best: 6 }), '6/7', 'old 6/7 beats 7/10');
  eq(pick2({ best: 7, of: 7 }, { best: 5, of: 5 }), '7/7', 'tie goes to the longer round');
  eq(pick2({ best: 9, of: 4 }, {}), '9/9', 'of is never below best');
  eq(pick2({ best: 0, of: 4, rounds: 1 }, {}), '0/4', 'a round with no correct answers keeps its size');
}

/* ---------- 3. הגיליון: הקמה, כניסה, שמירה, טבלת המורה ---------- */
{
  const env = makeEnv();
  eq(env.get(), { ok: true, app: 'bekesev', v: 3 }, 'doGet');
  const kids = env.ss.getSheetByName('ילדים');
  ok(kids && env.ss.getSheets()[0] === kids, 'kids sheet created from the empty default sheet');
  ok(env.ss.getSheets().length === 2, 'two sheets after setup');
  ok(env.ss.getSheetByName('נתונים').isSheetHidden(), 'data sheet hidden');
  eq(kids.getRange(1, 1, 1, 2).getValues()[0], ['שם מלא', 'קבוצה (לא חובה)'], 'kids header');

  // המורה כותבת שמות
  kids.getRange(2, 1, 5, 2).setValues([['דני כהן', 'א'], ['שירה לוי', ''], ['', ''], ['יוסי אברהם', 'ב'], ['  יוסי   אברהם ', '']]);
  eq(env.post({ action: 'login', name: 'כהן דני', unit: UNIT.id }), { ok: true, name: 'דני כהן', progress: null, all: {} }, 'login by name in any order');
  eq(env.post({ action: 'login', name: 'דני', unit: UNIT.id }).error, 'not_found', 'first name only is not enough');
  eq(env.post({ action: 'login', name: 'יוסי אברהם', unit: UNIT.id }), { ok: false, error: 'duplicate' }, 'duplicate name');
  eq(env.post({ action: 'login', name: '', unit: UNIT.id }).error, 'not_found', 'empty name');
  eq(env.post({ action: 'login', name: 'x'.repeat(200), unit: UNIT.id }).error, 'not_found', 'very long name');

  // שמירה ראשונה
  const p1 = { steps: { 0: { seen: true, best: 6, done: true, rounds: 1 }, 1: { seen: true, best: 0, done: false, rounds: 0 } }, test: {} };
  const r1 = env.post({ action: 'save', name: 'דני כהן', unit: UNIT, progress: p1 });
  ok(r1.ok, 'save ok ' + JSON.stringify(r1));
  eq(r1.progress.steps['0'], { seen: true, best: 6, of: 7, done: true, rounds: 1 }, 'save returns merged progress');
  ok(!env.isLocked(), 'lock released');
  const tab = env.ss.getSheetByName(UNIT.title);
  ok(tab, 'unit tab created');
  ok(env.ss.getSheets()[1] === tab, 'unit tab placed after the kids tab');
  const head = tab.getRange(1, 1, 1, 8).getValues()[0];
  eq(head, ['שם', 'קבוצה', 'תרגול אחרון', 'שלבים שהושלמו (מתוך 3)', '1. חיבור וחיסור', '2. כפל וחילוק', '3. שני שלבים', 'מבחן סיכום'], 'unit header');
  let rows = tab.getRange(2, 1, 5, 8).getValues();
  eq(rows[0][0], 'דני כהן', 'row 1 name');
  ok(Object.prototype.toString.call(rows[0][2]) === '[object Date]', 'last practice set for real practice');
  eq(rows[0].slice(3), [1, '✓ 6/7', 'בתהליך', '', ''], 'row 1 cells');
  eq(rows[1], ['שירה לוי', '', '', '', '', '', '', ''], 'kid without data has an empty row');
  ok(/שם כפול/.test(rows[2][0]) && /שם כפול/.test(rows[3][0]), 'duplicates flagged in the table');
  eq(rows[4], ['', '', '', '', '', '', '', ''], 'no extra rows');

  // התחברות מחדש מחזירה את מה שנשמר
  const back = env.post({ action: 'login', name: 'דני  כהן', unit: UNIT.id });
  eq(back.progress.steps['0'].done, true, 'login returns saved progress');

  // מכשיר אחר עם התקדמות ישנה יותר: לא מוחק כלום
  const old = { steps: { 0: { seen: true, best: 2, done: false, rounds: 3 }, 2: { seen: true, best: 4, done: false, rounds: 1 } }, test: { best: 7, tries: 1 } };
  const r2 = env.post({ action: 'save', name: 'דני כהן', unit: UNIT, progress: old });
  eq(r2.progress.steps['0'], { seen: true, best: 6, of: 7, done: true, rounds: 3 }, 'merge keeps the best');
  rows = tab.getRange(2, 1, 1, 8).getValues();
  eq(rows[0].slice(3), [1, '✓ 6/7', 'בתהליך', '4/7', '7/10'], 'table after merge');

  // כניסה לשלב בלי תרגול לא משנה את "תרגול אחרון"
  const t0 = tab.getRange(2, 3).getValue();
  const seenOnly = JSON.parse(JSON.stringify(r2.progress));
  seenOnly.steps['5'] = { seen: true, best: 0, done: false, rounds: 0 };
  env.post({ action: 'save', name: 'דני כהן', unit: UNIT, progress: seenOnly });
  ok(tab.getRange(2, 3).getValue() === t0, 'seen-only save keeps the last practice time');

  // ילד שני ומבחן שהושלם
  env.post({ action: 'save', name: 'שירה לוי', unit: UNIT, progress: { steps: { 0: { seen: true, best: 7, done: true, rounds: 1 }, 1: { seen: true, best: 5, done: true, rounds: 2 }, 2: { seen: true, best: 5, done: true, rounds: 1 } }, test: { best: 9, done: true, tries: 1 } } });
  rows = tab.getRange(2, 1, 2, 8).getValues();
  eq(rows[1].slice(3), [3, '✓ 7/7', '✓ 5/7', '✓ 5/7', '✓ 9/10'], 'second kid row');
  eq(rows[0][0], 'דני כהן', 'first kid still first');

  // המורה מתקנת שם: ההתקדמות עוברת לשם החדש
  kids.getRange(2, 1).setValue('דני כהן-לוי');
  env.ctx.onEdit({ range: kids.getRange(2, 1), oldValue: 'דני כהן', value: 'דני כהן-לוי' });
  const renamed = env.post({ action: 'login', name: 'דני כהן לוי', unit: UNIT.id });
  ok(renamed.ok && renamed.progress && renamed.progress.steps['0'].done, 'progress moved to the corrected name');
  eq(tab.getRange(2, 1).getValue(), 'דני כהן-לוי', 'table shows the corrected name');
  eq(env.post({ action: 'login', name: 'דני כהן', unit: UNIT.id }).error, 'not_found', 'old name no longer works');

  // המורה מוחקת ילד ומוסיפה אחר: הטבלה מתעדכנת לבד
  kids.getRange(3, 1, 1, 2).setValues([['נועה', 'ג']]);
  env.ctx.onEdit({ range: kids.getRange(3, 1, 1, 2) });
  rows = tab.getRange(2, 1, 2, 8).getValues();
  eq(rows[1], ['נועה', 'ג', '', '', '', '', '', ''], 'replaced kid shows with an empty row');
  env.ctx.refreshAll();
  ok(true, 'refreshAll runs');

  // בקשות לא תקינות
  eq(env.post('not json'), { ok: false, error: 'bad_request' }, 'bad json');
  eq(env.post('{"action":"save","x":"' + 'a'.repeat(40000) + '"}'), { ok: false, error: 'too_big' }, 'too big');
  eq(env.post({ action: 'save', name: 'נועה', unit: { id: 'BAD ID', steps: ['a'] }, progress: {} }), { ok: false, error: 'bad_unit' }, 'bad unit id');
  eq(env.post({ action: 'save', name: 'נועה', unit: { id: 'u1', steps: [] }, progress: {} }), { ok: false, error: 'bad_unit' }, 'unit without steps');
  eq(env.post({ action: 'save', name: 'מישהו אחר', unit: UNIT, progress: {} }), { ok: false, error: 'not_found' }, 'save for unknown name');
  eq(env.post({ action: 'hack' }), { ok: false, error: 'bad_action' }, 'unknown action');
  const sheetsBefore = env.ss.getSheets().length;
  env.post({ action: 'save', name: 'מישהו אחר', unit: { ...UNIT, id: 'junk-unit', title: 'זבל' }, progress: {} });
  ok(env.ss.getSheets().length === sheetsBefore, 'no new tab from an unknown name');
  ok(!env.isLocked(), 'lock released after errors');

  // הרבה ילדים ושמירות: הכול נכנס, בלי חריגה מהגיליון
  const many = [];
  for (let i = 0; i < 60; i++) many.push([`ילד מספר ${i}`, '']);
  kids.getRange(10, 1, 60, 2).setValues(many);
  for (let i = 0; i < 60; i++) {
    const r = env.post({ action: 'save', name: `ילד מספר ${i}`, unit: UNIT, progress: { steps: { 0: { seen: true, best: i % 8, done: i % 8 >= 5, rounds: 1 } } } });
    if (!r.ok) { ok(false, `bulk save ${i}: ${JSON.stringify(r)}`); break; }
  }
  const lastRowNames = tab.getRange(2, 1, tab.getLastRow() - 1, 1).getValues().map(r => r[0]).filter(Boolean);
  ok(lastRowNames.length === 64, `table has all kids (${lastRowNames.length})`);
}


/* ---------- 4. הרשמה עצמית ---------- */
{
  const env = makeEnv();
  env.get();
  const kids = env.ss.getSheetByName('ילדים');
  eq(kids.getRange(1, 1, 1, 3).getValues()[0], ['שם מלא', 'קבוצה (לא חובה)', 'נרשם לבד'], 'kids header has the signup column');
  eq(kids.getRange('D9').getValue(), 'כן', 'signup switch starts on');
  kids.getRange(2, 1, 2, 2).setValues([['שירה לוי', 'א'], ['דני כהן', '']]);

  // שם לא מוכר: לא נכנסים, ומקבלים סימן שאפשר להירשם
  eq(env.post({ action: 'login', name: 'נועה ברק', unit: UNIT.id }), { ok: false, error: 'not_found', signup: true }, 'unknown name offers signup');
  // הרשמה
  const r = env.post({ action: 'login', name: '  נועה   ברק ', unit: UNIT.id, register: true });
  eq([r.ok, r.name, r.registered, r.progress], [true, 'נועה ברק', true, null], 'register a new kid');
  eq(kids.getRange(4, 1).getValue(), 'נועה ברק', 'new kid added right after the last name');
  ok(Object.prototype.toString.call(kids.getRange(4, 3).getValue()) === '[object Date]', 'signup date in column C');
  ok(!env.isLocked(), 'lock released after signup');
  // אותו שם שוב: פשוט נכנסים, בלי שורה כפולה
  const again = env.post({ action: 'login', name: 'ברק נועה', unit: UNIT.id, register: true });
  ok(again.ok && !again.registered, 'existing name just logs in');
  ok(kids.getRange(5, 1).getValue() === '', 'no duplicate row');
  // שמות לא תקינים
  for (const bad of ['נועה', '=IMPORTXML("http://x","//a")', '+972 50 1234567', 'דני <script>', 'א ב', 'x'.repeat(41) + ' כהן']) {
    const b = env.post({ action: 'login', name: bad, unit: UNIT.id, register: true });
    ok(b.error === 'bad_name' || b.error === 'not_found', `bad name refused: ${bad} -> ${JSON.stringify(b)}`);
  }
  ok(kids.getRange(5, 1).getValue() === '', 'no row from bad names');
  // מקף וגרש מותרים בתוך שם
  ok(env.post({ action: 'login', name: "ג'ני בן-דוד", unit: UNIT.id, register: true }).registered, 'name with geresh and hyphen');
  eq(env.ctx.cleanNewName_('  -דני כהן- '), 'דני כהן', 'leading and trailing marks trimmed');
  ok(env.post({ action: 'login', name: '@דני כהן!', unit: UNIT.id, register: true }).ok, 'stray marks around an existing name still find it');
  // הילד החדש מופיע בטבלת המורה אחרי שמירה
  env.post({ action: 'save', name: 'נועה ברק', unit: UNIT, progress: { steps: { 0: { seen: true, best: 6, done: true, rounds: 1 } } } });
  const tab = env.ss.getSheetByName(UNIT.title);
  const names = tab.getRange(2, 1, 4, 1).getValues().map(x => x[0]);
  eq(names, ['שירה לוי', 'דני כהן', 'נועה ברק', "ג'ני בן-דוד"], 'teacher table lists the new kids in order');

  // המתג: "לא" סוגר את ההרשמה
  kids.getRange('D9').setValue('לא');
  eq(env.post({ action: 'login', name: 'יואב שחר', unit: UNIT.id }), { ok: false, error: 'not_found', signup: false }, 'switch off: no signup offer');
  eq(env.post({ action: 'login', name: 'יואב שחר', unit: UNIT.id, register: true }).error, 'closed', 'switch off: signup refused');
  kids.getRange('D9').setValue('כן');

  // תקרה יומית
  let last;
  for (let i = 0; i < 45; i++) {
    last = env.post({ action: 'login', name: `ילד חדש${'אבגדהוזחטיכלמנסעפצקרשת'[i % 22]}${'אבגדה'[Math.floor(i / 22)]}`, unit: UNIT.id, register: true });
    if (!last.ok) break;
  }
  eq(last.error, 'too_many', 'daily signup cap');
}

/* ---------- 5. איחוד ילד שנרשם פעמיים ---------- */
{
  const env = makeEnv();
  env.get();
  const kids = env.ss.getSheetByName('ילדים');
  kids.getRange(2, 1, 2, 1).setValues([['דני כהן'], ['דני כהנא']]);
  env.post({ action: 'save', name: 'דני כהן', unit: UNIT, progress: { steps: { 0: { seen: true, best: 6, done: true, rounds: 1 } } } });
  env.post({ action: 'save', name: 'דני כהנא', unit: UNIT, progress: { steps: { 1: { seen: true, best: 5, done: true, rounds: 2 } }, test: { best: 4, tries: 1 } } });
  // המורה מתקנת את השם הכפול לשם הנכון, ואז מוחקת את השורה המיותרת
  kids.getRange(3, 1).setValue('דני כהן');
  env.ctx.onEdit({ range: kids.getRange(3, 1), oldValue: 'דני כהנא', value: 'דני כהן' });
  eq(env.post({ action: 'login', name: 'דני כהן', unit: UNIT.id }).error, 'duplicate', 'two identical rows until one is deleted');
  kids.getRange(3, 1).setValue('');
  env.ctx.onEdit({ range: kids.getRange(3, 1), oldValue: 'דני כהן' });
  const merged = env.post({ action: 'login', name: 'דני כהן', unit: UNIT.id });
  eq([merged.progress.steps['0'].done, merged.progress.steps['1'].done, merged.progress.test.best], [true, true, 4], 'progress of both rows merged');
  const tab = env.ss.getSheetByName(UNIT.title);
  eq(tab.getRange(2, 1, 1, 6).getValues()[0].slice(3), [2, '✓ 6/7', '✓ 5/7'], 'teacher table shows the merged kid');
  eq(tab.getRange(3, 1).getValue(), '', 'only one row left');
}

/* ---------- 6. גיליון מהגרסה הראשונה מתעדכן לבד ---------- */
{
  const env = makeEnv();
  const ss = env.ss;
  const old = ss.getSheets()[0];
  old.setName('ילדים');
  old.getRange(1, 1, 1, 2).setValues([['שם מלא', 'קבוצה (לא חובה)']]);
  old.getRange(1, 4, 2, 1).setValues([['איך זה עובד'], ['טקסט ישן']]);
  old.getRange(2, 1).setValue('שירה לוי');
  eq(env.post({ action: 'login', name: 'שירה לוי', unit: UNIT.id }).ok, true, 'old sheet still works');
  eq(old.getRange(1, 3).getValue(), 'נרשם לבד', 'old sheet got the signup column');
  eq(old.getRange('D9').getValue(), 'כן', 'old sheet got the switch');
  eq(old.getRange(2, 1).getValue(), 'שירה לוי', 'names kept');
}

/* ---------- גרסה 3: גודל הסבב, וכל היחידות בכניסה ---------- */
{
  const env = makeEnv();
  env.post({ action: 'login', name: 'x' });
  env.ss.getSheetByName('ילדים').getRange(2, 1, 1, 1).setValues([['ליאור שחר']]);
  const NEG = { id: 'negatives-1', title: 'מספרים שליליים', steps: ['א', 'ב', 'ג', 'ד'], n: 10, testN: 12 };
  env.post({ action: 'save', name: 'ליאור שחר', unit: UNIT, progress: { steps: { 0: { seen: true, best: 6, done: true, rounds: 1 } } } });
  env.post({ action: 'save', name: 'ליאור שחר', unit: NEG, progress: { steps: { 0: { seen: true, best: 5, of: 5, done: true, rounds: 1 }, 1: { seen: true, best: 7, of: 9, done: true, rounds: 2 }, 2: { seen: true, best: 3, of: 7, done: false, rounds: 1 } }, test: { best: 11, done: true, tries: 1 } } });
  const tab = env.ss.getSheetByName('מספרים שליליים');
  ok(!!tab, 'negatives tab created');
  eq(tab.getRange(2, 1, 1, 9).getValues()[0].slice(3), [2, '✓ 5/5', '✓ 7/9', '3/7', '', '✓ 11/12'], 'cells show the round size');
  const sheetsOrder = env.ss.getSheets().map(x => x.getName());
  ok(sheetsOrder.indexOf('מספרים שליליים') < sheetsOrder.indexOf('משוואות עם נעלם אחד'), 'newer unit tab right after the kids tab');
  const r = env.post({ action: 'login', name: 'שחר ליאור', unit: 'negatives-1' });
  eq(Object.keys(r.all).sort(), ['equations-1', 'negatives-1'], 'login returns all units');
  eq([r.progress.steps['1'].best, r.progress.steps['1'].of], [7, 9], 'progress of the asked unit');
  eq(r.all['equations-1'].steps['0'].of, 7, 'old result counts as out of 7');
  // ילד שתרגל בגרסה הישנה ושולח שוב בלי of: לא מקלקל
  env.post({ action: 'save', name: 'ליאור שחר', unit: NEG, progress: { steps: { 1: { seen: true, best: 6, done: true, rounds: 1 } } } });
  eq(tab.getRange(2, 1, 1, 6).getValues()[0][5], '✓ 6/7', 'a legacy 6/7 counts as better than 7/9');
  eq(env.get().v, 3, 'doGet reports version 3');
}

/* ---------- כל היחידות שבאתר: לכל אחת לשונית משלה, ואף אחת לא נוגעת בהתקדמות של האחרות ----------
   השם של היחידה הוא גם השם של הלשונית שלה. יחידה בשם "נתונים" הייתה מוחקת את הלשונית המוסתרת, ובה ההתקדמות של כל הילדים. */
{
  const env = makeEnv();
  env.get(); // הלשוניות "ילדים" ו"נתונים" כבר קיימות, כמו בגיליון האמיתי
  env.ss.getSheetByName('ילדים').getRange(2, 1, 2, 1).setValues([['ליאור שחר'], ['נועה לוי']]);
  const metaOf = u => ({ id: u.id, title: u.title, steps: u.steps.map(s => s.title), n: u.practice.n, testN: u.test.n }); // כמו ב־app.js
  const mark = i => ({ steps: { 0: { seen: true, best: 7, of: 7 + (i % 4), done: true, rounds: i + 1 } } });
  const before = env.ss.getSheets().map(x => x.getName());
  for (const [i, u] of UNITS.entries()) {
    ok(!env.ss.getSheetByName(u.title), `the name "${u.title}" is already taken by another tab`);
    for (const name of ['ליאור שחר', 'נועה לוי']) ok(env.post({ action: 'save', name, unit: metaOf(u), progress: mark(i) }).ok, `${u.id}: save`);
    const tab = env.ss.getSheetByName(u.title), head = tab && tab.getRange(1, 1, 1, 5).getValues()[0];
    ok(tab && !tab.isSheetHidden() && head[4] === `1. ${u.steps[0].title.slice(0, 60).trim()}`, `${u.id}: a tab of its own, "${u.title}"`);
    for (const name of ['ליאור שחר', 'נועה לוי']) {
      const all = env.post({ action: 'login', name, unit: u.id }).all || {};
      eq(Object.fromEntries(Object.entries(all).map(([k, p]) => [k, (p.steps['0'] || {}).rounds])), Object.fromEntries(UNITS.slice(0, i + 1).map((x, j) => [x.id, j + 1])), `${name}: everything that was saved is still there after ${u.id}`);
    }
  }
  eq(env.ss.getSheets().length, before.length + UNITS.length, 'one tab for every unit');
  eq(env.ss.getSheetByName('נתונים').getRange(1, 1, 1, 5).getValues()[0], ['מפתח', 'יחידה', 'שם', 'התקדמות', 'תרגול אחרון'], 'the hidden tab is as it was');
}

console.log(fails ? `\n${fails} of ${checks} checks failed` : `server + sync: all ${checks} checks passed`);
process.exit(fails ? 1 : 0);
