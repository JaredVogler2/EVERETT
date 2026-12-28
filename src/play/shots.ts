// Where to stand to see what happened to a place, and what the thread is tied
// to there. Nobody's eyes: these are the only pictures in the game that belong
// to no one, and they are as few as will do.
import { Vector3 } from 'three';
import type { SpotId } from '../core/places.ts';
import type { Area } from './layout.ts';
import type { V3 } from '../render/kit.ts';
import { clamp, smooth } from './pulse.ts';

/** From here, to there, and how much of it, up and down, in degrees. */
export type View = readonly [at: V3, to: V3, fov: number];
export interface Shot {
  id: string; bank: 'yard' | 'town'; wide: View; tall: View;
  /** Where the thread is tied. */ knot: V3; /** How far out from there the last thing in the picture is, as the edge counts it. */ far: number;
  /** Where people come out of and go into. */ door: V3; /** Which way they leave, and come from. */ off: V3; /** Where the thread goes on to, as long as there is nothing nearer: a door, somewhere in the picture. */ lead: V3; /** Where they stop, in twos. */ stands: readonly (readonly [x: number, z: number])[]; /** And where they do as long as the place is open. */ within?: readonly (readonly [x: number, z: number])[];
}
/** Well in front of it, so that a thread going there does not go through whoever is looking. */
const ahead = ([a, b]: View, p: V3): boolean => { const x = b[0] - a[0], z = b[2] - a[2]; return ((p[0] - a[0]) * x + (p[2] - a[2]) * z) / Math.hypot(x, z) > 5; };
const shot = (id: string, bank: Shot['bank'], wide: View, tall: View, knot: V3, far: number, door: V3, off: V3, ...stands: [number, number][]): Shot => ({ id, bank, wide, tall, knot, far, door, off, lead: ahead(wide, door) && ahead(tall, door) ? door : off, stands });
/** The way from one camera to another. Close by, it is a step to the side, and on Front Street down the middle of the road, not along the poles. Any farther is up over the roofs, across and down. */
/** Meters: as far as anybody would go without leaving the ground. */
export const NEAR = 14;
export function between(a: { x: number; y: number; z: number }, b: Vector3, k: number, out = new Vector3()): Vector3 {
  const far = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (far < NEAR) { const up = 4 * k * (1 - k); out.set(a.x, a.y, a.z).lerp(b, k); out.y += Math.max(.5, far * .075) * up; if (Math.abs(b.z - a.z) > 6 && a.x > 243 && b.x > 243) out.x += 3.2 * up; return out; }
  const over = smooth(clamp((k - .1) / .8, 0, 1)), high = smooth(clamp(k / .38, 0, 1)) * smooth(clamp((1 - k) / .38, 0, 1));
  // Allow for the tree crowns above the higher of the two landings.
  // A fixed height above sea level cuts through the oak from the lane.
  const roof = Math.max(15.6 + Math.max(0, far - 60) * .05, Math.max(a.y, b.y) + 9.3);
  out.set(a.x, a.y, a.z).lerp(b, over);
  out.y += (Math.min(32, roof) - out.y) * high;
  return out;
}
export const SHOTS = {
  gate: { ...shot('gate', 'yard', [[-245.6, 3.9, 2.2], [-262, 4.9, -3.4], 58], [[-243.2, 3.9, 1.2], [-262, 5.2, -.6], 76], [-255.1, 3.3, 3.2], 46, [-267, 2.1, -5], [-242, 2.1, -7.5], [-254.2, .5], [-253.5, -.5], [-254.4, -1.9], [-253.4, -2.6], [-254, 2.1], [-253.2, 1.4]), within: [[-254.2, .7], [-253.6, -.2], [-257.6, -2.3], [-258.5, -1.8], [-260.6, 1.2], [-261.3, .4]] },
  // The knot sits outside the sliding door, clear of the projecting
  // frame even from the oblique view across the apron.
  floor: shot('floor', 'yard', [[-259.4, 3.9, -2.6], [-275, 5, -13.4], 56], [[-257.6, 3.9, -9.6], [-275, 6.2, -15.4], 76], [-270.8, 3.4, -13.3], 30, [-277, 2.1, -15], [-256.6, 2.1, -24], [-269.6, -12.2], [-268.8, -13.2], [-267.2, -14.8], [-266.4, -15.6], [-270, -10.4], [-268.8, -10.6]),
  pier: shot('pier', 'yard', [[-216, 4.3, 3.6], [-196, 2.7, -1.5], 56], [[-215.4, 4.3, 1.8], [-196, 3.4, .4], 76], [-205.7, 3.5, -2.2], 24, [-190.5, 1.95, .4], [-232, 1.95, 0], [-204.4, 1.2], [-203.6, 2], [-202.4, -.4], [-202.4, -1.6], [-207.2, -1.2], [-208.4, -.8]),
  stop: shot('stop', 'town', [[222.5, 3.7, 9.5], [231, 3.2, 4], 56], [[221.4, 3.8, 10.2], [231.2, 3.9, 4.9], 78], [230.1, 3.7, 5.4], 26, [236.4, 2.1, 8.6], [218.6, 2.1, 3.4], [228.2, 7.2], [227.4, 6.4], [229, 8], [228.2, 8.8], [228.6, 4.4], [227.4, 4.4]),
  bait: shot('bait', 'town', [[211.6, 4.4, -15.6], [227.4, 4.7, -20.4], 50], [[211.2, 4.4, -16], [223.8, 5.2, -20.97], 74], [222.36, 3.12, -19.36], 26, [223.1, 2.1, -18.6], [219.4, 2.1, -29], [221.7, -20.9], [221.7, -19.7], [220.9, -22.1], [220.1, -21.3], [221.7, -18.5], [221.7, -17.3]),
  green: shot('green', 'town', [[230.6, 3.9, 14.4], [240, 3.1, 21.5], 56], [[229.4, 4, 13.4], [239.4, 3.6, 21.4], 78], [234.35, 3.05, 18.6], 24, [246, 2.1, 12.5], [226, 2.1, 23.4], [237, 20], [237.8, 19.2], [236.2, 17.2], [237, 16.4], [234.2, 18.8], [234.2, 20.4]),
  north: shot('north', 'town', [[246.4, 3.9, -9], [254, 4.2, -26], 54], [[245.4, 3.9, -10], [253.6, 5.4, -26], 76], [252.75, 5.4, -26.6], 34, [254.2, 2.2, -30.4], [248.6, 2.1, -9.5], [250.6, -18.2], [251.4, -17.4], [248.2, -19], [247.4, -19.8], [251, -21.4], [250.2, -22.2]),
  south: shot('south', 'town', [[246.4, 3.9, 3.5], [254, 4.1, 26], 54], [[245.2, 3.9, 5.4], [253.4, 5.6, 20.6], 76], [253.05, 4.4, 14.8], 34, [254.2, 2.2, 28.8], [247.6, 2.1, 5.5], [251.4, 13.8], [252.2, 13], [248.2, 14.6], [247.4, 15.4], [251.4, 16.6], [250.6, 17.4]),
  rise: shot('rise', 'town', [[262, 6.4, -4], [312, 12.6, -9], 52], [[259.6, 5.9, -4], [300, 12.4, -5.6], 74], [276.48, 7.6, -.8], 60, [280.6, 6.4, -7.2], [258.6, 2.6, -4], [279, -4], [279, -5.2], [275, -6.8], [276.2, -6.8], [275, -2.4], [275.6, -3.4]),
  oak: shot('oak', 'town', [[296.25, 10.14, -3.94], [292.85, 9.67, 4.95], 42], [[295.2, 10.13, -5.74], [293.62, 9.82, 5.46], 71], [292.08, 9.47, 5.61], 29,
    [294.40, 8.0, -.44], [289.5, 7.45, -1.22], [293.57, -1.57], [294.51, -1.34], [295.46, -.93], [295.89, -1.71], [293.86, .41], [294.64, .41]),
  lane: shot('lane', 'town', [[247, 3.9, 41], [259, 4.3, 51], 54], [[246.4, 3.9, 41.6], [258.4, 5.2, 51.8], 76], [253.3, 3.9, 49.7], 30, [260.2, 2.4, 50.6], [246.6, 2.1, 56], [254.2, 48.8], [255, 48], [252.2, 48], [251.4, 48.8], [253.8, 45.6], [255, 45.6]),
  marsh: shot('marsh', 'town', [[256, 4.2, 214], [236, 5, 240], 54], [[256.4, 4.3, 213.4], [242, 5.4, 236], 76], [240.6, 4.3, 230.4], 40, [241.2, 3.4, 232], [262, 2.3, 208], [249.6, 221], [250.4, 222], [248.4, 222.8], [247.6, 223.8], [251.4, 219.6], [252.2, 220.6]),
} satisfies Record<string, Shot>;
export type ShotId = keyof typeof SHOTS;

