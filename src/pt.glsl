precision highp float;precision highp int;precision highp sampler2D;
out vec4 O;
uniform vec2 uRes,uOff;uniform int uN0,uSpp,uSeed;uniform sampler2D uPrev,uRamp,uGeo,uField,uColT,uImg;
uniform vec3 uCP,uCX,uCY,uCZ;uniform float uCD,uAp,uZb,uPhase;
uniform vec3 uBg0,uBg1,uG0,uG1;uniform float uBe,uGl;
uniform vec3 uE0,uE1,uBC[3],uBL[3],uBU[3],uBV[3];uniform float uBA[3];
uniform int uMat,uNI,uKind;uniform float uRough,uIor,uDisp,uDens,uGlow,uAsp;
uniform vec4 uP,uQ,uF;
#define PI 3.14159265
/* ---- Owen-scrambled Sobol: noise falls much faster than plain random ---- */
uint rev(uint x){x=((x>>1)&0x55555555u)|((x&0x55555555u)<<1);x=((x>>2)&0x33333333u)|((x&0x33333333u)<<2);x=((x>>4)&0x0F0F0F0Fu)|((x&0x0F0F0F0Fu)<<4);x=((x>>8)&0x00FF00FFu)|((x&0x00FF00FFu)<<8);return(x>>16)|(x<<16);}
uint lk(uint x,uint s){x+=s;x^=x*0x6c50b47cu;x^=x*0xb82f1e52u;x^=x*0xc7afe638u;x^=x*0x8d22f6e6u;return x;}
uint pas(uint v){v^=v<<16;v^=(v&0x00FF00FFu)<<8;v^=(v&0x0F0F0F0Fu)<<4;v^=(v&0x33333333u)<<2;v^=(v&0x55555555u)<<1;return v;}
uint hs(uint v){v=v*747796405u+2891336453u;v=((v>>((v>>28)+4u))^v)*277803737u;return(v>>22)^v;}
uint gSeed,gRev;int gDim;
vec2 rnd(){uint s=hs(gSeed+uint(gDim)*0x9E3779B9u);gDim++;uint i=rev(lk(gRev,s));
 return vec2(rev(lk(i,hs(s+1u)))>>8,rev(lk(pas(i),hs(s+2u)))>>8)/16777216.;}
/* ---- lights: three soft studio panels and a gradient dome ---- */
float panel(int i,vec3 d){float c=dot(d,uBL[i]);if(c<=0.)return 0.;vec2 q=abs(vec2(dot(d,uBU[i]),dot(d,uBV[i]))/c);
 if(max(q.x,q.y)>1.)return 0.;vec2 e=1.-smoothstep(.1,1.,q);return e.x*e.y;}
vec3 env(vec3 d){vec3 c=mix(uE0,uE1,smoothstep(-.6,1.,d.y));for(int i=0;i<3;i++)c+=uBC[i]*panel(i,d);return c;}
float panelPdf(int i,vec3 d){float c=dot(d,uBL[i]);if(c<=0.)return 0.;vec2 q=vec2(dot(d,uBU[i]),dot(d,uBV[i]))/c;q=1.-abs(q);if(min(q.x,q.y)<=0.)return 0.;return 4.*q.x*q.y/(uBA[i]*c*c*c);}
float tent(float x){return x<.5?sqrt(2.*x)-1.:1.-sqrt(2.-2.*x);}
float gL;
void onb(vec3 n,out vec3 a,out vec3 b){float s=n.z>=0.?1.:-1.;float k=-1./(s+n.z),m=n.x*n.y*k;a=vec3(1.+s*n.x*n.x*k,s*m,-s*n.x);b=vec3(m,s+n.y*n.y*k,-n.y);}
vec3 ramp(float t){return textureLod(uRamp,vec2(clamp(t,.002,.998),.5),0.).rgb;}
vec3 ggx(vec3 v,vec3 n,float r,vec2 u){float a=max(r*r,1e-4);vec3 x,y;onb(n,x,y);vec3 w=vec3(dot(v,x),dot(v,y),dot(v,n));
 vec3 h=normalize(vec3(a*w.xy,w.z));float p=6.2831853*u.x,z=(1.-u.y)*(1.+h.z)-h.z,s=sqrt(clamp(1.-z*z,0.,1.));
 vec3 c=vec3(s*cos(p),s*sin(p),z)+h;c=normalize(vec3(a*c.xy,max(c.z,0.)));return normalize(x*c.x+y*c.y+n*c.z);}
