// What everything is made of. Each paint in the shop names a family (wood,
// metal, ground ...) and, where one family covers unlike things, a kind of it.
// This table says which scans make that surface up, how it shines, and what is
// underneath when the top of it has gone. No three.js here: the model worker
// reads it too.

/** Surface families understood by the paint shader. */
export const M = {
  paint: 0, wood: 1, metal: 2, glass: 3, lamp: 4, cloth: 5, skin: 6, leaf: 7,
  brick: 8, corrugated: 9, shingle: 10, ground: 11, rope: 12, paper: 13, brass: 14, stone: 15,
} as const;
export type Mat = (typeof M)[keyof typeof M];

/** The scans, in the order they are stacked, and after them the leaves drawn by tools/matter/sprays.py. The scans have to agree with tools/matter/list.json. */
export const LAYERS = ['enamel', 'board', 'grain', 'timber', 'veneer', 'flake', 'steel', 'zinc', 'rust', 'chips', 'tread', 'brick', 'paver', 'asphalt', 'floor', 'cast', 'shell', 'gravel', 'soil', 'mud', 'lawn', 'litter', 'sand', 'stucco', 'plaster', 'tabby', 'shingle', 'denim', 'weave', 'knit', 'leather', 'paper', 'rope', 'bark', 'palm', 'pine', 'grunge', 'walk', 'oak', 'needle', 'fan', 'moss', 'cord', 'weed', 'shrub', 'fern', 'paddle', 'bloom', 'bough', 'plume'] as const;
export type Layer = (typeof LAYERS)[number];
/** Metres to a repeat, across and up. */
export const TILE: Record<Layer, readonly [number, number]> = {
  enamel: [1, 1], board: [1.1, 1.1], grain: [.9, .9], timber: [.9, .9], veneer: [1.2, 1.2], flake: [1.2, 1.2], steel: [1, 1], zinc: [1.4, 1.4], rust: [1.2, 1.2], chips: [1.5, 1.5], tread: [.55, .55], brick: [2.55, 1.27], paver: [1.8, 1.8], asphalt: [3, 3], floor: [1.9, 1.9], cast: [2.5, 2.5], shell: [3, 3], gravel: [1.6, 1.6], soil: [2, 2], mud: [1.3, 1.3], lawn: [2, 2], litter: [1.5, 1.5], sand: [4, 4], stucco: [3.2, 1.6], plaster: [2, 2], tabby: [1, 1], shingle: [2.7, 2.2], denim: [.09, .09], weave: [.18, .18], knit: [.17, .17], leather: [.3, .3], paper: [.45, .45], rope: [.42, .21], bark: [1.1, 1.1], palm: [1, 2], pine: [1.6, 1.6], grunge: [3.4, 3.4], walk: [2.4, 2.4],
  oak: [1, 1], needle: [1, 1], fan: [1, 1], moss: [1, 1], cord: [1, 1], weed: [1, 1], shrub: [1, 1], fern: [1, 1], paddle: [1, 1], bloom: [1, 1], bough: [1, 1], plume: [1, 1], // these go by the card, not by the meter
};
/** For each scan: how deep it really is from its lowest to its highest, in millimetres; how rough on average; how much its slopes vary. Measured from public/matter by the build. */
export const REAL: Record<Layer, readonly [number, number, number]> = {
  enamel: [.37, .50, .00007], board: [.12, .49, .00002], grain: [11.1, .68, .148], timber: [12.2, .51, .0274], veneer: [1.22, .48, .0011], flake: [2.7, .40, .0028], steel: [.19, .27, .00005], zinc: [.32, .19, .00007], rust: [1.3, .88, .0019], chips: [4.72, .34, .0062], tread: [2, .47, .0421], brick: [17.3, .60, .0462], paver: [8.61, .88, .0352], asphalt: [8.51, .77, .0179], floor: [4.69, .53, .0012], cast: [4.52, .78, .0037], shell: [29.5, .96, .085], gravel: [8.57, .53, .0532], soil: [16.3, 0.52, 0.0539], mud: [37.7, .52, .197], lawn: [11.6, .94, .0543], litter: [22.2, 0.76, 0.1969], sand: [27.5, .96, .0304], stucco: [6.98, .52, .0414], plaster: [6.17, .79, .0165], tabby: [18.6, .81, .101], shingle: [62.4, .68, .139], denim: [.36, .69, .112], weave: [1.3, .73, .174], knit: [1.44, .53, .162], leather: [.37, .40, .0096], paper: [.16, .47, .0001], rope: [3.18, .65, .13], bark: [15.5, .67, .213], palm: [4.82, .70, .0037], pine: [17, .71, .0555], grunge: [0, .5, 0], walk: [5.4, .75, .0127],
  oak: [22, .47, .05], needle: [20, .46, .05], fan: [30, .42, .05], moss: [18, .92, .05], cord: [20, .63, .05], weed: [18, .62, .05], shrub: [26, .40, .05], fern: [14, .52, .05], paddle: [20, .42, .05], bloom: [16, .70, .05], bough: [110, .46, .05], plume: [100, .47, .05],
};
export interface Skin {
  base: Layer;
  /** Repeat this much bigger or smaller than life. */
  tile?: number;
  /** Where the pattern comes from: down the length of each part, level on walls and roofs, or flat on the ground. */
  map?: 'own' | 'wall' | 'flat';
  /** How rough on average, and how much of the scan's own variation to keep. */
  rough: number; vary?: number;
  bump?: number; metal?: number;
  /** What is there once the top has gone. Without a color it is the same paint, only bare. */
  under?: { base: Layer; c?: number; rough: number; metal?: number; bump?: number; tile?: number };
  /** Which scan says where it goes first. */
  mask?: Layer;
  /** How many times finer than the scan it goes, on a thing that is held in the hand. */
  held?: number;
  /** How much of it has gone from open faces by the time it is thoroughly worn, 0..1, and from corners. On the ground `rim` is how worn it gets before any of it goes, and `wear` how fast the rest follows. */
  wear?: number; rim?: number;
}

