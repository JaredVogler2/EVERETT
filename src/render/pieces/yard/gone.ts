// What comes when nobody does. Weeds in the joints first, then along the foot
// of every wall, then wax myrtle in front of doors that don't open any more,
// creeper up the corner the rain comes off, and in the end pines. And the
// other way about: what stands around in a yard where people are at work.
import { type Kit, type Paint, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import { GREEN, bush, dice, heap, loblolly, myrtle, tuft } from '../grow.ts';
import { P } from '../palette.ts';
import { Q, bicycle, crate, tint } from './bits.ts';
import { H, Y } from './plan.ts';

const GX = LAND.gate, ease = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const VINE: Paint = { ...GREEN.oak, c: 0x3a5330 }, DRY: Paint = { ...GREEN.weed, c: 0x8a8152 }, leafed = (r: number): Paint => r < .10 ? { ...VINE, c: 0x5f6236 } : r < .45 ? { ...VINE, c: 0x455f34 } : VINE;

/** Up a wall that looks east, from the foot, strand by strand. `z0` to `z1` along it, as high as `top` in the middle of that. */
export function creeper(k: Kit, x: number, y: number, z0: number, z1: number, top: number, seed: number): void {
  const roll = dice(seed), wide = z1 - z0, n = Math.max(3, Math.round(wide * 2.8)); for (let i = 0; i < n; i++) {
    let z = z0 + wide * (i + .2 + .6 * roll()) / n, h = 0, lean = (roll() - .5) * .5; const f = (z - z0) / wide, high = top * (.45 + .55 * Math.sin(Math.PI * Math.min(1, Math.max(0, .12 + .76 * f)))) * (.66 + .5 * roll());
    while (h < high) {
      const l = .22 + .11 * roll(), side = roll() < .5 ? -1 : 1, a = lean + side * (.35 + .5 * roll()), v: V3 = [.10 + .16 * roll(), Math.cos(a), Math.sin(a)], s: V3 = [0, -Math.sin(a), Math.cos(a)], thin = h / high;
      k.paint(leafed(roll())).spray([x + .015 + .05 * roll(), y + h - l * .3, z - v[2] * l * .3], v, s, l, l * .96, { out: [1, .15, 0], dim: .42 + .2 * roll(), tip: .8, rows: 1, droop: .10, flip: roll() < .5 });
      if (roll() > .30 + thin * .45) k.spray([x + .03 + .08 * roll(), y + h - l * .2 + .1, z + side * .13], [.25, -.6, side * .5], [0, side * .5, .6], l * .9, l * .85, { out: [1, .1, 0], dim: .36, tip: .75, rows: 1, droop: .16, flip: roll() < .5 });
      h += l * (.42 + .2 * roll()); lean = Math.max(-.7, Math.min(.7, lean + (roll() - .5) * .5)); z += Math.sin(lean) * l * .5;
    }
  }
}
/** Along something level that it has got to the top of. A few shoots feel about for more to climb, and the rest let themselves down on this side. */
function trailing(k: Kit, x: number, y: number, z0: number, z1: number, seed: number, long = .5): void {
  const roll = dice(seed), n = Math.round(Math.abs(z1 - z0) * 7); for (let i = 0; i < n; i++) {
    let z = z0 + (z1 - z0) * (i + roll()) / n, lean = (roll() - .5) * .8; const off = x + .02 + .09 * roll(), far = long * (.3 + 1.6 * roll() * roll());
    if (roll() < .34) { const l = .2 + .14 * roll(), a = (roll() - .5) * 1.2; k.paint(leafed(roll())).spray([off - .03, y - .05, z], [.1, .9, a], [0, -a, 1], l, l * .9, { out: [.6, .8, 0], dim: .5, tip: .95, rows: 1, droop: .15, flip: roll() < .5 }); }
    for (let d = -.05; d < far;) { const l = (.21 + .11 * roll()) * (d > far * .6 ? .82 : 1); k.paint(leafed(roll())).spray([off + .05 * roll(), y - d, z], [.12, -.96, lean], [0, lean, 1], l, l * .88, { out: [1, .3, 0], dim: .38 + .26 * roll(), tip: .8, rows: 1, droop: .12, flip: roll() < .5 }); d += l * .6; z += lean * l * .5; lean = lean * .5 + (roll() - .5) * .5; }
  }
}
/** The front of the big shed and the slabs before it. The way from the gate to the small door stays walkable: somebody always goes and looks. */
export function regrown(k: Kit, years: number): void {
  const X = H.x1, roll = dice(77), tall = ease((years + 1.5) / 7), open = (x: number, z: number) => Math.abs(z - (x < -266 ? 2.6 : 0)) > 1.5;
  // The slabs are three meters by three. Everything starts in the joints.
  for (let i = 0; i < Math.min(300, 60 + years * 26); i++) {
    const foot = i % 3 === 0, joint = i % 3 === 1; let x = foot ? X + .16 + roll() * roll() * (.5 + tall) : X + .6 + roll() * (GX - X - 1), z = -34 + roll() * 43; if (joint) x = X + Math.round((x - X) / 3) * 3 + (roll() - .5) * .16; else if (!foot) z = Math.round(z / 3) * 3 + (roll() - .5) * .16; if (!open(x, z)) continue;
    const h = (foot ? .26 : .16) + roll() * roll() * (.2 + tall * (foot ? 1.5 : 1.1)); tuft(k, x, Y, z, h, h > .34 ? 3 : 2, roll() < .3 ? DRY : roll() < .3 ? { ...GREEN.weed, c: 0x6d7a42 } : GREEN.weed, h * (.7 + .5 * roll()));
  }
  // Doors that have not been opened for longer than this bush has been alive.
  for (const [i, [x, z, w, first]] of ([[X + 1.0, -20.6, 1.0, 1.5], [X + .9, -32.6, 1.3, 2.5], [X + 1.1, -11.6, .9, 4], [X + .9, 6.6, 1.1, 1.5], [-263.2, -17.0, .8, 5], [-258.4, -12.6, .9, 5], [-261.4, -30.6, 1.2, 4], [X + 1.2, -25.8, .8, 7], [-265.6, -8.8, .7, 8]] as const).entries()) {
    const g = ease((years - first) / 11); if (g <= .02) continue; if (i % 3 === 0) myrtle(k, x, Y, z, { h: .8 + 3.1 * g, r: (.4 + 1.1 * g) * w, seed: 90 + i, leaf: 0x55693f, stems: 4, fine: .9 }); else bush(k, x, Y, z, { r: (.36 + 1.1 * g) * w, h: .6 + 2.3 * g * w, seed: 90 + i, leaf: { ...GREEN.shrub, c: i % 2 ? 0x55693f : 0x64733f } });
  }
  // Pines sow themselves wherever there is sand and nobody with a mower.
  for (const [x, z, first, s] of [[-259.6, -27.4, 6, 31], [-262.4, -33.0, 8, 32], [-257.2, -16.2, 11, 33]] as const) { const h = Math.min(12, (years - first) * .85); if (h > .8) loblolly(k, x, Y, z, { h, seed: s, fine: .55 }); }
  if (years >= 2) { const g = ease((years - 1) / 15); creeper(k, X + .1, Y, H.z1 - .6 - 8.5 * g, H.z1 - .1, 1.4 + 5.2 * g, 41); if (years >= 7) creeper(k, X + .1, Y, H.z0 + .1, H.z0 + 1.2 + 4 * g, 1 + 4.6 * g, 43); }
}
/** The gate and the fence. */
export function swallowed(k: Kit, years: number): void {
  const roll = dice(78), g = ease((years - 1) / 13); for (let i = 0; i < Math.min(150, 40 + years * 13); i++) { const z = -15 + roll() * 27, h = .18 + roll() * roll() * (.2 + 1.2 * ease((years + 1.5) / 7)), gate = Math.abs(z) < 3.4; if (gate && Math.abs(z + 3.9) < .8) continue; tuft(k, GX + (roll() - .5) * (gate ? 1.1 : .8), Y, z, gate ? h * .8 : h, h > .34 ? 3 : 2, roll() < .3 ? DRY : GREEN.weed, h * .9); }
  if (g <= 0) return; trailing(k, GX + .16, Y + 3.62, 3.6 - 5.2 * g, 3.9, 12, .3 + .5 * g); creeper(k, GX + .17, Y, 3.3, 3.8, 1.2 + 2.6 * g, 13);
  for (const [z, w, first] of [[-9.6, 1.5, 3], [7.4, 1.9, 2], [-13.6, 1.2, 6], [13.5, 2.2, 4]] as const) { const q = ease((years - first) / 10); if (q > .05) { heap(k, GX + .14, Y + .75 + .35 * q, z, .3 + .22 * q, .5 + .55 * q, w * (.4 + .6 * q), VINE, { size: .31, dark: .34 }); trailing(k, GX + .2, Y + 1.5, z - w * q, z + w * q, Math.round(z * 7 + 200), .45); } }
}
/** So many bays at work, so many people who came on something. */
export function atWork(k: Kit, bays: number): void {
  const n = Math.min(7, bays * 2); for (let i = 0; i < n; i++) k.at(GX - .36 - (i % 2) * .05, Y, -11.0 - i * .52, Math.PI / 2 + (i % 3 - 1) * .05, k => bicycle(k, [P.navy, P.oxblood, P.sage, P.teal, P.cream, P.black, P.mustard][i], i % 3 === 1));
  if (bays >= 2) for (const [x, z, a, w, h, m] of [[-266.2, -10.6, .1, 1.1, .8, 2], [-267.8, -11.2, -.08, .9, .9, 1], ...(bays >= 4 ? [[-265.0, -12.0, .3, 1.3, .7, 2]] : [])] as const) k.at(x, Y, z, a, k => { k.paint(tint(P.pale, 0xa58a63, 1)); for (const s of [-1, 0, 1]) k.box(.1, .1, w + .1, s * w * .45, 0, 0); for (let i = 0; i < 5; i++) k.box(w + .16, .022, .13, 0, .1, (i - 2) * w * .22); for (let j = 0; j < m; j++) { k.push().move((j ? .06 : 0), .125 + j * h, 0).turn(j * .12); crate(k, w * .9, w * .85, h, j ? P.pale : tint(P.pale, 0x9f8258, 1)); k.pop(); } k.solid(w, w, 0, 0, 0, .2 + h * m); });
}
