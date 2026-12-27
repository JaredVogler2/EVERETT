// What grows on the landing and what has been left standing on it: one good oak,
// two palms, boats nobody will burn, tomatoes nobody has to buy.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { playground, remembered } from '../added.ts';
import { TIN, keptAt } from '../kept.ts';
import { GREEN, tuft } from '../grow.ts';
import { P } from '../palette.ts';
import { blade, bucket, bulb, crate, finish, HALF, rim, TAU, tint, weed } from './bits.ts';
import { crab } from './fish.ts';
import { bareAt, lay, lawnY, top } from './ground.ts';
import { LAWN, SANDY, grassC, heap, patchy, shade } from '../../land/spread.ts';
import { SITE as S } from './plan.ts';
import { oak, palm, palmetto, potted, reeds } from './trees.ts';

const Y = S.y, UP = S.up;

/** Slatted seat on iron legs. `mend` is the slat that is newer than the rest. */
function bench(k: Kit, w: number, paint: Paint, mend: number) {
  for (let i = 0; i < 4; i++) k.paint(i === mend ? P.pale : paint).box(w + (i === mend ? 0.05 : 0), 0.035, 0.1, 0, 0.43 - Math.abs(i - 1.6) * 0.006, 0.17 - i * 0.118);
  for (let i = 0; i < 3; i++) k.push().move(0, 0.58 + i * 0.13, -0.245 - i * 0.028).pitch(-0.2).paint(i + 4 === mend ? P.pale : paint).box(w, 0.1, 0.03).pop();
  k.paint(P.iron); for (const x of [-w / 2 + 0.22, w / 2 - 0.22]) k.beam([x, 0, 0.24], [x, 0.43, 0.18], 0.04).beam([x, 0, -0.32], [x, 0.44, -0.2], 0.04).beam([x, 0.42, -0.2], [x, 0.94, -0.31], 0.035).beam([x, 0.425, 0.22], [x, 0.425, -0.22], 0.03, 0.02);
}

