// The west bank underfoot. Concrete poured in four different summers, a railway
// that was here first, and a slipway that leads politely into the river.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import type { Options } from '../index.ts';
import { JOINT, LAWN, SANDY, clamp, ease, grassC, patchy, shade, slab, spread, thin, threads, trail, wornTo } from '../../land/spread.ts';
import { P } from '../palette.ts';
import { verge } from '../grow.ts';
import { Q, blot, dip, hash, plate, rod, stripe, tin, tint, tyre, weed } from './bits.ts';
import { settle, type Fill } from './light.ts';
import { BENCH, DOOR, H, SIDE, STEP, Y, num } from './plan.ts';

/** What the works mixes for itself, grayer for lying out of doors. */
export const OUT = { slab: { c: 0x87837a, m: M.ground, v: 6, vary: 0.07 }, pale: { c: 0x98938a, m: M.ground, v: 6, vary: 0.05 }, tar: { c: 0x5a564f, m: M.ground, v: 1, vary: 0.06 }, oil: { c: 0x4a4640, m: M.ground, v: 6, vary: 0.05 }, ballast: { c: 0x857c70, m: M.ground, v: 8, vary: 0.08 } } satisfies Record<string, Paint>;

const TRACK = LAND.track, SHORE = LAND.westShore, K = LAND.kitchen, SLIP = { z0: LAND.slipway.z - LAND.slipway.w / 2, z1: LAND.slipway.z + LAND.slipway.w / 2, crest: -242.6, end: -229.4, fall: 0.2 };
/** Height of the slipway at x. It passes 1.2 m at the spot where people stand to look for boats. */
export const slipAt = (x: number) => x < SLIP.crest ? Y : Y - (x - SLIP.crest) * SLIP.fall;
/** Two poles bought off the electric company. Where each stands, where its lamp hangs, and where on the hangar its cable comes from. */
export const POLES = [{ x: -255.5, z: -15.0, lamp: [-256.95, -15.6], from: [H.x1 + 0.05, 8.62, -13.3] }, { x: -276.72, z: 13.7, lamp: [-275.35, 14.0], from: [-276.0, 8.42, H.z1 + 0.06] }] as const;
/** What the lamps throw on the ground outside, whoever is looking and from wherever. */
export const yardFills = (lit: number): Fill[] => lit <= 0 ? [] : [{ at: [H.x1 - 5, 5.4, LAND.slipway.z], p: 4.2 * lit, r: 24 }, { at: [H.x1 + 1.3, 6.2, -9.9], p: 1.6 * lit, r: 15 }, { at: [H.x1 + 1.2, 6.2, -33.3], p: 1.2 * lit, r: 13 }, { at: [POLES[0].lamp[0], 5.3, POLES[0].lamp[1]], p: 1.8, r: 15 }, { at: [-257.6, 4.4, 4.6], p: 1.4, r: 11 }, { at: [-284.5, 4.6, 12.6], p: 1.5 * lit, r: 11 }, { at: [POLES[1].lamp[0], 5.3, POLES[1].lamp[1]], p: 1.6, r: 14 }];

// The highest walkable surface wins. Leave the whole incline clear
// of the yard slab, including the lip that extends over the bank.
const APRON = { start: LAND.yardPier.x0 - .2, length: .72, endY: LAND.pierDeck + .05 };
export function yardGround(o?: Options): Mesh {
  const k = new Kit(2110), lit = num(o, 'lit', 1, 0, 1), wild = num(o, 'wild', 0.35, 0, 1);
  soil(k); slabs(k, wild); track(k); shore(k); slip(k); pierRoot(k); marks(k); poles(k, lit); compass(k); washing(k); dinghy(k);
  // Walkable ground. The river takes what is left.
  const width = APRON.start + 330, lip = LAND.yardPier.x0 - APRON.start, side = APRON.start + lip / 2;
  k.floor(width, 105, -330 + width / 2, Y, -7.5);
  for (const [a, b] of [[-60, -LAND.yardPier.z], [LAND.yardPier.z, 45]]) k.floor(lip, b - a, side, Y, (a + b) / 2);
  k.floor(5.6, 13.7, -243.2, Y, -9.56).floor(5.6, 42.3, -243.2, Y, 23.85).floor(5.6, 32.4, -243.2, Y, -43.8);
  k.floor(6.2, 5.2, -243, LAND.pierDeck, 0); k.floor(3.4, 11, -244.3, Y, LAND.slipway.z); k.floor(11.6, 11, SLIP.crest + 5.8, Y, LAND.slipway.z, slipAt(SLIP.crest + 11.6));
  k.zone('yard', 84, 14, 105, -288, Y - 1, -7.5, 1, 'open');
  return settle(k.build(), { panes: [], base: 1, fills: yardFills(lit), glow: 0.8 });
}

