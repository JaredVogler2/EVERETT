// Water, weather and whatever lives in them.
import { clamp, contact, lerp, low, ring, smooth, TAU, type Dice, type Mode, type Sig } from '../dsp.ts';
import { KIN } from '../kin.ts';
import { bubble, creak, line, rush, spark, turn } from '../ways.ts';
import { kyow } from '../cues/bodies.ts';
import { governed, hump, wheel, type Stretch } from './stretch.ts';

const SINE = turn([1]);
const few = (d: Dice, list: readonly (readonly [number, number, number])[], loose = 0.03): Mode[] => list.map(([f, a, t]) => ({ f: f * (1 + loose * d.bi()), a: a * d.range(0.6, 1.3), d: t * d.range(0.8, 1.2) }));

// ---- river -------------------------------------------------------------------

/** One small wave finding a post: it climbs, it slaps, it talks to itself on the way down. */
function lap(s: Stretch, d: Dice): Sig {
  const x = s.sig(2.6), up = d.range(0.16, 0.4), big = d.range(0.45, 1), hollow = d.range(0.8, 1.3);
  rush(x, d, 0, up + 0.2, { a: 0.05 * big, f: u => 340 + 520 * u, q: 0.7, level: line([[0, 0], [0.7, 1], [1, 0]]), grain: 0.5 });
  if (d.chance(0.55)) ring(x, Math.round(up * s.rate), few(d, [[104, 0.7, 0.07], [171, 0.8, 0.06], [263, 0.5, 0.05], [420, 0.25, 0.035]]), contact(d.range(3, 6)), 0.12 * big * d.get());
  // The gap behind the post fills, and the air in it has to go somewhere.
  let t = up * 0.8; const end = up + d.range(0.5, 1.7); while (t < end) { const u = (t - up * 0.8) / (end - up * 0.8); bubble(x, Math.round(t * s.rate), d.geo(230, 920) * hollow * (1 + 0.5 * u), 0.085 * big * Math.pow(1 - u, 0.8) * Math.pow(d.get(), 1.5), d.range(0.025, 0.085), d.range(0.05, 0.4)); t += d.wait(9 + 15 * (1 - u)); }
  rush(x, d, up, 1.1, { a: 0.022 * big, f: u => 1500 - 800 * u, q: 0.6, level: u => smooth(u * 7) * Math.pow(1 - u, 2), grain: 0.8 }); return x;
}
export function river(s: Stretch, k = 1): void {
  s.wide(1, [['low', 300], ['high', 55], ['low', 520]], t => k * 0.026 * (0.4 + 1.1 * s.slow(2, t, 5.3)) * (0.7 + 0.6 * s.slow(3, t, 19)), 0.9);
  s.wide(4, [['band', 1500, 0.5]], t => k * 0.0016 * (0.4 + 1.2 * s.slow(5, t, 7.9)), 0.8);
  // A boat went by some time ago, or did not: the whole river breathes in and out over a minute.
  const stir = (t: number) => 0.55 + 0.9 * s.slow(6, t, 23);
  ([[2.3, -0.72, 1], [3.1, 0.24, 0.8], [4.3, 0.78, 0.9], [6.1, -0.25, 0.6], [9.7, 0.5, 1.2]] as const).forEach(([period, pan, a], i) => s.round(10 + i, period, 0.9, 2.7, (t, d) => s.put(lap(s, d), t, k * 1.5 * a * stir(t) * d.range(0.4, 1), pan + 0.12 * d.bi())));
}

// ---- wharf -------------------------------------------------------------------

