// The lantern rail. If somebody of yours is still across the water, you hang a
// light here. You take it down yourself when they come, or they do.
import { Kit, M, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import { P } from '../palette.ts';
import { blade, finish, HALF, TAU, tint, wobble } from './bits.ts';
import { SITE } from './plan.ts';

const R = LAND.rail, Y = SITE.y, X = R.x, TOP = 1.98, HAND = 1.06, LOW = 0.74;
const POSTS = [-14.85, -12.3, -9.32, -6.55, -3.75];
type Row = 'top' | 'hand' | 'low';
/** In the order people hang them. Where, from what, and which lantern. */
const HANG: { z: number; row: Row; hook: number; kind: number }[] = [
  { z: -8.55, row: 'top', hook: 0, kind: 0 }, { z: -10.85, row: 'low', hook: 4, kind: 2 }, { z: -5.55, row: 'top', hook: 2, kind: 10 }, { z: -11.7, row: 'top', hook: 7, kind: 1 },
  { z: -13.55, row: 'hand', hook: 1, kind: 5 }, { z: -8.95, row: 'low', hook: 15, kind: 3 }, { z: -7.5, row: 'top', hook: 9, kind: 11 }, { z: -5.05, row: 'hand', hook: 5, kind: 7 },
  { z: -10.6, row: 'top', hook: 14, kind: 8 }, { z: -14.1, row: 'top', hook: 10, kind: 4 }, { z: -7.2, row: 'low', hook: 8, kind: 9 }, { z: -4.5, row: 'top', hook: 6, kind: 12 },
  { z: -9.78, row: 'hand', hook: 11, kind: 6 }, { z: -13.15, row: 'top', hook: 3, kind: 13 }, { z: -11.75, row: 'low', hook: 13, kind: 14 }, { z: -7.95, row: 'hand', hook: 12, kind: 15 },
];
const sagAt = (z: number) => TOP - 0.05 * Math.sin((z + 15.2) / 11.8 * Math.PI) + 0.012 * Math.sin(z * 2.1);
const place = (h: { z: number; row: Row }): V3 => h.row === 'top' ? [X, Y + sagAt(h.z) - 0.045, h.z] : h.row === 'hand' ? [X + 0.085, Y + HAND - 0.045, h.z] : [X + 0.045, Y + LOW - 0.02, h.z];

/** When the town takes the nights in turn: Monday to Sunday, left to right as you face the river, and the order the days get taken. */
const WEEK = [11, 2, 6, 0, 8, 3, 13], TAKEN = [4, 2, 3, 1, 5, 6, 0], DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
/** Whose lamp hangs on which night. */
const OWN = [12, 10, 2, 1, 0, 13, 9];

/** `lanterns` (or `lit`) are up. With `hooks` the rail is down to seven, each with a day on a bit of tape. */
export function lanternRail(opt: { lanterns?: number; lit?: number; hooks?: number; year?: number } = {}): Mesh {
  const k = new Kit(1601), week = Number(opt.hooks ?? 0) > 0, n = Math.max(0, Math.min(week ? 7 : 16, Math.round(Number(opt.lit ?? opt.lanterns ?? 7)))), old = (opt.year ?? 0) >= 10, up = new Set(week ? TAKEN.slice(0, n).map(d => WEEK[d]) : HANG.map((_, i) => i).slice(0, n));
  k.ground(Y, 0.45, 0.65); timber(k, old); k.noGround(); wear(k, old); left(k, old, week);
  const lit: V3[] = [], bare = new Kit(1);
  HANG.forEach((h, i) => {
    const [x, y, z] = place(h); k.push().move(x, y, z); const drop = hook(week && !WEEK.includes(i) ? bare : k, h.hook, h.row); k.anchor('lantern' + i, 0, -drop, h.row === 'top' ? 0 : 0.03); if (i === 11) k.anchor('lantern.7', 0, -drop, 0);
    // Adding a lantern must not turn its neighbours.
    k.move(0, -drop, 0).turn(wobble(i) * 0.9 + (h.row === 'top' ? 0 : 0.2)); if (h.row !== 'top') k.move(0.06, 0, 0);
    if (up.has(i)) { const kind = week ? OWN[WEEK.indexOf(i)] : h.kind; lantern(k, kind); flame(k, kind); lit.push([x + (h.row === 'top' ? 0 : 0.06), y - drop - 0.22, z]); }
    k.pop();
  });
  if (week) WEEK.forEach((i, d) => tape(k, HANG[i].z + (HANG[i].hook === 9 ? 0.14 : 0), DAYS[d], d));
  // Neighbouring flames share a pool of light.
  for (let b = 0; b < 6; b++) { const g = lit.filter(p => Math.floor((p[2] + 15) / 1.92) === b); if (g.length) { const m = [0, 1, 2].map(i => g.reduce((s, p) => s + p[i], 0) / g.length); k.light(m[0] + 0.1, m[1], m[2], { r: 4.6 + g.length * 0.7, p: 0.3 + 0.13 * g.length, c: 0xffb468, name: 'lanterns' + b }); } }
  const s = (i: number, z: number, y: number = Y, x = X + 0.6) => k.mark('landing.rail' + i, x, y, z, -HALF + wobble(i + 20) * 0.3, i === 2 ? 'stand' : 'lean'); s(0, -14.1); s(1, -11.35); s(2, -10.35, Y + 0.17, X + 0.42); s(3, -8.2); s(4, -6.0); s(5, -4.45);
  // Flat, dry, and lit from above: the one place on the landing to write anything down.
  k.anchor('rail.letter', X + 0.03, Y + HAND + 0.003, -8.9).solid(0.24, 11.4, X, -9.3, Y, 1.3);
  return finish(k, [Y]);
}

function timber(k: Kit, old: boolean) {
  // Posts drawn out of the first pier when the second was built. One side of each has been adzed flat.
  for (const [i, z] of POSTS.entries()) {
    const r = 0.1 + (i % 2) * 0.012, h = sagAt(z) - 0.03, lean = [0.02, -0.015, 0.01, 0.03, -0.02][i], ring = (y: number, q: number): V3[] => Array.from({ length: 8 }, (_, j) => { const a = -(j + 0.5) / 8 * TAU; return [lean * (y - Y) + Math.cos(a) * q, y - Y, Math.sin(a) * q]; });
    k.push().move(X, Y, z); k.paint(i === 3 && old ? P.pale : tint(P.pile, [0x665a4e, 0x5b5149, 0x6d6255, 0x625648, 0x574d46][i])).skin([ring(Y, r * 1.12), ring(Y + 0.1, r), ring(Y + h * 0.6, r * 0.97), ring(Y + h, r * 0.94)], { caps: true });
    k.paint(P.rust).box(0.26, 0.012, 0.26, 0, 0, 0, { bottom: true }); for (const [a, b] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) k.cyl(0.013, 0.03, a * 0.105, 0, b * 0.105, 5); k.pop();
  }
  // Across the top, most of a mast, scarfed where it was short.
  const at = (z: number): V3 => [X + 0.012 * Math.sin(z), Y + sagAt(z) + 0.035, z], run = (a: number, b: number, r0: number, r1: number) => k.tube(Array.from({ length: 7 }, (_, i): V3 => at(a + (b - a) * i / 6)), t => r0 + (r1 - r0) * t, 9);
  k.paint(tint(P.timber, 0x6f6152)); run(-15.2, -8.02, 0.064, 0.078); k.paint(old ? P.pale : tint(P.timber, 0x7c6a56)); run(-8.25, -3.35, 0.076, 0.058); k.paint(P.rust); for (const z of [-8.38, -8.0]) k.push().move(...at(z)).torus(0.08, 0.012, 0, 0, 0, 11, 4).pop(); for (const z of POSTS) { k.beam([X - 0.085, Y + sagAt(z) - 0.12, z], [X - 0.06, Y + sagAt(z) + 0.1, z], 0.035, 0.007).beam([X + 0.085, Y + sagAt(z) - 0.12, z], [X + 0.06, Y + sagAt(z) + 0.1, z], 0.035, 0.007).beam([X - 0.064, Y + sagAt(z) + 0.112, z], [X + 0.064, Y + sagAt(z) + 0.112, z], 0.035, 0.007); }
  // Handrail, polished by elbows. Lighter where there is the best view of the berth.
  for (let i = 0; i + 1 < POSTS.length; i++) { const a = POSTS[i], b = POSTS[i + 1], fresh = i === 1 && old; k.paint(fresh ? P.pale : tint(P.timber, [0x72614f, 0x86715a, 0x927a5e, 0x78664f][i], { vary: 0.03 })).soft(0.15, 0.05, b - a - 0.02, X + 0.02, Y + HAND - 0.05, (a + b) / 2, 0.018); k.paint(tint(P.timber, 0x5e4632)).box(0.05, 0.09, b - a - 0.2, X - 0.01, Y + HAND - 0.14, (a + b) / 2, { top: true }); }
  k.paint(tint(P.timber, 0x72614f)).soft(0.15, 0.05, 0.42, X + 0.02, Y + HAND - 0.05, -15.08, 0.018).soft(0.15, 0.05, 0.36, X + 0.02, Y + HAND - 0.05, -3.55, 0.018);
  // The low row went up the summer somebody small complained.
  for (const [a, b, c] of [[-12.2, -9.42, 0x4f7f86], [-9.22, -6.65, 0xb9862e], ...(old ? [[-6.45, -3.85, 0x8a4a3a]] : [])]) { k.paint(tint(P.rust, c, { m: M.paint, vary: 0.05 })).box(0.028, 0.095, b - a, X + 0.03, Y + LOW - 0.05, (a + b) / 2); k.paint(P.iron); for (const z of [a + 0.06, b - 0.06]) for (const y of [-0.025, 0.025]) k.box(0.006, 0.012, 0.012, X + 0.046, Y + LOW - 0.005 + y, z); }
  // And a stone to stand on, for the ones who said that was not the same.
  k.paint(tint(P.stone, 0x8b8378)).soft(0.46, 0.17, 0.62, X + 0.42, Y, -10.35, 0.03); k.floor(0.44, 0.6, X + 0.42, Y + 0.17, -10.35);
}
function wear(k: Kit, old: boolean) {
  const cut = tint(P.dark, 0x33261d, { vary: 0 }), fresh = tint(P.pale, 0xb79a70, { vary: 0 });
  // On the flat of the posts.
  const post = (i: number, y: number, t: string, h = 0.036, p = cut) => k.push().move(X + [0.02, -0.015, 0.01, 0.03, -0.02][i] * y + (0.1 + (i % 2) * 0.012) * 0.915, Y + y, POSTS[i]).turn(HALF).paint(p).letters(t, h, 0, 0, 0, { weight: h * 0.15, hand: 0.12, track: 0.16 }).pop();
  post(0, 1.42, 'N'); post(0, 1.36, 'A'); post(0, 0.86, 'BRAM', 0.024); post(1, 1.5, 'K I', 0.034); post(1, 1.24, 'M T'); post(1, 0.6, 'PIM', 0.026); post(2, 1.55, 'JO', 0.036); post(2, 1.3, 'G D', 0.034); post(2, 1.24, 'D', 0.03); post(2, 0.66, 'O', 0.05); post(2, 0.52, 'W', 0.055); post(3, 1.46, 'R', 0.05); post(3, 1.18, 'E S', 0.03); post(4, 1.34, 'T L', 0.034); post(4, 1.28, 'I V', 0.03);
  if (old) { post(1, 1.12, 'O', 0.05, fresh); post(3, 1.32, 'WREN', 0.024, fresh); post(4, 1.08, 'A R', 0.034, fresh); post(0, 1.14, 'CASS', 0.022, fresh); }
  // Along the handrail, for reading while you wait.
  const hand = (z: number, t: string, h: number, p = cut) => k.push().move(X + 0.045, Y + HAND + 0.0012, z).turn(HALF).pitch(-HALF).paint(p).letters(t, h, 0, 0, 0, { weight: h * 0.14, hand: 0.1, track: 0.2 }).pop();
  hand(-13.0, 'NELL', 0.042); hand(-11.2, '6.31', 0.032); hand(-10.4, 'IIII II', 0.04); hand(-8.4, 'STILL HERE', 0.03); hand(-6.9, 'L + F', 0.05); hand(-5.6, 'NELL', 0.036); if (old) { hand(-7.7, 'SO AM I', 0.03, fresh); hand(-4.6, 'IIII IIII', 0.036, fresh); }
  // Wax, where flames were not carried level.
  k.paint(tint(P.cream, 0xe6dcc0)); for (const z of [-12.7, -9.95, -9.88, -7.85, -4.95]) { k.lathe([[0.024 + k.rand() * 0.014, 0], [0.016, 0.006], [0.001, 0.008]], 8, X + 0.03 + k.rand() * 0.03, Y + HAND, z, { caps: false }); if (k.rand() > 0.4) k.box(0.012, 0.05 + k.rand() * 0.04, 0.012, X + 0.098, Y + HAND - 0.07, z + 0.01); }
  // Matches in a tin with its lid on a string, nailed at a height everyone can reach but not everyone should.
  k.at(X + 0.115, Y + 1.24, POSTS[2] + 0.13, HALF, k => { k.paint(tint(P.rust, 0x7a4a34, { m: M.metal })).box(0.1, 0.13, 0.05); k.paint(P.cream).box(0.102, 0.045, 0.052, 0, 0.045, 0); k.paint(P.steel).push().move(0, 0.132, -0.025).pitch(-1.1).box(0.102, 0.05, 0.006).pop(); k.paint(P.pale); for (let i = 0; i < 4; i++) k.box(0.003, 0.05, 0.003, -0.025 + i * 0.016, 0.1, 0.0); k.anchor('landing.matches', 0, 0.13, 0.03); });
  // Ribbon ends. The colour goes first, then the ribbon.
  const list: [number, Row, number][] = [[-14.45, 'top', 0x7f6f8a], [-12.1, 'hand', 0x9fb0a4], [-11.95, 'hand', 0xb9862e], [-9.1, 'top', 0x8fa7a8], [-9.05, 'top', 0xb06a5c], [-8.1, 'low', 0x6d5a72], [-6.35, 'hand', 0xd8cfb6], [-6.8, 'top', 0x37598c], [-4.9, 'top', 0xc9b27c], [-3.95, 'hand', 0x4a6a5c], [-10.2, 'low', 0xb9862e]];
  if (old) list.push([-13.8, 'top', 0x3d6a6a], [-13.75, 'top', 0xd8cfb6], [-10.05, 'top', 0xb9862e], [-8.05, 'top', 0x7a4a5a], [-7.05, 'hand', 0x37598c], [-5.9, 'low', 0x8fa7a8], [-5.2, 'top', 0xb06a5c], [-12.9, 'top', 0x6d5a72]);
  for (const [z, row, c] of list) { const [x, y] = place({ z, row }), l = 0.14 + k.rand() * 0.3, w = 0.018 + k.rand() * 0.012, d = (k.rand() - 0.5) * 0.12, o = row === 'top' ? 0.08 : 0.02; k.paint({ c, m: M.cloth, vary: 0.12 }); if (row === 'top') k.push().move(X, y + 0.11, z).torus(0.074, 0.007, 0, 0, 0, 9, 3).pop(); else k.push().move(x - 0.02, y + 0.03, z).torus(0.045, 0.007, 0, 0, 0, 8, 3).pop(); k.paint({ c, m: M.cloth, wind: 0.75, vary: 0.12 }); k.sheet([x + o, y - l * 0.5, z + d * 0.4], [x + o, y - l * 0.5, z + d * 0.4 + w], [x + o * 0.8, y + 0.05, z + w], [x + o * 0.8, y + 0.05, z]).sheet([x + o + 0.02, y - l, z + d + w * 0.5], [x + o + 0.02, y - l + 0.02, z + d + w], [x + o, y - l * 0.5, z + d * 0.4 + w], [x + o, y - l * 0.5, z + d * 0.4]); }
}

/** Masking tape round the beam and a day of the week. Seven people, or the same person seven times. */
function tape(k: Kit, z: number, day: string, i: number) {
  const r = z < -8.13 ? 0.064 + 0.014 * (z + 15.2) / 7.18 : 0.076 - 0.018 * (z + 8.25) / 4.9, x = X + 0.012 * Math.sin(z), y = Y + sagAt(z) + 0.035, w = 0.075 + wobble(i + 60) * 0.02, skew = wobble(i + 70) * 0.014, at = (a: number, s: number): V3 => [x + (r + 0.003) * Math.cos(a), y + (r + 0.003) * Math.sin(a), z + s * w + skew * a];
  k.paint({ c: [0xd8c9a0, 0xdccfa9, 0xd2c08f][i % 3], m: M.paper, vary: 0.02 }); for (const a of [-0.66, -0.22, 0.22]) k.quad(at(a, 1), at(a, -1), at(a + 0.44, -1), at(a + 0.44, 1));
  k.push().move(x + r + 0.0065, y - 0.02, z).turn(HALF).roll(skew * 2).paint({ c: [0x2c3440, 0x2c3440, 0x37598c][i % 3], m: M.paper, vary: 0 }).letters(day, 0.042, 0, 0, 0, { weight: 0.0072, hand: 0.14, track: 0.16 }).pop();
}

/** What gets left when the lantern goes home. */
function left(k: Kit, old: boolean, week: boolean) {
  // Hooks nobody is using tonight.
  if (!week) for (const [z, row] of [[-14.55, 'top'], [-12.75, 'top'], [-10.1, 'top'], [-9.65, 'top'], [-7.95, 'top'], [-6.95, 'top'], [-6.1, 'top'], [-4.05, 'top'], [-14.4, 'hand'], [-10.45, 'hand'], [-8.45, 'hand'], [-6.25, 'hand'], [-4.4, 'hand'], [-9.75, 'low'], [-8.3, 'low'], [-12.05, 'low']] as [number, Row][]) { const [x, y] = place({ z, row }); k.paint(k.rand() > 0.6 ? P.brass : k.rand() > 0.5 ? P.rust : P.iron); if (k.rand() > 0.45) k.push().move(x + 0.01, y - 0.018, z).torus(0.02, 0.004, 0, 0, 0, 7, 3, 4.3).pop().beam([x - 0.012, y + 0.03, z], [x + 0.004, y, z], 0.006); else k.beam([x - 0.02, y + 0.03, z], [x + 0.045, y + 0.004, z + 0.01], 0.007); }
  // Shells and corks on a line, one for each crossing somebody was counting.
  const a: V3 = [X + 0.03, Y + sagAt(-6.4) - 0.12, -6.4], b: V3 = [X + 0.03, Y + sagAt(-3.9) - 0.16, -3.9]; k.paint(tint(P.rope, 0x8d7a58)).sag(a, b, 0.3, 0.0035, 9, 3);
  for (let i = 1; i < 12; i++) { const t = i / 12, y = a[1] + (b[1] - a[1]) * t - 0.3 * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t; if (i % 3) { k.paint(tint(P.cream, i % 2 ? 0xd9cdb8 : 0xb9b2aa)).push().move(X + 0.03, y - 0.026, z).turn(k.rand() * 2).size(1, 1, 0.35).ball(0.022, 0.03, 0.024, 0, 0, 0, 6, 4).pop(); } else k.paint(tint(P.pale, 0xa87c4c)).push().move(X + 0.03, y - 0.004, z).pitch(HALF).cyl(0.017, 0.045, 0, -0.022, 0, 7).pop(); }
  // A bell, for whoever sees her first.
  k.push().move(X + 0.17, Y + 1.72, -12.3); k.paint(P.iron).beam([-0.1, 0.06, 0], [0.02, 0.06, 0], 0.018).beam([-0.1, -0.04, 0], [-0.01, 0.055, 0], 0.012); k.paint({ ...P.brass, vary: 0.03 }).lathe([[0.062, -0.09], [0.056, -0.078], [0.04, -0.03], [0.034, 0.0], [0.014, 0.02], [0.01, 0.05]], 13, 0, 0, 0); k.paint(P.rope).tube([[0, -0.08, 0], [0.004, -0.2, 0], [0, -0.32, 0.004]], t => 0.006 + 0.005 * (t > 0.8 ? 1 : 0), 5); k.anchor('landing.bell', 0, -0.3, 0).pop();
  // Mitten, shoe, key, spoon-boat, mug. Nobody has asked for them back.
  const peg = (x: number, y: number, z: number) => { k.paint(tint(P.pale, 0xb39a6c)).box(0.012, 0.055, 0.014, x, y - 0.02, z); };
  k.push().move(X + 0.055, Y + LOW - 0.1, -9.98).turn(HALF); k.paint({ c: 0x7a4a5a, m: M.cloth }); const mit: V2[] = [[-0.03, 0], [0.03, 0], [0.034, -0.05], [0.06, -0.045], [0.066, -0.07], [0.036, -0.085], [0.024, -0.12], [-0.02, -0.12], [-0.036, -0.09]]; for (let i = 1; i + 1 < mit.length; i++) { const q = (p: V2, z: number): V3 => [p[0], p[1], z]; k.tri(q(mit[0], 0.008), q(mit[i + 1], 0.008), q(mit[i], 0.008)); } k.paint(P.cream).box(0.07, 0.022, 0.018, 0, -0.005, 0); k.pop(); peg(X + 0.06, Y + LOW - 0.075, -9.98);
  k.paint(P.rope).tube([[X + 0.09, Y + HAND - 0.05, -6.9], [X + 0.095, Y + HAND - 0.2, -6.9]], 0.003, 3, false); k.push().move(X + 0.095, Y + HAND - 0.25, -6.9).roll(-0.9); k.paint(tint(P.timber, 0x6b3f2a, { m: M.cloth })).skin([[-0.045, 0.02, 0.03], [-0.02, 0.026, 0.05], [0.02, 0.026, 0.034], [0.06, 0.018, 0.02]].map(([x, w, h]): V3[] => [[x, 0, w], [x, h, w * 0.6], [x, h, -w * 0.6], [x, 0, -w]]).map(r => r.reverse()), { caps: true, flat: true }).pop();
  k.push().move(X + 0.03, Y + HAND, -11.62).turn(1.2); k.paint(tint(P.pale, 0xa07a48)).skin([[-0.09, 0.02, 0.03], [-0.03, 0.032, 0.026], [0.05, 0.026, 0.026], [0.1, 0.002, 0.034]].map(([x, w, h]): V3[] => [[x, 0, 0], [x, h, w], [x, h, -w]].map(([p, q, r]): V3 => [p, q, r]).reverse()), { caps: true, flat: true }); k.paint(P.pale).beam([0, 0.02, 0], [0, 0.13, 0], 0.005); k.paint({ c: 0xd8cfb6, m: M.cloth, wind: 0.1 }).sheet([-0.055, 0.035, 0], [0, 0.03, 0], [0, 0.125, 0], [-0.004, 0.125, 0]); k.pop();
  k.paint(tint(P.white, 0xc9d0cc)).lathe([[0.034, 0], [0.036, 0.075], [0.031, 0.075], [0.03, 0.03]], 10, X + 0.035, Y + HAND, -5.35, { caps: false }).push().move(X + 0.035, Y + HAND + 0.04, -5.313).turn(-HALF).torus(0.02, 0.0045, 0, 0, 0, 7, 4, Math.PI).pop(); k.paint({ c: 0x2f4a6a, vary: 0 }).push().move(X + 0.035, Y + HAND + 0.075, -5.35).pitch(HALF).torus(0.0345, 0.0025, 0, 0, 0, 10, 3).pop();
  k.paint(P.rope).tube([[X + 0.12, Y + 1.32, -9.36], [X + 0.125, Y + 1.12, -9.38]], 0.003, 3, false); k.paint(P.brass).push().move(X + 0.125, Y + 1.105, -9.38).turn(HALF).torus(0.012, 0.004, 0, 0, 0, 8, 3).box(0.006, 0.05, 0.005, 0, -0.062, 0).box(0.016, 0.006, 0.005, 0.008, -0.056, 0).box(0.012, 0.006, 0.005, 0.006, -0.044, 0).pop();
  // Two photographs behind a tin frame, and a corner of a timetable. Sun has had most of the faces.
  k.push().move(X + 0.03 * 1.3 + 0.115, Y + 1.36, -6.56).turn(HALF).roll(0.03); k.paint(P.alloy).box(0.092, 0.075, 0.006, 0, -0.037, -0.003); for (const x of [-0.021, 0.021]) { k.paint(tint(P.paper, 0xc9b48e, { vary: 0 })).quad([x - 0.018, -0.03, 0.004], [x + 0.018, -0.03, 0.004], [x + 0.018, 0.03, 0.004], [x - 0.018, 0.03, 0.004]); k.paint(tint(P.paper, x < 0 ? 0x7a5a44 : 0x5f4638, { vary: 0 })).quad([x - 0.012, -0.03, 0.005], [x + 0.012, -0.03, 0.005], [x + 0.007, -0.004, 0.005], [x - 0.007, -0.004, 0.005]).push().move(x, 0.006, 0.005).pitch(HALF).lathe([[0.0075, 0], [0.001, 0.0003]], 8, 0, 0, 0, { caps: false }).pop(); } k.pop();
  k.paint(tint(P.paper, 0xe0d3b0)).sheet([X + 0.112, Y + 0.98 + 0.2, -3.79], [X + 0.12, Y + 1.19, -3.72], [X + 0.1, Y + 1.27, -3.71], [X + 0.094, Y + 1.26, -3.78]);
  // Geraniums in a caulk tin, tied to the end post by someone who comes every day.
  k.push().move(X + 0.15, Y + 0.5, -3.75); k.paint(tint(P.steel, 0x7f8a86)).lathe([[0.055, 0], [0.057, 0.12], [0.05, 0.12]], 11, 0, 0, 0, { caps: false }); k.paint(P.dirt).lathe([[0.05, 0.105], [0.001, 0.11]], 9, 0, 0, 0, { caps: false }); k.paint(P.rope).push().move(-0.12, 0.07, 0).pitch(HALF).torus(0.19, 0.005, 0, 0, 0, 14, 3).pop(); k.paint(tint(P.leaf, 0x5d7a44)); for (let i = 0; i < 9; i++) { const q = i * 2.4, r = 0.05 + (i % 3) * 0.018; blade(k, [Math.cos(q) * 0.012, 0.11, Math.sin(q) * 0.012], [Math.cos(q) * r, 0.17 + (i % 4) * 0.025, Math.sin(q) * r], 0.05, [-Math.sin(q), 0, Math.cos(q)]); } k.paint({ c: 0xb8505a, m: M.leaf }); for (const [x, y, z] of [[0.03, 0.27, 0.02], [-0.02, 0.25, -0.03], [0.02, 0.24, -0.045]]) k.ball(0.022, 0.017, 0.022, x, y, z, 6, 4).beam([x * 0.3, 0.13, z * 0.3], [x, y, z], 0.004); k.pop();
  if (old) { k.push().move(X + 0.055, Y + LOW - 0.11, -5.1).turn(HALF); k.paint({ c: 0x4f7f86, m: M.cloth }).quad([-0.035, -0.12, 0.004], [0.035, -0.12, 0.004], [0.03, 0, 0.004], [-0.03, 0, 0.004]); k.paint(P.cream).box(0.066, 0.02, 0.012, 0, -0.005, 0); k.pop(); peg(X + 0.06, Y + LOW - 0.085, -5.1); }
}

/** Sixteen things that will hold a lantern. Drawn at the point of fixing; returns how far below it things hang. */
function hook(k: Kit, kind: number, row: Row): number {
  const wire = tint(P.iron, 0x4a4643), side = row !== 'top'; k.push();
  const s = (pts: V3[], r: number, p: Paint, seg = 5) => k.paint(p).tube(pts, r, seg);
  switch (kind) {
    case 0: s([[0, 0.03, 0], [0, -0.05, 0], [0.012, -0.075, 0], [0.03, -0.066, 0]], 0.006, P.iron); k.pop(); return 0.072;                                             // ship's hook
    case 1: k.paint(P.brass).box(0.012, 0.09, 0.035, -0.004, -0.02, 0); s([[0, 0.05, 0], [0.05, 0.03, 0], [0.065, 0.055, 0]], 0.006, P.brass); s([[0, 0, 0], [0.03, -0.035, 0], [0.06, -0.03, 0], [0.066, 0, 0]], 0.007, P.brass); k.pop(); return 0.028;
    case 2: k.paint(P.iron).push().move(0, -0.03, 0).turn(HALF).torus(0.028, 0.006, 0, 0, 0, 10, 4).pop().box(0.012, 0.05, 0.012, 0, -0.005, 0); k.pop(); return 0.056;
    case 3: k.paint(P.brass).push().move(0, -0.03, 0).torus(0.022, 0.004, 0, 0, 0, 8, 4, 4.4).pop().cyl(0.004, 0.03, 0, -0.01, 0, 5); k.pop(); return 0.05;                 // cup hook
    case 4: s([[0, 0.02, 0], [0.03, 0.0, 0], [0.055, -0.02, 0], [0.066, 0.01, 0]], 0.004, wire, 4); k.pop(); return 0.02;                                                    // nail, bent
    case 5: s([[-0.01, 0.06, 0], [0.004, 0.01, 0], [0.02, -0.035, 0], [0.05, -0.04, 0], [0.06, -0.012, 0]], 0.005, P.alloy); k.paint(P.alloy).ball(0.006, 0.024, 0.016, 0.004, 0.075, 0, 8, 5); k.pop(); return 0.036; // somebody's spoon
    case 6: s([[-0.045, 0.02, 0], [-0.045, -0.04, 0], [0.045, -0.04, 0], [0.045, 0.02, 0]], 0.006, tint(P.brass, 0x8c7038)); k.pop(); return 0.044;                          // drawer handle
    case 7: k.paint(P.rust).push().move(0, -0.04, 0).torus(0.042, 0.011, 0, 0, 0, 9, 4, 4.9).pop(); k.pop(); return 0.07;                                                   // horseshoe, points up of course
    case 8: k.paint(tint(P.pale, 0x9a7440)).push().roll(side ? -1.2 : 0).cyl(0.012, 0.09, 0, side ? -0.01 : -0.08, 0, 7, 0.014).pop(); k.pop(); return side ? 0.0 : 0.07;
    case 9: k.paint(wire); for (const z of [-0.012, 0.004, 0.016]) k.push().move(0, 0.1, z).torus(0.078, 0.0035, 0, 0, 0, 10, 3).pop(); s([[0, 0.02, 0], [0, -0.05, 0]], 0.004, wire, 4); k.pop(); return 0.05;
    case 10: k.paint(tint(P.timber, 0x4a3020, { m: M.cloth })).push().move(0, 0.1, 0).torus(0.08, 0.008, 0, 0, 0, 10, 4).pop().beam([0, 0.02, 0], [0, -0.07, 0], 0.004, 0.022); k.paint(P.brass).box(0.012, 0.026, 0.032, 0, -0.02, 0); k.pop(); return 0.07; // dog lead
    case 11: k.paint(P.white).ball(0.026, 0.026, 0.026, 0.05, 0.0, 0, 8, 6); k.paint(P.brass).push().roll(-HALF).cyl(0.01, 0.05, 0, 0, 0, 7).pop(); k.pop(); return 0.0;      // door knob
    case 12: k.paint(P.iron).box(0.02, 0.05, 0.03, 0.006, -0.01, 0).beam([0.03, 0.01, -0.06], [0.03, 0.01, 0.06], 0.02); k.pop(); return -0.004;                              // cleat
    case 13: k.paint(tint(P.sky, 0x5a7f94)).box(0.018, 0.075, 0.012, 0.01, -0.045, -0.007).box(0.018, 0.075, 0.012, 0.01, -0.045, 0.007); k.pop(); return 0.04;                   // clothes peg
    case 14: k.paint(tint(P.timber, 0x8a5a2e)).ball(0.034, 0.045, 0.02, 0, -0.055, 0, 9, 6); s([[0, 0.02, 0], [0, -0.1, 0]], 0.006, P.rope, 4); s([[0, -0.1, 0], [0.014, -0.125, 0], [0.028, -0.11, 0]], 0.005, P.iron, 4); k.pop(); return 0.12; // pulley block
    default: k.paint({ c: 0xb06a5c, m: M.cloth }).push().move(0.02, 0.0, 0).turn(HALF); for (const q of [-1, 1]) k.sheet([0, 0, 0], [q * 0.05, -0.024, 0.006], [q * 0.055, 0.024, 0.01], [0, 0.006, 0]); k.pop(); s([[0.02, 0, 0], [0.026, -0.05, 0]], 0.004, { c: 0xb06a5c, m: M.cloth }, 4); k.pop(); return 0.05; // hair ribbon
  }
}

const TIN = tint(P.steel, 0x8f9a9c), GLOW: Paint = { c: 0xe8963c, m: M.lamp, glow: 0.23, vary: 0.02 };
const ring6 = (r: number, y: number, n = 6): V3[] => Array.from({ length: n }, (_, i) => { const a = -(i + 0.5) / n * TAU; return [r * Math.cos(a), y, r * Math.sin(a)]; });
/** A bail for the hook and a flame at the bottom of it. All hang from the origin. */
function bail(k: Kit, drop: number, w: number, p: Paint = P.iron) { k.paint(p).tube([[0, -drop, -w], [0, -drop * 0.45, -w * 0.86], [0, -0.004, -w * 0.2], [0, -0.004, w * 0.2], [0, -drop * 0.45, w * 0.86], [0, -drop, w]], 0.0035, 4, false); }
/** The hot middle of the light, on the side of the glass you are looking at. This is what carries across water. */
function flame(k: Kit, kind: number) {
  const f = ({ 0: [0.0535, -0.185, 4], 1: [0.0675, -0.185, 4], 2: [0.0515, -0.148, 4], 3: [0.0865, -0.165, 2], 6: [0.0445, -0.25, 4], 10: [0.0555, -0.215, 4], 11: [0.0895, -0.15, 4], 12: [0.066, -0.2, 2] } as Record<number, [number, number, number]>)[kind]; if (!f) return;
  const [r, y, n] = f; k.paint({ c: 0xffc983, m: M.lamp, glow: 0.8, vary: 0 }); for (let i = 0; i < n; i++) k.push().turn(i * TAU / n + HALF).move(0, y, r).tri([0, -0.02, 0], [0.0095, 0, 0], [0, 0.036, 0]).tri([0, -0.02, 0], [0, 0.036, 0], [-0.0095, 0, 0]).pop();
}
function lantern(k: Kit, kind: number) {
  switch (kind) {
    case 0: { // Hurricane lamp, the same red it always was, mostly
      bail(k, 0.13, 0.085); k.paint(tint(P.oxblood, 0x7a2f24, { m: M.metal })).lathe([[0.062, -0.34], [0.068, -0.325], [0.066, -0.285], [0.035, -0.27], [0.032, -0.255]], 11, 0, 0, 0).lathe([[0.052, -0.125], [0.05, -0.115], [0.028, -0.095], [0.03, -0.075], [0.012, -0.06]], 11, 0, 0, 0); for (const z of [-0.075, 0.075]) k.tube([[0, -0.3, z * 0.8], [0, -0.26, z], [0, -0.14, z], [0, -0.09, z * 0.45]], 0.008, 5, false);
      k.paint(GLOW).lathe([[0.032, -0.255], [0.052, -0.21], [0.05, -0.16], [0.034, -0.125]], 11, 0, 0, 0, { caps: false }); return; }
    case 1: { // Off a ship: ribbed glass in a brass cage
      bail(k, 0.07, 0.05, P.brass); k.paint(P.brass).lathe([[0.075, -0.09], [0.07, -0.075], [0.03, -0.06], [0.016, -0.045]], 12, 0, 0, 0).lathe([[0.07, -0.3], [0.076, -0.285], [0.076, -0.265]], 12, 0, 0, 0); k.paint({ ...GLOW, c: 0xe6a85c, glow: 0.22 }).lathe(Array.from({ length: 9 }, (_, i): V2 => [i % 2 ? 0.066 : 0.056, -0.265 + i * 0.0218]), 12, 0, 0, 0, { caps: false }); k.paint(P.brass); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.beam([Math.cos(a) * 0.074, -0.27, Math.sin(a) * 0.074], [Math.cos(a) * 0.074, -0.085, Math.sin(a) * 0.074], 0.006); } k.push().move(0, -0.18, 0).pitch(HALF).torus(0.075, 0.004, 0, 0, 0, 12, 3).pop(); return; }
    case 2: { // Jam jar on a wire
      bail(k, 0.07, 0.042); k.paint(P.alloy).lathe([[0.044, -0.088], [0.044, -0.068]], 10, 0, 0, 0, { caps: false }); k.paint({ c: 0xe8b878, m: M.lamp, glow: 0.26, vary: 0.02 }).lathe([[0.044, -0.2], [0.05, -0.19], [0.05, -0.1], [0.042, -0.086]], 10, 0, 0, 0); k.paint(P.cream).cyl(0.018, 0.05, 0, -0.196, 0, 7); k.paint({ c: 0x7f9a6a, m: M.leaf, vary: 0.1 }); for (let i = 0; i < 4; i++) { const a = i * 1.6; blade(k, [Math.cos(a) * 0.05, -0.095, Math.sin(a) * 0.05], [Math.cos(a) * 0.08, -0.14, Math.sin(a) * 0.08], 0.02, [-Math.sin(a), 0, Math.cos(a)]); } return; }
    case 3: { // Paper, wax crayon, enormous confidence
      k.paint({ c: 0xb06a5c, m: M.cloth }).tube([[0, 0, 0], [0, -0.06, 0]], 0.003, 3, false); const pts: V3[][] = [-0.27, -0.22, -0.165, -0.11, -0.06].map((y, j) => ring6([0.04, 0.078, 0.085, 0.078, 0.04][j], y, 10)); k.skin(pts, { caps: false, paint: (r, i) => ({ c: i % 2 ? [0xf2d79a, 0xe9b7a0, 0xf2d79a, 0xe9b7a0][r] : [0xe9c06a, 0xf2e2b8, 0xd99a76, 0xf2e2b8][r], m: M.lamp, glow: 0.2, vary: 0.03 }) }); k.paint({ c: 0x37598c, m: M.paper }); k.push().move(0.083, -0.165, 0.004).turn(HALF).letters('W', 0.05, 0, -0.025, 0.004, { weight: 0.007, hand: 0.1 }).pop(); k.paint({ c: 0xb9862e, m: M.cloth, wind: 0.12 }); for (let i = 0; i < 5; i++) k.sheet([(i - 2) * 0.014, -0.35 - (i % 2) * 0.03, 0], [(i - 2) * 0.014 + 0.008, -0.35 - (i % 2) * 0.03, 0], [(i - 2) * 0.012 + 0.008, -0.268, 0], [(i - 2) * 0.012, -0.268, 0]); return; }
    case 4: { // Bean tin, punched with a nail: a fish, if you know
      bail(k, 0.08, 0.05); k.paint(TIN).lathe([[0.05, -0.215], [0.052, -0.21], [0.05, -0.15], [0.052, -0.145], [0.05, -0.085], [0.053, -0.08]], 12, 0, 0, 0, { caps: false }).lathe([[0.001, -0.2], [0.049, -0.2]], 10, 0, 0, 0, { caps: false }); k.paint(GLOW); for (let i = 0; i < 26; i++) { const a = i * 0.62, y = -0.1 - (i % 5) * 0.021, c = Math.cos(a), s = Math.sin(a), q = 0.0535, w = 0.0055; k.quad([c * q + s * w, y - w, s * q - c * w], [c * q - s * w, y - w, s * q + c * w], [c * q - s * w, y + w, s * q + c * w], [c * q + s * w, y + w, s * q - c * w]); } k.lathe([[0.03, -0.12], [0.001, -0.1]], 8, 0, 0, 0, { caps: false }); return; }
    case 5: { // Railway hand lamp, one green eye
      bail(k, 0.09, 0.05); k.paint(tint(P.black, 0x25282a)).box(0.12, 0.17, 0.11, 0, -0.27, 0).lathe([[0.06, -0.1], [0.05, -0.085], [0.028, -0.075], [0.03, -0.06], [0.012, -0.05]], 10, 0, 0, 0); k.push().move(0.06, -0.19, 0).roll(-HALF).paint(P.brass).lathe([[0.048, 0], [0.05, 0.016], [0.042, 0.02]], 12, 0, 0, 0, { caps: false }).paint(GLOW).lathe([[0.042, 0.012], [0.026, 0.026], [0.001, 0.03]], 12, 0, 0, 0, { caps: false }).pop(); k.push().move(-0.06, -0.19, 0).roll(HALF).paint(P.lampGreen).lathe([[0.036, 0.004], [0.001, 0.014]], 10, 0, 0, 0, { caps: false }).pop(); k.paint(P.cream).push().move(0, -0.2, 0.0565).letters('BW', 0.032, 0, -0.03, 0, { weight: 0.005 }).pop(); return; }
    case 6: { // Bottle with its bottom cut off
      k.paint(tint(P.rope, 0x8d7a58)).tube([[0, 0, 0], [0, -0.07, 0]], 0.004, 4, false); k.paint(P.pale).cyl(0.011, 0.03, 0, -0.08, 0, 7); k.paint({ c: 0x7fa05a, m: M.lamp, glow: 0.2, vary: 0.02 }).lathe([[0.042, -0.31], [0.043, -0.18], [0.032, -0.145], [0.015, -0.12], [0.015, -0.07], [0.018, -0.066]], 11, 0, 0, 0, { caps: false }); k.paint(GLOW).lathe([[0.001, -0.31], [0.013, -0.3], [0.001, -0.25]], 7, 0, 0, 0, { caps: false }); k.paint(P.iron).push().move(0, -0.312, 0).pitch(HALF).torus(0.043, 0.004, 0, 0, 0, 11, 3).pop(); return; }
    case 7: { // Bicycle lamp. The bicycle is across the water
      k.paint(P.iron).tube([[0, 0, 0], [0, -0.05, 0]], 0.005, 4, false); k.paint(tint(P.alloy, 0xaeb2ae)).push().move(-0.03, -0.09, 0).roll(-HALF).lathe([[0.02, -0.045], [0.042, -0.02], [0.05, 0.03]], 12, 0, 0, 0, { caps: false }).paint(GLOW).lathe([[0.048, 0.028], [0.03, 0.04], [0.001, 0.044]], 12, 0, 0, 0, { caps: false }).pop(); k.paint(tint(P.alloy, 0x8f9391)).box(0.03, 0.03, 0.024, -0.03, -0.06, 0); return; }
    case 8: { // Landing light off an aircraft that no longer needs one
      bail(k, 0.06, 0.09, P.steel); k.paint(tint(P.alloy, 0xb4b8b4)).push().move(-0.03, -0.16, 0).roll(-HALF).lathe([[0.03, -0.06], [0.08, -0.04], [0.118, 0.01], [0.122, 0.03], [0.112, 0.034]], 16, 0, 0, 0, { caps: false }).paint({ ...GLOW, c: 0xe2a862, glow: 0.13 }).lathe([[0.112, 0.028], [0.07, 0.036], [0.001, 0.04]], 16, 0, 0, 0, { caps: false }).pop(); k.paint(P.black); k.beam([0.006, -0.16, -0.11], [0.006, -0.16, 0.11], 0.004); k.paint(P.mustard); for (const z of [-0.1, 0.1]) k.box(0.02, 0.02, 0.02, -0.015, -0.07, z * 0.92); return; }
    case 9: { // A house, with everyone home
      k.paint(P.rope).tube([[0, 0, 0], [0, -0.05, 0]], 0.003, 3, false); k.paint(tint(P.pale, 0xb08a55)).box(0.11, 0.1, 0.09, 0, -0.25, 0, { top: true }); k.paint(tint(P.oxblood, 0x7a2f24)); for (const s of [-1, 1]) k.quad(...((s > 0 ? [[-0.065, -0.155, 0.06], [0.065, -0.155, 0.06], [0.065, -0.05, 0], [-0.065, -0.05, 0]] : [[0.065, -0.155, -0.06], [-0.065, -0.155, -0.06], [-0.065, -0.05, 0], [0.065, -0.05, 0]]) as [V3, V3, V3, V3])); k.paint(tint(P.pale, 0xa07a48)).tri([0.055, -0.15, 0.045], [0.055, -0.15, -0.045], [0.055, -0.06, 0]).tri([-0.055, -0.15, -0.045], [-0.055, -0.15, 0.045], [-0.055, -0.06, 0]); k.paint(GLOW); for (const [x, y, w, h] of [[-0.028, -0.2, 0.024, 0.03], [0.026, -0.2, 0.026, 0.034]]) k.quad([x - w / 2, y - h / 2, 0.0455], [x + w / 2, y - h / 2, 0.0455], [x + w / 2, y + h / 2, 0.0455], [x - w / 2, y + h / 2, 0.0455]); k.quad([0.0555, -0.24, 0.014], [0.0555, -0.24, -0.018], [0.0555, -0.18, -0.018], [0.0555, -0.18, 0.014]).quad([0.0555, -0.13, 0.01], [0.0555, -0.13, -0.01], [0.0555, -0.105, -0.01], [0.0555, -0.105, 0.01]); return; }
    case 10: { // Barn lantern: four panes, a tin hat
      bail(k, 0.07, 0.03); k.paint(tint(TIN, 0x6d7a72)).box(0.14, 0.02, 0.14, 0, -0.31, 0); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.012, 0.16, 0.012, a * 0.058, -0.29, b * 0.058, { bottom: true, top: true }); k.skin([ring6(0.108, -0.13, 4), ring6(0.04, -0.075, 4), ring6(0.036, -0.055, 4)], { flat: true, caps: true }); k.paint(GLOW).box(0.108, 0.158, 0.108, 0, -0.289, 0, { top: true, bottom: true }); k.paint(tint(TIN, 0x6d7a72)); for (const y of [-0.235, -0.185]) k.box(0.124, 0.005, 0.124, 0, y, 0, { top: true, bottom: true }); return; }
    case 11: { // Net float, blown the year of the flood
      k.paint(P.rope).tube([[0, 0, 0], [0, -0.06, 0]], 0.005, 4, false); k.paint({ c: 0x86b096, m: M.lamp, glow: 0.13, vary: 0.02 }).ball(0.088, 0.088, 0.088, 0, -0.15, 0, 12, 8); k.paint(tint(P.rope, 0x8a744e)); for (let i = 0; i < 4; i++) k.push().move(0, -0.15, 0).turn(i * Math.PI / 4).torus(0.091, 0.0035, 0, 0, 0, 12, 3).pop(); for (const [y, r] of [[-0.11, 0.082], [-0.15, 0.092], [-0.19, 0.082]]) k.push().move(0, y, 0).pitch(HALF).torus(r, 0.0035, 0, 0, 0, 12, 3).pop(); k.tube([[0, -0.24, 0], [0.004, -0.3, 0]], t => 0.006 + 0.004 * t, 4); return; }
    case 12: { // Six panes from six windows
      bail(k, 0.07, 0.03); k.paint(P.brass).skin([ring6(0.075, -0.3), ring6(0.08, -0.285)], { caps: true, flat: true }).skin([ring6(0.095, -0.12), ring6(0.03, -0.07), ring6(0.026, -0.05)], { caps: true, flat: true }); const c = [0xf0bf74, 0xb0564a, 0x7fa898, 0xf0bf74, 0xc98a3a, 0x6f8ab0]; k.skin([ring6(0.07, -0.285), ring6(0.075, -0.12)], { paint: (_, i) => ({ c: c[i], m: M.lamp, glow: 0.27, vary: 0.02 }) }); k.paint(P.brass); for (const p of ring6(0.075, 0)) k.beam([p[0] * 0.95, -0.285, p[2] * 0.95], [p[0] * 1.02, -0.12, p[2] * 1.02], 0.008); return; }
    case 13: { // Teapot. It had stopped being good at tea
      k.paint(P.rope).tube([[0, 0, 0], [0, -0.09, 0]], 0.004, 4, false); const e = tint(P.sky, 0x5f8090, { m: M.paint }); k.paint(e).lathe([[0.05, -0.23], [0.082, -0.2], [0.086, -0.165], [0.062, -0.125]], 13, 0, 0, 0).tube([[0.07, -0.19, 0], [0.11, -0.175, 0], [0.13, -0.13, 0]], t => 0.02 - t * 0.009, 7, false).tube([[-0.07, -0.135, 0], [-0.125, -0.135, 0], [-0.13, -0.185, 0], [-0.08, -0.205, 0]], 0.008, 5, false); k.paint(GLOW).lathe([[0.062, -0.124], [0.001, -0.116]], 12, 0, 0, 0, { caps: false }).ball(0.012, 0.012, 0.012, 0.136, -0.122, 0, 7, 5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = Math.cos(a) * 0.087, z = Math.sin(a) * 0.087, w = 0.006, s = Math.sin(a) * w, c = Math.cos(a) * w; k.quad([x + s, -0.176, z - c], [x - s, -0.176, z + c], [x - s, -0.164, z + c], [x + s, -0.164, z - c]); } k.paint(e).lathe([[0.052, -0.09], [0.03, -0.074], [0.008, -0.07], [0.01, -0.056]], 11, 0, 0, 0); return; }
    case 14: { // A torch, a sock, a great deal of tape
      k.paint({ c: 0xb9862e, m: M.cloth }).tube([[0, 0, 0], [0, -0.05, 0]], 0.006, 4, false); k.paint(tint(P.rubber, 0x2f3a44)).cyl(0.018, 0.12, 0, -0.17, 0, 9); k.paint(tint(P.cream, 0xc9c2a8, { m: M.paper })).cyl(0.0205, 0.024, 0, -0.1, 0, 9).cyl(0.0205, 0.018, 0, -0.14, 0, 9); k.paint(tint(P.rubber, 0x2f3a44)).lathe([[0.03, -0.215], [0.032, -0.19], [0.018, -0.17]], 11, 0, 0, 0, { caps: false }); k.paint(GLOW).lathe([[0.001, -0.216], [0.03, -0.213]], 11, 0, 0, 0, { caps: false }); k.paint({ c: 0xe0b487, m: M.lamp, glow: 0.22 }).lathe([[0.046, -0.285], [0.03, -0.205]], 9, 0, 0, 0, { caps: false }); return; }
    default: { // Flower pot, right way up for once
      bail(k, 0.1, 0.062); k.paint(tint(P.brick, 0xa2603f)).lathe([[0.045, -0.23], [0.066, -0.13], [0.074, -0.128], [0.075, -0.1], [0.066, -0.1]], 12, 0, 0, 0); k.paint(GLOW).lathe([[0.066, -0.104], [0.001, -0.098]], 11, 0, 0, 0, { caps: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, q = 0.058, x = Math.cos(a) * q, z = Math.sin(a) * q, w = 0.009, s = Math.sin(a) * w, c = Math.cos(a) * w; k.quad([x + s, -0.185, z - c], [x - s, -0.185, z + c], [x - s * 0.2, -0.158, z + c * 0.2], [x + s * 0.2, -0.158, z - c * 0.2]); } k.paint(P.cream).push().move(0, -0.119, 0).pitch(HALF).torus(0.076, 0.004, 0, 0, 0, 12, 3).pop(); return; }
  }
}
