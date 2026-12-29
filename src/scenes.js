/* ================= colour ================= */
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,HL=h=>hex(h).map(lin);
const oklab=c=>{const l=Math.cbrt(.4122214708*c[0]+.5363325363*c[1]+.0514459929*c[2]),m=Math.cbrt(.2119034982*c[0]+.6806995451*c[1]+.1073969566*c[2]),s=Math.cbrt(.0883024619*c[0]+.2817188376*c[1]+.6299787005*c[2]);
 return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const unlab=c=>{const l=(c[0]+.3963377774*c[1]+.2158037573*c[2])**3,m=(c[0]-.1055613458*c[1]-.0638541728*c[2])**3,s=(c[0]-.0894841775*c[1]-1.291485548*c[2])**3;
 return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>Math.max(0,v))};
const mixL=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),mul=(a,k)=>a.map(v=>v*k);
function rampAt(st,t){const x=clamp(t,0,1)*(st.length-1),i=Math.min(st.length-2,x|0);let f=x-i;f=f*f*(3-2*f)*.5+f*.5;return unlab(mixL(oklab(HL(st[i])),oklab(HL(st[i+1])),f))}
const PALS={
 "Daybreak":{bg:["#a9d8ff","#dff1ff"],r:["#19d3f5","#0a7cf0","#1420dc","#b45ad8","#ffcf9e","#fff3e4"]},
 "Midnight":{dark:1,bg:["#01030c","#071a4a"],r:["#0a1e6e","#1d4fe0","#4f9bff","#bfe3ff"]},
 "Graphite":{dark:1,bg:["#030304","#15161b"],r:["#1b1c22","#4a4d59","#9a9eae","#e9ebf4"]},
 "Lagoon":{dark:1,bg:["#010a0e","#04303a"],r:["#04414e","#0b8f9c","#4fe0cf","#e2fff2"]},
 "Dusk":{dark:1,bg:["#07051a","#23164d"],r:["#2a1a78","#6a45d8","#e070c8","#ffc49a"]},
 "Coral":{bg:["#ffc9ad","#ffe9dc"],r:["#e5233c","#ff5a30","#ff9a4a","#ffd9a8","#ff8fb0"]},
 "Ember":{dark:1,bg:["#080302","#2a0d06"],r:["#5a1206","#e2401a","#ff9a3c","#ffe6b8"]},
 "Orchard":{bg:["#cfe9c4","#f3f8e4"],r:["#0f8a5a","#4fc46a","#c6e86a","#fff0a0"]},
 "Porcelain":{bg:["#cdd6e6","#f4f6fb"],r:["#8fa6cf","#c4d2ec","#f2f5fc","#ffffff"]}
};
const DEFPAL={caps:"Daybreak",tube:"Lagoon",silk:"Dusk",fan:"Midnight",orbs:"Ember",flute:"Coral"};
const LOOKS={caps:"Glass capsules",tube:"Liquid tubes",silk:"Folded silk",fan:"Fan blades",orbs:"Glass lenses",flute:"Ribbed glass"};
const MATN=["satin","glass","metal"];

/* ================= geometry ================= */
const nrm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* rounded polyline -> exact segments and arcs */
function prims(P,rad,ch,A,B){let cur=[P[0][0],P[0][1]];
 for(let i=1;i<P.length;i++){const p=P[i];
  if(i<P.length-1){const q=P[i+1],a=P[i-1],l1=Math.hypot(p[0]-a[0],p[1]-a[1]),l2=Math.hypot(q[0]-p[0],q[1]-p[1]),d1=[(p[0]-a[0])/l1,(p[1]-a[1])/l1],d2=[(q[0]-p[0])/l2,(q[1]-p[1])/l2];
   const cr=d1[0]*d2[1]-d1[1]*d2[0],tau=Math.atan2(Math.abs(cr),d1[0]*d2[0]+d1[1]*d2[1]);
   if(tau>.02&&tau<3.1){let r=p[2]?rad*.14:rad;const tl=Math.min(r*Math.tan(tau/2),l1*(i===1?.98:.5),l2*(i===P.length-2?.98:.5));r=tl/Math.tan(tau/2);
    const s=Math.sign(cr),e=[p[0]-d1[0]*tl,p[1]-d1[1]*tl],c=[e[0]-d1[1]*s*r,e[1]+d1[0]*s*r],m=nrm([p[0]-c[0],p[1]-c[1]]);
    A.push([cur[0],cur[1],e[0],e[1]]);B.push([ch,0,0,0]);A.push([c[0],c[1],r,ch]);B.push([m[0],m[1],Math.cos(tau/2),1]);cur=[p[0]+d2[0]*tl,p[1]+d2[1]*tl];continue}}
  A.push([cur[0],cur[1],p[0],p[1]]);B.push([ch,0,0,0]);cur=[p[0],p[1]]}}
