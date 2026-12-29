/* ================= app ================= */
const S={mode:"random",seed:7,an:null,comp:"hero",yaw:0,pit:0,ranked:[]};
Object.keys(PALS).forEach(n=>$("pal").add(new Option(n,n)));
function options(asp,comp){
 let mode=S.mode;if(mode==="image"&&!S.an)mode="random";
 const pv=$("pal").value;let look=mode==="image"?comp||S.comp:mode==="text"?$("tstyle").value:$("style").value;
 if(look==="auto")look=Object.keys(LOOKS)[S.seed%6];
 const pal=PALS[pv]||(mode==="image"?S.an.ipal:PALS[DEFPAL[look]]);
 return{mode,look,pal,asp,seed:S.seed,text:$("text").value,detail:+$("detail").value,mat:+$("mat").value,light:+$("light").value*Math.PI/180,ex:2**+$("ex").value,yaw:S.yaw,pit:S.pit,an:mode==="image"?S.an:null,recolor:!!PALS[pv],ang:mode==="image"&&S.an.coherence>.25?-S.an.angle:undefined}}
const view=$("view"),TARGET=320;let gen=0,busy=false,scale=1,exporting=false,lock=Promise.resolve();
const say=t=>$("msg").textContent=t;
/* one GPU job at a time */
function job(fn){const p=lock.then(fn);lock=p.catch(()=>{});return p}
const fail=e=>{console.error(e);say(gl&&gl.isContextLost()?"The graphics driver reset. Reload the page and try a smaller size.":"Render failed: "+e.message.slice(0,160))};
function preview(){
 const g=++gen;if(!gl)return;
 job(async()=>{
  if(g!==gen)return;
  const[W0,H0]=$("size").value.split("x").map(Number),st=$("stage"),cs=getComputedStyle(st),aw=st.clientWidth-2*parseFloat(cs.paddingLeft),ah=st.clientHeight-2*parseFloat(cs.paddingTop),k=Math.max(.02,Math.min(aw/W0,ah/H0));
  view.style.width=Math.round(W0*k)+"px";view.style.height=Math.round(H0*k)+"px";
  const dpr=Math.min(2,devicePixelRatio||1)*scale,W=Math.max(16,Math.round(W0*k*dpr)),H=Math.max(16,Math.round(H0*k*dpr));
  let sc,A,B,bl;
  try{
   const o=options(W0/H0);sc=await buildScene(o);const name=COMPS[o.look]||LOOKS[o.look];if(!progs["pt"+sc.sc]?.ok)say("Preparing the renderer…");
   const P=await ptProg(sc.sc);if(g!==gen)return;
   /* first draw also finishes compiling, so do it tiny and untimed */
   A=target(8,8);B=target(8,8);sample(P,sc,W,H,W>>1,H>>1,B,A,0,1);await gpu();drop(A);drop(B);if(g!==gen){A=B=null;return}
   A=target(W,H);B=target(W,H);let n=0,s=1,shown=0,first=true;const buf=mkc(W,H),bx=buf.getContext("2d");
   while(n<(scale<1?64:TARGET)&&g===gen&&!gl.isContextLost()){
    const t=performance.now();sample(P,sc,W,H,0,0,B,A,n,s);[A,B]=[B,A];await gpu();const dt=performance.now()-t;n+=s;
    if(first&&dt>420&&scale>.35){scale*=.6;if(g===gen){setTimeout(preview,0);return}}first=false;
    if(dt<16)s=Math.min(16,s*2);else if(dt>60)s=Math.max(1,s>>1);
    if(performance.now()-shown>(n<24?60:240)||n>=TARGET){bl=await bloomOf(A);await show(A,bl,sc,W,H,0,0,bx);bl.forEach(drop);bl=null;if(g!==gen)break;if(view.width!==W||view.height!==H){view.width=W;view.height=H}view.getContext("2d").drawImage(buf,0,0);shown=performance.now();
     say(n<TARGET?`${name}: rendering ${Math.round(n/TARGET*100)}%`:`${name}, ${MATN[sc.mat]}`)}
    await tick()}
   if(g===gen&&scale<1){const fw=Math.round(W/scale),fh=Math.round(H/scale);say(name+": sharpening…");if(await renderStill(sc,fw,fh,128,buf,p=>say(`${name}: sharpening ${Math.round(p*100)}%`),()=>g===gen)&&g===gen){view.width=fw;view.height=fh;view.getContext("2d").drawImage(buf,0,0);say(`${name}, ${MATN[sc.mat]}`)}}
  }catch(e){fail(e)}finally{drop(A);drop(B);freeScene(sc)}
 })}
