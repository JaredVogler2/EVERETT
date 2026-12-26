// The finishing bench. These things are looked at from half a metre away for
// thirty years, so edges are eased, shade is worked into the corners, paper is
// drawn flat and then bent, and thumbs leave marks.
//
// A Shop is a Kit that works in MILLIMETRES. finish() hands back an ordinary
// Mesh in metres. +X long axis, +Y up, grip at the origin.
import { kindOf } from '../surfaces.ts';
import { Kit, M, add, cross, dot, len, scale, sub, unit, weld, type Mesh, type Paint, type V2, type V3 } from '../kit.ts';

export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** One colour part of the way to another. */
export const blend = (a: number, b: number, t: number) => { const q = clamp(t), f = (s: number) => Math.round(mix((a >> s) & 255, (b >> s) & 255, q)) << s; return f(16) | f(8) | f(0); };

// ---- outlines, in the plane ---------------------------------------------------

export const circle = (r: number, n = 16, x = 0, y = 0, from = 0): V2[] => Array.from({ length: n }, (_, i): V2 => { const a = from + i / n * TAU; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
export const oval = (rx: number, ry: number, n = 16, x = 0, y = 0): V2[] => Array.from({ length: n }, (_, i): V2 => { const a = i / n * TAU; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
export const arc = (r: number, a0: number, a1: number, n: number, x = 0, y = 0): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const a = mix(a0, a1, i / n); return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
/** Rounded oblong, centred. */
export function oblong(w: number, h: number, r: number, n = 3, x = 0, y = 0): V2[] {
  const q = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3), out: V2[] = [];
  for (const [sx, sy, a] of [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]] as const) for (let i = 0; i <= n; i++) { const t = (a + i / n) * Math.PI / 2; out.push([x + sx * (w / 2 - q) + q * Math.cos(t), y + sy * (h / 2 - q) + q * Math.sin(t)]); }
  return out;
}
/** Cuts from a to b in n even steps, with extra ones close round each fold. */
export function cuts(a: number, b: number, n: number, folds: number[] = [], turn = 1.2): number[] {
  const l = Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)).filter(x => folds.every(f => Math.abs(x - f) > turn * 1.4)); for (const f of folds) l.push(f - turn, f - turn / 2, f, f + turn / 2, f + turn); return l.sort((x, y) => x - y);
}
/** A line through a few points that a wrist could have drawn. */
export function curve(p: V2[], per = 6, closed = false): V2[] {
  const n = p.length, out: V2[] = [], at = (i: number) => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let j = 0; j < per; j++) { const t = j / per, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)) as V2); } }
  if (!closed) out.push(p[n - 1]);
  return out;
}
/** The same through space. */
export function curve3(p: V3[], per = 6): V3[] { const a = curve(p.map(q => [q[0], q[1]]), per), b = curve(p.map(q => [q[2], 0]), per); return a.map((q, i) => [q[0], q[1], b[i][0]]); }
export const shift = (p: V2[], x: number, y: number, k = 1, a = 0): V2[] => { const c = Math.cos(a) * k, s = Math.sin(a) * k; return p.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); };
export const area2 = (p: V2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; };
const turn2 = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const same = (a: V2, b: V2) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
/** Move an outline in (or out) by d. Fine for the small distances a file takes off. */
export function inset(p: V2[], d: number): V2[] {
  const s = Math.sign(area2(p)) || 1;
  return p.map((q, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], e = (u: V2, v: V2): V2 => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l * s, (v[0] - u[0]) / l * s]; };
    const n = e(a, q), m = e(q, b), x = n[0] + m[0], y = n[1] + m[1], l = Math.hypot(x, y) || 1, k = d * Math.min(2.2, 2 / l) / l;
    return [q[0] + x * k, q[1] + y * k];
  });
}
/** Cut a flat shape into triangles. Outer edge counter-clockwise, holes any way round. */
export function facets(outer: V2[], holes: V2[][] = []): { p: V2[]; f: number[] } {
  let p = area2(outer) < 0 ? [...outer].reverse() : [...outer];
  const cut = (a: V2, b: V2, c: V2, d: V2) => turn2(a, b, c) * turn2(a, b, d) < -1e-12 && turn2(c, d, a) * turn2(c, d, b) < -1e-12;
  for (const h of [...holes].sort((a, b) => Math.max(...b.map(q => q[0])) - Math.max(...a.map(q => q[0])))) {
    const w = area2(h) > 0 ? [...h].reverse() : [...h]; let best = 1e18, bi = 0, bj = 0;
    for (let i = 0; i < w.length; i++) for (let j = 0; j < p.length; j++) {
      const d = (w[i][0] - p[j][0]) ** 2 + (w[i][1] - p[j][1]) ** 2; if (d >= best) continue;
      let ok = true; for (let e = 0; ok && e < p.length; e++) if (cut(w[i], p[j], p[e], p[(e + 1) % p.length])) ok = false; for (let e = 0; ok && e < w.length; e++) if (cut(w[i], p[j], w[e], w[(e + 1) % w.length])) ok = false;
      if (ok) { best = d; bi = i; bj = j; }
    }
    p = [...p.slice(0, bj + 1), ...w.slice(bi), ...w.slice(0, bi + 1), ...p.slice(bj)];
  }
  const id = p.map((_, i) => i), f: number[] = [];
  while (id.length > 3) {
    let pick = -1, fat = 0; const n = id.length;
    for (let i = 0; i < n; i++) {
      const a = p[id[(i + n - 1) % n]], b = p[id[i]], c = p[id[(i + 1) % n]], t = turn2(a, b, c); if (t <= 1e-10) continue;
      const q = t / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2 + (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2); if (q <= fat) continue;
      let clear = true; for (let j = 0; clear && j < n; j++) { const o = p[id[j]]; if (same(o, a) || same(o, b) || same(o, c)) continue; if (turn2(a, b, o) >= -1e-10 && turn2(b, c, o) >= -1e-10 && turn2(c, a, o) >= -1e-10) clear = false; }
      if (clear) { pick = i; fat = q; if (q > 0.2) break; }
    }
    if (pick < 0) pick = 0;                                          // a sliver: let it go
    f.push(id[(pick + n - 1) % n], id[pick], id[(pick + 1) % n]); id.splice(pick, 1);
  }
  if (id.length === 3) f.push(id[0], id[1], id[2]);
  return { p, f };
}
/** Teeth. */
export function gear(teeth: number, root: number, tip: number, x = 0, y = 0, from = 0): V2[] {
  const out: V2[] = []; for (let i = 0; i < teeth; i++) for (const [t, r] of [[0, root], [0.22, root], [0.36, tip], [0.64, tip], [0.78, root]] as const) { const a = from + (i + t) / teeth * TAU; out.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return out;
}

/** Halve long edges until none is longer than `most`, so that colour and shade have somewhere to land. */
function refine(pts: V3[], uv: V2[], faces: number[], most: number): { p: V3[]; u: V2[]; f: number[] } {
  const p = [...pts], u = [...uv], mid = new Map<number, number>(); let f = faces;
  const half = (a: number, b: number) => { const k = Math.min(a, b) * 65536 + Math.max(a, b); let i = mid.get(k); if (i === undefined) { i = p.length; p.push(scale(add(p[a], p[b]), 0.5)); u.push([(u[a][0] + u[b][0]) / 2, (u[a][1] + u[b][1]) / 2]); mid.set(k, i); } return i; };
  for (let round = 0, more = true; more && round < 7; round++) {
    const g: number[] = []; more = false;
    for (let i = 0; i < f.length; i += 3) {
      let t = [f[i], f[i + 1], f[i + 2]]; const far = [0, 1, 2].map(j => len(sub(p[t[j]], p[t[(j + 1) % 3]])) > most), n = far.filter(Boolean).length; if (!n) { g.push(...t); continue; } more = true;
      if (n === 3) { const [a, b, c] = t, x = half(a, b), y = half(b, c), z = half(c, a); g.push(a, x, z, x, b, y, z, y, c, x, y, z); continue; }
      const r = n === 1 ? far.indexOf(true) : (far.indexOf(false) + 1) % 3; t = [t[r], t[(r + 1) % 3], t[(r + 2) % 3]]; const [a, b, c] = t, x = half(a, b); if (n === 1) g.push(a, x, c, x, b, c); else { const y = half(b, c); g.push(x, b, y, a, x, y, a, y, c); }
    }
    f = g;
  }
  return { p, u, f };
}

// ---- the shop -------------------------------------------------------------------

type Tint = (p: V3, u: number, v: number, i: number) => number | undefined;
interface Skin {
  tint?: Tint; glow?: (p: V3) => number; both?: boolean;
  /** Drawn from the inside only. Glass is made this way round, so you see through the near wall to what is in it. */
  inside?: boolean;
  /** Lay flat work over a curved thing: moves each point in the local frame. */
  lift?: (p: V3) => V3;
}
/** Where hands, sun or files have been. n limits it to surfaces facing one way. */
export interface Wear { at: V3; r: number | V3; c: number; k?: number; n?: V3; only?: number }
export interface Finish {
  /** Edges sharper than this many degrees stay edges. */
  crease?: number;
  /** 0..1 how dark corners go. */
  shade?: number;
  /** Size of the little cubes the shade is worked out on, in millimetres. */
  cell?: number;
  /** It stands on something, so its feet are in shade. */
  stand?: boolean;
  /** Fineness of grain, 1 for the usual. */
  grain?: number;
  /** Drawn flat, then folded or curled. In millimetres. */
  bend?: (p: V3) => V3;
  wear?: Wear[];
  /** Print layers, this many millimetres apart, along the given axis. */
  layers?: number;
  /** Where it touches the table. Worked out if not given. */
  rest?: V3;
  /** One piece of something bigger. gather() will see to the shade and the anchors. */
  part?: boolean;
}

export class Shop extends Kit {
  private now: Paint = { c: 0x999999 };
  private open = 1;
  private patches: Mesh[] = [];
  private lines: [number[], number[]] = [[], []];
  private most = 0;
  constructor(seed = 1) { super(seed); this.size(0.001); }
  override paint(p: Paint | number): this { this.now = typeof p === 'number' ? { c: p } : p; return super.paint(p); }
  override openSky(v: number): this { this.open = v; return super.openSky(v); }
  /** The same paint with something changed. */
  tone(more: Partial<Paint>): this { return this.paint({ ...this.now, ...more }); }

  /** From here on, no edge longer than this many millimetres. For big plain faces, so they can be worn and shaded in the middle. 0 is as drawn. */
  fine(most: number): this { this.most = most; return this; }

  /** The kit's own surface, which doesn't know when it's being built in a mirror. */
  override skin(rings: V3[][], opt: Parameters<Kit['skin']>[1] = {}): this {
    const o = this.apply([0, 0, 0]), ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => sub(this.apply(e as V3), o));
    return super.skin(dot(cross(ax[0], ax[1]), ax[2]) < 0 ? rings.map(r => [...r].reverse()) : rings, opt);
  }

  /** Raw surface: triples of point numbers, counter-clockwise from outside. */
  patch(pts: V3[], uv: V2[], faces: number[], opt: Skin = {}): this {
    if (this.most) { const r = refine(pts, uv, faces, this.most); pts = r.p; uv = r.u; faces = r.f; }
    const { c, m = 0, glow = 0, wind = 0, vary = 0.06, v: kind = kindOf(m, c) } = this.now, k = 1 + (this.rand() - 0.5) * 2 * vary, sides = opt.both ? 2 : 1;
    const o = this.apply([0, 0, 0]), ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => sub(this.apply(e as V3), o)), flip = (dot(cross(ax[0], ax[1]), ax[2]) < 0) !== !!opt.inside;
    const W = pts.map(p => this.apply(opt.lift ? opt.lift(p) : p)), keep: number[] = [];
    for (let i = 0; i < faces.length; i += 3) { const [a, b, d] = [W[faces[i]], W[faces[i + 1]], W[faces[i + 2]]]; if (len(cross(sub(b, a), sub(d, a))) > 1e-13) keep.push(faces[i], faces[flip ? i + 2 : i + 1], faces[flip ? i + 1 : i + 2]); }
    const n = keep.length, all = n * sides, out: Mesh = { position: new Float32Array(all * 3), normal: new Int8Array(all * 4), color: new Uint8Array(all * 4), aux: new Uint8Array(all * 4), uv: new Float32Array(all * 2), index: new Uint32Array(all), anchors: {}, lights: [], floors: [], solids: [], zones: [], marks: {} };
    const hue = pts.map((p, i) => { const h = opt.tint?.(p, uv[i][0], uv[i][1], i) ?? c; return [Math.min(255, ((h >> 16) & 255) * k), Math.min(255, ((h >> 8) & 255) * k), Math.min(255, (h & 255) * k)]; }), warm = pts.map(p => Math.round(clamp(opt.glow?.(p) ?? glow) * 255));
    for (let s = 0; s < sides; s++) for (let i = 0; i < n; i += 3) {
      const t = s ? [keep[i], keep[i + 2], keep[i + 1]] : [keep[i], keep[i + 1], keep[i + 2]], N = unit(cross(sub(W[t[1]], W[t[0]]), sub(W[t[2]], W[t[0]])));
      for (let j = 0; j < 3; j++) { const q = s * n + i + j, v = t[j]; out.position.set(W[v], q * 3); for (let e = 0; e < 3; e++) { out.normal[q * 4 + e] = Math.round(N[e] * 127); out.color[q * 4 + e] = hue[v][e]; } out.color[q * 4 + 3] = 255; out.aux[q * 4] = m + 16 * kind; out.aux[q * 4 + 1] = warm[v]; out.aux[q * 4 + 2] = Math.round(wind * 255); out.aux[q * 4 + 3] = Math.round(this.open * 255); out.uv[q * 2] = uv[v][0]; out.uv[q * 2 + 1] = uv[v][1]; out.index[q] = q; }
    }
    this.patches.push(out); return this;
  }
  /** Stitch a skin over rings, each counter-clockwise when seen from the far end. Different quads may have different paint, or null for a hole. */
  loft(rings: V3[][], opt: Skin & { open?: boolean; caps?: boolean | 'first' | 'last'; paint?: (ring: number, point: number) => Paint | null | undefined; around?: boolean } = {}): this {
    const n = rings[0].length, span = opt.open ? n - 1 : n, w = span + 1, pts: V3[] = [], uv: V2[] = [], groups = new Map<Paint, number[]>(), base = this.now; let along = 0;
    rings.forEach((g, r) => { if (r) { let d = 0; for (let i = 0; i < n; i++) d += len(sub(g[i], rings[r - 1][i])); along += d / n; } let round = 0; for (let i = 0; i <= span; i++) { if (i) round += len(sub(g[i % n], g[i - 1])); pts.push(g[i % n]); uv.push(opt.around ? [round, along] : [along, round]); } });
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < span; i++) { const own = opt.paint?.(r, i); if (own === null) continue; const p = own ?? base, a = r * w + i, f = groups.get(p) ?? []; f.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); groups.set(p, f); }
    for (const [p, f] of groups) { this.paint(p); this.patch(pts, uv, f, opt); }
    this.paint(base);
    if (opt.caps && !opt.open) for (const last of [false, true]) { if (opt.caps === (last ? 'first' : 'last')) continue; const g = rings[last ? rings.length - 1 : 0]; let c: V3 = [0, 0, 0]; for (const p of g) c = add(c, scale(p, 1 / n)); const f: number[] = []; for (let i = 0; i < n; i++) f.push(n, last ? i : (i + 1) % n, last ? (i + 1) % n : i); const all = [...g, c], e = unit(sub(g[0], c)), q = unit(cross(cross(sub(g[1], c), sub(g[0], c)), e)); this.patch(all, all.map(p => [dot(sub(p, c), e), dot(sub(p, c), q)]), f, opt); }
    return this;
  }
  /** Turned about Y. The profile runs bottom to top as [radius, y] and may come back down the inside. */
  spin(profile: V2[], seg = 16, opt: Skin & { arc?: number; from?: number; caps?: boolean; paint?: (ring: number, point: number) => Paint | null | undefined; around?: boolean; shape?: (r: number, y: number, a: number) => number } = {}): this {
    const whole = opt.arc === undefined, n = whole ? seg : seg + 1;
    return this.loft(profile.map(([r, y]) => Array.from({ length: n }, (_, i): V3 => { const a = (opt.from ?? 0) - i / seg * (opt.arc ?? TAU), q = Math.max(1e-3, opt.shape ? opt.shape(r, y, a) : r); return [q * Math.cos(a), y, q * Math.sin(a)]; })), { around: true, ...opt, open: !whole });
  }
  /** Turned about the line from a to b. The profile is [distance from a, radius], going forwards. */
  turned(a: V3, b: V3, prof: V2[], seg = 10, opt: Skin & { caps?: boolean | 'first' | 'last'; paint?: (ring: number, point: number) => Paint | null | undefined; from?: number; shape?: (s: number, r: number, t: number) => V2 } = {}): this {
    const d = unit(sub(b, a)), e = unit(cross(Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], d)), u = cross(d, e);
    return this.loft(prof.map(([s, r]) => Array.from({ length: seg }, (_, i): V3 => { const t = (opt.from ?? 0) + i / seg * TAU, [q, w] = opt.shape ? opt.shape(s, r, t) : [s, r], z = Math.max(1e-3, w); return add(add(a, scale(d, q)), add(scale(e, z * Math.cos(t)), scale(u, z * Math.sin(t)))); })), { around: true, ...opt });
  }
  /** A pipe along a path whose bore changes. Round, or squashed by `flat`. */
  pipe(path: V3[], r: (t: number) => number, seg = 10, opt: Skin & { caps?: boolean | 'first' | 'last'; flat?: number; up?: V3; paint?: (ring: number, point: number) => Paint | null | undefined } = {}): this {
    const n = path.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + len(sub(path[i], path[i - 1]))); let u: V3 = opt.up ?? [0, 1, 0];
    return this.loft(path.map((c, i) => {
      const d = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])); let e = cross(u, d); if (len(e) < 0.05) e = cross(Math.abs(d[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1], d); e = unit(e); u = cross(d, e); const w = r(L[i] / L[n - 1]);
      return Array.from({ length: seg }, (_, j): V3 => { const t = j / seg * TAU; return add(c, add(scale(e, Math.cos(t) * w * (opt.flat ?? 1)), scale(u, Math.sin(t) * w))); });
    }), { around: true, ...opt });
  }
  /** A cord wound round a line, like the one on a telephone. */
  coil(path: V3[], R: number, r: number, turns: number, seg = 4, per = 7): this {
    const n = Math.round(turns * per), len2 = [0]; for (let i = 1; i < path.length; i++) len2.push(len2[i - 1] + len(sub(path[i], path[i - 1]))); const L = len2[len2.length - 1], out: V3[] = [];
    for (let i = 0; i <= n; i++) { const s = i / n * L; let j = 1; while (j < path.length - 1 && len2[j] < s) j++; const t = (s - len2[j - 1]) / (len2[j] - len2[j - 1] || 1), c = add(path[j - 1], scale(sub(path[j], path[j - 1]), t)), d = unit(sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)])), e = unit(cross(Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], d)), u = cross(d, e), a = i / per * TAU, q = R * Math.min(1, Math.min(i, n - i) / 3); out.push(add(c, add(scale(e, Math.cos(a) * q), scale(u, Math.sin(a) * q)))); }
    return this.pipe(out, () => r, seg, { caps: r > 1.45 });
  }
  /** A surface drawn by a function of two numbers, each 0..1. Faces the way du × dv points. */
  drape(nu: number, nv: number, f: (u: number, v: number) => V3, opt: Skin = {}): this {
    const pts: V3[] = [], uv: V2[] = [], id: number[] = []; let lu = 0, lv = 0;
    for (let i = 0; i < 8; i++) { lu += len(sub(f((i + 1) / 8, 0.5), f(i / 8, 0.5))); lv += len(sub(f(0.5, (i + 1) / 8), f(0.5, i / 8))); }
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pts.push(f(i / nu, j / nv)); uv.push([i / nu * lu, j / nv * lv]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if ((i + j) % 2) id.push(a, a + 1, b + 1, a, b + 1, b); else id.push(a, a + 1, b, a + 1, b + 1, b); }
    return this.patch(pts, uv, id, opt);
  }
  /** Cut from flat stock in local XY, thickness along Z from z, edges eased by a file. */
  plate(shape: V2[], t: number, opt: { z?: number; bevel?: number; /** File the edge to a ridge instead of leaving a flat. */ round?: boolean; holes?: V2[][]; edge?: Paint; back?: boolean; tint?: Tint; lift?: (p: V3) => V3 } = {}): this {
    const b = Math.min(opt.bevel ?? 0, t * 0.45), z0 = opt.z ?? -t / 2, z1 = z0 + t, base = this.now, shade: Paint = { ...base, c: this.exact(base), vary: 0 }, edge = opt.edge ?? shade, on = { tint: opt.tint, lift: opt.lift };
    const outer = area2(shape) < 0 ? [...shape].reverse() : shape, holes = (opt.holes ?? []).map(h => area2(h) > 0 ? [...h].reverse() : h);
    const face = facets(b ? inset(outer, b) : outer, b ? holes.map(h => inset(h, -b)) : holes), uv = face.p;
    this.paint(shade).patch(face.p.map(([x, y]) => [x, y, z1]), uv, face.f, on);
    if (opt.back !== false) { const f = [...face.f]; for (let i = 0; i < f.length; i += 3) [f[i + 1], f[i + 2]] = [f[i + 2], f[i + 1]]; this.patch(face.p.map(([x, y]) => [x, y, z0]), uv, f, on); }
    for (const [i, h] of [outer, ...holes].entries()) {
      const g = b ? inset(h, i ? -b : b) : h, ring = (q: V2[], z: number): V3[] => q.map(([x, y]) => [x, y, z]);
      if (opt.round && b) { this.paint(edge).loft(opt.back === false ? [ring(h, z0), ring(h, z1 - b), ring(g, z1)] : [ring(g, z0), ring(h, (z0 + z1) / 2), ring(g, z1)], { around: true, ...on }); continue; }
      this.paint(shade).loft([ring(h, z0 + (opt.back === false ? 0 : b)), ring(h, z1 - b)], { around: true, ...on });
      if (b) { this.paint(edge).loft([ring(h, z1 - b), ring(g, z1)], { around: true, lift: opt.lift }); if (opt.back !== false) this.loft([ring(g, z0), ring(h, z0 + b)], { around: true, lift: opt.lift }); }
    }
    return this.paint(base);
  }
  /** A box with rounded upright corners and eased rims, standing on y. */
  block(w: number, h: number, d: number, x = 0, y = 0, z = 0, opt: { r?: number; b?: number; n?: number; edge?: Paint; top?: boolean; base?: boolean; tint?: Tint } = {}): this {
    const r = opt.r ?? Math.min(w, d) * 0.12, b = Math.min(opt.b ?? r * 0.6, h * 0.45), n = opt.n ?? 2, plan = oblong(w, d, r, n), lo = inset(plan, b), ring = (p: V2[], yy: number): V3[] => p.map(([u, v]) => [x + u, yy, z - v]), base = this.now, shade: Paint = { ...base, c: this.exact(base), vary: 0 };
    this.paint(shade).loft([ring(lo, y), ring(plan, y + b), ring(plan, y + h - b), ring(lo, y + h)], { tint: opt.tint, paint: q => q === 1 ? shade : opt.edge ?? shade });
    if (opt.top !== false) this.lid(lo, y + h, x, z, opt.tint); if (opt.base !== false) this.lid(lo, y, x, z, opt.tint, true);
    return this.paint(base);
  }
  private lid(p: V2[], y: number, x: number, z: number, tint?: Tint, under = false) { const { p: q, f } = facets(p); this.patch(q.map(([u, v]) => [x + u, y, z - v]), q, f, { tint, inside: under }); }
  private exact(p: Paint) { const k = 1 + (this.rand() - 0.5) * 2 * (p.vary ?? 0.06); return [16, 8, 0].reduce((o, s) => o | Math.round(clamp(((p.c >> s) & 255) * k, 0, 255)) << s, 0); }

  // ---- flat art, in local XY facing +Z. Draw it flat; bend it at the end.

  /** Everything flat gets cut along these lines before it is bent, so that print stays on the paper. */
  score(xs: number[], ys: number[]): this { for (const x of xs) this.lines[0].push(this.apply([x, 0, 0])[0] * 1000); for (const y of ys) this.lines[1].push(this.apply([0, y, 0])[1] * 1000); return this; }
  /** Paper with a front and a back, cut along these lines so that it can fold there. */
  paper(xs: number[], ys: number[], opt: { back?: Paint; z?: number; tint?: Tint } = {}): this {
    this.score(xs, ys); const z = opt.z ?? 0, w = xs.length, pts: V3[] = [], uv: V2[] = [], f: number[] = [], base = this.now; for (const y of ys) for (const x of xs) { pts.push([x, y, z]); uv.push([x, y]); }
    for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < w; i++) { const a = j * w + i; if ((i + j) % 2) f.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); else f.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    this.patch(pts, uv, f, { tint: opt.tint }); this.paint(opt.back ?? base).patch(pts, uv, f, { inside: true, tint: opt.back ? undefined : opt.tint }); return this.paint(base);
  }
  /** One stroke. The width breathes the way a pencil does. */
  ink(p: V2[], w: number, opt: { z?: number; step?: number; closed?: boolean; soft?: number; lift?: (p: V3) => V3 } = {}): this {
    const z = opt.z ?? 0.12, step = opt.step ?? (this.lines[0].length ? 24 : 9), q: V2[] = [], src = opt.closed ? [...p, p[0]] : p, soft = opt.soft ?? 0;
    for (let i = 0; i + 1 < src.length; i++) { const l = Math.hypot(src[i + 1][0] - src[i][0], src[i + 1][1] - src[i][1]), n = Math.max(1, Math.ceil(l / step)); for (let j = 0; j < n; j++) q.push([mix(src[i][0], src[i + 1][0], j / n), mix(src[i][1], src[i + 1][1], j / n)]); }
    q.push(src[src.length - 1]); const n = q.length; if (n < 2) return this;
    const pts: V3[] = [], uv: V2[] = [], f: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], u: V2 = [q[i][0] - a[0], q[i][1] - a[1]], v: V2 = [b[0] - q[i][0], b[1] - q[i][1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1;
      let dx = (i ? u[0] / lu : 0) + (i < n - 1 ? v[0] / lv : 0), dy = (i ? u[1] / lu : 0) + (i < n - 1 ? v[1] / lv : 0); const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const mitre = Math.min(1.5, 2 / Math.max(0.6, l)), k = (i && i < n - 1 ? mitre : 1) * w / 2 * (1 - soft * (0.35 + 0.65 * this.rand()) - (soft && (i === 0 || i === n - 1) ? soft * 0.6 : 0));
      pts.push([q[i][0] - dy * k, q[i][1] + dx * k, z], [q[i][0] + dy * k, q[i][1] - dx * k, z]); uv.push([i, 0], [i, 1]);
      if (i) { const o = i * 2; f.push(o - 2, o + 1, o, o - 2, o - 1, o + 1); }
    }
    return this.patch(pts, uv, f, { lift: opt.lift });
  }
  /** A flat filled shape laid on the paper. */
  fill(p: V2[], z = 0.1, holes: V2[][] = [], opt: Skin = {}): this { const { p: q, f } = facets(p, holes); return this.patch(q.map(([x, y]) => [x, y, z]), q, f, opt); }
  /** Lines of print too small to read: words as bars. */
  words(x: number, y: number, w: number, h: number, opt: { z?: number } = {}): this { let u = x; const z = opt.z ?? 0.12; while (u < x + w - h) { const l = Math.min(x + w - u, h * (1.4 + this.rand() * 4)); this.ink([[u, y], [u + l, y]], h, { z, step: 30 }); u += l + h * 0.9; } return this; }
  /** Somebody's joined-up writing, seen from too far off to read. */
  scrawl(x: number, y: number, w: number, h: number, weight = h * 0.14, opt: { z?: number; loose?: number } = {}): this {
    const wide = h * 0.36 * (opt.loose ?? 1); let u = x; while (u < x + w - h * 0.8) {
      const l = Math.min(x + w - u, h * (1.5 + this.rand() * 3.6)), p: V2[] = [[u, y + h * 0.22]]; let q = u;
      while (q < u + l - wide * 0.7) {
        const r = this.rand(), s = wide * (0.85 + this.rand() * 0.5);
        if (r < 0.2) p.push([q + s * 1.1, y + h * 1.05], [q + s * 0.7, y]); else if (r < 0.3) p.push([q + s * 0.8, y + h * 0.5], [q + s * 0.5, y - h * 0.5]); else if (r < 0.42) p.push([q + s * 0.3, y + h * 0.5], [q + s * 0.15, y + h * 0.08]); else p.push([q + s * 0.5, y + h * (0.46 + this.rand() * 0.12)], [q + s, y + h * 0.04]);
        q += s;
      }
      this.ink(p, weight, { z: opt.z, step: 60, soft: 0.25 }); u += l + h * 0.8;
    } return this;
  }
  /** Lettering that sits on the page. */
  text(t: string, h: number, x = 0, y = 0, opt: { weight?: number; align?: 'left' | 'middle' | 'right'; hand?: number; z?: number; track?: number } = {}): this { return this.letters(t, h, x, y, opt.z ?? 0.12, { weight: opt.weight ?? h * 0.13, align: opt.align, hand: opt.hand, track: opt.track }); }

  // ---- small hardware

  /** Head of a screw or rivet at the origin, facing +Z. */
  screw(r: number, kind: 'slot' | 'cross' | 'rivet' | 'hex' = 'slot', turn = 0.4, seg = 8): this {
    this.push().pitch(Math.PI / 2); const h = r * 0.55;
    if (kind === 'hex') this.spin([[r * 1.12, 0], [r * 1.12, h * 1.4], [1e-3, h * 1.6]], 6); else this.spin([[r, 0], [r * 0.74, h * 0.72], [1e-3, h]], seg);
    this.pop(); if (kind === 'slot' || kind === 'cross') { const was = this.now; this.paint({ c: 0x15130f, m: M.paint, vary: 0 }); for (const a of kind === 'slot' ? [turn] : [turn, turn + Math.PI / 2]) this.push().move(0, 0, h * 0.86).roll(a).ink([[-r * 0.72, 0], [r * 0.72, 0]], r * 0.24, { z: h * 0.16, step: 99 }).pop(); this.paint(was); }
    return this;
  }
  /** A sewn button, facing +Z. Four holes, crossed thread. */
  button(r: number, thread = 0xb9a582): this {
    this.push().pitch(Math.PI / 2).spin([[r * 0.86, 0], [r, 0.9], [r, 2], [r * 0.86, 2.7], [r * 0.7, 2], [1e-3, 2]], 13).pop(); const was = this.now;
    this.paint({ c: thread, m: M.cloth, vary: 0 }); for (const a of [0.7, 2.27]) this.push().move(0, 0, 2).roll(a).ink([[-r * 0.3, 0], [r * 0.3, 0]], r * 0.17, { z: a > 1 ? 0.5 : 0.25, step: 99 }).pop(); return this.paint(was);
  }
  /** Wire, cord or cable that hangs or coils. */
  wire(path: V3[], r: number, seg = 6): this { return this.pipe(path, () => r, seg, { caps: r > 1.45 }); }
  /** A strap, or a strip of tin, that follows a path flat side out. `side` is the way its width runs. A path that ends where it began is joined up. */
  ribbon(path: V3[], w: number | ((t: number) => number), t: number, opt: Skin & { side?: V3 | ((t: number, p: V3, d: V3) => V3); caps?: boolean } = {}): this {
    const n = path.length, way = opt.side ?? [0, 0, 1], loop = len(sub(path[0], path[n - 1])) < 1e-6;
    return this.loft(path.map((p, i) => {
      const a = i ? path[i - 1] : loop ? path[n - 2] : p, b = i < n - 1 ? path[i + 1] : loop ? path[1] : p, d = unit(sub(b, a)), side = typeof way === 'function' ? way(i / (n - 1), p, d) : way, s = unit(sub(side, scale(d, dot(side, d)))), m = cross(d, s), h = (typeof w === 'number' ? w : w(i / (n - 1))) / 2;
      return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]).map(([u, v]): V3 => add(p, add(scale(s, u * h), scale(m, v * t / 2))));
    }), { caps: !loop, ...opt });
  }
  /** A ring lying flat at height y: rope, a rim, a rubber seal. `t` squashes it. */
  hoop(R: number, r: number, y = 0, seg = 24, n = 6, opt: Skin & { t?: number; shape?: (r: number, y: number, a: number) => number } = {}): this { return this.spin(Array.from({ length: n + 1 }, (_, i): V2 => { const a = -Math.PI / 2 + i / n * TAU; return [R + r * Math.cos(a), y + r * Math.sin(a) * (opt.t ?? 1)]; }), seg, opt); }

  // ---- done

  finish(opt: Finish = {}): Mesh {
    let m = weld([this.build(), ...this.patches]); m.edge = m.more = undefined; const g = opt.grain ?? 1, [xs, ys] = this.lines.map(l => l.sort((a, b) => a - b).filter((v, i) => !i || v - l[i - 1] > 0.02));
    for (let i = 0; i < m.uv.length / 2; i++) { const s = 0.001 * (GRAIN[m.aux[i * 4] & 15] ?? 3) * g; m.uv[i * 2] *= s; m.uv[i * 2 + 1] *= s; }
    if (xs.length > 1 && ys.length > 1 && opt.bend) m = split(m, xs, ys, opt.bend);
    soften(m, opt.crease ?? 50);
    if (opt.bend) bend(m, opt.bend, xs, ys);
    if (opt.layers) layers(m, opt.layers);
    if (opt.wear) wear(m, opt.wear);
    if (opt.part) return knit(m);
    if (opt.shade !== 0) corners(m, opt.shade ?? 0.85, { cell: (opt.cell ?? 0) / 1000, stand: opt.stand });
    m.anchors.grip ??= [0, 0, 0];
    m.anchors.rest = opt.rest ? scale(opt.rest, 0.001) : m.anchors.rest ?? base(m);
    return knit(m);
  }
}
/** How much finer than a house each family of surface has to be. */
const GRAIN: Record<number, number> = { [M.paint]: 3, [M.wood]: 4.5, [M.metal]: 5, [M.cloth]: 4, [M.rope]: 7, [M.brass]: 3 };

