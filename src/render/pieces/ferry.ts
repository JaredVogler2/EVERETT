// The Soonest. Twenty metres of patient boat. Bow is +X, port is -Z, and the
// river is y = 0. Open sided so the people on her can be seen being people.
import { Kit, type Mesh, type V3 } from '../kit.ts';
import { P } from './palette.ts';

export const FERRY = { length: 20, deck: 1.55, roof: 3.9, wheel: { x0: 0.5, x1: 4.3, w: 3.1, h: 2.25 }, saloon: { x0: -6.4, x1: 4.5, w: 4.4 }, cord: [3.25, 5.72, 0.62] as V3, eye: [2.35, 5.5, 0.05] as V3 };

/** Half-breadth of the hull at a station (-1 stern .. 1 bow) and height. */
function half(t: number, y: number): number {
  const plan = t < 0 ? 3.15 * (1 - Math.pow(-t, 6) * 0.42) : 3.15 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.7)), 0.78);
  const v = Math.max(0, Math.min(1, (y + 0.95) / 1.7)), tuck = 0.42 + 0.58 * Math.sqrt(v);
  return Math.max(0.03, plan * (t < 0 ? tuck + (1 - tuck) * 0.1 : tuck - 0.16 * t * (1 - v)) + Math.max(0, y - 0.9) * 0.1);
}
const sheer = (t: number) => 0.16 * t * t + (t > 0 ? 0.42 * Math.pow(t, 3) : 0.08 * t * t);
const rake = (t: number, y: number) => (t > 0.5 ? (t - 0.5) * (y + 0.3) * 0.9 : t < -0.7 ? -(-0.7 - t) * (y + 0.2) * 0.8 : 0);

