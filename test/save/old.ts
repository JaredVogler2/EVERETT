// An artificial past. No build ever wrote format 0. It stands in for the first day
// the shape of the document changes, so that the way forward has been walked before
// anybody's town depends on it.
//
//   format0.everett   a town in that shape, sealed by the forger in kit.ts
//   format1.everett   a town in the first real shape, from the game's own exportFile
//
// Both were written once, on 25 December 2026, and are never written again. When
// FORMAT goes up, add a file from the build before it and leave these where they are.
import type { SaveDoc } from '../../src/save/types.ts';

/** Format 0 counted steps instead of turns, had one line for a reminder, and logged bare words. */
export const steps = {
  0: (d: { step?: number; reminder: unknown; turn: number; game: { said?: string[]; log?: object[] } }) => {
    d.turn = d.step!; delete d.step;
    d.reminder = { who: 'Wren', when: String(d.reminder), did: '', where: '' };
    d.game.log = d.game.said!.map((k, t) => ({ t, k })); delete d.game.said;
    return d;
  },
};
export const zero = { stamp: { format: 0, rules: 'r0', content: 'c0', build: 'study' }, id: 'town-zero', slot: 'auto', savedAt: 1_789_999_999_000, step: 12, reminder: 'Friday evening', game: { seed: 7, said: ['wait', 'give', 'depart'] } };
export const river = (): Uint16Array => Uint16Array.from({ length: 30_000 }, (_, i) => i * i % 977);
/** What format 0 becomes. */
export const brought: SaveDoc = { stamp: { ...zero.stamp, format: 1 }, id: 'town-zero', slot: 'auto', savedAt: zero.savedAt, turn: 12, reminder: { who: 'Wren', when: 'Friday evening', did: '', where: '' }, game: { seed: 7, log: [{ t: 0, k: 'wait' }, { t: 1, k: 'give' }, { t: 2, k: 'depart' }] }, shelves: { river: river() } };
export const one: SaveDoc = { stamp: { format: 1, rules: 'r1', content: 'c1', build: '0.1.0' }, id: 'town-one', slot: 'The night of the fair', savedAt: 1_798_156_800_000, turn: 41, reminder: { who: 'Pim', when: 'Saturday 9 May, 7:40 pm', did: 'Left the bay empty', where: 'Works' }, game: { seed: 11, log: [{ t: 0, k: 'wait' }], branches: [{ from: 0, at: 3 }], odd: [NaN, -0, 9n, undefined], met: new Map([[2, new Set(['Jo'])]]) }, shelves: { river: river(), 'year 5': { t: new Int32Array([1, -2, 3]), cash: new Float64Array([.1]) } } };
