// Front Street, from the kerb down. A tram once came out of its shed at the
// south end, ran along here and met the ferry. The rails are still under the tar
// wherever nobody has needed the iron.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { JOINT, LAWN, SANDY, TARMAC, ease, grassC, heap, patchy, shade, slab, spread, thin, threads, trail } from '../../land/spread.ts';
import { P } from '../palette.ts';
import { bench, blot, bulb, clamp, dip, HALF, hash, lay, lerp, lit, note, pipe, rod, stripe, tint } from './bits.ts';
import { LANES, RISE, STREET, UP, Y, flat } from './plan.ts';
import { reeds, weed } from './green.ts';
import { pools } from './rooms.ts';
import { bicycle, buffer, dustbin, milk, shoe, wheelie } from './things.ts';

const S = STREET, TAR: Paint = { c: 0x4c4845, m: M.ground, v: 1, vary: 0.02 }, FLAG: Paint = { c: 0x8b8578, m: M.ground, v: 6, vary: 0.09 }, POUR: Paint = { c: 0x8f8a80, m: M.ground, v: 6, vary: 0.05 }, KERB: Paint = { c: 0x7d7a74, m: M.stone, vary: 0.1 }, RAIL: Paint = { c: 0x74706a, m: M.metal, vary: 0.05 };
/** Height of the road across its width. */
export function camber(x: number): number { const t = clamp(Math.abs(x - S.crown) / (S.east - S.crown)); return Y + 0.05 - 0.1 * t * t; }

/** Rails, laid as one curve out of the shed, along the street and round to the landing. */
const TRACK: V2[] = (() => { const c = (S.rails[0] + S.rails[1]) / 2, out: V2[] = [[S.line + 0.4, 38.1], [S.east + 0.4, 38.0]]; for (let i = 1; i <= 7; i++) { const a = i / 8 * HALF; out.push([S.east + 0.2 - (S.east + 0.2 - c) * Math.sin(a), 38 - 5.4 * (1 - Math.cos(a))]); } for (let z = 31; z > 3; z -= 4) out.push([c, z]); for (let i = 0; i <= 8; i++) { const a = i / 8 * HALF; out.push([c - (c - 244.9) * (1 - Math.cos(a)), 2.4 - 6 * Math.sin(a)]); } return out; })();
/** Which lengths of rail still show. */
const bare = (i: number, s: number) => ![5, 6, 11, 16].includes(i) && !(i === 13 && s > 0) && !(i === 8 && s < 0);

