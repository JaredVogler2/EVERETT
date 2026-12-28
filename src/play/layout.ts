// Which pieces stand where, and what they are called when a script says so.
import { LAND, SPOTS, type SpotId } from '../core/places.ts';
import type { Mark, Mesh, V3 } from '../render/kit.ts';
import type { Options } from '../render/pieces/index.ts';
import { FERRY } from '../render/pieces/ferry.ts';
import { INSIDE_WORKS } from './walls.ts';
import { deck, outward, type Deck } from './ground.ts';

export type Area = 'yard' | 'works' | 'landing' | 'hall' | 'wren' | 'rise' | 'shops' | 'river' | 'ferry' | 'launch' | 'bus' | 'freight' | 'under' | 'fair' | 'home' | 'room' | 'spit' | 'row' | 'bridge' | 'station' | 'marsh';
/** What the scenery needs to know about the moment. */
export interface Now { place: string; area: Area | null; year: number; /** How the river is crossed: boats, bridge, call or none. */ way: string; /** The river has gone out far enough to stand on. */ low: boolean }
export interface Entry {
  piece: string; area: Area; /** When the same piece stands in two places. */ id?: string; at?: V3; ry?: number; opt?: Options;
  /** Inside something. Not in the mirror, and only drawn from this near, metres past its own edge. */ inside?: number;
  /** With `inside`: small things out of doors. A lesser machine starts looking for them from three fifths as far. */ small?: boolean;
  /** The way another piece looks from a long way off: drawn as long as that one is not. */ unless?: string;
  /** Not where the river could ever show it. */ inland?: boolean;
  /** Not seen by the sun. */ noShade?: boolean; /** Only there when this is so. */ when?: (n: Now) => boolean;
  /** Painted for somebody looking in from outside, and standing where there is nothing. The light in there is not told about it. */ sham?: boolean;
}
const y = FERRY.roof + .06, here = (a: Area) => (n: Now) => n.area === a, late = (n: Now) => n.year >= 34, rowed = (n: Now) => late(n) && (n.way === 'call' || n.way === 'none');
export const idOf = (e: Entry): string => e.id ?? e.piece;
export const LAYOUT: Entry[] = [
  { piece: 'farShore', area: 'river', noShade: true }, { piece: 'channelMarks', area: 'river', noShade: true }, { piece: 'marshFar', area: 'river', noShade: true, unless: 'marshRow', inland: true }, { piece: 'marshRow', area: 'marsh', inside: -24, small: true }, { piece: 'marshYards', area: 'marsh', inside: 24, small: true }, { piece: 'shrimpDock', area: 'river' }, { piece: 'shrimpYard', area: 'marsh', inside: 46, small: true },
  { piece: 'hull', area: 'ferry' }, { piece: 'house', area: 'ferry' }, { piece: 'wheelhouse', area: 'ferry' }, { piece: 'launchBoat', area: 'launch' }, { piece: 'bus', area: 'bus', opt: { tyres: false } }, { piece: 'busInside', area: 'bus', inside: 7 }, { piece: 'busDash', area: 'bus', inside: 2.4 }, { piece: 'rowboat', area: 'row', opt: { oars: 'none' } }, { piece: 'boatLamp', area: 'row' },
  { piece: 'yardPier', area: 'yard' }, { piece: 'yardGround', area: 'yard' }, { piece: 'yardGate', area: 'yard' }, { piece: 'hangar', area: 'yard' }, { piece: 'scrapBins', area: 'yard' }, { piece: 'kitchen', area: 'yard' }, { piece: 'lastPost', id: 'lastPost.west', area: 'yard', opt: { side: 'west', knockers: 0 } },
  ...[...INSIDE_WORKS, 'fixture', 'pegboard'].map((piece): Entry => ({ piece, area: 'works', inside: piece === 'hangarInside' || piece.startsWith('craft') ? 96 : 44 })),   // the doors are ten meters wide, so the big things show from the pier
  { piece: 'landingGround', area: 'landing' }, { piece: 'landingGreen', area: 'landing' }, { piece: 'townPier', area: 'landing' }, { piece: 'lanternRail', area: 'landing' }, { piece: 'shelter', area: 'landing' }, { piece: 'fishTables', area: 'landing' }, { piece: 'baitShop', area: 'landing' }, { piece: 'hall', area: 'landing' }, { piece: 'hallPanes', area: 'landing', noShade: true, sham: true }, { piece: 'lastPost', id: 'lastPost.east', area: 'landing', opt: { side: 'east', knockers: 0 } }, { piece: 'callBoats', area: 'landing', when: rowed },
  { piece: 'wrenRoom', area: 'wren', opt: { door: false }, inside: 22 }, { piece: 'wrenDoor', area: 'landing', at: [224.07, 5.5, -24.63], ry: -Math.PI / 2, noShade: true }, { piece: 'hallInside', area: 'hall', inside: 26 }, { piece: 'fair', area: 'fair', opt: { moving: false }, when: here('fair') },
  { piece: 'frontStreet.road', area: 'rise' }, { piece: 'frontStreet.north', area: 'rise' }, { piece: 'frontStreet.south', area: 'rise' }, { piece: 'rise.street', area: 'rise' }, { piece: 'rise.gardens', area: 'rise' }, { piece: 'rise.hill', area: 'rise' }, { piece: 'workshopRow', area: 'rise', inland: true },
  { piece: 'nellHouse', area: 'rise' }, { piece: 'pumpHouse', area: 'rise' }, { piece: 'gusHouse', area: 'rise' }, { piece: 'dellHouse', area: 'rise' }, { piece: 'lampTower', area: 'rise' }, { piece: 'lowWater', area: 'rise', when: n => n.low && n.area === 'spit' },
  { piece: 'workshopYards', area: 'shops', inside: 30, small: true }, { piece: 'grocerInside', area: 'shops', inside: 22 }, { piece: 'repairInside', area: 'shops', inside: 22 }, { piece: 'clubInside', area: 'shops', inside: 22 },
  { piece: 'home', area: 'home', at: [288, 13, -30], when: here('home') }, { piece: 'room', area: 'room', at: [300, 15, 40], when: here('room') }, { piece: 'spit', area: 'spit', when: n => n.area === 'spit' || n.low }, { piece: 'aground', area: 'spit', when: n => n.area === 'spit' }, { piece: 'aground', id: 'aboard', area: 'ferry', opt: { here: 'aboard' } }, { piece: 'flat', area: 'rise' }, { piece: 'crossingBridge', area: 'bridge', when: n => n.area === 'bridge' || late(n) && n.way === 'bridge' }, { piece: 'station', area: 'station', at: [1180, 6, 900], when: here('station') }, { piece: 'under', area: 'under' },
];
/** What has to be standing before the curtain goes up, and what can follow while people talk. The outline of the far bank always comes too. */
const inYard: [Area[], Area[]] = [['yard', 'ferry', 'launch'], ['works', 'freight', 'landing']], inWorks: [Area[], Area[]] = [['yard', 'works'], ['ferry', 'launch', 'freight']], onRise: [Area[], Area[]] = [['rise', 'shops'], ['landing', 'ferry']];
export const PLACES: Record<string, { area: Area; needs: [Area[], Area[]] }> = {
  ferry: { area: 'ferry', needs: [['ferry', 'yard'], ['launch', 'freight', 'landing', 'wren', 'bus']] }, launch: { area: 'launch', needs: [['launch', 'yard'], ['landing', 'ferry']] }, yardPier: { area: 'yard', needs: [['yard', 'ferry', 'launch', 'freight'], ['landing', 'wren', 'bus']] }, pier: { area: 'yard', needs: inYard }, yard: { area: 'yard', needs: inYard }, kitchen: { area: 'yard', needs: inYard }, works: { area: 'works', needs: inWorks },
  landing: { area: 'landing', needs: [['landing', 'ferry', 'bus'], ['rise', 'marsh', 'launch', 'yard', 'wren']] }, shelter: { area: 'landing', needs: [['landing', 'bus'], ['rise', 'marsh', 'ferry', 'launch']] }, bus: { area: 'bus', needs: [['bus', 'landing', 'rise'], ['ferry', 'yard', 'launch', 'marsh']] }, wrenRoom: { area: 'wren', needs: [['landing', 'wren'], ['bus', 'ferry', 'launch', 'rise', 'yard']] }, hall: { area: 'hall', needs: [['landing', 'hall'], ['ferry', 'rise', 'marsh']] }, fair: { area: 'fair', needs: [['landing', 'fair'], ['bus', 'ferry', 'rise', 'marsh']] },
  front: { area: 'rise', needs: onRise }, rise: { area: 'rise', needs: onRise }, gusHouse: { area: 'rise', needs: onRise }, home: { area: 'home', needs: [['home'], ['rise', 'landing', 'marsh', 'ferry']] }, room: { area: 'room', needs: [['room'], ['rise', 'landing', 'marsh']] },
  spit: { area: 'spit', needs: [['spit', 'ferry'], ['launch', 'landing', 'yard', 'rise']] }, row: { area: 'row', needs: [['row', 'ferry', 'landing', 'yard'], []] }, bridge: { area: 'bridge', needs: [['bridge', 'yard', 'landing'], ['ferry', 'rise']] }, under: { area: 'under', needs: [['under'], []] }, station: { area: 'station', needs: [['station'], []] },
};
/** One word in a script, and all the pieces that have to hear about it. */
const WORKS = ['hangar', ...INSIDE_WORKS];
const flat = (o: Options, ...keys: string[]): Options => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
export function meaning(piece: string, o: Options): [string, Options][] {
  switch (piece) {
    case 'hangarInside': return WORKS.map(id => [id, flat(o, 'year', 'bays', 'four', 'lamps')] as [string, Options]).concat([['pegboard', flat(o, 'note', 'over')], ['yardGate', flat(o, 'bays', 'four')]]);
    // Dark is only the switch. The bulbs are still in, for anybody who goes and puts them on.
    case 'hall': { const all: Options = { ...flat(o, 'use', 'kept'), ...(o.use === undefined ? {} : { live: o.use === 'dark' ? 1 : 0 }) }; return [['hall', all], ['hallInside', all], ['hallPanes', all]]; }
    case 'landing': return [['landingGreen', flat(o, 'plate')]];
    case 'lanternRail': return [['lanternRail', o]];
    case 'home': { const n = Number(o.n ?? 0), bank = String(o.bank ?? 'riseMid'); return [['home', { rooms: 2, kids: 0, ...o, n: ((n % 8) + 8) % 8, bank }]]; }
    default: return LAYOUT.some(e => idOf(e) === piece) ? [[piece, o]] : [];
  }
}
/** Homes are where their windows say they are. Which way they look is west, over the roofs, at the river. */
export const homeAt = (bank: string): V3 => bank === 'frontNorth' ? [262, 9, -60] : bank.startsWith('front') ? [260, 9, 62] : bank === 'marshRow' ? [262, 5, 246] : bank === 'workshopRow' ? [292, 8, 58] : [288, 13, -30];
/** What each year does to things nobody mentions. */
export const aged = (year: number, way: string): [string, Options][] => [...WORKS.map((id): [string, Options] => [id, { year }]), ['lanternRail', { year }], ['wrenRoom', { year }], ['gusHouse', { year }], ['dellHouse', { year }], ['lastPost.west', { knockers: year >= 19 ? 1 : 0 }], ['lastPost.east', { knockers: year >= 34 ? 2 : 0 }], ['callBoats', { only: way === 'none' }], ...['workshopRow', 'workshopYards'].map((id): [string, Options] => [id, { year: year >= 34 ? 34 : year >= 15 ? 15 : 0 }]), ...['marshRow', 'marshYards', 'marshFar', 'shrimpDock', 'shrimpYard'].map((id): [string, Options] => [id, { year: year >= 34 ? 34 : 0 }])];
/** Parts of the ferry that move by themselves. */
export const HELM: V3 = [FERRY.wheel.x1 - .72, y + .98, 0], CORD: V3 = [FERRY.cord[0], y + FERRY.wheel.h - .03, FERRY.cord[2]];
/** Clock faces that need hands: the anchor, the piece it is on, which way it looks from there, and how big. */
/** Seats that somebody can turn round on: a piano stool, a crate by the stove. */
export const STOOLS = new Set(['hall.finch', 'hall.piano', 'floor.stove0', 'repair.stool', 'spit.piano']);
export const CLOCKS: { on: string; piece: string; ry: number; r: number; ink?: number }[] = [
  { on: 'ferry.clock', piece: 'wheelhouse', ry: Math.PI / 2, r: .127 }, { on: 'square.clock', piece: 'landingGround', ry: -Math.PI / 2, r: .335 }, { on: 'square.clockEast', piece: 'landingGround', ry: Math.PI / 2, r: .335 }, { on: 'floor.clock', piece: 'hangarInside.stores', ry: Math.PI / 2, r: .33 },
  { on: 'hall.clock', piece: 'hallInside', ry: -Math.PI / 2, r: .3 }, { on: 'home.clock', piece: 'home', ry: 0, r: .135 }, { on: 'room.clock', piece: 'room', ry: Math.PI, r: .165 }, { on: 'gus.clock', piece: 'gusHouse', ry: -Math.PI / 2, r: .075 }, { on: 'bus.clock', piece: 'bus', ry: -Math.PI / 2, r: .076 }, { on: 'fair.clock', piece: 'fair', ry: .12, r: .1 }, { on: 'station.clock', piece: 'station', ry: 0, r: .27 },
];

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
  'hall.finch': 'hall.piano', 'hall.pins': 'hall.pin', 'hall.porch': 'hall.steps', 'hall.stage': 'hall.stage0', 'hall.row1': 'hall.c1', 'hall.row2': 'hall.c4', 'hall.row3': 'hall.c9', 'hall.row4': 'hall.c11', 'hall.row5': 'hall.c5', 'hall.row6': 'hall.c16', 'hall.row7': 'hall.c13', 'hall.row8': 'hall.c18', 'hall.row9': 'hall.c7', 'hall.row10': 'hall.c15',
  'shelter.a': 'shelter.reader', 'shelter.b': 'shelter.stand', 'shelter.c': 'shelter.sit0', 'shelter.bench': 'shelter.sit1', 'shelter.sign': 'shelter.map',
  'pier.root': 'pier.run0', 'pier.c1': 'pier.jo', 'rail.letter': 'landing.matches', 'lantern.3': 'lantern3', 'lantern.7': 'lantern7', 'lantern.p3': 'dell.window',
  'rail.1': 'lantern13', 'rail.2': 'lantern3', 'rail.3': 'lantern8', 'rail.4': 'lantern0', 'rail.5': 'lantern6', 'rail.6': 'lantern2', 'rail.7': 'lantern7', 'rise.head': 'rise.c5', 'bay4.view': 'bay4.craft',
  'landing.bridge': 'landing.head',
};
/** On a night with a band nobody sits in rows. Whoever you came with is on their feet, between you and the stage. */
export const BAND: Record<string, string> = { 'hall.row3': 'hall.aisle' };
interface Note { at: V3; face?: number; pose?: Mark['pose']; h?: number }
/** Places to stand that no piece of scenery thought of. A piece's own marks win. */
export const NOTES: Record<string, Note> = {
  'landing.look': { at: [196.8, 1.9, 1.35], face: -.5 }, 'landing.crate': { at: [189.3, 1.9, 1.35], face: -1.571, pose: 'sit', h: .38 }, 'hall.aisle': { at: [233.5, 2.4, 30.4], face: -1.4 }, 'hall.pianoLeft': { at: [235.55, 2.4, 34.72], face: .05, pose: 'sit', h: .47 }, 'hall.pianoSide': { at: [233.55, 2.4, 34.75], face: 1.05 }, 'hall.pim': { at: [236.35, 2.4, 35.45], face: -1.35 }, 'hall.pinLean': { at: [233.8, 2.4, 35.3], face: .8 }, 'hall.tuner': { at: [235.6, 2.4, 34.95], face: -.55 }, 'hall.out': { at: [226.3, 2.1, 22.3], face: .2 }, 'hall.table': { at: [235.7, 2.4, 28.3], face: -1.5, pose: 'sit', h: .46 }, 'hall.table2': { at: [235.7, 2.4, 29.5], face: -1.6 },
  'rail.1': { at: [216.55, 2.1, -13.1], face: -1.57 }, 'rail.2': { at: [216.6, 2.1, -11.6], face: -1.57 }, 'rail.3': { at: [216.6, 2.1, -10.4], face: -1.57 }, 'rail.4': { at: [216.75, 2.1, -8.4], face: -1.57 }, 'rail.5': { at: [216.6, 2.1, -7.3], face: -1.57 }, 'rail.6': { at: [216.6, 2.1, -5.6], face: -1.57 }, 'rail.7': { at: [216.6, 2.1, -4.7], face: -1.5 },
  // By the drum, where she can see them all and none of them has to turn round. And the middle of the river, as near as anybody can stand to it.
  'spit.side': { at: [4.35, .42, 33.6], face: 2.78 }, 'spit.middle': { at: [6.1, .42, 27.2], face: -1.571 }, 'spit.north': { at: [5.35, .4, 15.0], face: 1.2 },
  'spit.far': { at: [2.5, .36, 46.4], face: .5 }, 'spit.near': { at: [3.5, .36, 44.9], face: -.6 }, 'spit.kid': { at: [4.5, .44, 34.6], face: 1.9 },
  'landing.beside': { at: [216.4, 2.1, -16.4], face: -1.18 }, 'landing.hauled': { at: [215.1, 2.1, -15.95], face: 1.9 },
  'pier.end': { at: [-189.7, 1.9, .5], face: 1.57 }, 'pier.boat': { at: [-186.35, .5, -.2], face: -1.57 }, 'rise.gate': { at: [287.6, 7.25, -2.0], face: -1.6 }, 'rise.path': { at: [289.6, 7.55, -3.4], face: -1.3 }, 'gus.foot': { at: [282.98, 7.3, -9.5], face: -2.24 },
  'square.sun': { at: [227.1, 2.2, 1.5], face: .4 }, 'square.bench1': { at: [229.34, 2.2, 3.98], face: -Math.PI / 2, pose: 'sit', h: .45 }, 'landing.fishing1': { at: [188.7, 1.9, -.1], face: -1.57 },
  'floor.crate': { at: [-276.3, 2.1, -12.4], face: 1.2 }, 'floor.aisle': { at: [-293.3, 2.1, -.45], face: 0 }, 'floor.byEtta': { at: [-291.95, 2.1, -.15], face: .45 }, 'floor.mate': { at: [-280.7, 2.1, -.1], face: 2.2 }, 'bay4.visitor': { at: [-298.7, 2.1, -17.7], face: 2.8 }, 'bay4.reed': { at: [-303.2, 2.1, -26.8], face: 2.9 }, 'bay4.caller': { at: [-301.35, 2.1, -26.55], face: -2.8 }, 'bay4.facing': { at: [-302.15, 2.1, -27.75], face: -2.98 }, 'bay4.corner': { at: [-296.95, 2.1, -19.6], face: -1.2 }, 'office.atChest': { at: [-309.95, 5.6, 1.5], face: -1.01 }, 'yard.thea': { at: [-259.9, 2.1, -.9], face: 1.35 },
  'scrap.gus': { at: [-266.2, 2.1, 9.6], face: -.9 }, 'scrap.hand': { at: [-266.9, 2.1, 12.3], face: -2.3 }, 'front.step': { at: [252.5, 2.2, -33.6], face: 1.57 }, 'front.door': { at: [253.9, 2.35, -33.6], face: -1.57 },
  // A crowd in front of a bus door, all of them looking at it.
  'kerb.c1': { at: [231.2, 2.2, 7.2], face: .35 }, 'kerb.c2': { at: [232.7, 2.2, 7.25], face: -.34 }, 'kerb.c3': { at: [231.8, 2.2, 6.65], face: .05 }, 'kerb.c4': { at: [230.5, 2.2, 6.8], face: .52 }, 'kerb.c5': { at: [232.55, 2.2, 6.35], face: -.2 },
  'square.run': { at: [229.2, 2.2, 8.3], face: 1.2 }, 'hall.seen': { at: [235.7, 2.4, 28.9], face: 1.4 }, 'bay2.pair': { at: [-278.95, 2.1, -31.15], face: 1.57 }, 'prep.far': { at: [-292.6, 2.1, .95], face: .5 }, 'floor.atRack': { at: [-300.95, 2.1, 2.1], face: -2 }, 'floor.atNote': { at: [-300.72, 2.1, -.5], face: -Math.PI / 2 }, 'floor.atRaffle': { at: [-300.72, 2.1, .3], face: -Math.PI / 2 }, 'fair.byBoard': { at: [224.85, 2.1, -4.75], face: -.98 }, 'square.byPlate': { at: [228.74, 2.2, 4.39], face: 1.57 }, 'prep.beside': { at: [-292, 2.1, 3], face: 2.5 }, 'prep.alone': { at: [-295.1, 2.1, 3.02], face: Math.PI },
  'station.teo': { at: [1180.1, 6, 904], face: Math.PI }, 'station.late': { at: [1180.75, 6, 902.2], face: .1 }, 'station.by': { at: [1177.65, 6, 903.2], face: -2.1 },
  // Near enough to see who is talking to you: two to three meters, and their face to a window or a lamp.
  'office.bySleeper': { at: [-307.7, 5.6, 2.3], face: -.74 }, 'office.byCopier': { at: [-304.5, 5.6, 5.75], face: 1.06 },
  'floor.byRack': { at: [-300.7, 2.1, 3.15], face: -2.49 }, 'floor.morning': { at: [-297.9, 2.1, 4.1], face: -2.55 }, 'floor.late': { at: [-297.05, 2.1, 1.7], face: -1.5 }, 'floor.toJo': { at: [-298.95, 2.1, -1.15], face: -1.2 }, 'floor.toHatch': { at: [-299.0, 2.1, 3.9], face: -1.05 }, 'floor.byBoard': { at: [-298.45, 2.1, .1], face: -2.0 },
  'bay4.look': { at: [-299.3, 2.1, -25.7], face: Math.PI }, 'bay4.left': { at: [-300.6, 2.1, -27.45], face: 1.9 }, 'bay4.thumb': { at: [-297.75, 2.1, -27.72], face: -2.5 }, 'bay4.inside': { at: [-300.0, 2.1, -22.6], face: Math.PI }, 'bay4.second': { at: [-297.8, 2.1, -23.5], face: -1.8 },
  'hall.pianoEnd': { at: [233.15, 2.4, 35.55], face: 1.9 }, 'hall.toFinch': { at: [234.3, 2.4, 32.9], face: .06 }, 'hall.leaning': { at: [236.5, 2.4, 33.6], face: -1.5, pose: 'lean' }, 'hall.carrying': { at: [232.3, 2.4, 33.7], face: 1.9 },
  'kitchen.serving': { at: [-279.0, 2.2, 18.92], face: -.17 }, 'bay2.byJo': { at: [-275.65, 2.1, -29.2], face: -2.62 },
  'gus.top': { at: [283.25, 7.62, -11.05], face: 0 }, 'gus.byRail': { at: [281.3, 7.62, -10.85], face: -2.1 },
  // Where to look from when nobody is anybody.
  'from.stop': { at: [225.5, 2.1, 6.3] }, 'from.ramp': { at: [220.6, 2.1, 3.6] }, 'from.berth': { at: [-205, 1.95, -.6] }, 'from.launch': { at: [-198.4, 1.95, -2.4] }, 'from.edge': { at: [-197.2, 1.95, -3.9] }, 'from.rail': { at: [-205.8, 1.95, -1.5] }, 'from.pier': { at: [-207.2, 1.95, -.5] }, 'from.bench': { at: [225.4, 2.1, 5.9] }, 'from.platform': { at: [1179.6, 6, 905.2] }, 'from.hall': { at: [231.6, 2.4, 26.4] }, 'from.stage': { at: [234, 2.4, 28] }, 'from.fair': { at: [220.4, 2.1, -4.7] },
  'from.yellow': { at: [-305.95, 2.1, -5.78] }, 'from.island': { at: [-282.9, 2.1, -18.7] },
  'from.slip': { at: [-253.6, 2.1, -17.4] }, 'from.compass': { at: [-255.4, 2.1, -12.6] }, 'from.floor': { at: [-286.8, 2.1, -.4] }, 'from.machine': { at: [-296.2, 2.1, -.4] }, 'from.prep': { at: [-289.6, 2.1, -.6] }, 'from.bolts': { at: [-297.2, 2.1, .6] }, 'from.pins': { at: [-300.2, 2.1, 5] }, 'from.help': { at: [-299.5, 2.1, -.7] }, 'from.ends': { at: [-296, 2.1, -.6] }, 'from.board': { at: [-296.7, 2.1, 1.6] }, 'from.coats': { at: [-286.4, 2.1, 4.9] }, 'from.late': { at: [-296.6, 2.1, -2.4] }, 'from.tail': { at: [-281.9, 2.1, -29.2] }, 'from.reamer': { at: [-304.6, 2.1, -19.4] },
  // The lost afternoons. A cart, from the line on the hall floor to wherever it thinks it's going, and everybody walking along next to it.
  'bot.start': { at: [233.35, 2.4, 26.75], face: .22, pose: 'sit', h: -.3 }, 'bot.odie': { at: [234.1, 2.4, 26.1], face: -.75 }, 'bot.mid': { at: [229.6, 2.4, 26.0], face: -1.6, pose: 'sit', h: -.3 }, 'bot.door': { at: [224.45, 2.4, 25.35], face: 3.14, pose: 'sit', h: -.3 }, 'bot.odie2': { at: [225.9, 2.4, 26.2], face: 1.1 }, 'bot.jo': { at: [226.6, 2.4, 27.6], face: -2.3 }, 'pier.byRail': { at: [-203.0, 1.95, -1.9], face: -2.8 }, 'office.byKettle': { at: [-306.3, 5.6, -1.5], face: 2.85 }, 'office.byCoats': { at: [-308.6, 5.6, 6.55], face: -1.07 }, 'bot.catch': { at: [225.05, 2.4, 26.3], face: -2.58 }, 'bot.piano': { at: [235.32, 2.41, 34.6], face: .05, pose: 'sit', h: -.3 },
  'bot.fork': { at: [224.7, 2.11, 20.3], face: 3.0, pose: 'sit', h: -.3 }, 'path.jo': { at: [226.0, 2.11, 22.4], face: -2.5 }, 'path.odie': { at: [223.5, 2.11, 19.9], face: 1.25 }, 'path.pim': { at: [226.5, 2.1, 20.4], face: -1.6 }, 'path.wren': { at: [223.0, 2.1, 21.5], face: 1.3 },
  'path.canjo': { at: [237.3, 2.11, 22.3], face: 1.0 }, 'bot.can': { at: [239.3, 2.1, 23.7], face: .2, pose: 'sit', h: -.3 }, 'bot.can2': { at: [238.7, 2.11, 23.2], face: -.5, pose: 'sit', h: -.3 }, 'path.canpim': { at: [240.6, 2.1, 23.2], face: -1.3 }, 'path.canodie': { at: [238.0, 2.1, 24.0], face: 2.6 }, 'path.canwren': { at: [236.6, 2.11, 23.6], face: 1.2 }, 'path.canby': { at: [240.4, 2.11, 21.6], face: -.5 },
  'path.square': { at: [226.5, 2.1, 10.2], face: .05 }, 'bot.square': { at: [226.3, 2.1, 12.7], face: 3.1, pose: 'sit', h: -.3 }, 'path.sqpim': { at: [228.2, 2.1, 12.2], face: -1.5 }, 'path.sqodie': { at: [224.6, 2.1, 12.8], face: 1.6 }, 'path.sqwren': { at: [224.8, 2.1, 10.8], face: 1.2 },
  'path.busruth': { at: [231.95, 2.62, 8.72], face: 3.0 }, 'path.busjo': { at: [233.7, 2.2, 6.9], face: -1.0 }, 'bot.bus': { at: [231.95, 2.2, 7.75], face: 0, pose: 'sit', h: -.3 }, 'bot.bus2': { at: [231.25, 2.2, 7.35], face: .7, pose: 'sit', h: -.3 }, 'path.buspim': { at: [230.55, 2.2, 7.5], face: 1.7 }, 'path.busodie': { at: [231.5, 2.2, 6.5], face: .4 }, 'path.buswren': { at: [229.7, 2.2, 6.9], face: 1.4 },
  'bot.pier': { at: [201.7, 1.9, 1.1], face: -1.57, pose: 'sit', h: -.3 }, 'bot.pier2': { at: [201.5, 1.91, .4], face: -1.6, pose: 'sit', h: -.3 }, 'path.pierjo': { at: [203.6, 1.9, 0], face: -1.2 }, 'path.pierpim': { at: [202.2, 1.9, 2.2], face: 3.0 }, 'path.tolly': { at: [200.0, 1.91, 2.3], face: 1.5 }, 'path.pierodie': { at: [203.0, 1.91, 2.1], face: -2.2 }, 'path.pierwren': { at: [204.6, 1.94, 1.3], face: -2.0 }, 'path.q0': { at: [200.6, 1.9, 1.2], face: -1.57 }, 'path.q1': { at: [200.4, 1.9, .4], face: -1.4 }, 'path.q2': { at: [199.6, 1.9, 1.0], face: .3 },
  // Things stand on some of these. A thing's label belongs at the middle of the thing and not where somebody's face would be, so they're all "sat down" as low as they are.
  // The office stairs, with something heavy on them: the thing, whoever's above it and whoever's below.
  'stairs.me': { at: [-308.0, 5.6, -3.05], face: 1.5 }, 'stairs.c0': { at: [-306.93, 5.6, -3.07], face: -1.57, pose: 'sit', h: -.1 }, 'stairs.by': { at: [-305.78, 5.165, -3.07], face: -1.57 }, 'stairs.c6': { at: [-304.8, 4.51, -3.07], face: -1.57, pose: 'sit', h: -.1 }, 'stairs.a6': { at: [-305.49, 4.94, -3.07], face: 1.57 }, 'stairs.b6': { at: [-304.05, 3.85, -3.07], face: -1.57 }, 'stairs.c10': { at: [-303.64, 3.63, -3.07], face: -1.57, pose: 'sit', h: -.1 }, 'stairs.a10': { at: [-304.34, 4.07, -3.07], face: 1.57 }, 'stairs.b10': { at: [-302.9, 2.97, -3.07], face: -1.57 }, 'stairs.c12': { at: [-303.07, 3.19, -3.07], face: -1.57, pose: 'sit', h: -.1 }, 'stairs.a12': { at: [-303.76, 3.63, -3.07], face: 1.57 }, 'stairs.b12': { at: [-302.32, 2.54, -3.07], face: -1.57 },
  // Where a bench is, where a cabinet might go, and where the cart sleeps.
  'bay4.near': { at: [-302.5, 2.1, -29.8], face: 3.05 }, 'bay4.atBot': { at: [-303.6, 2.1, -31.05], face: -2.4 }, 'bay4.kit': { at: [-300.6, 2.1, -31.4], face: -1.9 }, 'bay4.bot': { at: [-304.2, 2.1, -31.7], face: .5, pose: 'sit', h: -.3 }, 'bay4.cab': { at: [-304.9, 2.1, -33.0], face: 0, pose: 'sit', h: -.1 }, 'bay4.under': { at: [-302.2, 3.02, -33.25], face: 0, pose: 'sit', h: -.45 },
  'floor.near': { at: [-281.2, 2.1, 4.6], face: 1.1 }, 'floor.atBot': { at: [-280.4, 2.1, 4.4], face: 1.8 }, 'floor.kit': { at: [-280.9, 2.1, 6.6], face: 1.9 }, 'floor.cab': { at: [-278.2, 2.1, 4.9], face: -1.57, pose: 'sit', h: -.1 }, 'floor.bot': { at: [-279.6, 2.1, 4.2], face: -2.6, pose: 'sit', h: -.3 }, 'floor.end': { at: [-278.1, 3.0, 3.6], face: -1.57, pose: 'sit', h: -.45 }, 'floor.timeside': { at: [-299.4, 2.1, .6], face: .7 },
  // A Monday, five people, and one thing on a bench.
  'circle.me': { at: [-290.2, 2.1, 1.0], face: -1.9 }, 'circle.hollis': { at: [-293.0, 2.1, .7], face: .8 }, 'circle.etta': { at: [-291.8, 2.1, -.7], face: .2 }, 'circle.jo': { at: [-290.6, 2.1, -.5], face: -.7 }, 'circle.cass': { at: [-293.3, 2.1, -.4], face: 1.0 }, 'circle.at': { at: [-292.3, 2.1, 1.0], face: -.3 }, 'floor.timer': { at: [-297.6, 2.1, 3.4], face: -2.2 }, 'floor.sheets': { at: [-294.3, 3.03, 2.2], face: 3.14, pose: 'sit', h: -.35 },
  // The back of the repair shop: two screens, whatever's running them, and somebody standing behind you.
  'repair.dots': { at: [262.495, 3.034, 17.2], face: -1.57, pose: 'sit', h: -.35 }, 'repair.dots2': { at: [262.495, 3.026, 19.25], face: -1.57, pose: 'sit', h: -.35 }, 'repair.odie': { at: [255.35, 2.24, 20.7], face: 2.36 }, 'repair.bix': { at: [257.2, 2.24, 19.6], face: 2.07 }, 'wren.sinkTurned': { at: [228.85, 5.5, -18.05], face: 2.36 }, 'stairs.h6': { at: [-304.8, 4.76, -3.07], face: -1.57, pose: 'sit', h: -.1 }, 'stairs.h10': { at: [-303.64, 3.88, -3.07], face: -1.57, pose: 'sit', h: -.1 }, 'stairs.h12': { at: [-303.07, 3.44, -3.07], face: -1.57, pose: 'sit', h: -.1 }, 'repair.near': { at: [261.64, 2.24, 17.2], face: 1.57, pose: 'sit', h: .5 }, 'repair.look': { at: [261.7, 2.24, 18.3], face: 2.2 }, 'repair.kit': { at: [260.45, 2.24, 18.25], face: 1.5 }, 'repair.behindAri': { at: [260.5, 2.24, 19.05], face: 2.33 }, 'repair.lever': { at: [262.37, 3.019, 17.5], face: -1.57, pose: 'sit', h: -.45 }, 'repair.plank': { at: [262.37, 3, 17.5], face: -1.57, pose: 'sit', h: -.45 }, 'repair.edge': { at: [262.252, 3.001, 17.17], face: -1.57, pose: 'sit', h: -.45 }, 'repair.byRuth': { at: [262.02, 2.24, 17.84], face: 2.2 }, 'repair.behindRuth': { at: [260.95, 2.24, 17.3], face: -2.6 }, 'repair.other': { at: [262.04, 2.24, 16.74], face: .75 }, 'repair.lantern': { at: [262.42, 3, 17.93], face: -1.57, pose: 'sit', h: -.35 }, 'repair.plug': { at: [261.95, 2.24, 18.2], face: -1.57, pose: 'sit', h: -.4 }, 'repair.crank': { at: [262.42, 2.965, 18.3], face: -1.57, pose: 'sit', h: -.45 }, 'repair.axle': { at: [262.42, 3.031, 18.404], face: -1.57, pose: 'sit', h: -.45 }, 'repair.pad': { at: [262.36, 2.965, 19.76], face: -1.5, pose: 'sit', h: -.55 }, 'hall.tablefoot': { at: [235.1, 2.4, 28.3], face: -1.57 }, 'hall.screen': { at: [233.75, 2.4, 28.3], face: 1.57 }, 'hall.odieEnd': { at: [235.12, 2.4, 29.19], face: -2.6, pose: 'sit', h: .46 }, 'hall.pimEnd': { at: [235.12, 2.4, 27.41], face: -.55, pose: 'sit', h: .46 }, 'hall.wrenEdge': { at: [237.12, 3.1, 29.75], face: -1.57, pose: 'perch', h: .02 }, 'hall.tabletop': { at: [235.1, 3.14, 28.3], face: -1.57, pose: 'sit', h: -.45 },
  'bot.finch': { at: [234.1, 2.4, 34.2], face: 3.1 }, 'bot.near': { at: [236.0, 2.4, 32.9], face: -.4 }, 'bot.pim': { at: [234.35, 2.4, 32.0], face: .36 }, 'bot.line': { at: [233.8, 2.4, 28.35], face: -2.87 }, 'club.side': { at: [258.55, 2.24, 36.35], face: -2.07 }, 'club.iceBack': { at: [256.95, 2.24, 38.9], face: -2.93 }, 'club.step': { at: [258.35, 2.24, 34.5], face: -1.35 }, 'club.near': { at: [260.1, 2.24, 39.75], face: 1.05 },
  'sand.tam': { at: [5.4, .38, 21.4], face: 3.3 }, 'sand.near': { at: [5.3, .37, 16.7], face: 2.8 }, 'sand.wren': { at: [8.2, .35, 20.2], face: 3.5 }, 'sand.odie': { at: [7.0, .4, 24.0], face: 3.2 }, 'sand.pim': { at: [4.2, .27, 18.6], face: 2.7 },
  'club.wren': { at: [261.05, 2.24, 40.3], face: -2.15, pose: 'sit', h: .45 }, 'club.wrenChair': { at: [261.05, 2.24, 40.3], face: -2.15 }, 'club.tolly': { at: [260.25, 2.24, 41.25], face: -2.4 },
  // In front of the rack, on your back under the short posts, and at the end of a bar with your foot in the way.
  'club.under': { at: [257.62, 2.24, 38.1], face: 1.571 }, 'club.press': { at: [260.05, 2.24, 35.7], face: 1.571, pose: 'sit', h: .44 }, 'club.foot': { at: [261.95, 2.24, 35.7], face: -1.571 }, 'club.hide': { at: [257.1, 2.24, 36.05], face: 1.4 },
  'club.lift2': { at: [257.3, 2.24, 36.8], face: 2.9 },
};
/** Where to look for something that has no anchor of its own. */
/** How far a thing reaches to either side of the point its name stands for, and up and down from it, meters. Words about it stand clear of that. */
export const SMALL: readonly [number, number] = [.11, .11];
// Distances down from the swivel in bellCord. The waist is the place
// to point to, and the rings at both ends should show past the words.
export const PULL = { top: .654, waist: .703, foot: .749, clear: .036 };
export const REACH: Record<string, readonly [number, number]> = {
  'yard.latch': [.127, .15],
  ferry: [2.4, 1.4], launch: [2, 1], bus: [2.2, 1.1], rowboat: [1.2, .4], gate: [.9, .8], 'hall.door': [.9, 1.05], 'gus.door': [.46, .95], 'home.door': [.46, .95], 'ferry.door': [.4, .9], 'bus.door': [.42, .95], 'floor.door': [.9, 1], 'hall.crowd': [1.5, .5], 'office.stairs': [.6, .5], 'rise.foot': [.5, .4],
  'ferry.wheel': [.46, .46], 'ferry.chart': [.45, .3], 'ferry.radio': [.19, .13], 'ferry.cord': [.07, .3], 'ferry.clock': [.13, .13], 'ferry.wing': [.6, .4], 'ferry.dellRail': [.4, .3], 'ferry.socks': [.3, .16], 'ferry.shelf': [.4, .16], 'row.oars': [.5, .2], 'landing.boat': [1.1, .4], 'landing.clock': [.3, .3], 'landing.pots': [.6, .4],
  'bus.mirror': [.25, .1], 'bus.wing': [.14, .14], 'bus.wheel': [.24, .22], 'bus.radio': [.16, .1], 'bus.strip': [.05, .1], 'bus.doorLever': [.06, .2], 'bus.ahead': [.02, .02], 'flat.wheel': [.36, .36], 'flat.wheel2': [.36, .36], 'flat.board': [.5, .4],
  'shelter.sign': [.42, .3], 'shelter.bench': [.8, .36], 'square.bench': [.8, .36], 'rail.post': [.1, .4], 'rail.2': [.14, .2], 'rail.4': [.14, .2], 'rail.7': [.14, .2], 'lantern.7': [.14, .2], 'spit.lamp0': [.14, .2], 'spit.drum': [.32, .36], 'spit.stage': [1.4, .4], 'pier.rail': [.6, .3], 'fair.stand': [.7, .8],
  'bay4.drum': [.32, .32], 'bay4.lock': [.12, .16], 'bay4.rivets': [.3, .3], 'bay4.craft': [1.5, .7], 'bay2.craft': [1.5, .7], 'bay4.sofa': [.8, .4], 'bay4.gate': [.8, .9], 'floor.rack': [.5, .5], 'floor.board': [.6, .45], 'floor.stores': [.7, .6], 'floor.machine': [.6, .5], 'floor.pegs': [.6, .4], 'floor.clock': [.3, .3], 'floor.coat': [.25, .45], 'floor.coats': [.6, .5], 'floor.goods': [.6, .5], 'floor.bench1': [.8, .4],
  'repair.type': [.34, .2], 'repair.type2': [.34, .2], 'office.phone': [.15, .13], 'office.window': [.6, .5], 'office.ledger': [.24, .14], 'office.envelopes': [.2, .12], 'office.coats': [.4, .5], 'hall.keys': [.5, .12], 'hall.bass': [.2, .1], 'hall.piano': [.75, .5], 'hall.cards': [.2, .13], 'hall.pins': [.4, .2], 'hall.pew': [.8, .4], 'hall.row3': [.8, .4], 'hall.lectern': [.3, .5],
  'home.window': [.5, .55], 'home.table': [.55, .3], 'home.stove': [.4, .45], 'home.bed': [.8, .4], 'home.coat': [.25, .45], 'home.clock': [.15, .15], 'nell.table': [.5, .3], 'gus.view': [.6, .5], 'gus.post': [.1, .4], 'gus.chair': [.35, .45], 'gus.lantern': [.14, .2], 'wren.bench': [.6, .3], 'wren.lamp': [.16, .2], 'wren.wall': [.1, .1], 'wren.view': [.5, .5], 'wren.printer': [.3, .25], 'club.bar': [1, .4], 'club.plate': [.2, .1], 'mud.post': [.1, .45], 'scrap.bin': [.5, .5], 'path.can': [.3, .4],
};

