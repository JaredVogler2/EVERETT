// Wind on water, as one small moving picture that repeats. Each wave in it is a
// real one: it has a length, a way it is going, and the speed that a wave of
// that length goes at. The picture keeps slope, height, and how much slope has
// been averaged away, so that from a long way off the river goes from ripples
// to shine without a flicker.
import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Vector4, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { bits } from '../core/dice.ts';

const N = 34;
/** Two patches of river, in metres across, and the waves in each: longest, shortest, and how steep all together. */
export const PATCH = [{ size: 23.7, long: 4.6, short: .62, steep: .088 }, { size: 3.9, long: .85, short: .085, steep: .078 }] as const;
interface Wave { x: number; y: number; k: number; a: number; w: number; at: number }
const wavesOf = (p: typeof PATCH[number], seed: number): Wave[] => {
  const r = (i: number, j: number) => bits(seed, i, j) / 4294967296, out: Wave[] = []; let sum = 0;
  for (let i = 0; i < N; i++) {
    const t = (i + r(i, 0)) / N, long = p.long * (p.short / p.long) ** t, spread = (r(i, 1) + r(i, 2) - 1) * 1.25, n = p.size / long, x = Math.round(n * Math.cos(spread)), y = Math.round(n * Math.sin(spread)); if (!x && !y) continue;
    const k = Math.hypot(x, y) * 2 * Math.PI / p.size, s = (.45 + .55 * Math.min(1, t * 4)) * (1 - .35 * t) * (.6 + .8 * r(i, 3)); sum += s * s / 2; out.push({ x: x * 2 * Math.PI, y: y * 2 * Math.PI, k, a: s, w: Math.sqrt(9.81 * k + 7.3e-5 * k * k * k), at: r(i, 4) * 6.283 });
  }
  const g = p.steep / Math.sqrt(sum); for (const w of out) w.a *= g; return out;
};

export class Waves {
  readonly maps: WebGLRenderTarget[]; private sets: Wave[][]; private mat: ShaderMaterial; private scene = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: Mesh; private at: Vector4[] = Array.from({ length: N }, () => new Vector4()); private last = -1;
  constructor(size = 256) {
    this.maps = PATCH.map(() => new WebGLRenderTarget(size, size, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: true, depthBuffer: false, anisotropy: 8 })); this.sets = PATCH.map((p, i) => wavesOf(p, 71 + i));
    this.mat = new ShaderMaterial({ depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { uW: { value: this.at }, uM: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      // A crest is a little sharper than a trough.
      fragmentShader: `uniform vec4 uW[${N}]; uniform float uM; varying vec2 vUv; void main(){ vec2 s=vec2(0.); float h=0.; for(int i=0;i<${N};i++){ vec4 w=uW[i]; float f=dot(w.xy,vUv)+w.w, c=cos(f); s-=w.xy*(w.z*(sin(f)*(1.+.45*c))); h+=w.z*uM*c; } gl_FragColor=vec4(s,h,dot(s,s)); }` });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  /** A restored graphics context needs both wave maps even at a fixed clock. */
  again() { this.last = -1; }
  /** Move it all on to a moment. The same moment always gives the same river. */
  draw(r: WebGLRenderer, t: number) {
    if (t === this.last) return; this.last = t; const was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false;
    this.sets.forEach((set, j) => { for (let i = 0; i < N; i++) { const w = set[i]; if (w) { const per = Math.hypot(w.x, w.y); this.at[i].set(w.x, w.y, w.a / per, (w.at - w.w * t) % 6.283185307); } else this.at[i].set(0, 0, 0, 0); } this.mat.uniforms.uM.value = PATCH[j].size; r.setRenderTarget(this.maps[j]); r.render(this.scene, this.cam); });
    r.setRenderTarget(was); r.autoClear = auto;
  }
  dispose() { for (const m of this.maps) m.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); }
}
