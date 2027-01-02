"use client";

import { useEffect, useRef } from "react";
import { createVenomLiquid } from "./VenomLiquid";

// Adapted from the user-provided Originkit Venom Button. The original pill is
// replaced by the existing card's rounded perimeter; the artwork is never painted over.
const SENSE = 290, REACH = 140, RELEASE = 215, MS = 7, NP = 12, SCALE = 1.55;
const GLOVE = "M9 14V3.6a2.5 2.5 0 0 1 5 0V12.2a2.2 2.2 0 0 1 4.4 0.4a2.2 2.2 0 0 1 4.4 0.8a2.2 2.2 0 0 1 4.2 1.6V22c0 4-2.6 7-6 7H14.6c-3 0-5.4-1.8-6.6-4.4L4.1 18.6a2.3 2.3 0 0 1 3.6-2.8L9 17.4Z";
const CUFF = "M12.6 28.6h12.2a1.6 1.6 0 0 1 1.6 1.6v3.4a1.6 1.6 0 0 1-1.6 1.6H12.6a1.6 1.6 0 0 1-1.6-1.6v-3.4a1.6 1.6 0 0 1 1.6-1.6Z";
const GRIPS: [number, number][] = [[11.5,3.6],[16.2,13.2],[20.6,14],[24.9,15.8],[5.6,18],[11.5,10],[18.5,22],[18.7,31.6]];
type Strand = { x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array; s: number; spread: number; slack: number; width: number; grip: [number,number]; gi: number; reachK: number; ex: number; ey: number; follow: number; seg: number; phase: number; hair: boolean };
type Spike = { s:number; tilt:number; len:number; age:number; life:number };

// Rounded rectangle perimeter, including corners, so roots stay on the real border.
function perimeter(r: DOMRect, radius: number) {
  const rad = Math.max(0.01, Math.min(radius, r.width / 2, r.height / 2));
  const h = r.width - 2 * rad, v = r.height - 2 * rad, arc = Math.PI * rad / 2, P = 2 * (h + v) + 4 * arc;
  const at = (s: number) => {
    s = ((s % P) + P) % P;
    if (s < h) return {x:r.left+rad+s,y:r.top,nx:0,ny:-1}; s -= h;
    if (s < arc) { const a=-Math.PI/2+s/rad; return {x:r.right-rad+Math.cos(a)*rad,y:r.top+rad+Math.sin(a)*rad,nx:Math.cos(a),ny:Math.sin(a)}; } s -= arc;
    if (s < v) return {x:r.right,y:r.top+rad+s,nx:1,ny:0}; s -= v;
    if (s < arc) {const a=s/rad;return {x:r.right-rad+Math.cos(a)*rad,y:r.bottom-rad+Math.sin(a)*rad,nx:Math.cos(a),ny:Math.sin(a)};} s -= arc;
    if (s < h) return {x:r.right-rad-s,y:r.bottom,nx:0,ny:1}; s -= h;
    if (s < arc) {const a=Math.PI/2+s/rad;return {x:r.left+rad+Math.cos(a)*rad,y:r.bottom-rad+Math.sin(a)*rad,nx:Math.cos(a),ny:Math.sin(a)};} s -= arc;
    if (s < v) return {x:r.left,y:r.bottom-rad-s,nx:-1,ny:0}; s -= v;
    const a=Math.PI+s/rad;return {x:r.left+rad+Math.cos(a)*rad,y:r.top+rad+Math.sin(a)*rad,nx:Math.cos(a),ny:Math.sin(a)};
  };
  const nearest = (x:number,y:number) => {
    // A short search plus refinement also handles a pointer inside the image.
    let best=0, d=Infinity; const step=P/128;
    for(let i=0;i<128;i++){const p=at(i*step), q=(p.x-x)**2+(p.y-y)**2;if(q<d){d=q;best=i*step;}}
    let span=step;
    for(let i=0;i<12;i++){const a=best-span/3,b=best+span/3,pa=at(a),pb=at(b);if((pa.x-x)**2+(pa.y-y)**2<(pb.x-x)**2+(pb.y-y)**2)best=a;else best=b;span*=2/3;}
    const p=at(best), inside=x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
    return {s:best,dist:inside?0:Math.hypot(p.x-x,p.y-y)};
  };
  const diff=(a:number,b:number)=>{let d=(b-a)%P;if(d>P/2)d-=P;if(d< -P/2)d+=P;return d;};
  return {at,nearest,diff};
}

