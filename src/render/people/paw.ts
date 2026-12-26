// What your own hand can do: three joints in each finger and three in the
// thumb, and grips that are worked out from what is being held rather than
// only remembered, so that fingers lie on a handle and pads meet on a coin.
// Everything is in the hand's own space: fingers along -Z, back up, thumb
// towards the middle. Metres and radians.
import { OWN, ownFinger, type OwnArm } from './ownarm.ts';
import { FINGERS, handJoint, THUMB } from './plan.ts';
import { clamp, mix, qaxis, qmul, qput, type Arr } from './rig.ts';
import type { Grip } from './types.ts';

const RAD = Math.PI / 180;
/** Numbers in a hand: knuckle, middle, tip and spread for each finger; then the thumb across, in, root, knuckle, tip. */
export const DIG = 21;
/** page: fingers behind, thumb on the face. cup: through a handle. tray: flat underneath. loose: nothing to do. */
export type Shape = Grip | 'page' | 'pen' | 'cup' | 'tray' | 'loose';
const TABLE: Record<Shape, readonly number[]> = {
  open: [2, 7, 4, 3, 0, 6, 4, 0, 2, 8, 5, -2, 5, 11, 6, -5, -3, -5, 0, 0, -3], rest: [16, 30, 17, 2, 18, 33, 19, 0, 22, 35, 20, -1, 27, 35, 20, -4, 12, 6, 5, 9, 10], loose: [24, 34, 18, 1, 31, 41, 22, 0, 38, 44, 24, -1, 44, 42, 24, -3, 20, 8, 6, 12, 14],
  fist: [85, 100, 60, -1, 87, 102, 62, 0, 88, 102, 62, 2, 90, 98, 58, 4, 54, 14, 20, 36, 46], pinch: [44, 44, 20, 0, 56, 50, 26, 0, 63, 52, 28, 0, 66, 48, 27, -2, 46, 4, 10, 12, 4], point: [3, 5, 3, 0, 80, 98, 58, 0, 84, 100, 60, 1, 86, 96, 58, 4, 50, 14, 18, 30, 40],
  press: [12, 14, 6, 0, 54, 66, 34, 0, 62, 72, 38, 0, 66, 68, 36, 0, 38, 10, 12, 18, 22], palm: [4, 9, 5, 4, 5, 9, 6, 0, 8, 12, 7, -3, 12, 15, 9, -7, 2, -6, 0, 6, 2], hook: [20, 78, 42, 0, 22, 82, 45, 0, 25, 82, 45, 0, 30, 77, 42, 0, 12, 10, 6, 8, 12],
  wrap: [58, 78, 38, 0, 58, 82, 42, 0, 54, 86, 44, 0, 46, 82, 42, 0, 52, 8, 14, 22, 26], cradle: [24, 23, 13, -2, 27, 25, 14, 0, 32, 28, 16, 1, 38, 31, 18, 4, 24, 4, 6, 8, 10],
  page: [15, 11, 6, 5, 14, 12, 6, 1, 17, 14, 8, -2, 24, 20, 11, -6, 30, 8, 6, 4, 0], pen: [50, 44, 14, 2, 63, 54, 26, 0, 72, 68, 36, 0, 78, 66, 36, 2, 48, 6, 12, 12, 8], tray: [-3, 3, 2, 4, -2, 3, 2, 0, -1, 4, 2, -4, 2, 5, 3, -8, -2, -12, -4, 0, 0], cup: [46, 88, 40, 0, 48, 90, 42, 0, 50, 88, 42, 0, 56, 80, 40, 0, 34, 14, 12, 14, 18],
};
/** How far each may go: thumb across, in, root, knuckle, tip. */
const LOW = [-18, -22, -14, -10, -18].map(x => x * RAD), HIGH = [78, 34, 44, 58, 78].map(x => x * RAD);
const T = new Float64Array(40), U = new Float64Array(12), U2 = new Float64Array(12);

