// Where things are in Bellwether. The simulation walks these distances and the
// renderer builds on the same coordinates, so a missed boat is missed by
// someone's legs and never by a label.
//
// Metres. +X is east (the town side), +Z is south, water level is y = 0.
// The Cut runs north to south between the two banks.

export interface Spot {
  id: SpotId;
  /** What a person who lives here calls it. */
  name: string;
  x: number; z: number; y: number;
  bank: 'yard' | 'town' | 'water' | 'away';
  district: District;
  indoors?: boolean;
}
export type District = 'yard' | 'landing' | 'front' | 'rise' | 'marsh' | 'station';

export const WALK = 78;            // metres a minute, an ordinary adult not in a hurry
export const RUN = 150;            // flat out in work boots

/** Shore, water and structure lines shared with the model shop. */
export const LAND = {
  westShore: -240, eastShore: 214, bankTop: 2.1, pierDeck: 1.9,
  yardPier: { x0: -246, x1: -188, z: 2.6 }, townPier: { x0: 188, x1: 216, z: 2.6 },
  berthWest: { x: -200, z: 7.2 }, berthEast: { x: 200, z: 7.2 }, launchWest: { x: -194, z: -5.6 }, launchEast: { x: 195, z: -5.6 },
  track: -249.5, gate: -255,
  hangar: { x0: -312, x1: -272, z0: -34, z1: 8, eave: 9, ridge: 13.5 },
  kitchen: { x0: -292, x1: -277, z0: 14, z1: 25 },
  slipway: { x0: -272, x1: -232, z: -22, w: 11 },
  hall: { x0: 220, x1: 243, z0: 25, z1: 40 },
  bait: { x0: 224, x1: 235, z0: -27, z1: -17 },
  front: { x0: 245, x1: 253, z0: -92, z1: 96 },
  rise: { x0: 253, x1: 330, z: -4, w: 7, y0: 2.1, y1: 13 },
  lamp: { x: 338, z: -12, y: 13.2 },
  bus: { x: 233, z: 9.5 }, shelter: { x: 231.5, z: 4.4 },
  rail: { x: 215.6, z0: -15, z1: -3.6 },
  spit: { x: 6, z: 30 },
} as const;

export type SpotId =
  | 'yardPierHead' | 'yardPierRoot' | 'crossing' | 'gate' | 'court' | 'hangarDoor' | 'floor' | 'bayFour' | 'office' | 'catwalk' | 'kitchen' | 'scrap' | 'slip'
  | 'ferry' | 'launch' | 'wheelhouse'
  | 'landing' | 'lanterns' | 'fishTables' | 'square' | 'shelter' | 'bus' | 'hall' | 'stage' | 'bait' | 'stair' | 'wrenRoom'
  | 'frontNorth' | 'frontSouth' | 'repair' | 'club' | 'grocer' | 'riseFoot' | 'riseMid' | 'riseTop' | 'gusPorch' | 'dellPorch' | 'lampTower' | 'pump' | 'school'
  | 'marshRow' | 'station' | 'workshopRow';

const s = (id: SpotId, name: string, x: number, z: number, y: number, bank: Spot['bank'], district: District, indoors = false): Spot => ({ id, name, x, z, y, bank, district, indoors });

