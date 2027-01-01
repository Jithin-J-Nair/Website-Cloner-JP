#!/usr/bin/env node
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser();
try {
 for(const route of ['/projects','/']) {
  const page=await browser.newPage({viewport:{width:1300,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+route,{waitUntil:'networkidle',timeout:120000});
  await page.locator('#preloader').waitFor({state:'detached',timeout:30000}).catch(()=>{});
  const card=page.locator('[data-project-slug="porsche_dream_machine"]');await card.scrollIntoViewIfNeeded();
  const stage=card.locator('.project-item-main');await page.waitForFunction(()=>document.querySelector('[data-project-slug="porsche_dream_machine"] .project-item-main')?.dataset.depthReady==='true',null,{timeout:60000});
  const r=await stage.boundingBox();assert.ok(r);const canvas=page.locator('canvas[data-venom-effect]');assert.equal(await canvas.count(),1);
  // Model a scrollbar-narrowed percentage width; resize must restore viewport-sized surfaces.
  await page.locator('canvas[data-venom-effect], canvas[data-venom-liquid], #home-editorial-canvas, #projects-depth-canvas').evaluateAll(canvases => canvases.forEach(c => { c.style.width = 'calc(100% - 15px)'; }));
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  for (const effect of ['canvas[data-venom-effect]', 'canvas[data-venom-liquid]']) {
    const size=await page.locator(effect).evaluate(c=>({width:c.getBoundingClientRect().width,height:c.getBoundingClientRect().height,viewportWidth:innerWidth,viewportHeight:innerHeight}));
    assert.ok(Math.abs(size.width-size.viewportWidth)<.1 && Math.abs(size.height-size.viewportHeight)<.1, `Effect surface misaligned: ${JSON.stringify(size)}`);
  }
  const compositor=page.locator(route==='/'?'#home-editorial-canvas':'#projects-depth-canvas');
  await page.waitForFunction(selector=>Math.abs(document.querySelector(selector).getBoundingClientRect().width-innerWidth)<.1,route==='/'?'#home-editorial-canvas':'#projects-depth-canvas',{timeout:15000});
  const compositorWidth=await compositor.evaluate(c=>c.getBoundingClientRect().width);
  assert.ok(Math.abs(compositorWidth-1300)<.1,`Card compositor width ${compositorWidth} does not match viewport`);
  // Verify the rendered black image itself reaches the DOM border; checking
  // canvas dimensions or the transparent hit area alone misses detached roots.
  await page.mouse.move(1,1);await page.waitForTimeout(600);
  const image=await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const sample=(x,y)=>{const i=(Math.round(y)*image.info.width+Math.round(x))*image.info.channels;return [...image.data.subarray(i,i+3)];};
  const dark=rgb=>rgb.every(n=>n<30);
  const y=r.y+r.height*.5;
  assert.ok(dark(sample(r.x+3,y)),`card left edge not aligned: ${sample(r.x+3,y)}`);
  assert.ok(dark(sample(r.x+r.width-4,y)),`card right edge not aligned: ${sample(r.x+r.width-4,y)}`);
  assert.ok(!dark(sample(r.x+r.width+4,y)),`card overflows its right edge: ${sample(r.x+r.width+4,y)}`);
  await page.mouse.move(r.x-80,r.y+r.height/2);await page.waitForFunction(()=>['seek','hold'].includes(document.querySelector('[data-venom-effect]')?.dataset.venomState),null,{timeout:15000});
  await page.waitForTimeout(500);
  const pixels=await canvas.evaluate(c=>{const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let count=0;for(let i=3;i<data.length;i+=4)if(data[i])count++;return count;});assert.ok(pixels>30,'tendrils paint visible pixels');
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.venomCursor),'true');
  await page.mouse.move(r.x+r.width/2,r.y-120);
  await page.waitForFunction(()=>document.querySelector('[data-venom-effect]')?.dataset.venomState==='hold',null,{timeout:15000});
  await page.waitForTimeout(800);
  const liquid=page.locator('canvas[data-venom-liquid]'); assert.equal(await liquid.count(),1, 'liquid shader initialized');
  const rendered=await liquid.evaluate(c=>{const gl=c.getContext('webgl');const row=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,row);let count=0;for(let i=3;i<row.length;i+=4)if(row[i]>30)count++;return count;});
  assert.ok(rendered>100, `liquid shader must render visible strands, got ${rendered} pixels`);
  await page.screenshot({path:`temp/venom-effect-${route==='/'?'home':'projects'}.png`,timeout:120000});
  // Exercise the rounded corner: the card and the strand field must meet there.
  await page.mouse.move(r.x-75,r.y-75);
  await page.waitForTimeout(700);
  await page.screenshot({path:`temp/venom-corner-${route==='/'?'home':'projects'}.png`,timeout:120000});
  await page.mouse.move(5,5);await page.waitForFunction(()=>document.querySelector('[data-venom-effect]')?.dataset.venomState==='snap',null,{timeout:5000});await page.waitForFunction(()=>document.querySelector('[data-venom-effect]')?.dataset.venomState==='idle',null,{timeout:15000});
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.venomCursor),undefined);
  assert.equal(await card.getAttribute('data-non-navigable'),'true');
  assert.equal(await card.getAttribute('href'),null);
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>!document.querySelector('[data-venom-effect]'));
  assert.deepEqual(errors,[]);await page.close();console.log(`PASS ${route}: proximity paints, release settles, reduced motion disables effect, card remains non-navigable`);
 }
 const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await mobile.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+'/projects',{waitUntil:'networkidle',timeout:120000});assert.equal(await mobile.locator('[data-venom-effect]').count(),0);await mobile.close();console.log('PASS touch: no hover effect');
} finally {await browser.close();}
