// Your own two hands. They come up from below the picture on a curve, already
// shaping themselves to what they are going to touch; the fingers close first
// and the thumb a moment after; and they go away the way they came.
//
// Where a hand is wanted is said once, in the world, and then kept with the
// thing it belongs to. The arm behind it is worked out backwards every frame,
// right before the picture is drawn, from wherever the eyes are by then.
import { DetachedBindMode, Group, Matrix4, Quaternion, Ray, SkinnedMesh, Sphere, Triangle, Vector3, Vector4, type Camera, type IUniform, type Mesh, type Object3D, type PerspectiveCamera } from 'three';
import type { Look } from '../../core/cast.ts';
import { bring, settled, has } from './data.ts';
import { gauge, type Gauge, type Sort } from './gauge.ts';
import type { Sculpted } from './model.ts';
import { OWN, OWN_BACK, OWN_BONES, ownArms, ownNeeds, type OwnArm } from './ownarm.ts';
import { DIG, Paw, type Shape } from './paw.ts';
import { handJoint } from './plan.ts';
import { clamp, glide, mix, qaxis, qback, qmix, qmul, qput, qxy, ramp, type Arr } from './rig.ts';
import { coat } from './shade.ts';
import { begin, pictures, small } from './sheets.ts';
import { geometryOf, Joints } from './shell.ts';
import { becomes, nobody, tinted, type Mine } from './tint.ts';
import type { Grip, OwnHands, Riding, Side } from './types.ts';

type S = 0 | 1;
/** What a hand is about: 0 nothing, out of sight; 1 at rest on something; 2 holding a thing; 3 helping the other hold it; 4 where it was last sent. */
type Goal = 0 | 1 | 2 | 3 | 4;
const V = new Vector3(), W = new Vector3(), Q0 = new Quaternion(), M0 = new Matrix4(), A = new Float64Array(64), ID = new Float64Array([0, 0, 0, 1]);
const cross = (o: Arr, i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) => { o[i] = ay * bz - az * by; o[i + 1] = az * bx - ax * bz; o[i + 2] = ax * by - ay * bx; };
const unit = (o: Arr, i: number) => { const l = Math.hypot(o[i], o[i + 1], o[i + 2]) || 1; o[i] /= l; o[i + 1] /= l; o[i + 2] /= l; };
/** The turn that points the fingers along a with the back of the hand towards n. */
function lay(o: Arr, i: number, ax: number, ay: number, az: number, nx: number, ny: number, nz: number): void {
  const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const d = nx * ax + ny * ay + nz * az; nx -= d * ax; ny -= d * ay; nz -= d * az; let m = Math.hypot(nx, ny, nz); if (m < 1e-5) { nx = -ax * ay; ny = 1 - ay * ay; nz = -az * ay; m = Math.hypot(nx, ny, nz) || 1; } nx /= m; ny /= m; nz /= m;
  qxy(o, i, ay * nz - az * ny, az * nx - ax * nz, ax * ny - ay * nx, nx, ny, nz);
}

/** Somewhere in the world a hand has been asked to be, kept with whatever it is on. */
class Mark {
  shape: Shape = 'rest'; R = 0; readonly g = new Float64Array(DIG); readonly touch = new Float64Array(3); on: Object3D | null = null;
  /** The point, the turn of the hand there, and the way out from it: all in the space of `on`. */
  readonly p = new Vector3(); readonly q = new Float64Array(4); readonly out = new Float64Array(3); ready = false; normal: Vector3 | null = null; roll = 0; private from = new Vector3(); private loose = 0; private shift = new Vector3();
  put(at: Vector3, on: Object3D | null) { this.on = on; this.p.copy(at); if (on) { on.updateWorldMatrix(true, false); on.worldToLocal(this.p); } this.ready = false; this.loose = 0; this.shift.set(0, 0, 0); }
  /** Seen from here, how should the hand come to it? */
  settle(s: 1 | -1, eye: Vector3, right: Vector3, ahead: Vector3) {
    if (this.ready) return; this.ready = true; this.from.copy(eye); this.world(V); const n = this.normal; let fx = V.x - eye.x, fy = V.y - eye.y, fz = V.z - eye.z; const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; if (n) { const m = Math.hypot(n.x, n.y, n.z) || 1; fx = mix(fx, -n.x / m, 0.85); fy = mix(fy, -n.y / m, 0.85); fz = mix(fz, -n.z / m, 0.85); }
    // f towards the thing, u up across it, i inward to the middle of the body.
    A[0] = fx; A[1] = fy; A[2] = fz; unit(A, 0); cross(A, 3, A[0], A[1], A[2], 0, 1, 0); if (Math.hypot(A[3], A[4], A[5]) < 0.25) { A[3] = right.x; A[4] = right.y; A[5] = right.z; } unit(A, 3); cross(A, 6, A[3], A[4], A[5], A[0], A[1], A[2]); unit(A, 6);
    if (this.roll) { qaxis(A, 12, A[0], A[1], A[2], s * this.roll); qput(A, 12, A[3], A[4], A[5], A, 16); qput(A, 12, A[6], A[7], A[8], A, 19); for (let k = 0; k < 6; k++) A[3 + k] = A[16 + k]; }
    const w = POSE[this.shape] ?? POSE.rest!, dir = (e: readonly number[], j: number) => { for (let k = 0; k < 3; k++) A[j + k] = A[k] * e[0] + A[6 + k] * e[1] + A[3 + k] * e[2] * s; }; dir(w[0], 20); dir(w[1], 23); dir(w[2], 26); if (this.shape === 'rest' && !n) { const h = Math.hypot(ahead.x, ahead.z) || 1; A[20] = mix(A[20], ahead.x / h, 0.7); A[21] = mix(A[21], 0, 0.8); A[22] = mix(A[22], ahead.z / h, 0.7); A[23] *= 0.4; A[24] = 1; A[25] *= 0.4; }
    lay(this.q, 0, A[20], A[21], A[22], A[23], A[24], A[25]); unit(A, 26); for (let k = 0; k < 3; k++) this.out[k] = A[26 + k];
    if (this.on) { this.on.matrixWorld.decompose(V, Q0, W); Q0.invert(); A[0] = Q0.x; A[1] = Q0.y; A[2] = Q0.z; A[3] = Q0.w; qmul(A, 4, A, 0, this.q, 0); for (let k = 0; k < 4; k++) this.q[k] = A[4 + k]; qput(A, 0, this.out[0], this.out[1], this.out[2], this.out, 0); }
  }
  world(o: Vector3): Vector3 { o.copy(this.p); if (this.on) { this.on.updateWorldMatrix(true, false); o.applyMatrix4(this.on.matrixWorld); } else o.add(this.shift); return o; }
  turn(q: Arr, out: Arr) { if (!this.on) { for (let k = 0; k < 4; k++) q[k] = this.q[k]; for (let k = 0; k < 3; k++) out[k] = this.out[k]; return; } this.on.matrixWorld.decompose(V, Q0, W); A[0] = Q0.x; A[1] = Q0.y; A[2] = Q0.z; A[3] = Q0.w; qmul(q, 0, A, 0, this.q, 0); qput(A, 0, this.out[0], this.out[1], this.out[2], out, 0); }
  /** Nobody said it was on a boat. If it is carried out of reach all the same, it must have been. */
  drift(eye: Vector3, reach: number, dt: number) { if (this.on || !this.ready) return; this.world(V); if (V.distanceTo(eye) > reach) this.loose = Math.max(this.loose, 0.01); if (this.loose > 0) { this.loose = Math.min(1, this.loose + dt * 5); this.shift.subVectors(eye, this.from).multiplyScalar(ramp(0, 1, this.loose)); } }
}

