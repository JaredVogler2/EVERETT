// The town side of the Cut, from the weed on the quay to the kerb of Front
// Street. Laid by one generation and mended by four.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { bleed, bulb, face, finish, gooseneck, HALF, note, SOFT, TAU, tint, weed } from './bits.ts';
import { flat, ramp, SITE } from './plan.ts';
import { GREEN, bush } from '../grow.ts';

const S = SITE, Y = S.y, UP = S.up, N = S.notch.z;
export const QUAY: Paint = { c: 0x8d877c, m: M.ground, vary: 0.1 }, WALL: Paint = { c: 0x7d766b, m: M.stone, vary: 0.13 }, DAMP: Paint = { c: 0x54574a, m: M.stone, vary: 0.14 }, WEED: Paint = { c: 0x36402b, m: M.stone, vary: 0.2 };
const PAVER: Paint = { c: 0x7f6656, m: M.brick, vary: 0.1 }, SLAB: Paint = { c: 0x958d80, m: M.ground, vary: 0.09 }, TAR: Paint = { c: 0x756f67, m: M.ground, vary: 0.05 }, JOINT: Paint = { c: 0x3a342d, m: M.ground, vary: 0 };
export const PATCH: Paint = { c: 0x57504c, m: M.ground, vary: 0.05 }, SHELL: Paint = { c: 0xb0a488, m: M.ground, vary: 0.08 }, GRASS: Paint = { c: 0x626a47, m: M.ground, vary: 0.045 };

/** Slabs in rows, laid by hand and settled since. `skip` leaves room for whatever is there already. */
function pave(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, w: number, d: number, paint: Paint, skip: (x: number, z: number) => boolean = () => false, sink = 0.006, joint = 0.014) {
  const rows = Math.max(1, Math.round((x1 - x0) / w)), sx = (x1 - x0) / rows, j = () => y + (k.rand() - 0.5) * 2 * sink;
  for (let i = 0; i < rows; i++) for (let z = z0 - k.rand() * d * 0.6; z < z1;) {
    const e = z + d * (0.7 + k.rand() * 0.65), a = Math.max(z, z0) + joint / 2, b = Math.min(e, z1) - joint / 2, l = x0 + i * sx + joint / 2, r = l + sx - joint; z = e;
    if (b - a < 0.06 || skip((l + r) / 2, (a + b) / 2)) continue;
    k.paint(paint).quad([l, j(), b], [r, j(), b], [r, j(), a], [l, j(), a]);
  }
}
/** Flat thing lying on the ground. */
export const lay = (k: Kit, x0: number, z0: number, x1: number, z1: number, y: number) => k.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);

