// What is played. An instrument belongs to a body and not to a hand: a tuba lies
// in a lap and comes up to the lips, a clarinet hangs from them, a case goes
// across two knees. So every frame it is laid there first, against the real
// clothes, and then the hands go to it and stay on it, whatever else goes on.
// And the time a band keeps, which is the one thing they all do at once.
// No three.js here.
import { ARM, B, KNUCKLE, knuckleAt, LEG, legAt } from './bones.ts';
import { BODY, body, has } from './data.ts';
import type { Sculpted } from './model.ts';
import type { Way } from './fit.ts';
import type { Hold } from './mitts.ts';
import { arc, BEND, FOL, FOR, GOAL, PITCH, TWIST, YAW, type HeldKind } from './parts.ts';
import type { Puppet } from './puppet.ts';
import { clamp, glide, mix, qaxis, qmix, qmul, qput, qturn, ramp, type Arr } from './rig.ts';

type V = readonly [number, number, number];
export type Tune = 'tuba' | 'clarinet' | 'case';

// ---- time
/** Seconds to a beat, where in a beat its second half falls, and how many beats into the tune somebody is who starts it. The band plays at 88. */
export const TIME = { beat: 60 / 88, swing: 0.605, from: 0 };
/** Set the time for everybody who has not been given one of their own. */
export function keepTime(beat = 60 / 88, swing = 0.605, from = 0): void { TIME.beat = Math.max(0.2, beat); TIME.swing = clamp(swing, 0.5, 0.75); TIME.from = from; for (const o of PLAYERS) if (from) o.beats = from; }
/** Where the music really is. Whoever is a long way out goes there at once, and whoever is nearly right is helped along so that nobody sees it. */
export function follow(at: number | null, dt: number): void { if (at === null) return; TIME.from = at; for (const o of PLAYERS) { const off = at - o.beats; o.beats = Math.abs(off) > 0.6 ? at : o.beats + off * Math.min(1, dt * 5); } }
/** What goes by the beat, and what is only waiting to. */
export const MUSIC = new Set(['tuba', 'clarinet', 'brushes', 'sing', 'pianoLeft']);
const PLAYERS = new Set<Puppet>(), SEEN = new WeakMap<Puppet, number>(); let turn = 0;
export function keep(p: Puppet, dt: number): void { p.beats += dt / (p.pulse || TIME.beat); SEEN.set(p, ++turn); }
/** Whoever comes in later comes in where the others are. */
export function joinIn(p: Puppet): number { let at = TIME.from; for (const o of PLAYERS) { if (o === p) continue; const n = SEEN.get(o); if (!MUSIC.has(o.actName) || n !== undefined && turn - n > PLAYERS.size * 4 + 8) { PLAYERS.delete(o); continue; } at = o.beats; } PLAYERS.add(p); return at; }
/** Counted in eighths, the second of every two coming late. A whole number is where one begins. */
export const eighth = (b: number): number => { const n = Math.floor(b), f = b - n, s = TIME.swing; return 2 * n + (f < s ? f / s : 1 + (f - s) / (1 - s)); };

