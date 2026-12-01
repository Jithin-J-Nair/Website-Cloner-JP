#!/usr/bin/env node
// Compare the same frozen GPU-rendered pose with and without the optional fog asset.
// This checks contribution and graceful asset failure, not reference-video parity.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(), images=[];
try {
 for(const blocked of [false,true]) {
  const context=await browser.newContext({viewport:{width:1200,height:800},reducedMotion:'reduce'});
  await context.addInitScript(()=>{window.__enableAboutProbe=true;});
  const page=await context.newPage(); let fogStatus;
  page.on('response',response=>{if(response.url().includes('/about/scene/fog.png'))fogStatus=response.status();});
  if(blocked)await page.route('**/about/scene/fog.png',route=>route.abort());
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+'/about',{waitUntil:'networkidle',timeout:120000});
  await page.waitForFunction(()=>window.__aboutProbe?.().explorer==='source-rig',null,{timeout:90000});
  await page.evaluate(()=>window.__lusionInspector.scrollManager.scrollToPixel(1200*1.6));
  await page.waitForFunction(()=>Math.abs(window.__aboutProbe().u-1.6)<.01,null,{timeout:60000});
  await page.waitForTimeout(1000);
  if(!blocked)assert.equal(fogStatus,200,'fog texture is served');
  images.push(await sharp(await page.screenshot({timeout:120000})).removeAlpha().raw().toBuffer());
  await context.close();
 }
 let changed=0,total=0;
 for(let i=0;i<images[0].length;i++){const delta=Math.abs(images[0][i]-images[1][i]);total+=delta;if(delta>4)changed++;}
 assert.ok(total/images[0].length>1,'fog must visibly affect the frozen scene');
 assert.ok(changed>100000,'fog must cover a meaningful area');
 // The previous fog intersected the floor in a conspicuous horizontal strip.
 // Compare fog-only contribution between adjacent rows across that foreground
 // region; a hard intersection makes a large coherent step in this frozen pose.
 const rows=[];
 for(let y=535;y<=620;y++) {
  let difference=0;
  for(let x=350;x<850;x++)for(let channel=0;channel<3;channel++) {
   const i=(y*1200+x)*3+channel; difference+=images[0][i]-images[1][i];
  }
  rows.push(difference/1500);
 }
 const largestStep=Math.max(...rows.slice(1).map((value,index)=>Math.abs(value-rows[index])));
 assert.ok(largestStep<.5,`foreground fog must not form a hard horizontal seam (step ${largestStep})`);
 console.log(`PASS fog asset and blocked-asset fallback; mean channel difference ${(total/images[0].length).toFixed(2)}, ${changed} channels changed by >4.`);
} finally {await browser.close();}
