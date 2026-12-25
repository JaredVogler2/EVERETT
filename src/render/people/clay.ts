// The bench the figures are modelled on: a growing heap of vertices, and a few
// soft solids to press them against. No three.js, so it can run in a worker.

/** Which joints pull on a vertex, and how hard. */
export type Pull = readonly [bone: number, weight: number];

export const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 below a, 1 above b, eased between. Works with a > b too. */
export const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** A soft bump, 1 at c and 0 beyond w. */
export const bump = (x: number, c: number, w: number) => { const t = 1 - Math.abs(x - c) / w; return t <= 0 ? 0 : t * t * (3 - 2 * t); };

// ---- soft solids. All return signed distance, near enough, in whatever unit goes in.
/** Union with a fillet of about k. */
export const join = (a: number, b: number, k: number) => { const h = k - Math.abs(a - b); return h <= 0 ? (a < b ? a : b) : (a < b ? a : b) - h * h / (4 * k); };
/** Intersection with an eased edge. */
export const both = (a: number, b: number, k: number) => { const h = k - Math.abs(a - b); return h <= 0 ? (a > b ? a : b) : (a > b ? a : b) + h * h / (4 * k); };
export const carve = (a: number, b: number, k: number) => both(a, -b, k);
export const egg = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = Math.sqrt(a * a + b * b + c * c);
  if (k < 1e-6) return -Math.min(rx, ry, rz);
  const p = a / rx, q = b / ry, r = c / rz;
  return k * (k - 1) / Math.sqrt(p * p + q * q + r * r);
};
/** A rounded stick whose thickness runs from ra to rb. */
export const stick = (x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, ra: number, rb: number) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az;
  let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const u = px - dx * t, v = py - dy * t, w = pz - dz * t;
  return Math.sqrt(u * u + v * v + w * w) - (ra + (rb - ra) * t);
};
export type Field = (x: number, y: number, z: number) => number;

/** Slide along a line until the skin of a solid is met. Starts `out` away and comes in. */
export function press(f: Field, p: Float64Array | number[], i: number, ex: number, ey: number, ez: number, out: number, steps = 12): void {
  const x = p[i], y = p[i + 1], z = p[i + 2];
  let t = out, d = f(x + ex * t, y + ey * t, z + ez * t), a = t, fa = d, b = NaN, fb = 0;
  for (let n = 0; n < steps && Math.abs(d) > 0.012; n++) {
    if (d > 0) { a = t; fa = d; } else { b = t; fb = d; }
    if (b === b && fa > 0) { const s = a + (b - a) * fa / (fa - fb); t = n & 1 ? s : (s + (a + b) / 2) / 2; } else t -= d * (d > 0 ? 0.96 : 1.2);
    d = f(x + ex * t, y + ey * t, z + ez * t);
    if (t < -out * 2.2) break;
  }
  p[i] = x + ex * t; p[i + 1] = y + ey * t; p[i + 2] = z + ez * t;
}
/** Nudge a point onto the nearest skin, following the slope of the solid. */
export function settle(f: Field, p: Float64Array | number[], i: number, off = 0, steps = 4, e = 0.4): void {
  for (let n = 0; n < steps; n++) {
    const x = p[i], y = p[i + 1], z = p[i + 2], d = f(x, y, z) - off;
    if (Math.abs(d) < e * 0.03) return;
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1, k = d / l;
    p[i] = x - gx * k; p[i + 1] = y - gy * k; p[i + 2] = z - gz * k;
  }
}

// ---- colour, in the 0..1 screen values the paint shader expects
export type RGB = [number, number, number];
export const rgb = (hex: number): RGB => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
export const tint = (c: RGB, r: number, g = r, b = r): RGB => [clamp(c[0] * r), clamp(c[1] * g), clamp(c[2] * b)];
export const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const luma = (c: RGB) => c[0] * .3 + c[1] * .59 + c[2] * .11;

