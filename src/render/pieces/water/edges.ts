// What people and oysters have built out from the bank, far enough off that a
// post is a stroke and a tin roof is two.
import { height } from '../../land/chart.ts';
import type { Kit, Paint, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { HALF, TAU, clamp, hash, mix, tint } from '../rise/bits.ts';
import { P } from '../palette.ts';
import { PLANK, SILVER, UNDER, afar, stick, walkFar, type Afar } from './bits.ts';

const TIN: Paint = { c: 0x949a94, m: M.corrugated, vary: .07 }, REDDER: Paint = { c: 0x835d49, m: M.corrugated, vary: .1 }, CREAM = tint(P.cream, 0xd8cfb4), foot = (x: number, z: number) => Math.max(-1.8, height(x, z) - .5);
interface Private { /** On the bank, and where it ends. */ from: readonly [number, number]; to: readonly [number, number]; roof: Paint; /** A hut out at the end of it instead of only a roof. */ hut?: Paint; house?: { at: readonly [number, number, number]; h: Afar }; skiff?: number; gone?: readonly number[] }
const camp = (wall: number, roof: Paint, over: Partial<Afar> = {}): Afar => ({ w: 7.4, d: 5.8, eave: 2.9, ridge: 4.6, along: 'x', wall: { c: wall, m: M.wood, v: 2, vary: .05 }, roof, trim: CREAM, foot: 1.6, over: .5, wins: { s: [[.22, .72, 'dim'], [.76, .72, 'dark']], n: [[.5, .72, 'dark']], w: [[.5, .72, 'lit']], e: [[.3, .72, 'lit'], [.72, .72, 'dark']] }, ...over });
/** Each paid for by somebody who only wanted to sit down at the end of it. */
const OUT: readonly Private[] = [
  { from: [251.5, -119], to: [189.5, -113], roof: TIN, skiff: 0x7f9187 },
  { from: [-234.6, 104], to: [-216.5, 102], roof: REDDER, house: { at: [-238.4, 104.2, HALF], h: camp(0x8c8f83, REDDER) }, skiff: 0x9a8f73 },
  { from: [-243.5, -119], to: [-216.5, -121], roof: TIN, hut: { c: 0x7d8d8c, m: M.wood, v: 2, vary: .05 }, skiff: 0x6f8288, gone: [6] },
  { from: [-258.2, 235.6], to: [-222, 232], roof: TIN, house: { at: [-262, 236, HALF], h: camp(0xa9ab9d, TIN, { ridge: 4.9 }) } },
  { from: [233, -203], to: [178, -206], roof: REDDER, hut: { c: 0x87735c, m: M.wood, v: 2, vary: .07 }, gone: [4, 11] },
];
function dock(k: Kit, o: Private): void {
  const [ax, az] = o.from, [bx, bz] = o.to, L = Math.hypot(bx - ax, bz - az), y0 = Math.max(1.5, height(ax, az) + .15), y1 = 1.55, ry = Math.atan2(-(bz - az), bx - ax); walkFar(k, [ax, y0, az], [bx, y1, bz], { w: 1.15, rail: L > 40 ? 1 : 0, foot, gone: o.gone });
  // Local +X runs on out over the water.
  k.at(bx, 0, bz, ry, k => {
    const at = (x: number, z: number) => foot(bx + Math.cos(ry) * x + Math.sin(ry) * z, bz - Math.sin(ry) * x + Math.cos(ry) * z); k.paint(PLANK).box(4.6, .12, 4.2, 2.1, y1 - .1, 0); k.paint(SILVER); for (const x of [0, 4.2]) for (const z of [-1.95, 1.95]) stick(k, x, z, at(x, z), 4.05, .08);
    const e = 4.0, r = 5.05; if (o.hut) { const w = o.hut; k.paint(w).box(3.4, e - y1, 3.5, 2.3, y1, 0, { bottom: true, top: true }); k.paint(P.windowDark); k.quad([.59, y1 + .06, -.5], [.59, y1 + .06, .5], [.59, y1 + 2, .5], [.59, y1 + 2, -.5]); k.paint(P.window).quad([1.7, y1 + 1, 1.76], [2.7, y1 + 1, 1.76], [2.7, y1 + 1.8, 1.76], [1.7, y1 + 1.8, 1.76]).quad([2.7, y1 + 1, -1.76], [1.7, y1 + 1, -1.76], [1.7, y1 + 1.8, -1.76], [2.7, y1 + 1.8, -1.76]); }
    else { k.paint(SILVER).box(4.4, .1, .08, 2.1, y1 + .95, 1.95).box(4.4, .1, .08, 2.1, y1 + .95, -1.95).box(1.8, .06, .4, 2.0, y1 + .44, -1.5).box(.06, .44, .36, 1.3, y1, -1.5).box(.06, .44, .36, 2.7, y1, -1.5); }
    const c: readonly V3[] = [[-.45, e, 2.5], [4.65, e, 2.5], [4.65, e, -2.5], [-.45, e, -2.5]], top: readonly V3[] = [[1.5, r, 0], [2.7, r, 0]]; k.paint(o.roof).quad(c[0], c[1], top[1], top[0]).quad(c[2], c[3], top[0], top[1]).tri(c[1], c[2], top[1]).tri(c[3], c[0], top[0]); k.paint(UNDER).quad([-.45, e - .02, -2.5], [4.65, e - .02, -2.5], [4.65, e - .02, 2.5], [-.45, e - .02, 2.5]);
    // The part that goes up and down with everything else, and the way to it.
    k.paint(tint(PLANK, 0x8f8470)).box(5.2, .34, 2.1, 7.6, .02, .4); k.quad([4.3, y1 - .02, .9], [6, .37, .9], [6, .37, .1], [4.3, y1 - .02, .1]).quad([4.3, y1 - .06, .1], [6, .33, .1], [6, .33, .9], [4.3, y1 - .06, .9]); k.paint(SILVER); for (const x of [5.4, 9.9]) stick(k, x, 1.6, -2.2, 2.5, .1); k.paint(P.canvas).box(.5, .3, .34, 8.9, .36, .9, { bottom: true });
    if (o.skiff !== undefined) k.at(7.4, 0, -1.55, .05, k => { const s = o.skiff!; k.paint({ c: s, m: M.paint, vary: .05 }).skin([[-2.1, .74, .46], [-.6, .84, .44], [1.1, .7, .52], [2.2, .06, .72]].map(([x, w, y]): V3[] => [[x, y, -w], [x, -.15, -w * .8], [x, -.15, w * .8], [x, y, w]]).map(p => [...p].reverse()), { closed: false }).quad([-2.1, .46, .74], [-2.1, .46, -.74], [-2.1, -.15, -.6], [-2.1, -.15, .6]); k.paint({ c: mix(s, 0x3a352c, .6), m: M.wood }).quad([-2.05, .24, .68], [1.3, .28, .6], [1.3, .28, -.6], [-2.05, .24, -.68]); k.paint(P.black).box(.26, .62, .28, -2.25, .3, 0); });
  });
  if (o.house) { const [x, z, t] = o.house.at; k.at(x, Math.max(1.2, height(x, z)) + 1.5, z, t, k => { afar(k, o.house!.h); k.paint(SILVER); for (const a of [-3, 0, 3]) for (const b of [-2.4, 2.4]) stick(k, a, b, -2.2, 0, .13); }); }
}
/** Where the creeks come out: a bank of oysters on either hand, out of the water twice a day and nobody's before that. */
const BEDS: readonly (readonly [number, number, number])[] = [[205.6, 74, 7], [207.6, 86.5, 5], [203.4, 97, 6], [196.6, 118, 8], [191, 134, 6], [186.4, 147, 5], [188, 163, 7], [184.6, 186, 6], [182.6, 204, 5], [190, 226, 7], [203, -83, 6], [198, -96, 5], [-229.4, 62, 6], [-225.6, 82, 5], [-220.4, 118, 7], [-227.4, -84, 6], [-222, -108, 5]];
const OYSTER: Paint = { c: 0x7f786a, m: M.ground, v: 7, vary: .16 };
/** The nearest place to here where the ground is just under, and which way the water's edge runs. */
function brink(x0: number, z0: number, want: number, far = 16): { x: number; z: number; gx: number; gz: number } | null {
  for (let r = 0; r <= far; r += .5) for (let i = 0, n = Math.max(1, Math.round(r * 5)); i < n; i++) { let x = x0 + Math.cos(i / n * 6.2832) * r, z = z0 + Math.sin(i / n * 6.2832) * r; if (Math.abs(height(x, z) - want) > .13) continue; for (let q = 0; q < 3; q++) { const gx = (height(x + .5, z) - height(x - .5, z)), gz = (height(x, z + .5) - height(x, z - .5)), g2 = gx * gx + gz * gz; if (g2 < 9e-4) break; const l = Math.max(-1.5, Math.min(1.5, (want - height(x, z)) / g2)); x += gx * l; z += gz * l; } const gx = height(x + .5, z) - height(x - .5, z), gz = height(x, z + .5) - height(x, z - .5), g = Math.hypot(gx, gz); if (g < .025 || g > .9 || Math.abs(height(x, z) - want) > .08) continue; return { x, z, gx: gx / g, gz: gz / g }; }
  return null;
}
/** One lump: whoever was here first, and everybody who has grown on them. */
function lump(k: Kit, x: number, z: number, R: number, H: number, s: number, n: number): void {
  const y = height(x, z), ring = (q: number, h: number, j: number): V3 => { const i = j % n, a = i / n * TAU + s, o = R * q * (.7 + .6 * hash(i, s, q)); return [x + Math.cos(a) * o * 1.15, Math.max(y + h * (.75 + .5 * hash(i, s + 3, q)), height(x + Math.cos(a) * o * 1.15, z + Math.sin(a) * o) + h * .8), z + Math.sin(a) * o]; }, top: V3 = [x + (hash(s, 1) - .5) * R * .5, y + H, z + (hash(s, 2) - .5) * R * .5];
  for (let j = 0; j < n; j++) { k.paint(tint(OYSTER, mix(0x4a4437, 0x655e50, hash(j, s, 4)))).quad(ring(1, -.1, j + 1), ring(1, -.1, j), ring(.6, H * .74, j), ring(.6, H * .74, j + 1)); k.paint(tint(OYSTER, mix(0x5f594b, 0x80796a, hash(j, s, 5)))).tri(ring(.6, H * .74, j + 1), ring(.6, H * .74, j), top); }
}
/** Along the edge of the mud, where the tide leaves them out for half the day. */
function oysters(k: Kit): void {
  const want = -.03; for (const [i, [x0, z0, L]] of BEDS.entries()) {
    const b = brink(x0, z0, want); if (!b) continue; const near = b.x > 0 && (Math.abs(b.z) < 170 || b.z > 170 && b.z < 240), step = near ? .62 : .95, at: [number, number, number, number][] = [];
    for (const way of [-1, 1]) { let { x, z, gx, gz } = b; for (let d = way < 0 ? 0 : step; d < L / 2; d += step) { const g = Math.hypot(gx, gz) || 1; x -= gz / g * way * step; z += gx / g * way * step; for (let q = 0; q < 2; q++) { gx = height(x + .5, z) - height(x - .5, z); gz = height(x, z + .5) - height(x, z - .5); const l = clamp((want - height(x, z)) / Math.max(9e-4, gx * gx + gz * gz), -1.4, 1.4); x += gx * l; z += gz * l; } if (Math.abs(height(x, z) - want) < .12) at.push([x, z, gx / (Math.hypot(gx, gz) || 1), gz / (Math.hypot(gx, gz) || 1)]); } }
    for (const [j, [x, z, gx, gz]] of at.entries()) {
      const off = (hash(j, i) - .62) * 1.1, a = x + gx * off, c = z + gz * off, R = .42 + .4 * hash(j, i, 1), H = .07 + .08 * hash(j, i, 2) + Math.max(0, -off) * .09; lump(k, a, c, R, H, i * 13 + j, near ? 6 : 4);
      // Grown on end, the way they do, each standing on somebody.
      for (let q = 0; q < (near ? 11 : 3); q++) { const t = hash(j, i, q + 6) * TAU, o = R * (.05 + .85 * hash(j, i, q + 9)), h = (.06 + .1 * hash(j, i, q + 12)) * (near ? 1 : 1.5), w = (.022 + .026 * hash(j, i, q + 15)) * (near ? 1 : 1.8), X = a + Math.cos(t) * o, Z = c + Math.sin(t) * o, Y = height(a, c) + H * (.9 - .75 * o / R) - .01, l = .05 * Math.cos(t * 3), m = .05 * Math.sin(t * 3), p: V3 = [X - Math.sin(t) * w, Y, Z + Math.cos(t) * w], r: V3 = [X + Math.sin(t) * w, Y, Z - Math.cos(t) * w], u: V3 = [X + l, Y + h, Z + m]; k.paint(tint(OYSTER, mix(0x6f6858, 0xb9b19d, hash(j, q, 3) ** 1.6))).tri(p, r, u).tri(r, p, u); }
    }
  }
}
/** Good places to stand in, up to the shins, and not be spoken to. A bird walks from the one to the other and back. */
const STAND: readonly (readonly [number, number])[] = [[208.5, 80], [206, 92], [200, 108], [194.5, 126], [188, 140], [185, 170], [181.5, 198], [184, 214], [196, 192], [205, 178], [192, 236], [206, 258], [204, -88], [200, -100], [196, -116], [-231, 58], [-228.5, 72], [-224.5, 92], [-219.5, 112], [-218.5, 132], [-228, -78], [-223.5, -100], [-219.5, -126]];
function waders(k: Kit): void {
  let n = 0; for (const [i, [x, z]] of STAND.entries()) { const a = brink(x, z, -.2 + .1 * hash(i, 6)); if (!a) continue; const s = hash(i, 8) < .5 ? -1 : 1, l = 1.9 + 1.6 * hash(i, 9), b = brink(a.x - a.gz * s * l, a.z + a.gx * s * l, height(a.x, a.z), 1.5); const to = b && Math.hypot(b.x - a.x, b.z - a.z) > .8 ? b : { x: a.x - a.gz * s * .9, z: a.z + a.gx * s * .9 }; k.anchor(`wade.${n}`, a.x, height(a.x, a.z), a.z).anchor(`wade.${n}.to`, to.x, height(to.x, to.z), to.z); n++; }
}
export function edges(k: Kit): void { for (const o of OUT) dock(k, o); oysters(k); waders(k); }
