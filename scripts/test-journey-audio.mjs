#!/usr/bin/env node
/** Deterministic state + fake WebAudio lifecycle/automation tests, not listening proof. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
fs.mkdirSync('temp',{recursive:true});
const dir=fs.mkdtempSync(path.resolve('temp/journey-audio-unit-'));
try {
  for(const name of ['audio','journey-audio-state','journey-score','sample-bank']){
    let text=fs.readFileSync(`src/lib/${name}.ts`,'utf8')
      .replaceAll('"./journey-audio-state"','"./journey-audio-state.mjs"')
      .replaceAll('"./journey-score"','"./journey-score.mjs"')
      .replaceAll('"./sample-bank"','"./sample-bank.mjs"');
    fs.writeFileSync(`${dir}/${name}.mjs`,ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText);
  }
  const {JourneySoundEngine}=await import(pathToFileURL(`${dir}/audio.mjs`));
  const {journeyMix,IDLE_JOURNEY,crossesFracture}=await import(pathToFileURL(`${dir}/journey-audio-state.mjs`));
  const {createScore,createFracture,createGlassTension,createVortexFlash,createVortexAir,createBlueRush,createAboutBed,createPourGrain,createLiquidTick,createLiquidBubble,createLiquidDrop}=await import(pathToFileURL(`${dir}/journey-score.mjs`));
  const input=(values={})=>({...IDLE_JOURNEY,active:true,...values});
  const tick=async()=>{await Promise.resolve();await Promise.resolve();};
  class Param {
    value=0;calls=[];
    setValueAtTime(v,t){this.value=v;this.calls.push(['set',v,t]);return this;}
    linearRampToValueAtTime(v,t){this.value=v;this.calls.push(['linear',v,t]);return this;}
    cancelScheduledValues(t){this.calls.push(['cancel',t]);return this;}
  }
  class Node {
    connections=[];gain=new Param();frequency=new Param();Q=new Param();threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();
    connect(n){this.connections.push(n);return n;}disconnect(){this.connections=[];}
    start(at,offset=0){this.startAt=at;this.startOffset=offset;this.started=(this.started||0)+1;assert.equal(this.started,1);}
    stop(){this.stopped=true;this.onended?.();}
  }
  class Context {
    currentTime=0;state='suspended';destination=new Node();sources=[];gains=[];filters=[];resumes=0;
    createGain(){let n=new Node();this.gains.push(n);return n;}
    createBiquadFilter(){let n=new Node();this.filters.push(n);return n;}
    createDynamicsCompressor(){return new Node();}
    createBufferSource(){let n=new Node();this.sources.push(n);return n;}
    createOscillator(){let n=new Node();this.sources.push(n);return n;}
    createBuffer(channels,length,rate){const data=Array.from({length:channels},()=>new Float32Array(length));return {duration:length/rate,sampleRate:rate,length,numberOfChannels:channels,getChannelData:i=>data[i]};}
    resume(){this.resumes++;this.state='running';this.onstatechange?.();return Promise.resolve();}
    suspend(){this.state='suspended';this.onstatechange?.();return Promise.resolve();}
    close(){this.state='closed';return Promise.resolve();}
  }
  // Browser lifecycle, without a real context or auto-unlock.
  const oldWindow=globalThis.window,oldDocument=globalThis.document;
  globalThis.window=new EventTarget();globalThis.document=new EventTarget();globalThis.document.visibilityState='visible';
  let creations=0;const ctx=new Context(),engine=new JourneySoundEngine(()=>{creations++;return ctx;});
  const detach=engine.attach(),journey=engine.acquireJourney();
  journey.update(input({tunnel:.94}));await tick();
  assert.equal(creations,0);assert.equal(engine.snapshot().loops,0);engine.playClick();assert.equal(ctx.sources.length,0);
  console.log('PASS silence before explicit enable; state handoff does not create context/nodes');
  engine.setEnabled(true);engine.setEnabled(false);engine.setEnabled(true);engine.setEnabled(true);await tick();
  assert.equal(creations,1);assert.equal(engine.snapshot().loops,5);
  assert.equal(engine.vortexEnter.duration,1.5,'entry uses synthesized air');
  assert.equal(engine.vortexFlash.duration,.72,'transition uses synthesized air');
  // Five journey stems + About bed + pour grain share one start clock.
  assert.equal(ctx.sources.filter(n=>n.loop).length,7);assert.equal(new Set(ctx.sources.map(n=>n.startAt)).size,1);
  assert.ok(ctx.gains.slice(6,11).every(g=>g.gain.calls.some(c=>c[0]==='set'&&c[1]===0&&c[2]===.025)),'stem gains hold zero until scheduled common start, then fade');
  // Capture before one-shot SFX allocate extra gains into ctx.gains.
  const lofiGainNode=ctx.gains[5];
  const count=ctx.sources.length;engine.setEnabled(false);assert.equal(ctx.gains[0].gain.calls.at(-1)[1],0);engine.setEnabled(true);await tick();assert.equal(ctx.sources.length,count);
  console.log('PASS async enable cancellation, rapid toggling and shared coherent loop sources');
  ctx.currentTime=.045;journey.update(input({tunnel:.36}));await tick();
  // Stem gains start at index 6 after master/music/effects/about/pour/lofi.
  // Blue atmosphere target is .16; fractional FROM after 20ms of the 90ms ramp:
  const firstHeld=ctx.gains[6].gain.calls.at(-2);assert.equal(firstHeld[0],'set');assert.ok(Math.abs(firstHeld[1]-(.16*.020/.09))<1e-9,'replace from actual fractional ramp, not stale AudioParam target');
  ctx.currentTime=.060;journey.update(input({tunnel:.94}));await tick();
  // Shaft atmosphere is .28 while retargeting back toward blue .16.
  const secondHeld=ctx.gains[6].gain.calls.at(-2);assert.ok(Math.abs(secondHeld[1]-(firstHeld[1]+(.28-firstHeld[1])*.015/.09))<1e-9);ctx.currentTime=.2;
  for(const point of [{tunnel:.1},{tunnel:.8},{tunnel:.94},{tunnel:1,drop:.18},{tunnel:1,drop:.55}]) {
    const mix=journeyMix(input(point));assert.equal(mix.gains[1],0,'no melodic pulse');assert.equal(mix.gains[3],0,'no chiming prism');assert.equal(mix.gains[2],0,'no repeating pitched bass');
  }
  assert.equal(journeyMix(input({emergence:true})).gains[3],0,'no prism leading into the vortex');
  assert.deepEqual(journeyMix(IDLE_JOURNEY).gains,[.20,0,0,0,.10],'home mix remains unchanged');
  const cases=[['home',{active:false}],['black-title',{title:true}],['solar',{emergence:true}],['tesseract',{tunnel:.4}],['white-transition',{tunnel:.822}],['blue',{tunnel:.94}],['glass',{tunnel:1,drop:.18}],['fracture',{tunnel:1,drop:.55,fractureVisible:true}],['contact',{tunnel:1,drop:1,wait:.2}]];
  for(const [name,values]of cases)assert.equal(journeyMix(input(values)).stage,name);
  for(const values of [{tunnel:.94},{tunnel:.822},{tunnel:.4},{emergence:true}]){journey.update(input(values));await tick();assert.equal(engine.snapshot().stage,journeyMix(input(values)).stage);}
  journey.update(input({tunnel:.4}));journey.update(input({tunnel:.94}));journey.update(input({tunnel:.822}));await tick();assert.equal(engine.snapshot().stage,'white-transition');
  assert.equal(ctx.filters[0].frequency.calls.at(-1)[2],ctx.currentTime+.09);
  assert.equal(ctx.filters[1].frequency.calls.at(-1)[2],.12,'unchanged targets do not append automation');
  // Stage-entry cues may allocate one-shot sources; looping bed count stays fixed.
  assert.equal(ctx.sources.filter(n=>n.loop).length,7);assert.ok(ctx.sources.length>=count);
  console.log('PASS every stage, continuous crossfade boundaries, reverse and rapid latest-state replacement');
  const stableFilters=ctx.filters.length;
  for(let i=0;i<100;i++){journey.update(input({tunnel:i/100}));await tick();}
  // Rapid stage walks may spawn one-shot cue gains; graph filters stay fixed (no leak).
  assert.equal(ctx.filters.length,stableFilters);assert.equal(ctx.filters.length,2);
  for(const boundary of [.785,.865]){const a=journeyMix(input({tunnel:boundary-1e-7})),b=journeyMix(input({tunnel:boundary+1e-7}));assert.ok(a.gains.every((v,i)=>Math.abs(v-b.gains[i])<1e-4));}
  for(const boundary of [.30,.92,.99]){const a=journeyMix(input({tunnel:1,drop:boundary-1e-7})),b=journeyMix(input({tunnel:1,drop:boundary+1e-7}));assert.ok(a.gains.every((v,i)=>Math.abs(v-b.gains[i])<1e-4));}
  const a=journeyMix(input({tunnel:.785-1e-7})),b=journeyMix(input({tunnel:.785+1e-7}));assert.ok(a.gains.every((v,i)=>Math.abs(v-b.gains[i])<1e-6));
  journey.update(input({tunnel:.94}));await tick();const cutoff=engine.snapshot().cutoff;
  engine.setHeld(true);await tick();assert.equal(ctx.filters[1].frequency.calls.at(-1)[1],650);assert.equal(engine.snapshot().cutoff,cutoff);
  for(const event of ['pointerup','pointercancel','lostpointercapture','blur']){engine.setHeld(true);await tick();window.dispatchEvent(new Event(event));await tick();assert.equal(engine.snapshot().held,false);assert.equal(ctx.filters[1].frequency.calls.at(-1)[1],11000);assert.equal(engine.snapshot().cutoff,cutoff);}
  console.log('PASS composable hold API and every interruption release; production pointer-down intentionally unbound');
  // Forward vortex enter → flash → silent blue transition → glass tension → shatter.
  journey.update(input({emergence:true}));await tick();
  journey.update(input({tunnel:.4}));await tick();
  assert.ok(engine.snapshot().events.some(e=>e.type==='vortex-enter'));
  journey.update(input({tunnel:.822}));await tick();
  assert.ok(engine.snapshot().events.some(e=>e.type==='vortex-flash'));
  const beforeBlue=ctx.sources.length;
  journey.update(input({tunnel:.94}));await tick();
  assert.equal(engine.snapshot().stage,'blue');
  assert.equal(ctx.sources.length,beforeBlue,'blue corridor must not start a sound effect');
  assert.ok(!engine.snapshot().events.some(e=>e.type==='blue-rush'));
  journey.update(input({tunnel:1,drop:.18}));await tick();
  assert.ok(engine.snapshot().events.some(e=>e.type==='glass-tension'));
  journey.update(input({tunnel:1,drop:.2}));await tick();journey.update(input({tunnel:1,drop:.4,fractureVisible:true}));await tick();assert.equal(engine.snapshot().fractureEvents,1);
  for(let i=0;i<10;i++){journey.update(input({tunnel:1,drop:.5,fractureVisible:true}));await tick();}assert.equal(engine.snapshot().fractureEvents,1);
  journey.update(input({tunnel:1,drop:.2}));await tick();journey.update(input({tunnel:1,drop:.5,fractureVisible:true}));await tick();assert.equal(engine.snapshot().fractureEvents,2);
  assert.equal(ctx.sources.at(-1).connections[0].connections[0],ctx.gains[2]);assert.equal(ctx.gains[2].connections[0],ctx.gains[0]);assert.equal(ctx.gains[1].connections[0],ctx.gains[0]);
  engine.setEnabled(false);journey.update(input({tunnel:1,drop:.2}));journey.update(input({tunnel:1,drop:.5,fractureVisible:true}));await tick();engine.setEnabled(true);await tick();assert.equal(engine.snapshot().fractureEvents,2);
  assert.equal(crossesFracture(null,input({drop:.5,fractureVisible:true})),false);
  assert.equal(crossesFracture(input({drop:.2}),input({drop:1,wait:.4})),false);
  assert.equal(crossesFracture(input({drop:.8,fractureVisible:true}),input({drop:.5,fractureVisible:true})),false);
  console.log('PASS fracture sampled visible rising edge, forward/reverse replay, mute, skip, first-entry suppression');
  journey.update(input({paused:true,tunnel:.94}));await tick();assert.equal(ctx.gains[1].gain.calls.at(-1)[1],0);assert.equal(ctx.gains[2].gain.calls.at(-1)[1],0);
  journey.update(input({tunnel:.94}));await tick();document.visibilityState='hidden';document.dispatchEvent(new Event('visibilitychange'));await tick();assert.equal(ctx.state,'suspended');assert.equal(ctx.gains[0].gain.calls.at(-1)[1],0);
  document.visibilityState='visible';document.dispatchEvent(new Event('visibilitychange'));await tick();assert.equal(ctx.state,'running');assert.equal(engine.snapshot().loops,5);
  engine.setOverlayPaused(true);await tick();assert.equal(engine.snapshot().paused,true);assert.equal(ctx.gains[1].gain.calls.at(-1)[1],0);assert.equal(ctx.gains[2].gain.calls.at(-1)[1],0);engine.setOverlayPaused(false);await tick();assert.equal(engine.snapshot().loops,5);
  const successor=engine.acquireJourney();successor.update(input({emergence:true}));journey.release();await tick();assert.equal(engine.snapshot().stage,'solar');successor.release();await tick();assert.equal(engine.snapshot().stage,'home');
  // About bed replaces home stems while the About lease is active.
  const about=engine.acquireAbout();about.update({depth:.7});await tick();
  assert.equal(engine.snapshot().aboutActive,true);assert.ok(Math.abs(engine.snapshot().aboutDepth-.7)<1e-9);
  assert.equal(ctx.gains[1].gain.calls.at(-1)[1],0,'journey music ducked on About');
  assert.equal(ctx.gains[3].gain.calls.at(-1)[1],0,'old About bed stays silent if replacement is unavailable');
  assert.equal(lofiGainNode.gain.calls.at(-1)[1],0,'lofi quiet on About');
  engine.setPouring(true);await tick();assert.equal(engine.snapshot().pouring,true);assert.ok(ctx.gains[4].gain.calls.at(-1)[1]>0.1);
  engine.setPouring(false);about.release();await tick();assert.equal(engine.snapshot().aboutActive,false);assert.equal(engine.snapshot().pouring,false);
  // Lofi ducks through vortex→glass without stopping, then returns on contact.
  const lofiJourney=engine.acquireJourney();
  lofiJourney.update(input({tunnel:.4}));await tick();
  assert.ok(lofiGainNode.gain.calls.at(-1)[1]<=0.03,'lofi quiet in vortex');
  lofiJourney.update(input({tunnel:1,drop:1,wait:.2}));await tick();
  assert.ok(lofiGainNode.gain.calls.at(-1)[1]>=0.3,'lofi resumes smoothly after glass');
  lofiJourney.release();
  detach();assert.equal(engine.snapshot().loops,0);const reattach=engine.attach();engine.setEnabled(true);await tick();assert.equal(creations,1);assert.equal(engine.snapshot().loops,5);reattach();engine.dispose();
  console.log('PASS pause, visibility, stale lease/unmount, remount and bounded source lifecycle');
  const missing=new JourneySoundEngine(()=>null);assert.equal(missing.setEnabled(false),false);assert.equal(missing.setEnabled(true),false);assert.equal(missing.snapshot().status,'unavailable');
  const failing=new Context();failing.resume=()=>Promise.reject(new Error('blocked'));const failed=new JourneySoundEngine(()=>failing);failed.setEnabled(true);await tick();await tick();assert.equal(failed.snapshot().status,'unavailable');assert.equal(failed.isEnabled(),false);failed.dispose();
  const broken=new Context();broken.createBuffer=()=>{throw new Error('buffer allocation failed');};const synthesisFailure=new JourneySoundEngine(()=>broken);synthesisFailure.setEnabled(true);await tick();await tick();assert.equal(synthesisFailure.snapshot().status,'unavailable');assert.equal(synthesisFailure.snapshot().loops,0);synthesisFailure.dispose();
  const partial=new Context(),originalFilter=partial.createBiquadFilter;let deny=true;partial.createBiquadFilter=function(){if(deny)throw new Error('node creation denied');return originalFilter.call(this);};const retry=new JourneySoundEngine(()=>partial);assert.equal(retry.setEnabled(true),false);assert.equal(retry.getStatus(),'unavailable');assert.ok(partial.gains.every(n=>n.connections.length===0));deny=false;assert.equal(retry.setEnabled(true),true);await tick();assert.equal(retry.snapshot().loops,5);assert.equal(retry.snapshot().contextCreations,1);partial.createBufferSource=()=>{throw new Error('transient denied');};assert.doesNotThrow(()=>retry.playHover());assert.equal(retry.getStatus(),'unavailable');assert.equal(retry.snapshot().loops,0);retry.dispose();
  const c1=new Context(),c2=new Context();let ci=0;const closed=new JourneySoundEngine(()=>ci++===0?c1:c2);closed.setEnabled(true);await tick();await c1.close();c1.onstatechange();closed.setEnabled(true);await tick();assert.equal(closed.snapshot().loops,5);assert.equal(closed.snapshot().contextCreations,2);assert.ok(c1.sources.every(s=>s.stopped));closed.dispose();
  const hiddenRemount=new JourneySoundEngine(()=>new Context());document.visibilityState='hidden';let d=hiddenRemount.attach();assert.equal(hiddenRemount.snapshot().hidden,true);d();document.visibilityState='visible';d=hiddenRemount.attach();assert.equal(hiddenRemount.snapshot().hidden,false);d();hiddenRemount.dispose();
  const c=new Context(),score=createScore(c);assert.equal(score.size,5);
  const fracture=createFracture(c);
  assert.ok(Math.abs(fracture.duration-.95)<1e-9,'fracture transient is a tight sub-second impact, not a long shatter wash');
  assert.ok(fracture.getChannelData(0).every(Number.isFinite));
  assert.ok(Math.max(...fracture.getChannelData(0).map(Math.abs))<=0.921);
  const tension=createGlassTension(c);
  assert.ok(Math.abs(tension.duration-.55)<1e-9,'glass tension is a short pre-shatter whoosh');
  assert.ok(tension.getChannelData(0).every(Number.isFinite));
  for (const transition of [false,true]) {
    const air=createVortexAir(c,transition), again=createVortexAir(c,transition);
    assert.ok(air.getChannelData(0).every(Number.isFinite));
    assert.deepEqual(air.getChannelData(0),again.getChannelData(0),'noise cue is deterministic');
    assert.equal(air.getChannelData(0)[0],0);
    assert.ok(Math.abs(air.getChannelData(0).at(-1))<0.001,'smooth noise release');
  }
  assert.ok(Math.abs(createVortexFlash(c).duration-.42)<1e-9);
  assert.ok(Math.abs(createBlueRush(c).duration-.62)<1e-9);
  const aboutBed=createAboutBed(c);assert.equal(aboutBed.duration,12);assert.ok(Math.abs(aboutBed.getChannelData(0)[0]-aboutBed.getChannelData(0).at(-1))<.02);
  assert.ok(Math.abs(createPourGrain(c).duration-.8)<1e-9);
  const liquidTickBuf=createLiquidTick(c),liquidBubbleBuf=createLiquidBubble(c),liquidDropBuf=createLiquidDrop(c);
  assert.ok(liquidTickBuf.duration<=0.06&&liquidTickBuf.duration>=0.04,'tick is a tiny plink');
  assert.ok(liquidBubbleBuf.duration<=0.16&&liquidBubbleBuf.duration>=0.1,'bubble is a short double plop');
  assert.ok(liquidDropBuf.duration<=0.1&&liquidDropBuf.duration>=0.06,'drop is a single drip');
  for(const buffer of [liquidTickBuf,liquidBubbleBuf,liquidDropBuf]){assert.ok(buffer.getChannelData(0).every(Number.isFinite));assert.ok(Math.max(...buffer.getChannelData(0).map(Math.abs))<0.5);}
  const liquidEngine=new JourneySoundEngine(()=>new Context());liquidEngine.setEnabled(true);await tick();
  const before=liquidEngine.snapshot().loops;assert.doesNotThrow(()=>{liquidEngine.playHoverTick();liquidEngine.playHoverBubble();liquidEngine.playHoverDrop();liquidEngine.playHover();});
  assert.equal(liquidEngine.snapshot().loops,before);liquidEngine.dispose();
  for(const buffer of score.values()){const l=buffer.getChannelData(0);assert.ok(l.every(Number.isFinite));assert.ok(Math.max(...l.subarray(0,1000))<.7);assert.ok(Math.abs(l[0]-l.at(-1))<.02,'continuous loop seam');}
  const rms=b=>{let s=0;for(const v of b.getChannelData(0))s+=v*v;return Math.sqrt(s/b.length);};assert.ok(new Set([...score.values()].map(b=>rms(b).toFixed(4))).size>=3);
  // Mute/unmute while the default track is still fetching: the older epoch
  // must not win, and a fresh request must start even if stems already exist.
  const originalFetch=globalThis.fetch, pendingLofi=[];
  globalThis.fetch=(url)=>String(url).includes('lofi-bgm')
    ? new Promise(resolve=>pendingLofi.push(resolve))
    : Promise.reject(new Error('Optional test sample unavailable'));
  const raceContext=new Context();raceContext.decodeAudioData=async()=>raceContext.createBuffer(2,480,48000);
  const race=new JourneySoundEngine(()=>raceContext);
  race.setEnabled(true);await tick();assert.equal(pendingLofi.length,1);
  // Suppress the placeholder hum while the requested music is pending.
  assert.equal(raceContext.gains[6].gain.calls.at(-1)[1],0);
  race.setEnabled(false);race.setEnabled(true);await tick();assert.equal(pendingLofi.length,2);
  pendingLofi[0]({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await tick();await tick();
  assert.equal(race.snapshot().lofi,false,'stale load must not start a source');
  pendingLofi[1]({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});await tick();await tick();await tick();
  assert.equal(race.snapshot().lofi,true,'current load starts after rapid toggle');
  assert.equal(raceContext.sources.filter(source=>source.loop).length,8);
  race.dispose();globalThis.fetch=originalFetch;
  console.log('PASS default music load retries after mute/unlock and does not expose a synthesized home hum');
  // The About bed uses the requested track, not the procedural fallback.
  const aboutFetch=globalThis.fetch;
  const aboutRequests=[];
  globalThis.fetch=async url => {
    aboutRequests.push(String(url));
    if (String(url).includes('sub_clair-horror-suspense-647168.mp3')) return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};
    throw new Error('other optional audio unavailable');
  };
  const aboutContext=new Context();
  const requestedAbout=aboutContext.createBuffer(2,960000,48000);
  aboutContext.decodeAudioData=async()=>requestedAbout;
  const aboutEngine=new JourneySoundEngine(()=>aboutContext), aboutLease=aboutEngine.acquireAbout();
  for(let i=0;i<20;i++) await tick();
  assert.ok(aboutRequests.some(url=>url.endsWith('/sub_clair-horror-suspense-647168.mp3')));
  assert.equal(aboutEngine.aboutSource.buffer,requestedAbout);
  assert.equal(aboutEngine.aboutSource.loop,true);
  assert.equal(aboutEngine.aboutSource.startOffset,18,'About track starts at 0:18');
  assert.equal(aboutEngine.aboutSource.loopStart,18,'About track loops from 0:18');
  assert.ok(aboutContext.gains[3].gain.calls.at(-1)[1]>0.3,'requested About bed audible');
  const originalAboutSource=aboutEngine.aboutSource;
  aboutLease.update({depth:.2,lofi:true}); await tick();
  assert.equal(aboutEngine.snapshot().aboutLofi,true);
  assert.equal(aboutContext.gains[3].gain.calls.at(-1)[1],0,'About track fades out at expertise');
  assert.equal(aboutContext.gains[5].gain.calls.at(-1)[1],.34,'home lofi fades in at expertise');
  assert.equal(aboutEngine.aboutSource,originalAboutSource,'About source is not restarted');
  aboutLease.update({depth:.2,lofi:false}); await tick();
  assert.ok(aboutContext.gains[3].gain.calls.at(-1)[1]>.3,'reverse restores About music');
  assert.equal(aboutContext.gains[5].gain.calls.at(-1)[1],0,'reverse ducks home lofi');
  aboutLease.release(); await tick();
  assert.equal(aboutContext.gains[3].gain.calls.at(-1)[1],0,'About bed stops outside About');
  assert.equal(aboutEngine.snapshot().aboutLofi,false);
  const secondAboutLease=aboutEngine.acquireAbout(); await tick();
  assert.notEqual(aboutEngine.aboutSource,originalAboutSource,'re-entering About resets its cue');
  assert.equal(aboutEngine.aboutSource.startOffset,18,'re-entry begins at 0:18');
  secondAboutLease.release(); await tick();
  aboutEngine.dispose(); globalThis.fetch=aboutFetch;
  console.log('PASS requested About music loads, loops and follows About lease');

  // User-supplied tunnel music is separate from both the home loop and glass effects.
  const savedFetch=globalThis.fetch;
  globalThis.fetch=async url => String(url).includes('6.46.30%20PM.mpeg')
    ? {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}
    : Promise.reject(new Error('other optional audio unavailable'));
  const tunnelContext=new Context();
  tunnelContext.decodeAudioData=async()=>tunnelContext.createBuffer(1,480000,48000);
  const tunnelEngine=new JourneySoundEngine(()=>tunnelContext), tunnelJourney=tunnelEngine.acquireJourney();
  tunnelEngine.setEnabled(true);
  for(let i=0;i<12;i++) await tick();
  assert.ok(tunnelEngine.tunnelBuffer, 'tunnel track loads independently');
  assert.equal(tunnelEngine.tunnelSource,null, 'no tunnel track on home');
  tunnelJourney.update(input({tunnel:.1})); await tick();
  const firstTunnel=tunnelEngine.tunnelSource;
  assert.ok(firstTunnel && !firstTunnel.loop, 'track starts once on tunnel entry');
  assert.equal(tunnelContext.gains[6].gain.calls.at(-1)[1],0, 'procedural tunnel bed is replaced');
  tunnelContext.currentTime=2;
  tunnelEngine.setOverlayPaused(true); await tick();
  assert.equal(tunnelEngine.tunnelSource,null); assert.equal(tunnelEngine.tunnelOffset,2);
  tunnelEngine.setOverlayPaused(false); await tick();
  assert.ok(tunnelEngine.tunnelSource && tunnelEngine.tunnelSource!==firstTunnel, 'resumes without restart');
  assert.equal(tunnelEngine.tunnelOffset,2);
  tunnelJourney.update(input({tunnel:1,drop:.18})); await tick();
  assert.equal(tunnelEngine.tunnelSource,null, 'track ends before glass');
  assert.equal(tunnelEngine.tunnelOffset,0);
  tunnelJourney.update(input({tunnel:1,drop:.4,fractureVisible:true})); await tick();
  assert.equal(tunnelEngine.snapshot().fractureEvents,1, 'glass impact remains independent');
  tunnelJourney.update(input({tunnel:.2})); await tick();
  assert.ok(tunnelEngine.tunnelSource, 're-entering tunnel starts a fresh track');
  tunnelJourney.release(); await tick(); assert.equal(tunnelEngine.tunnelSource,null);
  tunnelEngine.dispose(); globalThis.fetch=savedFetch;
  console.log('PASS tunnel music entry, pause/resume, glass handoff, re-entry and cleanup');
  globalThis.window=oldWindow;globalThis.document=oldDocument;
  console.log('PASS unsupported/rejected context fallback; liquid hover voices; original finite, bounded, distinct looping stems; no audio URL/decode dependency');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
