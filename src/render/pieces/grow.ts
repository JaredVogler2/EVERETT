// Everything that grows. A tree here is grown and not modeled: the crown is
// given its shape in bunches of leaves, the wood finds the shortest way to every
// bunch, and each branch is as thick as what hangs from it. Leaves are cards
// (Kit.spray) with drawings on them, and every card is told how much of the sky
// the others leave it.
import { KINDS } from '../land/kinds.ts';
import { Kit, M, type Mesh, type Paint, type V3 } from '../kit.ts';
import { P } from './palette.ts';

const TAU = Math.PI * 2, { hypot, cos, sin, sqrt, max, min, PI } = Math;
export type Dice = () => number;
/** A tree's own dice, so that the tree across the river is the same tree. */
export const dice = (seed: number): Dice => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const unit = (x: number, y: number, z: number): V3 => { const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ease = (a: number, b: number, x: number) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Which drawing goes on a card. */
export const LEAF = { oak: 4, needle: 5, fan: 6, moss: 7, cord: 8, weed: 9, shrub: 10, fern: 11, paddle: 12, bloom: 13, bough: 14, plume: 15 } as const;
const leaf = (v: number, c: number, wind: number, vary = .16): Paint => ({ c, m: M.leaf, v, wind, vary });
export const GREEN = {
  oak: leaf(LEAF.oak, 0x415030, .30, .06), pine: leaf(LEAF.needle, 0x40502f, .34, .10), fan: leaf(LEAF.fan, 0x576841, .42), dead: leaf(LEAF.fan, 0x8c7753, .5), moss: leaf(LEAF.moss, 0x7c8274, .95, .1),
  banana: leaf(LEAF.paddle, 0x50693a, .45, .1), bloom: leaf(LEAF.bloom, 0xd07a98, .25, .06),
  cord: leaf(LEAF.cord, 0xa89a56, .5, .1), weed: leaf(LEAF.weed, 0x5f7048, .5), shrub: leaf(LEAF.shrub, 0x4b6039, .22), fern: leaf(LEAF.fern, 0x43582f, .25),
};
const BARK: Paint = { c: 0x6e6961, m: M.leaf, v: 1, vary: .05 }, PALM: Paint = { c: 0x9c9184, m: M.leaf, v: 2, vary: .05 }, PINE: Paint = { c: 0x7e6c5f, m: M.leaf, v: 3, vary: .05 };

/** While somebody is taking a tree down as a list (land/nursery.ts), its limbs go here and not into the kit: two ends, two girths, two shades, which bark, what color. */
export const taken: { limbs: number[] | null } = { limbs: null };
/** A limb: bark run round a line that bends, with nothing to show where it was sewn. `flute` lets the thick end be anything but round. */
export function limb(k: Kit, path: readonly V3[], girth: readonly number[], sides: number, opt: { tile?: number; flute?: (a: number, i: number) => number; dim?: (i: number) => number; from?: number } = {}): void {
  const n = path.length; if (n < 2) return;
  if (taken.limbs) { const { c, id, big: g } = k.wears; for (let i = 0; i + 1 < n; i++) taken.limbs.push(...k.apply(path[i]), ...k.apply(path[i + 1]), girth[i] * g, girth[i + 1] * g, opt.dim?.(i) ?? 1, opt.dim?.(i + 1) ?? 1, id, c); return; }
  const tile = opt.tile ?? 1, dirs = path.map((_, i): V3 => { const a = path[max(0, i - 1)], b = path[min(n - 1, i + 1)]; return unit(b[0] - a[0], b[1] - a[1], b[2] - a[2]); });
  // Carry one side along the whole way so that it never twists.
  let side = unit(...cross(dirs[0], Math.abs(dirs[0][1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const S: V3[] = [], U: V3[] = []; for (let i = 0; i < n; i++) { const d = dirs[i], q = side[0] * d[0] + side[1] * d[1] + side[2] * d[2]; side = unit(side[0] - d[0] * q, side[1] - d[1] * q, side[2] - d[2] * q); S.push(side); U.push(cross(d, side)); }
  const along = [opt.from ?? 0]; for (let i = 1; i < n; i++) along.push(along[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2])); const turns = max(1, Math.round(TAU * girth[0] / tile * 1.4));
  k.net(n - 1, sides, (i, j) => {
    const a = -j / sides * TAU, c = cos(a), s = sin(a), r = girth[i] * (opt.flute ? opt.flute(a, i) : 1), p = path[i], u = S[i], w = U[i], slope = i > 0 && i < n - 1 ? (girth[i - 1] - girth[i + 1]) / max(along[i + 1] - along[i - 1], 1e-4) : 0, d = dirs[i], o: V3 = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s];
    return { p: [p[0] + o[0] * r, p[1] + o[1] * r, p[2] + o[2] * r], n: unit(o[0] + d[0] * slope, o[1] + d[1] * slope, o[2] + d[2] * slope), u: j / sides * turns * tile, v: along[i], dim: opt.dim?.(i) ?? 1 };
  });
}

// ---- how a tree finds its shape
interface Wood { x: number[]; y: number[]; z: number[]; up: number[]; r: number[]; kids: number[][]; tips: number }
/** Wood from the trunk to every bunch of leaves. Each branch leaves what is there already wherever that is the shortest way, for itself and for the sap, and nothing grows back the way it came. (Cuntz and others, 2010.) */
function branch(roll: Dice, start: readonly { p: V3; up: number }[], ends: readonly V3[], o: { step: number; from: number; way?: number; rise?: number; gnarl?: number }): Wood {
  const x: number[] = [], y: number[] = [], z: number[] = [], up: number[] = [], way: number[] = [], put = (p: V3, u: number) => { x.push(p[0]); y.push(p[1]); z.push(p[2]); up.push(u); way.push(u < 0 ? 0 : way[u] + hypot(p[0] - x[u], p[1] - y[u], p[2] - z[u])); };
  for (const s of start) put(s.p, s.up); const near = (p: V3) => hypot(p[0] - x[o.from], p[1] - y[o.from], p[2] - z[o.from]), far = o.way ?? .35, gnarl = o.gnarl ?? .12;
  for (const e of [...ends].sort((a, b) => near(a) - near(b))) {
    let j = o.from, best = 1e9; for (let q = o.from; q < x.length; q++) { const a = e[0] - x[q], b = e[1] - y[q], c = e[2] - z[q], l = hypot(a, b, c) || 1e-6, u = up[q], m = u < 0 ? 1 : hypot(x[q] - x[u], y[q] - y[u], z[q] - z[u]) || 1, back = u < 0 ? 0 : max(0, .25 - (a * (x[q] - x[u]) + b * (y[q] - y[u]) + c * (z[q] - z[u])) / (l * m)), cost = l * (1 + 1.3 * back) + far * way[q]; if (cost < best) { best = cost; j = q; } }
    const p: V3 = [x[j], y[j], z[j]], u = up[j], was = u < 0 ? [0, 1, 0] as V3 : unit(p[0] - x[u], p[1] - y[u], p[2] - z[u]), l = hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]), n = max(1, Math.round(l / o.step)), m = [0, 1, 2].map(i => (p[i] + e[i]) / 2 + was[i] * l * .22 + (i === 1 ? (o.rise ?? 0) * l : 0) + (roll() - .5) * gnarl * 2 * l) as unknown as V3;
    for (let i = 1; i <= n; i++) { const t = i / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t, g = i < n ? gnarl * o.step * .8 : 0; put([p[0] * a + m[0] * b + e[0] * c + (roll() - .5) * g, p[1] * a + m[1] * b + e[1] * c + (roll() - .5) * g, p[2] * a + m[2] * b + e[2] * c + (roll() - .5) * g], j); j = x.length - 1; }
  }
  const kids: number[][] = x.map(() => []); for (let i = 0; i < x.length; i++) if (up[i] >= 0) kids[up[i]].push(i);
  return { x, y, z, up, r: [], kids, tips: 0 };
}
/** Every branch as thick as what it carries. */
function thicken(w: Wood, root: number, tip: number): void {
  const n = w.x.length, load = new Float64Array(n); w.tips = 0; for (let i = n - 1; i >= 0; i--) { if (!w.kids[i].length) { load[i] = 1; w.tips++; } if (w.up[i] >= 0) load[w.up[i]] += load[i]; }
  const e = Math.log(root / tip) / Math.log(max(2, load[0])); w.r = Array.from(load, l => tip * l ** e);
}
/** Take the last of the corners out. Wood bends; it doesn't fold. */
function settle(w: Wood, times: number, keep: number): void {
  for (let t = 0; t < times; t++) { const a = [w.x, w.y, w.z].map(v => v.slice()); for (let i = keep; i < w.x.length; i++) { const u = w.up[i], k = w.kids[i]; if (u < 0 || !k.length) continue; let q = k[0]; for (const c of k) if (w.r[c] > w.r[q]) q = c; [w.x, w.y, w.z].forEach((v, d) => { v[i] = a[d][i] * .5 + (a[d][u] + a[d][q]) * .25; }); } }
}
/** The branches one after another, thickest first, each from where it leaves the last. */
function runs(w: Wood): number[][] {
  const out: number[][] = [], todo = [0]; while (todo.length) { let i = todo.pop()!; const run = w.up[i] >= 0 ? [w.up[i], i] : [i]; while (w.kids[i].length) { const k = w.kids[i]; let best = k[0]; for (const q of k) if (w.r[q] > w.r[best]) best = q; for (const q of k) if (q !== best) todo.push(q); run.push(best); i = best; } out.push(run); }
  return out;
}
/** Bark on all of it that is thicker than a finger. What is thinner is in the drawings. */
function bark(k: Kit, w: Wood, paint: Paint, opt: { least?: number; tile: number; /** What it stands on: the way up to where the first branch takes over. */ foot?: { path: V3[]; girth: number[]; sides: number }; flute?: (a: number, r: number, y: number) => number; fine?: number; dim?: (p: V3) => number }): void {
  const least = opt.least ?? .018, fine = opt.fine ?? 1; k.paint(paint);
  for (const run of runs(w)) {
    const path: V3[] = [], girth: number[] = [], foot = w.up[run[0]] < 0 ? opt.foot : undefined; let last = 0, was = 0; const big = w.r[run[min(1, run.length - 1)]]; if (big < least) continue;
    if (foot) { path.push(...foot.path); girth.push(...foot.girth); }
    // A limb doesn't start at the fork. It comes up through the wood it leaves.
    else { const f = run[0], g = w.up[f], r = w.r[f]; if (g >= 0) { const d = unit(w.x[f] - w.x[g], w.y[f] - w.y[g], w.z[f] - w.z[g]); path.push([w.x[f] - d[0] * r * 1.3, w.y[f] - d[1] * r * 1.3, w.z[f] - d[2] * r * 1.3]); girth.push(min(r * .62, big * 1.1)); } }
    for (let i = 0; i < run.length; i++) {
      const q = run[i], r = was = i ? max(w.r[q], was * (.91 - .02 * was)) : min(w.r[q] * .82, big * 1.3), p: V3 = [w.x[q], w.y[q], w.z[q]]; if (i && w.r[q] < least && path.length > 1) break;
      // Straight pieces need no corners.
      if (foot && p[1] < foot.path[foot.path.length - 1][1] + .25 && i < 8) { was = foot.girth[foot.girth.length - 1]; continue; }
      if (i > 0 && i < run.length - 1 && path.length) { const a = path[path.length - 1], s = run[i + 1], u = unit(p[0] - a[0], p[1] - a[1], p[2] - a[2]), v = unit(w.x[s] - p[0], w.y[s] - p[1], w.z[s] - p[2]), gone = hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); last = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; if (gone < max(.30, r * 1.1) && last > .8 || last > (r > .06 ? .9965 : .98) && gone < 1.6) continue; }
      path.push(p); girth.push(r);
    }
    const sides = foot ? foot.sides : max(3, Math.round((big > .3 ? 13 : big > .15 ? 9 : big > .07 ? 7 : big > .035 ? 5 : 3) * fine)); limb(k, path, girth, sides, { tile: opt.tile, dim: opt.dim ? i => opt.dim!(path[i]) : undefined, flute: opt.flute && big > .16 ? (a, i) => 1 + opt.flute!(a, girth[i], path[i][1]) : undefined });
  }
}