/** For each grip: where the fingers point, where the back of the hand looks, and the way out. Each as [towards the thing, up, inward]. */
const POSE: Partial<Record<Shape, readonly [readonly number[], readonly number[], readonly number[]]>> = {
  wrap: [[0.80, 0.10, 0.52], [0.40, 0.42, -0.82], [-0.75, -0.35, -0.55]], pinch: [[0.80, 0.18, 0.34], [-0.12, 0.72, -0.62], [-0.8, -0.35, -0.25]], pen: [[0.74, 0.05, 0.42], [-0.1, 0.62, -0.7], [-0.8, -0.2, -0.4]], press: [[0.96, 0.02, 0.10], [-0.05, 0.93, -0.34], [-1, -0.1, 0]], point: [[0.98, 0.05, 0.08], [0, 0.90, -0.42], [-1, -0.1, 0]],
  fist: [[0.98, 0.12, 0.12], [-0.08, 0.80, -0.58], [-1, 0, 0]], open: [[0.05, 1, 0.10], [-1, 0.05, 0], [-1, 0, 0]], palm: [[0.86, 0.10, 0.34], [0.10, -1, 0.10], [-0.5, -0.8, 0]], cradle: [[0.60, 0.05, 0.74], [0.05, -1, 0.05], [-0.4, -0.9, 0]], hook: [[0.92, 0.16, 0.24], [-0.12, 0.93, -0.30], [-0.35, 0.95, 0]], rest: [[0.90, 0, 0.26], [-0.28, 0.95, -0.12], [-0.25, 0.95, 0]],
};

