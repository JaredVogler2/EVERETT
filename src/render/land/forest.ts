// Which trees grow where, for a mile. Pine where it is sandy, live oak and
// cabbage palm along the water, wax myrtle and palmetto wherever there is an
// edge to be had. The land is flat, so the trees are the horizon.
import type { Kit } from '../kit.ts';
import { bush, cedar as redcedar, dice, liveOak, loblolly, myrtle as crape, sabal, scrub } from '../pieces/grow.ts';
import { HAMMOCKS, height, MADE, noise, offRoad, railAt, REACHES, shore } from './chart.ts';
import { KIND, KINDS } from './kinds.ts';

/** Things that would rather be seen, and how much room they need. */
const ROOM: readonly (readonly [number, number, number])[] = [[338, 344, 9], [548, -318, 12], [-352, -372, 7], [-706, 356, 8], [-748, 392, 8], [612, -300, 8], [-226, 164, 14], [267, 230, 10], [269, 247, 8.5], [223, 66, 11], [232, 71, 6], [500, 58, 12], [522, 71, 9], [590, -60, 14], [-724, 420, 40]];
const free = (x: number, z: number): boolean => offRoad(x, z) > 5.5 && Math.abs(x - railAt(z)) > 7.5 && ROOM.every(([a, b, r]) => Math.hypot(x - a, z - b) > r) && MADE.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 3);

