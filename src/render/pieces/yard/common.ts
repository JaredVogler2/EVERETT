// The common floor, between the shared machine and the lockers. Nothing here
// belongs to a bay. It belongs to whoever put it down last.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, bench, blot, boatEngine, cat, chair, crate, deskLamp, dip, disc, hash, jar, mark2, mix, mug, papers, pendant, pipe, plate, rag, rod, scars, scrawl, slab2, stool, tag, tin, tint, toolbox, trestle, tyre, vice } from './bits.ts';
import { hallFills, working } from './frame.ts';
import { NEAR_EYES, hallShade, settle, type Fill } from './light.ts';
import { wing } from './plane.ts';
import { DOOR, H, STOVE, Y, slopeAt } from './plan.ts';

const { PI } = Math, E = H.x1 - 0.22;

export function hangarCommon(o?: Options): Mesh {
  const k = new Kit(2718), open = working(o, 0), fills: Fill[] = open ? [{ at: [-293.9, Y + 2.35, 1.9], p: 2.4, r: 7 }, { at: [STOVE.x, Y + 0.5, STOVE.z + 0.5], p: 1.1, r: 4.5 }] : [];
  k.ground(Y, 0.8, 0.6);
  loft(k, open); cloth(k, open); boats(k, open); tin_(k, open); stove(k, open); crib(k); goods(k); tug(k); aloft(k);
  return settle(k.build(), { fills: [...hallFills(o), ...fills], dim: hallShade, eyes: NEAR_EYES, floor: Y });
}

