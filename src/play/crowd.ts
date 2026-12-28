// Everybody who lives here and is not in the story tonight. The town knows
// where they are and what they came for; this finds each of them somewhere to
// do it, well out of the way, and sees that nobody catches them arriving.
import { Frustum, Matrix4, Sphere, Vector3 } from 'three';
import type { SpotId } from '../core/places.ts';
import type { Beat, Stance, View } from '../core/scene.ts';
import type { Whereabouts } from '../core/town/types.ts';
import type { V3 } from '../render/kit.ts';
import { look as light } from '../render/look.ts';
import { bread } from '../render/people/bread.ts';
import type { Footfall } from '../render/soles.ts';
import type { Doing, Figure, Gait } from '../render/people/types.ts';
import type { Stage, Tier } from '../render/stage.ts';
import type { Actors, MakeFigure, Person, Sculptor } from './actors.ts';
import type { Eye } from './eye.ts';
import { inward, type Ground } from './ground.ts';
import type { Crowd as Census, Frame, Known } from './host.ts';
import { PLACES } from './layout.ts';
import type { Performer } from './performer.ts';
import type { Body, TownSet } from './set.ts';

// ---------------------------------------------------------------- places to be
/** How somebody carries themselves at a post. */
export type Manner = 'talk' | 'wait' | 'sit' | 'lean' | 'work' | 'seat' | 'eat' | 'play' | 'dance';
/** One place one person can be, away from every mark the scripts use there. */
export interface Post {
  id: string; x: number; y: number; z: number; /** Which way they face, in degrees. */ face: number; as: Manner; pose: Stance; h: number;
  /** Which spots of the town this counts as, the likeliest first. */ of: readonly SpotId[];
  /** The other half of a conversation. */ mate?: string;
  /** Read the exact place off this mark, on whatever deck it rides. */ mark?: string;
  /** What they look at or work on. */ to?: V3 | string; acts?: readonly Doing[];
  /** Under a roof. Nobody stands about in the rain. */ dry?: boolean;
  kids?: boolean; /** Never a small child. */ grown?: boolean;
  /** Only in these places, or never in those, because the scripts want the mark there. */ only?: readonly string[]; not?: readonly string[];
  /** Somewhere people move to when they are asked to. */ side?: 'piano' | 'door';
}
type More = Partial<Omit<Post, 'id' | 'x' | 'z' | 'face'>>;
const OPEN: readonly SpotId[] = ['square', 'landing', 'lanterns', 'shelter', 'riseFoot', 'fishTables'], WAITING: readonly SpotId[] = ['shelter', 'bus', 'landing', 'square'], FISH: readonly SpotId[] = ['fishTables', 'bait'], QUAY: readonly SpotId[] = ['landing', 'lanterns', 'square'], STREET: readonly SpotId[] = ['frontSouth', 'frontNorth', 'riseFoot', 'grocer', 'repair', 'club'], HALL: readonly SpotId[] = ['hall', 'stage'], FLOOR: readonly SpotId[] = ['floor', 'hangarDoor', 'bayFour'], YARD: readonly SpotId[] = ['court', 'gate', 'hangarDoor', 'crossing', 'scrap', 'slip'], KITCHEN: readonly SpotId[] = ['kitchen'], RISE: readonly SpotId[] = ['riseMid', 'riseFoot', 'riseTop', 'pump', 'gusPorch'], ABOARD: readonly SpotId[] = ['ferry'];
const WATER: V3 = [120, 2.4, -2], CLOCK: V3 = [228.35, 5.2, 1.9], STAGE: V3 = [238.6, 4.5, 31];
const p = (id: string, x: number, z: number, face: number, of: readonly SpotId[], o: More = {}): Post => ({ id, x, z, face, of, y: 2.1, as: 'wait', pose: 'stand', h: 0, ...o });
/** Two people a step apart, not quite square on to each other. */
const two = (id: string, x: number, z: number, turn: number, of: readonly SpotId[], o: More = {}): Post[] => { const s = Math.sin(turn * RAD) * .57, c = Math.cos(turn * RAD) * .57, m: More = { as: 'talk', ...o }; return [p(id + '.a', x - s, z - c, turn + 9, of, { ...m, mate: id + '.b' }), p(id + '.b', x + s, z + c, turn + 172, of, { ...m, mate: id + '.a' })]; };
const RAD = Math.PI / 180;

const TOWN: readonly Post[] = [
  // The square, and the edge of the river.
  ...two('sq.rose', 221.3, -5.2, 62, OPEN, { not: ['fair'] }), ...two('sq.oak', 225, -7.4, 128, OPEN, { not: ['fair'] }), ...two('sq.clock', 223.1, 3.3, 22, OPEN), ...two('sq.open', 228.3, -4.6, 31, OPEN, { not: ['fair'] }), ...two('sq.low', 219.5, 3.9, 118, OPEN), ...two('sq.road', 234, -1.7, 82, OPEN), ...two('sq.north', 235.2, -10.4, 12, OPEN), ...two('sq.south', 236.9, 5.3, 152, OPEN),
  ...two('sq.quay', 220.7, 10.4, 98, OPEN), ...two('sq.lamp', 226.1, 14.2, 41, OPEN), ...two('sq.saloon', 235.6, 15.4, 165, OPEN), ...two('sq.steps', 227.3, 21.6, 101, OPEN), ...two('sq.far', 241.8, -6.2, 96, OPEN), ...two('sq.palms', 219.4, 19.3, 73, OPEN), ...two('sq.bank', 240.7, 11.3, 58, OPEN),
  p('quay.a', 215.2, 4.7, -88, QUAY, { to: WATER, not: ['fair'] }), p('quay.b', 215.1, 11.2, -94, QUAY, { to: WATER }), p('quay.c', 215.3, -21.4, -86, QUAY, { to: WATER }), p('quay.d', 215.2, 17.9, -90, QUAY, { to: WATER }), p('sq.time', 230.3, -1.2, -32, WAITING, { to: CLOCK }), p('sq.watch', 226, 11, -141, OPEN, { to: CLOCK }),
  p('sq.wall', 229.2, -10.6, -76, OPEN, { as: 'sit', pose: 'sit', h: .45, mark: 'square.c3', not: ['fair'] }), p('sq.kerb', 217.8, 16.9, -90, OPEN, { as: 'sit', pose: 'sit', h: .45, mark: 'square.c1' }), p('sq.seat', 238.2, 14.9, 180, OPEN, { as: 'sit', pose: 'sit', h: .45, mark: 'square.saloon' }),
  // On their haunches over the compass, with marbles, because it has edges.
  p('rose.a', 222.7, -.5, 28, OPEN, { as: 'play', pose: 'kneel', kids: true, mate: 'rose.b', not: ['fair'] }), p('rose.b', 223.2, .5, 208, OPEN, { as: 'play', pose: 'kneel', kids: true, mate: 'rose.a', not: ['fair'] }),
  // Waiting for something.
  p('sh.sit0', 230.4, 3.7, 11, WAITING, { y: 2.2, as: 'sit', pose: 'sit', h: .45, mark: 'shelter.sit0', dry: true, not: ['shelter'] }), p('sh.sit1', 231.4, 3.7, -3, WAITING, { y: 2.2, as: 'sit', pose: 'sit', h: .45, mark: 'shelter.sit1', dry: true, not: ['shelter', 'landing'] }), p('sh.sit2', 232.3, 3.7, -14, WAITING, { y: 2.2, as: 'sit', pose: 'sit', h: .45, mark: 'shelter.sit2', dry: true }),
  p('sh.stand', 232.8, 5, -14, WAITING, { y: 2.2, dry: true, not: ['shelter', 'landing'], to: [226, 3.4, 10] }), p('sh.side', 234.7, 4.4, 24, WAITING, { to: CLOCK }), p('bus.a', 234, 7.4, -84, WAITING, { to: CLOCK }), p('bus.b', 234.9, 7.2, -97, WAITING), p('bus.c', 235.9, 7.4, -80, WAITING, { to: WATER }),
  // The fish tables and the shop behind them.
  p('fish.0', 220.2, -13.3, 90, FISH, { as: 'work', mark: 'fish.0', to: [220.75, 3.02, -13.2], acts: ['type', 'stir'], dry: true, grown: true }), p('fish.3', 220.2, -11.8, 79, FISH, { as: 'work', mark: 'fish.3', to: [220.75, 3.02, -11.7], acts: ['stir', 'type', 'lift'], dry: true, grown: true }), p('fish.1', 221.8, -12.8, -81, FISH, { as: 'work', mark: 'fish.1', to: [221.25, 3.02, -12.7], acts: ['type', 'stir'], dry: true, grown: true }), p('fish.2', 221.9, -14.4, -101, FISH, { as: 'work', mark: 'fish.2', to: [221.35, 3.02, -14.4], acts: ['stir', 'type'], dry: true, grown: true }),
  p('bait.a', 228.9, -16.1, 180, FISH, { mark: 'bait.counter', to: [228.8, 3.6, -17.9], dry: true }), ...two('bait.q', 230.6, -14.3, 118, FISH),
  // The hall, from outside.
  p('hall.pew', 230.6, 24.6, 180, HALL, { as: 'sit', pose: 'sit', h: .44, mark: 'hall.pew' }), p('hall.sill', 230, 24, 0, HALL, { as: 'lean', pose: 'lean', mark: 'hall.window', to: [229.9, 3.7, 27] }), ...two('hall.path', 220.5, 23.4, 66, HALL),
  // Along the town pier.
  ...two('pier.mid', 203.4, 1.3, 84, QUAY, { y: 1.9 }), p('pier.rail', 207.2, -2.1, 180, QUAY, { y: 1.9, as: 'lean', pose: 'lean', mark: 'landing.pierRail', to: [207, 1, -40] }), p('pier.end', 192.6, -1.6, -96, QUAY, { y: 1.9, to: WATER }),
  // Front Street, going about its business.
  p('fr.5', 246, -15.2, 90, STREET, { mark: 'front.c5' }), p('fr.9', 246.1, 5.2, -90, STREET, { mark: 'front.c9', not: ['front'] }), p('fr.10', 250.6, 16.4, 17, STREET, { mark: 'front.c10' }), p('fr.8', 252.4, 9.6, -90, STREET, { mark: 'front.c8' }), p('fr.4', 249, -24.5, 0, STREET, { mark: 'front.c4' }), p('fr.11', 246, 30.6, 79, STREET, { mark: 'front.c11' }), p('fr.12', 252.3, 26.8, -90, STREET, { mark: 'front.c12' }), p('fr.1', 252.2, -52, -90, STREET, { mark: 'front.c1' }), p('fr.2', 246, -40.5, 90, STREET, { mark: 'front.c2' }),
  ...two('fr.talk', 246.7, -21.3, 8, STREET), ...two('fr.shop', 252, -41.9, 170, STREET), ...two('fr.low', 247, 12.2, 175, STREET),
  // Round the birds.
  ...[[220.4, -7.7, -92], [220.4, -6.8, -92], [220.4, -5.5, -92], [220.4, -4.5, -92]].map(([x, z, f], i) => p('fair.k' + i, x, z, f, OPEN, { as: 'seat', pose: 'kneel', kids: true, mark: 'fair.child' + i, only: ['fair'], to: 'fair.stand' })),
  ...[4, 5, 6, 7, 8, 9, 10, 11].map((n): Post => { const [x, z, f] = ([[225.2, -.9, -146], [226.3, -.6, -136], [221.2, -1.6, 136], [220.3, -.6, 137], [221.3, -8.3, 23], [222.6, -.9, 167], [225.9, -7.5, -35], [223.9, .3, -171]])[n - 4]; return p('fair.c' + n, x, z, f, OPEN, { as: 'seat', mark: 'fair.crowd' + n, only: ['fair'], to: 'fair.stand', acts: ['clap', 'fold', 'point', 'laugh', 'hips'] }); }),
];

