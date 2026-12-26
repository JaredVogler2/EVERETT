// The one machine everything waits for. A long iron bed, a spar clamped along
// it, and a head that walks from station to station putting holes where the
// drawing says. If you want to know why a thing is late, look at the queue.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, blot, book, dip, hash, mark2, mix, pipe, plate, rag, rod, scrawl, stool, tin } from './bits.ts';
import { hallFills } from './frame.ts';
import { HALL_EYES, hallShade, settle } from './light.ts';
import { Y, num, word } from './plan.ts';
import { wheelStand } from './wheel.ts';

/** Bed runs west to east. The operator stands south of it and looks north. */
export const JIG = { x0: -298.5, x1: -286.5, z: -4.2, top: 1.02, from: -296.35, to: -288.0 } as const;
const cast: Paint = { c: 0x3f5a52, m: M.metal, vary: 0.05 }, castDark: Paint = { c: 0x2f4540, m: M.metal, vary: 0.05 };

export function fixture(o?: Options): Mesh {
  const k = new Kit(3003), L = JIG.x1 - JIG.x0, T = JIG.top, worn = num(o, 'wear', 0.4, 0, 1); k.ground(Y, 0.7, 0.62);
  k.at((JIG.x0 + JIG.x1) / 2, Y, JIG.z, 0, k => {
    // Bed: two flanges and a web, on five pairs of feet. The third is shimmed with a book of bus timetables.
    k.paint(cast).box(L, 0.09, 0.62, 0, T - 0.09, 0).box(L, 0.07, 0.54, 0, T - 0.46, 0).box(L, 0.3, 0.16, 0, T - 0.39, 0, { top: true, bottom: true });
    for (let i = 0; i < 11; i++) k.paint({ ...castDark, vary: 0.04 }).box(0.055, 0.3, 0.5, -L / 2 + 0.6 + i * (L - 1.2) / 10, T - 0.39, 0, { top: true, bottom: true });
    for (let i = 0; i < 5; i++) { const x = -L / 2 + 0.75 + i * (L - 1.5) / 4, lift = i === 2 ? 0.045 : 0; k.paint(cast); for (const z of [-1, 1]) { k.beam([x, T - 0.44, z * 0.2], [x, 0.1 + lift, z * 0.42], 0.2, 0.11); k.box(0.34, 0.07, 0.22, x, 0.03 + lift, z * 0.44); } k.beam([x, 0.3, -0.36], [x, 0.3, 0.36], 0.07, 0.08); if (i === 2) { k.push().move(x, 0, 0.44).turn(0.2); book(k, 0.27, 0.05, 0.2, P.teal); k.pop(); k.box(0.3, 0.03, 0.2, x, 0, -0.44); } else k.paint(P.iron).box(0.4, 0.03, 0.28, x, 0, 0.44).box(0.4, 0.03, 0.28, x, 0, -0.44); }
    // Ways, polished by the head going up and down them since before anybody here was born.
    k.paint({ ...Q.bright, c: mix(Q.bright.c, 0x8a6a4c, worn * 0.35) }); for (const z of [-0.265, 0.265]) k.box(L - 1.5, 0.05, 0.07, 0.35, T, z, { bottom: true });
    k.paint(P.brass).box(L - 1.9, 0.055, 0.008, 0.35, T - 0.075, 0.314, { bottom: true }); k.paint({ c: 0x2b2118, m: 0, vary: 0 }); for (let i = 0; i <= 40; i++) { const x = -L / 2 + 1.35 + i * 0.25; mark2(k, [x, T - 0.072], [x, T - (i % 2 ? 0.05 : 0.035)], 0.006, 0.3195); } for (let i = 1; i <= 20; i++) k.letters(String(i), 0.042, -L / 2 + 1.35 + i * 0.5 - 0.035, T - 0.068, 0.3195, { weight: 0.007 });
    // Leadscrew, its three hangers, and the rack below.
    k.paint(P.steel); rod(k, [-L / 2 + 0.9, T - 0.2, 0.37], [L / 2 - 0.35, T - 0.2, 0.37], 0.026, 7); k.paint(castDark); for (const x of [-L / 2 + 1.6, 0.4, L / 2 - 0.45]) k.box(0.09, 0.16, 0.16, x, T - 0.28, 0.33); k.paint({ c: 0x4a4e4c, m: M.metal }).box(L - 2.2, 0.03, 0.03, 0.35, T - 0.3, 0.29);
    spar(k, L);
    // Gear end. Belt, pulleys, a guard somebody made after the business with the scarf.
    k.push().move(-L / 2 + 0.35, 0, 0); k.paint(cast).box(1.0, 0.5, 0.72, 0, T - 0.45, 0).box(0.86, 0.34, 0.6, -0.02, T + 0.05, 0).box(0.7, 0.07, 0.5, -0.02, T + 0.39, 0); k.paint(castDark).box(0.7, T - 0.45, 0.5, 0, 0, 0); k.paint(P.iron); k.push().move(-0.12, T + 0.22, -0.36).pitch(-Math.PI / 2).cyl(0.26, 0.11, 0, 0, 0, 18).cyl(0.05, 0.24, 0, -0.02, 0, 9).pop();
    k.paint({ ...P.steel, c: 0x9da39f }); k.push().move(0.52, T - 0.05, 0.02).turn(Math.PI / 2); for (const [x, y, r] of [[-0.12, 0.17, 0.13], [0.1, 0.05, 0.085]] as const) { k.push().move(x, y, 0.0).pitch(Math.PI / 2).cyl(r, 0.045, 0, 0, 0, 16).pop(); k.push().move(x, y, 0.046); for (let i = 0; i < 12; i++) k.push().roll(i * Math.PI / 6).box(0.02, 0.028, 0.03, 0, r - 0.006, -0.03).pop(); k.pop(); } k.pop();
    k.paint({ ...P.mustard, m: M.metal }).box(0.05, 0.36, 0.5, 0.62, T - 0.12, -0.02); k.paint(P.black); for (let i = 0; i < 4; i++) k.beam([0.647, T - 0.1 + i * 0.09, -0.24], [0.647, T - 0.02 + i * 0.09, 0.2], 0.003, 0.035);
    k.paint(P.black).box(0.2, 0.3, 0.1, 0.1, T + 0.02, 0.33); k.paint({ c: 0x4f9c6c, m: 0 }).push().move(0.05, T + 0.22, 0.38).pitch(Math.PI / 2).cyl(0.022, 0.02, 0, 0, 0, 9).pop(); k.paint({ c: 0x6d3a32, m: 0 }).push().move(0.15, T + 0.22, 0.38).pitch(Math.PI / 2).cyl(0.03, 0.028, 0, 0, 0, 10).pop();
    k.paint(P.steel); rod(k, [-0.22, T - 0.1, 0.34], [-0.3, T + 0.3, 0.52], 0.013, 5); k.paint(P.black).ball(0.034, 0.034, 0.034, -0.3, T + 0.32, 0.53, 8, 5); k.anchor('fixture.lever', -0.3, T + 0.32, 0.53);
    const up = 7.85 - Y, bx = -0.12, bz = -0.42; k.paint({ c: 0x4a3426, m: M.cloth, vary: 0.02 }); for (const s of [-1, 1]) k.sheet([bx + s * 0.265, T + 0.22, bz - 0.05], [bx + s * 0.265, T + 0.22, bz + 0.05], [bx + s * 0.145, up, bz + 0.05], [bx + s * 0.145, up, bz - 0.05]); k.paint(P.iron); k.push().move(bx, up, bz).pitch(-Math.PI / 2).cyl(0.145, 0.12, 0, -0.06, 0, 14).cyl(0.03, 1.5, 0, -0.75, 0, 7).pop(); k.paint(castDark).box(0.4, 0.3, 0.46, bx, up - 0.14, bz + 0.75); for (const z of [-0.6, 0.42]) k.paint(P.iron).box(0.09, 0.62, 0.05, bx, up, bz + z); k.pop();
    // Far end: stop, spare crank, oil can, someone's tin of peppermints.
    k.paint(cast).box(0.34, 0.34, 0.6, L / 2 - 0.22, T, 0); k.push().move(L / 2 - 0.22, T + 0.34, 0.12); k.paint({ ...Q.wine, m: M.metal }).lathe([[0.07, 0], [0.075, 0.02], [0.05, 0.09], [0.012, 0.13]], 10); k.paint(P.brass); pipe(k, [[0.04, 0.07, 0], [0.12, 0.16, 0], [0.2, 0.18, 0]], 0.006, 4); k.move(0.03, 0, -0.24); tin(k, 0.05, 0.03, P.sky); k.pop();
    // DO NOT LEAN, and the place where everybody has.
    k.push().move(1.85, T - 0.6, 0.43).roll(-0.02); k.paint(P.iron); for (const x of [-0.42, 0.42]) rod(k, [x, 0.2, 0], [x, 0.4, -0.05], 0.005, 3); k.paint({ ...P.cream, vary: 0 }).box(1.06, 0.21, 0.016); k.paint({ c: 0x4a2a24, m: 0, vary: 0 }).letters('DO NOT LEAN', 0.115, 0, 0.048, 0.017, { weight: 0.02, track: 0.34 }); k.pop(); k.paint({ c: 0x8d9691, m: M.metal, vary: 0.02 }).quad([1.35, T + 0.0015, 0.309], [2.35, T + 0.0015, 0.309], [2.2, T + 0.0015, 0.2], [1.5, T + 0.0015, 0.2]);
    k.solid(L + 0.1, 0.95, 0, 0, 0, 1.6);
    // A duckboard worn to the shape of one man, and the stool he does not use.
    k.paint(Q.topOld).boards(2.6, 0.72, 0, 0.055, 1.3, { board: 0.12, gap: 0.035, thick: 0.035 }); k.paint(P.timber); for (const x of [-1.1, 0, 1.1]) k.box(0.06, 0.03, 0.72, x, 0, 1.3); k.at(1.75, 0, 1.25, 0.4, k => stool(k, 0.68));
    k.push().move(-2.6, T + 0.052, 0.24); rag(k, Q.denim, 0.12); k.pop();
  });
  wheelStand(k); // what is waiting goes round behind it
  blot(k, -292.2, Y + 0.006, -2.6, 0.7, Q.oil, Q.slab, 1.8);
  const [wx, wz] = [(JIG.x0 + JIG.x1) / 2 - 0.05, JIG.z + 1.42];
  k.mark('floor.machine', wx, Y + 0.055, wz, Math.PI).floor(2.6, 0.72, (JIG.x0 + JIG.x1) / 2, Y + 0.055, JIG.z + 1.3);
  k.anchor('floor.machineWork', wx, Y + T + 0.24, JIG.z + 0.05).anchor('fixture.head0', JIG.from, Y + T + 0.05, JIG.z).anchor('fixture.head1', JIG.to, Y + T + 0.05, JIG.z).anchor('fixture.book', -292.4, Y + 0.05, -3.7);
  return settle(k.build(), { fills: hallFills(o), dim: hallShade, eyes: HALL_EYES, floor: Y });
}
/** Today's spar. Drilled as far as the head has been, pencilled as far as it has not. */
function spar(k: Kit, L: number) {
  const T = JIG.top, x0 = -L / 2 + 1.25, x1 = L / 2 - 0.65, y = T + 0.1; k.paint({ ...Q.spruce, vary: 0.02 }); const n = 6; for (let i = 0; i < n; i++) k.paint({ ...Q.spruce, vary: 0.05 }).box((x1 - x0) / n - 0.002, 0.21, 0.075, x0 + (x1 - x0) * (i + 0.5) / n, y, 0, { bottom: true });
  k.paint(P.timber); for (let i = 0; i < 9; i++) k.box(0.12, 0.1, 0.3, x0 + 0.5 + i * (x1 - x0 - 1) / 8, T, 0, { bottom: true });
  for (let i = 0; i < 9; i++) { const x = x0 + 0.5 + i * (x1 - x0 - 1) / 8, open = i > 6; k.paint(castDark).box(0.07, 0.24, 0.06, x, T + 0.04, -0.12).box(0.07, 0.05, 0.1, x, T + 0.23, -0.07); k.paint(P.steel); rod(k, [x, T + 0.2, -0.13], [x, T + 0.2, -0.24], 0.012, 5); k.paint(i % 4 === 1 ? P.brass : Q.wineIron); k.push().move(x, T + 0.2, -0.24).roll(hash(i) * 2 + (open ? 1.2 : 0)).box(0.018, 0.14, 0.014, 0, -0.07, 0).pop(); }
  const dark: Paint = { c: 0x4a3320, m: 0, vary: 0 }; for (let i = 0; i < 40; i++) { const x = x0 + 0.3 + i * 0.25; if (x > x1 - 0.2) break; if (x < 0.1) { k.paint(dark); dip(k).fan(Array.from({ length: 8 }, (_, j): V3 => [x + Math.cos(j * 0.785) * 0.014, y + 0.14 + Math.sin(j * 0.785) * 0.014, 0.0385])); if (i % 2) dip(k).fan(Array.from({ length: 8 }, (_, j): V3 => [x + 0.09 + Math.cos(j * 0.785) * 0.01, y + 0.06 + Math.sin(j * 0.785) * 0.01, 0.0385])); } else { k.paint({ c: 0x6d6a66, m: 0, vary: 0 }); mark2(k, [x - 0.025, y + 0.14], [x + 0.025, y + 0.14], 0.004, 0.0385); mark2(k, [x, y + 0.115], [x, y + 0.165], 0.004, 0.0385); } }
  k.paint({ ...Q.ply, c: 0xe2c68f, vary: 0.1 }); for (let i = 0; i < 16; i++) { const x = x0 + 0.4 + k.rand() * 4.6, z = 0.1 + k.rand() * 0.12; k.push().move(x, T + 0.004, z).turn(k.rand() * 6).quad([-0.02, 0, 0.006], [0.02, 0.006, 0.006], [0.02, 0.006, -0.006], [-0.02, 0, -0.006]).pop(); }
}

