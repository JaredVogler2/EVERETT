// The bones of Bellwether Air Works, written down once so that the outside, the
// inside, the light and the people all agree about where a wall is.
// World coordinates. +X east, +Z south.
import { LAND, SPOTS } from '../../../core/places.ts';

export const Y = LAND.bankTop, UP = SPOTS.office.y, H = LAND.hangar;
/** Fit complete slabs between the edges of a pour. The grass growing
 * through the expansion joints has to use the same cuts as the concrete. */
export const HANGAR_COURT = [H.x1, -251.4, H.z0, 40] as const;
export function paving(x0: number, x1: number, z0: number, z1: number) {
  const nx = Math.max(1, Math.round((x1 - x0) / 2.95)), nz = Math.max(1, Math.round((z1 - z0) / 3.05));
  return { nx, nz, w: (x1 - x0) / nx, d: (z1 - z0) / nz };
}

const court = paving(...HANGAR_COURT);
/** Keep a root next to the fence when a joint crosses it. Between those
 * cuts the nearest continuous gap runs along the outside of the gate. */
export function fenceRoot(x: number, z: number): [number, number] {
  if (z < H.z0 || z > HANGAR_COURT[3]) return [x, z];
  const a = H.x1 + Math.round((x - H.x1) / court.w) * court.w;
  const b = H.z0 + Math.round((z - H.z0) / court.d) * court.d;
  return Math.abs(x - a) < Math.abs(z - b) ? [a, z] : [x, b];
}

/** The bench and doorstep stay on the river wall even after a closure.
 * Offsets for the bench shoes are measured from the face of the wall. */
export const BENCH = { z: -3.6, leg: 1.05, out: .42, splay: .147 } as const;
export const STEP = { z: 5.1, half: .75, toe: .71 } as const;
/** The ridge runs east to west, so the river sees a gable. */
export const RIDGE = (H.z0 + H.z1) / 2;
/** Timber frames every four metres, west to east. */
export const FRAMES = Array.from({ length: 11 }, (_, i) => H.x0 + 4 * i);
/** The inner line of posts under the long girder. North of it are the bays, south of it the aisle. */
export const LINE = { z: -21, posts: [-296, -284], top: 8.1, low: 6.85 } as const;
/** Clear opening on the river side, centred on the slipway. */
export const DOOR = { z0: -29.5, z1: -14.5, top: 7.75 } as const;
/** The small door to the kitchen, in the south wall. */
export const SIDE = { x0: -285.2, x1: -283.8, top: 4.3 } as const;
export const OFFICE = { x0: -311.7, x1: -301.6, z0: -2.4, z1: 7.7, head: 8.12 } as const;
export const CATWALK = { x0: -309.9, x1: -308.1, z0: -27.6, z1: -4.5 } as const;
/** A glazed box on the south wall, just big enough for one partner to stand in and see the yard. */
export const LOOKOUT = { x0: -307.8, x1: -306.7, z1: H.z1 + 0.98, head: UP + 2.1, sill: UP + 0.92 } as const;
/** Up to the office, against its north wall, rising west. */
export const STAIR = { x0: -306.5, x1: -301.9, z0: -3.62, z1: -2.52 } as const;
/** The iron stove everybody ends up at. */
export const STOVE = { x: -288.9, z: 2.75 } as const;
/** Down from the end of the catwalk into Bay Four, falling north. */
export const LADDER = { x: -309, z0: -32.3, z1: -27.6, w: 0.96 } as const;
/** Where an aircraft's origin sits in each bay, nose toward the aisle. Turn it by CRAFT_TURN. */
export const CRAFT = { bay1: [-302.6, Y + 0.26, -13.4], bay2: [-278, Y + 0.26, -26.6], bay3: [-290, Y + 0.26, -26.6], bay4: [-302.2, Y + 0.26, -26.8] } as const;
export const CRAFT_TURN = -Math.PI / 2;

const HALF = (H.z1 - H.z0) / 2, MON = 5;
/** Outer face of the roof above a given z, monitor included. */
export const roofAt = (z: number): number => { const d = Math.abs(z - RIDGE); return d > MON ? H.eave + (HALF - d) / (HALF - MON) * 2.9 : 12.85 + (MON - d) / MON * (H.ridge - 12.85); };
/** The same roof without the monitor on top of it. */
export const slopeAt = (z: number): number => H.eave + (HALF - Math.max(MON, Math.abs(z - RIDGE))) / (HALF - MON) * 2.9;
export const MONITOR = { z0: RIDGE - MON, z1: RIDGE + MON, sill: 11.98, head: 12.78 } as const;

