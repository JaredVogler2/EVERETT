// Small things a yard is made of. Every one is built in its own frame: feet at
// y = 0, front toward +Z. Anything repeated takes a throw of the dice.
import { M, type Kit, type Paint, type V2, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';

const p = (c: number, m: Paint['m'], extra: Partial<Paint> = {}): Paint => ({ c, m, ...extra });
/** Colours the yard mixes for itself. */
export const Q = {
  slab: p(0x8a857b, M.ground, { vary: 0.07 }), slabPale: p(0x9c968a, M.ground, { vary: 0.05 }), tar: p(0x5a564f, M.ground, { vary: 0.06 }), oil: p(0x4a4640, M.ground, { vary: 0.05 }), ballast: p(0x6b645b, M.ground, { vary: 0.08 }),
  red: p(0x74524b, M.corrugated, { vary: 0.07 }), zinc: p(0x8a9592, M.corrugated, { vary: 0.08 }), zincOld: p(0x77756c, M.corrugated, { vary: 0.1 }), primer: p(0x7f8a6d, M.corrugated, { vary: 0.06 }), roof: p(0x7b807c, M.corrugated, { vary: 0.07 }), roofRust: p(0x80604a, M.corrugated, { vary: 0.1 }),
  /** The works' own red for small things. The town's oxblood turns the colour of the heron in a low sun, and the heron does not share. */
  wine: p(0x693d34, M.wood), wineIron: p(0x5f3a31, M.metal),
  beam: p(0x7a5a40, M.wood, { vary: 0.1 }), board: p(0xb5a382, M.wood, { vary: 0.07 }), boardDark: p(0x97866a, M.wood, { vary: 0.09 }), dado: p(0x4f7065, M.wood, { vary: 0.07 }), dadoOld: p(0x6d7a5e, M.wood, { vary: 0.08 }), lime: p(0xcdbf9f, M.corrugated, { vary: 0.05 }),
  block: p(0x7b6654, M.wood, { vary: 0.12 }), top: p(0xa5835a, M.wood, { vary: 0.09 }), topOld: p(0x7d6046, M.wood, { vary: 0.12 }), ply: p(0xc6a675, M.wood, { vary: 0.06 }), spruce: p(0xd4b684, M.wood, { vary: 0.06 }),
  steelRed: p(0x6e4236, M.metal, { vary: 0.05 }), enamel: p(0x2f4a44, M.metal, { vary: 0.04 }), enamelIn: p(0xe9dfc6, M.paint, { vary: 0.02 }), galv: p(0x99a3a2, M.metal, { vary: 0.08 }), bright: p(0xc8ccc8, M.metal, { vary: 0.04 }), copper: p(0x87654f, M.metal, { vary: 0.06 }), burnt: p(0x655d56, M.metal, { vary: 0.07 }), rust: p(0x64473a, M.metal, { vary: 0.09 }),
  linen: p(0xe0d5b8, M.cloth, { vary: 0.03 }), sheet: p(0xb9b2a0, M.cloth, { vary: 0.05 }), rag: p(0x8f6054, M.cloth, { vary: 0.12 }), blue: p(0x4c6a86, M.cloth, { vary: 0.08 }), denim: p(0x3f5267, M.cloth, { vary: 0.1 }), ochre: p(0xb98a3a, M.cloth, { vary: 0.08 }), brown: p(0x5d4636, M.cloth, { vary: 0.12 }), sageCloth: p(0x74816a, M.cloth, { vary: 0.08 }),
  chalk: p(0xd9d5c6, M.ground, { vary: 0.03 }), line: p(0xa38a52, M.ground, { vary: 0.09 }), ghost: p(0xa9a294, M.ground, { vary: 0.03 }), blackboard: p(0x2c3a35, M.stone, { vary: 0.03 }), mesh: p(0x5c615e, M.metal, { vary: 0.06 }), dust: p(0xffe0ac, M.leaf, { vary: 0.05, wind: 0.22 }),
  bark: p(0x5a4a3d, M.wood, { vary: 0.12 }), weed: p(0x6c7340, M.leaf, { wind: 0.55, vary: 0.2 }), weedDry: p(0x9a8850, M.leaf, { wind: 0.6, vary: 0.2 }), petal: p(0xd8a437, M.leaf, { wind: 0.5, vary: 0.08 }),
} satisfies Record<string, Paint>;

/** Repeatable noise that does not disturb the kit's own dice. */
export const hash = (a: number, b = 0, c = 0): number => { let h = Math.imul((Math.round(a * 97) ^ 0x9e3779b9) + Math.imul(Math.round(b * 89) + 71, 668265263) + Math.imul(Math.round(c * 83) + 13, 374761393) | 0, 1274126177); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export const mix = (a: number, b: number, t: number): number => { const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s; return f(16) | f(8) | f(0); };
export const tint = (q: Paint, c: number, t: number): Paint => ({ ...q, c: mix(q.c, c, t) });

// ---- sheets, bars and frames

/** A sheet whose ribs, courses or weave start at the left edge and run down from the top. Corners as seen from the front: bottom left, bottom right, top right, top left. */
export const panel = (k: Kit, a: V3, b: V3, c: V3, d: V3): Kit => k.skin([[d, a], [c, b]], { closed: false });
/** Round bar or wire. No end caps, because the ends are always inside something. */
export const rod = (k: Kit, a: V3, b: V3, r: number, seg = 4): Kit => k.tube([a, b], r, seg, false);
export const pipe = (k: Kit, path: V3[], r: number, seg = 6): Kit => k.tube(path, r, seg, false);
/** A flat strip lying in local XY, face toward +Z, t thick. */
export const strip = (k: Kit, a: V2, b: V2, w: number, t = 0.012, z = 0): Kit => { const dx = b[0] - a[0], dy = b[1] - a[1]; return k.push().move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z).roll(Math.atan2(dy, dx)).box(Math.hypot(dx, dy), w, t, 0, -w / 2, t / 2).pop(); };
/** The same strip as a coat of paint. */
export const mark2 = (k: Kit, a: V2, b: V2, w: number, z = 0): Kit => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l * w / 2, oy = dx / l * w / 2; return k.quad([a[0] - ox, a[1] - oy, z], [b[0] - ox, b[1] - oy, z], [b[0] + ox, b[1] + oy, z], [a[0] + ox, a[1] + oy, z]); };
/** Paint on a floor, from a to b in x and z. */
export const stripe = (k: Kit, a: V2, b: V2, w: number, y: number): Kit => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, ox = -dz / l * w / 2, oz = dx / l * w / 2; return k.quad([a[0] + ox, y, a[1] + oz], [b[0] + ox, y, b[1] + oz], [b[0] - ox, y, b[1] - oz], [a[0] - ox, y, a[1] - oz]); };
/** Load the brush. A fan paints with whatever shade was mixed last, so mix one first. */
export const dip = (k: Kit): Kit => k.letters('', 1);
/** A flat shape facing +Z, points counter-clockwise. */
export const plate = (k: Kit, pts: V2[], z = 0): Kit => dip(k).fan(pts.map(([x, y]): V3 => [x, y, z]));
/** A flat shape with a little thickness, front toward +Z. */
export const slab2 = (k: Kit, pts: V2[], z: number, t: number): Kit => { const f = pts.map(([x, y]): V3 => [x, y, z + t]), b = pts.map(([x, y]): V3 => [x, y, z]); dip(k).skin([b, f], { flat: true, keep: true }); return k.fan(f); };
/** A flat round face, looking up. */
export const disc = (k: Kit, r: number, x: number, y: number, z: number, seg = 10): Kit => dip(k).fan(Array.from({ length: seg }, (_, i): V3 => { const a = -i / seg * 6.2832; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }));
/** A skin whose colour runs from ring to ring without a seam. For stains, smudges and anything that fades. */
export function bleed(k: Kit, rings: V3[][], colors: number[], q: Paint, closed = true) {
  const from = k.vertices; k.paint({ ...q, vary: 0 }).skin(rings, { closed }); const per = (k.vertices - from) / rings.length, col = k['col'];
  for (let i = from; i < k.vertices; i++) { const c = colors[Math.floor((i - from) / per)]; col[i * 4] = (c >> 16) & 255; col[i * 4 + 1] = (c >> 8) & 255; col[i * 4 + 2] = c & 255; }
}
/** Darken what has been drawn since `from` toward a colour, most at the middle and not at all at the rim. Dirt that belongs to the wall has no outline. */
export function smear(k: Kit, from: number, at: V3, reach: V3, c: number, most: number) {
  const p = k['pos'], col = k['col']; for (let i = from; i < k.vertices; i++) { const t = Math.max(0, 1 - Math.hypot((p[i * 3] - at[0]) / reach[0], (p[i * 3 + 1] - at[1]) / reach[1], (p[i * 3 + 2] - at[2]) / reach[2])), s = most * t * (2 - t); for (let j = 0; j < 3; j++) col[i * 4 + j] += (((c >> (16 - j * 8)) & 255) - col[i * 4 + j]) * s; }
}
/** An uneven stain on the floor, soft at the edge, with a few drips that got away. */
export function blot(k: Kit, x: number, y: number, z: number, r: number, dark: Paint, under: Paint, long = 1, n = 14) {
  const p1 = k.rand() * 6.28, p2 = k.rand() * 6.28, turn = k.rand() * 6.28, ct = Math.cos(turn), st = Math.sin(turn);
  const ring = (q: number, wob: number): V3[] => Array.from({ length: n }, (_, i): V3 => { const a = -i / n * Math.PI * 2, w = 1 + wob * (0.16 * Math.sin(a * 2 + p1) + 0.1 * Math.sin(a * 5 + p2) - 0.14), u = Math.cos(a) * q * r * w * long, v = Math.sin(a) * q * r * w; return [x + u * ct - v * st, y + 0.002 * (1 - q), z + u * st + v * ct]; });
  bleed(k, [ring(1.04, 1), ring(0.64, 0.85), ring(0.0005, 0)], [under.c, mix(under.c, dark.c, 0.56), mix(under.c, dark.c, 0.78)], dark);
  for (let i = 0; i < 3; i++) { const a = k.rand() * 6.28, d = r * (1.05 + k.rand() * 0.5), s = 0.02 + k.rand() * 0.05; dip(k.paint({ ...dark, c: mix(under.c, dark.c, 0.4), vary: 0.02 })).fan(Array.from({ length: 6 }, (_, j): V3 => [x + Math.cos(a) * d + Math.cos(-j * 1.047) * s, y, z + Math.sin(a) * d + Math.sin(-j * 1.047) * s])); }
}