/** How a hand sits on a thing, in the thing's own space: its turn and the place of its wrist. */
interface Take { q: Float64Array; p: Float64Array; g: Float64Array; shape: Shape; R: number }
class Carry {
  readonly node = new Group(); readonly near: boolean; readonly tilt: readonly [number, number, number]; readonly thing: Object3D; readonly G: Gauge; readonly sort: Sort; readonly s: S; takes: [Take | null, Take | null] = [null, null]; readonly stand = new Float64Array([0, 0, 0, 1]); readonly mid = new Float64Array(3); far = 0.42; grip: Grip | undefined;
  constructor(thing: Object3D, s: S, near: boolean, tilt: readonly [number, number, number], grip?: Grip) {
    this.node.matrixAutoUpdate = false; this.thing = thing; this.s = s; this.near = near; this.tilt = tilt; this.grip = grip; this.node.add(thing); this.node.matrix.identity(); this.node.matrixWorld.identity(); const G = this.G = gauge(thing, grip), b = G.box; this.sort = near && G.z < 0.012 && G.long < 0.14 && grip !== 'pinch' ? 'coin' : near && !grip && G.sort === 'small' && G.long > 0.03 ? 'palm' : G.sort; if (b.max.y < 0.02 && G.y > 0.1 && !grip) this.sort = G.z < 0.06 ? 'small' : 'hook';
    this.mid.set([(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2]); this.far = clamp(0.29 + Math.max(G.y, G.x * 0.7) * 0.62, 0.31, 0.5);
  }
  /** Work out the holds for these two hands. */
  fit(paws: readonly [Paw, Paw]) {
    const { G, s } = this, b = G.box, o: 1 | -1 = s ? 1 : -1, take = (i: S, a: readonly number[], n: readonly number[], shape: Shape, R: number, at: readonly number[]): Take => { const t: Take = { q: new Float64Array(4), p: new Float64Array(3), g: new Float64Array(DIG), shape, R }, c = new Float64Array(9); paws[i].form(shape, R, t.g); paws[i].touch(shape, t.g, R, c); lay(t.q, 0, a[0], a[1], a[2], n[0], n[1], n[2]); if (shape === 'page') { const own = new Float64Array(8); lay(own, 0, c[3], c[4], c[5], -c[6], -c[7], -c[8]); for (let k = 0; k < 3; k++) own[k] = -own[k]; qmul(own, 4, t.q, 0, own, 0); t.q.set(own.subarray(4)); } qput(t.q, 0, c[0], c[1], c[2], c, 0); for (let k = 0; k < 3; k++) t.p[k] = at[k] - c[k]; return t; };
    this.takes = [null, null]; this.stand.set(ID); const other = (1 - s) as S, thick = Math.max(0.0008, G.z / 2);
    switch (this.sort) {
      case 'page': { const edge = (i: S) => { const e = i ? 1 : -1; return take(i, [-e * 0.80, 0.60, 0], [0, 0, -1], 'page', thick, i ? [Math.min(0, b.max.x - 0.012), 0, (b.min.z + b.max.z) / 2] : [b.min.x + 0.010, 0, (b.min.z + b.max.z) / 2]); }; this.takes[s] = edge(s); if (this.near || G.x > 0.3) this.takes[other] = edge(other); break; }
      case 'coin': this.takes[s] = take(s, [-o * 0.44, 0.90, 0], [0, 0, -1], 'palm', G.long * 0.42, [this.mid[0], this.mid[1], b.min.z]); break;
      case 'tray': case 'palm': { const cup = this.grip === 'cradle' || (this.near && G.long < 0.2), at = [this.sort === 'palm' && !cup ? 0 : this.mid[0], b.min.y, this.mid[2]]; this.takes[s] = take(s, [-o * 0.62, this.sort === 'tray' && !cup ? -0.05 : 0.05, -0.78], [0.04 * o, -1, 0.10], cup ? 'cradle' : this.sort === 'tray' ? 'tray' : 'palm', 0, at); if (this.grip === 'cradle') { const t = take(other, [o * 0.74, 0.05, -0.68], [-0.05 * o, -1, 0.12], 'cradle', 0, at); t.p[0] -= o * 0.016; t.p[1] -= 0.012; this.takes[other] = t; this.takes[s]!.p[0] += o * 0.018; } break; }
      case 'cup': { const handle = b.min.x < -0.05; qaxis(this.stand, 0, 0, 1, 0, o < 0 ? Math.PI : 0); this.takes[s] = handle ? take(s, [-0.12, 0, -o], [1, 0.05, 0], 'cup', 0.004, [0, 0, 0]) : take(s, [-0.35, 0, -o], [1, 0.1, 0], 'wrap', clamp(Math.min(G.x, G.z) / 2, 0.01, 0.05), [0, 0, 0]); break; }
      case 'box': for (const i of [0, 1] as const) { const e = i ? 1 : -1; this.takes[i] = take(i, [-e * 0.25, -0.05, -1], [e, -0.12, 0], 'open', 0, [e * G.x / 2 + this.mid[0], this.mid[1], this.mid[2]]); } break;
      default: { // Things that go with the hand rather than the other way about: a tool, a pencil, a slip of paper, something pinched.
        const shape: Shape = this.sort === 'tool' ? 'wrap' : this.sort === 'pen' ? 'pen' : this.sort === 'hook' ? 'hook' : 'pinch', hang = b.max.y < 0.02 && G.y > 0.1, R = shape === 'wrap' ? clamp(Math.min(G.y, G.z) / 2, 0.006, 0.0125) : shape === 'hook' ? 0.004 : shape === 'pen' ? 0.004 : hang ? 0.003 : clamp(Math.min(G.x, G.y, G.z) / 2, 0.0008, 0.018), disc = shape === 'pinch' && !hang && G.z < 0.009 && G.long < 0.09, t = take(s, [0, 0, -1], [0, 1, 0], shape, R, [0, 0, 0]), p = paws[s], X = new Float64Array(12), view = hang ? [[-o * 0.60, 0.42, -0.68], [o * 0.45, 0.80, 0.30]] : shape === 'hook' ? [[-o * 0.2, -0.55, -0.8], [o * 0.6, 0.6, -0.3]] : shape === 'wrap' ? [[-o * 0.42, 0.22, -0.88], [o * 0.80, 0.32, -0.35]] : [[-o * 0.34, 0.46, -0.82], [o * 0.55, 0.72, 0.20]];
        // Which way the thing's X and Y go, said in the space of the hand.
        if (shape === 'wrap') { X[0] = p.s; X[5] = 1; } else if (this.sort === 'slip' || this.sort === 'pen' || disc) { p.pad(t.g, 0, 0.009, X, 6); const c = new Float64Array(3); p.touch(shape, t.g, R, c); if (this.sort === 'pen') { X[0] = c[0] - p.s * 0.034 * p.k * 1000; X[1] = c[1] - 0.004; X[2] = c[2] + 0.098 * p.k * 1000; unit(X, 0); X[4] = 1; } else { X[0] = p.s * 0.35; X[1] = 0.2; X[2] = -1; unit(X, 0); cross(X, 3, X[9], X[10], X[11], X[0], X[1], X[2]); } }
        const V0 = new Float64Array(4), G0 = new Float64Array(4); lay(V0, 0, view[0][0], view[0][1], view[0][2], view[1][0], view[1][1], view[1][2]);
        if (X[0] || X[1] || X[2]) { const d = X[0] * X[3] + X[1] * X[4] + X[2] * X[5]; for (let k = 0; k < 3; k++) X[3 + k] -= d * X[k]; unit(X, 3); qxy(G0, 0, X[0], X[1], X[2], X[3], X[4], X[5]); qmul(this.stand, 0, V0, 0, G0, 0); } else { for (let k = 0; k < 3; k++) G0[k] = -V0[k]; G0[3] = V0[3]; }
        for (let k = 0; k < 3; k++) t.q[k] = -G0[k]; t.q[3] = G0[3]; const c = new Float64Array(3); p.touch(shape, t.g, R, c); qput(t.q, 0, c[0], c[1], c[2], c, 0); for (let k = 0; k < 3; k++) t.p[k] = -c[k]; /* a coin is held by its rim */ if (disc) t.p[0] -= Math.max(0, G.x / 2 - 0.007 * p.k * 1000); this.takes[s] = t;
      }
    }
  }
}

class Arm {
  /** How far beside the asked-for place the thing was that the hand has closed on. */ readonly aside = new Vector3();
  readonly s: S; made!: OwnArm; paw!: Paw; readonly mesh: SkinnedMesh; readonly joints = new Joints(); readonly Q = new Float64Array(OWN_BONES * 4); readonly P = new Float64Array(OWN_BONES * 3); readonly hq = new Float64Array(OWN_BONES * 4); readonly hp = new Float64Array(OWN_BONES * 3);
  /** As shown: wrist, turn, fingers. */ readonly p = new Float64Array(3); readonly q = new Float64Array([0, 0, 0, 1]); readonly g = new Float64Array(DIG);
  /** Setting out: the same, in the space of the eyes. */ readonly fp = new Float64Array(3); readonly fq = new Float64Array([0, 0, 0, 1]); readonly fg = new Float64Array(DIG); readonly fv = new Float64Array(3); readonly last = new Float64Array(3); readonly v = new Float64Array(3);
  readonly to = new Float64Array(DIG); readonly via = new Float64Array(DIG); t = 9; T = 1; style: 'arrive' | 'leave' | 'shift' = 'leave'; goal: Goal = 0; readonly spot = new Mark(); readonly rest = new Mark(); resting = false; carry: Carry | null = null; done: (() => void) | null = null; stale = true;
  constructor(s: S, mesh: SkinnedMesh) { this.s = s; this.mesh = mesh; }
}
/** Its children are laid out the moment before they are drawn, when the camera is where it is going to be. */
class Follow extends Group { tie: () => void = () => {}; override updateMatrixWorld(force?: boolean) { this.tie(); super.updateMatrixWorld(force); } }

const T3 = new Triangle(), T4 = new Vector3(), T5 = new Vector3(), T6 = new Vector3(), T7 = new Matrix4(), T8 = new Ray(), T9 = new Vector3();
/** What a hand that closes at `at` finds there, if `on` is a small thing with something a hand can go round: how thick that is, and in `off` how far its middle is from where the hand was sent. Otherwise, and if the place is inside it already, 0. */
function found(on: Object3D, at: Vector3, off: Vector3): number {
  const list: Mesh[] = []; let n = 0; on.traverse(o => { const m = o as Mesh; if (!m.isMesh || (m as SkinnedMesh).isSkinnedMesh || !m.visible) return; n += (m.geometry.index ?? m.geometry.getAttribute('position')).count; list.push(m); }); if (n > 36000) return 0;
  const each = (m: Mesh, f: () => void) => { const a = m.geometry.getAttribute('position'), x = m.geometry.index, c = (x ?? a).count, v = (i: number) => x ? x.getX(i) : i; for (let i = 0; i + 2 < c; i += 3) { T3.a.fromBufferAttribute(a, v(i)); T3.b.fromBufferAttribute(a, v(i + 1)); T3.c.fromBufferAttribute(a, v(i + 2)); f(); } };
  let best = .06, hit: Mesh | null = null, inside = false; for (const m of list) { m.updateWorldMatrix(true, false); const p = T4.copy(at).applyMatrix4(T7.copy(m.matrixWorld).invert()), k = m.matrixWorld.getMaxScaleOnAxis(); each(m, () => { T3.closestPointToPoint(p, T5); const d = T5.distanceTo(p) * k; if (d >= best) return; best = d; hit = m; T8.origin.copy(T5); T3.getNormal(T8.direction).negate(); inside = T5.sub(p).dot(T8.direction) < 0; }); }
  if (!hit || inside) return 0; const m = hit as Mesh, k = m.matrixWorld.getMaxScaleOnAxis(); let far = 9; each(m, () => { if (T8.intersectTriangle(T3.a, T3.b, T3.c, false, T9)) { const d = T9.distanceTo(T8.origin) * k; if (d > .004 && d < far) far = d; } }); if (far > .05) return 0;
  off.copy(T8.origin).addScaledVector(T8.direction, far / 2 / k).applyMatrix4(m.matrixWorld).sub(at); return far;
}

export class Hands implements OwnHands {
  readonly root: Object3D; /** Set it if you like; otherwise the hands find out by being drawn. */ camera: Camera | null = null; private arms: [Arm, Arm]; private mine: Mine & { uKnob: IUniform<Vector4[]>; uBend: IUniform<Vector4[]>; uHand: IUniform<Vector4[]> }; private coats; private over = false; /** Weaves and pores are here. */ ready: Promise<void> = Promise.resolve(); private time = 0; private eye = new Vector3(); private right = new Vector3(1, 0, 0); private up = new Vector3(0, 1, 0); private ahead = new Vector3(0, 0, -1); private cam = new Float64Array([0, 0, 0, 1]); private flat = new Vector3(0, 0, -1); private side = new Vector3(1, 0, 0); private tall = 0.55; private was = new Float64Array(2); private lag = new Float64Array(4); private worn = ''; private shaken = 0; private known = false;
  constructor() {
    begin(); const v = (n: number) => ({ value: Array.from({ length: n }, () => new Vector4()) }); this.mine = { ...nobody(), uKnob: v(20), uBend: v(10), uHand: v(4) }; this.mine.uShy.value = 0.2; this.coats = [coat('own', 1, this.mine), coat('sleeve', 1, this.mine)];
    const root = new Follow(); root.name = 'own hands'; root.tie = () => this.tie(); this.root = root; const make = (s: S): Arm => { const m = new SkinnedMesh(undefined, this.coats), a = new Arm(s, m); m.bindMode = DetachedBindMode; m.skeleton = a.joints; m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.visible = false; m.boundingSphere = new Sphere(new Vector3(), 2); m.onBeforeRender = (r, _s, c) => { if ((c as PerspectiveCamera).isPerspectiveCamera && (r.getRenderTarget() === null || !this.camera)) this.camera = c; }; root.add(m); return a; }; this.arms = [make(0), make(1)];
  }
  /** Whose hands. The seed gives a resident the same sleeves as their figure. */
  dress(look: Look, age: number, seed = 1) {
    const key = JSON.stringify([look, age, seed]); if (key === this.worn) return; this.worn = key; const o = { look, age, seed, detail: 'near' as const }, need = ownNeeds(o); if (need.every(has)) { this.put(o); return; }
    // What people are made of has not arrived yet. Nobody else's hands stand in for them.
    for (const a of this.arms) { a.made = undefined!; a.mesh.visible = false; a.done?.(); a.done = null; } void (async () => { for (let n = 0; !this.over && key === this.worn; n++) { try { /* the people in the picture come first */ if (!n) { await new Promise(f => setTimeout(f, 300)); await settled(); } await bring(need); break; } catch { await new Promise(f => setTimeout(f, Math.min(8000, 400 * 2 ** n))); } } if (!this.over && key === this.worn) this.put(o); })();
  }
  private put(o: { look: Look; age: number; seed: number }) {
    const { made, arms } = ownArms(o, !small);
    for (const a of this.arms) { a.made = arms[a.s]; a.paw = new Paw(a.made); a.mesh.geometry.dispose(); const g = a.mesh.geometry = geometryOf(a.made.lump); g.clearGroups(); a.made.lump.runs.forEach(([from, n], i) => { if (n) g.addGroup(from, n, i); }); a.paw.form('loose', 0, a.g); a.goal = 0; a.t = a.T = 1; a.done?.(); a.done = null; a.stale = true; a.mesh.visible = !this.camera; for (const m of [a.spot, a.rest]) if (m.shape) this.shape(a, m, m.shape, m.R * 2); }
    for (const a of this.arms) { if (a.carry) { a.carry.fit([this.arms[0].paw, this.arms[1].paw]); this.begin(a, 2, 0.6); } else if (a.resting) this.begin(a, 1, 0.6); } this.paint(made, o);
  }
  /** What makes a hand somebody's: how hard it has worked, how old it is, and what lies under the skin. */
  private paint(m: Sculpted, o: { look: Look; age: number }) {
    const h = m.hand, { rnd, fem } = m.who, r = (n: number) => rnd(1500 + n), up = (a: number, b: number, x: number) => ramp(a, b, x), thin = clamp(1 - (o.look.build ?? 0.5), 0, 1), grown = 1 - h.kid, works = ['coverall', 'vest', 'apron'].includes(o.look.top) ? 1 : o.look.top === 'jacket' ? 0.6 : 0, K = this.mine.uKnob.value, H = this.mine.uHand.value, k = 190 / h.L;
    for (let d = 0; d < 5; d++) { const J = [0, 1, 2, 3].map(i => handJoint(h, d, i).map(x => x * k)), l = (a: number, b: number) => Math.hypot(...J[a].map((x, i) => x - J[b][i])), wide = (this.arms[0].made.flesh[d * 3 + 1] || 0.009) * 1000 * k; K[d * 4].set(J[0][0], J[0][1], J[0][2], l(0, 1)); K[d * 4 + 1].set(J[1][0], J[1][1], J[1][2], wide); K[d * 4 + 2].set(J[2][0], J[2][1], J[2][2], l(1, 2)); K[d * 4 + 3].set(J[3][0], J[3][1], J[3][2], l(2, 3)); }
    H[0].set(1000 * k, h.wide, clamp((o.age - 38) / 42, 0, 1), h.kid); H[1].set(grown * clamp(0.10 + 0.42 * (1 - fem) + 0.55 * h.old + 0.35 * (thin - 0.5) + 0.2 * (r(1) - 0.5), 0, 1.1), grown * clamp(0.42 + 0.30 * h.old + 0.4 * (thin - 0.5), 0.1, 1) + 0.08 * h.kid, 0.62 + 0.30 * grown + 0.3 * h.old, grown * works * (0.18 + 0.42 * r(2)) + 0.05 * h.kid); H[2].set(up(50, 80, o.age) * (0.6 + 0.4 * r(3)), up(45, 80, o.age), 0.75 + 0.25 * r(4), 0.985 + grown * (fem > 0.5 && !works ? 0.09 * r(5) : 0.03 * r(5))); H[3].set(grown * (fem > 0.5 ? 0.12 : 0.35 + 0.5 * r(6)), 0, 0, 0);
    // A sleeve this close has no picture of its own, only its weave: one meter of cloth to one of the map.
    const who = tinted(m, o.look), key = this.worn; for (let i = 0; i < who.uWear.value.length; i++) { who.uWear.value[i].w = 0; who.uStuff.value[i].y = 1; const f = who.uFeel.value[i]; if (f.z === 4) { f.w *= 2.3; f.y *= 0.55; } else if (f.z === 5) f.w *= 0.85; else if (f.z === 6) f.w *= 1.7; } becomes(this.mine, who);
    this.ready = (async () => { for (let n = 0; !this.over && key === this.worn; n++) { try { await pictures([], []); return; } catch { await new Promise(f => setTimeout(f, Math.min(8000, 400 * 2 ** n))); } } })();
  }
  get triangles() { return this.arms.map(a => a.made ? a.made.lump.index.length / 3 : 0); }
  /** 0 steady .. 1 the small quick shake of a tired or an old hand. */ tremble(k: number) { this.shaken = clamp(k, 0, 1); }
  /** How much open sky reaches them, as for a figure. */ sky(k: number) { this.mine.uIndoor.value = k; }

