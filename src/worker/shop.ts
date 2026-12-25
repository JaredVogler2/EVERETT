// The model shop, out of the way of the picture. Pieces are cut here and
// handed over whole, so nothing stutters while a street is being built.
import type { Mesh } from '../render/kit.ts';
import { sculpt, type Sculpted, type SculptOptions } from '../render/people/sculpt.ts';
import { PIECES, type Options } from '../render/pieces/index.ts';

export interface Order { id: number; name: string; opt?: Options; /** Not a thing: a person. Their dice stay behind, because functions cannot be posted. */ person?: SculptOptions }
export type Made = { id: number; mesh: Mesh | null; body?: Sculpted; ms: number };
export function make(o: Order): Made { const t = performance.now(); if (o.person) { const body = sculpt(o.person), { rnd: _, ...who } = body.who; return { id: o.id, mesh: null, body: { ...body, who: who as Sculpted['who'] }, ms: performance.now() - t }; } const piece = PIECES[o.name]; return { id: o.id, mesh: piece ? piece(o.opt) : null, ms: performance.now() - t }; }
export const freight = (m: Mesh): ArrayBuffer[] => [m.position.buffer, m.normal.buffer, m.color.buffer, m.aux.buffer, m.uv.buffer, m.index.buffer] as ArrayBuffer[];

const limbs = (b: Sculpted): ArrayBuffer[] => Object.values(b.lump).filter((v): v is Float32Array => ArrayBuffer.isView(v)).map(v => v.buffer as ArrayBuffer);
const here = globalThis as unknown as { WorkerGlobalScope?: unknown; onmessage: unknown; postMessage: (m: unknown, t?: Transferable[]) => void };
if (here.WorkerGlobalScope) here.onmessage = (e: MessageEvent<Order>) => { const m = make(e.data); here.postMessage(m, m.mesh ? freight(m.mesh) : m.body ? limbs(m.body) : []); };