/** A line drawn on the table, up being away from you. */
const float = (t: number): number => { const s = [[0, 0.12], [0.08, 0.045], [0.2, 0.012], [0.36, 0], [0.52, -0.004], [0.521, 0.032], [0.7, 0.062], [0.88, 0.115], [1, 0.17]]; for (let i = 1; i < s.length; i++) if (t <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (t - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return 0.17; };
/** Where things are drawn full size before anybody is allowed to cut anything. */
function loft(k: Kit, open: boolean) {
  k.at(-293.9, Y, 1.9, 0, k => {
    const T = 0.93, w = 4.8, d = 1.4; k.paint({ ...Q.ply, c: 0xb8966a, vary: 0.03 }); for (let i = 0; i < 2; i++) k.box(w / 2 - 0.004, 0.05, d, (i - 0.5) * w / 2, T - 0.05, 0); k.paint(P.timber); for (const x of [-2.1, -0.7, 0.7, 2.1]) { k.box(0.09, T - 0.05, 0.09, x, 0, -0.55, { top: true, bottom: true }).box(0.09, T - 0.05, 0.09, x, 0, 0.55, { top: true, bottom: true }).box(0.06, 0.08, 1.02, x, 0.24, 0); } k.box(w - 0.3, 0.11, 0.04, 0, T - 0.16, 0.6).box(w - 0.3, 0.11, 0.04, 0, T - 0.16, -0.6); k.solid(w, d, 0, 0, 0, T);
    // Rolls of everything they have ever built, and three things they only meant to.
    k.paint(Q.boardDark).box(w - 0.3, 0.025, 1.0, 0, 0.3, 0, { bottom: true }); for (let i = 0; i < 9; i++) { const r = 0.035 + hash(i, 4) * 0.025, l = 1.0 + hash(i, 7) * 0.7, x = -1.35 + (i % 3) * 1.3 + hash(i) * 0.2, z = -0.36 + Math.floor(i / 3) * 0.32 + hash(i, 2) * 0.05; k.paint({ ...P.paper, c: [0xd9cfb4, 0xb9c6cc, 0xcbb890][i % 3], vary: 0.06 }).push().move(x - l / 2, 0.325 + r, z).roll(-PI / 2).cyl(r, l, 0, 0, 0, 7).pop(); }
    // Today's sheet. A float, at the size a float is.
    k.push().move(-0.25, T + 0.003, 0.0).pitch(-PI / 2); k.paint({ ...P.paper, c: 0xe4dcc6, vary: 0 }).quad([-2.05, -0.58, 0], [2.0, -0.56, 0], [2.02, 0.56, 0], [-2.04, 0.58, 0]); const ink: Paint = { c: 0x39424c, m: 0, vary: 0 }, red: Paint = { c: 0x94493c, m: 0, vary: 0 }, X = (t: number) => -1.85 + t * 3.6; k.paint(ink);
    for (let i = 0; i < 18; i++) { const a = i / 18, b = (i + 1) / 18; mark2(k, [X(a), -0.32 + float(a) * 1.7], [X(b), -0.32 + float(b) * 1.7], 0.009, 0.002); mark2(k, [X(a), 0.06 - a * a * 0.05 - (a < 0.12 ? (0.12 - a) * 1.6 : 0)], [X(b), 0.06 - b * b * 0.05 - (b < 0.12 ? (0.12 - b) * 1.6 : 0)], 0.009, 0.002); mark2(k, [X(a), 0.3 + Math.sin(Math.min(1, a * 1.25) * 1.57) * 0.13 - Math.max(0, a - 0.6) * 0.27], [X(b), 0.3 + Math.sin(Math.min(1, b * 1.25) * 1.57) * 0.13 - Math.max(0, b - 0.6) * 0.27], 0.006, 0.002); }
    mark2(k, [X(0), 0.3], [X(1), 0.3], 0.004, 0.002); k.paint({ ...ink, c: 0x8b9197 }); for (let i = 1; i < 11; i++) mark2(k, [X(i / 11), -0.42], [X(i / 11), 0.46], 0.0035, 0.0015); k.paint(red); mark2(k, [X(0.521), -0.42], [X(0.521), 0.14], 0.008, 0.0025); for (let j = 0; j < 9; j++) { const a = j * 0.7, b = a + 0.72; mark2(k, [X(0.52) + Math.cos(a) * 0.15, -0.27 + Math.sin(a) * 0.12], [X(0.52) + Math.cos(b) * 0.15, -0.27 + Math.sin(b) * 0.12], 0.009, 0.003); } k.push().move(X(0.52) + 0.36, -0.38, 0.002); scrawl(k, 0.3, 3, 0.042, red); k.pop(); k.push().move(1.62, -0.36, 0.002); k.paint({ ...ink, c: 0x8b9197 }); mark2(k, [-0.3, 0.09], [0.3, 0.09], 0.004); mark2(k, [-0.3, -0.13], [-0.3, 0.09], 0.004); scrawl(k, 0.42, 4, 0.042, ink); k.pop(); k.pop();
    // A sprung batten held to its curve by lead whales. One of them is a duck and always has been.
    const by = (t: number): V3 => [-0.25 + X(t), T + 0.012, 0.32 - float(t) * 1.7 - 0.004]; k.paint({ ...Q.spruce, c: 0xe0c48f }); for (let i = 0; i < 9; i++) k.beam(by(i / 9 * 0.5), by((i + 1) / 9 * 0.5), 0.008, 0.016, true);
    for (const [t, a] of [[0.03, 0.5], [0.13, 0.2], [0.25, 0.1], [0.37, -0.05], [0.49, 0.06]] as const) { const p = by(t), duck = t === 0.25; k.push().move(p[0], T + 0.004, p[2] + 0.12).turn(a + PI / 2 - 0.1); if (duck) { k.paint({ c: 0x7b6248, m: 1 }).ball(0.075, 0.035, 0.042, 0, 0.036, 0, 8, 5); k.paint({ c: 0x35594c, m: 1 }).ball(0.026, 0.028, 0.024, 0.062, 0.088, 0, 7, 5); k.paint(P.mustard).beam([0.082, 0.086, 0], [0.112, 0.08, 0], 0.02, 0.008); } else { k.paint({ c: 0x6b7073, m: 2, vary: 0.08 }).lathe([[0.01, -0.075], [0.036, -0.05], [0.04, 0], [0.03, 0.045], [0.008, 0.07]].map(([r, y]): V2 => [r, y]), 7, 0, 0, 0, { caps: false }); k.pop(); k.push().move(p[0], T + 0.036, p[2] + 0.12).turn(a + PI / 2 - 0.1).roll(-PI / 2); k.paint({ c: 0x6b7073, m: 2, vary: 0.08 }).lathe([[0.008, -0.08], [0.034, -0.055], [0.038, 0], [0.028, 0.045], [0.008, 0.07]], 7, 0, 0, 0, { caps: false }); k.paint(P.brass); pipe(k, [[0, 0.06, 0], [-0.03, 0.09, 0], [0.018, 0.112, 0]], 0.0045, 3); } k.pop(); }
    k.push().move(1.9, T + 0.0065, 0.2).turn(-0.12).pitch(-PI / 2); k.paint({ c: 0x24332e, m: 0, vary: 0.02 }).quad([-0.47, -0.31, 0], [0.45, -0.31, 0], [0.45, 0.29, 0], [-0.47, 0.29, 0]); k.pop(); // the cutting mat
    k.push().move(1.98, T + 0.007, -0.2).turn(2.3); cat(k); k.pop(); k.anchor('floor.cat', 1.98, T + 0.1, -0.2);
    k.push().move(2.1, T, 0.36); mug(k, P.sage); k.pop(); k.push().move(-2.2, T, -0.42); jar(k, Q.linen, 0.04, 0.07); k.paint(P.mustard); for (let i = 0; i < 5; i++) rod(k, [0, 0.05, 0], [Math.cos(i * 1.3) * 0.03, 0.18 + i * 0.006, Math.sin(i * 1.3) * 0.03], 0.0035, 4); k.pop();
    k.push().move(1.05, T + 0.008, 0.52).turn(0.16); k.paint({ ...Q.ply, vary: 0.04 }).box(1.0, 0.006, 0.05).box(0.045, 0.014, 0.3, -0.5, 0, 0); k.pop(); k.push().move(-1.55, T + 0.006, -0.36).turn(0.5); k.paint({ c: 0xb8743a, m: 3 }); dip(k).fan([[0, 0.004, 0], [0.28, 0.004, 0], [0, 0.004, -0.16]]); k.pop();
    k.at(-1.55, 0, 1.12, 0.3, k => stool(k, 0.68)); k.at(0.4, 0, -1.1, 0, k => { stool(k, 0.68); k.push().move(0, 0.68, 0); rag(k, Q.sageCloth, 0.2); k.pop(); });
  });
  k.openSky(1); pendant(k, -293.9, Y + 2.35, 1.9, slopeAt(1.9) - 0.35, { r: 0.36, lit: open, light: { r: 7.5, p: 1.0, name: 'layout', c: 0xffc888 }, glow: 0.35 });
  k.mark('floor.prep', -293.55, Y, 3.02, PI).mark('floor.prep1', -291.05, Y, 1.7, -PI / 2);
}

/** A wing half in its shirt. Linen, dope, and forty stitches to the rib. */
function cloth(k: Kit, open: boolean) {
  const x0 = -281.9, z0 = -2.6, h = 0.86; k.push().move(x0, Y + h - 2.82, z0).turn(PI / 2); wing(k, 1, 0.5, { ...Q.linen, c: 0xb7a988 }); k.pop();
  for (const x of [-281.2, -276.9]) k.at(x, Y, -2.98, PI / 2, k => { trestle(k, 1.9, h + 0.02, Q.topOld); k.paint(Q.brown).box(1.7, 0.03, 0.12, 0, h + 0.01, 0); }); k.solid(5.6, 1.7, -279.2, -2.98, Y, 1.1);
  // The rest of the bolt, thrown back over the bare half.
  k.at(-280.0, Y, -1.05, 0.12, k => { crate(k, 0.55, 0.46, 0.4, Q.ply, null); k.paint(Q.ply).box(0.55, 0.02, 0.4, 0, 0.46, 0); k.push().move(-0.12, 0.48, 0); tin(k, 0.075, 0.14, Q.galv, true); k.paint(P.pale); rod(k, [0.03, 0.05, 0], [0.09, 0.26, 0.05], 0.009, 4); k.pop(); k.push().move(0.12, 0.48, 0.02).turn(0.5); k.paint(P.iron).box(0.09, 0.03, 0.18).box(0.03, 0.02, 0.12, 0, 0.07, 0); k.paint(P.timber).box(0.034, 0.03, 0.1, 0, 0.085, 0); k.pop(); k.solid(0.55, 0.4, 0, 0, 0, 0.55); });
  k.mark('floor.bench0', -278.55, Y, -1.62, PI);
  if (open) { k.openSky(1); pendant(k, -279.3, Y + 2.6, -2.6, slopeAt(-2.6) - 0.35, { r: 0.3, light: { r: 6.5, p: 1.2, name: 'wing', c: 0xffc888 } }); }
}

/** Three boats are waiting for these. One of the boats has already paid, in crab. */
function boats(k: Kit, open: boolean) {
  k.at(-278.9, Y, 3.45, 0, k => {
    bench(k, 4.2, 0.86, { top: Q.topOld, h: 0.8, legs: P.timber }); const T = 0.8; scars(k, 4.2, 0.86, T, 8); k.push().move(0, T + 0.002, 0); blot(k, -0.9, 0, 0.1, 0.34, { c: 0x2c2119, m: 1 }, Q.topOld, 1.5, 11); k.pop();
    k.push().move(-1.25, T + 0.06, -0.02).turn(0.05); k.paint(P.timber).box(0.1, 0.06, 0.5, -0.3, -0.06, 0).box(0.1, 0.06, 0.5, 0.3, -0.06, 0); boatEngine(k, { ...Q.enamel, c: 0x3b6660 }, true); k.push().move(-0.35, 0.36, 0.27); tag(k, undefined, 1.4); k.pop(); k.pop();
    k.push().move(1.15, T + 0.06, -0.02).turn(-0.06); k.paint(P.timber).box(0.1, 0.06, 0.5, -0.3, -0.06, 0).box(0.1, 0.06, 0.5, 0.3, -0.06, 0); boatEngine(k, { ...Q.wineIron, c: 0x69705c }, false); k.push().move(0.25, 0.4, 0.27); tag(k, { ...P.paper, c: 0xbfd0c8 }, 1.4); k.pop(); k.pop();
    // Four of everything, in the order they came out.
    k.push().move(-0.12, T, 0.16); k.paint({ ...P.paper, vary: 0.02 }).quad([-0.3, 0.003, 0.2], [0.32, 0.003, 0.17], [0.3, 0.003, -0.22], [-0.31, 0.003, -0.2]); for (let i = 0; i < 4; i++) { const x = -0.21 + i * 0.14; k.paint({ ...P.alloy, vary: 0.1 }).cyl(0.045, 0.085, x, 0.004, -0.08, 9); k.paint(P.steel).beam([x, 0.02, 0.0], [x + 0.01, 0.02, 0.15], 0.022, 0.018); k.paint({ c: 0x4a4540, m: 13 }); mark2(k.push().move(x, 0.005, 0.12).pitch(-PI / 2), [-0.012, 0], [0.012, 0], 0.03, 0); k.pop(); } k.pop();
    k.push().move(0.3, T, -0.28); mug(k, P.white); k.pop(); k.push().move(2.0, T, 0.24); deskLamp(k, P.mustard, open, { p: 0.9, r: 4.2, name: 'boats' }); k.pop(); k.push().move(0.32, T, 0.25); rag(k, Q.rag, 0.15); k.pop();
    k.at(1.2, 0, 0.98, 0.2, k => stool(k, 0.56)); k.at(-2.5, 0, 0.05, 0.4, k => { bushel(k); k.solid(0.5, 0.5, 0, 0, 0, 0.4, true); });
    k.push().move(-0.1, 0.24, 0.02); k.paint(Q.galv).lathe([[0.26, 0], [0.3, 0.08], [0.28, 0.08], [0.25, 0.015]], 12); disc(k.paint(P.black), 0.262, 0, 0.03, 0, 12); k.pop();
  });
  k.mark('floor.bench1', -279.3, Y, 4.35, PI);
}
function bushel(k: Kit) {
  k.paint({ ...P.pale, c: 0xa8875a, vary: 0.14 }).lathe([[0.2, 0], [0.27, 0.33]], 12, 0, 0, 0, { flat: true }); k.paint({ ...P.pale, c: 0x8b6b45 }); for (const [r, y] of [[0.215, 0.05], [0.262, 0.27]] as const) k.lathe([[r, y], [r + 0.008, y + 0.035]], 12, 0, 0, 0, { caps: false }); disc(k.paint({ c: 0x4c4636, m: 5 }), 0.255, 0, 0.3, 0, 12);
  for (const [x, z, a, c] of [[-0.08, 0.04, 0.4, 0x5b7681], [0.1, 0.09, 2.4, 0x6c7f7d], [0.04, -0.11, 4.4, 0x57707c]] as const) { k.push().move(x, 0.325, z).turn(a); k.paint({ c, m: 0, vary: 0.06 }).ball(0.085, 0.032, 0.055, 0, 0.005, 0, 8, 4); for (const s of [-1, 1]) { k.beam([s * 0.06, 0.01, 0.04], [s * 0.13, 0.02, 0.09], 0.02, 0.018).beam([s * 0.13, 0.02, 0.09], [s * 0.07, 0.03, 0.15], 0.032, 0.02); k.beam([s * 0.07, 0.0, -0.02], [s * 0.15, -0.02, -0.05], 0.012, 0.012); } k.pop(); }
  k.push().move(0.2, 0.36, 0.02); tag(k, undefined, 1.2); k.pop();
}

/** Sheet metal along the east wall. Everything here started flat. */
function tin_(k: Kit, open: boolean) {
  k.at(E - 0.39, Y, -7, -PI / 2, k => {
    bench(k, 4.2, 0.78, { shelf: true }); scars(k, 4.2, 0.78, 0.92, 8); const T = 0.92; k.push().move(1.75, T, 0.2); vice(k, Q.wineIron); k.pop();
    // Half a cowling on the wooden thing it was persuaded over.
    k.push().move(-1.15, T, -0.02); const arc = (r: number, x: number): V3[] => Array.from({ length: 9 }, (_, i): V3 => { const a = 0.12 + i / 8 * 2.9; return [Math.cos(a) * r, Math.sin(a) * r * 0.86, x]; }); k.paint({ ...Q.ply, c: 0x9a7a52 }).skin([arc(0.36, -0.2), arc(0.36, 0.05), arc(0.3, 0.16)], { closed: false }); k.paint({ ...P.alloy, vary: 0.03 }).skin([arc(0.385, -0.24), arc(0.392, 0.02), arc(0.35, 0.15), arc(0.27, 0.2)], { closed: false }); k.paint({ ...P.alloy, c: 0x7f8583 }).skin([[...arc(0.27, 0.196)].reverse(), [...arc(0.385, -0.24)].reverse()], { closed: false }); k.pop();
    k.push().move(0.05, T, 0.08).turn(0.3); k.paint(Q.brown).soft(0.42, 0.13, 0.34, 0, 0, 0, 0.05); k.push().move(0.02, 0.135, 0.02).turn(0.7); k.paint({ ...P.alloy }); const g = (i: number, j: number): V3 => [(i - 1) * 0.11, 0.0 + (Math.abs(i - 1) + Math.abs(j - 1)) * 0.035, (j - 1) * 0.1]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) k.sheet(g(i, j + 1), g(i + 1, j + 1), g(i + 1, j), g(i, j)); k.pop(); k.pop();
    for (const [x, z, a] of [[0.5, 0.22, 0.6], [0.68, 0.12, 1.0]] as const) { k.push().move(x, T + 0.045, z).turn(a); k.paint({ ...Q.ply, vary: 0.1 }); rod(k, [0, 0, 0], [0.28, -0.03, 0], 0.012, 5); k.push().pitch(PI / 2).cyl(0.045, 0.13, 0, -0.065, 0, 8).pop(); k.pop(); } k.push().move(1.1, T, -0.1); mug(k, P.sky); k.pop(); k.push().move(1.25, T, -0.18); deskLamp(k, P.sage, open, { p: 0.8, r: 4, name: 'sheet' }); k.pop();
    // Templates. Every curve on every aeroplane, and one that is plainly a guitar.
    k.push().move(0, 1.62, -0.375); k.paint({ ...Q.dadoOld, c: 0x4f5f56 }).box(4.5, 1.34, 0.02, 0, -0.1, -0.015); k.paint(P.timber).box(4.5, 0.07, 0.04, 0, 1.2, 0); const hang = (x: number, pts: V2[], c: Paint) => { k.push().move(x, 1.2, 0.03); k.paint(P.brass).box(0.012, 0.012, 0.05); k.roll((hash(x) - 0.5) * 0.08).size(1.12, 1.12, 1); slab2(k.paint({ ...c, vary: 0.06 }), pts, 0, 0.012); k.pop(); }, ply: Paint = { ...Q.ply, c: 0xcdb083 }, fibre: Paint = { c: 0x9a6248, m: 0 };
    hang(-1.8, [[0, 0.03], [-0.12, -0.02], [-0.2, -0.4], [-0.17, -0.95], [0.02, -1.0], [0.1, -0.5], [0.1, -0.04]], ply); hang(-1.2, [[0, 0.03], [-0.2, -0.05], [-0.24, -0.34], [-0.1, -0.62], [0.16, -0.72], [0.22, -0.3], [0.12, -0.03]], fibre); hang(-0.62, [[0, 0.03], [-0.05, 0], [-0.17, -0.55], [-0.02, -1.05], [0.17, -0.6], [0.05, 0]], ply); hang(1.05, [[0, 0.03], [-0.24, -0.02], [-0.26, -0.2], [0.2, -0.86], [0.26, -0.82], [0.14, -0.1]], fibre); hang(1.7, [[0, 0.03], [-0.18, -0.06], [-0.22, -0.3], [0, -0.42], [0.22, -0.3], [0.18, -0.06]], ply);
    const gt: V2[] = [[0.03, 0.03], [-0.03, 0.03], [-0.03, -0.36], [-0.12, -0.38], [-0.15, -0.5], [-0.1, -0.6], [-0.19, -0.72], [-0.19, -0.88], [-0.1, -0.98], [0.1, -0.98], [0.19, -0.88], [0.19, -0.72], [0.1, -0.6], [0.15, -0.5], [0.12, -0.38], [0.03, -0.36]]; hang(0.2, gt, { ...ply, c: 0xe0b768 }); k.paint({ c: 0x3b3026, m: 0, vary: 0 }); k.push().move(0.2, 1.2, 0.0).size(1.12, 1.12, 1); disc(k.push().move(0, -0.62, 0.044).pitch(PI / 2), 0.055, 0, 0, 0, 10); k.pop(); k.pop(); k.anchor('floor.guitar', 0.2, 0.6, 0.06); k.pop();
  });
  k.mark('floor.bench3', -273.75, Y, -6.9, PI / 2);
  // The wheel. Metal goes in flat and comes out having thought about it.
  k.at(-275.35, Y, -10.2, 0.5, k => {
    const c: Paint = { ...P.sage, m: M.metal, c: 0x66745c }; k.paint(c); slab2(k, [[-0.75, 0.12], [-0.45, 0.12], [-0.34, 0.75], [-0.38, 1.2], [-0.2, 1.42], [0.36, 1.45], [0.36, 1.62], [-0.3, 1.66], [-0.6, 1.4], [-0.62, 0.7]], -0.07, 0.14); slab2(k, [[-0.45, 0.12], [0.42, 0.42], [0.42, 0.58], [-0.36, 0.62]], -0.07, 0.14); k.box(1.1, 0.12, 0.16, -0.25, 0, 0).box(0.14, 0.1, 0.8, -0.65, 0, 0).box(0.14, 0.1, 0.6, 0.22, 0, 0); k.paint(Q.bright); for (const [y, r, w] of [[1.28, 0.16, 0.06], [1.06, 0.06, 0.09]] as const) k.push().move(0.36, y, 0).pitch(PI / 2).cyl(r, w, 0, -w / 2, 0, 14).pop(); k.paint(c).box(0.1, 0.42, 0.05, 0.36, 0.58, 0.07).box(0.1, 0.42, 0.05, 0.36, 0.58, -0.07).box(0.1, 0.2, 0.05, 0.36, 1.26, 0.07); k.paint(P.iron).push().move(0.36, 0.5, 0).torus(0.13, 0.014, 0, 0, 0, 12, 4).pop();
    k.paint({ ...P.alloy, vary: 0.02 }); const g = (i: number, j: number): V3 => [0.36 + (i - 1.5) * 0.26, 1.12 - ((i - 1.5) ** 2 + (j - 1.5) ** 2) * 0.03, (j - 1.5) * 0.24]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) k.sheet(g(i, j + 1), g(i + 1, j + 1), g(i + 1, j), g(i, j)); k.solid(1.3, 0.8, 0, 0, 0, 1.7); });
  // Long things.
  k.at(E - 0.34, Y, 1.4, -PI / 2, k => {
    k.paint(P.timber); for (const x of [-4.4, -1.5, 1.5, 4.4]) { k.box(0.11, 2.5, 0.11, x, 0, -0.24, { bottom: true }); for (let j = 0; j < 4; j++) k.box(0.08, 0.07, 0.56, x, 0.32 + j * 0.62, 0.04); } k.solid(9.2, 0.66, 0, 0, 0, 2.5);
    for (let i = 0; i < 11; i++) { const row = Math.floor(hash(i, 3) * 4), l = 5.2 + hash(i, 5) * 4, z = -0.12 + (i % 4) * 0.115, x = (hash(i, 9) - 0.5) * (9.4 - l); k.paint({ ...[Q.spruce, Q.ply, P.pale][i % 3], vary: 0.12 }).box(l, 0.05 + hash(i, 2) * 0.09, 0.075, x, 0.39 + row * 0.62, z); } k.paint({ ...P.steel, vary: 0.1 }); for (let i = 0; i < 5; i++) rod(k, [-4.5 + hash(i) * 1.5, 1.05 + (i % 2) * 0.045, -0.12 + i * 0.06], [2.5 + hash(i, 4) * 2, 1.05 + (i % 2) * 0.045, -0.12 + i * 0.06], 0.02, 5);
    k.push().move(4.62, 2.0, 0.1); tag(k, undefined, 1.8); k.pop(); });
}

