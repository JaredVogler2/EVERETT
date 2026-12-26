// Hair as it comes out of the file: every lock is a line of places over the
// head with a width and a patch of the hair picture. Here the lines are laid on
// the head they grow from and opened out into narrow strips, caps and ropes.
import { PART, type Pile } from './pile.ts';
import { SHEET, TILES, TILE_NAMES, type TileName } from './tiles.ts';

/** What a style is made of. Numbers per lock and per place on it. */
export interface Locks {
  /** Per lock: kind (0 strip, 1 rope, 2 one column of a cap), places, tile, shown at (bits: 1 near, 2 middling, 4 far), sides or columns, how often the tile repeats along it (eighths). */
  lock: Uint8Array;
  /** Per place: three head points, two shares (255), roll (127 = half a turn), shade of what lies above (255 open), width (quarter millimetres), how solid (255). */
  tie: Uint16Array; share: Uint8Array; roll: Int8Array; open: Uint8Array; wide: Uint8Array; solid: Uint8Array;
  /** Per place: how far along the normal and what else, in twentieths of a millimetre. */
  off: Int16Array;
  /** Per place: how much hangs free of the head (255 all). */
  hang: Uint8Array;
}
/** What a hat does to the hair under it: per row of the head how far out the cloth lies (metres, Infinity where there is none) and how far that is from its edge. */
export interface Under { deep: Float32Array; edge: Float32Array; /** metres from the brim, for what is outside it */ rim: Float32Array }
export interface Combing {
  /** volume, 1 as it was cut */ full?: number; /** width of every lock, 1 as cut */ thick?: number; /** share of the loose locks to keep; the rest get wider for it */ keep?: number; /** tight curls instead of straight ones */ kink?: boolean; /** what it is: 0 scalp, 1 beard, 2 brows, 3 lashes */ what?: number; under?: Under | null;
  /** row of the body to place in the table of face movements */ face?: Uint16Array; /** keep out of the clothes: metres to push a place outward, by its place in the world */ clear?: (x: number, y: number, z: number, out: number[]) => void;
  bones: { head: number; tail: number; tail2: number };
}
const near = (a: number, b: number, t: number): number => a + (b - a) * t, i8 = (x: number) => Math.max(-127, Math.min(127, Math.round(x * 127)));
const KINK: Partial<Record<TileName, TileName>> = { cap: 'fuzz', s1: 'k1', s2: 'k2', s3: 'k1', s4: 'k2', w1: 'k1', w2: 'k2' };
/** How many triangles a style draws at a distance: loose locks and caps. */
export function weigh(L: Locks, level: number): [number, number] {
  let loose = 0, cap = 0; for (let k = 0; k < L.lock.length; k += 6) { if (!(L.lock[k + 3] & level)) continue; const n = L.lock[k + 1] - 1, sides = L.lock[k + 4]; if (L.lock[k] === 0) loose += n * 2; else if (L.lock[k] === 1) loose += n * 2 * sides; else cap += n * 2 * (sides - 1) / sides; } return [loose, cap];
}
const pts: number[][] = [], NOR = [0, 0, 0], SHIFT = [0, 0, 0];

/**
 * Lay one style on a head and open it out. at: rest places, metres, by row. nor: their normals. s: size against the head it was cut on.
 * level: 1 near, 2 middling, 4 far. Triangles go to `run` of the pile.
 */
