// What a figure's hand can do with six numbers: two joints of the index
// finger, two for the other three together, and a thumb that comes across and
// bends. Also where on a hand each kind of touch happens.
import { ARM, B, KNUCKLE, knuckleAt } from './bones.ts';
import { FINGERS, THUMB, type HandShape } from './plan.ts';
import { curlOn, qaxis, qmul, qput, qxy, type Arr, type Rig } from './rig.ts';
import type { Grip } from './types.ts';

const RAD = Math.PI / 180;
/** index knuckle, index middle, the rest knuckle, the rest middle, thumb across, thumb bent. Degrees, then radians. */
const TABLE = {
  /** The heel of the hand against a waist, fingers round the front, thumb laid back. */
  waist: [14, 18, 18, 19, -7, 0],
  rest: [15, 24, 23, 32, 8, 9], open: [-3, 4, -3, 4, -9, 0], fist: [80, 96, 85, 100, 34, 44], pinch: [51, 58, 46, 56, 58, -3], palm: [5, 9, 7, 11, -3, 4], point: [0, 3, 82, 96, 32, 40], wrap: [58, 62, 62, 66, 36, 34], hook: [32, 76, 32, 78, 0, 6], press: [8, 7, 46, 56, 24, 24], cradle: [18, 24, 25, 28, 10, 10],
  /** Fingers flat behind a page, not through it, and the thumb on its face. */ page: [4, 6, 4, 6, 40, -4], loose: [34, 44, 40, 50, 16, 18], flat: [0, 0, 0, 0, 2, 0], key: [34, 30, 34, 30, 4, 4], claw: [20, 34, 22, 36, 6, 8],
} as const;
export type Hold = keyof typeof TABLE;
export const CURL: Record<Hold, Arr> = Object.fromEntries(Object.entries(TABLE).map(([k, v]) => [k, Float64Array.from(v, x => x * RAD)])) as Record<Hold, Arr>;
export const curlFor = (g: Grip): Hold => g;
/** bar and pen: the far end of what is being held. */
export type Tool = 'bar' | 'pen' | 'page' | 'palm' | 'grip' | 'tip' | 'tips' | 'pinch' | 'knuckle' | 'heel' | 'edge' | 'wrist' | 'arm';
/** Which way a pencil points out of a pinch: along the fingers, thumbwards, out of the back. */
export const PEN = [0.80, -0.10, -0.59] as const;
const T = new Float64Array(32), O = new Float64Array(28);
/** The end of a thumb goes this share of the way again. */
const NAIL = .7;

