// The written music. Seven short pieces for a small band, and every one of them
// has the same thing in it: two quick notes, a long wait, and one more a third
// lower, which is what the ferry bell does with its own second and third notes
// if you stand close enough.
//
// Nothing here makes a sound. A phrase is worked out from the piece, a seed and
// its number, so the band can play all evening without repeating itself and
// still play the same evening twice.
import { word } from '../core/dice.ts';
import { clamp, Dice, lerp } from './dsp.ts';
import type { Theme } from './types.ts';

export type Part = 'piano' | 'reed' | 'bass' | 'drum' | 'brushes' | 'glass';
export interface Note {
  part: Part;
  /** Seconds from the start of the phrase, and how long it is held. */
  t: number; secs: number;
  midi: number; hit: number;
  /** Joined to the note before. */
  slur?: boolean;
  /** drum: 0 middle .. 1 edge, 2 the bare rim. brushes: 0 a tap, 1 a slow circle. */
  how?: number;
  /** A key whose string has gone. */
  dead?: boolean;
}
export interface Phrase {
  theme: Theme; n: number;
  /** Until the next phrase begins, seconds, silence included. */
  secs: number;
  /** The last note has stopped by here. */
  ends: number;
  /** Moments at which it is polite to come in or go. */
  bars: number[];
  notes: Note[];
  parts: Part[];
}
/** Who stays when there are fewer of them. */
export const ORDER: Record<Theme, readonly Part[]> = {
  cut: ['piano', 'reed', 'bass'], keeper: ['piano', 'bass', 'reed'], hand: ['drum', 'bass', 'reed', 'piano', 'brushes'], builder: ['piano', 'bass', 'reed', 'brushes', 'drum'],
  under: ['glass', 'reed', 'piano'], home: ['piano', 'reed', 'bass', 'drum'], band: ['piano', 'bass', 'reed', 'brushes', 'drum'],
};
/** Two quick, a long wait, one more. Seconds, as the bell has it, and beats, as a band has to have it. */
export const KNOCK = [0, 0.34, 1.76] as const, IN_TIME = [0, 0.5, 2.5] as const;

