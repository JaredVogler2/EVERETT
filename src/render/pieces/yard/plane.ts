// The thing people have given their hands to. A high-wing floatplane that was
// never in anybody's catalogue. Nose +X, water at about y 0.32, keels at y 0.
// stage runs from a basket of spruce to something with a name on it.
import { Kit, cross, dot, sub, unit, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, dip, hash, mark2, mix, pipe, plate, rod, strip, tint } from './bits.ts';
import { flag, num, word } from './plan.ts';

export type Craft = 'mail' | 'duster' | 'survey';
const CRAFTS: readonly Craft[] = ['mail', 'duster', 'survey'];
/** x, half width, bottom, top. Firewall to sternpost. */
const LINES: [number, number, number, number][] = [[2.3, 0.5, 1.43, 2.5], [1.5, 0.54, 1.39, 2.58], [1.06, 0.55, 1.38, 2.97], [0.55, 0.55, 1.38, 3.0], [0.02, 0.55, 1.38, 3.0], [-0.62, 0.53, 1.4, 2.95], [-1.4, 0.47, 1.45, 2.8], [-2.2, 0.39, 1.54, 2.71], [-3.0, 0.3, 1.66, 2.63], [-3.8, 0.21, 1.81, 2.56], [-4.5, 0.12, 1.97, 2.51], [-5.02, 0.045, 2.08, 2.47]];
const SIDES = 14, CHORD = 1.65, LE = 1.2, SPAN = 5.4, RIBS = 12, HUB: V3 = [3.2, 2.0, 0];
const hoop = ([x, w, lo, hi]: readonly [number, number, number, number], grow = 0): V3[] => Array.from({ length: SIDES }, (_, i): V3 => { const a = (i + 0.5) / SIDES * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 0.56; return [x, (lo + hi) / 2 + Math.sign(s) * Math.abs(s) ** q * ((hi - lo) / 2 + grow), Math.sign(c) * Math.abs(c) ** q * (w + grow)]; });
/** Aerofoil as fractions of chord, trailing edge first, over the top, back underneath. */
const FOIL: V2[] = [[1, 0.004], [0.78, 0.038], [0.55, 0.073], [0.33, 0.094], [0.16, 0.09], [0.05, 0.058], [0, 0.014], [0.05, -0.014], [0.2, -0.026], [0.5, -0.02], [0.78, -0.008]];
const chord = (z: number) => { const t = Math.max(0, (Math.abs(z) - 4.35) / 1.09); return CHORD * Math.sqrt(Math.max(0.02, 1 - t * t * 0.93)); }, lead = (z: number) => LE - (CHORD - chord(z)) * 0.38, lift = (z: number) => 2.99 + Math.abs(z) * 0.018;
const height = (u: number, top: boolean): number => { const s = top ? FOIL.slice(0, 7) : [...FOIL.slice(6), [1, 0] as V2]; for (let i = 0; i + 1 < s.length; i++) { const [a, b] = [s[i], s[i + 1]]; if ((u - a[0]) * (u - b[0]) <= 0) return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0] || 1); } return 0; };
/** A point on the wing. u is the fraction of chord from the front. */
const on = (z: number, u: number, top: boolean, off = 0): V3 => [lead(z) - chord(z) * u, lift(z) + height(u, top) * CHORD * (0.55 + 0.45 * chord(z) / CHORD) + (top ? off : -off), z];
/** One slice of wing between two fractions of chord. */
const slice = (z: number, from: number, to: number, fat = 1): V3[] => { const span = to - from, us = [1, 0.8, 0.58, 0.36, 0.18, 0.06, 0]; const up = us.map(u => on(z, from + u * span, true)), lo = us.slice(0, -1).reverse().slice(0, 5).map(u => on(z, from + u * span, false)); const mid = (up[3][1] + lo[2][1]) / 2; return [...up, ...lo].map(([x, y, w]): V3 => [x, mid + (y - mid) * fat, w]); };

/** Skin a row of sections without minding which way round they were drawn. A null leaves a hole. */
function hull(k: Kit, rings: V3[][], pick: (ring: number, point: number) => Paint | null, inner?: (ring: number, point: number) => Paint | null) {
  const n = rings[0].length, mid = (r: V3[]): V3 => { const c: V3 = [0, 0, 0]; for (const p of r) { c[0] += p[0] / n; c[1] += p[1] / n; c[2] += p[2] / n; } return c; };
  for (let r = 0; r + 1 < rings.length; r++) { const m = mid(rings[r]); for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = rings[r][i], b = rings[r][j], c = rings[r + 1][j], d = rings[r + 1][i], out = dot(cross(sub(b, a), sub(d, a)), sub(a, m)) > 0; const p = pick(r, i); if (p) { k.paint(p); if (out) k.quad(a, b, c, d); else k.quad(d, c, b, a); } const q = inner?.(r, i); if (q) { k.paint(q); if (out) k.quad(d, c, b, a); else k.quad(a, b, c, d); } } }
}
/** The same, all one colour, with a rounded look. */
function loft(k: Kit, rings: V3[][], opt: { caps?: boolean; flat?: boolean; dim?: (r: number, p: number) => number } = {}) {
  const a = rings[0], b = rings[1]; let s = 0; const c: V3 = [0, 0, 0]; for (const p of a) for (let i = 0; i < 3; i++) c[i] += p[i] / a.length;
  for (let i = 0; i < a.length; i++) s += dot(cross(sub(a[(i + 1) % a.length], a[i]), sub(b[i], a[i])), sub(a[i], c));
  return k.skin(s < 0 ? rings.map(r => [...r].reverse()) : rings, opt);
}
const hex = (v: unknown, d: number): number => typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' ? /^(#|0x)?[0-9a-f]{6}$/i.test(v) ? parseInt(v.slice(-6), 16) : (P as Record<string, Paint>)[v]?.c ?? d : d;
const TRIM: Record<Craft, number> = { mail: 0x60372f, duster: 0xb9862e, survey: 0x4f8288 };