const PING: readonly (readonly [number, number, number])[] = [[742, 0.4, 0.5], [1890, 0.7, 0.42], [3260, 0.5, 0.26], [4980, 0.3, 0.16], [7100, 0.15, 0.08]];
export function wharf(s: Stretch): void {
  river(s, 0.5); s.wide(30, [['band', 260, 0.4]], t => 0.011 * (0.5 + s.slow(31, t, 9)), 0.9);
  // Lines taking the weight of boats and giving it back.
  ([[6.7, -0.6, 1, 1], [9.1, 0.35, 0.8, 1.3], [13.9, 0.8, 0.9, 0.8]] as const).forEach(([period, pan, a, pitch], i) => s.round(40 + i, period, 0.7, 2.2, (t, d) => { const x = s.sig(2.2), secs = d.range(0.7, 1.7), top = d.range(26, 62) * pitch;
    creak(x, d, 0, secs, line([[0, top * 0.4], [0.5, top], [1, top * 0.5]]), few(d, [[286, 0.6, 0.045], [431, 0.7, 0.04], [720, 0.5, 0.03], [1180, 0.36, 0.02], [2050, 0.18, 0.012]].map(([f, g, q]) => [f * pitch, g, q] as const)), { a: 0.16, jitter: 0.16, swell: u => hump(u, 0.55) }); s.put(x, t, a * d.range(0.35, 1), pan + 0.1 * d.bi()); }));
  // Fenders.
  s.round(50, 8.3, 0.75, 1.4, (t, d) => { const x = s.sig(1.4); ring(x, 0, few(d, [[49, 1, 0.22], [73, 0.8, 0.18], [118, 0.5, 0.12], [186, 0.3, 0.08]]), contact(d.range(12, 22), s.rate, 1), 0.7); creak(x, d, 0.05, d.range(0.3, 0.7), u => 120 - 50 * u, few(d, [[340, 0.5, 0.03], [610, 0.5, 0.024], [980, 0.3, 0.016]]), { a: 0.05, jitter: 0.07 }); s.put(x, t, d.range(0.25, 1) * 0.55, d.range(-0.8, 0.8)); });
  // Halyards on masts, when the air moves.
  s.now(60, 0.22, 1.9, (t, d) => { const x = s.sig(1.9), mast = d.pick([1, 1.122, 0.84]), set = few(d, PING.map(([f, a, q]) => [f * mast, a, q] as const), 0.004), gust = s.slow(61, t, 7), n = 1 + d.int(1 + Math.round(5 * gust)); let u = 0.002; for (let i = 0; i < n && u < 1.2; i++) { ring(x, Math.round(u * s.rate), set, contact(d.range(0.16, 0.3)), 0.05 * d.range(0.3, 1)); u += d.range(0.13, 0.34); } low(x, 3600); s.put(x, t, (0.3 + 0.9 * gust) * 0.5, mast === 1 ? -0.35 : mast > 1 ? 0.55 : 0.9); }, 2);
  // Somebody else's work: a winch along the quay, a pallet set down.
  s.round(70, 41, 0.8, 9, (t, d) => { const secs = d.range(4, 8), x = s.sig(secs + 0.6), pace = d.range(6.2, 8.4), gear = few(d, [[430, 0.5, 0.05], [905, 0.6, 0.04], [1540, 0.4, 0.03]]); let u = 0; while (u < secs) { ring(x, Math.round(u * s.rate), gear, contact(0.5), 0.13 * hump(u / secs, 0.12) * d.range(0.6, 1)); u += (1 + 0.04 * d.bell()) / pace; } rush(x, d, 0, secs, { a: 0.04, f: () => 210, q: 3, level: u2 => hump(u2, 0.1), grain: 0.2 }); low(x, 1500); s.put(x, t, 0.5, 0.72); });
  s.round(71, 29, 0.9, 2, (t, d) => { const x = s.sig(1.6); for (const u of [0, d.range(0.05, 0.12), d.range(0.2, 0.32)]) ring(x, Math.round(u * s.rate), few(d, [[83, 1, 0.13], [142, 0.9, 0.11], [236, 0.6, 0.09], [410, 0.4, 0.06], [780, 0.2, 0.03]]), contact(3), 0.4 * (u ? 0.4 : 1)); low(x, 1100); s.put(x, t, 0.4 * d.range(0.4, 1), d.range(-0.9, 0.9)); });
}

// ---- wind --------------------------------------------------------------------

