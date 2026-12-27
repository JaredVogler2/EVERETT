// Where rooms are ground down into light. Holds every piece of the town as flat
// patches, builds a coarse model of a room out of the ones that touch it, and
// says what the light in there is like. Runs in a worker; also runs in a test.
import { Field, type Bulb, type Weather } from './field.ts';
import { Grid, type Region } from './grid.ts';
import type { Patches } from './patches.ts';

/** Places in a room, across, up and along. A big one gets four times the floor. */
export const CELL = 24, LEVELS = 12, OPEN = { nx: 64, nz: 64, levels: 8 } as const;
export const RAYS = 128, OPEN_RAYS = 64;

export interface Part { id: string; body: string; patches: Patches; x: number; y: number; z: number; ry: number; /** Put away for now. */ off?: boolean }
export interface Room { id: string; body: string; /** Middle of the floor. */ x: number; y: number; z: number; w: number; h: number; d: number; ry: number; /** 1, or 2 for twice as many places each way. */ cells: 1 | 2; closed: boolean; /** The whole outdoors of one bank. Its places follow the ground. */ open?: boolean }
export interface Baked { id: string; /** The room as it turned out to be, floor to roof. */ y: number; h: number; /** Half floats, four to a texel: x, then level and part, then z. */ data: Uint16Array; floor?: Float32Array; ms: number; /** 1 for four walls and a window, 0 for a glass house. */ shut: number }
interface Kept { room: Room; field: Field | null; stale: boolean; hung: string; y: number; h: number; floor?: Float32Array; /** How much of the day gets in. */ day: number }

/** Heights of the outdoor places over the ground: close together where people are. */
export const rung = (l: number): number => 1.1 * (2 ** (l / 1.6) - 1) + .3;
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export function half(v: number): number { f32[0] = v; const x = u32[0], s = x >>> 16 & 0x8000, e = (x >>> 23 & 255) - 112; if (e <= 0) return s; if (e >= 31) return s | 0x7bff; return s | e << 10 | x >>> 13 & 0x3ff; }
/** And back. */
export function whole(h: number): number { const e = h >> 10 & 31, v = e ? 2 ** (e - 15) * (1 + (h & 1023) / 1024) : 0; return h & 0x8000 ? -v : v; }
/** Some of the way from one light to another. Half floats of one sign lie in order, so nobody has to unpack them. What changes its sign goes by way of nothing. */
export function between(a: Uint16Array, b: Uint16Array, k: number): Uint16Array { const out = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) { const x = a[i], y = b[i]; out[i] = (x ^ y) & 0x8000 ? k < .5 ? x & 0x8000 | (x & 0x7fff) * (1 - 2 * k) : y & 0x8000 | (y & 0x7fff) * (2 * k - 1) : x + (y - x) * k; } return out; }

/** Rooms with small windows are given more of the day than they would get. Whoever lights a room for a camera puts a lamp outside the window for the same reason. */
export const helped = (day: number): number => Math.max(1, Math.min(3.2, (.02 / Math.max(day, 1e-4)) ** .75));
const more = (w: Weather, k: number): Weather => k === 1 ? w : { sun: w.sun, light: [w.light[0] * k, w.light[1] * k, w.light[2] * k], sky: w.sky.map(v => v * k), ground: [w.ground[0] * k, w.ground[1] * k, w.ground[2] * k] };

