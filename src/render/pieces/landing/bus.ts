// The station bus. Ten seats, one opinionated gearbox. Front is +X, the kerb and
// the door are on +Z, the road is y = 0. She waits at LAND.bus turned right
// round (180), looking down the pier, so whoever drives can see who is running.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { crate, face, finish, HALF, note, tint } from './bits.ts';
import { flat } from './plan.ts';

export const BUS = {
  floor: 0.75, wheel: 0.44, axle: { front: 2.3, rear: -1.95, half: 0.95 },
  /** Hub of the steering wheel, and the turn about Z that tips it toward the driver. */
  steer: { at: [1.3, 1.345, -0.52] as V3, tilt: -0.92 },
  eye: [0.9, 1.99, -0.52] as V3,
  door: { x0: 0.7, x1: 1.4, z: 1.055, top: 2.2 },
};
const F = BUS.floor, DOOR = BUS.door;
const CREAM: Paint = { c: 0xe0d2b2, m: M.paint, vary: 0.02 }, TEAL: Paint = { c: 0x36635f, m: M.paint, vary: 0.02 }, PRIMER: Paint = { c: 0x8a6a58, m: M.paint, vary: 0.04 }, CHROME: Paint = { c: 0xb9bcb8, m: M.metal, vary: 0.02 }, HIDE: Paint = { c: 0x6a4339, m: M.cloth, vary: 0.06 }, TRIM: Paint = { c: 0x4d6a63, m: M.paint, vary: 0.02 }, LINO: Paint = { c: 0x5a4a40, m: M.wood, vary: 0.05 };

/** Half the plan, front to back. Doubled for the other side. */
const SIDE: V2[] = [[1.7, 0], [1.665, 0.5], [1.58, 0.84], [1.5, 0.98], [1.4, 1.045], [0.7, 1.08], [0.62, 1.08], [-0.32, 1.08], [-0.4, 1.08], [-1.32, 1.08], [-1.4, 1.08], [-2.5, 1.08], [-2.58, 1.075], [-2.92, 1.04], [-3.14, 0.93], [-3.25, 0.74], [-3.29, 0.5], [-3.3, 0]];
const LAST = SIDE.length - 1, N = LAST * 2;
/** How far along the front or the back the outline is this wide. High in the roof everything narrower meets there, a thumb's length across, so that it neither creases nor comes to nothing. */
const meet = (d: number, front: boolean): number => { for (let i = 0; i < LAST; i++) { const [a, b] = [SIDE[i], SIDE[i + 1]]; if (a[0] > 0 === front && (a[1] - d) * (b[1] - d) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (d - a[1]) / (b[1] - a[1]); } return SIDE[front ? 0 : LAST][0]; };
/** Outline at a height, `d` in from the widest, anticlockwise from above. Point i on the near side is N - i on the door side. */
function plan(y: number, d: number): V3[] {
  const at = ([x0, z]: V2, s: number): V3 => { const high = d > 0.5, x = high && z < d ? meet(d, x0 > 0) : x0, q = high ? z < d ? 0.03 * z / d : z - d + 0.03 : Math.max(0, z - Math.min(z, d)), mid = -0.8, X = mid + (x - mid) * (1 - d * 0.16) + (x > 1.38 ? -Math.max(0, y - 1.47) * 0.2 : 0), fall = Math.min(1, Math.abs(X - mid) / 2.45) ** 5; return [X, y > 2.31 ? 2.31 + (y - 2.31) * (1 - 0.42 * fall) : y, s * q]; };
  return Array.from({ length: N }, (_, i) => i <= LAST ? at(SIDE[i], -1) : at(SIDE[N - i], 1));
}
const LEVELS: [number, number][] = [[0.3, 0.035], [0.62, 0.012], [0.98, 0], [1.37, 0.0], [1.47, 0.006], [2.2, 0.055], [2.31, 0.075], [2.45, 0.15], [2.58, 0.3], [2.69, 0.55], [2.75, 0.86]];
/** The lining, a hand's breadth in at the sides and two fingers down at the crown. */
const LINING = LEVELS.map(([y, d]): [number, number] => [y - 0.03 * Math.max(0, y - 2.31) / 0.44, d + 0.05]);
/** A few places where the world has pressed back. */
const DENTS: [V3, number, number][] = [[[-2.7, 0.75, 1.08], 0.42, 0.06], [[0.1, 0.95, -1.08], 0.34, 0.035], [[-3.28, 0.9, -0.4], 0.35, 0.05], [[-1.0, 2.6, 0.7], 0.4, 0.04]];
function dent(p: V3): V3 { let [x, y, z] = p; for (const [c, r, deep] of DENTS) { const d = Math.hypot(x - c[0], y - c[1], z - c[2]); if (d < r) { const f = deep * (1 - d / r); x -= Math.sign(c[0] + 0.8) * (Math.abs(c[0]) > 3 ? f : 0); y -= c[1] > 2.4 ? f : 0; z -= Math.abs(c[2]) > 0.9 ? Math.sign(c[2]) * f : 0; } } return [x, y, z]; }

/** Cells of the window band that are open: windscreen, sides, quarter lights, back. */
const OPEN = (i: number) => { const j = i < LAST ? i : N - 1 - i; return j < 3 || j === 4 || j === 6 || j === 8 || j === 10 || j === 12 || j === 15 || j === 16; };
const DOORCELL = N - 5;                                             // between the points at x0 and x1 on the door side

function shell(k: Kit) {
  const out = LEVELS.map(([y, d]) => plan(y, d).map(dent)), inn = LINING.map(([y, d]) => plan(y, d));
  // Strips run from the back edge of the door round to its front edge.
  const from = DOORCELL + 1, order = Array.from({ length: N }, (_, i) => (from + i) % N), strip = (ring: V3[]) => order.map(i => ring[i]);
  const band = (a: number, b: number, paint: Paint) => k.paint(paint).skin(out.slice(a, b + 1).map(strip), { closed: false });
  k.openSky(0.95).ground(0.1, 0.5, 0.62); band(2, 3, TEAL);
  const cut = [10, N - 11].map(i => (i - from + N) % N).sort((a, b) => a - b), ends = [0, cut[0] + 1, cut[1] + 1], stops = [cut[0], cut[1], N - 1];
  ends.forEach((a, i) => k.paint(TEAL).skin(out.slice(0, 3).map(r => strip(r).slice(a, stops[i] + 1)), { closed: false }));
  arch(k, -1, out, 10, 11); arch(k, 1, out, N - 10, N - 11); k.noGround(); band(3, 4, tint(P.mustard, 0xb08a42, { m: M.paint })); k.openSky(1).paint(CREAM).skin(out.slice(5)); k.fan(out[LEVELS.length - 1], false);
  k.openSky(0.3).ground(F, 0.7, 0.6); k.paint(TRIM).skin(inn.slice(1, 4).reverse().map(strip), { closed: false }); k.paint(tint(P.timber, 0x6b4b36)).skin(inn.slice(3, 5).reverse().map(strip), { closed: false }); k.noGround().paint(CREAM).skin(inn.slice(5).reverse(), {}); k.fan([...inn[LEVELS.length - 1]], true);
  // Posts, sills and heads: everything round the glass that is not there.
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = out[4][i], b = out[4][j], c = out[5][j], d = out[5][i], A = inn[4][i], B = inn[4][j], C = inn[5][j], D = inn[5][i], door = i === DOORCELL;
    if (!OPEN(i)) { k.openSky(0.95).paint(CREAM).quad(a, b, c, d); k.openSky(0.35).quad(B, A, D, C); continue; }
    k.openSky(0.7); if (!door) k.paint(P.timber).quad(a, A, B, b); k.paint(CREAM).quad(D, d, c, C);
    k.quad(A, a, d, D).quad(b, B, C, c);
    if (door) continue;
    // Rubber round the opening, and the top light on the sides that slides.
    const mix = (t: number): [V3, V3] => [a.map((v, q) => v + (d[q] - v) * t) as V3, b.map((v, q) => v + (c[q] - v) * t) as V3];
    k.paint(P.rubber).beam(a, b, 0.022, 0.03).beam(d, c, 0.022, 0.03).beam(a, d, 0.022, 0.022).beam(b, c, 0.022, 0.022); const q = i < LAST ? i : N - 1 - i; if (q > 5 && q < 12) { const [l, r] = mix(0.7); k.paint(CHROME).beam(l, r, 0.02, 0.028); }
  }
  // Gutter, and the seam where the two halves of the roof were not quite the same width.
  k.paint(tint(CREAM, 0xc9bb9c)); for (let i = 0; i < N; i++) { const p = out[6][i], q = out[6][(i + 1) % N]; k.beam([p[0], p[1], p[2] * 1.008], [q[0], q[1], q[2] * 1.008], 0.03, 0.022); }
  k.beam([-1.38, 2.33, -1.0], [-1.38, 2.62, -0.72], 0.02, 0.008).beam([-1.38, 2.62, -0.72], [-1.38, 2.765, -0.2], 0.02, 0.008).beam([-1.38, 2.765, -0.2], [-1.38, 2.765, 0.2], 0.02, 0.008).beam([-1.38, 2.765, 0.2], [-1.38, 2.62, 0.72], 0.02, 0.008);
  // Door posts.
  k.openSky(0.8).paint(CREAM); for (const [x, z] of [[DOOR.x0 - 0.02, 1.05], [DOOR.x1 + 0.02, 1.015]]) k.box(0.05, 1.86, 0.1, x, 0.34, z);
}