export function grow(pile: Pile, run: number, L: Locks, at: Float32Array, nor: Float32Array, s: number, level: number, o: Combing): void {
  const what = o.what ?? 0, full = o.full ?? 1, keep = o.keep ?? 1, thick = (o.thick ?? 1) * (keep < 1 ? Math.min(1.4, 1 / Math.sqrt(keep)) : 1), U = o.under, bones = o.bones;
  /** Place, normal, nearest row, 1 where it is well under a hat, how far off the head, and how flat a hat presses it. */
  const place = (e: number, out: number[]): void => {
    const ra = L.tie[e * 3], rb = L.tie[e * 3 + 1], rc = L.tie[e * 3 + 2], a = ra * 3, b = rb * 3, c = rc * 3, v = L.share[e * 2] / 255, w = L.share[e * 2 + 1] / 255, u = 1 - v - w; let nx = nor[a] * u + nor[b] * v + nor[c] * w, ny = nor[a + 1] * u + nor[b + 1] * v + nor[c + 1] * w, nz = nor[a + 2] * u + nor[b + 2] * v + nor[c + 2] * w; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const k = 5e-5 * s; let d = L.off[e * 4] * k * full, r1 = L.off[e * 4 + 1] * k, r2 = L.off[e * 4 + 2] * k, r3 = L.off[e * 4 + 3] * k, hid = 0, flat = 0;
    if (U) { const front = what === 0 && nz > .16 && Math.abs(nx) < .90; let cov = 0, dep = 0, ed = 0; for (const [r, q] of [[ra, u], [rb, v], [rc, w]] as const) if (U.deep[r] < 1) { cov += q; dep += q * U.deep[r]; ed += q * U.edge[r]; } if (cov > .3) { /* flat on the skull, however high the crown over it is: what comes out under the band has to pass inside it */ const most = Math.max(.0008, Math.min(.0030 * s, dep / cov * s - .0045)); flat = Math.min(1, cov * 1.6); if (d > most) d = near(d, most, flat); { const t = Math.min(1, cov * 1.3) * .96; r1 *= 1 - t; r2 *= 1 - t; r3 *= 1 - t; } hid = front || cov > .95 && ed > .010 ? 1 : 0; } else { /* pressed flat beside the brim, so that nothing springs up through it */ const t = Math.min(1, (U.rim[ra] * u + U.rim[rb] * v + U.rim[rc] * w) / (.040 * s)); if (t < 1) { flat = 1 - t; d = near(Math.min(d, .003 * s), d, t); const q = near(.15, 1, t); r1 *= q; r2 *= q; r3 *= q; } /* and none at all on the forehead under it */ if (t < 1 && front) hid = 1; } }
    out[0] = at[a] * u + at[b] * v + at[c] * w + nx * d + r1; out[1] = at[a + 1] * u + at[b + 1] * v + at[c + 1] * w + ny * d + r2; out[2] = at[a + 2] * u + at[b + 2] * v + at[c + 2] * w + nz * d + r3; out[3] = nx; out[4] = ny; out[5] = nz; out[6] = u >= v && u >= w ? ra : v >= w ? rb : rc; out[7] = hid; out[8] = Math.hypot(d, r1, r2, r3); out[9] = flat;
    if (o.clear) { o.clear(out[0], out[1], out[2], SHIFT); out[0] += SHIFT[0]; out[1] += SHIFT[1]; out[2] += SHIFT[2]; }
  };
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, tx: number, ty: number, tz: number, u: number, v: number, e: number, t: number, seed: number, row: number, family: number): number => {
    const P = pile, n = P.n++, a = n * 4; P.p[n * 3] = x; P.p[n * 3 + 1] = y; P.p[n * 3 + 2] = z; let l = Math.hypot(nx, ny, nz) || 1; P.nor[a] = i8(nx / l); P.nor[a + 1] = i8(ny / l); P.nor[a + 2] = i8(nz / l); P.nor[a + 3] = 127; l = Math.hypot(tx, ty, tz) || 1; P.al[a] = i8(tx / l); P.al[a + 1] = i8(ty / l); P.al[a + 2] = i8(tz / l); P.al[a + 3] = 127; P.uv[n * 2] = Math.round(u * 65535); P.uv[n * 2 + 1] = Math.round(v * 65535);
    const h = L.hang[e], q = Math.max(0, Math.min(255, h * 2)), b = Math.max(0, h * 2 - 255), w2 = Math.round(b), w1 = Math.round(q * (255 - b) / 255); P.si[a] = bones.head; P.si[a + 1] = bones.tail; P.si[a + 2] = bones.tail2; P.si[a + 3] = 0; P.sw[a] = 255 - w1 - w2; P.sw[a + 1] = w1; P.sw[a + 2] = w2; P.sw[a + 3] = 0;
    P.part[a] = family; P.part[a + 1] = what; P.part[a + 2] = Math.round(Math.min(1, t * .3 + h / 255 * .7) * 255 * (family === PART.hair ? .5 : 0)); P.part[a + 3] = 255; P.tint[a] = L.open[e]; P.tint[a + 1] = Math.round(t * 255); P.tint[a + 2] = L.solid[e]; P.tint[a + 3] = seed; P.face[n * 2] = o.face ? o.face[row] : 65535; P.face[n * 2 + 1] = 0; return n;
  };
  void NOR; let e = 0; const locks = L.lock.length / 6; let cap: number[][] = [], capHid: number[][] = [];
  for (let k = 0; k < locks; k++) {
    let name = TILE_NAMES[L.lock[k * 6 + 2]]; if (o.kink) name = KINK[name] ?? name; const kind = L.lock[k * 6], n = L.lock[k * 6 + 1], tile = TILES[name], shown = L.lock[k * 6 + 3], sides = L.lock[k * 6 + 4], many = L.lock[k * 6 + 5] / 8, e0 = e; e += n; if (!(shown & level) || keep < 1 && kind !== 2 && k * .6180339 % 1 >= keep) continue; const seed = (k * 73 + 19) & 255;
    let gone = 0; for (let i = 0; i < n; i++) { place(e0 + i, pts[i] ??= []); gone += pts[i][7]; } if (gone === n && kind !== 2) continue; if (what === 2 && kind === 2 && n === 3) for (const i of [0, 2]) for (let c = 0; c < 3; c++) pts[i][c] = near(pts[1][c], pts[i][c], thick); pile.room(n * Math.max(2, sides + 1));
    const col: number[] = []; for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[Math.min(n - 1, i + 1)], b = pts[Math.max(0, i - 1)], t = i / (n - 1), E = e0 + i; let tx = q[0] - b[0], ty = q[1] - b[1], tz = q[2] - b[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let sx = ty * p[5] - tz * p[4], sy = tz * p[3] - tx * p[5], sz = tx * p[4] - ty * p[3]; const m = Math.hypot(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m; const ux = sy * tz - sz * ty, uy = sz * tx - sx * tz, uz = sx * ty - sy * tx, a = L.roll[E] / 127 * Math.PI * (1 - .92 * p[9]), ca = Math.cos(a), sa = Math.sin(a), X = sx * ca + ux * sa, Y = sy * ca + uy * sa, Z = sz * ca + uz * sa, ox = ux * ca - sx * sa, oy = uy * ca - sy * sa, oz = uz * ca - sz * sa, w = L.wide[E] * 2.5e-4 * s * (kind === 0 ? thick : 1 - .55 * p[9]), u0 = tile[0] / SHEET, u1 = (tile[0] + tile[2]) / SHEET, v0 = tile[1] / SHEET, v1 = (tile[1] + tile[3]) / SHEET;
      if (kind === 0) { const f = seed & 1, v = near(v0, v1, Math.min(.998, t * many)), g = .20; for (const r of [-1, 1]) col.push(put(p[0] + X * w * r / 2, p[1] + Y * w * r / 2, p[2] + Z * w * r / 2, ox * .30 + p[3] * .85 + X * r * g, oy * .30 + p[4] * .85 + Y * r * g, oz * .30 + p[5] * .85 + Z * r * g, tx, ty, tz, near(u0, u1, (r > 0) === !!f ? .985 : .015), v, E, t, seed, p[6], PART.hair)); }
      else if (kind === 1) for (let j = 0; j <= sides; j++) { const b2 = j / sides * Math.PI * 2, c = Math.cos(b2), d = Math.sin(b2), nx = X * c + ox * d, ny = Y * c + oy * d, nz = Z * c + oz * d, turn = near(u0, u1, .01 + .98 * (sides === 2 ? Math.abs(1 - j) : (j / sides * (tile === TILES.plait ? 2 : 1)) % 1.0001)), f = t * many, v = near(v0, v1, .004 + .992 * (f - Math.floor(f * .9999))); col.push(put(p[0] + nx * w / 2, p[1] + ny * w / 2, p[2] + nz * w / 2, nx, ny, nz, tx, ty, tz, turn, v, E, t, seed, p[6], PART.hair)); }
      else { const f = cap.length / Math.max(1, sides - 1) * many, v = near(v0, v1, .01 + .98 * Math.min(1, L.roll[E] / 127)); /* to and fro across the tile, so that it never jumps */ col.push(put(p[0], p[1], p[2], p[3], p[4], p[5], tx, ty, tz, near(u0, u1, /^[sw]\d/.test(name) ? /* a lock is bare along its edges */ .24 + .52 * (1 - Math.abs(f % 2 - 1)) : .004 + .992 * (1 - Math.abs(f % 2 - 1))), v, E, t, 90, p[6], PART.cap)); }
    }
    if (kind === 0) for (let i = 0; i < n - 1; i++) { if (pts[i][7] && pts[i + 1][7]) continue; const a = col[i * 2]; pile.tri(run, a, a + 1, a + 2); pile.tri(run, a + 1, a + 3, a + 2); }
    else if (kind === 1) { const w = sides + 1; for (let i = 0; i < n - 1; i++) if (!(pts[i][7] && pts[i + 1][7])) for (let j = 0; j < sides; j++) { const a = col[i * w + j], b = col[i * w + j + 1], c = col[(i + 1) * w + j], d = col[(i + 1) * w + j + 1]; pile.tri(run, a, b, c); pile.tri(run, b, d, c); } }
    else { cap.push(col); capHid.push(pts.slice(0, n).map(p => p[7])); if (cap.length === sides) { for (let j = 0; j < cap.length - 1; j++) { const A = cap[j], B = cap[j + 1], hA = capHid[j], hB = capHid[j + 1]; for (let i = 0; i < n - 1; i++) { if (hA[i] && hA[i + 1] && hB[i] && hB[i + 1]) continue; pile.tri(run, A[i], B[i], A[i + 1]); pile.tri(run, B[i], B[i + 1], A[i + 1]); } } cap = []; capHid = []; } }
  }
}
