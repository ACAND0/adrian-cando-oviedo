const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

async function main() {
  const root = path.resolve(__dirname, '..');
  const url = process.argv[2] || pathToFileURL(path.join(root, 'index.html')).href;
  const originalURL = new URL('v1.html', url).href;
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
    assert.deepEqual(await page.locator('.company-slide img').evaluateAll(images => images.slice(0, 3).map(image => image.alt)), ['Minsait · Grupo Indra', 'NTT DATA', 'SERBATIC']);
    assert.equal(await page.locator('[data-rotation]').isDisabled(), true);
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
    assert.equal(await original.locator('a.alternative-link').getAttribute('href'), 'index.html');
    assert.equal(await page.locator('.original-link').getAttribute('href'), 'v1.html');
    const alias = await context.newPage();
    await alias.goto(new URL('corporativo.html?source=legacy#caso-adif-desarrollo', url).href, { waitUntil: 'domcontentloaded' });
    await alias.waitForURL(/index\.html\?source=legacy#caso-adif-desarrollo$/);
    assert.equal(await alias.locator('#caso-adif-desarrollo details').evaluate(el => el.open), true);
    await alias.close();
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
    assert.equal(await fallback.locator('[data-rotation]:visible').count(), 0);
    assert.equal(await fallback.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await noJS.close();

    const moving = await context.newPage();
    await moving.emulateMedia({ reducedMotion: 'no-preference' });
    await moving.clock.install();
    await moving.goto(url, { waitUntil: 'domcontentloaded' });
    await moving.locator('.companies-section').scrollIntoViewIfNeeded();
    await moving.mouse.move(1, 1);
    // Let the browser deliver the initial viewport observation before advancing time.
    await moving.waitForTimeout(100);
    await moving.clock.runFor(4800);
    await moving.waitForTimeout(600); // Native smooth scrolling runs on the compositor clock.
    const position = () => moving.locator('#company-track').evaluate(el => el.scrollLeft);
    assert.ok(await position() > 10, 'Company logos must advance automatically');
    await moving.locator('#company-track').hover();
    await moving.clock.runFor(600);
    let still = await position();
    await moving.clock.runFor(8000);
    assert.ok(Math.abs(await position() - still) < 2, 'Hover must pause the movement');
    await moving.mouse.move(1, 1);
    await moving.clock.runFor(4800);
    await moving.waitForTimeout(600);
    assert.ok(Math.abs(await position() - still) > 10, 'Leaving the rail must resume movement');
    await moving.locator('[data-rotation]').click();
    assert.equal(await moving.locator('[data-rotation]').textContent(), 'Activar movimiento');
    await moving.mouse.move(1, 1);
    still = await position();
    await moving.clock.runFor(8000);
    assert.ok(Math.abs(await position() - still) < 2, 'Explicit pause must persist');
    await moving.locator('[data-rotation]').click();
    await moving.mouse.move(1, 1);
    await moving.clock.runFor(4800);
    await moving.waitForTimeout(600);
    assert.ok(Math.abs(await position() - still) > 10, 'Explicit resume must work');
    await moving.emulateMedia({ reducedMotion: 'reduce' });
    await moving.waitForTimeout(100);
    await moving.clock.runFor(600);
    assert.equal(await moving.locator('[data-rotation]').isDisabled(), true);
    still = await position();
    await moving.clock.runFor(8000);
    assert.ok(Math.abs(await position() - still) < 2, 'Reduced motion must stop rotation');
    assert.equal(await moving.locator('#profile-slides').evaluate(el => el.scrollLeft), 0);
    assert.equal(await moving.locator('#technology-track').evaluate(el => el.scrollLeft), 0);
    await moving.close();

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
    console.log('PASS: companies before projects; automatic movement, hover pause, play/pause and reduced motion; 3 carousels, keyboard, logos, preserved content, links, modal, 9 widths and no-JS.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
