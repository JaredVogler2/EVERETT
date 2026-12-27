// What may stand in a room, and what may not.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { Kit } from '../src/render/kit.ts';
import { forest } from '../src/render/land/forest.ts';
import { KINDS, STRIDE } from '../src/render/land/kinds.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { homeAt, idOf, LAYOUT, type Area } from '../src/play/layout.ts';

type V = [number, number, number]; interface Room { name: string; mid: V; half: V }
const AFLOAT = new Set<Area>(['ferry', 'launch', 'bus', 'row', 'under', 'freight', 'home', 'room']);
/** The size of a room is the size of its zone and a wall. */
const room = (name: string, piece: string, at: readonly [number, number, number]): Room => { const z = PIECES[piece]({ n: 0, bank: name })!.zones[0]; return { name, mid: [at[0] + z.x, at[1] + (z.y0 + z.y1) / 2, at[2] + z.z], half: [z.w / 2 + .2, (z.y1 - z.y0) / 2 + .1, z.d / 2 + .2] }; };
const ROOMS = [...['riseMid', 'frontNorth', 'frontSouth', 'marshRow', 'workshopRow'].map(b => room(b, 'home', homeAt(b))), room('room', 'room', LAYOUT.find(e => e.piece === 'room')!.at!)];
/** Whether a triangle goes through a box round nought. */
function through(v: V[], h: V): boolean {
  for (const j of [0, 1, 2]) if (Math.min(v[0][j], v[1][j], v[2][j]) > h[j] || Math.max(v[0][j], v[1][j], v[2][j]) < -h[j]) return false;
  const e = [0, 1, 2].map(i => v[(i + 1) % 3].map((x, j) => x - v[i][j])), X = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const apart = (n: number[]) => { const q = v.map(p => p[0] * n[0] + p[1] * n[1] + p[2] * n[2]), r = h[0] * Math.abs(n[0]) + h[1] * Math.abs(n[1]) + h[2] * Math.abs(n[2]); return Math.min(...q) > r || Math.max(...q) < -r; };
  return !apart(X(e[0], e[1])) && ![[1, 0, 0], [0, 1, 0], [0, 0, 1]].some(a => e.some(f => apart(X(a, f))));
}

// Every household has the same kitchen, and it stands over the town, out of
// sight, near the houses of whoever is asked in: so what is behind the window
// is really there. Nothing that belongs to the town may come up through the floor.
test('no roof, wire or tree comes up through the floor of the rooms over the town', () => {
  const bad = new Set<string>(), trees: number[][] = [], k = new Kit(1); forest(k); const take = (t: Float32Array | undefined, c = 1, s = 0, a: readonly number[] = [0, 0, 0]) => { for (let i = 0; t && i < t.length; i += STRIDE) trees.push([t[i] * c + t[i + 2] * s + a[0], t[i + 1] + a[1], -t[i] * s + t[i + 2] * c + a[2], t[i + 3], t[i + 4]]); }; take(k.build().trees);
  for (const e of LAYOUT) {
    if (AFLOAT.has(e.area) || !PIECES[e.piece]) continue; const m = PIECES[e.piece]({ year: 0, ...e.opt }); if (!m) continue; const c = Math.cos(e.ry ?? 0), s = Math.sin(e.ry ?? 0), a = e.at ?? [0, 0, 0], P = m.position, I = m.index; take(m.trees, c, s, a);
    for (const r of ROOMS) for (let i = 0; i < I.length; i += 3) {
      const v = [I[i], I[i + 1], I[i + 2]].map((q): V => [P[q * 3] * c + P[q * 3 + 2] * s + a[0] - r.mid[0], P[q * 3 + 1] + a[1] - r.mid[1], -P[q * 3] * s + P[q * 3 + 2] * c + a[2] - r.mid[2]]); if (through(v, r.half)) { bad.add(`${r.name}: ${idOf(e)}`); break; }
    }
  }
  // A tree is as wide as its picture, all the way up. That is more than it is.
  assert.ok(trees.length > 2000, 'nothing was planted'); for (const [x, y, z, high, kind] of trees) for (const r of ROOMS) { const K = KINDS[kind], wide = K.half * high / K.high; if (y + high < r.mid[1] - r.half[1] || y > r.mid[1] + r.half[1]) continue; if (Math.hypot(Math.max(0, Math.abs(x - r.mid[0]) - r.half[0]), Math.max(0, Math.abs(z - r.mid[2]) - r.half[2])) < wide) bad.add(`${r.name}: ${K.name} at ${x.toFixed(0)}, ${z.toFixed(0)}`); }
  assert.deepEqual([...bad], []);
});

// A small machine draws fewer trees. If the ones it draws stood somewhere else,
// nobody would ever have looked at that town.
test('a phone has the same trees as everybody else, only fewer', () => {
  const wood = (fine: number): string[] => { const k = new Kit(1); forest(k, fine); const t = k.build().trees!; return Array.from({ length: t.length / STRIDE }, (_, i) => [...t.slice(i * STRIDE, (i + 1) * STRIDE)].join()); }, all = wood(1), some = wood(.6), has = new Set(all);
  assert.deepEqual(some.filter(t => !has.has(t)), []); assert.ok(some.length < all.length * .9 && some.length > all.length * .7, `${some.length} of ${all.length}`);
});

/** Upright faces of another piece, larger than a door, that stand in the middle of a room. */
function strangers(sham: boolean): string[] {
  const made = LAYOUT.filter(e => PIECES[e.piece] && !AFLOAT.has(e.area) && !['yard', 'works'].includes(e.area) && (sham || !e.sham)).map(e => ({ e, cut: PIECES[e.piece]({ year: 0, ...e.opt })! })).filter(o => o.cut), out: string[] = [];
  for (const o of made) if (!o.e.at) for (const z of o.cut.zones) {
    if (z.sky > .46) continue; const hw = z.w / 2 - .35, hd = z.d / 2 - .35, c = Math.cos(z.ry ?? 0), s = Math.sin(z.ry ?? 0);
    for (const p of made) if (p !== o && !p.e.at) {
      const P = p.cut.position, I = p.cut.index; let area = 0;
      for (let t = 0; t < I.length; t += 3) {
        const v = [I[t], I[t + 1], I[t + 2]].map((q): V => { const x = P[q * 3] - z.x, w = P[q * 3 + 2] - z.z; return [x * c - w * s, P[q * 3 + 1], x * s + w * c]; }), a = v[1].map((q, j) => q - v[0][j]), b = v[2].map((q, j) => q - v[0][j]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], big = Math.hypot(n[0], n[1], n[2]) / 2;
        if (big < .5 || Math.abs(n[1]) / 2 > big * .3) continue; let inn = 0; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) { const k = 8 - i - j, at = [0, 1, 2].map(q => (v[0][q] * i + v[1][q] * j + v[2][q] * k) / 8); if (Math.abs(at[0]) < hw && Math.abs(at[2]) < hd && at[1] > z.y0 + .2 && at[1] < z.y1 - .3) inn++; } area += big * inn / 45;
      }
      if (area > 2) out.push(`${z.name}: ${idOf(p.e)}`);
    }
  }
  return out;
}
// The light in a room is worked out from whatever stands in it, seen or not. What
// is painted for a look in from the street stands a step inside the real walls,
// and once kept the sun out of the whole hall.
test('the light in a room is told only about walls that are there', () => {
  assert.deepEqual(strangers(false), []); assert.deepEqual([...new Set(strangers(true))], ['hall: hallPanes', 'hall stage: hallPanes']);
});