/** The side cut away over a back wheel, with its rolled lip and the tin box behind. */
function arch(k: Kit, s: number, out: V3[][], front: number, back: number) {
  const x = BUS.axle.rear, r = 0.53, n = 12, z = (y: number) => 1.08 - (y < 0.62 ? 0.035 - 0.023 * (y - 0.3) / 0.32 : 0.012 * (0.98 - y) / 0.36);
  const at = (i: number, y = 0.36 + Math.sin(Math.PI * i / n) * r * 1.04): V3 => dent([x + Math.cos(Math.PI * i / n) * r, y, s * z(y)]), deep = (i: number): V3 => { const p = at(i); return [p[0], p[1], s * 0.7]; };
  const q = (a: V3, b: V3, c: V3, d: V3) => s > 0 ? k.quad(a, b, c, d) : k.quad(b, a, d, c);
  k.paint(TEAL); q(at(0, 0.3), out[0][front], out[2][front], at(0, 0.98)); q(out[0][back], at(n, 0.3), at(n, 0.98), out[2][back]);
  for (let i = 0; i < n; i++) q(at(i + 1), at(i), at(i, 0.98), at(i + 1, 0.98));
  k.tube([at(0, 0.3), ...Array.from({ length: n + 1 }, (_, i) => at(i)), at(n, 0.3)].map(([a, b, c]): V3 => [a, b, c + s * 0.006]), 0.02, 5, false);
  k.openSky(0.22).paint(P.black); for (let i = 0; i < n; i++) { q(at(i), at(i + 1), deep(i + 1), deep(i)); const c: V3 = [x, 0.24, s * 0.7]; s > 0 ? k.tri(c, deep(i), deep(i + 1)) : k.tri(c, deep(i + 1), deep(i)); } k.openSky(0.95);
}

function nose(k: Kit) {
  // Bonnet: a loaf tapering to the grille.
  const st: [number, number, number, number][] = [[1.6, 0.66, 1.44, 0.6], [2.1, 0.56, 1.42, 0.58], [2.6, 0.46, 1.37, 0.56], [2.94, 0.4, 1.3, 0.55], [3.02, 0.35, 1.24, 0.6]];
  const rings = st.map(([x, w, h, lo]): V3[] => [[x, lo, w * 1.04], [x, h - 0.32, w], [x, h - 0.14, w * 0.93], [x, h - 0.04, w * 0.7], [x, h, w * 0.3], [x, h + 0.004, 0], [x, h, -w * 0.3], [x, h - 0.04, -w * 0.7], [x, h - 0.14, -w * 0.93], [x, h - 0.32, -w], [x, lo, -w * 1.04]].reverse() as V3[]);
  k.openSky(1).ground(0.4, 0.5, 0.6).paint(TEAL).skin(rings, { closed: false }).noGround();
  k.paint(CHROME).beam([1.74, 1.44, 0], [3.0, 1.248, 0], 0.02, 0.018); for (const s of [-1, 1]) { k.paint(P.black); for (let i = 0; i < 7; i++) k.push().move(1.86 + i * 0.095, 0.86, s * (0.622 - i * 0.0195)).turn(s > 0 ? 0.2 : Math.PI - 0.2).roll(0.1).quad([-0.02, 0, 0], [0.02, 0, 0], [0.02, 0.21, 0], [-0.02, 0.21, 0]).pop(); k.paint(CHROME).box(0.09, 0.03, 0.03, 2.75, 1.02, s * 0.47); }
  // Grille. Somebody has replaced one bar with a length of curtain rail.
  k.push().move(3.02, 0, 0); const g = (s: number): V3[] => [[0, 0.6, 0.35], [0, 1.0, 0.36], [0, 1.14, 0.3], [0, 1.22, 0.17], [0, 1.245, 0], [0, 1.22, -0.17], [0, 1.14, -0.3], [0, 1.0, -0.36], [0, 0.6, -0.35], [0, 0.52, -0.2], [0, 0.5, 0], [0, 0.52, 0.2]].map(([x, y, z]): V3 => [x, 0.88 + (y - 0.88) * s, z * s]).reverse();
  k.paint(P.black).skin([g(0.98), g(0.02)], {}); k.paint(CHROME); const o = g(1.06); for (let i = 0; i < o.length; i++) k.beam([0.02, o[i][1], o[i][2]], [0.02, o[(i + 1) % o.length][1], o[(i + 1) % o.length][2]], 0.05, 0.05);
  for (let i = -5; i <= 5; i++) { const z = i * 0.058, h = 0.3 * Math.sqrt(1 - (z / 0.37) ** 2) + 0.05; k.paint(i === 3 ? P.brass : CHROME).box(0.018, h * 2, 0.02, 0.025, 0.87 - h, z); } k.pop();
  // Wings, sweeping back to the step.
  for (const s of [-1, 1]) {
    const line: V2[] = [[2.9, 0.58], [2.85, 0.74], [2.72, 0.9], [2.5, 0.99], [2.25, 1.0], [2.0, 0.93], [1.8, 0.76], [1.62, 0.55], [1.44, 0.44]], bash = (x: number) => s < 0 && x > 2.4 && x < 2.95 ? 0.045 : 0;
    const w = line.map(([x, y]): V3[] => [[x, y - 0.02, s * 0.4], [x, y + 0.03, s * 0.6], [x - bash(x) * 0.4, y + 0.01 - bash(x), s * 0.86], [x - bash(x), y - 0.05 - bash(x), s * (x < 1.5 ? 0.97 : 1)], [x, y - (x < 1.5 ? 0.07 : 0.15), s * (x < 1.5 ? 0.99 : 1.04)]]), u = w.map(r => r.map(([x, y, z]): V3 => [x + (x > 2.3 ? -0.02 : 0.02), y - 0.03, z * 0.985]));
    k.paint(TEAL).ground(0.35, 0.4, 0.7).skin(s > 0 ? w.map(r => [...r].reverse()) : w, { closed: false }).noGround(); k.openSky(0.2).paint(P.black).skin(s > 0 ? u : u.map(r => [...r].reverse()), { closed: false }).openSky(1);
    if (s < 0) k.paint(PRIMER).quad([2.62, 0.925, -0.78], [2.44, 0.96, -0.8], [2.46, 1.0, -0.6], [2.66, 0.975, -0.58]);
    // Lamps like a pair of raised eyebrows.
    k.push().move(2.86, 1.07, s * 0.6).turn(HALF).pitch(HALF - 0.04); k.paint(TEAL).lathe([[0.03, -0.2], [0.1, -0.14], [0.135, -0.03]], 14, 0, 0, 0, { caps: false }); k.paint(CHROME).lathe([[0.135, -0.03], [0.148, -0.01], [0.146, 0.015], [0.125, 0.02]], 14, 0, 0, 0, { caps: false }); k.paint(P.lamp).lathe([[0.128, 0.012], [0.08, 0.035], [0.001, 0.045]], 14, 0, 0, 0, { caps: false }).pop(); k.paint(P.iron).beam([2.76, 0.93, s * 0.62], [2.78, 1.0, s * 0.61], 0.05);
    k.paint({ c: 0xd98a3a, m: M.lamp, glow: 0.4 }).ball(0.04, 0.035, 0.035, 2.62, 1.05, s * 0.9, 7, 5);
  }
  // Bumper, straightened by eye.
  k.paint(CHROME).tube([[2.98, 0.5, -1.02], [3.16, 0.5, -0.86], [3.2, 0.52, -0.3], [3.17, 0.5, 0.2], [3.21, 0.48, 0.55], [3.17, 0.49, 0.88], [3.0, 0.5, 1.02]], 0.055, 6); k.paint(P.iron).beam([2.9, 0.5, -0.3], [3.16, 0.5, -0.3], 0.05).beam([2.9, 0.5, 0.3], [3.16, 0.49, 0.3], 0.05); k.paint(P.black).box(0.015, 0.11, 0.42, 3.235, 0.36, -0.1); k.paint(P.cream).push().move(3.245, 0.415, -0.1).turn(HALF).letters('BW 3', 0.07, 0, -0.035, 0, { weight: 0.013 }).pop();
}

