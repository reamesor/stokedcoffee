import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.STOKED_TEST_URL || 'http://localhost:5173';
const reviewDir = process.env.STOKED_REVIEW_DIR;
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const routes = ['/', '/story', '/menu', '/next', '/faq', '/host', '/merch', '/privacy'];
if (reviewDir) await mkdir(reviewDir, { recursive: true });

async function open(route, width = 1366) {
  await page.setViewportSize({ width, height: 900 });
  const response = await page.goto(origin + route);
  assert.equal(response.status(), 200, route);
  await page.evaluate(() => document.fonts.ready);
}
async function shot(name) {
  if (reviewDir) await page.screenshot({ path: `${reviewDir}/${name}.png` });
}
function sameBox(before, after, message) {
  for (const key of ['x', 'y', 'width', 'height']) {
    assert.ok(Math.abs(before[key] - after[key]) < 0.5, `${message}: ${key} moved`);
  }
}

try {
  for (const width of [1366, 768, 600, 390, 320]) {
    for (const route of routes) {
      await open(route, width);
      const layout = await page.evaluate(() => {
        const nav = document.querySelector('.footer-nav');
        const links = [...nav.children].map(el => el.getBoundingClientRect());
        const gaps = links.slice(1).map((rect, i) => rect.left - links[i].right);
        const header = document.querySelector('.site-header');
        const brand = header.querySelector('.nav-brand').getBoundingClientRect();
        const toggle = header.querySelector('.mobile-toggle');
        const action = getComputedStyle(toggle).display !== 'none' ? toggle : header.querySelector('nav');
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          footerVisible: getComputedStyle(nav).display !== 'none',
          footerRows: new Set(links.map(r => Math.round(r.top))).size,
          footerGapSpread: Math.max(...gaps) - Math.min(...gaps),
          headerOverlap: brand.right - action.getBoundingClientRect().left,
        };
      });
      assert.ok(layout.overflow <= 1, `${route} at ${width}px overflows`);
      assert.equal(layout.footerVisible, width > 960, `${route} at ${width}px has the wrong footer navigation visibility`);
      if (width > 960) {
        assert.equal(layout.footerRows, 1, `${route} at ${width}px wraps footer links`);
        assert.ok(layout.footerGapSpread < 1, `${route} at ${width}px has uneven footer gaps`);
      }
      assert.ok(layout.headerOverlap <= 0, `${route} at ${width}px crowds header controls`);
    }
  }
  console.log('All 8 routes: desktop footer links align, mobile footer navigation is hidden, and pages fit at 5 widths.');

  await open('/');
  const primary = page.locator('.stage-bottom > .button');
  const nextLink = page.locator('.stage-bottom > .text-link');
  await nextLink.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const restingButton = await primary.boundingBox();
  const restingLink = await nextLink.boundingBox();
  await nextLink.hover();
  await page.waitForTimeout(220);
  sameBox(restingButton, await primary.boundingBox(), 'Hovering the separate link shifts the button');
  sameBox(restingLink, await nextLink.boundingBox(), 'Hovering changes link geometry');
  assert.notEqual(await nextLink.locator('svg').evaluate(el => getComputedStyle(el).transform), 'none');
  await page.mouse.move(0, 0);
  await nextLink.focus();
  sameBox(restingButton, await primary.boundingBox(), 'Focusing the link shifts the button');
  await primary.hover();
  await page.waitForTimeout(220);
  sameBox(restingLink, await nextLink.boundingBox(), 'Hovering the button shifts its neighboring link');
  console.log('Independent hover and keyboard focus keep neighboring controls stationary.');

  for (const width of [1366, 390]) {
    await open('/faq', width);
    const question = page.getByRole('button', { name: 'Where can I find you?', exact: true });
    await question.click();
    const insets = await page.evaluate(() => {
      const q = getComputedStyle(document.querySelector('[data-slot=accordion-trigger]'));
      const a = getComputedStyle(document.querySelector('[data-slot=accordion-content] > div'));
      return { left: parseFloat(q.paddingLeft), right: parseFloat(q.paddingRight), answer: parseFloat(a.paddingLeft) };
    });
    assert.ok(insets.left >= 20);
    assert.equal(insets.left, insets.right);
    assert.equal(insets.left, insets.answer);
    await page.waitForTimeout(220);
    await shot(`faq-${width}`);
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    await shot(`footer-${width}`);
  }
  await open('/menu', 600);
  await page.getByRole('tab', { name: /The signatures/ }).click();
  assert.equal(await page.locator('.menu-layout').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 1);
  await shot('menu-600');
  await open('/merch', 320);
  const heading = await page.locator('.merch-page-heading > div').boundingBox();
  const stamp = await page.locator('.merch-soon-stamp').boundingBox();
  assert.ok(heading.x + heading.width + 16 <= stamp.x || heading.y + heading.height + 16 <= stamp.y, 'Merch stamp crowds the heading');
  await shot('merch-320');
  await open('/host', 390);
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
  const menu = await page.getByRole('dialog').boundingBox();
  assert.ok(menu.x >= 12 && menu.x + menu.width <= 378, 'Mobile navigation clips');
  await page.waitForTimeout(250);
  await shot('navigation-390');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: 'Event type', exact: true }).click();
  await page.getByRole('option', { name: 'Brand', exact: true }).click();
  await shot('host-390');
  console.log('Expanded FAQ, tablet menu, mobile navigation, host select, and merch heading pass.');
} finally {
  await browser.close();
}
