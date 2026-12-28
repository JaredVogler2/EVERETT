// How a body is when it has somewhere to be: standing, walking, on a bench, on
// one knee, at a wheel, asleep. Each stance says where the pelvis goes, how
// the back rises out of it, where the feet are and where hands come to rest.
import { ARM, B } from './bones.ts';
import { SWING } from './feel.ts';
import type { Self } from './gaits.ts';
import { clamp, mix, ramp, type Arr } from './rig.ts';
import type { Stance } from './types.ts';
import { arc, BEND, FOL, FOR, LEVEL, NOD, PITCH, ROLL, SIDE, SPIN, TILT, TURN, TWIST, UPL, UPR, X, Y, YAW, Z } from './parts.ts';
import type { Puppet } from './puppet.ts';

const P0 = new Float64Array(12);
export const riseTime = (s: Stance, me: Self): number => (s === 'lie' ? 1.5 : s === 'kneel' || s === 'crouch' ? 0.8 : 0.72) * (1 + 0.6 * me.old - 0.15 * me.kid);
const leg = (l: Arr, x: number, y: number, z: number, yaw: number, pitch: number, toe: number, kx: number, ky: number, kz: number, down = 1) => { l[0] = x; l[1] = y; l[2] = z; l[3] = yaw; l[4] = pitch; l[5] = 0; l[6] = toe; l[7] = down; l[8] = kx; l[9] = ky; l[10] = kz; l[11] = 0; };
/** Height of the ankle, sole flat. */
const ankle = (p: Puppet) => p.rig.J[B.footL * 3 + 1];
/** How far the joint of the hip is above whatever is being sat on. */
export const cushion = (p: Puppet) => (p.body.rThi * 1.08 + 6) / 1000;

/** The way somebody carries themselves, whatever they are doing: years, temper and the kind of day it has been. */
function bearing(p: Puppet, C: Arr, k: number) {
  const me = p.me, m = p.mood, t = me.temper, slump = 0.13 * me.old - 0.05 * t.pride + 0.03 * (me.luck(3) - 0.4) - 0.03 * me.kid, H = p.mind.heart, off = me.luck(8) < 0.5 ? -1 : 1, loose = -0.10 * Math.max(0, m.ease) * (m.feel ? 0 : 1);
  C[BEND] += (slump + H.bearing(0)) * k; C[PITCH] += (-0.35 * slump + H.bearing(1) + 0.03 * Math.max(0, m.wary)) * k; C[NOD] += H.bearing(2) - 0.03 * t.pride; C[TILT] += H.bearing(3) * off; C[TURN] += H.bearing(4) * off; C[TILT] += 0.035 * (me.luck(5) - 0.5) + 0.03 * (me.luck(6) - 0.5) * t.warmth;
  const up = H.bearing(5) + 0.11 * loose, fo = 0.05 + 0.10 * slump + H.bearing(6) + 0.10 * loose - 0.05 * t.pride + 0.04 * me.old; C[UPL] += up + 0.02 * (me.luck(7) - 0.5); C[UPR] += up - 0.02 * (me.luck(7) - 0.5); C[FOL] += fo; C[FOR] += fo;
}

