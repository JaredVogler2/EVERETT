// What the river has put down and what people have put in it. A spit called
// PLEASE LET ME DRIVE, a channel anybody could follow, and a boat for one and a half.
import { CHANNEL, LAND } from '../../../core/places.ts';
import { Kit, M, weld, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { GREEN, bush, loblolly, tuft as grass } from '../grow.ts';
import { LAWN, clamp as held, ease, grassC, patchy, shade, thin, wornTo } from '../../land/spread.ts';
import { P } from '../palette.ts';
import { NORTH, profile, SOUTH } from '../concert.ts';
import { edges } from '../water/edges.ts';
import { bench, dip, HALF, hash, lerp, lit, rod, TAU, tint } from './bits.ts';
import { PROPS } from '../../props/index.ts';
import { num } from './plan.ts';
import { bucket, crate } from './things.ts';

type Opt = Record<string, string | number | boolean>;
const SOAKED: Paint = { c: 0x4d443a, m: M.wood, vary: 0.1 }, SILVER: Paint = { c: 0x857b6b, m: M.wood, vary: 0.1 }, POT = [0xd8c7a0, 0x3f6a63, 0xc58a35, 0x7d8f98, 0x8a4a3c];
/** A hull with its bow to +X. t runs stern to stem. Returns the sheer, for whatever sits on it. */
export function hull(k: Kit, L: number, B: number, o: { free: number; bow: number; draft: number; n: number; skin: Paint; boot?: Paint; inside?: Paint; rail?: Paint; stern?: number; deck?: Paint }) {
  const b = (t: number) => B / 2 * (t < 0.45 ? lerp(o.stern ?? 0.66, 1, Math.sin(t / 0.45 * HALF)) : Math.max(0.012, Math.cos((t - 0.45) / 0.55 * HALF) ** 0.72)), s = (t: number) => o.free + (o.bow - o.free) * Math.max(0, (t - 0.35) / 0.65) ** 2 + 0.12 * o.free * (1 - t) ** 3, d = (t: number) => -o.draft + (o.draft + o.free * 0.5) * Math.max(0, (t - 0.72) / 0.28) ** 2, X = (t: number) => (t - 0.5) * L + (t > 0.98 ? 0.02 * L : 0);
  const ring = (t: number, i: number): V3[] => { const w = Math.max(0.006, b(t) - i), g = s(t), q = d(t) + i * 0.8, h = g - q; return ([[1, 1], [0.95, 0.5], [0.74, 0.16], [0, 0], [-0.74, 0.16], [-0.95, 0.5], [-1, 1]] as const).map(([u, v]): V3 => [X(t) - (i && t > 0.9 ? i : 0), q + h * v, w * u]); }, at = Array.from({ length: o.n + 1 }, (_, i) => i / o.n), outer = at.map(t => ring(t, 0));
  k.paint(o.skin).skin(outer, { closed: false, paint: o.boot ? (_r, p) => p > 1 && p < 5 ? o.boot : o.skin : undefined }); dip(k).fan([...outer[0]].reverse());
  if (o.inside) { const inner = at.map(t => ring(t, 0.03)); k.paint(o.inside).skin(inner.map(r => [...r].reverse()), { closed: false }); dip(k).fan(inner[0]); k.paint(o.rail ?? o.skin); for (let i = 0; i < o.n; i++) for (const e of [0, 6]) { const p = outer[i][e], q = outer[i + 1][e], v = inner[i + 1][e], w = inner[i][e]; e ? k.quad(q, p, w, v) : k.quad(p, q, v, w); } k.quad(outer[0][6], outer[0][0], inner[0][0], inner[0][6]); }
  if (o.deck) { k.paint(o.deck); for (let i = 0; i < o.n; i++) { const p = outer[i], q = outer[i + 1]; k.quad(p[0], q[0], q[6], p[6]); } }
  return { b, s, X };
}

// ---- the rowboat
/** One thwart to pull from and a bench to be looked at from. Water comes to y 0. */
export function rowboat(opt?: Opt): Mesh {
  const k = bench(4810), GREEN = tint(P.river, 0x3f5f52, { m: M.wood, vary: 0.05 }), IN: Paint = { c: 0xb3a582, m: M.wood, vary: 0.09 }, WOOD: Paint = { c: 0x957853, m: M.wood, vary: 0.1 }, L = 3.5, H = hull(k, L, 1.34, { free: 0.45, bow: 0.68, draft: 0.13, n: 9, skin: GREEN, boot: { c: 0x4d4038, m: M.wood, vary: 0.05 }, inside: IN, rail: WOOD });
  // One plank is newer than the others, and the paint knows.
  k.paint(tint(GREEN, 0x55776a)); for (const s of [1, -1]) for (let i = 2; i < 5; i++) { const t = i / 9, u = (i + 1) / 9, e = 0.004, y = (q: number, f: number) => lerp(-0.13, H.s(q), f), w = (q: number, f: number) => H.b(q) * lerp(0.95, 1, (f - 0.5) * 2) + e; const a: V3 = [H.X(t), y(t, 0.6), s * w(t, 0.6)], b: V3 = [H.X(u), y(u, 0.6), s * w(u, 0.6)], c: V3 = [H.X(u), y(u, 0.84), s * w(u, 0.84)], d: V3 = [H.X(t), y(t, 0.84), s * w(t, 0.84)]; if (s > 0) k.quad(a, b, c, d); }
  k.paint(WOOD); for (const [x, w, y, d] of [[0.16, 1.2, 0.31, 0.24], [-1.36, 0.94, 0.33, 0.5], [1.08, 0.82, 0.36, 0.22]] as const) k.box(d, 0.03, w, x, y - 0.03, 0); k.paint({ c: 0x77694f, m: M.wood, vary: 0.06 }); for (let i = 0; i < 9; i++) { const a = i / 9, b = (i + 1) / 9, p = (t: number, q: number): V3 => [H.X(t) - (t > 0.95 ? 0.12 : 0), 0.035, q * Math.max(0.02, H.b(t) * 0.79 - 0.03)]; k.quad(p(a, 1), p(b, 1), p(b, -1), p(a, -1)); } k.paint(SILVER); for (const z of [-0.26, -0.09, 0.08, 0.25]) k.box(2.35, 0.018, 0.14, -0.12 + z * 0.2, 0.036, z, { bottom: true }); k.paint(tint(WOOD, 0x7a5f40)); for (const t of [0.24, 0.4, 0.56, 0.72]) for (const s of [-1, 1]) k.beam([H.X(t), 0.03, s * H.b(t) * 0.76], [H.X(t), H.s(t) - 0.05, s * (H.b(t) - 0.045)], 0.03, 0.02);
  k.paint(P.brass); for (const s of [-1, 1]) { const z = s * (H.b(0.44) - 0.015); k.box(0.05, 0.05, 0.035, -0.16, 0.44, z); k.push().move(-0.16, 0.53, z).turn(HALF).torus(0.032, 0.008, 0, 0, 0, 8, 4, 4.6).pop(); }
  if (opt?.oars !== 'none') for (const s of [-1, 1]) { const out = opt?.oars !== 'in', a: V3 = out ? [-0.42, 0.62, s * 0.16] : [-1.1, 0.35, s * 0.3], b: V3 = out ? [0.36, 0.0, s * 2.28] : [1.3, 0.43, s * 0.24], m: V3 = [lerp(a[0], b[0], 0.74), lerp(a[1], b[1], 0.74), lerp(a[2], b[2], 0.74)]; k.paint({ c: 0xb7976a, m: M.wood, vary: 0.06 }).tube([a, m], 0.021, 6).paint(tint(P.white, 0xd2c9b2)); const dx = b[0] - m[0], dz = b[2] - m[2], l = Math.hypot(dx, dz), nx = -dz / l * 0.065, nz = dx / l * 0.065; k.sheet([m[0] - nx * 0.4, m[1], m[2] - nz * 0.4], [m[0] + nx * 0.4, m[1], m[2] + nz * 0.4], [b[0] + nx, b[1], b[2] + nz], [b[0] - nx, b[1], b[2] - nz]); k.paint({ c: 0x6b4d36, m: M.cloth }).tube([[lerp(a[0], b[0], 0.23), lerp(a[1], b[1], 0.23), lerp(a[2], b[2], 0.23)], [lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3), lerp(a[2], b[2], 0.3)]], 0.029, 6); }
  bucket(k, -0.62, 0.054, -0.3, tint(P.steel, 0x8e9a98), 0.1, 0.17); k.paint(P.rope); for (let i = 0; i < 2; i++) k.push().move(1.36, 0.14 + i * 0.028, 0.02 * i).pitch(HALF).torus(0.12 - 0.025 * i, 0.017, 0, 0, 0, 9, 4).pop(); k.tube([[1.4, 0.2, 0.05], [1.6, 0.55, 0.03], [1.77, 0.6, 0], [1.83, 0.42, 0], [1.8, 0.12, 0.02]], 0.011, 4, false); k.paint(P.iron).push().move(1.79, 0.52, 0).torus(0.034, 0.009, 0, 0, 0, 8, 4).pop(); k.push().move(H.X(0) - 0.004, 0.25, 0).turn(-HALF).paint(tint(P.white, 0xd9d0b8)).letters('RATHER', 0.085, 0, 0, 0.004, { weight: 0.016, track: 0.25 }).pop();
  k.floor(2.4, 0.66, -0.2, 0.055, 0).zone('rowboat', 3.4, 1.5, 1.3, 0, 0.05, 0, 1, 'wood'); k.mark('row.oars', 0.16, 0.055, 0, -HALF, 'sit', 0.255).mark('row.stern', -1.3, 0.055, 0, HALF, 'sit', 0.275).mark('row.bow', 1.02, 0.055, 0, -HALF, 'sit', 0.305); k.anchor('row.pocket', -1.18, 0.72, 0.14).anchor('row.oarL', -0.42, 0.62, 0.16).anchor('row.oarR', -0.42, 0.62, -0.16).anchor('row.painter', 1.8, 0.52, 0); return k.build();
}

