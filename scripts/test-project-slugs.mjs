#!/usr/bin/env node
// Run against a running dev or production server: BASE_URL=http://127.0.0.1:3000 node scripts/test-project-slugs.mjs
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';

const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
// Archive order is also the cyclic case-study navigation order.
const projects = [
  ['oryzo_ai', 'prompt-forge', 'Prompt Forge'],
  ['atlas_motion', 'xray-excell', 'Xray:// Excell'],
  ['devin_ai', 'silent-fleet', 'Silent Fleet'],
  ['of_the_oak', 'luna-v5-ai', 'LUNA v5 AI'],
  ['everswap', 'japanese-llm-evaluation-dashboard', 'Japanese LLM Evaluation Dashboard'],
  ['porsche_dream_machine', 'porsche-dream-machine', 'Porsche: Dream Machine'],
  ['synthetic_human', 'synthetic-human', 'Synthetic Human'],
  ['ddd_2024', 'coming-soon', 'Coming Soon'],
  ['spaace', 'spaace-nft-marketplace', 'Spaace - NFT Marketplace'],
  ['choo_choo_world', 'choo-choo-world', 'Choo Choo World'],
  ['zero_tech', 'coming-soon-2', 'Coming Soon'],
  ['spatial_fusion', 'meta-spatial-fusion', 'Meta: Spatial Fusion'],
  ['worldcoin', 'worldcoin-globe', 'Worldcoin Globe'],
  ['lusion_labs', 'coming-soon-3', 'Coming Soon'],
  ['my_little_story_book', 'coming-soon-4', 'Coming Soon'],
  ['soda_experience', 'soda-experience', 'Soda Experience'],
  ['infinite_passerella', 'coming-soon-5', 'Coming Soon'],
  ['the_turn_of_the_screw', 'the-turn-of-the-screw', 'The Turn Of The Screw'],
  ['maxmara_bearings_gifts', 'max-mara-bearing-gifts', 'Max Mara: Bearing Gifts'],
];
const featured = [
  ['porsche_dream_machine', 'venom', 'Venom'],
  ['synthetic_human', 'komorebi', 'KOMOREBI'],
  ['spatial_fusion', 'animated-login', 'Animated-login'],
  ['spaace', 'layera', 'LAYERA'],
  ['ddd_2024', 'tokyo-concept', 'Tokyo-Concept'],
  ['choo_choo_world', 'tokyo-station-3d', 'Tokyo-Station-3D'],
  ['soda_experience', 'trail-forge', 'Trail-Forge'],
];
const formerSlugs = ['ddd-2024', 'zero-tech', 'jithin-labs', 'my-little-storybook', 'infinite-passerella'];
const removedLegacyIds = new Set(['zero_tech', 'lusion_labs', 'my_little_story_book', 'infinite_passerella']);
const featuredSlugs = new Map(featured.map(([id, slug]) => [id, slug]));
assert.equal(new Set([...projects, ...featured].map(([, slug]) => slug)).size, projects.length + featured.length, 'slugs must be unique');
const browser = await launchMotionBrowser();
try {
  const context = await browser.newContext({ viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (let index = 0; index < projects.length; index++) {
    const [oldSlug, slug, title] = projects[index];
    const expectedSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    assert.ok(slug === expectedSlug || (title === 'Coming Soon' && /^coming-soon-[2-5]$/.test(slug)), `${title}: slug must match title`);
    const old = await fetch(`${base}/projects/${oldSlug}?test=1`, { redirect: 'manual' });
    if (removedLegacyIds.has(oldSlug)) {
      assert.equal(old.status, 404, oldSlug);
      assert.equal(old.headers.get('location'), null);
    } else {
      assert.equal(old.status, 308, oldSlug);
      assert.equal(old.headers.get('location'), `/projects/${featuredSlugs.get(oldSlug) || slug}?test=1`);
    }
    const response = await fetch(`${base}/projects/${slug}`);
    assert.equal(response.status, 200, slug);
    const html = await response.text();
    const document = await page.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return {
        title: doc.title,
        heading: doc.querySelector('main h1')?.textContent?.trim(),
        canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href'),
        openGraphUrl: doc.querySelector('meta[property="og:url"]')?.getAttribute('content'),
        next: (doc.querySelector('[data-next-project]') || doc.querySelector('.case-next-footer')?.parentElement)?.getAttribute('href'),
        mainLinks: [...doc.querySelectorAll('main a[href]')].map(a => a.getAttribute('href')),
      };
    }, html);
    assert.equal(document.title, `Jithin - ${title}`, `${slug}: title`);
    assert.equal(document.heading, title, `${slug}: heading`);
    assert.ok(document.canonical?.endsWith(`/projects/${slug}`), `${slug}: canonical`);
    assert.ok(document.openGraphUrl?.endsWith(`/projects/${slug}`), `${slug}: Open Graph URL`);
    assert.equal(document.next, `/projects/${projects[(index + 1) % projects.length][1]}`, `${slug}: next project`);
    if (title === 'Coming Soon') assert.ok(document.mainLinks.every(href => href.startsWith('/')), `${slug}: no external links`);
  }
  for (const slug of formerSlugs) {
    const response = await fetch(`${base}/projects/${slug}`, { redirect: 'manual' });
    assert.equal(response.status, 404, slug);
    assert.equal(response.headers.get('location'), null, slug);
  }
  for (const [, slug, title] of featured) {
    const response = await fetch(`${base}/projects/${slug}`);
    assert.equal(response.status, 200, slug);
    const html = await response.text();
    const details = await page.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return { title: doc.title, heading: doc.querySelector('main h1')?.textContent?.trim(), canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') };
    }, html);
    assert.equal(details.title, `Jithin - ${title}`);
    assert.equal(details.heading, title);
    assert.ok(details.canonical?.endsWith(`/projects/${slug}`));
  }
  const labs = await fetch(`${base}/labs`, { redirect: 'manual' });
  assert.equal(labs.status, 307);
  assert.equal(labs.headers.get('location'), 'https://github.com/Jithin-J-Nair');
  assert.equal((await fetch(`${base}/projects/not-a-project`)).status, 404);
  for (const [path, selector] of [['/', '#home-featured'], ['/projects', '#projects-list']]) {
    await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    for (const [id, slug] of projects.slice(0, 5)) {
      const link = page.locator(`${selector} a.project-item[data-id="${id}"]`);
      assert.equal(await link.getAttribute('href'), `/projects/${slug}`, `${path}: ${id}`);
    }
    for (const [id, slug] of featured) {
      assert.equal(await page.locator(`${selector} [data-id="${id}"]`).getAttribute('data-project-slug'), slug, `${path}: ${id} card slug`);
    }
    assert.equal(await page.locator(`${selector} [data-id="porsche_dream_machine"][data-non-navigable="true"]`).count(), 1);
    assert.equal(await page.locator(`${selector} [aria-haspopup="dialog"]`).count(), 6);
    const trail = page.locator(`${selector} [data-project-slug="trail-forge"]`);
    await trail.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.getByRole('dialog').count(), 1);
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
  }
  await page.goto(`${base}/projects/trail-forge`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.getByRole('button', { name: 'Open animated login preview' }).click();
  assert.equal(await page.getByRole('dialog').count(), 1);
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  await context.close();
} finally { await browser.close(); }
console.log('PASS featured and reference slugs, legacy redirects, metadata, navigation, dialogs and Labs redirect');