/** Twenty-eight folding chairs, less the one with a cardigan on it and the one with a cap. */
const CHAIRS: readonly Post[] = Array.from({ length: 28 }, (_, n) => n).filter(n => n !== 8 && n !== 9).map(n => p('hall.c' + n, [231.35, 230.25, 229.15, 228.15][Math.floor(n / 7)], [27.05, 27.8, 28.5, 29.2, 31.55, 32.3, 33][n % 7], 90, HALL, { y: 2.4, as: 'seat', pose: 'sit', h: .45, mark: 'hall.c' + n, dry: true }));
const chairs = (...n: number[]): readonly Post[] => CHAIRS.filter(c => n.includes(Number(c.id.slice(6)))), INSIDE = { y: 2.4, dry: true } as const;
const MEETING: readonly Post[] = [
  ...CHAIRS, ...[[226.1, 27.6, 84], [225.8, 28.9, 88], [226.2, 31.9, 94], [225.9, 33.1, 97], [226.4, 34.2, 104], [224.9, 32.5, 93], [224.8, 29.7, 90]].map(([x, z, f], i) => p('hall.b' + i, x, z, f, HALL, { ...INSIDE, as: 'seat', to: STAGE, acts: ['fold', 'hips', 'listen'] })),
  ...[[231.2, 34.6, 76], [232.1, 35.4, 60], [230.2, 35.3, 82], [231.3, 36, 70], [229.4, 36, 88], [232.9, 36.1, 40], [229, 34.9, 80], [228.2, 35.8, 84], [230.4, 34.2, 80]].map(([x, z, f], i) => p('hall.p' + i, x, z, f, HALL, { ...INSIDE, as: 'seat', side: 'piano', to: 'me' })),
  ...[[225.1, 27.2, 78], [225.7, 26.2, 70], [224.1, 28.3, 88], [226.1, 27.9, 80], [223.2, 27.2, 74], [224.9, 29, 86], [226.7, 26.7, 72], [223.3, 29.4, 90], [226.9, 25.8, 64]].map(([x, z, f], i) => p('hall.d' + i, x, z, f, HALL, { ...INSIDE, as: 'seat', side: 'door', to: 'me' })),
];
/** A night with a band: some of them on the floor, and some of them holding the wall up. */
const GIG: readonly Post[] = [
  ...[[234.6, 27.4], [236.2, 30], [233.6, 32.8], [235.9, 32.6]].flatMap(([x, z], i) => [0, 1].map(k => p(`gig.${i}${'ab'[k]}`, x + (k ? .42 : -.42), z, k ? -90 : 90, HALL, { ...INSIDE, as: 'dance', mate: `gig.${i}${'ba'[k]}`, grown: true }))),
  ...chairs(0, 2, 6, 7, 12, 14, 17, 19, 21, 24, 26).map(c => ({ ...c, to: STAGE, acts: ['clap', 'talk', 'laugh', 'clap', 'listen'] as const })), ...two('gig.back', 226, 28.4, 32, HALL, INSIDE), ...two('gig.hatch', 227.4, 34.8, 118, HALL, INSIDE), p('gig.wall', 225.6, 31.8, 88, HALL, { ...INSIDE, as: 'seat', to: STAGE, acts: ['clap', 'fold'] }),
  p('gig.drum', 239.3, 29.8, -103, HALL, { y: 3.1, as: 'work', mark: 'hall.stage2', to: 'me', acts: ['clap', 'tap'], dry: true, grown: true }), p('gig.sing', 238.8, 32.5, -76, HALL, { y: 3.1, as: 'work', mark: 'hall.stage1', acts: ['clap', 'tap'], dry: true, grown: true }), p('gig.third', 240.5, 32.2, -84, HALL, { y: 3.1, as: 'work', mark: 'hall.stage3', acts: ['clap', 'tap'], dry: true }),
];
/** An ordinary afternoon: robots on the floor, tea at the hatch. */
const CLUB: readonly Post[] = [
  p('club.k0', 233.4, 27.1, 24, HALL, { ...INSIDE, as: 'play', pose: 'kneel', kids: true, mate: 'club.k1' }), p('club.k1', 234.2, 28.2, 212, HALL, { ...INSIDE, as: 'play', pose: 'kneel', kids: true, mate: 'club.k0' }), p('club.bench', 221.8, 30.4, -90, HALL, { ...INSIDE, as: 'work', mark: 'hall.bench', to: [221.3, 3.35, 30.4], acts: ['wrench', 'type'], grown: true }), p('club.hatch', 227.7, 35.6, 0, HALL, { ...INSIDE, mark: 'hall.hatch' }), p('club.side', 229.8, 34.8, 112, HALL, { ...INSIDE, mark: 'hall.side', to: 'hall.piano' }),
  ...two('club.back', 225.4, 28.6, 36, HALL, INSIDE), ...two('club.wall', 225.6, 33.6, 124, HALL, INSIDE), ...chairs(0, 1, 6, 10, 13, 14, 17, 20, 24, 26).map(c => ({ ...c, as: 'sit' as const })),
];

const CREW = { as: 'work', dry: true, grown: true } as const;
const WORKS: readonly Post[] = [
  p('b1.far', -310.6, -11.9, -90, FLOOR, { ...CREW, mark: 'bay1.work1', to: [-311.15, 3.1, -11.9], acts: ['sand', 'write'] }), p('b1.left', -304.8, -13.2, 90, FLOOR, { ...CREW, to: [-304.2, 3.25, -13.1], acts: ['sand', 'wrench'] }), p('b1.hoist', -301.5, -8.6, -90, FLOOR, { ...CREW, mark: 'bay1.work2', to: [-302.2, 3.4, -8.7], acts: ['wrench', 'tap'] }), p('b1.right', -300.3, -12, -90, FLOOR, { ...CREW, to: [-300.9, 3.3, -12.1], acts: ['wrench', 'sand'] }),
  p('b3.nose', -289.9, -22.6, 180, FLOOR, { ...CREW, mark: 'bay3.work0', y: 2.5, to: [-290, 3.9, -23.2], acts: ['wrench'] }), p('b3.tray', -291.4, -32.4, 180, FLOOR, { ...CREW, mark: 'bay3.work1', to: [-291.3, 3.15, -32.95], acts: ['sand', 'write'] }), p('b3.float', -287.9, -26.4, -90, FLOOR, { ...CREW, mark: 'bay3.work2', pose: 'kneel', to: [-288.5, 2.75, -26.4], acts: ['hammer', 'sand'] }), p('b3.left', -292.3, -27.4, 90, FLOOR, { ...CREW, to: [-291.7, 3.3, -27.4], acts: ['sand', 'write'] }),
  p('b2.right', -273.4, -28.4, -90, FLOOR, { ...CREW, to: [-274, 3.3, -28.4], acts: ['sand', 'wrench'] }), p('w.south', -281.6, 6.85, 0, FLOOR, { ...CREW, to: [-281.6, 3.08, 7.4], acts: ['sand', 'write', 'hammer'] }), p('w.broken', -277.3, 6.85, 0, FLOOR, { ...CREW, to: [-277.3, 3.08, 7.4], acts: ['wrench', 'write'] }), p('w.bench', -279.3, 4.6, 180, FLOOR, { ...CREW, to: [-279.3, 3.08, 4], acts: ['hammer', 'sand'] }), p('w.across', -277.4, 2.4, 0, FLOOR, { ...CREW, to: [-277.4, 3.08, 3], acts: ['sand', 'type'] }),
  p('w.head', -287.6, -2.8, 180, FLOOR, { ...CREW, to: [-287.8, 3.2, -3.6], acts: ['wrench', 'write'] }), p('w.stove', -287.9, 3.5, -129, FLOOR, { as: 'sit', pose: 'sit', h: .45, mark: 'floor.stove1', dry: true, grown: true }), p('w.wash', -292.9, 6.8, 0, FLOOR, { ...CREW, mark: 'floor.wash', to: [-292.9, 3.05, 7.3], acts: ['stir', 'type'] }), ...two('w.aisle', -283.6, -7.6, 58, FLOOR, { dry: true, grown: true }), ...two('w.door', -276.3, -19.6, 142, FLOOR, { dry: true, grown: true }),
  p('w.catwalk', -308.6, -16, 90, FLOOR, { as: 'lean', pose: 'stand', mark: 'catwalk.mid', y: 5.6, to: [-296, 3, -12], dry: true, grown: true }),
];
const YARDS: readonly Post[] = [
  ...two('yd.court', -262.4, -4.9, 34, YARD, { grown: true }), ...two('yd.gate', -258.8, 9.9, 78, YARD, { grown: true }), p('yd.wall', -270.6, -6.2, 69, YARD, { mark: 'yard.c3', grown: true }), p('yd.scrap', -274.4, 10.2, 180, YARD, { ...CREW, dry: false, mark: 'yard.scrap', to: [-274.4, 3, 9.6], acts: ['lift', 'wrench'] }), p('yd.slip', -258, -18, 90, YARD, { mark: 'slip.head', to: [-232, .5, -22], grown: true }), p('yd.north', -245.9, -14.9, 100, YARD, { mark: 'yard.c4', to: WATER, grown: true }),
  p('yd.b0', -271.4, -2.9, 90, YARD, { as: 'sit', pose: 'sit', h: .47, mark: 'works.bench0', mate: 'yd.b1', grown: true }), p('yd.b1', -271.4, -4.1, 90, YARD, { as: 'sit', pose: 'sit', h: .47, mark: 'works.bench1', mate: 'yd.b0', grown: true }), p('yd.k0', -276.5, 21.3, 90, KITCHEN, { y: 2.2, as: 'sit', pose: 'sit', h: .45, mark: 'kitchen.bench0', mate: 'yd.k1', grown: true }), p('yd.k1', -276.5, 19.8, 90, KITCHEN, { y: 2.2, as: 'sit', pose: 'sit', h: .45, mark: 'kitchen.bench1', mate: 'yd.k0', grown: true }),
];
const SEATS: readonly V3[] = [[-285.18, 19.675, 0], [-285.05, 20.96, 180], [-284.7, 22.4, 0], [-282.6, 22.4, 0], [-280.6, 22.4, 0], [-284.6, 23.7, 180], [-282.6, 23.7, 180], [-280.5, 23.7, 180]];
const EATING: readonly Post[] = [
  // Two people still eating at the end of the bench. Across the aisle
  // a game of double nines and an unfinished bridge occupy the tables.
  ...SEATS.map(([x, z, f], i) => p('kt.' + (i + 4), x, z, f, KITCHEN, {
    y: 2.2, as: i < 2 ? 'eat' : 'seat', pose: 'sit', h: .45, mark: 'kitchen.seat' + (i + 4),
    mate: 'kt.' + [5, 4, 9, 10, 11, 6, 7, 8][i], dry: true, grown: true,
    to: i < 2 ? undefined : i === 2 || i === 5 ? 'kitchen.dominoes' : 'kitchen.jigsaw',
    acts: i < 2 ? undefined : ['listen', 'idle', 'sigh', 'talk', 'idle', 'laugh'],
  })),
  p('kt.queue', -286.6, 18.5, -90, KITCHEN, { y: 2.2, mark: 'kitchen.counter', to: [-288.2, 3.6, 18.4], dry: true, grown: true }), p('kt.t0', -283, 16.1, 92, KITCHEN, { y: 2.2, mark: 'kitchen.tennis0', to: [-279.6, 3.5, 15.8], dry: true, grown: true }), p('kt.t1', -279.5, 15.8, -88, KITCHEN, { y: 2.2, mark: 'kitchen.tennis1', to: [-283, 3.5, 16.1], dry: true, grown: true }),
];
const HILL: readonly Post[] = [
  p('ri.0', 264.4, -6.7, -90, RISE, { y: 3.7, mark: 'rise.c0', to: WATER }), p('ri.1', 276, -4.6, -79, RISE, { y: 5.4, mark: 'rise.c1', to: WATER }), p('ri.3', 298, -6.8, 180, RISE, { y: 8.5, mark: 'rise.c3' }), p('ri.4', 312.6, -5, 90, RISE, { y: 10.7, mark: 'rise.c4' }), ...two('ri.pump', 271.4, 2.6, 88, RISE, { y: 4.6 }), p('ri.fr5', 246, -15.2, 90, STREET, { mark: 'front.c5' }), p('ri.fr8', 252.4, 9.6, -90, STREET, { mark: 'front.c8' }),
];
/** Fourteen people, looking at you. */
const DECK: readonly Post[] = [0, 1, 2, 3, 4, 5].map(i => p('fe.s' + i, 0, 0, 0, ABOARD, { as: 'sit', pose: 'sit', h: .44, mark: 'ferry.seat' + i, dry: true }));
const RAIL: readonly Post[] = [...[1, 2, 3].map(i => p('fe.r' + i, 0, 0, 0, ABOARD, { as: 'lean', pose: 'lean', mark: 'ferry.rail' + i, dry: true })), ...DECK, p('fe.in', 0, 0, 0, ABOARD, { mark: 'ferry.steps', dry: true })];

