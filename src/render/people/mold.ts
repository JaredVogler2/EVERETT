// The shape of one person out of the shapes of everybody. A body is the mean
// of a town plus so much of each direction in which people differ; a face is
// that and the hundred features that make it somebody's own.
import { body, type Move } from './data.ts';
import { clamp } from './rig.ts';

export interface Shape { /** 0 a woman's, 1 a man's */ male: number; years: number; /** 0..1, ordinary .5 */ muscle: number; weight: number; african: number; asian: number; caucasian: number; /** -1..1 each, by name */ features: Readonly<Record<string, number>> }

const between = (x: number, stops: readonly (readonly [number, string])[]): [string, number][] => { let k = 0; while (k + 2 < stops.length && x > stops[k + 1][0]) k++; const t = clamp((x - stops[k][0]) / (stops[k + 1][0] - stops[k][0]), 0, 1); return ([[stops[k][1], 1 - t], [stops[k + 1][1], t]] as [string, number][]).filter(p => p[1] > 1e-6); };
/** MakeHuman counts age from a baby to ninety, with twenty-five in the middle. */
export const slider = (years: number): number => years <= 25 ? clamp((years - 1) / 48, 0, .5) : clamp(.5 + (years - 25) / 130, .5, 1);
let kindAt: Map<string, number> | null = null;
/** How much of each of the ninety-six kinds of people somebody is. */
export function kindsOf(s: Shape): Float32Array {
  const B = body(), at = kindAt ??= new Map(B.kinds.map((k, i) => [k, i])), w = new Float32Array(B.kinds.length), add = (n: string, x: number) => { const i = at.get(n); if (i === undefined) throw new Error('no kind ' + n); w[i] += x; };
  const age = between(slider(s.years), [[0, 'baby'], [.1875, 'child'], [.5, 'young'], [1, 'old']]), mus = between(s.muscle, [[0, 'minmuscle'], [.5, 'averagemuscle'], [1, 'maxmuscle']]), wei = between(s.weight, [[0, 'minweight'], [.5, 'averageweight'], [1, 'maxweight']]), all = s.african + s.asian + s.caucasian || 1;
  for (const [g, a] of [['female', 1 - s.male], ['male', s.male]] as const) if (a > 1e-6) for (const [y, b] of age) { for (const r of ['african', 'asian', 'caucasian'] as const) if (s[r]) add(`${r}-${g}-${y}`, a * b * s[r] / all); for (const [u, c] of mus) for (const [v, d] of wei) add(`universal-${g}-${y}-${u}-${v}`, a * b * c * d); }
  return w;
}
export const shove = (out: Float32Array | Float64Array, m: Move, k: number): void => { const { rows, by } = m, s = m.step * k; for (let i = 0, j = 0; i < rows.length; i++, j += 3) { const o = rows[i] * 3; out[o] += by[j] * s; out[o + 1] += by[j + 1] * s; out[o + 2] += by[j + 2] * s; } };

/** Rest places of every row, x y z, in metres about MakeHuman's own origin. */
export function mold(s: Shape): Float32Array {
  const B = body(), w = kindsOf(s), out = new Float32Array(B.rows * 3), K = w.length; for (let i = 0; i < K; i++) w[i] -= B.usual[i];
  for (const b of B.blocks) { const n = b.rows.length, p = Float32Array.from(b.mean); b.ways.forEach((q, c) => { let x = 0; for (let i = 0, o = c * K; i < K; i++, o++) x += b.mix[o] * w[i]; if (Math.abs(x) > 1e-12) for (let i = 0; i < p.length; i++) p[i] += q[i] * x; }); for (let i = 0; i < n; i++) { const r = b.rows[i] * 3; out[r] = p[i]; out[r + 1] = p[n + i]; out[r + 2] = p[n * 2 + i]; } }
  for (const [name, x] of Object.entries(s.features)) { if (!x) continue; const f = B.features.get(name); if (!f) throw new Error('no feature ' + name); const m = x < 0 ? f.less : f.more; if (m) shove(out, m, Math.abs(x)); }
  return out;
}

/** Where small faces fold back on large ones, a shared corner looks the way the large one does, and the small one is lit from behind. Such corners are turned until every face, or nearly every, is lit from its own side. */
export function upright(p: Float32Array, tri: ArrayLike<number>, N: Float32Array): Float32Array {
  for (let round = 0; round < 4; round++) { let left = 0; for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-9) continue; x /= l; y /= l; z /= l;
    const lit = ((N[a] + N[b] + N[c]) * x + (N[a + 1] + N[b + 1] + N[c + 1]) * y + (N[a + 2] + N[b + 2] + N[c + 2]) * z) / 3; if (lit > .1) continue; left++; const k = .22 - lit; for (const i of [a, b, c]) { const X = N[i] + x * k, Y = N[i + 1] + y * k, Z = N[i + 2] + z * k, m = Math.sqrt(X * X + Y * Y + Z * Z) || 1; N[i] = X / m; N[i + 1] = Y / m; N[i + 2] = Z / m; }
  } if (!left) break; }
  return N;
}
/** Smooth normals by row, from triangles given by row. */
export function normalsOf(p: Float32Array, tri: ArrayLike<number>, into = new Float32Array(p.length)): Float32Array {
  const touched: number[] = []; for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; into[a] += x; into[a + 1] += y; into[a + 2] += z; into[b] += x; into[b + 1] += y; into[b + 2] += z; into[c] += x; into[c + 1] += y; into[c + 2] += z; touched.push(a, b, c); }
  for (const i of touched) { const l = into[i] * into[i] + into[i + 1] * into[i + 1] + into[i + 2] * into[i + 2]; if (l > 0 && Math.abs(l - 1) > 1e-6) { const k = 1 / Math.sqrt(l); into[i] *= k; into[i + 1] *= k; into[i + 2] *= k; } }
  return into;
}