export interface Rect { a: number; b: number; y0: number; y1: number }
/**
 * A wall sheeted in pieces, with holes cut in it. Local x runs left to right as
 * you face it and y is height. Every sheet keeps its own colour across its cuts,
 * and each laps over the one below.
 */
export function sheeted(k: Kit, w: number, rows: number[], top: (s: number) => number, holes: Rect[], opt: { sheet: number; lap?: number; paint: (col: number, row: number) => Paint | null; split?: number[]; raw?: boolean }) {
  const joints: number[] = [0]; for (let s = opt.sheet; s < w - 0.05; s += opt.sheet) joints.push(s); joints.push(w);
  const keep = new Set<number>([0, w, ...(opt.split ?? [])]); for (const h of holes) { keep.add(h.a); keep.add(h.b); }
  const xs = [...keep].filter(s => s >= 0 && s <= w).sort((a, b) => a - b); for (const s of joints) if (!xs.some(e => Math.abs(e - s) < 0.09)) xs.push(s); xs.sort((a, b) => a - b);
  const lap = opt.lap ?? 0.014;
  for (let j = 0; j + 1 < rows.length; j++) {
    const y0 = rows[j], y1 = rows[j + 1];
    for (let i = 0; i + 1 < xs.length; i++) {
      const s0 = xs[i], s1 = xs[i + 1], mid = (s0 + s1) / 2, t0 = Math.min(y1, top(s0)), t1 = Math.min(y1, top(s1));
      if (Math.max(t0, t1) <= y0 + 0.02) continue;
      const q = opt.paint(Math.floor(mid / opt.sheet), j); if (!q) continue;
      const cuts = holes.filter(h => h.a <= mid && h.b >= mid && h.y1 > y0 && h.y0 < y1).sort((a, b) => a.y0 - b.y0);
      const piece = (lo: number, l0: number, l1: number) => {
        if (Math.max(l0, l1) <= lo + 0.01) return;
        const z = (y: number) => lap * (1 - Math.max(0, Math.min(1, (y - y0) / (y1 - y0))));
        k.paint({ ...q, vary: 0 }); if (opt.raw) k.quad([s0, lo, z(lo)], [s1, lo, z(lo)], [s1, Math.max(lo, l1), z(l1)], [s0, Math.max(lo, l0), z(l0)]); else panel(k, [s0, lo, z(lo)], [s1, lo, z(lo)], [s1, Math.max(lo, l1), z(l1)], [s0, Math.max(lo, l0), z(l0)]);
      };
      let from = y0; for (const c of cuts) { piece(from, Math.min(t0, c.y0), Math.min(t1, c.y0)); from = Math.max(from, c.y1); }
      piece(from, t0, t1);
    }
  }
}
/** Glazing bars for an opening, seen from both sides. Origin at the bottom left corner. */
export function bars(k: Kit, w: number, h: number, nx: number, ny: number, t = 0.035, deep = 0.05, frame = 0.07) {
  for (const x of [frame / 2, w - frame / 2]) k.box(frame, h, deep + 0.03, x, 0, 0, { top: true, bottom: true });
  for (const y of [0, h - frame]) k.box(w - frame * 2, frame, deep + 0.03, w / 2, y, 0);
  for (let i = 1; i < nx; i++) k.box(t, h - frame * 2, deep, w * i / nx, frame, 0, { top: true, bottom: true });
  for (let i = 1; i < ny; i++) k.box(w - frame * 2, t, deep * 0.8, w / 2, h * i / ny - t / 2, 0);
}

