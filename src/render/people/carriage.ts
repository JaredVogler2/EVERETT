// What a tape measure would say about a body once it has been drawn out of
// everybody's shapes. Those shapes were modelled with their arms held out from
// the side, and let down, their shoulders stand up like a coat hanger. And they
// grow a child all of a piece, while in truth the skull comes first and the face
// follows. Both are put right here, on every point alike, so that skin, joints
// and whatever is worn over them move together.
import type { Stock } from './data.ts';
import { clamp, mix, ramp } from './rig.ts';

/** Straight lines between known ages. */
const along = (list: readonly (readonly number[])[], x: number, c: number): number => { if (x <= list[0][0]) return list[0][c]; for (let i = 1; i < list.length; i++) if (x <= list[i][0]) { const a = list[i - 1], b = list[i]; return a[c] + (b[c] - a[c]) * (x - a[0]) / (b[0] - a[0]); } return list[list.length - 1][c]; };
/** Age; height of the head from chin to crown, metres; the stature it goes with; breadth over the shoulders as a share of stature: women, then men. After surveys of children and of grown people. */
const TAPE: readonly (readonly number[])[] = [
  /* age, head,        stature,     shoulders */
  [1, .166, .166, .76, .76, .262, .262], [3, .184, .186, .96, .97, .254, .256], [6, .199, .201, 1.17, 1.18, .244, .247], [9, .208, .211, 1.34, 1.35, .243, .247],
  [12, .214, .217, 1.52, 1.51, .247, .250], [15, .219, .226, 1.61, 1.70, .253, .260], [18, .221, .232, 1.64, 1.77, .258, .271], [90, .221, .232, 1.62, 1.75, .262, .272],
];
const tape = (age: number, fem: number, c: number): number => mix(along(TAPE, age, c + 1), along(TAPE, age, c), fem);
/** How tall somebody's head should be. A small person's is not so very much smaller. */
export const headFor = (age: number, fem: number, h: number): number => tape(age, fem, 1) * Math.pow(h / tape(age, fem, 3), .45);

/** How far along a child's face is, in the years of the shapes: a skull of six has a face of five. */
export const faceYears = (age: number): number => age >= 17 ? age : Math.max(Math.min(age, 3), age * (.80 + .19 * ramp(6, 17, age)));
/** Put the head of younger years on a body. w: per row, 1 on the head and 0 from the root of the neck down. */
export function younger(S: Stock, p: Float32Array, q: Float32Array, w: Float32Array): void {
  const H = S.jointAt.head * 3; let a = -9, b = -9; for (const r of S.head) { a = Math.max(a, p[r * 3 + 1]); b = Math.max(b, q[r * 3 + 1]); } const k = (a - p[H + 1]) / (b - q[H + 1]), from = [p[H], p[H + 1], p[H + 2]], to = [q[H], q[H + 1], q[H + 2]];
  for (let r = 0; r < S.rows; r++) if (w[r] > 0) for (let c = 0; c < 3; c++) { const o = r * 3 + c; p[o] = mix(p[o], from[c] + (q[o] - to[c]) * k, w[r]); }
}

