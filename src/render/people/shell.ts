// What is drawn of somebody: one lump of triangles, four coats, and three
// ways of drawing them that depend on how large they are in the picture. Near
// by it is skin, cloth and hair; further off everything goes in one draw.
import { BufferAttribute, BufferGeometry, DataTexture, DetachedBindMode, FloatType, Object3D, RGBAFormat, Skeleton, SkinnedMesh, Sphere, Vector3, type Camera, type Matrix3, type PerspectiveCamera, type ShaderMaterial, type WebGLRenderer } from 'three';
import type { Look } from '../../core/cast.ts';
import { B, SKINNED } from './bones.ts';
import { body } from './data.ts';
import type { Sculpted } from './model.ts';
import type { Lump } from './pile.ts';
import { ACTS, coat, shadowCoat } from './shade.ts';
import { begin, movements, pictures, sheets, unitLines, unitSteps } from './sheets.ts';
import { settle, skinsFor, tinted, type Mine } from './tint.ts';

export const geometryOf = (l: Lump): BufferGeometry => {
  const g = new BufferGeometry(), set = (n: string, a: Float32Array | Int8Array | Uint8Array | Uint16Array, k: number, norm = false) => { g.setAttribute(n, new BufferAttribute(a, k, norm)); };
  set('position', l.position, 3); set('normal', l.normal, 4, true); set('aAlong', l.along, 4, true); set('aUv', l.uv, 2, true); set('skinIndex', l.skinIndex, 4); set('skinWeight', l.skinWeight, 4, true); set('aPart', l.part, 4, true); set('aTint', l.tint, 4, true); set('aFace', l.face, 2); g.setIndex(new BufferAttribute(l.index, 1)); g.userData.runs = l.runs; return g;
};
const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** Matrices come ready made from the puppet, in the space of the root. All that is left is to hand them over once a frame. */
export class Joints extends Skeleton {
  fresh = true;
  constructor() { super(); const t = new DataTexture(new Float32Array(16 * 24 * 4), 16, 24, RGBAFormat, FloatType); this.boneMatrices = t.image.data as unknown as Float32Array; this.boneTexture = t; for (let i = 0; i < 96; i++) this.boneMatrices.set(ONE, i * 16); t.needsUpdate = true; }
  override update(): void { if (this.fresh) { this.boneTexture!.needsUpdate = true; this.fresh = false; } }
}
type Group_ = { start: number; count: number; materialIndex: number };
/** How far away, in metres as a lens of 52 degrees sees it, somebody stops being near and stops being middling. */
export const REACH = { near: 5.2, middle: 15 };
const V = new Vector3(), WIDE = Math.tan(26 * Math.PI / 180);

