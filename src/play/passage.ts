// The way from one pair of eyes to another. You leave somebody backwards, so
// that you see who you were. You go past the next one's shoulder and stop a
// moment behind them, so that you see who you are about to be, and what they
// are looking at. Then you are them. If there is a wall at their back you see
// their face instead. Nothing solid is ever gone through. If there is no way
// round there is no way, and somebody has to let the curtain down.
import { Vector3 } from 'three';
import type { V3, Zone } from '../render/kit.ts';
import type { Feeler } from './feeler.ts';
import { inward, outward, type Frame } from './ground.ts';
import { clamp, smooth, turnBy } from './pulse.ts';
import type { Body, TownSet } from './set.ts';

/** Somebody's eyes, and which way they look, in the space of whatever carries them. `nobody`: only somewhere to look from, with no head on it to go round. */
export interface End { body: Body; at: V3; yaw: number; pitch: number; lying?: boolean; nobody?: boolean }
/** Somebody who only happens to be about: their feet, and how tall they are just now. */
export interface Bystander { body: Body; at: V3; high: number }
/** A flight, all worked out before anybody goes on it, so many samples a second. */
export interface Passage {
  seconds: number; n: number; at: Float32Array; yaw: Float32Array; pitch: Float32Array; /** How much longer the lens is than usual. */ lens: Float32Array; /** What minute it is. */ t: Float64Array;
  /** How much of it still goes along with whatever carried the first of them, and how much already with whatever carries the second. */ held: Float32Array; from: Body; to: Body; lying: boolean;
  /** For whoever wants to know why it goes the way it goes. */ how: string; tries: number; rays: number; /** Radians a second at the most. */ turn: number; /** Nearest it comes to anything solid, a step away from anybody. */ gap: number; /** What it does that it had better not: brush through leaves, squeeze by, come too close to somebody. */ flaws: string[];
}
export interface Request { from: End; to: End; /** The minute it starts at, and the minute it has to be when it is over. */ t0: number; t1: number; others?: readonly Bystander[]; /** Whoever is waiting has waited long enough: anything that will do, or nothing. */ enough?: () => boolean }

const TAU = Math.PI * 2, RATE = 60, SLACK = .28, DEG = Math.PI / 180;
/** The fastest that a head can be turned for you before you wish it were not. */
const TURN = 118 * DEG;
/** How long it takes to have a look at somebody, before and after the best place to do it from. */
const PAUSE = .42;
/** What a lens needs all round it so that nothing is cut off by the glass itself, what a person needs, and how near it may ever come to a pair of eyes. */
const ROOM = .1, BODY = .42, FACE = .32;
/** How far a place is from somebody who stands or sits there and is so high. */
const beside = (p: Vector3, feet: Vector3, high: number): number => Math.hypot(p.x - feet.x, p.z - feet.z, p.y < feet.y ? feet.y - p.y : Math.max(0, p.y - feet.y - high));
const world = (f: Frame, p: V3): Vector3 => new Vector3(...outward(f, p[0], p[1], p[2])), local = (f: Frame, p: Vector3): V3 => inward(f, p.x, p.y, p.z);
const step = (x: number) => smooth(clamp(x, 0, 1));

