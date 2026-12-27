// How the moving parts go together, and how they move when it is only
// clockwork. Pure functions of seconds. Angles in radians about each part's
// axis, through its own origin, in the space of the piece it is fixed to.
import { BIRDS } from './birds.ts';
import { ROBOT } from './club.ts';
import { BIRD } from './heron.ts';
import type { V3 } from './shop.ts';

export interface Part { piece: string; at: V3; axis: V3; name: string }
export interface Rig { parts: Part[] }

const m = (p: V3, from: V3 = BIRD.grip): V3 => [(p[0] - from[0]) / 1000, (p[1] - from[1]) / 1000, (p[2] - from[2]) / 1000], Z: V3 = [0, 0, 1];

// ---- the heron ------------------------------------------------------------------

/** Neck angle at which the end of the bill just meets the table he stands on. */
export const PECK = (() => { const [x, y] = BIRD.tip, r = Math.hypot(x, y); return -Math.asin(BIRD.hinge[1] / r) - Math.atan2(y, x); })();
/** Seconds from the first tap to each strike. */
export const STRIKES: readonly number[] = BIRD.strikes;
const fall = (t: number) => t * t, up = (t: number) => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); };
/**
 * Neck angle in radians, 0 at rest, negative bending down. Seconds run from the
 * first tap: strikes land at exactly 0, 0.34 and 1.76. He lifts a little before
 * the first one, hangs a long time before the last, and has to recover from it.
 */
export function heronPose(s: number): number {
  const [a, b, c] = STRIKES, lift = 0.2;
  if (s <= a - 0.34) return 0;
  if (s < a - 0.13) return lift * 0.6 * up((s - a + 0.34) / 0.21);
  if (s <= a) return lift * 0.6 + (PECK - lift * 0.6) * fall((s - a + 0.13) / 0.13);
  if (s <= b) { const t = (s - a) / (b - a), top = PECK * 0.52; return t < 0.6 ? PECK + (top - PECK) * Math.sin(t / 0.6 * Math.PI / 2) : top + (PECK - top) * fall((t - 0.6) / 0.4); }
  if (s < c - 0.12) {
    // Up in small clicks as the cam climbs, and then nothing, with a tremble in it.
    const t = (s - b) / 0.62, high = lift * 1.5, climb = PECK + (high - PECK) * up(t), click = t < 1 ? Math.sin(t * Math.PI * 14) * 0.012 * (1 - t) : 0, hang = t >= 1 ? Math.sin((s - b) * 41) * 0.006 * Math.min(1, (t - 1) * 3) : 0;
    return climb + click + hang;
  }
  if (s <= c) return lift * 1.5 + (PECK - lift * 1.5) * fall((s - c + 0.12) / 0.12);
  // Hard enough to frighten himself.
  const t = s - c; if (t > 2.2) return 0;
  return (PECK + (0.34 - PECK) * up(t / 0.17)) * (t < 0.17 ? 1 : 0) + (t >= 0.17 ? 0.34 * Math.exp(-(t - 0.17) * 2.9) * Math.cos((t - 0.17) * 13) * (1 - up((t - 1.6) / 0.6)) : 0);
}
/** How far the body tips back on its heels, radians about Z through `heel`. The first two hardly move him. */
export function heronRock(s: number): number {
  const [a, b, c] = STRIKES, knock = (t: number, size: number, slow: number) => t <= 0 ? 0 : size * Math.exp(-t * slow) * Math.abs(Math.sin(t * 10.5));
  return knock(s - a, 0.012, 9) * (s < b ? 1 : 0) + knock(s - b, 0.016, 9) * (s < c ? 1 : 0) + knock(s - c, 0.19, 3.6);
}
/** Cam and winding key, both turned by the same spring. */
export const heronCamTurn = (s: number): number => s / BIRD.turn * Math.PI * 2;
export const heronKeyTurn = (s: number): number => -Math.max(0, s + 0.34) * 0.55;
/** In the bird's own metres: where he tips from, and where a key goes on. */
export const HERON = { heel: m(BIRD.heel), post: m(BIRD.post), hinge: m(BIRD.hinge), tip: [BIRD.tip[0] / 1000, BIRD.tip[1] / 1000, 0] as V3 };