// ---- things that stand on floors

export function stool(k: Kit, h = 0.62, c: Paint = Q.topOld) {
  k.paint(c).cyl(0.17, 0.035, 0, h - 0.035, 0, 10); k.paint(P.iron);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; rod(k, [Math.cos(a) * 0.11, h - 0.03, Math.sin(a) * 0.11], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], 0.011); }
  k.push().move(0, h * 0.36, 0).pitch(Math.PI / 2).torus(0.158, 0.008, 0, 0, 0, 8, 3).pop();
}
/** A kitchen chair with an opinion about being level. */
export function chair(k: Kit, c: Paint = P.pale, seat = 0.45) {
  k.paint(c).box(0.41, 0.03, 0.4, 0, seat - 0.03, 0);
  for (const x of [-0.17, 0.17]) { k.box(0.036, seat - 0.03, 0.036, x, 0, 0.165, { top: true }); k.beam([x, 0, -0.19], [x, seat + 0.42, -0.23], 0.034, 0.036); }
  k.box(0.32, 0.09, 0.018, 0, seat + 0.3, -0.222).box(0.32, 0.05, 0.018, 0, seat + 0.14, -0.21).box(0.3, 0.025, 0.025, 0, 0.16, 0.165);
}
export function crate(k: Kit, w = 0.62, h = 0.4, d = 0.44, c: Paint = P.pale, inside: Paint | null = P.dark) {
  k.paint(c); const n = Math.max(2, Math.round(h / 0.13));
  for (let i = 0; i < n; i++) { const y = i * h / n + 0.008, t = h / n - 0.022; for (const s of [-1, 1]) { k.box(w, t, 0.016, 0, y, s * d / 2); k.box(0.016, t, d, s * w / 2, y, 0); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.04, h, 0.04, a * (w / 2 - 0.03), 0, b * (d / 2 - 0.03), { bottom: true });
  if (inside) { k.paint(inside).quad([-w / 2 + 0.02, h * 0.55, d / 2 - 0.02], [w / 2 - 0.02, h * 0.55, d / 2 - 0.02], [w / 2 - 0.02, h * 0.55, -d / 2 + 0.02], [-w / 2 + 0.02, h * 0.55, -d / 2 + 0.02]); }
}
/** Two hundred litres of something. */
export function drum(k: Kit, c: Paint, lid = true, seg = 12) {
  k.paint(c).lathe([[0.28, 0], [0.28, 0.275], [0.296, 0.29], [0.28, 0.305], [0.28, 0.575], [0.296, 0.59], [0.28, 0.605], [0.285, 0.885], [0.27, lid ? 0.865 : 0.4]], seg, 0, 0, 0, { caps: lid });
  if (lid) { k.paint(P.iron).cyl(0.035, 0.03, 0.16, 0.865, 0.05, 7); } else dip(k.paint(P.black)).fan(Array.from({ length: seg }, (_, i): V3 => [Math.cos(-i / seg * 6.2832) * 0.27, 0.42, Math.sin(-i / seg * 6.2832) * 0.27]));
}
export function tyre(k: Kit, R = 0.3, r = 0.1, seg = 13) { k.paint({ c: 0x4b4743, m: P.rubber.m, vary: 0.12 }).push().move(0, r, 0).pitch(Math.PI / 2).torus(R, r, 0, 0, 0, seg, 6).pop(); }
export function bucket(k: Kit, c: Paint = Q.galv, full: Paint | null = null) {
  k.paint(c).lathe([[0.1, 0], [0.145, 0.26], [0.15, 0.27], [0.138, 0.262], [0.1, 0.02]], 11, 0, 0, 0, { caps: false }); if (full) k.paint(full).cyl(0.128, 0.004, 0, 0.19, 0, 11);
  k.paint(P.iron); pipe(k, [[-0.145, 0.25, 0], [-0.1, 0.33, 0.06], [0, 0.36, 0.09], [0.1, 0.33, 0.06], [0.145, 0.25, 0]], 0.005, 3);
}
export function trestle(k: Kit, w = 1.1, h = 0.74, c: Paint = P.pale) {
  k.paint(c).box(w, 0.09, 0.09, 0, h - 0.09, 0);
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) { for (const s of [-1, 1]) k.beam([x, h - 0.06, s * 0.03], [x + Math.sign(x) * 0.05, 0, s * 0.24], 0.055, 0.045); k.box(0.03, 0.06, 0.3, x + Math.sign(x) * 0.03, h * 0.36, 0); }
}
export function stepladder(k: Kit, h = 1.9, c: Paint = P.pale) {
  const n = Math.round(h / 0.27); k.paint(c);
  for (const s of [-1, 1]) { k.beam([s * 0.24, 0, 0.42], [s * 0.17, h, 0.05], 0.03, 0.07); k.beam([s * 0.22, 0, -0.45], [s * 0.16, h - 0.06, -0.02], 0.028, 0.045); }
  for (let i = 1; i <= n; i++) { const t = i / (n + 0.6); k.box(0.46 - 0.12 * t, 0.024, 0.11, 0, h * t, 0.42 - 0.37 * t); }
  k.box(0.42, 0.03, 0.2, 0, h - 0.01, 0.03); k.paint(P.rope); for (const s of [-1, 1]) k.sag([s * 0.2, h * 0.42, 0.26], [s * 0.19, h * 0.42, -0.25], 0.03, 0.005, 3, 3);
}
/** How high the work stands are. One good step, so nobody has to go round to the front. */
export const STAND = 0.44;
/** Two broad treads for reaching an engine. The top one can be stood on. */
export function stage2(k: Kit, w = 1.1, d = 0.62, walk = true) {
  for (const [y, z, dd] of [[STAND / 2, d * 0.5 + 0.16, 0.34], [STAND, 0, d]] as const) { k.paint(Q.topOld).boards(w, dd, 0, y, z, { board: 0.16, thick: 0.035, along: 'x' }); k.paint(P.timber); for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) for (const s of [-1, 1]) k.box(0.06, y - 0.03, 0.06, x, 0, z + s * (dd / 2 - 0.05), { top: true, bottom: true }); if (walk) k.floor(w, dd, 0, y, z); }
}
export function broom(k: Kit, tilt = 0.12) { k.push().roll(tilt); k.paint(P.pale); rod(k, [0, 0.12, 0], [0, 1.45, 0], 0.013, 5); k.paint(P.timber).box(0.36, 0.05, 0.06, 0, 0.08, 0); k.paint({ ...P.rope, c: 0x8a6f45 }).box(0.35, 0.09, 0.07, 0, 0, 0, { top: true }); k.pop(); }
export function gasBottle(k: Kit, c: Paint, h = 1.35) { k.paint(c).lathe([[0.11, 0], [0.115, 0.02], [0.115, h - 0.2], [0.1, h - 0.1], [0.05, h - 0.03], [0.045, h]], 10); k.paint(P.brass).cyl(0.03, 0.09, 0, h, 0, 7); }

// ---- things that stand on benches