export function poseBody(p: Puppet, C: Arr, L: [Arr, Arr]): void {
  if (p.mode === 2) { going(p, C, L); return; }
  const me = p.me, u = p.u, b = p.body, J = p.rig.J, hipX = J[B.hipL * 3], thigh = p.rig.legs[0].l1, shin = p.rig.legs[0].l2, ah = ankle(p), t = p.clock, w = p.mind.weight, own = me.luck;
  switch (p.pose) {
    case 'stand': case 'helm': case 'lean': {
      p.planted(L, 0.02 + 0.06 * own(30) + 0.05 * b.r); const mx = (L[0][0] + L[1][0]) / 2, mz = (L[0][2] + L[1][2]) / 2, half = Math.abs(L[0][0] - L[1][0]) / 2, lean = p.pose === 'lean', helm = p.pose === 'helm', soft = 0.001 + 0.012 * me.old + 0.004 * me.kid;
      C[X] = mx + w * clamp(half * 0.58, 0.02 * u, 0.062 * u) * (helm ? 0.4 : 1); C[Z] = mz + 0.004 * u; C[Y] = p.rig.hip - soft * u; const r = helm ? 0.4 : 1; C[ROLL] = 0.07 * w * r * (1 - 0.4 * me.old); C[SIDE] = -0.082 * w * r * (1 - 0.4 * me.old); C[YAW] = 0.075 * w * r + (L[0][3] + L[1][3]) * 0.12; C[TWIST] = -0.05 * w * r; C[TILT] = 0.02 * w;
      bearing(p, C, 1); if (helm) { const k = toWheel(p, C); C[PITCH] += 0.03 + 0.5 * k; C[BEND] += 0.03 + 0.6 * k; }
      if (lean) { const f = fitLean(p); C[Z] += f[0]; C[PITCH] += f[1]; C[BEND] += f[2]; C[UPL] += f[3]; C[UPR] += f[3]; }
      return;
    }
    case 'sit': case 'perch': case 'drive': {
      const hy = p.seat + cushion(p), dangle = hy - ah > shin + thigh * 0.36 ? 1 : 0, high = p.seat > 0.6 * u && !me.kid ? ramp(0.55 * u, 0.8 * u, p.seat) : 0, perch = p.pose === 'perch', drive = p.pose === 'drive', tuck = own(31) < 0.5 ? 1 : -1, open = (0.06 + 0.09 * (1 - me.fem) + 0.12 * b.r + 0.05 * own(32)) * (1 - 0.4 * me.kid) * (1 - 0.7 * me.skirt);
      C[X] = 0.012 * u * w; C[Y] = hy; C[Z] = perch ? 0.03 * u : 0; C[PITCH] = perch ? -0.06 : drive ? -0.13 : -0.17; C[BEND] = perch ? 0.09 : drive ? 0.13 : 0.18; C[ROLL] = 0.035 * w; C[SIDE] = -0.05 * w; C[TWIST] = 0.03 * w; bearing(p, C, 0.9); if (drive) { const k = toWheel(p, C); C[PITCH] += 0.6 * k; C[BEND] += 0.5 * k; }
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1, a = s * open, x = s * (hipX * 1.05 + 0.006 * u) + Math.sin(a) * thigh, fore = drive ? (i ? 0.13 : 0.02) : s === tuck ? 0.05 : -0.045 * (perch ? 1.8 : 1);
        if (dangle) { const sw = 0.24 * Math.sin(t * (3.1 + own(33)) + (i ? 2.2 : 0)) * (0.35 + 0.65 * Math.sin(t * 0.31 + own(34) * 6) ** 2) * me.kid + 0.10, kz = Math.cos(a) * thigh * 0.985; leg(L[i], x, hy - thigh * 0.1 - shin * Math.cos(sw), kz + shin * Math.sin(sw), a * 0.6, 0.32 - sw * 0.5, 0.05, Math.sin(a), 0.7, 1, 0); }
        else if (high > 0) leg(L[i], x * 1.05, ah, mix(thigh, 0.42 * (thigh + shin), high) + (s === tuck ? 0.12 : -0.04) * u, a * 0.6 + s * 0.1, 0, 0, Math.sin(a), 0.5, 1);
        else { const drop = clamp((hy - ah - shin) / thigh, -0.7, 0.5), z = thigh * Math.sqrt(1 - drop * drop) + (fore + 0.015) * u, back = fore < -0.03 && !drive ? 0.34 : 0, bf = J[B.toeL * 3 + 2] - J[B.footL * 3 + 2]; leg(L[i], x + s * 0.01, ah + bf * Math.sin(back) * 0.8, z, a * 0.7 + s * 0.12, back, -back, Math.sin(a * 1.3), 0.7, 0.8); }
      } return;
    }
    case 'kneel': {
      const down = own(35) < 0.35 ? 0 : 1, hy = thigh + (b.rKnee * 0.8) / 1000 + 0.01 * u, bf = J[B.toeL * 3 + 2] - J[B.footL * 3 + 2]; C[Y] = hy; C[Z] = -0.01 * u; C[PITCH] = 0.05; C[BEND] = 0.08; bearing(p, C, 1); C[ROLL] = (down ? 1 : -1) * 0.04; C[SIDE] = (down ? -1 : 1) * 0.04;
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; if (i === down) leg(L[i], s * hipX * 1.25, bf * 0.9 + 0.012, -shin * 0.965, s * 0.05, 1.22, -1.05, s * 0.1, -0.7, 0.8); else leg(L[i], s * (hipX * 1.35 + 0.02 * u), ah, thigh * 0.94, s * 0.16, 0, 0, s * 0.18, 1, 0.5); } return;
    }
    case 'crouch': {
      const up = 0.62, bf = J[B.toeL * 3 + 2] - J[B.footL * 3 + 2]; C[Y] = 0.365 * u * (0.9 + 0.2 * b.r) + 0.02; C[Z] = -0.15 * u; C[PITCH] = 0.3; C[BEND] = 0.34; bearing(p, C, 1);
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, z = (i ? 0.03 : -0.03) * u - bf * 0.55, lift = i ? up : up * 0.75; leg(L[i], s * (hipX + (0.03 - 0.025 * me.skirt) * u), J[B.toeL * 3 + 1] + (ah - J[B.toeL * 3 + 1]) * Math.cos(lift) + bf * Math.sin(lift), z, s * (0.34 - 0.2 * me.skirt), lift, -lift, s * (0.5 - 0.44 * me.skirt), 0.35, 1); } return;
    }
    default: {
      // On the back, eyes over the mark, feet towards +Z. Asleep, over on one side with the knees drawn up.
      const E = p.eye[1] - p.rig.hip, on = p.seat + (b.db[1] + 12) / 1000, side = p.mind.asleep, s0 = own(36) < 0.5 ? 1 : -1; C[LEVEL] = 0; C[Y] = on + side * 0.035 * u; C[Z] = E * 0.985; C[PITCH] = -Math.PI / 2 + 0.02; C[BEND] = 0.05 + 0.22 * side; C[NOD] = 0.10 + 0.16 * side; C[SPIN] = s0 * 1.28 * side; C[TWIST] = s0 * 0.12 * side; C[UPL] = C[UPR] = 0.04; C[FOL] = C[FOR] = 0.05 + 0.2 * side;
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, top = s === -s0 ? 1 : 0, x = s * hipX * 1.5, z = C[Z] + (thigh + shin) * 0.985; leg(L[i], mix(x, s0 * (0.36 + 0.05 * top) * u, side), mix(p.seat + 0.055 * u, p.seat + (0.06 + 0.13 * top) * u, side), mix(z, C[Z] + (0.52 + 0.1 * top) * (thigh + shin), side), mix(s * 0.32, s0 * 1.2, side), mix(-1.12, -0.9, side), 0, mix(s * 0.35, s0, side), mix(1, 0.15, side), mix(0, 0.5, side), 0); }
    }
  }
}

