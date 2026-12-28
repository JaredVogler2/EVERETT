// A growing heap of corners and triangles, reused from one person to the next,
// and the plain arrays that go to the graphics card.

/** Families of surface, as the shader is told them. What cloth is made of is looked up by garment. */
export const PART = { skin: 0, eye: 1, teeth: 2, gum: 3, hair: 4, cap: 5, cloth: 6, wet: 7, /** the skin of your own arms */ own: 8 } as const;
export interface Lump {
  position: Float32Array; /** x y z, one to spare */ normal: Int8Array; /** which way a hair runs */ along: Int8Array; uv: Uint16Array; skinIndex: Uint8Array; skinWeight: Uint8Array;
  /** family, which garment, how loose, how much sky the hat leaves */ part: Uint8Array;
  /** skin and cloth: how open, how high off the floor, 0, chance. hair: how open, how far along, how solid, chance */ tint: Uint8Array;
  /** place in the table of face movements, or 65535; and one to spare */ face: Uint16Array;
  index: Uint16Array;
  /** first index and count: near skin, near cloth, near hair, everything middling, everything far */ runs: number[][];
}
export const RUNS = 5;

export class Pile {
  private cap = 0; n = 0; p = new Float32Array(0); nor = new Int8Array(0); al = new Int8Array(0); uv = new Uint16Array(0); si = new Uint8Array(0); sw = new Uint8Array(0); part = new Uint8Array(0); tint = new Uint8Array(0); face = new Uint16Array(0);
  readonly runs: { a: Uint32Array; n: number }[] = Array.from({ length: RUNS }, () => ({ a: new Uint32Array(4096), n: 0 }));
  constructor() { this.room(16384); }
  clear() { this.n = 0; for (const r of this.runs) r.n = 0; }
  /** Make sure that this many more corners fit. */
  room(more: number) {
    const need = this.n + more; if (need <= this.cap) return; let c = this.cap || 1024; while (c < need) c *= 2; const g = <T extends Float32Array | Int8Array | Uint8Array | Uint16Array>(a: T, k: number, o: T): T => { o.set(a.subarray(0, this.n * k) as never); return o; };
    this.p = g(this.p, 3, new Float32Array(c * 3)); this.nor = g(this.nor, 4, new Int8Array(c * 4)); this.al = g(this.al, 4, new Int8Array(c * 4)); this.uv = g(this.uv, 2, new Uint16Array(c * 2)); this.si = g(this.si, 4, new Uint8Array(c * 4)); this.sw = g(this.sw, 4, new Uint8Array(c * 4)); this.part = g(this.part, 4, new Uint8Array(c * 4)); this.tint = g(this.tint, 4, new Uint8Array(c * 4)); this.face = g(this.face, 2, new Uint16Array(c * 2)); this.cap = c;
  }
  /** Places and outward directions come from tables; everything else is filled in by whoever called. Returns the corner. */
  put(P: ArrayLike<number>, N: ArrayLike<number>, i: number): number { const v = this.n++, a = v * 3, b = v * 4, j = i * 3; this.p[a] = P[j]; this.p[a + 1] = P[j + 1]; this.p[a + 2] = P[j + 2]; this.nor[b] = Math.round(N[j] * 127); this.nor[b + 1] = Math.round(N[j + 1] * 127); this.nor[b + 2] = Math.round(N[j + 2] * 127); this.nor[b + 3] = 127; return v; }
  /** Another layer of the same cloth, with exactly the same skinning. */
  inset(v: number, depth: number): number {
    this.room(1);
    const u = this.n++;
    for (const a of [this.nor, this.al, this.si, this.sw, this.part, this.tint]) a.copyWithin(4 * u, 4 * v, 4 * v + 4);
    for (const a of [this.uv, this.face]) a.copyWithin(2 * u, 2 * v, 2 * v + 2);
    for (let j = 0; j < 3; j++) this.p[3 * u + j] = this.p[3 * v + j] - this.nor[4 * v + j] * depth / 127;
    return u;
  }
  /** Three corners in one place, or in one line, are not a face. */
  tri(run: number, a: number, b: number, c: number) { const p = this.p, i = a * 3, j = b * 3, k = c * 3, ux = p[j] - p[i], uy = p[j + 1] - p[i + 1], uz = p[j + 2] - p[i + 2], vx = p[k] - p[i], vy = p[k + 1] - p[i + 1], vz = p[k + 2] - p[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 5e-20) return; const r = this.runs[run]; if (r.n + 3 > r.a.length) { const o = new Uint32Array(r.a.length * 2); o.set(r.a); r.a = o; } r.a[r.n++] = a; r.a[r.n++] = b; r.a[r.n++] = c; }

  /** Only the corners that are used, in the order the triangles ask for them. lift: metres to raise everything by. */
  fire(lift: number): Lump {
    const map = new Int32Array(this.n).fill(-1), from: number[] = []; let t = 0; for (const r of this.runs) t += r.n; const all = new Uint32Array(t), runs: number[][] = []; let k = 0; for (const r of this.runs) { runs.push([k, r.n]); for (let i = 0; i < r.n; i++) { const v = r.a[i]; let m = map[v]; if (m < 0) { m = map[v] = from.length; from.push(v); } all[k++] = m; } }
    const n = from.length; if (n > 65534) throw new Error('too many corners: ' + n); const o: Lump = { position: new Float32Array(n * 3), normal: new Int8Array(n * 4), along: new Int8Array(n * 4), uv: new Uint16Array(n * 2), skinIndex: new Uint8Array(n * 4), skinWeight: new Uint8Array(n * 4), part: new Uint8Array(n * 4), tint: new Uint8Array(n * 4), face: new Uint16Array(n * 2), index: Uint16Array.from(all), runs };
    for (let i = 0; i < n; i++) {
      const v = from[i]; for (let c = 0; c < 3; c++) o.position[i * 3 + c] = this.p[v * 3 + c]; o.position[i * 3 + 1] += lift; for (let c = 0; c < 4; c++) { const a = i * 4 + c, b = v * 4 + c; o.normal[a] = this.nor[b]; o.along[a] = this.al[b]; o.skinIndex[a] = this.si[b]; o.skinWeight[a] = this.sw[b]; o.part[a] = this.part[b]; o.tint[a] = this.tint[b]; } o.uv[i * 2] = this.uv[v * 2]; o.uv[i * 2 + 1] = this.uv[v * 2 + 1]; o.face[i * 2] = this.face[v * 2]; o.face[i * 2 + 1] = this.face[v * 2 + 1];
    }
    return o;
  }
}
