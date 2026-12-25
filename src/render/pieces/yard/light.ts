// How daylight and lamplight settle in a big shed. The town's shader takes one
// number per vertex for open sky and one for glow. Here both are worked out
// from the actual windows and lamps, so a corner is dark because it is a corner.
import type { Light, Mesh, V3 } from '../../kit.ts';
import { thrift, type Eyes } from './thrift.ts';
import { DOOR, HOLES, H, MONITOR, OFFICE, ROOFLIGHTS, UP, Y, slopeAt, type Hole } from './plan.ts';

/** A bright opening: centre, direction it shines, area. */
interface Pane { x: number; y: number; z: number; nx: number; ny: number; nz: number; a: number }

const cut = (h: Hole, wall: 'west' | 'north' | 'south' | 'east', n: number): Pane[] => Array.from({ length: n }, (_, i) => {
  const s = h.a + (h.b - h.a) * (i + 0.5) / n, y = (h.y0 + h.y1) / 2, a = (h.b - h.a) * (h.y1 - h.y0) / n;
  return wall === 'west' ? { x: H.x0, y, z: s, nx: 1, ny: 0, nz: 0, a } : wall === 'east' ? { x: H.x1, y, z: s, nx: -1, ny: 0, nz: 0, a } : wall === 'north' ? { x: s, y, z: H.z0, nx: 0, ny: 0, nz: 1, a } : { x: s, y, z: H.z1, nx: 0, ny: 0, nz: -1, a };
});
export const PANES: Pane[] = [
  ...HOLES.west.flatMap(h => cut(h, 'west', 1)), ...HOLES.north.flatMap(h => cut(h, 'north', 1)), ...HOLES.south.flatMap(h => cut(h, 'south', 1)), ...HOLES.east.flatMap(h => cut(h, 'east', h.kind === 'door' ? 4 : 1)),
  ...[MONITOR.z0, MONITOR.z1].flatMap(z => Array.from({ length: 5 }, (_, i): Pane => ({ x: H.x0 + 4 + i * 8, y: 12.38, z, nx: 0, ny: -0.35, nz: z < -13 ? 0.94 : -0.94, a: 5.6 }))),
  ...ROOFLIGHTS.map((r): Pane => ({ x: (r.x0 + r.x1) / 2, y: slopeAt((r.z0 + r.z1) / 2), z: (r.z0 + r.z1) / 2, nx: 0, ny: -1, nz: 0, a: (r.x1 - r.x0) * (r.z1 - r.z0) })),
];

/** Where anybody looking at the inside of the hangar must be, or be looking in through. Nobody gets above the catwalk's handrail.
 * A little wider than the walls, because the backs of posts still keep the sun out. */
export const HALL_EYES: Eyes = { x0: H.x0 - 1, x1: H.x1 + 1, y0: Y + 0.02, y1: 7.75, z0: H.z0 - 1, z1: H.z1 + 1 };
/** The same for furniture. It cannot hold the sun off a wall it is standing against, so its back may go. */
export const NEAR_EYES: Eyes = { ...HALL_EYES, x0: H.x0 + 0.45, z0: H.z0 + 0.45, z1: H.z1 - 0.45, pad: 1.65 };
export interface Fill { at: V3; p: number; r: number }
export const fillOf = (l: Light, k = 1): Fill => ({ at: l.at, p: l.p * k, r: l.r * 1.5 });

/**
 * Set how much sky and how much bounced lamplight each vertex sees. Whatever
 * k.openSky said is kept as a multiplier for the backs and undersides of things.
 */
