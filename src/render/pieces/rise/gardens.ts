// What the walls of the Rise are holding back: five gardens a side, the houses
// that own them, and the hill they were cut from.
import { KIND } from '../../land/kinds.ts';
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { myrtle } from '../grow.ts';
import { planted as sapling, ramp } from '../added.ts';
import { keptAt, living, type Kept } from '../kept.ts';
import { LAWN, SANDY, STRAW, ease, grassC, heap, off, patchy, spread, thin, threads, trail } from '../../land/spread.ts';
import { P } from '../palette.ts';
import { bar, bench, card, chimney, dip, door, gabled, HALF, hash, type Hole, lapped, lay, lerp, mix, panel, pitch, plain, post, railing, rod, steps, stroke, TAU, tint, trim, plate } from './bits.ts';
import { aerial, window_, type Life } from './facade.ts';
import { banana, hen, lump, oak, palm, pot, potted, reeds, seaGrape, spray, weed } from './green.ts';
import { BACK, HENS, OAK, OAK_TREE, LOTS, RISE, TURF, block, climbCuts, flat, hillAt, lot, riseAt, type Lot } from './plan.ts';
import { GATES } from './rise.ts';
import { TIN, bucket, chair, crate, stool, table, washing } from './things.ts';
import { side, type Box, type Side } from './rooms.ts';
import { goat } from './wild.ts';

const WHITE = tint(P.white, 0xd9d3c2), IRON = tint(P.iron9, 0x87918c), RED = tint(P.ironRed, 0x7d4b3b), SLATE = tint(P.slate, 0x565e5e), SHAKE = tint(P.shingle, 0x625a51);

export interface House { b: Box; y: number; eave: number; ridge: number; along: 'x' | 'z'; wall: Paint; roof: Paint; trim: Paint; foot?: number; plaster?: boolean; sheet?: number; stack?: V2; wins?: Partial<Record<Side, [number, number, Life][]>>; door?: { s: Side; at: number; paint: Paint }; over?: number; row?: number }
/** A house you will never go into, seen from across a wall. Honest on every side all the same. */
export function house(k: Kit, h: House) {
  const { b, y } = h, foot = h.foot ?? 0.5; k.ground(y - foot, 1.1, 0.6);
  for (const s of ['w', 'e', 'n', 's'] as const) side(k, b, s, y, false, (k, L) => {
    const o: Hole[] = (h.wins?.[s] ?? []).map(([u, v]) => ({ x: L * u - 0.46, y: v, w: 0.92, h: 1.35 })), d: Hole | null = h.door?.s === s ? { x: L * h.door.at - 0.46, y: 0, w: 0.92, h: 2.05 } : null, g = (h.along === 'x') === (s === 'w' || s === 'e') ? { gable: { at: L / 2, peak: h.ridge } } : {}, H = d ? [...o, d] : o, shade = s === 'e' || s === 'n' ? tint(h.wall, mix(h.wall.c, 0x2a2622, 0.06)) : h.wall;
    h.plaster ? plain(k, shade, L, -foot, h.eave, H, g) : lapped(k, shade, L, -foot, h.eave, H, { row: h.row ?? 0.24, run: 5, ...g }); if (!h.plaster) { k.paint(h.trim); bar(k, 0, 0.1, -foot, h.eave, 0, 0.045, 'bud'); bar(k, L - 0.1, L, -foot, h.eave, 0, 0.045, 'bud'); }
    o.forEach((q, i) => window_(k, q, { life: h.wins![s]![i][2], frame: h.trim, how: (['apart', 'net', 'half', 'left'] as const)[(i + s.charCodeAt(0)) % 4] })); if (d) { door(k, h.door!.paint, d, { z: -0.05 }); trim(k, h.trim, d, { sill: 0 }); }
  }); k.noGround(); gabled(k, h.roof, b.x0, b.x1, b.z0, b.z1, y + h.eave, y + h.ridge, h.along, { over: h.over ?? 0.36, rake: 0.3, barge: h.trim, sheet: h.sheet ?? 1.6, odd: tint(h.roof, mix(h.roof.c, 0xffffff, 0.1)), odds: 0.16 }); if (h.stack) chimney(k, h.stack[0], h.stack[1], y + h.eave - 0.2, y + h.ridge + 0.75, 0.56, 0.5, P.brick, 1);
}
/** What people plant by a gate and then have to look up at. */
export function tree(k: Kit, x: number, y: number, z: number, h: number, r: number, opt: { n?: number; leaves?: number; c?: number; seg?: number; fork?: number } = {}) {
  k.solid(0.36, 0.36, x + 0.05, z, y, 2.5, true); myrtle(k, x, y, z, { h: h * 1.08, r: r * 1.05, seed: Math.round(x * 13 + z * 7 + h * 100), leaf: mix(opt.c ?? 0x4d6238, 0x6f8a55, 0.4), fine: 0.62, stems: 4 });
}

