// Cooper's Rise. Brick because brick was cheap, steep because the river was
// there first. Two flights where the footway admits defeat, one on each side.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { BRICK, bar, bench, card, dip, HALF, hash, lay, lerp, note, panel, pipe, rod, tint } from './bits.ts';
import { cardSign } from './facade.ts';
import { hen, pot, potted, seaGrape, vine, weed } from './green.ts';
import { pools } from './rooms.ts';
import { LOTS, RISE, block, climbCuts, riseAt, slopeFloor, type Lot } from './plan.ts';
import { streetLamp } from './street.ts';
import { TIN, bucket, dustbin, milk, wheelie } from './things.ts';

const [N0, N1] = [RISE.z0, RISE.road[0]], [S0, S1] = [RISE.road[1], RISE.z1], LIFT = 0.12, BR = tint(P.brick, 0x7b5546, { vary: 0.03 }), KERB: Paint = { c: 0x7d7a74, m: M.stone, vary: 0.09 }, SLAB: Paint = { c: 0x8c877c, m: M.stone, vary: 0.08 }, TREAD: Paint = { c: 0x918b7f, m: M.stone, vary: 0.07 }, RISER: Paint = { c: 0x6e6a62, m: M.stone, vary: 0.06 };
/** Ground quad that follows the hill between two places on it, courses across the way you walk. */
const strip = (k: Kit, x0: number, x1: number, z0: number, z1: number, lift = 0) => { const a = riseAt(x0) + lift, b = riseAt(x1) + lift; panel(k, [x0, a, z0], [x0, a, z1], [x1, b, z1], [x1, b, z0]); };
const across = (k: Kit, x0: number, x1: number, z0: number, z1: number, lift = 0) => { const a = riseAt(x0) + lift, b = riseAt(x1) + lift; k.quad([x0, a, z1], [x1, b, z1], [x1, b, z0], [x0, a, z0]); };

