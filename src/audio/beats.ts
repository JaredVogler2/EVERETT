// Time. A rhythm is a list of moments, in seconds from its own beginning, and
// it is handed to the audio clock whole, so that nothing the page is doing can
// lean on it.
import { word } from '../core/dice.ts';

export const MOST = 64;
/** What somebody gave us, made into moments: in order, finite, none of them in the past, none of them doubled. */
export function moments(beats: readonly number[]): number[] {
  const out: number[] = []; for (const b of [...beats].filter(b => Number.isFinite(b) && b >= 0 && b < 600).sort((a, b) => a - b)) if (!out.length || b - out[out.length - 1] >= 0.004) out.push(b);
  return out.slice(0, MOST);
}
/** When on the clock each one falls. The lead is there so that the first is scheduled as far ahead as the last, relatively speaking. */
export const when = (beats: readonly number[], now: number, o: { delay?: number; late?: number; lead?: number } = {}): number[] => { const t = now + (o.lead ?? 0) + Math.max(0, o.delay ?? 0) + (o.late ?? 0); return moments(beats).map(b => t + b); };
/** The kth blow of a rhythm. Not the same blow k times, and not an accident either. */
export const nth = (seed: number, k: number): number => k ? word(`${seed}+${k}`) : seed;

/** 0..1, always the same for the same words. */
export const lot = (seed: number, what: string): number => word(`${seed}:${what}`) / 4294967296;
/** Which performance, how sharp or flat in cents, how loud in dB, and a hair to one side. */
export interface Turnout { take: number; cents: number; level: number; lean: number }
export const turnout = (seed: number, takes: number, loose: number): Turnout => ({ take: Math.min(takes - 1, Math.floor(lot(seed, 'take') * takes)), cents: (lot(seed, 'cents') * 2 - 1) * loose, level: (lot(seed, 'level') * 2 - 1) * 0.9, lean: (lot(seed, 'lean') * 2 - 1) * 0.035 });