// ---- the spit
const S = LAND.spit;
// Keep the cases behind the standing pair. From Dell's stool, even in
// portrait the seated players' faces then clear June's and Bix's shoulders.
const MIKE: V2 = [5.57, 30.34], REED: V2 = [6.44, 30.41], BRUSHES: V2 = [4.87, 30.06], TUBA: V2 = [7.13, 30.06];
const CHAIR: V2 = [2.3, 31.9], TIN: V2 = [8.95, 32.55];
const COIL: V2 = [5.29, 31.47], SHOES: V2 = [6.14, 29.42];
// Give the bell of Osric's tuba and Cass's elbow room at the sides of a
// portrait frame. The crate follows the stool so the sticks still reach.
const STOOL = 34.12, SLANT = .34, LIFT = .082;

/** Where to come back for the band. Blue and bone for the feet, like the
 * pole they take soundings with. The lower line will go under first. */
function landingLine(k: Kit) {
  k.at(6.17, 0, 12.6, .18, k => {
    k.paint(SOAKED).box(.16, 2.24, .16, 0, -.28, 0).solid(.16, .16, 0, 0, -.28, 2.24);
    for (let i = 1; i <= 5; i++) {
      const y = .3048 * i;
      k.paint(tint(P.white, i % 2 ? 0xddd2b5 : 0x305464)).box(.135, .303, .015, 0, y, .087);
      k.paint(P.iron).box(.053, .019, .01, -.041, y + .15, .098);
    }
    k.paint(P.iron).box(.183, .036, .176, 0, 1.861, 0).torus(.052, .012, .096, .826, .072, 8, 4);
    k.paint(SILVER).cyl(.1, 1.22, .8, -.34, -.1, 7, .082).solid(.2, .2, .8, -.1, -.34, 1.22, true);
    k.paint({ c: 0xb79d71, m: M.rope, vary: .09 });
    k.tube([[.08, .79, .07], [.19, .71, .08], [.38, .58, .066], [.53, .56, .048], [.71, .64, .01], [.8, .736, 0]], .019, 4, false);
    k.at(.8, .735, -.1, 0, k => { k.pitch(HALF); for (const z of [0, .036]) k.torus(.1, .019, 0, 0, z, 8, 4); });
    k.tube([[.89, .7, -.04], [.92, .59, -.03], [.91, .44, -.012], [.95, .26, .07]], .017, 4, false);
  });
}

