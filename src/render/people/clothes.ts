// The wardrobe. One bodice, cut on a grid with real armholes, becomes a shirt,
// a coat or a nightdress by how far it stands off, where it opens and where it
// ends. Then the things that make cloth look sewn: hems with an inside,
// collars, lapels, cuffs, plackets, pockets, buttons.
import { M } from '../kit.ts';
import type { Look } from '../../core/cast.ts';
import { blend, bump, clamp, ease, luma, mix, tint, type Clay, type RGB } from './clay.ts';
import { B, armAt, legAt } from './bones.ts';
import { bindArm, bindLeg, bindTrunk, onTrunk, section, type Body } from './body.ts';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
type Loop = number[];

export interface Cut {
  /** How far the cloth stands clear of the body at this bearing and height. */
  off: (t: number, y: number) => number;
  /** Neckline: clear of the neck, drop at the front, drop behind. */
  neck: [number, number, number];
  hem: (t: number) => number;
  rows: number;
  /** Half the gap at the front, by height. Leave out for something pulled on over the head. */
  gap?: (y: number) => number;
  /** 0..1, how much the part below the hips follows the legs. */
  skirt?: number;
  /** Bigger armholes, cut in towards the neck. */
  bare?: number;
  color: RGB; mat?: number;
  /** Last touch on every vertex: bearing, height, row, column. */
  paint?: (j: number, t: number, y: number, r: number, i: number) => void;
  skip?: (r: number, i: number) => boolean;
  /** A stripe with a clean edge: the colour of the cloth from one row to the next. */
  band?: (r: number) => RGB | undefined;
  wind?: number;
  /** Worn inside the trousers, so there is no need to clear them. */
  tucked?: boolean;
}
export interface Bodice { rows: Loop[]; /** the bearing each vertex was cut at */ bear: number[][]; holes: [Loop, Loop]; cols: number; pit: number; at: (t: number, v: number, lift: number, out: number[]) => number[]; cut: Cut }

const GR = 40, GC = 48;
export class Tailor {
  readonly k: Clay; readonly b: Body; readonly near: boolean; readonly rnd: (n: number) => number;
  private p = [0, 0, 0]; private q = [0, 0, 0]; private a = [0, 0, 0, 0, 0, 0]; private z = [0, 0, 0, 0, 0, 0]; private q2 = [0, 0, 0]; private box = new Float64Array(12);
  /** How far out the trousers come, by height and bearing, for whatever hangs over them. */
  private girth = new Float32Array(GR * GC); private legged = false; private hung: Loop[] = [];
  constructor(k: Clay, b: Body, near: boolean, rnd: (n: number) => number) { this.k = k; this.b = b; this.near = near; this.rnd = rnd; }

  /** Mark a stretch of trouser. */
  private mark(a: number, b: number, c: number, d: number): void {
    const { k, girth } = this, h = this.b.h, top = this.b.hipY + h * 0.1; this.legged = true;
    for (let u = 0; u <= 1; u += 0.25) for (let v = 0; v <= 1; v += 0.25) {
      let x = 0, y = 0, z = 0; for (const [j, w] of [[a, (1 - u) * (1 - v)], [b, u * (1 - v)], [c, u * v], [d, (1 - u) * v]]) { x += k.p[j * 3] * w; y += k.p[j * 3 + 1] * w; z += k.p[j * 3 + 2] * w; }
      const r = Math.floor((top - y) / (h * 0.01)), i = Math.floor((Math.atan2(x, z) / TAU + 1) % 1 * GC); if (r >= 0 && r < GR) girth[r * GC + i] = Math.max(girth[r * GC + i], Math.hypot(x, z));
    }
  }
  /** Mark whatever is worn already, for something worn on top. */
  beneath(g: Bodice): void { const low = this.b.hipY + this.b.h * 0.1; for (const rows of [g.rows.slice(g.pit), this.hung]) for (let r = 0; r + 1 < rows.length; r++) if (this.k.p[rows[r + 1][0] * 3 + 1] < low) for (let i = 0; i < rows[r].length; i++) { const e = (i + 1) % rows[r].length; this.mark(rows[r][i], rows[r][e], rows[r + 1][e], rows[r + 1][i]); } }
  /** Mark the skirt, for a coat or a jumper that comes down over it. */
  overSkirt(): void { for (let r = 0; r + 1 < this.hung.length; r++) for (let i = 0, n = this.hung[r].length; i < n; i++) { const e = (i + 1) % n; this.mark(this.hung[r][i], this.hung[r][e], this.hung[r + 1][e], this.hung[r + 1][i]); } }
  /** Ease a point out until it hangs clear of the trousers. */
  clear(o: number[], gap: number): void {
    const h = this.b.h, y = (this.b.hipY + h * 0.1 - o[1]) / (h * 0.01) - 0.5; if (!this.legged || y < 0 || y > GR - 2) return; const u = (Math.atan2(o[0], o[2]) / TAU + 1) % 1 * GC - 0.5, r = Math.floor(y), i = Math.floor(u); let g = 0;
    for (let a = 0; a < 2; a++) for (let e = -1; e < 3; e++) g = Math.max(g, this.girth[(r + a) * GC + (i + e + GC) % GC]); const l = Math.hypot(o[0], o[2]); if (l > 1 && l < g + gap) { o[0] *= (g + gap) / l; o[2] *= (g + gap) / l; }
  }
  /** The trunk with its trousers on. */
  over(t: number, y: number, off: number, o: number[]): number[] { onTrunk(this.b, t, y, off, o); this.clear(o, Math.max(2.5, off - this.b.h * 0.0048)); return o; }

  /** The surface from the neckline (v 0) over the shoulder to armpit height (v 1). */
  private yoke(c: Cut, t: number, v: number, lift: number, out: number[]): number[] {
    const b = this.b, h = b.h, sn = Math.sin(t), cs = Math.cos(t), f = cs > 0 ? cs * cs : 0, w = cs < 0 ? cs * cs : 0, e = c.off(t, b.pitY) + lift, e0 = Math.min(e, 6) + c.neck[0], zN = b.headZ - 35 * b.S;
    const nx = sn * (b.rNeck + e0), nz = zN + cs * (b.rNeck * 0.96 + e0), ny = b.shY + h * (0.0465 - 0.004 * b.kid) + lift - f * (h * 0.023 + c.neck[1]) - w * (c.neck[2] - h * 0.006);
    const kx = Math.sign(sn) * Math.abs(sn) ** 0.85 * (b.shX * 0.99), kz = -h * 0.007 + cs * (cs > 0 ? h * 0.044 + e : h * 0.056 + e), ky = b.shY + h * (0.011 + 0.008 * w) + e * 0.8;
    onTrunk(b, t, b.pitY, c.off(t, b.pitY) + lift, out); const a = (1 - v) * (1 - v), m = 2 * (1.15 + 0.5 * Math.abs(sn)) * v * (1 - v), d = v * v, s = a + m + d;
    out[0] = (nx * a + kx * m + out[0] * d) / s; out[1] = (ny * a + ky * m + out[1] * d) / s; out[2] = (nz * a + kz * m + out[2] * d) / s; return out;
  }

  /** The first thing cut is the one next to the skin. */
  private first: Cut | null = null;
  bodice(c: Cut): Bodice {
    this.first ??= c;
    const { k, b, near } = this, h = b.h, cols = near ? 24 : 12, step = TAU / cols, HR = near ? 3 : 2, top = near ? 2 : 1, pit = top + HR, c0 = near ? 4 : 2, c1 = near ? 7 : 3, rows: Loop[] = [], bear: number[][] = [], p = this.p;
    k.brush(c.color, c.mat ?? M.cloth, 0, 0);
    const gapAt = (y: number) => c.gap ? c.gap(y) : 0, edge = (g: number, a: number) => Math.asin(clamp(g / a, 0, 0.98));
    /** Bearing of a column, squeezed aside where the front stands open. */
    const bearing = (i: number, open: number) => { let t = (i + 0.5) * step; if (!c.gap) return t; const half = i < cols / 2, u = half ? i : cols - 1 - i, lim = (c0 + 0.5) * step; t = (u + 0.5) * step; if (u < c0) t = open + (lim - open) * (u / c0); return half ? t : TAU - t; };
    const tops = b.pitY, e90 = c.off(Math.PI / 2, tops), cut = c.bare ?? 0;
    // The armhole, a leaning oval from the point of the shoulder to the armpit.
    const tx = b.shX + h * (0.003 - 0.020 * cut), ty = b.shY + h * 0.0105 + e90 * 0.8, bx = onTrunk(b, Math.PI / 2, b.pitY - h * 0.014 * cut, e90, p)[0] * (1 - 0.02 * cut), by = b.pitY - h * 0.012 * cut, Ru = Math.hypot(tx - bx, ty - by) / 2, ox = (tx + bx) / 2, oy = (ty + by) / 2, ax = (tx - bx) / 2 / Ru, ay = (ty - by) / 2 / Ru, Rf = b.rArm * (1.16 + 0.05 * cut) + e90 * 0.95 + 3;
    const hole = (s: number, tau: number, out: number[]) => { const cu = Math.cos(tau), su = Math.sin(tau), front = -su * s; out[0] = s * (ox + ax * Ru * cu - (front > 0 ? 7 : 4) * Math.abs(su) * h / 1750 * (1 + cut)); out[1] = oy + ay * Ru * cu; out[2] = -h * 0.008 + front * -1 * -1 * Rf * 1 * (1); return out; };
    const ring = 2 * (HR + (c1 - c0)), dt = TAU / ring, lead = (c1 - c0) / 2;
    const holeStep = (r: number, u: number): number => { const a = r - top, w = c1 - c0; if (a === 0) return u; if (u === w) return w + a; if (a === HR) return w + HR + (w - u); return ring - a; };
    const drop = c.rows;
    for (let r = 0; r <= pit + drop; r++) {
      const row: Loop = [], turn: number[] = [];
      for (let i = 0; i < cols; i++) {
        const u = i < cols / 2 ? i : cols - 1 - i, s = i < cols / 2 ? 1 : -1; let t: number, y: number;
        if (r <= pit) {
          const v = r / pit; let y0 = mix(b.shY + h * 0.012, b.pitY, v); t = bearing(i, edge(gapAt(y0), mix(b.rNeck + 10, section(b, y0)[0], ease(0, 0.6, v)))); this.yoke(c, t, v, 0, p); void y0;
          if (r >= top && u >= c0 && u <= c1) { const uu = s > 0 ? u - c0 : c1 - u; hole(s, (holeStep(r, uu) - lead) * dt, p); }
          y = p[1];
        } else {
          const hemY = c.hem((i + 0.5) * step), v = (r - pit) / drop; y = mix(b.pitY, hemY, v ** (hemY < b.crotch ? 1.12 : 1)); t = bearing(i, edge(gapAt(y), section(b, y)[0])); if (c.tucked) onTrunk(b, t, y, c.off(t, y), p); else this.over(t, y, c.off(t, y), p);
        }
        const j = k.vert(p[0], p[1], p[2], t * 0.16, p[1] / 1000); row.push(j); turn.push(t);
        bindTrunk(k, j, b, p[0], p[1], p[2], c.skirt ?? 0);
        // Shade in the armpit, and a little under the bust and belly.
        const arm = ease(b.h * 0.075, 0, Math.hypot(Math.abs(p[0]) - bx, p[1] - by, p[2] * 0.6)); k.ao[j] = 1 - 0.42 * arm;
        if (c.wind) k.wind[j] = Math.round(255 * c.wind * ease(b.hipY, b.hipY - h * 0.22, p[1]));
        c.paint?.(j, t, p[1], r, i);
      }
      rows.push(row); bear.push(turn);
    }
    for (let r = 0; r + 1 < rows.length; r++) { const dye = c.band?.(r), over = (j: number, i: number) => { const e = k.twin(j); k.paint(e, dye!); k.scale(e, i & 1 ? 0.97 : 1.02); return e; }, ra = dye ? rows[r].map(over) : rows[r], rb = dye ? rows[r + 1].map(over) : rows[r + 1]; for (let i = 0; i < cols; i++) {
      const n = (i + 1) % cols, u = i < cols / 2 ? i : cols - 2 - i;
      if (c.gap && i === cols - 1) continue;
      if (r >= top && r < pit && u >= c0 && u < c1 && (i < c1 || i >= cols - 1 - c1)) continue;
      if (c.skip?.(r, i)) continue;
      k.quad(ra[i], rb[i], rb[n], ra[n]);
    } }
    const loop = (a: number, z: number): Loop => { const o: Loop = []; for (let i = a; i <= z; i++) o.push(rows[top][i]); for (let r = top + 1; r <= pit; r++) o.push(rows[r][z]); for (let i = z - 1; i >= a; i--) o.push(rows[pit][i]); for (let r = pit - 1; r > top; r--) o.push(rows[r][a]); return o; };
    return { rows, bear, holes: [loop(c0, c1), loop(cols - 1 - c1, cols - 1 - c0)], cols, pit, cut: c, at: (t, v, lift, out) => v <= 1 ? this.yoke(c, t, v, lift, out) : this.over(t, mix(b.pitY, c.hem(t), v - 1), c.off(t, mix(b.pitY, c.hem(t), v - 1)) + lift, out) };
  }