export const POSTS: Readonly<Record<string, readonly Post[]>> = { town: TOWN, meeting: MEETING, gig: GIG, club: CLUB, works: WORKS, yard: YARDS, kitchen: EATING, rise: HILL, ferry: DECK, passing: RAIL };
/** Where people come from and go to: round a corner, or a long way off. */
export const GATES: Readonly<Record<string, readonly V3[]>> = {
  town: [[250.6, 2.1, -34], [250.6, 2.1, 33], [219.6, 2.1, -33], [263.6, 3.6, -5.2], [191.4, 1.9, .9], [216.4, 2.1, 34]], yard: [[-249.6, 2.1, .2], [-270.4, 2.1, -20.5], [-275, 2.2, 18.2], [-252, 2.1, 22]], works: [[-266, 2.1, -22], [-298.6, 2.1, -22.4], [-275, 2.1, 6.4]], rise: [[255.4, 2.2, -4.4], [326, 12.6, -5]], hall: [[224.2, 2.1, 22.6]],
};
/** Corners to walk by way of, from wherever you are to wherever you are going. */
export const CORNERS: Readonly<Record<string, readonly V3[]>> = {
  town: [[212, 1.9, 1.1], [218.2, 2.1, 1.2], [218, 2.1, -9.4], [218, 2.1, -21.5], [224, 2.1, -2.4], [231.4, 2.1, -4.4], [233, 2.1, -12.4], [239.4, 2.1, -4.6], [240, 2.1, -15.6], [249.6, 2.1, -15], [249.8, 2.1, -1], [240.8, 2.1, 5.6], [240.2, 2.1, 13.4], [249.8, 2.1, 13.8], [249.8, 2.1, 24], [222.8, 2.1, 9.2], [218, 2.1, 13.6], [230.6, 2.1, 13.2], [224, 2.1, 20.4], [217.2, 2.1, 23.4], [236, 2.1, 21.8], [231.6, 2.2, 6.4], [227.8, 2.1, 5.8], [236.4, 2.1, 5.6]],
  yard: [[-254, 2.1, -2.6], [-262, 2.1, -8.6], [-267.6, 2.1, -13.4], [-262.6, 2.1, .8], [-265.8, 2.1, 7.6], [-262.8, 2.1, 10.8], [-268.6, 2.1, 17], [-270.4, 2.1, 20.6], [-274.6, 2.1, 20.6], [-253.6, 2.1, 9.4]], works: [[-272.6, 2.1, -18.8], [-274.4, 2.1, -8.4], [-284.6, 2.1, -14.8], [-284.4, 2.1, -7.6], [-284.6, 2.1, .4], [-275, 2.1, .4], [-296.6, 2.1, -7.4], [-295.4, 2.1, .4], [-296, 2.1, 5.2], [-286.6, 2.1, 5.8], [-294, 2.1, -19.8], [-293.9, 2.1, -30.8], [-306.6, 2.1, -6.4], [-306.4, 2.1, -13.4], [-299.4, 2.1, -14]],
  rise: [[250.2, 2.1, -4.4], [269.4, 4.4, -1.2], [264.4, 3.7, -4.6], [276, 5.4, -3.4], [288, 7.2, -4], [300, 8.8, -5], [312.6, 10.7, -4.4]], hall: [[224.3, 2.4, 27], [224.4, 2.4, 30.3], [226.5, 2.4, 30.35], [227.2, 2.4, 34.4], [228.68, 2.4, 30.35], [229.7, 2.4, 30.35], [230.79, 2.4, 30.35], [231.9, 2.4, 30.35], [230.2, 2.4, 34.3], [232.6, 2.4, 30.35], [232.7, 2.4, 34.4], [233.4, 2.4, 27.4], [227, 2.4, 26.4]],
};
/** Who can get where, on foot. A table of corners, filled in a little at a time, because looking for a way over a whole town takes longer than a frame. */
export class Walks {
  private g: Ground; private key = ''; at: V3[] = []; private n = 0; private row = 0; private col = 1; private link = new Float32Array(0); private dist = new Float32Array(0); private back = new Int16Array(0); private shut = new Uint8Array(0); private end: V3 = [0, 0, 0]; private step: V3 | null = null;
  constructor(g: Ground) { this.g = g; }
  get ready(): boolean { return this.n > 0 && this.row >= this.n; }
  /** Somewhere else, or the same place with the furniture moved. */
  lay(area: string, again = false) { if (area === this.key && !again) return; this.key = area; this.at = [...(GATES[area] ?? []), ...(CORNERS[area] ?? [])].map(([x, y, z]): V3 => [x, this.g.floor(x, z, y + .3, .7)?.y ?? y, z]); const n = this.n = this.at.length; this.row = 0; this.col = 1; this.link = new Float32Array(n * n).fill(Infinity); this.dist = new Float32Array(n); this.back = new Int16Array(n); this.shut = new Uint8Array(n); }
  /** A few more pairs of corners: can one be seen from the other? Not for longer than this many milliseconds. */
  work(most = 1.5) {
    const n = this.n, t0 = performance.now(); while (this.row < n && performance.now() - t0 < most) { if (this.col >= n) { this.row++; this.col = this.row + 1; continue; } const i = this.row, j = this.col++, a = this.at[i], b = this.at[j], l = span(a[0] - b[0], a[2] - b[2]); if (l > 36) continue; if (this.g.clearWay(a, b)) this.link[i * n + j] = this.link[j * n + i] = l; }
  }
  /** Work out how far everywhere is from here. From a chair, that starts with getting up. */
  from(p: V3, face?: number): boolean {
    const g = this.g, n = this.n, { dist, back, shut } = this; if (!this.ready) return false; this.end = p; this.step = null; let a = p; if (g.open(p[0], p[2], p[1] + .3) === null) { let hit: V3 | null = null; for (let k = 0; k < 24 && !hit; k++) { const t = (face ?? 0) + (k % 2 ? 1 : -1) * Math.ceil((k % 12) / 2) * Math.PI / 6, r = k < 12 ? .54 : .8, x = p[0] + Math.sin(t) * r, z = p[2] + Math.cos(t) * r, y = g.open(x, z, p[1] + .3); if (y !== null && Math.abs(y - p[1]) < .5) hit = [x, y, z]; } if (!hit) return false; this.step = a = hit; }
    let any = false; for (let i = 0; i < n; i++) { const b = this.at[i], l = span(a[0] - b[0], a[2] - b[2]); dist[i] = l < .05 || l < 26 && g.clearWay(a, b) ? l : Infinity; if (dist[i] < Infinity) any = true; back[i] = -1; shut[i] = 0; } if (!any) return false;
    for (;;) { let k = -1, d = Infinity; for (let i = 0; i < n; i++) if (!shut[i] && dist[i] < d) { d = dist[i]; k = i; } if (k < 0) break; shut[k] = 1; for (let i = 0; i < n; i++) { const l = d + this.link[k * n + i]; if (l < dist[i]) { dist[i] = l; back[i] = k; } } } return true;
  }
  /** How far it is from there to corner k, and the way. Gates come first in the list. */
  far(k: number): number { return this.dist[k]; }
  way(k: number): V3[] { const l: V3[] = [this.at[k]]; for (let i = this.back[k]; i >= 0; i = this.back[i]) l.push(this.at[i]); if (this.step) l.push(this.step); l.push(this.end); l.reverse(); return this.pull(l); }
  /** From where `from` was asked about to anywhere at all. */
  to(q: V3, face?: number): V3[] | null {
    const g = this.g; let b = q, last: V3 | null = null; if (g.open(q[0], q[2], q[1] + .3) === null) { for (let k = 0; k < 12 && !last; k++) { const t = (face ?? 0) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6, x = q[0] + Math.sin(t) * .54, z = q[2] + Math.cos(t) * .54, y = g.open(x, z, q[1] + .3); if (y !== null && Math.abs(y - q[1]) < .5) { b = [x, y, z]; last = q; } } if (!last) return null; }
    const a = this.step ?? this.end, done = (l: V3[]) => { if (last) l.push(last); return l; }; if (g.clearWay(a, b)) return done(this.step ? [this.end, a, b] : [a, b]); let best = -1, d = Infinity; for (let i = 0; i < this.n; i++) { if (this.dist[i] === Infinity) continue; const c = this.at[i], l = this.dist[i] + span(c[0] - b[0], c[2] - b[2]); if (l < d && g.clearWay(c, b)) { d = l; best = i; } } if (best < 0) return null;
    const l = this.way(best); l.push(b); return done(this.pull(l));
  }
  /** Nobody walks to the middle of a square to get to the other side of it. */
  private pull(l: V3[]): V3[] { for (let i = 0; i + 2 < l.length;) { if (span(l[i][0] - l[i + 2][0], l[i][2] - l[i + 2][2]) < 40 && this.g.clearWay(l[i], l[i + 2])) l.splice(i + 1, 1); else i++; } return l; }
}

// ---------------------------------------------------------------- who goes where
type Area = 'town' | 'hall' | 'works' | 'yard' | 'kitchen' | 'rise' | 'ferry';
export interface Plan {
  area: Area; posts: readonly Post[]; spots: readonly SpotId[]; most: number;
  /** The routine knows nothing of tonight. Ask this many of whoever is free. */ gather?: number; kids?: boolean;
  /** They have come to listen. */ hush?: boolean; /** They have nothing to do but look at you. */ stare?: boolean;
}
const AREA: Record<string, Area> = { landing: 'town', shelter: 'town', bus: 'town', fair: 'town', front: 'town', hall: 'hall', works: 'works', yard: 'yard', kitchen: 'kitchen', rise: 'rise', ferry: 'ferry' };
const ABOUT: readonly SpotId[] = ['square', 'landing', 'lanterns', 'shelter', 'riseFoot', 'fishTables', 'bait', 'bus', 'hall', 'frontNorth', 'frontSouth', 'grocer', 'repair', 'club'], HOMES: readonly SpotId[] = ['riseMid', 'riseTop', 'frontNorth', 'frontSouth', 'square', 'landing', 'shelter', 'hall'], HANDS: readonly SpotId[] = ['floor', 'bayFour', 'hangarDoor'];
/** Who a place wants. Null where there is nobody: because it is private, or because somebody says so out loud. */
export function planFor(place: string, v: View, t: number): Plan | null {
  const area = AREA[place], use = String(v.stage.sets.hall?.use ?? 'club'), minute = ((t % 1440) + 1440) % 1440; if (!area) return null;
  switch (area) {
    case 'town': return place === 'fair' ? { area, posts: TOWN, spots: ABOUT, most: 24, gather: 40, kids: true } : { area, posts: TOWN, spots: ABOUT, most: 20 };
    case 'hall':
      // Forty bulbs and nobody under them.
      if (use === 'dark' || use === 'empty') return null; if (use === 'gig') return { area, posts: GIG, spots: HOMES, most: 24, gather: 60 };
      if (use === 'meeting') return v.key.startsWith('pim2/linger') ? { area, posts: MEETING, spots: HOMES, most: 7, gather: 60 } : { area, posts: MEETING, spots: HOMES, most: 24, gather: 60, hush: true }; return { area, posts: CLUB, spots: HALL, most: 12 };
    // Eighteen years on there are nine of them, and by six there is one.
    case 'works': return v.scene === 'wren18' && minute > 1035 ? null : { area, posts: WORKS, spots: FLOOR, most: v.scene === 'wren18' ? 3 : 14 };
    case 'yard': return { area, posts: YARDS, spots: [...YARD, 'kitchen'], most: 8 };
    case 'kitchen': return { area, posts: EATING, spots: KITCHEN, most: 11 };
    case 'rise': return { area, posts: HILL, spots: [...RISE, 'frontNorth', 'frontSouth'], most: 5 };
    // Nell knows everybody aboard by name on the first evening. On the morning she drifts there are fourteen of them, looking.
    case 'ferry': return v.scene === 'nell' || v.scene === 'kit' ? null : v.scene === 'pim2' ? { area, posts: DECK, spots: [...HOMES, 'ferry'], most: 6, gather: 14, stare: true } : { area, posts: DECK, spots: ABOARD, most: 6 };
  }
}
/** Is somebody doing this where it can be seen? Shops and houses have walls. */
const seen = (x: Whereabouts, area: Area): boolean => x.doing === 'out' || x.doing === 'waiting' || x.doing === 'commuting' || x.doing === 'shopping' || (x.doing === 'working' ? area !== 'town' && area !== 'rise' && area !== 'ferry' || x.spot === 'fishTables' || x.spot === 'landing' : x.doing === 'school' && area === 'hall');
/** What people do with themselves while nothing happens. */
const IDLE: readonly Doing[] = ['idle', 'idle', 'fold', 'idle', 'hips', 'idle', 'watch', 'sigh', 'idle'], TALK: readonly Doing[] = ['talk', 'talk', 'talk', 'shrug', 'palm', 'talk', 'point'], HEAR: readonly Doing[] = ['listen', 'listen', 'nod', 'fold', 'idle', 'laugh', 'listen', 'hips'], SAT: readonly Doing[] = ['idle', 'idle', 'fold', 'idle', 'listen', 'sigh', 'idle'];
const ON: ReadonlySet<Doing> = new Set<Doing>(['fold', 'hips', 'listen', 'eat', 'clap']);