  // ---- the contract
  private of(h: Side) { return this.arms[h === 'L' ? 0 : 1]; }
  reach(hand: Side, at: Vector3, grip: Grip, opt: { seconds?: number; normal?: Vector3; roll?: number; size?: number } & Riding = {}): Promise<void> {
    const a = this.of(hand), m = a.spot; m.put(at, opt.on ?? null); m.normal = opt.normal?.clone() ?? null; m.roll = opt.roll ?? 0; let size = opt.size; a.aside.set(0, 0, 0); /* sent beside a handle, the hand would close on air */ if (grip === 'wrap' && opt.on) { const t = found(opt.on, at, T6); if (t && T6.length() > 0.012) { a.aside.copy(T6); m.put(T4.copy(at).add(T6), opt.on); size = t; } } this.shape(a, m, grip, size); return this.begin(a, 4, opt.seconds ?? 0.5);
  }
  private shape(a: Arm, m: Mark, grip: Shape, size?: number) { m.shape = grip; m.R = size !== undefined ? size / 2 : grip === 'wrap' ? 0.0125 : grip === 'rest' ? 0.016 : grip === 'pinch' ? 0.001 : 0; if (!a.paw) return; a.paw.form(grip, m.R, m.g); a.paw.touch(grip, m.g, m.R, m.touch); }
  drag(hand: Side, to: Vector3, seconds: number): Promise<void> { const a = this.of(hand); if (a.goal !== 4) return this.reach(hand, to, 'wrap', { seconds }); const m = a.spot, ready = m.ready; m.p.copy(to).add(a.aside); if (m.on) m.on.worldToLocal(m.p); m.ready = ready; return this.begin(a, 4, seconds, 'shift'); }
  grip(hand: Side, g: Grip, seconds = 0.22): Promise<void> { const a = this.of(hand); if (a.goal === 4) this.shape(a, a.spot, g); else if (a.goal === 1) this.shape(a, a.rest, g); else a.paw?.form(g, 0.012, a.to); return this.begin(a, a.goal, seconds, 'shift'); }
  hold(hand: Side, thing: Object3D | null, opt: { grip?: Grip; near?: boolean; tilt?: [number, number, number] } = {}) {
    const a = this.of(hand), b = this.arms[1 - a.s], old = a.carry; if (old && old.thing !== thing && old.thing.parent === old.node) old.node.remove(old.thing); if (old) { old.node.removeFromParent(); a.carry = null; }
    if (thing) { const c = a.carry = new Carry(thing, a.s, opt.near ?? false, opt.tilt ?? [0, 0, 0], opt.grip); if (a.paw) c.fit([this.arms[0].paw, this.arms[1].paw]); this.root.add(c.node); if (a.goal !== 4) this.begin(a, 2, 0.6); if (c.takes[b.s] && b.goal !== 4 && !b.carry) this.begin(b, 3, 0.68); else if (!c.takes[b.s] && b.goal === 3) this.begin(b, this.home(b), 0.5); }
    else { if (a.goal === 2) this.begin(a, this.home(a), 0.5); if (b.goal === 3) this.begin(b, this.home(b), 0.5); }
  }
  leave(hand?: Side, seconds = 0.5): Promise<void> { const go = (a: Arm) => { const h = this.home(a); return a.goal === h ? Promise.resolve() : this.begin(a, h, seconds); }; return hand ? go(this.of(hand)) : Promise.all(this.arms.map(go)).then(() => {}); }
  rest(at: { L?: Vector3; R?: Vector3 } | null, grip: Grip = 'rest', opt: { size?: number } & Riding = {}) {
    for (const a of this.arms) { const p = at?.[a.s ? 'R' : 'L']; a.resting = !!p; if (p) { a.rest.put(p, opt.on ?? null); a.rest.normal = null; this.shape(a, a.rest, grip, opt.size); if (a.goal < 2) this.begin(a, 1, 0.6); } else if (a.goal === 1) this.begin(a, 0, 0.5); }
  }
  /** What a hand goes back to when it has nothing else to do. */
  private home(a: Arm): Goal { return a.carry ? 2 : this.arms[1 - a.s].carry?.takes[a.s] ? 3 : a.resting ? 1 : 0; }

