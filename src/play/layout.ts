// Which pieces stand where, and what they are called when a script says so.
import { LAND, SPOTS, type SpotId } from '../core/places.ts';
import type { Mark, Mesh, V3 } from '../render/kit.ts';
import type { Options } from '../render/pieces/index.ts';
import { FERRY } from '../render/pieces/ferry.ts';
import { deck, outward, type Deck } from './ground.ts';

export type Area = 'yard' | 'works' | 'landing' | 'hall' | 'wren' | 'rise' | 'shops' | 'river' | 'ferry' | 'launch' | 'bus' | 'freight' | 'under' | 'fair' | 'home' | 'room' | 'spit' | 'row' | 'bridge' | 'station';
/** What the scenery needs to know about the moment. */
export interface Now { place: string; area: Area | null; year: number; /** How the river is crossed: boats, bridge, call or none. */ way: string; /** The river has gone out far enough to stand on. */ low: boolean }
export interface Entry {
  piece: string; area: Area; /** When the same piece stands in two places. */ id?: string; at?: V3; ry?: number; opt?: Options;
  /** Inside something. Not in the mirror, and only drawn from this near, metres past its own edge. */ inside?: number;
  /** Not seen by the sun. */ noShade?: boolean; /** Only there when this is so. */ when?: (n: Now) => boolean;
}
const y = FERRY.roof + .06, here = (a: Area) => (n: Now) => n.area === a, late = (n: Now) => n.year >= 34, rowed = (n: Now) => late(n) && (n.way === 'call' || n.way === 'none');
export const idOf = (e: Entry): string => e.id ?? e.piece;
export const LAYOUT: Entry[] = [
  { piece: 'farShore', area: 'river', noShade: true }, { piece: 'channelMarks', area: 'river', noShade: true },
  { piece: 'hull', area: 'ferry' }, { piece: 'house', area: 'ferry' }, { piece: 'wheelhouse', area: 'ferry' }, { piece: 'launchBoat', area: 'launch' }, { piece: 'bus', area: 'bus', opt: { tyres: false } }, { piece: 'rowboat', area: 'row', opt: { oars: 'none' } }, { piece: 'boatLamp', area: 'row' },
  { piece: 'yardPier', area: 'yard' }, { piece: 'yardGround', area: 'yard' }, { piece: 'yardGate', area: 'yard' }, { piece: 'hangar', area: 'yard' }, { piece: 'scrapBins', area: 'yard' }, { piece: 'kitchen', area: 'yard' }, { piece: 'lastPost', id: 'lastPost.west', area: 'yard', opt: { side: 'west', knockers: 0 } },
  ...['hangarInside', 'hangarInside.bays', 'hangarInside.stores', 'hangarInside.common', 'hangarInside.four', 'office', 'catwalk', 'craft.yellow', 'craft.island', 'craft.mail', 'craft.four', 'fixture', 'pegboard'].map((piece): Entry => ({ piece, area: 'works', inside: piece === 'hangarInside' || piece.startsWith('craft') ? 96 : 44 })),   // the doors are ten meters wide, so the big things show from the pier
  { piece: 'landingGround', area: 'landing' }, { piece: 'landingGreen', area: 'landing' }, { piece: 'townPier', area: 'landing' }, { piece: 'lanternRail', area: 'landing' }, { piece: 'shelter', area: 'landing' }, { piece: 'fishTables', area: 'landing' }, { piece: 'baitShop', area: 'landing' }, { piece: 'hall', area: 'landing' }, { piece: 'hallPanes', area: 'landing', noShade: true }, { piece: 'lastPost', id: 'lastPost.east', area: 'landing', opt: { side: 'east', knockers: 0 } }, { piece: 'callBoats', area: 'landing', when: rowed },
  { piece: 'wrenRoom', area: 'wren', opt: { door: false }, inside: 22 }, { piece: 'wrenDoor', area: 'landing', at: [224.07, 5.5, -24.63], ry: -Math.PI / 2, noShade: true }, { piece: 'hallInside', area: 'hall', inside: 26 }, { piece: 'fair', area: 'fair', opt: { moving: false }, when: here('fair') },
  { piece: 'frontStreet.road', area: 'rise' }, { piece: 'frontStreet.north', area: 'rise' }, { piece: 'frontStreet.south', area: 'rise' }, { piece: 'rise.street', area: 'rise' }, { piece: 'rise.gardens', area: 'rise' }, { piece: 'rise.hill', area: 'rise' },
  { piece: 'nellHouse', area: 'rise' }, { piece: 'pumpHouse', area: 'rise' }, { piece: 'gusHouse', area: 'rise' }, { piece: 'dellHouse', area: 'rise' }, { piece: 'lampTower', area: 'rise' }, { piece: 'lowWater', area: 'rise', when: n => n.low && n.area === 'spit' },
  { piece: 'grocerInside', area: 'shops', inside: 22 }, { piece: 'repairInside', area: 'shops', inside: 22 }, { piece: 'clubInside', area: 'shops', inside: 22 },
  { piece: 'home', area: 'home', at: [288, 13, -30], when: here('home') }, { piece: 'room', area: 'room', at: [300, 15, 40], when: here('room') }, { piece: 'spit', area: 'spit', when: n => n.area === 'spit' || n.low }, { piece: 'crossingBridge', area: 'bridge', when: n => n.area === 'bridge' || late(n) && n.way === 'bridge' }, { piece: 'station', area: 'station', at: [1180, 6, 900], when: here('station') }, { piece: 'under', area: 'under' },
];
/** What has to be standing before the curtain goes up, and what can follow while people talk. The outline of the far bank always comes too. */
const inYard: [Area[], Area[]] = [['yard', 'ferry', 'launch'], ['works', 'freight', 'landing']], inWorks: [Area[], Area[]] = [['yard', 'works'], ['ferry', 'launch', 'freight']], onRise: [Area[], Area[]] = [['rise', 'shops'], ['landing', 'ferry']];
export const PLACES: Record<string, { area: Area; needs: [Area[], Area[]] }> = {
  ferry: { area: 'ferry', needs: [['ferry', 'yard'], ['launch', 'freight', 'landing', 'wren', 'bus']] }, launch: { area: 'launch', needs: [['launch', 'yard'], ['landing', 'ferry']] }, yardPier: { area: 'yard', needs: [['yard', 'ferry', 'launch', 'freight'], ['landing', 'wren', 'bus']] }, pier: { area: 'yard', needs: inYard }, yard: { area: 'yard', needs: inYard }, kitchen: { area: 'yard', needs: inYard }, works: { area: 'works', needs: inWorks },
  landing: { area: 'landing', needs: [['landing', 'ferry', 'bus'], ['rise', 'launch', 'yard', 'wren']] }, shelter: { area: 'landing', needs: [['landing', 'bus'], ['rise', 'ferry', 'launch']] }, bus: { area: 'bus', needs: [['bus', 'landing', 'rise'], ['ferry', 'yard', 'launch']] }, wrenRoom: { area: 'wren', needs: [['landing', 'wren'], ['bus', 'ferry', 'launch', 'rise', 'yard']] }, hall: { area: 'hall', needs: [['landing', 'hall'], ['ferry', 'rise']] }, fair: { area: 'fair', needs: [['landing', 'fair'], ['bus', 'ferry', 'rise']] },
  front: { area: 'rise', needs: onRise }, rise: { area: 'rise', needs: onRise }, gusHouse: { area: 'rise', needs: onRise }, home: { area: 'home', needs: [['home'], ['rise', 'landing', 'ferry']] }, room: { area: 'room', needs: [['room'], ['rise', 'landing']] },
  spit: { area: 'spit', needs: [['spit', 'ferry'], ['landing', 'yard', 'rise']] }, row: { area: 'row', needs: [['row', 'ferry', 'landing', 'yard'], []] }, bridge: { area: 'bridge', needs: [['bridge', 'yard', 'landing'], ['ferry', 'rise']] }, under: { area: 'under', needs: [['under'], []] }, station: { area: 'station', needs: [['station'], []] },
};
/** One word in a script, and all the pieces that have to hear about it. */
const WORKS = ['hangar', 'hangarInside', 'hangarInside.bays', 'hangarInside.stores', 'hangarInside.common', 'hangarInside.four', 'office', 'catwalk', 'craft.yellow', 'craft.island', 'craft.mail', 'craft.four'];
const flat = (o: Options, ...keys: string[]): Options => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
export function meaning(piece: string, o: Options): [string, Options][] {
  switch (piece) {
    case 'hangarInside': return WORKS.map(id => [id, flat(o, 'year', 'bays', 'four', 'lamps')] as [string, Options]).concat([['pegboard', flat(o, 'note')]]);
    // Dark is only the switch. The bulbs are still in, for anybody who goes and puts them on.
    case 'hall': { const all: Options = { ...flat(o, 'use', 'kept'), ...(o.use === undefined ? {} : { live: o.use === 'dark' ? 1 : 0 }) }; return [['hall', all], ['hallInside', all], ['hallPanes', all]]; }
    case 'landing': return [['landingGreen', flat(o, 'plate')]];
    case 'lanternRail': return [['lanternRail', o]];
    case 'home': { const n = Number(o.n ?? 0), bank = String(o.bank ?? 'riseMid'); return [['home', { rooms: 2, kids: 0, ...o, n: ((n % 8) + 8) % 8, bank }]]; }
    default: return LAYOUT.some(e => idOf(e) === piece) ? [[piece, o]] : [];
  }
}
/** Homes are where their windows say they are. Which way they look is west, over the roofs, at the river. */
export const homeAt = (bank: string): V3 => bank.startsWith('front') ? [262, 9, bank === 'frontNorth' ? -60 : 70] : bank === 'marshRow' ? [262, 5, 240] : bank === 'workshopRow' ? [292, 8, 58] : [288, 13, -30];
/** What each year does to things nobody mentions. */
export const aged = (year: number, way: string): [string, Options][] => [...WORKS.map((id): [string, Options] => [id, { year }]), ['lanternRail', { year }], ['wrenRoom', { year }], ['gusHouse', { year }], ['dellHouse', { year }], ['lastPost.west', { knockers: year >= 19 ? 1 : 0 }], ['lastPost.east', { knockers: year >= 34 ? 2 : 0 }], ['callBoats', { only: way === 'none' }]];
/** Parts of the ferry that move by themselves. */
export const HELM: V3 = [FERRY.wheel.x1 - .72, y + .98, 0], CORD: V3 = [FERRY.cord[0], y + FERRY.wheel.h - .03, FERRY.cord[2]];
/** Clock faces that need hands: the anchor, the piece it is on, which way it looks from there, and how big. */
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
  'hall.finch': 'hall.piano', 'hall.pins': 'hall.pin', 'hall.porch': 'hall.steps', 'hall.stage': 'hall.stage0', 'hall.row1': 'hall.c1', 'hall.row2': 'hall.c4', 'hall.row3': 'hall.c9', 'hall.row4': 'hall.c11', 'hall.row5': 'hall.c5', 'hall.row6': 'hall.c16', 'hall.row8': 'hall.c18',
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
  'hall.aisle': { at: [233.5, 2.4, 30.4], face: -1.4 }, 'hall.pianoLeft': { at: [235.55, 2.4, 34.72], face: .05, pose: 'sit', h: .47 }, 'hall.pianoSide': { at: [233.55, 2.4, 34.75], face: 1.05 }, 'hall.pim': { at: [236.35, 2.4, 35.45], face: -1.35 }, 'hall.pinLean': { at: [233.8, 2.4, 35.3], face: .8 }, 'hall.tuner': { at: [235.6, 2.4, 34.95], face: -.55 }, 'hall.out': { at: [226.3, 2.1, 22.3], face: .2 }, 'hall.table': { at: [235.7, 2.4, 28.3], face: -1.5, pose: 'sit', h: .46 }, 'hall.table2': { at: [235.7, 2.4, 29.5], face: -1.6 },
  'rail.1': { at: [216.55, 2.1, -13.1], face: -1.57 }, 'rail.2': { at: [216.6, 2.1, -11.6], face: -1.57 }, 'rail.3': { at: [216.6, 2.1, -10.4], face: -1.57 }, 'rail.4': { at: [216.75, 2.1, -8.4], face: -1.57 }, 'rail.5': { at: [216.6, 2.1, -7.3], face: -1.57 }, 'rail.6': { at: [216.6, 2.1, -5.6], face: -1.57 }, 'rail.7': { at: [216.6, 2.1, -4.7], face: -1.5 },
  'spit.far': { at: [2.5, .36, 46.4], face: .5 }, 'spit.near': { at: [3.5, .36, 44.9], face: -.6 }, 'spit.kid': { at: [4.5, .44, 34.6], face: 1.9 },
  'landing.crabber': { at: [215.25, 2.1, -18.3], face: -1.57 }, 'landing.tables': { at: [216.7, 2.1, -17.5], face: -2.2 },
  'pier.end': { at: [-189.7, 1.9, .5], face: 1.57 }, 'pier.boat': { at: [-186.35, .5, -.2], face: -1.57 }, 'rise.gate': { at: [287.6, 7.25, -2.0], face: -1.6 }, 'rise.path': { at: [289.6, 7.55, -3.4], face: -1.3 }, 'gus.foot': { at: [282.98, 7.3, -9.5], face: -2.24 },
  'square.sun': { at: [227.1, 2.2, 1.5], face: .4 }, 'square.bench1': { at: [229.34, 2.2, 3.98], face: -Math.PI / 2, pose: 'sit', h: .45 }, 'landing.fishing1': { at: [188.7, 1.9, -.1], face: -1.57 },
  'floor.crate': { at: [-276.3, 2.1, -12.4], face: 1.2 }, 'floor.aisle': { at: [-293.3, 2.1, -.45], face: 0 }, 'floor.mate': { at: [-280.7, 2.1, -.1], face: 2.2 }, 'bay4.visitor': { at: [-298.7, 2.1, -17.7], face: 2.8 }, 'yard.thea': { at: [-259.9, 2.1, -.9], face: 1.35 },
  'scrap.gus': { at: [-266.2, 2.1, 9.6], face: -.9 }, 'scrap.hand': { at: [-266.9, 2.1, 12.3], face: -2.3 }, 'front.step': { at: [252.5, 2.2, -33.6], face: 1.57 }, 'front.door': { at: [253.9, 2.35, -33.6], face: -1.57 },
  'square.run': { at: [229.2, 2.2, 8.3], face: 1.2 }, 'hall.seen': { at: [235.7, 2.4, 28.9], face: 1.4 }, 'bay2.pair': { at: [-278.95, 2.1, -31.15], face: 1.57 }, 'prep.far': { at: [-292.6, 2.1, .95], face: .5 }, 'prep.beside': { at: [-292, 2.1, 3], face: 2.5 }, 'prep.alone': { at: [-295.1, 2.1, 3.02], face: Math.PI },
  'station.teo': { at: [1180.1, 6, 904], face: Math.PI }, 'station.late': { at: [1180.75, 6, 902.2], face: .1 }, 'station.by': { at: [1177.65, 6, 903.2], face: -2.1 },
  // Where to look from when nobody is anybody.
  'from.stop': { at: [225.5, 2.1, 6.3] }, 'from.ramp': { at: [220.6, 2.1, 3.6] }, 'from.berth': { at: [-205, 1.95, -.6] }, 'from.launch': { at: [-198.4, 1.95, -2.4] }, 'from.edge': { at: [-197.2, 1.95, -3.9] }, 'from.rail': { at: [-205.8, 1.95, -1.5] }, 'from.pier': { at: [-207.2, 1.95, -.5] }, 'from.bench': { at: [225.4, 2.1, 5.9] }, 'from.platform': { at: [1179.6, 6, 905.2] }, 'from.hall': { at: [231.6, 2.4, 26.4] }, 'from.stage': { at: [234, 2.4, 28] }, 'from.fair': { at: [220.4, 2.1, -4.7] },
  'from.slip': { at: [-253.6, 2.1, -17.4] }, 'from.compass': { at: [-255.4, 2.1, -12.6] }, 'from.floor': { at: [-286.8, 2.1, -.4] }, 'from.machine': { at: [-296.2, 2.1, -.4] }, 'from.prep': { at: [-289.6, 2.1, -.6] }, 'from.bolts': { at: [-297.2, 2.1, .6] }, 'from.pins': { at: [-300.2, 2.1, 5] }, 'from.help': { at: [-299.5, 2.1, -.7] }, 'from.ends': { at: [-296, 2.1, -.6] }, 'from.board': { at: [-296.7, 2.1, 1.6] }, 'from.coats': { at: [-286.4, 2.1, 4.9] }, 'from.late': { at: [-296.6, 2.1, -2.4] }, 'from.tail': { at: [-281.9, 2.1, -29.2] }, 'from.reamer': { at: [-304.6, 2.1, -19.4] },
};
/** Where to look for something that has no anchor of its own. */
export const POINTS: Record<string, V3> = {
  'gus.post': [282.36, 8.54, -10.13], 'spit.lamp0': [1.9, .4, 47.1], 'spit.lamp1': [8.1, .4, 31.9], 'spit.lamp2': [4.1, .4, 32.6],
  'landing.water': [120, 2.2, -2], 'crossing.train': [LAND.track, 3.3, 0], 'ferry.shore': [-233.2, .55, -30.5], 'gate': [LAND.gate, 3.2, 0], 'hall.cards': [238.05, 4.22, 27.7], 'hall.lectern': [238.1, 4.2, 27.7], 'hall.crowd': [229.8, 3.5, 29.6], 'hall.robot': [239.9, 3.1, 31.4], 'hall.switch': [223.05, 3.7, 25.32], 'hall.table': [235.1, 3.14, 28.3],
  'hall.roof': [243, 9.5, 36], 'hall.door': [224.5, 3.4, 25.1], 'hall.piano': [235.3, 3.3, 34.1], 'prep.top': [-292.15, 3.04, 2.2], 'prep.bolts': [-295.4, 3.1, 1.95], 'prep.rubber': [-291.75, 3.03, 2.35],
  'office.window': [-271.9, 6.4, .6], 'landing.pots': [213.6, .5, -18.4], 'pier.post': [-188.75, 2.95, .35], 'landing.boat': [192.6, .8, -4.2], 'scrap.rim': [-268, 3.15, 11], 'scrap.bin': [-268, 2.6, 11], 'front.door': [254.2, 3.5, -33.6],
  'bus.stop': [232.4, 3.4, 8.2], 'stop.sign': [230.06, 3.74, 5.37], 'slip.rails': [-257.4, 2.28, -21.6], 'compass.rim': [-260.3, 2.2, -8.4], 'prep.mine': [-293.5, 3.08, 2.42], 'prep.etta': [-291.68, 3.08, 1.78], 'prep.nuts': [-295.1, 3.08, 2.42], 'square.slat': [229.2, 2.72, 5.3], 'bay2.hinge': [-277.5, 3.98, -31.05], 'bay2.pins': [-278.25, 3.9, -31.1], 'bay1.hinge': [-302.2, 3.98, -17.05],
  // And what there is to see from each of those spots.
  'to.stop': [230.5, 3.2, 8.2], 'to.ramp': [216.6, 3.2, .5], 'to.berth': [-201.9, 3.3, 1.5], 'to.launch': [-195.3, 3.3, -4.6], 'to.edge': [-193.4, 1.9, -7.4], 'to.rail': [-202.2, 3.2, .4], 'to.pier': [-199, 3.2, -.9], 'to.bench': [229.3, 3, 4.8], 'to.platform': [1181.7, 7.9, 899], 'to.hall': [238.4, 3.9, 29], 'to.stage': [239.7, 4.3, 29.1], 'to.fair': [224.2, 3.2, -3.9],
  'to.slip': [-260.6, 3.5, -21.6], 'to.compass': [-262.4, 3.7, -7], 'to.floor': [-296, 3.3, -.9], 'to.prep': [-292.2, 3.1, 2.4], 'to.bolts': [-294.4, 3.2, 2.9], 'to.pins': [-297.4, 3.3, 6.7], 'to.help': [-295.4, 3.1, 4.9], 'to.ends': [-293.7, 3.1, 2.8], 'to.board': [-300.4, 3.5, -.8], 'to.coats': [-289, 3.4, 7.2], 'to.late': [-299.6, 3.4, -.4], 'to.tail': [-278, 3.5, -31.4], 'to.reamer': [-301.6, 3.6, -16.8],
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
export const SWITCHED: [lamp: string, at: V3, by: V3][] = [['wrenLamp', [224.02, 6.5, -20.75], [.92, .72, 1.3]], ['officeLamp', [-271.9, 6.4, .6], [.6, 2.7, 4.2]], ['officeLamp', [-301.84, 6.87, 2.76], [.5, .5, .5]], ['hall', [231.5, 4.5, 30.8], [12.2, 4.2, 6.3]]];
/** What a name starts with says roughly where it is, if all else fails. */
export const NEAR: Record<string, SpotId> = {
  ferry: 'ferry', pier: 'yardPierHead', crossing: 'crossing', launch: 'launch', landing: 'landing', square: 'square', shelter: 'shelter', fish: 'fishTables', bait: 'bait', stair: 'stair', bus: 'bus', wren: 'wrenRoom', hall: 'hall', fair: 'square', lantern: 'lanterns',
  bay1: 'floor', bay2: 'floor', bay3: 'floor', bay4: 'bayFour', floor: 'floor', office: 'office', catwalk: 'catwalk', stairs: 'office', yard: 'court', scrap: 'scrap', kitchen: 'kitchen',
  front: 'riseFoot', repair: 'repair', club: 'club', grocer: 'grocer', school: 'school', gus: 'gusPorch', dell: 'dellPorch', pump: 'pump', lamp: 'lampTower', rise: 'riseFoot',
};
export const spotPoint = (id: SpotId): V3 => { const s = SPOTS[id]; return [s.x, s.y, s.z]; };
