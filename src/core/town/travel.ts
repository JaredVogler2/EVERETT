// Getting there and getting back. Legs, one ferry, one launch, one bus and, for
// a few, a car and the long way round by the bridge. Everything here is a plain
// question about a timetable. Who really found a seat is worked out in day.ts.
import { route, SPOTS, walkMinutes } from '../places.ts';
import { AT, SPOT_IDS } from './codes.ts';

/** 1 for the yard bank. Boats spend the night on the town side, so their crews start from there. */
export const YARD_SIDE = Uint8Array.from(SPOT_IDS, id => SPOTS[id].bank === 'yard' ? 1 : 0);
export const STATION_SIDE = Uint8Array.from(SPOT_IDS, id => id === 'station' ? 1 : 0);
/** Where you walk to when you are going to work on a boat or the bus. */
const DOOR = Uint8Array.from(SPOT_IDS, id => id === 'ferry' || id === 'launch' || id === 'wheelhouse' ? AT.landing : id === 'bus' ? AT.shelter : AT[id]);
/** Places bigger than a doorway. Crossing your own district takes a few minutes. */
const LOCAL = Uint8Array.from(SPOT_IDS, id => id === 'station' ? 5 : id === 'marshRow' ? 3 : 1);
const N = SPOT_IDS.length, walked = new Int16Array(N * N).fill(-1);
/** Whole minutes on foot. Only sensible on one bank. */
export function walk(a: number, b: number): number {
  a = DOOR[a]; b = DOOR[b];
  let m = walked[a * N + b];
  if (m < 0) { const w = a === b ? LOCAL[a] : walkMinutes(SPOT_IDS[a], SPOT_IDS[b]); m = walked[a * N + b] = w === Infinity ? 999 : Math.max(1, w); }
  return m;
}
const trails = new Map<number, Uint8Array>();
/** Which spot you are nearest to, minute by minute, on the way from a to b. */
export function trail(a: number, b: number): Uint8Array {
  a = DOOR[a]; b = DOOR[b];
  let t = trails.get(a * N + b);
  if (!t) {
    const w = walk(a, b), r = route(SPOT_IDS[a], SPOT_IDS[b]); t = new Uint8Array(w + 1);
    const far = r.via.map(v => route(SPOT_IDS[a], v).metres), all = r.metres || 1;
    for (let k = 0; k <= w; k++) { const m = all * k / w; let i = 0; while (i + 1 < far.length && (far[i] + far[i + 1]) / 2 <= m) i++; t[k] = AT[r.via[i] ?? SPOT_IDS[a]]; }
    t[0] = a; t[w] = b; trails.set(a * N + b, t);
  }
  return t;
}

// ---- the timetable
/** Minutes of the day boats leave the yard for the town. The last is the launch. */
export const FROM_YARD = [400, 490, 740, 990, 1090, 1180, 1350] as const;
export const LAUNCH = 6, ALL_RUNNING = 0b1111111;
/** 8:10, 12:20 and 6:10 also run at weekends. */
export const WEEKEND_BOATS = 0b0010110;
export const FERRY_SEATS = 48, LAUNCH_SEATS = 12, BUS_SEATS = 30;
export const FERRY_MINUTES = 9, LAUNCH_MINUTES = 16, BUS_MINUTES = 10;
/** The road goes round by the bridge. */
export const ROAD_MINUTES = 55, DRIVE_MINUTES = 7;
/** How long the ferry lies at the town pier before it goes back. */
const TURN = 6;

export const OVER = 0, BACK = 1, UP = 2, DOWN = 3;      // town to yard, yard to town, landing to station, station to landing
export const ROUND = 4, ROUND_BACK = 5;                 // the bus round by the rail bridge, landing to yard gate and the other way
/** Where each of them is boarded, and where it puts you down. */
export const STOP_FROM = [AT.landing, AT.yardPierHead, AT.shelter, AT.station, AT.shelter, AT.gate], STOP_TO = [AT.yardPierHead, AT.landing, AT.station, AT.shelter, AT.gate, AT.shelter];
/** The bus to the station. If it does not suit, you can walk. */
export const isBus = (hop: number): boolean => hop === UP || hop === DOWN;