type Trio = readonly [number, number, number];
export class Mitt {
  readonly s: 1 | -1; /** first joint of this arm */ readonly at: number;
  /** Rest directions: along the fingers, towards the thumb, out of the back. */
  readonly a = new Float64Array(3); readonly c = new Float64Array(3); readonly n = new Float64Array(3);
  /** Turn at rest, undone. */
  private q0 = new Float64Array(4); /** the three joints of the thumb, the forefinger, the longest finger and the one beside it */ private th3: Trio; private in3: Trio; private mi3: Trio; private ri3: Trio; /** the line the fingers bend about, and the thumb */ readonly flex = new Float64Array(3); readonly th = new Float64Array(3); /** which way the thumbnail looks */ readonly nail = new Float64Array(3); private K: number; private w: number; private rig: Rig; private tipI = new Float64Array(3); private tipF = new Float64Array(3); private tipT = new Float64Array(3); /** the middle of the last bulb of the forefinger, and of the longest */ private endI = new Float64Array(3); private endF = new Float64Array(3);
  constructor(rig: Rig, side: 0 | 1, frame: ArrayLike<number>, shape: HandShape, unit: number) {
    this.rig = rig; this.s = side ? -1 : 1; this.at = side ? B.clavR : B.clavL; for (let i = 0; i < 3; i++) { this.a[i] = frame[i]; this.c[i] = frame[3 + i]; this.n[i] = frame[6 + i]; this.flex[i] = -this.s * frame[3 + i]; }
    const k = knuckleAt(side ? 'R' : 'L'), A = this.at; this.th3 = [A + ARM.th1, A + ARM.th2, k + KNUCKLE.th3]; this.in3 = [A + ARM.in1, A + ARM.in2, k + KNUCKLE.in3]; this.mi3 = [k + KNUCKLE.mi1, k + KNUCKLE.mi2, k + KNUCKLE.mi3]; this.ri3 = [k + KNUCKLE.ri1, k + KNUCKLE.ri2, k + KNUCKLE.ri3];
    this.K = unit * shape.L / 190 / 1000; this.w = shape.wide; const { a, n } = this; qxy(this.q0, 0, a[0], a[1], a[2], n[0], n[1], n[2]); for (let i = 0; i < 3; i++) this.q0[i] = -this.q0[i];
    const F = FINGERS[1], G = FINGERS[3], end = (f: typeof F) => f.l[0] + f.l[1] + f.l[2]; this.plan(F.a + end(F) - 9, F.c + 4, F.n - 7, this.tipI); this.plan(G.a + end(G) - 6, G.c + 2, G.n - 7, this.tipF); const H = FINGERS[2]; this.plan(F.a + end(F) - 7.5, F.c + 3, F.n, this.endI); this.plan(H.a + end(H) - 7.5, H.c + 2, H.n, this.endF); const p = THUMB.p[3], U = THUMB.up; this.plan(p[0] - 9 - U[0] * 8, p[1] - 6 - U[1] * 8, p[2] - U[2] * 8, this.tipT);
    const q = THUMB.p, tx = q[2][0] - q[1][0], ty = q[2][1] - q[1][1], tz = q[2][2] - q[1][2], D = new Float64Array(6); this.dir(tx, ty, tz, D, 0); this.dir(U[0], U[1], U[2], D, 3); this.nail.set(D.subarray(3, 6)); // across the thumb, from its nail and its length
    const x = D[4] * D[2] - D[5] * D[1], y = D[5] * D[0] - D[3] * D[2], z = D[3] * D[1] - D[4] * D[0], l = Math.hypot(x, y, z); this.th[0] = x / l; this.th[1] = y / l; this.th[2] = z / l;
  }
  private dir(a: number, c: number, n: number, o: Arr, j: number) { for (let i = 0; i < 3; i++) o[j + i] = this.a[i] * a + this.c[i] * c + this.n[i] * n; }
  /** Hand millimetres (on a hand 190 long) to metres from the wrist, in the rest pose. */
  plan(a: number, c: number, n: number, o: Arr, j = 0) { const k = this.K; this.dir(a * k, c * k * this.w, n * k, o, j); }
  /** The turn that lays the fingers along a with the back of the hand to n. They need not be square. */
  lay(ax: number, ay: number, az: number, nx: number, ny: number, nz: number, o: Arr, j: number): void {
    let l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= l; ay /= l; az /= l; const d = nx * ax + ny * ay + nz * az; nx -= d * ax; ny -= d * ay; nz -= d * az; l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-5) { nx = Math.abs(ay) < 0.9 ? 0 : 1; ny = Math.abs(ay) < 0.9 ? 1 : 0; nz = 0; const e = nx * ax + ny * ay; nx -= e * ax; ny -= e * ay; nz -= e * az; l = Math.sqrt(nx * nx + ny * ny + nz * nz); }
    qxy(T, 0, ax, ay, az, nx / l, ny / l, nz / l); qmul(o, j, T, 0, this.q0, 0);
  }
  /** Bend the fingers of the live hand. */
  curl(g: Arr, i: number): void {
    const { rig, at, flex, a, th, s } = this, Q = rig.Q, h = (at + ARM.hand) * 4, end = rig.last[s < 0 ? 1 : 0]; end[0] = curlOn(g[i + 1]) / (g[i + 1] || 1); end[1] = curlOn(g[i + 3]) / (g[i + 3] || 1); end[2] = NAIL;
    qaxis(T, 0, flex[0], flex[1], flex[2], g[i]); qmul(Q, (at + ARM.in1) * 4, Q, h, T, 0); rig.hang(at + ARM.in1, at + ARM.hand); qaxis(T, 0, flex[0], flex[1], flex[2], g[i + 1]); qmul(Q, (at + ARM.in2) * 4, Q, (at + ARM.in1) * 4, T, 0); rig.hang(at + ARM.in2, at + ARM.in1);
    qaxis(T, 0, flex[0], flex[1], flex[2], g[i + 2]); qmul(Q, (at + ARM.fi1) * 4, Q, h, T, 0); rig.hang(at + ARM.fi1, at + ARM.hand); qaxis(T, 0, flex[0], flex[1], flex[2], g[i + 3]); qmul(Q, (at + ARM.fi2) * 4, Q, (at + ARM.fi1) * 4, T, 0); rig.hang(at + ARM.fi2, at + ARM.fi1);
    qaxis(T, 0, a[0] * s, a[1] * s, a[2] * s, g[i + 4]); qaxis(T, 4, th[0], th[1], th[2], g[i + 5] * 0.4); qmul(T, 8, T, 0, T, 4); qmul(Q, (at + ARM.th1) * 4, Q, h, T, 8); rig.hang(at + ARM.th1, at + ARM.hand); qaxis(T, 0, th[0], th[1], th[2], g[i + 5]); qmul(Q, (at + ARM.th2) * 4, Q, (at + ARM.th1) * 4, T, 0); rig.hang(at + ARM.th2, at + ARM.th1);
  }
  /** A fingertip with the hand held at rest: metres from the wrist. */
  private digit(b: Trio, tip: Arr, f1: number, f2: number, thumb: boolean, g4: number, o: Arr, j: number): void {
    const J = this.rig.J, { flex, th, a, s } = this, w = (this.at + ARM.hand) * 3, p = b[0] * 3, q = b[1] * 3, r = b[2] * 3; if (thumb) { qaxis(O, 0, a[0] * s, a[1] * s, a[2] * s, g4); qaxis(O, 4, th[0], th[1], th[2], f1 * 0.4); qmul(O, 8, O, 0, O, 4); qaxis(O, 0, th[0], th[1], th[2], f1); qaxis(O, 4, th[0], th[1], th[2], f1 * NAIL); } else { qaxis(O, 8, flex[0], flex[1], flex[2], f1); qaxis(O, 0, flex[0], flex[1], flex[2], f2); qaxis(O, 4, flex[0], flex[1], flex[2], curlOn(f2)); }
    qmul(O, 12, O, 8, O, 0); qmul(O, 0, O, 12, O, 4); qput(O, 8, J[q] - J[p], J[q + 1] - J[p + 1], J[q + 2] - J[p + 2], O, 16); qput(O, 12, J[r] - J[q], J[r + 1] - J[q + 1], J[r + 2] - J[q + 2], O, 19); qput(O, 0, tip[0] - (J[r] - J[w]), tip[1] - (J[r + 1] - J[w + 1]), tip[2] - (J[r + 2] - J[w + 2]), O, 22); for (let i = 0; i < 3; i++) o[j + i] = J[p + i] - J[w + i] + O[16 + i] + O[19 + i] + O[22 + i];
  }
  indexTip(g: Arr, i: number, o: Arr, j = 0) { this.digit(this.in3, this.tipI, g[i], g[i + 1], false, 0, o, j); }
  otherTip(g: Arr, i: number, o: Arr, j = 0) { this.digit(this.ri3, this.tipF, g[i + 2], g[i + 3], false, 0, o, j); }
  /** Which way the end of the forefinger points when it is bent like this, and which way its pad looks: at the thumb. */
  pinching(g: Arr, i: number, o: Arr, j = 0) { const f = this.flex, { a, n } = this; qaxis(O, 0, f[0], f[1], f[2], g[i] + g[i + 1] + curlOn(g[i + 1])); qput(O, 0, a[0], a[1], a[2], o, j); qput(O, 0, -n[0], -n[1], -n[2], o, j + 3); }
  thumbTip(g: Arr, i: number, o: Arr, j = 0) { this.digit(this.th3, this.tipT, g[i + 5], 0, true, g[i + 4], o, j); }
  /** Where on the hand it touches, metres from the wrist at rest. */
  tool(kind: Tool, g: Arr, i: number, o: Arr, j = 0, len = 0): void {
    switch (kind) {
      case 'palm': this.plan(64, -2, -14, o, j); break; case 'grip': this.plan(80, 0, -29, o, j); break; case 'knuckle': this.plan(91 + 47 * Math.cos(g[i]) + 9.5, 14, 1 - 47 * Math.sin(g[i]), o, j); break; case 'heel': this.plan(18, -6, -15, o, j); break; case 'edge': this.plan(58, -40, -6, o, j); break;
      case 'tip': this.indexTip(g, i, o, j); break; case 'tips': { // whichever finger comes down furthest is the one that touches
        this.digit(this.in3, this.endI, g[i], g[i + 1], false, 0, o, j); this.digit(this.mi3, this.endF, g[i + 2], g[i + 3], false, 0, T, 20); const n = this.n; let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += o[j + k] * n[k]; v += T[20 + k] * n[k]; } const low = Math.min(u, v) - (u + v) / 2 - 7.5 * this.K; for (let k = 0; k < 3; k++) o[j + k] = (o[j + k] + T[20 + k]) / 2 + n[k] * low; break;
      }
       case 'pinch': this.indexTip(g, i, o, j); this.thumbTip(g, i, T, 20); for (let k = 0; k < 3; k++) o[j + k] = (o[j + k] + T[20 + k]) / 2; break;
      case 'page': this.plan(len || 88, 22, -26, o, j); break; // between the thumb and the fingers behind
      case 'bar': this.plan(80, 0, -29, o, j); for (let k = 0; k < 3; k++) o[j + k] += this.c[k] * len; break;
      case 'pen': this.indexTip(g, i, o, j); this.thumbTip(g, i, T, 20); for (let k = 0; k < 3; k++) o[j + k] = (o[j + k] + T[20 + k]) / 2 + (this.a[k] * PEN[0] + this.c[k] * PEN[1] + this.n[k] * PEN[2]) * len; break;
      case 'arm': this.plan(-70, 0, -36, o, j); break; default: o[j] = o[j + 1] = o[j + 2] = 0;
    }
  }
}