/** A lamp each, and whatever people have found to hang on them. */
function poles(k: Kit, lit: number) {
  POLES.forEach((q, i) => {
    const [lx, lz] = q.lamp, dx = lx - q.x, dz = lz - q.z, l = Math.hypot(dx, dz), y = 5.3, top = 8.0;
    k.paint(P.concrete).cyl(0.24, 0.1, q.x, Y - 0.02, q.z, 9); k.paint({ ...P.pile, vary: 0.08 }).lathe([[0.135, 0], [0.12, 1.2], [0.095, top - Y], [0.02, top - Y + 0.06]], 9, q.x, Y, q.z);
    k.push().move(q.x, 0, q.z).turn(Math.atan2(dx, dz)); // now +Z runs out along the arm
    k.paint(P.iron); rod(k, [0, y + 0.95, 0.05], [0, y + 0.55, l * 0.7], 0.012, 4); k.tube([[0, y + 0.42, 0.06], [0, y + 0.62, l * 0.45], [0, y + 0.6, l * 0.86], [0, y + 0.42, l], [0, y + 0.3, l]], 0.026, 5, false); for (const h of [y + 0.42, y + 0.95]) k.cyl(0.125, 0.05, 0, h - 0.03, 0, 9);
    k.paint(Q.enamel).lathe([[0.28, 0.02], [0.22, 0.12], [0.05, 0.3]], 11, 0, y, l, { caps: false }); k.paint(Q.enamelIn).lathe([[0.09, 0.18], [0.27, 0.02]], 11, 0, y - 0.004, l, { caps: false }); k.paint({ ...P.lamp, glow: lit > 0 ? 1 : 0 }).ball(0.07, 0.08, 0.07, 0, y + 0.06, l, 7, 5);
    // Crossarm, two white insulators, one of them a teacup.
    k.paint(P.timber).box(0.9, 0.1, 0.09, 0, top - 0.42, 0.1); k.paint({ c: 0xe4e0d2, m: 0 }); for (const s of [-1, 1]) k.lathe([[0.045, 0.02], [0.03, 0.06], [0.045, 0.09], [0.012, 0.12]], 6, s * 0.36, top - 0.32, 0.1, { caps: false }); k.pop();
    const u = [Math.cos(Math.atan2(dx, dz)), -Math.sin(Math.atan2(dx, dz))]; k.paint(P.black); for (const s of [-1, 1]) k.sag([q.x + u[0] * s * 0.36, top - 0.22, q.z + u[1] * s * 0.36], [q.from[0] + (i ? s * 0.22 : 0), q.from[1], q.from[2] - (i ? 0 : s * 0.22)], i ? 0.18 : 0.62, 0.011, i ? 4 : 7, 3); k.tube([[q.x + dx / l * 0.12, y + 0.4, q.z + dz / l * 0.12], [q.x + dx / l * 0.14, y + 1.4, q.z + dz / l * 0.14], [q.x + dx / l * 0.1, top - 0.5, q.z + dz / l * 0.1]], 0.012, 4);
    k.paint({ c: 0xe4e0d2, m: 0 }); for (const s of [-1, 1]) k.box(0.07, 0.07, 0.07, q.from[0] + (i ? s * 0.22 : 0), q.from[1] - 0.035, q.from[2] - (i ? 0 : s * 0.22));
    k.solid(0.26, 0.26, q.x, q.z, Y, 3, true); if (lit > 0) k.light(lx, y - 0.1, lz, { r: 13, p: i ? 1.5 : 1.7, name: i ? 'poleKitchen' : 'poleSlip' });
  });
  // One by the slip has a lifebelt. The one by the kitchen has a bucket with no bottom, at exactly ten feet.
  const [a, b] = POLES; k.at(a.x, Y + 1.42, a.z - 0.17, Math.PI, k => { k.paint(P.iron); rod(k, [0, 0.27, -0.06], [0, 0.29, 0.07], 0.012, 4); for (let i = 0; i < 4; i++) { k.push().roll(i * Math.PI / 2 + 0.3); k.paint({ ...P.cream, m: 5, vary: 0.04 }).skin(arc(0.29, 0.062, 0.18, 1.4, 3)); k.paint({ ...P.teal, m: 5 }).skin(arc(0.29, 0.066, -0.2, 0.2, 1)); k.pop(); } k.paint(P.rope); for (let i = 0; i < 4; i++) { const p = i * Math.PI / 2 + 0.3, r = 0.36; k.sag([Math.cos(p) * r, Math.sin(p) * r, 0.03], [Math.cos(p + 1.57) * r, Math.sin(p + 1.57) * r, 0.03], 0.02, 0.008, 4, 3); } });
  k.at(b.x + 0.13, Y + 3.05, b.z - 0.02, Math.PI / 2, k => { k.paint(P.pale).box(0.86, 0.62, 0.03, 0, -0.06, 0.02); k.paint({ c: 0x8d9a96, m: 2, vary: 0.05 }).lathe([[0.17, -0.3], [0.225, 0], [0.225, 0.02], [0.215, 0.02], [0.16, -0.3]], 11, 0, 0, 0.29, { caps: false }); k.paint({ c: 0x4c4a44, m: 0 }); for (const [w, h, y] of [[0.42, 0.02, 0.18], [0.42, 0.02, 0.46]] as const) k.box(w, h, 0.002, 0, y - 0.06, 0.037, { bottom: true }); for (const s of [-1, 1]) k.box(0.02, 0.3, 0.002, s * 0.2, 0.12, 0.037, { bottom: true }); k.anchor('yard.bucket', 0, 0, 0.29); });
}
/** Part of a ring lying in XY, as rings of points for a skin. */
const arc = (R: number, r: number, a0: number, a1: number, n: number): V3[][] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return Array.from({ length: 6 }, (_, j): V3 => { const b = j / 6 * Math.PI * 2; return [Math.cos(a) * (R + r * Math.cos(b)), Math.sin(a) * (R + r * Math.cos(b)), r * 0.8 * Math.sin(b)]; }); });

/** Everything the concrete does not cover. */
function soil(k: Kit) {
  const plots: [number, number, number, number][] = [[-330, -312.2, -60, 45], [-312.2, -272, -60, -34.2], [-312.2, -272, 14, 45], [-272, -251.4, -60, -34], [-272, -251.4, 40, 45], [-247.6, SHORE - 0.02, -60, -27.8], [-247.6, SHORE - 0.02, 2.71, 45], [-247.6, SHORE - 0.02, -16.2, -2.71]];
  for (const [x0, x1, z0, z1] of plots) {
    spread(k, LAWN, threads(x0, x1, 4.4, [x0, x1], [0, 1.2]), threads(z0, z1, 4.4, [z0, z1], [0, 1.2]), (x, z) => { const q = patchy(x, z, 1.4), hem = Math.min(x - x0, x1 - x, z - z0, z1 - z), bare = Math.max(thin(x, z), 1 - ease(0, 0.3 + 1.6 * q, hem), 0.85 * ease(0.42, 0.72, patchy(x, z, 5.5))); return { y: Y - 0.018 + 0.035 * (1 - bare) + 0.03 * ease(0, 1, hem) * (patchy(x, z, 3) - 0.5), bare, c: grassC(x, z, bare) }; });
    const area = (x1 - x0) * (z1 - z0); for (let n = 0; n < area / 95; n++) { const x = x0 + 1.6 + k.rand() * (x1 - x0 - 3.2), z = z0 + 1.6 + k.rand() * (z1 - z0 - 3.2); if (x > K.x0 - 1.5 && x < K.x1 + 1.5 && z > K.z0 - 1.5 && z < K.z1 + 1.5) continue; if (n % 3 === 0) for (let t = 0; t < 4; t++) weed(k, x + (k.rand() - 0.5) * 0.7, Y, z + (k.rand() - 0.5) * 0.6, 0.14 + k.rand() * 0.2, 3, Q.weed); }
    // And stays longest where nothing with a blade gets at it.
    if (x0 > -273) verge(k, [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x1 - 0.1, z1 - 0.1], [x0 + 0.1, z1 - 0.1], [x0 + 0.1, z0 + 0.1]], Y, { seed: Math.round(x0 * 3 + z0), per: 3.2 });
  }
}