/** Where a wall has a gate in it: the footway there, how many steps, and how far into the garden they go. */
const through = (l: Lot, [a, b]: V2) => { const y = riseAt((a + b) / 2) + 0.12, n = Math.max(1, Math.round(Math.abs(l.y - y) / 0.195)); return { y, n, h: (l.y - y) / n, deep: (n - 1) * 0.29 }; };
/** A garden gate on two hinges, or fewer. Hung at the origin, reaching along x, its face to +z. */
function leaf(k: Kit, w: number, h: number, kind: 'picket' | 'wire' | 'iron' | 'board', paint: Paint) {
  k.paint(paint); if (kind === 'iron') { for (const y of [0.12, h * 0.56, h - 0.1]) k.beam([0, y, 0], [w, y, 0], 0.016, 0.03); const n = Math.round(w / 0.14); for (let i = 0; i <= n; i++) rod(k, [w * i / n, 0.06, 0], [w * i / n, h + (i % 2 ? 0.06 : 0), 0], 0.009, 3); }
  else if (kind === 'wire') { for (const x of [0.03, w - 0.03]) k.beam([x, 0.04, 0], [x, h, 0], 0.05, 0.05); for (const y of [0.08, h * 0.5, h - 0.03]) k.beam([0.05, y, 0], [w - 0.05, y, 0], 0.045, 0.06); k.paint({ c: 0x6f7674, m: M.metal }); for (let i = 0; i < 6; i++) { const u = w * (0.06 + i * 0.16); rod(k, [u, 0.1, 0.02], [Math.min(w - 0.05, u + 0.3), h * 0.95, 0.02], 0.0035, 3); rod(k, [w - u, 0.1, 0.02], [Math.max(0.05, w - u - 0.3), h * 0.95, 0.02], 0.0035, 3); } }
  else { const n = Math.round(w / (kind === 'board' ? 0.17 : 0.135)); for (let i = 0; i < n; i++) { const a = w * i / n + 0.012, b = w * (i + 1) / n - (kind === 'board' ? 0.006 : 0.05), t = h + (kind === 'board' ? 0.02 * (i % 2) : 0.09 * Math.sin((i + 0.5) / n * Math.PI)); k.paint(paint).sheet([a, 0.06, 0.022], [b, 0.06, 0.022], [b, t, 0.022], [a, t, 0.022]); if (kind === 'picket') k.sheet([a, t, 0.022], [b, t, 0.022], [(a + b) / 2, t + 0.055, 0.022], [(a + b) / 2, t + 0.055, 0.022]); } k.paint(paint); for (const y of [0.2, h * 0.8]) k.beam([0, y, 0], [w, y, 0], 0.04, 0.075); k.beam([0.05, 0.24, 0], [w - 0.05, h * 0.78, 0], 0.03, 0.06); }
  k.paint(P.iron); for (const y of [0.2, h * 0.8]) k.box(0.2, 0.03, 0.012, 0.07, y - 0.015, 0.034);
}
const LEAF: Record<string, { kind: 'picket' | 'wire' | 'iron' | 'board'; h: number; paint: Paint }> = { jasmine: { kind: 'picket', h: 0.86, paint: tint(P.white, 0xd2ccba) }, hens: { kind: 'wire', h: 1.05, paint: tint(P.pier, 0x7d6b56) }, vane: { kind: 'iron', h: 0.95, paint: tint(P.iron, 0x37423f) }, top: { kind: 'board', h: 0.9, paint: tint(P.teal, 0x5a7774) } };
function gates(k: Kit) {
  for (const l of LOTS) for (const g of ['pump', 'dell', 'gus'].includes(l.id) ? [] : GATES[l.id]) {
    const s = l.side, z = s < 0 ? RISE.z0 : RISE.z1, { y, n, h, deep } = through(l, g), [a, b] = g, x = (a + b) / 2, at = (i: number) => z + s * i * 0.29, S: Paint = l.id === 'hens' ? tint(P.timber, 0x665443) : { c: 0x8f897c, m: M.stone, vary: 0.07 };
    const face = (u: number, v: number, lo: number, hi: number, q: number) => s < 0 ? k.quad([u, lo, q], [v, lo, q], [v, hi, q], [u, hi, q]) : k.quad([v, lo, q], [u, lo, q], [u, hi, q], [v, hi, q]);
    if (h > 0) for (let i = 0; i < n; i++) { k.paint(tint(S, 0x6e6a62)); face(a, b, y + i * h - 0.04, y + (i + 1) * h, at(i)); if (i < n - 1) { k.paint(S); lay(k, a, Math.min(at(i), at(i + 1)), b, Math.max(at(i), at(i + 1)), y + (i + 1) * h); } }
    else for (let i = 0; i < n - 1; i++) k.paint(S).box(b - a - 0.04, y + (i + 1) * h - l.y + 0.05, 0.29, x, l.y - 0.05, (at(i) + at(i + 1)) / 2, { bottom: true });
    if (deep > 0 && h > 0) { k.paint(tint(P.stone, 0x857d6e, { vary: 0.03 })); const [p, q] = [Math.min(z, at(n - 1)), Math.max(z, at(n - 1))]; k.quad([a, y - 0.05, q], [a, y - 0.05, p], [a, l.y, p], [a, l.y, q]).quad([b, y - 0.05, p], [b, y - 0.05, q], [b, l.y, q], [b, l.y, p]); }
    const f = LEAF[l.id]; if (f) block(k, a, z + s * 0.2, b, z + s * 0.2, y, 1.2, 0.1); if (f) k.at(s < 0 ? a + 0.02 : b - 0.02, y + 0.02, z + s * 0.12, s < 0 ? 0 : Math.PI, k => leaf(k, b - a - 0.06, f.h, f.kind, f.paint));
  }
  // The gate that has never shut. Its bottom hinge went, and it has been standing on its toe since.
  const [a] = GATES.grape[0], gy = riseAt(a + 0.5) + 0.12; k.at(a + 0.03, gy + 0.03, RISE.z1 + 0.16, 0, k => { k.turn(-0.95).roll(-0.075).move(0, 0.06, 0); leaf(k, 1.0, 0.88, 'picket', tint(P.river, 0x5a7468)); k.paint(P.rope); rod(k, [0.02, 0.62, -0.02], [-0.1, 0.7, 0.05], 0.008, 3); rod(k, [0.02, 0.58, 0.03], [-0.1, 0.66, -0.04], 0.008, 3); k.paint(P.brass).box(0.09, 0.05, 0.03, 0.95, 0.6, 0.04); });
}
/** A piece of somebody's garden. Hens leave nothing standing; everybody else has a way from the gate to the door, and walks it. */
function yard(k: Kit, l: Lot, x0: number, z0: number, x1: number, z1: number, y: (x: number, z: number) => number): void {
  const zf = l.side < 0 ? RISE.z0 : RISE.z1, zr = l.side < 0 ? BACK.n : BACK.s, gate = GATES[l.id][0], way: V2[] = gate ? [[(gate[0] + gate[1]) / 2, zf], [(gate[0] + gate[1]) / 2, zf + l.side * 2.6], [(l.x0 + l.x1) / 2, zf + l.side * 6], [(l.x0 + l.x1) / 2, zr]] : [[(l.x0 + l.x1) / 2, zf], [(l.x0 + l.x1) / 2, zr]];
  spread(k, LAWN, threads(x0, x1, 3, [l.x0, l.x1], [0, 0.7]), threads(z0, z1, 3.2, [zf, zr], [0, 0.7]), (x, z) => { const q = patchy(x, z, 1), hem = Math.min(x - l.x0, l.x1 - x, Math.abs(z - zf), Math.abs(z - zr)), bare = Math.max(l.id === 'hens' ? 0.72 + 0.3 * q : thin(x, z), 1 - ease(0, 0.2 + 0.7 * q, hem), 0.95 * (1 - ease(0.25, 0.8 + 0.5 * q, off(x, z, way)))); return { y: y(x, z), bare, c: grassC(x, z, bare) }; });
}
function lots(k: Kit) {
  for (const l of LOTS) {
    const s = l.side, zf = s < 0 ? RISE.z0 : RISE.z1, zr = s < 0 ? BACK.n : BACK.s; const m = (l.x0 + l.x1) / 2, up = GATES[l.id].map(g => ({ g, t: through(l, g) })).filter(q => q.t.h > 0 && q.t.deep > 0);
    if (l.id !== 'dell' && l.id !== 'pump') { const X = [...new Set([l.x0, m, l.x1, ...up.flatMap(q => q.g)])].sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i++) { const cut = up.find(q => q.g[0] < X[i] + 0.02 && q.g[1] > X[i + 1] - 0.02), z = cut ? zf + s * cut.t.deep : zf; yard(k, l, X[i], Math.min(z, zr), X[i + 1], Math.max(z, zr), () => l.y); } }
    // The street stands on earth where it is the higher of the two, and leans on it where it is not.
    if (l.id !== 'dell' && l.id !== 'pump') { const c = climbCuts(l.x0, l.x1); for (let i = 0; i + 1 < c.length; i++) { const [p, q] = [c[i], c[i + 1]], yp = riseAt(p) + 0.12, yq = riseAt(q) + 0.12; k.paint(tint(P.stone, 0x7b7466, { vary: 0.03 })); if (Math.max(yp, yq) > l.y + 0.02) { const g = zf + s * 0.02, lo = l.y - 0.06; s < 0 ? k.quad([q, lo, g], [p, lo, g], [p, Math.max(lo, yp), g], [q, Math.max(lo, yq), g]) : k.quad([p, lo, g], [q, lo, g], [q, Math.max(lo, yq), g], [p, Math.max(lo, yp), g]); } if (l.wall === 'timber' && Math.min(yp, yq) < l.y - 0.02) { k.paint(tint(P.dirt, 0x4f4436)); const g = zf + s * 0.05; k.quad([p, yp - 0.1, g], [q, yq - 0.1, g], [q, Math.max(l.y, yq), g], [p, Math.max(l.y, yp), g]); } } }
    // Where one garden stands above the next one down.
    const below = LOTS.find(o => o.side === s && Math.abs(o.x1 - l.x0) < 0.01), yb = below ? below.y : 2.08, W: Paint = l.wall === 'brick' ? tint(P.brick, 0x7c5446) : tint(P.stone, 0x857d6e, { vary: 0.03 }), zs = s < 0 ? [zr, zf] : [zf, zr]; k.paint(W); panel(k, [l.x0, yb - 0.15, zs[0]], [l.x0, yb - 0.15, zs[1]], [l.x0, l.y + 0.32, zs[1]], [l.x0, l.y + 0.32, zs[0]]); k.quad([l.x0 + 0.24, l.y - 0.05, zs[1]], [l.x0 + 0.24, l.y - 0.05, zs[0]], [l.x0 + 0.24, l.y + 0.32, zs[0]], [l.x0 + 0.24, l.y + 0.32, zs[1]]); k.paint(tint(P.stone, 0x9a9282)); const ze = [zs[0] + (s > 0 && l.id !== 'pump' ? 0.31 : 0), zs[1] - (s < 0 ? 0.31 : 0)]; if (l.id === 'pump') k.paint(W).quad([l.x0 + 0.24, yb - 0.15, zf], [l.x0, yb - 0.15, zf], [l.x0, l.y + 0.32, zf], [l.x0 + 0.24, l.y + 0.32, zf]).quad([l.x0 + 0.24, yb - 0.15, zf + 0.75], [l.x0 + 0.24, yb - 0.15, zf], [l.x0 + 0.24, l.y, zf], [l.x0 + 0.24, l.y, zf + 0.75]).paint(tint(P.stone, 0x9a9282)); for (let i = 0; i < 4; i++) { const a = lerp(ze[0], ze[1], i / 4), b = lerp(ze[0], ze[1], (i + 1) / 4) - 0.02; k.box(0.34, 0.07, b - a, l.x0 + 0.12, l.y + 0.32, (a + b) / 2); }
    // The far end: a fence going one way and the hill going the other.
    const zb = s < 0 ? BACK.n : BACK.s; for (const [a, b] of [[l.x0, m], [m, l.x1]]) { const ha = hillAt(a, zb), hb = hillAt(b, zb), lo = Math.min(l.y, ha, hb) - 0.3, top = Math.max(l.y, ha, hb) + 0.95; k.paint(tint(P.pier, l.x0 % 2 > 1 ? 0x6d5d4e : 0x7c6d5c)); const n = Math.round((b - a) / 0.56); for (let i = 0; i < n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, (i + 1) / n) - 0.03, t = top + (k.rand() - 0.5) * 0.14; if (k.rand() < 0.04) continue; k.paint(tint(P.pier, 0x74655a, { vary: 0.16 })).sheet([u, lo, zb], [v, lo, zb], [v, t, zb], [u, t, zb]); } }
  }
  const last = LOTS.find(l => l.id === 'vane')!; k.paint(tint(P.stone, 0x857d6e)); panel(k, [last.x1, last.y - 0.1, BACK.n], [last.x1, last.y - 0.1, RISE.z0], [last.x1, riseAt(last.x1) + 0.4, RISE.z0], [last.x1, hillAt(last.x1, BACK.n) + 0.4, BACK.n]); k.quad([last.x1 + 0.16, last.y, RISE.z0], [last.x1 + 0.16, last.y, BACK.n], [last.x1 + 0.16, hillAt(last.x1, BACK.n) + 0.4, BACK.n], [last.x1 + 0.16, riseAt(last.x1) + 0.4, RISE.z0]); k.paint(tint(P.stone, 0x9a9282)); k.quad([last.x1 - 0.03, riseAt(last.x1) + 0.4, RISE.z0], [last.x1 + 0.19, riseAt(last.x1) + 0.4, RISE.z0], [last.x1 + 0.19, hillAt(last.x1, BACK.n) + 0.4, BACK.n], [last.x1 - 0.03, hillAt(last.x1, BACK.n) + 0.4, BACK.n]);
  k.paint(tint(P.dirt, 0x5a4d3b)).quad([322.5, 11.6, RISE.z1], [322.5, 11.6, BACK.s], [322.5, hillAt(322.5, BACK.s) + 0.02, BACK.s], [322.5, hillAt(322.5, 4) + 0.02, RISE.z1]);
  // Dell's ground is a slope that gave up being level; the pump's is swept.
  const d = lot('dell'); for (const [a, b] of [[297, 301.2], [301.2, 303], [303, 304.9], [304.9, 309.6]]) yard(k, d, a, RISE.z1, b, BACK.s, (x, z) => z > 1.1 ? d.y : lerp(a > 300 && a < 304 ? riseAt(x) + 0.12 : d.y, d.y, (z - RISE.z1) / (1.1 - RISE.z1)));
}
/** The steps and the landing have the same door. The ground at the toe of the
 * ramp and the gate are level. Only the record can change the way up. */