// ---- rooms, and what there is to leave them by
interface Cell { p: V3; room: number; /** How far it can be moved along the wall, and up and down, and still have that much room. */ side: number; up: number }
/** A hole in the wall of a room: everywhere it can be gone through, and which way is out. */
interface Way { body: Body; cells: Cell[]; out: V3; glass: boolean; to: Zone | null }
const closed = (z: Zone | null): z is Zone => !!z && z.sky < .58;
/** The smallest room on this deck that a point is in. */
function roomAt(b: Body, p: V3): Zone | null {
  let best: Zone | null = null, size = Infinity;
  for (const z of b.deck.zones) { if (p[1] < z.y0 - .3 || p[1] > z.y1) continue; const c = Math.cos(z.ry), s = Math.sin(z.ry), x = p[0] - z.x, q = p[2] - z.z; if (Math.abs(x * c - q * s) > z.w / 2 || Math.abs(x * s + q * c) > z.d / 2 || z.w * z.d >= size) continue; size = z.w * z.d; best = z; } return best;
}
/** Feel along the four walls of a room for a way through. */
export function* waysOf(f: Feeler, set: TownSet, body: Body, z: Zone, t: number): Generator<void, Way[]> {
  f.when(t); const at = set.berth(body, t), c = Math.cos(z.ry), s = Math.sin(z.ry), high = Math.min(z.y1 - z.y0, 3.4), mesh = clamp(Math.sqrt((z.w + z.d) * 2 * high / 760), .15, .9), rows = Math.floor(high / mesh), list: Way[] = [];
  const turn = (x: number, q: number): [number, number] => [x * c + q * s, -x * s + q * c], place = (x: number, y: number, q: number): V3 => { const [a, b] = turn(x, q); return [z.x + a, y, z.z + b]; };
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const wall = nx ? z.w / 2 : z.d / 2, half = nx ? z.d / 2 : z.w / 2, deep = Math.min(1.1, wall * .55), cols = Math.max(2, Math.floor(half * 2 / mesh)), wide = half * 2 / cols, free: number[] = [], wallAt: number[] = [], id = (r: number, q: number) => r * cols + q, put = (r: number, q: number, d: number): V3 => { const u = -half + (q + .5) * wide, y = z.y0 + (r + .5) * mesh; return nx ? place(nx * (wall + d), y, u) : place(u, y, nz * (wall + d)); };
    for (let r = 0; r < rows; r++) { for (let q = 0; q < cols; q++) { const a = put(r, q, -.42), stop = f.hit(world(at, a), world(at, put(r, q, .6))), clear = !stop; wallAt.push(stop ? -.42 + stop.k * 1.02 : NaN); /* Over the ceiling there is plenty of room to get out. */ if (!clear || f.hit(world(at, a), world(at, [a[0] - (put(r, q, 1)[0] - put(r, q, 0)[0]) * deep, Math.min(a[1], z.y0 + 1.55), a[2] - (put(r, q, 1)[2] - put(r, q, 0)[2]) * deep]))) free.push(0); else free.push(1); } yield; }
    // How far each hole is from the edge of what it is a hole in, a cell at a time.
    for (let d = 1, more = true; more; d++) { more = false; const was = free.slice(); for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) if (was[id(r, q)] === d && r > 0 && r < rows - 1 && q > 0 && q < cols - 1 && [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]].every(([a, b]) => was[id(r + a, q + b)] >= d)) { free[id(r, q)] = d + 1; more = true; } }
    const seen = new Set<number>();
    for (let i = 0; i < free.length; i++) {
      if (!free[i] || seen.has(i)) continue; const pile = [i], cells: number[] = []; seen.add(i); while (pile.length) { const j = pile.pop()!, r = Math.floor(j / cols), q = j % cols; cells.push(j); for (const [a, b] of [[r - 1, q], [r + 1, q], [r, q - 1], [r, q + 1]]) if (a >= 0 && a < rows && b >= 0 && b < cols && free[id(a, b)] && !seen.has(id(a, b))) { seen.add(id(a, b)); pile.push(id(a, b)); } }
      const most = Math.max(...cells.map(j => free[j])), enough = Math.min(most, Math.ceil(.5 / mesh)); if (cells.length < 2 || (most - .5) * mesh < .06) continue;
      const [ox, oz] = turn(nx, nz), best = cells.filter(j => free[j] >= enough), edge = cells.flatMap(j => [j - cols, j + cols, j % cols ? j - 1 : -1, j % cols < cols - 1 ? j + 1 : -1]).filter(j => j >= 0 && j < free.length && !free[j] && wallAt[j] > -.36 && wallAt[j] < .5).map(j => wallAt[j]).sort((a, b) => a - b), plane = edge.length ? edge[edge.length >> 1] + .03 : 0; let good: Cell[];
      if (most * mesh > .75) good = best.map(j => ({ p: put(Math.floor(j / cols), j % cols, plane), room: (free[j] - .5) * mesh, side: 0, up: 0 }));
      else {
        // A small one is worth measuring, from somewhere in it out to both sides, and to the top and the bottom. Walls are hollow, so the only way to know is to look through.
        const p = put(Math.floor(best[best.length >> 1] / cols), best[best.length >> 1] % cols, plane), along: V3 = [oz, 0, -ox], up: V3 = [0, 1, 0], can = (d: V3, s: number) => { const q: V3 = [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s]; return !f.hit(world(at, [q[0] - ox * (.42 + plane), q[1], q[2] - oz * (.42 + plane)]), world(at, [q[0] + ox * .6, q[1], q[2] + oz * .6])); };
        const way = (d: V3, s: number) => { let a = 0, b = .05; while (b < 1.1 && can(d, b * s)) { a = b; b += .05; } for (let i = 0; i < 3; i++) { const m = (a + b) / 2; if (can(d, m * s)) a = m; else b = m; } return a; }, shift = (d: V3): number => { const a = way(d, 1), b = way(d, -1), m = (a - b) / 2; for (let c = 0; c < 3; c++) p[c] += d[c] * m; return (a + b) / 2; };
        shift(along); let v = shift(up); const u = shift(along); v = shift(up); yield; const room = Math.min(u, v); if (room < .12) continue; const keep = Math.min(room, .32); good = [{ p, room, side: u - keep, up: v - keep }];
      }
      const mid = good[good.length >> 1], beyond: V3 = [mid.p[0] + ox * .8, mid.p[1], mid.p[2] + oz * .8], to = roomAt(body, beyond);
      list.push({ body, cells: good, out: [ox, 0, oz], glass: !!f.hit(world(at, [mid.p[0] - ox * .42, mid.p[1], mid.p[2] - oz * .42]), world(at, [mid.p[0] + ox * .6, mid.p[1], mid.p[2] + oz * .6]), 'glass'), to: to === z ? null : to });
    }
  }
  return list;
}
/** Every row of holes that leads from a room to another one, or out into the air. */
function* leaving(f: Feeler, set: TownSet, body: Body, z: Zone | null, t: number, goal: Zone | null, known: Map<Zone, Way[]>, deep = 2): Generator<void, Way[][]> {
  if (!closed(z)) return [[]]; if (z === goal) return [[]]; if (!known.has(z)) known.set(z, yield* waysOf(f, set, body, z, t)); const out: Way[][] = [];
  for (const w of known.get(z)!) { if (w.to === goal || !closed(w.to)) out.push([w]); else if (deep > 1) for (const rest of yield* leaving(f, set, body, w.to, t, goal, known, deep - 1)) if (!rest.some(o => o.to === z)) out.push([w, ...rest]); } return out;
}

