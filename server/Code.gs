/**
 * @OnlyCurrentDoc
 *
 * כאן חשבון · שמירת ההתקדמות של הילדים בגיליון הזה.
 *
 * - בלשונית "ילדים" כותבים את השמות, שם אחד בכל שורה (ואם רוצים, גם קבוצה).
 * - לכל יחידה באתר נוצרת לשונית משלה: מתי כל ילד תרגל, כמה שלבים השלים, והציון בכל שלב.
 * - הלשונית "נתונים" מוסתרת. האתר משתמש בה, ואין צורך לגעת בה.
 *
 * הקוד הזה רץ כ"אפליקציית אינטרנט" של Google Apps Script, והאתר שולח אליו בקשות:
 *   login: בודק שהשם ברשימה ומחזיר את ההתקדמות השמורה (ביחידה שביקשו, ובכל היחידות).
 *          עם register, ילד חדש מוסיף את עצמו לרשימה (אם ההרשמה העצמית פתוחה).
 *   save:  ממזג את ההתקדמות שנשלחה עם השמורה (אף פעם לא מוחק התקדמות) ומעדכן את הטבלה.
 */

var KIDS = 'ילדים';
var DATA = 'נתונים';
var UNIT_KEY = '__unit__';
var MERGED_KEY = '__merged__';
var MAX_BODY = 30000;
var MAX_SIGNUPS_PER_DAY = 40;
var STEP_KEY = /^\d{1,2}$/;
var SIGNUP_CELL = 'D9';

/* ---------- כניסה לבקשות ---------- */

function doGet() {
  ensureKids_();
  ensureData_();
  return json_({ ok: true, app: 'bekesev', v: 3 });
}