  // ---- setting out
  private begin(a: Arm, goal: Goal, seconds: number, style?: Arm['style']): Promise<void> {
    a.done?.(); a.done = null; if (!a.made) return Promise.resolve(); const hidden = a.goal === 0 && a.t >= a.T; if (hidden) a.stale = true; a.style = style ?? (goal === 0 ? 'leave' : 'arrive'); a.goal = goal; a.t = 0; a.T = Math.max(0.05, seconds); a.mesh.visible = true;
    if (!a.stale) { this.into(a.p, a.q, a.fp, a.fq); a.fg.set(a.g); qback(this.cam, 0, a.v[0], a.v[1], a.v[2], a.fv, 0); } else a.fv.fill(0);
    const t = this.wanted(a); if (t) a.to.set(t); else a.paw.form('loose', 0, a.to); a.paw.form('open', 0, a.via); const sh: Shape = goal === 4 ? a.spot.shape : goal === 1 ? a.rest.shape : goal === 0 ? 'loose' : 'wrap', w = a.style === 'leave' ? 0.35 : sh === 'fist' || sh === 'point' || sh === 'press' ? 0.9 : sh === 'pinch' || sh === 'pen' ? 0.45 : sh === 'open' || sh === 'palm' || sh === 'tray' || sh === 'cradle' ? 0.6 : 0.24, base = a.style === 'leave' ? a.fg : a.to; for (let i = 0; i < DIG; i++) a.via[i] = mix(a.via[i], base[i], w);
    return new Promise(done => { a.done = done; });
  }
  private wanted(a: Arm): Float64Array | null { return a.goal === 4 ? a.spot.g : a.goal === 1 ? a.rest.g : a.goal === 2 ? a.carry?.takes[a.s]?.g ?? null : a.goal === 3 ? this.arms[1 - a.s].carry?.takes[a.s]?.g ?? null : null; }
  /** World to the space of the eyes. */
  private into(p: Arr, q: Arr, op: Arr, oq: Arr) { qback(this.cam, 0, p[0] - this.eye.x, p[1] - this.eye.y, p[2] - this.eye.z, op, 0); const c = this.cam; A[0] = -c[0]; A[1] = -c[1]; A[2] = -c[2]; A[3] = c[3]; qmul(A, 4, A, 0, q, 0); for (let i = 0; i < 4; i++) oq[i] = A[4 + i]; }

  private guard = 0;
  update(dt: number, walkingWithFare = false) {
    if (!(dt >= 0)) dt = 0; dt = Math.min(dt, 0.25); this.time += dt; this.look();
    this.guard = clamp(this.guard + dt * (walkingWithFare ? 1.35 : -1.35), 0, 1);
    // When the head turns quickly what is in the hands comes round a little after.
    const yaw = Math.atan2(-this.ahead.x, -this.ahead.z), pitch = Math.asin(clamp(this.ahead.y, -1, 1)), L = this.lag; let dy = yaw - this.was[0]; dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2; const dp = pitch - this.was[1]; this.was[0] = yaw; this.was[1] = pitch; if (Math.abs(dy) > 0.6 || Math.abs(dp) > 0.6) L.fill(0); else { L[0] = clamp(L[0] - dy, -0.16, 0.16); L[1] = clamp(L[1] - dp, -0.12, 0.12); } const e = Math.exp(-dt * 11); L[0] *= e; L[1] *= e;
    for (const a of this.arms) { if (!a.made) continue; a.t += dt; if (a.goal === 4) a.spot.drift(this.eye, (a.made.upper + a.made.fore) * 1.5 + 0.25, dt); if (a.goal === 1) a.rest.drift(this.eye, (a.made.upper + a.made.fore) * 1.5 + 0.25, dt); if (dt > 0 && !a.stale) for (let i = 0; i < 3; i++) { a.v[i] = clamp((a.p[i] - a.last[i]) / dt, -3, 3); a.last[i] = a.p[i]; } if (a.t >= a.T && a.done) { const d = a.done; a.done = null; d(); } if (a.goal === 0 && a.t >= a.T + 0.05 && this.known) a.mesh.visible = false; }
  }

