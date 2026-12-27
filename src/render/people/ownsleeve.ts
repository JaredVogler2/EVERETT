// The sleeves on your own arms. The figure across the street has the same
// garments, but they were cut to be looked at from two meters; at forty
// centimeters a cuff has an edge with a thickness, stitches, a button, ribs,
// and a sleeve that has slid down into folds. So these are sewn again here,
// row by row round the arm: which garments, how long and how wide is what the
// figure really wears. Millimeters, on an arm lying straight: wrist at 0, z up
// the arm. Plain numbers.
import { armShares, pick } from './ownbody.ts';
import { OWN, OWN_BACK, OWN_BONES } from './ownrig.ts';
import { PART, type Pile } from './pile.ts';
import { clamp, mix, ramp } from './rig.ts';
import type { Worn } from './wear.ts';

export type Cut = 'shirt' | 'rib' | 'coat' | 'wide' | 'short';
/** One garment on this arm: which, where it ends, and how it is sewn. */
export interface Sleeve { worn: Worn; index: number; from: number; cut: Cut }
/** How each garment's sleeve is made. What is not here has none. */
const CUT: Record<string, Cut> = { shirt: 'shirt', blouse: 'shirt', jumper: 'rib', cardigan: 'rib', longtee: 'rib', suit: 'coat', uniform: 'coat', jacket: 'coat', peacoat: 'coat', raincoat: 'coat', nightshirt: 'wide', tee: 'short' };
export const cutOf = (name: string): Cut | null => CUT[name] ?? null;

/** Half the width and half the depth of the bare arm, and its middle, every so often. */
export interface Girth { step: number; w: Float32Array; d: Float32Array; x: Float32Array; y: Float32Array }
export function girthOf(P: Float32Array, to: number): Girth {
  const step = 12, n = Math.ceil(to / step) + 1, lo = new Float32Array(n * 4).fill(1e9), w = new Float32Array(n), d = new Float32Array(n), x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < P.length; i += 3) { const z = P[i + 2] * 1000 / step; for (const k of [Math.floor(z), Math.ceil(z)]) { if (k < 0 || k >= n) continue; const o = k * 4, X = P[i] * 1000, Y = P[i + 1] * 1000; lo[o] = Math.min(lo[o], X); lo[o + 1] = Math.min(lo[o + 1], -X); lo[o + 2] = Math.min(lo[o + 2], Y); lo[o + 3] = Math.min(lo[o + 3], -Y); } }
  for (let k = 0; k < n; k++) { const o = lo[k * 4] > 1e8 ? Math.max(0, k - 1) : k; if (o !== k) { w[k] = w[o]; d[k] = d[o]; x[k] = x[o]; y[k] = y[o]; continue; } w[k] = (-lo[k * 4 + 1] - lo[k * 4]) / 2; d[k] = (-lo[k * 4 + 3] - lo[k * 4 + 2]) / 2; x[k] = (-lo[k * 4 + 1] + lo[k * 4]) / 2; y[k] = (-lo[k * 4 + 3] + lo[k * 4 + 2]) / 2; }
  return { step, w, d, x, y };
}

/** z along the arm, clear of it by `off`, both in millimeters. */
interface Row { z: number; off: number; /** how much light gets there */ open?: number; /** the garment's second color */ two?: number; /** knitted ribs */ rib?: number; /** 0 none .. 1 full folds */ fold?: number; /** to the nearest line of stitches */ st?: number }
const TAU = Math.PI * 2, W = new Float32Array(OWN_BONES);

