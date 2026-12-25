// One material for the whole town. Surfaces declare a family (wood, brick,
// cloth ...) per vertex and the grain is worked out here, so a street of
// houses is a single draw call and nothing needs a texture.
import { BufferAttribute, BufferGeometry, DoubleSide, FrontSide, ShaderMaterial, UniformsLib, UniformsUtils, Vector3, Vector4 } from 'three';
import { COMMON, CLOUDS } from './glsl.ts';
import { look, LAMP_COUNT, OUT_COUNT } from './look.ts';
import type { Mesh } from './kit.ts';

const VERT = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
#include <skinning_pars_vertex>
attribute vec4 aColor, aAux;
attribute vec2 aUv;
#ifdef USE_INSTANCING
attribute vec4 aTint;
#endif
uniform float uTime, uStill;
uniform vec3 uWind;
varying vec4 vPaint; varying vec3 vAt; varying vec3 vN; varying vec4 vSurf; varying vec2 vGrain;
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
  float loose=aAux.z;
  if(loose>.003){
    float t=uTime*(1.-uStill);
    vec3 w=worldPosition.xyz;
    float gust=.55+.45*sin(t*.37+w.x*.021+w.z*.017);
    float a=sin(t*1.7+w.x*.9+w.z*.6)+.5*sin(t*3.1+w.x*2.3-w.z*1.4+w.y);
    worldPosition.xyz+=uWind*(a*.055+.05)*loose*loose*gust*3.2;
    worldPosition.y-=abs(a)*.02*loose;
  }
  vec4 mvPosition=viewMatrix*worldPosition;
  gl_Position=projectionMatrix*mvPosition;
  vec3 worldN=normalize(mat3(modelMatrix)*objectNormal);
  vec3 transformedNormal=mat3(viewMatrix)*worldN;
  #ifdef FLIP_SIDED
    transformedNormal=-transformedNormal;
  #endif
  vPaint=aColor;
  #ifdef USE_INSTANCING
    vPaint.rgb*=aTint.rgb;
  #endif
  vAt=worldPosition.xyz; vN=worldN; vSurf=aAux; vSurf.x=floor(aAux.x*255.+.5); vGrain=aUv;
  #if NUM_DIR_LIGHT_SHADOWS > 0
  #include <shadowmap_vertex>
  #endif
}`;

const FRAG = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${COMMON}
${CLOUDS}
uniform vec4 uLampAt[${LAMP_COUNT}]; uniform vec3 uLampTint[${LAMP_COUNT}];
uniform float uIndoor, uGlow, uWet, uClipY, uLift; uniform vec4 uAccent, uOutAt[${OUT_COUNT}]; uniform vec3 uOutBy[${OUT_COUNT}];
varying vec4 vPaint; varying vec3 vAt; varying vec3 vN; varying vec4 vSurf; varying vec2 vGrain;
// An even nine-tap tent. No noise in the penumbra, and it lets go softly at the edge of the box.
float castShade(){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(!receiveShadow) return 1.;
    vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w; q.z+=directionalLightShadows[0].shadowBias;
    vec2 e=abs(q.xy-.5)*2.; float gone=smoothstep(.86,.99,max(e.x,e.y)); if(gone>=1.||q.z>1.) return 1.;
    vec2 t=1./directionalLightShadows[0].shadowMapSize; float r=directionalLightShadows[0].shadowRadius*.62; float s=0.;
    s+=texture(directionalShadowMap[0],q)*4.;
    s+=(texture(directionalShadowMap[0],q+vec3(t.x*r,0.,0.))+texture(directionalShadowMap[0],q-vec3(t.x*r,0.,0.))+texture(directionalShadowMap[0],q+vec3(0.,t.y*r,0.))+texture(directionalShadowMap[0],q-vec3(0.,t.y*r,0.)))*2.;
    s+=texture(directionalShadowMap[0],q+vec3(t*r,0.))+texture(directionalShadowMap[0],q-vec3(t*r,0.))+texture(directionalShadowMap[0],q+vec3(t.x*r,-t.y*r,0.))+texture(directionalShadowMap[0],q+vec3(-t.x*r,t.y*r,0.));
    return mix(s/16.,1.,gone);
  #else
    return 1.;
  #endif
}
float line(float x,float w){ float f=abs(fract(x)-.5); float a=fwidth(x)*.75; return 1.-smoothstep(w-a,w+a,f); }
void main(){
  if(vAt.y<uClipY) discard;
  int m=int(vSurf.x+.5);
  vec3 albedo=pow(vPaint.rgb,vec3(2.2));
  vec3 n=normalize(vN);
  #ifdef DOUBLE_SIDED
    if(!gl_FrontFacing) n=-n;
  #endif
  vec3 eye=cameraPosition, V=normalize(eye-vAt);
  float dist=length(eye-vAt);
  float near=1.-smoothstep(9.,52.,dist);        // fine grain fades before it can shimmer
  float mid=1.-smoothstep(40.,190.,dist);
  vec2 g=vGrain;
  float rough=.9, shine=0., soft=0., thin=0., metal=0.;
  float broad=vnoise3(vAt*.62)*.6+vnoise3(vAt*2.3)*.4;
  float tone=mix(1.,.86+.28*broad,mid);
  if(m==1){ // sawn and painted timber
    float gr=vnoise(vec2(g.x*2.1,g.y*46.))*.6+vnoise(vec2(g.x*7.,g.y*120.))*.4;
    tone*=mix(1.,.80+.40*gr,near); tone*=mix(1.,.90+.2*vnoise(vec2(g.x*.7,g.y*9.)),mid);
    float wear=smoothstep(.70,.93,vnoise3(vAt*vec3(3.1,1.7,3.1)+7.)*.7+gr*.4)*near; albedo=mix(albedo,vec3(.23,.19,.155),wear*.22);
    shine=.05;
  } else if(m==2){ shine=.55; rough=.42; metal=.6; tone*=mix(1.,.90+.2*vnoise(vec2(g.x*3.,g.y*70.)),near);
  } else if(m==3){ shine=1.; rough=.06;
  } else if(m==5){ soft=.35; tone*=mix(1.,.93+.07*sin(g.x*640.)*sin(g.y*640.)+.08*vnoise(g*60.),near*near);
  } else if(m==6){ soft=.55; thin=.18; tone=mix(1.,.965+.07*broad,mid); shine=.10; rough=.5;
  } else if(m==7){ soft=.45; thin=.6; tone*=.78+.44*vnoise3(vAt*1.9);
  } else if(m==8){ // brick
    vec2 b=vec2(g.x/.225,g.y/.078); float row=floor(b.y); b.x+=.5*mod(row,2.);
    float cell=hash12(floor(vec2(b.x,row))+3.); float mortar=max(line(b.x+.5,.032),line(b.y+.5,.075));
    albedo*=mix(1.,.76+.46*cell,mid); albedo=mix(albedo,vec3(.36,.33,.30),mortar*.62*near); tone*=mix(1.,.92+.16*vnoise(g*36.),near);
  } else if(m==9){ // corrugated iron
    float w=g.x*TAU/.115, ribs=1.-smoothstep(.16,.44,fwidth(g.x)/.115); float c=cos(w)*ribs;                 // gone before there are too few pixels to a rib
    vec3 side=normalize(cross(vec3(0.,1.,0.),n)+1e-4); n=normalize(n+side*c*.62); shine=.22; rough=.55;
    float rust=smoothstep(.54,.80,vnoise3(vAt*vec3(.9,.42,.9))*.7+mix(.5,vnoise(vec2(g.x*9.,g.y*.8)),ribs)*.4); albedo=mix(albedo,vec3(.20,.083,.036),rust*.62);
  } else if(m==10){ // shingles
    vec2 b=vec2(g.x/.31,g.y/.21); float row=floor(b.y); b.x+=.5*mod(row,2.)+.13*hash12(vec2(row,2.));
    float cell=hash12(floor(vec2(b.x,row))+11.); albedo*=mix(1.,.70+.56*cell,mid); albedo*=1.-.45*line(b.y,.07)*near-.25*line(b.x,.03)*near;
  } else if(m==11){ // yard, road and shore
    float a=vnoise(vAt.xz*1.7)*.5+vnoise(vAt.xz*6.3)*.3+vnoise(vAt.xz*27.)*.2; tone*=mix(1.,.66+.68*a,mid);
    float grit=smoothstep(.80,.97,vnoise(vAt.xz*64.)); albedo=mix(albedo,albedo*1.9+.02,grit*.3*near);
    float puddle=smoothstep(.60,.70,vnoise(vAt.xz*.34+4.)*.75+vnoise(vAt.xz*1.3)*.25)*uWet*smoothstep(.42,.86,vSurf.w); if(n.y>.8&&puddle>.01){ shine=mix(shine,1.,puddle); rough=mix(rough,.05,puddle); albedo*=1.-.55*puddle; }
  } else if(m==12){ tone*=mix(1.,.72+.42*abs(sin((g.x*62.+g.y*30.))),near);
  } else if(m==13){ soft=.3; thin=.35; tone=1.;
  } else if(m==14){ shine=1.; rough=.24; metal=1.; tone*=.9+.2*vnoise3(vAt*21.);
  } else if(m==15){ tone*=mix(1.,.74+.5*(vnoise3(vAt*5.)*.6+vnoise3(vAt*17.)*.4),mid);
  } else { float st=vnoise(vec2(g.x*5.,g.y*38.)); tone*=mix(1.,.93+.14*st,near); shine=.07; rough=.6; }
  albedo*=tone;
  albedo=mix(albedo,uAccent.rgb,uAccent.a);

  float sky=vSurf.w*uIndoor;
  // Rain, on whatever has nothing over it. It all goes darker, and what lies flat has the sky in it, and every lamp standing on its head.
  float sheen=0.; vec3 mir=vec3(0.,1.,0.);
  if(uWet>.004&&m!=3&&m!=6&&m!=7){
    float wet=uWet*smoothstep(.42,.86,sky), flatly=smoothstep(.55,.96,n.y), pool=smoothstep(.34,.62,vnoise(vAt.xz*.55+3.)*.65+vnoise(vAt.xz*2.1)*.35);
    albedo*=1.-(m==2||m==4||m==9||m==14?.22:.54)*wet*mix(.5,1.,smoothstep(-.2,.5,n.y));
    if(flatly>0.&&m!=5&&m!=12&&m!=13){ sheen=wet*flatly*(m==11?mix(.07,.9,pool*pool):mix(.30,1.,pool)); vec2 q=vAt.xz*5.+uTime*.9*(1.-uStill); mir=reflect(-V,normalize(n+vec3(vnoise(q)-.5,0.,vnoise(q.yx+9.)-.5)*.09*mid)); }
  }
  float occl=vPaint.a;
  float facing=dot(n,uSun);
  float shadow=1.;
  if(facing>-.25||thin>0.) shadow=castShade();
  float wrap=soft*.5;
  float sunlit=clamp((facing+wrap)/(1.+wrap),0.,1.);
  vec3 light=uSunColor*sunlit*shadow*smoothstep(-.03,.045,uSun.y);
  light+=uSunColor*thin*shadow*pow(clamp(dot(-V,uSun),0.,1.),3.)*1.1;           // light through a leaf or an ear
  float upness=n.y*.5+.5;
  vec3 open=mix(uBounce,uShade,smoothstep(0.,1.,upness));
  // The bright side of the sky leaks around corners.
  vec2 sz=normalize(uSun.xz+1e-5); open+=uSunside*.13*clamp(dot(n.xz,sz)*.5+.5,0.,1.);
  light+=open*mix(.12,1.,sky)*mix(.42,1.,occl);
  vec3 warm=vec3(0.), gleam=vec3(0.);
  for(int i=0;i<${LAMP_COUNT};i++){
    vec3 l=uLampAt[i].xyz-vAt; float r=uLampAt[i].w, d2=dot(l,l);
    if(d2<r*r){ float d=sqrt(d2); float f=1.-d/r; warm+=uLampTint[i]*f*f/(1.+d2*.16)*clamp((dot(n,l/max(d,.01))+.35)/1.35,0.,1.); }
    if(sheen>.01&&d2<r*r*9.){ vec3 L=l/max(sqrt(d2),.01); float q=1.-d2/(r*r*9.), e=mir.y-L.y; gleam+=uLampTint[i]*q*q*smoothstep(0.,.05,L.y)*exp(170.*dot(normalize(mir.xz+1e-4),normalize(L.xz+1e-4))-170.-e*e*11.); }
  }
  light+=warm*mix(.55,1.,occl);
  vec3 c=albedo*light*mix(1.,.93,occl);
  if(shine>0.){
    vec3 h=normalize(uSun+V); float p=mix(260.,9.,rough);
    float s=pow(max(dot(n,h),0.),p)*(p+8.)*.022*shadow; float f=pow(1.-max(dot(n,V),0.),5.);
    vec3 F=mix(vec3(.04+.5*f),albedo*1.3+.06,metal);
    c+=uSunColor*F*s*shine*(m==3?2.4:1.);
    vec3 r=reflect(-V,n);
    if(m==3){ // window glass: a little sky by day, a lamp behind it by night
      vec3 up=vec3(r.x,abs(r.y)+.02,r.z); vec3 a=airColor(up); vec4 cl=cloudSoft(normalize(up)); a=mix(a,cl.rgb,cl.a);
      c=mix(c*.55,a,(.16+.66*f)*mix(.22,1.,sky));
    } else c+=airColor(vec3(r.x,abs(r.y),r.z))*F*shine*(1.-rough)*mix(.15,.8,sky)*occl;
  }
  if(sheen>.01) c+=sheen*(gleam*.34+airColor(vec3(mir.x,abs(mir.y)+.04,mir.z))*(.05+.44*pow(1.-max(dot(n,V),0.),3.))*occl);
  float rimlight=pow(1.-max(dot(n,V),0.),3.);
  c+=(uShade*.16+uSunside*.09)*rimlight*soft*mix(.2,1.,sky);
  float glow=vSurf.y;
  if(glow>.003){
    float on=mix(clamp(uLamps*1.25-.04,0.,1.),1.,uGlow);
    for(int i=0;i<${OUT_COUNT};i++){ vec3 q=abs(vAt-uOutAt[i].xyz)-uOutBy[i]; if(max(q.x,max(q.y,q.z))<0.) on*=1.-uOutAt[i].w; }
    float flick=.96+.04*sin(uTime*2.3+vAt.x*3.1+vAt.z*5.7)*(1.-uStill);
    c+=albedo*glow*on*(m==3?1.35:5.2)*flick;
  }
  c+=uAccent.rgb*uLift;
  c=hazeOver(c,vAt,eye);
  // The mirror keeps linear light. The river grades it once, with everything else.
  known=smoothstep(.994,.998,dot(normalize(vPaint.rgb+1e-4),vec3(.9536,.2702,.1313)));
  gl_FragColor=vec4(uClipY>-50.?c:grade(c,gl_FragCoord.xy),1.);
}`;