/** The part that walks. Origin on the ways, front toward +Z, travels along X between fixture.head0 and fixture.head1. */
export function fixtureHead(o?: Options): Mesh {
  const k = new Kit(88), lit = num(o, 'lit', 1, 0, 1) > 0; k.openSky(0.55);
  k.paint(cast).box(0.78, 0.13, 0.16, 0, 0, 0.265).box(0.78, 0.13, 0.16, 0, 0, -0.265); for (const z of [-0.265, 0.265]) for (const x of [-0.27, 0.27]) k.box(0.13, 0.86, 0.1, x * 0.92, 0.12, z * 0.98); k.soft(0.74, 0.3, 0.72, 0, 0.96, 0, 0.05); k.paint(castDark).box(0.3, 0.42, 0.28, 0, 0.72, 0).box(0.46, 0.1, 0.6, 0, 1.25, 0); k.paint({ ...P.steel, vary: 0.03 }).cyl(0.075, 0.2, 0, 0.56, 0, 12);
  k.push().move(0, 1.35, -0.02); k.paint({ ...cast, c: 0x57736a }).cyl(0.17, 0.34, 0, 0, 0, 14); k.paint(P.iron).cyl(0.12, 0.05, 0, 0.34, 0, 12); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; k.box(0.018, 0.24, 0.018, Math.cos(a) * 0.172, 0.05, Math.sin(a) * 0.172); } k.pop();
  // Front: plate with a pointer on the scale, a lever for feed, a lamp on a stalk, and a feather someone put there.
  k.paint(cast).box(0.5, 0.3, 0.07, 0, -0.13, 0.37); k.paint(P.brass).box(0.012, 0.09, 0.012, 0, -0.17, 0.41).box(0.16, 0.05, 0.006, -0.14, 0.05, 0.408); k.paint(P.steel); for (const z of [0.36]) for (const a of [0.4, 0.4 + 2.094, 0.4 + 4.189]) { const c: V3 = [0.36, 1.1, z - 0.28]; rod(k, c, [c[0] + 0.02, c[1] + Math.sin(a) * 0.2, c[2] + Math.cos(a) * 0.2], 0.011, 5); k.paint(P.black).ball(0.024, 0.024, 0.024, c[0] + 0.02, c[1] + Math.sin(a) * 0.21, c[2] + Math.cos(a) * 0.21, 7, 5).paint(P.steel); }
  k.paint(P.iron); pipe(k, [[-0.3, 1.2, 0.3], [-0.38, 1.12, 0.46], [-0.3, 0.9, 0.52], [-0.18, 0.72, 0.42]], 0.012, 5); k.push().move(-0.16, 0.68, 0.38).pitch(0.7).roll(-0.4); k.paint(Q.enamel).lathe([[0.085, -0.05], [0.06, 0.03], [0.025, 0.07]], 11, 0, 0, 0, { caps: false }); k.paint(lit ? { ...Q.enamelIn, glow: 0.4 } : Q.enamelIn).lathe([[0.024, 0.066], [0.056, 0.028], [0.081, -0.05]], 11, 0, 0, 0, { caps: false }); k.paint(lit ? P.lamp : P.cream).ball(0.03, 0.036, 0.03, 0, -0.01, 0, 7, 5); k.pop(); if (lit) k.light(-0.1, 0.6, 0.32, { r: 5, p: 1.25, name: 'machine', c: 0xffd29a });
  k.paint({ c: 0xe7e0cc, m: 13, vary: 0 }); k.sheet([0.2, 1.36, 0.27], [0.215, 1.36, 0.27], [0.27, 1.6, 0.25], [0.235, 1.6, 0.25]);
  k.paint({ c: 0xe3d9bd, m: 0, vary: 0 }).letters('3', 0.16, 0.0, 1.02, 0.3615, { weight: 0.03 });
  k.anchor('fixture.spindle', 0, 0.56, 0).anchor('fixture.crank', 0.14, 0.04, 0.43).anchor('fixture.lamp', -0.16, 0.66, 0.38);
  return k.build();
}
/** Turns on Y, drops along Y by about 0.15. Origin at the nose of the head, bit hanging down. */
export function fixtureSpindle(): Mesh { const k = new Kit(5); k.openSky(0.6); k.paint(Q.bright).cyl(0.042, 0.14, 0, -0.12, 0, 12); k.paint(P.steel).lathe([[0.02, -0.215], [0.046, -0.19], [0.05, -0.12], [0.035, -0.115]], 12); k.paint(P.iron).box(0.012, 0.03, 0.105, 0, -0.165, 0); k.paint({ ...Q.bright, c: 0xd9d2bf }).lathe([[0.001, -0.36], [0.012, -0.345], [0.012, -0.21]], 7); k.anchor('fixture.bit', 0, -0.36, 0); return k.build(); }
/** The wheel that moves the head. Turns on Z, origin at the hub, handle toward +Z. */
export function fixtureCrank(): Mesh { const k = new Kit(6); k.openSky(0.6); k.paint({ ...P.iron, c: 0x4a5052 }).torus(0.17, 0.016, 0, 0, 0.03, 20, 6); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; rod(k, [0, 0, 0.02], [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.03], 0.012, 5); } k.paint(P.brass).push().pitch(Math.PI / 2).cyl(0.035, 0.07, 0, -0.01, 0, 10).pop(); k.paint(P.pale).push().move(0.17, 0, 0.03).pitch(Math.PI / 2).lathe([[0.014, 0], [0.022, 0.04], [0.02, 0.09], [0.01, 0.1]], 8).pop(); k.anchor('fixture.grip', 0.17, 0, 0.08); return k.build(); }

