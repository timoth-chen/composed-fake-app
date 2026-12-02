const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const dist = path.resolve(__dirname, '../dist');
const origin = 'http://composed.test';

async function verifySettings(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width === 390 });
  const at = selector => page.locator(selector);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(origin + '/**', route => {
    const pathname = new URL(route.request().url()).pathname;
    return route.fulfill({ path: path.join(dist, pathname === '/' ? 'index.html' : pathname) });
  });
  try {
    await page.goto(origin + '/?recording=1');
    await at('.settings-menu > summary').click();
    assert.equal(await at('#record-mode, #reset-demo').count(), 0);
    await at('#my-style > summary').click();
    await at('input[name="aesthetic"][value="Workwear"]').check();
    assert.equal(await at('#my-style-current').textContent(), 'Workwear');
    await at('#theme-mobile').click();
    assert.equal(await at('body.dark').count(), 1);
    await page.reload();
    assert.equal(await at('body.dark').count(), 1);
    assert.equal(await at('#my-style-current').textContent(), 'Workwear');
    await at('.settings-menu > summary').click();
    const download = page.waitForEvent('download');
    await at('#settings-export').click();
    const exportFile = await download;
    assert.equal(exportFile.suggestedFilename(), 'composed-wardrobe.json');
    const wardrobe = JSON.parse(await fs.readFile(await exportFile.path(), 'utf8'));
    assert.equal(wardrobe.pieces.length, 21);
    await page.keyboard.press('Escape');
    assert.equal(await at('.settings-menu[open]').count(), 0);
    assert.equal(await at('.settings-menu > summary:focus').count(), 1);

    await at('[data-timing=soon]').click();
    await at('#lock-tomorrow').click();
    await at('#accept-outfit').click();
    await at('#view-plan-log').click();
    await at('[data-plan-date]').waitFor();
    await at('.settings-menu > summary').click();
    page.once('dialog', dialog => dialog.dismiss());
    await at('#clear-history').click();
    assert.equal(await at('[data-plan-date]').count(), 1);
    page.once('dialog', dialog => dialog.accept());
    await at('#clear-history').click();
    await at('#outfit-intake').waitFor();
    await page.reload();
    await at('[data-tab=Log]').click();
    assert.equal(await at('[data-plan-date]').count(), 0);
    assert.deepEqual(errors, []);
    console.log(`PASS public Settings at ${width}px`);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [390, 1440]) await verifySettings(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