/** How far back the hips go and how far over the back comes, for forearms on a rail of this height. Worked out once for each height. */
const LEAN = new Float64Array(4);
function fitLean(p: Puppet): Arr {
  const u = p.u, rail = p.seat > 0.6 ? p.seat : 1.0, me = p.me; if (p.seat < 0) { LEAN[0] = -0.11 * u; LEAN[1] = -0.14; LEAN[2] = 0.09; LEAN[3] = 0.02; return LEAN; }
  // Elbow on the rail: the shoulder comes down until the upper arm can stand on it.
  const arm = p.rig.arms[0].l1, sh = p.rig.J[(B.clavL + 1) * 3 + 1], drop = sh - 0.012 * u - (rail + 0.045 + arm * 0.93), tall = clamp(drop / u, -0.12, 0.62); LEAN[0] = -(0.05 + 0.20 * Math.max(0, tall)) * u; const a = Math.acos(clamp(1 - Math.max(0, tall * u) / (sh - p.rig.hip), 0.2, 1)); LEAN[1] = a * 0.66; LEAN[2] = a * 0.42 + 0.04; LEAN[3] = tall < 0 ? clamp(-tall * 1.3, 0, 0.2) : 0.05; void me; return LEAN;
}

/** On the move. */
function going(p: Puppet, C: Arr, L: [Arr, Arr]): void {
  const st = p.st, s = p.style, u = p.u, phi = st.phi, m = st.m, amp = clamp(st.speed / m.v, 0, 1.12), a = Math.sqrt(amp), th = Math.PI * (phi + (st.side(0) === 0 ? 0 : 1)), c = Math.cos(th), n = Math.sin(th), spin = p.spinning, live = spin ? 1 : Math.min(1, phi * 1.4) * Math.min(1, (st.N - phi) * 1.4);
  p.planted(L, 0.03 + 0.06 * p.body.r); C[X] = s.sway * n * live * (spin ? 1.25 : 1) * (0.45 + 0.55 * a); C[Y] = p.rig.hip - 0.008 * u; C[Z] = 0; if (s.run > 0) { C[Y] -= (0.045 * a) * p.leg; C[Y] -= s.bounce * a * Math.cos(2 * Math.PI * (phi - m.over)); } else C[Y] -= 0.006 * u * a;
  const go = clamp(Math.atan(st.push / 9.81) * 0.85, -0.13, 0.26), lean = s.lean * amp * a + go, lat = clamp(st.speed * st.rate / 9.81, -0.3, 0.3), lame = m.limp > 0 ? (m.bad === 0 ? n : -n) * a : 0;
  C[YAW] = -s.hip * c * a; C[ROLL] = s.roll * Math.sin(th + 0.35) * a * live - 0.55 * lat; C[TWIST] = (s.hip + s.twist) * Math.cos(th - 0.15) * a + clamp(st.lead, -0.6, 0.6) * 0.3; C[SIDE] = -s.roll * 0.9 * Math.sin(th + 0.35) * a * live - 0.45 * lat; C[PITCH] = lean * 0.6; C[BEND] = lean * 0.4 + s.stoop * (0.4 + 0.6 * a) + 0.012 * Math.cos(2 * th) * a;
  if (lame !== 0) { const k = Math.max(0, lame), d = m.bad === 0 ? 1 : -1; C[SIDE] -= d * 0.13 * k; C[X] += d * 0.012 * u * k; C[BEND] += 0.07 * k; C[Y] -= 0.012 * u * Math.max(0, -lame); } if (p.gait === 'shuffle') C[BEND] += 0.02 * n; bearing(p, C, 0.7); C[UPL] += 0.02 * s.run; C[UPR] += 0.02 * s.run; C[TILT] += -0.3 * lat;
}

