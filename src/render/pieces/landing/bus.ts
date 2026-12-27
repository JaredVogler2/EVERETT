// The station bus. Ten seats, one opinionated gearbox. Front is +X, the kerb and
// the door are on +Z, the road is y = 0. She waits at LAND.bus turned right
// round (180), looking down the pier, so whoever drives can see who is running.
//
// This is all of her that shows from the street, and the bulk of what is inside:
// cabin.ts lays the inside over it for whoever is in her or near enough to look in.
import { Kit, lerp3, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { screw, HALF, loft, piped, smoother, steps } from '../handwork.ts';
import { finish, tint } from './bits.ts';
import { ARCH, BLACK, brow, BUS, CHROME, CREAM, crown, DOOR, DOORCELL, eaves, ENAMEL, F, GASKET, glazed, half, HIDE, INK, inward, LAST, LEVELS, LINING, MIRROR, N, plan, PRIMER, round, run, screen, TEAL, TRIM, turned, VARNISH, web, WIN, windows, WINDOWS, WING, WINGS, type Pane } from './busplan.ts';
import { cabin, dashboard } from './cabin.ts';
import { flat } from './plan.ts';
export { BUS } from './busplan.ts';

const LINO: Paint = { c: 0x4a4137, m: M.paint, v: 3, vary: .02 }, MUSTARD = tint(P.mustard, 0xb08a42, { m: M.paint });
/** Where the lino lies. The slats down the middle of it come up to F. */
const LOW = F - .010;

/** A few places where the world has pressed back. */
const DENTS: [V3, number, number][] = [[[-2.7, 0.75, 1.08], 0.42, 0.06], [[0.1, 0.95, -1.08], 0.34, 0.035], [[-3.28, 0.9, -0.4], 0.35, 0.05], [[-1.0, 2.6, 0.7], 0.4, 0.04]];
function dent(p: V3): V3 { let [x, y, z] = p; for (const [c, r, deep] of DENTS) { const d = Math.hypot(x - c[0], y - c[1], z - c[2]); if (d < r) { const f = deep * (1 - d / r); x -= Math.sign(c[0] + 0.8) * (Math.abs(c[0]) > 3 ? f : 0); y -= c[1] > 2.4 ? f : 0; z -= Math.abs(c[2]) > 0.9 ? Math.sign(c[2]) * f : 0; } } return [x, y, z]; }

/** A roof or a ceiling. Its pattern is unrolled from the ridge, so that it doesn't swirl. */
function vault(k: Kit, sides: V3[][], inside: boolean) {
  // The last ring closes onto a line down the middle.
  const last = sides[sides.length - 1], rings = [...sides, last.map((p): V3 => [p[0], p[1] + .004, 0])], n = rings.length - 1, top = rings[n], far = rings.map(r => r.map(() => 0)), way = top.map((q, i): V2 => { const dx = rings[0][i][0] - q[0], dz = rings[0][i][2] - q[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; }); for (let r = n - 1; r >= 0; r--) for (let i = 0; i < N; i++) far[r][i] = far[r + 1][i] + Math.hypot(rings[r][i][0] - rings[r + 1][i][0], rings[r][i][1] - rings[r + 1][i][1], rings[r][i][2] - rings[r + 1][i][2]);
  k.net(n, N, (r, c) => { const i = (inside ? N - c : c) % N, p = rings[r][i], a = rings[r][(i + 1) % N], b = rings[r][(i + N - 1) % N], u = rings[Math.min(n, r + 1)][i], d = rings[Math.max(0, r - 1)][i], s = inside ? -1 : 1, X = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], Y = [u[0] - d[0], u[1] - d[1], u[2] - d[2]], m: V3 = [(X[1] * Y[2] - X[2] * Y[1]) * s, (X[2] * Y[0] - X[0] * Y[2]) * s, (X[0] * Y[1] - X[1] * Y[0]) * s], l = Math.hypot(...m); return { p, n: l < 1e-9 || r === n ? [0, s, 0] : [m[0] / l, m[1] / l, m[2] / l], u: top[i][0] + way[i][0] * far[r][i], v: top[i][2] + way[i][1] * far[r][i] }; });
}
/** How much sky there is, and with that whether it is her outside. */
const under = (k: Kit, v: number) => k.openSky(v).outside(v > .8);
function shell(k: Kit) {
  const out = LEVELS.map(([y, d]) => plan(y, d).map(dent)), inn = LINING.map(([y, d]) => plan(y, d));
  // Strips run from the back edge of the door round to its front edge.
  const from = DOORCELL + 1, order = Array.from({ length: N }, (_, i) => (from + i) % N), strip = (ring: V3[]) => order.map(i => ring[i]);
  const band = (a: number, b: number, paint: Paint) => k.paint(paint).skin(out.slice(a, b + 1).map(strip), { closed: false });
  under(k, 0.95).ground(0.1, 0.5, 0.62); band(2, 3, TEAL);
  const cut = [ARCH, N - 1 - ARCH].map(i => (i - from + N) % N).sort((a, b) => a - b), ends = [0, cut[0] + 1, cut[1] + 1], stops = [cut[0], cut[1], N - 1];
  ends.forEach((a, i) => k.paint(TEAL).skin(out.slice(0, 3).map(r => strip(r).slice(a, stops[i] + 1)), { closed: false }));
  arch(k, -1, out, ARCH, ARCH + 1); arch(k, 1, out, N - ARCH, N - 1 - ARCH); k.noGround(); band(3, 4, MUSTARD); under(k, 1).paint(CREAM); vault(k, out.slice(WIN + 1), false);
  under(k, 0.3).ground(F, 0.7, 0.6); k.paint(TRIM).skin(inn.slice(1, 4).reverse().map(strip), { closed: false }); k.paint(VARNISH).skin(inn.slice(3, 5).reverse().map(strip), { closed: false }); k.noGround().paint(ENAMEL); vault(k, inn.slice(WIN + 1), true);
  // The posts between the windows, and what is round the door. Where there are several together they turn a corner.
  for (let i = 0, n = 1; i < N; i += n) {
    n = 1; if (glazed(i)) continue; if (i !== DOORCELL) while (i + n < N && !glazed(i + n) && i + n !== DOORCELL) n++;
    if (n > 1) { /* In courses, or the light folds each of them across a corner. */ const at = (r: V3[][], y: number) => Array.from({ length: n + 1 }, (_, q) => lerp3(r[WIN][(i + q) % N], r[WIN + 1][(i + q) % N], y)), up = steps(6); under(k, 0.95).paint(CREAM).skin(up.map(y => at(out, y)), { closed: false }); under(k, 0.35).paint(ENAMEL).skin(up.map(y => at(inn, 1 - y)), { closed: false }); continue; }
    const j = (i + 1) % N, a = out[WIN][i], b = out[WIN][j], c = out[WIN + 1][j], d = out[WIN + 1][i], A = inn[WIN][i], B = inn[WIN][j], C = inn[WIN + 1][j], D = inn[WIN + 1][i];
    if (i !== DOORCELL) { under(k, 0.95).paint(CREAM).quad(a, b, c, d); under(k, 0.35).paint(ENAMEL).quad(B, A, D, C); } else under(k, 0.7).paint(CREAM).quad(D, d, c, C).quad(A, a, d, D).quad(b, B, C, c);
  }
  // The windscreen is flat and so is the back window. What they stand in isn't, quite.
  for (const { i, j } of WINDOWS) if (j - i > 1) for (const [ring, sky, p] of [[out, .95, CREAM], [inn, .35, VARNISH]] as const) for (const y of [WIN, WIN + 1]) { const at = (q: number) => ring[y][q % N]; under(k, sky).paint(p); for (let q = i + 1; q < j; q++) k.tri(at(i), at(q), at(q + 1)).tri(at(i), at(q + 1), at(q)); }
  windows(k, out, inn, w => {
    const { x0, y0, x1, y1, r, deep, sort } = w, seg = sort === 'quarter' ? 6 : 7, loop = turned(x0, y0, x1, y1, r, seg), room = turned(x0 - .012, y0 - .012, x1 + .012, y1 + .012, r + .012, seg), g = -.012;
    under(k, 0.95).paint(CREAM); web(k, w.out, 0, loop); under(k, 0.36).paint(ENAMEL); web(k, w.inn, deep, room, true);
    under(k, 0.5).paint(VARNISH); for (let i = 0; i + 1 < loop.length; i++) { const a = loop[i].p, b = loop[i + 1].p, c = room[i + 1].p, d = room[i].p; k.quad([...a, 0], [...b, 0], [...c, deep], [...d, deep], i > 0); }
    // Rubber on the outside of the glass, and glass.
    under(k, 0.9).paint(GASKET); round(k, loop, 0, [[[-.011, .012], [-.011, -.003], [-.006, -.009], [.003, -.010], [.010, -.006], [.012, 0]]], false);
    const over = .006, w2 = x1 - x0; if (sort !== 'side') { k.clear(x0 - over, y0 - over, x1 + over, y1 + over, g); return; }
    // Beside the driver it is one pane that winds down into the door that isn't there. It is only up when it rains.
    if (w.front) { k.clear(x0 - over, y0 - over, x1 + over, y0 + .026, g); under(k, .7).paint(CHROME).box(w2 + .012, .008, .010, (x0 + x1) / 2, y0 + .022, g); return; }
    // The big panes are fixed. The two over them slide past each other, and somebody has always just slid one.
    const bar = y0 + (y1 - y0) * .69, gone = [.05, .22, .09, .31, .07, .16, .12][Math.floor(k.rand() * 7)] * (w2 > .8 ? 1 : .4), mid = (x0 + x1) / 2; k.clear(x0 - over, y0 - over, x1 + over, bar, g); k.clear(x0 - over, bar, mid + .02, y1 + over, g + .003).clear(mid - .02 - gone, bar, x1 + over - gone, y1 + over, g - .010);
    under(k, 0.7).paint(CHROME).box(w2 + .012, .020, .030, mid, bar - .010, g - .004).box(.014, y1 - bar + .006, .008, mid + .014, bar, g + .003).box(.014, y1 - bar + .006, .008, mid - .014 - gone, bar, g - .010).box(.010, y1 - bar + .006, .008, x1 - gone, bar, g - .010);
  });
  // Gutter, and the seam where the two halves of the roof were not quite the same width.
  under(k, 1).paint(tint(CREAM, 0xc9bb9c)); { const ring = out[WIN + 2].map(([x, y, z]): V3 => [x, y, z * 1.008]); k.tube([...ring, ring[0], ring[1]], .013, 6, false); }
  k.beam([-1.38, 2.33, -1.0], [-1.38, 2.62, -0.72], 0.02, 0.008).beam([-1.38, 2.62, -0.72], [-1.38, 2.765, -0.2], 0.02, 0.008).beam([-1.38, 2.765, -0.2], [-1.38, 2.765, 0.2], 0.02, 0.008).beam([-1.38, 2.765, 0.2], [-1.38, 2.62, 0.72], 0.02, 0.008);
  // Door posts.
  under(k, 0.8).paint(CREAM); for (const [x, z] of [[DOOR.x0 - 0.02, 1.05], [DOOR.x1 + 0.02, 1.015]]) k.box(0.05, 1.86, 0.1, x, 0.34, z);
}

/** The side cut away over a back wheel, with its rolled lip and the tin box behind. */
function arch(k: Kit, s: number, out: V3[][], front: number, back: number) {
  const x = BUS.axle.rear, r = 0.53, n = 12, z = (y: number) => 1.08 - (y < 0.62 ? 0.035 - 0.023 * (y - 0.3) / 0.32 : 0.012 * (0.98 - y) / 0.36);
  const at = (i: number, y = 0.36 + Math.sin(Math.PI * i / n) * r * 1.04): V3 => dent([x + Math.cos(Math.PI * i / n) * r, y, s * z(y)]), deep = (i: number): V3 => { const p = at(i); return [p[0], p[1], s * 0.7]; };
  const q = (a: V3, b: V3, c: V3, d: V3) => s > 0 ? k.quad(a, b, c, d) : k.quad(b, a, d, c);
  k.paint(TEAL); q(at(0, 0.3), out[0][front], out[2][front], at(0, 0.98)); q(out[0][back], at(n, 0.3), at(n, 0.98), out[2][back]);
  for (let i = 0; i < n; i++) q(at(i + 1), at(i), at(i, 0.98), at(i + 1, 0.98));
  k.tube([at(0, 0.3), ...Array.from({ length: n + 1 }, (_, i) => at(i)), at(n, 0.3)].map(([a, b, c]): V3 => [a, b, c + s * 0.006]), 0.02, 5, false);
  k.openSky(0.22).paint(P.black); for (let i = 0; i < n; i++) { q(at(i), at(i + 1), deep(i + 1), deep(i)); const c: V3 = [x, 0.24, s * 0.7]; s > 0 ? k.tri(c, deep(i), deep(i + 1)) : k.tri(c, deep(i + 1), deep(i)); } k.openSky(0.95);
}

function nose(k: Kit) {
  k.outside();
  // Bonnet: a loaf tapering to the grille, hinged down the middle.
  const rib = (x: number, w: number, h: number, lo: number): V3[] => { const top = steps(10, 0, HALF).map((a): V2 => [w * Math.cos(a) ** .72, h - .30 + .304 * Math.sin(a) ** .72]), one: V2[] = [[w * 1.04, lo], [w * 1.015, (lo + h - .30) / 2], ...top]; return [...one.map(([z, y]): V3 => [x, y, -z]), ...one.slice(0, -1).reverse().map(([z, y]): V3 => [x, y, z])]; };
  const st = smoother([[1.6, .66, 1.44], [2.1, .56, 1.42], [2.6, .46, 1.37], [2.94, .40, 1.30], [3.025, .36, 1.25]], 4), ribs = st.map(([x, w, h], i) => rib(x, w, h, .57).map((p): V3 => { const skin = brow(p[1], p[2], true) - .012; return [i ? Math.max(p[0], skin + .012 * i) : skin, p[1], p[2]]; })); k.openSky(1).ground(.4, .5, .6).paint(TEAL).skin(ribs, { closed: false }).noGround();
  k.paint(CHROME).tube(st.map(([x, , h]): V3 => [Math.max(x, 1.69), h + .006, 0]), .0085, 7); k.paint(BLACK); for (const s of [-1, 1]) { k.tube(st.map(([x, w, h]): V3 => [Math.max(x, 1.605), h - .305, s * (w + .001)]), .0032, 4, false); for (let i = 0; i < 9; i++) { const x = 1.80 + i * .084, w = .625 - i * .0165; k.push().move(x, .87, s * (w + .004)).turn(s > 0 ? .2 : Math.PI - .2).roll(s * .10); k.paint(TEAL).skin([[-.022, 0], [-.012, .011], [.006, .014], [.020, .002]].map(([a, z]): V3[] => [[a, .004, z], [a, .205, z]]), { closed: false }); k.paint(BLACK).quad([.020, .004, .001], [.028, .004, .0005], [.028, .205, .0005], [.020, .205, .001]); k.pop(); } k.paint(CHROME); k.push().move(2.76, 1.03, s * .452).turn(s > 0 ? .22 : Math.PI - .22).soft(.10, .022, .018, 0, 0, .008, .006).pop(); }
  // Grille. Somebody has replaced one bar with a length of curtain rail.
  k.push().move(3.03, 0, 0); const g = smoother(([[0, .60, .35], [0, .86, .365], [0, 1.03, .352], [0, 1.16, .28], [0, 1.228, .15], [0, 1.245, 0], [0, 1.228, -.15], [0, 1.16, -.28], [0, 1.03, -.352], [0, .86, -.365], [0, .60, -.35], [0, .525, -.22], [0, .505, 0], [0, .525, .22]] as V3[]).reverse(), 3, true), ring = [...g, g[0]], out = ring.map(([, y, z]): V3 => { const l = Math.hypot(y - .87, z) || 1; return [0, (y - .87) / l, z / l]; });
  k.paint(BLACK).fan(g.map(([, y, z]): V3 => [-.012, y, z])); k.paint(CHROME); run(k, ring, out, [[[-.022, .0], [-.018, .020], [-.004, .032], [.014, .032], [.028, .018], [.034, -.01], [.036, -.06]]], [-.2, 1], { closed: true });
  for (let i = -8; i <= 8; i++) { const z = i * .0385, q = Math.abs(z / .372), h = .345 * (1 - q ** 3.2) ** .5 + .012; k.paint(i === 5 ? P.brass : CHROME).tube([[.008, .872 - h, z], [.016, .872, z], [.008, .872 + h * .985, z]], i === 5 ? .0075 : .0062, 6, false); } k.paint(CHROME).tube([[.012, .872, -.350], [.022, .872, 0], [.012, .872, .350]], .008, 6, false); k.push().move(.026, 1.196, 0).turn(HALF); k.paint({ c: 0x2f5a57, m: M.paint, v: 2, vary: 0 }).soft(.092, .040, .010, 0, -.020, 0, .004).paint(P.brass).letters('BW', .024, 0, -.012, .006, { weight: .0055 }).pop(); k.pop();
  // Wings, sweeping back to the step.
  for (const s of [-1, 1]) {
    const line: V2[] = [[2.9, .58], [2.86, .75], [2.72, .9], [2.5, .99], [2.25, 1.0], [2.0, .93], [1.8, .76], [1.62, .55], [1.44, .44]], bash = (x: number) => s < 0 && x > 2.35 && x < 2.95 ? .045 * Math.sin((x - 2.35) / .6 * Math.PI) : 0;
    const w = loft(line.map(([x, y]): V3[] => { const back = x < 1.5; return [[x, y - .02, s * .40], [x, y + .028, s * .60], [x - bash(x) * .4, y + .016 - bash(x), s * .82], [x - bash(x), y - .035 - bash(x), s * (back ? .95 : .97)], [x, y - (back ? .07 : .115), s * (back ? .985 : 1.03)], [x, y - (back ? .09 : .165), s * (back ? .99 : 1.035)]]; }), 3, 2), u = w.map(r => r.map(([x, y, z]): V3 => [x + (x > 2.3 ? -.02 : .02), y - .03, z * .985]));
    k.paint(TEAL).ground(.35, .4, .7).skin(s > 0 ? w.map(r => [...r].reverse()) : w, { closed: false }).noGround(); k.openSky(.2).paint(P.black).skin(s > 0 ? u : u.map(r => [...r].reverse()), { closed: false }).openSky(1); k.paint(TEAL).tube(w.map(r => r[r.length - 1]), .010, 6);
    // Lamps like a pair of raised eyebrows.
    k.push().move(2.86, 1.075, s * .60).turn(HALF).pitch(HALF - .04); k.paint(TEAL).lathe([[.004, -.235], [.045, -.222], [.085, -.18], [.115, -.12], [.132, -.06], [.137, -.03]], 26, 0, 0, 0, { caps: false }); k.paint(CHROME).lathe([[.137, -.032], [.149, -.018], [.152, 0], [.147, .013], [.136, .020], [.130, .014]], 30, 0, 0, 0, { caps: false }).lathe([[.129, .006], [.095, -.040], [.04, -.075], [.001, -.082]], 26, 0, 0, 0, { caps: false }); k.paint(P.lamp).lathe([[.026, -.066], [.024, -.040], [.014, -.026], [.0004, -.022]], 12, 0, 0, 0, { caps: false }); k.paint({ c: 0xe6e2cf, m: M.glass, v: 1, vary: 0 }).lathe([[.130, .012], [.095, .028], [.05, .038], [.0004, .041]], 30, 0, 0, 0, { caps: false }).pop(); k.paint(P.iron); piped(k, [[2.74, .94, s * .64], [2.76, 1.0, s * .62], [2.80, 1.02, s * .605]], .017, .03, 8);
    k.push().move(2.62, 1.045, s * .88).turn(HALF).pitch(HALF).paint(CHROME).lathe([[.004, -.075], [.026, -.055], [.036, -.02], [.040, 0], [.037, .006]], 18, 0, 0, 0, { caps: false }).paint({ c: 0xd98a3a, m: M.lamp, glow: .4, vary: 0 }).lathe([[.036, .004], [.026, .018], [.0004, .024]], 18, 0, 0, 0, { caps: false }).pop();
  }
  // Primer where somebody meant to come back with the teal.
  k.paint(PRIMER); { const at = (x: number, z: number): V3 => { const q = (x - 2.25) / .25; return [x, 1.0 - .012 * q * q - .045 * Math.sin((x - 2.35) / .6 * Math.PI) * Math.min(1, (z - .5) / .3) + .004 + .028 * Math.min(1, (z - .40) / .2) * (z < .62 ? 1 : 1 - (z - .62) / .5), -z]; }; k.skin(steps(5, 2.42, 2.68).map((x, i) => steps(4, .59 + .02 * Math.sin(i * 2), .80 + .02 * Math.cos(i * 3)).map(z => at(x, z))), { closed: false }); }
  // Bumper, straightened by eye.
  k.paint(CHROME); { const l = smoother([[2.98, .50, -1.02], [3.14, .50, -.86], [3.205, .512, -.3], [3.19, .505, .2], [3.205, .49, .55], [3.15, .495, .88], [3.0, .50, 1.02]], 4), end = l.length - 1, ring: V2[] = [[-.018, .058], [-.018, -.058], [.006, -.062], [.020, -.050], [.026, -.020], [.022, 0], [.026, .020], [.020, .050], [.006, .062]];
    // It is drawn in at the tips, so that it doesn't catch coats.
    k.skin(l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(end, i + 1)], d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, e = Math.min(i, end - i), t = [.30, .74, .93][e] ?? 1, q = [.5, .84, .97][e] ?? 1, ox = (b[2] - a[2]) / d, oz = -(b[0] - a[0]) / d; return ring.map(([o, u]): V3 => [p[0] + ox * o * q, p[1] + u * t, p[2] + oz * o * q]); }), { caps: true, crisp: false }); } k.paint(P.iron).beam([2.9, .5, -.3], [3.18, .5, -.3], .05).beam([2.9, .5, .3], [3.17, .49, .3], .05); k.paint(BLACK).push().move(3.238, .36, -.1).turn(HALF).soft(.42, .11, .012, 0, 0, 0, .004).paint({ c: 0xe0d2b2, m: M.paint, v: 1, vary: 0 }).letters('BW 3', .07, 0, .020, .0065, { weight: .013 }).paint(CHROME).cyl(.006, .004, 0, 0, 0, 3).pop();
  k.outside(false);
}

