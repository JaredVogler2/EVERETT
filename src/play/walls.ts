// The town's own record of its buildings, boiled down to what a picture can
// show, and handed to the pieces that draw them. Asked for when a scene is set,
// never while it is being drawn. Whatever is not in the record is not shown.
import { START, YEAR } from '../core/clock.ts';
import type { SpotId } from '../core/places.ts';
import type { View } from '../core/scene.ts';
import type { Fabric, PlaceView, TownApi } from '../core/town/types.ts';
import type { Kept } from '../render/pieces/kept.ts';
import type { Options } from '../render/pieces/index.ts';

export type Walls = Record<string, Kept>;
/** Ages worth telling apart by eye. Between two of these nothing is built again. */
const AGES = [0, 1, 2, 4, 6, 9, 13, 18, 24, 31, 40], age = (y: number): number => { let a = 0; for (const g of AGES) if (g <= y) a = g; return a; };
/** The houses the story goes into say for themselves whether anybody is up. */
const OWN = new Set(['nell', 'gus', 'dell', 'hall', 'hallRooms', 'works', 'bayFour', 'office', 'kitchen', 'gate']);
/** Whose name shows when a place stands empty. */
const LET = new Set(['astley', 'outside', 'county']);

function one(p: PlaceView, t: number, first: boolean): Kept {
  const k: Kept = {}, since = (event: number) => event > 0;
  if (p.use !== 'used' && since(p.event)) { k.u = p.use; const z = age((t - p.since) / YEAR); if (z) k.z = z; } else if (p.use === 'used' && since(p.event) && p.trade) k.t = p.trade;
  k.y = Math.round(Math.min(55, p.worn) / 3) * 3;
  if (!first && p.windows !== 'lit' && !OWN.has(p.drawn ?? p.id)) k.d = 1;
  // The upstairs landing has space for two towels. A household
  // leaves them there even when everyone has gone out.
  if (!first && p.drawn === 'wren' && p.use === 'used' && p.people) k.wash = Math.min(2, p.people);
  if (p.paint && since(p.paint.event)) { k.c = p.paint.color; k.f = age(p.paint.years); }
  if (p.sign && since(p.sign.event)) k.s = p.sign.text;
  if (LET.has(p.owner.kind) && since(p.owner.event)) k.o = p.owner.kind;
  if (p.added.length) k.a = p.added.map((a): [string, number, string?, number?] => a.n !== undefined ? [a.what, age(a.years), a.name ?? '', a.n] : a.name ? [a.what, age(a.years), a.name] : [a.what, age(a.years)]);
  if (p.bays !== undefined) k.b = p.bays; if (p.night) k.n = 1;
  return k;
}
/**
 * Everything there is a picture of. `rows` is the rest of a street, in order,
 * for the houses on it that nobody in the story lives in. On the first evening
 * they are as they were drawn, and only as worn as they are.
 */
export function wallsOf(f: Fabric, rows: Record<string, readonly PlaceView[]> = {}): Walls {
  const w: Walls = {}, first = f.t < START + 1440; for (const p of f.places) w[p.drawn ?? p.id] = one(p, f.t, first);
  for (const [street, list] of Object.entries(rows)) list.forEach((p, i) => { w[`${street}.${i}`] = one(p, f.t, first); }); return w;
}
/** How many houses more there are pictures of. */
export const ROWS: Record<string, number> = { riseMid: 9, frontSouth: 2, marshRow: 5, workshopRow: 4 };

