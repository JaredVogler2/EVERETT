// The bus on paper: her outline, how high everything is, where the windows go,
// and the two ways a coachbuilder has of finishing an edge. Shared by the
// outside (bus.ts) and the inside (cabin.ts), so that the one fits the other.
//
// Front is +X, the kerb and the door are on +Z, the road is y = 0.
import type { Kit, Paint, V2, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';

export { HALF, TAU } from '../handwork.ts';
export { MIRROR, turned, WING, WINGS, type Loop } from './round.ts';
import { type Loop } from './round.ts';
import { HALF } from '../handwork.ts';
export const BUS = {
  floor: 0.75, wheel: 0.44, axle: { front: 2.3, rear: -1.95, half: 0.95 },
  /** Hub of the steering wheel, and how far its axis tips back. */
  steer: { at: [1.3, 1.345, -0.52] as V3, tilt: -0.92 },
  /** Driver's eye. */
  eye: [0.9, 1.99, -0.52] as V3,
  door: { x0: 0.7, x1: 1.4, z: 1.055, top: 2.2 },
};
export const F = BUS.floor, DOOR = BUS.door;

/** Half the plan, front to back. Doubled for the other side. The windscreen is two flat sheets that meet in the middle, and so is the back. */
export const SIDE: V2[] = [[1.7, 0], [1.6286, 0.5], [1.58, 0.84], [1.5, 0.98], [1.458, 1.018], [1.4, 1.045], [0.7, 1.08], [0.62, 1.08], [-0.32, 1.08], [-0.4, 1.08], [-1.32, 1.08], [-1.4, 1.08], [-2.5, 1.08], [-2.58, 1.075], [-2.92, 1.04], [-3.05, 0.995], [-3.14, 0.93], [-3.205, 0.845], [-3.25, 0.74], [-3.2662, 0.5], [-3.3, 0]];
export const LAST = SIDE.length - 1, N = LAST * 2;
/** The cell between the points at x0 and x1 on the door side, and the one that is cut away over the back wheel. */
export const DOORCELL = N - 6, ARCH = 11;
/** How far along the front or the back the outline is this wide. High in the roof everything narrower meets there, a thumb's length across, so that it neither creases nor comes to nothing. */
const meet = (d: number, front: boolean): number => { for (let i = 0; i < LAST; i++) { const [a, b] = [SIDE[i], SIDE[i + 1]]; if (a[0] > 0 === front && (a[1] - d) * (b[1] - d) <= 0 && a[1] !== b[1]) return a[0] + (b[0] - a[0]) * (d - a[1]) / (b[1] - a[1]); } return SIDE[front ? 0 : LAST][0]; };
/** Outline at a height, `d` in from the widest, anticlockwise from above. Point i on the near side is N - i on the door side. */
export function plan(y: number, d: number): V3[] {
  const at = ([x0, z]: V2, s: number): V3 => { const high = d > 0.5, x = high && z < d ? meet(d, x0 > 0) : x0, q = high ? z < d ? 0.03 * z / d : z - d + 0.03 : Math.max(0, z - Math.min(z, d)), mid = -0.8, X = mid + (x - mid) * (1 - d * 0.16) + (x > 1.38 ? -Math.max(0, y - 1.47) * 0.2 : 0), fall = Math.min(1, Math.abs(X - mid) / 2.45) ** 5; return [X, y > 2.31 ? 2.31 + (y - 2.31) * (1 - 0.42 * fall) : y, s * q]; };
  return Array.from({ length: N }, (_, i) => i <= LAST ? at(SIDE[i], -1) : at(SIDE[N - i], 1));
}
/** Heights, and how far in from the widest she is there. The windows are between WIN and WIN + 1. */
const ROOF: [number, number][] = [[2.2, 0.055], [2.31, 0.075], [2.45, 0.15], [2.58, 0.3], [2.69, 0.55], [2.75, 0.86]];
/** A curve through the last of them, so that the roof is a roof and not a row of planks. */
const curved = (p: [number, number][], n: number): [number, number][] => { const out: [number, number][] = []; for (let i = 0; i + 1 < p.length; i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]], q = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([q(0), q(1)]); } out.push(p[p.length - 1]); return out; };
export const LEVELS: [number, number][] = [[0.3, 0.035], [0.62, 0.012], [0.98, 0], [1.37, 0.0], [1.47, 0.006], ROOF[0], ...curved(ROOF.slice(1), 2)], WIN = 4;
/** The lining, a hand's breadth in at the sides and two fingers down at the crown. */
export const LINING = LEVELS.map(([y, d]): [number, number] => [y - 0.03 * Math.max(0, y - 2.31) / 0.44, d + 0.05]);

