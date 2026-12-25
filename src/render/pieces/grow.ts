// Everything that grows. A tree here is grown and not modeled: the crown is
// given its shape, the branches look for the light in it, and each is as thick
// as what hangs from it. Leaves are cards (Kit.spray) with drawings on them.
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
  oak: leaf(LEAF.oak, 0x415030, .30, .06), pine: leaf(LEAF.needle, 0x435538, .34, .10), fan: leaf(LEAF.fan, 0x576841, .42), dead: leaf(LEAF.fan, 0x8c7753, .5), moss: leaf(LEAF.moss, 0x888d7e, .95, .1),
  banana: leaf(LEAF.paddle, 0x50693a, .45, .1), bloom: leaf(LEAF.bloom, 0xd07a98, .25, .06),
  cord: leaf(LEAF.cord, 0xa89a56, .5, .1), weed: leaf(LEAF.weed, 0x5f7048, .5), shrub: leaf(LEAF.shrub, 0x4b6039, .22), fern: leaf(LEAF.fern, 0x43582f, .25),
};
const BARK: Paint = { c: 0x736a5f, m: M.leaf, v: 1, vary: .05 }, PALM: Paint = { c: 0x9c9184, m: M.leaf, v: 2, vary: .05 }, PINE: Paint = { c: 0x9a7f68, m: M.leaf, v: 3, vary: .05 };

/** A limb: bark run round a line that bends, with nothing to show where it was sewn. `flute` lets the thick end be anything but round. */
export function limb(k: Kit, path: readonly V3[], girth: readonly number[], sides: number, opt: { tile?: number; flute?: (a: number, i: number) => number; dim?: (i: number) => number; from?: number } = {}): void {
  const n = path.length; if (n < 2) return; const tile = opt.tile ?? 1, dirs = path.map((_, i): V3 => { const a = path[max(0, i - 1)], b = path[min(n - 1, i + 1)]; return unit(b[0] - a[0], b[1] - a[1], b[2] - a[2]); });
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
/** Branches that look for light. Each point of light calls the bud nearest to it; the bud grows that way; a point that has been reached is gone. (Runions and others, 2007.) */
function reachOut(roll: Dice, start: readonly { p: V3; up: number }[], lights: readonly V3[], opt: { step: number; near: number; kill: number; bend?: V3; gnarl?: number; most?: number }): Wood {
  const x: number[] = [], y: number[] = [], z: number[] = [], up: number[] = []; for (const s of start) { x.push(s.p[0]); y.push(s.p[1]); z.push(s.p[2]); up.push(s.up); }
  const m = lights.length, who = new Int32Array(m).fill(-1), far = new Float64Array(m).fill(1e9), bend = opt.bend ?? [0, 0, 0], gnarl = opt.gnarl ?? .2, kill = opt.kill * opt.kill, near = opt.near * opt.near; let first = 0;
  const look = (from: number) => { for (let i = 0; i < m; i++) { if (who[i] === -2) continue; const p = lights[i]; for (let j = from; j < x.length; j++) { const a = p[0] - x[j], b = p[1] - y[j], c = p[2] - z[j], d = a * a + b * b + c * c; if (d < far[i]) { far[i] = d; who[i] = j; } } if (far[i] < kill) who[i] = -2; } };
  look(0); const most = opt.most ?? 3000;
  for (let turn = 0; turn < 160 && x.length < most; turn++) {
    const pull = new Map<number, V3>(); for (let i = 0; i < m; i++) { const j = who[i]; if (j < 0 || far[i] > near) continue; const p = lights[i], l = sqrt(far[i]) || 1, s = pull.get(j) ?? [0, 0, 0]; s[0] += (p[0] - x[j]) / l; s[1] += (p[1] - y[j]) / l; s[2] += (p[2] - z[j]) / l; pull.set(j, s); }
    if (!pull.size) break; first = x.length;
    for (const [j, s] of pull) { const d0 = unit(...s), was: V3 = up[j] < 0 ? d0 : unit(x[j] - x[up[j]], y[j] - y[up[j]], z[j] - z[up[j]]), d = unit(d0[0] + was[0] * .35 + bend[0] + (roll() - .5) * gnarl, d0[1] + was[1] * .35 + bend[1] + (roll() - .5) * gnarl, d0[2] + was[2] * .35 + bend[2] + (roll() - .5) * gnarl); x.push(x[j] + d[0] * opt.step); y.push(y[j] + d[1] * opt.step); z.push(z[j] + d[2] * opt.step); up.push(j); }
    // Two buds that call each other back and forth get nowhere. Lose the point they want.
    const before = first; look(before); if (turn % 8 === 7) for (let i = 0; i < m; i++) if (who[i] >= 0 && who[i] < first - 900) who[i] = -2;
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
function bark(k: Kit, w: Wood, paint: Paint, opt: { least?: number; tile: number; /** What it stands on: the way up to where the first branch takes over. */ foot?: { path: V3[]; girth: number[]; sides: number }; flute?: (a: number, r: number, y: number) => number; fine?: number; dim?: (y: number) => number }): void {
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
      if (i > 0 && i < run.length - 1 && path.length) { const a = path[path.length - 1], s = run[i + 1], u = unit(p[0] - a[0], p[1] - a[1], p[2] - a[2]), v = unit(w.x[s] - p[0], w.y[s] - p[1], w.z[s] - p[2]), gone = hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); last = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; if (gone < max(.30, r * 1.1) && last > .8 || last > (r > .06 ? .993 : .975) && gone < 1.6) continue; }
      path.push(p); girth.push(r);
    }
    const sides = foot ? foot.sides : max(3, Math.round((big > .3 ? 13 : big > .15 ? 9 : big > .07 ? 7 : big > .035 ? 5 : 3) * fine)); limb(k, path, girth, sides, { tile: opt.tile, dim: opt.dim ? i => opt.dim!(path[i][1]) : undefined, flute: opt.flute && big > .16 ? (a, i) => 1 + opt.flute!(a, girth[i], path[i][1]) : undefined });
  }
}

