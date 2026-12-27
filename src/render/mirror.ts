// A looking glass. What is in it is drawn from behind it, through the hole it
// would leave, by an eye as far behind it as yours is in front. So it shows what
// a glass would show, left on the left, and only while somebody is near enough
// to look. In a round one the eye behind it stands closer up and sees more.
import { Frustum, HalfFloatType, LinearFilter, Matrix4, Mesh, BufferAttribute, BufferGeometry, PerspectiveCamera, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type Object3D, type Scene, type WebGLRenderer } from 'three';
import { PEOPLE } from './around.ts';
import { COMMON } from './glsl.ts';
import type { V2 } from './kit.ts';
import { DETAIL } from './leaves.ts';
import { look } from './look.ts';

/** How finely it is drawn: how many dots across, every how many frames, and how far into it anything is. */
export type Silver = readonly [wide: number, every: number, deep: number];
/** From my side of it to the other. */
const THROUGH = new Matrix4();

export class Glass {
  /** Hang this where the glass is. Its good side is +Z, its foot is down. */
  readonly mesh: Mesh;
  private target: WebGLRenderTarget | null = null; /** The angle is only what it says to anybody who asks how finely they should be drawn. A head in here is the size of a thumb. */ private cam = new PerspectiveCamera(100); private mat: ShaderMaterial; private half: Vector2; private at = new Vector3(); private m = new Matrix4(); private view = new Frustum(); private since = 99;
  private bulge: number; private deep: number; private spare: boolean; private much = 0; /** Every how many frames it is drawn just now. */ every = 1;
  /** `edge` is its outline, counter-clockwise, round its own middle. `bulge` is how round the glass is: 0 is flat. `deep` is how far into it there is anything, if that is further than most. `lift` is how far it stands off something bright that does for it from across the street. */
  constructor(edge: readonly V2[], o: { bulge?: number; round?: boolean; deep?: number; lift?: number } = {}) {
    this.bulge = o.bulge ?? 0; this.deep = o.deep ?? 0; this.spare = !!o.lift;
    const p = new Float32Array((edge.length + 1) * 3), index: number[] = []; edge.forEach(([x, y], i) => { p[i * 3 + 3] = x; p[i * 3 + 4] = y; index.push(0, i + 1, (i + 1) % edge.length + 1); });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setIndex(index); g.computeBoundingSphere();
    this.half = new Vector2(Math.max(...edge.map(([x]) => Math.abs(x))), Math.max(...edge.map(([, y]) => Math.abs(y))));
    this.mat = new ShaderMaterial({
      uniforms: { ...look, uShown: { value: null }, uHalf: { value: this.half }, uLive: { value: 0 }, uRound: { value: o.round ? 1 : 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */`
        ${COMMON}
        uniform sampler2D uShown; uniform vec2 uHalf; uniform float uLive, uRound; varying vec2 vP;
        void main(){
          vec3 c=uLive>.5?texture2D(uShown,vec2(.5-vP.x/uHalf.x*.5,.5+vP.y/uHalf.y*.5)).rgb*vec3(.89,.92,.90):uAirAll*.5;
          // The silver goes from the edges in, where the damp gets behind it, and somebody wipes the middle with a sleeve.
          float d=uRound>.5?uHalf.x-length(vP):min(uHalf.x-abs(vP.x),uHalf.y-abs(vP.y)), n=vnoise(vP*70.)*.6+vnoise(vP*210.+9.)*.4, gone=smoothstep(.0105,.001,d+(n-.5)*.012)*.7+smoothstep(.80,.92,vnoise(vP*46.+3.))*smoothstep(.05,.0,d)*.5;
          c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.34,.30,.24),clamp(gone,0.,.85))+uAirAll*(.010+.016*smoothstep(.45,.85,vnoise(vP*vec2(22.,60.)+31.)));
          gl_FragColor=vec4(grade(c,gl_FragCoord.xy),1.);
        }`,
    });
    this.mesh = new Mesh(g, this.mat); this.mesh.castShadow = false; this.mesh.position.z = o.lift ?? 0; this.mat.visible = !this.spare; this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.cam.layers.enable(PEOPLE); this.cam.layers.enable(DETAIL);
  }
  /** A mirror may stay out of sight for an entire life after a tier change. */
  clear() { this.target?.dispose(); this.again(); }
  again() {
    this.target = null;
    this.mat.uniforms.uShown.value = null; this.mat.uniforms.uLive.value = 0;
    this.mat.visible = !this.spare; this.since = 99;
  }
  /** How long it has been waiting to be drawn again, measured in turns of its own: 1 and over is due, 0 is that nobody can see into it. */
  wants(eye: PerspectiveCamera, every: number): number {
    const g = this.mesh, { x: w, y: h } = this.half; for (let p: Object3D | null = g; p; p = p.parent) if (!p.visible) return 0;
    const e = this.at.copy(eye.position).applyMatrix4(this.m.copy(g.matrixWorld).invert()); if (e.z < .03 || e.lengthSq() > 36) { if (this.spare) this.mat.visible = false; return 0; }
    if (!this.view.setFromProjectionMatrix(this.m.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)).intersectsObject(g)) return 0;
    // How much of the picture it takes up: 1 is all the way across. A small one is drawn small, and seldom; one that is being looked into, twice as often as the rest.
    this.much = Math.max(w, h) * 1.3 / e.length() * eye.projectionMatrix.elements[5]; this.every = Math.max(1, Math.round(every * (this.much > .62 ? .5 : Math.min(8, Math.max(1, .55 / this.much))))); return ++this.since / this.every;
  }
  /** Look into it. `hush` is what must not be seen there; `river` is whether the river has a mirror of its own to look in, and it hasn't in here. */
  draw(r: WebGLRenderer, scene: Scene, eye: PerspectiveCamera, [wide, , deep]: Silver, samples: number, hush: readonly (Object3D | null)[], river: { value: number }): void {
    const g = this.mesh, { x: w, y: h } = this.half, much = this.much, e = this.at.copy(eye.position).applyMatrix4(this.m.copy(g.matrixWorld).invert()); this.since = 0; e.multiplyScalar(1 / (1 + e.z * this.bulge));
    wide = much < .22 ? Math.max(96, wide >> 2) : w > h * 1.6 ? wide : Math.round(wide * .62); deep = Math.max(deep, this.deep);
    const tall = Math.max(16, Math.round(wide * h / w)); if (!this.target || this.target.width !== wide || this.target.samples !== samples) { this.target?.dispose(); this.target = new WebGLRenderTarget(wide, tall, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, samples }); this.mat.uniforms.uShown.value = this.target.texture; }
    const c = this.cam; c.projectionMatrix.makePerspective(e.x - w, e.x + w, h - e.y, -h - e.y, e.z, e.z + deep, r.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    c.matrixWorld.multiplyMatrices(g.matrixWorld, THROUGH.set(-1, 0, 0, e.x, 0, 1, 0, e.y, 0, 0, -1, -e.z, 0, 0, 0, 1)); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    const old = r.getRenderTarget(), due = r.shadowMap.needsUpdate, was = hush.map(o => o?.visible ?? false), direct = look.uDirect.value, mirrored = river.value;
    r.shadowMap.needsUpdate = false; for (const o of hush) if (o) o.visible = false; g.visible = false; look.uDirect.value = 2; river.value = 0;
    r.setRenderTarget(this.target); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, c); r.setRenderTarget(old);
    river.value = mirrored; look.uDirect.value = direct; g.visible = true; hush.forEach((o, i) => { if (o) o.visible = was[i]; }); r.shadowMap.needsUpdate = due; this.mat.uniforms.uLive.value = 1; this.mat.visible = true;
  }
  dispose() { this.clear(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}
