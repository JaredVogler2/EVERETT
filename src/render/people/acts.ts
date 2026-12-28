// What people do with themselves. A gesture is a few lines about the back and
// the face, and a few about the hands: where they go, what part touches, and
// when. Times are seconds since it began. Places are given on the body, or in
// arm lengths from the shoulder (out from the body, up, forward), or as the
// point in the world that somebody actually has hold of.
import { eighth, show, TIME } from './band.ts';
import { B } from './bones.ts';
import type { Hold, Tool } from './mitts.ts';
import { arc, BEND, BROW, FOL, FOR, FROWN, GOAL, JAW, LID, LIP, NOD, PITCH, ROLL, SIDE, SMILE, SQUINT, TILT, TURN, TWIST, UPL, UPR, WIDE, WORRY, X, Y, YAW, Z } from './parts.ts';
import type { Puppet } from './puppet.ts';
import { clamp, glide, hump, luck, mix, qput, ramp, type Arr } from './rig.ts';
import { onLeg } from './stances.ts';
import { DRUM_LIFT } from './types.ts';

export interface Move {
  /** Seconds, once through. */ len: number; loop?: boolean; in?: number; out?: number; twoHands?: boolean; /** done with whatever is in the hand */ using?: boolean;
  /** How much of the time the eyes are on the work. */ look?: number; /** when it first touches */ hit?: number; /** 0 when the back should not go after the hand */ stretch?: number;
  body?(p: Puppet, C: Arr, t: number, k: number): void; arms?(p: Puppet, t: number, k: number): void; /** on top of what the face is doing already */ face?(p: Puppet, t: number, k: number): void;
}
type S = 0 | 1;
const TAU = Math.PI * 2, v = new Float64Array(24), w3 = new Float64Array(8), K = new Float64Array(GOAL), sg = (s: S) => s ? -1 : 1;
/** A blow, and the lift before the next one. x runs 0..1 from hit to hit; still for the first moment, because a hand that lands stays landed. */
const bounce = (x: number, stay = 0.14) => { x -= Math.floor(x); return x < stay ? 0 : Math.sin(Math.PI * (x - stay) / (1 - stay)) ** 1.25; };
/** The middle of something in front, where no place was given: metres for a person of 1.7 m, in the root's space. */
const aimAt = (p: Puppet, x: number, y: number, z: number, o: Arr, j = 0) => { if (p.at.on) { o[j] = p.at.p[0]; o[j + 1] = p.at.p[1]; o[j + 2] = p.at.p[2]; return; } const sit = p.pose === 'sit' || p.pose === 'perch' || p.pose === 'drive', u = p.u; o[j] = x * u; o[j + 1] = sit ? p.seat + (y - 0.62) * u : p.pose === 'kneel' || p.pose === 'crouch' ? y * 0.6 * u : y * u; o[j + 2] = sit ? Math.max(z, 0.40) * u : z * u; };
/** From the shoulder to a point, flat along the floor. */
const flat = (p: Puppet, s: S, x: number, z: number, o: Arr, j: number) => { let dx = x - p.S0[s * 3], dz = z - p.S0[s * 3 + 2]; const l = Math.sqrt(dx * dx + dz * dz); if (l < 0.05) { dx = 0; dz = 1; } else { dx /= l; dz /= l; } o[j] = dx; o[j + 1] = 0; o[j + 2] = dz; };
/** touch(), with directions in the gesture frame. */
/** On something flat a hand rests on its heel, the ball of the thumb and the finger ends: the hollow of the palm stays this far off, in metres. */
export const FLAT = 0.019;
const put = (p: Puppet, s: S, w: number, P: Arr, j: number, tool: Tool, ax: number, ay: number, az: number, nx: number, ny: number, nz: number, ex: number, ey: number, ez: number, c: Hold, stiff = 0.9) => { p.dir(s, ax, ay, az, v, 12); p.dir(s, nx, ny, nz, v, 15); p.dir(s, ex, ey, ez, v, 18); p.touch(s, w, P[j], P[j + 1], P[j + 2], tool, v[12], v[13], v[14], v[15], v[16], v[17], v[18], v[19], v[20], c, p.A[s], stiff); };
/** A place on the face, in the millimetres faces are carved in. */
const onFace = (p: Puppet, s: S, x: number, y: number, z: number, o: Arr, j = 0) => { const q = p.body.S / 1000; p.on(B.head, s, x * q, p.eye[1] + y * q, p.body.headZ / 1000 + z * q, o, j); };
/** Two intentions, mixed, for one hand. The first is already in A. */
const between = (p: Puppet, s: S, t: number, second: () => void) => { K.set(p.A[s]); const w = p.Aw[s]; second(); arc(p.A[s], K, p.A[s], t); p.Aw[s] = w; };
const add = (p: Puppet, i: number, x: number) => { p.mind.E[i] += x; };
const pat = (t: number, s: number) => luck(s, Math.floor(t)) ;
// Index, other three fingers, then thumb. The little finger comes up
// against the flared end while the thumb presses on the narrow waist.
const BOBBIN = Float64Array.from([46.25, 62.5, 63, 52.5, 69.25, 45.25], x => x * Math.PI / 180);

// ---- talking hands: eight places a hand goes while somebody explains something
const TALK: readonly (readonly [number, number, number, number, number, number, number, number, number, Hold])[] = [
  [-0.10, -0.62, 0.50, -0.40, 0.05, 0.92, 0.60, 0.75, 0.10, 'cradle'], [0.08, -0.52, 0.62, 0.02, 0.16, 1, 0.20, -0.9, 0.1, 'palm'], [-0.03, -0.46, 0.62, -0.12, 0.28, 0.95, 1, 0.15, 0.1, 'palm'], [0.36, -0.50, 0.44, 0.45, 0.18, 0.85, 0.05, -0.85, -0.3, 'palm'],
  [-0.36, -0.37, 0.30, -0.92, 0.28, 0.12, 0.10, 0.15, 1, 'cradle'], [-0.04, -0.36, 0.58, -0.16, 0.62, 0.75, 0.75, 0.25, -0.45, 'pinch'], [0.12, -0.32, 0.55, 0.1, 0.62, 0.72, 0.55, -0.55, 0.3, 'open'], [0.02, -0.60, 0.56, -0.2, -0.06, 1, 0.45, 0.88, 0, 'rest'],
];
function chat(p: Puppet, t: number, k: number, busy: number): void {
  // Beats come when they come. q: [beat, when it began, how long, ...]
  const q = p.own, key = p.seed + Math.floor(q[9]); if (q[2] === 0) { q[2] = 0.75; q[0] = 0; q[1] = 0; q[9] = Math.floor(p.clock * 7) % 97; }
  while (t > q[1] + q[2]) { q[0]++; q[1] += q[2]; q[2] = 0.55 + 1.25 * luck(key, 40 + q[0]) / (0.6 + busy); }
  const n = q[0], e = glide(0, 0.46, t - q[1]), bob = p.mind.stress * 0.07; for (let i = 0; i < 2; i++) {
    const s = i as S, lead = s === p.h, r = (m: number) => { const x = luck(key, m * 3 + 1), both = luck(key, m * 3 + 2) < 0.42; return lead ? 1 + Math.floor(x * 6.99) : both ? 1 + Math.floor(x * 6.99) : 0; }, a = n ? r(n - 1) : 0, b = r(n), kind = p.mind.rest; void kind;
    const one = (m: number) => { const T = TALK[m], big = 0.75 + 0.3 * k; p.hand(s, 0, T[0], -0.62 + (T[1] + 0.62) * big - bob * (m ? 1 : 0.3), T[2] * (0.9 + 0.1 * big), T[3], T[4] - bob, T[5], T[6], T[7], T[8], 0.42, -0.85, -0.38, T[9]); };
    one(a); if (e > 0) between(p, s, e, () => one(b)); const free = !p.held[s] || p.held[s]!.kind === 'small'; p.Aw[s] = p.env * (free ? (lead ? 1 : 0.85) : 0.25) * Math.min(1, 0.35 + k);
  }
}

