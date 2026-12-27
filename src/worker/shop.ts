// The model shop, out of the way of the picture. Pieces are cut here and
// handed over whole, so nothing stutters while a street is being built.
import { patchesOf } from '../render/bounce/patches.ts';
import { careOf } from '../render/care.ts';
import { combed, usually, type Mesh } from '../render/kit.ts';
import { lay, sculpt, type Sculpted, type SculptOptions } from '../render/people/sculpt.ts';
import { PIECES, type Options } from '../render/pieces/index.ts';
import { sliced } from '../render/slices.ts';

export interface Order { id: number; name: string; opt?: Options; /** It will stand somewhere, and light will come back off it. */ flat?: boolean; /** Not a thing: a person. Their dice stay behind, because functions cannot be posted. */ person?: SculptOptions; /** Files that people are made of, for a shop that has not seen them yet. */ files?: ReadonlyMap<string, Uint8Array> }
export type Made = { id: number; mesh: Mesh | null; body?: Sculpted; ms: number };
export function make(o: Order): Made { const t = performance.now(); if (o.files) for (const [path, b] of o.files) lay(path, b); if (o.person) { const body = sculpt(o.person), { rnd: _, ...who } = body.who; return { id: o.id, mesh: null, body: { ...body, who: who as Sculpted['who'] }, ms: performance.now() - t }; } const piece = PIECES[o.name]; usually(...careOf(o.name, o.opt)); const mesh = piece ? sliced(combed(piece(o.opt))) : null; if (mesh && o.flat) mesh.flat = patchesOf(mesh); return { id: o.id, mesh, ms: performance.now() - t }; }
export const freight = (m: Mesh): ArrayBuffer[] => [m.position.buffer, m.normal.buffer, m.color.buffer, m.aux.buffer, m.uv.buffer, m.index.buffer, ...(m.edge ? [m.edge.buffer] : []), ...(m.more ? [m.more.buffer] : []), ...(m.bed ? [m.bed.data.buffer] : []), ...(m.trees ? [m.trees.buffer] : []), ...(m.nursery ? [m.nursery.items.buffer, m.nursery.at.buffer] : []), ...(m.slices ? [m.slices.buffer] : []), ...(m.flat ? [m.flat.p.buffer, m.flat.e.buffer, m.flat.c.buffer] : [])] as ArrayBuffer[];

const limbs = (b: Sculpted): ArrayBuffer[] => Object.values(b.lump).filter((v): v is Float32Array => ArrayBuffer.isView(v)).map(v => v.buffer as ArrayBuffer);
const here = globalThis as unknown as { WorkerGlobalScope?: unknown; onmessage: unknown; postMessage: (m: unknown, t?: Transferable[]) => void };
if (here.WorkerGlobalScope) here.onmessage = (e: MessageEvent<Order>) => { const m = make(e.data); here.postMessage(m, m.mesh ? freight(m.mesh) : m.body ? limbs(m.body) : []); };
