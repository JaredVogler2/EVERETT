// How a hand closes on a thing. It is looked at once, triangle by triangle, when
// it is picked up: first it is set down against the palm, then every finger comes
// in from where it would be if it were open, until its own skin touches. What
// comes out is six numbers and a place, kept for as long as the thing is held.
import { BufferGeometry, Mesh, Vector3, type Object3D } from 'three';
import { ARM, KNUCKLE, knuckleAt } from './bones.ts';
import type { Mitt } from './mitts.ts';
import type { Sculpted } from './model.ts';
import type { HeldKind } from './parts.ts';
import { curlOn, qaxis, qmul, qput, type Arr } from './rig.ts';

const RAD = Math.PI / 180, NEAR = .011, HALF = .132, N = Math.ceil(HALF * 2 / NEAR), LAST = .7;
/** From how open to how shut each way of holding goes: index knuckle and middle, the rest, thumb across and bent. Degrees. */
type Six = readonly [number, number, number, number, number, number];
export interface Way { seat: boolean; from: Six; to: Six }
const WAYS: Record<HeldKind, Way> = {
  tool: { seat: true, from: [4, 10, 4, 10, -4, 0], to: [90, 104, 92, 106, 56, 62] }, cup: { seat: true, from: [2, 8, 2, 8, -8, 0], to: [82, 94, 86, 98, 58, 52] },
  /* the thumb comes down on it from the front */ page: { seat: false, from: [-8, 0, -8, 0, 74, -16], to: [36, 34, 38, 36, 20, 16] }, small: { seat: false, from: [14, 22, 20, 28, 28, -16], to: [66, 74, 66, 78, 74, 16] }, pen: { seat: false, from: [20, 28, 24, 32, 30, -14], to: [66, 74, 66, 78, 74, 16] },
  hook: { seat: true, from: [14, 30, 14, 30, -6, 0], to: [72, 102, 74, 104, 30, 40] }, tray: { seat: true, from: [-18, -4, -18, -4, -14, -8], to: [34, 38, 36, 40, 30, 30] }, palm: { seat: true, from: [-18, -4, -18, -4, -14, -8], to: [40, 46, 42, 48, 32, 34] }, box: { seat: false, from: [-6, -2, -6, -2, -8, -4], to: [26, 30, 28, 32, 24, 22] },
};

