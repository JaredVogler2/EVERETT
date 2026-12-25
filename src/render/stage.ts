// Renderer, sun, sky, river. Knows nothing about the story.
import { DirectionalLight, LinearSRGBColorSpace, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Object3D } from 'three';
import { Around, PEOPLE } from './around.ts';
import { Bounce, bounced } from './bounce/bounce.ts';
import { Clouds } from './cloud.ts';
import { look, tendSky } from './look.ts';
import { Matter } from './matter.ts';
import { Post, type Finish } from './post.ts';
import { makeSky } from './sky.ts';
import { Water } from './water.ts';

export type Tier = 'high' | 'medium' | 'low';
export interface Means extends Finish { dpr: number; /** The sun's three pictures of the town: at your feet, down the street, over the river. */ shadow: readonly number[]; mirror: number; mirrorEvery: number; reach: number; /** Size and sharpness of every surface. */ matter: number; sharp: number; /** The picture of the clouds: how wide, how many steps through one, and how many pieces of it in a frame. */ cloud: readonly [number, number, number]; /** Each of the six small pictures of what is round about. */ around: number }
export const TIERS: Record<Tier, Means> = {
  high: { dpr: 2, shadow: [2048, 2048, 1536], mirror: 768, mirrorEvery: 1, reach: 17, matter: 512, sharp: 8, cloud: [1536, 40, 2], around: 128, corners: 3, bloom: true, msaa: 4 },
  medium: { dpr: 1.5, shadow: [1536, 1024, 1024], mirror: 448, mirrorEvery: 2, reach: 15, matter: 256, sharp: 4, cloud: [1024, 28, 1], around: 64, corners: 2, bloom: true, msaa: 4 },
  low: { dpr: 1, shadow: [1024, 768], mirror: 0, mirrorEvery: 0, reach: 20, matter: 256, sharp: 2, cloud: [768, 20, 1], around: 0, corners: 0, bloom: true, msaa: 0 },
};
/** Half-widths of the middle and the far shadow box, how deep each is, and how often each is taken again. */
const WIDE = [0, 66, 290], DEEP = [140, 340, 900], EVERY = [1, 3, 9];

