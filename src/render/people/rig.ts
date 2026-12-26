// The puppet inside the clothes: sixty joints, each a place and a turn in the
// space of the figure's own root, and the few sums that hold a limb together.
// Everything is written into arrays made once. No three.js.
import { ARM, B, BONES, KNUCKLE, LEG, SKINNED, armAt, knuckleAt, legAt } from './bones.ts';

export type Arr = Float64Array;
export const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before a, 1 after b, eased between. */
export const ramp = (a: number, b: number, x: number) => { if (a === b) return x < a ? 0 : 1; const t = (x - a) / (b - a); return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };
/** The way a hand really gets from one place to another: no jerk at either end. */
export const glide = (a: number, b: number, x: number) => { const t = (x - a) / (b - a); return t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (10 + t * (6 * t - 15)); };
/** 0, up to 1 in the middle, back to 0. */
export const hump = (a: number, b: number, x: number) => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : 16 * t * t * (1 - t) * (1 - t); };
export const wrapPi = (a: number) => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
/** A draw that belongs to a person and a number, the same every time. */
export const luck = (seed: number, n: number) => { let h = Math.imul(seed ^ Math.imul(n | 0, 0x9e3779b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
/** Critically damped pursuit, exact for any step. s[i] is where it is, s[i+1] how fast. */
export const chase = (s: Arr, i: number, to: number, w: number, dt: number) => { const d = s[i] - to, e = Math.exp(-w * dt), c = s[i + 1] + w * d; s[i] = to + (d + c * dt) * e; s[i + 1] = (s[i + 1] - w * c * dt) * e; return s[i]; };

// ---- turns, as x y z w in a row of four
export function qmul(o: Arr, i: number, a: Arr, p: number, b: Arr, q: number): void {
  const ax = a[p], ay = a[p + 1], az = a[p + 2], aw = a[p + 3], bx = b[q], by = b[q + 1], bz = b[q + 2], bw = b[q + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
export function qaxis(o: Arr, i: number, x: number, y: number, z: number, a: number): void { const s = Math.sin(a / 2); o[i] = x * s; o[i + 1] = y * s; o[i + 2] = z * s; o[i + 3] = Math.cos(a / 2); }
/** Turn left by yaw, then bow by pitch, then tip the left side up by roll. */
export function qturn(o: Arr, i: number, yaw: number, pitch: number, roll: number): void {
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2), cz = Math.cos(roll / 2), sz = Math.sin(roll / 2);
  const x = cy * sx, y = sy * cx, z = -sy * sx, w = cy * cx; o[i] = x * cz + y * sz; o[i + 1] = y * cz - x * sz; o[i + 2] = z * cz + w * sz; o[i + 3] = w * cz - z * sz;
}
/** Rotate a vector. */
export function qput(q: Arr, i: number, x: number, y: number, z: number, o: Arr, j: number): void {
  const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[j] = x + w * tx + b * tz - c * ty; o[j + 1] = y + w * ty + c * tx - a * tz; o[j + 2] = z + w * tz + a * ty - b * tx;
}
/** The other way round. */
export function qback(q: Arr, i: number, x: number, y: number, z: number, o: Arr, j: number): void {
  const a = -q[i], b = -q[i + 1], c = -q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[j] = x + w * tx + b * tz - c * ty; o[j + 1] = y + w * ty + c * tx - a * tz; o[j + 2] = z + w * tz + a * ty - b * tx;
}
export function qmix(o: Arr, i: number, a: Arr, p: number, b: Arr, q: number, t: number): void {
  const s = a[p] * b[q] + a[p + 1] * b[q + 1] + a[p + 2] * b[q + 2] + a[p + 3] * b[q + 3] < 0 ? -t : t, r = 1 - t;
  const x = a[p] * r + b[q] * s, y = a[p + 1] * r + b[q + 1] * s, z = a[p + 2] * r + b[q + 2] * s, w = a[p + 3] * r + b[q + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
  o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l;
}
/** The turn that carries the x and y axes onto two square directions. */
export function qxy(o: Arr, i: number, a: number, b: number, c: number, d: number, e: number, f: number): void {
  const x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, t = a + e + z; let s: number;
  if (t > 0) { s = 0.5 / Math.sqrt(t + 1); o[i + 3] = 0.25 / s; o[i] = (f - y) * s; o[i + 1] = (x - c) * s; o[i + 2] = (b - d) * s; }
  else if (a > e && a > z) { s = 2 * Math.sqrt(1 + a - e - z); o[i + 3] = (f - y) / s; o[i] = 0.25 * s; o[i + 1] = (d + b) / s; o[i + 2] = (x + c) / s; }
  else if (e > z) { s = 2 * Math.sqrt(1 + e - a - z); o[i + 3] = (x - c) / s; o[i] = (d + b) / s; o[i + 1] = 0.25 * s; o[i + 2] = (y + f) / s; }
  else { s = 2 * Math.sqrt(1 + z - a - e); o[i + 3] = (b - d) / s; o[i] = (x + c) / s; o[i + 1] = (y + f) / s; o[i + 2] = 0.25 * s; }
}

/** Two bones and a hinge. */
export interface Limb { /** half joint, upper bone, half joint, lower bone, end */ i: number; l1: number; l2: number; u: Arr; v: Arr }
const T = new Float64Array(12), STILL = Float64Array.of(0, 0, 0, 1);
/** How far the last joint of a finger bends when the one before it is bent this far: hardly at all in a pinch, nearly as much in a fist. */
export const curlOn = (f: number) => f <= 0 ? f * .5 : f * (.16 + .5 * ramp(.5, 1.75, f));

export class Rig {
  /** Rest place of every joint, metres. */
  readonly J: Arr; readonly P: Arr = new Float64Array(SKINNED * 3); readonly Q: Arr = new Float64Array(SKINNED * 4); readonly M: Float32Array;
  readonly arms: [Limb, Limb]; readonly legs: [Limb, Limb];
  /** Height of the hip joints at rest. */
  readonly hip: number;
  constructor(joints: ArrayLike<number>, matrices: Float32Array) {
    this.J = Float64Array.from(joints); this.M = matrices; this.hip = this.J[B.hipL * 3 + 1]; for (let i = 0; i < SKINNED; i++) this.Q[i * 4 + 3] = 1; this.P.set(this.J);
    this.arms = [this.limbOf(armAt('L') + ARM.sho, false), this.limbOf(armAt('R') + ARM.sho, false)]; this.legs = [this.limbOf(legAt('L'), true), this.limbOf(legAt('R'), true)];
  }
  private limbOf(i: number, leg: boolean): Limb {
    const J = this.J, a = (i + 1) * 3, e = (i + 3) * 3, w = (i + (leg ? 4 : 5)) * 3, ux = J[e] - J[a], uy = J[e + 1] - J[a + 1], uz = J[e + 2] - J[a + 2], vx = J[w] - J[e], vy = J[w + 1] - J[e + 1], vz = J[w + 2] - J[e + 2], l1 = Math.hypot(ux, uy, uz), l2 = Math.hypot(vx, vy, vz);
    const u = new Float64Array(4), v = new Float64Array(4); let hx = leg ? 1 : uy * vz - uz * vy, hy = leg ? 0 : uz * vx - ux * vz, hz = leg ? 0 : ux * vy - uy * vx;
    const square = (dx: number, dy: number, dz: number, l: number, o: Arr) => { dx /= l; dy /= l; dz /= l; const d = hx * dx + hy * dy + hz * dz, x = hx - d * dx, y = hy - d * dy, z = hz - d * dz, m = Math.hypot(x, y, z); qxy(o, 0, x / m, y / m, z / m, dx, dy, dz); o[0] = -o[0]; o[1] = -o[1]; o[2] = -o[2]; };
    square(ux, uy, uz, l1, u); square(vx, vy, vz, l2, v); return { i, l1, l2, u, v };
  }
  /** Where a rest-pose point on a bone has gone. */
  spot(bone: number, x: number, y: number, z: number, o: Arr, j = 0): void { const J = this.J, P = this.P, a = bone * 3; qput(this.Q, bone * 4, x - J[a], y - J[a + 1], z - J[a + 2], o, j); o[j] += P[a]; o[j + 1] += P[a + 1]; o[j + 2] += P[a + 2]; }
  /** Hang a joint from another. */
  hang(bone: number, from: number): void { const a = bone * 3; this.spot(from, this.J[a], this.J[a + 1], this.J[a + 2], this.P, a); }
  copy(bone: number, from: number): void { const Q = this.Q, a = bone * 4, b = from * 4; Q[a] = Q[b]; Q[a + 1] = Q[b + 1]; Q[a + 2] = Q[b + 2]; Q[a + 3] = Q[b + 3]; }

  /** Pelvis to crown. The pelvis is given by the middle of its hip joints. */
  trunk(x: number, y: number, z: number, yaw: number, pitch: number, roll: number, bend: number, twist: number, side: number, spin = 0): void {
    const { J, P, Q } = this, h = B.hips * 3; qturn(Q, 0, yaw, pitch, roll); if (spin !== 0) { qaxis(T, 0, 0, 1, 0, spin); qmul(Q, 0, Q, 0, T, 0); } qput(Q, 0, J[h], J[h + 1] - this.hip, J[h + 2], P, h); P[h] += x; P[h + 1] += y; P[h + 2] += z;
    qturn(T, 0, twist * 0.42, bend * 0.46, side * 0.46); qmul(Q, B.spine * 4, Q, 0, T, 0); this.hang(B.spine, B.hips);
    qturn(T, 0, twist, bend, side); qmul(Q, B.chest * 4, Q, 0, T, 0); this.hang(B.chest, B.spine); this.hang(B.neck, B.chest); this.hang(B.hipL, B.hips); this.hang(B.hipR, B.hips);
  }
  /** The head, as a turn from the chest. The neck goes half way. */
  neck(turn: number, nod: number, tilt: number): void { const Q = this.Q; qturn(T, 0, turn, nod, tilt); qmul(Q, B.head * 4, Q, B.chest * 4, T, 0); qmix(Q, B.neck * 4, Q, B.chest * 4, Q, B.head * 4, 0.52); this.hang(B.head, B.neck); }
  /** The head, outright. */
  skull(q: Arr, i: number): void { const Q = this.Q, h = B.head * 4; for (let k = 0; k < 4; k++) Q[h + k] = q[i + k]; qmix(Q, B.neck * 4, Q, B.chest * 4, Q, h, 0.52); this.hang(B.head, B.neck); }
  /** One shoulder: how far up and how far forward. */
  girdle(s: 0 | 1, up: number, fore: number): void { const c = s ? B.clavR : B.clavL, k = s ? -1 : 1; qturn(T, 0, -k * fore, 0, k * up); qmul(this.Q, c * 4, this.Q, B.chest * 4, T, 0); this.hang(c, B.chest); this.hang(c + 1, c); }

  /** Bring the end of a limb to a point, its middle joint towards the pole. Returns how far short it fell. */
  solve(L: Limb, x: number, y: number, z: number, px: number, py: number, pz: number): number {
    const { P, Q } = this, { i, l1, l2 } = L, a = (i + 1) * 3, ax = P[i * 3], ay = P[i * 3 + 1], az = P[i * 3 + 2]; let dx = x - ax, dy = y - ay, dz = z - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz), short = 0;
    if (d < 1e-6) { dx = 0; dy = -1; dz = 0; d = 1e-6; } else { dx /= d; dy /= d; dz /= d; }
    const most = (l1 + l2) * 0.9995, least = Math.abs(l1 - l2) + (l1 + l2) * 0.12; if (d > most) { short = d - most; d = most; } else if (d < least) { short = least - d; d = least; }
    let k = px * dx + py * dy + pz * dz; px -= k * dx; py -= k * dy; pz -= k * dz; k = Math.sqrt(px * px + py * py + pz * pz);
    if (k < 1e-4) { // the pole lies along the limb: any side will do, as long as it is always the same one
      px = 0; py = Math.abs(dy) > 0.9 ? 0 : 1; pz = 1 - py; const m = px * dx + py * dy + pz * dz; px -= m * dx; py -= m * dy; pz -= m * dz; k = Math.sqrt(px * px + py * py + pz * pz) || 1;
    }
    px /= k; py /= k; pz /= k; const f = (l1 * l1 + d * d - l2 * l2) / (2 * d), g = Math.sqrt(Math.max(0, l1 * l1 - f * f)), ux = dx * f + px * g, uy = dy * f + py * g, uz = dz * f + pz * g, nx = py * dz - pz * dy, ny = pz * dx - px * dz, nz = px * dy - py * dx;
    P[a] = ax; P[a + 1] = ay; P[a + 2] = az; for (let e = a + 3; e < a + 9; e += 3) { P[e] = ax + ux; P[e + 1] = ay + uy; P[e + 2] = az + uz; }
    const w = (i + (L === this.arms[0] || L === this.arms[1] ? 5 : 4)) * 3; P[w] = ax + dx * d; P[w + 1] = ay + dy * d; P[w + 2] = az + dz * d;
    qxy(T, 0, nx, ny, nz, ux / l1, uy / l1, uz / l1); qmul(Q, (i + 1) * 4, T, 0, L.u, 0); qxy(T, 0, nx, ny, nz, (dx * d - ux) / l2, (dy * d - uy) / l2, (dz * d - uz) / l2); qmul(Q, (i + 3) * 4, T, 0, L.v, 0);
    qmix(Q, (i + 2) * 4, Q, (i + 1) * 4, Q, (i + 3) * 4, 0.5); return short;
  }
  /** The skin of the forearm goes round with the hand, more the nearer it is. */
  wring(s: 0 | 1): void {
    const { J, Q } = this, a = s ? B.clavR : B.clavL, f = a + ARM.fore, h = a + ARM.hand, t = a + ARM.twi; T[0] = -Q[f * 4]; T[1] = -Q[f * 4 + 1]; T[2] = -Q[f * 4 + 2]; T[3] = Q[f * 4 + 3]; qmul(T, 4, T, 0, Q, h * 4);
    const x = J[h * 3] - J[f * 3], y = J[h * 3 + 1] - J[f * 3 + 1], z = J[h * 3 + 2] - J[f * 3 + 2], l = this.arms[s].l2, d = (T[4] * x + T[5] * y + T[6] * z) / l, w = T[7] < 0 ? -T[7] : T[7], g = T[7] < 0 ? -d : d, m = Math.sqrt(g * g + w * w) || 1;
    T[0] = T[1] = T[2] = 0; T[3] = 1; T[8] = x / l * g / m; T[9] = y / l * g / m; T[10] = z / l * g / m; T[11] = w / m; qmix(T, 0, T, 0, T, 8, 0.6); qmul(Q, t * 4, Q, f * 4, T, 0); this.hang(t, f);
  }
  /** The shoulder's own skin goes half way with the arm. */
  shrugged(s: 0 | 1): void { const a = s ? B.clavR : B.clavL; qmix(this.Q, (a + 1) * 4, this.Q, a * 4, this.Q, (a + 2) * 4, 0.5); }
  hipped(s: 0 | 1): void { const a = s ? B.hipR : B.hipL; qmix(this.Q, a * 4, this.Q, 0, this.Q, (a + 1) * 4, 0.5); }
  /** The edge of a skirt belongs to both legs. In front it goes with the knee that leads, behind with the one that trails, and over a lap it gives up its flare and hangs from the knees. */
  hem(flare: number): void {
    const { P, Q } = this, L = B.hipL, R = B.hipR, a = (L + 3) * 3, b = (R + 3) * 3, f = B.hemF * 3, g = B.hemB * 3; qmix(Q, B.hemF * 4, Q, (L + 3) * 4, Q, (R + 3) * 4, 0.5); this.copy(B.hemB, B.hemF);
    qput(Q, (L + 1) * 4, 0, 0, 1, T, 0); qput(Q, (R + 1) * 4, 0, 0, 1, T, 3); let x = T[0] + T[3], y = T[1] + T[4], z = T[2] + T[5]; const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
    qput(Q, 0, 0, 0, 1, T, 0); const lap = ramp(0.95, 0.2, x * T[0] + y * T[1] + z * T[2]) * flare, d = Math.abs((P[a] - P[b]) * x + (P[a + 1] - P[b + 1]) * y + (P[a + 2] - P[b + 2]) * z) * 0.43; qput(Q, B.hemF * 4, 0, 0, 1, T, 0);
    for (let i = 0; i < 3; i++) { const m = (P[a + i] + P[b + i]) / 2, n = i === 0 ? x : i === 1 ? y : z; P[f + i] = m + n * d - T[i] * lap; P[g + i] = m - n * d + T[i] * lap * 0.8; }
  }
  /** Which way it points, then how the floor tips to the side, then how it rocks: always about a line that lies in the floor. */
  foot(s: 0 | 1, yaw: number, pitch: number, roll: number, toe: number): void { const a = s ? B.hipR : B.hipL, Q = this.Q; qturn(Q, (a + LEG.foot) * 4, yaw, 0, roll); qturn(T, 0, 0, pitch, 0); qmul(Q, (a + LEG.foot) * 4, Q, (a + LEG.foot) * 4, T, 0); qturn(T, 0, 0, toe, 0); qmul(Q, (a + LEG.toe) * 4, Q, (a + LEG.foot) * 4, T, 0); this.hang(a + LEG.toe, a + LEG.foot); }

  /** The end of a finger goes on from the joint before it, by this share of the bend that one has on the last. */
  private beyond(b: number, on: number, from: number, f: number): void {
    const Q = this.Q, i = on * 4, j = from * 4; T[0] = -Q[j]; T[1] = -Q[j + 1]; T[2] = -Q[j + 2]; T[3] = Q[j + 3]; qmul(T, 4, T, 0, Q, i); qmix(T, 0, STILL, 0, T, 4, f); qmul(Q, b * 4, Q, i, T, 0); this.hang(b, on);
  }
  /** Knuckles that have no say of their own go with the fingers that do. */
  private knuckles(): void {
    for (let s = 0; s < 2; s++) {
      const a = s ? B.clavR : B.clavL, k = knuckleAt(s ? 'R' : 'L'), h = a + ARM.hand, f1 = a + ARM.fi1, f2 = a + ARM.fi2, share = this.last[s]; for (let d = KNUCKLE.mi1; d <= KNUCKLE.li1; d += 3) { this.copy(k + d, f1); this.hang(k + d, h); this.copy(k + d + 1, f2); this.hang(k + d + 1, k + d); this.beyond(k + d + 2, k + d + 1, k + d, share[1]); }
      this.beyond(k + KNUCKLE.in3, a + ARM.in2, a + ARM.in1, share[0]); this.beyond(k + KNUCKLE.th3, a + ARM.th2, a + ARM.th1, share[2]);
    }
  }
  /** Shares of the bend before, for the ends of the forefinger, the other fingers and the thumb. */
  readonly last: readonly [Arr, Arr] = [Float64Array.of(.2, .2, .7), Float64Array.of(.2, .2, .7)];

  /** Lay the matrices out for the shader: rest space to root space, column by column. */
  write(): void {
    const { J, P, Q, M } = this; this.knuckles();
    for (let b = 0, i = 0, j = 0, m = 0; b < SKINNED; b++, i += 3, j += 4, m += 16) {
      const x = Q[j], y = Q[j + 1], z = Q[j + 2], w = Q[j + 3], xx = x * x * 2, yy = y * y * 2, zz = z * z * 2, xy = x * y * 2, xz = x * z * 2, yz = y * z * 2, wx = w * x * 2, wy = w * y * 2, wz = w * z * 2;
      const a = 1 - yy - zz, b1 = xy + wz, c = xz - wy, d = xy - wz, e = 1 - xx - zz, f = yz + wx, g = xz + wy, h = yz - wx, k = 1 - xx - yy, jx = J[i], jy = J[i + 1], jz = J[i + 2];
      M[m] = a; M[m + 1] = b1; M[m + 2] = c; M[m + 3] = 0; M[m + 4] = d; M[m + 5] = e; M[m + 6] = f; M[m + 7] = 0; M[m + 8] = g; M[m + 9] = h; M[m + 10] = k; M[m + 11] = 0;
      M[m + 12] = P[i] - a * jx - d * jy - g * jz; M[m + 13] = P[i + 1] - b1 * jx - e * jy - h * jz; M[m + 14] = P[i + 2] - c * jx - f * jy - k * jz; M[m + 15] = 1;
    }
  }
}