function outside(k: Kit) {
  k.outside();
  // Destination, behind its own little window, in a hood that runs back as far as the roof and no farther.
  const zs = steps(6, -.53, .53), x0 = 1.522, lo = 2.272, hi = 2.552, back = (y: number, z: number) => (y < 2.31 ? brow(y, z, true) : eaves(y, z)) - .012; k.openSky(1).paint(TEAL); const ring = (z: number): V3[] => [[back(lo, z), lo, z], [x0 - .008, lo, z], [x0, lo + .010, z], [x0, hi - .03, z], [x0 - .009, hi - .008, z], [x0 - .03, hi, z], [Math.min(x0 - .032, back(hi, z)), hi, z]];
  k.skin(zs.map(ring).reverse(), { closed: false }); for (const [z, f] of [[-.53, false], [.53, true]] as const) { const p: V3[] = [[x0 - .008, lo, z], [x0, lo + .010, z], [x0, hi - .03, z], [x0 - .009, hi - .008, z], [x0 - .03, hi, z], ...[hi, 2.51, 2.47, 2.43, 2.39, 2.35, 2.31, lo].map((y): V3 => [Math.min(x0 - .032, back(y, z)), y, z])]; k.fan(p, !f); }
  k.push().move(x0, 2.412, 0).turn(HALF); { const l = turned(-.475, -.112, .475, .112, .035, 5); k.paint({ c: 0x1c1b1a, m: M.paint, glow: .05, vary: 0 }).fan(l.slice(0, -1).map(({ p }): V3 => [p[0], p[1], .002])); k.paint(CHROME); round(k, l, 0, [[[-.006, .003], [-.004, .010], [.004, .013], [.013, .010], [.017, .002]]], true); } k.paint({ c: 0xf0dca8, m: M.lamp, glow: .34, vary: 0 }).letters('STATION', .125, 0, -.063, .0035, { weight: .022, track: .34 }).clear(-.475, -.112, .475, .112, .008).pop();
  wipers(k);
  // Mirrors on stalks, out in front of the posts. What is in them is worked out while you look; from the street they are only bright.
  WINGS.forEach(({ at, turn, tip }, i) => {
    const s = i ? 1 : -1, n: V3 = [Math.sin(turn) * Math.cos(tip), -Math.sin(tip), Math.cos(turn) * Math.cos(tip)], behind = (d: number): V3 => [at[0] - n[0] * d, at[1] - n[1] * d, at[2] - n[2] * d]; k.paint(CHROME);
    k.push().move(1.462, 1.60, s * 1.012).turn(s > 0 ? .62 : Math.PI - .62).soft(.034, .062, .012, 0, -.031, .002, .004); for (const y of [-.02, .02]) screw(k, 0, y, .0145, .004); k.pop();
    piped(k, [[1.455, 1.60, s * 1.006], [1.60, 1.60, s * 1.14], [behind(.05)[0], 1.62, behind(.05)[2]], behind(.052), behind(.030)], .0085, .05, 8);
    k.push().move(...at).turn(turn).pitch(tip + HALF).lathe([[.004, -.046], [.060, -.038], [.104, -.014], [WING + .0065, .003], [WING + .0045, .0095], [WING - .0005, .0065]], 40, 0, 0, 0, { caps: false }).lathe([[WING + .001, .0015], [.0004, .0015]], 40, 0, 0, 0, { caps: false }).ball(.013, .013, .013, 0, -.050, 0, 12, 8).pop();
  });
  // Lettered along the side by the man who does the boats.
  for (const s of [-1, 1]) k.push().move(-.85, 1.05, s * 1.0815).turn(s > 0 ? 0 : Math.PI).paint(tint(P.cream, 0xd8c89e, { m: M.paint, v: 1, vary: 0 })).letters(s > 0 ? 'BELLWETHER TO STATION' : 'STATION TO BELLWETHER', .105, 0, 0, 0, { weight: .018, track: .34 }).pop();
  // Mudflaps, one of them newer.
  for (const s of [-1, 1]) k.at(BUS.axle.rear - .6, .07, s * .93, 0, k => k.paint(s > 0 ? P.rubber : tint(P.rubber, 0x3a3734)).box(.012, .32, .27));
  // Primer again.
  for (const [x, y, w, h, s] of [[.98, .66, .19, .105, -1], [-2.74, .70, .14, .10, 1], [.30, .53, .15, .075, 1]] as const) k.at(x, y, 0, s > 0 ? 0 : Math.PI, k => { k.paint({ c: 0x587670, m: M.paint, v: 1, vary: .02 }); const n = 30, dice = [k.rand() * 6, k.rand() * 6], p = Array.from({ length: n }, (_, i): V3 => { const a = i / n * Math.PI * 2, q = (Math.cos(a) ** 4 + Math.sin(a) ** 4) ** -.25 * (1 + .035 * Math.sin(a * 3 + dice[0]) + .02 * Math.sin(a * 7 + dice[1])), u = Math.cos(a) * w * q, v = Math.sin(a) * h * q; return [u, v, 1.0805 - (y + v < .62 ? .012 + .023 * (.62 - y - v) / .32 : y + v < .98 ? .012 * (.98 - y - v) / .36 : 0)]; }); k.fan(p); });
  // Behind: boot, lamps, plate, pipe, and a conversation in the dust.
  k.push().move(-3.31, 0, 0).turn(-HALF); k.paint(tint(TEAL, 0x2f5a57)).soft(1.02, .5, .024, 0, .56, 0, .010); k.paint(CHROME); piped(k, [[-.07, .655, .010], [-.07, .655, .045], [.07, .655, .045], [.07, .655, .010]], .009, .02, 8); for (const x of [-.36, .36]) k.soft(.05, .09, .018, x, .985, .006, .005); k.paint({ c: 0x8fa39a, m: M.paint, v: 1, vary: 0 }).letters('WASH ME', .085, -.05, .89, .0128, { weight: .013, hand: .16 }).letters('NO', .06, .27, .78, .0128, { weight: .01, hand: .1 }); k.paint(BLACK).soft(.34, .09, .012, 0, .44, .012, .004); k.paint({ c: 0xe0d2b2, m: M.paint, v: 1, vary: 0 }).letters('BW 3', .055, 0, .457, .0185, { weight: .01 });
  for (const x of [-.62, .62]) { k.paint(CHROME).push().move(x, .78, -.05).pitch(HALF).lathe([[.050, 0], [.055, .010], [.055, .036], [.049, .042]], 20, 0, 0, 0, { caps: false }).pop(); k.paint(P.lampRed).push().move(x, .78, -.010).pitch(HALF).lathe([[.049, .001], [.040, .012], [.02, .020], [.0004, .022]], 20, 0, 0, 0, { caps: false }).pop(); } k.paint(CHROME); { const l = smoother([[-1.0, .40, -.12], [-.84, .40, .02], [-.4, .40, .055], [.4, .40, .055], [.84, .40, .02], [1.0, .40, -.12]], 4); run(k, l, l.map((p, i): V3 => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [-(b[2] - a[2]) / d, 0, (b[0] - a[0]) / d]; }), [[[-.014, -.050], [.008, -.054], [.020, -.040], [.024, 0], [.020, .040], [.008, .054], [-.014, .050]]], [1, 0]); } k.pop();
  k.paint(P.rust); piped(k, [[-2.6, .26, -.6], [-3.28, .24, -.62], [-3.42, .22, -.62]], .026, .06, 12, false); k.paint(P.black).box(4.6, .12, 1.5, -.8, .24, 0, { top: true });
  // Step under the door, and what everybody has scraped off on it.
  k.paint(tint(P.steel, 0x6f7674, { m: M.metal, v: 5 })).box(.72, .022, .20, 1.05, .262, 1.11); k.paint(P.iron); for (const x of [.76, 1.34]) k.beam([x, .28, .92], [x, .262, 1.19], .022);
  k.outside(false);
}
/** They hang from the top. The driver's holds down a strip of paper with three holes in it, and through the holes you can see the river. */
function wipers(k: Kit) {
  const arm = (k: Kit, x: number, y: number, tip: V2, a: number, len: number) => { const [u, v] = [Math.sin(a), Math.cos(a)], p: V2 = [tip[0] + u * len * .45, tip[1] + v * len * .45]; k.paint(CHROME); k.push().move(x, y, 0).pitch(HALF).lathe([[.017, 0], [.017, .012], [.012, .020], [.006, .024], [.0004, .025]], 16, 0, 0, 0, { caps: false }).pop(); k.tube([[x, y, .018], [x + (p[0] - x) * .5, y + (p[1] - y) * .5, .026], [p[0], p[1], .019]], .0042, 7).tube([[tip[0] + .004 * u, tip[1] + .004 * v, .0135], [tip[0] + u * len, tip[1] + v * len, .0135]], .0027, 6); k.soft(.014, .026, .009, p[0], p[1] - .013, .017, .003); k.paint(BLACK); const w = .0033; k.quad([tip[0] - w, tip[1], .0065], [tip[0] + w, tip[1], .0065], [tip[0] + u * len + w, tip[1] + v * len, .0065], [tip[0] + u * len - w, tip[1] + v * len, .0065]); for (const s of [-1, 1]) { const a: V3 = [tip[0] + s * w, tip[1], .0065], b: V3 = [tip[0] + u * len + s * w, tip[1] + v * len, .0065], c: V3 = [b[0] - s * w * .8, b[1], -.008], d: V3 = [a[0] - s * w * .8, a[1], -.008]; if (s > 0) k.quad(d, c, b, a); else k.quad(a, b, c, d); } };
  const out = LEVELS.map(([y, d]) => plan(y, d)), inn = LINING.map(([y, d]) => plan(y, d));
  windows(k, out, inn, w => {
    if (w.sort !== 'screen') return; k.openSky(1); const top = w.out[2][1] - .012, wide = w.x1 - w.x0; if (w.s > 0) { arm(k, w.x0 + wide * .47, top, [w.x0 + wide * .33, .20], .10, .40); return; }
    arm(k, .30, top, [.178, .332], .12, .34); k.anchor('bus.wiper', .21, .36, .02); paper(k, .168, .128);
  });
}
/** Real holes. The light comes through them. */
function paper(k: Kit, x0: number, y0: number) {
  const w = .054, cell = .070, r = .0128, n = 32, ink: Paint = { c: 0xefe5cb, m: M.paper, vary: 0 }, lift = (u: number, v: number) => .0045 + .010 * Math.max(0, 1 - v / .11) ** 2 + .0022 * Math.sin(v * 41 + u * 20) * Math.max(0, 1 - v / .2);
  k.push().move(x0, y0, 0).roll(.045).paint(ink);
  for (let i = 0; i < 3; i++) {
    const c: V2 = [[-.004, .005, -.003][i], cell * (i + .5)], edge = Array.from({ length: n }, (_, j): V2 => { const a = j / n * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), q = 1 / Math.max(Math.abs(u) / (w / 2), Math.abs(v) / (cell / 2)); return [u * q, cell * (i + .5) + v * q]; }), in_ = Array.from({ length: n }, (_, j): V2 => { const a = j / n * Math.PI * 2; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
    for (const [q, v] of [[0, Math.PI / 4], [1, 3 * Math.PI / 4], [2, 5 * Math.PI / 4], [3, 7 * Math.PI / 4]] as const) { const j = Math.round(v / (Math.PI * 2) * n) % n; edge[j] = [[w / 2, -w / 2, -w / 2, w / 2][q], cell * (i + .5) + [cell / 2, cell / 2, -cell / 2, -cell / 2][q]]; }
    for (let j = 0; j < n; j++) { const a = edge[j], b = edge[(j + 1) % n], d = in_[(j + 1) % n], e = in_[j], at = (p: V2): V3 => [p[0], p[1], lift(p[0], p[1])]; k.sheet(at(a), at(b), at(d), at(e)); }
  }
  k.anchor('bus.strip', 0, cell * 1.5, .006).pop();
}

/** The bulk of the inside: what the light in here is worked out from, and all that anybody sees of it from the street. What you see from a seat is laid over it in cabin.ts. */
function hold(k: Kit) {
  k.openSky(.36).ground(F, .5, .62);
  // Lino, up to a hand's breadth of the walls, round the well of the door.
  const lay = (y: number, up: boolean) => { const at = (x: number, z: number): V3 => [x, y, z], xs = [1.452, 1.40, 1.20, .95, DOOR.x0, .30, -.30, -.90, -1.50, -2.10, -2.50, -2.75, -2.92, -3.02, -3.10, -3.16]; for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1], well = b >= DOOR.x0 - .001, ha = half(Math.min(a, 1.44), y), hb = half(b, y), za = well ? .5 : ha, zb = well ? .5 : hb; if (up) k.quad(at(b, zb), at(a, za), at(a, -ha), at(b, -hb)); else k.quad(at(b, -hb), at(a, -ha), at(a, za), at(b, zb)); } };
  k.paint(LINO); lay(LOW, true); k.paint(P.black); lay(F - .034, false);
  // Steps, edged with brass that has gone thin in the middle.
  const { x0, x1 } = DOOR, w = x1 - x0 - .008, mx = (x0 + x1) / 2; for (const [y, z, d] of [[.52, .64, .28], [.28, .92, .28]]) { k.paint(LINO).box(w, .03, d, mx, y - .03, z); k.paint(P.brass).soft(w, .022, .026, mx, y - .0185, z + d / 2 - .004, .004); }
  k.paint(tint(TRIM, 0x3c524d)); for (const [y0, y1, z] of [[.52, F - .02, .5], [.28, .49, .78]]) k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); k.quad([x0 + .005, .25, 1.03], [x0 + .005, .25, .5], [x0 + .005, F + .04, .5], [x0 + .005, F + .04, 1.03]).quad([x1 - .005, .25, .5], [x1 - .005, .25, 1.0], [x1 - .005, F + .6, 1.0], [x1 - .005, F + .6, .5]); k.paint(P.brass).soft(w, .026, .026, mx, F - .022, .5, .005); k.paint(TRIM).box(.014, F - .25, .53, x1 + .003, .25, .765);
  for (const s of [-1, 1]) k.paint(tint(TRIM, 0x45605a)).box(1.0, .265, .33, BUS.axle.rear, F - .010, s * .86);
  // Two rows of two and one, the bench across the back, and hers.
  const back = (k: Kit, w: number, h: number, a: number, z = -.222) => k.push().move(0, .46, z).pitch(a).box(w, h, .046, 0, .006, -.014).pop(), one = (x: number, z: number, w: number) => k.at(x, F, z, HALF, k => { k.paint(HIDE).box(w - .03, .078, .42, 0, .356, 0); back(k, w - .03, .44, -.17); }); one(-.02, -.6, .86); one(-.02, .78, .44); one(-.92, -.6, .86); one(-.92, .78, .44);
  k.at(-2.80, F, 0, HALF, k => { k.paint(TRIM).box(1.8, .345, .34, 0, -.010, .01); k.paint(HIDE).box(1.8, .09, .42, 0, .342, 0); back(k, 1.68, .36, -.13); }); k.at(.86, F, BUS.steer.at[2], HALF, k => { k.paint(HIDE).box(.42, .07, .40, 0, .335, 0).push().move(0, .455, -.225).pitch(-.12).box(.40, .39, .034, 0, .012, -.018).pop(); });
  const seated = (n: number, x: number, z: number) => k.mark('bus.seat' + n, x, LOW, z, HALF, 'sit', .475); seated(0, 0, -.8); seated(1, 0, -.39); seated(2, 0, .78); seated(3, -.9, -.8); seated(4, -.9, -.39); seated(5, -.9, .78); seated(6, -2.79, -.7); seated(7, -2.79, -.23); seated(8, -2.79, .24); seated(9, -2.79, .71);
  k.mark('bus.driver', .88, F, BUS.steer.at[2], HALF, 'sit', .47).anchor('bus.eye', ...BUS.eye);
  // Half a wall behind her and another by the door.
  k.paint(tint(TRIM, 0x45605a)).box(.026, .705, .79, .52, F, -.56).box(.024, .74, .47, .625, F + .05, .73);
  // The dash, and the shelf over it.
  k.openSky(.5); { const a = -.955, b = .50; k.paint(TRIM).quad([1.452, F - .01, a], [1.452, F - .01, b], [1.452, 1.215, b], [1.452, 1.215, a]).quad([1.452, 1.215, a], [1.452, 1.215, b], [1.531, 1.40, b], [1.531, 1.40, a]).quad([1.452, F - .01, b], [1.62, F - .01, b], [1.62, 1.40, b], [1.452, 1.215, b]); const zs = [.95, .93, .86, .79, .62, .45, .22, 0, -.22, -.45, -.62, -.79, -.86, -.93, -.95]; k.noGround().paint(VARNISH).prism([[1.505, .92], ...zs.filter(z => Math.abs(z) < .9).map((z): V2 => [brow(1.41, z) + .012, z]), [1.505, -.92]], 1.40, .0215); }
  // Lamps for the street to see.
  for (const x of [.15, -1.86]) { const y = crown(x, 0) - .006; k.openSky(.5).paint(P.lamp).lathe([[.0004, -.046], [.034, -.036], [.054, -.018], [.058, -.006]], 12, x, y, 0, { caps: false }); }
  k.light(-.7, 2.4, 0, { r: 5, p: .62, name: 'bus.cabin' }).light(3.9, 1.15, 0, { r: 10, p: 1.0, c: 0xffd9a0, name: 'bus.head' });
}
/** Things that are looked for by name. They stay where they are whether or not anybody is near enough for them to be drawn. */
function names(k: Kit) {
  const dash = (z: number, y: number, name: string, p: V3) => k.push().move(1.48 + (y - 1.31) * .44, y, z).turn(-HALF).pitch(-.41).anchor(name, ...p).pop();
  dash(-.02, 1.302, 'bus.clock', [0, 0, .0205]); k.anchor('bus.radio', 1.52, 1.495, .27).anchor('bus.wheel', ...BUS.steer.at).anchor('bus.brake', .91, F + .59, -.908).anchor('bus.doorLever', 1.155, F + .655, .245).anchor('bus.punch', 1.42, 1.17, .13).anchor('bus.mirror', ...MIRROR.at).anchor('bus.wing', ...WINGS[1].at).anchor('bus.wingL', ...WINGS[0].at).anchor('bus.doors', 1.05, 1.45, 1.05);
  k.mark('bus.door', 1.05, F, .2, 0).mark('bus.step', 1.05, .52, .62, Math.PI).mark('bus.outside', 1.05, .1, 1.85, Math.PI);
}

