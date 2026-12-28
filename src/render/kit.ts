// The model shop. Everything in Bellwether is cut, bent and painted here from
// a handful of primitives. No meshes are loaded. No three.js import either, so
// the same code runs in a worker or a Node test.
//
// Conventions: metres, Y up, right handed. A set piece is built around its own
// origin with the ground (or deck) at y = 0.

import type { Patches } from './bounce/patches.ts';
import type { Nursery } from './land/nursery.ts';
import { kindOf, M, type Mat } from './surfaces.ts';
export { M, type Mat };

export type V3 = [number, number, number];
export type V2 = [number, number];

export interface Paint {
  /** sRGB hex, e.g. 0x8d4026 */
  c: number;
  m?: Mat;
  /** 0..1. How brightly this glows once the lamps are lit. */
  glow?: number;
  /** 0..1. How freely it moves in wind. */
  wind?: number;
  /** Random value shift per primitive, 0..1. Default .06 */
  vary?: number;
  /** Which kind of its family this is. Left out, the color decides. See surfaces.ts. */
  v?: number;
}

/** A warm point in the evening. p is brightness, r is reach in metres. */
export interface Light { at: V3; c: number; r: number; p: number; name?: string }
/** Somewhere to stand: an oriented rectangle, flat or sloping along its local x. */
export interface Floor { x: number; z: number; w: number; d: number; ry: number; y: number; y1?: number }
/** Something you cannot walk through, between two heights. */
export interface Solid { x: number; z: number; w: number; d: number; ry: number; y0: number; y1: number; round?: boolean }
/** A room or shelter. Sets how much sky reaches a person and how sound behaves. */
export interface Zone { name: string; x: number; z: number; w: number; d: number; ry: number; y0: number; y1: number; sky: number; sound: 'open' | 'wood' | 'iron' | 'water' | 'cloth' }
/** Where a person belongs. face turns a figure that looks along +Z. h is the seat or bed height. */
export interface Mark { at: V3; face: number; pose: 'stand' | 'sit' | 'lean' | 'kneel' | 'lie' | 'perch'; h: number }
export type Detail = 'near' | 'far';

/** Heights of the ground over an ordinary tide on a grid, `size` meters apart from x0, z0: a byte is (h + 2.6) / 3.4. */
export interface Bed { x0: number; z0: number; w: number; h: number; size: number; data: Uint8Array }
export interface Mesh {
  lights: Light[]; floors: Floor[]; solids: Solid[]; zones: Zone[];
  /** Places for people, by name. */
  marks: Record<string, Mark>;
  position: Float32Array;
  normal: Int8Array;
  color: Uint8Array;
  /** Family and sixteen times the kind; glow; wind; open sky. */
  aux: Uint8Array;
  uv: Float32Array;
  index: Uint32Array;
  /** Where in the index the small things begin: screws, wires, lettering. Everybody can see them and nobody would miss their shadows. */
  fine?: number;
  /** Where the things begin that only show from arm's length. */
  near?: number;
  /** Where the wires begin, which hang in the air and throw no shade. They come before the small things. */
  wire?: number;
  /** Where in the index the leaves begin. They come last, because light goes through them and they are drawn another way. */
  leaf?: number;
  /** And where the clear glass begins, after them. It is drawn over whatever is behind it. */
  clear?: number;
  /** Where on its own face each corner of a flat-sided thing is, and half the size of that face, in millimetres. Lets the shader take the sharpness and the paint off every edge. */
  edge?: Int16Array;
  /** How worn; a number of this part's own; damp; spare. */
  more?: Uint8Array;
  /** Where each slice of a long piece begins in the index, how much of it there is, and the box it is in (slices.ts). */ slices?: Float32Array;
  /** How deep the river is, square by square, for whoever draws the water. Only the land says so. */
  bed?: Bed;
  /** Trees that stand too far off to be built, eight numbers to a tree (land/kinds.ts). */
  trees?: Float32Array;
  /** Every kind of tree taken down as a list of limbs and sprays, for the ones that stand near enough (land/nursery.ts). Only the land brings it. */
  nursery?: Nursery;
  /** The same thing boiled down to flat parts, for working out what light comes back off it. Only when asked for. */
  flat?: Patches;
  /** Named points in the piece's own space. */
  anchors: Record<string, V3>;
}

type Mat34 = [number, number, number, number, number, number, number, number, number, number, number, number];
const IDENTITY: Mat34 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

const mul = (a: Mat34, b: Mat34): Mat34 => {
  const o = new Array(12) as Mat34;
  for (let r = 0; r < 3; r++) {
    const x = a[r * 4], y = a[r * 4 + 1], z = a[r * 4 + 2], w = a[r * 4 + 3];
    o[r * 4] = x * b[0] + y * b[4] + z * b[8];
    o[r * 4 + 1] = x * b[1] + y * b[5] + z * b[9];
    o[r * 4 + 2] = x * b[2] + y * b[6] + z * b[10];
    o[r * 4 + 3] = x * b[3] + y * b[7] + z * b[11] + w;
  }
  return o;
};

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

let usual: readonly [number, number] = [.09, 0];
/** How worn everything is from here on, unless it says otherwise. See care.ts. */
export const usually = (v: number, damp = 0): void => { usual = [v, damp]; };

const min1 = (x: number) => x < 1 ? x : 1;
/** What has become of the house that is being built. Everything on it goes through this. */
export interface Home { /** Nobody's lamp is on. */ dark: boolean; boarded: boolean; /** Nobody lives there, or trades there. */ empty: boolean; sign?: string; trade?: string; /** Other people, over the shop. */ upper?: Home; /** What a paint comes to on this house. */ coat(p: Paint): Paint; /** The same for things that keep their own color, like a sign. */ dim(p: Paint): Paint }
export class Kit {
  home: Home | null = null;
  private pos = new Float32Array(3 * 4096);
  private nor = new Int8Array(4 * 4096);
  private col = new Uint8Array(4 * 4096);
  private aux = new Uint8Array(4 * 4096);
  private tex = new Float32Array(2 * 4096);
  private rim = new Int16Array(4 * 4096);
  private mor = new Uint8Array(4 * 4096);
  private eased = false; private span: readonly [number, number] = [0, 1]; private lot = 0; private age = 77; private damp = 0;
  private idx = new Uint32Array(3 * 8192);
  private grown: number[] = [];
  private nv = 0;
  private ni = 0;
  private m: Mat34 = IDENTITY;
  private stack: Mat34[] = [];
  private seed: number;
  private cur: Required<Paint> = { c: 0x999999, m: 0, glow: 0, wind: 0, vary: 0.06, v: 0 };
  private rgb: [number, number, number] = [153, 153, 153];
  private ao = { level: 0, height: 0, floor: 1 };
  private sky = 1;
  readonly anchors: Record<string, V3> = {};
  readonly lights: Light[] = [];
  readonly floors: Floor[] = [];
  readonly solids: Solid[] = [];
  readonly zones: Zone[] = [];
  readonly marks: Record<string, Mark> = {};

  /** Repeated small meshes may specify an exact side count. A prop by
   * itself can spend more edges to round out a large silhouette. */
  private readonly fixedSegments: boolean;
  constructor(seed = 1, sides: 'auto' | 'exact' = 'auto') {
    this.seed = seed >>> 0 || 1;
    this.fixedSegments = sides === 'exact';
    this.worn(...usual);
  }

