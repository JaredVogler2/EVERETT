// Where the boats, the bus and the freight are at any minute. The rules say
// when something leaves and arrives. This draws the line in between.
import { CHANNEL, LAND } from '../core/places.ts';
import { FERRY, GANG } from '../render/pieces/ferry.ts';
import { deck, type Deck } from './ground.ts';
import { clamp, smooth, turnBy } from './pulse.ts';

export interface Trip { leaves: number; arrives: number; from: string }
/** ry turns a hull whose bow is +X. speed is metres a second of story time. */
export interface Pose { x: number; z: number; ry: number; speed: number; under: boolean }

class Course {
  private at: { x: number; z: number; d: number }[] = [];
  readonly length: number;
  constructor(way: readonly (readonly [number, number])[], fine = 14) {
    const p = (i: number) => way[clamp(i, 0, way.length - 1)]; let d = 0;
    for (let i = 0; i + 1 < way.length; i++) for (let j = 0; j < fine; j++) {
      const t = j / fine, a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2), f = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t);
      const q = { x: f(0), z: f(1) }, l = this.at[this.at.length - 1]; if (l) d += Math.hypot(q.x - l.x, q.z - l.z); this.at.push({ ...q, d });
    }
    const end = way[way.length - 1], l = this.at[this.at.length - 1]; d += Math.hypot(end[0] - l.x, end[1] - l.z); this.at.push({ x: end[0], z: end[1], d }); this.length = d;
  }
  point(s: number): { x: number; z: number } {
    s = clamp(s, 0, this.length); let a = 0, b = this.at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.at[m].d <= s) a = m; else b = m; }
    const p = this.at[a], q = this.at[b], k = (s - p.d) / (q.d - p.d || 1); return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k };
  }
  /** Bearing for something with its nose along +X, looking a little way ahead and behind. */
  bearing(s: number, reach: number): number { const a = this.point(s - reach), b = this.point(s + reach); return Math.atan2(-(b.z - a.z), b.x - a.x); }
}
/** Distance covered at a fraction of the time: away slowly, steady, in slowly. */
const run = (u: number, up = .16, down = .2): { s: number; v: number } => {
  const top = 1 / (1 - up / 2 - down / 2); u = clamp(u, 0, 1);
  if (u < up) return { s: top * u * u / (2 * up), v: top * u / up };
  if (u > 1 - down) { const w = 1 - u; return { s: 1 - top * w * w / (2 * down), v: top * w / down }; }
  return { s: top * (u - up / 2), v: top };
};

const oars = new Course([[-185.8, -1.2], [-181.5, 3], [-172, 5.6], [-120, 8.2], [-50, 9], [30, 7.4], [110, 8], [172, 5.6], [181.5, 3], [185.8, -1.2]]), channel = new Course(CHANNEL), narrow = new Course([[LAND.launchWest.x, LAND.launchWest.z], [-176, -13], [-120, -44], [-40, -66], [44, -60], [118, -34], [170, -12], [LAND.launchEast.x, LAND.launchEast.z]]);
const road = new Course([[LAND.bus.x, LAND.bus.z], [228, 9.8], [222.5, 12], [220.6, 16], [223.6, 20.2], [231, 21.4], [240, 21], [246, 23.5], [249.6, 31], [250.4, 44], [250.6, 62], [250.7, 96], [251, 130], [253.4, 170], [254.5, 214], [259.6, 251.5], [287.4, 299], [351.2, 371]]);

export type Boat = 'ferry' | 'launch' | 'rowboat';
/** The hinge stays on the pier. The walking surface and the two rope
 * rails only exist while she is alongside. */
const hinge = (berth: number, z: number) => [berth + GANG.centre, LAND.pierDeck, z] as const;
export const HINGE = { west: hinge(LAND.berthWest.x, LAND.yardPier.z), east: hinge(LAND.berthEast.x, LAND.townPier.z) };
export function plank(side: 'west' | 'east'): Deck {
  const [x, y, z] = HINGE[side], p = deck('plank' + side);
  Object.assign(p, { x, y, z, off: true });
  // A few centimetres of overlap at each end keep the footing continuous.
  p.floors.push({ x: 0, z: GANG.reach / 2 - .01, w: GANG.reach + .06, d: 1.1, y: .05, ry: -Math.PI / 2 });
  for (const x of [-GANG.rail, GANG.rail]) p.solids.push({ x, z: GANG.reach / 2, w: .04, d: GANG.reach - .32, y0: -.4, y1: 1.35, ry: 0 });
  landGangway(p, 0);
  return p;
}

/** Pitch about X. Positive is down toward +Z. Lift includes the motion
 * of the deck at the gate, not just the waterline at midships. */