/** a..b runs along the wall in world x or z, y0..y1 is height. */
export interface Hole { a: number; b: number; y0: number; y1: number; kind: 'low' | 'high' | 'tall' | 'gable' | 'door' | 'light' | 'bay' }
const hole = (kind: Hole['kind'], y0: number, y1: number, ...runs: [number, number][]): Hole[] => runs.map(([a, b]) => ({ a, b, y0, y1, kind }));
export const HOLES: Record<'west' | 'north' | 'south' | 'east', Hole[]> = {
  west: [
    ...hole('low', 3.3, 5.2, [-33.1, -30.2], [-29.3, -25.95], [-25.05, -21.45], [-20.55, -17.45], [-16.55, -13.45], [-12.55, -9.45], [-8.55, -5.45]),
    ...hole('high', 6.35, 8.05, [-33.1, -30.2], [-29.3, -25.95], [-25.05, -21.45], [-20.55, -17.45], [-16.55, -13.45], [-12.55, -9.45], [-8.55, -5.45], [-1.7, 2.2], [3.2, 7.0]),
    ...hole('gable', 9.3, 11.0, [-20.4, -17.3], [-16.7, -13.3], [-12.7, -9.3], [-8.7, -5.6]),
    { a: -15.4, b: -10.6, y0: 12.0, y1: 12.78, kind: 'gable' },
  ],
  north: [
    ...hole('low', 3.3, 5.25, [-311.4, -308.35], [-307.65, -304.35], [-295.65, -292.35], [-287.65, -284.35], [-283.65, -280.35], [-275.65, -272.7]),
    ...hole('tall', 3.3, 7.95, [-303.65, -300.35]),
    ...hole('high', 6.1, 7.95, [-307.65, -304.35], [-299.65, -296.35], [-295.65, -292.35], [-291.65, -288.35], [-287.65, -284.35], [-283.65, -280.35], [-279.65, -276.35], [-275.65, -272.7]),
  ],
  south: [
    { a: SIDE.x0, b: SIDE.x1, y0: Y, y1: SIDE.top, kind: 'door' },
    ...hole('high', 5.7, 7.95, [-299.65, -296.35], [-295.65, -292.35], [-291.65, -288.35], [-287.65, -284.35], [-283.65, -280.35], [-279.65, -276.35], [-275.65, -272.6]),
    { a: LOOKOUT.x0, b: LOOKOUT.x1, y0: UP, y1: LOOKOUT.head, kind: 'bay' },
  ],
  east: [
    { a: DOOR.z0, b: DOOR.z1, y0: Y, y1: DOOR.top, kind: 'door' },
    ...hole('high', 5.4, 7.4, [-9.4, -6.2], [-5.2, -2.0], [-1.0, 2.2], [3.2, 6.6]),
  ],
};
/** Panes let into the roof slopes, each straight above something worth lighting. x range and z range. */
export const ROOFLIGHTS: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: -303.2, x1: -300.8, z0: -30.6, z1: -24.4 }, { x0: -291.2, x1: -288.8, z0: -30.6, z1: -24.4 }, { x0: -279.2, x1: -276.8, z0: -30.6, z1: -24.4 },
  { x0: -295.2, x1: -292.8, z0: -3.6, z1: 2.4 }, { x0: -279.2, x1: -276.8, z0: -3.6, z1: 2.4 },
];

export type Sign = 'works' | 'cooperative' | 'closed' | 'astley' | 'outside' | 'none';
export type FourUse = 'idle' | 'busy' | 'empty' | 'club' | 'band' | 'shut' | 'flats';
export const SIGNS: readonly Sign[] = ['works', 'cooperative', 'closed', 'astley', 'outside', 'none'];
export const FOURS: readonly FourUse[] = ['idle', 'busy', 'empty', 'club', 'band', 'shut', 'flats'];
type Opt = Record<string, string | number | boolean> | undefined;
export const num = (o: Opt, key: string, d: number, lo = -Infinity, hi = Infinity): number => { const v = Number(o?.[key] ?? d); return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : d)); };
export const word = <T extends string>(o: Opt, key: string, d: T, all: readonly T[]): T => { const v = o?.[key] as T; return all.includes(v) ? v : d; };
export const flag = (o: Opt, key: string, d: boolean): boolean => { const v = o?.[key]; return v === undefined ? d : v === true || v === 1 || v === 'true'; };
/** Nobody goes in to work there. Whose name is up is another matter. A script that has somebody at a bench in it opens it again. */
export const shutUp = (o: Opt): boolean => flag(o, 'shut', o?.sign === 'closed') && !(num(o, 'bays', 0, 0, 4) > 0 || (o?.four !== undefined && o.four !== 'shut' && o.four !== 'empty'));
/** The county has been round with boards for the low windows and a chain for the gate. */
export const chained = (o: Opt): boolean => shutUp(o) && flag(o, 'boards', o?.sign === 'closed');
/** How long after the first evening it is. Nobody minds until it matters. */
export const yearOf = (o: Opt, d = 4): number => num(o, 'year', d, 0, 99);
/** Bay Four does what it is told, or else what the number of working bays implies. */
export const fourUse = (o: Opt): FourUse => word(o, 'four', num(o, 'bays', 3, 0, 4) >= 4 ? 'busy' : 'idle', FOURS);
