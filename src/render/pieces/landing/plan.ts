// Where things stand on the landing. The square is a shared floor: carts, the
// bus, children and gulls all cross it, so nothing tall may stand between the
// bus windscreen and the ferry berth, or between the pier and Cooper's Rise.
import type { Kit } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';

export const SITE = {
  y: LAND.bankTop, up: LAND.bankTop + 0.1,
  /** Face of the quay and the inner edge of its old stones. */
  wall: LAND.eastShore, quay: 217.2,
  /** Cut into the quay beside the fish tables. Down to the north. */
  steps: { z0: -16.5, z1: -20.1, end: -21.2, x: 215.55, low: -0.3 },
  /** Lower stones where the pier comes ashore. Half its width. */
  notch: { z: 2.72 },
  /** The quay stops here and the shore takes over. */
  north: -32.5,
  island: { x0: 227, x1: 243.2, z0: -0.5, z1: 7.9 },
  laneN: { z0: -7.4, z1: -0.5 }, laneS: { z0: 7.9, z1: 13.4 },
  street: LAND.front.x0,
  oak: { x: 231, z: -11 }, palms: [{ x: 219.3, z: 18.9 }, { x: 218.1, z: 22.3 }],
  clock: { x: 228.35, z: 1.9 },
  rose: { x: 222.3, z: 0.35, r: 2.25 },
} as const;

/**
 * The bait shop, and the family over it. The outside stair climbs north along
 * the river wall. Wren sleeps with her head to the south, so that from the
 * pillow she has the door ahead of her and the window at her left shoulder.
 */
export const BAIT = {
  x0: LAND.bait.x0, x1: 230.8, z0: LAND.bait.z0, z1: LAND.bait.z1, mid: 227.4, floor: 5.5, belt: 5.3, eave: 7.45, ridge: 9.49, wall: 0.12, shop: 2.14,
  door: { z0: -24.65, z1: -23.75, top: 7.32 },
  bay: { z0: -21.0, z1: -19.6, out: 223.58, a: -20.74, b: -20.06, sill: 5.92, head: 7.1 },
  south: [{ x0: 225.4, x1: 226.5 }, { x0: 228.3, x1: 229.4 }], sill: 6.46, head: 7.52,
  stair: { x0: 222.4, x1: 223.86, z0: -19.4, z1: -23.4, end: -25.05 },
  bed: { x0: 224.16, x1: 225.02, z0: -22.12, z1: -20.12, h: 0.46 },
} as const;
/** Height of the sloping ceiling, or of the roof above it, over the plan. */
export const under = (x: number) => BAIT.eave + (BAIT.ridge - BAIT.eave) * (1 - Math.abs(x - BAIT.mid) / (BAIT.x1 - BAIT.mid));

/**
 * The hall: one good room under a slate roof that has begun to sit down, with a
 * lean-to along its back for soup. The stage is at the street end, so whoever
 * stands on it has the river, and the ferry, in the window at the far end.
 */
export const HALL = {
  x0: LAND.hall.x0, x1: LAND.hall.x1, z0: LAND.hall.z0, z1: 36.5, z2: LAND.hall.z1, mid: 30.75, floor: 2.4, eave: 6.6, ridge: 10.0, wall: 0.15, lean: 6.0, low: 4.7,
  door: { x0: 222.95, x1: 224.95, top: 4.85 },
  north: [{ x0: 226.35, x1: 227.75 }, { x0: 229.15, x1: 230.55 }, { x0: 231.95, x1: 233.35 }, { x0: 234.6, x1: 235.9 }], sill: 3.2, head: 5.85,
  west: [{ z0: 28.2, z1: 29.45, head: 5.75 }, { z0: 29.7, z1: 31.8, head: 6.75 }, { z0: 32.05, z1: 33.3, head: 5.75 }],
  hatch: { x0: 226.3, x1: 228.9, y0: 3.42, y1: 4.5 },
  stage: { x: 237, y: 3.1, z0: 26.7, z1: 35.0 },
  piano: { x: 234.75, z: 35.9 },
} as const;
/** What is pulled down over the hall's windows: how far, and what color. And the boards on the river end, which have had the paint blown off them. */
export const BLINDS = { north: [[0.9, 0xe0a254], [0.42, 0xd6964c], [0.66, 0xe3a85c], [0.5, 0xc98a45]], west: [[0.62, 0xd99a4e], [0.3, 0xe3a85c], [0.44, 0xcf9048]], glow: 0.2 } as const, RIVEREND = 0x5b4d45;
export type Use = 'club' | 'meeting' | 'gig' | 'empty' | 'dark';

/** A stair, ramp or gangplank to walk on, from a to b, `wide` across. */
export function ramp(k: Kit, ax: number, ay: number, az: number, bx: number, by: number, bz: number, wide: number) {
  const dx = bx - ax, dz = bz - az;
  k.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-dz, dx), k => { k.floor(Math.hypot(dx, dz), wide, 0, ay, 0, by); });
}
/** Flat floor given by its corners on the plan. */
export const flat = (k: Kit, x0: number, z0: number, x1: number, z1: number, y: number) => k.floor(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2);
/** Block a stretch of wall between two points on the plan. */
export function block(k: Kit, ax: number, az: number, bx: number, bz: number, y: number, h: number, thick = 0.2) {
  const dx = bx - ax, dz = bz - az;
  k.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-dz, dx), k => { k.solid(Math.hypot(dx, dz) + thick, thick, 0, 0, y, h); });
}