const bounds = (m: Mesh) => { const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.position.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], m.position[i]); hi[a] = Math.max(hi[a], m.position[i]); } return { lo, hi }; };
const middle = (m: Mesh): V3 => { const { lo, hi } = bounds(m); return [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; };
const base = (m: Mesh): V3 => { const { lo, hi } = bounds(m); return [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; };
/** Points closer than a hair are the same point. */
const spot = (p: Float32Array, i: number) => Math.round(p[i * 3] * 4e4 + 0.17) + 131072 + (Math.round(p[i * 3 + 1] * 4e4 + 0.17) + 131072) * 262144 + (Math.round(p[i * 3 + 2] * 4e4 + 0.17) + 65536) * 68719476736;

/** Cut every triangle along the score lines. */
function split(m: Mesh, xs: number[], ys: number[], f: (p: V3) => V3): Mesh {
  type P = number[]; const out: P[] = [], idx: number[] = [], e = 1e-6;
  const cut = (poly: P[], a: number, lines: number[]): P[][] => {
    let lo = 1e9, hi = -1e9; for (const p of poly) { lo = Math.min(lo, p[a]); hi = Math.max(hi, p[a]); } const done: P[][] = []; let rest = poly;
    for (const l of lines) { const v = l / 1000; if (v <= lo + e) continue; if (v >= hi - e) break; const near: P[] = [], far: P[] = [];
      for (let i = 0; i < rest.length; i++) { const p = rest[i], q = rest[(i + 1) % rest.length], dp = p[a] - v, dq = q[a] - v; if (dp <= e) near.push(p); if (dp >= -e) far.push(p); if ((dp < -e && dq > e) || (dp > e && dq < -e)) { const t = dp / (dp - dq), x = p.map((n, j) => n + (q[j] - n) * t); near.push(x); far.push(x); } }
      if (near.length > 2) done.push(near); rest = far; }
    if (rest.length > 2) done.push(rest); return done;
  };
  // Where a cell has a twist in it, cut across the corner as well.
  const twist = new Map<number, boolean>(), slant = (poly: P[]): P[][] => {
    let cx = 0, cy = 0; for (const q of poly) { cx += q[0] / poly.length * 1000; cy += q[1] / poly.length * 1000; } let i = 0, j = 0; while (i < xs.length - 2 && cx > xs[i + 1]) i++; while (j < ys.length - 2 && cy > ys[j + 1]) j++;
    const id = i * 4096 + j; let t = twist.get(id); if (t === undefined) { const [a, b, c, d] = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([x, y]) => f([xs[x], ys[y], 0])); t = len(sub(add(a, d), add(b, c))) > 0.08; twist.set(id, t); } if (!t) return [poly];
    const side = (q: P) => { const u = (q[0] * 1000 - xs[i]) / (xs[i + 1] - xs[i]), v = (q[1] * 1000 - ys[j]) / (ys[j + 1] - ys[j]); return (i + j) % 2 ? u - v : u + v - 1; }, near: P[] = [], far: P[] = [], h = 1e-4;
    for (let n = 0; n < poly.length; n++) { const q = poly[n], r = poly[(n + 1) % poly.length], a = side(q), b = side(r); if (a <= h) near.push(q); if (a >= -h) far.push(q); if ((a < -h && b > h) || (a > h && b < -h)) { const w = a / (a - b), x = q.map((v, k) => v + (r[k] - v) * w); near.push(x); far.push(x); } }
    return [near, far].filter(q => q.length > 2 && q.some(v => Math.abs(side(v)) > h));
  };
  for (let t = 0; t < m.index.length; t += 3) {
    const tri = [0, 1, 2].map(j => { const i = m.index[t + j], q = i * 4; return [...m.position.subarray(i * 3, i * 3 + 3), ...m.normal.subarray(q, q + 4), ...m.color.subarray(q, q + 4), ...m.aux.subarray(q, q + 4), m.uv[i * 2], m.uv[i * 2 + 1]]; });
    for (const strip of cut(tri, 0, xs)) for (const cell of cut(strip, 1, ys)) for (const poly of slant(cell)) { const o = out.length; out.push(...poly); for (let i = 1; i + 1 < poly.length; i++) idx.push(o, o + i, o + i + 1); }
  }
  const n = out.length, r: Mesh = { ...m, position: new Float32Array(n * 3), normal: new Int8Array(n * 4), color: new Uint8Array(n * 4), aux: new Uint8Array(n * 4), uv: new Float32Array(n * 2), index: new Uint32Array(idx) };
  out.forEach((p, i) => { r.position.set(p.slice(0, 3), i * 3); r.normal.set(p.slice(3, 7), i * 4); r.color.set(p.slice(7, 11), i * 4); r.aux.set(p.slice(11, 15), i * 4); r.uv.set(p.slice(15, 17), i * 2); });
  return r;
}
/** Bend finished work. The function takes and gives millimetres. Given score lines, everything sits on the same flat facets as the paper does. */
export function bend(m: Mesh, f: (p: V3) => V3, xs: number[] = [], ys: number[] = []): Mesh {
  const P = m.position, N = m.normal, e = 0.05, X = xs.length - 1, Y = ys.length - 1, seek = (l: number[], v: number) => { let i = 0; while (i < l.length - 2 && v > l[i + 1]) i++; return i; };
  const place = (p: V3): V3 => {
    if (X < 1 || Y < 1 || p[0] < xs[0] - 0.01 || p[0] > xs[X] + 0.01 || p[1] < ys[0] - 0.01 || p[1] > ys[Y] + 0.01) return f(p);
    const i = seek(xs, p[0]), j = seek(ys, p[1]), u = clamp((p[0] - xs[i]) / (xs[i + 1] - xs[i])), v = clamp((p[1] - ys[j]) / (ys[j + 1] - ys[j])), at = (a: number, b: number) => f([xs[i + a], ys[j + b], p[2]]);
    const w: [number, V3][] = (i + j) % 2 ? (u >= v ? [[1 - u, at(0, 0)], [u - v, at(1, 0)], [v, at(1, 1)]] : [[1 - v, at(0, 0)], [u, at(1, 1)], [v - u, at(0, 1)]]) : (u + v <= 1 ? [[1 - u - v, at(0, 0)], [u, at(1, 0)], [v, at(0, 1)]] : [[1 - v, at(1, 0)], [u + v - 1, at(1, 1)], [1 - u, at(0, 1)]]);
    return w.reduce((s, [k, q]): V3 => [s[0] + k * q[0], s[1] + k * q[1], s[2] + k * q[2]], [0, 0, 0] as V3);
  };
  for (let i = 0; i < P.length / 3; i++) {
    const p: V3 = [P[i * 3] * 1000, P[i * 3 + 1] * 1000, P[i * 3 + 2] * 1000], n: V3 = [N[i * 4], N[i * 4 + 1], N[i * 4 + 2]], a = unit(cross(n, Math.abs(n[1]) > 90 ? [1, 0, 0] : [0, 1, 0])), b = unit(cross(n, a));
    const q = f(p), u = sub(f(add(p, scale(a, e))), q), v = sub(f(add(p, scale(b, e))), q), k = unit(cross(u, v)), g = place(p);
    P[i * 3] = g[0] / 1000; P[i * 3 + 1] = g[1] / 1000; P[i * 3 + 2] = g[2] / 1000; for (let c = 0; c < 3; c++) N[i * 4 + c] = Math.round(k[c] * 127);
  }
  for (const [n, a] of Object.entries(m.anchors)) m.anchors[n] = scale(f(scale(a, 1000)), 0.001);
  return m;
}
/** Round over every edge flatter than the crease. Big faces win, so a bevel reads as a radius. */
export function soften(m: Mesh, crease = 50): Mesh {
  const P = m.position, I = m.index, N = m.normal, n = P.length / 3, cos = Math.cos(crease * Math.PI / 180), faces = I.length / 3, fn = new Float32Array(faces * 3), at = new Map<number, number[]>(), id = new Float64Array(n);
  for (let i = 0; i < n; i++) id[i] = spot(P, i);
  for (let f = 0; f < faces; f++) {
    const a = I[f * 3] * 3, b = I[f * 3 + 1] * 3, c = I[f * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    fn[f * 3] = uy * vz - uz * vy; fn[f * 3 + 1] = uz * vx - ux * vz; fn[f * 3 + 2] = ux * vy - uy * vx;
    for (let j = 0; j < 3; j++) { const k = id[I[f * 3 + j]], l = at.get(k); if (l) { if (l[l.length - 1] !== f) l.push(f); } else at.set(k, [f]); }
  }
  for (let i = 0; i < n; i++) {
    const x = N[i * 4], y = N[i * 4 + 1], z = N[i * 4 + 2], l = Math.hypot(x, y, z) || 1; let a = 0, b = 0, c = 0;
    for (const f of at.get(id[i]) ?? []) { const u = fn[f * 3], v = fn[f * 3 + 1], w = fn[f * 3 + 2], q = Math.hypot(u, v, w); if (q > 0 && (u * x + v * y + w * z) / (q * l) >= cos) { a += u; b += v; c += w; } }
    const q = Math.hypot(a, b, c); if (q > 0) { N[i * 4] = Math.round(a / q * 127); N[i * 4 + 1] = Math.round(b / q * 127); N[i * 4 + 2] = Math.round(c / q * 127); }
  }
  return m;
}
/** What the nozzle left. Plastic borrows the twist of a rope, laid level and pulled very fine. */
function layers(m: Mesh, pitch: number) { for (let i = 0; i < m.position.length / 3; i++) if ((m.aux[i * 4] & 15) === M.paint) { m.aux[i * 4] = M.rope; m.uv[i * 2] = 0; m.uv[i * 2 + 1] = m.position[i * 3 + 1] * 1000 / pitch * Math.PI / 30; } }

const DIRS: V3[] = Array.from({ length: 18 }, (_, i) => { const y = Math.sqrt(1 - (i + 0.5) / 18), r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });
/** Work shade into the corners by walking a few short rays through a coarse model of the thing. */
export function corners(m: Mesh, depth = 0.85, opt: { cell?: number; stand?: boolean; reach?: number } = {}): Mesh {
  const P = m.position, I = m.index, A = m.aux, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), cell = Math.max(opt.cell ?? 0, span / 60, 0.0004), reach = opt.reach ?? 12, D = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / cell) + 3), grid = new Uint8Array(D[0] * D[1] * D[2]);
  const put = (x: number, y: number, z: number) => { grid[Math.floor((x - lo[0]) / cell + 1) + D[0] * (Math.floor((y - lo[1]) / cell + 1) + D[1] * Math.floor((z - lo[2]) / cell + 1))] = 1; };
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, fam = A[I[t] * 4]; if (fam === M.glass || fam === M.lamp) continue;
    const e = Math.max(Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]), Math.hypot(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]), Math.hypot(P[c] - P[b], P[c + 1] - P[b + 1], P[c + 2] - P[b + 2])), n = Math.max(1, Math.ceil(e / (cell * 0.8)));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, v = j / n, w = 1 - u - v; put(P[a] * w + P[b] * u + P[c] * v, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v); }
  }
  const memo = new Map<number, number>();
  for (let i = 0; i < P.length / 3; i++) {
    if (A[i * 4] === M.lamp || A[i * 4] === M.glass) continue;
    const n: V3 = [m.normal[i * 4] / 127, m.normal[i * 4 + 1] / 127, m.normal[i * 4 + 2] / 127], key = spot(P, i) * 7 + ((n[0] * 3 + 3.5) | 0) + ((n[1] * 3 + 3.5) | 0) * 0.13 + ((n[2] * 3 + 3.5) | 0) * 0.017; let shut = memo.get(key);
    if (shut === undefined) {
      const s = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), u = cross(s, n), ox = (P[i * 3] + n[0] * cell * 1.6 - lo[0]) / cell + 1, oy = (P[i * 3 + 1] + n[1] * cell * 1.6 - lo[1]) / cell + 1, oz = (P[i * 3 + 2] + n[2] * cell * 1.6 - lo[2]) / cell + 1; shut = 0;
      for (const [a, b, c] of DIRS) {
        const dx = s[0] * a + n[0] * b + u[0] * c, dy = s[1] * a + n[1] * b + u[1] * c, dz = s[2] * a + n[2] * b + u[2] * c;
        for (let q = 0; q < reach; q++) { const x = Math.floor(ox + dx * q), y = Math.floor(oy + dy * q), z = Math.floor(oz + dz * q); if (opt.stand && y < 1) { shut += (1 - q / reach) * 0.8; break; } if (x < 0 || y < 0 || z < 0 || x >= D[0] || y >= D[1] || z >= D[2]) { if (opt.stand && dy < 0) continue; break; } if (grid[x + D[0] * (y + D[1] * z)]) { shut += 1 - q / reach * 0.7; break; } }
      }
      shut /= DIRS.length; memo.set(key, shut);
    }
    const k = clamp(shut * 1.25) * depth, dirt = 1 - 0.42 * k; m.color[i * 4] *= dirt; m.color[i * 4 + 1] *= dirt * (1 - 0.03 * k); m.color[i * 4 + 2] *= dirt * (1 - 0.05 * k); m.color[i * 4 + 3] = Math.round(m.color[i * 4 + 3] * (1 - k));
  }
  return m;
}
/** Thumbs, sunlight, spilled tea. */
export function wear(m: Mesh, spots: Wear[]): Mesh {
  for (const s of spots) { const r = typeof s.r === 'number' ? [s.r, s.r, s.r] : s.r, k = s.k ?? 1; for (let i = 0; i < m.position.length / 3; i++) { if (s.only !== undefined && (m.aux[i * 4] & 15) !== s.only) continue; if (s.n && (m.normal[i * 4] * s.n[0] + m.normal[i * 4 + 1] * s.n[1] + m.normal[i * 4 + 2] * s.n[2]) / 127 < 0.2) continue; const d = Math.hypot(...[0, 1, 2].map(a => (m.position[i * 3 + a] * 1000 - s.at[a]) / r[a])); if (d >= 1) continue; const t = k * (1 - d * d) ** 1.5; for (let a = 0; a < 3; a++) m.color[i * 4 + a] = Math.round(mix(m.color[i * 4 + a], (s.c >> (16 - a * 8)) & 255, t)); } }
  return m;
}
/** Curl along X (or Y). `slope` is how far the sheet has turned towards you, in radians, at a distance along it. Zero stays put. */
export function curl(slope: (s: number) => number, from: number, to: number, axis: 0 | 1 = 0): (p: V3) => V3 {
  const n = Math.min(3000, Math.ceil((to - from) / 0.2)), h = (to - from) / n, A: number[] = [0], B: number[] = [0]; for (let i = 0; i < n; i++) { const t = slope(from + (i + 0.5) * h); A.push(A[i] + Math.cos(t) * h); B.push(B[i] + Math.sin(t) * h); }
  const at = (l: number[], s: number) => { const q = clamp((s - from) / h, 0, n), i = Math.min(n - 1, Math.floor(q)); return mix(l[i], l[i + 1], q - i); }, a0 = at(A, 0), b0 = at(B, 0);
  return p => { const s = p[axis], t = slope(clamp(s, from, to)), u = at(A, s) - a0 - Math.sin(t) * p[2], w = at(B, s) - b0 + Math.cos(t) * p[2]; return axis ? [p[0], u, w] : [u, p[1], w]; };
}
/** Finished pieces that live together: one pass of shade over all of them. */
export function gather(parts: Mesh[], opt: { shade?: number; stand?: boolean; rest?: V3; cell?: number; wear?: Wear[] } = {}): Mesh {
  const m = weld(parts); if (opt.shade !== 0) corners(m, opt.shade ?? 0.85, { cell: (opt.cell ?? 0) / 1000, stand: opt.stand }); if (opt.wear) wear(m, opt.wear);
  m.anchors.grip ??= [0, 0, 0]; m.anchors.rest = opt.rest ? scale(opt.rest, 0.001) : base(m); return m;
}
/** Put the origin where the hand goes. `mid` is the middle of the thing, for looking at it. */
export function held(m: Mesh, grip: V3 | undefined = m.anchors.grip): Mesh {
  const g = grip ?? [0, 0, 0]; for (let i = 0; i < m.position.length; i++) m.position[i] -= g[i % 3];
  for (const n of Object.keys(m.anchors)) m.anchors[n] = sub(m.anchors[n], g); for (const l of m.lights) l.at = sub(l.at, g);
  m.anchors.grip = [0, 0, 0]; m.anchors.mid = middle(m); return m;
}
/** On a table instead of in a hand: the origin is where it touches. A page goes on its back, with whoever's reading it at +Z. */
export function putDown(m: Mesh, page = false): Mesh {
  const lay = (p: V3): V3 => page ? [p[0], p[2], -p[1]] : p, out: Mesh = { ...m, position: m.position.slice(), normal: m.normal.slice() }; for (let i = 0; i < m.position.length / 3; i++) { out.position.set(lay([m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]]), i * 3); out.normal.set(lay([m.normal[i * 4], m.normal[i * 4 + 1], m.normal[i * 4 + 2]]), i * 4); }
  const at: V3 = page || !m.anchors.rest ? [...base(out)] : m.anchors.rest; if (page) at[1] -= 0.0008; const go = (p: V3): V3 => sub(lay(p), at); for (let i = 0; i < out.position.length; i++) out.position[i] -= at[i % 3];
  out.anchors = Object.fromEntries(Object.entries(m.anchors).map(([n, p]) => [n, go(p)])); out.anchors.rest = [0, 0, 0]; out.lights = m.lights.map(l => ({ ...l, at: go(l.at) })); return out;
}
/** Turned about where it is, by `a` radians, the same way round as `turn`, once it's been moved `ahead` metres the way it faces, and `up`. */
export function about(m: Mesh, a: number, ahead = 0, up = 0): Mesh {
  const c = Math.cos(a), s = Math.sin(a), way = (p: ArrayLike<number>, i = 0): V3 => [p[i] * c + p[i + 2] * s, p[i + 1], p[i + 2] * c - p[i] * s], go = (p: ArrayLike<number>, i = 0): V3 => way([p[i], p[i + 1] + up, p[i + 2] + ahead]), out: Mesh = { ...m, position: m.position.slice(), normal: m.normal.slice() };
  for (let i = 0; i < m.position.length / 3; i++) { out.position.set(go(m.position, i * 3), i * 3); out.normal.set(way(m.normal, i * 4), i * 4); }
  out.anchors = Object.fromEntries(Object.entries(m.anchors).map(([n, p]) => [n, go(p)])); out.lights = m.lights.map(l => ({ ...l, at: go(l.at) })); return out;
}
/** Let a sheet fall until it has finished falling, and keep how it landed: rows from the top down. Threads hold their length, slants give a little, and folds only get so sharp. `stop` moves a corner off whatever is in the way. */
export function fall(nu: number, nv: number, w: number, h: number, start: (u: number, v: number) => V3, pinned: (i: number, j: number) => boolean, opt: { stop?: (p: Float64Array, a: number) => void; turns?: number; g?: number } = {}): V3[][] {
  const N = nu + 1, n = N * (nv + 1), p = new Float64Array(n * 3), q = new Float64Array(n * 3), free = new Uint8Array(n), ties: number[] = [], du = w / nu, dv = h / nv, slant = Math.hypot(du, dv);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = j * N + i; start(i / nu, j / nv).forEach((x, c) => { p[a * 3 + c] = q[a * 3 + c] = x; }); free[a] = pinned(i, j) ? 0 : 1; const tie = (x: number, y: number, l: number, k: number, push = 0) => { if (x >= 0 && x <= nu && y <= nv) ties.push(a * 3, (y * N + x) * 3, l, k * 0.5, push); }; tie(i + 1, j, du, 1); tie(i, j + 1, dv, 1); tie(i + 1, j + 1, slant, 0.22); tie(i - 1, j + 1, slant, 0.22); tie(i + 2, j, du * 1.7, 0.4, 1); tie(i, j + 2, dv * 1.8, 0.5, 1); }
  for (let t = 0; t < (opt.turns ?? 260); t++) {
    for (let a = 0; a < n; a++) if (free[a]) for (let c = 0; c < 3; c++) { const i = a * 3 + c, v = (p[i] - q[i]) * 0.965; q[i] = p[i]; p[i] += v - (c === 1 ? opt.g ?? 0.4 : 0); }
    for (let r = 0; r < 9; r++) for (let e = 0; e < ties.length; e += 5) { const a = ties[e], b = ties[e + 1], x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (ties[e + 4] && d > ties[e + 2]) continue; const f = (d - ties[e + 2]) / d * ties[e + 3], A = free[a / 3], B = free[b / 3], ka = A ? (B ? f : 2 * f) : 0, kb = B ? (A ? f : 2 * f) : 0; p[a] += x * ka; p[a + 1] += y * ka; p[a + 2] += z * ka; p[b] -= x * kb; p[b + 1] -= y * kb; p[b + 2] -= z * kb; }
    if (opt.stop) for (let a = 0; a < n; a++) if (free[a]) opt.stop(p, a * 3);
  }
  return Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: N }, (_, i): V3 => { const a = (j * N + i) * 3; return [p[a], p[a + 1], p[a + 2]]; }));
}
/** A finished fall as a surface: anywhere on it, not only the corners. */
export const spread = (g: V3[][]) => (u: number, v: number): V3 => { const x = clamp(u) * (g[0].length - 1), y = clamp(v) * (g.length - 1), i = Math.min(g[0].length - 2, Math.floor(x)), j = Math.min(g.length - 2, Math.floor(y)), a = x - i, b = y - j; return [0, 1, 2].map(c => mix(mix(g[j][i][c], g[j][i + 1][c], a), mix(g[j + 1][i][c], g[j + 1][i + 1][c], a), b)) as V3; };
/** Share the corners that turned out alike. */
export function knit(m: Mesh): Mesh {
  const n = m.position.length / 3, find = new Map<string, number>(), to = new Uint32Array(n), keep: number[] = [];
  for (let i = 0; i < n; i++) { const a = i * 4, key = `${spot(m.position, i)},${m.normal[a]},${m.normal[a + 1]},${m.normal[a + 2]},${m.color[a]},${m.color[a + 1]},${m.color[a + 2]},${m.color[a + 3]},${m.aux[a]},${m.aux[a + 1]},${Math.round(m.uv[i * 2] * 4e3)},${Math.round(m.uv[i * 2 + 1] * 4e3)}`, hit = find.get(key); if (hit === undefined) { find.set(key, keep.length); to[i] = keep.length; keep.push(i); } else to[i] = hit; }
  const c = keep.length, out: Mesh = { ...m, position: new Float32Array(c * 3), normal: new Int8Array(c * 4), color: new Uint8Array(c * 4), aux: new Uint8Array(c * 4), uv: new Float32Array(c * 2), index: m.index.map(i => to[i]) };
  keep.forEach((s, d) => { out.position.set(m.position.subarray(s * 3, s * 3 + 3), d * 3); out.normal.set(m.normal.subarray(s * 4, s * 4 + 4), d * 4); out.color.set(m.color.subarray(s * 4, s * 4 + 4), d * 4); out.aux.set(m.aux.subarray(s * 4, s * 4 + 4), d * 4); out.uv.set(m.uv.subarray(s * 2, s * 2 + 2), d * 2); });
  return out;
}
export { M, type Mesh, type Paint, type V2, type V3 };