export const CAP: Record<Tier, { all: number; near: number }> = { high: { all: 24, near: 4 }, medium: { all: 12, near: 2 }, low: { all: 5, near: 1 } };
/** Closer than CLOSE, a face has to be a face. Further than FAR, nobody sees one come or go. ROOM is what a player is owed, and SHY what a scripted person is. */
export const CLOSE = 7, FAR = 12, ROOM = 2.5, SHY = .8;
const DARK = .85;

type Life = 'wanted' | 'made' | 'here' | 'coming' | 'crossing' | 'going' | 'fading';
interface Soul { pid: number; k: Known; spot: SpotId; doing: Whereabouts['doing']; kid: boolean; with: readonly number[] }
interface Town { place: string; t: number; plan: Plan | null; souls: Soul[]; hands: number }
interface Asked { place: string; t: number; plan: Plan | null; job: Promise<Town | null>; got: Town | null }
interface Pick { soul: Soul; post: Post; near: boolean }
/** Something to stay out of the way of: a point to be seen, or a line somebody walks. */
interface Sight { at: Vector3; who: number; name: string; till: Vector3 | null }
interface Lane { ax: number; az: number; bx: number; bz: number; y: number; room: number }

export interface Extra {
  pid: number; soul: Soul; post: Post | null; near: boolean; life: Life; fig: Figure | null; body: Body; mate: Extra | null; kid: boolean; tall: number;
  /** Where their feet are, in the world. */ at: Vector3; /** The floor there, for whoever carries it. */ base: number; ghost: number; ghostTo: number;
  /** When to think of something else. */ next: number; /** How long they have been in the way. */ odd: number; late: number; n: number; seed: number; waited: number; turn: number;
  way: V3[] | null; /** Stopped for somebody who is talking. */ held: boolean; /** Making room, and not stopping for anybody. */ must: boolean; /** On their feet, or about to be again. */ roam: boolean; /** Finished here. Goes as soon as nobody is looking. */ over: boolean; asked: boolean;
}
export interface CrowdCrew {
  stage: Stage; set: TownSet; eye: Eye; actors: Actors; performer: Performer; make: MakeFigure; sculpt: Sculptor | null;
  /** Ask the town who is about. It looks at a copy. */ ask: (spots: SpotId[], t: number, most: number) => Promise<Census>;
  /** What one of them looks like. */ who: (pid: number, k: Known) => Person;
  frame: () => Frame | null; still: () => boolean;
}

export class Crowd {
  private c: CrowdCrew; readonly here: Extra[] = [];
  /** For whoever wants to know what this costs: how many are close enough for a face, about how many triangles, milliseconds a frame, and the worst frame so far. */
  near = 0; triangles = 0; ms = 0; worst = 0;
  /** Shaped, and waiting in the wings. */
  private bodies = new Map<number, { fig: Figure; near: boolean }>(); private ahead: { soul: Soul; near: boolean }[] = []; /** On the table now. */ private shaping = new Set<number>();
  private asks: Asked[] = []; private now: Town | null = null; private era = 0;
  private seen: Frame | null = null; private place = ''; private scene = ''; private you = 0; private was = 0; private tier: Tier | null = null;
  private clock = 0; private round = 0; private glance = 0; private due = Infinity; private pass = 9;
  private sight = new Frustum(); private eyes = new Matrix4(); private ball = new Sphere(new Vector3(), 1.05); private v = new Vector3(); private w = new Vector3(); private from = new Vector3(); private fore = new Vector3(0, 0, 1); private stay = new Vector3(0, -999, 0);
  private mine: Vector3[] = [new Vector3()]; private theirs: Vector3[] = []; private sights: Sight[] = []; private lanes: Lane[] = []; private named = new Set<number>(); private walks: Walks; private fresh = true; private tried = false; private came = 0; private short = false; private wet = false; private weather = '';
  constructor(c: CrowdCrew) { this.c = c; this.walks = new Walks(c.set.ground); }

  // ---- being told things
  /** A question is up. Whatever it is about has to be in plain sight, and time may have gone by. */
  settle(v: View) { this.heed(v); if (this.now && v.stage.place === this.c.performer.place) this.find(v, v.stage.place, v.t); this.due = Math.min(this.due, this.clock); this.glance = 0; }
  /** A story picked up again starts in the middle, behind the curtain. Give them a moment to find their places before it goes up. */
  ready(most = 1.8): Promise<void> { return new Promise(done => { this.wait = { till: this.clock + most, done }; setTimeout(done, most * 1500); }); }
  private wait: { till: number; done: () => void } | null = null; private bare = true;
  private get placed(): boolean { const n = this.now; if (this.place !== this.c.performer.place || !this.place) return false; if (this.bare) return true; if (!n?.plan || n.place !== this.place || this.due !== Infinity) return false; for (const e of this.here) if (!e.over && e.life === 'wanted') return false; return true; }
  /** Everybody goes home. The curtain is down, or somebody has gone to another history. */
  /** All of them going, or most of the way there: 0 as they were, 1 gone. */
  haunt(k: number): void { for (const e of this.here) if (e.fig && e.ghost < k) e.fig.ghost?.(k); }
  clear() {
    this.era++; for (let i = this.here.length - 1; i >= 0; i--) this.drop(this.here[i], true); for (const b of this.bodies.values()) b.fig.dispose(); this.bodies.clear(); this.shaping = new Set(); this.ahead.length = this.asks.length = 0; this.now = null; this.due = Infinity; this.place = ''; this.seen = null; this.worst = 0; this.c.set.company = null;
  }
  get count(): number { let n = 0; for (let i = 0; i < this.here.length; i++) if (this.shown(this.here[i])) n++; return n; }
  /** Contacts are capped. Give the speaking parts their places first,
   * then the people actually on stage. Leave undressed stand-ins out. */
  *footfalls(): Iterable<Footfall> {
    yield* this.c.actors.cast.values();
    for (const e of this.here) if (this.shown(e)) yield e;
    if (this.c.set.concert?.active) yield* this.c.set.concert.footfalls();
  }
  /** Faces close enough that a label should keep off them. */
  faces(add: (p: Vector3) => void) { for (let i = 0; i < this.here.length; i++) { const e = this.here[i]; if (e.fig && this.shown(e) && e.at.distanceTo(this.c.eye.at) < 7) add(e.fig.point('eyes', this.v)); } }

  // ---- every frame
  update(dt: number) {
    const t0 = performance.now(), c = this.c, f = c.frame(), perf = c.performer; this.clock += dt; this.round++;
    if (f !== this.seen) { this.seen = f; if (f) this.hear(f.view); }
    if (perf.place !== this.place || perf.scene !== this.scene || perf.you !== this.you || Math.abs(perf.t - this.was) > 8) { this.place = perf.place; this.scene = perf.scene; this.you = perf.you; if (f) this.enter(f.view); } this.was = perf.t;
    if (c.stage.tier !== this.tier) { const was = this.tier; this.tier = c.stage.tier; if (was) this.trim(); }
    if (perf.weather !== this.weather) { this.weather = perf.weather; this.due = Math.min(this.due, this.clock); }
    if (f && this.clock >= this.due) { this.due = Infinity; this.assign(f.view); }
    if (this.wait && (this.placed || this.clock > this.wait.till)) { const { done } = this.wait; this.wait = null; this.glance = 0; done(); }
    this.fetch(); if (this.clock >= this.glance) { this.glance = this.dark ? 0 : this.clock + .25; this.look(); } if (this.idle || !this.shaping.size) this.shape(); if (this.now?.plan) this.walks.work(this.dark ? 8 : 1.5);
    let near = 0, tri = 0; const eye = c.eye.at;
    for (let i = this.here.length - 1; i >= 0; i--) {
      const e = this.here[i], fig = e.fig; if (!fig || !this.shown(e)) continue; const d = e.at.distanceTo(eye); if (e.near) near++; tri += e.near ? 8200 : 1160;
      if (e.ghost !== e.ghostTo) { e.ghost = e.ghostTo > e.ghost ? Math.min(e.ghostTo, e.ghost + dt / 1.6) : Math.max(e.ghostTo, e.ghost - dt / 1.6); fig.ghost?.(e.ghost); if (e.ghost >= 1) { this.drop(e); continue; } }
      if (this.clock >= e.next) this.think(e);
      // Nobody can count the frames of somebody forty metres off.
      e.waited += dt; const every = d > 34 ? 3 : d > 16 ? 2 : 1; if ((this.round + e.n) % every) continue; fig.update(e.waited); e.waited = 0; if (e.roam) this.follow(e);
    }
    const ms = performance.now() - t0; this.near = near; this.triangles = tri; this.ms += (ms - this.ms) * .05; if (ms > this.worst) this.worst = ms;
  }
  private shown(e: Extra): e is Extra & { fig: Figure } { return e.fig !== null && e.life !== 'wanted' && e.life !== 'made'; }
  /** The curtain is down, or as good as. */
  private get dark(): boolean { return light.uFade.value > DARK || light.uTintWash.value.w > .97; }
  /** A story is being picked up again, and there is nothing to look at until it has been. */
  private get idle(): boolean { return this.wait !== null || this.dark && !this.c.performer.playing; }