/** Road wheel, its axle along Z and its good side toward +Z. */
function roadWheel(k: Kit) {
  k.push().pitch(HALF); k.paint(tint(P.rubber, 0x1f1f20)).lathe([[.232, -.050], [.262, -.082], [.345, -.108], [.402, -.100], [.424, -.082], [.436, -.040], [.4385, 0], [.436, .040], [.424, .082], [.402, .100], [.345, .108], [.262, .082], [.232, .050]], 44, 0, 0, 0, { caps: false }); k.paint(tint(P.rubber, 0x121213)); for (const y of [-.055, -.020, .020, .055]) k.lathe([[.4392 - Math.abs(y) * .035, y - .004], [.4392 - Math.abs(y) * .035, y + .004]], 44, 0, 0, 0, { caps: false });
  k.paint(CREAM).lathe([[.236, .044], [.243, .058], [.238, .066], [.226, .058], [.214, .034], [.190, .040], [.150, .030], [.118, .016], [.096, .034], [.088, .052]], 40, 0, 0, 0, { caps: false }); k.paint(P.black).lathe([[.232, -.050], [.0004, -.040]], 24, 0, 0, 0, { caps: false }); k.paint(CHROME).lathe([[.092, .046], [.092, .066], [.084, .082], [.060, .097], [.030, .104], [.0004, .106]], 30, 0, 0, 0, { caps: false }); k.paint(P.iron); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.cyl(.0135, .016, Math.cos(a) * .142, .026, Math.sin(a) * .142, 6); } k.paint(BLACK); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; k.push().move(Math.cos(a) * .192, .0405, Math.sin(a) * .192).turn(-a).size(1, 1, 1.9).cyl(.0115, .0012, 0, 0, 0, 14).pop(); } k.pop();
}
/** Two leaves that fold in against the front post. `open` runs 0 to 1. */
function leaves(k: Kit, open: number) {
  const w = (DOOR.x1 - DOOR.x0) / 2 - .005, a = open * 1.43, y = .33, h = DOOR.top - y - .02;
  const leaf = (k: Kit) => {
    const sill = .955, x0 = -w + .042, x1 = -.042, y1 = h - .055, loop = turned(x0, sill, x1, y1, .055, 5), face = (z: number, inside: boolean, p: Paint) => { k.paint(p); web(k, [[-w, sill - .045, z], [0, sill - .045, z], [0, h, z], [-w, h, z]], z, loop, inside); };
    k.openSky(.75).paint(TEAL).box(w, sill - .045, .030, -w / 2, 0, 0); k.paint(MUSTARD).box(w, .045, .034, -w / 2, sill - .092, 0); k.openSky(.4).paint({ c: 0x44605a, m: M.cloth, v: 4, vary: 0 }).soft(w - .075, .70, .008, -w / 2, .10, -.0165, .003); k.openSky(.7); face(.015, false, CREAM); face(-.015, true, ENAMEL); k.paint(CREAM); for (const x of [0, -w]) { const s = x === 0 ? 1 : -1, p: V3[] = [[x, sill - .045, s * .015], [x, sill - .045, -s * .015], [x, h, -s * .015], [x, h, s * .015]]; k.quad(p[0], p[1], p[2], p[3]); } k.quad([-w, h, .015], [0, h, .015], [0, h, -.015], [-w, h, -.015]);
    k.paint(VARNISH); for (let i = 0; i + 1 < loop.length; i++) { const a = loop[i].p, b = loop[i + 1].p; k.quad([...a, .015], [...b, .015], [...b, -.015], [...a, -.015], i > 0); } k.paint(GASKET); round(k, loop, .015, [[[-.009, -.012], [-.009, .002], [-.004, .006], [.004, .006], [.009, 0]]], true); round(k, loop, -.015, [[[-.009, .012], [-.009, -.002], [-.004, -.006], [.004, -.006], [.009, 0]]], false); k.clear(x0 - .006, sill - .006, x1 + .006, y1 + .006, 0); k.paint(P.rubber).box(.012, h, .036, -w, 0, 0);
    for (const s of [-1, 1]) { k.paint(CHROME); const z = s * .015, q = (d: number) => z + s * d; piped(k, [[-w + .075, .56, z], [-w + .075, .56, q(.034)], [-w + .075, .86, q(.034)], [-w + .075, .86, z]], .0075, .02, 8); for (const y of [.56, .86]) k.push().move(-w + .075, y, z).pitch(s * HALF).lathe([[.017, 0], [.016, .003], [.009, .006]], 12, 0, 0, 0, { caps: false }).pop(); }
    k.openSky(.7).paint(tint(P.steel, 0x7d8482, { m: M.metal, v: 3 })).box(w - .02, .12, .003, -w / 2, .012, .0165).box(w - .02, .085, .003, -w / 2, .008, -.0165);
  };
  k.push().move(DOOR.x1, y, DOOR.z).turn(-a); leaf(k); k.paint(CHROME); for (const y of [.25, .95, 1.65]) k.cyl(.010, .07, -w - .002, y, .012, 10); k.move(-w - .004, 0, 0).turn(2 * a); leaf(k); k.pop();
}
/** The steering wheel at its own hub, axle along X, rim facing -X. */
function wheelRim(k: Kit) {
  k.push().turn(-HALF); k.paint({ c: 0x1d1a19, m: M.paint, v: 2, vary: 0 }).torus(.235, .0135, 0, 0, 0, 44, 12);
  // Bound where the rim cracked, by somebody who had the wool.
  k.paint({ c: 0x6d5a72, m: M.cloth, v: 2, vary: .03 }); { const a0 = .30, a1 = 1.66, n = 30; k.tube(steps(n, a0, a1).map((a): V3 => [Math.cos(a) * .235, Math.sin(a) * .235, 0]), t => .0162 + .0016 * Math.abs(Math.sin(t * n * 1.5)), 12); }
  // Three pairs of wires on each side, sprung, so that the road stays where it is.
  k.paint(CHROME); for (const a of [.36, Math.PI - .36, -HALF]) for (const q of [-.062, 0, .062]) k.tube([[Math.cos(a + q * .6) * .040, Math.sin(a + q * .6) * .040, -.020], [Math.cos(a + q) * .13, Math.sin(a + q) * .13, -.016], [Math.cos(a + q) * .226, Math.sin(a + q) * .226, 0]], .0030, 6, false); for (const a of [.36, Math.PI - .36, -HALF]) k.push().roll(a).soft(.012, .034, .010, .158, -.017, -.012, .003).pop();
  k.push().pitch(HALF); k.paint(BLACK).lathe([[.026, -.075], [.032, -.060], [.050, -.040], [.054, -.024], [.054, -.002], [.050, .008], [.040, .013]], 30, 0, 0, 0, { caps: false }); k.paint(CHROME).lathe([[.041, .010], [.041, .015], [.036, .0175], [.033, .015]], 30, 0, 0, 0, { caps: false }); k.paint({ c: 0xe0d2b2, m: M.paint, v: 2, vary: 0 }).lathe([[.0335, .013], [.030, .020], [.018, .0245], [.0004, .026]], 28, 0, 0, 0, { caps: false }).pop(); k.paint(INK).letters('BW', .014, 0, -.007, .0262, { weight: .0026 }).pop();
}

