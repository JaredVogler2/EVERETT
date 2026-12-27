// Which trees grow where, for a mile. Pine where it is sandy, live oak and
// cabbage palm along the water, wax myrtle and palmetto wherever there is an
// edge to be had. The land is flat, so the trees are the horizon.
import type { Kit } from '../kit.ts';
import { dice } from '../pieces/grow.ts';
import { LAND } from '../../core/places.ts';
import { HAMMOCKS, height, MADE, noise, offRoad, railAt, REACHES, shore, townBend } from './chart.ts';
import { KIND, KINDS } from './kinds.ts';

/** Things that would rather be seen, and how much room they need. */
const ROOM: readonly (readonly [number, number, number])[] = [[338, 344, 9], [548, -318, 12], [-352, -372, 7], [-706, 356, 8], [-748, 392, 8], [612, -300, 8], [-226, 164, 14], [267, 230, 10], [269, 247, 8.5], [223, 66, 11], [232, 71, 6], [500, 58, 12], [522, 71, 9], [590, -60, 14], [-724, 420, 40], [249.2, -104.5, 7.5]];
/** Front Street has been paved from one end to the other, with a walk on either side. */
const street = (x: number, z: number): boolean => x > LAND.front.x0 - 4 && x < LAND.front.x1 + 3.6 && z > LAND.front.z0 - 6 && z < LAND.front.z1 + 4;
const free = (x: number, z: number): boolean => !street(x, z) && offRoad(x, z) > 5.5 && Math.abs(x - railAt(z)) > 7.5 && ROOM.every(([a, b, r]) => Math.hypot(x - a, z - b) > r) && MADE.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 3);

/** Where people stand and walk, and where the ferry goes: from here to there. Anywhere near it a wood has to be made of trees. In the first two of them somebody has put up houses and wants no more trees than there are. */
const WALKED: readonly (readonly [number, number, number, number])[] = [[-310, -50, -240, 50], [205, -42, 330, 62], [-240, -4, 205, 4], [236, 62, 256, 230]];
const built = (x: number, z: number): boolean => WALKED.slice(0, 2).some(([a, b, c, d]) => x > a - 3 && x < c + 3 && z > b - 3 && z < d + 3);
const walked = (x: number, z: number): number => Math.min(...WALKED.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d))));

/** The tall stack at (-706, 356) stands behind the wood across the river, and people at the landing look at it. So the wood between the two stays low enough to show its upper quarter. */
const below = (x: number, z: number): number => { const a = 217 - x, b = z - 10, far = a * .936 + b * .351, off = Math.abs(a * .351 - b * .936); return far > 300 && far < 985 && off < 12 + 50 * (1 - far / 985) ? 1.6 + .0412 * far : 99; };

/** Front Street stops at an oak that was there first. */
const LAST = [249.2, -104.5] as const;

/** Whether a small machine can do without this one. It has the same wood as everybody else, or two people who sit side by side see two different towns. Only far back, behind other trees, some of them are missing. */
const spare = (x: number, z: number, deep: number): boolean => deep > .5 && walked(x, z) > 170 && ((Math.imul(Math.round(x * 8), 73856093) ^ Math.imul(Math.round(z * 8), 19349663)) >>> 8) % 100 < 61;

