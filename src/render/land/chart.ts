// The lie of the land for a mile round. Two banks, a river that is really the
// sea coming in and going out, salt marsh as flat as a table with creeks wound
// through it, and dry ground where the trees start. Heights in meters over the
// water on an ordinary tide. Nothing here knows how to draw.
import type { Bed } from '../kit.ts';
import { dice } from '../pieces/grow.ts';

export type P2 = readonly [number, number];
type Run = readonly P2[];
/** Read a line drawn on the chart: x at a given distance up or down the river. */
const read = (r: Run, s: number): number => { if (s <= r[0][0]) return r[0][1]; for (let i = 1; i < r.length; i++) if (s <= r[i][0]) { const [a, p] = r[i - 1], [b, q] = r[i], t = (s - a) / (b - a), u = t * t * (3 - 2 * t); return p + (q - p) * (t + u) / 2; } const [a, p] = r[r.length - 2], [b, q] = r[r.length - 1]; return q + (q - p) / (b - a) * (s - b); };
/** One bank, one way along it. `wet` is as far out as anything grows, `firm` is where the trees start. Both are x at so many meters from the town. */
export interface Reach { bank: 1 | -1; way: 1 | -1; from: number; wet: Run; firm: Run }
export const REACHES: readonly Reach[] = [
  // Up the river, on the town's side: the marsh opens out behind the fish tables and goes on until it is somebody else's.
  { bank: 1, way: -1, from: 59, wet: [[60, 212], [92, 203], [135, 188], [195, 176], [265, 184], [345, 200], [430, 176], [560, 96], [700, -20], [860, -190], [1050, -420], [1300, -760]], firm: [[60, 217.5], [78, 221], [98, 239], [125, 262], [165, 300], [235, 352], [330, 372], [430, 330], [560, 236], [700, 118], [860, -40], [1050, -250], [1300, -560]] },
  // Down it, on the town's side. Marsh Row stands in this, on legs.
  { bank: 1, way: 1, from: 59, wet: [[60, 212], [86, 207], [128, 194], [185, 186], [255, 198], [345, 220], [465, 252], [620, 330], [800, 470], [1000, 640], [1300, 930]], firm: [[60, 214.4], [72, 217], [92, 231], [118, 241], [165, 246], [262, 268], [345, 330], [465, 402], [620, 500], [800, 640], [1000, 820], [1300, 1110]] },
  { bank: -1, way: -1, from: 59, wet: [[60, -238], [92, -231], [145, -220], [205, -218], [265, -230], [355, -262], [485, -330], [640, -470], [800, -690], [1000, -960], [1300, -1290]], firm: [[60, -241], [86, -246], [142, -262], [205, -296], [268, -340], [355, -398], [485, -480], [640, -640], [800, -870], [1000, -1150], [1300, -1500]] },
  { bank: -1, way: 1, from: 44, wet: [[45, -238], [76, -229], [122, -219], [195, -220], [285, -240], [425, -274], [600, -372], [800, -520], [1000, -700], [1300, -980]], firm: [[45, -241], [82, -246], [152, -266], [222, -300], [305, -340], [425, -390], [600, -490], [800, -640], [1000, -830], [1300, -1130]] },
];
// Above the 560 m sounding the whole river turns west. The town marsh
// crosses x = 0 and its trees follow. Divide the reaches in open water.
const [townUp, , yardUp] = REACHES;
export const townBend = (x: number, z: number): boolean =>
  x <= 0 && z < -560 && x * 2 > read(townUp.wet, -z) + read(yardUp.wet, -z);
/** Which reach this is abreast of, or none: the two towns look after their own waterfronts. */
export const reachAt = (x: number, z: number): Reach | null => {
  const town = x > 0 || townBend(x, z);
  for (const r of REACHES) if (town === (r.bank > 0) && (z > 0) === (r.way > 0) && Math.abs(z) >= r.from) return r;
  return null;
};
/** 0 where the last grass stands in the water, 1 where the first tree stands. Under 0 is river. */
export const across = (r: Reach, x: number, z: number): number => { const s = Math.abs(z), a = read(r.wet, s), b = read(r.firm, s); return (x - a) / (b - a); };
export const shore = (r: Reach, s: number): P2 => [read(r.wet, s), read(r.firm, s)];

const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i: number, j: number) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Slow lumps, 0..1. */
export const noise = (x: number, z: number): number => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