// ---- the planning board

/** East face of the stores block. Rows are bays, columns are two working weeks. */
export const BOARD = { x: -301.5, y: Y + 0.9, z0: -2.12, z1: 0.98, first: -0.87, step: 0.2, top: 1.27, drop: 0.25 } as const;
export const pegAt = (row: number, slot: number): V3 => [BOARD.x + 0.075, BOARD.y + BOARD.top - 0.08 - row * BOARD.drop, (BOARD.z0 + BOARD.z1) / 2 - BOARD.first - slot * BOARD.step];
export function pegboard(o?: Options): Mesh {
  const k = new Kit(412), w = BOARD.z1 - BOARD.z0; k.openSky(0.95);
  // Faces +X. Local x runs left to right as you read it, which is south to north turned round.
  k.push().move(BOARD.x, BOARD.y, (BOARD.z0 + BOARD.z1) / 2).turn(Math.PI / 2); const zc = (BOARD.z0 + BOARD.z1) / 2, X = (slot: number) => zc - pegAt(0, slot)[2];
  k.paint({ c: 0x2e4a42, m: M.wood, vary: 0.03 }).box(w - 0.1, 1.22, 0.03, 0, 0.2, 0); k.paint(P.timber); for (const y of [-0.12, 0.215, 1.42]) k.box(w, 0.06, 0.06, 0, y - 0.03, 0.005); for (const s of [-1, 1]) k.box(0.07, 1.54, 0.06, s * (w / 2 - 0.03), -0.12, 0.005, { top: true, bottom: true });
  notes(k, w, word(o, 'note', 'raffle', ['raffle', 'carry', 'both', 'none']), typeof o?.over === 'string' ? o.over : ''); if (o?.strips) strips(k, String(o.strips), X(0) - BOARD.step / 2);
  const cream: Paint = { c: 0xe6dcc0, m: 0, vary: 0.01 }, faint: Paint = { c: 0x6f8a7d, m: 0, vary: 0.02 };
  k.paint(cream); ['M', 'T', 'W', 'T', 'F', 'S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => k.letters(d, 0.062, X(i), BOARD.top + 0.035, 0.032, { weight: 0.0105 }));
  k.paint(faint); for (let r = 0; r <= 4; r++) mark2(k, [X(0) - 0.13, BOARD.top - r * BOARD.drop], [X(11) + 0.13, BOARD.top - r * BOARD.drop], 0.008, 0.0318); k.paint(cream); mark2(k, [(X(5) + X(6)) / 2, BOARD.top - 4 * BOARD.drop], [(X(5) + X(6)) / 2, BOARD.top + 0.11], 0.01, 0.0322);
  for (let r = 0; r < 4; r++) {
    const y = BOARD.top - (r + 0.5) * BOARD.drop; k.paint(Q.blackboard).box(0.4, 0.2, 0.012, -w / 2 + 0.34, y - 0.1, 0.03); k.paint(P.timber).box(0.43, 0.018, 0.03, -w / 2 + 0.34, y - 0.115, 0.03); k.paint(Q.wine).letters(String(r + 1), 0.13, -w / 2 + 0.21, y - 0.062, 0.0435, { weight: 0.026 }).paint({ ...cream, c: 0xcfcabb }); k.push().move(-w / 2 + 0.4, y + 0.045, 0.043); scrawl(k, 0.17, 3, 0.045, { c: 0xc9c5b6, m: 0 }, 0.0006); k.pop();
    for (let s = 0; s < 12; s++) { const p = pegAt(r, s), x = X(s), yy = p[1] - BOARD.y; k.paint(P.brass).box(0.03, 0.03, 0.006, x, yy - 0.018, 0.03); rod(k, [x, yy, 0.034], [x, yy - 0.004, 0.072], 0.0036, 4); rod(k, [x, yy - 0.004, 0.072], [x, yy + 0.016, 0.08], 0.0036, 4); k.anchor(`floor.peg.${r}.${s}`, x, yy + 0.0, 0.066); }
  }
  // Shelf for the pegs that are not on the board, chalk, and the good eraser on a string.
  k.paint(P.timber).box(w, 0.025, 0.12, 0, -0.175, 0.05).box(w, 0.03, 0.012, 0, -0.16, 0.112); k.push().move(1.24, -0.15, 0.05); tin(k, 0.045, 0.06, Q.wineIron, true); k.pop(); k.paint(Q.chalk).box(0.07, 0.012, 0.012, 0.3, -0.15, 0.06).box(0.04, 0.012, 0.012, 0.42, -0.15, 0.045); k.paint(P.timber).box(0.12, 0.035, 0.05, -0.1, -0.15, 0.055); k.paint(P.rope).sag([-0.1, -0.125, 0.1], [-w / 2 + 0.08, -0.05, 0.05], 0.12, 0.003, 6, 3);
  k.anchor('floor.pegs', 0.3, 0.72, 0.06).anchor('floor.pegTin', 1.24, -0.08, 0.05).anchor('floor.note', 0, 0.04, 0.05); ['freight', 'show', 'workshop'].forEach((n, r) => k.anchor('peg.' + n, X(5.5), BOARD.top - 0.08 - r * BOARD.drop, 0.08)); k.pop();
  return settle(k.build(), { fills: hallFills(o), dim: () => 1, base: 0.36, eyes: HALL_EYES, floor: Y }); // two good lamps, and nobody has ever turned them off
}
/** One afternoon, laid over the week: a centimetre to the minute. Each strip is cut to the length of a job, and after it hangs a short pale one, for the man who has to look at everything. */
function strips(k: Kit, say: string, x0: number) {
  let n: number[] = []; try { const v: unknown = JSON.parse(say); if (Array.isArray(v)) n = v.map(Number); } catch { /* not placed yet, so all of them want to go first */ } if (n.length < 12 || !n.every(Number.isFinite)) n = [0, 60, 60, 85, 0, 45, 45, 65, 0, 50, 50, 65];
  const at = (m: number) => x0 + Math.max(0, Math.min(248, m)) * BOARD.step / 20, pencil: Paint = { c: 0x3d3a35, m: 0, vary: 0.02 }, pale: Paint = { c: 0xddd2b4, m: M.wood, vary: 0.02 }, jobs: [string, Paint][] = [['ISLAND PLANE', { c: 0x86aaa4, m: M.wood }], ['YELLOW ONE', { c: 0xd3a045, m: M.wood }], ['ETTA', { c: 0xa9b28b, m: M.wood }]];
  // The rule for the day goes over the letters for the week.
  k.paint(pale).box(2.52, 0.09, 0.012, at(120), BOARD.top + 0.022, 0.038); k.paint(pencil); for (let i = 0; i <= 12; i++) k.box(0.005, i % 3 ? 0.016 : 0.03, 0.002, at(i * 20), BOARD.top + 0.023, 0.045, { bottom: true }); for (let i = 0; i < 5; i++) k.letters(String(i + 3), 0.044, at(i * 60) + (i === 4 ? -0.028 : 0.026), BOARD.top + 0.058, 0.0445, { weight: 0.007, hand: 0.1 });
  jobs.forEach(([name, coat], r) => {
    const [a, b, c, d] = n.slice(r * 4, r * 4 + 4).map(at), y = BOARD.top - 0.08 - r * BOARD.drop, lath = (x0: number, x1: number, q: Paint) => { k.paint({ ...q, vary: 0.05 }).box(Math.max(0.03, x1 - x0 - 0.004), 0.085, 0.012, (x0 + x1) / 2, y - 0.063, 0.052); };
    if (c - b > 0.012) k.paint(P.rope).sag([b - 0.01, y - 0.02, 0.06], [c + 0.01, y - 0.02, 0.06], 0.03 + (c - b) * 0.16, 0.003, 7, 3);
    const h = Math.min(0.036, (b - a - 0.05) / (name.length * 0.8)); lath(a, b, coat); if (h > 0.012) k.paint(pencil).letters(name, h, a + 0.03, y - 0.02 - h / 2, 0.0587, { weight: h * 0.15, hand: 0.22, align: 'left' }); lath(c, d, pale); k.paint(pencil); for (let i = 0; i < 13; i++) { const p = (j: number): V2 => { const t = 1.1 - j * 0.53, q = 0.027 + j * 0.0005; return [(c + d) / 2 + Math.cos(t) * q * 1.15, y - 0.021 + Math.sin(t) * q]; }; mark2(k, p(i), p(i + 1), 0.0038, 0.0587); } // once round, and a bit over
  });
  // Two of them have somebody waiting.
  for (const [r, m, t] of [[0, 120, '5'], [1, 135, '5.15']] as const) k.at(at(m), BOARD.top - r * BOARD.drop - 0.008, 0.034, 0, k => { k.paint(P.brass); rod(k, [0, 0, 0], [0, 0.004, 0.05], 0.004, 4); k.paint(P.rope); rod(k, [0, 0.002, 0.044], [0.006, -0.05, 0.046], 0.0022, 3); k.push().move(0.006, -0.05, 0.046).roll(r ? 0.07 : -0.05); k.paint({ c: 0xd2b071, m: M.paper, vary: 0.05 }).box(0.09, 0.066, 0.002, 0, -0.066, 0); k.paint(pencil).letters(t, r ? 0.028 : 0.042, 0, r ? -0.047 : -0.054, 0.0016, { weight: 0.005, hand: 0.25 }); k.pop(); });
}
/** The strip along the bottom, for anything that is not an aeroplane. It is wiped every Friday, round the edges of what nobody dares wipe. */
function notes(k: Kit, w: number, say: string, over: string) {
  k.paint({ ...Q.blackboard, vary: 0.02 }).box(w - 0.1, 0.33, 0.026, 0, -0.13, 0); const smear: Paint = { c: mix(Q.blackboard.c, 0x9aa59b, 0.2), m: 0, vary: 0.03 }, chalk: Paint = { c: 0xddd8c8, m: 0, vary: 0.02 }, z = 0.0265;
  const carry = say === 'carry' || say === 'both', raffle = say === 'raffle' || say === 'both', full = raffle || !!over;
  // A sleeve has been over it, many times, in long passes.
  for (let i = 0; i < 14; i++) { const x = -w / 2 + 0.16 + hash(i, 4) * (w - 0.9), l = 0.3 + hash(i, 8) * 0.55, y = -0.045 + hash(i, 5) * 0.17, s = (hash(i, 9) - 0.5) * 0.09; if (full && x < -0.68 || carry && x + l > (full ? -0.52 : -1.2) && x < 1.36) continue; k.paint({ ...smear, c: mix(Q.blackboard.c, 0x9aa59b, 0.05 + hash(i, 6) * 0.13) }); mark2(k, [x, y], [Math.min(w / 2 - 0.1, x + l), Math.max(-0.05, Math.min(0.14, y + s))], 0.03 + hash(i, 7) * 0.035, z + i * 0.0001); }
  k.paint(chalk); if (raffle) { k.push().move(-w / 2 + 0.52, -0.03, z + 0.001).roll(0.025); k.letters('RAFFLE', 0.13, 0, 0, 0, { weight: 0.013, hand: 0.35 }); mark2(k, [-0.3, -0.035], [0.31, -0.028], 0.009, 0); k.pop(); }
  // Written by somebody tired, in as much room as there was.
  if (over) { const q = over.split(' '), n = Math.ceil(q.length / 2); k.push().move(-w / 2 + 0.62, 0, z + 0.001).roll(-0.05); [q.slice(0, n), q.slice(n)].forEach((t, i) => k.letters(t.join(' '), 0.074, 0, 0.056 - i * 0.12, 0, { weight: 0.0092, hand: 0.34 })); k.pop(); }
  if (carry) { k.push().move(full ? 0.44 : 0.06, 0.0, z + 0.001).roll(-0.008); k.letters('IF WE KEEP YOU, WE CARRY YOU.', 0.083, 0, 0.045, 0, { weight: 0.0095, hand: 0.3, track: 0.3 }); k.letters('G. MARROW.', 0.062, 0.62, -0.062, 0, { weight: 0.008, hand: 0.4 }); k.pop(); }
}
/** A turned peg on a wire eye. Hangs from its origin. One colour to a trade. */
export function peg(o?: Options): Mesh {
  const raw = o?.color, c = typeof raw === 'number' ? raw : typeof raw === 'string' ? /^(#|0x)?[0-9a-f]{6}$/i.test(raw) ? parseInt(raw.slice(-6), 16) : (P as Record<string, Paint>)[raw]?.c ?? P.mustard.c : P.mustard.c, k = new Kit(9 + c % 97), prof: V2[] = [[0.012, -0.155], [0.021, -0.145], [0.021, -0.06], [0.016, -0.052], [0.016, -0.042], [0.02, -0.036], [0.014, -0.014], [0.004, -0.01]];
  k.paint(P.steel).push().move(0, -0.002, 0).turn(Math.PI / 2).torus(0.0095, 0.0022, 0, 0, 0, 8, 3).pop(); k.paint({ c, m: M.wood, vary: 0.02 }).lathe(prof, 9); k.paint({ c: 0xe6dcc0, m: 0, vary: 0 }).lathe([[0.0216, -0.112], [0.0216, -0.092]], 9, 0, 0, 0, { caps: false }); k.anchor('peg.grip', 0, -0.1, 0);
  return k.build();
}
