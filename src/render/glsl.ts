// Shared shader vocabulary. Everything is real light until film() at the very
// end, which is done once for the whole picture.
import { LAMP_COUNT } from './look.ts';
import { CELL, LEVELS, OPEN } from './bounce/mill.ts';
import { ROOMS } from './bounce/bounce.ts';
import { COLS } from './matter.ts';

export const NOISE = /* glsl */`float hash13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vnoise3(vec3 p){
  vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`;
/** Sky in a spray that has its portrait taken, where every needle would be lost. Without it a card is one big leaf. No two of them have it in the same places. */
export const AIRY = /* glsl */`
float airy(float a,int id,vec3 at,float dice,float far){ if(far<.01||id!=231&&id!=247) return a; vec3 p=at*2.9+dice*19.; return a-far*(id==247?1.:.5)*(.70*smoothstep(.50,.74,vnoise3(p))+.42*(vnoise3(p*3.1)-.45)); }
`;
export const COMMON = /* glsl */`
uniform float uTime, uCloud, uLamps, uHaze, uExposure, uNight, uDisc, uRain, uFade, uStill, uMemory, uDirect;
uniform vec3 uSun, uSunColor, uDay, uZenith, uHigh, uSunside, uFarside, uShade, uBounce, uCloudLit, uCloudShade, uSea, uWind, uAirAll, uAirUp, uAirSide;
uniform vec4 uTintWash; uniform sampler2D uSky;
#define TAU 6.28318530718
float hash12(vec2 p){ vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z); }
${NOISE}float vnoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);
}
float fbm(vec2 p){
  float f=0.,a=.5;
  for(int i=0;i<5;i++){ f+=a*vnoise(p); p=mat2(1.62,1.18,-1.18,1.62)*p+5.2; a*=.5; }
  return f;
}
float light_(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
// Clear air in any direction, the ground far below it included. See air.ts.
vec3 airColor(vec3 d){
  float e=asin(clamp(d.y,-1.,1.))/1.57079633;
  vec2 a=d.xz/max(length(d.xz),1e-4), s=uDay.xz/max(length(uDay.xz),1e-4);
  return textureLod(uSky,vec2(sqrt(acos(clamp(dot(a,s),-1.,1.))/3.14159265),.5+.5*sign(e)*sqrt(abs(e))),0.).rgb;
}
// What a white page would send back under all of it, facing n.
vec3 skyLight(vec3 n){ vec2 s=uDay.xz/max(length(uDay.xz),1e-4); return max(uAirAll+uAirUp*n.y+uAirSide*dot(n.xz,s),uAirAll*.12); }
// Damp lies low over a river. The color it has, and how much of it there is between here and there.
vec4 hazeAt(vec3 world,vec3 eye){
  vec3 v=world-eye; float dist=length(v); vec3 d=v/max(dist,1e-4);
  float h=max(eye.y,0.)*.018, k=v.y*.018, thick=abs(k)>.01?(exp(-h)-exp(-h-k))/k:exp(-h);
  return vec4(airColor(normalize(vec3(d.x,max(d.y,0.)*.6+.018,d.z))),1.-exp(-dist*uHaze*max(thick,0.)));
}
vec3 hazeOver(vec3 c,vec3 world,vec3 eye){ vec4 h=hazeAt(world,eye); return mix(c,h.rgb,h.a); }
// How much of this one thing you'd know anywhere.
float known=0.;
// What you only remember has lost most of its color. The bell cord hasn't.
vec3 recall(vec3 c){ if(uMemory>0.){ float l=light_(c); vec3 pale=mix(vec3(l)*vec3(1.04,1.,.93),c,.15); c=mix(c,mix(pale,c,known),uMemory); } return c; }
// From light to a picture. The curve is AgX (Troy Sobotka's, in the short form three.js carries), pushed a little: an evening should look like a print, not like a measurement.
const mat3 AGX_IN=mat3(.54481,.14042,.08882,.37380,.75411,.17886,.08138,.10540,.73232), AGX_OUT=mat3(1.1271005818,-.1413297635,-.1413297635,-.1106066431,1.1578237022,-.1106066431,-.0164939387,-.0164939387,1.2519364066), WIDE=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
vec3 film(vec3 c,vec2 px){
  c=mix(c*uExposure,uTintWash.rgb,uTintWash.a);
  c=clamp((log2(max(AGX_IN*max(c,0.),1e-10))+12.47393)/16.5,0.,1.);
  vec3 a=c*c,b=a*a; c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
  c=pow(max(c,0.),vec3(1.26)); float l=light_(c); c=max(l+1.30*(c-l),0.);
  c=clamp(WIDE*pow(max(AGX_OUT*c,0.),vec3(2.2)),0.,1.);
  // Dark yellow reads as green to the eye. Film lets it go to brown, and the shade lean to the sky.
  float l2=light_(c), warm=.40*max(min(c.r*1.15,c.g)-c.b,0.)/max(max(c.r,c.g),1e-4)*smoothstep(.86,1.10,c.r/max(c.g,1e-4))*(1.-.65*smoothstep(.05,.55,sqrt(l2))); c*=vec3(1.+warm*.20,1.-warm*.55,1.+warm*.10); c*=l2/max(light_(c),1e-5);
  c=clamp(c+exp(-l2*16.)*.042*min(l2*8.+.10,1.)*vec3(-.10,0.,.42),0.,1.);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(hash12(px+fract(uTime*7.31)*61.*(1.-uStill))-.5)*.011;
  return c*(1.-uFade);
}
// What a material hands on. Usually light squeezed below one, so that a bright edge can be averaged with a dark one; post.ts lets it out again. In a mirror (2) it stays as it is, and with nobody after it (1) it has to be a picture already.
vec3 grade(vec3 c,vec2 px){ if(uDirect>1.5) return c; c=max(recall(c),0.); if(uDirect>.5) return film(c,px); c*=uExposure; return c/(1.+max(c.r,max(c.g,c.b))); }
`;

