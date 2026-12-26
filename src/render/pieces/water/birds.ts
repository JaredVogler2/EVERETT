// Everybody who fishes here without a license. Each is made to be seen in
// numbers from a boat, so there is as little of any one of them as will do.
import type { Kit, Mesh, Paint, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { TAU, bench } from '../rise/bits.ts';
import type { Opt } from './bits.ts';

/** A body, drawn round a spine: x, y, half as wide, half as high. */
function loft(k: Kit, rows: readonly (readonly [number, number, number, number])[], seg: number, paint?: (row: number, up: number) => Paint): void { k.skin(rows.map(([x, y, w, h]) => Array.from({ length: seg }, (_, i): V3 => { const a = -i / seg * TAU; return [x, y - Math.cos(a) * h, Math.sin(a) * w]; })), { caps: true, ...(paint ? { paint: (r: number, c: number) => paint(r, -Math.cos((c + .5) / seg * TAU)) } : {}) }); }
const SNOW: Paint = { c: 0xf1efe6, m: M.skin, vary: .025 }, LEG: Paint = { c: 0x2c2d29, m: M.skin, vary: .04 };
/** An egret up to the shoulders, feet at the origin, facing +X. The rest of it is on a hinge. */
export function egret(): Mesh {
  const k = bench(5560); k.paint(LEG); for (const [z, x] of [[-.034, .05], [.036, -.07]] as const) k.tube([[-.02, .6, z], [x - .05, .33, z], [x, -.06, z]], .0095, 3, false);
  loft(k.paint(SNOW), [[-.35, .49, .012, .012], [-.21, .555, .052, .045], [-.05, .63, .078, .08], [.08, .69, .066, .078], [.18, .75, .028, .036]], 7); for (const s of [-1, 1]) k.sheet([-.1, .66, s * .05], [-.12, .6, s * .078], [-.4, .43, s * .02], [-.38, .47, s * .01]); return k.build();
}
/** The part of it that does the work. */
export function egretNeck(): Mesh {
  const k = bench(5561); k.paint(SNOW).tube([[-.05, -.03, 0], [.07, .03, 0], [.1, .12, 0], [.045, .21, 0], [0, .3, 0], [.03, .39, 0], [.085, .43, 0]], t => .031 - .015 * Math.min(1, t * 1.4), 5, false); loft(k, [[.05, .43, .01, .01], [.095, .437, .022, .02], [.15, .431, .013, .012]], 5); loft(k.paint({ c: 0xd8a83a, m: M.paint, vary: .03 }), [[.146, .431, .011, .011], [.29, .414, .0025, .0025]], 4); return k.build();
}
const COAT: Paint = { c: 0x7a6f60, m: M.skin, vary: .07 }, UNDERNEATH: Paint = { c: 0x4b4339, m: M.skin, vary: .05 }, NAPE: Paint = { c: 0xd9d0ba, m: M.skin, vary: .04 }, CROWN: Paint = { c: 0xe4d59e, m: M.skin, vary: .03 }, BILL: Paint = { c: 0x93866f, m: M.paint, vary: .05 };
/** On a post, with its chin on its chest. */
export function pelican(opt: Opt = {}): Mesh {
  if (opt.up) return aloft(); const k = bench(5562); k.paint(LEG); for (const s of [-1, 1]) k.box(.05, .1, .05, .02, 0, s * .055, { bottom: true });
  loft(k, [[-.37, .13, .035, .015], [-.22, .2, .1, .08], [-.02, .29, .135, .13], [.12, .38, .11, .12], [.2, .47, .065, .08]], 8, (_, up) => up < -.4 ? UNDERNEATH : COAT); k.paint(NAPE).tube([[.17, .44, 0], [.265, .56, 0], [.215, .68, 0], [.2, .77, 0], [.25, .84, 0]], t => .062 - .028 * t, 6, false); loft(k.paint(CROWN), [[.19, .85, .02, .02], [.265, .855, .044, .042], [.34, .835, .028, .028]], 6);
  k.paint(BILL).tube([[.33, .835, 0], [.43, .7, 0], [.505, .53, 0]], t => .03 - .02 * t, 4, false); k.paint(UNDERNEATH).sheet([-.2, .24, .1], [-.25, .2, .1], [-.48, .06, .02], [-.46, .1, .01]).sheet([-.2, .24, -.1], [-.25, .2, -.1], [-.48, .06, -.02], [-.46, .1, -.01]); return k.build();
}
/** The same person in the air, where all of it turns out to have been for something. */
function aloft(): Mesh {
  const k = bench(5563); loft(k, [[-.46, .01, .07, .008], [-.3, .0, .075, .05], [-.02, -.01, .11, .1], [.18, .02, .085, .085], [.29, .075, .06, .065]], 7, (_, up) => up < -.3 ? UNDERNEATH : COAT); loft(k.paint(CROWN), [[.25, .1, .03, .03], [.33, .115, .046, .045], [.41, .1, .03, .028]], 6); loft(k.paint(BILL), [[.4, .095, .026, .026], [.58, .07, .02, .024], [.8, .045, .004, .004]], 4); return k.build();
}
/** Both wings, held out. Made very nearly flat, so that pulling it up and down by the middle is a wingbeat. */
export function pelicanWings(): Mesh {
  const k = bench(5564), at: readonly (readonly [number, number, number, number])[] = [[.05, 0, .19, -.17], [.42, .055, .22, -.14], [.8, .07, .1, -.15], [1.08, .05, -.14, -.22]]; for (const s of [-1, 1]) for (let i = 0; i + 1 < at.length; i++) { const [z0, y0, a0, b0] = at[i], [z1, y1, a1, b1] = at[i + 1], m0 = a0 + (b0 - a0) * .52, m1 = a1 + (b1 - a1) * .5; k.paint(i === 2 ? UNDERNEATH : COAT).sheet([a0, y0, s * z0], [a1, y1, s * z1], [m1, y1 + .006, s * z1], [m0, y0 + .01, s * z0]); k.paint({ c: 0x2f2b26, m: M.skin, vary: .04 }).sheet([m0, y0 + .01, s * z0], [m1, y1 + .006, s * z1], [b1, y1 - .006, s * z1], [b0, y0 - .008, s * z0]); } return k.build();
}