/** One of the knuckly, rhythmic things. Lifts off towards the shoulder and upward. */
const lifted = (p: Puppet, s: S, P: Arr, j: number, by: number, up: number) => { const dx = p.S0[s * 3] - P[j], dy = p.S0[s * 3 + 1] - P[j + 1], dz = p.S0[s * 3 + 2] - P[j + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; P[j] += dx / l * by * (1 - up); P[j + 1] += (dy / l * (1 - up) + up) * by; P[j + 2] += dz / l * by * (1 - up); };
const mouthAt = (p: Puppet, s: S, out: number, down: number, fore: number, o: Arr, j = 0) => onFace(p, s, out, p.looks.muY - down, p.looks.muZ + fore, o, j);
/** Low and level, like a desk, or up and facing you, like a board? 0..1 */
const wall = (p: Puppet, P: Arr, j = 0) => { const s = p.h * 3, dy = P[j + 1] - p.S0[s + 1], h = Math.hypot(P[j] - p.S0[s], P[j + 2] - p.S0[s + 2]); return ramp(-0.42, -0.05, dy / Math.hypot(h, dy || 1e-6)); };

/** On one leg to the other side of the room and back, for somebody who is late and a sock short. Each hop: how long, how far to their left, and which way they have turned by the end of it. */
const LATE: readonly (readonly [number, number, number])[] = [[0.9, 0, 0.5], [0.62, 0.35, 1.1], [0.57, 0.37, 1.1], [0.57, 0.37, 1.1], [0.64, 0.30, 0.35], [1.3, 0, -0.5], [0.62, -0.35, -1.1], [0.57, -0.37, -1.1], [0.57, -0.37, -1.1], [0.64, -0.30, -0.4], [1.4, 0, 0.1]], ROUND = LATE.reduce((n, h) => n + h[0], 0);
function lateFor(t: number): { at: number; face: number; air: number; dip: number } {
  let x = Math.max(0, t) % ROUND, i = 0, at = 0, face = LATE[LATE.length - 1][2]; while (x >= LATE[i][0]) { x -= LATE[i][0]; at += LATE[i][1]; face = LATE[i][2]; i++; }
  const [T, by, to] = LATE[i], down = T - 0.14, up = down - 0.25, j = ramp(up, down, x), f = (x - up) / 0.25; return { at: at + by * j, face: mix(face, to, j), air: f > 0 && f < 1 ? 4 * f * (1 - f) : 0, dip: hump(up - 0.24, up + 0.02, x) + 0.8 * hump(down - 0.02, T, x) };
}
/** Up and down on two feet, the way small people wait for things: a few in a row, a look round, and again. Crouch, go, hang there, land, sink. */
const HOP = 0.56;
function hopping(p: Puppet, t: number): { sink: number; air: number; up: number; on: number } {
  let x = t - 0.18, n = 0, many = 3; for (;;) { many = 2 + Math.floor(luck(p.seed, 910 + n) * 3.99); const all = many * HOP, rest = 0.5 + 1.5 * luck(p.seed, 950 + n); if (x < all) break; x -= all; if (x < rest) return { sink: 0, air: 0, up: 0, on: 0 }; x -= rest; n++; }
  if (x < 0) return { sink: glide(-0.18, 0, x), air: 0, up: 0, on: 0.6 }; const i = Math.floor(x / HOP), f = x / HOP - i, big = 0.72 + 0.5 * luck(p.seed, 1000 + n * 9 + i), fly = 0.52, a = (f - 0.20) / fly; const low = f < 0.20 ? 1 - ramp(0.02, 0.20, f) : f > 0.72 ? glide(0.72, 0.90, f) : 0; return { sink: low * (i === many - 1 && f > 0.72 ? 1 - glide(0.86, 1, f) : 1), air: a > 0 && a < 1 ? 4 * a * (1 - a) * big : 0, up: a > 0 && a < 1 ? Math.cos(Math.PI * a) : 0, on: 1 };
}
function bob(p: Puppet, C: Arr, t: number, k: number): void {
  if (p.pose !== 'stand' || p.mode !== 0) return; const u = p.u, e = Math.min(1, k) * ramp(0, 0.2, t), h = hopping(p, t), rise = 0.115 * u * h.air * e, dip = 0.062 * u * h.sink * e; for (let i = 0; i < 2; i++) { const a = p.L[i]; a[1] += rise; a[4] += (0.62 * Math.min(1, h.air * 1.6)) * e; a[6] -= 0.35 * Math.min(1, h.air * 1.6) * e; a[0] += sg(i as S) * 0.012 * u * h.on * e; }
  C[Y] += rise - dip; C[PITCH] += 0.10 * h.sink * e; C[BEND] += (0.10 * h.sink - 0.07 * h.air) * e; C[NOD] += (0.06 * h.sink - 0.10 * h.air) * e; C[UPL] += 0.16 * h.air * e; C[UPR] += 0.16 * h.air * e; add(p, SMILE, 0.75 * k); add(p, SQUINT, 0.3 * k); add(p, BROW, 0.45 * k * h.air); add(p, JAW, 0.22 * k * h.air);
}
function wings(p: Puppet, t: number): void { const h = hopping(p, t); if (p.pose !== 'stand' || p.mode !== 0) return; for (let i = 0; i < 2; i++) { const s = i as S; if (p.held[s]) continue; const lift = 0.85 * h.air + 0.12 * h.on - 0.10 * h.sink; p.hand(s, p.env * (0.25 + 0.75 * h.on), 0.34 + 0.34 * lift, -0.80 + 0.52 * lift, 0.26 - 0.10 * h.sink, 0.55 + 0.3 * lift, -0.62 + 0.7 * lift, 0.35, 0.3, 0.75, -0.25, 0.4, -0.5, -0.75, h.air > 0.15 ? 'open' : 'rest'); } }

const act = (len: number, m: Omit<Move, 'len'>): Move => ({ len, ...m });
export const ACTS: Record<string, Move> = {
  idle: act(0.4, {}),
  // ---- company
  talk: act(3.2, { in: 0.45, out: 0.6, stretch: 0, body(p, C, t, k) { C[BEND] += 0.02 * k; C[TWIST] += 0.05 * k * p.mind.drift(11); }, arms(p, t, k) { chat(p, t, k, p.mind.talking ? 1 : 0.55); } }),
  chat: act(2, { in: 0.6, out: 0.7, stretch: 0, arms(p, t, k) { chat(p, t, k, 1); } }),
  listen: act(3.4, { in: 0.6, out: 0.7, body(p, C, t, k) { const s = p.me.luck(70) < 0.5 ? 1 : -1; C[TILT] += 0.1 * s * k; C[BEND] += 0.035 * k; C[NOD] += (0.03 + 0.075 * hump(0.9, 1.45, t % 2.7) + 0.045 * hump(1.4, 1.9, t % 2.7)) * k; add(p, BROW, 0.25 * k); } }),
  nod: act(1.35, { in: 0.05, out: 0.2, body(p, C, t, k) { const x = Math.max(0, t - 0.14); C[NOD] += k * (-0.05 * hump(0, 0.3, t) + 0.21 * (0.5 - 0.5 * Math.cos(TAU * x * 1.95)) * Math.exp(-1.15 * x)); C[BEND] += 0.02 * k; } }),
  shake: act(1.5, { in: 0.05, out: 0.25, body(p, C, t, k) { const x = Math.max(0, t - 0.08); C[TURN] += k * 0.3 * Math.sin(TAU * x * 1.5) * Math.exp(-0.85 * x); add(p, FROWN, 0.35 * k); add(p, SMILE, -0.2 * k); } }),
  shrug: act(1.5, { in: 0.26, out: 0.42, twoHands: true, stretch: 0, body(p, C, _t, k) { C[UPL] += 0.44 * k; C[UPR] += 0.44 * k; C[TILT] += 0.12 * k * (p.h ? -1 : 1); C[NOD] -= 0.03 * k; add(p, BROW, 0.9 * k); add(p, WORRY, 0.35 * k); add(p, SMILE, -0.3 * k); add(p, LIP, 0.35 * k); }, arms(p, t, k) { const e = hump(-0.1, 1.5, t); for (let i = 0; i < 2; i++) p.hand(i as S, p.env * Math.min(1, k * 1.2), 0.26, -0.60 + 0.03 * e, 0.42, 0.6, 0.02, 0.8, 0.12, -0.95, 0.1, 0.15, -1, -0.25, 'palm'); } }),
  laugh: act(2.5, { in: 0.22, out: 0.7, body(p, C, t, k) { const f = Math.sin(TAU * t * 4.7) * Math.exp(-0.75 * t), back = glide(0.05, 0.4, t) * (1 - glide(1, 1.9, t)); C[BEND] += k * (-0.10 * back + 0.13 * glide(0.9, 1.7, t) + 0.05 * f); C[UPL] += k * (0.10 + 0.07 * f); C[UPR] += k * (0.10 + 0.07 * f); C[NOD] += k * (-0.26 * back + 0.14 * glide(1, 1.8, t) + 0.03 * f); C[TILT] += 0.05 * k; add(p, SMILE, 0.95 * k); add(p, WIDE, 0.4 * k); add(p, JAW, k * (0.52 + 0.16 * f)); add(p, SQUINT, 0.85 * k); add(p, BROW, 0.25 * k); }, arms(p, t, k) { if (p.me.luck(71) < 0.45) return; const s = p.h, y = p.body.waistY / 1000 + 0.05 * p.u; p.on(B.spine, s, -0.01 * p.u, y, p.belly(y) + 0.012, v, 0); put(p, s, p.env * 0.9 * Math.min(1, k), v, 0, 'palm', -0.93, 0.1, 0.2, 0.05, 0.05, 1, 0.7, -0.6, -0.4, 'cradle'); void t; } }),
  sigh: act(2.7, { in: 0.1, out: 0.7, body(p, C, t, k) { const up = glide(0, 0.85, t) * (1 - glide(0.95, 1.6, t)), dn = glide(1, 1.75, t); C[UPL] += k * (0.17 * up - 0.10 * dn); C[UPR] += k * (0.17 * up - 0.10 * dn); C[BEND] += k * (-0.06 * up + 0.09 * dn); C[NOD] += k * (-0.05 * up + 0.13 * dn); add(p, JAW, 0.2 * k * hump(0.7, 1.9, t)); add(p, WORRY, 0.4 * k); add(p, LID, -0.35 * k * dn); } }),
  breathless: act(5, { loop: true, in: 0.55, out: 0.8, twoHands: true, stretch: 0,
    body(p, C, t, k) { const d = double(p, t), b = p.mind.breath, u = p.u, sit = p.pose === 'sit' || p.pose === 'perch'; C[PITCH] += k * mix(-0.02, sit ? 0.34 : 0.62, d); C[BEND] += k * (mix(-0.07, 0.40, d) - 0.055 * b); if (!sit && p.mode === 0) { C[Z] -= 0.17 * u * d * k; C[Y] -= 0.075 * u * d * k; } C[UPL] += k * (0.05 + 0.10 * b + 0.10 * d); C[UPR] += k * (0.05 + 0.10 * b + 0.10 * d); C[NOD] += k * mix(-0.20, 0.16, d) - 0.05 * b * k; add(p, JAW, k * (0.42 + 0.16 * b)); add(p, WORRY, 0.45 * k); add(p, SQUINT, 0.2 * k); if (p.mode === 0) p.mind.quietly(); },
    arms(p, t, k) { const d = double(p, t); if (p.mode !== 0) return; for (let i = 0; i < 2; i++) { const s = i as S; onLeg(p, s, p.A[s], 0.84, -0.05); if (d < 1) { K.set(p.A[s]); if (s === p.h) hip(p, s, 1); else p.hang(s, p.A[s], 0.05, 0.14, 0.3, 0.2, 0.4, 0, 'rest'); arc(p.A[s], p.A[s], K, d); } p.Aw[s] = p.env * Math.min(1, k); p.firm[s] = 0; } } }),
  wave: act(2.5, { in: 0.42, out: 0.6, stretch: 0, body(p, C, t, k) { const s = sg(p.h); C[SIDE] -= 0.05 * s * k; C[UPL + p.h] += 0.12 * k; C[TILT] += 0.04 * s * k; add(p, SMILE, 0.45 * k); add(p, BROW, 0.35 * k); void t; }, arms(p, t, k) { const big = clamp(k, 0.4, 1.6), o = Math.sin(TAU * Math.max(0, t - 0.34) * 2.25) * ramp(0.3, 0.6, t), high = ramp(1.05, 1.5, big); p.hand(p.h, p.env, 0.30 + 0.10 * o * big - 0.1 * high, 0.26 + 0.55 * high, 0.36 - 0.1 * high, 0.10 + 0.42 * o * big, 1, 0.10, 0.12 * o, 0.12, -1, 0.75, -0.7, 0.05, 'open'); } }),
  point: act(2.3, { in: 0.34, out: 0.5, look: 0.9, hit: 0.5, body(p, C, _t, k) { add(p, BROW, 0.2 * k); void C; }, arms(p, t) {
    const s = p.h, i = s * 3, S0 = p.S0; let dx = 0.1 * sg(s), dy = 0.02, dz = 1, far = 9; const T = p.at.on ? p.at.p : p.look.on ? p.look.p : null; if (T) { dx = T[0] - S0[i]; dy = T[1] - S0[i + 1]; dz = T[2] - S0[i + 2]; far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= far; dy /= far; dz /= far; }
    const near = far < p.arm * 1.62 && p.at.on, r = near ? far : p.arm * 1.30, e = glide(0.12, 0.52, t), q = mix(0.62, 1, e); v[0] = S0[i] + dx * r * q; v[1] = S0[i + 1] + dy * r * q - 0.05 * p.u * (1 - e); v[2] = S0[i + 2] + dz * r * q; p.touch(s, p.env, v[0], v[1], v[2], 'tip', dx, dy + 0.03, dz, dx * -dy * 0.6 + 0.25 * sg(s), 1, dz * -dy * 0.6, sg(s) * 0.6, -0.8, -0.2, 'point'); if (!near) p.firm[s] = 0; } }),
  beckon: act(2, { in: 0.36, out: 0.5, stretch: 0, body(p, C, t, k) { C[NOD] -= 0.05 * k * Math.sin(TAU * 1.7 * t); add(p, BROW, 0.4 * k); }, arms(p, t) { const o = 0.5 - 0.5 * Math.cos(TAU * 1.75 * Math.max(0, t - 0.3)), s = p.h; p.hand(s, p.env, 0.04, -0.27 + 0.03 * o, 0.62 - 0.09 * o, -0.08, 0.62 + 0.35 * o, 0.72 - 0.3 * o, 0.12, -0.7, 0.7, 0.4, -0.9, -0.2, 'palm'); const g = p.A[s]; if (!p.held[s]) for (let i = 10; i < 14; i++) g[i] += 0.95 * o * p.env; } }),
  palm: act(2.4, { in: .42, out: .5, look: .25, hit: .5,
    arms(p) {
      const s = p.h;
      if (p.at.on) {
        aimAt(p, 0, 0, 0, v);
        flat(p, s, v[0], v[2], v, 3);
      } else {
        // A seated collector reaches up to the standing passenger.
        const seated = p.pose === 'sit';
        p.dir(s, (seated ? -.36 : -.12) * p.arm, (seated ? .12 : -.45) * p.arm, .98 * p.arm, v, 0);
        for (let i = 0; i < 3; i++) v[i] += p.S0[s * 3 + i];
        p.dir(s, -.15, 0, 1, v, 3);
      }
      v[1] += .004 * p.mind.drift(13);
      p.touch(s, p.env, v[0], v[1], v[2], 'palm', v[3], .06, v[5], 0, -1, 0, sg(s) * .35, -1, -.2, 'palm');
    },
  }),
  signal: act(2.8, { in: 0.34, out: 0.5, stretch: 0, body(p, C, _t, k) { C[UPL + p.h] += 0.06 * k; C[BEND] -= 0.02 * k; add(p, BROW, 0.3 * k); }, arms(p, t) { const e = glide(0.1, 0.4, t), s = p.h; p.hand(s, p.env, 0.06, -0.06 + 0.10 * e, 0.62 + 0.18 * e, 0, 1, 0.10, 0.06, 0.12, -1, 0.5, -0.85, 0, 'open'); } }),
  clap: act(2.8, { in: 0.36, out: 0.5, twoHands: true, stretch: 0, body(p, C, t, k) { C[BEND] += 0.02 * k * Math.sin(TAU * 3.3 * t); add(p, SMILE, 0.6 * k); add(p, SQUINT, 0.3 * k); }, arms(p, t, k) { const x = bounce(Math.max(0, t - 0.4) * 3.3, 0.16), gap = t < 0.4 ? 1 : x; for (let i = 0; i < 2; i++) { const s = i as S, q = sg(s); p.on(B.chest, 0, 0, p.rig.J[B.chest * 3 + 1] + 0.05 * p.u, p.belly(p.body.bustY / 1000) + 0.20 * p.u, v, 0); v[0] += q * (0.004 + (0.065 + 0.03 * k) * gap) * p.u; v[1] += (s === p.h ? 0.01 : -0.012) * p.u; put(p, s, p.env, v, 0, 'palm', -0.18, 0.62, 0.72, 1, s === p.h ? 0.3 : -0.35, 0, 0.75, -0.75, -0.1, 'palm'); p.firm[s] = 0; } } }),
  tap: act(1.7, { in: 0.42, out: 0.45, look: 0.6, hit: 0.5, arms(p, t) { const s = p.h, x = Math.max(0, t - 0.5) * 2.9, on = p.actLoop ? (x % 5.4 < 3 ? 1 : 0) : x < 3 ? 1 : 0, f = p.actLoop ? x % 5.4 : x; aimAt(p, 0.08 * sg(s), 1.02, 0.44, v); const w = wall(p, v); lifted(p, s, v, 0, (t < 0.5 ? 0.05 * (1 - glide(0.3, 0.5, t)) : on ? 0.045 * bounce(f, 0.22) : 0.03 * hump(3, 5.4, f)) * p.u, 1 - w * 0.8); flat(p, s, v[0], v[2], v, 3); p.touch(s, p.env, v[0], v[1], v[2], 'tip', v[3], mix(-0.5, 0.12, w), v[5], v[3] * -0.3 * w + 0.2 * sg(s), 1, v[5] * -0.3 * w, sg(s) * 0.6, -0.8, -0.2, 'press'); } }),
  watch: act(2.1, { in: 0.42, out: 0.5, look: 0, body(p, C, t, k) { if (p.actLoop) { C[BEND] += 0.03 * k; C[TILT] += 0.03 * k * p.mind.drift(12); return; } C[NOD] += 0.38 * k; add(p, BROW, 0.2 * k); void t; }, stretch: 0, arms(p) { if (p.actLoop) return; const s = p.o; p.hand(s, p.held[s] ? 0 : p.env, -0.34, -0.38, 0.50, -0.93, 0.18, 0.2, 0.05, 0.85, 0.5, 0.75, -0.65, 0.1, 'loose'); } }),
  fold: act(4, { loop: true, in: 0.7, out: 0.75, twoHands: true, stretch: 0, body(p, C, _t, k) { C[BEND] += 0.03 * k; C[UPL] += 0.04 * k; C[UPR] += 0.04 * k; C[FOL] += 0.10 * k; C[FOR] += 0.10 * k; }, arms(p) {
    const u = p.u, J = p.rig.J, el = J[(B.clavL + 2) * 3 + 1] - p.rig.arms[0].l1 * 0.95, sx = J[(B.clavL + 2) * 3], z = p.belly(el + 0.03 * u) + p.body.bust / 1000 * 0.7; for (let i = 0; i < 2; i++) { const s = i as S; if (p.held[s]) continue; if (s === p.h) { p.on(B.chest, s, -sx * 0.62, el + 0.055 * u, z * 0.80, v, 0); put(p, s, p.env, v, 0, 'palm', -0.93, 0.16, -0.18, 0.12, 0.35, 0.95, 0.62, -0.78, 0.02, 'cradle', 1.1); } else { p.on(B.chest, s, -sx * 0.66, el + 0.085 * u, z + 0.052 * u, v, 0); put(p, s, p.env, v, 0, 'palm', -0.95, 0.22, -0.22, 0.05, 0.5, 0.9, 0.62, -0.78, 0.1, 'cradle', 1.1); } p.firm[s] = 0; } } }),
  hips: act(3.4, { loop: true, in: 0.6, out: 0.65, twoHands: true, stretch: 0, body(p, C, _t, k) { C[BEND] -= 0.03 * k; C[UPL] += 0.05 * k; C[UPR] += 0.05 * k; C[FOL] -= 0.08 * k; C[FOR] -= 0.08 * k; }, arms(p) { for (let i = 0; i < 2; i++) if (!p.held[i]) hip(p, i as S, p.env); } }),
  hide: act(3.6, { loop: true, in: 0.6, out: 0.6, twoHands: true, stretch: 0, body(p, C, t, k) { const sit = p.pose === 'sit' || p.pose === 'perch'; if (sit) { C[BEND] += 0.10 * k; C[FOL] += 0.12 * k; C[FOR] += 0.12 * k; } else { C[SIDE] += 0.03 * k * Math.sin(t * 2.1); C[FOL] -= 0.12 * k; C[FOR] -= 0.12 * k; p.lift = Math.max(p.lift, 0.018 * p.u * k * (0.5 - 0.5 * Math.cos(t * 2.1))); } C[TILT] += 0.05 * k * Math.sin(t * 0.7); C[NOD] -= 0.03 * k; add(p, BROW, 0.75 * k); add(p, SMILE, 0.35 * k); add(p, LID, 0.3 * k); add(p, LIP, 0.1 * k); }, arms(p, t) { const u = p.u, sit = p.pose === 'sit' || p.pose === 'perch', J = p.rig.J, P = p.rig.P; for (let i = 0; i < 2; i++) { const s = i as S; if (sit) { const l = p.rig.legs[s].i, a = (l + 1) * 3, b = (l + 3) * 3; v[0] = sg(s) * 0.07 * u; v[1] = Math.max(P[a + 1], P[b + 1]) + p.body.rMid / 1000 + 0.085 * u; v[2] = mix(P[a + 2], P[b + 2], 0.62); put(p, s, p.env, v, 0, 'palm', -0.55, -0.12, 0.8, 0.25, 0.95, 0.1, 0.9, -0.4, -0.3, 'cradle'); } else { const y = J[B.hipL * 3 + 1] + 0.03 * u; p.on(B.hips, s, 0.035 * u, y, p.back(y) - 0.05 * u, v, 0); put(p, s, p.env, v, 0, 'palm', -0.7, -0.5, -0.1, 0.35, 0.1, 0.95, 0.8, -0.3, -0.6, 'cradle'); } p.firm[s] = 0; } void t; } }),
  // ---- things passing between people
  give: act(2, { in: 0.5, out: 0.55, using: true, look: 0.5, hit: 0.62, body(p, C, t, k) { C[BEND] += 0.05 * k * glide(0.1, 0.6, t); add(p, SMILE, 0.15 * k); }, arms(p, t) { handOver(p, t, 0.62, 'palm', 'palm', true); } }),
  put: act(1.8, { in: 0.45, out: 0.5, using: true, look: 1, hit: 0.6, arms(p, t) { const s = p.h; aimAt(p, 0.1 * sg(s), 1.0, 0.42, v); const off = 0.09 * p.u * (1 - glide(0.25, 0.6, t)) + 0.10 * p.u * glide(0.9, 1.3, t); v[1] += off; v[2] -= off * 0.4; flat(p, s, v[0], v[2], v, 3); p.touch(s, p.env, v[0], v[1], v[2], 'pinch', v[3], -0.35, v[5], 0.35 * sg(s), 1, 0, sg(s) * 0.6, -0.8, -0.2, t < 0.85 ? 'pinch' : 'open'); } }),
  // A coin has just landed. Keep the open palm under it as the wrist
  // comes in. The fare is put away at half time, with the hand still low.
  accept: act(1.6, { in: 0, out: .62, using: true, look: .4, hit: .48, stretch: 0,
    arms(p, t) {
      const s = p.h, back = glide(.11, .8, t), seated = p.pose === 'sit';
      p.hand(s, p.env, mix(seated ? -.36 : -.12, -.06, back), mix(seated ? .12 : -.45, seated ? -.42 : -.67, back), .84 - .47 * back,
        -.15 - .44 * back, .06, 1, 0, -1, 0, .35, -1, -.2, 'palm');
    },
  }),
  take: act(1.8, { in: 0.5, out: 0.5, look: 1, hit: 0.6, arms(p, t) { const s = p.h, e = glide(0.8, 1.3, t); aimAt(p, 0.06 * sg(s), 1.05, 0.5, v); flat(p, s, v[0], v[2], v, 3); const close = glide(0.52, 0.72, t); p.touch(s, p.env, v[0], v[1], v[2], 'pinch', v[3], -0.08, v[5], 0.95 * sg(s), 0.45, 0, sg(s) * 0.5, -0.85, -0.2, 'pinch', p.A[s], 0.66); if (!p.held[s] && close < 1) { const g = p.A[s]; for (let i = 10; i < GOAL; i++) g[i] *= mix(0.42, 1, close); } if (e > 0) between(p, s, e, () => p.hand(s, p.env, -0.06, -0.52, 0.50, -0.25, 0.12, 0.95, 0.85, 0.35, 0, 0.45, -0.85, -0.3, 'pinch')); } }),
  pull: act(2.1, { in: 0.46, out: 0.5, look: 0.7, hit: 0.5, body(p, C, t, k) { const x = tug(p, t); C[PITCH] -= 0.05 * k * x; C[Y] -= 0.02 * p.u * k * x; add(p, FROWN, 0.15 * k * x); }, arms(p, t) { const s = p.h; aimAt(p, 0.08 * sg(s), 1.25, 0.48, v); const high = ramp(-0.05, 0.25, (v[1] - p.S0[s * 3 + 1]) / p.arm), x = tug(p, t) * 0.17 * p.u; flat(p, s, v[0], v[2], v, 3); v[1] -= x * mix(0.15, 1, high); v[0] -= v[3] * x * (1 - high * 0.9); v[2] -= v[5] * x * (1 - high * 0.9); p.touch(s, p.env, v[0], v[1], v[2], 'grip', mix(v[3], -0.3 * sg(s), high), high * 0.25, mix(v[5], 0.8, high), mix(0.55, 0.95, high) * sg(s), mix(0.85, 0.1, high), -0.1, sg(s) * 0.55, -0.85, -0.1, 'wrap'); } }),
  push: act(2.4, { in: 0.5, out: 0.55, twoHands: true, look: 0.8, hit: 0.5, body(p, C, t, k) { const e = glide(0.5, 1, t); C[PITCH] += 0.13 * k * e; C[Z] += 0.03 * p.u * k * e; add(p, FROWN, 0.25 * k); }, arms(p) { aimAt(p, 0, 1.2, 0.55, v); for (let i = 0; i < 2; i++) { const s = i as S; v[3] = v[0] + sg(s) * 0.085 * p.u; v[4] = v[1]; v[5] = v[2]; p.settleOn(s, p.env, v, 3, p.A[s]); p.Aw[s] = p.env; p.firm[s] = 1; } } }),
  press: act(2.2, { in: 0.45, out: 0.5, look: 0.9, hit: 0.5, twoHands: true, arms(p) { aimAt(p, 0, 0.98, 0.42, v); for (let i = 0; i < 2; i++) { const s = i as S; v[3] = v[0] + sg(s) * 0.075 * p.u; v[4] = v[1]; v[5] = v[2]; p.settleOn(s, p.env, v, 3, p.A[s], 'palm', 'flat'); p.Aw[s] = p.env; p.firm[s] = 1; } } }),
  hold: act(2.6, { in: 0.45, out: 0.5, look: 0.35, hit: 0.5, arms(p) { const s = p.h; aimAt(p, 0.12 * sg(s), 1.02, 0.45, v); p.settleOn(s, p.env, v, 0, p.A[s], 'palm', 'cradle'); p.Aw[s] = p.env; p.firm[s] = 1; } }),
  carry: act(3, { loop: true, in: 0.6, out: 0.6, twoHands: true, look: 0.3, hit: 0.6, body(p, C, _t, k) { C[PITCH] -= 0.05 * k; C[UPL] -= 0.04 * k; C[UPR] -= 0.04 * k; }, arms(p) { const l = p.load, h = p.held[0]?.kind === 'box' ? p.held[0] : p.held[1]?.kind === 'box' ? p.held[1] : null; if (l) { for (let i = 0; i < 2; i++) { const s = i as S; v[3] = l[s ? 0 : 1] + sg(s) * FLAT * p.u; v[4] = l[2]; v[5] = l[3]; put(p, s, p.env, v, 3, 'palm', -0.2, 0.04, 1, 1, 0, 0.2, 0.8, -0.6, -0.35, 'flat', 1.05); p.A[s][14] -= 0.32; } return; } if (h && !p.at.on) return; aimAt(p, 0, 0.98, 0.40, v); for (let i = 0; i < 2; i++) { const s = i as S; v[3] = v[0] + sg(s) * (h ? h.half : 0.17 * p.u); v[4] = v[1]; v[5] = v[2]; put(p, s, p.env, v, 3, 'palm', -0.35, 0.15, 0.9, 0.55, -0.85, 0, 0.5, -0.8, -0.3, 'cradle'); } } }),
  light: act(2.8, { in: 0.55, out: 0.6, twoHands: true, look: 1, hit: 0.6, arms(p, t) { aimAt(p, 0, 1.35, 0.42, v); const s = p.h, o = p.o; put(p, s, p.env, v, 0, 'pinch', -0.35, 0.45, 0.8, 0.75, 0.3, -0.2, 0.6, -0.8, -0.1, 'pinch'); v[3] = v[0] + sg(o) * 0.075 * p.u; v[4] = v[1] - 0.03 * p.u; v[5] = v[2]; put(p, o, p.env, v, 3, 'palm', -0.2, 0.6, 0.75, 1, 0, 0.1, 0.6, -0.8, -0.1, 'cradle'); void t; } }),
  turn: act(1.9, { in: 0.45, out: 0.5, look: 1, hit: 0.5, arms(p, t) { const s = p.h, a = (0.9 - 1.7 * glide(0.62, 1.15, t)) * sg(s); aimAt(p, 0.08 * sg(s), 1.05, 0.46, v); flat(p, s, v[0], v[2], v, 3); const sx = v[5], sz = -v[3]; p.touch(s, p.env, v[0], v[1], v[2], 'pinch', v[3], 0.12, v[5], sx * Math.sin(a), Math.cos(a), sz * Math.sin(a), sg(s) * 0.6, -0.85, -0.1, 'pinch'); } }),
  wind: act(2.6, { in: 0.5, out: 0.55, twoHands: true, look: 0.9, hit: 0.55, stretch: 1, arms(p, t) { const s = p.h, o = p.o, x = (Math.max(0, t - 0.55) * 1.9) % 1, a = mix(-0.75, 0.85, x < 0.62 ? glide(0, 0.62, x) : 1 - glide(0.62, 1, x)); if (p.at.on) aimAt(p, 0, 0, 0, v); else { v[0] = 0; v[1] = (p.S0[1] + p.S0[4]) / 2 - 0.5 * p.arm; v[2] = (p.S0[2] + p.S0[5]) / 2 + 0.55 * p.arm; } put(p, s, p.env, v, 0, 'pinch', -0.85, 0.15, 0.5, 0.35 * Math.cos(a) - 0.2 * Math.sin(a), Math.cos(a), -Math.sin(a) * 0.9, 0.7, -0.75, -0.2, 'pinch'); v[3] = v[0] + sg(o) * 0.05 * p.u; v[4] = v[1] - 0.012 * p.u; v[5] = v[2]; put(p, o, p.env, v, 3, 'palm', -0.55, 0.25, 0.8, 0.7, -0.65, -0.1, 0.6, -0.85, -0.2, 'cradle'); } }),
  look: act(2.2, { in: 0.5, out: 0.6, look: 1, hit: 2, body(p, C, _t, k) { if (p.at.on) C[BEND] += 0.07 * k; else p.mind.glance(); add(p, BROW, 0.12 * k); } }),
  answer: act(3, { in: 0.55, out: 0.55, using: true, stretch: 0, body(p, C, _t, k) { C[TILT] += 0.08 * k * sg(p.h); }, arms(p) { const s = p.h; onFace(p, s, p.looks.skW + 16, -16, 6, v); put(p, s, p.env, v, 0, 'palm', -0.12, 0.85, -0.25, 1, 0.1, 0.1, 0.55, -0.8, 0.35, 'cradle'); p.firm[s] = 0; } }),
  // ---- work
  fairCrank: act(3.4, {
    loop: true, twoHands: true, look: .4,
    body(p, C, _t, k) {
      const low = clamp((.92 - p.at.p[1]) / .3, 0, 1);
      C[PITCH] += (.36 + .15 * low) * k;
      C[BEND] += (.16 + .14 * low) * k;
      C[Y] -= .13 * p.u * (.65 + .45 * low) * k;
      C[Z] += .04 * k;
    },
    arms(p) {
      aimAt(p, -.12, .77, .58, v);
      // Let the elbow fall as she turns her palm in. Lead with the index
      // finger, just short of the steel, and curl the others underneath.
      p.touch(1, 1, v[0] - .0095, v[1] - .0138, v[2] - .0058, 'grip',
        .464, -.803, .375, -.86, -.509, -.027, -1, -.22, .52, 'wrap');
      p.A[1].set(BOBBIN, 10);
      p.touch(0, 1, .24, 1.002, .80, 'tips', -.10, -.20, 1, 0, 1, 0, .8, -.33, -.56, 'palm');
    },
  }),
  crank: act(3.4, { loop: true, in: 0.45, out: 0.5, look: 0.6, hit: 0.5, body(p, C, t, k) { const a = TAU * 0.95 * Math.max(0, t - 0.5); C[PITCH] += k * (0.05 + 0.045 * Math.sin(a)); C[TWIST] += 0.05 * k * Math.sin(a) * sg(p.h) * -1; C[Y] -= 0.012 * p.u * k * (0.5 - 0.5 * Math.cos(a)); }, arms(p, t) { const s = p.h, a = TAU * 0.95 * Math.max(0, t - 0.5), r = 0.115 * p.u; aimAt(p, 0.13 * sg(s), 1.08, 0.45, v); v[1] += r * (Math.cos(a) - 1); v[2] += r * Math.sin(a); put(p, s, p.env, v, 0, 'grip', -0.12, -0.08 - 0.2 * Math.cos(a), 1, 0.18, 0.98, 0.1, 0.6, -0.8, -0.2, 'wrap'); } }),
  write: act(3.2, { loop: true, in: 0.5, out: 0.55, using: true, look: 0.88, hit: 0.55, body(p, C, _t, k) { if (!p.at.on || wall(p, p.at.p) < 0.5) C[BEND] += 0.10 * k; }, arms(p, t) {
    const s = p.h, o = p.o, u = p.u, x = Math.max(0, t - 0.55), line = 2.7, q = (x % line) / line, go = q < 0.86 ? q / 0.86 : 1 - glide(0.86, 1, q), n = Math.floor(x / line) % 6, sit = p.pose === 'sit' || p.pose === 'perch'; let pad = false; if (!p.at.on && !sit) { pad = true; p.hand(o, p.env, -0.20, -0.56, 0.56, -0.72, 0.12, 0.65, 0.12, -0.95, 0.2, 0.5, -0.85, -0.3, 'palm'); v[0] = p.S0[o * 3] + p.A[o][0]; v[1] = p.S0[o * 3 + 1] + p.A[o][1]; v[2] = p.S0[o * 3 + 2] + p.A[o][2]; v[0] -= sg(o) * 0.075 * u; v[1] += 0.035 * u; v[2] += 0.05 * u; } else aimAt(p, 0.05 * sg(s), 1.0, 0.42, v);
    const w = wall(p, v), wide = pad ? 0.03 : mix(0.055, 0.11, w), lift = q > 0.86 ? 0.02 * hump(0.86, 1, q) : 0.0022 * Math.max(0, Math.sin(x * 21)); v[0] -= (mix(-wide, wide, go) + 0.0022 * Math.sin(x * 26)) * u; const down = (-0.0035 * Math.sin(x * 23) - 0.011 * n + 0.02) * u * (pad ? 0.4 : 1); v[1] += mix(lift, down, w); v[2] += mix(down, -lift, w);
    put(p, s, p.env, v, 0, p.held[s]?.kind === 'pen' ? 'pen' : 'pinch', mix(-0.42, -0.22, w), mix(-0.30, 0.62, w), mix(0.85, 0.72, w), mix(0.5, 0.55, w), mix(0.85, 0.15, w), mix(0.1, -0.8, w), 0.75, -0.62, -0.2, 'pinch'); if (!pad && w < 0.5) { v[3] = v[0] * 0 + p.at.p[0] * (p.at.on ? 1 : 0) + sg(o) * 0.13 * u; v[4] = p.at.on ? p.at.p[1] : v[1]; v[5] = (p.at.on ? p.at.p[2] : v[2]) - 0.03 * u; put(p, o, p.env, v, 3, 'palm', -0.7, -0.05, 0.7, 0.15, 1, 0, 0.8, -0.5, -0.3, 'palm'); } } }),
  type: act(3, { loop: true, in: 0.5, out: 0.5, twoHands: true, look: 0.65, hit: 0.5, body(p, C, _t, k) { C[BEND] += 0.05 * k; }, arms(p, t) { aimAt(p, 0, 0.98, 0.42, v); for (let i = 0; i < 2; i++) { const s = i as S, r = t * 7.3 + i * 0.5, n = Math.floor(r), f = r - n, hit = luck(p.seed + i, n) < 0.72 ? 1 : 0, w = luck(p.seed + i, n + 500) - 0.5; v[3] = v[0] + sg(s) * (0.075 + 0.03 * w) * p.u; v[4] = v[1] + (0.004 + 0.012 * hit * bounce(f, 0.4)) * p.u; v[5] = v[2] + 0.018 * (luck(p.seed + i, n + 900) - 0.5) * p.u; put(p, s, p.env, v, 3, 'tips', -0.22, -0.25, 0.95, 0.2, 0.97, 0.15, 0.6, -0.8, -0.3, 'claw'); const g = p.A[s]; if (luck(p.seed + i, n + 70) < 0.5) g[10] += 0.22 * bounce(f, 0.4); else g[12] += 0.22 * bounce(f, 0.4); } } }),
  hammer: act(3.2, { loop: true, in: 0.45, out: 0.5, using: true, look: 0.95, hit: 0.62, body(p, C, t, k) { const x = strike(t); C[BEND] += k * (0.10 - 0.05 * x); C[TWIST] += 0.07 * k * x * sg(p.o); C[UPL + p.h] += 0.12 * k * x; add(p, SQUINT, 0.25 * k); }, arms(p, t) { const s = p.h, o = p.o, u = p.u, x = strike(t), tool = p.held[s]?.kind === 'tool'; aimAt(p, 0.02 * sg(s), 0.98, 0.42, v); v[3] = v[0] + sg(o) * 0.13 * u; v[4] = v[1]; v[5] = v[2] - 0.02 * u; const a = x * 1.15; v[1] += 0.24 * u * x; v[2] -= 0.10 * u * x; put(p, s, p.env, v, 0, tool ? 'bar' : 'edge', -0.12, tool ? -Math.cos(a) * 0.95 : -0.25 + 0.7 * x, tool ? 0.3 + Math.sin(a) * 0.8 : 0.95 - 0.35 * x, 1, 0.05, 0.1, 0.65, -0.55, -0.6, tool ? 'wrap' : 'fist', 1.15); p.settleOn(o, p.env, v, 3, p.A[o], 'pinch', 'pinch'); p.Aw[o] = p.env * (p.held[o] ? 0.2 : 1); p.firm[o] = 1; } }),
  wrench: act(3.4, { loop: true, in: 0.5, out: 0.5, using: true, look: 0.95, hit: 0.55, body(p, C, t, k) { const x = heave(t); C[PITCH] += 0.05 * k; C[TWIST] += 0.10 * k * (0.5 - x) * sg(p.h); C[BEND] += 0.05 * k * x; add(p, FROWN, 0.35 * k * x); add(p, SQUINT, 0.3 * k * x); }, arms(p, t) {
    const s = p.h, o = p.o, u = p.u, h = p.held[s], x = heave(t), tool = h?.kind === 'tool', len = tool ? h!.tip : 0; aimAt(p, 0.02 * sg(s), 1.1, 0.46, v); const low = v[1] < p.S0[s * 3 + 1] - 0.44 * u, a = mix(-0.35, 0.5, x), sa = Math.sin(a), ca = Math.cos(a); v[3] = v[0] + sg(o) * 0.11 * u; v[4] = v[1] - 0.03 * u; v[5] = v[2] - 0.01; void len;
    // The handle lies in the plane the nut turns in: flat on a bench, upright on the side of a machine.
    if (!tool) put(p, s, p.env, v, 0, 'grip', -0.35, 0.25 + 0.3 * sa, 0.8, 0.7 * ca, 0.75, -0.3 + 0.3 * sa, 0.65, -0.75, -0.2, 'wrap'); else if (low) put(p, s, p.env, v, 0, 'bar', -0.75 * ca + 0.5 * sa, -0.05, 0.45 + 0.6 * sa, 0.05, 1, 0, 0.8, -0.5, -0.35, 'wrap', 1.1); else put(p, s, p.env, v, 0, 'bar', -0.55, -0.55 * sa + 0.1, 0.62, 0.35, 0.2, -0.95, 0.85, -0.45, -0.1, 'wrap', 1.1); p.settleOn(o, p.env, v, 3, p.A[o], 'palm', 'cradle'); p.Aw[o] = p.env * (p.held[o] ? 0.2 : 1); p.firm[o] = 1; } }),
  sand: act(3, { loop: true, in: 0.45, out: 0.5, using: true, look: 0.85, hit: 0.5, body(p, C, t, k) { const f = Math.sin(TAU * 1.3 * Math.max(0, t - 0.5)); C[PITCH] += k * (0.07 + 0.035 * f); C[TWIST] += 0.05 * k * f * sg(p.h); }, arms(p, t) { const s = p.h, o = p.o, u = p.u, f = Math.sin(TAU * 1.3 * Math.max(0, t - 0.5)) * 0.105 * u; aimAt(p, 0.04 * sg(s), 0.96, 0.44, v); const w = wall(p, v); v[3] = v[0] + sg(o) * 0.17 * u; v[4] = v[1]; v[5] = v[2] - 0.05 * u * (1 - w); v[0] += f * 0.35 * sg(s) * -1; v[2] += f * 0.9 * (1 - w); v[1] += f * 0.9 * w; p.settleOn(s, p.env, v, 0, p.A[s], 'palm', 'palm'); p.Aw[s] = p.env; p.firm[s] = 1; p.settleOn(o, p.env, v, 3, p.A[o]); p.Aw[o] = p.env; p.firm[o] = 1; } }),
  stir: act(3.4, { loop: true, in: 0.45, out: 0.5, using: true, look: 0.7, hit: 0.5, body(p, C, _t, k) { C[BEND] += 0.05 * k; }, arms(p, t) { const s = p.h, a = TAU * 0.72 * Math.max(0, t - 0.5), r = 0.05 * p.u; aimAt(p, 0.08 * sg(s), 1.12, 0.42, v); v[0] += r * Math.sin(a) * sg(s); v[2] += r * (Math.cos(a) - 1); put(p, s, p.env, v, 0, 'pinch', -0.45, -0.32 + 0.08 * Math.cos(a), 0.82, 0.6, 0.72, 0.1, 0.8, -0.55, -0.2, 'pinch'); } }),
  eat: act(4.4, {
    loop: true, in: .5, out: .55, using: true, stretch: 0,
    body(p, C, t, k) {
      const x = Math.min(4.4, t % 7.4), up = glide(.35, 1.05, x) * (1 - glide(1.5, 2.2, x));
      if (p.held[p.h]?.bite) {
        // An answer interrupts a bite. Let the hand descend, skip the
        // rest of this mouthful and wait for the next unoccupied one.
        const round = Math.floor(t / 7.4) + 1;
        if (p.mind.talking && p.own[0] !== round) {
          p.own[0] = round;
          p.own[1] = p.actT;
        }
        p.own[2] = p.own[0] === round ? 1 - glide(0, .55, p.actT - p.own[1]) : 1;
        k *= p.own[2];
        C[TILT] += (.5 - luck(p.seed, 114)) * .13 * up * k;
      }
      C[NOD] += .10 * k * up;
      C[BEND] += .06 * k * up;
      const open = hump(.75, 1.42, x), chew = ramp(1.5, 1.7, x) * (1 - ramp(3.9, 4.3, x));
      add(p, JAW, k * (.85 * open + .15 * chew * (.5 - .5 * Math.cos(TAU * 1.55 * x))));
      add(p, WIDE, .25 * k * chew * Math.sin(TAU * .78 * x));
    },
    arms(p, t) {
      const had = p.held[p.h]?.kind, tray = (had === 'palm' || had === 'tray') && !p.held[1 - p.h];
      const s = tray ? p.o : p.h, x = Math.min(4.4, t % 7.4);
      const up = glide(.3, 1.05, x) * (1 - glide(1.55, 2.3, x)), b = p.held[s] ? 24 : 6;
      if (p.held[s]?.bite) {
        // The free hand rests on the oilcloth, clear of the bowl. The
        // bread moves a little while the other person has the floor.
        const q = sg(p.o), reach = luck(p.seed, 112), drift = Math.sin(t * 1.55 + 5 * reach);
        const lean = luck(p.seed, 114) - .5;
        p.touch(p.o, 1, q * (.32 + .032 * reach) * p.u, p.seat + .309, .414 + .047 * reach, 'tips',
          (.23 - .35 * reach) * q, -.235, 1, .04 * q, 1, 0, q * .65, -.78, -.33, 'palm');
        v[0] = sg(s) * ((.12 + .064 * reach) * p.u + .017 * drift);
        v[1] = p.seat + .5 + .095 * lean + .01 * drift + .006 * p.mind.breath;
        v[2] = .355 - .056 * reach + .017 * Math.cos(t * 1.24);
        put(p, s, 1, v, 0, 'pinch', -.4, .27, .94, .65, .45, -.1, .65, -.82, -.33, 'pinch');
        const raise = glide(.2 + .15 * reach, 1.01, x) * (1 - glide(1.52, 2.05 + .45 * reach, x));
        if (raise > 0) between(p, s, raise * p.own[2], () => {
          mouthAt(p, s, 0, -11, 7, v);
          put(p, s, 1, v, 0, 'pinch', -.62 - .4 * lean, .62 + .24 * lean, -.25 - .22 * lean,
            .62 + .18 * reach, .35 - .4 * lean, .6 + .15 * lean, .53 + .4 * lean, -.8 + .25 * lean, .11 + .17 * lean, 'pinch');
        });
        p.firm[s] = 0;
        return;
      }
      if (tray) { const g = p.h; p.hand(g, p.env * 0.6, -0.02, -0.56, 0.62, -0.62, 0.02, 0.8, -0.05, -1, 0.05, 0.35, -0.9, -0.3, 'palm'); p.mitts[g].tool('palm', p.A[g], 10, w3, 0, 0); v[0] = p.S0[g * 3] + p.A[g][0]; v[1] = p.S0[g * 3 + 1] + p.A[g][1]; v[2] = p.S0[g * 3 + 2] + p.A[g][2]; qput(p.A[g], 6, w3[0], w3[1], w3[2], w3, 3); for (let i = 0; i < 3; i++) v[i] += w3[3 + i]; v[1] += 0.03 * p.u; put(p, s, p.env, v, 0, 'pinch', -0.55, -0.55, 0.6, 0.35, 0.75, 0.3, 0.7, -0.6, -0.2, 'pinch'); } else if (p.at.on && !p.held[s]) { aimAt(p, 0, 0, 0, v); flat(p, s, v[0], v[2], v, 3); p.touch(s, p.env, v[0], v[1], v[2], 'pinch', v[3], -0.4, v[5], 0.4 * sg(s), 1, 0, sg(s) * 0.6, -0.8, -0.2, 'pinch'); } else p.hand(s, p.env, -0.14, -0.60, 0.50, -0.55, 0.12, 0.8, 0.65, 0.45, -0.1, 0.5, -0.85, -0.3, 'pinch'); if (up > 0) between(p, s, up, () => { mouthAt(p, s, 8, 4, 10 + b, v); put(p, s, p.env, v, 0, 'pinch', -0.62, 0.62, -0.18, 0.62, 0.35, 0.6, 0.55, -0.8, 0.1, 'pinch'); }); p.firm[s] = 0;
    },
  }),
  drink: act(3.6, { in: 0.5, out: 0.6, using: true, stretch: 0, body(p, C, t, k) { const x = p.actLoop ? t % 7.5 : t, sip = glide(0.7, 1.1, x) * (1 - glide(2, 2.5, x)); C[NOD] -= 0.24 * k * sip; C[BEND] -= 0.03 * k * sip; add(p, JAW, 0.12 * k * sip); add(p, WIDE, -0.5 * k * sip); add(p, LID, -0.3 * k * sip); }, arms(p, t) { const s = p.h, x = p.actLoop ? t % 7.5 : t, up = glide(0.15, 0.95, x) * (1 - glide(2.15, 2.95, x)), tip = glide(0.8, 1.2, x) * (1 - glide(1.9, 2.3, x)); p.hand(s, p.env, -0.10, -0.58, 0.52, -0.55, 0.05, 0.85, 0.85, 0.05, 0.45, 0.45, -0.88, -0.25, 'wrap'); if (up > 0) between(p, s, up, () => { mouthAt(p, s, 40, 22 - 10 * tip, 40, v); put(p, s, p.env, v, 0, 'grip', -0.80, 0.20 + 0.30 * tip, -0.12 + 0.05 * tip, 0.5, 0.05 + 0.2 * tip, 0.85, 0.46, -0.88, 0.12, 'wrap', 1.12); }); p.firm[s] = 0; } }),
  drum: act(3.6, { loop: true, in: 0.42, out: 0.5, twoHands: true, look: 0.4, hit: DRUM_LIFT,
    body(p, C, t, k) {
      // Bare fingers come to rest on the wood. The shoulder follows the
      // accent, and the weight stays on the other hand through the silence.
      const elapsed = t - DRUM_LIFT;
      for (const s of [0, 1] as const) p.own[s] = p.held[s]?.kind === 'tool'
        ? elapsed < 0 ? .6 * (1 - glide(-.15, 0, elapsed)) : beat(s, elapsed * 8.8)
        : fingers(p, s, elapsed);
      const left = p.own[0], right = p.own[1], turn = sg(p.h);
      C[NOD] += .045 * k * (1 - left - right);
      C[SIDE] += k * (.023 * turn + .035 * (right - left));
      C[TWIST] += k * (.047 * turn + .035 * (left - right));
      C[UPL] += .055 * k * left; C[UPR] += .055 * k * right;
      add(p, SMILE, .15 * k);
    },
    arms(p, t) {
      aimAt(p, 0, .95, .42, v);
      for (const s of [0, 1] as const) {
        const q = sg(s), up = p.own[s], u = p.u;
        if (p.held[s]?.kind === 'tool') {
          v[3] = v[0] + q * .045 * u; v[4] = v[1] + .15 * u * up; v[5] = v[2] - .02 * u * up;
          put(p, s, p.env, v, 3, 'bar', -.72, -.18 - .1 * up, .55 - .35 * up, .2, .95, -.25 * up, .85, -.5, -.3, 'wrap', 1.1);
        } else {
          // Bring the hands up on the near side, then over the rim.
          const back = 1 - glide(.30, .44, t), lead = s === p.h;
          v[3] = v[0] + (.079 * q + .042 * sg(p.h)) * u;
          v[4] = v[1] + (.17 * back + .073 * up) * u;
          v[5] = v[2] + (.012 * q - .15 * back - .014 * up) * u;
          put(p, s, p.env, v, 3, 'tips', lead ? -.26 : -.47, (lead ? -.16 : .01) + .3 * up, .92,
            .08, .98, -.23 * up, lead ? .62 : .38, -.8, -.22, lead ? 'claw' : 'rest');
        }
      }
    },
  }),
  piano: act(4, { loop: true, in: 0.55, out: 0.6, twoHands: true, look: 0.5, hit: 0.6, body(p, C, t, k) { C[SIDE] += 0.05 * k * Math.sin(t * 0.9 + 1); C[BEND] += k * (0.07 + 0.04 * Math.sin(t * 1.3)); C[TILT] += 0.05 * k * Math.sin(t * 0.8); C[NOD] += 0.04 * k * Math.sin(t * 1.3 + 0.6); }, arms(p, t) { aimAt(p, 0, 0.95, 0.45, v); const x = Math.max(0, t - 0.6); for (let i = 0; i < 2; i++) { const s = i as S, q = sg(s), slow = i === 0 ? 2.1 : 4.2, r = x * slow + (i === 0 ? 0 : 0), n = Math.floor(r), f = r - n, a = luck(p.seed + 31 * i, n) - 0.5, b = luck(p.seed + 31 * i, n + 1) - 0.5, side = mix(a, b, glide(0.45, 0.95, f)); v[3] = v[0] + q * (0.15 + 0.13 * side) * p.u + 0.05 * p.u * Math.sin(t * 0.37 + i); v[4] = v[1] + 0.028 * p.u * bounce(f, i === 0 ? 0.55 : 0.35) * ramp(0, 0.05, x); v[5] = v[2]; put(p, s, p.env, v, 3, 'tips', -0.08, -0.30, 1, 0.05, 1, 0.30, 0.85, -0.42, -0.32, 'claw'); const g = p.A[s]; g[10] += 0.12 * Math.sin(r * 5 + i); g[12] -= 0.10 * Math.sin(r * 5 + i); } } }),
  pianoRight: act(4, { loop: true, in: 0.55, out: 0.6, stretch: 0, look: 0.5, hit: 0.6, body(p, C, t, k) { C[SIDE] += k * (0.05 * Math.sin(t * 0.9 + 1) - 0.03); C[BEND] += k * (0.07 + 0.04 * Math.sin(t * 1.3)); C[TILT] += 0.05 * k * Math.sin(t * 0.8); C[NOD] += 0.04 * k * Math.sin(t * 1.3 + 0.6); }, arms(p, t) { aimAt(p, 0, 0.95, 0.45, v); const x = Math.max(0, t - 0.6); { const i = 1, s = i as S, q = sg(s), r = x * 3.4, n = Math.floor(r), f = r - n, a = luck(p.seed + 31 * i, n) - 0.5, b = luck(p.seed + 31 * i, n + 1) - 0.5, side = mix(a, b, glide(0.45, 0.95, f)); v[3] = v[0] + q * (0.15 + 0.13 * side) * p.u + 0.05 * p.u * Math.sin(t * 0.37 + i); v[4] = v[1] + 0.028 * p.u * bounce(f, 0.4) * ramp(0, 0.05, x); v[5] = v[2]; put(p, s, p.env, v, 3, 'tips', -0.08, -0.30, 1, 0.05, 1, 0.30, 0.85, -0.42, -0.32, 'claw'); const g = p.A[s]; g[10] += 0.12 * Math.sin(r * 5 + i); g[12] -= 0.10 * Math.sin(r * 5 + i); } } }),
  knock: act(2, { in: 0.42, out: 0.5, look: 0.8, hit: 0.56, arms(p, t) { const s = p.h, q = sg(s), x = Math.max(0, t - 0.56) * 3.1, n = p.actLoop ? 9 : Math.max(2, Math.round((p.actLen - 0.56 - 0.62) * 3.1)), f = p.actLoop ? x % 6.5 : x, on = f < (p.actLoop ? 3 : n), lift = t < 0.56 ? 1 - glide(0.36, 0.56, t) * 1 : on ? bounce(f, 0.2) : p.actLoop ? hump(3, 6.5, f) * 0.8 : glide(0, 0.8, f - n) * 0.8; aimAt(p, 0.10 * q, 1.38, 0.55, v); const w = wall(p, v); flat(p, s, v[0], v[2], v, 3); lifted(p, s, v, 0, 0.095 * p.u * lift, 1 - w); p.touch(s, p.env, v[0], v[1], v[2], 'knuckle', v[3], mix(-0.55, 0.16 + 0.35 * lift, w), v[5], q * 0.72, mix(0.8, 0.7, w), 0, q * 0.6, -0.85, -0.1, 'fist'); }, body(p, C, _t, k) { C[BEND] += 0.02 * k; } }),
  lift: act(3.6, { in: 0.7, out: 0.6, twoHands: true, look: 0.75, hit: 0.95, body(p, C, t, k) { const e = hump(0.9, 2.1, t % 3.6); add(p, FROWN, 0.4 * k * e); add(p, SQUINT, 0.3 * k * e); C[PITCH] -= 0.05 * k * glide(1.3, 2, t % 3.6); }, arms(p, t) { const x = t % 3.6, u = p.u, e = glide(1.1, 2.0, x) * (1 - (p.actLoop ? glide(2.6, 3.5, x) : 0)); if (p.at.on) aimAt(p, 0, 0, 0, v); else { v[0] = 0; v[1] = p.pose === 'sit' ? 0.3 * u : 0.24 * u; v[2] = 0.42 * u; } const by = e; for (let i = 0; i < 2; i++) { const s = i as S; v[3] = mix(v[0], 0, by) + sg(s) * 0.155 * u; v[4] = mix(v[1], 0.98 * u, by); v[5] = mix(v[2], 0.36 * u, by) + 0.08 * u * hump(0, 1, by); put(p, s, p.env, v, 3, 'palm', -0.2, -0.45, 0.85, 0.85, -0.35, -0.1, 0.65, -0.6, -0.4, 'cradle', 1.1); } } }),
  haul: act(3.9, { loop: true, in: 0.5, out: 0.6, twoHands: true, look: 0.4, stretch: 0, body(p, C, t, k) { const a = TAU * 0.77 * t; C[PITCH] -= k * (0.13 + 0.05 * Math.sin(a * 2)); C[Z] -= 0.05 * p.u * k; C[Y] -= 0.05 * p.u * k; C[TWIST] += 0.16 * k * Math.sin(a) ; add(p, FROWN, 0.35 * k); }, arms(p, t) { const u = p.u, T = p.at.on ? p.at.p : null; for (let i = 0; i < 2; i++) { const s = i as S, x = (0.77 * t + (i ? 0.5 : 0)) % 1, pull = x < 0.56 ? glide(0, 0.56, x) : 1 - glide(0.56, 1, x), over = x >= 0.56 ? hump(0.56, 1, x) : 0; let tx = 0, ty = 1.12 * u, tz = 0.75 * u; if (T) { const mx = (p.S0[0] + p.S0[3]) / 2, my = (p.S0[1] + p.S0[4]) / 2 - 0.12 * u, mz = (p.S0[2] + p.S0[5]) / 2, dx = T[0] - mx, dy = T[1] - my, dz = T[2] - mz, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, r = Math.min(l, 0.62 * u); tx = mx + dx / l * r; ty = my + dy / l * r; tz = mz + dz / l * r; } v[0] = mix(tx, sg(s) * 0.05 * u, pull); v[1] = mix(ty, 1.0 * u, pull) + 0.09 * u * over; v[2] = mix(tz, 0.24 * u, pull); put(p, s, p.env, v, 0, 'grip', -0.35, 0.05, 0.9, 0.55, 0.8, 0.1, 0.75, -0.6, -0.3, 'wrap'); if (!p.held[s] && over > 0) { const g = p.A[s]; for (let j = 10; j < 14; j++) g[j] *= 1 - 0.55 * over; } p.firm[s] = 0; } } }),
  coil: act(3.9, { loop: true, in: 0.5, out: 0.6, twoHands: true, look: 0.55, stretch: 0, body(p, C, t, k) { const a = TAU * 0.78 * t; C[TWIST] += 0.09 * k * Math.sin(a) * sg(p.o); C[BEND] += 0.05 * k; C[SIDE] += 0.03 * k * Math.sin(a) * sg(p.h); }, arms(p, t) { const s = p.h, o = p.o, a = TAU * 0.78 * t, c = Math.cos(a), n = Math.sin(a); p.hand(o, p.env, -0.12, -0.60 + 0.02 * n, 0.55, -0.55, 0.08, 0.8, 0.45, -0.75, 0.1, 0.45, -0.88, -0.3, 'cradle'); p.hand(s, p.env, 0.02 - 0.42 * c, -0.60 + 0.16 * Math.max(0, n) - 0.06 * Math.max(0, -n), 0.52 - 0.05 * c, -0.45 - 0.35 * c, 0.05 - 0.2 * n, 0.8, 0.45, 0.8, 0.15 - 0.3 * n, 0.65, -0.7, -0.35, 'wrap'); } }),
  read: act(5, { loop: true, in: 0.55, out: 0.6, using: true, twoHands: true, look: 0.92, hit: 0.6, stretch: 0, body(p, C, t, k) { const page = !!(p.held[0] || p.held[1]) || !p.at.on; C[NOD] += (page ? 0.03 : 0) * k; C[BEND] += (page ? 0.06 : 0.09) * k; p.mind.scan(t); add(p, LID, -0.12 * k); }, arms(p, t) {
    const l = p.held[0], r = p.held[1], page = l?.kind === 'page' ? l : r?.kind === 'page' ? r : l || r, u = p.u, sit = p.pose === 'sit' || p.pose === 'perch'; if (!page && p.at.on) { const s = p.h, d = Math.hypot(p.at.p[0] - p.S0[s * 3], p.at.p[1] - p.S0[s * 3 + 1], p.at.p[2] - p.S0[s * 3 + 2]); if (d > p.arm * 1.45 || p.at.p[1] < 0.5 * u) return; aimAt(p, 0, 0, 0, v); const q = (t * 0.22) % 1; v[0] -= (q < 0.85 ? mix(-0.05, 0.05, q / 0.85) : mix(0.05, -0.05, glide(0.85, 1, q))) * u; const w = wall(p, v); flat(p, s, v[0], v[2], v, 3); p.touch(s, p.env, v[0], v[1], v[2], 'tip', v[3] * 0.8, mix(-0.4, 0.5, w), v[5], 0.35 * sg(s), mix(1, 0.6, w), -0.5 * w, sg(s) * 0.6, -0.8, -0.2, 'point'); return; }
    // A page hangs between two places, one for each hand, as far to the left of the middle as to the right.
    if (page?.kind === 'page' && page.tip && !page.slip) { for (let i = 0; i < 2; i++) { const s = i as S, h = p.held[s]; if (h ? h !== page : !page.both) continue; p.dir(s, page.half, (sit ? -0.395 : -0.455) * p.arm, 0.64 * p.arm, v, 0); for (let e = 0; e < 3; e++) v[e] += (p.S0[e] + p.S0[3 + e]) / 2; put(p, s, p.env, v, 0, 'page', -1, 0, 0, 0, -0.42, 0.95, 0.6, -0.78, -0.2, 'page', 3); } return; }
    const flip = t % 9.5, turn = hump(8, 9.5, flip); for (let i = 0; i < 2; i++) { const s = i as S, h = p.held[s], both = !page || (l ?? r)!.both; if (page && !h && !both) continue; const w = page ? (l ?? r)!.half : 0.10; p.hand(s, p.env, -0.335 * 0 + (w * 1.0 - Math.abs(p.S0[s * 3])) / p.arm, sit ? -0.44 : -0.50, 0.66, -0.95, 0.10, 0.28, 0.06, -0.42, 0.95, 0.45, -0.88, -0.2, page ? 'page' : 'cradle'); if (turn > 0 && s === p.h && both && !(h && !both)) { p.A[s][0] -= sg(s) * 0.12 * u * turn; p.A[s][2] -= 0.05 * u * turn; p.A[s][1] += 0.03 * u * turn; } } } }),
  sweep: act(3.2, { loop: true, in: 0.5, out: 0.55, twoHands: true, look: 0.7, stretch: 0, body(p, C, t, k) { const a = Math.sin(TAU * 0.62 * t); C[TWIST] += 0.24 * k * a * sg(p.o); C[BEND] += 0.12 * k; C[PITCH] += 0.05 * k; }, arms(p, t) { const s = p.h, o = p.o, a = Math.sin(TAU * 0.62 * t); p.hand(s, p.env, -0.08 + 0.14 * a, -0.78, 0.50 + 0.05 * a, -0.35, -0.45, 0.75, 0.75, 0.6, 0.1, 0.65, -0.6, -0.5, 'wrap'); p.hand(o, p.env, -0.34 - 0.10 * a, -0.42, 0.52, -0.55, 0.15, 0.75, 0.35, 0.85, 0.1, 0.8, -0.5, -0.2, 'wrap'); } }),
  sleep: act(9, { loop: true, in: 1.4, out: 1, body(p, C, _t, k) { if (p.pose === 'lie') return; const s = p.me.luck(72) < 0.5 ? 1 : -1; C[BEND] += 0.16 * k; C[SIDE] += 0.06 * s * k; C[TILT] += 0.16 * s * k; C[UPL] -= 0.08 * k; C[UPR] -= 0.08 * k; } }),
  // ---- one sock
  hop: act(4, { loop: true, in: 0.3, out: 0.5, stretch: 0, body(p, C, t, k) { if (p.body.age < 13) { bob(p, C, t, k); return; }
    if (p.pose !== 'stand' || p.mode !== 0) return; const u = p.u, on = p.o, off = p.h, w = lateFor(t), e = ramp(0, 0.45, t) * Math.min(1, k), a = p.L[on], b = p.L[off], sway = Math.sin(t * 2.7) * 0.6 + Math.sin(t * 4.3 + 1) * 0.4;
    // All of them turns on the foot that is down: hips, the other foot, and which way the knees go.
    const c = Math.cos(w.face * e), n = Math.sin(w.face * e), x0 = a[0], z0 = a[2], about = (x: number, z: number, o: Arr, i: number, j: number) => { const X = x - x0, Z = z - z0; o[i] = a[0] + X * c + Z * n; o[j] = a[2] - X * n + Z * c; };
    a[0] += w.at * u * e; a[1] += 0.075 * u * w.air * e; a[3] += w.face * e; a[4] += 0.55 * w.air * e; a[6] -= 0.3 * w.air * e; about(mix(C[X], x0 - sg(on) * 0.05 * u, e), mix(C[Z], z0 + (0.03 + 0.05 * Math.abs(w.face) / 1.1) * u, e), C, X, Z); C[YAW] += w.face * e; C[Y] += e * (0.08 * u * w.air - 0.05 * u * w.dip - 0.02 * u);
    C[ROLL] += e * sg(on) * 0.10 + 0.05 * sway * e; C[SIDE] += e * (-sg(on) * 0.10 - 0.16 * sway); C[PITCH] += 0.14 * e; C[BEND] += (0.22 + 0.08 * w.dip) * e; C[TWIST] += 0.12 * sway * e; const y = mix(b[1], (0.36 + 0.075 * w.air + 0.02 * sway) * u, e); about(mix(b[0], sg(off) * 0.10 * u, e), mix(b[2], 0.16 * u, e), b, 0, 2); b[1] = y; b[3] += w.face * e; b[4] += 0.55 * e; b[6] -= 0.1 * e; b[7] = 1 - e; b[8] = sg(off) * 0.35;
    for (const l of [a, b]) { const X = l[8], Z = l[10]; l[8] = X * c + Z * n; l[10] = Z * c - X * n; } C[NOD] += 0.10 * e; p.mind.search(t); add(p, BROW, 0.3 * k); add(p, FROWN, 0.25 * k); },
    arms(p, t) { if (p.body.age < 13) { wings(p, t); return; } const s = p.h, o = p.o, sway = Math.sin(t * 2.7) * 0.6 + Math.sin(t * 4.3 + 1) * 0.4, P = p.rig.P, f = (s ? B.footR : B.footL) * 3; p.hand(o, p.env, 0.82, -0.10 + 0.20 * sway, 0.30, 0.85, 0.22 + 0.3 * sway, 0.35, 0.1, 0.95, -0.15, 0.2, -0.8, -0.5, 'open'); if (p.pose === 'stand' && p.mode === 0) { v[0] = P[f]; v[1] = P[f + 1] + 0.03 * p.u; v[2] = P[f + 2] + 0.03 * p.u; put(p, s, p.env, v, 0, 'palm', -0.55, -0.55, 0.5, 0.7, 0.3, 0.5, 0.7, -0.4, -0.5, 'cradle'); p.firm[s] = 0; } } }),
  // ---- nothing much
  'i.nose': act(1.7, { in: 0.45, out: 0.5, stretch: 0, body(p, C, _t, k) { C[NOD] += 0.10 * k; add(p, SQUINT, 0.3 * k); }, arms(p, t) { const s = p.h, x = Math.sin(TAU * 3.2 * t) * ramp(0.4, 0.55, t) * (1 - ramp(1.05, 1.2, t)); onFace(p, s, 7 + 2 * x, p.looks.tiY + 3, p.looks.tiZ + 6, v); put(p, s, p.env, v, 0, 'tip', -0.45, 0.78, -0.18, 0.35, 0.1, 0.9, 0.55, -0.82, 0.15, 'press'); p.firm[s] = 0; } }),
  'i.neck': act(2.9, { in: 0.6, out: 0.65, stretch: 0, body(p, C, t, k) { C[TILT] -= 0.14 * sg(p.h) * k; C[NOD] += 0.14 * k; C[TURN] += 0.12 * k * Math.sin(t * 2.2); }, arms(p, t) { const s = p.h, x = Math.sin(TAU * 1.1 * t) * 6; onFace(p, s, 34, -86 + x, -58, v); put(p, s, p.env, v, 0, 'palm', -0.75, 0.1, -0.55, 0.45, 0.35, -0.8, 0.72, 0.1, 0.65, 'cradle'); p.firm[s] = 0; } }),
  'i.cuff': act(2.3, { in: 0.5, out: 0.5, twoHands: true, look: 0.8, stretch: 0, arms(p, t) { const s = p.h, o = p.o, x = Math.sin(TAU * 1.5 * t) * 0.02; p.hand(o, p.env, -0.18, -0.58, 0.56, -0.7, 0.1, 0.7, 0.5, 0.85, 0.1, 0.5, -0.85, -0.3, 'loose'); p.hand(s, p.env, -0.46 - x, -0.52, 0.52 - x, -0.8, -0.1, 0.45, 0.25, 0.9, 0.35, 0.6, -0.75, -0.3, 'pinch'); } }),
  'i.look': act(1.9, { body(p) { p.mind.glance(); } }),
  'i.stretch': act(2.1, { in: 0.5, out: 0.6, body(p, C, t, k) { const a = TAU * 0.75 * t; C[FOL] -= k * (0.20 + 0.12 * Math.cos(a)); C[FOR] -= k * (0.20 + 0.12 * Math.cos(a)); C[UPL] += k * (0.06 + 0.12 * Math.sin(a)); C[UPR] += k * (0.06 + 0.12 * Math.sin(a)); C[BEND] -= 0.07 * k; C[NOD] -= 0.05 * k; } }),
  'i.brush': act(1.8, { in: 0.42, out: 0.45, look: 0.8, stretch: 0, arms(p, t) { const s = p.h, u = p.u, x = (Math.max(0, t - 0.4) * 2) % 1, y = p.body.bustY / 1000 - 0.02 * u - 0.10 * u * glide(0, 0.6, x) * (1 - glide(0.7, 1, x)); p.on(B.chest, s, 0.01 * u, y, p.belly(y) + (0.008 + 0.03 * glide(0.6, 0.8, x)) * u, v, 0); put(p, s, p.env, v, 0, 'palm', -0.8, -0.35, 0.1, 0.15, 0.1, 1, 0.7, -0.65, -0.2, 'palm'); p.firm[s] = 0; } }),
  'i.chin': act(3.6, { in: 0.6, out: 0.65, stretch: 0, body(p, C, _t, k) { C[NOD] += 0.05 * k; C[TILT] += 0.05 * k * sg(p.h); add(p, FROWN, 0.2 * k); add(p, SQUINT, 0.15 * k); }, arms(p, t) { const s = p.h, o = p.o, q = p.looks; onFace(p, s, 6, q.chY - q.chR * 0.55, q.chZ + 6, v); put(p, s, p.env, v, 0, 'pinch', -0.35, 0.78, 0.12, 0.42, 0.25, 0.85, 0.35, -0.92, 0.1, 'pinch'); p.firm[s] = 0; if (!p.held[o] && p.pose === 'stand') { p.hand(o, p.env, -0.42, -0.52, 0.42, -0.9, 0.05, 0.1, 0.1, -0.45, 0.9, 0.6, -0.8, -0.1, 'cradle'); } void t; } }),
  'i.hair': act(2, { in: 0.48, out: 0.5, stretch: 0, body(p, C, _t, k) { C[TILT] += 0.07 * sg(p.h) * k; C[NOD] += 0.05 * k; }, arms(p, t) { const s = p.h, e = glide(0.5, 1.2, t); if (p.hat) onFace(p, s, 48, 44, 78 - 4 * e, v); else onFace(p, s, 66 + 8 * e, 26 - 34 * e, 40 - 38 * e, v); put(p, s, p.env, v, 0, p.hat ? 'pinch' : 'tips', -0.45, 0.85, -0.1 - 0.45 * e, 0.85, 0.15, 0.25, 0.72, -0.65, 0.25, p.hat ? 'pinch' : 'cradle'); p.firm[s] = 0; } }),
  'i.pocket': act(1.9, { in: 0.4, out: 0.45, stretch: 0, twoHands: true, arms(p, t) { const u = p.u, y = p.rig.hip - 0.02 * u; for (let i = 0; i < 2; i++) { const s = i as S, x = bounce(Math.max(0, t - 0.4) * 2.6 + i * 0.12, 0.3); p.on(B.hips, s, p.waist(y) * 0.80 + 0.02 * u * x, y, p.belly(y) * 0.62 + 0.015 * u * x, v, 0); put(p, s, p.env * (p.pose === 'stand' ? 1 : 0), v, 0, 'palm', -0.2, -0.9, 0.35, 0.85, 0.05, 0.5, 0.7, -0.3, -0.7, 'palm'); p.firm[s] = 0; } } }),
  'i.roll': act(2.6, { in: 0.4, out: 0.6, body(p, C, t, k) { const a = TAU * t / 2.2, d = p.me.luck(73) < 0.5 ? 1 : -1; C[NOD] += 0.17 * k * Math.cos(a); C[TILT] += 0.22 * k * d * Math.sin(a); C[UPL] -= 0.04 * k; C[UPR] -= 0.04 * k; add(p, LID, -0.5 * k); } }),
  'i.sigh': act(2.5, { in: 0.1, out: 0.6, body(p, C, t, k) { ACTS.sigh.body!(p, C, t, k * 0.6); } }),
  'i.heel': act(1.8, { in: 0.4, out: 0.5, body(p, C, t, k) { const e = hump(0.1, 1.3, t); if (p.pose !== 'stand') return; p.lift = Math.max(p.lift, 0.045 * p.u * e * k); C[Z] += 0.012 * p.u * e * k; } }),
  'i.nails': act(2.4, { in: 0.5, out: 0.55, look: 1, stretch: 0, arms(p) { p.hand(p.h, p.env, -0.16, -0.40, 0.56, -0.25, 0.82, 0.15, 0.18, 0.1, 0.95, 0.4, -0.9, -0.2, 'loose'); } }),
  'i.ear': act(1.8, { in: 0.46, out: 0.5, stretch: 0, body(p, C, _t, k) { C[TILT] -= 0.10 * sg(p.h) * k; add(p, SQUINT, 0.25 * k); }, arms(p, t) { const s = p.h, x = Math.sin(TAU * 4 * t) * 4; onFace(p, s, p.looks.skW + 6, -20 + x, 2, v); put(p, s, p.env, v, 0, 'tip', -0.35, 0.72, -0.5, 0.85, 0.2, 0.1, 0.8, -0.4, 0.4, 'press'); p.firm[s] = 0; } }),
  // ---- a band, by the beat
  tuba: act(8, { loop: true, in: 0.5, out: 0.7, twoHands: true, stretch: 0, body(p, C, _t, k) { oompah(p, C, k); } }),
  tubaRest: act(6, { loop: true, in: 0.6, out: 0.7, twoHands: true, stretch: 0, body(p, C, t, k) {
    // Brace against the weight of the brass, with one shoulder high.
    C[SIDE] += k * (.042 + .024 * Math.sin(t * .7 + 1));
    C[TWIST] += k * (-.046 + .05 * p.mind.drift(11));
    C[TILT] -= k * (.045 + .023 * p.mind.breath);
    const I = p.play; if (I) { const n = Math.floor(t / 1.7), f = Math.floor(luck(p.seed + 51, n) * 5), x = hump(0, 0.4, t - n * 1.7); for (let i = 0; i < 4; i++) I.press[1][i] = k * (-0.05 - (i === f ? 0.16 * x : 0)); } } }),
  clarinet: act(8, { loop: true, in: 0.5, out: 0.7, twoHands: true, stretch: 0, body(p, C, _t, k) { reed(p, C, k); } }),
  clarinetRest: act(6, { loop: true, in: 0.6, out: 0.7, twoHands: true, stretch: 0, body(p, C, t, k) {
    // Settle over one heel. Watch the count come off the sticks.
    const w = .75 + .25 * Math.sin(t * .63);
    C[X] -= .027 * p.u * w * k;
    C[ROLL] -= .052 * w * k;
    C[SIDE] += .078 * w * k;
    C[BEND] += (.083 - .016 * p.mind.breath) * k;
    C[TWIST] += (.095 + .028 * p.mind.drift(6)) * k;
    const I = p.play; if (I) { const n = Math.floor(t / 1.3), x = hump(0, 0.35, t - n * 1.3), f = Math.floor(luck(p.seed + 53, n) * 9); for (let i = 0; i < 3; i++) { I.press[0][i] = -0.17 * k * (f === i ? x : 0); I.press[1][i] = -0.17 * k * (f === i + 3 ? x : 0); } } } }),
  brushes: act(8, { loop: true, in: 0.45, out: 0.6, twoHands: true, look: 0.12, stretch: 0, body(p, C, _t, k) { sweepAndTap(p, C, k); } }),
  brushesRest: act(6, { loop: true, in: 0.6, out: 0.7, twoHands: true, stretch: 0, body(p, C, t, k) {
    // Lean towards the lid without lifting it off either knee.
    C[BEND] += k * (.092 + .02 * p.mind.breath);
    C[SIDE] += k * (-.032 + .024 * Math.sin(t * .8 + 2));
    C[TILT] += .05 * k;
    const I = p.play; if (I) { const n = Math.floor(t / 2.3), x = luck(p.seed + 57, n) < 0.5 ? hump(0.1, 0.42, t - n * 2.3) : 0; I.tips[1][2] += 0.03 * x * k; I.tips[1][4] -= 0.25 * x * k; } } }),
  sing: act(8, { loop: true, in: 0.5, out: 0.7, twoHands: true, stretch: 0, body(p, C, _t, k) { song(p, C, k); }, arms(p) { songArms(p); }, face(p, _t, k) { songFace(p, k); } }),
  singRest: act(6, { loop: true, in: 0.7, out: 0.7, twoHands: true, stretch: 0, body(p, C, t, k) {
    // The hand is on the raised hip. The ribcage turns the other way.
    singer(p);
    const over = sg(p.o) * (.72 + .28 * Math.sin(t * .65)) * k;
    C[X] += .042 * p.u * over;
    C[ROLL] += .073 * over;
    C[SIDE] -= .12 * over;
    C[TWIST] += .145 * over;
    C[BEND] += (.035 - .02 * p.mind.breath) * k;
    C[TILT] += (.105 * over + .04 * k * Math.sin(t * .4 + 1));
    add(p, BROW, .14 * k); add(p, SMILE, .14 * k);
  }, arms(p) { hip(p, p.o, p.env); } }),
  pianoLeft: act(8, { loop: true, in: 0.55, out: 0.6, hit: 0.6, stretch: 0, look: 0.45, body(p, C, _t, k) { const b = p.beats; C[SIDE] += k * (0.05 * Math.sin(TAU * b / 8) + 0.04); C[BEND] += k * (0.07 + 0.03 * Math.cos(TAU * b / 2)); C[TILT] += 0.06 * k * Math.sin(TAU * b / 8 + 0.8); C[NOD] += 0.05 * k * Math.cos(TAU * b); add(p, SMILE, 0.2 * k); toeTap(p, 1, mod(b, 1), k); }, arms(p) { leftHand(p); } }),
};
// Other names the scenes use for much the same thing.
for (const [a, b] of [['steer', 'hold'], ['tune', 'turn'], ['peg', 'put'], ['keep', 'i.pocket'], ['lean', 'look'], ['wait', 'idle'], ['leave', 'idle'], ['walk', 'idle'], ['sit', 'idle']] as const) ACTS[a] = ACTS[b];

function hip(p: Puppet, s: S, w: number): void {
  // The target is the middle of the palm. Leave the thickness of its
  // heel outside the clothes. The fingers come round to meet the front.
  const y = p.body.waistY / 1000 - 0.012 * p.u;
  p.on(B.hips, s, p.waist(y) + .020 * p.u, y, p.belly(y) * .30 + .018 * p.u, v, 0);
  put(p, s, w, v, 0, 'palm', -.40, -.42, .80, .85, .42, .40, 1, -.12, -.42, 'waist', 1.25);
  p.firm[s] = 0;
}
/** Doubled over for a while, then upright for a while. */
function double(p: Puppet, t: number): number { const a = 5.2 + 2 * p.me.luck(74), b = 4 + 2 * p.me.luck(75), x = t % (a + b); return glide(0, 0.5, x + (t < 1 ? 1 : 0)) * (1 - glide(a - 0.6, a + 0.5, x)) + glide(a + b - 0.9, a + b, x) * 0; }
/** How far a cord has been drawn. */
function tug(p: Puppet, t: number): number { if (p.actLoop) { const x = Math.max(0, t - 0.7) % 1.5; return glide(0, 0.42, x) * (1 - glide(0.7, 1.25, x)); } return glide(0.72, 1.08, t) * (1 - glide(1.2, 1.55, t)); }
/** A hammer's height: 0 on the work. */
function strike(t: number): number { if (t < 0.62) return glide(0.1, 0.42, t) * (1 - ramp(0.48, 0.62, t)); const x = ((t - 0.62) / 0.74) % 1; return x < 0.1 ? 0 : x < 0.68 ? glide(0.1, 0.62, x) : 1 - ((x - 0.68) / 0.32) ** 2; }
/** A long pull and a quick return. */
function heave(t: number): number { const x = (Math.max(0, t - 0.55) / 1.35) % 1; return x < 0.62 ? glide(0.02, 0.6, x) : 1 - glide(0.66, 0.98, x); }
/** When we meet him already tapping, the same four beats are still going. */
const TAPS = [0, .42, .63, 1.04] as const;
function fingers(p: Puppet, s: S, elapsed: number): number {
  const taps = p.taps?.length ? p.taps : TAPS, end = taps[taps.length - 1];
  // Include the pickup to the next bar. The last tap has time to die away.
  const t = p.actLoop ? (elapsed + .3) % (end + .67) - .3 : elapsed;
  let up = 0;
  for (let n = s === p.h ? 0 : 1; n < taps.length; n += 2) {
    const x = t - taps[n];
    if (x < -.27 || x > .23) continue;
    // Swing up slowly, accelerate into the wood, then a much smaller rebound.
    const stroke = x < -.09 ? glide(-.27, -.09, x) : x < 0 ? 1 - (1 + x / .09) ** 2 : .16 * hump(.055, .23, x);
    const accent = !n ? 1 : n === taps.length - 1 ? .91 : .76;
    up = Math.max(up, accent * stroke);
  }
  return up;
}
/** Sticks alternate through a bar of eight. */
const BAR: readonly (readonly number[])[] = [[1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1]];
function beat(i: number, r: number): number { const B8 = BAR[i], n = Math.floor(r); let a = n; while (!B8[((a % 8) + 8) % 8]) a--; let b = n + 1; while (!B8[b % 8]) b++; const x = (r - a) / (b - a), q = Math.min(0.4, 0.22 / (b - a) * 1.4); return x < q ? 0 : Math.sin(Math.PI * (x - q) / (1 - q)) * Math.min(1, 0.45 + 0.28 * (b - a)); }
/** Out from the body, an open hand, and wait there. */
function handOver(p: Puppet, t: number, hit: number, tool: Tool, c: Hold, up: boolean): void { const s = p.h; if (p.at.on) aimAt(p, 0, 0, 0, v); else { p.dir(s, -0.16 * p.arm, -0.36 * p.arm, 1.16 * p.arm, v, 0); for (let i = 0; i < 3; i++) v[i] += p.S0[s * 3 + i]; } flat(p, s, v[0], v[2], v, 3); const h = p.held[s], page = h?.kind === 'page', e = 1 - glide(0.14, hit, t); v[0] -= v[3] * 0.16 * p.u * e; v[2] -= v[5] * 0.16 * p.u * e; v[1] -= 0.04 * p.u * e; const q = sg(s); if (page || h && h.kind !== 'palm' && h.kind !== 'tray') p.touch(s, p.env, v[0], v[1], v[2], h.kind === 'cup' || h.kind === 'tool' ? 'grip' : 'pinch', v[3], 0.05, v[5], q * 0.9, page ? -0.3 : 0.1, 0, q * 0.45, -0.9, -0.2, c); else p.touch(s, p.env, v[0], v[1], v[2], tool, v[3], 0.05, v[5], q * 0.12, up ? -1 : 1, 0, q * 0.4, -0.95, -0.2, c); }
void pat;
// ---- a band ----------------------------------------------------------------
// By the beat and not by the clock: p.beats is how far into the tune they are,
// and everybody who is playing is in the same bar. The hands are laid on by
// band.ts; what is here is what a back, a foot, a breath and ten fingers do
// about it. Nobody moves with anybody else except where the beat is.
const mod = (x: number, n: number) => x - Math.floor(x / n) * n;
/** Which of these began last, how long ago that was, and how long it is to the next: in beats, going round. */
function since(b: number, on: readonly number[], round: number): readonly [number, number, number] { const turn = Math.floor(b / round), x = b - turn * round; let i = on.length - 1; while (i >= 0 && on[i] > x) i--; return [turn * on.length + i, x - (i < 0 ? on[on.length - 1] - round : on[i]), (i + 1 < on.length ? on[i + 1] : on[0] + round) - x]; }
/** A foot that keeps time: down on the beat, up in time for the next. From the heel, or from the toe, and then the knee goes with it. */
function toeTap(p: Puppet, i: S, x: number, k: number): void {
  if (p.turnover < 1 || !p.L[i][7]) return;
  const up = bounce(x, .34) * k;
  if (p.play && p.pose === 'sit') {
    p.play.rock(p, p.L[i], -.14 * up);
    return;
  }
  const a = p.L[i], r = -.26 * up, high = p.rig.J[B.footL * 3 + 1];
  // Pivot on the heel pad, slightly ahead of the rounded back of the shoe.
  const heel = p.body.heel * .35, s = Math.sin(r), c = Math.cos(r) - 1;
  const forward = high * s + heel * c;
  a[0] += Math.sin(a[3]) * forward; a[1] += high * c - heel * s;
  a[2] += Math.cos(a[3]) * forward; a[4] += r;
}
function heelTap(p: Puppet, i: S, x: number, k: number): void {
  if (p.pose === 'sit' && p.turnover >= 1 && p.L[i][7]) p.play?.rock(p, p.L[i], .16 * bounce(x, .24) * k);
}
/** Take the stance before drawing breath, then sing from the same two footprints. */
function singer(p: Puppet): void {
  if (p.pose !== 'stand' || p.mode !== 0) return;
  const foot = p.L[p.h], side = sg(p.h);
  foot[0] += .045 * side * p.u; foot[2] += .07 * p.u;
  foot[3] += .22 * side; foot[8] += .22 * side;
}
/** One, three; and the last bar walks. In beats, sixteen to a phrase. */
const BASS = [0, 2, 4, 6, 8, 10, 12, 14, 15] as const, VALVES = [[0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 0, 0], [0, 1, 1, 0], [1, 0, 0, 1], [0, 0, 0, 1], [1, 0, 1, 0]] as const, valves = (p: Puppet, n: number) => VALVES[Math.floor(luck(p.seed + 5, n) * 7.99)];
function oompah(p: Puppet, C: Arr, k: number): void {
  const b = p.beats, [, ago, left] = since(b, BASS, 16), i8 = mod(b, 8), air = i8 >= 6 && i8 < 7.4 ? 1.15 : (ago + left) * 0.82, loud = glide(-0.03, 0.06, ago) * (1 - glide(air - 0.16, air, ago)), kick = Math.exp(-ago * 2.6) * glide(-0.06, 0.26, ago), breath = hump(7.02, 7.98, i8), sway = Math.sin(TAU * (b - 0.4) / 8), slow = Math.sin(TAU * b / 16 + 0.7);
  C[SIDE] += k * 0.055 * sway; C[ROLL] -= k * 0.018 * sway; C[TWIST] += k * 0.05 * Math.sin(TAU * b / 8 + 0.9); C[BEND] += k * (0.035 * kick + 0.022 * slow - 0.045 * breath); C[PITCH] += k * (0.018 * kick - 0.012 * breath); C[UPL] += k * (0.10 * breath - 0.03 * loud); C[UPR] += k * (0.10 * breath - 0.03 * loud); add(p, BROW, k * (0.45 * breath + 0.12 * kick)); add(p, FROWN, 0.12 * k * loud); toeTap(p, 0, mod(b, 2) / 2, k);
  const I = p.play; if (!I) return; I.blow = k * loud * (0.62 + 0.38 * Math.exp(-ago * 2)); I.way[0] = k * (0.05 * breath - 0.035 * kick); I.way[1] = 0.03 * k * sway; const [m, t] = since(b + 0.13, BASS, 16), now = valves(p, m), was = valves(p, m - 1), e = glide(0, 0.11, t); for (let f = 0; f < 4; f++) { I.press[1][f] = -0.19 * k * (1 - mix(was[f], now[f], e)); I.press[0][f] = -0.05 * k * breath; }
}
/** What a clarinet does with a bar, in eighths: talks, holds on to one, waits and answers. */
const BARS = [[0, 1, 2, 3, 4, 5, 6, 7], [0, 6, 7], [2, 3, 4, 5]] as const, barOf = (p: Puppet, n: number) => n % 4 === 3 ? 1 : n % 4 === 0 ? 0 : n % 4 === 1 ? (luck(p.seed + 7, n) < 0.55 ? 1 : 0) : luck(p.seed + 7, n) < 0.6 ? 2 : 0, begins = (p: Puppet, i: number) => (BARS[barOf(p, Math.floor(i / 8))] as readonly number[]).includes(mod(i, 8)), stopped = (p: Puppet, i: number) => Math.round(3 + 3.4 * Math.sin(i * 1.32 + 2 * luck(p.seed + 3, Math.floor(i / 8))));
function reed(p: Puppet, C: Arr, k: number): void {
  const e = eighth(p.beats), b = p.beats, find = (x: number) => { let i = Math.floor(x); for (let n = 0; n < 24 && !begins(p, i); n++) i--; return i; }, i = find(e), ago = e - i; let j = i + 1; for (let n = 0; n < 24 && !begins(p, j); n++) j++; let h = i - 1; for (let n = 0; n < 24 && !begins(p, h); n++) h--; const len = j - i, held = len > 3 ? 1 : 0, air = held ? Math.min(len - 0.9, 5.2) : len, loud = glide(-0.05, 0.12, ago) * (1 - glide(air - 0.3, air, ago)), sing = held * glide(0.4, 2.4, ago) * (1 - glide(air - 0.8, Math.min(len, air + 0.7), ago)), breath = held * hump(air + 0.05, len, ago), busy = 1 - mix(i - h > 3 ? 1 : 0, held, glide(0, 1.3, ago)), sway = Math.sin(TAU * (b + 1.1) / 8), dip = 0.5 + 0.5 * Math.cos(Math.PI * (b - 1));
  C[X] += k * 0.016 * p.u * sway; C[ROLL] += k * 0.028 * sway; C[SIDE] -= k * 0.05 * sway; C[TWIST] += k * 0.07 * Math.sin(TAU * b / 8 + 2.2); C[Y] -= k * p.u * (0.007 + 0.013 * dip * (0.5 + 0.5 * busy) - 0.004 * sing); C[BEND] += k * (0.045 * busy + 0.02 * dip * busy - 0.085 * sing - 0.03 * breath); C[PITCH] += k * (0.03 * busy - 0.02 * sing); C[TILT] += k * 0.06 * sing * Math.sin(b * 0.4); C[UPL] += k * (0.11 * breath + 0.05 * sing); C[UPR] += k * (0.11 * breath + 0.05 * sing); add(p, BROW, k * (0.4 * sing + 0.35 * breath)); add(p, WORRY, 0.35 * k * sing); add(p, LID, -0.85 * k * sing); add(p, SQUINT, 0.2 * k * busy); toeTap(p, 1, mod(b + 1, 2) / 2, 0.8 * k * (1 - 0.7 * sing));
  const I = p.play; if (!I) return; I.blow = k * loud; I.way[0] = k * (0.20 * sing - 0.05 * busy + 0.03 * dip * busy); I.way[1] = 0.05 * k * Math.sin(TAU * b / 8 + 2.2); I.way[2] = 0.04 * k * sway; const x = e + 0.16, m = find(x), now = stopped(p, m), was = stopped(p, m - 1), q = glide(0, 0.2, x - m); for (let f = 0; f < 6; f++) { const on = mix(was > f ? 1 : 0, now > f ? 1 : 0, q), h = f < 3 ? 0 : 1; I.press[h][f % 3] = -0.24 * k * (1 - on); } I.press[0][3] = k * (-0.10 - 0.08 * luck(p.seed, Math.floor(e / 2))); I.press[1][3] = -0.12 * k * luck(p.seed + 9, Math.floor(e / 3));
}
/** The left goes round and never leaves; the right falls on two and four, and in between when it feels like it. */
function sweepAndTap(p: Puppet, C: Arr, k: number): void {
  const b = p.beats, bar = Math.floor(b / 4), ghost = (n: number) => luck(p.seed + 13, bar * 4 + n) < 0.62, on = [1, ...(ghost(1) ? [1 + TIME.swing] : []), 3, ...(ghost(3) ? [3 + TIME.swing] : [])], x = mod(b, 4); let i = on.length - 1; while (i >= 0 && on[i] > x) i--; const from = i < 0 ? on[on.length - 1] - 4 : on[i], to = i + 1 < on.length ? on[i + 1] : on[0] + 4, gap = to - from, u = (x - from) / gap, soft = to % 1 > 0.2 ? 0.45 : 1, fall = u < Math.min(0.3, 0.16 / gap) ? 0 : Math.sin(Math.PI * clamp((u - Math.min(0.3, 0.16 / gap)) / (1 - Math.min(0.3, 0.16 / gap)), 0, 1)) ** 1.2 * Math.min(1, gap * 0.75) * soft, back = 0.5 + 0.5 * Math.cos(Math.PI * (b - 1)), sway = Math.sin(TAU * b / 8 + 1.9);
  C[BEND] += k * (0.05 + 0.02 * back); C[SIDE] += k * 0.045 * sway; C[TWIST] += k * 0.05 * Math.sin(Math.PI * b); C[NOD] += k * (0.075 * back - 0.01); C[TILT] += k * 0.05 * Math.sin(TAU * b / 8); C[TURN] += 0.05 * k * sway; C[UPR] += k * 0.05 * fall; C[UPL] += k * 0.03 * Math.sin(Math.PI * b + 1); add(p, SMILE, 0.28 * k); add(p, SQUINT, 0.16 * k); add(p, LIP, 0.2 * k * back); heelTap(p, 0, mod(b, 1), k); toeTap(p, 1, mod(b + 1, 2) / 2, 0.7 * k);
  const I = p.play; if (!I) return; const L = I.tips[0], R = I.tips[1], a = -Math.PI * (b + 0.25), push = 1 + 0.12 * Math.cos(a - 0.6), left = i < 0 ? 0 : i; L[0] = mix(L[0], 0.054 + 0.050 * push * Math.cos(a), k); L[1] = mix(L[1], 0.098 + 0.034 * push * Math.sin(a), k); L[2] = mix(L[2], 0.002, k); L[3] += k * 0.16 * Math.cos(a); L[4] = mix(L[4], 0.27, k);
  const spot = (n: number) => 0.022 * (luck(p.seed + 17, n) - 0.5), n = Math.floor(b / 4) * 5 + left; R[0] = mix(R[0], -0.050 + mix(spot(n), spot(n + 1), glide(0.2, 1, u)) - 0.02 * fall, k); R[1] = mix(R[1], 0.108 - 0.02 * fall, k); R[2] = mix(R[2], 0.001 + 0.10 * fall, k); R[4] = mix(R[4], 0.28 - 0.48 * fall, k);
}
/** Two bars of words and a breath, in eighths. The last one is long. */
const LINE = [0, 2, 3, 4, 6, 7, 8] as const, AIR = 13.4, VOICE = ['aa_02', 'ao_03', 'ey_eh_uh_04', 'y_iy_ih_ix_06', 'er_05', 'w_uw_07'] as const;
/** How far open, how much of the line is the long note, how much of it is breath, which word. */
function sung(p: Puppet): readonly [number, number, number, number] {
  const e = eighth(p.beats + .04), [n, ago, left] = since(e, LINE, 16);
  const last = mod(n, LINE.length) === LINE.length - 1, len = last ? AIR - 8 : ago + left;
  const wide = last ? 1 : .45 + .4 * luck(p.seed + 23, n);
  return [
    wide * glide(.04, .42, ago) * (1 - glide(len - .4, len, ago)) * (last ? 1 - .25 * glide(1, 4, ago) : 1),
    last ? glide(.3, 2, ago) * (1 - glide(len - .8, len + .6, ago)) : 0,
    last ? hump(len + .2, 7.96, ago) : 0, n,
  ];
}
function song(p: Puppet, C: Arr, k: number): void {
  const b = p.beats, [open, long, breath] = sung(p), hips = Math.sin(Math.PI * (b - 0.5)), slow = Math.sin(TAU * b / 8 + 0.4);
  C[X] += k * 0.024 * p.u * hips; C[ROLL] += k * 0.075 * hips; C[SIDE] -= k * 0.085 * hips; C[Y] -= k * p.u * (0.010 + 0.006 * Math.cos(TAU * b)); C[YAW] += k * 0.05 * slow; C[TWIST] -= k * 0.06 * slow; C[BEND] += k * (0.02 - 0.07 * long - 0.03 * breath); C[NOD] += k * (0.03 - 0.13 * long + 0.03 * Math.cos(TAU * b)); C[TILT] += k * (0.07 * slow + 0.05 * long); C[UPL] += k * (0.09 * breath + 0.03 * long); C[UPR] += k * 0.09 * breath; add(p, BROW, k * (0.5 * long + 0.25 * open)); add(p, WORRY, 0.4 * k * long); add(p, LID, -k * long * (luck(p.seed + 29, Math.floor(b / 8)) < 0.6 ? 1.1 : 0.3)); add(p, SMILE, k * (0.30 - 0.18 * long)); singer(p); toeTap(p, p.o, mod(b, 1), .45 * k); if (p.pose === 'stand') C[X] -= .02 * sg(p.h) * k * p.u;
}
/** One hand on the hip keeps the beat there; the other opens when the line does. */
function songArms(p: Puppet): void {
  const b = p.beats, s = p.o; hip(p, s, p.env);
  const g = p.A[s], up = bounce(mod(b, 1), .3);
  p.dir(s, .026 * up * p.u, .012 * up * p.u, .010 * up * p.u, v, 0);
  for (let i = 0; i < 3; i++) g[i] += v[i];
  g[10] -= .25 * up; g[12] -= .22 * up; if (up > .02) p.firm[s] = 0;
  // The arm carries through the swung syllables, opening further on each
  // second line. Change its reach only once it's come to rest.
  const phrase = mod(b + .04, 16), line = phrase % 8;
  const wave = glide(3.9, 5.95, line) * (1 - glide(6, 7.98, line));
  const r = wave * (phrase >= 8 ? 1 : .55);
  p.hand(p.h, p.env * wave, .16 + .20 * r, -.86 + .44 * r + .02 * Math.sin(b * 2.1),
    .30 + .30 * r, .12 + .26 * r, .05 + .18 * r, .95, -.55, .70 * r + .1, .20, .42, -.85, -.38, 'palm');
}
function songFace(p: Puppet, k: number): void { const [open, long, breath, n] = sung(p), w = mod(n, LINE.length) === LINE.length - 1 ? (luck(p.seed + 31, n) < 0.5 ? 0 : 1) : Math.floor(luck(p.seed + 37, n) * 5.99); show(p, VOICE[w], 0.85 * open * k); show(p, 'jawOpen', k * (0.16 * open + 0.16 * long + 0.22 * breath)); if (w === 1 || w === 5) show(p, 'mouthFunnel', 0.35 * open * k); }
/** The one hand she kept: the bass on one and three, and what goes over it on two and four. */
function leftHand(p: Puppet): void {
  if (p.at.on) { v[0] = p.at.p[0]; v[1] = p.at.p[1]; v[2] = p.at.p[2]; } else { v[0] = 0.21; v[1] = 0.652; v[2] = 0.472; } const b = p.beats, n = Math.floor(b), f = b - n, low = (m: number) => m % 2 === 0, x = (m: number) => (low(m) ? 0.075 : -0.075) + 0.05 * (luck(p.seed + 41, m) - 0.5), a = glide(0.4, 0.9, f); v[0] += mix(x(n), x(n + 1), a); v[1] += 0.002 + 0.040 * p.u * bounce(f, 0.42); put(p, 0, p.env, v, 0, 'tips', -0.08, -0.26, 1, 0.05, 1, 0.30, 0.85, -0.42, -0.32, 'claw'); const g = p.A[0]; g[10] += low(n) ? 0.16 : -0.02; g[12] -= low(n) ? 0.12 : 0;
}
