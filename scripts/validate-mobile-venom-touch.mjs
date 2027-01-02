#!/usr/bin/env node
/** Touch simulation in Chromium; not a substitute for testing a physical phone. */
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(), base=process.env.BASE_URL||'http://127.0.0.1:3000';
try {
 for (const route of ['/','/projects']) {
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  await context.addInitScript(()=>{try{sessionStorage.setItem('jithin_booted_v1','1');}catch{ /* Sandbox iframe has no storage access. */ }});
  const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(selector=>document.querySelector(selector)?.dataset.editorialFrames!==undefined,route==='/'?'#home':'#projects',{timeout:120000});
  const card=page.locator('[data-id="porsche_dream_machine"]'),stage=card.locator('.project-item-main');
  await card.scrollIntoViewIfNeeded({timeout:90000});
  assert.equal(await card.getAttribute('data-non-navigable'),'true');
  assert.equal(await page.locator('[data-venom-effect]').count(),0,'touch devices must not allocate an idle effect');
  const opts={pointerId:9,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true};
  const point=await stage.boundingBox();assert.ok(point);
  const event={...opts,clientX:point.x+point.width*.5,clientY:point.y+point.height*.5};
  const prevented=await stage.evaluate((el,e)=>!el.dispatchEvent(new PointerEvent('pointerdown',e)),event);
  assert.equal(prevented,false,'touch must not prevent native panning');
  await page.waitForFunction(()=>{const c=document.querySelector('[data-venom-effect]');return c&&c.dataset.venomState!=='idle';},null,{timeout:60000});
  assert.equal(await page.locator('html').getAttribute('data-venom-cursor'),null,'no desktop glove cursor on touch');
  await stage.dispatchEvent('pointercancel',event);
  await page.waitForFunction(()=>!document.querySelector('[data-venom-effect]'),null,{timeout:60000});
  // A real browser touch gesture over the card must still scroll the page.
  const before=await page.evaluate(()=>scrollY), box=await stage.boundingBox();assert.ok(box);
  const cdp=await context.newCDPSession(page), x=Math.round(box.x+box.width*.5), y=Math.round(Math.min(700,Math.max(300,box.y+box.height*.5)));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=5;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*35}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(start=>Math.abs(scrollY-start)>30,before,{timeout:30000});
  await cdp.detach();
  assert.deepEqual(errors,[]);
  console.log(`PASS ${route}: lazy touch effect, native-scroll cancellation, cleanup and unclickable card`);
  await context.close();
 }
} finally {await browser.close();}
