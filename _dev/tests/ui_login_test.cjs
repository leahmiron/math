// בדיקת הכניסה והשמירה בכרום אמיתי, מול "גיליון" מדומה שמריץ את Code.gs עצמו.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const HOME = require('./home_titles.cjs'), card = title => `.unit-card:nth-child(${HOME.indexOf(title) + 1})`; // הכרטיס של יחידה בדף הבית, לפי השם שלה
const { makeEnv } = require('./gas_mock.cjs');
const BASE = 'http://127.0.0.1:8765/index.html';
const API = 'https://api.test/exec';
const OUT = '/home/claude/tests/shots';
require('fs').mkdirSync(OUT, { recursive: true });

const env = makeEnv();
env.get();
env.ss.getSheetByName('ילדים').getRange(2, 1, 3, 2).setValues([['דני כהן', 'א'], ['שירה לוי', 'א'], ['נועה ברק', 'ב']]);
let offline = false, calls = [];

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  const fail = m => errors.push(m);
  async function newContext(viewport = { width: 1280, height: 900 }) {
    const ctx = await browser.newContext({ viewport, locale: 'he-IL' });
    await ctx.route(/youtube|googleapis|gstatic/, r => r.abort());
    await ctx.route(API + '*', async route => {
      const body = route.request().postData() || '';
      calls.push(JSON.parse(body || '{}').action);
      if (offline) return route.abort('internetdisconnected');
      await new Promise(r => setTimeout(r, 150));
      route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(env.post(body)) });
    });
    await ctx.addInitScript(api => { window.__BEKESEV_API__ = api; window.__debug = true; }, API);
    return ctx;
  }
  async function newPage(ctx) {
    const page = await ctx.newPage();
    page.on('pageerror', e => fail('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) fail('console: ' + m.text()); });
    return page;
  }
  async function answerAll(page) {
    for (let q = 0; q < 10; q++) {
      await page.waitForSelector('.qcard [data-a="check"]:not([hidden]), .result');
      if (await page.$('.result')) break;
      const info = await page.evaluate(() => ({ kind: window.__ex.kind, ans: window.__ex.answer && window.__ex.answer.toText ? window.__ex.answer.toText() : null, correct: window.__ex.correct }));
      if (info.kind === 'choice') await page.click(`.choice[data-k="${info.correct}"]`);
      else await page.fill('input.ans', info.ans);
      await page.click('[data-a="check"]');
      await page.click('[data-a="next"]');
    }
    await page.waitForSelector('.result');
  }
  const text = (page, sel) => page.textContent(sel).then(t => (t || '').replace(/\s+/g, ' ').trim());
  const tab = () => env.ss.getSheetByName('משוואות עם נעלם אחד');

  // 1. כניסה ראשונה: כרטיס כניסה, שם שגוי, שם נכון
  const ctxA = await newContext();
  let page = await newPage(ctxA);
  await page.goto(BASE);
  await page.waitForSelector('.login-card');
  if (!/כניסה/.test(await text(page, '#who'))) fail('header should offer login');
  await page.screenshot({ path: `${OUT}/20-login-card.png` });
  await page.fill('#login-name', 'דני');
  await page.click('#login-go');
  await page.waitForFunction(() => /לא מצאנו/.test(document.querySelector('#login-msg').textContent));
  await page.screenshot({ path: `${OUT}/21-login-not-found.png` });
  await page.fill('#login-name', '  כהן  דני ');
  await page.click('#login-go');
  await page.waitForSelector('.welcome');
  if (!/שלום, דני/.test(await text(page, '#who'))) fail('header should greet the kid: ' + await text(page, '#who'));
  if (await page.$('.login-card')) fail('login card should be gone after login');
  if (!/ההתקדמות של דני כהן נשמרת, ואפשר להמשיך/.test(await text(page, '#foot'))) fail('footer note for logged-in kid');
  if (await page.$('#reset')) fail('no reset button for a logged-in kid');
  await page.screenshot({ path: `${OUT}/22-logged-in.png` });

  // 2. סבב תרגול שלם: נשמר בגיליון
  await page.goto(BASE + '#step-1');
  await page.click('#start');
  await answerAll(page);
  await page.waitForFunction(() => /נשמר ✓/.test(document.querySelector('#sync')?.textContent || ''), null, { timeout: 8000 });
  let row = tab().getRange(2, 1, 1, 6).getValues()[0];
  if (row[0] !== 'דני כהן' || row[3] !== 1 || row[4] !== '✓ 5/5') fail('sheet row after round: ' + JSON.stringify(row));
  if (Object.prototype.toString.call(row[2]) !== '[object Date]') fail('last practice not set');
  await page.screenshot({ path: `${OUT}/23-saved.png` });

  // 3. רענון הדף: עדיין מחובר, וההתקדמות שם
  await page.goto(BASE + '#equations-1');
  await page.reload();
  await page.waitForSelector('.steps .step');
  if (!/שלום, דני/.test(await text(page, '#who'))) fail('still logged in after reload');
  if (!/1 מתוך 10 שלבים הושלמו/.test(await text(page, '.overall'))) fail('progress after reload: ' + await text(page, '.overall'));

  // 4. מכשיר משותף: לשונית חדשה לא נשארת מחוברת (בלי "לזכור אותי")
  const page2 = await newPage(ctxA);
  await page2.goto(BASE);
  await page2.waitForSelector('.login-card');
  await page2.close();

  // 5. מכשיר אחר: נכנסים עם אותו שם, וההתקדמות מחכה
  const ctxB = await newContext({ width: 390, height: 844 });
  const mob = await newPage(ctxB);
  await mob.goto(BASE + '#equations-1');
  await mob.waitForSelector('.login-card');
  await mob.screenshot({ path: `${OUT}/24-login-mobile.png`, fullPage: false });
  await mob.fill('#login-name', 'דני כהן');
  await mob.check('#login-remember');
  await mob.click('#login-go');
  await mob.waitForSelector('.welcome');
  if (!/1 מתוך 10 שלבים הושלמו/.test(await text(mob, '.overall'))) fail('progress on second device: ' + await text(mob, '.overall'));
  if (!/הושלם ✓/.test(await text(mob, '.steps .step:first-child'))) fail('step 1 done on second device');
  await mob.screenshot({ path: `${OUT}/25-second-device-mobile.png`, fullPage: false });
  // עם "לזכור אותי": גם לשונית חדשה מחוברת
  const mob2 = await newPage(ctxB);
  await mob2.goto(BASE + '#equations-1');
  await mob2.waitForSelector('.steps .step');
  if (await mob2.$('.login-card')) fail('remembered login should carry to a new tab');
  if (!/שלום, דני/.test(await text(mob2, '#who'))) fail('remembered greeting');
  await mob2.close();

  // 6. אין חיבור: מנסה שוב לבד, ונשמר כשהחיבור חוזר
  offline = true;
  await mob.goto(BASE + '#step-2');
  await mob.click('#start');
  await answerAll(mob);
  await mob.waitForFunction(() => /לא נשמר/.test(document.querySelector('#sync')?.textContent || ''), null, { timeout: 8000 });
  await mob.screenshot({ path: `${OUT}/26-offline.png`, fullPage: false });
  offline = false;
  await mob.waitForFunction(() => /נשמר ✓/.test(document.querySelector('#sync')?.textContent || ''), null, { timeout: 15000 });
  row = tab().getRange(2, 1, 1, 6).getValues()[0];
  if (row[3] !== 2 || row[5] !== '✓ 5/5') fail('sheet row after offline retry: ' + JSON.stringify(row));

  // 6ב. יחידה שנייה: נשמרת בלשונית משלה, ומופיעה במכשיר השני
  await mob.goto(BASE + '#negatives-1/step-1');
  await mob.click('#start');
  await answerAll(mob);
  await mob.waitForFunction(() => /נשמר ✓/.test(document.querySelector('#sync')?.textContent || ''), null, { timeout: 8000 });
  const negTab = env.ss.getSheetByName('מספרים שליליים');
  if (!negTab) fail('negatives tab missing');
  else {
    const nrow = negTab.getRange(2, 1, 1, 5).getValues()[0];
    if (nrow[0] !== 'דני כהן' || nrow[3] !== 1 || nrow[4] !== '✓ 5/5') fail('negatives row: ' + JSON.stringify(nrow));
    if (env.ss.getSheets().map(x => x.getName()).indexOf('מספרים שליליים') !== 1) fail('negatives tab should come right after the kids tab');
  }

  // 7. המכשיר הראשון רואה את מה שנעשה בשני (אחרי טעינה)
  await page.reload();
  await page.waitForFunction(() => /2 מתוך 10/.test(document.querySelector('.overall')?.textContent || ''), null, { timeout: 8000 });
  await page.goto(BASE);
  await page.waitForFunction(sel => /1 מתוך 11/.test(document.querySelector(sel)?.textContent || ''), `${card('מספרים שליליים')} .overall`, { timeout: 8000 });
  await page.screenshot({ path: `${OUT}/29-home-logged-in.png`, fullPage: true });

  // 8. יציאה: חוזר לכרטיס הכניסה, בלי ההתקדמות של הילד
  await page.click('#logout');
  await page.waitForSelector('.login-card');
  const guest = await text(page, `${card('משוואות עם נעלם אחד')} .overall`);
  if (!/0 מתוך 10/.test(guest)) fail('guest view after logout: ' + guest);
  if (!/כניסה/.test(await text(page, '#who'))) fail('header after logout');
  const leftovers = await page.evaluate(() => Object.keys(sessionStorage).concat(Object.keys(localStorage)).filter(k => /:u:|bekesev:user/.test(k)));
  if (leftovers.length) fail('data left after logout: ' + leftovers);

  // 9. בלי כניסה: הכול עובד כמו קודם, בלי לפנות לגיליון
  const before = calls.length;
  await page.click('#as-guest');
  if (await page.$('.login-card')) fail('guest choice should hide the card');
  await page.goto(BASE + '#step-1');
  await page.click('#start');
  await answerAll(page);
  await page.waitForTimeout(1600);
  if (calls.length !== before) fail('guest practice should not call the sheet');
  const local = await page.evaluate(() => localStorage.getItem('bekesev:equations-1:v1'));
  if (!/"done":true/.test(local || '')) fail('guest progress saved locally');
  if (!(await page.$('#reset'))) fail('guest keeps the reset button');

  // 10. כניסה מתוך שלב: אחרי הכניסה חוזרים לאותו שלב
  await page.goto(BASE + '#step-3');
  await page.click('#who a');
  await page.waitForSelector('#login-name');
  await page.fill('#login-name', 'שירה לוי');
  await page.click('#login-go');
  await page.waitForFunction(() => location.hash === '#equations-1/step-3');
  if (!/שלום, שירה/.test(await text(page, '#who'))) fail('greeting after login from a step');

  // 11. ילד שהוסר מהרשימה: בכניסה הבאה הוא מתנתק
  env.ss.getSheetByName('ילדים').getRange(3, 1).setValue('');
  await page.reload();
  await page.waitForFunction(() => /כניסה/.test(document.querySelector('#who')?.textContent || ''), null, { timeout: 8000 });

  // 13. הרשמה עצמית: שם לא מוכר, שאלה, ואז הוספה לרשימה
  const ctxC = await newContext();
  const pg = await newPage(ctxC);
  await pg.goto(BASE);
  await pg.waitForSelector('.login-card');
  await pg.fill('#login-name', 'יואב');
  await pg.click('#login-go');
  await pg.waitForFunction(() => /שם פרטי ושם משפחה/.test(document.querySelector('#login-msg').textContent));
  await pg.fill('#login-name', 'יואב שחר');
  await pg.click('#login-go');
  await pg.waitForSelector('#join-yes');
  await pg.screenshot({ path: `${OUT}/27-join-question.png` });
  await pg.click('#join-no');
  if (await pg.$('#join-yes')) fail('"no" should close the join question');
  await pg.click('#login-go');
  await pg.waitForSelector('#join-yes');
  await pg.click('#join-yes');
  await pg.waitForSelector('.welcome');
  if (!/נרשמת/.test(await text(pg, '.welcome'))) fail('welcome for a new kid: ' + await text(pg, '.welcome'));
  const kidsRows = env.ss.getSheetByName('ילדים').getRange(2, 1, 6, 3).getValues();
  const added = kidsRows.find(r => r[0] === 'יואב שחר');
  if (!added || Object.prototype.toString.call(added[2]) !== '[object Date]') fail('new kid row with date: ' + JSON.stringify(kidsRows));
  await pg.screenshot({ path: `${OUT}/28-joined.png` });
  await pg.close();

  // 12. הטבלה של המורה
  const t = tab();
  const all = t.getRange(1, 1, 4, 15).getValues();
  console.log('Teacher table:');
  all.forEach(r => console.log('  ' + r.map(v => (Object.prototype.toString.call(v) === '[object Date]' ? 'DATE' : v)).filter((v, i) => i < 7 || v !== '').join(' | ')));

  await browser.close();
  console.log(errors.length ? `UI LOGIN FAILED:\n- ${errors.join('\n- ')}` : 'UI LOGIN OK');
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
