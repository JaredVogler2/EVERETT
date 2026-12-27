// The trees one can nearly walk up to. They come from the nursery as lists of
// limbs and sprays, and the graphics card is told only how much of which list
// to stand where: more of it for a near tree, less for a far one, and every
// spray a little bigger the fewer there are. So a wood of a hundred trees is
// one thing to draw, and no tree ever jumps from one shape to another. Past
// `reach` it goes over into its picture (woods.ts), dot by dot, in less than
// a second, and it doesn't come back for anybody who only leans forward.
import { BufferAttribute, DataTexture, DoubleSide, FloatType, Frustum, InstancedBufferGeometry, Matrix4, Mesh, NearestFilter, RedFormat, RGBAFormat, RGBAIntegerFormat, ShaderMaterial, Sphere, UniformsLib, UniformsUtils, UnsignedByteType, UnsignedIntType, Vector3, Vector4, type Camera } from 'three';
import { around } from './around.ts';
import { bounced } from './bounce/bounce.ts';
import { pruned } from './land/chart.ts';
import { KINDS, STRIDE } from './land/kinds.ts';
import { FULL, type Nursery } from './land/nursery.ts';
import { look } from './look.ts';
import { leafy, matter } from './matter.ts';

/** At most so many trees in one picture, and so many items to a row of the list. */
const MOST = 144, ROW = 1024;
/** How far off a tree is still built, and how many limbs and sprays there may be in one picture of it all. Set with the tier. */
export const groves = { reach: 80, most: 12000 };
/** How long going over takes, in milliseconds, how far off a tree casts its shade, and how the levels of all of them lie in their texture. */
const OVER = 700, SHADE = 46; export const ACROSS = 64;
/** Numbers to a tree in its texture: where and how big; how it is turned, how wide, its shade and the length of its list; which way the road is, and how far. */
const EACH = 12;
const none = new DataTexture(new Uint32Array(4), 1, 1, RGBAIntegerFormat, UnsignedIntType); none.internalFormat = 'RGBA32UI'; none.needsUpdate = true;
const nowhere = new DataTexture(new Float32Array(4), 1, 1, RGBAFormat, FloatType); nowhere.needsUpdate = true;
const own = { uItems: { value: none }, uTrees: { value: nowhere }, uPick: { value: Array.from({ length: MOST }, () => new Vector4()) }, uPicks: { value: 0 } };
let lists: Uint32Array | null = null;
/** The lists have come from the shop. */
export function planted(n: Nursery): void {
  const many = n.items.length / 4, rows = Math.ceil(many / ROW), full = new Uint32Array(rows * ROW * 4); full.set(n.items); own.uItems.value.dispose();
  const t = new DataTexture(full, ROW, rows, RGBAIntegerFormat, UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; own.uItems.value = t; lists = n.at;
}

export const GROVE_VERT = /* glsl */`
#include <common>
uniform highp usampler2D uItems; uniform highp sampler2D uTrees; uniform vec4 uPick[${MOST}]; uniform int uPicks; uniform float uTime, uStill; uniform vec3 uWind;
varying vec4 vPaint; varying vec3 vAt, vOwn, vN; varying vec4 vSurf, vEdge, vMore; varying vec2 vGrain;
vec3 way(vec2 o){ vec3 d=vec3(o,1.-abs(o.x)-abs(o.y)); if(d.z<0.) d.xy=(1.-abs(d.yx))*vec2(d.x<0.?-1.:1.,d.y<0.?-1.:1.); return normalize(d); }
vec4 bytes(uint v){ return vec4(float(v&255u),float((v>>8)&255u),float((v>>16)&255u),float(v>>24)); }
void main(){
  // Whose turn is it? The trees are told where in the row each of them begins. Halve the row until one is left.
  float me=float(gl_InstanceID); int lo=0,hi=max(uPicks-1,0); for(int i=0;i<8;i++){ if(lo>=hi) break; int m=(lo+hi+1)/2; if(me<uPick[m].x) hi=m-1; else lo=m; }
  vec4 pick=uPick[lo]; float j=me-pick.x, many=floor(pick.y), keep=fract(pick.y)*1.0101; int t=int(pick.z+.5)*3, c=(int(pick.w+.5)+int(j+.5))*2, wide_=textureSize(uTrees,0).x;
  vec4 T0=texelFetch(uTrees,ivec2(t%wide_,t/wide_),0),T1=texelFetch(uTrees,ivec2((t+1)%wide_,(t+1)/wide_),0),T2=texelFetch(uTrees,ivec2((t+2)%wide_,(t+2)/wide_),0); uvec4 A=texelFetch(uItems,ivec2(c%${ROW},c/${ROW}),0),B=texelFetch(uItems,ivec2(c%${ROW}+1,c/${ROW}),0);
  T0.xyz=(modelMatrix*vec4(T0.xyz,1.)).xyz;
  // Every tree of a kind is the same tree, turned another way, wider or narrower, and leaning a little.
  float s_=sin(T1.x),c_=cos(T1.x),big=T0.w,fat=T1.y; mat3 stand=mat3(modelMatrix)*mat3(c_*fat,0.,-s_*fat, T1.z*.05-.025,1.,.02-T1.z*.04, s_*abs(fat),0.,c_*abs(fat))*big;
  float share=many/max(T1.w,1.), tail=mix(clamp((many-j)/(.16*many+1.),0.,1.),1.,smoothstep(.90,1.,share)); vec2 q=position.xy, zl=vec2(unpackSnorm2x16(A.y).x,unpackUnorm2x16(A.y).y);
  vec3 p=vec3(unpackSnorm2x16(A.x),zl.x)*${FULL.place}., d=way(unpackSnorm2x16(A.z)); float l=zl.y*${FULL.long}.; vec4 paint=bytes(B.y),light=bytes(B.z)/255.; int id=int(paint.w+.5); vec3 X; vec2 ends=vec2(0.); float loose=0.;
  // Nothing hangs into a road. Whatever has its middle over one, or nearly, is only there if a truck gets by under it.
  if(T2.w>.5){ vec3 m=stand*(p+d*l*.6); float over=dot(m.xz,T2.xy)-T2.z; if(over>-.8&&m.y<min(4.7,2.9+over*1.1)){ gl_Position=vec4(2.,2.,2.,1.); return; } }
  if((B.w&32768u)!=0u){
    // A limb: a strip that shows its broad side to whoever looks, and is told to look round. Both ends are round too, so that the next one can go on from there in any direction, and it lies as far out as its bark, so that a trunk hides where its limbs begin.
    vec2 r=max(unpackUnorm2x16(A.w)*${FULL.girth}.*big*mix(.25,1.,tail),vec2(1e-3)); vec3 a=T0.xyz+stand*p,D=stand*d*l,D1; float L=length(D),s=mix(-r.x,L+r.y,q.y),R=mix(r.x,r.y,q.y); D1=D/max(L,1e-4); X=a+D1*s; vec3 S=cross(D1,normalize(cameraPosition-X)); S/=max(length(S),1e-3);
    R=max(R,min(distance(cameraPosition,X)*.00034,.05)*tail); X+=S*q.x*2.*R; ends=vec2(-s/r.x,(s-L)/r.y); X+=normalize(cameraPosition-X)*R*.7; vec3 V=normalize(cameraPosition-X); vN=normalize(V-D1*dot(D1,V)*.8); vOwn=S; vEdge=vec4(q.x*2.*R,R,keep,1.); vGrain=vec2(R,unpackUnorm2x16(B.x).y*4.*big+s); vPaint=vec4(paint.rgb/255.,mix(light.x,light.y,q.y));
  } else {
    float more=min(1.6,inversesqrt(max(share*.95,.05))), k=mix(more,1.,smoothstep(.90,1.,share))*tail, w=unpackUnorm2x16(B.x).y*${FULL.wide}.; vec3 S=stand*way(unpackSnorm2x16(A.w)),D=stand*d;
    // Fewer sprays are bigger ones, and they grow from where their leaves are and not from the foot.
    vec3 a=T0.xyz+stand*(p+d*l*.62*(1.-k)); if((B.w&16384u)!=0u){ vec3 V=normalize(cameraPosition-a-D*l*k*.5),D1=normalize(D),e=normalize(D1-V*dot(D1,V)*.5),s=cross(e,V); float n=length(s); D=e*big; if(n>1e-3) S=s/n*big; }
    X=a+D*l*k*q.y+S*w*k*q.x; vN=normalize(stand*way(vec2(float(int(B.x<<24)>>24),float(int(B.x<<16)>>24))/127.)); vOwn=S; vEdge=vec4(0.,0.,keep,0.);
    vec4 uv=vec4(float((B.w>>16)&15u),float((B.w>>20)&15u),float((B.w>>24)&15u),float(B.w>>28))/8.; vGrain=vec2(mix(uv.x,uv.y,q.x+.5),mix(uv.z,uv.w,q.y));
    vPaint=vec4(paint.rgb/255.*mix(vec3(.88,.92,.98),vec3(1.12,1.06,.94),fract(T1.z*7.31)),mix(light.x,light.y,q.y)); loose=mix(float(B.w&127u),float((B.w>>7)&127u),q.y)/127.;
  }
  if(loose>.003){ float t=uTime*(1.-uStill),gust=.55+.45*sin(t*.37+X.x*.021+X.z*.017),a=sin(t*1.7+X.x*.9+X.z*.6)+.5*sin(t*3.1+X.x*2.3-X.z*1.4+X.y); X+=uWind*(a*.055+.05)*loose*loose*gust*3.2; X.y-=abs(a)*.02*loose; }
  vAt=X; vSurf=vec4(float(id),ends,light.w); vMore=vec4(0.,light.z,0.,0.); gl_Position=projectionMatrix*(viewMatrix*vec4(X,1.));
}`;
/** What goes in front of the leaves' own shader. The dots that are gone here are the ones the picture shows. */
export const GROVE_BARK = /* glsl */`
  bool lost=vEdge.z<.999&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=vEdge.z;
  if(vEdge.w>.5){
    int id=int(vSurf.x+.5); float s=clamp(vEdge.x/vEdge.y,-.995,.995),b=max(max(vSurf.y,vSurf.z),0.),end=b>0.?1.-s*s-b*b:1.,whole=clamp(end/max(fwidth(end),1e-3)+.5,0.,1.); if(whole<(uFine>.5&&uDirect<.5?.03:.5)) discard; vec4 k0=kind(id,0),k2=kind(id,2); vec3 S=normalize(vOwn),up=normalize(cross(vN,S)),n0=normalize(vN*sqrt(1.-s*s)+S*s),V=normalize(cameraPosition-vAt); vec2 g=vec2(asin(s)*vEdge.y+vMore.y*7.,vGrain.y)*k0.yz,gx=dFdx(g),gy=dFdy(g); vec4 A=textureGrad(uMatA,vec3(g,k0.x),gx,gy),B=textureGrad(uMatB,vec3(g,k0.x),gx,gy); if(lost) discard;
    float mip=.5*log2(max(dot(gx,gx),dot(gy,gy))*float(textureSize(uMatA,0).x*textureSize(uMatA,0).x)+1e-9),fine=1.-smoothstep(1.5,5.,mip); vec2 slope=(B.xy*2.-1.)*fine; vec3 n=normalize(n0+normalize(cross(up,n0))*slope.x*.9+up*slope.y*.9); float occ=vPaint.a*mix(1.,smoothstep(.0,.5,B.w),.5*fine);
    vec3 body=pow(vPaint.rgb,vec3(2.2))*A.rgb*A.rgb*4.; if(uWet>.004) body*=1.-.35*uWet; airAt(vAt,n0,1.); float cap=1.-vPaint.a,shade=castShade(vAt+uSun*.2,n0)*mix(.10,1.,smoothstep(cap-.5,cap+.15,dot(normalize(n0+uSun*.6),uSun)));
    vec3 c=body*uSunColor*shade*max(dot(n,uSun),0.)+body*page(n)*occ; for(int i=0;i<LAMPS;i++){ if(abs(uLampRoom[i]-airRoom)>.5) continue; vec3 l=uLampAt[i].xyz-vAt; float R=uLampAt[i].w,d2=dot(l,l); if(d2<R*R) c+=body*max(dot(n,l/sqrt(max(d2,1e-4))),0.)*uLampTint[i]*reachOf(d2,R)*occ; }
    /*bark*/
    vec4 h=hazeAt(vAt,cameraPosition); c=mix(c,h.rgb,h.a); gl_FragColor=vec4(grade(c,gl_FragCoord.xy),uDirect>.5?1.:whole); return;
  }`;

let shown: ShaderMaterial | null = null, cast: ShaderMaterial | null = null;
const strip = new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), all = new Matrix4(), box = new Frustum(), ball = new Sphere(), eye = new Vector3(), mid = new Vector3();
/** The near ones among some trees. Before a picture is taken of anything they have to be told who takes it: `from` is where somebody is standing, if that is somebody else. Nobody answers for a looking glass. */
export interface Stand { mesh: Mesh; level: DataTexture; aim(camera: Camera, from?: Camera): boolean }
/** The near ones among these trees (`Mesh.trees`). `shader` is what leaves are drawn with, and what their shade is cut out with. */
export function grove(trees: Float32Array, shader: { shown: string; cast: string }): Stand {
  shown ??= new ShaderMaterial({ vertexShader: GROVE_VERT, fragmentShader: shader.shown, lights: true, side: DoubleSide, alphaToCoverage: true, defines: { GROVE: 1 }, uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...look, ...matter, ...bounced, ...around, ...leafy, ...own, uIndoor: { value: 1 } } });
  cast ??= new ShaderMaterial({ vertexShader: GROVE_VERT, fragmentShader: shader.cast, side: DoubleSide, defines: { GROVE: 1 }, uniforms: { ...look, ...matter, ...own } });
  const n = trees.length / STRIDE, wide = 256, tall = Math.max(1, Math.ceil(n * EACH / 4 / wide)), at = new Float32Array(wide * tall * 4), size = new Float32Array(n);
  for (let i = 0; i < n; i++) { const o = i * STRIDE, kind = KINDS[trees[o + 4]], big = trees[o + 3] / kind.high; at.set([trees[o], trees[o + 1], trees[o + 2], big, trees[o + 6] * 61.7 % 1 * 6.2832, trees[o + 5], trees[o + 6], 0], i * EACH); const road = pruned(trees[o], trees[o + 2]); if (road && road[2] < kind.half * big * 1.3) at.set([...road, 1], i * EACH + 8); size[i] = Math.max(kind.half, kind.high * .55) * big * 1.15; }
  const where = new DataTexture(at, wide, tall, RGBAFormat, FloatType); where.minFilter = where.magFilter = NearestFilter; where.needsUpdate = true; let counted: Uint32Array | null = null;
  const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(strip, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; g.boundingSphere = new Sphere(new Vector3(), Infinity); g.addEventListener('dispose', () => { where.dispose(); level.dispose(); });
  const mesh = new Mesh(g, shown); mesh.name = 'grove'; mesh.customDepthMaterial = cast; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const levels = new Uint8Array(ACROSS * Math.max(1, Math.ceil(n / ACROSS))), seen = new Float64Array(n).fill(-1e9), level = new DataTexture(levels, ACROSS, levels.length / ACROSS, RedFormat, UnsignedByteType); level.needsUpdate = true; let last = 0;
  const near: { i: number; d: number; want: number }[] = [];
  const aim = (camera: Camera, from: Camera = camera): boolean => {
    g.instanceCount = own.uPicks.value = 0; if (!lists || look.uDirect.value > .5) return false;
    if (counted !== lists) { counted = lists; for (let i = 0; i < n; i++) at[i * EACH + 7] = lists[trees[i * STRIDE + 4] * 2 + 1]; where.needsUpdate = true; }
    const seeing = camera === from, now = performance.now(), step = Math.min(255, (now - last) / OVER * 255), lens = 2 / Math.max(2, from.projectionMatrix.elements[5]), pick = own.uPick.value, reach = seeing ? groves.reach : Math.min(groves.reach, SHADE); if (seeing) last = now; let changed = false, sum = 0, items = 0; near.length = 0;
    box.setFromProjectionMatrix(all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld)); eye.setFromMatrixPosition(from.matrixWorld).applyMatrix4(all.copy(mesh.matrixWorld).invert());
    for (let i = 0; i < n; i++) { const o = i * EACH, d = Math.hypot(at[o] - eye.x, at[o + 2] - eye.z); if (d > reach + 6) { if (seeing && levels[i]) { levels[i] = 0; changed = true; } } else if (at[o + 7] && box.intersectsSphere(ball.set(mid.set(at[o], at[o + 1] + size[i] * .8, at[o + 2]), size[i]))) near.push({ i, d, want: 0 }); }
    near.sort((a, b) => a.d - b.d); const ends = near.length > MOST ? near[MOST - 16].d : reach;
    near.forEach((t, q) => {
      const v = levels[t.i], to = q < MOST && t.d < Math.min(reach, ends) - (v > 127 ? 0 : 4) ? 255 : 0, first = now - seen[t.i] > 400; let is = v; if (first || q >= MOST) is = to; else if (seeing) is = Math.round(to > v ? Math.min(to, v + step) : Math.max(to, v - step)); if (seeing) { seen[t.i] = now; if (is !== v) { levels[t.i] = is; changed = true; } } if (!is) return;
      // As many items as it takes for a spray to stay about as large on the picture. Those behind the first rows are mostly behind the first rows.
      t.want = at[t.i * EACH + 7] * Math.min(1, Math.max(.46, 38 / Math.max(t.d * lens, 1))) * (trees[t.i * STRIDE + 7] > .5 ? .75 : 1) * (seeing ? 1 : .36); sum += t.want;
    });
    if (changed) level.needsUpdate = true; const less = Math.min(1, groves.most * (seeing ? 1 : .36) / Math.max(sum, 1)); let picks = 0;
    for (const t of near) if (t.want && picks < MOST) { const many = Math.max(12, Math.floor(t.want * less)); pick[picks++].set(items, many + (seeing ? levels[t.i] / 255 : 1) * .99, t.i, lists[trees[t.i * STRIDE + 4] * 2]); items += many; }
    g.instanceCount = items; own.uPicks.value = picks; own.uTrees.value = where; return true;
  };
  mesh.onBeforeRender = (_r, _s, camera) => { aim(camera); mesh.material.uniformsNeedUpdate = true; };
  mesh.onBeforeShadow = (_r, _o, camera, sun) => { aim(sun, camera); if (mesh.customDepthMaterial instanceof ShaderMaterial) mesh.customDepthMaterial.uniformsNeedUpdate = true; };
  return { mesh, level, aim };
}
