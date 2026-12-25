// How each person likes it. Kept on the device, and never part of a history.
import type { Tier } from '../render/stage.ts';

export interface Settings {
  /** 0..1 */
  sound: number; music: number;
  speech: boolean; sounds: boolean; describe: boolean;
  /** Reading speed. 1 is ordinary, .6 is slow. 0 waits for you after every line. */
  pace: number;
  /** Size of the words, 1 is ordinary. */
  text: number;
  motion: 'auto' | 'full' | 'still';
  /** Your head turns toward whoever is speaking. */
  turn: boolean;
  look: number; invert: boolean;
  tier: 'auto' | Tier;
  contrast: boolean;
  mode: 'stage' | 'read';
}
export const USUAL: Settings = { sound: .8, music: .7, speech: true, sounds: true, describe: false, pace: 1, text: 1, motion: 'auto', turn: true, look: 1, invert: false, tier: 'auto', contrast: false, mode: 'stage' };
const KEY = 'everett.settings';
/** Anything odd in storage is ignored, one field at a time. */
export function readSettings(raw: string | null): Settings {
  const s: Settings = { ...USUAL }; let o: Record<string, unknown>; try { o = JSON.parse(raw ?? '{}') as Record<string, unknown>; } catch { return s; } if (!o || typeof o !== 'object') return s;
  const num = (k: 'sound' | 'music' | 'pace' | 'text' | 'look', a: number, b: number) => { const v = o[k]; if (typeof v === 'number' && v >= a && v <= b) s[k] = v; }; num('sound', 0, 1); num('music', 0, 1); num('pace', 0, 3); num('text', .8, 2); num('look', .2, 3);
  for (const k of ['speech', 'sounds', 'describe', 'turn', 'invert', 'contrast'] as const) if (typeof o[k] === 'boolean') s[k] = o[k];
  if (o.motion === 'full' || o.motion === 'still') s.motion = o.motion; if (o.tier === 'high' || o.tier === 'medium' || o.tier === 'low') s.tier = o.tier; if (o.mode === 'read') s.mode = 'read'; return s;
}
export function loadSettings(): Settings { try { return readSettings(localStorage.getItem(KEY)); } catch { return { ...USUAL }; } }
export function keepSettings(s: Settings): void { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: they last as long as the page does */ } }
