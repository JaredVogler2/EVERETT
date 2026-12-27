// The woods behind everything. Nobody can walk there, so a tree is one card with
// its picture on it that turns to whoever is looking. The picture says what the
// tree is made of and how much of the sky gets in to each part of it, and the
// light is done here, now, so the same wood goes gold in the evening and gray in
// the rain, and one side of every crown is in the shade of the other.
import { DataTexture, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Sphere, Texture, UniformsLib, UniformsUtils, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { around } from './around.ts';
import { bounced } from './bounce/bounce.ts';
import { CLOUDS, COMMON, LIGHT, MATTER } from './glsl.ts';
import { ACROSS, grove } from './grove.ts';
import { KIND, KINDS, SHEET, STRIDE } from './land/kinds.ts';
import { look } from './look.ts';
import { fileAt, leafy, matter } from './matter.ts';

const none = (): Texture => { const t = new DataTexture(new Uint8Array([90, 100, 60, 0]), 1, 1); t.needsUpdate = true; return t; };
const own = { uWoodA: { value: none() }, uWoodB: { value: none() }, uKind: { value: KINDS.map((k, i) => new Vector4(k.half * 2 / k.high, 7 + 16 * k.leaf, i === KIND.gum ? 1 : 0, 0)) }, /** How far each of them has gone over from its picture into a tree that stands there (grove.ts), and whether that counts here. */ uLevel: { value: none() }, uSolid: { value: 0 } };

const VERT = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 aStand, aHow; uniform vec4 uKind[${KINDS.length}]; uniform sampler2D uLevel; uniform float uTime, uSolid; uniform vec3 uWind;
varying float vBuilt; varying vec3 vAt, vRight, vToward; varying vec2 vCell; varying vec4 vHow; varying vec2 vWhat;
void main(){
  int k=int(aHow.x+.5); vWhat=uKind[k].yz; vec3 foot=(modelMatrix*vec4(aStand.xyz,1.)).xyz, to=vec3(cameraPosition.x-foot.x,0.,cameraPosition.z-foot.z); to/=max(length(to),1e-3); vRight=vec3(to.z,0.,-to.x); vToward=to;
  // Near enough, it is no picture: it stands there (grove.ts).
  vBuilt=uSolid>.5?texelFetch(uLevel,ivec2(gl_InstanceID%${ACROSS},gl_InstanceID/${ACROSS}),0).r:0.;
  float h=aStand.w,w=h*uKind[k].x*abs(aHow.y); vec2 c=position.xy;
  vec3 at=foot+vRight*c.x*w+vec3(0.,c.y*h-.02*h,0.); at.xz+=uWind.xz*c.y*c.y*h*.006*sin(uTime*(.7+aHow.z*.5)+foot.x*.11+foot.z*.07); vAt=at;
  vec2 u=vec2(aHow.y<0.?.5-c.x:.5+c.x,c.y); vCell=(vec2(float(k%${SHEET.cols}),float(${SHEET.rows - 1}-k/${SHEET.cols}))+u)/vec2(${SHEET.cols}.,${SHEET.rows}.); vHow=vec4(aHow.y<0.?-1.:1.,aHow.z,aHow.w,c.y);
  vec4 worldPosition=vec4(at,1.); gl_Position=projectionMatrix*viewMatrix*worldPosition; if(vBuilt>.995) gl_Position=vec4(0.,0.,2.,1.);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  for(int i=0;i<NUM_DIR_LIGHT_SHADOWS;i++) vDirectionalShadowCoord[i]=vec4(0.);
  #endif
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
uniform sampler2D uWoodA, uWoodB; uniform float uFine, uWet;
varying float vBuilt; varying vec3 vAt, vRight, vToward; varying vec2 vCell, vWhat; varying vec4 vHow;
void main(){
  /*first*/
  vec4 A=texture2D(uWoodA,vCell); vec2 px=vCell*vec2(${SHEET.cols * SHEET.cell}.,${SHEET.rows * SHEET.cell}.),gx=dFdx(px),gy=dFdy(px); float mip=max(.5*log2(max(dot(gx,gx),dot(gy,gy))+1e-9),0.),side=fract(vCell.x*${SHEET.cols}.),rim=exp2(mip)/${SHEET.cell}.;
  // Small pictures of one tree run into the next one on the sheet, so they stop a little short of it.
  float a=A.a*(1.+min(mip,4.)*.08)*smoothstep(rim*.5,rim*1.5+.003,min(1.-vHow.w,min(side,1.-side)));
  // The picture ends at a hand's breadth. Below that its edge is broken up the way leaves would do it.
  vec2 on=vec2(dot(vAt,vRight),vAt.y); float wide=max(length(vec2(dFdx(on.x),dFdy(on.x))),1e-4),near=1.-smoothstep(.035,.20,wide),leaves=1.;
  if(near>.01&&a>.02){ vec4 k=kind(int(vWhat.x+.5),0); vec4 q=texture2D(uMatA,vec3(on*.62+vHow.y*7.,k.x)),w=texture2D(uMatA,vec3(on.yx*.29+vHow.y*3.,k.x)); a+=((q.a-.40)*.62+(w.a-.40)*.50)*near*(1.-.85*smoothstep(.9,1.,A.a)); leaves=mix(1.,.62+.62*q.a+.36*w.a,near*smoothstep(.02,.18,vHow.w)); }
  float cover=uFine>.5&&uDirect<.5?clamp((a-.46)/max(fwidth(a),mix(.62,.86,smoothstep(.5,2.5,mip)))+.5,0.,1.):a<mix(.45,.12+.70*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),smoothstep(.3,2.,mip))?0.:1.; if(cover<.03||vBuilt>.001&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<vBuilt) discard;
  // Which part of the sky sees this leaf. What the sun reaches is that, asked in one direction.
  vec4 F=texture2D(uWoodB,vCell); vec3 o=(F.xyz-.5)/1.5,V=normalize(cameraPosition-vAt); o.x*=vHow.x; o=vRight*o.x+vec3(0.,o.y,0.)+vToward*o.z; float open_=F.w/1.6,under=mix(1.,smoothstep(-.10,.80,vHow.w),vHow.z);
  float sees=smoothstep(.22,1.05,(open_+3.*dot(o,uSun))/(.5+.75*max(uSun.y,0.)))*under, back=dot(V,uSun);
  vec3 body=A.rgb*A.rgb*mix(vec3(.78,.86,.92),vec3(1.20,1.08,.94),vHow.y)*leaves*mix(vec3(1.),vec3(2.7,.86,.55),vWhat.y*uSeason.y), warm=body*vec3(1.14,1.14,.58); if(uWet>.004) body*=1.-.28*uWet;
  airAt(vAt,vec3(0.,1.,0.),1.); vec3 sun=uSunColor*sees*smoothstep(-.05,.02,uSun.y);
  // A crown is ten thousand leaves turned every way there is. With the sun behind you they send it back, and with the sun behind them they let it through.
  vec3 c=sun*mix(.50,.71,smoothstep(.05,.6,uSun.y))*(body*(.62+.24*back)+warm*(.18-.12*back+1.1*pow(clamp(-back,0.,1.),7.))); c+=1.10*(body*page(normalize(o+vec3(0.,.08,0.)))+warm*page(-V)*.16)*min(open_*2.1,1.)*mix(.45,1.,under);
  /*crown*/
  vec4 h=hazeAt(vAt,cameraPosition); c=mix(c,h.rgb,h.a); gl_FragColor=vec4(grade(c,gl_FragCoord.xy),uDirect>.5?1.:cover);
}`;

let shown: ShaderMaterial | null = null;
const material = (): ShaderMaterial => shown ??= new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG.replaceAll('LAMPS', '8'), lights: true, alphaToCoverage: true, defines: { WOODS: 1 }, uniforms: { ...UniformsUtils.clone(UniformsLib.lights), ...look, ...matter, ...bounced, ...around, ...leafy, ...own } });

const card = new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]);
/** Trees as they come from the shop (`Mesh.trees`), standing: their pictures, and the ones among them that are near. */
export function stand(trees: Float32Array, shader: { shown: string; cast: string }): Mesh[] {
  const g = new InstancedBufferGeometry(), n = trees.length / STRIDE, at = new Float32Array(n * 4), how = new Float32Array(n * 4), mid = new Vector3(), p = new Vector3(); let r = 0;
  for (let i = 0; i < n; i++) { at.set(trees.subarray(i * STRIDE, i * STRIDE + 4), i * 4); how.set(trees.subarray(i * STRIDE + 4, i * STRIDE + 8), i * 4); mid.x += at[i * 4] / n; mid.y += at[i * 4 + 1] / n; mid.z += at[i * 4 + 2] / n; }
  for (let i = 0; i < n; i++) r = Math.max(r, p.set(at[i * 4], at[i * 4 + 1], at[i * 4 + 2]).distanceTo(mid) + at[i * 4 + 3] * 1.2);
  g.setAttribute('position', new BufferAttribute(card, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aStand', new InstancedBufferAttribute(at, 4)); g.setAttribute('aHow', new InstancedBufferAttribute(how, 4)); g.instanceCount = n; g.boundingSphere = new Sphere(mid, r);
  const m = new Mesh(g, material()), near = grove(trees, shader); m.name = 'woods'; m.castShadow = false; m.receiveShadow = false;
  m.onBeforeRender = (_r, _s, camera) => { own.uSolid.value = near.aim(camera) ? 1 : 0; own.uLevel.value = near.level; m.material.uniformsNeedUpdate = true; }; return [m, near.mesh];
}

/** The sheet of pictures, taken apart for the graphics card. */
export class Woods {
  private r: WebGLRenderer; private a: WebGLRenderTarget | null = null; private b: WebGLRenderTarget | null = null; private img: ImageBitmap | null = null; private due = 1; private over = false;
  constructor(r: WebGLRenderer) { this.r = r; }
  /** Not there yet. */ get waiting(): number { return this.due; }
  async load(): Promise<void> { try { const f = await fetch(fileAt('matter/woods.webp')); if (!f.ok) throw new Error(String(f.status)); this.img = await createImageBitmap(await f.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { console.warn('the far trees', e); this.due = 0; } }
  /** Called with every picture, and does something once. */
  tend(): void { if (!this.img || this.a || this.over) return; this.draw(); this.due = 0; }
  private draw() {
    const r = this.r, wide = SHEET.cols * SHEET.cell, tall = SHEET.rows * SHEET.cell, t = new Texture(this.img as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true;
    const make = (n: number) => new WebGLRenderTarget(wide / n, tall / n, { depthBuffer: false, format: RGBAFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 2 }), scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mat = new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uSheet: { value: t }, uWhat: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D uSheet; uniform int uWhat; varying vec2 vUv; vec4 at(float x,float y,float k){ return texture2D(uSheet,vec2((x+vUv.x*k)/2.,(y+(1.-vUv.y)*k)/1.5)); } void main(){ gl_FragColor=uWhat==0?vec4(at(0.,0.,1.).rgb,at(1.,0.,1.).g):vec4(at(0.,1.,.5).g,at(.5,1.,.5).g,at(1.,1.,.5).g,at(1.5,1.,.5).g); }' });
    const quad = new Mesh(new PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad); this.a = make(1); this.b = make(2); const was = r.getRenderTarget(); r.setRenderTarget(this.a); r.render(scene, cam); mat.uniforms.uWhat.value = 1; r.setRenderTarget(this.b); r.render(scene, cam); r.setRenderTarget(was);
    own.uWoodA.value = this.a.texture as never; own.uWoodB.value = this.b.texture as never; quad.geometry.dispose(); mat.dispose(); t.dispose();
  }
  /** The graphics card was taken away and has come back empty. */
  again(r = this.r) { this.r = r; this.a = this.b = null; if (this.img) this.draw(); }
  dispose() { this.over = true; this.a?.dispose(); this.b?.dispose(); this.img?.close(); }
}