// ---- hands at rest --------------------------------------------------------
/** What the arms do when nobody has told them anything. */
export function poseArm(p: Puppet, s: 0 | 1, g: Arr): void {
  const me = p.me, b = p.body, u = p.u, own = me.luck, sit = p.pose === 'sit' || p.pose === 'perch', k = s ? -1 : 1, tight = p.mind.tight * 0.5;
  // Clear of the hips, by whatever the hips need.
  const J = p.rig.J, wide = p.waist(J[B.hipL * 3 + 1] + 0.02) + (b.rWri + 12) / 1000, sx = J[(B.clavL + 2) * 3], out = Math.max(0.035, Math.asin(clamp((wide - 0.02 - sx) / (p.arm + 0.05), -0.2, 0.6))) + 0.012 + 0.02 * b.b;
  if (p.mode === 2) {
    const st = p.st, y = p.style, amp = Math.sqrt(clamp(st.speed / st.m.v, 0, 1.12)) * p.mind.heart.pace(SWING), th = Math.PI * (st.phi + (st.side(0) === 0 ? 0 : 1)) - 0.22 - 0.1 * y.run, f = (s ? 1 : -1) * Math.cos(th) * amp, still = p.held[s] ? 0.4 : 1, swing = f * y.arm * still * (f > 0 ? 1.08 : 0.92) - 0.05 * (1 - y.run) + 0.10 * y.run - (p.C[PITCH] + p.C[BEND]) * 0.25, bent = y.elbow * mix(0.55, 1, amp) + y.arm * 0.55 * Math.max(0, f) * (1 - y.run) - 0.32 * f * y.run * -1 + 0.08;
    p.hang(s, g, swing, out + 0.02 * y.run + 0.16 * clamp((6 - me.age) / 3, 0, 1), bent, y.cross + 0.18 * Math.max(0, f), 0.32 - 0.3 * y.run, 0.05 + 0.08 * f, y.run > 0 ? 'loose' : 'rest', true); return;
  }
  if (p.pose === 'lie') { lying(p, s, g); return; } if (p.pose === 'drive' || p.pose === 'helm') { steering(p, s, g); return; }
  if (p.pose === 'lean' && p.seat >= 0) { railing(p, s, g); return; }
  if (p.pose === 'kneel' || p.pose === 'crouch') { onLeg(p, s, g, p.pose === 'crouch' ? 0.86 : 0.72, 0.0); return; }
  if (sit) { lap(p, s, g); return; }
  const w = p.mind.weight, breathe = p.mind.breath * 0.012, sway = p.mind.drift(s) * 0.02; const way = p.mind.rest; p.hang(s, g, 0.05 + sway + 0.02 * k * w - p.C[BEND] * 0.1, out + breathe + 0.035 * tight, 0.17 + 0.10 * own(60) + 0.12 * tight + 0.10 * me.old, 0.25, 0.30 + 0.25 * own(61), 0.07, 'rest', true);
  const r = p.mind.restW;
  if (way === 0 || r <= 0) return;
  G2.set(g);
  clasp(p, s, G3, way);
  arc(g, G2, G3, r);
  if (r < 1) {
    bow(g, k, releaseArc(p, s), r);
    if (way === 5) g[0] += k * .08 * u * 4 * r * (1 - r);
    if (way === 7) g[0] += k * .018 * u * 4 * r * (1 - r);
  }
}
const G2 = new Float64Array(16), G3 = new Float64Array(16);
const v = new Float64Array(12);
/** One hand cups the other elbow. Follow the elbow even while the other
 * hand rises to the face, with the palm in front and fingers round behind. */
