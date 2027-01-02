#!/usr/bin/env node
/** Compare the original and optimized bloom on real WebGL targets, in the same context. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const compile = source => ts.transpileModule(source.replace('"./GoalReferenceShaders"','"./shaders.js"'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const file='src/components/home/GoalReferenceBloomPass.ts';
const modules={
  'old.js':compile(fs.readFileSync('scripts/fixtures/goal-reference-bloom-before-copy-removal.ts.txt','utf8')),
  'new.js':compile(fs.readFileSync(file,'utf8')),
  'shaders.js':compile(fs.readFileSync('src/components/home/GoalReferenceShaders.ts','utf8')),
};
const browser=await launchMotionBrowser();
try {
  const page=await browser.newPage();
  await page.route('**/__bloom_test__/**', route=>{
    const name=new URL(route.request().url()).pathname.split('/').at(-1);
    let body=modules[name];
    if(name==='three.module.js' || name==='three.core.js') body=fs.readFileSync(`node_modules/three/build/${name}`,'utf8');
    if(name==='Pass.js') body=fs.readFileSync('node_modules/three/examples/jsm/postprocessing/Pass.js','utf8');
    return body ? route.fulfill({status:200,contentType:'text/javascript',body}) : route.abort();
  });
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:3000',{waitUntil:'domcontentloaded'});
  await page.evaluate(() => {
    const map=document.createElement('script');map.type='importmap';
    map.textContent=JSON.stringify({imports:{three:'/__bloom_test__/three.module.js','three/addons/postprocessing/Pass.js':'/__bloom_test__/Pass.js'}});
    document.head.append(map);
  });
  const result=await page.evaluate(async()=>{
    const THREE=await import('/__bloom_test__/three.module.js');
    const {GoalReferenceBloomPass:Old}=await import('/__bloom_test__/old.js');
    const {GoalReferenceBloomPass:New}=await import('/__bloom_test__/new.js');
    const renderer=new THREE.WebGLRenderer({antialias:false});
    const results=[];
    for(const [w,h] of [[64,64],[128,64],[64,128]]) {
      const input=new THREE.WebGLRenderTarget(w,h,{type:THREE.UnsignedByteType,depthBuffer:false});
      const a=input.clone(),b=input.clone();
      const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
      const material=new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'void main(){vec2 p=gl_FragCoord.xy;gl_FragColor=vec4(fract(p.x*.137),fract(p.y*.071),mod(p.x+p.y,9.)/8.,1.);}',depthTest:false,depthWrite:false});
      const geometry=new THREE.PlaneGeometry(2,2);scene.add(new THREE.Mesh(geometry,material));
      renderer.setRenderTarget(input);renderer.render(scene,camera);
      const old=new Old(),fresh=new New();old.setSize(w,h);fresh.setSize(w,h);
      old.render(renderer,a,input);fresh.render(renderer,b,input);
      const x=new Uint8Array(w*h*4),y=new Uint8Array(w*h*4);
      renderer.readRenderTargetPixels(a,0,0,w,h,x);renderer.readRenderTargetPixels(b,0,0,w,h,y);
      let max=0,different=0;for(let i=0;i<x.length;i++){const d=Math.abs(x[i]-y[i]);max=Math.max(max,d);if(d)different++;}
      results.push({w,h,max,different,error:renderer.getContext().getError()});
      old.dispose();fresh.dispose();input.dispose();a.dispose();b.dispose();material.dispose();geometry.dispose();
    }
    renderer.dispose();return results;
  });
  for(const sample of result){assert.equal(sample.error,0,JSON.stringify(sample));assert.equal(sample.max,0,JSON.stringify(sample));}
  console.log('PASS: original and optimized bloom output identical pixels on square, wide, and tall WebGL targets:',JSON.stringify(result));
} finally {await browser.close();}