function green(k: Kit, play: boolean) {
  // Long where the mower has to go round something, and nowhere else.
  const inked = (x: number, z: number) => play && (((x - 239.9) / 2.9) ** 2 + ((z - 21.2) / 2.0) ** 2 < 1 || ((x - 235.2) / 1.9) ** 2 + ((z - 21.5) / 1.7) ** 2 < 1), lawn = { ...GREEN.weed, c: 0x74803f };
  for (let i = 0, n = 0; i < 2400 && n < 230; i++) { const x = 217.4 + k.rand() * 27, z = 14.8 + k.rand() * 10, near = S.palms.some(p => Math.hypot(p.x - x, p.z - z) < 0.5); if ((x > 227 && z < 15.7) || inked(x, z)) continue; const b = bareAt(x, z), hem = b > 0.3 && b < 0.93; if (!near && k.rand() > (hem ? 0.5 : b < 0.3 ? 0.045 : 0.02)) continue; const h = (hem || near ? 0.07 : 0.05) + k.rand() * k.rand() * 0.16; tuft(k, x, lawnY(x, z, b) - 0.01, z, h, 2, k.rand() < 0.14 ? { ...lawn, c: 0x948a58 } : patchy(x, z, 2) > 0.5 ? lawn : { ...lawn, c: 0x68753f }, h * 1.5); n++; }
  if (play) { const on = (x: number, z: number) => lawnY(x, z, 1), low = { y: on, rim: bareAt, c: (x: number, z: number, t: number) => grassC(x, z, 1 + (bareAt(x, z) - 1) * t) }; heap(k, LAWN, 239.9, 21.2, 4.4, 2.9, { ...low, mid: 1, seed: 2 }); heap(k, { c: 0xa99a78, m: M.ground, v: 3 }, 239.9, 21.2, 3.5, 2.2, { y: on, lift: 0.022, mid: 0.12, seed: 3 }); heap(k, LAWN, 235.2, 21.5, 1.7, 1.4, { ...low, mid: 0.95, seed: 5 }); }
  for (const p of S.palms) k.solid(0.5, 0.5, p.x, p.z, Y, 2.2, true);
  palm(k, S.palms[0].x, Y - 0.05, S.palms[0].z, 7.6, [-2.3, 0.7], 18); palm(k, S.palms[1].x, Y - 0.05, S.palms[1].z, 5.2, [-1.0, 0.9], 15);
  palmetto(k, 220.6, Y, 20.4, 1, 6); palmetto(k, 217.8, Y, 20.6, 0.8, 5);
  // The bench that faces the river. Its sunny end is worn pale.
  k.at(217.75, Y, 16.4, -HALF, k => { bench(k, 1.9, tint(P.river, 0x2f5552), 2); k.solid(1.9, 0.5, 0, -0.06, 0, 0.9); });
  // Out of the wind, with the whole river in front of it. Best seat on this side, and free.
  k.at(229.34, UP, 4.42, -HALF, k => { bench(k, 1.62, tint(P.sage, 0x6f8274, { vary: 0.07 }), 1); k.solid(1.62, 0.46, 0, -0.06, 0, 0.9); k.paint(tint(P.paper, 0xcfc6ae)).push().move(-0.12, 0.446, 0.02).turn(0.3).box(0.3, 0.012, 0.21).box(0.28, 0.008, 0.2, 0.01, 0.012, 0.004).pop(); k.paint(P.stone).ball(0.05, 0.03, 0.038, -0.08, 0.485, 0.0, 7, 4); });
  // One off the last ferry, saloon pattern, facing the bus.
  k.at(237.6, UP, 14.95, Math.PI, k => { bench(k, 2.2, P.pale, -1); k.paint(P.oxblood).box(2.24, 0.03, 0.05, 0, 0.955, -0.33); k.solid(2.2, 0.5, 0, -0.06, 0, 0.9); });
  // Net floats, sawn in half. Tomatoes on strings, nobody's in particular.
  k.at(232.2, Y, 18.4, 0.12, k => { k.paint({ c: 0x9c6a4c, m: M.metal, vary: 0.04 }); const ring = (a: number): V3[] => Array.from({ length: 8 }, (_, i) => { const t = Math.PI + i / 7 * Math.PI; return [a, 0.42 + Math.sin(t) * 0.4, -Math.cos(t) * 0.42]; }); k.skin([ring(-1.1), ring(1.1)], { closed: false }); k.skin([ring(1.06), ring(-1.06)].map(r => r.map(([a, b, c]): V3 => [a, b + 0.03, c * 0.94])), { closed: false }); for (const s of [-1, 1]) { const r = ring(s * 1.1); k.skin([[...r].map((): V3 => [s * 1.1, 0.42, 0]), r].slice(0, 2), { closed: false }); for (let i = 0; i + 1 < r.length; i++) s > 0 ? k.tri([1.1, 0.42, 0], r[i + 1], r[i]) : k.tri([-1.1, 0.42, 0], r[i], r[i + 1]); } k.paint(tint(P.pale, 0x8f7552)); for (const s of [-1, 1]) k.beam([-1.12, 0.42, s * 0.41], [1.12, 0.42, s * 0.41], 0.05, 0.035); k.paint(P.cream).quad([-0.25, 0.2, 0.36], [0.25, 0.2, 0.36], [0.25, 0.42, 0.43], [-0.25, 0.42, 0.43]); k.paint({ ...P.dirt, c: 0x54432f, v: 0 }); lay(k, -1.05, -0.37, 1.05, 0.37, 0.38); for (const x of [-0.8, -0.25, 0.35, 0.82]) potted(k, x, 0.38, (k.rand() - 0.5) * 0.2, 'tomato', 0.9 + k.rand() * 0.3); k.paint(P.timber).box(0.16, 0.16, 0.9, -0.7, 0, 0).box(0.16, 0.16, 0.9, 0.7, 0, 0); k.solid(2.3, 0.95, 0, 0, 0, 1.2); });
}

function oakBench(k: Kit) {
  const { x, z } = S.oak;
  k.at(x, Y, z, 0, k => {
    // Earth where paving gave up, edged with whatever boards were long enough.
    k.paint({ ...P.dirt, c: 0x6b5a48 }); const e = Array.from({ length: 10 }, (_, i): V3 => { const a = -i / 10 * TAU, r = 2.5 + (k.rand() - 0.5) * 0.3; return [Math.cos(a) * r, 0.0, Math.sin(a) * r]; }); for (let i = 0; i < 10; i++) k.tri([0, 0.14, 0], e[i], e[(i + 1) % 10]);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8 + 0.2, b = a + TAU / 8, r = 1.42, R = 1.86, p = (t: number, q: number, h: number): V3 => [Math.cos(t) * q, h, -Math.sin(t) * q], g = 0.02;
      if (i === 6) { k.push().move(Math.cos(a + 0.39) * 1.56, 0.02, -Math.sin(a + 0.39) * 1.56).turn(a + 0.39 + HALF); crate(k, 0.62, 0.4, 0.42, P.pale); k.pop(); continue; }
      k.paint(i === 3 ? P.pale : P.pier); for (let j = 0; j < 3; j++) { const u = r + j * 0.155, v = u + 0.14; k.quad(p(a + g, u, 0.45), p(a + g, v, 0.45), p(b - g, v, 0.45), p(b - g, u, 0.45)); if (j === 2) k.quad(p(a + g, v, 0.4), p(b - g, v, 0.4), p(b - g, v, 0.45), p(a + g, v, 0.45), true); }
      k.paint(P.timber).beam(p(a, r + 0.04, 0.0), p(a, r + 0.04, 0.42), 0.07).beam(p(a, R - 0.07, 0.0), p(a, R - 0.07, 0.42), 0.07).beam(p(a, r - 0.02, 0.39), p(a, R, 0.39), 0.06, 0.05);
    }
    k.solid(3.7, 3.7, 0, 0, 0, 2.4, true);
  });
  oak(k, x, Y, z, p => p[2] > -4.9 || p[0] > 1.6);
}