// ---- one end of it
/** Somewhere to go by. `free`: it stays where it was when it was passed, instead of going along with whatever carries it. */
interface Knot { body: Body; p: V3; free?: boolean }
type Manner = 'away' | 'face' | 'back';
/** From somebody's eyes to the open air, or from there to their eyes if it is read the other way round. */
interface Leg { knots: Knot[]; cost: number; how: string; fixed: number; /** Which of the knots is worth a moment. */ rest: number }
/** How much room there is to go round somebody: enough for a picture of them, enough to get by, or hardly that. */
const SIZES = [['', 0], ['near ', .1], ['close ', .22]] as const;

/** Round a head on one side of it, on the way to somewhere: where to go, from the head outward, how far that turns, and which of the places is worth a moment. */
function round(e: End, goal: V3, side: number, how: Manner, size: number): { p: V3[]; turn: number; rest: number } | null {
  if (e.nobody) return side > 0 && !size ? { p: [], turn: 0, rest: -1 } : null; const by = (bearing: number, r: number, up: number): V3 => { const a = e.yaw + bearing; return [e.at[0] + Math.sin(a) * r, e.at[1] + up, e.at[2] + Math.cos(a) * r]; };
  const dx = goal[0] - e.at[0], dz = goal[2] - e.at[2], far = Math.hypot(dx, dz), off = far < .05 ? Math.PI * side : turnBy(e.yaw, Math.atan2(dx, dz)), on = (((side * off) % TAU) + TAU) % TAU;
  if (e.lying) { if (size === 1) return null; const a = clamp(off, -2.2, 2.2); return { p: [by(size ? a : a + side * .55, clamp(far * .55, .3, .72), size ? .62 : .92)], turn: 0, rest: 0 }; }
  if (on > 205 * DEG) return null; const first = clamp(on, 95 * DEG, 150 * DEG);
  if (how === 'back') { const behind = [by(side * 164 * DEG, 1.5, .2), by(side * 156 * DEG, .92, .14), by(side * 122 * DEG, .5, .07)][size]; return { p: on > 118 * DEG || size === 2 ? [behind] : [behind, by(side * clamp(on, 56 * DEG, 98 * DEG), Math.min(size ? .82 : 1.12, Math.max(.6, far * .6)), .1)], turn: 0, rest: 0 }; }
  if (how === 'away' && !size) return null; const p: V3[] = [by(side * first, Math.min(size > 1 ? .42 : .54, Math.max(.3, far * .5)), .06)]; if (on < 78 * DEG && far > 1.3) p.push(by(side * (first * .42 + on * .58), Math.min(size ? 1.25 : 1.6, far * .52), .1)); return { p, turn: Math.abs(Math.PI - on), rest: how === 'face' && p.length > 1 ? 1 : -1 };
}
/** Every sensible way to begin with, or to end with, the plainest first. */
function legs(set: TownSet, e: End, t: number, there: Vector3, how: Manner, rows: readonly Way[][]): Leg[] {
  const at = set.berth(e.body, t), goal = local(at, there), list: Leg[] = [], heavy = how === 'away' ? .5 : how === 'face' ? .5 : 0, aim = Math.atan2(goal[0] - e.at[0], goal[2] - e.at[2]), away = Math.hypot(goal[0] - e.at[0], goal[2] - e.at[2]), bare = e.nobody ? .02 : 0, awry = how === 'back' && !e.nobody ? Math.max(0, Math.abs(turnBy(e.yaw, aim)) / Math.PI - .3) * .5 : 0;
  if (e.nobody && rows.length && rows.every(r => r.length === 0)) list.push({ knots: [], fixed: 0, rest: -1, cost: 0, how: 'straight' });
  for (const side of [1, -1]) for (const [size, [word, dear]] of SIZES.entries()) {
    const extra = dear + (side < 0 ? .004 : 0);
    if (rows.length && rows.every(r => r.length === 0)) for (const [turn, off] of [[0, 0], [28, .1], [-28, .1], [60, .24], [-60, .24]]) for (const [up, more] of [[13, 0], [32, .05], [56, .13], [76, .24]]) {
      const a = aim + turn * DEG, u = up * DEG, r = Math.min(how === 'away' ? 3.8 : 4.8, e.nobody ? away * .45 : 9), p: V3 = [e.at[0] + Math.sin(a) * Math.cos(u) * r, e.at[1] + Math.sin(u) * r + .1, e.at[2] + Math.cos(a) * Math.cos(u) * r], n = round(e, p, side, how, size); if (!n) continue;
      list.push({ knots: [...n.p.map(p => ({ body: e.body, p })), { body: e.body, p, free: true }], fixed: n.p.length, rest: n.rest, cost: awry + n.turn / Math.PI * heavy + off + more + extra + bare, how: `${word}${side > 0 ? 'left' : 'right'} ${turn}/${up}` });
    }
    else for (const row of rows) {
      if (!row.length) continue; let last: V3 = e.at; const knots: Knot[] = [], names: string[] = []; let cost = awry + extra, ok = true, turn = 0, rest = -1;
      for (const [i, w] of row.entries()) {
        const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), least = w.cells.reduce((b, q) => { const s = (q: Cell) => far(last, q.p) + far(q.p, goal) - Math.min(q.room, .5) * 2.2 + Math.abs(q.p[1] - last[1]) * .5; return s(q) < s(b) ? q : b; }), slide = clamp((last[0] - least.p[0]) * w.out[2] - (last[2] - least.p[2]) * w.out[0], -least.side, least.side), cell = { p: [least.p[0] + w.out[2] * slide, clamp(last[1], least.p[1] - least.up, least.p[1] + least.up), least.p[2] - w.out[0] * slide] as V3, room: least.room }, by = (d: number, up = 0): V3 => [cell.p[0] + w.out[0] * d, cell.p[1] + up, cell.p[2] + w.out[2] * d], inside = by(-.38), beyond = by(.5);
        if (i === 0) { const deep = (e.at[0] - cell.p[0]) * -w.out[0] + (e.at[2] - cell.p[2]) * -w.out[2], n = round(e, deep > .7 ? inside : beyond, side, how, size); if (!n) { ok = false; break; } knots.push(...n.p.map(p => ({ body: e.body, p }))); turn = n.turn; rest = n.rest; if (deep > .7) knots.push({ body: e.body, p: inside }); } else knots.push({ body: e.body, p: inside });
        knots.push({ body: e.body, p: beyond }); cost += (w.glass ? .5 : 0) + (cell.room < .3 ? .2 : 0) + clamp((far(last, cell.p) + far(cell.p, goal) - far(last, goal)) / 16, 0, 1.2); last = beyond; names.push(`${w.out[0].toFixed(0)},${w.out[2].toFixed(0)}${w.glass ? ' glass' : ''}`);
        if (i === row.length - 1) knots.push({ body: e.body, p: by(2.6, .55), free: true });
      }
      if (ok) list.push({ knots, fixed: knots.length - 1, rest, cost: cost + turn / Math.PI * heavy, how: `${word}${side > 0 ? 'left' : 'right'} by ${names.join(' then ')}` });
    }
  }
  return list.sort((a, b) => a.cost - b.cost);
}

