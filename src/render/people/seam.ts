// Where people meet the town's light. This file is the whole of the seam: it
// takes the shared light if there is one (LIGHT in glsl.ts) and otherwise
// stands in for it with the uniforms that every surface already has. What
// skin, eyes, hair and cloth do with that light is in shade.ts and nowhere
// else.
//
// What shade.ts may use: struct Surf, light_, airAt, airRoom, airKnown, page,
// along_, castShade, ggx, shadowing, fresnel, mirrored, lightIt, and from
// here sunHere, LAMPS, lampHere, lampWay, openly, seen_, windowAt, cut and handOn.
import { UniformsLib, UniformsUtils, type IUniform } from 'three';
import * as G from '../glsl.ts';
import { LAMP_COUNT } from '../look.ts';
import { paintMaterial } from '../paint.ts';

const given = (G as unknown as Record<string, string | undefined>).LIGHT;

/** The same words, spoken with today's numbers. */
const STANDIN = /* glsl */`
struct Surf { vec3 albedo; vec3 n; vec3 ng; float rough; float metal; float occ; float sky; float thin; float soft; };
uniform vec4 uLampAt[${LAMP_COUNT}]; uniform vec3 uLampTint[${LAMP_COUNT}]; uniform float uClipY;
float airRoom=-1., airKnown=0.;
float light_(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
void airAt(vec3 at,vec3 ng,float out_){}
vec3 page(vec3 n){ vec2 sz=normalize(uSun.xz+1e-5); return mix(uBounce,uShade,smoothstep(0.,1.,n.y*.5+.5))+uSunside*.13*clamp(dot(n.xz,sz)*.5+.5,0.,1.); }
vec3 along_(vec3 d){ return page(d); }
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
#endif
float castShade(vec3 at,vec3 n){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(!receiveShadow) return 1.;
    vec4 h=directionalShadowMatrix[0]*vec4(at+n*directionalLightShadows[0].shadowNormalBias,1.); vec3 q=h.xyz/h.w; q.z+=directionalLightShadows[0].shadowBias;
    vec2 e=abs(q.xy-.5)*2.; float gone=smoothstep(.86,.99,max(e.x,e.y)); if(gone>=1.||q.z>1.) return 1.;
    vec2 t=directionalLightShadows[0].shadowRadius*.62/directionalLightShadows[0].shadowMapSize; float s=texture(directionalShadowMap[0],q)*4.;
    s+=(texture(directionalShadowMap[0],q+vec3(t.x,0.,0.))+texture(directionalShadowMap[0],q-vec3(t.x,0.,0.))+texture(directionalShadowMap[0],q+vec3(0.,t.y,0.))+texture(directionalShadowMap[0],q-vec3(0.,t.y,0.)))*2.;
    s+=texture(directionalShadowMap[0],q+vec3(t,0.))+texture(directionalShadowMap[0],q-vec3(t,0.))+texture(directionalShadowMap[0],q+vec3(t.x,-t.y,0.))+texture(directionalShadowMap[0],q+vec3(-t.x,t.y,0.));
    return mix(s/16.,1.,gone);
  #else
    return 1.;
  #endif
}
float ggx(float a2,float nh){ float f=(nh*a2-nh)*nh+1.; return a2/(3.14159265*f*f); }
float shadowing(float a2,float nv,float nl){ return .5/max(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2),1e-4); }
vec3 fresnel(vec3 f0,float c){ float f=pow(1.-c,5.); return f0+(1.-f0)*f; }
vec3 mirrored(vec3 f0,float rough,float nv){ vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a+r.zw; return f0*ab.x+ab.y; }
vec4 hazeAt(vec3 world,vec3 eye){ vec3 v=world-eye; float dist=length(v); vec3 d=v/max(dist,1e-4); return vec4(airColor(normalize(vec3(d.x,max(d.y,.015)*.6+.012,d.z))),(1.-exp(-dist*uHaze*exp(-max(world.y,0.)*.014)))*.96); }
`;
/** What both kinds of light need besides: which lamps count here, what one of them sends, and what a dull mirror would show. */
const shared = (more: Set<string>): string => /* glsl */`
#define LAMPS ${LAMP_COUNT}
${given ? `${more.has('uCave') ? 'uniform float uCave;' : ''}
vec3 sunHere(){ return uSunColor; }
bool lampHere(int i){ return abs(uLampRoom[i]-airRoom)<=.5; }
float lampWay(float d2,float r){ return reachOf(d2,r); }
float openly(float sky){ return mix(mix(.10,1.,sky),mix(.62,1.,sky),airKnown); }
vec3 seen_(vec3 at,vec3 r,float rough,float open){ float gap=smoothstep(.10,.55,airL[3].x+3.*dot(airL[3].yzw,r)); vec3 low=along_(r), up=airColor(vec3(r.x,max(r.y,-.25),r.z)); vec3 c=mix(mix(low,up,gap),mix(low,page(r),.6),smoothstep(.12,.72,rough))*open; ${/around_\(vec3 at/.test(given) ? 'vec4 real=around_(at,r,rough); c=mix(c,real.rgb*mix(1.,open,.5),real.a*(1.-smoothstep(.55,.86,rough)));' : ''} return c; }
/** Where most of the light that is not a lamp comes from. */
vec3 windowAt(){ vec3 d=airL[1].yzw+airL[0].yzw+airL[2].yzw*.5; float l=length(d); return l>1e-6?d/l:vec3(0.,1.,0.); }
void cut(){}
vec4 handOn(vec3 c,vec3 soft,vec3 at,vec3 eye,float cover){ vec4 h=hazeAt(at,eye); ${more.has('uCave') ? 'if(airRoom>-.5) h.rgb=mix(h.rgb,vec3(airL[0].x,airL[1].x,airL[2].x)*2.,uCave);' : ''} c=mix(c,h.rgb,h.a); soft*=1.-h.a; return vec4(grade(c,gl_FragCoord.xy),cover<0.?(uDirect>.5?1.:1.-clamp(light_(soft)/max(light_(c),1e-4),0.,1.)):cover); }
` : /* glsl */`
vec3 sunHere(){ return uSunColor*smoothstep(-.03,.045,uSun.y); }
bool lampHere(int i){ return true; }
float lampWay(float d2,float r){ float f=max(1.-sqrt(d2)/r,0.); return f*f/(1.+d2*.16); }
float openly(float sky){ return mix(.12,1.,sky); }
vec3 seen_(vec3 at,vec3 r,float rough,float open){ return mix(airColor(vec3(r.x,abs(r.y)*.9+.03,r.z)),page(r),smoothstep(.05,.6,rough))*open; }
vec3 windowAt(){ return normalize(vec3(uSun.x,max(uSun.y,.35),uSun.z)); }
void cut(){ if(vAt.y<uClipY) discard; }
vec4 handOn(vec3 c,vec3 soft,vec3 at,vec3 eye,float cover){ vec4 h=hazeAt(at,eye); c=mix(c,h.rgb,h.a); return vec4(uClipY>-50.?c:grade(c,gl_FragCoord.xy),cover<0.?1.:cover); }
/** Everything that falls on a surface and comes back to the eye. */
vec3 lightIt(Surf s,vec3 at,vec3 V,out vec3 ambient){
  float nv=max(dot(s.n,V),1e-3), a=max(s.rough*s.rough,.0018), a2=a*a; vec3 f0=mix(vec3(.04),s.albedo,s.metal), body=s.albedo*(1.-s.metal);
  float facing=dot(s.n,uSun), front=dot(s.ng,uSun), wrap=s.soft*.5, sunlit=clamp((facing+wrap)/(1.+wrap),0.,1.)*smoothstep(-.02-wrap,.06,front), shade=1.; if(front>-.25||s.thin>0.) shade=castShade(at,s.ng); shade*=smoothstep(-.03,.045,uSun.y);
  vec3 sun=uSunColor*shade, c=body*sun*sunlit+body*sun*s.thin*pow(clamp(dot(-V,uSun),0.,1.),3.);
  if(sunlit>0.){ vec3 h=normalize(uSun+V); float nl=max(facing,0.); c+=sun*3.14159265*nl*min(ggx(a2,max(dot(s.n,h),0.)),60.)*shadowing(a2,nv,nl)*fresnel(f0,max(dot(V,h),0.)); }
  float open=openly(s.sky); vec3 sky=page(s.n)*open;
  for(int i=0;i<LAMPS;i++){ vec3 l=uLampAt[i].xyz-at; float R=uLampAt[i].w,d2=dot(l,l); if(d2>=R*R) continue; vec3 L=l/sqrt(max(d2,1e-4)); float nl=dot(s.n,L); vec3 e=uLampTint[i]*lampWay(d2,R); c+=body*e*clamp((nl+.35)/1.35,0.,1.); if(nl>0.){ vec3 h=normalize(L+V); float w=min(1.,a+.05/sqrt(d2+.02)), w2=w*w; c+=e*3.14159265*nl*min(ggx(w2,max(dot(s.n,h),0.)),40.)*(a2/w2)*shadowing(a2,nv,nl)*fresnel(f0,max(dot(V,h),0.)); } }
  ambient=body*sky; vec3 r=normalize(mix(reflect(-V,s.n),s.n,a*.7)); ambient+=seen_(at,r,s.rough,open)*mirrored(f0,s.rough,nv)*mix(1.,clamp(s.occ*1.4,0.,1.),.8); ambient*=mix(.42,1.,s.occ); return c*mix(.80,1.,s.occ)+ambient;
}
`}`;

let base: Record<string, IUniform> | null = null;
const OWN = new Set(['uIndoor', 'uGlow', 'uAccent', 'uLift']);
/** Every uniform that the town's paint shares, by reference, whatever they are by now; and lights of one's own. */
export function townLight(): Record<string, IUniform> { if (!base) { base = {}; const u = paintMaterial().uniforms; for (const k in u) if (!(k in UniformsLib.lights) && !OWN.has(k)) base[k] = u[k]; } return { ...UniformsUtils.clone(UniformsLib.lights), ...base }; }
/** All the GLSL that has to stand above shade.ts. Declare `varying vec3 vAt` before it. */
export const lightSource = (): string => `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
varying vec3 vAt;
${G.COMMON}
${G.CLOUDS}
${given ?? STANDIN}
${shared(new Set(Object.keys(townLight())))}`;
