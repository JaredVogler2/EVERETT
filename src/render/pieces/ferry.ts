// The Soonest. Twenty metres of patient boat. Bow is +X, port is -Z, and the
// river is y = 0. Open sided so the people on her can be seen being people.
import { Kit, type Mesh, type V3 } from '../kit.ts';
import { P } from './palette.ts';

export const GANG = { centre: -.6, reach: 1.9, rail: .6, tread: .03 } as const;
export const FERRY = { length: 20, deck: 1.55, roof: 3.9, wheel: { x0: 0.5, x1: 4.3, w: 3.1, h: 2.25 }, saloon: { x0: -6.4, x1: 4.5, w: 4.4 }, cord: [1.76, 5.52, 0.28] as V3, eye: [2.35, 5.5, 0.05] as V3, bench: [-0.9, -1.55, -2.2, -2.85, -3.5, -4.15, -4.8] as readonly number[] };

/** Half-breadth of the hull at a station (-1 stern .. 1 bow) and height. */
export function half(t: number, y: number): number {
  const plan = t < 0 ? 3.15 * (1 - Math.pow(-t, 6) * 0.42) : 3.15 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.7)), 0.78);
  const v = Math.max(0, Math.min(1, (y + 0.95) / 1.7)), tuck = 0.42 + 0.58 * Math.sqrt(v);
  return Math.max(0.03, plan * (t < 0 ? tuck + (1 - tuck) * 0.1 : tuck - 0.16 * t * (1 - v)) + Math.max(0, y - 0.9) * 0.1);
}
const sheer = (t: number) => 0.16 * t * t + (t > 0 ? 0.42 * Math.pow(t, 3) : 0.08 * t * t);
export const rake = (t: number, y: number) => (t > 0.5 ? (t - 0.5) * (y + 0.3) * 0.9 : t < -0.7 ? -(-0.7 - t) * (y + 0.2) * 0.8 : 0);

