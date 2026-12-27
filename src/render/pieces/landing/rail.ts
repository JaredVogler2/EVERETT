// The lantern rail. If somebody of yours is still across the water, you hang a
// light here. You take it down yourself when they come, or they do.
import { Kit, M, type Mesh, type Paint, type V2, type V3, weld } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import { P } from '../palette.ts';
import { potted } from '../grow.ts';
import { finish, HALF, TAU, tint, wobble } from './bits.ts';
import { hook, lantern } from './lanterns.ts';
import { smoother, strap } from '../handwork.ts';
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
  const lit: V3[] = [], bare = new Kit(1), up_ = new Kit(1602);
  HANG.forEach((h, i) => {
    const [x, y, z] = place(h), l = week && !WEEK.includes(i) ? bare : up_; up_.push().move(x, y, z); const drop = hook(l, h.hook, h.row); k.push().move(x, y, z).anchor('lantern' + i, 0, -drop, h.row === 'top' ? 0 : 0.03); if (i === 11) k.anchor('lantern.7', 0, -drop, 0); k.pop();
    // Adding a lantern must not turn its neighbours.
    up_.move(0, -drop, 0).turn(wobble(i) * 0.9 + (h.row === 'top' ? 0 : 0.2)); if (h.row !== 'top') up_.move(0.06, 0, 0);
    if (up.has(i)) { lantern(up_, week ? OWN[WEEK.indexOf(i)] : h.kind); lit.push([x + (h.row === 'top' ? 0 : 0.06), y - drop - 0.22, z]); }
    up_.pop();
  });
  if (week) WEEK.forEach((i, d) => tape(k, HANG[i].z + (HANG[i].hook === 9 ? 0.14 : 0), DAYS[d], d));
  // Neighbouring flames share a pool of light.
  for (let b = 0; b < 6; b++) { const g = lit.filter(p => Math.floor((p[2] + 15) / 1.92) === b); if (g.length) { const m = [0, 1, 2].map(i => g.reduce((s, p) => s + p[i], 0) / g.length); k.light(m[0] + 0.1, m[1], m[2], { r: 4.6 + g.length * 0.7, p: 0.3 + 0.13 * g.length, c: 0xffb468, name: 'lanterns' + b }); } }
  const s = (i: number, z: number, y: number = Y, x = X + 0.6) => k.mark('landing.rail' + i, x, y, z, -HALF + wobble(i + 20) * 0.3, i === 2 ? 'stand' : 'lean'); s(0, -14.1); s(1, -11.35); s(2, -10.35, Y + 0.17, X + 0.42); s(3, -8.2); s(4, -6.0); s(5, -4.45);
  // Flat, dry, and lit from above: the one place on the landing to write anything down.
  k.anchor('rail.letter', X + 0.03, Y + HAND + 0.003, -8.9).solid(0.24, 11.4, X, -9.3, Y, 1.3);
  return weld([finish(k, [Y]), up_.build()]);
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
  for (const [a, b, c] of [[-12.2, -9.42, 0x4f7f86], [-9.22, -6.65, 0xb9862e], ...(old ? [[-6.45, -3.85, 0x8a4a3a]] : [])]) { k.paint(tint(P.rust, c, { m: M.paint, vary: 0.05 })).box(0.028, 0.095, b - a, X + 0.03, Y + LOW - 0.05, (a + b) / 2); for (const z of [a + .06, b - .06]) for (const y of [-.025, .025]) k.paint({ c: 0x4b4038, m: M.metal, v: 4, vary: .05 }).push().move(X + .0435, Y + LOW - .005 + y, z).roll(-HALF).lathe([[.0105, 0], [.0105, .0012], [.0068, .0014], [.0062, .0044], [.0030, .0056], [.0002, .0058]], 14, 0, 0, 0, { caps: false }).pop().near(k => k.paint({ c: 0x6b3f28, m: M.paint, v: 1, vary: .1 }).push().move(X + .0445, Y + LOW - .005 + y, z).turn(HALF).quad([-.0022, -.012 - .016 * k.rand(), .0002], [.0016, -.014 - .010 * k.rand(), .0002], [.0034, -.004, .0002], [-.0038, -.004, .0002]).pop()); }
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
  for (const [z, row, c] of list) ribbon(k, z, row, c);
}
/** Tied on, once round, and left to the weather. */
function ribbon(k: Kit, z: number, row: Row, c: number) {
  const w = .014 + k.rand() * .010, a0 = k.rand() * 6, faded = mix(c, 0xcfc3a8, .18 + k.rand() * .3), top = row === 'top', y = Y + (top ? sagAt(z) + .035 : row === 'hand' ? HAND - .03 : LOW), rx = top ? (z < -8.13 ? .068 + .012 * (z + 15.2) / 7.18 : .078 - .018 * (z + 8.25) / 4.9) + .003 : row === 'hand' ? .080 : .018, ry = top ? rx : row === 'hand' ? .058 : .052, x = X + (top ? .012 * Math.sin(z) : row === 'hand' ? .02 : .03);
  // Once round, a little askew. A beam is round and a rail has corners.
  const loop = Array.from({ length: 21 }, (_, i): V3 => { const a = i / 20 * TAU, e = top ? 1 : .32, C = Math.cos(a), S = Math.sin(a), f = (v: number) => Math.sign(v) * Math.abs(v) ** e; return [x + f(C) * rx, y + f(S) * ry, z + .006 * Math.sin(a + a0)]; });
  k.paint({ c: faded, m: M.cloth, vary: 0 }); strap(k, loop, w, [0, 0, 1], .0012); const kx = x + rx + .003, ky = y - (top ? .012 : .004); k.ball(.0055, .0075, .0075, kx, ky, z, 9, 6);
  // Two ends, neither as long as it was. They turn over as they hang, and go white and thin at the bottom.
  for (const s of [-1, 1]) {
    const l = (.10 + k.rand() * .22) * (s > 0 ? 1 : .72), turns = (k.rand() - .5) * 5, lean = s * (.05 + k.rand() * .10), n = 12, at = (t: number): V3 => [kx + .004 + .020 * Math.sin(t * 5 + a0) * t + .012 * t, ky - l * t * (1 - .06 * t), z + lean * l * t + .012 * Math.sin(t * 4 + a0 * s) * t], way = (t: number) => a0 * .2 + s * .3 + turns * t * t; k.paint({ c: faded, m: M.cloth, vary: 0, wind: .85 });
    for (const f of [1, -1]) k.net(n, 2, (r, q) => { const t = r / n, p = at(1 - t), b = way(1 - t), e = (q - 1) * f * w / 2 * (1 - .12 * (1 - t)), cut = t === 0 ? (q === 1 ? .008 : -.002) : 0, cup = q === 1 ? .0015 * f : 0; return { p: [p[0] - Math.sin(b) * e + Math.cos(b) * cup, p[1] + cut, p[2] - Math.cos(b) * e - Math.sin(b) * cup], n: [Math.cos(b) * f, .15, -Math.sin(b) * f], u: q * w / 2, v: t * l, wind: (1 - t) ** 1.3, dim: .82 + .18 * (1 - t) }; });
  }
}
const mix = (a: number, b: number, t: number) => [16, 8, 0].reduce((s, q) => s | Math.round(((a >> q) & 255) * (1 - t) + ((b >> q) & 255) * t) << q, 0);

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
  for (let i = 1; i < 12; i++) { const t = i / 12, y = a[1] + (b[1] - a[1]) * t - 0.3 * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t; if (i % 3) { k.push().move(X + .03, y - .024, z).turn(HALF - .5 + k.rand()).roll((k.rand() - .5) * .3); shell(k, .021 + .006 * k.rand()); k.pop(); } else k.paint(tint(P.pale, 0xa87c4c)).push().move(X + 0.03, y - 0.004, z).pitch(HALF).cyl(0.017, 0.045, 0, -0.022, 0, 7).pop(); }
  // A bell, for whoever sees her first.
  k.push().move(X + 0.17, Y + 1.72, -12.3); k.paint(P.iron).beam([-0.1, 0.06, 0], [0.02, 0.06, 0], 0.018).beam([-0.1, -0.04, 0], [-0.01, 0.055, 0], 0.012); k.paint({ ...P.brass, vary: 0.03 }).lathe([[.0575, -.0905], [.0625, -.0905], [.0625, -.086], [.0570, -.076], [.0490, -.056], [.0430, -.032], [.0395, -.008], [.0340, .006], [.0240, .015], [.0110, .019], [.0085, .024], [.0085, .050]], 30, 0, 0, 0, { caps: false }).paint(tint(P.brass, 0x5a4522)).skin([[.0350, -.004], [.0400, -.034], [.0545, -.076], [.0575, -.0905]].map(([r, y]) => Array.from({ length: 24 }, (_, i): V3 => { const a = -i / 24 * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; })), { caps: false }).paint(P.iron).tube([[0, 0, 0], [0, -.074, 0]], .0025, 6, false).ball(.0105, .0125, .0105, 0, -.080, 0, 12, 8).push().move(0, .052, 0).torus(.0085, .0024, 0, 0, 0, 16, 6).pop(); k.paint(P.rope).tube([[0, -0.08, 0], [0.004, -0.2, 0], [0, -0.32, 0.004]], t => 0.006 + 0.005 * (t > 0.8 ? 1 : 0), 5); k.anchor('landing.bell', 0, -0.3, 0).pop();
  // Mitten, shoe, key, spoon-boat, mug. Nobody has asked for them back.
  const peg = (x: number, y: number, z: number) => { k.paint(tint(P.pale, 0xb39a6c)).box(0.012, 0.055, 0.014, x, y - 0.02, z); };
  k.push().move(X + .058, Y + LOW - .098, -9.98).turn(HALF); mitten(k, 0x7a4a5a, 0xe0d3b8, 1); k.pop(); peg(X + 0.06, Y + LOW - 0.075, -9.98);
  k.paint(P.rope).tube([[X + 0.09, Y + HAND - 0.05, -6.9], [X + 0.095, Y + HAND - 0.2, -6.9]], 0.003, 3, false); k.push().move(X + .095, Y + HAND - .205, -6.9).turn(.7).roll(-1.05); shoe(k); k.pop();
  k.push().move(X + .030, Y + HAND, -11.62).turn(1.2); boat(k); k.pop();
  k.push().move(X + .035, Y + HAND, -5.35).turn(-.5); mug(k); k.pop();
  k.paint(P.rope).tube([[X + 0.12, Y + 1.32, -9.36], [X + 0.125, Y + 1.12, -9.38]], 0.003, 3, false); k.paint(P.brass).push().move(X + 0.125, Y + 1.105, -9.38).turn(HALF).torus(0.012, 0.004, 0, 0, 0, 8, 3).box(0.006, 0.05, 0.005, 0, -0.062, 0).box(0.016, 0.006, 0.005, 0.008, -0.056, 0).box(0.012, 0.006, 0.005, 0.006, -0.044, 0).pop();
  // Two photographs behind a tin frame, and a corner of a timetable. Sun has had most of the faces.
  k.push().move(X + 0.03 * 1.3 + 0.115, Y + 1.36, -6.56).turn(HALF).roll(0.03); k.paint(P.alloy).box(0.092, 0.075, 0.006, 0, -0.037, -0.003); for (const x of [-0.021, 0.021]) { k.paint(tint(P.paper, 0xc9b48e, { vary: 0 })).quad([x - 0.018, -0.03, 0.004], [x + 0.018, -0.03, 0.004], [x + 0.018, 0.03, 0.004], [x - 0.018, 0.03, 0.004]); k.paint(tint(P.paper, x < 0 ? 0x7a5a44 : 0x5f4638, { vary: 0 })).quad([x - 0.012, -0.03, 0.005], [x + 0.012, -0.03, 0.005], [x + 0.007, -0.004, 0.005], [x - 0.007, -0.004, 0.005]).push().move(x, 0.006, 0.005).pitch(HALF).lathe([[0.0075, 0], [0.001, 0.0003]], 8, 0, 0, 0, { caps: false }).pop(); } k.pop();
  k.paint(tint(P.paper, 0xe0d3b0)).sheet([X + 0.112, Y + 0.98 + 0.2, -3.79], [X + 0.12, Y + 1.19, -3.72], [X + 0.1, Y + 1.27, -3.71], [X + 0.094, Y + 1.26, -3.78]);
  // Geraniums in a caulk tin, tied to the end post by someone who comes every day.
  k.push().move(X + 0.15, Y + 0.5, -3.75); k.paint(tint(P.steel, 0x7f8a86)).lathe([[0.055, 0], [0.057, 0.12], [0.05, 0.12]], 11, 0, 0, 0, { caps: false }); k.paint(P.dirt).lathe([[0.05, 0.105], [0.001, 0.11]], 9, 0, 0, 0, { caps: false }); k.paint(P.rope).push().move(-0.12, 0.07, 0).pitch(HALF).torus(0.19, 0.005, 0, 0, 0, 14, 3).pop(); potted(k, 0, 0.105, 0, 'geranium', 0.62); k.pop();
  if (old) { k.push().move(X + 0.055, Y + LOW - 0.11, -5.1).turn(HALF); mitten(k, 0x4f7f86, 0xe0d3b8, -1); k.pop(); peg(X + 0.06, Y + LOW - 0.085, -5.1); }
}

