// One material for the whole town. Every corner of every shape says what it is
// made of; what that looks like comes from the scans (surfaces.ts, matter.ts)
// and from how old, how worn and how damp it is. A street of houses is a
// single draw call.
import { BufferAttribute, BufferGeometry, DoubleSide, FrontSide, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, Vector4 } from 'three';
import { around, pool } from './around.ts';
import { bounced } from './bounce/bounce.ts';
import { CLOUDS, COMMON, LIGHT, MATTER } from './glsl.ts';
import { look, OUT_COUNT } from './look.ts';
import { matter } from './matter.ts';
import type { Mesh } from './kit.ts';

/**
 * A spray of leaves shows its broad side to whoever looks. It keeps its foot and turns round its twig; and a twig that points
 * straight at the eye is bent aside a little. `q` is how far this corner is out from the twig, and in w how far along it, with
 * the sign of the side it is on; `o` is the way the twig goes (Kit.spray writes them down). `V` is the way to the eye.
 */
export const TURN = /* glsl */`
bool turns(float id,vec4 q){ return id>70.5&&int(id+.5)%16==7&&q.w!=0.; }
vec3 broad(vec3 at,vec4 q,vec2 o,mat3 m,vec3 V){
  float a=abs(q.w)-.001; vec3 d=vec3(o,1.-abs(o.x)-abs(o.y)); if(d.z<0.) d.xy=(1.-abs(d.yx))*vec2(d.x<0.?-1.:1.,d.y<0.?-1.:1.);
  d=normalize(m*d); V=normalize(V); vec3 out_=m*q.xyz,e=normalize(d-V*dot(d,V)*.5),s=cross(e,V); float l=length(s),b=sign(q.w)*length(out_);
  return at-out_-d*a+e*a+(l>1e-3?s/l*b:out_);
}`;
export const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aColor, aAux, aEdge, aMore;
attribute vec2 aUv;
#ifdef USE_INSTANCING
attribute vec4 aTint;
#endif
uniform float uTime, uStill;
uniform vec3 uWind;
uniform highp sampler2D uKinds;
varying vec4 vPaint; varying vec3 vAt, vOwn, vN; varying vec4 vSurf, vEdge, vMore; varying vec2 vGrain;
// The same place as vAt, but never past the edge of what is drawn. A ledge thinner than a pixel would otherwise ask for the light on the far side of the wall behind it.
centroid varying vec3 vHere;
#ifdef LEAVES
${TURN}
#endif
void main(){
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef USE_INSTANCING
    transformed=(instanceMatrix*vec4(transformed,1.)).xyz;
    objectNormal=mat3(instanceMatrix)*objectNormal;
  #endif
  vec4 worldPosition=modelMatrix*vec4(transformed,1.);
  #ifdef LEAVES
    if(turns(aAux.x*255.,aEdge)) worldPosition.xyz=broad(worldPosition.xyz,aEdge*32.767,aMore.xz*2.-1.,mat3(modelMatrix),cameraPosition-worldPosition.xyz);
  #endif
  float loose=aAux.z;
  if(loose>.003){
    float t=uTime*(1.-uStill);
    vec3 w=worldPosition.xyz;
    float gust=.55+.45*sin(t*.37+w.x*.021+w.z*.017);
    float a=sin(t*1.7+w.x*.9+w.z*.6)+.5*sin(t*3.1+w.x*2.3-w.z*1.4+w.y);
    worldPosition.xyz+=uWind*(a*.055+.05)*loose*loose*gust*3.2;
    worldPosition.y-=abs(a)*.02*loose;
  }
  #ifdef CLEAR
    // The light round a flame is never smaller to the eye than the moon is, however far off it hangs.
    if(aAux.z>.02&&aAux.y<.45) worldPosition.xyz+=normalize(mat3(modelMatrix)*objectNormal)*max(0.,distance(worldPosition.xyz,cameraPosition)*.0042-.07);
  #endif
  gl_Position=projectionMatrix*(viewMatrix*worldPosition);
  vPaint=aColor;
  int id=int(aAux.x*255.+.5);
  #ifdef USE_INSTANCING
    // A negative fourth component restricts the dye to one material.
    if(aTint.w>=0.||aTint.w==-float(id)) vPaint.rgb*=aTint.rgb;
  #endif
  vAt=worldPosition.xyz; vHere=vAt; vOwn=position; vN=normalize(mat3(modelMatrix)*objectNormal); vSurf=aAux; vEdge=aEdge*32.767; vMore=aMore;
  vSurf.x=float(id);
  #ifdef CAST
    if(id==19) gl_Position=vec4(0.,0.,2.,1.); // the sun goes through a window
  #endif
  // Some patterns run down each part. Bricks and shingles run level round the house, and the ground lies where it lies.
  float how=texelFetch(uKinds,ivec2(id*6,0),0).w; vec3 on=normalize(objectNormal);
  if(how<.5){ int m=id&15; vGrain=aUv; if(m<3||m==5||m==14) vGrain.y+=aMore.y*7.31; }
  else if(how<1.5&&abs(on.y)<.985){ vec3 t=normalize(cross(vec3(0.,1.,0.),on)); vGrain=vec2(dot(t,transformed),dot(cross(on,t),transformed)); }
  else vGrain=transformed.xz*vec2(1.,-1.);
}`;

const FRAG = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${COMMON}
${CLOUDS}
${MATTER}
${LIGHT}
uniform float uCave;
uniform float uIndoor, uGlow, uWet, uLift; uniform vec4 uAccent, uOutAt[${OUT_COUNT}]; uniform vec3 uOutBy[${OUT_COUNT}];
varying vec4 vPaint; varying vec3 vAt, vOwn, vN; varying vec4 vSurf, vEdge, vMore; varying vec2 vGrain;
// The same place as vAt, but never past the edge of what is drawn. A ledge thinner than a pixel would otherwise ask for the light on the far side of the wall behind it.
centroid varying vec3 vHere;
// A jump in both coordinates can send a whole quad to the coarsest
// mip under anisotropic filtering, even with textureGrad. Keep the
// even and odd samples separate so only the invisible one ever jumps.
void groundSamples(float w,out vec2 ta,out vec2 tb,out float shift){
  float even=floor((w+1.)*.5)*2., odd=floor(w*.5)*2.+1.;
  shift=smoothstep(.25,.75,abs(w-even));
  ta=sin(vec2(3.,7.)*even)*3.7; tb=sin(vec2(3.,7.)*odd)*3.7;
}
/** A room nobody will ever stand in, seen through its window. e is where on the window, h half its size, d the way in: across, up and away from the street. Its walls, its lamp and whatever stands about in it go by the dice. */
vec3 parlor(vec2 e,vec2 h,vec3 d,vec3 s,float dice,float on,vec3 lampC,vec3 day,vec3 sun){
  vec4 z=fract(dice*vec4(7.13,13.71,29.37,53.91)+vec4(.11,.37,.71,.93)); float left=-h.x-.45-1.7*z.x, right=h.x+.45+1.7*z.y, low=-max(h.y+.55,1.42), top=max(h.y+.30,.92), deep=2.7+1.5*z.z;
  d.z=max(d.z,.02); float tx=((d.x>0.?right:left)-e.x)/(abs(d.x)<1e-4?1e-4:d.x), ty=((d.y>0.?top:low)-e.y)/(abs(d.y)<1e-4?1e-4:d.y), tz=deep/d.z, t=min(tx,min(ty,tz)); vec3 p=vec3(e,0.)+d*t, n, c;
  float k=z.w*5.; vec3 wall=k<1.?vec3(.60,.52,.38):k<2.?vec3(.36,.43,.38):k<3.?vec3(.55,.38,.30):k<4.?vec3(.34,.42,.48):vec3(.64,.60,.51);
  if(t==tz){ n=vec3(0.,0.,-1.); c=wall; float q=mix(left,right,.24+.2*z.x); vec2 f=abs(p.xy-vec2(q,.22+.12*z.y))-vec2(.24+.1*z.z,.17+.1*z.x); float m=max(f.x,f.y); c=mix(c,m<-.035?mix(vec3(.62,.58,.48),wall.brg*.5,step(.5,fract(p.x*3.7+p.y*2.9+z.w))):vec3(.10,.06,.035),step(m,0.)); float w=right-.28-p.x; if(w>0.&&w<.86&&p.y<low+2.04) c=w<.07||w>.79||p.y>low+1.97?vec3(.52,.48,.40):vec3(.30,.20,.12)*(.8+.4*step(.3,abs(fract((p.y-low)*1.05)-.5)*2.)); }
  else if(t==tx){ n=vec3(d.x>0.?-1.:1.,0.,0.); c=wall*.94; float u=p.z-deep*.55; if(z.y>.4&&abs(u)<.55&&p.y<low+1.75){ float v=fract((p.y-low)*2.9), b=hash12(floor(vec2(u*21.,(p.y-low)*2.9))+dice*17.); c=v<.12||abs(u)>.51?vec3(.20,.12,.07):v<.55+.4*b?mix(vec3(.30,.13,.09),vec3(.16,.24,.27),step(.45,b))*(.6+.8*fract(b*7.)):vec3(.045,.032,.022); } }
  else { n=vec3(0.,d.y>0.?-1.:1.,0.); c=d.y>0.?vec3(.66,.63,.55):vec3(.27,.165,.09)*(.86+.28*hash12(vec2(floor(p.x*7.),dice))); if(d.y<0.){ vec2 r=(p.xz-vec2((left+right)*.5,deep*.52))/vec2(1.15,.85); float m=dot(r,r); c=mix(c,mix(vec3(.38,.13,.09),vec3(.42,.34,.20),step(.66,m)*step(m,.84)),step(m,1.)); } }
  if(p.y<low+.13&&n.y==0.) c=vec3(.50,.46,.38);
  // Something to sit at, and the lamp on it.
  vec3 at=vec3(mix(left+.75,right-.75,.25+.5*z.x),low+.74,1.15+.7*z.y), half_=vec3(.62,.03,.42), a=(at-half_-vec3(e,0.))/d, b=(at+half_-vec3(e,0.))/d, u0=min(a,b), u1=max(a,b); float near=max(u0.x,max(u0.y,u0.z)), far=min(u1.x,min(u1.y,u1.z)); if(near<far&&near>0.&&near<t){ t=near; p=vec3(e,0.)+d*t; n=u0.y>=max(u0.x,u0.z)?vec3(0.,-sign(d.y),0.):vec3(0.,0.,-1.); c=vec3(.30,.18,.095); }
  for(int i=0;i<2;i++){ vec3 g=vec3(at.x+(i==0?-.46:.46),0.,at.z-.2); float v=g.z/d.z; vec2 q=e+d.xy*v; if(v<t&&abs(q.x-g.x)<.028&&q.y<at.y&&q.y>low){ t=v; p=vec3(q,g.z); n=vec3(0.,0.,-1.); c=vec3(.22,.13,.07); } }
  vec3 L=vec3(at.x-.3+.6*z.w,at.y+.44,at.z); float v=L.z/d.z; vec2 q=e+d.xy*v-L.xy; float shade=0.; if(v<t){ if(abs(q.y)<.12&&abs(q.x)<.155-.42*(q.y+.12)*.5) shade=1.; else if(q.y<0.&&q.y>-.42&&abs(q.x)<.02+.05*smoothstep(-.34,-.42,q.y)){ p=vec3(e,0.)+d*v; n=vec3(0.,0.,-1.); c=vec3(.42,.29,.12); } }
  // The day comes in by the window and goes no further than it has to. So does the sun.
  float size=h.x*h.y*4.; vec3 light=day*size/(size+3.6*(p.z*p.z*.55+dot(p.xy,p.xy)*.25+.35))*(.62+.38*max(-n.z,0.)+.25*max(n.y,0.));
  if(s.z<-.02){ vec2 w=p.xy+s.xy*(p.z/-s.z); vec2 i=smoothstep(h,h-.05,abs(w)); light+=sun*i.x*i.y*max(dot(n,vec3(s.xy,s.z)),0.); }
  vec3 l=L-p; float d2=dot(l,l); light+=lampC*on*(1.25*(max(dot(n,l/sqrt(d2+1e-4)),0.)*.8+.2)/(d2+.35)+.10);
  return mix(c*light,mix(vec3(.62,.55,.42)*light+lampC*on*1.9,vec3(1.,.93,.80)*lampC*on*3.1,smoothstep(.13,.0,abs(q.x))*smoothstep(.14,-.06,q.y)),shade);
}
void main(){
  /*first*/
  int id=int(vSurf.x+.5), m=id&15;
  vec3 eye=cameraPosition, V=normalize(eye-vAt); float dist=length(eye-vAt);
  Surf s; s.ng=normalize(vN);
  #ifdef DOUBLE_SIDED
    if(!gl_FrontFacing) s.ng=-s.ng;
  #endif
  s.n=s.ng; s.thin=0.; s.soft=0.; airAt(vHere,s.ng,abs(vMore.w-.502)<.01?2.:step(.75,vSurf.w)); s.sky=vSurf.w*mix(uIndoor,1.,airKnown); s.occ=vPaint.a;
  vec3 tint=pow(vPaint.rgb,vec3(2.2));
  known=smoothstep(.994,.998,dot(normalize(vPaint.rgb+1e-4),vec3(.9536,.2702,.1313)));
  { // Nothing dyed, painted or grown is as pure as a number. The bell cord comes close.
    float hi=max(tint.r,max(tint.g,tint.b)), sat=1.-min(tint.r,min(tint.g,tint.b))/max(hi,1e-4), lid=m==1&&(id<16||id>32)?.60:.68; if(sat>lid) tint=mix(hi-(hi-tint)*((lid+(sat-lid)*.42)/sat),tint,known*.75); }
  s.albedo=tint;
  vec4 k0=kind(id,0),k1=kind(id,1),k2=kind(id,2),k3=kind(id,3),k4=kind(id,4),k5=kind(id,5);
  s.rough=k2.x; s.metal=k2.w;
  vec3 px=dFdx(vAt),py=dFdy(vAt); vec2 g=vGrain,gx=dFdx(g),gy=dFdy(g); float foot=max(length(gx),length(gy));
  vec3 ox=dFdx(vOwn),oy=dFdy(vOwn),face=normalize(cross(ox,oy)+1e-12);
  vec2 wall=abs(face.y)>.7?vOwn.xz:vec2(abs(face.x)>abs(face.z)?vOwn.z:vOwn.x,vOwn.y);
  bool land=m==11&&k0.w>1.5; float age=land?.6:vMore.x*3.3, dice=vMore.y, coat=1.;

  // The top of it.
  vec4 A,B; vec2 r0=k0.yz,ta=vec2(0.),tb=ta; vec3 grunge; float shift=0.;
  if(k0.w>1.5){ // the ground never shows the same yard twice
    groundSamples(vnoise(vAt.xz*.21)*5.+vnoise(vAt.xz*.9)*1.4,ta,tb,shift);
  }
  if(land){ // Whatever lies on top gets thin before it stops: clump by clump, tuft by tuft, crumb by crumb. Neither the part it belongs to nor its dice have a say in that, so there is no seam where two of them meet.
    vec2 q=g*.29; vec4 k=mix(textureGrad(uMatA,vec3(q+ta*.37,36.),gx*.29,gy*.29),textureGrad(uMatA,vec3(q+tb*.37,36.),gx*.29,gy*.29),shift); grunge=k.rgb;
    if(k1.x>=0.){ float w=clamp((vMore.x-k4.x)*k3.w,0.,1.), far=clamp(log2(sqrt(length(gx)*length(gy))*150.)*.24,0.,1.), soft=mix(.07,.30,far); w=clamp(w+(vnoise(g*.71+3.)-.5)*1.5*w*(1.-w),0.,1.); float e=mix(-soft,1.+soft,w); coat=mix(smoothstep(e-soft,e+soft,k.a),1.-w,smoothstep(.45,1.,far)); }
  } else grunge=textureGrad(uMatA,vec3(wall*.29+dice,36.),vec2(length(ox)*.29,0.),vec2(0.,length(oy)*.29)).rgb;
  #define STRIP(T,l,r) mix(textureGrad(T,vec3(g*r+ta,l),gx*r,gy*r),textureGrad(T,vec3(g*r+tb,l),gx*r,gy*r),shift)
  if(k0.w<1.5){ A=textureGrad(uMatA,vec3(g*r0,k0.x),gx*r0,gy*r0); B=textureGrad(uMatB,vec3(g*r0,k0.x),gx*r0,gy*r0); } else if(coat>.004){ A=STRIP(uMatA,k0.x,r0); B=STRIP(uMatB,k0.x,r0); } else { A=vec4(.5); B=vec4(.5); }
  if(land) coat=clamp(coat+(B.w-.5)*2.4*coat*(1.-coat),0.,1.);
  vec3 how=A.rgb*A.rgb*4.; vec2 slope=(B.xy*2.-1.)*k2.z; float rough=s.rough+(B.z-.5)*k2.y, high=B.w, rise=k5.z*k2.z*k2.z;
  float blurry=clamp(log2(foot*r0.x*512.)*.22,0.,1.);
  // Up close there is always something finer. It comes in where the sheet itself has nothing more to say.
  float close=smoothstep(1.15,.30,foot*r0.x*float(textureSize(uMatA,0).x));
  if(close>.01&&coat>.004&&m!=3&&m!=4){ vec2 q=g*r0*5.7+.31; vec4 f=textureGrad(uMatB,vec3(q,k0.x),gx*r0*5.7,gy*r0*5.7); slope+=(f.xy*2.-1.)*k2.z*.55*close; how*=1.+(f.w-.5)*.22*close; }
  s.albedo*=how;

  // Every edge has been knocked, leaned on and painted over.
  vec2 bend=vec2(0.); float rim=0.; vec3 ET=vec3(0.),EB=vec3(0.);
  if(vEdge.z>.0005){
    vec2 e=vEdge.xy,ex=dFdx(e),ey=dFdy(e),d=max(vEdge.zw-abs(e),0.),each=max(vec2(length(vec2(ex.x,ey.x)),length(vec2(ex.y,ey.y))),1e-6);
    vec2 round=min(vec2(.0045+.004*grunge.r),vEdge.zw*.3), wide=max(round,each*1.1); vec2 t=1.-clamp(d/wide,0.,1.); bend=t*t*sign(e)*min(vec2(1.),round/each)*.95;
    grainOf(s.ng,px,py,ex,ey,ET,EB); vec2 far=exp(-d/(.010+.030*grunge.g)); rim=max(far.x,far.y)*smoothstep(.12,.7,vnoise(e*vec2(9.,9.)+dice*37.)+.25);
  }
  if(id==91){ // grass: bleached where it lies high, green where the water stays, and straw as soon as there has been a frost
    float dry=vnoise(vAt.xz*.17)*.6+vnoise(vAt.xz*.71)*.4; s.albedo*=mix(vec3(.82,.90,.70),vec3(1.24,1.13,.88),dry)*mix(vec3(1.),vec3(1.95,1.38,1.45),uSeason.z*(.55+.45*dry)); s.soft=.3*coat;
  }
  // What the ground on top leaves bare.
  if(land){ if(coat<.996){
    vec2 r1=k1.yz; vec4 A1=STRIP(uMatA,k1.x,r1),B1=STRIP(uMatB,k1.x,r1); float lip=coat*(1.-coat)*4.*(1.-blurry);
    s.albedo=mix((k3.r<0.?tint:k3.rgb)*A1.rgb*A1.rgb*4.,s.albedo,coat)*(1.-lip*.30); slope=mix((B1.xy*2.-1.)*k4.w,slope,coat); rough=mix(k4.y+(B1.z-.5)*.8,rough,coat); rise=mix(k5.w,rise,coat); high=mix(B1.w,.15+high*.85,coat);
  } }
  // Paint that has gone, and what was under it.
  else if(k1.x>=0.){
    float gone=textureGrad(uMatA,vec3(g*k5.xy+dice,k1.w),gx*k5.xy,gy*k5.xy).a;
    float bad=age*age*(.55+.45*age), out1=smoothstep(.25,.80,vSurf.w), w=k3.w*bad*(.35+1.3*grunge.r)*mix(.08,1.,out1)*mix(.82,1.5,smoothstep(.35,.9,s.ng.y))+k4.x*rim*mix(age,bad,.5)*mix(.35,1.,out1)+(1.-vPaint.a)*.06*bad; w=clamp(w,0.,.94);
    float soft=mix(.035,.5,smoothstep(.15,.9,blurry)); coat=w<.004?1.:smoothstep(w-soft,w+soft,gone);
    if(coat<.995){
      vec2 r1=k1.yz; vec4 A1=textureGrad(uMatA,vec3(g*r1,k1.x),gx*r1,gy*r1),B1=textureGrad(uMatB,vec3(g*r1,k1.x),gx*r1,gy*r1);
      vec3 under=(k3.r<0.?tint:k3.rgb*mix(vec3(1.),tint/max(light_(tint),.02)*.5+.5,.25))*A1.rgb*A1.rgb*4.; float lip=coat*(1.-coat)*4.*(1.-blurry);
      s.albedo=mix(under,s.albedo,coat)*(1.-lip*.18); slope=mix((B1.xy*2.-1.)*k4.w,slope,coat); rough=mix(k4.y+(B1.z-.5)*.8,rough,coat); s.metal=mix(k4.z,s.metal,coat); rise=mix(k5.w,rise,coat); high=mix(B1.w,high,coat);
    }
  }
  vec3 T,BT; grainOf(s.ng,px,py,gx,gy,T,BT);

  // Things that no scan will tell you.
  if(m==9){ // the wave in the iron
    float w=g.x*TAU/.115, ribs=1.-smoothstep(.16,.44,foot/.115), c=cos(w)*ribs; slope.x+=c*.60; s.occ*=mix(1.,.72+.28*(sin(w)*.5+.5),ribs*.8); rise+=.17*(1.-ribs);
  } else if(m==7){ s.soft=.35; s.thin=id==7?.55:0.; s.albedo*=mix(vec3(.72,.80,.74),vec3(1.22,1.12,.92),dice)*(.80+.40*vnoise3(vAt*1.9)); }
  else if(m==5){ s.soft=.40; } else if(m==6){ s.soft=.55; s.thin=.12; } else if(m==13){ s.soft=.3; s.thin=.30; }
  else if(id==187&&vMore.w>.01) s.albedo*=mix(vec3(1.),marsh(.85)*vec3(1.06,.82,.49),vMore.w);
  // Weather and hands. Water runs down a wall and takes the dirt with it, and lies along the bottom.
  if(m!=3&&m!=4&&m!=6&&m!=7&&m!=13){
    float up=face.y, wallish=1.-smoothstep(.2,.7,abs(up)), out_=smoothstep(.25,.8,vSurf.w);
    float run=grunge.g*wallish*out_, spots=grunge.r; float dirt=clamp((run*.55+max(spots-.42,0.)*.55)*min(age,1.6)*mix(.30,1.,out_),0.,.75);
    s.albedo=mix(s.albedo,s.albedo*vec3(.52,.47,.40)+vec3(.006,.005,.0035),dirt*.62); rough=mix(rough,min(rough+.16,1.),dirt);
    rough+=(spots-.5)*.10; if(m==2||m==14||id==81) rough+=grunge.b*.18*age;
    s.albedo*=mix(1.,.90+.2*vnoise3(vAt*.62),1.-smoothstep(60.,260.,dist));
  }
  // Where it never quite dries something lives on it, and the river has left a line on everything that stands in it.
  if(vMore.z>.02&&m!=3&&m!=4){
    float lives=vnoise3(vAt*1.3)*.55+vnoise3(vAt*4.7)*.30+grunge.r*.35, lies=smoothstep(.25,.9,s.ng.y), moss=vMore.z*smoothstep(.52,.86,lives+lies*.16+(1.-vPaint.a)*.22-.03*age)*.55, tide=smoothstep(.10,.30,vMore.z)*(1.-smoothstep(.25,1.05,vAt.y+(lives-.5)*.9))*step(m==11?9.:0.,1.);
    s.albedo=mix(s.albedo,s.albedo*vec3(.42,.50,.30)+vec3(.008,.012,.003),moss); s.albedo=mix(s.albedo,vec3(.036,.038,.022)*(.55+.9*lives),tide*.86); rough=mix(rough,mix(.40,.72,lives),tide*.8); s.metal*=1.-max(tide,moss);
  }
  s.albedo=mix(s.albedo,uAccent.rgb,uAccent.a);

  // Rain, on whatever has nothing over it. It all goes darker, and what lies flat has the sky in it.
  float own=land?smoothstep(.70,1.,vMore.z):0.; // a place that never dries has its water whatever the weather
  if((uWet>.004||own>.004)&&m!=3&&m!=6){
    float wet=max(own,uWet)*smoothstep(.42,.86,s.sky*mix(1.,min(1.,openTo(vec3(0.,1.,0.))*1.6),airKnown)), flatly=smoothstep(.55,.96,s.ng.y), lies=m==11||m==8||m==15?1.:.45, low=vnoise(vAt.xz*.42+3.)*.58+vnoise(vAt.xz*1.55)*.30+vnoise(vAt.xz*6.1)*.06+(.5-high)*.30+own*.34, pool=smoothstep(.985,.998,s.ng.y)*lies*smoothstep(.50,.575,low), soak=(1.-s.metal)*smoothstep(.2,.8,rough);
    // Damp first, then a skin of water, then a place deep enough to stand in.
    s.albedo*=1.-(.42+.16*pool)*wet*soak*mix(.55,1.,smoothstep(-.2,.5,s.ng.y)); rough=mix(rough,mix(mix(.36,.17,lies*smoothstep(.30,.50,low)),.035,pool),wet*mix(.55,1.,max(flatly,pool))); slope*=1.-wet*pool*.985; s.metal*=1.-wet*pool;
    #ifdef WET
    wetHere=wet*max(pool,flatly*lies*.75);
    #endif
    if(pool*wet>.05){ float t=uTime*(1.-uStill), near=1.-smoothstep(9.,20.,dist); vec2 q=vAt.xz*5.+t*.9; slope+=(vec2(vnoise(q),vnoise(q.yx+9.))-.5)*.035*uRain; if(near>0.&&uRain>.01) for(int i=0;i<2;i++){ vec2 g=vAt.xz*(i==0?5.1:7.7)+float(i)*13.7, c=floor(g), f=fract(g)-.5; float r=hash12(c), go=t*(1.5+.5*float(i))+r, a1=fract(go); f-=(vec2(hash12(c+floor(go)),hash12(c+3.3+floor(go)))-.5)*.5; float l=length(f), ring=sin((l-a1*.42)*62.)*exp(-pow((l-a1*.42)*15.,2.))*(1.-a1); slope+=f/max(l,.02)*ring*.42*uRain*near*pool; } }
  }
  float fade=1.-blurry*.85; slope*=fade; vec3 n=normalize(s.ng+T*slope.x+BT*slope.y+ET*bend.x+EB*bend.y); if(dot(n,V)<.02) n=normalize(n+V*(.04-dot(n,V))); s.n=n;
  // What a pixel can't show as shape it shows as shine.
  vec3 nx=dFdx(n),ny=dFdy(n); float var=min((dot(nx,nx)+dot(ny,ny))*.30+rise*(1.-fade*fade)*.7,.20);
  rough=clamp(rough,.045,1.); s.rough=sqrt(sqrt(clamp(rough*rough*rough*rough+var,0.,1.)));
  s.occ*=mix(1.,smoothstep(-.15,.55,high),.45*fade*min(k2.z,1.));

  float glow=vSurf.y, on=mix(clamp(uLamps*1.25-.04,0.,1.),1.,uGlow);
  if(glow>.003) for(int i=0;i<${OUT_COUNT};i++){ vec3 q=abs(vAt-uOutAt[i].xyz)-uOutBy[i]; if(max(q.x,max(q.y,q.z))<0.) on*=1.-uOutAt[i].w; }
  if(airRoom>-.5&&m!=3&&m!=4) glow=abs(vMore.w-.251)<.03?0.:glow*smoothstep(.05,.11,glow); // in a room the lamps have been worked out, and what was painted on for them would count twice
  vec3 soft=vec3(0.), c;
  if(id==3&&vEdge.z>.12&&vEdge.w>.12){ // a window, and whoever lives behind it
    vec3 X,Y,ex=dFdx(vec3(vEdge.xy,0.)),ey=dFdy(vec3(vEdge.xy,0.)); grainOf(s.ng,px,py,ex.xy,ey.xy,X,Y); vec3 d=vec3(dot(-V,X),dot(-V,Y),dot(V,s.ng)), sd=vec3(dot(uSun,X),dot(uSun,Y),-dot(uSun,s.ng)); float open=openly(s.sky);
    vec3 in_=parlor(vEdge.xy,vEdge.zw,d,sd,vMore.y,glow>.003?on*smoothstep(0.,.5,glow+.12):0.,vec3(1.,.60,.27)*1.25,page(s.ng)*open,sd.z<-.02?uSunColor*castShade(vAt,s.ng)*.82:vec3(0.));
    // Old glass is never quite flat, and no two panes hang alike.
    vec2 q=vOwn.xy+vOwn.zz; vec3 wave=(vec3(vnoise(q*2.3+dice*9.),vnoise(q*2.3+dice*9.+5.),vnoise(q*2.3+17.))-.5)*.026+(vec3(hash13(floor(vOwn*2.7)),hash13(floor(vOwn*2.7)+3.),hash13(floor(vOwn*2.7)+7.))-.5)*.017;
    s.albedo=vec3(0.); s.rough=.06; s.metal=0.; s.n=normalize(s.ng+wave); if(dot(s.n,V)<.02) s.n=s.ng; vec3 f=fresnel(vec3(.04),max(dot(s.n,V),0.)); c=lightIt(s,vHere,V,soft)*1.6; float dust=.06+.16*grunge.r*min(age,1.5); c+=in_*(1.-f)*.86*(1.-dust)+page(s.ng)*open*vec3(.42,.38,.31)*dust*.45; soft*=1.6; glow=0.;
  } else if(m==3){ // glass with nothing much behind it: what is out here, and by night the lamp
    vec3 r=reflect(-V,s.ng); r=normalize(vec3(r.x,abs(r.y)+.004,r.z)+(vnoise3(vOwn*2.1)-.5)*vec3(.02)); float f=.045+.955*pow(1.-max(dot(s.ng,V),0.),5.); vec3 a=airColor(r); vec4 cl=cloudSoft(r); a=mix(a,cl.rgb,cl.a);
    c=lightIt(s,vHere,V,soft)*.35; soft*=.35; c+=a*f*mix(.18,1.,s.sky);
  } else c=lightIt(s,vHere,V,soft);
  if(glow>.003){
    float flick=.96+.04*sin(uTime*2.3+vAt.x*3.1+vAt.z*5.7)*(1.-uStill);
    c+=s.albedo*glow*on*(m==3?1.1:m==4?9.:4.2)*flick*(uDirect>2.5?.12:1.); // a lamp's own light is seen to elsewhere
  }
  c+=uAccent.rgb*uLift/max(uExposure,.05);
  vec4 h=hazeAt(vAt,eye); if(airRoom>-.5) h.rgb=mix(h.rgb,vec3(airL[0].x,airL[1].x,airL[2].x)*2.,uCave); c=mix(c,h.rgb,h.a); soft*=1.-h.a;
  // How much of it a corner could still keep out goes along with the light. The mirror wants to know only that something is there.
  gl_FragColor=vec4(grade(c,gl_FragCoord.xy),uDirect>.5?1.:1.-clamp(light_(soft)/max(light_(c),1e-4),0.,1.));
}`;

