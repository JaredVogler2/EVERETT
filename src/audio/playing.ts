// The band sits down with a phrase and plays it, into one stereo clip with the
// room already in it. Slow work, done a note at a time so that whoever is
// waiting for a doorbell does not have to wait for a waltz.
import { word } from '../core/dice.ts';
import { at, clamp, db, Dice, hall, RATE, sig, smooth, type Clip, type Sig } from './dsp.ts';
import { bent, hz } from './kin.ts';
import { deadKey, drum, key, pluck, reed, rim, stir, tap, type Breath } from './players.ts';
import type { Note, Part, Phrase } from './score.ts';
import type { Theme } from './types.ts';
import { spin, turn } from './ways.ts';

interface Hall { seconds: number; dull: number; wet: number; size: number; pre: number }
/** Where each piece is being played, how loud, and how hard it leans on the tape. */
export const STAGE: Record<Theme, { room: Hall; trim: number; loud: number; warm: number }> = {
  cut: { room: { seconds: 3.4, dull: 2600, wet: 0.34, size: 1.35, pre: 0.03 }, trim: -0.2, loud: -29, warm: 0.6 },
  keeper: { room: { seconds: 1.5, dull: 2500, wet: 0.2, size: 0.8, pre: 0.012 }, trim: 3.8, loud: -29, warm: 0.6 },
  hand: { room: { seconds: 1.2, dull: 3400, wet: 0.13, size: 0.75, pre: 0.012 }, trim: -1.1, loud: -25, warm: 1.6 },
  builder: { room: { seconds: 1.5, dull: 3600, wet: 0.16, size: 0.85, pre: 0.012 }, trim: -0.4, loud: -27, warm: 1.2 },
  under: { room: { seconds: 6.5, dull: 900, wet: 0.7, size: 1.7, pre: 0.05 }, trim: -3.5, loud: -31, warm: 0 },
  home: { room: { seconds: 1.6, dull: 3100, wet: 0.17, size: 0.9, pre: 0.014 }, trim: -1.4, loud: -27, warm: 1.2 },
  band: { room: { seconds: 1.15, dull: 3200, wet: 0.13, size: 0.8, pre: 0.016 }, trim: 2.6, loud: -21, warm: 1.8 },
};
const LEVEL: Record<Part, number> = { piano: 0.27, reed: 0.2, bass: 0.135, drum: 0.21, brushes: 0.6, glass: 0.62 };
const SEAT: Record<Part, number> = { piano: -0.3, reed: 0.34, bass: 0.04, drum: 0.16, brushes: -0.14, glass: 0 };

// The same key struck the same way is the same sound, and a stride pianist strikes a great many of them.
const shelf = new Map<string, Sig>(); let stored = 0; const MOST = 5e6;
function kept(name: string, make: () => Sig): Sig { let x = shelf.get(name); if (x) { shelf.delete(name); shelf.set(name, x); return x; } x = make(); shelf.set(name, x); stored += x.length; for (const [k, v] of shelf) { if (stored < MOST || k === name) break; shelf.delete(k); stored -= v.length; } return x; }

/** Put one mono sound on the stage, letting go of it at `off` seconds after it starts. */
function seat(l: Sig, r: Sig, x: Sig, t: number, gain: number, pan: number, off = Infinity, felt = 0.07): void {
  const i0 = at(t), q = (clamp(pan, -1, 1) + 1) * Math.PI / 4, a = Math.cos(q) * gain * 1.2, b = Math.sin(q) * gain * 1.2, cutAt = off === Infinity ? x.length : Math.min(x.length, at(off)), k = Math.pow(10, -3 / (felt * 4 * RATE)), end = Math.min(x.length, cutAt + (off === Infinity ? 0 : at(felt * 5)), l.length - i0); let g = 1;
  for (let i = Math.max(0, -i0); i < end; i++) { if (i > cutAt) g *= k; const v = x[i] * g; l[i0 + i] += v * a; r[i0 + i] += v * b; }
}
/** A note without a beginning. Two of everything, a little apart, and the pair of them breathing. */
function swell(midi: number, secs: number, hit: number, d: Dice): Sig {
  const x = sig(secs), f = hz(midi), w = turn([1, 0.05, 0.12, 0.02, 0.03], d.int(1000)); for (const [r, a, up] of [[1, 1, 0.34], [2.0, 0.26, 0.46], [2.4052, 0.13, 0.5], [2.985, 0.12, 0.4]] as const) for (const s of [-1, 1]) spin(x, w, 0, secs, u => f * r * bent(s * 2.1) + s * (0.09 + 0.05 * r), u => { const v = u / secs; return 0.22 * a * hit * smooth(v / up) * Math.pow(Math.max(0, 1 - v), 1.5) * (0.82 + 0.18 * Math.sin(u * (1.3 + 0.4 * r) + s)); }, RATE, d.get()); return x;
}