/** The court, the apron and the lane to the kitchen. Each slab settled in its own time. */
/** Sand off the track and off the grass, and in every corner that is out of the wind. */
const grit = (x: number, z: number): number => { const n = patchy(x, z, 2.2), near = (d: number, w: number) => 1 - ease(0, w, d); return clamp(Math.max(near(Math.abs(x + 251.4), 2.6), near(Math.abs(x - H.x1), 1.1) * (z < -34 || z > 0 ? 1 : 0.5), near(Math.abs(z + 34), 2.4), near(Math.abs(z - 40), 2.8), x < H.x1 ? near(Math.abs(z - H.z1), 0.9) : 0) * (0.3 + 0.9 * n) + 0.34 * ease(0.56, 0.84, n)); };
/** Under the two permanent fixtures, keep the corners of each pour
 * and take a few more samples of how much of the sky reaches it. */
function underneath(k: Kit, a: number, c: number, b: number, e: number, q: (i: number) => number) {
  const nearBench = c < BENCH.z + 1.6 && e > BENCH.z - 1.6;
  const legs = [BENCH.z - BENCH.leg, BENCH.z, BENCH.z + BENCH.leg];
  const shoes = [BENCH.out - BENCH.splay, BENCH.out + BENCH.splay];
  const stops = (lo: number, hi: number, points: number[]) =>
    [lo, ...points.filter(z => z > lo + .002 && z < hi - .002).sort((x, y) => x - y), hi];
  const zs = stops(c, e, nearBench
    ? legs.flatMap(z => [z - .19, z, z + .19]).concat(BENCH.z - 1.59, BENCH.z + 1.59)
    : [STEP.z, ...[-1, 1].flatMap(s => [STEP.half, STEP.half + .25, STEP.half + .48].map(d => STEP.z + s * d))]);
  const xs = stops(a, b, (nearBench ? [.13, ...shoes, BENCH.out, .78, 1.2] :
    [.13, .45, STEP.toe, STEP.toe + .14, 1.2]).map(x => H.x1 + x));
  const id = k.wears.id, y00 = q(1), y01 = q(2), y10 = q(3), y11 = q(4);
  k.net(xs.length - 1, zs.length - 1, (i, j) => {
    const x = xs[i], z = zs[j], d = x - H.x1;
    const u = (x - a) / (b - a), v = (z - c) / (e - c);
    const y = y00 + Math.min(u, v) * (y11 - y00) + (u > v ? (u - v) * (y10 - y00) : (v - u) * (y01 - y00));
    let dim = 1 - .28 * (1 - ease(.08, .58, d));
    if (nearBench) {
      const seat = (1 - ease(.10, .73, Math.abs(d - BENCH.out))) * (1 - ease(.97, 1.59, Math.abs(z - BENCH.z)));
      dim *= 1 - .44 * seat;
      for (const l of legs) for (const s of shoes) dim *= .32 + .68 * ease(.04, .19, Math.hypot(d - s, z - l));
    } else {
      const edge = Math.hypot(Math.max(0, d - STEP.toe), Math.max(0, Math.abs(z - STEP.z) - STEP.half));
      dim *= .44 + .56 * ease(.01, .29, edge);
    }
    return { p: [x, y, z], n: [0, 1, 0], u: x, v: -z, worn: clamp(wornTo(id, grit(x, z))), dim };
  });
}

function slabs(k: Kit, wild: number) {
  const lay = (x0: number, x1: number, z0: number, z1: number, seed: number) => {
    k.paint(JOINT).quad([x0, Y - 0.019, z1], [x1, Y - 0.019, z1], [x1, Y - 0.019, z0], [x0, Y - 0.019, z0]);
    const nx = Math.max(1, Math.round((x1 - x0) / 2.95)), nz = Math.max(1, Math.round((z1 - z0) / 3.05)), w = (x1 - x0) / nx, d = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const cx = x0 + w * (i + 0.5), cz = z0 + d * (j + 0.5), r = hash(i, j, seed), g = 0.014, q = (n: number) => Y + (hash(i, j, seed + n) - 0.5) * 0.02, a = cx - w / 2 + g, b = cx + w / 2 - g, c = cz - d / 2 + g, e = cz + d / 2 - g;
      const tone = tint(r < 0.1 ? OUT.pale : OUT.slab, hash(i, j, seed + 9) < 0.5 ? 0x746f64 : 0x9a9180, hash(j, i, seed) * 0.6);
      if (r > 0.93) { // dug up for a pipe and put back in a hurry
        k.paint({ ...OUT.ballast, vary: 0.06 }).quad([a, Y - 0.014, e], [b, Y - 0.014, e], [b, Y - 0.014, c], [a, Y - 0.014, c]); k.paint({ ...OUT.tar, vary: 0.05 }).quad([a + 0.1, Y - 0.005, e - 0.2], [b - 0.3, Y, e - 0.12], [b - 0.15, Y - 0.008, c + 0.25], [a + 0.25, Y, c + 0.1]); if (wild > 0.1) for (let t = 0; t < 4; t++) weed(k, a + 0.1 + k.rand() * 0.3, Y - 0.03, c + k.rand() * d * 0.9, 0.2, 5); continue;
      }
      if (r > 0.82) { // cracked across a corner
        const t = 0.3 + hash(i, j, seed + 3) * 0.4, u = 0.25 + hash(i, j, seed + 4) * 0.5, m: V3 = [a + (b - a) * t, q(1) - 0.012, e], n: V3 = [b, q(2) - 0.004, c + (e - c) * u], g2 = 0.012;
        dip(k.paint({ ...tone, vary: 0.04 })).fan([[a, q(1), e], [m[0] - g2, q(1), e], [n[0], q(2), n[2] - g2], [b, q(3), c], [a, q(4), c]]); k.paint({ ...tone, vary: 0.12 }).tri([m[0] + g2, m[1], e], [b, n[1] - 0.012, e], [n[0], n[1], n[2] + g2]); if (hash(i, j, 8) < wild) weed(k, (m[0] + n[0]) / 2, Y - 0.02, (e + n[2]) / 2, 0.17, 4);
        continue;
      }
      k.paint({ ...tone, vary: 0.03 });
      if (i === 0 && x0 === H.x1 && ((c < BENCH.z + 1.6 && e > BENCH.z - 1.6) || (c < STEP.z + 1.25 && e > STEP.z - 1.25))) {
        underneath(k, a, c, b, e, q);
      } else {
        let turn = 0;
        slab(k, a, c, b, e, () => q(1 + turn++), grit);
      }
      if (hash(i, j, seed + 6) < 0.16 + wild * 0.4) { const n = 1 + Math.floor(hash(i, j, 2) * 3 + wild * 2); for (let t = 0; t < n; t++) weed(k, hash(t, i, j) < 0.5 ? a - g : a + k.rand() * w, Y - 0.03, hash(t, i, j) < 0.5 ? c + k.rand() * d : c - g, 0.1 + k.rand() * (0.1 + wild * 0.22), 4, k.rand() < 0.3 ? Q.weedDry : Q.weed); }
    }
  };
  lay(H.x1, -251.4, -34, 40, 1); lay(H.x0 - 0.2, H.x1, H.z1, K.z0, 2);
  for (const [x, z, r, l] of [[-264.4, -20.4, 1.2, 1.7], [-258.8, -6.6, 0.8, 1.2], [-268.2, 3.6, 0.7, 1.4], [-267.4, 14.8, 1.0, 1.1], [-261.6, 21, 0.9, 1.3], [-256.6, -24.4, 0.7, 2.2], [-288.4, 10.6, 0.55, 1.3]] as const) blot(k, x, Y + 0.014, z, r, OUT.oil, OUT.slab, l);
  // A trench for the telephone, from the hut to the works, patched by three men with three opinions.
  trail(k, OUT.tar, [[-259.2, 7.2], [-262.8, 5.1], [-266.6, 3.9], [-271.6, 1.4]], 0.34, { y: () => Y, lift: 0.014, mid: 0.04, c: x => tint(OUT.tar, 0x6f6a60, clamp((-259 - x) / 14)).c });
  // Lines for wing tips on the apron and rings to tie them to when it blows.
  k.paint({ ...Q.line, vary: 0.1 }); for (const z of [-28.2, -15.8]) for (let i = 0; i < 9; i++) if (hash(i, z) > 0.22) stripe(k, [-270.4 + i * 1.9, z], [-269.4 + i * 1.9, z], 0.1, Y + 0.014);
  for (const [x, z] of [[-266, -9.6], [-259.4, -9.6], [-266, -3.2], [-259.4, -3.2], [-262.7, -31.4], [-256, -31.4]] as const) { k.paint({ ...Q.line, vary: 0.05 }).push().move(x, Y + 0.014, z).lathe([[0.3, 0], [0.24, 0]], 12, 0, 0, 0, { caps: false }).pop(); k.paint(P.iron).cyl(0.11, 0.012, x, Y + 0.012, z, 10); k.push().move(x + 0.05, Y + 0.03, z).pitch(Math.PI / 2 - 0.18).torus(0.085, 0.011, 0, 0, 0, 12, 4).pop(); }
  // A drain with a lid that rocks.
  k.paint(P.iron).box(0.7, 0.02, 0.5, -262.4, Y, 11.2); k.paint(P.black); for (let i = 0; i < 6; i++) k.box(0.05, 0.004, 0.4, -262.65 + i * 0.1, Y + 0.02, 11.2);
}