let dl=null;if(window.claude&&claude.use)claude.use("downloads").then(d=>dl=d).catch(()=>{});
$("save").onclick=()=>{
 if(exporting){exporting=false;return}
 exporting=true;++gen;$("save").textContent="Cancel";$("bar").classList.remove("hide");const[W,H]=$("size").value.split("x").map(Number),spp=+$("quality").value,t0=performance.now();
 job(async()=>{let sc;const out=mkc(2,2);
  try{sc=await buildScene(options(W/H));
   const ok=await renderStill(sc,W,H,spp,out,p=>{$("fill").style.width=p*100+"%";const s=(performance.now()-t0)/1000;say(`Rendering ${W}×${H}: ${Math.round(p*100)}%${p>.03?", about "+Math.ceil(s/p-s)+" s left":""}`)},()=>exporting);
   if(!ok){say(gl.isContextLost()?"The graphics driver reset. Reload and try a smaller size.":"Cancelled");return}
   const b=await new Promise(r=>out.toBlob(r,"image/png"));if(!b){say("Too large for this browser. Try a smaller size.");return}
   const name=`liquid-wall-${W}x${H}-${S.seed}.png`;
   if(window.claude&&!dl){say("Downloads are not available in this view.");return}
   try{if(dl)await dl.save({filename:name,data:b});else{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)}
    say(`Saved ${W}×${H} in ${Math.round((performance.now()-t0)/1000)} s`)}catch(e){say("Download was not completed.")}
  }catch(e){fail(e)}finally{freeScene(sc);exporting=false;$("save").textContent="Render and download";$("bar").classList.add("hide");$("fill").style.width=0}})}
/* render every arrangement small, then score the actual pictures */
let galGen=0;
function judge(cv,an){
 const c=mkc(64,36),x=c.getContext("2d",{willReadFrequently:true});x.drawImage(cv,0,0,64,36);const d=x.getImageData(0,0,64,36).data,h=new Float32Array(64);let m=0,v=0,e=0,cx=0,w=0;const L=new Float32Array(2304);
 for(let i=0;i<2304;i++){h[(d[i*4]>>6)*16+(d[i*4+1]>>6)*4+(d[i*4+2]>>6)]+=1/2304;L[i]=(.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2])/255;m+=L[i]/2304}
 for(let i=0;i<2304;i++){v+=(L[i]-m)**2/2304;if(i%64<63)e+=Math.abs(L[i]-L[i+1])/2304;const q=Math.abs(L[i]-m);cx+=q*(i%64-31.5);w+=q}
 let col=0;for(let i=0;i<64;i++)col+=Math.min(h[i],an.hist[i]);
 return .4*col+.3*Math.min(1,Math.sqrt(v)/.2)+.15*(1-Math.min(1,Math.abs(cx/w)/16))+.15*(1-Math.min(1,Math.max(0,e-.03)/.08))}
function gallery(pick){
 const G=$("gallery"),on=S.mode==="image"&&S.an,g=++galGen;G.classList.toggle("hide",!on);if(!on)return;
 const P=priors(S.an),L=Object.keys(P).filter(k=>P[k]>0).sort((a,b)=>P[b]-P[a]);G.innerHTML="";const B={},score={};
 for(const c of L){const b=B[c]=document.createElement("button"),cv=mkc(208,117),s=document.createElement("span");b.append(cv,s);s.textContent=COMPS[c];b.classList.toggle("on",c===S.comp);G.append(b);b.onclick=()=>{S.comp=c;S.picked=true;Object.keys(B).forEach(k=>B[k].classList.toggle("on",k===c));preview()}}
 const run=i=>job(async()=>{if(g!==galGen)return;const c=L[i];let sc;try{sc=await buildScene({...options(16/9,c),yaw:0,pit:0});const cv=B[c].firstChild;if(await renderStill(sc,208,117,40,cv,null,()=>g===galGen))score[c]=.5*P[c]+.5*judge(cv,S.an)}catch(e){fail(e)}finally{freeScene(sc)}
  if(g!==galGen)return;if(i+1<L.length){run(i+1);return}
  S.ranked=Object.keys(score).sort((a,b)=>score[b]-score[a]);S.ranked.forEach((c,j)=>{B[c].lastChild.textContent=(j?"":"★ Best: ")+COMPS[c];G.append(B[c])});G.scrollLeft=0;
  if(pick&&!S.picked&&S.comp!==S.ranked[0]){S.comp=S.ranked[0];Object.keys(B).forEach(k=>B[k].classList.toggle("on",k===S.comp))}
  preview()});
 run(0)}
