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
  /** Which leaf it wears (pieces/grow.ts LEAF), for its ragged edge. */
  leaf: number;
}
const oak = (r: number, h: number, seed: number, moss: number, half: number, high: number, more: Record<string, number | string> = {}): Kind => ({ name: 'oak', opt: { kind: 'oak', r, h, seed, moss, fine: .5, ...more }, half, high, leaf: 14 });
const pine = (h: number, seed: number, half: number, high: number, girth: number, more: Record<string, number> = {}): Kind => ({ name: 'pine', opt: { kind: 'pine', h, seed, girth, crown: .44, fine: .5, ...more }, half, high, leaf: 15 });
const small = (name: string, opt: Record<string, number>, half: number, high: number, leaf: number): Kind => ({ name, opt: { kind: name, fine: .5, ...opt }, half, high, leaf });
/** A whole stretch of wood in one picture. */
const stretch = (of: string, seed: number, high: number, leaf: number): Kind => ({ name: 'stand', opt: { kind: 'stand', of, seed }, half: 22, high, leaf });
export const KINDS: readonly Kind[] = [
  oak(7.5, 9, 7, 1, 9.6, 10.6), oak(8.8, 9.8, 21, .7, 11, 11.4), oak(4.6, 11.5, 33, .5, 6.4, 13, { low: .24, habit: 'egg', leaf: 0x465732 }), oak(4.0, 13, 58, .2, 5.8, 14.6, { low: .26, habit: 'egg', leaf: 0x4c5c33 }),
  pine(19, 7, 5.8, 22, .21), pine(23, 12, 7.2, 26, .26, { crown: .40 }), pine(16, 31, 5.2, 18.8, .18, { crown: .50 }), small('snag', { h: 13, seed: 4 }, 3.4, 14, 14),
  small('palm', { h: 8.5, seed: 3 }, 3, 11.4, 6), small('palm', { h: 6, seed: 9 }, 3, 8.9, 6),
  small('myrtle', { h: 5, r: 2.3, seed: 5 }, 3.4, 6, 10), small('myrtle', { h: 6.2, r: 2.6, seed: 17, leaf: 0x626f3d }, 3.7, 7.2, 10),
  small('thicket', { seed: 2 }, 6, 5, 10), small('thicket', { seed: 8 }, 6, 5, 10),
  small('cedar', { h: 7, seed: 6 }, 2.8, 8, 15), oak(3.6, 14, 91, 0, 5.4, 15.6, { low: .20, habit: 'spire', leaf: 0x5c6d38 }),
  stretch('pine', 3, 28, 15), stretch('mixed', 5, 28, 14), stretch('oak', 8, 16.5, 14), stretch('hammock', 13, 16, 6),
  pine(10, 52, 4.4, 12.2, .13, { crown: .74, wide: 1.25 }), pine(26, 77, 9.4, 29.8, .29, { crown: .33, wide: 1.05 }), oak(10.5, 10.4, 45, 1, 13, 12, { low: .26 }), small('cedar', { h: 10, seed: 8 }, 3.4, 11.2, 15), oak(2.9, 9.4, 64, 0, 4.4, 10.8, { low: .12, habit: 'egg', leaf: 0x37482b }),
];
export const KIND = { oak: 0, spread: 1, laurel: 2, water: 3, pine: 4, tall: 5, short: 6, snag: 7, palm: 8, squat: 9, myrtle: 10, wax: 11, thicket: 12, brush: 13, cedar: 14, gum: 15, pines: 16, mixed: 17, oaks: 18, hammock: 19, young: 20, longleaf: 21, old: 22, flame: 23, magnolia: 24 } as const;
/** How the pictures lie on their sheet. */
export const SHEET = { cols: 5, rows: 5, cell: 256 } as const;
/** Numbers to a tree in `Mesh.trees`: x, y, z, how high the picture is, which kind, how wide for its height (less than nothing: the other way round), its own shade, how deep in the wood it stands. */
export const STRIDE = 8;