export function ferryHull(): Mesh {
  const k = new Kit(1187);
  const T = Array.from({ length: 27 }, (_, i) => -1 + (2 * i) / 26);
  const at = (t: number, y: number, side: number, out = 0): V3 => { const yy = y + sheer(t) * Math.max(0, Math.min(1, (y + .4) / 1.6)); return [t * 9.6 + rake(t, y), yy, side * (half(t, y) + out)]; };
  // Strakes from the keel up. Oxblood under water, river green above it.
  const bands: [number, number, keyof typeof P, number][] = [[-0.95, -0.35, 'oxblood', 0], [-0.35, 0.14, 'oxblood', 0], [0.14, 0.24, 'cream', 0.015], [0.24, 0.86, 'river', 0], [0.86, 1.34, 'river', 0], [1.34, 1.5, 'mustard', 0.05], [1.5, 1.92, 'riverDark', 0.02], [1.92, 2.02, 'white', 0.07]];
  for (const side of [-1, 1]) for (const [lo, hi, name, out] of bands) {
    k.paint(P[name]);
    const row = (y: number) => T.map(t => at(t, y, side, out));
    k.skin(side > 0 ? [row(lo), row(hi)] : [row(hi), row(lo)], { closed: false });
    if (name === 'white' || name === 'mustard') { const top = T.map(t => at(t, hi, side, out)), inn = T.map(t => at(t, hi, side, -0.1)); k.skin(side > 0 ? [top, inn] : [inn, top], { closed: false }); }
  }
  // Inside of the bulwark and the transom.
  k.paint(P.cream);
  for (const side of [-1, 1]) { const a = T.map(t => at(t, 1.5, side, -0.1)), b = T.map(t => at(t, 2.02, side, -0.1)); k.skin(side > 0 ? [b, a] : [a, b], { closed: false }); }
  k.paint(P.river); { const s = (y: number): V3[] => [-1, -0.6, -0.2, 0.2, 0.6, 1].map(f => { const p = at(-1, y, 1); return [p[0] - 0.12 * (1 - f * f), p[1], p[2] * f]; }); k.skin([s(-0.6), s(0.3), s(1.2), s(1.95)], { closed: false }); }
  // Laid deck, bow to stern.
  k.ground(1.5, 0.5, 0.7).paint(P.deck);
  for (let z = -2.9; z <= 2.9; z += 0.193) {
    const xs: number[] = []; for (let t = -0.985; t <= 0.965; t += 0.03) if (half(t, 1.5) - 0.1 > Math.abs(z)) xs.push(t);
    if (xs.length < 2) continue;
    let from = xs[0]; const end = xs[xs.length - 1];
    while (from < end - 0.02) { const to = Math.min(end, from + 0.34 + k.rand() * 0.3); k.quad([from * 9.6, 1.55 + sheer(from) * .92, z + 0.09], [to * 9.6, 1.55 + sheer(to) * .92, z + 0.09], [to * 9.6, 1.55 + sheer(to) * .92, z - 0.09], [from * 9.6, 1.55 + sheer(from) * .92, z - 0.09]); from = to; }
  }
  // The dark under the deck boards, cut to the hull.
  k.paint(P.black); for (let i = 1; i + 2 < T.length; i++) { const a = at(T[i], 1.44, 1, -0.12), b = at(T[i + 1], 1.44, 1, -0.12); k.quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]], [a[0], a[1], -a[2]]); }
  // Tyres on short lines, scuffed paint behind them.
  for (const side of [-1, 1]) for (const t of [-0.72, -0.38, -0.05, 0.28, 0.56]) {
    const p = at(t, 0.62, side, 0.13);
    k.push().move(p[0], p[1], p[2]).turn(side > 0 ? 0 : Math.PI).paint(P.rubber).torus(0.33, 0.13, 0, 0, 0, 15, 7);
    k.paint(P.rope).tube([[-0.05, 0.32, 0], [-0.03, 0.8, -0.06], [0, 1.16, -0.12]], 0.02, 5).pop();
  }
  // Bitts, chocks, coiled line.
  for (const [x, z] of [[7.6, 0.75], [7.6, -0.75], [-8.2, 1.5], [-8.2, -1.5]] as const) {
    const y = 1.6 + sheer(x / 9.6);
    k.paint(P.iron).cyl(0.1, 0.5, x, y, z, 10, 0.095).cyl(0.15, 0.07, x, y + 0.48, z, 10).beam([x - 0.2, y + 0.32, z], [x + 0.2, y + 0.32, z], 0.06);
  }
  k.paint(P.rope); for (let i = 0; i < 5; i++) k.push().move(6.7, 1.66 + i * 0.045, 0.9).pitch(Math.PI / 2).torus(0.3 - i * 0.018, 0.026, 0, 0, 0, 18, 5).pop();
  k.anchor('bow', 8.3, 1.75, 0).anchor('gangway', -0.6, 1.6, -3.1).anchor('foredeck', 6.2, 1.62, -0.9).anchor('dellRail', 6.6, 1.62, -1.65).anchor('mooring', 7.6, 2.0, -0.75).anchor('sternMooring', -8.2, 1.9, -1.5);
  return k.build();
}

