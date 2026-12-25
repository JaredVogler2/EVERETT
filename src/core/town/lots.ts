// Every place in Bellwether that has walls, a roof, a surface or a sign and is
// not somebody's home. The pictures are drawn from the same list. What is said
// here is how things were on the first morning; everything after that is in the
// record (walls.ts), with the event that did it.
import type { SpotId } from '../places.ts';
import { AT, FIRM } from './codes.ts';

export type LotKind = 'works' | 'shop' | 'home' | 'public' | 'road' | 'boat' | 'play';
/** What a place is being used for, or not. `never` is before there was anything there at all. */
export const USES = ['', 'used', 'empty', 'boarded', 'offered', 'building', 'gone', 'never'] as const;
export type Use = Exclude<(typeof USES)[number], ''>;
export const USE = { used: 1, empty: 2, boarded: 3, offered: 4, building: 5, gone: 6, never: 7 } as const;
/** The paints there are on the shelf at the county store. The pictures have one of each. */
export const COLORS = ['white', 'cream', 'sky', 'sage', 'rose', 'mustard', 'teal', 'oxblood', 'river'] as const;
export type Color = (typeof COLORS)[number];
/** The same, the way somebody would say it. */
export const COLOR_SAYS: Record<Color, string> = { white: 'white', cream: 'cream', sky: 'pale blue', sage: 'gray-green', rose: 'pink', mustard: 'yellow', teal: 'blue-green', oxblood: 'dark red', river: 'dark green' };
/** What people add to a place. */
export const FEATURES = ['', 'porch', 'ramp', 'tree', 'bench', 'shelter', 'lane', 'boats', 'swings', 'ribs', 'boat', 'boards'] as const;
export type Feature = Exclude<(typeof FEATURES)[number], ''>;
export const FEATURE = { porch: 1, ramp: 2, tree: 3, bench: 4, shelter: 5, lane: 6, boats: 7, swings: 8, ribs: 9, boat: 10, boards: 11 } as const;
export const TREES = ['a fig', 'a live oak', 'a crape myrtle', 'a pecan', 'a loquat', 'a camellia', 'a lemon', 'a red cedar'] as const;

