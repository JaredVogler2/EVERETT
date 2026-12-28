// The way in. A gate for lorries, a small one for people, a fence built out of
// whatever was lying about, and the night watchman, who is winning.
import { Kit, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, bicycle, chair, clock, crate, drum, hash, jar, lantern, mark2, mix, mug, pipe, plate, rod, sheeted, stool, tin, tint, weed } from './bits.ts';
import { SIGNS, Y, num, word, type Sign, chained, fenceRoot, shutUp } from './plan.ts';
import { settle } from './light.ts';
import { GRAB, grab, padlock } from './lock.ts';
import { swallowed } from './gone.ts';

const GX = LAND.gate, HALF = 3.4;

export function yardGate(o?: Options): Mesh {
  const k = new Kit(255), sign = word<Sign>(o, 'sign', 'works', SIGNS), shut = shutUp(o), years = num(o, 'since', 0, 0, 60), open = chained(o) ? 0 : num(o, 'open', shut ? .45 : 1, 0, 1), manned = num(o, 'lit', shut || sign === 'none' ? 0 : 1, 0, 1) > 0;
  k.ground(Y, 0.7, 0.58);
  portal(k, sign); leaves(k, open, chained(o)); fence(k, shut, years); hut(k, manned); if (shut) swallowed(k, years);
  k.mark('yard.outside', GX + 1.9, Y, 0.3, -Math.PI / 2).mark('yard.inside', GX - 2.2, Y, -0.3, Math.PI / 2);
  return settle(k.build(), { floor: Y, panes: [], base: 1, fills: manned ? [{ at: [-258.3, Y + 2.0, 5.2], p: 1.5, r: 9 }] : [], glow: 0.9 });
}

