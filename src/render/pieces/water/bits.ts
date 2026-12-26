// What it takes to live beside water that comes and goes: legs, planks, boats
// to sit in, and cages for things that walk sideways.
import { M, type Kit, type Paint, type V2, type V3 } from '../../kit.ts';
import { living, type Kept } from '../kept.ts';
import { P } from '../palette.ts';
import { HALF, TAU, bar, card, clamp, dip, gabled, hash, lerp, mix, rod, tint } from '../rise/bits.ts';
import type { Life } from '../rise/facade.ts';
import { hull } from '../rise/river.ts';

export type Opt = Record<string, string | number | boolean>;
/** Wood that is wet twice a day, and wood that only looks at it. */
export const SOAKED: Paint = { c: 0x4a4136, m: M.wood, v: 2, vary: .1 }, SILVER: Paint = { c: 0x8b8272, m: M.wood, v: 2, vary: .1 }, PLANK: Paint = { c: 0x978c7a, m: M.wood, v: 2, vary: .14 }, UNDER: Paint = { c: 0x3a332b, m: M.wood, vary: .05 };
export const GALV: Paint = { c: 0x8f9794, m: M.metal, v: 3, vary: .05 }, RUSTY: Paint = { c: 0x7c5645, m: M.metal, v: 7, vary: .1 }, SHELL: Paint = { c: 0xb9ae98, m: M.ground, v: 7, vary: .05 };
/** The colors people paint their floats, so that nobody lifts anybody else's. */
export const FLOATS = [0xd8c7a0, 0x3f6a63, 0xc58a35, 0x7d8f98, 0x8a4a3c] as const;
/** How high the water has been on anything that has stood in it. */
export const TIDE = .62;