export function tin(k: Kit, r: number, h: number, c: Paint, open = false) { k.paint(c); if (open) { const n = r > 0.07 ? 10 : 8; k.lathe([[r, 0], [r, h], [r * 0.9, h - 0.001], [r * 0.9, h * 0.68]], n, 0, 0, 0, { caps: false }); disc(k.paint(P.dark), r * 0.9, 0, h * 0.7, 0, n); } else k.lathe([[r, 0], [r, h]], r > 0.07 ? 10 : 8); }
export function mug(k: Kit, c: Paint = P.cream) { k.paint(c).lathe([[0.036, 0], [0.041, 0.092], [0.034, 0.06]], 9, 0, 0, 0, { caps: false }); disc(k.paint({ c: 0x3a2417, m: M.paint }), 0.035, 0, 0.066, 0, 9); k.paint(c).tube([[0.037, 0.074, 0], [0.066, 0.066, 0], [0.066, 0.03, 0], [0.036, 0.02, 0]], 0.006, 3, false); }
export function jar(k: Kit, of: Paint, r = 0.04, h = 0.11) { k.paint({ ...of, vary: 0.1 }).lathe([[r * 0.96, 0], [r, h * 0.63]], 7); k.paint({ c: 0x9fb4ac, m: M.glass }).lathe([[r, h * 0.63], [r, h * 0.86], [r * 0.8, h]], 7, 0, 0, 0, { caps: false }); k.paint(P.brass).cyl(r * 0.85, 0.016, 0, h, 0, 7); }
export function rag(k: Kit, c: Paint = Q.rag, s = 0.16) { const h = () => 0.012 + k.rand() * 0.035; k.paint(c); const g = [0, 1, 2].map(i => [0, 1, 2].map((j): V3 => [(i - 1) * s * (0.42 + k.rand() * 0.2), i === 1 && j === 1 ? 0.05 : h(), (j - 1) * s * (0.42 + k.rand() * 0.2)])); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) k.quad(g[i][j + 1], g[i + 1][j + 1], g[i + 1][j], g[i][j]); }
export function papers(k: Kit, n = 3, w = 0.21, d = 0.297, y = 0) { for (let i = 0; i < n; i++) k.paint({ ...P.paper, vary: 0.06 }).push().move((k.rand() - 0.5) * 0.05, y + i * 0.002, (k.rand() - 0.5) * 0.05).turn((k.rand() - 0.5) * 0.5).quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]).pop(); }
/** Lines of writing no one is meant to read. Local XY, facing +Z. */
export function scrawl(k: Kit, w: number, lines: number, gap: number, c: Paint = { c: 0x57534b, m: M.paper }, z = 0.001) { k.paint(c); for (let i = 0; i < lines; i++) { const l = w * (0.45 + k.rand() * 0.55); mark2(k, [-w / 2, -i * gap], [-w / 2 + l, -i * gap + (k.rand() - 0.5) * gap * 0.2], gap * 0.22, z); } }
export function book(k: Kit, w: number, h: number, d: number, c: Paint) { k.paint(c).box(w, h, d); k.paint(P.paper).box(w * 0.97, h * 0.7, 0.004, w * 0.02, h * 0.15, d / 2); }
export function toolbox(k: Kit, c: Paint = P.teal, w = 0.46) { k.paint({ ...c, m: M.metal }).box(w, 0.18, 0.21).box(w * 0.99, 0.045, 0.2, 0, 0.185, 0); k.paint(P.iron); pipe(k, [[-0.1, 0.23, 0], [-0.09, 0.275, 0], [0.09, 0.275, 0], [0.1, 0.23, 0]], 0.009, 4); for (const s of [-1, 1]) k.box(0.03, 0.06, 0.012, s * w * 0.3, 0.14, 0.108); }
export function vice(k: Kit, c: Paint = Q.enamel) { k.paint(c).box(0.16, 0.05, 0.2).box(0.11, 0.12, 0.13, 0, 0.05, -0.02).box(0.17, 0.05, 0.05, 0, 0.16, -0.03).box(0.17, 0.05, 0.045, 0, 0.16, 0.055).box(0.09, 0.1, 0.06, 0, 0.06, 0.075); k.paint(Q.bright).box(0.165, 0.035, 0.008, 0, 0.17, 0.001).box(0.165, 0.035, 0.008, 0, 0.17, 0.026); rod(k, [0, 0.105, 0.08], [0, 0.105, 0.2], 0.014, 6); rod(k, [-0.09, 0.09, 0.19], [0.1, 0.12, 0.19], 0.007, 4); }
/** An angle lamp. Folded steel arms and a shade that has been bumped into. */
export function deskLamp(k: Kit, c: Paint = Q.enamel, lit = true, light?: { name?: string; p?: number; r?: number; c?: number }) {
  k.paint(c).lathe([[0.075, 0], [0.055, 0.025]], 10); k.paint(P.iron); rod(k, [0, 0.02, 0], [-0.09, 0.26, 0], 0.007, 4); rod(k, [-0.09, 0.26, 0], [0.1, 0.42, 0.05], 0.007, 4);
  k.push().move(0.13, 0.4, 0.06).roll(-0.45); k.paint(c).lathe([[0.085, -0.05], [0.05, 0.03], [0.022, 0.07]], 10, 0, 0, 0, { caps: false }); k.paint(Q.enamelIn).lathe([[0.03, 0.05], [0.081, -0.05]], 10, 0, 0, 0, { caps: false }); k.paint(lit ? P.lamp : P.cream).ball(0.028, 0.034, 0.028, 0, -0.012, 0, 6, 4); k.pop();
  if (lit) k.light(0.14, 0.36, 0.07, { r: 3.4, p: 0.75, ...light });
}
/** A shade on a cord. y is the lamp; the cord goes up to top. */
export function pendant(k: Kit, x: number, y: number, z: number, top: number, opt: { r?: number; lit?: boolean; light?: { c?: number; r?: number; p?: number; name?: string }; c?: Paint; glow?: number; drop?: number } = {}) {
  const R = opt.r ?? 0.3, lit = opt.lit !== false, s = R / 0.3;
  k.paint(P.iron); rod(k, [x, y + 0.2 * s, z], [x, top, z], 0.009, 3); k.lathe([[0.035 * s, 0], [0.03 * s, 0.09 * s]], 6, x, y + 0.15 * s, z, { caps: false });
  k.paint(opt.c ?? Q.enamel).lathe([[R, 0], [R * 0.58, 0.105 * s], [0.03 * s, 0.18 * s]], 12, x, y, z, { caps: false });
  k.paint(lit ? { ...Q.enamelIn, glow: opt.glow ?? 0.28 } : Q.enamelIn).lathe([[R * 0.3, 0.14 * s], [R * 0.99, 0.002]], 12, x, y, z, { caps: false });
  k.paint(lit ? P.lamp : { c: 0xb9b2a0, m: M.glass }).ball(0.055 * s, 0.065 * s, 0.055 * s, x, y + 0.045 * s, z, 7, 4);
  if (lit) k.light(x, y - (opt.drop ?? 0.02), z, { r: 9, p: 1.4, ...opt.light });
}
/** A round enamel clock face with its hands at a given minute. Facing +Z. */
export function clock(k: Kit, R: number, at: number | null = 372, c: Paint = P.brass) {
  k.push().pitch(Math.PI / 2); k.paint(c).lathe([[R, 0], [R * 1.05, 0.02], [R * 1.05, 0.05], [R * 0.95, 0.075]], 24, 0, 0, 0, { caps: false }); k.paint({ ...P.paper, vary: 0, m: M.paint, c: 0xe9e2cc }).lathe([[R * 0.96, 0.05], [0.001, 0.0505]], 24, 0, 0, 0, { caps: false }); k.pop();
  k.paint(P.black); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = R * 0.9; k.push().roll(-a); mark2(k, [0, r - R * (i % 3 ? 0.08 : 0.17)], [0, r], R * (i % 3 ? 0.025 : 0.055), 0.053).pop(); }
  const hand = (turn: number, l: number, w: number, z: number) => { k.push().roll(-turn * Math.PI * 2); mark2(k, [0, -l * 0.18], [0, l], w, z).pop(); };
  if (at !== null) { hand(at / 720, R * 0.52, R * 0.07, 0.056); hand(at / 60, R * 0.8, R * 0.045, 0.059); } k.paint(c).push().pitch(Math.PI / 2).cyl(R * 0.05, 0.012, 0, 0.055, 0, 8).pop();
}

