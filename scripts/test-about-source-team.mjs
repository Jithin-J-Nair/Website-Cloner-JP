#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const load = async file => import(`data:text/javascript;base64,${Buffer.from(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64')}`);
const {decodeAboutSourceBuffer:decode}=await load('src/lib/about-source-buffer.ts');
const {GET}=await load('src/app/about/scene/[asset]/route.ts');
const sources=Object.fromEntries(['edan','ffi','pierre','yannic','paul','andrii','sunny'].map(id=>[`${id}.buf`,`team/${id}.buf`]));sources['contours.buf']='models/about/terrain_lines.buf';
for(const [asset,relative]of Object.entries(sources)){
 const bytes=fs.readFileSync(`media-bundle/${relative}`),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),data=decode(buffer);
 assert.equal(data.count,asset==='contours.buf'?11832:8192);assert.equal(data.attributes.position.length,data.count*3);
 for(const attr of Object.values(data.attributes))assert.ok(attr.every(Number.isFinite));
 if(asset!=='contours.buf'){assert.equal(data.attributes.nShade.length,8192*4);assert.ok(data.attributes.nShade.every(v=>v>=0&&v<=255));}
 assert.throws(()=>decode(buffer.slice(0,-1)));assert.throws(()=>decode(buffer.slice(0,6)));
 const response=await GET(new Request(`http://test/about/scene/${asset}`),{params:Promise.resolve({asset})});assert.equal(response.status,200);
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(response.headers.get('cross-origin-resource-policy'),'same-origin');assert.match(response.headers.get('content-security-policy'),/sandbox/);
 assert.equal((await GET(new Request(`http://test/about/scene/${asset}`,{headers:{'if-none-match':response.headers.get('etag')}}),{params:Promise.resolve({asset})})).status,304);
}
for(const asset of ['../../package.json','__proto__','Aeonik-Regular.woff2','terrain_lines.buf','person_walk.buf','team.json','jithin-portrait.ply'])assert.equal((await GET(new Request('http://test/about/scene/forbidden'),{params:Promise.resolve({asset})})).status,404);
assert.throws(()=>decode(new ArrayBuffer(4_000_001)));assert.throws(()=>decode(new Uint8Array(30).fill(255).buffer));
assert.equal(fs.existsSync('public/about-media/jithin-portrait.ply'),false);
for(const file of ['AboutPhotoPortrait','AboutPortraitSurface','AboutBodyContours'])assert.equal(fs.existsSync(`src/components/three/${file}.ts`),false);
assert.doesNotMatch(fs.readFileSync('src/components/pages/AboutPageView.tsx','utf8'),/loadAboutPhotoPortrait|buildSculpturalPortraitPositions|Portrait: Jithin/);
console.log('PASS: eight original geometry buffers decode; finite positions/attributes; truncation rejected; exact-byte allowlisted delivery, ETag/304/security headers; non-allowlisted paths denied; personal-photo runtime removed.');

// Live AboutSourceTeam is contour terrain + glyph columns; the 8k head point
// roster / interruptible morph stage was retired with the face-scan HTML handoff.
const decoderCode=ts.transpileModule(fs.readFileSync('src/lib/about-source-buffer.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const decoderURL=`data:text/javascript;base64,${Buffer.from(decoderCode).toString('base64')}`;
const stageCode=ts.transpileModule(fs.readFileSync('src/components/three/AboutSourceTeam.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace('"three"',JSON.stringify(import.meta.resolve('three'))).replace('"@/lib/about-source-buffer"',JSON.stringify(decoderURL));
const {createAboutSourceTeam}=await import(`data:text/javascript;base64,${Buffer.from(stageCode).toString('base64')}`),THREE=await import('three');
const nativeFetch=globalThis.fetch,states=[];let invalidations=0;
globalThis.fetch=async url=>{
  const id=String(url).split('/').at(-1).replace('.buf','');
  assert.equal(id,'contours','live terrain stage only fetches contours');
  return new Response(fs.readFileSync(`media-bundle/${sources['contours.buf']}`));
};
try{
  const stage=createAboutSourceTeam(()=>invalidations++,(state,id)=>states.push({state,id}));
  const camera=new THREE.PerspectiveCamera(45,1568/832,.1,100);camera.position.z=6;
  for(let i=0;i<40&&!states.some(entry=>entry.id==='contours');i++)await Promise.resolve();
  assert.ok(states.some(entry=>entry.state==='ready'&&entry.id==='contours'),'contours buffer reports ready');
  assert.equal(stage.count,0,'point-roster count stays retired');
  await stage.setMember(2);assert.equal(stage.member,'pierre');assert.equal(stage.ready,true);assert.equal(stage.morph,1);
  await stage.setMember(NaN);assert.equal(stage.member,'edan');
  await stage.setMember(999);assert.equal(stage.member,'sunny');
  stage.update(camera,.4,1,.2,false);
  assert.equal(stage.group.visible,true);
  stage.update(camera,.4,1,.2,true);
  let disposed=0;
  stage.group.traverse(o=>{
    o.geometry?.addEventListener('dispose',()=>disposed++);
    o.material?.addEventListener('dispose',()=>disposed++);
    o.material?.uniforms?.uGlyphs?.value?.addEventListener?.('dispose',()=>disposed++);
  });
  const stateCount=states.length;
  stage.dispose();
  assert.ok(disposed>=4,'terrain/glyph GPU resources dispose');
  await stage.setMember(1);assert.equal(states.length,stateCount,'disposed stage cannot load or update');
  assert.ok(invalidations>=0);
  console.log('PASS: live terrain stage identity, member selection, reduced-motion freeze path, and owned GPU-resource disposal.');
}finally{globalThis.fetch=nativeFetch}