/** How little anybody does for this stretch: nothing at all past the last lamp at either end. */
const wild = (z: number) => Math.max(ease(-56, -74, z), ease(60, 78, z));
/** Sand in the gutters, out of the lane where the carts come, and right over the road where nobody is paid to keep it off. */
function grit(x: number, z: number): number {
  const n = patchy(x, z, 1.7), w = wild(z), mouth = LANES.some(([a, b]) => z > a + 0.3 && z < b - 0.3) && x < S.crown ? 0.25 : 1, e = Math.min(x - S.west, S.east - x), lane = 1 - ease(0.2, 3.4, Math.hypot(Math.max(0, Math.abs(z - 46.5) - 2.2), S.line - x));
  return clamp(Math.max((1 - ease(0, 0.8 + 1.3 * w, e)) * (0.2 + 0.85 * n + 0.6 * w) * mouth, lane * (0.55 + 0.7 * n), 0.62 * w * ease(0.42, 0.75, patchy(x, z, 2.6))));
}
/** And on the pavements: along the foot of a wall, and wherever a broom turns round. */
const swept = (x: number, z: number): number => { const n = patchy(x, z, 1.5), wall = Math.min(Math.abs(x - S.x0), Math.abs(x - S.line)); return clamp((1 - ease(0, 0.55, wall)) * (0.05 + 0.75 * n) + (0.3 + 0.7 * wild(z)) * ease(0.55, 0.85, n) + 0.8 * (1 - ease(0, 1.6, Math.min(Math.abs(z - 43.6), Math.abs(z - 49.4), Math.abs(z + 60), Math.abs(z - 62)))) * n); };
/** Out to the landing and up to the Rise, flush with both. */
const fall = (x: number) => x < S.crown ? lerp(Y, camber(S.west), (x - S.x0) / (S.west - S.x0)) : lerp(camber(S.east), 2.16, (x - S.east) / (S.line - S.east));
function road(k: Kit) {
  // Whatever was here before the road. It shows where the road has worn through.
  k.paint(SANDY); lay(k, S.x0, S.z0, 264.05, S.z1, 1.94);
  const xs = [S.west, S.west + 0.4, 247.7, S.crown, 250.2, S.east - 0.4, S.east], zs: number[] = []; for (let z = S.z0; z < S.z1; z += 6.27) zs.push(z); zs.push(S.z1); for (const p of POLES) if (p.lamp) { const l = p.z + p.lean[1] * 5.6 / p.h; for (const d of [-4.4, -2.4, 0, 2.4, 4.4]) zs.push(l + d); } zs.sort((a, b) => a - b); for (let i = zs.length - 2; i > 0; i--) if (zs[i + 1] - zs[i] < 0.7 || zs[i] - zs[i - 1] < 0.7) { if (!POLES.some(p => p.lamp && Math.abs(p.z + p.lean[1] * 5.6 / p.h - zs[i]) < 0.01)) zs.splice(i, 1); }
  spread(k, TARMAC, xs, zs, (x, z) => ({ y: camber(x), bare: grit(x, z), c: shade(TARMAC.c, 0x67625b, 0.75 * patchy(x, z, 7)) }));
  // Out to the landing and up to the Rise, flush.
  for (const [a, b] of LANES) spread(k, TARMAC, [S.x0, S.west], threads(a, b, 1.9, [a, b], [0, 0.55]), (x, z) => { const inn = x < S.x0 + 0.1; return { y: fall(x), bare: inn ? (1 - ease(0, 0.75, Math.min(z - a, b - z))) * (0.25 + 0.95 * patchy(x, z, 1.6)) : grit(x, z), c: inn ? shade(TARMAC.c, 0x6d675f, 0.6 * patchy(x, z, 5)) : shade(TARMAC.c, 0x67625b, 0.75 * patchy(x, z, 7)) }; });
  spread(k, TARMAC, [S.east, S.line], threads(RISE.z0, RISE.z1, 1.6), (x, z) => ({ y: fall(x), bare: x > S.east ? 0.75 * patchy(x, z, 1.1) : grit(x, z) }));
  // Patches, each with its own reason and its own shade.
  for (const [x, z, w, d, c] of [[249.9, -31, 1.5, 3.2, 0x43403d], [247.6, -14.6, 1.2, 1.9, 0x4e4a47], [250.2, 11.4, 1.7, 1.3, 0x3b3938], [247.7, 21.5, 1.1, 4.2, 0x46433f], [249.8, 47, 2.2, 1.5, 0x3e3c3a], [248.4, -49, 1.0, 5.2, 0x484541], [249.4, 64, 1.5, 2.6, 0x454240]] as const) heap(k, TARMAC, x, z, w * 0.62, d * 0.6, { y: camber, lift: 0.009, mid: 0.02, edge: 0.84, rim: grit, c: (_x, _z, t) => shade(shade(c, TARMAC.c, 0.35), TARMAC.c, t), seed: Math.abs(Math.round(z)) });
  // Water board lid, worn to a shine by the bus.
  k.at(248.0, camber(248) + 0.012, 11.0, 0.4, k => { k.paint(P.iron).lathe([[0.34, -0.03], [0.34, 0], [0.31, 0.002]], 16).paint(P.steel).lathe([[0.27, 0], [0.24, 0.004], [0.1, 0.004]], 14, 0, 0.001, 0); k.push().pitch(-HALF).paint(P.iron).letters('BELLWETHER', 0.05, 0, 0.12, 0.007, { weight: 0.008 }).letters('WATER', 0.05, 0, -0.16, 0.007, { weight: 0.008 }).pop(); });
}
function rails(k: Kit) {
  const side = (i: number, s: number): V3 => { const a = TRACK[Math.max(0, i - 1)], b = TRACK[Math.min(TRACK.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), x = TRACK[i][0] - dz / l * s * 0.56, z = TRACK[i][1] + dx / l * s * 0.56; return [x, x > S.east ? 2.215 : (x < S.west ? fall(x) : camber(x)) + 0.008, z]; };
  // Poured over them by hand, and wherever it has come away the iron shows.
  for (const s of [-1, 1]) trail(k, TAR, TRACK.map((_, i): V2 => { const p = side(i, s); return [p[0], p[2]]; }), 0.27, { y: x => x > S.east ? 2.215 : (x < S.west ? fall(x) : camber(x)) + 0.006, lift: 0, mid: 0.02, rim: grit, step: 4, c: (_x, _z, t) => shade(TAR.c, TARMAC.c, t), seed: s + 3 });
  for (let i = 0; i + 1 < TRACK.length; i++) for (const s of [-1, 1]) {
    const a = side(i, s), b = side(i + 1, s); if (!bare(i, s)) continue; k.paint(RAIL); stripe(k, [a[0], a[2]], [b[0], b[2]], 0.06, a[1] + 0.004, b[1] + 0.004); k.paint(P.black); const n = s * 0.045, dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); stripe(k, [a[0] + dz / l * n, a[2] - dx / l * n], [b[0] + dz / l * n, b[2] - dx / l * n], 0.03, a[1] + 0.002, b[1] + 0.002);
  }
}
function kerbs(k: Kit) {
  const run = (side: -1 | 1, from: number, to: number) => {
    const x = side < 0 ? S.west : S.east, back = x + side * 0.2, X = [Math.min(x, back), Math.max(x, back)] as const;
    k.paint(JOINT); lay(k, X[0], from, X[1], to, UP - 0.013);
    for (let z = from; z < to - 0.05;) {
      const l = Math.min(to - z, to - z < 1.7 ? to - z : 0.85 + k.rand() * 0.6), e = z + l - 0.012, top = UP + (k.rand() - 0.5) * 0.012, chip = k.rand() > 0.9 ? 0.03 : 0, foot = camber(x) - 0.02; k.paint(KERB); dip(k); lay2(k, X[0], z, X[1], e, top);
      if (side < 0) k.quad([x, foot, e], [x, foot, z], [x - chip, top, z], [x - chip, top, e], true); else k.quad([x, foot, z], [x, foot, e], [x + chip, top, e], [x + chip, top, z], true); z += l;
    }
  };
  const skip = (side: -1 | 1): [number, number][] => side < 0 ? [[-60, -7.4], [-0.5, 7.9], [13.4, 62]] : [[-60, RISE.z0], [RISE.z1, 43.6], [49.4, 62]]; for (const s of [-1, 1] as const) for (const [a, b] of skip(s)) run(s, a, b);
  // Dropped ends where the kerb gives up: a hand of cement and somebody's wheel through it.
  for (const [x0, x1, z, s] of [[S.x0, S.west, -7.4, 1], [S.x0, S.west, -0.5, -1], [S.x0, S.west, 7.9, 1], [S.x0, S.west, 13.4, -1], [S.east, S.line, RISE.z0, 1], [S.east, S.line, RISE.z1, -1], [S.east, S.line, 43.6, 1], [S.east, S.line, 49.4, -1], [S.x0, S.west, 62, 1], [S.east, S.line, 62, 1], [S.x0, S.west, -60, -1], [S.east, S.line, -60, -1]] as const) { const e = z + s * 0.32; k.paint(tint(KERB, 0x8b8880)); s > 0 ? k.quad([x0, Y - 0.04, e], [x1, Y - 0.04, e], [x1, UP, z], [x0, UP, z]) : k.quad([x0, UP, z], [x1, UP, z], [x1, Y - 0.04, e], [x0, Y - 0.04, e]);
    const x = x0 < S.crown ? x1 : x0, A: V3 = [x, UP, z], B: V3 = [x, 2.02, z], C: V3 = [x, 2.02, e]; (s > 0) === (x0 > S.crown) ? k.tri(A, B, C) : k.tri(A, C, B); }
}
const lay2 = (k: Kit, x0: number, z0: number, x1: number, z1: number, y: number) => k.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], true);
function paving(k: Kit) {
  const slabs = (x0: number, x1: number, z0: number, z1: number, paint: Paint, len: number, split = 0.35) => { lay(k.paint(JOINT), x0, z0, x1, z1, UP - 0.012); for (let z = z0; z < z1 - 0.05;) { const l = z1 - z < len * 1.4 ? z1 - z : len * (0.75 + k.rand() * 0.5), e = z + l, cut = k.rand() < split ? lerp(x0, x1, 0.35 + k.rand() * 0.3) : 0; for (const [a, b] of cut ? [[x0, cut], [cut, x1]] : [[x0, x1]]) { const q = () => UP + (k.rand() - 0.5) * 0.014; slab(k.paint(paint), a + 0.006, z + 0.006, b - 0.006, e - 0.006, q, swept); } z = e; } };
  const bricks = (x0: number, x1: number, z0: number, z1: number) => spread(k, { c: 0x7f4f3f, m: M.ground, v: 13 }, [x0, (x0 + x1) / 2, x1], threads(z0, z1, 1.9), (x, z) => ({ y: UP, bare: swept(x, z) }));
  const E = [S.east + 0.2, S.line] as const, W = [S.x0, S.west - 0.2] as const;
  slabs(...E, -60, -34.2, POUR, 2.1, 0); slabs(...E, -34.2, -17, FLAG, 0.95); bricks(...E, -17, RISE.z0); slabs(...E, RISE.z1, 15, POUR, 1.8, 0.1); slabs(...E, 15, 25.2, FLAG, 0.85, 0.5); slabs(...E, 25.2, 33, POUR, 1.6, 0.2); slabs(...E, 33, 43.6, FLAG, 1.1, 0.3); slabs(...E, 49.4, 62, POUR, 1.5, 0.2);
  slabs(...W, -60, -30, POUR, 1.9, 0); slabs(...W, -30, -7.4, FLAG, 0.9); slabs(...W, -0.5, 7.9, FLAG, 1.0); slabs(...W, 13.4, 40, FLAG, 0.95); slabs(...W, 40, 62, POUR, 1.8, 0.1);
  // Past the last lamp it is only trodden.
  for (const s of [-1, 1]) for (const [z0, z1] of [[S.z0, -60], [62, S.z1]]) { const e = s < 0 ? S.west : S.east, w = s < 0 ? S.west - S.x0 : S.line - S.east, xs = [0, 0.16, 0.5, 1, w].map(d => e + s * d); spread(k, LAWN, s < 0 ? xs.reverse() : xs, threads(z0, z1, 1.9), (x, z) => { const d = (x - e) * s, bare = Math.max(thin(x, z), 1 - ease(0.1, 0.35 + 1.1 * patchy(x, z, 1), d), 1 - ease(0, 1.2, Math.min(Math.abs(z + 60), Math.abs(z - 62)))); return { y: lerp(camber(e) - 0.012, 2.1, ease(0, 0.5, d)) + 0.03 * (1 - bare), bare, c: grassC(x, z, bare) }; }); }
  // Carts come out here with half the lane on their wheels.
  spread(k, SANDY, [S.east, 252.1, S.line], threads(43.6, 49.4, 1.4), (x, z) => ({ y: lerp(camber(S.east), 2.12, (x - S.east) / (S.line - S.east)) - 0.012 * Math.max(0, 1 - Math.abs(Math.abs(z - 46.5) - 0.8) / 0.5) }));
  // Weeds in the joints, and one place the brick has sunk.
  for (const [x, z] of [[252.9, -28.4], [252.95, -12.2], [251.55, 9.1], [252.94, 14.9], [245.06, -21], [245.05, 28], [252.9, 32.8], [246.3, 6.4], [251.5, -37.5], [252.92, 26.4], [251.55, 51], [245.1, -47], [252.96, -20.2], [252.94, 3.6], [252.97, 21.1], [245.04, 17.5], [245.04, 35.6], [252.95, 38.9], [252.9, 57.2], [252.93, 43.1], [252.94, 50.2], [246.72, 55.4], [251.14, 30.3], [246.36, -26.6], [251.12, -23.9], [245.04, 45.7]]) weed(k, x, UP - 0.01, z, 0.16 + k.rand() * 0.12, 3);
  blot(k, 252.1, UP + 0.004, -13.2, 0.5, 0.7, { c: 0x6a4236, m: M.brick, vary: 0 }, 9);
  for (const [x, z] of [[246.9, -20.4], [250.98, 6.2], [246.88, 27.3], [250.96, -41], [250.97, 41]]) { k.at(x, camber(x) + 0.004, z, 0, k => { k.paint(P.black); lay(k, -0.19, -0.24, 0.19, 0.24, 0); k.paint(P.iron); for (let i = 0; i < 6; i++) k.box(0.36, 0.014, 0.034, 0, 0, -0.2 + i * 0.08, { bottom: true }); k.box(0.03, 0.016, 0.48, -0.19, 0, 0, { bottom: true }).box(0.03, 0.016, 0.48, 0.19, 0, 0, { bottom: true }); }); }
}

