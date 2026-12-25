// Small preferences, read before the first frame is drawn. localStorage is the one
// thing a page can ask without waiting. A value that makes no sense becomes the
// default, one by one, and a browser that keeps nothing still remembers until the
// tab is closed. Towns never go in here.
import { named } from './names.ts';

export interface Prefs {
  /** 0 is silence and 1 is as mixed. */
  volume: number;
  captions: boolean;
  /** 'system' follows the device: matchMedia('(prefers-reduced-motion: reduce)'). */
  motion: 'system' | 'full' | 'calm';
  /** Text size, where 1 is as designed. */
  text: number;
  /** 'auto' lets the game measure and choose. The rest are the renderer's tiers. */
  quality: 'auto' | 'high' | 'medium' | 'low';
}
export const DEFAULTS: Readonly<Prefs> = Object.freeze({ volume: 1, captions: true, motion: 'system', text: 1, quality: 'auto' });

type Rule<T> = (v: unknown) => T | undefined;
const between = (lo: number, hi: number): Rule<number> => v => typeof v === 'number' && v - v === 0 ? Math.min(hi, Math.max(lo, v)) : undefined;
const oneOf = <T extends string>(...list: T[]): Rule<T> => v => list.find(x => x === v);
const RULES: { [K in keyof Prefs]: Rule<Prefs[K]> } = {
  volume: between(0, 1), captions: v => typeof v === 'boolean' ? v : undefined, motion: oneOf('system', 'full', 'calm'), text: between(.75, 2), quality: oneOf('auto', 'high', 'medium', 'low'),
};
/** Only the parts that make sense. */
function sift(v: unknown): Partial<Prefs> {
  const out: Partial<Prefs> = {};
  if (typeof v === 'object' && v !== null) for (const k of Object.keys(RULES) as (keyof Prefs)[]) { const x = Object.hasOwn(v, k) ? RULES[k]((v as Record<string, unknown>)[k]) : undefined; if (x !== undefined) Object.assign(out, { [k]: x }); }
  return out;
}

/** What the browser would not keep, for as long as this tab lasts. */
let pocket: Partial<Prefs> = {};
const stored = (path?: string): Partial<Prefs> => { try { return sift(JSON.parse(localStorage.getItem(named('prefs', path)) ?? 'null')); } catch { return {}; } };

export const recall = (path?: string): Prefs => ({ ...DEFAULTS, ...stored(path), ...pocket });
/** Changes some of them and returns them all. What makes no sense is ignored. */
export function remember(change: Partial<Prefs>, path?: string): Prefs {
  const next = { ...stored(path), ...pocket, ...sift(change) };
  try { localStorage.setItem(named('prefs', path), JSON.stringify(next)); pocket = {}; } catch { pocket = next; }
  return { ...DEFAULTS, ...next };
}
