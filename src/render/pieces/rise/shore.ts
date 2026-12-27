// Everything the town doesn't own. Marsh that is sea twice a day, a railway on a
// bank, two chimneys that belong to somebody else, and air.
import { bed, dry, height, railAt, ROAD, trestle } from '../../land/chart.ts';
import { forest } from '../../land/forest.ts';
import { grass } from '../../land/grass.ts';
import { lay } from '../../land/lay.ts';
import { nursery } from '../../land/nursery.ts';
import { Kit, M, weld, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { scrub } from '../grow.ts';
import { P } from '../palette.ts';
import { afar, stick, walkFar } from '../water/bits.ts';
import { rank } from '../water/dock.ts';
import { bench, HALF, hash, lerp, TAU, tint } from './bits.ts';

// ---- what people left out here
function things(k: Kit) {
  const RUST = tint(P.iron9, 0x7d5f4c), PLANK: Paint = { c: 0x7c7263, m: M.wood, vary: 0.08 };
  // The road down to Marsh Row, and on past it to the station.
  k.paint(tint(P.road, 0x5d5752)); const road: V3[] = ROAD.map(([x, z], i): V3 => [x, i < 6 ? 2.2 : dry(x, z) + .12, z]); for (let i = 0; i + 1 < road.length; i++) { const [a, b] = [road[i], road[i + 1]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), ox = -(b[2] - a[2]) / l * 2.9, oz = (b[0] - a[0]) / l * 2.9; k.quad([a[0] + ox, a[1], a[2] + oz], [b[0] + ox, b[1], b[2] + oz], [b[0] - ox, b[1], b[2] - oz], [a[0] - ox, a[1], a[2] - oz]); }
  // A duck blind, with its walk. Nobody admits to it.
  walkFar(k, [203.4, 1.05, -165.8], [246, 1.05, -166.6], { w: .85, foot: (x, z) => height(x, z) - .4, gone: [4, 5], every: 3.4 }); k.at(201, 0, -166, .12, k => {
    k.paint(PLANK).box(3.6, .12, 2.5, 0, .98, 0); for (const x of [-1.6, 1.6]) for (const z of [-1.1, 1.1]) stick(k, x, z, height(201, -166) - .5, 1, .08); k.paint({ c: 0x6b6148, m: M.wood, v: 2, vary: .08 }).box(3.5, 1.25, .06, 0, 1.1, -1.2, { bottom: true }).box(.06, 1.25, 2.4, -1.72, 1.1, 0, { bottom: true }).box(.06, 1.25, 1.5, 1.72, 1.1, -.45, { bottom: true }).box(3.5, .8, .06, 0, 1.1, 1.2, { bottom: true }); k.quad([-1.95, 2.3, .35], [1.95, 2.3, .35], [1.95, 2.62, -1.4], [-1.95, 2.62, -1.4]).quad([-1.95, 2.28, -1.4], [1.95, 2.28, -1.4], [1.95, 2.26, .35], [-1.95, 2.26, .35]);
    // Brush, tied on a sheaf at a time by somebody in the dark.
    for (let i = 0; i < 88; i++) { const a = i % 4, u = Math.floor(hash(i, 1) * 9) / 9 + .05 * hash(i, 6), x = a < 2 ? (u * 2 - .95) * 1.78 : a === 2 ? -1.8 : 1.8, z = a === 0 ? 1.27 : a === 1 ? -1.27 : (u * 2 - .95) * 1.2, h = .8 + 1.15 * hash(i, 2), l = (hash(i, 3) - .5) * .55, w = .022 + .03 * hash(i, 4), t = a < 2 ? 0 : HALF, c = Math.cos(t), q = Math.sin(t); k.paint({ c: [0x6d6a45, 0x5b5f3c, 0x80744c, 0x565234][Math.floor(hash(i, 5) * 4)], m: M.leaf, vary: .1, wind: .12 }).sheet([x - c * w, .7, z - q * w], [x + c * w, .7, z + q * w], [x + c * (l + w * .7), .95 + h * .7, z + q * (l + w * .7)], [x + c * (l - w * .7), .95 + h * .7, z + q * (l - w * .7)]); k.tri([x + c * (l - w * .7), .95 + h * .7, z + q * l], [x + c * (l + w * .7), .95 + h * .7, z + q * l], [x + c * l * 1.7, .95 + h, z + q * l * 1.7]).tri([x + c * (l + w * .7), .95 + h * .7, z + q * l], [x + c * (l - w * .7), .95 + h * .7, z + q * l], [x + c * l * 1.7, .95 + h, z + q * l * 1.7]); }
  });
  // Two bushes by the shrimp dock that nobody has the heart to cut, or the time.
  for (const [x, z] of [[230.8, 66.5], [229.6, 77.6]] as const) scrub(k, x, height(x, z), z, 1.3, 3, Math.round(x + z));
  rank(k);
  // The coal stage. It held up a whole railway once, and it still thinks it might.
  k.at(-226, 0, 164, 0.1, k => { k.paint(tint(P.timber, 0x54483d)); for (let i = 0; i < 4; i++) for (const z of [-2.6, 2.6]) k.beam([i * 5 - 14, -1.6, z * 1.25], [i * 5 - 14, 8.4, z], 0.42); for (const y of [4, 8.4]) for (const z of [-2.6, 2.6]) k.beam([-22, y, z * 1.05], [3.4, y, z * 1.05], 0.36); for (let i = 0; i < 3; i++) k.beam([i * 5 - 14, 0.6, 3.2], [i * 5 - 9, 8, 2.7], 0.2); k.paint(RUST).box(6.4, 3.6, 5.6, -4, 8.6, 0, { bottom: true }); k.quad([-7.6, 12.2, 3.2], [-0.4, 12.2, 3.2], [-0.4, 14, 0], [-7.6, 14, 0]).quad([-0.4, 12.2, -3.2], [-7.6, 12.2, -3.2], [-7.6, 14, 0], [-0.4, 14, 0]); k.beam([1, 9, 0], [9.4, 4.4, 0], 0.7, 0.3); });
  // Stacks, a tank and a steeple. Other people's Mondays.
  const stack = (x: number, z: number, h: number, r: number, c = 0x7d5a4c) => { const y = height(x, z) - 1; k.paint({ c, m: M.brick, vary: 0.05 }).lathe([[r, 0], [r * 0.62, h * 0.94], [r * 0.76, h * 0.95], [r * 0.74, h]], 9, x, y, z, { caps: false }); k.paint(tint(P.cream, 0xb9ab8c)).lathe([[r * 0.7, h * 0.8], [r * 0.69, h * 0.84]], 9, x, y, z, { caps: false }); }; stack(-352, -372, 34, 2.1); stack(-706, 356, 62, 3.6); stack(-748, 392, 54, 3.4); stack(612, -300, 40, 2.4, 0x86624f);
  k.paint({ c: 0x7b6357, m: M.brick, vary: 0.05 }).box(34, 8, 13, -372, 1.4, -392, { bottom: true }).box(15, 11, 13, -345, 1.4, -396, { bottom: true }).paint(RUST); for (let i = 0; i < 4; i++) k.quad([-389 + i * 8.5, 9.4, -385.2], [-380.5 + i * 8.5, 9.4, -385.2], [-380.5 + i * 8.5, 12.4, -391], [-389 + i * 8.5, 12.4, -391]); k.box(120, 11, 30, -724, 3, 420, { bottom: true });
  k.at(338, height(338, 344), 344, 0, k => { k.paint(tint(P.steel, 0x6e7a78)); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; k.beam([Math.cos(a) * 5.2, -1, Math.sin(a) * 5.2], [Math.cos(a) * 3.4, 21, Math.sin(a) * 3.4], 0.5); k.beam([Math.cos(a) * 4.6, 7, Math.sin(a) * 4.6], [Math.cos(a + TAU / 4) * 4, 14, Math.sin(a + TAU / 4) * 4], 0.18); } k.cyl(0.6, 21, 0, 0, 0, 5); k.paint(tint(P.white, 0xb9c0b4, { m: M.metal })).lathe([[0.6, 20], [4.2, 21.6], [4.6, 23], [4.6, 28], [0.4, 31]], 12, 0, 0, 0, { caps: false }); k.paint(tint(P.teal, 0x5d7b78)).lathe([[4.63, 24.6], [4.63, 26.2]], 12, 0, 0, 0, { caps: false }); });
  k.at(548, height(548, -318), -318, 0.5, k => { k.paint({ c: 0xc2b89f, m: M.paint, vary: 0.04 }).box(5, 13, 5, 0, 0, 0, { bottom: true }).box(8, 7, 15, 0, 0, -9, { bottom: true }); k.paint({ c: 0x55595a, m: M.shingle, vary: 0.05 }).lathe([[4, 0], [0.05, 15]], 4, 0, 13, 0, { caps: false }).quad([-4.6, 6.6, -2], [-4.6, 6.6, -17], [0, 11, -17], [0, 11, -2]).quad([4.6, 6.6, -17], [4.6, 6.6, -2], [0, 11, -2], [0, 11, -17]); });
  // The back road to the station, for people who have missed the bus and want to think about it.
  k.paint(tint(P.dirt, 0x8f8468)); const back: V2[] = [[424, -8], [470, 4], [530, 34], [640, 60], [800, 150], [1000, 380]]; for (let i = 0; i + 1 < back.length; i++) { const [a, b] = [back[i], back[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = 2.6 + i * 0.7, ox = -(b[1] - a[1]) / l * q, oz = (b[0] - a[0]) / l * q, y = (p: V2) => height(p[0], p[1]) + 0.12; k.quad([a[0] + ox, y(a), a[1] + oz], [b[0] + ox, y(b), b[1] + oz], [b[0] - ox, y(b), b[1] - oz], [a[0] - ox, y(a), a[1] - oz]); }
  for (let i = 0; i < 7; i++) { k.paint({ c: i % 2 ? 0x6b5d45 : 0x7f8a4e, m: M.ground, vary: 0.05 }); const x = 478 + i * 9, y = height(x, -20) + 0.1; k.quad([x, y, -2 + i * 5], [x + 9, y, 3 + i * 5], [x + 14, y, -46], [x + 5, y, -46]); } hut(k, 500, 58, 11, 8, 2.2, 0x8a5f4c, 0x6d6c66, false); hut(k, 522, 71, 6, 6, 2.2, 0xb9ad8c, 0x6b5a50, true); hut(k, 590, -60, 9, 14, 3, 0x9a9484, 0x7a6455, false);
  // The line, both ways, on its bank, with one wire that works.
  for (const s of [-1, 1]) {
    const z0 = s < 0 ? -59.6 : 44.6, on = (z: number, o: number, y: number): V3 => [railAt(z) + o, y, z], flat = (a: number, b: number, o0: number, o1: number, y0: number, y1 = y0) => { const [p, q] = s > 0 ? [a, b] : [b, a]; k.quad(on(p, o0, y0), on(q, o0, y0), on(q, o1, y1), on(p, o1, y1)); };
    for (let d = 0; d < 430;) {
      const z = z0 + s * d, wet = trestle(z + s * 2) || trestle(z), long = wet ? 4 : d < 60 ? 6 : 16, e = z0 + s * Math.min(430, d + long); d += long;
      if (wet) {
        // Legs in the creek, two that lean and two that don't, and a cap across them.
        const x = railAt(z); k.paint(tint(P.timber, 0x584c40)).box(3.6, .32, .32, x, 1.44, z).box(.30, .36, 4.1, x - .75, 1.70, z + s * 2).box(.30, .36, 4.1, x + .75, 1.70, z + s * 2); for (const o of [-1.5, -.6, .6, 1.5]) k.tube([[x + o * (Math.abs(o) > 1 ? 1.35 : 1), -2.6, z], [x + o, 1.5, z]], .15, 5, false); k.beam([x - 1.8, -.2, z + .12], [x + 1.6, 1.3, z + .12], .16, .07).beam([x + 1.8, -.2, z - .12], [x - 1.6, 1.3, z - .12], .16, .07);
      } else k.paint({ c: 0x857c70, m: M.ground, v: 8, vary: .06 }), flat(z, e, -1.9, 1.9, 2.0);
      if (d < 130) for (const r of [-.7525, .7525]) { k.paint(tint(P.steel, 0x8a7d72)); flat(z, e, r - .035, r + .035, 2.12); k.paint(tint(P.iron, 0x5a4a40)); for (const o of [-1, 1]) { const y = s * o > 0 ? [2.0, 2.12] : [2.12, 2.0]; flat(z, e, r + o * .035, r + o * .0351, y[0], y[1]); } }
      if (d < 130 || wet) { k.paint({ ...P.pile, vary: .2 }); for (let i = 0; i < long / .76; i++) { const t = z + s * (.3 + i * .76), x = railAt(t); k.quad([x - 1.3, 2.045, t + .12], [x + 1.3, 2.045, t + .12], [x + 1.3, 2.045, t - .12], [x - 1.3, 2.045, t - .12]); if (wet) k.quad([x + 1.3, 2.045, t + .12], [x + 1.3, 1.88, t + .12], [x + 1.3, 1.88, t - .12], [x + 1.3, 2.045, t - .12]); } }
    }
    let was: V3 | null = null; for (let i = 0; i < 9; i++) { const z = z0 + s * (8 + i * 34), x = railAt(z) - 4.3, y = 8.3; k.paint(PLANK).tube([[x + 0.12 * (i % 3 - 1), height(x, z) - .4, z], [x, y, z]], 0.13, 5, false).sheet([x - 0.85, y - 0.5, z], [x + 0.85, y - 0.5 + 0.06 * (i % 2), z], [x + 0.85, y - 0.36 + 0.06 * (i % 2), z], [x - 0.85, y - 0.36, z]); const at: V3 = [x + 0.7, y - 0.3, z]; if (was) { k.paint(P.black); for (let j = 0; j < 5; j++) { const p = (t: number, o: number): V3 => [lerp(was![0], at[0], t), lerp(was![1], at[1], t) - 1.1 * 4 * t * (1 - t) + o, lerp(was![2], at[2], t)]; k.sheet(p(j / 5, -0.013), p((j + 1) / 5, -0.013), p((j + 1) / 5, 0.013), p(j / 5, 0.013)); } } was = at; }
  }
}
/** Four walls, a porch side and a light on. */
function hut(k: Kit, x: number, z: number, w: number, d: number, up: number, c: number, roof: number, on: boolean) {
  const e = 2.5, l = on ? 'lit' : 'dark'; k.at(x, up, z, 0, k => { afar(k, { w, d, eave: e, ridge: e + w * .3, along: 'z', wall: { c, m: M.wood, v: 2, vary: .06 }, roof: { c: roof, m: M.corrugated, vary: .08 }, trim: tint(P.cream, 0xb9b09a), foot: .3, wins: { s: [[.3, .8, l], [.72, .8, 'dark']], n: [[.5, .8, l]], w: [[.34, .8, l], [.7, .8, 'dark']], e: [[.5, .8, 'dark']] } }); k.paint({ c: 0x5c5246, m: M.wood, vary: .08 }).box(w + 1.5, .2, d + .3, -.6, -.4, 0); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) stick(k, a * (w / 2 - .2), b * (d / 2 - .2), -up - 1, -.3, .14); });
}
export function farShore(opt: Record<string, string | number | boolean> = {}): Mesh { const k = bench(4700), fine = Number(opt.fine ?? 1); things(k); grass(k, fine); forest(k, fine); return { ...weld([lay(fine), k.build()]), bed: bed(), nursery: nursery() }; }