export class Paw {
  readonly s: 1 | -1; readonly k: number; private J: Float32Array;
  /** Along each finger, the axis it bends about, lengths and depths of flesh. */
  private d = new Float64Array(15); private ax = new Float64Array(15); private len = new Float64Array(15); private fat = new Float64Array(15); private up = new Float64Array(3); private seg = new Float64Array(9); private under: OwnArm['under'];
  constructor(arm: OwnArm) {
    this.s = arm.s; this.k = arm.size / 1000; this.J = arm.joints; this.under = arm.under; const { shape: h, s } = arm;
    for (let f = 0; f < 4; f++) {
      const F = FINGERS[f + 1], t = F.spread * RAD, i = f * 3, dx = s * Math.sin(t) * h.wide, dz = -Math.cos(t) * h.long, l = Math.hypot(dx, dz), e = [1.5, 2, 5, 9][f] * RAD; this.d[i] = dx / l; this.d[i + 2] = dz / l;
      // Bending axis: square to the finger, tipped so that the outer fingers close towards the root of the thumb.
      const kx = dz / l, kz = -dx / l; this.ax[i] = kx * Math.cos(e); this.ax[i + 1] = -s * Math.sin(e); this.ax[i + 2] = kz * Math.cos(e); for (let n = 0; n < 3; n++) { this.len[i + n] = F.l[n] * l * this.k; this.fat[i + n] = (F.r[n] + 0.8) * h.fat * this.k; }
    }
    const p = [0, 1, 2, 3].map(i => { const q = handJoint(h, 0, i); return [s * q[1] / 1000, q[2] / 1000, -q[0] / 1000]; }), u = THUMB.up; for (let i = 0; i < 3; i++) for (let n = 0; n < 3; n++) this.seg[i * 3 + n] = p[i + 1][n] - p[i][n];
    let dx = this.seg[3], dy = this.seg[4], dz = this.seg[5]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; let ux = s * u[1], uy = u[2], uz = -u[0]; const m = ux * dx + uy * dy + uz * dz; ux -= m * dx; uy -= m * dy; uz -= m * dz; const n = Math.hypot(ux, uy, uz); ux /= n; uy /= n; uz /= n;
    this.up.set([ux, uy, uz]); this.d.set([dx, dy, dz], 12); this.ax.set([uy * dz - uz * dy, uz * dx - ux * dz, ux * dy - uy * dx], 12); for (let i = 0; i < 3; i++) { this.len[12 + i] = Math.hypot(this.seg[i * 3], this.seg[i * 3 + 1], this.seg[i * 3 + 2]); this.fat[12 + i] = (FINGERS[0].r[i] + 0.8) * h.fat * this.k; }
    // The first bone of a finger lies deep in the palm and the web; what closes on a thing is the finger beyond it.
    for (let f = 0; f < 5; f++) for (let n = 0; n < 3; n++) { const real = arm.flesh[f * 3 + n], i = (f ? f - 1 : 4) * 3 + n; if (real > 0.003) this.fat[i] = n === 0 ? Math.min(this.fat[i] * 1.12, real) : real; }
  }
  /** The lowest the palm comes within so many millimeters of a place: what a flat thing would lie on. */
  private flat(a: number, c: number, r: number): number { let n = this.under(a, c); if (r > 0) for (let i = 0; i < 12; i++) { const t = i / 6 * Math.PI, m = this.under(a + r * Math.cos(t), c + r * Math.sin(t)); if (m > -34) n = Math.min(n, m); } return n; }
  /** Turns of one digit's three bones into T[0..11] and their joints into U[0..11] (three joints and the tip). */
  private bend(g: Arr, f: number): void {
    const { s, ax, d, J, seg } = this, i = f * 3, j = f * 4;
    if (f < 4) {
      const b = (ownFinger(f)) * 3, a1 = g[j], a2 = a1 + g[j + 1], a3 = a2 + g[j + 2]; qaxis(T, 12, 0, 1, 0, -s * g[j + 3] * Math.cos(a1)); for (let n = 0; n < 3; n++) { qaxis(T, 16, ax[i], ax[i + 1], ax[i + 2], n === 0 ? a1 : n === 1 ? a2 : a3); qmul(T, n * 4, T, 12, T, 16); }
      U[0] = J[b]; U[1] = J[b + 1]; U[2] = J[b + 2]; for (let n = 0; n < 3; n++) { const l = this.len[i + n]; qput(T, n * 4, d[i] * l, d[i + 1] * l, d[i + 2] * l, T, 20); for (let c = 0; c < 3; c++) U[(n + 1) * 3 + c] = U[n * 3 + c] + T[20 + c]; }
    } else {
      qaxis(T, 16, 0, 0, -s, g[16]); qaxis(T, 20, 0, 1, 0, s * g[17]); qmul(T, 12, T, 16, T, 20); let a = 0; const b = OWN.t1 * 3; U[0] = J[b]; U[1] = J[b + 1]; U[2] = J[b + 2];
      for (let n = 0; n < 3; n++) { a += g[18 + n]; qaxis(T, 16, ax[i], ax[i + 1], ax[i + 2], a); qmul(T, n * 4, T, 12, T, 16); qput(T, n * 4, seg[n * 3], seg[n * 3 + 1], seg[n * 3 + 2], T, 20); for (let c = 0; c < 3; c++) U[(n + 1) * 3 + c] = U[n * 3 + c] + T[20 + c]; }
    }
  }
  /** Write every bone of the hand: turns into Q, joints into P, in hand space. */
  pose(g: Arr, Q: Arr, P: Arr): void {
    for (let f = 0; f < 5; f++) {
      this.bend(g, f); const { ax, s } = this, i = f * 3, put = f < 4 ? ownFinger(f) : 0;
      if (f < 4) for (let n = 0; n < 3; n++) { const half = put + n * 2, a = n === 0 ? g[f * 4] / 2 : n === 1 ? g[f * 4] + g[f * 4 + 1] / 2 : g[f * 4] + g[f * 4 + 1] + g[f * 4 + 2] / 2; qaxis(T, 16, ax[i], ax[i + 1], ax[i + 2], a); if (n === 0) qaxis(T, 12, 0, 1, 0, -s * g[f * 4 + 3] * Math.cos(g[f * 4]) * 0.5); qmul(Q, half * 4, T, 12, T, 16); if (n === 0) qaxis(T, 12, 0, 1, 0, -s * g[f * 4 + 3] * Math.cos(g[f * 4])); this.set(Q, P, half + 1, n); for (let c = 0; c < 3; c++) P[half * 3 + c] = U[n * 3 + c]; }
      else { const a = g[18]; this.set(Q, P, OWN.t1, 0); qaxis(T, 16, ax[i], ax[i + 1], ax[i + 2], a + g[19] / 2); qmul(Q, OWN.t1h * 4, T, 12, T, 16); this.set(Q, P, OWN.t2, 1); qaxis(T, 16, ax[i], ax[i + 1], ax[i + 2], a + g[19] + g[20] / 2); qmul(Q, OWN.t2h * 4, T, 12, T, 16); this.set(Q, P, OWN.t3, 2); for (let c = 0; c < 3; c++) { P[OWN.t1h * 3 + c] = U[3 + c]; P[OWN.t2h * 3 + c] = U[6 + c]; } }
    }
  }
  private set(Q: Arr, P: Arr, bone: number, n: number) { for (let c = 0; c < 4; c++) Q[bone * 4 + c] = T[n * 4 + c]; for (let c = 0; c < 3; c++) P[bone * 3 + c] = U[n * 3 + c]; }
  /** The soft side of a fingertip, `back` metres short of the end: a point, and which way it faces. */
  pad(g: Arr, f: number, back: number, o: Arr, j = 0): void {
    this.bend(g, f); const i = f * 3, r = this.fat[i + 2]; if (f < 4) qput(T, 8, 0, -1, 0, T, 24); else qput(T, 8, -this.up[0], -this.up[1], -this.up[2], T, 24); let x = U[9] - U[6], y = U[10] - U[7], z = U[11] - U[8]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    o[j] = U[9] - x * back + T[24] * r; o[j + 1] = U[10] - y * back + T[25] * r; o[j + 2] = U[11] - z * back + T[26] * r; o[j + 3] = T[24]; o[j + 4] = T[25]; o[j + 5] = T[26];
  }
  /** Lay the thumb's pad on a point, facing a way, moving it as little as possible from where the table has it. */
  private thumb(g: Arr, x: number, y: number, z: number, nx: number, ny: number, nz: number, care = 1): void {
    const x0 = g.slice(16, 21), P = new Float64Array(6), mm = 1000 / Math.max(0.5, this.k * 1000), cost = () => { this.pad(g, 4, 10 * this.k, P); const a = (P[0] - x) * mm, b = (P[1] - y) * mm, c = (P[2] - z) * mm; let e = a * a + b * b + c * c + care * 26 * (1 - (P[3] * nx + P[4] * ny + P[5] * nz)); for (let i = 0; i < 5; i++) { const d = (g[16 + i] - x0[i]) / RAD; e += d * d * 0.0032; } return e; };
    let best = cost(); for (let step = 12 * RAD; step > 0.12 * RAD; step *= 0.55) for (let n = 0; n < 3; n++) for (let i = 0; i < 5; i++) for (const dir of [step, -step]) { const was = g[16 + i], to = clamp(was + dir, LOW[i], HIGH[i]); if (to === was) continue; g[16 + i] = to; const e = cost(); if (e < best - 1e-9) best = e; else g[16 + i] = was; }
  }
  /** Close the fingers round a bar across the palm: the flesh of each bone just touches it. */
  private hug(g: Arr, a: number, n: number, R: number, how: number): void {
    const k = this.k; for (let f = 0; f < 4; f++) {
      const b = ownFinger(f) * 3, i = f * 3; let px = -this.J[b + 2], py = this.J[b + 1], turn = 0; const cx = a * k, cy = n * k;
      for (let e = 0; e < 3; e++) { const dx = cx - px, dy = py - cy, D = Math.hypot(dx, dy), rho = R + this.fat[i + e] * 0.97, to = Math.atan2(dy, dx), lay = (to < -0.4 ? to + Math.PI * 2 : to) - Math.asin(clamp(rho / D, -1, 1)), was = g[f * 4 + e], bent = clamp(lay - turn, e ? 0.12 : -0.1, e === 0 ? 1.55 : e === 1 ? 1.78 : 1.05); g[f * 4 + e] = was + (bent - was) * how; turn += g[f * 4 + e]; const l = this.len[i + e]; px += Math.cos(turn) * l; py -= Math.sin(turn) * l; }
    }
  }
  /** The plane a page rests on, laid against the soft side of the first three fingers: a point under the second knuckles, the way the fingers run, and the way the page faces. */
  private leaf(g: Arr, o: Arr): void {
    const a = [0, 0, 0], b = [0, 0, 0]; for (let f = 0; f < 3; f++) { this.pad(g, f, 0.010 * this.k * 1000, U2); this.bend(g, f); qput(T, 0, 0, -1, 0, T, 24); const r = this.fat[f * 3]; for (let i = 0; i < 3; i++) { a[i] += U2[i] / 3; b[i] += ((U[i] + U[3 + i]) / 2 + T[24 + i] * r) / 3; } }
    let dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; const s = this.s, m = [0, -dz * s, dy * s], n = Math.hypot(m[1], m[2]) || 1, q = m[1] > 0 ? -1 : 1; o[0] = s * 30 * this.k; o[1] = b[1] + dy * 0.012; o[2] = b[2] + dz * 0.012; o[3] = dx; o[4] = dy; o[5] = dz; o[6] = 0; o[7] = q * m[1] / n; o[8] = q * m[2] / n;
    // Then far enough out that no fingertip comes through the paper.
    let most = 0; for (let f = 0; f < 4; f++) { this.bend(g, f); for (let b = 0; b < 3; b++) { qput(T, b * 4, 0, -1, 0, T, 24); const r = this.fat[f * 3 + b]; for (const e of [0.5, 1]) { let h = 0; for (let i = 1; i < 3; i++) h += (mix(U[b * 3 + i], U[b * 3 + 3 + i], e) + T[24 + i] * r - o[i]) * o[6 + i]; most = Math.max(most, h); } } } o[1] += o[7] * most; o[2] += o[8] * most;
  }
  /** The hand for a thing. R is half its thickness, or half the width between the pads. */
  form(shape: Shape, R: number, g: Arr): void {
    const t = TABLE[shape], k = this.k, P = new Float64Array(6); for (let i = 0; i < DIG; i++) g[i] = t[i] * RAD;
    /** On the outside of the middle bones of two fingers, where a thumb comes to rest over a closed hand. */
    const over = (f1: number, f2: number, w: number, lift: number) => { let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; for (const [f, m] of [[f1, 1 - w], [f2, w]]) { this.bend(g, f); qput(T, 4, 0, 1, 0, T, 24); const r = this.fat[f * 3 + 1] + lift; x += m * ((U[3] + U[6]) / 2 + T[24] * r); y += m * ((U[4] + U[7]) / 2 + T[25] * r); z += m * ((U[5] + U[8]) / 2 + T[26] * r); a += m * T[24]; b += m * T[25]; c += m * T[26]; } this.thumb(g, x, y, z, -a, -b, -c, 0.6); };
    switch (shape) {
      case 'wrap': { const r = Math.max(0.0065, R); this.hug(g, 80, this.flat(80, 0, 3) - r / k, r, 0.94); if (R < 0.021) over(0, 1, 0.45, 0); else { const c = 26 * k; this.thumb(g, this.s * c, -(14 * k + r) - (r + 0) * 0.86, -80 * k + r * 0.35, 0, 0.86, -0.5, 0.5); } break; }
      case 'rest': if (R > 0) { this.hug(g, 95, -(12 + R / k), R, 0); for (let f = 0; f < 4; f++) { const dy = 13 * k + R, D = Math.hypot(4 * k, dy), lay = Math.PI / 2 - Math.asin(clamp((R + this.fat[f * 3]) / D, -1, 1)); g[f * 4] = lay * 0.8 + 0.06 + f * 0.03; g[f * 4 + 1] = (34 + f * 3) * RAD; g[f * 4 + 2] = 20 * RAD; } this.thumb(g, this.s * 40 * k, -(12 * k + R) + R * 0.1, -(95 * k) + R + 0.001, 0, -0.1, -1, 0.7); } break;
      case 'fist': over(0, 1, 0.5, 0); break; case 'point': over(1, 2, 0.2, 0); break;
      case 'pinch': case 'pen': { this.pad(g, 0, 9 * k, P); const w = Math.max(0.0006, R * 2); this.thumb(g, P[0] + P[3] * w, P[1] + P[4] * w, P[2] + P[5] * w, -P[3], -P[4], -P[5]); if (shape === 'pen') break; break; }
      case 'page': { const w = Math.max(0.001, R * 2); this.leaf(g, U2); const j = U2.slice(0, 9); this.thumb(g, j[0] + j[6] * w, j[1] + j[7] * w, j[2] + j[8] * w, -j[6], -j[7], -j[8], 1); break; }
      default: break;
    }
  }
  /** Where on the hand it happens. With room for nine numbers, a page also says which way the fingers run behind it and which way it faces. */
  touch(shape: Shape, g: Arr, R: number, o: Arr): void {
    const k = this.k, s = this.s, at = (a: number, c: number, n: number) => { o[0] = s * c * k; o[1] = n * k; o[2] = -a * k; };
    switch (shape) {
      case 'wrap': at(80, 0, this.flat(80, 0, 3)); o[1] -= Math.max(0.0065, R); break; case 'rest': at(95, 0, -12); o[1] -= R; break; case 'open': at(66, -2, this.flat(66, -2, 8)); break; case 'palm': case 'tray': at(72, -2, this.flat(72, -2, Math.max(4, R / k)) - 0.4); break; case 'cradle': at(84, -2, -23); break; case 'page': { this.leaf(g, U2); for (let i = 0; i < 3; i++) { o[i] = U2[i] + U2[6 + i] * R; if (o.length > 8) { o[3 + i] = U2[3 + i]; o[6 + i] = U2[6 + i]; } } break; } case 'loose': at(80, 0, -20); break;
      case 'fist': { let x = 0, y = 0, z = 0; for (const f of [0, 1]) { this.bend(g, f); const r = this.fat[f * 3 + 1]; qput(T, 0, 0, 1, 0, T, 24); x += U[3] / 2; y += (U[4] + T[25] * r * 0.8 - r * 0.25) / 2; z += (U[5] + T[26] * r * 0.8 - r * 0.45) / 2; } o[0] = x; o[1] = y; o[2] = z; break; }
      case 'pinch': case 'pen': { const P = new Float64Array(12); this.pad(g, 0, 8 * k, P); this.pad(g, 4, 9 * k, P, 6); for (let i = 0; i < 3; i++) o[i] = (P[i] + P[6 + i]) / 2; break; }
      case 'press': { const P = new Float64Array(6); this.pad(g, 0, 3.5 * k, P); for (let i = 0; i < 3; i++) o[i] = P[i] - P[3 + i] * this.fat[2] * 0.35; break; } case 'point': this.bend(g, 0); o[0] = U[9]; o[1] = U[10]; o[2] = U[11]; break;
      default: { let x = 0, y = 0, z = 0; for (let f = 0; f < 4; f++) { this.bend(g, f); qput(T, 4, 0, -1, 0, T, 24); const r = this.fat[f * 3 + 1] + Math.max(0.003, R); x += ((U[3] + U[6]) / 2 + T[24] * r) / 4; y += ((U[4] + U[7]) / 2 + T[25] * r) / 4; z += ((U[5] + U[8]) / 2 + T[26] * r) / 4; } o[0] = x; o[1] = y; o[2] = z; }
    }
  }
}
