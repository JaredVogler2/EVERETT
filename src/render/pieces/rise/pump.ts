// The pump house. The borough put in one main, two pumps and one gauge, and has
// not been up since. One long bench, sawn through in a week nobody discusses.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { planted } from '../added.ts';
import { keptAt, living } from '../kept.ts';
import { P } from '../palette.ts';
import { bar, bench, blot, BRICK, card, COURSE, dip, door, gabled, gooseneck, HALF, lay, lerp, lit, mix, panel, pipe, plain, plate, reveal, rod, stripe, stroke, TAU, tint } from './bits.ts';
import { cardSign } from './facade.ts';
import { potted, reeds, vine, weed } from './green.ts';
import { BACK, PUMP, RISE, block, flat, lot, riseAt, slopeFloor } from './plan.ts';
import { side, type Box } from './rooms.ts';
import { TIN, bucket, mug } from './things.ts';
import { tree } from './gardens.ts';

const Q = PUMP, Y = Q.y, B: Box = { x0: Q.x - Q.w / 2, x1: Q.x + Q.w / 2, z0: Q.z0, z1: Q.z1 }, L0 = lot('pump'), OPEN: V2 = [268.4, 272.2], LIFT = 0.12, EDGE = 0.2;
/** North Row's green, South Row's blue. Neither will say who had theirs first. */
const NORTH = tint(P.river, 0x3d6b57, { m: M.paint }), SOUTH = tint(P.navy, 0x3b5f86, { m: M.paint }), BRICKS = tint(P.brick, 0x7f5344), STONE = tint(P.stone, 0xa1998a), PAVE = tint(P.stone, 0x87816f, { vary: 0.07 }), WHITE = tint(P.white, 0xdcd6c6, { m: M.paint });