  // ---- finding out who is about
  /** Something new has happened. If it ends somewhere else, find out who is there while everybody is still talking. */
  private hear(v: View) { this.heed(v); this.next(v, -1); }
  /** The next place this view goes to, after the cut it is on now. */
  private next(v: View, after: number) {
    const perf = this.c.performer; for (let i = after + 1; i < v.beats.length; i++) { const b = v.beats[i]; if (b.b !== 'cut' || b.place === perf.place && Math.abs(b.t - perf.t) <= 12) continue; void this.learn(v, b.place, b.t).then(n => { if (n?.plan && this.c.performer.place !== b.place) this.prepare(n, v, b); }); return; }
    if (!perf.place) void this.learn(v, v.stage.place, v.t).then(n => { if (n?.plan) this.prepare(n, v, null); });
  }
  private enter(v: View) {
    const perf = this.c.performer, plan = planFor(perf.place, v, perf.t); this.bare = !plan; this.fresh = true; this.glance = 0; this.pass = this.clock + 4 + this.roll(77, this.round) * 5; this.heed(v); if (!plan || plan.area !== this.now?.plan?.area) for (const e of this.here) e.over = true;
    if (!plan) { this.now = null; this.c.set.company = null; } this.find(v, perf.place, perf.t); let at = -1; for (let i = 0; i < v.beats.length; i++) { const b = v.beats[i]; if (b.b === 'cut' && b.place === perf.place && Math.abs(b.t - perf.t) < 13) { at = i; break; } } if (at >= 0) this.next(v, at);
  }
  private find(v: View, place: string, t: number) { const take = (n: Town | null) => { if (!n || this.c.performer.place !== place) return; this.now = n; this.c.set.busy = Math.min(1, n.hands / 60); this.due = Math.min(this.due, this.clock); }, a = this.known(place, planFor(place, v, t), t); if (a?.got) take(a.got); else void this.learn(v, place, t).then(take); }
  private known(place: string, plan: Plan | null, t: number): Asked | undefined { return this.asks.find(a => a.place === place && Math.abs(a.t - t) < 1 && a.plan?.posts === plan?.posts && a.plan?.most === plan?.most); }
  /** Ask who is about. The town answers in its own time, and nobody waits for it. */
  private learn(v: View, place: string, t: number): Promise<Town | null> {
    const plan = planFor(place, v, t), old = this.known(place, plan, t); if (old) return old.job; const era = this.era, spots = new Set<SpotId>(plan?.spots ?? []); if (plan?.area === 'town') spots.add('ferry'); for (const s of HANDS) spots.add(s);
    const a: Asked = { place, t, plan, got: null, job: this.c.ask([...spots], t, 60).then(r => { if (era !== this.era) return null; let hands = 0; for (const s of HANDS) for (const x of r.at[s] ?? []) if (x.doing === 'working') hands++; return a.got = { place, t, plan, hands, souls: plan ? this.pick(plan, r) : [] }; }, () => null) }; this.asks.unshift(a); if (this.asks.length > 5) this.asks.pop(); return a.job;
  }
  private pick(plan: Plan, r: Census): Soul[] {
    const all: Soul[] = [], home: Soul[] = [], got = new Set<number>(), add = (l: Soul[], x: Whereabouts) => { got.add(x.pid); const k = r.people[x.pid]; l.push({ pid: x.pid, k, spot: x.spot, doing: x.doing, kid: k.age < 13, with: x.with }); };
    for (const s of plan.spots) for (const x of r.at[s] ?? []) { const age = r.people[x.pid]?.age ?? 0; if (x.pid < 64 || got.has(x.pid) || age < 4) continue; if (seen(x, plan.area)) add(all, x); else if (plan.gather && (x.doing === 'home' || x.doing === 'visiting') && (plan.kids || age > 12)) add(home, x); }
    if (plan.area === 'town') for (const x of r.at.ferry ?? []) if (x.pid >= 64 && !got.has(x.pid) && (x.doing === 'commuting' || x.doing === 'out') && (r.people[x.pid]?.age ?? 0) > 12) add(all, x);
    if (plan.gather && all.length < plan.gather) { home.sort((a, b) => this.roll(a.pid, 3) - this.roll(b.pid, 3)); for (const s of home) { if (all.length >= plan.gather) break; all.push(s); } } return all;
  }
  /** Shape a few of them before the curtain comes down, so that they are there when it goes up. */
  private prepare(n: Town, v: View, x: Extract<Beat, { b: 'cut' }> | null) {
    const was = this.from.clone(), way = this.fore.clone(), wet = this.wet; this.wet = this.rains(v, n.place, n.t); this.stand(v, x?.mark ?? v.stage.you.mark, x?.look ?? v.stage.you.look); this.ahead = this.choose(n, new Set(), new Set(this.here.map(e => e.pid)), Math.min(n.plan!.most, CAP[this.c.stage.tier].all), false).map(q => ({ soul: q.soul, near: q.near })); this.from.copy(was); this.fore.copy(way); this.wet = wet;
  }

  // ---- keeping out of the way
  /** Learn what the script is using, and what it is about to use. Whatever is at the bottom of the river is not our business, and may not be there yet. And a crowd cannot be in the way of itself. */
  private heed(v: View) {
    const set = this.c.set, cast = v.stage.cast, spots = new Map<number, string>(), you = v.who, here = (m: string | undefined | null): Vector3 | null => m && !/^(p:|under\.)/.test(m) && set.has(m) ? set.where(m).at : null; this.named.clear(); this.named.add(you);
    for (const k of Object.keys(this.seen?.people ?? {})) this.named.add(Number(k)); this.mine.length = 1; this.theirs.length = this.sights.length = this.lanes.length = 0;
    const see = (name: string, till: Vector3 | null = null) => { if (name.startsWith('under.') || name.endsWith('.crowd')) return; const old = this.sights.find(s => s.name === name); if (old) { old.till ??= till; return; } const q = /^p:(\d+)$/.exec(name); this.sights.push({ at: new Vector3(0, -999, 0), who: q ? Number(q[1]) : 0, name, till }); };
    const to = (who: number, m: string | undefined | null, go: boolean) => { const at = here(m); if (!at) return; const from = here(spots.get(who)); spots.set(who, m!); (who === you ? this.mine : this.theirs).push(at); if (from && (go || who === you) && span(from.x - at.x, from.z - at.z) < 40 && Math.abs(from.y - at.y) < 2) this.lanes.push({ ax: from.x, az: from.z, bx: at.x, bz: at.z, y: at.y, room: who === you ? 1 : .7 }); };
    for (const k of Object.keys(cast)) { this.named.add(Number(k)); } for (const b of v.beats) if (b.b === 'cut') { spots.clear(); to(you, b.mark, false); if (b.look) see(b.look); } else if (b.b === 'me') { to(you, b.mark, true); if (b.look) see(b.look); } else if (b.b === 'be') to(b.who, b.mark, false); else if (b.b === 'go') to(b.who, b.to, true); else if (b.b === 'see' && b.at) see(b.at);
    to(you, v.stage.you.mark, false); const last = here(v.stage.you.mark); if (last) this.stay.set(last.x, last.y + 1.55, last.z); else this.stay.y = -999; for (const k of Object.keys(cast)) { const at = here(cast[k].mark); if (at) this.theirs.push(at); see('p:' + k, at ? at.clone().setY(at.y + 1.45) : null); }
    for (const a of v.acts) { const on = a.on; if (!on || a.meta || on === 'me' || on.startsWith('me.') || on.endsWith('.crowd')) continue; see(on); const at = here(on); if (!at) continue; if (a.walk) { this.mine.push(at); const s = here(v.stage.you.mark); if (s) this.lanes.push({ ax: s.x, az: s.z, bx: at.x, bz: at.z, y: at.y, room: .9 }); } else this.theirs.push(at); } this.aim();
  }
  /** Where all of that is right now. People move about. */
  private aim() {
    const c = this.c; this.from.copy(c.eye.at); this.fore.copy(c.eye.ahead); this.mine[0].copy(c.eye.at);
    for (let i = 0; i < this.sights.length; i++) { const s = this.sights[i]; if (s.who) { const a = c.actors.cast.get(s.who); if (s.till && (!a || this.dark)) s.at.copy(s.till); else if (a) a.fig.point('eyes', s.at); else s.at.y = -999; } else if (c.set.has(s.name)) c.performer.point(s.name, s.at); else s.at.y = -999; }
  }
  /** Would somebody this tall, here, be in the way of anything? Sitting next to somebody is not standing in front of them. Whoever is here already gets some slack: nobody stands up in the middle of a speech over a hair on their head. */
  private wrong(x: number, y: number, z: number, tall: number, sat: boolean, slack = 0): boolean {
    for (let i = 0; i < this.mine.length; i++) { const m = this.mine[i]; if (span(m.x - x, m.z - z) < (sat ? 1 : ROOM + slack) && Math.abs(m.y - y) < 3) return true; }
    for (let i = 0; i < this.theirs.length; i++) { const m = this.theirs[i]; if (span(m.x - x, m.z - z) < (sat ? .5 : SHY) && Math.abs(m.y - y) < 2.2) return true; }
    for (let i = 0; i < this.lanes.length; i++) { const l = this.lanes[i]; if (Math.abs(l.y - y) < 1.5 && near(l.ax, l.az, l.bx, l.bz, x, z) < (sat ? .4 : l.room)) return true; }
    for (let i = 0; i < this.sights.length; i++) if (this.hides(this.sights[i].at, x, y, z, tall + (sat ? slack / 2 : 0))) return true; return false;
  }
  /** Is this body between the eyes and that? */
  private hides(at: Vector3, x: number, y: number, z: number, tall: number): boolean {
    if (at.y < -900) return false; const e = this.from, dx = at.x - e.x, dz = at.z - e.z, l2 = dx * dx + dz * dz; if (l2 < .25) return false; const u = ((x - e.x) * dx + (z - e.z) * dz) / l2; if (u < .01 || u > 1 - .3 / Math.sqrt(l2)) return false;
    if (span(e.x + dx * u - x, e.z + dz * u - z) > .5) return false; const h = e.y + (at.y - e.y) * u; return h < y + tall + .05 && h > y - .2;
  }
  private inView(x: number, y: number, z: number): boolean { this.ball.center.set(x, y + .9, z); return this.sight.intersectsSphere(this.ball); }
  /** Can anybody see this person come or go? */
  private unseen(e: Extra): boolean { return this.dark || !this.inView(e.at.x, e.at.y, e.at.z); }