const AT: Partial<Record<SpotId, ShotId>> = { gate: 'gate', court: 'gate', kitchen: 'gate', scrap: 'gate', crossing: 'gate', yardPierRoot: 'gate', floor: 'floor', bayFour: 'floor', office: 'floor', catwalk: 'floor', hangarDoor: 'floor', slip: 'floor', yardPierHead: 'pier', wheelhouse: 'pier', ferry: 'pier', launch: 'pier', station: 'stop', shelter: 'stop', bus: 'stop', square: 'stop', landing: 'stop', lanterns: 'stop', fishTables: 'bait', bait: 'bait', stair: 'bait', wrenRoom: 'bait', hall: 'green', stage: 'green', frontNorth: 'north', grocer: 'north', school: 'north', frontSouth: 'south', repair: 'south', club: 'south', riseFoot: 'rise', riseMid: 'rise', riseTop: 'rise', gusPorch: 'rise', dellPorch: 'rise', pump: 'rise', lampTower: 'rise', marshRow: 'marsh', workshopRow: 'lane' };
/** Go back to where the question was asked. The register records a person's home. */
const DECIDED: Record<string, ShotId> = { 'nell/bell': 'pier', 'kit/token': 'pier', 'ruth/gate': 'stop', 'gus1/ride': 'floor', 'gus1/hands': 'floor', 'gus2/ride': 'gate', 'gus2/bay': 'floor', 'dell2/deal': 'gate', 'pim1/plan': 'stop', 'pim2/close': 'green' };
export const shotFor = (key: string): Shot => SHOTS[DECIDED[key] ?? 'stop'];
/** Where something happened. */
export const shotAt = (spot: SpotId | undefined): Shot | null => spot ? SHOTS[AT[spot] ?? 'stop'] : null;
/** From where a place is looked at, for whatever there is a picture of. */
export const PICTURED: Record<string, ShotId> = { works: 'gate', kitchen: 'gate', playSquare: 'green', green: 'green', square: 'stop', bait: 'bait', 'home:2': 'bait', 'home:12': 'green', hats: 'north', grocer: 'north', school: 'north', 'home:3': 'north', bread: 'south', repair: 'south', club: 'south', lane: 'south', 'home:8': 'south', lamp: 'rise', pump: 'rise', 'home:25': 'rise', 'home:27': 'rise', 'home:14': 'oak' };
export const shotOf = (place: string, spot: SpotId | undefined): Shot => PICTURED[place] ? SHOTS[PICTURED[place]] : shotAt(spot) ?? SHOTS.stop;
/** Where the end of a thread hangs on a place. */
export const knotOf = (place: string, spot?: SpotId): V3 => shotOf(place, spot).knot;
/** What there could be a loose end on, from wherever a scene is set. */
const YARD = ['works', 'kitchen'], SQUARE = ['playSquare', 'square', 'bait', 'home:2', 'home:12'], ROAD = ['hats', 'grocer', 'home:3', 'bread', 'repair', 'club', 'lane', 'home:8'], HILL = ['lamp', 'pump', 'home:25', 'home:27', 'home:14'];
export const LOOSE: Record<string, readonly string[]> = { yard: YARD, yardPier: YARD, pier: YARD, landing: SQUARE, shelter: SQUARE, fair: SQUARE, front: [...ROAD, ...SQUARE], rise: HILL, gusHouse: HILL };
/** What there is to see from there. */
export const AREAS: Record<Shot['bank'], readonly Area[]> = { yard: ['yard', 'works'], town: ['landing', 'rise', 'shops', 'hall', 'wren', 'marsh'] };
/** What stands about there that is not a building. */
export const ABOUT: Record<Shot['bank'], readonly Area[]> = { yard: ['ferry'], town: ['bus'] };
/** What has to be standing for it, and the place a script would call it. */
export const STAGE: Record<Shot['bank'], string> = { yard: 'yard', town: 'front' };