export interface Lump {
  position: Float32Array; normal: Int8Array; color: Uint8Array; aux: Uint8Array; uv: Float32Array;
  skinIndex: Uint8Array; skinWeight: Uint8Array; index: Uint16Array;
}

export class Clay {
  n = 0; ni = 0;
  p = new Float64Array(3 * 6000); c = new Float32Array(3 * 6000); ao = new Float32Array(6000); uv = new Float32Array(2 * 6000);
  mat = new Uint8Array(6000); glow = new Uint8Array(6000); wind = new Uint8Array(6000);
  bi = new Uint8Array(4 * 6000); bw = new Float32Array(4 * 6000);
  /** Vertices that share a normal although they are painted apart. Points at the first of them. */
  same = new Int32Array(6000);
  /** How far a corner should take the light as its neighbours do, 0..1. For creases that would otherwise glint. */
  calm = new Float32Array(6000);
  idx = new Uint32Array(3 * 12000);
  // brush
  private r = 1; private g = 1; private b = 1; private m = 0; private gl = 0; private wd = 0;

  brush(c: RGB, m: number, glow = 0, wind = 0): this { this.r = c[0]; this.g = c[1]; this.b = c[2]; this.m = m; this.gl = Math.round(glow * 255); this.wd = Math.round(wind * 255); return this; }
  private grow() {
    const up = <T extends Float64Array | Float32Array | Uint8Array | Int32Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * 2); b.set(a as never); return b; };
    this.p = up(this.p); this.c = up(this.c); this.ao = up(this.ao); this.uv = up(this.uv); this.mat = up(this.mat); this.glow = up(this.glow); this.wind = up(this.wind); this.bi = up(this.bi); this.bw = up(this.bw); this.same = up(this.same); this.calm = up(this.calm);
  }
  vert(x: number, y: number, z: number, u = 0, v = 0): number {
    const i = this.n++;
    if (i >= this.ao.length) this.grow();
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.c[i * 3] = this.r; this.c[i * 3 + 1] = this.g; this.c[i * 3 + 2] = this.b;
    this.ao[i] = 1; this.uv[i * 2] = u; this.uv[i * 2 + 1] = v; this.mat[i] = this.m; this.glow[i] = this.gl; this.wind[i] = this.wd; this.same[i] = i; this.calm[i] = 0;
    this.bi.fill(0, i * 4, i * 4 + 4); this.bw.fill(0, i * 4, i * 4 + 4);
    return i;
  }
  /** Another vertex in the same place, for a clean paint line. Keeps one normal unless `crease`. */
  twin(i: number, crease = false): number {
    const p = this.p, j = this.vert(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], this.uv[i * 2], this.uv[i * 2 + 1]);
    for (let k = 0; k < 4; k++) { this.bi[j * 4 + k] = this.bi[i * 4 + k]; this.bw[j * 4 + k] = this.bw[i * 4 + k]; }
    if (!crease) this.same[j] = this.same[i];
    return j;
  }
  paint(i: number, c: RGB) { this.c[i * 3] = c[0]; this.c[i * 3 + 1] = c[1]; this.c[i * 3 + 2] = c[2]; }
  /** Wash a colour over what is already there. */
  wash(i: number, c: RGB, t: number) { for (let k = 0; k < 3; k++) this.c[i * 3 + k] = mix(this.c[i * 3 + k], c[k], t); }
  scale(i: number, r: number, g = r, b = r) { this.c[i * 3] = clamp(this.c[i * 3] * r); this.c[i * 3 + 1] = clamp(this.c[i * 3 + 1] * g); this.c[i * 3 + 2] = clamp(this.c[i * 3 + 2] * b); }
  dim(i: number, k: number) { this.ao[i] = clamp(this.ao[i] * k); }
  /** Add a joint's pull. The four strongest are kept and normalised at the end. */
  pull(i: number, bone: number, w: number) {
    if (w <= 1e-4) return;
    const q = i * 4; let low = 0;
    for (let k = 0; k < 4; k++) { if (this.bw[q + k] > 0 && this.bi[q + k] === bone) { this.bw[q + k] += w; return; } if (this.bw[q + k] < this.bw[q + low]) low = k; }
    if (this.bw[q + low] < w) { this.bi[q + low] = bone; this.bw[q + low] = w; }
  }
  free(i: number) { this.bw.fill(0, i * 4, i * 4 + 4); }
  tri(a: number, b: number, c: number) {
    if (a === b || b === c || a === c) return;
    if (this.ni + 3 > this.idx.length) { const t = new Uint32Array(this.idx.length * 2); t.set(this.idx); this.idx = t; }
    this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c;
  }
  /** Counter-clockwise from outside. Split along the shorter diagonal so folds stay clean. */
  quad(a: number, b: number, c: number, d: number) {
    if (this.gap(a, c) <= this.gap(b, d)) { this.tri(a, b, c); this.tri(a, c, d); } else { this.tri(a, b, d); this.tri(b, c, d); }
  }
  gap(a: number, b: number) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
  /** Join two rows of vertices. Row b lies further along; the pair reads counter-clockwise a → b from outside. */
  band(a: ArrayLike<number>, b: ArrayLike<number>, closed: boolean, flip = false) {
    const n = a.length, m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const j = (i + 1) % n; if (flip) this.quad(a[i], b[i], b[j], a[j]); else this.quad(a[i], a[j], b[j], b[i]); }
  }
  cap(ring: ArrayLike<number>, x: number, y: number, z: number, flip = false): number {
    const m = this.vert(x, y, z), n = ring.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (flip) this.tri(m, ring[j], ring[i]); else this.tri(m, ring[i], ring[j]); }
    return m;
  }

  /** Throw away faces with nothing in them, and then the corners nothing uses any more. */
  pack(): void {
    { const { p, idx } = this; let m = 0; for (let t = 0; t < this.ni; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 1e-6) continue; if (m !== t) { idx[m] = idx[t]; idx[m + 1] = idx[t + 1]; idx[m + 2] = idx[t + 2]; } m += 3; } this.ni = m; }
    const to = new Int32Array(this.n).fill(-1), root = new Map<number, number>(), { p, c, ao, uv, mat, glow, wind, bi, bw, same, calm, idx } = this; let n = 0; for (let t = 0; t < this.ni; t++) to[idx[t]] = 0;
    for (let i = 0; i < this.n; i++) { if (to[i] < 0) continue; const j = n++; to[i] = j; for (let e = 0; e < 3; e++) { p[j * 3 + e] = p[i * 3 + e]; c[j * 3 + e] = c[i * 3 + e]; } for (let e = 0; e < 4; e++) { bi[j * 4 + e] = bi[i * 4 + e]; bw[j * 4 + e] = bw[i * 4 + e]; } uv[j * 2] = uv[i * 2]; uv[j * 2 + 1] = uv[i * 2 + 1]; ao[j] = ao[i]; mat[j] = mat[i]; glow[j] = glow[i]; wind[j] = wind[i]; calm[j] = calm[i]; const r = same[i], had = root.get(r); if (had === undefined) { root.set(r, j); same[j] = j; } else same[j] = had; }
    for (let t = 0; t < this.ni; t++) idx[t] = to[idx[t]]; this.n = n;
  }

  /** Normals from the finished surface, weighted by the angle each face makes at the corner. */
  normals(): Float32Array {
    const p = this.p, same = this.same, out = new Float32Array(this.n * 3), idx = this.idx;
    for (let t = 0; t < this.ni; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], wx = p[c] - p[b], wy = p[c + 1] - p[b + 1], wz = p[c + 2] - p[b + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-14) continue;
      nx /= l; ny /= l; nz /= l;
      const lu = Math.sqrt(ux * ux + uy * uy + uz * uz), lv = Math.sqrt(vx * vx + vy * vy + vz * vz), lw = Math.sqrt(wx * wx + wy * wy + wz * wz);
      const A = Math.acos(clamp((ux * vx + uy * vy + uz * vz) / (lu * lv), -1, 1)), B = Math.acos(clamp(-(ux * wx + uy * wy + uz * wz) / (lu * lw), -1, 1)), C = Math.PI - A - B;
      const i = same[idx[t]] * 3, j = same[idx[t + 1]] * 3, k = same[idx[t + 2]] * 3;
      out[i] += nx * A; out[i + 1] += ny * A; out[i + 2] += nz * A; out[j] += nx * B; out[j + 1] += ny * B; out[j + 2] += nz * B; out[k] += nx * C; out[k + 1] += ny * C; out[k + 2] += nz * C;
    }
    const level = () => { for (let i = 0; i < this.n; i++) { const s = same[i] * 3; if (s !== i * 3) { out[i * 3] = out[s]; out[i * 3 + 1] = out[s + 1]; out[i * 3 + 2] = out[s + 2]; } } for (let i = 0; i < this.n * 3; i += 3) { const l = Math.sqrt(out[i] * out[i] + out[i + 1] * out[i + 1] + out[i + 2] * out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; } };
    level(); const calm = new Float32Array(this.n); let some = false; for (let i = 0; i < this.n; i++) if (this.calm[i] > 0) { some = true; calm[same[i]] = Math.max(calm[same[i]], this.calm[i]); }
    if (some) for (let pass = 0, sum = new Float32Array(this.n * 3); pass < 2; pass++) {
      sum.fill(0); for (let t = 0; t < this.ni; t++) { const a = same[idx[t]], b = same[idx[t % 3 === 2 ? t - 2 : t + 1]]; if (calm[a] > 0) for (let e = 0; e < 3; e++) sum[a * 3 + e] += out[b * 3 + e]; if (calm[b] > 0) for (let e = 0; e < 3; e++) sum[b * 3 + e] += out[a * 3 + e]; }
      for (let i = 0; i < this.n; i++) if (calm[i] > 0) { const l = Math.hypot(sum[i * 3], sum[i * 3 + 1], sum[i * 3 + 2]); if (l > 1e-6) for (let e = 0; e < 3; e++) out[i * 3 + e] = mix(out[i * 3 + e], sum[i * 3 + e] / l, calm[i]); } level();
    }
    return out;
  }
  fire(nor = this.normals(), sky = 255): Lump {
    const n = this.n, out: Lump = { position: new Float32Array(n * 3), normal: new Int8Array(n * 4), color: new Uint8Array(n * 4), aux: new Uint8Array(n * 4), uv: this.uv.slice(0, n * 2), skinIndex: new Uint8Array(n * 4), skinWeight: new Uint8Array(n * 4), index: new Uint16Array(this.ni) };
    for (let i = 0; i < n * 3; i++) out.position[i] = this.p[i];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { out.normal[i * 4 + k] = Math.round(nor[i * 3 + k] * 127); out.color[i * 4 + k] = Math.round(clamp(this.c[i * 3 + k]) * 255); }
      out.color[i * 4 + 3] = Math.round(clamp(this.ao[i]) * 255);
      out.aux[i * 4] = this.mat[i]; out.aux[i * 4 + 1] = this.glow[i]; out.aux[i * 4 + 2] = this.wind[i]; out.aux[i * 4 + 3] = sky;
      let sum = 0; for (let k = 0; k < 4; k++) sum += this.bw[i * 4 + k];
      let left = 255, big = 0;
      for (let k = 0; k < 4; k++) { const w = sum > 0 ? Math.round(this.bw[i * 4 + k] / sum * 255) : k ? 0 : 255; out.skinIndex[i * 4 + k] = this.bi[i * 4 + k]; out.skinWeight[i * 4 + k] = w; left -= w; if (w > out.skinWeight[i * 4 + big]) big = k; }
      out.skinWeight[i * 4 + big] += left;
    }
    for (let i = 0; i < this.ni; i++) out.index[i] = this.idx[i];
    return out;
  }
}