  // ---- finding them something to do
  /** Give everybody who is really here somewhere to be. Those who are here already stay where they are. */
  private assign(v: View) {
    const n = this.now, perf = this.c.performer, set = this.c.set, home = PLACES[perf.place]?.area; if (!n?.plan || n.place !== perf.place) return; if (set.now.place !== perf.place || home && !set.ready(home)) { this.due = this.clock + .1; return; }
    this.heed(v); if (this.dark) { const x = !perf.playing ? undefined : v.beats.filter((b): b is Extract<Beat, { b: 'cut' }> => b.b === 'cut' && b.place === perf.place && b.t <= perf.t + 1).pop(); this.stand(v, x?.mark ?? v.stage.you.mark, x ? x.look : v.stage.you.look); }
    const about = new Map<number, SpotId>(), taken = new Set<string>(), out = new Set<number>(this.named), rain = this.wet = this.rains(v, perf.place, perf.t); for (const s of n.souls) about.set(s.pid, s.spot); let count = 0;
    for (const e of this.here) { out.add(e.pid); if (e.post && (!e.over || !this.unseen(e))) taken.add(e.post.id); if (e.over) continue; if (this.named.has(e.pid) || e.life !== 'crossing' && about.get(e.pid) === undefined || e.post?.of === ABOARD && about.get(e.pid) !== 'ferry' && !n.plan.gather || e.post && this.dark && !this.fits(e.post, rain, true) || e.post && rain && !e.post.dry) { e.over = true; if (this.unseen(e) && e.post) taken.delete(e.post.id); continue; } count++; }
    // Whoever is still on their way out is still there to be counted, unless nobody would see them go.
    this.short = false; for (let i = this.here.length - 1; i >= 0; i--) { const e = this.here[i]; if (e.over && this.unseen(e)) this.drop(e); } const all = CAP[this.c.stage.tier].all, room = Math.min(n.plan.most, all) - count, left = all - this.here.length; this.short = left < room;
    for (const q of this.choose(n, taken, out, Math.min(room, left), true)) this.hire(q); this.pair(); this.tell(n); this.walks.lay(n.plan.area, this.fresh); this.fresh = false;
  }
  /** Is it going to be raining by then? A script says so just after it says where. */
  private rains(v: View, place: string, t: number): boolean { let w: string = this.c.performer.weather, got = '', on = false; for (const b of v.beats) if (b.b === 'cut') { if (on) break; on = b.place === place && Math.abs(b.t - t) < 13; } else if (b.b === 'sky') got = b.weather; if (on && got) w = got; return w === 'rain' || w === 'storm'; }
  /** The eyes are not there yet: judge it from where they are going to be. */
  private stand(v: View, mark: string, look?: string) {
    const set = this.c.set; if (!set.has(mark)) return; const w = set.where(mark); this.from.set(w.at.x, w.at.y + (w.pose === 'sit' ? w.h + .74 : 1.55), w.at.z); this.mine[0].copy(this.from); const on = look && look.startsWith('p:') ? v.stage.cast[look.slice(2)]?.mark : look;
    if (on && set.has(on)) this.fore.copy(set.where(on).at).sub(this.from).setY(0).normalize(); else this.fore.set(Math.sin(w.face), 0, Math.cos(w.face));
  }
  /** Who goes where, best places first. `real` once the scenery is standing. */
  private choose(n: Town, taken: Set<string>, out: ReadonlySet<number>, room: number, real: boolean): Pick[] {
    const plan = n.plan!, rain = this.wet, got: Pick[] = [], left = n.souls.filter(s => !out.has(s.pid)), rank = new Map<Post, number>(), side = plan.hush ? this.c.set.side : '', free = (plan.area === 'town' && (n.place === 'bus' || n.place === 'landing') ? plan.posts.concat(RAIL) : plan.posts).filter(q => !taken.has(q.id) && (side ? q.side && (side === 'both' || q.side === side || Number(q.id.slice(6)) < 4) : !q.side) && this.fits(q, rain, real, n.place)); if (room <= 0) return got; this.lens();
    let waits = 0; for (const s of left) if (s.doing === 'waiting') waits++; for (const q of free) rank.set(q, this.worth(q, n.t) - (q.of === WAITING ? Math.min(1.2, waits * .3) : 0)); const wide = plan.area === 'town' || plan.area === 'yard' || plan.area === 'rise' || plan.area === 'works', crowd = (o: Post) => { if (!wide || o.of === ABOARD) return; for (const q of free) if (q.id !== o.mate) { const d = span(q.x - o.x, q.z - o.z); if (d < 10) rank.set(q, rank.get(q)! + (10 - d) * .035); } }; for (const e of this.here) if (real && e.post && !e.over) crowd(e.post); const cap = Math.min(CAP[this.c.stage.tier].near, Math.max(0, 24 - this.c.actors.cast.size)); let close = 0, small = 0; for (const e of this.here) if (!e.over) { if (e.near) close++; if (e.kid) small++; }
    const add = (q: Post, i: number) => { const soul = left[i], at = this.spot(q), d = span(at.x - this.from.x, at.z - this.from.z), n = d < CLOSE && close < cap; if (n) close++; if (soul.kid) small++; left.splice(i, 1); taken.add(q.id); got.push({ soul, post: q, near: n }); crowd(q); return soul; };
    while (free.length && left.length && got.length < room) {
      // Best first, and then the best of what is not too near to that.
      let k = 0; for (let i = 1; i < free.length; i++) if (rank.get(free[i])! < rank.get(free[k])!) k = i; const q = free[k]; free.splice(k, 1); if (taken.has(q.id)) continue; const a = this.best(plan, q, left, null, small); if (a < 0) continue; const other = q.mate ? free.find(o => o.id === q.mate && !taken.has(o.id)) : undefined;
      // Nobody has a conversation by themselves, or goes round the floor with nobody.
      if ((q.as === 'talk' || q.as === 'dance') && (!other || got.length + 2 > room || left.length < 2)) continue; const one = add(q, a); if (!other || got.length >= room) continue; const b = this.best(plan, other, left, one, small); if (b >= 0) add(other, b);
    } return got;
  }
  private spot(q: Post): Vector3 { const set = this.c.set; if (q.mark && set.has(q.mark)) return this.v.copy(set.where(q.mark).at); const f = q.mark ? null : set.ground.floor(q.x, q.z, q.y + .3, .6); return this.v.set(q.x, f?.y ?? q.y, q.z); }
  private fits(q: Post, rain: boolean, real: boolean, place = this.c.performer.place): boolean {
    const set = this.c.set; if (q.only && !q.only.includes(place) || q.not?.includes(place) || rain && !q.dry || q.mark && (real || q.of === ABOARD) && !set.has(q.mark)) return false; const at = this.spot(q), sat = q.pose === 'sit'; if (real && !q.mark && set.ground.open(at.x, at.z, at.y + .3) === null) return false;
    if (q.of === ABOARD && at.distanceTo(this.from) > 260) return false;
    // On the last evening there is nobody in the shelter and nobody at the boats, and somebody says so. After dark there is nobody on the pier anyway.
    const scene = this.seen?.view.scene; if (scene === 'pim3' && /^(sh|pier)\./.test(q.id) || light.uLamps.value > .97 && real && q.id.startsWith('pier.')) return false; return !this.wrong(at.x, at.y, at.z, high(q, 1.72), sat, .15);
  }
  /** How much of the world the picture takes in, which on a phone is not a lot. With only a handful of people to spend, spend them there. */
  private half = .76; private few = false;
  private lens() { const { camera: c, tier } = this.c.stage; this.half = Math.cos(Math.atan(Math.tan(c.fov * RAD / 2) * c.aspect) * .92); this.few = CAP[tier].all < 24; }
  /** In front of you and not too far off is best, but there should be somebody there if you turn round. Lower is better. */
  private worth(q: Post, t: number): number { const at = this.spot(q), dx = at.x - this.from.x, dz = at.z - this.from.z, d = span(dx, dz) || 1, on = (dx * this.fore.x + dz * this.fore.z) / d / (span(this.fore.x, this.fore.z) || 1); const near = d < 8 && q.pose === 'stand' && !q.only && q.as !== 'work' && q.as !== 'dance'; return d / 42 + this.roll(Math.round(q.x * 70 + q.z * 131), Math.floor(t / 90)) * .5 - (near && on > .76 ? -.35 : on > this.half ? this.few ? 1.1 : .55 : on > .76 ? .5 : on > .45 ? .28 : 0) - (q.only || q.as === 'dance' || q.as === 'work' ? .8 : q.id.startsWith('hall.c') ? .5 : 0) + (q.of !== HALL && this.behind(at) ? 2 : 0); }
  /** Out of doors, a face you are talking to is better with nobody's head growing out of its ears. */
  private behind(at: Vector3): boolean { for (let i = 0; i < this.sights.length; i++) { const s = this.sights[i]; if (s.who && (lies(this.from, s.at, at) || s.till && lies(this.stay, s.till, at))) return true; } return false; }
  private best(plan: Plan, q: Post, from: readonly Soul[], like: Soul | null, small: number): number {
    let at = -1, top = -20; for (let i = 0; i < from.length; i++) {
      const s = from[i]; if (q.kids ? !s.kid : s.kid && (q.grown || q.as === 'work')) continue; if (q.as === 'work' && s.doing !== 'working' && !plan.gather) continue; if (s.doing === 'working' && q.as !== 'work' && plan.area === 'town') continue; if (!plan.gather && (s.spot === 'ferry') !== (q.of === ABOARD)) continue;
      const n = q.of.indexOf(s.spot), k = (n >= 0 ? -n : plan.gather || s.spot !== 'hall' && q.of !== HALL && (q.of === STREET) === STREET.includes(s.spot) ? -6 : -40) + (s.doing !== 'waiting' ? 0 : q.of === WAITING ? 6 : -12) + (like && (like.with.includes(s.pid) || s.with.includes(like.pid)) ? 12 : 0) - (s.kid && !q.kids ? Math.min(20, small * 2.2) + (q.as === 'talk' ? 2 : 0) : 0) + (this.bodies.has(s.pid) ? 5 : 0) + this.roll(s.pid, Math.round(q.x * 3 + q.z)); if (k > top) { top = k; at = i; }
    } return at;
  }
  private hire(q: Pick): Extra { const e = this.somebody(q.soul, q.post, q.near); e.at.copy(this.spot(q.post)); return e; }
  private somebody(s: Soul, post: Post | null, near: boolean): Extra { const e: Extra = { pid: s.pid, soul: s, post, near, life: 'wanted', fig: null, body: this.c.set.land, mate: null, kid: s.kid, tall: s.kid ? 1.3 : 1.75, at: new Vector3(), base: 0, ghost: 0, ghostTo: 0, next: 0, odd: 0, late: this.clock, n: s.pid % 6, seed: s.pid * 7919 + 13, waited: 0, turn: 0, way: null, held: false, must: false, roam: false, over: false, asked: false }; this.here.push(e); return e; }
  private pair() { for (const e of this.here) if (e.post?.mate && !e.mate && !e.over) { const m = this.here.find(o => o.post?.id === e.post!.mate && !o.over); if (m && !m.mate) { e.mate = m; m.mate = e; } } }
  /** How loud the place is. */
  private tell(n: Town) {
    const plan = n.plan!, many = n.souls.length, c = this.c.set, x = plan.area === 'hall' ? 230 : plan.area === 'kitchen' ? -282.6 : plan.area === 'yard' ? -262 : 225, z = plan.area === 'hall' ? 30 : plan.area === 'kitchen' ? 21.6 : 0;
    c.company = plan.hush || many < 4 || plan.area === 'works' || plan.area === 'rise' || plan.area === 'ferry' ? null : { at: [x, 3.4, z], many: plan.area === 'hall' || plan.area === 'kitchen' ? Math.min(60, many) : Math.min(24, many * .4) };
  }

  // ---- bodies
  /** Whoever is in the wings already can come straight on. A body made for the back of the crowd will do until there is time for a better one. */
  private fetch() { for (let i = 0; i < this.here.length; i++) { const e = this.here[i], b = e.life === 'wanted' ? this.bodies.get(e.pid) : undefined; if (!b || b.near !== e.near && (!this.dark || b.near && this.close() >= CAP[this.c.stage.tier].near)) continue; this.bodies.delete(e.pid); e.near = b.near; this.give(e, b.fig); } }
  private close(): number { let n = 0; for (let i = 0; i < this.here.length; i++) if (this.here[i].near) n++; return n; }
  /** One at a time, whoever is wanted soonest, and then whoever will be wanted next. With the curtain down and a story waiting for it to go up, four. */
  private shape() {
    const on = this.shaping; if (on.size >= (this.idle ? 4 : 1)) return; let top: Extra | null = null, best = 1e9; for (let i = 0; i < this.here.length; i++) { const e = this.here[i]; if (e.life !== 'wanted' || on.has(e.pid)) continue; const d = e.at.distanceTo(this.from) + (this.inView(e.at.x, e.at.y, e.at.z) ? 0 : 20); if (d < best) { best = d; top = e; } }
    const job = top ? { soul: top.soul, near: top.near } : this.ahead.shift(); if (!job || on.has(job.soul.pid) || !top && this.bodies.get(job.soul.pid)?.near === job.near) return; const era = this.era, { soul, near } = job, q = this.c.who(soul.pid, soul.k), o = { look: q.look, age: q.age, seed: q.seed, pron: q.pron, detail: near ? 'near' as const : 'far' as const }; on.add(soul.pid);
    void (this.c.sculpt ? this.c.sculpt(o) : Promise.resolve(null)).then(made => { if (era !== this.era) return; const fig = this.c.make(o, made ?? undefined), e = this.here.find(e => e.pid === soul.pid && e.life === 'wanted' && e.near === near); if (e) this.give(e, fig); else this.keep(soul.pid, fig, near); }).catch(() => {}).then(() => { on.delete(soul.pid); if (era === this.era) this.shape(); }); if (this.idle) this.shape();
  }
  private give(e: Extra, fig: Figure) { e.fig = fig; e.tall = fig.height; e.life = 'made'; e.late = this.clock; }
  /** Somebody may want them again. */
  private keep(pid: number, fig: Figure, near: boolean) { this.bodies.get(pid)?.fig.dispose(); this.bodies.delete(pid); this.bodies.set(pid, { fig, near }); if (this.bodies.size > 26) for (const [k, b] of this.bodies) { b.fig.dispose(); this.bodies.delete(k); break; } }
  /** On to the stage, all at once, where nobody can see it happen. */
  private put(e: Extra, ghost: number) {
    const q = e.post!, set = this.c.set, fig = e.fig!, turn = (this.roll(e.pid, 5) - .5) * (q.pose === 'sit' || q.as === 'work' || q.as === 'talk' ? .1 : .34); let x = q.x, z = q.z, y = q.y, face = q.face * RAD, h = q.h, body: Body = set.land;
    if (q.mark) { const w = set.where(q.mark); x = w.at.x; y = w.at.y; z = w.at.z; face = w.face; body = w.body; h = q.pose === 'sit' ? w.h || q.h : 0; } else y = set.ground.floor(x, z, y + .3, .6)?.y ?? y;
    this.house(e, body); const l = inward(body.deck, x, y, z); e.base = l[1]; e.at.set(x, y, z); fig.place(this.w.set(l[0], l[1], l[2]), face + turn - body.deck.ry, q.pose, h); this.dress(e, ghost); e.life = 'here'; e.roam = false; e.next = this.clock + this.die(e) * .4; e.odd = 0;
  }
  private house(e: Extra, body: Body) { const fig = e.fig!, ground = this.c.set.ground; e.body = body; body.group.add(fig.root); fig.groundAt = (x, z, near) => { if (!e.roam) return e.base; if (body.id === 'land') return ground.floor(x, z, near)?.y ?? near; return near; }; }
  private dress(e: Extra, ghost: number) { const fig = e.fig!, hide = this.c.stage.water.hide; e.ghost = ghost; e.ghostTo = 0; fig.ghost?.(ghost); fig.root.visible = true; this.shade(e); fig.mood({ ease: this.roll(e.pid, 1) * .7 - .1, joy: this.roll(e.pid, 2) * .6 - .1, tired: this.roll(e.pid, 3) * .5 }); if (!hide.includes(fig.root)) hide.push(fig.root); }
  private shade(e: Extra) { e.fig!.sky?.(this.c.set.zone(this.w.set(e.at.x, e.at.y + .9, e.at.z))?.sky ?? 1); }
  /** Somebody is walking, or on a boat: where have they got to? */
  private follow(e: Extra) { const r = e.fig!.root.position; if (e.body.id === 'land') e.at.copy(r); else e.at.copy(r).applyMatrix4(e.body.group.matrixWorld); }
  private drop(e: Extra, gone = false) {
    if (this.short && e.over) { this.short = false; this.due = Math.min(this.due, this.clock + 1.5); }
    const i = this.here.indexOf(e); if (i >= 0) { this.here[i] = this.here[this.here.length - 1]; this.here.pop(); } this.part(e); const f = e.fig; e.fig = null; if (!f) return; const hide = this.c.stage.water.hide, k = hide.indexOf(f.root); if (k >= 0) hide.splice(k, 1); f.root.removeFromParent(); f.ghost?.(0); f.act('idle'); f.gaze(null); if (gone) f.dispose(); else this.keep(e.pid, f, e.near);
  }
  private part(e: Extra) { if (e.mate) { e.mate.mate = null; e.mate.next = Math.min(e.mate.next, this.clock + 1); e.mate = null; } }
  /** Fewer, on a smaller machine. */
  private trim() { let n = -CAP[this.c.stage.tier].all; for (const e of this.here) if (!e.over) n++; for (let i = this.here.length - 1; i >= 0 && n > 0; i--) if (!this.here[i].over) { this.here[i].over = true; n--; } }

