#!/usr/bin/env node
import assert from 'node:assert/strict';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(),base=process.env.BASE_URL||'http://127.0.0.1:3004';
try {
 for(const [width,height] of [[1440,900],[390,844]]) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{try{sessionStorage.setItem('jithin_booted_v1','1')}catch{};window.__ctaClick=null;window.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('#end-section-title-link'):null;if(a){window.__ctaClick={href:a.getAttribute('href'),alreadyPrevented:e.defaultPrevented};e.preventDefault()} });});
  await page.goto(base+'/about',{waitUntil:'domcontentloaded',timeout:120000});
  const section=page.locator('#end-section'),link=section.getByRole('link',{name:"Let's work together!"});
  assert.equal(await link.getAttribute('href'),'mailto:jithinnair529@gmail.com');
  await section.scrollIntoViewIfNeeded();
  await link.click({timeout:60000});
  assert.deepEqual(await page.evaluate(()=>window.__ctaClick),{href:'mailto:jithinnair529@gmail.com',alreadyPrevented:false});
  assert.deepEqual(errors,[]);console.log(`PASS About CTA click ${width}px`);await page.close();
 }
}finally{await browser.close()}
