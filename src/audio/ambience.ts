// What can be heard from where. A list of everything in Bellwether that goes on
// making a noise when nobody is looking at it, and which three or four of those
// matter to somebody standing just there. `bed` will take whatever it is given:
// this is only where things are when nobody has said otherwise.
import { LAND } from '../core/places.ts';
import { BEDS } from './beds.ts';
import { clamp } from './dsp.ts';
import { away, carry, house, type Ear } from './place.ts';
import type { Bed, Held, Sound, XYZ } from './types.ts';

export interface Here extends Ear {
  /** Minute of the day. */
  minute: number;
  /** Day of the year. The crossing is in the middle of October. */
  day?: number;
  weather?: 'fair' | 'haze' | 'rain' | 'storm' | 'fog';
  /** Where each of them is, while its engine is turning. */
  ferry?: XYZ; launch?: XYZ; bus?: XYZ;
  /** The nearest car of the freight, while there is one. */
  train?: XYZ;
  /** The share of the hands at the works that have something to do. Leave it out when they have gone home. */
  works?: number;
  /** How hard the machine everybody shares is working. Leave it out if it is broken, or gone. */
  machine?: number;
  /** Company, and how many of them. */
  crowd?: { at: XYZ; many: number };
}
export interface Near { bed: Bed; at?: XYZ; gain: number; busy?: number; pitch?: number; /** LUFS, by the time it gets to you. */ loud: number }

/** Something can be as wide as a river. You hear the part of it nearest to you. */
type Box = readonly [x0: number, x1: number, z0: number, z1: number, y: number];
interface Source { bed: Bed; gain: (h: Here) => number; /** Nothing here means all round you. */ in?: readonly Box[] | ((h: Here) => XYZ | undefined); busy?: (h: Here) => number; pitch?: number }

/** 1 between two hours of the day, with half an hour at either end to get going and to stop. */
const hours = (h: Here, from: number, to: number): number => { const wrap = (x: number) => ((x % 24) + 24) % 24, u = wrap(h.minute / 60 - from), long = wrap(to - from); return clamp(2 * Math.min(u, long - u), 0, 1); };
const falling = (h: Here): number => h.weather === 'storm' ? 1.25 : h.weather === 'rain' ? 0.8 : 0;
const outside = (h: Here): boolean => h.room === 'open', dry = (h: Here): boolean => h.room !== 'water';
const spot = (x: number, y: number, z: number): Box => [x, x, z, z, y], H = LAND.hangar;
const WATER: Box = [LAND.westShore, LAND.eastShore, -900, 900, 0], QUAY: Box = [LAND.townPier.x0, LAND.townPier.x1, -16, 12, 0.8], SHOP: Box = [H.x0, H.x1, H.z0, H.z1, 4];
/** Behind the houses on the Rise, down by the marsh, and the bit of the yard nobody has got round to. */
const GRASS: readonly Box[] = [[258, 330, -40, -9, 4], [262, 330, 13, 40, 5], [246, 330, 110, 400, 2], [-330, -262, 30, 45, 2]];
const beside = (h: Here, b: Box): XYZ => [clamp(h.at[0], b[0], b[1]), b[4], clamp(h.at[2], b[2], b[3])], quay = (h: Here): number => hours(h, 5, 19.5) * (1 - clamp(away(h.at, beside(h, QUAY)) / 40, 0, 1));
const nearest = (h: Here, list: readonly Box[]): XYZ => list.map(b => beside(h, b)).reduce((a, b) => away(h.at, b) < away(h.at, a) ? b : a);
/** Nobody has anything to do, and everybody is still there. */
const IDLE = 0.08;

