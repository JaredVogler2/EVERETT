// What skin, eyes, teeth, hair and cloth do with light. Every line of surface
// shading for people is in this file; the light itself comes through seam.ts.
//
// One person is one lump of triangles. Near by it is drawn as skin, cloth and
// hair, each with a program of its own; further off as one thing.
import { DoubleSide, FrontSide, ShaderMaterial, type IUniform } from 'three';
import { card, CARD_FRAG, CARD_VERT } from './card.ts';
import { lightSource, townLight } from './seam.ts';
import { OWN_CLOTH, OWN_SKIN } from './skinown.ts';

/** How many movements of a face can be on at once, and how many garments somebody can have on. */
export const ACTS = 22, WEAR = 10;
/** own and sleeve are your own two arms, which are looked at from closer than anybody else. */
export type Coat = 'skin' | 'cloth' | 'hair' | 'all' | 'own' | 'sleeve';

const VERT = (lines: number) => /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aAlong, aPart, aTint; attribute vec2 aUv, aFace;
uniform float uTime, uStill, uActs; uniform vec3 uWind; uniform vec4 uBall[2], uAct[${ACTS}]; uniform highp sampler2D uUnits;
varying vec3 vAt, vN, vRest; varying vec2 vUv; flat varying vec2 vPart; varying vec2 vMore; varying vec4 vTint;
#ifdef HAIR
varying vec3 vAlong;
#endif
#ifdef OWNARM
varying vec3 vWas;
#else
${CARD_VERT.head}
#endif
void main(){
  #ifndef OWNARM
  ${CARD_VERT.main}
  #endif
  vec3 objectNormal=normal, transformed=position; vRest=position;
  if(aFace.x<65534.){
    // The face moves in its own shape, before the head turns it. See units.ts.
    int at=int(aFace.x+.5); ivec2 q=ivec2(at&1023,at>>10); vec3 d=vec3(0.),t=vec3(0.);
    for(int i=0;i<${ACTS};i++){ if(float(i)>=uActs) break; vec4 a=uAct[i]; int y=int(a.x+.5)+q.y; d+=(texelFetch(uUnits,ivec2(q.x,y),0).xyz*255.-128.)*a.y; t+=(texelFetch(uUnits,ivec2(q.x,y+${lines}),0).xyz*255.-128.)*a.z; }
    transformed+=d; objectNormal=normalize(objectNormal+t);
    // A lid lies on the ball, not in it.
    vec4 B=uBall[transformed.x>0.?0:1]; vec3 o=transformed-B.xyz; float r=length(o), R=B.w*(aPart.x*255.>3.5?1.05:1.022); if(r<R&&o.z>R*.15) transformed=B.xyz+o*(R/r);
  }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 world=modelMatrix*vec4(transformed,1.);
  #ifdef OWNARM
  vWas=normal; float loose=0.;
  #else
  float loose=aPart.z*step(3.5,aPart.x*255.);
  #endif
  if(loose>.003){
    float t=uTime*(1.-uStill); vec3 w=world.xyz; float gust=.55+.45*sin(t*.37+w.x*.021+w.z*.017), a=sin(t*1.7+w.x*.9+w.z*.6)+.5*sin(t*3.1+w.x*2.3-w.z*1.4+w.y);
    world.xyz+=uWind*(a*.055+.05)*loose*loose*gust*3.2; world.y-=abs(a)*.02*loose;
  }
  vec4 seen=viewMatrix*world; gl_Position=projectionMatrix*seen;
  #ifdef HAIR
    // Hair lies on the skin by less than the skin is faceted: it wins by two millimetres.
    if(aPart.x*255.>3.5&&aPart.x*255.<5.5){ vec4 b=projectionMatrix*(seen+vec4(0.,0.,.0022,0.)); gl_Position.z=b.z/b.w*gl_Position.w; }
  #endif
  vAt=world.xyz; vN=mat3(modelMatrix)*objectNormal; vUv=aUv; vPart=floor(vec2(aPart.x,aPart.y)*255.+.5); vMore=aPart.zw; vTint=aTint;
  #ifdef HAIR
    vAlong=mat3(modelMatrix)*(mat3(skinMatrix)*aAlong.xyz);
  #endif
}`;

const HEAD = /* glsl */`
varying vec3 vN, vRest; varying vec2 vUv; flat varying vec2 vPart; varying vec2 vMore; varying vec4 vTint;
uniform float uIndoor, uGone, uShy, uLift, uSoft; uniform vec4 uAccent;
/** Which way a picture runs across a surface: toward more u, and toward more v. */
void runs(vec3 n,vec3 px,vec3 py,vec2 gx,vec2 gy,out vec3 T,out vec3 B){ vec3 a=cross(py,n),b=cross(n,px); T=a*gx.x+b*gy.x; B=a*gx.y+b*gy.y; float s=dot(px,a)<0.?-1.:1.; T*=s*inversesqrt(max(dot(T,T),1e-24)); B*=s*inversesqrt(max(dot(B,B),1e-24)); }
/** The surface as it stands when it rises by so much, in meters, from this point of the screen to the next. */
vec3 dent(vec3 n,vec3 px,vec3 py,float hx,float hy){ vec3 a=cross(py,n),b=cross(n,px); float d=dot(px,a); return normalize(abs(d)*n-(d<0.?-1.:1.)*(hx*a+hy*b)); }
/** What does not show as shape shows as shine. */
float blunt(float rough,vec3 n){ vec3 x=dFdx(n),y=dFdy(n); float v=min((dot(x,x)+dot(y,y))*.30,.22); return sqrt(sqrt(clamp(rough*rough*rough*rough+v,0.,1.))); }
`;

const SKIN = /* glsl */`
uniform highp sampler2DArray uSkins, uMarks; uniform vec4 uMe[10], uBall[2], uLid; uniform mat3 uSkull, uEyes[2];
/** How light and how red the skin is here. */
vec2 complexion(vec2 q,vec2 gx,vec2 gy){ vec2 a=textureGrad(uSkins,vec3(q,uMe[0].w),gx,gy).rg, b=textureGrad(uSkins,vec3(q,uMe[1].x),gx,gy).rg; a=mix(a,b,uMe[1].y); return vec2(a.x*a.x*2.,a.y*2.-1.); }
/** Skin lets light in and sends it back out a little further on, red furthest. curve: how tightly the place is bent. */
vec3 lightSkin(Surf s,vec3 V,float curve,float oil,out vec3 ambient){
  vec3 n=s.n,g=s.ng,nr=normalize(mix(n,g,.75)),ny=normalize(mix(n,g,.38)),c=vec3(0.),body=s.albedo,f0=vec3(.028); float nv=max(dot(n,V),1e-3);
  float fair=smoothstep(.04,.45,light_(uMe[0].rgb)); vec3 w=mix(vec3(.11,.055,.035),vec3(.40,.19,.11),curve); w=mix(vec3(dot(w,vec3(.34))),w,mix(.42,1.,fair)); float a=s.rough*s.rough,a2=a*a,b2=a2*.10;
  { vec3 L=uSun,sun=sunHere(); float front=dot(g,L); if(front>-.62||s.thin>0.){
    float shade=front>-.62?castShade(vAt+L*.014+g*.004,g):0.; vec3 nl=vec3(dot(nr,L),dot(ny,L),dot(n,L)),d=clamp((nl+w)/(1.+w),0.,1.); d=pow(d,1.+w)*pow(vec3(shade),mix(vec3(.96,1.,1.03),vec3(.86,1.02,1.09),fair)); c+=body*sun*d;
    if(s.thin>.03) c+=sun*castShade(vAt+L*.035,-L)*s.thin*(.12+.80*pow(clamp(dot(-V,L),0.,1.),3.))*clamp(.45-front,0.,1.)*mix(.30,1.,fair)*pow(body,vec3(.62))*vec3(.92,.27,.13);
    float l=max(nl.b,0.); if(l>0.){ vec3 h=normalize(L+V); float nh=max(dot(n,h),0.); c+=sun*shade*3.14159265*l*(.82*min(ggx(a2,nh),60.)*shadowing(a2,nv,l)+.18*oil*min(ggx(b2,nh),90.)*shadowing(b2,nv,l))*fresnel(f0,max(dot(V,h),0.)); } } }
  vec3 fill=vec3(0.);
  for(int i=0;i<LAMPS;i++){ if(!lampHere(i)) continue; vec3 l=uLampAt[i].xyz-vAt; float R=uLampAt[i].w,d2=dot(l,l); if(d2>=R*R) continue; vec3 L=l/sqrt(max(d2,1e-4)),e=uLampTint[i]*lampWay(d2,R); vec3 nl=vec3(dot(nr,L),dot(ny,L),dot(n,L)),q=w+.10,d=clamp((nl+q)/(1.+q),0.,1.); c+=body*e*pow(d,1.+w); fill+=e; if(s.thin>.03) c+=e*s.thin*.6*mix(.30,1.,fair)*pow(clamp(dot(-V,L),0.,1.),3.)*pow(body,vec3(.62))*vec3(.9,.25,.12); if(nl.b>0.){ vec3 h=normalize(L+V); float k=min(1.,a+.05/sqrt(d2+.02)),k2=k*k,nh=max(dot(n,h),0.); c+=e*3.14159265*nl.b*min(ggx(k2,nh),40.)*(a2/k2)*shadowing(a2,nv,nl.b)*fresnel(f0,max(dot(V,h),0.))*(1.+.5*oil); } }
  #ifndef OWNARM
  if(vGift.a>0.){ vec3 L=normalize(vGiver.xyz),e=vGift.rgb,nl=vec3(dot(nr,L),dot(ny,L),dot(n,L)),q=w+.12,d=clamp((nl+q)/(1.+q),0.,1.); c+=body*e*pow(d,1.+w)*mix(.55,1.,s.occ); if(nl.b>0.){ vec3 h=normalize(L+V); c+=e*3.14159265*nl.b*min(ggx(a2+.10,max(dot(n,h),0.)),8.)*shadowing(a2,nv,nl.b)*fresnel(f0,max(dot(V,h),0.))*(.6+.5*oil); } }
  #endif
  float open=openly(s.sky); vec3 o=pow(vec3(max(s.occ,.02)),vec3(.90,1.01,1.05)), sky=mix(page(n),page(g),vec3(.70,.38,.22))*open+fill*.05; /* an eye allows for the color of a room when it looks at a face, much more than at the floor */ sky=mix(vec3(light_(sky)),sky,mix(.46,.36,1.-fair));
  /* A window is wide: some of it reaches round a head that is in front of it. And whoever takes a picture of somebody against a window opens up for the face. */ { float to=light_(page(V)),from_=light_(page(-V)); sky*=1.+.55*clamp((from_-to)/max(from_+to,1e-4)*1.6,0.,1.); }
  ambient=body*sky*mix(vec3(.16),vec3(1.),o); vec3 r=normalize(mix(reflect(-V,n),n,a*.7)); ambient+=seen_(vAt,r,s.rough,open)*mirrored(f0,s.rough,nv)*clamp(s.occ*1.3-.1,0.,1.)*(.75+.35*oil)*mix(.60,1.,fair);
  return c*mix(vec3(.62),vec3(1.),o)+ambient;
}
float ring(float x,float at,float w){ x=(x-at)/w; return exp(-x*x); }
/** A ball with a clear window at the front, and behind the window, a little way down, the iris. */
vec3 eyeball(vec3 V,float close,out vec3 ambient){
  int k=int(vPart.y+.5); mat3 M=uEyes[k]; vec3 e=normalize(vRest-uBall[k].xyz),v=V*M; float A=uMe[6].x,sA=sin(A),off=acos(clamp(e.z,-1.,1.)),lens=smoothstep(A*1.16,A*.86,off);
  // Over the iris the front of the eye is bent more tightly than the ball.
  vec3 ne=normalize(vec3(e.xy*mix(1.,1.62,lens),e.z)), n=M*ne; if(dot(n,V)<.02) n=normalize(n+V*(.04-dot(n,V)));
  vec3 h=uEyes[k]*e*uSkull; float side=k==0?1.:-1., az=h.x*side, el=asin(clamp(h.y,-1.,1.)), arch=1.-az*az*.9, up=uLid[k*2]*arch+az*.03, low=uLid[k*2+1]*arch+az*.02, lid=mix(.10,1.,smoothstep(-.03,.34,up-el))*mix(.62,1.,smoothstep(-.02,.13,el-low))*mix(.60,1.,smoothstep(1.05,.45,abs(az)));
  vec3 r=refract(-v,ne,.727); float depth=.845; vec2 p=e.xy; if(r.z<-.01) p+=r.xy*max(e.z-depth,0.)/-r.z; float q=length(p)/sA, an=atan(p.y,p.x);
  // white, which is not white
  float vein=smoothstep(.62,.92,vnoise(vec2(an*5.+vnoise(e.xy*26.)*2.4,off*7.))*.6+vnoise(vec2(an*17.+off*9.,off*23.))*.4)*smoothstep(.42,1.05,off); vec3 white=mix(vec3(.445,.395,.355),vec3(.42,.345,.25),uMe[6].z)*mix(vec3(1.),vec3(.96,.62,.55),clamp(vein*(.30+1.2*uMe[6].w)*close+smoothstep(.75,1.25,off)*.55+uMe[6].w*.25,0.,1.));
  // the iris: threads from the pupil outward, a paler collar near the middle, a dark rim
  float pup=uMe[5].w, t=clamp((q-pup)/(1.-pup),0.,1.), thread=vnoise(vec2(an*15.9155+3.,t*2.2))*.55+vnoise(vec2(an*38.1972,t*4.5+7.))*.45, crypt=smoothstep(.30,.62,vnoise(vec2(an*4.7746+1.,t*3.1+3.)));
  vec3 iris=uMe[5].rgb*mix(.42,1.75,thread)*mix(.74,1.08,crypt); iris=mix(iris*vec3(1.35,1.40,.92),iris,smoothstep(.0,.42,t+.18*(thread-.5))); iris*=mix(1.,.24,smoothstep(.72,1.02,q))*mix(.55,1.,smoothstep(0.,.10,t)); iris=mix(iris,vec3(.42,.45,.48),uMe[6].y*smoothstep(.74,.95,q)*.7);
  vec3 in_=mix(iris,vec3(.003),smoothstep(pup+.05,pup-.05,q)); float at=smoothstep(.96,1.07,mix(off/A,q,.35)); vec3 col=mix(in_,white,at);
  Surf s; s.ng=normalize(vN); s.albedo=vec3(0.); s.n=n; s.rough=mix(.055,.16,at); s.metal=0.; s.occ=mix(.35,1.,lid); s.thin=0.; s.soft=0.; airAt(vAt,s.ng,0.); s.sky=mix(uIndoor,1.,airKnown); vec3 gleam=vec3(0.), c=lightIt(s,vAt,V,gleam);
  // What falls in: over the white as on a ball, over the iris as into a dish, so that the far side of it lights up.
  vec3 dish=normalize(M*vec3(-p/sA*.85*(1.-at)+e.xy*at*.8,.62)), got=vec3(0.); { vec3 L=uSun; float nl=mix(max(dot(dish,L),0.)*1.35,clamp((dot(n,L)+.25)/1.25,0.,1.),at); got+=sunHere()*nl*castShade(vAt+L*.012+s.ng*.006,s.ng); }
  for(int i=0;i<LAMPS;i++){ if(!lampHere(i)) continue; vec3 l=uLampAt[i].xyz-vAt; float R=uLampAt[i].w,d2=dot(l,l); if(d2>=R*R) continue; vec3 L=l/sqrt(max(d2,1e-4)); got+=uLampTint[i]*lampWay(d2,R)*mix(max(dot(dish,L),0.)*1.35,clamp((dot(n,L)+.3)/1.3,0.,1.),at); }
  vec3 spark=vec3(0.);
  #ifndef OWNARM
  if(vGift.a>0.){ vec3 L=normalize(vGiver.xyz); got+=vGift.rgb*mix(max(dot(dish,L),0.)*1.35,clamp((dot(n,L)+.3)/1.3,0.,1.),at); spark=vGift.rgb*5.*smoothstep(.988,.997,dot(n,normalize(L+V)))*smoothstep(-.05,.12,up-el); }
  #endif
  float open=openly(s.sky); vec3 soft=page(mix(dish,n,at))*open; c+=col*got*mix(.3,1.,lid)+spark;
  // Somewhere there is always a window, a lit wall or a bright piece of sky, and an eye shows it.
  vec3 W=normalize(windowAt()+vec3(0.,.25,0.)), H=normalize(W+V); float glint=smoothstep(.9925,.9985,dot(n,H)); vec3 more=col*soft*lid+(along_(W)*2.6+page(vec3(0.,1.,0.))*.8)*open*glint*.42*smoothstep(-.05,.12,up-el);
  ambient=gleam+more; return c+more;
}
vec3 person(vec3 V,float dist,out vec3 ambient){
  int kind=int(vPart.x+.5); float close=1.-smoothstep(1.4,4.5,dist);
  if(kind==1) return eyeball(V,close,ambient);
  Surf s; s.ng=normalize(vN); if(!gl_FrontFacing) s.ng=-s.ng; s.n=s.ng; s.metal=0.; s.thin=0.; s.soft=.4; airAt(vAt,s.ng,0.); s.sky=mix(uIndoor,1.,airKnown);
  if(kind==2){ float t=vnoise3(vRest*420.); s.albedo=vec3(.62,.53,.40)*mix(.9,1.08,t)*mix(1.,.82,uMe[1].w); s.rough=.20; s.occ=vTint.x; vec3 c=lightIt(s,vAt,V,ambient)+s.albedo*given_(s.n,.5,vTint.x); ambient*=vTint.x; return c*vTint.x; }
  if(kind==3){ s.albedo=vec3(.36,.10,.085); s.rough=.26; s.occ=vTint.x; vec3 c=lightIt(s,vAt,V,ambient)+s.albedo*given_(s.n,.5,vTint.x); ambient*=vTint.x; return c*vTint.x; }
  vec2 g=vUv,gx=dFdx(g),gy=dFdy(g); vec3 px=dFdx(vAt),py=dFdy(vAt); float dens=max(vPart.y*.02,.05), foot=max(length(gx),length(gy));
  vec4 A=textureGrad(uMarks,vec3(g,0.),gx,gy),B=textureGrad(uMarks,vec3(g,1.),gx,gy),C=textureGrad(uMarks,vec3(g,2.),gx,gy); vec2 L0=complexion(g,gx,gy);
  float lips=smoothstep(.25,.75,A.r), nails=smoothstep(.4,.7,B.g), wet=C.b, palm=C.a, open=B.a*vTint.x, curve=vMore.x;
  // ---- color. The photographs say how light and how red; whose skin it is says the rest.
  vec3 tone=uMe[0].rgb; float pale=smoothstep(.04,.45,light_(tone)), l=mix(1.,L0.x,uMe[1].z), red=L0.y*uMe[1].z; vec3 col=tone*pow(vec3(l),vec3(.82,1.02,1.16))*exp(red*vec3(.34,-.36,-.22)*mix(.55,1.,pale));
  col=mix(col,tone*mix(vec3(1.35,1.18,1.05),vec3(1.10,.94,.90),pale),palm*mix(.75,.35,pale)); col*=mix(vec3(1.),vec3(1.10,.70,.68),C.g*uMe[3].x*mix(.45,1.,pale)); col*=mix(vec3(1.),vec3(.70,.50,.40),B.b*uMe[3].y);
  vec3 lip=uMe[2].rgb*mix(.72,1.12,l)*mix(1.,.82,smoothstep(.8,.4,open)); col=mix(col,lip,lips*uMe[2].w); col=mix(col,tone*vec3(1.10,.86,.80)+vec3(.05,.035,.03),nails*.55); col=mix(col,vec3(.42,.12,.10)*mix(.6,1.1,pale),wet*.62*(1.-lips));
  // ---- hair that is not there, or only just: a shaved scalp, a shadow on a jaw
  float bald=uMe[4].w, scalp=smoothstep(.40,.62,A.g)*smoothstep(bald-.16,bald+.10,1.-A.a), jaw=smoothstep(.02,.92,A.b); vec4 S=vec4(.5,.5,.75,.5); 
  float rel=0., fine=0.; vec2 slope=vec2(0.);
  #ifdef FINE
    vec2 m=g/dens; if(close>.01){ vec4 P=textureGrad(uDetail,vec3(m*104.,0.),gx/dens*104.,gy/dens*104.); float where_=mix(.55,1.15,smoothstep(.35,.75,vnoise3(vRest*38.)*.6+C.g*.5)); fine=close*mix(1.,.35,lips)*(1.-nails)*(1.-wet)*where_; slope+=(P.xy*2.-1.)*fine*mix(.17,.30,uMe[1].w); col*=mix(1.,P.z*1.3333,fine*.40); S=textureGrad(uDetail,vec3(m*38.,1.),gx/dens*38.,gy/dens*38.); }
    float e=max(foot,1./1024.),hx=complexion(g+vec2(e,0.),gx,gy).x,hy=complexion(g+vec2(0.,e),gx,gy).x; slope+=clamp(vec2(hx-L0.x,hy-L0.x)*dens/e*uMe[3].w*mix(1.,1.6,lips)*(1.-.85*smoothstep(.02,.35,A.g)),-.9,.9)*-1.;
  #endif
  float cut_=1.-S.z*1.3333; vec3 under=uHairs[0].rgb*.55; col=mix(col,mix(col*.62,under,mix(.55,.92,step(1.,uMe[7].x))),min(1.,scalp*uMe[7].x)); col=mix(col,col*vec3(.64,.62,.63)+uHairs[1].rgb*.08,jaw*uMe[3].z*.42); col=mix(col,uHairs[1].rgb*.55,jaw*uMe[3].z*cut_*close*.85); col=mix(col,uHairs[2].rgb*.7,smoothstep(.2,.8,C.r)*uMe[7].y);
  s.albedo=min(col,vec3(.92));
  // ---- shine: more on a nose and a forehead than on a cheek, most where it is wet
  float oil=clamp(.55+C.g*.35+curve*.25,0.,1.)*uMe[7].z*mix(.55,1.,pale); s.rough=mix(.62,.48,oil)+.04*(1.-pale); s.rough=mix(s.rough,mix(.42,.32,pale),lips*.8); s.rough=mix(s.rough,.24,nails); s.rough=mix(s.rough,.10,smoothstep(.3,.8,wet)*(1.-lips*.7)); s.rough+=(1.-close)*.02;
  vec3 T,W; runs(s.ng,px,py,gx,gy,T,W); vec3 n=normalize(s.ng-(T*slope.x+W*slope.y)); if(dot(n,V)<.02) n=normalize(n+V*(.04-dot(n,V))); s.n=n; s.rough=blunt(s.rough,n);
  s.occ=clamp(open,0.,1.); s.thin=vTint.z; return lightSkin(s,V,curve,oil,ambient);
}
`;

const CLOTH = /* glsl */`
uniform highp sampler2DArray uCloth; uniform vec4 uWear[${WEAR}], uTrim[${WEAR}], uStuff[${WEAR}], uFeel[${WEAR}], uMark[${WEAR}], uInk[${WEAR}];
#ifndef OWNARM
const vec2 GUS[23]=vec2[23](vec2(.72,.80),vec2(.44,1.),vec2(.14,.85),vec2(.02,.5),vec2(.14,.15),vec2(.44,0.),vec2(.74,.16),vec2(.74,.46),vec2(.46,.46),vec2(1.06,1.),vec2(1.06,.28),vec2(1.22,.03),vec2(1.48,.03),vec2(1.64,.28),vec2(1.64,1.),vec2(2.58,.84),vec2(2.34,1.),vec2(2.06,.90),vec2(2.06,.66),vec2(2.54,.42),vec2(2.56,.16),vec2(2.30,0.),vec2(1.98,.15));
/* What is knitted, woven or sewn into it: bands round body and sleeves, stripes down a leg, a name on a pocket, tape that shines, a sock that is not like the other. */
vec3 marked(vec3 col,int i,inout float rough){ vec4 K=uMark[i]; vec3 ink=uInk[i].rgb; float h=vTint.z;
  if(K.x<1.5){ float t=(h-K.y)/K.z,n=clamp(floor(t+.5),0.,K.w-1.),e=fwidth(t)*.7+.02; return mix(col,ink,1.-smoothstep(.27-e,.27+e,abs(t-n))); }
  if(K.x<2.5){ vec2 q=vRest.xz-vec2(vRest.x>0.?K.y:-K.y,K.w); float a=atan(q.x,q.y)*K.z/6.2831853,e=K.z/6.2831853*length(fwidth(vRest))/max(length(q),.03)+.02; a=abs(fract(a)-.5); return mix(col,ink,(1.-smoothstep(.10-e,.10+e,a))*.85*(1.-smoothstep(.3,.9,e))); }
  if(K.x<3.5){ vec2 p=(vRest.xy-K.yz)/K.w; float edge=length(p/vec2(2.45,1.18)); if(vRest.z<0.||edge>1.04) return col; float d=9.; p+=vec2(1.30,.5); for(int j=0;j<22;j++){ if(j==8||j==14) continue; vec2 a=GUS[j],b=GUS[j+1]-a,q=p-a; d=min(d,length(q-b*clamp(dot(q,b)/dot(b,b),0.,1.))); } float e=length(fwidth(p))*.6+.02; rough=.8; return mix(col,mix(vec3(.60,.54,.42),ink,max(1.-smoothstep(.095-e,.095+e,d),smoothstep(.90-e,.90+e,edge))),1.-smoothstep(1.-e*.5,1.+e*.5,edge)); }
  if(K.x<4.5){ float e=fwidth(h)+.002,b=min(abs(h-.33),abs(h-.60)); float a=1.-smoothstep(.034-e,.034+e,b); float x=abs(vRest.x),f=fwidth(vRest.x)+.0006; a=max(a,step(.60,h)*(1.-smoothstep(.014-f,.014+f,abs(x-.098)))); rough=mix(rough,.36,a); return mix(col,ink*(.92+.08*sin((vRest.x+vRest.y+vRest.z)*900.)),a); }
  return vRest.x>0.?col:ink; }