const MARSH = ['marsh', 'playMarsh', ...[0, 1, 2, 3, 4].map(i => `marshRow.${i}`)];
/** Which pieces show which places. */
export const SHOWS: Record<string, readonly string[]> = {
  marshRow: MARSH, marshYards: MARSH, marshFar: MARSH, workshopRow: [0, 1, 2, 3].map(i => `workshopRow.${i}`),
  'frontStreet.north': ['school', 'hats', 'grocer', 'mabel', 'corner'], 'frontStreet.south': ['rose', 'repair', 'bread', 'breadRooms', 'club', 'lane', 'frontSouth.0', 'frontSouth.1'],
  'rise.gardens': ['vane', 'top', 'oak', 'hens', 'riseMid.0', 'riseMid.1'], 'rise.hill': [2, 3, 4, 5, 6, 7, 8].map(i => `riseMid.${i}`), nellHouse: ['nell'], gusHouse: ['gus'], dellHouse: ['dell'], pumpHouse: ['pump', 'pumpRooms'], lampTower: ['lamp'],
  hall: ['hall', 'hallRooms'], baitShop: ['bait', 'wren'], shelter: ['shelter'], landingGreen: ['square', 'playSquare'], landingFar: ['wren', 'playSquare', 'hall'], riseFar: ['school', 'hats', 'grocer', 'mabel', 'corner', 'nell', 'rose', 'repair', 'bread', 'breadRooms', 'club', 'gus', 'vane', 'pump', 'pumpRooms', 'dell', 'top', 'oak', 'hens', 'frontSouth.0', 'frontSouth.1', ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `riseMid.${i}`)], kitchen: ['kitchen'], station: ['station'],
};
/** Floor, light and machines all use the same record, including views from the pier. */
export const INSIDE_WORKS = ['hangarInside', 'hangarInside.bays', 'hangarInside.stores', 'hangarInside.common', 'hangarInside.four', 'office', 'catwalk', 'craft.yellow', 'craft.island', 'craft.mail', 'craft.four'];
const NAMES: readonly (readonly [string, string])[] = [['COOPERATIVE', 'cooperative'], ['ASTLEY', 'astley'], ['NORTHWATER', 'outside']];
/** The works. It was drawn with these switches long before the town could work them. */
function yard(w: Walls): [string, Options][] {
  const a = w.works; if (!a) return []; const shut = a.u !== undefined && a.u !== 'building', y = a.y ?? 24, named = (k: Kept | undefined): string => NAMES.find(([t]) => k?.s?.includes(t))?.[1] ?? (shut ? 'closed' : 'works');
  const all: Options = { sign: named(a), shut, boards: a.u === 'boarded', boats: !!a.a?.some(x => x[0] === 'boats'), since: a.z ?? 0, worn: Math.round(Math.max(3, 10 + (y - 24) * .4 + (shut ? 2 + (a.z ?? 0) * 1.2 : 0))), kept: Math.round(Math.max(.1, Math.min(.92, .62 + (24 - y) * .018)) * 20) / 20 }, in_: Options = a.b === undefined ? {} : { bays: a.b, four: a.b >= 4 ? 'busy' : a.b === 0 ? 'shut' : 'idle' };
  return [['hangar', { ...all, ...in_ }], ['yardGate', { ...all, sign: named(w.gate ?? a) }], ['yardFar', { ...all, sign: named(a), mess: w.kitchen?.u ? 0 : 1 }], ['yardGround', { wild: shut ? Math.min(1, .45 + (a.z ?? 0) * .05) : .35, lit: shut ? 0 : 1 }], ['scrapBins', { lit: shut ? 0 : 1 }], ...INSIDE_WORKS.map((p): [string, Options] => [p, in_])];
}
const YARD = ['hangar', 'yardGate', 'yardFar', 'yardGround', 'scrapBins', ...INSIDE_WORKS];
/** The same record as options for the pieces: one short text each, the same text for as long as nothing they draw has changed. No record, and everything is the way it was drawn. */
export function kept(w: Walls | null): [string, Options][] {
  const said = new Map(w ? yard(w) : []);
  return [...YARD.map((p): [string, Options] => [p, said.get(p) ?? {}]), ...Object.entries(SHOWS).map(([piece, ids]): [string, Options] => { const o: Walls = {}; if (w) for (const id of ids) if (w[id]) o[id] = w[id]; return [piece, Object.keys(o).length ? { walls: JSON.stringify(o) } : {}]; })];
}
/** The first evening is the way it was drawn, whatever happens to it later. */
export const onRecord = (t: number): boolean => t >= START + 1440;
/** What the record says at every minute something in this view is set in. Nothing is looked up twice in the same hour. */
export function recorded(v: View, town: Pick<TownApi, 'fabric' | 'street'>, hours: Map<number, Walls>): Record<number, Walls> {
  const out: Record<number, Walls> = {}; for (const t of new Set([v.stage.t, v.t, ...v.beats.flatMap(b => b.b === 'cut' ? [b.t] : [])])) if (onRecord(t)) {
    const hour = Math.floor(t / 60); let w = hours.get(hour); if (!w) { const f = town.fabric?.(t); if (!f) continue; hours.set(hour, w = wallsOf(f, Object.fromEntries(Object.entries(ROWS).map(([s, n]) => [s, town.street?.(s as SpotId, t, n) ?? []])))); } out[t] = w;
  }
  return out;
}
