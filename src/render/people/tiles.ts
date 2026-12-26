// Where each kind of lock lies on the one picture that all hair is cut from:
// left, top, width and height in units of a 1024 square, roots at the top.
export const SHEET = 1024;
export type Tile = readonly [number, number, number, number];
export const TILES = {
  s1: [0, 0, 128, 512], s2: [128, 0, 128, 512], s3: [256, 0, 128, 512], s4: [384, 0, 128, 512], w1: [512, 0, 128, 512], w2: [640, 0, 128, 512], c1: [768, 0, 128, 512], c2: [896, 0, 128, 512],
  k1: [0, 512, 128, 256], k2: [128, 512, 128, 256], b1: [256, 512, 128, 256], b2: [384, 512, 128, 256], f1: [512, 512, 128, 256], f2: [640, 512, 128, 256], rope: [768, 512, 64, 256], plait: [896, 512, 128, 256],
  cap: [0, 768, 256, 256], fuzz: [256, 768, 256, 256], brow1: [512, 768, 256, 85], brow2: [512, 853, 256, 85], brow3: [512, 938, 256, 86], lashU: [768, 768, 256, 96], lashD: [768, 864, 256, 64], none: [832, 512, 64, 256],
} as const satisfies Record<string, Tile>;
export type TileName = keyof typeof TILES;
export const TILE_NAMES = Object.keys(TILES) as TileName[];