// ---- what there is for getting over
export const BOATS = 0, BRIDGE = 1, CALL = 2, NOTHING = 3, WAYS = ['boats', 'bridge', 'call', 'none'] as const;
/** The board on the pier is one number: a bit for each sailing, then the way over, then a bit for each night somebody has promised to answer. */
export const wayOver = (mask: number): number => mask >> 7 & 3;
export const nightsOf = (mask: number): number => mask >> 9 & 127;
export const boardOf = (way: number, nights = 0): number => way << 7 | (way === CALL ? nights : 0) << 9;
/** Landing to yard pier over the footbridge. */
export const SPAN = 7;
/** The small boat: how long it takes to come, how many it holds. Dark is nobody's job. */
export const COMES = 4, CALL_SEATS = 6, LIGHT = 6 * 60, DARK = 20 * 60;
/** Whether the small boat comes at a minute of an ordinary weekday. Three nights in five is enough to take a job on. */
const comes = (mask: number, t: number): boolean => { t = (t % 1440 + 1440) % 1440; if (t >= LIGHT && t < DARK) return true; let n = 0; for (let k = 0; k < 5; k++) n += nightsOf(mask) >> k & 1; return n > 2; };
/** Minutes on foot, over the bridge if there is one. */
export const onFoot = (a: number, b: number, mask: number): number => YARD_SIDE[a] === YARD_SIDE[b] ? walk(a, b) : wayOver(mask) === BRIDGE ? toPier(a) + SPAN + toPier(b) : 999;
export const pier = (a: number): number => YARD_SIDE[a] ? AT.yardPierHead : AT.landing;
/** Nobody walks to where they are standing. */
export const toPier = (a: number): number => DOOR[a] === pier(a) ? 0 : walk(a, pier(a));
export interface Run { id: number; hop: number; at: number; arr: number; seats: number }
/** Ids: boats from the yard 0..6, back to the yard 8..15, buses out 16.., buses in 32.., the bus round 44 and 45. The small boat has a
 *  number for every time it puts off, from 64, and is counted for the day under 46 going over and 47 coming back. */
export const RUNS = 48, FIRST_OVER = 15, LAUNCH_OVER = 14, ROUND_RUN = 44, CALLED = 46, CALLS = 64;
const ROUND_MINUTES = 70, ROUND_THERE = 7 * 60 + 40, ROUND_LEAVES = 17 * 60 + 40;
const BUS_OUT: [number, 0 | 1][] = [[350, 0], [385, 0], [420, 0], [470, 1], [505, 1], [600, 1], [765, 1], [925, 1], [1010, 1], [1100, 1], [1200, 1], [1370, 0]];
const BUS_IN: [number, 0 | 1][] = [[370, 0], [400, 0], [450, 1], [490, 1], [580, 1], [740, 1], [890, 1], [980, 1], [1080, 1], [1170, 1], [1340, 0]];
const tables = new Map<number, Run[]>();
/** Everything that runs in a day, in the order it leaves. The ferry can only be on one side at a time. */
export function runs(mask: number, weekend: boolean): Run[] {
  const k = mask * 2 + (weekend ? 1 : 0), hit = tables.get(k); if (hit) return hit;
  const on = weekend ? mask & WEEKEND_BOATS : mask, out: Run[] = [], ferries: number[] = [];
  for (let i = 0; i < LAUNCH; i++) if (on >> i & 1) ferries.push(i);
  ferries.forEach((i, n) => {
    const at = FROM_YARD[i];
    if (n === 0) out.push({ id: FIRST_OVER, hop: OVER, at: at - TURN - FERRY_MINUTES, arr: at - TURN, seats: FERRY_SEATS });
    out.push({ id: i, hop: BACK, at, arr: at + FERRY_MINUTES, seats: FERRY_SEATS });
    if (n < ferries.length - 1) out.push({ id: 8 + i, hop: OVER, at: at + FERRY_MINUTES + TURN, arr: at + 2 * FERRY_MINUTES + TURN, seats: FERRY_SEATS });
  });
  if (on >> LAUNCH & 1) { const at = FROM_YARD[LAUNCH]; out.push({ id: LAUNCH_OVER, hop: OVER, at: at - 20, arr: at - 20 + LAUNCH_MINUTES, seats: LAUNCH_SEATS }, { id: LAUNCH, hop: BACK, at, arr: at + LAUNCH_MINUTES, seats: LAUNCH_SEATS }); }
  BUS_OUT.forEach(([at, all], i) => { if (all || !weekend) out.push({ id: 16 + i, hop: UP, at, arr: at + BUS_MINUTES, seats: BUS_SEATS }); });
  BUS_IN.forEach(([at, all], i) => { if (all || !weekend) out.push({ id: 32 + i, hop: DOWN, at, arr: at + BUS_MINUTES, seats: BUS_SEATS }); });
  if (wayOver(mask) === NOTHING) out.push({ id: ROUND_RUN, hop: ROUND, at: ROUND_THERE - ROUND_MINUTES, arr: ROUND_THERE, seats: BUS_SEATS }, { id: ROUND_RUN + 1, hop: ROUND_BACK, at: ROUND_LEAVES, arr: ROUND_LEAVES + ROUND_MINUTES, seats: BUS_SEATS });
  out.sort((a, b) => a.at - b.at || a.id - b.id); tables.set(k, out); return out;
}
/** The first of its kind to leave at or after a minute. */
export const nextRun = (list: readonly Run[], hop: number, from: number): Run | null => { for (const r of list) if (r.hop === hop && r.at >= from) return r; return null; };
/** The last of its kind to be in by a minute, or the one `early` before that. */
export const lastRun = (list: readonly Run[], hop: number, by: number, early = 0): Run | null => { for (let i = list.length - 1; i >= 0; i--) if (list[i].hop === hop && list[i].arr <= by && early-- <= 0) return list[i]; return null; };
/** The one to aim for: the last in time, or one or two before it for somebody who has been late, short of half a day on the pier. */
export const aimFor = (list: readonly Run[], hop: number, by: number, early: number): Run | null => { for (let k = early; k > 0; k--) { const r = lastRun(list, hop, by, k); if (r && r.arr >= by - 115) return r; } return lastRun(list, hop, by); };

