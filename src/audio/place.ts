// How far away a thing is, as an ear would put it: later, thinner, softer, to
// one side, and with the other bank's opinion a moment behind.
import { LAND } from '../core/places.ts';
import type { Ground } from './cues/maker.ts';
import { clamp, db } from './dsp.ts';
import type { Room, XYZ } from './types.ts';

/** Metres a second, on a warm evening over water. */
export const WARM = 24, SPEED = 331.3 * Math.sqrt(1 + WARM / 273.15);
export const lateness = (metres: number): number => metres / SPEED;
export interface Ear { at: XYZ; facing: XYZ; room: Room }
export interface Carried {
  /** metres, and seconds on the way */
  far: number; late: number;
  gain: number;
  /** Hz: what is left of the top, and where the bottom begins */
  top: number; bottom: number;
  /** -1 left .. 1 right */
  pan: number;
  /** 0 beside you .. 1 mostly room */
  loose: number;
}
export const away = (a: XYZ, b: XYZ): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

type Box = { x0: number; x1: number; z0: number; z1: number };
/** What the walls are like, for somebody on the other side of them: Hz that still get through, and dB lost. */
const HOUSES: readonly (Box & { id: string; top: number; loss: number })[] = [
  { id: 'hangar', ...LAND.hangar, top: 1700, loss: -7 },        // the big doors are never quite shut
  { id: 'kitchen', ...LAND.kitchen, top: 1500, loss: -8 },
  { id: 'hall', ...LAND.hall, top: 1500, loss: -8 },
  { id: 'bait', ...LAND.bait, top: 2300, loss: -6 },            // and the window over the bait shop is open from May to October
];
export const house = (p: XYZ): string | null => { for (const h of HOUSES) if (p[0] >= h.x0 && p[0] <= h.x1 && p[2] >= h.z0 && p[2] <= h.z1 && p[1] < 14) return h.id; return null; };
/** Which echo to use. Two rooms can both be wooden and one of them holds two hundred people. */
export type Space = 'open' | 'hall' | 'cabin' | 'iron' | 'water' | 'cloth';
export const space = (ear: Ear): Space => ear.room === 'wood' ? (house(ear.at) === 'hall' ? 'hall' : 'cabin') : ear.room;

/** From there to here. `reach` is how many metres off a sound can be before it starts to fall away. */
export function carry(ear: Ear, at: XYZ | undefined, reach: number, dry = false): Carried {
  if (!at) return { far: 0, late: 0, gain: 1, top: 22000, bottom: 0, pan: 0, loose: 0 };
  const dx = at[0] - ear.at[0], dy = at[1] - ear.at[1], dz = at[2] - ear.at[2], far = Math.hypot(dx, dy, dz), flat = Math.hypot(dx, dz);
  const f = Math.hypot(ear.facing[0], ear.facing[2]) || 1, fx = ear.facing[0] / f, fz = ear.facing[2] / f, near = smoothstep(0.25, 1.6, flat);
  // Facing north is -Z, and then east is on your right.
  const side = flat > 1e-6 ? (dx * -fz + dz * fx) / flat : 0, ahead = flat > 1e-6 ? (dx * fx + dz * fz) / flat : 1;
  let gain = 1 / Math.sqrt(1 + (far / reach) * (far / reach)), top = 20000 / (1 + far / 70), bottom = far > 12 ? 265 * (1 - Math.exp(-(far - 12) / 95)) : 0;
  if (ahead < 0) top *= 1 + 0.42 * ahead * near;              // behind you, ears point the other way
  const mine = house(ear.at), its = house(at), indoors = ear.room === 'wood' || ear.room === 'iron' || ear.room === 'cloth';
  let walls = 0; for (const h of HOUSES) if ((h.id === mine) !== (h.id === its) && (h.id === mine || h.id === its)) { top = Math.min(top, h.top); gain *= db(h.loss); walls++; }
  if (!walls && indoors && !mine && far > 11) { top = Math.min(top, 2100); gain *= db(-6); }      // a bus, a wheelhouse, somebody's shop
  if (ear.room === 'water' && !dry) { top = Math.min(top, 560); bottom = 0; gain *= db(-5); }
  const loose = indoors || ear.room === 'water' ? smoothstep(1.5, 18, far) : smoothstep(14, 160, far);
  return { far, late: lateness(far), gain, top: Math.max(180, top), bottom, pan: 0.86 * side * near, loose };
}
const smoothstep = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export interface Slap extends Carried { /** after the sound itself, seconds */ after: number }
/** What the two banks send back. Quay walls, sheds, the yard's iron: hard, flat, and four hundred and fifty metres apart. */
export function slaps(ear: Ear, at: XYZ, reach: number): Slap[] {
  if (ear.room === 'water') return []; const direct = away(ear.at, at), out: Slap[] = [];
  for (const [wall, into, keeps] of [[LAND.westShore, 1, 0.72], [LAND.eastShore + 2, -1, 0.6]] as const) {
    if ((at[0] - wall) * into < 3 || (ear.at[0] - wall) * into < -60) continue;     // you have to be out in front of a wall for it to answer
    const c = carry(ear, [2 * wall - at[0], at[1], at[2]], reach), after = lateness(c.far - direct); if (after < 0.028) continue;
    out.push({ ...c, after, gain: c.gain * keeps * ((ear.at[0] - wall) * into < 0 ? 0.4 : 1), top: Math.min(c.top, 2600), bottom: Math.max(c.bottom, 190) });
  }
  return out;
}
/** What a boot would find there. Boats are decks wherever they are, and anywhere we do not know is the ordinary floor of the room. */
export function underfoot(at: XYZ, room: Room): Ground {
  const [x, y, z] = at, where = house(at), P = LAND.yardPier, Q = LAND.townPier;
  if (room === 'water' || y < -0.5) return 'silt'; if (room === 'cloth') return 'rug';
  if (where === 'hangar') return room === 'wood' ? 'board' : y > 4.4 ? 'grate' : 'concrete'; if (where === 'kitchen') return 'concrete'; if (where) return 'board';
  if (room === 'iron') return y > 4.4 ? 'grate' : 'concrete';
  for (const p of [P, Q]) if (x >= p.x0 && x <= p.x1 && Math.abs(z) <= p.z + 0.6 && y > 1.4) return 'plank';
  if (x > LAND.westShore - 2 && x < LAND.eastShore - 2) return 'deck';
  if (room === 'wood') return 'board'; if (x < LAND.gate + 1.5 || x > 326 || z > 100) return 'dirt';
  return 'stone';
}