/** Four chairs that have never matched, round a drum with a fire in it. Policy is made here. */
function stove(k: Kit, open: boolean) {
  k.at(STOVE.x, Y, STOVE.z, 0, k => {
    k.paint({ c: 0x6f5a4c, m: 8, vary: 0.05 }).box(1.05, 0.07, 1.05); k.paint({ c: 0x35312f, m: 2, vary: 0.05 }); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]] as const) k.box(0.05, 0.16, 0.05, x, 0.07, z, { top: true, bottom: true }); k.lathe([[0.26, 0.22], [0.29, 0.3], [0.29, 0.52], [0.31, 0.54], [0.29, 0.56], [0.29, 0.84], [0.2, 0.9]], 12); k.box(0.26, 0.24, 0.04, 0, 0.32, 0.285); k.paint({ c: 0xff7a32, m: 4, glow: open ? 0.75 : 0 }); for (let i = 0; i < 4; i++) k.box(0.2, 0.018, 0.012, 0, 0.36 + i * 0.045, 0.302); k.paint(P.brass).box(0.05, 0.03, 0.03, 0.09, 0.5, 0.312);
    const top = slopeAt(STOVE.z) + 0.2 - Y; k.paint({ c: 0x4a4542, m: 2, vary: 0.05 }); pipe(k, [[0, 0.88, -0.05], [0, 2.7, -0.05], [0.12, 3.0, -0.12], [0.12, 3.3, -0.18], [0.12, top, -0.18]], 0.075, 8); for (const y of [1.6, 2.6, 4.4, 6.2]) k.cyl(0.086, 0.04, y > 3 ? 0.12 : 0, y, y > 3 ? -0.18 : -0.05, 8);
    k.push().move(0.09, 0.9, 0.08); k.paint({ c: 0x41666c, m: 2 }).lathe([[0.1, 0], [0.115, 0.04], [0.1, 0.11], [0.045, 0.15], [0.012, 0.175]], 10); pipe(k, [[0.1, 0.06, 0], [0.15, 0.1, 0.0], [0.17, 0.14, 0.0]], 0.014, 5); k.paint(P.iron); pipe(k, [[-0.08, 0.12, 0], [-0.07, 0.22, 0], [0.07, 0.22, 0], [0.08, 0.12, 0]], 0.006, 4); k.pop(); k.solid(0.9, 0.9, 0, 0, 0, 1.4, true);
    if (open) k.light(0, 0.45, 0.55, { r: 4.2, p: 1.0, c: 0xff8a45, name: 'stove' });
    // A pilot's seat, retired. Two kitchen chairs. A crate that somebody has upholstered with a coat.
    k.at(-1.18, 0, 0.55, 1.95, k => { k.paint({ ...P.timber }).box(0.44, 0.2, 0.4); const wick: Paint = { ...P.rope, c: 0xb18a55, vary: 0.05 }, U = (y: number, r: number, b: number): V3[] => Array.from({ length: 7 }, (_, i): V3 => { const a = PI + i / 6 * PI; return [Math.cos(a) * r, y + (i > 1 && i < 5 ? b : 0), Math.sin(a) * r * 0.82]; }); k.paint(wick).soft(0.46, 0.08, 0.42, 0, 0.2, 0, 0.03); const a = U(0.26, 0.23, 0), b = U(0.46, 0.27, 0.12), c = U(0.5, 0.26, 0.38); k.skin([a, b, c], { closed: false }); k.skin([[...a].reverse(), [...b].reverse(), [...c].reverse()], { closed: false }); k.paint(Q.brown).soft(0.38, 0.05, 0.34, 0, 0.27, 0.01, 0.02); k.mark('floor.stove0', 0, 0, 0.04, 0, 'sit', 0.32); k.solid(0.44, 0.4, 0, -0.05, 0, 0.45); });
    k.at(1.05, 0, 0.75, -2.25, k => { chair(k, P.sky); k.mark('floor.stove1', 0, 0, 0.02, 0, 'sit', 0.45); k.solid(0.38, 0.36, 0, -0.03, 0, 0.5); }); k.at(-0.35, 0, 1.4, 2.9, k => { chair(k, Q.topOld); k.push().move(0.0, 0.452, 0.02).turn(0.2); papers(k, 1, 0.3, 0.36); k.pop(); k.solid(0.38, 0.36, 0, -0.03, 0, 0.5); });
    k.at(0.95, 0, -0.75, 0.6, k => { crate(k, 0.6, 0.34, 0.42, P.pale); k.paint({ ...Q.spruce, vary: 0.18 }); for (let i = 0; i < 8; i++) k.push().move((hash(i) - 0.5) * 0.4, 0.2, (hash(i, 3) - 0.5) * 0.26).roll((hash(i, 5) - 0.5) * 1.3).pitch((hash(i, 7) - 0.5) * 0.6).box(0.035, 0.34, 0.03).pop(); k.solid(0.6, 0.42, 0, 0, 0, 0.5); });
  });
  k.mark('floor.stove2', STOVE.x + 0.3, Y, STOVE.z - 1.25, 0);
}