// ---- a lap
const ROWS = 10, WAYS = 11, STEP = Math.PI / 12, T = new Float64Array(24), G = new Float64Array(GOAL), M = new Float64Array(12), H0 = new Float64Array(4), H1 = new Float64Array(4);
/** The top of two thighs, clothes and all: how far the cloth is from the bone, along it and round it. Read off the skin once they have sat down. */
class Lap {
  private bones: number[] = []; private near: number[][] = [[], []]; private made: Sculpted | null; /** hip, along, up, across, length: for each */ readonly ax = [new Float64Array(13), new Float64Array(13)] as const; private r = [new Float64Array(ROWS * WAYS), new Float64Array(ROWS * WAYS)] as const; private seat = -1;
  constructor(made: Sculpted | null) {
    this.made = made; if (!made) return; const { skinIndex: I, skinWeight: W, index, runs } = made.lump, seen = new Set<number>(); for (const [from, count] of runs[0][1] ? runs.slice(0, 3) : [runs[3]]) for (let e = from; e < from + count; e++) { const v = index[e]; if (seen.has(v)) continue; seen.add(v); for (const s of [0, 1]) { const a = legAt(s ? 'R' : 'L'); let w = 0; for (let j = 0; j < 4; j++) { const b = I[v * 4 + j]; if (b >= a + LEG.hip && b <= a + LEG.shin) w += W[v * 4 + j]; } if (w > 150) this.near[s].push(v); } }
  }
  /** Where the two of them are now. */
  find(p: Puppet): void {
    const P = p.rig.P; for (const s of [0, 1] as const) { const i = p.rig.legs[s].i, a = (i + 1) * 3, b = (i + 3) * 3, x = this.ax[s]; let dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let ux = -dy * dx, uy = 1 - dy * dy, uz = -dy * dz; const m = Math.hypot(ux, uy, uz) || 1; ux /= m; uy /= m; uz /= m; x.set([P[a], P[a + 1], P[a + 2], dx, dy, dz, ux, uy, uz, uy * dz - uz * dy, uz * dx - ux * dz, ux * dy - uy * dx, l]); }
    if (Math.abs(p.seat - this.seat) > 0.004 && p.turnover >= 1) { this.seat = p.seat; this.read(p); } else if (this.seat < 0) for (const r of this.r) r.fill(p.body.rMid * 1.2 / 1000);
  }
  private read(p: Puppet): void {
    const usual = p.body.rMid * 1.2 / 1000; for (const s of [0, 1] as const) { const r = this.r[s], x = this.ax[s]; r.fill(0); if (this.made) { const { position: P, skinIndex: I, skinWeight: W } = this.made.lump; for (const v of this.near[s]) { let px = 0, py = 0, pz = 0; for (let j = 0; j < 4; j++) { const w = W[v * 4 + j] / 255; if (!w) continue; p.rig.spot(I[v * 4 + j], P[v * 3], P[v * 3 + 1], P[v * 3 + 2], T, 0); px += w * T[0]; py += w * T[1]; pz += w * T[2]; } this.split(s, px, py, pz); if (T[3] < 0.12 || T[3] > 1.04 || Math.abs(T[5]) > STEP * WAYS / 2) continue; const c = Math.min(ROWS - 1, Math.max(0, Math.floor(T[3] * ROWS))) * WAYS + Math.min(WAYS - 1, Math.floor(T[5] / STEP + WAYS / 2)); if (T[4] > r[c]) r[c] = T[4]; } }
      for (let i = 0; i < ROWS; i++) for (let j = 0; j < WAYS; j++) if (!r[i * WAYS + j]) { let best = 99, at = usual; for (let a = 0; a < ROWS; a++) for (let b = 0; b < WAYS; b++) { const e = r[a * WAYS + b]; if (e > 0) { const d = Math.abs(a - i) * 1.5 + Math.abs(b - j); if (d < best) { best = d; at = e; } } } T[8] = at; r[i * WAYS + j] = -at; } for (let i = 0; i < r.length; i++) r[i] = Math.abs(r[i]); }
  }
  /** How far along the bone, how far from it, and round which way. */
  private split(s: 0 | 1, x: number, y: number, z: number): void { const a = this.ax[s], rx = x - a[0], ry = y - a[1], rz = z - a[2], l = a[12], t = (rx * a[3] + ry * a[4] + rz * a[5]) / l, c = clamp(t, 0, 1), ex = rx - a[3] * c * l, ey = ry - a[4] * c * l, ez = rz - a[5] * c * l; T[3] = t; T[4] = Math.hypot(ex, ey, ez); T[5] = Math.atan2(ex * a[9] + ey * a[10] + ez * a[11], ex * a[6] + ey * a[7] + ez * a[8]); }
  /** From a point to the cloth: less than nothing is inside it. */
  gap(s: 0 | 1, x: number, y: number, z: number): number { this.split(s, x, y, z); const r = this.r[s], u = clamp(T[3] * ROWS - 0.5, 0, ROWS - 1.001), v = clamp(T[5] / STEP + WAYS / 2 - 0.5, 0, WAYS - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, c = i * WAYS + j; return T[4] - mix(mix(r[c], r[c + 1], b), mix(r[c + WAYS], r[c + WAYS + 1], b), a); }
}

// ---- hands
/** How a brush lies in a hand: turned this much from straight across it, radians, and this far from there to where the wire ends, meters. */
export const BRUSH = { across: 0.66, end: 0.196 };
interface Take { /** how the fingers go about it */ kind: HeldKind; curl: Hold; /** which part of the hand is there, in millimeters of a hand 190 long: along the fingers, towards the thumb, out of the back; or else */ on?: V; /** the ends of the fingers, bent like this, in degrees: pressed on it from above, or bent right round it so that they look back at the wrist */ press?: Six; round?: Six; /** which way the fingers point and the back of the hand looks, seen by whoever plays it: x their left, y up, z away */ a: V; n: V; /** the elbow: out, up, forward */ e: V }
type Six = readonly [number, number, number, number, number, number];
const TAKES: Record<Tune, readonly [Take, Take] | null> = {
  tuba: [{ kind: 'tool', curl: 'wrap', on: [80, 0, -29], a: [-0.88, 0.12, 0.40], n: [0.41, 0, 0.91], e: [0.86, -0.50, -0.05] }, { kind: 'small', curl: 'key', press: [28, 42, 30, 44, 16, 4], a: [0.93, 0, 0.37], n: [-0.37, 0, 0.93], e: [0.80, -0.58, -0.15] }],
  clarinet: [{ kind: 'small', curl: 'pinch', round: [22, 74, 20, 78, 34, 6], a: [-0.42, 0.16, 0.90], n: [0.90, 0, 0.42], e: [0.66, -0.74, -0.10] }, { kind: 'small', curl: 'pinch', round: [20, 74, 18, 78, 34, 6], a: [0.42, -0.02, 0.90], n: [-0.90, 0, 0.42], e: [0.70, -0.70, -0.15] }],
  case: null,
};
/** Where the end by the mouth waits when it is not being played, from where the mouth would be: left, up, forward. And how far the far end is out in front, playing and waiting. */
const AWAY: Record<Tune, V> = { tuba: [-0.03, -0.03, 0.058], clarinet: [0.02, -0.19, 0.09], case: [0, 0, 0] }, OUT: Record<Tune, V> = { tuba: [0, 0, 0], clarinet: [0.62, 0.34, 0.10], case: [0, 0, 0] };

/** Where their lips are. */
export function mouth(p: Puppet, o: Arr, j = 0, fore = 2.5, rise = 0): void {
  const q = p.body.S / 1000;
  p.on(B.head, 0, 0, p.eye[1] + (p.looks.muY + rise) * q, p.body.headZ / 1000 + (p.looks.muZ + fore) * q, o, j);
}
const heading = (Q: Arr, i: number) => Math.atan2(2 * (Q[i] * Q[i + 2] + Q[i + 3] * Q[i + 1]), 1 - 2 * (Q[i] * Q[i] + Q[i + 1] * Q[i + 1]));

export class Played {
  readonly kind: Tune; readonly at: Readonly<Record<string, V>>; /** Where it is, in the space of the root. */ readonly q = Float64Array.of(0, 0, 0, 1); readonly o = new Float64Array(3);
  /** What each finger does by itself to be touching. */ readonly touch: [number[], number[]] = [[0, 0, 0, 0], [0, 0, 0, 0]]; /** From each thigh to it, meters: less than nothing is in the cloth. */ readonly gaps = new Float64Array(2);
  /** How it lies in each hand, turn and place, and how that hand closes on it. */ readonly rel = [new Float64Array(7), new Float64Array(7)] as const; readonly close: [Arr | null, Arr | null] = [null, null];
  // ---- what an act may move, asked for afresh each frame
  /** Forefinger to little finger of each hand: how much further each is bent at its root than it takes to touch. Less than nothing lifts it. */ readonly press = [new Float64Array(4), new Float64Array(4)] as const; /** How hard they are blowing, 0..1. */ blow = 0; /** Lifted, turned and tipped by this much out of its usual way. */ readonly way = new Float64Array(3); /** Where the end of each brush is on the lid: left, away, off it; and which way it comes in, and how steeply. */ readonly tips = [new Float64Array(5), new Float64Array(5)] as const;
  /** 0 waiting, 1 at the lips. */ up = 0; private lap: Lap; private under: Arr; private lean = Float64Array.of(0.2, 0.07); private on = Float64Array.of(1, 1); private low = 0;
  /** `points`: everything on it that a lap might feel, in its own space, x y z. */
  constructor(kind: Tune, at: Readonly<Record<string, V>>, points: readonly number[], made: Sculpted | null, was: Played | null) {
    this.kind = kind; this.at = at; let foot = 9; for (let i = 1; i < points.length; i += 3) foot = Math.min(foot, points[i]); if (kind === 'case') { const b = at.back?.[2] ?? -0.145, w = 0.2, g: number[] = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) g.push(mix(-w, w, i / 8), foot, mix(b, -b, j / 6)); points = g; } const cell = new Map<string, number>(); for (let i = 0; i < points.length; i += 3) { if (points[i + 1] > foot + 0.2) continue; const k = `${Math.round(points[i] / 0.022)},${Math.round(points[i + 2] / 0.022)}`, b = cell.get(k); if (b === undefined || points[i + 1] < points[b + 1]) cell.set(k, i); } this.under = Float64Array.from([...cell.values()].flatMap(i => [points[i], points[i + 1], points[i + 2]])); this.lap = was?.lap ?? new Lap(made); if (was?.kind === kind) { this.q.set(was.q); this.o.set(was.o); this.gaps.set(was.gaps); this.up = was.up; this.lean.set(was.lean); this.on.set(was.on); this.low = was.low; } this.quiet();
  }
  private quiet() { for (const f of this.press) f.fill(0); this.blow = 0; this.way.fill(0); this.tips[0].set([0.05, 0.10, 0.004, 0.86, 0.27]); this.tips[1].set([-0.045, 0.108, 0.004, 0.90, 0.27]); }
  /** Lay the hands on it. `close` looks at the thing itself, finger by finger. */
  fit(p: Puppet, close: (s: 0 | 1, kind: HeldKind, q: Arr, o: Arr, curl: Hold, way?: Way) => { g: Arr; each: number[] } | null): void {
    const both = TAKES[this.kind]; if (!both) return; for (const s of [0, 1] as const) { const t = both[s], m = p.mitts[s], A = this.at[s ? 'right' : 'left'] ?? [0, 0, 0], r = this.rel[s], q = r.subarray(0, 4), o = r.subarray(4, 7); m.lay(...t.a, ...t.n, T, 0); const want = t.press ?? t.round, g = want && Float64Array.from(want, x => x * Math.PI / 180); if (t.press) m.tool('tips', g!, 0, T, 4); else if (t.round) { m.indexTip(g!, 0, T, 4); m.otherTip(g!, 0, T, 8); for (let i = 0; i < 3; i++) T[4 + i] = (T[4 + i] + T[8 + i]) / 2; } else m.plan(...t.on!, T, 4); qput(T, 0, T[4], T[5], T[6], T, 8); q[0] = -T[0]; q[1] = -T[1]; q[2] = -T[2]; q[3] = T[3]; qput(q, 0, T[8] - A[0], T[9] - A[1], T[10] - A[2], o, 0); const c = close(s, t.kind, q, o, t.curl, want && { seat: false, from: [want[0] - (t.round ? 3 : 10), want[1] - 16, want[2] - (t.round ? 3 : 10), want[3] - 16, want[4] - 30, want[5] - 16], to: [want[0] + (t.round ? 6 : 14), want[1] + 22, want[2] + (t.round ? 6 : 14), want[3] + 22, want[4] + 44, want[5] + 30] }); this.close[s] = c?.g ?? null; this.touch[s] = c ? c.each : [0, 0, 0, 0]; }
  }