function wordPrims(text,asp,A,B){
 const chars=[...text.toUpperCase()].filter(c=>c===" "||G[c]),wt=1.38,gap=1.15+wt,wOf=c=>c===" "?1.6:G[c].w;if(!chars.some(c=>c!==" "))return wordPrims("WIN",asp,A,B);
 const tot=chars.reduce((a,c)=>a+wOf(c),0)+gap*(chars.length-1)+wt,u=Math.min(asp*.8/tot,.56/(6+wt));let x=-(tot-wt)*u/2;
 for(const c of chars){if(c!==" ")G[c].p.forEach((p,i)=>prims(p.map(q=>[x+q[0]*u,(3-q[1])*u,q[2]]),1.7*u,i%4,A,B));x+=(wOf(c)+gap)*u}
 return wt*u/2}
function pathPrims(R,asp,det,A,B){
 const u=.2/det**.7,nx=Math.ceil(asp/u)+4,ny=Math.ceil(1/u)+4,used=new Set(),K=(x,y)=>x+","+y;let ch=0;
 for(let k=0;k<nx*ny*2&&used.size<nx*ny*.86;k++){let x=R()*nx|0,y=R()*ny|0;if(used.has(K(x,y)))continue;const pts=[[x,y]];used.add(K(x,y));let d=R()*4|0;
  for(let s=0;s<16;s++){if(R()<.3)d=(d+(R()<.5?1:3))%4;let ok=false;for(let t=0;t<4;t++){const X=x+[1,0,-1,0][d],Y=y+[0,1,0,-1][d];if(X>=0&&Y>=0&&X<=nx&&Y<=ny&&!used.has(K(X,Y))){x=X;y=Y;used.add(K(x,y));pts.push([x,y]);ok=true;break}d=(d+1)%4}if(!ok)break}
  if(pts.length<3)continue;
  const Q=pts.filter((p,i)=>!i||i===pts.length-1||(pts[i-1][0]-p[0])*(pts[i+1][1]-p[1])!==(pts[i-1][1]-p[1])*(pts[i+1][0]-p[0]));
  prims(Q.map(p=>[(p[0]-nx/2)*u,(p[1]-ny/2)*u,false]),u*.5,ch++%4,A,B)}
 return u*.36}
async function fieldTex(A,B,box){
 const W=1536,H=Math.max(64,Math.round(W*box[3]/box[2])),k=H>2048?2048/H:1,w=Math.round(W*k),h=Math.round(H*k),P=await getProg("field",VS,FS_FIELD),g=geoTex([A,B]),t=tex(w,h,FMT.f,null,gl.LINEAR),f=gl.createFramebuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.useProgram(P.p);bind(0,g);
 gl.uniform1i(loc(P,"T"),0);gl.uniform1i(loc(P,"N"),A.length);gl.uniform4f(loc(P,"F"),...box);gl.uniform2f(loc(P,"R"),w,h);gl.viewport(0,0,w,h);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.deleteFramebuffer(f);gl.deleteTexture(g);return t}
