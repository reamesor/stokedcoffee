// Source: 2026-09-12, original orange artwork and independent letter-hover request.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const base = process.env.STOKED_TEST_URL || 'http://localhost:5173';
const regions = JSON.parse(fs.readFileSync(new URL('../lib/brand-letter-regions.json', import.meta.url)));
const browser = await chromium.launch({headless: true});
try {
  const page = await browser.newPage({viewport: {width: 1366, height: 900}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  const hero = page.locator('.brand-hero');
  const button = page.locator('.hero-logo-button');
  const box = await hero.boundingBox();
  const buttonBox = await button.boundingBox();
  const neighbors = await page.locator('.stage-bottom > *, .play-hint').evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height];
  }));
  for (const [index, region] of regions.letters.entries()) {
    await page.mouse.move(box.x + region.hitPoint.x / 1000 * box.width, box.y + region.hitPoint.y / 452.165635 * box.height);
    await page.waitForTimeout(150);
    const opacity = await hero.locator('.logo-highlight').evaluateAll(nodes => nodes.map(node => +getComputedStyle(node).opacity));
    assert.deepEqual(opacity, regions.letters.map((_, i) => i === index ? 1 : 0), `Only ${region.id} should highlight`);
    assert.deepEqual(await button.boundingBox(), buttonBox, 'Hover must not change logo button geometry');
    assert.ok((await page.locator('.brand-nav .logo-highlight, .brand-footer .logo-highlight').evaluateAll(nodes => nodes.map(node => +getComputedStyle(node).opacity))).every(value => value === 0), 'Other logo instances must stay unchanged');
  }
  assert.deepEqual(await page.locator('.stage-bottom > *, .play-hint').evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height];
  })), neighbors, 'Separate text and CTA controls must stay in place');
  await page.mouse.move(5, 110);
  await button.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.hero-logo-button').classList.contains('logo-boop'));
  await page.waitForTimeout(1150);
  assert.equal(await button.evaluate(node => node.classList.contains('logo-boop')), false, 'Keyboard nudge must settle');

  for (const [width, height] of [[320,568],[375,667],[390,844],[430,932],[768,1024],[960,900],[961,900],[1366,900],[2560,1440],[1512,768],[1440,700],[1366,650],[1280,600],[1024,600],[1920,700],[1280,500],[768,600],[600,500]]) {
    await page.setViewportSize({width, height});
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    const geometry = await page.evaluate(() => {
      const header = document.querySelector('.site-header').getBoundingClientRect();
      const nav = document.querySelector('.brand-nav').getBoundingClientRect();
      const logo = document.querySelector('.brand-hero').getBoundingClientRect();
      const screen = document.querySelector('.home-first-screen').getBoundingClientRect();
      return {overflow: document.documentElement.scrollWidth - innerWidth, headerBottom: header.bottom, navTop: nav.top, navBottom: nav.bottom, logoLeft: logo.left, logoRight: logo.right, logoTop: logo.top, logoBottom: logo.bottom, screenBottom: screen.bottom};
    });
    assert.equal(geometry.overflow, 0, `${width}px: no horizontal overflow`);
    assert.ok(geometry.navTop >= 0 && geometry.navBottom <= geometry.headerBottom, `${width}px: header logo stays inside header`);
    assert.ok(geometry.logoTop >= geometry.headerBottom && geometry.logoBottom <= height, `${width}×${height}: complete hero logo is inside visible screen`);
    assert.ok(geometry.logoLeft >= 16 && geometry.logoRight <= width - 16, `${width}px: hero logo respects page gutters`);
    assert.ok(Math.abs(geometry.screenBottom - height) <= 1, `${width}px: orange marquee meets viewport bottom`);
  }

  const touch = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  await touch.goto(base);
  await touch.locator('.hero-logo-button').tap();
  await touch.waitForFunction(() => document.querySelector('.hero-logo-button').classList.contains('logo-boop'));
  await touch.waitForTimeout(1150);
  assert.ok((await touch.locator('.brand-hero .logo-highlight').evaluateAll(nodes => nodes.map(node => +getComputedStyle(node).opacity))).every(value => value === 0), 'Touch feedback must not leave sticky hover');
  await touch.emulateMedia({reducedMotion: 'reduce'});
  await touch.locator('.hero-logo-button').tap();
  assert.equal(await touch.locator('.brand-hero .brand-artwork').evaluate(node => getComputedStyle(node).animationName), 'none', 'Reduced motion disables logo shake');
  assert.deepEqual(errors, []);
  console.log('PASS: 12 independent logo regions, keyboard/touch, reduced motion, and 18 responsive compositions including short laptops.');
} finally {
  await browser.close();
}