function quayWall(k: Kit) {
  const st = S.steps, x = S.wall;
  // The face, in courses. Weed to the high mark, damp above it, dry at the top.
  const courses: [number, number, Paint][] = [[-2.3, -0.5, WEED], [-0.5, 0.12, WEED], [0.12, 0.66, DAMP], [0.66, 1.2, WALL], [1.2, 1.74, WALL]];
  const out = (y: number) => (1.74 - y) * 0.045, back = 0.03;
  for (const [a, b] of [[S.north, st.end], [st.z0, 60]]) k.paint({ c: 0x2e2a24, m: M.stone, vary: 0 }).quad([x - out(-2.3) + back, -2.3, a], [x - out(-2.3) + back, -2.3, b], [x + back, 1.76, b], [x + back, 1.76, a]);
  for (const [a, b, paint] of courses) for (let z: number = S.north; z < 60;) {
    let e = Math.min(60, z + 0.8 + k.rand() * 1.2); if (z < st.end && e > st.end) e = st.end; if (z >= st.end && z < st.z0) { z = st.z0; continue; }
    if (z > 26 && e < 58) e = Math.min(60, e + 1.6);
    const odd = k.rand() > 0.93 && a > 0.1; const g = 0.007; k.paint(odd ? tint(P.concrete, 0x9a958a) : paint).quad([x - out(a), a + g, z + g], [x - out(a), a + g, e - g], [x - out(b), b - g, e - g], [x - out(b), b - g, z + g]); z = e;
  }
  // Coping. The river edge has been rubbed round by two hundred years of rope.
  for (let z: number = S.north; z < 60;) {
    let e = z + 1.0 + k.rand() * 1.0; if (z < st.end && e > st.end - 0.3) e = st.end; if (z >= st.end && z < st.z0) { z = st.z0; continue; }
    if (z < -N && e > -N - 0.4) e = -N; if (z >= -N && z < N) { z = N; continue; }
    if (e > 59.4) e = 60;
    const g = 0.012, a = z + g, b = e - g, t = Y + (k.rand() - 0.5) * 0.016, o = 0.05 + k.rand() * 0.025, r = 0.05 + k.rand() * 0.05;
    k.paint(k.rand() > 0.9 ? tint(P.concrete, 0xa29c90) : tint(WALL, 0x8f887b)); k.quad([x - o, 1.74, a], [x - o, 1.74, b], [x - o, t - r, b], [x - o, t - r, a]);
    k.quad([x - o, t - r, a], [x - o, t - r, b], [x + r, t, b], [x + r, t, a], true).quad([x + r, t, a], [x + r, t, b], [x + 0.66, t, b], [x + 0.66, t, a], true).quad([x + 0.05, 1.74, a], [x + 0.05, 1.74, b], [x - o, 1.74, b], [x - o, 1.74, a], true);
    z = e;
  }
  // What lies behind the joints, so that no sky shows through a wall.
  k.paint({ c: 0x2e2a24, m: M.stone, vary: 0 }); for (const [a, b] of [[S.north, st.end], [st.z0, -N], [N, 60]]) k.quad([x - 0.02, 1.74, a], [x - 0.02, 1.74, b], [x - 0.02, Y - 0.12, b], [x - 0.02, Y - 0.12, a]).quad([x - 0.02, Y - 0.12, a], [x - 0.02, Y - 0.12, b], [x + 0.1, Y - 0.03, b], [x + 0.1, Y - 0.03, a]).quad([x + 0.1, Y - 0.03, a], [x + 0.1, Y - 0.03, b], [x + 0.42, Y - 0.03, b], [x + 0.42, Y - 0.03, a]);
  // The weed gives up at a ragged line, higher in the corners where nothing rubs.
  for (const [z0, z1] of [[S.north, st.end], [st.z0, 60]]) {
    const h = (z: number) => 0.24 + 0.1 * Math.sin(z * 0.7) + 0.07 * Math.sin(z * 2.9 + 1) + (k.rand() - 0.5) * 0.2, n = Math.round((z1 - z0) / 0.27), w = (z1 - z0) / n; let a = h(z0);
    for (let i = 0; i < n; i++) { const z = z0 + i * w, b = h(z + w), q = x - out(0.2) - 0.014; k.paint(tint(WEED, [0x39422a, 0x2f3827, 0x333d29][(i * 7 + (i >> 2)) % 3], { vary: 0.08 })).quad([q - 0.03, -0.5, z], [q - 0.03, -0.5, z + w], [q, b, z + w], [q, a, z]); a = b; }
  }
  // Rings, and what each has wept down the stone.
  for (const z of [-28.4, -7.8, 5.6, 12.8, 24.5, 37]) {
    const y = 1.36; for (const [o, w, l, c] of [[-0.05, 0.15, 0.5, 0x695a4c], [0.02, 0.06, 0.95, 0x5c4a3e], [0.08, 0.04, 0.7, 0x665448]]) k.paint({ c, m: M.stone, vary: 0.1 }).quad([x - out(y - l) - 0.014, y - l, z + o + w * 0.35], [x - out(y - l) - 0.014, y - l, z + o + w * 0.6], [x - out(y) - 0.014, y - 0.05, z + o + w], [x - out(y) - 0.014, y - 0.05, z + o]);
    k.paint(tint(P.rust, 0x4a3a33)).push().move(x - 0.06, y, z).turn(-HALF).torus(0.13, 0.017, 0, -0.12, 0.03, 9, 3).pop().box(0.07, 0.07, 0.07, x - 0.04, y - 0.03, z);
  }
  // Fender timbers where boats come alongside. The odd one has been let go.
  for (const [z, h] of [[-30.6, 2.0], [-24.6, 2.2], [4.3, 2.26], [7.2, 2.2], [10.4, 1.55], [13.9, 2.24], [18.2, 2.2], [27, 2.15], [35, 1.2], [44, 2.1]] as const) {
    k.paint(P.slime).box(0.22, 2.8, 0.24, x - 0.2, -2.3, z, { bottom: true, top: true }); k.paint(P.pile).box(0.215, h - 0.5, 0.235, x - 0.2, 0.5, z, { bottom: true }); k.paint(P.rust).box(0.245, 0.06, 0.26, x - 0.19, 1.5, z);
  }
  // Ladder, for people and once for a dog.
  k.paint(P.rust); for (const s of [-0.2, 0.2]) k.beam([x - 0.12, -1.4, 16 + s], [x - 0.1, 2.12, 16 + s], 0.035).tube([[x - 0.1, 2.1, 16 + s], [x - 0.06, 2.62, 16 + s], [x + 0.12, 2.74, 16 + s], [x + 0.3, 2.62, 16 + s], [x + 0.34, 2.1, 16 + s]], 0.017, 5, false);
  for (let i = 0; i < 9; i++) k.beam([x - 0.115, -1.2 + i * 0.37, 15.8], [x - 0.115, -1.2 + i * 0.37, 16.2], 0.026);
  // Steps to the water, worn in the middle and green at the bottom.
  const n = 12, run = (st.z1 - st.z0) / n, drop = (Y - st.low) / n;
  for (let i = 0; i <= n; i++) {
    const a = st.z0 + i * run, b = i === n ? st.end : a + run, y = Y - (i + (i === n ? 0 : 0.5)) * drop, y0 = i ? Y - (i - 0.5) * drop : Y, wet = y < 0.85, paint = wet ? tint(DAMP, y < 0.3 ? 0x3f4a34 : 0x555a49) : tint(WALL, 0x918a7e), sag = i === n ? 0 : 0.03 + k.rand() * 0.012;
    const xs = [x - out(y), x + 0.42, x + 1.05, st.x], hs = [0, -sag, -sag * 0.9, 0]; k.paint(paint);
    for (let j = 0; j < 3; j++) { k.quad([xs[j], y + hs[j], a], [xs[j + 1], y + hs[j + 1], a], [xs[j + 1], y + hs[j + 1], b], [xs[j], y + hs[j], b]); if (y0 - y > 0.02) k.quad([xs[j + 1], y + hs[j + 1], a], [xs[j], y + hs[j], a], [xs[j], y0 + (i ? hs[j] : 0), a], [xs[j + 1], y0 + (i ? hs[j + 1] : 0), a], true); }
    // The river side of the flight.
    const side = (p: Paint, lo: number, hi: number) => { if (hi - lo > 0.01) k.paint(p).quad([x - out(lo), lo, b], [x - out(lo), lo, a], [x - out(hi), hi, a], [x - out(hi), hi, b]); }; side(WEED, -2.3, Math.min(0.3, y)); side(DAMP, 0.3, Math.min(1.1, y)); side(WALL, 1.1, y);
  }
  for (const [a, b, p] of [[-0.35, 0.5, WEED], [0.5, 1.2, DAMP], [1.2, Y, WALL]] as const) { for (let z: number = st.end; z < st.z0 - 0.01;) { const e = Math.min(st.z0, z + 0.7 + k.rand() * 0.7); k.paint(p).quad([st.x, a, z], [st.x, a, e], [st.x, b, e], [st.x, b, z]); z = e; } k.paint(p).quad([x - 0.02, a, st.end], [st.x, a, st.end], [st.x, b, st.end], [x - 0.02, b, st.end]); }
  k.paint(P.iron).tube([[st.x - 0.12, Y, st.z0 + 0.25], [st.x - 0.12, Y + 0.92, st.z0 + 0.22], [st.x - 0.1, Y + 0.96, st.z0], [st.x - 0.1, 0.72, st.z1 + 0.1], [st.x - 0.1, 0.4, st.z1 - 0.2], [st.x, 0.38, st.z1 - 0.2]], 0.021, 6, false); for (const t of [0.35, 0.7]) k.beam([st.x, Y + 0.96 - t * 2.1, st.z0 + t * (st.z1 - st.z0)], [st.x - 0.1, Y + 0.96 - t * 2.1, st.z0 + t * (st.z1 - st.z0)], 0.02);
  // Edge stones round the cut.
  for (let z: number = st.end; z < st.z0 - 0.05;) { const e = Math.min(st.z0, z + 0.9 + k.rand() * 0.5); k.paint(tint(WALL, 0x968f82)).quad([st.x, Y, e - 0.01], [st.x + 0.42, Y, e - 0.01], [st.x + 0.42, Y, z + 0.01], [st.x, Y, z + 0.01]); z = e; }
}

