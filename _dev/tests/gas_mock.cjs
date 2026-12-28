// gas_mock.cjs · סביבת דמה של Google Apps Script, כדי להריץ את Code.gs ב-Node ולבדוק אותו.
const fs = require('fs');
const vm = require('vm');

// אובייקט שכל פעולה עליו מחזירה אותו עצמו (לפעולות עיצוב שלא משנות נתונים).
function chain(extra = {}) {
  const target = { build: () => ({}), ...extra };
  const p = new Proxy(target, { get(t, k) { if (k in t) return t[k]; if (k === 'then') return undefined; return () => p; } });
  return p;
}

function makeSheet(name) {
  const s = {
    _name: name, _data: [], _hidden: false, _maxRows: 1000, _rtl: false,
    getName() { return s._name; },
    setName(n) { s._name = n; return api; },
    hideSheet() { s._hidden = true; return api; },
    isSheetHidden() { return s._hidden; },
    setRightToLeft(v) { s._rtl = !!v; return api; },
    getMaxRows() { return s._maxRows; },
    insertRowsAfter(after, n) { s._maxRows += n; return api; },
    getLastRow() {
      for (let r = s._data.length; r >= 1; r--) { const row = s._data[r - 1]; if (row && row.some(v => v !== '' && v != null)) return r; }
      return 0;
    },
    getLastColumn() {
      let m = 0;
      s._data.forEach(row => { if (!row) return; for (let c = row.length; c >= 1; c--) if (row[c - 1] !== '' && row[c - 1] != null) { m = Math.max(m, c); break; } });
      return m;
    },
    getRange(r, c, nr = 1, nc = 1) {
      if (typeof r === 'string') {
        const m = /^([A-Z]+)(\d+)$/.exec(r);
        if (!m) return chain();
        const col = [...m[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
        return s.getRange(Number(m[2]), col);
      }
      if (![r, c, nr, nc].every(Number.isInteger) || r < 1 || c < 1 || nr < 1 || nc < 1) throw new Error(`bad range ${[r, c, nr, nc]}`);
      if (r + nr - 1 > s._maxRows) throw new Error('Range out of bounds');
      const rng = chain({
        getValues() {
          const out = [];
          for (let i = 0; i < nr; i++) {
            const row = s._data[r - 1 + i] || [];
            const o = [];
            for (let j = 0; j < nc; j++) { const v = row[c - 1 + j]; o.push(v == null ? '' : v); }
            out.push(o);
          }
          return out;
        },
        setValues(vals) {
          if (!Array.isArray(vals) || vals.length !== nr || vals.some(v => !Array.isArray(v) || v.length !== nc)) throw new Error(`setValues dims: want ${nr}x${nc}`);
          for (let i = 0; i < nr; i++) {
            const rr = r - 1 + i;
            s._data[rr] = s._data[rr] || [];
            for (let j = 0; j < nc; j++) {
              const v = vals[i][j];
              if (v !== '' && v != null && !['string', 'number', 'boolean'].includes(typeof v) && Object.prototype.toString.call(v) !== '[object Date]') throw new Error(`bad cell value ${typeof v}`);
              s._data[rr][c - 1 + j] = v;
            }
          }
          return rng;
        },
        setValue(v) { return rng.setValues([[v]]); },
        getValue() { return rng.getValues()[0][0]; },
        clearContent() {
          for (let i = 0; i < nr; i++) { const row = s._data[r - 1 + i]; if (!row) continue; for (let j = 0; j < nc; j++) row[c - 1 + j] = ''; }
          return rng;
        },
        getSheet() { return api; },
        getRow() { return r; },
        getColumn() { return c; },
        getNumRows() { return nr; },
        getNumColumns() { return nc; },
      });
      return rng;
    },
  };
  const api = new Proxy(s, { get(t, k) { if (k in t) return t[k]; if (k === 'then') return undefined; return () => api; } });
  return api;
}

function makeEnv() {
  const ss = {
    sheets: [makeSheet('Sheet1')],
    getSheetByName(n) { return ss.sheets.find(x => x.getName() === n) || null; },
    insertSheet(n, idx) {
      if (ss.getSheetByName(n)) throw new Error(`sheet exists: ${n}`);
      const x = makeSheet(n);
      if (idx == null) ss.sheets.push(x); else ss.sheets.splice(idx, 0, x);
      return x;
    },
    getSheets() { return ss.sheets.slice(); },
  };
  let locked = false;
  const ctx = {
    console,
    SpreadsheetApp: { getActive: () => ss, getActiveSpreadsheet: () => ss, newConditionalFormatRule: () => chain(), getUi: () => chain() },
    LockService: { getScriptLock: () => ({ tryLock: () => { if (locked) return false; locked = true; return true; }, releaseLock: () => { locked = false; } }) },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: text => { const o = { text, setMimeType() { return o; }, getContent() { return text; } }; return o; },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(require('path').join(__dirname, '../../server/Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
  const post = obj => JSON.parse(ctx.doPost({ postData: { contents: typeof obj === 'string' ? obj : JSON.stringify(obj) } }).getContent());
  const get = () => JSON.parse(ctx.doGet().getContent());
  return { ctx, ss, post, get, isLocked: () => locked };
}

module.exports = { makeEnv };