// ---- how a tree wears its leaves
interface Card { at: V3; d: V3; s: V3; l: number; w: number; paint: Paint; out: V3; dim: number; tip: number; droop: number; flip: boolean }
/** A bunch of leaves at the end of a branch: where it is, how big, how flat, which way out of the tree is from there. */
interface Bunch { c: V3; r: number; flat: number; out: V3; paint: Paint }
/** The same green, a little lighter or darker, and yellower where it is lighter. */
const toned = (p: Paint, k: number): Paint => ({ ...p, c: (min(255, ((p.c >> 16) & 255) * (k > 1 ? k ** 1.35 : k)) << 16) | (min(255, ((p.c >> 8) & 255) * k) << 8) | min(255, (p.c & 255) * (k > 1 ? 1 : k)) });
/** Sprays out of the middle of every bunch, more of them up than down, `size` long. */
function wear(roll: Dice, cards: Card[], all: readonly Bunch[], size: number, many: (b: Bunch) => number, o: { under?: number; up?: number; loose?: number; clear?: (p: V3) => boolean } = {}): void {
  const { under = .55, up = .12, loose = 1.3 } = o, stray = () => (roll() - .5) * loose; for (const b of all) for (let i = 0, n = many(b), turn = roll() * TAU; i < n; i++) {
    const u = 1 - (1 + under) * (i + .5) / n, q = sqrt(max(0, 1 - u * u)), a = turn + i * 2.39996 + (roll() - .5) * .7, v = unit(cos(a) * q + b.out[0] * .5, u + up + b.out[1] * .25, sin(a) * q + b.out[2] * .5), g = b.r * (.50 + .72 * roll()), e: V3 = [b.c[0] + v[0] * g, b.c[1] + v[1] * g * b.flat, b.c[2] + v[2] * g], d = unit(v[0] + stray(), v[1] + stray(), v[2] + stray()), l = size * (.74 + .52 * roll()), s = unit(...cross(d, unit(v[0] * .6 + roll() - .5, v[1] * .6 + roll() - .5, v[2] * .6 + roll() - .5)));
    if (!o.clear || o.clear(e)) cards.push({ at: [e[0] - d[0] * l * .86, e[1] - d[1] * l * .86, e[2] - d[2] * l * .86], d, s, l, w: l * (.92 + .2 * roll()), paint: b.paint, out: v, dim: 1, tip: 1, droop: .04 + .12 * roll(), flip: roll() < .5 });
  }
}
const SKY: readonly V3[] = Array.from({ length: 26 }, (_, i): V3 => { const y = 1 - 1.38 * (i + .5) / 26, q = sqrt(1 - y * y), a = i * 2.39996; return [cos(a) * q, y, sin(a) * q]; });
type Light = (p: V3) => { open: number; way: V3 };
/** What can be seen of the sky from anywhere among these leaves, past all of them, and which way most of it is. The leaves are put in boxes and the boxes are looked through. That is where a crown gets its dark inside and its bright edge, with nothing there to cast a shadow on it. `thick` is how much a leaf hides. */
function among(cards: readonly Card[], thick = 1): Light {
  const at = (c: Card, t: number): V3 => [c.at[0] + c.d[0] * c.l * t, c.at[1] + c.d[1] * c.l * t, c.at[2] + c.d[2] * c.l * t], lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (const c of cards) for (const t of [.1, .95]) at(c, t).forEach((v, i) => { lo[i] = min(lo[i], v - .5); hi[i] = max(hi[i], v + .5); });
  const cell = max(.34, max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 30), [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 2), full = new Float32Array(nx * ny * nz);
  for (const c of cards) for (const t of [.35, .6, .85]) { const p = at(c, t), q = p.map((v, i) => (v - lo[i]) / cell), f = q.map(Math.floor), much = c.l * c.w * .16 * thick / cell ** 2; for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, d = i >> 2; full[f[0] + a + nx * (f[1] + b + ny * (f[2] + d))] += much * Math.abs(1 - a - q[0] + f[0]) * Math.abs(1 - b - q[1] + f[1]) * Math.abs(1 - d - q[2] + f[2]); } }
  return p => {
    let open = 0, all = 0; const way: V3 = [0, 0, 0]; for (const d of SKY) { let sum = 0; for (let s = .9; s < 40 && sum < 5; s++) { const i = Math.round((p[0] - lo[0]) / cell + d[0] * s), j = Math.round((p[1] - lo[1]) / cell + d[1] * s), l = Math.round((p[2] - lo[2]) / cell + d[2] * s); if (i < 0 || j < 0 || l < 0 || i >= nx || j >= ny || l >= nz) break; sum += full[i + nx * (j + ny * l)]; } const w = d[1] < 0 ? .35 : 1, t = Math.exp(-sum) * w; open += t; all += w; for (let i = 0; i < 3; i++) way[i] += d[i] * t; }
    return { open: open / all, way: unit(...way) };
  };
}
/** Hang them all, each with the light it gets. */
function hang(k: Kit, cards: readonly Card[], light: Light, o: { rows?: number; turn?: number } = {}): void {
  const tone = (v: number) => min(1, .12 + 1.14 * v), t = o.turn ?? .68; for (const c of cards) { const a = light([c.at[0] + c.d[0] * c.l * .3, c.at[1] + c.d[1] * c.l * .3, c.at[2] + c.d[2] * c.l * .3]), b = light([c.at[0] + c.d[0] * c.l * .85, c.at[1] + c.d[1] * c.l * .85, c.at[2] + c.d[2] * c.l * .85]); k.paint(c.paint).spray(c.at, c.d, c.s, c.l, c.w, { out: unit(b.way[0] * t + c.out[0] * (1 - t), b.way[1] * t + c.out[1] * (1 - t), b.way[2] * t + c.out[2] * (1 - t)), dim: tone(a.open), tip: tone(b.open), droop: c.droop, flip: c.flip, rows: o.rows ?? 1 }); }
}
/** How dark the bark is there. */
const shaded = (light: Light) => (p: V3): number => .26 + .66 * min(1, light(p).open * 1.5);