  /** Turn an open edge in, so cloth has thickness and a dark inside. `toward` says which way is in. */
  turnIn(loop: ArrayLike<number>, closed: boolean, inset: number, depth: number, flip: boolean, dark = 0.55, toward?: (x: number, y: number, z: number, out: number[]) => void): Loop {
    const { k } = this, n = loop.length; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += k.p[loop[i] * 3]; cz += k.p[loop[i] * 3 + 2]; } cx /= n; cz /= n;
    const d = [0, 0, 0], rowA: Loop = [], rowB: Loop = [];
    for (let i = 0; i < n; i++) {
      const o = loop[i], x = k.p[o * 3], y = k.p[o * 3 + 1], z = k.p[o * 3 + 2]; if (toward) toward(x, y, z, d); else { const l = Math.hypot(x - cx, z - cz) || 1; d[0] = (cx - x) / l; d[1] = 0; d[2] = (cz - z) / l; }
      for (const [row, a, up, sh] of [[rowA, inset, depth * 0.05, 0.9], [rowB, inset * 1.1, depth, dark]] as [Loop, number, number, number][]) { const j = k.twin(o, true); k.p[j * 3] += d[0] * a; k.p[j * 3 + 1] += d[1] * a + up; k.p[j * 3 + 2] += d[2] * a; k.scale(j, sh); k.ao[j] *= row === rowB ? 0.4 : 0.8; row.push(j); }
    }
    k.band(loop, rowA, closed, flip); k.band(rowA, rowB, closed, flip); return rowB;
  }

  /** Centre, direction and bare radius some way down an arm. u: 0 shoulder, 1 elbow, 2 wrist. */
  armLine(s: number, u: number, out: number[]): number[] {
    const b = this.b, J = b.J, a = armAt(s > 0 ? 'L' : 'R'), S = (a + 2) * 3, E = (a + 3) * 3, W = (a + 6) * 3, up = u <= 1, A = up ? S : E, Z = up ? E : W, t = up ? u : u - 1;
    let dx = J[E] - J[S], dy = J[E + 1] - J[S + 1], dz = J[E + 2] - J[S + 2], l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let ex = J[W] - J[E], ey = J[W + 1] - J[E + 1], ez = J[W + 2] - J[E + 2]; l = Math.hypot(ex, ey, ez); ex /= l; ey /= l; ez /= l;
    const w = ease(0.86, 1.14, u); dx = mix(dx, ex, w); dy = mix(dy, ey, w); dz = mix(dz, ez, w); l = Math.hypot(dx, dy, dz);
    out[0] = mix(J[A], J[Z], t); out[1] = mix(J[A + 1], J[Z + 1], t); out[2] = mix(J[A + 2], J[Z + 2], t); out[3] = dx / l; out[4] = dy / l; out[5] = dz / l;
    out[6] = u < 0.45 ? mix(b.rArm * 1.1, b.rArm, ease(0, 0.45, u)) : u < 1 ? mix(b.rArm, b.rElb, ease(0.45, 1, u)) : u < 1.3 ? mix(b.rElb, b.rFore, ease(1, 1.3, u)) : mix(b.rFore, b.rWri, ease(1.3, 1.95, u));
    return out;
  }
  /** Set a sleeve into an armhole. Ends at `end` along the arm; returns its last ring. */
  sleeve(hole: Loop, s: number, o: { end: number; off: (u: number, tau: number) => number; color: RGB; mat?: number; paint?: (j: number, u: number, tau: number) => void; folds?: number }): Loop {
    const { k, near } = this, n = hole.length, a = [0, 0, 0, 0, 0, 0, 0], R = this.b.rArm; k.brush(o.color, o.mat ?? M.cloth);
    const lead = near ? 1.5 : 0.5, dt = TAU / n, long = o.end > 1, F = (o.folds ?? 1) * this.b.h / 1750;
    const us = near ? (long ? [0.34, 0.56, 0.78, 0.92, 1.02, 1.14, 1.34, 1.62, 1.86].filter(u => u < o.end - 0.05) : [0.32].filter(u => u < o.end - 0.08)) : (long ? [0.42, 0.98, 1.5].filter(u => u < o.end - 0.1) : []); us.push(o.end);
    const rows: Loop[] = [hole], E0 = [0, 0, 0], E1 = [0, 0, 0];
    // Where sleeve meets coat is a crease all the way round, but for the top of the shoulder.
    const crease = (tau: number) => ease(-0.8, 0.25, -Math.cos(tau)); hole.forEach((j, i) => { const c = crease((i - lead) * dt); k.ao[j] *= 1 - 0.42 * c; if (near) k.calm[j] = 0.9 * c; });
    const place = (u: number, tau: number, extra: number): number => {
      this.armLine(s, u, a); const [cx, cy, cz, dx, dy, dz, r] = a, m = dy; E0[0] = -m * dx; E0[1] = 1 - m * dy; E0[2] = -m * dz; const l = Math.hypot(E0[0], E0[1], E0[2]); E0[0] /= l; E0[1] /= l; E0[2] /= l; E1[0] = E0[1] * dz - E0[2] * dy; E1[1] = E0[2] * dx - E0[0] * dz; E1[2] = E0[0] * dy - E0[1] * dx;
      const front = E1[2] * Math.sin(tau) + E0[2] * Math.cos(tau), under = -Math.cos(tau);
      // Cloth bunches in the crook of the elbow and hangs a little underneath.
      const crook = F * (bump(u, 0.92, 0.07) * 3 - bump(u, 1.02, 0.07) * 3.4 + bump(u, 1.13, 0.09) * 3.6) * (0.35 + 0.65 * Math.max(0, front)) + F * 1.6 * Math.sin(u * 17 + tau * 2 + s + this.rnd(60) * 6) * bump(u, 1, 0.75) , rr = r + o.off(u, tau) + extra + crook + 2.2 * under * bump(u, 0.6, 0.6), x = cx + rr * (E0[0] * Math.cos(tau) + E1[0] * Math.sin(tau)), y = cy + rr * (E0[1] * Math.cos(tau) + E1[1] * Math.sin(tau)), z = cz + rr * (E0[2] * Math.cos(tau) + E1[2] * Math.sin(tau));
      const j = k.vert(x, y, z, tau * 0.05, u * 0.3); bindArm(k, j, this.b, s, x, y, z); k.ao[j] = 1 - Math.max(0.4 * ease(0.75, 0.1, u) * Math.max(0, under), 0.3 * ease(0.3, 0.08, u) * crease(tau)) - 0.12 * bump(u, 1.02, 0.08) * Math.max(0, front); if (near) k.calm[j] = 0.7 * ease(0.3, 0.12, u) * crease(tau); o.paint?.(j, u, tau); return j;
    };
    // The sleeve head: a ball about the joint on the outside, running into the arm. [how far back over the ball, how far down the inside]
    const U = R / this.b.upper;
    for (const [phi, low] of (near ? [[0.56, 1.2], [0.02, 1.55], [-0.95, 2.0]] : [[0.3, 1.4]]) as [number, number][]) if (U * low < o.end - 0.1) rows.push(hole.map((_, i) => { const tau = (i - lead) * dt, w = 0.5 + 0.5 * Math.cos(tau), ball = Math.max(0, phi), RR = R * 1.02 + o.off(0.1, tau); return place(U * mix(low, -Math.sin(phi) * (phi > 0 ? RR / R : 1), w), tau, -RR * (1 - Math.cos(ball)) * w); }));
    for (const u of us) if (u > U * 2.15 || u === o.end) rows.push(hole.map((_, i) => place(u, (i - lead) * dt, 0)));
    for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], true, true);
    return rows[rows.length - 1];
  }
  /** Finish a sleeve: roll the edge under and up inside. */
  cuffEdge(ring: Loop, s: number, u: number, thick: number, deep = 0.07): Loop {
    const a = [0, 0, 0, 0, 0, 0, 0]; this.armLine(s, u, a); const [cx, cy, cz, dx, dy, dz] = a;
    const inn = this.turnIn(ring, true, thick, 0, true, 0.5, (x, y, z, d) => { const t = (x - cx) * dx + (y - cy) * dy + (z - cz) * dz, ox = cx + dx * t - x, oy = cy + dy * t - y, oz = cz + dz * t - z, l = Math.hypot(ox, oy, oz) || 1; d[0] = ox / l; d[1] = oy / l; d[2] = oz / l; });
    const L = this.b.fore * deep; for (const j of inn) { this.k.p[j * 3] -= dx * L; this.k.p[j * 3 + 1] -= dy * L; this.k.p[j * 3 + 2] -= dz * L; } return inn;
  }
  /** A band round the arm that stands proud of the sleeve: a shirt cuff, a roll, a rib. */
  cuff(s: number, u0: number, u1: number, off: number, color: RGB, rib = 0): void {
    const { k, near } = this, n = near ? 12 : 6, a = [0, 0, 0, 0, 0, 0, 0]; k.brush(color, M.cloth);
    const ring = (u: number, o: number, i: number) => { this.armLine(s, u, a); const [cx, cy, cz, dx, dy, dz, r] = a, m = dy; let ex = -m * dx, ey = 1 - m * dy, ez = -m * dz; const l = Math.hypot(ex, ey, ez); ex /= l; ey /= l; ez /= l; const fx = ey * dz - ez * dy, fy = ez * dx - ex * dz, fz = ex * dy - ey * dx, t = (i - 1.5) / n * TAU, rr = r + o + (i & 1 ? rib : -rib), x = cx + rr * (ex * Math.cos(t) + fx * Math.sin(t)), y = cy + rr * (ey * Math.cos(t) + fy * Math.sin(t)), z = cz + rr * (ez * Math.cos(t) + fz * Math.sin(t)), j = k.vert(x, y, z, t * 0.05, u * 0.3); bindArm(k, j, this.b, s, x, y, z); if (rib) k.scale(j, i & 1 ? 1.06 : 0.84); return j; };
    const rows = ([[u0, off * 0.35], [u0 + 0.012, off], [u1, off]] as const).map(([u, o]) => Array.from({ length: n }, (_, i) => ring(u, o, i)));
    for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], true, true);
    this.cuffEdge(rows[rows.length - 1], s, u1, Math.max(2.5, off * 0.45));
  }

  /** A patch laid on the trunk: pocket, badge, panel. Bearings and heights of its box; edges fall back to the cloth. */
  patch(g: Bodice, t0: number, t1: number, y0: number, y1: number, lift: number, color: RGB, o: { nx?: number; ny?: number; mat?: number; skirt?: number; round?: number; paint?: (j: number, u: number, v: number) => void } = {}): void {
    const { k, b } = this, nx = o.nx ?? (o.round ? 2 : 1), ny = o.ny ?? 1, q = this.q; k.brush(color, o.mat ?? M.cloth); if (t0 > t1) [t0, t1] = [t1, t0];
    const at = (u: number, v: number, up: number) => { const t = mix(t0, t1, u), y = mix(y0, y1, v); this.surface(g, t, y, up, q); const j = k.vert(q[0], q[1], q[2], t * 0.16, y / 1000); bindTrunk(k, j, b, q[0], q[1], q[2], o.skirt ?? g.cut.skirt ?? 0); o.paint?.(j, u, v); return j; };
    const w = Math.abs(t1 - t0) * section(b, y0)[0], H = Math.abs(y1 - y0), eu = 3.2 / w, ev = 3.2 / H, rr = o.round ?? 0;
    const inner: Loop[] = [], sq = (i: number) => rr * ((i === 0 || i === nx) ? 1 : 0);
    const up: number[] = new Array((nx + 1) * (ny + 1)).fill(0); if (this.near) for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { const d = this.proud(g, mix(t0, t1, i / nx), mix(t0, t1, (i + 1) / nx), mix(y0, y1, r / ny), mix(t0, t1, i / nx), mix(t0, t1, (i + 1) / nx), mix(y0, y1, (r + 1) / ny)); for (const e of [r * (nx + 1) + i, r * (nx + 1) + i + 1, (r + 1) * (nx + 1) + i, (r + 1) * (nx + 1) + i + 1]) up[e] = Math.max(up[e], d); }
    for (let r = 0; r <= ny; r++) inner.push(Array.from({ length: nx + 1 }, (_, i) => at(mix(eu, 1 - eu, i / nx), clamp(mix(ev, 1 - ev, r / ny) + (r === ny ? -sq(i) : 0)), lift + up[r * (nx + 1) + i])));
    for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) k.quad(inner[r][i], inner[r + 1][i], inner[r + 1][i + 1], inner[r][i + 1]);
    const rim: Loop = [], out: Loop = [], push = (r: number, i: number, u: number, v: number) => { rim.push(inner[r][i]); const j = at(u, v, -2.5); k.scale(j, 0.62); out.push(j); };
    for (let i = 0; i <= nx; i++) push(0, i, i / nx, 0); for (let r = 1; r <= ny; r++) push(r, nx, 1, clamp(r / ny - (r === ny ? sq(nx) : 0))); for (let i = nx - 1; i >= 0; i--) push(ny, i, i / nx, 1 - (i === 0 ? sq(0) : 0)); for (let r = ny - 1; r > 0; r--) push(r, 0, 0, r / ny);
    k.band(rim, out, true, y1 > y0);
    if (y1 > y0) for (let r = 0; r < ny; r++) for (let i = 0; i < nx; i++) { /* drawn upward: turn the face round */ const n0 = this.k.ni - 6 * (nx * ny) - 6 * rim.length + 6 * (r * nx + i); for (let e = 0; e < 6; e += 3) { const x = k.idx[n0 + e + 1]; k.idx[n0 + e + 1] = k.idx[n0 + e + 2]; k.idx[n0 + e + 2] = x; } }
  }
  /** Any point on a garment by bearing and height, read off the cloth as it was actually cut, and `lift` out from it. */
  surface(g: Bodice, t: number, y: number, lift: number, out: number[]): number[] {
    const p = this.k.p, { rows, bear } = g, n = g.cols, A = this.a, Z = this.z; t = ((t % TAU) + TAU) % TAU;
    /** Where a row passes this bearing: a point, and the way round. */
    const cross = (r: number, o: number[]) => { const b = bear[r]; let i = n - 1, u = t < b[0] ? t + TAU : t, e = b[0] + TAU; if (t >= b[0] && t < b[n - 1]) { i = 0; while (b[i + 1] <= t) i++; e = b[i + 1]; u = t; } const w = (u - b[i]) / (e - b[i] || 1), c = rows[r][i] * 3, d = rows[r][(i + 1) % n] * 3; for (let m = 0; m < 3; m++) { o[m] = p[c + m] + (p[d + m] - p[c + m]) * w; o[m + 3] = p[d + m] - p[c + m]; } };
    cross(0, A); let r = 0; for (;;) { cross(r + 1, Z); if (y >= Z[1] || r + 2 >= rows.length) break; r++; for (let m = 0; m < 6; m++) A[m] = Z[m]; }
    const v = clamp((A[1] - y) / (A[1] - Z[1] || 1)), dx = Z[0] - A[0], dy = Z[1] - A[1], dz = Z[2] - A[2], ex = mix(A[3], Z[3], v), ey = mix(A[4], Z[4], v), ez = mix(A[5], Z[5], v), nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex, l = Math.hypot(nx, ny, nz) || 1;
    out[0] = A[0] + dx * v + nx / l * lift; out[1] = A[1] + dy * v + ny / l * lift; out[2] = A[2] + dz * v + nz / l * lift; return out;
  }
  /** How far the cloth stands proud of a flat piece laid over it: the corners at two bearings on an upper edge and two on a lower. */
  proud(g: Bodice, t0: number, t1: number, y0: number, s0: number, s1: number, y1: number): number {
    const c = this.box, q = this.q2; this.surface(g, t0, y0, 0, q); c[0] = q[0]; c[1] = q[1]; c[2] = q[2]; this.surface(g, t1, y0, 0, q); c[3] = q[0]; c[4] = q[1]; c[5] = q[2]; this.surface(g, s0, y1, 0, q); c[6] = q[0]; c[7] = q[1]; c[8] = q[2]; this.surface(g, s1, y1, 0, q); c[9] = q[0]; c[10] = q[1]; c[11] = q[2];
    const ax = c[9] - c[0], ay = c[10] - c[1], az = c[11] - c[2], bx = c[6] - c[3], by = c[7] - c[4], bz = c[8] - c[5]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1, sg = nx * (c[0] + c[9]) + nz * (c[2] + c[11]) < 0 ? -1 : 1; nx *= sg / l; ny *= sg / l; nz *= sg / l;
    // The piece folds along one of its diagonals, so measure from the lower of the two.
    let far = 0; for (let e = 1; e < 6; e++) for (let i = 1; i < 6; i++) { const u = i / 6, v = e / 6; this.surface(g, mix(mix(t0, t1, u), mix(s0, s1, u), v), mix(y0, y1, v), 0, q); let low = 1e9; for (let d = 0; d < 2; d++) { let w0: number, w1: number, w2: number, w3: number; if (d === 0) { if (u > v) { w0 = 1 - u; w1 = u - v; w2 = 0; w3 = v; } else { w0 = 1 - v; w1 = 0; w2 = v - u; w3 = u; } } else if (u + v < 1) { w0 = 1 - u - v; w1 = u; w2 = v; w3 = 0; } else { w0 = 0; w1 = 1 - v; w2 = 1 - u; w3 = u + v - 1; } low = Math.min(low, nx * (c[0] * w0 + c[3] * w1 + c[6] * w2 + c[9] * w3) + ny * (c[1] * w0 + c[4] * w1 + c[7] * w2 + c[10] * w3) + nz * (c[2] * w0 + c[5] * w1 + c[8] * w2 + c[11] * w3)); } far = Math.max(far, nx * q[0] + ny * q[1] + nz * q[2] - low); }
    return Math.min(far, 14);
  }
  button(g: Bodice, x: number, y: number, r: number, color: RGB, mat: number = M.paint): void {
    if (!this.near) return; const { k, b } = this, q = this.q, a = section(b, y)[0]; const t = Math.asin(clamp(x / a, -0.95, 0.95)); this.surface(g, t, y, 1.2, q); const cx = q[0], cy = q[1], cz = q[2]; k.brush(color, mat);
    const nx = Math.sin(t) * 0.7, nz = Math.sqrt(1 - nx * nx), put = (dx: number, dy: number, dz: number) => { const j = k.vert(cx + dx, cy + dy, cz + dz); bindTrunk(k, j, b, cx, cy, cz, g.cut.skirt ?? 0); return j; };
    const ring = Array.from({ length: 6 }, (_, i) => { const e = i / 6 * TAU; return put(Math.cos(e) * r * nz, Math.sin(e) * r, -Math.cos(e) * r * nx - 0.6); }), c = put(nx * r * 0.42, 0, nz * r * 0.42); for (let i = 0; i < 6; i++) k.tri(c, ring[i], ring[(i + 1) % 6]);
  }

  /** A strip that runs round the neck from one front end to the other. `prof` gives [out, up] at each step across it. */
  collar(g: Bodice, open: number, prof: (f: number, m: number) => [number, number], steps: number, color: RGB, o: { n?: number; mat?: number; paint?: (j: number, m: number, f: number) => void; v?: number; bind?: number } = {}): Loop[] {
    const { k, b, near } = this, n = o.n ?? (near ? 16 : 8), rows: Loop[] = Array.from({ length: steps }, () => []), q = this.q, zN = b.headZ - 35 * b.S; k.brush(color, o.mat ?? M.cloth);
    for (let i = 0; i <= n; i++) {
      const t = open + (TAU - 2 * open) * i / n, f = Math.min(1, Math.min(i, n - i) / (n * 0.34)); this.yoke(g.cut, t, o.v ?? 0, 0, q); const x = q[0], y = q[1], z = q[2], l = Math.hypot(x, z - zN) || 1, nx = x / l, nz = (z - zN) / l;
      for (let m = 0; m < steps; m++) { const [out, up] = prof(f, m), j = k.vert(x + nx * out, y + up, z + nz * out, t * 0.12, m * 0.02); bindTrunk(k, j, b, x, Math.min(y + up, b.shY + b.h * 0.03), z); if (o.bind) { k.pull(j, B.neck, o.bind * (m > 0 && m < steps - 1 ? 1 : 0.4)); } rows[m].push(j); o.paint?.(j, m, f); }
    }
    for (let m = 0; m + 1 < steps; m++) k.band(rows[m], rows[m + 1], false, true);
    return rows;
  }

  /** The shoulders as they were actually cut, by bearing and distance from the neckline, with the way they face. */
  private laid(g: Bodice, t: number, v: number, o: Float64Array): void {
    const P = this.k.p, n = g.cols, f = clamp(v) * g.pit, r = Math.min(g.pit - 1, Math.floor(f)), w = f - r; t = ((t % TAU) + TAU) % TAU; const at = (R: number, e: number) => { const b = g.bear[R]; let i = n - 1, u = t < b[0] ? t + TAU : t, z = b[0] + TAU; if (t >= b[0] && t < b[n - 1]) { i = 0; while (b[i + 1] <= t) i++; z = b[i + 1]; u = t; } const x = (u - b[i]) / (z - b[i] || 1), c = g.rows[R][i] * 3, d = g.rows[R][(i + 1) % n] * 3; for (let m = 0; m < 3; m++) { o[e + m] = P[c + m] + (P[d + m] - P[c + m]) * x; o[e + 3 + m] = P[d + m] - P[c + m]; } };
    at(r, 6); at(r + 1, 12); const dx = o[12] - o[6], dy = o[13] - o[7], dz = o[14] - o[8], ex = mix(o[9], o[15], w), ey = mix(o[10], o[16], w), ez = mix(o[11], o[17], w), nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex, l = Math.hypot(nx, ny, nz) || 1; for (let m = 0; m < 3; m++) o[m] = mix(o[6 + m], o[12 + m], w); o[3] = nx / l; o[4] = ny / l; o[5] = nz / l;
  }
  /** A collar that stands against the neck, folds, and lies down on the cloth. `leaf` is how far down the yoke it comes and how much its end swings to the front, by how near the back of the neck one is. */
  fold(g: Bodice, open: number, stand: number, leaf: (f: number) => [number, number], color: RGB, o: { n?: number; bind?: number; roll?: number; plump?: number; mat?: number } = {}): void {
    const { k, b, near } = this, n = o.n ?? (near ? 16 : 7), rows: Loop[] = [[], [], [], [], [], []], q = this.q, e = [0, 0, 0], zN = b.headZ - 35 * b.S, bind = o.bind ?? 0.3, roll = o.roll ?? 1.5, plump = o.plump ?? 3, edge: [number, number][] = []; k.brush(color, o.mat ?? M.cloth);
    for (let i = 0; i <= n; i++) {
      const t = open + (TAU - 2 * open) * i / n, f = Math.min(1, Math.min(i, n - i) / (n * 0.36)), side = t < Math.PI ? -1 : 1, [v, swing] = leaf(f); this.yoke(g.cut, t, 0, 0, q); const x = q[0], y = q[1], z = q[2], l = Math.hypot(x, z - zN) || 1, nx = x / l, nz = (z - zN) / l;
      const put = (m: number, X: number, Y: number, Z: number, ao: number, shade: number, w: number) => { const j = k.vert(X, Y, Z, t * 0.12, m * 0.02); bindTrunk(k, j, b, X, Math.min(Y, b.shY + b.h * 0.03), Z); if (w > 0) k.pull(j, B.neck, w); k.ao[j] = ao; if (shade !== 1) k.scale(j, shade); rows[m].push(j); };
      put(0, x - nx, y - 8, z - nz, 0.35, 0.7, 0); put(1, x - nx * 3.5, y + stand - 3, z - nz * 3.5, 0.6, 0.85, bind); put(2, x + nx * roll, y + stand, z + nz * roll, 1, 1.02, bind);
      const T1 = t + side * swing; this.yoke(g.cut, T1, v, 4, e); const ex = e[0], ey = e[1], ez = e[2]; put(3, mix(x, ex, 0.42) + nx * (roll + plump), mix(y + stand, ey, 0.36), mix(z, ez, 0.42) + nz * (roll + plump), 1, 1, bind * 0.6); put(4, ex, ey, ez, 0.95, 1, 0);
      this.yoke(g.cut, T1 - side * 0.03, v * 0.92, -1, e); put(5, e[0], e[1], e[2], 0.4, 0.6, 0); edge.push([T1, v]);
    }
    // The cloth underneath is cut from flat pieces, and so is this. Wherever one would come up through the other, the edge lies a little higher.
    if (near) {
      const L = new Float64Array(18), up = new Float64Array(n + 1), P = k.p, row = rows[4], mid = rows[3]; for (let i = 0; i < n; i++) for (let s = 0; s <= 4; s++) for (const [q0, need] of [[0, 2.4], [0.45, 3]] as const) { const f = s / 4, a = row[i] * 3, b2 = row[i + 1] * 3, c = mid[i] * 3, d = mid[i + 1] * 3, v = mix(edge[i][1], edge[i + 1][1], f) * (1 - 0.6 * q0); const t = mix(edge[i][0], edge[i + 1][0], f), h0 = Math.min(t, TAU - t); if (v > 0.42 && h0 > 1 && h0 < 2.15) continue; this.laid(g, t, v, L); let h = 0; for (let m = 0; m < 3; m++) h += (mix(mix(P[a + m], P[b2 + m], f), mix(P[c + m], P[d + m], f), q0) - L[m]) * L[3 + m]; if (h < need) { const by = Math.min(9, need - h); up[i] = Math.max(up[i], by * (f < 0.8 ? 1 : 0.5)); up[i + 1] = Math.max(up[i + 1], by * (f > 0.2 ? 1 : 0.5)); } }
      for (let i = 0; i <= n; i++) if (up[i] > 0) { this.laid(g, edge[i][0], edge[i][1], L); for (let m = 0; m < 3; m++) { P[row[i] * 3 + m] += L[3 + m] * up[i]; P[mid[i] * 3 + m] += L[3 + m] * up[i] * 0.6; } }
    }
    for (let m = 0; m < 5; m++) k.band(rows[m], rows[m + 1], false, true);
    // Close the two ends.
    for (const i of [0, n]) { const a = rows.map(r => k.twin(r[i], true)); k.brush(tint(color, 0.8), o.mat ?? M.cloth); if (i === n) { k.quad(a[0], a[1], a[4], a[5]); k.quad(a[1], a[2], a[3], a[4]); } else { k.quad(a[5], a[4], a[1], a[0]); k.quad(a[4], a[3], a[2], a[1]); } k.brush(color, o.mat ?? M.cloth); }
  }

  // ---- below the waist
  /** One trouser leg with its half of the seat. */
  leg(s: number, o: { top: number; hem: number; off: (y: number, t: number) => number; color: RGB; rows: number; mat?: number; paint?: (j: number, y: number, t: number, r: number) => void; hemR?: number; folds?: number; skin?: boolean; /** wide enough to go over a boot, or slim enough to go in one */ least?: (y: number, dx: number, dz: number) => number; most?: (y: number, dx: number, dz: number) => number }): Loop {
    const { k, b, near } = this, n = near ? 12 : 6, J = b.J, l = legAt(s > 0 ? 'L' : 'R'), kn = J[(l + 2) * 3 + 1], an = J[(l + 4) * 3 + 1], kx = J[(l + 2) * 3], axm = J[(l + 4) * 3], rows: Loop[] = []; k.brush(o.color, o.mat ?? M.cloth);
    const ys: number[] = [], F = (o.folds ?? 1) * b.h / 1750, key = near ? [o.top, b.hipY + b.rThi * 0.4, b.hipY - b.rThi * 0.25, b.crotch, b.crotch - b.rThi * 0.75, mix(b.crotch, kn, 0.62), kn + b.rKnee * 0.9, kn, kn - b.rKnee * 0.95, mix(kn, an, 0.42), mix(kn, an, 0.68), mix(kn, an, 0.86)] : [o.top, b.hipY - b.rThi * 0.2, b.crotch - b.rThi * 0.5, kn, mix(kn, an, 0.6)];
    for (const y of key) if (y <= o.top && y > o.hem + b.h * 0.012) ys.push(y); ys.push(o.hem);
    const bare = (y: number) => y > b.crotch - b.rThi ? mix(b.rMid * 1.06, b.rThi, ease(b.crotch - b.rThi, b.hipY, y)) : y > kn ? mix(b.rKnee, b.rMid * 1.06, ease(kn, b.crotch - b.rThi, y)) : y > mix(kn, an, 0.34) ? mix(b.rCalf, b.rKnee, ease(mix(kn, an, 0.34), kn, y)) : mix(b.rAnk, b.rCalf, ease(an, mix(kn, an, 0.34), y));
    ys.forEach((y, r) => {
      const row: Loop = [], cx0 = y > kn ? mix(kx, s * b.hipX, clamp((y - kn) / (b.hipY - kn))) : mix(axm, kx, clamp((y - an) / (kn - an))), half = ease(b.crotch - b.rThi * 0.25, b.crotch + b.rThi * 0.55, y), sec = section(b, y), a = sec[0], df = sec[1], db = sec[2], cz = sec[3], bx = mix(cx0, s * a * 0.5, half), bz = y > kn ? cz * 0.5 : mix(-b.h * 0.004, 0, clamp((y - an) / (kn - an)));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n * TAU, dx = Math.sin(t), dz = Math.cos(t), e = o.off(y, t); let R = bare(y) + e;
        // Knees bag and trousers break over the shoe.
        const back = Math.max(0, -dz), front = Math.max(0, dz); if (y < b.crotch) R += F * (2.4 * bump(y, kn + b.rKnee * 0.9, b.rKnee) * back - 2 * bump(y, kn, b.rKnee) * back + 2.6 * bump(y, kn - b.rKnee, b.rKnee) * back + 1.2 * Math.sin(y * 0.045 + t * 2 + s + this.rnd(61) * 5) + bump(y, mix(kn, an, 0.86), b.h * 0.03) * 3 * front);
        if (y > b.crotch - b.rThi && y < b.hipY) R *= 1 + 0.06 * Math.max(0, -dz);
        if (y < mix(kn, an, 0.1) && !o.hemR) R += (y > an ? 1 : 0) * 5 * back * bump(y, mix(kn, an, 0.36), b.h * 0.1);
        if (half > 0) {
          // Out to the seat's own outline on this side, and just past the middle on the other.
          let lo = 0, hi = a * 2.2; for (let e2 = 0; e2 < 12; e2++) { const m = (lo + hi) / 2, X = (bx + dx * m) / (a + e), Z = bz + dz * m - cz, Zz = Z / ((Z > 0 ? df : db) + e), inS = s * (bx + dx * m) > -5 * b.h / 1750; if (inS && Math.abs(X) ** 2.25 + Math.abs(Zz) ** 2.25 < 1) lo = m; else hi = m; }
          R = mix(R, lo, half);
        }
        if (o.least) R = Math.max(R, o.least(y, dx, dz)); if (o.most) R = Math.min(R, o.most(y, dx, dz));
        const x = bx + dx * R, z = bz + dz * R, j = k.vert(x, y, z, t * 0.09, y / 1000); row.push(j); bindLeg(k, j, b, s, x, y, z, o.skin ? 1 : 0);
        const inner = Math.max(0, -s * dx); k.ao[j] = 1 - 0.42 * inner * ease(b.crotch - b.rThi * 2.6, b.crotch, y) * (y < b.hipY ? 1 : 0) - 0.16 * bump(y, kn, b.rKnee) * back; o.paint?.(j, y, t, r);
      }
      rows.push(row);
    });
    for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], true, true);
    if (!o.skin) for (let r = 0; r + 1 < rows.length; r++) if (k.p[rows[r][0] * 3 + 1] > kn) for (let i = 0; i < n; i++) this.mark(rows[r][i], rows[r][(i + 1) % n], rows[r + 1][(i + 1) % n], rows[r + 1][i]);
    return rows[rows.length - 1];
  }
  /** What closes the dark between a neck and a collar when one looks down into it. */
  throat(): void {
    const { k, b, near, q } = this, c = this.first; if (!near || !c) return; const n = 14, zN = b.headZ - 35 * b.S, a: Loop = [], z: Loop = []; k.brush(tint(c.color, 0.4), M.cloth);
    for (let i = 0; i <= n; i++) { const t = mix(0.5, TAU - 0.5, i / n), r = b.rNeck * 0.8; this.yoke(c, t, 0.05, -1.5, q); const [X, Y, Z] = q; for (const [row, x, y, w] of [[a, X, Y, Z], [z, Math.sin(t) * r, Y - b.h * 0.007, zN + Math.cos(t) * r]] as [Loop, number, number, number][]) { const j = k.vert(x, y, w, t * 0.1, y / 1000); bindTrunk(k, j, b, x, Math.min(y, b.shY + b.h * 0.03), w); k.ao[j] = 0.3; row.push(j); } }
    k.band(a, z, false, false);
  }
  /** The wrong side of the cloth, for anything one can look up into, and the thickness of its edge. */
  lining(rows: Loop[], closed: boolean, inset: number, shade: number): void {
    const { k } = this; let last: Loop | null = null;
    for (const row of rows) { const inn = Array.from(row, j => { const i = k.twin(j, true), x = k.p[i * 3], z = k.p[i * 3 + 2], l = Math.hypot(x, z) || 1; k.p[i * 3] -= x / l * inset; k.p[i * 3 + 2] -= z / l * inset; k.scale(i, shade); k.ao[i] = 0.42; return i; }); if (last) k.band(last, inn, closed, false); last = inn; }
    if (last) k.band(rows[rows.length - 1], last, closed, true);
  }
  /** Line the part of a coat or gown that hangs below the seat. */
  lined(g: Bodice, inset = 5): void { const { k, b, near } = this; if (!near) return; let r = g.pit; while (r < g.rows.length - 2 && k.p[g.rows[r + 1][6] * 3 + 1] > b.hipY + b.h * 0.02) r++; k.brush(g.cut.color, g.cut.mat ?? M.cloth); this.lining(g.rows.slice(r), !g.cut.gap, inset, 0.55); }
  /** A skirt, or the lower half of a dress. */
  skirt(o: { top: number; hem: number; off: number; flare: number; pleats: number; deep: number; color: RGB; rows: number; mat?: number; paint?: (j: number, y: number, t: number) => void; wind?: number }): Loop {
    const { k, b, near } = this, n = near ? 24 : 12, rows: Loop[] = [], p = this.p; k.brush(o.color, o.mat ?? M.cloth);
    for (let r = 0; r <= o.rows; r++) rows.push(Array.from({ length: n }, (_, i) => {
      const v = r / o.rows, t = i / n * TAU, y = mix(o.top, o.hem, v), down = Math.max(0, b.hipY - y), wave = near ? Math.cos(t * o.pleats + this.rnd(70) * 6 + 0.6 * Math.sin(t * 2)) : 0; onTrunk(b, t, Math.max(y, b.hipY - b.h * 0.01), o.off + o.flare * down + o.deep * wave * v ** 1.3, p); p[1] = y;
      const j = k.vert(p[0], y, p[2], t * 0.16, y / 1000); bindTrunk(k, j, b, p[0], y, p[2], 1); k.scale(j, 1 + 0.1 * wave * v); k.ao[j] = 1 - 0.2 * Math.max(0, -wave) * v; if (o.wind) k.wind[j] = Math.round(255 * o.wind * v); o.paint?.(j, y, t); return j;
    }));
    for (let r = 0; r < o.rows; r++) k.band(rows[r], rows[r + 1], true, true); this.hung = rows;
    if (near) this.lining(rows.slice(2), true, 4.5, 0.6);
    return rows[o.rows];
  }
}