/** Sew what is to be seen of these garments, the innermost first. left: the arm is the left one. */
export function sew(pile: Pile, list: readonly Sleeve[], g: Girth, o: { s: 1 | -1; F: number; U: number; /** 1 for somebody 1.75 tall */ u: number; fine: boolean; rnd: (n: number) => number; old: number }): void {
  const { s, F, U, u, fine, rnd } = o, cols = fine ? 52 : 30, at = (a: Float32Array, z: number): number => { const k = clamp(z / g.step, 0, a.length - 1.001), i = Math.floor(k); return mix(a[i], a[i + 1], k - i); };
  list.forEach((l, order) => {
    const last = order === list.length - 1, over = last ? null : list[order + 1], z0 = l.from, r = (n: number) => rnd(1300 + n + l.index * 17 + (s < 0 ? 7 : 0)), knit = l.worn.of === 'knit', thick = { cotton: 1, denim: 1.7, wool: 2.1, knit: 2.3, leather: 1.6, coated: 1.2 }[l.worn.of as 'cotton'] ?? 1.2, p1 = r(1) * TAU, p2 = r(2) * TAU, p3 = r(3) * TAU, p4 = r(4) * TAU, rows: Row[] = [], stitched: number[] = [], button: [number, number, number, number][] = [];
    /** Folds: long ones slanting round the arm, short ones stacked where the sleeve is too long for it, and more where the arm bends. Out of the cloth is positive. */
    const crest = (p: number) => { const c = .5 + .5 * Math.cos(p); return c * c * 1.5 - .55; }, soft = l.cut === 'coat' ? 1.15 : knit ? .85 : l.cut === 'wide' ? 1.25 : 1, stack = l.cut === 'coat' ? 23 : knit ? 21 : 16, foldAt = (z: number, t: number, top: number): number => {
      const a = .5 + .5 * Math.sin(t + z / 61 + p1), b = .5 + .5 * Math.sin(2 * t - z / 47 + p2), low = Math.exp(-(((z - top) / (46 * u)) ** 2)), bend = Math.exp(-(((z - F) / (52 * u)) ** 2)), under = .5 - .5 * Math.cos(t - .5);
      return u * soft * (1.9 * crest(t + z / 38 + p1 + .7 * Math.sin(z / 29 + p3)) * (.35 + .65 * b) + 1.5 * crest(2 * t - z / 27 + p2 + .6 * Math.sin(t + p4)) * (.3 + .7 * a) + 2.3 * low * crest(z / stack * TAU + 1.5 * Math.sin(t + p3) + .7 * Math.sin(2 * t + p4)) * (.35 + .65 * a) * (.45 + .55 * under) + 2.8 * bend * crest(z / 25 * TAU + 1.3 * Math.sin(t + p4)) * under) * (1 + .35 * o.old);
    };
    const body = (from: number, off: (z: number) => number, fold = 1): void => { const gap = (fine ? 6 : 12) * u, end = F - 44 * u; for (let z = from; z < end; z += gap) rows.push({ z, off: off(z), fold: fold * ramp(from - 6, from + 20 * u, z) }); for (const e of fine ? [-44, -34, -25, -16, -8, 0, 8, 16, 26, 38, 54, 76] : [-44, -26, -10, 8, 26, 54]) if (F + e * u > from) rows.push({ z: F + e * u, off: off(F + e * u), fold }); for (const e of [.5, .7, .88]) if (F + U * e > from) rows.push({ z: F + U * e, off: off(F + U * e), fold }); };
    const lines = (...z: number[]) => { stitched.push(...z.map(x => z0 + x)); };
    /** Over the edge of the cloth: up inside, round, and out. off is where the outside is. */
    const edge = (off: number, deep: number, dark = .24, fold = .1) => { rows.push({ z: z0 + deep, off: off - thick * 1.7, open: dark * .4, fold }, { z: z0 + deep * .6, off: off - thick * 1.6, open: dark * .7, fold }, { z: z0 + deep * .3, off: off - thick * 1.4, open: dark, fold }, { z: z0 + 2.2, off: off - thick, open: dark + .22, fold }, { z: z0 + .5, off: off - thick * .85, open: .72, fold }, { z: z0, off: off - thick * .45, open: .95, fold }, { z: z0 + .5, off: off - thick * .1, fold }); };
    const hidden = over ? over.from + 34 : 0;
    switch (l.cut) {
      case 'shirt': { const len = (over ? 58 : 56) * u, off = 7.6 * u + 1; edge(off, 30); lines(3.2, len - 3.6); for (const z of [1.6, 3.2, 5.4, 9, len * .4, len * .7, len - 9, len - 6, len - 3.6, len - 1.4]) if (!over || z0 + z < hidden) rows.push({ z: z0 + z, off: off + 1.2 * Math.sin(Math.PI * z / len), fold: .10 }); button.push([z0 + len * .45, 2.52, off + 1.3, 5.4 * u]); if (over) break; rows.push({ z: z0 + len - .2, off: off - .1, open: .8 }, { z: z0 + len + .6, off: off - thick * 1.3, open: .55 }); const top = z0 + len; body(top + 4, z => off + u * (1.2 + 7.5 * ramp(top, top + 34 * u, z) - 2.0 * ramp(F * .55, F, z))); break; }
      case 'rib': { const len = (l.worn.name === 'longtee' ? 30 : 54) * u, off = (l.worn.name === 'longtee' ? 3.6 : 5.2) * u + thick, step = fine ? 7 : 14, rib = l.worn.name === 'longtee' ? .5 : 1; edge(off, 26, .24, .16); for (const row of rows) row.rib = rib; for (let z = 1.8; z < len; z += z < 4 ? 2.4 : step * u) if (!over || z0 + z < hidden) rows.push({ z: z0 + z, off: off + .3 + 1.6 * z / len, rib, fold: .16 }); if (over) break; const top = z0 + len; rows.push({ z: top, off: off + 2, rib, open: .72 }, { z: top + 1, off: off + 2.6, rib: rib * .4, open: .6 }, { z: top + .6, off: off + 4 * u, open: .74, fold: .2 }, { z: top + 2.6, off: off + 6.4 * u, open: .95, fold: .4 }, { z: top + 7, off: off + 8.6 * u, fold: .6 }); body(top + 12, z => off + u * (9.6 - 1.2 * ramp(top + 20 * u, top + 90 * u, z) + 2.4 * ramp(F * .5, F, z))); break; }
      case 'coat': { const off = (l.worn.name === 'suit' ? 15 : l.worn.name === 'uniform' ? 16.5 : l.worn.name === 'jacket' ? 17 : 19) * u, hem = (l.worn.name === 'suit' ? 34 : l.worn.name === 'raincoat' ? 28 : 42) * u; edge(off, 62, .16, .3); lines(...(l.worn.name === 'suit' ? [] : l.worn.name === 'jacket' ? [2.6, hem - 3, hem] : [hem])); for (const z of l.worn.name === 'jacket' ? [1.4, 2.6, 5, 11, 20, 29, hem - 7, hem - 3, hem - 1.5, hem, hem + 3] : [1.6, 5, 11, 20, 29, hem - 6, hem - 3, hem, hem + 3]) rows.push({ z: z0 + z, off: off + .5 + .5 * Math.sin(z / hem * 3), fold: .3 }); if (l.worn.name === 'suit' || l.worn.name === 'uniform' || l.worn.name === 'peacoat') for (let i = 0; i < (l.worn.name === 'suit' ? 3 : 2); i++) button.push([z0 + (20 + i * (l.worn.name === 'suit' ? 12 : 19)) * u, 2.45, off + 1.2, (l.worn.name === 'suit' ? 5 : 7.4) * u]); body(z0 + hem + 8 * u, z => off + u * (1 + 2.4 * ramp(F * .4, F * .85, z)), .95); break; }
      case 'wide': { const off = 13.5 * u, hem = 17 * u; edge(off, 40, .22, .35); lines(hem); for (const z of [1.6, 5 * u, 10 * u, hem - 3, hem, hem + 3]) rows.push({ z: z0 + z, off: off + .4, fold: .35 }); body(z0 + hem + 8 * u, z => off + u * (1.5 + 2.4 * Math.exp(-(((z - z0 - 60 * u) / (60 * u)) ** 2))), 1.15); break; }
      case 'short': { const off = 11 * u, hem = 19 * u; edge(off, 24, .24, .3); lines(hem - 1.2, hem + 1.2); for (const z of [1.6, 5 * u, 11 * u, hem - 4, hem - 1.2, hem, hem + 1.2, hem + 4]) rows.push({ z: z0 + z, off: off + .3, fold: .3 }); body(Math.max(z0 + hem + 8 * u, F + 30 * u), () => off + 1.2, .7); break; }
    }
    // whoever is small has less room between a hem and the next fold
    { let top = -1e9, first = rows.findIndex((x, i) => i > 3 && x.z > z0 + .4); if (first < 0) first = 0; for (let i = first; i < rows.length; i++) if (rows[i].z <= top - 2) { rows.splice(i, 1); i--; } else top = Math.max(top, rows[i].z); }
    // ---- to the pile
    const base: number[] = [], P: number[] = [], open: number[] = [], top = z0 + 60 * u, R0 = (at(g.w, 40) + at(g.d, 40)) / 2 + (l.cut === 'coat' ? 24 : 12) * u, nrows = rows.length, ncol = cols + 1, stitch = (z: number): number => { let d = 8; for (const q of stitched) d = Math.min(d, Math.abs(z - q)); return d; };
    for (const row of rows) { const w = at(g.w, row.z), d = at(g.d, row.z), cx = at(g.x, row.z), cy = at(g.y, row.z); for (let c = 0; c < ncol; c++) { const t = c / cols * TAU, f = (row.fold ?? 0) > 0 ? row.fold! * foldAt(row.z, t, top) : 0, a = Math.max(row.off * .35, row.off + f), slack = l.cut === 'coat' || l.cut === 'wide' ? row.off * .30 : 0; P.push((cx + Math.sin(t) * (w + a)) / 1000, (cy - slack * .5 + Math.cos(t) * (d + a + slack)) / 1000, row.z / 1000); open.push((row.open ?? 1) * clamp(1 + .10 * f / u, .55, 1)); } }
    const N = new Float32Array(P.length), tri: number[] = [], same = (i: number) => i % ncol === cols ? i - cols : i; for (let i = 0; i + 1 < nrows; i++) for (let c = 0; c < cols; c++) { const a = i * ncol + c, b = a + 1, d = a + ncol, e = d + 1; tri.push(a, d, b, b, d, e); }
    for (let k = 0; k < tri.length; k += 3) { const a = tri[k] * 3, b = tri[k + 1] * 3, c = tri[k + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, m = Math.sqrt(Math.hypot(x, y, z)) || 1; for (const v of [tri[k], tri[k + 1], tri[k + 2]]) { const i = same(v) * 3; N[i] += x / m; N[i + 1] += y / m; N[i + 2] += z / m; } } for (let i = 0; i < P.length / 3; i++) { const j = same(i) * 3, q = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; if (j === i * 3) { N[j] /= q; N[j + 1] /= q; N[j + 2] /= q; } else for (let c = 0; c < 3; c++) N[i * 3 + c] = N[j + c]; }
    if (s < 0) for (let i = 0; i < P.length; i += 3) { P[i] = -P[i]; N[i] = -N[i]; }
    pile.room(P.length / 3 + button.length * 6 * (fine ? 14 : 8)); const L = l.index, chance = Math.round(r(9) * 255), one = (P3: ArrayLike<number>, N3: ArrayLike<number>, i: number, z: number, uu: number, op: number, two: number, rib: number, st: number): number => {
      const v = pile.put(P3, N3, i), a = v * 4; W.fill(0); const zz = z / F; if (z > F + U * .5) { const t = ramp(F + U * .5, F + U * .88, z); W[OWN.up] = 1 - t; W[OWN_BACK] = t; } else armShares(Math.max(0, zz), W, 0, 1, F / 1000); pick(W, 0, pile.si, pile.sw, a); for (let k = 0; k < 4; k++) pile.al[a + k] = 0;
      pile.part[a] = PART.cloth; pile.part[a + 1] = L; pile.part[a + 2] = Math.round(rib * 255); pile.part[a + 3] = Math.round(clamp(st / 8, 0, 1) * 255); pile.tint[a] = Math.round(clamp(op, 0, 1) * 255); pile.tint[a + 1] = 140; pile.tint[a + 2] = Math.round(two * 255); pile.tint[a + 3] = chance; pile.uv[v * 2] = Math.round(clamp(uu / 1000, 0, 1) * 65535); pile.uv[v * 2 + 1] = Math.round(clamp((z + 60) / 1000, 0, 1) * 65535); pile.face[v * 2] = 65535; pile.face[v * 2 + 1] = 0; return v; };
    rows.forEach((row, i) => { for (let c = 0; c < ncol; c++) { const k = i * ncol + c; base.push(one(P, N, k, row.z, c / cols * TAU * R0, open[k], row.two ?? 0, row.rib ?? 0, row.st ?? stitch(row.z))); } }); for (let k = 0; k < tri.length; k += 3) if (s > 0) pile.tri(1, base[tri[k]], base[tri[k + 1]], base[tri[k + 2]]); else pile.tri(1, base[tri[k]], base[tri[k + 2]], base[tri[k + 1]]);
    // buttons: a rim, a dish, and a dark middle where the thread goes through
    if (!over || over.from > (button[0]?.[0] ?? 0)) for (const [z, t, off, rr] of button) {
      const w = at(g.w, z) + off + (l.cut === 'coat' ? foldAt(z, t, top) * .3 : 0), d = at(g.d, z) + off + (l.cut === 'coat' ? off * .3 + foldAt(z, t, top) * .3 : 0), cx = at(g.x, z) + Math.sin(t) * w, cy = at(g.y, z) - (l.cut === 'coat' ? off * .15 : 0) + Math.cos(t) * d; let nx = Math.sin(t) / w, ny = Math.cos(t) / d; const m = Math.hypot(nx, ny); nx /= m; ny /= m; const n = fine ? 14 : 8, ring = (q: number, h: number, tilt: number, op: number) => Array.from({ length: n }, (_, i) => { const e = i / n * TAU, c = Math.cos(e), k = Math.sin(e), P1 = [(cx + ny * c * q + nx * h) / 1000 * s, (cy - nx * c * q + ny * h) / 1000, (z + k * q) / 1000], N1 = [(nx * (1 - Math.abs(tilt)) + ny * c * tilt) * s, ny * (1 - Math.abs(tilt)) - nx * c * tilt, k * tilt], len = Math.hypot(...N1); const v = one(P1, N1.map(x => x / len), 0, z, 500 + c * q, op, 1, 0, 8);
        pile.uv[v * 2 + 1] = Math.round((.5 + k * q / 1000) * 65535);
        return v;
      });
      const all = [ring(rr, -.4, .9, .55), ring(rr, 1.3, .6, 1), ring(rr * .86, 1.9, .15, 1), ring(rr * .66, 1.5, -.3, .95), ring(rr * .30, 1.35, 0, .9), ring(rr * .12, 1.0, 0, .35)];
      // The circumferential axis points along (ny, -nx, 0). Cross it
      // with +Z and we face the cloth. Reverse each triangle on +X.
      const face = (a: number, b: number, c: number) => {
        if (s > 0) pile.tri(1, a, c, b);
        else pile.tri(1, a, b, c);
      };
      for (let i = 0; i + 1 < all.length; i++) for (let c = 0; c < n; c++) {
        const e = (c + 1) % n, a = all[i][c], b = all[i][e], x = all[i + 1][c], y = all[i + 1][e];
        face(a, b, x);
        face(b, y, x);
      }
      const q = all[5];
      for (let c = 1; c + 1 < n; c++) face(q[0], q[c], q[c + 1]);
    }
  });
}
