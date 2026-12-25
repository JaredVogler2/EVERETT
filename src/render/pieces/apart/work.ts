// Things that have to be separate because somebody works them: two oars, the big
// oar over the stern, and three strips of wood that are an afternoon each.
import { Kit, M, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { hash, lerp, tint } from '../rise/bits.ts';

type Opt = Record<string, string | number | boolean>;
const ASH: Paint = { c: 0xb7976a, m: M.wood, vary: 0.07 }, LEATHER: Paint = { c: 0x6b4d36, m: M.cloth, vary: 0.05 };
/** A loom, a leather and a blade, lying along +Z and turning on the origin. The blade is upright at angle 0. */
function oar(k: Kit, inboard: number, out: number, r: number, blade: number, wide: number, paint: Paint) {
  const at = (z: number, q: number): [V3, V3] => [[0, 0, z], [0, 0, z + q]];
  k.paint({ ...ASH, c: 0xc2a478 }).tube(at(-inboard, 0.13), r * 0.72, 8); k.ball(r * 0.78, r * 0.78, r * 0.5, 0, 0, -inboard, 8, 4); k.paint(ASH).tube([[0, 0, -inboard + 0.13], [0, 0, 0.3], [0, 0, out - blade + 0.06]], r, 8);
  k.paint(LEATHER).tube(at(-0.1, 0.24), r * 1.32, 9); k.paint({ c: 0x5a4030, m: M.cloth }).torus(r * 1.75, r * 0.5, 0, 0, -0.1, 10, 5);
  // The blade: a slip of wood, thinnest at the tip, with a ridge down it, and a band that used to be red.
  k.paint(paint); const n = 6, side = (i: number, s: number): V3 => { const q = i / n, w = wide * (0.32 + 0.68 * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2)) * (i === n ? 0.86 : 1); return [0.004 + 0.02 * q * q, s * w / 2, out - blade + q * blade]; };
  for (let i = 0; i < n; i++) for (const f of [-1, 1]) { const t = lerp(0.011, 0.005, i / n) * f, u = lerp(0.011, 0.005, (i + 1) / n) * f, ridge = (j: number, d: number): V3 => [0.004 + 0.02 * (j / n) ** 2 + d * 1.6, 0, out - blade + j / n * blade], e = (j: number, s: number, d: number): V3 => { const p = side(j, s); return [p[0] + d * 0.5, p[1], p[2]]; }; for (const s of [-1, 1]) { const a = e(i, s, t), b = e(i + 1, s, u), c = ridge(i + 1, u), d = ridge(i, t); s * f > 0 ? k.quad(a, b, c, d) : k.quad(d, c, b, a); } }
}
/** One of a pair. Two and a quarter metres, a third of it yours. */
export function rowOar(): Mesh { const k = new Kit(5501); k.openSky(1); oar(k, 0.52, 1.72, 0.021, 0.46, 0.145, tint(P.white, 0xd2c9b2, { m: M.wood })); k.anchor('grip', 0, 0, -0.45); return k.build(); }
/** The big one. It lives along the saloon roof until something stops. */
export function sweep(): Mesh { const k = new Kit(5502); k.openSky(1); oar(k, 1.12, 5.3, 0.034, 1.1, 0.24, tint(P.white, 0xb9b09a, { m: M.wood })); for (const z of [-0.8, -0.42]) k.paint(LEATHER).tube([[0, 0, z - 0.1], [0, 0, z + 0.1]], 0.037, 8); k.anchor('grip', 0, 0, -0.8).anchor('grip2', 0, 0, -0.42); return k.build(); }
/** A block between two strakes for the big oar to turn on. Pivot at the origin. */
export function crutch(): Mesh { const k = new Kit(5503); k.openSky(1); k.paint(P.timber).box(0.12, 0.16, 0.34, 0, -0.24, 0); k.paint(P.iron).beam([0, -0.1, -0.065], [0, 0.05, -0.085], 0.022).beam([0, -0.1, 0.065], [0, 0.05, 0.085], 0.022).torus(0.066, 0.012, 0, -0.1, 0, 10, 5, 3.4); return k.build(); }

/** Nothing to see. Where a lantern stands in the bottom of a rowboat, by the feet of whoever is in the stern. */
export function boatLamp(): Mesh { return new Kit(5504).anchor('row.lamp', -0.86, 0.13, 0.36).build(); }

