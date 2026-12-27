// Trees for somewhere between the porch and the horizon. Every kind that has its
// picture taken (kinds.ts) is grown here once, by the same seed, and taken down
// as a list: a limb is two ends and two girths, a spray of leaves is where it
// is, which way it goes and what light it gets. The list is in such an order
// that the beginning of it is already the whole tree, only rougher. Whoever
// draws it (render/grove.ts) can stop wherever the tree is far enough away.
import { dice, specimen, taken } from '../pieces/grow.ts';
import { KINDS } from './kinds.ts';

export interface Nursery { /** Eight words to an item. */ items: Uint32Array; /** For every kind, where its list begins and how long it is. */ at: Uint32Array }
/** Meters in a full 16 bits: a place, a length, a width, a girth. grove.ts reads them back. */
export const FULL = { place: 32, long: 8, wide: 4, girth: 2 } as const;
type V3 = readonly [number, number, number];
const { abs, hypot, max, min, round } = Math, clamp = (v: number, a: number, b: number) => max(a, min(b, v));
const snorm = (v: number) => round(clamp(v, -1, 1) * 32767) & 0xffff, unorm = (v: number) => round(clamp(v, 0, 1) * 65535), pair = (a: number, b: number) => (a | b << 16) >>> 0, four = (a: number, b: number, c: number, d: number) => (a | b << 8 | c << 16 | d << 24) >>> 0;
const flat = (v: V3): readonly [number, number] => { const l = abs(v[0]) + abs(v[1]) + abs(v[2]) || 1, x = v[0] / l, y = v[1] / l; return v[2] >= 0 ? [x, y] : [(1 - abs(y)) * (x < 0 ? -1 : 1), (1 - abs(x)) * (y < 0 ? -1 : 1)]; };
const way = (v: V3) => { const [x, y] = flat(v); return pair(snorm(x), snorm(y)); };

function listed(kind: number): number[][] {
  const limbs: number[] = taken.limbs = [], m = specimen(KINDS[kind].opt); taken.limbs = null; const roll = dice(kind * 77 + 5), out: { rank: number; words: number[] }[] = [];
  const P = m.position, wood: { r: number; words: number[] }[] = []; let along = 0;
  for (let i = 0; i < limbs.length; i += 12) {
    const a: V3 = [limbs[i], limbs[i + 1], limbs[i + 2]], b: V3 = [limbs[i + 3], limbs[i + 4], limbs[i + 5]], [ra, rb, da, db, id, c] = limbs.slice(i + 6, i + 12), l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l < .01) continue;
    if (i && limbs[i - 9] === a[0] && limbs[i - 8] === a[1] && limbs[i - 7] === a[2]) along = (along + l) % 4; else along = 0; // so that the bark goes on where the last piece ended
    wood.push({ r: max(ra, rb), words: [pair(snorm(a[0] / FULL.place), snorm(a[1] / FULL.place)), pair(snorm(a[2] / FULL.place), unorm(l / FULL.long)), way([(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]), pair(unorm(ra / FULL.girth), unorm(rb / FULL.girth)), pair(0, unorm(((along - l + 8) % 4) / 4)), four((c >> 16) & 255, (c >> 8) & 255, c & 255, id), four(round(da * 255), round(db * 255), Math.floor(roll() * 256), 255), 1 << 15] });
  }
  wood.sort((a, b) => b.r - a.r).forEach((w, i) => out.push({ rank: ((i + .5) / wood.length) ** (KINDS[kind].name === 'pine' ? 1.15 : 2.1) * .94, words: w.words }));
  const I = m.index, Q = m.edge!, M = m.more!, eighth = (v: number) => round(clamp(v, 0, 1) * 8);
  for (let t = 0; t < I.length; t += 6) {
    // Four corners, as Kit.spray makes them: two at the foot and two at the tip.
    const a = I[t], b = I[t + 1], e = I[t + 2], d = I[t + 5], mid = (p: number, q: number): V3 => [(P[p * 3] + P[q * 3]) / 2, (P[p * 3 + 1] + P[q * 3 + 1]) / 2, (P[p * 3 + 2] + P[q * 3 + 2]) / 2], foot = mid(a, b), tip = mid(d, e), go: V3 = [tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2]], long = hypot(...go) || 1e-3, over: V3 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], wide = hypot(...over) || 1e-3, [ox, oy] = flat([m.normal[a * 4] / 127, m.normal[a * 4 + 1] / 127, m.normal[a * 4 + 2] / 127]), byte = (v: number) => round(clamp(v, -1, 1) * 127) & 255;
    out.push({ rank: roll(), words: [pair(snorm(foot[0] / FULL.place), snorm(foot[1] / FULL.place)), pair(snorm(foot[2] / FULL.place), unorm(long / FULL.long)), way([go[0] / long, go[1] / long, go[2] / long]), way([over[0] / wide, over[1] / wide, over[2] / wide]), pair(byte(ox) | byte(oy) << 8, unorm(wide / FULL.wide)), four(m.color[a * 4], m.color[a * 4 + 1], m.color[a * 4 + 2], m.aux[a * 4]), four(m.color[a * 4 + 3], m.color[d * 4 + 3], M[a * 4 + 1], m.aux[a * 4 + 3]),
      ((m.aux[a * 4 + 2] >> 1) | (m.aux[d * 4 + 2] >> 1) << 7 | (Q[a * 4 + 3] ? 1 << 14 : 0) | eighth(m.uv[a * 2]) << 16 | eighth(m.uv[b * 2]) << 20 | eighth(m.uv[a * 2 + 1]) << 24 | eighth(m.uv[d * 2 + 1]) << 28) >>> 0] });
  }
  return out.sort((a, b) => a.rank - b.rank).map(o => o.words);
}
/** All of them. A stretch of wood has no place here: nobody ever comes near one. */
export function nursery(): Nursery {
  const all = KINDS.map((k, i) => k.name === 'stand' ? [] : listed(i)), at = new Uint32Array(KINDS.length * 2), items = new Uint32Array(all.reduce((n, l) => n + l.length, 0) * 8); let n = 0;
  all.forEach((l, i) => { at[i * 2] = n; at[i * 2 + 1] = l.length; for (const w of l) { items.set(w, n * 8); n++; } }); return { items, at };
}