export function wind(s: Stretch): void {
  const gust = (t: number, lag = 0): number => { const a = s.slow(80, t - lag, 6.1), b = s.slow(81, t - lag, 2.3), c = s.slow(82, t - lag, 23); return Math.pow(0.16 + 0.84 * a, 1.5) * (0.68 + 0.42 * b) * (0.5 + 0.7 * c); };
  for (const [side, lag, k] of [[-1, 0, 0], [1, 0.45, 40]] as const) {
    s.lay(s.air(83 + k, [{ sweep: 'band', f: t => 150 + 260 * gust(t, lag), q: 0.8 }, ['low', 1400]]), t => 0.32 * gust(t, lag), side * 0.75);
    s.lay(s.air(84 + k, [{ sweep: 'band', f: t => 420 + 520 * gust(t, lag + 0.2), q: 1.9 }]), t => 0.14 * Math.pow(gust(t, lag + 0.2), 1.6), side * 0.55);
    // Grass on the bank and whatever is loose.
    s.lay(s.air(85 + k, [['high', 1900], ['low', 5600]]), t => 0.04 * Math.pow(gust(t, lag + 0.5), 2) * (0.75 + 0.5 * s.slow(86 + k, t, 0.23)), side * 0.95);
  }
  // Now and then the rigging finds a note and loses it.
  s.lay(s.air(90, [{ sweep: 'band', f: t => 520 + 330 * gust(t), q: 16 }, { sweep: 'band', f: t => 520 + 330 * gust(t), q: 9 }]), t => 0.16 * Math.pow(gust(t), 2.6) * smooth((s.slow(91, t, 13) - 0.42) * 4), t => -0.4 + 0.5 * s.slow(92, t, 11));
}

// ---- crickets ----------------------------------------------------------------

export function crickets(s: Stretch): void {
  const N = 9;
  for (let i = 0; i < N; i++) {
    // Each has a place in the grass, a pitch, and hours it keeps.
    const own = s.seed(200 + i) >>> 0, q = (k: number) => ((own >>> (k * 5)) & 31) / 31, f = 4150 + 800 * q(0), pulses = 3 + (own & 1), beat = 0.0295 + 0.005 * q(1), period = 0.4 + 0.26 * q(2), pan = -0.95 + 1.9 * (i + 0.5 * q(3)) / N, near = 0.16 + 0.84 * Math.pow(q(4), 2);
    s.round(210 + i, period, 0.1, 0.25, (t, d, n) => {
      const sings = smooth((s.slow(230 + i, t, 17 + 9 * q(1)) - 0.36) * 7); if (sings < 0.02 || (n * 7 + i) % 23 === 0) return; const x = s.sig(0.22), tone = f * (1 + 0.004 * s.slow(250 + i, t, 6));
      for (let p = 0; p < pulses; p++) { const at0 = Math.round((0.002 + p * beat) * s.rate), len = Math.round((0.017 + 0.004 * d.get()) * s.rate), a = (0.62 + 0.19 * p) * d.range(0.85, 1.1); let ph = d.get(); for (let j = 0; j < len; j++) { const u = j / len, e = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.4) * a * (1 - 0.22 * Math.sin(u * 40 + p)); ph += tone * (1.018 - 0.034 * u) / s.rate; x[at0 + j] += e * (Math.sin(TAU * ph) + 0.07 * Math.sin(2 * TAU * ph + 1) + 0.02 * Math.sin(3 * TAU * ph)); } }
      s.put(x, t, 0.05 * near * sings * d.range(0.85, 1.1), pan); });
  }
  // The ones in the trees do not stop for breath, but they do stop.
  for (const [k, f, am, pan] of [[0, 2790, 41.5, -0.55], [1, 3060, 47.3, 0.7], [2, 2935, 44.1, 0.1]] as const) {
    const x = wheel(s, SINE, governed(f, k * 2.1, 0.0009)), y = wheel(s, SINE, governed(am, k + 0.4, 0.008)); for (let i = 0; i < x.length; i++) { const e = 0.5 + 0.5 * y[i]; x[i] = (x[i] + 0.12 * (x[i] * x[i] - 0.5)) * e * e; }
    s.lay(x, t => 0.0062 * smooth((s.slow(270 + k, t, 21) - 0.5) * 6) * (0.8 + 0.4 * s.slow(275 + k, t, 1.7)), pan);
  }
  // All the others, a field away.
  s.wide(280, [['band', 4500, 9], ['band', 4350, 5]], t => 0.024 * (0.7 + 0.5 * s.slow(281, t, 3.1)), 1);
  s.round(290, 1.9, 0.5, 0.5, (t, d) => { const on = smooth((s.slow(291, t, 26) - 0.55) * 8); if (on < 0.05) return; const x = s.sig(0.45); for (let i = 0; i < 3; i++) rush(x, d, 0.002 + i * 0.105, 0.062, { a: 0.09, f: () => 7200, q: 1.2, level: u => Math.sin(Math.PI * u), grain: 0.9 }); s.put(x, t, 0.1 * on, 0.4); });
}

