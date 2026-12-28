// Renderer, sun, sky, river. Knows nothing about the story.
import { DirectionalLight, LinearSRGBColorSpace, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Object3D } from 'three';
import { Around, PEOPLE } from './around.ts';
import { Bounce, bounced } from './bounce/bounce.ts';
import { Clouds } from './cloud.ts';
import { groves } from './grove.ts';
import { DETAIL } from './leaves.ts';
import { daylit, look, tendSky } from './look.ts';
import { leafy, Matter } from './matter.ts';
import type { Glass, Silver } from './mirror.ts';
import { Woods } from './woods.ts';
import { Meter } from './people/meter.ts';
import { Post, type Finish } from './post.ts';
import { arm } from './slices.ts';
import { Rain } from './rain.ts';
import { makeSky } from './sky.ts';
import { Water } from './water.ts';

export type Tier = 'high' | 'medium' | 'low';
export interface Means extends Finish { dpr: number; /** The sun's three pictures of the town: at your feet, down the street, over the river. */ shadow: readonly number[]; mirror: number; mirrorEvery: number; reach: number; /** From how far a tree is only a picture, and how many limbs and sprays there may be in view (grove.ts). */ grove: readonly [number, number]; /** Size and sharpness of every surface. */ matter: number; sharp: number; /** The picture of the clouds: how wide, how many steps through one, and how many pieces of it in a frame. */ cloud: readonly [number, number, number]; /** Each of the six small pictures of what is round about. */ around: number; /** How many drops fall, how many jump up again, how many hang about on edges, and how closely the roofs are looked at. */ rain: readonly [number, number, number, number]; /** What is in a looking glass. */ silver: Silver; /** Every how many pictures each of the sun's is taken again, near to far. In between, nobody has walked a hand's breadth out there. */ suns: readonly [number, number, number]; /** How far off what is made for arm's length is still worth drawing. */ arm: number }
export const TIERS: Record<Tier, Means> = {
  high: { dpr: 2, shadow: [2048, 2048, 1536], mirror: 768, mirrorEvery: 1, reach: 13, matter: 512, sharp: 8, cloud: [1536, 40, 2], around: 128, rain: [9600, 1900, 900, 512], silver: [768, 1, 64], suns: [1, 4, 12], arm: 5, grove: [110, 26000], corners: 3, bloom: true, msaa: 4 },
  medium: { dpr: 1.5, shadow: [1536, 1024, 1024], mirror: 448, mirrorEvery: 2, reach: 12, matter: 256, sharp: 4, cloud: [1024, 28, 1], around: 64, rain: [4600, 1000, 480, 256], silver: [512, 4, 36], suns: [2, 6, 18], arm: 3.6, grove: [80, 13000], corners: 2, bloom: true, msaa: 4 },
  low: { dpr: 1, shadow: [1024, 768], mirror: 0, mirrorEvery: 0, reach: 15, matter: 256, sharp: 2, cloud: [768, 20, 1], around: 0, rain: [1500, 320, 0, 256], silver: [288, 8, 16], suns: [2, 8, 24], arm: 2.6, grove: [56, 4600], corners: 0, bloom: true, msaa: 0 },
};
/** Half the width of each picture the sun takes, how far it looks, and how far to keep off a surface so that it doesn't shade itself. Indoors things are close and small, so the nearest is taken from closer to. */
const WIDE = [0, 66, 290], DEEP = [140, 340, 900], BIAS = [[-.00007, .018], [-.00012, .075], [-.0002, .34]], INDOORS = 7.5;

/** How many dots to draw for each of the page's own. A small screen is held close and has few of them, so it can have them finer for the same money. */
export const fineness = (tier: Tier, ratio: number, w: number, h: number): number => Math.min(ratio, TIERS[tier].dpr + (tier !== 'high' && w * h < 420_000 ? .5 : 0));
export class Stage {
  renderer: WebGLRenderer;
  private readonly preserve: boolean;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(52, 1, 0.06, 1800);
  readonly suns = [0, 1, 2].map(() => new DirectionalLight(0xffffff, 1));
  readonly sun = this.suns[0];
  readonly sky = makeSky();
  readonly water = new Water();
  readonly matter: Matter; readonly woods: Woods; readonly post: Post; readonly clouds = new Clouds(); readonly rain = new Rain();
  /** Light that has already touched something. */
  readonly bounce: Bounce;
  /** What a polished thing shows; and whoever is looking, who must not be in it. */
  readonly around = new Around(); me: Object3D | null = null;
  /** A white card beside the camera, for whoever's face would be too dark. */
  readonly meter = new Meter();
  /** Looking glasses, where there are any to look in. */
  readonly glasses: Glass[] = [];
  tier: Tier = 'high';
  /** Half-width of the near shadow box in metres. Pull it in for a cabin, let it out for a street. */
  reach = 0;
  /** How high the ground is that somebody is standing on out in the open, or null. When it rains there is water on it. */
  footing: number | null = null;
  /** Under the river there is no river to look at, and no sun. */
  deep = false;
  /** Share of full sharpness that is being drawn. Goes down before anything else does when a phone gets hot. */
  scale = 1;
  private frame = 0; private last = 0; private lit = new Vector3(); private since = [99, 99, 99]; private foci = [0, 1, 2].map(() => new Vector3(0, 9999, 0));

