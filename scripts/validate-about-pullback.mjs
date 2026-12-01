#!/usr/bin/env node
// Render scroll-owned camera poses in both directions, including particle LOD
// boundaries. Frozen reduced-motion shots make this reproducible; the normal
// motion smoke check cannot certify flicker-free behavior on every GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const shaders=fs.readFileSync('src/components/three/about-reference-shaders.ts','utf8');
const fog=shaders.slice(shaders.indexOf('export const aboutFogVertex'),shaders.indexOf('export const aboutMotionVertex'));
assert.ok(fog.includes('v_opacity='));
assert.doesNotMatch(fog,/if\s*\(\s*v_opacity[^)]*\)\s*\{\s*gl_Position/, 'fog vertices must not be individually clipped during a fade');
const browser=await launchMotionBrowser();
try {
 for(const reduced of [true,false]) {
  const context=await browser.newContext({viewport:{width:1000,height:700},reducedMotion:reduced?'reduce':'no-preference'});
  await context.addInitScript(()=>{window.__enableAboutProbe=true;});
  const page=await context.newPage(),errors=[],poses=new Map();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+'/about',{waitUntil:'networkidle',timeout:120000});
  await page.waitForFunction(()=>window.__aboutProbe?.().explorer==='source-rig',null,{timeout:90000});
  const sequence=reduced?[.8,1.3,1.574,1.575,1.576,2.3,3.2,3.674,3.675,3.676,3.2,1.3,.8]:[1.3,1.6,3.2,1.3];
  let lastU=-1, lastDepth=-Infinity;
  for(const u of sequence) {
   await page.evaluate(y=>window.__lusionInspector.scrollManager.scrollToPixel(y),u*1000);
   await page.waitForFunction(u=>Math.abs(window.__aboutProbe().u-u)<.002,u,{timeout:60000});
   const state=await page.evaluate(()=>window.__aboutProbe());
   assert.ok(state.camera.every(Number.isFinite));
   if(poses.has(u))assert.ok(state.camera.every((v,i)=>Math.abs(v-poses.get(u)[i])<.02),'reverse scroll returns to the same camera');
   else poses.set(u,state.camera);
   if(u>lastU)assert.ok(state.camera[2]>=lastDepth-.02,'forward pullback must not move the camera inward');
   lastU=u; lastDepth=state.camera[2];
   if([1.3,1.575,3.2,3.675].includes(u)) {
    const stats=await sharp(await page.screenshot({timeout:120000})).extract({left:350,top:250,width:300,height:250}).stats();
    assert.ok(stats.channels[0].mean>10,'scene center should not flash to black');
   }
  }
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS forward/reverse camera samples, boundary screenshots and fog fade guard in reduced and normal motion; not a physical-GPU flicker certification.');
} finally {await browser.close();}
