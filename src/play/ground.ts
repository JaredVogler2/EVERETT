// What is underfoot and what is in the way. Plain geometry, no three.js, so a
// test can walk the whole town without drawing it.
import type { Floor, Mark, Solid, V3, Zone } from '../render/kit.ts';
import { clamp } from './pulse.ts';

export const STEP = 0.46, GIRTH = 0.24;
/** Something with floors on it. The town is one. Each boat is another, and it moves. */
export interface Deck {
  id: string; x: number; y: number; z: number; ry: number;
  floors: Floor[]; solids: Solid[]; zones: Zone[]; marks: Record<string, Mark>; anchors: Record<string, V3>;
  /** Out of play: sailed away, or not built yet. */
  off?: boolean;
}
/** Where something is, and which way round. */
export type Frame = Pick<Deck, 'x' | 'y' | 'z' | 'ry'>;
export const deck = (id: string): Deck => ({ id, x: 0, y: 0, z: 0, ry: 0, floors: [], solids: [], zones: [], marks: {}, anchors: {} });
export const outward = (d: Frame, x: number, y: number, z: number): V3 => { const c = Math.cos(d.ry), s = Math.sin(d.ry); return [d.x + x * c + z * s, d.y + y, d.z - x * s + z * c]; };
export const inward = (d: Frame, x: number, y: number, z: number): V3 => { const c = Math.cos(d.ry), s = Math.sin(d.ry), a = x - d.x, b = z - d.z; return [a * c - b * s, y - d.y, a * s + b * c]; };

const CELL = 4, key = (x: number, z: number) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
class Bins<T extends { x: number; z: number; w: number; d: number; ry: number }> {
  private at = new Map<number, T[]>(); private n = 0;
  sync(list: readonly T[], pad: number) {
    for (; this.n < list.length; this.n++) {
      const f = list[this.n], c = Math.abs(Math.cos(f.ry)), s = Math.abs(Math.sin(f.ry)), hx = (f.w * c + f.d * s) / 2 + pad, hz = (f.w * s + f.d * c) / 2 + pad;
      for (let x = Math.floor((f.x - hx) / CELL); x <= Math.floor((f.x + hx) / CELL); x++) for (let z = Math.floor((f.z - hz) / CELL); z <= Math.floor((f.z + hz) / CELL); z++) { const k = (x + 4096) * 8192 + z + 4096, l = this.at.get(k); if (l) l.push(f); else this.at.set(k, [f]); }
    }
  }
  near(x: number, z: number): readonly T[] { return this.at.get(key(x, z)) ?? NONE as T[]; }
  clear() { this.at.clear(); this.n = 0; }
}
const NONE: never[] = [];
const local = (f: { x: number; z: number; ry: number }, x: number, z: number): [number, number] => { const c = Math.cos(f.ry), s = Math.sin(f.ry), a = x - f.x, b = z - f.z; return [a * c - b * s, a * s + b * c]; };

export class Ground {
  readonly decks: Deck[] = [];
  private floors = new Map<Deck, Bins<Floor>>(); private solids = new Map<Deck, Bins<Solid>>();
  add(d: Deck) { this.decks.push(d); this.floors.set(d, new Bins()); this.solids.set(d, new Bins()); this.sync(d); return d; }
  sync(d: Deck) { this.floors.get(d)!.sync(d.floors, 0); this.solids.get(d)!.sync(d.solids, GIRTH + .02); }
  /** Start a deck again after its pieces changed. */
  reset(d: Deck) { this.floors.get(d)!.clear(); this.solids.get(d)!.clear(); this.sync(d); }