/** Knitted by somebody who measured it against her own hand. */
function mitten(k: Kit, c: number, cuff: number, hand: 1 | -1) {
  const p: Paint = { c, m: M.cloth, v: 2, vary: 0 }, ring = (y: number, w: number, d: number, x = 0): V3[] => Array.from({ length: 16 }, (_, i): V3 => { const a = -i / 16 * TAU; return [hand * x + Math.cos(a) * w, y, Math.sin(a) * d]; });
  k.paint(p).skin([ring(-.128, .004, .003, -.002), ring(-.125, .018, .0065, -.002), ring(-.112, .030, .0095, -.002), ring(-.088, .0355, .0115), ring(-.062, .0350, .0125), ring(-.036, .0310, .0115), ring(-.016, .0275, .0100)]);
  k.tube(smoother([[hand * .020, -.050, 0], [hand * .038, -.060, .001], [hand * .050, -.076, .002], [hand * .053, -.092, .003]], 4), t => .0115 - .0035 * t * t - (t > .92 ? .003 : 0), 12); k.paint({ ...p, c: cuff }).skin([ring(-.020, .0290, .0110), ring(-.014, .0325, .0130), ring(-.002, .0330, .0132), ring(.004, .0300, .0112)], {}); k.near(k => { k.paint({ ...p, c: cuff }); for (const y of [-.070, -.084]) k.skin([ring(y - .0022, .0362, .0128), ring(y + .0022, .0362, .0129)], { caps: false }); });
}
/** One of two. The other one got home. */
function shoe(k: Kit) {
  const c: Paint = { c: 0x7a4630, m: M.cloth, v: 4, vary: 0 }, rib = (x: number, w: number, h: number, open = 0): V3[] => Array.from({ length: 15 }, (_, i): V3 => { const a = -Math.PI * .02 + Math.PI * 1.04 * i / 14, s = Math.sin(a); return [x, .006 + h * Math.max(0, s) ** .72 * (1 - open * Math.exp(-(((a - HALF) / .55) ** 2))), Math.cos(a) * w * (.86 + .14 * Math.max(0, s))]; });
  k.paint(c).skin([rib(-.064, .010, .034), rib(-.060, .0195, .043), rib(-.046, .0235, .046, .35), rib(-.022, .0225, .043, .55), rib(.002, .0235, .039, .30), rib(.026, .0265, .033), rib(.050, .0245, .027), rib(.066, .0150, .021), rib(.072, .0040, .015)], { closed: false }); k.paint({ c: 0x3a2a20, m: M.paint, v: 3, vary: 0 }).skin([0, .0062].map(y => Array.from({ length: 24 }, (_, i): V3 => { const a = -i / 24 * TAU, x = Math.cos(a), z = Math.sin(a); return [.003 + x * .073, y, z * (.0255 + .0035 * x - .003 * Math.cos(2 * a))]; })), { caps: true });
  k.near(k => { k.paint(tint(P.rope, 0xd2c29a)); for (let i = 0; i < 3; i++) k.tube(smoother([[.004 + i * .0095, .037 - i * .002, -.013], [.008 + i * .0095, .0425 - i * .003, 0], [.004 + i * .0095, .037 - i * .002, .013]], 3), .0012, 5); k.tube(smoother([[.004, .041, .004], [-.004, .052, .016], [-.002, .040, .028], [.004, .022, .031]], 4), .0011, 5); });
}
/** Whittled, and sailed once. */
function boat(k: Kit) {
  const wood: Paint = { c: 0xb98c58, m: M.wood, v: 4, vary: 0 }, rib = ([x, w, h]: V3): V3[] => Array.from({ length: 9 }, (_, i): V3 => { const a = Math.PI * i / 8, s = Math.sin(a); return [x, .001 + h * (1 - s ** .8), -Math.cos(a) * w * (.55 + .45 * (1 - s ** 3))]; }), ribs = ([[-.092, .017, .024], [-.070, .023, .025], [-.030, .0265, .025], [.020, .0245, .026], [.060, .0155, .028], [.090, .0045, .031], [.098, .0008, .033]] as V3[]).map(rib), n = ribs.length;
  k.paint(wood).skin(ribs, { closed: false }); k.paint({ ...wood, c: 0xcaa06c }).net(n - 1, 1, (r, q) => { const e = ribs[r][q ? 8 : 0]; return { p: [e[0], e[1] - .0012, e[2] * .94], n: [0, 1, 0], u: e[0], v: e[2] }; }); k.paint(wood); for (let i = 1; i < 8; i++) k.tri(ribs[0][0], ribs[0][i], ribs[0][i + 1]).tri(ribs[0][0], ribs[0][i + 1], ribs[0][i]);
  k.paint({ c: 0x8a5f34, m: M.wood, v: 4, vary: 0 }).tube([[.006, .010, 0], [.004, .150, .002]], t => .0026 - .0008 * t, 7).tube([[.004, .036, 0], [-.066, .040, .010]], .0016, 6);
  k.paint({ c: 0xd9cdb0, m: M.cloth, wind: .10, vary: 0 }); for (const f of [1, -1]) k.net(5, 4, (r, q) => { const t = r / 5, l = f > 0 ? 1 - q / 4 : q / 4, len = .062 * (1 - t); return { p: [.003 - l * len, .042 + t * .100 + .004 * l * (1 - t), .001 + .011 * Math.sin(l * Math.PI * .75) * (1 - t) + .008 * l * (1 - t)], n: [.1 * f, 0, f], u: l * .06, v: t * .1 }; });
  k.paint(P.rope).tube([[.004, .147, .002], [.094, .036, 0]], .0005, 4, false); k.near(k => k.paint(tint(P.dark, 0x4a3524)).push().move(-.0930, .0165, 0).turn(-HALF).letters('ODIE', .0062, 0, -.003, .0006, { weight: .0010, hand: .3 }).pop());
}
/** Enamel. Somebody's coffee, some year. */
function mug(k: Kit) {
  const ring = (r: number, y: number) => Array.from({ length: 26 }, (_, i): V3 => { const a = -i / 26 * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; }); k.paint({ c: 0xd6d8cc, m: M.paint, v: 0, vary: 0 }).lathe([[.0335, .0005], [.0365, .004], [.0372, .012], [.0372, .074]], 30, 0, 0, 0, { caps: false }).skin([ring(.0355, .074), ring(.0352, .008)], { caps: false }).lathe([[.0352, .008], [.001, .0075]], 26, 0, 0, 0, { caps: false }).tube(smoother([[.036, .061, 0], [.050, .062, 0], [.060, .053, 0], [.060, .035, 0], [.050, .022, 0], [.036, .020, 0]], 4), .0036, 9, false);
  k.paint({ c: 0x2f4a6a, m: M.paint, v: 0, vary: 0 }).push().move(0, .0745, 0).pitch(HALF).torus(.0364, .0016, 0, 0, 0, 32, 6).pop(); k.near(k => { for (const [a, y, r] of [[1.1, .030, .006], [2.0, .062, .004], [-1.4, .012, .005]] as const) k.paint({ c: 0x2a2320, m: M.metal, v: 7, vary: 0 }).push().turn(-a).move(.0373, y, 0).turn(HALF).pitch(HALF).lathe([[r, 0], [r * .6, .0003], [.0001, .0003]], 9, 0, 0, 0, { caps: false }).pop(); });
}
/** Half a cockle, the round side out. */
function shell(k: Kit, r: number) {
  const c = [0xd9cdb8, 0xc7bba9, 0xe0cdb4, 0xb9b2aa][Math.floor(k.rand() * 4)], at = (u: number, v: number): V3 => { const a = (u - .5) * 2.5, q = r * v * (1 - .10 * Math.abs(u - .5)), up = Math.sin(Math.PI * Math.min(1, .16 + v * .84)) * .42 + .02, rib = 1 + .05 * Math.cos(u * 11 * TAU) * v; return [Math.sin(a) * q * 1.10, r * .62 - Math.cos(a) * q * 1.55, r * up * rib * Math.cos((u - .5) * 2.2)]; };
  for (const f of [1, -1]) k.paint({ c: f > 0 ? c : 0xe9e0d2, m: M.paint, v: 2, vary: .04 }).net(5, 22, (i, j) => { const u = f > 0 ? 1 - j / 22 : j / 22, v = Math.max(.02, i / 5), e = .012, p = at(u, v), a = at(u + e, v), b = at(u, v + e), d1 = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], d2 = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], q: V3 = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]], l = (Math.hypot(...q) || 1) * (q[2] * f < 0 ? -1 : 1); return { p, n: [q[0] / l, q[1] / l, q[2] / l], u: u * r, v: v * r, dim: .8 + .2 * v }; });
}
