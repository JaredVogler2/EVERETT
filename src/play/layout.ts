// Which pieces stand where, and what they are called when a script says so.
import { LAND, SPOTS, type SpotId } from '../core/places.ts';
import type { Mesh, V3 } from '../render/kit.ts';
import type { Options } from '../render/pieces/index.ts';
import { FERRY } from '../render/pieces/ferry.ts';
import { deck, outward, type Deck } from './ground.ts';

export type Area = 'yard' | 'landing' | 'rise' | 'river' | 'ferry' | 'launch' | 'bus' | 'freight' | 'under';
export interface Entry { piece: string; area: Area; at?: V3; ry?: number; opt?: Options; /** Inside something. Not drawn from across the river or in the mirror. */ inside?: boolean; /** Not seen by the sun. */ noShade?: boolean }
const y = FERRY.roof + .06;
export const LAYOUT: Entry[] = [
  { piece: 'hull', area: 'ferry' }, { piece: 'house', area: 'ferry' }, { piece: 'wheelhouse', area: 'ferry' },
  { piece: 'yardPier', area: 'yard' },
];
/** Parts of the ferry that move by themselves. */
export const HELM: V3 = [FERRY.wheel.x1 - .72, y + .98, 0], CORD: V3 = [FERRY.cord[0], y + FERRY.wheel.h - .03, FERRY.cord[2]];
/** Clock faces that need hands: which anchor, which way it looks, and how big. `slow` is minutes behind. */
export const CLOCKS: { on: string; ry: number; r: number; ink?: number; slow?: number }[] = [{ on: 'ferry.clock', ry: Math.PI / 2, r: .127 }];
/** Fold in whatever a design area has finished, in the order it was registered. */
export function lay(area: Area, pieces: string[], extra: Partial<Entry> = {}): void { for (const piece of pieces) if (!LAYOUT.some(e => e.piece === piece)) LAYOUT.push({ piece, area, ...extra }); }

/** Put the floors, walls and names of some pieces onto the deck that carries them. */
export function dress(d: Deck, parts: readonly { entry: Entry; cut: Mesh }[]): void {
  d.floors.length = d.solids.length = d.zones.length = 0; d.marks = {}; d.anchors = {}; d.off = false;
  for (const { entry: e, cut: m } of parts) {
    const c = { ...deck('part'), x: e.at?.[0] ?? 0, y: e.at?.[1] ?? 0, z: e.at?.[2] ?? 0, ry: e.ry ?? 0 }, mv = (x: number, z: number) => { const p = outward(c, x, 0, z); return { x: p[0], z: p[2] }; };
    for (const f of m.floors) d.floors.push({ ...f, ...mv(f.x, f.z), ry: f.ry + c.ry, y: f.y + c.y, ...(f.y1 === undefined ? {} : { y1: f.y1 + c.y }) });
    for (const f of m.solids) d.solids.push({ ...f, ...mv(f.x, f.z), ry: f.ry + c.ry, y0: f.y0 + c.y, y1: f.y1 + c.y });
    for (const f of m.zones) d.zones.push({ ...f, ...mv(f.x, f.z), ry: f.ry + c.ry, y0: f.y0 + c.y, y1: f.y1 + c.y });
    for (const [k, v] of Object.entries(m.marks)) d.marks[k] = { ...v, at: outward(c, ...v.at), face: v.face + c.ry };
    for (const [k, v] of Object.entries(m.anchors)) d.anchors[k] = outward(c, ...v);
  }
}
/** Other names for the same places. */
export const ALIAS: Record<string, string> = {
  'landing.clock': 'square.clock', 'wren.pillow': 'wren.bed', 'hall': 'hall.door', 'bus': 'bus.wheel', 'ferry': 'ferry.mast', 'launch': 'launch.lamp', 'pie': 'ferry.seat1', 'sandwich': 'bus.seat2',
};
/** Where to look for something that has no anchor of its own. */
export const POINTS: Record<string, V3> = {
  'landing.water': [120, 2.2, -2], 'crossing.train': [LAND.track, 3.3, 0], 'ferry.shore': [-236, .3, -19], 'gate': [LAND.gate, 3.2, 0],
};
/** What a name starts with says roughly where it is, if all else fails. */
export const NEAR: Record<string, SpotId> = {
  ferry: 'ferry', pier: 'yardPierHead', crossing: 'crossing', launch: 'launch', landing: 'landing', square: 'square', shelter: 'shelter', fish: 'fishTables', bait: 'bait', stair: 'stair', bus: 'bus', wren: 'wrenRoom', hall: 'hall', fair: 'square', lantern: 'lanterns',
  bay1: 'floor', bay2: 'floor', bay3: 'floor', bay4: 'bayFour', floor: 'floor', office: 'office', catwalk: 'catwalk', stairs: 'office', yard: 'court', scrap: 'scrap', kitchen: 'kitchen',
  front: 'riseFoot', repair: 'repair', club: 'club', grocer: 'grocer', school: 'school', gus: 'gusPorch', dell: 'dellPorch', pump: 'pump', lamp: 'lampTower', rise: 'riseFoot',
};
export const spotPoint = (id: SpotId): V3 => { const s = SPOTS[id]; return [s.x, s.y, s.z]; };
