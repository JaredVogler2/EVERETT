// Leaves. A leaf is lit from both sides, and there are too many of them to cut
// out one by one, so they are pictures on cards (tools/matter/sprays.py draws
// them, Kit.spray hangs them). The shader decides for every pixel how much leaf
// is there, and lets the sun through what is.
import { BufferGeometry, DoubleSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';
import { around } from './around.ts';
import { bounced } from './bounce/bounce.ts';
import { clearCast, clearMaterial } from './clear.ts';
import { CLOUDS, COMMON, LIGHT, MATTER } from './glsl.ts';
import { GROVE_BARK, planted } from './grove.ts';
import type { Mesh as Cut } from './kit.ts';
import { look } from './look.ts';
import { leafy, matter } from './matter.ts';
import { toGeometry, VERT } from './paint.ts';
import { bySlices } from './slices.ts';
import { stand } from './woods.ts';
import { wireMaterial } from './wires.ts';

/** How much leaf there is. Up close that is yes or no. Farther off it is bunches of leaves that are there or not, and only when a whole card is no bigger than a few pixels does it show the share. */
const COVER = /* glsl */`
float leafAt(vec2 g,vec2 gx,vec2 gy,float layer,out vec4 A,out float mip){
  float size=float(textureSize(uMatA,0).x); mip=max(.5*log2(max(dot(gx,gx),dot(gy,gy))*size*size+1e-9),0.);
  // The sheet goes round. A leaf's tip mustn't find the foot of the next one.
  float edge=.5*exp2(min(ceil(mip),6.))/size; g.y=clamp(g.y,edge,1.-edge);
  A=textureGrad(uMatA,vec3(g,layer),gx,gy); return A.a*(1.+min(mip,5.)*.055);
}
/** A bough that is too far off to show its leaves is a blot with a soft edge. But a bough is made of twigs that look like a bough. So the same drawing is laid over it once more, as many times smaller as it takes for a leaf to be as large as a pixel, and turned another way on every card. It gives a crown its ragged edge, its holes and its thousand small lights, from any distance, and nothing jumps when it gets smaller by half. */
float twigs(vec2 g,vec2 gx,vec2 gy,float layer,float mip,float dice){
  float k=mip-1.7; if(k<=0.) return .5; float o=exp2(floor(k)),c=cos(dice*40.),s=sin(dice*40.); mat2 R=mat2(c,s,-s,c); vec2 h=R*(g-.5)*o+dice*vec2(7.3,3.1); h+=sin(h.yx*2.1+dice*vec2(31.,17.))*.24; gx=R*gx*o; gy=R*gy*o;
  return mix(.5,mix(textureGrad(uMatA,vec3(h,layer),gx,gy).a,textureGrad(uMatA,vec3(h*2.+.37,layer),gx*2.,gy*2.).a,fract(k)),smoothstep(0.,1.,k));
}
/** The end of a clump: blade by blade there is less of it. */
float frayed(float a,vec2 g){ return a-vMore.w*(.25+1.1*fract(sin(floor(g.x*46.)*12.9898)*43758.5453)); }
/** Where a pixel can only be covered or not, a crowd of pixels has to show the share between them. */
bool gone(float a,float mip){ return a<mix(.45,.27+.36*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),smoothstep(1.,4.,mip)); }`;

const FRAG = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${COMMON}
${CLOUDS}
${MATTER}
${LIGHT}
uniform float uCave, uWet, uFine;
varying vec4 vPaint; varying vec3 vAt, vOwn, vN; varying vec4 vSurf, vEdge, vMore; varying vec2 vGrain;
${COVER}
void main(){
  /*first*/
  #ifdef GROVE
${GROVE_BARK}
  #endif
  int id=int(vSurf.x+.5); vec4 k0=kind(id,0),k2=kind(id,2),A; vec2 g=vGrain,gx=dFdx(g),gy=dFdy(g);
  // Far off, a crown that is only smooth looks like a cloud. It is let keep a little more than a pixel can hold.
  bool crown=id==71||id==87||id==167||id==231||id==247; if(crown){ gx*=.62; gy*=.62; } float mip,a=leafAt(g,gx,gy,k0.x,A,mip); if(vMore.w>.01) a=frayed(a,g); float twig=.5; if(id==231||id==247){ twig=twigs(g,gx,gy,k0.x,mip,vMore.y); a*=.24+1.42*twig; }
  vec3 eye=cameraPosition,V=normalize(eye-vAt),px=dFdx(vAt),py=dFdy(vAt),card=normalize(cross(px,py)+1e-12); if(dot(card,V)<0.) card=-card;
  // What can't turn to the eye, or only a little, leaves rather than being seen from the edge.
  if(id!=103&&id!=199) a*=smoothstep(.04,.26,dot(card,V));
  float cover=uFine>.5&&uDirect<.5?mix(clamp((a-.45)/max(fwidth(a),mix(.05,.60,smoothstep(1.,4.5,mip)))+.5,0.,1.),min(a*1.2,1.),smoothstep(5.,7.5,mip)):gone(a,mip)?0.:1.; if(cover<.03) discard;
  #ifdef GROVE
  if(lost) discard;
  #endif
  vec4 B=textureGrad(uMatB,vec3(g,k0.x),gx,gy); vec3 out_=normalize(vN),T,BT; grainOf(card,px,py,gx,gy,T,BT); float fine=1.-smoothstep(1.,4.5,mip),round_=1.-smoothstep(3.5,7.,mip);
  // Between one leaf and the next below it is a drop, and no drawing says which way a drop looks. The sun mustn't find it.
  vec2 slope=B.xy*2.-1.; slope*=round_*(1.-smoothstep(.45,.95,length(slope)))*smoothstep(.55,.95,A.a);
  // A crown is one thing. Seen from far enough no card may give itself away by the way it is turned. Close by, every spray is a round thing of its own.
  float near=1.-smoothstep(8.,40.,length(eye-vAt)); vec2 swell=id==103||id==199||id==119||id==135||id==151?vec2(0.):(g-vec2(.5,.52))*mix(.5,1.5,near);
  vec3 n=normalize(out_*.80+card*mix(.08,.24,near)+T*(slope.x+swell.x)+BT*(slope.y+swell.y)); float nv=max(dot(n,V),.42);
  // No two branches are the same green, and what lies under a leaf is dark. From far off that dark is mixed in with everything else.
  vec3 body=pow(vPaint.rgb,vec3(2.2))*A.rgb*A.rgb*4.*mix(vec3(.93,.97,.96),vec3(1.07,1.03,.98),vMore.y)*(.80+.40*vnoise3(vAt*.42))*mix(mix(.72,1.28,vnoise3(vAt*vec3(5.,7.,5.))),1.,fine*fine); float gap=mix(1.,smoothstep(.02,.60,B.w),.62*(crown?round_:fine))*mix(.70,1.,crown?round_:fine), occ=mix(vPaint.a,1.,.22), rough=mix(.86,clamp(k2.x+(B.z-.5)*.7,.38,1.),fine*fine*(crown?1.-smoothstep(3.,13.,length(eye-vAt)):1.));
  if(id==135) body*=marsh(clamp(g.y,0.,1.)); else if(id==151) body*=mix(vec3(1.),vec3(1.9,1.35,1.3),uSeason.z*.8);
  if(uWet>.004){ body*=1.-.30*uWet; rough=mix(rough,.22,uWet*.7); }
  airAt(vAt,out_,1.);
  // The shade of one card on the next has a straight edge. That of a leaf on a leaf is all over the place.
  float facing=dot(n,uSun),own=(B.w-.5)*fine,shade=castShade(vAt+uSun*(.30+own*.3)+(T*(vnoise3(vAt*8.5)*.6+vnoise3(vAt*27.)*.5-.55+own*.5)+BT*(vnoise3(vAt*8.5+31.7)*.6+vnoise3(vAt*27.+7.9)*.5-.55-own*.5))*.62,out_); 
  // A crown is in its own shade, also where nothing casts any. How much of the sky a leaf has is written on it, and which side of the sky that is; so it can be asked for the sun. The bunches that stand out of a spray are the first to get any.
  if(crown){ float cap=1.-vPaint.a+(.56-B.w)*.75*round_-(twig-.5)*.8; shade*=mix(id==247?.28:.06,1.,smoothstep(cap-.32,cap+.24,dot(normalize(out_+(T*swell.x+BT*swell.y)*.7),uSun))); }
  vec3 sun=uSunColor*shade*mix(.45,1.,occ)*gap, warm=body*(id==119?vec3(1.05,1.02,.92):vec3(1.16,1.18,.54));
  body*=.64+.72*twig; /* Needles are round, and stand every way. */ float wrap=id==247?.65:.25; vec3 c=body*sun*clamp((facing+wrap)/(1.+wrap),0.,1.);
  // Light that has been through a leaf comes out yellow. Through a whole bunch of them it hardly comes out, so what glows is the edge.
  float bunch=id==103||id==119||id==199?0.:smoothstep(.30,.92,textureLod(uMatA,vec3(g,k0.x),max(log2(float(textureSize(uMatA,0).x))-4.4,mip)).a);
  c+=warm*sun*clamp(.60-facing*.75,0.,1.)*(.20+.95*pow(clamp(dot(-V,uSun),0.,1.),4.))*mix(1.,.20,bunch);
  // The leaves of a crown shine each their own way, so from across a street all that is left of it is a little light on everything.
  float r2=rough*rough; if(facing>0.){ vec3 h=normalize(uSun+V); c+=sun*(crown?1.05:1.6)*facing*min(ggx(r2*r2,max(dot(n,h),0.)),12.)*shadowing(r2*r2,nv,facing)*fresnel(vec3(.04),max(dot(V,h),0.)); }
  float shut=occ*gap; c+=(body*page(n)*.82+warm*page(-n)*.30)*shut; vec3 r=reflect(-V,n); c+=mix(along_(r),page(r),.55)*mirrored(vec3(.03),rough,nv)*shut*shut*.6;
  for(int i=0;i<LAMPS;i++){
    if(abs(uLampRoom[i]-airRoom)>.5) continue; vec3 l=uLampAt[i].xyz-vAt; float R=uLampAt[i].w,d2=dot(l,l); if(d2>=R*R) continue;
    float nl=dot(n,l/sqrt(max(d2,1e-4))); c+=(body*clamp((nl+.35)/1.35,0.,1.)+warm*clamp(-nl,0.,1.)*.45)*uLampTint[i]*reachOf(d2,R)*mix(.5,1.,occ)*gap;
  }
  vec4 h=hazeAt(vAt,eye); if(airRoom>-.5) h.rgb=mix(h.rgb,vec3(airL[0].x,airL[1].x,airL[2].x)*2.,uCave); c=mix(c,h.rgb,h.a);
  gl_FragColor=vec4(grade(c,gl_FragCoord.xy),uDirect>.5?1.:cover);
}`;

const SHOWN = FRAG.replaceAll('LAMPS', '8');
const CAST = `#include <common>\n${MATTER}\nvarying vec4 vSurf, vMore; varying vec2 vGrain;\n${COVER}\nvoid main(){ int id=int(vSurf.x+.5); if(id>=71&&(id&15)==7){ vec2 gx=dFdx(vGrain),gy=dFdy(vGrain); vec4 A; float mip,a=leafAt(vGrain,gx,gy,kind(id,0).x,A,mip); if(vMore.w>.01) a=frayed(a,vGrain); if(gone(a,mip)) discard; } gl_FragColor=vec4(1.); }`;
let shown: ShaderMaterial | null = null, cast: ShaderMaterial | null = null;
/** All the leaves in town. */
export function leafMaterial(): ShaderMaterial {
  return shown ??= new ShaderMaterial({
    vertexShader: VERT, fragmentShader: SHOWN, lights: true, side: DoubleSide, shadowSide: DoubleSide, alphaToCoverage: true, defines: { LEAVES: 1 },
    uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...look, ...matter, ...bounced, ...around, ...leafy, uIndoor: { value: 1 } },
  });
}
/** The shade of a leaf has the shape of the leaf. Whatever else stands in the same piece is shut. */
export function leafCast(): ShaderMaterial {
  return cast ??= new ShaderMaterial({
    vertexShader: VERT, side: DoubleSide, defines: { LEAVES: 1, CAST: 1 }, uniforms: { ...look, ...matter },
    fragmentShader: CAST,
  });
}