/** North of the quay the shore does as it likes. Boats are hauled out on it. */
function hard(k: Kit) {
  for (let i = 0; i < 72; i++) { const z = -59.5 + k.rand() * 25, x = 208 + k.rand() * 9.5, h = top(x, z); if (h > -0.5 && h < 1.75 && Math.abs(z + 40) > 2.6) reeds(k, x, h - 0.05, z, 0.55 + k.rand() * 0.75, 4); }
  // Slip: planks on sleepers, and the skids that go with it.
  for (let i = 0; i < 9; i++) { const x = 221.5 - i * 1.45; k.paint(P.pile).box(0.2, 0.16, 3.6, x, top(x, -40) - 0.02, -40); } k.paint(P.timber); for (const z of [-41, -39.2]) k.beam([222.5, 2.2, z], [208.6, top(208.6, z) + 0.2, z], 0.16, 0.14);
  skiff(k, 218.2, 1.72, -40.1, 0.0, 4.2, tint(P.sage, 0x7f8f78), false, 0.16); skiff(k, 226.2, Y + 0.62, -36.2, 0.5, 3.7, tint(P.sky, 0x8aa0a6), true, 0);
  k.paint(P.timber); for (const s of [-1.1, 1.0]) k.at(226.2, Y, -36.2, 0.5, k => k.beam([s, 0, -0.7], [s, 0.62, -0.5], 0.07).beam([s, 0, 0.7], [s, 0.62, 0.5], 0.07).beam([s, 0.6, -0.75], [s, 0.6, 0.75], 0.09));
  hullShed(k); netRack(k);
  k.solid(3.4, 0.9, 217.6, -31.2, Y, 1.1);
  for (const [x, c] of [[216.4, 0xb9862e], [217.9, 0x37598c], [218.4, 0xd8cfb6]] as const) k.paint({ c, m: M.cloth, wind: 0.3 }).sheet([x, Y + 0.35, -30.96], [x + 0.13, Y + 0.33, -30.96], [x + 0.15, Y + 0.12, -30.93], [x + 0.03, Y + 0.14, -30.93]);
}

