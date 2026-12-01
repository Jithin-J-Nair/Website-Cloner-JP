#!/usr/bin/env node
/** Simulated autoplay refusal and gesture recovery; not physical speaker verification. */
import assert from 'node:assert/strict';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(),base=process.env.BASE_URL||'http://127.0.0.1:3004';
try {
 const page=await browser.newPage({viewport:{width:1000,height:700}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
   sessionStorage.setItem('lusion_booted_v1','1');window.__enableJourneyAudioProbe=true;
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
     if(this.id==='home-reel-video'&&!this.muted&&!window.__reelTestGesture) { window.__reelRejected=true;return Promise.reject(new DOMException('Blocked by test policy','NotAllowedError')); }
     return play.call(this);
   };
   document.addEventListener('pointerdown',()=>{window.__reelTestGesture=true},true);
 });
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForSelector('#home-reel-video');
 const y=await page.locator('#home-reel-container').evaluate(el=>el.getBoundingClientRect().top+scrollY-(innerHeight-el.offsetHeight)*.5+20);
 await page.evaluate(y=>window.__lenis?window.__lenis.scrollTo(y,{immediate:true,force:true}):window.scrollTo(0,y),y);
 try { await page.waitForFunction(()=>window.__reelRejected && document.getElementById('home-reel-video')?.muted && !document.getElementById('home-reel-video')?.paused,null,{timeout:60000}); } catch(error) { console.log(await page.evaluate(()=>({y:scrollY,morph:document.getElementById('home')?.dataset.editorialMorph,rejected:window.__reelRejected,video:(()=>{const v=document.getElementById('home-reel-video');return v&&{paused:v.paused,muted:v.muted,ready:v.readyState,error:v.error?.message}})()})));throw error; }
 assert.equal(await page.locator('#home-reel-sound-btn').getAttribute('aria-label'),'Enable reel sound');
 // Click inert page margin, not the modal-opening reel or sound control.
 await page.mouse.click(3,350);
 await page.waitForFunction(()=>{const v=document.getElementById('home-reel-video');return !v.muted&&!v.paused&&window.__journeyAudioProbe()?.inlineReelAudible},null,{timeout:90000});
 assert.equal(await page.locator('#home-reel-sound-btn').getAttribute('aria-label'),'Mute reel sound');
 await page.locator('#home-reel-sound-btn').click();
 await page.waitForFunction(()=>document.getElementById('home-reel-video').muted&&!window.__journeyAudioProbe().inlineReelAudible);
 await page.mouse.click(3,350);await page.waitForTimeout(300);
 assert.equal(await page.locator('#home-reel-video').evaluate(v=>v.muted),true,'explicit mute survives further gestures');
 assert.deepEqual(errors,[]);console.log('PASS simulated blocked reel autoplay, muted fallback, one-gesture recovery, background ducking and persistent explicit mute');
} finally {await browser.close()}
