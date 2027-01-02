#!/usr/bin/env node
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';

const base = process.env.BASE_URL || 'http://127.0.0.1:3004';
const browser = await launchMotionBrowser();
const snapshot = (page, root) => page.locator(`${root} .project-item`).evaluateAll(cards => cards.map(card => ({
  id: card.dataset.id,
  title: card.querySelector('.project-item-line-2-title')?.getAttribute('aria-label'),
  categories: card.dataset.categories,
  image: card.querySelector('img')?.getAttribute('src'),
  tag: card.tagName,
  role: card.getAttribute('role'),
  href: card.getAttribute('href'),
})));

try {
  for (const viewport of [{ width: 320, height: 740 }, { width: 390, height: 844 }, { width: 813, height: 900 }, { width: 1366, height: 768 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => sessionStorage.setItem('jithin_booted_v1', '1'));
    await page.goto(`${base}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const home = await snapshot(page, '#home-featured');
    await page.goto(`${base}/projects`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    assert.deepEqual(await snapshot(page, '#projects-list'), home);
    assert.equal(home.length, 12);
    assert.equal(await page.locator('#projects-count').getAttribute('aria-label'), '12 projects');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const cards = page.locator('#projects-list .project-item');
    for (let i = 0; i < home.length; i++) {
      const card = cards.nth(i);
      const layout = await card.evaluate(element => {
        const cardBox = element.getBoundingClientRect();
        const title = element.querySelector('.project-item-line-2').getBoundingClientRect();
        const words = [...element.querySelectorAll('.project-title-word')].map(word => word.getBoundingClientRect());
        return { cardLeft: cardBox.left, cardRight: cardBox.right, titleBottom: title.bottom, words: words.map(word => ({ right: word.right, bottom: word.bottom })) };
      });
      assert.ok(layout.cardLeft >= -1 && layout.cardRight <= viewport.width + 1);
      assert.ok(layout.words.every(word => word.right <= layout.cardRight + 1 && word.bottom <= layout.titleBottom + 1), `Title clipped on ${home[i].id} at ${viewport.width}`);
    }
    const card = page.locator('#projects-list [data-id="synthetic_human"]');
    await card.focus();
    await page.keyboard.press('Enter');
    await page.locator('dialog[open]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({ state: 'detached' });
    assert.equal(await card.evaluate(element => document.activeElement === element), true, 'Focus should return to the card');
    assert.equal(await page.locator('#projects-list [data-id="porsche_dream_machine"]').getAttribute('data-non-navigable'), 'true');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS Projects showcase parity, layout and keyboard focus at ${viewport.width}px`);
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    sessionStorage.setItem('jithin_booted_v1', '1');
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (/^(webgl|webgl2|experimental-webgl)$/.test(type)) return null;
      return getContext.call(this, type, ...args);
    };
  });
  await page.goto(`${base}/projects`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => document.querySelector('#projects')?.dataset.editorialWebgl === 'fallback');
  assert.equal(await page.locator('#projects-list .project-item-image').first().evaluate(image => getComputedStyle(image).opacity), '1');
  await page.locator('#projects-list [data-id="spatial_fusion"]').click();
  await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  console.log('PASS Projects no-WebGL image and dialog fallback');
  await page.close();
} finally {
  await browser.close();
}