export function floatplane(o?: Options): Mesh {
  const kind = word<Craft>(o, 'kind', 'mail', CRAFTS), s = num(o, 'stage', 1, 0, 1), main = hex(o?.color, TRIM[kind]), waiting = flag(o, 'wait', kind === 'mail' && s > 0.72 && s < 0.97), k = new Kit(kind.length * 97 + 5);
  const feet = word<'both' | 'one' | 'none'>(o, 'feet', s >= 0.14 ? 'both' : 'none', ['both', 'one', 'none']), has = { floats: feet !== 'none', wing: s >= 0.2 && flag(o, 'wings', true), engine: s >= 0.52, glass: s >= 0.62, paint: s >= 0.84, done: s >= 0.965 };
  const raw = Q.linen, silver: Paint = { c: 0xb3b6ad, m: 5, vary: 0.03 }, body: Paint = has.paint ? { c: main, m: 5, vary: 0.02 } : s >= 0.68 ? silver : raw, pale: Paint = has.paint ? { ...raw, c: 0xe4d9ba, vary: 0.015 } : s >= 0.68 ? silver : raw;
  k.ground(0, 1.0, 0.72);
  if (has.floats) floats(k, { ...P.alloy, c: 0xa3aaa6, vary: 0.05 }, s, has.paint ? { c: mix(main, 0x23282a, 0.2), m: 2, vary: 0.03 } : null, feet === 'one'); else cradle(k);
  k.noGround();
  fuselage(k, kind, s, body, pale, has);
  tail(k, s, body, pale, has.done);
  if (has.wing) { wing(k, 1, (s - 0.36) / 0.2, pale, main, has.paint); wing(k, -1, (s - 0.3) / 0.14, pale, main, has.paint); // the port side is always a little ahead
    struts(k, has.paint ? { c: main, m: 2 } : { ...Q.spruce }, waiting); }
  if (has.engine) engine(k, s, has.paint ? { c: main, m: 2, vary: 0.02 } : { ...P.alloy, vary: 0.04 }, has.done); else { k.paint(P.steel); for (const y of [1.6, 2.36]) for (const z of [-0.34, 0.34]) rod(k, [2.32, y, z], [2.66, 2 + (y - 2) * 0.62, z * 0.62], 0.016, 5); k.push().move(2.66, 2, 0).turn(Math.PI / 2).torus(0.32, 0.018, 0, 0, 0, 14, 5).pop(); }
  extras(k, kind, s, main, has.done);
  k.anchor('prop', ...HUB).anchor('craft.nose', 3.3, 2, 0).anchor('craft.cowl', 2.7, 2.45, -0.4).anchor('craft.door', 0.3, 2.0, -0.62).anchor('craft.wing', 0.4, 2.95, -3).anchor('craft.strut', 0.5, 1.6, -0.6).anchor('craft.name', 1.9, 2.1, -0.56).anchor('craft.tail', -4.6, 2.9, 0);
  if (has.floats) k.solid(6.3, feet === 'one' ? 2.4 : 3.25, 0.3, feet === 'one' ? 0.42 : 0, 0, 1.45); else k.solid(5.2, 1.2, -0.6, 0, 0, 1.45);
  return k.build();
}

/** Before it has feet of its own. */
function cradle(k: Kit) {
  for (const [x, h, w] of [[1.7, 1.36, 1.25], [-2.6, 1.6, 0.95]] as const) { k.paint(P.pale).box(0.12, 0.1, w, x, h - 0.1, 0); for (const z of [-1, 1]) for (const e of [-1, 1]) k.beam([x + e * 0.02, h - 0.06, z * (w / 2 - 0.12)], [x + e * 0.36, 0, z * (w / 2)], 0.06, 0.06); k.box(0.62, 0.05, 0.05, x, h * 0.4, w / 2 - 0.05).box(0.62, 0.05, 0.05, x, h * 0.4, -w / 2 + 0.05); k.paint(Q.brown).box(0.16, 0.05, w * 0.6, x, h, 0); }
}

