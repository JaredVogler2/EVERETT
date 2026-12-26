// The ground between and behind everything anybody built. Big squares where it
// is flat and small ones where the water comes to an edge, laid so that no two
// neighbors ever leave a crack between them.
import { M, type Mesh } from '../kit.ts';
import { bar, cover, creekIn, height, noise, reachAt } from './chart.ts';

const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How far a place is from anywhere a person ever stands: the two waterfronts, the hill, and the water between. */
export const away = (x: number, z: number): number => Math.hypot(Math.max(0, Math.abs(x) - 300), Math.max(0, Math.abs(z) - 52));

/** Where the town lies on ground of its own, and what is under it need not be shown. x0, x1, z0, z1. */
const BUILT = [[150, 432, -56.5, 56.5], [246, 430, -150, 150], [-324, -150, -56.5, 41.5]] as const;
const built = (x: number, z: number, in_ = 0) => BUILT.some(([a, b, c, d]) => x > a + in_ && x < b - in_ && z > c + in_ && z < d - in_);
/** How tall the grass stands. Tallest along the creeks, where the tide feeds it, and hardly to your knee in the middle. */
export const tall = (x: number, z: number, h: number): number => { const edge = creekIn(x - 5, z - 5, 10) > .12 ? 1 : 0, r = reachAt(x, z); if (!r || bar(x, z) > -3) return 0; const near = ease(.75, .3, h); return (.62 + .34 * noise(x * .05, z * .05) + .62 * edge) * ease(.02, .22, h) * near; };
/** Far enough off, a marsh is a mat with the tops of the grass for a surface. This is how much of one. */
const mat = (d: number) => ease(150, 260, d);
/** The ground, or from a distance whatever stands on it. */
function top(x: number, z: number): number { let h = height(x, z); const m = mat(away(x, z)); if (m > 0 && h > .05 && h < 1.2) h += m * tall(x, z, h) * .92; if (built(x, z, 3.5)) return Math.min(h, 1.3); if (built(x, z, -5)) return Math.min(h, 2.04); return h; }

const UNIT = 2, N = 1344, HALF = N * UNIT / 2, ROOT = 64;
/** Squares that are wanted, by corner; each says how many units across it is. */
function squares(fine: number): Map<number, number> {
  const all = new Map<number, number>(), key = (i: number, j: number) => i * 4096 + j;
  const wanted = (i: number, j: number, n: number): boolean => {
    const s = n * UNIT, x = i * UNIT - HALF, z = j * UNIT - HALF, d = away(x + s / 2, z + s / 2) - s * .7, least = Math.max(2, Math.max(0, d) * .017 / fine); if (s <= least || n === 1) return false; if (s > 64 && d < 900) return true;
    if (creekIn(x, z, s) > .14 && s > least) return true;
    const h: number[] = []; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) h.push(top(x + a * s / 2, z + b * s / 2)); let wet = false, land = false; for (const v of h) if (v > 0) land = true; else wet = true; if (wet && land) return true; if (!land) return s > 32 && h.some(v => v > -5);
    const tol = .045 + Math.max(0, d) * .0009 / fine; return Math.abs(h[4] - (h[0] + h[2] + h[6] + h[8]) / 4) > tol || Math.abs(h[1] - (h[0] + h[2]) / 2) > tol || Math.abs(h[3] - (h[0] + h[6]) / 2) > tol || Math.abs(h[5] - (h[2] + h[8]) / 2) > tol || Math.abs(h[7] - (h[6] + h[8]) / 2) > tol;
  };
  const cut = (i: number, j: number, n: number) => { if (wanted(i, j, n)) { const m = n / 2; cut(i, j, m); cut(i + m, j, m); cut(i, j + m, m); cut(i + m, j + m, m); } else all.set(key(i, j), n); };
  for (let j = 0; j < N; j += ROOT) for (let i = 0; i < N; i += ROOT) cut(i, j, ROOT);
  // No square may lie next to one less than half its size.
  const at = (i: number, j: number): [number, number, number] | null => { if (i < 0 || j < 0 || i >= N || j >= N) return null; for (let n = 1; n <= ROOT; n *= 2) { const a = i - i % n, b = j - j % n; if (all.get(key(a, b)) === n) return [a, b, n]; } return null; };
  const todo = [...all.keys()]; while (todo.length) { const k = todo.pop()!, n = all.get(k); if (!n) continue; const i = Math.floor(k / 4096), j = k % 4096; for (const [a, b] of [[i - 1, j], [i + n, j], [i, j - 1], [i, j + n]]) { const o = at(a, b); if (o && o[2] > n * 2) { const [p, q, m] = o, h = m / 2; all.delete(key(p, q)); for (const [u, v] of [[p, q], [p + h, q], [p, q + h], [p + h, q + h]]) { all.set(key(u, v), h); todo.push(key(u, v)); } todo.push(k); } } }
  return all;
}
const rgb = (c: number): [number, number, number] => [c >> 16 & 255, c >> 8 & 255, c & 255], blend = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const MUD = rgb(0x4b4135), WET = rgb(0x383129), FLOOR = rgb(0x6d6540), RUSH = rgb(0x6f684c), TOPS = rgb(0x9d935c), DRY = rgb(0x6f6b46), SHADE = rgb(0x4c4a33), SAND = rgb(0xb9a883), DAMP = rgb(0x85765b);

