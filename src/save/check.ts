// The shape every document has, whatever the game puts inside it. Used on the
// way out as well as on the way in, so nothing is kept that could not come back.
import { founds } from '../core/found.ts';
import type { Reminder, SaveDoc, Stamp } from './types.ts';
import { Refusal } from './words.ts';

export interface Limits {
  /** Bytes in a file as it arrives. */
  file: number;
  /** Bytes in the document without its shelves. */
  body: number;
  /** Bytes in all the shelves once they are unpacked. */
  whole: number;
}
export const LIMITS: Limits = { file: 64 << 20, body: 48 << 20, whole: 256 << 20 };
export type Loose = Record<string, unknown>;

const bad = (what: string): Refusal => new Refusal('odd', what);
export const isLoose = (v: unknown): v is Loose => typeof v === 'object' && v !== null && Object.prototype.toString.call(v) === '[object Object]';
const thing = (v: unknown, what: string): Loose => { if (!isLoose(v)) throw bad(`${what} is not a thing with parts`); return v; };
const text = (v: unknown, what: string, least: number, most: number): string => {
  if (typeof v !== 'string' || v.length < least || v.length > most || /[\u0000-\u001f\u007f]/.test(v)) throw bad(`${what} is not a short piece of text`);
  return v;
};
const whole = (v: unknown, what: string, most: number): number => { if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > most) throw bad(`${what} is not a number it could be`); return v; };
/** Words meant for one line on a screen. Tidied, never refused: a stray newline is no reason to lose a town. */
export const line = (v: unknown): string => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, 300) : '';
export const reminder = (v: unknown): Reminder => { const r = isLoose(v) ? v : {}; return { who: line(r.who), when: line(r.when), did: line(r.did), where: line(r.where) }; };
export const stamp = (v: unknown): Stamp => {
  const s = thing(v, 'stamp');
  return { format: whole(s.format, 'stamp.format', 1e6), rules: text(s.rules, 'stamp.rules', 0, 200), content: text(s.content, 'stamp.content', 0, 200), build: text(s.build, 'stamp.build', 0, 200) };
};

/** What was found out at the table is a pleasure to have and no reason to refuse anything. Whatever can't be read of it is left behind. */
function tidied(game: unknown): unknown { if (!isLoose(game) || !('table' in game)) return game; const { table, ...rest } = game, kept = founds(table); return kept.length ? { ...rest, table: kept } : rest; }

/** A fresh document with every part it should have and nothing it should not. Throws a Refusal. */
export function check(v: unknown): SaveDoc {
  const d = thing(v, 'the document');
  thing(d.reminder, 'reminder');
  if (d.game === undefined || d.game === null) throw bad('there is no game in it');
  const doc: SaveDoc = {
    stamp: stamp(d.stamp), id: text(d.id, 'id', 1, 200), slot: text(d.slot, 'slot', 1, 100),
    savedAt: whole(typeof d.savedAt === 'number' ? Math.floor(d.savedAt) : NaN, 'savedAt', 8.64e15), turn: whole(d.turn, 'turn', Number.MAX_SAFE_INTEGER),
    reminder: reminder(d.reminder), game: tidied(d.game),
  };
  if (d.shelves !== undefined) {
    const from = thing(d.shelves, 'shelves'), names = Object.keys(from).filter(k => from[k] !== undefined), to: Loose = {};
    if (names.length > 10_000) throw bad('more shelves than any town has');
    for (const k of names) { if (k === '__proto__') throw bad('a shelf with a name that cannot be used'); to[text(k, 'the name of a shelf', 1, 200)] = from[k]; }
    doc.shelves = to;
  }
  return doc;
}
