// The things themselves, cut in the same shop as the town and turned slowly in
// the light of the first evening. The town's own renderer draws them, one at a
// time and off to one side, while the town is standing still.
import { Box3, Color, Mesh, PerspectiveCamera, Scene, Vector3, Vector4, WebGLRenderTarget, type ShaderMaterial, type WebGLRenderer } from 'three';
import { LAMP_COUNT, look, setLight } from '../../render/look.ts';
import { paintMaterial, toGeometry } from '../../render/paint.ts';
import type { Options } from '../../render/pieces/index.ts';
import type { App } from '../app.ts';
import { el } from './edge.ts';

/** What each one is cut from, how it is stood up to be looked at, and how far round it is to begin with. */
const SHOWN: Record<string, { piece: string; opt?: Options; lean?: number; roll?: number; turn?: number; /** Nothing to see from behind, so it only sways. */ sway?: true }> = {
  token: { piece: 'token', lean: -.16, turn: .5 }, heron: { piece: 'heron', opt: { whole: 1 }, turn: .9 }, hands: { piece: 'handsBook', lean: -.2, turn: .4, sway: true }, key: { piece: 'bayKey', roll: -1.25, turn: .4 }, coat: { piece: 'coat', opt: { state: 'hook' }, turn: .35, sway: true },
  spinner: { piece: 'spinnerDrum', turn: .4 }, tuningHammer: { piece: 'tuningHammer', roll: 1.2, turn: .6 }, lantern: { piece: 'lantern', opt: { lit: 1 }, turn: .4 }, watchLamp: { piece: 'lantern', opt: { kind: 2, lit: 1 }, turn: .4 }, tin: { piece: 'tin', turn: .5 }, sketchbook: { piece: 'sketchbook', lean: -.2, turn: .4, sway: true }, transfer: { piece: 'transfer', lean: -.14, turn: .3, sway: true },
};
const SIZE = 256, ROUND = 26, HALF = 11 * Math.PI / 180;
type Light = Record<string, { value: unknown }>;
const copy = (v: unknown): unknown => Array.isArray(v) ? v.map(copy) : v instanceof Vector3 || v instanceof Vector4 || v instanceof Color ? v.clone() : v;

/** A light that stays where it is whatever time it has got to in town. Reading it off the clock and putting the clock back takes no time that anybody could see. */
function evening(): Light {
  const all = look as unknown as Light, now = Object.fromEntries(Object.entries(all).map(([k, u]) => [k, copy(u.value)])); setLight(17 * 60 + 25); const out: Light = Object.fromEntries(Object.entries(all).map(([k, u]) => [k, { value: copy(u.value) }]));
  for (const [k, v] of Object.entries(now)) { const u = all[k]; if (Array.isArray(v)) v.forEach((x, i) => (u.value as Vector4[])[i].copy(x as Vector4)); else if (typeof v === 'number') u.value = v; else (u.value as Vector3).copy(v as Vector3); }
  out.uFade.value = 0; out.uDirect.value = 1; if (out.uMemory) out.uMemory.value = 0; out.uTintWash.value = new Vector4(0, 0, 0, 0); out.uTime.value = 12; out.uStill.value = 1; out.uSun.value = new Vector3(-.62, .5, .6).normalize(); out.uLamps.value = 1; out.uHaze.value = 0;
  out.uLampAt.value = Array.from({ length: LAMP_COUNT }, (_, i) => i ? new Vector4(0, -999, 0, 1) : new Vector4(2.4, 1.4, 2.6, 9)); out.uLampTint.value = Array.from({ length: LAMP_COUNT }, (_, i) => i ? new Color(0, 0, 0) : new Color(1.1, .72, .36)); return out;
}