// ---- hand tools, drawn once and hung many times. Local XY, hanging down from the origin.

export type Tool = 'spanner' | 'hammer' | 'mallet' | 'saw' | 'snips' | 'square' | 'driver' | 'file' | 'caliper' | 'brace' | 'clamp' | 'plane';
export const TOOLS: readonly Tool[] = ['spanner', 'hammer', 'mallet', 'saw', 'snips', 'square', 'driver', 'file', 'caliper', 'brace', 'clamp', 'plane'];
const SHAPES: Record<Tool, { h: number; w: number; parts: [V2, V2, number, 'steel' | 'wood' | 'grip'][] }> = {
  spanner: { h: 0.3, w: 0.09, parts: [[[0, -0.04], [0, -0.25], 0.024, 'steel'], [[-0.012, -0.012], [-0.024, -0.05], 0.022, 'steel'], [[0.012, -0.012], [0.024, -0.05], 0.022, 'steel'], [[-0.02, -0.262], [0.02, -0.262], 0.05, 'steel']] },
  hammer: { h: 0.33, w: 0.14, parts: [[[0, -0.03], [0, -0.33], 0.022, 'wood'], [[-0.06, -0.022], [0.055, -0.022], 0.036, 'steel']] },
  mallet: { h: 0.34, w: 0.16, parts: [[[0, -0.06], [0, -0.34], 0.026, 'wood'], [[-0.075, -0.045], [0.075, -0.045], 0.085, 'grip']] },
  saw: { h: 0.52, w: 0.17, parts: [[[0, -0.03], [0, -0.13], 0.1, 'wood'], [[0.005, -0.13], [0.03, -0.52], 0.075, 'steel']] },
  snips: { h: 0.3, w: 0.12, parts: [[[0.012, -0.13], [-0.012, -0.01], 0.026, 'steel'], [[-0.012, -0.13], [0.012, -0.01], 0.026, 'steel'], [[-0.012, -0.13], [-0.046, -0.29], 0.02, 'grip'], [[0.012, -0.13], [0.046, -0.29], 0.02, 'grip']] },
  square: { h: 0.32, w: 0.22, parts: [[[-0.08, 0], [-0.08, -0.3], 0.03, 'steel'], [[-0.08, -0.02], [0.11, -0.02], 0.034, 'wood']] },
  driver: { h: 0.28, w: 0.05, parts: [[[0, 0], [0, -0.1], 0.03, 'grip'], [[0, -0.1], [0, -0.27], 0.01, 'steel']] },
  file: { h: 0.33, w: 0.05, parts: [[[0, 0], [0, -0.1], 0.024, 'wood'], [[0, -0.1], [0, -0.33], 0.026, 'steel']] },
  caliper: { h: 0.26, w: 0.14, parts: [[[0, 0], [-0.05, -0.12], 0.014, 'steel'], [[-0.05, -0.12], [-0.012, -0.25], 0.012, 'steel'], [[0, 0], [0.05, -0.12], 0.014, 'steel'], [[0.05, -0.12], [0.012, -0.25], 0.012, 'steel']] },
  brace: { h: 0.4, w: 0.15, parts: [[[0, 0], [0, -0.08], 0.05, 'wood'], [[0, -0.08], [0.09, -0.13], 0.013, 'steel'], [[0.09, -0.13], [0.09, -0.24], 0.026, 'wood'], [[0.09, -0.24], [0, -0.28], 0.013, 'steel'], [[0, -0.28], [0, -0.4], 0.02, 'steel']] },
  clamp: { h: 0.27, w: 0.16, parts: [[[-0.06, 0], [-0.06, -0.24], 0.026, 'steel'], [[-0.06, -0.012], [0.06, -0.012], 0.024, 'steel'], [[-0.06, -0.232], [0.04, -0.232], 0.024, 'steel'], [[0.05, -0.03], [0.05, -0.17], 0.013, 'steel']] },
  plane: { h: 0.24, w: 0.1, parts: [[[0, 0], [0, -0.24], 0.062, 'wood'], [[0, -0.04], [0, -0.09], 0.034, 'grip']] },
};
export const toolHeight = (t: Tool) => SHAPES[t].h;
/** The tool itself, or only the painted shape it left on the board. */
export function tool(k: Kit, t: Tool, s = 1, outline?: Paint) {
  for (const [a, b, w, what] of SHAPES[t].parts) {
    const A: V2 = [a[0] * s, a[1] * s], B: V2 = [b[0] * s, b[1] * s];
    if (outline) { const d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, e = 0.011; mark2(k.paint(outline), [A[0] - (B[0] - A[0]) / d * e, A[1] - (B[1] - A[1]) / d * e], [B[0] + (B[0] - A[0]) / d * e, B[1] + (B[1] - A[1]) / d * e], w * s + e * 2, 0); }
    else strip(k.paint(what === 'steel' ? { ...P.steel, vary: 0.12 } : what === 'wood' ? { ...Q.ply, vary: 0.14 } : { ...Q.wine, vary: 0.2 }), A, B, w * s, 0.018, 0.004);
  }
}
/** A board where every tool has a painted shape to come home to. Origin bottom left, facing +Z. */
export function shadowBoard(k: Kit, w: number, h: number, opt: { board?: Paint; gone?: number; rows?: number; s?: number } = {}) {
  const c = opt.board ?? P.cream, s = opt.s ?? 1.05, shade: Paint = { c: mix(c.c, 0x2b2422, 0.62), m: M.wood, vary: 0.03 };
  k.paint(c).box(w, h, 0.02, w / 2, 0, 0); k.paint(P.timber).box(w + 0.05, 0.035, 0.035, w / 2, h - 0.01, 0.004);
  let y = h - 0.09;
  while (y > 0.28) {
    let x = 0.09, tall = 0;
    while (x < w - 0.08) {
      const t = k.pick(TOOLS), d = SHAPES[t], ww = d.w * s; if (d.h * s > y - 0.02) { x += 0.05; if (k.rand() < 0.3) break; continue; } if (x + ww > w - 0.03) break;
      k.push().move(x + ww / 2, y, 0.0115); tool(k, t, s, shade);
      if (k.rand() >= (opt.gone ?? 0.16)) { k.roll((k.rand() - 0.5) * 0.06); tool(k, t, s); }
      k.pop(); x += ww + 0.05 + k.rand() * 0.03; tall = Math.max(tall, d.h * s);
    }
    y -= Math.max(0.2, tall) + 0.07;
  }
}