export function ferryHouse(): Mesh {
  const k = new Kit(733);
  const S = FERRY.saloon, D = FERRY.deck, R = FERRY.roof, long = S.x1 - S.x0, mid = (S.x0 + S.x1) / 2, hz = S.w / 2;
  k.ground(D, 0.6, 0.66);
  // Waist-high panelling with open windows over it.
  for (const side of [-1, 1]) {
    const z = side * hz;
    for (let i = 0; i < 9; i++) {
      const w = long / 9, x = S.x0 + w * (i + 0.5);
      if (side < 0 && i === 4) continue;                                    // the boarding gap, port side
      k.openSky(0.9).paint(P.oxblood).box(w - 0.02, 0.92, 0.07, x, D, z);
      k.paint(P.cream).box(w - 0.24, 0.5, 0.03, x, D + 0.2, z + side * 0.05);
      k.paint(P.white).box(w, 0.07, 0.17, x, D + 0.92, z);
    }
    for (let i = 0; i <= 9; i++) { const x = S.x0 + (long * i) / 9; k.paint(P.cream).box(0.11, R - D - 0.1, 0.12, x, D, z); }
    k.paint(P.cream).box(long + 0.1, 0.36, 0.1, mid, R - 0.46, z); k.paint(P.oxblood).box(long + 0.14, 0.06, 0.14, mid, R - 0.5, z);
    // Rolled canvas, tied up for the fine evening.
    for (let i = 0; i < 9; i++) { if (side < 0 && i === 4) continue; const w = long / 9, x = S.x0 + w * (i + 0.5); k.paint(P.canvas).tube([[x - w * 0.42, R - 0.56, z + side * 0.05], [x, R - 0.585, z + side * 0.05], [x + w * 0.42, R - 0.56, z + side * 0.05]], 0.055, 7); }
  }
  for (const [x, dir] of [[S.x0, -1], [S.x1, 1]] as const) for (const side of [-1, 1]) {
    k.paint(P.cream).box(0.08, 0.92, 1.35, x, D, side * (hz - 0.68)); k.paint(P.white).box(0.16, 0.07, 1.35, x, D + 0.92, side * (hz - 0.68));
    k.paint(P.cream).box(0.1, 0.36, hz * 2, x + dir * 0.0, R - 0.46, 0); k.paint(P.cream).box(0.1, R - D, 0.1, x, D, side * 0.62);
  }
  // Benches, back to back down the middle and along the sides.
  k.openSky(0.5).paint(P.pale);
  for (const side of [-1, 1]) { for (const j of [0, 1, 2]) k.box(long - 1.2, 0.035, 0.12, mid, D + 0.44, side * (0.17 + j * 0.135)); k.box(long - 1.2, 0.09, 0.03, mid, D + 0.66, side * 0.07); k.box(long - 1.2, 0.09, 0.03, mid, D + 0.84, side * 0.05); }
  k.paint(P.iron); for (let x = S.x0 + 0.9; x < S.x1 - 0.5; x += 1.55) for (const side of [-1, 1]) k.beam([x, D, side * 0.42], [x, D + 0.44, side * 0.42], 0.035).beam([x, D + 0.42, side * 0.45], [x, D + 0.42, 0.1 * side], 0.03);
  // Ceiling with its beams, lamps hung low and warm.
  k.openSky(0.35).paint({ ...P.cream, vary: 0.02 }).quad([S.x0, R - 0.1, -hz], [S.x1, R - 0.1, -hz], [S.x1, R - 0.1, hz], [S.x0, R - 0.1, hz]);
  k.paint(P.timber); for (let x = S.x0 + 0.5; x < S.x1; x += 1.21) k.box(0.09, 0.12, hz * 2 - 0.1, x, R - 0.22, 0);
  for (const x of [-4.6, -1.6, 1.4]) { k.paint(P.iron).beam([x, R - 0.12, 0], [x, R - 0.42, 0], 0.02); k.paint(P.brass).lathe([[0.05, 0.12], [0.13, 0.05], [0.14, 0.02]], 10, x, R - 0.54, 0, { caps: false }); k.paint(P.lamp).ball(0.065, 0.07, 0.065, x, R - 0.53, 0, 8, 6); k.anchor('saloonLamp' + x, x, R - 0.55, 0); }
  // Boat deck above, with a slim overhang and its rail.
  k.openSky(1).ground(R, 0.4, 0.8).paint(P.oxblood).box(long + 2.3, 0.09, S.w + 1.35, mid + 0.1, R - 0.08, 0); k.paint(P.white).box(long + 2.36, 0.05, S.w + 1.41, mid + 0.1, R - 0.1, 0);
  k.paint(P.deck).boards(long + 2.1, S.w + 1.1, mid + 0.1, R + 0.05, 0, { board: 0.21, along: 'x', gap: 0.01 });
  const rail = (a: V3, b: V3, n: number) => {
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; k.paint(P.white).box(0.045, 0.95, 0.045, x, a[1], z); }
    k.paint(P.white).beam([a[0], a[1] + 0.96, a[2]], [b[0], b[1] + 0.96, b[2]], 0.085, 0.045); k.paint(P.iron).beam([a[0], a[1] + 0.62, a[2]], [b[0], b[1] + 0.62, b[2]], 0.018).beam([a[0], a[1] + 0.32, a[2]], [b[0], b[1] + 0.32, b[2]], 0.018);
  };
  const ez = S.w / 2 + 0.5, x0 = S.x0 - 0.85, x1 = S.x1 + 1.05;
  rail([x0, R + 0.05, -ez], [x1, R + 0.05, -ez], 12); rail([x0, R + 0.05, ez], [x1, R + 0.05, ez], 12); rail([x0, R + 0.05, -ez], [x0, R + 0.05, ez], 5);
  // Steps up from the stern.
  for (let i = 0; i < 9; i++) k.paint(P.deck).box(0.26, 0.04, 0.8, -8.15 + i * 0.2, D + 0.24 + i * 0.25, 1.35);
  k.paint(P.iron).beam([-8.3, D + 0.1, 0.92], [-6.5, R + 0.1, 0.92], 0.04).beam([-8.3, D + 0.1, 1.78], [-6.5, R + 0.1, 1.78], 0.04).beam([-8.3, D + 1, 0.92], [-6.5, R + 1, 0.92], 0.035);
  // Funnel, casing, vents.
  k.paint(P.oxblood).box(2.5, 0.72, 1.7, -2.6, R + 0.05, 0); k.paint(P.cream).box(2.6, 0.06, 1.8, -2.6, R + 0.77, 0);
  k.paint(P.black).lathe([[0.52, 0], [0.5, 1.25]], 18, -2.7, R + 0.8, 0, { caps: false }); k.paint(P.vermilion.c === 0 ? P.oxblood : { c: 0xb4452b, m: 2 }).lathe([[0.515, 1.2], [0.505, 1.62]], 18, -2.7, R + 0.8, 0, { caps: false }); k.paint(P.cream).lathe([[0.51, 1.6], [0.508, 1.7]], 18, -2.7, R + 0.8, 0, { caps: false }); k.paint(P.black).lathe([[0.505, 1.68], [0.5, 1.95], [0.55, 2.02], [0.55, 2.1], [0.46, 2.1], [0.46, 1.7]], 18, -2.7, R + 0.8, 0, { caps: false });
  k.anchor('funnel', -2.7, R + 2.95, 0);
  for (const z of [-0.95, 0.95]) { k.paint(P.cream).tube([[-4.7, R + 0.05, z], [-4.7, R + 0.85, z], [-4.62, R + 1.02, z], [-4.42, R + 1.08, z]], 0.13, 10, false); k.paint(P.oxblood).push().move(-4.4, R + 1.08, z).turn(Math.PI / 2).torus(0.15, 0.035, 0, 0, 0, 12, 6).pop(); }
  // Lifebelts, hung where you'd want one.
  for (const [x, z, y] of [[-5.2, -hz - 0.1, D + 0.46], [2.9, hz + 0.1, D + 0.46]] as const) { k.push().move(x, y, z).paint(P.white).torus(0.27, 0.075, 0, 0, 0, 20, 8); k.paint({ c: 0xb4452b, m: 5 }); for (let i = 0; i < 4; i++) k.push().roll(i * Math.PI / 2 + 0.4).move(0.27, 0, 0).box(0.17, 0.15, 0.165, 0, -0.075, 0).pop(); k.pop(); }
  // Mast with a working lamp and a long thin pennant.
  k.paint(P.timber).lathe([[0.075, 0], [0.045, 3.5]], 8, 0.05, R + 0.05, 0); k.beam([0.05, R + 2.6, -0.9], [0.05, R + 2.6, 0.9], 0.05); k.paint(P.lamp).ball(0.09, 0.11, 0.09, 0.05, R + 3.68, 0, 8, 6); k.anchor('mastLamp', 0.05, R + 3.68, 0);
  k.paint(P.iron).sag([0.05, R + 3.4, 0], [-7.0, R + 0.95, 0], 0.15, 0.011, 8, 4).sag([0.05, R + 3.4, 0], [0.12, R + 2.42, -1.9], 0.02, 0.011, 4, 4).sag([0.05, R + 3.4, 0], [0.12, R + 2.42, 1.9], 0.02, 0.011, 4, 4);
  k.paint({ c: 0xc0482c, m: 5, wind: 0.95, vary: 0.03 }).sheet([0.0, R + 3.25, 0], [0.0, R + 2.98, 0], [-0.6, R + 3.02, 0], [-0.6, R + 3.22, 0]).sheet([-0.6, R + 3.22, 0], [-0.6, R + 3.02, 0], [-1.25, R + 3.1, 0], [-1.25, R + 3.14, 0]);
  // Her name, where the paint has been touched up most.
  k.paint(P.cream); for (const side of [-1, 1]) k.push().move(6.6, 1.56, side * 2.42).turn(side > 0 ? 0.36 : Math.PI - 0.36).roll(side > 0 ? 0.05 : -0.05).letters('SOONEST', 0.17, 0, 0, 0.2, { weight: 0.028 }).pop();
  k.push().move(-9.6, 1.12, 0).turn(-Math.PI / 2).pitch(-0.07).letters('SOONEST', 0.25, 0, 0.16, 0.62, { weight: 0.04 }).letters('BELLWETHER CUT', 0.12, 0, -0.13, 0.52, { weight: 0.02 }).pop();
  for (const [n, x, z] of [['seat0', -4.9, 0.32], ['seat1', -3.4, 0.32], ['seat2', -1.9, 0.32], ['seat3', -4.2, -0.32], ['seat4', -2.6, -0.32], ['seat5', 1.4, 0.32], ['seat6', 2.7, -0.32], ['seat7', 0.4, 0.32], ['seat8', 3.2, 0.32]] as const) k.anchor(n, x, D + 0.47, z);
  return k.build();
}

