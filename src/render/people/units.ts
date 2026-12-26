// The movements of a face as one table for the graphics card: a line of texels
// per movement, one texel per point that any of them moves. The modeller only
// needs to know which point is which; the picture itself is made on the page.
import { body, type Stock } from './data.ts';
import { normalsOf, mold } from './mold.ts';

export const WIDE = 1024;
export interface UnitMap { /** row of the body to place in the table, or 65535 */ at: Uint16Array; rows: Uint16Array; lines: number }
let map: UnitMap | null = null;
export function unitMap(): UnitMap {
  if (map) return map; const B = body(), on = new Uint8Array(B.rows); for (const u of B.units) for (const r of u.rows) if (r < B.skin) on[r] = 1; const at = new Uint16Array(B.rows).fill(65535), rows: number[] = []; for (let r = 0; r < B.skin; r++) if (on[r]) { at[r] = rows.length; rows.push(r); } return map = { at, rows: Uint16Array.from(rows), lines: Math.ceil(rows.length / WIDE) };
}
export const PLAIN = { male: .5, years: 25, muscle: .5, weight: .5, african: 1, asian: 1, caucasian: 1, features: {} } as const;

/** Four bytes a texel. For each movement first where points go (in its own steps, 128 is nowhere), then how their outward direction turns (128 is not at all, 1/127 of a right angle or so a step). */
export function unitTable(): { data: Uint8Array; width: number; height: number; steps: Float32Array; lines: number } {
  const B: Stock = body(), M = unitMap(), n = B.units.length, width = WIDE, height = n * M.lines * 2, data = new Uint8Array(width * height * 4).fill(128), rest = mold(PLAIN), tri = headTri(), N0 = normalsOf(rest, tri), p = new Float32Array(rest.length), N = new Float32Array(rest.length);
  B.units.forEach((u, k) => {
    p.set(rest); for (let i = 0; i < u.rows.length; i++) { const r = u.rows[i]; for (let c = 0; c < 3; c++) p[r * 3 + c] += u.by[i * 3 + c] * u.step; const at = M.at[r]; if (at === 65535) continue; const o = ((k * M.lines * 2 + (at / width | 0)) * width + at % width) * 4; for (let c = 0; c < 3; c++) data[o + c] = 128 + u.by[i * 3 + c]; }
    N.fill(0); normalsOf(p, tri, N); for (let q = 0; q < M.rows.length; q++) { const r = M.rows[q], o = ((k * M.lines * 2 + M.lines + (q / width | 0)) * width + q % width) * 4; for (let c = 0; c < 3; c++) data[o + c] = Math.max(1, Math.min(255, Math.round(128 + (N[r * 3 + c] - N0[r * 3 + c]) * 100))); }
  });
  return { data, width, height, steps: Float32Array.from(B.units, u => u.step), lines: M.lines };
}
let near: Uint16Array | null = null;
/** Triangles of the whole near figure, by row. */
export function nearTri(): Uint16Array { if (near) return near; const B = body(); return near = Uint16Array.from(B.tri[0], c => B.corner[c]); }
let head: Uint16Array | null = null;
function headTri(): Uint16Array { if (head) return head; const B = body(), all = nearTri(), e = B.levels[0], from = e[B.zones.indexOf('teethU') - 1], a = all.subarray(0, e[B.zones.indexOf('neck')]), b = all.subarray(from, all.length); head = new Uint16Array(a.length + b.length); head.set(a); head.set(b, a.length); return head; }