  // ---- where the eyes are
  private look() {
    const c = this.camera; if (!c) return; this.known = true; c.updateWorldMatrix(true, false); const e = c.matrixWorld.elements; this.eye.set(e[12], e[13], e[14]); this.right.set(e[0], e[1], e[2]).normalize(); this.up.set(e[4], e[5], e[6]).normalize(); this.ahead.set(-e[8], -e[9], -e[10]).normalize(); qxy(this.cam, 0, this.right.x, this.right.y, this.right.z, this.up.x, this.up.y, this.up.z);
    // Level ahead: when looking straight down, the top of the head says which way that is.
    const s = this.ahead.y > 0 ? -1 : 1, u = Math.abs(this.ahead.y); this.flat.set(this.ahead.x + this.up.x * s * u * u, 0, this.ahead.z + this.up.z * s * u * u); if (this.flat.lengthSq() < 1e-6) this.flat.set(0, 0, -1); this.flat.normalize(); this.side.set(-this.flat.z, 0, this.flat.x); const fov = (c as PerspectiveCamera).fov; this.tall = Math.tan((fov ?? 58) * Math.PI / 360) / ((c as PerspectiveCamera).zoom || 1);
  }
  /** Out of sight, below the picture, in the space of the eyes. */
  private away(a: Arm, p: Arr, q: Arr) { const o = a.s ? 1 : -1, k = a.made.size; p[0] = o * (0.13 + 0.07 * k); p[1] = -this.tall * 0.30 - 0.22 * k - 0.04; p[2] = -0.26; lay(q, 0, -o * 0.28, 0.62, -0.73, o * 0.7, 0.5, 0.3); }

