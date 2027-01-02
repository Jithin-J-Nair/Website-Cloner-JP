#!/usr/bin/env node
/** Simulated touch viewport: an offscreen reel must not keep the shared canvas hot. */
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const browser = await launchMotionBrowser();
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
try {
  const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await context.addInitScript(() => { try { sessionStorage.setItem('jithin_booted_v1','1'); } catch {} });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, {waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(() => document.querySelector('#home')?.dataset.editorialFrames !== undefined, null, {timeout:120000});
  await page.locator('#home-reel-video-container').scrollIntoViewIfNeeded({timeout:90000});
  await page.waitForFunction(() => Number(document.querySelector('#home').dataset.editorialFrames)>0, null, {timeout:90000});
  const visibleFrames = await page.locator('#home').evaluate(el => Number(el.dataset.editorialFrames));
  await page.waitForFunction(n => Number(document.querySelector('#home').dataset.editorialFrames)>n+2, visibleFrames, {timeout:30000});
  // Place the video just above the viewport while the reel section remains
  // within the one-viewport prefetch band and featured content is active.
  const geometry = await page.evaluate(() => {
    const reel = document.querySelector('#home-reel').getBoundingClientRect();
    const stage = document.querySelector('#home-reel-video-container').getBoundingClientRect();
    return {reelBottom:reel.bottom+scrollY,stageBottom:stage.bottom+scrollY,height:innerHeight};
  });
  await page.evaluate(y => scrollTo(0,y), Math.max(geometry.reelBottom,geometry.stageBottom)+80);
  await page.waitForFunction(() => {
    const root=document.querySelector('#home'), reel=document.querySelector('#home-reel').getBoundingClientRect();
    const count=Number(root.dataset.editorialFrames), now=performance.now(), prior=window.__reelIdleProbe;
    if(!prior || prior.count!==count) {window.__reelIdleProbe={count,at:now};return false;}
    return now-prior.at>2000 && reel.bottom<0 && reel.bottom>-innerHeight;
  },null,{timeout:120000,polling:250});
  const before=await page.locator('#home').evaluate(el=>Number(el.dataset.editorialFrames));
  await page.evaluate(()=>scrollBy(0,80));
  await page.waitForFunction(n=>Number(document.querySelector('#home').dataset.editorialFrames)>n,before,{timeout:30000});
  assert.deepEqual(errors,[]);
  console.log('PASS: nearby offscreen reel settles to idle; native scrolling wakes rendering. Simulated browser, not device FPS.');
  await context.close();
} finally {await browser.close();}