const inset = (rings: readonly [number, number][], y: number): number => { for (let i = 0; i + 1 < rings.length; i++) if (y <= rings[i + 1][0]) return rings[i][1] + (rings[i + 1][1] - rings[i][1]) * Math.max(0, y - rings[i][0]) / (rings[i + 1][0] - rings[i][0]); return rings[rings.length - 1][1]; };
const outline = (y: number, d: number): V2[] => SIDE.map(([x, z]) => [-.8 + (x + .8) * (1 - d * .16) - (x > 1.38 ? Math.max(0, y - 1.47) * .2 : 0), Math.max(0, z - d)]);
/** Half her width inside at x, at any height up to the head of the windows. */
export function half(x: number, y: number): number { const p = outline(y, inset(LINING, y)); for (let i = 0; i < LAST; i++) if (x <= p[i][0] && x >= p[i + 1][0]) return p[i][1] + (p[i + 1][1] - p[i][1]) * (p[i][0] - x) / ((p[i][0] - p[i + 1][0]) || 1); return 0; }
/** How far forward the front of her is at a height, z off the middle: the lining, or the skin. */
export function brow(y: number, z: number, skin = false): number { const p = outline(y, inset(skin ? LEVELS : LINING, y)), a = Math.abs(z); for (let i = 0; i < 6; i++) if (a >= p[i][1] && a <= p[i + 1][1]) return p[i][0] + (p[i + 1][0] - p[i][0]) * (a - p[i][1]) / ((p[i + 1][1] - p[i][1]) || 1); return p[6][0]; }
/** The same behind. */
export function stern(y: number, z: number): number { const p = outline(y, inset(LINING, y)), a = Math.abs(z); for (let i = LAST; i > 13; i--) if (a >= p[i][1] && a <= p[i - 1][1]) return p[i][0] + (p[i - 1][0] - p[i][0]) * (a - p[i][1]) / ((p[i - 1][1] - p[i][1]) || 1); return p[13][0]; }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---- windows
export type Sort = 'screen' | 'quarter' | 'side' | 'back';
export interface Window { i: number; j: number; sort: Sort }
/** Every pane of glass there is, as the two points of the outline it stands between. The first is on the left of somebody looking at it from the street. */
export const WINDOWS: readonly Window[] = (() => { const near: [number, number, Sort][] = [[0, 2, 'screen'], [2, 3, 'quarter'], [5, 6, 'side'], [7, 8, 'side'], [9, 10, 'side'], [11, 12, 'side'], [13, 14, 'quarter'], [18, 20, 'back']]; return [...near.map(([i, j, sort]) => ({ i, j, sort })), ...near.filter(([i]) => i !== 5).map(([i, j, sort]) => ({ i: N - j, j: N - i, sort }))]; })();
/** Is there glass over this cell of the outline? */
export const glazed = (cell: number) => WINDOWS.some(w => cell >= w.i && cell < w.j);
/** The four corners of a hole in the side of her, from the bottom left, seen from the street. */
export type Quad = [V3, V3, V3, V3];
const hole = (r: V3[][], i: number, j: number): Quad => [r[WIN][i % N], r[WIN][j % N], r[WIN + 1][j % N], r[WIN + 1][i % N]];
/** How far the frame comes in from the hole at the sides, the foot and the head, and how round its corners are. */
const FRAME: Record<Sort, { side: number; foot: number; head: number; r: number }> = { screen: { side: .026, foot: .03, head: .045, r: .075 }, quarter: { side: .02, foot: .03, head: .045, r: .04 }, side: { side: .022, foot: .03, head: .055, r: .062 }, back: { side: .03, foot: .075, head: .07, r: .095 } };