export const SOURCES: readonly Source[] = [
  { bed: 'under', gain: h => dry(h) ? 0 : 1 },
  { bed: 'river', in: [WATER], gain: h => dry(h) ? 1 - 0.5 * quay(h) : 0 },        // the wharf has some river in it already
  { bed: 'wharf', in: [QUAY], gain: h => dry(h) ? hours(h, 5, 19.5) : 0 },
  { bed: 'gulls', in: [[WATER[0], WATER[1], -900, 900, 14]], gain: h => 0.9 * hours(h, 5.5, 19) * (h.weather === 'storm' || !dry(h) ? 0 : falling(h) ? 0.4 : 1) },
  { bed: 'wind', gain: h => !dry(h) ? 0 : outside(h) ? clamp(0.22 + h.at[1] / 26 + (h.at[0] > LAND.westShore && h.at[0] < LAND.eastShore ? 0.25 : 0) + (h.weather === 'storm' ? 0.7 : 0), 0, 1.4) : h.weather === 'storm' ? 0.35 : 0 },
  { bed: 'rain', gain: h => dry(h) ? falling(h) : 0 },
  // Indoors they are on the other side of a wall, however near.
  { bed: 'crickets', in: GRASS, gain: h => hours(h, 18.2, 3) * clamp(Math.min((h.day ?? 286) - 110, 306 - (h.day ?? 286)) / 20, 0, 1) * (falling(h) || !dry(h) ? 0 : outside(h) || house(h.at) ? 1 : 0.4) },
  { bed: 'ferryEngine', in: h => h.ferry, gain: () => 1 }, { bed: 'launchEngine', in: h => h.launch, gain: () => 1 }, { bed: 'busEngine', in: h => h.bus, gain: () => 1 }, { bed: 'train', in: h => h.train, gain: () => 1 },
  { bed: 'worksBusy', in: [SHOP], gain: h => (h.works ?? 0) >= IDLE ? 1 : 0, busy: h => h.works ?? 0 },
  // An empty building still ticks, if you are in it.
  { bed: 'worksQuiet', in: [SHOP], gain: h => h.works === undefined ? house(h.at) === 'hangar' ? 0.5 : 0 : h.works < IDLE ? 1 : 0 },
  { bed: 'machine', in: [spot(-292.5, 3.4, -4.2)], gain: h => h.machine === undefined ? 0 : 1, busy: h => h.machine ?? 0 },
  { bed: 'kitchenFan', in: [spot(-281.5, 4.6, 21.6)], gain: h => hours(h, 5.5, 21) },
  // Gus's, the one over the bait shop, and the club's freezer. The cold cupboard at the yard hums in B flat.
  { bed: 'fridge', in: [spot(281, 8.6, -17.6), spot(230.4, 6.2, -19.5), spot(258.6, 3.2, 42.4)], gain: () => 1 }, { bed: 'fridge', in: [spot(-284, 3.2, 14.6)], gain: () => 1, pitch: 0.5 },
  { bed: 'monitors', in: [spot(262.5, 3.2, 18.2)], gain: () => 1 },
  { bed: 'hallRoom', gain: h => house(h.at) === 'hall' ? 1 : 0 },
  { bed: 'crowd', in: h => h.crowd?.at, gain: h => (h.crowd?.many ?? 0) < 4 ? 0 : clamp(Math.sqrt(h.crowd!.many / 40), 0.3, 1.3) },
  // The surf is not here. It is a long way off, and somebody has to want it.
];

/** How many at once; what is too quiet to bother with, LUFS; and how far under the loudest thing nobody would miss it, dB. */
export const FEW = 4, FAINT = -55, LOST = 18;
/** What matters from here, loudest first. Whatever can be heard already is not dropped for the sake of a decibel or two. */
export function around(h: Here, already: ReadonlySet<Bed> = new Set()): Near[] {
  const best = new Map<Bed, Near>(), rank = (n: Near) => n.loud + (already.has(n.bed) ? 4 : 0);
  for (const s of SOURCES) {
    const gain = s.gain(h), at = typeof s.in === 'function' ? s.in(h) : s.in && nearest(h, s.in); if (gain < 0.02 || s.in && !at) continue;
    const b = BEDS[s.bed], n: Near = { bed: s.bed, at, gain, busy: s.busy?.(h), pitch: s.pitch ?? 0, loud: b.loud + 20 * Math.log10(gain * carry(h, at, b.reach, s.bed === 'under').gain) }, was = best.get(s.bed);
    if (rank(n) >= FAINT && (!was || n.loud > was.loud)) best.set(s.bed, n);
  }
  const all = [...best.values()].sort((a, b) => rank(b) - rank(a)); return all.filter(n => rank(n) > all[0].loud - LOST).slice(0, FEW);
}

/** Seconds a sound is kept after it stopped mattering, in case you are only standing in a doorway. */
const LINGER = 1.4;
/** Starts what can be heard and lets go of what cannot. Once a frame is fine: it looks four times a second. */
export class Ambience {
  private readonly on = new Map<Bed, { held: Held; wanted: number }>(); private looked = -Infinity; private was: XYZ | null = null; private readonly sound: Pick<Sound, 'bed'>;
  constructor(sound: Pick<Sound, 'bed'>) { this.sound = sound; }
  update(h: Here, seconds = performance.now() / 1000): void {
    if (seconds - this.looked < 0.25 && seconds >= this.looked) return; this.looked = seconds;
    // Nobody walks twenty-five metres in a quarter of a second. It was a cut, and the last place goes with it.
    const cut = this.was !== null && away(h.at, this.was) > 25; this.was = [h.at[0], h.at[1], h.at[2]];
    for (const n of around(h, new Set(this.on.keys()))) { const o = { gain: n.gain, at: n.at, busy: n.busy, pitch: n.pitch }, had = this.on.get(n.bed); if (had) { had.wanted = seconds; had.held.set(o, 0.5); } else this.on.set(n.bed, { held: this.sound.bed(n.bed, o), wanted: seconds }); }
    for (const [bed, x] of this.on) if (x.wanted < seconds - (cut ? 0 : LINGER)) { x.held.stop(cut ? 0.5 : 2.5); this.on.delete(bed); }
  }
  /** Which of them are going. */
  get now(): readonly Bed[] { return [...this.on.keys()]; }
  stop(seconds = 1.5): void { for (const x of this.on.values()) x.held.stop(seconds); this.on.clear(); this.was = null; }
}