export interface Oak { /** How far the crown reaches, and how high. */ r: number; h: number; /** Trunk. */ girth?: number; fork?: number; seed: number; moss?: number; /** Nothing grows where this says no. */ clear?: (p: V3) => boolean; lean?: readonly [number, number]; /** Crown pushed to one side by the wind or a wall. */ off?: readonly [number, number]; /** 1 near the eye. Half as much leaf and wood at .5, in bigger cards. */ fine?: number; paint?: Paint; low?: number }
/** A place on a limb, in the tree's own meters: what a rope or a lantern can be hung from. */
export interface Bough { at: V3; r: number; along: V3 }
/** Live oak. Wider than it is high, on limbs that go out before they go up, with moss on whatever keeps still. */
export function liveOak(k: Kit, x: number, y: number, z: number, o: Oak): Bough[] {
  const roll = dice(o.seed), { r, h } = o, R = o.girth ?? r * .085, fork = o.fork ?? h * .2, fine = o.fine ?? 1, off = o.off ?? [0, 0], lean = o.lean ?? [(roll() - .5) * .5, (roll() - .5) * .5], clear = o.clear ?? (() => true), low = o.low ?? .30, mid: V3 = [off[0], h * low, off[1]], tall = h * (1 - low);
  k.push().move(x, y, z);
  // The crown is a heap of clouds.
  const clouds: { c: V3; r: number }[] = [], many = Math.round(11 + r * 1.6), turn = roll() * TAU;
  for (let i = 0; i < many; i++) { const f = (i + .5) / many, a = i * 2.39996 + turn + (roll() - .5) * .5, e = Math.asin(min(1, f * 1.02)) - .16, q = cos(e), s = sin(e), size = r * (.27 + .10 * roll()) * (1 - .18 * f), wide = r * (.80 + .16 * roll()) - size * .55; clouds.push({ c: [mid[0] + cos(a) * q * wide, mid[1] + s * (tall - size * .5) * (.86 + .14 * roll()), mid[2] + sin(a) * q * wide], r: size }); }
  clouds.push({ c: [mid[0], mid[1] + tall * .42, mid[2]], r: r * .34 }); const lights: V3[] = [], dense = 30 * (.55 + .45 * fine);
  for (const c of clouds) for (let i = 0; i < dense; i++) { const a = roll() * TAU, u = roll() * 2 - 1, q = sqrt(1 - u * u), l = c.r * Math.cbrt(.18 + .82 * roll()), p: V3 = [c.c[0] + cos(a) * q * l, c.c[1] + u * l * .62, c.c[2] + sin(a) * q * l]; if (p[1] > h * .15 && clear([p[0], p[1], p[2]])) lights.push(p); }
  // The trunk, and five or six limbs that made up their minds early.
  const start: { p: V3; up: number }[] = []; const trunk = 5; for (let i = 0; i <= trunk; i++) { const t = i / trunk; start.push({ p: [lean[0] * t * t + .05 * sin(t * 5 + turn), fork * t - .12, lean[1] * t * t + .05 * cos(t * 4 + turn)], up: i - 1 }); }
  const top = start[trunk].p, arms = 5 + (r > 6 ? 1 : 0); for (let i = 0; i < arms; i++) { const a = turn + i / arms * TAU + (roll() - .5) * .55, high = i % 2 === 1, l = r * (high ? .30 : .40) * (.85 + .35 * roll()), rise = high ? .75 + .55 * roll() : .16 + .22 * roll(); let up = trunk - (i % 2), b = a, p: V3 = [...start[up].p] as V3; const steps = max(4, Math.round(l / .5)), e = [cos(a) * l, sin(a) * l]; if (!clear([e[0] * 1.2, fork + l * rise, e[1] * 1.2])) continue; for (let j = 1; j <= steps; j++) { const t = j / steps; b += (roll() - .5) * .42; p = [p[0] + cos(b) * l / steps, top[1] + l * rise * (t * t * 1.15 + .10 * sin(t * 6 + i)) - .10 * sin(t * PI) * l * .35, p[2] + sin(b) * l / steps]; start.push({ p, up }); up = start.length - 1; } }
  const w = reachOut(roll, start, lights, { step: .42, near: r, kill: .62, gnarl: .55, bend: [0, .04, 0], most: 2600 }); thicken(w, R, .011); settle(w, 3, 1);
  const five = 5, wave = roll() * TAU, flare = (a: number, r_: number, y_: number) => y_ < fork ? (.17 * cos(a * five + wave) + .06 * cos(a * 11 + 2)) * max(.22, 1.25 - y_ / fork * 1.5) : r_ > .2 ? .06 * cos(a * 3 + wave) : 0;
  // Where it meets the ground it holds on.
  const foot: V3[] = [], thick: number[] = []; for (const [t, q] of [[-.25, 2.0], [.0, 1.62], [.16, 1.32], [.45, 1.12], [.9, 1.02], [1.5, .97]] as const) { if (t > fork * .72) break; foot.push([lean[0] * (t / fork) ** 2, t, lean[1] * (t / fork) ** 2]); thick.push(R * q); }
  k.ground(0, 1.2, .55).paint(o.paint ?? BARK);
  if (fine > .7) for (let i = 0; i < five; i++) { const a = -(i / five * TAU) + wave / five + .1, l = R * (1.1 + .9 * roll()); limb(k, [0, .22, .48, .76, 1].map((t): V3 => [cos(a + t * .45) * (R * 1.1 + t * l), R * (.42 * (1 - t) ** 1.6 - .16 - t * .10), sin(a + t * .45) * (R * 1.1 + t * l)]), [R * .46, R * .40, R * .33, R * .24, R * .14], 9, { tile: 1.1 }); }
  bark(k, w, o.paint ?? BARK, { tile: 1.1, flute: flare, foot: { path: foot, girth: thick, sides: fine > .7 ? 18 : 9 }, fine: .55 + .45 * fine, least: fine > .7 ? .018 : .04, dim: v => .62 + .38 * ease(h * .9, h * .2, v) }); k.noGround();
  // Leaves, at the end of everything, turned to the light.
  const n = w.x.length, deep = (p: V3): number => { let q = 9; for (const c of clouds) q = min(q, hypot(p[0] - c.c[0], (p[1] - c.c[1]) / .62, p[2] - c.c[2]) / c.r); return hypot((p[0] - mid[0]) / r, max(0, p[1] - mid[1]) / tall, (p[2] - mid[2]) / r) * .75 + min(q, 1.1) * .30; };
  const size = (fine < .7 ? .92 : 1.12) / sqrt(max(.3, fine)); k.paint({ ...GREEN.oak, v: LEAF.bough });
  for (let i = start.length; i < n; i++) {
    if (w.r[i] > .036) continue; const end = !w.kids[i].length, cards = end ? (fine > .7 ? 4 : 3) : fine > .7 ? 1 : 1; if (!cards || (fine < .7 && !end)) continue;
    const u = w.up[i], d = unit(w.x[i] - w.x[u], w.y[i] - w.y[u], w.z[i] - w.z[u]), p: V3 = [w.x[i], w.y[i], w.z[i]]; let c = clouds[0], q = 1e9; for (const e of clouds) { const l = hypot(p[0] - e.c[0], p[1] - e.c[1], p[2] - e.c[2]) / e.r; if (l < q) { q = l; c = e; } }
    const o_ = unit((p[0] - c.c[0]) / c.r + (p[0] - mid[0]) / r * .8, (p[1] - c.c[1]) / c.r * 1.3 + .45, (p[2] - c.c[2]) / c.r + (p[2] - mid[2]) / r * .8), in_ = deep(p), under = .60 + .40 * ease(-1, .35, (p[1] - c.c[1]) / (c.r * .62));
    for (let j = 0; j < cards; j++) {
      const a = unit(d[0] * .55 + o_[0] * .65 + (roll() - .5) * 1.5, d[1] * .4 + o_[1] * .35 + (roll() - .62) * .9, d[2] * .55 + o_[2] * .65 + (roll() - .5) * 1.5), f = unit(o_[0] + (roll() - .5) * 1.1, o_[1] + .35 + (roll() - .5) * .9, o_[2] + (roll() - .5) * 1.1), s = unit(...cross(a, f)), l = size * (.78 + .5 * roll());
      k.spray([p[0] - a[0] * l * .22, p[1] - a[1] * l * .22, p[2] - a[2] * l * .22], a, s, l, l * 1.02, { out: unit(o_[0] + a[0] * .3, o_[1] + a[1] * .3, o_[2] + a[2] * .3), dim: (.46 + .44 * ease(.45, 1.02, in_)) * under, tip: (.54 + .46 * ease(.45, 1.0, in_)) * under, droop: .10 + .18 * roll(), flip: roll() < .5, rows: 1 });
    }
  }
  // Moss likes the shady side of a limb that doesn't move, and gives a tree away as old.
  if (o.moss) { k.paint(GREEN.moss); for (let i = trunk + 2; i < n; i++) {
    // It hangs where the wind has left it: under the skirts of the crown, and along whatever goes out flat.
    const q = w.r[i]; if (q > .2 || w.y[i] < h * .22) continue; const skirt = q < .02 && clouds.some(c => w.y[i] < c.c[1] - c.r * .18 && hypot(w.x[i] - c.c[0], w.z[i] - c.c[2]) < c.r), patchy = .35 + 1.3 * ease(-.35, .5, sin(w.x[i] * .9 + turn) * cos(w.z[i] * .8)); if (roll() > o.moss * patchy * (skirt ? .20 : q < .02 ? 0 : .30)) continue; const strands = roll() < .5 ? 2 : 1;
    for (let j = 0; j < strands; j++) { const l = min((.55 + 1.5 * roll() * roll()) * (.75 + .5 * o.moss), w.y[i] - 1.9); if (l < .3) continue; const a = roll() * TAU, e = .34 + .34 * roll(), out = unit(w.x[i] - mid[0] + cos(a) * 2, 1.6, w.z[i] - mid[2] + sin(a) * 2); k.spray([w.x[i] + (roll() - .5) * .3, w.y[i] - q * .3 - l, w.z[i] + (roll() - .5) * .3], [0, 1, 0], [cos(a), 0, sin(a)], l, e, { out, dim: .62 + .3 * roll(), tip: .5, root: 1, free: .4 + .5 * l, rows: 3, flip: roll() < .5 }); }
  } }
  // Resurrection fern, along the tops of the big ones.
  if (fine > .7 && (o.moss ?? 0) > .2) { k.paint(GREEN.fern); for (let i = trunk + 1; i < n; i++) { const q = w.r[i]; if (q < .09 || roll() > .85) continue; const u = w.up[i], d = unit(w.x[i] - w.x[u], w.y[i] - w.y[u], w.z[i] - w.z[u]); if (Math.abs(d[1]) > .6) continue; for (let j = 0; j < 3; j++) { const t = roll(), a = (roll() - .5) * 1.5, s = unit(-d[2], 0, d[0]), e = unit(s[0] * a + d[0] * (roll() - .5), .9, s[2] * a + d[2] * (roll() - .5)), l = .20 + .16 * roll(), p: V3 = [w.x[i] - d[0] * t * .42 + s[0] * a * q * .5, w.y[i] - d[1] * t * .42 + q * .86, w.z[i] - d[2] * t * .42 + s[2] * a * q * .5]; k.spray(p, e, unit(...cross(e, [cos(j * 2.1), .1, sin(j * 2.1)])), l, l * 1.1, { out: [0, 1, 0], dim: .7, droop: .3, rows: 1, still: true }); } } }
  k.pop(); const boughs: Bough[] = []; for (let i = trunk + 2; i < n; i++) if (w.r[i] > .05) { const u = w.up[i]; boughs.push({ at: [w.x[i], w.y[i], w.z[i]], r: w.r[i], along: unit(w.x[i] - w.x[u], w.y[i] - w.y[u], w.z[i] - w.z[u]) }); }
  return boughs;
}