export function ferryHull(): Mesh {
  const k = new Kit(1187);
  const T = Array.from({ length: 27 }, (_, i) => -1 + (2 * i) / 26);
  const at = (t: number, y: number, side: number, out = 0): V3 => { const yy = y + sheer(t) * Math.max(0, Math.min(1, (y + .4) / 1.6)); return [t * 9.6 + rake(t, y), yy, side * (half(t, y) + out)]; };
  // Strakes from the keel up. Oxblood under water, river green above it.
  const bands: [number, number, keyof typeof P, number][] = [[-0.95, -0.35, 'oxblood', 0], [-0.35, 0.14, 'oxblood', 0], [0.14, 0.24, 'cream', 0.015], [0.24, 0.86, 'river', 0], [0.86, 1.34, 'river', 0], [1.34, 1.5, 'mustard', 0.05], [1.5, 1.92, 'riverDark', 0.02], [1.92, 2.02, 'white', 0.07]];
  // The port entrance goes through the outer planking, cap and inner
  // lining. A continuous bulwark here passed through people's shins.
  const jamb = [GANG.centre - .76, GANG.centre + .76].map(x => x / 9.6);
  const gate = [[...T.filter(t => t < jamb[0]), jamb[0]], [jamb[1], ...T.filter(t => t > jamb[1])]];
  const spans = (side: number, y: number) => side < 0 && y >= 1.5 ? gate : [T];
  for (const side of [-1, 1]) for (const [lo, hi, name, out] of bands) {
    k.paint(P[name]);
    for (const span of spans(side, lo)) {
      const row = (y: number, offset = out) => span.map(t => at(t, y, side, offset));
      k.skin(side > 0 ? [row(lo), row(hi)] : [row(hi), row(lo)], { closed: false });
      if (name === 'white' || name === 'mustard') {
        const top = row(hi), inn = row(hi, -.1);
        k.skin(side > 0 ? [top, inn] : [inn, top], { closed: false });
      }
    }
  }
  // The stem, which the two sides are fastened to, with an iron band down the front for whatever she meets.
  { const up = [-.95, -.55, -.1, .14, .24, .7, 1.2, 1.5, 1.92, 2.02], ring = (y: number, w: number, a: number, b: number): V3[] => { const [x, yy] = at(1, y, 1), q = half(1, y) + w; return [[x - a, yy, q], [x + b, yy, q * .34 + .012], [x + b, yy, -q * .34 - .012], [x - a, yy, -q]]; };
    for (const [name, lo, hi] of [['oxblood', 0, 3], ['cream', 3, 4], ['riverDark', 4, 9]] as const) k.paint(P[name]).skin(up.slice(lo, hi + 1).map(y => ring(y, .028, .20, .075)), { flat: true });
    const [x, y] = at(1, 2.02, 1), w = half(1, 2.02) + .05; k.paint(P.riverDark).skin([[y - .02, 0], [y + .16, 0], [y + .20, .03]].map(([v, i]): V3[] => [[x - .24 + i, v, w - i], [x + .09 - i, v, w * .5 - i * .5], [x + .09 - i, v, -w * .5 + i * .5], [x - .24 + i, v, -w + i]]), { flat: true, caps: true });
    k.paint(P.iron).skin(up.map((v): V3[] => { const [a, b] = at(1, v, 1); return [[a + .070, b, .026], [a + .088, b, .020], [a + .088, b, -.020], [a + .070, b, -.026]]; }), { flat: true });
    const T1 = [.86, .90, .94, .97, 1], L = T1.map(t => at(t, 2.02, 1, .02)), Q = T1.map(t => at(t, 2.02, -1, .02)); k.paint(P.pale).fan([...L.map((p): V3 => [p[0], p[1] + .012, p[2]]), ...Q.reverse().map((p): V3 => [p[0], p[1] + .012, p[2]])]); }
  // Inside of the bulwark and the transom.
  k.paint(P.cream);
  for (const side of [-1, 1]) for (const span of spans(side, 1.5)) {
    const a = span.map(t => at(t, 1.5, side, -.1)), b = span.map(t => at(t, 2.02, side, -.1));
    k.skin(side > 0 ? [b, a] : [a, b], { closed: false });
  }
  // Iron cheeks close the ends of the two skins. The bright strip is
  // the landing shoe, worn smooth where the ramp rubs as she rolls.
  for (const t of jamb) {
    const x = t * 9.6, y = 1.5 + sheer(t);
    k.paint(P.iron).box(.044, .43, .214, x, y, -3.205);
    k.paint(P.white).box(.066, .103, .265, x, y + .42, -3.237);
    for (const h of [.12, .31]) k.paint(P.steel).ball(.014, .014, .009, x, y + h, -3.312, 6, 4);
  }
  k.paint(P.steel).box(1.52, .052, .37, GANG.centre, 1.5, -3.054);
  k.paint(P.river); { const s = (y: number): V3[] => [-1, -0.6, -0.2, 0.2, 0.6, 1].map(f => { const p = at(-1, y, 1); return [p[0] - 0.12 * (1 - f * f), p[1], p[2] * f]; }); k.skin([s(-0.6), s(0.3), s(1.2), s(1.95)], { closed: false }); const inn = (y: number) => s(y).map((p): V3 => [p[0] + 0.1, p[1], p[2] * 0.97]); k.paint(P.cream).skin([inn(2.0), inn(1.45)], { closed: false }); const lip = (y: number, o: number) => s(y).map((p): V3 => [p[0] + o, y + 0.1, p[2]]); k.paint(P.white).skin([lip(1.95, -0.05), lip(1.95, 0.13)], { closed: false }).skin([lip(1.86, -0.05), lip(1.95, -0.05)], { closed: false }).skin([lip(1.95, 0.13), lip(1.86, 0.13)], { closed: false }); }
  // Laid deck, bow to stern.
  k.ground(1.5, 0.5, 0.7).paint(P.deck);
  for (let z = -2.9; z <= 2.9; z += 0.193) {
    const xs: number[] = []; for (let t = -1.045; t <= 0.965; t += 0.03) if (half(Math.max(t, -1), 1.5) - 0.1 > Math.abs(z)) xs.push(t);
    if (xs.length < 2) continue;
    let from = xs[0]; const end = xs[xs.length - 1];
    while (from < end - 0.02) { const to = Math.min(end, from + 0.34 + k.rand() * 0.3); k.quad([from * 9.6, 1.55 + sheer(from) * .92, z + 0.09], [to * 9.6, 1.55 + sheer(to) * .92, z + 0.09], [to * 9.6, 1.55 + sheer(to) * .92, z - 0.09], [from * 9.6, 1.55 + sheer(from) * .92, z - 0.09]); from = to; }
  }
  // The dark under the deck boards, cut to the hull.
  k.paint(P.black); for (let i = 0; i + 2 < T.length; i++) { const a = at(T[i], 1.44, 1, -0.12), b = at(T[i + 1], 1.44, 1, -0.12); k.quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]], [a[0], a[1], -a[2]]); }
  // Tyres on short lines, scuffed paint behind them.
  // Hang the port fender from the solid rail, clear of the ramp.
  for (const side of [-1, 1]) for (const t of [-.72, -.38, side < 0 ? .054 : -.05, .28, .56]) {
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
  k.anchor('bow', 8.3, 1.75, 0).anchor('ferry.bow', 8.3, 1.9, 0).anchor('gangway', -0.6, 1.6, -3.1).anchor('foredeck', 6.2, 1.62, -0.9).anchor('dellRail', 6.6, 1.62, -1.65).anchor('mooring', 7.6, 2.0, -0.75).anchor('sternMooring', -8.2, 1.9, -1.5);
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
  // The stern corner is left open, because that is where the steps come up.
  const HX = S.x0 - 0.02, H0 = 0.88, H1 = 1.82, sheet = (over: number, wide: number, draw: (w: number, d: number, x: number, z: number) => void) => { const a = mid + 0.1 - (long + over) / 2, b = mid + 0.1 + (long + over) / 2, e = (S.w + wide) / 2; draw(b - HX, e * 2, (b + HX) / 2, 0); draw(HX - a, H0 + e, (HX + a) / 2, (H0 - e) / 2); draw(HX - a, e - H1, (HX + a) / 2, (H1 + e) / 2); };
  k.openSky(1).ground(R, 0.4, 0.8).paint(P.oxblood); sheet(2.3, 1.35, (w, d, x, z) => k.box(w, 0.09, d, x, R - 0.08, z)); k.paint(P.white); sheet(2.36, 1.41, (w, d, x, z) => k.box(w, 0.05, d, x, R - 0.1, z));
  k.paint(P.deck); sheet(2.1, 1.1, (w, d, x, z) => k.boards(w, d, x, R + 0.05, z, { board: 0.21, along: 'x', gap: 0.01 }));
  const rail = (a: V3, b: V3, n: number) => {
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; k.paint(P.white).box(0.045, 0.95, 0.045, x, a[1], z); }
    k.paint(P.white).beam([a[0], a[1] + 0.96, a[2]], [b[0], b[1] + 0.96, b[2]], 0.085, 0.045); k.paint(P.iron).beam([a[0], a[1] + 0.62, a[2]], [b[0], b[1] + 0.62, b[2]], 0.018).beam([a[0], a[1] + 0.32, a[2]], [b[0], b[1] + 0.32, b[2]], 0.018);
  };
  const ez = S.w / 2 + 0.5, x0 = S.x0 - 0.85, x1 = S.x1 + 1.05;
  rail([x0, R + 0.05, -ez], [1.32, R + 0.05, -ez], 9); rail([2.52, R + 0.05, -ez], [x1, R + 0.05, -ez], 4); rail([1.32, R + 0.05, -ez], [1.32, R + 0.05, -ez - 0.9], 1); rail([2.52, R + 0.05, -ez], [2.52, R + 0.05, -ez - 0.9], 1); rail([1.32, R + 0.05, -ez - 0.9], [2.52, R + 0.05, -ez - 0.9], 2); rail([x0, R + 0.05, ez], [x1, R + 0.05, ez], 12); rail([x0, R + 0.05, -ez], [x0, R + 0.05, H0], 4); rail([x0, R + 0.05, H1], [x0, R + 0.05, ez], 1); rail([x0, R + 0.05, H0], [HX, R + 0.05, H0], 1); rail([x0, R + 0.05, H1], [HX, R + 0.05, H1], 1);
  // Seven places out in the air, backs to the port rail. After six that is all she may carry.
  const B = FERRY.bench, bz = -ez + 0.36, bx = (B[0] + B[6]) / 2, bl = B[0] - B[6] + 0.66;
  k.ground(R, 0.5, 0.75).openSky(0.95).paint(P.pale); for (let i = 0; i < 4; i++) k.box(bl, 0.035, 0.1, bx, R + 0.47, bz - 0.13 + i * 0.115);
  for (const [y, z] of [[0.66, -0.23], [0.83, -0.26]] as const) k.box(bl, 0.11, 0.03, bx, R + y, bz + z);
  k.paint(P.iron); for (const x of [B[0] + 0.24, B[2], B[4], B[6] - 0.24]) k.beam([x, R + 0.05, bz + 0.2], [x, R + 0.48, bz + 0.17], 0.035).beam([x, R + 0.05, bz - 0.1], [x, R + 0.95, bz - 0.29], 0.035).beam([x, R + 0.46, bz - 0.18], [x, R + 0.46, bz + 0.22], 0.03);
  k.paint({ ...P.riverDark, vary: 0 }); B.forEach((x, i) => { if (i !== 2) k.push().move(x, R + 0.508, bz + 0.05).pitch(-Math.PI / 2).letters(String(i + 1), 0.075, 0, 0, 0, { weight: 0.012, depth: 0.0015 }).pop(); });   // somebody has sat the 3 off
  k.paint(P.deck).boards(1.24, 1.0, 1.92, R + 0.05, -ez - 0.42, { board: 0.2, along: 'x', gap: 0.01 }); k.paint(P.timber).beam([1.36, R - 0.32, -ez + 0.1], [1.36, R, -ez - 0.86], 0.07).beam([2.48, R - 0.32, -ez + 0.1], [2.48, R, -ez - 0.86], 0.07).box(1.3, 0.12, 0.05, 1.92, R - 0.08, -ez - 0.93);
  // Steps up from the stern.
  for (let i = 0; i < 9; i++) k.paint(P.deck).box(0.26, 0.04, 0.8, -8.15 + i * 0.2, D + 0.24 + i * 0.25, 1.35);
  k.paint(P.iron).beam([-8.3, D + 0.1, 0.92], [-6.5, R + 0.1, 0.92], 0.04).beam([-8.3, D + 0.1, 1.78], [-6.5, R + 0.1, 1.78], 0.04).beam([-8.3, D + 1, 0.92], [-6.5, R + 1, 0.92], 0.035);
  // Funnel, casing, vents. All off to starboard, so the pilot can see her own berth.
  const FZ = 1.12;
  k.paint(P.oxblood).box(2.5, 0.72, 1.5, -2.6, R + 0.05, FZ); k.paint(P.cream).box(2.6, 0.06, 1.6, -2.6, R + 0.77, FZ);
  k.paint(P.black).lathe([[0.52, 0], [0.5, 1.25]], 18, -2.7, R + 0.8, FZ, { caps: false }); k.paint(P.vermilion.c === 0 ? P.oxblood : { c: 0xb4452b, m: 2 }).lathe([[0.515, 1.2], [0.505, 1.62]], 18, -2.7, R + 0.8, FZ, { caps: false }); k.paint(P.cream).lathe([[0.51, 1.6], [0.508, 1.7]], 18, -2.7, R + 0.8, FZ, { caps: false }); k.paint(P.black).lathe([[0.505, 1.68], [0.5, 1.95], [0.55, 2.02], [0.55, 2.1], [0.46, 2.1], [0.46, 1.7]], 18, -2.7, R + 0.8, FZ, { caps: false });
  k.anchor('funnel', -2.7, R + 2.95, FZ);
  for (const [x, z] of [[-4.7, 0.62], [-4.95, 1.75]] as const) { k.paint(P.cream).tube([[x, R + 0.05, z], [x, R + 0.85, z], [x + 0.08, R + 1.02, z], [x + 0.28, R + 1.08, z]], 0.13, 10, false); k.paint(P.oxblood).push().move(x + 0.3, R + 1.08, z).turn(Math.PI / 2).torus(0.15, 0.035, 0, 0, 0, 12, 6).pop(); }
  // Lifebelts, hung where you'd want one.
  for (const [x, z, y] of [[-5.2, -hz - 0.1, D + 0.46], [2.9, hz + 0.1, D + 0.46]] as const) { k.push().move(x, y, z).paint(P.white).torus(0.27, 0.075, 0, 0, 0, 20, 8); k.paint({ c: 0xb4452b, m: 5 }); for (let i = 0; i < 4; i++) k.push().roll(i * Math.PI / 2 + 0.4).move(0.27, 0, 0).box(0.17, 0.15, 0.165, 0, -0.075, 0).pop(); k.pop(); }
  // The teak grab rail just below the aft glass. The old tapping point
  // was above the sill, with only air under a drummer's fingertips.
  const railX = .20, railY = R + 1.145, railZ = -.38;
  k.ground(R, .5, .75).openSky(.82).paint({ ...P.timber, c: 0x9a6941, vary: .035 });
  // A clear place for the folded timetable beside the two tapping hands.
  k.soft(.15, .045, .86, railX, railY - .045, railZ + .09, .011);
  k.anchor('ferry.dellRail', railX, railY, railZ);
  k.anchor('ferry.timetable', railX, railY, railZ + .39);
  for (const end of [-1, 1]) {
    const z = railZ + (end < 0 ? -.28 : .46);
    k.paint(P.oxblood).soft(.018, .18, .067, .442, railY - .22, z, .005);
    k.paint(P.iron).beam([.44, railY - .06, z], [.15, railY - .06, z], .032)
      .beam([.44, railY - .20, z], [.21, railY - .06, z], .024);
    k.paint(P.brass).cyl(.009, .003, railX, railY, z, 10);
  }
  // The life jacket locker faces the rail, in the lee of the wheelhouse.
  k.ground(R, 0.5, 0.75).paint(P.white).soft(0.42, 0.46, 1.3, -0.5, R + 0.07, -0.24, 0.015); k.paint(P.oxblood).soft(0.47, 0.045, 1.36, -0.5, R + 0.53, -0.24, 0.012); k.paint({ ...P.oxblood, vary: 0 }).push().move(-0.712, R + 0.29, -0.24).turn(-Math.PI / 2).letters('LIFE JACKETS', 0.08, 0, 0, 0, { weight: 0.014 }).pop(); k.paint(P.brass).box(0.012, 0.05, 0.05, -0.735, R + 0.48, -0.24);
  k.solid(0.42, 1.3, -0.5, -0.24, R, 0.45);
  // Mast with a working lamp and a long thin pennant, stepped on the wheelhouse roof.
  const MX = 1.05;
  k.paint(P.timber).lathe([[0.075, 0], [0.045, 1.44]], 8, MX, R + 2.53, 0); k.paint(P.iron).lathe([[0.16, 0], [0.155, 0.016], [0.13, 0.05], [0.085, 0.07]], 14, MX, R + 2.514, 0); k.paint(P.timber); k.beam([MX, R + 3.35, -0.62], [MX, R + 3.35, 0.62], 0.05); k.paint(P.lamp).ball(0.09, 0.11, 0.09, MX, R + 4.05, 0, 8, 6); k.anchor('mastLamp', MX, R + 4.05, 0);
  k.paint(P.iron).sag([MX, R + 3.8, 0], [-7.0, R + 0.95, 2.6], 0.2, 0.011, 8, 4).sag([MX, R + 3.8, 0], [0.12, R + 2.42, -1.9], 0.02, 0.011, 4, 4).sag([MX, R + 3.8, 0], [0.12, R + 2.42, 1.9], 0.02, 0.011, 4, 4);
  k.paint({ c: 0xc0482c, m: 5, wind: 0.95, vary: 0.03 }).sheet([MX - .05, R + 3.7, 0], [MX - .05, R + 3.43, 0], [MX - .65, R + 3.47, 0], [MX - .65, R + 3.67, 0]).sheet([MX - .65, R + 3.67, 0], [MX - .65, R + 3.47, 0], [MX - 1.3, R + 3.55, 0], [MX - 1.3, R + 3.59, 0]);
  // Her name, where the paint has been touched up most.
  k.paint(P.cream); for (const side of [-1, 1]) k.push().move(6.6, 1.56, side * 2.42).turn(side > 0 ? 0.36 : Math.PI - 0.36).roll(side > 0 ? 0.05 : -0.05).letters('SOONEST', 0.17, 0, 0, 0.2, { weight: 0.028 }).pop();
  k.push().move(-9.6, 1.12, 0).turn(-Math.PI / 2).pitch(-0.07).letters('SOONEST', 0.25, 0, 0.16, 0.62, { weight: 0.04 }).letters('BELLWETHER CUT', 0.12, 0, -0.13, 0.52, { weight: 0.02 }).pop();
  // The rule, painted where you step aboard.
  k.paint({ ...P.oxblood, vary: 0 }).push().move(0.261, D + 0.5, -hz - 0.072).turn(Math.PI).letters('7 PERSONS', 0.085, 0, 0, 0, { weight: 0.016 }).letters('AFTER SIX', 0.085, 0, -0.13, 0, { weight: 0.016 }).pop();
  for (const x of [-4.6, -1.6, 1.4]) k.light(x, R - 0.55, 0, { r: 5.5, p: 0.8 });
  k.light(1.05, R + 4.05, 0, { r: 9, p: 0.5, c: 0xffe2b0 });
  const W = FERRY.wheel, half = Math.PI / 2;
  // Main deck, then the top.
  k.floor(4.6, 5.1, 6.4, 1.62, 0).floor(3.1, 4.9, -7.9, 1.62, 0).floor(long, 5.7, mid, D + 0.03, 0).floor(1.95, 0.85, -7.35, D + 0.06, 1.35, R + 0.05);
  k.floor(x1 - HX, ez * 2, (HX + x1) / 2, R + 0.07, 0).floor(HX - x0, H0 + ez, (HX + x0) / 2, R + 0.07, (H0 - ez) / 2).floor(HX - x0, ez - H1, (HX + x0) / 2, R + 0.07, (H1 + ez) / 2).floor(1.24, 1.0, 1.92, R + 0.07, -ez - 0.42);
  for (const side of [-1, 1]) { for (let i = 0; i < 9; i++) if (!(side < 0 && i === 4)) k.solid(long / 9, 0.1, S.x0 + long / 9 * (i + 0.5), side * hz, D, 1); for (const x of [S.x0, S.x1]) k.solid(0.1, 1.35, x, side * (hz - 0.68), D, 1); }
  k.solid(long - 1.9, 1.0, mid, 0, D, 0.9).solid(2.6, 1.6, -2.6, FZ, R, 2.9).solid(bl, 0.5, bx, bz - 0.06, R, 0.95).solid(0.3, 0.3, -4.7, 0.62, R, 1.1).solid(0.3, 0.3, -4.95, 1.75, R, 1.1);
  k.solid(x1 - x0, 0.1, (x0 + x1) / 2, ez, R, 1).solid(1.32 - x0, 0.1, (1.32 + x0) / 2, -ez, R, 1).solid(x1 - 2.52, 0.1, (x1 + 2.52) / 2, -ez, R, 1).solid(0.1, H0 + ez, x0, (H0 - ez) / 2, R, 1).solid(0.1, ez - H1, x0, (H1 + ez) / 2, R, 1).solid(HX - x0, 0.06, (HX + x0) / 2, H0, R, 1).solid(HX - x0, 0.06, (HX + x0) / 2, H1, R, 1).solid(0.1, ez * 2, x1, 0, R, 1).solid(1.3, 0.1, 1.92, -ez - 0.92, R, 1).solid(0.1, 0.9, 1.32, -ez - 0.45, R, 1).solid(0.1, 0.9, 2.52, -ez - 0.45, R, 1);
  k.zone('saloon', long, 2.3, S.w, mid, D, 0, 0.35, 'wood');
  k.mark('ferry.tolly', -0.62, D + 0.05, -2.62, Math.PI - 0.5).mark('ferry.dell', -0.46, R + 0.07, -0.42, half, 'sit', 0.52).mark('ferry.wing', 1.92, R + 0.07, -ez - 0.48, -half - 0.12).mark('ferry.steps', -0.5, R + 0.07, -1.3, -half - 0.5).mark('ferry.next', -0.46, R + 0.07, 0.12, half, 'sit', 0.52).mark('ferry.stern', -8.4, 1.62, -0.4, -half);
  B.forEach((x, i) => k.mark('ferry.seat' + i, x, R + 0.07, bz + 0.03, 0, 'sit', 0.44));
  k.mark('ferry.in0', -4.9, D, 0.32, 0, 'sit', 0.45).mark('ferry.in1', -3.4, D, 0.32, 0, 'sit', 0.45).mark('ferry.in2', -1.9, D, 0.32, 0, 'sit', 0.45).mark('ferry.in3', -4.2, D, -0.32, Math.PI, 'sit', 0.45).mark('ferry.in4', -2.6, D, -0.32, Math.PI, 'sit', 0.45).mark('ferry.in5', 1.4, D, 0.32, 0, 'sit', 0.45).mark('ferry.in6', 2.7, D, -0.32, Math.PI, 'sit', 0.45);
  k.mark('ferry.rail1', -6.9, R + 0.07, -1.5, -half - 0.4, 'lean').mark('ferry.rail2', 4.9, R + 0.07, 1.4, half, 'lean').mark('ferry.rail3', 4.9, R + 0.07, -1.0, half, 'lean').mark('ferry.gang', -0.6, D + 0.05, -2.75, 0);
  // Along the rail on both sides of the gangway, for whoever has to be first off.
  [.36, -1.56, 1.06, -2.26, 1.76, -2.96].forEach((x, i) => k.mark('ferry.gate' + i, x, D + 0.05, -2.68, Math.PI - Math.sign(x + 0.6) * 0.5));
  k.anchor('ferry.line', -0.9, D + 0.95, -3.0).anchor('ferry.mooring', -8.2, 1.9, -1.5).anchor('ferry.mast', 1.05, R + 4.05, 0).anchor('ferry.deck', bx, R + 1, bz + 0.6).anchor('ferry.tuba', B[3] + 0.02, R + 0.07, bz + 0.62);
  void W;
  return k.build();
}