/** Telephone and lighting company pole. Neither will own up to the lean. */
interface Pole { x: number; z: number; h: number; lean: V2; arm?: number; lamp?: number; can?: boolean }
export const POLES: Pole[] = [
  { x: 245.75, z: -83, h: 8.0, lean: [0.35, 0.2] }, { x: 245.7, z: -57, h: 8.6, lean: [-0.12, 0.1], arm: 1 }, { x: 245.72, z: -30.8, h: 8.9, lean: [0.1, -0.08], arm: 1, lamp: 1.7 }, { x: 245.7, z: -9.3, h: 9.2, lean: [0.18, 0.12], arm: 2, can: true }, { x: 245.72, z: 14.6, h: 9.0, lean: [-0.1, -0.14], arm: 1, lamp: 1.75 }, { x: 245.7, z: 39.2, h: 8.8, lean: [0.22, 0.05], arm: 1, lamp: 1.7 }, { x: 245.75, z: 63, h: 8.5, lean: [-0.25, 0.2], arm: 1, lamp: 1.5 }, { x: 245.8, z: 88, h: 7.8, lean: [0.4, -0.1] },
];
export const poleAt = (p: Pole, y: number, dx = 0): V3 => [p.x + p.lean[0] * y / p.h + dx, Y + y, p.z + p.lean[1] * y / p.h];
export function pole(k: Kit, p: Pole) {
  k.ground(Y, 0.9, 0.62).paint({ c: 0x54473c, m: M.wood, vary: 0.05 }).tube([poleAt(p, -0.1), poleAt(p, 1.2), poleAt(p, p.h * 0.55), poleAt(p, p.h)], t => 0.145 - t * 0.055, 8).noGround();
  k.paint(P.iron); for (let i = 0; i < 5; i++) { const y = 2.6 + i * 0.42, q = poleAt(p, y); k.beam([q[0], q[1], q[2] - (i % 2 ? 0.27 : 0)], [q[0], q[1], q[2] + (i % 2 ? 0 : 0.27)], 0.018); }
  for (let i = 0; i < (p.arm ?? 0); i++) { const q = poleAt(p, p.h - 0.45 - i * 0.75), w = 0.85 - i * 0.18; k.paint(P.timber).beam([q[0] - w, q[1], q[2] + 0.1], [q[0] + w, q[1] + 0.02, q[2] + 0.1], 0.09, 0.11); k.paint(P.iron).beam([q[0] - w * 0.6, q[1], q[2] + 0.12], [q[0], q[1] - 0.45, q[2] + 0.08], 0.02).beam([q[0] + w * 0.6, q[1], q[2] + 0.12], [q[0], q[1] - 0.45, q[2] + 0.08], 0.02); for (const s of [-1, -0.45, 0.45, 1]) k.paint({ c: s > 0.9 ? 0x6f8f86 : 0xb8b4a6, m: M.glass }).lathe([[0.022, 0], [0.045, 0.05], [0.034, 0.11]], 4, q[0] + s * (w - 0.08), q[1] + 0.06, q[2] + 0.1); }
  if (p.can) { const q = poleAt(p, p.h - 2.4); k.paint({ c: 0x5f6b6c, m: M.metal }).cyl(0.24, 0.78, q[0], q[1], q[2] - 0.36, 11).lathe([[0.26, 0.76], [0.2, 0.84], [0.02, 0.86]], 11, q[0], q[1], q[2] - 0.36); k.paint(P.iron).box(0.1, 0.05, 0.34, q[0], q[1] + 0.2, q[2] - 0.16).box(0.1, 0.05, 0.34, q[0], q[1] + 0.6, q[2] - 0.16); for (const s of [-0.1, 0.1]) k.paint(P.brass).cyl(0.02, 0.1, q[0] + s, q[1] + 0.84, q[2] - 0.36, 6); }
  if (p.lamp) streetLamp(k, poleAt(p, 5.6), 1, p.lamp);
  k.solid(0.3, 0.3, p.x, p.z, Y, 4, true);
}
/** Bracket and enamel shade, thrown out over the road. `s` is the side it reaches to. */
export function streetLamp(k: Kit, at: V3, s: number, reach: number, z = 0, light = true) {
  const [x, y, zz] = at, e: V3 = [x + s * reach, y + 0.42, zz + z]; k.paint(P.iron); pipe(k, [[x, y, zz], [x + s * reach * 0.35, y + 0.42, zz + z * 0.35], [x + s * reach * 0.75, y + 0.53, zz + z * 0.75], e], 0.022, 6); rod(k, [x, y + 0.52, zz], [x + s * reach * 0.62, y + 0.5, zz + z * 0.62], 0.007, 3);
  k.paint(tint(P.riverDark, 0x24423f)).lathe([[0.27, -0.11], [0.25, -0.08], [0.11, 0.0], [0.05, 0.08]], 12, ...e, { caps: false }); k.paint(lit(P.cream, 0.34)).lathe([[0.05, 0.0], [0.11, -0.012], [0.245, -0.09], [0.265, -0.11]], 12, ...e, { caps: false }); bulb(k, e[0], e[1] - 0.1, e[2], 0.075); if (light) k.light(e[0], e[1] - 0.2, e[2], { r: 12, p: 1.15, c: 0xffc47c });
}
function wires(k: Kit) {
  k.paint(P.black); for (let i = 0; i + 1 < POLES.length; i++) { const a = POLES[i], b = POLES[i + 1], A = poleAt(a, a.h - 0.32), B = poleAt(b, b.h - 0.32); for (const [s, d] of [[-0.77, 0.62], [0.35, 0.74], [0.77, 0.55]] as const) k.sag([A[0] + s * (a.arm ? 1 : 0.12), A[1], A[2] + 0.1], [B[0] + s * (b.arm ? 1 : 0.12), B[1], B[2] + 0.1], d + 0.2 * hash(i, s), 0.011, 6, 3); const C = poleAt(a, a.h - 1.9), D = poleAt(b, b.h - 1.9); k.sag(C, D, 0.85, 0.017, 6, 3); }
  // Across to the houses, one of them by way of another.
  const p = (i: number, y: number, s = 0.77) => { const q = poleAt(POLES[i], POLES[i].h - y); return [q[0] + s, q[1], q[2] + 0.1] as V3; };
  for (const [a, b, d] of [[p(2, 0.32), [253, 9.0, -31.4], 0.4], [p(3, 0.32), [253, 9.1, -22], 0.7], [p(3, 1.1, 0.5), [253.4, 7.9, 1.2], 0.8], [p(4, 0.32), [253, 9.5, 17.2], 0.35], [p(4, 1.9, 0.1), [253, 8.6, 11.9], 0.3], [p(5, 0.32), [253, 7.9, 34.2], 0.5], [p(5, 1.9, 0.1), [253, 8.9, 29.4], 0.5], [p(3, 1.9, 0.1), [253.1, 5.2, -12], 0.4]] as [V3, V3, number][]) k.sag(a, b, d, 0.01, 6, 3);
  // Two shoes that have been up there since a last day of school.
  const A = poleAt(POLES[3], 7.0), B = poleAt(POLES[4], 7.0), t = 0.63, at: V3 = [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - 0.85 * 4 * t * (1 - t) + 0.27, lerp(A[2], B[2], t)]; k.paint(P.canvas); rod(k, at, [at[0] - 0.05, at[1] - 0.42, at[2]], 0.004, 3); rod(k, at, [at[0] + 0.06, at[1] - 0.31, at[2] + 0.03], 0.004, 3); k.at(at[0] - 0.05, at[1] - 0.46, at[2], 0.3, k => { k.pitch(1.1); shoe(k, 0x5b6f7a, 0.9); }); k.at(at[0] + 0.06, at[1] - 0.36, at[2] + 0.03, -1.2, k => { k.pitch(1.3); shoe(k, 0x5b6f7a, 0.9); });
}
/** Things standing about on the pavement that belong to nobody in particular. */
function clutter(k: Kit) {
  k.at(246.05, UP, 17.4, HALF + 0.06, k => { k.solid(1.6, 0.36, 0, 0, 0, 1); k.roll(0).pitch(-0.06); bicycle(k, tint(P.teal, 0x4a7c7a, { m: M.paint }), { basket: P.pale, turn: 0.5 }); });
  // At the bottom of the hill, where the carts stop.
  { const p = POLES[3], q = poleAt(p, .8); k.at(q[0], UP - .02, q[2], HALF, k => { k.pitch(-.012); buffer(k, .142, 'CARTS'); }); k.solid(.5, 1.2, q[0] + .1, q[2], UP, 1.7); }
  k.at(252.62, UP, -8.35, 0, k => wheelie(k, { c: 0x35503f, m: M.paint, vary: 0.02 }, { no: '3', lid: 0.35, full: true })); dustbin(k, 252.55, UP, 14.3, { no: '9', tilt: 0.09 }); dustbin(k, 252.62, UP, 31.9, { paint: tint(P.steel, 0x6b6f63), off: true }); k.solid(0.6, 0.65, 252.62, -8.35, UP, 1).solid(0.5, 0.5, 252.55, 14.3, UP, 0.7, true).solid(0.5, 0.5, 252.62, 31.9, UP, 0.7, true);
  // A chair by the kerb with its own terms.
  k.at(251.95, UP, 27.4, -HALF - 0.3, k => { k.paint(tint(P.mustard, 0xa98548)); for (const x of [-0.17, 0.17]) { k.beam([x, 0, 0.17], [x, 0.44, 0.15], 0.034).beam([x, 0, -0.17], [x, 0.86, -0.24], 0.034); } k.box(0.4, 0.03, 0.38, 0, 0.43, 0).beam([-0.18, 0.8, -0.235], [0.18, 0.8, -0.235], 0.03, 0.09); note(k, 0, 0.62, -0.17, 0.26, 0.2, 0, 0.05); k.push().move(0, 0.62, -0.168).roll(0.05).paint({ c: 0x2f3a45, m: M.paper, vary: 0 }).letters('TAKE IT', 0.05, 0, 0.015, 0, { weight: 0.009, hand: 0.08 }).letters('SIT FIRST', 0.036, 0, -0.06, 0, { weight: 0.006, hand: 0.08 }).pop(); });
  k.solid(0.42, 0.42, 251.95, 27.4, UP, 0.9);
  // Hopscotch, redrawn whenever it rains.
  k.paint({ c: 0xd8d2c4, m: M.paper, vary: 0.04 }); const hop = (x: number, z: number, n: string) => { for (const [a, b] of [[[x, z], [x + 0.42, z]], [[x + 0.42, z], [x + 0.42, z + 0.42]], [[x + 0.42, z + 0.42], [x, z + 0.42]], [[x, z + 0.42], [x, z]]] as [V2, V2][]) stripe(k, a, b, 0.022, UP + 0.009); k.push().move(x + 0.21, UP + 0.01, z + 0.21).turn(HALF).pitch(-HALF).letters(n, 0.2, 0, -0.1, 0, { weight: 0.022, hand: 0.05 }).pop(); };
  for (const [i, [x, z]] of ([[251.98, -36.6], [251.98, -37.05], [251.75, -37.5], [252.2, -37.5], [251.98, -37.95], [251.75, -38.4], [252.2, -38.4], [251.98, -38.85]] as V2[]).entries()) hop(x, z, String(i + 1));
  k.at(251.85, UP, -18.35, 0.1, k => milk(k, 0x3f6f86)); k.at(251.83, UP + 0.27, -18.35, 0.35, k => milk(k, 0x9a4f3f)); k.solid(0.4, 0.4, 251.85, -18.35, UP, 0.6);
}
/** Both ends of the street, where it stops being anybody's job. */
function ends(k: Kit) {
  // North: a bar across, a warning older than the bar, and the marsh.
  k.paint(P.white); for (const x of [246.6, 251.4]) k.box(0.13, 1.15, 0.13, x, 2.05, -88.2); k.paint(tint(P.white, 0xc9c2b0)).beam([246.4, 2.95, -88.2], [251.7, 2.88, -88.2], 0.05, 0.16); k.paint(P.oxblood); for (let i = 0; i < 4; i++) k.beam([247.1 + i * 1.25, 2.94 - i * 0.017, -88.2], [247.6 + i * 1.25, 2.93 - i * 0.017, -88.2], 0.054, 0.164, true);
  k.at(248.9, 2.52, -88.13, 0, k => { k.paint(tint(P.cream, 0xd9cba9)).box(1.5, 0.34, 0.025, 0, -0.17, 0); k.paint(P.black).letters('ROAD LIABLE TO RIVER', 0.105, 0, -0.05, 0.015, { weight: 0.017 }); }); k.solid(5.4, 0.2, 249, -88.2, 2, 1.2);
  for (let i = 0; i < 16; i++) reeds(k, 245.4 + k.rand() * 7.4, 2.05, -91.8 + k.rand() * 2.6, 1.2 + k.rand() * 0.6, 5, 0.3);
}

