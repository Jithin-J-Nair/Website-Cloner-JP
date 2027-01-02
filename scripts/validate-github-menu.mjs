#!/usr/bin/env node
import assert from 'node:assert/strict';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const browser=await launchMotionBrowser(),base=process.env.BASE_URL||'http://127.0.0.1:3004';
try {
 for(const [width,height] of [[1440,900],[1024,768],[390,844],[320,700]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{try { sessionStorage.setItem('jithin_booted_v1','1'); } catch { /* sandboxed embeds */ }});
  await page.goto(base+'/about',{waitUntil:'domcontentloaded',timeout:120000});
  await page.getByRole('button',{name:'Open navigation menu'}).click();
  const menu=page.locator('#header-menu'),github=menu.getByRole('link',{name:'GitHub'});
  await github.waitFor({state:'visible'});
  assert.equal(await github.getAttribute('href'),'https://github.com/Jithin-J-Nair');
  assert.equal(await github.getAttribute('target'),'_blank');
  assert.match(await github.getAttribute('rel'),/noopener/);
  assert.equal(await github.locator('svg').count(),3);
  assert.equal(await menu.locator('#header-menu-newsletter, #header-menu-labs').count(),0);
  assert.equal(await menu.getByText('Subscribe to',{exact:false}).count(),0);
  assert.equal(await page.locator('#footer-newsletter-form').count(),1);
  const bounds=await github.boundingBox();assert.ok(bounds && bounds.x>=0 && bounds.x+bounds.width<=width && bounds.y+bounds.height<=height,`GitHub card outside viewport at ${width}px`);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:`temp/menu-github-${width}.png`,timeout:120000});
  await page.keyboard.press('Escape');assert.equal(await page.locator('#header-menu').getAttribute('aria-hidden'),'true');
  assert.deepEqual(errors,[]);console.log(`PASS GitHub menu ${width}px`);await page.close();
 }
} finally {await browser.close();}