function portal(k: Kit, sign: Sign) {
  const tall = 4.3;
  for (const s of [-1, 1]) {
    const z = s * (HALF + 0.16); k.paint(P.timber).box(0.3, tall, 0.3, GX, Y, z); k.beam([GX + 1.2, Y, z], [GX + 0.1, Y + 2.7, z], 0.16, 0.16); k.paint(P.concrete).box(0.5, 0.28, 0.5, GX, Y, z).box(0.4, 0.2, 0.36, GX + 1.2, Y, z); k.paint(P.white).box(0.34, 0.62, 0.34, GX, Y + 0.28, z, { top: true, bottom: true }); k.beam([GX, Y + 2.62, z], [GX, Y + 3.32, z - s * 0.7], 0.14, 0.14); k.solid(0.5, 0.5, GX, z, Y, 5).solid(1.0, 0.2, GX + 0.8, z, Y, 1.6);
  }
  k.paint(P.timber).box(0.28, 0.26, HALF * 2 + 1.5, GX, Y + 3.3, 0);
  // The board. Boards, really, and they have not shrunk by the same amount.
  const base: Paint = sign === 'cooperative' ? P.teal : sign === 'astley' ? { ...P.white, c: 0xc4c8c0 } : sign === 'outside' ? { ...P.white, c: 0xd8dbd6 } : sign === 'closed' || sign === 'none' ? { ...P.river, c: 0x3a4a46 } : P.river, n = 4, h = 0.8, y0 = Y + 3.6, F = GX + 0.2;
  for (let i = 0; i < n; i++) { k.paint({ ...base, vary: 0.12 }).box(0.05, h / n - 0.008, HALF * 2 + 1.1 + (hash(i, 3) - 0.5) * 0.1, F, y0 + h / n * i, 0); }
  k.paint(P.timber); for (const z of [-2.4, 0, 2.4]) k.box(0.1, h + 0.1, 0.12, F - 0.08, y0 - 0.05, z); k.paint(P.white).box(0.18, 0.05, HALF * 2 + 1.3, F - 0.03, y0 + h, 0);
  k.push().move(F + 0.028, y0, 0).turn(Math.PI / 2);
  const cream = P.cream.c;
  // PROPS. is short for proprietors. Forty years of visitors have had to be told.
  const old = (c: Paint, w = 1) => { k.paint(c).letters('AIR WORKS', 0.4, -1.5, 0.21, 0, { weight: 0.07 * w }).letters('MARROW & VANE', 0.19, 1.95, 0.44, 0, { weight: 0.034 * w }).letters('PROPS.', 0.19, 1.95, 0.14, 0, { weight: 0.034 * w, track: 0.5 }); mark2(k, [0.42, 0.14], [0.42, 0.66], 0.03 * w); };
  if (sign === 'works') old({ c: cream, m: 0, vary: 0.02 });
  if (sign === 'cooperative') { old({ c: mix(cream, P.teal.c, 0.74), m: 0, vary: 0 }); k.paint({ c: 0xf4e6c4, m: 0, vary: 0.03 }).letters('BELLWETHER AIR', 0.27, -1.35, 0.44, 0.003, { weight: 0.056, hand: 0.05 }).letters('COOPERATIVE', 0.27, -0.85, 0.08, 0.003, { weight: 0.056, hand: 0.05 }); k.paint({ c: 0xe2b04a, m: 0, vary: 0.04 }); const n = 11; plate(k, Array.from({ length: 12 }, (_, i): [number, number] => [2.5 + Math.cos(i / 12 * 6.283) * 0.13, 0.39 + Math.sin(i / 12 * 6.283) * 0.13]), 0.004); for (let i = 0; i < n; i++) { const a = i / n * 6.283; mark2(k, [2.5 + Math.cos(a) * 0.18, 0.39 + Math.sin(a) * 0.18], [2.5 + Math.cos(a) * (0.27 + (i % 2) * 0.04), 0.39 + Math.sin(a) * (0.27 + (i % 2) * 0.04)], 0.035, 0.004); } }
  if (sign === 'closed') old({ c: mix(cream, 0x3a4a46, 0.6), m: 0, vary: 0.05 }, 0.9);
  if (sign === 'none') { old({ c: mix(0x3a4a46, cream, 0.13), m: 0, vary: 0 }, 1.15); k.paint(Q.rust); for (let i = 0; i < 16; i++) k.box(0.014, 0.014, 0.012, -3.3 + i * 0.44 + hash(i) * 0.1, 0.18 + hash(i, 2) * 0.4, 0.002); }
  if (sign === 'outside') { k.paint({ c: 0x24435e, m: 0, vary: 0 }).letters('NORTHWATER AIR', 0.36, 0, 0.22, 0, { weight: 0.062, track: 0.34 }); }
  if (sign === 'astley') { k.paint({ c: 0x31473f, m: 0, vary: 0 }).letters('ASTLEY ESTATES', 0.3, 0, 0.36, 0, { weight: 0.042, track: 0.5 }).letters('WORKSHOPS - STORES - TO LET', 0.12, 0, 0.13, 0, { weight: 0.02, track: 0.4 }); }
  k.pop();
  // On the way out it says the other thing.
  k.push().move(GX - 0.15, Y + 3.34, 0).turn(-Math.PI / 2).paint(P.cream).letters('MIND THE TRAIN', 0.16, 0, 0, 0, { weight: 0.028, track: 0.42 }).pop();
}