// ---- the whole of it
/** Slowly near people, and as fast as it takes in between: how long it takes to get this far away from somebody. */
const spent = (s: number) => { const A = Math.log(1 + .95 * Math.min(s, 4) / 1.1) / .95; if (s <= 4) return A; const top = 4 + (150 - 4.9) / 2.2; return A + Math.log(1 + 2.2 * (Math.min(s, top) - 4) / 4.9) / 2.2 + Math.max(0, s - top) / 150; };
const slope = (h0: number, h1: number, a: number, b: number) => a * b <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
/** Take the corners off a row of numbers. */
function soften(v: ArrayLike<number>, n: number, wide: number, every = 1, off = 0): Float32Array {
  const r = Math.max(1, Math.ceil(wide * 2.3)), w: number[] = [], out = new Float32Array(n); let sum = 0; for (let i = -r; i <= r; i++) { const g = Math.exp(-i * i / (2 * wide * wide)); w.push(g); sum += g; }
  for (let i = 0; i < n; i++) { let s = 0; for (let j = -r; j <= r; j++) s += w[j + r] * v[clamp(i + j, 0, n - 1) * every + off]; out[i] = s / sum; } return out;
}

interface Drawn { why: string; way: Passage | null }
function* draw(f: Feeler, set: TownSet, q: Request, a: Leg, b: Leg, how: 'back' | 'face', lift: number): Generator<void, Drawn> {
  const { from, to } = q, end: V3 = to.lying ? [to.at[0] + Math.sin(to.yaw) * .2, to.at[1] + .6, to.at[2] + Math.cos(to.yaw) * .2] : to.at, no = (why: string): Drawn => ({ why, way: null });
  const list: Knot[] = [{ body: from.body, p: from.at }, ...a.knots]; let mid = -1; const tail: Knot[] = [...b.knots].reverse(), m = list.length + tail.length;
  // Where everything is when it is passed, which depends on when that is, which depends on how far apart it all is.
  let S = 6, T: number[] = [], ta = 0, tb = 1; const lapse = q.t1 - q.t0, clock = (x: number) => { const y = x - SLACK; return q.t0 + lapse * step((y - ta) / Math.max(.4, tb - ta)) + x / 60; }, spot = (k: Knot, t: number) => world(set.berth(k.body, t), k.p); let W: Vector3[] = [], all: Knot[] = [];
  for (let pass = 0; pass < 3; pass++) {
    const first = list.map((k, i) => spot(k, pass ? clock(T[i] + SLACK) : q.t0 + i * .008)), last = [...tail, { body: to.body, p: end } as Knot].map((k, i) => spot(k, pass ? clock(T[T.length - tail.length - 1 + i] + SLACK) : q.t1 + .1)), A = first[first.length - 1], B = last[0], span = Math.hypot(A.x - B.x, A.z - B.z); W = [...first]; all = [...list];
    mid = -1; if (span > 5 || lift > 0) { mid = W.length; const top = Math.max(A.y, B.y) + clamp(span * .045, .2, 13) + lift; if (span > 46) { W.push(A.clone().lerp(B, .3).setY(top), A.clone().lerp(B, .7).setY(top)); all.push({ body: set.land, p: [0, 0, 0], free: true }, { body: set.land, p: [0, 0, 0], free: true }); } else { W.push(A.clone().lerp(B, .5).setY(top)); all.push({ body: set.land, p: [0, 0, 0], free: true }); } } W.push(...last); all.push(...tail, { body: to.body, p: end });
    const L = [0]; for (let i = 1; i < W.length; i++) L.push(L[i - 1] + W[i].distanceTo(W[i - 1])); const long = L[L.length - 1], half = spent(long / 2); T = L.map(s => s <= long / 2 ? spent(s) : 2 * half - spent(long - s)); if (b.rest >= 0) for (let i = T.length - 2 - b.rest; i < T.length; i++) T[i] += i === T.length - 2 - b.rest ? PAUSE : PAUSE * 2; S = T[T.length - 1]; for (let i = 1; i < T.length; i++) if (T[i] - T[i - 1] < .02) return no('two places at once');
    ta = T[list.length - 1] + .1; tb = T[T.length - 1 - tail.length] - .1; if (tb - ta < 1.2) { ta = S * .22; tb = S * .78; }
  }
  void m; const whole = S + SLACK * 2, n = Math.ceil(whole * RATE) + 1, dt = whole / (n - 1), J = T.length - 1, X = new Float32Array(n * 3), when = new Float64Array(n), hold = all.map(k => k.free ? null : k), now = W.map(w => w.clone());
  for (let i = 0, j = 0; i < n; i++) {
    const x = i * dt, y = clamp(x - SLACK, 0, S), t = when[i] = clock(x); while (j < J - 1 && y > T[j + 1]) j++;
    for (let c = Math.max(0, j - 1); c <= Math.min(J, j + 2); c++) { const h = hold[c]; if (h && (h.body !== set.land || i === 0)) now[c].copy(spot(h, t)); }
    const p1 = now[j], p2 = now[j + 1], p0 = now[j - 1], p3 = now[j + 2], h = T[j + 1] - T[j], u = (y - T[j]) / h, uu = u * u, uuu = uu * u;
    for (const [c, ax] of (['x', 'y', 'z'] as const).entries()) { const v1 = p1[ax], v2 = p2[ax], d = (v2 - v1) / h, m1 = p0 ? slope(T[j] - T[j - 1], h, (v1 - p0[ax]) / (T[j] - T[j - 1]), d) : 0, m2 = p3 ? slope(h, T[j + 2] - T[j + 1], d, (p3[ax] - v2) / (T[j + 2] - T[j + 1])) : 0; X[i * 3 + c] = (2 * uuu - 3 * uu + 1) * v1 + (uuu - 2 * uu + u) * h * m1 + (3 * uu - 2 * uuu) * v2 + (uuu - uu) * h * m2; }
  }
  const letgo = T[a.fixed] + SLACK, gone = T[a.fixed + 1] + SLACK, there = T[J - b.fixed] + SLACK, nearly = T[J - b.fixed - 1] + SLACK, kept = [(x: number) => 1 - step((x - letgo) / Math.max(.1, gone - letgo)), (x: number) => step((x - nearly) / Math.max(.1, there - nearly))];
  // The corners come off in the space of whatever it goes along with. A bus in a bend is not where it was on the average, and the frame of a window is close by.
  const mild = [0, 1, 2].map(c => soften(X, n, .13 / dt, 3, c)); for (const [e, w] of kept.entries()) {
    const by = e ? to.body : from.body; if (by === set.land) continue; const l = new Float32Array(n * 3); for (let i = 0; i < n; i++) l.set(inward(set.berth(by, when[i]), X[i * 3], X[i * 3 + 1], X[i * 3 + 2]), i * 3); const m = [0, 1, 2].map(c => soften(l, n, .13 / dt, 3, c));
    for (let i = 0; i < n; i++) { const k = w(i * dt); if (k <= 0) continue; const v = outward(set.berth(by, when[i]), m[0][i], m[1][i], m[2][i]); for (let c = 0; c < 3; c++) mild[c][i] += (v[c] - mild[c][i]) * k; }
  }
  // On a boat that is under way, the last of it has to be where the boat is, and not where it was on the average.
  const sx = [0, 1, 2].map(c => { const v = mild[c], a = X[c] - v[0], b = X[(n - 1) * 3 + c] - v[n - 1]; for (let i = 0; i < n; i++) v[i] += a * (1 - step(i * dt / .5)) + b * (1 - step((n - 1 - i) * dt / .5)); return v; }), P = new Vector3(), Q = new Vector3(), least = set.stage.water.level + .7; let near = 9; const flaws: string[] = [], flaw = (s: string) => { if (!flaws.includes(s)) flaws.push(s); };
  // Is there anything in the way?
  const crowd = (q.others ?? []).map(o => ({ o, w: new Vector3() })), d0 = new Float32Array(n), d1 = new Float32Array(n), old = new Float32Array(n * 3), young = new Float32Array(n * 3), turn0 = new Float32Array(n), turn1 = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = when[i], A = set.berth(from.body, t), B = set.berth(to.body, t), o = world(A, from.at), y = world(B, to.at); P.set(sx[0][i], sx[1][i], sx[2][i]); old.set([o.x, o.y - .05, o.z], i * 3); young.set([y.x, y.y - .05, y.z], i * 3); d0[i] = P.distanceTo(o); d1[i] = P.distanceTo(y); turn0[i] = from.yaw + A.ry; turn1[i] = to.yaw + B.ry;
    if (P.y < least) return no('water'); if (!i) f.when(t); else {
      f.next(t); const h = f.hit(Q, P); if (h) return no(`${h.name} at ${(i * dt).toFixed(1)} s, ${d0[i].toFixed(1)} from the one, ${d1[i].toFixed(1)} from the other`); if (!flaws.includes('leaves') && f.hit(Q, P, 'soft')) flaw('leaves');
      if (i % 3 === 0 && d0[i] > .3 && d1[i] > .3) { const g = f.gap(P, .16); if (g.d < near) near = g.d; if (g.d < ROOM * .72) return no(`${g.name} ${(g.d * 100).toFixed(0)} cm away at ${(i * dt).toFixed(1)} s, ${d0[i].toFixed(1)} from the one, ${d1[i].toFixed(1)} from the other`); if (g.d < ROOM) flaw('tight'); }
      if (i % 3 === 0) for (const c of crowd) { c.w.copy(world(set.berth(c.o.body, t), c.o.at)); if (beside(P, c.w, c.o.high) < BODY) { if (Math.hypot(P.x - c.w.x, P.y - c.w.y - c.o.high + .12, P.z - c.w.z) < FACE) return no(`somebody's face at ${(i * dt).toFixed(1)} s, ${d0[i].toFixed(1)} from the one, ${d1[i].toFixed(1)} from the other`); flaw('somebody'); } }
    } Q.copy(P); if (i % 24 === 23) { yield; f.when(t); }
  }
  // Which way to look. First the way they were looking, then at them, then whatever this is about, then the way the next one looks.
  const aim = (to_: Float32Array, d: Float32Array): [Float32Array, Float32Array] => {
    const yaw = new Float32Array(n), pit = new Float32Array(n), good = (i: number) => d[i] > .26; let last = -1;
    for (let i = 0; i < n; i++) { if (!good(i)) continue; const x = to_[i * 3] - sx[0][i], y = to_[i * 3 + 1] - sx[1][i], z = to_[i * 3 + 2] - sx[2][i], w = Math.atan2(x, z); yaw[i] = last < 0 ? w : yaw[last] + turnBy(yaw[last], w); pit[i] = clamp(Math.atan2(y, Math.hypot(x, z)), -1.4, 1.2); if (last < 0) for (let j = 0; j < i; j++) { yaw[j] = yaw[i]; pit[j] = pit[i]; } else for (let j = last + 1; j < i; j++) { yaw[j] = yaw[last]; pit[j] = pit[last]; } last = i; }
    for (let j = last + 1; j < n; j++) { yaw[j] = yaw[Math.max(0, last)]; pit[j] = pit[Math.max(0, last)]; } return [yaw, pit];
  };
  const [oy, op] = aim(old, d0), [ny, np] = aim(young, d1), yaw = Float32Array.from(turn0), pitch = new Float32Array(n).fill(from.pitch), top = (w: Float32Array, k: number) => { const i = w.findIndex(x => x >= k); return i < 0 ? n - 1 : i; };
  const into = (y: Float32Array, p: ArrayLike<number> | number, w: Float32Array, at: number) => { const i = top(w, at), by = yaw[i] + turnBy(yaw[i], y[i]) - y[i]; for (let j = 0; j < n; j++) { yaw[j] += (y[j] + by - yaw[j]) * w[j]; pitch[j] += ((typeof p === 'number' ? p : p[j]) - pitch[j]) * w[j]; } };
  const rising = (g: (i: number) => number) => { const w = new Float32Array(n); let m = 0; for (let i = 0; i < n; i++) w[i] = m = Math.max(m, g(i)); return w; }, w0 = from.nobody ? new Float32Array(n) : rising(i => i * dt > whole * .6 ? 1 : step((d0[i] - .3) / .95)); into(oy, op, w0, .35);
  const peak = d1.reduce((m, d, i) => d > d1[m] ? i : m, 0); let w1: Float32Array, w2: Float32Array;
  if (from.nobody && to.nobody && d1[peak] < 14) { w1 = w2 = rising(i => step((i / (n - 1) - .06) / .86)); into(turn1, to.pitch, w2, .5); }
  else if (how === 'back') { if (from.nobody) into(ny, np, rising(i => step((i * dt - .1) / clamp(whole * .3, .9, 2.4))), .5); const far = clamp(d1[peak] * .4, 1.5, from.nobody ? 10 : 26); w1 = w2 = rising(i => i <= peak ? 0 : 1 - step((d1[i] - 1.7) / far)); into(turn1, to.pitch, w2, .5); }
  else { const h = clamp(whole * .42, 1.3, 2.7), c = whole * .47; w1 = rising(i => step((i * dt - c) / h + .5)); into(ny, np, w1, .5); w2 = to.lying ? new Float32Array(n) : rising(i => i * dt < c ? 0 : 1 - step((d1[i] - .3) / .95)); if (!to.lying) into(turn1, to.pitch, w2, .35); }
  const portrait = (d: number) => step((d - .75) / .6) * (1 - step((d - 2.6) / 4.5)), L = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = 1 + .16 * (portrait(d0[i]) * w0[i] * (1 - w1[i]) + (how === 'face' ? portrait(d1[i]) * w1[i] * (1 - w2[i]) : 0));
  const Y = soften(yaw, n, .2 / dt), I = soften(pitch, n, .2 / dt), Z = soften(L, n, .25 / dt);
  // Where the head would have to turn too fast, everything takes longer.
  const slow = new Float32Array(n).fill(1); let turn = 0; for (let i = 1; i < n; i++) { const r = Math.hypot((Y[i] - Y[i - 1]) * Math.cos(I[i]), I[i] - I[i - 1]) / dt; slow[i] = Math.max(1, r / TURN); } const eased = soften(slow, n, .22 / dt), stamp = new Float32Array(n); for (let i = 1; i < n; i++) stamp[i] = stamp[i - 1] + dt * Math.max(eased[i], slow[i]);
  const seconds = stamp[n - 1], N = Math.ceil(seconds * RATE) + 1, r: Passage = { seconds, n: N, at: new Float32Array(N * 3), yaw: new Float32Array(N), pitch: new Float32Array(N), lens: new Float32Array(N), t: new Float64Array(N), held: new Float32Array(N * 2), from: from.body, to: to.body, lying: !!to.lying, how: `${a.how} → ${how} +${lift} → ${b.how}`, tries: 0, rays: 0, turn: 0, gap: near, flaws };
  for (let i = 0, j = 0; i < N; i++) { const s = seconds * i / (N - 1); while (j < n - 2 && s > stamp[j + 1]) j++; const u = clamp((s - stamp[j]) / Math.max(1e-6, stamp[j + 1] - stamp[j]), 0, 1), g = (v: ArrayLike<number>) => v[j] + (v[j + 1] - v[j]) * u, x = (j + u) * dt; for (let c = 0; c < 3; c++) r.at[i * 3 + c] = g(sx[c]); r.yaw[i] = g(Y); r.pitch[i] = g(I); r.lens[i] = g(Z); r.t[i] = g(when); r.held[i * 2] = kept[0](x); r.held[i * 2 + 1] = kept[1](x); if (i) turn = Math.max(turn, Math.hypot((r.yaw[i] - r.yaw[i - 1]) * Math.cos(r.pitch[i]), r.pitch[i] - r.pitch[i - 1]) * (N - 1) / seconds); }
  r.turn = turn; return { why: '', way: r };
}