  // ---- small deterministic dice, local to this piece of set dressing
  rand(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  range(a: number, b: number) { return a + (b - a) * this.rand(); }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.rand() * list.length)]; }
  /** A change at one address should never move a branch on the next lot. */
  seeded(seed: number, build: (k: this) => void): this {
    const was = this.seed;
    this.seed = seed >>> 0 || 1;
    try { build(this); } finally { this.seed = was; }
    return this;
  }

  // ---- state
  paint(p: Paint | number): this {
    let q: Paint = typeof p === 'number' ? { c: p } : p; if (this.home) q = this.home.coat(q);
    const m = q.m ?? 0; this.cur = { c: q.c, m, glow: q.glow ?? 0, wind: q.wind ?? 0, vary: q.vary ?? 0.06, v: q.v ?? kindOf(m, q.c) };
    return this;
  }
  /** Darken surfaces near the floor, the way dirt and shade collect there. */
  ground(level: number, height = 0.5, floor = 0.62): this { this.ao = { level, height, floor }; return this; }
  /** How many years of weather and hands these surfaces have had, 0..1, and how damp the place is. */
  worn(v = usual[0], damp = v === usual[0] ? usual[1] : 0): this { this.age = Math.round(Math.max(0, Math.min(1, v)) * 255); this.damp = Math.round(Math.max(0, Math.min(1, damp)) * 255); return this; }
  noGround(): this { this.ao = { level: 0, height: 0, floor: 1 }; return this; }
  /** How much open sky reaches these surfaces, 0..1. Use ~.35 inside a big shed, .2 in a cabin. */
  openSky(v: number): this { this.sky = v; return this; }
  private out = 0;
  /** What follows is the outside of something with a room in it. The room is known as a box, and a bus is round: say it here, and nobody takes her roof for part of her inside. */
  outside(on = true): this { this.out = on ? 128 : 0; return this; }

  push(): this { this.stack.push(this.m); return this; }
  pop(): this { this.m = this.stack.pop() ?? IDENTITY; return this; }
  move(x: number, y: number, z: number): this { this.m = mul(this.m, [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); return this; }
  turn(ry: number): this { const c = Math.cos(ry), s = Math.sin(ry); this.m = mul(this.m, [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); return this; }
  pitch(rx: number): this { const c = Math.cos(rx), s = Math.sin(rx); this.m = mul(this.m, [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); return this; }
  roll(rz: number): this { const c = Math.cos(rz), s = Math.sin(rz); this.m = mul(this.m, [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); return this; }
  size(x: number, y = x, z = x): this { this.m = mul(this.m, [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); return this; }
  /** Build something in a local frame, then come back. */
  at(x: number, y: number, z: number, ry: number, build: (k: this) => void): this {
    this.push().move(x, y, z);
    if (ry) this.turn(ry);
    build(this);
    return this.pop();
  }
  anchor(name: string, x: number, y: number, z: number): this { this.anchors[name] = this.apply([x, y, z]); return this; }
  /** Somewhere for a person. y is the floor under their feet; h is the seat height when they are not standing. */
  mark(name: string, x: number, y: number, z: number, face = 0, pose: Mark['pose'] = 'stand', h = pose === 'sit' ? 0.46 : pose === 'perch' ? 0.7 : 0): this { this.marks[name] = { at: this.apply([x, y, z]), face: face + this.bearing(), pose, h }; return this; }
  /** Bearing of the local x axis, for things recorded alongside the geometry. */
  private bearing() { return Math.atan2(-this.m[8], this.m[0]); }
  light(x: number, y: number, z: number, opt: { c?: number; r?: number; p?: number; name?: string } = {}): this { if (this.home?.dark) return this; this.lights.push({ at: this.apply([x, y, z]), c: opt.c ?? 0xffb765, r: opt.r ?? 7, p: opt.p ?? 1, name: opt.name }); return this; }
  /** Walkable ground, w along x and d along z, centred. Give y1 for a slope: y at -w/2, y1 at +w/2. */
  floor(w: number, d: number, x: number, y: number, z: number, y1?: number): this { const p = this.apply([x, y, z]); this.floors.push({ x: p[0], z: p[2], w, d, ry: this.bearing(), y: p[1], ...(y1 === undefined ? {} : { y1: p[1] + (y1 - y) }) }); return this; }
  /** Block walking through a footprint, from its base up through h. */
  solid(w: number, d: number, x: number, z: number, y = 0, h = 2.2, round = false): this { const p = this.apply([x, y, z]); this.solids.push({ x: p[0], z: p[2], w, d, ry: this.bearing(), y0: p[1], y1: p[1] + h, ...(round ? { round } : {}) }); return this; }
  zone(name: string, w: number, h: number, d: number, x: number, y: number, z: number, sky: number, sound: Zone['sound']): this { const p = this.apply([x, y, z]); this.zones.push({ name, x: p[0], z: p[2], w, d, ry: this.bearing(), y0: p[1], y1: p[1] + h, sky, sound }); return this; }
  apply(p: V3): V3 {
    const m = this.m;
    return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
  }

  /** The same for a way to go rather than a place. */
  private step(p: V3): V3 { const m = this.m; return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]]; }

  /** How much bigger than written things come out just now. */
  /** What the next thing will wear, and how much bigger than it says it will be, for whoever writes things down instead of building them. */ get wears(): { c: number; id: number; big: number } { return { c: this.cur.c, id: this.cur.m + 16 * this.cur.v, big: this.girth() }; }
  private girth() { const m = this.m; return Math.cbrt(Math.abs(m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]))); }
  /** Enough sides for something this big round to look round. Small things keep what they were given. */
  private round(seg: number, r: number, k = 1) {
    if (this.fixedSegments) return seg;
    const m = this.cur.m;
    r *= this.girth();
    return r < .035 || m === M.leaf || m === M.ground ? seg
      : Math.max(seg, Math.min(44, Math.round((6 + 31 * Math.sqrt(r)) * k)));
  }

  private wood: number[] = [];
  /** A tree in the distance: one of the kinds in land/kinds.ts, `h` meters high. `wide` is for its height, less than nothing the other way round; `tint` is its own shade; `deep` is how far inside the wood it stands. */
  plant(kind: number, x: number, y: number, z: number, h: number, opt: { wide?: number; tint?: number; deep?: number } = {}): this { const p = this.apply([x, y, z]); this.wood.push(p[0], p[1], p[2], h * this.girth(), kind, opt.wide ?? 1, opt.tint ?? this.rand(), opt.deep ?? 0); return this; }

  // ---- raw geometry
  private grow(v: number, i: number) {
    if ((this.nv + v) * 3 > this.pos.length) {
      const up = <T extends Float32Array | Int8Array | Uint8Array | Int16Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * 2); b.set(a as never); return b; };
      while ((this.nv + v) * 3 > this.pos.length) { this.pos = up(this.pos); this.nor = up(this.nor); this.col = up(this.col); this.aux = up(this.aux); this.tex = up(this.tex); this.rim = up(this.rim); this.mor = up(this.mor); }
    }
    while (this.ni + i > this.idx.length) { const b = new Uint32Array(this.idx.length * 2); b.set(this.idx); this.idx = b; }
  }
  private from = 0; protected close = false;
  /** What there is to see from arm's length and nobody could tell from across the room. It is drawn over whatever stands for it from there, so it has to cover that by a hair. It throws its own dice. */
  near(build: (k: this) => void): this { this.settle(); const was = this.close, dice = this.seed; this.close = true; this.seed = (dice ^ 0x5bd1e995) >>> 0 || 1; build(this); this.settle(); this.close = was; this.seed = dice; return this; }
  /** Is what was just made too small, or too thin, for anybody to miss its shadow or to see it from across the square? Then it says so at its corners. */
  private settle() {
    const a = this.from, b = this.nv, P = this.pos, id = this.aux[a * 4], m = id % 16; this.from = b; if (b - a < 3 || m === M.leaf || m === M.ground || m === M.lamp || id === CLEAR) return;
    if (this.close) { for (let i = a; i < b; i++) this.mor[i * 4 + 3] = NEAR; return; }
    const x = P[a * 3], y = P[a * 3 + 1], z = P[a * 3 + 2]; let long = 0, dx = 0, dy = 0, dz = 0; for (let i = a + 1; i < b; i++) { const u = P[i * 3] - x, v = P[i * 3 + 1] - y, w = P[i * 3 + 2] - z, d = u * u + v * v + w * w; if (d > long) { long = d; dx = u; dy = v; dz = w; } } long = Math.sqrt(long);
    if (long >= SMALL) { // how far from the line down the middle of it, and then how far from the plane those two lie in
      dx /= long; dy /= long; dz /= long; let wide = 0, ex = 0, ey = 0, ez = 0; for (let i = a + 1; i < b; i++) { const u = P[i * 3] - x, v = P[i * 3 + 1] - y, w = P[i * 3 + 2] - z, k = u * dx + v * dy + w * dz, p = u - dx * k, q = v - dy * k, r = w - dz * k, d = p * p + q * q + r * r; if (d > wide) { wide = d; ex = p; ey = q; ez = r; } } wide = Math.sqrt(wide); if (wide >= SMALL) return;
      if (wide >= THIN) { const nx = (dy * ez - dz * ey) / wide, ny = (dz * ex - dx * ez) / wide, nz = (dx * ey - dy * ex) / wide; for (let i = a + 1; i < b; i++) if (Math.abs((P[i * 3] - x) * nx + (P[i * 3 + 1] - y) * ny + (P[i * 3 + 2] - z) * nz) > .0025) return; }
    }
    for (let i = a; i < b; i++) this.mor[i * 4 + 3] = 255;
  }
  /** Settle this primitive's exact shade of the current paint. */
  private shade(r = this.rand()) {
    this.settle(); const { c, vary } = this.cur;
    const k = 1 + (r - 0.5) * 2 * vary; this.lot = Math.floor(r * 97.31 % 1 * 256);
    this.rgb = [Math.min(255, ((c >> 16) & 255) * k), Math.min(255, ((c >> 8) & 255) * k), Math.min(255, (c & 255) * k)];
  }
  /** Append a vertex in local space and return its number. */
  private vert(p: V3, n: V3, u: number, v: number, dim = 1): number {
    const m = this.m, i = this.nv++;
    const x = m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3];
    const y = m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7];
    const z = m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11];
    // Adequate for the rotations and gentle scales used in this kit.
    let a = m[0] * n[0] + m[1] * n[1] + m[2] * n[2], b = m[4] * n[0] + m[5] * n[1] + m[6] * n[2], c = m[8] * n[0] + m[9] * n[1] + m[10] * n[2];
    const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.nor[i * 4] = Math.round(a * 127); this.nor[i * 4 + 1] = Math.round(b * 127); this.nor[i * 4 + 2] = Math.round(c * 127);
    let shade = dim;
    if (this.ao.height > 0) {
      const t = Math.max(0, Math.min(1, (y - this.ao.level) / this.ao.height));
      shade *= this.ao.floor + (1 - this.ao.floor) * t;
    }
    this.col[i * 4] = this.rgb[0]; this.col[i * 4 + 1] = this.rgb[1]; this.col[i * 4 + 2] = this.rgb[2]; this.col[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, shade)) * 255);
    this.aux[i * 4] = this.cur.m + 16 * this.cur.v; this.aux[i * 4 + 1] = Math.round(this.cur.glow * 255); this.aux[i * 4 + 2] = Math.round(this.cur.wind * 255); this.aux[i * 4 + 3] = Math.round(this.sky * 255);
    this.tex[i * 2] = u; this.tex[i * 2 + 1] = v; this.mor[i * 4] = this.age; this.mor[i * 4 + 1] = this.lot; this.mor[i * 4 + 2] = this.damp; this.mor[i * 4 + 3] = this.aux[i * 4] % 16 === M.leaf ? 0 : this.out;
    this.rim[i * 4] = this.rim[i * 4 + 1] = this.rim[i * 4 + 2] = this.rim[i * 4 + 3] = 0;
    return i;
  }
  private face(a: number, b: number, c: number) { this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }

  /** A net of corners, `rows` by `cols` meshes of it, for whatever has to say for itself where its pattern lies: bark round a limb, or a leaf that isn't flat. Counter-clockwise from the front when u goes right and v goes up. */
  net(rows: number, cols: number, at: (r: number, c: number) => { p: V3; n: V3; u: number; v: number; dim?: number; /** Of the paint's own. */ wind?: number; /** 0 a whole leaf, 1 none of it left: for the ragged end of something. */ thin?: number; /** Here, instead of everywhere: how worn, how damp and what color, for ground (land/spread.ts). */ worn?: number; damp?: number; c?: number; /** No mesh is laid that touches this corner. */ out?: boolean }): this {
    const leaf = this.cur.m === M.leaf && this.cur.v >= 4; this.shade(); this.grow((rows + 1) * (cols + 1), leaf ? 0 : rows * cols * 6); const s = this.nv, w = cols + 1, w0 = this.cur.wind, gaps = new Set<number>();
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const q = at(r, c); this.cur.wind = min1(w0 * (q.wind ?? 1)); const i = this.vert(q.p, q.n, q.u, q.v, q.dim ?? 1); if (q.thin) this.mor[i * 4 + 3] = Math.round(q.thin * 255); if (q.worn !== undefined) this.mor[i * 4] = Math.round(q.worn * 255); if (q.damp !== undefined) this.mor[i * 4 + 2] = Math.round(q.damp * 255); if (q.c !== undefined) for (let j = 0; j < 3; j++) this.col[i * 4 + j] = q.c >> 16 - 8 * j & 255; if (q.out) gaps.add(i); } this.cur.wind = w0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = s + r * w + c; if (gaps.size && (gaps.has(a) || gaps.has(a + 1) || gaps.has(a + w) || gaps.has(a + w + 1))) continue; if (leaf) this.grown.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); else { this.face(a, a + 1, a + w + 1); this.face(a, a + w + 1, a + w); } }
    return this;
  }
  /**
   * Leaves, as a picture on a card (see tools/matter/sprays.py): it grows from `at` along `dir`, `long` by `wide` meters, lying across `side`.
   * `out` is the way the light should think it faces, which in a tree is away from the middle of it. The card hangs by `droop` and is folded along its stem by `cup`.
   * Unless it keeps `still`, because there is a wall behind it, it turns round its stem to whoever looks (see TURN in paint.ts): nobody ever sees one from the edge.
   */
  spray(at: V3, dir: V3, side: V3, long: number, wide: number, opt: { out?: V3; dim?: number; tip?: number; droop?: number; cup?: number; rows?: number; root?: number; free?: number; flip?: boolean; still?: boolean; u?: readonly [number, number]; v?: readonly [number, number] } = {}): this {
    const rows = opt.rows ?? 2, cup = opt.cup ?? 0, cols = cup ? 2 : 1, n = unit(cross(side, dir)), out = opt.out ?? n, [u0, u1] = opt.u ?? [0, 1], [v0, v1] = opt.v ?? [0, 1], w0 = this.cur.wind, dim = opt.dim ?? 1, tip = opt.tip ?? dim, droop = opt.droop ?? 0, first = this.nv, stem = cup || opt.still ? null : this.step(dir), grown = stem ? Math.hypot(...stem) : 1, way = stem && octa(stem);
    this.shade(); this.grow((rows + 1) * (cols + 1), 0);
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const t = r / rows, s = c / cols - .5, hang = t * t * droop * long, lift = cup * wide * Math.abs(s) * 2, a = long * t, b = wide * s; this.cur.wind = w0 * ((opt.root ?? .25) + (1 - (opt.root ?? .25)) * t) * (opt.free ?? 1);
      const i = this.vert([at[0] + dir[0] * a + side[0] * b + n[0] * lift, at[1] + dir[1] * a + side[1] * b + n[1] * lift - hang, at[2] + dir[2] * a + side[2] * b + n[2] * lift], out, u0 + (u1 - u0) * (opt.flip ? .5 - s : .5 + s), v0 + (v1 - v0) * t, dim + (tip - dim) * t) * 4;
      if (way) { const q = this.step([side[0] * b, side[1] * b, side[2] * b]); for (let j = 0; j < 3; j++) this.rim[i + j] = Math.round(q[j] * 1000); this.rim[i + 3] = Math.round(Math.sign(b) * (a * grown * 1000 + 1)); this.mor[i] = way[0]; this.mor[i + 2] = way[1]; }
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = first + r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1; this.grown.push(a, b, e, a, e, d); } this.cur.wind = w0;
    return this;
  }
  tri(a: V3, b: V3, c: V3): this {
    this.grow(3, 3); this.shade();
    const n = unit(cross(sub(b, a), sub(c, a)));
    this.face(this.vert(a, n, 0, 0), this.vert(b, n, len(sub(b, a)), 0), this.vert(c, n, 0, len(sub(c, a))));
    return this;
  }
  /** Counter-clockwise when seen from the front. */
  quad(a: V3, b: V3, c: V3, d: V3, keep = false): this {
    if (!keep) this.shade();
    this.grow(4, 6);
    const n = unit(cross(sub(c, a), sub(d, b)));
    // Run the grain down the longer side.
    const w = (len(sub(b, a)) + len(sub(c, d))) / 2, h = (len(sub(d, a)) + len(sub(c, b))) / 2;
    const long = w >= h;
    const uv: [number, number][] = long ? [[0, 0], [w, 0], [w, h], [0, h]] : [[0, 0], [0, w], [h, w], [h, 0]];
    const o = this.rand() * 40;
    const i = this.vert(a, n, uv[0][0] + o, uv[0][1]); this.vert(b, n, uv[1][0] + o, uv[1][1]); this.vert(c, n, uv[2][0] + o, uv[2][1]); this.vert(d, n, uv[3][0] + o, uv[3][1]);
    this.face(i, i + 1, i + 2); this.face(i, i + 2, i + 3); if (this.eased) this.ease(i);
    return this;
  }
  /** Write down where the corners of the face that starts at vertex i are, so its edges can be found again. */
  private ease(i: number) {
    const P = this.pos, far = (a: number, b: number) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) * 1000, [lo, hi] = this.span;
    const w = (far(i, i + 1) + far(i + 3, i + 2)) / 4, h = (far(i, i + 3) + far(i + 1, i + 2)) / 4 / (hi - lo); if (w > 32700 || h > 32700 || w < .1 || h < .1) return;
    const y0 = (lo * 2 - 1) * h, y1 = (hi * 2 - 1) * h; for (const [j, x, y] of [[0, -w, y0], [1, w, y0], [2, w, y1], [3, -w, y1]] as const) { const q = (i + j) * 4; this.rim[q] = x; this.rim[q + 1] = y; this.rim[q + 2] = w; this.rim[q + 3] = h; }
  }
  /** One pane of a window that has a room behind it, in the local XY plane. `o` is the whole opening. All the panes of a window look into the same room. */
  pane(x0: number, y0: number, x1: number, y1: number, z: number, o: { x: number; y: number; w: number; h: number }, tilt = 0): this {
    const i = this.nv, X = o.x + o.w / 2, Y = o.y + o.h / 2, s = this.girth(), q = this.apply([X, Y, 0]), lot = Math.floor(Math.abs(Math.sin(q[0] * 12.99 + q[1] * 39.35 + q[2] * 78.23) * 43758.55) % 1 * 256); this.quad([x0, y0, z], [x1, y0, z + tilt], [x1, y1, z + tilt], [x0, y1, z]);
    for (const [j, x, y] of [[0, x0, y0], [1, x1, y0], [2, x1, y1], [3, x0, y1]] as const) { const a = (i + j) * 4; this.rim[a] = (x - X) * s * 1000; this.rim[a + 1] = (y - Y) * s * 1000; this.rim[a + 2] = o.w * s * 500; this.rim[a + 3] = o.h * s * 500; this.mor[a + 1] = lot; } return this;
  }
  /** Glass you can see through, in the local XY plane. One sheet does for both sides of it. */
  clear(x0: number, y0: number, x1: number, y1: number, z = 0, tilt = 0): this { const was = this.cur, rgb = this.rgb; this.paint({ c: 0xdfe8e2, m: M.glass, v: 1, vary: 0 }).pane(x0, y0, x1, y1, z, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, tilt); this.cur = was; this.rgb = rgb; return this; }
  /** Same as quad, visible from behind as well. */
  sheet(a: V3, b: V3, c: V3, d: V3): this { this.quad(a, b, c, d); return this.quad(d, c, b, a, true); }

  /** Centred on x and z, sitting on y. */
  box(w: number, h: number, d: number, x = 0, y = 0, z = 0, open: { top?: boolean; bottom?: boolean } = {}): this {
    this.shade(); this.eased = true;
    const X = w / 2, Z = d / 2;
    const p = (sx: number, sy: number, sz: number): V3 => [x + sx * X, y + sy * h, z + sz * Z];
    const ring = (lo: number, hi: number) => {
      this.span = [lo, hi];
      this.quad(p(-1, lo, 1), p(1, lo, 1), p(1, hi, 1), p(-1, hi, 1), true);
      this.quad(p(1, lo, -1), p(-1, lo, -1), p(-1, hi, -1), p(1, hi, -1), true);
      this.quad(p(1, lo, 1), p(1, lo, -1), p(1, hi, -1), p(1, hi, 1), true);
      this.quad(p(-1, lo, -1), p(-1, lo, 1), p(-1, hi, 1), p(-1, hi, -1), true);
    };
    // A tall wall gets an extra edge where the grime stops.
    const base = this.apply([x, y, z])[1], cut = this.ao.height > 0 ? (this.ao.level + this.ao.height - base) / h : 0;
    if (cut > 0.02 && cut < 0.7 && h > 0.7) { ring(0, cut); ring(cut, 1); } else ring(0, 1);
    this.span = [0, 1];
    if (open.top !== true) this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), true);
    if (open.bottom !== true) this.quad(p(-1, 0, -1), p(1, 0, -1), p(1, 0, 1), p(-1, 0, 1), true);
    this.eased = false;
    return this;
  }
  /** A box with its long edges eased, for anything a hand might rest on. */
  soft(w: number, h: number, d: number, x = 0, y = 0, z = 0, bevel = 0.02): this {
    const b = Math.min(bevel, w / 2.2, h / 2.2, d / 2.2);
    this.shade();
    // The faces are flat and only the turn between them is round, as on anything that was ever sanded, molded or stuffed.
    const X = w / 2 - b, Z = d / 2 - b, steps = b * this.girth() > .028 && Math.max(w, h, d) > .28 ? 2 : 1, turns: { a: number; at: V2 }[] = [];
    for (const [q, cx, cz] of [[0, X, Z], [1, X, -Z], [2, -X, -Z], [3, -X, Z]] as const) for (let i = 0; i <= steps; i++) turns.push({ a: Math.PI / 2 * (1 - q - i / steps), at: [cx, cz] });
    const n = turns.length, rows: { y: number; r: number; up: number }[] = []; for (let i = 0; i <= steps; i++) { const t = Math.PI / 2 * i / steps; rows.push({ y: b - b * Math.cos(t), r: Math.sin(t), up: -Math.cos(t) }); } for (let i = 0; i <= steps; i++) { const t = Math.PI / 2 * i / steps; rows.push({ y: h - b + b * Math.sin(t), r: Math.cos(t), up: Math.sin(t) }); }
    this.grow(rows.length * (n + 1) + 2 * n, (rows.length - 1) * n * 6 + 6 * n); const base = this.nv, o = this.rand() * 40, tall = h > Math.max(w, d), wide = w >= d;
    let v = 0; rows.forEach((q, j) => { if (j) v += Math.hypot(q.y - rows[j - 1].y, (q.r - rows[j - 1].r) * b); let u = 0, was: V3 | null = null; for (let i = 0; i <= n; i++) { const c = turns[i % n], cs = Math.cos(c.a), sn = Math.sin(c.a), p: V3 = [x + c.at[0] + cs * b * q.r, y + q.y, z + c.at[1] + sn * b * q.r]; if (was) u += len(sub(p, was)); was = p; this.vert(p, unit([cs * q.r, q.up, sn * q.r]), tall ? v + o : u + o, tall ? u : v); } });
    const m = n + 1; for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) { const a = base + r * m + i; this.face(a, a + 1, a + m + 1); this.face(a, a + m + 1, a + m); }
    for (const up of [0, 1]) { const q = rows[up ? rows.length - 1 : 0], s = this.nv; for (const c of turns) { const px = c.at[0] + Math.cos(c.a) * b * q.r, pz = c.at[1] + Math.sin(c.a) * b * q.r; this.vert([x + px, y + q.y, z + pz], [0, up ? 1 : -1, 0], (wide ? px : pz) + o, wide ? pz : px); } for (let i = 1; i + 1 < n; i++) if (up) this.face(s, s + i, s + i + 1); else this.face(s, s + i + 1, s + i); }
    return this;
  }
  /** A straight square timber between two points. */
  beam(a: V3, b: V3, w: number, h = w, keep = false): this {
    if (!keep) this.shade();
    const d = sub(b, a), l = len(d);
    if (l < 1e-6) return this;
    const f = scale(d, 1 / l);
    let s = cross(f, [0, 1, 0]);
    s = len(s) < 1e-3 ? [1, 0, 0] : unit(s);
    const u = cross(s, f);
    const c = (e: V3, i: number, j: number): V3 => [e[0] + s[0] * i * w / 2 + u[0] * j * h / 2, e[1] + s[1] * i * w / 2 + u[1] * j * h / 2, e[2] + s[2] * i * w / 2 + u[2] * j * h / 2];
    this.eased = true;
    this.quad(c(a, -1, 1), c(b, -1, 1), c(b, -1, -1), c(a, -1, -1), true);
    this.quad(c(a, 1, -1), c(b, 1, -1), c(b, 1, 1), c(a, 1, 1), true);
    this.quad(c(a, 1, 1), c(b, 1, 1), c(b, -1, 1), c(a, -1, 1), true);
    this.quad(c(a, -1, -1), c(b, -1, -1), c(b, 1, -1), c(a, 1, -1), true);
    this.quad(c(a, 1, -1), c(a, 1, 1), c(a, -1, 1), c(a, -1, -1), true);
    this.quad(c(b, -1, -1), c(b, -1, 1), c(b, 1, 1), c(b, 1, -1), true);
    this.eased = false;
    return this;
  }
  /**
   * Stitch a skin over a series of rings. Every ring has the same number of
   * points, counter-clockwise when seen from the far end looking back.
   */
  skin(rings: V3[][], opt: { crisp?: boolean; caps?: boolean; closed?: boolean; flat?: boolean; keep?: boolean; dim?: (ring: number, point: number) => number; paint?: (ring: number, point: number) => Paint | number | undefined; /** Where on its sheet a point is, for something the sheet was not wrapped round. */ uv?: (p: V3) => V2; /** How much of its own light each ring gives. */ glow?: (ring: number) => number } = {}): this {
    const n = rings[0].length, closed = opt.closed !== false, span = closed ? n : n - 1;
    if (!opt.keep) this.shade();
    if (opt.flat || opt.paint) {
      const saved = { ...this.cur }, rgb = this.rgb;
      for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < span; i++) {
        const j = (i + 1) % n, p = opt.paint?.(r, i);
        if (p !== undefined) { this.paint(p); this.shade(); } else { this.cur = saved; this.rgb = rgb; }
        this.quad(rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i], true);
      }
      this.cur = saved; this.rgb = rgb;
    } else {
      // Smooth normals from the neighbouring points on the surface.
      this.grow(rings.length * 2 * (span + 1), (rings.length - 1) * span * 6);
      const from: number[] = [], to: number[] = [];
      let v = 0;
      for (let r = 0; r < rings.length; r++) {
        if (r) v += len(sub(rings[r][0], rings[r - 1][0]));
        // A corner somebody turned on a lathe stays a corner.
        const edge = !!opt.crisp && r > 0 && r < rings.length - 1 && this.turns(rings[r - 1], rings[r], rings[r + 1]);
        for (const side of edge ? [-1, 1] : [0]) { if (side <= 0) from[r] = to[r] = this.nv; if (side > 0) to[r] = this.nv;
        let u = 0;
        for (let i = 0; i <= span; i++) {
          const k = i % n;
          if (i) u += len(sub(rings[r][k], rings[r][(i - 1) % n]));
          const prev = closed ? rings[r][(k + n - 1) % n] : rings[r][Math.max(0, k - 1)], next = closed ? rings[r][(k + 1) % n] : rings[r][Math.min(n - 1, k + 1)];
          const down = rings[side > 0 ? r : Math.max(0, r - 1)][k], up = rings[side < 0 ? r : Math.min(rings.length - 1, r + 1)][k];
          let nn = cross(sub(next, prev), sub(up, down));
          if (len(nn) < 1e-9) nn = sub(rings[r][k], this.middle(rings[r]));
          const t = opt.uv?.(rings[r][k]); if (opt.glow) this.cur = { ...this.cur, glow: opt.glow(r) }; this.vert(rings[r][k], unit(nn), t ? t[0] : v, t ? t[1] : u, opt.dim?.(r, k) ?? 1);
        } }
      }
      for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < span; i++) {
        const a = to[r] + i, b = from[r + 1] + i;
        this.face(a, a + 1, b + 1); this.face(a, b + 1, b);
      }
    }
    if (opt.caps) { this.cover(rings[0], true); this.cover(rings[rings.length - 1], false); }
    return this;
  }
  /** Whether the way up a turned thing bends sharply at this ring. */
  private turns(a: V3[], b: V3[], c: V3[]): boolean { let sum = 0, n = 0; for (let i = 0; i < b.length; i += Math.max(1, b.length >> 2)) { const p = sub(b[i], a[i]), q = sub(c[i], b[i]), l = len(p) * len(q); if (l < 1e-9) continue; sum += (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / l; n++; } return n > 0 && sum / n < .80; }
  private middle(ring: V3[]): V3 { const c: V3 = [0, 0, 0]; for (const p of ring) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; } return scale(c, 1 / ring.length); }
  /** Close a ring with a flat fan. */
  fan(ring: V3[], flip = false): this { this.shade(.5); return this.cover(ring, flip); }
  /** The same, as a part of something that has its color already. */
  protected cover(ring: V3[], flip: boolean): this {
    this.grow(ring.length + 1, ring.length * 3);
    const c = this.middle(ring);
    let n: V3 = [0, 0, 0];
    for (let i = 0; i < ring.length; i++) n = add(n, cross(sub(ring[i], c), sub(ring[(i + 1) % ring.length], c)));
    n = unit(flip ? scale(n, -1) : n);
    const m = this.vert(c, n, 0, 0), s = this.nv;
    for (const p of ring) this.vert(p, n, p[0] - c[0], p[2] - c[2]);
    for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length; if (flip) this.face(m, s + j, s + i); else this.face(m, s + i, s + j); }
    return this;
  }
  /** Turned on a vertical axis. The profile runs from bottom to top as [radius, y]. */
  lathe(profile: V2[], seg = 12, x = 0, y = 0, z = 0, opt: { caps?: boolean; flat?: boolean; arc?: number; glow?: (ring: number) => number } = {}): this {
    const arc = opt.arc ?? Math.PI * 2, closed = arc >= Math.PI * 2 - 1e-6; if (!opt.flat && seg > 4) seg = this.round(seg, Math.max(...profile.map(p => p[0])), arc / (Math.PI * 2)); const n = closed ? seg : seg + 1;
    const rings = profile.map(([r, h]) => Array.from({ length: n }, (_, i): V3 => { const a = -i / seg * arc; return [x + Math.max(r, 1e-4) * Math.cos(a), y + h, z + Math.max(r, 1e-4) * Math.sin(a)]; }));
    // A plate is cut out of a sheet. A post is wrapped in one.
    let R = 0, lo = Infinity, hi = -Infinity; for (const [r, h] of profile) { R = Math.max(R, r); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    return this.skin(rings, { closed, flat: opt.flat, crisp: true, caps: opt.caps !== false && closed, ...(hi - lo < .4 * R ? { uv: p => [p[0], p[2]] as V2 } : {}), ...(opt.glow ? { glow: opt.glow } : {}) });
  }
  cyl(r: number, h: number, x = 0, y = 0, z = 0, seg = 10, top = r): this {
    // Straight sides and a crisp rim.
    return this.lathe([[r, 0], [top, h]], seg, x, y, z);
  }
  ball(rx: number, ry = rx, rz = rx, x = 0, y = 0, z = 0, seg = 10, rows = 7): this {
    const rings: V3[][] = [], big = Math.max(rx, rz); if (seg > 5 && this.cur.m !== M.stone) { const s = this.round(seg, big, .92); rows = Math.max(rows, Math.round(rows * Math.min(1.8, s / seg))); seg = s; }
    for (let j = 0; j <= rows; j++) {
      const t = -Math.PI / 2 + Math.PI * j / rows, c = Math.max(Math.cos(t), 1e-3), s = Math.sin(t);
      rings.push(Array.from({ length: seg }, (_, i): V3 => { const a = -i / seg * Math.PI * 2; return [x + rx * c * Math.cos(a), y + ry * s, z + rz * c * Math.sin(a)]; }));
    }
    return this.skin(rings);
  }
  /** A round section swept along a path. Radius can vary from end to end. */
  tube(path: V3[], r: number | ((t: number) => number), seg = 6, caps = true): this {
    if (path.length < 2) return this;
    const rad = typeof r === 'number' ? () => r : r; if (seg > 4) seg = Math.max(seg, Math.min(16, this.round(seg, Math.max(rad(0), rad(.5), rad(1)), .82)));
    let up: V3 = Math.abs(unit(sub(path[1], path[0]))[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0];
    const rings = path.map((p, i) => {
      const f = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      const s = unit(cross(f, up)); up = cross(s, f);
      const q = rad(i / (path.length - 1));
      return Array.from({ length: seg }, (_, j): V3 => { const a = -j / seg * Math.PI * 2, c = Math.cos(a) * q, d = Math.sin(a) * q; return [p[0] + s[0] * c + up[0] * d, p[1] + s[1] * c + up[1] * d, p[2] + s[2] * c + up[2] * d]; });
    });
    return this.skin(rings, { caps });
  }
  /** Hanging cable or rope between two points. */
  sag(a: V3, b: V3, drop: number, r = 0.02, steps = 10, seg = 5): this {
    const from = this.nv, path = Array.from({ length: steps + 1 }, (_, i): V3 => {
      const t = i / steps, p = lerp3(a, b, t);
      return [p[0], p[1] - drop * 4 * t * (1 - t), p[2]];
    });
    this.tube(path, r, seg, false);
    // Sunlight blurs out the shadow of a long thin line before it reaches the
    // ground. Keep its real tube, including the seam, for every other purpose.
    if (r <= .024 && len(sub(b, a)) > 4) {
      const stride = (this.nv - from) / path.length, radius = Math.round(r * this.girth() * 10000);
      // No bevel on a wire. Use those four shorts to carry the local axis
      // and the negative radius in tenths of a millimetre to the camera.
      for (let i = 0; i < path.length; i++) {
        const axis = unit(this.step(sub(path[Math.min(i + 1, steps)], path[Math.max(0, i - 1)])));
        for (let j = 0; j < stride; j++) {
          const p = (from + i * stride + j) * 4;
          this.mor[p + 3] = 254;
          for (let k = 0; k < 3; k++) this.rim[p + k] = Math.round(axis[k] * 32767);
          this.rim[p + 3] = -radius;
        }
      }
      this.from = this.nv;
    }
    return this;
  }
  /** A ring lying in the local XY plane. Tyres, hoops, lifebelts. */
  torus(R: number, r: number, x = 0, y = 0, z = 0, seg = 16, sides = 7, arc = Math.PI * 2): this {
    const closed = arc >= Math.PI * 2 - 1e-6; if (seg > 8) seg = this.round(seg, R, 1.12 * arc / (Math.PI * 2)); if (sides > 4) sides = Math.max(sides, Math.min(14, this.round(sides, r, .8)));
    const path = Array.from({ length: seg + (closed ? 0 : 1) }, (_, i) => i / seg * arc);
    const rings = path.map(a => Array.from({ length: sides }, (_, j): V3 => { const b = j / sides * Math.PI * 2, q = R + r * Math.cos(b); return [x + q * Math.cos(a), y + q * Math.sin(a), z - r * Math.sin(b)]; }));
    if (closed) rings.push(rings[0]);
    return this.skin(rings);
  }
  /** Flat polygon in XZ pushed upwards, points counter-clockwise from above. */
  prism(poly: V2[], y: number, h: number): this {
    this.shade();
    const lo = poly.map(([a, b]): V3 => [a, y, b]), hi = poly.map(([a, b]): V3 => [a, y + h, b]);
    const flip = area(poly) > 0;
    const A = flip ? [...lo].reverse() : lo, B = flip ? [...hi].reverse() : hi;
    this.eased = poly.length < 9; this.skin([A, B], { flat: true, keep: true }); this.eased = false;
    this.cover(B, false); this.cover(A, true);
    return this;
  }
  /** A run of boards filling w (along x) by d (along z), each its own shade. */
  boards(w: number, d: number, x: number, y: number, z: number, opt: { board?: number; gap?: number; thick?: number; along?: 'x' | 'z'; wobble?: number } = {}): this {
    const board = opt.board ?? 0.19, gap = opt.gap ?? 0.012, thick = opt.thick ?? 0.045, along = opt.along ?? 'x', wob = opt.wobble ?? 0.006;
    const across = along === 'x' ? d : w, run = along === 'x' ? w : d, n = Math.max(1, Math.round(across / board)), step = across / n;
    for (let i = 0; i < n; i++) {
      const o = -across / 2 + step * (i + 0.5), dy = (this.rand() - 0.5) * 2 * wob, trim = (this.rand() - 0.5) * wob * 4;
      if (along === 'x') this.box(run + trim, thick, step - gap, x, y - thick + dy, z + o, { bottom: true });
      else this.box(step - gap, thick, run + trim, x + o, y - thick + dy, z, { bottom: true });
    }
    return this;
  }
  /** Painted letters. Strokes, not a font file. Drawn in local XY facing +Z. */
  letters(text: string, height: number, x = 0, y = 0, z = 0, opt: { weight?: number; track?: number; align?: 'left' | 'middle' | 'right'; depth?: number; hand?: number } = {}): this {
    const weight = opt.weight ?? height * 0.15, track = opt.track ?? 0.26, hand = opt.hand ?? 0, k = height / 6, was = this.cur;
    // Signwriting has no shine on it to lose the letters in.
    if (was.m === M.paint && !was.v) this.cur = { ...was, v: 1 }; this.shade();
    const width = measure(text, track) * k;
    let pen = x - (opt.align === 'left' ? 0 : opt.align === 'right' ? width : width / 2);
    for (const ch of text.toUpperCase()) {
      const g = GLYPHS[ch] ?? GLYPHS['?'];
      const jx = hand ? (this.rand() - 0.5) * hand * height : 0, jy = hand ? (this.rand() - 0.5) * hand * height : 0;
      for (const line of g.lines) for (let i = 0; i + 1 < line.length; i++) {
        const a: V2 = [pen + line[i][0] * k + jx, y + line[i][1] * k + jy], b: V2 = [pen + line[i + 1][0] * k + jx, y + line[i + 1][1] * k + jy];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * weight / 2, oy = dx / l * weight / 2, ex = dx / l * weight * 0.36, ey = dy / l * weight * 0.36;
        this.quad([a[0] - ex - ox, a[1] - ey - oy, z], [b[0] + ex - ox, b[1] + ey - oy, z], [b[0] + ex + ox, b[1] + ey + oy, z], [a[0] - ex + ox, a[1] - ey + oy, z], true);
      }
      pen += (g.w + track * 6) * k;
    }
    this.cur = was; return this;
  }

  get vertices() { return this.nv; }
  get triangles() { return (this.ni + this.grown.length) / 3; }
  build(): Mesh {
    this.settle(); const index = new Uint32Array(this.ni + this.grown.length); index.set(this.idx.subarray(0, this.ni)); index.set(this.grown, this.ni);
    return {
      position: this.pos.slice(0, this.nv * 3), normal: this.nor.slice(0, this.nv * 4), color: this.col.slice(0, this.nv * 4),
      aux: this.aux.slice(0, this.nv * 4), uv: this.tex.slice(0, this.nv * 2), edge: this.rim.slice(0, this.nv * 4), more: this.mor.slice(0, this.nv * 4), index, ...(this.grown.length ? { leaf: this.ni } : {}), ...(this.wood.length ? { trees: Float32Array.from(this.wood) } : {}), anchors: { ...this.anchors },
      lights: this.lights.slice(), floors: this.floors.slice(), solids: this.solids.slice(), zones: this.zones.slice(), marks: { ...this.marks },
    };
  }
}

const area = (p: V2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; };

// A signwriter's alphabet on a 4 by 6 grid. Original strokes.
interface Glyph { w: number; lines: V2[][] }
const g = (w: number, ...s: string[]): Glyph => ({ w, lines: s.map(l => l.split(' ').map(p => p.split(',').map(Number) as V2)) });
const GLYPHS: Record<string, Glyph> = {
  ' ': g(2), A: g(4, '0,0 2,6 4,0', '.8,2.2 3.2,2.2'), B: g(3.6, '0,0 0,6 2.4,6 3.3,5.2 3.3,4 2.4,3.2 0,3.2', '2.4,3.2 3.6,2.3 3.6,.9 2.6,0 0,0'),
  C: g(3.8, '3.8,5 2.8,6 1.2,6 0,4.7 0,1.3 1.2,0 2.8,0 3.8,1'), D: g(3.8, '0,0 0,6 2.2,6 3.8,4.6 3.8,1.4 2.2,0 0,0'), E: g(3.2, '3.2,6 0,6 0,0 3.2,0', '0,3.1 2.6,3.1'),
  F: g(3.1, '3.1,6 0,6 0,0', '0,3.1 2.5,3.1'), G: g(4, '3.8,5 2.8,6 1.2,6 0,4.7 0,1.3 1.2,0 2.8,0 4,1 4,2.8 2.4,2.8'), H: g(3.8, '0,0 0,6', '3.8,0 3.8,6', '0,3.1 3.8,3.1'),
  I: g(0.4, '.2,0 .2,6'), J: g(2.8, '2.8,6 2.8,1.2 1.8,0 .8,0 0,1'), K: g(3.7, '0,0 0,6', '3.5,6 0,2.4', '1.3,3.6 3.7,0'), L: g(3, '0,6 0,0 3,0'),
  M: g(4.8, '0,0 0,6 2.4,2 4.8,6 4.8,0'), N: g(3.9, '0,0 0,6 3.9,0 3.9,6'), O: g(4.2, '1.3,0 0,1.4 0,4.6 1.3,6 2.9,6 4.2,4.6 4.2,1.4 2.9,0 1.3,0'),
  P: g(3.5, '0,0 0,6 2.5,6 3.5,5.1 3.5,3.7 2.5,2.8 0,2.8'), Q: g(4.2, '1.3,0 0,1.4 0,4.6 1.3,6 2.9,6 4.2,4.6 4.2,1.4 2.9,0 1.3,0', '2.6,1.7 4.4,-.4'),
  R: g(3.6, '0,0 0,6 2.5,6 3.5,5.1 3.5,3.8 2.5,3 0,3', '1.9,3 3.6,0'), S: g(3.5, '3.4,5.1 2.5,6 1,6 0,5.1 0,4 .9,3.2 2.6,2.8 3.5,2 3.5,.9 2.5,0 1,0 0,.9'),
  T: g(3.8, '0,6 3.8,6', '1.9,6 1.9,0'), U: g(3.8, '0,6 0,1.3 1.2,0 2.6,0 3.8,1.3 3.8,6'), V: g(4, '0,6 2,0 4,6'), W: g(5.4, '0,6 1.3,0 2.7,4.4 4.1,0 5.4,6'),
  X: g(3.8, '0,0 3.8,6', '0,6 3.8,0'), Y: g(3.8, '0,6 1.9,3 3.8,6', '1.9,3 1.9,0'), Z: g(3.6, '0,6 3.6,6 0,0 3.6,0'),
  '0': g(3.6, '1.1,0 0,1.4 0,4.6 1.1,6 2.5,6 3.6,4.6 3.6,1.4 2.5,0 1.1,0'), '1': g(1.6, '0,4.8 1.4,6 1.4,0'), '2': g(3.4, '0,4.9 1,6 2.5,6 3.4,5 3.4,3.9 0,0 3.4,0'),
  '3': g(3.4, '0,5.2 .9,6 2.4,6 3.3,5.2 3.3,3.9 2.2,3.2 1.2,3.2', '2.2,3.2 3.4,2.3 3.4,.9 2.4,0 .9,0 0,.8'), '4': g(3.6, '2.7,0 2.7,6 0,1.7 3.6,1.7'),
  '5': g(3.4, '3.2,6 .4,6 .2,3.4 2.2,3.7 3.4,2.7 3.4,1.1 2.3,0 .9,0 0,.8'), '6': g(3.5, '3.1,5.6 2.2,6 1.1,6 0,4.5 0,1.2 1,0 2.5,0 3.5,1 3.5,2.5 2.5,3.5 1,3.5 0,2.6'),
  '7': g(3.3, '0,6 3.3,6 1.2,0'), '8': g(3.5, '1,3.2 0,4 0,5.2 .9,6 2.6,6 3.5,5.2 3.5,4 2.5,3.2 1,3.2 0,2.3 0,.9 1,0 2.5,0 3.5,.9 3.5,2.3 2.5,3.2'),
  '9': g(3.5, '.4,.4 1.3,0 2.4,0 3.5,1.5 3.5,4.8 2.5,6 1,6 0,5 0,3.5 1,2.5 2.5,2.5 3.5,3.4'), '.': g(0.5, '.2,0 .3,.25'), ',': g(0.6, '.4,.4 .1,-.8'), "'": g(0.4, '.2,6 .2,4.6'),
  '-': g(2.2, '0,2.9 2.2,2.9'), '&': g(4.2, '4.2,0 .9,4.3 .9,5.3 1.6,6 2.4,6 3,5.2 2.8,4.2 .2,2.3 0,1.1 .9,0 2.4,0 4,2.6'), ':': g(0.5, '.2,1 .3,1.25', '.2,3.6 .3,3.85'),
  '!': g(0.5, '.2,6 .2,1.8', '.2,0 .3,.25'), '?': g(3, '0,4.9 .9,6 2.1,6 3,5 3,4 1.5,2.8 1.5,1.8', '1.5,0 1.6,.25'), '/': g(2.6, '0,-.4 2.6,6.4'), '+': g(2.8, '0,2.8 2.8,2.8', '1.4,1.4 1.4,4.2'), '=': g(2.8, '0,3.6 2.8,3.6', '0,2 2.8,2'), '’': g(0.4, '.2,6 .2,4.6'),
};
const measure = (t: string, track: number) => { let w = 0; for (const ch of t.toUpperCase()) w += (GLYPHS[ch] ?? GLYPHS['?']).w + track * 6; return w - track * 6; };

/** Wires throw no shade, small things are for the eye only, leaves are drawn in a material of their own and clear glass in another, so they go last, in that order, and somebody has to know where each begins. Any pass that throws triangles out leaves that count wrong; this puts it right. */
export function combed(m: Mesh): Mesh {
  const { index: I, aux: A } = m, n = I.length, Q = m.more, which = (t: number) => { const id = A[I[t] * 4], f = id % 16; return id === CLEAR ? 5 : f === M.leaf ? id >= 4 * 16 ? 4 : 0 : f === M.ground ? 0 : Q?.[I[t] * 4 + 3] === 255 ? 2 : Q?.[I[t] * 4 + 3] === NEAR ? 3 : Q?.[I[t] * 4 + 3] === 254 ? 1 : 0; }, many = [0, 0, 0, 0, 0, 0]; let mixed = false, last = 0;
  for (let t = 0; t < n; t += 3) { const w = which(t); many[w] += 3; if (w < last) mixed = true; last = Math.max(last, w); }
  const to = [0]; for (let i = 0; i < 5; i++) to.push(to[i] + many[i]); delete m.wire; delete m.fine; delete m.near; delete m.leaf; delete m.clear; if (many[1]) m.wire = to[1]; if (many[2]) m.fine = to[2]; if (many[3]) m.near = to[3]; if (many[4]) m.leaf = to[4]; if (many[5]) m.clear = to[5]; if (!mixed) return m;
  const out = new Uint32Array(n); for (let t = 0; t < n; t += 3) { const w = which(t); out[to[w]++] = I[t]; out[to[w]++] = I[t + 1]; out[to[w]++] = I[t + 2]; } m.index = out; return m;
}

/** Clear glass, as a kind. How long a thing has to be before it counts, and how thick. */
const CLEAR = M.glass + 16, SMALL = .05, THIN = .007;
/** The mark on a corner of something made for arm's length. */
export const NEAR = 253;
/** What glows here is lamplight that somebody painted on, for whoever looks in from too far off for the lamps themselves to count. */
export const LAMPLIT = 64;

/** A direction in two bytes. */
function octa(d: V3): [number, number] {
  const l = Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) || 1; let x = d[0] / l, y = d[1] / l; if (d[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
  return [Math.round((x * .5 + .5) * 255), Math.round((y * .5 + .5) * 255)];
}

/** Merge several finished meshes, keeping their anchors. */
export function weld(parts: Mesh[]): Mesh {
  let v = 0, i = 0;
  for (const p of parts) { v += p.position.length / 3; i += p.index.length; }
  const out: Mesh = { position: new Float32Array(v * 3), normal: new Int8Array(v * 4), color: new Uint8Array(v * 4), aux: new Uint8Array(v * 4), uv: new Float32Array(v * 2), edge: new Int16Array(v * 4), more: new Uint8Array(v * 4), index: new Uint32Array(i), anchors: {}, lights: [], floors: [], solids: [], zones: [], marks: {} };
  let a = 0, b = 0;
  for (const p of parts) {
    out.position.set(p.position, a * 3); out.normal.set(p.normal, a * 4); out.color.set(p.color, a * 4); out.aux.set(p.aux, a * 4); out.uv.set(p.uv, a * 2); if (p.edge) out.edge!.set(p.edge, a * 4); if (p.more) out.more!.set(p.more, a * 4);
    for (let j = 0; j < p.index.length; j++) out.index[b + j] = p.index[j] + a;
    a += p.position.length / 3; b += p.index.length;
    if (p.bed) out.bed = p.bed; if (p.trees) out.trees = out.trees ? Float32Array.from([...out.trees, ...p.trees]) : p.trees; Object.assign(out.anchors, p.anchors); Object.assign(out.marks, p.marks); out.lights.push(...p.lights); out.floors.push(...p.floors); out.solids.push(...p.solids); out.zones.push(...p.zones);
  }
  return parts.some(p => p.fine !== undefined || p.leaf !== undefined || p.clear !== undefined) ? combed(out) : out;
}