export function forest(k: Kit, fine = 1): number {
  const roll = dice(771); let n = 0; const { oak, spread, old, laurel, water, magnolia, pine, tall, short, longleaf, young, snag, palm, squat, myrtle, wax, thicket, brush, cedar, flame, gum, pines, mixed, oaks, hammock } = KIND;
  // Nobody grows inside of somebody else.
  const stems = new Map<number, [number, number][]>(), cell = (x: number, z: number) => Math.floor(x / 3) * 4096 + Math.floor(z / 3), alone = (x: number, z: number, room: number) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b] of stems.get(cell(x + i * 3, z + j * 3)) ?? []) if (Math.hypot(a - x, b - z) < room) return false; const c = cell(x, z); stems.set(c, [...stems.get(c) ?? [], [x, z]]); return true; };
  // The newly exposed bend needs its own dice for the shape of each
  // tree. Otherwise it moves every later tree, right into town.
  const bend = dice(772);
  const tree = (kind: number, x: number, z: number, size: number, deep: number) => {
    const h = height(x, z);
    if (h < 1.05 || !free(x, z) || built(x, z) || !alone(x, z, KINDS[kind].high < 6 ? .9 : 2.2)) return;
    const shape = townBend(x, z) ? bend : roll;
    const how = { wide: (shape() < .5 ? -1 : 1) * (.88 + .26 * shape()), tint: shape(), deep };
    if (fine < 1 && spare(x, z, deep)) return;
    k.plant(kind, x, h - .12, z, Math.min(KINDS[kind].high * size, below(x, z)), how); n++;
  };
  const any = <T>(...a: T[]): T => a[Math.min(a.length - 1, Math.floor(roll() * a.length))];
  /** One spot in the wood: how many rows in from the edge, and what sort of wood it is here. */
  const spot = (x: number, z: number, row: number) => {
    const sand = noise(x * .0075 + 3, z * .0075 + 11), size = .84 + .36 * roll();
    if (row === 0) { const q = roll(); tree(q < .44 ? any(thicket, brush) : q < .68 ? any(myrtle, wax) : q < .80 ? any(cedar, flame, young) : q < .93 ? any(palm, squat, squat) : any(oak, spread, old), x, z, q < .44 ? .62 + .5 * roll() : size * .82, 0); return; }
    const q = roll(), deep = row === 1 ? .25 : row === 2 ? .6 : 1, big = row > 2 ? size * 1.08 : size;
    if (row === 1 && q < .12) tree(any(thicket, brush), x, z, .8 + .4 * roll(), .3); else if (sand > .56) tree(q < .78 ? any(pine, tall, short, longleaf, young) : q < .9 ? any(water, gum) : any(laurel, magnolia, myrtle), x, z, big, deep); else if (sand > .36) tree(q < .34 ? any(pine, tall, longleaf, short) : q < .72 ? any(laurel, water, gum, magnolia) : q < .9 ? any(oak, spread) : palm, x, z, big, deep); else tree(q < .58 ? any(oak, spread, oak, laurel) : q < .8 ? any(laurel, water, magnolia) : q < .92 ? any(palm, palm, short) : tall, x, z, big, deep);
  };
  k.plant(old, LAST[0], height(...LAST) - .12, LAST[1], KINDS[old].high * .98, { wide: 1.04, tint: .31, deep: 0 }); n++;
  const IN = [2, 7, 13, 21, 31], GAP = [4.4, 6.4, 6.6, 7.2, 8];
  for (const r of REACHES) for (let row = 0; row < 5; row++) for (let s = r.from + 3 + roll() * 5; s < (row < 2 ? 1290 : 420);) { const [, firm] = shore(r, s), far = Math.max(0, s - 260), x = firm + r.bank * (IN[row] * (1 + far * .0016) + (roll() - .5) * 4); spot(x, r.way * s, row); if (row === 0 && roll() < .05) tree(any(snag, squat, cedar, short), firm - r.bank * (3 + 5 * roll()), r.way * s, .7 + .3 * roll(), 0); s += GAP[row] * (.62 + .76 * roll()) * (1 + far * .0022); }
  // Behind the first trees the wood goes on, and nobody has to look at it one tree at a time.
  const stretch = (x: number, z: number, deep: number) => {
    // One at a time after all, where somebody could walk along it.
    if (walked(x, z) < 105) { const near = (a: number, b: number, go: (a: number, b: number) => void) => { if (walked(a, b) > 14) go(a, b); }; for (let i = 0; i < 7; i++) near(x + (roll() - .5) * 15, z + (i - 3) * 6 + (roll() - .5) * 4, (a, b) => spot(a, b, 3)); for (let i = 0; i < 4; i++) near(x + (roll() - .5) * 16, z + (i - 1.5) * 9 + (roll() - .5) * 5, (a, b) => tree(any(thicket, brush), a, b, .7 + .5 * roll(), .7)); return; }
    const sand = noise(x * .0075 + 3, z * .0075 + 11); tree(sand > .56 ? pines : sand > .36 ? any(mixed, mixed, pines, oaks) : any(oaks, oaks, mixed, hammock), x, z, .86 + .26 * roll(), deep); };
  for (const r of REACHES) for (const [off, from, gap] of [[42, 0, 21], [60, 0, 26], [11, 300, 25], [30, 240, 25]] as const) for (let s = Math.max(r.from + 6, from) + roll() * 12; s < 1290; s += gap * (.8 + .4 * roll()) * (1 + Math.max(0, s - 500) * .0007)) { const [, firm] = shore(r, s); stretch(firm + r.bank * (off * (1 + Math.max(0, s - 260) * .0012) + (roll() - .5) * 7), r.way * s, off > 40 ? .7 : .3); }
  for (let z = -78; z < 66; z += 19 + 6 * roll()) stretch(-372 - roll() * 9, z, .6); for (let z = -176; z < 176; z += 19 + 6 * roll()) if (Math.abs(z + 8) > 13) stretch(486 + roll() * 9, z, .6);
  // Behind the works, and behind the hill.
  for (let row = 0; row < 5; row++) { for (let z = -74; z < 62; z += GAP[row] * (.62 + .76 * roll())) spot(-331 - IN[row] * 1.2 - roll() * 3, z, row); for (let z = -168; z < 168; z += GAP[row] * (.62 + .76 * roll())) if (Math.abs(z + 8) > 7 && !(z > -48 && z < 40)) spot(436 + IN[row] * 1.2 + roll() * 3, z, row); }
  // Behind Workshop Row, where the lots end and nobody has mown.
  for (const [kind, x, z, size] of [[longleaf, 271, 71, .84], [wax, 266, 67, .9], [spread, 281, 74, .94], [thicket, 288, 67, .8], [laurel, 291, 72, .92], [tall, 298, 76, .9], [water, 305, 71, .88], [brush, 311, 67, .9], [oak, 317, 74, .86], [pine, 325, 70, .94], [flame, 332, 68, .8]] as const) tree(kind, x, z, size, .2);
  // Out in the marsh: a few palms, an oak that can swim, and whatever birds have planted.
  for (const [x, z, r] of HAMMOCKS) for (let i = 0; i < r * 1.15; i++) { const a = i * 2.39996 + r, d = r * .62 * Math.sqrt((i + .5) / (r * 1.15)), q = roll(); tree(q < .26 ? any(palm, squat) : q < .40 ? any(oak, spread) : q < .50 ? any(short, pine) : q < .66 ? cedar : q < .84 ? any(thicket, brush) : any(myrtle, wax), x + Math.cos(a) * d, z + Math.sin(a) * d, .62 + .3 * roll(), .1); }
  return n;
}
