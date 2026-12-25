// Every place that has a sound of its own, how loud it is, and how it is worked
// out a stretch at a time.
import { clamp, db, RATE, TAU, type Clip, type Sig } from './dsp.ts';
import { busEngine, ferryEngine, launchEngine, machine, train, worksBusy, worksQuiet } from './beds/engines.ts';
import { crowd, fridge, hallRoom, kitchenFan, monitors } from './beds/indoors.ts';
import { crickets, gulls, rain, river, surf, under, wharf, wind } from './beds/outside.ts';
import { Shelf, Stretch, type Wanted } from './beds/stretch.ts';
import type { Bed, Room } from './types.ts';

export interface Lasting {
  make: (s: Stretch) => void;
  /** dB that bring what comes out of `make` to where it belongs. Measured, not guessed. */
  trim: number;
  /** Loudness over a minute, in the middle of it, LUFS. */
  loud: number;
  /** Metres before it starts to fall away. */
  reach: number;
  /** How much of it the room gets to answer. */
  wet: number;
  /** Listens to `busy`. */
  busy?: true;
  /** Sounds different in another room. */
  room?: true;
  /** Belongs to a place inside, so that a wall in the way matters. */
  wide?: true;
}
export const BEDS: Record<Bed, Lasting> = {
  river: { make: s => river(s), trim: 7.7, loud: -37, reach: 14, wet: 0.1, wide: true },
  wharf: { make: wharf, trim: 3.7, loud: -37, reach: 12, wet: 0.12, wide: true },
  wind: { make: wind, trim: 2.3, loud: -37, reach: 60, wet: 0, wide: true },
  crickets: { make: crickets, trim: -1.2, loud: -40, reach: 40, wet: 0.05, wide: true },
  gulls: { make: gulls, trim: -8.2, loud: -39, reach: 40, wet: 0.1, wide: true },
  rain: { make: rain, trim: 1.4, loud: -33, reach: 60, wet: 0.08, room: true, wide: true },
  ferryEngine: { make: ferryEngine, trim: -12.5, loud: -31, reach: 12, wet: 0.08 },
  launchEngine: { make: launchEngine, trim: -5.6, loud: -32, reach: 6, wet: 0.12 },
  busEngine: { make: busEngine, trim: -8.9, loud: -31, reach: 6, wet: 0.1 },
  train: { make: train, trim: 2.3, loud: -25, reach: 16, wet: 0.14 },
  worksBusy: { make: worksBusy, trim: 1.5, loud: -30, reach: 14, wet: 0.45, busy: true },
  worksQuiet: { make: worksQuiet, trim: -0.1, loud: -42, reach: 14, wet: 0.5 },
  machine: { make: machine, trim: -1.1, loud: -33, reach: 4, wet: 0.3, busy: true },
  hallRoom: { make: hallRoom, trim: -1.0, loud: -47, reach: 20, wet: 0.2 },
  kitchenFan: { make: kitchenFan, trim: -0.9, loud: -40, reach: 3, wet: 0.2 },
  monitors: { make: monitors, trim: -13.8, loud: -45, reach: 2, wet: 0.1 },
  crowd: { make: crowd, trim: 3.8, loud: -34, reach: 5, wet: 0.35 },
  under: { make: under, trim: 1.9, loud: -34, reach: 200, wet: 0.3, wide: true },
  fridge: { make: fridge, trim: -13.3, loud: -42, reach: 2, wet: 0.15 },
  surf: { make: surf, trim: 6.1, loud: -32, reach: 30, wet: 0, wide: true },
};
/** Seconds in one stretch, and how much of each is shared with the next. */
export const STRETCH = 8, SHARED = 0.3;
export const plain = (busy = 0.5, room: Room = 'open', seed = 1): Wanted => ({ busy: clamp(busy, 0, 1), room, seed });
/** What `bed` sounds like from `t0` for `secs`, worked out a second or two at a time for whoever is doing it between other things. */
export function* stretched(bed: Bed, t0: number, secs = STRETCH + SHARED, want: Wanted = plain()): Generator<void, Clip> {
  const b = BEDS[bed], k = db(b.trim), n = Math.round(secs * RATE), l = new Float32Array(n), r = new Float32Array(n), from = Math.round(t0 * RATE), BIT = Math.round(1.5 * RATE), LAP = 960, shelf = new Shelf();
  for (let i = 0; i < n; i += BIT) {
    if (i) yield; const s = new Stretch((from + i) / RATE, Math.min(BIT + LAP, n - i) / RATE, RATE, want, shelf); b.make(s); shelf.clear((from + i + BIT) / RATE);
    // Both of them say the same thing where they meet. The join is for the filters, which have only just woken up.
    for (let j = 0; j < s.n; j++) { const u = i && j < LAP ? j / LAP : 1; l[i + j] += (s.l[j] - l[i + j]) * u; r[i + j] += (s.r[j] - r[i + j]) * u; }
  }
  return { l: level(l, k), r: level(r, k), rate: RATE };
}
export function stretch(bed: Bed, t0: number, secs = STRETCH + SHARED, want: Wanted = plain()): Clip { const g = stretched(bed, t0, secs, want); for (;;) { const s = g.next(); if (s.done) return s.value; } }
/** At its level, with nothing left at 0 Hz. */
function level(x: Sig, k: number): Sig { const R = 1 - TAU * 16 / RATE; let px = x[0], py = 0; for (let i = 0; i < x.length; i++) { const v = x[i]; py = v - px + R * py; px = v; x[i] = py * k; } return x; }
