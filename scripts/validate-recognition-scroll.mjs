#!/usr/bin/env node
/** GPU pixel check of the scroll-linked line movement, not a parity claim. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const shader=fs.readFileSync('src/components/three/AboutRecognitionPaint.ts','utf8');
assert.match(shader,/floor\(source\.y\/312\.5\)\/4\./,'one stable offset per authored line');
assert.match(shader,/p\.x-=clamp\(\(uScrollRatio-row\*\.4\)\/\.56,0\.,1\.\)\*\.5/,'scroll drives horizontal placement');
const browser=await launchMotionBrowser();
try {
 const page=await browser.newPage({viewport:{width:1000,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{try { sessionStorage.setItem('lusion_booted_v1','1'); } catch {} window.__enableRecognitionProbe=true});
 await page.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+'/about',{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.__lusionInspector?.scrollManager);
 const top=await page.locator('#about-award').evaluate(e=>e.getBoundingClientRect().top+scrollY);
 const frames=[];
 for(const offset of [180,320,180]) {
  await page.evaluate(y=>window.__lusionInspector.scrollManager.scrollToPixel(y),top+offset);
  await page.waitForFunction(()=>window.__recognitionProbe?.().state==='ready',null,{timeout:90000});await page.waitForTimeout(600);
  await page.addStyleTag({content:'#about-recognition-window,#header{visibility:hidden!important}'});
  const state=await page.evaluate(()=>({progress:window.__recognitionProbe().progress,top:document.getElementById('about-award').getBoundingClientRect().top,canvas:document.querySelector('.about-recognition-paint canvas').getBoundingClientRect().top}));
  const image=await sharp(await page.locator('.about-recognition-paint canvas').screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});
  frames.push({state,...image});
 }
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 // Compare the same COMPLEX scanlines in SVG coordinates, compensating for
 // vertical document motion. Shader luminance varies, so compare binary masks.
 const overlap=(a,b,dx)=>{
  let intersection=0,union=0;
  for(let y=420;y<520;y+=2){
   const ya=Math.round(a.state.top-a.state.canvas+y*1000*1.5/1440),yb=Math.round(b.state.top-b.state.canvas+y*1000*1.5/1440);
   for(let x=150;x<850;x+=2){const bx=Math.round(x+dx);if(bx<0||bx>=1000)continue;
    const ia=(ya*a.info.width+x)*a.info.channels,ib=(yb*b.info.width+bx)*b.info.channels;
    const pa=a.data[ia]+a.data[ia+1]+a.data[ia+2]>14,pb=b.data[ib]+b.data[ib+1]+b.data[ib+2]>14;
    intersection+=Number(pa&&pb);union+=Number(pa||pb);
   }
  }
  return intersection/union;
 };
 const shift=p=>clamp((p-.1)/.56,0,1)*500;
 const dx=shift(frames[0].state.progress)-shift(frames[1].state.progress);
 assert.ok(dx < -80,'forward scroll moves the second line left');
 const aligned=overlap(frames[0],frames[1],dx),stationary=overlap(frames[0],frames[1],0);
 assert.ok(aligned>stationary*2,`rendered lettering follows scroll offset: aligned=${aligned}, stationary=${stationary}`);
 assert.ok(overlap(frames[0],frames[2],0)>.65,'reverse scroll restores the same position');
 assert.deepEqual(errors,[]);
 console.log('PASS recognition: enlarged upright lines shift on scroll and return on reverse (rendered pixels)');
} finally {await browser.close()}