/** The thing, cut up into a grid round the hand, so that only what is near is ever measured. */
class Shape {
  private t = new Float64Array(9 * 512); /** middle and reach of each */ private b = new Float64Array(4 * 512); n = 0; private head = new Int32Array(N * N * N).fill(-1); private next = new Int32Array(4096); private what = new Int32Array(4096); private m = 0; private cx = 0; private cy = 0; private cz = 0;
  clear(x: number, y: number, z: number) { this.n = this.m = 0; this.head.fill(-1); this.cx = x - HALF; this.cy = y - HALF; this.cz = z - HALF; }
  add(a: Vector3, b: Vector3, c: Vector3): void {
    const { cx, cy, cz } = this, lo = (p: number, q: number, r: number, o: number) => Math.floor((Math.min(p, q, r) - o - NEAR) / NEAR), hi = (p: number, q: number, r: number, o: number) => Math.floor((Math.max(p, q, r) - o + NEAR) / NEAR), x0 = Math.max(0, lo(a.x, b.x, c.x, cx)), x1 = Math.min(N - 1, hi(a.x, b.x, c.x, cx)), y0 = Math.max(0, lo(a.y, b.y, c.y, cy)), y1 = Math.min(N - 1, hi(a.y, b.y, c.y, cy)), z0 = Math.max(0, lo(a.z, b.z, c.z, cz)), z1 = Math.min(N - 1, hi(a.z, b.z, c.z, cz)); if (x0 > x1 || y0 > y1 || z0 > z1) return;
    if ((this.n + 1) * 9 > this.t.length) { const o = this.t; this.t = new Float64Array(o.length * 2); this.t.set(o); const b = this.b; this.b = new Float64Array(b.length * 2); this.b.set(b); } this.t.set([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], this.n * 9); const mx = (a.x + b.x + c.x) / 3, my = (a.y + b.y + c.y) / 3, mz = (a.z + b.z + c.z) / 3; this.b.set([mx, my, mz, Math.sqrt(Math.max((a.x - mx) ** 2 + (a.y - my) ** 2 + (a.z - mz) ** 2, (b.x - mx) ** 2 + (b.y - my) ** 2 + (b.z - mz) ** 2, (c.x - mx) ** 2 + (c.y - my) ** 2 + (c.z - mz) ** 2))], this.n * 4);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (this.m === this.next.length) { for (const k of ['next', 'what'] as const) { const o = this[k]; this[k] = new Int32Array(o.length * 2); this[k].set(o); } } const i = (z * N + y) * N + x; this.next[this.m] = this.head[i]; this.what[this.m] = this.n; this.head[i] = this.m++; } this.n++;
  }
  /** How far it is from here to the thing, as far as anybody cares. */
  from(x: number, y: number, z: number, best = NEAR): number {
    const i = Math.floor((x - this.cx) / NEAR), j = Math.floor((y - this.cy) / NEAR), k = Math.floor((z - this.cz) / NEAR); if (i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N) return best; let l = best; for (let e = this.head[(k * N + j) * N + i]; e >= 0; e = this.next[e]) { const w = this.what[e], o = w * 4, dx = x - this.b[o], dy = y - this.b[o + 1], dz = z - this.b[o + 2], r = l + this.b[o + 3]; if (dx * dx + dy * dy + dz * dz >= r * r) continue; const d = far2(this.t, w * 9, x, y, z); if (d < l * l) l = Math.sqrt(d); } return l;
  }
}
/** From a point to a triangle, squared. */
function far2(t: Arr, o: number, px: number, py: number, pz: number): number {
  const ax = t[o], ay = t[o + 1], az = t[o + 2], ux = t[o + 3] - ax, uy = t[o + 4] - ay, uz = t[o + 5] - az, vx = t[o + 6] - ax, vy = t[o + 7] - ay, vz = t[o + 8] - az, x = px - ax, y = py - ay, z = pz - az, d1 = ux * x + uy * y + uz * z, d2 = vx * x + vy * y + vz * z; let s = 0, w = 0;
  if (d1 <= 0 && d2 <= 0) { s = w = 0; } else {
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, d3 = d1 - uu, d4 = d2 - uv, d5 = d1 - uv, d6 = d2 - vv;
    if (d3 >= 0 && d4 <= d3) s = 1; else if (d6 >= 0 && d5 <= d6) w = 1; else { const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4; if (vc <= 0 && d1 >= 0 && d3 <= 0) s = d1 / (d1 - d3 || 1); else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6 || 1); else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1); s = 1 - w; } else { const q = 1 / (va + vb + vc || 1); s = vb * q; w = vc * q; } }
  }
  const dx = x - s * ux - w * vx, dy = y - s * uy - w * vy, dz = z - s * uz - w * vz; return dx * dx + dy * dy + dz * dz;
}

interface Digit { /** its three bones */ b: readonly [number, number, number]; /** skin, metres from the joint of the bone it belongs to; and which of the three that is */ p: number[]; on: number[]; /** faces the thing */ pad: number[]; /** farthest from the first joint, and from the second */ r: [number, number] }
const SHAPE = new Shape(), O = new Float64Array(40), A = new Vector3(), B = new Vector3(), C = new Vector3();

