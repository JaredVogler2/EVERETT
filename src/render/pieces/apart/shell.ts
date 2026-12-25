// The outside of a room that is only ever seen from the inside. It is there to
// keep the sun out of the corners: a lid well above the ceiling, a rim to stop
// light coming in underneath it, and a second skin beyond the plaster.
import type { Kit, Paint } from '../../kit.ts';
import { plain } from '../rise/bits.ts';
import { holes, side, span, type Box, type Gap } from '../rise/rooms.ts';

export function shell(k: Kit, b: Box, h: number, gaps: readonly Gap[], paint: Paint) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, up = 0.34; k.openSky(1).noGround();
  for (const s of ['w', 'e', 'n', 's'] as const) {
    side(k, b, s, 0, false, (k, L) => plain(k, paint, L, -0.2, h + up, holes(b, gaps, s))); side(k, b, s, 0, true, (k, L) => { plain(k, paint, L, -0.2, h + up, holes(b, gaps, s, true), { z: 0.004 }); });
    k.paint(paint); side(k, b, s, 0, false, k => k.box(span(b, s) + 0.3, up, 0.15, span(b, s) / 2, h + 0.016, 0.01));
  }
  k.paint(paint).box(w + 0.5, 0.14, d + 0.5, x, h + up, z); k.box(w + 0.1, 0.12, d + 0.1, x, -0.32, z); k.openSky(0.35);
}