// Two possible seats, one in each turn to the banks.
function fishBox(k: Kit) {
  crate(k, .5, .46, .4, { c: 0x8a7c62, m: M.wood, vary: .1 }, 'over');
  for (const x of [-.19, .19]) {
    k.paint(tint(P.iron, 0x444c50)).box(.025, .42, .008, x, .021, .203);
    for (const y of [.053, .411]) k.paint(P.steel).box(.01, .01, .009, x, y, .21);
  }
  k.paint(P.rope).tube([[-.112, .4, .2], [-.081, .349, .222], [.004, .322, .232], [.08, .344, .225], [.112, .4, .2]], .012, 4, false);
}

/** Someone has sewn a pad to the lid. Leave the bail down for Thea. */
function pianoSeat(k: Kit) {
  const side = (p: Paint, profile: V2[]) => k.paint(p).lathe(profile, 12, 0, 0, 0, { caps: false });
  side(tint(P.steel, 0x768484, { vary: .06 }), [[.166, -.025], [.17, .032], [.19, .29], [.194, .43]]);
  side(tint(P.iron, 0x51514a), [[.174, -.025], [.176, .019], [.171, .028]]);
  side(tint(P.white, 0x9f8850), [[.176, .087], [.179, .113]]);
  side(P.steel, [[.192, .408], [.203, .414], [.203, .441], [.187, .447]]);
  k.paint(tint(P.canvas, 0xa28c6c, { wind: 0 })).lathe([[.184, .441], [.205, .45], [.205, .467], [.18, .48], [.072, .485], [.051, .48]], 12);
  k.at(0, .462, 0, 0, k => { k.pitch(HALF).paint(P.rope).torus(.205, .004, 0, 0, 0, 14, 3); });
  for (const x of [-.194, .194]) k.paint(P.iron).box(.027, .056, .042, x, .302, 0);
  k.paint(P.steel).tube(Array.from({ length: 13 }, (_, i): V3 => {
    const a = Math.PI * i / 12; return [.206 * Math.cos(a), .33 - .106 * Math.sin(a), .214 * Math.sin(a)];
  }), .005, 4, false);
  rod(k.paint(SILVER), [-.06, .226, .211], [.06, .226, .211], .015);
}

// The sand holds water where they have trampled it. The boxes, the plank
// of shoes and the bucket also shut out some of the sky. Keep this in the
// ground itself so the river can cover it without a second layer of paint.
function pressed(x: number, z: number) {
  const shade = (a: number, b: number, w: number, d: number) => Math.exp(-(((x - a) / w) ** 2 + ((z - b) / d) ** 2));
  const feet = (a: number, b: number) => .28 * shade(a, b, .39, .29) + .3 * (shade(a - .13, b, .112, .17) + shade(a + .13, b, .112, .17));
  const boxes = shade(...BRUSHES, .33, .34) + shade(...TUBA, .32, .34) + shade(5.86, 28.92, .35, .32)
    + shade(4.9, 32.36, .34, .33) + shade(7.1, 32.36, .34, .33) + shade(5.26, 31.12, .2, .19);
  const plank = shade(SHOES[0], SHOES[1] - Math.tan(SLANT) * (x - SHOES[0]), .85, .25);
  const coil = shade(...COIL, .235, .21) + .35 * shade(COIL[0] + .1, COIL[1] - .19, .14, .17);
  const seats = shade(...CHAIR, .36, .35) + shade(...TIN, .33, .32);
  return Math.min(.76, feet(MIKE[0], MIKE[1] + .08) + feet(REED[0], REED[1] + .08) + (boxes + seats) * .72 + plank * .55 + coil * .55);
}
/** More corners on the two middle strips. Keep the shoreline and the
 * shape of the pools exactly as they are on other visits to the island. */