export interface Oak { /** How far the crown reaches, and how high. */ r: number; h: number; /** Trunk. */ girth?: number; fork?: number; seed: number; moss?: number; /** Nothing grows where this says no. */ clear?: (p: V3) => boolean; lean?: readonly [number, number]; /** Crown pushed to one side by the wind or a wall. */ off?: readonly [number, number]; /** 1 near the eye. Half as much leaf and wood at .5, in bigger cards. */ fine?: number; paint?: Paint; low?: number; /** How it stands. A live oak goes out before it goes up. A water oak is an egg on a stick, and a sweetgum comes to a point. */ habit?: 'wide' | 'egg' | 'spire'; leaf?: number }
/** A place on a limb, in the tree's own meters: what a rope or a lantern can be hung from. */
export interface Bough { at: V3; r: number; along: V3 }
/** Live oak. Wider than it is high, on limbs that go out before they go up, with moss on whatever keeps still. And its cousins, that go up. */
export function liveOak(k: Kit, x: number, y: number, z: number, o: Oak): Bough[] {
  const roll = dice(o.seed), { r, h } = o, habit = o.habit ?? 'wide', wide = habit === 'wide', R = o.girth ?? (wide ? r * .085 : h * .017 + .05), fork = o.fork ?? h * .2, fine = o.fine ?? 1, near = fine > .7, off = o.off ?? [0, 0], lean = o.lean ?? [(roll() - .5) * .5, (roll() - .5) * .5], clear = o.clear ?? (() => true), low = o.low ?? .30, mid: V3 = [off[0], h * low, off[1]], tall = h * (1 - low), turn = roll() * TAU, wave = [0, 1, 2, 3].map(() => roll() * TAU), green: Paint = { ...GREEN.oak, v: LEAF.bough, ...(o.leaf ? { c: o.leaf } : {}) };
  k.push().move(x, y, z);
  // The crown is a roof of leaves in bunches. It is higher in some places than in others, and here and there it has never closed.
  const all: Bunch[] = [], size = (.68 + .11 * r) * fine ** -.2, n = max(16, min(96, Math.round(TAU * r * (r + tall) * .60 / (PI * size * size)))); for (let i = 0; i < n; i++) {
    const inner = i % 6 === 5, u = -.17 + 1.16 * (i + .5) / n, v = (u + .17) / 1.16, a = turn + i * 2.39996 + (roll() - .5) * .5, b = size * (.70 + .66 * roll()), lobe = 1 + .13 * sin(3 * a + wave[0] + 2 * u) + .09 * sin(5 * a + wave[1] - 3 * u), f = (inner ? .40 + .30 * roll() : (1 - b / r * .72) * lobe) + (roll() - .5) * .07; if (!inner && u < .8 && sin(2 * a + wave[2] + 3 * u) * sin(3 * a + wave[3] - 2 * u) > .5 && roll() < .8) continue;
    const q = (wide ? sqrt(1 - max(0, u) ** 2 * .97) : habit === 'egg' ? sin(PI * (.17 + .76 * v)) ** .8 : (1.03 - v) ** .72 * min(1, .5 + v * 5)) * r * f, c: V3 = [mid[0] + cos(a) * q, wide ? mid[1] + (u < 0 ? u * r * .5 : u * (tall - b * .6) * (.55 + .45 * lobe) * (inner ? .8 : 1)) : mid[1] + v * (tall - b * .6), mid[2] + sin(a) * q]; if (clear(c)) all.push({ c, r: b, flat: wide ? .62 : .74, out: unit(cos(a) * q / r, u * .9 + .1, sin(a) * q / r), paint: toned(green, .86 + .30 * roll()) });
  }
  // The trunk, and a few heavy limbs that made up their minds early.
  const start: { p: V3; up: number }[] = [], collar: number[] = [], trunk = 5; for (let i = 0; i <= trunk; i++) { const t = i / trunk; start.push({ p: [lean[0] * t * t + .05 * sin(t * 5 + turn), fork * t - .12, lean[1] * t * t + .05 * cos(t * 4 + turn)], up: i - 1 }); }
  const top = start[trunk].p; if (wide) for (let i = 0, arms = 5 + (r > 6 ? 1 : 0); i < arms; i++) {
    const a = turn + i / arms * TAU + (roll() - .5) * .55, high = i % 2 === 1, l = r * (high ? .42 : .68) * (.85 + .3 * roll()), rise = high ? .75 + .55 * roll() : .10 + .20 * roll(), steps = max(5, Math.round(l / .42)); let up = trunk - (i % 3), b = a, p = start[up].p;
    for (let j = 1; j <= steps; j++) { const t = j / steps; b += (roll() - .5) * .42; p = [p[0] + cos(b) * l / steps, min(h * .8, top[1] + l * rise * (t * t * 1.15 + .10 * sin(t * 6 + i)) - .10 * sin(t * PI) * l * .5), p[2] + sin(b) * l / steps]; if (!clear([p[0] * 1.06, p[1], p[2] * 1.06])) break; start.push({ p, up }); up = start.length - 1; collar[up] = 1 + .55 * max(0, 1 - (j - 1) / 3) ** 2; }
  } else for (let i = 1, steps = 6; i <= steps; i++) { const t = i / steps, p: V3 = [top[0] + off[0] * t + .07 * r * sin(t * 4 + turn), fork + (h * .84 - fork) * t, top[2] + off[1] * t + .07 * r * cos(t * 5 + turn)]; if (clear(p)) start.push({ p, up: start.length - 1 }); }
  const w = branch(roll, start, all.map(b => b.c), { step: near ? .5 : .8, from: 3, way: wide ? .30 : .12, rise: wide ? .05 : -.10, gnarl: wide ? .14 : .08 }); thicken(w, R, max(.018, R * .045)); settle(w, 2, 1);
  // The first limbs are as old as the trunk, whatever they carry.
  if (wide) for (let i = trunk + 1; i < start.length; i++) { const l = hypot(w.x[i] - top[0], w.y[i] - top[1], w.z[i] - top[2]) / r; w.r[i] = max(w.r[i], R * .46 * (1 - .95 * l)) * collar[i]; }
  const cards: Card[] = [], leaf = (near ? .80 : .82) * fine ** -.42 * (wide ? 1 : .92); wear(roll, cards, all, leaf, b => max(4, Math.round((near ? 19 : 11) * (b.r / size) ** 1.6 * (near ? fine : (fine / .5) ** .2) * (wide ? 1 : 1.15))), { clear }); const light = among(cards, 1.5), dim = shaded(light);
  const five = 5, twist = roll() * TAU, flare = (a: number, r_: number, y_: number) => y_ < fork ? (.17 * cos(a * five + twist) + .06 * cos(a * 11 + 2)) * max(.22, 1.25 - y_ / fork * 1.5) : r_ > .2 ? .06 * cos(a * 3 + twist) : 0;
  // Where it meets the ground it holds on.
  const foot: V3[] = [], thick: number[] = []; for (const [t, q] of near ? [[-.25, 2.0], [.0, 1.62], [.16, 1.32], [.45, 1.12], [.9, 1.02], [1.5, .97]] : [[-.3, 1.52], [.1, 1.36], [.4, 1.18], [.9, 1.04], [1.5, .97]]) { if (t > fork * .72) break; foot.push([lean[0] * (t / fork) ** 2, t, lean[1] * (t / fork) ** 2]); thick.push(R * q); }
  k.ground(0, 1.2, .55).paint(o.paint ?? BARK);
  if (near && wide) for (let i = 0; i < five; i++) { const a = -(i / five * TAU) + twist / five + .1, l = R * (1.1 + .9 * roll()); limb(k, [0, .22, .48, .76, 1].map((t): V3 => [cos(a + t * .45) * (R * 1.1 + t * l), R * (.42 * (1 - t) ** 1.6 - .16 - t * .10), sin(a + t * .45) * (R * 1.1 + t * l)]), [R * .46, R * .40, R * .33, R * .24, R * .14], 9, { tile: 1.1 }); }
  bark(k, w, o.paint ?? BARK, { tile: 1.1, flute: flare, foot: { path: foot, girth: thick, sides: near ? 18 : 9 }, fine: .55 + .45 * fine, least: near ? .015 : fine > .4 ? .03 : .06, dim }); k.noGround(); hang(k, cards, light);
  // Moss likes the shady side of whatever doesn't move, and gives a tree away as old. A few threads together, none as long as the next.
  if (o.moss) { k.paint(GREEN.moss); const beards = (p: V3, spread: number, much: number) => {
    const patchy = .35 + 1.3 * ease(-.35, .5, sin(p[0] * .9 + turn) * cos(p[2] * .8)); if (roll() > much * o.moss! * patchy) return; const many = near ? 2 + Math.floor(roll() * 3) : 1 + Math.floor(roll() * 2), lit = light(p);
    for (let j = 0; j < many; j++) { const at: V3 = [p[0] + (roll() - .5) * spread, p[1] + (roll() - .5) * .1, p[2] + (roll() - .5) * spread], l = min((.45 + 1.7 * roll() ** 2) * (.75 + .5 * o.moss!), at[1] - 1.9), a = roll() * TAU; if (l < .3 || !clear(at)) continue; const u = Math.floor(roll() * 3) / 3; k.spray([at[0], at[1] - l, at[2]], [0, 1, 0], [cos(a), 0, sin(a)], l, max(.22, min(.6, l * .34 * (.8 + .5 * roll()))), { u: [u, u + 1 / 3], out: unit(lit.way[0] + cos(a) * .3, lit.way[1] * .6 + .3, lit.way[2] + sin(a) * .3), dim: .40 + .55 * lit.open, tip: .30 + .5 * lit.open, root: 1, free: .4 + .5 * l, rows: near ? 3 : 1, flip: roll() < .5 }); }
  }; for (const b of all) beards([b.c[0], b.c[1] - b.r * b.flat * .45, b.c[2]], b.r * 1.3, .62); for (let i = trunk + 2; i < w.x.length; i++) if (w.r[i] < .2 && w.y[i] > h * .22) beards([w.x[i], w.y[i] - w.r[i] * .3, w.z[i]], .3, .20); }
  // Resurrection fern, along the tops of the big ones.
  if (near && (o.moss ?? 0) > .2) { k.paint(GREEN.fern); for (let i = trunk + 1; i < w.x.length; i++) { const q = w.r[i]; if (q < .09 || roll() > .85) continue; const u = w.up[i], d = unit(w.x[i] - w.x[u], w.y[i] - w.y[u], w.z[i] - w.z[u]); if (Math.abs(d[1]) > .6) continue; for (let j = 0; j < 3; j++) { const t = roll(), a = (roll() - .5) * 1.5, s = unit(-d[2], 0, d[0]), e = unit(s[0] * a + d[0] * (roll() - .5), .9, s[2] * a + d[2] * (roll() - .5)), l = .20 + .16 * roll(), p: V3 = [w.x[i] - d[0] * t * .42 + s[0] * a * q * .5, w.y[i] - d[1] * t * .42 + q * .86, w.z[i] - d[2] * t * .42 + s[2] * a * q * .5]; k.spray(p, e, unit(...cross(e, [cos(j * 2.1), .1, sin(j * 2.1)])), l, l * 1.1, { out: [0, 1, 0], dim: .7, droop: .3, rows: 1, still: true }); } } }
  k.pop(); const boughs: Bough[] = []; for (let i = trunk + 2; i < w.x.length; i++) if (w.r[i] > .05) { const u = w.up[i]; boughs.push({ at: [w.x[i], w.y[i], w.z[i]], r: w.r[i], along: unit(w.x[i] - w.x[u], w.y[i] - w.y[u], w.z[i] - w.z[u]) }); }
  return boughs;
}

