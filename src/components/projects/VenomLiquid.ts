/** The supplied Originkit tapered-capsule SDF and lacquer lighting, adapted to
 * draw only tendrils over the existing image rather than replacing the card. */
const vertex = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const fragment = `precision highp float;
uniform vec2 uRes; uniform float uDpr; uniform vec4 uPts[84]; uniform vec4 uBoxes[7]; uniform float uCount; uniform vec4 uCard; uniform float uRadius; uniform vec4 uSpk[8]; uniform vec4 uSpkR[8];
vec2 smin(vec2 a,vec2 b,float k){float h=clamp(.5+.5*(b.x-a.x)/k,0.,1.);return vec2(mix(b.x,a.x,h)-k*h*(1.-h),mix(b.y,a.y,h));}
float cone(vec2 p,vec2 a,vec2 b,float ra,float rb,out float r){vec2 pb=b-a;p-=a;float h=dot(pb,pb);float t=clamp(dot(p,pb)/(h+1e-4),0.,1.);r=mix(ra,rb,t);float bb=ra-rb;if(h<=bb*bb+1e-3)return ra>rb?length(p)-ra:length(p-pb)-rb;vec2 q=vec2(dot(p,vec2(pb.y,-pb.x)),dot(p,pb))/h;q.x=abs(q.x);vec2 c=vec2(sqrt(h-bb*bb),bb);float k=c.x*q.y-c.y*q.x;float m=dot(c,q);float n=dot(q,q);if(k<0.)return sqrt(h*n)-ra;if(k>c.x)return sqrt(h*(n+1.-2.*q.y))-rb;return m-ra;}
vec2 field(vec2 p){vec2 all=vec2(1e5,2.);float radius;for(int s=0;s<7;s++){if(float(s)>=uCount)break;vec4 bx=uBoxes[s];vec2 ob=max(max(bx.xy-p,p-bx.zw),0.);if(dot(ob,ob)>400.)continue;vec2 one=vec2(1e5,2.);for(int i=0;i<11;i++){vec4 A=uPts[s*12+i];vec4 B=uPts[s*12+i+1];if(length(p-(A.xy+B.xy)*.5)-.5*length(B.xy-A.xy)-max(A.z,B.z)>one.x)continue;float d=cone(p,A.xy,B.xy,A.z,B.z,radius);if(d<one.x)one=vec2(d,radius+.3);}all=smin(all,one,3.5);}for(int k=0;k<8;k++){if(uSpkR[k].y<.5)continue;float d=cone(p,uSpk[k].xy,uSpk[k].zw,uSpkR[k].x,.35,radius);all=smin(all,vec2(d,radius+1.),3.);}return all;}
float dist(vec2 p){return field(p).x;}
float env(vec3 R){float up=-R.y;float e=.015;e+=smoothstep(.3,.5,up)*smoothstep(.75,.55,up)*smoothstep(.8,.5,abs(R.x))*2.6;e+=smoothstep(.8,.95,up)*.6;e+=smoothstep(-.5,-.7,R.x)*smoothstep(.5,.25,abs(R.y))*1.1;e+=smoothstep(.6,.85,R.x)*smoothstep(.6,.2,abs(R.y))*.5;e+=smoothstep(.25,.7,R.y)*1.25;return e;}
void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;vec2 q=abs(p-(uCard.xy+uCard.zw*.5))-(uCard.zw*.5-vec2(uRadius));float cardDist=length(max(q,0.))+min(max(q.x,q.y),0.)-uRadius;if(cardDist< -1.5)discard;vec2 f=field(p);if(f.x<12. && cardDist<12.) f=smin(f,vec2(cardDist,4.),11.);float d=f.x;float aa=clamp(.5-d*uDpr,0.,1.);if(aa<=0.)discard;float B=max(f.y,.8);float t=clamp(-d,0.,B);float z=sqrt(max(1e-3,t*(2.*B-t)));float slope=min((B-t)/z,6.);float e=.5;vec2 g=vec2(dist(p+vec2(e,0.))-d,dist(p+vec2(0.,e))-d);g=length(g)>1e-6?normalize(g):vec2(0.);vec3 n=normalize(vec3(g*slope,1.));vec3 R=reflect(vec3(0.,0.,-1.),n);float fres=.05+.95*pow(1.-max(n.z,0.),3.);vec3 col=vec3(.00392)+min(env(R)*fres,1.)*vec3(.12);col+=pow(max(dot(R,normalize(vec3(-.35,-.75,.56))),0.),70.)*.16;col+=pow(max(dot(R,normalize(vec3(.55,-.35,.76))),0.),140.)*.07;gl_FragColor=vec4(col*aa,aa);}`;
export function createVenomLiquid() {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const compile = (type: number, source: string) => { const shader = gl.createShader(type); if (!shader) return null; gl.shaderSource(shader, source); gl.compileShader(shader); if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; } return shader; };
  const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment), program = gl.createProgram();
  if (!vs || !fs || !program) { if (vs) gl.deleteShader(vs); if (fs) gl.deleteShader(fs); if (program) gl.deleteProgram(program); return null; }
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program); gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return null; }
  const buffer = gl.createBuffer(); if (!buffer) { gl.deleteProgram(program); return null; }
  gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,"a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const res=gl.getUniformLocation(program,"uRes"),dprUniform=gl.getUniformLocation(program,"uDpr"),points=gl.getUniformLocation(program,"uPts[0]"),boxes=gl.getUniformLocation(program,"uBoxes[0]"),count=gl.getUniformLocation(program,"uCount"), spikes=gl.getUniformLocation(program,"uSpk[0]"), spikesR=gl.getUniformLocation(program,"uSpkR[0]"),card=gl.getUniformLocation(program,"uCard"),radius=gl.getUniformLocation(program,"uRadius");
  let dpr=1;
  return {
    canvas,
    resize(width:number,height:number,scale:number) { dpr=scale;canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);gl.viewport(0,0,canvas.width,canvas.height); },
    clear() { gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT); },
    render(pts:Float32Array,bounds:Float32Array,n:number,extent:{left:number;top:number;right:number;bottom:number}, spikeData:Float32Array, spikeRadii:Float32Array, cardRect:DOMRect, cardRadius:number) {
      this.clear(); if (gl.isContextLost()) return;
      gl.useProgram(program);gl.uniform2f(res,canvas.width,canvas.height);gl.uniform1f(dprUniform,dpr);gl.uniform4fv(points,pts);gl.uniform4fv(boxes,bounds);gl.uniform1f(count,n);gl.uniform4fv(spikes,spikeData);gl.uniform4fv(spikesR,spikeRadii);gl.uniform4f(card,cardRect.left,cardRect.top,cardRect.width,cardRect.height);gl.uniform1f(radius,Math.min(cardRadius,cardRect.width/2,cardRect.height/2));
      const left=Math.max(0,Math.floor((extent.left-24)*dpr)),right=Math.min(canvas.width,Math.ceil((extent.right+24)*dpr));
      const top=Math.max(0,Math.floor((extent.top-24)*dpr)),bottom=Math.min(canvas.height,Math.ceil((extent.bottom+24)*dpr));
      if(right<=left||bottom<=top)return;gl.enable(gl.SCISSOR_TEST);gl.scissor(left,canvas.height-bottom,right-left,bottom-top);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.SCISSOR_TEST);
    },
    dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);canvas.remove();},
  };
}