/** A cage for the tools that walk. Slats, because mesh was dearer. */
function crib(k: Kit) {
  const x0 = -311.6, x1 = -307.6, z0 = -7.3, z1 = -4.75, h = 2.55; k.paint(P.timber); for (const [x, z] of [[x1, z0], [x1, -5.75], [x1, z1], [x0 + 0.1, z0], [-309.6, z0], [-309.6, z1]] as const) k.box(0.1, h, 0.1, x, Y, z, { bottom: true });
  const slats = (a: V2, b: V2) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.21), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); k.at(a[0], Y, a[1], ry, k => { k.paint(P.pale); for (let i = 1; i < n; i++) k.paint({ ...P.pale, vary: 0.16 }).box(0.06, h - 0.12, 0.022, l * i / n, 0.06, 0, { top: true, bottom: true }); k.paint(P.timber).box(l, 0.09, 0.07, l / 2, h - 0.09, 0).box(l, 0.09, 0.07, l / 2, 0.03, 0).box(l, 0.07, 0.05, l / 2, 1.25, 0); k.solid(l, 0.12, l / 2, 0, 0, 2.6); }); };
  slats([x0, z0], [x1, z0]); slats([x1, z0], [x1, -5.75]); slats([x0, z1], [x1, z1]);
  k.at(x1, Y, -5.72, -PI / 2 - 0.34, k => { k.paint(Q.dadoOld); for (let i = 0; i < 5; i++) k.box(0.075, 2.1, 0.022, 0.07 + i * 0.18, 0.1, 0, { bottom: true }); k.box(0.86, 0.09, 0.035, 0.43, 0.2, 0.02).box(0.86, 0.09, 0.035, 0.43, 1.9, 0.02).beam([0.05, 0.3, 0.02], [0.82, 1.9, 0.02], 0.03, 0.08); k.paint(P.brass).box(0.06, 0.09, 0.03, 0.8, 1.05, 0.03); });
  k.at(-310.95, Y, -6.0, PI / 2, k => { k.paint(Q.boardDark); for (const y of [0.45, 0.95]) k.box(2.3, 0.04, 0.6, 0, y, 0); for (const x of [-1.1, 0, 1.1]) k.box(0.05, 0.95, 0.55, x, 0, 0); k.solid(2.3, 0.6, 0, 0, 0, 1); k.paint({ ...Q.wineIron, vary: 0.1 }); for (const x of [-0.8, -0.45]) { k.lathe([[0.13, 0], [0.1, 0.06], [0.055, 0.1], [0.05, 0.3], [0.08, 0.32]], 9, x, 0.99, 0); } k.paint(P.mustard).box(0.36, 0.2, 0.26, 0.15, 0.99, 0); k.paint(P.steel).push().move(0.7, 1.14, 0).torus(0.13, 0.03, 0, 0, 0, 10, 4).pop(); k.paint(P.iron).box(0.5, 0.2, 0.34, -0.55, 0.49, 0).box(0.3, 0.3, 0.3, 0.5, 0.49, 0); k.push().move(-0.5, 0.0, 0); toolbox(k, P.teal, 0.5); k.pop(); });
  k.zone('crib', x1 - x0, h, z1 - z0, (x0 + x1) / 2, Y, (z0 + z1) / 2, 0.4, 'wood');
}

