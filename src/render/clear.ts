// Glass you can see through. It is in the way of nothing but a little light, so
// it is drawn last, over whatever stands behind it: what it reflects of the side
// you are on, the sun in it, and the salt, thumbs and rain that make you notice
// there is a window at all.
import { CustomBlending, DoubleSide, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, UniformsLib, UniformsUtils, ZeroFactor } from 'three';
import { around } from './around.ts';
import { bounced } from './bounce/bounce.ts';
import { CLOUDS, COMMON, LIGHT, MATTER } from './glsl.ts';
import { look } from './look.ts';
import { matter } from './matter.ts';
import { VERT } from './paint.ts';

const FRAG = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${COMMON}
${CLOUDS}
${MATTER}
${LIGHT}
uniform float uCave, uWet;
varying vec4 vPaint; varying vec3 vAt, vOwn, vN; varying vec4 vSurf, vEdge, vMore; varying vec2 vGrain;
/** Rain on a pane, p in meters across it and up it: which way each drop bends the light, and how much drop there is. Most of them wait. Now and then one has had enough. */
vec3 drops(vec2 p,float dice){
  vec3 o=vec3(0.); float t=uTime*(1.-uStill);
  for(int i=0;i<2;i++){ vec2 c=p*(i==0?62.:128.)+float(i)*17.3+dice*31., id=floor(c); float h=hash12(id+dice*7.); vec2 d=fract(c)-.5-(vec2(hash12(id+3.1),hash12(id+7.7))-.5)*.44; float age=fract(h*9.+t*.03), r=(.10+.30*h*h)*smoothstep(0.,.12,age)*smoothstep(1.,.8,age), q=length(d*vec2(1.,.84))/max(r,.001); if(h<.25+.6*uRain&&q<1.) o=vec3(d/max(r,.001),1.-q*q*q); }
  float col=floor(p.x*21.+dice*9.), k=hash12(vec2(col,dice*13.)); if(k<.55*uRain){ float y=p.y*1.7+t*(.10+.42*k)+k*7., f=fract(y), x=(fract(p.x*21.+dice*9.)-.5-.22*sin(p.y*31.+col*2.7)*(.4+.6*vnoise(vec2(p.y*9.,col))))/21.; float r=f<.10?0.:f<.16?.0030*sqrt(max(0.,1.-pow((.135-f)/.027,2.))):.0011*smoothstep(.95,.2,f)*step(.35,fract(f*23.+k*5.)); if(abs(x)<r) o=vec3(x/r,f<.16?(.135-f)*-26.:0.,1.); }
  return o;
}
void main(){
  /*first*/
  vec3 eye=cameraPosition,V=normalize(eye-vAt),n=normalize(vN); if(dot(n,V)<0.) n=-n;
  float burns=clamp(uLamps*1.25-.04,0.,1.);
  if(vSurf.z>.02){ // A flame, or the light that hangs round one. By day there is nothing there at all.
    float f=dot(n,V), t=vGrain.y, body=smoothstep(.45,.85,vSurf.y), s=uTime*(1.-uStill), d=vMore.y*41., live=1.+.07*sin(s*9.1+d)+.05*sin(s*23.7+d*1.7)+.05*sin(s*3.3+d*.6);
    vec3 own=pow(vPaint.rgb,vec3(2.2)), fire=mix(vec3(.05,.12,.6)*.6,mix(own*6.,vec3(1.,.74,.36)*15.,smoothstep(.35,.95,f)),smoothstep(.04,.36,t));
    float off=length(eye-vAt); // from far off a flame is smaller than a point of the picture, and is seen all the same: what it has no room for goes into the light round it
    vec3 w=own*vSurf.y*mix(2.6,46.,smoothstep(2.5,26.,off))*mix(f*f*f,pow(f,6.),smoothstep(8.,26.,off)); float soft=clamp(light_(w)*uExposure*.5,0.,mix(.55,.97,smoothstep(3.,20.,off))), whole=smoothstep(.08,.6,f)*smoothstep(0.,.20,t)*(1.-.45*smoothstep(.75,1.,t));
    float a=mix(soft,whole,body)*burns*(1.-.7*hazeAt(vAt,eye).a); vec3 c=mix(w/max(soft,1e-3),fire,body)*live; gl_FragColor=vec4(grade(c,gl_FragCoord.xy)*a,a); return;
  }
  float dice=vMore.y, age=vMore.x*3.3; vec2 q=vOwn.xy+vOwn.zz, e=vEdge.xy, h=vEdge.zw; airAt(vAt,n,step(.75,vSurf.w)); bool in_=airRoom>-.5;
  float open=mix(mix(.10,1.,vSurf.w),mix(.62,1.,vSurf.w),airKnown);
  // Old glass was never quite flat.
  vec3 m=normalize(n+(vec3(vnoise(q*2.1+dice*9.),vnoise(q*2.1+dice*9.+5.),vnoise(q*2.1+17.))-.5)*.022+(vec3(vnoise(q*9.+dice*5.),vnoise(q*9.+3.),vnoise(q*9.+11.))-.5)*.006); if(dot(m,V)<.02) m=n;
  float nv=max(dot(m,V),.02), f=.04+.96*pow(1.-nv,5.), F=2.*f/(1.+f);
  vec3 r=reflect(-V,m), round_=along_(r), above=airColor(vec3(r.x,max(r.y,-.25),r.z)); float gap=smoothstep(.10,.55,airL[3].x+3.*dot(airL[3].yzw,r)); if(gap>.02&&r.y>0.){ vec4 cl=cloudSoft(r); above=mix(above,cl.rgb,cl.a); }
  vec4 real=around_(vAt,r,.05); vec3 seen=mix(mix(round_,above,gap)*open,real.rgb*mix(1.,open,.5),real.a), c=seen*F, sharp=vec3(0.);
  float facing=dot(m,uSun), shade=1.; bool lit=uSunColor.g>.004; if(lit) shade=castShade(vAt,n);
  if(lit&&facing>0.){ vec3 w=normalize(uSun+V); sharp+=uSunColor*shade*3.14159265*facing*min(ggx(.00004,max(dot(m,w),0.)),700.)*shadowing(.0009,nv,facing)*fresnel(vec3(.05),max(dot(V,w),0.)); }
  for(int i=0;i<LAMPS;i++){ if(abs(uLampRoom[i]-airRoom)>.5) continue; vec3 l=uLampAt[i].xyz-vAt; float R=uLampAt[i].w,d2=dot(l,l); if(d2>=R*R) continue; vec3 L=l/sqrt(max(d2,1e-4)); float nl=dot(m,L); if(nl<=0.) continue; vec3 w=normalize(L+V); sharp+=uLampTint[i]*reachOf(d2,R)*3.14159265*nl*min(ggx(.0009,max(dot(m,w),0.)),70.)*shadowing(.002,nv,nl)*fresnel(vec3(.05),max(dot(V,w),0.)); }
  // Salt dries where nobody's sleeve gets to: into the corners, along the bottom, and down the way the last rain went.
  vec3 k=textureGrad(uMatA,vec3(q*.62+dice,36.),dFdx(q)*.62,dFdy(q)*.62).rgb; float film=.006+.030*k.r*k.r+.021*k.g*k.g;
  if(h.x>.03&&h.y>.03){ vec2 d=max(h-abs(e),0.); float side=exp(-min(d.x,d.y)/.012), corner=exp(-(d.x+d.y)/.055), low=exp(-(e.y+h.y)/.05), sleeve=smoothstep(1.05,.45,length((e-vec2(.04*sin(dice*40.),.06*h.y))/(h*vec2(.86,.74)))+.35*(vnoise(e*14.+dice*20.)-.5)); film=film*mix(1.5,.35,sleeve)+(.07*side+.11*corner+.05*low)*(.5+.9*k.r); } film*=mix(.45,1.25,clamp(age*.6,0.,1.)); if(uWet>.01) film*=1.-.5*uWet;
  // Lit from either side. Looked at against the sun it is all you see.
  vec3 day=page(n); if(in_){ open_(); day+=page(-n)*vSurf.w*.8; } if(lit) day+=uSunColor*shade*(.35*abs(facing)+4.*pow(max(dot(-V,uSun),0.),10.)+.5*pow(max(dot(-V,uSun),0.),3.));
  float a=F; if(uRain>.01&&uWet>.02&&vSurf.w>.5&&length(eye-vAt)<9.){
    vec2 p=h.x>.01?e:q; vec3 b=drops(p,dice)*smoothstep(9.,5.,length(eye-vAt)); if(b.z>.02){ // a drop is a lens: the sky is at the bottom of it
      vec3 up=page(vec3(0.,1.,0.))*.9, dn=page(vec3(0.,-1.,0.))*.35; vec3 w=mix(up,dn,smoothstep(-.7,.6,b.y+.25*b.x))*(.55+.45*b.z); a=mix(a,.82,b.z); c=mix(c,w*.82,b.z); film*=1.-b.z; } }
  c+=day*vec3(.80,.77,.70)*film*(1.-a); a=clamp(a+film*(1.-a),0.,1.);
  if(vSurf.z>.002){ // Glass with something in it: a color, or a winter's soot. How much, is written where a lamp would have its light.
    float own=vSurf.y*(1.-a); vec3 k=pow(vPaint.rgb,vec3(2.2)), thru=(page(n)+page(-n))*open*.55+vec3(1.,.66,.30)*burns*(.35+.9*max(dot(n,V),0.)); if(lit) thru+=uSunColor*shade*(.18+1.5*pow(max(dot(-V,uSun),0.),4.));
    c+=k*thru*own; a+=own; }
  c+=sharp; a=clamp(a+light_(sharp)*uExposure*.5,0.,1.);
  vec4 z=hazeAt(vAt,eye); if(in_) z.a*=1.-uCave; c=c*(1.-z.a)+z.rgb*z.a*a;
  gl_FragColor=vec4(grade(c/max(a,1e-3),gl_FragCoord.xy)*a,a);
}`;

let shown: ShaderMaterial | null = null, cast: ShaderMaterial | null = null;
/** Every window in town that shows what is behind it. */
export function clearMaterial(): ShaderMaterial {
  return shown ??= new ShaderMaterial({
    vertexShader: VERT, defines: { CLEAR: 1 }, fragmentShader: FRAG.replaceAll('LAMPS', '8'), lights: true, side: DoubleSide, transparent: true, depthWrite: false,
    // The picture's fourth number belongs to what is behind the glass, and stays as it is.
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...look, ...matter, ...bounced, ...around, uIndoor: { value: 1 } },
  });
}
/** A window lets the sun in: it is left out of the picture the sun takes. */
export const clearCast = (): ShaderMaterial => cast ??= new ShaderMaterial({ vertexShader: VERT, defines: { CAST: 1 }, uniforms: { ...look, ...matter }, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