/** Crab pots by the dozen, and one that has just come up. */
function pots(k: Kit) {
  const W = 0.6, D = 0.44, h = 0.35, pot = (iron: Paint) => { k.paint(iron); rim(k, W, D, 0, 0.02, false); rim(k, W, D, h, 0.02); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.02, h - 0.02, 0.02, a * W / 2, 0.02, b * D / 2, { top: true, bottom: true }); };
  for (const [x, up, z, r, c] of [[216.6, 0, -31.2, 0.1, 0x6b5a4a], [217.4, 0, -31.3, -0.1, 0x57524a], [218.2, 0, -31.1, 0.3, 0x6e5c46], [217.0, 0.37, -31.2, 0.2, 0x5a6156], [217.8, 0.37, -31.2, 0, 0x66584c], [217.3, 0.74, -31.25, 0.6, 0x5c584f]] as const) k.at(x, Y + up, z, r, k => { pot(tint(P.rust, c)); k.paint(tint(P.rope, 0x5c5a49)); for (const z of [-D / 2, D / 2]) for (let i = -2; i <= 2; i++) k.sheet([i * 0.12 - 0.005, 0, z], [i * 0.12 + 0.005, 0, z], [i * 0.12 + 0.035, h, z], [i * 0.12 + 0.025, h, z]); });
  k.at(214.47, Y, -15.33, HALF + 0.08, k => {
    pot(tint(P.rust, 0x6b5a4a)); const twine = tint(P.rope, 0x4d5a4a, { vary: 0.12 }), a = W / 2, b = D / 2, t = 0.0032;
    // Netting: a slant one way and a slant the other, stopped where the frame stops it.
    const lattice = (u: number, v: number, step: number, put: (p: V2, q: V2, side: V2) => void) => { for (const s of [-1, 1]) for (let c = -u - v + step / 2; c < u + v; c += step) { const x0 = Math.max(-u, c - v), x1 = Math.min(u, c + v); if (x1 - x0 > 0.02) put([x0, s * (c - x0)], [x1, s * (c - x1)], [t * s, t]); } };
    k.paint(twine); lattice(a, b, 0.082, (p, q, s) => k.quad([p[0] - s[0], h + 0.021, p[1] - s[1]], [p[0] + s[0], h + 0.021, p[1] + s[1]], [q[0] + s[0], h + 0.021, q[1] + s[1]], [q[0] - s[0], h + 0.021, q[1] - s[1]]));
    for (const z of [-b, b]) lattice(a, h / 2, 0.115, (p, q, s) => k.sheet([p[0] - s[0], h / 2 + p[1] - s[1], z], [p[0] + s[0], h / 2 + p[1] + s[1], z], [q[0] + s[0], h / 2 + q[1] + s[1], z], [q[0] - s[0], h / 2 + q[1] - s[1], z])); for (const x of [-a, a]) lattice(b, h / 2, 0.115, (p, q, s) => k.sheet([x, h / 2 + p[1] - s[1], p[0] - s[0]], [x, h / 2 + p[1] + s[1], p[0] + s[0]], [x, h / 2 + q[1] + s[1], q[0] + s[0]], [x, h / 2 + q[1] - s[1], q[0] - s[0]]));
    // Bait in the middle. Two who came for it, one who has seen the way out.
    k.paint(tint(P.steel, 0x7d8480)).lathe([[0.045, 0], [0.045, 0.14], [0.001, 0.142]], 7, 0.02, 0.01, -0.02, { caps: false }); k.push().move(-0.14, 0, 0.06).turn(0.7); crab(k, 0.17, 0x55685c, 0x5a7f94); k.pop().push().move(0.17, 0.11, -0.07).turn(-0.9).roll(-0.55); crab(k, 0.16, 0x4a6a6e, 0x8a5a3e); k.pop();
    k.paint(P.rubber).quad([-0.1, h + 0.024, b + 0.01], [-0.075, h + 0.024, b + 0.01], [-0.075, h + 0.024, -b * 0.4], [-0.1, h + 0.024, -b * 0.4]);
  });
  k.solid(0.46, 0.62, 214.47, -15.33, Y, 0.36).paint(P.rope).tube([[214.6, Y + 0.35, -15.5], [214.42, Y + 0.015, -15.72], [213.99, Y - 0.005, -15.8], [213.9, 1.7, -15.8], [213.86, -0.5, -15.84]], 0.0065, 3, false); k.anchor('landing.pots', 214.15, Y + 0.012, -15.76);
  // What else came up. It had a tenant.
  k.push().move(214.32, Y + 0.062, -16.16).turn(0.5).roll(HALF); const rubber: Paint = { c: 0x5d6b4c, m: M.paint, vary: 0.03 }; k.paint(rubber).lathe([[0.058, 0.03], [0.056, 0.14], [0.068, 0.33], [0.062, 0.33], [0.05, 0.16]], 9, 0, 0, -0.06, { caps: false }).ball(0.058, 0.055, 0.115, 0, 0.055, 0.055, 8, 5); k.paint(P.black).box(0.112, 0.022, 0.27, 0, -0.008, 0.015).box(0.112, 0.03, 0.075, 0, -0.03, -0.08); k.paint(tint(P.white, 0xbfb79a)).lathe([[0.0695, 0.3], [0.0705, 0.325]], 9, 0, 0, -0.06, { caps: false }); k.pop();
  k.push().move(213.98, Y, -16.0).turn(2.5); crab(k, 0.1, 0x6b5a48, 0x5a7f94); k.pop();
}

/** Clinker skiff about its own middle, bow to +x. */
function skiff(k: Kit, x: number, y: number, z: number, turn: number, L: number, paint: Paint, over: boolean, heel: number) {
  k.push().move(x, y, z).turn(turn); if (over) k.roll(Math.PI).move(0, -0.52, 0); else k.pitch(heel);
  const T = [-1, -0.7, -0.3, 0.1, 0.5, 0.8, 1], half = (t: number, h: number) => (0.62 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t), 2.4))) * (t < 0 ? 1 + t * 0.16 : 1) + 0.012) * (0.42 + 0.58 * h), lift = (t: number) => 0.16 * t * t * (t > 0 ? 1.4 : 0.5), row = (h: number, s: number, o = 0) => T.map((t): V3 => [t * L / 2 + (t > 0.9 ? h * 0.12 : 0), h * 0.46 + lift(t), s * (half(t, h) + o)]);
  for (const s of [-1, 1]) for (const [i, [a, b]] of [[0, 0.34], [0.34, 0.68], [0.68, 1]].entries()) { const p = row(a, s, 0.012), q = row(b, s); k.paint(i === 2 ? P.white : paint).skin(s > 0 ? [p, q] : [q, p], { closed: false }); const u = row(a, s, -0.02), v = row(b, s, -0.03); k.paint(P.pale).skin(s > 0 ? [v, u] : [u, v], { closed: false }); }
  const bot = row(0, 1), bob = row(0, -1); k.paint(paint).skin([bob, bot], { closed: false }); k.paint(P.timber).skin([bot, bob].map(r => r.map(([a, b, c]): V3 => [a, b + 0.03, c])), { closed: false });
  k.paint(P.timber).quad([-L / 2, 0.08, -half(-1, 0)], [-L / 2, 0.08, half(-1, 0)], [-L / 2, 0.54, half(-1, 1)], [-L / 2, 0.54, -half(-1, 1)]); k.paint(P.pale); for (const t of [-0.45, 0.2]) k.box(0.2, 0.03, half(t, 0.75) * 2, t * L / 2, 0.36, 0);
  k.pop();
}

