// The family resemblance.
//
// The ferry bell came first. It was cast to sound D, and it does, except that
// its hum note, the one that is left when everything else has gone, sits a
// third of a semitone above where the founder wanted it.
//
// The yard bends its handrails from one size of pipe and sets the posts at two
// distances. Struck with a wrench, the long span rings on the bell's hum and
// the bell's own note. The short span rings on its third, its octave and its
// twelfth. The hall piano's D has the rest. Nobody planned any of it.
import { TAU, twin, type Dice, type Mode } from './dsp.ts';

/** Cents to a frequency ratio. */
export const bent = (c: number): number => Math.pow(2, c / 1200);
export const semis = (s: number): number => Math.pow(2, s / 12);
/** MIDI number to Hz, A = 440. */
export const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
/** The town's note: D above the middle of the piano. */
export const TOWN = hz(74);

// ---- pipe ------------------------------------------------------------------

const STEEL = 5100, FIXED = [4.7300, 7.8532, 10.9956, 14.1372, 17.2788, 20.4204, 23.5619];
/** Bending notes of a round pipe held at both ends. Metres; Hz. */
export function pipe(span: number, outside = 0.0424, wall = 0.0032): number[] {
  const inside = outside - 2 * wall, stiff = Math.sqrt(outside * outside + inside * inside) / 4;
  return FIXED.map(b => b * b / (TAU * span * span) * STEEL * stiff);
}
/** Post to post on the handrails of Bellwether. */
export const SPANS = [1.5243, 1.3898] as const;

// ---- bell ------------------------------------------------------------------

/** [ratio to the strike note, loudness, seconds to fall 60 dB, how far the two halves of the casting disagree in Hz] */
export const BRONZE: readonly (readonly [number, number, number, number])[] = [
  [0.5098, 0.46, 8.6, 0.31],   // hum. An honest one would be 0.5
  [1.0000, 0.58, 5.4, 0.46],   // prime
  [1.2026, 0.62, 4.3, 0.74],   // tierce, the minor third every bell carries
  [1.5030, 0.17, 2.7, 1.10],   // quint
  [1.9940, 0.80, 2.6, 1.45],   // nominal
  [2.5030, 0.22, 1.7, 0.90],
  [2.6600, 0.17, 1.45, 1.90],
  [2.9850, 0.44, 1.35, 2.20],  // twelfth
  [4.0800, 0.33, 0.82, 2.90],
  [5.3000, 0.23, 0.52, 3.40],
  [6.6100, 0.17, 0.36, 4.10],
  [7.9800, 0.12, 0.27, 5.00],
  [9.4100, 0.08, 0.20, 6.00],
  [10.930, 0.055, 0.155, 7.00],
];
/** Frequencies the family has in common, low to high. */
export const KIN: readonly number[] = [0.5098, 1, 1.2026, 1.503, 1.994, 2.985, 4.08].map(r => r * TOWN);

/** A bell of the ferry's pattern. `where` 0..1 moves the blow round the rim, which changes who speaks and not what they say. */
export function bronze(note: number, d: Dice, o: { size?: number; bright?: number } = {}): Mode[] {
  const out: Mode[] = [], size = o.size ?? 1, bright = o.bright ?? 1;
  for (const [r, a, t, split] of BRONZE) {
    const lean = 0.5 + 0.3 * d.bi(), loud = a * (1 + 0.16 * d.bi()) * Math.pow(bright, Math.log2(Math.max(1, r)));
    out.push(...twin({ f: r * note, a: loud, d: t * size }, split * (0.9 + 0.2 * d.get()), lean));
  }
  // The clapper's own complaint: many small high notes, gone at once.
  for (let i = 0; i < 16; i++) { const f = d.geo(3300, 11500); out.push({ f, a: 0.05 * d.range(0.3, 1) * bright, d: 0.02 + 90 / f * d.range(0.6, 1.4) }); }
  return out;
}

// ---- rail ------------------------------------------------------------------

/** A handrail and whatever hit it. `reach` is how far along the span, 0..0.5. */
export function rail(d: Dice, o: { bright?: number } = {}): Mode[] {
  const out: Mode[] = [], where = d.range(0.13, 0.21), bright = o.bright ?? 1;
  SPANS.forEach((span, s) => pipe(span).forEach((f, n) => {
    const grip = Math.abs(Math.sin((n + 1.5) * Math.PI * (where + 0.02 * s) - 0.35)), breadth = Math.min(1, Math.pow(f / 560, 1.15));   // thin pipe cannot move much air slowly
    out.push(...twin({ f, a: (s ? 0.62 : 0.7) * (0.35 + 0.65 * grip) * breadth, d: 1.55 * Math.pow(587 / f, 0.62) * d.range(0.92, 1.08) }, 0.5 + f / 900, 0.4));
  }));
  // The pipe going oval, and the wrench itself, nineteen centimetres of it, held in a fist.
  for (const f of [5240, 5460, 6120, 7350, 9020]) out.push({ f: f * (1 + 0.004 * d.bi()), a: 0.13 * bright * d.range(0.5, 1), d: d.range(0.1, 0.24) });
  for (const [f, a, t] of [[882, 0.24, 0.2], [2428, 0.34, 0.13], [4761, 0.22, 0.07]] as const) out.push({ f, a: a * bright, d: t });
  return out;
}

// ---- piano -----------------------------------------------------------------

