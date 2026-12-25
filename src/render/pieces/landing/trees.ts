// One good live oak, two palms that have been leaning on the same wind for
// forty years, and the small green things that turn up without being asked.
import type { Kit, V3 } from '../../kit.ts';
import { M } from '../../kit.ts';
import { P } from '../palette.ts';
import { blade, foliage, hangMoss, TAU, tint } from './bits.ts';

const BARK = { ...P.timber, c: 0x59564f, vary: 0.08 }, FERN = tint(P.leaf, 0x5f7040, { wind: 0.1 });

/** Low, wide and older than the pier. Limbs come down to where a child can reach them. */
export function oak(k: Kit, x: number, y: number, z: number, clear: (p: V3) => boolean = () => true, far = false) {
  // Its own dice, so the tree across the river is the same tree.
  let seed = 1187; const roll = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  k.push().move(x, y, z);
  // Trunk, flared into roots that have lifted the paving.
  k.ground(0, 0.9, 0.6).paint(BARK);
  const ring = (h: number, r: number, ox: number, oz: number, flute: number): V3[] => Array.from({ length: 11 }, (_, i) => { const a = -i / 11 * TAU, q = r * (1 + flute * Math.cos(a * 4 + 0.6) + flute * 0.5 * Math.cos(a * 7)); return [ox + q * Math.cos(a), h, oz + q * Math.sin(a)]; });
  if (far) k.tube([[0, -0.05, 0], [0.02, 0.7, 0.02], [0.12, 2.5, -0.05]], t => 0.85 - 0.42 * Math.min(1, t * 2), 6, false); else k.skin([ring(-0.05, 1.02, 0, 0, 0.17), ring(0.22, 0.78, 0, 0, 0.12), ring(0.7, 0.6, 0.02, 0.02, 0.07), ring(1.45, 0.56, 0.06, 0, 0.05), ring(2.05, 0.66, 0.1, -0.04, 0.07), ring(2.5, 0.42, 0.12, -0.05, 0.05)], { caps: true });
  if (!far) for (const [a, l] of [[0.4, 1.9], [1.7, 1.5], [2.9, 2.1], [4.2, 1.6], [5.3, 1.8]] as const) k.tube([0, 0.35, 0.7, 1].map((t): V3 => [Math.cos(a + t * 0.25) * (0.6 + t * l), 0.2 * (1 - t) * (1 - t) + 0.02 - t * 0.06, Math.sin(a + t * 0.25) * (0.6 + t * l)]), t => 0.17 * (1 - t * 0.75), 5);
  k.noGround();
  // Great limbs: out, down a little, up at the ends. [bearing, reach, rise, dip, girth]
  const tips: V3[] = [];
  const limb = (a: number, reach: number, rise: number, dip: number, girth: number, twist: number) => {
    const path = Array.from({ length: 8 }, (_, i): V3 => { const t = i / 7, b = a + twist * Math.sin(t * 2.6), r = 0.25 + reach * t; return [0.1 + Math.cos(b) * r, 1.95 + rise * Math.pow(t, 0.62) - dip * Math.sin(t * Math.PI) + (i % 2 ? 0.09 : -0.05), Math.sin(b) * r]; });
    k.paint(BARK).tube(far ? path.filter((_, i) => i % 3 !== 2) : path, t => girth * (1 - 0.8 * Math.pow(t, 0.8)), far ? 4 : 7, !far);
    // Resurrection fern along the top, moss below.
    if (!far) k.paint(FERN); for (let i = far ? 9 : 1; i < 5; i++) { const p = path[i], q = path[i + 1], w = girth * (0.62 - i * 0.07); k.quad([p[0] - w, p[1] + w * 0.75, p[2]], [p[0], p[1] + w * 0.75, p[2] + w], [q[0] + w, q[1] + w * 0.72, q[2]], [q[0], q[1] + w * 0.72, q[2] - w]); }
    if (!far) for (const i of [3, 4, 5, 6]) { const p = path[i], q = path[i + 1]; for (let j = 0; j < 3; j++) { const t = k.rand(), g = girth * (1 - 0.8 * Math.pow((i + t) / 7, 0.8)) * 0.8; hangMoss(k, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - g, p[2] + (q[2] - p[2]) * t, 0.4 + k.rand() * 0.75, 0.09); } }
    for (const [i, side] of [[3, 1], [4, -1], [5, 1], [6, -1]] as const) {
      const p = path[i], b = a + side * (0.7 + roll() * 0.4), l = 1.3 + roll() * 1.3, e: V3 = [p[0] + Math.cos(b) * l, p[1] + 0.9 + roll() * 1.3, p[2] + Math.sin(b) * l];
      k.paint(BARK).tube(far ? [p, e] : [p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 - 0.12, (p[2] + e[2]) / 2], e], t => girth * 0.3 * (1 - t * 0.7), far ? 3 : 5, false); tips.push(e);
    }
    tips.push(path[7]);
  };
  limb(-2.75, 7.0, 3.3, 0.7, 0.36, 0.25); limb(-1.18, 5.0, 4.0, 0.5, 0.31, -0.3); limb(-0.55, 7.2, 3.6, 0.8, 0.37, 0.2); limb(0.65, 6.0, 4.3, 0.4, 0.33, -0.25); limb(1.95, 6.6, 3.2, 0.9, 0.34, 0.3);
  k.paint(BARK).tube([[0.1, 2.2, 0], [0.35, 3.6, -0.2], [0.1, 5.0, 0.3], [0.5, 6.4, 0.1]], t => 0.3 * (1 - t * 0.7), far ? 4 : 7, false);
  for (const p of [[0.4, 6.7, 0.2], [-1.9, 6.4, -1.2], [2.3, 6.6, -1.0], [1.4, 6.3, 2.3], [-1.6, 6.2, 1.9]] as V3[]) tips.push(p);
  // Leaves in shelves, the way a live oak carries them: wide, flat-bottomed, darker underneath.
  for (const [i, t] of tips.entries()) {
    for (let j = 0; j < 2; j++) {
      const a = roll() * TAU, o = j ? 0.85 + roll() * 0.5 : 0.1, r = (j ? 0.72 : 1.02) + roll() * 0.24, h = r * (0.42 + roll() * 0.12), p: V3 = [t[0] + Math.cos(a) * o, t[1] + 0.3 + (j ? (roll() - 0.35) * 0.6 : 0.08), t[2] + Math.sin(a) * o];
      if (!clear(p)) continue; const green = p[1] < 5.0 ? 0x2c4d3a : [0x37593f, 0x40643f, 0x315240, 0x4b6a44][(i + j) % 4]; if (far) { foliage(k, p[0], p[1], p[2], r * 1.3, h * 1.25, r * 1.2, j ? 0 : 9, 0.9, green, 0.05); continue; } foliage(k, p[0], p[1], p[2], r * 1.16, h * 1.08, r * 1.04, j ? 64 : 86, 0.36, green);
    }
    if (!far && i % 3) hangMoss(k, t[0] + (k.rand() - 0.5) * 0.7, t[1] - 0.02, t[2] + (k.rand() - 0.5) * 0.7, 0.6 + k.rand() * 0.5, 0.14);
  }
  if (far) { k.pop(); return; }
  // A rope with a knot, hung by somebody's cousin. The bark is polished above it.
  const s: V3 = [-2.93, 3.42, -2.21]; k.paint(P.rope).tube([s, [s[0] + 0.02, 2.6, s[2]], [s[0] - 0.01, 0.95, s[2] + 0.02]], 0.019, 5, false).ball(0.075, 0.07, 0.075, s[0], 0.92, s[2] + 0.02, 7, 5); k.tube([[s[0], 0.86, s[2] + 0.02], [s[0] + 0.02, 0.62, s[2] + 0.03]], t => 0.02 + t * 0.03, 5);
  k.paint({ ...P.rope, c: 0x8a7a58 }).push().move(s[0], s[1] + 0.03, s[2]).turn(Math.atan2(-0.807, -0.591)).torus(0.215, 0.022, 0, 0, 0, 11, 4).torus(0.212, 0.02, 0, 0, 0.045, 11, 4).pop();
  k.anchor('oak.swing', s[0], 0.95, s[2]);
  k.pop();
}

