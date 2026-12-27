// Rain: what falls, what jumps up where it lands, and what goes on dripping off
// the edges of things after it has stopped. Every few frames somebody looks
// straight down at the place and writes how high everything reaches, so it
// falls on roofs and not through them, and drips from the eaves that are there.
import {
  BufferAttribute, type Camera, Color, CustomBlending, DoubleSide, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NearestFilter, type Object3D,
  OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, RedFormat, type Scene, ShaderMaterial, Vector3, WebGLRenderTarget, type WebGLRenderer, ZeroFactor,
} from 'three';
import { LAMP_COUNT, look } from './look.ts';
import { COMMON } from './glsl.ts';
import { DETAIL } from './leaves.ts';

/** Half the width of the piece of town that is looked down on, in meters, and how high the looking is done from. */
const HALF = 14, UP = 40;
/** The three things a drop can be doing. */
const FALLS = 0, JUMPS = 1, DRIPS = 2;

const VERT = /* glsl */`
${COMMON}
attribute vec4 aDice; attribute float aKind;
uniform sampler2D uTop; uniform vec4 uTopAt; uniform vec3 uGo; uniform float uWet, uWidth;
uniform vec4 uLampAt[${LAMP_COUNT}]; uniform vec3 uLampTint[${LAMP_COUNT}];
varying vec2 vAt; varying vec4 vIs; varying vec3 vLit;
/** How high the highest thing here is. Off the edge of what was looked at there is nothing. */
float top(vec2 p){ vec2 q=(p-uTopAt.xy)/${(HALF * 2).toFixed(1)}; if(max(abs(q.x),abs(q.y))>.495) return -90.; return max(textureLod(uTop,vec2(q.x,-q.y)+.5,0.).r-90.,uTopAt.z); }
/** Stays where it is in the world and goes round to the other side when somebody walks out of it. */
vec2 round_(vec2 p,vec2 eye,float half_){ return mod(p-eye+half_,half_*2.)-half_+eye; }
float reach(float d2,float r){ float q=d2/(r*r); q=max(1.-q*q,0.); return 1.43/(d2+.6)*q*q; }
void main(){
  vec3 eye=cameraPosition, at=vec3(0.), axis=vec3(0.,-1.,0.); float t=uTime*(1.-uStill*.9), wide=0., show=0., tall=0.; vIs=vec4(aKind,0.,aDice.w,0.); vAt=vec2(position.x*2.,position.y);
  if(aKind<.5){
    // Close by every drop is seen for itself. Farther out they are longer, fainter, and stand for several.
    bool close_=aDice.w<.42; float box=close_?4.2:15., hurry=8.2+2.6*fract(aDice.w*13.7); vec3 v=vec3(uWind.x*(1.1+.9*fract(aDice.w*7.3)),-hurry,uWind.z*(1.1+.9*fract(aDice.w*7.3)));
    vec3 p=aDice.xyz*box*2.+v*t; at=vec3(round_(p.xz,eye.xz,box),mod(p.y-eye.y+box*.8,box*1.6)-box*.8+eye.y).xzy;
    float roof=top(at.xz); vec3 seen=v-uGo; axis=normalize(seen); tall=length(seen)*(close_?.018:.034); wide=close_?.0017:.0028; float d=length(at-eye);
    show=step(fract(aDice.x*97.3+aDice.y*31.7),uRain)*(close_?.34:.27)*smoothstep(.7,2.2,d)*(1.-smoothstep(box*.72,box*.98,d)); if(at.y-tall<roof) show=0.;
    // A roof that ends over there still ends over there for whatever the wind brings in under it.
    if(roof<at.y&&top(at.xz-v.xz/hurry*3.)>at.y+1.) show=0.;
  } else if(aKind<1.5){
    float beat=.26+.16*fract(aDice.w*5.1), go=t/beat+aDice.z*7., n=floor(go), f=fract(go); vec2 c=vec2(hash12(vec2(n,aDice.x*913.)),hash12(vec2(n+37.,aDice.y*577.))); at.xz=round_(c*16.,eye.xz,8.); at.y=top(at.xz); float d=length(at-eye);
    vIs.y=f; vIs.w=n; wide=.034+.030*fract(aDice.w*3.3); tall=wide; at.y+=wide*.92; show=step(fract(aDice.x*97.3),uRain)*.62*(1.-smoothstep(5.,8.,d))*step(-60.,at.y); axis=vec3(0.,-1.,0.);
  } else {
    // Feel about for an edge that something could fall off. If there is one, drip from it.
    float every=.55+1.3*aDice.z; vec2 p=round_(aDice.xy*22.,eye.xz,11.), way=aDice.w<.25?vec2(1.,0.):aDice.w<.5?vec2(-1.,0.):aDice.w<.75?vec2(0.,1.):vec2(0.,-1.); float hi=top(p), lo=hi, from=0., to=0.; bool found=false;
    if(hi>-60.) for(int i=1;i<=6;i++){ float s=float(i)*.16, h=top(p+way*s); if(hi-h>.9){ to=s; lo=h; found=true; break; } from=s; hi=h; }
    if(found){ for(int i=0;i<4;i++){ float s=(from+to)*.5, h=top(p+way*s); if(hi-h>.9){ to=s; lo=h; } else from=s; } at.xz=p+way*(to+.02);
      float go=t/every+aDice.x*5., f=fract(go)*every, hang=every*.35; float fall=max(f-hang,0.), y=4.9*fall*fall; bool sits=f<hang; at.y=hi-.015-(sits?.006*f/hang:y); tall=sits?.006:min(.012+9.8*fall*.016,.17); wide=sits?.0035*f/hang:.0022; float d=length(at-eye);
      show=smoothstep(.10,.55,uWet)*step(lo,at.y-tall)*(sits?.5:.62)*(1.-smoothstep(8.,11.,d)); }
  }
  if(show<.004){ gl_Position=vec4(0.,0.,2.,1.); return; }
  // A drop is as wide as it is, but never less than the picture can show. Then it is fainter instead.
  vec3 V=normalize(eye-at), side=normalize(cross(axis,V)+vec3(1e-5,0.,0.)); float d=length(eye-at), least=d*uWidth, w=max(wide,least); show*=aKind<.5||aKind>1.5?min(1.,wide/w*1.35):min(1.,wide/(least*4.));
  vec3 p=at+side*position.x*2.*w+axis*(aKind>.5&&aKind<1.5?(position.y-.5)*2.*w:position.y*tall);
  // It has the whole sky in it upside down, and any lamp that is near.
  vec3 lit=skyLight(vec3(0.,.25,0.))*.62+uSunColor*(.10+1.6*pow(max(dot(-V,uSun),0.),8.))*.5;
  for(int i=0;i<${LAMP_COUNT};i++){ vec3 l=uLampAt[i].xyz-at; float R=uLampAt[i].w*1.5, d2=dot(l,l); if(d2<R*R) lit+=uLampTint[i]*reach(d2,R)*(.20+1.25*pow(max(dot(-V,normalize(l)),0.),6.)); }
  vLit=lit; vec4 hz=hazeAt(at,eye); vLit=mix(vLit,hz.rgb,hz.a); vAt=vec2(position.x*2.,position.y); vIs.w=aKind<.5||aKind>1.5?show:show; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const FRAG = /* glsl */`