function outside(k: Kit) {
  // Destination, behind its own little window.
  k.openSky(1).paint(TEAL).box(0.1, 0.3, 1.06, 1.468, 2.25, 0); k.paint(CHROME).box(0.02, 0.27, 1.0, 1.523, 2.265, 0); k.paint({ c: 0x1c1b1a, m: M.paint, glow: 0.05, vary: 0 }).box(0.012, 0.215, 0.93, 1.531, 2.292, 0);
  k.push().move(1.54, 2.4, 0).turn(HALF).paint({ c: 0xf0dca8, m: M.lamp, glow: 0.34, vary: 0 }).letters('STATION', 0.125, 0, -0.063, 0, { weight: 0.022, track: 0.34 }).pop();
  // Wipers hang from the top. The driver's holds a strip of paper with three holes in it.
  const glass = (y: number) => 1.692 - (y - 1.47) * 0.24;
  for (const z of [-0.42, 0.46]) { k.paint(P.iron).cyl(0.016, 0.03, glass(2.2) + 0.01, 2.17, z, 6).beam([glass(2.18) + 0.022, 2.18, z], [glass(1.78) + 0.024, 1.78, z + 0.12], 0.011).beam([glass(1.98) + 0.018, 1.98, z + 0.05], [glass(1.58) + 0.018, 1.58, z + 0.19], 0.012, 0.02); }
  k.anchor('bus.wiper', glass(1.8) + 0.02, 1.8, -0.32); strip(k, glass);
  // Mirrors on stalks.
  for (const [s, y] of [[-1, 1.92], [1, 1.86]]) { k.paint(P.iron).tube([[1.52, 1.7, s * 0.98], [1.72, 1.82, s * 1.16], [1.74, y, s * 1.24]], 0.011, 5, false); k.push().move(1.74, y, s * 1.25).turn(s > 0 ? 0.2 : -0.2).paint(P.black).box(0.03, 0.2, 0.13, 0, -0.1, 0); k.paint({ c: 0x93a2a6, m: M.glass, vary: 0 }).quad([-0.017, -0.09, -0.055], [-0.017, -0.09, 0.055], [-0.017, 0.09, 0.055], [-0.017, 0.09, -0.055]).pop(); }
  // Lettered along the side by the man who does the boats.
  for (const s of [-1, 1]) k.push().move(-0.85, 1.05, s * 1.088).turn(s > 0 ? 0 : Math.PI).paint(tint(P.cream, 0xd8c89e)).letters(s > 0 ? 'BELLWETHER TO STATION' : 'STATION TO BELLWETHER', 0.105, 0, 0, 0, { weight: 0.018, track: 0.34 }).pop();
  // Mudflaps, one of them newer.
  for (const s of [-1, 1]) k.at(BUS.axle.rear - 0.6, 0.07, s * 0.93, 0, k => k.paint(s > 0 ? P.rubber : tint(P.rubber, 0x3a3734)).box(0.02, 0.32, 0.27));
  // Primer where somebody meant to come back with the teal.
  for (const [x, y, w, h, s] of [[-0.05, 0.93, 0.21, 0.12, -1], [-2.78, 0.66, 0.16, 0.13, 1], [0.34, 0.5, 0.13, 0.08, 1]] as const) k.at(x, y, s * 1.083, s > 0 ? 0 : Math.PI, k => { k.paint({ c: 0x6f7d78, m: M.paint, vary: 0.02 }); const p = Array.from({ length: 9 }, (_, i): V3 => { const a = i / 9 * Math.PI * 2, q = 0.8 + k.rand() * 0.4; return [Math.cos(a) * w * q, Math.sin(a) * h * q, 0]; }); for (let i = 1; i < 8; i++) k.tri(p[0], p[i], p[i + 1]); });
  for (const [x, s] of [[-1.24, 1], [0.35, -1], [-0.7, -1], [-3.0, -1]] as const) { k.paint(tint(P.rust, 0x5b4234, { vary: 0.1 })); const w = 0.16 + k.rand() * 0.2, z = s * (x < -2.9 ? 1.02 : 1.055); const q: V3[] = [[x - w / 2, 0.3, z], [x + w / 2, 0.3, z], [x + w * 0.3, 0.35, z + s * 0.004], [x - w * 0.36, 0.365, z + s * 0.004]]; k.quad(...((s > 0 ? q : q.reverse()) as [V3, V3, V3, V3])); }
  // Behind: boot, lamps, plate, pipe, and a conversation in the dust.
  k.push().move(-3.31, 0, 0).turn(-HALF); k.paint(tint(TEAL, 0x2f5a57)).box(1.02, 0.5, 0.02, 0, 0.56, 0); k.paint(CHROME).box(0.16, 0.03, 0.03, 0, 0.64, 0.02); k.paint({ c: 0x8fa39a, m: M.paint, vary: 0 }).letters('WASH ME', 0.085, -0.05, 0.89, 0.022, { weight: 0.013, hand: 0.16 }).letters('NO', 0.06, 0.27, 0.78, 0.022, { weight: 0.01, hand: 0.1 }); k.paint(P.black).box(0.34, 0.09, 0.012, 0, 0.44, 0.012); k.paint(P.cream).letters('BW 3', 0.055, 0, 0.457, 0.02, { weight: 0.01 }); for (const x of [-0.62, 0.62]) { k.paint(CHROME).push().move(x, 0.78, -0.05).pitch(HALF).lathe([[0.055, 0], [0.055, 0.04]], 9, 0, 0, 0).pop(); k.paint(P.lampRed).push().move(x, 0.78, -0.008).pitch(HALF).lathe([[0.044, 0], [0.02, 0.018], [0.001, 0.02]], 9, 0, 0, 0, { caps: false }).pop(); } k.paint(CHROME).tube([[-1.0, 0.4, -0.12], [-0.8, 0.4, 0.05], [0.8, 0.4, 0.05], [1.0, 0.4, -0.12]], 0.045, 6); k.pop();
  k.paint(P.rust).tube([[-2.6, 0.26, -0.6], [-3.28, 0.24, -0.62], [-3.42, 0.22, -0.62]], 0.03, 6); k.paint(P.black).box(4.6, 0.12, 1.5, -0.8, 0.24, 0, { top: true });
}
/** Real holes. The light comes through them. */
function strip(k: Kit, glass: (y: number) => number) {
  const z0 = -0.29, y0 = 1.6, w = 0.052, cell = 0.07, r = 0.0125, paper = tint(P.paper, 0xefe5cb, { vary: 0 });
  k.push().move(glass(1.7) + 0.034, 0, 0);
  for (let i = 0; i < 3; i++) {
    const cy = y0 + cell * (i + 0.5), off = i === 1 ? 0.005 : -0.004, cz = z0, sq: V2[] = [[-w / 2, -cell / 2], [0, -cell / 2], [w / 2, -cell / 2], [w / 2, 0], [w / 2, cell / 2], [0, cell / 2], [-w / 2, cell / 2], [-w / 2, 0]], x = (y: number) => -(y - 1.7) * 0.26 + 0.006 * Math.sin(y * 30);
    k.paint(paper); for (let j = 0; j < 8; j++) { const [a, b] = sq[j], [c, d] = sq[(j + 1) % 8], t = Math.atan2(b, a), u = Math.atan2(d, c), p = (q: number, v: number): V3 => [x(cy + v), cy + v, cz + q]; k.sheet(p(a, b), p(c, d), p(off + Math.cos(u) * r, Math.sin(u) * r), p(off + Math.cos(t) * r, Math.sin(t) * r)); }
  }
  k.paint(tint(P.paper, 0x6a6258)); k.quad([0.011, y0 + 0.2, z0 + 0.018], [0.011, y0 + 0.2, z0 - 0.018], [0.008, y0 + 0.206, z0 - 0.018], [0.008, y0 + 0.206, z0 + 0.018]);
  k.anchor('bus.strip', 0, y0 + cell * 1.5, z0).pop();
}

