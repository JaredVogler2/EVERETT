// Cordgrass: the thing itself. It stands on the marsh as tall as a child along
// the creeks and hardly to the knee between them, all of it leaning the way the
// wind has been, green in July, gold in October and the color of rope by February.
import type { Kit, V3 } from '../kit.ts';
import { GREEN, dice } from '../pieces/grow.ts';
import { height, noise, REACHES, shore } from './chart.ts';
import { away, tall } from './lay.ts';

const mix = (a: number, b: number, t: number): number => { let o = 0; for (const s of [16, 8, 0]) { const p = a >> s & 255, q = b >> s & 255; o |= Math.round(p + (q - p) * t) << s; } return o; }, clamp = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v;
export function grass(k: Kit, fine = 1): number {
  const roll = dice(4242); let n = 0;
  for (const r of REACHES) for (let s = r.from + 1; s < 380;) {
    const d = s - 52, step = (d < 60 ? 1.35 : d < 150 ? 1.35 + (d - 60) * .011 : 2.35 + (d - 150) * .020) / Math.sqrt(fine), [a, b] = shore(r, s), x0 = Math.min(a, b) - 6, x1 = Math.max(a, b) + 4;
    for (let x = x0; x < x1; x += step) {
      const px = x + roll() * step, pz = r.way * (s + roll() * step), h = height(px, pz); if (h < .04 || h > 1.25) continue; const far = away(px, pz), t = tall(px, pz, h) * (1 - .6 * clamp((far - 190) / 120)); if (t < .2) continue;
      // Black rush higher up, where the tide only comes on a full moon: gray, stiff, and sharp enough to remember.
      const rush = h > .62, g = noise(px * .031, pz * .031 + 4), high = t * (.84 + .36 * roll()), w = step * (1.9 + .8 * roll()), tile = w / (high * 1.05), u = roll(), near = far < 90, cols = near ? 3 : 2;
      // Where the ground falls to the water it grows in a line along the edge, and everywhere else any way it likes.
      const gx = height(px + 1, pz) - height(px - 1, pz), gz = height(px, pz + 1) - height(px, pz - 1), fall = Math.hypot(gx, gz), yaw = fall > .12 ? Math.atan2(gx, gz) + (roll() - .5) * .7 : roll() * Math.PI, c = Math.cos(yaw), q = Math.sin(yaw);
      k.paint(rush ? { ...GREEN.cord, c: mix(0x7d7759, 0x6a6b4d, g), vary: .05, wind: .16 } : { ...GREEN.cord, c: mix(mix(0xa79c62, 0x8d9156, g), 0x7c8a4e, clamp((t - .75) * 1.1)), vary: .05, wind: .30 });
      // A clump stands on whatever the ground does under it, and at either end there is less of it.
      const e = [q * .32 + .05, 1, c * .32] as V3, bend = (roll() - .5) * .5;
      k.net(1, cols, (row, i) => { const v = i / cols, o = (v - .5) * w, bow = i && i < cols ? 1 : cols > 2 ? .62 : .8, off = bend * (1 - Math.abs(v * 2 - 1)), X = px + c * o + q * off, Z = pz - q * o + c * off, y = high * bow, lean = row * y * .12; return { p: [X + lean, height(X, Z) - .06 + row * y, Z + lean * .4], n: e, u: u + v * tile, v: row, dim: row ? 1 : .36, wind: row ? 1 : .15, thin: i && i < cols ? 0 : .8 }; }); n++;
    }
    s += step;
  }
  return n;
}