function capsules(o,asp,R){
 let cols=[];const n0=Math.round(clamp((asp<1?5:9)*o.detail,3,26));
 if(o.mode==="text"){let L=0;for(const ch of(o.text.trim()||"win").toLowerCase()){if(ch===" "){cols.push({r:"",v:0});continue}const g=BIG[ch];if(g){for(const r of g.split("|"))cols.push({r,v:L%2});L++}}
  if(!cols.length)cols=[{r:"0-10",v:0}];const want=Math.max(asp<1?5:7,Math.round(asp*5.2));for(let k=0;cols.length<want;k++)k%2?cols.push({r:"",v:0}):cols.unshift({r:"",v:0})}
 else{const P=["0-10","0-6.6","0-4.6,4.9-10","0-3.7,3.95-10","3.6-10","0-2.2,2.5-10","0-10","0-7.6,7.9-10"];for(let c=0;c<n0;c++)cols.push({r:P[R()*P.length|0],v:R()*2|0})}
 const n=cols.length,w=asp/n,r=w*.482,bh=Math.min(.68,w*(o.mode==="text"?4.9:5.6)),g=w*.018,A=[],B=[];
 /* y runs downward in the letter table */
 const put=(c,a,b,kind,v)=>{a+=g;b-=g;if(b-a<2*r*.9){const m=(a+b)/2;a=m-r*.9;b=m+r*.9}const rr=Math.min(r,(b-a)/2),long=b-a>w*2.4;
  const rm=kind===1?(long?(v?[.98,.04]:[.92,-.04]):v?[.86,.3]:[.3,.86]):[.02+R()*.1,.2*R()];
  A.push([(c-n/2+.5)*w,.5-b+rr,.5-a-rr,rr]);B.push([rm[0],rm[1],kind,0])};
 const top=.5-bh/2,bot=.5+bh/2;
 for(let c=-3;c<n+3;c++){const col=cols[c]||{r:"",v:0},on=col.r?col.r.split(",").map(s=>s.split("-").map(v=>top+v/10*bh)):[];
  on.forEach(([a,b])=>put(c,a,b,1,col.v));let y=top;for(const[a,b]of[...on,[bot,bot]]){if(a-y>w*.35)put(c,y,a,0);y=Math.max(y,b)}
  for(const d of[-1,1]){let e=d<0?top:bot,k=0;while(k<4&&(d<0?e>-.25:e<1.25)){const l=w*(k?1.5+R()*2.5:2+R()*1.6);o.mode!=="text"&&R()<.4?put(c,d<0?e-l:e,d<0?e:e+l,1,R()*2|0):put(c,d<0?e-l:e,d<0?e:e+l,0);e+=d*l;k++}}}
 return[A,B]}

/* ================= picture -> 3D shapes ================= */
function inflate(m){ /* solves a membrane equation so the outline puffs up like a balloon */
 const N=192,c=mkc(N,N),x=c.getContext("2d",{willReadFrequently:true});const k=N*.8/Math.max(m.width,m.height);x.imageSmoothingQuality="high";x.filter="blur(1.5px)";x.drawImage(m,(N-m.width*k)/2,(N-m.height*k)/2,m.width*k,m.height*k);
 const a=x.getImageData(0,0,N,N).data,M=new Float32Array(N*N),u=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)M[(N-1-j)*N+i]=a[(j*N+i)*4+3]/255;
 const S=Float32Array.from(M,v=>{const s=clamp((v-.3)/.4,0,1);return s*s*(3-2*s)});
 for(let it=0;it<420;it++)for(let c2=0;c2<2;c2++)for(let j=1;j<N-1;j++)for(let i=1+((j+c2)&1);i<N-1;i+=2){const p=j*N+i,q=(u[p-1]+u[p+1]+u[p-N]+u[p+N]+S[p])/(4+(1-S[p])*.6);u[p]+=1.9*(q-u[p])}
 let mx=0,lv=0,nl=0;for(let p=0;p<N*N;p++){mx=Math.max(mx,u[p]);if(M[p]>.42&&M[p]<.58){lv+=u[p];nl++}}lv=nl?Math.min(lv/nl,mx*.12):mx*.04;
 /* outside, keep falling away so rays can find the edge */
 const out=new Uint8Array(N*N);for(let p=0;p<N*N;p++)out[p]=u[p]>lv?1:0;const D=edt(out,N,N),w=new Float32Array(N*N);
 for(let p=0;p<N*N;p++)w[p]=(u[p]-lv)/(mx-lv)-Math.max(0,Math.sqrt(D[p])-2)/N*7;
 let q=w;for(let s=0;s<3;s++){const b=q.slice();for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const p=j*N+i;b[p]=(4*q[p]+2*(q[p-1]+q[p+1]+q[p-N]+q[p+N])+q[p-N-1]+q[p-N+1]+q[p+N-1]+q[p+N+1])/16}q=b}
 return q}