/** Something knitted on a hook, still holding the shape of whoever wears it. Faces +Z, hook at the origin. */
export function hungCoat(k: Kit, c: number, button: number, long = 0.7): void {
  k.paint(P.brass).beam([0, 0.02, -0.05], [0, 0.02, 0.0], 0.012).ball(0.012, 0.012, 0.012, 0, 0.026, 0.0, 6, 5);
  const ring = (y: number, w: number, d: number, fold: number): V3[] => Array.from({ length: 22 }, (_, i): V3 => { const a = i / 22 * Math.PI * 2, f = 1 + fold * Math.sin(a * 5 + y * 9) + fold * 0.6 * Math.sin(a * 3 - y * 6); return [Math.sin(a) * w * (1 + fold * 0.4 * Math.sin(a * 4)), y, 0.012 + Math.cos(a) * d * f]; });
  const drop = [[0.005, 0.03, 0.02, 0], [-0.03, 0.085, 0.032, 0.02], [-0.075, 0.165, 0.046, 0.04], [-0.14, 0.19, 0.056, 0.08], [-0.32, 0.182, 0.062, 0.14], [-0.52, 0.19, 0.066, 0.17], [-long + 0.03, 0.2, 0.07, 0.19], [-long, 0.196, 0.066, 0.19]] as const;
  k.paint({ c, m: 5 }).skin(drop.map(([y, w, d, f]) => ring(y, w, d, f)).reverse(), { caps: true });
  for (const s of [-1, 1]) k.tube([[s * 0.15, -0.085, 0.0], [s * 0.205, -0.2, 0.012], [s * 0.218, -0.4, 0.022], [s * 0.204, -0.585, 0.034]], t => 0.05 - 0.012 * t, 9);
  // The band down the front, and one button that does not match.
  k.paint({ c: shadeOf(c, 0.8), m: 5 }).tube([[-0.02, -0.06, 0.056], [-0.004, -0.2, 0.079], [0.004, -0.42, 0.089], [0, -long + 0.01, 0.088]], 0.0085, 5);
  for (let i = 0; i < 5; i++) k.paint({ c: i === 3 ? 0xd9c9a4 : button, m: 0 }).ball(0.0095, 0.0095, 0.005, 0.017 + 0.002 * (i % 2), -0.14 - i * 0.115, 0.076 + 0.004 * i, 8, 5);
}
const shadeOf = (c: number, k: number) => (Math.round((c >> 16) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