const DECK = 0.62, FZ = 1.3, BOW = 3.6, HEEL = -2.95, STEP = 0.35;
/** One of the two, centred across its own keel. Built by boatbuilders. It would do perfectly well without the aeroplane. */
export function float(k: Kit, c: Paint, s: number, trim: Paint | null, z: number) {
  const line = (x: number): [number, number, number, number] => { // keel, chine height, half width, deck
    if (x > STEP) { const t = Math.max(0, (x - 1.3) / (BOW - 1.3)); return [0.5 * t ** 2.3, 0.2 + 0.38 * t ** 1.9, 0.33 * (1 - t ** 3.2 * 0.93), DECK + 0.03 * t]; }
    const t = (STEP - x) / (STEP - HEEL); return [0.075 + 0.36 * t ** 1.25, 0.25 + 0.24 * t, 0.33 * (1 - t ** 2.4 * 0.72), DECK - 0.03 * t];
  };
  const ring = (x: number): V3[] => { const [y, c, w, d] = line(x); return [[x, y, 0], [x, c, w], [x, d - 0.05, w * 0.94], [x, d, w * 0.6], [x, d, -w * 0.6], [x, d - 0.05, -w * 0.94], [x, c, -w]]; };
  {
    const under: Paint = { ...P.alloy, c: 0x8b928f, vary: 0.06 };
    hull(k, [BOW, 3.25, 2.7, 2.0, 1.3, STEP + 0.001].map(ring), (r, i) => i === 0 || i === 6 ? under : trim && (i === 2 || i === 4) ? trim : c); hull(k, [STEP, -0.6, -1.6, -2.4, HEEL].map(ring), (r, i) => i === 0 || i === 6 ? under : trim && (i === 2 || i === 4) ? trim : c);
    { const a = ring(STEP + 0.001), b = ring(STEP); k.paint(under).quad(a[0], b[0], b[1], a[1]).quad(b[0], a[0], a[6], b[6]); const e = ring(HEEL); dip(k.paint(under)).fan([...e].reverse()); k.fan(e); }
    k.paint(P.rubber); { const p = ring(BOW - 0.02); pipe(k, [[BOW - 0.12, p[3][1] + 0.01, 0.12], [BOW + 0.03, p[3][1] - 0.02, 0], [BOW - 0.12, p[3][1] + 0.01, -0.12]], 0.035, 5); }
    k.paint(P.iron); for (const x of [2.7, -2.2]) { k.box(0.16, 0.018, 0.03, x, DECK + 0.035, 0).box(0.02, 0.03, 0.02, x - 0.04, DECK, 0).box(0.02, 0.03, 0.02, x + 0.04, DECK, 0); }
    // Hatches. One is open, because one always is.
    for (const [i, x] of [1.25, 0.2, -1.55].entries()) { const up = s < 0.9 && i === 1 && z < 0; k.paint({ ...c, c: mix(c.c, 0x2b2d2c, 0.35) }).cyl(0.13, 0.008, x, DECK - 0.004, 0, 12); k.paint({ ...c, c: mix(c.c, 0xffffff, 0.12) }); k.push().move(x - 0.12, DECK + 0.01, 0).roll(up ? 1.9 : 0).cyl(0.115, 0.01, 0.12, 0, 0, 12).pop(); }
    k.paint(P.rubber); if (s > 0.4) for (const x of [0.95, 0.72, 0.49]) k.box(0.14, 0.004, 0.36, x, DECK + 0.001, 0);
    k.paint(P.steel).box(0.14, 0.4, 0.018, HEEL - 0.1, 0.32, 0).box(0.04, 0.06, 0.3, HEEL - 0.05, 0.72, 0); if (z) { rod(k, [HEEL - 0.05, 0.75, 0.13], [-1.0, 1.5, 0.05 - z * 0.72], 0.004, 3); rod(k, [HEEL - 0.05, 0.75, -0.13], [-1.0, 1.5, -0.05 - z * 0.72], 0.004, 3); }
  }
}
/** The pair of them, on speaking terms with the rest of the aeroplane by way of eight struts. Or one, and an apology. */
function floats(k: Kit, c: Paint, s: number, trim: Paint | null, lame = false) {
  const feet = lame ? [1] : [-1, 1]; for (const e of feet) k.at(0, 0, e * FZ, 0, k => float(k, c, s, trim, e * FZ));
  const S: Paint = s >= 0.84 ? { c: 0x3a4042, m: 2 } : P.steel; k.paint(S);
  const leg = (a: V3, b: V3, w = 0.085, t = 0.034) => blade(k, a, b, w, t);
  for (const z of feet) { leg([1.95, DECK, z * FZ], [1.72, 1.46, z * 0.42]); leg([-0.95, DECK - 0.01, z * FZ], [-0.92, 1.47, z * 0.42]); leg([1.95, DECK, z * FZ], [-0.8, 1.44, z * 0.43], 0.06, 0.028); k.box(0.16, 0.04, 0.12, 1.95, DECK - 0.005, z * FZ).box(0.16, 0.04, 0.12, -0.95, DECK - 0.01, z * FZ); }
  for (const x of [1.95, -0.95]) { blade(k, [x, DECK + 0.05, -FZ], [x, DECK + 0.05, FZ], 0.07, 0.032); rod(k, [x, DECK + 0.05, -FZ], [x - 0.1, 1.46, 0.4], 0.006, 3); rod(k, [x, DECK + 0.05, FZ], [x - 0.1, 1.46, -0.4], 0.006, 3); }
  // Where the other foot goes there are two baulks and a car jack.
  if (lame) for (const [x, top] of [[1.55, 1.44], [-0.92, 1.42]] as const) { k.paint(P.timber).box(0.2, 0.1, 0.46, x, top - 0.1, -0.3); for (const e of [-1, 1]) k.beam([x, top - 0.1, -0.3 + e * 0.16], [x, -0.26, -0.42 + e * 0.34], 0.1, 0.1); k.box(0.34, 0.06, 1.0, x, -0.26, -0.42).box(0.07, 0.07, 0.66, x, 0.5, -0.38); } if (lame) return;
  k.paint(P.iron); for (const [a, b] of [[0.62, 0.72], [1.02, 1.12]] as const) rod(k, [0.72, a, -FZ + 0.18], [0.72, b, -0.6], 0.013, 4); for (let i = 0; i < 3; i++) k.box(0.3, 0.022, 0.07, 0.72, 0.8 + i * 0.27, -FZ + 0.3 + i * 0.2);
}
/** A streamlined strut, broad side along the wind. */
function blade(k: Kit, a: V3, b: V3, w: number, t: number) { const f = unit(sub(b, a)), side = unit(cross(f, [1, 0, 0])), fore = cross(side, f), at = (p: V3): V3[] => ([[0.5, 0], [0.1, 0.5], [-0.5, 0], [0.1, -0.5]] as V2[]).map(([u, v]): V3 => [p[0] + fore[0] * u * w + side[0] * v * t, p[1] + fore[1] * u * w + side[1] * v * t, p[2] + fore[2] * u * w + side[2] * v * t]); loft(k, [at(a), at(b)], { flat: true }); }