/** Driven until it stopped. Dark as far as the tide comes up, gray above that. */
export function pile(k: Kit, x: number, z: number, foot: number, top: number, r = .13, wet = TIDE, seg = 6, cap = true): void {
  const mid = clamp(wet + .1 * (hash(x, z) - .5), foot, top);
  if (mid > foot + .02) k.paint(SOAKED).tube([[x, foot, z], [x, mid, z]], r * 1.05, seg, false);
  if (top > mid + .02) { k.paint(SILVER).tube([[x, mid, z], [x, top, z]], t => r * (1 - .07 * t), seg, false); if (cap) k.paint(tint(SILVER, 0x9d9484)).fan(Array.from({ length: seg }, (_, i): V3 => { const a = -i / seg * TAU; return [x + Math.cos(a) * r * .95, top, z + Math.sin(a) * r * .95]; })); }
}
export interface Walk { /** Laid board by board: only for looking at from close by. */ boards?: boolean; /** Everything but the boards. */ frame?: boolean; /** Which side has a rail: -1, 1, 2 for both. */ rail?: -1 | 0 | 1 | 2; every?: number; /** How low the ground is. */ foot: (x: number, z: number) => number; /** Bays that went in some year or other. */ gone?: readonly number[]; w?: number; board?: number; seed?: number; tall?: number }
/** Planks from here to there over whatever there is underneath. */
export function walk(k: Kit, a: V3, b: V3, o: Walk): void {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), w = o.w ?? 1.2, n = Math.max(1, Math.round(L / (o.every ?? 3.2))), rail = o.rail ?? 0, gone = new Set(o.gone ?? []), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, seed = o.seed ?? 1, high = (u: number) => lerp(0, b[1] - a[1], u / L), dip_ = (i: number) => (i > 0 && i < n ? (hash(i, seed, 3) - .5) * .05 : 0), y = (u: number) => { const q = u / L * n, i = Math.min(n - 1, Math.floor(q)); return high(u) + lerp(dip_(i), dip_(i + 1), q - i); }, foot = (u: number, v: number) => o.foot(a[0] + ux * u - uz * v, a[2] + uz * u + ux * v) - a[1] - .7;
  k.at(a[0], a[1], a[2], Math.atan2(-uz, ux), k => {
    if (o.frame !== false) for (let i = 0; i < n; i++) {
      const p = L * i / n, q = L * (i + 1) / n; if (gone.has(i)) continue;
      k.paint(tint(SILVER, mix(SILVER.c, hash(i, seed) > .8 ? 0xa89878 : 0x6d6456, .25 * hash(i, seed, 1)))).quad([p, y(p), w / 2], [q, y(q), w / 2], [q, y(q), -w / 2], [p, y(p), -w / 2]);
      k.paint(tint(SILVER, 0x6f6658)); for (const s of [-1, 1]) { const e: [V3, V3, V3, V3] = [[p, y(p) - .2, s * w * .47], [q, y(q) - .2, s * w * .47], [q, y(q) - .02, s * w * .47], [p, y(p) - .02, s * w * .47]]; s > 0 ? k.quad(...e) : k.quad(e[1], e[0], e[3], e[2]); }
      k.paint(UNDER).quad([p, y(p) - .06, -w / 2], [q, y(q) - .06, -w / 2], [q, y(q) - .06, w / 2], [p, y(p) - .06, w / 2]);
    }
    if (o.frame !== false) { const all: number[] = []; for (let i = 0; i <= n; i++) { const u = L * i / n; for (const s of [-1, 1] as const) { const up = rail === 2 || rail === s, lost = gone.has(i) || gone.has(i - 1); pile(k, u, s * (w / 2 + .04), foot(u, s * w / 2), y(u) + (up && !lost ? o.tall ?? .95 : lost ? .1 + .3 * hash(i, s, seed) : .06), .075, TIDE - a[1], 5); } all.push(u); }
      k.paint(tint(SILVER, 0x9a907e)); for (const s of [-1, 1] as const) if (rail === 2 || rail === s) for (let i = 0; i < n; i++) if (!gone.has(i)) { const t = (o.tall ?? .95) - .06; for (const h of [t, t * .5]) k.beam([all[i], y(all[i]) + h, s * (w / 2 + .1)], [all[i + 1], y(all[i + 1]) + h, s * (w / 2 + .1)], .035, h === t ? .11 : .08); } }
    if (o.boards) { const step = o.board ?? .15, m = Math.floor(L / step), roll = (i: number, j: number) => hash(i * 1.7, seed, j); for (let i = 0; i < m; i++) { const u = (i + .5) * L / m; if (gone.has(Math.min(n - 1, Math.floor(u / L * n)))) continue; const r = roll(i, 1); if (r < .012) continue; const e = (roll(i, 2) - .5) * .05, f = (roll(i, 3) - .5) * .05, h = y(u) + .014 + roll(i, 4) * .008, s = step / 2 - .008, l = (roll(i, 5) - .5) * .008; k.paint(r > .955 ? tint(PLANK, 0xb9a27a) : r < .1 ? tint(PLANK, 0x7a6f60) : PLANK).quad([u - s, h - l, w / 2 + e], [u + s, h + l, w / 2 + e], [u + s, h + l, -w / 2 + f], [u - s, h - l, -w / 2 + f]); } }
    k.floor(L, w, L / 2, 0, 0, b[1] - a[1] ? b[1] - a[1] : undefined);
  });
}
/** A pot for crabs: two feet of wire each way, a float, and the line that goes between them. */
export function trap(k: Kit, c: number, float?: number): void {
  const s = .3, h = .5, W: Paint = { c: mix(c, 0xb9c2ba, .25), m: M.paint, v: 2, vary: .06 }, t = .006; k.paint(W); const line = (a: V3, b: V3) => { const v = a[0] === b[0] && a[2] === b[2], e: V3 = v ? [t, 0, t] : [0, t, 0]; k.sheet([a[0] - e[0], a[1] - e[1], a[2] - e[2]], [b[0] - e[0], b[1] - e[1], b[2] - e[2]], [b[0] + e[0], b[1] + e[1], b[2] + e[2]], [a[0] + e[0], a[1] + e[1], a[2] + e[2]]); };
  for (let i = 0; i <= 4; i++) { const u = -s + i * s / 2, y = .01 + h * i / 4, all = i % 2 === 0; for (const z of [-s, s]) { line([u, 0, z], [u, h, z]); if (all) line([-s, y, z], [s, y, z]); if (i && i < 4) line([z, 0, u], [z, h, u]); if (all) line([z, y, -s], [z, y, s]); } if (i && i < 4) k.sheet([u - t, h, -s], [u + t, h, -s], [u + t, h, s], [u - t, h, s]); if (i === 2) k.sheet([-s, h, u + t], [s, h, u + t], [s, h, u - t], [-s, h, u - t]); }
  // Wire behind wire behind wire is nearly a wall.
  k.paint({ c: mix(c, 0x14181a, .68), m: M.paint, v: 2, vary: .05 }).sheet([-s * .9, h * .55, -s * .9], [s * .9, h * .55, -s * .9], [s * .9, h * .5, s * .9], [-s * .9, h * .5, s * .9]).sheet([-s * .8, .02, -s * .8], [s * .8, .02, s * .8], [s * .8, h * .96, s * .8], [-s * .8, h * .96, -s * .8]).sheet([-s * .8, .02, s * .8], [s * .8, .02, -s * .8], [s * .8, h * .96, -s * .8], [-s * .8, h * .96, s * .8]); k.paint({ c: 0x4a3d30, m: M.wood }).box(.1, .12, .1, 0, .02, 0, { bottom: true });
  if (float !== undefined) { buoy(k, .08, h + .07, .05, float); k.paint(P.rope).tube([[.08, h + .05, .05], [-.1, h + .02, .12], [-.16, h + .02, -.1], [.12, h + .02, -.14]], .008, 3, false); }
}
export function buoy(k: Kit, x: number, y: number, z: number, c: number, r = .075, lie = true): void { k.push().move(x, y, z); if (lie) k.roll(HALF).turn(hash(x, z) * 3); turned(k.paint({ c, m: M.paint, v: 2, vary: .05 }), [[.02, -r * 1.5], [r * .9, -r * .9], [r * .9, r * .9], [.02, r * 1.5]], 6); turned(k.paint({ c: mix(c, 0xf0ead8, .7), m: M.paint, v: 2 }), [[r * .93, -r * .3], [r * .93, r * .3]], 6); k.pop(); }
/** Stacked by somebody who will want the bottom one first. */
export function traps(k: Kit, x: number, y: number, z: number, ry: number, rows: readonly number[], seed = 1): void { k.at(x, y, z, ry, k => { rows.forEach((n, j) => { for (let i = 0; i < n; i++) k.at((i - (n - 1) / 2) * .63 + (hash(i, j, seed) - .5) * .06, j * .515, (hash(i, j, seed + 1) - .5) * .07, (hash(i, j, seed + 2) - .5) * .16, k => trap(k, [0x59655f, 0x3d5a4c, 0x7b7f78, 0x6a5a48][Math.floor(hash(i, j, seed + 3) * 4)], hash(i, j, seed + 4) > .45 ? FLOATS[Math.floor(hash(i, j, seed + 5) * 5)] : undefined)); }); k.solid(rows[0] * .63, .6, 0, 0, 0, rows.length * .5); }); }
/** Flat in the bottom, square at the stern, and somebody's whole living. Bow to +x, water at y 0. */
export function skiff(k: Kit, L: number, c: number, o: { motor?: boolean; inside?: number; load?: boolean; trim?: number } = {}): void {
  const skin: Paint = { c, m: M.wood, v: 1, vary: .04 }, H = hull(k, L, L * .36, { free: .4, bow: .62, draft: .12, n: 7, skin, boot: { c: mix(c, 0x2e2a25, .55), m: M.wood, v: 1, vary: .05 }, inside: { c: o.inside ?? 0xa79a7e, m: M.wood, v: 1, vary: .08 }, rail: { c: o.trim ?? 0x8a7355, m: M.wood, vary: .08 }, stern: .86 }), w = (t: number) => H.b(t) * 1.86;
  k.paint({ c: 0x8f7f63, m: M.wood, v: 2, vary: .1 }); for (const [t, d] of [[.12, .34], [.45, .26], [.76, .3]] as const) k.box(d, .035, w(t) - .05, H.X(t), .27, 0); k.box(L * .74, .02, w(.4) * .62, -L * .03, .03, 0, { bottom: true });
  if (o.motor !== false) k.at(H.X(0) - .05, .42, 0, .12, k => { k.paint({ c: 0x34414a, m: M.paint, v: 4, vary: .02 }).skin([[-.25, .1, .3], [-.22, .06, .38], [-.03, .06, .4], [.01, .1, .3]].map(([u, a, b]): V3[] => [[u, a, -.12], [u, b - .04, -.12], [u, b, 0], [u, b - .04, .12], [u, a, .12]]), { closed: true, caps: true }); k.paint({ c: 0xb9b3a4, m: M.paint, v: 4 }).box(.262, .04, .242, -.12, .2, 0, { bottom: true, top: true }); k.paint({ c: 0x2c3236, m: M.metal, v: 1 }).box(.09, .75, .06, -.14, -.66, 0, { bottom: true }).box(.12, .16, .16, 0, -.06, 0); rod(k, [-.02, .16, 0], [.42, .26, .06], .017, 4); });
  if (o.load) { k.at(-L * .1, .06, 0, .3, k => trap(k, 0x59655f, FLOATS[2])); k.paint({ c: 0xc9c4b2, m: M.paint, v: 2 }).soft(.5, .32, .32, L * .1, .05, .12, .03); k.paint({ c: 0x8a4a3c, m: M.paint, v: 2 }).lathe([[.13, 0], [.15, .26], [.13, .26], [.12, .04]], 8, L * .24, .05, -.12, { caps: false }); }
}
/** Netting hung up to dry between two points, gathered where it is tied. */
export function hung(k: Kit, a: V3, b: V3, drop: number, c = 0x4c5f52, n = 5, floats = true, cell = .22): void {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), W = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / W, nz = (b[0] - a[0]) / W, at = (u: number, v: number): V3 => { const t = u / L, f = Math.sin(u * 5.1 + v * .7) * .1 * (v / drop + .3) + Math.sin(u * 2.3) * .07 * v / drop, tie = Math.abs(Math.sin(t * n * Math.PI)) * .11 * (1 - v / drop); return [lerp(a[0], b[0], t) + nx * f, lerp(a[1], b[1], t) - tie - v * (.94 + .06 * Math.sin(u * 1.7)), lerp(a[2], b[2], t) + nz * f]; };
  k.paint({ c, m: M.rope, vary: .08 }); const T = L * drop > 8 ? .0055 : .006; const thread = (u0: number, v0: number, u1: number, v1: number) => { if (v1 - v0 < .03) return; const m = v1 - v0 > drop * .5, q: V3[] = [at(u0, v0)]; if (m) q.push(at((u0 + u1) / 2, (v0 + v1) / 2)); q.push(at(u1, v1)); k.tube(q, T, 3, false); };
  for (let s = -drop; s < L; s += cell) { const p = Math.max(0, -s), q = Math.min(drop, L - s); thread(s + p, p, s + q, q); } for (let s = 0; s < L + drop; s += cell) { const p = Math.max(0, s - L), q = Math.min(drop, s); thread(s - p, p, s - q, q); } const line = (v: number, r: number) => k.tube(Array.from({ length: n * 2 + 1 }, (_, i) => at(L * i / (n * 2), v)), r, 3, false); line(0, .013); line(drop, .015);
  if (floats) for (let i = 0; i < n * 2; i++) { const p = at(L * (i + .5) / (n * 2), 0); k.paint({ c: 0xc98f3e, m: M.paint, v: 2 }).ball(.035, .035, .035, p[0], p[1], p[2], 5, 4); }
}
/** A net pulled up on itself: a dark middle, and all the threads that would not go in. */
export function gathered(k: Kit, path: readonly V3[], fat: readonly number[], c: number, n = 9): void {
  const at = (t: number) => { const u = t * (fat.length - 1), i = Math.min(fat.length - 2, Math.floor(u)); return lerp(fat[i], fat[i + 1], u - i); }, m = path.length; k.paint({ c: mix(c, 0x14181a, .45), m: M.cloth, v: 3, vary: .12 }).tube([...path], t => at(t) * .52, 6, false);
  for (let j = 0; j < n; j++) { const a = j / n * TAU, own = .8 + .5 * hash(j, c & 255); k.paint({ c: mix(c, j % 3 ? 0x8a9a86 : 0x1c2422, .22), m: M.rope, vary: .08 }).tube(path.map((p, i): V3 => { const r = at(i / (m - 1)) * own * (i % 2 ? 1.12 : .86), w = a + i * .5; return [p[0] + Math.cos(w) * r, p[1] - .12 * Math.sin(i / (m - 1) * Math.PI) * own, p[2] + Math.sin(w) * r]; }), .017, 3, false); }
}
/** Something with a lid that keeps fish cold and gets sat on. */
export function icebox(k: Kit, w: number, h: number, d: number, c = 0xd5d1c2, lid = 0xe3dfd2): void { k.paint({ c, m: M.paint, v: 2, vary: .02 }).soft(w, h * .82, d, 0, 0, 0, .03); k.paint({ c: lid, m: M.paint, v: 2, vary: .015 }).soft(w + .03, h * .18, d + .03, 0, h * .82, 0, .025); k.paint(P.black); for (const s of [-1, 1]) k.box(.05, .09, .02, s * w * .28, h * .72, d / 2 + .012, { bottom: true }); }
/** A ring lying in the plane of the paper, with no more sides to it than it needs. */
export function hoop(k: Kit, R: number, r: number, seg: number, sides: number, from = 0, arc = TAU): Kit { const n = arc >= TAU ? seg : seg + 1, rows = Array.from({ length: n }, (_, i): V3[] => { const a = from + i / seg * arc, c = Math.cos(a), s = Math.sin(a); return Array.from({ length: sides }, (_, j): V3 => { const b = j / sides * TAU, q = R + r * Math.cos(b); return [q * c, q * s, -r * Math.sin(b)]; }); }); if (arc >= TAU) rows.push(rows[0]); return k.skin(rows); }
/** Turned on a lathe, with as many sides as it is told and no more. */
export function turned(k: Kit, profile: readonly V2[], seg: number): Kit { return k.skin(profile.map(([r, y]) => Array.from({ length: seg }, (_, i): V3 => { const a = i / seg * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; }))); }
/** Rope, put down by somebody who was taught to. */
export function coiled(k: Kit, R: number, r: number, n: number, c: number): void { k.push().pitch(-HALF).paint({ c, m: M.rope, vary: .08 }); for (let i = 0; i < n; i++) { k.move(0, 0, i ? r * 1.7 : r); hoop(k, R * (1 - .05 * (i % 2)), r, 12, 4, i); } k.pop(); }
/** Off a truck that did not need it any more. Hangs in the plane it is given. */
export const tire = (k: Kit, r = .3, seg = 9): Kit => hoop(k.paint({ c: 0x2b2a29, m: M.paint, v: 3, vary: .06 }), r, r * .33, seg, 5);
/** Life ring on a hook. */
export const ring = (k: Kit, r = .3): Kit => { hoop(k.paint({ c: 0xd9d3c4, m: M.paint, v: 4 }), r, r * .2, 12, 5); k.paint({ c: 0x46636b, m: M.paint, v: 4 }); for (let i = 0; i < 4; i++) hoop(k, r, r * .215, 2, 5, i * HALF + .6, .36); return k; };
/** Shell, put down by the barrow. A flat shape on the ground with an edge nobody drew. */
export function shells(k: Kit, line: readonly V3[], w: number, seed = 1, paint: Paint = SHELL): void {
  const side = (i: number, s: number): V3 => { const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, e = w / 2 * (.86 + .3 * hash(i, s, seed)); return [line[i][0] - (q[2] - p[2]) / l * s * e, line[i][1], line[i][2] + (q[0] - p[0]) / l * s * e]; };
  k.paint(paint); for (let i = 0; i + 1 < line.length; i++) k.quad(side(i, 1), side(i + 1, 1), side(i + 1, -1), side(i, -1)); dip(k);
}
export interface Afar { w: number; d: number; eave: number; ridge: number; along: 'x' | 'z'; wall: Paint; roof: Paint; trim: Paint; foot?: number; over?: number; sheet?: number; wins?: Partial<Record<'w' | 'e' | 'n' | 's', readonly (readonly [number, number, Life])[]>>; door?: { at: number; paint: Paint } }
const PANE: Record<Life, Paint> = { dark: P.windowDark, dim: P.windowDim, lit: P.window, blue: { c: 0x6f8fa8, m: M.glass, glow: .4 }, boards: tint(P.pier, 0x857a66) };
/** The same house from across the water: four walls, a roof with an edge to it, and windows that know what time it is. */
export function afar(k: Kit, h: Afar): void {
  const x = h.w / 2, z = h.d / 2, f = -(h.foot ?? .26), wins = h.wins ?? {}, face = (s: 'w' | 'e' | 'n' | 's', L: number, at: number, ry: number) => k.at(ry === 0 ? 0 : ry === Math.PI ? 0 : Math.sin(ry) * at, 0, ry === 0 ? at : ry === Math.PI ? -at : 0, ry, k => {
    k.paint(h.wall); card(k, -L / 2, f, L / 2, h.eave); if ((h.along === 'x') === (s === 'w' || s === 'e')) k.tri([-L / 2, h.eave, 0], [L / 2, h.eave, 0], [0, h.ridge, 0]); k.paint(h.trim); card(k, -L / 2, f, -L / 2 + .12, h.eave, .015); card(k, L / 2 - .12, f, L / 2, h.eave, .015);
    for (const [u, v, life] of wins[s] ?? []) { const m = (u - .5) * L; k.paint(h.trim); card(k, m - .58, v - .1, m + .58, v + 1.47, .02); k.paint(PANE[life]); life === 'boards' ? card(k, m - .46, v, m + .46, v + 1.35, .035) : k.pane(m - .46, v, m + .46, v + 1.35, .035, { x: m - .46, y: v, w: .92, h: 1.35 }); k.paint(h.trim); card(k, m - .46, v + .64, m + .46, v + .71, .045); } if (s === 's' && h.door) { const m = (h.door.at - .5) * L; k.paint(h.trim); card(k, m - .58, 0, m + .58, 2.17, .02); k.paint(h.door.paint); card(k, m - .46, 0, m + .46, 2.05, .035); } });
  face('s', h.w, z, 0); face('n', h.w, z, Math.PI); face('e', h.d, x, HALF); face('w', h.d, x, -HALF); gabled(k, h.roof, -x, x, -z, z, h.eave, h.ridge, h.along, { over: h.over ?? .42, rake: .3, barge: h.trim, sheet: h.sheet ?? 2.6 });
}
/** A leg, a post or a pole that nobody will ever stand next to. */
export function stick(k: Kit, x: number, z: number, y0: number, y1: number, r = .1): void { const p = Array.from({ length: 4 }, (_, i): V2 => { const a = i * HALF + .6; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }); for (let i = 0; i < 4; i++) { const [a, b] = [p[(i + 1) % 4], p[i]]; k.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); } }
/** A walk, from where the boards run together. */
export function walkFar(k: Kit, a: V3, b: V3, o: { w?: number; rail?: -1 | 0 | 1 | 2; foot: (x: number, z: number) => number; gone?: readonly number[]; every?: number }): void {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), w = (o.w ?? 1.2) / 2, n = Math.max(1, Math.round(L / (o.every ?? 3.2))), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, at = (i: number, s: number, up = 0): V3 => { const u = L * i / n; return [a[0] + ux * u - uz * s * w, lerp(a[1], b[1], i / n) + up, a[2] + uz * u + ux * s * w]; }, gone = new Set(o.gone ?? []), rail = o.rail ?? 0;
  const runs: [number, number][] = []; for (let i = 0; i < n; i++) if (!gone.has(i)) { const l = runs[runs.length - 1]; if (l && l[1] === i && i - l[0] < 4) l[1] = i + 1; else runs.push([i, i + 1]); }
  for (const [p, q] of runs) { k.paint(SILVER).quad(at(p, 1), at(q, 1), at(q, -1), at(p, -1)); k.paint(tint(SILVER, 0x6f6658)).quad(at(p, 1, -.2), at(q, 1, -.2), at(q, 1), at(p, 1)).quad(at(q, -1, -.2), at(p, -1, -.2), at(p, -1), at(q, -1)); k.paint(UNDER).quad(at(p, -1, -.06), at(q, -1, -.06), at(q, 1, -.06), at(p, 1, -.06)); k.paint(tint(SILVER, 0x9a907e)); for (const s of [-1, 1] as const) if (rail === 2 || rail === s) k.sheet(at(p, s * 1.05, .8), at(q, s * 1.05, .8), at(q, s * 1.05, .92), at(p, s * 1.05, .92)).sheet(at(p, s * 1.05, .4), at(q, s * 1.05, .4), at(q, s * 1.05, .48), at(p, s * 1.05, .48)); }
  k.paint(tint(SILVER, 0x7b7060)); for (let i = 0; i <= n; i++) for (const s of [-1, 1] as const) { const p = at(i, s * 1.05); stick(k, p[0], p[2], o.foot(p[0], p[2]) - .5, p[1] + (rail === 2 || rail === s ? .95 : .05), .075); }
}
export { bar, card, rod, tint, TAU, HALF };
export type { V2, V3 };
/** Whoever paints a house does the walls: not the tin on top of it, and not the gray boards it stands on. */
export function inhabited(k: Kit, told: Kept | null, wall: Paint, build: (k: Kit) => void): void {
  const like = (c: number) => Math.max(...[16, 8, 0].map(s => Math.abs((c >> s & 255) - (wall.c >> s & 255)))) < 11;
  living(k, told, wall.c, k => { const h = k.home; if (h) k.home = { ...h, coat: p => (p.m === M.corrugated && wall.m !== M.corrugated) || (p.v === 2 && p.m === M.wood && (wall.v !== 2 || !like(p.c))) ? p : h.coat(p) }; build(k); });
}
/** A net that somebody let go of: it lies the way it fell, in ridges, with the cork line on top and one end of it across the boards. */
export function heap(k: Kit, R: number, H: number, c: number, seed: number): void {
  const rows = 6, cols = 22, at = (r: number, j: number): V3 => { const a = (j % cols) / cols * TAU, q = r / rows, out = 1 + .2 * Math.sin(a * 2 + seed) + .12 * Math.sin(a * 3 + seed * 2.3) + .05 * Math.sin(a * 7 + seed), ridge = .5 + .5 * Math.sin(a * 5 + q * 9 + seed * 1.7), fold = Math.abs(Math.sin(a * 2.5 - q * 5 + seed)), h = H * Math.pow(Math.max(0, 1 - q ** 1.8), .75) * (.42 + .5 * ridge + .34 * fold) + .07 * H * Math.sin(a * 11 + r * 2.1); return [Math.cos(a) * R * out * q, Math.max(.004, h), Math.sin(a) * R * out * q * .74]; };
  k.paint({ c, m: M.cloth, v: 3, vary: .06 }).net(rows, cols, (r, j) => { const p = at(r, j), a = at(Math.max(0, r - 1), j), b = at(Math.min(rows, r + 1), j), e = at(Math.max(r, 1), j + cols - 1), f = at(Math.max(r, 1), j + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [f[0] - e[0], f[1] - e[1], f[2] - e[2]], n: V3 = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n) || 1; return { p, n: n[1] / l < .05 ? [0, 1, 0] : [n[0] / l, n[1] / l, n[2] / l], u: p[0] * 1.6 + p[1], v: p[2] * 1.6 - p[1], dim: .62 + .38 * Math.min(1, p[1] / H) }; });
  // Not cloth: strands, going both ways over whatever is under them.
  k.paint({ c: mix(c, 0x8a9a84, .42), m: M.cloth, vary: .1 }); for (let i = 0; i < 26; i++) { const way = i % 2 ? 1 : -1, a0 = i / 26 * cols; k.tube(Array.from({ length: 6 }, (_, r): V3 => { const p = at(r + .9 > rows ? rows : r + .9, ((a0 + way * r * 1.5) % cols + cols) % cols); return [p[0], p[1] + .008, p[2]]; }), .0065, 3, false); }
  const line: V3[] = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 8.4 + seed, q = 1.5 + 3.2 * (i / 22), p = at(Math.min(rows, q), a / TAU * cols); line.push([p[0], p[1] + .022, p[2]]); } const l = line[line.length - 1], o = Math.hypot(l[0], l[2]) || 1; line.push([l[0] * (1 + .5 / o), .02, l[2] * (1 + .5 / o)], [l[0] * (1 + 1.0 / o) + .2, .02, l[2] * (1 + 1.0 / o) - .1]);
  k.paint({ c: 0x9a8a63, m: M.cloth, vary: .06 }).tube(line, .013, 4, false); k.paint({ c: 0xc08a45, m: M.paint, v: 2, vary: .12 }); for (let i = 1; i < line.length - 1; i += 2) k.ball(.05, .036, .05, line[i][0], line[i][1] + .012, line[i][2], 6, 4);
}