export interface PaintOptions { double?: boolean; indoor?: number }

/** Every painted object shares the look uniforms and keeps a few of its own. */
export function paintMaterial(opt: PaintOptions = {}): ShaderMaterial {
  const mat = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, lights: true, side: opt.double ? DoubleSide : FrontSide,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights), ...look,
      uIndoor: { value: opt.indoor ?? 1 }, uGlow: { value: 0 }, uClipY: shared.uClipY,
      uAccent: { value: new Vector4(0, 0, 0, 0) }, uLift: { value: 0 },
    },
  });
  return mat;
}
/** Shared by the reflection pass so nothing under the river shows in it. */
export const shared = { uClipY: { value: -100 } };

export function toGeometry(m: Mesh): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.position, 3));
  g.setAttribute('normal', new BufferAttribute(m.normal, 4, true));
  g.setAttribute('aColor', new BufferAttribute(m.color, 4, true));
  g.setAttribute('aAux', new BufferAttribute(m.aux, 4, true));
  g.setAttribute('aUv', new BufferAttribute(m.uv, 2));
  g.setIndex(new BufferAttribute(m.position.length / 3 < 65536 ? new Uint16Array(m.index) : m.index, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.anchors = Object.fromEntries(Object.entries(m.anchors).map(([k, v]) => [k, new Vector3(...v)]));
  return g;
}