export function forest(k: Kit, fine = 1): number {
  const roll = dice(771); let n = 0; const { oak, spread, laurel, water, pine, tall, short, snag, palm, squat, myrtle, wax, thicket, brush, cedar, gum, pines, mixed, oaks, hammock } = KIND;
  /** Next to town a tree is a tree. A picture of one only does for somebody who can't come closer. */
  let close = false; const whole = (kind: number, x: number, y: number, z: number, size: number) => {
    const seed = Math.floor(roll() * 9999), f = .42 * fine; n++;
    switch (KINDS[kind].name) {
      case 'thicket': bush(k, x, y, z, { r: 1.5 + .9 * roll(), h: 2.2 + 1.5 * roll(), seed, n: 34 }); if (roll() < .5) scrub(k, x + (roll() - .5) * 3, y, z + (roll() - .5) * 3, .8 + .5 * roll(), 8, seed + 1); break;
      case 'myrtle': crape(k, x, y, z, { h: 5.4 * size, r: 2.3 * size, seed, fine: f, stems: 4 }); break;
      case 'cedar': redcedar(k, x, y, z, 7.4 * size, seed); break;
      case 'palm': sabal(k, x, y, z, { h: (5 + 4.4 * roll()) * size, seed, fine: .45, fronds: 20 }); break;
      case 'pine': case 'snag': loblolly(k, x, y, z, { h: (15 + 6 * roll()) * size, seed, fine: f, girth: .22, crown: .5 }); break;
      default: liveOak(k, x, y, z, { r: (kind <= spread ? 6.6 : 4.4) * size, h: (kind <= spread ? 9 : 11.6) * size, seed, moss: .6, fine: f * .8 });
    }
  };
  const tree = (kind: number, x: number, z: number, size: number, deep: number) => { const h = height(x, z); if (h < 1.05 || !free(x, z)) return; if (close) return whole(kind, x, h - .06, z, size); k.plant(kind, x, h - .12, z, KINDS[kind].high * size, { wide: (roll() < .5 ? -1 : 1) * (.88 + .26 * roll()), tint: roll(), deep }); n++; }, any = <T>(...a: T[]): T => a[Math.min(a.length - 1, Math.floor(roll() * a.length))];
  /** One spot in the wood: how many rows in from the edge, and what sort of wood it is here. */
  const spot = (x: number, z: number, row: number) => {
    const sand = noise(x * .0075 + 3, z * .0075 + 11), size = .84 + .36 * roll();
    if (row === 0) { const q = roll(); tree(q < .44 ? any(thicket, brush) : q < .68 ? any(myrtle, wax) : q < .80 ? cedar : q < .93 ? any(palm, squat, squat) : any(oak, spread), x, z, q < .44 ? .62 + .5 * roll() : size * .82, 0); return; }
    const q = roll(), deep = row === 1 ? .25 : row === 2 ? .6 : 1, big = row > 2 ? size * 1.08 : size;
    if (row === 1 && q < .12) tree(any(thicket, brush), x, z, .8 + .4 * roll(), .3); else if (sand > .56) tree(q < .78 ? any(pine, tall, short, pine) : q < .9 ? any(water, gum) : any(laurel, myrtle), x, z, big, deep); else if (sand > .36) tree(q < .34 ? any(pine, tall, short) : q < .72 ? any(laurel, water, gum) : q < .9 ? any(oak, spread) : palm, x, z, big, deep); else tree(q < .58 ? any(oak, spread, oak, laurel) : q < .8 ? any(laurel, water) : q < .92 ? any(palm, palm, short) : tall, x, z, big, deep);
  };
  const IN = [2, 7, 13, 21, 31], GAP = [4.4, 6.4, 6.6, 7.2, 8];
  for (const r of REACHES) for (let row = 0; row < 5; row++) for (let s = r.from + 3 + roll() * 5; s < (row < 2 ? 1290 : 420);) { const [, firm] = shore(r, s), far = Math.max(0, s - 260), x = firm + r.bank * (IN[row] * (1 + far * .0016) + (roll() - .5) * 4); close = row < 2 && s < r.from + 42; spot(x, r.way * s, row); close = false; if (row === 0 && roll() < .05) tree(any(snag, squat, cedar, short), firm - r.bank * (3 + 5 * roll()), r.way * s, .7 + .3 * roll(), 0); s += GAP[row] * (.62 + .76 * roll()) * (1 + far * .0022) / Math.sqrt(fine); }
  // Behind the first trees the wood goes on, and nobody has to look at it one tree at a time.
  const stretch = (x: number, z: number, deep: number) => { const sand = noise(x * .0075 + 3, z * .0075 + 11); tree(sand > .56 ? pines : sand > .36 ? any(mixed, mixed, pines, oaks) : any(oaks, oaks, mixed, hammock), x, z, .86 + .26 * roll(), deep); };
  for (const r of REACHES) for (const [off, from, gap] of [[42, 0, 21], [60, 0, 26], [11, 300, 25], [30, 240, 25]] as const) for (let s = Math.max(r.from + 6, from) + roll() * 12; s < 1290; s += gap * (.8 + .4 * roll()) * (1 + Math.max(0, s - 500) * .0007)) { const [, firm] = shore(r, s); stretch(firm + r.bank * (off * (1 + Math.max(0, s - 260) * .0012) + (roll() - .5) * 7), r.way * s, off > 40 ? .7 : .3); }
  for (let z = -78; z < 66; z += 19 + 6 * roll()) stretch(-372 - roll() * 9, z, .6); for (let z = -176; z < 176; z += 19 + 6 * roll()) if (Math.abs(z + 8) > 13) stretch(486 + roll() * 9, z, .6);
  // Behind the works, and behind the hill.
  for (let row = 0; row < 5; row++) { for (let z = -74; z < 62; z += GAP[row] * (.62 + .76 * roll())) spot(-331 - IN[row] * 1.2 - roll() * 3, z, row); for (let z = -168; z < 168; z += GAP[row] * (.62 + .76 * roll())) if (Math.abs(z + 8) > 7 && !(z > -48 && z < 40)) spot(436 + IN[row] * 1.2 + roll() * 3, z, row); }
  // Out in the marsh: a few palms, an oak that can swim, and whatever birds have planted.
  for (const [x, z, r] of HAMMOCKS) for (let i = 0; i < r * 1.15; i++) { const a = i * 2.39996 + r, d = r * .62 * Math.sqrt((i + .5) / (r * 1.15)), q = roll(); tree(q < .26 ? any(palm, squat) : q < .40 ? any(oak, spread) : q < .50 ? any(short, pine) : q < .66 ? cedar : q < .84 ? any(thicket, brush) : any(myrtle, wax), x + Math.cos(a) * d, z + Math.sin(a) * d, .62 + .3 * roll(), .1); }
  return n;
}