export const SPOTS: Record<SpotId, Spot> = Object.fromEntries([
  // The yard side
  s('yardPierHead', 'the end of the yard pier', -199, 1.6, 1.9, 'yard', 'yard'),
  s('yardPierRoot', 'the yard pier', -238, 0, 1.9, 'yard', 'yard'),
  s('crossing', 'the freight crossing', -249.5, 0, 2.1, 'yard', 'yard'),
  s('gate', 'the yard gate', -255, 0, 2.1, 'yard', 'yard'),
  s('court', 'the yard', -263, -3, 2.1, 'yard', 'yard'),
  s('hangarDoor', 'the big doors', -271, -21, 2.1, 'yard', 'yard'),
  s('floor', 'the works floor', -288, -16, 2.1, 'yard', 'yard', true),
  s('bayFour', 'Bay Four', -300, -28, 2.1, 'yard', 'yard', true),
  s('office', 'the office', -307, 3, 5.6, 'yard', 'yard', true),
  s('catwalk', 'the catwalk', -309, -16, 5.6, 'yard', 'yard', true),
  s('kitchen', 'the union kitchen', -284, 18, 2.1, 'yard', 'yard', true),
  s('scrap', 'the scrap bins', -268, 11, 2.1, 'yard', 'yard'),
  s('slip', 'the slipway', -238, -22, 1.2, 'yard', 'yard'),
  // On the water
  s('ferry', 'the Soonest', -200, 7.2, 1.55, 'water', 'landing'),
  s('wheelhouse', 'the wheelhouse', -198, 7.2, 3.9, 'water', 'landing', true),
  s('launch', 'the Otherwise', -194, -5.6, 0.6, 'water', 'landing'),
  // The town side
  s('landing', 'the town landing', 203, 0.8, 1.9, 'town', 'landing'),
  s('lanterns', 'the lantern rail', 217, -9, 2.1, 'town', 'landing'),
  s('fishTables', 'the fish tables', 220, -13, 2.1, 'town', 'landing'),
  s('square', 'the landing square', 226, -2, 2.1, 'town', 'landing'),
  s('shelter', 'the bus shelter', 231.5, 4.4, 2.1, 'town', 'landing'),
  s('bus', 'the station bus', 233, 9.5, 2.9, 'town', 'landing', true),
  s('hall', 'the hall', 230, 30, 2.4, 'town', 'landing', true),
  s('stage', 'the hall stage', 239.5, 32.5, 3.1, 'town', 'landing', true),
  s('bait', 'the bait shop', 229, -16, 2.1, 'town', 'landing'),
  s('stair', 'the outside stair', 222.8, -19, 2.1, 'town', 'landing'),
  s('wrenRoom', 'the room over the bait shop', 227, -21, 5.5, 'town', 'landing', true),
  s('frontNorth', 'the north end of Front Street', 249, -58, 2.1, 'town', 'front'),
  s('frontSouth', 'the south end of Front Street', 249, 62, 2.1, 'town', 'front'),
  s('repair', 'the computer repair shop', 256, 20, 2.1, 'town', 'front', true),
  s('club', 'the lifting club', 256, 38, 2.1, 'town', 'front', true),
  s('grocer', "Mabel's", 256, -22, 2.1, 'town', 'front', true),
  s('school', 'the school', 256, -46, 2.1, 'town', 'front', true),
  s('riseFoot', "the foot of Cooper's Rise", 256, -4, 2.2, 'town', 'rise'),
  s('riseMid', "Cooper's Rise", 290, -4, 7.2, 'town', 'rise'),
  s('gusPorch', "Gus's porch", 283, -11.5, 7.6, 'town', 'rise'),
  s('dellPorch', "Dell's steps", 303, 4.5, 9.4, 'town', 'rise'),
  s('pump', 'the pump house', 271, 5, 4.6, 'town', 'rise'),
  s('riseTop', "the top of Cooper's Rise", 326, -5, 12.6, 'town', 'rise'),
  s('lampTower', 'the Lamp', 338, -12, 13.2, 'town', 'rise'),
  // Beyond the walkable district. Reached by bus, on foot by the patient.
  s('marshRow', 'Marsh Row', 262, 240, 2.1, 'town', 'marsh'),
  s('workshopRow', 'the workshops behind Front Street', 292, 58, 3, 'town', 'front'),
  s('station', 'the station', 1180, 900, 6, 'away', 'station'),
].map(x => [x.id, x])) as Record<SpotId, Spot>;

