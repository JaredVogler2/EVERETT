// One good live oak, two palms that have been leaning on the same wind for
// forty years, and the small green things that turn up without being asked.
import { LAND } from '../../../core/places.ts';
import type { Kit, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { P } from '../palette.ts';
import { GREEN, liveOak, sabal, scrub, tuft } from '../grow.ts';

/** There is a gap in the crown, cut and kept open so that the lanterns can be seen from one porch up the hill. */
const PORCH: V3 = [279.4, 8.9, -10.9], RAIL: V3 = [LAND.rail.x, 3.15, -7];
export function gap(q: V3): boolean { const t = Math.min(1, Math.max(0, (q[0] - PORCH[0]) / (RAIL[0] - PORCH[0]))), y = q[1] - PORCH[1] - (RAIL[1] - PORCH[1]) * t, z = q[2] - PORCH[2] - (RAIL[2] - PORCH[2]) * t; return Math.hypot(y > 0 ? y * .82 : y, z * .9) < 1.4; }

/** Low, wide and older than the pier. Limbs come down to where a child can reach them. The tree across the river is the same tree, seen from there. */
export function oak(k: Kit, x: number, y: number, z: number, clear: (p: V3) => boolean = () => true, far = false) {
  const boughs = liveOak(k, x, y, z, { r: 7.6, h: 9.6, girth: .62, fork: 2.1, seed: 11, moss: .8, low: .36, lean: [.12, -.05], fine: far ? .3 : 1, clear: p => clear(p) && !gap([x + p[0], y + p[1], z + p[2]]) }); if (far) return;
  // A rope with a knot, hung by somebody's cousin, off the first limb that would take it. The bark is polished above it.
  const fit = (b: (typeof boughs)[number]) => Math.abs(b.at[1] - 3.7) + Math.abs(Math.hypot(b.at[0], b.at[2]) - 3.7) * .8 + (b.at[0] > -.5 || b.at[2] > 1.5 ? 6 : 0) + Math.abs(b.along[1]) * 2 + (b.r < .09 ? 4 : 0), b = boughs.reduce((p, q) => fit(q) < fit(p) ? q : p), s: V3 = [x + b.at[0], y + b.at[1], z + b.at[2]];
  k.paint(P.rope).tube([s, [s[0] + 0.02, y + 2.6, s[2]], [s[0] - 0.01, y + 0.95, s[2] + 0.02]], 0.019, 6, false).ball(0.075, 0.07, 0.075, s[0], y + 0.92, s[2] + 0.02, 9, 6); k.tube([[s[0], y + 0.86, s[2] + 0.02], [s[0] + 0.02, y + 0.62, s[2] + 0.03]], t => 0.02 + t * 0.03, 6);
  k.paint({ ...P.rope, c: 0x8a7a58 }).push().move(...s).turn(Math.atan2(-b.along[2], b.along[0]) + Math.PI / 2).torus(b.r * 1.08, 0.022, 0, 0, 0, 14, 5).torus(b.r * 1.06, 0.02, 0, 0, 0.045, 14, 5).pop();
  k.anchor('oak.swing', s[0], y + 0.95, s[2]);
}
/** Cabbage palms. `lean` is how far the crown has wandered from the foot, along x and z. */
export function palmFar(k: Kit, x: number, y: number, z: number, h: number, lean: [number, number]) { sabal(k, x, y, z, { h, seed: Math.round(h * 100), lean, fine: .4, fronds: 18, dead: 3, girth: .2 }); }
export function palm(k: Kit, x: number, y: number, z: number, h: number, lean: [number, number], fronds = 17) { sabal(k, x, y, z, { h, seed: Math.round(h * 100), lean, fronds: Math.round(fronds * 1.5), girth: .19 }); }
/** Palmetto: the same idea without the trunk. */
export function palmetto(k: Kit, x: number, y: number, z: number, s = 1, n = 7) { scrub(k, x, y, z, s, Math.round(n * 2.2), Math.round(k.rand() * 9999)); }
/** Cordgrass at the edge of the mud. */
export function reeds(k: Kit, x: number, y: number, z: number, h: number, n = 5) { tuft(k, x, y, z, h * 1.25, n > 3 ? 3 : 2, k.rand() < .6 ? GREEN.cord : { ...GREEN.cord, c: 0x8f9448 }, .42 + h * .35); }
export { potted } from '../grow.ts';