/** The legs that are clear, going straight from one knot to the next. Cheap, and most of them are not. One that goes through somebody is only for when there is nothing better. */
function* clear(f: Feeler, set: TownSet, e: End, t: number, list: readonly Leg[], most: number, others: readonly Bystander[] = []): Generator<void, Leg[]> {
  const good: Leg[] = [], spare: Leg[] = [], at = set.berth(e.body, t), eyes = world(at, e.at); if (e.lying) eyes.y += .3; let n = 0;
  const crowd = others.map(o => ({ w: world(set.berth(o.body, t), o.at), high: o.high })).filter(c => Math.hypot(c.w.x - eyes.x, c.w.z - eyes.z) < 12), step = new Vector3();
  const through = (a: Vector3, b: Vector3) => { const k = Math.ceil(a.distanceTo(b) / .14); for (let i = 0; i <= k; i++) { step.copy(a).lerp(b, i / k); for (const c of crowd) if (beside(step, c.w, c.high) < BODY + .03) return true; } return false; };
  for (const l of list) {
    if (good.length >= most || n >= 260) break; if (n++ % 12 === 0) { yield; f.when(t); } let p = eyes, soft = false, shut = false, body = false; for (const k of l.knots) { const q = world(at, k.p); if (f.hit(p, q)) { shut = true; break; } if (!soft && f.hit(p, q, 'soft')) soft = true; if (!body && crowd.length && through(p, q)) body = true; p = q; }
    if (!shut) (body ? spare : good).push(soft || body ? { ...l, cost: l.cost + (soft ? .3 : 0) + (body ? .6 : 0) } : l);
  } return [...good, ...spare.slice(0, Math.max(1, most - good.length))];
}

