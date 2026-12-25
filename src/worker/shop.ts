// The model shop, out of the way of the picture. Pieces are cut here and
// handed over whole, so nothing stutters while a street is being built.
import type { Mesh } from '../render/kit.ts';
import { PIECES, type Options } from '../render/pieces/index.ts';

export interface Order { id: number; name: string; opt?: Options }
export type Made = { id: number; mesh: Mesh | null; ms: number };
export function make(o: Order): Made { const t = performance.now(), piece = PIECES[o.name]; return { id: o.id, mesh: piece ? piece(o.opt) : null, ms: performance.now() - t }; }
export const freight = (m: Mesh): ArrayBuffer[] => [m.position.buffer, m.normal.buffer, m.color.buffer, m.aux.buffer, m.uv.buffer, m.index.buffer] as ArrayBuffer[];

const here = globalThis as unknown as { WorkerGlobalScope?: unknown; onmessage: unknown; postMessage: (m: unknown, t?: Transferable[]) => void };
if (here.WorkerGlobalScope) here.onmessage = (e: MessageEvent<Order>) => { const m = make(e.data); here.postMessage(m, m.mesh ? freight(m.mesh) : []); };