function yard(k: Kit) {
  // The strip that belongs to the street, then the kerb, then setts laid by two gangs.
  const [a, b] = OPEN, top = (x: number) => riseAt(x) + LIFT, xs = [a, 269, 270.4, b]; for (let i = 0; i + 1 < xs.length; i++) { const u = xs[i], v = xs[i + 1]; k.paint(PAVE).quad([u, top(u), EDGE], [v, top(v), EDGE], [v, top(v), RISE.z1], [u, top(u), RISE.z1]); k.paint(STONE).sheet([u, Math.min(top(u), Y) - 0.05, EDGE], [v, Math.min(top(v), Y) - 0.05, EDGE], [v, Math.max(top(v), Y), EDGE], [u, Math.max(top(u), Y), EDGE]); }
  k.paint({ c: 0x3c372f, m: M.ground, vary: 0 }); for (const [u, v] of [[L0.x0, 269], [269, 270.4], [270.4, b], [b, L0.x1]]) k.quad([u, Math.min(top(u) - 0.16, Y - 0.05), EDGE], [v, Math.min(top(v) - 0.16, Y - 0.05), EDGE], [v, top(v) - 0.16, RISE.z1 - 0.05], [u, top(u) - 0.16, RISE.z1 - 0.05]);
  for (let z = EDGE; z < 5.2; z += 0.84) { const e = Math.min(5.3, z + 0.84); for (let x = L0.x0 + 0.3; x < L0.x1 - 0.05;) { const w = Math.min(L0.x1 - x, 0.8 + k.rand() * 0.75); k.paint(PAVE); lay(k, x + 0.008, z + 0.008, x + w - 0.008, e - 0.008, Y + (k.rand() - 0.5) * 0.01); x += w; } } k.paint(tint(P.dirt, 0x4a443a, { vary: 0 })); lay(k, L0.x0, EDGE, L0.x1, 5.3, Y - 0.02);
  k.paint(tint(P.grassy, 0x5d6740)); lay(k, L0.x0, 5.3, L0.x1, BACK.s, Y - 0.01);
  // Wet where it is always wet, and a gully that takes it to the street.
  for (const [x, z, turn] of [[Q.a[0], 2.35, .2], [Q.b[0], 2.2, 1.1]]) {
    // The oldest stain reaches well past the lip. The darkest part
    // follows the spout and there's a spray where the bucket hits.
    const stain = (c: number) => ({ c, m: M.ground, vary: 0 });
    blot(k, x, Y + .007, z, .76, .53, stain(0x726d61), 41, turn);
    blot(k, x, Y + .009, z, .59, .42, stain(0x5d5b53), 35, turn);
    blot(k, x, Y + .011, z + .08, .34, .37, stain(0x53534e), 28, turn);
    for (let i = 0; i < 24; i++) {
      const a = k.range(0, Math.PI), r = k.range(.46,.88), d = k.range(.009,.035);
      blot(k, x + Math.cos(a) * r, Y + .013, z - Math.sin(a) * r * .72, d, d * .71, stain(0x57574f), 7, a);
    }
  }
  k.paint({ c: 0x4b4a44, m: M.ground, vary: 0 });
  stripe(k, [Q.a[0], 2.3], [270.0, EDGE], 0.13, Y + .012);
  stripe(k, [Q.b[0], 2.1], [270.7, EDGE], 0.12, Y + .012);
  // The line. It has been repainted by both sides and it has moved.
  const line: V2[] = [[271.05, EDGE + 0.05], [271.3, 1.4], [271.02, 2.5], [271.22, 3.5]]; for (let i = 0; i + 1 < line.length; i++) { k.paint({ ...NORTH, c: mix(NORTH.c, 0xb8b19c, 0.25) }); stripe(k, [line[i][0] - 0.05, line[i][1]], [line[i + 1][0] - 0.05, line[i + 1][1]], 0.06, Y + 0.011); k.paint({ ...SOUTH, c: mix(SOUTH.c, 0xb8b19c, 0.2) }); stripe(k, [line[i][0] + 0.045, line[i][1]], [line[i + 1][0] + 0.03, line[i + 1][1]], 0.06, Y + 0.012); } k.paint({ ...WHITE, c: 0xb9b3a2 }); stripe(k, [271.42, EDGE + 0.1], [271.36, 2.3], 0.05, Y + 0.01);
  // Low wall on the high side, a pier on the low one.
  const E = L0.x1, w0 = b, hi = (x: number) => top(x) + 0.42; k.ground(Y, 0.5, 0.6).paint(BRICKS); panel(k, [w0, Y - 0.05, EDGE], [E, Y - 0.05, EDGE], [E, hi(E), EDGE], [w0, hi(w0), EDGE]); k.noGround(); panel(k, [E, top(E) - 0.5, -0.08], [w0, top(w0) - 0.5, -0.08], [w0, hi(w0), -0.08], [E, hi(E), -0.08]); k.quad([w0, Y - 0.05, -0.08], [w0, Y - 0.05, EDGE], [w0, hi(w0), EDGE], [w0, hi(w0), -0.08]); k.paint(PAVE).quad([w0, top(w0), -0.08], [E, top(E), -0.08], [E, top(E), RISE.z1], [w0, top(w0), RISE.z1]); k.paint(STONE); for (let i = 0; i < 5; i++) { const u = lerp(w0, E, i / 5) + 0.006, v = lerp(w0, E, (i + 1) / 5) - 0.006; dip(k); k.quad([u, hi(u) + 0.07, 0.26], [v, hi(v) + 0.07, 0.26], [v, hi(v) + 0.07, -0.14], [u, hi(u) + 0.07, -0.14], true).quad([v, hi(v), -0.14], [u, hi(u), -0.14], [u, hi(u) + 0.07, -0.14], [v, hi(v) + 0.07, -0.14], true).quad([u, hi(u), 0.26], [v, hi(v), 0.26], [v, hi(v) + 0.07, 0.26], [u, hi(u) + 0.07, 0.26], true); }
  k.paint(BRICKS).box(0.42, Y + 1.0 - 4.0, 0.42, a - 0.24, 4.0, 0.0, { bottom: true, top: true }); k.paint(STONE).box(0.52, 0.09, 0.52, a - 0.24, Y + 1.0, 0.0); k.paint(PAVE).quad([L0.x0, top(L0.x0), EDGE], [a, top(a), EDGE], [a, top(a), RISE.z1], [L0.x0, top(L0.x0), RISE.z1]); k.paint(STONE).quad([a - 0.45, Y - 0.4, EDGE - 0.01], [L0.x0, Y - 0.5, EDGE - 0.01], [L0.x0, Y + 0.3, EDGE - 0.01], [a - 0.45, Y + 0.3, EDGE - 0.01]).quad([L0.x0, Y - 0.5, EDGE], [a - 0.45, Y - 0.5, EDGE], [a - 0.45, Y + 0.3, EDGE], [L0.x0, Y + 0.3, EDGE]).quad([L0.x0, Y + 0.3, EDGE], [a - 0.45, Y + 0.3, EDGE], [a - 0.45, Y + 0.3, EDGE - 0.02], [L0.x0, Y + 0.3, EDGE - 0.02]);
}
/** A cast-iron pump. Spout and body face +z, handle out to one side. */
function pump(k: Kit, paint: Paint, band: Paint, hand: 1 | -1, raised: number) {
  k.ground(0, 0.4, 0.62); if (raised) k.paint(P.brick).box(0.62, raised, 0.56, 0, 0, 0, { bottom: true }); k.push().move(0, raised, 0); k.paint(STONE).box(0.52, 0.09, 0.46, 0, 0, 0, { bottom: true }); k.paint(paint).lathe([[0.15, 0.09], [0.15, 0.13], [0.092, 0.18], [0.082, 0.62], [0.1, 0.66], [0.1, 0.72], [0.112, 0.76], [0.112, 1.04], [0.13, 1.08], [0.13, 1.12], [0.06, 1.2], [0.03, 1.25], [0.035, 1.3], [0.001, 1.34]], 10); k.noGround(); k.paint(band).lathe([[0.101, 0.655], [0.104, 0.69], [0.101, 0.725]], 10, 0, 0, 0, { caps: false });
  k.paint(paint); pipe(k, [[0, 0.93, 0.08], [0, 0.94, 0.22], [0, 0.9, 0.3], [0, 0.82, 0.315]], 0.034, 7); k.box(0.06, 0.05, 0.05, 0, 0.93, 0.24); k.paint(P.iron).beam([hand * 0.1, 1.05, 0], [hand * 0.2, 1.16, 0], 0.045, 0.05); const h: V3[] = [[hand * -0.05, 1.21, 0], [hand * 0.2, 1.17, 0], [hand * 0.42, 1.02, 0.01], [hand * 0.5, 0.78, 0.02], [hand * 0.56, 0.56, 0.02]]; pipe(k, h, 0.017, 5); k.paint(tint(P.brass, 0x9b8a66)).ball(0.03, 0.045, 0.03, hand * 0.565, 0.53, 0.02, 7, 5); k.pop();
}
function engine(k: Kit) {
  const w = Math.round(1.12 / BRICK) * BRICK, hole = { x: Math.round((Q.w - w) / 2 / BRICK) * BRICK, y: 0, w, h: 14 * COURSE }, eave = 2.74, pk = 4.15;
  for (const s of ['n', 's', 'w', 'e'] as const) side(k, B, s, Y, false, (k, L) => {
    k.ground(Y, 0.6, 0.6); const f = s === 'n' || s === 's' ? { gable: { at: L / 2, peak: pk } } : {}, win = { x: Math.round((L / 2 - 0.45) / BRICK) * BRICK, y: 9 * COURSE, w: 4 * BRICK, h: 5 * COURSE }; plain(k, BRICKS, L, -0.1, eave, s === 'n' ? [hole] : s === 's' ? [] : [win], f); k.paint(STONE); bar(k, -0.05, L + 0.05, 0.0, 0.2, 0, 0.05); for (const x of [0, L]) for (let i = 0; i < 6; i++) { const u = i % 2 ? 0.22 : 0.34; bar(k, x ? L - u : 0, x ? L : u, 0.22 + i * 0.42, 0.42 + i * 0.42, 0, 0.018, 'b'); } k.noGround();
    if (s === 'w' || s === 'e') { k.paint(tint(P.iron, 0x171b1c, { vary: 0 })); card(k, win.x, win.y, win.x + win.w, win.y + win.h, -0.12); reveal(k, STONE, win, 0.12); k.paint(tint(P.river, 0x3c5148)); for (let i = 0; i < 7; i++) { const y = win.y + i * win.h / 7; k.quad([win.x, y, -0.03], [win.x + win.w, y, -0.03], [win.x + win.w, y + 0.1, -0.09], [win.x, y + 0.1, -0.09]); } k.paint(STONE); bar(k, win.x - 0.12, win.x + win.w + 0.12, win.y + win.h, win.y + win.h + 0.2, 0, 0.03); }
  });
  side(k, B, 'n', Y, false, (k, L) => {
    const c = L / 2; reveal(k, STONE, hole, 0.16); door(k, tint(P.river, 0x4c5f55), hole, { z: -0.12, rows: [0.05, 0.3, 0.35, 0.62, 0.67, 0.95] }); k.paint(P.iron); for (const y of [0.45, 1.6]) bar(k, hole.x + 0.02, hole.x + 0.7, y, y + 0.05, -0.115, -0.1); k.paint(P.brass).box(0.07, 0.08, 0.03, hole.x + hole.w - 0.16, 0.92, -0.08); k.paint(STONE); bar(k, hole.x - 0.2, hole.x + hole.w + 0.2, hole.h, hole.h + 0.3, 0, 0.04); k.paint({ c: 0x5a544a, m: M.stone, vary: 0 }).letters('WATER 1911', 0.13, c, hole.h + 0.085, 0.043, { weight: 0.022, track: 0.3 });
    // The borough's opinion, in enamel, chipped where somebody disagreed with it.
    k.at(c, 2.98, 0.01, 0, k => { k.paint(WHITE); bar(k, -1.08, 1.08, -0.16, 0.2, 0, 0.02); k.paint(tint(P.navy, 0x24374b)); for (const [a, b, d, e] of [[-1.04, 0.14, 1.04, 0.165], [-1.04, -0.125, 1.04, -0.1]] as const) card(k, a, b, d, e, 0.021); k.letters('ONE HANDLE AT A TIME', 0.122, 0, -0.04, 0.022, { weight: 0.02, track: 0.22 }); k.paint(tint(P.ironRed, 0x5b3a2c)); plate(k, [[-1.08, -0.16], [-0.94, -0.16], [-1.0, -0.09], [-1.08, -0.07]], 0.0225); plate(k, [[0.5, 0.2], [0.55, 0.12], [0.62, 0.15], [0.66, 0.2]], 0.0225); }); cardSign(k, c + 1.32, 1.72, 0.012, 0.5, 0.32, ['THIS MEANS', 'NO. 8'], { size: 0.058, tilt: 0.03 }); cardSign(k, c + 1.36, 1.36, 0.012, 0.44, 0.2, ['IT DOES NOT'], { size: 0.046, tilt: -0.05, paper: tint(P.paper, 0xc9d2d0) });
    // Tallies. Everybody counts the other side's.
    k.paint({ c: 0xdcd6c6, m: M.paper, vary: 0.05 }); for (const [x0, n] of [[c - 1.95, 23], [c + 0.98, 24]] as const) for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), j = i % 5, x = x0 + (g % 3) * 0.29, y = (x0 < c ? 1.72 : 0.98) - Math.floor(g / 3) * 0.24; j < 4 ? stroke(k, [x + j * 0.045, y], [x + j * 0.045 + 0.008, y + 0.15], 0.013, 0.006) : stroke(k, [x - 0.03, y + 0.03], [x + 0.17, y + 0.12], 0.013, 0.007); }
    k.at(c, 3.36, 0.0, 0, k => gooseneck(k, 0, 0.1, 0, 0.42, tint(P.river, 0x4c5f55), 0.17, { r: 7.5, p: 0.75, name: 'pump.lamp' }));
  });
  gabled(k, tint(P.slate, 0x5a6160), B.x0, B.x1, B.z0, B.z1, Y + eave, Y + pk, 'z', { over: 0.26, rake: 0.2, barge: tint(P.river, 0x4c5f55), sheet: 9 }); k.paint(tint(P.slate, 0x4a504f)).box(0.62, 0.42, 0.62, Q.x, Y + pk - 0.12, 7.2, { bottom: true }); k.paint(tint(P.river, 0x3c5148)); for (let i = 0; i < 3; i++) k.box(0.66, 0.03, 0.66, Q.x, Y + pk + 0.02 + i * 0.1, 7.2); k.paint(tint(P.slate, 0x5a6160)).lathe([[0.52, 0], [0.001, 0.36]], 4, Q.x, Y + pk + 0.3, 7.2);
}
function works(k: Kit) {
  const [ax, az] = Q.a, [bx, bz] = Q.b, gz = 4.42; k.at(ax, Y, az, Math.PI, k => pump(k, NORTH, P.cream, 1, 0)); k.at(bx, Y, bz, Math.PI, k => pump(k, SOUTH, tint(P.mustard, 0xc79a3c, { m: M.paint }), -1, 0.14));
  // One main, one gauge, and a wheel in the middle that both sides have polished.
  k.paint(P.iron); pipe(k, [[Q.x, Y + 0.62, 5.3], [Q.x, Y + 0.62, gz]], 0.075, 9); k.lathe([[0.13, 0], [0.13, 0.05]], 9, Q.x, Y, gz); k.lathe([[0.075, 0.05], [0.075, 0.5], [0.13, 0.55], [0.13, 0.72], [0.07, 0.78], [0.05, 1.2], [0.07, 1.22], [0.07, 1.27]], 9, Q.x, Y, gz); k.paint(NORTH); pipe(k, [[Q.x - 0.1, Y + 0.63, gz], [Q.x - 0.5, Y + 0.63, gz], [Q.x - 0.62, Y + 0.5, gz], [Q.x - 0.62, Y + 0.07, gz - 0.1], [ax + 0.2, Y + 0.06, az + 0.3], [ax, Y + 0.05, az]], 0.04, 6); k.paint(SOUTH); pipe(k, [[Q.x + 0.1, Y + 0.63, gz], [Q.x + 0.5, Y + 0.63, gz], [Q.x + 0.62, Y + 0.5, gz], [Q.x + 0.62, Y + 0.07, gz - 0.1], [bx - 0.2, Y + 0.06, bz + 0.3], [bx, Y + 0.05, bz]], 0.04, 6);
  k.at(Q.x, Y + 0.63, gz - 0.14, Math.PI, k => { k.paint(tint(P.brass, 0xa08b5c)).torus(0.15, 0.014, 0, 0, 0.1, 14, 5); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; k.beam([-Math.cos(a) * 0.145, -Math.sin(a) * 0.145, 0.1], [Math.cos(a) * 0.145, Math.sin(a) * 0.145, 0.1], 0.014); } k.paint(P.iron); rod(k, [0, 0, 0], [0, 0, 0.12], 0.02, 6); });
  k.at(Q.x, Y + 1.43, gz, Math.PI, k => { k.paint(P.brass).push().pitch(HALF).lathe([[0.15, -0.05], [0.165, 0.02], [0.165, 0.05], [0.145, 0.055]], 18, 0, 0, 0, { caps: false }).pop(); k.paint(lit(tint(P.white, 0xefe8d4, { m: M.paint, vary: 0 }), 0.04)); plate(k, Array.from({ length: 18 }, (_, i): V2 => [Math.cos(i / 18 * TAU) * 0.147, Math.sin(i / 18 * TAU) * 0.147]), 0.048); const at = (t: number, r: number): V2 => { const a = Math.PI * 1.25 - t * Math.PI * 1.5; return [Math.cos(a) * r, Math.sin(a) * r]; }; k.paint(P.black); for (let i = 0; i <= 10; i++) stroke(k, at(i / 10, 0.128), at(i / 10, i % 5 ? 0.112 : 0.1), i % 5 ? 0.004 : 0.008, 0.05); k.paint(NORTH); for (let i = 0; i < 4; i++) stroke(k, at(0.46 + i * 0.035, 0.137), at(0.495 + i * 0.035, 0.137), 0.012, 0.0495); k.paint(SOUTH); for (let i = 0; i < 4; i++) stroke(k, at(0.62 + i * 0.035, 0.137), at(0.655 + i * 0.035, 0.137), 0.012, 0.0495); k.paint(tint(P.black, 0x1a1816)); stroke(k, [0.02, 0.012], at(0.41, 0.122), 0.007, 0.053); k.paint(P.brass).ball(0.013, 0.013, 0.008, 0, 0, 0.054, 7, 4); k.paint(P.black).letters('LB', 0.024, 0, -0.07, 0.051, { weight: 0.004 }); k.paint(P.iron).cyl(0.024, 0.14, 0, -0.29, 0, 7); });
  // The bench. Seven planks long, once.
  for (const [s, c] of [[-1, NORTH], [1, SOUTH]] as const) k.at(Q.x + s * 1.62, Y, 5.02, Math.PI, k => { k.paint(c); for (const z of [-0.13, 0.0, 0.13]) k.box(1.12, 0.035, 0.115, 0, 0.42, z); k.box(1.12, 0.1, 0.03, 0, 0.66, -0.2).box(1.12, 0.1, 0.03, 0, 0.8, -0.215); k.paint(P.iron); for (const x of [-0.42, 0.42]) k.beam([x, 0, 0.14], [x, 0.42, 0.1], 0.04).beam([x, 0, -0.16], [x, 0.9, -0.23], 0.04).beam([x, 0.4, -0.17], [x, 0.4, 0.15], 0.035); k.paint(P.pale); card(k, s * 0.56 - 0.001, 0.42, s * 0.56 + 0.001, 0.455, 0.0); k.solid(1.15, 0.45, 0, 0, 0, 0.9); });
  bucket(k, ax + 0.02, Y, az - 0.46, tint(TIN, 0x8f9a8f), 0.15, 0.27, 0.9); bucket(k, bx + 0.42, Y, bz + 0.34, tint(P.mustard, 0xb99442, { m: M.paint }), 0.14, 0.26, -0.7); k.at(ax + 0.13, Y + 0.93, az, 0, k => { k.paint(P.iron); rod(k, [0, 0, 0], [0.06, 0.02, 0], 0.005, 3); }); mug(k, ax + 0.2, Y + 0.78, az, tint(P.sky, 0x8fa9a8, { m: M.paint }), 0.04, 0.08, 0x9aa7a2); k.paint(tint(P.steel, 0x6d7472)); pipe(k, [[ax + 0.1, Y + 0.95, az], [ax + 0.22, Y + 0.86, az + 0.01]], 0.004, 3);
  // The tubs used to be underneath the seat, with the flowers growing
  // through the planks. Rest them on the outer end of each bench.
  for (const side of [-1, 1]) {
    const x = Q.x + side * 1.88;
    potted(k, x - .126, Y + .633, 4.99, 'marigold', side === -1 ? 1.1 : 1.2);
    k.paint(tint(TIN, 0x7f8c84)).box(.56, .178, .236, x, Y + .455, 4.99);
    potted(k, x + .117, Y + .633, 4.99, 'marigold', side === -1 ? .9 : 1);
  }
  // The yellow cottage's wall, which is also the wicket.
  k.at(L0.x1 - 0.012, Y, 0, -HALF, k => { k.paint({ c: 0xdcd6c6, m: M.paper, vary: 0.05 }); for (const i of [-1, 0, 1]) stroke(k, [2.0 + i * 0.1, 0.02], [2.0 + i * 0.105, 0.74 + 0.01 * i], 0.022, 0.002); stroke(k, [1.86, 0.765], [2.14, 0.755], 0.016, 0.002); k.paint({ c: 0x57503f, m: M.paper, vary: 0.1 }); for (const [x, y] of [[1.9, 0.5], [2.32, 1.1], [1.55, 0.92], [2.6, 0.45], [2.12, 1.42], [1.2, 1.5]] as const) blotch(k, x, y, 0.04 + k.rand() * 0.015); }); k.at(L0.x1 - 0.1, lot('grape').y + 0.36, 5.6, -HALF, k => vine(k, 3.8, 0.3, 1.1, { stars: 0, leaves: 90, size: 0.22, paint: tint(P.leaf, 0x55703c) }));
  for (const [x, z] of [[267.9, 3.6], [275.1, 1.6], [275.0, 4.4], [268.0, 1.3], [271.3, 5.2]] as const) weed(k, x, Y, z, 0.2, 4); reeds(k, 275.0, Y, 0.8, 0.8, 6, 0.3); tree(k, 274.3, Y, 10.6, 4.6, 1.7, { n: 4, leaves: 12, c: 0x5a6b39 });
}
const blotch = (k: Kit, x: number, y: number, r: number) => plate(k, Array.from({ length: 7 }, (_, i): V2 => [x + Math.cos(i / 7 * TAU) * r, y + Math.sin(i / 7 * TAU) * r]), 0.0025);
// Emeline sets two flats on the trestles. A coffee tin is all either
// house needs to collect a forfeited stake. The old pressure gauge stays.
const LEDGE = 270.08, DEPTH = 3.52;
// Same old coffee tin, first on the bench and then, sometimes, in July.
function coffee(k: Kit, full: boolean) {
  k.paint(TIN).lathe([[.086, 0], [.091, .009], [.089, .189], [.093, .19], [.093, .2], [.085, .2], [.085, .006], [.001, .006]], 16, 0, 0, 0, { caps: false });
  k.paint(tint(P.river, 0x486665)).lathe([[.092, .022], [.091, .16]], 16, 0, 0, 0, { caps: false });
  for (const h of [.026, .15]) k.paint(P.cream).lathe([[.093, h], [.093, h + .006]], 16, 0, 0, 0, { caps: false });
  k.at(0, 0, 0, Math.PI, k => {
    k.paint(P.cream).quad([-.014,.076,.093], [.014,.076,.093], [.026,.112,.093], [-.026,.112,.093]);
    k.torus(.011, .003, .029, .1, .089, 8, 3).box(.07, .004, .004, 0, .069, .093);
  });
  if (full) for (const s of [-1, 1]) k.paint(s > 0 ? P.cream : P.paper).box(.097, .126, .009, 0, .132, .026 * s);
}