const DOORS = { port: [3, 4], hold: [5, 6] } as const;
function fuselage(k: Kit, kind: Craft, s: number, body: Paint, pale: Paint, has: { glass: boolean; paint: boolean; done: boolean; engine: boolean }) {
  const rings = LINES.map(l => hoop(l)), n = rings.length, clothed = s < 0.24 ? n : Math.max(1, Math.round(n - 1 - (s - 0.24) / 0.2 * (n - 1))); // covered from this station back
  // Which strip of the section is which. 0 is starboard just above the middle, counting up and over.
  const side = (i: number) => i <= 1 || i === 12 || i === 13 ? 1 : i >= 5 && i <= 8 ? -1 : 0, upper = (i: number) => i <= 6;
  const glazed = (r: number, i: number) => r === 1 ? i >= 1 && i <= 5 : r >= 2 && r <= 3 && (i === 0 || i === 1 || i === 5 || i === 6) || (kind === 'survey' && r === 4 && (i === 0 || i === 1 || i === 5 || i === 6));
  const portDoor = (r: number, i: number) => r === 3 && (i >= 5 && i <= 8), hold = (r: number, i: number) => kind === 'mail' && r === 5 && (i <= 1 || i === 12 || i === 13), open = !has.done && s > 0.3;
  const metal: Paint = has.paint ? { c: body.c, m: 2, vary: 0.02 } : { ...P.alloy, vary: 0.05 }, band = has.paint;
  const outer = (r: number, i: number): Paint | null => {
    if (r < clothed && !(r === 0 && s > 0.55)) return null; if (glazed(r, i)) return has.glass && !(open && portDoor(r, i)) ? P.glass : null; if (open && (portDoor(r, i) || hold(r, i))) return null;
    if (r === 0) return metal; if (band && kind === 'mail') return upper(i) ? pale : body; if (band && kind === 'survey') return i >= 1 && i <= 5 ? pale : body; if (band && kind === 'duster') return r > 7 && r < 9 ? { ...P.black, m: 5 } : body; return body;
  };
  const liner: Paint = { ...pale, c: 0xc9b98e, vary: 0.03 };
  k.openSky(1); hull(k, rings, outer, (r, i) => r >= 1 && r <= 5 && r >= clothed && !glazed(r, i) && outer(r, i) ? liner : null);
  // Bones, wherever nothing covers them yet.
  // The first bay stays open a little longer than the others. Until the
  // metal goes on, its longerons are what hold the firewall to the cabin.
  const reach = Math.min(clothed, n - 1); if (clothed > 1 || s <= .55) bones(k, rings, reach, s);
  // Firewall, floor, bulkhead, and just enough furniture to sit down and worry.
  k.paint(P.steel); { const f = hoop([2.3, 0.5, 1.43, 2.5]); dip(k).fan(f); dip(k.paint(liner)).fan([...f].reverse()); }
  if (s > 0.18) { k.openSky(0.5); k.paint(Q.ply).box(3.0, 0.03, 0.92, 0.1, 1.5, 0); k.paint({ ...Q.enamel, c: 0x2f3532 }).box(0.05, 0.36, 0.86, 1.42, 2.08, 0); for (let i = 0; i < 7; i++) { k.push().move(1.39, 2.3 - (i > 3 ? 0.14 : 0), -0.33 + (i % 4) * 0.2 + (i > 3 ? 0.08 : 0)).turn(-Math.PI / 2); if (s < 0.6 && i % 3 === 0) k.paint(P.black).cyl(0.045, 0.001); else k.pitch(Math.PI / 2).paint(P.cream).cyl(0.042, 0.012, 0, 0, 0, 9); k.pop(); }
    for (const z of s > 0.45 ? [-0.24, 0.24] : [0.24]) { k.paint(P.alloy).box(0.38, 0.24, 0.36, 0.55, 1.53, z); k.paint({ ...Q.brown, c: 0x74482f }).soft(0.42, 0.1, 0.4, 0.55, 1.77, z, 0.03); k.push().move(0.36, 1.84, z).roll(0.16).soft(0.09, 0.52, 0.38, 0, 0, 0, 0.03).pop(); } k.paint(P.iron); rod(k, [1.15, 1.53, 0.24], [1.02, 2.0, 0.24], 0.014, 5); rod(k, [1.02, 2.0, 0.14], [1.02, 2.0, 0.34], 0.013, 5);
    if (s > 0.3 && s < 0.8) { k.paint(P.rope); for (let i = 0; i < 6; i++) { const z = -0.3 + i * 0.11, c = [P.mustard, P.teal, P.cream, Q.wine, P.black, P.sage][i]; k.paint({ ...c, m: 0 }); pipe(k, [[1.38, 2.18, z], [1.26, 1.95 - hash(i) * 0.12, z + 0.03], [1.2, 1.7, z + (hash(i, 2) - 0.5) * 0.2], [1.12 - hash(i, 3) * 0.2, 1.55, z + 0.06]], 0.006, 3); } } k.openSky(1); }
  if (clothed <= 4) { k.paint(has.paint ? { c: mix(body.c, 0x1c1c1c, 0.25), m: 1 } : Q.spruce); // frames round the glass
    for (const [r, i] of [[1, 1], [1, 6], [2, 0], [3, 0], [4, 0], [2, 2], [4, 2], [2, 7], [3, 7], [4, 7], [2, 5], [4, 5]] as const) { const a = rings[r][i], b = r === 1 ? rings[2][i] : rings[r][(i + 1) % SIDES]; if (r === 1) k.beam(a, b, 0.035, 0.03); else if (i === 0 || i === 7 ? true : true) k.beam(a, b, 0.03, 0.03); } for (const i of [0, 7]) k.beam(rings[1][i], rings[4][i], 0.03, 0.035); k.beam(rings[1][3], rings[2][3], 0.03, 0.03).beam(rings[1][4], rings[2][4], 0.03, 0.03); }
  if (open) { // the pilot's door is on a bench somewhere until the week it is wanted, and then it is here, tied back
    if (s > 0.7) { const c = rings[3].slice(5, 9), d = rings[4].slice(5, 9), h = c[0]; k.push().move(h[0], 0, h[2]).turn(-1.95).move(-h[0], 0, -h[2]); for (let i = 0; i < 3; i++) { const g = i === 0 || i === 1; k.paint(g ? P.glass : body).quad(c[i], c[i + 1], d[i + 1], d[i]); k.paint(g ? P.glass : liner).quad(d[i], d[i + 1], c[i + 1], c[i]); } k.pop(); }
    if (kind === 'mail' && s > 0.3) { k.paint(P.canvas); k.push().move(-1.0, 1.55, 0.18).soft(0.52, 0.3, 0.34, 0, 0, 0, 0.09).pop(); k.push().move(-0.9, 1.52, -0.2).turn(0.5).soft(0.4, 0.42, 0.3, 0, 0, 0, 0.1).pop(); }
  }
  if (s > 0.6) { k.paint(has.paint ? { c: mix(body.c, 0, 0.3), m: 2 } : P.steel); for (let i = 0; i < 5; i++) for (const z of [-1, 1]) k.box(0.02, 0.2, 0.012, 1.72 + i * 0.09, 1.72, z * 0.525); }
  void DOORS; void side;
}
/** Formers, longerons, stringers, wires. */
function bones(k: Kit, rings: V3[][], last: number, s: number) {
  k.paint({ ...Q.spruce, vary: 0.1 }); const inset = (p: V3, m: V3, q: number): V3 => [p[0], m[1] + (p[1] - m[1]) * q, m[2] + (p[2] - m[2]) * q];
  for (let r = 0; r <= last; r++) { const m: V3 = [0, (LINES[r][2] + LINES[r][3]) / 2, 0]; k.paint({ ...(r % 3 === 0 ? Q.ply : Q.spruce), vary: 0.08 }); const ring = rings[r], open = r >= 2 && r <= 4; for (let i = 0; i < SIDES; i++) { if (open && (i >= 2 && i <= 4)) continue; const a = ring[i], b = ring[(i + 1) % SIDES], c = inset(b, m, 0.9), d = inset(a, m, 0.9); k.sheet(a, b, c, d); } }
  for (let i = 0; i < SIDES; i++) { const main = i === 1 || i === 5 || i === 8 || i === 12, from = i >= 2 && i <= 4 ? 5 : 0; if (from >= last) continue; k.paint({ ...Q.spruce, vary: 0.12 }); for (let r = from; r < last; r++) k.beam(rings[r][i], rings[r + 1][i], main ? 0.034 : 0.016, main ? 0.034 : 0.02, r > from); }
  k.paint(P.steel); for (let r = 5; r < last; r++) for (const [a, b] of [[1, 12], [5, 8]] as const) { rod(k, rings[r][a], rings[r + 1][b], 0.0035, 3); rod(k, rings[r][b], rings[r + 1][a], 0.0035, 3); }
  if (s < 0.2) { k.paint(P.paper).push().move(-1.38, 2.1, -0.5).turn(Math.PI).box(0.09, 0.14, 0.003).pop(); }
}