function track(k: Kit) {
  const z0 = -60, z1 = 45, ground = Y - 0.13, X = (d: number) => TRACK + d;
  const cross = (z: number) => (z > -4.4 && z < 4.4) || (z > SLIP.z0 - 0.6 && z < SLIP.z1 + 0.6);
  const rows = threads(z0, z1, 3.6), bed = k.paint({ c: 0x857c70, m: M.ground, v: 8, vary: 0 }).wears.id, off = [-2.35, -1.75, -1.25, 1.25, 1.75, 2.35]; k.net(5, rows.length - 1, (r, c) => { const o = off[r], z = rows[c], n = patchy(X(o), z, 1.2), a = Math.abs(o); return { p: [X(o), a > 2 ? Y - 0.012 : a > 1.5 ? Y - 0.05 : ground, z], n: [a > 1.5 && a < 2 ? Math.sign(o) * -0.2 : 0, 1, 0], u: X(o), v: -z, worn: wornTo(bed, a > 2 ? 1 : a > 1.5 ? 0.35 + 0.6 * n : 0.04 + 0.5 * ease(0.5, 0.8, n)), c: shade(0x7a6f61, 0x8b8276, n) }; });
  for (let z = z0 + 0.3; z < z1; z += 0.72) if (!cross(z)) { const s = (hash(z, 7) - 0.5) * 0.1; k.paint({ ...P.pile, vary: 0.2 }).push().move(X(s), ground - 0.02, z).turn((hash(z, 3) - 0.5) * 0.06).box(2.45, 0.09, 0.23, 0, 0, 0, { bottom: true }).pop(); }
  // Rails: a foot, a web you cannot see, and a bright line where the wheels go.
  for (const s of [-0.72, 0.72]) for (let z = z0; z < z1; z += 10.5) { const e = Math.min(z1, z + 10.47); k.paint(tint(Q.rust, P.iron.c, 0.35)).box(0.13, 0.03, e - z, X(s), ground + 0.06, (z + e) / 2, { bottom: true }).box(0.062, 0.13, e - z, X(s), ground + 0.02, (z + e) / 2, { bottom: true, top: true }); k.paint(Q.bright).quad([X(s - 0.031), ground + 0.15, e], [X(s + 0.031), ground + 0.15, e], [X(s + 0.031), ground + 0.15, z], [X(s - 0.031), ground + 0.15, z]); }
  // Boards at the crossing. The middle ones are newer, because of the lorry.
  const top = Y + 0.004; for (const [a, b] of [[-1.92, -0.8], [-0.62, 0.62], [0.8, 1.92]] as const) k.paint(a > -1 && b < 1 ? P.pale : P.pier).boards(b - a, 8.8, X((a + b) / 2), top, 0, { board: 0.28, along: 'z', gap: 0.014, thick: 0.1 });
  for (const [a, b] of [[-1.92, -0.8], [-0.62, 0.62], [0.8, 1.92]] as const) for (let z = SLIP.z0 - 0.6; z < SLIP.z1; z += 3.05) k.paint({ ...tint(OUT.slab, 0x6e695f, hash(a, z) * 0.7), vary: 0.05 }).quad([X(a), top, Math.min(z + 3.03, SLIP.z1 + 0.6)], [X(b), top, Math.min(z + 3.03, SLIP.z1 + 0.6)], [X(b), top, z], [X(a), top, z]);
  for (let i = 0; i < 46; i++) { const z = z0 + k.rand() * (z1 - z0); if (cross(z)) continue; weed(k, X((k.rand() < 0.5 ? -1 : 1) * (1.15 + k.rand() * 0.8)), ground, z, 0.26 + k.rand() * 0.26, 5, k.rand() < 0.45 ? Q.weedDry : Q.weed); }
  // Two crossed boards on a post each side. Everyone here can hear a train.
  for (const [x, z, f] of [[X(2.45), 5.2, Math.PI / 2], [X(-2.5), -5.2, -Math.PI / 2]] as const) k.at(x, Y, z, f, k => { k.paint(P.white).box(0.1, 2.75, 0.1, 0, 0, 0); for (const r of [0.72, -0.72]) k.push().move(0, 2.4, r > 0 ? 0.06 : 0.085).roll(r).box(1.25, 0.17, 0.022, 0, -0.085, 0).pop(); k.paint(P.black); for (const r of [0.72, -0.72]) for (const e of [-0.42, 0.42]) k.push().move(0, 2.4, r > 0 ? 0.072 : 0.097).roll(r).box(0.2, 0.17, 0.003, e, -0.085, 0).pop(); k.solid(0.16, 0.16, 0, 0, 0, 2.7); });
}

