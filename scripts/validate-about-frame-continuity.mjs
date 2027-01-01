#!/usr/bin/env node
// Focused RAF/clock regression; SwiftShader cannot certify physical GPU behavior.
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser();
try {
  const page=await browser.newPage({viewport:{width:1000,height:700}}), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{try{sessionStorage.setItem('lusion_booted_v1','1');}catch{}window.__enableAboutProbe=true;});
  await page.goto(`${process.env.BASE_URL||'http://127.0.0.1:3004'}/about`,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__aboutProbe?.().explorer==='source-rig',null,{timeout:120000});
  await page.evaluate(()=>window.__lusionInspector.scrollManager.scrollToPixel(innerWidth*1.3));
  await page.waitForFunction(()=>Math.abs(window.__aboutProbe().u-1.3)<.002,null,{timeout:60000});
  // Block the main thread for a second; the next scene frame must not jump by
  // that second, even though its camera remains scroll-controlled.
  const blocked=await page.evaluate(async()=>{
    const before=window.__aboutProbe(), until=performance.now()+1000;
    while(performance.now()<until) {}
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return {before,after:window.__aboutProbe()};
  });
  assert.ok(blocked.after.frames>blocked.before.frames);
  assert.ok(blocked.after.time-blocked.before.time<=.161,`one stalled frame advanced ${(blocked.after.time-blocked.before.time).toFixed(3)} seconds`);
  await page.getByRole('button',{name:'Open navigation menu'}).click();
  await page.waitForFunction(()=>!window.__aboutProbe().pending,null,{timeout:60000});
  const frozen=await page.evaluate(()=>window.__aboutProbe());await page.waitForTimeout(1000);
  const still=await page.evaluate(()=>window.__aboutProbe());
  assert.equal(still.frames,frozen.frames);assert.equal(still.time,frozen.time);
  await page.keyboard.press('Escape');
  await page.waitForFunction(n=>window.__aboutProbe().frames>n,frozen.frames,{timeout:60000});
  const resumed=await page.evaluate(()=>window.__aboutProbe());
  assert.ok(resumed.time-frozen.time<.3,'closing menu must not fast-forward the scene');
  await page.evaluate(()=>window.__lusionInspector.scrollManager.scrollToPixel(1.3*innerWidth));
  await page.screenshot({path:'temp/about-review/local-basin.png',timeout:120000});
  assert.deepEqual(errors,[]);
  console.log('PASS About long-frame bound, menu sleep/resume and scroll-owned basin');
} finally {await browser.close();}