function holdElbow(p: Puppet, s: 0 | 1, g: Arr): void {
  const { rig, body, u } = p, k = s ? -1 : 1;
  const b = (rig.arms[1 - s].i + ARM.elb) * 3, P = rig.P;
  const thick = (.040 + .012 * body.b + .010 * body.r) * u;
  p.dir(s, -.84, .06, -.50, v, 3);
  p.dir(s, -.48, .10, .86, v, 6);
  p.dir(s, 1, -.76, .85, v, 9);
  p.touch(s, 0, P[b] + k * thick * .35, P[b + 1] - .01 * u, P[b + 2] + thick, 'palm',
    v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], 'loose', g);
}

/** Move a free hand round the torso. A clasp behind the back must first
 * swing out past the hip. Keep the pole on the same side as the elbow. */
export function bow(g: Arr, side: number, distance: number, t: number): void {
  if (!distance) return;
  const z = distance * 4 * t * (1 - t), out = Math.abs(z);
  g[0] += side * out * (distance < 0 ? 1.04 : .78);
  g[1] += out * .26;
  g[2] += z;
  g[3] += side * out * 3.65;
}

/** A clasp behind the back must open behind it. A hand on a pocket
 * only needs to come out a little. Use the same sides as clasp below. */
export function releaseArc(p: Puppet, s: 0 | 1): number {
  const h = p.me.lefty ? 1 - s : s, u = p.u;
  switch (p.mind.rest) {
    case 1: case 8: return .195 * u;
    case 2: return -.195 * u;
    case 3: return .06 * u;
    case 4: return h ? .06 * u : 0;
    case 5: return (h ? .025 : .242) * u; // The held elbow lifts a little as the other hand lets go.
    case 6: return h ? .14 * u : 0;
    default: return 0;
  }
}