function buildArt(img,an){
 const N=192,T=768,L=an.motifs.slice(0,4),K=L.length;an.art=null;
 const c=mkc(512,320),x=c.getContext("2d");x.filter="blur(16px) saturate(1.25)";x.drawImage(img,-30,-30,572,380);an.soft=c;
 if(!K)return;
 const F=new Float32Array(N*N*16),col=mkc(T*2,T*2),y=col.getContext("2d");
 L.forEach((m,t)=>{const w=inflate(m),ox=t%2*N,oy=(t>>1)*N;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=j*N+i,I=Math.min(N-1,i+1),J=Math.min(N-1,j+1),i0=Math.max(0,i-1),j0=Math.max(0,j-1);
   F.set([w[p],(w[j*N+I]-w[j*N+i0])/(I-i0)*N,(w[J*N+i]-w[j0*N+i])/(J-j0)*N,1],((oy+j)*2*N+ox+i)*4)}
  const k=T*.8/Math.max(m.width,m.height),bw=m.width*k,bh=m.height*k,X=t%2*T,Y=(1-(t>>1))*T,dx=X+(T-bw)/2,dy=Y+(T-bh)/2,sx=img.width/an.aw,sy=img.height/an.ah,[bx,by,cw,ch]=m.box;
  /* colour comes only from inside the shape, spread outward so edges stay clean */
  const s=mkc(Math.ceil(bw),Math.ceil(bh)),z=s.getContext("2d");z.drawImage(img,bx*sx,by*sy,cw*sx,ch*sy,0,0,bw,bh);z.globalCompositeOperation="destination-in";z.imageSmoothingQuality="high";const in2=mkc(s.width,s.height),zz=in2.getContext("2d");zz.filter="blur(3px)";zz.drawImage(m,4,4,s.width-8,s.height-8);z.drawImage(in2,0,0);
  y.save();y.beginPath();y.rect(X,Y,T,T);y.clip();for(const b of[60,26,12,6]){y.filter=`blur(${b}px)`;for(let r=0;r<4;r++)y.drawImage(s,dx,dy)}y.filter="blur(4px) saturate(1.2)";y.drawImage(s,dx,dy);y.restore()});
 an.art={F,N,col,K}}
const quat=(rz,tx,ty)=>{const q=(a,s)=>[a[0]*Math.sin(s/2),a[1]*Math.sin(s/2),a[2]*Math.sin(s/2),Math.cos(s/2)],m=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];return m(m(q([1,0,0],tx),q([0,1,0],ty)),q([0,0,1],rz))};
function arrange(kind,asp,det,R,K){
 const out=[],diag=Math.hypot(asp,1)/2,add=(x,y,z,s,rz,i,tx=0,ty=0)=>{if(Math.abs(x)<asp/2+s*.7&&Math.abs(y)<.5+s*.7&&out.length<170)out.push([x,y,z,s/.8,rz,((i%K)+K)%K,tx,ty])};
 if(kind==="hero"){const s=Math.min(.7,asp*.66);add(0,.01,.05,s,0,0,-.12,.2);const n=Math.round(7*det);for(let i=0;i<n;i++){const a=i/n*6.283+R()*.5,r=.5+R()*.25;add(Math.cos(a)*r*Math.max(1,asp*.75),Math.sin(a)*r*.72,-.35-R()*.35,.1+R()*.12,R()*6,i+1,R()-.5,R()-.5)}}
 else if(kind==="float"){const P=[];for(const[n,s,z]of[[4,.36,.32],[9,.23,0],[18,.13,-.5]]){let c=0;for(let t=0;t<800&&c<n*det;t++){const q=s*(.8+R()*.45),x=(R()-.5)*(asp+.2),y=(R()-.5)*1.15;if(P.some(p=>Math.hypot(p[0]-x,p[1]-y)<(p[2]+q)*.56))continue;P.push([x,y,q]);add(x,y,z+(R()-.5)*.12,q,(R()-.5)*1.4,c++,(R()-.5)*.9,(R()-.5)*.9)}}}
 else if(kind==="honey"){const d=.29/det,h=d*.87;for(let j=-9;j<=9;j++)for(let i=-16;i<=16;i++)add((i+(j&1)*.5)*d,j*h,0,d*.9,0,i+2*j+40)}
 else if(kind==="spiral"){const c=.088/det**.5;for(let n=1;n<170;n++){const a=n*2.39996,r=c*Math.sqrt(n);add(Math.cos(a)*r,Math.sin(a)*r,-.12+r*.28,c*(.75+.95*Math.min(1,r/diag)),a+1.57,n,.35*Math.sin(a),-.35*Math.cos(a))}}
 else if(kind==="mandala"){const st=.235/det**.6;for(let j=5;j>0;j--){const n=6*j;for(let i=0;i<n;i++){const a=i/n*6.283+(j&1)*3.1416/n+1.5708;add(Math.cos(a)*st*j,Math.sin(a)*st*j,-.03*j,st*(j&1?.86:.62),a-1.5708,j)}}add(0,0,.05,st*1.25,0,0)}
 else if(kind==="waves"){const g=.25/det,an=-.22+(R()-.5)*.3,c=Math.cos(an),s=Math.sin(an),ph=R()*6;for(let j=-6;j<=6;j++)for(let i=-12;i<=12;i++){const t=i*g*.92,w=t*3+j*.6+ph,v=j*g+.06*Math.sin(w);add(c*t-s*v,s*t+c*v,.13*Math.sin(w),g*(.74+.2*Math.sin(w)),an+.18*Math.cos(w),j+20,0,-.7*Math.cos(w))}}
 else if(kind==="cascade"){const n=Math.round(8*det);for(let i=0;i<n;i++){const t=i/(n-1);add(asp*(-.42+.78*t),.3-.5*t+.07*Math.sin(t*6),-.5+.85*t,.2+.34*t*t,(t-.6)*1.1,i,.3-.5*t,.5-.7*t)}}
 else{const n=Math.round(12*det);for(let j=0;j<6;j++)for(let i=0;i<n;i++){const a=(i+(j&1)*.5)/n*6.283,r=.16+j*.1+j*j*.024;add(Math.cos(a)*r,Math.sin(a)*r,-.16+j*.07,.06+r*.24,a-1.57,j,.5*Math.sin(a),-.5*Math.cos(a))}}
 return out}