export interface Dress { look: Look; hands: 'long' | 'short' | 'rolled'; /** where the sleeve ends along the arm */ sleeve: number; bodice: Bodice; trouserTop: number }

/** Everything between the neck and the ankles. */
export function clothe(T: Tailor, look: Look): Dress {
  const { k, b, near, rnd } = T, h = b.h, U = h / 1750, C = { top: hue(look.topC), under: hue(look.underC ?? 0xd9d2c2), legs: hue(look.legsC) }, top = look.top, sides = [1, -1] as const;
  const hip = b.hipY, waist = b.waistY, dark = (c: RGB, n = 0.7) => tint(c, n, n, n * 1.02), pale = (c: RGB, n = 0.2) => blend(c, [0.92, 0.88, 0.8], n);
  /** Loose cloth settles in folds above the belt and pulls towards the buttons. */
  const fold = (t: number, y: number, a: number) => a * U * (Math.sin(y * 0.052 / U + 1.7 * Math.sin(t * 1.5 + rnd(80) * 6)) * 0.6 + Math.sin(t * 5 + y * 0.012 / U + rnd(81) * 6) * 0.5) * ease(b.pitY, b.pitY - h * 0.08, y);
  const kid = b.kid, round = b.r;
  let sleeve = 1.93, hands: Dress['hands'] = 'long', g!: Bodice, trouserTop = waist - h * 0.012;
  const rows = near ? 7 : 3;

  const legsUnder = look.legs;
  // ---- legs first, so the hem of a coat can shade them
  const shade = (hem: number) => (j: number, y: number) => { k.ao[j] *= 1 - 0.42 * ease(hem - h * 0.075, hem, y); };
  const coatHem: Record<string, number> = { shirt: hip - h * 0.03, tee: hip - h * 0.012, coverall: waist, jumper: hip - h * 0.006, cardigan: hip - h * 0.045, jacket: hip - h * 0.022, peacoat: hip - h * 0.095, dress: 0, apron: b.J[B.shinL * 3 + 1] + h * 0.03, vest: hip + h * 0.004, raincoat: hip - h * 0.165, nightshirt: hip - h * (kid > 0.3 ? 0.17 : 0.22) }, hemY = coatHem[top], under = shade(hemY);
  if (legsUnder !== 'skirt' && top !== 'dress') {
    const type = legsUnder, loose = type === 'pyjamas' ? 15 : type === 'jeans' ? 7.5 : type === 'shorts' ? 16 : type === 'coverall' ? 13 : 10.5, wellie = look.feet === 'wellies', ank = b.ankle, bottom = type === 'shorts' ? b.J[B.shinL * 3 + 1] + h * 0.026 : wellie ? ank + h * 0.115 : type === 'pyjamas' ? ank + h * 0.012 : look.feet === 'boots' ? ank - h * 0.004 : ank - h * 0.012, col = C.legs, seam = type === 'jeans' ? blend(col, [0.78, 0.6, 0.35], 0.35) : dark(col, 0.8), stripe = type === 'pyjamas' ? blend(col, [0.94, 0.9, 0.82], 0.45) : col;
    const shaft = (g: number, more: number) => (y: number, dx: number, dz: number) => { // from the middle of the leg out to a boot's own oval, which sits further back
      const an = b.J[B.footL * 3 + 1], kn = b.J[B.shinL * 3 + 1], d = b.J[B.footL * 3 + 2] - h * 0.002 - mix(-h * 0.004, 0, clamp((y - an) / (kn - an))), X = dx / (b.rAnk * 1.22 * g + more), Z = dz / (b.rAnk * 1.42 * g + more), D = d / (b.rAnk * 1.42 * g + more), A = X * X + Z * Z, H = Z * D; return (H + Math.sqrt(Math.max(0, H * H - A * (D * D - 1)))) / A; }, overBoot = shaft(1.2, 6 * U), inBoot = shaft(1.64, -5 * U);
    for (const s of sides) {
      const last = T.leg(s, { least: look.feet === 'boots' && type !== 'shorts' ? (y, dx, dz) => y < ank + h * 0.1 ? overBoot(y, dx, dz) : 0 : undefined, most: wellie ? (y, dx, dz) => y < ank + h * 0.15 ? inBoot(y, dx, dz) : 1e9 : undefined, top: trouserTop, hem: bottom, rows: 12, color: col, folds: type === 'coverall' || type === 'trousers' ? 1.15 : 1, off: (y, t) => { const lower = ease(b.J[B.shinL * 3 + 1], ank, y); return U * (loose * (1 - 0.35 * ease(b.crotch, hip, y)) * (1 - 0.72 * ease(hip - h * 0.02, waist - h * 0.02, y)) + (wellie || type === 'shorts' ? 0 : lower * (type === 'jeans' ? 13 : 17) + (Math.cos(t) > 0 ? lower * 3 : 0))) + (type === 'pyjamas' ? U * 2 * Math.sin(t * 4) : 0); }, paint: (j, y, t, r) => { under(j, y); if (type === 'pyjamas') { if (near && Math.round((t / TAU) * 12 - 0.5) & 1) k.paint(j, stripe); } else if (near && type !== 'coverall') { const out = Math.abs(Math.sin(t) * s - 1); if (out < 0.04) k.wash(j, seam, 0.3); } if (type === 'jeans') { const worn = ease(b.J[B.shinL * 3 + 1] + h * 0.2, b.J[B.shinL * 3 + 1] + h * 0.02, y) * Math.max(0, Math.cos(t)); k.wash(j, pale(col, 0.6), 0.32 * worn); } else if (type !== 'pyjamas') { const knee = bump(y, b.J[B.shinL * 3 + 1], h * 0.05) * Math.max(0, Math.cos(t)); k.wash(j, pale(col, 0.5), 0.16 * knee); } void r; } });
      const y0 = bottom, turn = type === 'jeans' && !wellie && rnd(82) < 0.62;
      if (turn && near) { k.brush(pale(col, 0.24), M.cloth); const up = last.map(i => { const j = k.twin(i, true), x = k.p[i * 3], z = k.p[i * 3 + 2], cx = b.J[(s > 0 ? B.footL : B.footR) * 3], l = Math.hypot(x - cx, z); k.paint(j, pale(col, 0.24)); k.p[j * 3] += (x - cx) / l * 3.5; k.p[j * 3 + 2] += z / l * 3.5; k.p[j * 3 + 1] -= 1; return j; }), hi = up.map(i => { const j = k.twin(i); k.p[j * 3 + 1] += h * 0.02; return j; }), inn = hi.map(i => { const j = k.twin(i, true), x = k.p[i * 3], z = k.p[i * 3 + 2], cx = b.J[(s > 0 ? B.footL : B.footR) * 3], l = Math.hypot(x - cx, z); k.p[j * 3] -= (x - cx) / l * 4; k.p[j * 3 + 2] -= z / l * 4; k.ao[j] = 0.5; return j; }); k.band(hi, up, true, true); k.band(inn, hi, true, true); T.turnIn(up, true, 7, 14 * U, true, 0.5); }
      else T.turnIn(last, true, 3.4, 14 * U, true, 0.5);
      void y0;
      if (type === 'shorts') T.leg(s, { top: b.J[B.shinL * 3 + 1] + h * 0.075, hem: ank - h * 0.004, rows: 6, color: SKIN.c, mat: M.skin, folds: 0, skin: true, off: () => 0, paint: (j, y, t) => { k.wash(j, SKIN.warm, 0.28 * bump(y, b.J[B.shinL * 3 + 1], h * 0.035) * Math.max(0, Math.cos(t))); k.ao[j] *= 1 - 0.4 * ease(bottom - h * 0.03, bottom + h * 0.02, y); } });
    }
  }
  const skirted = legsUnder === 'skirt' || top === 'dress', knee = b.J[B.shinL * 3 + 1];
  if (skirted) {
    const hem = knee - h * (kid > 0.3 ? -0.03 : b.old > 0.2 ? 0.075 : 0.045 + 0.05 * rnd(83)), tights = b.old > 0.05 || rnd(84) < 0.45, sock = kid > 0.2 || !tights, tc = tights && !kid ? blend(tint(SKIN.c, 0.62, 0.56, 0.54), dark(C.legs, 0.5), 0.35) : SKIN.c;
    // From across a room a skirt has twelve sides to it, and a knee comes through. So there is less of one.
    for (const s of sides) T.leg(s, { top: hem + h * (near ? 0.12 : 0.055), hem: b.ankle - h * 0.006, rows: 6, color: tc, mat: tights && !kid ? M.cloth : M.skin, folds: 0, skin: true, off: y => (sock && y < b.ankle + h * 0.04 ? 2.4 : 0) - b.rKnee * (near ? 0.42 : 0.55) * ease(hem + h * 0.005, hem + h * 0.055, y), paint: (j, y) => { k.ao[j] *= 1 - 0.45 * ease(hem - h * 0.09, hem + h * 0.02, y); if (sock && y < b.ankle + h * 0.045) { k.paint(j, [0.86, 0.83, 0.76]); k.mat[j] = M.cloth; } } });
    const c = top === 'dress' ? C.top : C.legs, band = blend(c, [0.93, 0.89, 0.8], 0.4), print = top === 'dress' && rnd(85) < 0.6;
    T.skirt({ top: waist - h * (top === 'dress' ? 0 : -0.004), hem, off: (top === 'dress' ? 8 : 9.5) * U, flare: top === 'dress' ? 0.2 : 0.14 + 0.1 * kid, pleats: top === 'dress' ? 7 : 8, deep: (top === 'dress' ? 13 : 9) * U, color: c, rows: near ? 7 : 3, wind: 0.16, paint: (j, y, t) => { under(j, y); if (y < hem + h * 0.03) k.wash(j, dark(c, 0.8), 0.35); if (print && near) k.wash(j, band, 0.16 * (0.5 + 0.5 * Math.sin(t * 12 + y * 0.09))); } }); if (top !== 'dress') T.overSkirt();
  }

  // ---- what shows underneath
  const inner = look.underC !== undefined || top === 'jacket' || top === 'peacoat' || top === 'cardigan' || top === 'raincoat';
  const buttonC = (c: RGB) => luma(c) > 0.45 ? dark(c, 0.45) : pale(c, 0.55);
  const closed = (o: Partial<Cut> & { color: RGB }): Bodice => T.bodice({ off: (t, y) => U * 7 + fold(t, y, 2.2), neck: [3, 0, 0], hem: () => hip - h * 0.01, rows, ...o });
  /** Points in front, a plain band's width behind. */
  const shirtCollar = (gg: Bodice, color: RGB, open: number, big = 1) => T.fold(gg, near ? open : Math.max(0.3, open), 25 * U * big, f => [mix(0.36, 0.17, ease(0, 0.8, f)) * big, 0.16 * (1 - f) ** 2 * big], color, { bind: 0.35 });
  const placket = (gg: Bodice, y0: number, y1: number, color: RGB, n: number, bc: RGB, w = 15) => { if (!near) return; T.patch(gg, -w * U / section(b, waist)[0], w * U / section(b, waist)[0], y0, y1, 2.4, color, { ny: 5 }); for (let i = 0; i < n; i++) T.button(gg, 0, mix(y0 - 14 * U, y1 + 20 * U, (i + 0.4) / n), 5.4 * U, bc); };

  if (inner && (top === 'jacket' || top === 'peacoat' || top === 'cardigan' || top === 'raincoat')) {
    // Only the strip the opening lets you see.
    const lim = near ? 5 : 3, u = closed({ color: C.under, tucked: true, off: (t, y) => U * 3 + fold(t, y, 1), neck: [2.5, 0, 0], rows: near ? 5 : 2, skip: (_r, i) => i >= lim && i < (near ? 24 : 12) - 1 - lim, paint: (j, t) => { k.ao[j] *= 1 - 0.35 * ease(0.2, 0.9, Math.min(t, TAU - t)); } });
    const kind = rnd(86); if (kind < 0.55 || top === 'peacoat' && kind < 0.75) { shirtCollar(u, C.under, 0.2, 0.92); placket(u, b.shY, skirted ? waist + h * 0.012 : hip, tint(C.under, 0.97), skirted ? 5 : 6, buttonC(C.under)); } else T.collar(u, 0, (_f, m) => ([[-2, -5], [-0.5, 9 * U], [5, 6 * U], [6, -7 * U]] as [number, number][])[m], 4, tint(C.under, 0.93), { bind: 0.2 });
  }

  const ribs = (color: RGB, y0: number, y1: number, gg: Bodice, out: number) => { // a knitted welt
    const n = near ? 48 : 12, p = [0, 0, 0]; k.brush(color, M.cloth); const row = (y: number, o: number, dy: number) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n * TAU; T.over(t, y, gg.cut.off(t, gg.cut.hem(t)) * 0.72 + o + (i & 1 && near ? 1.5 : 0), p); const j = k.vert(p[0], y + dy, p[2], t * 0.16, y / 1000); bindTrunk(k, j, b, p[0], y, p[2], gg.cut.skirt ?? 0); if (near) k.scale(j, i & 1 ? 1.05 : 0.8); return j; });
    const a = row(y0, out * 0.2, 2), m = row(mix(y0, y1, 0.16), out, 0), z = row(y1, out * 0.7, 0); k.band(a, m, true, true); k.band(m, z, true, true); T.turnIn(z, true, 4, 12 * U, true, 0.45); };
  const long = (gg: Bodice, off: (u: number, tau: number) => number, color: RGB, end: number, o: { paint?: (j: number, u: number, tau: number) => void; folds?: number } = {}) => sides.map((s, i) => T.sleeve(gg.holes[i], s, { end, off, color, ...o }));
  const V = (y0: number, wide: number, shut: number) => (y: number) => y > y0 ? shut + (wide - shut) * ease(y0, b.shY + h * 0.02, y) ** 0.75 : shut; // open to a V above y0

  switch (top) {
    case 'tee': {
      const bold = kid > 0.1 || rnd(87) < 0.3, col2 = blend(C.top, [0.93, 0.87, 0.74], 0.75), y0 = b.bustY + h * 0.012; g = closed({ color: C.top, off: (t, y) => U * (9 + 5 * ease(waist, hip, y)) + fold(t, y, 3), neck: [5, 5 * U, 0], hem: () => hemY, band: bold ? r => (near ? r === 7 || r === 5 : r === 3) ? col2 : undefined : undefined }); void y0;
      T.turnIn(g.rows[g.rows.length - 1], true, 3.5, 14, true, 0.5); T.collar(g, 0, (_f, m) => ([[-3, -4], [-2, 6 * U], [3, 5 * U], [4.5, -7 * U]] as [number, number][])[m], 4, dark(C.top, 0.86), { n: near ? 20 : 10 });
      sleeve = 0.66; hands = 'short'; long(g, (u, tau) => U * (11 + 6 * ease(0.2, 0.7, u) + 2 * Math.sin(tau * 2)), C.top, sleeve).forEach((l, i) => T.cuffEdge(l, sides[i], sleeve, 3.4, 0.09)); break;
    }
    case 'shirt': case 'coverall': {
      const over = top === 'coverall', rolled = rnd(88) < (over ? 0.35 : 0.5), check = !over && rnd(89) < 0.3, col2 = blend(C.top, luma(C.top) > 0.5 ? [0.3, 0.3, 0.34] : [0.9, 0.86, 0.76], 0.3);
      g = closed({ color: C.top, gap: near ? V(b.bustY + h * 0.05, 30 * U, 0.5) : undefined, off: (t, y) => U * ((over ? 13 : 10) + (over ? 7 * bump(y, waist + h * 0.03, h * 0.05) : 3 * ease(waist, hip, y))) + fold(t, y, 3), neck: [4, 8 * U, 0], hem: t => over ? hemY - h * 0.014 : hemY + 13 * U * Math.abs(Math.sin(t)) ** 3, paint: check ? (j, t, _y, r) => { const a = Math.round(t / TAU * 24 - 0.5) % 3 === 0, c = r % 3 === 1; if (a !== c) k.wash(j, col2, 0.5); else if (a) k.wash(j, col2, 0.9); } : undefined });
      if (!over) T.turnIn(g.rows[g.rows.length - 1], true, 3.5, 14, true, 0.5);
      if (near) { const w = 15 * U / section(b, waist)[0], up = b.bustY + h * 0.052; T.patch(g, -w, w, up, hemY + 2, 2.6, over ? tint(C.top, 0.95) : C.top, { ny: 5 }); if (over) { T.patch(g, -0.036, 0.036, up - 2, waist, 3.2, tint(C.top, 0.66), { ny: 3 }); T.patch(g, -0.013, 0.013, up - 5, waist + 4, 4.4, [0.4, 0.36, 0.3], { ny: 3 }); } else for (let i = 0; i < 6; i++) T.button(g, 0, mix(up - 12 * U, hemY + 26 * U, i / 5), 5 * U, buttonC(C.top));
        for (const s of over ? sides : [1]) { const a = s * 0.42, z = s * 0.95, y = b.bustY + h * 0.028; T.patch(g, a, z, y, y - h * 0.062, 2.6, tint(C.top, 0.97), { round: 0.16 }); T.patch(g, a - s * 0.03, z + s * 0.03, y + 3, y - h * 0.017, 4.6, tint(C.top, 0.92)); T.button(g, Math.sin((a + z) / 2) * section(b, y)[0] * 1.02, y - h * 0.01, 4 * U, buttonC(C.top)); }
        // Undone at the throat: what is worn beneath, or only the throat.
        if (look.underC !== undefined) { const u = closed({ color: C.under, tucked: true, off: () => 2 * U, neck: [2, 6 * U, 0], rows: 1, skip: (r, i) => r > 4 || (i > 3 && i < 20) }); T.collar(u, 0, (_f, m) => ([[-2, -5], [-0.5, 7 * U], [4, 4 * U], [5, -7 * U]] as [number, number][])[m], 4, tint(C.under, 0.93)); } }
      if (over) { k.brush(dark(C.top, 0.86), M.cloth); const p = [0, 0, 0], row = (y: number, o: number) => Array.from({ length: near ? 24 : 12 }, (_, i) => { const t = (i + 0.5) / (near ? 24 : 12) * TAU; T.surface(g, t, y, U * o, p); const j = k.vert(p[0], p[1], p[2], t * 0.16, y / 1000); bindTrunk(k, j, b, p[0], p[1], p[2]); return j; }), a = row(waist + h * 0.013, -1), m = row(waist + h * 0.010, 4), n = row(waist - h * 0.013, 4), z = row(waist - h * 0.014, -9); k.band(a, m, true, true); k.band(m, n, true, true); k.band(n, z, true, true); }
      shirtCollar(g, C.top, near ? 0.62 : 0.4);
      const c2 = check ? { paint: (j: number, u: number, tau: number) => { if (Math.round(u * 9) % 3 === 0 !== (Math.round(tau * 2) % 3 === 0)) k.wash(j, col2, 0.5); } } : {};
      if (rolled) { sleeve = 1.16; hands = 'rolled'; long(g, u => U * (10 + 3 * ease(0.8, 1.1, u)), C.top, 1.1, c2); for (const s of sides) T.cuff(s, 1.02, 1.17, 14 * U, tint(C.top, 1.05), 0); } else { long(g, u => U * (10.5 - 3 * ease(1.5, 1.85, u)), C.top, 1.84, c2); for (const s of sides) T.cuff(s, 1.8, 1.955, 8.5 * U, tint(C.top, 1.03), 0); }
      break;
    }
    case 'jumper': {
      const yoke = rnd(90) < 0.35, stripes = [[6, 8], [5, 6], [1, 3]][Math.floor(rnd(97) * 3)], col2 = blend(C.top, [0.93, 0.88, 0.76], 0.7), knit = (u: number) => near ? 0.94 + 0.06 * Math.sin(u) : 1; g = closed({ color: C.top, off: (t, y) => U * (15 + 5 * bump(y, waist, h * 0.06) + 3 * round) + fold(t, y, 3.4), neck: [6, 0, 0], hem: () => hemY + h * 0.03, paint: (j, t) => k.scale(j, knit(t * 24)), band: yoke ? r => (near ? stripes.includes(r) : r === 3) ? col2 : undefined : undefined });
      ribs(dark(C.top, 0.95), hemY + h * 0.034, hemY, g, 2); T.collar(g, 0, (_f, m) => ([[-3, -6], [-2.5, 15 * U], [4, 17 * U], [9, 6 * U], [8, -6 * U]] as [number, number][])[m], 5, dark(C.top, 0.93), { n: near ? 24 : 10, bind: 0.3, paint: (j, m) => { if (m === 0) k.ao[j] = 0.4; } });
      long(g, u => U * (15 + 4 * bump(u, 1.7, 0.4)), C.top, 1.82, { folds: 1.4 }); for (const s of sides) T.cuff(s, 1.78, 1.97, 9 * U, dark(C.top, 0.95), near ? 1.3 : 0);
      if (near && b.age > 30 && rnd(91) < 0.4) for (const s of sides) elbow(T, s, blend(C.top, [0.35, 0.24, 0.16], 0.6)); break;
    }
    case 'cardigan': case 'jacket': case 'raincoat': case 'peacoat': case 'vest': {
      const coat = top === 'raincoat' || top === 'peacoat', knit = top === 'cardigan', vest = top === 'vest', suit = vest && b.old > 0.2 && look.beard === 'moustache', shut = top === 'peacoat' ? 0.5 : top === 'raincoat' ? (rnd(92) < 0.5 ? 0.5 : 26 * U) : suit ? 0.5 : (18 + 26 * rnd(93)) * U * (1 - 0.3 * kid);
      if (vest) { // a whole shirt first
        const rolled = rnd(88) < 0.6, y1 = hip + h * 0.022, w = T.bodice({ color: C.under, tucked: true, off: (t, y) => U * 6.5 + fold(t, y, 1.5), neck: [4, 2 * U, 0], hem: () => y1, rows: near ? 5 : 2, skip: (r, i) => r > (near ? 5 : 3) && i > (near ? 5 : 3) && i < (near ? 18 : 8) }); shirtCollar(w, C.under, near ? 0.3 : 0.4); placket(w, b.shY - 2, y1, tint(C.under, 0.97), 5, buttonC(C.under));
        if (rolled) { sleeve = 1.16; hands = 'rolled'; long(w, u => U * (10 + 3 * ease(0.8, 1.1, u)), C.under, 1.1); for (const s of sides) T.cuff(s, 1.02, 1.17, 14 * U, tint(C.under, 1.03)); } else { long(w, u => U * (10.5 - 3 * ease(1.5, 1.85, u)), C.under, 1.84); for (const s of sides) T.cuff(s, 1.8, 1.955, 8.5 * U, tint(C.under, 1.03)); }
        if (suit && near) bowtie(T, w, C.top);
      }
      const br = top === 'peacoat' ? b.bustY + h * 0.018 : knit ? b.bustY + h * 0.005 : top === 'raincoat' ? b.shY - h * 0.02 : suit ? b.bustY - h * 0.005 : b.bustY + h * 0.03, stand = (vest ? 12 : knit ? 13 : top === 'jacket' ? 16 : 19) * U, A = top === 'raincoat' ? 0.085 : top === 'peacoat' ? 0.06 : 0, gap = V(br, (vest || knit ? 46 : 42) * U, shut);
      g = T.bodice({ color: C.top, gap, bare: vest ? 1 : 0, skirt: coat ? 1 : knit ? 0.5 : 0, wind: coat ? 0.1 : 0, off: (t, y) => stand + A * Math.max(0, waist - y) + (coat ? 0 : U * 4 * ease(waist, hip, y)) + fold(t, y, coat ? 2.6 : 3) + (top === 'jacket' ? 5 * U * bump(y, hemY + h * 0.05, h * 0.04) : 0), neck: [knit ? 7 : 9, 0, 0], hem: t => hemY - (suit ? 16 * U * Math.max(0, Math.cos(t)) ** 8 : 0), rows: near ? (coat ? 9 : 7) : (coat ? 4 : 3), paint: knit ? (j, t) => k.scale(j, 0.95 + 0.05 * Math.sin(t * 24)) : undefined });
      const last = g.rows[g.rows.length - 1];
      if (coat && near) T.lined(g); else T.turnIn(last, false, 5, 16, true, 0.42);
      // Facings: the two front edges turn back inside.
      for (const s of sides) { const i = s > 0 ? 0 : g.cols - 1, edge = g.rows.map(r => r[i]), from = near ? 0 : 0; T.turnIn(edge.slice(from), false, 5, 0, s > 0, 0.6, (x, _y, z, d) => { const l = Math.hypot(x, z) || 1; d[0] = -x / l * 0.3 + s * 0.9; d[1] = 0; d[2] = -Math.abs(z) / l * 0.9; }); }
      if (vest) { g.holes.forEach((l, i) => T.turnIn(l, true, 5, 0, true, 0.6, (x, y, z, d) => { d[0] = -sides[i]; d[1] = 0; d[2] = 0; void x; void y; void z; })); }
      else {
        const end = knit ? 1.8 : 1.955; long(g, u => stand * (0.94 - 0.1 * ease(1.3, 1.9, u)) + U * (coat ? 2 : 0), C.top, end, { folds: coat ? 0.8 : 1.15 }).forEach((l, i) => { if (!knit) T.cuffEdge(l, sides[i], end, 5, 0.12); });
        if (knit) for (const s of sides) T.cuff(s, 1.76, 1.95, 8 * U, dark(C.top, 0.94), near ? 1.2 : 0);
        else if (near) { const c = C.under; k.brush(c, M.cloth); for (const s of sides) T.cuff(s, 1.9, 1.985, 5.5 * U, c); if (top === 'jacket' || top === 'peacoat') for (const s of sides) T.cuff(s, 1.78, 1.935, stand * 0.86 + 3.2, dark(C.top, 0.93)); }
      }
      if (knit) band(T, g, gap, hemY, dark(C.top, 0.93), buttonC(C.top), shut); else if (top === 'raincoat') { hood(T, g, C.top); if (near) { if (shut < 1) T.patch(g, -0.1, 0.1, br - 4, hemY + 4, 3.4, tint(C.top, 1.04), { ny: 7, skirt: 1 }); for (let i = 0; i < 5; i++) T.button(g, shut < 1 ? 0.5 : shut + 13 * U, mix(br - h * 0.012, hip - h * 0.03, i / 4), 5.6 * U, buttonC(C.top), M.metal); } }
      else lapels(T, g, gap, br, top, C.top, suit);
      if (near) {
        const pocketY = hip + h * (top === 'peacoat' ? 0.03 : 0.028), flap = dark(C.top, 0.93), wide = coat ? 0.52 : 0.46;
        if (!vest) for (const s of sides) { const t0 = s * 0.62, t1 = s * (0.62 + wide); if (top === 'peacoat') T.patch(g, s * 0.78, s * 0.92, pocketY + h * 0.03, pocketY - h * 0.05, 3.4, flap); else { T.patch(g, t0, t1, pocketY + h * 0.012, Math.max(hemY + h * 0.014, pocketY - h * 0.07), 2.8, tint(C.top, 0.97), { round: 0.12, skirt: g.cut.skirt }); if (top !== 'cardigan') T.patch(g, t0 - s * 0.02, t1 + s * 0.02, pocketY + h * 0.016, pocketY - h * 0.012, 5.4, flap, { skirt: g.cut.skirt }); } }
        else if (suit) for (const s of sides) T.patch(g, s * 0.5, s * 0.92, waist + h * 0.012, waist, 2.8, flap); else for (const s of sides) T.patch(g, s * 0.5, s * 1.0, waist + h * 0.03, waist - h * 0.05, 3, tint(C.top, 0.95), { round: 0.12 });
        if (top === 'jacket' && rnd(94) < 0.6) T.patch(g, 0.52, 0.98, b.bustY + h * 0.034, b.bustY + h * 0.016, 4, flap);
        const bc = top === 'peacoat' ? [0.13, 0.12, 0.12] as RGB : top === 'jacket' && look.hat === 'driver' ? [0.7, 0.56, 0.3] as RGB : buttonC(C.top);
        if (top === 'peacoat') for (let r = 0; r < 3; r++) for (const s of sides) T.button(g, s * 44 * U, mix(br - h * 0.012, hip - h * 0.012, r / 2), 9 * U, bc); else if (top === 'jacket' || vest) for (let i = 0; i < (suit ? 5 : 4); i++) T.button(g, -(shut + 9 * U), mix(br - h * 0.01, hemY + h * 0.03, i / (suit ? 4 : 3)), 6 * U, bc, look.hat === 'driver' ? M.brass : M.paint);
      }
      break;
    }
    case 'dress': {
      const print = rnd(85) < 0.6, band2 = blend(C.top, [0.93, 0.89, 0.8], 0.4); g = closed({ color: C.top, off: (t, y) => U * (6.5 + 3 * ease(b.bustY, waist, y)) + fold(t, y, 1.6), neck: [7, 16 * U, 0], hem: () => waist - h * 0.006, rows: near ? 5 : 2, paint: print && near ? (j, t, y) => k.wash(j, band2, 0.16 * (0.5 + 0.5 * Math.sin(t * 12 + y * 0.09))) : undefined });
      const p = [0, 0, 0], n = near ? 24 : 12, belt = dark(C.top, 0.72), row = (y: number, o: number) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU; onTrunk(b, t, y, U * o, p); const j = k.vert(p[0], y, p[2], t * 0.16, y / 1000); bindTrunk(k, j, b, p[0], y, p[2]); return j; }); k.brush(belt, M.cloth); const r1 = row(waist + h * 0.011, 9), r2 = row(waist + h * 0.009, 13), r3 = row(waist - h * 0.009, 13), r4 = row(waist - h * 0.012, 8); k.band(r1, r2, true, true); k.band(r2, r3, true, true); k.band(r3, r4, true, true); if (near) T.patch(g, -0.1, 0.1, waist + h * 0.012, waist - h * 0.012, 9.5, [0.66, 0.52, 0.28], { mat: M.brass });
      T.collar(g, near ? 0.12 : 0.3, (f, m) => ([[-3, -5], [-2, 7 * U], [5, 8 * U], [24 * U, -6 * U - 16 * U * (1 - f)], [18 * U, -8 * U - 16 * U * (1 - f)]] as [number, number][])[m], 5, blend(C.top, [0.94, 0.9, 0.82], 0.62), { n: near ? 18 : 8, paint: (j, m) => { if (m === 4 || m === 0) k.ao[j] = 0.45; } });
      sleeve = rnd(95) < 0.5 ? 0.78 : 1.28; hands = 'short'; long(g, (u, tau) => U * (8 + 5 * ease(0.3, 0.8, u) + 1.4 * Math.sin(tau * 3)), C.top, sleeve).forEach((l, i) => T.cuffEdge(l, sides[i], sleeve, 3.4, 0.09)); break;
    }
    case 'apron': {
      const rolled = true, y1 = skirted ? waist - h * 0.012 : hip - h * 0.012, belly = near ? 7 : 3; g = closed({ color: C.under, off: (t, y) => U * 8 + fold(t, y, 2), neck: [4, 6 * U, 0], hem: () => y1, rows: belly }); shirtCollar(g, C.under, near ? 0.4 : 0.4); T.turnIn(g.rows[g.rows.length - 1], true, 3.5, 14, true, 0.5);
      if (rolled) { sleeve = 1.16; hands = 'rolled'; long(g, u => U * (10 + 3 * ease(0.8, 1.1, u)), C.under, 1.1); for (const s of sides) T.cuff(s, 1.02, 1.17, 14 * U, tint(C.under, 1.04)); }
      apron(T, g, C.top, hemY); break;
    }
    case 'nightshirt': {
      const col2 = blend(C.top, [0.96, 0.92, 0.84], 0.5), stripe = rnd(96) < 0.6; g = closed({ color: C.top, skirt: 1, wind: 0.1, off: (t, y) => U * (13 + 3 * kid) + 0.11 * Math.max(0, b.pitY - y) * (0.5 + 0.5 * ease(b.pitY, hip, y)) + fold(t, y, 2) + U * 5 * ease(waist, hemY, y) * Math.cos(t * 7 + 1), neck: [8, 6 * U, 0], hem: t => hemY + 10 * U * Math.cos(t * 2), rows: near ? 9 : 4, paint: (j, _t, _y, _r, i) => { if (stripe && near && i % 3 === 0) k.wash(j, col2, 0.75); } });
      if (near) T.lined(g); T.collar(g, near ? 0.1 : 0.3, (f, m) => ([[-3, -5], [-2, 8 * U], [5, 9 * U], [20 * U, -4 * U - 9 * U * (1 - f)], [15 * U, -6 * U - 9 * U * (1 - f)]] as [number, number][])[m], 5, blend(C.top, [0.96, 0.93, 0.86], 0.55), { n: near ? 18 : 8, paint: (j, m) => { if (m === 4 || m === 0) k.ao[j] = 0.45; } });
      if (near) { T.patch(g, -0.075, 0.075, b.shY - h * 0.004, b.bustY - h * 0.02, 2.4, col2, { ny: 3 }); for (let i = 0; i < 3; i++) T.button(g, 0, b.shY - h * 0.014 - i * h * 0.03, 5 * U, dark(C.top, 0.6)); if (kid) T.patch(g, 0.42, 0.95, b.bustY + h * 0.02, b.bustY - h * 0.05, 2.6, tint(C.top, 0.94), { round: 0.2 }); }
      long(g, u => U * (13 + 7 * ease(0.4, 1.8, u) + 3 * kid), C.top, 1.9, { folds: 1.3, paint: (j, _u, tau) => { if (stripe && near && Math.round(tau * 2) % 3 === 0) k.wash(j, col2, 0.7); } }).forEach((l, i) => T.cuffEdge(l, sides[i], 1.9, 4, 0.14)); break;
    }
  }
  T.throat(); return { look, hands, sleeve, bodice: g, trouserTop };
}