function sandGrid(n: number, close: boolean, across = false) {
  const axis: number[] = [];
  for (let i = 0; i < n; i++) {
    const seats = across && (i === 2 || i === 8);
    const d = Math.abs(i + .5 - n / 2), steps = !close ? 1 : d < 1 ? 14 : d < 2 || seats ? 4 : 1;
    for (let j = 0; j < steps; j++) axis.push(i + j / steps);
  }
  axis.push(n); return axis;
}
/** Forty yards of sand, twice a month. `height` 1 is one of those times. */
export function spit(opt?: Opt): Mesh {
  const k = bench(4820), dry = num(opt, 'height', 0) >= .5, top = dry ? .44 : -.3, { wide, mid, sand } = profile(top);
  const nz = 26, nx = 12, wet = 0x85765b, pale = 0xb9a883, SAND: Paint = { c: pale, m: M.ground, v: 3, vary: 0 }, rows: V3[][] = []; for (let i = 0; i <= nz; i++) { const v = i / nz, z = lerp(NORTH, SOUTH, v), w = wide(v), m = mid(v); rows.push(Array.from({ length: nx + 1 }, (_, j): V3 => { const u = (j / nx - 0.5) * 2; return [m + u * w * (1 + 0.05 * Math.sin(i * 2.3 + j)), sand(u, v), z + 0.4 * Math.sin(u * 2.1 + v * 7) * (i % nz ? 1 : 0)]; })); }
  const concert = dry && !!opt?.concert, across = sandGrid(nx, concert, true), along = sandGrid(nz, concert);
  const pools = dry ? [[4, 6], [8, 19], [5, 20]] : [];
  const point = (r: number, c: number) => {
    const a = Math.min(nx - 1, Math.floor(r)), b = Math.min(nz - 1, Math.floor(c));
    const axis = (k: number) => lerp(lerp(rows[b][a][k], rows[b][a + 1][k], r - a), lerp(rows[b + 1][a][k], rows[b + 1][a + 1][k], r - a), c - b);
    const x = axis(0), z = axis(2), deep = concert ? pressed(x, z) : 0;
    const u = Math.abs(r / nx - .5) * 2, q = patchy(x, z, 2.6), low = ease(.35, .95, u + .35 * (q - .5));
    // Small runnels where the ebb has cut into the sides. Preserve the
    // floor under the players and the seam with the submerged skirt.
    const edge = ease(.61, .8, u) * (1 - ease(.85, 1, u));
    const scallop = edge ? edge * .074 * (patchy(x, z, .59) - .5) : 0;
    return { p: [x, axis(1) + scallop, z] as V3, n: [(r / nx - .5) * .25, 1, 0] as V3, u: x, v: -z, dim: 1 - deep,
      c: dry ? shade(shade(pale, 0xc4b591, q), wet, low + .32 * deep) : shade(0x7f7552, 0x4f5a4a, u), damp: dry ? .62 * low + .24 * deep : .6, worn: .1 };
  };
  k.paint(SAND).net(across.length - 1, along.length - 1, (i, j) => {
    const x = across[i], z = along[j];
    return { ...point(x, z), out: pools.some(([a, b]) => Math.abs(x - a) < 1 && Math.abs(z - b) < 1) };
  });
  // From the stool you can see through the shallows. Follow every
  // corner of the sand and carry it out under opaque water before the
  // drop. A steep skirt here made a second, straight shore underwater.
  for (const side of [-1, 1]) {
    const edge = along.map(j => point(side < 0 ? 0 : nx, j));
    k.paint(SAND).net(2, along.length - 1, (i, j) => {
      const layer = side < 0 ? 2 - i : i, start = edge[j];
      if (!layer) return start;
      const [x, y, z] = start.p, far = layer === 2;
      const u = x + side * (far ? 6.4 : 4.8);
      return { p: [u, far ? -1.8 : y - .29, z], n: [side * (far ? .8 : .1), 1, 0], u, v: -z,
        c: far ? 0x4c4a3c : 0x695d48, damp: .82, worn: .1 };
    });
  }
  if (dry) {
    // A pocket of the last tide. Join every corner of its patch of sand
    // to a damp rim, then turn down into the pool. Water stays level.
    for (const [a, b] of pools) {
      const [x, y, z] = rows[b][a], level = y - .022;
      const xs = across.filter(i => Math.abs(i - a) <= 1), zs = along.filter(i => Math.abs(i - b) <= 1);
      const edge = [
        ...zs.slice(0, -1).map(j => point(a - 1, j)), ...xs.slice(0, -1).map(i => point(i, b + 1)),
        ...zs.slice(1).reverse().map(j => point(a + 1, j)), ...xs.slice(1).reverse().map(i => point(i, b - 1)),
      ];
      const lip = edge.map(({ p }) => {
        const u = p[0] - x, v = p[2] - z;
        const t = (.92 + .08 * Math.cos(3 * Math.atan2(v, u) + b)) / Math.hypot(u / .88, v / .43);
        return [t * u, t * v];
      });
      const ring = (scale: number, h: number) => lip.map(([u, v]): V3 => [x + scale * u, level + h, z + scale * v]);
      const rim = ring(1, .012), bed = ring(.46, -.027);
      k.paint(SAND).net(2, edge.length, (i, j) => {
        const m = j % edge.length;
        if (!i) return edge[m];
        const p = (i === 1 ? rim : bed)[m];
        return { p, n: [0, 1, 0], u: p[0], v: -p[2], c: wet, damp: .88, worn: .1 };
      });
      k.paint({ ...SAND, c: wet }).fan(bed);
      k.paint({ c: 0x31434a, m: M.glass, vary: .01 }).fan(ring(1, 0));
    }
    // Pick a point on the actual net. The old cylindrical approximation
    // left the stones hanging in the air toward either end of the bar.
    for (let i = 0; i < 20; i++) {
      const row = i + 3, side = hash(i, 17), central = row >= 12 && row <= 15;
      const column = central ? (side < .5 ? 3 : 9) : 3 + Math.floor(7 * side);
      const [x, y, z] = rows[row][column], r = .017 + .019 * hash(i, 34);
      k.at(x, y, z, side * TAU, k => {
        k.paint({ c: [0xd2c4ab, 0xab977d, 0x6a6258][i % 3], m: M.stone, vary: .08 });
        k.size(.56 + .32 * side, 1, 1).lathe([[r, -.009], [r * .94, .001], [r * .56, r * .24], [.001, r * .31]], 7, 0, 0, 0, { caps: false });
      });
    }
  }
  // What stays: a hummock, three pines that have been told about the wind, and a punt that nearly made it.
  const hx = 2.6, hz = 54.5, dome: V2[] = [[0, 1.38], [1.2, 1.36], [3.4, 1.2], [4.9, 1.0], [6.2, 0.75], [7.0, 0.5], [7.7, 0.2], [9.4, -0.9]], up = (r: number) => { const i = Math.max(1, dome.findIndex(d => d[0] >= r)), [a, b] = [dome[i - 1], dome[i]]; return lerp(a[1], b[1], (r - a[0]) / (b[0] - a[0])); };
  // Sand as far up as the river ever comes, and above that whatever has got hold of it.
  const cap = (paint: Paint, rs: readonly number[], lift: number, say: (x: number, z: number, r: number) => { bare: number; c: number; damp?: number }) => { const id = k.paint(paint).wears.id; k.net(18, rs.length - 1, (i, c) => { const a = i % 18 / 18 * TAU, r = rs[c], e = r * (0.88 + 0.24 * hash(i % 18, 2)), x = hx + Math.cos(a) * e * 0.82, z = hz - Math.sin(a) * e, s = say(x, z, r), l = r > 6 ? 0.5 : 0.16; return { p: [x, up(r) + lift, z], n: [Math.cos(a) * l, 1, -Math.sin(a) * l], u: x, v: -z, c: s.c, worn: held(wornTo(id, s.bare)), damp: s.damp }; }); };
  cap(SAND, [5.4, 6.3, 7.1, 8, 9.4], 0, (x, z, r) => ({ bare: 1 - ease(5.4, 6.6, r), c: shade(pale, wet, ease(7, 8.2, r)), damp: 0.6 * ease(7, 8.2, r) })); cap(LAWN, [0, 1.6, 3.4, 4.7, 5.9], 0.008, (x, z, r) => { const bare = Math.max(thin(x, z), 0.35 + 0.4 * patchy(x, z, 1.6), ease(3.6, 5.7, r + 1.4 * (patchy(x, z, 1.2) - 0.5)), r > 5.8 ? 1 : 0); return { bare, c: grassC(x, z, bare) }; });
  for (const [x, y, z, h, lx, lz, seed] of [[1.4, 1.0, 55.6, 9.2, 3.3, 0.8, 4], [4.2, 0.95, 53.4, 6.8, 2.7, -0.4, 21], [0.6, 0.8, 51.6, 4.8, 2.2, -0.8, 35]] as const) loblolly(k, x, y, z, { h, seed, lean: [lx, lz], crown: 0.52, wide: 1.5, girth: 0.1 + h * 0.012, fine: 0.85 });
  for (let i = 0; i < 46; i++) { const a = k.rand() * TAU, r = 2.6 + k.rand() * 4.8, x = hx + Math.cos(a) * r * 0.82, z = hz + Math.sin(a) * r, y = r < 6.2 ? lerp(1.2, 0.72, (r - 3.4) / 2.8) - 0.08 : 0.26; grass(k, x, y, z, 0.55 + k.rand() * 0.5, 3, k.rand() < 0.7 ? { ...GREEN.cord, c: 0xa8985a } : { ...GREEN.weed, c: 0x8d9152 }, 0.62); }
  for (const [x, z, r, h] of [[0.4, 57.6, 1.1, 1.3], [5.0, 56.2, 0.9, 1.05], [2.2, 51.0, 0.7, 0.8]] as const) bush(k, x, 0.85, z, { r, h, seed: Math.round(x * 10 + z), leaf: { ...GREEN.shrub, c: 0x566540 } });
  k.at(6.7, 0.1, 48.2, 0.7, k => { k.pitch(0.1).roll(0.16); const W: Paint = { c: 0x6f675a, m: M.wood, vary: 0.13 }; for (const [i, x0] of [[-1, -1.9], [1, -1.2]] as const) { k.paint(W); k.beam([x0, 0.12, i * 0.5], [1.7, 0.16, i * 0.5], 0.03, 0.2).beam([i > 0 ? -0.2 : -1.7, 0.32, i * 0.53], [1.9, 0.4, i * 0.5], 0.03, 0.17); } k.paint(tint(W, 0x5d5548)); for (const x of [-1.6, -0.7, 0.3, 1.2]) k.beam([x, 0.02, -0.5], [x, 0.02, 0.5], 0.06, 0.05).beam([x, 0.02, -0.5], [x, 0.44, -0.52], 0.05).beam([x, 0.02, 0.5], [x, x < -1 ? 0.2 : 0.46, 0.52], 0.05); k.beam([1.85, 0.0, -0.5], [1.85, 0.42, 0.5], 0.04, 0.34); k.paint({ c: 0x9b8a64, m: M.ground, vary: 0.06 }); dip(k).fan(Array.from({ length: 9 }, (_, i): V3 => { const a = -i / 9 * TAU; return [-0.3 + Math.cos(a) * 1.5, 0.14 + 0.05 * Math.sin(a), Math.sin(a) * 0.48]; })); });
  k.at(-1.6, 0.35, 50.0, 0.35, k => { k.roll(0.09).paint(SOAKED).box(0.11, 1.9, 0.11, 0, -0.4, 0).paint(tint(P.white, 0xc9c0a6)).box(0.86, 0.34, 0.03, 0.02, 1.12, 0.07); k.paint(tint(P.navy, 0x33424c)).letters('SOFT', 0.17, 0.02, 1.2, 0.087, { weight: 0.032, track: 0.3 }); });
  // Where five people sit down, and what they sit on. Everybody within three metres of the drum, nobody in front of anybody, and the river behind her.
  const ground = (x: number, z: number) => { const v = (z - NORTH) / (SOUTH - NORTH); return sand((x - mid(v)) / wide(v), v) - 0.012; }, box = (x: number, z: number, ry: number, w: number, h: number, d: number, c: number, up = 0) => k.at(x, ground(x, z) + up, z, ry, k => crate(k, w, h, d, { c, m: M.wood, vary: 0.1 }, 'over'));
  const caseTop = ground(5.86, 28.92) + .4;
  const y = top - 0.02; k.floor(4.4, 25, S.x, y, 30); for (const s of [-1, 1]) k.at(S.x + s * 4.1, 0, 30, s > 0 ? 0 : Math.PI, k => { k.floor(3.8, 23, 0, y - 0.03, 0, y - 0.32); }); for (const [z0, z1, w] of [[12.6, 17.6, 6.4], [42.4, 47.4, 6.4]] as const) k.floor(w, z1 - z0, mid((z0 - NORTH) / 38), y - 0.05, (z0 + z1) / 2);
  k.mark('spit.stage', S.x, y, S.z, Math.PI).mark('spit.edge', 6.2, y - .05, 14.2, 0);
  if (concert) {
    landingLine(k);
    box(...TUBA, -.34, .46, .5, .4, 0x8a7c62); box(...BRUSHES, .34, .5, .45, .38, 0x77705f); box(5.86, 28.92, .25, .5, .4, .36, 0x857a66);
    // A light for each side of the drum, as high as a chest and not a finger higher: two boxes for the one, a keg and a box for the other.
    box(4.9, 32.36, 0.3, 0.38, 0.46, 0.34, 0x7f7462); box(4.9, 32.355, -0.08, 0.33, 0.46, 0.3, 0x8d8068, 0.46); k.solid(0.38, 0.36, 4.9, 32.36, ground(4.9, 32.36), 0.92);
    k.at(7.1, ground(7.1, 32.36), 32.36, 0.4, k => { k.paint({ c: 0x6f5e45, m: M.wood, vary: 0.1 }).lathe([[0.185, 0], [0.222, 0.13], [0.234, 0.26], [0.222, 0.39], [0.185, 0.52], [0.176, 0.505], [0.001, 0.505]], 14, 0, 0, 0, { caps: false }); k.paint(P.iron); for (const [q, r] of [[0.05, 0.203], [0.17, 0.231], [0.35, 0.231], [0.47, 0.203]] as const) k.lathe([[r, q - 0.014], [r + 0.002, q + 0.014]], 14, 0, 0, 0, { caps: false }); }); box(7.1, 32.36, -0.3, 0.34, 0.4, 0.3, 0x807560, 0.52); k.solid(0.44, 0.44, 7.1, 32.36, ground(7.1, 32.36), 0.92);
    // The flare of the bell extends a little farther than Cass's elbow.
    k.anchor('spit.band', S.x + .04, 1.08, 30.38);
    // The rail itself, for the verse. The nearer marks below are where
    // the two echoes come from and stay far enough apart to hear in stereo.
    k.anchor('spit.yardLights', -229, 3.8, -8).anchor('spit.townLights', 205, 3.8, 12);
    k.anchor('spit.lamp1', 7.1, ground(7.1, 32.36) + .92, 32.36).anchor('spit.lamp2', 4.9, ground(4.9, 32.36) + .92, 32.355);
    // A worn pile by the SOFT sign. Even the last high wash leaves the light clear.
    k.paint(SOAKED).cyl(.155, 1.34, 1.9, -.35, 47.1, 9).solid(.31, .31, 1.9, 47.1, -.35, 1.34, true).anchor('spit.lamp0', 1.9, .99, 47.1);
    // Two offcuts under the plank keep the soles out of the first wash.
    k.at(SHOES[0], ground(...SHOES) + LIFT, SHOES[1], SLANT, k => {
      // The battens on the underside start 15 mm above the prop's origin.
      for (const x of [-.56, .56]) k.paint(SOAKED).box(.135, .147, .302, x, -.131, -.004);
    });
    // The towel hangs from a bar on the front of the case stand.
    k.at(5.86, caseTop, 28.92, .25, k => {
      rod(k.paint(P.brass), [-.225, -.002, .21], [.225, -.002, .21], .006, 6);
      for (const x of [-.222, .222]) k.paint(P.iron).box(.014, .03, .05, x, -.023, .19);
    });
    bucket(k, 5.26, ground(5.26, 31.12), 31.12, tint(P.steel, 0x7f8f92), 0.13, 0.24, 0.6);
    k.at(CHAIR[0], ground(...CHAIR), CHAIR[1], 1.9, fishBox);
    k.at(TIN[0], ground(...TIN), TIN[1], -1.2, pianoSeat);
    box(S.x, STOOL, .12, .44, .5, .42, 0x7d7360);
    k.mark('spit.mike', MIKE[0], ground(...MIKE), MIKE[1], .16).mark('spit.b', REED[0], ground(...REED), REED[1], -.15);
    k.mark('spit.c', BRUSHES[0], ground(...BRUSHES), BRUSHES[1], .34, 'sit', .45);
    k.mark('spit.o', TUBA[0], ground(...TUBA), TUBA[1], -.34, 'sit', .5);
    k.mark('spit.drummer', S.x, y, STOOL, Math.PI, 'sit', .5);
    k.mark('spit.chair', CHAIR[0], ground(...CHAIR), CHAIR[1], 1.9, 'sit', .46);
    k.mark('spit.piano', TIN[0], ground(...TIN), TIN[1], -2.75, 'sit', .48);
    k.anchor('spit.drum', S.x, y, STOOL - .9);
  } else k.at(17.0, 0, 22.6, 2.9, k => { k.floor(2.4, 0.66, -0.2, 0.055, 0).mark('spit.boat', 0.16, 0.055, 0, -HALF, 'sit', 0.255); });
  k.anchor('spit.west', -34, 2.4, 22).anchor('spit.east', 44, 2.4, 20).anchor('spit.sign', -1.55, 1.65, 50.1).anchor('spit.heron', 8.8, y - 0.08, 19.4); k.zone('spit', 13, 6, 38, S.x, y - 0.3, 30, 1, 'open'); if (!dry) return k.build();
  const m = k.build();
  function lie(n: string, x: number, z: number, ry: number) {
    const item = shift(PROPS[n](), x, .007, z, ry), p = item.position;
    for (let i = 0; i < p.length; i += 3) p[i + 1] += ground(p[i], p[i + 2]);
    return item;
  }
  // His bag with nothing in it. Her reeds and a rag. All ten shoes in a
  // row on a plank, so the river would have to ask. A line and a flask.
  const gear = concert ? [
    lie('tubaBag', 8.2, 30.02, .9),
    shift(PROPS.clarinetCase(), 5.79, caseTop + .017, 28.94, .3),
    shift(PROPS.shoesOnPlank(), SHOES[0], ground(...SHOES) + LIFT, SHOES[1], SLANT),
    lie('lineCoil', ...COIL, .89), lie('campStool', 4.12, 29.98, .6),
    shift(PROPS.flask({ far: 1 }), 6.02, caseTop, 28.85, 1.1),
    shift(PROPS.teaTowel(), 5.86 + .21 * Math.sin(.25), caseTop, 28.92 + .21 * Math.cos(.25), .25),
  ] : [shift(rowboat(), 17, 0, 22.6, 2.9)];
  const w = weld([m, ...gear]); return { ...m, position: w.position, normal: w.normal, color: w.color, aux: w.aux, uv: w.uv, edge: w.edge, more: w.more, index: w.index };
}
/** Put a finished mesh down somewhere, as geometry only. */
function shift(m: Mesh, x: number, y: number, z: number, ry: number): Mesh { const c = Math.cos(ry), s = Math.sin(ry), p = m.position.slice(), n = m.normal.slice(); for (let i = 0; i < p.length; i += 3) { const a = p[i], b = p[i + 2]; p[i] = x + a * c + b * s; p[i + 1] += y; p[i + 2] = z - a * s + b * c; } for (let i = 0; i < n.length; i += 4) { const a = n[i], b = n[i + 2]; n[i] = Math.round(a * c + b * s); n[i + 2] = Math.round(-a * s + b * c); } return { ...m, position: p, normal: n, marks: {}, anchors: {}, floors: [], solids: [], zones: [], lights: [] }; }