export function landGangway(p: Deck, lift: number) {
  const bearing = FERRY.deck + .055 + lift;
  const angle = Math.asin(clamp((p.y + GANG.tread - bearing) / GANG.reach, -.95, .95));
  const f = p.floors[0], slope = Math.tan(angle);
  // In world Z the run shortens as the ramp tips. Leave just enough
  // room over the boards for the raised battens, as on the pier.
  f.y = (GANG.tread + .014) / Math.cos(angle) - (f.z - f.w / 2) * slope;
  f.y1 = f.y - f.w * slope;
  return angle;
}
export function updateGangway(bridge: Deck, ferry: Deck, under: boolean, lift: number) {
  const berth = BERTH.ferry[bridge.x < 0 ? 'west' : 'east'];
  const gap = Math.hypot(ferry.x - berth.x, ferry.z - berth.z);
  // Release the walkway as soon as she leaves. The visual lift follows
  // her first few centimetres of motion, exactly reversed on approach.
  bridge.off = !!ferry.off || under || gap > .08;
  if (ferry.off || gap >= .45) return -1.05;
  const down = landGangway(bridge, lift);
  return bridge.off ? down + (-1.05 - down) * smooth(gap / .45) : down;
}
export const BERTH: Record<Boat, { west: Pose; east: Pose }> = {
  ferry: { west: { x: LAND.berthWest.x, z: LAND.berthWest.z, ry: 0, speed: 0, under: false }, east: { x: LAND.berthEast.x, z: LAND.berthEast.z, ry: 0, speed: 0, under: false } },
  launch: { west: { x: LAND.launchWest.x, z: LAND.launchWest.z, ry: 0, speed: 0, under: false }, east: { x: LAND.launchEast.x, z: LAND.launchEast.z, ry: 0, speed: 0, under: false } },
  /** Under the head of either pier, by the ladder, nose to the north. */
  rowboat: { west: { x: -185.8, z: -1.2, ry: Math.PI / 2, speed: 0, under: false }, east: { x: 185.8, z: -1.2, ry: Math.PI / 2, speed: 0, under: false } },
};

/** A boat on its way, or tied up at whichever end it belongs. */
export function boatAt(id: Boat, trip: Trip | undefined, t: number): Pose {
  const home = BERTH[id], from = trip?.from === 'east' ? 'east' : 'west', to = from === 'west' ? 'east' : 'west';
  if (!trip || t <= trip.leaves) return home[from];
  if (t >= trip.arrives) return home[to];
  if (id === 'rowboat') {
    // Pulled, not driven: she surges on every stroke. The nose goes where she is going, whichever way that is.
    const u = clamp((t - trip.leaves) / (trip.arrives - trip.leaves), 0, 1), r = run(u, .08, .08), s = r.s * oars.length, d = from === 'east' ? oars.length - s : s, p = oars.point(d), near = Math.min(s, oars.length - s), square = smooth(clamp(1 - (near - .6) / 5, 0, 1)); let ry = oars.bearing(d, 2.6) + (from === 'east' ? Math.PI : 0); ry += turnBy(ry, Math.PI / 2) * square; return { ...p, ry, speed: r.v * oars.length / ((trip.arrives - trip.leaves) * 60), under: true };
  }
  const way = id === 'ferry' ? channel : narrow, u = (t - trip.leaves) / (trip.arrives - trip.leaves), r = run(u), s = r.s * way.length, back = from === 'east', d = back ? way.length - s : s, p = way.point(d);
  let ry = way.bearing(d, id === 'ferry' ? 9 : 4);
  // Alongside until she is clear, and square to the pier before she touches.
  const near = Math.min(s, way.length - s), square = smooth(clamp(1 - (near - 4) / 26, 0, 1)); ry += turnBy(ry, 0) * square;
  if (back) {                                                       // out stern first, round in the stream, and round again to lie the way she always lies
    const swing = smooth(clamp((s - 34) / 46, 0, 1)) * (1 - smooth(clamp((s - way.length + 84) / 46, 0, 1))); ry += Math.PI * swing;
  }
  return { ...p, ry, speed: r.v * way.length / ((trip.arrives - trip.leaves) * 60), under: true };
}
/** The station bus. Out along Front Street, gone, and later back the same way. */
export function busAt(trip: Trip | undefined, t: number): Pose & { away: boolean } {
  const home = { x: LAND.bus.x, z: LAND.bus.z, ry: Math.PI, speed: 0, under: false, away: false };
  if (!trip || t <= trip.leaves) return trip?.from === 'station' ? { ...home, away: true } : home;
  if (t >= trip.arrives) return trip.from === 'station' ? home : { ...home, away: true };
  const into = trip.from === 'station', per = 7.2, gone = (t - trip.leaves) * 60, left = (trip.arrives - t) * 60;
  if (!into) { const s = gone < 6 ? per * gone * gone / 12 : per * (gone - 3); return s >= road.length ? { ...home, away: true } : { ...road.point(s), ry: road.bearing(s, 3.2), speed: gone < 6 ? per * gone / 6 : per, under: true, away: false }; }
  // Coming in she uses the other end of the square and stops on the same mark.
  const s = left < 6 ? per * left * left / 12 : per * (left - 3); if (s >= road.length) return { ...home, away: true };
  return { ...road.point(s), ry: road.bearing(s, 3.2) + Math.PI * smooth(clamp((s - 8) / 16, 0, 1)), speed: left < 6 ? per * left / 6 : per, under: true, away: false };
}

export const CAR = 14.6, CARS = 13;
export type CarKind = 'locomotive' | 'boxcar' | 'flatcar' | 'tankcar';
/** Freight cars near the crossing. The last one clears the boards as the trip ends. */
export function freightAt(trip: Trip | undefined, t: number, out: { z: number; kind: CarKind; n: number }[]): number {
  out.length = 0; if (!trip || t < trip.leaves || t > trip.arrives + .5) return 0;
  const v = 6.2, tail = (t - trip.arrives) * 60 * v + CAR / 2 + 3, whole = Math.floor((trip.arrives - trip.leaves) * 60 * v / CAR);   // z of the last car's middle, south is +
  for (let n = 0; n < whole; n++) {
    const z = tail + n * CAR; if (z < -78) continue; if (z > 92) break;
    const h = (n * 7919 + 13) % 11; out.push({ z, kind: n >= whole - 2 ? 'locomotive' : h < 5 ? 'boxcar' : h < 8 ? 'flatcar' : h < 10 ? 'tankcar' : 'boxcar', n }); if (out.length >= CARS) break;
  }
  return out.length ? v : 0;
}