// ---- creeks
/** A stretch of creek: where, how wide between its lips, how deep in the middle. */
interface Bend { x: number; z: number; w: number; d: number }
/** Somewhere a creek still has to set off from. */
interface Start { r: Reach; x: number; z: number; way: number; long: number; wide: number; depth: number; from: number }
let known: Bend[][] | null = null;
/** Water finds its way in by going round. Each creek sets off from the river and wanders until there is hardly any of it left, and smaller ones do the same out of its sides. None of them crosses another. */
export function creeks(): Bend[][] {
  if (known) return known; const out: Bend[][] = [], roll = dice(90210), next: Start[] = [], taken = new Map<number, number>(), cell = (x: number, z: number) => Math.floor(x / 3) * 4096 + Math.floor(z / 3);
  for (const r of REACHES) for (let s = r.from + 26 + 12 * roll(); s < 640;) { const [a, b] = shore(r, s), room = Math.abs(b - a), wide = Math.min(15, 2.6 + room * .06 * (.6 + .9 * roll())); next.push({ r, x: a - r.bank * 3, z: r.way * s, way: (r.bank > 0 ? 0 : Math.PI) + (roll() - .5) * .9, long: room * (1.3 + .5 * roll()), wide, depth: 0, from: -1 }); s += 34 + room * .30 + 30 * roll(); }
  for (let q = 0; q < next.length; q++) {
    const { r, long, wide, depth, from } = next[q], me = q, step = 2, n = Math.round(long / step), swing = .8 + .5 * roll(), wave = wide * 7 + 15 + 12 * roll(), off = roll() * 6.283, line: Bend[] = []; let { x, z } = next[q], slow = 0, last = 4;
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.max(.7, wide * (1 - t) ** .75), d = Math.min(1.9, .45 + w * .22) * (1 - .55 * t); line.push({ x, z, w, d }); slow = (slow + (roll() - .5) * .10) * .985;
      const a = next[q].way + slow + swing * Math.sin(i * step / wave * 6.283 + off) * Math.min(1, t * 5 + .2); x += Math.cos(a) * step; z += Math.sin(a) * step; const u = across(r, x, z); if (u > .97 || u < -.06 && i > 6 || Math.abs(z) < r.from + 9) break;
      // Somebody else's water a little way ahead: stop here, and leave the grass between.
      const feel = w * .5 + 5; let met = false; for (const e of [-.6, 0, .6]) { const o = taken.get(cell(x + Math.cos(a + e) * feel, z + Math.sin(a + e) * feel)); if (o !== undefined && o !== me && !(o === from && i < 8)) met = true; } if (met) break;
      const half = Math.ceil(w / 6 + .4); for (let c = -half; c <= half; c++) for (let e = -half; e <= half; e++) { const k = cell(x + c * 3, z + e * 3); if (!taken.has(k)) taken.set(k, me); }
      if (depth < 2 && i > last && roll() < step / (wide * 3 + 15)) { const s = roll() < .5 ? -1 : 1, m = w * (.40 + .22 * roll()); if (m > .8) { last = i + 4; next.push({ r, x, z, way: a + s * (.8 + .55 * roll()), long: Math.min(long * (1 - t), 24 + m * 24 * (.6 + .8 * roll())), wide: m, depth: depth + 1, from: me }); } }
    }
    if (line.length > 5) out.push(line);
  }
  return known = out;
}

/** How much the creeks have taken out, on a grid. Working it out once is quicker than asking every creek every time. */
interface Cut { x0: number; z0: number; nx: number; nz: number; size: number; deep: Float32Array }
let cut: Cut | null = null;
function carved(): Cut {
  if (cut) return cut; const size = 1.5, x0 = -520, z0 = -720, nx = Math.ceil(960 / size), nz = Math.ceil(1440 / size), deep = new Float32Array(nx * nz);
  for (const line of creeks()) for (const b of line) {
    const lip = b.w / 2 + 2.2 + b.d * .7, i0 = Math.max(0, Math.floor((b.x - lip - x0) / size)), i1 = Math.min(nx - 1, Math.ceil((b.x + lip - x0) / size)), j0 = Math.max(0, Math.floor((b.z - lip - z0) / size)), j1 = Math.min(nz - 1, Math.ceil((b.z + lip - z0) / size));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = Math.hypot(x0 + i * size - b.x, z0 + j * size - b.z), h = (b.d + .62) * (1 - ease(b.w * .22, lip, q)); if (h > deep[j * nx + i]) deep[j * nx + i] = h; }
  }
  return cut = { x0, z0, nx, nz, size, deep };
}
/** The most any creek has taken inside a square: whether there is one there at all, for somebody who can only look at the corners. */
export function creekIn(x: number, z: number, size: number): number {
  const c = carved(), i0 = Math.max(0, Math.floor((x - c.x0) / c.size)), i1 = Math.min(c.nx - 1, Math.ceil((x + size - c.x0) / c.size)), j0 = Math.max(0, Math.floor((z - c.z0) / c.size)), j1 = Math.min(c.nz - 1, Math.ceil((z + size - c.z0) / c.size)); let most = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = c.deep[j * c.nx + i]; if (d > most) most = d; } return most;
}
/** Meters the creeks have taken off the marsh here. */
export function creek(x: number, z: number): number {
  const c = carved(), u = (x - c.x0) / c.size, v = (z - c.z0) / c.size, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= c.nx - 1 || j >= c.nz - 1) return 0; const f = u - i, g = v - j, q = j * c.nx + i, d = c.deep; return (d[q] * (1 - f) + d[q + 1] * f) * (1 - g) + (d[q + c.nx] * (1 - f) + d[q + c.nx + 1] * f) * g;
}

