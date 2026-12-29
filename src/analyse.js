function otsu(vals){const hist=new Array(128).fill(0);let max=1e-9;for(const v of vals)max=Math.max(max,v);
 for(const v of vals)hist[Math.min(127,v/max*127|0)]++;
 let sum=0;hist.forEach((h,i)=>sum+=i*h);let wb=0,sb=0,best=0,t=0;
 for(let i=0;i<128;i++){wb+=hist[i];if(!wb)continue;const wf=vals.length-wb;if(!wf)break;sb+=i*hist[i];
  const d=sb/wb-(sum-sb)/wf,s=wb*wf*d*d;if(s>best){best=s;t=i}}
 return (t+.5)/127*max}
function analyse(img){
 const k=Math.min(1,480/Math.max(img.width,img.height)),w=Math.max(8,img.width*k|0),h=Math.max(8,img.height*k|0);
 const c=mkc(w,h),x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0,w,h);
 const d=x.getImageData(0,0,w,h).data,N=w*h,lum=new Float32Array(N);
 for(let i=0;i<N;i++)lum[i]=(.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2])/255;
 /* palette: k-means */
 const px=[];for(let i=0;i<N;i+=Math.max(1,N/4000|0))if(d[i*4+3]>127)px.push([d[i*4],d[i*4+1],d[i*4+2]]);
 if(!px.length)px.push([128,128,128]);
 px.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);
 const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
 let cen=[0,.25,.5,.75,1].map(t=>px[Math.min(px.length-1,t*px.length|0)].slice());
 for(let it=0;it<10;it++){const acc=cen.map(()=>[0,0,0,0]);
  for(const p of px){let b=0;for(let j=1;j<5;j++)if(dist(p,cen[j])<dist(p,cen[b]))b=j;const a=acc[b];a[0]+=p[0];a[1]+=p[1];a[2]+=p[2];a[3]++}
  cen=cen.map((c,j)=>acc[j][3]?[0,1,2].map(q=>acc[j][q]/acc[j][3]):c)}
 const L=c=>(.2126*c[0]+.7152*c[1]+.0722*c[2])/255,sat=c=>(Math.max(...c)-Math.min(...c))/255;
 const s=cen.slice().sort((a,b)=>L(a)-L(b));
 const boost=c=>{const m=L(c)*255;return c.map(v=>clamp(m+(v-m)*1.2,0,255))};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const accent=s.slice(1,4).sort((a,b)=>sat(b)-sat(a))[0];
 const toHex=c=>"#"+c.map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
 const pal=[mix(s[0],[0,0,0],.55),boost(s[1]),boost(s[2]),mix(s[4],[255,255,255],.45),boost(accent)].map(toHex);
 /* direction, strength, detail */
 let xx=0,yy=0,xy=0,edge=0;
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const p=j*w+i,gx=lum[p+1]-lum[p-1],gy=lum[p+w]-lum[p-w];xx+=gx*gx;yy+=gy*gy;xy+=gx*gy;edge+=Math.hypot(gx,gy)}
 const coherence=Math.hypot(xx-yy,2*xy)/(xx+yy+1e-9);
 let angle=.5*Math.atan2(2*xy,xx-yy)+Math.PI/2;if(angle>Math.PI/2)angle-=Math.PI;
 const detail=edge/((w-2)*(h-2));
 /* subject: distance from border colour (or alpha) */
 const border=[0,0,0];let nb=0,clear=0;
 for(let i=0;i<N;i++){if(d[i*4+3]<128)clear++;const X=i%w,Y=i/w|0;if(X<3||Y<3||X>w-4||Y>h-4){border[0]+=d[i*4];border[1]+=d[i*4+1];border[2]+=d[i*4+2];nb++}}
 border.forEach((v,i)=>border[i]=v/nb);
 let vals=new Float32Array(N);for(let i=0;i<N;i++)vals[i]=Math.sqrt(dist([d[i*4],d[i*4+1],d[i*4+2]],border));
 const T=otsu(vals);let mask=new Uint8Array(N),cnt=0;
 for(let i=0;i<N;i++){mask[i]=clear>N*.03?(d[i*4+3]>127?1:0):(vals[i]>T?1:0);cnt+=mask[i]}
 if(cnt<N*.04||cnt>N*.75){const t=otsu(lum);let n=0;for(let i=0;i<N;i++){mask[i]=lum[i]>t?1:0;n+=mask[i]}if(n>N/2)for(let i=0;i<N;i++)mask[i]^=1}
 /* majority filter, then connected shapes */
 const m2=new Uint8Array(N);
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){let n=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)n+=mask[(j+b)*w+i+a];m2[j*w+i]=n>4?1:0}
 const lab=new Int32Array(N),comps=[];
 for(let i=0;i<N;i++)if(m2[i]&&!lab[i]){const id=comps.length+1,st=[i],o={id,n:0,x0:w,x1:0,y0:h,y1:0};lab[i]=id;
  while(st.length){const p=st.pop(),X=p%w,Y=p/w|0;o.n++;o.x0=Math.min(o.x0,X);o.x1=Math.max(o.x1,X);o.y0=Math.min(o.y0,Y);o.y1=Math.max(o.y1,Y);
   for(const q of[X>0?p-1:-1,X<w-1?p+1:-1,p-w,p+w])if(q>=0&&q<N&&m2[q]&&!lab[q]){lab[q]=id;st.push(q)}}
  comps.push(o)}
 comps.sort((a,b)=>b.n-a.n);
 const big=comps.filter(o=>o.n>Math.max(20,(comps[0]?.n||0)*.12));
 const cut=list=>{const ids=new Set(list.map(o=>o.id));if(!ids.size)return null;
  const x0=Math.min(...list.map(o=>o.x0)),x1=Math.max(...list.map(o=>o.x1)),y0=Math.min(...list.map(o=>o.y0)),y1=Math.max(...list.map(o=>o.y1));
  const cc=mkc(x1-x0+1,y1-y0+1);cc.box=[x0,y0,x1-x0+1,y1-y0+1];const cx=cc.getContext("2d"),id=cx.createImageData(cc.width,cc.height);
  for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++)if(ids.has(lab[Y*w+X])){const q=((Y-y0)*cc.width+X-x0)*4;id.data.set([255,255,255,255],q)}
  cx.putImageData(id,0,0);return cc};
 const hero=cut(big),motif=cut(comps.slice(0,1));
 const motifs=big.length<=14?big.slice(0,4).map(o=>cut([o])).filter(Boolean):[];
 let dev=0;for(let i=0;i<N;i++){const X=i%w,Y=i/w|0;if(X<3||Y<3||X>w-4||Y>h-4)dev+=Math.sqrt(dist([d[i*4],d[i*4+1],d[i*4+2]],border))}
 dev/=nb;let frac=0;for(let i=0;i<N;i++)frac+=m2[i];frac/=N;
 const clarity=clear>N*.03?1:clamp(1-dev/55,0,1)*(frac>.01&&frac<.7?1:.3)*(big.length<=14?1:.4);
 const top=comps[0],round=top?clamp(top.n/(Math.PI/4*(top.x1-top.x0+1)*(top.y1-top.y0+1)),0,1)*Math.min(top.x1-top.x0+1,top.y1-top.y0+1)/Math.max(top.x1-top.x0+1,top.y1-top.y0+1):0;
 const meanL=lum.reduce((a,b)=>a+b,0)/N;
 const repeats=big.length>=4;
 let style,why;
 const pattern=coherence>.25||comps.length>14;
 if(pattern){style=coherence>.25?(detail>.05?"fan":"ribbon"):"streak";why=coherence>.25?"a repeating, directional pattern":"texture with no single subject"}
 else if(repeats){style="pills";why="several similar shapes"}
 else if(detail>.11){style="pills";why="lots of fine detail"}
 else if(meanL<.22){style="neon";why="mostly dark"}
 else{style="glass";why="one clear, smooth subject"}
 return{pal,angle,coherence,detail,hero,motif,motifs:clarity>.45?motifs:[],clarity,round,aw:w,ah:h,border:border.map(v=>v/255),shapes:big.length,style,why,layout:pattern?"flow":repeats?"repeat":"single",density:clamp(.75+detail*4,.8,1.4),meanL}
}