/** Walkable links. Water is crossed by boat and the station by bus. */
export const PATHS: [SpotId, SpotId][] = [
  ['yardPierHead', 'yardPierRoot'], ['yardPierRoot', 'crossing'], ['crossing', 'gate'], ['gate', 'court'], ['court', 'hangarDoor'], ['court', 'scrap'], ['scrap', 'kitchen'],
  ['hangarDoor', 'floor'], ['floor', 'bayFour'], ['floor', 'office'], ['office', 'catwalk'], ['catwalk', 'bayFour'], ['hangarDoor', 'slip'], ['kitchen', 'floor'],
  ['landing', 'square'], ['square', 'lanterns'], ['lanterns', 'fishTables'], ['fishTables', 'bait'], ['square', 'bait'], ['bait', 'stair'], ['stair', 'wrenRoom'], ['square', 'shelter'], ['shelter', 'bus'], ['square', 'hall'], ['shelter', 'hall'], ['hall', 'stage'],
  ['square', 'riseFoot'], ['riseFoot', 'grocer'], ['grocer', 'school'], ['school', 'frontNorth'], ['riseFoot', 'repair'], ['repair', 'club'], ['club', 'frontSouth'], ['club', 'workshopRow'], ['frontSouth', 'marshRow'],
  ['riseFoot', 'pump'], ['pump', 'riseMid'], ['riseFoot', 'riseMid'], ['riseMid', 'gusPorch'], ['riseMid', 'dellPorch'], ['riseMid', 'riseTop'], ['dellPorch', 'riseTop'], ['riseTop', 'lampTower'], ['frontSouth', 'station'],
];

const near = new Map<SpotId, [SpotId, number][]>();
for (const [a, b] of PATHS) {
  const p = SPOTS[a], q = SPOTS[b], d = Math.sqrt((p.x - q.x) ** 2 + (p.z - q.z) ** 2 + (p.y - q.y) ** 2 * 4);   // hills count
  for (const [u, v] of [[a, b], [b, a]] as const) { const l = near.get(u) ?? []; l.push([v, d]); near.set(u, l); }
}

const memo = new Map<string, { metres: number; via: SpotId[] }>();
/** Shortest walk between two spots on the same bank. Infinity across the water. */
export function route(from: SpotId, to: SpotId): { metres: number; via: SpotId[] } {
  const key = from + '>' + to, hit = memo.get(key);
  if (hit) return hit;
  const best = new Map<SpotId, number>([[from, 0]]), back = new Map<SpotId, SpotId>(), open = new Set<SpotId>([from]);
  while (open.size) {
    let at: SpotId | null = null;
    for (const n of open) if (at === null || best.get(n)! < best.get(at)!) at = n;
    open.delete(at!);
    if (at === to) break;
    for (const [n, d] of near.get(at!) ?? []) {
      const t = best.get(at!)! + d;
      if (t < (best.get(n) ?? Infinity)) { best.set(n, t); back.set(n, at!); open.add(n); }
    }
  }
  const metres = best.get(to) ?? Infinity, via: SpotId[] = [];
  if (metres < Infinity) for (let n: SpotId | undefined = to; n; n = back.get(n)) via.unshift(n);
  const out = { metres, via };
  memo.set(key, out);
  return out;
}
/** Whole minutes to get there. Anything under half a minute is no time at all. */
export const walkMinutes = (from: SpotId, to: SpotId, pace = WALK): number => {
  const m = route(from, to).metres;
  return m === Infinity ? Infinity : Math.floor(m / pace + 0.5);
};

/** The marked channel, west to east, around the spit. Metres of river. */
export const CHANNEL: [number, number][] = [[-200, 7.2], [-178, 7.4], [-150, 4], [-108, -16], [-56, -40], [0, -47], [58, -38], [108, -14], [150, 5], [178, 7.4], [200, 7.2]];
export const channelLength = CHANNEL.reduce((sum, p, i) => i ? sum + Math.sqrt((p[0] - CHANNEL[i - 1][0]) ** 2 + (p[1] - CHANNEL[i - 1][1]) ** 2) : 0, 0);
