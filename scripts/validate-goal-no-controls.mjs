#!/usr/bin/env node
/** Autonomous playback remains usable without visible pause/skip controls. */
import assert from 'node:assert/strict';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser();
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>sessionStorage.setItem('lusion_booted_v1','1'));
 await page.goto((process.env.BASE_URL||'http://127.0.0.1:3004')+'/',{waitUntil:'networkidle',timeout:120000});
 await page.waitForFunction(()=>window.__goalAstronautTelemetry?.glbLoaded && window.__goalAstronautTelemetry.pipelineReady,null,{timeout:120000});
 const activation=await page.evaluate(()=>window.__goalAstronautTelemetry.playback.activation);
 await page.evaluate(y=>window.scrollTo(0,y),activation+2);
 await page.waitForFunction(()=>window.__goalAstronautTelemetry.playback.state==='playing',null,{timeout:60000});
 assert.equal(await page.getByRole('group',{name:'Cinematic controls'}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Pause cinematic'}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Skip cinematic'}).count(),0);
 const progress=await page.evaluate(()=>window.__goalAstronautTelemetry.playback.progress);
 await page.waitForFunction(p=>window.__goalAstronautTelemetry.playback.progress>p,progress,{timeout:30000});
 await page.getByRole('button',{name:'Open navigation menu'}).click();
 await page.waitForFunction(()=>window.__goalAstronautTelemetry.playback.state==='paused');
 const paused=await page.evaluate(()=>window.__goalAstronautTelemetry.playback.progress);
 await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>window.__goalAstronautTelemetry.playback.progress),paused);
 await page.getByRole('button',{name:'Close navigation menu'}).click();
 await page.waitForFunction(()=>window.__goalAstronautTelemetry.playback.state==='playing');
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>window.__goalAstronautTelemetry.playback.state==='completed');
 assert.equal(await page.evaluate(()=>Boolean(window.__lenis?.isStopped)),false);
 assert.deepEqual(errors,[]);console.log('PASS cinematic playback: no visual controls, advances, pauses for menu, Escape releases scroll');
} finally {await browser.close();}