  // ---- a few times a second
  private look() {
    const c = this.c, perf = c.performer, cam = c.stage.camera, eye = c.eye.at; this.eyes.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.sight.setFromProjectionMatrix(this.eyes); const dark = this.dark, still = c.still(), cap = CAP[c.stage.tier].near; if (!dark) this.aim();
    this.tried = this.clock < this.came; if (c.set.side && this.now?.plan?.hush && !dark) this.vote(c.set.side);
    for (let i = this.here.length - 1; i >= 0; i--) {
      const e = this.here[i], d = e.at.distanceTo(eye); if (c.actors.cast.has(e.pid)) { this.drop(e); continue; }
      switch (e.life) {
        case 'wanted': if (e.over) this.drop(e); break;
        case 'made': {
          if (e.over) { this.drop(e); break; } if (!e.post) { this.start(e); break; } const out = this.unseen(e);
          if (this.wrong(e.at.x, e.at.y, e.at.z, high(e.post, e.tall), e.post.pose === 'sit')) { if (this.clock - e.late > 2.5) { this.drop(e); this.due = Math.min(this.due, this.clock + 3); } } else if (out) this.put(e, 0); else if (d > FAR) this.put(e, .999); else if (!still && !perf.playing && this.clock - e.late > 1.5) this.walkIn(e); break;
        }
        case 'here': {
          if (e.body.id !== 'land') { this.follow(e); if (d > 300) { this.drop(e); break; } if (e.over && d > FAR) { e.life = 'fading'; e.ghostTo = 1; break; } } if (e.over && (d > 45 || this.unseen(e))) { this.drop(e); break; } if (this.round % 4 === e.n % 4) this.shade(e); if (dark || !e.post) break; if (e.roam && !e.fig!.walking) { e.roam = false; e.next = this.clock + .3; }
          e.odd = this.wrong(e.at.x, e.at.y, e.at.z, high(e.post, e.tall), e.post.pose === 'sit', -.25) ? e.odd + .25 : 0; if (e.odd >= .75) { this.shift(e); break; } this.sharpen(e, d, cap); break;
        }
        case 'coming': case 'crossing': this.shade(e); if (dark && e.life === 'crossing' || e.over && this.unseen(e)) { this.drop(e); break; } if (dark && e.post) { this.put(e, 0); break; } this.stroll(e, perf.playing, d); break;
        case 'going': this.shade(e); if (this.unseen(e)) this.drop(e); else if (!e.fig!.walking) { if (d > FAR) { e.life = 'fading'; e.ghostTo = 1; } else if (this.clock > e.late + 3) this.shift(e); } break;
        case 'fading': if (this.unseen(e)) this.drop(e); break; default: break;
      }
    }
    if (!still && !dark && !perf.playing && this.now?.plan && this.clock >= this.pass) this.traffic();
  }
  /** Somebody has come close who was made to be seen from a long way off, or the other way about. Changed while your back is turned. */
  private sharpen(e: Extra, d: number, cap: number) {
    const want = d < CLOSE - 1 && this.close() < cap ? true : d > CLOSE + 8 ? false : e.near; const b = this.bodies.get(e.pid); if (b && b.near !== e.near && want === b.near) { if (!this.unseen(e)) return; this.bodies.delete(e.pid); const old = e.fig!, hide = this.c.stage.water.hide, k = hide.indexOf(old.root); if (k >= 0) hide.splice(k, 1); old.dispose(); e.fig = b.fig; e.near = b.near; e.tall = b.fig.height; e.asked = false; this.put(e, 0); return; }
    if (want !== e.near && !e.asked) { e.asked = true; this.ahead.unshift({ soul: e.soul, near: want }); }
  }

