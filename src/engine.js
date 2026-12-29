/* ================= renderer: progressive path tracer ================= */
const gc=mkc(8,8),gl=gc.getContext("webgl2",{preserveDrawingBuffer:true,antialias:false,powerPreference:"high-performance"});
const HEAD="#version 300 es\n",VS=HEAD+"void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}";
const PT=document.getElementById("pt").textContent;
/* exact squared distance to every stroke segment and arc, one channel per stroke layer */
const FS_FIELD=HEAD+`precision highp float;precision highp sampler2D;out vec4 O;uniform sampler2D T;uniform int N;uniform vec4 F;uniform vec2 R;
void main(){vec2 p=F.xy+gl_FragCoord.xy/R*F.zw;vec4 D=vec4(9);for(int i=0;i<N;i++){vec4 a=texelFetch(T,ivec2(i,0),0),b=texelFetch(T,ivec2(i,1),0);float d;
 if(b.w<.5){vec2 q=p-a.xy,e=a.zw-a.xy;q-=e*clamp(dot(q,e)/max(dot(e,e),1e-9),0.,1.);d=dot(q,q);}
 else{vec2 q=p-a.xy;float l=length(q);if(dot(q,b.xy)<b.z*l)continue;d=l-a.z;d*=d;}
 int c=int(b.w<.5?a.w*0.+b.x:a.w);if(c==0)D.x=min(D.x,d);else if(c==1)D.y=min(D.y,d);else if(c==2)D.z=min(D.z,d);else D.w=min(D.w,d);}O=D;}`;
const FS_BLUR=HEAD+`precision highp float;precision highp sampler2D;out vec4 O;uniform sampler2D T;uniform vec2 S,D;uniform int M;
void main(){vec2 uv=gl_FragCoord.xy/S;vec2 ts=vec2(textureSize(T,0));vec3 c=vec3(0);if(M==0){for(int j=0;j<6;j++)for(int i=0;i<6;i++){vec2 q=(gl_FragCoord.xy-.5+(vec2(i,j)+.5)/6.)/S;c+=min(texelFetch(T,ivec2(clamp(q,0.,.9999)*ts),0).rgb,vec3(6));}O=vec4(c/36.,1);return;}
 float w=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/50.);c+=k*texelFetch(T,ivec2(clamp(gl_FragCoord.xy+D*float(i),vec2(0),S-1.)),0).rgb;w+=k;}O=vec4(c/w,1);}`;
/* display: optical glow, neutral filmic tone curve, sRGB, dither */
const FS_OUT=HEAD+`precision highp float;precision highp sampler2D;out vec4 O;uniform sampler2D A,B1,B2;uniform vec2 uRes,uOff;uniform float uEx,uBl;
vec3 cu(sampler2D T,vec2 uv){vec2 ts=vec2(textureSize(T,0));vec2 p=uv*ts-.5,i=floor(p),f=p-i;f=f*f*(3.-2.*f);ivec2 k=ivec2(i),m=ivec2(ts)-1;
 #define X(a,b) texelFetch(T,clamp(k+ivec2(a,b),ivec2(0),m),0).rgb
 return mix(mix(X(0,0),X(1,0),f.x),mix(X(0,1),X(1,1),f.x),f.y);}
vec3 neutral(vec3 c){float s=.8-.04,d=.15,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float e=1.-s,n=1.-e*e/(p+e-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 px=gl_FragCoord.xy+uOff,uv=px/uRes;vec3 c=texelFetch(A,ivec2(gl_FragCoord.xy),0).rgb;
 c=mix(c,cu(B1,uv)*.6+cu(B2,uv)*.4,uBl);c=neutral(c*uEx);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(h(px)+h(px+71.7)-1.)/255.;O=vec4(c,1);}`;
const FMT={};
function initGL(){
 if(!gl.getExtension("EXT_color_buffer_float"))throw Error("This device can't do high-precision rendering.");
 FMT.lin=!!gl.getExtension("OES_texture_float_linear");FMT.par=gl.getExtension("KHR_parallel_shader_compile");
 FMT.f=FMT.lin?gl.RGBA32F:gl.RGBA16F;
}
const progs={};
function link(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o)}gl.linkProgram(p);return{p,u:{}}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const chan=new MessageChannel(),waits=[];chan.port1.onmessage=()=>waits.shift()?.();
const tick=()=>new Promise(r=>{waits.push(r);chan.port2.postMessage(0)});
async function getProg(k,v,f){
 let o=progs[k];if(!o){o=progs[k]=link(v,f);gl.flush()}
 if(!o.ok){while(FMT.par&&!gl.getProgramParameter(o.p,FMT.par.COMPLETION_STATUS_KHR)&&!gl.isContextLost())await sleep(20);
  if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){const e=gl.getAttachedShaders(o.p).map(s=>gl.getShaderInfoLog(s)).join("\n")+gl.getProgramInfoLog(o.p);throw Error("Shader: "+e)}o.ok=true}
 return o}
const loc=(o,n)=>n in o.u?o.u[n]:(o.u[n]=gl.getUniformLocation(o.p,n));
const ptProg=(sc,glass)=>getProg("pt"+sc,VS,HEAD+`#define SC ${sc}\n#define MAXB ${sc===4?6:11}\n`+PT);
function tex(w,h,ifmt,data,filter,type=gl.FLOAT){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);
 for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
 if(data instanceof HTMLCanvasElement){gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
 else gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,gl.RGBA,type,data);return t}