interface Item { on: CanvasRenderingContext2D; mesh: Mesh; turn: number; sway: boolean; seen: boolean }
export class Shelf {
  private app: App; private r: WebGLRenderer; private paint: ShaderMaterial; private scene = new Scene(); private eye = new PerspectiveCamera(HALF * 360 / Math.PI, 1, .1, 40); private to = new WebGLRenderTarget(SIZE, SIZE, { samples: 4 }); private bytes = new Uint8Array(SIZE * SIZE * 4);
  private items = new Map<Element, Item>(); private watch: IntersectionObserver; private over = false; private next = 0; private began = performance.now();
  constructor(app: App) {
    this.app = app; this.r = app.stage!.renderer; this.paint = paintMaterial({ double: true }); Object.assign(this.paint.uniforms, evening()); this.eye.position.set(0, 1.35, 6.1); this.eye.lookAt(0, 0, 0); this.eye.updateMatrixWorld();
    this.watch = new IntersectionObserver(list => { for (const x of list) { const i = this.items.get(x.target); if (i) i.seen = x.isIntersecting; } }); requestAnimationFrame(this.tick);
  }
  /** Somewhere for it to be seen, or nothing if it was never cut. */
  show(id: string, opt?: Options): HTMLElement | null { const s = SHOWN[id] && (opt ? { ...SHOWN[id], opt } : SHOWN[id]); if (!s) return null; const c = el('canvas'); c.width = c.height = SIZE; c.setAttribute('aria-hidden', 'true'); void this.cut(c, s); return c; }
  private async cut(c: HTMLCanvasElement, s: typeof SHOWN[string]) {
    const m = await this.app.shop.cut(s.piece, s.opt, true), on = c.getContext('2d'); if (!m || !on || this.over) return; const g = toGeometry(m); if (s.roll) g.rotateZ(s.roll); if (s.lean) g.rotateX(s.lean); g.computeBoundingBox(); const b = g.boundingBox ?? new Box3(), mid = b.getCenter(new Vector3()); g.translate(-mid.x, -mid.y, -mid.z);
    // It has to fit however far round it is.
    const at = g.getAttribute('position'); let r = 0; for (let i = 0; i < at.count; i++) r = Math.max(r, Math.hypot(at.getX(i), at.getZ(i))); const mesh = new Mesh(g, this.paint); mesh.scale.setScalar(1 / Math.max(r * 1.06, (b.max.y - b.min.y) / 2)); mesh.visible = false; this.scene.add(mesh);
    const item: Item = { on, mesh, turn: s.turn ?? 0, sway: !!s.sway, seen: true }; this.items.set(c, item); this.watch.observe(c); this.draw(item); c.classList.add('there');
  }
  private draw(i: Item) {
    const r = this.r, still = this.app.still, was = r.getRenderTarget(), clear = r.getClearAlpha(), color = r.getClearColor(new Color()); if (r.getContext().isContextLost()) return; const by = still ? 0 : (performance.now() - this.began) / 1000 / ROUND * Math.PI * 2; i.mesh.rotation.y = i.sway ? -i.turn * Math.cos(by * 1.6) : by - i.turn; i.mesh.updateMatrixWorld(); i.mesh.visible = true;
    r.setRenderTarget(this.to); r.setClearColor(0, 0); r.clear(); r.render(this.scene, this.eye); r.readRenderTargetPixels(this.to, 0, 0, SIZE, SIZE, this.bytes); r.setRenderTarget(was); r.setClearColor(color, clear); i.mesh.visible = false;
    // Along its edge a dot is partly the thing and partly nothing, and counts as much as there is of it.
    const b = this.bytes; for (let n = 3; n < b.length; n += 4) { const a = b[n]; if (a && a < 255) for (let c = n - 3; c < n; c++) b[c] = Math.min(255, b[c] * 255 / a); }
    i.on.putImageData(new ImageData(new Uint8ClampedArray(b), SIZE, SIZE), 0, 0);
  }
  /** As many as there is time for, each in turn. */
  private tick = () => { if (this.over) return; requestAnimationFrame(this.tick); if (this.app.still) return; const list = [...this.items.values()].filter(i => i.seen), t = performance.now(); for (let n = 0; n < list.length && (!n || performance.now() - t < 5); n++) this.draw(list[this.next++ % list.length]); };
  close() { this.over = true; this.watch.disconnect(); for (const i of this.items.values()) i.mesh.geometry.dispose(); this.items.clear(); this.to.dispose(); this.paint.dispose(); }
}