/** Worth looking at closely. So much of what is round it, across and up, fills the picture while you do, meters. */
// At 280 m, with the usual 6 cm near plane, the 24-bit depth step is
// almost 8 cm. The sign, its letters and the wall fight for the same pixel.
// Looking across the Cut there is room to move that plane out to a metre.
export const CLOSE: Record<string, readonly [across: number, up: number, clip?: number]> = {
  'bus.mirror': [.58, .34], 'bus.wing': [.36, .40], 'bus.strip': [.36, .36],
  'spit.yardLights': [132, 58, 1.1], 'spit.townLights': [120, 54, 1.1],
};

export const POINTS: Record<string, V3> = {
  /* Along the bottom of the board, where the raffle was. */ 'floor.raffle': [-301.45, 3.0, .36],
  'repair.type': [262.38, 3.02, 17.2], 'repair.type2': [262.38, 3.02, 19.25], 'hall.type': [234.76, 3.16, 28.3], 'sand.sky': [6.4, 6.2, 21],
  'stairs.s0': [-306.6, 6.72, -3.07], 'stairs.s6': [-305.05, 5.74, -3.07], 'stairs.s10': [-303.89, 4.86, -3.07], 'stairs.s12': [-303.32, 4.42, -3.07],
  'gus.post': [282.36, 8.54, -10.13],
  'landing.water': [120, 2.2, -2], 'crossing.train': [LAND.track, 3.3, 0], 'ferry.shore': [-233.2, .55, -30.5], 'gate': [LAND.gate, 3.2, 0], 'hall.cards': [238.05, 4.22, 27.7], 'hall.lectern': [238.1, 4.2, 27.7], 'hall.crowd': [229.8, 3.5, 29.6], 'hall.robot': [239.9, 3.1, 31.4], 'hall.switch': [223.05, 3.7, 25.32], 'hall.table': [235.1, 3.14, 28.3],
  'hall.roof': [243, 9.5, 36], 'hall.door': [224.5, 3.4, 25.1], 'hall.piano': [235.3, 3.3, 34.1], 'hall.hands': [234.82, 3.17, 35.44], 'prep.top': [-292.15, 3.04, 2.2], 'stores.ledge': [-301.2, 3.13, 4.55], 'prep.bolts': [-295.4, 3.1, 1.95], 'prep.rubber': [-291.75, 3.03, 2.35],
  'office.window': [-271.9, 6.4, .6], 'landing.pots': [213.6, .5, -18.4], 'pier.post': [-188.75, 2.95, .35], 'landing.boat': [192.6, .8, -4.2], 'scrap.rim': [-268, 3.15, 11], 'scrap.bin': [-268, 2.6, 11], 'front.door': [254.2, 3.5, -33.6],
  'bus.stop': [232.4, 3.4, 8.2], 'stop.sign': [230.06, 3.74, 5.37], 'slip.rails': [-257.4, 2.28, -21.6], 'compass.rim': [-260.3, 2.2, -8.4], 'prep.mine': [-293.5, 3.08, 2.42], 'prep.etta': [-291.68, 3.08, 1.78], 'prep.nuts': [-295.1, 3.08, 2.42], 'square.slat': [229.2, 2.72, 5.3], 'bay2.hinge': [-277.5, 3.98, -31.05], 'bay2.pins': [-278.25, 3.9, -31.1], 'bay1.hinge': [-302.2, 3.98, -17.05],
  // And what there is to see from each of those spots.
  'to.stop': [230.5, 3.2, 8.2], 'to.ramp': [216.6, 3.2, .5], 'to.berth': [-201.9, 3.3, 1.5], 'to.launch': [-195.3, 3.3, -4.6], 'to.edge': [-193.4, 1.9, -7.4], 'to.rail': [-202.2, 3.2, .4], 'to.pier': [-199, 3.2, -.9], 'to.bench': [229.3, 3, 4.8], 'to.platform': [1181.7, 7.9, 899], 'to.hall': [238.4, 3.9, 29], 'to.stage': [239.7, 4.3, 29.1], 'to.fair': [224.2, 3.2, -3.9],
  'to.yellow': [-302.6, 4.06, -11.25], 'to.island': [-278, 4.06, -24.55],
  'to.slip': [-260.6, 3.5, -21.6], 'to.compass': [-262.4, 3.7, -7], 'to.floor': [-296, 3.3, -.9], 'to.prep': [-292.2, 3.1, 2.4], 'to.bolts': [-294.4, 3.2, 2.9], 'to.pins': [-297.4, 3.3, 6.7], 'to.help': [-295.4, 3.1, 4.9], 'to.ends': [-293.7, 3.1, 2.8], 'to.board': [-300.4, 3.5, -.8], 'to.coats': [-289, 3.4, 7.2], 'to.late': [-299.6, 3.4, -.4], 'to.tail': [-278, 3.5, -31.4], 'to.reamer': [-301.6, 3.6, -16.8],
  'wren.bench': [228.15, 6.24, -20.15], 'wren.cam': [227.95, 6.24, -19.95], 'wren.note': [228.3, 6.24, -20.45], 'repair.warm': [262.62, 3.34, 17.2], 'repair.glass': [262.49, 3.16, 17.29], 'repair.late': [262.49, 3.065, 17.09], 'repair.onPier': [262.49, 3.166, 17.054], 'repair.atTrain': [262.49, 3.227, 17.335], 'repair.offRoad': [262.49, 3.227, 17.284], 'repair.atCorner': [262.49, 3.194, 17.258], 'club.plate': [256.48, 2.56, 35.86], 'club.over': [261.05, 3.68, 35.7], 'path.can': [239.6, 2.7, 24.5], 'floor.clockcard': [-301.3, 3.4, 1.2], 'stairs.drawer': [-307.2, 6.28, -3.07], 'stairs.lamp': [-306.4, 6.456, -2.28], 'circle.jig': [-292.48, 3.1, 1.56],
};
/** People sit at a table and things lie on it, and a script calls both of them the table. These are for the things. */
export const TOPS: Record<string, string | V3> = { 'home.table': 'home.letter', 'hall.table': [235.1, 3.14, 28.3], 'hall.piano': [234.05, 3.8, 36.05], 'wren.pillow': 'wren.page', 'gus.chair': 'gus.arm', 'room.bed': 'room.thing' };
/** Work happens in places that already exist. Which of them a day's work is in, and who stands where. */
export const ROOMS: Record<string, { area: Area; names: Record<string, string> }> = {
  repair: { area: 'shops', names: { me: 'repair.behind', them: 'repair.counter', thing: 'repair.screen', c0: 'repair.back', c1: 'repair.door', door: 'repair.door', window: 'repair.screen2' } },
  shop: { area: 'shops', names: { me: 'grocer.till', them: 'grocer.counter', thing: 'grocer.scales', c0: 'grocer.chair', c1: 'grocer.door', door: 'grocer.door', window: 'grocer.notices' } },
  club: { area: 'shops', names: { me: 'club.spot', them: 'club.rack', thing: 'club.bar', c0: 'club.bench', c1: 'club.bench1', door: 'club.lift', window: 'club.board' } },
  canteen: { area: 'yard', names: { me: 'kitchen.counter', them: 'kitchen.seat1', thing: 'kitchen.pot', c0: 'kitchen.seat3', c1: 'kitchen.seat8', door: 'kitchen.tennis1', window: 'kitchen.hatch' } },
  office: { area: 'works', names: { me: 'office.desk0', them: 'office.desk1', thing: 'office.paper', c0: 'office.window', c1: 'office.chairs', door: 'office.stairs', window: 'office.sill' } },
  depot: { area: 'works', names: { me: 'stores.hand', them: 'floor.stores', thing: 'stores.sticks', c0: 'floor.orders', c1: 'floor.time', door: 'floor.lockers', window: 'floor.board' } },
  bench: { area: 'works', names: { me: 'floor.bench0', them: 'floor.mate', thing: 'floor.machineWork', c0: 'floor.prep1', c1: 'floor.stove2', door: 'floor.door', window: 'floor.goods' } },
  dock: { area: 'landing', names: { me: 'landing.root', them: 'landing.step', thing: 'fish.scale', c0: 'fish.0', c1: 'fish.1', door: 'square.c0', window: 'landing.water' } },
  ticket: { area: 'landing', names: { me: 'landing.gangway', them: 'landing.root', thing: 'townTimetable', c0: 'landing.pierRail', c1: 'landing.step', door: 'landing.head', window: 'landing.water' } },
};
/** Lamps somebody can put out: what they are called, the middle of everything that glows because of them, and how far that goes either way. */
export const SWITCHED: [lamp: string, at: V3, by: V3][] = [['wrenLamp', [224.02, 6.5, -20.75], [.92, .72, 1.3]], ['wrenTable', [227.98, 7.36, -20.3], [.5, .6, .5]], ['wrenTable', [227.1, 6.52, -26.4], [.6, .6, .55]], ['officeLamp', [-271.9, 6.4, .6], [.6, 2.7, 4.2]], ['officeLamp', [-301.84, 6.87, 2.76], [.5, .5, .5]], ['hall', [231.5, 4.5, 30.8], [12.2, 4.2, 6.3]]];
/** What a name starts with says roughly where it is, if all else fails. */
export const NEAR: Record<string, SpotId> = {
  ferry: 'ferry', pier: 'yardPierHead', crossing: 'crossing', launch: 'launch', landing: 'landing', square: 'square', shelter: 'shelter', fish: 'fishTables', bait: 'bait', stair: 'stair', bus: 'bus', wren: 'wrenRoom', hall: 'hall', fair: 'square', lantern: 'lanterns',
  bay1: 'floor', bay2: 'floor', bay3: 'floor', bay4: 'bayFour', floor: 'floor', office: 'office', catwalk: 'catwalk', stairs: 'office', yard: 'court', scrap: 'scrap', kitchen: 'kitchen',
  front: 'riseFoot', repair: 'repair', club: 'club', grocer: 'grocer', school: 'school', gus: 'gusPorch', dell: 'dellPorch', pump: 'pump', lamp: 'lampTower', rise: 'riseFoot',
};
export const spotPoint = (id: SpotId): V3 => { const s = SPOTS[id]; return [s.x, s.y, s.z]; };