/** How much a string refuses to be ideal. Upright, small, and older than anyone here. */
export const stiffness = (midi: number): number => Math.exp(0.0926 * midi - 13.64) + Math.exp(-0.0847 * midi - 5.82);
/** The nth partial of a real string. */
export const overtone = (f0: number, n: number, B: number): number => n * f0 * Math.sqrt(1 + B * n * n);
/** Every key of the hall piano has its own idea of how flat it is. -1..1, the same idea every time. */
export function whim(midi: number): number { let s = Math.imul(midi + 231, 0x9e3779b1); s ^= s >>> 15; s = Math.imul(s, 0x85ebca6b); s ^= s >>> 13; s = Math.imul(s, 0xc2b2ae35); s ^= s >>> 16; const u = (s >>> 0) / 2147483648 - 1; return Math.sign(u) * (0.35 + 0.65 * Math.abs(u)); }
/** Cents by which a key's whole unison has slipped, and by which its second string has slipped further, when the piano is `detune` cents out. Strings let go; they never tighten by themselves. */
export const slipped = (midi: number, detune: number): { key: number; apart: number } => ({ key: whim(midi) * detune * 0.55, apart: -detune * (0.72 + 0.28 * Math.abs(whim(midi + 40))) });
/** Beats a second you would count on the nth partial. */
export const beating = (midi: number, detune: number, n = 1): number => hz(midi) * n * (1 - bent(slipped(midi, detune).apart));

// ---- the drum --------------------------------------------------------------

/** A propeller spinner with a goatskin over its open end. Air inside pulls the skin's notes towards 2 : 3 : 4, and the shell joins in with the family. */
export function spinner(d: Dice, o: { edge?: number; tone?: number } = {}): Mode[] {
  const f = TOWN / 4 * (o.tone ?? 1), edge = o.edge ?? 0.45, out: Mode[] = [];
  const skin: readonly (readonly [number, number, number, number])[] = [[0.735, 0.85, 0.12, -1], [1, 1, 0.62, 0], [1.5, 0.62, 0.5, 0.35], [1.985, 0.5, 0.42, 0.6], [2.405, 0.34, 0.33, 0.8], [2.89, 0.24, 0.26, 1], [3.42, 0.17, 0.2, 1], [4.12, 0.12, 0.15, 1], [5.05, 0.08, 0.11, 1]];
  for (const [r, a, t, e] of skin) out.push({ f: f * r * (1 + 0.003 * d.bi()), a: a * (1 + e * (edge - 0.45)) * d.range(0.88, 1.12), d: t * d.range(0.94, 1.06) });
  for (const [r, a, t] of [[1, 0.15, 1.05], [1.503, 0.1, 0.9], [1.994, 0.17, 0.8], [2.985, 0.13, 0.55], [4.08, 0.09, 0.36], [5.3, 0.06, 0.24], [6.61, 0.04, 0.17]] as const) out.push(...twin({ f: r * TOWN, a: a * (0.5 + edge) * d.range(0.8, 1.2), d: t }, 1.2 + r * 0.8));
  return out;
}

// ---- wood ------------------------------------------------------------------

/** A plank wall or a door. Short, but the short notes are chosen. */
export function panel(d: Dice, o: { size?: number; hard?: number } = {}): Mode[] {
  const s = o.size ?? 1, h = o.hard ?? 1, out: Mode[] = [];
  for (const [f, a, t] of [[92, 0.5, 0.11], [149, 0.95, 0.135], [218, 0.7, 0.115], [299, 0.85, 0.115], [408, 0.6, 0.09], [587, 0.82, 0.088], [742, 0.46, 0.068], [1012, 0.36, 0.054], [1171, 0.42, 0.05], [1750, 0.3 * h, 0.034], [2396, 0.21 * h, 0.024], [3350, 0.14 * h, 0.017]] as const)
    out.push({ f: f / s * (1 + 0.012 * d.bi()), a: a * d.range(0.72, 1.28), d: t * d.range(0.88, 1.12) });
  return out;
}
/** The table under a paper bird: small, dry and quick to answer. */
export function tabletop(d: Dice): Mode[] {
  const out: Mode[] = [];
  for (const [f, a, t] of [[212, 0.34, 0.09], [299, 0.5, 0.085], [587, 0.72, 0.075], [883, 0.34, 0.055], [1171, 0.82, 0.05], [1750, 0.62, 0.034], [2396, 0.46, 0.025], [3120, 0.28, 0.018], [4480, 0.2, 0.012], [6100, 0.12, 0.008]] as const)
    out.push({ f: f * (1 + 0.01 * d.bi()), a: a * d.range(0.75, 1.25), d: t * d.range(0.9, 1.1) });
  return out;
}

/** Two prongs and a stem. A for the tuner, with the second harmonic that a hard knock gives it, which is the bell's fifth. */
export const FORK = hz(69);
export function fork(d: Dice): Mode[] {
  return [...twin({ f: FORK, a: 1, d: 16 }, 0.12, 0.2), { f: FORK * 2, a: 0.055, d: 3.4 }, { f: FORK * 3, a: 0.012, d: 1.6 }, { f: FORK * 6.267, a: 0.2 * d.range(0.8, 1.2), d: 0.62 }, { f: FORK * 6.267 * 1.0013, a: 0.09, d: 0.5 }, { f: FORK * 17.55, a: 0.05, d: 0.12 }];
}