function leaves(k: Kit, open: number, shut: boolean) {
  const W = HALF - 0.06, h = 1.95, c = tint(P.pier, 0x7a6a58, 0.3);
  // The last pale takes the grab. One of the others is missing on the
  // south leaf, so the notice goes one board farther along that side.
  const pale = (i: number) => .2 + (HALF - GRAB - .2) * i / 16;
  for (const s of [-1, 1]) {
    // Hinged on its post, free edge to the middle. The south leaf goes right back against the fence. The north one drops, so it has a wheel, and an arc of its own in the concrete, and stops where it likes.
    const swing = open * (s > 0 ? 2.98 : 1.72);
    k.push().move(GX - 0.02, Y, s * HALF).turn(s > 0 ? Math.PI / 2 + swing : -Math.PI / 2 - swing);
    const sag = s < 0 ? -0.05 : 0; const L = (x: number, y: number): V3 => [x, y + sag * x / W, 0];
    k.paint(P.timber); for (const y of [0.24, 1.02, h - 0.12]) k.beam(L(0, y), L(W, y), 0.055, 0.12); k.beam(L(0.05, 0.08), L(0.05, h + 0.1), 0.1, 0.1).beam(L(W - 0.05, 0.12), L(W - 0.05, h), 0.09, 0.09).beam(L(0.1, h - 0.16), L(W - 0.1, 0.3), 0.05, 0.1);
    for (let i = 0; i < 17; i++) { const x = pale(i), t = h + 0.04 + (hash(i, s) - 0.5) * 0.12; if (hash(i, s, 4) < 0.05) continue; k.paint({ ...(hash(i, s, 2) < 0.12 ? P.sage : c), vary: 0.12 }); for (const f of [0.032, -0.032]) { const y = sag * x / W; k.sheet([x - 0.055, 0.14 + y, f], [x + 0.055, 0.14 + y, f], [x + 0.055, t + y, f], [x - 0.055, t + y, f]); if (f > 0) continue; break; } }
    k.paint(P.iron); for (const y of [0.24, h - 0.12]) k.box(0.9, 0.05, 0.075, 0.42, y - 0.025, 0); if (s < 0) k.push().move(W - 0.16, 0.1, 0.09).torus(0.085, 0.025, 0, 0, 0, 10, 4).pop();
    // Both returns line up despite the sag in the north leaf.
    k.seeded(906 + s, k => k.at(HALF - GRAB, 1.16, 0, s > 0 ? 0 : Math.PI, grab));
    k.solid(W, open < .06 ? .12 : .1, W / 2, 0, 0, 2);
    k.pop();
  }
  k.paint({ c: 0x6a655c, m: Q.slab.m, vary: 0 }); for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.22, b = a + 0.2, R = W - 0.16, X = (t: number) => GX - Math.sin(t) * R, Z = (t: number) => -HALF + Math.cos(t) * R; k.quad([X(a) - 0.0, Y + 0.018, Z(a) + 0.03], [X(b), Y + 0.018, Z(b) + 0.03], [X(b), Y + 0.018, Z(b) - 0.03], [X(a), Y + 0.018, Z(a) - 0.03]); }
  if (shut) k.seeded(913, k => {
    k.at(GX - .02, Y + 1.16, 0, Math.PI / 2, padlock);
    const left = HALF - pale(13), right = pale(14) - HALF, center = (left + right) / 2, tilt = .05;
    k.push().move(GX + .039, Y + 1.32, center).turn(Math.PI / 2).roll(tilt);
    k.paint(Q.ply).box(1.5, .34, .025);
    k.paint(Q.wine).letters('CLOSED', .2, 0, .07, .016, { weight: .034, hand: .05 });
    for (const z of [left, right]) {
      const x = (center - z + .165 * Math.sin(tilt)) / Math.cos(tilt);
      k.push().move(x, .165, 0).pitch(Math.PI / 2);
      k.paint(P.iron).cyl(.019, .016, 0, -.028, 0, 8).cyl(.018, .012, 0, -.104, 0, 6);
      k.paint(Q.galv).cyl(.008, .132, 0, -.118, 0, 6).cyl(.014, .007, 0, .013, 0, 6).pop();
    }
    k.pop();
  });
  // The small gate, which is the one people use. Its latch has been polished by forty years of sleeves.
  const z0 = -HALF - 0.36, z1 = z0 - 1.02; k.paint(P.timber).box(0.16, 1.75, 0.16, GX, Y, z1 - 0.1); k.solid(0.2, 0.2, GX, z1 - 0.1, Y, 1.8);
  k.push().move(GX, Y, z1).turn(-Math.PI / 2 - (shut ? 0 : 1.15 * open));
  k.solid(.98, .07, .5, .01, .12, 1.3);
  k.paint(P.white); for (const y of [0.3, 1.12]) k.box(0.98, 0.09, 0.035, 0.5, y, 0); k.beam([0.06, 0.34, 0], [0.94, 1.16, 0], 0.03, 0.07); for (let i = 0; i < 7; i++) k.box(0.07, 1.22 + (i % 2) * 0.05, 0.022, 0.06 + i * 0.147, 0.12, 0.028); k.paint(P.brass).box(0.16, 0.025, 0.03, 0.92, 1.06, 0.05).box(0.02, 0.09, 0.05, 0.86, 1.03, 0.06); k.pop();
  k.paint(P.iron).box(.05, .12, .03, GX, Y + 1.02, z0 + .03);
  // The keeper and its bent hook stay with the post. Gus can leave
  // a tin here even when both gates have swung back.
  const post = z0 + .095, height = Y + 1.145;
  k.seeded(920, k => k.at(GX + .15, height, post, Math.PI / 2, k => {
    k.paint(Q.rust).box(.067, .134, .012, 0, -.073, .005);
    k.paint(P.iron).tube([[0, -.039, .01], [0, -.039, .02], [0, -.006, .022],
      [0, -.003, .029], [0, -.003, .037], [0, -.002, .05], [0, .013, .055]], .004, 6);
    for (const y of [-.058, .043]) k.push().move(0, y, .011).pitch(Math.PI / 2)
      .paint(Q.galv).cyl(.008, .004, 0, 0, 0, 6).pop();
    k.anchor('yard.latch', 0, 0, .038);
  }));
  k.mark('yard.tin', GX + .82, Y, -4.08, -.99);
}