export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(52, 1, 0.06, 1800);
  readonly suns = [0, 1, 2].map(() => new DirectionalLight(0xffffff, 1));
  readonly sun = this.suns[0];
  readonly sky = makeSky();
  readonly water = new Water();
  readonly matter: Matter; readonly post: Post; readonly clouds = new Clouds();
  /** Light that has already touched something. */
  readonly bounce: Bounce;
  /** What a polished thing shows; and whoever is looking, who must not be in it. */
  readonly around = new Around(); me: Object3D | null = null;
  tier: Tier = 'high';
  /** Half-width of the near shadow box in metres. Pull it in for a cabin, let it out for a street. */
  reach = 0;
  /** Under the river there is no river to look at, and no sun. */
  deep = false;
  /** Share of full sharpness that is being drawn. Goes down before anything else does when a phone gets hot. */
  scale = 1;
  private frame = 0; private last = 0; private lit = new Vector3(); private since = [99, 99, 99];

  constructor(canvas: HTMLCanvasElement, opt: { preserve?: boolean; /** Somebody to work out the light in rooms. */ mill?: (() => Worker) | null } = {}) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: opt.preserve ?? false });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;       // film() writes display values itself
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.autoClear = false; this.renderer.info.autoReset = false; // one count for the whole picture, mirror and shadows and all
    this.matter = new Matter(this.renderer); this.post = new Post(this.renderer); this.bounce = new Bounce(opt.mill ?? null);
    this.scene.add(this.sky, this.water.mesh);
    this.suns.forEach((s, i) => { this.scene.add(s, s.target); s.castShadow = true; s.shadow.autoUpdate = false; s.shadow.bias = [-.00007, -.00012, -.0002][i]; s.shadow.normalBias = [.018, .075, .34][i]; });
    this.camera.layers.enable(PEOPLE); this.water.cam.layers.enable(PEOPLE);
    this.setTier('high');
    canvas.addEventListener('webglcontextrestored', () => this.matter.again());
  }
  /** How far the curtain is down. */
  get dark(): number { return look.uFade.value; }
  /** Bring in the scans. Anything that is late is plain until it comes. */
  dress(): Promise<void> { return this.matter.load(['enamel', 'flake', 'grain', 'chips', 'rust', 'steel', 'grunge', 'timber', 'board', 'zinc', 'weave', 'denim', 'paper', 'leather', 'brick', 'cast', 'soil', 'lawn', 'mud', 'asphalt', 'shingle']); }
  /** Something the eye would miss hasn't come yet. With `all`, even what may come in quietly later. */
  waiting(all = true): boolean { return this.matter.waiting > 0 || this.brewing || !this.deep && (this.clouds.waiting || (all ? this.bounce.settling : this.bounce.waiting)); }

  setTier(tier: Tier) {
    this.tier = tier;
    const t = TIERS[tier];
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, t.dpr));
    this.suns.forEach((s, i) => { const size = t.shadow[i] ?? 0; s.visible = s.castShadow = size > 0; if (size && s.shadow.mapSize.x !== size) { s.shadow.mapSize.set(size, size); s.shadow.map?.dispose(); s.shadow.map = null; } this.since[i] = 99; });
    this.renderer.shadowMap.enabled = t.shadow.length > 0;
    this.water.enabled = t.mirror > 0;
    if (t.mirror) this.water.resize(t.mirror);
    this.post.finish = { corners: t.corners, bloom: t.bloom, msaa: t.msaa, sharp: this.post.finish.sharp }; this.matter.resize(t.matter, t.sharp); this.clouds.resize(t.cloud[0], t.cloud[0] >> 2, t.cloud[1]); this.around.resize(t.around);
    this.resize();
  }
  resize(w = this.renderer.domElement.clientWidth || 1, h = this.renderer.domElement.clientHeight || 1) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix();
    const c = this.renderer.domElement; this.post.resize(c.width * this.scale, c.height * this.scale);
  }

  /** Draw fewer pixels than there are, and let the last step fill the canvas. */
  sharpen(scale: number) { if (scale === this.scale) return; this.scale = scale; this.post.finish.sharp = .06 + (1 - scale) * .28; this.resize(); }

  private ahead = new Vector3(); private right = new Vector3(); private up = new Vector3(); private focus = new Vector3();
  /** Aim the sun's three pictures at what the camera can actually see. */
  private aimSun() {
    const t = TIERS[this.tier], dir = look.uSun.value, moved = this.lit.distanceToSquared(dir) > 4e-6; this.camera.getWorldDirection(this.ahead);
    this.right.set(0, 1, 0).cross(dir).normalize(); this.up.crossVectors(dir, this.right);
    for (let i = 0; i < t.shadow.length; i++) {
      this.since[i]++; if (this.since[i] < EVERY[i] && !(moved && i < 1)) continue; this.since[i] = 0;
      const s = this.suns[i], half = i ? WIDE[i] : this.reach > 0 ? Math.min(this.reach, t.reach) : t.reach, deep = DEEP[i], cam = s.shadow.camera, f = this.focus.copy(this.ahead); f.y *= .3; f.normalize().multiplyScalar(half * (i === 2 ? .35 : .62)).add(this.camera.position); f.y = Math.max(0, Math.min(f.y, 14));
      if (cam.right !== half || cam.far !== deep * 2) { cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.near = 1; cam.far = deep * 2; cam.updateProjectionMatrix(); }
      // Snap to whole texels so edges hold still while walking.
      const texel = half * 2 / t.shadow[i], a = Math.round(f.dot(this.right) / texel) * texel, b = Math.round(f.dot(this.up) / texel) * texel, c = f.dot(dir);
      f.set(0, 0, 0).addScaledVector(this.right, a).addScaledVector(this.up, b).addScaledVector(dir, c);
      s.position.copy(f).addScaledVector(dir, deep); s.target.position.copy(f); s.updateMatrixWorld(); s.target.updateMatrixWorld(); s.shadow.needsUpdate = true; this.renderer.shadowMap.needsUpdate = true;
    }
    this.lit.copy(dir);
  }

  private dt = 0; private known = 0; private brewing = false;
  /** Everything that has to be done before there is anything worth looking at: the sky, the paint, the light in rooms. Draws nothing. */
  tend(dt = 0) {
    const t = TIERS[this.tier], r = this.renderer, dark = look.uFade.value > .9;
    this.camera.updateMatrixWorld(); this.sky.visible = !this.deep; this.water.mesh.visible = !this.deep; this.matter.tend(dark ? 4 : 1); tendSky(dark ? 1e6 : dt * 1000); if (dark) this.post.cut(); this.scene.updateMatrixWorld();
    this.bounce.flush(r, dt); this.post.cave = bounced.uCave.value = !this.deep && this.bounce.within(this.camera.position) ? 1 : 0; if (!this.deep) this.clouds.tend(r, dark || !this.frame ? 64 : this.clouds.waiting ? 6 : t.cloud[2]);
    // Shaders take a while to be made ready the first time. Have it done where nobody is waiting.
    if (dark && !this.brewing && this.scene.children.length !== this.known) { this.known = this.scene.children.length; this.brewing = true; void r.compileAsync(this.scene, this.camera).catch(() => {}).then(() => { this.brewing = false; }); }
  }
  render() {
    const t = TIERS[this.tier], r = this.renderer, now = look.uTime.value, dt = this.dt = Math.max(0, Math.min(.25, now - this.last)); this.last = now; r.info.reset(); this.tend(dt); this.frame++;
    // The curtain is down. Nobody can see, so nothing is drawn.
    if (look.uFade.value > .999 && !this.around.due) { r.setRenderTarget(null); r.setClearColor(0x000000, 1); r.clear(); return; }
    if (!this.deep) { this.aimSun(); this.water.tick(r); this.around.tick(r, this.scene, this.camera, [this.me], this.water.mirrored, dt, look.uFade.value > .9); }
    if (t.mirror && !this.deep && this.frame % t.mirrorEvery === 0) { const due = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; look.uDirect.value = 2; this.water.reflect(r, this.scene, this.camera); look.uDirect.value = 0; r.shadowMap.needsUpdate = due; } else this.water.mesh.position.y = this.water.level;
    r.setRenderTarget(this.post.picture); r.setClearColor(0x04080a, 1); r.clear();
    r.render(this.scene, this.camera);
    this.post.develop(this.camera, dt);
  }
  dispose() { this.bounce.close(); this.around.dispose(); this.clouds.dispose(); this.water.dispose(); this.matter.dispose(); this.post.dispose(); this.renderer.dispose(); }
}