/** Set by whoever is sculpting before the clothes go on: bare knees and shins need a colour. */
export const SKIN: { c: RGB; warm: RGB } = { c: [0.8, 0.6, 0.5], warm: [0.85, 0.5, 0.42] };
/** Hex to paint. Pure white and black are pulled in so cloth keeps its modelling. */
export const hue = (hex: number): RGB => { const c: RGB = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; return [mix(0.035, 0.93, c[0]), mix(0.035, 0.92, c[1]), mix(0.038, 0.9, c[2])]; };

function elbow(T: Tailor, s: number, c: RGB) {
  const { k, b } = T, a = [0, 0, 0, 0, 0, 0, 0]; k.brush(c, M.cloth); const put = (u: number, tau: number, o: number) => { T.armLine(s, u, a); const [cx, cy, cz, dx, dy, dz, r] = a; let ex = -dx * dz, ey = -dy * dz, ez = 1 - dz * dz; const l = Math.hypot(ex, ey, ez); ex /= -l; ey /= -l; ez /= -l; const fx = ey * dz - ez * dy, fy = ez * dx - ex * dz, fz = ex * dy - ey * dx, R = r + o, x = cx + R * (ex * Math.cos(tau) + fx * Math.sin(tau)), y = cy + R * (ey * Math.cos(tau) + fy * Math.sin(tau)), z = cz + R * (ez * Math.cos(tau) + fz * Math.sin(tau)), j = k.vert(x, y, z, tau * 0.05, u * 0.3); bindArm(k, j, b, s, x, y, z); return j; };
  const U = b.h / 1750, mid = put(0.99, 0, 21 * U), ring = Array.from({ length: 8 }, (_, i) => { const e = i / 8 * TAU; return put(0.99 + 0.16 * Math.cos(e), 0.85 * Math.sin(e), 19.5 * U); }), out = Array.from({ length: 8 }, (_, i) => { const e = i / 8 * TAU; return put(0.99 + 0.18 * Math.cos(e), 0.95 * Math.sin(e), 12 * U); });
  for (let i = 0; i < 8; i++) { const n = (i + 1) % 8; k.tri(mid, ring[n], ring[i]); k.quad(ring[i], ring[n], out[n], out[i]); }
}

