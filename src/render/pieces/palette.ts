// The town's paint shop. Shared so that a red on the ferry is the red on the hall.
import { M, type Paint } from '../kit.ts';

const p = (c: number, m: Paint['m'], extra: Partial<Paint> = {}): Paint => ({ c, m, ...extra });
export const P = {
  oxblood: p(0x7a2f24, M.wood), oxbloodIron: p(0x6f2b22, M.metal), rust: p(0x7c4527, M.metal), cream: p(0xe9dcc0, M.wood), creamPlaster: p(0xdccdb0, M.stone), white: p(0xd9d6ca, M.wood),
  river: p(0x17383a, M.wood), riverDark: p(0x10282b, M.wood), navy: p(0x1c2c40, M.wood), teal: p(0x3d6a6a, M.wood), sage: p(0x7d8c6f, M.wood), mustard: p(0xb9862e, M.wood), sky: p(0x7f9fb0, M.wood), rose: p(0xb06a5c, M.wood),
  deck: p(0x8a7159, M.wood, { vary: 0.16 }), pier: p(0x6f5f50, M.wood, { vary: 0.18 }), pile: p(0x4a3d33, M.wood, { vary: 0.12 }), slime: p(0x24302a, M.stone), timber: p(0x5b4434, M.wood, { vary: 0.12 }), pale: p(0xb79a72, M.wood, { vary: 0.1 }), dark: p(0x2b2422, M.wood),
  iron: p(0x2a2d31, M.metal), steel: p(0x7d8689, M.metal), alloy: p(0xaab0ae, M.metal), brass: p(0xc99a45, M.brass), black: p(0x17181b, M.paint), rubber: p(0x1b1b1d, M.paint),
  glass: p(0x2b4450, M.glass), window: p(0xe9a95a, M.glass, { glow: 0.55 }), windowDim: p(0xb87b45, M.glass, { glow: 0.26 }), windowDark: p(0x25333d, M.glass),
  lamp: p(0xffc779, M.lamp, { glow: 1 }), lampRed: p(0xe8452c, M.lamp, { glow: 0.8 }), lampGreen: p(0x49b07c, M.lamp, { glow: 0.7 }),
  rope: p(0xa98f62, M.rope), canvas: p(0xcbbd9c, M.cloth, { wind: 0.12 }), tarp: p(0x4a6266, M.cloth), paper: p(0xe8dfc8, M.paper),
  brick: p(0x8c4a38, M.brick), brickDark: p(0x6a3a30, M.brick), iron9: p(0x7f8b8b, M.corrugated), ironRed: p(0x84402f, M.corrugated), shingle: p(0x57504b, M.shingle), shingleRed: p(0x7d4334, M.shingle), slate: p(0x47525a, M.shingle),
  road: p(0x4d4a48, M.ground), dirt: p(0x7d6a51, M.ground), sand: p(0xa8936c, M.ground), mud: p(0x4b4237, M.ground), grassy: p(0x5e6a3c, M.ground), stone: p(0x86817a, M.stone), concrete: p(0x8f8c84, M.stone), rock: p(0x5d5a56, M.stone),
  leaf: p(0x4d6238, M.leaf, { wind: 0.5, vary: 0.16 }), leafDark: p(0x37492f, M.leaf, { wind: 0.4, vary: 0.16 }), reed: p(0x8a7a48, M.leaf, { wind: 1, vary: 0.2 }), moss: p(0x8d9480, M.leaf, { wind: 0.8 }),
  /** Kept back for the few small things a player should remember. */
  vermilion: p(0xe2401f, M.paint, { vary: 0 }),
} satisfies Record<string, Paint>;