// ---- heights
export const TABLE = .44, FIRM = 2.05;
/** Dry land away from the water. It is flat here. What looks like a hill from the river is trees. */
export const dry = (x: number, z: number): number => FIRM + .16 * Math.sin(x * .07 + z * .05) + .9 * (noise(x * .011 + 7, z * .011) - .5) * ease(260, 420, Math.hypot(x, z)) + 1.6 * ease(480, 1100, Math.hypot(x, z)) * noise(x * .004, z * .004 + 3);
/** The road to Marsh Row and on round to the bridge. It goes over the marsh on a bank that somebody has to keep putting back. */
export const ROAD: readonly P2[] = [[249, 95.6], [249.6, 130], [252, 170], [253, 214], [258, 252], [286, 300], [350, 372], [470, 490], [650, 640]];
export const offRoad = (x: number, z: number): number => { if (x < 235 || z < 90) return 99; let d = 99; for (let i = 0; i + 1 < ROAD.length; i++) { const [a, b] = ROAD[i], [c, e] = ROAD[i + 1], u = c - a, v = e - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };
/** Somebody comes along the roads every spring with a saw on a pole. From here, which way the nearest one is, and how far to where nothing may hang low any more. */
export function pruned(x: number, z: number): [number, number, number] | null {
  let best: [number, number, number] | null = null, least = 24; const to = (a: number, b: number, half: number) => { const d = Math.hypot(a - x, b - z); if (d - half < least && d > .01) { least = d - half; best = [(a - x) / d, (b - z) / d, d - half]; } };
  to(249, Math.max(-92, Math.min(96, z)), 6.4); for (let i = 0; i + 1 < ROAD.length; i++) { const [a, b] = ROAD[i], [c, e] = ROAD[i + 1], u = c - a, v = e - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v)); to(a + u * t, b + v * t, 3.1); } return best;
}
/** Islands of dry ground out in the marsh. Hammocks, people call them: cabbage palms and an oak that can swim. */
export const HAMMOCKS: readonly (readonly [number, number, number])[] = [[236, -196, 15], [292, -268, 21], [238, -316, 13], [258, 330, 18], [306, 402, 24], [-252, -214, 14], [-300, -316, 22], [-250, 190, 15], [-300, 330, 22], [-318, 452, 20]];
/** Where the railway runs: x at this z. It leaves town along the river and turns away from it. */
export const railAt = (z: number): number => { const c = Math.max(0, Math.abs(z) - (z < 0 ? 119.6 : 104.6)) / 370; return -249.5 - 190 * c * c; };
/** Ground that was carted in, to put something on. */
export const MADE: readonly (readonly [number, number, number])[] = [[-366, -394, 27]];
/** Where the railway goes over water on legs. */
export const trestle = (z: number): boolean => { const x = railAt(z); return creek(x, z) > .42; };
/** Sand the river put down for now: where, half as long and wide as it is, which way it lies, how far it stands out. */
export const BARS: readonly (readonly [number, number, number, number, number, number])[] = [[40, 640, 66, 12, 1.42, .36], [-96, 500, 44, 8.5, 1.78, .27], [170, 1190, 130, 24, .35, .42], [-420, 1120, 120, 22, -.5, .38]];
/** The top of one, or a long way down. A little bent, the way the tide leaves things. */
export function bar(x: number, z: number): number { let h = -9; for (const [bx, bz, l, w, ry, up] of BARS) { const dx = x - bx, dz = z - bz; if (Math.abs(dx) > l + w * 3 || Math.abs(dz) > l + w * 3) continue; const c = Math.cos(ry), s = Math.sin(ry), u = (dx * c + dz * s) / l, v = (dz * c - dx * s) / w + 1.1 * u * u - .3, q = Math.hypot(u, v) * (.86 + .28 * noise(x * .045 + bx, z * .045)); h = Math.max(h, q < 1 ? up * (1 - q * q) : (1 - q) * 1.9); } return h; }
export function height(x: number, z: number): number { const b = bar(x, z); return b > -5.5 ? Math.max(b, floor(x, z)) : floor(x, z); }
/** The bank of the marsh road, `o` from its middle where the road is `y` high: a shoulder to walk on, then down at a slope that holds, and at its foot into the ground. */
export const shoulder = (x: number, z: number, o: number, y = 2.2): number => { const land = height(x, z); return o > 7.5 ? z > 280 ? -.3 : land - .08 : Math.max(land + .012, y - .055 - .04 * (o - 2.75) - .5 * Math.max(0, o - 4.6)); };
/** Where that bank is laid down, from the edge of the road outward. */
export const BANK = [2.75, 3.7, 4.6, 6, 7.6] as const;
/** What is underfoot beside the road along Marsh Row: the bank between two of its threads, or the ground if that is higher. */
export const beside = (x: number, z: number): number => {
  let d = 99, u = 0, v = 0; for (let i = 0; i < 6; i++) { const [a, b] = ROAD[i], [c, e] = ROAD[i + 1], p = c - a, q = e - b, t = clamp(((x - a) * p + (z - b) * q) / (p * p + q * q)), f = x - a - p * t, g = z - b - q * t, l = Math.hypot(f, g); if (l < d) { d = l; u = f / (l || 1); v = g / (l || 1); } }
  const land = height(x, z), i = BANK.findIndex(o => o >= d); if (i < 0) return land; const a = BANK[Math.max(0, i - 1)], b = BANK[Math.max(1, i)], y = (o: number) => shoulder(x + u * (o - d), z + v * (o - d), o); return Math.max(land, y(a) + (y(b) - y(a)) * Math.max(0, (d - a) / (b - a))) + .02;
};
function floor(x: number, z: number): number {
  const r = reachAt(x, z); if (!r) { const e = x > 0 ? x - 214 : -240 - x; return e > 5 ? dry(x, z) : Math.max(-5.5, e < 0 ? e * .22 : e * .4); }
  const s = Math.abs(z), [a, b] = shore(r, s), room = Math.abs(b - a), m = (x - a) * r.bank, wob = (noise(x * .09, z * .09) - .5) * 3 + (noise(x * .028 + 40, z * .028) - .5) * 9 * ease(80, 170, s), e = m + wob * Math.min(1, room / 40), near = Math.min(1, room / 26);
  // Out in the river, up the mud, over the lip where the tallest grass is, and flat after that.
  const bank = e < 0 ? -.62 + e * (.13 + .10 * near) - .5 * ease(-6, -26, e) : -.62 + (TABLE + .17 + .62) * ease(-1, 4.5, e) - .17 * ease(4, 16, e); let h = Math.max(-5.5, bank) + (e > 3 ? (noise(x * .21, z * .21) - .5) * .12 : 0);
  // The far side of it: needle rush, then a yard of bank with bushes on it, then trees.
  const up = room - m + wob * .5; let land = ease(Math.min(15, room * .42), -1.5, up); for (const [hx, hz, hr] of HAMMOCKS) { const q = Math.hypot(x - hx, z - hz) * (.72 + .62 * noise(x * .062 + hx, z * .062)) + wob * .4; if (q < hr * 1.5) land = Math.max(land, .86 * ease(hr * 1.35, hr * .55, q)); }
  for (const [hx, hz, hr] of MADE) land = Math.max(land, ease(hr * 1.2, hr * .95, Math.max(Math.abs(x - hx), Math.abs(z - hz) * 1.35)));
  { const o = offRoad(x, z); if (o < 9) land = Math.max(land, ease(8.5, 3.6, o)); } h = Math.max(h, h + (dry(x, z) - h) * land); const c = creek(x, z); h -= c * (1 - ease(.12, .55, land)) * ease(-4, 2, e); if (r.bank < 0) { const o = Math.abs(x - railAt(z)); if (o < 6.4) h += Math.max(0, 1.93 - h) * ease(6.4, 2.3, o) * (1 - ease(.22, .5, c)); } return h;
}
/** What is on the ground: 0 mud, 1 all grass and litter. */
export const cover = (h: number): number => ease(.02, .34, h);
/** The river's own copy: how deep it is, for coloring it. */
export function bed(): Bed { const size = 3, x0 = -521, z0 = -701, w = 321, h = 468, data = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) data[j * w + i] = Math.round(clamp((height(x0 + i * size, z0 + j * size) + 2.6) / 3.4) * 255); return { x0, z0, w, h, size, data }; }