/** One window lying flat in front of you: x along its foot, y up the glass, z out into the street. */
export interface Pane { sort: Sort; /** The square hole in her side, and the one in the lining. */ out: Quad; inn: Quad; /** Where the frame lies, and how round it is. */ x0: number; y0: number; x1: number; y1: number; r: number; /** How deep the lining is. */ deep: number; /** Which side of the aisle: -1 the driver's, 1 the door's. */ s: number; /** The one beside whoever drives. */ front: boolean }
/** For every window there is, with the kit already turned to face it. */
export function windows(k: Kit, out: V3[][], inn: V3[][], build: (w: Pane) => void) {
  for (const w of WINDOWS) {
    const O = hole(out, w.i, w.j), I = hole(inn, w.i, w.j), [a, b, c, d] = O, l = Math.hypot(b[0] - a[0], b[2] - a[2]), ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), ex: V3 = [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l], e0: V3 = [-ex[2], 0, ex[0]], m = sub([(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, (c[2] + d[2]) / 2], a), rx = Math.atan2(dot(m, e0), m[1]), ey: V3 = [Math.sin(rx) * e0[0], Math.cos(rx), Math.sin(rx) * e0[2]], ez = cross(ex, ey);
    const flat = (q: Quad) => q.map((p): V3 => { const v = sub(p, a); return [dot(v, ex), dot(v, ey), dot(v, ez)]; }) as Quad, o = flat(O), q = flat(I), f = FRAME[w.sort];
    k.push().move(...a).turn(ry).pitch(rx); build({ sort: w.sort, out: o, inn: q, x0: Math.max(o[0][0], o[3][0]) + f.side, y0: f.foot, x1: Math.min(o[1][0], o[2][0]) - f.side, y1: Math.min(o[2][1], o[3][1]) - f.head, r: f.r, deep: (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4, s: w.i < LAST ? -1 : 1, front: w.i === 5 }); k.pop();
  }
}
/** The driver's half of the windscreen, from outside, lying the same way: her left hand is at the far end of x. */
export function screen(k: Kit, build: (w: Pane) => void) { const out = LEVELS.map(([y, d]) => plan(y, d)), inn = LINING.map(([y, d]) => plan(y, d)); windows(k, out, inn, w => { if (w.sort === 'screen' && w.s < 0) build(w); }); }
/** What is left of a hole with square corners round one with turned ones, at depth z. Seen from the street, or from inside. */
export function web(k: Kit, q: Quad, z: number, loop: Loop, inside = false) {
  const edge = (a: V3, b: V3, t: number, by: 0 | 1): V3 => { const f = Math.max(0, Math.min(1, (t - a[by]) / ((b[by] - a[by]) || 1))); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const far = loop.map(({ p, o, corner }): V3 => corner >= 0 ? q[corner] : Math.abs(o[1]) > Math.abs(o[0]) ? o[1] < 0 ? edge(q[0], q[1], p[0], 0) : edge(q[3], q[2], p[0], 0) : o[0] > 0 ? edge(q[1], q[2], p[1], 1) : edge(q[0], q[3], p[1], 1));
  for (let i = 0; i + 1 < loop.length; i++) { const a: V3 = [...loop[i].p, z], b: V3 = [...loop[i + 1].p, z], keep = i > 0; if (inside) k.quad(far[i + 1], far[i], a, b, keep); else k.quad(far[i], far[i + 1], b, a, keep); }
}

// ---- edges
/**
 * A molding run along a line. The section is drawn [out, up]: `outs` say which
 * way is out at each point of the line, and up is what is left over. It comes in
 * parts: each is smooth in itself and meets the next in an arris. `seen` is where
 * somebody looks at it from, [out, up] again. Its grain runs along it.
 */
export function run(k: Kit, line: readonly V3[], outs: readonly V3[], parts: readonly (readonly V2[])[], seen: V2, opt: { closed?: boolean; dim?: (part: number, point: number) => number } = {}) {
  const n = line.length, way = line.map((_, i): V3 => unit(sub(line[i + 1 < n ? i + 1 : opt.closed ? 1 : i], line[i > 0 ? i - 1 : opt.closed ? n - 2 : i]))), ups = way.map((t, i) => unit(cross(t, unit(outs[i])))), far = [0]; for (let i = 1; i < n; i++) far.push(far[i - 1] + Math.hypot(...sub(line[i], line[i - 1])));
  let sum = 0, across = k.rand() * 3; for (const p of parts) for (let i = 0; i + 1 < p.length; i++) sum += -(p[i + 1][1] - p[i][1]) * seen[0] + (p[i + 1][0] - p[i][0]) * seen[1];
  parts.forEach((part, w) => {
    const p = sum < 0 ? [...part].reverse() : part, face = p.slice(1).map((q, i): V2 => { const l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) || 1; return [-(q[1] - p[i][1]) / l, (q[0] - p[i][0]) / l]; }), v = [across]; for (let i = 1; i < p.length; i++) v.push(v[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); across = v[v.length - 1];
    k.net(p.length - 1, n - 1, (r, c) => { const O = outs[c], U = ups[c], q = p[r], a = face[Math.max(0, r - 1)], b = face[Math.min(face.length - 1, r)], N0 = [a[0] + b[0], a[1] + b[1]], o = unit(O); return { p: [line[c][0] + O[0] * q[0] + U[0] * q[1], line[c][1] + O[1] * q[0] + U[1] * q[1], line[c][2] + O[2] * q[0] + U[2] * q[1]], n: unit([o[0] * N0[0] + U[0] * N0[1], o[1] * N0[0] + U[1] * N0[1], o[2] * N0[0] + U[2] * N0[1]]), u: far[c], v: v[r], dim: opt.dim?.(w, sum < 0 ? part.length - 1 - r : r) }; });
  });
}
/** Which way is in from an outline, on the level, long enough at the corners that a molding keeps its width round them. */
export function inward(ring: readonly V3[], closed: boolean): V3[] {
  const n = ring.length, side = (a: V3, b: V3): V2 => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l]; };
  return ring.map((p, i): V3 => { const a = i > 0 ? side(ring[i - 1], p) : closed ? side(ring[n - 2], p) : side(p, ring[1]), b = i + 1 < n ? side(p, ring[i + 1]) : closed ? side(p, ring[1]) : a, x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z) || 1, m = 1 / Math.max(0.5, l / 2); return [x / l * m, 0, z / l * m]; });
}
/** Round a window. `parts` are [away from the glass, towards the room]. */
export const round = (k: Kit, loop: Loop, z: number, parts: readonly (readonly V2[])[], room: boolean) => run(k, loop.map(({ p }): V3 => [p[0], p[1], z]), loop.map(({ o }): V3 => [o[0], o[1], 0]), parts, [0, room ? 1 : -1], { closed: true });

