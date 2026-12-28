// Getting from one place to another on two feet. A walk is worked out when it
// is asked for: how fast along the path, which way the body faces, and where
// and when every foot comes down. After that, any moment of it can be looked
// up, so a foot that is on the ground cannot slide, whatever the frame rate.
// All of it is in the space of whatever the figure stands on.
import { clamp, hump, mix, ramp, wrapPi, type Arr } from './rig.ts';
import type { Gait } from './types.ts';

/** One way of going, for one person at one speed. Lengths in metres, angles in radians, times in seconds. */
export interface Manner {
  gait: Gait; v: number;
  /** Share of a stride each foot spends on the ground, and when in it the pelvis goes over the ankle, in steps after landing. */
  duty: number; over: number;
  /** Step length at cruising speed, steps a second when hardly moving, distance between the feet. */
  step: number; slow: number; wide: number; toes: number;
  /** Toe-up at landing, heel-up at leaving, how high the ball is carried, how far the heel comes up behind, when the heel starts to rise. */
  strike: number; push: number; clear: number; kick: number; peel: number;
  acc: number; dec: number;
  /** Seconds of leaning before anything else moves. */
  prep: number;
  /** 0 even .. 1 one leg is not to be trusted, and which. */
  limp: number; bad: 0 | 1;
}
/** Where a foot is. The turn is yaw, then pitch (toes down), then roll. */
export const AX = 0, AY = 1, AZ = 2, FYAW = 3, FPITCH = 4, FROLL = 5, TOE = 6, LOAD = 7, HOLD = 8, FOOT = 9;
/** A footprint: the floor under the ankle, which way it points and how the floor tips. */
export const PRINT = 6;
export type Ground = ((x: number, z: number, near: number) => number) | undefined;

const RING = 8, COLS = 6; // x z yaw phase speed height
const lerp3 = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/** A foot in the air, as a claim on the pelvis: none in the middle, nearly all at either end. */
const near = (u: number) => 0.49 * Math.max(ramp(0.5, 0.96, u), ramp(0.3, 0, u));

/** On a stair a foot goes up before it goes on, and on before it goes down: how far along, and how far up or down. */
const gone = (up: number, u: number) => up > 0 ? ramp(0.2, 1, u) : ramp(0, 0.78, u), risen = (up: number, u: number) => up > 0 ? ramp(0, 0.5, u) : ramp(0.42, 1, u);

export class Stride {
  // ---- the foot itself: ankle height, heel behind it, ball in front, height of the toe joint
  private ah: number; private hb: number; private bf: number; private th: number;
  ground: Ground = undefined;
  // ---- the plan
  on = false; t = 0; T = 0; N = 0; m!: Manner; private tab = new Float64Array(0); private n = 0; private dt = 1 / 60; private even: 0 | 1 = 0; private phi0 = 0; private pace0 = 1;
  private ex = 0; private ez = 0; private evx = 0; private evz = 0; private final = 0; private stand = 0.18;
  private S = new Float64Array(RING * PRINT); private K = new Int32Array(RING).fill(-99);
  /** Feet caught in the middle of something when the plan was made: toe joint, turn, rock, and how fast. */
  private cap = [false, false]; private caught = [new Float64Array(12), new Float64Array(12)]; private from = [new Float64Array(PRINT), new Float64Array(PRINT)];
  // ---- what it says for the moment last asked about
  x = 0; y = 0; z = 0; yaw = 0; speed = 0; phi = 0; /** change of speed a moment from now */ push = 0; /** turn still to come in the next third of a second */ lead = 0; rate = 0;
  readonly feet: [Arr, Arr] = [new Float64Array(FOOT), new Float64Array(FOOT)];

  private toe_: number;
  /** How high the ankle and the toe joint are, and how far in front of the ankle the ball is, the tip of the shoe is, and how far behind it the heel. */
  constructor(ankle: number, toe: number, ball: number, tip: number, heel: number) { this.ah = ankle; this.hb = heel; this.bf = ball; this.th = toe; this.toe_ = tip - ball; }
  /** Which foot takes step k. 0 is the left. */
  side(k: number): 0 | 1 { return ((k & 1) ? 1 - this.even : this.even) as 0 | 1; }