export function VenomCardEffect() {
  const anchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const card = anchor.current?.closest<HTMLElement>(".project-item")?.querySelector<HTMLElement>(".project-item-main");
    if (!card) return;
    const motion=matchMedia("(prefers-reduced-motion: reduce)"), pointer=matchMedia("(hover: hover) and (pointer: fine)"), touch=matchMedia("(pointer: coarse)");
    let touchId:number|null=null;
    let canvas:HTMLCanvasElement|null=null, ctx:CanvasRenderingContext2D|null=null, liquid:ReturnType<typeof createVenomLiquid>=null;
    let raf=0, previous=0, x=-9999, y=-9999, present=false, mode:"idle"|"seek"|"grow"|"hold"|"snap"="idle", violent=false;
    let list:Strand[]=[], webs:[number,number,number,number,number][]=[], spikes:Spike[]=[], grow=0, seekF=0;
    let lastRect=card.getBoundingClientRect(), radius=12;
    const coat=new Float32Array(GRIPS.length), pts=new Float32Array(MS*NP*4), boxes=new Float32Array(MS*4), spk=new Float32Array(8*4), spkR=new Float32Array(8*4);
    const glove=new Path2D(GLOVE), cuff=new Path2D(CUFF), clip=new Path2D();clip.addPath(glove);clip.addPath(cuff);
    const restore=()=>{delete document.documentElement.dataset.venomCursor;};
    const stop=()=>{cancelAnimationFrame(raf);raf=0;previous=0;mode="idle";list=[];webs=[];spikes=[];coat.fill(0);seekF=0;restore();if(canvas&&ctx)ctx.clearRect(0,0,canvas.width,canvas.height);liquid?.clear();if(canvas)canvas.dataset.venomState="idle";};
    const fit=()=>{if(!canvas||!ctx)return;const width=innerWidth,height=innerHeight,dpr=Math.min(devicePixelRatio||1,pointer.matches?1.5:1);canvas.width=Math.ceil(width*dpr);canvas.height=Math.ceil(height*dpr);canvas.style.width=`${width}px`;canvas.style.height=`${height}px`;if(liquid){liquid.canvas.style.width=`${width}px`;liquid.canvas.style.height=`${height}px`;}ctx.setTransform(dpr,0,0,dpr,0,0);liquid?.resize(width,height,dpr);lastRect=card.getBoundingClientRect();radius=parseFloat(getComputedStyle(card).borderTopLeftRadius)||0;};
    const spawn=(s:number, root:{x:number;y:number})=>{
      list=[];const total=MS*2-1;
      for(let k=0;k<total;k++) {const hair=k%2===1, mi=Math.floor(k/2), grip: [number,number]=hair?[(GRIPS[mi][0]+GRIPS[mi+1][0])/2,(GRIPS[mi][1]+GRIPS[mi+1][1])/2]:GRIPS[mi];list.push({x:new Float32Array(NP).fill(root.x),y:new Float32Array(NP).fill(root.y),px:new Float32Array(NP).fill(root.x),py:new Float32Array(NP).fill(root.y),spread:k/(total-1)*2-1+(Math.random()-.5)*.15,s,slack:1.02+Math.random()*(hair?.2:.12),width:hair?.5:.8+Math.random()*.45,grip,gi:hair?-1:mi,reachK:hair?.35:.55+Math.random()*.4,ex:root.x,ey:root.y,follow:9+Math.random()*8,seg:0,phase:Math.random()*10,hair});}
      webs=[];for(let k=0;k<list.length-1;k++){const count=1+Math.floor(Math.random()*2);for(let c=0;c<count;c++){const i=3+Math.floor(Math.random()*(NP-5)),j=Math.max(2,Math.min(NP-2,i+Math.round((Math.random()-.5)*3)));webs.push([k,k+1,i,j,(Math.random()-.5)*5]);}}grow=0;mode="seek";
    };
    const snap=(hard:boolean)=>{if(mode==="idle"||mode==="snap")return;mode="snap";violent=hard;if(!hard)return;const seen=new Set<number>();for(const st of list){if(st.hair)continue;const key=Math.round(st.s/8);if(seen.has(key)||spikes.length>=8)continue;seen.add(key);spikes.push({s:st.s,tilt:(Math.random()-.5)*.8,len:10+Math.random()*16,age:0,life:1.1+Math.random()*.6});}};
    const start=()=>{if(!raf&&canvas&&ctx&&!document.hidden){previous=0;raf=requestAnimationFrame(draw);}};
    function draw(now:number){
      raf=0;if(!canvas||!ctx||!liquid||document.hidden)return;
      const dt=previous?Math.min(.033,(now-previous)/1000):0;previous=now;const time=now/1000;
      const r=card!.getBoundingClientRect();lastRect=r;
      radius=parseFloat(getComputedStyle(card!).borderTopLeftRadius)||0;if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth){stop();return;}
      const curve=perimeter(r,radius), hand={x,y}, near=curve.nearest(x+(16-11.5)*SCALE,y+(18-1)*SCALE), D=present?near.dist:Infinity;
      if(mode==="idle"&&present&&D<SENSE)spawn(near.s,curve.at(near.s));
      else if(mode==="snap"&&!violent&&present&&D<SENSE)mode="seek";
      else if(mode==="seek"&&(!present||D>SENSE+25))snap(false);
      else if(mode==="seek"&&D<REACH){mode="grow";grow=0;}
      else if((mode==="grow"||mode==="hold")&&(!present||D>RELEASE))snap(true);
      const holding=mode==="hold"||mode==="grow", seeking=mode==="seek", fT=seeking?Math.max(0,Math.min(1,(SENSE-D)/(SENSE-REACH))):holding?1:0;
      seekF+=(fT-seekF)*Math.min(1,dt*5);const stretch=holding?Math.min(1,D/RELEASE):0;
      if(mode==="grow"){grow=Math.min(1,grow+dt/.3);if(grow>=1)mode="hold";}
      const spreadPx=Math.max(14,Math.min(r.width*.3,(Number.isFinite(D)?D:RELEASE)*.4+14))*(seeking?.65:1);
      const gripAt=(g:[number,number])=>({x:hand.x+(g[0]-11.5)*SCALE,y:hand.y+(g[1]-1)*SCALE});
      let alive=0;
      for(const st of list){
        // On release the roots retract where they were, not toward the departing cursor.
        if(mode!=="snap")st.s+=curve.diff(st.s,near.s+st.spread*spreadPx)*Math.min(1,dt*6);
        const root=curve.at(st.s),rx=root.x-root.nx*3,ry=root.y-root.ny*3,gp=gripAt(st.grip);let pin=false;
        if(seeking){const vx=gp.x-rx,vy=gp.y-ry,vl=Math.hypot(vx,vy)||1,ease=seekF*seekF*(3-2*seekF),dart=Math.pow(Math.max(0,Math.sin(time*1.9+st.phase*3.1)),10)*.28,len=Math.max(3,vl*st.reachK*.85*ease*(1+dart)),sway=Math.sin(time*2.7+st.phase)*(3+9*ease)+Math.sin(time*5.3+st.phase*2)*2*ease,k=1-Math.exp(-dt*6);st.ex+=(rx+vx/vl*len-vy/vl*sway-st.ex)*k;st.ey+=(ry+vy/vl*len+vx/vl*sway-st.ey)*k;pin=true;st.seg=Math.hypot(st.ex-rx,st.ey-ry)*(st.slack+.06)/(NP-1);}
        else if(holding){let gx=gp.x,gy=gp.y;if(mode==="grow"){const coil=Math.pow(1-grow,1.6)*(st.hair?13*.54:13),a=st.phase+grow*468*Math.PI/180;gx+=Math.cos(a)*coil;gy+=Math.sin(a)*coil*.8;}const k=1-Math.exp(-dt*(mode==="grow"?20+st.follow:st.follow*1.4));st.ex+=(gx-st.ex)*k;st.ey+=(gy-st.ey)*k;pin=true;st.seg=Math.hypot(st.ex-rx,st.ey-ry)*st.slack/(NP-1);}
        else {st.seg*=Math.exp(-dt*5.5);if(st.seg*(NP-1)>1.5)alive++;}
        const damp=mode==="snap"?.86:.92;for(let i=1;i<NP;i++){const vx=(st.x[i]-st.px[i])*damp,vy=(st.y[i]-st.py[i])*damp;st.px[i]=st.x[i];st.py[i]=st.y[i];const mid=Math.sin(i/(NP-1)*Math.PI),wx=Math.sin(time*1.6+st.phase+i*.55)*14*mid,wy=Math.cos(time*1.3+st.phase*1.3+i*.45)*14*mid;st.x[i]+=vx+wx*dt*dt;st.y[i]+=vy+(260+wy)*dt*dt;}
        st.x[0]=st.px[0]=rx;st.y[0]=st.py[0]=ry;if(pin){st.x[NP-1]=st.ex;st.y[NP-1]=st.ey;}
        const len=Math.max(.01,st.seg);for(let it=0;it<14;it++)for(let i=0;i<NP-1;i++){const dx=st.x[i+1]-st.x[i],dy=st.y[i+1]-st.y[i],d=Math.hypot(dx,dy)||.0001,diff=(d-len)/d,a=i===0?0:.5,b=pin&&i+1===NP-1?0:i===0?1:.5,m=a+b||1;st.x[i]+=dx*diff*a/m;st.y[i]+=dy*diff*a/m;st.x[i+1]-=dx*diff*b/m;st.y[i+1]-=dy*diff*b/m;}
        for(let pass=0;pass<2;pass++)for(let i=1;i<NP-1;i++){st.x[i]+=((st.x[i-1]+st.x[i+1])/2-st.x[i])*.22;st.y[i]+=((st.y[i-1]+st.y[i+1])/2-st.y[i])*.22;}
        if(!Number.isFinite(st.x[NP-1])){st.x.fill(rx);st.y.fill(ry);st.px.fill(rx);st.py.fill(ry);}
      }
      if(mode==="snap"&&alive===0){mode="idle";list=[];webs=[];}
      for(let i=spikes.length-1;i>=0;i--){spikes[i].age+=dt;if(spikes[i].age>spikes[i].life)spikes.splice(i,1);}
      const mains=list.filter(st=>!st.hair),thin=1-.5*stretch;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      mains.forEach((st,si)=>{let bx0=Infinity,by0=Infinity,bx1=-Infinity,by1=-Infinity;for(let i=0;i<NP;i++){const f=i/(NP-1);let rr=st.width*(3-1.9*f)*thin*(seeking?.55+.45*seekF:1);if(holding)rr*=1+.24*Math.sin(f*9-time*6+st.phase)*Math.sin(f*Math.PI);if(mode==="snap")rr*=1.15;rr=Math.max(.55,rr);const o=(si*NP+i)*4;pts[o]=st.x[i];pts[o+1]=st.y[i];pts[o+2]=rr;pts[o+3]=1;bx0=Math.min(bx0,st.x[i]-rr);bx1=Math.max(bx1,st.x[i]+rr);by0=Math.min(by0,st.y[i]-rr);by1=Math.max(by1,st.y[i]+rr);}boxes.set([bx0,by0,bx1,by1],si*4);minX=Math.min(minX,bx0);maxX=Math.max(maxX,bx1);minY=Math.min(minY,by0);maxY=Math.max(maxY,by1);});
      spk.fill(0);spkR.fill(0);spikes.forEach((sp,k)=>{const p=sp.age/sp.life,up=p<.15?1-Math.pow(1-p/.15,3):p>.45?Math.max(0,1-(p-.45)/.55):1,len=sp.len*(p>.45?up*up*(3-2*up):up),b=curve.at(sp.s),angle=Math.atan2(b.ny,b.nx)+sp.tilt+Math.sin(sp.age*14)*Math.exp(-sp.age*3)*.35,tx=b.x+Math.cos(angle)*len,ty=b.y+Math.sin(angle)*len;spk.set([b.x-b.nx*2,b.y-b.ny*2,tx,ty],k*4);spkR.set([2.6*Math.min(1,up+.2),len>.6?1:0,0,0],k*4);minX=Math.min(minX,tx,b.x);maxX=Math.max(maxX,tx,b.x);minY=Math.min(minY,ty,b.y);maxY=Math.max(maxY,ty,b.y);});
      if(Number.isFinite(minX))liquid.render(pts,boxes,mains.length,{left:minX,top:minY,right:maxX,bottom:maxY},spk,spkR,r,radius);else liquid.clear();
      ctx.clearRect(0,0,canvas.width,canvas.height);ctx.lineCap="round";ctx.lineJoin="round";
      if(list.length&&(holding||mode==="snap")){ctx.strokeStyle="rgba(4,4,5,.9)";for(const st of list){if(!st.hair)continue;ctx.lineWidth=.7*thin;ctx.beginPath();ctx.moveTo(st.x[0],st.y[0]);for(let i=1;i<NP-1;i++)ctx.quadraticCurveTo(st.x[i],st.y[i],(st.x[i]+st.x[i+1])/2,(st.y[i]+st.y[i+1])/2);ctx.lineTo(st.x[NP-1],st.y[NP-1]);ctx.stroke();}if(mode==="hold"){ctx.strokeStyle="rgba(9,9,10,.6)";ctx.lineWidth=.5;for(const [a,b,i,j,kink] of webs){const A=list[a],B=list[b];if(!A||!B)continue;ctx.beginPath();ctx.moveTo(A.x[i],A.y[i]);ctx.lineTo((A.x[i]+B.x[j])/2+kink,(A.y[i]+B.y[j])/2-Math.abs(kink)*.4);ctx.lineTo(B.x[j],B.y[j]);ctx.stroke();}}}
      for(let g=0;g<coat.length;g++){const caught=holding&&list.some(st=>st.gi===g&&Math.hypot(st.ex-gripAt(st.grip).x,st.ey-gripAt(st.grip).y)<6);coat[g]=caught?Math.min(1,coat[g]+dt/2):Math.max(0,coat[g]-dt/.7);}
      const show=present&&D<SENSE&&mode!=="snap";if(show&&touchId===null){document.documentElement.dataset.venomCursor="true";ctx.save();ctx.translate(x-11.5*SCALE,y-SCALE);ctx.scale(SCALE,SCALE);ctx.save();ctx.translate(2.5,4.5);ctx.fillStyle="rgba(0,0,0,.15)";ctx.fill(glove);ctx.fill(cuff);ctx.restore();ctx.fillStyle="#fff";ctx.fill(cuff);ctx.fill(glove);ctx.save();ctx.clip(clip);for(let g=0;g<coat.length;g++){const c=coat[g];if(c<.01)continue;const e=c*c*(3-2*c),[gx,gy]=GRIPS[g],cx=gx+(17-gx)*e*.35,cy=gy+(20-gy)*e*.35,R=2.4+e*7.5;ctx.beginPath();for(let k=0;k<=28;k++){const a=k/28*Math.PI*2,rr=R*(1+.17*Math.sin(4*a+g*1.7+time*2.2)+.08*Math.sin(7*a-time*3.1+g)),px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();const grad=ctx.createRadialGradient(cx-R*.35,cy-R*.4,0,cx,cy,R*1.15);grad.addColorStop(0,"#52545a");grad.addColorStop(.28,"#111214");grad.addColorStop(1,"#020203");ctx.fillStyle=grad;ctx.fill();}ctx.restore();ctx.strokeStyle="#0b0b0b";ctx.lineWidth=1.9;ctx.stroke(cuff);ctx.stroke(glove);ctx.lineWidth=1.1;ctx.stroke(new Path2D("M18.4 12.6V17.2M22.8 13.4V17.6M14 12.2V16.6M15.4 29.2v5.4M18.7 29.2v5.4M22 29.2v5.4"));ctx.restore();}else restore();
      if(holding&&show){ctx.strokeStyle="#030304";for(const st of list){const gp=gripAt(st.grip),on=Math.max(0,Math.min(1,1-Math.hypot(st.ex-gp.x,st.ey-gp.y)/14));if(on<=0)continue;ctx.globalAlpha=on;for(let i=NP-4;i<NP-1;i++){const f=i/(NP-1);ctx.lineWidth=Math.max(.6,st.width*(3-1.9*f)*thin*2)*(st.hair?.45:1);const x0=i===NP-4?st.x[i]:(st.x[i-1]+st.x[i])/2,y0=i===NP-4?st.y[i]:(st.y[i-1]+st.y[i])/2,last=i===NP-2;ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(st.x[i],st.y[i],last?st.x[NP-1]:(st.x[i]+st.x[i+1])/2,last?st.y[NP-1]:(st.y[i]+st.y[i+1])/2);ctx.stroke();}ctx.globalAlpha=1;}}
      canvas.dataset.venomState=mode;
      if(mode!=="idle"||spikes.length||coat.some(v=>v>.01))raf=requestAnimationFrame(draw);else {stop();if(!pointer.matches){canvas?.remove();liquid?.dispose();canvas=null;ctx=null;liquid=null;}}
    }
    const onMove=(e:PointerEvent)=>{if(e.pointerType==="touch" ? e.pointerId!==touchId : e.pointerType!=="mouse"&&e.pointerType!=="pen")return;x=e.clientX;y=e.clientY;present=true;if(perimeter(lastRect,radius).nearest(x,y).dist<SENSE+30)start();};
    // A light touch activates the strands; never preventDefault or capture the
    // pointer, so the browser can cancel it immediately for native scrolling.
    const onDown=(e:PointerEvent)=>{if(e.pointerType!=="touch"||!e.isPrimary||motion.matches||!touch.matches||!card.contains(e.target as Node))return;touchId=e.pointerId;if(!canvas)configure(true);lastRect=card.getBoundingClientRect();onMove(e);};
    const onUp=(e:PointerEvent)=>{if(e.pointerType!=="touch"||e.pointerId!==touchId)return;touchId=null;onLeave();};
    const onLeave=()=>{present=false;snap(mode==="hold"||mode==="grow");start();};
    const onScroll=()=>{if(!canvas||(!present&&mode==="idle"))return;lastRect=card.getBoundingClientRect();if(present&&perimeter(lastRect,radius).nearest(x,y).dist<SENSE+30)start();else if(mode!=="idle"){snap(mode==="hold"||mode==="grow");start();}};
    const onVisibility=()=>{if(document.hidden)stop();};
    const configure=(touchActivation=false)=>{stop();canvas?.remove();liquid?.dispose();liquid=null;canvas=null;ctx=null;if(motion.matches||(!pointer.matches&&!(touchActivation&&touch.matches)))return;const gl=createVenomLiquid();if(!gl)return;liquid=gl;canvas=document.createElement("canvas");ctx=canvas.getContext("2d");if(!ctx){gl.dispose();liquid=null;canvas=null;return;}canvas.dataset.venomEffect="true";canvas.dataset.venomState="idle";canvas.setAttribute("aria-hidden","true");gl.canvas.addEventListener("webglcontextlost", () => { stop(); canvas?.remove(); gl.dispose(); liquid=null; canvas=null; ctx=null; }, { once:true });gl.canvas.dataset.venomLiquid="true";gl.canvas.setAttribute("aria-hidden","true");Object.assign(gl.canvas.style,{position:"fixed",inset:"0",width:"100%",height:"100%",zIndex:"35",pointerEvents:"none"});Object.assign(canvas.style,{position:"fixed",inset:"0",width:"100%",height:"100%",zIndex:"36",pointerEvents:"none"});document.body.append(gl.canvas,canvas);fit();};
    const onCapabilities=()=>{touchId=null;configure();};
    configure();window.addEventListener("pointerdown",onDown,{passive:true});window.addEventListener("pointerup",onUp,{passive:true});window.addEventListener("pointercancel",onUp,{passive:true});window.addEventListener("pointermove",onMove,{passive:true});window.addEventListener("blur",onLeave);window.addEventListener("scroll",onScroll,{passive:true});window.addEventListener("resize",fit);document.addEventListener("visibilitychange",onVisibility);motion.addEventListener("change",onCapabilities);pointer.addEventListener("change",onCapabilities);touch.addEventListener("change",onCapabilities);
    return()=>{stop();canvas?.remove();liquid?.dispose();window.removeEventListener("pointerdown",onDown);window.removeEventListener("pointerup",onUp);window.removeEventListener("pointercancel",onUp);window.removeEventListener("pointermove",onMove);window.removeEventListener("blur",onLeave);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",fit);document.removeEventListener("visibilitychange",onVisibility);motion.removeEventListener("change",onCapabilities);pointer.removeEventListener("change",onCapabilities);touch.removeEventListener("change",onCapabilities);};
  },[]);
  return <span ref={anchor} hidden aria-hidden="true" />;
}
