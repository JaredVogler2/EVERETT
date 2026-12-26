// Who has seen to it lately. Everything out of doors on this river is on its
// way back to being a tree or a rock. How far along it is depends on when
// somebody last came with a brush, and on whether it stands in the rain.

/** Years since the last coat on the first evening, and how damp it is there, 0..1. */
export const CARE: Record<string, readonly [years: number, damp?: number]> = {
  hull: [5, .5], house: [3, .25], wheelhouse: [2.2], shipWheel: [2], bellCord: [1], gangway: [9, .5], launchBoat: [6, .5], rowboat: [11, .6],
  yardPier: [14, .7], townPier: [12, .7], pier: [12, .7], lanternRail: [7, .3], shelter: [8, .2], fishTables: [15, .8], baitShop: [11, .5], wrenRoom: [4], wrenDoor: [7], hall: [8, .15], hallInside: [5], hallPanes: [8],
  landingGround: [9, .3], landingGreen: [6], bus: [5], busInside: [5], busDash: [5], busDoor: [5], busWheel: [5], busTyre: [5], fair: [2.5], fairCrank: [2], landingFar: [9, .2], fairBird: [2],
  yardGround: [11, .3], yardGate: [12, .2], hangar: [10, .2], hangarInside: [7], 'hangarInside.bays': [6], 'hangarInside.stores': [6], 'hangarInside.common': [5], 'hangarInside.four': [16, .15], office: [6], catwalk: [8], kitchen: [6], kitchenFan: [9], scrapBins: [24, .6], yardFar: [12, .3], yardLamp: [9, .2], pegboard: [6], peg: [6],
  'craft.yellow': [2], 'craft.island': [3], 'craft.mail': [3], 'craft.four': [14], floatplane: [2], floatplaneProp: [2], fixture: [5], fixtureHead: [5], fixtureSpindle: [5], fixtureCrank: [5], fixtureWheel: [5],
  'frontStreet.road': [8, .2], 'frontStreet.north': [6, .1], 'frontStreet.south': [7, .1], 'rise.street': [8, .2], 'rise.gardens': [7, .1], 'rise.hill': [9], nellHouse: [5, .1], gusHouse: [12, .2], dellHouse: [8, .15], pumpHouse: [16, .4], lampTower: [10, .3], riseFar: [8],
  lowWater: [20, 1], farShore: [15, .6], spit: [22, .8], channelMarks: [8, .6], marshRow: [11, .45], marshYards: [9, .45], marshFar: [11, .45], shrimpDock: [13, .7], shrimpYard: [12, .7], shrimpBoat: [6, .5], workshopRow: [9, .25], workshopYards: [9, .3], station: [9, .1], lastPost: [18, .5], callBoats: [6, .4], crossingBridge: [6, .3], boatLamp: [6, .2],
  locomotive: [7, .1], boxcar: [12, .1], flatcar: [14, .1], tankcar: [9, .1], home: [6], room: [6], grocerInside: [5], repairInside: [8], clubInside: [7], deepHull: [60, 1], deepPiles: [60, 1], deepFloor: [60, 1], deepProp: [60, 1], deepFish: [0], deepTable: [6, .4],
};
/** Out of 3.3, which is a wreck. The first years hardly show; after ten it begins to be a pity. */
export function ageOf(years: number): number { const y = Math.max(0, years); return Math.min(3.2, y < 4 ? .10 + y * .05 : y < 12 ? .30 + (y - 4) * .06 : .78 + (y - 12) * .052); }
/** For the kit: how worn, 0..1, and how damp. Things you can hold are used but not weathered. */
export function careOf(name: string, opt?: Readonly<Record<string, unknown>>): [number, number] {
  const [years, damp = 0] = CARE[name] ?? [3.5], said = opt?.worn; return [ageOf(typeof said === 'number' ? said : years) / 3.3, damp];
}