/** How long the clip runs on after the phrase has been handed over. */
const TAIL: Record<Theme, number> = { cut: 3.5, keeper: 2.4, hand: 1.3, builder: 2, under: 5, home: 2, band: 1.3 };
export interface Played extends Clip { r: Sig; /** seconds the next phrase starts after this one */ secs: number; ends: number; bars: number[] }
/** `detune`: cents the hall piano is out. Yields between notes. */
export function* play(p: Phrase, o: { detune?: number } = {}): Generator<void, Played> {
  const set = STAGE[p.theme], secs = p.ends + TAIL[p.theme], l = sig(secs), r = sig(secs), own = (part: Part) => new Dice(word(`${p.theme}/${p.n}/${part}`)), detune = Math.round((o.detune ?? 0) * 2) / 2, of = (x: Part): Note[] => p.notes.filter(n => n.part === x), slow = p.theme === 'cut' || p.theme === 'keeper' || p.theme === 'under';
  for (const n of of('piano')) {
    const hit = Math.round(n.hit * 12) / 12, want = slow ? n.secs + 1.2 : n.secs + 0.35, len = [0.7, 1.2, 2, 3.4, 5, 7.5].find(v => v >= want) ?? 7.5, x = n.dead ? kept(`dead/${n.midi}/${hit}`, () => deadKey(n.midi, hit)) : kept(`${n.midi}/${hit}/${detune}/${len}`, () => key(n.midi, hit, { seconds: len, detune, seed: 3 }));
    // From the bench, low notes are on the left. From a chair in the hall they are a little to one side of each other and no more.
    seat(l, r, x, n.t, LEVEL.piano * (n.dead ? 1.5 : 1), SEAT.piano + (n.midi - 58) * 0.007, n.dead ? Infinity : n.secs, n.midi < 48 ? 0.12 : 0.075); yield;
  }
  // Everybody has their own dice, so that a phrase cut short is the same phrase up to where it was cut.
  let d = own('reed'); const wind = d.int(1e9), breath: Breath[] = of('reed').map(n => ({ t: n.t + 0.05, midi: n.midi, secs: n.secs, level: 0.2 + 0.75 * n.hit, slur: n.slur, scoop: n.slur ? 0 : 10 + 14 * d.get() }));
  if (breath.length) { const from = Math.max(0, breath[0].t - 0.1), to = Math.max(...breath.map(b => b.t + b.secs)) + 0.4; seat(l, r, reed(breath.map(b => ({ ...b, t: b.t - from })), to - from, wind, { vibrato: p.theme === 'band' ? 1 : 0.7, air: slow ? 1.5 : 1 }), from - 0.05, LEVEL.reed * (slow ? 0.62 : 1), SEAT.reed); yield; }
  const low = of('bass'); for (const [i, n] of low.entries()) { const next = low[i + 1]?.t ?? Infinity; seat(l, r, kept(`bass/${n.midi}/${Math.round(n.hit * 10)}/${i % 3}`, () => pluck(n.midi, Math.round(n.hit * 10) / 10, { seconds: 3, seed: i % 3 })), n.t, LEVEL.bass, SEAT.bass, Math.min(n.secs + 0.06, next - n.t), 0.06); yield; }
  d = own('drum'); for (const n of of('drum')) { const how = n.how ?? 0.4; seat(l, r, how >= 2 ? rim(d, n.hit) : drum(d, n.hit, how, { soft: n.hit < 0.36 }), n.t, LEVEL.drum * (how >= 2 ? 0.34 : 1), SEAT.drum); yield; }
  d = own('brushes'); for (const n of of('brushes')) { if (n.how === 1) seat(l, r, stir(d, Math.max(0.3, n.secs), n.hit), n.t - 0.03, LEVEL.brushes * 0.62, SEAT.brushes + 0.16 * d.bi()); else seat(l, r, tap(d, n.hit), n.t, LEVEL.brushes, SEAT.brushes); yield; }
  d = own('glass'); for (const n of of('glass')) { seat(l, r, swell(n.midi, n.secs, n.hit, d), n.t, LEVEL.glass, 0.5 * Math.sin(n.midi * 1.7)); yield; }
  hall(l, r, set.room); yield;
  // Tape, or something with tape's manners: it leans on the loud notes and leaves the quiet ones alone.
  const g = db(set.trim), fade = at(0.6), k = set.warm; if (k) for (const x of [l, r]) for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / k; for (const x of [l, r]) { for (let i = 0; i < x.length; i++) x[i] *= g * (x.length - i < fade ? (x.length - i) / fade : 1); }
  return { l, r, rate: RATE, secs: p.secs, ends: p.ends, bars: p.bars };
}
/** The whole of it at once, for those with nothing else to do. */
export function drain<T>(g: Generator<void, T>): T { for (;;) { const s = g.next(); if (s.done) return s.value; } }