export function streetRoad(): Mesh {
  const k = bench(4401); road(k); rails(k); kerbs(k); paving(k); for (const p of POLES) pole(k, p); wires(k); clutter(k); ends(k);
  // Underfoot: the road in two falls, then the pavements where there are any.
  for (const [a, b] of [[S.west, S.crown], [S.crown, S.east]]) k.floor(b - a, S.z1 + 87.9, (a + b) / 2, camber(a), (S.z1 - 87.9) / 2, camber(b));
  for (const [a, b] of [[-60, -7.4], [-0.5, 7.9], [13.4, 62]]) flat(k, S.x0, a, S.west, b, UP); for (const [a, b] of LANES) k.floor(S.west - S.x0, b - a, (S.x0 + S.west) / 2, Y, (a + b) / 2, camber(S.west));
  for (const [a, b] of [[-60, RISE.z0], [RISE.z1, 43.6], [49.4, 62]]) flat(k, S.east, a, S.line + 0.02, b, UP); k.floor(S.line - S.east, RISE.z1 - RISE.z0, (S.line + S.east) / 2, camber(S.east), (RISE.z0 + RISE.z1) / 2, 2.16); flat(k, S.east, 43.6, S.line + 0.02, 49.4, 2.1);
  for (const [x0, x1] of [[S.x0, S.west], [S.east, S.line]]) { flat(k, x0, -87.9, x1, -60, 2.1); flat(k, x0, 62, x1, S.z1, 2.1); } k.solid(8, 0.2, 249, S.z1 + 0.05, 2, 1.2);
  k.zone('front', 8, 9, S.z1 - S.z0, 249, 1, (S.z0 + S.z1) / 2, 1, 'open');
  const c: [number, number, number][] = [[250.4, -70, 0.1], [252.2, -52, -HALF], [246.0, -40.5, HALF], [252.3, -29.2, -HALF + 0.2], [249.0, -24.5, 0], [246.0, -15.2, HALF], [252.2, -9.6, -HALF - 0.3], [248.6, -4.2, HALF], [252.4, 9.6, -HALF], [246.1, 5.2, -HALF], [250.6, 16.4, 0.3], [246.0, 30.6, HALF - 0.2], [252.3, 26.8, -HALF], [251.0, 44.6, 2.4], [246.2, 53, HALF], [250.2, 72, Math.PI]];
  for (const [i, [x, z, f]] of c.entries()) k.mark('front.c' + i, x, x < S.west || x > S.east ? UP : camber(x), z, f);
  return pools(k.build(), 0.1);
}