export interface PaintOptions { double?: boolean; indoor?: number }

/** Every painted object shares the look uniforms and keeps a few of its own. */
export function paintMaterial(opt: PaintOptions = {}): ShaderMaterial {
  const mat = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, lights: true, side: opt.double ? DoubleSide : FrontSide, defines: { WET: 1 },
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights), ...look, ...matter, ...bounced, ...around, ...pool,
      uIndoor: { value: opt.indoor ?? 1 }, uGlow: { value: 0 },
      uAccent: { value: new Vector4(0, 0, 0, 0) }, uLift: { value: 0 },
    },
  });
  return mat;
}
export function toGeometry(m: Mesh): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.position, 3));
  g.setAttribute('normal', new BufferAttribute(m.normal, 4, true));
  g.setAttribute('aColor', new BufferAttribute(m.color, 4, true));
  g.setAttribute('aAux', new BufferAttribute(m.aux, 4, true));
  g.setAttribute('aUv', new BufferAttribute(m.uv, 2));
  if (m.edge) g.setAttribute('aEdge', new BufferAttribute(m.edge, 4, true));
  if (m.more) g.setAttribute('aMore', new BufferAttribute(m.more, 4, true));
  g.setIndex(new BufferAttribute(m.position.length / 3 < 65536 ? new Uint16Array(m.index) : m.index, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.anchors = Object.fromEntries(Object.entries(m.anchors).map(([k, v]) => [k, new Vector3(...v)]));
  return g;
}
