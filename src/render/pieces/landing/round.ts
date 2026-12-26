// Corners that have been turned, and the looking glass in the bus, which has
// four of them. By itself in a small file because the game hangs the glass while
// the workshop makes the frame, and only the workshop needs all the rest.
import type { V2, V3 } from '../../kit.ts';

const HALF = Math.PI / 2;
/** The way round something with its corners turned, from the middle of its foot to the right, and which way is out of it all along. */
export type Loop = { p: V2; o: V2; corner: number }[];
export function turned(x0: number, y0: number, x1: number, y1: number, r: number, seg = 5): Loop {
  const out: Loop = [{ p: [(x0 + x1) / 2, y0], o: [0, -1], corner: -1 }];
  ([[x1 - r, y0 + r, -HALF], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, HALF], [x0 + r, y0 + r, Math.PI]] as const).forEach(([x, y, a], corner) => { for (let i = 0; i <= seg; i++) { const t = a + HALF * i / seg, c = Math.cos(t), s = Math.sin(t); out.push({ p: [x + c * r, y + s * r], o: [c, s], corner: i > 0 && i < seg ? (corner + 1) % 4 : -1 }); } });
  out.push(out[0]); return out;
}
/** Where the driver's eyes are. */
const EYE: V3 = [.88, 1.982, -.52];
/** Where it hangs. It is set for the driver's eye, and a little round, the way a bus wants it: everybody on her ten seats is in it, and she is in it for them. */
export const MIRROR = (() => { const w = .48, h = .14, loop = turned(-w / 2, -h / 2, w / 2, h / 2, .034, 5); return { at: [1.36, 2.09, -.1] as V3, turn: -HALF - .285, tip: .150, w, h, loop, /** What of it is glass, and how round that is: one over the way to where things come together. */ edge: loop.slice(0, -1).map(({ p }) => p), bulge: 1 }; })();
/** The way a flat glass has to face for somebody to see one thing in the middle of it. */
const facing = (at: V3, what: V3): { at: V3; turn: number; tip: number } => { const to = (p: V3) => { const d = [p[0] - at[0], p[1] - at[1], p[2] - at[2]], l = Math.hypot(...d); return d.map(v => v / l); }, a = to(EYE), b = to(what), n = a.map((v, i) => v + b[i]); return { at, turn: Math.atan2(n[0], n[2]), tip: -Math.asin(n[1] / Math.hypot(...n)) }; };
/** The two outside, on stalks in front of the posts so that she can see them through the glass: her side, and the door's. Hers has the road in it. Where she stands of an evening the other has the bottom of the Rise. */
export const WINGS = [facing([1.90, 1.90, -1.16], [-20, 2.2, -3.6]), facing([2.04, 1.81, .985], [-21.24, 4.65, 6.35])], WING = .115;
export const WINGED: V2[] = Array.from({ length: 44 }, (_, i) => [Math.cos(i / 22 * Math.PI) * WING, Math.sin(i / 22 * Math.PI) * WING]);