function setMode(m){S.mode=m;document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.m===m));
 $("textBox").classList.toggle("hide",m!=="text");$("imgBox").classList.toggle("hide",m!=="image");$("styleBox").classList.toggle("hide",m!=="random");++gen;gallery();preview()}
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>setMode(b.dataset.m));
function useImage(img){
 const a=S.an=analyse(img);buildArt(img,a);a.ipal=imagePal(a);
 const x=mkc(64,36).getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0,64,36);const d=x.getImageData(0,0,64,36).data;a.hist=new Float32Array(64);for(let i=0;i<2304;i++)a.hist[(d[i*4]>>6)*16+(d[i*4+1]>>6)*4+(d[i*4+2]>>6)]+=1/2304;
 const P=priors(a);S.comp=Object.keys(P).sort((p,q)=>P[q]-P[p])[0];S.picked=false;$("pal").value="auto";
 $("info").innerHTML=a.ipal.r.map(c=>`<span class="sw" style="background:${c}"></span>`).join("")+`<div>${a.art?`${a.art.K} shape${a.art.K>1?"s":""} found and turned into 3D`:"No clean subject, so it uses the colours and direction"}</div>`;
 S.mode="image";document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.m==="image"));$("textBox").classList.add("hide");$("styleBox").classList.add("hide");$("imgBox").classList.remove("hide");++gen;gallery(true)}
function loadFile(f){if(!f||!f.type.startsWith("image/"))return;const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{try{useImage(i)}catch(e){fail(e)}URL.revokeObjectURL(u)};i.onerror=()=>say("Couldn't open that image.");i.src=u}
$("drop").onclick=()=>$("file").click();$("file").onchange=e=>loadFile(e.target.files[0]);
addEventListener("dragover",e=>{e.preventDefault();$("drop").classList.add("over")});addEventListener("drop",e=>{e.preventDefault();$("drop").classList.remove("over");loadFile(e.dataTransfer.files[0])});
addEventListener("paste",e=>{const f=[...e.clipboardData.files][0];if(f)loadFile(f)});
let tm;const later=()=>{clearTimeout(tm);tm=setTimeout(preview,120)};
["style","tstyle","size"].forEach(i=>$(i).onchange=()=>{S.yaw=S.pit=0;preview()});["pal","mat"].forEach(i=>$(i).onchange=()=>{++gen;gallery();preview()});
["text","detail","light","ex"].forEach(i=>$(i).oninput=later);let rw=innerWidth;addEventListener("resize",later);
$("shuffle").onclick=()=>{S.seed=1+Math.random()*1e6|0;S.yaw=S.pit=0;preview()};
/* drag to look around the scene */
let dg=null;view.onpointerdown=e=>{dg=[e.clientX,e.clientY,S.yaw,S.pit];view.setPointerCapture(e.pointerId)};
view.onpointermove=e=>{if(!dg)return;S.yaw=clamp(dg[2]-(e.clientX-dg[0])*.0016,-.38,.38);S.pit=clamp(dg[3]+(e.clientY-dg[1])*.0016,-.3,.3);if(!busy){busy=true;requestAnimationFrame(()=>{busy=false;preview()})}};
view.onpointerup=view.onpointercancel=()=>dg=null;view.ondblclick=()=>{S.yaw=S.pit=0;preview()};
const KEEP=["text","style","tstyle","pal","mat","detail","light","ex","size","quality"];
window.claude?.hot?.snapshot(()=>({m:S.mode,s:S.seed,y:S.yaw,p:S.pit,f:KEEP.map(i=>$(i).value)}));
const boot=d=>{if(d?.f&&d.f.length===KEEP.length){S.seed=d.s;S.yaw=d.y||0;S.pit=d.p||0;KEEP.forEach((i,k)=>$(i).value=d.f[k])}
 if(!gl){say("This browser has no WebGL2, which the renderer needs.");return}try{initGL();setMode(d?.m||"random")}catch(e){fail(e)}};
window.LW={S,PALS,DEFPAL,LOOKS,COMPS,options,buildScene,renderStill,freeScene,useImage,job,priors};
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