function doPost(e) {
  var req;
  try {
    var body = (e && e.postData && e.postData.contents) || '';
    if (body.length > MAX_BODY) return json_({ ok: false, error: 'too_big' });
    req = JSON.parse(body);
  } catch (err) {
    return json_({ ok: false, error: 'bad_request' });
  }
  try {
    if (req && req.action === 'login') return json_(login_(req));
    if (req && req.action === 'save') return json_(save_(req));
    return json_({ ok: false, error: 'bad_action' });
  } catch (err) {
    return json_({ ok: false, error: 'server', detail: String((err && err.message) || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function login_(req) {
  var found = findKid_(req.name);
  if (found.error === 'not_found' && req.register === true) return register_(req);
  if (found.error === 'not_found') return { ok: false, error: 'not_found', signup: signupOpen_() };
  if (found.error) return { ok: false, error: found.error };
  return loginResult_(found.kid, req);
}

function loginResult_(kid, req) {
  var unitId = unitId_(typeof req.unit === 'string' ? req.unit : req.unit && req.unit.id);
  var table = readData_();
  var rec = unitId ? table.get(kid.key, unitId) : null;
  return { ok: true, name: kid.name, progress: rec ? rec.progress : null, all: table.forKid(kid.key) };
}

// ילד חדש מוסיף את עצמו לרשימה: רק שם פרטי ושם משפחה, רק אותיות, ועד כמה עשרות ילדים חדשים ביום.
function register_(req) {
  var name = cleanNewName_(req.name);
  if (!name) return { ok: false, error: 'bad_name' };
  if (!signupOpen_()) return { ok: false, error: 'closed' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  try {
    var again = findKid_(name);
    if (!again.error) return loginResult_(again.kid, req);
    if (again.error === 'duplicate') return { ok: false, error: 'duplicate' };
    var sh = ensureKids_();
    var last = sh.getLastRow();
    var col = last > 1 ? sh.getRange(2, 1, last - 1, 3).getValues() : [];
    var today = new Date().toDateString(), joinedToday = 0, lastName = 1;
    col.forEach(function (r, i) {
      if (String(r[0] == null ? '' : r[0]).trim()) lastName = i + 2;
      if (Object.prototype.toString.call(r[2]) === '[object Date]' && r[2].toDateString() === today) joinedToday++;
    });
    if (joinedToday >= MAX_SIGNUPS_PER_DAY) return { ok: false, error: 'too_many' };
    var row = lastName + 1;
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), row - sh.getMaxRows());
    sh.getRange(row, 1, 1, 3).setValues([[name, '', new Date()]]);
    refreshWith_(readData_());
    return { ok: true, name: name, progress: null, all: {}, registered: true };
  } finally {
    lock.releaseLock();
  }
}

// שם להרשמה עצמית: מתחיל ונגמר באות, רק אותיות, רווחים, מקף וגרש, לפחות שתי מילים, עד 40 תווים.
function cleanNewName_(s) {
  var t = String(s == null ? '' : s).normalize('NFC')
    .replace(/\u05BE/g, '-')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[׳`´‘’]/g, "'")
    .replace(/[״“”]/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/^[^A-Za-z\u05D0-\u05EA]+|[^A-Za-z\u05D0-\u05EA]+$/g, '')
    .trim();
  if (t.length < 3 || t.length > 40) return '';
  if (!/^[A-Za-z\u05D0-\u05EA'" \-]+$/.test(t)) return '';
  var words = t.split(' ').filter(function (w) { return /[A-Za-z\u05D0-\u05EA]{2,}/.test(w); });
  return words.length >= 2 ? t : '';
}

// המתג בגיליון: אם בתא D9 בלשונית "ילדים" כתוב "לא", ההרשמה העצמית סגורה.
function signupOpen_() {
  var v = ensureKids_().getRange(SIGNUP_CELL).getValue();
  return !/^(לא|no|off)$/i.test(String(v == null ? '' : v).trim());
}

function save_(req) {
  var meta = unitMeta_(req.unit);
  if (!meta) return { ok: false, error: 'bad_unit' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  try {
    var found = findKid_(req.name);
    if (found.error) return { ok: false, error: found.error };
    var kid = found.kid;
    var table = readData_();
    var rec = table.get(kid.key, meta.id);
    var before = rec ? rec.progress : emptyProgress();
    var merged = mergeProgress(before, req.progress);
    var last = rec && rec.last ? rec.last : '';
    if (practiceSig_(merged) !== practiceSig_(before)) last = new Date();
    table.put(kid.key, meta.id, kid.name, merged, last);
    table.putUnit(meta);
    table.flush();
    writeUnitSheet_(meta, table, kids_());
    return { ok: true, progress: merged };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- שמות ---------- */

// מפתח השוואה לשם: בלי ניקוד, גרשיים, מקפים ורווחים כפולים, אותיות סופיות כרגילות, וסדר המילים לא משנה.
function nameKey(s) {
  var t = String(s == null ? '' : s).normalize('NFC')
    .replace(/[\u05BE\-\u2010-\u2015_.,·\/\\]+/g, ' ')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[ךםןףץ]/g, function (c) { return { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }[c]; })
    .replace(/['"`´‘’“”׳״]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return t ? t.split(' ').sort().join(' ') : '';
}

function kids_() {
  var sh = ensureKids_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, 2).getValues();
  var out = [], count = {};
  for (var i = 0; i < vals.length; i++) {
    var name = String(vals[i][0] == null ? '' : vals[i][0]).replace(/\s+/g, ' ').trim();
    var key = nameKey(name);
    if (!key) continue;
    count[key] = (count[key] || 0) + 1;
    out.push({ name: name, group: String(vals[i][1] == null ? '' : vals[i][1]).trim(), key: key });
  }
  out.forEach(function (k) { k.dup = count[k.key] > 1; });
  return out;
}

function findKid_(name) {
  var key = nameKey(name);
  if (!key || String(name).length > 80) return { error: 'not_found' };
  var list = kids_().filter(function (k) { return k.key === key; });
  if (!list.length) return { error: 'not_found' };
  if (list.length > 1) return { error: 'duplicate' };
  return { kid: list[0] };
}

/* ---------- התקדמות ---------- */

function emptyProgress() { return { steps: {}, test: { best: 0, done: false, tries: 0 } }; }

function num_(v) {
  var n = Number(v);
  return isFinite(n) && n > 0 ? Math.min(Math.floor(n), 100000) : 0;
}

// best: התוצאה הכי טובה בשלב, of: מתוך כמה שאלות היה הסבב הזה.
// בגרסה הקודמת כל סבב היה 7 שאלות, ולכן תוצאה ישנה בלי of נחשבת "מתוך 7".
var LEGACY_OF = 7;
function stepOf_(s) {
  var best = num_(s.best);
  var of = num_(s.of) || (best ? LEGACY_OF : 0);
  if (of < best) of = best;
  return { seen: !!s.seen, best: best, of: of, done: !!s.done, rounds: num_(s.rounds) };
}

// התוצאה הטובה מבין שתיים: אחוז גבוה יותר של תשובות נכונות, ובשוויון, הסבב הארוך יותר
function betterRound_(s, t) {
  if (!t.best) return s;
  if (!s.best) return t;
  var a = s.best * t.of, b = t.best * s.of;
  if (a !== b) return a > b ? s : t;
  return s.of >= t.of ? s : t;
}

function cleanProgress(p) {
  var out = emptyProgress();
  if (!p || typeof p !== 'object') return out;
  var steps = p.steps && typeof p.steps === 'object' ? p.steps : {};
  Object.keys(steps).forEach(function (k) {
    if (!STEP_KEY.test(k)) return;
    out.steps[k] = stepOf_(steps[k] || {});
  });
  var t = p.test && typeof p.test === 'object' ? p.test : {};
  out.test = { best: num_(t.best), done: !!t.done, tries: num_(t.tries) };
  return out;
}

// מיזוג של שתי גרסאות: תמיד לוקחים את הטוב מבין השתיים, כך ששום התקדמות לא נמחקת.
function mergeProgress(a, b) {
  var x = cleanProgress(a), y = cleanProgress(b), out = emptyProgress();
  var keys = {};
  Object.keys(x.steps).concat(Object.keys(y.steps)).forEach(function (k) { keys[k] = true; });
  Object.keys(keys).sort(function (m, n) { return m - n; }).forEach(function (k) {
    var s = x.steps[k] || stepOf_({}), t = y.steps[k] || stepOf_({}), b = betterRound_(s, t);
    out.steps[k] = {
      seen: !!(s.seen || t.seen),
      best: b.best,
      of: b.of,
      done: !!(s.done || t.done),
      rounds: Math.max(s.rounds, t.rounds),
    };
  });
  out.test = { best: Math.max(x.test.best, y.test.best), done: x.test.done || y.test.done, tries: Math.max(x.test.tries, y.test.tries) };
  return out;
}

// מה שנחשב "תרגול" לעמודת התרגול האחרון (כניסה לשלב בלי לתרגל לא נחשבת).
function practiceSig_(p) {
  var s = Object.keys(p.steps).filter(function (k) { var t = p.steps[k]; return t.rounds || t.best || t.done; })
    .map(function (k) { var t = p.steps[k]; return [k, t.best, t.of, t.done ? 1 : 0, t.rounds].join(':'); });
  return s.join('|') + '#' + [p.test.best, p.test.done ? 1 : 0, p.test.tries].join(':');
}

/* ---------- היחידה ---------- */

function unitId_(id) {
  id = String(id == null ? '' : id);
  return /^[a-z0-9-]{1,40}$/.test(id) ? id : '';
}

function unitMeta_(u) {
  if (!u || typeof u !== 'object') return null;
  var id = unitId_(u.id);
  if (!id) return null;
  var steps = Array.isArray(u.steps) ? u.steps.slice(0, 40).map(function (s) { return String(s).replace(/\s+/g, ' ').trim().slice(0, 60); }) : [];
  if (!steps.length) return null;
  var n = num_(u.n), testN = num_(u.testN);
  return {
    id: id,
    title: String(u.title || id).replace(/\s+/g, ' ').trim().slice(0, 80) || id,
    steps: steps,
    n: Math.min(n || 7, 50),
    testN: Math.min(testN, 100),
  };
}

/* ---------- הלשונית המוסתרת: נתונים ---------- */

function ensureData_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(DATA);
  if (!sh) {
    sh = ss.insertSheet(DATA);
    sh.getRange(1, 1, 1, 5).setValues([['מפתח', 'יחידה', 'שם', 'התקדמות', 'תרגול אחרון']]);
    sh.setFrozenRows(1);
    sh.hideSheet();
  }
  return sh;
}

// קורא את כל הנתונים פעם אחת לבקשה, ומאפשר לעדכן ולכתוב בחזרה בבת אחת.
function readData_() {
  var sh = ensureData_();
  var last = sh.getLastRow();
  var rows = last > 1 ? sh.getRange(2, 1, last - 1, 5).getValues() : [];
  var index = {}, dirty = {}, added = [];
  rows.forEach(function (r, i) { index[r[0] + '\u0001' + r[1]] = i; });
  function parse(s) { try { return cleanProgress(JSON.parse(s)); } catch (e) { return emptyProgress(); } }
  return {
    get: function (key, unit) {
      var i = index[key + '\u0001' + unit];
      if (i == null) return null;
      var r = rows[i];
      return { name: r[2], progress: parse(r[3]), last: r[4] };
    },
    put: function (key, unit, name, progress, last) {
      var row = [key, unit, name, JSON.stringify(progress), last || ''];
      var i = index[key + '\u0001' + unit];
      if (i == null) { index[key + '\u0001' + unit] = rows.length; rows.push(row); added.push(rows.length - 1); }
      else { rows[i] = row; dirty[i] = true; }
    },
    putUnit: function (meta) {
      var i = index[UNIT_KEY + '\u0001' + meta.id], text = JSON.stringify(meta);
      if (i != null && rows[i][3] === text) return;
      this.putRaw(UNIT_KEY, meta.id, meta.title, text);
    },
    putRaw: function (key, unit, name, text) {
      var row = [key, unit, name, text, ''];
      var i = index[key + '\u0001' + unit];
      if (i == null) { index[key + '\u0001' + unit] = rows.length; rows.push(row); added.push(rows.length - 1); }
      else { rows[i] = row; dirty[i] = true; }
    },
    units: function () {
      return rows.filter(function (r) { return r[0] === UNIT_KEY; }).map(function (r) {
        try { return unitMeta_(JSON.parse(r[3])); } catch (e) { return null; }
      }).filter(Boolean);
    },
    // כל ההתקדמות של ילד אחד, לפי יחידה
    forKid: function (key) {
      var map = {};
      rows.forEach(function (r) { if (r[0] === key) map[r[1]] = parse(r[3]); });
      return map;
    },
    forUnit: function (unit) {
      var map = {};
      rows.forEach(function (r) { if (r[1] === unit && r[0] !== UNIT_KEY && r[0] !== MERGED_KEY) map[r[0]] = { progress: parse(r[3]), last: r[4] }; });
      return map;
    },
    // שם שתוקן: ההתקדמות עוברת לשם החדש. אם לשם החדש כבר יש התקדמות, שתיהן מתאחדות (לוקחים את הטוב מכל אחת).
    rename: function (oldKey, newKey, newName) {
      var changed = false;
      rows.forEach(function (r, i) {
        if (r[0] !== oldKey) return;
        var unit = r[1], j = index[newKey + '\u0001' + unit];
        delete index[oldKey + '\u0001' + unit];
        if (j != null && j !== i) {
          rows[j][3] = JSON.stringify(mergeProgress(parse(rows[j][3]), parse(r[3])));
          rows[j][4] = later_(rows[j][4], r[4]);
          dirty[j] = true;
          r[0] = MERGED_KEY;
        } else {
          r[0] = newKey; r[2] = newName;
          index[newKey + '\u0001' + unit] = i;
        }
        dirty[i] = true; changed = true;
      });
      return changed;
    },
    flush: function () {
      var idx = Object.keys(dirty).map(Number).concat(added);
      if (!idx.length) return;
      var min = Math.min.apply(null, idx), max = Math.max.apply(null, idx);
      var need = max + 2;
      if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
      sh.getRange(2 + min, 1, max - min + 1, 5).setValues(rows.slice(min, max + 1));
      dirty = {}; added = [];
    },
  };
}

/* ---------- הלשונית של כל יחידה: הטבלה שהמורה רואה ---------- */

function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
function later_(a, b) {
  if (!isDate_(a)) return isDate_(b) ? b : (a || b || '');
  if (!isDate_(b)) return a;
  return a.getTime() >= b.getTime() ? a : b;
}

function sheetName_(title) {
  return String(title).replace(/[\[\]\*\?\/\\:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'יחידה';
}

// התא של שלב בטבלה: "✓ 7/9" (הושלם, התוצאה הכי טובה מתוך מספר השאלות בסבב ההוא), "4/10", או "בתהליך"
function stepCell_(s, n) {
  if (!s) return '';
  var of = s.of || n;
  if (s.done) return '✓ ' + s.best + '/' + of;
  if (s.rounds > 0) return s.best + '/' + of;
  if (s.seen) return 'בתהליך';
  return '';
}

function writeUnitSheet_(meta, table, kids) {
  var ss = SpreadsheetApp.getActive();
  var name = sheetName_(meta.title);
  var header = ['שם', 'קבוצה', 'תרגול אחרון', 'שלבים שהושלמו (מתוך ' + meta.steps.length + ')']
    .concat(meta.steps.map(function (t, i) { return (i + 1) + '. ' + t; }))
    .concat(meta.testN ? ['מבחן סיכום'] : []);
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name, Math.min(1, ss.getSheets().length));
    formatUnitSheet_(sh, header.length);
  }
  var data = table.forUnit(meta.id);
  var rows = kids.map(function (k) {
    var d = data[k.key], p = d ? d.progress : null;
    var row = [k.dup ? k.name + ' (שם כפול ברשימה)' : k.name, k.group, d && d.last ? d.last : ''];
    var done = 0;
    meta.steps.forEach(function (_, i) { if (p && p.steps[i] && p.steps[i].done) done++; });
    row.push(p ? done : '');
    meta.steps.forEach(function (_, i) { row.push(p ? stepCell_(p.steps[i], meta.n) : ''); });
    if (meta.testN) {
      var t = p ? p.test : null;
      row.push(!t ? '' : t.done ? '✓ ' + t.best + '/' + meta.testN : t.tries > 0 ? t.best + '/' + meta.testN : '');
    }
    return row;
  });
  var width = Math.max(sh.getLastColumn(), header.length);
  var lastRow = sh.getLastRow();
  if (lastRow > 1) sh.getRange(2, 1, lastRow - 1, width).clearContent();
  sh.getRange(1, 1, 1, header.length).setValues([header]);
  if (rows.length) sh.getRange(2, 1, rows.length, header.length).setValues(rows);
}

function formatUnitSheet_(sh, ncols) {
  sh.setRightToLeft(true);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(1);
  var rows = sh.getMaxRows();
  sh.getRange(1, 1, 1, ncols).setFontWeight('bold').setBackground('#e2f3ee').setWrap(true).setVerticalAlignment('middle').setHorizontalAlignment('center');
  sh.setRowHeight(1, 54);
  sh.setColumnWidth(1, 170);
  sh.setColumnWidth(2, 90);
  sh.setColumnWidth(3, 130);
  sh.setColumnWidth(4, 110);
  for (var c = 5; c <= ncols; c++) sh.setColumnWidth(c, 104);
  sh.getRange(2, 3, rows - 1, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange(2, 3, rows - 1, ncols - 2).setHorizontalAlignment('center');
  var rule = SpreadsheetApp.newConditionalFormatRule()
    .whenTextStartsWith('✓')
    .setBackground('#e5f5ea')
    .setFontColor('#137a3a')
    .setRanges([sh.getRange(2, 5, rows - 1, ncols - 4)])
    .build();
  sh.setConditionalFormatRules([rule]);
}

/* ---------- הלשונית "ילדים" ---------- */

function ensureKids_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(KIDS);
  if (sh) {
    if (!String(sh.getRange(1, 3).getValue()).trim()) layoutKids_(sh); // לשונית מהגרסה הראשונה
    return sh;
  }
  var sheets = ss.getSheets();
  if (sheets.length === 1 && sheets[0].getLastRow() === 0) {
    sh = sheets[0];
    sh.setName(KIDS);
  } else {
    sh = ss.insertSheet(KIDS, 0);
  }
  sh.setRightToLeft(true);
  sh.setFrozenRows(1);
  layoutKids_(sh);
  return sh;
}

function layoutKids_(sh) {
  sh.getRange(1, 1, 1, 3).setValues([['שם מלא', 'קבוצה (לא חובה)', 'נרשם לבד']]).setFontWeight('bold').setBackground('#e2f3ee');
  sh.setColumnWidth(1, 200);
  sh.setColumnWidth(2, 140);
  sh.setColumnWidth(3, 110);
  sh.setColumnWidth(4, 520);
  sh.getRange(2, 3, sh.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy').setHorizontalAlignment('center');
  sh.getRange(1, 4, 9, 1).setValues([
    ['איך זה עובד'],
    ['1. בעמודה A כותבים את השם המלא של כל ילד, שם אחד בכל שורה.'],
    ['2. הילד נכנס לאתר עם השם הזה. רווחים, גרשיים וסדר המילים לא משנים.'],
    ['3. ילד שעוד לא ברשימה יכול להירשם לבד, עם שם פרטי ושם משפחה. הוא יתווסף כאן, ותאריך ההרשמה יופיע בעמודה C.'],
    ['4. ההתקדמות מופיעה בלשונית של היחידה, ומתעדכנת לבד.'],
    ['5. אם מתקנים כאן שם, ההתקדמות עוברת לשם החדש. כדי לאחד ילד שנרשם פעמיים: מתקנים את השם הכפול לשם הנכון, ואז מוחקים את השורה המיותרת.'],
    ['6. כדי להבדיל בין שני ילדים עם אותו שם, מוסיפים משהו לאחד מהם (למשל אות של שם המשפחה).'],
    ['ילדים חדשים יכולים להירשם לבד? (כן או לא)'],
    ['כן'],
  ]).setWrap(true).setFontColor('#556074');
  sh.getRange(1, 4).setFontWeight('bold');
  sh.getRange(8, 4).setFontWeight('bold');
  sh.getRange(9, 4).setFontWeight('bold').setFontColor('#0d7a64');
}

/* ---------- תפריט ועדכון אוטומטי בזמן עריכה בגיליון ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('כאן חשבון').addItem('רענון טבלאות ההתקדמות', 'refreshAll').addToUi();
}

// כשהמורה משנה משהו בלשונית "ילדים": מעבירים התקדמות לשם מתוקן, ומרעננים את הטבלאות.
function onEdit(e) {
  if (!e || !e.range || e.range.getSheet().getName() !== KIDS) return;
  var table = readData_();
  if (e.range.getColumn() === 1 && e.range.getNumRows() === 1 && e.range.getNumColumns() === 1 && e.oldValue != null && e.value != null) {
    var oldKey = nameKey(e.oldValue), newKey = nameKey(e.value);
    if (oldKey && newKey && oldKey !== newKey && table.rename(oldKey, newKey, String(e.value).trim())) table.flush();
  }
  refreshWith_(table);
}

function refreshAll() { refreshWith_(readData_()); }

function refreshWith_(table) {
  var kids = kids_();
  table.units().forEach(function (meta) { writeUnitSheet_(meta, table, kids); });
}