/** Cabbage palm. `lean` is how far the crown has wandered from the foot, along x and z. */
export function palmFar(k: Kit, x: number, y: number, z: number, h: number, lean: [number, number]) {
  k.paint({ ...P.timber, c: 0x655b52 }).tube([0, 0.35, 0.7, 1].map((t): V3 => [x + lean[0] * Math.pow(t, 1.7), y + h * t, z + lean[1] * Math.pow(t, 1.5)]), t => 0.2 - 0.05 * t, 4, false);
  for (let i = 0; i < 13; i++) { const a = i * 2.399, up = 1.0 - i * 0.14, l = 1.75, c = Math.cos(a), s = Math.sin(a), o: V3 = [x + lean[0], y + h + 0.1, z + lean[1]], m: V3 = [o[0] + c * l * 0.6 * Math.cos(up), o[1] + l * 0.6 * Math.sin(up), o[2] + s * l * 0.6 * Math.cos(up)], e: V3 = [o[0] + c * l * Math.cos(up * 0.6), o[1] + l * Math.sin(up) - 0.55, o[2] + s * l * Math.cos(up * 0.6)], w = 0.5; k.paint(tint(i > 9 ? P.reed : P.leaf, i > 9 ? 0x7f6b47 : 0x4a6244, { wind: 0.2 })).sheet(o, [m[0] - s * w, m[1] - 0.1, m[2] + c * w], e, [m[0] + s * w, m[1] - 0.1, m[2] - c * w]); }
}
export function palm(k: Kit, x: number, y: number, z: number, h: number, lean: [number, number], fronds = 17) {
  k.push().move(x, y, z);
  const at = (t: number): V3 => [lean[0] * Math.pow(t, 1.7), h * t, lean[1] * Math.pow(t, 1.5)];
  k.ground(0, 0.6, 0.65).paint({ ...P.timber, c: 0x6d6055 });
  // Rings where leaves let go, one a season, closer together in the bad years.
  const girth = (t: number) => 0.165 + 0.1 * Math.pow(1 - t, 7) - 0.03 * t + 0.03 * Math.max(0, t - 0.85) * 6, rings = Math.round(h * 2.6); for (let i = 0; i < rings; i++) { const a = i / rings, b = (i + 1) / rings, p = at(a), q = at(b), ra = girth(a) * 0.95, rb = girth(b) * 1.06, ring = (c: V3, r: number): V3[] => Array.from({ length: 7 }, (_, j) => { const u = -(j + i * 0.37) / 7 * TAU; return [c[0] + Math.cos(u) * r, c[1], c[2] + Math.sin(u) * r]; }); k.paint(tint(P.timber, [0x6b6056, 0x5d534b, 0x73675b][(i * 5 + (i >> 1)) % 3], { vary: 0.05 })).skin([ring(p, ra), ring(q, rb)], { flat: false }); if (q[1] < 1.9) k.fan(ring(q, rb)); } k.noGround();
  // Old leaf boots, crossed like a basket under the crown.
  k.paint({ ...P.pale, c: 0x8b7a60 });
  for (let i = 0; i < 26; i++) { const t = 0.72 + 0.25 * (i / 26), p = at(t), a = i * 2.4, c = Math.cos(a), s = Math.sin(a), r = 0.17; k.quad([p[0] + c * r - s * 0.06, p[1], p[2] + s * r + c * 0.06], [p[0] + c * r + s * 0.06, p[1], p[2] + s * r - c * 0.06], [p[0] + c * (r + 0.11) + s * 0.028, p[1] + 0.27, p[2] + s * (r + 0.11) - c * 0.028], [p[0] + c * (r + 0.11) - s * 0.028, p[1] + 0.27, p[2] + s * (r + 0.11) + c * 0.028]); }
  const top = at(1);
  for (let i = 0; i < fronds; i++) {
    const old = i >= fronds - 4, a = i * 2.399 + k.rand() * 0.3, up = old ? -0.9 - k.rand() * 0.4 : 1.05 - 1.55 * (i / fronds) + k.rand() * 0.2, l = old ? 0.7 : 1.0 + k.rand() * 0.25, c = Math.cos(a), s = Math.sin(a);
    const stem = (t: number): V3 => { const r = l * t * Math.cos(up * (1 - t * 0.2)); return [top[0] + c * r, top[1] + 0.1 + Math.sin(up) * l * t - t * t * 0.22, top[2] + s * r]; }, hub = stem(1);
    k.paint(old ? tint(P.reed, 0x7f6b47, { wind: 0.3 }) : tint(P.leaf, 0x5f7044, { wind: 0.45 }));
    k.tube([stem(0.1), stem(0.55), hub], 0.016, 3, false);
    // A folded fan: the middle stands proud and the ends give up.
    const span = old ? 5 : 7, size = (old ? 0.75 : 1.12) * (0.9 + k.rand() * 0.2);
    for (let j = 0; j < span; j++) { const f = (j / (span - 1) - 0.5) * 2, b = a + f * 1.25, q = size * (1 - Math.abs(f) * 0.3), droop = -0.2 - Math.abs(f) * 0.34 - (old ? 0.5 : 0), rise = Math.sin(up) * 0.5; blade(k, hub, [hub[0] + Math.cos(b) * q * 0.95, hub[1] + (rise + droop) * q, hub[2] + Math.sin(b) * q * 0.95], 0.17, [-Math.sin(b), 0.35 * (j % 2 ? 1 : -1), Math.cos(b)]); }
  }
  k.pop();
}
/** Palmetto: the same idea without the trunk. */
export function palmetto(k: Kit, x: number, y: number, z: number, s = 1, n = 7) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + k.rand(), up = 0.5 + k.rand() * 0.6, l = s * (0.55 + k.rand() * 0.35), h: V3 = [x + Math.cos(a) * l * Math.cos(up), y + l * Math.sin(up), z + Math.sin(a) * l * Math.cos(up)];
    k.paint(tint(P.leafDark, 0x4b5f3c, { wind: 0.35 })); blade(k, [x, y, z], h, 0.05 * s);
    for (let j = 0; j < 5; j++) { const f = (j / 4 - 0.5) * 2, b = a + f * 1.2, q = s * 0.55 * (1 - Math.abs(f) * 0.25); blade(k, h, [h[0] + Math.cos(b) * q, h[1] + q * (0.3 - Math.abs(f) * 0.3), h[2] + Math.sin(b) * q], 0.13 * s, [-Math.sin(b), 0.2, Math.cos(b)]); }
  }
}
/** Cordgrass at the edge of the mud. */
export function reeds(k: Kit, x: number, y: number, z: number, h: number, n = 5) {
  k.paint(P.reed);
  for (let i = 0; i < n; i++) { const a = k.rand() * TAU, c = Math.cos(a), s = Math.sin(a), l = h * (0.65 + k.rand() * 0.6), o = 0.12 + k.rand() * 0.3, px = x + c * 0.16 * k.rand(), pz = z + s * 0.16 * k.rand(); k.sheet([px - s * 0.02, y, pz + c * 0.02], [px + s * 0.02, y, pz - c * 0.02], [px + c * o + s * 0.004, y + l, pz + s * o], [px + c * o - s * 0.004, y + l, pz + s * o]); }
}
/** Something in a pot that somebody waters. */
export function potted(k: Kit, x: number, y: number, z: number, kind: 'geranium' | 'tomato' | 'herb' | 'marigold', s = 1) {
  if (kind === 'tomato') {
    k.paint(P.pale).beam([x, y, z], [x + 0.03, y + 1.15 * s, z], 0.016); k.paint(P.leaf);
    for (let i = 0; i < 12; i++) { const a = i * 2.2, h = 0.12 + i * 0.085 * s, r = 0.16 + 0.06 * Math.sin(i); blade(k, [x, y + h, z], [x + Math.cos(a) * r, y + h + 0.05 - 0.1 * k.rand(), z + Math.sin(a) * r], 0.1, [-Math.sin(a), 0.1, Math.cos(a)]); }
    for (const [i, c] of [0xa85a5c, 0xb7742f, 0x7f8a45].entries()) k.paint({ c, m: M.paint }).ball(0.03, 0.028, 0.03, x + 0.07 * Math.cos(i * 2.1), y + 0.32 + i * 0.2 * s, z + 0.07 * Math.sin(i * 2.1), 6, 4);
    return;
  }
  foliage(k, x, y + 0.1 * s, z, 0.16 * s, 0.13 * s, 0.16 * s, kind === 'herb' ? 22 : 18, (kind === 'herb' ? 0.08 : 0.11) * s, kind === 'herb' ? 0x5f8562 : kind === 'geranium' ? 0x3f6a45 : 0x4a7440, 0.1);
  if (kind === 'herb') return;
  const c = kind === 'geranium' ? 0xb0566a : 0xc98b2e;
  for (let i = 0; i < 5; i++) { const a = i * 1.9 + k.rand(), r = 0.1 * s; k.paint(tint(P.leaf, 0x55703f)).tri([x + Math.cos(a) * r * 0.4 - 0.004, y + 0.1 * s, z + Math.sin(a) * r * 0.4], [x + Math.cos(a) * r * 0.4 + 0.004, y + 0.1 * s, z + Math.sin(a) * r * 0.4], [x + Math.cos(a) * r, y + 0.25 * s, z + Math.sin(a) * r]); k.paint(tint(P.leaf, c, { vary: 0.12 })).lathe([[0.012, 0], [0.034 * s, 0.014], [0.018 * s, 0.032], [0.001, 0.036]], 6, x + Math.cos(a) * r, y + (0.225 + k.rand() * 0.07) * s, z + Math.sin(a) * r, { caps: false }); }
}