const FIN: V2[] = [[-4.1, 2.52], [-4.28, 2.95], [-4.56, 3.4], [-4.78, 3.62], [-4.78, 2.46]], RUD: V2[] = [[-4.82, 2.02], [-5.22, 2.14], [-5.38, 2.6], [-5.32, 3.2], [-5.1, 3.66], [-4.82, 3.8]];
function tail(k: Kit, s: number, body: Paint, pale: Paint, done: boolean) {
  const clothed = s > 0.27, t = 0.034, turn = done ? 0 : 0.2;
  const slab = (pts: V2[], c: Paint, z = 0) => { const f = pts.map(([x, y]): V3 => [x, y, z + t]), b = pts.map(([x, y]): V3 => [x, y, z - t]); let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a < 0) { f.reverse(); b.reverse(); } k.paint(c); dip(k).skin([b, f], { flat: true, keep: true }); k.fan(f); k.fan([...b].reverse()); };
  const bare = (pts: V2[], m: number) => { k.paint({ ...Q.spruce, vary: 0.1 }); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; k.beam([p[0], p[1], 0], [q[0], q[1], 0], 0.034, 0.034); }); const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys); for (let i = 1; i < m; i++) { const y = lo + (hi - lo) * i / m, xs: number[] = []; pts.forEach((p, j) => { const q = pts[(j + 1) % pts.length]; if ((p[1] - y) * (q[1] - y) < 0) xs.push(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); if (xs.length > 1) k.beam([Math.min(...xs), y, 0], [Math.max(...xs), y, 0], 0.012, 0.05); } };
  if (clothed) slab(FIN, body); else bare(FIN, 5);
  k.push().move(-4.8, 0, 0).turn(turn).move(4.8, 0, 0); if (clothed) slab(RUD, s >= 0.84 ? pale : body); else bare(RUD, 7); k.paint(P.iron).box(0.03, 0.03, 0.24, -4.86, 2.3, 0); k.pop();
  for (const z of [-1, 1]) {
    const plan: V2[] = [[-3.95, 0.12], [-4.12, 1.05], [-4.36, 1.5], [-4.62, 1.62], [-4.62, 0.1]], elev: V2[] = [[-4.66, 0.14], [-4.66, 1.64], [-4.9, 1.6], [-5.08, 1.2], [-5.1, 0.42], [-4.96, 0.14]];
    k.push().move(0, 2.55, 0).pitch(Math.PI / 2); if (z < 0) k.size(1, -1, -1); // lie the shapes down flat
    if (clothed) { slab(plan, pale); k.push().move(-4.64, 0, 0).turn(z * (done ? 0 : 0.0)).move(4.64, 0, 0); slab(elev, s >= 0.84 ? body : pale); k.pop(); } else { bare(plan, 5); bare(elev, 5); } k.pop();
    k.paint(P.steel); rod(k, [-4.4, 2.55, z * 1.2], [-4.62, 3.4, 0], 0.005, 3); rod(k, [-4.4, 2.55, z * 1.2], [-4.4, 1.98, z * 0.08], 0.006, 3);
  }
  k.paint(P.rope); if (s > 0.3) for (const z of [-1, 1]) rod(k, [-4.86, 2.32, z * 0.12], [-2.6, 2.5, z * 0.37], 0.004, 3);
}

