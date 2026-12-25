// The trees that stand too far off to be more than their outline and their
// light. Every kind was grown whole (pieces/grow.ts), photographed once from the
// side with nothing shining on it (render/portrait.ts, tools/matter/woods.mjs),
// and stands in the distance as that picture, lit by whatever the day is doing.
export interface Kind {
  name: string;
  /** What to ask pieces/grow.ts `specimen` for. */
  opt: Readonly<Record<string, string | number | boolean>>;
  /** What the picture takes in, in the tree's own meters: this far to either side, and this high. */
  half: number; high: number;
  /** Which side of it, in degrees. */
  turn?: number;
  /** Which leaf it wears (pieces/grow.ts LEAF), for when somebody is close enough to see that there are any. */
  leaf: number;
}
const oak = (r: number, h: number, seed: number, moss: number, half: number, high: number, more: Record<string, number> = {}): Kind => ({ name: 'oak', opt: { kind: 'oak', r, h, seed, moss, ...more }, half, high, leaf: 4 });
const pine = (h: number, seed: number, half: number, high: number, girth: number): Kind => ({ name: 'pine', opt: { kind: 'pine', h, seed, girth, crown: .5 }, half, high, leaf: 5 });
/** A whole stretch of wood in one picture. */
const stretch = (of: string, seed: number, high: number, leaf: number): Kind => ({ name: 'stand', opt: { kind: 'stand', of, seed }, half: 20, high, leaf });
export const KINDS: readonly Kind[] = [
  oak(7.5, 9, 7, 1, 9, 10.4), oak(8.6, 9.6, 21, .7, 10, 11), oak(4.6, 11.5, 33, .5, 6, 13, { low: .36 }), oak(4.0, 13, 58, .2, 5.4, 14.4, { low: .34 }),
  pine(19, 7, 5, 22.4, .21), pine(23, 12, 5.6, 26.8, .26), pine(16, 31, 4.8, 18.8, .18), { name: 'snag', opt: { kind: 'snag', h: 13, seed: 4 }, half: 3.4, high: 14, leaf: 4 },
  { name: 'palm', opt: { kind: 'palm', h: 8.5, seed: 3 }, half: 2.8, high: 10.9, leaf: 6 }, { name: 'palm', opt: { kind: 'palm', h: 6, seed: 9 }, half: 2.8, high: 8.4, leaf: 6 },
  { name: 'myrtle', opt: { kind: 'myrtle', h: 5, r: 2.3, seed: 5 }, half: 3.2, high: 6, leaf: 10 }, { name: 'myrtle', opt: { kind: 'myrtle', h: 6.2, r: 2.6, seed: 17 }, half: 3.5, high: 7.2, leaf: 10 },
  { name: 'thicket', opt: { kind: 'thicket', seed: 2 }, half: 6, high: 5, leaf: 10 }, { name: 'thicket', opt: { kind: 'thicket', seed: 8 }, half: 6, high: 5, leaf: 10 },
  { name: 'cedar', opt: { kind: 'cedar', h: 7, seed: 6 }, half: 2.8, high: 7.8, leaf: 10 }, { name: 'gum', opt: { kind: 'oak', r: 3.6, h: 14, seed: 91, moss: 0, low: .28 }, half: 5, high: 15.4, leaf: 4 },
  stretch('pine', 3, 28, 5), stretch('mixed', 5, 28, 4), stretch('oak', 8, 16.5, 4), stretch('hammock', 13, 16, 6),
];
export const KIND = { oak: 0, spread: 1, laurel: 2, water: 3, pine: 4, tall: 5, short: 6, snag: 7, palm: 8, squat: 9, myrtle: 10, wax: 11, thicket: 12, brush: 13, cedar: 14, gum: 15, pines: 16, mixed: 17, oaks: 18, hammock: 19 } as const;
/** How the pictures lie on their sheet. */
export const SHEET = { cols: 4, rows: 5, cell: 256 } as const;
/** Numbers to a tree in `Mesh.trees`: x, y, z, how high the picture is, which kind, how wide for its height (less than nothing: the other way round), its own shade, how deep in the wood it stands. */
export const STRIDE = 8;
