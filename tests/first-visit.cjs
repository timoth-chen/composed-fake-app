const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const at = selector => page.locator(selector);
      await page.goto(process.env.APP_URL);
      await at('.settings-menu > summary').click();
      assert.equal(await at('#record-mode').isVisible(), false);
      assert.equal(await at('#reset-demo').isVisible(), false);
      await page.keyboard.press('Escape');
      await at('input[name=occasion][value="1"]').check();
      await at('input[name=impression][value="Relaxed"]').check();
      await at('#lock-tomorrow').click();
      await at('.stylist-pick').waitFor();
      const result = async () => ({
        photo: await at('.model-turn-sheet').getAttribute('src'),
        pieces: await at('.outfit-piece-thumb span').allTextContents(),
        advice: await at('.pick-details').textContent(),
      });
      const first = await result();
      await at('[data-tab=Wardrobe]').click();
      await at('[data-wardrobe-view=Rack]').click();
      await at('[data-rail]').first().click();
      assert.ok((await at('#rail-name').innerText()).trim());
      await at('[data-wardrobe-view=List]').click();
      assert.equal(await at('.item-name').count(), 21);
      await at('[data-tab=Today]').click();
      await at('.stylist-pick').waitFor();
      assert.deepEqual(await result(), first);
      await page.close();
    }
    console.log('PASS public first visit on phone and desktop');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