  constructor(canvas: HTMLCanvasElement, opt: { preserve?: boolean; /** Somebody to work out the light in rooms. */ mill?: (() => Worker) | null; /** How finely to begin. Nothing larger is ever asked of the graphics card. */ tier?: Tier } = {}) {
    this.preserve = opt.preserve ?? false;
    this.renderer = this.connect(canvas);
    this.matter = new Matter(this.renderer); this.woods = new Woods(this.renderer); this.post = new Post(this.renderer); this.bounce = new Bounce(opt.mill ?? null);
    this.scene.add(this.sky, this.water.mesh, this.rain.mesh);
    this.suns.forEach((s, i) => { this.scene.add(s, s.target); s.castShadow = true; s.shadow.autoUpdate = false; [s.shadow.bias, s.shadow.normalBias] = BIAS[i]; });
    this.camera.layers.enable(PEOPLE); this.camera.layers.enable(DETAIL); this.water.cam.layers.enable(PEOPLE);
    this.setTier(opt.tier ?? 'high');
    canvas.addEventListener('webglcontextlost', this.lost);
    canvas.addEventListener('webglcontextrestored', this.restored);
  }
  private connect(canvas: HTMLCanvasElement) {
    // A missing context is an ordinary reason to open the story in words.
    // Use the same alpha buffer Three asks for. Its renderer will get this
    // same context back from the canvas, with its opaque background intact.
    const options = { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: this.preserve } as const;
    const context = canvas.getContext('webgl2', { ...options, alpha: true });
    if (!context) throw new Error('This browser cannot draw the town.');
    const r = new WebGLRenderer({ canvas, ...options, alpha: false });
    r.outputColorSpace = LinearSRGBColorSpace;       // film() writes display values itself
    r.toneMapping = NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.autoClear = false; r.info.autoReset = false; // one count for the whole picture, mirror and shadows and all
    return r;
  }
  /** Three keeps disposal callbacks on each uploaded target. Release
   * those while the old context is lost, before a later tier change can
   * ask the new context to delete the old framebuffers. */
  private readonly lost = (event: Event) => {
    event.preventDefault();
    this.renderer.dispose();
  };
  private readonly restored = () => {
    this.renderer = this.connect(this.renderer.domElement);
    this.again();
    this.resize();
  };
  /** Three has reconnected to the device. Textures backed by local arrays
   * upload again on demand, but pictures made on the GPU have no such copy. */
  again() {
    this.frame = 0; this.known = 0; this.brewing = false;
    this.since.fill(99);
    for (const sun of this.suns) sun.shadow.map = null;
    for (const g of this.glasses) g.again();
    this.water.again(); this.clouds.again(); this.rain.again();
    this.around.cut(); this.post.cut(this.renderer);
    this.matter.again(this.renderer); this.woods.again(this.renderer);
  }
  private finishing = false;
  /** Draw a held picture once. After a device reset or a change of
   * detail the surface scans arrive in small batches. Upload those
   * without running the simulation, then replace the provisional frame. */
  held(stale: boolean) {
    if (stale) {
      this.render(0);
      this.finishing = this.matter.waiting > 0 || this.woods.waiting > 0;
    } else if (this.finishing) {
      this.matter.tend(2);
      this.woods.tend();
      if (this.matter.waiting || this.woods.waiting) return;
      this.finishing = false;
      this.render(0);
    }
  }
  /** How far the curtain is down. */
  get dark(): number { return look.uFade.value; }
  /** Bring in the scans. Anything that is late is plain until it comes. */
  dress(): Promise<void> { void this.woods.load(); return this.matter.load(['enamel', 'flake', 'grain', 'chips', 'rust', 'steel', 'grunge', 'timber', 'board', 'zinc', 'weave', 'denim', 'paper', 'leather', 'brick', 'cast', 'soil', 'lawn', 'mud', 'asphalt', 'shingle']); }
  /** Something the eye would miss hasn't come yet. With `all`, even what may come in quietly later. */
  waiting(all = true): boolean { return this.matter.waiting > 0 || this.brewing || !this.deep && (this.woods.waiting > 0 || this.clouds.waiting || (all ? this.bounce.settling : this.bounce.waiting)); }

