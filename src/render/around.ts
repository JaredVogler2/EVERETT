// What a polished thing standing here would show: the room, its windows, the
// street. Six small pictures taken from the eye, a side at a time, and laid
// over the last ones so that nobody sees them change.
import { CubeCamera, CustomBlending, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SrcAlphaFactor, type Texture, Vector3, Vector4, WebGLCubeRenderTarget, type Object3D, type PerspectiveCamera, type WebGLRenderer } from 'three';
import { ROOMS, bounced } from './bounce/bounce.ts';
import { look, none } from './look.ts';

const nothing = new WebGLCubeRenderTarget(4, { type: HalfFloatType });
export const around = {
  uAround: { value: nothing.texture },
  /** Where they were taken from, in the room's own space, and how far to believe them. */ uAroundAt: { value: new Vector4() },
  /** How big the box is that it all happens in, and which room that is. −1 is out of doors. */ uAroundBy: { value: new Vector4(24, 14, 24, -1) },
  /** How the room was turned at the time; then where the middle of the box is when there is no room. */ uAroundWay: { value: new Vector4(1, 0, 0, 0) }, uAroundMid: { value: new Vector3() },
};
/** The town upside down in water that lies about on level ground: the river's own mirror, held at your feet while it rains. */
export const pool = { uPool: { value: none as Texture }, uPoolMat: { value: new Matrix4() }, /** How high the water stands, and whether there is any. */ uPoolAt: { value: new Vector4(0, 0, 0, 0) } };
/** People are in a layer of their own. They won't hold still for this. */
export const PEOPLE = 1;

