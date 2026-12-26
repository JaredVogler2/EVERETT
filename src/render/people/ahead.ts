// What is worth having before somebody walks into the picture: the files they
// are made of, and what they are painted with. Only for a page.
import { bring, raw } from './data.ts';
import { needs, type SculptOptions } from './model.ts';
import { pictures } from './sheets.ts';
import { skinsFor } from './tint.ts';
import { pieces } from './wear.ts';
import { whoIs } from './who.ts';

/** The files that somebody is shaped from, by address inside the game. */
export async function stuffOf(o: SculptOptions): Promise<Map<string, Uint8Array>> { const list = needs(o); await bring(list); return new Map(list.map(p => [p, raw(p)])); }
/** Everything they are painted with, decoded and laid out for the graphics card. A picture that does not come is asked for again when they are drawn. */
export async function paintOf(o: SculptOptions): Promise<void> { const who = whoIs(o.look, o.age, o.seed, o.pron, o.temper); try { await pictures(pieces(o.look, who, o.age), skinsFor(o.age, who.fem)); } catch { /* they will do in plain colors until then */ } }