  /** The same thing cut coarser, or finer: the hands stay as they were. */
  like(o: Played): void { for (const s of [0, 1] as const) { this.rel[s].set(o.rel[s]); this.close[s] = o.close[s]; this.touch[s] = o.touch[s]; } }

  /** Choose the footprints before interpolating a change of stance. */
  stance(p: Puppet): void {
    if (this.kind === 'clarinet') {
      if (p.mode === 0 && p.pose === 'stand') for (const s of [0, 1]) {
        const l = p.L[s], k = s ? -1 : 1;
        // A wider base under the reed hand. Leave space for the brass.
        l[0] += (s ? -.05 : -.016) * p.u; l[2] += k * .035 * p.u;
        l[3] += k * .14; l[8] += k * .14;
      }
      return;
    }
    if (p.pose !== 'sit') return;
    // Both the case and the tuba need a raised lap. Keep each player's tuck.
    const brass = this.kind === 'tuba', up = brass ? ramp(.38, .5, p.seat) : 1;
    for (const l of p.L) {
      if (!l[7]) continue; // Feet dangling off a high seat.
      l[2] -= .02 * p.u * up; l[4] += (brass ? .31 : .36) * up;
      this.rock(p, l, 0);
    }
  }

  /** Rock the ankle about the ball of this person's foot. */
  rock(p: Puppet, l: Arr, by: number): void {
    const J = p.rig.J, f = B.footL * 3, t = B.toeL * 3;
    const toe = J[t + 1], high = J[f + 1] - toe, long = J[t + 2] - J[f + 2];
    const rest = l[4], tilt = clamp(rest + by, 0, .78);
    if (by) {
      const forward = high * (Math.sin(tilt) - Math.sin(rest)) + long * (Math.cos(rest) - Math.cos(tilt));
      l[0] += Math.sin(l[3]) * forward; l[2] += Math.cos(l[3]) * forward;
    }
    l[1] = toe + high * Math.cos(tilt) + long * Math.sin(tilt);
    l[4] = tilt; l[6] = -tilt;
  }

