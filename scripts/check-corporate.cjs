const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

async function main() {
  const root = path.resolve(__dirname, '..');
  const url = process.argv[2] || pathToFileURL(path.join(root, 'corporativo.html')).href;
  const originalURL = url.replace(/corporativo\.html(?:\?.*)?$/, 'index.html');
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    if (url.startsWith('http')) assert.equal(response.status(), 200);
    assert.equal(await page.locator('[data-carousel]').count(), 3);
    assert.equal(await page.locator('.case-study').count(), 6);
    assert.equal(await page.locator('.career-item').count(), 6);
    assert.equal(await page.locator('.technology-slide').count(), 8);
    assert.ok(await page.locator('.company-slide').count() >= 7);
    const ids = await page.locator('[id]').evaluateAll(els => els.map(el => el.id));
    assert.equal(new Set(ids).size, ids.length);
    const missing = await page.locator('a[href^="#"]').evaluateAll(links => links.filter(a => !document.getElementById(a.hash.slice(1))).map(a => a.hash));
    assert.deepEqual(missing, []);
    const original = await context.newPage();
    await original.goto(originalURL, { waitUntil: 'domcontentloaded' });
    // Alternate styling must preserve the evidence, dates and responsibilities verbatim.
    for (const selector of ['.case-study', '.career-item', '.earlier-grid', '.education-body']) {
      const read = els => els.map(el => el.textContent.replace(/\s+/g, ' ').trim());
      const expected = await original.locator(selector).evaluateAll(read);
      const actual = await page.locator(selector).evaluateAll(read);
      if (selector === '.case-study') {
        assert.deepEqual(actual, expected.map(text => text.replace(/^\d{2}/, '')));
      } else assert.deepEqual(actual, expected);
    }
    assert.equal(await original.locator('a.alternative-link').getAttribute('href'), 'corporativo.html');
    await original.close();

    const hero = page.locator('.hero-carousel');
    await hero.locator('[data-next]').click();
    await page.waitForFunction(() => document.querySelector('.hero-carousel [data-carousel-status]').textContent === '2 / 3');
    assert.equal(await page.locator('.hero-slide').nth(0).evaluate(el => el.inert), true);
    assert.equal(await page.locator('.hero-slide').nth(1).evaluate(el => el.inert), false);
    await page.locator('#profile-slides').focus();
    await page.keyboard.press('End');
    await page.waitForFunction(() => document.querySelector('.hero-carousel [data-next]').disabled);
    await page.keyboard.press('Home');
    await page.waitForFunction(() => document.querySelector('.hero-carousel [data-prev]').disabled);
    assert.equal(await hero.locator('[data-carousel-status]').textContent(), '1 / 3');
    for (const id of ['company-track', 'technology-track']) {
      const track = page.locator('#' + id);
      const rail = page.locator('[data-carousel]').filter({ has: track });
      await rail.locator('[data-next]').click();
      await page.waitForFunction(id => document.getElementById(id).scrollLeft > 10, id);
      await track.focus();
      await page.keyboard.press('End');
      await page.waitForFunction(id => { const el = document.getElementById(id); return el.scrollLeft >= el.scrollWidth - el.clientWidth - 3; }, id);
      await page.keyboard.press('Home');
      await page.waitForFunction(id => document.getElementById(id).scrollLeft < 3, id);
    }
    await page.locator('.company-slide[href="#caso-repsol"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#caso-repsol details').evaluate(el => el.open), true);
    await page.locator('[data-solution="integrar"]').click();
    await page.locator('#solucion-integrar .text-link').click();
    assert.equal(await page.locator('#caso-adif-desarrollo details').evaluate(el => el.open), true);
    await page.locator('.project-preview').first().click();
    assert.equal(await page.locator('dialog').evaluate(el => el.open), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.matches('.project-preview')), true);

    for (const width of [320, 360, 390, 600, 768, 800, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Overflow at ' + width);
      // The final slide must remain reachable after each responsive change.
      await page.locator('#technology-track').focus();
      await page.keyboard.press('End');
      await page.waitForFunction(() => { const el = document.getElementById('technology-track'); return el.scrollLeft >= el.scrollWidth - el.clientWidth - 3; });
    }
    await page.locator('.company-logo img, .skill-art img').evaluateAll(async images => {
      await Promise.all(images.map(image => { image.loading = 'eager'; return image.decode(); }));
    });
    assert.equal(await page.locator('.portrait-frame img').evaluate(el => getComputedStyle(el).filter), 'none');
    assert.match(await page.locator('.portrait-frame').evaluate(el => getComputedStyle(el).backgroundImage), /101, 114, 125/);
    assert.equal(await page.locator('#profile-slides').evaluate(el => getComputedStyle(el).scrollBehavior), 'auto');
    assert.equal(await page.locator('.company-slide').first().evaluate(el => el.getAttribute('role')), null, 'Company logos must remain native links');
    const noJS = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const fallback = await noJS.newPage();
    await fallback.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(await fallback.locator('.map-panel:visible').count(), 4);
    assert.equal(await fallback.locator('.hero-slide[inert]').count(), 0);
    assert.equal(await fallback.locator('[data-carousel-controls]:visible').count(), 0);
    assert.equal(await fallback.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await noJS.close();

    fs.mkdirSync(path.join(root, 'outputs'), { recursive: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('.portrait-frame img').evaluate(el => el.decode());
    await page.screenshot({ path: path.join(root, 'outputs/corporate-desktop.png'), animations: 'disabled' });
    await page.locator('#soluciones').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(root, 'outputs/corporate-expertise.png'), animations: 'disabled' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.screenshot({ path: path.join(root, 'outputs/corporate-mobile.png'), animations: 'disabled' });
    await page.locator('#tecnologias').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(root, 'outputs/corporate-mobile-logos.png'), animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log('PASS: 3 carousels, buttons and keyboard, all logos decoded, preserved professional content, deep links, map, modal, 9 viewport widths, reduced motion and no-JS fallback.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