/** A work bench. Front toward +Z, top at h. Marks of old work are laid on the top. */
export function bench(k: Kit, w: number, d = 0.78, opt: { h?: number; drawers?: boolean; shelf?: boolean; top?: Paint; legs?: Paint; solid?: boolean } = {}) {
  const h = opt.h ?? 0.92, top = opt.top ?? Q.top, n = 3;
  for (let i = 0; i < n; i++) k.paint(top).box(w - k.rand() * 0.03, 0.06, d / n - 0.006, (k.rand() - 0.5) * 0.02, h - 0.06, -d / 2 + d / n * (i + 0.5));
  k.paint(opt.legs ?? P.timber); const legs = Math.max(2, Math.round(w / 1.6) + 1);
  for (let i = 0; i < legs; i++) { const x = -w / 2 + 0.1 + (w - 0.2) * i / (legs - 1); for (const s of [-1, 1]) k.box(0.09, h - 0.06, 0.09, x, 0, s * (d / 2 - 0.08), { top: true, bottom: true }); k.box(0.05, 0.1, d - 0.2, x, h - 0.17, 0); }
  k.box(w - 0.14, 0.1, 0.035, 0, h - 0.17, d / 2 - 0.07, { top: true });
  if (opt.shelf !== false) k.paint(Q.boardDark).box(w - 0.16, 0.03, d - 0.18, 0, 0.2, 0, { bottom: true });
  if (opt.drawers) { const dw = Math.min(0.5, w * 0.3), x = w / 2 - dw / 2 - 0.16; k.paint(Q.dado).box(dw, 0.52, d - 0.16, x, h - 0.6, 0.01); for (let i = 0; i < 3; i++) { k.paint({ ...Q.dado, vary: 0.12 }).box(dw - 0.05, 0.15, 0.02, x, h - 0.58 + i * 0.17, d / 2 - 0.065 + (i === 1 ? 0.04 : 0)); k.paint(P.brass).box(0.09, 0.018, 0.02, x, h - 0.5 + i * 0.17, d / 2 - 0.045 + (i === 1 ? 0.04 : 0)); } }
  if (opt.solid !== false) k.solid(w, d, 0, 0, 0, h);
}
/** Saw nicks, a burnt ring, a spill, and one place that has been worked at for years. y is the bench top. */
export function scars(k: Kit, w: number, d: number, y: number, n = 6) {
  for (let i = 0; i < n; i++) {
    const x = (k.rand() - 0.5) * w * 0.86, z = (k.rand() - 0.35) * d * 0.7, r = k.rand();
    if (r < 0.45) { k.paint({ c: 0x4b382a, m: M.wood }); const l = 0.05 + k.rand() * 0.16, a = k.rand() * 0.5 - 0.25; stripe(k, [x, z], [x + Math.sin(a) * l, z + Math.cos(a) * l], 0.005, y + 0.0015); }
    else if (r < 0.7) { k.paint({ c: 0x55402e, m: M.wood }); const R = 0.035 + k.rand() * 0.012; for (let j = 0; j < 8; j++) { const a = j * 0.785, b = a + 0.62; stripe(k, [x + Math.cos(a) * R, z + Math.sin(a) * R], [x + Math.cos(b) * R, z + Math.sin(b) * R], 0.007, y + 0.0015); } }
    else { const c = k.pick([P.teal, P.cream, P.mustard, Q.wine, P.dark]); k.paint({ c: mix(c.c, 0x8a6b4a, 0.62), m: M.wood, vary: 0.08 }); const R = 0.03 + k.rand() * 0.045, m = 9; dip(k).fan(Array.from({ length: m }, (_, j): V3 => { const a = -j / m * 6.2832, q = R * (0.55 + hash(x, j, i) * 0.7); return [x + Math.cos(a) * q * 1.4, y + 0.0015, z + Math.sin(a) * q]; })); }
  }
}

// ---- things that grow in the gaps