export const CLOUDS = /* glsl */`
uniform sampler2D uClouds; uniform vec3 uCloudSun, uCloudTop;
vec2 cloudUv(vec3 d){ return vec2(atan(d.z,d.x)/TAU+.5,sqrt(clamp(d.y,0.,1.))); }
/** The clouds in one direction: their light, and how much of the sky they hide. */
vec4 cloudFrom(vec4 k,vec3 d){
  // The picture keeps light already multiplied by how much cloud there is; how far away it is does too.
  float a=max(k.b,.004), s=dot(d,uNight>.5?uSun:uDay), g=.66, h=(1.-g*g)/pow(1.+g*g-2.*g*s,1.5), ph=mix(.74+.16*s*s,h,.30), away=k.a/a*1000., up=away*d.y+away*away/12720000.;
  vec3 c=(mix(uCloudSun,uCloudTop,smoothstep(2600.,6200.,up))*k.r*ph*.92+(uAirAll*1.25+uAirUp*.35)*k.g)/a;
  float far=exp(-away/mix(30000.,11000.,clamp((uHaze*1400.-.5)*.5,0.,1.))); return vec4(mix(airColor(vec3(d.x,max(d.y,.01),d.z)),c,far),k.b);
}
vec4 cloudLayer(vec3 d){ if(d.y<.002) return vec4(0.); vec4 k=textureLod(uClouds,cloudUv(d),0.); k.b=clamp(k.b,0.,1.); vec4 c=cloudFrom(k,d); c.a*=smoothstep(.002,.03,d.y); return c; }
/** What a rippled river remembers of the same sky. */
vec4 cloudSoft(vec3 d){ if(d.y<.002) return vec4(0.); vec4 c=cloudFrom(textureLod(uClouds,cloudUv(d),2.),d); c.a*=smoothstep(.002,.05,d.y); return c; }
`;