// Palm direction, back of the hand and elbow pole in the body's own frame.
// Keep these out of the per-frame loop.
type Direction = [number, number, number];
const A1: Direction = [-.72, -.62, .25], N1: Direction = [.3, .12, .95];
const A2: Direction = [-.86, -.35, .15], N2: Direction = [.1, .1, 1];
const A3: Direction = [-.8, -.55, -.1], N3: Direction = [.05, .1, 1];
const A4: Direction = [-.03, -.88, .48], N4: Direction = [.93, 0, -.1];
const A6: Direction = [-.35, -.9, .1], N6: Direction = [.5, 0, .85];
const A8: Direction = [-.97, .1, -.12], N8: Direction = [-.35, .05, .93];
const front: Direction = [1.03, -.52, 1.05], behind: Direction = [1.2, -.14, -.92], side: Direction = [1.06, -.2, -.98];

function palm(p: Puppet, s: 0 | 1, g: Arr, bone: number, x: number, y: number, z: number,
  a: Direction, n: Direction, e: Direction, curl: 'rest' | 'loose' | 'cradle' | 'hook') {
  p.on(bone, s, x, y, z, v, 0);
  p.dir(s, a[0], a[1], a[2], v, 3);
  p.dir(s, n[0], n[1], n[2], v, 6);
  p.dir(s, e[0], e[1], e[2], v, 9);
  p.touch(s, 0, v[0], v[1], v[2], 'palm', v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], curl, g);
}

/** The palms meet in front of the clothing. A toddler's shorter reach
 * brings the clasp higher. Use the same handedness as releaseArc. */
function clasp(p: Puppet, s: 0 | 1, g: Arr, way: number) {
  if (p.held[s]) { g.set(G2); return; }
  const { body, u, me } = p, h = me.lefty ? 1 - s : s;
  const hy = p.rig.J[B.hipL * 3 + 1], wy = body.waistY / 1000;
  const small = clamp((6 - me.age) / 3, 0, 1);
  if (way === 1) {
    const wring = p.mind.heart.w[1] * .011 * u * Math.sin(p.clock * 3.1 + me.luck(44) * 6) * (.5 + .5 * Math.sin(p.clock * .53));
    const z = p.belly(hy + .06 * u) + (.113 + .042 * small) * u;
    if (h) palm(p, s, g, B.hips, -.012 * u + wring, hy + (.122 + .075 * small) * u, z, A1, N1, front, 'loose');
    else palm(p, s, g, B.hips, -.03 * u - wring, hy + (.129 + .075 * small) * u + wring * .5, z + .03 * u, A2, N2, front, 'loose');
  } else if (way === 2) {
    const z = p.back(hy + .06 * u) - .105 * u;
    if (h) palm(p, s, g, B.hips, -.02 * u, hy + .122 * u, z, A3, N3, behind, 'loose');
    else palm(p, s, g, B.hips, -.03 * u, hy + .127 * u, z - .03 * u, A3, N3, behind, 'cradle');
  } else if (way === 3 || way === 4 && h) {
    // Fingers at the edge of the pocket. There is no hole in the cloth.
    const x = p.waist(hy - .02 * u) + (.031 + .05 * me.kid + .02 * me.skirt) * u;
    palm(p, s, g, B.hips, x, hy + .018 * u, p.belly(hy) * .92, A4, N4, side, 'rest');
  } else if (way === 5) {
    if (h) p.hang(s, g, 1.02 + .235 * small, .055, 1.94, .64, .42, .08, 'rest');
    else holdElbow(p, s, g);
  } else if (way === 6 && h) {
    const y = wy - .03 * u;
    palm(p, s, g, B.hips, p.waist(y) * .9, y, p.belly(y) + .073 * u, A6, N6, side, 'hook');
  } else if (way === 7) {
    p.hang(s, g, .1, .1 + .05 * p.mind.tight, .34, .25, .42, .1, 'fist', true);
  } else if (way === 8) {
    // One forearm over the other. Bind both to the spine so they cannot
    // chase each other's previous pose on a turn.
    const y = wy + ((h ? .155 : .055) + .04 * small) * u;
    palm(p, s, g, B.spine, -p.waist(wy) * .7, y, p.belly(y) + (.128 + .006 * small) * u, A8, N8, front, 'loose');
  } else g.set(G2);
}