  /** The highest floor a foot could reach from `near`. */
  floor(x: number, z: number, near: number, step = STEP): { y: number; deck: Deck } | null {
    let y = -Infinity, on: Deck | null = null;
    for (const d of this.decks) {
      if (d.off) continue; const [lx, ly, lz] = inward(d, x, near, z);
      for (const f of this.floors.get(d)!.near(lx, lz)) {
        const [a, b] = local(f, lx, lz); if (Math.abs(a) > f.w / 2 + .001 || Math.abs(b) > f.d / 2 + .001) continue;
        const h = f.y1 === undefined ? f.y : f.y + (f.y1 - f.y) * (a / f.w + .5); if (h <= ly + step && h + d.y > y) { y = h + d.y; on = d; }
      }
    }
    return on ? { y, deck: on } : null;
  }
  /** The underside of a staircase, or a floor too low to stand under. Not somewhere to walk. */
  private low(x: number, y: number, z: number): boolean {
    for (const d of this.decks) {
      if (d.off) continue; const [lx, ly, lz] = inward(d, x, y, z);
      for (const f of this.floors.get(d)!.near(lx, lz)) { const top = f.y1 === undefined ? f.y : Math.max(f.y, f.y1); if (top < ly + STEP + .04 || (f.y1 === undefined ? f.y : Math.min(f.y, f.y1)) > ly + 1.4) continue; const [a, b] = local(f, lx, lz); if (Math.abs(a) > f.w / 2 || Math.abs(b) > f.d / 2) continue; const h = f.y1 === undefined ? f.y : f.y + (f.y1 - f.y) * (a / f.w + .5); if (h > ly + STEP + .04 && h < ly + 1.4) return true; }
    }
    return false;
  }
  /** Push a body out of whatever it has walked into. Returns true if it touched something. */
  clear(p: { x: number; y: number; z: number }, girth = GIRTH): boolean {
    let hit = false;
    for (const d of this.decks) {
      if (d.off) continue; let [x, y, z] = inward(d, p.x, p.y, p.z), moved = false;
      for (let pass = 0; pass < 2; pass++) for (const s of this.solids.get(d)!.near(x, z)) {
        if (y + .35 > s.y1 || y + 1.5 < s.y0) continue;
        const [a, b] = local(s, x, z); let na = a, nb = b;
        if (s.round) { const r = s.w / 2 + girth, l = Math.hypot(a, b); if (l >= r) continue; const k = l > 1e-4 ? r / l : 0; na = k ? a * k : r; nb = b * k; }
        else {
          const hx = s.w / 2, hz = s.d / 2, cx = clamp(a, -hx, hx), cz = clamp(b, -hz, hz), dx = a - cx, dz = b - cz, l2 = dx * dx + dz * dz;
          if (l2 >= girth * girth) continue;
          if (l2 > 1e-9) { const l = Math.sqrt(l2); na = cx + dx / l * girth; nb = cz + dz / l * girth; }
          else { const px = hx + girth - Math.abs(a), pz = hz + girth - Math.abs(b); if (px < pz) na = a + (a < 0 ? -px : px); else nb = b + (b < 0 ? -pz : pz); }
        }
        const c = Math.cos(s.ry), n = Math.sin(s.ry); x = s.x + na * c + nb * n; z = s.z - na * n + nb * c; moved = true;
      }
      if (moved) { const w = outward(d, x, y, z); p.x = w[0]; p.z = w[2]; hit = true; }
    }
    return hit;
  }
  /** One stride. Slides along walls, climbs steps, will not walk off an edge. */
  stride(p: { x: number; y: number; z: number }, dx: number, dz: number, heads: readonly V3[] = NONE): boolean {
    const far = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(far / .12)); let went = false;
    for (let i = 0; i < n; i++) {
      for (const [a, b] of [[dx / n, dz / n], [dx / n, 0], [0, dz / n]] as const) {
        if (!a && !b) continue; const q = { x: p.x + a, y: p.y, z: p.z + b }; this.clear(q);
        const f = this.floor(q.x, q.z, p.y); if (!f || p.y - f.y > STEP + .12 || this.low(q.x, f.y, q.z)) continue;
        // Keep a shoulder's breadth between heads on this floor. If
        // somebody leans into the gap, always allow a step back out.
        if (heads.some(([x, y, z]) => {
          if (y - f.y < .4 || y - f.y > 2.3) return false;
          const d = (q.x - x) ** 2 + (q.z - z) ** 2;
          return d < (2 * GIRTH) ** 2 && d < (p.x - x) ** 2 + (p.z - z) ** 2;
        })) continue;
        if ((q.x - p.x) * dx + (q.z - p.z) * dz <= 1e-7) continue;
        p.x = q.x; p.z = q.z; p.y = f.y; went = true; break;
      }
    }
    return went;
  }
  zone(x: number, y: number, z: number): Zone | null {
    let best: Zone | null = null, size = Infinity;
    for (const d of this.decks) { if (d.off) continue; const [lx, ly, lz] = inward(d, x, y, z); for (const s of d.zones) { if (ly < s.y0 - .3 || ly > s.y1) continue; const [a, b] = local(s, lx, lz); if (Math.abs(a) <= s.w / 2 && Math.abs(b) <= s.d / 2 && s.w * s.d < size) { size = s.w * s.d; best = s; } } }
    return best;
  }
  /** Can somebody stand here, coming from about this height? */
  open(x: number, z: number, near: number): number | null {
    const f = this.floor(x, z, near); if (!f || near - f.y > STEP + .1 || this.low(x, f.y, z)) return null;
    for (const d of this.decks) { if (d.off) continue; const [lx, ly, lz] = inward(d, x, f.y, z); for (const s of this.solids.get(d)!.near(lx, lz)) { if (ly + .35 > s.y1 || ly + 1.5 < s.y0) continue; const [a, b] = local(s, lx, lz); if (s.round ? Math.hypot(a, b) < s.w / 2 + GIRTH - .04 : Math.abs(a) < s.w / 2 + GIRTH - .04 && Math.abs(b) < s.d / 2 + GIRTH - .04) return null; } }
    return f.y;
  }
  /** Is the straight line between two points walkable? */
  clearWay(a: V3, b: V3): boolean { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(l / .11)); let y = a[1]; for (let i = 1; i <= n; i++) { const h = this.open(a[0] + (b[0] - a[0]) * i / n, a[2] + (b[2] - a[2]) * i / n, y); if (h === null || y - h > STEP) return false; y = h; } return Math.abs(y - b[1]) < .7; }

  /** A way on foot from here to there: A* over a loose grid, then pulled tight. Falls back to the straight line. */
  way(from: V3, to: V3, most = 14000, heads: readonly V3[] = NONE): V3[] {
    // A corner can fall right beside somebody. Check the whole
    // segment, including its far end, before choosing the corner
    // and again before taking a shortcut. Leave a little space for
    // shifts in weight. If already too close, allow a step away.
    const space = 2 * GIRTH + .07;
    const room = (x: number, y: number, z: number, u: number, v: number, w: number) => {
      const dx = u - x, dz = w - z, d2 = dx * dx + dz * dz;
      if (!d2) return true;
      for (const [hx, hy, hz] of heads) {
        const t = ((hx - x) * dx + (hz - z) * dz) / d2;
        if (t <= 0) continue;
        const f = Math.min(t, 1), high = hy - (y + f * (v - y));
        if (high < .4 || high > 2.3) continue;
        if ((x + dx * f - hx) ** 2 + (z + dz * f - hz) ** 2 < space ** 2) return false;
      }
      return true;
    };
    const straight = (a: V3, b: V3) => (!heads.length || room(...a, ...b)) && this.clearWay(a, b);
    if (straight(from, to)) return [from, to];
    // Use the fine grid only within a few strides. A shoulder and
    // rail can leave less than one coarse cell at a landing.
    const near = heads.length && Math.hypot(to[0] - from[0], to[2] - from[2]) < 9;
    const G = near ? .14 : .42, X = (i: number) => from[0] + i * G, Z = (j: number) => from[2] + j * G, id = (i: number, j: number, y: number) => ((i + 2000) * 4000 + j + 2000) * 64 + ((Math.round(y / 1.1) + 32) & 63);   // decks above decks are different places
    const ti = Math.round((to[0] - from[0]) / G), tj = Math.round((to[2] - from[2]) / G), guess = (i: number, j: number) => { const a = Math.abs(i - ti), b = Math.abs(j - tj); return (Math.max(a, b) + .414 * Math.min(a, b)) * 1.02; };
    interface N { i: number; j: number; y: number; g: number; f: number; back: N | null; shut: boolean }
    const all = new Map<number, N>(), heap: N[] = [], start: N = { i: 0, j: 0, y: from[1], g: 0, f: guess(0, 0), back: null, shut: false }; all.set(id(0, 0, start.y), start); heap.push(start);
    const up = (n: number) => { const e = heap[n]; while (n) { const p = (n - 1) >> 1; if (heap[p].f <= e.f) break; heap[n] = heap[p]; n = p; } heap[n] = e; };
    const take = (): N => { const r = heap[0], e = heap.pop()!; if (heap.length) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= e.f) break; heap[n] = heap[c]; n = c; } heap[n] = e; } return r; };
    // Floors one cell over: straight across, and by way of a half step, because a ship's ladder climbs faster than a stride.
    const known = new Map<number, number[]>(), floors = (n: N, i: number, j: number): number[] => {
      const k = (((i + 2000) * 4000 + j + 2000) * 9 + (i - n.i + 1) * 3 + (j - n.j + 1)) * 64 + ((Math.round(n.y * 4) + 32) & 63), c = known.get(k); if (c) return c;
      const out: number[] = [], a = this.open(X(i), Z(j), n.y); if (a !== null && Math.abs(a - n.y) <= STEP) out.push(a);
      const half = this.open((X(n.i) + X(i)) / 2, (Z(n.j) + Z(j)) / 2, n.y); if (half !== null && Math.abs(half - n.y) > .08) { const y = this.open(X(i), Z(j), half); if (y !== null && Math.abs(y - half) <= STEP && (a === null || Math.abs(a - n.y) > STEP || Math.abs(y - a) > .1)) out.push(y); }
      known.set(k, out); return out;
    };
    // A tap on a person has no reachable centre. Stop at the edge of
    // their space on this deck, without exhausting the whole search.
    const occupied = heads.some(([x, y, z]) => y - to[1] >= .4 && y - to[1] <= 2.3 && (x - to[0]) ** 2 + (z - to[2]) ** 2 < space ** 2);
    // A seat is inside the bench it's part of, so near enough is an arm's length. And the right spot on the wrong deck is nowhere near.
    const reach = this.open(to[0], to[2], to[1] + .1) === null ? 2 : 1, off = (n: N) => guess(n.i, n.j) + Math.abs(n.y - to[1]) * 6; let best = start, spent = 0;
    while (heap.length && spent++ < most) {
      const n = take(); if (n.shut) continue; n.shut = true; if (off(n) < off(best)) best = n;
      if (Math.abs(n.y - to[1]) < .7 && (occupied
        ? Math.hypot(X(n.i) - to[0], Z(n.j) - to[2]) < space + G
        : Math.abs(n.i - ti) <= reach && Math.abs(n.j - tj) <= reach)) { best = n; break; }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const i = n.i + a, j = n.j + b; if (a && b && (this.open(X(i), Z(n.j), n.y) === null || this.open(X(n.i), Z(j), n.y) === null)) continue;          // no cutting corners: shoulders are wider than feet
        for (const y of floors(n, i, j)) {
          const k = id(i, j, y), old = all.get(k); if (old?.shut) continue;
          const g = n.g + (a && b ? 1.414 : 1) + Math.abs(y - n.y) * 1.5; if (old && old.g <= g) continue;
          if (heads.length && !room(X(n.i), n.y, Z(n.j), X(i), y, Z(j))) continue;
          const m: N = old ?? { i, j, y, g, f: 0, back: n, shut: false }; m.g = g; m.back = n; m.f = g + guess(i, j); if (!old) all.set(k, m); heap.push(m); up(heap.length - 1);
        }
      }
    }
    const rough: V3[] = []; for (let n: N | null = best; n; n = n.back) rough.push([X(n.i), n.y, Z(n.j)]); rough.reverse(); rough[0] = from;
    if (!occupied) {
      if (Math.hypot(rough[rough.length - 1][0] - to[0], rough[rough.length - 1][2] - to[2]) < (reach > 1 ? 1.6 : 1.2)) rough.push(to);
      else if (rough.length < 3) return [from, to];
    }
    const tight: V3[] = [rough[0]]; for (let i = 0; i < rough.length - 1;) { let j = Math.min(rough.length - 1, i + 60); while (j > i + 1 && !straight(rough[i], rough[j])) j--; tight.push(rough[j]); i = j; }
    return tight;
  }
  /** The same way, but around whoever is standing or sitting in it: a step to the side, wherever there's floor for one. */
  past(way: V3[], heads: readonly V3[]): V3[] {
    const out: V3[] = [way[0]];
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
      const met = heads.map(h => ({ h, along: ((h[0] - a[0]) * dx + (h[2] - a[2]) * dz) / l, off: ((h[0] - a[0]) * dz - (h[2] - a[2]) * dx) / l })).filter(m => Math.abs(m.off) < .42 && m.along > .25 && l - m.along > .25 && m.h[1] - a[1] > .4 && m.h[1] - a[1] < 2.3).sort((p, q) => p.along - q.along);
      for (const { h, along, off } of met) for (const s of off > 0 ? [-1, 1] : [1, -1]) {
        const y = a[1] + (b[1] - a[1]) * along / l, x = h[0] + dz / l * s * .62, z = h[2] - dx / l * s * .62, f = this.open(x, z, y + .1); if (f === null || Math.abs(f - y) > STEP || heads.some(o => o !== h && Math.hypot(o[0] - x, o[2] - z) < .4)) continue;
        const p: V3 = [x, f, z]; if ((out.length > 1 && !this.clearWay(out[out.length - 1], p)) || (i < way.length - 1 && !this.clearWay(p, b))) continue; out.push(p); break;
      }
      out.push(b);
    }
    return out;
  }
}