// ---- palms
/** One leaf that isn't flat. `fold` is how far its halves come up, `fall` how far it lets its edges down, `hub` how far up the picture its fingers start. */
function frond(k: Kit, at: V3, dir: V3, side: V3, L: number, W: number, o: { fold?: number; fall?: number; hub?: number; rows?: number; cols?: number; dim?: number; tip?: number } = {}): void {
  const { fold = .3, fall = .4, hub = 0, rows = 3, cols = 4 } = o, up = cross(side, dir), p = (s: number, t: number): V3 => {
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
  const roll = dice(o.seed), { h } = o, R = o.girth ?? .17, [lx, lz] = o.lean ?? [(roll() - .5) * .8, (roll() - .5) * .8], fine = o.fine ?? 1, n = o.fronds ?? 26, at = (t: number): V3 => [lx * max(0, t) ** 1.8, h * t, lz * max(0, t) ** 1.6], N = fine > .7 ? 9 : 5; k.push().move(x, y, z);
  const path = Array.from({ length: N + 1 }, (_, i) => at(i / N)); path[0] = [0, -.2, 0]; k.ground(0, .7, .55).paint(PALM); limb(k, path, path.map((_, i) => R * (1 + .55 * (1 - i / N) ** 7 + .10 * sin(i * 2.3 + o.seed) * .5 + (i === N ? .28 : 0))), fine > .7 ? 11 : 6, { tile: 1 }); k.noGround(); const top = at(1);
  if (fine > .7) { const many = Math.round((o.boots ?? .5) * h * 9); for (let i = 0; i < many; i++) { const a = i * 2.39996, t = 1 - (i + .5) * .062 / h, c = at(t), l = .20 + .13 * roll(), b: V3 = [c[0] + cos(a) * R * .8, c[1], c[2] + sin(a) * R * .8]; k.paint({ ...PALM, c: roll() < .5 ? 0x8a7a66 : 0xa39478 }); limb(k, [b, [b[0] + cos(a) * l * .45, b[1] + l * .55, b[2] + sin(a) * l * .45], [b[0] + cos(a) * l * .8, b[1] + l * 1.15, b[2] + sin(a) * l * .8]], [.055, .042, .016], 4, { tile: .5, dim: j => .6 + .2 * j }); } }
  const all = n + (o.dead ?? 6); for (let i = 0; i < all; i++) {
    const old = i >= n, f = i / n, a = i * 2.39996 + roll() * .3, e = old ? -1.15 - roll() * .25 : 1.42 - 2.05 * f ** .85 + (roll() - .5) * .22, dir: V3 = [cos(a) * cos(e), sin(e), sin(a) * cos(e)], l = (old ? .75 : 1.0 + .5 * roll()) * (R / .17), from: V3 = [top[0] + cos(a) * R * .5, top[1] + (old ? -.35 - roll() * .5 : .05 + .22 * (1 - f)), top[2] + sin(a) * R * .5];
    k.paint(old ? { c: 0x8b7450, m: M.leaf, v: 0, vary: .1 } : { c: 0x77884c, m: M.leaf, v: 0, vary: .06, wind: .10 }); const s = stalk(k, from, dir, l, old ? .1 : .16 + .10 * roll(), .021, fine > .7 ? 3 : 1), side0 = unit(-sin(a), 0, cos(a)), tw = (roll() - .5) * .7, up = cross(side0, s.dir), side: V3 = unit(side0[0] * cos(tw) + up[0] * sin(tw), side0[1] * cos(tw) + up[1] * sin(tw), side0[2] * cos(tw) + up[2] * sin(tw));
    const L = (old ? 1.45 : 1.75 + .35 * roll()) * (R / .17) ** .7, bow = unit(s.dir[0], s.dir[1] - (old ? .2 : .32), s.dir[2]); k.paint(old ? GREEN.dead : f > .82 ? { ...GREEN.fan, c: 0x74713f } : GREEN.fan); frond(k, s.at, bow, side, L, L * (old ? .55 : 1.02), { hub: .42, fold: old ? .9 : .26 + .22 * roll(), fall: old ? .25 : .55 + .35 * roll(), rows: fine > .7 ? 4 : 2, cols: fine > .7 ? 4 : 2, dim: old ? .45 : .5 + .3 * (1 - f), tip: old ? .55 : .62 + .38 * (1 - f * .8) });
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
/** Loblolly. A mast with a few clouds caught in the top of it. */
export function loblolly(k: Kit, x: number, y: number, z: number, o: Pine): void {
  const roll = dice(o.seed), { h } = o, fine = o.fine ?? 1, R = o.girth ?? h * .0155 + .04, crown = o.crown ?? .42, wide = (o.wide ?? 1) * h * .19, [lx, lz] = o.lean ?? [(roll() - .5) * h * .06, (roll() - .5) * h * .06], turn = roll() * TAU, at = (t: number): V3 => [lx * t ** 1.6 + .02 * h * sin(t * 5 + turn) * t, h * t, lz * t ** 1.6 + .018 * h * cos(t * 4 + turn) * t], thick = (t: number) => R * (1 - .80 * t) * (1 + .5 * (1 - min(1, t * 14)) ** 2) + .012, N = fine > .7 ? 9 : 5;
  k.push().move(x, y, z).ground(0, 1, .55).paint(PINE); const up = [-.012, .012, ...Array.from({ length: N }, (_, i) => (i + 1) / N * .985)]; limb(k, up.map(t => t < 0 ? [0, t * h, 0] as V3 : at(t)), up.map(t => thick(max(0, t))), fine > .7 ? 11 : 6, { tile: 1.3 }); k.noGround();
  const many = Math.round((18 + h * .5) * (.45 + .55 * fine)), size = min(1.25, .55 + h * .036) / sqrt(max(.4, fine));
  const tuft = (p: V3, d: V3, much: number, shade: number) => { for (let j = 0; j < much; j++) { const a = roll() * TAU, u = roll() * 1.5 - .45, q = sqrt(max(0, 1 - u * u)), v = unit(cos(a) * q + d[0] * .7, u + .25, sin(a) * q + d[2] * .7), s = unit(...cross(v, unit(roll() - .5, roll() - .5, roll() - .5))), l = size * (.8 + .4 * roll()); k.spray([p[0] - v[0] * l * .15, p[1] - v[1] * l * .15, p[2] - v[2] * l * .15], v, s, l, l * .96, { out: unit(v[0] + d[0] * .6, v[1] + .6, v[2] + d[2] * .6), dim: shade * (.5 + .2 * ease(-.4, .8, v[1])), tip: shade * (.62 + .38 * ease(-.5, .9, v[1])), droop: .12, rows: 1, flip: roll() < .5 }); } };
  if (fine > .7) for (let i = 0; i < 7; i++) { const t = (1 - crown) * (.45 + .55 * roll()), p = at(t), a = roll() * TAU, l = .3 + roll() * 1.1, r = thick(t); k.paint({ ...PINE, c: 0x857a6d }); limb(k, [[p[0] + cos(a) * r * .5, p[1], p[2] + sin(a) * r * .5], [p[0] + cos(a) * l * .6, p[1] + .06, p[2] + sin(a) * l * .6], [p[0] + cos(a + .2) * l, p[1] - .02, p[2] + sin(a + .2) * l]], [.035, .022, .008], 3, { tile: 1.3 }); }
  const needles: Paint = fine < .7 ? { ...GREEN.pine, v: LEAF.plume } : GREEN.pine;
  for (let i = 0; i < many; i++) {
    const f = (i + .3 + .4 * roll()) / many, t = 1 - crown * (1 - f) ** 1.15, p = at(min(.985, t)), a = i * 2.39996 + turn + roll() * .5, l = wide * (.25 + .75 * sin(PI * (.30 + .66 * f)) ** .9) * (.72 + .45 * roll()), e = -.10 + .95 * f + (roll() - .5) * .25, r = max(.014, thick(t) * .34), path = [0, .34, .68, 1].map((s): V3 => [p[0] + cos(a + s * .22) * cos(e) * l * s, p[1] + sin(e) * l * s + l * .22 * s * s, p[2] + sin(a + s * .22) * cos(e) * l * s]), d = unit(path[3][0] - path[2][0], path[3][1] - path[2][1], path[3][2] - path[2][2]);
    k.paint(PINE); limb(k, path, [r, r * .7, r * .45, r * .22], fine > .7 ? 4 : 3, { tile: 1.3 }); k.paint({ ...needles, c: i % 4 ? 0x435538 : 0x4d5e3b }); const shade = .80 + .20 * f; tuft(path[3], d, fine > .7 ? 4 : 3, shade); tuft([path[2][0], path[2][1] + .1, path[2][2]], d, fine > .7 ? 3 : 2, shade * .92);
    if (l > wide * .55) for (const s of [-1, 1]) { const b = a + s * .8, m = path[1 + (s > 0 ? 1 : 0)], q = l * .34, g: V3 = [m[0] + cos(b) * q, m[1] + q * .25, m[2] + sin(b) * q]; k.paint(PINE); limb(k, [m, g], [r * .4, r * .16], 3, { tile: 1.3 }); k.paint(needles); tuft(g, unit(cos(b), .3, sin(b)), fine > .7 ? 3 : 2, shade * .94); }
  }
  k.paint(needles); tuft(at(1), [0, 1, 0], 7, 1); k.pop();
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
  const roll = dice(o.seed), { h, r } = o, fine = o.fine ?? 1, many = o.stems ?? 5, turn = roll() * TAU, bare = h * .42, lights: V3[] = [], start: { p: V3; up: number }[] = [], leaf: Paint = { ...GREEN.shrub, c: o.leaf ?? 0x4e6139, wind: .3 }; k.push().move(x, y, z);
  for (let i = 0; i < 150 * (.4 + .6 * fine) + r * 40; i++) { const a = roll() * TAU, u = Math.cbrt(roll()), f = roll(), wide = r * (.45 + .55 * sin(PI * min(1, .18 + .80 * f))) * u * (1 + .18 * sin(a * 3 + turn)), p: V3 = [cos(a) * wide, bare + (h - bare) * f, sin(a) * wide]; lights.push(p); }
  for (let i = 0; i < many; i++) { const a = turn + i / many * TAU + (roll() - .5) * .6, out = r * (.22 + .16 * roll()); let up = -1; for (let j = 0; j <= 6; j++) { const t = j / 6; start.push({ p: [cos(a) * (.07 + out * t ** 1.5) + .03 * sin(j * 1.7 + i), bare * 1.15 * t - .06, sin(a) * (.07 + out * t ** 1.5) + .03 * cos(j * 2.1 + i)], up }); up = start.length - 1; } }
  const w = reachOut(roll, start, lights, { step: .24, near: r * 1.5, kill: .36, gnarl: .30, bend: [0, .12, 0], most: 900 }); thicken(w, .028 + .012 * h, .006); settle(w, 1, 1); k.ground(0, .5, .6).paint({ c: 0xa08d78, m: M.leaf, v: 2, vary: .05 }); for (const run of runs(w)) if (run.length > 1 && w.r[run[0]] > .007 / fine) limb(k, run.map(i => [w.x[i], w.y[i], w.z[i]] as V3), run.map(i => w.r[i]), fine > .7 ? 7 : 4, { tile: .9 }); k.noGround();
  let all = 0; const want = (i: number) => !w.kids[i].length ? 2 : i % 3 ? 0 : 1; for (let i = start.length; i < w.x.length; i++) if (w.r[i] <= .014) all += want(i); const most = (130 + 60 * r * (h - bare)) * fine, keep = min(1, most / all), size = min(1.3, (.50 + .05 * r) / sqrt(max(.3, min(1, all / most) * fine)));
  for (let i = start.length; i < w.x.length; i++) { if (w.r[i] > .014) continue; const end = !w.kids[i].length, cards = want(i); for (let j = 0; j < cards; j++) { if (roll() > keep) continue; const p: V3 = [w.x[i], w.y[i], w.z[i]], o_ = unit(p[0], .55 * r + (p[1] - bare) * .5, p[2]), v = unit(o_[0] + (roll() - .5) * 1.4, .35 + (roll() - .5) * .9, o_[2] + (roll() - .5) * 1.4), s = unit(...cross(v, unit(o_[0] + (roll() - .5) * 1.1, o_[1] + .3, o_[2] + (roll() - .5) * 1.1))), l = size * (.75 + .5 * roll()), f = ease(bare * .8, h, p[1]); k.paint(leaf).spray([p[0] - v[0] * l * .3, p[1] - v[1] * l * .3, p[2] - v[2] * l * .3], v, s, l, l, { out: o_, dim: .50 + .3 * f, tip: .66 + .34 * f, droop: .15, rows: 1, flip: roll() < .5 }); if (o.bloom !== undefined && end && roll() * 100 < (o.much ?? 55)) { const q = l * .6; k.paint({ ...GREEN.bloom, c: o.bloom }).spray([p[0] + v[0] * l * .3, p[1] + v[1] * l * .3, p[2] + v[2] * l * .3], v, s, q, q * .8, { out: o_, dim: .85, tip: 1, rows: 1, flip: roll() < .5 }); } } }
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
  const roll = dice(seed), leaf: Paint = { ...GREEN.shrub, c: 0x394730, vary: .08 }; k.push().move(x, y, z).paint(BARK); limb(k, [[0, -.1, 0], [.03, h * .3, .02], [0, h * .8, 0]], [.15, .11, .03], 7, { tile: .9 });
  for (let i = 0; i < 9; i++) { const t = (i + .5) / 9, wide = h * .19 * (1 - t) ** .75 * (.85 + .35 * roll()) + .12, a = roll() * TAU, off = wide * .22; heap(k, cos(a) * off, h * (.10 + .86 * t), sin(a) * off, wide, h * .085, wide * (.85 + .3 * roll()), leaf, { size: max(.35, wide * .85), n: Math.round(16 + 14 * (1 - t)), dark: .34 }); }
  k.pop();
}
export function specimen(opt: Record<string, string | number | boolean> = {}): Mesh {
  const k = new Kit(Number(opt.seed ?? 7) * 131 + 5), n = (a: string, d: number) => Number(opt[a] ?? d), seed = n('seed', 7), fine = n('fine', 1);
  if (opt.floor) k.paint({ c: 0x6f6a4c, m: M.ground, v: 5 }).box(60, .2, 60, 0, -.2, 0);
  switch (String(opt.kind ?? 'oak')) {
    case 'palm': sabal(k, 0, 0, 0, { h: n('h', 6.5), seed }); break;
    case 'pine': loblolly(k, 0, 0, 0, { h: n('h', 19), seed, fine, ...(opt.girth ? { girth: n('girth', .3) } : {}), ...(opt.crown ? { crown: n('crown', .42) } : {}) }); break;
    case 'scrub': scrub(k, 0, 0, 0, n('h', 1), n('n', 14), seed); break;
    case 'banana': bananas(k, 0, 0, 0, n('h', 2.6), 8, seed); break;
    case 'bush': bush(k, 0, 0, 0, { r: n('r', 1.2), h: n('h', 1.7), seed, ...(opt.bloom ? { bloom: 0xd2688f, much: 55 } : {}) }); break;
    case 'myrtle': myrtle(k, 0, 0, 0, { h: n('h', 4.6), r: n('r', 1.9), seed, fine, ...(opt.bloom ? { bloom: 0xc9587c } : {}) }); break;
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
    case 'heap': heap(k, 0, 1.2, 0, 1.2, .6, .8, GREEN.shrub); break;
    case 'grass': for (let i = 0; i < 40; i++) tuft(k, k.range(-2, 2), 0, k.range(-2, 2), k.range(.2, .5), 3, GREEN.weed); break;
    default: liveOak(k, 0, 0, 0, { r: n('r', 7.5), h: n('h', 9), seed, moss: n('moss', 1), fine });
  }
  return k.build();
}
/** Where the mower doesn't reach: along a wall, round a post, at the edge of a path. Two blades' worth each and the color of the lawn. */
export function verge(k: Kit, line: readonly (readonly [number, number])[], y: number, o: { seed: number; per?: number; h?: number; wide?: number; paint?: Paint } ): void {
  const roll = dice(o.seed), per = o.per ?? 4.5, h = o.h ?? .12, wide = o.wide ?? .16, green = o.paint ?? { ...GREEN.weed, c: 0x74803f }; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l * per); for (let j = 0; j < n; j++) { const t = (j + roll()) / n; if (roll() < .22) continue; const q = h * (.5 + roll() * roll() * 1.7); tuft(k, a[0] + (b[0] - a[0]) * t + (roll() - .5) * wide, y, a[1] + (b[1] - a[1]) * t + (roll() - .5) * wide, q, 2, roll() < .12 ? { ...green, c: 0x9a8f56 } : green, q * 1.5); } }
}