function doorstep(k: Kit, x: number, y: number, z: number, face: number, drop: number, h: Kept | null, open: boolean) {
  const put = h?.a?.find(a => a[0] === 'ramp'), L = 12 * drop;
  if (put) {
    ramp(k, x, y + .02, z, face, drop, -1, put[1], L);
    if (open) k.at(x, y, z, face, k => {
      // A shoulder can't pass through the rail. Leave the last turn clear.
      railing(k, [-.685, 0, 1.16], [.68, 0, 1.16], tint(P.white, 0xd3cbb6), { h: .9, bal: .2, every: 2 });
      k.solid(L + 1.38, .07, -L / 2, 1.16, -drop, drop + .95);
      k.solid(.06, 1.16, .68, .60, -drop, drop + .95);
    });
  } else k.at(x, y - drop, z, face, k => {
    const steps = Math.ceil(drop / .18);
    for (let i = 0; i < steps; i++) {
      const d = i ? .32 : .76, h = drop * (1 - i / steps), mid = i ? .76 + .32 * (i - .5) : .38;
      k.paint(tint(P.brick, 0x856054)).box(1.28, h - .018, d, 0, 0, mid);
      k.paint(tint(P.stone, 0xb9ad96)).box(1.36, .034, d + .034, 0, h - .034, mid);
      if (open) k.floor(1.36, d + .02, 0, h, mid);
    }
  });
}
/** 73 Cooper's Rise. The house sits back from the low spot in the wall,
 * with the big oak to the west and the rain barrel under the lowest elbow. */
