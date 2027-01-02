#!/usr/bin/env node
/** Mobile layout smoke test, not a physical-device performance benchmark. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const base=process.env.BASE_URL||'http://127.0.0.1:3000';
const manifest=JSON.parse(fs.readFileSync('.next/prerender-manifest.json','utf8'));
const projects=Object.keys(manifest.routes).filter(route=>route.startsWith('/projects/'));
const browser=await launchMotionBrowser();
try {
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await context.addInitScript(()=>{try{sessionStorage.setItem('jithin_booted_v1','1');}catch{ /* Sandbox iframe has no storage access. */ }});
 for(const route of ['/','/about','/projects','/contact','/work',...projects]) {
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(base+route,{waitUntil:'domcontentloaded',timeout:120000});
  assert.ok(response?.ok(),`${route}: HTTP ${response?.status()}`);
  await page.waitForSelector('main',{timeout:60000});
  const sizes=await page.evaluate(()=>({width:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
  assert.ok(sizes.doc<=sizes.width+2 && sizes.body<=sizes.width+2,`${route}: unexpected horizontal overflow ${JSON.stringify(sizes)}`);
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await page.waitForTimeout(100);
  assert.deepEqual(errors,[],`${route}: runtime errors`);
  console.log(`PASS mobile route ${route}`);await page.close();
 }
 await context.close();
} finally {await browser.close();}
