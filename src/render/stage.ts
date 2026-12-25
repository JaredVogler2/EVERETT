// Renderer, sun, sky, river. Knows nothing about the story.
import { DirectionalLight, LinearSRGBColorSpace, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { look } from './look.ts';
import { makeSky } from './sky.ts';
import { Water } from './water.ts';

export type Tier = 'high' | 'medium' | 'low';
export const TIERS: Record<Tier, { dpr: number; shadow: number; mirror: number; mirrorEvery: number; reach: number }> = {
  high: { dpr: 2, shadow: 2048, mirror: 768, mirrorEvery: 1, reach: 46 },
  medium: { dpr: 1.5, shadow: 1024, mirror: 448, mirrorEvery: 2, reach: 38 },
  low: { dpr: 1, shadow: 0, mirror: 0, mirrorEvery: 0, reach: 0 },
};

export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(52, 1, 0.06, 1800);
  readonly sun = new DirectionalLight(0xffffff, 1);
  readonly sky = makeSky();
  readonly water = new Water();
  tier: Tier = 'high';
  /** Half-width of the shadow box in metres. Pull it in for a cabin, let it out for a street. */
  reach = 0;
  /** Under the river there is no river to look at, and no sun. */
  deep = false;
  private frame = 0;
  private focus = new Vector3();

  constructor(canvas: HTMLCanvasElement, opt: { preserve?: boolean } = {}) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: opt.preserve ?? false });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;       // grade() writes display values itself
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.autoClear = false;
    this.scene.add(this.sky, this.water.mesh, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.00016; this.sun.shadow.normalBias = 0.06; this.sun.shadow.radius = 2.4;
    this.setTier('high');
  }

  setTier(tier: Tier) {
    this.tier = tier;
    const t = TIERS[tier];
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, t.dpr));
    this.sun.castShadow = t.shadow > 0; this.renderer.shadowMap.enabled = t.shadow > 0;
    if (t.shadow) { this.sun.shadow.mapSize.set(t.shadow, t.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.water.enabled = t.mirror > 0;
    if (t.mirror) this.water.resize(t.mirror);
    this.resize();
  }
  resize(w = this.renderer.domElement.clientWidth || 1, h = this.renderer.domElement.clientHeight || 1) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix();
  }

  /** Aim the shadow box at what the camera can actually see up close. */
  private aimSun() {
    const t = TIERS[this.tier]; if (!t.shadow) return;
    const reach = this.reach > 0 ? Math.min(this.reach, t.reach) : t.reach, cam = this.sun.shadow.camera, dir = look.uSun.value;
    this.camera.getWorldDirection(this.focus);
    this.focus.y *= 0.3; this.focus.normalize().multiplyScalar(reach * 0.62).add(this.camera.position);
    this.focus.y = Math.max(0, Math.min(this.focus.y, 14));
    if (cam.right !== reach) { cam.left = -reach; cam.right = reach; cam.top = reach; cam.bottom = -reach; cam.near = 1; cam.far = 260; cam.updateProjectionMatrix(); }
    // Snap to whole shadow texels so edges hold still while walking.
    const texel = (reach * 2) / t.shadow;
    const right = new Vector3().crossVectors(new Vector3(0, 1, 0), dir).normalize(), up = new Vector3().crossVectors(dir, right);
    const a = Math.round(this.focus.dot(right) / texel) * texel, b = Math.round(this.focus.dot(up) / texel) * texel, c = this.focus.dot(dir);
    this.focus.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(dir, c);
    this.sun.position.copy(this.focus).addScaledVector(dir, 130); this.sun.target.position.copy(this.focus);
    this.sun.updateMatrixWorld(); this.sun.target.updateMatrixWorld();
  }

  render() {
    this.camera.updateMatrixWorld(); this.sky.visible = !this.deep; this.water.mesh.visible = !this.deep;
    if (!this.deep) this.aimSun();
    const t = TIERS[this.tier];
    const r = this.renderer;
    this.scene.updateMatrixWorld();
    if (t.mirror && !this.deep && this.frame % t.mirrorEvery === 0) {
      if (this.frame === 0) { r.setRenderTarget(null); r.clear(); r.render(this.scene, this.camera); }   // first shadow map
      this.water.reflect(r, this.scene, this.camera);
    } else this.water.mesh.position.y = this.water.level;
    r.shadowMap.autoUpdate = !this.deep; r.setRenderTarget(null); r.setClearColor(0x0d1a20, 1); r.clear();
    r.render(this.scene, this.camera);
    this.frame++;
  }
  dispose() { this.water.dispose(); this.renderer.dispose(); }
}