/** Cushion: rounded at the front, thinner where people have been. */
function pad(k: Kit, w: number, d: number, h: number, paint: Paint) {
  const p: V2[] = [[-d / 2, 0], [d / 2 - 0.03, 0], [d / 2, 0.035], [d / 2, h - 0.04], [d / 2 - 0.045, h], [-d / 2, h - 0.02]];
  k.paint(paint).skin([p.map(([z, y]): V3 => [w / 2, y, z]).reverse(), p.map(([z, y]): V3 => [-w / 2, y, z]).reverse()], { caps: true, flat: true });
}
/** Seat for one or two, sitter looking along +z. */
function seat(k: Kit, w: number, mend = false) {
  k.push().move(0, 0.36, 0).pitch(-0.06); pad(k, w, 0.44, 0.11, HIDE); k.pop(); k.push().move(0, 0.47, -0.2).pitch(-HALF - 0.16); pad(k, w, 0.0001, 0.0001, HIDE); k.pop();
  k.push().move(0, 0.44, -0.235).pitch(-0.17); k.paint(HIDE).box(w, 0.46, 0.075); k.paint(tint(TRIM, 0x45605a)).quad([w / 2, 0.02, -0.042], [-w / 2, 0.02, -0.042], [-w / 2, 0.45, -0.042], [w / 2, 0.45, -0.042]); k.paint(CHROME).tube([[-w / 2, 0.0, -0.02], [-w / 2, 0.46, -0.02], [-w / 2 + 0.05, 0.51, -0.02], [w / 2 - 0.05, 0.51, -0.02], [w / 2, 0.46, -0.02], [w / 2, 0.0, -0.02]], 0.013, 5, false);
  if (w > 0.6) k.paint(tint(HIDE, 0x4a241e)).box(0.008, 0.44, 0.004, 0, 0.01, 0.0385); if (mend) k.paint(tint(P.tarp, 0x7c7f7a)).quad([w * 0.12, 0.2, 0.039], [w * 0.34, 0.24, 0.039], [w * 0.33, 0.29, 0.039], [w * 0.11, 0.25, 0.039]); k.pop();
  k.paint(P.iron); for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) k.beam([x, 0, 0.14], [x, 0.36, 0.1], 0.028).beam([x, 0, -0.22], [x, 0.4, -0.2], 0.028);
}

