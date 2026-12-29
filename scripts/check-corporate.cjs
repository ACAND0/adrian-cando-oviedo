const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

async function main() {
  const root = path.resolve(__dirname, '..');
  const url = process.argv[2] || pathToFileURL(path.join(root, 'index.html')).href;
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
    assert.equal(await page.locator('[data-carousel] button').count(), 0);
    assert.equal(await page.locator('.case-study').count(), 6);
    assert.equal(await page.locator('.career-item').count(), 6);
    assert.equal(await page.locator('.technology-slide[data-slide]').count(), 8);
    assert.equal(await page.locator('.company-slide[data-slide]').count(), 9);
    const adifSlide = page.locator('.company-slide[data-slide]').filter({ has: page.getByAltText('ADIF', { exact: true }) });
    assert.equal(await adifSlide.count(), 1);
    assert.equal(await adifSlide.locator('.company-relation').innerText(), 'Proyectos\nDesarrollo con Java y Spring\nMigración Documentum');
    await adifSlide.click();
    await page.waitForURL(/#caso-adif$/);
    for (const id of ['caso-adif', 'caso-adif-desarrollo']) {
      const card = page.locator('#' + id);
      assert.equal(await card.locator('details').evaluate(details => details.open), true);
      assert.equal(await card.evaluate(el => getComputedStyle(el, '::before').opacity), '0.58');
    }
    await page.waitForFunction(() => !document.querySelector('.case-study.is-referenced'));
    for (const [name, ids] of [
      ['Repsol', ['caso-repsol']],
      ['NTT DATA', ['trayectoria-repsol', 'trayectoria-adif-migracion', 'trayectoria-adif-desarrollo']],
      ['SERBATIC', ['trayectoria-ferrovial', 'trayectoria-acciona', 'trayectoria-mapfre']],
      ['MAPFRE', ['trayectoria-mapfre']],
      ['INDRA', ['caso-minsait', 'trayectoria-minsait']],
      ['Minsait · Grupo Indra', ['trayectoria-minsait']],
      ['Ferrovial', ['caso-ferrovial']],
      ['ACCIONA', ['caso-acciona']]
    ]) {
      await page.locator('.company-slide[data-slide]').filter({ has: page.getByAltText(name, { exact: true }) }).click();
      const open = await page.locator('.case-study > details[open], .career-copy > details[open], #trayectoria-mapfre > details[open]').evaluateAll(details => details.map(el => el.closest('article').id));
      const highlighted = await page.locator('.is-referenced').evaluateAll(cards => cards.map(el => el.id));
      assert.deepEqual(open.sort(), ids.slice().sort(), name);
      assert.deepEqual(highlighted.sort(), ids.slice().sort(), name);
    }
    assert.deepEqual(await page.locator('.company-slide[data-slide] img').evaluateAll(images => images.slice(0, 3).map(image => image.alt)), ['Minsait · Grupo Indra', 'NTT DATA', 'SERBATIC']);
    assert.match(await page.locator('.company-slide[data-slide]').filter({ has: page.locator('img[alt="INDRA"]') }).innerText(), /Proyecto\s+Desarrollo y mantenimiento/);
    const ids = await page.locator('[id]').evaluateAll(els => els.map(el => el.id));
    assert.equal(new Set(ids).size, ids.length, 'Loop copies must preserve unique IDs');
    assert.equal(await page.locator('[data-carousel-copy]:not([inert]), [data-carousel-copy]:not([aria-hidden="true"])').count(), 0);
    const missing = await page.locator('a[href^="#"]').evaluateAll(links => links.filter(a => !document.getElementById(a.hash.slice(1))).map(a => a.hash));
    assert.deepEqual(missing, []);
    const original = await context.newPage();
    await original.goto(new URL('v1.html', url).href, { waitUntil: 'domcontentloaded' });
    for (const selector of ['.case-study', '.career-item', '.earlier-grid', '.education-body']) {
      const read = els => els.map(el => {
        const copy = el.cloneNode(true);
        copy.querySelector('#trayectoria-mapfre summary')?.remove();
        return copy.textContent.replace(/\s+/g, ' ').trim();
      });
      const expected = await original.locator(selector).evaluateAll(read);
      const actual = await page.locator(selector).evaluateAll(read);
      assert.deepEqual(actual, selector === '.case-study' ? expected.map(text => text.replace(/^\d{2}/, '')) : expected);
    }
    await original.close();
    assert.equal(await page.locator('a[href="v1.html"]').count(), 1);
    assert.equal(await page.locator('footer a[href="v1.html"]').count(), 1);

    const companyTrack = page.locator('#company-track');
    await companyTrack.scrollIntoViewIfNeeded();
    await companyTrack.evaluate(el => {
      const copy = el.querySelector('[data-carousel-copy]');
      el.scrollLeft = copy.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
    });
    const repeatedMinsait = page.locator('#company-track [data-carousel-copy][data-source-index="0"]').first();
    const copyBox = await repeatedMinsait.boundingBox();
    await page.mouse.move(copyBox.x + copyBox.width / 2, copyBox.y + copyBox.height / 2);
    assert.equal(await repeatedMinsait.evaluate(el => el.classList.contains('is-hovered')), true, 'Repeated logos must respond to hover');
    assert.equal(await companyTrack.evaluate(el => getComputedStyle(el).cursor), 'pointer');
    await page.mouse.click(copyBox.x + copyBox.width / 2, copyBox.y + copyBox.height / 2);
    assert.equal(await page.locator('#trayectoria-minsait details').evaluate(el => el.open), true, 'Repeated logos must open the original experience');
    await page.mouse.move(1, 1);

    await page.locator('#profile-slides').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('.hero-slide').nth(1).getAttribute('aria-hidden'), 'false');
    await page.keyboard.press('Home');
    assert.equal(await page.locator('.hero-slide').first().getAttribute('aria-hidden'), 'false');
    for (const id of ['company-track', 'technology-track']) {
      const track = page.locator('#' + id);
      await track.focus();
      await page.keyboard.press('End');
      await page.waitForFunction(id => {
        const el = document.getElementById(id);
        const slides = el.querySelectorAll('[data-slide]');
        const last = slides[slides.length - 1];
        return Math.abs(last.getBoundingClientRect().left - el.getBoundingClientRect().left) < 3;
      }, id);
      await page.keyboard.press('Home');
      await page.waitForFunction(id => document.getElementById(id).scrollLeft < 3, id);
    }
    await page.locator('.company-slide[data-slide][href="#caso-repsol"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#caso-repsol details').evaluate(el => el.open), true);
    await page.locator('[data-solution="integrar"]').click();
    await page.locator('#solucion-integrar .text-link').click();
    assert.equal(await page.locator('#caso-adif-desarrollo details').evaluate(el => el.open), true);
    await page.locator('#caso-adif-desarrollo a[href="#trayectoria-adif-desarrollo"]').click();
    await page.waitForURL(/#trayectoria-adif-desarrollo$/);
    const careerHighlight = page.locator('.is-referenced');
    assert.deepEqual(await careerHighlight.evaluateAll(cards => cards.map(card => card.id)), ['trayectoria-adif-desarrollo']);
    assert.equal(await page.locator('#trayectoria-adif-desarrollo details').evaluate(el => el.open), true);
    await careerHighlight.waitFor({ state: 'detached' });
    await page.locator('.project-preview').first().click();
    assert.equal(await page.locator('dialog').evaluate(el => el.open), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.matches('.project-preview')), true);
    for (const width of [320, 360, 390, 600, 768, 800, 1024, 1440, 1920, 2560, 3840]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Overflow at ' + width);
      for (const id of ['company-track', 'technology-track']) {
        const coverage = await page.locator('#' + id).evaluate(el => {
          const box = el.getBoundingClientRect();
          const copy = el.querySelector('[data-carousel-copy]');
          const cycle = copy.getBoundingClientRect().left - box.left + el.scrollLeft;
          const style = getComputedStyle(el);
          const expected = Math.min(parseFloat(style.getPropertyValue('--content')), innerWidth - 2 * parseFloat(style.getPropertyValue('--gutter')));
          return { width: box.width, left: box.left, viewport: innerWidth, expected, mask: style.maskImage, cycle, max: el.scrollWidth - el.clientWidth };
        });
        assert.ok(Math.abs(coverage.width - coverage.expected) < 2, id + ' must align with the content margins at ' + width);
        assert.ok(Math.abs(coverage.left - (coverage.viewport - coverage.width) / 2) < 2, id + ' must stay centered');
        assert.match(coverage.mask, /linear-gradient/, id + ' must fade into the white page at both edges');
        assert.ok(coverage.max > coverage.cycle, id + ' needs enough repeated artwork for a complete loop at ' + width);
      }
    }
    const expandedIDs = await page.locator('[id]').evaluateAll(els => els.map(el => el.id));
    assert.equal(new Set(expandedIDs).size, expandedIDs.length, 'Extra wide loops must retain unique SVG IDs');
    await page.locator('.company-logo img, .skill-art img').evaluateAll(async images => Promise.all(images.map(image => {
      image.loading = 'eager'; return image.decode();
    })));
    assert.equal(await page.locator('.portrait-frame img').evaluate(el => getComputedStyle(el).filter), 'none');
    for (const logo of ['.logo-dfc', '.logo-rest']) {
      assert.equal(await page.locator(logo).first().evaluate(el => getComputedStyle(el.parentElement).backgroundColor), 'rgba(0, 0, 0, 0)');
    }
    assert.match(await page.locator('.logo-dfc').first().getAttribute('src'), /dfc-light.svg$/);
    const dfc = fs.readFileSync(path.join(root, 'assets/technologies/dfc-light.svg'), 'utf8');
    assert.match(dfc, /text x="72" fill="#111111"/);
    const noJS = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const fallback = await noJS.newPage();
    await fallback.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(await fallback.locator('.map-panel:visible').count(), 4);
    assert.equal(await fallback.locator('[data-carousel-copy]').count(), 0);
    assert.equal(await fallback.locator('[data-carousel] button').count(), 0);
    assert.equal(await fallback.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await noJS.close();

    const moving = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' });
    moving.on('pageerror', e => errors.push(e.message));
    await moving.goto(url, { waitUntil: 'domcontentloaded' });
    await moving.mouse.move(1, 1);
    await moving.waitForFunction(() => document.getElementById('profile-slides').scrollLeft > 100, { timeout: 9000 });
    for (const id of ['company-track', 'technology-track']) {
      const track = moving.locator('#' + id);
      await track.scrollIntoViewIfNeeded();
      await moving.mouse.move(1, 1);
      await moving.waitForFunction(id => document.getElementById(id).closest('[data-carousel]').dataset.moving === 'true', id);
      const before = await track.evaluate(el => el.scrollLeft);
      await moving.waitForTimeout(600);
      const normalDistance = Math.abs(await track.evaluate(el => el.scrollLeft) - before);
      assert.ok(normalDistance > 5, id + ' must move continuously');
      await track.hover();
      await moving.waitForTimeout(300);
      const hoverStart = await track.evaluate(el => el.scrollLeft);
      await moving.waitForTimeout(600);
      const hoverDistance = await track.evaluate(el => el.scrollLeft) - hoverStart;
      assert.ok(hoverDistance > normalDistance * 0.6 && hoverDistance < normalDistance * 1.5, 'Hover must keep a constant speed: ' + id);
      await moving.mouse.move(1, 1);
      await track.focus();
      let still = await track.evaluate(el => el.scrollLeft);
      await moving.waitForTimeout(300);
      assert.ok(Math.abs(await track.evaluate(el => el.scrollLeft) - still) < 2, 'Keyboard focus must pause ' + id);
      await track.evaluate(el => {
        const cycle = el.querySelector('[data-carousel-copy]').getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
        el.scrollLeft = cycle - 15;
      });
      await moving.locator('.brand').first().focus();
      await track.scrollIntoViewIfNeeded();
      await moving.mouse.move(1, 1);
      await moving.waitForTimeout(1100);
      assert.ok(await track.evaluate(el => el.scrollLeft) < 200, 'The loop must wrap seamlessly to the first artwork: ' + id);
    }
    await moving.locator('#technology-track').scrollIntoViewIfNeeded();
    await moving.mouse.move(1, 1);
    await moving.emulateMedia({ reducedMotion: 'reduce' });
    await moving.waitForFunction(() => [...document.querySelectorAll('[data-carousel]')].every(el => el.dataset.moving === 'false'));
    const still = await moving.locator('#technology-track').evaluate(el => el.scrollLeft);
    await moving.waitForTimeout(300);
    assert.equal(await moving.locator('#technology-track').evaluate(el => el.scrollLeft), still);
    await moving.close();

    fs.mkdirSync(path.join(root, 'outputs'), { recursive: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('.portrait-frame img').evaluate(el => el.decode());
    await page.screenshot({ path: path.join(root, 'outputs/corporate-desktop.png'), animations: 'disabled' });
    await page.locator('#technology-track').focus();
    await page.keyboard.press('End');
    await page.screenshot({ path: path.join(root, 'outputs/corporate-logos-light.png'), animations: 'disabled' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.screenshot({ path: path.join(root, 'outputs/corporate-mobile.png'), animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log('PASS: constant speed with and without hover, content margins and fades through 4K, seamless loops, INDRA project, automatic hero, keyboard/focus pause, reduced motion, logos, preserved content, modal and no-JS.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