/** The square proper: brick where it has lasted, whatever was going where it has not. */
function square(k: Kit) {
  const st = S.steps;
  k.paint(JOINT); lay(k, S.wall + 0.4, S.north, st.x + 0.02, st.end, Y - 0.028); lay(k, S.wall + 0.4, st.z0, st.x + 0.02, -N, Y - 0.028); lay(k, S.wall + 0.4, N, st.x + 0.02, 60, Y - 0.028); lay(k, st.x + 0.02, S.north, 216.06, -N, Y - 0.028); lay(k, st.x + 0.02, N, 216.06, 25.2, Y - 0.028); lay(k, 216.06, S.north, 227, 25.2, Y - 0.028);
  // Lower stones where the pier comes ashore.
  k.paint(DAMP); lay(k, S.wall, -N, 216.1, N, 1.74); k.quad([216.08, 1.7, N], [216.08, 1.7, -N], [216.08, Y - 0.01, -N], [216.08, Y - 0.01, N]).quad([S.wall, 1.7, -N], [216.1, 1.7, -N], [216.1, Y, -N], [S.wall, Y, -N]).quad([216.1, 1.7, N], [S.wall, 1.7, N], [S.wall, Y, N], [216.1, Y, N]);
  // Quay stones, big and old, from before there was a square.
  k.paint(JOINT); lay(k, S.wall + 0.66, S.north, S.quay, st.end - 0.4, Y - 0.03); lay(k, st.x + 0.44, st.end - 0.4, S.quay, st.z0 + 0.1, Y - 0.03); lay(k, S.wall + 0.66, st.z0 + 0.1, S.quay, -N - 0.3, Y - 0.03); lay(k, 216.2, -N - 0.3, S.quay, N + 0.3, Y - 0.03); lay(k, S.wall + 0.66, N + 0.3, S.quay, 60, Y - 0.03);
  pave(k, S.wall + 0.67, S.north, S.quay, 25, Y, 0.86, 1.15, QUAY, (x, z) => (x < st.x + 0.45 && z > st.end - 0.4 && z < st.z0 + 0.1) || (x < 216.2 && Math.abs(z) < N + 0.3));
  for (const s of [-1, 1]) { k.paint(QUAY); lay(k, S.wall + 0.67, s > 0 ? N : -N - 0.4, 216.06, s > 0 ? N + 0.4 : -N, Y + 0.004); }
  for (let z = -N - 0.3; z < N + 0.28;) { const e = Math.min(N + 0.3, z + 0.7 + k.rand() * 0.6); k.paint(tint(QUAY, k.rand() > 0.7 ? 0x9b9384 : 0x8d877c)); lay(k, 216.1, z + 0.008, 216.35, e - 0.008, Y); z = e; }
  const bay = (x0: number, z0: number, x1: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0;
    if (w > 3.1 || d > 3.1 || (w * d > 6.5 && k.rand() > 0.25)) { const t = 0.38 + k.rand() * 0.24; if (w > d) { const m = x0 + w * t; bay(x0, z0, m, z1); bay(m, z0, x1, z1); } else { const m = z0 + d * t; bay(x0, z0, x1, m); bay(x0, m, x1, z1); } return; }
    const r = k.rand(), g = 0.009, j = () => Y + (k.rand() - 0.5) * 0.012;
    k.paint(r < 0.76 ? tint(PAVER, r < 0.2 ? 0x74625a : r < 0.45 ? 0x8a6f5c : 0x7e6455) : r < 0.92 ? SLAB : tint(TAR, 0x6d655f));
    k.quad([x0 + g, j(), z1 - g], [x1 - g, j(), z1 - g], [x1 - g, j(), z0 + g], [x0 + g, j(), z0 + g]);
  };
  bay(S.quay, -13.5, 227, 14.6); bay(S.quay, S.north, 224, -13.5); bay(224, -17.0, 227.2, -13.5);
  // Stone crossing from the pier to the shelter: somebody's idea of keeping shoes dry.
  pave(k, S.quay, -1.05, 220.0, 1.35, Y + 0.012, 0.9, 0.8, tint(QUAY, 0x9b9384));
  // A water main went in on a slant one winter.
  for (let i = 0; i < 9; i++) if (i !== 4) { const c = (q: number): V2 => [221.75 + q * 4.7 + 0.06 * Math.sin(q * 23), -12.6 + q * 20.3], [ax, az] = c(i / 9 + 0.003), [bx, bz] = c((i + 1) / 9), y = Y + 0.013, w = 0.15 + 0.05 * k.rand(); k.paint([PAVER, tint(PATCH, 0x8c8176), tint(SLAB, 0x857a6d), tint(PATCH, 0x7d7268)][(i * 3 + 1) % 4]).quad([bx - w, y, bz], [bx + w, y, bz], [ax + w, y, az], [ax - w, y, az]); }
  // Fish-cart rails, from the pier to the ice house, last used before anybody remembers.
  for (const o of [-0.3, 0.3]) {
    const mid = (t: number): V2 => { const u = 1 - t; return [216.1 * u * u * u + 3 * 220.6 * u * u * t + 3 * 221.9 * u * t * t + 222.2 * t * t * t, -2.05 * u * u * u - 3 * 2.0 * u * u * t - 3 * 6.2 * u * t * t - 12.4 * t * t * t]; };
    const n = 15, y = Y + 0.016, side = (i: number, q: number): V3 => { const t = i / n, a = mid(Math.max(0, t - 0.01)), b = mid(Math.min(1, t + 0.01)), p = mid(t), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * q, y, p[1] + (b[0] - a[0]) / l * q]; };
    for (let i = 0; i < n; i++) if (i !== 9 || o > 0) k.paint({ c: 0x6b625c, m: M.metal, vary: 0.08 }).quad(side(i, o + 0.028), side(i + 1, o + 0.028), side(i + 1, o - 0.028), side(i, o - 0.028));
  }
  compass(k);
  // Where the bus has come round every hour since it was new.
  // Each tyre leaves two or three scuffs, not a stripe.
  for (const [r, from, to] of [[6.72, 0.05, 0.93], [8.62, 0.0, 0.9]]) for (const [n, o] of [-0.15, -0.1, -0.06, 0.05, 0.1, 0.14].entries()) for (let i = 0; i < 26; i++) {
    const rub = Math.sin(i * 0.52 + r) + 0.5 * Math.sin(i * 1.31 + n * 2.1 + r * 3); if (rub < 0.15) continue;
    const at = (j: number) => HALF + (from + (to - from) * j / 26) * Math.PI, a = at(i), b = at(i + 1), w = 0.005 + 0.007 * rub, y = Y + 0.017, p = (t: number, q: number): V3 => [227.2 + Math.cos(t) * q, y, 2.9 - Math.sin(t) * q];
    k.paint({ c: n % 2 ? 0x5a4d45 : 0x64574d, m: M.ground, vary: 0.03 }).quad(p(a, r + o - w), p(a, r + o + w), p(b, r + o + w), p(b, r + o - w));
  }
  // A manhole, and a drain with a fish by it. Where the rain stands is up to the rain.
  k.at(223.9, Y + 0.014, 5.9, 0.3, k => { k.paint(P.iron).lathe([[0.36, 0], [0.34, 0.012], [0.001, 0.012]], 18, 0, 0, 0, { caps: false }); k.paint({ c: 0x4b4f52, m: M.metal }); for (let i = -3; i <= 3; i++) k.box(0.05, 0.007, 2 * Math.sqrt(0.1 - i * i * 0.0081) * 0.86, i * 0.09, 0.012, 0, { bottom: true }); });
  k.at(228.7, Y + 0.012, 8.14, 0, k => { k.paint(P.black); lay(k, -0.36, -0.17, 0.36, 0.17, 0.002); k.paint(P.iron); for (let i = 0; i < 9; i++) k.box(0.028, 0.02, 0.36, -0.33 + i * 0.083, 0, 0, { bottom: true }); for (const z of [-0.18, 0.18]) k.box(0.76, 0.022, 0.03, 0, 0, z, { bottom: true }); });
}
/** Painted one hot weekend by somebody confident. It points at the pier. */
function compass(k: Kit) {
  const { x, z, r } = S.rose, CREAM = tint(P.cream, 0xc9bfa6, { m: M.ground, vary: 0.12 }), BLUE = tint(P.teal, 0x51706f, { m: M.ground, vary: 0.12 });
  k.at(x, Y + 0.019, z, 0.37, k => {
    for (let i = 0; i < 40; i++) { if (k.rand() < 0.2) continue; const a = i / 40 * TAU, b = (i + 0.94) / 40 * TAU, w = 0.045 + k.rand() * 0.02, o = r + (k.rand() - 0.5) * 0.035, p = (t: number, q: number): V3 => [Math.cos(t) * q, 0, -Math.sin(t) * q]; k.paint(CREAM).quad(p(a, o - w), p(a, o + w), p(b, o + w), p(b, o - w)); }
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8 + (i % 3 - 1) * 0.045, l = (i % 2 ? 1.12 : 1.8) * (i === 5 ? 0.8 : 1), w = i % 2 ? 0.17 : 0.27, d: V2 = [Math.cos(a), -Math.sin(a)], s: V2 = [Math.sin(a), Math.cos(a)], tip: V3 = [d[0] * l, 0, d[1] * l], y = i % 2 ? 0 : 0.003;
      const at = (f: number, g: number): V3 => [d[0] * f + s[0] * g, y, d[1] * f + s[1] * g]; tip[1] = y;
      // Scuffed through where the bus goes over: the west arm is mostly gone.
      const worn = i === 4 ? 0.52 : 1, end = at(l * worn, 0), e2 = (g: number) => at(w * 1.15 + (l * worn - w * 1.15) * 0.98, g * (1 - worn));
      k.paint(CREAM).tri([0, y, 0], worn < 1 ? e2(-w) : end, at(w * 1.15, -w)); if (worn < 1) k.tri([0, y, 0], end, e2(-w));
      k.paint(BLUE).tri([0, y, 0], at(w * 1.15, w), end);
    }
    k.paint(CREAM); const letter = (t: string, a: number, h: number, q = r - 0.27) => k.push().move(Math.cos(a) * q, 0.002, -Math.sin(a) * q).turn(a - HALF).pitch(-HALF).letters(t, h, 0, -h / 2, 0, { weight: h * 0.17, hand: 0.05 }).pop();
    letter('N', HALF + 0.03, 0.36); letter('E', 0.05, 0.34); letter('S', -HALF - 0.04, 0.37);
  });
  // A second opinion, in a smaller brush.
  k.at(x + 0.35, Y + 0.021, z - r - 0.62, 0, k => { k.paint(tint(P.mustard, 0xb08a3c, { m: M.ground })); k.quad([-0.022, 0, 0.42], [0.022, 0, 0.42], [0.022, 0, 0], [-0.022, 0, 0]).tri([-0.1, 0, 0.02], [0.1, 0, 0.02], [0, 0, -0.17]).push().move(0.24, 0.001, 0.2).pitch(-HALF).letters('N', 0.2, 0, -0.1, 0, { weight: 0.035, hand: 0.1 }).pop(); });
}