/** A boat too far gone to float and too good to burn. Now she keeps the rain off paint. */
function hullShed(k: Kit) {
  k.at(233.4, Y, -44.6, -0.22, k => {
    const L = 6.6, T = [-1, -0.75, -0.4, 0, 0.4, 0.72, 0.92, 1], w = (t: number) => 1.55 * (t > 0 ? Math.sqrt(Math.max(0.0016, 1 - Math.pow(t, 2.6))) : 1 + t * 0.12), rows: [number, number][] = [[1, 0], [0.99, 0.55], [0.86, 1.1], [0.52, 1.5], [0.05, 1.68]];
    k.ground(Y, 1.2, 0.6).paint(tint(P.riverDark, 0x33443f, { vary: 0.03 }));
    for (const s of [-1, 1]) for (let i = 0; i + 1 < rows.length; i++) { const f = ([q, h]: [number, number]) => T.map((t): V3 => [t * L / 2 - (t > 0.8 ? (h / 1.68) * 0.5 * (t - 0.8) * 5 : 0), 0.75 + h - t * t * 0.13, s * w(t) * q]); const a = f(rows[i]), b = f(rows[i + 1]); k.paint(i === 0 ? tint(P.oxblood, 0x6b3a30) : i === 1 ? P.pale : tint(P.riverDark, 0x33443f)).skin(s > 0 ? [a, b] : [b, a], { closed: false }); }
    k.paint(P.timber).beam([-L / 2, 2.44, 0], [L / 2 - 0.4, 2.42, 0], 0.14, 0.16);
    // Dwarf wall and a door in the transom.
    for (const s of [-1, 1]) { k.paint(tint(P.brick, 0x6d5c50)).quad(...(s > 0 ? [[-L / 2, 0, 1.36], [L / 2 - 1.1, 0, 1.36], [L / 2 - 1.1, 0.78, 1.36], [-L / 2, 0.78, 1.36]] : [[L / 2 - 1.1, 0, -1.36], [-L / 2, 0, -1.36], [-L / 2, 0.78, -1.36], [L / 2 - 1.1, 0.78, -1.36]]) as [V3, V3, V3, V3]); }
    k.paint(P.pale).quad([-L / 2, 0, -1.34], [-L / 2, 0, -0.44], [-L / 2, 2.0, -0.44], [-L / 2, 1.2, -1.34]).quad([-L / 2, 0, 0.44], [-L / 2, 0, 1.34], [-L / 2, 1.2, 1.34], [-L / 2, 2.0, 0.44]).quad([-L / 2, 1.92, -0.6], [-L / 2, 1.92, 0.6], [-L / 2, 2.4, 0.12], [-L / 2, 2.4, -0.12]); k.paint(tint(P.mustard, 0xa2803f)).box(0.05, 1.9, 0.86, -L / 2 - 0.02, 0.02, 0); k.paint(P.iron).box(0.02, 0.05, 0.6, -L / 2 - 0.05, 0.5, 0.06).box(0.02, 0.05, 0.6, -L / 2 - 0.05, 1.5, 0.06);
    k.noGround(); k.solid(L, 2.9, 0, 0, 0, 2.4);
  });
}

function netRack(k: Kit) {
  k.at(226, Y, -52.4, 0.15, k => {
    k.paint(P.pile); for (const x of [-3.4, -1.1, 1.3, 3.5]) k.beam([x, -0.1, 0], [x + 0.08 * (x % 2), 2.1, 0.04], 0.12); k.paint(P.timber).beam([-3.7, 2.0, 0], [0.4, 2.06, 0], 0.08).beam([0.1, 2.02, 0.06], [3.8, 1.94, 0.02], 0.08);
    const net = (x0: number, x1: number, c: number) => { k.paint({ ...P.rope, c, wind: 0.22 }); for (let i = 0; i <= 13; i++) { const x = x0 + (x1 - x0) * i / 13; k.sheet([x - 0.006, 2.02, 0.05], [x + 0.006, 2.02, 0.05], [x + 0.06 + 0.1 * Math.sin(i), 0.35 + 0.18 * Math.sin(i * 0.9), 0.34], [x + 0.048 + 0.1 * Math.sin(i), 0.35 + 0.18 * Math.sin(i * 0.9), 0.34]); } for (let j = 0; j < 5; j++) { const y = 1.75 - j * 0.32; k.sag([x0, y, 0.09 + j * 0.05], [x1, y - 0.04, 0.09 + j * 0.05], 0.09, 0.005, 6, 3); } }; net(-3.1, -0.4, 0x5b6a5e); net(0.6, 3.2, 0x6d5f4c);
    k.paint({ c: 0xb7a27a, m: M.wood }); for (let i = 0; i < 6; i++) k.ball(0.05, 0.035, 0.035, -2.9 + i * 0.5, 0.42 + 0.17 * Math.sin(i * 1.8), 0.36, 6, 4); k.solid(7.4, 0.5, 0, 0.1, 0, 2.2);
  });
}