/** Pales, mostly. One is an oar. */
function fence(k: Kit, shut: boolean, years: number) {
  const bad = shut ? Math.min(0.3, years * 0.016) : 0;
  const run = (z0: number, z1: number, seed: number) => {
    const n = Math.max(1, Math.round((z1 - z0) / 2.7)); k.paint(P.pile); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; k.push().move(GX, Y, z).pitch((hash(i, seed) - 0.5) * 0.07).box(0.14, 1.62, 0.14).pop(); }
    k.paint(P.pier); for (let i = 0; i < n; i++) for (const y of [0.42, 1.24]) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; k.beam([GX + 0.08, Y + y + (hash(i, y) - 0.5) * 0.05, a], [GX + 0.08, Y + y + (hash(i + 1, y) - 0.5) * 0.05, b], 0.045, 0.085); }
    const m = Math.round((z1 - z0) / 0.21); for (let i = 0; i < m; i++) { const r = hash(i, seed, 1), z = z0 + 0.12 + (z1 - z0 - 0.2) * i / m, h = 1.4 + (hash(i, seed, 2) - 0.5) * 0.22, w = 0.05 + hash(i, seed, 3) * 0.022, lean = (hash(i, seed, 5) - 0.5) * (0.05 + bad * 0.9); if (r < 0.035 + bad) continue; const c = r > 0.955 ? P.teal : r > 0.92 ? P.cream : r > 0.88 ? Q.wine : tint(P.pier, 0x8d8272, hash(seed, i) * 0.55); k.paint({ ...c, vary: 0.13 }); const x = GX + 0.112; k.quad([x, Y + 0.07, z + w], [x, Y + 0.07, z - w], [x, Y + h, z - w + lean], [x, Y + h + 0.03, z + w + lean]); k.quad([x - 0.02, Y + 0.07, z - w], [x - 0.02, Y + 0.07, z + w], [x - 0.02, Y + h + 0.03, z + w + lean], [x - 0.02, Y + h, z - w + lean], true); }
    k.solid(0.22, z1 - z0, GX, (z0 + z1) / 2, Y, 1.7);
    for (let i = 0; i < (z1 - z0) * .62; i++) {
      const [x, z] = fenceRoot(GX + (k.rand() - .5) * .7, z0 + k.rand() * (z1 - z0));
      weed(k, x, Y - .02, z, .22 + k.rand() * .3, 5, k.rand() < .3 ? Q.weedDry : Q.weed);
    }
  };
  run(-15.3, -HALF - 1.56, 3); run(HALF + 0.35, 39.6, 7); run(-45, -29.2, 11);
  k.paint({ ...P.pale, c: 0xc49a5e }); k.push().move(GX + 0.14, Y + 0.05, -9.3).pitch(0.03); rod(k, [0, 0, 0], [0, 1.3, 0], 0.022, 6); k.box(0.02, 0.62, 0.15, 0, 1.22, 0); k.paint(P.teal).box(0.022, 0.16, 0.152, 0, 1.62, 0).pop();
  // Bicycles belonging to the day shift, and one that has belonged to nobody since spring.
  k.at(GX - 0.34, Y, -7.4, Math.PI / 2 + 0.05, k => { if (!shut) bicycle(k, P.teal, true); }); k.at(GX - 0.4, Y, -9.6, Math.PI / 2 - 0.04, k => bicycle(k, shut ? Q.rust : P.mustard));
  // A float that hit something. It has marigolds in it now.
  k.at(GX + 0.95, Y, 5.6, Math.PI / 2 + 0.06, k => { const ring = (x: number, w: number, y: number): V3[] => [[x, 0.5, w], [x, 0.24, w * 0.96], [x, y, 0], [x, 0.24, -w * 0.96], [x, 0.5, -w]]; k.paint({ ...P.alloy, vary: 0.1 }).skin([ring(-1.5, 0.05, 0.4), ring(-0.9, 0.26, 0.08), ring(0.5, 0.3, 0.02), ring(1.2, 0.2, 0.14), ring(1.62, 0.03, 0.4)], { closed: false, flat: true }); k.paint(P.mud).quad([-1.3, 0.44, 0.17], [1.3, 0.44, 0.17], [1.3, 0.44, -0.17], [-1.3, 0.44, -0.17]); for (let i = 0; i < 9; i++) { const x = -1.15 + i * 0.28, z = (k.rand() - 0.5) * 0.24; weed(k, x, 0.42, z, 0.22, 5); k.paint(Q.petal); for (let j = 0; j < 2; j++) k.ball(0.036, 0.022, 0.036, x + (k.rand() - 0.5) * 0.16, 0.6 + k.rand() * 0.1, z + (k.rand() - 0.5) * 0.12, 5, 3); } k.solid(3, 0.6, 0, 0, 0, 0.6); });
}