function lanes(k: Kit) {
  const I = S.island, A = S.laneN, B = S.laneS, X = S.street;
  k.paint(JOINT); lay(k, 227, -17.4, X, 60, Y - 0.028);
  for (const [z0, z1] of [[A.z0, A.z1], [B.z0, B.z1]]) for (let x = 227; x < X;) { const e = Math.min(X, x + 2.6 + k.rand() * 2.4), m = z0 + (z1 - z0) * (0.45 + k.rand() * 0.1); for (const [a, b] of [[z0, m], [m, z1]]) { k.paint(k.rand() > 0.8 ? tint(TAR, 0x69635c) : TAR); lay(k, x, a, e, b, Y); } x = e; }
  // The nose of the island is round and the road is not.
  k.paint(TAR); { const r = (I.z1 - I.z0) / 2, p = (i: number): V3 => { const a = -HALF - i / 8 * Math.PI; return [I.x0 + r + Math.cos(a) * r, Y, I.z0 + r + Math.sin(a) * r]; }; for (let i = 0; i < 8; i++) k.tri([227, Y, i < 4 ? I.z0 : I.z1], p(i + 1), p(i)); }
  // Cuts in the tar, each from a different quarrel with the drains.
  for (const [x0, z0, x1, z1] of [[238.2, 9.1, 239.4, 13.2], [231.7, -6.6, 235.6, -5.7], [241.8, -4.8, 243.4, -1.3], [241.0, 10.2, 243.6, 11.3]]) { k.paint(PATCH); lay(k, x0, z0, x1, z1, Y + 0.013); }
  // Kerbs. One was hit in the first week and has leaned ever since.
  const kerb = (a: V2, b: V2) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 0.95)); k.at(a[0], Y - 0.05, a[1], Math.atan2(-dz, dx), k => { for (let i = 0; i < n; i++) { const w = l / n, x = i * w, h = 0.155 + (k.rand() - 0.5) * 0.012, o = (k.rand() - 0.5) * 0.02; k.paint(tint(WALL, 0x9a9386, { vary: 0.1 })); k.quad([x + 0.008, 0, o], [x + w - 0.008, 0, o], [x + w - 0.008, h - 0.025, o], [x + 0.008, h - 0.025, o]).quad([x + 0.008, h - 0.025, o], [x + w - 0.008, h - 0.025, o], [x + w - 0.008, h, o - 0.03], [x + 0.008, h, o - 0.03], true).quad([x + 0.008, h, o - 0.03], [x + w - 0.008, h, o - 0.03], [x + w - 0.008, h, -0.2], [x + 0.008, h, -0.2], true); } }); };
  // Shelter island, round at the river end so the bus can swing.
  const r = (I.z1 - I.z0) / 2, cz = (I.z0 + I.z1) / 2, cx = I.x0 + r, arc = Array.from({ length: 9 }, (_, i): V2 => { const a = -HALF - i / 8 * Math.PI; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
  kerb([X, I.z0], [cx, I.z0]); for (let i = 0; i < 8; i++) kerb(arc[i], arc[i + 1]); kerb([cx, I.z1], [X, I.z1]);
  kerb([X, B.z1 + 0.0], [227, B.z1]); kerb([227, A.z0], [X, A.z0]); kerb([227, B.z1], [227, 15.6]); kerb([227, -8.6], [227, A.z0]);
  // Pavements, set a hand higher than the road.
  k.paint(JOINT); lay(k, cx, I.z0 + 0.18, X, I.z1 - 0.18, UP - 0.028); for (let i = 0; i < 8; i++) k.tri([cx, UP - 0.028, cz], [cx + (arc[i + 1][0] - cx) * 0.95, UP - 0.028, cz + (arc[i + 1][1] - cz) * 0.95], [cx + (arc[i][0] - cx) * 0.95, UP - 0.028, cz + (arc[i][1] - cz) * 0.95]);
  pave(k, cx, I.z0 + 0.2, X, I.z1 - 0.2, UP, 0.92, 0.78, SLAB);
  for (const [q0, q1, n] of [[0, 1.3, 3], [1.3, 2.7, 6], [2.7, r - 0.17, 10]]) for (let i = 0; i < n; i++) { const g = 0.008, y = UP + (k.rand() - 0.5) * 0.01, a = HALF + i / n * Math.PI + g / Math.max(0.4, q1), b = HALF + (i + 1) / n * Math.PI - g / Math.max(0.4, q1), m = (a + b) / 2, p = (t: number, q: number): V3 => [cx + Math.cos(t) * q, y, cz - Math.sin(t) * q]; k.paint(k.rand() > 0.85 ? tint(SLAB, 0x8a7a68) : SLAB); if (q0) k.quad(p(a, q0 + g), p(a, q1 - g), p(m, q1 - g), p(m, q0 + g)).quad(p(m, q0 + g), p(m, q1 - g), p(b, q1 - g), p(b, q0 + g)); else k.tri([cx, y, cz], p(a, q1 - g), p(b, q1 - g)).fan([0, 1, 2, 3, 4].map(s => p(a + (b - a) * s / 4, q1 - g))); }
  k.paint(JOINT); lay(k, 227.2, B.z1 + 0.18, X, 15.6, UP - 0.028); pave(k, 227.2, B.z1 + 0.2, X, 15.6, UP, 0.95, 1.08, SLAB); k.paint(P.timber).box(X - 227.2, 0.13, 0.05, (X + 227.2) / 2, Y - 0.02, 15.62, { bottom: true });
  // North of the lane: brick round the oak, then the bait shop's front.
  k.paint(JOINT); lay(k, 227, -18.2, X, A.z0 - 0.2, UP - 0.128); pave(k, 227.02, -17.2, 227.2, A.z0 - 0.4, Y, 0.18, 0.8, QUAY); pave(k, 230.85, -18.05, 234.9, -17.2, Y, 1.0, 0.85, tint(SLAB, 0x847c70)); const beds = (x: number, z: number) => Math.hypot(x - S.oak.x, z - S.oak.z) < 2.75;
  for (let x = 227.2; x < X - 0.5;) { const e = Math.min(X, x + 1.7 + k.rand() * 1.1); for (let z = -17.2; z < A.z0 - 0.4;) { const f = Math.min(A.z0 - 0.2, z + 1.5 + k.rand() * 1.2); if (beds((x + e) / 2, (z + f) / 2)) { k.paint({ ...P.dirt, c: 0x6b5a48 }); lay(k, x, z, e, f, Y - 0.012); } else { const lift = 0.05 * Math.max(0, 1 - (Math.hypot((x + e) / 2 - S.oak.x, (z + f) / 2 - S.oak.z) - 2.2) / 2.4), j = () => Y + (k.rand() - 0.3) * (0.012 + lift); k.paint(k.rand() > 0.86 ? SLAB : tint(PAVER, k.rand() > 0.5 ? 0x806757 : 0x765f54)).quad([x + 0.01, j(), f - 0.01], [e - 0.01, j(), f - 0.01], [e - 0.01, j(), z + 0.01], [x + 0.01, j(), z + 0.01]); } z = f; } x = e; }
}

/** Iron, stone and timber stumps along the river edge. No two came from the same place. */
function bollards(k: Kit) {
  const x = 215.45;
  const mush = (z: number, lean = 0, h = 1) => k.at(x, Y, z, 0, k => k.roll(lean).paint(P.iron).lathe([[0.17, 0], [0.15, 0.06], [0.105, 0.16], [0.1, 0.42 * h], [0.17, 0.5 * h], [0.18, 0.57 * h], [0.12, 0.63 * h]], 12, 0, 0, 0));
  mush(3.75); k.paint(P.rope); for (let i = 0; i < 3; i++) k.push().move(x, Y + 0.2 + i * 0.045, 3.75).pitch(HALF).torus(0.128, 0.022, 0, 0, 0, 12, 4).pop();
  // An old gun, muzzle up, with a ball in it.
  k.at(x + 0.05, Y, 6.5, 0, k => k.roll(-0.03).paint(P.black).lathe([[0.17, 0], [0.165, 0.3], [0.185, 0.32], [0.185, 0.37], [0.155, 0.4], [0.14, 0.74], [0.165, 0.78], [0.165, 0.84], [0.11, 0.85]], 12).paint(P.iron).ball(0.105, 0.1, 0.105, 0, 0.86, 0, 9, 5));
  // The one the bus found. Teal on it still.
  mush(9.15, -0.24, 1.08); k.at(x, Y, 9.15, 0, k => k.roll(-0.24).paint(tint(P.teal, 0x4a7574)).quad([0.103, 0.24, 0.05], [0.103, 0.26, -0.05], [0.106, 0.43, -0.03], [0.106, 0.4, 0.05]).quad([0.172, 0.51, 0.04], [0.172, 0.51, -0.06], [0.182, 0.56, -0.05], [0.182, 0.56, 0.03]));
  k.at(x + 0.1, Y, 11.9, 0.2, k => { k.ground(Y, 0.5, 0.7).paint(P.pile).lathe([[0.16, 0], [0.155, 0.55], [0.13, 0.56], [0.125, 0.62], [0.15, 0.64], [0.15, 0.78]], 9, 0, 0, 0, { flat: true }).noGround(); k.paint(P.rust).lathe([[0.158, 0.74], [0.16, 0.8], [0.09, 0.83]], 9, 0, 0, 0); });
  k.at(x, Y, 14.5, 0, k => k.paint(tint(WALL, 0x9d978b)).lathe([[0.19, 0], [0.18, 0.4], [0.15, 0.53], [0.07, 0.58]], 7, 0, 0, 0));
  // A ship's anchor, because it was heavy and it was there.
  k.at(x + 0.35, Y, 21.2, 0.5, k => { k.push().move(0, 0.1, 0).pitch(-0.32).paint(P.iron).beam([0, 0, 0], [0, 1.5, 0], 0.09, 0.11).tube([[-0.62, 0.42, 0], [-0.4, 0.1, 0], [0, -0.02, 0], [0.4, 0.1, 0], [0.62, 0.42, 0]], 0.055, 6).torus(0.13, 0.022, 0, 1.6, 0, 10, 4); k.paint(P.timber).beam([0, 1.36, -0.55], [0, 1.36, 0.55], 0.1); k.paint(P.iron).tri([-0.75, 0.32, 0.02], [-0.48, 0.34, 0.02], [-0.6, 0.66, 0.02]).tri([0.48, 0.34, 0.02], [0.75, 0.32, 0.02], [0.6, 0.66, 0.02]).pop(); });
  k.paint(P.iron).sag([x, Y + 0.5, 14.5], [x + 0.1, Y + 0.7, 11.9], 0.2, 0.016, 9, 4);
  for (const [z, r] of [[3.75, 0.2], [6.5, 0.2], [9.15, 0.24], [11.9, 0.19], [14.5, 0.2], [21.2, 0.5]] as const) k.solid(r * 2, r * 2, x + 0.05, z, Y, 0.8, true);
}

function clockPost(k: Kit) {
  const { x, z } = S.clock;
  k.at(x, UP, z, 0, k => {
    k.ground(UP, 0.7, 0.7).paint(P.riverDark).lathe([[0.3, 0], [0.3, 0.12], [0.24, 0.16], [0.2, 0.5], [0.22, 0.54], [0.13, 0.62], [0.085, 0.78], [0.075, 2.3], [0.11, 2.34], [0.075, 2.4], [0.07, 2.72]], 10, 0, 0, 0, { caps: false }).noGround();
    k.paint(P.brass).lathe([[0.112, 2.32], [0.112, 2.36]], 10, 0, 0, 0, { caps: false });
    // Two faces, back to back in a drum. The game supplies the time.
    k.push().move(0, 3.05, 0).turn(HALF).pitch(HALF).paint(P.riverDark).lathe([[0.36, -0.13], [0.39, -0.1], [0.39, 0.1], [0.36, 0.13]], 20, 0, 0, 0, { caps: true }).pop();
    for (const s of [-1, 1]) { k.push().move(s * 0.132, 3.05, 0).turn(s * HALF); face(k, 0.335); k.anchor(s < 0 ? 'square.clock' : 'square.clockEast', 0, 0, 0.012).pop(); }
    k.paint(P.riverDark).lathe([[0.05, 3.42], [0.12, 3.46], [0.03, 3.54], [0.03, 3.62]], 8, 0, 0, 0, { caps: false }); k.paint(P.iron).lathe([[0.2, 3.94], [0.06, 4.04], [0.02, 4.12]], 9, 0, 0, 0, { caps: false }); for (let i = 0; i < 4; i++) { const a = i * HALF + 0.4; k.beam([Math.cos(a) * 0.05, 3.6, Math.sin(a) * 0.05], [Math.cos(a) * 0.17, 3.95, Math.sin(a) * 0.17], 0.014); } bulb(k, 0, 3.78, 0, 0.09); k.light(0, 3.7, 0, { r: 10, p: 0.85, name: 'square.lamp' });
    // At reading height: a card in one hand, and further down the same subject in another.
    k.push().turn(-HALF + 0.5); note(k, 0, 1.5, 0.082, 0.17, 0.13, 1, 0.06); k.paint(tint(P.paper, 0x3c4a63)).letters('LOST', 0.024, 0, 1.522, 0.09, { weight: 0.005, hand: 0.1 }).letters('ONE OAR', 0.021, 0, 1.483, 0.09, { weight: 0.0045, hand: 0.1 }).pop();
    // Everybody says under the clock, so somebody built an under. One board has never been found.
    for (let i = 0; i < 7; i++) {
      const g = 0.012, a = RING.from + i * RING.step + g, b = a + RING.step - g * 2, p = (t: number, q: number, h: number): V3 => [Math.sin(t) * q, h, Math.cos(t) * q]; k.paint(i === 2 ? tint(P.oxblood, 0x7d4438, { vary: 0.08 }) : tint(P.pier, i % 3 ? 0x8a7255 : 0x9c835f, { vary: 0.06 }));
      for (const [q0, q1] of i === 5 ? [[0.38, 0.575]] : [[0.38, 0.575], [0.59, 0.8]]) k.quad(p(a, q1, 0.44), p(b, q1, 0.44), p(b, q0, 0.44), p(a, q0, 0.44)); if (i !== 5) k.quad(p(a, 0.8, 0.395), p(b, 0.8, 0.395), p(b, 0.8, 0.44), p(a, 0.8, 0.44));
      k.paint(P.riverDark).beam(p(a, 0.15, 0.3), p(a, 0.77, 0.405), 0.03, 0.045); if (i % 2 === 0) k.beam(p(a, 0.66, 0), p(a, 0.7, 0.39), 0.035);
    }
    k.solid(0.5, 0.5, 0, 0, 0, 2.2, true).solid(1.1, 1.1, 0, 0, 0, 0.45, true);
  });
}
/** Seat round the clock post, as bearings: where it starts, how wide a board is, and the good place to sit. */
const RING = { from: -0.7, step: TAU / 8, c2: -0.31 };
/** Lamp standard, timber foot and iron neck. */
function lampPost(k: Kit, x: number, y: number, z: number, turn: number, name: string, h = 3.9) {
  k.at(x, y, z, turn, k => {
    k.ground(y, 0.8, 0.7).paint(P.timber).lathe([[0.1, 0], [0.095, 0.9], [0.075, 0.96], [0.065, h]], 8, 0, 0, 0, { flat: true }).noGround(); k.paint(P.rust).lathe([[0.106, 0.8], [0.104, 0.87]], 8, 0, 0, 0, { caps: false }); gooseneck(k, 0, h - 0.35, 0.05, 0.62, P.riverDark, 0.23); k.light(0, h - 0.55, 0.7, { r: 10, p: 0.8, name }); k.solid(0.26, 0.26, 0, 0, 0, 2.2, true);
  });
}


/** Drift of the ground: 0 worn through, 1 thick with grass. */
export const drift = (x: number, z: number) => 0.5 + 0.27 * Math.sin(x * 0.61 + z * 0.33) + 0.23 * Math.sin(z * 0.87 - x * 0.42 + 2);
export const path = (x: number, z: number) => z > 14 && z < 60 && (Math.abs(x - (221.2 + (Math.min(z, 25) - 14) * 0.26 - Math.max(0, z - 25) * 0.12)) < 1.35 || (z > 22.6 && z < 25.2) || (x < 218.8 && z < 41) || (x > 230 && z > 45.5 && z < 57));
/** Soft ground on a loose grid. Corners are shared, so nothing gapes and nothing looks laid. */
function turf(k: Kit, x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, paint: (x: number, z: number) => Paint, lump = 0.02, lift = 0) {
  const g = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j): V3 => { const rim = i === 0 || j === 0 || i === nx || j === nz, q = rim ? 0 : 0.34; return [x0 + (x1 - x0) * (i + (k.rand() - 0.5) * q * 2) / nx, Y + (rim ? j === 0 ? lift : 0 : (k.rand() - 0.3) * lump), z0 + (z1 - z0) * (j + (k.rand() - 0.5) * q * 2) / nz]; }));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [a, b, c, d] = [g[i][j + 1], g[i + 1][j + 1], g[i + 1][j], g[i][j]]; k.paint({ ...paint((a[0] + c[0]) / 2, (a[2] + c[2]) / 2), wind: SOFT }).quad(a, b, c, d); }
}
const lawn = (x: number, z: number): Paint => { if (path(x, z)) return tint(SHELL, drift(x, z) > 0.5 ? 0xa89c82 : 0x9c9078, { vary: 0.03 }); const d = drift(x, z); return d < 0.24 ? tint(P.dirt, 0x7f7452, { vary: 0.03 }) : tint(GRASS, d < 0.5 ? 0x6f7049 : d < 0.76 ? 0x676d48 : 0x5d6744); };
function softGround(k: Kit) {
  turf(k, 217.2, 14.6, 227, 25.1, 7, 7, lawn); turf(k, 227, 15.6, 245, 25.1, 12, 6, lawn, 0.02, UP - Y - 0.012); k.paint({ ...tint(GRASS, 0x676d48), wind: SOFT }); const heel: V3[] = [[227, Y + 0.012, 17.18], [226.2, Y + 0.012, 16.35], [226.25, Y + 0.012, 15.25], [227, Y + 0.012, 14.75]]; for (let i = 0; i < 3; i++) k.tri([227, UP - 0.012, 15.6], heel[i + 1], heel[i]); turf(k, 217.2, 25.1, 220.02, 40.05, 2, 9, lawn); turf(k, 217.2, 40.05, 245, 60, 16, 12, lawn);
  // The alley behind the bait shop: shell, cinders, and whatever fell off a cart.
  const alley = (x: number, z: number): Paint => z < S.north + 1.87 && x > 226 ? tint(GRASS, drift(x, z) < 0.6 ? 0x727545 : 0x687041) : Math.abs(z + 29.6) < 1.3 || (x > 236.4 && x < 239.6) ? tint(SHELL, 0x8f8471, { vary: 0.03 }) : drift(x + 9, z) > 0.62 ? tint(GRASS, 0x737350) : tint(P.dirt, drift(x, z) > 0.5 ? 0x7f755b : 0x7a6f56, { vary: 0.03 });
  turf(k, 224, S.north, 245, -26.9, 11, 3, alley); turf(k, 234.9, -26.9, 245, -17.2, 5, 5, alley); shoreGround(k);
  pave(k, S.wall + 0.67, 25, S.quay, 60, Y, 1.27, 1.7, QUAY);
}