function garden(k: Kit, opt: Readonly<Record<string, unknown>>) {
  const [ax, az] = Q.a;
  k.paint(tint(P.timber, 0x8a694b));
  for (const s of [-1, 1]) {
    const x = LEDGE + s * .66;
    for (const t of [-1, 1]) k.beam([x, Y, DEPTH + t * .305], [x, Y + .76, DEPTH + t * .13], .048);
    k.box(.052, .074, .54, x, Y + .686, DEPTH);
  }
  k.box(1.38, .066, .042, LEDGE, Y + .245, DEPTH);
  for (let i = -1; i <= 1; i++) k.paint(tint(P.timber, 0x997957, { vary: .12 }))
    .box(1.77, .037, .173, LEDGE, Y + .76, DEPTH + i * .178);
  k.solid(1.77, .6, LEDGE, DEPTH, Y, .8);

  const bench = Y + .797;
  k.at(LEDGE, bench, DEPTH, 0, k => {
    // The wire brush and the old spanner, on a piece of blue ticking.
    k.paint({ c: 0x637985, m: M.cloth }).box(.462, .006, .37, -.585, 0, 0);
    k.paint(P.pale);
    for (const z of [-.143, -.133, .133, .143]) k.box(.461, .001, .005, -.585, .006, z);
    k.at(-.568, .006, .053, -.14, k => {
      k.paint(P.timber).soft(.305, .028, .047, 0, 0, 0, .009);
      k.paint(P.iron);
      for (let i = 0; i < 8; ++i) k.box(.008, .019 + .004 * k.rand(), .033, -.134 + i * .016, .028);
      k.paint(tint(P.brass, 0x9f7648)).cyl(.006, .003, .127, .027, 0, 6);
    });
    k.paint(P.steel).beam([-.714, .008, -.048], [-.504, .008, -.107], .021, .006);
    k.at(-.724, .008, -.045, 0, k => k.pitch(HALF).torus(.018, .0045, 0, 0, 0, 9, 4));
    for (const s of [-1, 1]) k.beam([-.522, .009, -.103], [-.478, .009, -.114 + s * .02], .012, .008);

    // The flats have the same starts, crowded at one end until she
    // takes the time to separate them. Taller labels face the sun.
    for (let i = 0; i < 2; ++i) k.at(-.108 + i * .443, 0, .006, .04 - .067 * i, k => {
      k.paint(tint(P.timber, i ? 0x775238 : 0x906948));
      for (const s of [-1, 1]) k.box(.417, .091, .014, 0, 0, s * .186).box(.014, .09, .358, s * .2);
      k.paint({ c: 0x403127, m: M.ground }).box(.388, .079, .363);
      const spaced = Number(opt.trays) > i;
      for (let r = 0; r < 4; r++) for (let j = 0; j < 4; j++) {
        const x = -.138 + j * .091 + .014 * k.rand();
        const z = (r - 1.5) * (spaced ? .09 : .037) + .011 * k.rand() + (spaced ? 0 : .089);
        const h = .13 + k.rand() * .037;
        const top: V3 = [x + k.rand() * .022 - .011, h, z + .012];
        k.paint(tint(P.sage, 0x758641));
        rod(k, [x, .073, z], top, .002, 3);
        const a = k.rand() * TAU, dx = .034 * Math.cos(a), dz = .034 * Math.sin(a);
        for (const side of [-1, 1]) {
          const [u, v, w] = top;
          const point: V3 = [u + side * dx, v + .021, w + side * dz];
          const p: V3 = [u + side * .53 * dx + .31 * dz, v + .016, w + side * .53 * dz - .31 * dx];
          const q: V3 = [p[0] - .62 * dz, p[1] + .005, p[2] + .62 * dx];
          k.paint({ c: side === 1 ? 0x739143 : 0x97a74e, m: M.leaf, wind: .08 })
            .quad(top, p, point, q).quad(q, point, p, top);
        }
      }
      k.paint(P.pale).beam([.11, .067, .15], [.105, .225, .182], .035, .004);
    });
    k.at(.713, 0, -.058, .08, k => coffee(k, !!opt.tin));
  });

  // The telltale measures cleanings. It has its own face and a linkage
  // to the lid, quite separate from the pressure gauge marked LB.
  k.paint(P.brass);
  pipe(k, [[Q.x, Y + 1.27, 4.4], [Q.x - .35, Y + 1.27, 4.4], [Q.x - .35, Y + 1.32, 4.4]], .012, 6);
  k.cyl(.025, .025, Q.x - .35, Y + 1.306, 4.4, 8);
  if (Number(opt.dial) >= 0) {
    k.at(Q.x - .35, Y + 1.43, 4.39, Math.PI, k => {
      k.pitch(HALF).paint(P.brass).cyl(.128, .064, 0, -.03, 0, 20);
      k.paint({ c: 0xf8efcd, m: M.paper, vary: 0 }).cyl(.115, .005, 0, .034, 0, 20);
      k.pitch(-HALF);
      k.paint(P.brass).torus(.118, .006, 0, 0, .038, 24, 4);
      for (const x of [-.078, .078]) k.paint(P.iron).ball(.005, .005, .004, x, -.058, .04, 6, 4);
      for (let j = 0; j < 3; ++j) {
        const a = (j - 1) * 1.1;
        k.paint(j === 2 ? tint(P.iron, 0xaa3118) : P.black).letters(String(j), .033, Math.sin(a) * .082, Math.cos(a) * .082, .041, { weight: .006 });
      }
      k.paint(P.iron).letters('WKS', .021, 0, -.057, .04, { weight: .004 });
      const angle = (Number(opt.dial) - 1) * 1.1;
      stroke(k.paint({ c: 0xbf2b10, m: M.paint }), [0, 0], [Math.sin(angle) * .061, Math.cos(angle) * .061], .01, .043);
      k.paint(P.brass).ball(.009, .009, .007, 0, 0, .045, 6, 4);
    });
  }

  // The town already placed the bucket under the north pump. Keep the
  // dry bucket empty. A few concentric rings catch the last drop.
  k.at(ax + .02, Y, az - .46, .9, k => {
    for (const side of [-1, 1]) k.paint(P.brass).ball(.011, .012, .01, .148 * side, .254, 0, 6, 4);
    k.paint(TIN).push().move(0, .27, 0).pitch(HALF).torus(.148, .005, 0, 0, 0, 20, 4).pop();
    k.paint(tint(TIN, 0x474738)).lathe([[.111, .008], [.115, .022]], 10, 0, 0, 0, { caps: false });
    if (opt.tap === 'dry') k.paint(tint(TIN, 0x52594f)).beam([0, .031, -.106], [0, .031, .106], .006, .002);
  });
  if (opt.tap === 'brown' || opt.tap === 'clear') {
    const tea = opt.tap === 'brown';
    k.at(ax + .02, Y + .212, az - .46, 0, k => {
      k.paint({ c: tea ? 0x8f4919 : 0x6d8b8c, m: M.paint, vary: 0 });
      k.lathe([[.13, -.002], [.131, 0], [.126, .001], [.081, 0], [.068, .003], [.049, 0], [.04, .002], [.012, 0], [0, .002]], 19, 0, 0, 0, { caps: false });
      if (!tea) k.paint({ c: 0x526a69, m: M.paint }).push().turn(.9).beam([0, .0031, -.126], [0, .0031, .126], .005, .001).pop();
      for (const [radius, turn, arc] of [[.044, .23, 2.2], [.069, -1.95, 1.76], [.07, .47, 1.5], [.123, 1.8, 2.8]]) {
        k.paint(lit(tint(P.pale, tea ? 0xd99a5d : 0xa8cdd0), .12));
        k.push().move(0, .005, 0).turn(turn).pitch(HALF).torus(radius, .0016, 0, 0, 0, 18, 3, arc).pop();
      }
    });
  }
}

