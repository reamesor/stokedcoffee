import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.STOKED_TEST_URL || 'http://localhost:5173';
const reviewDir = process.env.STOKED_REVIEW_DIR;
const browser = await chromium.launch({ headless: true });
const everyday = ['Espresso', 'Americano', 'Latte', 'Cappuccino', 'Cortado'];
const modes = ['normal', 'paused', 'reduced'];
if (reviewDir) await mkdir(reviewDir, { recursive: true });

async function assertDrink(page, expected, context) {
  const card = page.locator('.drink-detail');
  const content = card.locator('.detail-content');
  await content.waitFor({ state: 'visible' });
  const heading = (await content.locator('h3').innerText()).replace(/\s+/g, ' ').trim();
  assert.ok(heading.toLowerCase().includes(expected.toLowerCase()), `${context}: expected ${expected}, got ${heading}`);
  assert.ok((await content.locator('p').innerText()).trim().length > 40, `${context}: missing drink description`);
  assert.ok((await card.locator('.detail-top').innerText()).trim().length > 5, `${context}: missing drink note`);
  assert.ok((await card.locator('.detail-bottom').innerText()).trim().length > 5, `${context}: missing drink mood`);

  // Playwright's isVisible does not detect opacity: 0. Inspect the whole
  // ancestor chain so a paused entry animation cannot silently hide content.
  const visibility = await content.evaluate(el => {
    let opacity = 1;
    let hidden = false;
    for (let node = el; node instanceof HTMLElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      opacity *= Number(style.opacity);
      hidden ||= style.display === 'none' || style.visibility !== 'visible';
    }
    return { opacity, hidden };
  });
  assert.ok(visibility.opacity > 0.95 && !visibility.hidden, `${context}: drink details are visually hidden (${JSON.stringify(visibility)})`);

  const visual = content.locator('.drink-visual');
  assert.equal(await visual.count(), 1, `${context}: missing drink visual`);
  await visual.locator('img, svg[role="img"]').waitFor({ state: 'visible' });
  const image = visual.locator('img');
  if (await image.count()) {
    await image.evaluate(async el => { if (!el.complete) await el.decode(); });
    assert.ok(await image.evaluate(el => el.complete && el.naturalWidth > 0 && el.naturalHeight > 0), `${context}: drink photo did not load`);
    assert.ok((await image.getAttribute('alt'))?.trim(), `${context}: drink photo has no description`);
  } else {
    const illustration = visual.locator('svg[role="img"]');
    const label = await illustration.getAttribute('aria-label');
    const title = await illustration.locator('title').allTextContents();
    assert.ok(label?.trim() || title.join('').trim(), `${context}: drink illustration has no accessible description`);
  }

  // Compare untransformed layout positions: the printed-card rotation is
  // decorative and would otherwise distort axis-aligned bounding boxes.
  const layout = await card.evaluate(el => {
    function box(node) {
      let left = 0;
      let top = 0;
      for (let item = node; item; item = item.offsetParent) {
        left += item.offsetLeft;
        top += item.offsetTop;
      }
      return { left, top, right: left + node.offsetWidth, bottom: top + node.offsetHeight };
    }
    const panel = box(el);
    const body = box(el.querySelector('.detail-content'));
    const footer = box(el.querySelector('.detail-bottom'));
    const visual = el.querySelector('.drink-visual');
    const style = getComputedStyle(visual);
    return {
      contentFits: body.left >= panel.left && body.right <= panel.right && body.bottom <= panel.bottom,
      footerClearance: footer.top - body.bottom,
      visualOpacity: Number(style.opacity),
      visualHeight: visual.getBoundingClientRect().height,
      pageOverflow: document.documentElement.scrollWidth - innerWidth,
      clippedContainers: [...el.querySelectorAll('.detail-content, .drink-visual')].filter(node => {
        const css = getComputedStyle(node);
        return ['hidden', 'clip'].includes(css.overflowY) && node.scrollHeight > node.clientHeight + 2;
      }).length,
    };
  });
  assert.ok(layout.contentFits, `${context}: details escape their card`);
  assert.ok(layout.footerClearance >= -1, `${context}: details overlap the card footer by ${-layout.footerClearance}px`);
  assert.ok(layout.visualOpacity > 0.95 && layout.visualHeight > 40, `${context}: drink visual is hidden or collapsed`);
  assert.equal(layout.clippedContainers, 0, `${context}: drink content is clipped`);
  assert.ok(layout.pageOverflow <= 1, `${context}: menu overflows the viewport`);
}

try {
  for (const width of [1366, 600, 390, 320]) {
    for (const mode of modes) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
        storageState: {
          cookies: [],
          origins: [{
            origin: new URL(origin).origin,
            localStorage: [{ name: 'stoked-motion-paused', value: String(mode === 'paused') }],
          }],
        },
        ...(width < 500 ? { isMobile: true, hasTouch: true } : {}),
      });
      const page = await context.newPage();
      const response = await page.goto(origin + '/menu');
      assert.equal(response.status(), 200, `menu ${width}px/${mode}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(paused => document.querySelector('.stoked-site').classList.contains('motion-paused') === paused, mode === 'paused');

      for (const name of everyday) {
        await page.locator('.drink-row').filter({ has: page.locator('.drink-name', { hasText: new RegExp(`^${name}$`) }) }).click();
        await assertDrink(page, name, `${width}px/${mode}/${name}`);
      }
      await page.getByRole('tab', { name: /The signatures/ }).click();
      await assertDrink(page, 'Midnight Campfire', `${width}px/${mode}/Midnight Campfire`);
      if (reviewDir) {
        await page.locator('.drink-detail').scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${reviewDir}/menu-${width}-${mode}-signature.png` });
      }

      if (mode === 'paused') {
        await page.getByRole('tab', { name: /The everyday/ }).click();
        await assertDrink(page, 'Latte', `${width}px/paused/category switch`);
        const previous = await page.locator('.detail-content h3').innerText();
        await page.getByRole('button', { name: 'Pick my pour', exact: true }).click();
        const picked = (await page.locator('.detail-content h3').innerText()).replace(/\s+/g, ' ').trim();
        assert.notEqual(picked, previous, 'Shuffle should select another drink');
        await assertDrink(page, picked, `${width}px/paused/shuffle`);

        // Motion controls live in the FAQ; navigating away and returning must
        // preserve both the preference and visible, complete menu content.
        await page.goto(origin + '/faq');
        await page.getByRole('button', { name: 'Can I reduce motion?', exact: true }).click();
        await page.getByRole('button', { name: 'Resume site motion', exact: true }).click();
        await page.waitForFunction(() => !document.querySelector('.stoked-site').classList.contains('motion-paused'));
        await page.getByRole('button', { name: 'Pause site motion', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('.stoked-site').classList.contains('motion-paused'));
        await page.goto(origin + '/menu');
        await page.waitForFunction(() => document.querySelector('.stoked-site').classList.contains('motion-paused'));
        await page.getByRole('tab', { name: /The signatures/ }).click();
        await assertDrink(page, 'Midnight Campfire', `${width}px/FAQ pause then selection`);
        await page.reload();
        await page.waitForFunction(() => document.querySelector('.stoked-site').classList.contains('motion-paused'));
        await assertDrink(page, 'Latte', `${width}px/pause persisted after reload`);
      }
      await context.close();
      console.log(`Menu ${width}px/${mode}: all six drinks have visible descriptions, visuals, and unclipped card details.`);
    }
  }
} finally {
  await browser.close();
}