/** Half a wing, root at z 0, covered this far along (0..1). It hangs in the rafters and lies on trestles as well as flying. */
export function wing(k: Kit, z: 1 | -1, cloth: number, pale: Paint = Q.linen, main = 0x4f8288, painted = false) {
  const at = (i: number) => z * SPAN * i / RIBS, covered = Math.max(0, Math.min(RIBS, Math.round(cloth * RIBS))), A = 7, cut = 0.77;
  const nose = 0.0;
  // Cloth from the root outward. A little hollow between ribs.
  if (covered > 0) {
    k.paint({ ...pale, vary: 0.012 }); const part = (a: number, b: number, u0: number, u1: number) => { const rings: V3[][] = [], ribs: boolean[] = []; for (let i = a; i <= b; i++) { rings.push(slice(at(i), u0, u1)); ribs.push(true); if (i < b) { rings.push(slice((at(i) + at(i + 1)) / 2, u0, u1, 0.965)); ribs.push(false); } } if (rings.length > 1) loft(k, rings, { dim: r => ribs[r] ? 1 : 0.93, caps: b === RIBS || u1 < 1 }); };
    const inner = Math.min(covered, A); part(0, inner, nose, 1); if (covered > A) part(A, covered, nose, cut);
    if (covered === RIBS) { k.push(); const h = on(at(A), cut + 0.01, true); k.move(h[0], h[1] - 0.03, 0).roll(painted ? 0 : z * 0.1 + 0.08).move(-h[0], -h[1] + 0.03, 0); k.paint({ ...(painted ? { ...pale, c: main } : pale), vary: 0.02 }); loft(k, [A + 0.06, 9, 10.4, RIBS - 0.5].map(i => slice(z * SPAN * i / RIBS, cut + 0.015, 1)), { caps: true }); k.pop(); k.paint(P.iron).box(0.012, 0.16, 0.012, h[0] - 0.02, h[1] - 0.14, at(9)); }
    else if (covered < RIBS) { k.paint({ ...pale, vary: 0.03 }); // the loose end, waiting for tomorrow
      const e = at(covered), f = z * (Math.abs(e) + 0.34); for (let i = 0; i < 4; i++) { const u = i / 4, v = (i + 1) / 4; k.sheet(on(e, u, true, 0.004), on(e, v, true, 0.004), [on(e, v, true)[0], 2.86 - v * 0.05, f], [on(e, u, true)[0], 2.9 - u * 0.05, f]); } }
  }
  // Ribs and spars, where you can still see them.
  if (covered < RIBS) {
    for (let i = covered; i <= RIBS; i++) { const zz = at(i), us = [0.0, 0.05, 0.16, 0.33, 0.52, 0.74, 0.97], end = i === RIBS; k.paint({ ...Q.spruce, vary: 0.13 }); if (end) { for (let j = 0; j + 1 < us.length; j++) k.beam(on(zz, us[j], true), on(zz, us[j + 1], true), 0.02, 0.02, j > 0); continue; }
      const t = 0.011; for (const top of [true, false]) for (let j = 0; j + 1 < us.length; j++) { const a = on(zz, us[j], top), b = on(zz, us[j + 1], top), c: V3 = [b[0], b[1] + (top ? -0.022 : 0.022), zz], d: V3 = [a[0], a[1] + (top ? -0.022 : 0.022), zz]; k.sheet(a, b, c, d); if (j && j < 5) k.quad(...(top ? [[a[0], a[1], zz - t], [a[0], a[1], zz + t], [b[0], b[1], zz + t], [b[0], b[1], zz - t]] : [[b[0], b[1], zz - t], [b[0], b[1], zz + t], [a[0], a[1], zz + t], [a[0], a[1], zz - t]]).reverse() as [V3, V3, V3, V3]); }
      for (let j = 2; j < 6; j++) { const a = on(zz, us[j], j % 2 === 0), b = on(zz, us[j + 1], j % 2 !== 0), w = 0.008; k.sheet([a[0] - w, a[1], zz], [a[0] + w, a[1], zz], [b[0] + w, b[1], zz], [b[0] - w, b[1], zz]); } }
    const from = at(covered), out = z * SPAN * 0.985; const spar = (u: number, w: number) => { k.paint({ ...Q.spruce, vary: 0.06 }); const p = (q: number): V3 => { const a = on(q, u, true), b = on(q, u, false); return [a[0], (a[1] + b[1]) / 2, q]; }; k.beam(p(from), p(z * 4.4), w, 0.13).beam(p(z * 4.4), p(out), w, 0.09); }; spar(0.17, 0.045); spar(0.66, 0.036);
    k.paint(Q.spruce); for (let i = covered; i < RIBS; i++) { k.beam(on(at(i), 0.006, true, 0.004), on(at(i + 1), 0.006, true, 0.004), 0.03, 0.034, true); k.beam(on(at(i), 0.985, true), on(at(i + 1), 0.985, true), 0.03, 0.012, true); } k.paint(P.steel); for (let i = covered; i + 3 <= RIBS - 1; i += 3) { rod(k, on(at(i), 0.17, true, -0.07), on(at(i + 3), 0.66, true, -0.06), 0.004, 3); rod(k, on(at(i), 0.66, true, -0.06), on(at(i + 3), 0.17, true, -0.07), 0.004, 3); }
  }
}
function struts(k: Kit, c: Paint, waiting: boolean) {
  for (const z of [-1, 1]) { const foot: V3 = [0.5, 1.5, z * 0.5], front = on(z * 2.95, 0.17, false), rear = on(z * 2.95, 0.66, false); k.paint(c);
    if (waiting && z < 0) { // the front one has come off its fitting. A length of four-by-two is being the front one.
      k.push(); const a: V3 = [front[0], front[1] - 0.02, front[2]]; blade(k, a, [0.95, 1.92, -2.05], 0.12, 0.042); k.paint(P.rope); rod(k, [0.95, 1.95, -2.05], [0.6, 2.36, -1.55], 0.007, 3); k.paint({ ...P.paper, c: 0xd8b56a }).push().move(0.95, 1.7, -2.05).turn(0.4).box(0.09, 0.15, 0.004).pop(); k.pop();
      k.paint(P.pale); k.beam([front[0], -0.26, -2.85], [front[0], front[1] - 0.06, -2.85], 0.1, 0.1); k.box(0.42, 0.05, 0.3, front[0], front[1] - 0.06, -2.85).box(0.5, 0.06, 0.3, front[0], -0.26, -2.85); k.paint(Q.brown).box(0.4, 0.02, 0.28, front[0], front[1] - 0.012, -2.85); k.solid(0.45, 0.3, front[0], -2.85, -0.26, 3); k.paint(P.steel).box(0.1, 0.12, 0.05, foot[0], foot[1] - 0.05, foot[2] - 0.03); k.paint(c); } else blade(k, foot, front, 0.12, 0.042);
    k.paint(c); blade(k, [foot[0] - 0.12, foot[1], foot[2]], rear, 0.1, 0.038); const m: V3 = [(foot[0] + front[0]) / 2 - 0.05, (foot[1] + front[1]) / 2, (foot[2] + front[2]) / 2]; if (!(waiting && z < 0)) blade(k, m, on(z * 1.7, 0.18, false), 0.05, 0.022); k.paint(P.steel).box(0.3, 0.1, 0.05, foot[0] - 0.05, foot[1] - 0.05, foot[2]); }
}