float g1(float c,float r){float a=r*r;a*=a;return 2.*c/(c+sqrt(a+(1.-a)*c*c));}
float fres(float c,float e){float s=e*e*(1.-c*c);if(s>=1.)return 1.;float t=sqrt(1.-s);float a=(e*c-t)/(e*c+t),b=(c-e*t)/(c+e*t);return .5*(a*a+b*b);}
struct Hit{float t;vec3 n;int id;};
vec3 backCol(vec2 p){float g=smoothstep(-.6,.6,p.y+.18*p.x);vec3 c=mix(uBg0,uBg1,g);
 vec2 a=p-vec2(.34*uAsp,-.26),b=p-vec2(-.36*uAsp,.3);return c+uGl*(uG0*exp(-dot(a,a)*5.)+uG1*exp(-dot(b,b)*6.));}
vec4 cub(sampler2D T,vec2 uv){vec2 ts=vec2(textureSize(T,0));vec2 p=uv*ts-.5,i=floor(p),f=p-i;
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3;
 vec2 g0=w0+w1,g1_=w2+w3,h0=(i-.5+w1/g0)/ts,h1=(i+1.5+w3/g1_)/ts;
 return g0.y*(g0.x*textureLod(T,h0,0.)+g1_.x*textureLod(T,vec2(h1.x,h0.y),0.))+g1_.y*(g0.x*textureLod(T,vec2(h0.x,h1.y),0.)+g1_.x*textureLod(T,h1,0.));}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}

#if SC==0
/* capsules: exact ray / capsule intersection */
void hitObj(vec3 ro,vec3 rd,int cur,inout Hit H){
 float a=rd.x*rd.x+rd.z*rd.z;
 for(int i=0;i<uNI;i++){if(cur>0&&i!=cur-1)continue;
  vec4 c=texelFetch(uGeo,ivec2(i,0),0);vec2 o=vec2(ro.x-c.x,ro.z);float b=dot(o,rd.xz),h=b*b-a*(dot(o,o)-c.w*c.w);if(h<0.)continue;
  h=sqrt(h);float sg=cur>0?1.:-1.,t=(-b+sg*h)/max(a,1e-9),y=ro.y+t*rd.y;
  if(y<c.y||y>c.z){float cy=y<c.y?c.y:c.z;vec3 q=vec3(o.x,ro.y-cy,o.y);float bb=dot(q,rd),hh=bb*bb-dot(q,q)+c.w*c.w;if(hh<0.)continue;t=-bb+sg*sqrt(hh);y=cy;}
  if(t>1e-4&&t<H.t){vec3 p=ro+rd*t;H.t=t;H.id=i+1;H.n=vec3(p.x-c.x,p.y-clamp(p.y,c.y,c.z),p.z)/c.w;}
 }
}
vec3 colAt(vec3 p,int id){vec4 c=texelFetch(uGeo,ivec2(id-1,0),0),m=texelFetch(uGeo,ivec2(id-1,1),0);float t=clamp((p.y-c.y+c.w)/(c.z-c.y+2.*c.w),0.,1.);return ramp(mix(m.x,m.y,smoothstep(0.,1.,t)));}
#endif
#if SC==1
/* liquid strokes: exact distance to the stroke centre line, blended where strokes meet */
float fv(vec4 D,float z){vec4 d=sqrt(max(D,0.)+z*z);float k=uP.x*uP.y;return smn(smn(smn(d.x,d.y,k),d.z,k),d.w,k)-uP.x;}
float F(vec3 p){return fv(textureLod(uField,(p.xy-uF.xy)/uF.zw,0.),p.z);}
float Fc(vec3 p){return fv(cub(uField,(p.xy-uF.xy)/uF.zw),p.z);}
#define LIP .97
#define ZX (uP.x*1.25)
vec3 colAt(vec3 p,int id){return ramp(uQ.x+p.x/uAsp*uQ.y+p.y*uQ.z);}
#endif
#if SC==2
/* overlapping curved plates */
vec3 lat(vec2 p,out float w){
 if(uKind==1){vec2 v=p-uQ.xy;float r=length(v),a=atan(v.y,-v.x);a+=uQ.z*r*r;w=r*uP.x;return vec3(a/uP.x+uPhase,sqrt(1.+4.*uQ.z*uQ.z*r*r*r*r),r);}
 float c=cos(uP.w),s=sin(uP.w);vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);
 float A=uQ.x,B=uQ.y,a1=q.x*2.1+uPhase+q.y*1.1,a2=q.x*4.3-uPhase*1.7+q.y*.6;
 float u=q.y+A*sin(a1)+B*sin(a2);vec2 g=vec2(A*2.1*cos(a1)+B*4.3*cos(a2),1.+A*1.1*cos(a1)+B*.6*cos(a2));
 w=uP.x;float k=u/w;float kk=k+.22*sin(k*1.9+uPhase);return vec3(kk,length(g)*(1.+.42*cos(k*1.9+uPhase)),q.x);}