/** The skin of one hand, as far as it can touch anything. */
export class Pads {
  private digits: Digit[]; private palm: number[] = []; private m: Mitt; private J: Arr; private w: number;
  constructor(made: Sculpted, m: Mitt, J: Arr) {
    const a = m.at, k = knuckleAt(m.s < 0 ? 'R' : 'L'); this.m = m; this.J = J; this.w = a + ARM.hand; const D = (...b: [number, number, number]): Digit => ({ b, p: [], on: [], pad: [], r: [0, 0] }); this.digits = [D(a + ARM.th1, a + ARM.th2, k + KNUCKLE.th3), D(a + ARM.in1, a + ARM.in2, k + KNUCKLE.in3), D(k + KNUCKLE.mi1, k + KNUCKLE.mi2, k + KNUCKLE.mi3), D(k + KNUCKLE.ri1, k + KNUCKLE.ri2, k + KNUCKLE.ri3), D(k + KNUCKLE.li1, k + KNUCKLE.li2, k + KNUCKLE.li3)];
    const who = new Map<number, [Digit, number]>(); for (const d of this.digits) d.b.forEach((x, i) => who.set(x, [d, i])); who.set(a + ARM.fi1, [this.digits[2], 0]); who.set(a + ARM.fi2, [this.digits[2], 1]);
    const { position: P, normal: V, skinIndex: I, skinWeight: W, index, runs } = made.lump, [from, count] = runs[0][1] ? runs[0] : runs[3], seen = new Set<number>(), t = this.digits[0], q = (b: number, i: number) => J[b * 3 + i], nail = m.nail; for (let e = from; e < from + count; e++) {
      const v = index[e]; if (seen.has(v)) continue; seen.add(v); let top = -1, w = 0; for (let j = 0; j < 4; j++) if (W[v * 4 + j] > w) { w = W[v * 4 + j]; top = I[v * 4 + j]; } const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = V[v * 4] / 127, ny = V[v * 4 + 1] / 127, nz = V[v * 4 + 2] / 127, front = -(nx * m.n[0] + ny * m.n[1] + nz * m.n[2]);
      if (top === this.w) { if (front > .3) this.palm.push(x - q(top, 0), y - q(top, 1), z - q(top, 2)); continue; } const g = who.get(top); if (!g) continue; const [d, i] = g; d.p.push(x - q(d.b[i], 0), y - q(d.b[i], 1), z - q(d.b[i], 2)); d.on.push(i); d.pad.push(d === t ? (nx * nail[0] + ny * nail[1] + nz * nail[2] < .25 ? 1 : 0) : front > -.1 ? 1 : 0); d.r[0] = Math.max(d.r[0], Math.hypot(x - q(d.b[0], 0), y - q(d.b[0], 1), z - q(d.b[0], 2))); if (i) d.r[1] = Math.max(d.r[1], Math.hypot(x - q(d.b[1], 0), y - q(d.b[1], 1), z - q(d.b[1], 2)));
    }
  }
  get known() { return this.palm.length > 30 && this.digits.every(d => d.p.length > 30); }
  /** Where its three joints and their turns are, for a bend of f1 and f2. */
  private bend(d: Digit, f1: number, f2: number): void {
    const { J, m, w } = this, thumb = d === this.digits[0], [a, b, c] = d.b; if (thumb) { qaxis(O, 0, m.a[0] * m.s, m.a[1] * m.s, m.a[2] * m.s, f1); qaxis(O, 4, m.th[0], m.th[1], m.th[2], f2 * .4); qmul(O, 8, O, 0, O, 4); qaxis(O, 0, m.th[0], m.th[1], m.th[2], f2); qaxis(O, 4, m.th[0], m.th[1], m.th[2], f2 * LAST); } else { const f = m.flex; qaxis(O, 8, f[0], f[1], f[2], f1); qaxis(O, 0, f[0], f[1], f[2], f2); qaxis(O, 4, f[0], f[1], f[2], curlOn(f2)); }
    qmul(O, 12, O, 8, O, 0); qmul(O, 16, O, 12, O, 4); for (let i = 0; i < 3; i++) O[20 + i] = J[a * 3 + i] - J[w * 3 + i]; qput(O, 8, J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2], O, 23); for (let i = 0; i < 3; i++) O[23 + i] += O[20 + i]; qput(O, 12, J[c * 3] - J[b * 3], J[c * 3 + 1] - J[b * 3 + 1], J[c * 3 + 2] - J[b * 3 + 2], O, 26); for (let i = 0; i < 3; i++) O[26 + i] += O[23 + i];
  }
  /** Skin number i of a bent finger, from the wrist. */
  private spot(d: Digit, i: number, o: Arr): void { const s = d.on[i]; qput(O, 8 + s * 4, d.p[i * 3], d.p[i * 3 + 1], d.p[i * 3 + 2], o, 0); for (let k = 0; k < 3; k++) o[k] += O[20 + s * 3 + k]; }
  /** Come in from one bend towards another until something touches. Never goes further in one go than there is room for. */
  private come(ds: readonly Digit[], a1: number, a2: number, b1: number, b2: number, room?: (x: number, y: number, z: number) => number): { f1: number; f2: number; seg: number; stuck?: boolean } {
    let t = 0, seg = -1; const thumb = ds[0] === this.digits[0], fast = ds.reduce((m, d) => Math.max(m, thumb ? d.r[0] * (Math.abs(b1 - a1) + .4 * Math.abs(b2 - a2)) + d.r[1] * 1.7 * Math.abs(b2 - a2) : d.r[0] * Math.abs(b1 - a1) + d.r[1] * 1.66 * Math.abs(b2 - a2)), 1e-6);
    for (let n = 0; n < 60 && t < 1; n++) { let near = NEAR; const f1 = a1 + (b1 - a1) * t, f2 = a2 + (b2 - a2) * t; for (const d of ds) { this.bend(d, f1, f2); for (let i = 0; i < d.on.length; i++) { if (!d.pad[i]) continue; this.spot(d, i, S); let x = SHAPE.from(S[0], S[1], S[2], near); if (room) x = Math.min(x, room(S[0], S[1], S[2])); if (x < near) { near = x; seg = d.on[i]; } } } if (near < .0009) return { f1, f2, seg, stuck: !n }; t += Math.max(.0004, near - .0005) / fast; } return { f1: b1, f2: b2, seg: -1 };
  }
  /** Take hold of a thing. `q` and `o`: how it lies in the hand, and where (moved, if it was not against the palm). Six angles, or null if this hand cannot say. */
  hold(thing: Object3D, kind: HeldKind, q: Arr, o: Arr, usual: Arr, loose = false, way: Way = WAYS[kind]): Float64Array | null {
    if (!this.known) return null; const m = this.m; m.plan(82, 4, -22, S); const set = (dx: number, dy: number, dz: number) => { SHAPE.clear(S0[0], S0[1], S0[2]); thing.traverse(e => { if (!(e instanceof Mesh)) return; const g = e.geometry as BufferGeometry, p = g.getAttribute('position'), ix = g.index, n = ix ? ix.count : p.count; const at = (i: number, v: Vector3) => { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(e.matrixWorld); qput(q, 0, v.x, v.y, v.z, T, 0); v.set(T[0] + o[0] + dx, T[1] + o[1] + dy, T[2] + o[2] + dz); }; for (let i = 0; i + 2 < n; i += 3) { at(i, A); at(i + 1, B); at(i + 2, C); SHAPE.add(A, B, C); } }); }; S0.set([S[0], S[1], S[2]]);
    if (way.seat) { // hold it off, then bring it in until the palm feels it
      const [ball] = this.digits, soft = this.palm.slice(); this.bend(ball, way.from[4] * RAD, way.from[5] * RAD); for (let i = 0; i < ball.on.length; i++) if (!ball.on[i] && ball.pad[i]) { this.spot(ball, i, S); soft.push(S[0], S[1], S[2]); } /* the ball of the thumb is palm too */ let off = .045, felt = false; const go = (d: number) => set(-m.n[0] * d, -m.n[1] * d, -m.n[2] * d); go(0); const reach = (d: number) => { let near = NEAR; for (let i = 0; i < soft.length; i += 3) near = SHAPE.from(soft[i] + m.n[0] * d, soft[i + 1] + m.n[1] * d, soft[i + 2] + m.n[2] * d, near); return near; };
      for (let n = 0; n < 40 && off > -.03; n++) { const d = reach(off); if (d < .001) { felt = true; break; } off -= Math.max(.0004, d - .0006); } if (felt) for (let i = 0; i < 3; i++) o[i] -= m.n[i] * off; }
    set(0, 0, 0); if (!SHAPE.n) return null; const g = Float64Array.from(usual), f = way.from.map(x => x * RAD), t = way.to.map(x => x * RAD), [thumb, ...rest] = this.digits;
    for (const [ds, i] of [[[rest[0]], 0], [rest.slice(1), 2]] as const) { let r = this.come(ds, f[i], f[i + 1], t[i], t[i + 1]); if (r.seg < 0 || r.stuck && !way.seat) continue; /* cloth gives way */ if (r.seg === 0) { const more = this.come(ds, r.f1 - .02, r.f2, r.f1 - .02, t[i + 1] * 1.1); r = { f1: r.f1 - .02, f2: more.seg < 0 ? Math.max(r.f2, Math.min(usual[i + 1], t[i + 1])) : more.f2, seg: 0 }; } g[i] = r.f1; g[i + 1] = r.f2; }
    if (loose) return g; // the thumb stays outside the fingers
    const back: number[] = []; for (const [d, i] of [[rest[0], 0], [rest[1], 2]] as const) { this.bend(d, g[i], g[i + 1]); for (let e = 0; e < d.on.length; e++) { this.spot(d, e, S); back.push(S[0], S[1], S[2]); } } const clear = (x: number, y: number, z: number) => { let b = .02; for (let i = 0; i < back.length; i += 3) { const l = Math.hypot(back[i] - x, back[i + 1] - y, back[i + 2] - z); if (l < b) b = l; } return Math.max(0, b - .0042); };
    const r = this.come([thumb], f[4], f[5], t[4], t[5], clear); if (r.seg >= 0 && !(r.stuck && !way.seat)) { g[4] = r.f1; g[5] = r.f2; } return g;
  }
  /** The same thing, straight after: how much more (or less) each finger by itself has to bend at the root to touch it. Forefinger to little finger. */
  each(g: Arr, back = .5, on = .5): [number, number, number, number] { return this.digits.slice(1).map((d, n) => { const i = n ? 2 : 0, r = this.come([d], g[i] - back, g[i + 1], g[i] + on, g[i + 1]); return r.seg < 0 || r.stuck ? 0 : r.f1 - g[i]; }) as [number, number, number, number]; }
}
const S = new Float64Array(3), S0 = new Float64Array(3), T = new Float64Array(3);