/** Things that arrived and things that are going, which has been known to be the same crate. */
function goods(k: Kit) {
  k.at(-274.0, Y, -12.6, 0, k => { crate(k, 0.95, 0.66, 0.7, P.pale, null); k.paint(Q.ply).box(0.95, 0.02, 0.7, 0, 0.66, 0); k.push().move(-0.12, 0.68, 0.04).turn(0.2); crate(k, 0.6, 0.38, 0.44, Q.ply); k.paint({ ...Q.dust, c: 0xc9b27a, wind: 0 }); for (let i = 0; i < 9; i++) { const a = i * 2.4; k.tri([0, 0.2, 0], [Math.cos(a) * 0.3, 0.44, Math.sin(a) * 0.2], [Math.cos(a + 0.5) * 0.24, 0.4, Math.sin(a + 0.5) * 0.18]).tri([0, 0.2, 0], [Math.cos(a + 0.5) * 0.24, 0.4, Math.sin(a + 0.5) * 0.18], [Math.cos(a) * 0.3, 0.44, Math.sin(a) * 0.2]); } k.pop(); k.solid(1.0, 0.75, 0, 0, 0, 1.1); });
  k.at(-273.05, Y, -11.55, 0.35, k => { crate(k, 0.7, 0.5, 0.5, Q.topOld, null); k.paint(Q.topOld).box(0.7, 0.02, 0.5, 0, 0.5, 0); k.solid(0.7, 0.5, 0, 0, 0, 0.6); });
  // The sack truck, asleep on its feet.
  k.at(-275.05, Y, -12.75, 0.2, k => { k.paint({ ...P.teal, m: M.metal, c: 0x47595c }); for (const s of [-0.17, 0.17]) k.beam([s, 0.1, 0.0], [s * 1.1, 1.28, -0.26], 0.045, 0.045); for (let i = 0; i < 4; i++) k.box(0.34, 0.04, 0.03, 0, 0.3 + i * 0.25, -0.05 - i * 0.055); k.paint(P.iron).box(0.42, 0.012, 0.24, 0, 0.03, 0.13); for (const s of [-0.24, 0.24]) k.push().move(s, 0.12, -0.05).roll(PI / 2).paint(P.rubber).cyl(0.12, 0.05, 0, -0.025, 0, 10).pop(); k.solid(0.5, 0.4, 0, 0, 0, 1.2); });
  k.at(-273.1, Y, -4.2 + 0.0, 0, k => { for (const [x, z, n] of [[0, 0, 4], [-0.15, 0.95, 2]] as const) for (let i = 0; i < n; i++) { k.push().move(x + (hash(i, n) - 0.5) * 0.07, i * 0.185, z + (hash(n, i) - 0.5) * 0.07); tyre(k, 0.27, 0.095, 12); k.pop(); } k.solid(0.78, 0.78, 0, 0, 0, 0.8, true).solid(0.78, 0.78, -0.15, 0.95, 0, 0.4, true); k.push().move(-0.15, 0.37, 0.95); k.paint({ c: 0xb06a4a, m: 0 }).lathe([[0.09, 0], [0.13, 0.18]], 9); k.pop(); });
  k.mark('floor.door', H.x1 - 0.58, Y, DOOR.z1 + 0.62, -PI / 2, 'lean').mark('floor.goods', -274.4, Y, -11.55, PI);
}