/** Half a channel buoy, right way up at last, with the river still on it. */
function buoyPlanter(k: Kit) {
  k.at(229.0, UP, 6.35, 0.4, k => {
    // It was round underneath. Two railroad ties, sawn to fit, see to that.
    for (const s of [-1, 1]) { k.paint({ ...P.timber, vary: 0.08 }).soft(1.02, 0.15, 0.17, 0, 0, s * 0.27, 0.014); for (const e of [-1, 1]) k.push().move(e * 0.40, 0.15, s * 0.27).roll(e * 0.60).soft(0.20, 0.07, 0.15, 0, 0, 0, 0.012).pop(); }
    k.push().move(0, 0.09, 0).ground(UP, 0.4, 0.7).worn(0.62).paint({ c: 0x4d6a58, m: M.metal, vary: 0.02 }).lathe([[0.02, 0], [0.20, 0.014], [0.36, 0.055], [0.47, 0.115], [0.55, 0.20], [0.60, 0.31], [0.622, 0.42]], 26, 0, 0, 0, { caps: false }).paint({ c: 0x7a5442, m: M.metal }).lathe([[0.622, 0.42], [0.650, 0.425], [0.652, 0.440], [0.632, 0.446], [0.632, 0.50], [0.618, 0.512], [0.602, 0.500], [0.598, 0.40]], 26, 0, 0, 0, { caps: false }).noGround();
    // The seam the yard welded, the lug it hung by, and its number, for anybody looking for it.
    k.paint({ c: 0x44594c, m: M.metal }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.ball(0.013, 0.013, 0.013, Math.cos(a) * 0.641, 0.468, Math.sin(a) * 0.641, 6, 4); } k.paint(P.cream).push().move(0, 0.285, 0.590).pitch(0.42).letters('7', 0.2, 0, -0.1, 0.006, { weight: 0.035 }).pop();
    k.worn(0.08).paint({ ...P.dirt, c: 0x3a2a1e }).lathe([[0.60, 0.44], [0.40, 0.462], [0.001, 0.470]], 22, 0, 0, 0, { caps: false });
    bush(k, -0.18, 0.45, 0.08, { r: 0.30, h: 0.40, seed: 71, leaf: { ...GREEN.shrub, c: 0x4d6b38 }, size: 0.19, stems: false, n: 34, bloom: 0xc05468, much: 46 }); bush(k, 0.27, 0.45, 0.20, { r: 0.21, h: 0.26, seed: 72, leaf: { ...GREEN.shrub, c: 0x6d7f58 }, size: 0.13, stems: false, n: 26 }); bush(k, 0.20, 0.45, -0.24, { r: 0.25, h: 0.30, seed: 73, leaf: { ...GREEN.shrub, c: 0x55703a }, size: 0.16, stems: false, n: 28, bloom: 0xd0912f, much: 50 });
    // Something that has found its own way over the side, and down.
    for (let i = 0; i < 15; i++) { const a = 0.55 + 0.80 * k.rand(), down = i / 15, q = 0.645 + 0.03 * k.rand(), l = 0.13 + 0.05 * k.rand(), c = Math.cos(a), s = Math.sin(a), d: V3 = [c * 0.35 + s * (k.rand() - 0.5) * 0.9, -0.80, s * 0.35 - c * (k.rand() - 0.5) * 0.9]; k.paint({ ...GREEN.shrub, c: i % 3 ? 0x5f7a45 : 0x738a4e, wind: 0.3 }).spray([c * q, 0.53 - 0.30 * down, s * q], d, [-s, 0, c], l, l * 0.9, { out: [c, 0.35, s], dim: 0.70, tip: 1, rows: 1, flip: i % 2 > 0 }); } k.worn().pop();
    k.solid(1.2, 1.2, 0, 0, 0, 0.6, true);
  });
}