  // ---- laying it all out, just before it is drawn
  private TP = new Float64Array(3); private TQ = new Float64Array(4); private OUT = new Float64Array(3); private OQ = new Float64Array(4); private OP = new Float64Array(3); private c0 = new Float64Array(3); private c1 = new Float64Array(3); private c2 = new Float64Array(3);
  tie() {
    this.look(); const [l, r] = this.arms; if (!l.made) return; if (!this.known) { for (const a of this.arms) if (a.mesh.visible) { a.joints.boneMatrices!.fill(0); a.joints.fresh = true; } return; }
    const first = r.goal === 3 ? l : r; for (let i = 0; i < 2; i++) { const a = i ? first === r ? l : r : first; if (!a.mesh.visible) { if (a.carry) a.carry.node.visible = false; continue; } this.pose(a); if (a.carry) this.bring(a); this.limb(a); }
  }
  /** Where a thing being carried should be: at reading distance, or low and to one side. */
  private seat(c: Carry) {
    const o = c.s ? 1 : -1, { OP, OQ } = this, pitch = Math.asin(clamp(this.ahead.y, -1, 1)), half = Math.atan(this.tall), t = this.time, two = !!c.takes[1 - c.s], sway = 0.0022 * Math.sin(t * 1.21);
    // The token is still an offer after the hand drops. Let it fall into
    // the lower part of the view, inside the choices on a narrow screen.
    const coin = c.sort === 'coin' && c.G.long < .05, aspect = (this.camera as PerspectiveCamera | null)?.aspect ?? 1;
    // Leave the far palm clear of our fingertips in portrait.
    const narrow = clamp((1 - aspect) * 2, 0, 1);
    const dip = coin ? Math.atan(this.tall * (c.near ? .59 + .065 * narrow : .72)) : 0;
    // Off the pier the hand hangs by the hip. Looking down reveals
    // it again, with the fare still resting on the same patch of palm.
    const low = coin ? glide(0, 1, this.guard) : 0;
    const elev = (coin ? mix(clamp(pitch - dip, -1.35, .45), -1.15, low) : c.near ? pitch * (pitch > 0 ? .55 : .86) - half * .46 : pitch * (pitch > 0 ? .1 : .35) - .62) + this.lag[1] * .5;
    const turn = -this.lag[0] * .6 - (c.near && !two && !coin ? o * .06 : 0), arm = this.arms[c.s].made;
    // These distances start at the eyes. As the wrist drops it comes
    // closer to the shoulder, leaving more of the reach available.
    const reach = (arm.upper + arm.fore) * (two ? 1.02 : .88) + .13 * low;
    const far = Math.min(coin ? mix(c.near ? .36 : .405, .59, low) : c.near ? c.far : .47, reach);
    const f = this.flat, s = this.side, ct = Math.cos(turn), st = Math.sin(turn), fx = f.x * ct - s.x * st, fz = f.z * ct - s.z * st, ce = Math.cos(elev), se = Math.sin(elev), dx = fx * ce, dy = se, dz = fz * ce;
    const off = coin ? o * mix(Math.min(.125, far * Math.cos(dip) * this.tall * aspect * (c.near ? .20 + .20 * narrow : .30 + .10 * narrow)), .175, low) : c.near ? 0 : o * clamp(.13 + c.G.x * .12, .13, .19);
    // Facing the eyes when it is there to be read; otherwise upright.
    const q = this.TQ; if (c.near || coin) { const rx = -fz, rz = fx; cross(A, 0, -dx, -dy, -dz, rx, 0, rz); qxy(q, 0, rx, 0, rz, A[0], A[1], A[2]); } else qxy(q, 0, -fz, 0, fx, 0, 1, 0); const lean = c.near && c.sort === 'coin' ? 0.16 : 0; qaxis(A, 0, 1, 0, 0, -(c.tilt[0] + lean) + 0.010 * Math.sin(t * 0.83)); qmul(A, 4, q, 0, A, 0); qaxis(A, 0, 0, 1, 0, c.tilt[1]); qmul(A, 8, A, 4, A, 0); qaxis(A, 0, 0, 0, 1, c.tilt[2] + 0.012 * Math.sin(t * 0.61)); qmul(A, 4, A, 8, A, 0); qmul(OQ, 0, A, 4, c.stand, 0);
    const m = c.near || coin ? c.mid : ID; qput(OQ, 0, m[0], m[1], m[2], A, 0); OP[0] = this.eye.x + dx * far - A[0] + s.x * off; OP[1] = this.eye.y + dy * far - A[1] + sway; OP[2] = this.eye.z + dz * far - A[2] + s.z * off;
  }
  /** The thing goes with the hand that has it. */
  private bring(a: Arm) {
    const c = a.carry!, t = c.takes[a.s]; if (!t) return; const { OP, OQ } = this; A[40] = -t.q[0]; A[41] = -t.q[1]; A[42] = -t.q[2]; A[43] = t.q[3]; qmul(OQ, 0, a.q, 0, A, 40); qput(OQ, 0, t.p[0], t.p[1], t.p[2], A, 44); for (let i = 0; i < 3; i++) OP[i] = a.p[i] - A[44 + i]; const n = c.node; n.visible = a.goal !== 0; Q0.set(OQ[0], OQ[1], OQ[2], OQ[3]); n.matrix.compose(V.set(OP[0], OP[1], OP[2]), Q0, W.set(1, 1, 1)); const par = this.root.parent; if (par) { par.updateWorldMatrix(true, false); n.matrix.premultiply(M0.copy(par.matrixWorld).multiply(this.root.matrix).invert()); }
  }
  /** The hand itself: somewhere along the curve between where it set out and where it is wanted. */
  private pose(a: Arm) {
    const { TP, TQ, OUT } = this, o = a.s ? 1 : -1, c = a.goal === 2 ? a.carry : a.goal === 3 ? this.arms[1 - a.s].carry : null, take = c?.takes[a.s]; OUT[0] = 0; OUT[1] = -1; OUT[2] = 0; let world = false;
    if (a.stale) { this.away(a, a.fp, a.fq); a.paw.form('loose', 0, a.fg); a.stale = false; qput(this.cam, 0, a.fp[0], a.fp[1], a.fp[2], a.last, 0); a.last[0] += this.eye.x; a.last[1] += this.eye.y; a.last[2] += this.eye.z; a.v.fill(0); }
    if (a.goal === 4 || a.goal === 1) { const m = a.goal === 4 ? a.spot : a.rest; m.settle(a.s ? -1 : 1, this.eye, this.right, this.ahead); m.world(V); const x = V.x, y = V.y, z = V.z; m.turn(TQ, OUT); qput(TQ, 0, m.touch[0], m.touch[1], m.touch[2], A, 0); TP[0] = x - A[0]; TP[1] = y - A[1]; TP[2] = z - A[2]; world = true; }
    else if (take) { if (a.goal === 2) this.seat(c!); else this.bring(this.arms[1 - a.s]); qput(this.OQ, 0, take.p[0], take.p[1], take.p[2], TP, 0); for (let i = 0; i < 3; i++) TP[i] += this.OP[i]; qmul(TQ, 0, this.OQ, 0, take.q, 0); }
    else { this.away(a, A, TQ); qput(this.cam, 0, A[0], A[1], A[2], TP, 0); TP[0] += this.eye.x; TP[1] += this.eye.y; TP[2] += this.eye.z; qmul(A, 4, this.cam, 0, TQ, 0); for (let i = 0; i < 4; i++) TQ[i] = A[4 + i]; }
    const x = a.t / a.T, u = glide(0, 1, Math.pow(Math.min(1, x), a.style === 'leave' ? 1.05 : 0.9)), uq = a.style === 'leave' ? glide(0.12, 1, x) : glide(0, 0.88, x), v = 1 - u; qput(this.cam, 0, a.fp[0], a.fp[1], a.fp[2], A, 0); const p0x = A[0] + this.eye.x, p0y = A[1] + this.eye.y, p0z = A[2] + this.eye.z; qmul(A, 4, this.cam, 0, a.fq, 0);
    if (x >= 1) { for (let i = 0; i < 3; i++) a.p[i] = TP[i]; for (let i = 0; i < 4; i++) a.q[i] = TQ[i]; }
    else {
      // First up into the picture, then in along the way out: never straight through the thing itself.
      const dist = Math.hypot(TP[0] - p0x, TP[1] - p0y, TP[2] - p0z), k = a.style === 'shift' ? 0 : Math.min(1, dist / 0.35), up = 0.13 * k, near = 0.10 * k, U = this.up, S = this.right, { c0, c1 } = this; c0.fill(0); c1.fill(0); if (a.style === 'leave') { for (let i = 0; i < 3; i++) c0[i] = this.lead(a, i) * 0.11 * k; c1[0] = U.x * up * 1.3; c1[1] = U.y * up * 1.3; c1[2] = U.z * up * 1.3; } else { c0[0] = U.x * up + S.x * o * 0.05 * k; c0[1] = U.y * up + S.y * o * 0.05 * k; c0[2] = U.z * up + S.z * o * 0.05 * k; if (world) for (let i = 0; i < 3; i++) c1[i] = OUT[i] * near; else { c1[1] = -0.04 * k; } }
      const b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u, w = a.t * Math.exp(-a.t * 11), P0 = this.c2; P0[0] = p0x; P0[1] = p0y; P0[2] = p0z; qput(this.cam, 0, a.fv[0] * w, a.fv[1] * w, a.fv[2] * w, A, 12); const e = a.t > 0.6 ? 0 : 1 - x; for (let i = 0; i < 3; i++) a.p[i] = b0 * P0[i] + b1 * (P0[i] + c0[i]) + b2 * (TP[i] + c1[i]) + b3 * TP[i] + A[12 + i] * e; qmix(a.q, 0, A, 4, TQ, 0, uq);
    }
    // ---- fingers: open on the way, close at the end, the thumb last.
    for (let f = 0; f < 5; f++) { const i0 = f * 4, n = f < 4 ? 4 : 5, d = f < 4 ? f * 0.022 : 0.10; let k1: number, k2: number; if (a.style === 'shift') { k1 = 1; k2 = glide(0, 1, x - d * 0.4); for (let i = i0; i < i0 + n; i++) a.g[i] = mix(a.fg[i], a.to[i], k2); continue; } if (a.style === 'leave') { k1 = ramp(0, 0.34, x - d * 0.6); k2 = ramp(0.3, 0.95, x - d); } else { k1 = ramp(0, 0.5, x - d * 0.5); k2 = glide(0.56, 0.98, x - d); } for (let i = i0; i < i0 + n; i++) a.g[i] = mix(mix(a.fg[i], a.via[i], k1), a.to[i], k2); }
    if (this.guard && c?.sort === 'coin' && c.G.long < .05) {
      // Curl the little finger first, leaving the thumb free.
      for (let i = 0; i < 4; i++) {
        const k = glide(.06 * (3 - i), .90 + .03 * (3 - i), this.guard);
        a.g[4 * i] += k * .40;
        a.g[4 * i + 1] += k * .64;
        a.g[4 * i + 2] += k * .25;
      }
    }
    const since = a.t - a.T * 1.04; if (a.goal === 4 && since > 0 && since < 0.7) { const z = 0.05 * Math.exp(-since * 7) * Math.sin(since * 15); for (let f = 0; f < 4; f++) { a.g[f * 4] += z; a.g[f * 4 + 1] += z; } } const t = this.time; for (let f = 0; f < 5; f++) a.g[f * 4] += 0.010 * Math.sin(t * (0.7 + f * 0.13) + f * 2 + a.s);
    if (this.shaken > 0) { const z = this.shaken * (0.6 + 0.4 * Math.sin(t * 1.7)), y = Math.sin(t * 54 + a.s) * 0.0011 + Math.sin(t * 61) * 0.0007; a.p[1] += y * z; a.p[0] += Math.sin(t * 57 + 1) * 0.0007 * z; for (let f = 0; f < 4; f++) a.g[f * 4] += Math.sin(t * 58 + f) * 0.018 * z; }
  }
  /** The way out of whatever the hand had hold of when it set off home, in the world. */
  private lead(a: Arm, i: number): number { qput(a.q, 0, 0, 0.25, 0.97, A, 33); return A[33 + i]; }

