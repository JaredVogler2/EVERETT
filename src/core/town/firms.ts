// What there is to do in Bellwether, by the hour and by the month.
import { FERRY_CHANGE, LAUNCH_CHANGE, type Firm, type Skill } from '../cast.ts';
import type { SpotId } from '../places.ts';
import type { Trade } from '../works/types.ts';
import { AT, FIRM, hm, SKILL, WEEKDAYS_ONLY } from './codes.ts';

export const MON_SAT = 0b0111111, WEEKEND = 0b1100000, SUN_THU = 0b1001111;
/** Has to be able to do it, or would like somebody who can. */
export type Kind = [firm: Firm, role: string, spot: SpotId, start: number, end: number, days: number, dollars: number, skill: Skill | '', must: boolean, count: number];
const k = (firm: Firm, role: string, spot: SpotId, start: number, end: number, dollars: number, skill: Skill | '' | `!${Skill}`, count: number, days = WEEKDAYS_ONLY): Kind => [firm, role, spot, start, end, days, dollars, skill.replace('!', '') as Skill | '', skill.startsWith('!'), count];
const RELIEF: readonly Kind[] = [
  k('crossing', 'pilot', 'wheelhouse', hm(6, 15), FERRY_CHANGE, 2600, '!boat', 1),
  k('crossing', 'launchman', 'launch', hm(6), LAUNCH_CHANGE, 2350, '!boat', 1),
  k('buses', 'driver', 'bus', hm(13, 15), hm(20, 30), 1500, '!drive', 2, WEEKEND),
];
/** For a town of two thousand. The first of each firm runs it. */
export const BOOKS: readonly Kind[] = [
  k('parcels', 'depot manager', 'station', hm(7, 30), hm(17), 4200, 'office', 1),
  k('parcels', 'night sorter', 'station', hm(19), hm(27), 2050, '', 60), k('parcels', 'sorter', 'station', hm(6), hm(14), 1880, '', 74), k('parcels', 'sorter', 'station', hm(14), hm(22), 1920, '', 68),
  k('parcels', 'van driver', 'station', hm(7, 30), hm(16), 2220, '!drive', 37), k('parcels', 'loader', 'station', hm(5), hm(13), 1900, 'stores', 37), k('parcels', 'shift lead', 'station', hm(6), hm(14, 30), 2750, '!stores', 7),
  k('parcels', 'clerk', 'station', hm(9), hm(17), 2050, '!office', 17), k('parcels', 'freight hand', 'crossing', hm(7, 20), hm(16, 5), 1980, 'stores', 15), k('parcels', 'freight hand', 'crossing', hm(8, 30), hm(17, 15), 1980, 'stores', 9),
  k('clinic', 'doctor', 'station', hm(8, 30), hm(18), 6200, '!care', 8), k('clinic', 'nurse', 'station', hm(7), hm(15), 2780, '!care', 26), k('clinic', 'nurse', 'station', hm(14), hm(22), 2820, '!care', 18), k('clinic', 'night nurse', 'station', hm(19), hm(27), 2980, '!care', 15), k('clinic', 'orderly', 'station', hm(7), hm(15), 1900, 'care', 18), k('clinic', 'orderly', 'station', hm(19), hm(27), 2020, 'care', 7),
  k('clinic', 'cleaner', 'station', hm(5), hm(11), 1600, '', 12), k('clinic', 'receptionist', 'station', hm(8), hm(16, 30), 1950, '!office', 9), k('clinic', 'clinic cook', 'station', hm(5, 30), hm(13, 30), 1850, '!cook', 7), k('clinic', 'porter', 'station', hm(13), hm(21), 1800, '', 9),
  k('clinic', 'home nurse', 'marshRow', hm(8), hm(16), 2650, '!care', 7), k('clinic', 'home helper', 'marshRow', hm(8), hm(16), 1780, 'care', 12), k('clinic', 'home helper', 'frontSouth', hm(8), hm(16), 1780, 'care', 9),
  k('county', 'county manager', 'station', hm(8, 30), hm(17, 30), 4600, 'office', 1), k('county', 'clerk', 'station', hm(9), hm(17), 2150, '!office', 46), k('county', 'housing officer', 'station', hm(9), hm(17), 2550, '!office', 8), k('county', 'planner', 'station', hm(9), hm(17), 3200, '!office', 7), k('county', 'inspector', 'station', hm(9), hm(17), 2650, 'office', 8),
  k('county', 'road hand', 'station', hm(7), hm(15, 30), 2080, 'build', 27), k('county', 'track hand', 'station', hm(7), hm(15, 30), 2150, 'build', 17), k('county', 'signaller', 'station', hm(6), hm(14), 2450, '', 5), k('county', 'signaller', 'station', hm(14), hm(22), 2480, '', 5), k('county', 'ticket clerk', 'station', hm(5, 30), hm(13, 30), 1950, '', 4), k('county', 'ticket clerk', 'station', hm(11, 30), hm(19, 30), 1950, '', 4),
  k('county', 'gardener', 'riseMid', hm(7, 30), hm(15, 30), 1820, 'farm', 8), k('county', 'collection driver', 'station', hm(5, 30), hm(13), 2150, '!drive', 11), k('county', 'waterworks hand', 'pump', hm(7, 30), hm(16), 2250, '!machine', 4), k('county', 'cleaner', 'station', hm(18), hm(22), 1420, '', 13), k('county', 'librarian', 'hall', hm(10), hm(18), 2200, '!office', 2),
  k('school', 'principal', 'school', hm(7, 30), hm(16, 30), 3800, '!teach', 1), k('school', 'teacher', 'school', hm(7, 50), hm(15, 30), 2820, '!teach', 24), k('school', 'classroom aide', 'school', hm(8, 10), hm(15, 30), 1650, '', 13), k('school', 'school cook', 'school', hm(7, 30), hm(14, 30), 1780, '!cook', 5), k('school', 'cleaner', 'school', hm(15, 30), hm(19, 30), 1450, '', 5), k('school', 'caretaker', 'school', hm(6, 30), hm(15), 1950, 'build', 1), k('school', 'after-school leader', 'hall', hm(14), hm(19), 1720, '', 5),
  k('crab', 'dock manager', 'fishTables', hm(5), hm(13, 30), 3000, 'trade', 1), k('crab', 'crabber', 'fishTables', hm(4, 30), hm(13), 2150, '!boat', 50), k('crab', 'packer', 'fishTables', hm(5, 30), hm(13, 30), 1750, '', 31), k('crab', 'net mender', 'frontSouth', hm(8), hm(16), 1720, '', 6), k('crab', 'ice driver', 'station', hm(5), hm(12, 30), 2050, '!drive', 4),
  k('buses', 'bus foreman', 'station', hm(6), hm(14, 30), 2900, 'drive', 1), k('buses', 'driver', 'bus', hm(5, 20), hm(13, 30), 2220, '!drive', 9), k('buses', 'driver', 'bus', hm(13), hm(23, 10), 2320, '!drive', 6), k('buses', 'driver', 'bus', hm(6, 30), hm(13, 30), 1500, '!drive', 2, WEEKEND), k('buses', 'bus mechanic', 'station', hm(8), hm(17), 2650, '!engine', 4), k('buses', 'cleaner', 'station', hm(20), hm(24), 1450, '', 2),
  k('grocer', 'shop manager', 'station', hm(8), hm(17), 2400, '!trade', 1), k('grocer', 'shop assistant', 'grocer', hm(7), hm(14), 1620, 'trade', 6, MON_SAT), k('grocer', 'shop assistant', 'grocer', hm(13), hm(20), 1620, 'trade', 6, MON_SAT), k('grocer', 'shop assistant', 'station', hm(7), hm(15), 1650, 'trade', 10, MON_SAT), k('grocer', 'shop assistant', 'station', hm(14), hm(22), 1680, 'trade', 10), k('grocer', 'canteen cook', 'station', hm(5, 30), hm(13, 30), 1850, '!cook', 7), k('grocer', 'canteen cook', 'station', hm(13), hm(21), 1850, '!cook', 6), k('grocer', 'delivery driver', 'grocer', hm(9), hm(17), 1900, '!drive', 2),
  k('astley', 'agent', 'frontNorth', hm(9), hm(17), 2350, '!office', 4), k('astley', 'repairs hand', 'frontNorth', hm(8), hm(16, 30), 2050, '!build', 8), k('astley', 'cleaner', 'frontNorth', hm(6), hm(11), 1500, '', 4),
  k('crossing', 'pilot', 'wheelhouse', hm(7, 50), hm(18, 40), 1700, '!boat', 1, WEEKEND), k('crossing', 'deckhand', 'ferry', hm(6, 15), FERRY_CHANGE, 1860, '!boat', 1), k('crossing', 'deckhand', 'ferry', hm(7, 50), hm(18, 40), 1200, '!boat', 2, WEEKEND), k('crossing', 'ticket clerk', 'landing', hm(6, 15), hm(14), 1850, '', 1), k('crossing', 'ticket clerk', 'landing', hm(13), hm(20), 1850, '', 1), k('crossing', 'pier hand', 'yardPierRoot', hm(8, 30), hm(17, 15), 1800, '', 2),
  k('kitchen', 'kitchen hand', 'kitchen', hm(8, 30), hm(16), 1680, '', 4), k('kitchen', 'server', 'kitchen', hm(10, 30), hm(15), 1200, '', 2),
  k('scrap', 'yard hand', 'scrap', hm(8, 30), hm(17), 1800, '', 2), k('bait', 'shop assistant', 'bait', hm(14), hm(18, 30), 1350, 'trade', 1, MON_SAT),
  k('repair', 'repairer', 'repair', hm(10), hm(18), 2050, 'electrical', 1), k('club', 'club keeper', 'club', hm(14), hm(21), 1700, '', 1, MON_SAT), k('club', 'coach', 'club', hm(17), hm(20, 30), 1000, '', 1),
  k('hall', 'youth worker', 'hall', hm(14), hm(20), 1800, 'care', 1), k('hall', 'cleaner', 'hall', hm(7), hm(11), 1300, '', 1),
  ...RELIEF,
];
/** What a principal's job pays, in dollars a month. The works pays its own. */
export const PAY: Record<string, number> = { pilot: 2900, 'night sorter': 2050, 'airframe mechanic': 3400, electrician: 3550, shopkeeper: 1500, driver: 2220, deckhand: 1860, 'co-owner': 0, 'stores hand': 2650, foreman: 4500, owner: 2300, caretaker: 2100, cook: 1900, 'night nurse': 2980, 'route officer': 2650, 'scrap dealer': 2300, 'night watch': 2650, orderly: 1900, baker: 1950, crabber: 2150, teacher: 2820, landlord: 3500, secretary: 2050, launchman: 2450, repairer: 2050 };
/** Who belongs to which of the works' trades. */
export const WORKS_TRADE: Record<string, Trade> = { 'airframe mechanic': 'airframe', electrician: 'electrical', 'stores hand': 'stores', foreman: 'inspect', 'night watch': 'stores' };
export const TRADE_ROLE: Record<Trade, string> = { airframe: 'airframe mechanic', engine: 'engine fitter', electrical: 'electrician', inspect: 'inspector', machine: 'machinist', paint: 'painter', stores: 'stores hand' };
export const TRADE_SKILL: Record<Trade, number> = { airframe: SKILL.airframe, engine: SKILL.engine, electrical: SKILL.electrical, inspect: SKILL.inspect, machine: SKILL.machine, paint: SKILL.paint, stores: SKILL.stores };
export const TRADE_SPOT: Record<Trade, number> = { airframe: AT.bayFour, engine: AT.floor, electrical: AT.floor, inspect: AT.floor, machine: AT.floor, paint: AT.hangarDoor, stores: AT.floor };
/** By day nine to six; a night shift goes home on the last launch. */
/** How often somebody from away turns up for a place in each trade, out of a hundred tries about a month apart. The stand-in crew in works/crew.ts goes by much the same. */
export const TRADE_FOUND: Record<Trade, number> = { airframe: 60, engine: 55, electrical: 40, inspect: 14, machine: 50, paint: 70, stores: 90 };
export const DAY_SHIFT = [hm(9), hm(18)] as const, NIGHT_SHIFT = [hm(13), hm(22, 15)] as const, LEARN_SHIFT = [hm(9), hm(17, 30)] as const;
/** Places whose owner is the whole firm. */
export const OWNED = new Set([FIRM.grocer, FIRM.scrap, FIRM.bait, FIRM.repair, FIRM.astley, FIRM.crab, FIRM.parcels]);
/** The public purse stands behind these. */
export const PUBLIC = new Set([FIRM.school, FIRM.clinic, FIRM.county, FIRM.hall, FIRM.buses, FIRM.crossing, FIRM.kitchen, FIRM.club]);
