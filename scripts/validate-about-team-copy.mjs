#!/usr/bin/env node
import assert from 'node:assert/strict';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const base=process.env.BASE_URL||'http://127.0.0.1:3004',letters='JITHIN';
const browser=await launchMotionBrowser();
try {
 for(const [width,height] of [[1200,900],[390,844]]) {
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  await context.addInitScript(()=>{window.__enableAboutProbe=true;});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+'/about',{waitUntil:'networkidle',timeout:120000});
  await page.waitForFunction(()=>window.__aboutProbe?.().explorer==='source-rig',null,{timeout:90000});
  await page.evaluate(y=>window.__lusionInspector.scrollManager.scrollToPixel(y),7.2*(width<820?height:width));
  await page.waitForFunction(()=>Math.abs(window.__aboutProbe().u-7.2)<.01,null,{timeout:60000});
  assert.equal((await page.locator('#about-who-team-name').textContent()).trim(),'ジティン');
  assert.ok((await page.locator('#about-who-team-name').locator('..').locator('..').textContent()).includes('Creative Developer &'));
  assert.ok((await page.locator('#about-who-team-name').locator('..').locator('..').textContent()).includes('Head of Operation'));
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.evaluate(()=>document.fonts.check('12px JithinTeamJapanese','ジティン')),true);
  const description=page.locator('#about-who-team-desc-text');
  assert.equal(await description.getAttribute('lang'),'en');
  assert.equal((await description.textContent()).trim(), 'I bring together multiple disciplines into a single creative process, transforming ideas into refined, impactful experiences. From concept to execution, I focus on clarity, craftsmanship, and thoughtful design, creating work that is visually distinctive, technically strong, and built to leave a lasting impression.');
  assert.ok(await description.isVisible(),'English description is visible on desktop and mobile');
  assert.equal(await page.locator('.about-team-selector button').count(),6);
  for(let i=0;i<letters.length;i++) {
   const button=page.getByRole('button',{name:`Select ${letters[i]}, position ${i+1} of 6`,exact:true});
   await button.click();
   assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('[data-team-letter]').getAttribute('data-team-letter'),letters[i]);
   assert.equal((await page.locator('#about-who-team-name').textContent()).trim(),'ジティン');
  }
  const boxes=await page.evaluate(()=>['#about-who-team-name','#about-who-team-desc-text'].map(selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}}));
  for(const box of boxes)assert.ok(box.left>=0&&box.right<=width&&box.top>=0&&box.bottom<=height,JSON.stringify({width,box}));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`temp/team-copy-${width}.png`,timeout:120000});
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS six ordered letters, selection, English bio, desktop/mobile bounds and no page errors.');
} finally {await browser.close();}