float gI;
float F(vec3 p){float w;vec3 L=lat(p.xy,w);float s=L.x,i0=floor(s),m=1e9;w/=max(L.y,.35);
 float zs=uP.x*uP.y*(uKind==1?clamp(L.z,.15,1.4):1.),th=uP.z*(uKind==1?clamp(L.z,.12,1.2):1.);
 for(int j=-1;j<=1;j++){float i=i0+float(j);vec2 q=vec2((s-i)*w,p.z);float f=clamp(s-i,0.,1.);
  vec2 a=vec2(-.35*w,-zs*.75),b=vec2(1.*w,zs);q.y+=zs*.55*4.*f*(1.-f)*.6;
  vec2 pa=q-a,ba=b-a;float d=length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-th;if(d<m){m=d;gI=i;}}
 return m;}
#define Fc F
#define LIP .72
#define ZX (uP.x*uP.y*1.9+uP.z*1.3)
vec3 colAt(vec3 p,int id){float w;vec3 L=lat(p.xy,w);F(p);float f=clamp(L.x-gI,0.,1.);
 return ramp(.5+.42*sin(gI*.83+uPhase+L.z*(uKind==1?1.1:1.5))+.16*(f-.5));}
#endif
#if SC==1||SC==2
void hitObj(vec3 ro,vec3 rd,int cur,inout Hit H){
 float zx=ZX,sg=cur>0?-1.:1.,t0=0.,t1=min(H.t,6.);
 if(cur==0){if(abs(rd.z)>1e-5){float a=(zx-ro.z)/rd.z,b=(-zx-ro.z)/rd.z;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}else if(abs(ro.z)>zx)return;}
 if(t0>t1)return;float t=max(t0,1e-4);
 for(int i=0;i<110;i++){float d=sg*F(ro+rd*t);if(d<1.5e-5+4e-5*t){
   if(t<3e-3&&i<3){t+=1e-3;continue;}
   vec3 p=ro+rd*t;const float e=9e-4;
   vec3 n=vec3(Fc(p+vec3(e,0,0))-Fc(p-vec3(e,0,0)),Fc(p+vec3(0,e,0))-Fc(p-vec3(0,e,0)),Fc(p+vec3(0,0,e))-Fc(p-vec3(0,0,e)));
   H.t=t;H.n=normalize(n);H.id=1;return;}
  t+=max(d*LIP,4e-5);if(t>t1)return;}
}
#endif
#if SC==3
/* lenses: exact ray / ellipsoid */
void hitObj(vec3 ro,vec3 rd,int cur,inout Hit H){
 for(int i=0;i<uNI;i++){if(cur>0&&i!=cur-1)continue;vec4 c=texelFetch(uGeo,ivec2(i,0),0),m=texelFetch(uGeo,ivec2(i,1),0);
  vec3 r=vec3(c.w,c.w,m.x),o=(ro-c.xyz)/r,d=rd/r;float a=dot(d,d),b=dot(o,d),h=b*b-a*(dot(o,o)-1.);if(h<0.)continue;
  float t=(-b+(cur>0?1.:-1.)*sqrt(h))/a;if(t>1e-4&&t<H.t){H.t=t;H.id=i+1;H.n=normalize((o+d*t)/r);}}
}
vec3 colAt(vec3 p,int id){vec4 c=texelFetch(uGeo,ivec2(id-1,0),0),m=texelFetch(uGeo,ivec2(id-1,1),0);return ramp(m.y+m.z*(p.y-c.y)/c.w);}
#endif
#if SC==4
/* ribbed glass pane, flat at the back */
void hitObj(vec3 ro,vec3 rd,int cur,inout Hit H){
 float c=cos(uP.w),s=sin(uP.w),w=uP.x,R=w*uP.y,top=uP.z,off=sqrt(R*R-w*w*.25);
 vec2 X=vec2(c,s);float ox=dot(ro.xy,X),dx=dot(rd.xy,X);
 if(cur==0){if(rd.z>-1e-3||ro.z<top)return;float t=(top+R-off-ro.z)/rd.z;float i=floor((ox+dx*t)/w);
  for(int j=0;j<5;j++){vec2 o=vec2(ox-(i+.5)*w,ro.z-top+off),d=vec2(dx,rd.z);float a=dot(d,d),b=dot(o,d),h=b*b-a*(dot(o,o)-R*R);
   if(h>=0.){float q=(-b-sqrt(h))/a,x=o.x+dx*q;if(abs(x)<=w*.5+1e-6){H.t=q;H.id=1;H.n=vec3(X*x/R,(o.y+rd.z*q)/R);return;}}
   i+=dx>0.?1.:-1.;}
 }else if(rd.z<0.){H.t=-ro.z/rd.z;H.id=1;H.n=vec3(0,0,-1);}
 else{H.t=1e-3;H.id=1;H.n=vec3(0,0,1);}
}
vec3 colAt(vec3 p,int id){return vec3(1);}
#endif
#if SC==5
/* inflated shapes taken from the picture */
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec2 tile(vec2 p,float m){return(clamp(p+.5,.012,.988)+vec2(mod(m,2.),floor(m*.5)))*.5;}
void hitObj(vec3 ro,vec3 rd,int cur,inout Hit H){float T=uP.x,sg=cur>0?-1.:1.;
 for(int i=0;i<uNI;i++){if(cur>0&&i!=cur-1)continue;vec4 a=texelFetch(uGeo,ivec2(i,0),0);
  vec3 oc=ro-a.xyz;float b=dot(oc,rd),c=dot(oc,oc)-.3*a.w*a.w,h=b*b-c;if(h<0.)continue;h=sqrt(h);if(-b+h<0.||-b-h>H.t)continue;
  vec4 q=texelFetch(uGeo,ivec2(i,1),0);float m=texelFetch(uGeo,ivec2(i,2),0).x;vec4 iq=vec4(-q.xyz,q.w);
  vec3 o=qr(iq,oc)/a.w,d=qr(iq,rd);float t=max((-b-h)/a.w,cur>0?2e-3:1e-3),te=min((-b+h),H.t)/a.w;
  if(abs(d.z)>1e-4){float z0=(T*1.02-o.z)/d.z,z1=(-T*1.02-o.z)/d.z;if(cur==0){t=max(t,min(z0,z1));te=min(te,max(z0,z1));}}
  for(int k=0;k<56;k++){if(t>te)break;vec3 p=o+d*t;vec3 w=textureLod(uField,tile(p.xy,m),0.).xyz;
   float f=sg*(p.z*p.z-T*T*w.x),g=length(vec3(T*T*w.yz,2.*p.z)),e=f/max(g,.05);
   if(e<2.5e-4){w=cub(uField,tile(p.xy,m)).xyz;vec3 n=normalize(vec3(-T*T*w.yz,2.*p.z)+vec3(0,0,1e-6));H.t=t*a.w;H.id=i+1;H.n=qr(q,n);break;}
   t+=clamp(e*.85,4e-4,.06);}
 }
}
vec3 colAt(vec3 p,int id){vec4 a=texelFetch(uGeo,ivec2(id-1,0),0),q=texelFetch(uGeo,ivec2(id-1,1),0);vec3 m=texelFetch(uGeo,ivec2(id-1,2),0).xyz;
 vec3 l=qr(vec4(-q.xyz,q.w),p-a.xyz)/a.w;if(m.y>.5)return ramp(m.z+l.y*.7);return textureLod(uColT,tile(l.xy,m.x),0.).rgb;}
