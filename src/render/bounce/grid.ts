// The town in lumps, for light to be sent through. Coarse on purpose: a wall
// is a wall whether or not it has a picture on it.
import type { Patches } from './patches.ts';

export interface Region { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }
const F = 18;       // six faces' worth of area, then what color looks out one way and what color looks out the other, then whereabouts those six are
/** Which way each face of a lump looks: +x −x +y −y +z −z. */
export const FACE: readonly (readonly [number, number, number])[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/** A quarter turn is a quarter turn. */
const tidy = (v: number) => Math.abs(v) < 1e-6 ? 0 : Math.abs(v) > 1 - 1e-9 ? Math.sign(v) : v;

export class Grid {
  readonly nx: number; readonly ny: number; readonly nz: number; readonly at: Region; readonly size: number;
  /** How much of each lump is really there, 0..255, and where the rest of what is known about it is kept. */
  readonly solid: Uint8Array; readonly slot: Int32Array; count = 0; private sums = new Float32Array(F * 4096);
  /** By lump and face: the color it shows that way, and whether that is only the back of something. */
  color = new Float32Array(0); back = new Uint8Array(0); private leafy = new Uint8Array(4096);
  /** By lump and face, how far along its own axis it stands, taken over everything in there that looks that way. −1e9 where there is next to nothing. */
  whereabouts = new Float32Array(0);
  constructor(at: Region, size: number) {
    this.at = at; this.size = size; this.nx = Math.max(1, Math.ceil((at.x1 - at.x0) / size)); this.ny = Math.max(1, Math.ceil((at.y1 - at.y0) / size)); this.nz = Math.max(1, Math.ceil((at.z1 - at.z0) / size));
    const n = this.nx * this.ny * this.nz; this.solid = new Uint8Array(n); this.slot = new Int32Array(n);
  }
  /** The number of a lump that something is in. */
  private lump(id: number): number { let w = this.slot[id]; if (!w) { w = this.slot[id] = ++this.count; if ((w + 1) * F > this.sums.length) { const more = new Float32Array(this.sums.length * 2); more.set(this.sums); this.sums = more; const l = new Uint8Array(this.leafy.length * 2); l.set(this.leafy); this.leafy = l; } } return w; }
  /** Lay a piece into it, as it stands in the town. */
  add(q: Patches, x = 0, y = 0, z = 0, ry = 0) {
    const { at, size, nx, ny, nz } = this, cos = tidy(Math.cos(ry)), sin = tidy(Math.sin(ry)), step = size * .3, inv = 1 / size;
    for (let i = 0; i < q.n; i++) {
      const a = i * 3, b = i * 6, half = q.c[i * 4 + 3] & 1, leaf = q.c[i * 4 + 3] & 2, lx = q.p[a], lz = q.p[a + 2], px = lx * cos + lz * sin + x, py = q.p[a + 1] + y, pz = -lx * sin + lz * cos + z;
      const ex = q.e[b] / 100, uy = q.e[b + 1] / 100, ez = q.e[b + 2] / 100, fx = q.e[b + 3] / 100, vy = q.e[b + 4] / 100, fz = q.e[b + 5] / 100, ux = ex * cos + ez * sin, uz = -ex * sin + ez * cos, vx = fx * cos + fz * sin, vz = -fx * sin + fz * cos;
      const loX = px + Math.min(0, ux, vx, ux + vx), hiX = px + Math.max(0, ux, vx, ux + vx), loY = py + Math.min(0, uy, vy, uy + vy), hiY = py + Math.max(0, uy, vy, uy + vy), loZ = pz + Math.min(0, uz, vz, uz + vz), hiZ = pz + Math.max(0, uz, vz, uz + vz);
      if (hiX < at.x0 || loX > at.x1 || hiY < at.y0 || loY > at.y1 || hiZ < at.z0 || loZ > at.z1) continue;
      let gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx; const area = Math.hypot(gx, gy, gz); if (area < 1e-6) continue; gx /= area; gy /= area; gz /= area;
      // Most of a town is square to something. Then it is known exactly how much of each lump is covered, and nothing shines through a floor.
      const n = Math.abs(gx) > .9999 ? 0 : Math.abs(gy) > .9999 ? 1 : Math.abs(gz) > .9999 ? 2 : -1;
      if (n >= 0 && !half && (n === 0 ? Math.min(Math.abs(uy), Math.abs(uz)) + Math.min(Math.abs(vy), Math.abs(vz)) : n === 1 ? Math.min(Math.abs(ux), Math.abs(uz)) + Math.min(Math.abs(vx), Math.abs(vz)) : Math.min(Math.abs(ux), Math.abs(uy)) + Math.min(Math.abs(vx), Math.abs(vy))) < .012) {
        const up = n === 0 ? gx > 0 : n === 1 ? gy > 0 : gz > 0, r = (q.c[i * 4] / 255) ** 2.2, g = (q.c[i * 4 + 1] / 255) ** 2.2, bl = (q.c[i * 4 + 2] / 255) ** 2.2, out = up ? 6 : 9, side = n * 2 + (up ? 0 : 1), flat = up ? -.012 : .012, level = n === 0 ? loX : n === 1 ? loY : loZ;
        const x0 = (n === 0 ? loX + flat : loX) - at.x0, x1 = (n === 0 ? loX + flat : hiX) - at.x0, y0 = (n === 1 ? loY + flat : loY) - at.y0, y1 = (n === 1 ? loY + flat : hiY) - at.y0, z0 = (n === 2 ? loZ + flat : loZ) - at.z0, z1 = (n === 2 ? loZ + flat : hiZ) - at.z0;
        const i0 = Math.max(0, Math.floor(x0 * inv)), i1 = Math.min(nx - 1, Math.floor(x1 * inv)), j0 = Math.max(0, Math.floor(y0 * inv)), j1 = Math.min(ny - 1, Math.floor(y1 * inv)), k0 = Math.max(0, Math.floor(z0 * inv)), k1 = Math.min(nz - 1, Math.floor(z1 * inv));
        for (let J = j0; J <= j1; J++) { const dy = n === 1 ? 1 : Math.min(y1, (J + 1) * size) - Math.max(y0, J * size); if (dy <= 0) continue; for (let K = k0; K <= k1; K++) { const dz = n === 2 ? 1 : Math.min(z1, (K + 1) * size) - Math.max(z0, K * size); if (dz <= 0) continue; for (let I = i0; I <= i1; I++) {
          const dx = n === 0 ? 1 : Math.min(x1, (I + 1) * size) - Math.max(x0, I * size), dA = dx * dy * dz; if (dx <= 0) continue; const o = (this.lump((J * nz + K) * nx + I) - 1) * F, S = this.sums; S[o + side] += dA; S[o + 12 + side] += dA * level; S[o + out] += r * dA; S[o + out + 1] += g * dA; S[o + out + 2] += bl * dA; if (leaf) this.leafy[o / F] = 1;
        } } }
        continue;
      }
      const nu = Math.max(1, Math.ceil(Math.hypot(ux, uy, uz) / step)), nv = Math.max(1, Math.ceil(Math.hypot(vx, vy, vz) / step)), dA = area / (nu * nv), r = (q.c[i * 4] / 255) ** 2.2, g = (q.c[i * 4 + 1] / 255) ** 2.2, bl = (q.c[i * 4 + 2] / 255) ** 2.2;
      const ax = Math.abs(gx) * dA, ay = Math.abs(gy) * dA, az = Math.abs(gz) * dA, big = ax > ay && ax > az ? gx : ay > az ? gy : gz, out = big > 0 ? 6 : 9;
      for (let j = 0; j < nu; j++) for (let k = 0; k < nv; k++) {
        const s = (j + .5) / nu, t = (k + .5) / nv; if (half && s + t > 1) continue;
        const vX = Math.floor((px + ux * s + vx * t - gx * .012 - at.x0) * inv), vY = Math.floor((py + uy * s + vy * t - gy * .012 - at.y0) * inv), vZ = Math.floor((pz + uz * s + vz * t - gz * .012 - at.z0) * inv); if (vX < 0 || vY < 0 || vZ < 0 || vX >= nx || vY >= ny || vZ >= nz) continue;
        const w = this.lump((vY * nz + vZ) * nx + vX);
        const o = (w - 1) * F, S = this.sums, hx = gx > 0 ? 0 : 1, hy = gy > 0 ? 2 : 3, hz = gz > 0 ? 4 : 5; S[o + hx] += ax; S[o + hy] += ay; S[o + hz] += az; S[o + 12 + hx] += ax * (px + ux * s + vx * t); S[o + 12 + hy] += ay * (py + uy * s + vy * t); S[o + 12 + hz] += az * (pz + uz * s + vz * t); S[o + out] += r * dA; S[o + out + 1] += g * dA; S[o + out + 2] += bl * dA; if (leaf) this.leafy[w - 1] = 1;
      }
    }
  }
  /** Everything is in. Work out what each lump amounts to. */
  seal() {
    const n = this.count, S = this.sums, full = this.size * this.size, of = new Uint8Array(n); this.color = new Float32Array(n * 6); this.back = new Uint8Array(n * 6); this.whereabouts = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) {
      const o = i * F, /* a board has a front and a back, and is only in the way once */ way = (a: number) => Math.max(0, 1 - Math.max(S[o + a], S[o + a + 1]) / full), k = 1 - way(0) * way(2) * way(4); of[i] = this.leafy[i] ? Math.round(Math.min(.62, Math.max(S[o], S[o + 1], S[o + 2], S[o + 3], S[o + 4], S[o + 5]) / full * .42) * 255) : k > .72 ? 255 : Math.round(k * .85 * 255);
      let wp = 1e-9, wm = 1e-9; for (let c = 0; c < 3; c++) { wp += S[o + 6 + c]; wm += S[o + 9 + c]; } const areaP = Math.hypot(S[o], S[o + 2], S[o + 4]), areaM = Math.hypot(S[o + 1], S[o + 3], S[o + 5]);
      for (let c = 0; c < 3; c++) { const p = S[o + 6 + c], q = S[o + 9 + c], both = (p + q) / Math.max(1e-6, areaP + areaM); this.color[i * 6 + c] = Math.min(.92, wp > wm * .04 ? p / Math.max(1e-6, areaP) : both); this.color[i * 6 + 3 + c] = Math.min(.92, wm > wp * .04 ? q / Math.max(1e-6, areaM) : both); }
      for (let f = 0; f < 6; f++) this.whereabouts[i * 6 + f] = S[o + f] > full * .2 ? S[o + 12 + f] / S[o + f] : -1e9;
      for (let f = 0; f < 6; f++) this.back[i * 6 + f] = !this.leafy[i] && S[o + f] < .12 * S[o + (f ^ 1)] && S[o + (f ^ 1)] > full * .25 ? 1 : 0;
    }
    for (let i = 0; i < this.slot.length; i++) if (this.slot[i]) this.solid[i] = of[this.slot[i] - 1];
    this.sums = new Float32Array(0);
  }
  /** A place that shares its lump with a wall is on one side of it or the other. Step away from whatever it is in front of, into the open, and say whether there was any. */
  clear(p: Float32Array): boolean {
    const id = this.index(p[0], p[1], p[2]); if (id < 0) return false; if (this.solid[id] <= 200) return true; const w = (this.slot[id] - 1) * 6, at = [this.at.x0, this.at.y0, this.at.z0], ways = [0, 0, 0], s = this.size;
    for (let c = 0; c < 3; c++) { const a = this.whereabouts[w + c * 2], b = this.whereabouts[w + c * 2 + 1], up = a > -1e8 && p[c] > a - .004, down = b > -1e8 && p[c] < b + .004; ways[c] = up === down ? 0 : up ? 1 : -1; }
    const open = (use: number[]): boolean => { const q = p.map((v, c) => { const l = Math.floor((v - at[c]) / s); return use[c] ? at[c] + (l + (use[c] > 0 ? 1.5 : -.5)) * s : v; }), i = this.index(q[0], q[1], q[2]); if (i < 0 || this.solid[i] > 200) return false; p.set(q); return true; };
    if (!ways.some(v => v)) return false; return open(ways) || ways.some((v, c) => v !== 0 && open(ways.map((_, k) => k === c ? v : 0)));
  }
  index(x: number, y: number, z: number): number { const { at, size, nx, ny, nz } = this, i = Math.floor((x - at.x0) / size), j = Math.floor((y - at.y0) / size), k = Math.floor((z - at.z0) / size); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : (j * nz + k) * nx + i; }
  /** Send a ray. What it meets first, as lump × 6 + face, or −1 when it gets away. The lump it starts in never stops it. */
  cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, luck = 0): number {
    const { nx, ny, nz, solid } = this, inv = 1 / this.size, gx = (x - this.at.x0) * inv, gy = (y - this.at.y0) * inv, gz = (z - this.at.z0) * inv; let i = Math.floor(gx), j = Math.floor(gy), k = Math.floor(gz); if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return -1;
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tx = dx ? Math.abs(1 / dx) : 1e30, ty = dy ? Math.abs(1 / dy) : 1e30, tz = dz ? Math.abs(1 / dz) : 1e30; let mx = tx * (dx > 0 ? i + 1 - gx : gx - i), my = ty * (dy > 0 ? j + 1 - gy : gy - j), mz = tz * (dz > 0 ? k + 1 - gz : gz - k), id = (j * nz + k) * nx + i;
    const layer = nx * nz * sy, row = nx * sz;
    for (; ;) {
      let f: number; if (mx < my && mx < mz) { i += sx; if (i < 0 || i >= nx) return -1; id += sx; mx += tx; f = dx > 0 ? 1 : 0; } else if (my < mz) { j += sy; if (j < 0 || j >= ny) return -1; id += layer; my += ty; f = dy > 0 ? 3 : 2; } else { k += sz; if (k < 0 || k >= nz) return -1; id += row; mz += tz; f = dz > 0 ? 5 : 4; }
      const o = solid[id]; if (o && (o === 255 || o > (Math.imul(id ^ luck, 0x9E3779B1) >>> 24))) return (this.slot[id] - 1) * 6 + f;
    }
  }
}