/** Light on a surface. Needs three's light and shadow chunks above it. */
export const LIGHT = /* glsl */`
struct Surf { vec3 albedo; vec3 n; vec3 ng; float rough; float metal; float occ; float sky; float thin; float soft; };
uniform vec4 uLampAt[${LAMP_COUNT}]; uniform vec3 uLampTint[${LAMP_COUNT}]; uniform float uLampRoom[${LAMP_COUNT}];
// ---- light that has already touched something. See bounce/: for red, green, blue and open sky, how much there is here and which way it leans.
uniform highp sampler3D uRooms, uOpen; uniform sampler2D uOpenFloor; uniform vec4 uRoomAt[${ROOMS}], uRoomBy[${ROOMS}], uRoomTo[${ROOMS}], uRoomWay[${ROOMS}], uOpenAt; uniform float uOpenOn;
mat4 airL=mat4(0.); float airRoom=-1., airKnown=0.;
void open_(){ vec2 s=uDay.xz/max(length(uDay.xz),1e-4)*.5; airL=mat4(uAirAll.r,uAirSide.r*s.x,uAirUp.r*.5,uAirSide.r*s.y,uAirAll.g,uAirSide.g*s.x,uAirUp.g*.5,uAirSide.g*s.y,uAirAll.b,uAirSide.b*s.x,uAirUp.b*.5,uAirSide.b*s.y,.5,0.,.25,0.); }
bool roomy_(vec3 d,vec4 a,vec4 b,float out_){ vec2 l=abs(vec2(d.x*a.w-d.z*b.w,d.x*b.w+d.z*a.w)); return l.x<=b.x+.05&&l.y<=b.z+.05&&d.y>=-.30&&d.y<=b.y+mix(.45,0.,out_); }
/** Find out what the light is like round a point. out_ is 2 for the outside of something with a room in it, and 1 for something that can only be out of doors, like the top of a roof. A room is a box, and what is round it need not be: so whatever is out of doors has to be a good way in, and looking in, to be taken for something that somebody has carried indoors. */
void airAt(vec3 at,vec3 ng,float out_){
  airRoom=-1.; airKnown=0.;
  int hit=-1; for(int i=0;i<${ROOMS};i++){
    vec4 a=uRoomAt[i],b=uRoomBy[i]; if(uRoomTo[i].w<.5||out_>1.5) continue; vec3 d=at+ng*.10-a.xyz;
    if(!roomy_(d,a,b,out_)||out_>.5&&!roomy_(d+ng*.28,a,b,1.)) continue; hit=i; if(d.y>0.&&d.y<b.y) break; // really in it; otherwise it may yet be in the one upstairs
  }
  if(hit>=0){
    vec4 a=uRoomAt[hit],b=uRoomBy[hit],t=uRoomTo[hit]; vec3 d=at+ng*.10-a.xyz, l=vec3(d.x*a.w-d.z*b.w,d.y,d.x*b.w+d.z*a.w), n=vec3(ng.x*a.w-ng.z*b.w,ng.y,ng.x*b.w+ng.z*a.w); l+=n*.22;
    vec3 q=vec3(l.x/b.x*.5+.5,l.y/b.y,l.z/b.z*.5+.5)*vec3(t.z,${LEVELS}.,t.z); q=clamp(q,vec3(.5),vec3(t.z,${LEVELS}.,t.z)-.5); q.xz+=t.xy;
    vec3 k=1./vec3(${CELL * 4}.,${LEVELS * 4}.,${CELL * 4}.); vec4 r=textureLod(uRooms,q*k,0.),g=textureLod(uRooms,(q+vec3(0.,${LEVELS}.,0.))*k,0.),u=textureLod(uRooms,(q+vec3(0.,${LEVELS * 2}.,0.))*k,0.),o=textureLod(uRooms,(q+vec3(0.,${LEVELS * 3}.,0.))*k,0.);
    airL=mat4(r,g,u,o); vec4 w=uRoomWay[hit]; if(abs(w.y)>1e-4||w.x<0.) for(int c=0;c<4;c++) airL[c]=vec4(airL[c].x,airL[c].y*w.x+airL[c].w*w.y,airL[c].z,-airL[c].y*w.y+airL[c].w*w.x);
    airRoom=float(hit); airKnown=1.; return;
  }
  open_(); if(uOpenOn<.01) return;
  vec3 p=at+ng*.55; vec2 uv=(p.xz-uOpenAt.xy)*uOpenAt.zw; vec2 e=min(uv,1.-uv); float w=smoothstep(0.,.04,min(e.x,e.y))*uOpenOn; if(w<=0.) return;
  float h=p.y-textureLod(uOpenFloor,uv,0.).r, l=log2(1.+max(h-.3,0.)/1.1)*1.6; w*=1.-smoothstep(6.6,7.5,l); if(w<=0.) return; l=clamp(l+.5,.5,${OPEN.levels - .5});
  vec3 q=vec3(uv.x,l/${OPEN.levels * 4}.,uv.y); vec4 r=textureLod(uOpen,q,0.),g=textureLod(uOpen,q+vec3(0.,.25,0.),0.),u=textureLod(uOpen,q+vec3(0.,.5,0.),0.),o=textureLod(uOpen,q+vec3(0.,.75,0.),0.); airL=airL*(1.-w)+mat4(r,g,u,o)*w; airKnown=w;
}
float page_(vec4 a,vec3 n){ float r=length(a.yzw), k=min(r/max(a.x,1e-6),.97), p=1.+2.*k, b=(1.-k)/(1.+k); return a.x*(b+(1.-b)*(p+1.)*pow(max(.5+.5*dot(n,a.yzw)/max(r,1e-7),0.),p)); }
/** How much of the light round here gets to a surface that has only so much of the sky in front of it. Where all of it has been worked out, a dark corner is dark already, and this is only for the gaps between things. */
float openly(float sky){ return mix(mix(.10,1.,sky),airRoom>-.5?mix(.80,1.,smoothstep(0.,.40,sky)):mix(.62,1.,sky),airKnown); }
/** What a white page would send back here under all of that, facing n. */
vec3 page(vec3 n){ return vec3(page_(airL[0],n),page_(airL[1],n),page_(airL[2],n)); }
/** And what comes from one direction, as far as anybody remembers. */
vec3 along_(vec3 d){ vec4 k=vec4(1.,d*2.4); return max(vec3(dot(airL[0],k),dot(airL[1],k),dot(airL[2],k)),vec3(airL[0].x,airL[1].x,airL[2].x)*.18); }
/** What is standing round the eye, seen from here in a mirror this rough. Nothing if nobody has looked, or it was somewhere else. */
uniform samplerCube uAround; uniform vec4 uAroundAt, uAroundBy, uAroundWay; uniform vec3 uAroundMid;
vec4 around_(vec3 at,vec3 r,float rough){
  if(uAroundAt.w<.5||abs(uAroundBy.w-airRoom)>.5) return vec4(0.);
  vec3 l=at-uAroundMid,d=r; if(airRoom>-.5){ vec4 a=uRoomAt[int(airRoom+.5)],b=uRoomBy[int(airRoom+.5)]; vec3 q=at-a.xyz; l=vec3(q.x*a.w-q.z*b.w,q.y,q.x*b.w+q.z*a.w); d=vec3(r.x*a.w-r.z*b.w,r.y,r.x*b.w+r.z*a.w); }
  vec3 s=mix(vec3(-1.),vec3(1.),step(0.,d)), wall=vec3(s.x*uAroundBy.x,s.y>0.?uAroundBy.y:0.,s.z*uAroundBy.z), t=(wall-l)/(s*max(abs(d),1e-4)); float k=max(min(t.x,min(t.y,t.z)),.05);
  // What it was like over there is one thing. How bright it is here is another, and the rougher the thing the more that counts.
  vec3 h=l+d*k-uAroundAt.xyz; h=vec3(h.x*uAroundWay.x+h.z*uAroundWay.y,h.y,-h.x*uAroundWay.y+h.z*uAroundWay.x); vec3 c=textureLod(uAround,h,clamp(log2(130.*rough*rough+.8),0.,6.)).rgb, low=textureLod(uAround,h,6.).rgb, here=along_(r); float v=clamp(dot(here,vec3(.3,.6,.1))/max(dot(low,vec3(.3,.6,.1)),1e-4),0.,1.6);
  return vec4(c*mix(1.,v,smoothstep(.12,.46,rough)),1.);
}
#ifdef WET
uniform sampler2D uPool; uniform mat4 uPoolMat; uniform vec4 uPoolAt; float wetHere=0.;
/** What standing water shows of the town, and how much of it is water. Where nothing is in the way it shows the sky. */
vec4 pooled(vec3 at,vec3 r,float rough){ vec4 q=uPoolMat*vec4(at+r*(1.5+length(at-cameraPosition)*.9),1.); vec2 uv=q.xy/q.w, e=smoothstep(vec2(0.),vec2(.05),uv)*smoothstep(vec2(0.),vec2(.05),1.-uv); return textureLod(uPool,clamp(uv,.002,.998),clamp(rough*13.-.4,0.,5.))*min(e.x,e.y); }
#endif
/** How much of the sky over n is open. */
float openTo(vec3 n){ return clamp(airL[3].x+2.*dot(airL[3].yzw,n),0.,1.); }
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
// Nine reads standing in for twenty-five (Castaño's tent). No noise in the penumbra.
float castTent(sampler2DShadow m,vec3 q,vec2 size){
  vec2 uv=q.xy*size, inv=1./size, base=floor(uv+.5); float s=uv.x+.5-base.x,t=uv.y+.5-base.y; base=(base-.5)*inv;
  vec3 uw=vec3(4.-3.*s,7.,1.+3.*s), vw=vec3(4.-3.*t,7.,1.+3.*t), u=vec3((3.-2.*s)/uw.x-2.,(3.+s)/uw.y,s/uw.z+2.)*inv.x, v=vec3((3.-2.*t)/vw.x-2.,(3.+t)/vw.y,t/vw.z+2.)*inv.y;
  float f=uw.x*vw.x*texture(m,vec3(base+vec2(u.x,v.x),q.z))+uw.y*vw.x*texture(m,vec3(base+vec2(u.y,v.x),q.z))+uw.z*vw.x*texture(m,vec3(base+vec2(u.z,v.x),q.z));
  f+=uw.x*vw.y*texture(m,vec3(base+vec2(u.x,v.y),q.z))+uw.y*vw.y*texture(m,vec3(base+vec2(u.y,v.y),q.z))+uw.z*vw.y*texture(m,vec3(base+vec2(u.z,v.y),q.z));
  f+=uw.x*vw.z*texture(m,vec3(base+vec2(u.x,v.z),q.z))+uw.y*vw.z*texture(m,vec3(base+vec2(u.y,v.z),q.z))+uw.z*vw.z*texture(m,vec3(base+vec2(u.z,v.z),q.z));
  return f/144.;
}
// The sun's picture of a house shows the far side of its walls. So it takes the last hand's breadth in front of a wall for the wall itself, and
// lights it. In a room the question is therefore put a little farther in, away from the sun, and at a distance only along the walls it shines on.
vec3 tuck=vec3(0.); float tuckFar=1.;
vec3 castAt(int i,vec3 at,vec3 n){ vec4 q=directionalShadowMatrix[i]*vec4(at+(n+tuck*(i==0?1.:tuckFar))*directionalLightShadows[i].shadowNormalBias,1.); q.xyz/=q.w; q.z+=directionalLightShadows[i].shadowBias; return q.xyz; }
/** 1 well inside the box of one light, 0 at its edge. */
float inside(vec3 q){ vec3 e=abs(q-.5)*2.; return 1.-smoothstep(.88,.98,max(max(e.x,e.y),e.z)); }
#endif
/** How much of the sun gets here, past everything that stands in its way. Close by in detail, and roughly across the river. */
float castShade(vec3 at,vec3 n){
  // The one at your feet knows best. The others are only asked for what it can't say.
  float lit=0., left=1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(!receiveShadow) return 1.;
    { vec3 q=castAt(0,at,n); float w=inside(q); if(w>0.){ lit=castTent(directionalShadowMap[0],q,directionalLightShadows[0].shadowMapSize)*w; left=1.-w; } }
    #if NUM_DIR_LIGHT_SHADOWS > 1
    if(left>.004){ vec3 q=castAt(1,at,n); float w=inside(q)*left; if(w>0.){ lit+=castTent(directionalShadowMap[1],q,directionalLightShadows[1].shadowMapSize)*w; left-=w; } }
    #endif
    #if NUM_DIR_LIGHT_SHADOWS > 2
    if(left>.004){ vec3 q=castAt(2,at,n); float w=inside(q)*left; if(w>0.){ lit+=castTent(directionalShadowMap[2],q,directionalLightShadows[2].shadowMapSize)*w; left-=w; } }
    #endif
  #endif
  return lit+left;
}
// The usual three factors of a rough mirror (GGX), and Karis's short cut for the same thing under a whole sky.
float ggx(float a2,float nh){ float f=(nh*a2-nh)*nh+1.; return a2/(3.14159265*f*f); }
float shadowing(float a2,float nv,float nl){ return .5/max(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2),1e-4); }
vec3 fresnel(vec3 f0,float c){ float f=pow(1.-c,5.); return f0+(1.-f0)*f; }
vec3 mirrored(vec3 f0,float rough,float nv){ vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a+r.zw; return f0*ab.x+ab.y; }
/** One small light. Falls away as light does, and is gone at its reach. */
float reachOf(float d2,float r){ float q=d2/(r*r); q=max(1.-q*q,0.); return 1.43/(d2+.6)*q*q; }
/** Everything that falls on a surface and comes back to the eye. ambient is the part of it that a corner would keep out. */
vec3 lightIt(Surf s,vec3 at,vec3 V,out vec3 ambient){
  float nv=max(dot(s.n,V),1e-3), a=max(s.rough*s.rough,.0018), a2=a*a; vec3 f0=mix(vec3(.04),s.albedo,s.metal), body=s.albedo*(1.-s.metal);
  float facing=dot(s.n,uSun), front=dot(s.ng,uSun), wrap=s.soft*.5, sunlit=clamp((facing+wrap)/(1.+wrap),0.,1.)*smoothstep(-.02-wrap,.06,front), shade=1.;
  if(front>-.25||s.thin>0.){
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(airRoom>-.5&&s.soft<=0.&&front>.0){
      vec4 a=uRoomAt[int(airRoom+.5)],b=uRoomBy[int(airRoom+.5)]; vec3 q=at-a.xyz; vec2 l=vec2(q.x*a.w-q.z*b.w,q.x*b.w+q.z*a.w), u=vec2(uSun.x*a.w-uSun.z*b.w,uSun.x*b.w+uSun.z*a.w), gap=b.xz-sign(u)*l;
      tuck=(s.ng*front-uSun)*2.6/max(front,.12); tuckFar=s.ng.y>.7?1.-smoothstep(.25,.5,min(gap.x,gap.y)):1.;
    }
    #endif
    shade=castShade(at,s.ng);
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    tuck=vec3(0.);
    #endif
  }
  vec3 c=vec3(0.), sun=uSunColor*shade;
  c+=body*sun*sunlit+body*sun*s.thin*(.30+1.3*pow(clamp(dot(-V,uSun),0.,1.),4.))*clamp(.35-facing,0.,1.);
  if(sunlit>0.){ vec3 h=normalize(uSun+V); float nl=max(facing,0.), nh=max(dot(s.n,h),0.), vh=max(dot(V,h),0.); c+=sun*3.14159265*nl*min(ggx(max(a2,.00002),nh),900.)*shadowing(a2,nv,nl)*fresnel(f0,vh)*smoothstep(-.02,.06,front); }
  float open=openly(s.sky); vec3 sky=page(s.n), fill=vec3(0.);
  vec3 r=reflect(-V,s.n); r=normalize(mix(r,s.n,a*.7)); 
  for(int i=0;i<${LAMP_COUNT};i++){
    if(abs(uLampRoom[i]-airRoom)>.5) continue; vec3 l=uLampAt[i].xyz-at; float R=uLampAt[i].w, d2=dot(l,l); if(d2>=R*R) continue;
    vec3 L=l/sqrt(max(d2,1e-4)); float nl=dot(s.n,L), k=reachOf(d2,R); vec3 e=uLampTint[i]*k;
    c+=body*e*clamp((nl+.12+wrap)/(1.12+wrap),0.,1.); fill+=e;
    if(nl>0.){ vec3 h=normalize(L+V); float nh=max(dot(s.n,h),0.), wide=min(1.,a+.05/sqrt(d2+.02)); float w2=wide*wide; c+=e*3.14159265*nl*min(ggx(w2,nh),60.)*(a2/w2)*shadowing(a2,nv,nl)*fresnel(f0,max(dot(V,h),0.)); }
  }
  sky=sky*open+fill*.05;
  ambient=body*sky;
  float gap=smoothstep(.10,.55,airL[3].x+3.*dot(airL[3].yzw,r)); vec3 round_=along_(r), above=airColor(vec3(r.x,max(r.y,-.25),r.z)); if(gap>.02&&r.y>.0&&s.rough<.6){ vec4 cl=cloudSoft(r); above=mix(above,cl.rgb,cl.a); }
  vec4 real=around_(at,r,s.rough); vec3 seen=mix(mix(round_,above,gap),mix(round_,page(r),.6),smoothstep(.12,.72,s.rough))*open+fill*.06; seen=mix(seen,real.rgb*mix(1.,open,.5),real.a*(1.-smoothstep(.55,.86,s.rough)));
  #ifdef WET
  { float w=wetHere*uPoolAt.y*(1.-smoothstep(.11,.24,abs(at.y-uPoolAt.x))); if(w>.01){ // the rougher the water, the longer everything in it is drawn out toward you
      vec3 lean=vec3(V.x,0.,V.z)*s.rough*.55, top=above; vec4 m=pooled(at,r,s.rough); if(s.rough>.10) m=m*.44+pooled(at,reflect(-V,normalize(s.n+lean)),s.rough)*.28+pooled(at,reflect(-V,normalize(s.n-lean)),s.rough)*.28;
      if(gap<=.02||s.rough>=.6){ vec4 cl=cloudSoft(r); top=mix(top,cl.rgb,cl.a); } seen=mix(seen,m.rgb+top*(1.-m.a),w); } }
  #endif
  ambient+=seen*mirrored(f0,s.rough,nv)*mix(1.,clamp(s.occ*1.4,0.,1.),.8);
  ambient*=mix(.25,1.,s.occ);
  return c*mix(.80,1.,s.occ)+ambient;
}
`;

/** What a surface is made of, looked up in the scans. */
export const MATTER = /* glsl */`
uniform highp sampler2DArray uMatA, uMatB; uniform highp sampler2D uKinds;
vec4 kind(int id,int k){ return texelFetch(uKinds,ivec2(id*${COLS}+k,0),0); }
/** Which way a pattern runs across a surface: toward more u, and toward more v. */
void grainOf(vec3 n,vec3 px,vec3 py,vec2 gx,vec2 gy,out vec3 T,out vec3 B){ vec3 a=cross(py,n),b=cross(n,px); T=a*gx.x+b*gy.x; B=a*gx.y+b*gy.y; float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-24)); T*=k; B*=k; }

uniform vec3 uSeason;
// What the year does to marsh grass, from the root (0) to the tip (1), as a change to the gold it is painted.
vec3 marsh(float up){ return mix(mix(mix(vec3(.40,.62,1.00),vec3(.76,.80,1.40),up),vec3(.58,.66,1.95),uSeason.z),mix(vec3(.27,.55,.80),vec3(.40,.72,.95),up),uSeason.x); }
`;