  // ---- planning
  /**
   * Walk a line. `line` is x y z x y z ..., `yaw0` and the two footprints are how things stand now,
   * `vx vz` how fast it is already going. `face` is where to look at the end, if it matters.
   */
  plan(line: number[], m: Manner, yaw0: number, now: { x: number; z: number; vx: number; vz: number }, prints: [Arr, Arr], stand: number, face: number | null, lefty: boolean, wait = 0): number {
    const { px, py, pz, pa, n: np, ds, D } = smooth(line, 0.32 + 0.12 * m.v), v0 = Math.hypot(now.vx, now.vz), rows: number[] = [], h = 1 / 60;
    const steady = D < 0.45 && v0 < 0.3, cap = new Float64Array(np); // a shuffle sideways, not a journey
    for (let i = 0; i < np; i++) { const a = pa[Math.max(0, i - 2)], b = pa[Math.min(np - 1, i + 2)]; cap[i] = Math.min(m.v, Math.sqrt((1.5 + 0.5 * m.v) / (Math.abs(b - a) / (ds * 4) + 0.02))); }
    cap[np - 1] = 0; for (let i = np - 2; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[i + 1] ** 2 + 2 * m.dec * ds));
    const at = (a: Float64Array, s: number) => { const f = clamp(s / ds, 0, np - 1), i = Math.min(np - 2, Math.floor(f)); return i < 0 ? a[0] : mix(a[i], a[i + 1], f - i); };
    let s = 0, v = Math.min(v0, m.v * 1.2), yaw = yaw0, om = 0, phi = 0, t = 0; const end = face ?? (steady || D < 0.02 ? yaw0 : pa[np - 1]), moving = v0 > 0.3, prep = (moving ? 0 : m.prep) + wait;
    for (; t < 600; t += h) {
      const left = D - s, look = clamp(s + v * 0.34 + 0.05, 0, D), want = steady ? yaw0 + wrapPi(end - yaw0) * (D > 0 ? s / D : 1) : left < 0.3 && face !== null ? end : at(pa, look), err = wrapPi(want - yaw), w = 6.5;
      rows.push(at(px, s), at(pz, s), yaw, phi, v, at(py, s));
      if (left <= 0.004 && Math.abs(wrapPi(end - yaw)) < 0.03 && Math.abs(om) < 0.15 && t >= prep) break;
      let top = at(cap, s); if (!steady && Math.abs(err) > 0.5) top *= Math.max(0.1, (Math.cos(err) + 0.2) / 1.08);
      if (t < prep) { if (t > prep - 0.2) phi += m.slow * 0.35 * h; continue; }
      const a = m.acc * ramp(prep - 0.12, prep + 0.16, t); v = v < top ? Math.min(top, v + a * h) : Math.max(top, v - m.dec * 1.6 * h); if (left > 0.004) v = Math.max(v, Math.min(0.05, left * 6)); else v = 0;
      const len = m.step * Math.max(0.05, v / m.v) ** 0.6, beat = Math.max(m.slow * (1 + 0.55 * Math.min(1, Math.abs(om) / 2.4)), v / len), whirl = 1.12 * Math.max(beat, m.slow * 1.5);
      om += (w * w * err - 2 * w * om) * h; om = clamp(om, -whirl, whirl); yaw += om * h; s = Math.min(D, s + v * h); if (D - s <= 0.004) s = D;
      phi += beat * h;
    }
    return this.settle(rows, h, m, now, prints, stand, end, lefty, steady ? Math.atan2(line[line.length - 3] - line[0], line[line.length - 1] - line[2]) - yaw0 : 0, D, yaw0);
  }
  /** Turn on the spot, by stepping. */
  spin(x: number, y: number, z: number, yaw0: number, face: number, seconds: number, m: Manner, prints: [Arr, Arr], stand: number, lefty: boolean, pace = 1): number {
    const by = wrapPi(face - yaw0), steps = Math.max(2, 1 + Math.ceil(Math.abs(by) / 0.8)), T = clamp(seconds, steps / 2.9 * pace, steps / 1.5 * Math.max(1, pace)), n = Math.ceil(T * 60), rows: number[] = [];
    for (let i = 0; i <= n; i++) { const u = i / n; rows.push(x, z, yaw0 + by * ramp(0.02, 0.9, u), steps * u, 0, y); }
    return this.settle(rows, T / n, m, { x, z, vx: 0, vz: 0 }, prints, stand, yaw0 + by, lefty, 0, 0, yaw0);
  }
  private settle(rows: number[], h: number, m: Manner, now: { x: number; z: number; vx: number; vz: number }, prints: [Arr, Arr], stand: number, end: number, lefty: boolean, slant: number, D: number, yaw0: number): number {
    const n = rows.length / COLS, tab = this.tab.length >= rows.length && this.tab.length < rows.length * 4 + 6000 ? this.tab : new Float64Array(Math.ceil(rows.length * 1.3)); tab.set(rows);
    // Who goes first: a foot already in the air, else the one on the side we are turning or sidling to, else the one behind.
    const air = [this.feet[0][HOLD] < 0.5, this.feet[1][HOLD] < 0.5], fx = Math.sin(yaw0), fz = Math.cos(yaw0), ahead = (p: Arr) => (p[0] - now.x) * fx + (p[2] - now.z) * fz, by = wrapPi(end - yaw0), aside = Math.sin(slant) * (D > 0.03 ? 1 : 0), d = ahead(prints[0]) - ahead(prints[1]);
    let first: 0 | 1 = air[0] && !air[1] ? 0 : air[1] && !air[0] ? 1 : Math.abs(aside) > 0.5 ? (aside > 0 ? 0 : 1) : D < 0.5 && Math.abs(by) > 0.3 ? (by > 0 ? 0 : 1) : Math.abs(d) > 0.05 ? (d < 0 ? 0 : 1) : lefty ? 0 : 1;
    if (air[0] && air[1]) first = this.land(0) <= this.land(1) ? 0 : 1;
    // The beat must come out even: feet together at the end.
    const last = rows[(n - 1) * COLS + 3], go = air[first] ? this.landing(first) : 0, phi0 = air[first] ? 1 - (1 - go) * (2 - 2 * m.duty) : 0, N = Math.max(D < 0.03 && Math.abs(by) < 0.03 ? 0 : 2, Math.round(last + phi0 + 0.15)), k = last > 1e-6 ? (N - phi0) / last : 0;
    for (let i = 0; i < n; i++) { let p = phi0 + tab[i * COLS + 3] * k; if (m.limp > 0) { const g = 0.24 * m.limp * ramp(N, N - 1.4, p) * ramp(0, 1, p) * (first === m.bad ? 1 : -1); p -= g * (1 - Math.cos(Math.PI * p)) / 2; } tab[i * COLS + 3] = p; }
    this.even = (1 - first) as 0 | 1; this.phi0 = phi0; this.N = N; this.n = n; this.dt = h; this.tab = tab; this.m = m; this.T = (n - 1) * h; this.final = end; this.stand = stand; this.K.fill(-99); this.L.fill(-99);
    for (let i = 0; i < 2; i++) { this.from[i].set(prints[i]); this.cap[i] = air[i] || (i === first && 2 * m.duty - 1 < phi0); if (this.cap[i]) this.catch(i as 0 | 1); }
    this.put(-1, prints[first]); this.put(0, prints[1 - first]);
    const vx = (tab[COLS] - tab[0]) / h, vz = (tab[COLS + 1] - tab[1]) / h; this.ex = now.x - tab[0]; this.ez = now.z - tab[1]; this.evx = n > 1 ? now.vx - vx : 0; this.evz = n > 1 ? now.vz - vz : 0;
    const e = Math.min(n - 1, 4); this.pace0 = Math.max(0.6, e > 0 ? (tab[e * COLS + 3] - tab[3]) / (e * h) : 1); this.t = 0; this.on = true; return this.T;
  }
  /** How soon a foot in the air comes down, and how far through its swing it is. */
  private land(s: 0 | 1) { return 1 - this.swing_[s]; }
  private landing(s: 0 | 1) { return clamp(this.swing_[s], 0, 0.92); }
  private swing_ = [0, 0];
  private catch(s: 0 | 1) {
    const f = this.feet[s], g = this.was[s], c = this.caught[s], { bf, ah, th } = this, a = f[FPITCH], b = g[FPITCH];
    const joint = (q: Arr, p: number, o: Arr, j: number) => { const y = (th - ah) * Math.cos(p) - bf * Math.sin(p), z = (th - ah) * Math.sin(p) + bf * Math.cos(p), x = -Math.sin(q[FROLL]) * y; o[j] = q[AX] + Math.sin(q[FYAW]) * z + Math.cos(q[FYAW]) * x; o[j + 1] = q[AY] + Math.cos(q[FROLL]) * y; o[j + 2] = q[AZ] + Math.cos(q[FYAW]) * z - Math.sin(q[FYAW]) * x; };
    joint(g, b, c, 6); joint(f, a, c, 0); const w = this.gone > 1e-4 && this.gone < 0.12 ? 1 / this.gone : 0; for (let i = 0; i < 3; i++) c[6 + i] = (c[i] - c[6 + i]) * w; c[3] = a; c[4] = f[FYAW]; c[5] = f[FROLL]; c[9] = (a - b) * w; c[10] = f[TOE]; c[11] = f[LOAD];
  }
  private was: [Arr, Arr] = [new Float64Array(FOOT), new Float64Array(FOOT)]; private gone = 0;
  /** Remember where the feet were, so that a change of mind keeps its momentum. */
  note(dt: number) { this.was[0].set(this.feet[0]); this.was[1].set(this.feet[1]); this.gone = dt; }

  // ---- looking things up
  private col(c: number, t: number): number { const f = clamp(t / this.dt, 0, this.n - 1), i = Math.min(this.n - 2, Math.floor(f)), T = this.tab, j = i * COLS + c; if (i < 0) return T[c]; return lerp3(i > 0 ? T[j - COLS] : 2 * T[j] - T[j + COLS], T[j], T[j + COLS], i + 2 < this.n ? T[j + 2 * COLS] : 2 * T[j + COLS] - T[j], f - i); }
  private flat(c: number, t: number): number { const f = clamp(t / this.dt, 0, this.n - 1), i = Math.max(0, Math.min(this.n - 2, Math.floor(f))), j = i * COLS + c, T = this.tab; return this.n < 2 ? T[c] : mix(T[j], T[j + COLS], f - i); }
  private when(phi: number): number { const T = this.tab; let a = 0, b = this.n - 1; if (phi >= T[b * COLS + 3]) return this.T; while (b - a > 1) { const m = (a + b) >> 1; if (T[m * COLS + 3] <= phi) a = m; else b = m; } const p = T[a * COLS + 3], q = T[b * COLS + 3]; return (a + (q > p ? (phi - p) / (q - p) : 0)) * this.dt; }
  private X(t: number) { return this.col(0, t) + (this.ex + (this.evx + 5 * this.ex) * t) * Math.exp(-5 * t); }
  private Z(t: number) { return this.col(1, t) + (this.ez + (this.evz + 5 * this.ez) * t) * Math.exp(-5 * t); }

  private put(k: number, p: Arr) { const i = ((k % RING) + RING) % RING; this.K[i] = k; for (let j = 0; j < PRINT; j++) this.S[i * PRINT + j] = p[j]; }
  private print = new Float64Array(PRINT);
  /** The footprint of step k, worked out the first time anybody asks. Returns where it is kept. */
  private step(k: number): number {
    k = clamp(k, -1, this.N); const i = ((k % RING) + RING) % RING; if (this.K[i] === k) return i * PRINT; if (k < 1) { this.put(k, this.from[this.side(k)]); return i * PRINT; }
    const m = this.m, close = k >= this.N - 1, t = this.when(k + m.over), s = this.side(k) ? -1 : 1, yaw = close ? this.final : this.col(2, t), w = (close ? this.stand : m.wide) * 0.5 * s;
    const c = Math.cos(yaw), n = Math.sin(yaw), back = -this.bf * 0.14, p = this.print; p[0] = this.X(t) + c * w + n * back; p[2] = this.Z(t) - n * w + c * back; p[3] = yaw + s * m.toes; p[1] = this.col(5, t); this.feel(p, n, c); this.put(k, p); return i * PRINT;
  }
  /** Ask the ground about a footprint: how high, and which way it slopes. On a stair, find the tread. */
  feel(p: Arr, dx: number, dz: number): void {
    const g = this.ground; p[4] = p[5] = 0; if (!g) return; const near = p[1], c = Math.cos(p[3]), n = Math.sin(p[3]);
    let best = 0, low = 9, fit = 9, there = 0; const tip = this.bf + this.toe_, wide = this.bf * 0.3; let o = 0, x = 0, z = 0; const at = (d: number, w: number) => g(x + n * d + c * w, z + c * d - n * w, near), move = (e: number) => { o = e === 0 ? 0 : (e & 1 ? 1 : -1) * 0.028 * ((e + 1) >> 1); x = p[0] + dx * o; z = p[2] + dz * o; };
    for (let e = 0; e < 13; e++) {
      move(e); const h = at(-this.hb, 0), a = at(0, 0), b = at(this.bf, 0), t1 = at(tip, wide), t2 = at(tip, -wide), d = (b - h) / (this.hb + this.bf), off = Math.abs(a - mix(h, b, this.hb / (this.hb + this.bf))) + Math.abs((t1 + t2) / 2 - b - d * this.toe_);
      // A piece of floor the whole foot can lie on is best, and the nearest one will do. Rough ground is taken as it comes.
      if (off < 0.04 && Math.abs(d) < 0.5 && off + Math.abs(o) * 0.12 < fit) { fit = off + Math.abs(o) * 0.12; there = e; if (off < 0.01) break; }
      // A narrow tread: heel or toes may hang over the edge, but may not go into the step.
      const on = Math.max(a, b), bad = Math.abs(b - a) * 4 + Math.max(0, Math.max(at(tip + 0.01, wide), at(tip + 0.01, -wide)) - on) * 9 + Math.max(0, at(-this.hb - 0.02, 0) - on) * 9 + Math.abs(o) * 0.4; if (bad < low) { low = bad; best = o; }
    }
    if (fit < 9) { move(there); const d = (at(this.bf, 0) - at(-this.hb, 0)) / (this.hb + this.bf), q = (at(0, 0.035) - at(0, -0.035)) / 0.07; p[0] = x; p[2] = z; p[1] = at(0, 0); p[5] = Math.abs(q) < 0.5 ? Math.atan(q) : 0; p[4] = -Math.atan(d * Math.cos(p[5])); return; }
    p[0] += dx * best; p[2] += dz * best; p[1] = Math.max(g(p[0], p[2], near), g(p[0] + n * this.bf, p[2] + c * this.bf, near));
  }
  /** Ankle of a planted foot, rocked back on its heel (minus) or up on its ball (plus). */
  stance(S: Arr, j: number, rock: number, o: Arr): void {
    const { ah, hb, bf, th } = this, c = Math.cos(rock), s = Math.sin(rock), y = rock > 0 ? th + (ah - th) * c + bf * s : ah * c - hb * s, z = rock > 0 ? bf + (ah - th) * s - bf * c : -hb + ah * s + hb * c;
    this.lay(S[j], S[j + 1], S[j + 2], S[j + 3], S[j + 4], S[j + 5], y, z, o); o[FPITCH] = S[j + 4] + rock; o[TOE] = rock > 0 ? -rock : 0;
  }
  private lay(x: number, y: number, z: number, yaw: number, pitch: number, roll: number, up: number, on: number, o: Arr) { const cp = Math.cos(pitch), sp = Math.sin(pitch), h = up * cp - on * sp, f = up * sp + on * cp, q = -Math.sin(roll) * h; o[AX] = x + Math.sin(yaw) * f + Math.cos(yaw) * q; o[AY] = y + Math.cos(roll) * h; o[AZ] = z + Math.cos(yaw) * f - Math.sin(yaw) * q; o[FYAW] = yaw; o[FROLL] = roll; }
  private tmp = new Float64Array(FOOT);
  private lifts = new Float64Array(RING * 2); private L = new Int32Array(RING).fill(-99);
  /** Is there a step in the way of a foot, and how much higher must it be carried to miss the edge? Asked once for each swing. */
  private over(k: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, yaw: number): number {
    const i = (((k % RING) + RING) % RING) * 2, o = this.lifts, floor = this.ground; if (this.L[i >> 1] === k) return i; this.L[i >> 1] = k; o[i] = o[i + 1] = 0; if (!floor) return i;
    const top = Math.max(y0, y1) + 0.02, up = y1 - y0, n = Math.sin(yaw), c = Math.cos(yaw); let off = 0;
    // Over an unmeasured stretch the floor returns the height we ask at.
    // Probe along the incline. Asking at the top makes a smooth climb look
    // like a ledge and can kick a runner's foot above their hip.
    for (let u = 0.15; u < 0.9; u += 0.14) {
      const expected = mix(y0, y1, u);
      off = Math.max(off, Math.abs(floor(mix(x0, x1, u), mix(z0, z1, u), expected) - expected));
    }
    const stair = clamp((off - 0.025) / 0.04, 0, 1); if (!stair) return i;
    let more = 0; for (let e = 1; e < 14; e++) { const u = e / 14, h = hump(0, 1, u); if (h < 0.12) continue; const go = mix(ramp(0, 1, u), gone(up, u), stair), x = mix(x0, x1, go), z = mix(z0, z1, go), y = mix(y0, y1, risen(up, u)); for (let d = 0; d < 4; d++) { const on = d === 0 ? this.toe_ : d === 1 ? 0 : d === 2 ? -this.bf : -this.bf - this.hb; more = Math.max(more, (floor(x + n * on, z + c * on, top) + 0.022 + (d === 0 ? 0.012 : 0) - y) / h); } }
    o[i] = stair; o[i + 1] = Math.min(0.42, more); return i;
  }
  /** A foot on its way. a is where its toe joint left from, S the print it is going to. */
  swing(u: number, x0: number, y0: number, z0: number, rock0: number, yaw0: number, roll0: number, vx: number, vy: number, vz: number, vr: number, toe0: number, S: Arr, j: number, strike: number, clear: number, kick: number, o: Arr, key: number): void {
    const { ah, bf, th } = this, q = this.tmp, tn = Math.sin(S[j + 3]) * bf, tc = Math.cos(S[j + 3]) * bf, way = this.over(key, x0, y0 - th, z0, S[j] + tn, S[j + 1], S[j + 2] + tc, S[j + 3]), stair = this.lifts[way]; strike *= 1 - 0.85 * stair; this.stance(S, j, -strike, q); const rk1 = S[j + 4] - strike, c1 = Math.cos(rk1), s1 = Math.sin(rk1), yaw1 = S[j + 3], ty = (th - ah) * c1 - bf * s1, tz = (th - ah) * s1 + bf * c1, r1 = S[j + 5], tx = -Math.sin(r1) * ty, x1 = q[AX] + Math.sin(yaw1) * tz + Math.cos(yaw1) * tx, y1 = q[AY] + Math.cos(r1) * ty, z1 = q[AZ] + Math.cos(yaw1) * tz - Math.sin(yaw1) * tx;
    const up = y1 - y0, e = mix(ramp(0, 1, u), gone(up, u), stair), g = u * (1 - u) * (1 - u), el = mix(up > 0.03 ? ramp(0, 0.72, u) : up < -0.03 ? ramp(0.3, 1, u) : ramp(0, 1, u), risen(up, u), stair), top = 0.3; let rock: number; kick *= 1 - 0.75 * stair;
    if (u < top) { const h = u / top, h2 = h * h, h3 = h2 * h; rock = rock0 * (2 * h3 - 3 * h2 + 1) + vr * top * (h3 - 2 * h2 + h) + kick * (3 * h2 - 2 * h3); } else rock = mix(kick, rk1, ramp(top, 0.94, u));
    const yaw = yaw0 + wrapPi(yaw1 - yaw0) * ramp(0.04, 0.9, u), roll = mix(roll0, S[j + 5], e), x = mix(x0, x1, e) + vx * g, z = mix(z0, z1, e) + vz * g, y = mix(y0, y1, el) + vy * g + (clear * (1 + Math.min(1, Math.abs(up) * 3) * (1 - stair)) + this.lifts[way + 1]) * hump(0, 1, u), c = Math.cos(rock), s = Math.sin(rock), ay = (ah - th) * c + bf * s, az = (ah - th) * s - bf * c, ax = -Math.sin(roll) * ay;
    o[AX] = x + Math.sin(yaw) * az + Math.cos(yaw) * ax; o[AY] = y + Math.cos(roll) * ay; o[AZ] = z + Math.cos(yaw) * az - Math.sin(yaw) * ax; o[FYAW] = yaw; o[FPITCH] = rock; o[FROLL] = roll;
    // The toes open as the foot leaves the floor, but no sooner than there is room for them.
    const bend = toe0 * (1 - ramp(0, 0.4, u)) - 0.16 * hump(0.55, 1.15, u); o[TOE] = u < 0.6 ? Math.min(bend, rock0 + toe0 + Math.asin(clamp((y - y0 - Math.min(0, up) * el) / this.toe_, 0, 1)) - rock) : bend;
  }
  private foot(s: 0 | 1, phi: number): void {
    const o = this.feet[s], m = this.m, S = this.S, d2 = 2 * m.duty, N = this.N; let k = Math.floor(phi + 1e-9); if (this.side(k) !== s) k--; this.swing_[s] = 0;
    if (this.cap[s]) { const to = this.side(1) === s ? 1 : 2; if (phi < to && to <= N) { const c = this.caught[s], u = clamp((phi - this.phi0) / (to - this.phi0), 0, 1), w = (to - this.phi0) / this.pace0, j = this.step(to); this.swing(u, c[0], c[1], c[2], c[3], c[4], c[5], c[6] * w, c[7] * w, c[8] * w, c[9] * w, c[10], S, j, to >= N - 1 ? m.strike * 0.4 : m.strike, m.clear, Math.max(m.kick * 0.6, c[3]), o, to); o[LOAD] = c[11] * (1 - ramp(0, 0.2, u)); o[HOLD] = near(u); this.swing_[s] = u; return; } }
    k = Math.max(k, -1); const p = (phi - k) / d2, stay = k + 2 > N;
    if (p < 1 || stay) {
      const j = this.step(k), ring = ((k % RING) + RING) % RING, fresh = k >= 1 ? (k >= N - 1 ? m.strike * 0.4 : m.strike) * (this.L[ring] === k ? 1 - 0.85 * this.lifts[ring * 2] : 1) * Math.max(0, 1 - p / 0.17) ** 2 : 0, q = stay ? 0 : Math.max(0, (p - m.peel) / (1 - m.peel)); this.stance(S, j, q > 0 ? m.push * this.effort(k) * q * q : -fresh, o); o[HOLD] = 1;
      o[LOAD] = Math.min(k >= 1 ? ramp(0, Math.max(0.12, (d2 - 1) / d2 * 0.9), p) : 1, stay ? 1 : 1 - ramp(Math.min(0.9, 1 / d2), 1, p)); return;
    }
    const u = (p * d2 - d2) / (2 - d2), a = this.step(k), b = this.step(k + 2), e = this.effort(k), push = m.push * e, last = k + 2 >= N - 1, q = this.toe; q[0] = S[a]; q[1] = S[a + 1]; q[2] = S[a + 2]; const yaw = S[a + 3], sl = S[a + 4]; this.lay(q[0], q[1], q[2], yaw, sl, S[a + 5], this.th, this.bf, q);
    this.swing(clamp(u, 0, 1), q[AX], q[AY], q[AZ], sl + push, yaw, S[a + 5], 0, 0, 0, 2 * push / ((1 - m.peel) * d2) * (2 - d2), -push, S, b, last ? m.strike * 0.4 : m.strike, m.clear * mix(0.6, 1, e), sl + mix(push, m.kick, e * e), o, k + 2); o[LOAD] = 0; o[HOLD] = near(u); this.swing_[s] = u;
  }
  private toe = new Float64Array(FOOT);
  /** The first and last steps are smaller than the ones between, and push off less. */
  private effort(k: number): number { const v = this.flat(4, this.when(Math.max(0, k + 1))); return clamp(0.32 + 0.68 * v / this.m.v, 0.3, 1.05); }

  /** Everything as it is t seconds into the plan. */
  at(t: number): void {
    t = clamp(t, 0, this.T); this.t = t; this.x = this.X(t); this.z = this.Z(t); this.yaw = this.col(2, t); this.phi = clamp(this.col(3, t), 0, this.N); this.speed = this.flat(4, t);
    this.push = (this.flat(4, t + 0.34) - this.flat(4, t + 0.1)) / 0.24; this.lead = this.col(2, t + 0.36) - this.yaw; this.rate = (this.col(2, t + 0.05) - this.col(2, Math.max(0, t - 0.05))) / 0.1;
    this.foot(0, this.phi); this.foot(1, this.phi);
    const f = this.phi - this.m.over, j = Math.floor(f), a = this.S[this.step(j - 1) + 1], b = this.S[this.step(j) + 1], c = this.S[this.step(j + 1) + 1], d = this.S[this.step(j + 2) + 1]; this.y = lerp3(a, b, c, d, f - j);
  }
  /** The step that lands at a given beat, for the sound of it. */
  fall(k: number, o: Arr): 0 | 1 { const j = this.step(k); o[0] = this.S[j]; o[1] = this.S[j + 1]; o[2] = this.S[j + 2]; return this.side(k); }
  timeOf(k: number): number { return this.when(k); }
  /** The rest of the line still to be walked, for somebody who has been told to stop within so many metres. */
  rest(metres: number, out: number[]): number[] { out.length = 0; let t = this.t, x = this.x, z = this.z, d = 0; out.push(x, this.flat(5, t), z); while (t < this.T && d < metres) { t += 0.04; const a = this.X(t), b = this.Z(t); d += Math.hypot(a - x, b - z); x = a; z = b; out.push(x, this.flat(5, t), z); } return out; }
  /** The two last prints, once it is all over. */
  leave(prints: [Arr, Arr]): void { for (const k of [this.N - 1, this.N]) { const j = this.step(k), p = prints[this.side(k)]; for (let i = 0; i < PRINT; i++) p[i] = this.S[j + i]; } this.on = false; }
  /** The print each foot last left, or is standing in. */
  current(prints: [Arr, Arr]): void { let k = Math.floor(this.phi + 1e-9); for (let e = 0; e < 2; e++, k--) { const j = this.step(Math.max(-1, k)), p = prints[this.side(k)]; for (let i = 0; i < PRINT; i++) p[i] = this.S[j + i]; } }
  phi0at(): number { return this.phi0; }
  /** The same plan, told in the space of another deck. */
  moved(pt: (a: Arr, x: number, y: number, z: number) => void, d: number): void {
    const o = this.tmp, spin = (a: Arr, x: number, z: number) => { const c = Math.cos(d), s = Math.sin(d), p = a[x], q = a[z]; a[x] = p * c + q * s; a[z] = -p * s + q * c; }; for (let i = 0; i < 2; i++) { for (const f of [this.feet[i], this.was[i]]) { pt(f, AX, AY, AZ); f[FYAW] += d; } pt(this.from[i], 0, 1, 2); this.from[i][3] += d; const c = this.caught[i]; pt(c, 0, 1, 2); c[4] += d; spin(c, 6, 8); }
    for (let i = 0; i < RING; i++) { pt(this.S, i * PRINT, i * PRINT + 1, i * PRINT + 2); this.S[i * PRINT + 3] += d; } for (let i = 0; i < this.n; i++) { const j = i * COLS; pt(this.tab, j, j + 5, j + 1); this.tab[j + 2] += d; } o[0] = this.ex; o[1] = this.ez; spin(o, 0, 1); this.ex = o[0]; this.ez = o[1]; o[0] = this.evx; o[1] = this.evz; spin(o, 0, 1); this.evx = o[0]; this.evz = o[1]; this.final += d; o[0] = this.x; o[1] = this.y; o[2] = this.z; pt(o, 0, 1, 2); this.x = o[0]; this.y = o[1]; this.z = o[2]; this.yaw += d;
  }
  /** Where it all ends: x, z and which way. */
  ends(i: 0 | 1 | 2): number { return this.tab[(this.n - 1) * COLS + i]; }
  velocity(o: Arr): void { const e = 0.02; o[0] = (this.X(Math.min(this.T, this.t + e)) - this.X(Math.max(0, this.t - e))) / (2 * e); o[1] = (this.Z(Math.min(this.T, this.t + e)) - this.Z(Math.max(0, this.t - e))) / (2 * e); }
}