#endif
vec3 garment(vec3 V,float dist,out vec3 ambient){
  int i=int(vPart.y+.5); vec4 C=uWear[i],T=uTrim[i],S=uStuff[i],F=uFeel[i]; float close=1.-smoothstep(2.2,7.,dist);
  Surf s; s.ng=normalize(vN); bool back=!gl_FrontFacing; if(back) s.ng=-s.ng; s.metal=0.; s.thin=0.; s.soft=S.w; airAt(vAt,s.ng,0.); s.sky=mix(uIndoor,1.,airKnown);
  vec2 g=vUv,gx=dFdx(g),gy=dFdy(g); vec3 px=dFdx(vAt),py=dFdy(vAt); vec4 m=textureGrad(uCloth,vec3(g,C.w),gx,gy); float two=smoothstep(.35,.65,m.a), light=m.z*2.;
  #ifdef OWNARM
  two=vTint.z;
  #endif
  vec2 slope=(m.xy*2.-1.)*vec2(1.,-1.)*1.06;
  vec3 col=mix(C.rgb,T.rgb,two); s.rough=mix(F.x,abs(T.w),two);
  #ifndef OWNARM
  if(uMark[i].x>.5){ vec3 dye=marked(col,i,s.rough); col=mix(dye,col,two); }
  #endif
  s.metal=two*step(T.w,0.); if(F.y<0.) s.metal=max(s.metal,1.-two); float used=S.z;
  // Creases hold their color and their dirt. What sticks out has been rubbed.
  float ridge=smoothstep(1.02,1.45,light)*used, dell=smoothstep(.95,.45,light); col*=mix(1.,clamp(light,.35,1.5),.82); col=mix(col,col*1.35+vec3(.012,.011,.010),ridge*.55*(1.-two)); 
  #ifdef FINE
    if(F.z>=0.){ vec2 q=g*S.y*F.w,qx=gx*S.y*F.w,qy=gy*S.y*F.w; vec4 P=textureGrad(uDetail,vec3(q,F.z),qx*1.7,qy*1.7); float k=close*(1.-two*.8); /* rows of stitches finer than a few pixels would make bands of their own */ if(F.z!=4.&&F.z!=6.) k*=1.-smoothstep(1.,2.,.5*log2(max(max(dot(qx,qx),dot(qy,qy)),1e-12))+8.77); slope+=(P.xy*2.-1.)*abs(F.y)*k; col*=mix(1.,P.z*1.3333,k*.85); s.rough+=(.5-P.w)*.12*k; }
  #endif
  float broad=vnoise3(vRest*vec3(7.,5.,7.)+vTint.w*40.); col*=mix(1.,.90+.20*broad,.5+.5*used); // nothing is one color all over
  { float low=smoothstep(.16,.0,vTint.y)*used; col=mix(col,col*vec3(.72,.66,.58)+vec3(.010,.008,.005),low*(.35+.65*vnoise3(vRest*31.))*.7); }
  vec3 A,B; runs(s.ng,px,py,gx,gy,A,B); if(back) slope*=.5; vec3 n=normalize(s.ng*sqrt(max(1.-dot(slope,slope),.09))+A*slope.x+B*slope.y); float shut=1.;
  #ifdef OWNARM
  if(!back&&two<.5) sewn(n,col,shut,px,py);
  #endif
  s.albedo=col; if(dot(n,V)<.02) n=normalize(n+V*(.04-dot(n,V))); s.n=n; s.rough=blunt(clamp(s.rough,.12,1.),n);
  s.occ=max(clamp(vTint.x*shut*mix(1.,smoothstep(.15,.95,light),.75),0.,1.)*(back?.72:1.),back?.30:.09);
  vec3 c=lightIt(s,vAt,V,ambient);
  #ifndef OWNARM
  c+=s.albedo*(1.-s.metal)*given_(s.n,.35,s.occ);
  #endif
  // The nap of wool and brushed cotton catches light along its edge.
  float nv=max(dot(s.n,V),0.), nap=S.w*pow(1.-nv,3.)*(1.-s.metal)*(1.-two); vec3 fuzz=(page(s.n)*openly(s.sky)*.55+sunHere()*clamp(dot(s.ng,uSun)*.5+.35,0.,1.)*.10)*mix(vec3(light_(col)),col,.7)*nap*s.occ*1.5; ambient+=fuzz; return c+fuzz;
}
`;

const HAIRS = /* glsl */`
uniform sampler2D uHair;
/** A hair is a thin glossy tube: it shines in a line across its length, once off its skin and once, colored, from within. */
float strand(vec3 T,vec3 H,float p){ float d=dot(T,H); return smoothstep(-1.,0.,d)*pow(max(1.-d*d,0.),p*.5); }
vec3 locks(vec3 V,float dist,out vec3 ambient,out float cover){
  vec2 h=texture(uHair,vUv).rg; float open=vTint.x,t=vTint.y,chance=vTint.w; bool shell=vPart.x>4.5; vec4 C=uHairs[int(vPart.y+.5)];
  // where a lock begins and ends it has fewer hairs, not half a hair
  bool brow=vPart.y>1.5; float fuzzy=brow?mix(.46,.20,smoothstep(.35,1.8,dist)):.5, few=1.; cover=h.r; if(shell&&vPart.y<.5) cover=max(cover,smoothstep(.62,.92,vTint.z)); /* a whole head of hair has no holes in it */ bool coil=vPart.y<1.5&&(vUv.y>.5&&vUv.y<.75&&vUv.x<.25||vUv.y>.75&&vUv.x>.25&&vUv.x<.5); if(vTint.z<.62&&!brow){ float n=vUv.x*(shell?860.:760.)*exp2(floor(clamp(log2(.36/max(fwidth(vUv.x)*800.,1e-5)),-3.,5.))), w=abs(fract(n)*2.-1.), soft_=smoothstep(.35,.9,fwidth(n)); few=mix(clamp((vTint.z*1.9-hash12(vec2(floor(n),chance*41.)))*4.-w+.5,0.,1.),min(1.,vTint.z*1.7),soft_); }
  #ifdef ROUGHLY
    if(min(cover,few)<.42) discard; cover=1.;
  #else
    if(uSoft<.5){ if(min(cover,few)<.5) discard; cover=1.; } else { cover=clamp((cover-fuzzy)/max(fwidth(h.r),brow?mix(.62,.80,smoothstep(.35,1.8,dist)):.22)+.5,0.,1.)*few*(brow?.88:1.); if(cover<.05) discard; }
  #endif
  Surf s; s.ng=normalize(vN); { float k=dot(s.ng,V); if(k<.05) s.ng=normalize(s.ng+V*(.05-k)); } airAt(vAt,s.ng,0.); s.sky=mix(uIndoor,1.,airKnown); vec3 T=normalize(vAlong-s.ng*dot(vAlong,s.ng)*.35), n=s.ng; float furrow;
  { float u=vUv.x*(shell?96.:80.)+chance*17., w=t*2.1+chance*9., near_=1.-smoothstep(2.,9.,dist); float a0=vnoise(vec2(u-.35,w)),a1=vnoise(vec2(u+.35,w)),b0=vnoise(vec2(u*3.1-.4,w*1.7+5.)),b1=vnoise(vec2(u*3.1+.4,w*1.7+5.)); furrow=mix(.5,(a0+a1)*.34+(b0+b1)*.16,near_); n=normalize(n+normalize(cross(n,T))*((a1-a0)*1.05+(b1-b0)*.50)*near_); { float k=dot(n,V); if(k<.03) n=normalize(n+V*(.03-k)); } }
  // No two hairs are the same, and some have gone gray before the others.
  // A hair is far thinner than a point of the screen even at arm's length: the closer the eye, the more strands there are, and none is ever a bar.
  float each=.5,gone=C.w,grain=1.; if(brow){ furrow=.62; each=hash12(vec2(floor(h.g*19.),chance*13.)); }
  else { float base=vUv.x*(shell?1500.:1150.), w=fwidth(base), L=clamp(log2(.40/max(w,1e-5)),0.,6.), o=floor(L), b=smoothstep(.15,.85,L-o), n0=base*exp2(o), n1=n0*2., far_=smoothstep(.35,1.05,w), calm=1./(1.+L*.45); vec2 k0=vec2(floor(n0),chance*31.+3.),k1=vec2(floor(n1),chance*31.+3.);
    each=mix(hash12(floor(k0*vec2(.3334,1.))),hash12(floor(k1*vec2(.3334,1.))),b); each=mix(each,.5,far_*.5); each=.5+(each-.5)*mix(calm,1.,.4); vec2 mid_=vec2(.5)-abs(fract(vec2(n0,n1))-.5), thread=smoothstep(vec2(.02),vec2(.42),mid_)*vec2(smoothstep(.30,.62,vnoise(vec2(n0*.31,t*5.+chance*11.))),smoothstep(.30,.62,vnoise(vec2(n1*.31,t*5.+chance*11.)))); float g=mix(step(hash12(k0*vec2(1.7,1.)),C.w)*thread.x,step(hash12(k1*vec2(1.7,1.)),C.w)*thread.y,b); gone=mix(C.w+(g-C.w)*calm*mix(.16,.42,smoothstep(.10,.55,C.w)),C.w,far_); /* one gray hair is far thinner than this, so it only tints */
    grain=1.+(mix(vnoise(vec2(n0,t*6.+chance*7.)),vnoise(vec2(n1,t*6.+chance*7.)),b)-.5)*.72*(1.-far_)*mix(calm,1.,.35); h.g=mix(mix(.62,h.g,.42),h.g,smoothstep(.12,.50,fwidth(vUv.x)*1024.)); }
  vec3 col=C.rgb*mix(.84,1.16,each)*mix(.55,1.35,h.g)*mix(.62,1.22,furrow)*grain; col=mix(sqrt(col),sqrt(vec3(.40,.385,.365)*mix(.75,1.15,h.g)),gone*.88); col*=col; col*=mix(.84,1.10,smoothstep(.1,.95,t));
  float shine=brow?.12:coil?.20:1.; /* coils send the light every way, so there is no line of it */ float deep=mix(.34,1.,smoothstep(.0,.85,open))*mix(.66,1.10,furrow); vec3 c=vec3(0.),fill=vec3(0.); float shift=(h.g-.5)*.34+(each-.5)*.12; vec3 T1=normalize(T-n*(.10+shift)),T2=normalize(T+n*(.13-shift)),tint=mix(vec3(light_(col)),col,1.)*1.0; vec3 body=col;
  { vec3 L=uSun,sun=sunHere(); float shade=castShade(vAt+L*.02+n*.01,n)*smoothstep(-.62,-.12,dot(s.ng,L)); if(shade>0.){ float nl=dot(n,L),tl=dot(T,L),d=mix(sqrt(max(1.-tl*tl,0.))*smoothstep(-.55,.35,nl),clamp((nl+.38)/1.38,0.,1.),.55); vec3 H=normalize(L+V); float lit=smoothstep(-.25,.25,nl); c+=sun*shade*(body*d+(vec3(.045)*strand(T1,H,95.)+tint*.36*strand(T2,H,26.))*lit*shine*mix(.35,1.,h.g)); { float rim=1.-max(dot(s.ng,V),0.); c+=sun*shade*body*pow(clamp(dot(-V,L),0.,1.),5.)*rim*rim*rim*2.2*shine; } } }
  for(int i=0;i<LAMPS;i++){ if(!lampHere(i)) continue; vec3 l=uLampAt[i].xyz-vAt; float R=uLampAt[i].w,d2=dot(l,l); if(d2>=R*R) continue; vec3 L=l/sqrt(max(d2,1e-4)),e=uLampTint[i]*lampWay(d2,R); float nl=dot(n,L),tl=dot(T,L),d=mix(sqrt(max(1.-tl*tl,0.))*smoothstep(-.55,.35,nl),clamp((nl+.38)/1.38,0.,1.),.55); vec3 H=normalize(L+V); c+=e*(body*d+(vec3(.040)*strand(T1,H,60.)+tint*.30*strand(T2,H,18.))*smoothstep(-.25,.25,nl)*shine*mix(.35,1.,h.g)); fill+=e; }
  c+=body*given_(n,.45,1.);
  float o=openly(s.sky); vec3 up=normalize(n+vec3(0.,.0,0.)), W=windowAt(), HW=normalize(W+V); vec3 round_=page(up); round_=mix(vec3(light_(round_)),round_,.62); /* a blue sky does not make gray hair blue */ ambient=(body*(round_*o+fill*.05)+o*along_(W)*(vec3(.030)*strand(T1,HW,34.)+tint*.20*strand(T2,HW,14.))*smoothstep(-.4,.5,dot(n,W))*shine*mix(.35,1.,h.g))*mix(.30,1.,deep);
  return c*deep+ambient;
}
`;

const FRAG = (coat: Coat) => {
  const own = coat === 'own', arm = own || coat === 'sleeve', skin = coat === 'skin' || coat === 'all' || own, cloth = coat === 'cloth' || coat === 'all' || coat === 'sleeve', hair = coat === 'hair' || coat === 'all';
  return `${lightSource()}