/** South of the hall: the bus's bed, the hall's washing, somebody's beans. */
function southLot(k: Kit) {
  busShed(k);
  // Tablecloths from Saturday.
  k.paint(P.timber).beam([223.6, Y, 42.9], [223.5, Y + 2.0, 42.9], 0.09).beam([229.6, Y, 43.4], [229.7, Y + 2.0, 43.4], 0.09); k.paint(P.rope).sag([223.5, Y + 1.95, 42.9], [229.7, Y + 1.95, 43.4], 0.16, 0.007, 8, 3);
  for (const [t, c, l] of [[0.16, 0xd8cfb6, 1.2], [0.42, 0xb9a5a0, 1.05], [0.7, 0xd9d6ca, 1.25]] as const) { const x = 223.5 + 6.2 * t, z = 42.9 + 0.5 * t, y = Y + 1.95 - 0.64 * t * (1 - t); k.paint({ c, m: M.cloth, wind: 0.5, vary: 0.03 }); for (let i = 0; i < 3; i++) k.sheet([x + i * 0.4, y - l, z + 0.05 * Math.sin(i * 2)], [x + (i + 1) * 0.4, y - l + 0.02, z + 0.05 * Math.sin(i * 2 + 2)], [x + (i + 1) * 0.4, y, z + 0.03], [x + i * 0.4, y, z + 0.03]); }
  // Beans up a wigwam of broken oars.
  for (const [x, z] of [[225.4, 47.6], [227.2, 48.3], [226, 50.2]]) { k.paint({ ...P.dirt, c: 0x65543e, v: 0 }).lathe([[0.7, 0], [0.5, 0.09], [0.001, 0.12]], 9, x, Y, z, { caps: false }); for (let i = 0; i < 4; i++) { const a = i * HALF + 0.3; k.paint(P.pale).beam([x + Math.cos(a) * 0.45, Y, z + Math.sin(a) * 0.45], [x - Math.cos(a) * 0.05, Y + 1.8, z - Math.sin(a) * 0.05], 0.03); for (let j = 0; j < 7; j++) { const t = 0.12 + j * 0.125 + k.rand() * 0.05, q = 0.47 * (1 - t) + 0.02, b = a + (k.rand() - 0.5) * 2.4, s = (0.1 + k.rand() * 0.06) * (1.15 - t * 0.5), A: V3 = [x + Math.cos(a) * q, Y + 1.8 * t, z + Math.sin(a) * q], at = (o: number, y: number, e: number): V3 => [A[0] + Math.cos(b) * o * s - Math.sin(b) * e * s, A[1] + y * s, A[2] + Math.sin(b) * o * s + Math.cos(b) * e * s]; k.paint(j % 3 ? P.leaf : tint(P.leaf, 0x55704a)); const L = at(0.6, -0.35, 0.62), R = at(0.6, -0.35, -0.62), C = at(1.05, -1.15, 0), D = at(0.35, 0.12, 0); k.tri(D, L, C).tri(D, C, R); } } }
  for (const [x, z] of [[225.4, 47.6], [227.2, 48.3], [226, 50.2]]) k.solid(0.9, 0.9, x, z, Y, 1.7, true);
  // It has never once frightened a bird.
  k.at(224.0, Y, 49.5, -2.5, k => {
    const COAT: Paint = { c: 0xa98b45, m: M.cloth, vary: 0.04 }, arm = 1.34; k.ground(0, 0.5, 0.6).paint(P.pale).beam([0, 0, 0], [0, 1.5, 0], 0.05).beam([-0.74, arm + 0.03, 0], [0.76, arm - 0.02, 0], 0.045).noGround(); const r = (y: number, w: number, d: number): V3[] => Array.from({ length: 7 }, (_, i) => { const a = -i / 7 * TAU; return [Math.cos(a) * w, y + (i % 2) * 0.02, Math.sin(a) * d]; });
    k.paint(COAT).skin([r(0.5, 0.33, 0.22), r(0.95, 0.25, 0.16), r(1.36, 0.27, 0.13), r(1.45, 0.08, 0.07)]); for (const s of [-1, 1]) { const q = (x: number, h: number, d: number): V3[] => [[s * x, arm + 0.05, d], [s * x, arm + 0.05, -d], [s * x, arm - h, -d], [s * x, arm - h, d]]; const [a, b] = [q(0.2, 0.2, 0.09), q(0.62, 0.15, 0.07)]; k.skin(s > 0 ? [b, a] : [a, b]); }
    k.paint(tint(COAT, 0x6f5a2e)).quad([-0.008, 0.52, 0.219], [0.008, 0.52, 0.219], [0.008, 0.95, 0.162], [-0.008, 0.95, 0.162]).quad([-0.008, 0.95, 0.162], [0.008, 0.95, 0.162], [0.008, 1.37, 0.132], [-0.008, 1.37, 0.132]); for (const [y, z] of [[0.78, 0.187], [1.0, 0.162], [1.24, 0.145]]) k.box(0.026, 0.026, 0.01, 0.022, y, z, { bottom: true });
    k.paint({ c: 0xb8a98a, m: M.paint, vary: 0.03 }).ball(0.12, 0.125, 0.12, 0, 1.58, 0, 8, 5).paint(P.black); for (const x of [-0.045, 0.045]) k.box(0.02, 0.03, 0.01, x, 1.585, 0.105, { bottom: true }); k.beam([-0.05, 1.525, 0.1], [0.06, 1.535, 0.1], 0.01); k.paint(tint(COAT, 0x9b7d3c)).lathe([[0.125, 0.0], [0.24, -0.03], [0.235, -0.015], [0.13, 0.03], [0.1, 0.13], [0.001, 0.15]], 9, 0, 1.62, -0.01, { caps: false });
    k.paint(tint(P.reed, 0x8a7248)).lathe([[0.03, 0], [0.11, 0.02], [0.125, 0.075], [0.085, 0.07], [0.01, 0.035]], 9, 0.68, arm, 0, { caps: false }).paint({ c: 0xc9d2c4, m: M.paint }); for (const [x, z] of [[0.66, 0.02], [0.7, -0.015], [0.695, 0.04]]) k.ball(0.017, 0.022, 0.017, x, arm + 0.055, z, 5, 4); k.solid(0.6, 0.4, 0, 0, 0, 1.7);
  });
  for (const [x, z, s] of [[218.4, 47.5, 1.2], [219.6, 49, 1.0], [218.2, 55, 1.3], [221.8, 57.6, 1.1], [228.4, 57.8, 1.2]]) palmetto(k, x, Y, z, s, 6);
  for (let i = 0; i < 34; i++) weed(k, 218 + k.rand() * 26, Y, 41 + k.rand() * 18, 0.15 + k.rand() * 0.3, 3, k.rand() > 0.5 ? P.reed : tint(P.leaf, 0x6a7844));
}

