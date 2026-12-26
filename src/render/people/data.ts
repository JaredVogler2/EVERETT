// Where people come from: a few boxes of numbers that tools/people makes out
// of MakeHuman's CC0 people, clothes and hair (see docs/PEOPLE.md). Everything
// is fetched through one function here, once, when somebody first needs it.
import { B } from './bones.ts';
import { unbox, type Rows } from './inflate.ts';
import type { Locks } from './locks.ts';

/** Files a page carries inside itself: path to address. The all-in-one page fills this; otherwise files lie next to the page. */
export const carried: Record<string, string> = {};
export const fileAt = (path: string): string => carried[path] ?? new URL(path, typeof document === 'undefined' ? location.href : document.baseURI).href;

const bytes = new Map<string, Uint8Array>(), coming = new Map<string, Promise<void>>();
/** Outside a browser (tests, tools) the files are simply read from disk. */
const disk = (() => { const p = (globalThis as { process?: { getBuiltinModule?: (n: string) => unknown; versions?: { node?: string } } }).process; if (typeof document !== 'undefined' || !p?.versions?.node || !p.getBuiltinModule) return null; const fs = p.getBuiltinModule('node:fs') as { readFileSync(f: URL): Uint8Array; existsSync(f: URL): boolean }, root = ['..', '..', '..', 'public', ''].join('/'); return (path: string): Uint8Array | null => { const f = new URL(root + path, import.meta.url); return fs.existsSync(f) ? new Uint8Array(fs.readFileSync(f)) : null; }; })();

export const has = (path: string): boolean => { if (bytes.has(path)) return true; const b = disk?.(path); if (b) bytes.set(path, b); return !!b; };
export const raw = (path: string): Uint8Array => { if (!has(path)) throw new Error('not here yet: ' + path); return bytes.get(path)!; };
/** Somebody else has already fetched it. */
export const lay = (path: string, b: Uint8Array): void => { if (!bytes.has(path)) bytes.set(path, b); };
/** Have these here. Asking twice is free, and a fetch that failed is tried again the next time. */
export async function bring(paths: readonly string[]): Promise<void> { await Promise.all(paths.map(p => { if (has(p)) return; let j = coming.get(p); if (!j) coming.set(p, j = fetch(fileAt(p)).then(async r => { if (!r.ok) throw new Error(`${p}: ${r.status}`); lay(p, new Uint8Array(await r.arrayBuffer())); }).finally(() => coming.delete(p))); return j; })); }

/** Everything that has been asked for is here, or has failed. */
export async function settled(): Promise<void> { while (coming.size) await Promise.allSettled([...coming.values()]); }

const FILES = 'people/';
export const BODY = FILES + 'body.bin', OWNFILE = FILES + 'own.bin';
/** The distances in a garment's `off` are counted in this many metres. */
export const CLOTH = 1.5e-4;
export const wearFile = (name: string): string => `${FILES}wear/${name}.bin`, hairFile = (name: string): string => `${FILES}hair/${name}.bin`;

// ------------------------------------------------------------------ the body
/** One change of shape, only where it does something. by: x y z per row in units of `step` metres. */
export interface Move { step: number; rows: Uint16Array; by: Int8Array }
interface Block { rows: Uint16Array; /** x… y… z…, metres */ mean: Float32Array; ways: (Int8Array | Int16Array)[]; /** ways by kinds */ mix: Float32Array }
export interface Stock {
  /** Rows of a person: points (the first `skin` of them drawn), then joints. */ rows: number; points: number; skin: number; joints: readonly string[]; jointAt: Record<string, number>;
  /** How many points and corners each distance uses. */ ends: readonly number[]; cEnds: readonly number[];
  kinds: readonly string[]; usual: Float32Array; blocks: Block[]; /** which block a row is in: 0 the head, 1 the rest */ block: Uint8Array;
  features: Map<string, { less: Move | null; more: Move | null }>; units: (Move & { name: string })[]; unitAt: Record<string, number>;
  /** four per point of skin */ bone: Uint8Array; share: Uint8Array;
  corner: Uint16Array; u: Uint16Array; v: Uint16Array; tri: Uint16Array[]; levels: readonly (readonly number[])[]; zones: readonly string[];
  hull: Uint16Array; skirt: Uint16Array; head: Uint16Array; /** the points clothes are tied to, in the order a garment lists what it covers */ pts: Uint16Array; /** row to place in pts, or -1 */ ptOf: Int16Array;
}
type Note = { grain: number; zones: string[]; joints: string[]; points: number; skin: number; ends: number[]; cEnds: number[]; kinds: string[]; units: [string, number, number][]; features: [string, [number, number] | null, [number, number] | null][]; blocks: { rows: number; wide: number[] }[]; levels: number[][] };

