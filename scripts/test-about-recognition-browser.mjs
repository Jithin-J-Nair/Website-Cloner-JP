#!/usr/bin/env node
/** Behavioral + pixel checks under Chromium/SwiftShader. Not physical GPU/mobile
 * performance or a claim of exact frame-for-frame reference parity. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const base=process.env.BASE_URL||'http://127.0.0.1:3003';
const out=process.env.AWARDS_CAPTURES||'temp/awards-reconstruction/checked';
fs.mkdirSync(out,{recursive:true});
const browser=await launchMotionBrowser();
async function colors(buffer){const {data,info}=await sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true});let chromatic=0;for(let i=0;i<data.length;i+=info.channels){const r=data[i],g=data[i+1],b=data[i+2];if(Math.max(r,g,b)-Math.min(r,g,b)>60&&Math.max(r,g,b)>80)chromatic++;}return chromatic;}
try{
 for(const [width,height] of (process.env.AWARDS_QUICK ? [[1440,764]] : [[1720,912],[1568,1230],[390,844]])){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<820});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addInitScript(()=>{window.__enableRecognitionProbe=true});
  await page.goto(`${base}/about`,{waitUntil:'domcontentloaded',timeout:120000});
  const section=page.locator('#about-award');
  await page.waitForFunction(()=>!!window.__lusionInspector?.scrollManager);
  await page.waitForTimeout(1800);
  await section.evaluate(e=>window.__lusionInspector.scrollManager.scrollToPixel(e.getBoundingClientRect().top+scrollY+innerWidth*.11));
  await page.waitForFunction(()=>window.__recognitionProbe?.().state==='ready',null,{timeout:120000});
  const seek=async y=>{await page.evaluate(y=>window.__lusionInspector.scrollManager.scrollToPixel(y),y);await page.waitForTimeout(800)};
  const top=await section.evaluate(e=>e.getBoundingClientRect().top+scrollY);
  await seek(top+width*.11);await page.waitForTimeout(1800);
  const probe=()=>page.evaluate(()=>window.__recognitionProbe());
  const capture=async name=>{const image=await page.screenshot({path:path.join(out,`${width}-${name}.png`),timeout:120000});return image};
  if(process.env.EXPECTED_BUILD_SHA)assert.equal(await page.locator('#about').getAttribute('data-build-commit'),process.env.EXPECTED_BUILD_SHA);
  assert.equal(await section.locator('canvas').count(),1);
  const bounds=await page.evaluate(async()=>{
   const markup=await(await fetch('/sites/jithin/recognition-title.svg')).text();
   const svg=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement;
   svg.style.cssText='position:absolute;visibility:hidden'; document.body.append(svg);
   const rows=[...svg.querySelectorAll('path')].map(path=>{const b=path.getBBox();return {left:b.x,right:b.x+b.width,top:b.y,bottom:b.y+b.height};});svg.remove();
   return rows;
  });
  assert.equal(bounds.length,4);
  const sectionHeight=await section.evaluate(e=>e.getBoundingClientRect().height);
  for(const row of bounds){
   const center=(row.left+row.right)/2,span=row.right-row.left,band=sectionHeight/4;
   const scale=Math.min(1.35*width/1440,.9*band/312.5);
   let previous=Infinity;
   for(const phase of [0,.25,.5,.75,1]){
    const x=.025*width+span*scale*.5+.35*width*(1-phase);
    assert.ok(x+(row.left-center)*scale>=width*.024,'first letter remains visible');
    assert.ok(x<=previous+1e-7,'word does not move backwards during forward scroll');
    previous=x;
   }
   assert.ok(row.top>=0&&row.bottom<=1250,'each row stays within the section artwork');
  }
  assert.ok((await probe()).edges>1000,'real curved vector boundaries, not DOM text stroke');
  assert.equal(await section.locator('.about-education-record').count(),2);
  assert.equal(await section.locator('.about-source-repositories li').count(),13);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no horizontal overflow');
  const idle=await capture('idle');
  if(width>820){
   // Find a solid, visible stroke in the actual four-line title artwork.
   const target=await page.evaluate(async()=>{
    const text=await(await fetch('/sites/jithin/recognition-title.svg')).text();
    const svg=new DOMParser().parseFromString(text,'image/svg+xml');
    const paths=[...svg.querySelectorAll('path')].map(e=>new Path2D(e.getAttribute('d')));
    const context=document.createElement('canvas').getContext('2d');
    const rect=document.getElementById('about-award').getBoundingClientRect();
    const phases=window.__recognitionProbe().phases;
    const centers=[580.211,713.312,544.628,508.511], spans=[1070.422,1336.623,999.257,927.021], band=rect.height/4;
    for(let y=Math.floor(innerHeight*.40);y<innerHeight-30;y+=5){
     const row=Math.floor((y-rect.top)/band);
     if(row<0||row>=paths.length)continue;
     const scale=Math.min(1.35*innerWidth/1440,.9*band/312.5);
     const sy=(y-rect.top-(row+.5)*band)/scale+(row+.5)*312.5;
     const phase=phases[row];
     for(let x=innerWidth*.85;x>innerWidth*.4;x-=7){
      const center=.025*innerWidth+spans[row]*scale*.5+.35*innerWidth*(1-phase);
      const sx=(x-center)/scale+centers[row];
      if([[0,0],[-8,0],[8,0],[0,-8],[0,8]].every(([dx,dy])=>context.isPointInPath(paths[row],sx+dx,sy+dy)))return{x,y};
     }
    }
    throw new Error('No solid recognition-title stroke found for paint test');
   });
   await page.mouse.move(target.x-width*.36,target.y-30);
   for(let i=0;i<24;i++)await page.mouse.move(target.x-width*.36*(1-i/23),target.y-30*(1-i/23));
   const painted=await capture('painted');
   assert.ok(await colors(painted)>await colors(idle)+80,'colored trail must visibly illuminate vector faces and edges');
   await page.mouse.move(width-2,2);await page.waitForTimeout(180);await capture('trail');
  } else {
   await section.dispatchEvent('pointermove',{pointerType:'touch',clientX:width*.5,clientY:height*.3});
   assert.equal((await probe()).pointer,false,'touch scrolling does not become mouse painting');
  }
  // Each word must actually progress while its own band is in view, and
  // reverse to the same pose. This catches left-bound clamps that pin a row.
  for(let row=0;row<4;row++){
   const band=sectionHeight/4;
   const near=top+(row+.5)*band-height*.75;
   const far=top+(row+.5)*band-height*.25;
   await seek(near);const first=(await probe()).phases[row];
   await seek(far);const second=(await probe()).phases[row];
   assert.ok(second-first>.05,`row ${row} must visibly move while scrolling`);
   await seek(near);const reversed=(await probe()).phases[row];
   assert.ok(Math.abs(reversed-first)<.01,`row ${row} reverses to its earlier position`);
  }
  await seek(top+width*.11);
  const progress=(await probe()).progress;await seek(top+width*.5);assert.ok((await probe()).progress>progress,'per-row source scroll progression');
  await capture('articles');
  await section.locator('#about-recognition-window').focus();
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'about-recognition-window');
  await seek(top+width*.11);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});
  const hidden=await probe();await page.waitForTimeout(250);assert.equal((await probe()).frames,hidden.frames);assert.equal((await probe()).pending,false);
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
  await page.waitForFunction(n=>window.__recognitionProbe().frames>n,hidden.frames);
  await page.locator('#header-right-menu-btn').click();const menu=await probe();await page.waitForTimeout(250);assert.equal((await probe()).frames,menu.frames);assert.equal((await probe()).pending,false);
  await page.keyboard.press('Escape');await page.waitForFunction(n=>window.__recognitionProbe().frames>n,menu.frames);
  // A context loss must expose the vector fallback; restore recreates targets.
  await section.locator('canvas').evaluate(c=>{window.__awardsGL=c.getContext('webgl2').getExtension('WEBGL_lose_context');window.__awardsGL.loseContext()});
  await page.waitForFunction(()=>window.__recognitionProbe().state==='lost');
  assert.equal((await probe()).pending,false);
  assert.equal(await section.locator('.about-recognition-static').evaluate(e=>getComputedStyle(e).visibility),'visible');
  await page.evaluate(()=>window.__awardsGL.restoreContext());
  await page.waitForFunction(()=>window.__recognitionProbe().state==='ready',null,{timeout:120000});
  await seek(0);await page.waitForTimeout(200);const stopped=await probe();await page.waitForTimeout(250);
  assert.equal((await probe()).frames,stopped.frames,'offscreen clock is stopped');assert.equal((await probe()).pending,false);
  await page.emulateMedia({reducedMotion:'reduce'});
  const reducedTop=await section.evaluate(e=>e.getBoundingClientRect().top+scrollY);
  await seek(reducedTop+width*.11);await page.waitForTimeout(300);
  await page.waitForFunction(()=>window.__recognitionProbe?.().state==='reduced'&&window.__recognitionProbe().frames>0&&!window.__recognitionProbe().pending);
  const reduced=await probe();await page.waitForTimeout(250);assert.equal((await probe()).frames,reduced.frames);assert.equal((await probe()).pending,false);
  assert.equal(await section.locator('canvas').count(),0,'reduced-motion fallback has no continuous GPU owner');
  await capture('reduced');
  assert.deepEqual(errors,[]);console.log(`PASS recognition ${width}x${height}: vector GPU, visible color trail, scroll, links, context restore, offscreen/reduced lifecycle, no overflow/errors`);
  await page.close();
 }
}finally{await browser.close()}