const COMPS={hero:"Hero",float:"Floating depth",cascade:"Cascade",honey:"Honeycomb",spiral:"Golden spiral",mandala:"Rings",waves:"Wave field",burst:"Burst",flute:"Ribbed glass",silk:"Folded silk",caps:"Glass capsules",orbs:"Glass lenses",fan:"Fan blades"};
const priors=an=>{const c=an.clarity>.45&&an.art,k=an.motifs.length,o=c?1:0;return{hero:(k===1?1:.7)*o,float:.86*o,cascade:.72*o,honey:(k>2?.85:.62)*o,spiral:(.5+.35*an.round)*o,mandala:(.5+.3*an.round)*o,waves:(.6+.2*an.coherence)*o,burst:.6*o,
 flute:c?.55:.95,silk:.45+.45*an.coherence+(c?0:.15),caps:c?.4:.6,orbs:c?.45:.65,fan:.35+.5*an.coherence}};
function imagePal(an){ /* picture colours as a clean light-to-dark ramp */
 const L=h=>oklab(HL(h))[0],s=[an.pal[0],an.pal[1],an.pal[2],an.pal[4],an.pal[3]].sort((a,b)=>L(a)-L(b)),H=c=>"#"+c.map(v=>Math.round(clamp(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055,0,1)*255).toString(16).padStart(2,"0")).join("");
 const vib=h=>{const o=oklab(HL(h));return H(unlab([o[0],o[1]*1.2,o[2]*1.2]))},b=an.border.map(lin),lb=oklab(b)[0],dark=lb<.62;
 return{dark,bg:dark?[H(mul(b,.3)),H(mixL(b,HL(s[1]),.35))]:[H(mixL(b,HL(s[3]),.25)),H(mixL(b,[1,1,1],.35))],r:[s[1],s[2],s[3],s[4]].map(vib)}}

/* ================= scene set-up ================= */
function lights(pal,ang,dark,st){
 const mk=(l,w,h,c)=>{l=nrm(l);const a=Math.cos(ang),b=Math.sin(ang);l=[a*l[0]-b*l[1],b*l[0]+a*l[1],l[2]];const u=nrm(crs([0,0,1],l)),v=crs(l,u);return{l,u:mul(u,1/w),v:mul(v,1/h),a:4*w*h,c}};
 const t=k=>mixL([1,1,1],rampAt(pal.r,k),.45),K=st.key;
 if(st.ribs)return[mk([-.75,.1,.62],2.2,.3,mul([1,1,1],K)),mk([.95,.1,.4],2.2,.14,mul(t(.8),K)),mk([.1,.9,.5],1,.4,mul([1,1,1],K*.4))];
 return[mk([-.5,.72,.62],.7,.48,mul(dark?t(.85):[1,1,1],K)),mk([.93,.12,.42],1.1,.2,mul(t(.65),K*(dark?1.5:.8))),mk([.1,-.95,.4],1.2,.18,mul(t(.35),K*(dark?1.1:.5)))]}