// ---- a job's hours, there and back
export const FOOT = 0, BUS = 1, CAR = 2, BOAT = 3, ROAD = 4;
/**
 * What it takes to hold a job at `spot` from a home at `home`. Minutes of the
 * day the shift starts on. `idle` is time spent standing about because of a
 * timetable. `ok` is false when no way there and back exists at all.
 */
export interface Trip { ok: boolean; mode: number; leave: number; there: number; off: number; home: number; idle: number; out: number; back: number }
const NO: Trip = { ok: false, mode: FOOT, leave: 0, there: 0, off: 0, home: 0, idle: 0, out: -1, back: -1 };
const planned = new Map<number, Trip>();
/** The ones asked for lately, each in a slot of its own. */
const SLOTS = 8192, asked = new Float64Array(SLOTS).fill(-1), told: Trip[] = Array.from({ length: SLOTS }, () => NO);
export function trip(home: number, spot: number, start: number, end: number, car: boolean, mask: number, early = 0): Trip {
  const key = (((((home * N + spot) * 1500 + start) * 3000 + end) * 2 + (car ? 1 : 0)) * 65536 + mask) * 4 + early, i = (Math.imul(home, 7919) + Math.imul(spot, 613) + Math.imul(start, 31) + Math.imul(end, 17) + Math.imul(mask, 131) + (car ? 4096 : 0) + early * 1024) & SLOTS - 1;
  if (asked[i] === key) return told[i]; let t = planned.get(key);
  if (!t) { t = work(home, spot, start, end, car, mask, early); planned.set(key, t); } asked[i] = key; told[i] = t; return t;
}
function work(home: number, spot: number, start: number, end: number, car: boolean, mask: number, early: number): Trip {
  const list = runs(mask, false), far = (YARD_SIDE[home] !== YARD_SIDE[spot]), e = end % 1440, night = end - e, way = wayOver(mask);
  if (far && way === BRIDGE) return bridged(home, spot, start, end, mask, list);
  if (far && way === CALL) { const t = called(home, spot, start, end, mask, early); if (t.ok || !car) return t; }
  if (!far) {
    if (STATION_SIDE[home] === STATION_SIDE[spot]) { const w = walk(home, spot); return { ok: true, mode: FOOT, leave: start - w - 2, there: start - 2, off: end, home: end + w, idle: 0, out: -1, back: -1 }; }
    if (car) return { ok: true, mode: CAR, leave: start - DRIVE_MINUTES - 3, there: start - 3, off: end, home: end + DRIVE_MINUTES, idle: 0, out: -1, back: -1 };
    // Seventeen minutes on foot, or ten sitting down if a bus happens to suit.
    const w = walk(home, spot), to = STATION_SIDE[spot] ? UP : DOWN, stop = to === UP ? AT.shelter : AT.station, a = lastRun(list, to, start - 1), leaveBus = a ? a.at - walk(home, stop) - 2 : -999, byBus = a !== null && start - a.arr <= 40;
    const b = nextRun(list, UP + DOWN - to, e), homeBus = b ? b.arr + walk(to === UP ? AT.shelter : AT.station, home) : 9999, homeFoot = e + w;
    return { ok: true, mode: BUS, leave: byBus ? leaveBus : start - w - 3, there: byBus ? a!.arr : start - 3, off: end, home: night + Math.min(homeBus, homeFoot), idle: byBus ? start - a!.arr : 0, out: -1, back: -1 };
  }
  const go = way === NOTHING ? (YARD_SIDE[home] ? ROUND_BACK : ROUND) : YARD_SIDE[home] ? BACK : OVER, landHere = STOP_TO[go], boardHere = STOP_FROM[go];
  const out = aimFor(list, go, start - walk(landHere, spot), early), back = nextRun(list, go > DOWN ? ROUND + ROUND_BACK - go : OVER + BACK - go, e + walk(spot, landHere));
  if (out && back && !(way === NOTHING && car)) {
    const near = STATION_SIDE[home] || STATION_SIDE[spot] ? 18 : 0, fromHome = STATION_SIDE[home] ? near : walk(home, boardHere), toHome = STATION_SIDE[home] ? near : walk(boardHere, home);
    const there = out.arr + walk(landHere, spot), idle = Math.max(0, start - there) + Math.max(0, back.at - e - walk(spot, landHere));
    if (!car || idle < 150) return { ok: true, mode: BOAT, leave: out.at - fromHome - 4, there, off: end, home: night + back.arr + toHome, idle, out: out.id, back: back.id };
  }
  if (car) return { ok: true, mode: ROAD, leave: start - ROAD_MINUTES - 5, there: start - 5, off: end, home: end + ROAD_MINUTES, idle: 0, out: -1, back: -1 };
  return NO;
}
/** Over the bridge: on foot, or by bus to the landing and then on foot, at any hour. */
function bridged(home: number, spot: number, start: number, end: number, mask: number, list: readonly Run[]): Trip {
  const w = onFoot(home, spot, mask); if (STATION_SIDE[home] === STATION_SIDE[spot]) return { ok: true, mode: FOOT, leave: start - w - 2, there: start - 2, off: end, home: end + w, idle: 0, out: -1, back: -1 };
  const e = end % 1440, to = STATION_SIDE[spot] ? UP : DOWN, on = onFoot(home, STOP_FROM[to], mask), rest = onFoot(STOP_TO[to], spot, mask), a = lastRun(list, to, start - rest), byBus = a !== null && start - rest - a.arr <= 40;
  const from = UP + DOWN - to, there = onFoot(spot, STOP_FROM[from], mask), b = nextRun(list, from, e + there), homeBus = b ? b.arr + onFoot(STOP_TO[from], home, mask) : 9999;
  return { ok: true, mode: BUS, leave: byBus ? a!.at - on - 2 : start - w - 3, there: byBus ? a!.arr + rest : start - 3, off: end, home: end - e + Math.min(homeBus, e + w), idle: byBus ? start - rest - a!.arr : 0, out: -1, back: -1 };
}
/** By the small boat. There are six seats, so people come in turns, and most of them stand about for a while. */
const TURNS = 45;
function called(home: number, spot: number, start: number, end: number, mask: number, early: number): Trip {
  const go = YARD_SIDE[home] ? BACK : OVER, here = STOP_FROM[go], there = STOP_TO[go], toPier = STATION_SIDE[home] ? 18 : walk(home, here), toHome = STATION_SIDE[home] ? 18 : walk(here, home), by = start - walk(there, spot) - FERRY_MINUTES - COMES, off = end + walk(spot, there) + COMES;
  if (!comes(mask, by) || !comes(mask, off)) return NO;
  return { ok: true, mode: BOAT, leave: by - TURNS - early * 20 - toPier, there: start - TURNS, off: end, home: off + FERRY_MINUTES + toHome, idle: TURNS, out: CALLED + go, back: CALLED + OVER + BACK - go };
}
/** Which half of a hard journey fails, for telling somebody why not. */
export function why(home: number, spot: number, start: number, mask: number): 'there' | 'back' {
  const way = wayOver(mask), go = way === NOTHING ? (YARD_SIDE[home] ? ROUND_BACK : ROUND) : YARD_SIDE[home] ? BACK : OVER, by = start - walk(STOP_TO[go], spot);
  return (way === CALL ? comes(mask, by - FERRY_MINUTES - COMES) : lastRun(runs(mask, false), go, by)) ? 'back' : 'there';
}