/** The bricks, in smaller sheets near a lamp, so that its light has somewhere to fade. */
function brick(k: Kit, a: number, b: number) {
  const xs = [a, b, ...HILLPOLES.flatMap(p => [-4.2, -2.1, 0, 2.1, 4.2].map(d => p.x + d)).filter(x => x > a + 0.6 && x < b - 0.6)].sort((p, q) => p - q), z0 = N1 + 0.24, z1 = S0 - 0.24;
  for (let i = 0; i + 1 < xs.length; i++) { const m = (xs[i] + xs[i + 1]) / 2, near = HILLPOLES.some(p => Math.abs(p.x - m) < 4.3), zs = near ? [z0, z0 + BRICK * 5, z0 + BRICK * 10, z1] : [z0, z1]; for (let j = 0; j + 1 < zs.length; j++) strip(k, xs[i], xs[i + 1], zs[j], zs[j + 1]); }
}
function carriageway(k: Kit) {
  const cuts = climbCuts(253, RISE.top); for (let i = 0; i + 1 < cuts.length; i++) { const [a, b] = [cuts[i], cuts[i + 1]]; k.paint(BR); brick(k, a, b); k.paint(tint(P.stone, 0x6b675f)); for (const [u, v] of [[N1, N1 + 0.24], [S0 - 0.24, S0]]) across(k, a, b, u, v, -0.012); }
  // The hill under it all, so that no joint anywhere opens on to nothing; and the bank it shows where the walls stop.
  k.paint({ c: 0x3c372f, m: M.ground, vary: 0 }); for (const [a, b] of pairs(cuts)) across(k, a, b, N0 - 0.02, S1 + 0.02, -0.2); across(k, 301.2, 304.9, S1, S1 + 0.4, -0.05);
  k.paint({ c: 0x6f6a5e, m: M.stone, vary: 0.03 }); for (const [a, b] of pairs(climbCuts(319, RISE.top))) k.quad([b, riseAt(b) - 0.7, N0], [a, riseAt(a) - 0.7, N0], [a, riseAt(a) + LIFT, N0], [b, riseAt(b) + LIFT, N0]); for (const [a, b] of pairs(climbCuts(322.5, RISE.top))) k.quad([a, riseAt(a) - 0.7, S1], [b, riseAt(b) - 0.7, S1], [b, riseAt(b) + LIFT, S1], [a, riseAt(a) + LIFT, S1]); k.quad([RISE.top, riseAt(RISE.top) - 0.7, S1], [RISE.top, riseAt(RISE.top) - 0.7, N0], [RISE.top, riseAt(RISE.top) + LIFT, N0], [RISE.top, riseAt(RISE.top) + LIFT, S1]);
  // Ribs for hooves, kept for bald tyres.
  for (const f of RISE.flights) for (let x = f.x0 + 0.3; x < f.x1; x += 0.62) { const y = riseAt(x); k.at(x, y - 0.02, (N1 + S0) / 2, 0, k => { k.roll(Math.atan2(riseAt(x + 0.1) - riseAt(x - 0.1), 0.2)).paint(k.rand() > 0.85 ? tint(BR, 0x5d4238) : tint(BR, 0x8a6251)).box(0.1, 0.055, S0 - N1 - 0.5, 0, 0, 0, { bottom: true }); }); }
  // Mends, damp, and where the cart races are decided.
  for (const [x, z, w, d, c] of [[260.4, -3.1, 1.3, 0.9, 0x4d4a47], [287.3, -5.1, 2.1, 0.8, 0x56524d], [303.6, -3.4, 1.6, 1.4, 0x4a4744], [321.2, -4.6, 1.2, 1.7, 0x514d49]] as const) { k.paint({ c, m: M.ground, vary: 0.03 }); across(k, x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0.008); }
  const chalk = (x: number, z: number, t: string, h: number, hand = 0.05) => k.at(x, riseAt(x) + 0.014, z, 0, k => { k.roll(Math.atan2(riseAt(x + 0.5) - riseAt(x - 0.5), 1)).turn(HALF).pitch(-HALF).paint({ c: 0xddd6c6, m: M.paper, vary: 0.05 }).letters(t, h, 0, -h / 2, 0, { weight: h * 0.13, hand }); });
  chalk(306.6, -4.05, 'START', 0.42); k.paint({ c: 0xddd6c6, m: M.paper, vary: 0.05 }); across(k, 306.12, 306.2, N1 + 0.3, S0 - 0.3, 0.012); chalk(263.4, -4.0, 'BRAKE', 0.4); chalk(259.4, -4.1, 'BRAKE', 0.62, 0.08); for (const [z, x0, x1] of [[-4.5, 256.2, 258.9], [-3.55, 255.7, 258.6]] as const) { k.paint({ c: 0x2a2624, m: M.ground, vary: 0 }); k.quad([x0, riseAt(x0) + 0.011, z + 0.22], [x1, riseAt(x1) + 0.011, z + 0.05], [x1, riseAt(x1) + 0.011, z], [x0, riseAt(x0) + 0.011, z + 0.12]); }
  for (const x of [266.5, 284.5, 306.9, 325]) for (const z of [N1 + 0.13]) k.at(x, riseAt(x) + 0.004, z, 0, k => { k.roll(Math.atan2(riseAt(x + 0.3) - riseAt(x - 0.3), 0.6)); k.paint(P.black); lay(k, -0.24, -0.13, 0.24, 0.13, 0); k.paint(P.iron); for (let i = 0; i < 6; i++) k.box(0.03, 0.012, 0.25, -0.2 + i * 0.08, 0, 0, { bottom: true }); });
  for (let i = 0; i < 15; i++) { const x = 255 + k.rand() * 72; weed(k, x, riseAt(x) - 0.01, (k.rand() > 0.5 ? N1 + 0.02 : S0 - 0.02), 0.1 + k.rand() * 0.08, 2); }
}
function footways(k: Kit) {
  for (const s of [-1, 1] as const) {
    const [z0, z1] = s < 0 ? [N0, N1] : [S0, S1], turns = climbCuts(253, RISE.top), edge = s < 0 ? N1 : S0, f = RISE.flights.find(f => f.side === s)!, inner = edge + s * 0.17;
    // Kerb stones, and a lower lip in the first yard where the street comes in.
    for (let x = 253.8; x < RISE.top - 0.1;) { const l = 0.9 + k.rand() * 0.5, e = Math.min(RISE.top, x + l, ...[f.x0, f.x1, ...turns].filter(v => v > x + 0.05)), a = riseAt(x), b = riseAt(e), h = LIFT; if (!(e > f.x0 + 0.01 && x < f.x1 - 0.01)) { k.paint(KERB); dip(k); const [p, q] = s < 0 ? [inner, edge] : [edge, inner]; k.quad([x + 0.006, a + h, q], [e - 0.006, b + LIFT, q], [e - 0.006, b + LIFT, p], [x + 0.006, a + h, p], true); s < 0 ? k.quad([x, a - 0.03, edge], [e, b - 0.03, edge], [e, b + LIFT, edge], [x, a + h, edge], true) : k.quad([e, b - 0.03, edge], [x, a - 0.03, edge], [x, a + h, edge], [e, b + LIFT, edge], true); } x = e; }
    const slab = (from: number, to: number) => { const [p, q] = s < 0 ? [z0, inner] : [inner, z1], bends = climbCuts(from, to); k.paint({ c: 0x3c372f, m: M.ground, vary: 0 }); for (const [a, b] of pairs(bends)) across(k, a, b, z0, z1, LIFT - 0.014); for (let x = from; x < to - 0.05;) { const e = Math.min(x + 0.85 + k.rand() * 0.5, ...bends.filter(b => b > x + 0.05)), cut = k.rand() < 0.4 ? lerp(p, q, 0.35 + k.rand() * 0.3) : 0; for (const [u, v] of cut ? [[p, cut], [cut, q]] : [[p, q]]) { k.paint(SLAB); const o = (k.rand() - 0.5) * 0.012; k.quad([x + 0.007, riseAt(x) + LIFT + o, v - 0.006], [e - 0.007, riseAt(e) + LIFT + o, v - 0.006], [e - 0.007, riseAt(e) + LIFT + o, u + 0.006], [x + 0.007, riseAt(x) + LIFT + o, u + 0.006]); } x = e; } };
    // The footway comes down to the street on a slope, for prams and pianos.
    { const a = riseAt(253) + 0.015, b = riseAt(253.8) + LIFT; k.paint(KERB); panel(k, [253, a, z0], [253, a, z1], [253.8, b, z1], [253.8, b, z0]); panel(k, [253, a - 0.2, z0], [253, a - 0.2, z1], [253, a, z1], [253, a, z0]); s < 0 ? k.quad([253, a - 0.2, edge], [253.8, a - 0.2, edge], [253.8, b, edge], [253, a, edge]) : k.quad([253.8, a - 0.2, edge], [253, a - 0.2, edge], [253, a, edge], [253.8, b, edge]); }
    slab(253.8, f.x0); slab(f.x1, RISE.top); steps(k, f.x0, f.x1, f.n, z0, z1, s);
    slopeFloor(k, 253, RISE.top, z0, z1, LIFT);
  }
  slopeFloor(k, 253, RISE.top, N1, S0, 0);
}
const pairs = (l: number[]): [number, number][] => l.slice(1).map((b, i) => [l[i], b]);
/** Long treads, each hollowed where everybody puts the same foot. */
function steps(k: Kit, x0: number, x1: number, n: number, z0: number, z1: number, s: -1 | 1) {
  const run = (x1 - x0) / n, y0 = riseAt(x0) + LIFT, h = (riseAt(x1) - riseAt(x0)) / n, w = z1 - z0, face = s < 0 ? z1 : z0;
  for (let i = 0; i < n; i++) { const a = x0 + i * run, y = y0 + (i + 1) * h, zz = [z0, z0 + w * 0.36, z0 + w * 0.64, z1], sink = [0, 0.013, 0.012, 0]; for (let j = 0; j < 3; j++) { k.paint(TREAD); k.quad([a - 0.03, y - sink[j + 1], zz[j + 1]], [a + run, y, zz[j + 1]], [a + run, y, zz[j]], [a - 0.03, y - sink[j], zz[j]]); k.paint(RISER); k.quad([a, y - h - 0.02, zz[j]], [a, y - h - 0.02, zz[j + 1]], [a - 0.03, y - sink[j + 1], zz[j + 1]], [a - 0.03, y - sink[j], zz[j]]); } k.paint(KERB); s < 0 ? k.quad([a, riseAt(a) - 0.05, face], [a + run, riseAt(a + run) - 0.05, face], [a + run, y, face], [a - 0.03, y, face]) : k.quad([a + run, riseAt(a + run) - 0.05, face], [a, riseAt(a) - 0.05, face], [a - 0.03, y, face], [a + run, y, face]); if (k.rand() > 0.7) weed(k, a + 0.01, y - h, z0 + k.rand() * w, 0.09, 2); }
  // A rail each side of the steps: iron on the street, polished where hands go; rope on the wall since the bracket went.
  const at = (x: number, y: number, z: number): V3 => [x, riseAt(x) + LIFT + 0.05 + y, z], ez = face + s * 0.08, m = Math.round((x1 - x0) / 1.55); k.paint(tint(P.iron, 0x3a4444)); for (let i = 0; i <= m; i++) { const x = lerp(x0 - 0.1, x1 + 0.1, i / m); rod(k, at(x, -0.1, ez), at(x, 0.88, ez), 0.021, 5); k.lathe([[0.045, 0], [0.03, 0.03]], 6, x, riseAt(x) + LIFT + 0.02, ez, { caps: false }); }
  pipe(k, [at(x0 - 0.42, 0.68, ez), at(x0 - 0.42, 0.82, ez), at(x0 - 0.1, 0.9, ez), at((x0 + x1) / 2, 0.9, ez), at(x1 + 0.1, 0.9, ez), at(x1 + 0.45, 0.88, ez), at(x1 + 0.45, 0.72, ez)], 0.024, 6); k.paint(tint(P.brass, 0xa5854f)); pipe(k, [at(x0 + 0.5, 0.905, ez), at((x0 + x1) / 2, 0.905, ez), at(x1 - 1.2, 0.905, ez)], 0.0252, 6); k.paint(tint(P.iron, 0x3a4444)); pipe(k, [at(x0 - 0.1, 0.45, ez), at((x0 + x1) / 2, 0.45, ez), at(x1 + 0.1, 0.45, ez)], 0.014, 5); k.at(0, 0, 0, 0, k => { const dx = x1 - x0; k.at((x0 + x1) / 2, 0, ez, 0, k => k.solid(dx, 0.08, 0, 0, riseAt(x0), riseAt(x1) - riseAt(x0) + 1)); });
}