#endif

vec3 trace(vec3 ro,vec3 rd){
 vec3 L=vec3(0),T=vec3(1);int cur=0,dif=0;bool disp=false;float ior=uIor;
 for(int b=0;b<MAXB;b++){
  Hit H;H.t=1e9;H.id=0;H.n=vec3(0,0,1);
  if(cur==0&&rd.z<-1e-5)H.t=(-uZb-ro.z)/rd.z;
  hitObj(ro,rd,cur,H);
  if(H.t>1e8){if(cur>0)break;L+=T*env(rd);break;}
  vec3 p=ro+rd*H.t;vec2 u=rnd(),v=rnd();
  if(cur>0){ /* light travelling inside glass picks up colour with distance */
   float seg=H.t/uDens;vec3 a=vec3(0),g=vec3(0),tr=vec3(1);
   for(int i=0;i<3;i++){vec3 c=colAt(mix(ro,p,(float(i)+.5)/3.),cur);vec3 k=pow(max(c,vec3(.004)),vec3(seg/3.));g+=tr*(1.-exp(-seg/3.))*c;tr*=k;}
   L+=T*g*uGlow;T*=tr;}
  if(H.id==0){vec3 c;
#if SC==4
   vec2 q=p.xy/vec2(uAsp,1.)/1.12+.5;c=cub(uImg,q).rgb;L+=T*c*uBe;c*=.25;
#else
   c=backCol(p.xy);L+=T*c*uBe;c*=1.-.8*min(uBe,1.);
#endif
   T*=c;}
  vec3 n=H.n;float r=uRough;
  if(H.id>0&&uMat==1){ /* clear glass with dispersion */
   if(cur>0)n=-n;float eta=cur>0?ior:1./ior;vec3 h=r>.02?ggx(-rd,n,r,u):n;float c=clamp(-dot(rd,h),0.,1.);float f=fres(c,eta);
   float P=cur==0&&b<3?max(f,.3):f;
   if(v.x<P){T*=f/P;rd=reflect(rd,h);if(dot(rd,n)<=0.)break;ro=p+n*2e-4;if(r>.02)T*=g1(dot(rd,n),r);}
   else{T*=(1.-f)/(1.-P);
    if(!disp&&uDisp>0.){float l=gL;disp=true;ior=uIor+uDisp*(l-.5);if(cur==0)eta=1./ior;T*=max(vec3(1.-abs(l)*2.,1.-abs(l-.5)*2.,1.-abs(l-1.)*2.),0.)*vec3(4,2,4);}
    vec3 q=refract(rd,h,eta);if(dot(q,q)<.5)break;rd=normalize(q);if(dot(rd,n)>=0.)break;ro=p-n*2e-4;cur=cur>0?0:H.id;}
  }else{ /* metal, satin and backdrop: reflection, scatter and light-panel sampling combined */
   bool me=H.id>0&&uMat==2;vec3 c=H.id>0?colAt(p,H.id):vec3(1);if(H.id==0)r=.5;
   vec3 F0=me?c:vec3(H.id>0?.055:.015),kd=me?vec3(0):c;
   if(++dif>3)break;
   vec3 V=-rd;float nv=max(dot(n,V),1e-3),f0=.04+.96*pow(1.-nv,5.);
   float wP=r<.12?.12:me?.45:.55,wS=me?1.-wP:max(.18,f0*.6),wD=1.-wP-wS;vec3 d;
   if(v.y<wS){d=reflect(rd,ggx(V,n,r,u));}
   else if(v.y<wS+wP){float k=(v.y-wS)/wP;int i=k<.5?0:k<.75?1:2;vec2 q=vec2(tent(u.x),tent(u.y));vec3 U=uBU[i],W=uBV[i];d=normalize(uBL[i]+U/dot(U,U)*q.x+W/dot(W,W)*q.y);}
   else{vec3 x,y;onb(n,x,y);float s=sqrt(u.x),q=6.2831853*u.y;d=normalize(x*s*cos(q)+y*s*sin(q)+n*sqrt(max(0.,1.-u.x)));}
   float nl=dot(n,d);if(nl<=0.)break;vec3 h=normalize(V+d);float nh=max(dot(n,h),0.),vh=max(dot(V,h),1e-4),a2=r*r;a2*=a2;float dn=nh*nh*(a2-1.)+1.,D=a2/(PI*dn*dn),G=g1(nv,r);
   vec3 Fr=F0+(1.-F0)*pow(1.-vh,5.);vec3 sp=Fr*D*G*g1(nl,r)/(4.*nv*nl);
   float pd=wS*D*G/(4.*nv)+wD*nl/PI;for(int i=0;i<3;i++)pd+=wP*(i==0?.5:.25)*panelPdf(i,d);
   T*=(sp+kd*(1.-Fr)/PI)*nl/max(pd,1e-6);rd=d;ro=p+n*3e-4;}
  if(b>3){float q=clamp(max(T.x,max(T.y,T.z)),.08,1.);if(rnd().x>q)break;T/=q;}
 }
 return L;
}
void main(){
 vec2 px=gl_FragCoord.xy+uOff;uvec2 ip=uvec2(px);gSeed=hs(ip.x+hs(ip.y+hs(uint(uSeed))));
 vec3 sum=vec3(0);
 for(int s=0;s<uSpp;s++){
  gRev=rev(uint(uN0+s));gDim=0;vec2 j=rnd(),l=rnd();gL=rnd().x;
  /* tent filter gives clean edges */
  vec2 o=vec2(j.x<.5?sqrt(2.*j.x)-1.:1.-sqrt(2.-2.*j.x),j.y<.5?sqrt(2.*j.y)-1.:1.-sqrt(2.-2.*j.y));
  vec2 q=(px+o*.9-uRes*.5)/uRes.y;
  vec3 fp=uCX*q.x+uCY*q.y;float a=6.2831853*l.x,rr=sqrt(l.y)*uAp;
  vec3 ro=uCP+(uCX*cos(a)+uCY*sin(a))*rr;vec3 c=trace(ro,normalize(fp-ro));
  float m=max(c.x,max(c.y,c.z));if(!(m<1e6))c=vec3(0);else if(m>12.)c*=12./m;sum+=c;}
 vec3 pr=uN0>0?texelFetch(uPrev,ivec2(gl_FragCoord.xy),0).rgb:vec3(0);
 O=vec4((pr*float(uN0)+sum)/float(uN0+uSpp),1);
}