${HEAD}
#define ${coat === 'all' ? 'ROUGHLY' : 'FINE'}
${skin || hair ? 'uniform vec4 uHairs[4];' : ''}
#ifdef FINE
uniform highp sampler2DArray uDetail;
#endif
${hair ? 'varying vec3 vAlong;' : ''}${arm ? 'varying vec3 vWas;\nvec3 given_(vec3 n,float soft,float occ){ return vec3(0.); }' : CARD_FRAG}
${skin ? SKIN : ''}${own ? OWN_SKIN : ''}${coat === 'sleeve' ? OWN_CLOTH : ''}${cloth ? CLOTH : ''}${hair ? HAIRS : ''}
void main(){
  cut(); float dist=distance(vAt,cameraPosition), gone=uGone; /* less than nothing: only where the other shape of the same person is not */ if(uGone<0.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=-uGone) discard; if(uShy>0.) gone=max(gone,1.-smoothstep(uShy*.62,uShy,dist)); if(gone>.004&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<gone) discard;
  vec3 V=normalize(cameraPosition-vAt), soft=vec3(0.), c; float cover=-1.;
  ${coat === 'all' ? 'if(vPart.x<3.5) c=person(V,dist,soft); else if(vPart.x<5.5){ c=locks(V,dist,soft,cover); cover=-1.; } else c=garment(V,dist,soft);' : own ? 'c=ownHand(V,dist,soft);' : skin ? 'c=person(V,dist,soft);' : cloth ? 'c=garment(V,dist,soft);' : 'c=locks(V,dist,soft,cover);'}
  if(cover>.02&&cover<.98) cover=clamp(cover+(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5)*.24,0.,1.); // four steps of cover would show as bands
  c=mix(c,uAccent.rgb*(light_(c)*2.+.1),uAccent.a)+uAccent.rgb*uLift; gl_FragColor=handOn(c,soft,vAt,cameraPosition,cover);
}`;
};

/** One coat for one person. Uniforms that are theirs alone come from outside, and all their coats share them. */
export function coat(kind: Coat, lines: number, mine: Record<string, IUniform>): ShaderMaterial {
  const m = new ShaderMaterial({ vertexShader: VERT(lines), fragmentShader: FRAG(kind), lights: true, side: kind === 'skin' || kind === 'own' ? FrontSide : DoubleSide, uniforms: { ...townLight(), ...card, ...mine }, defines: kind === 'hair' || kind === 'all' ? { HAIR: 1 } : kind === 'own' || kind === 'sleeve' ? { OWNARM: 1 } : {} });
  if (kind === 'hair') m.alphaToCoverage = true; m.name = 'person ' + kind; return m;
}
/** What they look like to the sun. */
export function shadowCoat(mine: Record<string, IUniform>): ShaderMaterial {
  return new ShaderMaterial({ side: DoubleSide, uniforms: mine, vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 aPart,aTint; attribute vec2 aUv; varying vec2 vUv; varying vec2 vHair;
void main(){ vec3 transformed=position; 
#include <skinbase_vertex>
#include <skinning_vertex>
gl_Position=projectionMatrix*(modelViewMatrix*vec4(transformed,1.)); vUv=aUv; float k=floor(aPart.x*255.+.5); vHair=vec2(k>3.5&&k<5.5?1.:0.,aTint.z); }`, fragmentShader: `#include <common>
#include <packing>
uniform sampler2D uHair; varying vec2 vUv; varying vec2 vHair;
void main(){ if(vHair.x>.5&&min(texture(uHair,vUv).r,vHair.y*1.4)<.45) discard; gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }` });
}