/** Pulls aeroplanes. The front of a bread van, the back of a hay cart, and a kitchen chair. */
function tug(k: Kit) {
  k.at(-280.6, Y, -10.4, 0.42, k => { // drives off toward +Z
    const body: Paint = { c: 0x6d8480, m: M.metal, vary: 0.03 }, worn: Paint = { c: 0x4d463f, m: M.metal, vary: 0.05 };
    k.paint(worn); for (const s of [-1, 1]) k.box(0.08, 0.1, 1.95, s * 0.27, 0.3, -0.02); k.box(0.9, 0.09, 0.1, 0, 0.27, -0.62).box(0.72, 0.09, 0.1, 0, 0.18, 0.68);
    for (const s of [-1, 1]) { k.push().move(s * 0.5, 0.33, -0.62).turn(PI / 2); k.paint({ ...P.rubber, c: 0x2c2a29 }).torus(0.24, 0.09, 0, 0, 0, 11, 6); k.pop(); k.push().move(s * 0.41, 0.2, 0.68).turn(PI / 2 + 0.22); k.paint({ ...P.rubber, c: 0x2c2a29 }).torus(0.135, 0.065, 0, 0, 0, 9, 5); k.pop();
      k.paint({ c: 0xcdbb8e, m: M.paint, vary: 0.04 }).push().move(s * 0.5, 0.33, -0.62).roll(-s * PI / 2).cyl(0.17, 0.05, 0, 0, 0, 10).pop().push().move(s * 0.41, 0.2, 0.68).turn(0.22).roll(-s * PI / 2).cyl(0.09, 0.04, 0, 0, 0, 8).pop(); }
    // Nose. One lamp was enough for a bread round.
    k.paint(body).soft(0.6, 0.46, 0.66, 0, 0.36, 0.56, 0.07); k.paint({ ...body, c: 0x5a706c }).box(0.05, 0.03, 0.62, 0, 0.81, 0.55); k.paint(P.black).box(0.36, 0.28, 0.02, 0, 0.44, 0.885); k.paint(P.alloy); for (let i = 0; i < 5; i++) k.box(0.016, 0.28, 0.02, -0.13 + i * 0.065, 0.44, 0.9, { bottom: true });
    k.paint(P.steel).push().move(0.36, 0.72, 0.72).pitch(PI / 2).lathe([[0.03, -0.09], [0.09, 0], [0.09, 0.03]], 9, 0, 0, 0, { caps: false }).pop(); k.paint({ c: 0xb9c2bd, m: M.glass }).push().move(0.36, 0.72, 0.745).pitch(PI / 2); disc(k, 0.085, 0, 0, 0, 9); k.pop(); k.paint(worn).box(0.03, 0.14, 0.03, 0.33, 0.6, 0.68); k.paint(body).cyl(0.03, 0.012, -0.36, 0.74, 0.72, 7).box(0.03, 0.14, 0.03, -0.33, 0.6, 0.68);
    k.paint({ c: 0xe4d8ba, m: M.paint, vary: 0 }); k.push().move(0.303, 0.56, 0.56).turn(PI / 2); k.letters('LOAF', 0.13, 0, 0, 0, { weight: 0.02, hand: 0.12 }); k.pop();
    // Exhaust, with a bean tin on it that lifts when she runs. Wheel, brake, seat.
    k.paint(worn); pipe(k, [[-0.33, 0.5, 0.42], [-0.4, 0.55, 0.4], [-0.4, 1.12, 0.38]], 0.024, 5); k.push().move(-0.4, 1.1, 0.38).roll(0.3); tin(k, 0.042, 0.08, P.steel); k.pop();
    rod(k, [0, 0.78, 0.24], [0, 1.0, -0.02], 0.018, 5); k.push().move(0, 1.0, -0.02).pitch(-0.72 - PI / 2 + PI); k.paint(P.black).torus(0.19, 0.014, 0, 0, 0, 14, 4); k.paint(worn).box(0.36, 0.025, 0.012, 0, -0.012, 0).cyl(0.03, 0.02, 0, 0, 0, 7).pop(); rod(k, [0.24, 0.34, 0.0], [0.27, 0.78, -0.12], 0.012, 4); k.paint(P.black).ball(0.026, 0.026, 0.026, 0.27, 0.79, -0.122, 6, 4);
    k.paint({ ...Q.boardDark, vary: 0.06 }); for (let i = 0; i < 4; i++) k.box(0.74, 0.03, 0.2, 0, 0.4, 0.12 - i * 0.215); k.push().move(0, 0.43, -0.42); chair(k, P.mustard, 0.2); k.paint(Q.blue).soft(0.4, 0.06, 0.38, 0, 0.2, 0.01, 0.025); k.pop();
    // What holds the back down. Nobody has ever been asked to move it.
    k.paint({ ...P.concrete, vary: 0.05 }).box(0.7, 0.3, 0.3, 0, 0.4, -0.86); k.paint({ c: 0x4a463e, m: M.paint, vary: 0 }); k.push().move(0, 0.5, -1.011).turn(PI); k.letters('ABOUT 200', 0.09, 0, 0, 0, { weight: 0.012, hand: 0.35 }); k.pop();
    k.paint(worn).box(0.12, 0.05, 0.16, 0, 0.29, -1.06).cyl(0.02, 0.14, 0, 0.26, -1.09, 6); k.paint({ ...P.mustard, m: M.metal }); rod(k, [0, 0.31, -1.1], [0.32, 0.035, -2.35], 0.024, 5); rod(k, [0.2, 0.04, -2.38], [0.44, 0.04, -2.32], 0.02, 4); k.paint(P.rubber).push().move(0.32, 0.04, -2.36).turn(-0.24).roll(PI / 2).cyl(0.04, 0.05, -0.0, 0.1, 0, 7).pop();
    k.solid(1.16, 2.2, 0, -0.06, 0, 1.1); k.anchor('floor.tug', 0, 0.95, 0.3);
  });
}
/** Overhead, where things go when nobody can bear to decide. */
function aloft(k: Kit) {
  k.noGround(); const y = 7.05, z = -10.2; k.push().move(-283.35, y - 3.05, z + 0.35).turn(PI / 2).roll(0.05); wing(k, 1, 0, { ...Q.linen, c: 0xa99b7c }, 0x4f8288); k.pop(); k.paint(P.rope); for (const x of [-282.4, -279.9]) { const t = x < -281 ? -284 : -280; rod(k, [x, y + 0.2, z + 0.5], [t, 8.2, z + 0.12], 0.012, 4); rod(k, [x, y + 0.2, z - 0.75], [t, 8.2, z - 0.3], 0.012, 4); pipe(k, [[x, y + 0.2, z + 0.5], [x, y - 0.16, z + 0.3], [x, y - 0.16, z - 0.5], [x, y + 0.2, z - 0.75]], 0.012, 4); }
  // Airscrews that came back without their aeroplanes. One of them did not come back all at once.
  for (const [x, yy, r, a, broke] of [[-281.2, 4.72, 1.15, 0.03, false], [-277.45, 4.55, 1.2, -0.05, true], [-281.0, 5.22, 0.95, 0.0, false]] as const) k.at(x, yy, H.z1 - 0.24, PI, k => { k.roll(a); const c: Paint = { ...P.timber, c: broke ? 0x8a6a48 : 0x6b472e, vary: 0.05 }; for (const e of [0, 1]) { const l = broke && e ? r * 0.62 : r; k.push().roll(e * PI); const S = [[0.04, 0.055, 0.05, 0.02], [0.22, 0.075, 0.045, 0.012], [0.55, 0.095, 0.032, 0.006], [0.85, 0.075, 0.02, 0.004], [1, broke && e ? 0.07 : 0.03, 0.012, 0.002]].map(([t, w, f, b]): V3[] => { const X = t * l; return [[X, -w, 0.03 + f * 0.6], [X, w * 0.7, 0.03 + f * 0.2], [X, w, 0.012], [X, -w * 0.9, 0.012 - b]]; }); k.paint(c).skin(S, { flat: true, caps: true }); if (!(broke && e)) k.paint({ ...P.brass, c: 0x9c7d48 }).box(0.09, 0.075, 0.012, l - 0.07, -0.04, 0.026); else { k.paint({ ...Q.spruce, c: 0xd8b880 }); for (let i = 0; i < 5; i++) k.tri([l - 0.01, -0.06 + i * 0.026, 0.03], [l - 0.01, -0.03 + i * 0.026, 0.03], [l + 0.05 + hash(i) * 0.12, -0.05 + i * 0.026, 0.03]); } k.pop(); } k.push().pitch(PI / 2).paint(P.steel).cyl(0.085, 0.09, 0, 0, 0, 10).pop(); k.push().move(0, -0.27, 0.01); k.paint(P.brass).box(0.2, 0.05, 0.006); k.pop(); });
  k.anchor('floor.broken', -277.45, 4.55, H.z1 - 0.3);
  // They come back every April. The shelf was Hollis.
  k.at(-288.14, 7.62, -7.2, -PI / 2, k => { k.paint(P.pale).box(0.34, 0.02, 0.2, 0, 0, 0.1); k.paint({ c: 0x6d5a45, m: M.ground, vary: 0.12 }).lathe([[0.02, 0], [0.07, 0.03], [0.095, 0.08], [0.09, 0.11], [0.07, 0.08]], 9, 0, 0.3, 0.09, { caps: false, arc: PI * 2 }); k.anchor('floor.nest', 0, 0.4, 0.1); });
}
void DOOR; void plate; void tint; void mix;