// ---- the channel
/** A point beside the channel: metres along from the yard end as a fraction, and off to the south (+). */
function beside(i: number, t: number, off: number): V2 { const [a, b] = [CHANNEL[i], CHANNEL[i + 1]], x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * off, z + (b[0] - a[0]) / l * off]; }
export function channelMarks(): Mesh {
  const k = bench(4830), GREEN = tint(P.river, 0x3c6152), REDDISH = tint(P.oxblood, 0x6d3f37);
  // Dolphins: three legs that have given up arguing. The number is for people who aren't from here.
  const post = (x: number, z: number, h: number, n: string, c: Paint, lean: number, face: number, square: boolean, seat: number) => k.at(x, 0, z, face, k => { k.paint(SOAKED); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; k.tube([[Math.cos(a) * 0.75, -2.4, Math.sin(a) * 0.75], [Math.cos(a) * 0.17 + lean * 0.5, h - 0.7, Math.sin(a) * 0.17]], 0.15, 5); } k.paint({ c: 0x3b4438, m: M.wood }).tube([[Math.cos(0.5) * 0.52, -0.5, Math.sin(0.5) * 0.52], [Math.cos(0.5) * 0.42 + lean * 0.12, 0.42, Math.sin(0.5) * 0.42]], 0.175, 5, false); k.paint(P.iron).lathe([[0.36, h - 1.15], [0.36, h - 1.0]], 8, lean * 0.4, 0, 0, { caps: false }); k.paint(c); square ? k.box(0.6, 0.6, 0.05, lean * 0.5, h - 0.72, 0.24) : k.tri([lean * 0.5 - 0.42, h - 0.75, 0.262], [lean * 0.5 + 0.42, h - 0.75, 0.262], [lean * 0.5, h, 0.262]).tri([lean * 0.5 + 0.42, h - 0.75, 0.22], [lean * 0.5 - 0.42, h - 0.75, 0.22], [lean * 0.5, h, 0.22]); k.paint(P.cream).letters(n, 0.24, lean * 0.5, h - (square ? 0.54 : 0.68), square ? 0.268 : 0.268, { weight: 0.045 }); k.paint(tint(P.white, 0xd9d6c8)).lathe([[0.1, h - 0.7], [0.07, h - 0.66]], 6, lean * 0.5, 0, -0.05); k.anchor(`perch.${seat}`, lean * 0.5, h - 0.67, -0.07); });
  type Mark = [number, number, number, string, Paint, number, boolean]; const list: Mark[] = [[1, 0.6, -15, '8', REDDISH, 0.1, false], [2, 0.9, 16, '7', GREEN, -0.16, true], [4, 0.2, -16, '4', REDDISH, 0.2, false], [6, 0.25, 17, '3', GREEN, 0.08, true], [7, 0.85, -15, '2', REDDISH, -0.1, false]]; for (const [seat, [i, t, off, n, c, lean, sq]] of list.entries()) { const [x, z] = beside(i, t, off); post(x, z, 3.1 + 0.4 * hash(i, 3), n, c, lean, off > 0 ? Math.PI - 0.5 + i * 0.12 : 0.3 - i * 0.1, sq, 3 + seat); }
  // Cans, each leaning the way the tide is going.
  for (const [i, t, off, c] of [[2, 0.2, -13, REDDISH], [3, 0.4, 15, GREEN], [5, 0.1, 17, GREEN], [6, 0.8, -14, REDDISH]] as const) { const [x, z] = beside(i, t, off); k.at(x, -0.06, z, i, k => { k.roll(0.22).pitch(0.1); k.paint(c).lathe([[0.5, -0.5], [0.52, 0.5], [0.4, 0.62]], 10, 0, 0, 0).paint(tint(c, 0x4a4238)).lathe([[0.525, -0.1], [0.53, 0.14]], 10, 0, 0, 0, { caps: false }).paint(c); for (let j = 0; j < 4; j++) { const a = j * HALF; k.tube([[Math.cos(a) * 0.32, 0.6, Math.sin(a) * 0.32], [0, 1.55, 0]], 0.028, 3, false); } k.paint(P.cream).box(0.3, 0.2, 0.3, 0, 1.45, 0); }); }
  perch(k, ...beside(5, 0.93, 12.5));
  // One boat asleep on its own string. The rest have work.
  boat(k, 163, -74, 1.75, 4.6, 0xb99a62, 0x47505a, 'skiff'); boat(k, -176, 46, 1.7, 5.2, 0x7d7f6a, 0x5f3f36, 'crab');
  for (const [q, [x, z, dx, dz, n]] of ([[92, 26, 9.5, 3.2, 8], [104, 46, 8.2, 4.4, 6], [-88, 22, -8.8, 4.2, 6], [136, -46, 7.4, -5.2, 6], [197, 92, -3.6, 8.4, 5], [176, 176, 1.8, 9.2, 5], [-206, 74, 2.6, 8.8, 5]] as const).entries()) for (let i = 0; i < n; i++) { const a = x + dx * i + 1.4 * Math.sin(i * 2.1 + q), b = z + dz * i + 1.2 * Math.cos(i * 1.7), c = POT[(q * 2 + (i === 3 && q === 1 ? 1 : 0)) % 5]; k.at(a, 0, b, i, k => { k.roll(0.3 + 0.2 * Math.sin(i)); k.paint({ c, m: M.paint, vary: 0.05 }).lathe([[0.03, -0.12], [0.135, 0.0], [0.03, 0.14]], 6, 0, 0, 0, { caps: false }); k.paint(tint(P.white, 0xcfc8b4)).sheet([-0.024, 0.12, 0], [0.024, 0.12, 0], [0.016, 0.46, 0], [-0.016, 0.46, 0]); }); }
  edges(k); return k.build();
}
/** The tenant of the bent perch, hanging itself out to dry. */
function perch(k: Kit, x: number, z: number) {
  k.at(x, 0, z, -0.5, k => { k.paint(SILVER).tube([[0.3, -2.4, 0], [0.06, 1.4, 0], [-0.1, 3.0, 0.04], [0.0, 4.25, 0.02]], t => 0.115 - 0.05 * t, 6); k.beam([-0.75, 3.2, 0.05], [0.72, 3.34, 0.0], 0.09).paint(tint(P.white, 0xd9d6c8)).box(0.34, 0.012, 0.1, 0.34, 3.35, 0.0, { bottom: true });
    k.at(0.42, 3.36, 0.0, -HALF, k => { const B: Paint = { c: 0x23262a, m: M.skin, vary: 0.05 }, dark: Paint = { c: 0x2e3230, m: M.skin, vary: 0.05 }; k.paint(B).skin([[-0.2, 0.05, 0.02, 0.02], [-0.12, 0.1, 0.05, 0.06], [-0.02, 0.24, 0.09, 0.1], [0.05, 0.42, 0.08, 0.085], [0.07, 0.54, 0.04, 0.05], [0.09, 0.66, 0.03, 0.035], [0.12, 0.76, 0.034, 0.045], [0.15, 0.8, 0.028, 0.03]].map(([a, h, r, q]): V3[] => Array.from({ length: 6 }, (_, i): V3 => { const t = i / 6 * TAU; return [Math.cos(t) * r, h + Math.sin(t) * q * 0.6, a + Math.sin(t) * q * 0.6]; })), { caps: true }); k.paint(tint(P.mustard, 0xb08a3a, { m: M.paint })).beam([0, 0.795, 0.17], [0, 0.8, 0.29], 0.018); k.paint(dark); for (const s of [-1, 1]) for (const [a, b, c, d] of [[[0.06, 0.5, 0.05], [0.34, 0.62, 0.0], [0.4, 0.3, -0.05], [0.07, 0.2, -0.02]], [[0.34, 0.62, 0.0], [0.7, 0.5, -0.03], [0.62, 0.2, -0.07], [0.4, 0.3, -0.05]]] as const) { const f = (p: readonly [number, number, number]): V3 => [p[0] * s, p[1], p[2]]; k.sheet(f(a), f(b), f(c), f(d)); } k.paint(dark).sheet([-0.05, 0.12, -0.12], [0.05, 0.12, -0.12], [0.07, -0.1, -0.22], [-0.07, -0.1, -0.22]); }); });
}
function boat(k: Kit, x: number, z: number, ry: number, L: number, c: number, trim: number, kind: 'crab' | 'skiff' | 'cabin' | 'cover') {
  k.at(x, 0, z, ry, k => { k.roll(0.03); const B = L * 0.34, free = 0.09 * L, bow = 0.2 * L, C: Paint = { c, m: M.paint, vary: 0.05 }, T: Paint = { c: trim, m: M.paint, vary: 0.05 }, h = hull(k, L, B, { free, bow, draft: 0.3, n: 6, skin: C, boot: { c: 0x4b3d35, m: M.paint, vary: 0.05 }, stern: 0.8, ...(kind === 'skiff' ? { inside: { c: 0x8f8468, m: M.wood, vary: 0.08 }, rail: T } : { deck: { c: 0x877b62, m: M.wood, vary: 0.08 } }) }), y = free * 0.94;
    if (kind === 'skiff') { k.paint(T).box(0.26, 0.04, B * 0.86, 0, free * 0.6, 0).box(0.26, 0.04, B * 0.7, -L * 0.34, free * 0.6, 0); k.paint(P.black).box(0.26, 0.5, 0.26, -L * 0.54, free, 0); }
    if (kind === 'crab' || kind === 'cabin') { const cx = kind === 'crab' ? L * 0.12 : 0.02 * L, w = kind === 'crab' ? L * 0.2 : L * 0.34; k.paint({ c: 0xcfc6ae, m: M.paint, vary: 0.04 }).box(w, 1.35, B * 0.62, cx, y, 0, { bottom: true }); k.paint(T).box(w + 0.4, 0.09, B * 0.72, cx - 0.06, y + 1.35, 0); k.paint(P.windowDark); for (const s of [-1, 1]) { const q = B * 0.31 + 0.006; k.quad([cx - s * w * 0.36, y + 0.72, s * q], [cx + s * w * 0.36, y + 0.72, s * q], [cx + s * w * 0.36, y + 1.2, s * q], [cx - s * w * 0.36, y + 1.2, s * q]); } k.quad([cx + w / 2 + 0.006, y + 0.72, B * 0.24], [cx + w / 2 + 0.006, y + 0.72, -B * 0.24], [cx + w / 2 + 0.006, y + 1.2, -B * 0.24], [cx + w / 2 + 0.006, y + 1.2, B * 0.24]); k.paint(SILVER); rod(k, [cx - w * 0.3, y + 1.4, 0], [cx - w * 0.36, y + 3.1, 0], 0.035, 5); if (kind === 'crab') { k.beam([cx - w * 0.36, y + 2.7, 0], [cx - w * 0.3 - 1.4, y + 2.1, 0], 0.05); for (let i = 0; i < 3; i++) k.paint({ c: 0x6f6a5c, m: M.metal, vary: 0.08 }).box(0.62, 0.4, 0.62, -L * 0.28 + 0.1 * (i - 1), y + Math.floor(i / 2) * 0.4, i === 2 ? 0 : (i - 0.5) * 0.7, { bottom: true }); k.paint(lit(P.lamp, 0.5)).box(0.09, 0.1, 0.09, cx - w * 0.36, y + 3.1, 0); } }
    if (kind === 'cover') { k.paint({ c: 0x7f8a72, m: M.cloth, vary: 0.05 }); const at = [0.02, 0.25, 0.5, 0.75, 0.96]; k.skin(at.map((t, i): V3[] => { const g = h.s(t) + 0.03, b = h.b(t) + 0.03, m = i % 4 ? 0.42 : 0.1; return [[h.X(t), g - 0.1, b], [h.X(t), g + m * 0.55, b * 0.55], [h.X(t), g + m, 0], [h.X(t), g + m * 0.55, -b * 0.55], [h.X(t), g - 0.1, -b]]; }), { closed: false }); }
    k.paint(P.rope).tube([[L * 0.5, bow - 0.08, 0], [L * 0.5 + 0.7, 0.2, 0.05], [L * 0.5 + 1.2, -0.4, 0.05]], 0.018, 3, false); }); k.at(x + Math.cos(-ry) * (L * 0.5 + 2.4), 0, z + Math.sin(-ry) * (L * 0.5 + 2.4), 0, k => k.paint(tint(P.white, 0xc9b98f, { m: M.paint })).ball(0.24, 0.22, 0.24, 0, 0.04, 0, 7, 4));
}