/** Seven cylinders in a ring. It should look like something that can be understood in an afternoon. */
export function radial(k: Kit, clean = 1) {
  k.push().roll(-Math.PI / 2); k.paint({ ...P.steel, vary: 0.04 }).lathe([[0.17, -0.1], [0.25, 0], [0.25, 0.26], [0.19, 0.34], [0.13, 0.4], [0.09, 0.52], [0.05, 0.6]], 14); k.paint(P.brass); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.45; k.box(0.018, 0.03, 0.018, Math.cos(a) * 0.17, 0.35, Math.sin(a) * 0.17, { bottom: true }); } k.pop();
  for (let i = 0; i < 7; i++) { k.push().move(0.13, 0, 0).pitch(i / 7 * Math.PI * 2);
    k.paint({ c: mix(0x5b5f60, 0x3b3633, 1 - clean), m: 2, vary: 0.05 }).lathe([[0.085, 0.22], [0.085, 0.25], [0.066, 0.255], [0.098, 0.275], [0.066, 0.295], [0.1, 0.315], [0.068, 0.335], [0.104, 0.355], [0.07, 0.375], [0.108, 0.4], [0.1, 0.46], [0.05, 0.5]], 8);
    k.paint(P.steel).box(0.07, 0.06, 0.055, 0.05, 0.455, 0.045).box(0.07, 0.06, 0.055, 0.05, 0.455, -0.045); k.paint(Q.bright); rod(k, [0.14, 0.23, 0.03], [0.085, 0.47, 0.045], 0.009, 4); rod(k, [0.14, 0.23, -0.03], [0.085, 0.47, -0.045], 0.009, 4); k.paint(Q.burnt); pipe(k, [[-0.02, 0.45, 0.05], [-0.13, 0.44, 0.05], [-0.2, 0.4, 0.03]], 0.026, 5); k.pop(); }
}
function engine(k: Kit, s: number, c: Paint, done: boolean) {
  k.push().move(2.5, 2, 0); radial(k); k.paint({ c: 0x59504a, m: 2, vary: 0.06 }).push().move(-0.08, 0, 0).turn(Math.PI / 2).torus(0.41, 0.034, 0, 0, 0, 18, 5).pop(); pipe(k, [[-0.08, -0.4, 0.1], [-0.16, -0.5, 0.2], [-0.5, -0.63, 0.26], [-0.8, -0.67, 0.27]], 0.045, 7); k.paint(P.steel); rod(k, [-0.2, 0.3, 0.25], [0.02, 0.16, 0.14], 0.014, 5); rod(k, [-0.2, 0.3, -0.25], [0.02, 0.16, -0.14], 0.014, 5); rod(k, [-0.2, -0.3, 0.25], [0.02, -0.16, 0.14], 0.014, 5); rod(k, [-0.2, -0.3, -0.25], [0.02, -0.16, -0.14], 0.014, 5); k.paint(P.black).box(0.12, 0.13, 0.1, -0.12, 0.05, 0.12).box(0.12, 0.13, 0.1, -0.12, 0.05, -0.13); k.paint(P.brass).cyl(0.035, 0.1, -0.12, -0.18, 0, 8);
  // The cowl, in four pieces. How many are on tells you how the week is going.
  const PRO: V2[] = [[0.55, -0.2], [0.578, 0.1], [0.572, 0.32], [0.53, 0.45], [0.475, 0.48]], shell = (a0: number, a1: number) => { const n = 5, rings = PRO.map(([r, x]) => Array.from({ length: n + 1 }, (_, i): V3 => { const a = a0 + (a1 - a0) * i / n; return [x, Math.sin(a) * r, Math.cos(a) * r]; })), t = PRO.map(([r, x]) => Array.from({ length: n + 1 }, (_, i): V3 => { const a = a0 + (a1 - a0) * i / n; return [x, Math.sin(a) * (r - 0.014), Math.cos(a) * (r - 0.014)]; })); k.paint(c).skin(rings.map(r => [...r].reverse()), { closed: false }); k.paint({ ...P.alloy, c: 0x7d8078 }).skin(t, { closed: false }); };
  const on_ = done ? [0, 1, 2, 3] : s > 0.88 ? [0, 2, 3] : s > 0.78 ? [2, 3] : s > 0.7 ? [3] : []; for (const q of on_) shell(q * Math.PI / 2, (q + 1) * Math.PI / 2);
  if (!done && s > 0.88) { k.push().move(0, 0.57, 0).pitch(-1.15).move(0, -0.57, 0); shell(Math.PI / 2, Math.PI); k.pop(); k.paint(P.steel); rod(k, [0.1, 0.5, -0.1], [0.1, 0.82, -0.44], 0.007, 3); }
  k.pop();
}

