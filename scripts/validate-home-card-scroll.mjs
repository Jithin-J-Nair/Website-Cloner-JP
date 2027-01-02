#!/usr/bin/env node
/** Shared texture uploads and placeholder interactions; software rendering is not an FPS benchmark. */
import assert from 'node:assert/strict';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(),base=process.env.BASE_URL||'http://127.0.0.1:3004';
try{
 const reduced=process.env.CARD_MOTION!=='normal',width=Number(process.env.CARD_WIDTH||960);
 const page=await browser.newPage({viewport:{width,height:width<813?844:640},reducedMotion:reduced?'reduce':'no-preference'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  try{sessionStorage.setItem('jithin_booted_v1','1')}catch{}
  window.__placeholderUploads=0;
  for(const C of [WebGLRenderingContext,WebGL2RenderingContext]){
   const original=C.prototype.texSubImage2D;
   C.prototype.texSubImage2D=function(...args){const img=args.at(-1);if(this.canvas.id==='home-editorial-canvas'&&img instanceof HTMLImageElement&&img.src.includes('animated-login-coming-soon.png'))window.__placeholderUploads++;return original.apply(this,args);};
  }
 });
 await page.goto(base+'/',{waitUntil:'networkidle',timeout:120000});
 await page.locator('#preloader').waitFor({state:'detached',timeout:60000}).catch(()=>{});
 await page.waitForFunction(()=>document.querySelector('#home')?.dataset.editorialFrames!==undefined,null,{timeout:60000});
 for(const slug of ['synthetic_human','spaace','choo_choo_world']){
  const stage=page.locator(`[data-id="${slug}"] .project-item-main`);
  await stage.evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-160));
  await page.waitForFunction(slug=>document.querySelector(`[data-id="${slug}"] .project-item-main`)?.dataset.depthReady==='true',slug,{timeout:120000});
  await page.waitForTimeout(200);
 }
 assert.equal(await page.evaluate(()=>window.__placeholderUploads),1,'shared placeholder uploaded once');
 assert.equal(await page.locator('#home-featured [data-id]').count(),12);
 const button=page.locator('[data-id="choo_choo_world"]');
 await page.screenshot({path:`temp/home-placeholder-scroll-${width}-${reduced?'reduced':'normal'}.png`,timeout:120000});
 await button.click({timeout:60000});
 assert.equal(await page.getByRole('dialog').count(),1);
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);console.log('PASS Home placeholder scroll, single texture upload and interactive card');
 await page.close();
}finally{await browser.close();}