function july(k: Kit, across: boolean) {
  // Use the crooked line they both painted. Leave the sunniest end of
  // it, next to the curb, uncovered even when they plant all the way up.
  const center = across ? Q.x : Q.x - .48, z0 = 1.48, length = 2, half = across ? .375 : .195;
  const dirt = tint(P.dirt, 0x443324, { m: M.ground });
  k.paint(dirt).box(2 * half, .171, length, center, Y, z0 + length / 2);
  // One box built of old boards, with a pair of battens at the joins.
  for (const side of [-1, 1]) {
    const x = center + side * (half + .011);
    k.paint(tint(P.timber, 0x8c6243)).box(.022, .183, length, x, Y, z0 + length / 2);
    k.box(2 * half + .044, .184, .022, center, Y, z0 + length / 2 + side * (length / 2 + .011));
    for (const dz of [.054, .998, 1.946]) {
      k.paint(side > 0 ? SOUTH : NORTH).box(.028, .194, .066, x + side * .025, Y, z0 + dz);
      for (const dy of [.04, .14]) k.paint(TIN).ball(.006,.006,.006, x + side * .039, Y + dy, z0 + dz, 5, 3);
    }
  }
  k.solid(2 * half + .1, length + .044, center, z0 + length / 2, Y, .36);
  for (let i = 0; i < 6; ++i) {
    const z = z0 + (i + .5) * length / 6;
    for (let j = 0; j < (across ? 2 : 1); ++j) {
      const x = center + (across ? j * .34 - .17 : 0) + .04 * Math.sin(i + j);
      potted(k, x, Y + .171, z + .034 * Math.cos(i + j), 'marigold', 1.28 + .4 * k.rand());
    }
    if (across) continue;
    const x = Q.x + .468 + .058 * Math.sin(i * 2.7);
    if (!i) k.at(x, Y, z, .19, k => coffee(k, false));
    else k.paint(tint(P.brick, i % 2 ? 0xae6247 : 0x934634)).lathe([[.093, 0], [.133, .19], [.142, .19], [.142, .21], [.12, .21]], 12, x, Y, z);
    k.paint(dirt).cyl(i ? .12 : .082, .008, x, Y + (i ? .21 : .186), z);
    potted(k, x, Y + (i ? .218 : .194), z, 'marigold', (i ? .9 : .75) + .22 * k.rand());
  }
  if (!across) k.solid(.39, length, Q.x + .468, z0 + length / 2, Y, .31);
}