export function settle(whole: Mesh, opt: { eyes?: Eyes; floor?: number; panes?: readonly Pane[]; fills?: readonly Fill[]; gain?: number; base?: number; dim?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number; glow?: number } = {}): Mesh {
  const m = thrift(whole, { eyes: opt.eyes, floor: opt.floor, inside: true }), panes = opt.panes ?? PANES, fills = opt.fills ?? [], gain = opt.gain ?? 3.4, base = opt.base ?? 0.055, n = m.position.length / 3, P = m.position, N = m.normal, A = m.aux;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i * 4] / 127, ny = N[i * 4 + 1] / 127, nz = N[i * 4 + 2] / 127;
    let e = 0;
    for (const w of panes) {
      const dx = w.x - x, dy = w.y - y, dz = w.z - z, d2 = dx * dx + dy * dy + dz * dz + 0.05, d = Math.sqrt(d2), from = -(dx * w.nx + dy * w.ny + dz * w.nz) / d; if (from <= 0) continue;
      const to = (dx * nx + dy * ny + dz * nz) / d; e += w.a * from * Math.max(0, to * 0.82 + 0.18) / (Math.PI * d2 + w.a);
    }
    const dim = opt.dim ? opt.dim(x, y, z, nx, ny, nz) : 1;
    A[i * 4 + 3] = Math.round(A[i * 4 + 3] * Math.min(1, base + (1 - Math.exp(-e * gain)) * dim)); if (opt.dim === hallShade) pour(m, i, x, y, z, ny);
    if (fills.length) {
      let g = 0;
      for (const f of fills) { const dx = f.at[0] - x, dy = f.at[1] - y, dz = f.at[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > f.r * f.r) continue; const d = Math.sqrt(d2) + 1e-4, q = 1 - d / f.r; g += f.p * q * q / (1 + d2 * 0.05) * Math.max(0, (dx * nx + dy * ny + dz * nz) / d * 0.62 + 0.38); }
      A[i * 4 + 1] = Math.max(A[i * 4 + 1], Math.min(120, Math.round(g * (opt.glow ?? 1) * 0.17 * 255 * (0.35 + 0.65 * m.color[i * 4 + 3] / 255))));
    }
  }
  return m;
}
/** Where the day comes down: over the lofting table, under each of the skylights and in at the big doors. No lamp counts for anything at three in the afternoon, so this is worked into the daylight and the paint. */
const POOLS: readonly { x: number; y: number; z: number; r: number; h: number; lift: number; warm: number }[] = [
  { x: -293.3, y: Y + 0.9, z: 1.9, r: 5.2, h: 2.6, lift: 0.95, warm: 0.62 }, { x: H.x1 - 1.5, y: Y + 0.4, z: (DOOR.z0 + DOOR.z1) / 2, r: 11, h: 4.5, lift: 0.85, warm: 0.42 },
  ...ROOFLIGHTS.flatMap(r => { const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; return [{ x, y: Y + 1.2, z, r: 5, h: 3.2, lift: 0.85, warm: 0.46 }, { x, y: slopeAt(z) - 0.3, z, r: 4.4, h: 2.4, lift: 0.95, warm: 0.6 }]; }),
];
function pour(m: Mesh, i: number, x: number, y: number, z: number, ny: number): void {
  let q = 0, w = 0; for (const p of POOLS) { const a = (x - p.x) / p.r, b = (y - p.y) / p.h, c = (z - p.z) / p.r, d = a * a + b * b + c * c; if (d >= 1) continue; const f = (1 - d) * (1 - d) * (y > 7 ? 0.8 : 0.45 + 0.55 * Math.max(0, ny)); q = Math.max(q, f * p.lift); w = Math.max(w, f * p.warm); }
  const C = m.color, A = m.aux, s = A[i * 4 + 3] * 0.86; A[i * 4 + 3] = Math.round(s + (255 - s) * q); if (q <= 0) return;
  const low = y < Y + 0.05, r = C[i * 4] * (1 + w * (low ? 0.5 : 1.1)), g = C[i * 4 + 1] * (1 + w * (low ? 0.2 : 0.74)), b = C[i * 4 + 2] * (1 + w * (low ? -0.5 : 0.1)), // the floor turns warm rather than pale: it has every lamp in the roof to answer to later on
     over = Math.max(1, r / 252, g / 252, b / 252); C[i * 4] = Math.round(r / over); C[i * 4 + 1] = Math.round(g / over); C[i * 4 + 2] = Math.round(b / over);
}
/** Shade under the office floor, the catwalk and the bench tops along the edge of the hall. */
export function hallShade(x: number, y: number, z: number, _nx = 0, ny = 0): number {
  let s = 1;
  if (x < OFFICE.x1 && z > OFFICE.z0) s *= y < UP - 0.35 ? 0.3 : 0.62;
  if (x > -309.95 && x < -308.05 && y < UP && ny >= -0.2) s *= 0.78;
  return s;
}
export const nearDoor = (x: number, z: number): number => { const dx = H.x1 - x, dz = Math.max(0, DOOR.z0 - z, z - DOOR.z1); return 1 / (1 + (dx * dx + dz * dz * 2) * 0.004); };
export const inHall = (x: number, y: number, z: number): boolean => x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1 && y >= Y - 0.1 && y < slopeAt(z) + 1.6;
