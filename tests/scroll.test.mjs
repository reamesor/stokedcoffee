import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.STOKED_TEST_URL || 'http://localhost:5173';
const reviewDir = process.env.STOKED_REVIEW_DIR;
const routes = ['/', '/story', '/menu', '/next', '/faq', '/host', '/merch', '/privacy'];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ reducedMotion: 'no-preference' });
if (reviewDir) await mkdir(reviewDir, { recursive: true });

// Observe real scrolling until it has stopped; a CSS property alone does not
// prove that wheel gestures land correctly or that long panels remain usable.
async function settledScroll(target = page) {
  return target.evaluate(() => new Promise((resolve, reject) => {
    const started = performance.now();
    let previous = scrollY;
    let stable = 0;
    function sample(now) {
      stable = Math.abs(scrollY - previous) < 0.1 ? stable + 1 : 0;
      previous = scrollY;
      if (now - started > 450 && stable >= 16) return resolve(scrollY);
      if (now - started > 7000) return reject(new Error('Scrolling did not settle'));
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }));
}
async function open(route, width, height) {
  await page.setViewportSize({ width, height });
  const response = await page.goto(origin + route);
  assert.equal(response.status(), 200, `${route} responds successfully`);
  await page.evaluate(() => document.fonts.ready);
  await settledScroll();
}
async function shot(name) {
  if (reviewDir) await page.screenshot({ path: `${reviewDir}/${name}.png` });
}
async function wheel(delta) {
  const size = page.viewportSize();
  await page.mouse.move(size.width / 2, size.height / 2);
  await page.mouse.wheel(0, delta);
  return settledScroll();
}
function assertContained(inside, outside, message, inset = 0) {
  assert.ok(inside.x >= outside.x + inset - 1 && inside.x + inside.width <= outside.x + outside.width - inset + 1 && inside.y >= outside.y + inset - 1 && inside.y + inside.height <= outside.y + outside.height - inset + 1, `${message}: ${JSON.stringify({ inside, outside, inset })}`);
}

const openingViewports = [
  [320, 568], [375, 667], [390, 844], [430, 932], [1366, 900],
  [1512, 768], [1440, 700], [1366, 650], [1280, 600], [1024, 600], [1920, 700], [1280, 500], [768, 600], [600, 500],
];

async function inspectOpening() {
  return page.evaluate(() => {
    const stage = document.querySelector('.brand-stage');
    const css = getComputedStyle(stage);
    const header = document.querySelector('.site-header').getBoundingClientRect();
    const marquee = document.querySelector('.marquee').getBoundingClientRect();
    const hint = document.querySelector('.play-hint');
    const transform = getComputedStyle(hint).transform;
    const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
    const issues = [];
    const elements = [];
    const required = {
      logo: '.brand-hero', hint: '.play-hint', Lid: '.hero-lid',
      coffee: '.original-cup img', 'coffee caption': '.original-cup > span',
      'opening copy': '.stage-bottom > p',
      'address sticker': '.stage-sticker', 'coffee mark': '.stage-mark',
    };
    function visible(node) {
      for (let item = node; item instanceof Element; item = item.parentElement) {
        const style = getComputedStyle(item);
        if (style.display === 'none' || style.visibility !== 'visible' || +style.opacity === 0) return false;
      }
      return node.getBoundingClientRect().width > 0 && node.getBoundingClientRect().height > 0;
    }
    for (const [name, selector] of Object.entries(required)) {
      const node = document.querySelector(selector);
      if (!node || !visible(node)) issues.push(`${name} is missing or hidden`);
      else elements.push({ name, node });
    }
    const actions = [...document.querySelectorAll('.stage-bottom > a')].filter(visible);
    if (!actions.length) issues.push('opening has no usable call to action');
    for (const node of actions) elements.push({ name: node.textContent.trim(), node });
    const boxes = elements.map(({ name, node }) => {
      let r = node.getBoundingClientRect();
      // object-fit: contain leaves empty space in the image element. Measure
      // the rendered image rather than treating its rotated empty corners as
      // coffee ink that collides with the caption below it.
      if (node instanceof HTMLImageElement && getComputedStyle(node).objectFit === 'contain' && node.naturalWidth) {
        const fit = Math.min(node.clientWidth / node.naturalWidth, node.clientHeight / node.naturalHeight);
        const style = getComputedStyle(node);
        const transform = new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform);
        const paintedWidth = Math.abs(transform.a) * node.naturalWidth * fit + Math.abs(transform.c) * node.naturalHeight * fit;
        const paintedHeight = Math.abs(transform.b) * node.naturalWidth * fit + Math.abs(transform.d) * node.naturalHeight * fit;
        r = new DOMRect(r.x + (r.width - paintedWidth) / 2, r.y + (r.height - paintedHeight) / 2, paintedWidth, paintedHeight);
      }
      if (r.left < 15 || r.right > innerWidth - 15) issues.push(`${name} escapes the side gutters`);
      if (r.top < header.bottom - 1 || r.bottom > innerHeight + 1) issues.push(`${name} is outside the visible opening screen (${r.top.toFixed(1)}–${r.bottom.toFixed(1)})`);
      for (let ancestor = node.parentElement; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
        const style = getComputedStyle(ancestor);
        const a = ancestor.getBoundingClientRect();
        if (['hidden', 'clip'].includes(style.overflowY) && (r.top < a.top - 1 || r.bottom > a.bottom + 1)) issues.push(`${name} is clipped by ${ancestor.className}`);
      }
      return { name, x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
    });
    for (let i = 0; i < boxes.length; i++) {
      for (const b of boxes.slice(i + 1)) {
        const a = boxes[i];
        const overlapX = Math.min(a.right, b.right) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
        if (overlapX > 2 && overlapY > 2) issues.push(`${a.name} overlaps ${b.name} (${overlapX.toFixed(1)}×${overlapY.toFixed(1)}px)`);
      }
    }
    if (Math.abs(marquee.bottom - innerHeight) > 2) issues.push(`marquee ends at ${marquee.bottom.toFixed(1)}, expected ${innerHeight}`);
    if (marquee.top < header.bottom || marquee.height < 40) issues.push('marquee is clipped or collapsed');
    if (parseFloat(css.paddingLeft) < 16 || Math.abs(parseFloat(css.paddingLeft) - parseFloat(css.paddingRight)) > 1) issues.push('page gutters are inadequate or unequal');
    if (Math.abs(Math.atan2(matrix.b, matrix.a)) > 0.001) issues.push('nudge caption is tilted');
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('page overflows horizontally');
    if (innerWidth <= 960) for (const node of actions) if (node.getBoundingClientRect().height < 44) issues.push(`${node.textContent.trim()} touch target is too small`);
    return { issues, boxes, scrollY };
  });
}

try {
  const compositionIssues = [];
  for (const [width, height] of openingViewports) {
    await open('/', width, height);
    await page.mouse.move(1, 1);
    await page.locator('.original-cup img').evaluate(async image => { if (!image.complete) await image.decode(); });
    const fresh = await inspectOpening();
    compositionIssues.push(...fresh.issues.map(issue => `${width}×${height} fresh: ${issue}`));
    await shot(`opening-${width}x${height}`);
    const scrolled = await wheel(height * 0.72);
    const landing = await page.evaluate(() => {
      const top = document.querySelector('.home-doors').getBoundingClientRect().top;
      const header = document.querySelector('.site-header').getBoundingClientRect().bottom;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      return { top, header, expectedScroll: Math.max(0, Math.min(top + scrollY - header, maxScroll)) };
    });
    if (scrolled <= 0 || Math.abs(scrolled - landing.expectedScroll) > 2) compositionIssues.push(`${width}×${height}: wheel misses the section start or natural page end (${JSON.stringify(landing)})`);
    await shot(`doors-${width}x${height}`);
    await wheel(-height * 3);
    const returned = await inspectOpening();
    compositionIssues.push(...returned.issues.map(issue => `${width}×${height} snap return: ${issue}`));
    if (returned.scrollY > 1) compositionIssues.push(`${width}×${height}: return snap hides the top of the opening screen (${returned.scrollY}px)`);
  }
  assert.equal(compositionIssues.length, 0, `Opening composition defects:\n${compositionIssues.join('\n')}`);
  console.log(`Complete opening artwork and every visible CTA fit without overlaps at ${openingViewports.length} phone, laptop, and desktop sizes, including snap returns.`);

  // A later panel near the end of the page may be clamped by the document's
  // natural bottom. Verify that landing, rather than expecting empty filler.
  for (const [width, height] of [[390, 844], [1366, 650], [1512, 768], [1920, 700]]) {
    await open('/', width, height);
    for (const selector of ['.home-doors', '.home-next-strip', '.site-footer']) {
      const target = await page.locator(selector).evaluate(el => {
        const header = document.querySelector('.site-header').getBoundingClientRect();
        return Math.max(0, Math.min(el.getBoundingClientRect().top + scrollY - header.bottom, document.documentElement.scrollHeight - innerHeight));
      });
      for (let attempt = 0; attempt < 6; attempt++) {
        const current = await page.evaluate(() => scrollY);
        if (Math.abs(current - target) <= 2) break;
        await wheel(Math.max(100, target - current));
      }
      const actual = await page.evaluate(() => scrollY);
      assert.ok(Math.abs(actual - target) <= 2, `${width}×${height}: cannot land on ${selector} (${actual} instead of ${target})`);
      await shot(`section-${selector.slice(1)}-${width}x${height}`);
    }
  }
  console.log('Remaining home sections settle at their start or the natural page end without unreachable content.');

  for (const [width, height] of [[390, 667], [1512, 768], [1366, 650], [1280, 600], [1920, 700]]) {
    for (const route of ['/', '/menu', '/next']) {
      await open(route, width, height);
      for (let step = 0; step < 16; step++) {
        await wheel(height * 6);
        if (await page.locator('.site-footer').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight + 1)) break;
      }
      const closing = await page.evaluate(() => {
        const scene = document.querySelector('.closing-scene').getBoundingClientRect();
        return {
          top: scene.top, height: scene.height,
          header: document.querySelector('.site-header').getBoundingClientRect().bottom,
          bottom: document.querySelector('.site-footer').getBoundingClientRect().bottom,
          scroll: scrollY,
          maxScroll: Math.max(0, document.documentElement.scrollHeight - innerHeight),
        };
      });
      await shot(`closing-${route === '/' ? 'home' : route.slice(1)}-${width}x${height}`);
      // Content-led closing sections need no viewport-height filler. At the
      // natural bottom they can leave the previous section visible above them.
      assert.ok(Math.abs(closing.scroll - closing.maxScroll) <= 2, `${route} ${width}×${height}: cannot reach the natural page end`);
      assert.ok(Math.abs(closing.bottom - height) <= 2, `${route} ${width}×${height}: final footer is not flush with screen bottom`);
      const fitsTogether = closing.height <= height - closing.header + 2;
      if (fitsTogether) assert.ok(closing.top >= closing.header - 2, `${route} ${width}×${height}: compact closing section starts behind the header`);
      for (const part of await page.locator('.closing-scene h2, .closing-scene a, .closing-scene button, .closing-scene input').all()) {
        if (!await part.isVisible()) continue;
        if (!fitsTogether) {
          await part.scrollIntoViewIfNeeded();
          await settledScroll();
        }
        assertContained(await part.boundingBox(), { x: 0, y: closing.header, width, height: height - closing.header }, `${route} ${width}×${height}: closing heading or action is unreachable or clipped`);
      }
    }
  }
  console.log('Home, menu, and next end naturally with reachable CTA content and flush footers at five mobile and short-desktop sizes.');

  await open('/', 390, 667);
  await wheel(667 * 0.72);
  const doors = await page.locator('.home-doors').boundingBox();
  const header = await page.locator('.site-header').boundingBox();
  const doorsFit = doors.height <= 667 - header.height + 2;
  if (doorsFit) assert.ok(doors.y >= header.height - 2 && doors.y + doors.height <= 668, `390×667: compact home navigation panel is cut off (${JSON.stringify(doors)})`);
  for (const link of await page.locator('.door-links > a').all()) {
    if (!doorsFit) {
      await link.scrollIntoViewIfNeeded();
      await settledScroll();
    }
    assertContained(await link.boundingBox(), { x: 0, y: header.height, width: 390, height: 667 - header.height }, '390×667: home navigation link is unreachable or clipped');
  }

  for (const [width, height] of [[1512, 768], [1440, 700], [1366, 650], [1280, 600], [1024, 600], [1920, 700]]) {
    await open('/next', width, height);
    const target = await page.locator('.status-poster').evaluate(el => el.getBoundingClientRect().top + scrollY - document.querySelector('.site-header').getBoundingClientRect().bottom);
    for (let step = 0; step < 8; step++) {
      const current = await page.evaluate(() => scrollY);
      if (Math.abs(current - target) <= 2) break;
      await wheel(Math.max(100, target - current));
    }
    const board = await page.locator('.status-poster').boundingBox();
    const header = await page.locator('.site-header').boundingBox();
    assert.ok(Math.abs(board.y - header.height) <= 2 && board.y + board.height <= height + 2, `${width}×${height}: pop-up status board does not fit its snapped screen`);
    for (const part of await page.locator('.status-poster > *').all()) if (await part.isVisible()) assertContained(await part.boundingBox(), { x: 0, y: header.height, width, height: height - header.height }, `${width}×${height}: status-board content is clipped`);
    await shot(`status-${width}x${height}`);
  }
  console.log('Mobile home navigation remains reachable and every short-desktop pop-up status board fits its snapped screen.');

  for (const route of ['/menu', '/host']) {
    await open(route, 390, 667);
    const selector = route === '/menu' ? '.menu-section' : '.host-page';
    const first = await page.locator(selector).boundingBox();
    assert.ok(first.height > 667, `${route}: expected a long mobile content panel`);
    const before = await page.evaluate(() => scrollY);
    const after = await wheel(180);
    const bounds = await page.locator(selector).boundingBox();
    const header = await page.locator('.site-header').boundingBox();
    assert.ok(after > before + 40, `${route}: snapping traps the start of an oversized panel`);
    assert.ok(after < before + 400, `${route}: a small scroll skips the long panel's content`);
    assert.ok(bounds.y < header.y + header.height && bounds.y + bounds.height > 667, `${route}: cannot browse the middle of a long panel`);
  }
  console.log('Oversized menu and hosting content can scroll through the middle without being trapped or skipped.');

  for (const [width, height] of [[390, 667], [1366, 900]]) {
    for (const route of routes) {
      await open(route, width, height);
      let reached = false;
      for (let step = 0; step < 16; step++) {
        await wheel(height * 5);
        reached = await page.locator('.site-footer').evaluate(el => {
          const box = el.getBoundingClientRect();
          return box.bottom <= innerHeight + 2 && box.bottom > 0;
        });
        if (reached) break;
      }
      assert.ok(reached, `${route} ${width}px: footer cannot be reached with downward scrolling`);
      const footer = await page.locator('.site-footer').evaluate(el => {
        const css = getComputedStyle(el);
        return {
          left: parseFloat(css.paddingLeft), right: parseFloat(css.paddingRight),
          overflow: document.documentElement.scrollWidth - innerWidth,
          controls: [...el.querySelectorAll('a, button')].filter(node => node.getClientRects().length).map(node => ({ text: node.textContent.trim(), height: node.getBoundingClientRect().height })),
        };
      });
      assert.ok(footer.left >= 16 && Math.abs(footer.left - footer.right) <= 1, `${route} ${width}px: footer gutters are inadequate or unequal`);
      assert.ok(footer.overflow <= 1, `${route} ${width}px: footer causes horizontal overflow`);
      if (width <= 960) for (const control of footer.controls) assert.ok(control.height >= 44, `${route}: footer ${control.text} target height is ${control.height}`);
    }
    await shot(`footer-${width}`);
  }
  console.log('All eight routes allow scrolling to their footer on desktop and mobile with balanced gutters and usable controls.');

  for (const [width, height] of [[320, 568], [390, 844], [667, 375]]) {
    await open('/', width, height);
    await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
    const dialog = page.getByRole('dialog');
    const close = dialog.locator('.mobile-dialog-header button');
    await close.waitFor({ state: 'visible' });
    await close.click({ trial: true }); // Wait for the dialog's opening scale transition.
    const closeBounds = await close.boundingBox();
    const dialogBounds = await dialog.boundingBox();
    assertContained(closeBounds, dialogBounds, `${width}×${height}: menu close button lacks an inset`, 12);
    assert.ok(closeBounds.width >= 44 && closeBounds.height >= 44, `${width}×${height}: menu close target is too small`);
    const title = await dialog.getByRole('heading').boundingBox();
    assert.ok(title.x + title.width <= closeBounds.x || title.y + title.height <= closeBounds.y, `${width}×${height}: menu heading overlaps close`);
    for (const link of await dialog.locator('.mobile-menu a').all()) {
      await link.scrollIntoViewIfNeeded();
      assertContained(await link.boundingBox(), await dialog.boundingBox(), `${width}×${height}: navigation link is clipped`);
    }
    assertContained(await close.boundingBox(), await dialog.boundingBox(), `${width}×${height}: close button scrolls out of the menu`, 12);
    await shot(`navigation-${width}x${height}`);
    await close.click();
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await dialog.count(), 0, `${width}×${height}: menu close does not dismiss navigation`);
    if (height < 400) {
      const cta = page.locator('.stage-bottom > .button');
      await cta.scrollIntoViewIfNeeded();
      const box = await cta.boundingBox();
      assert.ok(box.height >= 44, 'Short landscape must preserve the primary touch target');
      assertContained(box, { x: 0, y: 0, width, height }, 'Short landscape clips primary action');
    }
  }
  console.log('Mobile and short-landscape navigation keeps every link reachable and its close control comfortably inside the dialog.');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open('/', 390, 844);
  const freeScroll = await wheel(180);
  assert.ok(freeScroll >= 150 && freeScroll <= 210, `Reduced motion unexpectedly forces a section jump (${freeScroll}px)`);
  console.log('Reduced-motion users can scroll without forced snapping.');
} finally {
  await browser.close();
}