/** How far forward the roof comes at this height, `z` from the middle: on its outside, or on its lining. */
export function eaves(y: number, z: number, skin = true): number {
  const a = Math.abs(z), at = (skin ? LEVELS : LINING).slice(WIN + 1).map(([h, d]): V2 => { const p = plan(h, d); let i = 0; while (i < 8 && -p[i + 1][2] < a) i++; const t = Math.min(1, Math.max(0, (a + p[i][2]) / (p[i][2] - p[i + 1][2] || 1))); return [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]; });
  for (let i = 0; i + 1 < at.length; i++) if (y <= at[i + 1][1]) return at[i][0] + (at[i + 1][0] - at[i][0]) * Math.max(0, y - at[i][1]) / ((at[i + 1][1] - at[i][1]) || 1); return at[at.length - 1][0];
}

// ---- the ceiling
/** Across her at x, from the head of the windows on the driver's side over the top to the other: where the lining is, `off` meters into the room. */
export function over(x: number, off = 0): V3[] {
  const fall = Math.min(1, Math.abs(x + .8) / 2.45) ** 5, half = LINING.slice(WIN + 1).map(([y, d]): V2 => [d > .5 ? 1.08 - d + .03 : 1.08 - d, y > 2.31 ? 2.31 + (y - 2.31) * (1 - .42 * fall) : y]), all: V2[] = [...half.map(([z, y]): V2 => [-z, y]), [0, half[half.length - 1][1] + .004], ...half.map((p): V2 => p).reverse()];
  return all.map((p, i): V3 => { const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x, p[1] - (b[0] - a[0]) / l * off, p[0] + (b[1] - a[1]) / l * off]; });
}
/** How high the ceiling is over a point of the floor. */
export function crown(x: number, z: number): number { const a = over(x); for (let i = 0; i + 1 < a.length; i++) if (a[i][2] <= z && a[i + 1][2] >= z) return a[i][1] + (a[i + 1][1] - a[i][1]) * (z - a[i][2]) / ((a[i + 1][2] - a[i][2]) || 1); return a[0][1]; }

// ---- what she is made of
export const CREAM: Paint = { c: 0xe0d2b2, m: M.paint, vary: 0.02 }, TEAL: Paint = { c: 0x36635f, m: M.paint, vary: 0.02 }, PRIMER: Paint = { c: 0x8a6a58, m: M.paint, vary: 0.04 }, CHROME: Paint = { c: 0xc4c6c2, m: M.metal, v: 8, vary: 0 }, HIDE: Paint = { c: 0x6b352a, m: M.cloth, v: 4, vary: 0.03 }, TRIM: Paint = { c: 0x4d6a63, m: M.paint, vary: 0.02 };
/** Cloth that would like to be leather, varnish that has been, and the enamel over their heads. */
export const REXINE: Paint = { c: 0x44605a, m: M.cloth, v: 4, vary: 0 }, VARNISH: Paint = { c: 0x7d4a29, m: M.wood, v: 5, vary: 0.03 }, ENAMEL: Paint = { c: 0xe4d9be, m: M.paint, v: 0, vary: 0 }, GASKET: Paint = { c: 0x1d1d1e, m: M.paint, v: 3, vary: 0 }, INK: Paint = { c: 0x1b1b1c, m: M.paint, v: 1, vary: 0 }, BLACK: Paint = { c: 0x161718, m: M.paint, v: 2, vary: 0 };
