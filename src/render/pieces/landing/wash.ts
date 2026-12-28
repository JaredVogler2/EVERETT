// The short rail outside the rooms. A folded bath towel and, if
// somebody shares the rooms, the striped one alongside. No hinge,
// light or witness is inferred from who lives here.
import { M, type Kit, type V3 } from '../../kit.ts';
import { shade } from '../../land/spread.ts';
import { BAIT as B } from './plan.ts';

export function towels(k: Kit, n: number, far = false) {
  if (!n) return;
  const x = B.stair.x0 + (far ? 0 : .03), y = B.floor + (far ? .995 : 1.08);
  k.seeded(197, k => {
    for (let i = 0; i < n; i++) {
      const from = B.stair.z1 - (i ? .86 : .1), w = i ? .57 : .68, h = i ? .69 : .88;
      const body = i ? 0xe2bc78 : 0x247480, stripe = i ? 0x87382d : 0xf1dca8;
      const cols = far ? 1 : 13;
      const folds = (u: number, fall: number) => Math.sin(17 * u + .31 * fall + i) + .66 * Math.sin(8 * u);
      // From the inside hem up and over both shoulders of the rail,
      // then back down. Folds deepen away from it. No sheet floats
      // between the landing and the flight of stairs.
      const edge = (u: number, side: number, fall: number): V3 => {
        const ripple = .023 * folds(u, fall);
        const hem = h + (u - .5) * (i ? -.052 : .044) + ripple * .36;
        return [x + side * (.052 + (.047 + ripple) * fall), y - fall * hem, from - u * w + .012 * fall * (u - i)];
      };
      const strip = (side: number, lo: number, hi: number, c: number) => {
        for (let j = 0; j < cols; j++) {
          const a = j / cols, b = (j + 1) / cols;
          const l = side < 0 ? a : b, r = side < 0 ? b : a;
          // In the hollows of the folds less sky reaches the yarn.
          const hollow = far ? 0 : Math.max(0, .5 - folds((a + b) / 2, hi) * .3) * .26;
          k.paint({ c: shade(c, 0x241a18, hollow), m: M.cloth, v: 2, vary: .012 });
          k.quad(edge(l, side, lo), edge(r, side, lo), edge(r, side, hi), edge(l, side, hi));
        }
      };
      if (!far) {
        strip(1, 0, .58, body);
        k.paint({ c: body, m: M.cloth, v: 2 }).quad(edge(0, 1, 0), edge(1, 1, 0), edge(1, -1, 0), edge(0, -1, 0));
      }
      strip(-1, 0, .78, body);
      strip(-1, .78, .85, stripe);
      if (far) strip(-1, .85, 1, body);
      else {
        strip(-1, .85, .89, body);
        strip(-1, .89, .912, stripe);
        strip(-1, .912, 1, body);
      }
    }
  });
}