export const busTyre = (): Mesh => { const k = new Kit(81); roadWheel(k); return finish(k); };
export const busWheel = (): Mesh => { const k = new Kit(82); wheelRim(k); return finish(k); };
/** Drawn in the bus's own frame, so it goes wherever she goes. */
export const busDoor = (opt: { open?: number } = {}): Mesh => { const k = new Kit(83); leaves(k, Math.max(0, Math.min(1, opt.open ?? 0))); return finish(k); };

/**
 * `door` (0..1) and `wheel` build those parts in, for a bus that is only being
 * looked at. Leave them out when somebody is going to use them. `tyres: false`
 * leaves the arches empty for four `busTyre`s that turn. `whole` has the finished
 * inside in it too, where nothing else is going to bring it.
 */
export function bus(opt: { door?: number; wheel?: boolean; tyres?: boolean; whole?: boolean } = {}): Mesh {
  const k = new Kit(6207);
  shell(k); nose(k); outside(k); hold(k); names(k); if (opt.whole) { cabin(k); dashboard(k, true); } k.openSky(1).noGround();
  for (const s of [-1, 1]) for (const [n, x, z] of [['F', BUS.axle.front, .87], ['R', BUS.axle.rear, .94]] as const) { k.push().move(x, BUS.wheel, s * z).turn(s > 0 ? 0 : Math.PI); if (opt.tyres !== false) { k.openSky(.8); roadWheel(k); k.openSky(1); } k.pop().anchor('bus.axle' + n + (s > 0 ? 'R' : 'L'), x, BUS.wheel, s * z); }
  if (typeof opt.door === 'number') leaves(k, opt.door);
  if (opt.wheel) { k.push().move(...BUS.steer.at).roll(BUS.steer.tilt).openSky(.5); wheelRim(k); k.pop(); }
  // Aisle, steps and what you bark your shins on.
  flat(k, -3.2, -.98, DOOR.x0, .98, F); flat(k, DOOR.x0 - .02, -.98, 1.42, .5, F); flat(k, DOOR.x0 + .02, .48, DOOR.x1 - .02, .79, .52); flat(k, DOOR.x0 + .02, .77, DOOR.x1 - .02, 1.12, .28);
  for (const x of [-.08, -.98]) k.solid(.5, .86, x, -.6, F, .9).solid(.5, .44, x, .78, F, .9);
  k.solid(.6, 2, -2.9, 0, F, .9).solid(1.0, .34, BUS.axle.rear, -.86, F, .6).solid(1.0, .34, BUS.axle.rear, .86, F, .6).solid(.42, .32, -1.5, -.42, F, .3).solid(.05, .86, .52, -.56, F, 1.0).solid(.05, .56, .645, .72, F, .8).solid(.46, .5, .84, -.56, F, .9).solid(.3, 2, 1.62, 0, F, 1.5);
  for (const s of [-1, 1]) k.solid(s > 0 ? DOOR.x0 + 3.3 : 4.8, .1, s > 0 ? (DOOR.x0 - 3.3) / 2 : -.9, s * 1.06, .2, 2.5); k.solid(1.7, 1.9, 2.4, 0, 0, 1.4).solid(.1, 2, -3.28, 0, .2, 2.5);
  k.zone('bus', 4.76, 1.94, 1.99, -.8, F, 0, .4, 'iron');
  return finish(k, []);
}
