// End-to-end check: loads the unpacked extension in Chromium, serves a stand-in
// for LinkedIn's post composer on www.linkedin.com (no real LinkedIn traffic),
// and checks the panel and popup. Also refreshes the README screenshots.
// Run: npm run e2e   (needs Playwright with Chromium installed)
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const ext = require('path').resolve(__dirname, '..');
  const ctx = await chromium.launchPersistentContext(require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'hd-')), {
    headless: true, channel: 'chromium',
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
    viewport: { width: 1100, height: 760 }, deviceScaleFactor: 2,
  });
  const fake = `<!doctype html><html><body style="font-family:system-ui;background:#f4f2ee">
    <div role="dialog" style="margin:40px auto;width:560px;background:#fff;border-radius:8px;padding:16px">
      <h2 style="margin:0 0 8px">Create a post</h2>
      <div class="ql-editor" contenteditable="true" role="textbox" style="min-height:200px;outline:none"></div>
    </div>
    <div contenteditable="true" id="comment" style="border:1px solid #ccc;margin:20px">comment box</div></body></html>`;
  await ctx.route('https://www.linkedin.com/**', r => r.fulfill({ contentType: 'text/html', body: fake }));
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('https://www.linkedin.com/feed/');
  // comment box first: no panel expected
  await page.click('#comment'); await page.keyboard.type(' hello there', { delay: 5 });
  await page.waitForTimeout(500);
  assert.equal(await page.$('#hook-doctor-panel'), null, 'panel must not open for comment boxes');
  await page.click('.ql-editor');
  await page.evaluate(() => { document.querySelector('.ql-editor').innerHTML = ''; });
  for (const line of ["I'm thrilled to announce our new product launch", "", "It took us 14 months and three failed betas."]) {
    await page.evaluate(l => { const p = document.createElement('p'); if (l) p.textContent = l; else p.append(document.createElement('br')); document.querySelector('.ql-editor').append(p); }, line);
  }
  await page.keyboard.type(' ');
  await page.waitForTimeout(600);
  const txt = await page.evaluate(() => document.getElementById('hook-doctor-panel')?.shadowRoot.textContent);
  assert.match(txt || '', /81OK hook/, 'panel should score the composer text');
  await page.screenshot({ path: '' + require('path').resolve(__dirname, '../docs') + '/panel.png' });
  // popup
  const extId = await page.evaluate(() => 0).then(async () => {
    const p2 = await ctx.newPage(); await p2.goto('chrome://extensions'); 
    const id = await p2.evaluate(() => new Promise(res => chrome.management.getAll(a => res(a.find(x => x.name.startsWith('Hook'))?.id))));
    await p2.close(); return id; });
  const pop = await ctx.newPage(); await pop.setViewportSize({ width: 380, height: 640 });
  pop.on('pageerror', e => errors.push('popup: ' + e.message));
  await pop.goto(`chrome-extension://${extId}/popup/popup.html`);
  await pop.fill('#post', "Most founders hire a CMO 18 months too early.\nHere's the mistake I made, and what you can do instead.\n\nStory below.");
  await pop.waitForTimeout(400);
  assert.equal(await pop.textContent('.hd-score'), '100');
  await pop.screenshot({ path: '' + require('path').resolve(__dirname, '../docs') + '/popup.png', fullPage: true });
  assert.deepEqual(errors, []);
  console.log('e2e ok');
  await ctx.close();
})();