/** Where the yard stops. Piling by the pier, and further off whatever the river has agreed to. */
function shore(k: Kit) {
  const wall = (z0: number, z1: number) => {
    const n = Math.round((z1 - z0) / 1.05); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n - 0.02, x = SHORE + (hash(i, z0) - 0.5) * 0.05; for (const [lo, hi, c] of [[-0.7, 0.42 + hash(i, 4) * 0.2, P.slime], [0.42 + hash(i, 4) * 0.2, Y - 0.05, P.pile]] as const) k.paint({ ...c, vary: 0.14 }).quad([x, lo, b], [x, lo, a], [x, hi, a], [x, hi, b]); }
    k.paint(P.timber).box(0.34, 0.24, z1 - z0, SHORE - 0.1, Y - 0.08, (z0 + z1) / 2).box(0.16, 0.26, z1 - z0, SHORE + 0.07, 1.05, (z0 + z1) / 2);
    for (let z = z0 + 1.2; z < z1; z += 3.1) { const lean = (hash(z, 2) - 0.5) * 0.1; k.paint(P.pile).tube([[SHORE + 0.26, -1, z], [SHORE + 0.24 + lean, Y + 0.32, z]], 0.13, 7); }
  };
  wall(SLIP.z1 + 0.3, -2.75); wall(2.75, 21);
  for (const z of [6.4, 13.6, -9.4]) { k.push().move(SHORE + 0.3, 1.15, z).turn(Math.PI / 2).paint({ ...P.rubber, vary: 0.15 }).torus(0.32, 0.12, 0, 0, 0, 14, 6); k.paint(P.rope); rod(k, [0, 0.3, 0], [0, 1.0, -0.16], 0.016); k.pop(); }
  k.at(SHORE + 0.12, 0, 10, Math.PI / 2, k => { k.paint(P.iron); for (const s of [-0.22, 0.22]) rod(k, [s, -0.6, 0.1], [s, Y + 0.75, 0.1], 0.02, 5); for (let y = -0.2; y < Y; y += 0.3) k.beam([-0.22, y, 0.1], [0.22, y, 0.1], 0.03); });
  // A soft bank, north and south.
  for (const [z0, z1] of [[-60, SLIP.z0 - 0.3], [21, 45]] as const) {
    const n = Math.round((z1 - z0) / 3), edge = (z: number, t: number): V3 => { const w = Math.sin(z * 0.7) * 0.5 + (hash(z, 6) - 0.5) * 0.9; return [SHORE - 1.4 + t * 4.4 + w * (t > 0.2 ? 1 : 0), t < 0.05 ? Y - 0.02 : Y - 0.12 - 2.5 * t * t - 0.35 * t, z]; };
    const rows = threads(z0, z1, 2.1), lawn = M.ground + 16 * 5, bank = M.ground + 16 * 12, strip = (paint: Paint, ts: readonly number[], put: (x: number, z: number, t: number) => { worn: number; c?: number; damp?: number }) => { k.paint(paint); k.net(ts.length - 1, rows.length - 1, (r, c) => { const p = edge(rows[c], ts[r]); return { p, n: [ts[r] * 1.1, 1, 0], u: p[0], v: -p[2], ...put(p[0], p[2], ts[r]) }; }); };
    strip(LAWN, [0, 0.12, 0.24, 0.36], (x, z, t) => { const bare = Math.max(thin(x, z), ease(0.06, 0.34, t + 0.2 * (patchy(x, z, 1.3) - 0.5)), t > 0.3 ? 1 : 0); return { worn: wornTo(lawn, bare), c: grassC(x, z, bare) }; }); strip({ ...SANDY, v: 12 }, [0.3, 0.46, 0.66, 0.86, 1.05], (x, z, t) => ({ worn: wornTo(bank, ease(0.34, 0.72, t + 0.22 * (patchy(x, z, 1.6) - 0.5)) * (t > 0.31 ? 1 : 0)), damp: 0.6 * ease(0.5, 0.9, t) }));
    for (let i = 0; i < n * 1.5; i++) { const z = z0 + k.rand() * (z1 - z0), t = 0.45 + k.rand() * 0.5, p = edge(z, t), s = 0.16 + k.rand() * 0.3; k.paint({ ...P.rock, vary: 0.2 }).push().move(p[0], p[1], z).turn(k.rand() * 3).roll(k.rand() * 0.5).ball(s * 1.3, s * 0.75, s, 0, 0, 0, 6, 4).pop(); }
    for (let i = 0; i < n * 2.6; i++) { const z = z0 + k.rand() * (z1 - z0), p = edge(z, 0.55 + k.rand() * 0.45); weed(k, p[0], p[1] - 0.1, z, 1.0 + k.rand() * 0.55, 6, P.reed); }
  }
}

