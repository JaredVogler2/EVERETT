// Ground laid as one cloth. A place says of every spot how high it lies, how
// much of its cover is gone and what color it is, and the cloth is cut finest
// where something ends. Every kind of ground goes thin over the same gray sand
// (surfaces.ts), so a hem is a strip some decimeters wide and never a line.
import { M, type Kit, type Paint, type V2, type V3 } from '../kit.ts';
import { SKINS, SOIL } from '../surfaces.ts';
import { noise } from './chart.ts';

export interface Spot { y: number; /** 0 is whole, 1 is nothing but the sand under it. */ bare?: number; damp?: number; c?: number; dim?: number; /** The hem need not run straight. */ x?: number; z?: number; /** Something else is here. */ out?: boolean }

export const clamp = (v: number, a = 0, b = 1): number => v < a ? a : v > b ? b : v;
/** 0 below a, 1 above b, and no corner in between. */
export const ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Two shades of one thing. */
export const shade = (a: number, b: number, t: number): number => [16, 8, 0].reduce((c, s) => c | Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * clamp(t)) << s, 0);
/** Slow patches a few meters wide with quicker ones in them, 0 to 1 and seldom at either end. */
export const patchy = (x: number, z: number, size = 4): number => noise(x / size + 31, z / size + 17) * .62 + noise(x / size * 2.7 + 5, z / size * 2.7 + 71) * .38;
/** Lawn, verge and meadow are the same weeds, cut more often or less, so one place says what they look like and two pieces that meet agree. */
export const LAWN: Paint = { c: 0x626a47, m: M.ground, v: 5, vary: 0 }, SANDY: Paint = { c: SOIL, m: M.ground, v: 0, vary: 0 }, STRAW: Paint = { c: 0x7f6a4e, m: M.ground, v: 9, vary: 0 }, JOINT: Paint = { c: 0x5c5140, m: M.ground, v: 0, vary: 0 }, TARMAC: Paint = { c: 0x57534e, m: M.ground, v: 1, vary: 0 };
export const thin = (x: number, z: number): number => .72 * ease(.5, .82, patchy(x, z, 3.4));
export const grassC = (x: number, z: number, bare = 0): number => shade(shade(0x5b6345, 0x6e6d4b, patchy(x + 7, z, 5)), 0x857f5c, .55 * bare);
/** How worn a kind of ground has to be for so much of it to be gone. */
export const wornTo = (id: number, bare: number): number => (SKINS[id].rim ?? 0) + bare / (SKINS[id].wear ?? 1);

/** Where the threads of a cloth run from a to b: close together at each of the `edges`, by the steps in `hem`, and nowhere more than `wide` apart. */
export function threads(a: number, b: number, wide: number, edges: readonly number[] = [a, b], hem: readonly number[] = [0, .14, .42, 1.1]): number[] {
  const all = [a, b]; for (const e of edges) for (const h of hem) for (const v of [e - h, e + h]) if (v > a + .04 && v < b - .04 && !all.some(o => Math.abs(o - v) < (h ? .12 : .001))) all.push(v);
  all.sort((p, q) => p - q); const out = [all[0]]; for (let i = 1; i < all.length; i++) { const l = all[i] - all[i - 1], n = Math.max(1, Math.ceil(l / wide - .05)); for (let j = 1; j <= n; j++) out.push(all[i - 1] + l * j / n); } return out;
}
/** Lay it. `xs` run east and `zs` south, and it is seen from above. */
export function spread(k: Kit, paint: Paint, xs: readonly number[], zs: readonly number[], at: (x: number, z: number) => Spot): void {
  const g = xs.map(x => zs.map(z => at(x, z))), id = k.paint({ vary: 0, ...paint }).wears.id, on = (i: number, j: number) => g[clamp(i, 0, xs.length - 1)][clamp(j, 0, zs.length - 1)], X = (i: number) => xs[clamp(i, 0, xs.length - 1)], Z = (j: number) => zs[clamp(j, 0, zs.length - 1)];
  k.net(xs.length - 1, zs.length - 1, (r, c) => {
    const s = on(r, c), n: V3 = [-(on(r + 1, c).y - on(r - 1, c).y) / (X(r + 1) - X(r - 1)), 1, -(on(r, c + 1).y - on(r, c - 1).y) / (Z(c + 1) - Z(c - 1))];
    return { p: [s.x ?? xs[r], s.y, s.z ?? zs[c]], n, u: xs[r], v: -zs[c], dim: s.dim, worn: s.bare === undefined ? undefined : clamp(wornTo(id, s.bare)), damp: s.damp, c: s.c, out: s.out };
  });
}
/** One slab, flag or stretch of road: four corners, each of them as sandy as `bare` says. */
export function slab(k: Kit, x0: number, z0: number, x1: number, z1: number, y: (x: number, z: number) => number, bare: (x: number, z: number) => number, damp?: number): void {
  const id = k.wears.id; k.net(1, 1, (r, c) => { const x = r ? x1 : x0, z = c ? z1 : z0; return { p: [x, y(x, z), z], n: [0, 1, 0], u: x, v: -z, worn: clamp(wornTo(id, bare(x, z))), damp }; });
}