/** The shore's own shape: mud, shell, then a bank. */
export const top = (x: number, z: number) => { const s = 219 + (z + 60) * -0.09 + 1.2 * Math.sin(z * 0.45), t = Math.max(0, Math.min(1, (x - (s - 12)) / 14)); return -1.7 + 3.8 * (t * t * (3 - 2 * t)) + (t > 0.98 ? 0 : (Math.sin(x * 1.7 + z * 2.3) * 0.05)); };
function shoreGround(k: Kit) {
  const n = S.north, xs = [203, 206, 208.5, 211, 213.5, 216, 218.6, 221, 224, 228, 232, 236.5, 241, 245], zs = [-60, -57, -54, -51, -48, -45, -42, -39, -36, n];
  const g = xs.map((x, i) => zs.map((z, j): V3 => { const rim = i === 0 || j === 0 || i === xs.length - 1 || j === zs.length - 1, a = rim ? x : x + (k.rand() - 0.5) * 1.5, b = rim ? z : z + (k.rand() - 0.5) * 1.7; return [a, top(a, b), b]; }));
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const [a, b, c, d] = [g[i][j + 1], g[i + 1][j + 1], g[i + 1][j], g[i][j]], x = (a[0] + c[0]) / 2, z = (a[2] + c[2]) / 2, h = (a[1] + b[1] + c[1] + d[1]) / 4, q = drift(x, z); k.paint({ ...(h < 0.25 ? tint(P.mud, q > 0.5 ? 0x5a5044 : 0x524a40, { vary: 0.03 }) : h < 1.5 ? tint(SHELL, q > 0.5 ? 0x9c8f73 : 0x8d8269, { vary: 0.03 }) : Math.abs(z + 40) < 2.4 || q < 0.3 ? tint(P.dirt, 0x7f7454, { vary: 0.03 }) : tint(GRASS, q < 0.6 ? 0x727545 : 0x687041)), wind: SOFT }).quad(a, b, c, d); }
  // End of the quay, stepped back into the bank, and what the last joint is bedded on.
  k.paint({ c: 0x2e2a24, m: M.stone, vary: 0 }); lay(k, 214.3, n - 0.3, 224.2, n + 0.25, Y - 0.03);
  k.paint(WALL).quad([222, 1.0, n], [213.95, -2.3, n], [213.95, Y, n], [222, Y, n]);
}


