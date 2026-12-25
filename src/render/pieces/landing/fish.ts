// The fish tables. Zinc, knives, a hose, and at high tide the fiddler crabs
// climb the legs to see what all the fuss is about.
import { Kit, M, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { bucket, bulb, coil, crate, finish, HALF, stroke, TAU, tint } from './bits.ts';
import { SITE } from './plan.ts';

const Y = SITE.y, ZINC: Paint = tint(P.steel, 0x8d9699, { vary: 0.05 }), WET: Paint = { c: 0x747e82, m: M.metal, vary: 0.04 };
/** Middle line of the tables. Sellers stand on the river side. */
const X = 220.95;

export function fishTables(): Mesh {
  const k = new Kit(4419);
  k.ground(Y, 0.5, 0.6);
  k.at(X, Y, -13.95, 0.02, k => table(k, 0.86, 1.95, 0.88, 0)); k.at(X + 0.05, Y, -12.06, -0.045, k => table(k, 0.78, 1.55, 0.845, 1)); k.noGround();
  catchOfTheDay(k); awning(k); around(k);
  k.solid(0.9, 1.98, X, -13.95, Y, 0.9).solid(0.82, 1.6, X + 0.05, -12.06, Y, 0.9);
  k.zone('fish', 3.4, 2.4, 4.6, X, Y, -13.0, 0.7, 'open');
  k.mark('fish.0', X - 0.78, Y, -13.35, HALF).mark('fish.1', X + 0.86, Y, -12.75, -HALF + 0.15).mark('fish.2', X + 0.98, Y, -14.4, -HALF - 0.2).mark('fish.3', X - 0.74, Y, -11.85, HALF - 0.2);
  k.anchor('fish.scale', X - 0.05, Y + 1.12, -12.98).anchor('fish.slate', X + 0.5, Y + 0.6, -11.35).anchor('fish.board', X - 0.12, Y + 0.93, -14.2);
  return finish(k, [Y]);
}

/** Zinc folded over a deal top, on legs that have been cut down at different times. */
function table(k: Kit, w: number, l: number, h: number, n: number) {
  k.paint(P.timber); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.beam([a * (w / 2 - 0.09), 0, b * (l / 2 - 0.13)], [a * (w / 2 - 0.12), h - 0.08, b * (l / 2 - 0.16)], 0.075); for (const b of [-1, 1]) k.beam([-w / 2 + 0.1, 0.24, b * (l / 2 - 0.14)], [w / 2 - 0.1, 0.24, b * (l / 2 - 0.14)], 0.035, 0.08); k.beam([0, 0.24, -l / 2 + 0.14], [0, 0.24, l / 2 - 0.14], 0.08, 0.035); k.box(w - 0.08, 0.1, l - 0.1, 0, h - 0.14, 0, { top: true });
  if (n) k.paint(P.pale).boards(w - 0.16, l - 0.24, 0, 0.29, 0, { board: 0.12, along: 'z', thick: 0.02, gap: 0.02 });
  k.paint(ZINC).box(w, 0.045, l, 0, h - 0.045, 0); k.paint(tint(ZINC, 0xa3abab)); k.box(w + 0.012, 0.016, 0.02, 0, h, l / 2 - 0.004).box(w + 0.012, 0.016, 0.02, 0, h, -l / 2 + 0.004).box(0.02, 0.016, l, -w / 2 + 0.004, h, 0);
  // Where the water lies, and where the knives have been.
  k.paint(WET); for (let i = 0; i < 4; i++) { const x = (k.rand() - 0.5) * w * 0.55, z = (k.rand() - 0.5) * l * 0.75, r = 0.05 + k.rand() * 0.09; k.push().move(x, h + 0.0012 + i * 0.0002, z).size(1, 1, 1.5).lathe([[r, 0], [0.001, 0.0003]], 9, 0, 0, 0, { caps: false }).pop(); }
  k.paint(tint(ZINC, 0x5f6769, { vary: 0.1 })); for (let i = 0; i < 26; i++) { const x = (k.rand() - 0.5) * w * 0.8, z = (k.rand() - 0.5) * l * 0.85, a = (k.rand() - 0.5) * 1.3 + (k.rand() > 0.8 ? HALF : 0), s = 0.04 + k.rand() * 0.13; k.push().move(x, h + 0.0022, z).turn(a).quad([-s, 0, 0.0016], [s, 0, 0.0008], [s, 0, -0.0008], [-s, 0, -0.0016]).pop(); }
}
/** Nose toward +x, lying on its side. */
function fish(k: Kit, l: number, back: number, belly: number) {
  const st: [number, number, number][] = [[-0.38, 0.045, 0.03], [-0.16, 0.12, 0.06], [0.12, 0.15, 0.075], [0.34, 0.11, 0.065], [0.5, 0.02, 0.02]];
  k.push().size(l); const ring = ([x, w, h]: number[]): V3[] => Array.from({ length: 7 }, (_, i): V3 => { const a = i / 7 * TAU; return [x, h * (0.55 + 0.5 * Math.sin(a)), w * Math.cos(a)]; }).reverse();
  k.skin(st.map(ring), { caps: true, paint: (_, i) => ({ c: i === 2 || i === 3 ? belly : back, m: M.metal, vary: 0.05 }) }); k.paint({ c: back, m: M.metal }); k.sheet([-0.38, 0.04, 0.02], [-0.55, 0.03, 0.13], [-0.49, 0.035, 0], [-0.38, 0.04, -0.02]).sheet([-0.38, 0.04, 0.02], [-0.49, 0.035, 0], [-0.56, 0.03, -0.13], [-0.38, 0.04, -0.02]).sheet([-0.1, 0.06, -0.13], [0.15, 0.06, -0.145], [0.06, 0.05, -0.2], [-0.08, 0.05, -0.19]); k.paint(P.black).ball(0.014, 0.012, 0.014, 0.38, 0.095, -0.02, 6, 4).pop();
}
export function crab(k: Kit, s: number, shell: number, claw: number) {
  k.push().size(s); k.paint({ c: shell, vary: 0.12 }).ball(0.5, 0.2, 0.36, 0, 0.28, 0, 7, 4); k.paint({ c: claw, vary: 0.1 }); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -0.2 + i * 0.18; k.sheet([q * 0.4, 0.28, z - 0.04], [q * 0.4, 0.28, z + 0.04], [q * 0.8, 0.02, z * 1.7 + 0.03], [q * 0.8, 0.02, z * 1.7 - 0.03]); }
  k.ball(0.2, 0.11, 0.12, 0.46, 0.34, 0.34, 6, 4).ball(0.09, 0.05, 0.06, -0.38, 0.3, 0.34, 5, 3).pop();
}
function catchOfTheDay(k: Kit) {
  const y = Y + 0.882, y2 = Y + 0.847;
  // Ice in an old oven tray, and what came in on the morning tide.
  k.push().move(X + 0.12, y, -14.42); k.paint(tint(P.steel, 0x6f7678)).box(0.56, 0.06, 0.82, 0, 0, 0, { top: true }); k.paint({ c: 0xb9cdd0, m: M.glass, vary: 0.12 }); for (let i = 0; i < 30; i++) k.push().move((k.rand() - 0.5) * 0.46, 0.035 + k.rand() * 0.025, (k.rand() - 0.5) * 0.72).turn(k.rand() * 3).roll(k.rand()).box(0.05 + k.rand() * 0.03, 0.03, 0.05, 0, 0, 0, { bottom: true }).pop(); k.paint({ c: 0xa9bfc4, m: M.glass }).quad([-0.27, 0.045, 0.4], [0.27, 0.045, 0.4], [0.27, 0.045, -0.4], [-0.27, 0.045, -0.4]);
  for (const [x, z, a, l, c] of [[0.02, -0.3, 0.1, 0.4, 0x5f7076], [-0.02, -0.17, -0.06, 0.43, 0x66777a], [0.03, -0.03, 0.12, 0.36, 0x5a6b70], [-0.01, 0.22, -0.15, 0.48, 0x7c6a4c]]) k.push().move(x, 0.062, z).turn(a), fish(k, l, c, 0xb9bdb6), k.pop(); k.push().move(0.06, 0.1, 0.09).turn(0.5); fish(k, 0.3, 0x87574a, 0xc9a08c); k.pop().pop();
  // The board, the knife, half a mullet.
  k.push().move(X - 0.12, y, -13.55).turn(0.12); k.paint(tint(P.pale, 0xb59468)).soft(0.42, 0.032, 0.5, 0, 0, 0, 0.012); k.paint({ c: 0x8a4a3e, m: M.paint, vary: 0.1 }); for (const [x, z, r] of [[0.05, 0.1, 0.05], [-0.06, -0.06, 0.035]]) k.lathe([[r, 0], [0.001, 0.0003]], 8, x, 0.0335, z, { caps: false }); k.push().move(0.02, 0.034, 0.02).turn(1.3); fish(k, 0.34, 0x66777a, 0xc4b9ac); k.pop(); k.paint(P.steel).push().move(-0.13, 0.04, -0.12).turn(0.6).box(0.2, 0.004, 0.026, 0.12, 0, 0).paint(tint(P.timber, 0x5b3a28)).soft(0.12, 0.018, 0.024, -0.04, -0.006, 0, 0.006).pop().pop();
  // Crabs that have not agreed to anything, in a split-oak basket.
  k.push().move(X + 0.18, y2, -11.85); basket(k, 0.24, 0.2, 0xa98a55); for (let i = 0; i < 6; i++) k.push().move(Math.cos(i * 1.1) * 0.12, 0.13 + (i % 2) * 0.035, Math.sin(i * 1.1) * 0.12).turn(i * 1.9).pitch((k.rand() - 0.5) * 0.7), crab(k, 0.13, i % 2 ? 0x4a6a6e : 0x56685a, i % 3 ? 0x8a5a3e : 0x5a7f94), k.pop(); k.push().move(0.2, 0.205, 0.05).turn(1).roll(-0.5); crab(k, 0.13, 0x4f6d70, 0x9a5a3a); k.pop().pop();
  // Wrapping, string, a tin of change with a stone on it.
  k.push().move(X - 0.24, y2, -11.62); k.paint(tint(P.paper, 0xc9ae80)).push().move(0, 0.07, 0).pitch(HALF).cyl(0.062, 0.42, 0, -0.21, 0, 11).pop().sheet([0.06, 0.05, -0.2], [0.06, 0.05, 0.2], [0.24, 0.004, 0.2], [0.24, 0.004, -0.2]); k.pop(); k.paint(P.rope).ball(0.045, 0.04, 0.045, X - 0.2, y2 + 0.038, -12.06, 9, 6); k.paint(tint(P.oxblood, 0x6d3a2c, { m: M.metal })).lathe([[0.055, 0], [0.056, 0.07], [0.05, 0.07], [0.05, 0.03]], 12, X - 0.22, y2, -12.4, { caps: false }); k.paint(P.brass); for (let i = 0; i < 6; i++) k.cyl(0.013, 0.004, X - 0.22 + (k.rand() - 0.5) * 0.05, y2 + 0.03 + i * 0.004, -12.4 + (k.rand() - 0.5) * 0.05, 8);
}
function basket(k: Kit, r: number, h: number, c: number) {
  const n = 14; k.paint({ c, m: M.rope, vary: 0.05 }); k.lathe([[r * 0.8, 0], [r * 0.97, h * 0.5], [r, h]], n, 0, 0, 0, { caps: false, flat: true }).lathe([[r * 0.98, h], [r * 0.93, h * 0.5], [r * 0.78, 0.01], [0.001, 0.01]], n, 0, 0, 0, { caps: false }); k.push().move(0, h, 0).pitch(HALF).torus(r, 0.012, 0, 0, 0, n, 4).pop().push().move(0, h * 0.45, 0).pitch(HALF).torus(r * 0.965, 0.009, 0, 0, 0, n, 4).pop();
}
function awning(k: Kit) {
  // A jib that lost an argument. Kept low: there is a window behind that needs its view.
  const x0 = X - 1.28, x1 = X + 1.42, z0 = -15.25, z1 = -11.0, at = (u: number, v: number): V3 => { const sag = 0.2 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.05 * Math.sin(v * Math.PI * 3) * u; return [x0 + (x1 - x0) * u + 0.07 * Math.sin(v * Math.PI) * (u < 0.5 ? 1 : -1), Y + 2.02 + 0.36 * u - 0.1 * v - sag, z0 + (z1 - z0) * v]; };
  const n = 7, m = 9, c = [0xcdbf9d, 0xc4b591, 0xcdbf9d, 0xbfae88]; for (const up of [1, -1]) { k.openSky(up > 0 ? 1 : 0.7); const rows = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j): V3 => { const p = at(i / n, j / m); return [p[0], p[1] - (up < 0 ? 0.006 : 0), p[2]]; })); k.paint({ c: c[0], m: M.cloth, wind: 0.12 }).skin(up > 0 ? rows.map(r => [...r].reverse()) : rows, { closed: false, flat: true, paint: (_, i) => ({ c: c[(up > 0 ? m - 1 - i : i) % 4], m: M.cloth, wind: 0.12, vary: 0.03 }) }); }
  k.openSky(1); const patch = (u: number, v: number, s: number, col: number) => { const p = at(u, v), q = at(u + s, v), r = at(u + s, v + s * 0.7), t = at(u, v + s * 0.7); k.paint({ c: col, m: M.cloth, wind: 0.12 }); const up = (a: V3): V3 => [a[0], a[1] + 0.012, a[2]]; k.quad(up(t), up(r), up(q), up(p)); }; patch(0.3, 0.25, 0.2, 0xa9906a); patch(0.66, 0.62, 0.16, 0x7d8a86); patch(0.12, 0.72, 0.14, 0xb39f74);
  // Hem scallops nobody asked for, along the customers' side.
  k.paint({ c: 0xbfae88, m: M.cloth, wind: 0.3 }); for (let j = 0; j < 16; j++) { const a = at(1, j / 16), b = at(1, (j + 1) / 16); k.sheet([a[0] + 0.01, a[1] - 0.1, a[2] + 0.05], [b[0] + 0.01, b[1] - 0.1, b[2] - 0.05], b, a); }
  // Spars: an oarsman's idea of upright. Stays go down to rings in the stone.
  for (const [u, v, dx, dz] of [[0, 0, -0.1, -0.12], [0, 1, -0.06, 0.14], [1, 0, 0.12, -0.05], [1, 1, 0.06, 0.1]]) { const p = at(u, v), foot: V3 = [p[0] + dx, Y, p[2] + dz]; k.paint(tint(P.pale, u ? 0x8d7250 : 0x7a6349)).tube([foot, [p[0], p[1] + 0.1, p[2]]], t => 0.036 - 0.01 * t, 7); k.paint(P.rope).tube([[p[0], p[1] + 0.04, p[2]], [p[0] + dx * 6, Y + 0.05, p[2] + dz * 5.2]], 0.006, 4, false); k.paint(P.rust).push().move(p[0] + dx * 6, Y + 0.035, p[2] + dz * 5.2).torus(0.035, 0.007, 0, 0, 0, 9, 4).pop(); k.solid(0.1, 0.1, foot[0], foot[2], Y, 2, true); }
  k.paint(tint(P.pale, 0x8d7250)); for (const u of [0, 1]) k.beam([at(u, 0)[0], at(u, 0)[1] + 0.02, z0 - 0.06], [at(u, 1)[0], at(u, 1)[1] + 0.02, z1 + 0.06], 0.04);
  // Light on a flex that has been taped more than once.
  const b = at(0.5, 0.42); k.paint(P.black).sag([at(0, 0.02)[0], at(0, 0.02)[1] - 0.03, z0], [b[0], b[1] - 0.05, b[2]], 0.1, 0.006, 7, 4).beam([b[0], b[1] - 0.04, b[2]], [b[0], b[1] - 0.22, b[2]], 0.008); k.paint(tint(P.sky, 0x5f8090)).lathe([[0.15, -0.3], [0.13, -0.26], [0.045, -0.2], [0.02, -0.17]], 12, b[0], b[1], b[2], { caps: false }); k.paint(P.cream).lathe([[0.02, -0.18], [0.045, -0.21], [0.147, -0.302]], 12, b[0], b[1], b[2], { caps: false }); bulb(k, b[0], b[1] - 0.29, b[2], 0.045, { ...P.lamp, glow: 0.6 }); k.light(b[0], b[1] - 0.4, b[2], { r: 6.5, p: 0.95, name: 'fish.lamp' });
  // Spring scale with a shaving mirror's worth of dial.
  const s = at(0.44, 0.53); k.paint(P.iron).beam([s[0], s[1], s[2]], [s[0], s[1] - 0.24, s[2]], 0.008); k.push().move(s[0], s[1] - 0.36, s[2]).turn(HALF); k.paint(tint(P.cream, 0xd6c8a6)).push().pitch(HALF).cyl(0.115, 0.05, 0, -0.025, 0, 16).pop(); k.paint(P.brass).torus(0.115, 0.009, 0, 0, 0.022, 16, 4); k.paint(P.black); for (let i = 0; i < 12; i++) k.push().roll(-i / 12 * TAU).box(0.004, i % 3 ? 0.012 : 0.022, 0.001, 0, 0.082, 0.026).pop(); k.paint(P.oxblood).push().roll(-0.7).box(0.005, 0.08, 0.001, 0, -0.01, 0.028).pop(); k.paint(P.iron); for (const a of [0, 2.1, 4.2]) k.beam([0, -0.115, 0], [Math.cos(a) * 0.16, -0.4, Math.sin(a) * 0.16], 0.004); k.paint(ZINC).lathe([[0.06, -0.45], [0.14, -0.43], [0.175, -0.39], [0.168, -0.39], [0.135, -0.422], [0.001, -0.44]], 14, 0, 0, 0, { caps: false }); k.push().move(0.02, -0.43, 0).turn(0.4); fish(k, 0.27, 0x66777a, 0xb9bdb6); k.pop().pop();
}
function around(k: Kit) {
  // Prices. Chalk, so they can come down when he feels like it.
  k.push().move(X + 0.5, Y, -11.12).turn(HALF - 0.25).pitch(-0.16); k.paint(P.timber).box(0.05, 0.84, 0.03, -0.27, 0, -0.012).box(0.05, 0.84, 0.03, 0.27, 0, -0.012).box(0.58, 0.05, 0.03, 0, 0.79, -0.012).box(0.58, 0.05, 0.03, 0, 0.16, -0.012); k.paint(tint(P.slate, 0x2c3436, { vary: 0 })).quad([-0.245, 0.2, 0], [0.245, 0.2, 0], [0.245, 0.79, 0], [-0.245, 0.79, 0]); k.paint({ c: 0xcfd3cc, m: M.paper, vary: 0 }); const row = (t: string, p: string, y: number) => { k.letters(t, 0.052, -0.225, y, 0.004, { align: 'left', weight: 0.008, hand: 0.07 }); if (p) k.letters(p, 0.052, 0.225, y, 0.004, { align: 'right', weight: 0.008, hand: 0.07 }); }; row('MULLET', '1.10', 0.69); row('CRAB', '.40', 0.6); row('EEL', 'ASK', 0.51); row('SHRIMP', '2.25', 0.42); stroke(k, [[-0.24, 0.44], [0.0, 0.452]], 0.007, 0.0045); k.letters('GOT NO SHRIMP', 0.042, -0.222, 0.33, 0.004, { align: 'left', weight: 0.0065, hand: 0.09 }); k.paint({ c: 0x9fc0b8, m: M.paper, vary: 0 }); stroke(k, [[-0.1, 0.245], [0.02, 0.27], [0.1, 0.245], [0.14, 0.27], [0.14, 0.225], [0.1, 0.245], [0.0, 0.225], [-0.1, 0.245]], 0.006, 0.004); k.pop(); k.solid(0.2, 0.6, X + 0.5, -11.12, Y, 0.85);
  // Hose, standpipe, and the river's own drainage.
  const hx = X - 1.5, hz = -14.75; k.paint(P.iron).beam([hx, Y, hz], [hx, Y + 0.8, hz], 0.045).beam([hx, Y + 0.74, hz], [hx + 0.14, Y + 0.72, hz], 0.03); k.paint(P.brass).push().move(hx, Y + 0.84, hz).pitch(HALF).torus(0.035, 0.008, 0, 0, 0, 9, 4).pop(); const green = tint(P.rubber, 0x3f5a46, { vary: 0.05 }); k.paint(green).tube([[hx + 0.14, Y + 0.71, hz], [hx + 0.2, Y + 0.45, hz + 0.05], [hx + 0.26, Y + 0.1, hz + 0.2], [hx + 0.4, Y + 0.025, hz + 0.55], [hx + 0.34, Y + 0.025, hz + 1.15]], 0.017, 6, false); coil(k, hx + 0.3, Y, hz + 1.45, 0.3, 3, green, 0.017); k.tube([[hx + 0.58, Y + 0.02, hz + 1.5], [hx + 0.75, Y + 0.02, hz + 2.1], [hx + 0.6, Y + 0.03, hz + 2.6]], 0.017, 6); k.paint(P.brass).push().move(hx + 0.6, Y + 0.03, hz + 2.6).pitch(HALF).cyl(0.014, 0.11, 0, 0, 0, 7, 0.009).pop(); k.solid(0.12, 0.12, hx, hz, Y, 0.9, true);
  k.paint({ c: 0x3a3c40, m: M.metal, vary: 0.02 }); for (const [x, z, rx, rz] of [[X - 0.85, -12.3, 0.5, 0.75], [X - 1.35, -12.0, 0.42, 0.34], [X - 2.1, -11.85, 0.5, 0.16], [X - 2.9, -11.8, 0.6, 0.1]]) k.push().move(x, Y + 0.0125, z).size(rx, 1, rz).lathe([[1, 0], [0.001, 0.0002]], 15, 0, 0, 0, { caps: false }).pop();
  // Baskets waiting their turn, one with an opinion about it.
  k.push().move(X - 0.1, Y + 0.315, -12.5); basket(k, 0.2, 0.17, 0x8f7a52); k.pop(); k.push().move(X + 0.98, Y, -15.35); basket(k, 0.27, 0.26, 0xa98a55); k.pop().push().move(X + 1.0, Y + 0.26, -15.33).turn(0.5).roll(0.12); basket(k, 0.26, 0.22, 0x94805a); k.pop(); k.solid(0.56, 0.56, X + 0.98, -15.35, Y, 0.5, true);
  k.push().move(X - 0.95, Y, -14.1).turn(0.2); crate(k, 0.44, 0.42, 0.34, tint(P.pale, 0x9b8a6a)); k.paint({ c: 0x55707c, m: M.cloth }).soft(0.4, 0.05, 0.3, 0, 0.42, 0, 0.02).pop(); k.solid(0.44, 0.34, X - 0.95, -14.1, Y, 0.47); bucket(k, X - 0.62, Y, -11.15, tint(P.steel, 0x7f8c90), 0.15, 0.27); k.push().move(X - 0.62, Y + 0.24, -11.15).turn(0.8).roll(1.1); fish(k, 0.3, 0x5f7076, 0xb9bdb6); k.pop();
  // Apron over the head rope, by its strings, doing its best.
  { const [u, v] = [1, 0.09], p: V3 = [X + 1.42 + 0.02, Y + 2.02 + 0.36 - 0.1 * v + 0.03, -15.25 + 4.25 * v]; k.paint(P.rope).beam([p[0], p[1], p[2] - 0.02], [p[0] + 0.03, p[1] - 0.24, p[2] - 0.1], 0.006).beam([p[0], p[1], p[2] + 0.02], [p[0] + 0.03, p[1] - 0.24, p[2] + 0.1], 0.006); k.paint(tint(P.canvas, 0x5c7378, { wind: 0.2 })).sheet([p[0] + 0.05 * u, p[1] - 1.02, p[2] - 0.2], [p[0] + 0.07, p[1] - 1.0, p[2] + 0.19], [p[0] + 0.03, p[1] - 0.54, p[2] + 0.2], [p[0] + 0.03, p[1] - 0.55, p[2] - 0.2]).sheet([p[0] + 0.03, p[1] - 0.55, p[2] - 0.2], [p[0] + 0.03, p[1] - 0.54, p[2] + 0.2], [p[0] + 0.03, p[1] - 0.24, p[2] + 0.11], [p[0] + 0.03, p[1] - 0.24, p[2] - 0.11]); }
  // High tide.
  for (const [x, y, z, a, up] of [[X + 0.34, 0.33, -12.99, 0, 1], [X - 0.31, 0.2, -12.98, 2, 1], [X - 0.28, 0.52, -12.73, 1, 1], [X - 0.55, 0, -12.7, 0.6, 0], [X - 0.95, 0, -12.95, 2.2, 0], [X - 1.7, 0, -12.2, 1.2, 0], [X + 0.32, 0.13, -14.77, 0.3, 1]] as const) { k.push().move(x, Y + y, z).turn(a); if (up) k.move(0, 0, 0.045).pitch(HALF); crab(k, 0.05, 0x5b4a5c, 0xe0c9a0); k.pop(); }
}