function slip(k: Kit) {
  const { z0, z1, crest, end } = SLIP, w = z1 - z0, mid = (z0 + z1) / 2;
  for (let x = -247.58; x < crest; x += 2.49) for (let j = 0; j < 4; j++) k.paint({ ...tint(OUT.slab, 0x746e62, hash(x, j) * 0.7), vary: 0.04 }).quad([x + 0.01, Y, z0 + w * (j + 1) / 4 - 0.01], [x + 2.48, Y, z0 + w * (j + 1) / 4 - 0.01], [x + 2.48, Y, z0 + w * j / 4 + 0.01], [x + 0.01, Y, z0 + w * j / 4 + 0.01]);
  k.paint({ c: 0x34342c, m: OUT.slab.m }).quad([crest, Y - 0.06, z1], [end, slipAt(end) - 0.06, z1], [end, slipAt(end) - 0.06, z0], [crest, Y - 0.06, z0]);
  // Sleepers laid across the fall. The tide has its own ideas about paint.
  const n = 34, d = (end - crest) / n; for (let i = 0; i < n; i++) { const x = crest + d * i, y = slipAt(x), c = y < 0.28 ? P.slime : y < 0.75 ? tint(P.slime, P.pier.c, 0.45) : P.pier; for (const [a, b] of i % 2 ? [[z0, mid - 1.4], [mid - 1.38, z1]] : [[z0, mid + 1.7], [mid + 1.72, z1]]) k.paint({ ...c, vary: 0.15 }).quad([x + 0.012, y - 0.0, b], [x + d - 0.012, slipAt(x + d) + 0.014, b], [x + d - 0.012, slipAt(x + d) + 0.014, a], [x + 0.012, y, a]); }
  for (const z of [z0 - 0.14, z1 + 0.14]) { k.paint(P.concrete); k.beam([-247.5, Y + 0.02, z], [crest, Y + 0.02, z], 0.3, 0.24).beam([crest, Y + 0.02, z], [end, slipAt(end) + 0.05, z], 0.3, 0.24); k.paint(P.slime).quad(...(z < mid ? [[crest, -0.8, z + 0.0], [end, -0.8, z], [end, slipAt(end), z], [crest, Y, z]] : [[end, -0.8, z], [crest, -0.8, z], [crest, Y, z], [end, slipAt(end), z]]) as [V3, V3, V3, V3]); for (const x of [-237.6, -231.4]) k.paint(P.pile).tube([[x, -1.4, z + (z < mid ? -0.3 : 0.3)], [x, slipAt(x) + 1.35, z + (z < mid ? -0.3 : 0.3)]], 0.15, 8); }
  k.paint(P.iron); for (const s of [-1.25, 1.25]) { k.box(-242.6 + 271.4, 0.03, 0.07, (-271.4 - 242.6) / 2, Y + 0.002, mid + s, { bottom: true }); k.beam([crest, Y + 0.02, mid + s], [end, slipAt(end) + 0.03, mid + s], 0.07, 0.04); }
  k.paint(Q.bright); for (const s of [-1.25, 1.25]) { stripe(k, [-271.4, mid + s], [crest, mid + s], 0.035, Y + 0.0345); k.quad([crest, Y + 0.043, mid + s + 0.018], [-233, slipAt(-233) + 0.053, mid + s + 0.018], [-233, slipAt(-233) + 0.053, mid + s - 0.018], [crest, Y + 0.043, mid + s - 0.018]); }
  // The winch, its wire, and the trolley that goes down empty and comes up heavy.
  k.at(-261.6, Y, z0 - 2.3, 0, k => { k.paint(P.concrete).box(1.7, 0.16, 1.1); k.paint(P.teal).box(0.14, 0.75, 0.8, -0.55, 0.16, 0).box(0.14, 0.75, 0.8, 0.45, 0.16, 0); k.push().move(-0.48, 0.62, 0).roll(-Math.PI / 2); k.paint(P.rope).cyl(0.2, 0.86, 0, 0, 0, 12); k.paint(P.iron).cyl(0.31, 0.04, 0, 0, 0, 14).cyl(0.31, 0.04, 0, 0.86, 0, 14).cyl(0.05, 1.3, 0, -0.15, 0, 7).pop(); k.push().move(0.7, 0.62, 0).turn(Math.PI / 2).paint(P.iron).torus(0.3, 0.022, 0, 0, 0, 14, 5); for (let i = 0; i < 3; i++) k.push().roll(i * Math.PI / 3).box(0.6, 0.03, 0.02, 0, -0.015, 0).pop(); k.paint(P.pale); rod(k, [0.24, 0.17, 0], [0.24, 0.17, 0.17], 0.02, 6); k.pop(); k.paint(Q.wine).box(0.6, 0.5, 0.5, 1.2, 0, 0.1); k.solid(2.7, 1.1, 0.3, 0, 0, 1.1); });
  k.paint(P.iron).tube([[-261.6, Y + 0.7, z0 - 2.0], [-257, Y + 0.16, z0 - 0.7], [-251.6, Y + 0.05, z0 + 0.4], [-244.4, Y + 0.05, mid - 3.2]], 0.012, 4, false);
  k.at(-245.2, Y, mid - 3.3, 0.12, k => { k.paint(P.iron); for (const z of [-0.9, 0.9]) k.beam([-1.5, 0.34, z], [1.6, 0.34, z], 0.09, 0.12); for (const x of [-1.2, 0, 1.3]) k.beam([x, 0.34, -1.0], [x, 0.34, 1.0], 0.08, 0.1); k.paint(P.canvas); for (const x of [-1.2, 1.3]) for (const z of [-0.62, 0.62]) k.push().move(x, 0.4, z).box(0.16, 0.16, 0.46).pop(); for (const x of [-1.1, 1.2]) for (const z of [-1.08, 1.08]) k.push().move(x, 0.2, z).pitch(Math.PI / 2).move(0, -0.055, 0).paint(P.rubber).cyl(0.2, 0.11, 0, 0, 0, 12).pop(); k.solid(3.2, 2.2, 0, 0, 0, 0.6); });
  k.paint(P.iron); for (const z of [z0 - 0.75, z1 + 0.75]) k.lathe([[0.15, 0], [0.12, 0.08], [0.1, 0.3], [0.17, 0.38], [0.13, 0.46]], 10, -244.8, Y, z);
}

/** A steel plate links the concrete to the pier. Five strips of grip tape. */
function pierRoot(k: Kit) {
  const { start, length, endY } = APRON, z = LAND.yardPier.z + .1;
  k.paint(P.mud).quad([start, 1.42, z], [SHORE, 0.9, z], [SHORE, 0.9, -z], [start, 1.42, -z]); k.paint(P.concrete);
  for (const s of [-1, 1]) k.quad(...(s < 0 ? [[start, 0.6, -z], [SHORE, 0.6, -z], [SHORE, Y, -z], [start, Y, -z]] : [[SHORE, 0.6, z], [start, 0.6, z], [start, Y, z], [SHORE, Y, z]]) as [V3, V3, V3, V3]);
  k.quad([start, 0.9, z], [start, 0.9, -z], [start, Y, -z], [start, Y, z]); k.paint({ ...tint(OUT.slab, 0x746e62, 0.4), vary: 0.04 }); for (let i = 0; i < 2; i++) k.quad([TRACK + 1.92, Y, z * (i ? 1 : 0)], [start, Y, z * (i ? 1 : 0)], [start, Y, z * (i ? 0 : -1)], [TRACK + 1.92, Y, z * (i ? 0 : -1)]);
  const edge = LAND.yardPier.z, x = (t: number) => start + length * t, top = (t: number) => Y + (endY - Y) * t + .012;
  k.paint(Q.galv).quad([start, top(0), edge], [x(1), top(1), edge], [x(1), top(1), -edge], [start, top(0), -edge]);
  k.paint(P.black);
  for (let i = 0; i < 5; i++) {
    const a = (i + .5) / 5, b = a + .02 / length;
    k.quad([x(a), top(a) + .003, 1.7], [x(b), top(b) + .003, 1.7],
      [x(b), top(b) + .003, -1.55], [x(a), top(a) + .003, -1.55]);
  }
  k.floor(length, edge * 2, x(.5), Y, 0, endY);
}

