// What is drawn of somebody: one lump of triangles, four coats, and three
// ways of drawing them that depend on how large they are in the picture. Near
// by it is skin, cloth and hair; further off everything goes in one draw.
import { type Frustum, BufferAttribute, BufferGeometry, DataTexture, DetachedBindMode, FloatType, Object3D, RGBAFormat, Skeleton, SkinnedMesh, Sphere, Vector3, type Camera, type Matrix3, type OrthographicCamera, type PerspectiveCamera, type ShaderMaterial, type WebGLRenderer } from 'three';
import type { Look } from '../../core/cast.ts';
import { B, SKINNED } from './bones.ts';
import { body } from './data.ts';
import type { Sculpted } from './model.ts';
import { eyes, sitters } from './card.ts';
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
/** Where somebody ends, roughly: these joints, and as much round each as there is of anybody round one, hat and skirt and all. */
const ENDS = [B.head, B.chest, B.hips, B.elbL, B.elbR, B.handL, B.handR, B.kneL, B.kneR, B.footL, B.footR], ROUND = .34, ends = new Float32Array(ENDS.length * 3);
/**
 * How many of those in the picture may be drawn near and middling. A room full of people would otherwise cost more than the room.
 * The size of the sun's first picture says what the machine can do, so nobody has to tell the people. The nearest come first.
 */
const SHARE: readonly (readonly [number, number, number])[] = [[2048, 9, 18], [1536, 4, 9], [0, 3, 6]];
export const CROWD = { near: 9, middle: 18 };
/** Who has been looked at through this camera since the count began, how far off they were, and what follows from it for the next picture. */
class Count { who = new Set<Shell>(); far: number[] = []; near = REACH.near; middle = REACH.middle; close() { const f = this.far.sort((a, b) => a - b), at = (n: number, most: number) => f.length > n ? Math.min(most, (f[n - 1] + f[n]) / 2) : most; this.near = at(CROWD.near, REACH.near); this.middle = Math.max(this.near, at(CROWD.near + CROWD.middle, REACH.middle)); this.far = []; this.who.clear(); } }
const counts = new WeakMap<Camera, Count>();