${COMMON}
varying vec2 vAt; varying vec4 vIs; varying vec3 vLit;
void main(){
  float a=vIs.w;
  if(vIs.x>.5&&vIs.x<1.5){
    // Five little ones thrown up out of the place where a big one came down.
    float f=vIs.y, on=0.; vec2 p=vec2(vAt.x,1.-vAt.y*2.);
    for(int i=0;i<5;i++){ float r=hash12(vec2(float(i)*7.1,vIs.z*91.)), s=(float(i)-2.)*.42+(r-.5)*.3; vec2 q=vec2(s*f*1.5,(.9+1.5*r)*f*2.-3.6*f*f-.92); float b=.13*(1.-f*.6); on=max(on,smoothstep(b,b*.35,length((p-q)*vec2(1.,.72)))); }
    float ring=smoothstep(.16,.0,abs(length(vec2(p.x,(p.y+.92)*3.2))-f*1.1))*(1.-f)*.6; a*=max(on*(1.-f*f),ring);
  } else a*=(1.-vAt.x*vAt.x)*smoothstep(0.,.18,vAt.y)*smoothstep(1.,.62,vAt.y);
  if(a<.004) discard; gl_FragColor=vec4(grade(vLit,gl_FragCoord.xy)*a,a);
}`;

export class Rain {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private top = new WebGLRenderTarget(512, 512, { type: HalfFloatType, format: RedFormat, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false });
  private down = new OrthographicCamera(-HALF, HALF, HALF, -HALF, .1, 120);
  /** Writes how high it is. Ninety is added, so that a place where nothing was drawn says nothing. */
  private high = new ShaderMaterial({ side: DoubleSide, vertexShader: 'varying float vUp; void main(){ vec4 w=modelMatrix*vec4(position,1.); vUp=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float vUp; void main(){ gl_FragColor=vec4(vUp+90.,0.,0.,1.); }' });
  private from = new Vector3(1e6, 0, 0); private was = new Vector3(1e6, 0, 0); private since = 99; private many: readonly number[] = [0, 0, 0];

  constructor() {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    this.mesh = new Mesh(g, new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      uniforms: { ...look, uTop: { value: this.top.texture }, uTopAt: { value: { x: 0, y: 0, z: 0, w: 0 } }, uGo: { value: new Vector3() }, uWidth: { value: .001 } },
    }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.layers.set(DETAIL); this.mesh.renderOrder = -.5; this.mesh.name = 'rain';
    this.down.up.set(0, 0, -1);
  }
  /** How many drops, how many splashes, how many drips, and how closely to look at the roofs. */
  resize(falls: number, jumps: number, drips: number, sharp: number) {
    if (this.many[0] !== falls || this.many[1] !== jumps || this.many[2] !== drips) {
      this.many = [falls, jumps, drips]; const n = falls + jumps + drips, dice = new Float32Array(n * 4), kind = new Float32Array(n); let s = 90210; const next = () => { s = Math.imul(s ^ (s >>> 15), 2246822507); s = Math.imul(s ^ (s >>> 13), 3266489909); s ^= s >>> 16; s = (s + 0x9e3779b9) | 0; return (s >>> 0) / 4294967296; };
      for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) dice[i * 4 + j] = next(); kind[i] = i < falls ? FALLS : i < falls + jumps ? JUMPS : DRIPS; }
      // Release the old instance buffers and their cached maximum count
      // before installing a larger or smaller set in the same geometry.
      const g = this.mesh.geometry;
      if (g.hasAttribute('aDice')) g.dispose();
      g.setAttribute('aDice', new InstancedBufferAttribute(dice, 4)); g.setAttribute('aKind', new InstancedBufferAttribute(kind, 1)); g.instanceCount = n;
    }
    if (this.top.width !== sharp) { this.top.setSize(sharp, sharp); this.since = 99; }
  }
  /** The first rain after a context loss needs a new picture of the roofs. */
  again() { this.since = 99; this.was.set(1e6, 0, 0); }
  /**
   * `riding`: whoever is looking is being carried by something with a roof, and
   * the roof goes with them. `out` is whatever must not be taken for a roof.
   */
  tick(r: WebGLRenderer, scene: Scene, camera: Camera, out: readonly (Object3D | null)[], riding: boolean, dt: number, river: number, height: number) {
    const on = look.uRain.value > .01 || look.uWet.value > .1; this.mesh.visible = on && this.many[0] > 0; if (!this.mesh.visible) { this.since = 99; return; }
    const eye = camera.position, u = this.mesh.material.uniforms, go = u.uGo.value as Vector3, moved = this.was.distanceTo(eye); if (dt > 0 && moved < 4) go.lerp(this.focus.copy(eye).sub(this.was).divideScalar(Math.max(dt, .004)), Math.min(1, dt * 6)); else if (moved >= 4) go.set(0, 0, 0); this.was.copy(eye);
    const away = Math.hypot(eye.x - this.from.x, eye.z - this.from.z), at = u.uTopAt.value as { x: number; y: number; z: number };
    u.uWidth.value = 1.15 * Math.tan((camera as Camera & { fov: number }).fov * Math.PI / 360) / Math.max(1, height);
    if (++this.since > (riding ? 20 : 60) || away > 3.5) {
      this.since = 0; this.from.copy(eye); this.down.position.set(eye.x, Math.max(eye.y, 0) + UP, eye.z); this.down.lookAt(eye.x, 0, eye.z); this.down.updateMatrixWorld();
      const hid = [this.mesh as Object3D, ...out].filter((o): o is Object3D => !!o && o.visible), due = r.shadowMap.needsUpdate, was = r.getRenderTarget(), clear = r.getClearColor(this.color), alpha = r.getClearAlpha(); for (const o of hid) o.visible = false;
      r.shadowMap.needsUpdate = false; scene.overrideMaterial = this.high; r.setRenderTarget(this.top); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, this.down); scene.overrideMaterial = null; r.setRenderTarget(was); r.setClearColor(clear, alpha); r.shadowMap.needsUpdate = due; for (const o of hid) o.visible = true;
    }
    at.z = river; at.x = riding ? eye.x : this.from.x; at.y = riding ? eye.z : this.from.z;
  }
  private focus = new Vector3(); private color = new Color();
  dispose() { this.top.dispose(); this.high.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
