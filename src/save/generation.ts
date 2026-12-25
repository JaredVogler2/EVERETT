// One save as it is kept: a body nobody else shares, and shelves made of blocks
// that many saves may share. The same bytes go to the disk and into a file.
//
//   body     pack({ v, doc: pack(the document without its shelves), shelves: [{ name, size, blocks: [[sha256, bytes], …] }] })
//   blocks   each shelf is packed, then cut where its own content says to
//
// The game itself is always in the body, so two generations never depend on the
// same byte of it. A shelf may lose a block. That costs time and not history.
import { check, isLoose, type Limits, type Loose } from './check.ts';
import { cut } from './cut.ts';
import { bringForward, formatOf, type Steps } from './forward.ts';
import { pack, unpack, type Bytes } from './pack.ts';
import { breathe, sum, sums } from './sum.ts';
import type { Reminder, SaveDoc, Stamp } from './types.ts';
import { Refusal } from './words.ts';

export type Block = [sha256: string, bytes: number];
export interface Shelf { name: string; size: number; blocks: Block[] }
/** Enough about a generation to list it and to know what it leans on, without opening it. */
export interface Row { gen: number; slot: string; id: string; format: number; savedAt: number; turn: number; reminder: Reminder; stamp: Stamp; /** of the body */ sum: string; size: number; /** what it would take with nothing shared */ whole: number; refs: Block[] }
export interface Cargo { row: Omit<Row, 'gen'>; body: Bytes; blocks: Map<string, Uint8Array> }
/** Say nothing if the game can play it, or one sentence for the player if it cannot. */
export type Validate = (game: unknown, doc: SaveDoc) => string | null | undefined | void;
/** What this build of the game knows how to read. */
export interface House { format: number; steps: Steps; limits: Limits; validateGame?: Validate }

/** Everything that could still change while we wait, copied. Runs to its end before anything else can. */
export interface Frozen { head: SaveDoc; doc: Bytes; shelves: [name: string, bytes: Bytes][]; /** the shelves were left out */ lean: boolean }
export function freeze(given: SaveDoc, house: House): Frozen {
  const { shelves, ...head } = check(given);
  if (head.stamp.format !== house.format) throw new Refusal('unsaveable', `stamp.format is ${head.stamp.format} and this build writes ${house.format}`);
  const doc = pack(head);
  if (doc.length > house.limits.body) throw new Refusal('unsaveable', `the document is ${doc.length} bytes`);
  const f: Frozen = { head: { ...head, game: null }, doc, shelves: Object.entries(shelves ?? {}).map(([name, s]) => [name, pack(s)]), lean: false };
  return f.shelves.reduce((n, [, b]) => n + b.length, 0) > house.limits.whole ? leaner(f) : f;
}
/** The same town without its checkpoints. They only save time. */
export const leaner = (f: Frozen): Frozen => ({ ...f, shelves: [], lean: true });

export async function build(f: Frozen): Promise<Cargo> {
  const blocks = new Map<string, Uint8Array>(), shelves: Shelf[] = [];
  let whole = 0;
  for (const [name, bytes] of f.shelves) {
    await breathe();
    const ends = cut(bytes), pieces = ends.map((end, i) => bytes.subarray(i ? ends[i - 1] : 0, end)), names = await sums(pieces);
    names.forEach((h, i) => { if (!blocks.has(h)) blocks.set(h, pieces[i]); });
    shelves.push({ name, size: bytes.length, blocks: names.map((h, i) => [h, pieces[i].length]) });
    whole += bytes.length;
  }
  const body = pack({ v: 1, doc: f.doc, shelves }), { game: _, ...head } = f.head;
  return { row: { ...head, format: head.stamp.format, sum: await sum(body), size: body.length, whole: whole + body.length, refs: [...blocks].map(([h, b]) => [h, b.length]) }, body, blocks };
}

/** A body with its lid off. Every size has been checked against every other. */
export interface Outline { doc: Uint8Array; shelves: Shelf[] }
export function outline(body: Uint8Array, limits: Limits): Outline {
  const odd = (why: string): Refusal => new Refusal('odd', why);
  const o = unpack(body);
  if (!isLoose(o) || o.v !== 1 || !(o.doc instanceof Uint8Array) || !Array.isArray(o.shelves)) throw odd('not a body');
  let whole = 0; const seen = new Set<string>(), sizes = new Map<string, number>();
  const shelves = o.shelves.map((s: unknown): Shelf => {
    if (!isLoose(s) || typeof s.name !== 'string' || s.name === '__proto__' || seen.has(s.name) || !Array.isArray(s.blocks)) throw odd('not a shelf');
    seen.add(s.name); let size = 0;
    const blocks = s.blocks.map((b: unknown): Block => {
      const [h, n] = Array.isArray(b) && b.length === 2 ? b as unknown[] : [];
      if (typeof h !== 'string' || !/^[0-9a-f]{64}$/.test(h) || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 1 << 20 || (sizes.get(h) ?? n) !== n) throw odd('not a block');
      sizes.set(h, n); size += n; return [h, n];
    });
    if (size !== s.size || (whole += size) > limits.whole) throw odd('shelves that do not add up');
    return { name: s.name, size, blocks };
  });
  return { doc: o.doc, shelves };
}
/** Each block an outline leans on, once, in the order it is first named. */
export const leansOn = (o: Outline): Block[] => [...new Map(o.shelves.flatMap(s => s.blocks))];

export interface Opened { doc: SaveDoc; /** shelves that could not be put back together */ lost: string[]; /** the format it was written in */ from: number; /** blocks that are not what their name says */ rotten: string[] }
/** Puts a document back together, brings it forward if it is old, and asks the game about it. Throws a Refusal. */
export async function open(o: Outline, blocks: ReadonlyMap<string, Uint8Array>, house: House): Promise<Opened> {
  const raw = unpack(o.doc), from = formatOf(raw);
  if (from > house.format) throw new Refusal('newer', `format ${from}`);
  const need = leansOn(o), here = need.filter(([h, n]) => blocks.get(h)?.length === n), names = await sums(here.map(([h]) => blocks.get(h)!));
  const sound = new Set(here.filter(([h], i) => names[i] === h).map(([h]) => h)), shelves: Loose = {}, lost: string[] = [];
  for (const s of o.shelves) {
    try {
      if (!s.blocks.every(([h]) => sound.has(h))) throw Error('a block is missing');
      const all = new Uint8Array(s.size); let at = 0;
      for (const [h, n] of s.blocks) { all.set(blocks.get(h)!, at); at += n; }
      shelves[s.name] = unpack(all);
    } catch { lost.push(s.name); }
  }
  if (o.shelves.length && isLoose(raw)) raw.shelves = shelves;
  const doc = check(bringForward(raw, house.format, house.steps));
  let word: unknown;
  try { word = house.validateGame?.(doc.game, doc); } catch (e) { throw new Refusal('odd', `validateGame: ${String(e)}`); }
  if (typeof word === 'string' && word) throw new Refusal('game', 'validateGame', word);
  if ((word as unknown) === false) throw new Refusal('odd', 'validateGame said no');
  return { doc, lost, from, rotten: need.filter(([h]) => !sound.has(h)).map(([h]) => h) };
}