// ---- gulls -------------------------------------------------------------------

export function gulls(s: Stretch): void {
  const call = (t: number, d: Dice, far: number, pan: number): void => { const x = s.sig(0.62); kyow(x, d, 0.003, d.range(0.2, 0.46), d.range(840, 1180), 1); low(x, lerp(5200, 1500, far)); s.put(x, t, lerp(0.42, 0.07, Math.sqrt(far)), pan); s.put(low(x, 1500), t + 0.21 + 0.5 * far, lerp(0.05, 0.022, far), -pan * 0.6); };
  s.now(300, 0.11, 5, (t, d) => { const far = Math.pow(d.get(), 0.6), pan = d.range(-1, 1), n = 1 + d.int(4), move = d.bi() * 0.4; let u = 0; for (let i = 0; i < n; i++) { call(t + u, d, clamp(far + 0.05 * i, 0, 1), clamp(pan + move * u, -1, 1)); u += d.range(0.46, 1.1); } }, 4);
  // An argument, a long way off.
  s.round(310, 37, 0.8, 7, (t, d) => { const pan = d.range(-0.8, 0.8); let u = 0; const n = 9 + d.int(9); for (let i = 0; i < n && u < 6; i++) { call(t + u, d, d.range(0.7, 1), clamp(pan + 0.25 * d.bi(), -1, 1)); u += d.wait(3.4); } });
}

// ---- rain --------------------------------------------------------------------