function floors(k: Kit) {
  const st = S.steps, X = S.street, I = S.island, e = S.wall + 0.45;
  flat(k, e, st.z0 - 0.05, 227.1, -N, Y); flat(k, 216, -N - 0.05, 227.1, N + 0.05, Y); flat(k, e, N, 227.1, 25.0, Y); flat(k, st.x + 0.15, -33, 224, st.z0 + 0.05, Y); flat(k, e, -33, st.x + 0.2, st.end - 0.1, Y);
  ramp(k, 214.82, Y, st.z0, 214.82, st.low, st.z1, 1.2); flat(k, 214.1, st.end + 0.1, st.x - 0.1, st.z1 + 0.05, st.low);
  flat(k, 224, -17, X, S.laneN.z1 + 0.05, Y); flat(k, 227, S.laneS.z0, X, S.laneS.z1, Y);
  const r = (I.z1 - I.z0) / 2, cx = I.x0 + r; flat(k, 227, I.z0 - 0.05, cx, I.z1 + 0.05, Y); flat(k, cx - 0.02, I.z0, X, I.z1, UP);
  for (let i = 0; i < 20; i++) { const z = I.z0 + (i + 0.5) * r / 10, h = Math.sqrt(r * r - (z - I.z0 - r) ** 2); flat(k, cx - h, z - r / 20, cx, z + r / 20, UP); }
  flat(k, 227.2, S.laneS.z1, X, 15.6, UP); flat(k, 227, 15.5, X, 25, Y); ramp(k, 236, UP, 15.55, 236, Y, 17.2, 18);
  flat(k, 235.1, -33, X, -16.9, Y); flat(k, 230.8, -17.8, 235.2, -16.9, Y); flat(k, 216, -58, X, -32.9, Y); flat(k, e, 24.9, 219.9, 60, Y); flat(k, 219.8, 40.1, X, 60, Y);
}
function people(k: Kit) {
  // Seats first: river bench, west side of the oak, its shade, the buoy's rim, the saloon bench.
  const o = S.oak; k.mark('square.c1', 217.75, Y, 16.95, -HALF, 'sit', 0.45).mark('square.c3', o.x - 1.79, Y, o.z + 0.44, -HALF + 0.25, 'sit', 0.45).mark('square.c4', o.x - 3.0, Y, o.z - 1.9, 0.9, 'stand').mark('square.c7', 229.23, UP, 6.89, 0.4, 'perch', 0.5).mark('square.saloon', 238.2, UP, 14.95, Math.PI, 'sit', 0.45).mark('square.bench', 229.34, UP, 4.82, -HALF, 'sit', 0.45).mark('square.bench1', 229.34, UP, 3.93, -HALF, 'sit', 0.45).mark('square.sun', 225.5, Y, 6.3, HALF + 0.37);
  k.mark('landing.step', 216.75, Y, 0.55, HALF).mark('landing.kerb', 231.0, UP, 7.45, 0).mark('landing.crabber', 215.0, Y, -15.85, -HALF).mark('landing.tables', 217.0, Y, -15.35, -HALF - 0.25);
  k.mark('square.c0', 216.1, Y, 6.9, -HALF + 0.2, 'stand').mark('square.c2', S.clock.x + 0.8 * Math.sin(RING.c2), UP, S.clock.z + 0.8 * Math.cos(RING.c2), RING.c2, 'stand', 0.44).mark('square.c5', 215.35, Y, -22.9, -HALF + 0.1, 'stand').mark('square.c6', 222.3, Y, 23.6, Math.PI - 0.5, 'stand').mark('square.c8', 226.7, Y, -15.6, Math.PI + 0.2, 'stand').mark('square.c9', 221.4, Y, -17.7, 0.5, 'stand');
  k.anchor('landing.drain', 228.7, Y, 8.14).anchor('landing.rose', S.rose.x, Y, S.rose.z).anchor('landing.waterSteps', 214.9, S.steps.low, -20.6);
}