/** Where an aeroplane is turned on the spot to find out how wrong its compass is. There are two norths. Both have been signed. */
function compass(k: Kit) {
  k.at(-262.7, Y + 0.0165, -6.4, 0, k => {
    const on = (deg: number, r: number): V2 => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r], old: Paint = { ...Q.line, vary: 0.12 }, white: Paint = { ...Q.chalk, vary: 0.05 };
    const word = (t: string, deg: number, r: number, h: number, w: number) => { const p = on(deg, r); k.push().move(p[0], 0, p[1]).turn((deg % 180 === 90 ? 180 - deg : -deg) * Math.PI / 180).pitch(-Math.PI / 2).letters(t, h, 0, 0, 0, { weight: w, hand: 0.05 }).pop(); };
    k.paint(old); for (let i = 0; i < 36; i++) if (hash(i, 31) > 0.13) stripe(k, on(i * 10 + 0.4, 3.1), on(i * 10 + 9.9, 3.1), 0.1, 0); for (let i = 0; i < 12; i++) stripe(k, on(i * 30 + 1, 0.8), on(i * 30 + 29.6, 0.8), 0.06, 0);
    for (let i = 0; i < 12; i++) stripe(k, on(i * 30, i % 3 ? 2.78 : 2.2), on(i * 30, 3.05), i % 3 ? 0.06 : 0.1, 0.0005); word('E', 90, 3.72, 0.36, 0.06); word('S', 180, 3.36, 0.36, 0.06); word('W', 270, 3.72, 0.36, 0.06); word('N', 0, 3.36, 0.36, 0.06); word('G', -8.5, 3.42, 0.17, 0.03);
    k.paint(white); stripe(k, on(191, 0.7), on(11, 3.24), 0.055, 0.001); stripe(k, on(7.6, 2.92), on(11, 3.26), 0.055, 0.001); stripe(k, on(14.4, 2.92), on(11, 3.26), 0.055, 0.001); word('N', 11, 3.38, 0.42, 0.055); word('L', 18, 3.46, 0.17, 0.028);
    k.anchor('yard.compass', 0, 0, 0);
  });
}

/** Belongs to one of the owners. The other one has been going to paint it. */
function dinghy(k: Kit) {
  k.at(-242.3, Y, -13.3, -0.25, k => {
    const st = [[-1.5, 0.47, 0.42], [-0.95, 0.6, 0.435], [-0.3, 0.66, 0.452], [0.4, 0.6, 0.47], [1.0, 0.38, 0.487], [1.5, 0.02, 0.5]] as const, B = 0.11, ring = ([x, w, h]: readonly [number, number, number]): V3[] => ([[-1, 0], [-1.02, 0.4], [-0.72, 0.82], [0, 1], [0.72, 0.82], [1.02, 0.4], [1, 0]] as const).map(([z, y]): V3 => [x, B + y * h, z * w]);
    const old: Paint = { c: 0x7f8a82, m: P.cream.m, vary: 0.05 }, fresh: Paint = { c: 0x3f7480, m: M.paint, vary: 0.02 }, side: Paint = { ...P.cream, c: 0xcfc4a8, vary: 0.05 };
    for (let i = 0; i < 5; i++) { const a = ring(st[i]), b = ring(st[i + 1]); k.paint(side).skin([a.slice(0, 2), b.slice(0, 2)], { closed: false }).skin([a.slice(5), b.slice(5)], { closed: false }); k.paint(i < 2 ? fresh : old).skin([a.slice(1, 6), b.slice(1, 6)], { closed: false }); }
    k.push().move(-1.5, 0, 0).turn(-Math.PI / 2); k.paint(P.timber); plate(k, [[-0.47, B], [0.47, B], [0.48, B + 0.16], [0.34, B + 0.33], [0, B + 0.42], [-0.34, B + 0.33], [-0.48, B + 0.16]]); k.paint(P.cream).push().move(0, B + 0.2, 0.006).roll(Math.PI).letters('LATER', 0.12, 0, 0, 0, { weight: 0.02 }).pop(); k.pop();
    k.paint(P.timber).beam([-1.5, B + 0.435, 0], [1.5, B + 0.515, 0], 0.04, 0.05); for (const x of [-0.95, 0.95]) k.paint(P.pile).box(0.14, B + 0.02, 1.5, x, 0, 0, { bottom: true });
    k.push().move(-0.62, 0, 0.98); tin(k, 0.085, 0.17, { c: 0x3f7480, m: M.metal }); k.pop(); k.solid(3.1, 1.35, 0, 0, 0, 0.62); k.anchor('yard.dinghy', -1.5, 0.35, 0);
  });
}

