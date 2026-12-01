#!/usr/bin/env node
/** Policy/interaction checks, not a substitute for listening on a device. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import sparticuz from '@sparticuz/chromium';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';
// Prepare the Chromium libraries through the shared harness.
const prepare=await launchMotionBrowser();await prepare.close();
const browser=await chromium.launch({executablePath:await sparticuz.executablePath(),args:[...sparticuz.args.filter(x=>!['--single-process','--in-process-gpu'].includes(x)), '--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy=document-user-activation-required']});
const base=process.env.BASE_URL||'http://127.0.0.1:3004';
try {
 const page=await browser.newPage({viewport:{width:1000,height:700}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
   window.__enableJourneyAudioProbe=true; sessionStorage.setItem('lusion_booted_v1','1');
   // Headless Chromium may allow autoplay even with a restrictive flag. Model
   // the browser's pending resume promise until a real pointer/key activation.
   const Native=window.AudioContext; let activated=false;
   window.addEventListener('pointerdown',()=>{activated=true},true);
   window.addEventListener('keydown',()=>{activated=true},true);
   window.AudioContext=class extends Native {
     get state(){return activated ? super.state : 'suspended'}
     resume(){return activated ? super.resume() : new Promise(()=>{})}
   };
 });
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
 const sound=page.locator('#header-right-sound-btn');
 await page.waitForFunction(()=>window.__journeyAudioProbe && document.querySelector('#header-right-sound-btn'));
 const before=await page.evaluate(()=>({probe:window.__journeyAudioProbe(),pressed:document.querySelector('#header-right-sound-btn').getAttribute('aria-pressed'),status:document.querySelector('#header-right-sound-btn').dataset.audioStatus}));
 console.log('Initial:', before);
 if(before.probe.contextState!=='running') assert.equal(before.pressed,'false','blocked autoplay must not look active');
 await sound.click();
 try { await page.waitForFunction(()=>{let p=window.__journeyAudioProbe();return p.enabled&&p.contextState==='running'&&p.lofi},null,{timeout:45000}); } catch (error) { console.log('After click:',await page.evaluate(()=>({probe:window.__journeyAudioProbe(),status:document.querySelector('#header-right-sound-btn').dataset.audioStatus,pressed:document.querySelector('#header-right-sound-btn').getAttribute('aria-pressed')}))); throw error; }
 await page.waitForFunction(()=>document.querySelector('#header-right-sound-btn').getAttribute('aria-pressed')==='true');
 assert.equal(await sound.getAttribute('aria-label'),'Mute studio sound');
 await sound.click();await page.waitForFunction(()=>!window.__journeyAudioProbe().enabled);
 await page.mouse.click(200,200);await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>window.__journeyAudioProbe().enabled),false,'explicit mute survives later gestures');
 assert.deepEqual(errors,[]);
 console.log('PASS: initial policy state',before.probe.contextState,'single sound-button activation starts lo-fi, state reflects playback, explicit mute persists');
 await page.close();
} finally {await browser.close()}