/** All of it, as one shape. `fine` under 1 is for phones. */
export function lay(fine = 1): Mesh {
  const all = squares(fine), has = (i: number, j: number, n: number) => all.get(i * 4096 + j) === n;
  const id = new Map<number, number>(), X: number[] = [], Z: number[] = [], S: number[] = [], index: number[] = [], v = (i: number, j: number, n: number): number => { const k = i * 4096 + j; let q = id.get(k); if (q === undefined) { id.set(k, q = X.length); X.push(i * UNIT - HALF); Z.push(j * UNIT - HALF); S.push(n); } else if (n < S[q]) S[q] = n; return q; };
  const cells: [number, number, number][] = [];
  for (const [k, n] of all) { const i = Math.floor(k / 4096), j = k % 4096, x = i * UNIT - HALF, z = j * UNIT - HALF, s = n * UNIT; if (BUILT.some(([a, b, c, d]) => x > a + 4 && x + s < b - 4 && z > c + 4 && z + s < d - 4)) continue; if (Math.max(top(x, z), top(x + s, z), top(x, z + s), top(x + s, z + s), top(x + s / 2, z + s / 2)) < -.45 && creekIn(x, z, s) === 0) continue; cells.push([i, j, n]); }
  for (const [i, j, n] of cells) {
    const a = v(i, j, n), b = v(i + n, j, n), c = v(i + n, j + n, n), d = v(i, j + n, n), h = n / 2, fineN = n > 1 && (has(i, j - h, h) || has(i + h, j - h, h)), fineE = n > 1 && (has(i + n, j, h) || has(i + n, j + h, h)), fineS = n > 1 && (has(i, j + n, h) || has(i + h, j + n, h)), fineW = n > 1 && (has(i - h, j, h) || has(i - h, j + h, h));
    if (!fineN && !fineE && !fineS && !fineW) { const m = top((X[a] + X[c]) / 2, (Z[a] + Z[c]) / 2), p = Math.abs(top(X[a], Z[a]) + top(X[c], Z[c]) - 2 * m), q = Math.abs(top(X[b], Z[b]) + top(X[d], Z[d]) - 2 * m); if (p <= q) index.push(a, c, b, a, d, c); else index.push(a, d, b, b, d, c); continue; }
    const ring = [a]; if (fineW) ring.push(v(i, j + h, h)); ring.push(d); if (fineS) ring.push(v(i + h, j + n, h)); ring.push(c); if (fineE) ring.push(v(i + n, j + h, h)); ring.push(b); if (fineN) ring.push(v(i + h, j, h)); const o = v(i + h, j + h, h); for (let q = 0; q < ring.length; q++) index.push(o, ring[q], ring[(q + 1) % ring.length]);
  }
  const count = X.length, position = new Float32Array(count * 3), normal = new Int8Array(count * 4), color = new Uint8Array(count * 4), aux = new Uint8Array(count * 4), uv = new Float32Array(count * 2), edge = new Int16Array(count * 4), more = new Uint8Array(count * 4);
  for (let q = 0; q < count; q++) {
    let x = X[q], z = Z[q], h = top(x, z); const s = S[q] * UNIT, e = Math.max(.6, s * .4);
    // A corner that is nearly at the waterline is moved onto it, so that the line runs smooth whatever the squares are doing.
    let gx = (top(x + e, z) - top(x - e, z)) / (2 * e), gz = (top(x, z + e) - top(x, z - e)) / (2 * e); const g2 = gx * gx + gz * gz, want = .04; if (g2 > 1e-4) { const l = -(h - want) / g2, far = Math.abs(l) * Math.sqrt(g2); if (far < s * .46) { x += gx * l; z += gz * l; h = top(x, z); gx = (top(x + e, z) - top(x - e, z)) / (2 * e); gz = (top(x, z + e) - top(x, z - e)) / (2 * e); } }
    const y = Math.max(h, -3), n = Math.hypot(gx, 1, gz); position.set([x, y, z], q * 3); normal.set([-gx / n * 127, 127 / n, -gz / n * 127, 0], q * 4); uv.set([x, -z], q * 2);
    const d = away(x, z), bare = height(x, z), sand = bar(x, z) > -3, grown = sand ? 0 : cover(bare), dry = ease(.85, 1.7, bare), m = mat(d) * (1 - dry), dim = clamp(ease(-.75, .5, bare) * .5 + .5), slow = noise(x * .023 + 9, z * .023), quick = noise(x * .13, z * .13 + 5);
    let c = blend(WET, MUD, ease(-.5, .1, bare)); c = blend(c, blend(FLOOR, RUSH, ease(.5, .8, bare)), grown); c = blend(c, blend(TOPS, rgb(0x83874f), slow), grown * m); c = blend(c, blend(DRY, SHADE, .7 * ease(3, 14, d) * slow), dry); if (sand) c = blend(DAMP, SAND, ease(.0, .2, bare)); const f = .88 + .24 * quick; color.set([c[0] * f, c[1] * f, c[2] * f, 255 * dim].map(u => clamp(Math.round(u), 0, 255)), q * 4);
    aux.set([M.ground + 16 * (sand ? 3 : 11), 0, 0, 255], q * 4); more.set([sand ? 0 : 255 * clamp(1 - Math.max(grown, dry)), 128, Math.round(60 * (1 - dry)), Math.round(255 * grown * m)], q * 4);
  }
  return { position, normal, color, aux, uv, edge, more, index: Uint32Array.from(index), anchors: {}, lights: [], floors: [], solids: [], zones: [], marks: {} };
}