/** A palm on a thigh, f of the way to the knee. */
export function onLeg(p: Puppet, s: 0 | 1, g: Arr, f: number, inside: number): void {
  const P = p.rig.P, l = p.rig.legs[s].i, h = (l + 1) * 3, n = (l + 3) * 3, k = s ? -1 : 1, r = (mix(p.body.rMid, p.body.rKnee, f) + 13) / 1000 + /* a skirt lies over the lap higher than the leg in it */ 0.016 * p.u * p.me.skirt; let dx = P[n] - P[h], dy = P[n + 1] - P[h + 1], dz = P[n + 2] - P[h + 2]; const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= d; dy /= d; dz /= d; let nx = 0.25 * k - inside * k, ny = 1, nz = 0.12; const q = nx * dx + ny * dy + nz * dz; nx -= q * dx; ny -= q * dy; nz -= q * dz; const m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= m; ny /= m; nz /= m;
  p.touch(s, 0, P[h] + dx * d * f + nx * r, P[h + 1] + dy * d * f + ny * r, P[h + 2] + dz * d * f + nz * r, 'palm', dx - k * 0.3, dy, dz, nx, ny, nz, k * 0.8, -0.35, -0.5, 'cradle', g);
}
function lap(p: Puppet, s: 0 | 1, g: Arr): void {
  const me = p.me, way = p.mind.rest, P = p.rig.P, k = s ? -1 : 1, u = p.u, first = (s === 1) !== me.lefty; if (p.held[s]) { onLeg(p, s, g, 0.45, 0); return; }
  if (way % 3 === 1 || way % 3 === 2 && me.fem > 0.5) { // one hand in the other
    const y = P[1] + (0.03 + 0.016 * me.skirt) * u + p.body.rMid / 1000, z = Math.max(p.belly(p.rig.J[1]) + 0.05 * u, (P[(p.rig.legs[0].i + 1) * 3 + 2] + P[(p.rig.legs[0].i + 3) * 3 + 2]) / 2 * 0.92); p.dir(s, -0.86, first ? -0.12 : -0.05, 0.45, v, 0); p.dir(s, 0.1, first ? 0.95 : -0.85, first ? 0.2 : -0.4, v, 3); p.dir(s, 0.6, -0.7, -0.4, v, 6);
    p.touch(s, 0, -k * 0.012 * u, y + (first ? 0.045 : 0.012) * u, z, 'palm', v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], first ? 'cradle' : 'cradle', g); return;
  } if (way % 3 === 2) { onLeg(p, s, g, 0.8, 0.5); return; } onLeg(p, s, g, 0.55 + 0.12 * me.luck(62 + s), 0.05);
}
/** Forearms along a rail. */
function railing(p: Puppet, s: 0 | 1, g: Arr): void {
  const u = p.u, k = s ? -1 : 1, rail = p.seat > 0.6 ? p.seat : 1.0, S = p.S0, i = s * 3, first = (s === 1) !== p.me.lefty, z = Math.max(0.5 * u, S[i + 2] + 0.26 * u + p.rig.arms[s].l2 * 0.62), wr = (p.body.rWri + 6) / 1000, m = p.mind.drift(s) * 0.004;
  const x = k * (first ? 0.035 : 0.075) * u, y = rail + wr + 0.012 + m; p.dir(s, -0.55, -0.28 - (first ? 0.12 : 0), 0.78, v, 0); p.dir(s, 0.25, 0.9, 0.2, v, 3); p.dir(s, 0.95, -0.55, -0.12, v, 6); p.touch(s, 0, x, y, z, 'wrist', v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], first ? 'cradle' : 'loose', g);
}
/** How far somebody has to lean so that the far side of a wheel stays within reach when it is turned: radians. */
function toWheel(p: Puppet, C: Arr): number {
  const w = p.wheel, drive = p.pose === 'drive', J = p.rig.J, y = w ? w.y : drive ? 0.595 : 0.98, z = w ? w.z : drive ? 0.42 : 0.54, r = w ? w.r : drive ? 0.235 : 0.33, tilt = w ? w.tilt : drive ? 0.92 : Math.PI / 2, a0 = (B.clavL + ARM.arm) * 3, sy = J[a0 + 1] - p.rig.hip + C[Y], up = sy - C[Y];
  let need = 0; for (const turn of [-0.55, 0.55]) { const a = (drive ? 1.12 : 0.98) + turn, dx = Math.sin(a) * r - J[a0], dy = y + Math.cos(a) * r * Math.sin(tilt) - sy, dz = z + Math.cos(a) * r * Math.cos(tilt) - 0.055 * p.u - C[Z] - J[a0 + 2], most = 0.93 * p.arm, flat = Math.sqrt(Math.max(0, most * most - dx * dx - dy * dy)); need = Math.max(need, (dz - flat) / up); } return clamp(need, 0, 0.42);
}
/** Both hands on a wheel, lying nearly flat in a bus or standing up in a wheelhouse, and going round with it. */
function steering(p: Puppet, s: 0 | 1, g: Arr): void {
  const w = p.wheel, drive = p.pose === 'drive', y = w ? w.y : drive ? 0.595 : 0.98, z = w ? w.z : drive ? 0.42 : 0.54, r = w ? w.r : drive ? 0.235 : 0.33, tilt = w ? w.tilt : drive ? 0.92 : Math.PI / 2, k = s ? -1 : 1;
  // tilt turns the face from straight up (0) to facing the driver (90 degrees); a runs round the rim from the far edge towards this hand
  const grip = drive ? 1.12 : 0.98, a = clamp(p.steer, -0.7, 0.7) * k + grip + 0.03 * p.mind.drift(s), sa = Math.sin(a), ca = Math.cos(a), up = Math.sin(tilt), on = Math.cos(tilt), x = k * sa * r, py = y + ca * r * up, pz = z + ca * r * on, nx = 0, ny = on, nz = -up; void nx;
  // rim direction, away from the far edge
  const tx = k * ca, ty = -sa * up, tz = -sa * on; const ax = -k * 0.25 * sa + tx * 0.05, ay = 0.35 * up - 0.25 * on * 0 + ny * 0.1, az = 0.8 * on + 0.75 * up; void ty; void tz; p.touch(s, 0, x, py, pz, 'grip', ax, ay, az, k * sa * 0.75, ny * 0.8 + ca * up * 0.55, nz * 0.75 + ca * on * 0.4, k * 0.75, -0.75, -0.1, 'wrap', g);
}
function lying(p: Puppet, s: 0 | 1, g: Arr): void {
  const side = p.mind.asleep, u = p.u, s0 = p.me.luck(36) < 0.5 ? 0 : 1, J = p.rig.J, belly = s === s0 ? 0 : 1; if (side > 0.5) { // one hand under the cheek, the other fallen in front
    if (s === s0) { p.on(B.head, s, 0.055 * u, p.eye[1] - 0.045 * u, 0.02 * u, v, 0); p.dir(s, -0.1, 0.95, 0.25, v, 3); p.dir(s, 0.95, 0, 0.1, v, 6); p.dir(s, 0.4, -0.7, 0.5, v, 9); } else { p.on(B.chest, s, -0.02 * u, J[B.chest * 3 + 1] + 0.05 * u, p.belly(J[B.chest * 3 + 1]) + 0.17 * u, v, 0); p.dir(s, -0.75, 0.2, 0.6, v, 3); p.dir(s, 0.8, 0.1, 0.5, v, 6); p.dir(s, 0.6, -0.7, 0.3, v, 9); } p.touch(s, 0, v[0], v[1], v[2], 'palm', v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], 'cradle', g); return; }
  if (belly) { const y = J[B.spine * 3 + 1] + 0.03 * u; p.on(B.spine, s, 0.0, y, p.belly(y) + 0.012, v, 0); p.dir(s, -0.9, -0.25, 0.1, v, 3); p.dir(s, 0, 0.1, 1, v, 6); p.dir(s, 0.9, -0.3, -0.1, v, 9); p.touch(s, 0, v[0], v[1], v[2], 'palm', v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], 'cradle', g); } else p.hang(s, g, 0.05, 0.24, 0.22, 0.2, 0.6, 0, 'rest');
}