/** Turned-back fronts and the collar they meet in a notch. */
function lapels(T: Tailor, g: Bodice, gap: (y: number) => number, br: number, kind: string, color: RGB, slim: boolean) {
  const { k, b, near } = T, U = b.h / 1750, big = kind === 'peacoat' ? 1.45 : slim ? 0.8 : 1, q = [0, 0, 0], top = b.shY + b.h * 0.012, n = near ? 5 : 2, face = tint(color, 1.05);
  for (const s of [1, -1]) {
    const rows: number[][] = [[], [], [], []]; k.brush(face, M.cloth);
    for (let i = 0; i <= n; i++) {
      const v = i / n, y = mix(br - b.h * 0.006, top, v), gx = gap(y), w = (8 + 48 * Math.sin(Math.min(1, v * 1.02) * Math.PI * 0.62) ** 0.9) * U * big * (v > 0.99 ? 0.94 : 1), a = section(b, y)[0];
      for (let m = 0; m < 4; m++) { const x = gx - 1 + (m === 0 ? 1 : m === 1 ? 0 : m === 2 ? w : w * 0.86), lift = m === 0 ? -5 : m === 1 ? 4.5 : m === 2 ? 5.5 * (0.5 + 0.5 * big) : 0, yy = y + (m >= 2 ? (w * 0.16 * (v - 0.4)) : 0); T.surface(g, s * Math.asin(clamp(x / Math.max(a, b.rNeck + 10), 0, 0.97)), yy, lift, q); const j = k.vert(q[0], q[1], q[2], x * 0.001, y / 1000); bindTrunk(k, j, b, q[0], q[1], q[2]); if (m === 0 || m === 3) { k.ao[j] = 0.42; k.scale(j, 0.72); } rows[m].push(j); }
    }
    for (let m = 0; m < 3; m++) k.band(rows[m], rows[m + 1], false, s < 0);
  }
  T.fold(g, 0.66, 27 * U * (0.8 + 0.2 * big), f => [Math.min((0.31 + 0.1 * (1 - f)) * big, 0.3 + 0.25 * ease(0.22, 0, f) + 0.1 * ease(0.6, 1, f)), 0.05 * (1 - f)], slim ? face : tint(color, 0.95), { bind: 0.18, roll: 3, plump: 5 });
}
/** The knitted edge of a cardigan: up one side, round the neck, down the other. */
function band(T: Tailor, g: Bodice, gap: (y: number) => number, hem: number, color: RGB, bc: RGB, shut: number) {
  const { k, b, near } = T, U = b.h / 1750, q = [0, 0, 0], n = near ? 9 : 4, w = 17 * U, rows: number[][] = [[], [], [], []]; k.brush(color, M.cloth);
  const add = (t: number, y: number, dt: number, onYoke: boolean) => { for (let m = 0; m < 4; m++) { const lift = m === 0 || m === 3 ? -3 : 3.6, e = m < 2 ? 0 : dt; if (onYoke) g.at(t, m < 2 ? 0 : 0.12, lift, q); else T.surface(g, t + e, y, lift, q); const j = k.vert(q[0], q[1], q[2], m * 0.006, y / 1000); bindTrunk(k, j, b, q[0], q[1], q[2], g.cut.skirt ?? 0); if (m === 0 || m === 3) k.ao[j] = 0.55; rows[m].push(j); } };
  const side = (s: number, i: number) => { const y = mix(hem, b.shY + b.h * 0.006, i / n), a = section(b, y)[0], x = Math.max(1, gap(y)); add(s * Math.asin(clamp((x - 1) / a, 0, 0.9)), y, s * w / a, false); };
  for (let i = 0; i <= n; i++) side(1, i); const t0 = Math.asin(clamp(gap(b.shY) / (b.rNeck + 12), 0, 0.95)) + 0.2, m = near ? 9 : 4; for (let i = 0; i <= m; i++) add(t0 + (TAU - 2 * t0) * i / m, b.shY, 0, true); for (let i = n; i >= 0; i--) side(-1, i);
  for (let e = 0; e < 3; e++) k.band(rows[e], rows[e + 1], false, false);
  if (near) for (let i = 0; i < 5; i++) T.button(g, -(shut + 8 * U), mix(b.bustY - b.h * 0.004, hem + b.h * 0.02, i / 4), 5.4 * U, bc);
}
/** A hood lying down: a deep soft roll behind the neck, thinning to the throat. */
function hood(T: Tailor, g: Bodice, color: RGB) {
  const U = T.b.h / 1750, k = T.k;
  T.collar(g, 0.42, (f, m) => { const d = f * f * (3 - 2 * f), a: [number, number][] = [[-2, -6], [1, mix(26, 34, d)], [10 + 12 * d, mix(30, 44, d)], [24 + 34 * d, mix(16, 26, d)], [30 + 52 * d, mix(-4, -18, d)], [22 + 38 * d, mix(-14, -52, d)], [8, mix(-14, -44, d)]]; return [a[m][0] * U, a[m][1] * U]; }, 7, tint(color, 0.98), { bind: 0.15, n: T.near ? 14 : 8, paint: (j, m) => { if (m === 0) { k.ao[j] = 0.35; k.scale(j, 0.7); } else if (m === 1) k.ao[j] = 0.6; else if (m >= 5) k.ao[j] = 0.5; } });
}
function bowtie(T: Tailor, g: Bodice, color: RGB) {
  const { k, b } = T, U = b.h / 1750, q = [0, 0, 0]; T.surface(g, 0, b.shY + b.h * 0.004, 7, q); k.brush(tint(color, 0.8), M.cloth);
  const put = (x: number, y: number, z: number) => { const j = k.vert(q[0] + x * U, q[1] + y * U, q[2] + z * U); k.pull(j, B.chest, 1); return j; };
  for (const s of [1, -1]) { const a = [put(s * 3, 5, 3), put(s * 30, 13, 0), put(s * 31, -13, 0), put(s * 3, -5, 3)], c = put(s * 20, 0, 8), z = [put(s * 3, 4, -3), put(s * 29, 11, -6), put(s * 30, -11, -6), put(s * 3, -4, -3)]; for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; if (s > 0) { k.tri(c, a[n], a[i]); k.quad(a[i], a[n], z[n], z[i]); } else { k.tri(c, a[i], a[n]); k.quad(a[n], a[i], z[i], z[n]); } } }
  const r = [put(-6, 6, 4), put(6, 6, 4), put(6, -6, 4), put(-6, -6, 4)], o = [put(-6, 7, -3), put(6, 7, -3), put(6, -7, -3), put(-6, -7, -3)], c = put(0, 0, 8); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; k.tri(c, r[n], r[i]); k.quad(r[i], r[n], o[n], o[i]); }
}
/** Bib, skirt and strings. */
function apron(T: Tailor, g: Bodice, color: RGB, hem: number) {
  const { k, b, near } = T, U = b.h / 1750, q = [0, 0, 0], h = b.h, w = b.waistY, bibT = b.bustY + h * 0.032, stain = tint(color, 0.8, 0.74, 0.66);
  const nx = near ? 8 : 4, ys = near ? [bibT, mix(bibT, w, 0.2), mix(bibT, w, 0.42), mix(bibT, w, 0.7), w + h * 0.008, w - h * 0.03, b.hipY - h * 0.02, mix(b.hipY, hem, 0.4), mix(b.hipY, hem, 0.72), hem] : [bibT, w, b.hipY - h * 0.03, hem], rows: number[][] = [], back: number[][] = [];
  T.beneath(g); k.brush(color, M.cloth);
  const spread = (y: number) => y > w ? mix(0.56, 0.8, ease(bibT, w, y)) : mix(0.92, 1.12, ease(w, w - h * 0.05, y)), extra: number[][] = ys.map(() => new Array(nx + 1).fill(0));
  if (near) for (let r = 0; r + 1 < ys.length && ys[r + 1] > w; r++) for (let i = 0; i < nx; i++) { const a = i / nx * 2 - 1, c = (i + 1) / nx * 2 - 1, d = T.proud(g, a * spread(ys[r]), c * spread(ys[r]), ys[r], a * spread(ys[r + 1]), c * spread(ys[r + 1]), ys[r + 1]); for (const [e, m] of [[r, i], [r, i + 1], [r + 1, i], [r + 1, i + 1]]) extra[e][m] = Math.max(extra[e][m], d); }
  for (const y of ys) { const wide = y > w ? mix(0.56, 0.8, ease(bibT, w, y)) : mix(0.92, 1.12, ease(w, w - h * 0.05, y)), ra: number[] = [], rb: number[] = []; for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, t = u * wide, d = Math.max(0, b.hipY - y), fl = (y > w ? 6 : 8) * U + extra[rows.length][i] + d * 0.03 + U * 7 * Math.sin(u * 7 + 1) * ease(b.hipY, hem, y); for (const [r, o] of [[ra, 0], [rb, -4]] as [number[], number][]) { if (y > b.hipY) T.surface(g, t, y, fl + o, q); else { onTrunk(b, t, b.hipY, g.cut.off(t, b.hipY) + fl + o + d * 0.03, q); q[1] = y; T.clear(q, 8 * U + o); } const j = k.vert(q[0], q[1], q[2], t * 0.16, y / 1000); bindTrunk(k, j, b, q[0], q[1], q[2], 1); if (o) { k.scale(j, 0.6); k.ao[j] = 0.4; } else { k.wind[j] = Math.round(24 * ease(b.hipY, hem, y)); k.wash(j, stain, 0.4 * Math.max(0, T.rnd(120 + i * 7 + rows.length) - 0.7)); } r.push(j); } } rows.push(ra); back.push(rb); }
  for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], false, true);
  const rim = [...rows[0], ...rows.slice(1).map(r => r[nx]), ...rows[rows.length - 1].slice(0, nx).reverse(), ...rows.slice(1, -1).map(r => r[0]).reverse()], rim2 = [...back[0], ...back.slice(1).map(r => r[nx]), ...back[back.length - 1].slice(0, nx).reverse(), ...back.slice(1, -1).map(r => r[0]).reverse()]; k.band(rim, rim2, true, false);
  if (near) for (let r = 5; r + 1 < back.length; r++) k.band(back[r], back[r + 1], false, false);
  if (near) { // pocket, waistband, strap and bow
    { // The pocket is laid on the apron itself, so it swings with it.
      const c0 = 2, c1 = nx - 2, m = c1 - c0, col = tint(color, 0.95), at = (c: number, v: number, lift: number) => { const a = rows[5][c] * 3, z = rows[6][c] * 3, x = mix(k.p[a], k.p[z], v), y = mix(k.p[a + 1], k.p[z + 1], v), zz = mix(k.p[a + 2], k.p[z + 2], v), l = Math.hypot(x, zz) || 1, j = k.vert(x + x / l * lift, y, zz + zz / l * lift, x / 1000, y / 1000); bindTrunk(k, j, b, x, y, zz, 1); return j; };
      k.brush(col, M.cloth); const top = Array.from({ length: m + 1 }, (_, i) => at(c0 + i, 0.02, 7.5 * U)), hemT = top.map((_, i) => at(c0 + i, 0.15, 7 * U)), low = top.map((_, i) => at(c0 + i, i === 0 || i === m ? 0.9 : 0.97, 6 * U)); hemT.forEach(j => k.scale(j, 0.93)); k.band(top, hemT, false, true); k.band(hemT, low, false, true);
      k.brush(tint(col, 0.66), M.cloth); const skin = (r: number[], v: number[]) => r.map((_, i) => at(c0 + i, v[i], -0.6)), lowIn = skin(low, low.map((_, i) => i === 0 || i === m ? 0.92 : 0.99)), topIn = skin(top, top.map(() => 0.03)); k.band(low, lowIn, false, true); k.band(topIn, top, false, true); for (const [a, z, a2, z2] of [[top[0], low[0], topIn[0], lowIn[0]], [low[m], top[m], lowIn[m], topIn[m]]]) k.quad(a2, z2, z, a);
    }
    k.brush(tint(color, 0.93), M.cloth); const p = [0, 0, 0], n = 20, row = (y: number, o: number) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU; T.surface(g, t, y, o || mix(7.5, 13, ease(1.5, 0.9, Math.min(t, TAU - t))) * U, p); const j = k.vert(p[0], p[1], p[2], t * 0.16, y / 1000); bindTrunk(k, j, b, p[0], p[1], p[2]); return j; }), r1 = row(w + h * 0.01, 5), r2 = row(w + h * 0.009, 0), r3 = row(w - h * 0.009, 0), r4 = row(w - h * 0.01, 5); k.band(r1, r2, true, true); k.band(r2, r3, true, true); k.band(r3, r4, true, true);
    strap(T, g, [[-0.52, bibT - 4, 7], [-0.62, b.shY - h * 0.01, 7], [-1.0, b.shY + h * 0.03, 9], [-1.9, b.shY + h * 0.036, 9], [-2.6, b.shY + h * 0.036, 8], [Math.PI, b.shY + h * 0.036, 8], [-TAU + 2.6 - 0, b.shY + h * 0.036, 8], [1.9 - TAU, b.shY + h * 0.036, 9], [1.0 - TAU, b.shY + h * 0.03, 9], [0.62 - TAU, b.shY - h * 0.01, 7], [0.52 - TAU, bibT - 4, 7]].map(a => [a[0] === Math.PI ? -Math.PI : a[0], a[1], a[2]] as [number, number, number]), 9 * U, tint(color, 0.93));
    T.surface(g, Math.PI, w, 17 * U, q); const c = [...q]; k.brush(tint(color, 0.84), M.cloth); for (const s of [1, -1]) { const L = [[0, 5], [42, 28], [60, 8], [42, -16], [0, -5]].map(([x, y]) => { const j = k.vert(c[0] + s * x * U, c[1] + y * U, c[2] - (x > 30 ? 4 : 0) * U); k.pull(j, B.spine, 1); return j; }), m = k.vert(c[0] + s * 30 * U, c[1] + 5 * U, c[2] - 17 * U); k.pull(m, B.spine, 1); for (let i = 0; i < 5; i++) { const e = (i + 1) % 5; if (s > 0) k.tri(m, L[i], L[e]); else k.tri(m, L[e], L[i]); } const tail = [[4, 0], [16, 0], [34, -120], [18, -126]].map(([x, y]) => { const j = k.vert(c[0] + s * x * U, c[1] + y * U, c[2] - (y < 0 ? 4 : 3) * U); k.pull(j, y < 0 ? B.hips : B.spine, 1); k.wind[j] = y < 0 ? 40 : 0; return j; }); if (s < 0) k.quad(tail[0], tail[3], tail[2], tail[1]); else k.quad(tail[0], tail[1], tail[2], tail[3]); }
  }
}
/** A flat strap that follows the cloth through a list of [bearing, height, lift]. */
export function strap(T: Tailor, g: Bodice, path: readonly (readonly [number, number, number])[], half: number, color: RGB, mat: number = M.cloth, last?: (j: number) => void): void {
  const { k, b, near } = T, pts: number[][] = [], cut = near ? 3 : 1, via = (a: number, p: number, z: number, e: number, u: number) => p + 0.5 * u * (z - a + u * (2 * a - 5 * p + 4 * z - e + u * (3 * (p - z) + e - a)));
  for (let i = 0; i + 1 < path.length || i + 1 === path.length; i++) for (let m = 0; m < (i + 1 === path.length ? 1 : cut); m++) { const a = path[Math.max(0, i - 1)], c = path[i], z = path[Math.min(path.length - 1, i + 1)], e = path[Math.min(path.length - 1, i + 2)], u = m / cut, q = [0, 0, 0]; T.surface(g, via(a[0], c[0], z[0], e[0], u), via(a[1], c[1], z[1], e[1], u), via(a[2], c[2], z[2], e[2], u) + 2, q); pts.push(q); }
  const n = pts.length, A: number[] = [], Z: number[] = [], A2: number[] = [], Z2: number[] = []; k.brush(color, mat);
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], z = pts[Math.min(n - 1, i + 1)]; let dx = z[0] - a[0], dy = z[1] - a[1], dz = z[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let nx = p[0], ny = p[1] > b.shY ? (p[1] - b.shY) * 3 + 20 : 0, nz = p[2] - b.cz[5]; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; let cx = dy * nz - dz * ny, cy = dz * nx - dx * nz, cz = dx * ny - dy * nx; const w = Math.hypot(cx, cy, cz) || 1; cx /= w; cy /= w; cz /= w;
    for (const [list, s, up] of [[A2, -1, -4], [A, -1, 0], [Z, 1, 0], [Z2, 1, -4]] as [number[], number, number][]) { const j = k.vert(p[0] + cx * half * s + nx * up, p[1] + cy * half * s + ny * up, p[2] + cz * half * s + nz * up, s * half / 1000, i * 0.05); bindTrunk(k, j, b, p[0], p[1], p[2], 0); if (up) k.ao[j] = 0.6; last?.(j); list.push(j); }
  }
  k.band(A2, A, false, true); k.band(A, Z, false, true); k.band(Z, Z2, false, true);
}