/** Shoulders as broad as their owner has, sloping from the neck, and no higher over the joint than flesh and bone make them. skull: per row, 1 on the head, which has no part in this. */
export function carry(S: Stock, p: Float32Array, skull: Float32Array, o: { h: number; age: number; fem: number; build: number; round: number; old: number }): void {
  const J = S.jointAt, a = J.armL * 3, e = J.elbL * 3, ay = p[a + 1], k = o.h / 1.7, flare = new Uint8Array(S.rows); for (const r of S.skirt) flare[r] = 1; let ax = p[a], half = 0, cap = -9;
  for (const r of S.hull) { const x = p[r * 3], y = p[r * 3 + 1]; if (y > ay - .05 * k && y < ay + .03 * k) half = Math.max(half, x); }
  const want = o.h * tape(o.age, o.fem, 5) * (1 + .15 * (o.build - .5) + .07 * (o.round - .35)) / 2, c = clamp(half - want, 0, half * .16) * mix(1, .75, ramp(13, 19, o.age));
  if (c > 0) for (let r = 0, i = 0; r < S.rows; r++, i += 3) { if (flare[r] || skull[r] > .98) continue; const x = Math.abs(p[i]), y = p[i + 1], w = (1 - skull[r]) * (x >= ax ? 1 : ramp(ax * .28, ax * .96, x) * (y > ay - .12 * k ? 1 : ramp(ay - .32 * k, ay - .12 * k, y))); if (w) p[i] -= Math.sign(p[i]) * c * w; } ax -= c;
  for (const r of S.hull) if (Math.abs(p[r * 3] - ax * .94) < .014 * k) cap = Math.max(cap, p[r * 3 + 1] - ay);
  const least = mix(.050, .044, o.fem) * k * (1 + .22 * (o.build - .5) - .10 * o.old), f = clamp(least / Math.max(.01, cap), .56, 1), slim = .10 + .03 * o.fem;
  const ex = p[e] - ax, ey = p[e + 1] - ay, ez = p[e + 2] - p[a + 2], l2 = ex * ex + ey * ey + ez * ez;
  for (let r = 0, i = 0; r < S.rows; r++, i += 3) {
    if (flare[r] || skull[r] > .98) continue; const s = p[i] < 0 ? -1 : 1, x = p[i] * s, y = p[i + 1];
    if (y > ay) { const g = ramp(ax * .36, ax * .88, x) * (1 - skull[r]); if (g) p[i + 1] = ay + (y - ay) * mix(1, f, g) * /* and round where the arm begins, not square */ (1 - .30 * ramp(ax * .92, ax * 1.24, x) * (1 - skull[r])); }
    if (x > ax * .8) { const qx = x - ax, qy = p[i + 1] - ay, qz = p[i + 2] - p[a + 2], u = (qx * ex + qy * ey + qz * ez) / l2; if (u < .72 && u > -.5) { const dx = qx - ex * u, dy = qy - ey * u, dz = qz - ez * u, d = Math.hypot(dx, dy, dz); if (d > .01 * k && d < .1 * k) { const t = slim * ramp(.05, .75, (dx * -ey + dy * ex) / (d * Math.sqrt(l2))) * ramp(.72, .20, u); p[i] -= dx * t * s; p[i + 1] -= dy * t; } } }
  }
}

/** How much of a garment's room is left, by where it lies: cloth rests on top of a shoulder and hangs from there, and in the armpit there is hardly room for any. One number per point of the hull. press: on top, slack: round the upper arm. */
export function rest(S: Stock, p: Float32Array, N: Float32Array, press: number, slack: number, out: Float32Array): Float32Array {
  const a = S.jointAt.armL * 3, e = S.jointAt.elbL * 3, ax = p[a], ay = p[a + 1], len = Math.hypot(p[e] - ax, p[e + 1] - ay), ux = (p[e] - ax) / len, uy = (p[e + 1] - ay) / len, px = ax - .030 * len / .24, py = ay - .062 * len / .24;
  for (let i = 0; i < S.pts.length; i++) { const r = S.pts[i] * 3, x = Math.abs(p[r]), y = p[r + 1], u = ((x - ax) * ux + (y - ay) * uy) / len, top = ramp(.05, .60, N[r + 1]) * ramp(ay - .030, ay + .012, y) * /* the band round the neck keeps clear of it */ ramp(ax * .46, ax * .74, x), arm = ramp(ax * .80, ax * 1.02, x) * ramp(-.25, .02, u) * ramp(1.15, .85, u); const pit = ramp(.075, .030, Math.hypot(x - px, y - py, (p[r + 2] - p[a + 2]) * .8) * .24 / len) * ramp(.35, -.10, N[r + 1]) * (press ? .62 : 0); out[i] = 1 - Math.max(press * top, slack * arm, pit); } return out;
}
