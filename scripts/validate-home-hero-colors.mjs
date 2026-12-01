#!/usr/bin/env node
/** Rendered color, interaction, reduced-motion and fallback checks; not live-site parity. */
import assert from 'node:assert/strict';import fs from 'node:fs';import sharp from 'sharp';import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(),base=process.env.BASE_URL||'http://127.0.0.1:3004';fs.mkdirSync('temp/hero-colors',{recursive:true});
const colors=['#061dfb','#adff00','#f6000e','#7e09f5','#ffc000'];
try{
 for(const width of [1300,390]){
  const p=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce',hasTouch:width===390}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>sessionStorage.setItem('lusion_booted_v1','1'));await p.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
  const stage=p.locator('#home-hero-visual-container');await p.waitForFunction(()=>document.querySelector('#home-hero-visual-container')?.dataset.webglStatus==='ready',null,{timeout:120000});
  const snap=async(name)=>{const buffer=await stage.screenshot({path:`temp/hero-colors/${width}-${name}.png`,timeout:120000});const {data,info}=await sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true});let green=0,blue=0;for(let i=0;i<data.length;i+=info.channels){const [r,g,b]=[data[i],data[i+1],data[i+2]];if(g>70&&g>r*1.2&&g>b*1.5)green++;if(b>70&&b>r*1.4&&b>g*1.2)blue++;}return {green,blue};};
  const start=await snap('blue');assert.equal(await stage.getAttribute('data-accent-color'),colors[0]);
  for(let i=1;i<=5;i++){
   const before=Number(await stage.getAttribute('data-render-count'));if(width===390)await stage.tap();else {await stage.focus();await p.keyboard.press('Enter');}
   await p.waitForFunction(({i,before})=>{const e=document.getElementById('home-hero-visual-container');return Number(e.dataset.colorIndex)===i%5&&Number(e.dataset.renderCount)>before},{i,before},{timeout:60000});
   assert.equal(await stage.getAttribute('data-accent-color'),colors[i%5]);
   if(i===1){const changed=await snap('lime');assert.ok(changed.green>start.green+250,JSON.stringify({start,changed}));assert.ok(start.blue>changed.blue+250,JSON.stringify({start,changed}));}
  }
  assert.equal(await stage.getAttribute('data-physics-active'),'false');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.waitForFunction(()=>Number(document.getElementById('home-hero-visual-container').dataset.nativeTime)>3,null,{timeout:90000});
  await stage.click();
  await p.waitForFunction(()=>{const e=document.getElementById('home-hero-visual-container');return e.dataset.colorIndex==='1'&&Number(e.dataset.offsetEnergy)>.1},null,{timeout:60000});
  await p.waitForTimeout(1000);const live=await snap('animated-lime');assert.ok(live.green>250,'animated shader visibly changes color');
  assert.deepEqual(errors,[]);console.log(`PASS ${width}: rendered palette cycle, reduced-motion and animated impulse/color`);await p.close();
 }
 const p=await browser.newPage({reducedMotion:'reduce'});await p.goto(base+'/?forceWebglFallback=1',{waitUntil:'domcontentloaded'});const s=p.locator('#home-hero-visual-container');await p.waitForFunction(()=>document.getElementById('home-hero-visual-container')?.dataset.webglStatus==='fallback');await s.click();assert.equal(await s.getAttribute('data-accent-color'),colors[1]);assert.equal(await p.locator('#crossAccent stop').first().getAttribute('stop-color'),colors[1]);console.log('PASS fallback palette interaction');await p.close();
}finally{await browser.close()}