function underTheOak(k: Kit, h: Kept | null) {
  const b = OAK, oy = lot('oak').y, y = oy + b.step, z = b.z0, door = b.door;
  const blue = tint(P.teal, b.wall), cream = tint(P.cream, 0xe5dbc4), plum = tint(P.river, 0x523e39);
  living(k, h, b.wall, k => {
    house(k, { b, y, eave: b.eave, ridge: b.ridge, along: 'z', wall: blue, roof: IRON, trim: cream, row: .16, stack: [295.6, 9.8],
      wins: { n: [[.20, .71, 'dark'], [.49, .71, 'lit']], w: [[.36, .74, 'lit'], [.79, .74, 'dark']], e: [[.28, .72, 'lit']], s: [[.46, .71, 'dark']] },
      door: { s: 'n', at: (b.x1 - door) / (b.x1 - b.x0), paint: plum } });
    k.at(door, y, z, Math.PI, k => {
      // A tin hood, hung from two mismatched brackets.
      pitch(k, tint(P.iron9, 0x756e63), [-.89, 2.22, .94], [.89, 2.22, .94], [.89, 2.49, 0], [-.89, 2.49, 0], { sheet: .62, under: cream });
      for (const s of [-.73, .73]) {
        k.paint(cream).box(.05, .63, .08, s, 1.84, .08).beam([s, 1.91, .10], [s, 2.22, .78], .045, .065);
        k.paint(plum).box(.085, .06, .96, s, 2.16, .48);
      }
      // The cheap enamel number and the two screws that outlasted the paint.
      k.at(-.84, 1.54, .1, 0, k => {
        k.paint(tint(P.navy, 0x203e4a)).box(.35, .205, .028, 0, -.04, 0);
        k.paint(cream).letters('73', .126, 0, 0, .017, { weight: .017 });
        for (const x of [-.145, .145]) k.paint(P.brass).box(.013, .013, .008, x, .057, .018);
      });
      k.paint(P.brass).box(.06, .075, .03, -.84, 1.15, .068);
    });
    k.paint(TIN);
    const pipeX = b.x1 + .32, drain = z + .74, lip = y + b.eave - .167;
    k.beam([pipeX, lip, z - .25], [pipeX, lip, b.z1 + .27], .118, .078);
    k.tube([[pipeX, lip, drain + .33], [b.x1 + .09, oy + 2.39, drain + .33], [b.x1 + .09, oy + .94, drain + .33], [pipeX, oy + .82, drain]], .038, 7);
    k.paint(tint(P.pier, 0x6a5541)).lathe([[.24, 0], [.29, .37], [.244, .75]], 14, pipeX, oy, drain);
    for (const v of [.12, .60]) k.paint(TIN).cyl(.282, .046, pipeX, oy + v, drain, 14);
    k.paint(tint(P.iron, 0x2f3935)).cyl(.233, .009, pipeX, oy + .751, drain, 14);
  });
  const [tx, tz] = [OAK_TREE.x, OAK_TREE.z];
  heap(k, STRAW, tx, tz, 2.3, 3.6, { y: () => oy, lift: .016, mid: .095, seed: 4 });
  oak(k, tx, oy, tz, { r: 6.3, rz: 5.4, h: 5.6, dome: 2.3, trunk: .62, seed: 6843, shift: [-.4, -1.1], moss: 1, lean: [-.2, -.3],
    keep: (x, z, y) => z > .9 && (x < 290.1 || z < 4.7 || y > 13.7) });
  // The plank and swing were here long before the last coat of paint.
  k.paint(P.timber).box(1.86, .06, .32, 289.55, oy + .4, 4.92);
  for (const x of [288.86, 290.24]) k.paint(P.stone).box(.28, .4, .26, x, oy, 4.92, { bottom: true });
  k.paint(tint(P.pier, 0x554535)).tube([[tx - .12, oy + 2.65, tz], [288.26, oy + 3.46, 5.21], [288.88, oy + 3.96, 3.25], [289.1, oy + 4.2, 1.67]], t => .22 - t * .178, 7);
  for (const q of [2.70, 3.15]) {
    const u = (3.25 - q) / 1.58;
    k.paint(P.rope); rod(k, [288.88 + .22 * u, oy + 3.96 + .24 * u, q], [288.93, oy + .62, q], .012, 4);
  }
  k.paint(P.deck).box(.23, .038, .6, 288.93, oy + .60, 2.92);
  // Crushed shells run in at the break in the wall, fork toward the step,
  // and widen on the right where the rain barrel is.
  const path: V2[] = [[294.39, -.45], [294.40, .48], [294.6, 1.36], [294.62, 2.38], [295.07, 3.4], [295.68, 4.05], [295.91, 5.28]];
  trail(k, SANDY, path, .58, { y: () => oy, lift: .023, seed: 73 });
  for (let i = 0; i < 5; i++) {
    const x = 294.13 - .57 * i, z = 2.84 + .42 * i;
    k.at(x, oy + .012, z, -.6 + .12 * k.rand(), k => k.paint(tint(P.stone, 0x9d9687)).box(.56, .026, .62, 0, 0, 0));
  }
  for (const [x, z, r] of [[290.76, 5.32, .19], [290.47, 5.16, .12]] as const) pot(k, x, oy, z, r, r * 1.5);
  potted(k, 290.76, oy + .27, 5.32, 'geranium', 1.5);
  for (const [x, z] of [[293, .28], [292.7, .41], [295.71, .22], [291.2, .1], [290.23, 4.92], [296.64, 4.16]]) weed(k, x, oy, z, .32, 6);
  flat(k, 286.45, RISE.z1, 296.97, 5.88, oy);
  block(k, 286.35, RISE.z1, 286.35, z, oy, 1.2);
  block(k, 296.97, RISE.z1, 296.97, z, oy, 1.2);
  block(k, 286.35, z, 296.97, z, oy, 2.3);
  k.solid(1.87, .34, 289.55, 4.92, oy, .47).solid(.25, .62, 288.93, 2.92, oy, 1.8);
  const tree = h?.a?.find(a => a[0] === 'tree');
  if (tree) sapling(k, 291.78, oy, .96, tree[2] ?? '', tree[1], 73);
  doorstep(k, door, y, z, Math.PI, b.step, h, true);
}
/** Across the Rise, behind the hens. A low roof with one long wall to the path. */
function behindTheHens(k: Kit, h: Kept | null) {
  const b = HENS, ground = lot('hens').y, y = ground + b.step;
  living(k, h, b.wall, k => house(k, { b, y, eave: b.eave, ridge: b.ridge, along: 'x', wall: tint(P.cream, b.wall), roof: RED, trim: WHITE, row: .20, stack: [292.15, -19.15],
    wins: { s: [[.17, .72, 'lit'], [.45, .72, 'dark']], w: [[.40, .69, 'dark']], n: [[.32, .72, 'lit']], e: [[.23, .71, 'dark'], [.67, .71, 'lit']] },
    door: { s: 's', at: (b.door - b.x0) / (b.x1 - b.x0), paint: tint(P.river, 0x435e50) } }));
  k.paint(tint(P.river, 0x344b42)).box(.34, .20, .04, b.door - .83, y + 1.50, b.z1 + .03);
  k.paint(WHITE).letters('36', .124, b.door - .83, y + 1.54, b.z1 + .052, { weight: .016 });
  bucket(k, 298.09, ground, -15.68);
  const tree = h?.a?.find(a => a[0] === 'tree');
  if (tree) sapling(k, 300.8, ground, -18.05, tree[2] ?? '', tree[1], 36);
  doorstep(k, b.door, y, b.z1, 0, b.step, h, false);
}