export function pumpHouse(opt?: Readonly<Record<string, unknown>>): Mesh {
  const k = bench(4430), told = keptAt(opt, 'pump'), rooms = keptAt(opt, 'pumpRooms'); yard(k); living(k, told, 0x3d6b57, engine, { h: rooms }); living(k, told, 0x3d6b57, works); const tree = rooms?.a?.find(a => a[0] === 'tree'); if (tree) planted(k, 274.4, Y, 1.6, tree[2] ?? '', tree[1], 274);
  k.mark('pump.a', Q.a[0] + 0.1, Y, Q.a[1] - 0.98, 0).mark('pump.b', Q.b[0] - 0.1, Y, Q.b[1] - 1.0, 0).anchor('pump.handle', Q.a[0] - 0.565, Y + 0.55, Q.a[1]).anchor('pump.gauge', Q.x, Y + 1.43, 4.36);

  // A Sunday is also a picture you can come back to from an old save.
  // Keep its marks on the regular mesh so it can be located before
  // the trestles arrive. The pressure needle belongs to the building.
  k.mark('pump.line', 270.68, Y, .36, .32).mark('pump.walt', 271.82, Y, 3.74, -2.8)
    .mark('pump.work', 269.9, Y, 2.28, 0).mark('pump.draw', 269.2, Y, 1.76, -.33)
    .mark('pump.read', 271.34, Y, 3.02, -.33).mark('pump.curb', 271.2, Y, .48, 0)
    .anchor('pump.bench', LEDGE - .205, Y + .891, DEPTH)
    .anchor('pump.tin', LEDGE + .713, Y + .928, DEPTH - .058)
    .anchor('pump.sieve', LEDGE - .568, Y + .84, DEPTH + .053)
    .anchor('pump.starts', LEDGE + .15, Y + .93, DEPTH)
    .anchor('pump.bucket', Q.a[0] + .02, Y + .212, Q.a[1] - .46)
    .anchor('pump.dial', Q.x - .35, Y + 1.43, 4.34)
    .anchor('pump.stripe', Q.x, Y + .28, 2.46);
  if (opt?.rota) garden(k, opt);
  if (opt?.flower === 'across' || opt?.flower === 'six') july(k, opt.flower === 'across');
  slopeFloor(k, OPEN[0], OPEN[1], RISE.z1, EDGE, LIFT); flat(k, L0.x0 + 0.3, EDGE, L0.x1, BACK.s, Y); k.solid(Q.w, Q.z1 - Q.z0, Q.x, (Q.z0 + Q.z1) / 2, Y, 3); k.solid(0.4, 0.4, Q.a[0], Q.a[1], Y, 1.3, true).solid(0.6, 0.55, Q.b[0], Q.b[1], Y, 1.4).solid(0.34, 0.5, Q.x, 4.45, Y, 1.5); block(k, OPEN[1], 0.06, L0.x1, 0.06, Y, 1.6, 0.28); block(k, L0.x0, 0.06, OPEN[0] - 0.05, 0.06, Y - 0.5, 1.6, 0.28); block(k, L0.x0 + 0.12, 0, L0.x0 + 0.12, BACK.s, Y, 1.4, 0.3); block(k, L0.x1 + 0.1, 0, L0.x1 + 0.1, BACK.s, Y, 2, 0.3); block(k, L0.x0, BACK.s, L0.x1, BACK.s, Y, 2, 0.2); k.zone('pump', 8, 3.4, 5.1, Q.x, Y - 0.2, 2.75, 1, 'open');
  return k.build();
}