export interface Lot {
  id: string; spot: number; kind: LotKind;
  /** What people call it. */
  name: string;
  /** Condition on the first morning, and what a year of use takes off, both in thousandths of a point. */
  at: number; wear: number;
  use: number; firm: number;
  sign: string; color: number;
  /** Years since it was painted, on the first morning. 0 when it has never had paint on it. */
  dry: number;
}
const lot = (id: string, spot: SpotId, kind: LotKind, name: string, at: number, wear: number, o: { use?: number; firm?: number; sign?: string; color?: Color; dry?: number } = {}): Lot => ({ id, spot: AT[spot], kind, name, at, wear, use: o.use ?? USE.used, firm: o.firm ?? -1, sign: o.sign ?? '', color: o.color ? COLORS.indexOf(o.color) : -1, dry: o.dry ?? 0 });
/** Numbered from 1. A number is never given to anywhere else, because old records use it. */
export const LOTS: readonly Lot[] = [
  lot('', 'floor', 'public', '', 0, 0),
  // the yard
  lot('works', 'floor', 'works', 'the works', 5200, 70, { firm: FIRM.works, sign: 'BELLWETHER AIR WORKS', color: 'cream', dry: 11 }), lot('bayFour', 'bayFour', 'works', 'Bay Four', 4300, 70, { firm: FIRM.works, use: USE.empty }),
  lot('office', 'office', 'works', 'the yard office', 5000, 90, { firm: FIRM.works, color: 'sage', dry: 8 }), lot('kitchen', 'kitchen', 'shop', 'the union kitchen', 5400, 130, { firm: FIRM.kitchen, sign: 'UNION KITCHEN', color: 'cream', dry: 4 }),
  lot('scrap', 'scrap', 'shop', 'Tackett’s', 3200, 60, { firm: FIRM.scrap, sign: 'TACKETT. WILL HAVE ONE', color: 'river', dry: 9 }), lot('slip', 'slip', 'works', 'the slipway', 4000, 150, { firm: FIRM.works }),
  lot('gate', 'gate', 'works', 'the yard gate', 4800, 110, { firm: FIRM.works, sign: 'BELLWETHER AIR WORKS', color: 'river', dry: 6 }), lot('yardPier', 'yardPierRoot', 'public', 'the yard pier', 4600, 230, { firm: FIRM.crossing }),
  // the water
  lot('pier', 'landing', 'public', 'the town landing', 5600, 230, { firm: FIRM.crossing }), lot('ferry', 'ferry', 'boat', 'the Soonest', 6000, 260, { firm: FIRM.crossing, sign: 'SOONEST', color: 'oxblood', dry: 2 }),
  lot('launch', 'launch', 'boat', 'the Otherwise', 5000, 280, { firm: FIRM.crossing, sign: 'OTHERWISE', color: 'white', dry: 3 }), lot('bridge', 'crossing', 'road', 'the bridge', 9000, 180, { use: USE.never }),
  // the landing
  lot('hall', 'hall', 'public', 'the hall', 5200, 170, { firm: FIRM.hall, color: 'oxblood', dry: 7 }), lot('square', 'square', 'public', 'the landing square', 5400, 160), lot('shelter', 'shelter', 'public', 'the bus shelter', 3900, 240, { firm: FIRM.buses, sign: 'SOONER', color: 'teal', dry: 9 }),
  lot('bait', 'bait', 'shop', 'the bait shop', 4900, 180, { firm: FIRM.bait, sign: 'BAIT', color: 'sky', dry: 5 }), lot('fish', 'fishTables', 'public', 'the fish tables', 4400, 260, { firm: FIRM.crab }),
  // Front Street
  lot('grocer', 'grocer', 'shop', 'Mabel’s', 6200, 130, { firm: FIRM.grocer, sign: 'MABEL OSTROW', color: 'sage', dry: 3 }), lot('repair', 'repair', 'shop', 'Amara’s', 5600, 140, { firm: FIRM.repair, sign: 'AMARA REPAIRS', color: 'mustard', dry: 5 }),
  lot('club', 'club', 'public', 'the tram shed', 4700, 120, { firm: FIRM.club, sign: 'BELLWETHER TRAMWAYS' }), lot('hats', 'frontNorth', 'shop', 'Pyne’s', 4300, 150, { use: USE.empty, sign: 'PYNE & DAUGHTER HATS', color: 'river', dry: 14 }),
  lot('bread', 'frontSouth', 'shop', 'the old baker’s', 3900, 150, { use: USE.empty, sign: 'J. SABLE & SON BREAD', color: 'sage', dry: 12 }), lot('lane', 'frontSouth', 'shop', 'the shed in the lane', 3700, 150, { use: USE.empty, color: 'oxblood', dry: 13 }),
  lot('school', 'school', 'public', 'the school', 5300, 190, { firm: FIRM.school, sign: 'FRONT STREET SCHOOL', color: 'cream', dry: 6 }),
  // the Rise
  lot('pump', 'pump', 'public', 'the pump house', 5000, 110, { firm: FIRM.county, color: 'river', dry: 10 }), lot('lamp', 'lampTower', 'public', 'the Lamp', 3600, 150, { use: USE.empty, color: 'white', dry: 19 }), lot('green', 'riseTop', 'public', 'the top of the Rise', 5000, 120),
  // the station
  lot('station', 'station', 'public', 'the station', 5200, 170, { firm: FIRM.county, color: 'cream', dry: 8 }), lot('clinic', 'station', 'public', 'the clinic', 5900, 170, { firm: FIRM.clinic, color: 'white', dry: 3 }),
  // what there is to walk and drive on
  lot('front', 'frontNorth', 'road', 'Front Street', 4700, 260), lot('rise', 'riseMid', 'road', 'Cooper’s Rise', 5100, 200), lot('marsh', 'marshRow', 'road', 'the marsh road', 3700, 330), lot('depot', 'station', 'road', 'the depot road', 4400, 360), lot('yard', 'court', 'road', 'the yard road', 3600, 280),
  // where nothing has been put up yet
  lot('playSquare', 'square', 'play', 'the ground by the hall', 9000, 290, { use: USE.never }), lot('playRise', 'riseTop', 'play', 'the ground by the Lamp', 9000, 290, { use: USE.never }), lot('playMarsh', 'marshRow', 'play', 'the ground at the end of Marsh Row', 9000, 330, { use: USE.never }), lot('playDepot', 'station', 'play', 'the ground behind the depot', 9000, 290, { use: USE.never }),
  // along the water, and across the yard side of it
  lot('rail', 'lanterns', 'public', 'the lantern rail', 4600, 210, { firm: FIRM.county, color: 'river', dry: 7 }), lot('track', 'crossing', 'public', 'the freight crossing', 4200, 170, { firm: FIRM.parcels, color: 'oxblood', dry: 9 }),
];
/** The houses there is one picture of each, and which of the town's homes each one is. The rest of a street is the rest of its homes, in order. */
export const DRAWN: Record<string, number> = { nell: 1, wren: 2, corner: 3, gus: 5, vane: 6, dell: 7, rose: 8, hens: 9, mabel: 11, hallRooms: 12, oak: 14, breadRooms: 24, top: 25, pumpRooms: 27 };
export const LOT: Record<string, number> = Object.fromEntries(LOTS.map((l, i) => [l.id, i]).filter(x => x[0]));
/** Homes come after them: place number 64 is nowhere, 65 is home 1. */
export const HOMES = 64;
/** Which place a firm keeps. */
export const KEPT: readonly number[] = Array.from({ length: 16 }, (_, f) => f === FIRM.works ? LOT.works : ({ [FIRM.kitchen]: LOT.kitchen, [FIRM.scrap]: LOT.scrap, [FIRM.hall]: LOT.hall, [FIRM.bait]: LOT.bait, [FIRM.grocer]: LOT.grocer, [FIRM.repair]: LOT.repair, [FIRM.club]: LOT.club, [FIRM.school]: LOT.school, [FIRM.clinic]: LOT.clinic } as Record<number, number>)[f] ?? 0);