/** Two metres by two and a half, a stove, a kettle and an unbeaten run at dominoes. */
function hut(k: Kit, lit: boolean) {
  const x0 = -259.75, x1 = -257.15, z0 = 6.35, z1 = 8.95, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, h = 2.32;
  const boards = (c: Paint, seed: number) => (i: number) => tint(c, 0x5d5a4a, hash(i, seed) * 0.35);
  k.paint(P.timber).boards(w, d, cx, Y + 0.06, cz, { board: 0.2 });
  // Outside.
  const face = (x: number, z: number, ry: number, len: number, holes: { a: number; b: number; y0: number; y1: number }[], top: (s: number) => number, seed: number) => k.at(x, Y, z, ry, k => { sheeted(k, len, [0.02, h + 0.4], top, holes, { sheet: 0.2, lap: 0, raw: true, paint: boards(P.sage, seed) }); k.push().move(len, 0, -0.09).turn(Math.PI); sheeted(k, len, [0.02, h + 0.4], s => top(len - s) - 0.05, holes.map(q => ({ a: len - q.b, b: len - q.a, y0: q.y0, y1: q.y1 })), { sheet: 0.3, lap: 0, raw: true, paint: boards(P.cream, seed + 9) }); k.pop(); for (const q of holes) { k.paint(P.white); const m = (q.a + q.b) / 2, l = q.b - q.a; k.box(l + 0.16, 0.05, 0.2, m, q.y0 - 0.05, -0.02).box(l + 0.16, 0.08, 0.14, m, q.y1, -0.03); for (const e of [q.a - 0.04, q.b + 0.04]) k.box(0.08, q.y1 - q.y0, 0.14, e, q.y0, -0.03, { top: true, bottom: true }); } });
  const door = { a: 0.2, b: 1.02, y0: 0.05, y1: 1.98 }, win = { a: 1.28, b: 2.4, y0: 0.98, y1: 1.92 }, side = { a: 0.5, b: 1.5, y0: 1.0, y1: 1.88 };
  face(x1, z0, Math.PI, w, [door, win], () => h, 1); face(x0, z1, 0, w, [], () => h - 0.22, 2); face(x1, z1, Math.PI / 2, d, [side], s => h - 0.22 + 0.22 * s / d, 3); face(x0, z0, -Math.PI / 2, d, [], s => h - 0.22 * s / d, 4);
  k.push().move(cx, Y + h - 0.1, cz + 0.05).pitch(0.085); k.paint(Q.zincOld); for (let i = 0; i < 3; i++) { const a = -w / 2 - 0.2 + (w + 0.4) * i / 3, b = a + (w + 0.4) / 3; k.paint(i === 1 ? Q.red : Q.zincOld); k.skin([[[a, 0.07, -d / 2 - 0.3], [a, 0.07, d / 2 + 0.25]], [[b, 0.07, -d / 2 - 0.3], [b, 0.07, d / 2 + 0.25]]], { closed: false }); } k.paint(P.cream).quad([-w / 2 - 0.2, 0.03, -d / 2 - 0.3], [w / 2 + 0.2, 0.03, -d / 2 - 0.3], [w / 2 + 0.2, 0.03, d / 2 + 0.25], [-w / 2 - 0.2, 0.03, d / 2 + 0.25]); k.paint(P.white).box(w + 0.42, 0.12, 0.04, 0, 0, -d / 2 - 0.3).box(0.04, 0.12, d + 0.5, -w / 2 - 0.2, 0, 0).box(0.04, 0.12, d + 0.5, w / 2 + 0.2, 0, 0); k.pop();
  k.paint(P.black).cyl(0.06, 1.25, x1 - 0.42, Y + h - 0.15, z1 - 0.5, 8).lathe([[0.12, 0], [0.01, 0.09]], 8, x1 - 0.42, Y + h + 1.12, z1 - 0.5, { caps: false });
  // Awning of old wing linen on two poles.
  k.paint({ ...Q.linen, wind: 0.1 }); for (let i = 0; i < 4; i++) { const a = x0 - 0.1 + (w + 0.2) * i / 4, b = a + (w + 0.2) / 4, y = (t: number, s: number) => Y + 2.2 - 0.22 * t - 0.07 * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.cos(s * 9)); for (let j = 0; j < 3; j++) { const u = j / 3, v = (j + 1) / 3, za = z0 - 0.1 - 2.05 * u, zb = z0 - 0.1 - 2.05 * v; k.sheet([a, y(u, a), za], [b, y(u, b), za], [b, y(v, b), zb], [a, y(v, a), zb]); } } k.paint(P.pale); for (const x of [x0 - 0.05, x1 + 0.05]) { rod(k, [x, Y, z0 - 2.12], [x, Y + 2.02, z0 - 2.12], 0.028, 6); k.solid(0.1, 0.1, x, z0 - 2.12, Y, 2); } k.paint(P.rope); for (const x of [x0 - 0.05, x1 + 0.05]) rod(k, [x, Y + 1.98, z0 - 2.12], [x + (x < cx ? -0.5 : 0.35), Y + 0.02, z0 - 2.7], 0.007, 3);
  // Inside: just enough comfort to be blamed for.
  k.openSky(0.4); k.paint(P.iron).lathe([[0.19, 0.12], [0.21, 0.2], [0.2, 0.6], [0.14, 0.66], [0.06, 0.68], [0.06, 2.2]], 10, x1 - 0.42, Y, z1 - 0.5); k.paint({ c: 0xff8a3a, m: 4, glow: lit ? 0.7 : 0 }).box(0.14, 0.05, 0.01, x1 - 0.42, Y + 0.3, z1 - 0.71); k.at(x1 - 0.42, Y + 0.68, z1 - 0.58, 0.6, k => { k.paint(P.teal).lathe([[0.09, 0], [0.1, 0.03], [0.075, 0.11], [0.02, 0.13]], 10); pipe(k, [[0.08, 0.04, 0], [0.13, 0.08, 0], [0.14, 0.11, 0]], 0.012, 5); });
  k.paint(P.pale).box(0.32, 0.03, 1.5, x0 + 0.24, Y + 0.95, cz).box(0.24, 0.025, 1.1, x0 + 0.2, Y + 1.5, cz + 0.1); k.at(x0 + 0.24, Y + 0.98, cz - 0.4, 0, k => mug(k, P.mustard)); k.at(x0 + 0.24, Y + 0.98, cz + 0.12, Math.PI / 2, k => { k.paint(P.timber).box(0.3, 0.19, 0.14); k.paint({ ...Q.ochre, c: 0xb39a68 }).box(0.14, 0.13, 0.004, -0.06, 0.03, 0.071); k.paint(P.brass).push().pitch(Math.PI / 2).cyl(0.025, 0.014, 0.09, 0.07, -0.12, 8).pop(); }); for (let i = 0; i < 4; i++) k.at(x0 + 0.2, Y + 1.525, cz - 0.28 + i * 0.17, 0, k => i % 2 ? jar(k, P.sand) : tin(k, 0.05, 0.12, k.pick([Q.wine, P.teal, P.mustard])));
  k.at(cx + 0.1, Y + 1.25, z1 - 0.11, Math.PI, k => { k.paint(P.river).box(0.62, 0.42, 0.02); for (let i = 0; i < 10; i++) { const x = -0.24 + (i % 5) * 0.12, y = 0.33 - Math.floor(i / 5) * 0.18; k.paint(P.iron).box(0.008, 0.012, 0.03, x, y, 0.015); if (i !== 7) k.paint(i % 3 ? P.brass : Q.galv).push().move(x, y, 0.03).roll((hash(i) - 0.5) * 0.4).box(0.012, 0.07, 0.004, 0, -0.08, 0).torus(0.013, 0.003, 0, 0, 0, 7, 3).pop(); } k.anchor('hut.keys', 0, 0.2, 0.05); });
  k.at(x0 + 0.62, Y + 0.08, z1 - 0.5, 0.7, k => stool(k, 0.5)); k.at(x1 - 0.12, Y + 1.72, z0 + 0.9 - 0.62, -Math.PI / 2, k => clock(k, 0.13, 368, { ...P.teal, m: 2 })); k.openSky(1);
  k.solid(w, 0.14, cx, z1, Y, 2.4).solid(0.14, d, x0, cz, Y, 2.4).solid(0.14, d, x1, cz, Y, 2.4).solid(win.b - 0 - door.b + 0.1, 0.14, x1 - (door.b + win.b + 0.1) / 2, z0, Y, 2.4).solid(0.24, 0.14, x1 - 0.1, z0, Y, 2.4); k.zone('hut', w, 2.3, d, cx, Y, cz, 0.35, 'wood'); k.floor(w, d + 0.3, cx, Y + 0.06, cz);
  k.push().move(x1 - door.b + 0.0, Y + 0.08, z0 - 0.04).turn(1.9).paint(P.teal).box(0.8, 0.94, 0.04, 0.4, 0, 0).pop();
  // The table: a cable drum, a game in progress, and four people's worth of seats.
  k.at(-258.35, Y, 5.05, 0.3, k => {
    k.paint(Q.topOld).cyl(0.56, 0.055, 0, 0.66, 0, 18); k.paint(P.timber).cyl(0.2, 0.6, 0, 0.06, 0, 10).cyl(0.5, 0.06, 0, 0, 0, 16); k.solid(0.8, 0.8, 0, 0, 0, 0.72, true);
    const bone: Paint = { c: 0xe6dcc2, m: 0, vary: 0.04 }, y = 0.716; const tile = (x: number, z: number, r: number) => k.paint(bone).push().move(x, y, z).turn(r).box(0.056, 0.011, 0.028, 0, 0, 0, { bottom: true }).pop();
    let x = -0.3, z = -0.12; for (let i = 0; i < 6; i++) { tile(x, z, i === 2 ? Math.PI / 2 : 0); x += i === 2 || i === 1 ? 0.044 : 0.059; } z += 0.044; x -= 0.045; for (let i = 0; i < 5; i++) { tile(x, z, Math.PI / 2); z += i === 1 ? 0.045 : 0.059; if (i === 1) { x += 0.0; } } x -= 0.045; z -= 0.045; for (let i = 0; i < 4; i++) { tile(x, z, i === 1 ? Math.PI / 2 : 0); x -= i ? 0.052 : 0.045; }
    for (let s = 0; s < 4; s++) { k.push().turn(s * Math.PI / 2 - 0.3); for (let i = 0; i < [5, 3, 2, 6][s]; i++) k.paint(bone).box(0.027, 0.054, 0.011, -0.08 + i * 0.031, y, 0.42, { bottom: true }); k.pop(); }
    k.at(0.36, 0.715, -0.2, 0, k => mug(k, P.white)); k.at(-0.34, 0.715, 0.26, 0, k => tin(k, 0.045, 0.05, Q.galv, true)); k.anchor('hut.dominoes', -0.02, 0.74, 0.04);
  });
  const seat = (n: string, x: number, z: number, f: number, h: number, make: (k: Kit) => void) => { k.at(x, Y, z, f, k => { make(k); k.mark(n, 0, 0, 0.03, 0, 'sit', h); }); };
  seat('yard.hut', -258.55, 5.95, Math.PI + 0.12, 0.46, k => { chair(k, P.timber); k.paint({ ...Q.ochre, vary: 0.05 }).box(0.38, 0.05, 0.36, 0, 0.45, 0.01); });
  seat('yard.domino1', -259.35, 4.82, Math.PI / 2 - 0.1, 0.44, k => crate(k, 0.5, 0.44, 0.38, P.pale)); seat('yard.domino2', -258.1, 4.12, 0.06, 0.45, k => { k.push().size(0.9, 0.52, 0.9); drum(k, P.sage); k.pop(); }); seat('yard.domino3', -257.38, 5.2, -Math.PI / 2 - 0.1, 0.42, k => { k.paint(P.pier).box(0.36, 0.42, 0.36); });
  // A line of tallies on the doorpost. The left hand column is his.
  k.push().move(x1 - 1.16, Y + 1.38, z0 - 0.02).turn(Math.PI); k.paint({ c: 0xe8e2d2, m: 0 }); for (let i = 0; i < 11; i++) { mark2(k, [-0.05 + (i % 4) * 0.012, -Math.floor(i / 4) * 0.05], [-0.05 + (i % 4) * 0.012, 0.035 - Math.floor(i / 4) * 0.05], 0.004, 0); } mark2(k, [0.04, 0], [0.04, 0.035], 0.004, 0); k.pop();
  k.at(-258.35, Y + 1.72, 5.2, 0.4, k => { k.paint(P.iron); rod(k, [0, 0.38, 0], [0, 0.5, 0], 0.005, 3); lantern(k, lit, { r: 9, p: 1.6, name: 'hut' }); }); k.anchor('hut.lamp', -258.35, Y + 1.85, 5.2);
  if (lit) k.light(x1 - 0.9, Y + 1.7, cz, { r: 3.4, p: 0.7 });
}
