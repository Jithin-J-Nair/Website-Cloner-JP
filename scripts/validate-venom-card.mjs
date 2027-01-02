#!/usr/bin/env node
// Verify both rendered card paths, including the DOM fallback, not just URLs.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser();
try {
 for(const [route,width,noWebGL] of [['/projects',1300,false],['/projects',390,false],['/',1300,false],['/',390,true]]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  if(noWebGL)await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /^(webgl|webgl2|experimental-webgl)$/.test(type)?null:get.call(this,type,...args);};});
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+route,{waitUntil:'networkidle',timeout:120000});
  await page.locator('#preloader').waitFor({state:'detached',timeout:30000}).catch(()=>{});
  const card=page.locator('[data-id="porsche_dream_machine"]'),stage=card.locator('.project-item-main');
  assert.equal(await card.count(),1);await card.scrollIntoViewIfNeeded({timeout:60000});
  await page.waitForFunction(()=>{const el=document.querySelector('[data-id="porsche_dream_machine"] img');return el?.complete&&el.naturalWidth===3840;},null,{timeout:60000});
  if(!noWebGL)await page.waitForFunction(()=>document.querySelector('[data-id="porsche_dream_machine"] .project-item-main')?.dataset.depthReady==='true',null,{timeout:60000});
  await page.waitForTimeout(500);
  assert.equal(await card.getAttribute('href'),null);
  assert.equal(await card.getAttribute('data-non-navigable'),'true');
  assert.equal(await card.getAttribute('data-project-slug'),'venom');
  assert.equal(await card.locator('img').getAttribute('src'),'/sites/jithin/venom-art.jpg');
  const rect=await stage.boundingBox();assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width+1);
  const shot=await sharp(await page.screenshot({timeout:120000})).removeAlpha().extract({left:Math.ceil(rect.x),top:Math.ceil(rect.y),width:Math.floor(rect.width)-2,height:Math.floor(rect.height)-2}).raw().toBuffer({resolveWithObject:true});
  let white=0,red=0,edge=0;const {data,info}=shot;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const i=(y*info.width+x)*info.channels,[r,g,b]=data.subarray(i,i+3);if(r>180&&g>180&&b>180)white++;if(r>55&&r>g*1.6&&r>b*1.5)red++;if(x<info.width*.2&&r+g+b>90)edge++;}
  assert.ok(white>info.width*info.height*.008,'eyes and teeth visible');assert.ok(red>info.width*info.height*.002,'tongue visible');assert.ok(edge<white*.2,'artwork is centered within black frame');
  assert.deepEqual(errors,[]);console.log(`PASS ${route} ${width}px ${noWebGL?'DOM fallback':'WebGL'}: artwork visible and centered`);await page.close();
 }
} finally {await browser.close();}