  setTier(tier: Tier) {
    if (this.tier !== tier) for (const g of this.glasses) g.clear();
    this.tier = tier;
    const t = TIERS[tier]; arm.long = t.arm; [groves.reach, groves.most] = t.grove;
    this.suns.forEach((s, i) => {
      const size = t.shadow[i] ?? 0;
      s.visible = s.castShadow = size > 0;
      if (!size || s.shadow.mapSize.x !== size) {
        if (size) s.shadow.mapSize.set(size, size);
        s.shadow.map?.dispose(); s.shadow.map = null;
      }
      this.since[i] = 99;
    });
    this.renderer.shadowMap.enabled = t.shadow.length > 0;
    this.water.enabled = t.mirror > 0;
    if (t.mirror) this.water.resize(t.mirror);
    leafy.uFine.value = t.msaa > 0 ? 1 : 0; this.post.finish = { corners: t.corners, bloom: t.bloom, msaa: t.msaa, sharp: this.post.finish.sharp }; this.matter.resize(t.matter, t.sharp); this.clouds.resize(t.cloud[0], t.cloud[0] >> 2, t.cloud[1]); this.around.resize(t.around); this.rain.resize(...t.rain);
    this.resize();
  }
  resize(w = this.renderer.domElement.clientWidth || 1, h = this.renderer.domElement.clientHeight || 1) {
    this.renderer.setPixelRatio(fineness(this.tier, globalThis.devicePixelRatio || 1, w, h)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix();
    const c = this.renderer.domElement; this.post.resize(c.width * this.scale, c.height * this.scale);
  }

  get means(): Means { return TIERS[this.tier]; }
  /** Draw fewer pixels than there are, and let the last step fill the canvas. */
  sharpen(scale: number) { if (scale === this.scale) return; this.scale = scale; this.post.finish.sharp = .06 + (1 - scale) * .28; this.resize(); }

  private ahead = new Vector3(); private right = new Vector3(); private up = new Vector3(); private focus = new Vector3();
  /** Aim the sun's three pictures at what the camera can actually see. */
  private aimSun() {
    const t = TIERS[this.tier], dir = look.uSun.value, moved = this.lit.distanceToSquared(dir) > 4e-6; this.camera.getWorldDirection(this.ahead);
    this.right.set(0, 1, 0).cross(dir).normalize(); this.up.crossVectors(dir, this.right);
    let wide = false;
    for (let i = 0; i < t.shadow.length; i++) {
      const s = this.suns[i], half = i ? WIDE[i] : Math.min(this.reach || 99, bounced.uCave.value > .5 ? INDOORS : t.reach), deep = DEEP[i], cam = s.shadow.camera, f = this.focus.copy(this.ahead); f.y *= .3; f.normalize().multiplyScalar(half * (i === 2 ? .35 : .62)).add(this.camera.position); f.y = Math.max(0, Math.min(f.y, 14));
      // Not two of the wide ones at once, unless we are suddenly somewhere else and neither will do. Aboard anything the near one is always taken: the shadow of a window post that lags behind its post is a flicker.
      const gone = f.distanceTo(this.foci[i]), jumped = gone > half * .45; this.since[i]++; if (!jumped && (this.since[i] < t.suns[i] && !(i < 1 ? moved || gone > (this.reach ? .03 : half * .12) : gone > half * .2) || i > 1 && wide && this.since[i] < t.suns[i] * 2)) continue; this.since[i] = 0; this.foci[i].copy(f); if (i) wide = true;
      if (cam.right !== half || cam.far !== deep * 2) { cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.near = 1; cam.far = deep * 2; cam.updateProjectionMatrix(); }
      // Snap to whole texels so edges hold still while walking.
      const texel = half * 2 / t.shadow[i], a = Math.round(f.dot(this.right) / texel) * texel, b = Math.round(f.dot(this.up) / texel) * texel, c = f.dot(dir);
      f.set(0, 0, 0).addScaledVector(this.right, a).addScaledVector(this.up, b).addScaledVector(dir, c);
      s.position.copy(f).addScaledVector(dir, deep); s.target.position.copy(f); s.updateMatrixWorld(); s.target.updateMatrixWorld(); if (!i) { s.shadow.bias = BIAS[0][0] * (.35 + half / 26); s.shadow.normalBias = BIAS[0][1] * half / 17; } s.shadow.needsUpdate = true; this.renderer.shadowMap.needsUpdate = true;
    }
    this.lit.copy(dir);
  }

  private dt = 0; private known = 0; private brewing = false;
  /** Everything that has to be done before there is anything worth looking at: the sky, the paint, the light in rooms. Draws nothing. */
  tend(dt = 0) {
    const t = TIERS[this.tier], r = this.renderer, dark = look.uFade.value > .9;
    this.camera.updateMatrixWorld(); this.sky.visible = !this.deep; this.water.mesh.visible = !this.deep; this.matter.tend(dark ? 4 : 1, look.uFade.value > .999); this.woods.tend(); tendSky(dark ? 1e6 : dt * 1000); if (dark) this.post.cut(); this.scene.updateMatrixWorld();
    this.bounce.flush(r, dt); const den = this.deep ? null : this.bounce.seen(this.camera); this.post.cave = bounced.uCave.value = den ? 1 : 0; this.post.shut = (den?.shut ?? 0) * daylit(look.uDay.value.y); if (den?.hue) this.post.hue.set(...den.hue); if (!this.deep) this.clouds.tend(r, dark || !this.frame ? 64 : this.clouds.waiting ? 6 : t.cloud[2], look.uFade.value > .999);
    // Shaders take a while to be made ready the first time. Have it done where nobody is waiting.
    if (dark && !this.brewing && this.scene.children.length !== this.known) { this.known = this.scene.children.length; this.brewing = true; void r.compileAsync(this.scene, this.camera).catch(() => {}).then(() => { this.brewing = false; }); }
  }
  /** Reduced motion can stop the shader clock. Light and exposure still
   * need elapsed time. Tools that drive the clock directly may omit it. */
  render(elapsed?: number) {
    const t = TIERS[this.tier], r = this.renderer, now = look.uTime.value, dt = this.dt = Math.max(0, Math.min(.25, elapsed ?? now - this.last)); this.last = now; r.info.reset(); this.tend(dt); this.frame++;
    // Prepare a missing reflection under cover, once the room has its
    // light and materials. A probe has no need of the main picture.
    const closed = look.uFade.value > .999;
    if (!this.deep && (!closed || (this.around.due && !this.waiting(false)))) {
      this.aimSun(); this.water.tick(r);
      this.around.tick(r, this.scene, this.camera, [this.me], this.water.mirrored, dt, look.uFade.value > .9);
    }
    if (closed) {
      if (look.uWool.value.x > .5) this.post.curtain();
      else { r.setRenderTarget(null); r.setClearColor(0x000000, 1); r.clear(); }
      return;
    }
    if (this.deep) this.rain.mesh.visible = false; else this.rain.tick(r, this.scene, this.camera, [this.me, this.sky, this.water.mesh], this.reach > 0, dt, this.water.level, r.domElement.height * this.scale);
    if (t.mirror && !this.deep && this.frame % t.mirrorEvery === 0) { const due = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; look.uDirect.value = 2; this.water.reflect(r, this.scene, this.camera, look.uWet.value > .05 ? this.footing : null); look.uDirect.value = 0; r.shadowMap.needsUpdate = due; } else this.water.mesh.position.y = this.water.level;
    if (!this.deep) this.meter.read(r, this.camera, this.suns, this.post.seen, dt);
    const glass = this.deep ? null : this.turn(); if (glass) this.lookInto(glass);
    r.setRenderTarget(this.post.picture); r.setClearColor(0x04080a, 1); r.clear();
    r.render(this.scene, this.camera);
    this.post.develop(this.camera, dt);
  }
  /** Whose turn it is to be drawn again. Nobody looks into two at once, so there is never more than one in a frame. */
  turn(): Glass | null { let next: Glass | null = null, most = 1 - 1e-6; for (const g of this.glasses) { const w = g.wants(this.camera, TIERS[this.tier].silver[1]); if (w > most) { most = w; next = g; } } return next; }
  lookInto(g: Glass) { const t = TIERS[this.tier]; g.draw(this.renderer, this.scene, this.camera, t.silver, t.msaa, [this.me, this.rain.mesh], this.water.mirrored); }
  dispose() {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.lost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.restored);
    for (const g of this.glasses) g.dispose();
    for (const s of this.suns) s.shadow.dispose();
    this.bounce.close(); this.meter.dispose(); this.around.dispose(); this.clouds.dispose(); this.water.dispose(); this.matter.dispose(); this.woods.dispose(); this.rain.dispose(); this.post.dispose(); this.renderer.dispose();
  }
}
