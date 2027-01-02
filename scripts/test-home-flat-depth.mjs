#!/usr/bin/env node
/** Compare the constant-depth card shader with its original discrete ray march. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import sharp from 'sharp';
import {launchMotionBrowser} from './lib/browser-runtime.mjs';
const source=fs.readFileSync('src/components/home/HomeEditorialShaders.ts','utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {editorialProjectFragment:original,flatDepthProjectFragment:optimized}=await import('data:text/javascript,'+encodeURIComponent(js));
assert.notEqual(original,optimized);assert.ok(optimized.includes('float flatZ='));assert.ok(!optimized.includes('texture2D(u_depthTexture'));
const raw=await sharp('public/sites/jithin/venom-art-depth.png').raw().toBuffer({resolveWithObject:true});
assert.deepEqual([raw.info.width,raw.info.height],[2,2]);assert.ok([...raw.data].every(v=>v===128),'optimized formula requires a uniform 128 depth map');
// Include threshold, beyond-range and zero-step cases in addition to sampled rays.
let seed=0x19a7e5;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/0x100000000;};
for(let n=0;n<100000;n++){
 const z=(random()-.5)*100,flat=(random()-.5)*100,dz=random()<.01?0:random()*20;
 let pos=z,steps=0;for(let i=0;i<12;i++){if(flat>pos)break;pos-=dz;steps++;}
 const solved=dz>1e-7?Math.min(12,Math.max(0,Math.floor((z-flat)/dz)+1)):(flat>z?0:12);
 assert.equal(solved,steps);
}
const browser=await launchMotionBrowser();
try {
 const page=await browser.newPage();
 const results=await page.evaluate(({original,optimized})=>{
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=100;const gl=canvas.getContext('webgl',{preserveDrawingBuffer:true,antialias:false});
  if(!gl)throw new Error('WebGL unavailable');gl.getExtension('OES_standard_derivatives');
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
  const vert=shader(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 v_uv; void main(){v_uv=(p+1.)*.5;gl_Position=vec4(p,0.,1.);}');
  const make=fragment=>{const prog=gl.createProgram();gl.attachShader(prog,vert);gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,'#extension GL_OES_standard_derivatives : enable\nprecision highp float;\n#define PARALLAX_SAMPLES 12\n#define BLUR_SAMPLES 6\n'+fragment));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));return prog;};
  const a=make(original),b=make(optimized),buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  function texture(unit,w,h,data){gl.activeTexture(gl.TEXTURE0+unit);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);}
  const img=new Uint8Array(64*64*4),noise=new Uint8Array(128*128*4);for(let i=0;i<img.length;i+=4){let n=i/4;img[i]=n%256;img[i+1]=Math.floor(n/64)*4;img[i+2]=255-img[i];img[i+3]=255;}for(let i=0;i<noise.length;i+=4){noise[i]=(i/4*17)%256;noise[i+1]=(i/4*31)%256;noise[i+2]=127;noise[i+3]=255;}texture(0,64,64,img);texture(1,2,2,new Uint8Array(Array.from({length:16},(_,i)=>i%4===3?255:128)));texture(2,128,128,noise);
  function draw(prog,opts){gl.useProgram(prog);const p=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);const u=(name)=>gl.getUniformLocation(prog,name);const f=(name,value)=>gl.uniform1f(u(name),value);gl.uniform1i(u('u_texture'),0);gl.uniform1i(u('u_depthTexture'),1);gl.uniform1i(u('u_blueNoiseTexture'),2);gl.uniform2f(u('u_textureSize'),64,64);gl.uniform2f(u('u_domWH'),160,100);gl.uniform2f(u('u_resolution'),160,100);gl.uniform2f(u('u_blueNoiseCoordOffset'),0,0);gl.uniform2f(u('u_shiftXY'),.12,-.08);gl.uniform3f(u('u_focusPos'),opts.x,opts.y,opts.z);gl.uniform3f(u('u_colorBg'),0,0,0);for(const [name,value] of Object.entries({u_showRatio:1,u_activeRatio:0,u_time:0,u_zoomRatio:opts.zoom,u_dofRangeOffset:-.2,u_saturation:0,u_brightness:0,u_borderRatio:0,u_rippleStrength:.05,u_globalRadius:15}))f(name,value);gl.viewport(0,0,160,100);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);const pixels=new Uint8Array(160*100*4);gl.readPixels(0,0,160,100,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return pixels;}
  return [{x:0,y:0,z:-1,zoom:0},{x:100,y:-30,z:.5,zoom:1},{x:-45,y:32,z:.1,zoom:.4}].map(o=>{const x=draw(a,o),y=draw(b,o);let max=0,changed=0;for(let i=0;i<x.length;i++){const d=Math.abs(x[i]-y[i]);max=Math.max(max,d);if(d>2)changed++;}return {max,changed};});
 },{original,optimized});
 for(const r of results)assert.ok(r.max<=2&&r.changed===0,JSON.stringify(r));
 console.log('PASS constant-depth shader: depth asset, discrete intersection and WebGL pixel equivalence',results);
 await page.close();
}finally{await browser.close()}