// ---- palms
/** One leaf that isn't flat. `fold` is how far its halves come up, `fall` how far it lets its edges down, `hub` how far up the picture its fingers start. */
function frond(k: Kit, at: V3, dir: V3, side: V3, L: number, W: number, o: { fold?: number; fall?: number; hub?: number; rows?: number; cols?: number; dim?: number; tip?: number } = {}): void {
  const { fold = .3, fall = .4, hub = 0, rows = 3, cols = 4 } = o, up = cross(side, dir);
  if (taken.limbs) { const c = 1 / hypot(1, fold), a = fold * c, foot: V3 = [at[0] - dir[0] * hub * L, at[1] - dir[1] * hub * L, at[2] - dir[2] * hub * L]; for (const e of [-1, 1]) { const s: V3 = [side[0] * c + up[0] * a * e, side[1] * c + up[1] * a * e, side[2] * c + up[2] * a * e]; k.spray([foot[0] + s[0] * W * .25 * e, foot[1] + s[1] * W * .25 * e, foot[2] + s[2] * W * .25 * e], dir, s, L, W * .5, { out: unit(...up), dim: o.dim ?? 1, tip: o.tip ?? o.dim ?? 1, droop: fall * .42, rows: 2, u: e < 0 ? [0, .5] : [.5, 1], still: true }); } return; }
  const p = (s: number, t: number): V3 => {
    const x = s * W / 2, y = (t - hub) * L, q = hypot(x, y) / (L * (1 - hub)), lift = Math.abs(x) * fold, sag = fall * q * q * L * .4; return [at[0] + side[0] * x + dir[0] * y + up[0] * lift, at[1] + side[1] * x + dir[1] * y + up[1] * lift - sag, at[2] + side[2] * x + dir[2] * y + up[2] * lift];
  };
  k.net(rows, cols, (r, c) => { const s = c / cols * 2 - 1, t = r / rows, a = p(s + .06, t), b = p(s - .06, t), d = p(s, t + .06), e = p(s, t - .06); return { p: p(s, t), n: unit(...cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [d[0] - e[0], d[1] - e[1], d[2] - e[2]])), u: c / cols, v: t, dim: (o.dim ?? 1) + ((o.tip ?? o.dim ?? 1) - (o.dim ?? 1)) * t }; });
}
/** A stalk, round enough. -> where it ends, and which way it was going. */
function stalk(k: Kit, a: V3, dir: V3, l: number, fall: number, r: number, steps = 3): { at: V3; dir: V3 } {
  const p = (t: number): V3 => [a[0] + dir[0] * l * t, a[1] + dir[1] * l * t - fall * l * t * t, a[2] + dir[2] * l * t], path = Array.from({ length: steps + 1 }, (_, i) => p(i / steps)); limb(k, path, path.map((_, i) => r * (1 - .45 * i / steps)), 3, { tile: .3 }); return { at: p(1), dir: unit(dir[0], dir[1] - 2 * fall, dir[2]) };
}
export interface Palm { h: number; seed: number; lean?: readonly [number, number]; fronds?: number; dead?: number; fine?: number; girth?: number; boots?: number }
/** Cabbage palmetto, the one on the state's flag. A round head of fans, a skirt of dead ones, and the stubs of the leaves it has let go. */
export function sabal(k: Kit, x: number, y: number, z: number, o: Palm): void {
  const roll = dice(o.seed), { h } = o, R = o.girth ?? .17, [lx, lz] = o.lean ?? [(roll() - .5) * .8, (roll() - .5) * .8], fine = o.fine ?? 1, n = Math.round((o.fronds ?? 26) * 1.25), at = (t: number): V3 => [lx * max(0, t) ** 1.8, h * t, lz * max(0, t) ** 1.6], N = fine > .7 ? 9 : 5; k.push().move(x, y, z);
  const path = Array.from({ length: N + 1 }, (_, i) => at(i / N)); path[0] = [0, -.2, 0]; k.ground(0, .7, .55).paint(PALM); limb(k, path, path.map((_, i) => R * (1 + .55 * (1 - i / N) ** 7 + .10 * sin(i * 2.3 + o.seed) * .5 + (i === N ? .28 : 0))), fine > .7 ? 11 : 6, { tile: 1 }); k.noGround(); const top = at(1);
  if (fine > .7) { const many = Math.round((o.boots ?? .5) * h * 9); for (let i = 0; i < many; i++) { const a = i * 2.39996, t = 1 - (i + .5) * .062 / h, c = at(t), l = .20 + .13 * roll(), b: V3 = [c[0] + cos(a) * R * .8, c[1], c[2] + sin(a) * R * .8]; k.paint({ ...PALM, c: roll() < .5 ? 0x8a7a66 : 0xa39478 }); limb(k, [b, [b[0] + cos(a) * l * .45, b[1] + l * .55, b[2] + sin(a) * l * .45], [b[0] + cos(a) * l * .8, b[1] + l * 1.15, b[2] + sin(a) * l * .8]], [.055, .042, .016], 4, { tile: .5, dim: j => .6 + .2 * j }); } }
  const all = n + (o.dead ?? 9), big = (R / .17) ** .7; for (let i = 0; i < all; i++) {
    const old = i >= n, f = i / n, a = i * 2.39996 + roll() * .4, e = old ? -1.02 - roll() * .42 : 1.46 - 2.10 * f ** .92 + (roll() - .5) * .30, dir: V3 = [cos(a) * cos(e), sin(e), sin(a) * cos(e)], l = (old ? .65 + .35 * roll() : 1.05 + .55 * roll()) * big, from: V3 = [top[0] + cos(a) * R * .5, top[1] + (old ? -.25 - roll() * .55 : .05 + .22 * (1 - f)), top[2] + sin(a) * R * .5];
    k.paint(old ? { c: 0x8b7450, m: M.leaf, v: 0, vary: .1 } : { c: 0x77884c, m: M.leaf, v: 0, vary: .06, wind: .10 }); const s = stalk(k, from, dir, l, old ? .1 : .14 + .12 * roll(), .021, fine > .7 ? 3 : 1), side0 = unit(-sin(a), 0, cos(a)), tw = (roll() - .5) * 1.1, up = cross(side0, s.dir), side: V3 = unit(side0[0] * cos(tw) + up[0] * sin(tw), side0[1] * cos(tw) + up[1] * sin(tw), side0[2] * cos(tw) + up[2] * sin(tw));
    const L = (old ? 1.15 + .3 * roll() : 1.30 + .36 * roll()) * big, bow = unit(s.dir[0], s.dir[1] - (old ? .3 : .30 * roll()), s.dir[2]), shade = old ? .42 : .30 + .70 * ease(-.75, .9, sin(e)); k.paint(old ? toned(GREEN.dead, .82 + .3 * roll()) : f > .86 ? { ...GREEN.fan, c: 0x7a7440 } : toned(GREEN.fan, .86 + .26 * roll())); frond(k, s.at, bow, side, L, L * (old ? .55 : 1.0), { hub: .42, fold: old ? .9 : .24 + .30 * roll(), fall: old ? .25 : .60 + .50 * roll(), rows: fine > .7 ? 4 : 2, cols: fine > .7 ? 4 : 2, dim: shade * .8, tip: shade });
  }
  k.pop();
}
/** Saw palmetto. No trunk to speak of: fans straight out of the ground. */
export function scrub(k: Kit, x: number, y: number, z: number, s: number, n: number, seed: number): void {
  const roll = dice(seed); k.push().move(x, y, z).ground(0, .8 * s, .5); for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + roll() * .6, e = 1.32 - .80 * (i / n) + (roll() - .5) * .2, dir: V3 = [cos(a) * cos(e), sin(e), sin(a) * cos(e)], l = s * (.55 + .45 * roll()); k.paint({ c: 0x5c6a40, m: M.leaf, v: 0, vary: .08, wind: .08 }); const t = stalk(k, [cos(a) * .08 * s, -.04, sin(a) * .08 * s], dir, l, .10, .011 * s, 2); k.paint({ ...GREEN.fan, c: i % 5 ? 0x4e6542 : 0x687344 }); frond(k, t.at, unit(t.dir[0], t.dir[1] - .1, t.dir[2]), unit(-sin(a), (roll() - .5) * .7, cos(a)), s * (.95 + .25 * roll()), s * (1.0 + .2 * roll()), { hub: .42, fold: .3, fall: .30, rows: 2, cols: 4, dim: .5, tip: .95 });
  }
  k.noGround().pop();
}
/** Bananas, by a porch. Every leaf torn by the same August. */
export function bananas(k: Kit, x: number, y: number, z: number, h: number, n: number, seed: number): void {
  const roll = dice(seed); k.push().move(x, y, z); for (let s = 0; s < 3; s++) {
    const H = h * [1, .72, .5][s], bx = [0, .42, -.30][s] * h * .3, bz = [0, .22, .34][s] * h * .3, many = max(3, n - s * 2), q = .085 * h / 2; k.ground(0, .5, .7).paint({ c: 0x8c8a5a, m: M.leaf, v: 2, vary: .05 }); limb(k, [[bx, -.1, bz], [bx + .02, H * .5, bz], [bx + .06, H, bz + .03]], [q * 1.5, q * 1.1, q * .7], 8, { tile: .8 }); k.noGround();
    for (let i = 0; i < many; i++) { const a = i * 2.4 + s * 1.3 + roll() * .4, old = i >= many - 1, e = old ? -.5 : 1.25 - .95 * i / many, dir: V3 = [cos(a) * cos(e), sin(e), sin(a) * cos(e)], l = H * (.18 + .08 * roll()), L = H * (.72 + .22 * roll()); k.paint({ c: 0x6f7a44, m: M.leaf, v: 0, wind: .1 }); const t = stalk(k, [bx + .06, H - .05, bz + .03], dir, l, .05, .022 * h / 2, 2), tw = (roll() - .5) * .8, side0 = unit(-sin(a), 0, cos(a)), up = cross(side0, t.dir); k.paint(old ? { ...GREEN.banana, c: 0xa08a52 } : { ...GREEN.banana, c: i % 3 ? 0x50693a : 0x60773c }); frond(k, t.at, t.dir, unit(side0[0] + up[0] * tw, side0[1] + up[1] * tw, side0[2] + up[2] * tw), L, L * .30, { fold: -.18 + .5 * roll(), fall: old ? 1.3 : .75 + .5 * roll(), rows: 5, cols: 2, dim: .72, tip: 1 }); }
  }
  k.pop();
}