/** The wheelhouse. Built to be stood in. */
export function wheelhouse(): Mesh {
  const k = new Kit(4021);
  const W = FERRY.wheel, y = FERRY.roof + 0.06, x0 = W.x0, x1 = W.x1, long = x1 - x0, mid = (x0 + x1) / 2, hz = W.w / 2, sill = 0.98, head = 1.92;
  k.ground(y, 0.6, 0.6).openSky(0.55);
  k.paint(P.deck).boards(long - 0.1, W.w - 0.1, mid, y + 0.02, 0, { board: 0.16, along: 'z' });
  const wall = (ax: number, az: number, bx: number, bz: number, panes: number, skipDoor = -1) => {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    k.push().move(ax, y, az).turn(ry);
    for (let i = 0; i < panes; i++) {
      const w = l / panes, cx = w * (i + 0.5);
      if (i === skipDoor) { k.openSky(0.9).paint(P.white).box(w, 0.03, 0.2, cx, 0.01, 0); continue; }
      k.openSky(0.9).paint(P.cream).box(w, sill, 0.055, cx, 0, 0.012); k.openSky(0.4).paint(P.oxblood).box(w - 0.02, sill * 0.72, 0.02, cx, 0.02, -0.03); k.paint(P.pale).box(w - 0.02, 0.05, 0.03, cx, sill * 0.75, -0.035);
      k.openSky(0.8).paint(P.white).box(w + 0.01, 0.045, 0.19, cx, sill, 0);
    }
    for (let i = 0; i <= panes; i++) k.openSky(0.7).paint(P.cream).box(0.065, W.h, 0.075, (l * i) / panes, 0, 0);
    k.paint(P.cream).box(l, W.h - head, 0.06, l / 2, head, 0); k.paint(P.pale).box(l, 0.04, 0.1, l / 2, head - 0.02, 0);
    k.pop();
  };
  wall(x0, hz, x1, hz, 4); wall(x1, hz, x1, -hz, 3); wall(x1, -hz, x0, -hz, 4, 2); wall(x0, -hz, x0, hz, 3);
  // Roof, cambered a little, with a painted ceiling and one stain.
  k.noGround().openSky(1);
  const cam = (z: number) => 0.13 * (1 - (z / 2) ** 2), zs = [-1.95, -1.3, -0.65, 0, 0.65, 1.3, 1.95];
  k.paint(P.oxblood); for (let i = 0; i + 1 < zs.length; i++) k.quad([x0 - 0.4, y + W.h + 0.08 + cam(zs[i + 1]), zs[i + 1]], [x1 + 0.5, y + W.h + 0.08 + cam(zs[i + 1]), zs[i + 1]], [x1 + 0.5, y + W.h + 0.08 + cam(zs[i]), zs[i]], [x0 - 0.4, y + W.h + 0.08 + cam(zs[i]), zs[i]]);
  k.openSky(0.3).paint({ ...P.cream, vary: 0.02 }); for (let i = 0; i + 1 < zs.length; i++) k.quad([x0 - 0.4, y + W.h + cam(zs[i]), zs[i]], [x1 + 0.5, y + W.h + cam(zs[i]), zs[i]], [x1 + 0.5, y + W.h + cam(zs[i + 1]), zs[i + 1]], [x0 - 0.4, y + W.h + cam(zs[i + 1]), zs[i + 1]]);
  k.openSky(1).paint(P.white); k.beam([x0 - 0.4, y + W.h + 0.05, -1.97], [x1 + 0.5, y + W.h + 0.05, -1.97], 0.05, 0.12).beam([x0 - 0.4, y + W.h + 0.05, 1.97], [x1 + 0.5, y + W.h + 0.05, 1.97], 0.05, 0.12).beam([x1 + 0.52, y + W.h + 0.1, -1.97], [x1 + 0.52, y + W.h + 0.1, 1.97], 0.05, 0.16).beam([x0 - 0.42, y + W.h + 0.1, -1.97], [x0 - 0.42, y + W.h + 0.1, 1.97], 0.05, 0.16);
  // The bell sits on the roof. Its cord comes down through a brass eye.
  const [cx, cy, cz] = FERRY.cord, by = y + W.h + 0.2;
  k.paint(P.iron).beam([cx - 0.34, by, cz], [cx - 0.34, by + 0.62, cz], 0.055).beam([cx + 0.34, by, cz], [cx + 0.34, by + 0.62, cz], 0.055).beam([cx - 0.38, by + 0.62, cz], [cx + 0.38, by + 0.62, cz], 0.07);
  k.paint(P.brass).lathe([[0.02, 0.0], [0.05, 0.0], [0.23, -0.4], [0.27, -0.5], [0.25, -0.5], [0.2, -0.38], [0.03, -0.03]].reverse() as [number, number][], 20, cx, by + 0.6, cz, { caps: false }); k.lathe([[0.27, 0.1], [0.23, 0.2], [0.165, 0.34], [0.14, 0.5], [0.06, 0.585], [0.01, 0.6]], 20, cx, by, cz, { caps: false });
  k.openSky(0.4).paint(P.brass).push().move(cx, y + W.h - 0.03 + cam(cz), cz).pitch(Math.PI / 2).torus(0.035, 0.01, 0, 0, 0, 12, 6).pop();
  k.anchor('bell', cx, by + 0.2, cz).anchor('cordTop', cx, y + W.h - 0.03, cz).anchor('cord', cx, cy, cz);
  // Console under the forward windows: binnacle, telegraph, radio, clock.
  k.openSky(0.45).paint(P.timber).soft(0.46, 0.94, 2.9, x1 - 0.3, y, 0, 0.03); k.paint(P.pale).soft(0.58, 0.05, 2.98, x1 - 0.33, y + 0.93, 0, 0.015);
  k.paint(P.brass).lathe([[0.13, 0], [0.13, 0.05], [0.1, 0.07], [0.1, 0.1]], 16, x1 - 0.3, y + 0.98, -0.02); k.paint(P.glass).lathe([[0.09, 0], [0.07, 0.03], [0.01, 0.045]], 16, x1 - 0.3, y + 1.075, -0.02);
  // Clock, on the post you look at most.
  k.push().move(x1 - 0.075, y + 1.72, -0.52).turn(-Math.PI / 2);
  k.paint(P.brass).push().pitch(Math.PI / 2).lathe([[0.15, -0.03], [0.155, 0.0], [0.15, 0.045], [0.13, 0.05]], 24, 0, 0, 0).pop();
  k.paint({ ...P.paper, vary: 0 }).push().pitch(Math.PI / 2).lathe([[0.127, 0.051], [0.001, 0.0512]], 24, 0, 0, 0, { caps: false }).pop();
  k.paint(P.black); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 3 ? 0.108 : 0.1; k.push().move(Math.sin(a) * r, Math.cos(a) * r, 0.0535).roll(-a).box(i % 3 ? 0.006 : 0.012, i % 3 ? 0.018 : 0.03, 0.002, 0, -0.012, 0).pop(); }
  k.anchor('clock', 0, 0, 0.056).pop();
  // Radio, with a handset on a curly lead.
  k.paint(P.iron).soft(0.24, 0.2, 0.42, x1 - 0.27, y + 0.98, 0.98, 0.02); k.paint({ c: 0x43494d, m: 2 }).box(0.01, 0.15, 0.36, x1 - 0.395, y + 1.005, 0.98); k.paint(P.lampGreen).box(0.012, 0.035, 0.09, x1 - 0.4, y + 1.09, 0.87);
  k.paint(P.black); for (let i = 0; i < 6; i++) k.box(0.012, 0.09, 0.008, x1 - 0.4, y + 1.03, 0.97 + i * 0.019); for (const z of [0.85, 0.91]) k.push().move(x1 - 0.4, y + 1.045, z).roll(Math.PI / 2).cyl(0.018, 0.02, 0, 0, 0, 10).pop();
  k.push().move(x1 - 0.42, y + 1.0, 1.24).turn(0.3).paint(P.black).soft(0.075, 0.17, 0.05, 0, 0, 0, 0.015).pop(); k.tube(Array.from({ length: 34 }, (_, i): V3 => [x1 - 0.41 + 0.018 * Math.cos(i * 1.6), y + 0.99 - 0.12 * Math.sin(i / 33 * Math.PI), 1.2 - i * 0.004 + 0.018 * Math.sin(i * 1.6)]), 0.0045, 4);
  k.anchor('radio', x1 - 0.42, y + 1.1, 0.98);
  // Chart table to port. The little island was named by a seven-year-old.
  k.paint(P.pale).push().move(2.35, y + 0.9, 1.2).roll(0).soft(1.25, 0.04, 0.58, 0, 0, 0, 0.012); k.paint({ ...P.paper, vary: 0.01 }).box(1.06, 0.004, 0.47, 0, 0.042, 0);
  k.paint({ c: 0x9db3a6, m: 13, vary: 0.02 }).prism([[-0.5, -0.2], [-0.2, -0.22], [0.1, -0.08], [0.5, -0.14], [0.5, 0.05], [0.12, 0.1], [-0.16, -0.02], [-0.5, 0.02]], 0.0465, 0.0012);
  k.paint({ c: 0xc9b07a, m: 13 }).prism([[-0.02, 0.0], [0.09, -0.015], [0.13, 0.015], [0.05, 0.035]], 0.048, 0.0015);
  k.paint({ c: 0x3a4550, m: 13 }).push().move(0.07, 0.05, 0.13).pitch(-Math.PI / 2).letters('PLEASE LET ME DRIVE', 0.032, 0, 0, 0, { weight: 0.005, hand: 0.12 }).pop();
  k.paint({ c: 0x7a4a35, m: 13 }).push().move(-0.32, 0.05, 0.14).pitch(-Math.PI / 2).letters('OLD SOCK', 0.024, 0, 0, 0, { weight: 0.004, hand: 0.12 }).pop().push().move(0.36, 0.05, 0.02).pitch(-Math.PI / 2).letters('NOT TODAY', 0.024, 0, 0, 0, { weight: 0.004, hand: 0.12 }).pop();
  k.paint({ c: 0xcf9d3f, m: 0 }).push().move(-0.25, 0.055, -0.13).turn(0.5).cyl(0.006, 0.0, 0, 0, 0, 6).beam([-0.08, 0, 0], [0.08, 0, 0], 0.011).pop();
  k.anchor('chart', 0.05, 0.08, 0.05).pop();
  k.paint(P.iron).beam([1.8, y, 1.44], [1.8, y + 0.9, 1.44], 0.04).beam([2.9, y, 1.44], [2.9, y + 0.9, 1.44], 0.04);
  // Ari's good socks, folded, on the aft shelf. A mug. A lunch tin. A cardigan.
  k.paint(P.pale).box(0.24, 0.03, 1.5, x0 + 0.17, y + 1.0, 0.35); k.paint({ c: 0x37598c, m: 5 }).soft(0.13, 0.055, 0.2, x0 + 0.18, y + 1.03, 0.1, 0.02); k.paint({ c: 0xd8cfb6, m: 5 }).box(0.132, 0.018, 0.202, x0 + 0.18, y + 1.05, 0.1); k.anchor('socks', x0 + 0.2, y + 1.08, 0.1);
  k.paint(P.cream).lathe([[0.038, 0], [0.042, 0.01], [0.042, 0.095], [0.036, 0.095], [0.034, 0.015]], 14, x0 + 0.17, y + 1.03, 0.52, { caps: false }); k.push().move(x0 + 0.17, y + 1.08, 0.572).turn(Math.PI / 2).torus(0.026, 0.007, 0, 0, 0, 12, 5).pop();
  k.paint({ c: 0x6d8a87, m: 2 }).soft(0.17, 0.12, 0.26, x0 + 0.18, y + 1.03, 0.85, 0.03);
  k.paint({ c: 0x5a6b78, m: 5 }).push().move(x0 + 0.08, y + 1.72, -1.12).tube([[0, 0, 0], [0.05, -0.18, 0.02], [0.07, -0.5, 0.03], [0.06, -0.86, 0.01]], t => 0.05 + 0.09 * Math.sin(t * 2.2), 9).pop();
  k.paint(P.lamp).ball(0.05, 0.06, 0.05, 2.0, y + W.h - 0.16, 0, 9, 7); k.paint(P.brass).lathe([[0.03, 0.05], [0.09, 0.0], [0.095, -0.03]], 12, 2.0, y + W.h - 0.09, 0, { caps: false }); k.anchor('cabinLamp', 2.0, y + W.h - 0.2, 0);
  // Running lights on the wings.
  k.openSky(1).paint(P.lampRed).box(0.12, 0.13, 0.1, x1 - 0.2, y + W.h - 0.2, -hz - 0.1); k.paint(P.lampGreen).box(0.12, 0.13, 0.1, x1 - 0.2, y + W.h - 0.2, hz + 0.1);
  k.anchor('port', 1.6, y + 1.5, -hz).anchor('eye', ...FERRY.eye).anchor('wheelHub', x1 - 0.72, y + 0.98, 0).anchor('ahead', x1 + 0.6, y + 1.5, 0);
  return k.build();
}