/** Leaves can be brushed through and a tight corner can be got round. To squeeze by somebody is worse than both. */
const trouble = (p: Passage): number => p.flaws.reduce((s, f) => s + (f === 'somebody' ? 3 : 1), 0);
/** Work out a way, or find that there is none. It stops for breath now and then, so that whoever asked can get on with things. `tell` hears about everything that was no good. */
export function* passage(set: TownSet, f: Feeler, q: Request, tell?: (s: string) => void): Generator<void, Passage | null> {
  const { from, to } = q, A = world(set.berth(from.body, q.t0), from.at), B = world(set.berth(to.body, q.t1), to.at), z0 = roomAt(from.body, from.at), z1 = roomAt(to.body, to.at), same = from.body === to.body, known0 = new Map<Zone, Way[]>(), known1 = q.t0 === q.t1 ? known0 : new Map<Zone, Way[]>(), rays = f.rays;
  // From nowhere much to the same place again, only the time is different. That is no journey.
  if (from.nobody && to.nobody && A.distanceTo(B) < 1.2) return null;
  const out = yield* leaving(f, set, from.body, z0, q.t0, same ? z1 : null, known0), back = same && closed(z1) && (z0 === z1 || out.some(r => r.length && r[r.length - 1].to === z1)) ? [[]] : yield* leaving(f, set, to.body, z1, q.t1, same ? z0 : null, known1); tell?.(`${z0?.name ?? 'open air'} (${out.length} ways) to ${z1?.name ?? 'open air'} (${back.length} ways)`);
  const first = yield* clear(f, set, from, q.t0, legs(set, from, q.t0, B, 'away', out), 7, q.others), last: [Leg, 'back' | 'face'][] = []; for (const how of to.lying ? ['face'] as const : to.nobody ? ['back'] as const : ['back', 'face'] as const) for (const l of yield* clear(f, set, to, q.t1, legs(set, to, q.t1, A, how, back), 6, q.others)) last.push([l, how]);
  tell?.(`${first.length} to begin with, ${last.length} to end with`); const span = Math.hypot(A.x - B.x, A.z - B.z), lifts = span > 14 ? [0, 3.5, 8, 16] : [0, .5, 1.3, 2.6], whole: { a: Leg; b: Leg; how: 'back' | 'face'; lift: number; cost: number }[] = [];
  for (const a of first) for (const [b, how] of last) for (const [i, lift] of lifts.entries()) whole.push({ a, b, how, lift, cost: a.cost + b.cost + (how === 'face' ? .3 : 0) + i * .055 }); whole.sort((a, b) => a.cost - b.cost);
  // The first that has nothing wrong with it. Failing that, the best of the first few that have.
  const bad = new Map<Leg, number>(), more = (l: Leg) => bad.set(l, (bad.get(l) ?? 0) + 1); let tries = 0, spareAt = 0, fallback: Passage | null = null;
  for (const w of whole) {
    if ((bad.get(w.a) ?? 0) > 4 || (bad.get(w.b) ?? 0) > 4) continue; if (tries >= 120 || (fallback && (tries - spareAt >= (trouble(fallback) < 3 ? 9 : 45) || q.enough?.()))) break; if (q.enough?.() && tries > 24) break;
    tries++; const d = yield* draw(f, set, q, w.a, w.b, w.how, w.lift), name = `${w.a.how} → ${w.how} +${w.lift} → ${w.b.how}`;
    if (d.way) { d.way.tries = tries; if (!d.way.flaws.length) { d.way.rays = f.rays - rays; return d.way; } tell?.(`  ${name}: ${d.way.flaws.join(', ')}`); if (!fallback) spareAt = tries; if (!fallback || trouble(d.way) < trouble(fallback)) fallback = d.way; continue; }
    tell?.(`  ${name}: ${d.why}`); const m = / ([\d.]+) from the one, ([\d.]+) from the other/.exec(d.why); if (m) { if (Number(m[1]) < 4) more(w.a); if (Number(m[2]) < 4) more(w.b); }
  }
  if (fallback) fallback.rays = f.rays - rays; return fallback;
}