// ---- the club's robot ---------------------------------------------------------------

/** Arm angle in radians, 0 level. It thinks about it, comes down at exactly 0, and leans on the key until it remembers to stop. */
export function robotStrike(s: number): number {
  const high = 0.3, down = -0.028; if (s < -1.4) return 0; if (s < -0.14) return high * up((s + 1.4) / 0.9) + (s > -0.5 ? 0.008 * Math.sin(s * 60) : 0); if (s <= 0) return high + (down - high) * fall((s + 0.14) / 0.14); return down * (1 - up((s - 1.1) / 0.5));
}
/** How far a wheel has turned after so many metres. */
export const robotRoll = (metres: number): number => -metres / (ROBOT.wheel / 1000);

// ---- the other birds at the fair ---------------------------------------------------

/**
 * What each of them does for a given turn of the crank, radians in and radians
 * out. Tin nods twice a turn. Driftwood takes all day about it. The umbrella
 * shivers. The clock pays no attention to the crank at all, so give it seconds.
 * Wool sags. The chain goes in clicks. The shoe talks.
 */
export function birdMove(kind: number, turn: number): number {
  const t = turn / (Math.PI * 2), f = ((t % 1) + 1) % 1, s = Math.sin(turn);
  switch (kind) {
    case 0: { const q = (f * 2) % 1; return -0.95 * (q < 0.22 ? fall(q / 0.22) : 1 - up((q - 0.22) / 0.6)); }
    case 1: return -1.0 * (f < 0.45 ? up(f / 0.45) : f < 0.62 ? 1 : 1 - up((f - 0.62) / 0.38));
    case 2: return -0.16 * Math.max(0, s) + 0.05 * Math.sin(turn * 9) * Math.max(0, -s);
    case 3: return 0.17 * Math.sin(turn * Math.PI);
    case 4: return -0.34 * up(0.5 + 0.5 * s) + 0.03 * Math.sin(turn * 5);
    case 5: { const q = f < 0.7 ? Math.floor(f / 0.7 * 12) / 12 : 1 - fall((f - 0.7) / 0.12); return 0.22 - 0.86 * (f < 0.7 ? 1 - q : 1 - Math.max(0, q)); }
    default: return -0.3 * Math.max(0, Math.sin(turn * 3)) + 0.02;
  }
}

const bird = (neck: string): Rig => ({ parts: [{ piece: neck, at: m(BIRD.hinge), axis: Z, name: 'neck' }, { piece: 'heronCam', at: m(BIRD.cam), axis: Z, name: 'cam' }, { piece: 'heronKey', at: m(BIRD.post), axis: Z, name: 'key' }] });

export const RIGS: Record<string, Rig> = {
  heron: bird('heronNeck'), heronOld: bird('heronOldNeck'),
  /** Leave the handset out when somebody has picked it up, and pass the base { hook: 0 }. */
  robot: { parts: [{ piece: 'robotWheel', at: m([ROBOT.axle[0], ROBOT.axle[1], ROBOT.track], [0, 0, 0]), axis: Z, name: 'left' }, { piece: 'robotWheel', at: m([ROBOT.axle[0], ROBOT.axle[1], -ROBOT.track], [0, 0, 0]), axis: Z, name: 'right' }, { piece: 'robotArm', at: m(ROBOT.arm, [0, 0, 0]), axis: Z, name: 'arm' }] },
  ...Object.fromEntries(BIRDS.map((b, i) => [`contestBird${i}`, { parts: [{ piece: 'contestBirdPart', at: m(b.hinge, [0, 0, 0]), axis: b.axis, name: b.name }, { piece: 'birdCrank', at: m(b.crank, [0, 0, 0]), axis: Z, name: 'crank' }] }])),
  /** One for each hand. They don't belong to the case until somebody plays it. */
  casePlayed: { parts: [{ piece: 'brush', at: [0, 0, 0], axis: Z, name: 'brushL' }, { piece: 'brush', at: [0, 0, 0], axis: Z, name: 'brushR' }] },
  phoneBase: { parts: [{ piece: 'phone', at: [0, 0.106, 0.076], axis: Z, name: 'handset' }] },
};
