// What things are made of, in the small. The town's own colours are in
// pieces/palette.ts. These are for objects you could put in a pocket.
import type { Options } from '../pieces/index.ts';
import { P } from '../pieces/palette.ts';
import { M, type Paint } from './shop.ts';

const flat = (c: number, m: Paint['m'] = M.paper): Paint => ({ c, m, vary: 0 });
export const S = {
  // Paper and what gets put on it
  page: flat(0xeadfc6), white: flat(0xf3eee1), old: flat(0xdccba3), yellow: flat(0xecd592), rose: flat(0xe7bcb2), buff: flat(0xd6bb86), sky: flat(0xc3d3d3), kraft: flat(0xb58f5d), card: flat(0x8a7250), ghost: flat(0xd9cdb2), crease: flat(0xcdbf9f),
  pencil: flat(0x56545a), soft: flat(0x8d8a8a), carbon: flat(0x3f5c94), carbonPale: flat(0x8fa0bd), ink: flat(0x27303f), print: flat(0x2c5f60), brown: flat(0x6b4a35), crimson: flat(0x8e2344), crayon: flat(0x5b4d96), toner: flat(0x232120), grey: flat(0x8b8780), stain: flat(0xc9ab78),
  // Metal
  brass: { ...P.brass, vary: 0.04 } as Paint, oldBrass: { c: 0xa67c3a, m: M.brass, vary: 0.05 } as Paint, bright: { c: 0xcfd4d4, m: M.brass, vary: 0.03 } as Paint, nickel: { c: 0xb9b8ae, m: M.brass, vary: 0.03 } as Paint, steel: { c: 0xa3abad, m: M.metal, vary: 0.05 } as Paint, dull: { c: 0x7b8285, m: M.metal, vary: 0.06 } as Paint, black: { c: 0x24262a, m: M.metal, vary: 0.05 } as Paint, copper: { c: 0xb56b43, m: M.brass, vary: 0.04 } as Paint, tin: { c: 0xa9afae, m: M.metal, vary: 0.05 } as Paint,
  // Wood
  ash: { c: 0xd0b07c, m: M.wood, vary: 0.04 } as Paint, beech: { c: 0xc69a64, m: M.wood, vary: 0.05 } as Paint, walnut: { c: 0x6a4630, m: M.wood, vary: 0.06 } as Paint, ply: { c: 0xc8a874, m: M.wood, vary: 0.06 } as Paint, handled: { c: 0x9c7046, m: M.wood, vary: 0.04 } as Paint,
  // Everything else
  rubber: { c: 0x26262a, m: M.paint, vary: 0.05 } as Paint, bakelite: { c: 0x2c1d18, m: M.paint, vary: 0.03 } as Paint, dark: flat(0x15120f, M.paint), enamel: { c: 0xe6e2d3, m: M.paint, vary: 0.02 } as Paint, felt: { c: 0x6f2432, m: M.cloth, vary: 0.05 } as Paint, leather: { c: 0x6b4128, m: M.paint, vary: 0.08 } as Paint,
  clear: { c: 0x9fc0bd, m: M.glass, vary: 0 } as Paint, water: { c: 0x7fa9a5, m: M.glass, vary: 0 } as Paint, bottle: { c: 0x3f7a5e, m: M.glass, vary: 0 } as Paint,
  gray: { c: 0x84878a, m: M.cloth, vary: 0.04 } as Paint, wax: { c: 0xeadfbf, m: M.paint, vary: 0.02 } as Paint, flame: { c: 0xffd68a, m: M.lamp, glow: 1, vary: 0 } as Paint,
} satisfies Record<string, Paint>;
export const recolor = (p: Paint, c: number): Paint => ({ ...p, c });
export const paint = (c: number, vary = 0.03): Paint => ({ c, m: M.paint, vary }), wood = (c: number, vary = 0.05): Paint => ({ c, m: M.wood, vary }), card = (c: number): Paint => ({ c, m: M.paper, vary: 0.01 }), wool = (c: number, vary = 0.02): Paint => ({ c, m: M.cloth, vary });
/** The works' blue tape. It gets everywhere. */
export const TAPE = paint(0x3c6f8f, 0.05);
/** A number out of somebody's options. */
export const num = (o: Options | undefined, k: string, d: number) => Number(o?.[k] ?? d);
/** Lumps, stains and wear: a smooth nothing-in-particular between about -1 and 1. */
export const noise = (x: number, y: number) => 0.5 * Math.sin(x * 1.3 + y * 0.7) + 0.3 * Math.sin(x * 2.9 - y * 1.7 + 1) + 0.2 * Math.sin(x * 5.1 + y * 4.3 + 2);
/** Tape with whose it is. State 'tag' is a bit of tape nobody's written on yet; 'tag:LINUS', or a `name`, is after. */
export const tagged = (o?: Options): string | undefined => { const said = /^tag(?:[: ]+(.*))?$/.exec(String(o?.state ?? '')); return o?.name !== undefined ? String(o.name).toUpperCase() : said ? (said[1] ?? '').toUpperCase() : undefined; };