  // ---- on foot
  /** Out of the way, please. To another place if there is one, or round the corner. */
  private shift(e: Extra) {
    e.odd = 0; e.late = this.clock; if (this.unseen(e)) { this.drop(e); this.due = Math.min(this.due, this.clock + 2); return; } if (e.body.id !== 'land') return; if (e.at.distanceTo(this.c.eye.at) > FAR && e.life !== 'going') { this.part(e); e.life = 'fading'; e.ghostTo = 1; this.due = Math.min(this.due, this.clock + 3); return; } this.part(e);
    const w = this.walks, plan = this.now?.plan; if (!plan || !w.from([e.at.x, e.at.y, e.at.z], facing(e))) return; let best: V3[] | null = null, to: Post | null = null;
    if (!e.over) { const near = plan.posts.filter(q => q.pose === 'stand' && q.as !== 'work' && q.as !== 'talk' && q.as !== 'dance' && !q.kids && !q.side && span(q.x - e.at.x, q.z - e.at.z) < 22 && !this.here.some(o => o.post === q) && this.fits(q, this.wet, true)).sort((a, b) => span(a.x - e.at.x, a.z - e.at.z) - span(b.x - e.at.x, b.z - e.at.z)); for (let i = 0; i < Math.min(4, near.length) && !best; i++) { const s = this.spot(near[i]), l = w.to([s.x, s.y, s.z]); if (l && !this.meets(l, 1.6, e)) { best = l; to = near[i]; } } }
    best ??= this.out(1.6, e, false); if (!best) return; e.post = to; e.life = to ? 'coming' : 'going'; this.walk(e, best, 'walk'); e.must = true;
  }
  /** The nearest way out from wherever `walks` was asked about, that goes past nobody. */
  private out(room: number, e: Extra | null, hidden: boolean): V3[] | null { const w = this.walks, gates = GATES[this.now!.plan!.area] ?? [], left = gates.map((_, i) => i).filter(i => w.far(i) < Infinity && w.far(i) > .5 && (!hidden || this.hidden(gates[i]))).sort((a, b) => w.far(a) - w.far(b)); for (const k of left) { const l = w.way(k); if (!this.meets(l, room, e, hidden)) return l; } return null; }
  /** From round a corner to their place. */
  private walkIn(e: Extra) {
    if (this.tried || e.at.y > 4) return; this.tried = true; e.late = this.clock; if (this.walks.from([e.at.x, e.at.y, e.at.z], e.post!.face * RAD)) { const l = this.out(2, e, true); if (l) { this.begin(e, l.reverse(), 'coming'); this.came = this.clock + 2 + this.roll(e.pid, 6) * 2.5; } }
  }
  /** Going by, from one corner to another. */
  private start(e: Extra) { const w = e.way; if (!w || this.clock - e.late > 4 || this.dark) { this.drop(e); return; } if (this.c.performer.playing || !this.hidden(w[0]) || this.meets(w, ROOM, e, true)) return; this.begin(e, w, 'crossing'); }
  private begin(e: Extra, way: V3[], life: Life) {
    const fig = e.fig!, a = way[0], b = way[1], land = this.c.set.land; e.roam = true; this.house(e, land); fig.place(this.w.set(a[0], a[1], a[2]), Math.atan2(b[0] - a[0], b[2] - a[2]), 'stand'); e.at.set(a[0], a[1], a[2]); this.dress(e, this.inView(a[0], a[1], a[2]) ? .999 : 0); e.life = life; this.walk(e, way, this.wet ? 'hurry' : e.kid ? this.die(e) < .6 ? 'run' : 'walk' : e.soul.doing === 'commuting' || e.pid % 3 === 0 ? 'walk' : 'stroll');
  }
  private walk(e: Extra, way: V3[], gait: Gait) { e.way = way; e.held = e.must = false; e.roam = true; const f = e.fig!; f.act('idle'); f.gaze(null); f.walk(way.map(q => new Vector3(q[0], q[1], q[2])), gait); e.next = this.clock + 1; }
  /** Somebody on their way: should they wait a moment, and have they got there? */
  private stroll(e: Extra, talking: boolean, d: number) {
    const fig = e.fig!, way = e.way!, end = way[way.length - 1], left = span(end[0] - e.at.x, end[2] - e.at.z);
    if (e.held) { if ((!talking || !this.crosses(e)) && this.walks.from([e.at.x, e.at.y, e.at.z])) { const w = this.walks.to(end); if (w) this.walk(e, w, 'walk'); } return; } if (talking && !e.must && this.crosses(e)) { fig.stop(); e.held = true; return; }
    if (e.life === 'crossing') { if (left < 2.6 && this.unseen(e)) this.drop(e); else if (left < 2.6 && d > FAR - 1) { e.life = 'fading'; e.ghostTo = 1; } else if (left < 1 || !fig.walking) { e.life = 'going'; e.late = this.clock - 9; } return; }
    if (fig.walking || !e.post) return; const q = e.post, w = q.mark ? this.c.set.where(q.mark) : null; fig.turn(w ? w.face : q.face * RAD, .7); if (q.pose !== 'stand') fig.stance(q.pose, w?.h || q.h, .9); e.base = fig.root.position.y; e.life = 'here'; e.way = null; e.roam = false; e.next = this.clock + 1; this.pair();
  }
  /** Are they about to walk between you and somebody's face? */
  private crosses(e: Extra): boolean { const r = e.at, yaw = facing(e), x = Math.sin(yaw), z = Math.cos(yaw); for (let s = .2; s < 2.4; s += .4) for (let i = 0; i < this.sights.length; i++) if (this.sights[i].who && this.hides(this.sights[i].at, r.x + x * s, r.y, r.z + z * s, e.tall)) return true; return false; }
  /** Does this way go too close to you, or through anybody? Whoever is only passing keeps off other people's ways as well. Whoever has been asked to make room just goes, and squeezes past the knees of a full row if that is the only way out of it. */
  private meets(w: V3[], room: number, me: Extra | null, passing = false): boolean {
    // Whoever is in the way already has to be able to go: out of the circle, and no nearer to the middle of it than they are now.
    const row = !passing && me?.post?.pose === 'sit', last = w[w.length - 1], blocks = (m: Vector3, r: number): boolean => { let d = Infinity; for (let i = 1; i < w.length; i++) d = Math.min(d, near(w[i - 1][0], w[i - 1][2], w[i][0], w[i][2], m.x, m.z)); if (d >= r) return false; const now = span(w[0][0] - m.x, w[0][2] - m.z); return !me || passing || now >= r || d < now - .15 || span(last[0] - m.x, last[2] - m.z) < r; };
    for (let k = 0; k < this.mine.length; k++) if (blocks(this.mine[k], k ? 1 : room)) return true; for (let k = 0; k < this.theirs.length; k++) if (blocks(this.theirs[k], row ? .35 : .7)) return true;
    for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i];
      for (let k = 0; k < this.here.length; k++) { const o = this.here[k]; if (o === me || !this.shown(o)) continue; if (o.roam) { if (passing && o.way) for (let j = 1; j < o.way.length; j++) if (gap(a, b, o.way[j - 1], o.way[j]) < SHY) return true; continue; } if (near(a[0], a[2], b[0], b[2], o.at.x, o.at.z) < (passing || o.post?.pose !== 'sit' ? .55 : .3)) return true; } } return false;
  }
  private hidden(g: V3): boolean { return !this.inView(g[0], g[1], g[2]) || span(g[0] - this.c.eye.at.x, g[2] - this.c.eye.at.z) > FAR + 2; }
  /** Now and then somebody has finished here, and goes. And now and then somebody goes by. */
  private traffic() {
    const n = this.now!, plan = n.plan!, gates = GATES[plan.area]; let busy = 0, walkers = 0, off = 0; for (const s of n.souls) { if (s.doing === 'commuting' || s.doing === 'shopping') busy++; if (s.doing === 'commuting' && s.spot === 'landing') off++; } for (const e of this.here) if (e.roam) walkers++; this.pass = this.clock + (busy > 9 ? 4 : 9) + this.roll(this.round, 9) * (busy > 9 ? 5 : 14); if (walkers > 2 || !gates || plan.hush) return;
    for (const e of this.here) if (e.over && e.life === 'here' && e.body.id === 'land') { this.shift(e); return; } if (gates.length < 2 || plan.area === 'hall') return; if (this.here.length >= CAP[this.c.stage.tier].all) return;
    let who: Soul | null = null; for (let i = 0, k = Math.floor(this.roll(this.round, 1) * n.souls.length); i < n.souls.length; i++) { const s = n.souls[(i + k) % n.souls.length]; if (s.spot === 'ferry' || s.spot === 'hall' && s.doing !== 'commuting' || this.named.has(s.pid) || this.here.some(e => e.pid === s.pid)) continue; if (s.doing === 'commuting' || s.doing === 'shopping') { who = s; break; } if (!who && (s.doing === 'out' || plan.area === 'works' || plan.area === 'yard')) who = s; } if (!who) return;
    // Off the boat first, if she has just come in.
    const l = gates.length, first = plan.area === 'town' && off > 7 && this.hidden(gates[4]) ? 4 : Math.floor(this.roll(this.round, 2) * l), turn = Math.floor(this.roll(this.round, 4) * (l - 1));
    for (let i = 0, tried = 0; i < l && tried < 3; i++) {
      const a = (first + i) % l; if (!this.hidden(gates[a]) || !this.walks.from(this.walks.at[a])) continue;
      for (let j = 0; j < l - 1 && tried < 3; j++) { const b = (a + 1 + (j + turn) % (l - 1)) % l; if (!this.hidden(gates[b]) || this.walks.far(b) === Infinity) continue; tried++; const w = this.walks.way(b); if (this.meets(w, ROOM, null, true)) continue; let d = 1e9; for (let n = 1; n < w.length; n++) d = Math.min(d, near(w[n - 1][0], w[n - 1][2], w[n][0], w[n][2], this.c.eye.at.x, this.c.eye.at.z)); const e = this.somebody(who, null, d < CLOSE - 1 && this.close() < CAP[this.c.stage.tier].near); e.way = w; e.at.set(w[0][0], w[0][1], w[0][2]); return; }
    }
  }
  /** Everybody who wants it, by the piano. Everybody who does not, by the door. They get up a couple at a time, because of the chairs. */
  private vote(side: string) {
    let up = 0; for (let i = 0; i < this.here.length && up < 2; i++) {
      const e = this.here[(i + this.round) % this.here.length]; if (e.life !== 'here' || !e.post || e.over || e.post.side) continue; const r = this.roll(e.pid, 40), to = side === 'both' ? r < .5 ? 'piano' : 'door' : r < .74 ? side : side === 'piano' ? 'door' : 'piano', q = MEETING.find(q => q.side === to && !this.here.some(o => o.post === q)); up++;
      if (!q || !this.walks.from([e.at.x, e.at.y, e.at.z], facing(e))) continue; const w = this.walks.to([q.x, q.y, q.z]); if (!w) continue; this.part(e); e.post = q; e.life = 'coming'; this.walk(e, w, 'stroll');
    }
  }

  // ---- minds of their own
  /** A number from 0 to 1 that is always the same one. */
  private roll(a: number, b: number): number { let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 77, 0x85ebca6b); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; }
  private die(e: Extra): number { e.seed = Math.imul(e.seed ^ e.seed >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((e.seed ^ e.seed >>> 13) >>> 0) / 4294967296; }
  private point(to: V3 | string | undefined): Vector3 | null { if (!to) return null; if (typeof to !== 'string') return this.w.set(to[0], to[1], to[2]); if (to === 'me') return this.w.copy(this.c.eye.at); return this.c.set.has(to) ? this.c.performer.point(to, this.w) : null; }
  private think(e: Extra) {
    const fig = e.fig!, q = e.post; if (e.life !== 'here' || !q) { e.next = this.clock + 1.5; return; } const r = this.die(e), s = this.die(e), quick = e.kid ? .55 : 1, m = e.mate; e.turn++;
    if (this.c.still()) { fig.gaze(this.point(q.to)); fig.act(r < .3 && q.pose === 'stand' ? 'fold' : 'idle', r < .3 ? { loop: true } : {}); e.next = this.clock + 11 + s * 14; return; } if (m && m.life !== 'here') { fig.act('idle'); e.next = this.clock + .8; return; }
    switch (q.as) {
      case 'work': {
        if (e.turn % 4 === 3) { fig.act(s < .4 ? 'hips' : s < .6 ? 'sigh' : 'idle', { seconds: 2.6 }); e.next = this.clock + 2 + s * 2.5; return; } const at = typeof q.to === 'object' ? this.point(q.to) : null; fig.gaze(at); fig.act(q.acts?.[Math.floor(r * q.acts.length)] ?? 'wrench', at ? { at, loop: true } : { loop: true }); e.next = this.clock + 7 + s * 13; return;
      }
      case 'talk': if (m) { this.chat(e, m, r, s); return; } break;
      case 'eat': {
        fig.gaze(m && r < .5 ? m.fig!.point('eyes', this.w) : null);
        // An answer lowers the hand. Keep the roll and the rhythm of
        // the meal when somebody looks up or addresses a neighbour.
        if (!fig.root.getObjectByName('supper')) {
          if (this.c.set.paint) fig.act('eat', { loop: true, supper: bread(this.c.set.paint, e.pid) });
          else fig.act('idle');
        }
        if (m && s < .24) fig.speak(2.6, .5);
        e.next = this.clock + 3.5 + r * 6;
        return;
      }
      case 'seat': { const at = this.point(q.to ?? STAGE); if (m && r < .2) fig.gaze(m.fig!.point('eyes', this.w)); else if (r < .88) fig.gaze(at); else fig.gaze(null); const l = q.acts ?? SAT, a = l[Math.floor(s * l.length)]; fig.act(a, ON.has(a) ? { loop: true } : {}); e.next = this.clock + (4 + r * 9) * quick; return; }
      case 'play': { const x = m ? (e.at.x + m.at.x) / 2 : e.at.x, z = m ? (e.at.z + m.at.z) / 2 : e.at.z, a: Doing = r < .4 ? 'point' : r < .75 ? 'type' : r < .85 ? 'laugh' : 'idle'; if (m && s < .4) fig.gaze(m.fig!.point('eyes', this.w)); else fig.gaze(this.w.set(x, e.at.y + .05, z)); fig.act(a, a === 'type' || a === 'point' ? { at: this.w.set(x, e.at.y + .12, z), seconds: 2 } : {}); e.next = this.clock + 1.8 + s * 2.6; return; }
      case 'dance': if (m) { this.dance(e, m); return; } break;
      default: if (e.kid && q.as === 'wait' && r < .35 && !this.c.performer.playing && this.romp(e)) return;
    }
    // By themselves, one way or another.
    if (this.now?.plan?.stare) { fig.gaze(r < .9 ? this.point('me') : null); fig.act(s < .3 ? 'fold' : 'idle', s < .3 ? { loop: true } : {}); e.next = this.clock + 4 + s * 9; return; }
    const to = this.point(q.to); if (r < .28 && e.at.distanceTo(this.c.eye.at) < 6) fig.gaze(this.w.copy(this.c.eye.at)); else if (m && r < .5) fig.gaze(m.fig!.point('eyes', this.w)); else fig.gaze(r < .85 ? to : null);
    const l = q.pose === 'stand' ? IDLE : SAT, a = l[Math.floor(s * l.length)]; fig.act(q.pose === 'lean' ? 'idle' : a, ON.has(a) ? { loop: true } : {}); e.next = this.clock + (5 + this.die(e) * 11) * quick;
  }
  /** One of them talks and the other one hears it. Then it goes the other way. */
  private chat(e: Extra, m: Extra, r: number, s: number) {
    if (e.post!.id > m.post!.id) { e.next = this.clock + 60; return; } const a = (e.turn + (r < .22 ? 1 : 0)) % 2 ? m : e, b = a === e ? m : e, len = 2.4 + s * 3.8, A = a.fig!, B = b.fig!, t = TALK[Math.floor(this.die(e) * TALK.length)], h = HEAR[Math.floor(this.die(e) * HEAR.length)];
    A.gaze(B.point('eyes', this.w)); if (this.die(e) < .82) B.gaze(A.point('eyes', this.w)); else B.gaze(this.w.set(WATER[0], WATER[1], WATER[2])); A.act(t, { seconds: t === 'talk' ? len : Math.min(len, 2.4) }); A.speak(len * .9, .35 + r * .3); B.act(h, ON.has(h) ? { loop: true } : {}); e.next = this.clock + len + .25; m.next = this.clock + 60;
  }
  /** Round, and round again, not very well. */
  private dance(e: Extra, m: Extra) {
    const q = e.post!, o = m.post!, x = (q.x + o.x) / 2, z = (q.z + o.z) / 2, a0 = Math.atan2(e.at.x - x, e.at.z - z), way: Vector3[] = []; e.roam = true; for (let i = 1; i <= 14; i++) way.push(new Vector3(x + Math.sin(a0 + i * .5) * .46, e.base, z + Math.cos(a0 + i * .5) * .46)); e.fig!.gaze(m.fig!.point('eyes', this.w)); e.fig!.walk(way, 'stroll', .62); e.next = this.clock + 4.6;
  }
  /** Over there and back again, because it is there. */
  private romp(e: Extra): boolean {
    const a = this.die(e) * 6.283, l = 2 + this.die(e) * 2, from: V3 = [e.at.x, e.at.y, e.at.z], to: V3 = [e.at.x + Math.sin(a) * l, e.at.y, e.at.z + Math.cos(a) * l]; if (!this.c.set.ground.clearWay(from, to) || this.wrong(to[0], to[1], to[2], e.tall, false) || this.meets([from, to], ROOM + .3, e, true)) return false;
    e.roam = true; e.fig!.gaze(null); e.fig!.act('idle'); const s = e.fig!.walk([new Vector3(to[0], to[1], to[2]), new Vector3(from[0], from[1], from[2])], 'run'); e.next = this.clock + s + .6; return true;
  }
}
const facing = (e: Extra): number => { const q = e.fig!.root.quaternion; return 2 * Math.atan2(q.y, q.w); };
/** How far up somebody at this post comes. */
const high = (q: Post, tall: number): number => q.pose === 'sit' ? q.h + tall * .52 : q.pose === 'kneel' ? tall * .72 : tall;
/** From here, is that right behind a face that is near enough to be talking to? */
const lies = (e: Vector3, face: Vector3, at: Vector3): boolean => { if (e.y < -900 || face.y < -900) return false; const x = face.x - e.x, z = face.z - e.z, f = span(x, z), u = at.x - e.x, w = at.z - e.z, d = span(u, w); return f > .5 && f < 4.5 && d > f && Math.acos(Math.min(1, (x * u + z * w) / f / d)) < .35 / d + .13 / f + .02; };
/** How close a straight line on the ground goes to a point. */
/** As the crow flies. `Math.hypot` leaves a number lying about every time it is asked. */
const span = (x: number, z: number): number => Math.sqrt(x * x + z * z);
/** How close two straight bits of way come to each other. */
const gap = (a: V3, b: V3, c: V3, d: V3): number => { const side = (p: V3, q: V3, r: V3) => (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]); return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0 ? 0 : Math.min(near(a[0], a[2], b[0], b[2], c[0], c[2]), near(a[0], a[2], b[0], b[2], d[0], d[2]), near(c[0], c[2], d[0], d[2], a[0], a[2]), near(c[0], c[2], d[0], d[2], b[0], b[2])); };
const near = (ax: number, az: number, bx: number, bz: number, x: number, z: number): number => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); return span(ax + dx * u - x, az + dz * u - z); };