/** Switches ways of drawing just before the picture is made. three calls update() on anything that says it is a LOD. */
class Watch extends Object3D {
  readonly isLOD = true; autoUpdate = true; shell: Shell | null = null;
  update(camera: Camera): void { this.shell?.look(camera); }
}
export class Shell {
  readonly node = new Watch(); readonly mesh: SkinnedMesh; readonly mine: Mine; readonly joints = new Joints(); /** 0 near, 1 middling, 2 far, or let the distance say */ level = -1; now = 1; /** how far the change from the near shape to the middling one has come, where it is going, and how much of them is gone altogether */ private g = 1; private to = 1; private was = -1; private gone = 0; private both: Group_[]; private readonly rest = { value: 0 }; readonly ready: Promise<void>;
  private ways: Group_[][]; private coats: ShaderMaterial[]; private full: number; private warm: number; private over = false;
  readonly made: Sculpted; /** the last picture they were in the room for */ seen = -9;
  constructor(made: Sculpted, look: Look) {
    this.made = made; sitters.add(this); begin(); if (typeof document !== 'undefined') movements(); const g = geometryOf(made.lump), R = made.lump.runs, way = (list: [number, number][]) => list.filter(([r]) => R[r][1] > 0).map(([r, m]) => ({ start: R[r][0], count: R[r][1], materialIndex: m })); this.mine = tinted(made, look); this.warm = this.mine.uMe.value[3].x; this.full = made.big;
    const near = way([[0, 0], [1, 1], [2, 2]]), middle = way([[3, 3]]), far = way([[4, 3]]); this.ways = [near.length ? near : middle, middle, far.length ? far : middle]; const lines = Math.max(1, unitLines), all = coat('all', lines, { ...this.mine, uGone: this.rest }); /* whoever is only made for a distance has the one coat in every place: the renderer looks at each when it warms up */ this.coats = near.length ? [coat('skin', lines, this.mine), coat('cloth', lines, this.mine), coat('hair', lines, this.mine), all] : [all, all, all, all]; g.groups = this.ways[1]; this.both = near.length ? [...this.ways[0], ...this.ways[1]] : this.ways[1];
    const m = this.mesh = new SkinnedMesh(g, this.coats); m.bindMode = DetachedBindMode; m.skeleton = this.joints; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = shadow(); g.boundingSphere = m.boundingSphere = new Sphere(new Vector3(0, made.height * .55, 0), made.height * .95); this.node.shell = this; this.node.add(m);
    // One draw is enough for a shadow. Near by it is the middling shape's; from there on, and in the sun's wider pictures, the far one's.
    const M = middle[0], F = far[0] ?? M; m.onBeforeShadow = (...a: unknown[]) => { const q = a[6] as (Group_ & { was?: [number, number] }) | null, eye = a[3] as OrthographicCamera, wide = eye.right - eye.left; if (wide < 45) { const size = (a[0] as WebGLRenderer).getRenderTarget()?.width ?? 0, s = SHARE.find(l => size >= l[0]) ?? SHARE[2]; CROWD.near = s[1]; CROWD.middle = s[2]; } if (!q || !M) return; const use = this.now === 0 && wide < 45 ? M : F; q.was = [q.start, q.count]; if (q === this.ways[this.now][0]) { q.start = use.start; q.count = use.count; } else q.count = 0; }; m.onAfterShadow = (...a: unknown[]) => { const q = a[6] as (Group_ & { was?: [number, number] }) | null; if (q?.was) { [q.start, q.count] = q.was; q.was = undefined; } };
    m.onBeforeRender = (r: WebGLRenderer) => { const t = r.getRenderTarget(); this.mine.uSoft.value = (t ? t.samples : r.getContextAttributes().antialias ? 4 : 0) > 0 ? 1 : 0; };
    m.intersectsFrustum = f => 'planes' in f ? this.within(f) : true;
    this.ready = this.paint();
  }
  /** Is any of them in the picture? A ball round the whole of somebody is mostly air, and whoever sits behind you would be drawn for nothing. */
  private within(f: Frustum): boolean {
    const W = this.mesh.matrixWorld.elements, M = this.joints.boneMatrices!, J = this.made.joints;
    ENDS.forEach((b, i) => { const m = b * 16, x = J[b * 3], y = J[b * 3 + 1], z = J[b * 3 + 2], p = M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12], q = M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13], r = M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]; for (let c = 0; c < 3; c++) ends[i * 3 + c] = W[c] * p + W[4 + c] * q + W[8 + c] * r + W[12 + c]; });
    for (const { normal: n, constant } of f.planes) { let in_ = false; for (let i = 0; i < ends.length && !in_; i += 3) in_ = n.x * ends[i] + n.y * ends[i + 1] + n.z * ends[i + 2] + constant > -ROUND; if (!in_) return false; } return true;
  }
  /** A picture that does not come is asked for again; until then they are drawn in plain colors. */
  private async paint(): Promise<void> { for (let n = 0; !this.over; n++) { try { await pictures(this.made.worn.map(w => w.name), skinsFor(this.made.years, this.made.who.fem)); settle(this.mine, this.made); return; } catch { await new Promise(f => setTimeout(f, Math.min(8000, 400 * 2 ** n))); } } }
  /** Which way to draw them for this camera, and which way they are facing. */
  look(camera: Camera): void {
    if (camera === eyes.camera) this.seen = eyes.now; const m = this.mesh, W = m.matrixWorld.elements, first = (camera.layers.mask & 4) !== 0; let l = this.level, off = 0; if (l < 0) { V.setFromMatrixPosition(camera.matrixWorld); const c = camera as PerspectiveCamera, wide = c.isPerspectiveCamera ? Math.tan(c.fov * Math.PI / 360) / WIDE : 1, d = Math.hypot(V.x - W[12], V.y - W[13] - this.made.height * .7, V.z - W[14]) * wide; off = d; const k = this.now === 0 ? 1.12 : 1, q = this.now === 2 ? .92 : 1; let c2 = counts.get(camera); if (!c2) counts.set(camera, c2 = new Count()); if (c2.who.has(this)) c2.close(); c2.who.add(this); V.set(W[12], W[13] + this.made.height * .6, W[14]).applyMatrix4(camera.matrixWorldInverse); const t = c.isPerspectiveCamera ? Math.tan(c.fov * Math.PI / 360) : 1; if (V.z < .3 && Math.abs(V.x) < -V.z * t * (c.aspect || 1) + 1 && Math.abs(V.y) < -V.z * t + 1.3) c2.far.push(d);
      l = d < c2.near * k ? 0 : d < c2.middle * q ? 1 : 2; } if (first || this.was < 0) { this.now = l; this.to = l ? 1 : 0; /* a cut to somewhere else is not a walk past */ if (this.was < 0 || this.level >= 0 || Math.abs(off - this.was) > .6) this.g = this.to; this.was = off; this.dress(); } else { m.geometry.groups = this.ways[l]; this.mine.uGone.value = this.rest.value = this.gone; }
    this.turn(B.head, this.mine.uSkull.value, W); this.turn(B.eyeL, this.mine.uEyes.value[0], W); this.turn(B.eyeR, this.mine.uEyes.value[1], W);
  }
  private turn(b: number, o: Matrix3, W: number[]) { const M = this.joints.boneMatrices!, i = b * 16, e = o.elements; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) e[c * 3 + r] = W[r] * M[i + c * 4] + W[4 + r] * M[i + c * 4 + 1] + W[8 + r] * M[i + c * 4 + 2]; }
  /** How far each movement of the face has gone, by its place in the list of units, 0..1. The strongest dozen are drawn. */
  face(w: ArrayLike<number>, flush = 0): void {
    this.mine.uMe.value[3].x = this.warm + flush;
    const a = this.mine.uAct.value, picked: number[] = []; for (let i = 0; i < w.length; i++) if (w[i] > .004) picked.push(i); if (picked.length > ACTS) { picked.sort((x, y) => w[y] - w[x]); picked.length = ACTS; } picked.forEach((u, i) => { a[i].set(u * unitLines * 2, w[u] * (unitSteps[u] ?? 0) * this.full, w[u] / 100, 0); }); this.mine.uActs.value = picked.length;
  }
  sky(k: number) { this.mine.uIndoor.value = k; }
  ghost(k: number) { this.gone = k; this.dress(); }
  /** Over a few frames one shape goes and the other comes, in the same grain, so that nobody sees a face change. */
  tick(dt: number) { if (this.g === this.to) return; this.g = this.to ? Math.min(1, this.g + dt / .26) : Math.max(0, this.g - dt / .26); this.dress(); }
  private dress() { const half = this.g > 0 && this.g < 1 && !this.gone && this.both !== this.ways[1]; /* whoever was only made for a distance has nothing to change into */ this.mesh.geometry.groups = half ? this.both : this.ways[this.now]; this.mine.uGone.value = half ? this.g : this.gone; this.rest.value = half ? -this.g : this.gone; }
  dispose() { this.over = true; sitters.delete(this); this.mesh.geometry.dispose(); this.joints.dispose(); for (const c of new Set(this.coats)) c.dispose(); this.node.removeFromParent(); }
}
let depth: ShaderMaterial | null = null; const shadow = () => depth ??= shadowCoat({ uHair: sheets.uHair });
void SKINNED; void body;
