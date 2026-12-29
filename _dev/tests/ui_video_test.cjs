// חלק מסרטון: הנגן מקבל את ההתחלה והסוף, וכשחלק מאמצע סרטון נגמר, הוא חוזר לתחילת החלק ולא ל־0:00.
// יוטיוב חסום בבדיקות, ולכן יש כאן נגן מדומה שעונה לאותן הודעות. בנגן האמיתי זה נבדק ב־29.12.2026.
// קרדיט: ליד סרטון שהוא לא של אקדמיית קהאן (השדה by) כתוב שם הערוץ, ושני המקורות כתובים בתחתית האתר.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const BASE = 'http://127.0.0.1:8765/index.html';
const PLAYER = `<!doctype html><script>
window.got = []; let on = false, deaf = 2; // הנגן האמיתי לא עונה מיד
addEventListener('message', e => {
  const d = JSON.parse(e.data);
  if (d.event === 'listening') { if (deaf-- > 0) return; parent.postMessage(JSON.stringify({ event: 'onReady', info: null, id: d.id }), '*'); return; }
  got.push(d); if (d.func === 'addEventListener' && d.args[0] === 'onStateChange') on = true;
});
window.state = n => on && parent.postMessage(JSON.stringify({ event: 'onStateChange', info: n }), '*');
window.ready = () => on;
</script>`;

(async () => {
  const errors = [], browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ locale: 'he-IL', viewport: { width: 1000, height: 800 } });
  await ctx.route(/googleapis|gstatic|script\.google|www\.youtube\.com/, r => r.abort());
  await ctx.route(/youtube-nocookie\.com\/embed/, r => r.fulfill({ contentType: 'text/html', body: PLAYER }));
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.__BEKESEV_API__ = 'off'; });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::ERR|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(BASE);
  await page.waitForSelector('.unit-card');
  const list = await page.evaluate(async () => (await import('/units.js')).UNITS.flatMap(u => u.steps.map((s, i) => ({ at: `${u.id}/step-${i + 1}`, v: s.video })).filter(s => s.v)));
  let parts = 0;
  for (const { at, v } of list) {
    await page.goto(`${BASE}#${at}`);
    const f = await page.waitForSelector('.video iframe', { state: 'attached' }), q = new URL(await f.getAttribute('src')).searchParams, where = `${at} (${v.id})`;
    if (Number(q.get('start') || 0) !== (v.start || 0) || Number(q.get('end') || 0) !== (v.end || 0)) errors.push(`${where}: the player got start ${q.get('start')}, end ${q.get('end')}`);
    if (v.end && v.end <= (v.start || 0)) errors.push(`${where}: the part ends before it starts`);
    if (!!v.start !== (q.get('enablejsapi') === '1')) errors.push(`${where}: enablejsapi`);
    const meta = await page.textContent('.vmeta'), by = (meta.match(/מהערוץ "([^"]+)"/) || [])[1];
    if (by !== v.by) errors.push(`${where}: the credit says ${by}, and the video is from ${v.by || 'Khan Academy'}`);
    if (!v.start) continue;
    parts++;
    await f.scrollIntoViewIfNeeded();
    const fr = await f.contentFrame();
    try { await fr.waitForFunction(() => window.ready && window.ready(), null, { timeout: 6000 }); } catch { errors.push(`${where}: the page did not talk to the player`); continue; }
    await fr.evaluate(() => { state(1); state(2); });
    await page.waitForTimeout(40);
    if ((await fr.evaluate(() => got.length)) !== 1) errors.push(`${where}: a command before the end`);
    for (let k = 1; k <= 2; k++) { // גם בפעם השנייה
      await fr.evaluate(() => state(0));
      await fr.waitForFunction(n => got.length === n + 1, k, { timeout: 3000 }).catch(() => errors.push(`${where}: nothing happened at the end, time ${k}`));
    }
    const last = await fr.evaluate(() => JSON.stringify(got[got.length - 1]));
    const want = JSON.stringify({ event: 'command', func: 'cueVideoById', args: [{ videoId: v.id, startSeconds: v.start, endSeconds: v.end }] });
    if (last !== want) errors.push(`${where}: ${last}`);
  }
  // הקרדיט בתחתית האתר, והפתיחה של כל יחידה: "של אקדמיית קהאן" רק כשכל הסרטונים שלה משם
  const foot = await page.$$eval('#foot a', l => l.map(a => a.href));
  for (const s of ['khanacademy.org', ...(list.some(x => x.v.by) ? ['youtube.com/@matematikal-t8i'] : [])]) if (!foot.some(h => h.includes(s))) errors.push(`no link to ${s} at the bottom`);
  for (const id of new Set(list.map(x => x.at.split('/')[0]))) {
    await page.goto(`${BASE}#${id}`); await page.waitForSelector('.steps .step');
    const mixed = list.some(x => x.at.startsWith(`${id}/`) && x.v.by), khan = /אקדמיית קהאן/.test(await page.textContent('.hero'));
    if (mixed === khan) errors.push(`${id}: the opening ${khan ? 'says' : 'does not say'} that the videos are from Khan Academy`);
  }
  // בטיוטה שבתוך Claude אין נגן, ולכן כתוב שם איפה הסרטון ייעצר באתר
  const { at, v } = list.find(s => s.v.end && !s.v.start);
  await page.goto(`${BASE.replace('127.0.0.1', 'claude.localhost')}#${at}`);
  const said = await page.textContent('.video.ph'), stop = `${Math.floor(v.end / 60)}:${String(v.end % 60).padStart(2, '0')}`;
  if (!said.includes(`וייעצר ב־${stop}.`)) errors.push(`the draft at ${at} says: ${said}`);
  await browser.close();
  console.log(errors.length ? errors.join('\n') : `OK: ${list.length} videos, ${parts} of them start in the middle`);
  process.exit(errors.length ? 1 : 0);
})();