function target(w,h,ifmt=gl.RGBA32F){const t=tex(w,h,ifmt,null,gl.NEAREST),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
const drop=o=>{if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)}};
const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)};
const geoTex=rows=>{const w=Math.max(1,rows[0].length),d=new Float32Array(w*rows.length*4);rows.forEach((r,j)=>r.forEach((v,i)=>d.set(v,(j*w+i)*4)));return tex(w,rows.length,gl.RGBA32F,d,gl.NEAREST)};
/* wait for the GPU without freezing the page */
async function gpu(){const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(;;){const r=gl.clientWaitSync(s,0,0);if(r===gl.ALREADY_SIGNALED||r===gl.CONDITION_SATISFIED||r===gl.WAIT_FAILED||gl.isContextLost())break;await tick()}gl.deleteSync(s)}

/* one batch of samples into a tile */
function sample(P,sc,W,H,x,y,dst,src,n0,spp){
 gl.useProgram(P.p);const U=sc.u;
 for(const k in U){const v=U[k],l=loc(P,k);if(!l)continue;if(typeof v==="number")sc.ints.has(k)?gl.uniform1i(l,v):gl.uniform1f(l,v);else gl["uniform"+v.length+"fv"](l,v)}
 const B=sc.boxes;gl.uniform3fv(loc(P,"uBC[0]"),B.flatMap(b=>b.c));gl.uniform3fv(loc(P,"uBL[0]"),B.flatMap(b=>b.l));gl.uniform3fv(loc(P,"uBU[0]"),B.flatMap(b=>b.u));gl.uniform3fv(loc(P,"uBV[0]"),B.flatMap(b=>b.v));gl.uniform1fv(loc(P,"uBA[0]"),B.map(b=>b.a));
 ["uPrev","uRamp","uGeo","uField","uColT","uImg"].forEach((n,i)=>{const l=loc(P,n);if(l)gl.uniform1i(l,i);bind(i,i?sc.tex[n]||BLANK():src.t)});
 gl.uniform2f(loc(P,"uRes"),W,H);gl.uniform2f(loc(P,"uOff"),x,y);gl.uniform1i(loc(P,"uN0"),n0);gl.uniform1i(loc(P,"uSpp"),spp);
 gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.w,dst.h);gl.drawArrays(gl.TRIANGLES,0,3);
}
let _blank;const BLANK=()=>_blank||(_blank=tex(1,1,gl.RGBA32F,new Float32Array(4),gl.NEAREST));
async function bloomOf(acc){
 const P=await getProg("blur",VS,FS_BLUR),out=[];let src=acc,h=180;
 for(const k of[1,.25]){const hh=Math.max(8,Math.round(h*k)),ww=Math.max(8,Math.round(hh*acc.w/acc.h)),a=target(ww,hh,gl.RGBA16F),b=target(ww,hh,gl.RGBA16F);
  gl.useProgram(P.p);gl.uniform1i(loc(P,"T"),0);gl.uniform2f(loc(P,"S"),ww,hh);gl.viewport(0,0,ww,hh);
  [[0,src,a,0,0],[1,a,b,1,0],[1,b,a,0,1]].forEach(([m,s,d,dx,dy])=>{bind(0,s.t);gl.uniform1i(loc(P,"M"),m);gl.uniform2f(loc(P,"D"),dx,dy);gl.bindFramebuffer(gl.FRAMEBUFFER,d.f);gl.drawArrays(gl.TRIANGLES,0,3)});
  drop(b);out.push(a)}
 return out}
async function show(acc,bloom,sc,W,H,x,y,ctx){
 const P=await getProg("out",VS,FS_OUT);gc.width=acc.w;gc.height=acc.h;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,acc.w,acc.h);gl.useProgram(P.p);
 bind(0,acc.t);bind(1,bloom[0].t);bind(2,bloom[1].t);gl.uniform1i(loc(P,"A"),0);gl.uniform1i(loc(P,"B1"),1);gl.uniform1i(loc(P,"B2"),2);
 gl.uniform2f(loc(P,"uRes"),W,H);gl.uniform2f(loc(P,"uOff"),x,y);gl.uniform1f(loc(P,"uEx"),sc.ex);gl.uniform1f(loc(P,"uBl"),sc.bloom);
 gl.drawArrays(gl.TRIANGLES,0,3);ctx.drawImage(gc,x,H-y-acc.h);
}
/* full image in tiles, any size */
async function renderStill(sc,W,H,spp,out,onProg,alive=()=>true){
 const P=await ptProg(sc.sc);out.width=W;out.height=H;const ctx=out.getContext("2d");
 const pw=W>=H?480:Math.round(480*W/H),ph=Math.round(pw*H/W),small=W<=520;
 let A,B,bloom=null;
 if(!small){A=target(pw,ph);B=target(pw,ph);for(let n=0;n<32;n+=4){sample(P,sc,pw,ph,0,0,B,A,n,4);[A,B]=[B,A];await gpu()}bloom=await bloomOf(A);drop(A);drop(B)}
 const T=small?Math.max(W,H):512,tiles=[];for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T)tiles.push([x,y,Math.min(T,W-x),Math.min(T,H-y)]);
 let k=1,done=0;
 for(const[x,y,w,h]of tiles){A=target(w,h);B=target(w,h);
  for(let n=0;n<spp;){const c=Math.min(k,spp-n),t=performance.now();sample(P,sc,W,H,x,y,B,A,n,c);[A,B]=[B,A];await gpu();n+=c;
   const dt=performance.now()-t;if(dt<45)k=Math.min(32,k*2);else if(dt>140)k=Math.max(1,k>>1);
   if(!alive()||gl.isContextLost()){drop(A);drop(B);bloom&&bloom.forEach(drop);return false}
   onProg&&onProg((done+n/spp)/tiles.length)}
  const bl=bloom||await bloomOf(A);await show(A,bl,sc,W,H,x,y,ctx);if(!bloom)bl.forEach(drop);drop(A);drop(B);done++}
 bloom&&bloom.forEach(drop);return true}