  /** Backwards up the arm: elbow, shoulder, and the turn of the forearm shared out along its length. */
  private limb(a: Arm) {
    const { P, Q, made: m, hq, hp } = a, { eye, side, flat } = this, o = a.s ? 1 : -1, sh = m.shoulder; a.paw.pose(a.g, hq, hp); { const B = this.mine.uBend.value, g = a.g; for (let f = 0; f < 4; f++) B[a.s * 5 + f + 1].set(clamp(g[f * 4] / 1.45, 0, 1), clamp(g[f * 4 + 1] / 1.6, 0, 1), clamp(g[f * 4 + 2] / 1.05, 0, 1), 0); B[a.s * 5].set(clamp(g[18] / 0.7, 0, 1), clamp(g[19] / 0.9, 0, 1), clamp(g[20] / 1.2, 0, 1), 0); } let sx = side.x * sh[0] - flat.x * sh[2], sy = sh[1], sz = side.z * sh[0] - flat.z * sh[2]; const wx = a.p[0] - eye.x, wy = a.p[1] - eye.y, wz = a.p[2] - eye.z, L = (m.upper + m.fore) * 0.992;
    let dx = wx - sx, dy = wy - sy, dz = wz - sz, d = Math.hypot(dx, dy, dz) || 1e-6; const far = d > L, hx = sx, hy = sy, hz = sz; if (far) { const k = 1 - L / d; sx += dx * k; sy += dy * k; sz += dz * k; dx -= dx * k; dy -= dy * k; dz -= dz * k; d = L; } dx /= d; dy /= d; dz /= d; const least = Math.abs(m.upper - m.fore) + 0.06; if (d < least) { sx = wx - dx * least; sy = wy - dy * least; sz = wz - dz * least; d = least; }
    // The elbow hangs down and out, and goes round to where the hand would like it.
    qput(a.q, 0, 0, 0, 1, A, 0); let px = side.x * o * 0.5 - flat.x * 0.3 + A[0] * 1.15, py = -0.8 + A[1] * 1.15, pz = side.z * o * 0.5 - flat.z * 0.3 + A[2] * 1.15; let k = px * dx + py * dy + pz * dz; px -= k * dx; py -= k * dy; pz -= k * dz; k = Math.hypot(px, py, pz); if (k < 1e-4) { px = 0; py = -1; pz = 0; k = 1; } px /= k; py /= k; pz /= k;
    const f = (m.upper * m.upper + d * d - m.fore * m.fore) / (2 * d), g = Math.sqrt(Math.max(0, m.upper * m.upper - f * f)), ex = sx + dx * f + px * g, ey = sy + dy * f + py * g, ez = sz + dz * f + pz * g; let ax = ex - wx, ay = ey - wy, az = ez - wz, l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; let bx = sx - ex, by = sy - ey, bz = sz - ez; l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
    cross(A, 3, px, py, pz, -dx, -dy, -dz); unit(A, 3); const nx = A[3], ny = A[4], nz = A[5];
    // The far end of the forearm goes round with the hand; the near end belongs to the elbow.
    swing(A[0], A[1], A[2], ax, ay, az, A, 8); qmul(Q, OWN.f3 * 4, A, 8, a.q, 0); qput(Q, OWN.f3 * 4, m.s, 0, 0, A, 12); cross(A, 16, nx, ny, nz, ax, ay, az); cross(A, 20, A[12], A[13], A[14], A[16], A[17], A[18]); const psi = Math.atan2(A[20] * ax + A[21] * ay + A[22] * az, A[12] * A[16] + A[13] * A[17] + A[14] * A[18]);
    for (let i = 0; i < 3; i++) { qaxis(A, 24, ax, ay, az, psi * 0.9 * (3 - i) / 3); qmul(Q, (OWN.f0 + i) * 4, A, 24, Q, OWN.f3 * 4); } qmix(Q, OWN.wr * 4, Q, OWN.f3 * 4, a.q, 0, 0.5); for (let i = 0; i < 4; i++) Q[OWN.hand * 4 + i] = a.q[i];
    cross(A, 16, nx, ny, nz, bx, by, bz); unit(A, 16); { const cx = m.s * A[16], cy = m.s * A[17], cz = m.s * A[18]; qxy(Q, OWN.up * 4, cx, cy, cz, by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx); } qmix(Q, OWN.elb * 4, Q, OWN.up * 4, Q, OWN.f0 * 4, 0.5);
    for (const b of [OWN.up, OWN.elb, OWN.f0]) { P[b * 3] = ex; P[b * 3 + 1] = ey; P[b * 3 + 2] = ez; } const J = m.joints, W3 = OWN.hand * 3; for (const b of [OWN.f1, OWN.f2, OWN.f3]) { P[b * 3] = ex; P[b * 3 + 1] = ey; P[b * 3 + 2] = ez; } for (const b of [OWN.wr, OWN.hand]) { P[b * 3] = wx; P[b * 3 + 1] = wy; P[b * 3 + 2] = wz; } void W3;
    for (let b: number = OWN.t1; b < OWN_BACK; b++) { qmul(Q, b * 4, a.q, 0, hq, b * 4); qput(a.q, 0, hp[b * 3], hp[b * 3 + 1], hp[b * 3 + 2], P, b * 3); P[b * 3] += wx; P[b * 3 + 1] += wy; P[b * 3 + 2] += wz; }
    P[OWN_BACK * 3] = far ? hx : sx; P[OWN_BACK * 3 + 1] = far ? hy : sy; P[OWN_BACK * 3 + 2] = far ? hz : sz; for (let i = 0; i < 4; i++) Q[OWN_BACK * 4 + i] = Q[OWN.up * 4 + i];
    const M = a.joints.boneMatrices!; for (let b = 0; b < OWN_BONES; b++) { const i = b * 3, j = b * 4, n = b * 16, x = Q[j], y = Q[j + 1], z = Q[j + 2], w = Q[j + 3], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, yy = y * y2, zz = z * z2, xy = x * y2, xz = x * z2, yz = y * z2, wx2 = w * x2, wy2 = w * y2, wz2 = w * z2, e0 = 1 - yy - zz, e1 = xy + wz2, e2 = xz - wy2, e4 = xy - wz2, e5 = 1 - xx - zz, e6 = yz + wx2, e8 = xz + wy2, e9 = yz - wx2, e10 = 1 - xx - yy, jx = J[i], jy = J[i + 1], jz = J[i + 2]; M[n] = e0; M[n + 1] = e1; M[n + 2] = e2; M[n + 3] = 0; M[n + 4] = e4; M[n + 5] = e5; M[n + 6] = e6; M[n + 7] = 0; M[n + 8] = e8; M[n + 9] = e9; M[n + 10] = e10; M[n + 11] = 0; M[n + 12] = P[i] - e0 * jx - e4 * jy - e8 * jz; M[n + 13] = P[i + 1] - e1 * jx - e5 * jy - e9 * jz; M[n + 14] = P[i + 2] - e2 * jx - e6 * jy - e10 * jz; M[n + 15] = 1; }
    a.joints.fresh = true; a.mesh.matrixWorld.makeTranslation(eye.x, eye.y, eye.z);
  }
  /** Where a part of a hand has really got to, in the world. For tests. */
  spotOf(hand: Side, out = new Vector3()): Vector3 { this.tie(); const a = this.of(hand), m = a.goal === 4 ? a.spot : a.rest; a.paw.touch(m.shape, a.g, m.R, A); qput(a.q, 0, A[0], A[1], A[2], A, 4); return out.set(a.p[0] + A[4], a.p[1] + A[5], a.p[2] + A[6]); }
  /** For tests: a hand's bones and mesh. */
  arm(hand: Side) { return this.of(hand); }
  dispose() { this.over = true; for (const a of this.arms) { a.mesh.geometry.dispose(); a.joints.dispose(); } for (const c of this.coats) c.dispose(); this.root.removeFromParent(); }
}
/** The shortest turn from one direction to another. */
function swing(ax: number, ay: number, az: number, bx: number, by: number, bz: number, o: Arr, i: number): void { const d = ax * bx + ay * by + az * bz; if (d < -0.9999) { const x = Math.abs(ax) < 0.9 ? 1 : 0, y = 1 - x; cross(o, i, ax, ay, az, x, y, 0); unit(o, i); o[i + 3] = 0; return; } cross(o, i, ax, ay, az, bx, by, bz); const w = 1 + d, l = Math.hypot(o[i], o[i + 1], o[i + 2], w); o[i] /= l; o[i + 1] /= l; o[i + 2] /= l; o[i + 3] = w / l; }

export function makeHands(): Hands { return new Hands(); }