function extras(k: Kit, kind: Craft, s: number, main: number, done: boolean) {
  const ink: Paint = { c: mix(main, 0x15181a, 0.55), m: 0, vary: 0 }, cream: Paint = { c: 0xefe5c8, m: 0, vary: 0 };
  if (kind === 'duster' && s > 0.55) { // hopper lid and the bar that makes the weather
    k.paint(P.alloy).cyl(0.2, 0.06, -1.05, 2.86, 0, 12); if (s > 0.75) { k.paint(P.steel); rod(k, [-0.75, 2.82, -4.2], [-0.75, 2.82, 4.2], 0.016, 5); for (let i = -9; i <= 9; i++) if (i % 5) k.box(0.02, 0.07, 0.02, -0.78, 2.74, i * 0.44); rod(k, [-0.75, 2.82, 0.12], [-0.95, 1.7, 0.1], 0.025, 5); } }
  if (kind === 'survey' && s > 0.6) { k.paint(P.black).cyl(0.13, 0.12, -1.1, 1.36, 0, 12); k.paint(P.glass).cyl(0.1, 0.004, -1.1, 1.355, 0, 12); }
  if (s >= 0.72 && s < 0.84) { // paper over the glass, tape along the line where the colour will stop
    k.paint({ ...P.paper, c: 0xcbb68a }); const h = LINES.map(l => hoop(l, 0.006)); for (const [r, i] of [[1, 2], [1, 3], [1, 4], [2, 0], [3, 0], [2, 6]] as const) { const a = h[r][i], b = h[r][i + 1], c = h[r + 1][i + 1], d = h[r + 1][i], n = unit(cross(sub(b, a), sub(d, a))), out = n[2] * a[2] + n[1] * (a[1] - 2) > 0; if (out) k.quad(a, b, c, d); else k.quad(d, c, b, a); } }
  if (s >= 0.84) {
    // Numbers big enough to be read by somebody on the catwalk who has lost count.
    const reg = kind === 'mail' ? '14' : kind === 'survey' ? '9' : '22'; for (const z of [1, -1]) { const u = on(z * 3.3, 0.4, true), y = u[1] + 0.012; k.paint({ ...ink, c: z < 0 && !done && s < 0.93 ? mix(ink.c, 0xe4d9ba, 0.72) : ink.c }); k.push().move(u[0] - 0.36, y + 0.004, z * 3.3).turn(-Math.PI / 2).pitch(-Math.PI / 2 - 0.045).letters(reg, 0.86, 0, 0, 0.014, { weight: 0.15 }).pop(); }
    for (const z of [1, -1]) { k.push().move(-4.98, 2.86, z * 0.037).turn(z > 0 ? 0 : Math.PI); k.paint(ink).letters(reg, 0.36, 0, 0, 0.002, { weight: 0.06 }).pop(); }
    for (const z of [1, -1]) { k.push().move(-2.3, 2.08, z * 0.404).turn(z > 0 ? -0.112 : Math.PI + 0.112); k.paint({ c: main, m: 0, vary: 0 }); if (kind === 'mail') k.letters('MAIL', 0.27, 0, -0.1, 0.012, { weight: 0.05, track: 0.6 }); k.pop(); }
  }
  if (done) { const n = { mail: 'PATIENCE', duster: 'MRS PELL', survey: 'LONG WAY ROUND' }[kind]; for (const z of [1, -1]) { k.push().move(1.9, 1.98, z * 0.538).turn(z > 0 ? 0.05 : Math.PI - 0.05); k.paint(cream).letters(n, kind === 'survey' ? 0.075 : 0.105, 0, 0, 0.004, { weight: kind === 'survey' ? 0.014 : 0.019, hand: 0.03 }).pop(); } }
  if (s >= 0.6 && s < 0.97) { k.paint({ ...Q.wine, m: 5, wind: 0.05 }); for (const p of [on(-4.9, 0.9, false), on(4.9, 0.9, false)]) k.sheet([p[0], p[1], p[2]], [p[0] - 0.05, p[1], p[2]], [p[0] - 0.05, p[1] - 0.34, p[2] + 0.02], [p[0], p[1] - 0.34, p[2] + 0.02]); }
  if (s > 0.62) { k.paint(P.steel); rod(k, on(-3.9, 0.02, true), [on(-3.9, 0, true)[0] + 0.3, lift(3.9), -3.9], 0.008, 4); for (const z of [-1, 1]) k.paint(z < 0 ? { c: 0x7c2b22, m: 3 } : { c: 0x2f6b4f, m: 3 }).ball(0.05, 0.03, 0.03, lead(5.35) - 0.12, lift(5.4) + 0.03, z * 5.42, 7, 5); }
  void plate; void mark2; void strip; void tint;
}

/** A canvas warning sock over the lower blade until Hollis clears it.
 * Double tape at the mouth, white stencil on the flat face, stitched tip. */
function hold(k: Kit, turn: number) {
  k.push().pitch(turn);
  const ring = (y: number, w: number, depth: number): V3[] => [
    [depth, y, w - .018], [depth, y, -w + .018], [depth * .5, y, -w],
    [-depth * .6, y, -w], [-depth, y, -w + .017], [-depth, y, w - .018],
    [-depth * .45, y, w], [depth * .5, y, w],
  ];
  const red: Paint = { ...P.canvas, c: 0xcd3522, vary: .035 };
  const tape: Paint = { ...P.canvas, c: 0xffecbc, vary: .01 };
  k.paint(red).skin([ring(-1.33, .079, .013), ring(-1.26, .095, .037),
    ring(-1.17, .113, .069), ring(-1.1, .117, .079), ring(-.62, .141, .079),
    ring(-.57, .143, .079), ring(-.46, .14, .079)], { caps: true, flat: true,
      paint: r => r === 2 || r === 4 ? tape : red });
  k.paint(tape).push().move(.081, -.86, 0).turn(Math.PI / 2).roll(Math.PI / 2);
  k.letters('HOLD', .114, 0, 0, .002, { weight: .018, track: .18 });
  k.pop().anchor('prop.hold', .082, -.86, 0).pop();
}

/** Two blades of laminated ash with brass along the edges that meet the spray. Axis along X, origin at the hub. */
export function floatplaneProp(o?: Options): Mesh {
  const k = new Kit(77), R = 1.27, tone = num(o, 'dull', 0, 0, 1), turn = num(o, 'turn', 0), laid = [0x5f3c25, 0x75502f, 0x5f3c25];
  for (const e of [0, Math.PI]) { k.push().pitch(e + turn); const at = (y: number, w: number, t: number, a: number): V3[] => ([[0.5, 0.1], [0.3, 0.5], [-0.25, 0.42], [-0.5, 0], [-0.2, -0.28], [0.3, -0.24]] as V2[]).map(([u, v]): V3 => { const c = Math.cos(a), s = Math.sin(a), z = u * w, x = v * t; return [x * c + z * s, y, z * c - x * s]; });
    const S: [number, number, number, number][] = [[0.0, 0.17, 0.15, 0.9], [0.16, 0.16, 0.12, 0.88], [0.36, 0.2, 0.075, 0.72], [0.66, 0.205, 0.05, 0.5], [0.95, 0.17, 0.035, 0.36], [1.15, 0.12, 0.024, 0.28], [R, 0.045, 0.014, 0.24]], rings = S.map(q => at(...q));
    hull(k, rings, (r, i) => r >= 4 && i === 0 || r === 5 && i <= 1 ? { ...P.brass, c: mix(P.brass.c, 0x6a5a3a, tone) } : { c: mix(laid[i % 3], 0x4b3a2c, tone * 0.5), m: 1, vary: 0.05 }); dip(k.paint(P.brass)).fan([...rings[6]].reverse()); k.fan(rings[6]); k.pop(); }
  k.push().roll(-Math.PI / 2); k.paint(P.steel).cyl(0.11, 0.028, 0, 0.055, 0, 12).cyl(0.11, 0.02, 0, -0.085, 0, 12); k.paint(P.brass); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.cyl(0.014, 0.018, Math.cos(a) * 0.075, 0.083, Math.sin(a) * 0.075, 6); } k.paint(P.alloy).lathe([[0.055, 0.08], [0.05, 0.13], [0.02, 0.18]], 10); k.pop();
  if (flag(o, 'hold', false)) hold(k, turn);
  k.anchor('prop.hub', 0, 0, 0).anchor('prop.tip', 0, R * Math.cos(turn), R * Math.sin(turn));
  return k.build();
}