let stock: Stock | null = null;
export function body(): Stock {
  if (stock) return stock; const { note: n, rows: R } = unbox<Note>(raw(BODY)), total = n.points + n.joints.length, block = R.block as Uint8Array, members: number[][] = [[], []], at = new Uint16Array(total); for (let r = 0; r < total; r++) { at[r] = members[block[r]].length; members[block[r]].push(r); }
  const up: Uint16Array[] = [], blocks = n.blocks.map((b, h): Block => {
    const back = R['before' + h] as Uint16Array, m = b.rows, par = new Uint16Array(m); for (let i = 0; i < m; i++) par[i] = i - back[i]; up.push(par);
    // Everything was written as what is new against a neighbour.
    const undo = (a: Rows): void => { for (let c = 0; c < 3; c++) for (let i = 1, o = c * m + 1, q = c * m; i < m; i++, o++) a[o] += a[q + par[i]]; }, mean16 = R['mean' + h] as Int16Array; undo(mean16); const mean = new Float32Array(m * 3); for (let i = 0; i < mean.length; i++) mean[i] = mean16[i] * n.grain * 2.5;
    const ways = b.wide.map((_, k) => { const w = R[`way${h}_${k}`] as Int8Array | Int16Array; undo(w); return w; }); return { rows: Uint16Array.from(members[h]), mean, ways, mix: R['mix' + h] as Float32Array };
  });
  const seen = new Int32Array(total).fill(-1); let stamp = 0; const moves = (list: { big: number; n: number }[], name: string): Move[] => { const gap = R[name + 'Row'] as Uint16Array, by = R[name + 'By'] as Int8Array, all = gap.length, last = new Int32Array(total); let o = 0; return list.map(({ big, n: count }) => { stamp++; const rows = new Uint16Array(count), d = new Int8Array(count * 3); let was = -1; for (let i = 0; i < count; i++, o++) { const r = was = was + 1 + gap[o], h = block[r], p = members[h][up[h][at[r]]], j = r !== p && seen[p] === stamp ? last[p] : -1; rows[i] = r; seen[r] = stamp; last[r] = i; for (let c = 0; c < 3; c++) d[i * 3 + c] = by[c * all + o] + (j < 0 ? 0 : d[j * 3 + c]); } return { step: big / 127, rows, by: d }; }); };
  const halves = n.features.flatMap(f => [f[1], f[2]]).filter(x => x !== null), fm = moves(halves.map(([big, c]) => ({ big, n: c })), 'feature'), features = new Map<string, { less: Move | null; more: Move | null }>(); let k = 0; for (const [name, a, b] of n.features) features.set(name, { less: a ? fm[k++] : null, more: b ? fm[k++] : null });
  const units = moves(n.units.map(([, big, c]) => ({ big, n: c })), 'unit').map((m, i) => ({ ...m, name: n.units[i][0] })), weave = (a: Uint8Array): Uint8Array => { const c = a.length / 4, o = new Uint8Array(a.length); for (let i = 0; i < c; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[j * c + i]; return o; }, pts = R.pts as Uint16Array, ptOf = new Int16Array(total).fill(-1); pts.forEach((r, i) => { ptOf[r] = i; });
  return stock = { rows: total, points: n.points, skin: n.skin, joints: n.joints, jointAt: Object.fromEntries(n.joints.map((j, i) => [j, n.points + i])), ends: n.ends, cEnds: n.cEnds, kinds: n.kinds, usual: R.usual as Float32Array, blocks, block, features, units, unitAt: Object.fromEntries(units.map((u, i) => [u.name, i])), bone: weave(R.bone as Uint8Array), share: weave(R.share as Uint8Array), corner: R.corner as Uint16Array, u: R.u as Uint16Array, v: R.v as Uint16Array, tri: [R.tri0, R.tri1, R.tri2] as Uint16Array[], levels: n.levels, zones: n.zones, hull: R.hull as Uint16Array, skirt: R.skirt as Uint16Array, head: R.head as Uint16Array, pts, ptOf };
}

// --------------------------------------------------------------- what they wear
export interface Garment {
  name: string; /** near, middle, far */ points: readonly number[]; corners: readonly number[]; n: number; /** how much of the texture a metre of cloth takes */ texel: number; air: number; head: boolean; feet: boolean; bag: boolean; over: boolean; skirt: boolean;
  /** Per point: three rows of the body and shares of the second and third; how far out and what else, in CLOTH; four joints. */ tie: Uint16Array; share: Uint8Array; off: Int16Array; bone: Uint8Array; part: Uint8Array;
  corner: Uint16Array; u: Uint16Array; v: Uint16Array; tri: Uint16Array[];
  /** Per point of `pts`: how far out it lies there (0.4 mm, 255 not at all) and how far that is from its edge (2 mm). */ deep: Uint8Array; edge: Uint8Array;
  /** Per point: 255 where a collar is turned down over the rest. */ fall: Uint8Array | null;
}
const closet = new Map<string, Garment>(), fine = (a: Uint16Array): Uint16Array => a.map(x => Math.round(x * 8191 / 2047));
export function garment(name: string): Garment {
  const old = closet.get(name); if (old) return old; const { note: m, rows: R } = unbox<{ points: number[]; corners: number[]; texel: number; air: number; head?: 1; feet?: 1; bag?: 1; over?: 1; skirt?: 1 }>(raw(wearFile(name))), n = m.points[0], weave = <T extends Rows>(a: T, k: number, o: T): T => { for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) o[i * k + j] = a[j * n + i]; return o; };
  const g: Garment = { name, points: m.points, corners: m.corners, n, texel: m.texel, air: m.air, head: !!m.head, feet: !!m.feet, bag: !!m.bag, over: !!m.over, skirt: !!m.skirt, tie: weave(R.tie as Uint16Array, 3, new Uint16Array(n * 3)), share: weave(R.share as Uint8Array, 2, new Uint8Array(n * 2)), off: weave(R.off as Int16Array, 4, new Int16Array(n * 4)), bone: weave(R.bone as Uint8Array, 4, new Uint8Array(n * 4)), part: weave(R.part as Uint8Array, 4, new Uint8Array(n * 4)), corner: R.corner as Uint16Array, u: fine(R.u as Uint16Array), v: fine(R.v as Uint16Array), tri: [R.tri0, R.tri1, R.tri2] as Uint16Array[], deep: R.deep as Uint8Array, edge: R.edge as Uint8Array, fall: (R.fall as Uint8Array | undefined) ?? null };
  /* What sits on a head goes with the head and with nothing else, whatever part of the body it was cut next to: only the ends of a knot swing. */
  if (g.head) for (let i = 0; i < n * 4; i += 4) { let swing = 0; for (let e = 0; e < 4; e++) if (g.bone[i + e] === B.tail || g.bone[i + e] === B.tail2) swing += g.part[i + e]; else g.part[i + e] = 0; let e = 0; while (e < 3 && g.part[i + e]) e++; g.bone[i + e] = B.head; g.part[i + e] = 255 - swing; }
  closet.set(name, g); return g;
}

// ------------------------------------------------------------------------ hair
const styles = new Map<string, Locks>();
export function hairStyle(name: string): Locks { let l = styles.get(name); if (!l) styles.set(name, l = unbox<object>(raw(hairFile(name))).rows as unknown as Locks); return l; }