/** What it lands on is the room you are in. */
export function rain(s: Stretch): void {
  const room = s.want.room, hard = (t: number): number => (0.5 + 0.5 * s.slow(400, t, 9.7)) * (0.62 + 0.5 * s.slow(401, t, 31)) * (0.9 + 0.2 * s.slow(402, t, 1.9));
  const drops = (k: number, rate: number, tail: number, make: (d: Dice, a: number) => Sig, gain: number): void => s.now(k, rate, tail, (t, d, fuss) => { if (fuss > hard(t)) return; const a = Math.pow(d.get(), 3.2); s.put(make(d, a), t, gain * (0.05 + a), d.range(-1, 1)); }, 0.25);
  if (room === 'iron') {
    const SHEET = [186, 254, 341, 467, 612, 803, 1090, 1420, 1880, 2460, 3150, 4100, 5300, 6700];
    drops(410, 210, 0.16, d => { const x = s.sig(0.14), i = 1 + d.int(SHEET.length - 4); ring(x, 0, [0, 1 + d.int(2), 3].map((j, q) => ({ f: SHEET[i + j] * (1 + 0.03 * d.bi()), a: [0.8, 0.6, 0.4][q], d: 0.1 * Math.pow(700 / SHEET[i + j], 0.4) * d.range(0.5, 1.2) })), contact(d.range(0.25, 0.6)), 1); return x; }, 0.17);
    s.wide(420, [['band', 1150, 0.5], ['high', 260]], t => 0.05 * hard(t), 0.95); s.wide(421, [['band', 3300, 0.7]], t => 0.022 * hard(t), 1); s.wide(422, [['band', 210, 0.9]], t => 0.035 * hard(t), 0.7);
  } else if (room === 'wood') {
    drops(411, 150, 0.09, d => { const x = s.sig(0.085), f = d.geo(330, 1500); ring(x, 0, [{ f, a: 0.8, d: 0.03 }, { f: f * 1.72, a: 0.6, d: 0.02 }, { f: f * 2.9, a: 0.4, d: 0.012 }], contact(d.range(0.4, 0.9)), 1); return x; }, 0.2);
    s.wide(420, [['band', 720, 0.5]], t => 0.03 * hard(t), 0.95); s.wide(421, [['band', 2700, 0.6]], t => 0.011 * hard(t), 1);
  } else if (room === 'cloth') {
    drops(412, 90, 0.08, d => { const x = s.sig(0.07), f = d.geo(150, 430); ring(x, 0, [{ f, a: 0.9, d: 0.032 }, { f: f * 1.9, a: 0.4, d: 0.016 }], contact(d.range(1.2, 2.6)), 1); return x; }, 0.3); s.wide(420, [['band', 420, 0.5], ['low', 1300]], t => 0.03 * hard(t), 0.9);
  } else if (room === 'water') {
    s.wide(420, [['low', 330], ['high', 50]], t => 0.07 * hard(t), 1); s.now(413, 26, 0.09, (t, d) => { const x = s.sig(0.08); bubble(x, 0, d.geo(500, 1900), 0.1 * Math.pow(d.get(), 2.4), d.range(0.02, 0.06), 0.2); s.put(x, t, 0.6, d.range(-1, 1)); }, 0.5);
  } else {
    drops(414, 95, 0.05, d => { const x = s.sig(0.05); if (d.chance(0.55)) bubble(x, 0, d.geo(1300, 5200), 0.6, d.range(0.008, 0.03), 0.1); else rush(x, d, 0, 0.012, { a: 1.6, f: () => d.geo(1800, 5000), q: 0.8, level: u => Math.pow(1 - u, 2) }); return x; }, 0.09);
    s.wide(420, [['high', 1100], ['low', 7200], ['band', 3000, 0.35]], t => 0.05 * hard(t), 1); s.wide(421, [['band', 520, 0.45]], t => 0.022 * hard(t), 0.9);
  }
  // An eave with something to say, for those who are standing under one.
  if (room !== 'water') ([[1.13, -0.62, 830], [1.71, 0.7, 610]] as const).forEach(([period, pan, f], i) => s.round(430 + i, period, 0.42, 0.24, (t, d) => { if (d.chance(0.16)) return; const x = s.sig(0.22); ring(x, 0, few(d, [[f * 0.42, 0.5, 0.03], [f * 2.2, 0.3, 0.008]]), contact(1), 0.16); bubble(x, Math.round(0.017 * s.rate), f * d.range(0.96, 1.05), 0.05 * d.range(0.4, 1), 0.07, 0.22); if (room === 'cloth') low(x, 900); s.put(x, t, 0.5 * hard(t), pan); }));
}

// ---- surf --------------------------------------------------------------------

export function surf(s: Stretch): void {
  s.wide(500, [['low', 210], ['high', 32]], t => 0.05 * (0.6 + 0.7 * s.slow(501, t, 11)), 0.9);
  s.round(510, 9.1, 0.55, 13.5, (t, d, n) => {
    const big = d.range(0.3, 1), way = d.chance(0.5) ? 1 : -1, brk = d.range(2.4, 3.6), roll = d.range(0.12, 0.42); let k = 52000 + n * 40;
    const lay = (from: number, secs: number, o: Parameters<Stretch['gust']>[3], gain: number, pan: number): void => { for (const side of [-0.45, 0.45]) s.gust(k += 2, t + from, secs, o, gain * big, clamp(pan + side, -1, 1)); };
    lay(0, brk + 1.4, { f: u => 60 + 90 * u, q: 0.7, level: u => Math.pow(smooth(u / 0.72), 2) * smooth((1 - u) * 4) }, 0.17, 0);
    // It goes over at one end first.
    for (let i = 0; i < 4; i++) lay(brk + i * roll, 3.1, { f: u => 1500 * Math.pow(1 - u, 1.7) + 260, q: 0.45, level: u => smooth(u * 15) * Math.pow(1 - u, 2.6), grain: 0.25 }, 0.084, way * (-0.75 + 0.5 * i));
    lay(brk + 0.3, 7.2, { f: u => 4600 - 2100 * u, q: 0.5, level: u => smooth(u * 5) * Math.pow(1 - u, 1.9), grain: 0.6 }, 0.05, 0);
    lay(brk + 4, 4.4, { f: u => 900 - 420 * u, q: 0.8, level: u => hump(u, 0.35), grain: 0.9 }, 0.018, way * 0.15);
  });
}

