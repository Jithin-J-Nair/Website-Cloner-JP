#!/usr/bin/env node
/** Verify touch layouts stop idle rendering and wake on a new scroll. */
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(),base=process.env.BASE_URL||'http://127.0.0.1:3000';
try {
 for(const [route,root] of [['/','#home'],['/projects','#projects']]) {
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await context.addInitScript(()=>{try{sessionStorage.setItem('jithin_booted_v1','1');}catch{}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(selector=>document.querySelector(selector)?.dataset.editorialFrames!==undefined,root,{timeout:120000});
  const card=page.locator('[data-id="porsche_dream_machine"]');await card.scrollIntoViewIfNeeded({timeout:90000});
  await page.waitForFunction(selector=>Number(document.querySelector(selector)?.dataset.editorialFrames)>0,root,{timeout:90000});
  // Software renderers may need substantially longer to finish the entrance.
  await page.waitForFunction(selector=>{
   const el=document.querySelector(selector), frames=Number(el?.dataset.editorialFrames);
   if (!el || !Number.isFinite(frames)) return false;
   const now=performance.now(), probe=window.__mobileIdleProbe;
   if (!probe || probe.frames!==frames) { window.__mobileIdleProbe={frames,at:now}; return false; }
   return now-probe.at>2000;
  },root,{timeout:120000,polling:250});
  const count=()=>page.locator(root).evaluate(el=>Number(el.dataset.editorialFrames));
  const pixels=await page.locator(root+' canvas').evaluateAll(canvases=>canvases.map(c=>({width:c.width,css:c.getBoundingClientRect().width})).filter(c=>c.css>300));
  assert.ok(pixels.some(c=>c.width<=Math.ceil(c.css*1.25)+2),'mobile drawing buffer should respect its DPR cap');
  const idle=await count();
  await page.evaluate(()=>window.scrollBy(0,100));
  await page.waitForFunction(({selector,prior})=>Number(document.querySelector(selector)?.dataset.editorialFrames)>prior,{selector:root,prior:idle},{timeout:30000});
  assert.deepEqual(errors,[]);console.log(`PASS ${route}: mobile editorial sleeps at rest and wakes on scroll`);
  await context.close();
 }
} finally {await browser.close();}