export class Mill {
  readonly parts = new Map<string, Part>(); readonly rooms = new Map<string, Kept>(); private grids = new Map<string, Grid>();
  part(p: Part) { this.parts.set(p.id, p); this.touch(p); }
  drop(id: string) { const p = this.parts.get(id); if (p) { this.parts.delete(id); this.touch(p); } }
  stand(id: string, on: boolean) { const p = this.parts.get(id); if (p && !p.off !== on) { p.off = !on; this.touch(p); } }
  room(r: Room) { const old = this.rooms.get(r.id); if (old && JSON.stringify(old.room) === JSON.stringify(r)) return; this.rooms.set(r.id, { room: r, field: null, stale: true, hung: '', y: r.y, h: r.h, day: 1 }); }
  forget(id: string) { this.rooms.delete(id); }
  wide(id: string): boolean { return !!this.rooms.get(id)?.room.open; }
  stale(id: string): boolean { const k = this.rooms.get(id); return !k || !k.field || k.stale; }
  private span(p: Part): Region { const b: Region = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 }, q = p.patches, c = Math.cos(p.ry), s = Math.sin(p.ry); for (let i = 0; i < q.n; i++) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = q.p[i * 3] + (q.e[i * 6] * u + q.e[i * 6 + 3] * v) / 100, y = q.p[i * 3 + 1] + (q.e[i * 6 + 1] * u + q.e[i * 6 + 4] * v) / 100 + p.y, z = q.p[i * 3 + 2] + (q.e[i * 6 + 2] * u + q.e[i * 6 + 5] * v) / 100, X = x * c + z * s + p.x, Z = -x * s + z * c + p.z; b.x0 = Math.min(b.x0, X); b.x1 = Math.max(b.x1, X); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); b.z0 = Math.min(b.z0, Z); b.z1 = Math.max(b.z1, Z); } return b; }
  private spans = new WeakMap<Part, Region>();
  private spanOf(p: Part): Region { let b = this.spans.get(p); if (!b) this.spans.set(p, b = this.span(p)); return b; }
  /** How far round a room anything still matters to it. */
  private round(r: Room): Region { const pad = r.open ? 2 : r.cells > 1 ? 5 : 3.2, s = Math.abs(Math.sin(r.ry)), c = Math.abs(Math.cos(r.ry)), w = (r.w * c + r.d * s) / 2 + pad, d = (r.w * s + r.d * c) / 2 + pad; return { x0: r.x - w, x1: r.x + w, z0: r.z - d, z1: r.z + d, y0: r.y - (r.open ? .5 : .7), y1: r.y + r.h + (r.open ? 0 : Math.max(3, r.h * .5)) }; }
  private touch(p: Part) { const b = this.spanOf(p); for (const k of this.rooms.values()) { if (k.room.body !== p.body || k.stale) continue; const a = this.round(k.room); if (b.x1 > a.x0 && b.x0 < a.x1 && b.z1 > a.z0 && b.z0 < a.z1 && b.y1 > a.y0 && b.y0 < a.y1) k.stale = true; } }

  /** Model a room and look round it from everywhere. */
  *bake(id: string): Generator<number, void, void> {
    const k = this.rooms.get(id); if (!k) return; const r = k.room, a = this.round(r), size = r.open ? Math.max(.5, Math.max(r.w, r.d) / 330) : Math.max(.16, Math.min(.34, Math.cbrt(r.w * r.d * 6) / 40)), g = new Grid(a, size); k.stale = false;
    for (const p of this.parts.values()) { if (p.body !== r.body || p.off) continue; const b = this.spanOf(p); if (b.x1 < a.x0 || b.x0 > a.x1 || b.z1 < a.z0 || b.z0 > a.z1 || b.y1 < a.y0 || b.y0 > a.y1) continue; g.add(p.patches, p.x, p.y, p.z, p.ry); yield .05; } g.seal(); yield .1;
    const c = Math.cos(r.ry), s = Math.sin(r.ry); let f: Field;
    if (r.open) {
      const { nx, nz, levels } = OPEN, floor = this.ground(g, r); k.floor = floor;
      f = new Field(g, { nx, nz, ny: levels, closed: false, at: (i, j, l, o) => { o[0] = r.x + ((i + .5) / nx - .5) * r.w; o[2] = r.z + ((l + .5) / nz - .5) * r.d; o[1] = floor[l * nx + i] + rung(j); } }, OPEN_RAYS);
    } else {
      // Rooms are measured by eye when they are drawn. Find the ceiling that is really there.
      const tops: number[] = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const u = ((i + .5) / 9 - .5) * r.w * .9, v = ((j + .5) / 9 - .5) * r.d * .9, x = r.x + u * c + v * s, z = r.z - u * s + v * c, hit = g.cast(x, r.y + Math.min(1.5, r.h * .6), z, 0, 1, 0); tops.push(r.cells > 1 ? this.under(g, x, z) : hit < 0 ? 0 : this.height(g, x, r.y + Math.min(1.5, r.h * .6), z)); } tops.sort((p, q) => p - q);
      const roof = tops[Math.floor(tops.length * .97)], h = roof > r.y + 1.7 ? Math.max(1.8, Math.min(r.h * 1.7, roof - r.y + .1)) : r.h, big = r.cells * CELL; k.y = r.y; k.h = h;
      f = new Field(g, { nx: big, nz: big, ny: LEVELS, closed: r.closed, at: (i, j, l, o) => { const u = ((i + .5) / big - .5) * r.w, v = ((l + .5) / big - .5) * r.d; o[0] = r.x + u * c + v * s; o[1] = r.y + (j + .5) / LEVELS * h; o[2] = r.z - u * s + v * c; } }, RAYS, this.grids.get(r.body) ?? null);
    }
    for (const p of f.trace()) yield .1 + .9 * p; if (this.rooms.get(id) !== k) return; if (!r.open && r.closed) { k.day = f.day(); yield 1; } k.field = f; k.hung = ''; if (r.open) this.grids.set(r.body, g);
  }
  /** A hall is one storey, whatever hangs in it: the underside of the highest thing there is. */
  private under(g: Grid, x: number, z: number): number { let on = false; for (let h = g.at.y1 - g.size / 2; h > g.at.y0; h -= g.size) { const i = g.index(x, h, z), s = i >= 0 && g.solid[i] > 200; if (s) on = true; else if (on) return h + g.size / 2; } return 0; }
  private height(g: Grid, x: number, y: number, z: number): number { for (let h = y + g.size; h < g.at.y1; h += g.size) { const i = g.index(x, h, z); if (i >= 0 && g.solid[i] > 200) return h; } return 0; }
  /** Where the ground is under everything, smoothed so that the places over it make even steps. */
  private ground(g: Grid, r: Room): Float32Array {
    const { nx, nz } = OPEN, out = new Float32Array(nx * nz), n = 3; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let low = 0, w = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = r.x + ((i + (a + .5) / n) / nx - .5) * r.w, z = r.z + ((k + (b + .5) / n) / nz - .5) * r.d; let y = 0; for (let h = g.at.y0 + g.size / 2; h < g.at.y1; h += g.size) { const q = g.index(x, h, z); if (q >= 0 && g.solid[q] > 128 && g.solid[Math.min(g.solid.length - 1, q + g.nx * g.nz)] < 128) { y = h + g.size / 2; break; } } low += Math.max(0, y); w++; } out[k * nx + i] = low / w; }
    const soft = out.slice(); for (let pass = 0; pass < 2; pass++) { const was = soft.slice(); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let s = 0, w = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const I = i + a, K = k + b; if (I < 0 || K < 0 || I >= nx || K >= nz) continue; s += was[K * nx + I]; w++; } soft[k * nx + i] = s / w; } } return soft;
  }
  /** What it is like in there now. */
  light(id: string, w: Weather, lamp: number, lamps: readonly Bulb[], fresh: boolean): Baked | null {
    const k = this.rooms.get(id); if (!k?.field) return null; const t = performance.now(), f = k.field, key = JSON.stringify(lamps); if (key !== k.hung) { k.hung = key; f.hang(lamps); fresh = true; } f.light(more(w, helped(k.day)), lamp, fresh ? 3 : 1);
    const { nx, ny, nz } = f.l, data = new Uint16Array(nx * ny * nz * 16), from = f.out; for (let j = 0, q = 0; j < ny; j++) for (let l = 0; l < nz; l++) for (let i = 0; i < nx; i++, q++) for (let part = 0; part < 4; part++) { const o = ((l * ny * 4 + part * ny + j) * nx + i) * 4; for (let e = 0; e < 4; e++) data[o + e] = half(from[q * 16 + part * 4 + e]); }
    return { id, y: k.y, h: k.h, data, ...(k.floor ? { floor: k.floor } : {}), ms: performance.now() - t, shut: Math.max(0, Math.min(1, (.045 - k.day) / .02)) };
  }
}