/** Round the corners of a line of floor points and mark it off evenly. */
function smooth(line: number[], round: number) {
  const p: number[] = [], n = line.length / 3; let kept = 0;
  for (let i = 0; i < n; i++) { const x = line[i * 3], y = line[i * 3 + 1], z = line[i * 3 + 2]; if (kept && Math.hypot(x - p[kept * 3 - 3], z - p[kept * 3 - 1]) < 0.02) { if (i === n - 1) { p[kept * 3 - 3] = x; p[kept * 3 - 2] = y; p[kept * 3 - 1] = z; } continue; } p.push(x, y, z); kept++; }
  const q: number[] = [p[0], p[1], p[2]];
  for (let i = 1; i < kept - 1; i++) {
    const a = i * 3 - 3, b = i * 3, c = i * 3 + 3, l = Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]), r = Math.hypot(p[c] - p[b], p[c + 2] - p[b + 2]), bend = Math.abs(wrapPi(Math.atan2(p[c] - p[b], p[c + 2] - p[b + 2]) - Math.atan2(p[b] - p[a], p[b + 2] - p[a + 2]))); if (bend < 0.03) { q.push(p[b], p[b + 1], p[b + 2]); continue; }
    const g = Math.min(round * (0.5 + bend * 0.6), l * 0.5, r * 0.5), e = 9; for (let j = 0; j <= e; j++) { const t = j / e, u = 1 - t; for (let k = 0; k < 3; k++) { const A = p[b + k] + (p[a + k] - p[b + k]) * g / l, C = p[b + k] + (p[c + k] - p[b + k]) * g / r; q.push(u * u * A + 2 * u * t * p[b + k] + t * t * C); } }
  }
  if (kept > 1) q.push(p[kept * 3 - 3], p[kept * 3 - 2], p[kept * 3 - 1]);
  const m = q.length / 3, along = [0]; for (let i = 1; i < m; i++) along.push(along[i - 1] + Math.hypot(q[i * 3] - q[i * 3 - 3], q[i * 3 + 2] - q[i * 3 - 1]));
  const D = along[m - 1], np = Math.max(2, Math.ceil(D / 0.05) + 1), ds = D / (np - 1) || 1e-6, px = new Float64Array(np), py = new Float64Array(np), pz = new Float64Array(np), pa = new Float64Array(np);
  for (let i = 0, j = 0; i < np; i++) { const s = Math.min(D, i * ds); while (j < m - 2 && along[j + 1] < s) j++; const l = along[Math.min(m - 1, j + 1)] - along[j], t = l > 0 ? (s - along[j]) / l : 0, a = j * 3, b = Math.min(m - 1, j + 1) * 3; px[i] = mix(q[a], q[b], t); py[i] = mix(q[a + 1], q[b + 1], t); pz[i] = mix(q[a + 2], q[b + 2], t); }
  for (let i = 0; i < np; i++) { const a = Math.max(0, i - 1), b = Math.min(np - 1, i + 1), g = D > 1e-4 ? Math.atan2(px[b] - px[a], pz[b] - pz[a]) : 0; pa[i] = i ? pa[i - 1] + wrapPi(g - pa[i - 1]) : g; }
  return { px, py, pz, pa, n: np, ds, D };
}