/** Where a peg is, across the board, for a minute after three. Twenty minutes to a peg. */
export const PEG = 0.2, MINUTES = 20, along = (minute: number) => minute / MINUTES * PEG;
const JOB: Record<string, { say: string; c: number; ink: number }> = { freight: { say: 'ISLAND MAIL', c: 0x8fa39a, ink: 0x263430 }, show: { say: 'YELLOW', c: 0xd3a43a, ink: 0x4a3512 }, workshop: { say: 'ETTA', c: 0xb98a6a, ink: 0x3a2318 } };
/** A strip as long as its job: `long` in minutes. It hangs by its left end from the origin and lies along +X, facing +Z. */
export function jobStrip(o?: Opt): Mesh {
  const k = new Kit(5510), j = JOB[String(o?.job)] ?? JOB.freight, l = along(Number(o?.long ?? 60)) - 0.012, h = 0.092, look = !!o?.look, body: Paint = look ? { c: 0xd9ceb2, m: M.wood, vary: 0.06 } : { c: j.c, m: M.wood, vary: 0.06 }; k.openSky(1);
  k.paint(body).soft(Math.max(0.03, l), h, 0.014, l / 2 + 0.006, -h, 0.012, 0.004); k.paint({ c: 0x6f5536, m: M.wood }).box(0.004, h * 0.96, 0.0145, 0.008, -h * 0.98 + h / 2 - h / 2 + 0.002, 0.012);
  const ink: Paint = { c: look ? 0x4d5a5e : j.ink, m: M.paint, vary: 0 }; k.paint(ink); if (look) { if (l > 0.12) k.letters('H.C.', 0.034, l / 2 + 0.006, -0.066, 0.0195, { weight: 0.0052, hand: 0.4 }); else k.letters('H', 0.034, l / 2 + 0.006, -0.066, 0.0195, { weight: 0.0052, hand: 0.4 }); }
  else { const size = Math.min(0.044, l / (j.say.length * 0.78)); k.letters(j.say, size, l / 2 + 0.006, -h / 2 - size / 2, 0.0195, { weight: size * 0.15, track: 0.08 }); }
  // A screw in each end, and a wear mark where thumbs go.
  k.paint(P.brass); for (const x of [0.024, l - 0.012]) if (l > 0.1) k.cyl(0.0052, 0.004, x, -h + 0.012, 0.018, 7); return k.build();
}
/** The line between coming off the machine and Hollis getting to it. Chalk. One minute long, to be stretched. */
export function waitLine(): Mesh { const k = new Kit(5511); k.openSky(1); k.paint({ c: 0xd8d4c4, m: M.paint, vary: 0 }); const l = along(1); for (let i = 0; i < 2; i++) k.quad([0, -0.042 - i * 0.017, 0.0072], [l, -0.042 - i * 0.017, 0.0072], [l, -0.037 - i * 0.017, 0.0072], [0, -0.037 - i * 0.017, 0.0072]); return k.build(); }
/** An afternoon's worth of hours, pencilled on the back of something and pinned over the days of the week. */
export function hours(): Mesh {
  const k = new Kit(5512), w = along(240) + 0.2; k.openSky(1); k.paint({ c: 0xd9cfb4, m: M.paper, vary: 0.02 }); const n = 14, y = (i: number, t: number) => (t ? 0.052 : -0.05) + 0.004 * Math.sin(i * 1.7 + t * 2) + (hash(i, t) - 0.5) * 0.002, z = (i: number) => 0.006 + 0.003 * Math.sin(i * 0.9);
  for (let i = 0; i < n; i++) { const a = i / n * w - 0.1, b = (i + 1) / n * w - 0.1; k.quad([a, y(i, 0), z(i)], [b, y(i + 1, 0), z(i + 1)], [b, y(i + 1, 1), z(i + 1)], [a, y(i, 1), z(i)]); }
  k.paint({ c: 0x3a4448, m: M.paint, vary: 0 }); [3, 4, 5, 6, 7].forEach((h, i) => k.letters(String(h), 0.062, along(i * 60), -0.018, 0.0115, { weight: 0.0085, hand: 0.35 })); for (let m = 0; m <= 240; m += 10) if (m % 60) k.box(0.0035, m % 30 ? 0.012 : 0.024, 0.001, along(m), -0.044, 0.0108); k.paint(P.brass); for (const x of [-0.07, w - 0.13]) k.ball(0.008, 0.008, 0.006, x, 0.03, 0.012, 8, 4); return k.build();
}
/** Somebody's promise, on a pin. `at` is what's written on it. */
export function dueFlag(o?: Opt): Mesh { const k = new Kit(5513), s = String(o?.at ?? '5'); k.openSky(1); k.paint(P.steel).beam([0, -0.118, 0.012], [0, 0.034, 0.012], 0.004); k.paint({ c: 0xb5533c, m: M.paper, vary: 0.02 }); const w = 0.026 + s.length * 0.0165; k.tri([0, 0.034, 0.013], [0, 0.0, 0.013], [w, 0.017, 0.016]).tri([0, 0.0, 0.0125], [0, 0.034, 0.0125], [w, 0.017, 0.0155]); k.paint({ c: 0xb5533c, m: M.paper }).quad([0, -0.002, 0.0128], [w, -0.002, 0.0148], [w, 0.036, 0.0148], [0, 0.036, 0.0128]); k.paint({ c: 0xf1e6cd, m: M.paint, vary: 0 }).letters(s, 0.021, w / 2, 0.0068, 0.0165, { weight: 0.0036 }); return k.build(); }