/** Switches ways of drawing just before the picture is made. three calls update() on anything that says it is a LOD. */
class Watch extends Object3D {
  readonly isLOD = true; autoUpdate = true; shell: Shell | null = null;
  update(camera: Camera): void { this.shell?.look(camera); }
}
export class Shell {
  readonly node = new Watch(); readonly mesh: SkinnedMesh; readonly mine: Mine; readonly joints = new Joints(); /** 0 near, 1 middling, 2 far, or let the distance say */ level = -1; now = 1; readonly ready: Promise<void>;
  private ways: Group_[][]; private coats: ShaderMaterial[]; private full: number; private over = false;
  readonly made: Sculpted;
  constructor(made: Sculpted, look: Look) {
    this.made = made; begin(); if (typeof document !== 'undefined') movements(); const g = geometryOf(made.lump), R = made.lump.runs, way = (list: [number, number][]) => list.filter(([r]) => R[r][1] > 0).map(([r, m]) => ({ start: R[r][0], count: R[r][1], materialIndex: m })); this.mine = tinted(made, look); this.full = made.big;
    const near = way([[0, 0], [1, 1], [2, 2]]), middle = way([[3, 3]]), far = way([[4, 3]]); this.ways = [near.length ? near : middle, middle, far.length ? far : middle]; const lines = Math.max(1, unitLines), all = coat('all', lines, this.mine); /* whoever is only made for a distance has the one coat in every place: the renderer looks at each when it warms up */ this.coats = near.length ? [coat('skin', lines, this.mine), coat('cloth', lines, this.mine), coat('hair', lines, this.mine), all] : [all, all, all, all]; g.groups = this.ways[1];
    const m = this.mesh = new SkinnedMesh(g, this.coats); m.bindMode = DetachedBindMode; m.skeleton = this.joints; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = shadow(); g.boundingSphere = m.boundingSphere = new Sphere(new Vector3(0, made.height * .55, 0), made.height * .95); this.node.shell = this; this.node.add(m);
    // One draw is enough for a shadow, and the middling shape is good enough for one.
    const M = middle[0]; m.onBeforeShadow = (...a: unknown[]) => { const q = a[6] as (Group_ & { was?: [number, number] }) | null; if (!q || q.materialIndex > 2 || !M) return; q.was = [q.start, q.count]; if (q === this.ways[0][0]) { q.start = M.start; q.count = M.count; } else q.count = 0; }; m.onAfterShadow = (...a: unknown[]) => { const q = a[6] as (Group_ & { was?: [number, number] }) | null; if (q?.was) { [q.start, q.count] = q.was; q.was = undefined; } };
    m.onBeforeRender = (r: WebGLRenderer) => { const t = r.getRenderTarget(); this.mine.uSoft.value = (t ? t.samples : r.getContextAttributes().antialias ? 4 : 0) > 0 ? 1 : 0; };
    this.ready = this.paint();
  }
  /** A picture that does not come is asked for again; until then they are drawn in plain colors. */
  private async paint(): Promise<void> { for (let n = 0; !this.over; n++) { try { await pictures(this.made.worn.map(w => w.name), skinsFor(this.made.years, this.made.who.fem)); settle(this.mine, this.made); return; } catch { await new Promise(f => setTimeout(f, Math.min(8000, 400 * 2 ** n))); } } }
  /** Which way to draw them for this camera, and which way they are facing. */
  look(camera: Camera): void {
    const m = this.mesh, W = m.matrixWorld.elements; let l = this.level; if (l < 0) { V.setFromMatrixPosition(camera.matrixWorld); const c = camera as PerspectiveCamera, wide = c.isPerspectiveCamera ? Math.tan(c.fov * Math.PI / 360) / WIDE : 1, d = Math.hypot(V.x - W[12], V.y - W[13] - this.made.height * .7, V.z - W[14]) * wide, k = this.now === 0 ? 1.12 : 1, q = this.now === 2 ? .92 : 1; l = d < REACH.near * k ? 0 : d < REACH.middle * q ? 1 : 2; } this.now = l; m.geometry.groups = this.ways[l];
    this.turn(B.head, this.mine.uSkull.value, W); this.turn(B.eyeL, this.mine.uEyes.value[0], W); this.turn(B.eyeR, this.mine.uEyes.value[1], W);
  }
  private turn(b: number, o: Matrix3, W: number[]) { const M = this.joints.boneMatrices!, i = b * 16, e = o.elements; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) e[c * 3 + r] = W[r] * M[i + c * 4] + W[4 + r] * M[i + c * 4 + 1] + W[8 + r] * M[i + c * 4 + 2]; }
  /** How far each movement of the face has gone, by its place in the list of units, 0..1. The strongest dozen are drawn. */
  face(w: ArrayLike<number>): void {
    const a = this.mine.uAct.value, picked: number[] = []; for (let i = 0; i < w.length; i++) if (w[i] > .004) picked.push(i); if (picked.length > ACTS) { picked.sort((x, y) => w[y] - w[x]); picked.length = ACTS; } picked.forEach((u, i) => { a[i].set(u * unitLines * 2, w[u] * (unitSteps[u] ?? 0) * this.full, w[u] / 100, 0); }); this.mine.uActs.value = picked.length;
  }
  sky(k: number) { this.mine.uIndoor.value = k; }
  ghost(k: number) { this.mine.uGone.value = k; }
  dispose() { this.over = true; this.mesh.geometry.dispose(); this.joints.dispose(); for (const c of new Set(this.coats)) c.dispose(); this.node.removeFromParent(); }
}
let depth: ShaderMaterial | null = null; const shadow = () => depth ??= shadowCoat({ uHair: sheets.uHair });
void SKINNED; void body;