  /** Nobody plays anything slumped. Added to whatever else the back is doing. */
  body(p: Puppet, C: Arr): void {
    if (this.kind === 'clarinet') { C[FOL] += .05; C[FOR] += .05; return; }
    const brass = this.kind === 'tuba';
    C[FOL] += brass ? .13 : .08; C[FOR] += brass ? .15 : .08;
    if (p.pose !== 'sit') return;
    C[PITCH] += brass ? .13 : .20; C[BEND] -= .05;
    // A heavy horn is pinned across two thighs. Let the eyes and neck turn
    // further than the chest, or the mouthpiece drags it right off one leg.
    if (brass) C[TWIST] = .19 * Math.tanh(C[TWIST] / .19);
  }

  /** Every frame, once the head knows where it is and before the arms do. */
  lay(p: Puppet, dt: number): void {
    const want = MUSIC.has(p.actName) ? 1 : 0; this.up = p.clock - p.placed < 0.05 ? want : clamp(this.up + (want ? dt / 0.9 : -dt / 1.1), 0, 1); const k = glide(0, 1, this.up); p.mind.quietly(); this.low = k;
    if (this.kind === 'case') this.across(p); else {
      this.face(p, k);
      const { P, Q, J } = p.rig, n = B.neck * 3, q = p.body.S / 1000, off = AWAY[this.kind];
      qput(p.F, 0, off[0] * p.u - J[n], p.eye[1] + p.looks.muY * q + off[1] * p.u - J[n + 1],
        (p.body.headZ + p.looks.muZ * p.body.S) / 1000 + off[2] * p.u - J[n + 2], M, 0);
      // The measured landmark is inside the lower lip. A reed enters at
      // the parting above it. A brass cup rests further out on both lips.
      if (this.kind === 'clarinet') mouth(p, M, 3, 8, 13);
      else mouth(p, M, 3, 5, 9);
      for (let i = 0; i < 3; i++) M[i] = mix(P[n + i] + M[i], M[3 + i], k);
      const c = heading(Q, B.chest * 4); if (this.kind === 'tuba') this.inLap(p, mix(p.C[YAW], c, 0.55) + this.way[1]); else { const out = OUT.clarinet; qturn(this.q, 0, mix(c + out[2], heading(Q, B.head * 4), 0.75 * k) + this.way[1], -(mix(out[1], out[0], k) + this.way[0]), this.way[2] - 0.05 * (1 - k)); this.o.set(M.subarray(0, 3)); }
    }
  }
  /** Somebody with a mouthpiece at their lips looks about with their eyes. */
  private face(p: Puppet, k: number): void { const { rig } = p, { Q } = rig, h = B.head * 4; for (let i = 0; i < 4; i++) H0[i] = H1[i] = Q[h + i]; if (k <= 0) return; qturn(T, 0, heading(Q, B.chest * 4) + this.way[1] * 0.6, (this.kind === 'tuba' ? 0.02 : 0.10) - this.way[0] * 0.55, this.way[2] * 0.6); qmix(T, 4, H0, 0, T, 0, 0.88 * k); for (let i = 0; i < 4; i++) H1[i] = T[4 + i]; rig.skull(T, 4); }
  eyes(p: Puppet): void {
    if (this.kind === 'case' || this.low <= 0) return; const { Q } = p.rig, h = B.head * 4; for (const e of [B.eyeL, B.eyeR]) { const i = e * 4; T[0] = -Q[h]; T[1] = -Q[h + 1]; T[2] = -Q[h + 2]; T[3] = Q[h + 3]; qmul(T, 4, T, 0, Q, i); /* in the head */ qmul(T, 8, HEADS.get(p) ?? Q, 0, T, 4); qmul(T, 12, T, 0, T, 8); const s = T[15] < 0 ? -1 : 1, a = 2 * Math.acos(clamp(T[15] * s, -1, 1)), far = a > 0.46 ? 0.46 / a : 1; T[16] = T[17] = T[18] = 0; T[19] = 1; qmix(T, 20, T, 16, T, 12, far); qmul(Q, i, Q, h, T, 20); }
  }
  /** On both thighs, and at the mouth: how far it leans back and to the side is whatever makes that true. */
  private inLap(p: Puppet, yaw: number): void {
    const { lap, under: U, lean: x } = this; lap.find(p); const e = [0, 0], feel = (a: number, b: number) => { qturn(this.q, 0, yaw, -a, this.way[2] - b); e[0] = e[1] = 9; for (let i = 0; i < U.length; i += 3) { qput(this.q, 0, U[i], U[i + 1], U[i + 2], T, 9); for (const s of [0, 1] as const) { const g = lap.gap(s, M[0] + T[9], M[1] + T[10], M[2] + T[11]); if (g < e[s]) e[s] = g; } } };
    for (let n = 0; n < 7; n++) { feel(x[0], x[1]); const l = e[0] + SOFT, r = e[1] + SOFT; if (Math.abs(l) + Math.abs(r) < 2e-4) break; feel(x[0] + 0.004, x[1]); const la = (e[0] + SOFT - l) / 0.004, ra = (e[1] + SOFT - r) / 0.004; feel(x[0], x[1] + 0.004); const lb = (e[0] + SOFT - l) / 0.004, rb = (e[1] + SOFT - r) / 0.004, D = la * rb - lb * ra; if (Math.abs(D) < 1e-4) { x[0] = clamp(x[0] + clamp(-(l + r) / (la + ra || 1), -0.1, 0.1), -0.12, 0.8); continue; } x[0] = clamp(x[0] - clamp((l * rb - r * lb) / D, -0.12, 0.12), -0.12, 0.8); x[1] = clamp(x[1] - clamp((la * r - ra * l) / D, -0.09, 0.09), -0.3, 0.34); }
    feel(x[0], x[1]); this.gaps.set(e); this.o.set(M.subarray(0, 3));
  }
  /** Across the knees, clear of the belt. */
  private across(p: Puppet): void {
    const { lap, under: U, lean: x } = this, u = p.u, b = this.at.back?.[2] ?? -0.145; lap.find(p); const [l, r] = lap.ax, yaw = p.C[YAW], front = p.C[2] + p.belly(p.rig.hip + 0.05 * u) + 0.012 * u, sy = Math.sin(yaw), cy = Math.cos(yaw), far = front - b, cx = p.C[0] + sy * far, cz = p.C[2] + cy * (far - p.C[2]), top = (s: 0 | 1, z: number) => { const a = s ? r : l, t = clamp((z - a[2]) / (a[5] * a[12] || 1), 0.2, 1); let y = a[1] + a[4] * a[12] * t + 0.2; const px = a[0] + a[3] * a[12] * t, pz = a[2] + a[5] * a[12] * t; for (let n = 0; n < 6; n++) y -= lap.gap(s, px, y, pz); return y; };
    const z0 = cz + b * 0.55, z1 = cz - b * 0.55, near = (top(0, z0) + top(1, z0)) / 2, end = (top(0, z1) + top(1, z1)) / 2, pitch = -Math.atan2(end - near, z1 - z0), e = [0, 0], feel = (y: number, roll: number) => { qturn(this.q, 0, yaw, pitch, roll); e[0] = e[1] = 9; for (let i = 0; i < U.length; i += 3) { qput(this.q, 0, U[i], U[i + 1], U[i + 2], T, 9); for (const s of [0, 1] as const) { const g = lap.gap(s, cx + T[9], y + T[10], cz + T[11]); if (g < e[s]) e[s] = g; } } }; let y = (near + end) / 2; x[1] = clamp(x[1], -0.2, 0.2);
    for (let n = 0; n < 6; n++) { feel(y, x[1]); const a = e[0] + SOFT, c = e[1] + SOFT; if (Math.abs(a) + Math.abs(c) < 2e-4) break; y -= clamp((a + c) / 2, -0.05, 0.05); x[1] = clamp(x[1] - clamp((a - c) / 0.3, -0.08, 0.08), -0.2, 0.2); } feel(y, x[1]); this.gaps.set(e); this.o[0] = cx; this.o[1] = y; this.o[2] = cz;
  }