function cabin(k: Kit) {
  k.openSky(0.36).ground(F, 0.5, 0.62);
  // Floor: ribbed down the middle, worn to the boards by the door.
  const lay = (x0: number, x1: number, d: number, z: number) => k.boards(x1 - x0, d, (x0 + x1) / 2, F, z, { board: 0.23, along: 'x', gap: 0.004, thick: 0.03, wobble: 0.001 }); const under = (x0: number, x1: number, z: number): V3[] => [[x0, F - 0.032, z], [x1, F - 0.032, z], [x1, F - 0.032, -1.02], [x0, F - 0.032, -1.02]], [a, b, c, d] = under(-3.2, DOOR.x0, 1.02); k.paint(P.black).quad(a, b, c, d).fan(under(DOOR.x0, 1.44, 0.5)); k.paint(LINO); lay(-3.2, 0.69, 1.38, 0); for (const s of [-1, 1]) { lay(-1.44, 0.69, 0.3, s * 0.84); lay(-2.9, -2.46, 0.26, s * 0.82); } k.boards(0.88, 1.46, 1.13, F, -0.26, { board: 0.2, along: 'x', gap: 0.004, thick: 0.03, wobble: 0.001 });
  k.paint(tint(LINO, 0x3d3430)); for (let i = -4; i <= 4; i++) k.quad([-2.3, F + 0.007, 0.1 + i * 0.045 + 0.008], [0.62, F + 0.007, 0.1 + i * 0.045 + 0.008], [0.62, F + 0.007, 0.1 + i * 0.045 - 0.008], [-2.3, F + 0.007, 0.1 + i * 0.045 - 0.008]);
  // Steps, edged with brass that has gone thin in the middle.
  const { x0, x1 } = DOOR, w = x1 - x0 - 0.008, mx = (x0 + x1) / 2; for (const [y, z, d] of [[0.52, 0.64, 0.28], [0.28, 0.92, 0.28]]) { k.paint(LINO).box(w, 0.03, d, mx, y - 0.03, z); k.paint(P.brass).box(w, 0.02, 0.025, mx, y - 0.016, z + d / 2 - 0.004); }
  k.paint(tint(TRIM, 0x3c524d)); for (const [y0, y1, z] of [[0.52, F - 0.03, 0.5], [0.28, 0.49, 0.78]]) k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); k.quad([x0 + 0.005, 0.25, 1.06], [x0 + 0.005, 0.25, 0.5], [x0 + 0.005, F, 0.5], [x0 + 0.005, F, 1.06]).quad([x1 - 0.005, 0.25, 0.5], [x1 - 0.005, 0.25, 1.06], [x1 - 0.005, F + 0.6, 1.0], [x1 - 0.005, F + 0.6, 0.5]); k.paint(P.brass).box(w, 0.02, 0.02, mx, F - 0.018, 0.5);
  // Wheel boxes. One has a blanket on it and is the best seat for a dog.
  for (const s of [-1, 1]) k.paint(tint(TRIM, 0x45605a)).box(1.0, 0.27, 0.34, BUS.axle.rear, F, s * 0.86); k.paint({ c: 0x8a5a48, m: M.cloth }).box(0.62, 0.03, 0.33, -1.98, F + 0.27, 0.86); k.paint(tint(P.cream, 0xc8b78e, { m: M.cloth })).box(0.05, 0.031, 0.332, -1.8, F + 0.27, 0.86).box(0.05, 0.031, 0.332, -2.16, F + 0.27, 0.86);
  // Seats: two rows of two and one, then the back bench where everybody ends up.
  const place = (x: number, z: number, w: number, mend: boolean) => k.at(x, F, z, HALF, k => seat(k, w, mend)); place(-0.02, -0.6, 0.86, false); place(-0.02, 0.78, 0.44, true); place(-0.92, -0.6, 0.86, true); place(-0.92, 0.78, 0.44, false);
  k.at(-2.83, F, 0, HALF, k => { k.paint(TRIM).box(1.84, 0.34, 0.03, 0, 0, 0.17); k.push().move(0, 0.34, 0).pitch(-0.05); pad(k, 1.8, 0.44, 0.13, HIDE); k.pop(); k.push().move(0, 0.44, -0.2).pitch(-0.12).paint(HIDE).box(1.6, 0.5, 0.07); k.paint(tint(HIDE, 0x4a241e)); for (const x of [-0.48, 0, 0.48]) k.box(0.008, 0.48, 0.004, x, 0.01, 0.036); k.paint(tint(P.tarp, 0x7c7f7a)).quad([-0.74, 0.3, 0.037], [-0.58, 0.27, 0.037], [-0.57, 0.32, 0.037], [-0.74, 0.35, 0.037]).pop(); });
  const face_ = HALF; const s = (n: number, x: number, z: number) => k.mark('bus.seat' + n, x, F, z, face_, 'sit', 0.465); s(0, 0.0, -0.8); s(1, 0.0, -0.39); s(2, 0.0, 0.78); s(3, -0.9, -0.8); s(4, -0.9, -0.39); s(5, -0.9, 0.78); s(6, -2.79, -0.7); s(7, -2.79, -0.23); s(8, -2.79, 0.24); s(9, -2.79, 0.71);
  // Ribs, where the ceiling is nailed.
  k.openSky(0.32).paint(tint(CREAM, 0xc9b893)); const bow: V2[] = [[2.24, 0.965], [2.31, 0.945], [2.45, 0.87], [2.58, 0.72], [2.69, 0.46], [2.742, 0.16], [2.742, -0.16], [2.69, -0.46], [2.58, -0.72], [2.45, -0.87], [2.31, -0.945], [2.24, -0.965]]; for (const x of [0.62, -0.36, -1.36]) for (let i = 0; i + 1 < bow.length; i++) k.beam([x, bow[i][0] - 0.055, bow[i][1]], [x, bow[i + 1][0] - 0.055, bow[i + 1][1]], 0.05, 0.02); k.openSky(0.36);
  // Hand rail and stanchions, bright where hands go.
  k.paint(CHROME); k.beam([0.62, F, 0.42], [0.62, 2.6, 0.42], 0.03).tube([[0.62, 2.42, 0.42], [-0.6, 2.46, 0.38], [-2.3, 2.44, 0.38]], 0.014, 5).tube([[0.66, F + 0.85, 0.44], [0.66, F + 0.9, 0.7], [0.66, F + 0.84, 0.98]], 0.014, 5).tube([[1.36, F + 0.6, 0.98], [1.3, F + 0.62, 0.86], [1.28, F + 0.1, 0.62]], 0.013, 5); k.paint(tint(TRIM, 0x45605a)).box(0.025, 0.78, 0.56, 0.645, F + 0.02, 0.72);
  for (const x of [-0.45, -1.3]) { k.paint(HIDE).beam([x, 2.45, 0.38], [x + 0.02, 2.22, 0.38], 0.004, 0.024); k.paint(CREAM).push().move(x + 0.02, 2.17, 0.38).turn(0.3 * (x + 1)).torus(0.055, 0.008, 0, 0, 0, 10, 4).pop(); }
  luggage(k); cards(k);
  // Bell cord down both sides, for the polite.
  k.paint(P.rope); for (const z of [-0.955, 0.955]) k.sag([0.6, 2.2, z], [-2.4, 2.2, z], 0.012, 0.004, 8, 3);
  for (const x of [0.2, -1.7]) { k.openSky(0.5).paint(CHROME).lathe([[0.075, -0.012], [0.08, 0]], 12, x, 2.69, 0, { caps: false }); k.paint(P.lamp).lathe([[0.03, -0.05], [0.062, -0.012], [0.068, 0]], 10, x, 2.69, 0); }
  k.light(-0.7, 2.4, 0, { r: 5, p: 0.62, name: 'bus.cabin' }).light(3.9, 1.15, 0, { r: 10, p: 1.0, c: 0xffd9a0, name: 'bus.head' });
}
function luggage(k: Kit) {
  // Net on brass rails over the near-side windows. A case that lives here now.
  k.openSky(0.34); const y = 2.16, z0 = -1.0, z1 = -0.72, x0 = -2.3, x1 = 0.55; k.paint(P.brass).beam([x0, y + 0.07, z1], [x1, y + 0.07, z1], 0.014).beam([x0, y + 0.02, z0 + 0.03], [x1, y + 0.02, z0 + 0.03], 0.012); for (const x of [x0, -1.38, -0.36, x1]) k.beam([x, y, z0], [x, y + 0.07, z1], 0.012).beam([x, y + 0.17, z0], [x, y + 0.07, z1], 0.008);
  k.paint(tint(P.rope, 0x9a8a66)); for (let i = 0; i <= 30; i++) { const x = x0 + (x1 - x0) * i / 30; for (const s of [-1, 1]) k.sheet([x, y + 0.02, z0 + 0.04], [x + 0.005, y + 0.02, z0 + 0.04], [x + 0.1 * s + 0.005, y + 0.066, z1], [x + 0.1 * s, y + 0.066, z1]); }
  k.at(-1.86, y + 0.055, -0.81, 0.04, k => { k.paint(tint(P.timber, 0x7a5636, { m: M.cloth })).soft(0.58, 0.15, 0.22, 0, 0, 0, 0.018); k.paint(tint(P.timber, 0x4a3524)); for (const x of [-0.18, 0.18]) k.box(0.03, 0.156, 0.226, x, -0.002, 0); k.paint(P.brass).box(0.04, 0.03, 0.01, 0, 0.07, 0.112); note(k, 0.12, 0.09, 0.112, 0.08, 0.05, 1, 0.2); }); k.paint(tint(P.sky, 0x55707c, { m: M.cloth })).tube([[-1.2, y + 0.09, -0.88], [-0.5, y + 0.11, -0.86]], t => 0.035 - 0.02 * t, 7); k.paint(P.timber).tube([[-0.5, y + 0.11, -0.86], [-0.42, y + 0.12, -0.86], [-0.39, y + 0.09, -0.84], [-0.42, y + 0.06, -0.83]], 0.009, 5); k.paint(tint(P.paper, 0xa88658)).box(0.24, 0.13, 0.2, 0.12, y + 0.06, -0.87);
  // On the floor by the wheel box: somebody's shopping, nobody's crate.
  k.at(-1.5, F, -0.42, 0.2, k => crate(k, 0.4, 0.26, 0.3, P.pale)); k.at(-1.5, F + 0.05, -0.42, 0.2, k => { k.paint(tint(P.leaf, 0x6f8a55, { wind: 0 })).ball(0.1, 0.08, 0.1, -0.06, 0.14, 0.02, 7, 5).ball(0.08, 0.07, 0.08, 0.09, 0.13, -0.04, 7, 5); });
}
function cards(k: Kit) {
  // Paid for by the quarter. The last one was free.
  const put = (x: number, s: number, w: number, c: number, ink: number, lines: [string, number, number][]) => { k.push().move(x, 2.262, s * 0.938).turn(s > 0 ? Math.PI : 0).pitch(0.36); k.paint({ c, m: M.paper, vary: 0 }).quad([-w / 2, -0.05, 0], [w / 2, -0.05, 0], [w / 2, 0.085, 0], [-w / 2, 0.085, 0]); k.paint({ c: ink, m: M.paper, vary: 0 }); for (const [t, h, y] of lines) k.letters(t, h, 0, y, 0.002, { weight: h * 0.17, hand: 0.03 }); k.pop(); };
  put(0.15, 1, 0.62, 0xe4d3a4, 0x6b2f26, [['MABEL’S', 0.045, 0.025], ['OPEN TILL SEVEN', 0.026, -0.022]]); put(-0.88, 1, 0.6, 0x9fb0a4, 0x24383a, [['HOB BUYS SCRAP', 0.034, 0.024], ['HOB SELLS SCRAP', 0.034, -0.026]]); put(-1.9, 1, 0.56, 0xe8dfc8, 0x37598c, [['PIANO FOR ANYONE', 0.028, 0.03], ['ASK AT THE HALL', 0.024, -0.018]]);
}
function cockpit(k: Kit) {
  // Dash: painted steel with a timber shelf somebody added for a flask.
  k.openSky(0.5).ground(F, 0.6, 0.6); k.paint(TRIM).quad([1.44, F, -0.96], [1.44, F, 0.5], [1.44, 1.22, 0.5], [1.44, 1.22, -0.96]); k.quad([1.44, 1.22, -0.96], [1.44, 1.22, 0.52], [1.52, 1.4, 0.52], [1.52, 1.4, -0.88]); k.noGround().paint(P.timber).prism([[1.44, 0.94], [1.48, 0.93], [1.56, 0.76], [1.615, 0.47], [1.648, 0], [1.615, -0.47], [1.56, -0.76], [1.48, -0.93], [1.44, -0.94]], 1.4, 0.022);
  const dash = (z: number, y: number, f: (k: Kit) => void) => { k.push().move(1.48 + (y - 1.31) * 0.44, y, z).turn(-HALF).pitch(-0.41); f(k); k.pop(); };
  const dial = (z: number, r: number, a: number) => dash(z, 1.31, k => { k.push().pitch(HALF).paint(CHROME).lathe([[r * 1.14, 0], [r * 1.12, 0.014], [r, 0.016]], 14, 0, 0, 0, { caps: false }).paint(P.black).lathe([[r, 0.006], [0.001, 0.0062]], 14, 0, 0, 0, { caps: false }).pop(); k.paint(P.cream); for (let i = 0; i < 7; i++) k.push().roll(-2.1 + i * 0.7).box(0.003, r * 0.22, 0.001, 0, r * 0.7, 0.008).pop(); k.paint({ c: 0xd8a24a, m: M.paint, vary: 0 }).push().roll(a).box(0.005, r * 0.75, 0.001, 0, 0, 0.0095).pop(); });
  dial(-0.72, 0.062, 1.9); dial(-0.56, 0.045, 0.4); dial(-0.44, 0.045, -0.9);
  for (const [i, z] of [-0.9, -0.85, -0.33, -0.28].entries()) dash(z, 1.3, k => k.paint(i % 2 ? P.cream : P.black).push().pitch(HALF).cyl(0.012, 0.024, 0, 0, 0, 7).pop());
  // The clock everybody on board can see and nobody winds but her.
  dash(-0.02, 1.32, k => { k.push().pitch(HALF).paint(P.brass).lathe([[0.088, -0.01], [0.094, 0.012], [0.078, 0.03]], 18, 0, 0, 0, { caps: false }).pop().push().move(0, 0, 0.02); face(k, 0.079, { ...P.paper, vary: 0 }, P.black, 18); k.pop().anchor('bus.clock', 0, 0, 0.026); });
  // Two-way radio on a bracket, handset on a curl of wire.
  k.at(1.54, 1.425, 0.27, 0, k => { k.paint(tint(P.iron, 0x3b4146)).box(0.17, 0.13, 0.26); k.push().move(-0.086, 0, 0).turn(-HALF).paint(P.black).box(0.1, 0.08, 0.004, -0.06, 0.025, 0); k.paint(P.lampGreen).box(0.05, 0.02, 0.004, 0.06, 0.08, 0); k.paint(P.cream).push().move(0.05, 0.04, 0).pitch(HALF).cyl(0.014, 0.014, 0, 0, 0, 8).pop().push().move(0.09, 0.04, 0).pitch(HALF).cyl(0.01, 0.012, 0, 0, 0, 8).pop().pop(); k.anchor('bus.radio', -0.1, 0.07, 0); });
  k.paint(P.black).at(1.47, 1.3, 0.44, 0, k => k.box(0.035, 0.12, 0.05)); k.tube([[1.45, 1.3, 0.44], [1.44, 1.2, 0.43], [1.44, 1.14, 0.39], [1.45, 1.19, 0.35], [1.47, 1.36, 0.33]], 0.0055, 5, false);
  // Mirror: long, spotted, with a strip of booth photographs in the corner of the frame.
  k.push().move(1.36, 2.09, -0.1).turn(-HALF + 0.16).pitch(0.1); k.paint(CHROME).box(0.46, 0.14, 0.02, 0, -0.07, -0.012); k.paint({ c: 0xb9a884, m: M.glass, vary: 0 }).quad([-0.215, -0.058, 0.001], [0.215, -0.058, 0.001], [0.215, 0.058, 0.001], [-0.215, 0.058, 0.001]);
  // What is in it: the way back down the bus, ten seats and a window with where she has been.
  const pane = (c: number, m: Paint['m'], x0: number, x1: number, a: number, b: number, z: number, e = a, f = b) => k.paint({ c, m, vary: 0 }).quad([x0, a, z], [x1, e, z], [x1, f, z], [x0, b, z]); pane(0x6b5444, M.paint, -0.215, 0.215, -0.058, -0.03, 0.0015); pane(0xa9bcc6, M.glass, -0.036, 0.05, -0.002, 0.021, 0.002);
  for (const s of [-1, 1]) { const x = (q: number) => 0.007 + s * q; for (const [q, r] of [[0.06, 0.085], [0.09, 0.128], [0.135, 0.206]]) { const [lo, hi, lo2, hi2] = [-0.002 - (q - 0.05) * 0.12, 0.022 + (q - 0.05) * 0.16, -0.002 - (r - 0.05) * 0.12, 0.022 + (r - 0.05) * 0.16]; if (s > 0) pane(0xa9bcc6, M.glass, x(q), x(r), lo, hi, 0.002, lo2, hi2); else pane(0xa9bcc6, M.glass, x(r), x(q), lo2, hi2, 0.002, lo, hi); }
    for (const [q, w, h] of [[0.052, 0.02, 0.016], [0.082, 0.032, 0.026], [0.13, 0.055, 0.042]]) pane(0x6a4339, M.paint, x(q) - w / 2, x(q) + w / 2, -0.058 + (0.055 - w) * 0.5, -0.058 + (0.055 - w) * 0.5 + h, 0.0025 + w * 0.01); } k.paint(P.paper).quad([0.165, -0.075, 0.004], [0.205, -0.075, 0.004], [0.205, 0.045, 0.004], [0.165, 0.045, 0.004]); for (let i = 0; i < 3; i++) { const y = -0.07 + i * 0.038; k.paint({ c: 0x8d9aa0, m: M.paper, vary: 0 }).quad([0.169, y, 0.005], [0.201, y, 0.005], [0.201, y + 0.034, 0.005], [0.169, y + 0.034, 0.005]); k.paint({ c: [0x6b4532, 0x3e2a20, 0x7d5038][i], m: M.paper, vary: 0 }).quad([0.179, y + 0.002, 0.006], [0.192 + i * 0.002, y + 0.002, 0.006], [0.191, y + 0.026 - i * 0.003, 0.006], [0.18, y + 0.026 - i * 0.003, 0.006]); } k.anchor('bus.mirror', 0, 0, 0.01).pop(); k.paint(CHROME).beam([1.36, 2.15, -0.1], [1.4, 2.27, -0.1], 0.016);
  // Column, levers, pedals.
  const [hx, hy, hz] = BUS.steer.at; k.paint(P.black).tube([[hx + 0.01, hy - 0.01, hz], [hx + 0.17, hy - 0.24, hz], [1.62, F + 0.02, hz]], 0.025, 7); k.anchor('bus.wheel', hx, hy, hz);
  for (const [z, w] of [[-0.68, 0.06], [-0.47, 0.06], [-0.34, 0.045]]) { k.paint(P.iron).beam([1.44, F + 0.14, z], [1.36, F + 0.09, z], 0.014); k.push().move(1.35, F + 0.07, z).roll(0.7).paint(P.rubber).box(0.016, 0.1, w).pop(); }
  k.paint(P.iron).tube([[1.18, F, -0.16], [1.13, F + 0.3, -0.18], [1.03, F + 0.5, -0.2]], 0.011, 5); k.paint({ c: 0xb9862e, m: M.cloth, vary: 0.02 }).ball(0.035, 0.035, 0.035, 1.02, F + 0.525, -0.2, 8, 6);
  k.paint(CHROME).tube([[0.98, F, -0.93], [0.96, F + 0.4, -0.92], [0.92, F + 0.56, -0.91]], 0.013, 5); k.paint(P.black).tube([[0.93, F + 0.52, -0.912], [0.895, F + 0.64, -0.905]], 0.02, 6); k.anchor('bus.brake', 0.91, F + 0.59, -0.908);
  // Door lever: a yard of bright steel with a knob from a brass bedstead.
  k.paint(P.iron).box(0.1, 0.12, 0.08, 1.33, F, 0.3); k.paint(CHROME).tube([[1.33, F + 0.1, 0.3], [1.27, F + 0.44, 0.28], [1.17, F + 0.63, 0.25]], 0.014, 6); k.paint(P.brass).ball(0.032, 0.032, 0.032, 1.155, F + 0.655, 0.245, 9, 6); k.paint(CHROME).beam([1.33, F + 0.2, 0.33], [1.38, F + 0.3, 0.94], 0.012); k.anchor('bus.doorLever', 1.155, F + 0.655, 0.245);
  // Her seat, sprung, with a cushion from home.
  k.at(0.86, F, BUS.steer.at[2], HALF, k => { k.paint(P.iron).cyl(0.07, 0.3, 0, 0, -0.02, 8).box(0.34, 0.03, 0.3, 0, 0.3, 0); k.push().move(0, 0.33, 0); pad(k, 0.46, 0.44, 0.1, HIDE); k.pop(); k.paint({ c: 0x6d5a72, m: M.cloth }).soft(0.4, 0.045, 0.36, 0, 0.425, 0.01, 0.018); k.push().move(0, 0.42, -0.23).pitch(-0.12).paint(HIDE).soft(0.44, 0.48, 0.08, 0, 0, 0, 0.03); k.paint(tint(P.tarp, 0x7c7f7a)).quad([0.05, 0.1, -0.041], [-0.12, 0.13, -0.041], [-0.12, 0.18, -0.041], [0.05, 0.15, -0.041]); k.pop(); }); k.mark('bus.driver', 0.88, F, BUS.steer.at[2], HALF, 'sit', 0.47); k.anchor('bus.eye', ...BUS.eye);
  // Half screen behind her, with a hook, the ticket punch, and tomorrow's jacket peg.
  k.openSky(0.4).paint(TRIM).box(0.03, 0.72, 0.84, 0.52, F, -0.56); k.paint(CHROME).tube([[0.52, F + 0.7, -0.98], [0.52, F + 1.02, -0.96], [0.52, F + 1.02, -0.16], [0.52, F, -0.14]], 0.013, 5, false);
  k.at(1.45, 1.17, 0.13, -HALF, k => { k.paint(P.brass).box(0.012, 0.03, 0.012, 0, 0.05, 0.01); k.paint(CHROME).beam([-0.012, 0.045, 0.02], [0.02, -0.055, 0.02], 0.012).beam([0.012, 0.045, 0.02], [-0.022, -0.055, 0.024], 0.012).box(0.03, 0.035, 0.022, 0, 0.035, 0.02); k.anchor('bus.punch', 0, 0, 0.03); });
  // On the shelf: flask, peppermints, a flyer for the lifting club, chalk marks for who was counted.
  k.paint({ c: 0x4d6a58, m: M.metal }).lathe([[0.036, 0], [0.036, 0.19], [0.026, 0.205], [0.026, 0.215]], 10, 1.58, 1.425, -0.86, { caps: false }).paint(CHROME).lathe([[0.03, 0.205], [0.032, 0.25], [0.028, 0.262]], 10, 1.58, 1.425, -0.86); k.paint({ c: 0xb06a5c, m: M.metal }).lathe([[0.035, 0], [0.036, 0.022], [0.034, 0.026]], 12, 1.55, 1.425, -0.7); k.at(1.545, 1.427, -0.3, -1.3, k => { k.paint(tint(P.paper, 0xd7c48e, { vary: 0 })).quad([-0.055, 0, 0.08], [0.055, 0, 0.08], [0.055, 0, -0.08], [-0.055, 0, -0.08]); k.paint({ c: 0x37598c, m: M.paper, vary: 0 }).push().pitch(-HALF).letters('LIFT', 0.034, 0, 0.022, 0.002, { weight: 0.008 }).letters('TUES THURS', 0.012, 0, -0.012, 0.002, { weight: 0.0025 }).letters('CAKE', 0.02, 0, -0.05, 0.002, { weight: 0.005, hand: 0.1 }).pop(); });
  dash(0.13, 1.33, k => { k.paint(tint(P.paper, 0xd9d3c2)); for (let i = 0; i < 4; i++) k.quad([i * 0.009 - 0.004, -0.02, 0.002], [i * 0.009, -0.02, 0.002], [i * 0.009 + 0.003, 0.02, 0.002], [i * 0.009 - 0.001, 0.02, 0.002]); });
}