// ---- pines, shrubs, grass
export interface Pine { h: number; seed: number; girth?: number; lean?: readonly [number, number]; /** How much of it is crown. */ crown?: number; fine?: number; wide?: number }
/** Loblolly. A mast, bare for more than half its height, and limbs that sag and then turn up. Along the outer half of each its needles lie like a cloud, and between one cloud and the next is the sky. No side of it is like another. */
export function loblolly(k: Kit, x: number, y: number, z: number, o: Pine): void {
  const roll = dice(o.seed), { h } = o, fine = o.fine ?? 1, near = fine > .7, R = o.girth ?? h * .0155 + .04, crown = o.crown ?? .42, wide = (o.wide ?? 1) * h * .225, [lx, lz] = o.lean ?? [(roll() - .5) * h * .06, (roll() - .5) * h * .06], turn = roll() * TAU, at = (t: number): V3 => [lx * t ** 1.6 + .016 * h * sin(t * 5 + turn) * t, h * t, lz * t ** 1.6 + .014 * h * cos(t * 4 + turn) * t], thick = (t: number) => R * (1 - .80 * t) * (1 + .5 * (1 - min(1, t * 14)) ** 2) + .012, N = near ? 9 : 6, green: Paint = { ...GREEN.pine, v: LEAF.plume };
  const many = Math.round((18 + h * .56) * (.62 + .86 * crown)), size = max(.62, min(1.16, .52 + h * .034)), cards: Card[] = [], limbs: { path: V3[]; r: number }[] = [], stray = (a: number) => (roll() - .5) * a;
  // A card is the end of a bough with its needles on. `c` is the middle of them.
  const tufted = (c: V3, way: V3, out: V3, paint: Paint, s = 1) => { const d = unit(way[0] + stray(.9), way[1] + stray(.7), way[2] + stray(.9)), l = size * s * (.80 + .44 * roll()); cards.push({ at: [c[0] - d[0] * l * .56, c[1] - d[1] * l * .56, c[2] - d[2] * l * .56], d, s: unit(...cross(d, unit(stray(1), stray(1) + .22, stray(1)))), l, w: l * (.84 + .24 * roll()), paint, out, dim: 1, tip: 1, droop: .03 + .09 * roll(), flip: roll() < .5 }); };
  for (let i = 0; i < many; i++) {
    const f = (i + .5) / many, t = min(.972, 1 - crown * (1 - f) ** 1.10 * (.95 + .10 * roll())), p = at(t), a = i * 2.39996 + turn + stray(.9), broken = f < .6 && roll() < .14 ? .5 : 1, l = max(.62, wide * sin(PI * (.23 + .70 * f)) ** .85 * (.60 + .58 * roll()) * broken), e = -.22 + 1.02 * f ** 1.25 + stray(.30), sweep = stray(.55), r = max(.016, thick(t) * .34 * (.7 + .3 * l / wide));
    const on = (s: number): V3 => [p[0] + cos(a + s * sweep) * cos(e) * l * s, p[1] + sin(e) * l * s - .10 * l * sin(PI * min(1, s)) + .15 * l * s ** 3, p[2] + sin(a + s * sweep) * cos(e) * l * s], path = (near ? [0, .2, .4, .6, .8, 1] : [0, .34, .68, 1]).map(on); limbs.push({ path, r });
    // Every bough has its own green, and its own flat cloud, thickest a little short of its end.
    const mine = .84 + .32 * roll(), from = l > 1.6 ? .34 + .12 * roll() : .16, n = Math.max(3, Math.round(l * (1 - from) * 5.1 / size)); for (let j = 0; j < n; j++) {
      const s = from + (1.02 - from) * ((j + .3 + .5 * roll()) / n) ** .82, m = on(s), b = a + s * sweep, side = j % 2 ? 1 : -1, reach = l * .30 * sin(PI * (.20 + .68 * (s - from) / (1.02 - from))) ** .9 * (.25 + .85 * roll()), g: V3 = [m[0] - sin(b) * side * reach + cos(b) * reach * .45, m[1] + reach * (.10 + .34 * roll()) + size * (.02 + .16 * roll()), m[2] + cos(b) * side * reach + sin(b) * reach * .45];
      if (reach > .42 && (near || j % 3 === 0)) limbs.push({ path: [m, g], r: r * .36 }); const open = side * min(1.1, reach / l * 3.4); tufted(g, unit(cos(b) - sin(b) * open, .30 + .25 * f, sin(b) + cos(b) * open), unit(cos(b) - sin(b) * open * .8, .75, sin(b) + cos(b) * open * .8), toned(green, mine * (.93 + .14 * roll())), .84 + .22 * sin(PI * s));
    }
  }
  for (let i = 0; i < 9; i++) { const a = turn + i * 2.39996, q = size * .5 * sqrt(i / 9), p = at(.995 - .012 * i); tufted([p[0] + cos(a) * q, p[1] + size * .1, p[2] + sin(a) * q], unit(cos(a) * .7 * q, .9, sin(a) * .7 * q), unit(cos(a) * .5, 1, sin(a) * .5), toned(green, .95 + .2 * roll()), .8); }
  const light = among(cards, .8), dim = shaded(light);
  k.push().move(x, y, z).ground(0, 1, .55).paint(PINE); const up = [-.012, .012, ...Array.from({ length: N }, (_, i) => (i + 1) / N * .985)]; limb(k, up.map(t => t < 0 ? [0, t * h, 0] as V3 : at(t)), up.map(t => thick(max(0, t))), near ? 11 : 7, { tile: 1.3, dim: i => dim(at(max(0, up[i]))) }); k.noGround();
  // What the shade has killed is still there, as a stub or as a long gray stick.
  for (let i = 0; i < (near ? 9 : 5); i++) { const t = max(.08, 1 - crown * (1.02 + .72 * roll() ** 1.4)), p = at(t), a = roll() * TAU, l = (.25 + roll() ** 2 * 1.5) * (h / 19), r = thick(t); k.paint({ ...PINE, c: 0x857a6d }); limb(k, [[p[0] + cos(a) * r * .5, p[1], p[2] + sin(a) * r * .5], [p[0] + cos(a) * l * .6, p[1] + .06, p[2] + sin(a) * l * .6], [p[0] + cos(a + .2) * l, p[1] - .02 - .08 * l, p[2] + sin(a + .2) * l]], [.035, .022, .008], 3, { tile: 1.3 }); }
  k.paint({ ...PINE, c: 0x74645a }); for (const { path, r } of limbs) limb(k, path, path.map((_, i) => max(near ? .010 : .013, r * (1 - .74 * i / (path.length - 1)))), near ? 5 : 3, { tile: 1.3, dim: i => dim(path[i]) }); hang(k, cards, light, { turn: .5 }); k.pop();
}
export interface Bush { r: number; rz?: number; h: number; seed: number; n?: number; leaf?: Paint; /** Flowers, and how many of a hundred cards carry them. */ bloom?: number; much?: number; size?: number; stems?: boolean }
/** Whatever grows up from the ground in a heap: wax myrtle, azalea, oleander, sea grape. Thick outside, and dark and empty in the middle. */
export function bush(k: Kit, x: number, y: number, z: number, o: Bush): void {
  const roll = dice(o.seed), { r, h } = o, rz = o.rz ?? r, size = o.size ?? max(.26, min(.85, min(r, h) * .62)), n = Math.round((o.n ?? min(150, 10 + (r * rz + h * (r + rz) * .5) * 5.2 / (size * size))) * .8), turn = roll() * TAU, lump = (a: number, u: number) => 1 + .13 * sin(a * 3 + turn) + .10 * sin(a * 5 + turn * 2 + u * 4); k.push().move(x, y, z);
  if (o.stems !== false) { k.paint({ ...BARK, c: 0x7a6b5a }); for (let i = 0; i < 6; i++) { const a = turn + i * 1.05 + roll() * .4, q = .45 + .25 * roll(); limb(k, [[cos(a) * .06, -.06, sin(a) * .06], [cos(a) * r * q * .45, h * .34, sin(a) * rz * q * .45], [cos(a + .2) * r * q, h * .70, sin(a + .2) * rz * q]], [.016 + .012 * h, .012 + .008 * h, .006], 3, { tile: .9 }); } }
  k.ground(0, h * .7, .42); const green = o.leaf ?? GREEN.shrub; for (let i = 0; i < n; i++) {
    const u = 1 - 1.12 * (i + .5) / n, a = i * 2.39996 + turn + roll() * .4, q = sqrt(max(.02, 1 - u * u)), deep = i % 4 === 3 ? .62 : .84 + .14 * roll(), g = lump(a, u) * deep, c: V3 = [cos(a) * q * r * g, h * (.36 + .64 * u * g) , sin(a) * q * rz * g], out = unit(cos(a) * q / r, u / h * 1.2 + .25, sin(a) * q / rz), v = unit(out[0] * .7 + (roll() - .5) * 1.1, out[1] * .5 + .55 + (roll() - .5) * .5, out[2] * .7 + (roll() - .5) * 1.1), s = unit(...cross(v, unit(out[0] + (roll() - .5) * .9, out[1] + (roll() - .5) * .9, out[2] + (roll() - .5) * .9))), l = size * (.78 + .45 * roll()), low = ease(-.2, .7, c[1] / h); if (c[1] < l * .1) c[1] = l * .1;
    const flower = o.bloom !== undefined && deep > .8 && roll() * 100 < (o.much ?? 40); k.paint(green).spray([c[0] - v[0] * l * .5, c[1] - v[1] * l * .5, c[2] - v[2] * l * .5], v, s, l, l * .98, { out, dim: (.38 + .30 * low) * (deep < .8 ? .6 : 1), tip: (.62 + .38 * low) * (deep < .8 ? .6 : 1), rows: 1, droop: .1, flip: roll() < .5 });
    if (flower) for (let j = 0; j < 2; j++) { const w = l * (.42 + .2 * roll()), e = l * .34, f = l * .10, p: V3 = [c[0] + out[0] * f + v[0] * (roll() - .75) * e + s[0] * (roll() - .5) * e * 1.6, c[1] + out[1] * f + v[1] * (roll() - .75) * e + s[1] * (roll() - .5) * e * 1.6, c[2] + out[2] * f + v[2] * (roll() - .75) * e + s[2] * (roll() - .5) * e * 1.6]; k.paint({ ...GREEN.bloom, c: o.bloom! }).spray(p, v, s, w, w, { out, dim: .8, tip: 1, rows: 1, flip: roll() < .5 }); }
  }
  k.noGround().pop();
}
/** A heap of leaves in the air or on a wall: `x, y, z` is the middle of it. For whatever is held up by something else. */
export function heap(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, paint: Paint, o: { n?: number; size?: number; dark?: number; bloom?: number; much?: number; flat?: boolean } = {}): void {
  const least = min(rx, rz, ry * 1.6), size = o.size ?? max(.14, min(.9, least * 1.05)), n = Math.round((o.n ?? min(70, max(6, 9 * (rx * rz + ry * (rx + rz)) / (size * size)))) * .8), turn = k.rand() * TAU, dark = o.dark ?? .42; for (let i = 0; i < n; i++) {
    const u = .96 - 1.86 * (i + .5) / n, q = sqrt(max(.02, 1 - u * u)), a = i * 2.39996 + turn + k.rand() * .4, deep = i % 4 === 3 ? .5 : .80 + .22 * k.rand(), c: V3 = [x + cos(a) * q * rx * deep, y + u * ry * deep, z + sin(a) * q * rz * deep], out = unit(cos(a) * q / rx, u / ry * .8 + .3 / max(rx, rz), sin(a) * q / rz), v = unit(out[0] * .8 + (k.rand() - .5) * 1.1, .35 - .3 * q + (k.rand() - .5) * .7, out[2] * .8 + (k.rand() - .5) * 1.1), s = unit(...cross(v, unit(out[0] + (k.rand() - .5) * .8, out[1] + (k.rand() - .5) * .8, out[2] + (k.rand() - .5) * .8))), l = size * (.78 + .45 * k.rand()), low = ease(-.9, .5, u) * (deep < .7 ? .6 : 1);
    k.paint(paint).spray([c[0] - v[0] * l * .5, c[1] - v[1] * l * .5, c[2] - v[2] * l * .5], v, s, l, l * .98, { out, dim: dark + (.72 - dark) * low, tip: .60 + .40 * low, rows: 1, droop: .12, flip: k.rand() < .5 });
    if (o.bloom !== undefined && deep > .7 && k.rand() * 100 < (o.much ?? 40)) { const w = l * (.5 + .2 * k.rand()); k.paint({ ...GREEN.bloom, c: o.bloom }).spray([c[0] + out[0] * l * .10 - v[0] * w * .4, c[1] + out[1] * l * .10 - v[1] * w * .4, c[2] + out[2] * l * .10 - v[2] * w * .4], v, s, w, w, { out, dim: .8, tip: 1, rows: 1, flip: k.rand() < .5 }); }
  }
}
/** Gray moss off anything that keeps still, from `y` down. */
export function beard(k: Kit, x: number, y: number, z: number, l: number, w: number, n = 1): void {
  k.paint(GREEN.moss); for (let i = 0; i < n; i++) { const a = k.rand() * TAU, q = l * (.75 + .5 * k.rand()), e = max(w, q * .30) * (.8 + .5 * k.rand()); k.spray([x + (k.rand() - .5) * w * .6, y + .02 - q, z + (k.rand() - .5) * w * .6], [0, 1, 0], [cos(a), 0, sin(a)], q, e, { out: unit(cos(a + 1.57) * .5, 1, sin(a + 1.57) * .5), dim: .85, tip: .6, root: 1, free: .4 + .5 * q, rows: 2, flip: k.rand() < .5 }); }
}
export interface Myrtle { h: number; r: number; seed: number; stems?: number; /** The color of it in the summer. */ bloom?: number; much?: number; leaf?: number; fine?: number }
/** Crape myrtle, the tree towns plant along a street: smooth stems out of one foot, opening like a vase. */
export function myrtle(k: Kit, x: number, y: number, z: number, o: Myrtle): void {
  const roll = dice(o.seed), { h, r } = o, fine = o.fine ?? 1, near = fine > .7, many = o.stems ?? 5, turn = roll() * TAU, bare = h * .40, green: Paint = { ...GREEN.shrub, c: o.leaf ?? 0x55683a, wind: .3 }, all: Bunch[] = [], start: { p: V3; up: number }[] = [], size = (.34 + .12 * r) * fine ** -.15, n = Math.round((10 + 8 * r) * (.6 + .4 * fine)); k.push().move(x, y, z);
  for (let i = 0; i < n; i++) { const f = (i + .5) / n, a = turn + i * 2.39996 + (roll() - .5) * .6, q = r * (1 - size / r * .7) * sqrt(f) * (1 + .16 * sin(a * 3 + turn)) * (i % 5 === 4 ? .6 : 1), y_ = bare + (h - size * .7 - bare) * (1 - .70 * f ** 1.5 - .30 * roll()) * (i % 5 === 4 ? .60 : 1); all.push({ c: [cos(a) * q, y_, sin(a) * q], r: size * (.75 + .55 * roll()), flat: .85, out: unit(cos(a) * q / r, .55, sin(a) * q / r), paint: toned(green, .86 + .3 * roll()) }); }
  start.push({ p: [0, -.06, 0], up: -1 }); for (let i = 0; i < many; i++) { const a = turn + i / many * TAU + (roll() - .5) * .6, out = r * (.20 + .16 * roll()); let up = 0; for (let j = 1; j <= 4; j++) { const t = j / 4; start.push({ p: [cos(a) * (.05 + out * t ** 1.4) + .03 * sin(j * 1.7 + i), bare * 1.05 * t, sin(a) * (.05 + out * t ** 1.4) + .03 * cos(j * 2.1 + i)], up }); up = start.length - 1; } }
  const w = branch(roll, start, all.map(b => b.c), { step: near ? .35 : .6, from: 1, way: .25, rise: -.06, gnarl: .07 }); thicken(w, .030 + .011 * h, .008); settle(w, 1, 1); const cards: Card[] = []; wear(roll, cards, all, min(.80, .42 + .07 * r) * fine ** -.35, b => max(3, Math.round((near ? 9 : 6) * (b.r / size) ** 1.5)), { under: .15, up: .3 }); const light = among(cards, 1.6), dim = shaded(light);
  k.ground(0, .5, .6).paint({ c: 0xa08d78, m: M.leaf, v: 2, vary: .05 }); for (const run of runs(w)) if (run.length > 1 && w.r[run[min(1, run.length - 1)]] > .009 / fine) limb(k, run.map(i => [w.x[i], w.y[i], w.z[i]] as V3), run.map(i => w.r[i]), near ? 7 : 4, { tile: .9, dim: i => dim([w.x[run[i]], w.y[run[i]], w.z[run[i]]]) }); k.noGround(); hang(k, cards, light);
  if (o.bloom !== undefined) for (const c of cards) { if (c.out[1] < .1 || roll() * 100 > (o.much ?? 55) * .8) continue; const q = c.l * .62, a = light([c.at[0] + c.d[0] * c.l, c.at[1] + c.d[1] * c.l, c.at[2] + c.d[2] * c.l]); k.paint({ ...GREEN.bloom, c: o.bloom }).spray([c.at[0] + c.d[0] * c.l * .62, c.at[1] + c.d[1] * c.l * .62 + .03, c.at[2] + c.d[2] * c.l * .62], c.d, c.s, q, q * .8, { out: a.way, dim: .85 * min(1, .4 + a.open), tip: min(1, .5 + a.open), rows: 1, flip: c.flip }); }
  k.pop();
}
/** Grass that nobody cuts, standing round a ring of its own, `h` high and about `w` across. `n` under three is a few blades and no more. */
export function tuft(k: Kit, x: number, y: number, z: number, h: number, n: number, paint: Paint, w = h * 1.1): void {
  k.paint(paint); const turn = k.rand() * TAU, u = k.rand(), l = h * (.8 + .4 * k.rand()), ring = n >= 3 ? 6 : 0, foot = w * .11, top = w * (.46 + .14 * k.rand()), lx = (k.rand() - .5) * w * .3, lz = (k.rand() - .5) * w * .3, wide = min(2, Math.max(1, Math.round(w * 2.2 / l)));
  if (ring) { const r = Array.from({ length: ring }, () => .8 + .4 * k.rand()); k.net(2, ring, (a, c) => { const f = a / 2, b = turn + c / ring * TAU, q = (foot + (top - foot) * f ** 1.15) * r[c % ring], t = l * f * (.86 + .28 * r[(c + 2) % ring] * f); return { p: [x + cos(b) * q + lx * f * f, y - l * .06 + t, z - sin(b) * q + lz * f * f], n: unit(cos(b) * .5, 1, -sin(b) * .5), u: u + c / ring * wide, v: .02 + .98 * f, dim: .22 + .78 * f ** .8, wind: f * f * 1.1 }; }); }
  for (let i = 0; i < (ring ? 1 : n); i++) { const a = turn + i * PI / 2 + .5, c = cos(a), s = sin(a), e = w * (ring ? .30 : .36) * (.8 + .4 * k.rand()), t = (k.rand() - .5) * .6; k.net(1, 1, (r, q) => { const d = q * 2 - 1, b = d * e * (r ? 1 : .45); return { p: [x + c * b - s * t * l * r + lx * r, y - l * .06 + l * 1.05 * r, z + s * b + c * t * l * r + lz * r], n: [0, 1, 0], u: u + .37 + q * min(1, e * 2 / l), v: .02 + .98 * r, dim: .34 + .66 * r, wind: r * 1.1 }; }); }
}