// ---- names of notes ------------------------------------------------------------

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const m = (name: string): number => { const r = /^([A-G])([b#]?)(-?\d)$/.exec(name); if (!r) throw new Error(`no such note: ${name}`); return PC[r[1]] + (r[2] === 'b' ? -1 : r[2] === '#' ? 1 : 0) + 12 * (Number(r[3]) + 1); };
/** root for the bass, its fifth, what the right hand holds, and what a passing note may be. */
interface Chord { root: number; fifth: number; hold: readonly number[]; scale: readonly number[] }
const ch = (root: string, fifth: string, hold: string, scale: string): Chord => ({ root: m(root), fifth: m(fifth), hold: hold.split(' ').map(m), scale: scale.split(' ').map(x => m(x + '4') % 12) });
export const CHORDS: Record<string, Chord> = {
  Bb: ch('Bb1', 'F2', 'F3 Bb3 D4 G4', 'Bb C D F G'), 'Bb/D': ch('D2', 'Bb1', 'F3 Bb3 D4', 'Bb C D F G'), 'Bb/F': ch('F2', 'D2', 'F3 Bb3 D4', 'Bb C D F G'),
  Gm: ch('G2', 'D2', 'F3 Bb3 D4', 'G Bb C D F'), Eb: ch('Eb2', 'Bb1', 'G3 Bb3 C4 Eb4', 'Eb F G Bb C'), Ebm: ch('Eb2', 'Bb1', 'Gb3 Bb3 C4 Eb4', 'Eb F Gb Bb C'),
  Cm: ch('C2', 'G2', 'Eb3 G3 Bb3 D4', 'C D Eb G Bb'), F7: ch('F2', 'C2', 'Eb3 A3 C4 D4', 'F G A C D Eb'), G7: ch('G2', 'D2', 'F3 B3 D4', 'G A B D F'), C7: ch('C2', 'G2', 'E3 Bb3 D4', 'C D E G A Bb'),
  Dm: ch('D2', 'A1', 'F3 A3 C4 E4', 'D E F G A C'), G9: ch('G2', 'D2', 'F3 A3 B3 E4', 'G A B D E F'), Bbm7: ch('Bb1', 'F2', 'F3 A3 D4', 'Bb C D F A'), A7: ch('A1', 'E2', 'G3 C#4 E4', 'A C# E G'),
  F: ch('F2', 'C2', 'G3 A3 C4', 'F G A C D'), 'G/F': ch('F2', 'D2', 'G3 B3 D4', 'G A B D F'), Bbl: ch('Bb1', 'F2', 'F3 A3 C4', 'Bb C D F A'),
};
/** The nearest note of a scale to `near`, looking first one way. */
export function fit(scale: readonly number[], near: number, way = -1): number { for (let i = 0; i < 12; i++) for (const s of [way, -way]) { const p = near + s * i; if (scale.includes(((p % 12) + 12) % 12)) return p; } return near; }

/** A third or a sixth under the tune, if the chord has one to lend. */
export function below(c: Chord, p: number): number { for (const x of [3, 4, 8, 9, 5, 7, 6]) if (c.hold.some(h => (h - p + x) % 12 === 0)) return p - x; return p - 12; }

// ---- the tune --------------------------------------------------------------------

type Line = readonly (readonly [beat: number, name: string, beats: number])[];
interface Bars { chords: readonly (readonly [bar: number, chord: string])[]; line: Line }
/** Bars of four, beats from the first bar line. The knock is in every other bar. */
export const TUNE: Record<'a' | 'b' | 'c' | 'd' | 'e', Bars> = {
  a: { chords: [[0, 'Bb'], [1, 'Gm'], [2, 'Eb'], [3, 'Bb/D']], line: [[0, 'F5', 0.5], [0.5, 'F5', 1.8], [2.5, 'D5', 1.4], [4, 'C5', 1.5], [5.5, 'D5', 0.5], [6, 'Bb4', 1.9], [8, 'G5', 0.5], [8.5, 'G5', 1.8], [10.5, 'Eb5', 1.4], [12, 'D5', 3]] },
  b: { chords: [[0, 'Gm'], [1, 'Cm'], [2, 'F7'], [3, 'Bb']], line: [[0, 'F5', 0.5], [0.5, 'F5', 1.8], [2.5, 'D5', 1.4], [4, 'Eb5', 1], [5, 'D5', 1], [6, 'C5', 1.8], [8, 'C5', 0.5], [8.5, 'C5', 1.8], [10.5, 'A4', 1.4], [12, 'Bb4', 3]] },
  c: { chords: [[0, 'Eb'], [1, 'Ebm'], [2, 'Bb/F'], [3, 'G7']], line: [[0, 'G5', 1], [1, 'Bb5', 2], [3, 'G5', 0.9], [4, 'Gb5', 3], [7, 'F5', 0.9], [8, 'F5', 1], [9, 'D5', 2], [11, 'F5', 0.9], [12, 'F5', 1], [13, 'D5', 1], [14, 'B4', 1.8]] },
  d: { chords: [[0, 'C7'], [1, 'C7'], [2, 'F7'], [3, 'F7']], line: [[0, 'C5', 1], [1, 'E5', 1], [2, 'G5', 1], [3, 'E5', 0.9], [4, 'D5', 2], [6, 'C5', 1.8], [8, 'F5', 0.5], [8.5, 'F5', 1.8], [10.5, 'D5', 1.4], [12, 'C5', 2], [14, 'A4', 1.4]] },
  /** The last time, when it knows where it is going. */
  e: { chords: [[0, 'Gm'], [1, 'Cm'], [2, 'F7'], [3, 'Bb']], line: [[0, 'F5', 0.5], [0.5, 'F5', 1.8], [2.5, 'D5', 1.4], [4, 'Eb5', 1], [5, 'D5', 1], [6, 'C5', 1.8], [8, 'F5', 0.5], [8.5, 'F5', 1.8], [10.5, 'D5', 1.4], [12, 'Bb4', 3.6]] },
};

// ---- a desk to write at -------------------------------------------------------------

class Desk {
  readonly notes: Note[] = []; readonly bars: number[] = []; readonly d: Dice; readonly parts: Set<Part>;
  private readonly theme: Theme; private readonly n: number; private readonly spb: number; private readonly swing: number; private readonly linger: number; private readonly span: number;
  /** The knock in beats, whoever's knock it is. */
  readonly k: readonly number[];
  constructor(seed: number, theme: Theme, n: number, voices: number, tempo: number, o: { swing?: number; linger?: number; span?: number; knock: readonly number[] }) {
    this.theme = theme; this.n = n; this.d = new Dice(word(`${theme}/${seed}/${n}`)); this.parts = new Set(ORDER[theme].slice(0, clamp(Math.round(voices), 1, 9))); this.spb = 60 / tempo; this.swing = o.swing ?? 0.5; this.linger = o.linger ?? 0; this.span = o.span ?? 16; this.k = inTime(o.knock, this.spb);
  }
  has(p: Part): boolean { return this.parts.has(p); }
  /** Where a beat falls. The off-beat leans back a little and the end of a phrase takes its time. */
  at(beat: number): number { const i = Math.floor(beat), f = beat - i, s = f <= 0.5 ? f * 2 * this.swing : this.swing + (f - 0.5) * 2 * (1 - this.swing), b = i + s; return this.spb * (b + this.linger * this.span * Math.pow(clamp(b / this.span, 0, 1.5), 4)); }
  /** People, rather than a grid. */
  private human(p: Part): number { const [late, by] = ({ piano: [0, 0.005], bass: [-0.003, 0.004], reed: [0.014, 0.007], drum: [0.001, 0.0035], brushes: [0.004, 0.005], glass: [0, 0] } as const)[p]; return late + by * this.d.bell(); }
  put(part: Part, beat: number, midi: number, beats: number, hit: number, more: Partial<Note> = {}): void { if (!this.has(part)) return; const t = Math.max(0, this.at(beat) + this.human(part)); this.notes.push({ part, t, midi, secs: Math.max(0.05, this.at(beat + beats) - this.at(beat)), hit: clamp(hit * (1 + 0.07 * this.d.bell()), 0.08, 1), ...more }); }
  /** Seconds instead of beats, for the pieces that do not count. */
  free(part: Part, t: number, midi: number, secs: number, hit: number, more: Partial<Note> = {}): void { if (this.has(part)) this.notes.push({ part, t: Math.max(0, t + 0.006 * this.d.bell()), midi, secs, hit: clamp(hit * (1 + 0.06 * this.d.bell()), 0.05, 1), ...more }); }
  chord(part: Part, beat: number, notes: readonly number[], beats: number, hit: number, roll = 0.008): void { const lean = roll * this.d.range(0.6, 1.4); notes.forEach((p, i) => { if (!this.has(part)) return; const t = Math.max(0, this.at(beat) + i * lean + 0.003 * this.d.bell()); this.notes.push({ part, t, midi: p, secs: Math.max(0.05, this.at(beat + beats) - this.at(beat)), hit: clamp(hit * (0.86 + 0.14 * (i === notes.length - 1 ? 1 : 0.4)) * (1 + 0.05 * this.d.bell()), 0.06, 1) }); }); }
  bar(...beats: number[]): void { for (const b of beats) this.bars.push(this.at(b)); }
  done(beats: number, rest = 0): Phrase { return this.over(this.at(beats), rest); }
  over(ends: number, rest = 0): Phrase { this.notes.sort((a, b) => a.t - b.t); return { theme: this.theme, n: this.n, ends, secs: ends + rest, bars: [...new Set(this.bars.map(b => Math.round(b * 1e6) / 1e6))].sort((a, b) => a - b).filter(b => b < ends + rest), notes: this.notes, parts: ORDER[this.theme].filter(p => this.parts.has(p)) }; }
}
/** Anybody's knock, put where a dancer could use it: eighths, inside a bar. The bell's own is already nearly there. */
export function inTime(knock: readonly number[], spb: number): number[] {
  const same = knock.length === KNOCK.length && knock.every((b, i) => Math.abs(b - KNOCK[i]) < 0.02); if (same || knock.length < 2) return [...IN_TIME];
  const last = knock[knock.length - 1], scale = Math.min(1 / spb, 3.5 / last), out: number[] = []; for (const b of knock) { const q = Math.round(b * scale * 2) / 2, t = out.length ? Math.max(q, out[out.length - 1] + 0.5) : 0; if (t <= 3.5) out.push(t); } return out;
}
/** What the knock sounds like as notes: everything on the upper one and the last on the lower. */
const knockOn = (k: readonly number[], hi: number, lo: number): [number, number, number][] => k.map((b, i) => [b, i === k.length - 1 ? lo : hi, (i === k.length - 1 ? 1.5 : k[i + 1] - b)]);
/** From one note to another by way of the chord, never the same way twice. */
export function wander(d: Dice, scale: readonly number[], from: number, to: number, steps: number): number[] {
  const all: number[] = []; for (let p = Math.min(from, to) - 9; p <= Math.max(from, to) + 9; p++) if (scale.includes(((p % 12) + 12) % 12)) all.push(p); const near = (v: number) => all.reduce((b, p, i) => Math.abs(p - v) < Math.abs(all[b] - v) ? i : b, 0);
  const a = near(from), b = near(to), way = d.pick(['run', 'dip', 'over', 'turn'] as const), out: number[] = []; let last = from;
  for (let i = 1; i <= steps; i++) { const u = i / (steps + 1), bend = way === 'dip' ? -2.1 * Math.sin(Math.PI * u) : way === 'over' ? 2.1 * Math.sin(Math.PI * u) : way === 'turn' ? (i % 2 ? 1 : -0.6) : 0; let j = clamp(Math.round(lerp(a, b, u) + bend), 0, all.length - 1); if (all[j] === last) j = clamp(j + (b >= a ? 1 : -1), 0, all.length - 1); last = all[j]; out.push(last); }
  return out;
}

// ---- pieces -------------------------------------------------------------------------

interface Ask { seed: number; n: number; voices: number; knock: readonly number[] }
const TAKES_TURNS = ['a', 'b', 'a', 'e', 'c', 'd', 'a', 'e'] as const;

/** The Low Water Band. Two hundred people, one hall, a floor that gives. */
function band(q: Ask): Phrase {
  const w = new Desk(q.seed, 'band', q.n, q.voices, 88, { swing: 0.605, knock: q.knock }), d = w.d, which = TAKES_TURNS[q.n % 8], part = TUNE[which], chorus = Math.floor(q.n / 8), late = q.n % 8 === 7, turn = q.n % 2 === 1, bridge = which === 'c' || which === 'd';
  // Who has the tune: piano first, then the reed takes it from him, then they throw it about.
  const reedLeads = w.has('reed') && (chorus % 3 === 1 || (chorus % 3 === 2 && !bridge) || (chorus % 3 === 0 && bridge)), low = chorus % 3 === 1 && !bridge ? -12 : 0, lead: Part = reedLeads ? 'reed' : 'piano';
  const chordAt = (beat: number): Chord => { let c = part.chords[0][1]; for (const [b, name] of part.chords) if (b * 4 <= beat + 1e-6) c = name; return CHORDS[c]; };
  // The tune, with whatever the player has done to the knock put into its odd bars.
  const line: [number, number, number][] = []; const knocks = part.line.filter(([b], i) => part.line[i + 1] && part.line[i + 2] && b % 4 === 0 && part.line[i + 1][0] === b + 0.5 && part.line[i + 2][0] === b + 2.5).map(([b]) => b);
  for (const [b, name, len] of part.line) { const k = knocks.find(x => b >= x && b < x + 4); if (k === undefined) line.push([b, m(name), len]); else if (b === k) { const hi = m(name), lo = m(part.line.find(([x]) => x === k + 2.5)![1]); for (const [t, p, l] of knockOn(w.k, hi, lo)) line.push([k + t, p, Math.min(l, 4 - t) * 0.95]); } }
  const free = chorus > 0 && d.chance(0.4 + 0.2 * (chorus % 3));
  line.forEach(([b, p, len], i) => {
    const next = line[i + 1], hold = lead === 'reed' && len < 0.8 ? len * 0.72 : len; w.put(lead, b, p + low, hold, (lead === 'reed' ? 0.66 : 0.6) + (b % 4 === 0 ? 0.05 : 0) + (b % 4 === 2.5 ? 0.04 : 0), { slur: lead === 'reed' && i > 0 && line[i - 1][1] !== p && b % 1 !== 0.5 });
    if (lead === 'piano') { if (len >= 1 && d.chance(0.62)) w.put('piano', b, below(chordAt(b), p), len, 0.42); }
    // A long note is an invitation, unless it is the knock waiting.
    if (free && next && len >= 1.5 && next[0] - b >= 2 && !knocks.some(k => b >= k && b < k + 2.5)) { const s = d.pick([1, 1.5]), from = b + (next[0] - b) - s; wander(d, chordAt(from).scale, p + low, next[1] + low, s * 2).forEach((x, j) => w.put(lead, from + j * 0.5, x, 0.48, 0.48, { slur: lead === 'reed' && j > 0 })); }
  });
  // The other one listens, and says something in the gaps.
  if (lead === 'reed') { if (turn && d.chance(0.7)) wander(d, chordAt(13).scale, m('F4'), m('Bb4'), 4).forEach((p, j) => w.put('piano', 13 + j * 0.5, p + 12, 0.45, 0.45)); }
  else if (w.has('reed') && chorus > 0) for (const b of [3, 11]) if (d.chance(0.55)) { const c = chordAt(b), p = fit(c.scale, m('D4') + d.int(5)); w.put('reed', b, p, 0.9, 0.36); w.put('reed', b + 1, fit(chordAt(b + 1).scale, p - 1), 2.2, 0.4, { slur: true }); }
  for (let bar = 0; bar < 4; bar++) {
    const c = chordAt(bar * 4), b = bar * 4, next = CHORDS[bar < 3 ? (part.chords.find(([x]) => x === bar + 1)?.[1] ?? 'F7') : bridge && which === 'c' ? 'C7' : 'Bb'];
    // Left hand. With no bass player he is his own bass player.
    if (!w.has('bass')) { w.put('piano', b, c.root + (c.root < 36 ? 12 : 0), 0.7, 0.56); w.put('piano', b + 2, c.fifth + (c.fifth < 36 ? 12 : 0), 0.7, 0.5); }
    for (const x of [1, 3]) w.chord('piano', b + x, c.hold.slice(0, reedLeads && !low ? 4 : 3), 0.42, 0.36 + 0.04 * (x === 3 ? 1 : 0)); if (d.chance(0.22)) w.chord('piano', b + 3.5, next.hold.slice(1), 0.34, 0.34);
    w.put('bass', b, c.root + (c.root < 34 ? 12 : 0), 1.7, 0.72); if (bar === 3 && d.chance(0.75)) { const to = next.root + (next.root < 34 ? 12 : 0), from = c.fifth, step = to > from ? 1 : -1; w.put('bass', b + 2, from, 0.95, 0.62); w.put('bass', b + 3, to - step * (d.chance(0.5) ? 1 : 2), 0.9, 0.6); } else { w.put('bass', b + 2, c.fifth, 1.6, 0.62); if (d.chance(0.18)) w.put('bass', b + 3.5, c.root + (c.root < 34 ? 12 : 0), 0.4, 0.42); }
    for (const x of [0, 2]) w.put('brushes', b + x, 0, 2.05, 0.42, { how: 1 }); for (const x of [1, 3]) w.put('brushes', b + x, 0, 0.3, 0.56, { how: 0 }); for (const x of [1.5, 3.5]) if (d.chance(0.8)) w.put('brushes', b + x, 0, 0.3, 0.24, { how: 0 });
    if (bar < 3 || !turn) { w.put('drum', b, 0, 1, 0.34, { how: 0.15 }); if (bar % 2 === 0) w.k.slice(1).forEach(x => { if (x < 3.6) w.put('drum', b + x, 0, 0.5, 0.26, { how: 0.5 }); }); }
  }
  // Every eighth bar the nose of an aeroplane says it, and the last word of it is the next bar's first.
  if (turn) { const roll = d.pick([[1, 1.5, 2, 3, 3.5], [0, 0.5, 2, 2.5, 3.5], [1, 1.5, 3, 3.5], [0, 0.5, 2.5, 3, 3.5]]); roll.forEach((x, i) => w.put('drum', 12 + x, 0, 0.5, 0.42 + 0.07 * i, { how: [0.3, 0.75, 0.45, 0.2, 0.9][i] })); if (late) w.put('drum', 15.75, 0, 0.3, 0.5, { how: 2 }); }
  if (q.n > 0 && !turn) w.put('drum', 0, 0, 1, 0.66, { how: 0.2 }); w.bar(0, 4, 8, 12); return w.done(16);
}

/** The same tune with its coat off. */
function home(q: Ask): Phrase {
  const form = ['a', 'e', 'c', 'd', 'a', 'e'] as const, i = q.n % 6, which = form[i], ending = i === 1 || i === 5, w = new Desk(q.seed, 'home', q.n, q.voices, 63, { swing: 0.54, linger: ending ? 0.028 : i % 2 ? 0.012 : 0.004, knock: q.knock }), d = w.d, part = TUNE[which], reed = w.has('reed') && (i < 2 || i > 3), lead: Part = reed ? 'reed' : 'piano', oct = reed ? -12 : 0;
  for (const [j, [b, name, len]] of part.line.entries()) { w.put(lead, b, m(name) + oct, len * (reed ? 1.02 : 1.1), (reed ? 0.5 : 0.5) + (b % 4 === 0 ? 0.05 : 0), { slur: reed && b % 1 !== 0.5 && j > 0 }); }
  for (let bar = 0; bar < 4; bar++) { const c = CHORDS[part.chords.reduce((s, [x, n]) => x <= bar ? n : s, part.chords[0][1])], b = bar * 4, h = c.hold, last = bar === 3 && ending; w.put('piano', b, c.root + (c.root < 34 && w.has('bass') ? 12 : 0), 3.6, 0.42); const up = d.pick([[h[0], h[1], h[2]], [h[0], h[2], h[1]], [h[1], h[2], h[0] + 12]]);
    if (last) w.chord('piano', b + 1, h, 3, 0.34, 0.06); else up.forEach((p, j) => w.put('piano', b + 1 + j, p, 2.4 - j * 0.6, 0.3 + 0.03 * j)); if (reed && !last && d.chance(0.3)) w.put('piano', b + 2.5, h[h.length - 1] + 12, 1.4, 0.26);
    w.put('bass', b, c.root + (c.root < 34 ? 12 : 0), last ? 3.6 : 2.6, 0.5); if (!last && d.chance(0.55)) w.put('bass', b + 3, c.fifth, 0.95, 0.38); }
  // Somebody at the back knocks it back.
  if (i % 2 === 0) for (const b of i === 2 ? [] : [4, 12]) w.k.forEach((x, j) => w.put('drum', b + x, 0, 0.6, 0.27 - 0.03 * j, { how: 0.25 })); w.bar(0, 4, 8, 12); return w.done(16, i === 1 ? d.range(2.2, 3.4) : i === 5 ? d.range(7, 12) : 0);
}

/** Work, when it is going well: everything on the front foot and nobody hurrying. */
function hand(q: Ask): Phrase {
  const w = new Desk(q.seed, 'hand', q.n, q.voices, 92, { swing: 0.525, knock: q.knock }), d = w.d, half = q.n % 2, round = Math.floor(q.n / 2), names = half ? (['Bbm7', 'A7', 'Dm', 'Dm'] as const) : (['Dm', 'Dm', 'G9', 'G9'] as const), full = round % 4, stop = half === 1 && full === 3;
  for (let bar = 0; bar < 4; bar++) {
    const c = CHORDS[names[bar]], b = bar * 4, brk = stop && bar === 3; w.k.forEach((x, i) => w.put('drum', b + x, 0, 0.5, [0.62, 0.42, 0.56][Math.min(i, 2)], { how: i === w.k.length - 1 ? 0.5 : 0.18 })); if (brk) continue;
    for (const x of [1.5, 3.5]) w.put('drum', b + x, 0, 0.3, 0.26, { how: 2 }); if (d.chance(0.5)) w.put('drum', b + 3.75, 0, 0.2, 0.2, { how: 0.9 }); if (d.chance(0.25)) w.put('drum', b + 1.75, 0, 0.2, 0.16, { how: 0.8 });
    const r = c.root + (c.root < 34 ? 12 : 0); w.put('bass', b, r, 0.44, 0.7); w.put('bass', b + 0.5, r, 1.4, 0.56); w.put('bass', b + 2.5, c.fifth, 0.5, 0.58); w.put('bass', b + 3, r - (names[bar] === 'A7' ? 0 : 2), 0.45, 0.5); w.put('bass', b + 3.5, r, 0.42, 0.46);
    if (full > 0 || half) { w.chord('piano', b + 1.5, c.hold.slice(1), 0.32, 0.4); if (d.chance(0.7)) w.chord('piano', b + 3, c.hold.slice(1), 0.5, 0.34); }
    w.put('brushes', b + 1, 0, 0.3, 0.42, { how: 0 }); w.put('brushes', b + 3, 0, 0.3, 0.46, { how: 0 }); for (const x of [0.5, 2, 2.5]) if (d.chance(0.5)) w.put('brushes', b + x, 0, 0.2, 0.2, { how: 0 });
  }
  // The reed says it once in the first four bars, thinks, and answers in the second.
  if (round % 4 !== 0 || half === 1 || q.voices < 3) { const say: [number, string, number, boolean?][] = half ? [[0, 'D4', 1.4], [1.5, 'F4', 1, true], [2.5, 'A4', 3], [6, 'G4', 0.9, true], [7, 'E4', 0.9, true], [8, 'D4', 3.4]] : [];
    if (!half) { for (const [t, p, l] of knockOn(w.k, m('F4'), m('D4'))) w.put('reed', t, p, l * 0.86, 0.6); if (full >= 1) { w.put('reed', 6, m('C4'), 0.9, 0.44); w.put('reed', 7, m('D4'), 0.9, 0.48, { slur: true }); } for (const [t, p, l] of knockOn(w.k, m('E4'), full === 2 ? m('B3') : m('D4'))) w.put('reed', 8 + t, p, l * 0.86, 0.58); }
    for (const [b, n, l, s] of say) w.put('reed', b, m(n) + (full === 3 && b < 8 ? 12 : 0), l, 0.55, { slur: s }); }
  w.bar(0, 4, 8, 12); return w.done(16, stop ? 60 / 92 * 4 : 0);
}

/** One person starts, and the others find that they were already in it. */
function builder(q: Ask): Phrase {
  const w0 = q.n % 7, joined = w0 === 6 ? 1 : Math.min(q.voices, w0 + 1), w = new Desk(q.seed, 'builder', q.n, joined, 78, { linger: w0 === 6 ? 0.03 : 0, knock: q.knock }), d = w.d, round = Math.floor(q.n / 7), names = (round + (w0 >> 1)) % 2 ? (['Dm', 'G/F', 'Bbl', 'F'] as const) : (['F', 'G/F', 'Dm', 'Bbl'] as const), k = w.k.map(x => x / 2);
  const top: Record<string, [number, number]> = { F: [m('C5'), m('A4')], 'G/F': [m('B4'), m('G4')], Dm: [m('C5'), m('A4')], Bbl: [m('D5'), m('Bb4')] };
  for (let bar = 0; bar < 4; bar++) {
    const c = CHORDS[names[bar]], b = bar * 4, [hi, lo] = top[names[bar]], last = w0 === 6 && bar === 3;
    // The knock at double speed is a pattern your hands can do while you think.
    for (const h of last ? [0] : [0, 2]) { knockOn(k, hi, lo).forEach(([t, p], i) => w.put('piano', b + h + t, p, i === k.length - 1 ? 0.7 : 0.5, 0.4 + (i === 0 && !h ? 0.07 : 0))); if (!last && d.chance(0.6)) w.put('piano', b + h + 1.75, fit(c.scale, lo - 3), 0.4, 0.27); }
    w.put('piano', b, c.root + 12, 3.8, 0.4); w.put('piano', b + (d.chance(0.3) ? 1 : 2), c.hold[0], 1.9, 0.3); w.put('bass', b, c.root + (c.root < 34 ? 12 : 0), w0 > 3 ? 1.4 : 3.4, 0.56); if (w0 > 3) { w.put('bass', b + 1.5, c.fifth, 0.9, 0.42); w.put('bass', b + 2.5, c.root + 12, 1.2, 0.5); }
    for (const x of [0, 2]) w.put('brushes', b + x, 0, 2.02, 0.32, { how: 1 }); w.put('brushes', b + 3, 0, 0.3, 0.3, { how: 0 }); w.k.forEach((x, i) => w.put('drum', b + x, 0, 0.5, 0.34 - 0.04 * i, { how: 0.3 }));
  }
  const song: Record<string, string> = { F: 'A4', 'G/F': 'B4', Dm: 'D5', Bbl: 'C5' }; names.forEach((n, bar) => { const p = m(song[n]) - (round % 2 ? 0 : 12); w.put('reed', bar * 4 + (bar ? 0 : 0.5), p, bar === 3 ? 2.8 : 3.4, 0.46 + 0.03 * bar, { slur: bar > 0 }); if (bar < 3 && d.chance(0.6)) w.put('reed', bar * 4 + 3.4, fit(CHORDS[n].scale, p + 2, 1), 0.55, 0.42, { slur: true }); });
  w.bar(0, 4, 8, 12); return w.done(16, w0 === 6 ? d.range(4, 7) : 0);
}

/** Water, seen from the middle of it. Mostly the gaps. */
function cut(q: Ask): Phrase {
  const i = q.n % 4, w = new Desk(q.seed, 'cut', q.n, q.voices, 60, { knock: q.knock }), d = w.d, K = q.knock, end = K[K.length - 1], f = (t: number) => t * d.range(0.96, 1.06);
  const open = (t: number, a: string, b: string, c?: string) => { w.free('piano', t, m(a), 7, 0.4); w.free('piano', t + 0.09, m(b), 6.4, 0.34); if (c) w.free('piano', t + f(1.3), m(c), 5.4, 0.26); };
  const say = (part: Part, t: number, hi: string, lo: string, hit: number, hold = 4.5) => K.forEach((b, j) => w.free(part, t + b, m(j === K.length - 1 ? lo : hi), j === K.length - 1 ? hold : Math.min(hold, 2.4), hit * (j === 1 ? 0.86 : 1))); let ends = 0;
  if (i === 0) { open(0, 'D2', 'A2', 'D3'); say('piano', 2.4, 'F5', 'D5', 0.4); w.free('piano', 2.4 + end + 0.02, m('A4'), 4, 0.2); const t = 2.4 + end + f(2.2); w.free('reed', t, m('A4'), 2.9, 0.4); w.free('reed', t + 2.95, m('G4'), 1.3, 0.36, { slur: true }); w.free('reed', t + 4.3, m('E4'), 2.7, 0.33, { slur: true }); ends = w.has('reed') ? t + 7.4 : t + 2; }
  else if (i === 1) { open(0, 'G2', 'D3', 'B3'); say('bass', 1.6, 'D2', 'B1', 0.5, 2.6); if (!w.has('bass')) say('piano', 1.6, 'D3', 'B2', 0.34, 3.4); w.free('piano', 3.9 + end * 0.4, m('E5'), 4, 0.3); const t = 6.4; w.free('reed', t, m('B4'), 1.9, 0.38); w.free('reed', t + 1.95, m('A4'), 3.4, 0.35, { slur: true }); ends = w.has('reed') ? t + 5.8 : t + 1; }
  else if (i === 2) { open(0, 'D2', 'A2'); w.free('piano', f(1.2), m('F3'), 5, 0.27); w.free('piano', f(1.9), m('E4'), 5, 0.25); say('piano', 3.6, 'F5', 'D5', 0.36); say('bass', 3.6 + end + 1.7, 'F2', 'D2', 0.46, 2.4); ends = 3.6 + end + 1.7 + end + 2.6; }
  else { open(0, 'Bb1', 'F2', 'D3'); w.free('piano', f(2.1), m('A3'), 5, 0.26); say('piano', 3.2, 'F5', 'D5', 0.42, 5.4); const t = 3.2 + end + f(1.6); w.free('reed', t, m('D4'), 1.5, 0.36); w.free('reed', t + 1.55, m('E4'), 1.3, 0.38, { slur: true }); w.free('reed', t + 2.9, m('F4'), 1.9, 0.42, { slur: true }); w.free('reed', t + 4.85, m('E4'), 3.4, 0.36, { slur: true }); w.free('piano', t + 4.9, m('A1'), 6, 0.34); w.free('piano', t + 4.99, m('E3'), 5, 0.26); w.free('piano', t + 5.08, m('B3'), 5, 0.2); w.free('bass', t + 4.9, m('A1'), 2.8, 0.44); ends = t + 9; }
  w.bars.push(0); return w.over(ends, [d.range(3, 6), d.range(4, 8), d.range(3, 5), d.range(8, 14)][i]);
}

/** Somebody alone with a piano that has one key gone. It is always the key he needs. */
function keeper(q: Ask): Phrase {
  const i = q.n % 4, w = new Desk(q.seed, 'keeper', q.n, q.voices, 52, { knock: q.knock }), d = w.d, K = q.knock, end = K[K.length - 1]; let ends = 0;
  const left = (t: number, ...p: string[]) => p.forEach((x, j) => w.free('piano', t + j * d.range(0.52, 0.6), m(x), 6.5 - j * 0.7, 0.36 - 0.03 * j)), say = (t: number, hi: string, lo: string, hit: number) => K.forEach((b, j) => { const last = j === K.length - 1, name = last ? lo : hi; w.free('piano', t + b, m(name), last ? 4.6 : 2.2, hit * (j === 1 ? 0.85 : last ? 1.05 : 1), { dead: name === 'D5' }); });
  if (i === 0) { left(0, 'Bb2', 'F3', 'Bb3'); say(2.5, 'F5', 'D5', 0.46); const t = 2.5 + end + d.range(1.5, 2.1); w.free('piano', t, m('D4'), 3, 0.3); w.free('piano', t + 0.62, m('C4'), 3, 0.27); w.free('piano', t + 1.3, m('Bb3'), 4.5, 0.29); w.free('reed', t + 1.3, m('F4'), 3.4, 0.3); ends = t + 5; }
  else if (i === 1) { left(0, 'Eb2', 'Bb2', 'G3'); say(2.4, 'G5', 'Eb5', 0.48); const t = 2.4 + end + d.range(1.1, 1.6); w.free('piano', t, m('F5'), 2.4, 0.36); w.free('piano', t + 0.7, m('C5'), 4.4, 0.34); w.free('piano', t + 0.72, m('A3'), 4, 0.27); w.free('reed', t + 1, m('Eb4'), 2.8, 0.28); ends = t + 4.6; }
  else if (i === 2) { left(0, 'G2', 'D3', 'Bb3'); say(2.6, 'F5', 'D5', 0.42); const t = 2.6 + end + d.range(1.2, 1.7); w.free('piano', t, m('Eb2'), 6, 0.33); w.free('piano', t + 0.1, m('Bb2'), 6, 0.27); w.free('piano', t + 0.62, m('Gb3'), 5.6, 0.3); w.free('piano', t + 1.4, m('C5'), 3.6, 0.32); w.free('piano', t + 2.1, m('Bb4'), 4.4, 0.33); w.free('reed', t + 2.1, m('Gb4'), 3.2, 0.29); ends = t + 6; }
  else { left(0, 'F2', 'C3', 'Eb3'); say(2.3, 'C5', 'A4', 0.44); const t = 2.3 + end + d.range(1.3, 1.9); w.free('piano', t, m('Bb1'), 7, 0.36); w.free('piano', t + 0.12, m('F2'), 6.6, 0.3); w.free('piano', t + 1.5, m('F5'), 3.4, 0.36); w.free('piano', t + 2.5, m('D5'), 1, 0.42, { dead: true }); w.free('piano', t + 4.1, m('D3'), 6, 0.31); w.free('reed', t + 4.1, m('D4'), 3, 0.28); ends = t + 8.4; }
  w.notes.filter(x => x.part === 'piano' && x.midi < 50 && x.t < 0.3).slice(0, 1).forEach(x => w.free('bass', x.t, x.midi < 34 ? x.midi + 12 : x.midi, 3, 0.4)); w.bars.push(0); return w.over(ends, [d.range(2.4, 4), d.range(3, 6), d.range(2.6, 4.4), d.range(7, 12)][i]);
}

/** Slower than breathing. The knock is still in it, if you had an hour. */
function under(q: Ask): Phrase {
  const i = q.n % 3, w = new Desk(q.seed, 'under', q.n, q.voices, 40, { knock: q.knock }), d = w.d, slow = q.knock.map(b => b * 4.2), end = slow[slow.length - 1];
  const D = m('D3') + 0.33, F = m('F4') + 0.2, A = m('A4') + 0.06; const [hi, lo] = [[F, m('D4')], [A, F], [m('D5'), D]][i];
  slow.forEach((b, j) => { const last = j === slow.length - 1; w.free('glass', b, last ? lo : hi, last ? 9.5 : 5.5, last ? 0.5 : 0.36); }); w.free('glass', end * 0.45, m('D2') + 0.33, 11, 0.42); if (d.chance(0.6)) w.free('glass', end + 3.4, m('D5') + d.pick([0, 0.06]), 6, 0.16);
  w.free('reed', end * 0.62, m('D3'), 4.2, 0.2); w.free('reed', end + 3.8, m(i === 1 ? 'C3' : 'F3'), 3.6, 0.18); w.free('piano', end + 0.04, m('D2'), 7, 0.2); w.free('piano', end + 1.46, m('A2'), 7, 0.14); w.bars.push(0, end); return w.over(end + 10.5, [d.range(2, 5), d.range(3, 6), d.range(6, 11)][i]);
}

const PIECES: Record<Theme, (q: Ask) => Phrase> = { band, home, hand, builder, cut, keeper, under };
/** The nth phrase of a piece on a given evening. */
export const compose = (theme: Theme, seed: number, n: number, voices = 9, knock: readonly number[] = KNOCK): Phrase => PIECES[theme]({ seed, n: Math.max(0, Math.floor(n)), voices: clamp(Math.round(voices), 1, ORDER[theme].length), knock: knock.length > 1 ? knock : KNOCK });
/** Pieces nobody counts. They stop by not playing the next thing. */
export const uncounted = (t: Theme): boolean => t === 'cut' || t === 'keeper' || t === 'under';
/** The same phrase, except that everybody stops at `stop`. Where there is a beat they stop together on it, and let it ring. */
export function finish(p: Phrase, stop: number): Phrase {
  const loose = uncounted(p.theme), notes: Note[] = [], ring: Record<Part, number> = loose ? { piano: 2.8, reed: 0.7, bass: 1.6, drum: 0.3, brushes: 0.2, glass: 9 } : { piano: 0.06, reed: 0.03, bass: 0.05, drum: 0.3, brushes: 0.05, glass: 9 };
  for (const n of p.notes) {
    const on = n.t - stop; if (on > 0.07) continue;
    if (!loose && on > -0.07) { if (n.part !== 'brushes') notes.push({ ...n, secs: n.part === 'reed' ? 1.5 : 2.3, hit: n.hit * 0.94 }); }
    else notes.push(n.secs > ring[n.part] - on ? { ...n, secs: ring[n.part] - on } : n);
  }
  const ends = stop + (loose ? 3 : 2.5); return { ...p, notes, ends, secs: ends, bars: p.bars.filter(b => b < stop - 0.01) };
}