/** Road wheel, its axle along Z and its good side toward +Z. */
function roadWheel(k: Kit) {
  k.paint(P.rubber).torus(0.33, 0.11, 0, 0, 0, 20, 8);
  k.push().pitch(HALF).paint(CREAM).lathe([[0.235, 0.02], [0.225, 0.055], [0.19, 0.045], [0.13, 0.02], [0.085, 0.05]], 14, 0, 0, 0, { caps: false }).paint(CHROME).lathe([[0.085, 0.05], [0.078, 0.085], [0.04, 0.1], [0.001, 0.102]], 12, 0, 0, 0, { caps: false }).pop();
  k.paint(P.iron); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.push().move(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.03).pitch(HALF).cyl(0.013, 0.02, 0, 0, 0, 6).pop(); }
}
/** Two leaves that fold in against the front post. `open` runs 0 to 1. */
function leaves(k: Kit, open: number) {
  const w = (DOOR.x1 - DOOR.x0) / 2 - 0.005, a = open * 1.43, y = 0.33, h = DOOR.top - y - 0.02;
  const leaf = (k: Kit) => {
    k.openSky(0.75).paint(TEAL).box(w, 0.86, 0.022, -w / 2, 0, 0.006); k.openSky(0.4).paint(TRIM).box(w - 0.08, 0.7, 0.006, -w / 2, 0.08, -0.009); k.openSky(0.7).paint(tint(P.mustard, 0xb08a42, { m: M.paint })).box(w, 0.05, 0.026, -w / 2, 0.86, 0.004);
    k.paint(CREAM); for (const x of [-0.02, -w + 0.02]) k.box(0.04, h - 0.91, 0.03, x, 0.91, 0, { bottom: true }); k.box(w, 0.045, 0.03, -w / 2, h - 0.045, 0).box(w - 0.08, 0.03, 0.02, -w / 2, 1.42, 0); k.paint(P.rubber).box(0.012, h, 0.034, -w, 0, 0);
    k.paint(CHROME).box(0.03, 0.24, 0.03, -w + 0.06, 0.98, 0.028).box(0.03, 0.24, 0.03, -w + 0.06, 0.98, -0.028);
  };
  k.push().move(DOOR.x1, y, DOOR.z).turn(-a); leaf(k); k.move(-w - 0.004, 0, 0).turn(2 * a); leaf(k); k.pop();
}
/** The steering wheel at its own hub, axle along X, rim facing -X. */
function wheelRim(k: Kit) {
  k.push().turn(-HALF); k.paint(tint(P.dark, 0x231d1b)).torus(0.235, 0.0145, 0, 0, 0, 26, 7);
  k.paint({ c: 0x6d5a72, m: M.cloth, vary: 0.03 }).torus(0.235, 0.019, 0, 0, 0, 9, 7, 1.35);
  k.paint(CHROME); for (const a of [0.52, 2.62, -HALF]) k.beam([Math.cos(a) * 0.04, Math.sin(a) * 0.04, -0.022], [Math.cos(a) * 0.228, Math.sin(a) * 0.228, 0], 0.02, 0.009);
  k.push().pitch(HALF).paint(P.black).lathe([[0.03, -0.06], [0.055, -0.03], [0.055, 0.0], [0.04, 0.012]], 12, 0, 0, 0, { caps: true }).paint(P.brass).lathe([[0.026, 0.012], [0.022, 0.02], [0.001, 0.022]], 10, 0, 0, 0, { caps: false }).pop().pop();
}