function busShed(k: Kit) {
  // Open to the street. Built for a smaller bus.
  k.at(238.6, Y, 51.6, 0, k => {
    const W = 9.6, D = 5.0, lo = 3.0, hi = 3.7; k.ground(Y, 1.4, 0.62);
    k.paint(P.pile); for (const [x, z] of [[-W / 2, -D / 2], [0, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [0, D / 2], [W / 2, D / 2]]) k.box(0.17, z < 0 ? hi : lo, 0.17, x, 0, z, { bottom: true, top: true });
    k.openSky(0.9); for (const [a, b, h] of [[-W / 2, 0, hi], [0, W / 2, hi]]) { k.paint(P.iron9).skin([[[b, 0.1, -D / 2 - 0.09], [b, h, -D / 2 - 0.09]], [[a, 0.1, -D / 2 - 0.09], [a, h, -D / 2 - 0.09]]].map(r => r.reverse() as V3[]), { closed: false }); }
    k.openSky(0.35).paint(tint(P.iron9, 0x5d6664)); k.skin([[[-W / 2, 0.1, -D / 2 - 0.07], [-W / 2, hi, -D / 2 - 0.07]], [[W / 2, 0.1, -D / 2 - 0.07], [W / 2, hi, -D / 2 - 0.07]]].map(r => r.reverse() as V3[]), { closed: false }); k.skin([[[-W / 2 - 0.07, 0.1, D / 2], [-W / 2 - 0.07, lo, D / 2]], [[-W / 2 - 0.07, 0.1, -D / 2], [-W / 2 - 0.07, hi, -D / 2]]].map(r => r.reverse() as V3[]), { closed: false }); k.openSky(0.9).paint(tint(P.ironRed, 0x5f544c)).skin([[[-W / 2 - 0.09, 0.1, -D / 2], [-W / 2 - 0.09, hi, -D / 2]], [[-W / 2 - 0.09, 0.1, D / 2], [-W / 2 - 0.09, lo, D / 2]]].map(r => r.reverse() as V3[]), { closed: false });
    k.noGround().openSky(1).paint(P.iron9); for (let i = 0; i < 10; i++) { const a = -W / 2 - 0.3 + i * 1.02, b = a + 1.03, h = i % 2 ? 0.014 : 0; k.paint(i === 6 ? tint(P.ironRed, 0x74493c) : P.iron9).skin([[[b, lo + h - 0.03, D / 2 + 0.4], [b, hi + h + 0.12, -D / 2 - 0.4]], [[a, lo + h - 0.03, D / 2 + 0.4], [a, hi + h + 0.12, -D / 2 - 0.4]]], { closed: false }); } k.openSky(0.3).paint(P.timber).quad([W / 2 + 0.3, lo - 0.07, D / 2 + 0.4], [-W / 2 - 0.3, lo - 0.07, D / 2 + 0.4], [-W / 2 - 0.3, hi + 0.08, -D / 2 - 0.4], [W / 2 + 0.3, hi + 0.08, -D / 2 - 0.4]); for (const x of [-W / 2, 0, W / 2]) k.beam([x, lo - 0.12, D / 2 + 0.3], [x, hi + 0.02, -D / 2 - 0.3], 0.09, 0.14); k.openSky(1).paint(P.pale).box(W + 0.62, 0.12, 0.03, 0, lo - 0.11, D / 2 + 0.41);
    // What the bus lets go of overnight.
    for (const [x, z, a, b] of [[0.6, 0.2, 1.3, 0.7], [-1.8, -0.4, 0.8, 0.6]] as const) heap(k, SANDY, x, z, a, b, { y: () => 0.012, c: (u, v) => shade(0x3d352c, SANDY.c, Math.hypot((u - x) / a, (v - z) / b) * 1.15), damp: 0.55, seed: 3 });
    k.openSky(0.4).paint(P.timber).box(2.2, 0.06, 0.55, -3.2, 0.84, -D / 2 + 0.32).box(0.08, 0.84, 0.5, -4.2, 0, -D / 2 + 0.32).box(0.08, 0.84, 0.5, -2.2, 0, -D / 2 + 0.32); k.paint(P.rubber).push().move(-4.5, 0.42, 1.4).turn(HALF).pitch(-0.16).torus(0.34, 0.11, 0, 0, 0, 13, 6).pop(); bucket(k, -2.6, 0.9, -2.2, P.steel, 0.12, 0.2); k.paint(P.oxbloodIron).cyl(0.29, 0.86, 3.9, 0, -1.9, 11);
    pendantShed(k); for (const [w, d, x, z] of [[W, 0.2, 0, -D / 2 - 0.08], [0.2, D, -W / 2 - 0.08, 0], [2.4, 0.6, -3.2, -D / 2 + 0.3], [0.2, 0.2, 0, D / 2], [0.2, 0.2, W / 2, D / 2], [0.7, 0.7, 3.9, -1.9]]) k.solid(w, d, x, z, 0, 2.6); k.zone('bus shed', W, 3, D, 0, 0, 0, 0.5, 'iron').openSky(1);
  });
}



const pendantShed = (k: Kit) => { k.paint(P.black).beam([1, 2.75, 0], [1, 3.25, 0], 0.012); bulb(k, 1, 2.68, 0, 0.055); k.light(1, 2.6, 0, { r: 7, p: 0.6, name: 'shed.lamp' }); };

/** The back of the bench by the clock. There is a plate on it in the end, and it says what she would have said. */
function backrest(k: Kit, plate: boolean) {
  k.push().move(229.34, UP, 4.42).turn(-HALF).move(-0.03, 0.762, -0.2585).pitch(-0.2); k.anchor('square.plate', 0, 0, 0.01);
  if (plate) { k.paint(tint(P.brass, 0xa8894e, { vary: 0.02 })).box(0.3, 0.086, 0.004, 0, -0.043, 0); k.paint({ c: 0x3a2f1e, m: M.paint, vary: 0 }).letters('I’M NOT SAYING', 0.0205, 0, 0.0085, 0.0046, { weight: 0.0029, track: 0.12 }).letters('ANYTHING', 0.0205, 0, -0.026, 0.0046, { weight: 0.0029, track: 0.12 }); for (const x of [-0.138, 0.138]) k.ball(0.004, 0.004, 0.0016, x, 0, 0.004, 5, 2); }
  k.pop();
}

/** `plate`: a small brass one, on the bench by the clock, once Nell is not there to sit on it. */
export function landingGreen(opt: { plate?: boolean; walls?: string } = {}): Mesh {
  const k = new Kit(1910), square = keptAt(opt, 'square'), play = keptAt(opt, 'playSquare');
  green(k, !!play?.a?.length && play.u !== 'never' && play.u !== 'gone'); oakBench(k); hard(k); southLot(k); pots(k); backrest(k, opt.plate === true);
  // Between the hall and the square there has always been room for something. Along the quay there is room for three people to be remembered.
  if (play?.a?.length && play.u !== 'never' && play.u !== 'gone') playground(k, 238.6, Y, 20.6, 0, play, tint(P.cream, play.c === undefined ? 0xd8caa4 : TIN[play.c]));
  (square?.a ?? []).filter(a => a[0] === 'bench').slice(-3).forEach((a, i) => remembered(k, 218.7, Y, 7.4 + i * 3.1, -HALF, a[2] ?? '', a[1]));
  return finish(k, [Y, UP]);
}
