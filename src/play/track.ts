// The years as something to go along, one way or the other, and stop anywhere.
// Everything there is to see at any point follows from how far along that point
// is and from nothing else, so it can be pulled, let go and pulled again as
// often as anybody likes and comes out the same.
//
// At a whole number it is just after something happened. From there to the next
// the one state gives way to the other: what is later is inside the edge, close
// to where the thread is tied, and what is earlier is outside it.
import { DAY, dayOfYear, minuteOf, yearOf } from '../core/clock.ts';
import { sunTimes } from '../render/look.ts';
import type { Leaf, Pages } from './pages.ts';
import { clamp, smooth } from './pulse.ts';
import { NEAR, shotAt, shotFor, shotOf, type Shot } from './shots.ts';
import type { Walls } from './walls.ts';

/** One state of the town, and what had just happened. */
export interface Stop { walls: Walls | null; leaf: Leaf | null; shot: Shot; t: number; year: number; day: number; /** What the clocks say, on whatever day of the year it is by then. */ clock: (day: number) => number }
/** From one to the next: how much of it goes on getting there, and about how many seconds it wants. */
export interface Seg { fly: number; seconds: number; /** Meters. */ far: number }
export interface Here { i: number; /** How much of the way to the next one. */ u: number; fly: number; run: number }
/** back: undone, latest first. on: the other town, from where it was decided. both: the two of them, on the same spot. */
export type Way = 'back' | 'on' | 'both';
/** Low sun, but not so low that there is nothing left to see by. The hangar and the gate look east, and have it in the morning. Front Street looks west. */
const LOW = 52, LIGHT: Record<Shot['bank'], (day: number) => number> = { yard: d => sunTimes(d).rise + LOW, town: d => sunTimes(d).set - LOW };
const stop = (walls: Walls | null, t: number, leaf: Leaf | null, shot: Shot): Stop => { const day = dayOfYear(t); return { walls, leaf, shot, t, year: yearOf(t), day, clock: leaf?.kind === 'chose' ? () => minuteOf(leaf.t) : LIGHT[shot.bank] }; };

export class Track {
  readonly way: Way; readonly stops: readonly Stop[]; readonly segs: readonly Seg[]; readonly id: string;
  private constructor(id: string, way: Way, stops: Stop[]) {
    this.id = id; this.way = way; this.stops = stops;
    this.segs = stops.slice(1).map((b, i) => { const a = stops[i], far = Math.hypot(a.shot.wide[0][0] - b.shot.wide[0][0], a.shot.wide[0][2] - b.shot.wide[0][2]), same = JSON.stringify(a.walls) === JSON.stringify(b.walls); return way === 'both' ? { fly: 0, seconds: 2.6, far: 0 } : a.shot === b.shot ? { fly: 0, seconds: same ? .95 : 1.5, far: 0 } : { fly: far > NEAR ? .62 : .5, seconds: (far > 150 ? 3.8 : far > NEAR ? 2.5 : 1.6) + (same ? .5 : 1.1), far }; });
  }
  static of(p: Pages, way: Way): Track {
    const home = shotOf(p.place, p.spot), stops: Stop[] = [], on = p.on; let shot = home;
    const add = (l: Leaf): void => { shot = (l.kind === 'chose' ? shotFor(p.key) : shotAt(l.spot)) ?? shot; stops.push(stop(l.walls, l.t, l, shot)); };
    if (way === 'back') { stops.push(stop(p.now, p.t, null, home)); p.back.forEach(add); } else if (way === 'on') { on?.pages.forEach(add); stops.push(stop(on?.now ?? p.now, p.t, null, home)); } else stops.push(stop(p.now, p.t, null, home), stop(on?.now ?? p.now, p.t, null, home));
    return new Track(`${p.id} ${way}${way === 'back' ? '' : ` ${on?.to}`}`, way, stops);
  }
  /** The last whole number. */ get end(): number { return this.stops.length - 1; }
  at(p: number): Here { const q = clamp(p, 0, this.end), i = Math.min(Math.max(0, this.end - 1), Math.floor(q)), u = this.end ? q - i : 0, f = this.segs[i]?.fly ?? 0; return { i, u, fly: f ? clamp(u / f, 0, 1) : u > 0 ? 1 : 0, run: f ? clamp((u - f) / (1 - f), 0, 1) : u }; }
  /** The one that is nearest, for whatever has to be read. */
  near(p: number): number { const { i, u } = this.at(p); return u > (this.segs[i]?.fly ? this.segs[i].fly * .8 : .5) ? Math.min(this.end, i + 1) : i; }
  /** Which two states there are, inside the edge and outside it, and how much is left of the one inside: 1 all of it, 0 none. */
  sides(p: number): { in_: number; out: number; k: number } { const { i, run } = this.at(p), j = Math.min(this.end, i + 1); return this.way === 'back' ? { in_: i, out: j, k: 1 - run } : { in_: j, out: i, k: run }; }
  /** What time it is, for the light. The seasons go by whichever way round is shorter. From a morning to an evening the sun goes over, and from an evening to a morning there is a night in between; and backward when the years do. */
  when(p: number): number {
    const { i, u } = this.at(p), a = this.stops[i], b = this.stops[Math.min(this.end, i + 1)], f = this.segs[i]?.fly ?? 0, k = smooth(f ? clamp(u / f, 0, 1) : u); let d = b.day - a.day; if (d > 182) d -= 365; if (d < -182) d += 365;
    const day = ((Math.round(a.day + d * k) % 365) + 365) % 365, from = a.clock(day); let m = b.clock(day) - from; if (Math.abs(m) > 120 && m > 0 !== (this.way !== 'back')) m += this.way === 'back' ? -DAY : DAY; return ((u < .5 ? a : b).year * 365 + day) * DAY + from + m * k;
  }
  /** How many seconds the stretch wants that lies this way from here. */
  seconds(p: number, back: boolean): number { const { i, u } = this.at(p); return this.segs[back && u < 1e-4 && i > 0 ? i - 1 : i]?.seconds ?? 1; }
  /** So much of a pull from here: a long stretch takes a longer one. `d` is in short stretches. */
  pull(p: number, d: number): number { let q = clamp(p, 0, this.end); const long = (i: number): number => Math.sqrt((this.segs[i]?.seconds ?? 1.5) / 1.5); for (let n = 0; n < 80 && Math.abs(d) > 1e-6; n++) { const i = d > 0 ? Math.min(this.end - 1, Math.floor(q + 1e-9)) : Math.max(0, Math.ceil(q - 1e-9) - 1), l = long(i), left = (d > 0 ? i + 1 - q : q - i) * l; if (this.end < 1 || (d > 0 && q >= this.end) || (d < 0 && q <= 0)) return q; if (Math.abs(d) <= left) return clamp(q + d / l, 0, this.end); q = d > 0 ? i + 1 : i; d -= Math.sign(d) * left; } return q; }
}

/** Where the edge is when this much of what is inside is left. It begins far enough out for everything to have time to turn to wool, and slows down close to the knot, where there is more to see. */
export const edgeAt = (k: number, far: number): number => { const lo = -4.5, hi = far * 1.45 + 6; return lo + (hi - lo) * Math.pow(clamp(k, 0, 1), 1.45); };
/** People were going away from there, or toward it. */
export const LEAVING = /^(closed|letgo|quit|left|shut|works|died|nobody|late|partnered)$/;
export const leaving = (l: Leaf): boolean => LEAVING.test(l.kind) || l.kind === 'moved' && / left /.test(l.say);