export const busTyre = (): Mesh => { const k = new Kit(81); roadWheel(k); return finish(k); };
export const busWheel = (): Mesh => { const k = new Kit(82); wheelRim(k); return finish(k); };
/** Drawn in the bus's own frame, so it goes wherever she goes. */
export const busDoor = (opt: { open?: number } = {}): Mesh => { const k = new Kit(83); leaves(k, Math.max(0, Math.min(1, opt.open ?? 0))); return finish(k); };

/**
 * `door` (0..1) and `wheel` build those parts in, for a bus that is only being
 * looked at. Leave them out when somebody is going to use them. `tyres: false`
 * leaves the arches empty for four `busTyre`s that turn.
 */
export function bus(opt: { door?: number; wheel?: boolean; tyres?: boolean } = {}): Mesh {
  const k = new Kit(6207);
  shell(k); nose(k); outside(k); cabin(k); cockpit(k); k.openSky(1).noGround();
  for (const s of [-1, 1]) for (const [n, x, z] of [['F', BUS.axle.front, 0.87], ['R', BUS.axle.rear, 0.94]] as const) { k.push().move(x, BUS.wheel, s * z).turn(s > 0 ? 0 : Math.PI); if (opt.tyres !== false) { k.openSky(0.8); roadWheel(k); k.openSky(1); } k.pop().anchor('bus.axle' + n + (s > 0 ? 'R' : 'L'), x, BUS.wheel, s * z); }
  if (typeof opt.door === 'number') leaves(k, opt.door);
  if (opt.wheel) { k.push().move(...BUS.steer.at).roll(BUS.steer.tilt).openSky(0.5); wheelRim(k); k.pop(); }
  // Aisle, steps and what you bark your shins on.
  flat(k, -3.2, -0.98, DOOR.x0, 0.98, F); flat(k, DOOR.x0 - 0.02, -0.98, 1.42, 0.5, F); flat(k, DOOR.x0 + 0.02, 0.48, DOOR.x1 - 0.02, 0.79, 0.52); flat(k, DOOR.x0 + 0.02, 0.77, DOOR.x1 - 0.02, 1.12, 0.28);
  for (const x of [-0.08, -0.98]) k.solid(0.5, 0.86, x, -0.6, F, 0.9).solid(0.5, 0.44, x, 0.78, F, 0.9);
  k.solid(0.6, 2, -2.9, 0, F, 0.9).solid(1.0, 0.34, BUS.axle.rear, -0.86, F, 0.6).solid(1.0, 0.34, BUS.axle.rear, 0.86, F, 0.6).solid(0.42, 0.32, -1.5, -0.42, F, 0.3).solid(0.05, 0.86, 0.52, -0.56, F, 1.0).solid(0.05, 0.56, 0.645, 0.72, F, 0.8).solid(0.46, 0.5, 0.84, -0.56, F, 0.9).solid(0.3, 2, 1.62, 0, F, 1.5);
  for (const s of [-1, 1]) k.solid(s > 0 ? DOOR.x0 + 3.3 : 4.8, 0.1, s > 0 ? (DOOR.x0 - 3.3) / 2 : -0.9, s * 1.06, 0.2, 2.5); k.solid(1.7, 1.9, 2.4, 0, 0, 1.4).solid(0.1, 2, -3.28, 0, 0.2, 2.5);
  k.zone('bus', 4.9, 2.0, 2.1, -0.8, F, 0, 0.4, 'iron');
  // A batten along the middle of the ceiling, over the joint nobody could get to meet.
  const crown = plan(...LINING[LINING.length - 1]), mid = crown.reduce((q, v) => [q[0] + v[0] / N, q[1] + v[1] / N], [0, 0]); k.openSky(0.32).paint(tint(CREAM, 0xc9b893)); for (const [a, b] of [[crown[LAST], mid], [mid, crown[0]]]) k.quad([a[0], a[1] - 0.004, -0.028], [b[0], b[1] - 0.004, -0.028], [b[0], b[1] - 0.004, 0.028], [a[0], a[1] - 0.004, 0.028]); k.openSky(1);
  k.anchor('bus.doors', 1.05, 1.45, 1.05).mark('bus.door', 1.05, F, 0.2, 0).mark('bus.step', 1.05, 0.52, 0.62, Math.PI).mark('bus.outside', 1.05, 0.1, 1.85, Math.PI);
  return finish(k, []);
}