/** One of them by itself: for looking at, and for the pictures the far bank is planted with. */
/** A pine that died standing up. Ospreys like them. */
export function snag(k: Kit, x: number, y: number, z: number, h: number, seed: number): void {
  const roll = dice(seed), turn = roll() * TAU, gray: Paint = { ...PINE, c: 0x9b9387 }; k.push().move(x, y, z).paint(gray); const at = (t: number): V3 => [.02 * h * sin(t * 4 + turn), h * t, .02 * h * cos(t * 3 + turn)];
  limb(k, [0, .1, .25, .45, .65, .85, 1].map(t => at(t)), [.22, .19, .165, .14, .115, .08, .035], 8, { tile: 1.3 });
  for (let i = 0; i < 11; i++) { const t = .42 + .55 * (i + roll() * .7) / 11, a = turn + i * 2.4, l = h * (.05 + .13 * roll()) * (1.25 - t), p = at(t), up = .15 + .5 * roll(); limb(k, [p, [p[0] + cos(a) * l * .5, p[1] + l * up * .3, p[2] + sin(a) * l * .5], [p[0] + cos(a + .3) * l, p[1] + l * up, p[2] + sin(a + .3) * l]], [.045 * (1.4 - t), .03 * (1.4 - t), .008], 4, { tile: .9 }); }
  k.pop();
}
export type Potted = 'geranium' | 'tomato' | 'herb' | 'fern' | 'snake' | 'aloe' | 'marigold';
/** Something in a pot that somebody waters. At 1 it is about as high as a hand and a half. */
export function potted(k: Kit, x: number, y: number, z: number, kind: Potted, s = 1): void {
  if (k.home?.empty) return;
  const turn = k.rand() * TAU, way = (i: number): readonly [number, number] => { const a = turn + i * 2.39996; return [cos(a), sin(a)]; };
  if (kind === 'tomato') {
    k.paint(P.pale).beam([x, y - .06, z], [x + .03, y + 1.15 * s, z], .016); const stem: V3[] = Array.from({ length: 7 }, (_, i): V3 => { const [c, q] = way(i * .37); return [x + .02 + .022 * c, y + i / 6 * 1.08 * s, z + .022 * q]; }); k.paint({ c: 0x66753f, m: M.cloth, vary: .04 }).tube(stem, t => .0085 - .005 * t, 5, false);
    for (let i = 0; i < 15; i++) { const [c, q] = way(i), t = (i + .6) / 15, h = (.07 + 1.0 * t) * s, l = (.21 - .08 * t) * s * (.85 + .3 * k.rand()), d = unit(c, .10 + .7 * t - .3 * k.rand(), q); k.paint({ ...GREEN.shrub, c: i % 3 ? 0x4c6233 : 0x5a7040, wind: .3 }).spray([x + .02 + c * .015, y + h, z + q * .015], d, unit(...cross(d, unit(-q * .25, 1, c * .25))), l, l * .92, { dim: .55, tip: 1, rows: 1, droop: .22, root: .1, flip: i % 2 > 0 }); }
    for (const [i, c] of [0xa8432c, 0xb7742f, 0x7f8a45, 0xa23c28].entries()) { const [u, v] = way(i * 2 + 1), h = (.26 + i * .19) * s; k.paint({ c, m: M.paint }).ball(.029, .026, .029, x + .02 + .062 * u, y + h, z + .062 * v, 10, 7); }
    return;
  }
  if (kind === 'fern') { for (let i = 0; i < 13; i++) { const [c, q] = way(i), old = i % 3 === 0, l = s * (.30 + .13 * k.rand()) * (old ? 1.1 : 1), d = unit(c, old ? .55 : 1.15, q); k.paint(GREEN.fern).spray([x + c * .02, y - .01, z + q * .02], d, [-q, 0, c], l, l * .40, { dim: .5, tip: 1, rows: 3, droop: old ? .85 : .50, root: .05, still: true }); } return; }
  if (kind === 'snake' || kind === 'aloe') { const snake = kind === 'snake'; for (let i = 0; i < (snake ? 9 : 12); i++) { const [c, q] = way(i), l = s * (snake ? .30 + .20 * k.rand() : .15 + .11 * (i / 12)), lean = snake ? .10 + .16 * k.rand() : .95 - .55 * (i / 12), d = unit(c * lean, 1, q * lean); k.paint({ ...GREEN.banana, c: snake ? (i % 3 ? 0x4d5f3f : 0x7f8a55) : 0x7f9478, wind: 0 }).spray([x + c * .025 * s, y - .015, z + q * .025 * s], d, unit(...cross(d, [c, 0, q])), l, (snake ? .052 : .042) * s, { dim: .6, tip: 1, rows: 3, cup: .34, droop: snake ? 0 : -.05, still: true }); } return; }
  // Leaves in a mound, a few that have got out over the edge, and whatever flowers there are held up over the top.
  const green = kind === 'geranium' ? 0x4d6b38 : kind === 'herb' ? 0x6d7f58 : 0x55703a, r = (kind === 'herb' ? .145 : .165) * s, h = (kind === 'herb' ? .20 : .24) * s, size = (kind === 'herb' ? .105 : .135) * s;
  bush(k, x, y - .02 * s, z, { r, h, seed: Math.floor(k.rand() * 1e6), leaf: { ...GREEN.shrub, c: green }, size, stems: false, n: 19 }); if (kind === 'herb') return;
  const c = kind === 'geranium' ? 0xc05468 : 0xd0912f; for (let i = 0; i < 6; i++) { const [u, v] = way(i), e = r * (.25 + .62 * ((i * .618) % 1)), p: V3 = [x + u * e, y + h * (.92 + .28 * k.rand()), z + v * e], w = size * (.44 + .16 * k.rand()); k.paint({ ...GREEN.shrub, c: 0x6c7a48, m: M.cloth, v: 0, wind: 0 }).beam([x + u * e * .5, y + h * .4, z + v * e * .5], p, .0035); for (const b of [0, 1]) { const d = unit(u * .5 + (b ? .5 : -.2), .8, v * .5 + (b ? -.3 : .4)); k.paint({ ...GREEN.bloom, c }).spray([p[0] - d[0] * w * .45, p[1] - d[1] * w * .45, p[2] - d[2] * w * .45], d, unit(...cross(d, [v, .2, -u])), w, w, { dim: .85, tip: 1, rows: 1, flip: i % 2 > 0 }); } }
}

