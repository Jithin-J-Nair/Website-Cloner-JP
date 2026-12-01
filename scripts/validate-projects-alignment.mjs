#!/usr/bin/env node
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { launchMotionBrowser } from './lib/browser-runtime.mjs';

const base = process.env.BASE_URL || 'http://127.0.0.1:3004';
const browser = await launchMotionBrowser();
try {
  for (const viewport of [{width:1300,height:900},{width:390,height:844}]) {
    const page = await browser.newPage({viewport, reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(`${base}/projects`,{waitUntil:'networkidle',timeout:120000});
    // Model a layout viewport narrowed by a classic scrollbar; explicit canvas
    // sizing must override percentage-sized surfaces and keep camera in sync.
    await page.addStyleTag({content:'#projects #projects-depth-canvas { width: calc(100% - 15px); } #projects .project-item-main { background: #ff00ff !important; }'});
    await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
    const cards=page.locator('#projects-list .project-item');
    assert.equal(await cards.count(),19);
    for(const index of [0,1,8,9,18]) {
      const stage=cards.nth(index).locator('.project-item-main');
      await stage.scrollIntoViewIfNeeded();
      await stage.waitFor({state:'visible'});
      await page.waitForFunction(i=>document.querySelectorAll('#projects-list .project-item-main')[i]?.dataset.depthReady==='true',index,{timeout:60000});
      await page.waitForTimeout(300);
      const metrics=await page.evaluate(i=>{const canvas=document.querySelector('#projects-depth-canvas'),stage=document.querySelectorAll('#projects-list .project-item-main')[i];const cr=canvas.getBoundingClientRect(),r=stage.getBoundingClientRect();return {canvasWidth:cr.width,viewportWidth:innerWidth,canvasHeight:cr.height,viewportHeight:innerHeight,stage:{left:r.left,right:r.right,top:r.top,height:r.height}}},index);
      assert.ok(Math.abs(metrics.canvasWidth-metrics.viewportWidth)<.1,JSON.stringify(metrics));
      assert.ok(Math.abs(metrics.canvasHeight-metrics.viewportHeight)<.1,JSON.stringify(metrics));
      const s=metrics.stage, y=Math.round(s.top+s.height/2);
      assert.ok(y>=0 && y<viewport.height);
      const raw=await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});
      for(const x of [Math.ceil(s.left+3),Math.floor(s.right-4)]) {
        const offset=(y*raw.info.width+x)*raw.info.channels;
        const [r,g,b]=raw.data.subarray(offset,offset+3);
        assert.ok(!(r>220 && g<35 && b>220),`Exposed card background: viewport ${viewport.width}, card ${index}, pixel ${x},${y}: ${r},${g},${b}`);
      }
    }
    assert.deepEqual(errors,[]);
    console.log(`PASS Projects thumbnail alignment ${viewport.width}×${viewport.height}, both columns and later cards`);
    await page.close();
  }
} finally {await browser.close();}