  /** The arm that belongs to it. An act that wants a hand for something else may have it, and gives it back. */
  arm(p: Puppet, s: 0 | 1, g: Arr, dt: number): void {
    const t = TAKES[this.kind], busy = p.Aw[s] > 0 || (t ? !!p.held[s] : !p.held[s]), w = this.on[s] = clamp(this.on[s] + (busy ? -dt / 0.3 : dt / 0.4), 0, 1); if (w <= 0) return;
    if (t) { const r = this.rel[s], c = this.close[s]; T[0] = -r[0]; T[1] = -r[1]; T[2] = -r[2]; T[3] = r[3]; qmul(G, 6, this.q, 0, T, 0); qput(G, 6, r[4], r[5], r[6], T, 4); for (let i = 0; i < 3; i++) G[i] = this.o[i] - T[4 + i] - p.S0[s * 3 + i]; p.dir(s, ...t[s].e, G, 3); if (c) G.set(c, 10); else p.curls(s, G, t[s].curl); }
    else { // A brush: its far end on the lid and the hand behind it, near the body. The handle goes from the crook of the forefinger to the heel of the hand, which is what lets it point where the forearm does.
      const d = this.tips[s], lid = this.at.lid ?? [0, 0.12, 0], k = s ? -1 : 1, lv = Math.cos(d[4]), m = p.mitts[s], len = p.held[s]?.tip ?? 0, L = BRUSH.end, cb = Math.cos(BRUSH.across), sb = Math.sin(BRUSH.across); qput(this.q, 0, d[0], lid[1] + d[2], lid[2] + d[1], T, 0); for (let i = 0; i < 3; i++) T[i] += this.o[i];
      /* the way it points, the back of the hand above it, and across the two */ qput(this.q, 0, -k * Math.cos(d[3]) * lv, -Math.sin(d[4]), Math.sin(d[3]) * lv, M, 0); qput(this.q, 0, k * 0.16, 1, -0.10, M, 3); const v = M[0] * M[3] + M[1] * M[4] + M[2] * M[5]; let l = 0; for (let i = 0; i < 3; i++) { M[3 + i] -= v * M[i]; l += M[3 + i] ** 2; } l = Math.sqrt(l) || 1; const [bx, by, bz] = M, nx = M[3] / l, ny = M[4] / l, nz = M[5] / l, x = [k * (ny * bz - nz * by), k * (nz * bx - nx * bz), k * (nx * by - ny * bx)]; p.dir(s, 0.62, -0.74, -0.25, M, 9);
      for (let i = 0; i < 3; i++) { M[6 + i] = cb * x[i] + sb * M[i]; T[4 + i] = T[i] - L * M[i] + len * (cb * M[i] - sb * x[i]); }
      for (let e = 0; ; e++) { // The wrist may have given way. Then the whole hand moves over, because the wire has to be where the wire is.
        p.touch(s, 1, T[4], T[5], T[6], 'bar', M[6], M[7], M[8], nx, ny, nz, M[9], M[10], M[11], 'wrap', G, 1.0); qput(G, 6, m.c[0], m.c[1], m.c[2], T, 8); const c = [T[8], T[9], T[10]], to = e < 3 ? T : G, at = e < 3 ? 4 : 0; qput(G, 6, m.a[0], m.a[1], m.a[2], T, 8); for (let i = 0; i < 3; i++) M[i] = T[i] - T[4 + i] + c[i] * len - L * (cb * c[i] + sb * T[8 + i]); for (let i = 0; i < 3; i++) to[at + i] += M[i]; if (e === 3) break;
      } }
    if (w >= 1) g.set(G); else arc(g, g, G, glide(0, 1, w));
  }
  /** The act has had its say, and it has been done. What a mouthpiece makes of a mouth. */
  done(p: Puppet): void {
    this.eyes(p); const k = this.low, b = this.blow; if (k > 0 && this.kind === 'tuba') { show(p, 'cheekPuff', k * (0.16 + 0.5 * b)); show(p, 'mouthPucker', 0.42 * k); show(p, 'mouthFunnel', 0.12 * k); pair(p, 'mouthPress', 0.30 * k); pair(p, 'cheekSquint', 0.22 * b * k); } else if (k > 0 && this.kind === 'clarinet') { show(p, 'jawOpen', 0.10 * k); show(p, 'mouthPucker', 0.34 * k); show(p, 'mouthRollLower', 0.45 * k); pair(p, 'mouthDimple', 0.34 * k); pair(p, 'mouthPress', 0.20 * k); show(p, 'cheekPuff', 0.05 * b * k); }
  }
  /** Last of all, one finger at a time: a hand's six angles have only a first finger and the rest. */
  digits(p: Puppet): void {
    const { M: W, Q, P } = p.rig; for (const s of [0, 1] as const) { if (this.on[s] < 1) continue; const m = p.mitts[s], a = m.at, k = knuckleAt(s ? 'R' : 'L'), h = (a + ARM.hand) * 4; for (let f = 0; f < 4; f++) { const x = this.press[s][f] + this.touch[s][f]; if (Math.abs(x) < 1e-4) continue; const one = f ? [k + JOINT[f], k + JOINT[f] + 1, k + JOINT[f] + 2] : [a + ARM.in1, a + ARM.in2, k + KNUCKLE.in3], r = one[0] * 3; qput(Q, h, m.flex[0], m.flex[1], m.flex[2], T, 4); qaxis(T, 0, T[4], T[5], T[6], x);
      for (const b of one) { const i = b * 16; for (let c = 0; c < 4; c++) { const j = i + c * 4, o = c < 3 ? 0 : 1; qput(T, 0, W[j] - o * P[r], W[j + 1] - o * P[r + 1], W[j + 2] - o * P[r + 2], T, 8); for (let e = 0; e < 3; e++) W[j + e] = T[8 + e] + o * P[r + e]; } } } }
    this.quiet();
  }
  /** Before anything asks for anything. */
  head(p: Puppet): void { let h = HEADS.get(p); if (!h) HEADS.set(p, h = new Float64Array(4)); const { Q } = p.rig; for (let i = 0; i < 4; i++) h[i] = Q[B.head * 4 + i]; }
}
/** The first of a finger's three knuckles, but for the forefinger, which has two that count as bones. */
const JOINT = [0, KNUCKLE.mi1, KNUCKLE.ri1, KNUCKLE.li1] as const;
/** On top of what a face is doing. Not everybody has one yet. */
export function show(p: Puppet, name: string, k: number): void { if (!has(BODY)) return; const i = body().unitAt[name]; if (i !== undefined) p.mind.face[i] = clamp(p.mind.face[i] + k, 0, Math.max(1, p.mind.face[i])); }
export const pair = (p: Puppet, name: string, k: number): void => { show(p, name + 'Left', k); show(p, name + 'Right', k); };
/** How far into cloth a heavy thing sinks. */
const SOFT = 0.003;
/** Which way their heads would have been turned. */
const HEADS = new WeakMap<Puppet, Float64Array>();