export function weed(k: Kit, x: number, y: number, z: number, s = 0.3, n = 5, c: Paint = Q.weed) {
  k.paint(c); for (let i = 0; i < n; i++) { const a = k.rand() * 6.283, l = s * (0.6 + k.rand() * 0.7), o = l * (0.2 + k.rand() * 0.5), w = 0.012 + s * 0.03, ca = Math.cos(a), sa = Math.sin(a); const b: V3 = [x + ca * 0.03, y, z + sa * 0.03], t: V3 = [x + ca * o, y + l, z + sa * o]; k.tri([b[0] - sa * w, b[1], b[2] + ca * w], [b[0] + sa * w, b[1], b[2] - ca * w], t); k.tri([b[0] + sa * w, b[1], b[2] - ca * w], [b[0] - sa * w, b[1], b[2] + ca * w], t); }
}
/** A leafy lump: crossed cards rather than a ball, so its edge is ragged against the sky. */
export function leaves(k: Kit, x: number, y: number, z: number, r: number, n: number, c: Paint, flat = 0.6) {
  for (let i = 0; i < n; i++) { const a = k.rand() * 6.283, u = k.rand() * 2 - 1, q = Math.sqrt(1 - u * u), R = r * (0.55 + k.rand() * 0.45), px = x + Math.cos(a) * q * R, py = y + u * R * flat, pz = z + Math.sin(a) * q * R, s = r * (0.2 + k.rand() * 0.16), b = k.rand() * 6.283, t = (k.rand() - 0.5) * 1.6; const e: V3 = [Math.cos(b) * s, Math.sin(t) * s * 0.6, Math.sin(b) * s], f: V3 = [-Math.sin(b) * s * Math.sin(t), Math.cos(t) * s, Math.cos(b) * s * Math.sin(t)]; k.paint(c); k.sheet([px - e[0] - f[0], py - e[1] - f[1], pz - e[2] - f[2]], [px + e[0] - f[0], py + e[1] - f[1], pz + e[2] - f[2]], [px + e[0] + f[0], py + e[1] + f[1], pz + e[2] + f[2]], [px - e[0] + f[0], py - e[1] + f[1], pz - e[2] + f[2]]); }
}
/** Two wheels, one careful owner. Leaning a little to its left. Front toward +X. */
export function bicycle(k: Kit, c: Paint, basket = false) {
  k.push().roll(0).pitch(-0.16); const R = 0.33, a: V3 = [-0.5, R, 0], b: V3 = [0.54, R, 0], crank: V3 = [-0.06, 0.29, 0], seat: V3 = [-0.2, 0.78, 0], head: V3 = [0.36, 0.8, 0];
  for (const w of [a, b]) { k.paint(P.rubber).torus(R, 0.017, w[0], w[1], 0, 16, 4); k.paint(Q.galv); for (let i = 0; i < 4; i++) { const t = i * 0.785 + 0.3; rod(k, [w[0] + Math.cos(t) * R, w[1] + Math.sin(t) * R, 0], [w[0] - Math.cos(t) * R, w[1] - Math.sin(t) * R, 0], 0.003, 3); } }
  k.paint({ ...c, m: M.metal }); for (const [p, q] of [[a, crank], [a, seat], [crank, seat], [crank, head], [seat, head], [head, b]] as const) rod(k, p, q, 0.014, 5);
  k.paint(P.iron); rod(k, seat, [-0.23, 0.9, 0], 0.012); rod(k, head, [0.33, 0.98, 0], 0.012); pipe(k, [[0.24, 0.99, 0.27], [0.36, 1.0, 0.18], [0.35, 0.98, 0], [0.36, 1.0, -0.18], [0.24, 0.99, -0.27]], 0.011, 4); k.box(0.17, 0.02, 0.02, -0.06, 0.13, 0.08).box(0.17, 0.02, 0.02, -0.06, 0.43, -0.08).cyl(0.001, 0.001);
  k.paint(P.timber).box(0.25, 0.05, 0.14, -0.24, 0.9, 0); if (basket) k.paint({ ...P.rope, c: 0xb08d5a }).box(0.26, 0.2, 0.32, 0.55, 0.78, 0, { top: true }); k.pop();
}
/** A hurricane lamp. Handle at the top, flame in the middle. */
export function lantern(k: Kit, lit = true, light?: { r?: number; p?: number; name?: string; c?: number }) {
  k.paint(P.iron).lathe([[0.075, 0], [0.08, 0.04], [0.05, 0.06]], 9).lathe([[0.05, 0.2], [0.062, 0.215], [0.03, 0.26], [0.034, 0.285]], 9, 0, 0, 0, { caps: false }); for (const s of [-1, 1]) pipe(k, [[s * 0.07, 0.03, 0], [s * 0.088, 0.13, 0], [s * 0.055, 0.235, 0]], 0.006, 3); pipe(k, [[-0.05, 0.24, 0], [-0.045, 0.35, 0], [0, 0.39, 0], [0.045, 0.35, 0], [0.05, 0.24, 0]], 0.004, 3);
  k.paint(lit ? { ...P.lamp, glow: 0.85 } : P.glass).lathe([[0.042, 0.06], [0.056, 0.11], [0.05, 0.17], [0.038, 0.205]], 9, 0, 0, 0, { caps: false }); if (lit) k.light(0, 0.13, 0, { r: 6, p: 1, ...light });
}