/** The gray sand under the whole town, and the mud beside the water. */
export const SOIL = 0x857b66, MUD = 0x4b4237;
const S: Record<number, Skin> = {}, set = (m: Mat, v: number, s: Skin) => { S[m + 16 * v] = s; };
const BARE = { base: 'grain', c: 0x8b7f70, rough: .84, bump: .8 } as const, RUST = { base: 'rust', c: 0x5c4233, rough: .88, bump: 1 } as const;

set(M.paint, 0, { base: 'enamel', rough: .42, under: { base: 'steel', c: 0x6f665c, rough: .6 }, mask: 'chips', wear: .015, rim: .16 });
set(M.paint, 1, { base: 'enamel', rough: .78, bump: .5 });                                                                                     // ink, chalk, signwriting
set(M.paint, 2, { base: 'enamel', rough: .34, bump: .6 });                                                                                     // plastic
set(M.paint, 3, { base: 'leather', rough: .72, bump: .5, tile: 1.4 });                                                                         // rubber
set(M.paint, 4, { base: 'enamel', rough: .34, bump: .8, under: { base: 'board', c: 0x9a7f5c, rough: .6, bump: 1 }, mask: 'chips', wear: .02, rim: .46 });          // gloss, on joinery somebody has sanded first
set(M.paint, 5, { base: 'enamel', rough: .36, bump: 1.4, under: { base: 'board', c: 0xb08a5c, rough: .5, bump: 1, tile: .5 }, mask: 'chips', wear: .036, rim: .5, held: 5 }); // the same on a handle
set(M.wood, 0, { base: 'flake', rough: .55, under: BARE, mask: 'flake', wear: .055, rim: .36, bump: 1 });
set(M.wood, 1, { base: 'flake', rough: .55, under: BARE, mask: 'flake', wear: .055, rim: .36, bump: 1 });                                        // painted boards
set(M.wood, 2, { base: 'grain', rough: .8, bump: .85 });                                                                                       // left out in the weather
set(M.wood, 3, { base: 'timber', rough: .84, bump: 1 });                                                                                       // piles, posts, sleepers
set(M.wood, 4, { base: 'board', rough: .58, bump: 1.6 });                                                                                      // planed and not much older than you are
set(M.wood, 5, { base: 'veneer', rough: .30, bump: .5, under: { base: 'board', c: 0x9a7650, rough: .62 }, mask: 'flake', wear: .02, rim: .22 }); // varnished
set(M.metal, 0, { base: 'steel', rough: .44, metal: 1 });
set(M.metal, 1, { base: 'enamel', rough: .46, under: RUST, mask: 'chips', wear: .035, rim: .30 });                                               // painted
set(M.metal, 2, { base: 'steel', rough: .42, metal: 1, under: RUST, mask: 'chips', wear: .03, rim: .06 });                                       // bare steel
set(M.metal, 3, { base: 'zinc', rough: .40, metal: 1 });                                                                                       // alloy and galvanized
set(M.metal, 4, { base: 'steel', rough: .56, metal: .85, under: RUST, mask: 'chips', wear: .07, rim: .12 });                                     // black iron
set(M.metal, 5, { base: 'tread', rough: .44, metal: 1, under: RUST, mask: 'chips', wear: .05 });
set(M.metal, 6, { base: 'zinc', rough: .26, metal: 1, bump: .5 });                                                                             // an aeroplane's skin
set(M.metal, 7, { base: 'rust', rough: .88 });
set(M.metal, 8, { base: 'steel', rough: .13, metal: 1, bump: .35 });                                                                            // plated, and polished by hands
set(M.glass, 0, { base: 'enamel', rough: .04, bump: 0 });
set(M.glass, 1, { base: 'enamel', rough: .04, bump: 0 });                                                                                      // clear: see clear.ts
set(M.lamp, 0, { base: 'enamel', rough: .4, bump: 0 });
set(M.cloth, 0, { base: 'weave', rough: .86, bump: .8 });
set(M.cloth, 1, { base: 'denim', rough: .84, bump: .8 });
set(M.cloth, 2, { base: 'knit', rough: .92, bump: .9 });
set(M.cloth, 3, { base: 'weave', rough: .84, tile: 1.7, bump: .9 });                                                                           // canvas
set(M.cloth, 4, { base: 'leather', rough: .46, bump: 1 });
set(M.skin, 0, { base: 'leather', rough: .5, bump: .12, tile: .4 });
set(M.leaf, 0, { base: 'enamel', rough: .56, bump: 0 });
// Leaves drawn on cards. See Kit.spray.
(['oak', 'needle', 'fan', 'moss', 'cord', 'weed', 'shrub', 'fern', 'paddle', 'bloom'] as const).forEach((base, i) => set(M.leaf, 4 + i, { base, rough: [.42, .5, .44, .92, .62, .62, .36, .52, .42, .70][i], bump: 1 })); set(M.leaf, 14, { base: 'bough', rough: .44, bump: 1 }); set(M.leaf, 15, { base: 'plume', rough: .5, bump: 1 });
set(M.leaf, 1, { base: 'bark', rough: .88 }); set(M.leaf, 2, { base: 'palm', rough: .84 }); set(M.leaf, 3, { base: 'pine', rough: .88 }); // across is round the trunk, up is up it
set(M.brick, 0, { base: 'brick', rough: .84, map: 'wall' });
set(M.brick, 1, { base: 'paver', rough: .82, map: 'flat' });
set(M.corrugated, 0, { base: 'enamel', rough: .5, under: RUST, mask: 'chips', wear: .13, rim: 0 });                                             // painted
set(M.corrugated, 1, { base: 'zinc', rough: .44, metal: .9, under: RUST, mask: 'chips', wear: .13, rim: 0 });                                   // never painted
set(M.shingle, 0, { base: 'shingle', rough: .82, map: 'wall' });
// The ground. All of it lies on the same gray sand and wears through to it, so where two kinds meet they meet as sand, and nobody finds the seam.
const SANDY = { base: 'soil', c: SOIL, rough: .9, bump: .7 } as const, HARD = { under: SANDY, mask: 'grunge', rim: .34, wear: 1.7 } as const, THIN = { under: SANDY, mask: 'grunge', rim: .06, wear: 1.5 } as const;
set(M.ground, 0, { base: 'soil', rough: .9, map: 'flat', bump: .7 });
set(M.ground, 1, { base: 'asphalt', rough: .84, map: 'flat', ...HARD });
set(M.ground, 2, { base: 'soil', rough: .9, map: 'flat', bump: .7 });
set(M.ground, 3, { base: 'sand', rough: .92, map: 'flat', tile: .62, bump: .65, ...HARD });
set(M.ground, 4, { base: 'mud', rough: .46, map: 'flat', bump: .55 });
set(M.ground, 5, { base: 'lawn', rough: .88, map: 'flat', ...THIN });
set(M.ground, 6, { base: 'walk', rough: .82, map: 'flat', ...HARD });
set(M.ground, 7, { base: 'shell', rough: .86, map: 'flat', bump: .8, ...HARD });
set(M.ground, 8, { base: 'gravel', rough: .88, map: 'flat', ...HARD });
set(M.ground, 9, { base: 'litter', rough: .86, map: 'flat', ...THIN });
set(M.ground, 10, { base: 'floor', rough: .56, map: 'flat' });
set(M.ground, 11, { base: 'litter', rough: .88, map: 'flat', under: { base: 'mud', rough: .40, bump: .6 }, mask: 'grunge', wear: 1 });                    // marsh: grass and what is left of last year's, or mud
set(M.ground, 12, { base: 'soil', rough: .9, map: 'flat', bump: .7, under: { base: 'mud', c: MUD, rough: .46, bump: .55 }, mask: 'grunge', wear: 1 });               // a bank: sand on top and mud at the foot of it
set(M.ground, 13, { base: 'brick', rough: .84, map: 'flat', ...HARD, rim: .2 });                                                                              // brick laid flat, with sand in its joints
set(M.rope, 0, { base: 'rope', rough: .88 });
set(M.paper, 0, { base: 'paper', rough: .78 });
set(M.brass, 0, { base: 'steel', rough: .30, metal: 1, bump: .6 });
// Old fare brass. Tarnish scatters some light even when it reflects the
// dark wheelhouse. Hands burnish the relief but cannot reach the field.
set(M.brass, 1, { base: 'steel', rough: .33, metal: .67, bump: .55 });
set(M.brass, 2, { base: 'steel', rough: .48, metal: .61, bump: .8 });
set(M.stone, 0, { base: 'cast', rough: .84, map: 'wall' });
set(M.stone, 1, { base: 'cast', rough: .84, map: 'wall' });
set(M.stone, 2, { base: 'stucco', rough: .82, map: 'wall', under: { base: 'cast', c: 0x8d857a, rough: .88 }, mask: 'stucco', wear: .06, rim: .2 });
set(M.stone, 3, { base: 'plaster', rough: .8, map: 'wall' });
set(M.stone, 4, { base: 'tabby', rough: .88, map: 'wall', bump: .7 });
set(M.stone, 5, { base: 'tabby', rough: .88, map: 'wall' });
export const SKINS: Readonly<Record<number, Skin>> = S;

/** A color on a named family usually says well enough which kind is meant. Anything it gets wrong can say so itself. */
export function kindOf(m: Mat, c: number): number {
  const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo, s = d < 1e-4 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d < 1e-4 ? 0 : (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  switch (m) {
    case M.wood: return h > 14 && h < 48 && s < .47 && l > .13 && l < .7 ? (l > .5 ? 4 : 2) : 1;
    case M.metal: return s < .15 ? (l > .56 ? 3 : l > .3 ? 2 : 4) : h > 12 && h < 34 && l < .42 && s > .34 ? 7 : 1;
    case M.corrugated: return s < .13 ? 1 : 0;
    case M.ground: return h > 52 && h < 150 && s > .1 ? 5 : s < .115 ? (l < .4 ? 1 : 6) : l > .58 ? (s < .27 ? 7 : 3) : l > .27 ? 2 : 4;
    case M.stone: return l > .68 ? 2 : 1;
    default: return 0;
  }
}