// ---- under -------------------------------------------------------------------

export function under(s: Stretch): void {
  s.wide(600, [['low', 95], ['low', 160], ['high', 24]], t => 0.62 * (0.35 + 0.9 * s.slow(601, t, 8.7)), 0.9); s.wide(602, [['band', 190, 0.7], ['low', 420]], t => 0.055 * Math.pow(s.slow(603, t, 6.1), 1.5), 1);
  // What water keeps of a bell: each note comes and goes by itself, and none of them is ever struck.
  [KIN[0] / 2, KIN[1] / 2, KIN[2] / 2, KIN[4] / 2].forEach((f, i) => { const a = wheel(s, SINE, governed(f, i, 0.0004)), b = wheel(s, SINE, governed(f + 0.23 + 0.11 * i, i + 3, 0.0009)); const swell = (t: number) => Math.pow(smooth((s.slow(610 + i, t, 3.4 + 0.9 * i) - 0.5) * 2.6), 1.6) * smooth((s.slow(615 + i, t, 13) - 0.3) * 3); s.lay(a, t => 0.0105 / (1 + 0.5 * i) * swell(t), -0.5 + 0.3 * i); s.lay(b, t => 0.0095 / (1 + 0.5 * i) * swell(t - 0.4), 0.5 - 0.3 * i); });
  // Shrimp. Nobody believes this until they have put their head in.
  s.now(620, 9, 0.02, (t, d, fuss) => { if (fuss > s.slow(621, t, 3.7)) return; const x = s.sig(0.016); spark(x, 0, d.geo(1900, 5600), 0.05 * Math.pow(d.get(), 4), 0.006, 1.2); spark(x, Math.round(0.0006 * s.rate), d.geo(900, 1900), 0.03 * Math.pow(d.get(), 4), 0.006, 1); s.put(x, t, 0.8, d.range(-1, 1)); });
  // Toadfish, courting. A boat whistle, if you are being kind.
  s.round(630, 15.7, 0.8, 1, (t, d) => { const x = s.sig(0.8), secs = d.range(0.32, 0.5), f = d.range(168, 204), w = [1, 0.62, 0.3, 0.13, 0.06]; let p = 0; for (let i = 0; i < secs * s.rate; i++) { const u = i / (secs * s.rate); p += f * (1 - 0.07 * u + 0.02 * Math.exp(-u * 14)) / s.rate; let v = 0; for (let h = 0; h < 5; h++) v += w[h] * Math.sin(TAU * p * (h + 1) + h); x[i] = v * hump(u, 0.16) * 0.05 * (1 + 0.2 * Math.sin(u * 95)); } s.put(low(x, 900), t, d.range(0.25, 0.8), d.range(-0.9, 0.9)); });
  s.round(640, 9.4, 0.85, 2.4, (t, d) => { const x = s.sig(2.3), n = 4 + d.int(9), f = d.geo(170, 380); let u = 0; for (let i = 0; i < n && u < 2; i++) { bubble(x, Math.round(u * s.rate), f * d.range(0.8, 1.35) * (1 + 0.06 * i), 0.07 * d.range(0.3, 1), d.range(0.05, 0.12), 0.35); u += d.range(0.07, 0.24); } s.put(x, t, 0.5, d.range(-0.7, 0.7)); });
  // A boat, up where boats are.
  const blades = wheel(s, turn([1, 0.4, 0.2], 3), governed(7.3, 1.1, 0.02)), body = s.air(650, [['band', 105, 1.1], ['low', 260]]); for (let i = 0; i < body.length; i++) body[i] *= 0.6 + 0.4 * blades[i]; s.lay(body, t => 0.32 * Math.pow(smooth((s.slow(651, t, 34) - 0.45) * 2.6), 2), t => 1.6 * s.slow(652, t, 41) - 0.8);
}