/** Drawers on wheels, and somewhere to put your tea. */
export function rollcab(k: Kit, c: Paint = P.teal, h = 0.86) {
  k.paint({ ...c, m: M.metal }).box(0.68, h - 0.12, 0.44, 0, 0.12, 0); const n = 4; for (let i = 0; i < n; i++) { const y = 0.16 + i * (h - 0.2) / n, out = i === 2 ? 0.06 : 0; k.paint({ ...c, m: M.metal, vary: 0.1 }).box(0.63, (h - 0.24) / n - 0.02, 0.02, 0, y, 0.225 + out); k.paint(P.steel).box(0.22, 0.016, 0.02, 0, y + 0.08, 0.245 + out); if (out) k.paint(P.dark).box(0.6, 0.008, out, 0, y + 0.05, 0.22 + out / 2); }
  k.paint(P.rubber); for (const x of [-0.27, 0.27]) for (const z of [-0.16, 0.16]) k.push().move(x, 0.055, z).turn(0.4).pitch(Math.PI / 2).cyl(0.055, 0.03, 0, -0.015, 0, 8).pop(); k.paint({ ...c, m: M.metal }).box(0.7, 0.03, 0.46, 0, h, 0, { bottom: true });
}
/** Hose or cable, coiled by somebody who cares. Lies flat. */
export function coil(k: Kit, R: number, r: number, turns: number, c: Paint) { k.paint(c); const n = turns * 9; k.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = i / 9 * 6.2832, q = R * (0.86 + 0.14 * Math.sin(i * 0.9)); return [Math.cos(a) * q, r + i / n * r * 2.2 * Math.min(2, turns / 2), Math.sin(a) * q]; }), r, 3, false); }
/** A month on the wall. crossed is how many days have been struck out. */
export function calendar(k: Kit, crossed: number, c: Paint = P.teal) { k.paint(P.paper).box(0.3, 0.42, 0.006); k.paint(c).box(0.27, 0.15, 0.002, 0, 0.25, 0.006); const day: Paint = { c: 0x7b756a, m: M.paper, vary: 0 }; for (let i = 0; i < 31; i++) { const x = -0.12 + (i % 7) * 0.04, y = 0.215 - Math.floor(i / 7) * 0.042; k.paint(day); mark2(k, [x - 0.006, y], [x + 0.006, y], 0.012, 0.0075); if (i < crossed) { k.paint({ c: 0x7b2f28, m: M.paper, vary: 0 }); mark2(k, [x - 0.014, y - 0.014], [x + 0.014, y + 0.014], 0.004, 0.0085); } } }
/** Four in line, for boats that have somewhere to be before the tide. Shaft toward +X. */
export function boatEngine(k: Kit, c: Paint, open = true) {
  k.paint({ ...c, m: M.metal }).box(0.92, 0.3, 0.3, 0, 0.12, 0).box(0.84, 0.18, 0.24, 0, 0.42, 0); k.paint(P.iron).box(0.86, 0.12, 0.2, 0, 0, 0); if (open) { k.paint(Q.bright); for (let i = 0; i < 4; i++) disc(k, 0.07, -0.31 + i * 0.205, 0.602, 0); k.paint(P.black); for (let i = 0; i < 4; i++) disc(k, 0.055, -0.31 + i * 0.205, 0.604, 0); k.paint(P.steel); for (let i = 0; i < 5; i++) for (const z of [-0.09, 0.09]) k.box(0.018, 0.07, 0.018, -0.4 + i * 0.2, 0.6, z, { bottom: true }); } else { k.paint({ ...c, m: M.metal, vary: 0.1 }).soft(0.8, 0.12, 0.2, 0, 0.6, 0, 0.03); k.paint(P.brass).cyl(0.035, 0.05, 0.2, 0.72, 0, 8); }
  k.paint(P.iron).push().move(-0.46, 0.27, 0).roll(Math.PI / 2).cyl(0.2, 0.07, 0, 0, 0, 14).pop(); k.push().move(0.46, 0.2, 0).roll(-Math.PI / 2).cyl(0.07, 0.16, 0, 0, 0, 9).cyl(0.03, 0.3, 0, 0, 0, 7).pop();
  k.paint(Q.burnt); for (let i = 0; i < 4; i++) pipe(k, [[-0.31 + i * 0.205, 0.5, 0.12], [-0.31 + i * 0.205, 0.5, 0.2], [-0.28 + i * 0.205, 0.44, 0.23]], 0.022, 5); k.paint({ c: 0x544b45, m: M.metal }); rod(k, [-0.4, 0.43, 0.23], [0.42, 0.43, 0.23], 0.035, 6); k.paint(P.black).cyl(0.05, 0.13, 0.12, 0.3, -0.2, 8); for (let i = 0; i < 4; i++) pipe(k, [[0.12, 0.43, -0.2], [0.0 - i * 0.06, 0.62, -0.17], [-0.31 + i * 0.205, 0.66, -0.06]], 0.006, 3);
}
/** A luggage label on a string, turned to a different angle every time. Hangs from its own origin. */
export function tag(k: Kit, c: Paint = { c: 0xd8b56a, m: M.paper }, s = 1) { const t = (k.rand() - 0.5) * 0.9; k.paint(P.rope); rod(k, [0, 0, 0], [0.01, -0.07 * s, 0.01], 0.0025, 3); k.push().move(0.01, -0.07 * s, 0.01).turn(t).roll((k.rand() - 0.5) * 0.3); k.paint({ ...c, vary: 0.08 }).box(0.055 * s, 0.1 * s, 0.002, 0, -0.1 * s, 0); k.push().move(0, -0.045 * s, 0.0015); scrawl(k, 0.04 * s, 2, 0.018 * s, { c: 0x4a3a2a, m: M.paper, vary: 0 }); k.pop().pop(); }
/** Shelves of whatever. fill draws one thing at a time, given its number. */
export function shelves(k: Kit, w: number, h: number, d: number, rows: number, c: Paint, fill?: (i: number, row: number) => void, per = 5) {
  k.paint(c); for (const s of [-1, 1]) k.box(0.035, h, d, s * (w / 2 - 0.018), 0, 0); k.box(w, h, 0.012, 0, 0, -d / 2 + 0.006); for (let r = 0; r <= rows; r++) k.box(w - 0.06, 0.028, d - 0.01, 0, r * (h - 0.03) / rows, 0.004);
  if (fill) for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) { k.push().move(-w / 2 + (w - 0.08) * (i + 0.5) / per + 0.04, r * (h - 0.03) / rows + 0.028, 0.01); fill(i + r * per, r); k.pop(); }
}
/** Something hung up by its collar at the end of a shift. Top at y 0, back against z 0. */
export function coat(k: Kit, c: Paint, l = 1.0, wide = 0.23) {
  const q = (y: number, w: number, d: number, sway = 0): V3[] => [[-w + sway, y, 0.01], [-w * 0.8 + sway, y, d * 0.8], [-w * 0.2 + sway, y, d * 0.62], [w * 0.15 + sway, y, d], [w * 0.75 + sway, y, d * 0.7], [w + sway, y, 0.01]]; const s = (k.rand() - 0.5) * 0.04; k.paint(c);
  k.skin([q(-l, wide * (0.95 + k.rand() * 0.2), 0.13, s), q(-l * 0.55, wide * 0.86, 0.14, s * 0.5), q(-0.2, wide * 0.84, 0.115), q(-0.07, wide * 0.5, 0.09), q(0, wide * 0.16, 0.05)], { closed: false }); for (const e of [-1, 1]) { const o = 0.9 + k.rand() * 0.14; k.tube([[e * wide * 0.52, -0.075, 0.07], [e * wide * 0.94, -0.3, 0.105], [e * wide * (o - 0.06), -0.7, 0.13]], t => 0.052 - t * 0.014, 5, false); }
}
/** A flat cap or a soft hat, on its hook. */
export function hat(k: Kit, c: Paint, brim = false) { k.push().pitch(1.25); k.paint(c).lathe([[0.1, 0], [0.105, 0.04], [0.085, 0.1], [0.02, 0.115]], 9); if (brim) k.lathe([[0.1, 0.012], [0.17, 0.0], [0.1, 0.004]], 11, 0, 0, 0, { caps: false }); else k.box(0.14, 0.012, 0.07, 0, 0, 0.12); k.pop(); }
/** A spool of wire, lying on its side along X. */
export function spool(k: Kit, c: Paint, r = 0.05, w = 0.08) { k.push().roll(-Math.PI / 2); k.paint(P.pale).cyl(r, 0.006, 0, 0, 0, 9).cyl(r, 0.006, 0, w - 0.006, 0, 9); k.paint(c).cyl(r * 0.82, w - 0.012, 0, 0.006, 0, 9); k.pop(); }
/** Asleep since about ten. */
export function cat(k: Kit, c: Paint = { c: 0x4a4038, m: M.cloth, vary: 0.02 }) {
  // Loafed, front feet folded under, one ear on the door.
  const ring = ([x, w, h, lift]: readonly [number, number, number, number]): V3[] => [[0.72, 0], [1, 0.3], [0.94, 0.66], [0.55, 0.94], [0, 1], [-0.55, 0.94], [-0.94, 0.66], [-1, 0.3], [-0.72, 0]].map(([z, y]): V3 => [x, lift + y * h, -z * w]);
  dip(k.paint(c)); k.skin(([[-0.197, 0.009, 0.018, 0.034], [-0.188, 0.05, 0.075, 0.008], [-0.16, 0.088, 0.13, 0], [-0.08, 0.108, 0.158, 0], [0.02, 0.1, 0.15, 0], [0.09, 0.082, 0.15, 0], [0.138, 0.054, 0.13, 0.006], [0.158, 0.034, 0.1, 0.01], [0.166, 0.006, 0.03, 0.03]] as const).map(ring), { caps: true });
  k.push().move(0.135, 0.168, 0.006).turn(0.32).ball(0.052, 0.046, 0.052, 0, 0, 0, 9, 6).ball(0.022, 0.017, 0.024, 0.043, -0.014, 0, 6, 4); for (const s of [-1, 1]) { const a: V3 = [0.014, 0.03, s * 0.044], b: V3 = [0.018, 0.041, s * 0.014], d: V3 = [-0.016, 0.038, s * 0.03], t: V3 = [0.0, 0.084, s * 0.038]; if (s > 0) k.tri(a, b, t).tri(b, d, t).tri(d, a, t); else k.tri(b, a, t).tri(d, b, t).tri(a, d, t); }
  k.paint({ c: 0xb7a86a, m: M.paint, vary: 0 }); for (const s of [-1, 1]) k.quad([0.0492, 0.008, s * 0.018 + 0.006], [0.0492, 0.008, s * 0.018 - 0.006], [0.0475, 0.0135, s * 0.018 - 0.006], [0.0475, 0.0135, s * 0.018 + 0.006]); k.pop();
  k.paint(c).tube([[-0.17, 0.03, 0.03], [-0.15, 0.022, 0.1], [-0.05, 0.02, 0.125], [0.05, 0.018, 0.118], [0.115, 0.016, 0.09]], t => 0.019 - t * 0.007, 5);
}