/** Red cedar. Every one is a slightly different flame. */
export function cedar(k: Kit, x: number, y: number, z: number, h: number, seed: number): void {
  const roll = dice(seed), turn = roll() * TAU, green: Paint = { ...GREEN.pine, v: LEAF.plume, c: 0x3a4a2f, wind: .16 }, lean = (roll() - .5) * .07, n = Math.round(50 + h * 19), cards: Card[] = [], big = .46 + .045 * h; k.push().move(x, y, z);
  for (let i = 0; i < n; i++) { const v = 1 - sqrt(1 - .985 * (i + .5) / n), a = i * 2.39996 + turn, q = (h * .20 * (1.02 - v) ** .72 * min(1, .55 + v * 6) * (1 + .20 * sin(a * 3 + v * 7 + turn) + .12 * sin(a * 5 - v * 11)) + .05) * (i % 4 === 3 ? .5 : .82), d = unit(cos(a) * (.62 - .42 * v) + (roll() - .5) * .6, .72 + .4 * v + (roll() - .5) * .4, sin(a) * (.62 - .42 * v) + (roll() - .5) * .6), l = big * (.66 + .5 * roll()) * (1.05 - .4 * v), p: V3 = [cos(a) * q + lean * h * v, h * (.05 + .90 * v), sin(a) * q]; cards.push({ at: [p[0] - d[0] * l * .45, max(.02, p[1] - d[1] * l * .45), p[2] - d[2] * l * .45], d, s: unit(...cross(d, unit(roll() - .5, roll() - .5, roll() - .5))), l, w: l * .86, paint: toned(green, .84 + .3 * roll()), out: unit(cos(a), .35, sin(a)), dim: 1, tip: 1, droop: 0, flip: roll() < .5 }); }
  const light = among(cards, 2); k.paint(BARK); limb(k, [[0, -.1, 0], [lean * h * .3, h * .3, .02], [lean * h * .8, h * .8, 0]], [.02 * h, .014 * h, .02], 7, { tile: .9, dim: () => .5 }); hang(k, cards, light); k.pop();
}
export function specimen(opt: Record<string, string | number | boolean> = {}): Mesh {
  const k = new Kit(Number(opt.seed ?? 7) * 131 + 5), n = (a: string, d: number) => Number(opt[a] ?? d), seed = n('seed', 7), fine = n('fine', 1);
  if (opt.floor) k.paint({ c: 0x6f6a4c, m: M.ground, v: 5 }).box(60, .2, 60, 0, -.2, 0);
  switch (String(opt.kind ?? 'oak')) {
    case 'palm': sabal(k, 0, 0, 0, { h: n('h', 6.5), seed, fine }); break;
    case 'pine': loblolly(k, 0, 0, 0, { h: n('h', 19), seed, fine, ...(opt.girth ? { girth: n('girth', .3) } : {}), ...(opt.crown ? { crown: n('crown', .42) } : {}), ...(opt.wide ? { wide: n('wide', 1) } : {}) }); break;
    case 'scrub': scrub(k, 0, 0, 0, n('h', 1), n('n', 14), seed); break;
    case 'banana': bananas(k, 0, 0, 0, n('h', 2.6), 8, seed); break;
    case 'bush': bush(k, 0, 0, 0, { r: n('r', 1.2), h: n('h', 1.7), seed, ...(opt.bloom ? { bloom: 0xd2688f, much: 55 } : {}) }); break;
    case 'myrtle': myrtle(k, 0, 0, 0, { h: n('h', 4.6), r: n('r', 1.9), seed, fine, ...(opt.bloom ? { bloom: 0xc9587c } : {}), ...(opt.leaf ? { leaf: n('leaf', 0) } : {}) }); break;
    case 'snag': snag(k, 0, 0, 0, n('h', 13), seed); break;
    case 'cedar': cedar(k, 0, 0, 0, n('h', 7), seed); break;
    case 'thicket': { const roll = dice(seed * 77 + 3); for (let i = 0; i < 6; i++) bush(k, -3.6 + i * 1.42 + (roll() - .5) * .5, 0, (roll() - .5) * 1.6, { r: 1.0 + .5 * roll(), h: 1.9 + 1.5 * roll(), seed: seed * 10 + i }); for (let i = 0; i < 4; i++) bush(k, -4.4 + i * 2.9 + (roll() - .5), 0, 1.5 + .4 * roll(), { r: .8, h: .9 + .5 * roll(), seed: seed * 20 + i, n: 24 }); break; }
    case 'stand': {
      // Forty meters of wood from side to side. What grows in it: how high, where, how far back.
      const roll = dice(seed * 91 + 7), what = String(opt.of ?? 'mixed'), sway = (a: number) => (roll() - .5) * a, low = (many: number) => { for (let i = 0; i < many; i++) bush(k, -17.5 + (i + .5) * 35 / many + sway(1.2), 0, 5 + sway(2), { r: 1.3 + .8 * roll(), h: 2.2 + 2.2 * roll(), seed: seed * 40 + i, n: 26 }); for (let i = 0; i < 9; i++) scrub(k, -16.5 + i * 4.1 + sway(2), 0, 6.6 + sway(1), 1 + .5 * roll(), 9, seed * 60 + i); };
      const oaks = (at: readonly (readonly [number, number, number, number])[]) => at.forEach(([x, z, r, h], i) => liveOak(k, x, 0, z, { r, h, seed: seed * 10 + i, moss: .5, fine: .32 })), pines = (at: readonly (readonly [number, number, number])[]) => at.forEach(([x, z, h], i) => loblolly(k, x, 0, z, { h, seed: seed * 20 + i, fine: .42, girth: h * .0112, crown: .46 }));
      if (what === 'pine') { pines([[-16, -3, 20], [-12.5, 2, 23.5], [-8.6, -4, 21], [-4.8, 1, 25], [-1, -3, 19.5], [3, 2, 23], [6.6, -4, 24.6], [10.4, 0, 20.4], [13.8, -3, 22.4], [17, 1, 18.6]]); oaks([[-10, -2, 3.8, 10], [1.5, -5, 4.2, 11.5], [12, -4, 3.9, 10]]); low(11); }
      else if (what === 'oak') { oaks([[-13.4, 0, 6.2, 10.6], [-4.6, -3, 6.8, 12.4], [4.6, 0, 6.4, 11], [13.4, -2, 6, 12]]); sabal(k, -8.8, 0, 3, { h: 9.4, seed: seed + 1 }); sabal(k, .4, 0, 4, { h: 7.6, seed: seed + 2 }); sabal(k, 9.4, 0, 2.4, { h: 10.4, seed: seed + 3 }); cedar(k, -17, 0, 2, 7, seed + 4); cedar(k, 17, 0, 1, 8.2, seed + 5); low(12); }
      else if (what === 'hammock') { for (let i = 0; i < 11; i++) sabal(k, -16.5 + i * 3.3 + sway(2), 0, sway(6), { h: 6 + 6.5 * roll(), seed: seed * 30 + i }); oaks([[-9, -2, 4.6, 8.4], [7, -3, 5, 9]]); cedar(k, -14, 0, 3, 6.4, seed + 4); cedar(k, 1, 0, 3, 7.6, seed + 6); cedar(k, 14.6, 0, 2, 6.8, seed + 5); low(12); }
      else { pines([[-15, 1, 21], [-6.4, -4, 24], [2.4, -2, 20], [9.4, -4, 25], [16, 0, 21.6]]); oaks([[-11, -1, 5, 12], [-2, 0, 5.4, 13], [6.6, 0, 5.2, 11.4], [13.6, -3, 5, 13]]); sabal(k, -7, 0, 4, { h: 8, seed: seed + 1 }); cedar(k, 11, 0, 4, 7, seed + 2); low(12); }
      break;
    }
    case 'pots': { const kinds: Potted[] = ['geranium', 'marigold', 'herb', 'fern', 'tomato', 'snake', 'aloe']; for (const [i, w] of kinds.entries()) { k.paint({ c: 0xa0604a, m: M.stone }).lathe([[.10, 0], [.13, .19], [.145, .195], [.14, .24], [.12, .235], [.12, .20], [.001, .20]], 18, (i - 3) * .62, 0, 0, { caps: false }); potted(k, (i - 3) * .62, .21, 0, w, 1.2); } break; }
    case 'row': {
      // All of them side by side, near ones and far ones, for looking at.
      liveOak(k, -40, 0, 0, { r: 7.6, h: 9.6, girth: .62, fork: 2.1, seed: 11, moss: .8, low: .36 }); liveOak(k, -22, 0, 0, { r: 7.5, h: 9, seed: 7, moss: 1, fine: .5 }); liveOak(k, -8, 0, 0, { r: 4, h: 13, seed: 58, moss: .2, low: .26, habit: 'egg', leaf: 0x4c5c33, fine: .5 }); liveOak(k, 2, 0, 0, { r: 3.6, h: 14, seed: 91, low: .2, habit: 'spire', leaf: 0x5c6d38, fine: .5 });
      loblolly(k, 12, 0, 0, { h: 19, seed: 7, crown: .44 }); loblolly(k, 22, 0, 0, { h: 23, seed: 12, crown: .40, fine: .5 }); loblolly(k, 31, 0, 0, { h: 10, seed: 31, crown: .72, fine: .5 }); sabal(k, 38, 0, 0, { h: 7, seed: 3 }); sabal(k, 43, 0, 0, { h: 5, seed: 9, fine: .5 }); myrtle(k, 49, 0, 0, { h: 5, r: 2.2, seed: 5, fine: .5 }); cedar(k, 55, 0, 0, 7, 6); cedar(k, 59, 0, 0, 9.5, 8); break;
    }
    // One of a kind (land/kinds.ts) as it grows and, next to it, as its picture. They have to look the same.
    case 'pair': for (const [i, n_] of String(opt.of ?? '0-4').split('-').map(Number).entries()) { const kind = KINDS[n_], o = kind.opt, f = Number(o.fine ?? .5), s = { r: Number(o.r), h: Number(o.h), seed: Number(o.seed) }; if (o.kind === 'oak') liveOak(k, i * 26, 0, 0, { ...s, moss: Number(o.moss), fine: f, ...(o.low ? { low: Number(o.low) } : {}), ...(o.habit ? { habit: o.habit as Oak['habit'] } : {}), ...(o.leaf ? { leaf: Number(o.leaf) } : {}) }); else loblolly(k, i * 26, 0, 0, { h: s.h, seed: s.seed, fine: f, girth: Number(o.girth), crown: Number(o.crown), ...(o.wide ? { wide: Number(o.wide) } : {}) }); k.plant(n_, i * 26 + 13, 0, 0, kind.high); } break;
    case 'heap': heap(k, 0, 1.2, 0, 1.2, .6, .8, GREEN.shrub); break;
    case 'grass': for (let i = 0; i < 40; i++) tuft(k, k.range(-2, 2), 0, k.range(-2, 2), k.range(.2, .5), 3, GREEN.weed); break;
    default: liveOak(k, 0, 0, 0, { r: n('r', 7.5), h: n('h', 9), seed, moss: n('moss', 1), fine, ...(opt.low ? { low: n('low', .3) } : {}), ...(opt.habit ? { habit: opt.habit as Oak['habit'] } : {}), ...(opt.leaf ? { leaf: n('leaf', 0) } : {}) });
  }
  return k.build();
}
/** Where the mower doesn't reach: along a wall, round a post, at the edge of a path. Two blades' worth each and the color of the lawn. */
export function verge(k: Kit, line: readonly (readonly [number, number])[], y: number, o: { seed: number; per?: number; h?: number; wide?: number; paint?: Paint } ): void {
  const roll = dice(o.seed), per = o.per ?? 4.5, h = o.h ?? .12, wide = o.wide ?? .16, green = o.paint ?? { ...GREEN.weed, c: 0x74803f }; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l * per); for (let j = 0; j < n; j++) { const t = (j + roll()) / n; if (roll() < .22) continue; const q = h * (.5 + roll() * roll() * 1.7); tuft(k, a[0] + (b[0] - a[0]) * t + (roll() - .5) * wide, y, a[1] + (b[1] - a[1]) * t + (roll() - .5) * wide, q, 2, roll() < .12 ? { ...green, c: 0x9a8f56 } : green, q * 1.5); } }
}