export class Around {
  private raw: WebGLCubeRenderTarget | null = null; private shown: WebGLCubeRenderTarget | null = null; private eyes: CubeCamera | null = null; private size = 0; private side = -1; private fresh = 0; private age = 99; private at = new Vector3(0, 9999, 0); private from = new Vector3(); private lit = new Vector4(); private room = -2; private next = -2; private way = new Vector4(1, 0, 0, 0); private local = new Vector3(); private mid = new Vector3();
  private flat = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private mix: ShaderMaterial;
  constructor() {
    this.mix = new ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uFrom: { value: null }, uSide: { value: 0 }, uShare: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: /* glsl */`
      uniform samplerCube uFrom; uniform int uSide; uniform float uShare; varying vec2 vUv;
      void main(){ vec2 p=vUv; vec3 d=uSide==0?vec3(1.,-p.y,-p.x):uSide==1?vec3(-1.,-p.y,p.x):uSide==2?vec3(p.x,1.,p.y):uSide==3?vec3(p.x,-1.,-p.y):uSide==4?vec3(p.x,-p.y,1.):vec3(-p.x,-p.y,-1.); gl_FragColor=vec4(min(textureLod(uFrom,d,0.).rgb,vec3(60.)),uShare); }` });
    this.mix.blending = CustomBlending; this.mix.blendSrc = SrcAlphaFactor; const q = new Mesh(new PlaneGeometry(2, 2), this.mix); q.frustumCulled = false; this.flat.add(q);
  }
  /** They want taking again, now if possible. */
  get due(): boolean { return this.size > 0 && this.at.y > 9000; }
  /** Everything is somewhere else all at once. */
  cut() {
    // Restart at the first side. A partial cube could contain pictures
    // from the last room or an empty side after a lost context.
    this.at.y = 9999; this.age = 99; this.side = -1; this.fresh = 0; this.room = -2;
    around.uAroundAt.value.w = 0; around.uAround.value = nothing.texture;
  }
  resize(size: number) {
    if (size === this.size) return; this.size = size; this.cut(); this.raw?.dispose(); this.shown?.dispose(); this.raw = this.shown = null; this.eyes = null; if (!size) return;
    const make = (mips: boolean) => { const t = new WebGLCubeRenderTarget(size, { type: HalfFloatType, generateMipmaps: mips, minFilter: mips ? LinearMipmapLinearFilter : LinearFilter, magFilter: LinearFilter, depthBuffer: !mips }); return t; }; this.raw = make(false); this.shown = make(true); this.eyes = new CubeCamera(.12, 420, this.raw);
  }
  /** Which of the rooms the eye is in, or −1. */
  private where(p: Vector3): number { for (let j = 0; j < ROOMS; j++) { const t = bounced.uRoomTo.value[j]; if (!t.w) continue; const r = bounced.uRoomAt.value[j], b = bounced.uRoomBy.value[j], dx = p.x - r.x, dz = p.z - r.z; if (Math.abs(dx * r.w - dz * b.w) < b.x && Math.abs(dx * b.w + dz * r.w) < b.z && p.y > r.y - .2 && p.y < r.y + b.y) return j; } return -1; }
  /** A little more of it. `hush` is what must not be in the picture; `all` when nobody is looking. */
  tick(r: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, hush: readonly (Object3D | null)[], hasMirror: { value: number } | undefined, dt: number, all: boolean) {
    if (!this.raw || !this.shown || !this.eyes) return; this.age += dt; const eye = camera.position, room = this.where(eye), sun = look.uSunColor.value, now = this.lit, far = eye.distanceTo(this.at);
    // Rooms are numbered by size and the numbers move about. It is the box that says which one it is.
    if (this.side < 0 && (all && far > .3 || room !== this.next || far > (room < 0 ? 5 : 1.5) || this.age > 5 || this.age > .8 && Math.abs(sun.g - now.y) > .06 * Math.max(sun.g, now.y, .05) || this.age > .8 && Math.abs(look.uLamps.value - now.w) > .05)) { this.side = 0; this.age = 0; this.next = room; this.from.copy(eye); now.set(sun.r, sun.g, sun.b, look.uLamps.value); if (room >= 0) { const a = bounced.uRoomAt.value[room], b = bounced.uRoomBy.value[room], dx = eye.x - a.x, dz = eye.z - a.z; this.way.set(a.w, b.w, 0, 0); this.local.set(dx * a.w - dz * b.w, eye.y - a.y, dx * b.w + dz * a.w); } else { this.way.set(1, 0, 0, 0); this.mid.set(eye.x, eye.y - 1.7, eye.z); this.local.set(0, 1.7, 0); } }
    if (this.side >= 0) {
      const old = r.getRenderTarget(), due = r.shadowMap.needsUpdate, was = hush.map(o => o?.visible ?? false), direct = look.uDirect.value, disc = look.uDisc.value, mirror = hasMirror?.value ?? 0, tone = r.autoClear; if (!all) r.shadowMap.needsUpdate = false; for (const o of hush) if (o) o.visible = false; look.uDirect.value = 3; look.uDisc.value = 0; if (hasMirror) hasMirror.value = 0; const on = around.uAroundAt.value.w; around.uAroundAt.value.w = 0;
      if (this.eyes.coordinateSystem !== r.coordinateSystem) { this.eyes.coordinateSystem = r.coordinateSystem; this.eyes.updateCoordinateSystem(); } this.eyes.position.copy(this.from); this.eyes.updateMatrixWorld(true);
      do { r.setRenderTarget(this.raw, this.side); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, this.eyes.children[this.side] as PerspectiveCamera); this.side++; } while (all && this.side < 6);
      around.uAroundAt.value.w = on; if (this.side === 6) { this.side = -1; this.fresh = all || room !== this.room ? 1 : .001; this.at.copy(this.from); }
      hush.forEach((o, i) => { if (o) o.visible = was[i]; }); look.uDirect.value = direct; look.uDisc.value = disc; if (hasMirror) hasMirror.value = mirror; if (!all) r.shadowMap.needsUpdate = due; r.autoClear = tone; r.setRenderTarget(old);
    }
    if (this.fresh > 0 && this.side < 0) {
      // Lay the new ones over the old.
      const k = this.fresh >= 1 ? 1 : Math.min(1, dt * 3.2 + .02), old = r.getRenderTarget(), u = this.mix.uniforms, a = around.uAroundAt.value; u.uFrom.value = this.raw.texture; u.uShare.value = k; for (let i = 0; i < 6; i++) { u.uSide.value = i; this.shown.texture.generateMipmaps = i === 5; r.setRenderTarget(this.shown, i); r.render(this.flat, this.cam); } r.setRenderTarget(old);
      const b = around.uAroundBy.value; a.x += (this.local.x - a.x) * k; a.y += (this.local.y - a.y) * k; a.z += (this.local.z - a.z) * k; around.uAroundWay.value.copy(this.way); if (this.next < 0) { b.set(24, 14, 24, -1); around.uAroundMid.value.copy(this.mid); } this.room = this.next; around.uAround.value = this.shown.texture; a.w = 1; this.fresh = this.fresh >= 1 ? 0 : this.fresh + k; if (this.fresh > 1.6) this.fresh = 0;
    }
    // Follow the box about, if it is one that moves.
    if (this.room >= 0) { const b = bounced.uRoomBy.value[room]; if (room < 0 || !b) around.uAroundBy.value.w = -9; else around.uAroundBy.value.set(b.x, b.y, b.z, room); } else around.uAroundBy.value.w = room < 0 ? -1 : -9;
  }
  dispose() { this.raw?.dispose(); this.shown?.dispose(); this.mix.dispose(); }
}
