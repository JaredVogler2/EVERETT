// How the town side lies. Front Street is flat because it was mud. Cooper's Rise
// is not, because it was a goat path. World coordinates, +X east and uphill,
// +Z south.
import { LAND } from '../../../core/places.ts';
import type { Kit } from '../../kit.ts';

export const Y = LAND.bankTop, UP = Y + 0.1, F = LAND.front, R = LAND.rise;
/** Across Front Street, west to east: pavement, road, pavement, front doors. */
export const STREET = { x0: F.x0, west: 246.55, east: 251.3, line: F.x1, crown: 248.95, z0: F.z0, z1: F.z1, rails: [248.3, 249.42] } as const;
/** Where the road runs straight out onto the landing, flush. */
export const LANES: readonly (readonly [number, number])[] = [[-7.4, -0.5], [7.9, 13.4]];

/** Height of the Rise along its middle. Two places where a horse would stop. */
const CLIMB: readonly (readonly [number, number])[] = [[251, 2.12], [253, 2.16], [257, 2.46], [262, 3.14], [266, 3.84], [269, 4.38], [273, 4.86], [282, 6.56], [288, 7.16], [296, 8.06], [301, 8.76], [305, 9.36], [308, 9.68], [317, 11.62], [323, 12.32], [330, 12.96], [345, 13.2], [400, 13.2]];
export function riseAt(x: number): number {
  if (x <= CLIMB[0][0]) return CLIMB[0][1];
  for (let i = 1; i < CLIMB.length; i++) if (x <= CLIMB[i][0]) { const [a, p] = CLIMB[i - 1], [b, q] = CLIMB[i]; return p + (q - p) * (x - a) / (b - a); }
  return CLIMB[CLIMB.length - 1][1];
}
/** The street between its walls, and the two flights where the footway gives up being a slope. */
export const RISE = { z0: R.z - R.w / 2, z1: R.z + R.w / 2, road: [-5.95, -2.15], top: 331, foot: 253, flights: [{ x0: 273, x1: 282, side: -1, n: 11 }, { x0: 308, x1: 317, side: 1, n: 13 }] } as const;

const smooth = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** The hill behind the gardens. One knuckle of old dune that nobody could farm. */
export function hillAt(x: number, z: number): number {
  const d = Math.abs(z - R.z), late = 12 * smooth((d - 9) / 26), along = riseAt(Math.min(338, Math.max(253, x - late))) - Y, across = 1 - 0.6 * smooth((d - 14) / 40) - 0.4 * smooth((d - 48) / 62), beyond = 1 - 0.62 * smooth((x - 352) / 120);
  const lumps = 0.35 * Math.sin(x * 0.083 + z * 0.051) + 0.25 * Math.sin(x * 0.041 - z * 0.13);
  return Y - 0.05 + Math.max(0, along * across * beyond + lumps * smooth((x - 268) / 14) * smooth((d - 18) / 10));
}

/** Where the turf is cut to that shape, and so how high it lies between the cuts. Anything thin that rests on the grass has to ask for this. */
export const TURF = { x: [264, 268, 272, 277, 282, 288, 294, 300, 306, 312, 319, 325, 331, 336, 342, 349, 358, 370, 386, 404, 430], south: [12.4, 18, 24, 31, 39, 48, 58, 70, 84, 100, 120, 150] } as const;
export function turf(x: number, z: number): number {
  const X = TURF.x, Z = TURF.south; if (x < X[0] || z < Z[0] || x >= X[X.length - 1] || z >= Z[Z.length - 1]) return hillAt(x, z); const i = X.findLastIndex(v => v <= x), j = Z.findLastIndex(v => v <= z), u = (x - X[i]) / (X[i + 1] - X[i]), v = (z - Z[j]) / (Z[j + 1] - Z[j]), h = (a: number, b: number) => hillAt(X[i + a], Z[j + b]);
  return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
}

/** A garden held up by a wall: its level, and the stretch of the Rise it stands on. side -1 is north. */
export interface Lot { id: string; side: -1 | 1; x0: number; x1: number; y: number; wall: 'brick' | 'stone' | 'plaster' | 'timber' | 'open' }
export const LOTS: readonly Lot[] = [
  { id: 'lime', side: -1, x0: 262.2, x1: 269.6, y: 4.55, wall: 'stone' }, { id: 'jasmine', side: -1, x0: 269.6, x1: 277.7, y: 5.85, wall: 'plaster' }, { id: 'gus', side: -1, x0: 277.7, x1: 289.7, y: 7.02, wall: 'stone' }, { id: 'hens', side: -1, x0: 289.7, x1: 304.6, y: 8.55, wall: 'timber' }, { id: 'vane', side: -1, x0: 304.6, x1: 319, y: 10.85, wall: 'brick' },
  { id: 'nell', side: 1, x0: 261.6, x1: 267.4, y: 3.35, wall: 'brick' }, { id: 'pump', side: 1, x0: 267.4, x1: 275.4, y: 4.62, wall: 'open' }, { id: 'grape', side: 1, x0: 275.4, x1: 286.2, y: 6.95, wall: 'stone' }, { id: 'oak', side: 1, x0: 286.2, x1: 297, y: 8.0, wall: 'plaster' }, { id: 'dell', side: 1, x0: 297, x1: 309.6, y: 9.2, wall: 'brick' }, { id: 'top', side: 1, x0: 309.6, x1: 322.5, y: 12.05, wall: 'brick' },
];
/** How far back the gardens go, north and south. */
export const BACK = { n: -21.5, s: 12.4 } as const;
/** Two one-room homes on either side of the lane. Shared with the far bank. */
export const OAK = { x0: 290.90, x1: 296.35, z0: 5.85, z1: 11.64, door: 291.84, step: .215, eave: 2.63, ridge: 4.10, wall: 0x659694 } as const;
export const HENS = { x0: 291.36, x1: 298.18, z0: -20.89, z1: -16.15, door: 296.91, step: .36, eave: 2.54, ridge: 3.74, wall: 0xd0baa1 } as const;
export const OAK_TREE = { x: 288.46, z: 7.24 } as const;
export const lot = (id: string): Lot => LOTS.find(l => l.id === id)!;