/** Everything flat, from the weed to the kerb, and the iron that stands on it. */
export function landingGround(): Mesh {
  const k = new Kit(1909);
  quayWall(k); square(k); lanes(k); softGround(k); bollards(k); clockPost(k); buoyPlanter(k);
  lampPost(k, 218.7, Y, 13.4, 0.9, 'quay.lamp'); lampPost(k, 242.4, Y, -8.1, 0.4, 'corner.lamp', 4.1);
  // The other half of the correspondence, on the other post.
  k.at(218.7, Y, 13.4, -0.7, k => { note(k, 0, 1.44, 0.1, 0.18, 0.14, 1, -0.05, tint(P.paper, 0xe2d6b4)); k.paint(tint(P.paper, 0x6b3a2a)).letters('FOUND', 0.024, 0, 1.462, 0.108, { weight: 0.005, hand: 0.14 }).letters('ONE OAR', 0.021, 0, 1.42, 0.108, { weight: 0.0045, hand: 0.14 }); });
  // Last of the quay stones, cut to fit round the steps and the pier.
  for (const [a, z0, b, z1] of [[214.68, S.steps.z0 + 0.01, 215.505, -16.045], [215.52, -21.855, 215.96, -21.215], [215.98, -21.855, 216.35, -20.77], [215.98, -20.755, 216.35, -19.7], [215.98, -19.685, 216.35, -18.93], [215.98, -18.915, 216.35, -17.83], [215.98, -17.815, 216.35, -16.68], [215.52, -3.63, 216.35, -3.13]] as const) k.paint(QUAY), lay(k, a, z0, b, z1, Y - 0.003);
  // Cinders behind the ice house, where the shop's wall stands back.
  k.paint({ ...tint(P.dirt, 0x7c725a), wind: SOFT }); for (let i = 0; i < 3; i++) lay(k, 230.7 + i * 1.4, -26.9, 232.1 + i * 1.4, -25.95, Y);
  floors(k); people(k);
  return bleed(finish(k));
}