function planted(k: Kit, at: Told) {
  // Limes, and a shed kept for the sake of its door.
  for (const [x, z] of [[264.4, -10.4], [267.2, -12.6], [264.0, -14.6]] as const) { tree(k, x, 4.55, z, 2.0, 1.1, { n: 3, leaves: 20, c: 0x4c6a3a }); for (let i = 0; i < 7; i++) { const a = i * 0.9 + x, q = 0.85 + 0.2 * k.rand(); k.paint({ c: i % 3 ? 0x9aa84a : 0xc0b24e, m: M.paint, vary: 0.08 }).lathe([[0.004, -0.045], [0.045, 0], [0.004, 0.045]], 5, x + Math.cos(a) * q, 4.55 + 1.15 + 0.35 * k.rand(), z + Math.sin(a) * q, { caps: false }); } }
  house(k, { b: { x0: 263.0, x1: 265.8, z0: -20.6, z1: -18.0 }, y: 4.6, eave: 2.0, ridge: 2.9, along: 'x', wall: tint(P.pier, 0x7d6a56), roof: RED, trim: P.pale, foot: 0.1, door: { s: 's', at: 0.5, paint: tint(P.teal, 0x4f7f84) }, over: 0.2 });
  // The only flat wall on the hill, and what the sign on it is for.
  k.at(269.585, 4.55, -11.15, -HALF, k => { const CHALK: Paint = { c: 0xcfc9b8, m: M.paper, vary: 0.05 }; k.paint(CHALK); stroke(k, [-1.62, 0.02], [-1.59, 1.4], 0.04); stroke(k, [1.6, 0.03], [1.63, 1.37], 0.036); stroke(k, [-1.6, 1.4], [0.1, 1.38], 0.045); stroke(k, [0.08, 1.375], [1.64, 1.36], 0.03); for (let g = 0; g < 2; g++) { for (let i = 0; i < 4; i++) stroke(k, [1.84 + g * 0.3 + i * 0.05, 0.86], [1.85 + g * 0.3 + i * 0.05, 1.08 - 0.01 * i], 0.014); stroke(k, [1.8 + g * 0.3, 0.92], [2.05 + g * 0.3, 1.03], 0.014); } stroke(k, [2.46, 0.87], [2.47, 1.08], 0.014); k.letters('LAST GOAL WINS', 0.1, 2.42, 0.62, 0.001, { weight: 0.012, hand: 0.09 });
    k.push().move(0.12, 0, 0.012).roll(-0.05); k.paint(tint(P.white, 0xd4cdb9, { m: M.paint })); bar(k, -0.52, 0.5, 0.62, 1.1, 0, 0.016, 'bd'); k.paint(tint(P.navy, 0x2c3f52)); k.letters('NO BALL', 0.15, 0, 0.9, 0.018, { weight: 0.028, track: 0.28 }).letters('GAMES', 0.15, 0, 0.7, 0.018, { weight: 0.028, track: 0.28 }); k.pop();
    for (const [x, y, r] of [[-0.26, 0.98, 0.1], [0.42, 0.72, 0.095], [0.05, 1.2, 0.1], [-0.72, 0.84, 0.1], [0.92, 1.14, 0.09], [-1.1, 1.18, 0.1], [0.3, 0.38, 0.1]] as const) { k.paint({ c: 0x6d5f4d, m: M.paper, vary: 0.1 }); plate(k, Array.from({ length: 7 }, (_, i): V2 => [x + Math.cos(i / 7 * TAU) * r * (0.8 + k.rand() * 0.3), y + Math.sin(i / 7 * TAU) * r * (0.8 + k.rand() * 0.3)]), 0.031); } });
  // Jasmine Holding, two storeys of somebody's careful years.
  const jy = lot('jasmine').y; living(k, at('riseMid.0'), 0xd8c79d, k => house(k, { b: { x0: 267.6 + 2.3, x1: 277.0, z0: -20.4, z1: -13.4 }, y: jy + 0.45, eave: 2.75, ridge: 4.55, along: 'x', wall: tint(P.cream, 0xd8c79d), roof: IRON, trim: tint(P.river, 0x3f5e55), stack: [275.4, -17.6], wins: { w: [[0.3, 0.7, 'lit'], [0.72, 0.7, 'dark']], s: [[0.2, 0.7, 'dark'], [0.8, 0.7, 'lit']], e: [[0.5, 0.7, 'lit']] }, door: { s: 's', at: 0.5, paint: tint(P.oxblood, 0x6e4e3d) } }));
  k.at(273.45, jy, -13.4, 0, k => { k.paint(P.deck).box(4.6, 0.42, 1.5, 0, 0, 0.75); pitch(k, IRON, [-2.6, 2.75, 1.75], [2.6, 2.75, 1.75], [2.6, 3.25, 0], [-2.6, 3.25, 0], { sheet: 1.7, under: tint(P.sky, 0x9fbdb6) }); for (const x of [-2.2, 0, 2.2]) post(k, x, 0.42, 2.72, 1.42, tint(P.river, 0x3f5e55), 0.1); railing(k, [-2.2, 0.42, 1.42], [-0.6, 0.42, 1.42], WHITE, { h: 0.8, bal: 0.2, ends: false, every: 9 }); railing(k, [0.6, 0.42, 1.42], [2.2, 0.42, 1.42], WHITE, { h: 0.8, bal: 0.2, ends: false, every: 9 }); k.at(0, 0, 1.5, 0, k => steps(k, 1.1, 0.42, 3, 0.26, P.deck, { floor: false })); k.at(1.4, 0.42, 0.7, 0.3, k => chair(k, P.teal)); });
  k.paint(tint(P.stone, 0x8a8374)); for (let i = 0; i < 4; i++) lay(k, 270.68 + i * 0.62, -9.75 - i * 0.55, 271.3 + i * 0.62, -9.33 - i * 0.55, jy + 0.015); banana(k, 268.5, 4.55, -9.0, 2.5, 7);
  k.at(270.9, jy, -10.3, 0, k => { k.paint(P.pale); for (const x of [0, 2.2]) k.box(0.05, 1.5, 0.05, x, 0, 0); k.beam([0, 1.45, 0], [2.2, 1.45, 0], 0.04); for (let i = 0; i < 5; i++) { const x = 0.2 + i * 0.45; k.paint(P.pale); rod(k, [x, 0, 0.1], [x, 1.45, 0], 0.01, 3); for (let j = 0; j < 5; j++) { const a = j * 2 + i; k.paint(j % 2 ? P.leaf : P.leafDark); const c = Math.cos(a) * 0.16, s = Math.sin(a) * 0.16, h = 0.25 + j * 0.26; k.sheet([x, h, 0.05], [x + c * 0.5 - s * 0.3, h + 0.06, 0.05 + s * 0.5], [x + c, h + 0.02, 0.05 + s], [x + c * 0.5 + s * 0.3, h - 0.05, 0.05 + s * 0.4]); } } });
  // Behind Gus: a line, a butt, and things that came up by themselves.
  const gy = lot('gus').y; k.at(289.0, gy, -13.4, 0, k => { k.paint(tint(P.steel, 0x7f8c8b)).cyl(0.36, 1.0, 0, 0, 0, 10).paint(P.pier).box(0.85, 0.05, 0.85, 0, 1.0, 0); }); palm(k, 278.6, gy, -19.8, 5.4, [-0.5, -0.4], 13, 5); washing(k, [278.4, gy + 2.0, -13.6], [278.4, gy + 1.95, -18.6], [{ what: 'towel', c: 0xc8a86a }, { what: 'shirt', c: 0x7d8c8a }, { what: 'gap' }, { what: 'sheet', c: 0xd5cdb8 }], { sag: 0.1 }); k.paint(P.pier).box(0.09, 2.1, 0.09, 278.4, gy, -13.5).box(0.09, 2.1, 0.09, 278.4, gy, -18.7); for (let i = 0; i < 9; i++) weed(k, 278 + k.rand() * 11, gy, -7.9 - k.rand() * 1.4, 0.22 + k.rand() * 0.2, 4); for (const [x, t] of [[284.6, 'aloe'], [286.0, 'geranium'], [287.4, 'fern'], [282.6, 'marigold']] as const) { potted(k, x, gy, -8.5, t, 1.5); k.solid(0.3, 0.3, x, -8.5, gy, 0.6, true); }
  // Hens. A shed on legs, a door the size of a hen, a perch with a view of the river.
  const hy = lot('hens').y; k.at(293.2, hy, -13.2, 0.12, k => { k.paint(P.pier); for (const x of [-0.8, 0.8]) for (const z of [-0.5, 0.5]) k.box(0.09, 0.7, 0.09, x, 0, z); k.push().move(0, 0.65, 0); const C = tint(P.mustard, 0xb39a5a); k.paint(C).box(1.8, 0.95, 1.2, 0, 0, 0); k.paint(P.black); card(k, -0.5, 0.05, -0.18, 0.45, 0.605); k.paint(P.pale); card(k, -0.52, 0.48, -0.16, 0.86, 0.615); card(k, 0.2, 0.35, 0.65, 0.7, 0.607); pitch(k, RED, [-1.1, 0.9, 0.85], [1.1, 0.9, 0.85], [1.1, 1.25, -0.8], [-1.1, 1.25, -0.8], { sheet: 1.1, thick: 0.04 }); k.pop(); k.paint(P.pale).push().move(-0.34, 0.68, 0.6).pitch(0.72); k.box(0.26, 0.03, 1.05, 0, -0.02, 0.5); for (let i = 0; i < 5; i++) k.box(0.26, 0.02, 0.02, 0, 0.01, 0.15 + i * 0.18); k.pop(); });
  for (const [x, z, a, c] of [[294.6, -11.4, 0.6, 0x8a4f2c], [291.7, -10.7, 2.4, 0xd2c6b0], [296.4, -9.9, 4.1, 0x5a4a40]] as const) k.at(x, hy, z, a, k => hen(k, c)); k.paint(P.pier); for (let i = 0; i < 7; i++) k.box(0.07, 1.35, 0.07, 290.2 + i * 1.15, hy, -9.0 - (i % 2) * 0.03, { bottom: true }); k.paint({ c: 0x6f7674, m: M.metal }); for (const h of [0.08, 0.7, 1.28]) k.beam([290.2, hy + h, -9.0], [297.1, hy + h, -9.0], 0.014); for (let i = 0; i < 30; i++) { const x = 290.2 + i * 0.23; rod(k, [x, hy, -9.0], [x + 0.35, hy + 1.28, -9.0], 0.004, 3); }
  k.paint(tint(P.dirt, 0x5c4a36, { v: 0 })); for (let i = 0; i < 4; i++) k.box(0.75, 0.13, 4.2, 299.0 + i * 1.35, hy, -13.4, { bottom: true }); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const x = 299.0 + i * 1.35, z = -15.2 + j * 0.72; if (i === 2) potted(k, x, hy + 0.1, z, 'tomato', 0.75); else { k.paint(tint(P.leaf, [0x6d8a4a, 0x55703c, 0, 0x7f925e][i])); for (let q = 0; q < 3; q++) { const a = q * 2.1 + j; k.sheet([x, hy + 0.12, z], [x + Math.cos(a) * 0.13 - Math.sin(a) * 0.08, hy + 0.24, z + Math.sin(a) * 0.13 + Math.cos(a) * 0.08], [x + Math.cos(a) * 0.24, hy + 0.2, z + Math.sin(a) * 0.24], [x + Math.cos(a) * 0.13 + Math.sin(a) * 0.08, hy + 0.24, z + Math.sin(a) * 0.13 - Math.cos(a) * 0.08]); } } }
  k.at(303.7, hy, -15.0, 0.2, k => { k.paint(P.timber).beam([0, 0, 0], [0, 1.6, 0], 0.05).beam([-0.55, 1.2, 0], [0.55, 1.24, 0], 0.04); k.paint(tint(P.canvas, 0x7f8f94)).sheet([-0.55, 0.7, 0.03], [0.55, 0.7, 0.03], [0.55, 1.28, 0.02], [-0.55, 1.28, 0.02]); k.paint(TIN).lathe([[0.13, 0], [0.12, 0.2], [0.001, 0.22]], 8, 0, 1.5, 0); }); k.at(300.3, hy, -9.6, 0, k => bucket(k, 0, 0, 0, TIN)); banana(k, 303.6, hy, -10.4, 2.2, 6);
  // The house with the weather on top of it.
  const vy = lot('vane').y; living(k, at('vane'), 0x8f9f86, k => house(k, { b: { x0: 307.4, x1: 316.2, z0: -20.2, z1: -13.2 }, y: vy + 0.55, eave: 2.7, ridge: 4.4, along: 'x', wall: tint(P.sage, 0x8f9f86), roof: SHAKE, sheet: 9, trim: WHITE, stack: [309.6, -16.0], wins: { w: [[0.5, 0.7, 'lit']], s: [[0.16, 0.7, 'dark'], [0.44, 0.7, 'lit'], [0.86, 0.7, 'dim']], e: [[0.4, 0.7, 'lit']] }, door: { s: 's', at: 0.66, paint: tint(P.mustard, 0xa98343) } })); more(k, at('vane'), { door: [313.2, vy + 0.55, -13.2, 0, 0.55, -1], tree: [310.2, vy, -9.6] }); k.at(313.0, vy + 0.55 + 4.4, -16.7, 0, k => { k.paint(P.iron); rod(k, [0, 0, 0], [0, 1.25, 0], 0.014, 4); rod(k, [-0.3, 0.7, 0], [0.3, 0.7, 0], 0.009, 3); rod(k, [0, 0.7, -0.3], [0, 0.7, 0.3], 0.009, 3); k.at(0, 1.05, 0, 0.35, k => { k.paint(tint(P.brass, 0x8f7038)); const F: V2[] = [[-0.42, 0.02], [-0.2, -0.1], [0.12, -0.1], [0.36, 0.02], [0.12, 0.13], [-0.18, 0.12]]; dip(k).fan(F.map(([x, y]): V3 => [x, y, 0.006])); k.fan(F.map(([x, y]): V3 => [x, y, -0.006]), true); k.sheet([-0.42, 0.02, 0], [-0.6, -0.12, 0], [-0.52, 0.02, 0], [-0.6, 0.16, 0]); }); });
  k.at(314.3, vy, -12.0, 0, k => { k.paint(P.concrete); for (let i = 0; i < 3; i++) k.box(1.2, 0.55 - i * 0.18, 0.32, -0.9 - 0.4, 0, -1.0 + i * 0.3 + 0.0); }); tree(k, 306.0, vy, -10.3, 3.6, 1.5, { n: 4, leaves: 20, c: 0x55663a }); aerial(k, 308.4, vy + 4.6, -17.6, 1.4, 0.9);
  // South side: a yellow cottage behind the sea grape.
  const py = lot('grape').y; living(k, at('riseMid.1'), 0xc0a264, k => house(k, { b: { x0: 277.0, x1: 284.0, z0: 4.4, z1: 11.0 }, y: py + 0.45, eave: 2.55, ridge: 4.1, along: 'x', wall: tint(P.mustard, 0xc0a264), roof: RED, trim: WHITE, stack: [282.8, 8.2], wins: { w: [[0.3, 0.7, 'dark'], [0.72, 0.7, 'lit']], n: [[0.2, 0.7, 'lit'], [0.8, 0.7, 'dark']], e: [[0.6, 0.7, 'lit']], s: [[0.5, 0.7, 'dark']] }, door: { s: 'n', at: 0.5, paint: tint(P.river, 0x35564f) } })); k.at(280.5, py, 4.4, Math.PI, k => { k.paint(P.concrete).box(1.4, 0.4, 0.5, 0, 0, 0.25).box(1.4, 0.2, 0.35, 0, 0, 0.66); k.at(1.7, 0, 0.7, -0.4, k => { chair(k, tint(P.white, 0xc2bba8)); }); }); for (let i = 0; i < 4; i++) k.paint(tint(P.stone, 0x8a8374)).box(0.55, 0.03, 0.4, 284.8 - i * 0.95, py, 0.7 + i * 0.75);
  washing(k, [284.4, py + 2.1, 4.2], [286.0 + 0.1, py + 2.0, 11.6], [{ what: 'shirt', c: 0xb0806a }, { what: 'towel', c: 0x8fa39a }, { what: 'sheet', c: 0xd9cda9 }, { what: 'vest', c: 0xd8d2c0 }], { sag: 0.12 }); k.paint(P.pier).box(0.09, 2.2, 0.09, 284.35, py, 4.15).box(0.09, 2.2, 0.09, 286.1, py, 11.65);
  k.seeded(3611, k => behindTheHens(k, at('hens')));
  k.seeded(7311, k => underTheOak(k, at('oak')));
  // Up top: a flat-roofed box that somebody got permission for.
  const ty = lot('top').y; living(k, at('top'), 0xb58474, k => house(k, { b: { x0: 312.6, x1: 320.0, z0: 4.2, z1: 10.8 }, y: ty + 0.4, eave: 2.6, ridge: 4.0, along: 'z', wall: tint(P.rose, 0xb58474), plaster: true, roof: SLATE, sheet: 9, trim: tint(P.cream, 0xddd0b2), stack: [318.8, 9.0], wins: { w: [[0.5, 0.7, 'lit']], n: [[0.2, 0.7, 'dark'], [0.78, 0.7, 'lit']], e: [[0.5, 0.7, 'lit']] }, door: { s: 'n', at: 0.5, paint: tint(P.navy, 0x34485a) } })); more(k, at('top'), { door: [316.3, ty + 0.4, 4.2, Math.PI, 0.4, 1], tree: [320.6, ty, 1.6] }); seaGrape(k, 311.0, ty, 2.4, 1.8, 1.0, 26); palm(k, 321.4, ty, 9.6, 6.2, [0.7, 0.3], 12, 5); k.at(318.8, ty, 2.0, 0.4, k => { table(k, 0.8, 0.8, 0.7, P.pier, P.pier); k.at(0.75, 0, 0.1, -HALF, k => stool(k, P.pale)); }); pot(k, 317.3, ty, 3.8, 0.17, 0.25); potted(k, 317.3, ty + 0.23, 3.8, 'geranium', 1.4);
  // Nell's yard, which is mostly bicycle.
  const ny = lot('nell').y; k.at(264.6, ny, 5.6, 0.3, k => { k.paint(P.pier); for (const [x, z] of [[-1.1, -0.8], [1.1, -0.8], [-1.1, 0.8], [1.1, 0.8]]) k.box(0.08, 1.9 + (z < 0 ? 0.35 : 0), 0.08, x, 0, z); pitch(k, IRON, [-1.35, 1.86, 1.05], [1.35, 1.86, 1.05], [1.35, 2.3, -1.05], [-1.35, 2.3, -1.05], { sheet: 1.35, thick: 0.03 }); k.at(0, 0, 0, 0, k => table(k, 1.6, 0.6, 0.85, P.timber, P.timber)); for (const [x, h, c] of [[-0.5, 0.16, 0x7a5a3a], [-0.2, 0.22, 0x4d6a70], [0.35, 0.12, 0x8a4a3c]] as const) k.paint({ c, m: M.paint }).cyl(0.06, h, x, 0.85, 0, 7); }); for (const [x, z, s] of [[262.6, 1.2, 1.3], [266.4, 2.2, 1.5], [266.6, 9.8, 1.7]] as const) potted(k, x, ny, z, 'fern', s); seaGrape(k, 263.2, ny, 10.6, 1.8, 0.9, 30);
}