/** The layer small things are in. The sun, the river and the brass don't look there. */
export const DETAIL = 2;
/** Something from the shop, standing: whatever is solid in one paint, its leaves in theirs, and its windows in none to speak of. */
export function standing(cut: Cut, paint: ShaderMaterial): Mesh {
  if (cut.nursery) planted(cut.nursery);
  const g = toGeometry(cut), woods = cut.trees && stand(cut.trees, { shown: SHOWN, cast: CAST }), n = cut.index.length, clear = cut.clear ?? n, leaf = cut.leaf ?? clear, hand = cut.near ?? leaf, fine = cut.fine ?? hand, near: [number, number] | undefined = hand < leaf ? [hand, leaf] : undefined, wire = cut.wire ?? fine, hung = wire < fine, some = leaf - fine > 240 || (hung && fine < leaf), big = hung ? wire : some ? fine : leaf;
  const share = (from: number, to: number, name: string): Mesh => { const f = new BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) f.setAttribute(k, a); f.setIndex(g.index); f.setDrawRange(from, to - from); f.boundingSphere = g.boundingSphere; f.boundingBox = g.boundingBox; const d = new Mesh(f, paint); d.layers.set(DETAIL); d.receiveShadow = true; d.castShadow = false; d.name = name; return bySlices(d, cut.slices, undefined, near); };
  const on = (m: Mesh): Mesh => {
    if (woods) m.add(...woods);
    if (hung) {
      const lines = share(wire, fine, 'wires');
      lines.material = wireMaterial();
      m.add(lines);
    }
    if (some) { const d = share(fine, leaf, 'fine'); m.add(d); m.userData.fine = d; }
    return bySlices(m, cut.slices, undefined, some ? undefined : near);
  };
  if (big === n) return on(new Mesh(g, paint));
  if (big > 0) g.addGroup(0, big, 0); if (clear > leaf) g.addGroup(leaf, clear - leaf, 1); if (n > clear) g.addGroup(clear, n - clear, 2);
  if (n === leaf) return on(new Mesh(g, [paint])); const m = new Mesh(g, [paint, leafMaterial(), clearMaterial()]); m.customDepthMaterial = clear > leaf ? leafCast() : clearCast(); return on(m);
}
