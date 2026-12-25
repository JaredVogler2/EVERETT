// Old towns are brought forward one format at a time, always on a copy. What is
// on the disk, or in the player's file, is never rewritten.
//
// To change the shape of the document: raise FORMAT by one, add the step that
// turns the last shape into the new one, and keep a file saved by the old build
// in test/save. Never edit a step that has shipped.
import { isLoose } from './check.ts';
import { pack, unpack } from './pack.ts';
import { Refusal } from './words.ts';

export const FORMAT = 1;
/** Takes the document at format n, as a copy it may change freely, and returns it at n + 1. */
export type Step = (doc: any) => unknown;
export type Steps = Readonly<Record<number, Step>>;
export const STEPS: Steps = {};

export const formatOf = (doc: unknown): number => {
  const s = isLoose(doc) && isLoose(doc.stamp) ? doc.stamp.format : undefined;
  if (typeof s !== 'number' || !Number.isSafeInteger(s) || s < 0) throw new Refusal('odd', 'it does not say which format it is');
  return s;
};
/** Whether every step from there to here is known. */
export const reaches = (from: number, to: number, steps: Steps): boolean => { for (; from < to; from++) if (!Object.hasOwn(steps, from)) return false; return from === to; };

export function bringForward(doc: unknown, to: number = FORMAT, steps: Steps = STEPS): unknown {
  let at = formatOf(doc);
  if (at === to) return doc;
  if (at > to) throw new Refusal('newer', `format ${at}, and this build knows ${to}`);
  if (!reaches(at, to, steps)) throw new Refusal('older', `no way from format ${at} to ${to}`);
  try {
    let now = unpack(pack(doc));                        // the copy
    for (; at < to; at++) {
      now = steps[at](now);
      if (!isLoose(now) || !isLoose(now.stamp)) throw Error(`step ${at} lost the document`);
      now.stamp.format = at + 1;
    }
    return now;
  } catch (e) { throw new Refusal('stuck', `format ${at}: ${e instanceof Refusal ? e.detail : String(e)}`); }
}