// The buildings people go into, written once so that walls, floors, windows and
// people agree. y is the ground floor.
export const NELL = { x0: 253.35, x1: 261.4, z0: 0.55, z1: 7.7, y: 2.66, up: 5.5, eave: 8.15, ridge: 10.5, window: { z: 3.15, y: 6.28, w: 1.12, h: 1.42 }, door: { z: 1.62 } } as const;
export const GUS = { x0: 279.4, x1: 288.6, z0: -18.6, z1: -12.7, y: 7.62, eave: 10.42, ridge: 12.55, split: 285.35, porch: { z: -10.05, west: 277.95 } } as const;
export const DELL = { x0: 298.4, x1: 308.2, z0: 5.35, z1: 11.6, y: 10.24, eave: 13.0, ridge: 14.95, door: 303, porch: 3.6 } as const;
export const PUMP = { x: 271.2, z0: 5.3, z1: 8.9, w: 4.9, y: 4.62, a: [268.95, 2.9], b: [273.55, 2.75] } as const;
export const LAMP = { x: LAND.lamp.x, z: LAND.lamp.z, y: LAND.lamp.y, r: 2.72, inner: 2.3, top: 21.2, gallery: 2.95, lens: 0.46 } as const;
export const BAND = { x: 333.2, z: -7.6, r: 2.35 } as const;

/** Shops with a floor to stand on. Each is a front room and whatever is behind it. */
export const SHOPS = {
  grocer: { z0: -26.6, z1: -17.7, x1: 259.4, y: 2.26, head: 5.1, door: -19.3 },
  repair: { z0: 15.4, z1: 24.7, x1: 263.2, y: 2.24, head: 5.0, door: 23.1, back: 257.9 },
  club: { z0: 33.1, z1: 43.1, x1: 263.6, y: 2.2, head: 6.6, door: 38.1 },
} as const;

export const flat = (k: Kit, x0: number, z0: number, x1: number, z1: number, y: number) => k.floor(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2);
/** A stair or slope from a to b, `wide` across. */
export function ramp(k: Kit, ax: number, ay: number, az: number, bx: number, by: number, bz: number, wide: number) {
  const dx = bx - ax, dz = bz - az;
  k.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-dz, dx), k => { k.floor(Math.hypot(dx, dz), wide, 0, ay, 0, by); });
}
/** Block a stretch of wall between two points on the plan. */
export function block(k: Kit, ax: number, az: number, bx: number, bz: number, y: number, h: number, thick = 0.2) {
  const dx = bx - ax, dz = bz - az;
  k.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-dz, dx), k => { k.solid(Math.hypot(dx, dz) + thick, thick, 0, 0, y, h); });
}
/** The same slope as the street, as floor, between two places on it. */
export function slopeFloor(k: Kit, x0: number, x1: number, z0: number, z1: number, lift: number) {
  const cuts = [x0, ...CLIMB.map(c => c[0]).filter(x => x > x0 + 0.01 && x < x1 - 0.01), x1];
  for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1]; k.floor(b - a, z1 - z0, (a + b) / 2, riseAt(a) + lift, (z0 + z1) / 2, riseAt(b) + lift); }
}
export const climbCuts = (x0: number, x1: number): number[] => [x0, ...CLIMB.map(c => c[0]).filter(x => x > x0 + 0.01 && x < x1 - 0.01), x1];

type Opt = Record<string, string | number | boolean> | undefined;
export const num = (o: Opt, key: string, d: number): number => { const v = Number(o?.[key] ?? d); return Number.isFinite(v) ? v : d; };
export const flag = (o: Opt, key: string, d = false): boolean => { const v = o?.[key]; return v === undefined ? d : v === true || v === 1 || v === 'true'; };
export const word = <T extends string>(o: Opt, key: string, d: T, all: readonly T[]): T => { const v = o?.[key] as T; return all.includes(v) ? v : d; };
/** The last of the listed years that has already come. */
export const era = (o: Opt, years: readonly number[]): number => { const y = num(o, 'year', years[0]); let e = years[0]; for (const v of years) if (y >= v) e = v; return e; };