/** Monday's washing, on whatever day this is. */
function washing(k: Kit) {
  k.at(-266.8, Y, 30.3, 0.3845, k => {
    const L = 4.53, prop = 0.9, y = (x: number) => { const [a, b, p, q, s] = x < prop ? [-L, prop, 2.08, 2.2, 0.15] : [prop, L, 2.2, 2.08, 0.09], t = (x - a) / (b - a); return p + (q - p) * t - s * 4 * t * (1 - t); };
    k.paint(P.timber).beam([-L - 0.16, 0, 0], [-L - 0.02, 2.24, 0], 0.1, 0.1).beam([-L, 2.08, -0.4], [-L, 2.08, 0.4], 0.07, 0.07); k.paint(P.teal).beam([L + 0.14, 0, 0], [L + 0.02, 2.24, 0], 0.09, 0.09).beam([L, 2.08, -0.4], [L, 2.08, 0.4], 0.07, 0.07);
    k.paint(P.pale).beam([prop + 0.22, 0, -0.75], [prop, 2.24, 0.02], 0.045, 0.045); k.paint({ ...P.rope, wind: 0.36 }).tube([-L, -3, -1.5, -0.2, prop, 2.1, 3.3, L].map((x): V3 => [x, y(x), 0]), 0.009, 3, false);
    const cloth = (c: Paint, x: number, ...parts: [number, number][][]) => { const h = y(x); for (const [i, p] of parts.entries()) { const q = p.map(([a, b]): V3 => [x + a, h + b, 0.012 * (i % 3) - b * 0.05 * (i % 2 ? 1 : -1)]); k.paint({ ...c, wind: 0.36, vary: 0.07 }).sheet(q[0], q[1], q[2], q[3]); } k.paint({ ...P.pale, wind: 0.36 }); for (const s of [-1, 1]) { const a = s * Math.abs(parts[0][0][0]) * 0.8; k.sheet([x + a - 0.009, h - 0.045, 0.02], [x + a + 0.009, h - 0.045, 0.02], [x + a + 0.009, h + 0.035, 0.012], [x + a - 0.009, h + 0.035, 0.012]); } };
    /** A boiler suit by the shoulders, or by the ankles when s is negative. */
    const suit = (c: Paint, x: number, w: number, l: number, up: boolean) => { const T = 0.6 * l, F = 1.42 * l, v = (d: number) => up ? d - F : -d, m = (pts: [number, number][]) => pts.map(([a, d]): [number, number] => [a * w, v(d)]); const body = m([[-0.25, 0], [-0.21, T], [0.21, T], [0.25, 0]]), legs = [m([[-0.21, T], [-0.24, F], [-0.05, F], [0, T]]), m([[0, T], [0.07, F], [0.25, F], [0.21, T]])], arms = up ? [m([[-0.25, 0], [-0.25, -0.5], [-0.16, -0.5], [-0.12, 0.03]]), m([[0.12, 0.03], [0.2, -0.46], [0.29, -0.44], [0.25, 0]])] : [m([[-0.25, 0], [-0.4, 0.5], [-0.3, 0.53], [-0.23, 0.16]]), m([[0.23, 0.16], [0.27, 0.56], [0.37, 0.55], [0.25, 0]])]; cloth(c, x, ...(up ? [...legs, body, ...arms] : [body, ...legs, ...arms])); };
    suit(Q.blue, -3.35, 1, 0.98, false); suit({ ...Q.ochre, c: 0x958a63 }, -2.3, 1.25, 0.84, true); cloth(Q.linen, -1.35, [[-0.27, 0], [-0.33, -0.72], [0.33, -0.7], [0.27, 0]]); cloth({ ...P.white, m: Q.linen.m }, -0.45, [[-0.2, 0], [-0.21, -0.36], [0.21, -0.36], [0.2, 0]], [[-0.21, -0.36], [-0.22, -0.98], [-0.03, -1.0], [0, -0.36]], [[0, -0.36], [0.05, -0.99], [0.23, -0.96], [0.21, -0.36]]);
    suit(Q.sageCloth, 1.75, 0.86, 0.72, false); for (const [i, x] of [2.75, 3.08, 3.52].entries()) cloth([Q.denim, P.white, Q.sageCloth][i], x, [[-0.05, 0], [-0.05, -0.3], [0.05, -0.33], [0.05, 0]], [[-0.05, -0.26], [-0.03, -0.35], [0.17, -0.36], [0.15, -0.28]]);
    k.solid(9.1, 0.16, 0, 0, 0, 2.2); k.anchor('yard.washing', -2.3, 1.3, 0);
  });
}

const chalk: Paint = { ...Q.chalk, vary: 0.06 };
function marks(k: Kit) {
  // Someone's best hopscotch. The number seven has been moved to make it fair.
  k.at(-281.4, Y + 0.0145, 10.9, -0.06, k => {
    k.paint(chalk); const s = 0.44, line = (a: V2, b: V2) => { const e = () => (k.rand() - 0.5) * 0.03, m: V2 = [(a[0] + b[0]) / 2 + e(), (a[1] + b[1]) / 2 + e()]; stripe(k, [a[0] + e(), a[1] + e()], m, 0.024, 0); stripe(k, m, [b[0] + e(), b[1] + e()], 0.028, 0); };
    const box = (x: number, z: number, n: string) => { line([x, z], [x + s, z]); line([x + s, z], [x + s, z + s]); line([x + s, z + s], [x, z + s]); line([x, z + s], [x, z]); k.push().move(x + s / 2, 0, z + s / 2 + 0.11).turn(Math.PI / 2 * 0).pitch(-Math.PI / 2).letters(n, 0.2, 0, 0, 0, { weight: 0.026, hand: 0.1 }).pop(); };
    for (const [i, x, z] of [[1, 0, 0], [2, s, 0], [3, 2 * s, 0], [4, 3 * s, -s / 2], [5, 3 * s, s / 2], [6, 4 * s, 0], [7, 5 * s + 0.05, -s / 2], [8, 5 * s, s / 2]] as const) box(x, z, String(i));
    for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.43, b = a + 0.43; stripe(k, [6 * s + Math.cos(a) * 0.4, s / 2 + Math.sin(a) * 0.44], [6 * s + Math.cos(b) * 0.4, s / 2 + Math.sin(b) * 0.44], 0.026, 0); }
    k.paint(P.brass).cyl(0.03, 0.012, 3 * s + 0.15, 0, s * 0.92, 9); k.paint(chalk).box(0.05, 0.014, 0.014, -0.24, 0, 0.3);
    k.anchor('yard.hopscotch', 3 * s, 0, s / 2);
  });
  k.mark('yard.c0', -247.0, Y, 3.7, -Math.PI / 2 - 0.2).mark('yard.c1', -256.1, Y, -4.5, -1.2, 'lean').mark('yard.c2', -264.6, Y, 9.0, -0.5).mark('yard.c3', -270.6, Y, -6.2, 1.2).mark('yard.c4', -245.9, Y, -14.9, 1.75).mark('yard.c5', -276.4, Y, 10.6, -1.4).mark('yard.c6', -273.9, Y, 23.4, 1.1).mark('yard.c7', -261.6, Y, 2.9, 1.0);
  k.mark('slip.foot', -238, slipAt(-238), LAND.slipway.z, Math.PI / 2).mark('slip.head', -258, Y, -18, Math.PI / 2).anchor('slip.water', -232.4, 0.05, LAND.slipway.z).anchor('slip.wire', -246.8, Y + 0.2, LAND.slipway.z - 3.3);
}
void DOOR; void SIDE; void tyre;