/** Ground from the backs of the gardens out to where the trees take over. */
function hill(k: Kit) {
  const xs = [...TURF.x], sheet = (X: number[], Z: number[]) => spread(k, LAWN, X, Z, (x, z) => { const bare = Math.max(thin(x, z), 0.8 * (1 - ease(0, 2.5, x - 264)), 0.95 * (1 - ease(0.8, 2.4, off(x, z, WAY)))); return { y: hillAt(x, z), bare, c: grassC(x, z, bare) }; });
  sheet(xs, [-150, -128, -110, -94, -80, -68, -57, -48, -40, -33, -27, BACK.n]); sheet(xs, [...TURF.south]); sheet(xs.filter(x => x >= 319), [BACK.n, -17, -13, -10, RISE.z0]); sheet([322.5, 325, 331], [RISE.z1, 4, 8, BACK.s]); sheet(xs.filter(x => x >= 331), [RISE.z0, -5, -2.5, RISE.z1, 4, 8, BACK.s]);
  // The flat ground behind Front Street, and the bank it was dug out of.
  for (const [a, b] of [[-92, -60], [-34.3, RISE.z0], [RISE.z1, 45.6], [48.6, 96]]) spread(k, LAWN, threads(253, 264.1, 2.6, [253, 264.1], [0, 0.7]), threads(a, b, 2.6, [a, b], [0, 0.8]), (x, z) => { const q = patchy(x, z, 1.1), bare = Math.max(thin(x, z), 1 - ease(0, 0.2 + 1.1 * q, Math.min(264.1 - x, z > -60.01 && z < 62 ? x - 253 : 9)), 1 - ease(0, 0.4 + 1.5 * q, Math.min(Math.abs(z - 45.6), Math.abs(z - 48.6))), 0.75 * ease(0.45, 0.7, patchy(x, z, 2.3))); return { y: 2.07 + 0.03 * (1 - bare), bare, c: grassC(x, z, bare) }; }); for (const [a, b] of [[-60, -40], [-40, BACK.n], [BACK.s, 24], [24, 43]]) { const ya = hillAt(264, a) + 0.25, yb = hillAt(264, b) + 0.25; k.paint(tint(P.stone, 0x827a6b, { vary: 0.03 })); panel(k, [264.05, 2.0, a], [264.05, 2.0, b], [264.05, yb, b], [264.05, ya, a]); }
  k.paint(tint(P.stone, 0x827a6b)); panel(k, [262.2, 2.0, RISE.z0 - 0.3], [262.2, 2.0, BACK.n + 0.0], [262.2, 4.6, BACK.n], [262.2, 4.6, RISE.z0 - 0.3]); k.paint(tint(P.dirt, 0x71634f));
}
/** Where the station road leaves the hill. */
const WAY: readonly V2[] = [[342, -3.4], [349, -2.6], [358, -4.2], [370, -8.2], [386, -11], [404, -10.4], [426, -8.6]];
/** The way out the back: two ruts to the station road, a fence that is only posts now, and the goat. */
function back(k: Kit) {
  for (const s of [-1, 1]) trail(k, SANDY, WAY.map(([x, z], i): V2 => { const [a, b] = [WAY[Math.max(0, i - 1)], WAY[Math.min(WAY.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * s * 0.76, z + (b[0] - a[0]) / l * s * 0.76]; }), 0.34, { step: 2.6, y: hillAt, lift: 0.04, dim: 0.84, seed: 2 + s });
  k.paint(tint(P.pier, 0x857a68, { vary: 0.1 })); for (const [x, z, r] of [[346.2, 0.4, 0.05], [350.6, 0.6, -0.1], [355.4, -0.6, 0.16], [360.3, -2.2, -0.04], [365.5, -4.0, 0.34], [371.0, -5.6, 0.06]] as const) k.at(x, hillAt(x, z) - 0.05, z, x, k => { k.roll(r).box(0.11, 1.15, 0.09, 0, 0, 0, { bottom: true }); });
  k.at(351.6, hillAt(351.6, 3.2) - 0.03, 3.2, Math.PI - 0.5, goat);
}
/** Trees where nobody has cut them: x, z, height, reach, and which green. */
export const GROVE: readonly (readonly [number, number, number, number, number])[] = [[266, -40, 6.5, 2.6, 0], [280, -27, 6, 2.4, 1], [296, -26, 7, 2.8, 0], [312, -29, 6.6, 2.7, 2], [322, -24, 6, 2.4, 1], [277, -46, 7, 3, 2], [294, -50, 7.5, 3.2, 0], [316, -48, 7, 3, 1], [334, -36, 7, 3, 2], [266, 32, 6, 2.5, 1], [279, 17.5, 5.8, 2.3, 0], [295, 16.5, 6, 2.4, 2], [312, 17, 6.4, 2.6, 1], [326, 17, 6, 2.5, 0], [297, 38, 7, 3, 2], [312, 41, 7.4, 3.1, 0], [276, 43, 6.6, 2.7, 1], [334, 33, 7, 3, 2], [346, 14, 6.5, 2.7, 0], [350, -28, 6.8, 2.8, 1], [272, 62, 6, 2.6, 0], [271, 78, 6.5, 2.8, 2], [269, -66, 6.5, 2.8, 1], [262, -72, 5.8, 2.5, 0], [259, -82, 6.2, 2.7, 2], [272, -84, 7, 3, 1]];
/** One of them. An old dune: pines on top of it, oaks in the lee, and what the birds have sown between. It is the same tree for somebody under it and for somebody across the river (far.ts). */
export function dune(k: Kit, i: number): void {
  const [x, z, h, r] = GROVE[i], [kind, high] = i % 3 === 2 ? [i % 2 ? KIND.laurel : KIND.water, h * 0.42 + r * 0.9 + 2.4] : i % 3 === 1 ? [[KIND.pine, KIND.tall, KIND.short][i % 9 % 3], h * 2.45] : [i % 2 ? KIND.myrtle : KIND.wax, h * 1.24]; k.plant(kind, x, hillAt(x, z) - 0.1, z, high, { wide: hash(i, 3) < 0.5 ? -1 : 1, tint: hash(i, 5), deep: 0.1 });
}
function beyond(k: Kit, at: Told) { let n = 2;
  const put = (x: number, z: number, w: number, d: number, o: Partial<House> & { wall: Paint; roof: Paint }) => { const y = Math.min(hillAt(x, z), hillAt(x + w, z), hillAt(x, z + d), hillAt(x + w, z + d)) + 0.55, told = at(`riseMid.${n++}`); living(k, told, o.wall.c, k => house(k, { b: { x0: x, x1: x + w, z0: z, z1: z + d }, y, eave: 2.6, ridge: 4.1, along: 'x', trim: WHITE, foot: 1.6, row: 0.42, over: 0.3, sheet: 3, ...o })); const t = told?.a?.find(a => a[0] === 'tree'); if (t) sapling(k, x - 2.2, hillAt(x - 2.2, z + d + 1.6), z + d + 1.6, t[2] ?? '', t[1], n * 7); };
  put(268, -32, 7.5, 6, { wall: tint(P.cream, 0xcdbf9d), roof: RED, wins: { w: [[0.3, 0.7, 'lit'], [0.7, 0.7, 'dark']], s: [[0.5, 0.7, 'dark']] }, stack: [274, -29.5] }); put(287, -34, 7, 6.5, { wall: tint(P.teal, 0x5f7f80), roof: IRON, wins: { w: [[0.5, 0.7, 'lit']], s: [[0.3, 0.7, 'dark'], [0.75, 0.7, 'lit']] }, stack: [288.6, -30] }); put(302, -40, 8, 6.5, { wall: tint(P.white, 0xc9c3b2), roof: SHAKE, sheet: 9, along: 'z', wins: { w: [[0.5, 0.7, 'dark']], s: [[0.5, 0.7, 'lit']], e: [[0.4, 0.7, 'lit']] } });
  put(269, 21, 7, 6.4, { wall: tint(P.sage, 0x84947c), roof: IRON, wins: { w: [[0.3, 0.7, 'lit'], [0.7, 0.7, 'dark']], n: [[0.5, 0.7, 'lit']] }, stack: [274.6, 24] }); put(284, 26, 7.4, 6, { wall: tint(P.rose, 0xa87868), roof: SLATE, sheet: 9, wins: { w: [[0.5, 0.7, 'lit']], n: [[0.4, 0.7, 'dark']] } }); put(301, 20, 7, 6.5, { wall: tint(P.cream, 0xd5c6a0), roof: RED, along: 'z', wins: { w: [[0.5, 0.7, 'dark']], n: [[0.5, 0.7, 'lit']], e: [[0.6, 0.7, 'lit']] }, stack: [306.5, 24] }); put(316, 24, 7.5, 6, { wall: tint(P.sky, 0x8399a2), roof: SHAKE, sheet: 9, wins: { w: [[0.5, 0.7, 'lit']], n: [[0.6, 0.7, 'lit']] } });
  // Trees where nobody has cut them.
  GROVE.forEach(([x, z], i) => { const y = hillAt(x, z); k.solid(0.5, 0.5, x, z, y, 2.5, true); dune(k, i); });
  for (const [x, z] of [[256.6, -66], [255.2, -73], [257.4, -78], [254.6, -84.5], [257, -90]] as const) seaGrape(k, x, 2.05, z, 1.6, 0.9, 9); for (let i = 0; i < 16; i++) reeds(k, 254 + k.rand() * 8, 2.0, -92 + k.rand() * 8, 1.3, 5, 0.5);
}
/** Level ground people may stray onto, and the edges they may not. */
function footing(k: Kit) { flat(k, 278.0, -13, 289.4, RISE.z0, lot('gus').y); const d = lot('dell'); flat(k, 297.3, 1.05, 309.4, 5.3, d.y); flat(k, 304.9, 0, 309.4, 1.1, d.y); flat(k, 297.3, 0, 301.2, 1.1, d.y); block(k, 297.2, RISE.z1, 297.2, 12, d.y, 2); block(k, 309.5, RISE.z1, 309.5, 12, d.y, 2.6);
  // The yellow cottage has a gate that will not shut, so people come in.
  const g = lot('grape'); flat(k, 276.4, RISE.z1, 285.9, 3.9, g.y); block(k, 276.0, RISE.z1, 276.0, 4.4, g.y, 1.4); block(k, 276, 4.1, 286.2, 4.1, g.y, 2); block(k, 286.3, RISE.z1, 286.3, 4.4, g.y, 1.4); k.solid(3.4, 1.5, 279.0, 0.85, g.y, 1.4); }

type Told = (id: string) => Kept | null;
/** What the people in a house have put up: `door` is where it is, which way it looks, how far down the ground is and to which side there is room. */
function more(k: Kit, h: Kept | null, o: { door: readonly [number, number, number, number, number, 1 | -1]; tree: V3 }) {
  const has = (what: string) => h?.a?.find(a => a[0] === what), r = has('ramp'), t = has('tree'), [x, y, z, ry, drop, side] = o.door; if (r) ramp(k, x, y, z, ry, drop, side, r[1]); if (t) sapling(k, ...o.tree, t[2] ?? '', t[1], Math.round(x));
}
export function riseGardens(opt?: Readonly<Record<string, unknown>>): Mesh { const k = bench(4411), at: Told = id => keptAt(opt, id); lots(k); gates(k); planted(k, at); footing(k); return k.build(); }
export function riseHill(opt?: Readonly<Record<string, unknown>>): Mesh { const k = bench(4412); hill(k); back(k); beyond(k, id => keptAt(opt, id)); return k.build(); }
