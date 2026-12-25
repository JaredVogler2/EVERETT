// Everything that burns, turns or stamps.
import { clamp, contact, Dice, lerp, low, ring, smooth, type Mode, type Sig } from '../dsp.ts';
import { creak, rush, spin, turn } from '../ways.ts';
import { governed, hump, wheel, type Stretch } from './stretch.ts';

type Row = readonly [number, number, number];
const few = (d: Dice, list: readonly Row[], loose = 0.02): Mode[] => list.map(([f, a, t]) => ({ f: f * (1 + loose * d.bi()), a: a * d.range(0.65, 1.3), d: t * d.range(0.85, 1.15) }));
const HULL: readonly Row[] = [[58, 0.7, 0.09], [92, 1, 0.1], [141, 0.9, 0.09], [212, 0.8, 0.08], [299, 0.6, 0.075], [402, 0.4, 0.055], [587, 0.22, 0.045]];
/** Blows that come at a rate known at every moment, each a little different and always the same difference. Fires `n` = 0, 1, 2... for ever. */
function beats(s: Stretch, phase: (t: number) => number, tail: number, f: number, make: (n: number, t: number) => void): void {
  let n = Math.floor(phase(s.t0 - tail)); const end = phase(s.t1); for (; n <= end; n++) { let t = n / f; for (let i = 0; i < 4; i++) t += (n - phase(t)) / f; if (t + tail > s.t0) make(n, t); }
}
const odd = (s: Stretch, k: number, n: number): number => { let h = Math.imul(n ^ s.seed(k), 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** Six cylinders under a steel deck. One of them has never quite agreed with the other five. */
export function ferryEngine(s: Stretch): void {
  const ten = governed(10, s.want.seed % 7, 0.011), cyl = [1, 0.86, 1.08, 0.93, 1.02, 0.7], fire = (t: number) => ten(t) * 3;
  // What reaches you through your feet: thirty shoves a second, no two the same.
  const FEET: readonly Row[] = [[31, 0.55, 0.2], [48, 0.8, 0.17], [63, 1, 0.15], [89, 0.8, 0.12], [121, 0.62, 0.1], [174, 0.36, 0.08], [240, 0.2, 0.06]];
  beats(s, fire, 0.24, 30, (n, t) => { const c = cyl[((n % 6) + 6) % 6], lean = 0.8 + 0.4 * s.slow(700 + ((n % 6) + 6) % 6, t, 9), x = s.sig(0.24); ring(x, 0, FEET.map(([f, g, q], i) => ({ f, a: g * (0.72 + 0.56 * odd(s, 720 + i, n)), d: q })), contact(4 + 2.4 * odd(s, 718, n)), 0.3 * c * lean * (0.85 + 0.3 * odd(s, 719, n))); s.put(x, t, 1, -0.08); });
  const amps = Array.from({ length: 44 }, (_, i) => { const f = (i + 1) * 5, on = (i + 1) % 6 === 0 ? 1 : (i + 1) % 2 === 0 ? 0.34 : 0.2; return on * (0.5 / (1 + Math.pow(f / 62, 2)) + 0.34 * Math.exp(-Math.pow((f - 122) / 40, 2)) + 0.12 * Math.exp(-Math.pow((f - 188) / 40, 2))); });
  s.lay(wheel(s, turn(amps, 11), t => ten(t) / 2), t => 0.045 * (0.7 + 0.6 * s.slow(701, t, 3.3)), -0.3); s.lay(wheel(s, turn(amps, 23), t => ten(t) / 2 + 0.31), t => 0.034 * (0.6 + 0.8 * s.slow(702, t, 5.7)), 0.5);
  // Plates that are not quite bolted down.
  beats(s, fire, 0.13, 30, (n, t) => { const c = cyl[((n % 6) + 6) % 6], a = c * (0.75 + 0.5 * odd(s, 703, n)); const x = s.sig(0.13); ring(x, 0, HULL.map(([f, g, q], i) => ({ f: f * (1 + 0.006 * (i % 3 - 1)), a: g * (0.7 + 0.6 * odd(s, 710 + i, n)), d: q })), contact(1.7 + 1.1 * odd(s, 704, n)), 0.26 * a * (0.55 + 0.6 * s.slow(705, t, 6.4))); s.put(x, t, 1, 0.24 * Math.sin(n)); });
  const wash = s.air(706, [['band', 118, 0.6], ['low', 380]]), blade = wheel(s, turn([1, 0.35, 0.3, 0.1], 5), t => ten(t) * 0.4); for (let i = 0; i < wash.length; i++) wash[i] *= 0.75 + 0.3 * blade[i]; s.lay(wash, t => 0.3 * (0.6 + 0.7 * s.slow(707, t, 4.1)), 0.1);
  s.wide(708, [['band', 760, 0.5]], t => 0.0075 * (0.7 + 0.6 * s.slow(709, t, 2.7)), 0.9);   // and air going down the funnel's throat
  // A mug, or a chain, on the edge of joining in.
  s.lay(s.air(715, [['band', 2350, 14]]), t => 0.05 * smooth((s.slow(716, t, 7.7) - 0.62) * 5) * (0.5 + 0.5 * Math.pow(Math.abs(Math.sin(Math.PI * fire(t))), 3)), 0.6);
}

/** One lung. You could set your watch by it if your watch were not much good. */
export function launchEngine(s: Stretch): void {
  const phase = governed(7.6, 2.2, 0.018);
  beats(s, phase, 0.32, 7.6, (n, t) => { const r = odd(s, 720, n), miss = odd(s, 721, n) < 0.022, a = miss ? 0.16 : 0.8 + 0.35 * r, x = s.sig(0.32); const pipe: Mode[] = [{ f: 74 + 5 * r, a: 1, d: 0.075 }, { f: 121 + 4 * r, a: 0.75, d: 0.06 }, { f: 196, a: 0.42, d: 0.045 }, { f: 342, a: 0.22, d: 0.03 }]; ring(x, 0, pipe, contact(5.5 + 2.5 * r), 0.62 * a); s.put(x, t, 1, 0);
    const y = s.sig(0.2); rush(y, new Dice(s.seed(722) ^ Math.imul(n, 7919)), 0, 0.17, { a: 0.24 * a, f: u => 620 - 330 * u, q: 0.6, level: u => smooth(u * 14) * Math.pow(1 - u, 2.6) }); s.put(y, t, 1, 0.12); });
  beats(s, t => phase(t) * 0.5, 0.05, 3.8, (n, t) => { const x = s.sig(0.05); ring(x, 0, [{ f: 1290, a: 0.5, d: 0.022 }, { f: 2310, a: 0.5, d: 0.016 }, { f: 3900, a: 0.3, d: 0.01 }], contact(0.3), 0.035 * (0.6 + 0.7 * odd(s, 724, n))); s.put(x, t + 0.031, 1, -0.2); s.put(x, t + 0.092, 0.6, -0.1); });
  s.lay(wheel(s, turn([0.4, 1, 0.3, 0.42, 0.2, 0.1], 4), t => phase(t) * 9), t => 0.0075 * (0.8 + 0.4 * s.slow(725, t, 3)), -0.15); s.wide(726, [['band', 310, 0.6]], t => 0.016 * (0.5 + 0.9 * s.slow(727, t, 2.9)), 0.8);
  s.now(728, 1.6, 0.5, (t, d) => { const x = s.sig(0.5); rush(x, d, 0, 0.42, { a: 0.05, f: () => 780, q: 0.6, level: u => hump(u, 0.3), grain: 0.8 }); s.put(x, t, d.get(), d.range(-0.9, 0.9)); });
}

/** Idling at the stop with the heater on and one window that buzzes. */
export function busEngine(s: Stretch): void {
  const rev = governed(10.6, 4.1, 0.013), fire = (t: number) => rev(t) * 3;
  const amps = Array.from({ length: 60 }, (_, i) => { const f = (i + 1) * 5.3; return ((i + 1) % 6 === 0 ? 1 : (i + 1) % 3 === 0 ? 0.4 : 0.2) * (0.5 / (1 + Math.pow(f / 80, 2)) + 0.26 * Math.exp(-Math.pow((f - 96) / 34, 2)) + 0.12 * Math.exp(-Math.pow((f - 228) / 60, 2))); });
  s.lay(wheel(s, turn(amps, 31), t => rev(t) / 2), t => 0.05 * (0.7 + 0.6 * s.slow(731, t, 2.6)), -0.1);
  const FLOOR_: readonly Row[] = [[34, 0.6, 0.16], [52, 0.8, 0.14], [79, 1, 0.12], [113, 0.8, 0.1], [165, 0.55, 0.08], [236, 0.4, 0.06], [350, 0.22, 0.04]];
  beats(s, fire, 0.2, 31.8, (n, t) => { const x = s.sig(0.2); ring(x, 0, FLOOR_.map(([f, g, q], i) => ({ f, a: g * (0.7 + 0.6 * odd(s, 750 + i, n)), d: q })), contact(3 + 2.2 * odd(s, 748, n)), 0.24 * (0.7 + 0.6 * odd(s, 749, n)) * (0.85 + 0.3 * s.slow(739, t, 1.7))); s.put(x, t, 1, -0.05); });
  const KNOCK: readonly Row[] = [[610, 0.6, 0.02], [1010, 0.8, 0.018], [1680, 0.7, 0.014], [2540, 0.5, 0.01], [3900, 0.25, 0.007]];
  beats(s, fire, 0.06, 31.8, (n, t) => { const x = s.sig(0.06), a = 0.5 + 0.8 * odd(s, 732, n) * odd(s, 733, n); ring(x, 0, KNOCK.map(([f, g, q], i) => ({ f, a: g * (0.5 + odd(s, 734 + i, n)), d: q })), contact(0.34), 0.09 * a); s.put(x, t, 1, 0.1); });
  // The window finds the engine's pitch every so often, and tells everyone.
  s.lay(wheel(s, turn([0, 0.3, 0.6, 1, 0.8, 0.7, 0.5, 0.42, 0.36, 0.26, 0.2, 0.15, 0.1], 9), t => rev(t) * 6), t => 0.024 * Math.pow(smooth((s.slow(740, t, 4.7) - 0.45) * 3), 2) * (0.8 + 0.4 * s.slow(741, t, 0.31)), 0.75);
  s.wide(742, [['band', 480, 0.5], ['low', 2200]], t => 0.024 * (0.9 + 0.2 * s.slow(743, t, 6)), 0.85); s.lay(wheel(s, turn([1, 0.3, 0.15], 2), governed(233, 1.3, 0.002)), 0.0035, -0.5);
  s.round(744, 34, 0.7, 1.1, (t, d) => { const x = s.sig(1.1); rush(x, d, 0, 0.8, { a: 0.12, f: u => 4600 - 2300 * u, q: 0.6, level: u => smooth(u * 40) * Math.pow(1 - u, 2.6), grain: 0.3 }); s.put(x, t, 0.5, -0.7); });
}

// ---- freight -------------------------------------------------------------------

/** Sixty cars at walking pace and a half. Each has its own weight, its own flat wheel or none, and passes you once. */
export function train(s: Stretch): void {
  const V = 8.6, LONG = 16.4, RAIL = 11.9, C = 345, NEAR = 5.5, start = 5;   // metres and seconds: the engine is already by, and the first car reaches you in five
  const near = (x: number) => 1 / Math.sqrt(1 + (x / NEAR) * (x / NEAR)), side = (x: number) => clamp(x / (Math.abs(x) + 4.5), -1, 1), first = Math.floor(((s.t0 - 9 - start) * V) / LONG), last = Math.ceil(((s.t1 + 9 - start) * V) / LONG);
  const wide = (t: number) => 0.3 + 0.7 * smooth((t + 1) / (start + 1));
  for (let c = Math.max(0, first); c <= last; c++) {
    const r = (k: number) => odd(s, 760 + k, c), load = 0.45 + 0.55 * r(1), tone = 0.9 + 0.22 * r(2), when = start + c * LONG / V;     // when its middle is beside you
    // Wheels on joints: four axles, and the joints you can hear are not only the one in front of you.
    for (const ax of [-6.1, -4.35, 4.35, 6.1]) for (let j = -3; j <= 3; j++) {
      const place = j * RAIL + 2.2, t = when + (ax - place) / V * -1, d = Math.hypot(place, NEAR), heard = t + d / C; if (heard < s.t0 - 0.4 || heard > s.t1) continue; const far = Math.abs(j) > 1, e = new Dice(s.seed(780) ^ Math.imul(c * 64 + (j + 3) * 4 + Math.round(ax), 7919)), x = s.sig(0.4);
      ring(x, 0, few(e, [[64 * tone, 0.9, 0.12], [103 * tone, 1, 0.12], [167 * tone, 0.8, 0.1], [288, 0.6, 0.1], [470, 0.5, 0.09], [812, 0.4, 0.075], [1360, 0.4, 0.06], [2280, 0.24, 0.035], [3700, 0.14, 0.02]]).slice(0, far ? 6 : 9), contact(0.7 + 0.5 * e.get()), 0.36 * load * near(place) * e.range(0.75, 1.15));
      if (far) low(x, 1700); else ring(x, Math.round(e.range(0.004, 0.012) * s.rate), few(e, [[588, 0.4, 0.06], [1171, 0.4, 0.05], [1890, 0.3, 0.03]]), contact(0.4), 0.07 * near(place)); s.put(x, heard, 1, side(place));
    }
    // The car itself goes by: a flat on one wheel, and now and then a flange complaining at the curve.
    const a = when - 5, b = when + 5; if (b > s.t0 && a < s.t1 && (r(3) < 0.3 || r(4) < 0.4)) {
      const pos = (t: number) => (t - when) * V, e = new Dice(s.seed(781) ^ Math.imul(c, 104729));
      if (r(3) < 0.3) { const y = s.sig(10), f = V / 2.65; let t = 0.1; while (t < 9.9) { ring(y, Math.round(t * s.rate), few(e, [[118, 0.9, 0.05], [205, 0.7, 0.045], [390, 0.5, 0.03], [940, 0.3, 0.015]]), contact(1.4), 0.3 * Math.pow(near(pos(a + t) + 5), 2)); t += 1 / f; } lay(s, y, a, () => 1, t => side(pos(t) + 5)); }
      if (r(4) < 0.4) { const y = s.sig(10), f = lerp(1650, 2900, r(5)), w = turn([1, 0.22, 0.3, 0.08, 0.1], c + 2), on = e.range(3.4, 5.2), len = e.range(0.8, 2.3); spin(y, w, 0, 10, t => { const p = pos(a + t), v = V * p / Math.hypot(p, NEAR); return f / (1 + v / C) * (1 + 0.004 * Math.sin(t * 23)); }, t => 0.034 * hump((t - on) / len, 0.25) * near(pos(a + t)) * (0.7 + 0.5 * Math.sin(t * 61) * Math.sin(t * 17)), s.rate); rush(y, e, on, len, { a: 0.05, f: () => f, q: 9, level: u => hump(u, 0.25), grain: 0.5 }); lay(s, y, a, () => 1, t => side(pos(t) - 4)); }
    }
  }
  // Their weight, which is one long sound with cars in it.
  const crossing = (t: number, p: number): [number, number] => { let sum = 0, side_ = 0; const mid = Math.round((t - start) * V / LONG); for (let c = Math.max(0, mid - 2); c <= mid + 2; c++) { const x = (t - start) * V - c * LONG, k = Math.pow(near(x), p) * (0.45 + 0.55 * odd(s, 761, c)); sum += k; side_ += k * side(x); } return [sum, sum > 0 ? side_ / sum : 0]; };
  for (const [k, f, q, g, p, off] of [[782, 82, 0.8, 0.3, 2.2, -0.35], [783, 96, 0.8, 0.3, 2.2, 0.35], [784, 620, 0.6, 0.034, 3, -0.2], [785, 740, 0.6, 0.034, 3, 0.2]] as const) s.lay(s.air(k, [['band', f, q]]), t => g * crossing(t, p)[0] * (0.8 + 0.4 * s.slow(k + 5, t, 0.21)), t => clamp(crossing(t, p)[1] + off, -1, 1));
  s.wide(790, [['low', 74], ['high', 26], ['low', 120]], t => 0.6 * wide(t) * (0.7 + 0.5 * s.slow(791, t, 2.1)), 0.7); s.wide(792, [['band', 400, 0.4]], t => 0.02 * wide(t), 1);
}
/** Lay a long mono sound that started at `t` along a path. */
function lay(s: Stretch, x: Sig, t: number, level: (t: number) => number, pan: (t: number) => number): void {
  const i0 = Math.round(t * s.rate) - s.from, a = Math.max(0, i0), b = Math.min(s.n, i0 + x.length); let l = 0, r = 0;
  for (let i = a; i < b; i++) { if ((i - a) % 128 === 0) { const u = s.t0 + i / s.rate, q = (pan(u) + 1) * Math.PI / 4, k = level(u); l = Math.cos(q) * k; r = Math.sin(q) * k; } s.l[i] += x[i - i0] * l; s.r[i] += x[i - i0] * r; }
}

// ---- the works -------------------------------------------------------------------

const PLATE: readonly Row[] = [[299, 0.5, 0.16], [447, 0.5, 0.18], [587, 0.7, 0.22], [811, 0.5, 0.18], [1171, 0.6, 0.18], [1580, 0.5, 0.13], [2396, 0.5, 0.11], [3340, 0.35, 0.08], [4710, 0.25, 0.05]];
const FLOOR: readonly Row[] = [[74, 1, 0.1], [131, 0.8, 0.08], [218, 0.6, 0.06], [390, 0.4, 0.05]];
/** How the building breathes, whoever is in it. */
function building(s: Stretch, k: number): void {
  s.wide(800, [['band', 128, 0.5], ['low', 460]], t => k * 0.1 * (0.85 + 0.3 * s.slow(801, t, 9)), 0.9); s.wide(802, [['band', 680, 0.4], ['low', 2600]], t => k * 0.012 * (0.8 + 0.4 * s.slow(803, t, 13)), 1);
  s.lay(wheel(s, turn([0.2, 1, 0.12, 0.5, 0.1, 0.3, 0.05, 0.2, 0.03, 0.12], 6), governed(60, 0.7, 0.0003)), t => k * 0.0055 * (0.85 + 0.3 * s.slow(804, t, 5)), 0.45);
  // Iron, cooling or warming, one bolt at a time.
  s.round(805, 11, 0.9, 1.2, (t, d) => { const x = s.sig(1.1); ring(x, 0, few(d, [[231, 0.7, 0.4], [418, 0.7, 0.45], [742, 0.5, 0.35], [1310, 0.35, 0.2], [2700, 0.2, 0.08]], 0.05), contact(d.range(0.3, 1.2)), 0.05 * d.range(0.2, 1)); s.put(low(x, 2600), t, k, d.range(-1, 1)); });
}
/** A shop on a good day and the same shop when everyone is waiting for one thing. `busy` is the share of the hands that have work, and the ear can count it. */
export function worksBusy(s: Stretch): void {
  const busy = clamp(s.want.busy, 0, 1), on = (fuss: number, need = 0): boolean => fuss < clamp((busy - need) / (1 - need), 0, 1); building(s, 0.8 + 0.35 * busy);
  // Riveting: a gun, a bar behind it, and a pause to move along one. This is the sound of the place earning.
  s.now(810, 0.62, 1.5, (t, d, fuss) => { if (!on(fuss, 0.06)) return; const x = s.sig(1.4), n = 7 + d.int(12), pace = d.range(27, 34), skin = few(d, PLATE, 0.03), far = d.get(); let u = 0; for (let i = 0; i < n; i++) { ring(x, Math.round(u * s.rate), skin, contact(0.24), 0.14 * (1 - 0.3 * i / n) * d.range(0.8, 1.1)); u += (1 + 0.03 * d.bell()) / pace; } rush(x, d, 0, u + 0.06, { a: 0.04, f: () => 2900, q: 0.5, level: v => smooth(v * 12) * smooth((1 - v) * 9), grain: 0.4 }); low(x, lerp(6500, 1700, far)); s.put(x, t, lerp(0.62, 0.22, far), d.range(-0.95, 0.95)); });
  s.now(811, 0.34, 2.4, (t, d, fuss) => { if (!on(fuss, 0.12)) return; const x = s.sig(2.3), secs = d.range(0.7, 1.9), f = d.geo(330, 700), far = d.get(), rise = d.range(5, 11), bite = d.range(0.15, 0.5), work = d.range(0.2, 0.9); spin(x, turn([1, 0.5, 0.6, 0.3, 0.4, 0.2, 0.2, 0.1], 8), 0, secs, v => f * smooth(v * rise) * (1 - 0.2 * smooth((v - bite) * 14) + 0.24 * smooth((v - bite - work) * 12)) + 30, v => 0.05 * smooth(v * 12) * smooth((secs - v) * 8), s.rate); rush(x, d, 0, secs, { a: 0.1, f: () => 3300, q: 0.6, level: v => smooth(v * 14) * smooth((1 - v) * 10), grain: 0.4 }); low(x, lerp(6000, 1500, far)); s.put(x, t, lerp(0.5, 0.16, far), d.range(-0.95, 0.95)); });
  // Hammers. Two people, and they do not keep the same time.
  s.now(812, 0.4, 3, (t, d, fuss) => { if (!on(fuss)) return; const x = s.sig(2.9), n = 2 + d.int(5), gap = d.range(0.27, 0.42), skin = few(d, PLATE, 0.05), far = d.get(); for (let i = 0; i < n; i++) ring(x, Math.round((i * gap * (1 + 0.05 * d.bell()) + 0.001) * s.rate), skin, contact(d.range(0.2, 0.4)), 0.24 * d.range(0.6, 1.1)); low(x, lerp(5200, 1300, far)); s.put(x, t, lerp(0.6, 0.2, far), d.range(-0.95, 0.95)); });
  s.now(813, 0.3, 1.2, (t, d, fuss) => { if (!on(fuss)) return; const x = s.sig(1.1); rush(x, d, 0, d.range(0.15, 0.7), { a: 0.2, f: u => 4200 - 1400 * u, q: 0.6, level: u => smooth(u * 24) * Math.pow(1 - u, 1.5), grain: 0.35 }); s.put(low(x, 5200), t, d.range(0.1, 0.45), d.range(-1, 1)); });
  // Feet, trolleys, things put down.
  s.now(814, 0.85, 0.5, (t, d, fuss) => { if (!on(fuss)) return; const x = s.sig(0.45); ring(x, 0, few(d, FLOOR, 0.05), contact(d.range(1.5, 4)), 0.3); if (d.chance(0.5)) ring(x, Math.round(0.02 * s.rate), few(d, PLATE, 0.08), contact(0.3), 0.05); s.put(low(x, 3000), t, d.range(0.15, 0.6), d.range(-1, 1)); });
  s.now(815, 0.06, 5, (t, d, fuss) => { if (!on(fuss, 0.1)) return; const x = s.sig(4.8), secs = d.range(2, 4.2), pan = d.range(-0.8, 0.8); creak(x, d, 0, secs, () => 38, few(d, [[210, 0.8, 0.05], [390, 0.7, 0.045], [740, 0.4, 0.03], [1430, 0.2, 0.02]]), { a: 0.17, jitter: 0.35, swell: u => hump(u, 0.3) }); rush(x, d, 0, secs, { a: 0.05, f: () => 190, q: 0.7, level: u => hump(u, 0.3), grain: 0.5 }); s.put(x, t, 0.7, pan); });
  s.lay(s.air(816, [['band', 470, 0.6], ['low', 1500]]), t => 0.05 * busy * (0.7 + 0.6 * s.slow(817, t, 3.7)), 0.1);   // everything too far away to have a name
  // With nobody busy there is one person tidying a bench, slowly, so as to have something to do.
  s.round(818, 7.9, 0.8, 0.7, (t, d) => { if (busy > 0.5) return; const x = s.sig(0.6); for (const u of [0.001, d.range(0.07, 0.2)]) ring(x, Math.round(u * s.rate), few(d, [[905, 0.5, 0.06], [1750, 0.6, 0.05], [2900, 0.5, 0.04], [4700, 0.3, 0.02]], 0.06), contact(0.25), 0.05 * d.range(0.4, 1)); ring(x, 0, few(d, FLOOR), contact(2), 0.06); s.put(low(x, 3400), t, 0.5 * (1 - 2 * busy), 0.55 + 0.2 * d.bi()); });
}
/** After the shift. The compressor still has opinions, and there is a drip. */
export function worksQuiet(s: Stretch): void {
  building(s, 0.75); const P = 53, on = (t: number): number => { const u = ((t + 9) % P + P) % P; return smooth(u / 0.8) * smooth((17 - u) / 1.6); }; const pump = governed(23.7, 1.9, 0.002);
  s.lay(wheel(s, turn([1, 0.6, 0.45, 0.3, 0.25, 0.3, 0.16, 0.12, 0.1, 0.07], 13), t => pump(t) / 2), t => 0.02 * on(t), -0.72); beats(s, pump, 0.06, 23.7, (n, t) => { const k = on(t); if (k < 0.02) return; const x = s.sig(0.06); ring(x, 0, [{ f: 330, a: 0.7, d: 0.02 }, { f: 710, a: 0.6, d: 0.015 }, { f: 1290, a: 0.4, d: 0.01 }], contact(0.7), 0.04 * k * (0.5 + odd(s, 821, n))); s.put(x, t, 1, -0.7); });
  s.round(822, P, 0, 2, (t, d, n) => { const off = n * P + 17 - 9, x = s.sig(1.6); rush(x, d, 0, 1.4, { a: 0.1, f: u => 3000 - 1500 * u, q: 0.6, level: u => smooth(u * 40) * Math.pow(1 - u, 3), grain: 0.3 }); s.put(x, off, 0.35, -0.7); });
  s.round(823, 2.63, 0.05, 0.9, (t, d) => { if (s.slow(824, t, 27) < 0.38) return; const x = s.sig(0.8); ring(x, 0, few(d, [[1240, 0.6, 0.05], [2110, 0.4, 0.03]], 0.01), contact(0.5), 0.03); const u = Math.round(0.012 * s.rate); for (let i = 0, p = 0; i < 0.09 * s.rate; i++) { p += 980 * (1 + 0.25 * i / (0.09 * s.rate)) / s.rate; x[u + i] += 0.02 * Math.sin(6.283 * p) * Math.exp(-i / (0.018 * s.rate)); } s.put(x, t, 0.6, 0.62); });
}
/** The machine everyone shares. It fetches, it cuts, it lets go, it thinks. `busy` is how often anybody has given it something to do. */
export function machine(s: Stretch): void {
  const busy = clamp(s.want.busy, 0, 1), rev = governed(46.6, 0.9, 0.0016), P = 13.4; s.lay(wheel(s, turn([1, 0.7, 0.2, 0.34, 0.1, 0.16, 0.24, 0.05, 0.08], 17), rev), t => 0.03 * (0.9 + 0.2 * s.slow(831, t, 4)), 0.05); s.wide(832, [['band', 540, 0.5]], 0.011, 0.6);
  s.lay(wheel(s, turn([1, 0.2, 0.3], 3), t => rev(t) * 12.3), t => 0.0028 * (0.6 + 0.8 * s.slow(833, t, 3.1)), 0.3);
  const c0 = Math.floor((s.t0 - P) / P), c1 = Math.ceil(s.t1 / P); for (let c = c0; c <= c1; c++) { if (odd(s, 834, c) >= busy || (c + 1) * P + 0.5 < s.t0 || c * P > s.t1) continue; s.once(`834:${c}`, (c + 1) * P + 0.5, () => { const d = new Dice(s.seed(835) ^ Math.imul(c, 7919)), t = c * P + d.range(0, 0.5), x = s.sig(P), cut = d.range(6.2, 8.4), servo = turn([1, 0.4, 0.5, 0.2, 0.2], 5);
    spin(x, servo, 0.1, 0.7, u => 180 + 760 * hump(u / 0.7, 0.4), u => 0.03 * hump(u / 0.7, 0.2), s.rate); ring(x, Math.round(0.82 * s.rate), few(d, [[88, 0.9, 0.09], [157, 0.8, 0.08], [299, 0.5, 0.08], [587, 0.35, 0.07]]), contact(2.2), 0.22);
    rush(x, d, 0.95, cut, { a: 0.075, f: u => 1500 + 420 * Math.sin(u * 19) + 300 * u, q: 1.3, level: u => smooth(u * 18) * smooth((1 - u) * 22) * (0.75 + 0.25 * Math.sin(u * 7)), grain: 0.35 }); creak(x, d, 0.95, cut, () => 93.2, few(d, [[587, 0.6, 0.02], [1171, 0.8, 0.018], [2310, 0.5, 0.012], [3900, 0.25, 0.008]]), { a: 0.09, jitter: 0.04, swell: u => smooth(u * 18) * smooth((1 - u) * 22) }); rush(x, d, 0.9, cut + 0.4, { a: 0.02, f: () => 5200, q: 0.5, level: u => smooth(u * 9) * smooth((1 - u) * 9), grain: 0.7 });
    const end = 0.95 + cut; spin(x, servo, end + 0.15, 0.8, u => 200 + 640 * hump(u / 0.8, 0.5), u => 0.028 * hump(u / 0.8, 0.25), s.rate); ring(x, Math.round((end + 1.02) * s.rate), few(d, [[66, 1, 0.14], [112, 0.9, 0.12], [212, 0.7, 0.12], [418, 0.45, 0.1], [836, 0.3, 0.07]]), contact(2.6), 0.42); ring(x, Math.round((end + 1.16) * s.rate), few(d, PLATE, 0.03), contact(0.6), 0.06); s.put(x, t, 1, 0); }); }
}