/** How homes on each street were on the first morning, what the weather does to them there, and whether there is any earth to plant a tree in. */
export const STREET: Record<number, { at: number; wet: number; earth: boolean; colors: readonly number[] }> = (() => {
  const c = (...l: Color[]): number[] => l.map(x => COLORS.indexOf(x)), row = (at: number, wet: number, earth: boolean, colors: number[]) => ({ at, wet, earth, colors });
  return {
    [AT.station]: row(5000, 95, false, c('cream', 'white', 'sage')), [AT.marshRow]: row(3900, 130, true, c('white', 'sky', 'sky', 'teal', 'rose')), [AT.workshopRow]: row(5100, 100, true, c('sage', 'cream', 'oxblood', 'mustard')),
    [AT.frontNorth]: row(5600, 105, true, c('cream', 'white', 'sage', 'sky', 'rose')), [AT.frontSouth]: row(5500, 105, true, c('rose', 'cream', 'teal', 'mustard', 'sky')), [AT.riseFoot]: row(5400, 100, true, c('oxblood', 'cream', 'river', 'sage')),
    [AT.riseMid]: row(6100, 90, true, c('white', 'cream', 'sage', 'teal', 'mustard')), [AT.riseTop]: row(6900, 85, true, c('white', 'cream', 'sky')), [AT.pump]: row(5000, 95, true, c('river', 'cream', 'sage')), [AT.gate]: row(4000, 115, false, c('river', 'oxblood', 'cream')),
  };
})();
const ROUND: Record<number, number> = { [AT.gusPorch]: AT.riseMid, [AT.dellPorch]: AT.riseMid, [AT.grocer]: AT.frontNorth, [AT.wrenRoom]: AT.frontNorth, [AT.hall]: AT.frontSouth };
export const streetOf = (spot: number): number => STREET[ROUND[spot] ?? spot] ? ROUND[spot] ?? spot : AT.station;
export const street = (spot: number): (typeof STREET)[number] => STREET[streetOf(spot)];