/** How far a spot is from a line that people walk. */
export const off = (x: number, z: number, line: readonly V2[]): number => { let d = 1e9; for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], u = line[i][0] - a, v = line[i][1] - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1)); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };

/** Something that lies on something else. `rim` is how bare it is where it ends: 1 for its own kind over the common sand, or whatever lies there already if that is more of the same. */
export interface Lie { y: (x: number, z: number) => number; mid?: number; rim?: (x: number, z: number) => number; /** Its color, `t` of the way from the middle to the rim. */ c?: (x: number, z: number, t: number) => number; damp?: number; dim?: number; lift?: number; seed?: number; /** Whole as far as this and then gone at once, as a patch is. */ edge?: number; step?: number }
const one = () => 1;
const lies = (k: Kit, paint: Paint, s: Lie) => { const id = k.paint({ vary: 0, ...paint }).wears.id, { y, rim = one, mid = .08, lift = .012 } = s; return (x: number, z: number, q: number) => { const soft = q >= 1 ? 1 : s.edge ? 0 : clamp(q * q * (.55 + .9 * noise(x * 1.7 + 9, z * 1.7))); return { p: [x, y(x, z) + lift * (q >= 1 ? .5 : 1), z] as V3, n: [0, 1, 0] as V3, u: x, v: -z, worn: clamp(wornTo(id, mid + (rim(x, z) - mid) * soft)), damp: s.damp === undefined ? undefined : s.damp * (1 - soft), c: s.c?.(x, z, soft), dim: s.dim === undefined ? undefined : 1 + (s.dim - 1) * (1 - soft) }; }; };
/** A strip along a line: shell on a path, the ruts of a gate, what the tide left. Thin at both sides and at both ends. */
export function trail(k: Kit, paint: Paint, line: readonly V2[], half: number, s: Lie): void {
  const at: V2[] = [line[0]], step = s.step ?? clamp(half * 2.2, .8, 2.4), put = lies(k, paint, s), seed = s.seed ?? 1; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 1; j <= n; j++) at.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
  const last = at.length - 1; k.net(last, 4, (r, c) => { const [a, b] = [at[Math.max(0, r - 1)], at[Math.min(last, r + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = c / 2 - 1, w = half * q * (.74 + .52 * noise(r * .8 + seed * 7, q > 0 ? 3 : 9)); return put(at[r][0] - (b[1] - a[1]) / l * w, at[r][1] + (b[0] - a[0]) / l * w, r === 0 || r === last ? 1 : Math.abs(q)); });
}
/** A round one: straw under a pine, sand on a corner, oil under a truck. */
export function heap(k: Kit, paint: Paint, x: number, z: number, rx: number, rz: number, s: Lie): void {
  const n = 9, put = lies(k, paint, s), seed = s.seed ?? 1; k.net(n, 2, (r, c) => { const a = r % n / n * Math.PI * 2, q = c === 1 ? s.edge ?? .5 : c / 2, w = q * (.72 + .56 * noise(r % n * .9 + seed * 5, seed)); return put(x + Math.cos(a) * rx * w, z - Math.sin(a) * rz * w, q); });
}
