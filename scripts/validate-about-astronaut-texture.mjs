#!/usr/bin/env node
// Real rendered source rig at a frozen pose. A deliberately inverted copy of
// each source map reproduces the former UV bug for comparison. This validates
// this pose and texture placement, not frame-for-frame video parity.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(), images=[];
try {
 for(const inverted of [false,true]) {
  const context=await browser.newContext({viewport:{width:1200,height:800},reducedMotion:'reduce'});
  await context.addInitScript(()=>{window.__enableAboutProbe=true;});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  if(inverted)for(const name of ['person.webp','person_light.webp']) {
   const body=await sharp(fs.readFileSync(`media-bundle/textures/about/${name}`)).flip().webp({lossless:true}).toBuffer();
   await page.route(`**/about/scene/${name}`,route=>route.fulfill({status:200,contentType:'image/webp',body}));
  }
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+'/about',{waitUntil:'networkidle',timeout:120000});
  await page.waitForFunction(()=>window.__aboutProbe?.().explorer==='source-rig',null,{timeout:90000});
  await page.evaluate(()=>window.__lusionInspector.scrollManager.scrollToPixel(1200*.8));
  await page.waitForFunction(()=>Math.abs(window.__aboutProbe().u-.8)<.01,null,{timeout:60000});
  await page.waitForTimeout(500);
  images.push(await sharp(await page.screenshot({timeout:120000})).removeAlpha().raw().toBuffer());
  assert.deepEqual(errors,[]);await context.close();
 }
 // At this pose the helmet occupies the center of this small fixed region.
 const helmet=image=>{let sum=0;for(let y=507;y<517;y++)for(let x=597;x<608;x++)sum+=image[(y*1200+x)*3];return sum/110;};
 const correct=helmet(images[0]),wrong=helmet(images[1]);
 assert.ok(correct>wrong+35,`helmet texture must not be inverted: correct=${correct}, inverted=${wrong}`);
 console.log(`PASS rendered astronaut texture orientation: helmet ${correct.toFixed(1)} vs inverted ${wrong.toFixed(1)}; no page errors.`);
} finally {await browser.close();}