let SC=null;
function freeScene(s){if(s)Object.values(s.tex).forEach(t=>t&&gl.deleteTexture(t))}
async function buildScene(o){
 const asp=o.asp,R=rng(o.seed*7919+13),pal=o.pal,dark=!!pal.dark,k=o.look,T={},ph=R()*6.28;
 const rd=new Float32Array(1024);for(let i=0;i<256;i++)rd.set([...rampAt(pal.r,i/255),1],i*4);T.uRamp=tex(256,1,gl.RGBA16F,rd,gl.LINEAR);
 const u={uSeed:1+o.seed%100000,uAsp:asp,uPhase:ph,uZb:.2,uBe:dark?.7:.22,uGl:dark?.35:.12,uBg0:HL(pal.bg[0]),uBg1:HL(pal.bg[1]),uG0:rampAt(pal.r,.45),uG1:rampAt(pal.r,.1),uE0:mul(HL(pal.bg[0]),dark?.6:.7),uE1:dark?mul(HL(pal.bg[1]),.8):mixL([.42,.44,.5],HL(pal.bg[1]),.3),
  uMat:0,uNI:0,uKind:0,uRough:.2,uIor:1.45,uDisp:0,uDens:.4,uGlow:0,uP:[0,0,0,0],uQ:[0,0,0,0],uF:[0,0,1,1],uAp:0,uCD:2.6};
 const st={key:dark?5:4.2};let yaw=0,pit=0,sc=0,ex=1,bloom=.05,mat=o.mat;
 if(k==="caps"){sc=0;mat=1;const[A,B]=capsules(o,asp,R);T.uGeo=geoTex([A,B]);const r=asp/12;Object.assign(u,{uNI:A.length,uZb:A[0][3]*1.5,uRough:.0,uIor:1.45,uDens:A[0][3]*(dark?2.1:1.75),uGlow:dark?.75:.42,uBe:dark?.5:.86,uGl:dark?.5:.05});
  if(!dark){u.uBg0=mixL(u.uBg0,[1,1,1],.15);u.uBg1=mixL(u.uBg1,[1,1,1],.35)}st.key=dark?6:5;if(!dark){u.uE0=mixL(rampAt(pal.r,.2),[.5,.6,.9],.3);u.uE1=[.85,.88,.95]}bloom=.06}
 else if(k==="tube"){sc=1;if(mat<0)mat=o.mode==="text"?1:dark?2:0;const A=[],B=[],m=.18;const r=o.mode==="text"?wordPrims(o.text,asp,A,B):pathPrims(R,asp,o.detail,A,B);
  u.uF=[-asp/2-m,-.5-m,asp+2*m,1+2*m];T.uField=await fieldTex(A,B,u.uF);u.uP=[r,o.mode==="text"?.8:.5,0,0];u.uQ=o.mode==="text"?[.66,.5,.3,0]:[.5,.95,.45,0];Object.assign(u,{uZb:r*(mat===1?2:1.06),uDens:r*(dark?2.2:3),uRough:mat===1?0:mat===2?.26:.16,uIor:1.42,uDisp:.05,uGlow:mat===1&&dark?1.5:.3,uGl:o.mode==="text"?.12:dark?.7:.15});if(dark&&o.mode==="text")st.key=8;if(o.mode==="text"){yaw=-.12;pit=.1}bloom=.07}
 else if(k==="silk"||k==="fan"){sc=2;if(mat<0)mat=dark?2:0;const f=k==="fan";u.uKind=f?1:0;const sp=(f?.105:.3)/o.detail;u.uP=[sp,f?.5:.36,f?.011:.008,o.ang??((R()-.5)*1.1-.5)];u.uQ=f?[asp*(R()<.5?.62:.5),-.62,.16+R()*.2,0]:[.1+R()*.07,.03+R()*.02,0,0];
  if(f){u.uP[2]=sp*.05}Object.assign(u,{uZb:sp*u.uP[1]*2.2+.02,uRough:mat===2?.42:mat===1?.05:.3,uDens:.05,uGlow:.1,uIor:1.3});st.key=dark?6.5:4.4;bloom=.08;ex=dark?1.3:1.08}
 else if(k==="orbs"){sc=3;if(mat<0)mat=1;const n=Math.round(5*o.detail),A=[],B=[];for(let i=0,t=0;i<n&&t<400;t++){const r=(.2+R()*.26)/o.detail**.4,x=(R()-.5)*asp*1.05,y=(R()-.5)*1.05;if(A.some(a=>Math.hypot(a[0]-x,a[1]-y)<(a[3]+r)*.62))continue;const fl=.3+R()*.35;A.push([x,y,-.55+i*.3*(5/n),r]);B.push([r*fl,.4+R()*.5,.35,0]);i++}
  T.uGeo=geoTex([A,B]);Object.assign(u,{uNI:A.length,uZb:.95,uDens:.75,uIor:1.4,uDisp:.05,uRough:mat===1?0:.25,uGlow:dark?.22:.1,uGl:dark?1.1:.25,uAp:.012});st.key=dark?6:4;bloom=.09}
 else if(k==="flute"){sc=4;mat=1;const w=(o.mode==="text"?.05:asp<1?.075:.088)/o.detail,c=mkc(512,320),x=c.getContext("2d");
  if(o.an){x.drawImage(o.an.soft,0,0)}
  else{const css=t=>{const c=rampAt(pal.r,t).map(v=>Math.round(clamp(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055,0,1)*255));return`rgb(${c})`};x.fillStyle=pal.bg[0];x.fillRect(0,0,512,320);x.filter="blur(34px)";for(let i=0;i<9;i++){x.fillStyle=css((i*.37+R()*.2)%1);x.beginPath();x.ellipse(R()*512,R()*320,60+R()*90,40+R()*70,R()*3,0,7);x.fill()}
   if(o.mode==="text"){x.filter="blur(5px)";const t=o.text.trim()||"WIN";let fs=190;x.font=`800 ${fs}px system-ui,sans-serif`;fs*=Math.min(1,430/x.measureText(t).width);x.font=`800 ${fs}px system-ui,sans-serif`;x.textAlign="center";x.textBaseline="middle";x.fillStyle=dark?"#fff":pal.bg[1];x.save();x.translate(256,166);x.scale(1,asp<1?.5:asp*320/512);x.fillText(t,0,0);x.restore()}}
  T.uImg=tex(0,0,0,c,gl.LINEAR);u.uP=[w,.56,.012,o.mode==="text"?0:(R()-.5)*.9];Object.assign(u,{uZb:o.mode==="text"?.055:.2,uIor:1.5,uBe:1,uRough:.05,uDens:3});st.key=dark?3:4;st.ribs=1;bloom=.05}
 else{sc=5;if(mat<0)mat=k==="cascade"||k==="burst"?1:0;const a=o.an.art,I=arrange(k,asp,o.detail,R,a.K);T.uField=tex(a.N*2,a.N*2,FMT.f,a.F,gl.LINEAR);T.uColT=tex(0,0,0,a.col,gl.LINEAR);
  T.uGeo=geoTex([I.map(i=>i.slice(0,4)),I.map(i=>quat(i[4],i[6],i[7])),I.map((i,n)=>[i[5],o.recolor?1:0,.25+.5*((n*.618)%1),0])]);
  u.uP=[.17,0,0,0];Object.assign(u,{uNI:I.length,uZb:{float:.95,hero:.85,cascade:.75,burst:.4,spiral:.35,waves:.42}[k]||.22,uRough:mat===1?0:mat===2?.24:.14,uDens:.12,uGlow:.3,uIor:1.42,uDisp:.03,uAp:{float:.022,hero:.02,cascade:.014}[k]||.004});bloom=.05;if(dark)ex=1.25}
 u.uMat=mat;yaw+=o.yaw;pit+=o.pit;
 const D=u.uCD,cp=[Math.sin(yaw)*Math.cos(pit)*D,Math.sin(pit)*D,Math.cos(yaw)*Math.cos(pit)*D],z=nrm(cp),x=nrm(crs([0,1,0],z)),y=crs(z,x);u.uCP=cp;u.uCX=x;u.uCY=y;u.uCZ=z;
 return{sc,u,tex:T,ex:ex*o.ex,bloom,boxes:lights(pal,o.light,dark,st),ints:new Set(["uSeed","uMat","uNI","uKind"]),look:k,mat}}