/** Where people have made a way through their own wall. */
export const GATES: Record<string, V2[]> = { lime: [], jasmine: [[270.4, 271.5]], gus: [[282.5, 283.9]], hens: [[301.2, 302.3]], vane: [[317.2, 318.3]], nell: [], pump: [[267.4, 275.4]], grape: [[284.4, 285.5]], oak: [], dell: [[301.2, 304.9]], top: [[320.4, 321.6]] };
export const wallTop = (l: Lot, x: number) => Math.max(l.y + 0.4, riseAt(x) + LIFT + 0.42);
function walls(k: Kit) {
  for (const l of LOTS) {
    const z = l.side < 0 ? RISE.z0 : RISE.z1, t = l.wall === 'timber' ? 0.03 : 0.3, gaps = GATES[l.id] ?? [], runs: V2[] = []; let from = l.x0; for (const [a, b] of [...gaps, [l.x1, l.x1]]) { if (a > from + 0.05) runs.push([from, a]); from = b; }
    const paint = l.wall === 'brick' ? tint(P.brick, 0x84594b) : l.wall === 'stone' ? tint(P.stone, 0x8c8475, { vary: 0.03 }) : l.wall === 'plaster' ? tint(P.creamPlaster, l.id === 'oak' ? 0xb9a98a : 0xcdb99a, { vary: 0.03 }) : P.timber;
    for (const [a, b] of runs) {
      const cuts = climbCuts(a, b).flatMap((x, i, q) => i + 1 < q.length && q[i + 1] - x > 4.2 ? [x, (x + q[i + 1]) / 2] : [x]);
      for (const [p, q] of pairs(cuts)) { const yp = riseAt(p) + LIFT - 0.06, yq = riseAt(q) + LIFT - 0.06, tp = wallTop(l, p), tq = wallTop(l, q);
        // Face to the street, cope, face to the garden.
        k.ground(Math.min(yp, yq), 0.7, 0.58).paint({ ...paint, vary: 0.025 }); const F = (x: number, y: number): V3 => [x, y, z]; if (l.wall === 'timber') { const n = Math.max(1, Math.round((q - p) / 0.19)); for (let i = 0; i < n; i++) { const u = lerp(p, q, i / n), v = lerp(p, q, (i + 1) / n) - 0.012, h = lerp(tp, tq, (i + 0.5) / n) + (k.rand() - 0.5) * 0.09; k.paint(k.rand() > 0.9 ? P.pale : tint(P.pier, 0x74624f, { vary: 0.14 })); l.side < 0 ? k.quad(F(u, lerp(yp, yq, i / n)), F(v, lerp(yp, yq, (i + 1) / n)), F(v, h), F(u, h)) : k.quad(F(v, lerp(yp, yq, (i + 1) / n)), F(u, lerp(yp, yq, i / n)), F(u, h), F(v, h)); } }
        else l.side < 0 ? panel(k, F(p, yp), F(q, yq), F(q, tq), F(p, tp)) : panel(k, F(q, yq), F(p, yp), F(p, tp), F(q, tq)); k.noGround();
        const g = z + l.side * t, low = Math.min(l.y, tp, tq) - 0.05; k.paint({ ...paint, vary: 0.025 }); l.side < 0 ? k.quad([q, low, g], [p, low, g], [p, tp, g], [q, tq, g]) : k.quad([p, low, g], [q, low, g], [q, tq, g], [p, tp, g]);
        if (l.wall !== 'timber') { const cope = l.wall === 'brick' ? tint(P.stone, 0x9b9282) : l.wall === 'plaster' ? tint(P.brick, 0x9a6047) : tint(P.stone, 0x9a9384), n = Math.max(1, Math.round((q - p) / 0.62)); k.paint({ c: 0x4a443b, m: M.stone, vary: 0 }).quad([p, tp + 0.004, Math.max(z, g)], [q, tq + 0.004, Math.max(z, g)], [q, tq + 0.004, Math.min(z, g)], [p, tp + 0.004, Math.min(z, g)]); const lost = Array.from({ length: n }, (_, i) => { const c = lerp(p, q, (i + 0.5) / n); return k.rand() < 0.035 || gaps.some(o => c > o[0] - 0.36 && c < o[1] + 0.36); }); for (let i = 0; i < n; i++) { if (lost[i]) continue; const u = lerp(p, q, i / n) + 0.006, v = lerp(p, q, (i + 1) / n) - 0.006, yu = lerp(tp, tq, i / n), yv = lerp(tp, tq, (i + 1) / n), za = Math.min(z - l.side * 0.05, g + l.side * 0.05), zb = Math.max(z - l.side * 0.05, g + l.side * 0.05), h = 0.07; k.paint(cope); dip(k); k.quad([u, yu + h, zb], [v, yv + h, zb], [v, yv + h, za], [u, yu + h, za], true).quad([u, yu, zb], [v, yv, zb], [v, yv + h, zb], [u, yu + h, zb], true).quad([v, yv, za], [u, yu, za], [u, yu + h, za], [v, yv + h, za], true); if (i && lost[i - 1]) k.quad([u, yu, za], [u, yu, zb], [u, yu + h, zb], [u, yu + h, za], true); if (i + 1 < n && lost[i + 1]) k.quad([v, yv, zb], [v, yv, za], [v, yv + h, za], [v, yv + h, zb], true); } }
        else { k.paint(P.timber).beam([p, tp - 0.3, z + l.side * 0.05], [q, tq - 0.3, z + l.side * 0.05], 0.05, 0.09); k.paint(P.pier).box(0.13, tp - Math.min(yp, l.y) + 0.16, 0.13, p + 0.07, Math.min(yp, l.y), z + l.side * 0.1); }
      }
      // Ends, where there is a gate to walk through.
      for (const [x, s] of [[a, -1], [b, 1]] as const) if (gaps.some(g => Math.abs(g[0] - x) < 0.01 || Math.abs(g[1] - x) < 0.01) || x === LOTS.filter(m => m.side === l.side).slice(-1)[0].x1) { const y0 = Math.min(riseAt(x), l.y) - 0.1, h = wallTop(l, x) + 0.07 - y0; if (l.wall === 'timber') { k.paint(P.pier).box(0.15, h + 0.28, 0.15, x - s * 0.075, y0, z + l.side * 0.1, { bottom: true, top: true }).paint(P.pale).box(0.2, 0.05, 0.2, x - s * 0.075, y0 + h + 0.28, z + l.side * 0.1); continue; } k.paint({ ...paint, vary: 0.02 }); k.box(0.36, h + 0.12, 0.42, x - s * 0.18, y0, z + l.side * 0.16, { bottom: true, top: true }); k.paint(tint(P.stone, 0x9b9282)).box(0.46, 0.07, 0.52, x - s * 0.18, y0 + h + 0.12, z + l.side * 0.16); }
      block(k, a, z + l.side * 0.15, b, z + l.side * 0.15, riseAt(a), wallTop(l, b) - riseAt(a) + 0.5, 0.3);
    }
  }
  // Above the last garden the walls stop and there is only an edge.
  for (const [x0, x1, z] of [[319, 330.6, RISE.z0 - 0.1], [322.5, 330.6, RISE.z1 + 0.1]] as const) { k.paint(tint(P.white, 0xc2bba8)); const n = Math.round((x1 - x0) / 1.9); for (let i = 0; i <= n; i++) { const x = lerp(x0 + 0.2, x1, i / n); k.box(0.13, 0.72, 0.13, x, riseAt(x) + 0.02, z, { bottom: true }); } k.beam([x0 + 0.2, riseAt(x0) + 0.66, z], [x1, riseAt(x1) + 0.66, z], 0.06, 0.1); block(k, x0, z, x1, z, riseAt(x0), 1.6, 0.14); }
}
/** Green things coming over the walls, and what is left standing on the footway. */
function edges(k: Kit) {
  const J = LOTS.find(l => l.id === 'jasmine')!, jz = RISE.z0; k.at(274.7, J.y + 0.42, jz - 0.1, 0, k => vine(k, 5.4, 0.5, 1.05, { stars: 60, leaves: 150, deep: 0.36, loose: false })); k.paint(tint(P.leaf, 0xf1ead6)); for (let i = 0; i < 26; i++) { const x = 272.4 + k.rand() * 4.6, z = jz + 0.08 + k.rand() * 0.6, y = riseAt(x) + LIFT + 0.09; k.quad([x - 0.02, y, z + 0.01], [x + 0.02, y, z + 0.015], [x + 0.015, y, z - 0.015], [x - 0.015, y, z - 0.01]); }
  seaGrape(k, 278.2, 6.95, 0.35, 2.3, 1.5, 104, [-0.1, -0.75]); seaGrape(k, 281.5, 6.95, 0.6, 1.7, 1.2, 76, [0.2, -0.65]); k.paint(tint(P.leaf, 0x9a5a35, { wind: 0 })); for (let i = 0; i < 7; i++) { const x = 276.5 + k.rand() * 5, z = -0.7 - k.rand() * 1.0; k.push().move(x, riseAt(x) + LIFT + 0.012, z).turn(k.rand() * 6); dip(k).fan(Array.from({ length: 6 }, (_, j): V3 => { const g = -j / 6 * Math.PI * 2; return [Math.cos(g) * 0.075, 0.006 * (j % 2), Math.sin(g) * 0.08]; })); k.pop(); }
  k.at(264.2, 5.0, RISE.z0 - 0.1, 0, k => vine(k, 2.6, 0.35, 0.5, { stars: 0, leaves: 104, size: 0.18, loose: false, paint: tint(P.leaf, 0x5d6d3a) })); k.at(314.6, 11.3, RISE.z0 - 0.1, 0, k => { vine(k, 3.4, 0.5, 0.8, { stars: 0, leaves: 66, size: 0.2, loose: false, paint: tint(P.leaf, 0x4a5f38) }); for (let i = 0; i < 34; i++) { k.paint(tint(P.leaf, i % 3 ? 0xa8506c : 0xbb6a83, { wind: 0.4 })).push().move((k.rand() - 0.5) * 3.3, lerp(-0.7, 0.5, k.rand()), 0.3 + k.rand() * 0.1).roll(k.rand() * 3); k.tri([-0.05, 0, 0], [0.05, 0, 0], [0, 0.07, 0.01]).tri([-0.05, 0.03, 0.012], [0, -0.04, 0.012], [0.05, 0.03, 0.02]); k.pop(); } });
  for (const [x, z] of [[263.6, -7.42], [268.2, -7.44], [287.2, -0.56], [292.4, -0.55], [296.1, -7.44], [311.4, -0.58], [326.4, -0.4]] as const) weed(k, x, riseAt(x) + LIFT - 0.01, z, 0.2 + k.rand() * 0.14, 4);
  // A hen, three steps from home, considering the fourth.
  k.at(295.4, riseAt(295.4) + LIFT, -6.75, 1.9, k => hen(k)); k.at(302.6, riseAt(302.6) + LIFT, -7.0, -0.7, k => { k.size(0.94); hen(k, 0xb5a184); });
  k.at(271.9, riseAt(271.9) + LIFT, -7.1, 0, k => { k.roll(0); wheelie(k, { c: 0x4a4f55, m: M.paint, vary: 0.02 }, { no: '6', lid: 0.03 }); }); dustbin(k, 288.3, riseAt(288.3) + LIFT, -0.86, { no: '12', tilt: 0.06 }); k.solid(0.6, 0.6, 271.9, -7.1, 4.6, 1.2).solid(0.5, 0.5, 288.3, -0.86, 7, 0.9, true);
  // The cart. Pram wheels, a fish box, and a rope to steer it by. Off duty.
  k.at(308.0, riseAt(308.0) + LIFT, -6.85, 0.35, k => { k.solid(1.1, 0.7, -0.1, 0, -0.1, 0.8); k.paint(P.pale).box(0.95, 0.03, 0.4, 0, 0.17, 0); k.paint(tint(P.teal, 0x5c7f82)); for (const z of [-0.19, 0.19]) k.box(0.55, 0.24, 0.02, -0.16, 0.2, z); k.box(0.02, 0.34, 0.4, -0.43, 0.2, 0); k.paint(P.cream).letters('2', 0.16, -0.16, 0.24, 0.203, { weight: 0.026, hand: 0.05 }); k.paint(P.timber).beam([0.4, 0.15, -0.32], [0.4, 0.15, 0.32], 0.05).beam([-0.36, 0.15, -0.3], [-0.36, 0.15, 0.3], 0.05); for (const [x, r] of [[0.4, 0.12], [-0.36, 0.15]] as const) for (const z of [-0.34, 0.34]) { k.push().move(x, r, z); k.paint(P.rubber).torus(r - 0.012, 0.014, 0, 0, 0, 11, 4); k.paint(TIN); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; k.beam([-Math.cos(a) * r * 0.9, -Math.sin(a) * r * 0.9, 0], [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0], 0.008); } k.pop(); } k.paint(P.rope); pipe(k, [[0.42, 0.18, -0.26], [0.1, 0.26, -0.05], [-0.1, 0.3, 0.05], [0.42, 0.18, 0.26]], 0.008, 4); k.paint(tint(P.brick, 0x8a5040)).box(0.21, 0.07, 0.1, -0.62, 0, 0.36); });
  k.at(261.9, riseAt(261.9) + LIFT, -1.0, -0.4, k => { k.paint({ c: 0xb9b3a0, m: M.cloth, vary: 0.03 }); k.pitch(-0.22).roll(-0.05).soft(1.3, 1.75, 0.2, 0, 0, 0.1, 0.07); k.paint({ c: 0x7f8fa0, m: M.cloth }); for (let i = 0; i < 6; i++) card(k, -0.55 + i * 0.21, 0.06, -0.51 + i * 0.21, 1.68, 0.202); note(k, 0.18, 1.1, 0.206, 0.34, 0.22, 0, 0.1); k.push().move(0.18, 1.1, 0.21).roll(0.1).paint({ c: 0x36424c, m: M.paper }).letters('CARTS', 0.075, 0, -0.035, 0, { weight: 0.012, hand: 0.08 }).pop(); }); k.solid(1.3, 0.6, 261.9, -0.95, 3, 1.5);
  bucket(k, 301.0, riseAt(301) + LIFT, -7.1, tint(TIN, 0x82908c), 0.15, 0.24); k.solid(0.34, 0.34, 279.05, -7.2, riseAt(279.05), 0.8, true); pot(k, 279.05, riseAt(279.05) + LIFT + 0.1, -7.2, 0.14, 0.2); potted(k, 279.05, riseAt(279.05) + LIFT + 0.28, -7.2, 'geranium', 1.2); k.at(320.0, riseAt(320) + LIFT, -0.8, 0.3, k => milk(k, 0x7a5f8a));
  // Name of the street, where a visitor would look and a resident would not.
  k.at(262.55, 4.36, RISE.z0 + 0.005, 0, k => { k.paint(tint(P.white, 0xd8d2c0, { m: M.paint })); bar(k, 0.05, 1.75, -0.13, 0.13, 0, 0.018); k.paint(tint(P.navy, 0x26384a)).letters("COOPER'S RISE", 0.12, 0.9, -0.06, 0.02, { weight: 0.02, track: 0.32 }); }); cardSign(k, 269.05, 4.75, RISE.z0 + 0.012, 0.3, 0.38, ['PIANO', 'FREE', 'YOU LIFT'], { tilt: -0.03, size: 0.05 });
}
/** Three poles going up the hill, and their one opinion each about upright. */
export const HILLPOLES: { x: number; z: number; h: number }[] = [{ x: 276.6, z: -0.72, h: 7.2 }, { x: 299.4, z: -0.72, h: 7.4 }, { x: 321.6, z: -0.6, h: 7.0 }];
function lamps(k: Kit) {
  for (const [i, p] of HILLPOLES.entries()) { const y = riseAt(p.x) + 0.1, l = [0.1, -0.16, 0.12][i]; k.ground(y, 0.9, 0.62).paint({ c: 0x54473c, m: M.wood, vary: 0.05 }).tube([[p.x, y - 0.1, p.z], [p.x + l * 0.4, y + p.h * 0.5, p.z], [p.x + l, y + p.h, p.z + 0.06]], t => 0.125 - t * 0.045, 7).noGround(); streetLamp(k, [p.x + l * 0.7, y + 4.9, p.z], 0, 0, -1.5); k.solid(0.28, 0.28, p.x, p.z, y, 4, true); k.paint(P.timber).beam([p.x + l, y + p.h - 0.4, p.z - 0.6], [p.x + l, y + p.h - 0.38, p.z + 0.6], 0.09, 0.1); for (const s of [-0.5, 0.5]) k.paint({ c: 0xb8b4a6, m: M.glass }).lathe([[0.02, 0], [0.045, 0.05], [0.03, 0.1]], 6, p.x + l, y + p.h - 0.34, p.z + s); }
  const tops: V3[] = [[246.3, 10.6, -8.9], ...HILLPOLES.map((p, i): V3 => [p.x + [0.1, -0.16, 0.12][i], riseAt(p.x) + 0.1 + p.h - 0.24, p.z]), [336.4, 17.6, -9.8]]; k.paint(P.black); for (let i = 0; i + 1 < tops.length; i++) for (const s of i ? [-0.5, 0.5] : [0]) k.sag([tops[i][0], tops[i][1], tops[i][2] + (i ? s : 0)], [tops[i + 1][0], tops[i + 1][1], tops[i + 1][2] + (i + 2 < tops.length ? s : 0)], 0.75 + 0.15 * hash(i, s), 0.011, 7, 3);
}
export function riseStreet(): Mesh {
  const k = bench(4410); carriageway(k); footways(k); walls(k); edges(k); lamps(k);
  k.zone('rise', 78, 14, 7, 292, 1, -4, 1, 'open');
  for (const [i, [x, z, f]] of ([[264.4, -6.7, -HALF], [276.0, -4.6, -HALF + 0.2], [289.0, -1.4, -HALF - 0.4], [298.0, -6.8, Math.PI], [312.6, -5.0, HALF], [325.6, -5.2, -HALF]] as const).entries()) k.mark('rise.c' + i, x, riseAt(x) + (z < N1 || z > S0 ? LIFT : 0), z, f); k.mark('rise.foot', 254.8, riseAt(254.8), -4.2, HALF);
  // Somebody at the gate of the yellow cottage, and you a few steps up the hill from them.
  k.mark('rise.gate', 285.05, riseAt(285.05) + LIFT, -1.0, Math.PI - 0.45).mark('rise.path', 287.35, riseAt(287.35), -2.75, -0.92).mark('rise.head', 327.8, riseAt(327.8), -4.3, -HALF);
  return pools(k.build());
}