/** The ship's wheel. It turns, so it is its own piece, axis along X. */
export function shipWheel(): Mesh {
  const k = new Kit(9);
  k.paint(P.timber).push().turn(Math.PI / 2).torus(0.33, 0.026, 0, 0, 0, 28, 8);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.push().roll(a).paint(P.pale).lathe([[0.012, 0.05], [0.017, 0.16], [0.011, 0.3]], 7).paint(P.timber).lathe([[0.012, 0.35], [0.02, 0.4], [0.014, 0.47], [0.017, 0.49], [0.004, 0.5]], 8).pop(); }
  k.paint(P.brass).push().pitch(Math.PI / 2).lathe([[0.07, -0.035], [0.075, 0], [0.07, 0.035], [0.02, 0.05]], 16).pop().torus(0.33, 0.012, 0, 0, 0.026, 28, 5).torus(0.33, 0.012, 0, 0, -0.026, 28, 5).pop();
  return k.build();
}
/** Bell cord with its turned handle, hung from its own origin. */
export function bellCord(): Mesh {
  const k = new Kit(10);
  k.paint(P.rope).tube([[0, 0, 0], [0.002, -0.14, 0.001], [0, -0.32, 0]], 0.0085, 6);
  k.paint(P.vermilion).lathe([[0.006, 0], [0.018, 0.006], [0.021, 0.03], [0.0165, 0.065], [0.019, 0.1], [0.012, 0.118], [0.009, 0.125]], 12, 0, -0.445, 0); k.paint(P.brass).lathe([[0.0115, 0.0], [0.0125, 0.006], [0.0115, 0.014]], 10, 0, -0.324, 0);
  k.paint(P.rope).ball(0.014, 0.012, 0.014, 0, -0.455, 0, 7, 5).tube([[0, -0.455, 0], [0.004, -0.5, 0.002], [-0.002, -0.53, -0.002]], t => 0.007 + 0.006 * t, 6);
  return k.build();
}