/** What minute it is a certain part of the way along. */
export function minuteAt(p: Passage, k: number): number { const x = clamp(k, 0, 1) * (p.n - 1), i = Math.min(p.n - 2, Math.floor(x)); return p.t[i] + (p.t[i + 1] - p.t[i]) * (x - i); }
/** Where the camera is, a certain part of the way along, and what minute it is there. */
export interface Pose { at: Vector3; yaw: number; pitch: number; lens: number; t: number }
const spare = new Vector3();
export function along(p: Passage, set: TownSet, k: number, out: Pose): Pose {
  const x = clamp(k, 0, 1) * (p.n - 1), i = Math.min(p.n - 2, Math.floor(x)), u = x - i, line = (v: ArrayLike<number>, s = 1, o = 0) => v[i * s + o] + (v[(i + 1) * s + o] - v[i * s + o]) * u;
  // A curve through the samples, so that it makes no difference how often anybody looks.
  const bend = (v: ArrayLike<number>, s = 1, o = 0) => { const b = v[i * s + o], c = v[(i + 1) * s + o], a = v[Math.max(0, i - 1) * s + o], d = v[Math.min(p.n - 1, i + 2) * s + o]; return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };
  out.at.set(bend(p.at, 3, 0), bend(p.at, 3, 1), bend(p.at, 3, 2)); out.yaw = bend(p.yaw); out.pitch = bend(p.pitch); out.lens = line(p.lens); out.t = minuteAt(p, k);
  // The sea has a say as well.
  for (const [n, b] of [p.from, p.to].entries()) { const w = line(p.held, 2, n); if (w <= 0 || b === set.land || (n && p.from === p.to && out.t === p.t[0])) continue; const f = set.berth(b, out.t), l = inward(f, out.at.x, out.at.y, out.at.z); out.at.addScaledVector(b.world(l, spare).sub(out.at), w); }
  return out;
}
