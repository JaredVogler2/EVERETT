// Hair is cut from solid masses with a gouge: a shell over the skull with its
// strands picked out in relief, then whatever hangs, coils or springs from it.
import { M } from '../kit.ts';
import type { Look } from '../../core/cast.ts';
import { blend, bump, clamp, ease, luma, mix, tint, type Clay, type Field, type RGB } from './clay.ts';
import { B } from './bones.ts';
import { mask } from './mask.ts';
import type { Face } from './face.ts';
import type { Head } from './head.ts';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
export interface HairJob { style: Look['style']; color: RGB; skin: RGB; age: number; fem: number; hat?: Look['hat']; beard?: Look['beard']; rnd: (n: number) => number; /** colour of ties and bands */ tie: RGB; near: boolean }

/** Keyed curve over 0..180 degrees of azimuth, eased between keys. */
const curve = (keys: readonly (readonly [number, number])[], a: number) => { let i = 0; while (i < keys.length - 2 && a > keys[i + 1][0]) i++; const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], t = clamp((a - x0) / (x1 - x0)); return y0 + (y1 - y0) * t * t * (3 - 2 * t); };
const LINE = [[0, 29], [22, 30], [40, 27], [54, 17], [68, -3], [79, -17], [87, -9], [98, 3], [110, -13], [122, -35], [140, -44], [180, -46]] as const;

export class Scalp {
  private f: Field; readonly cy: number; readonly cz: number; private far: number;
  constructor(head: Head) { this.f = head.f; this.cy = head.q.skY - 10; this.cz = head.q.skZ + 3; this.far = head.q.skD + 40; }
  /** How far out the skin is along a direction. */
  reach(dx: number, dy: number, dz: number): number { let r = this.far; for (let i = 0; i < 9; i++) { const d = this.f(dx * r, this.cy + dy * r, this.cz + dz * r); r -= d; if (d < 0.05 && d > -0.05) break; } return r; }
  /** Point on the skull in this direction, raised by t. Azimuth 0 is the face, 90 the left ear. */
  at(az: number, el: number, t: number, out: number[]): number[] {
    const a = az * RAD, e = el * RAD, c = Math.cos(e), dx = Math.sin(a) * c, dy = Math.sin(e), dz = Math.cos(a) * c, r = this.reach(dx, dy, dz) + t;
    out[0] = dx * r; out[1] = this.cy + dy * r; out[2] = this.cz + dz * r; return out;
  }
}

/** Height of a hat's rim round the head, so that hair is pressed flat beneath it. */
export const hatRim = (hat: Look['hat'], az: number): number => {
  const b = (1 - Math.cos(az * RAD)) / 2;
  return hat === 'beanie' ? mix(38, 8, b) : hat === 'bandana' ? mix(46, 2, b) : hat === 'sunhat' ? mix(44, 20, b) : hat === 'driver' ? mix(50, 26, b) : mix(42, 16, b);
};

/** Combed hair: strands run from where they start (a crown, a parting, a knot) to the hairline, ridge and furrow by turns. */
interface Comb {
  cols: number; rows: number;
  /** Where the strand that ends on this bearing begins, as a bearing and a height in degrees. Leave out `seam` when they all begin at one point. */
  from: (az: number) => readonly [number, number]; seam?: boolean;
  /** The outline: a bearing and a height for each step round it. The hairline, unless told otherwise. */
  edge?: (u: number) => readonly [number, number]; line: (az: number) => number;
  thick: (v: number, az: number, y: number, z: number) => number; /** millimetres from ridge to furrow */ relief: number; /** degrees the ridges run on past the furrows */ tip: number;
  /** degrees of sideways sweep half way along */ bend?: (az: number) => number; fade?: number; bare?: number;
}
export function sculptHair(k: Clay, head: Head, job: HairJob): void {
  // Black hair is painted as a very dark brown, or the gouge marks would never show.
  job = { ...job, color: blend(job.color, [0.27, 0.215, 0.185], 0.42 * clamp((0.2 - luma(job.color)) / 0.13)) };
  const S = new Scalp(head), q = head.q, p = [0, 0, 0], N = job.near, kid = clamp((12 - job.age) / 6), old = clamp((job.age - 50) / 30), hat = job.hat;
  const base = job.color, dark = tint(base, 0.62, 0.6, 0.6), lit = blend(tint(base, 1.22, 1.18, 1.14), [0.8, 0.72, 0.62], 0.06), tight = luma(job.skin) < 0.46 && luma(base) < 0.3;
  const pressed = (az: number, y: number, t: number) => hat ? (y > hatRim(hat, az) - 9 ? Math.min(t, mix(2.2, t, clamp((hatRim(hat, az) + 1 - y) / 12) * 0.4)) : t) : t;
  k.brush(base, M.cloth);

  const way = (az: number, el: number, o: number[]) => { const a = az * RAD, e = el * RAD, c = Math.cos(e); o[0] = Math.sin(a) * c; o[1] = Math.sin(e); o[2] = Math.cos(a) * c; };
  const comb = (s: Comb): void => {
    const rows: number[][] = [], n = s.cols, d0 = [0, 0, 0], d1 = [0, 0, 0], first = s.seam ? 0 : 1; for (let r = first; r <= s.rows + 1; r++) rows.push([]);
    for (let i = 0; i < n; i++) {
      const [az, low] = s.edge ? s.edge(i / n) : [i / n * 360, s.line(i / n * 360)] as const, ridge = i & 1 ? 0 : 1, own = job.rnd(100 + i), tone = (0.93 + 0.14 * job.rnd(200 + i)) * (ridge ? 1.05 : 0.8), run = (ridge ? s.tip * (0.5 + own) : -0.4 * s.tip) * (az > 100 && az < 260 ? 0.55 : 1), [fa, fe] = s.from(az); way(fa, fe, d0); way(az, low - run, d1);
      const dot = clamp(d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2], -1, 1), W = Math.acos(dot), sw = Math.sin(W) || 1, bend = s.bend ? s.bend(az) * RAD : 0;
      for (let r = first; r <= s.rows + 1; r++) {
        const under = r > s.rows, v = under ? 0.985 : r / s.rows, a = W < 0.02 ? 1 - v : Math.sin((1 - v) * W) / sw, b = W < 0.02 ? v : Math.sin(v * W) / sw; let dx = d0[0] * a + d1[0] * b, dy = d0[1] * a + d1[1] * b, dz = d0[2] * a + d1[2] * b;
        if (bend !== 0) { const g = bend * Math.sin(v * Math.PI), c = Math.cos(g), q2 = Math.sin(g), x = dx * c + dz * q2; dz = dz * c - dx * q2; dx = x; } const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        const R0 = S.reach(dx, dy, dz), y = S.cy + dy * R0, h = Math.abs(Math.atan2(dx, dz)) / RAD; let t = under ? -1.8 : s.thick(v, az, y, S.cz + dz * R0) + s.relief * (ridge ? 0.55 : -0.45) * ease(0, 0.35, v) * (1 - 0.35 * ease(0.8, 1, v)); if (!under) t = pressed(h, y, t);
        const j = k.vert(dx * (R0 + t), S.cy + dy * (R0 + t), S.cz + dz * (R0 + t), v * 0.1 + own * 3, i / n * 3.4); rows[r - first].push(j); k.pull(j, B.head, 1);
        k.wash(j, lit, 0.34 * bump(v, 0.45, 0.3) * (ridge ? 1 : 0.3)); k.scale(j, tone); if (under) { k.paint(j, dark); k.ao[j] = 0.55; } else if (!ridge) k.ao[j] = 0.8;
        if (s.bare) k.wash(j, job.skin, s.bare * (ridge ? 0.6 : 1)); if (s.fade) k.wash(j, tint(job.skin, 0.82, 0.76, 0.74), s.fade * ease(0.66, 1, v));
      }
    }
    if (!s.seam) { const [fa, fe] = s.from(0); S.at(fa, fe, 0, p); const h = Math.abs(fa > 180 ? 360 - fa : fa); S.at(fa, fe, pressed(h, p[1], s.thick(0, 0, p[1], p[2])), p); const top = k.vert(p[0], p[1], p[2], 0, 0); k.pull(top, B.head, 1); for (let i = 0; i < n; i++) k.tri(top, rows[0][i], rows[0][(i + 1) % n]); }
    for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], true, true);
  };
  const C = N ? 32 : 14, R = N ? 7 : 4, half = (az: number) => az > 180 ? 360 - az : az;
  const part = job.rnd(1) < 0.5 ? 1 : -1, natural = (az: number) => curve(LINE, half(az)) + 2.5 * kid * bump(half(az), 0, 70);
  // Where a man's hair has gone back at the temples.
  const receding = (az: number) => natural(az) + (1 - job.fem) * ease(38, 70, job.age) * (15 * bump(half(az), 38, 34) + 7 * bump(half(az), 0, 40));

  switch (job.style) {
    case 'bald': {
      if (!N) break;
      const m = mask(); for (let i = 0; i < m.n; i++) if (head.scalp[i] && k.p[(head.from + i) * 3 + 1] > -46) { const j = head.from + i, z = k.p[j * 3 + 2]; k.wash(j, blend(job.skin, base, 0.5), 0.2 * ease(40, 0, z) * ease(70, 20, k.p[j * 3 + 1])); }
      break;
    }
    case 'crop': {
      const whorl = 180 + part * (12 + 14 * job.rnd(3));
      comb({ cols: C, rows: R, from: () => [whorl, 60], line: receding, thick: (v, az, y) => (tight ? 6.5 : 6 + 2.5 * ease(20, 80, y)) * (1 - 0.6 * ease(0.62, 1, v)) + (half(az) < 60 ? 2 * bump(v, 0.72, 0.34) : 0), relief: tight ? 0.7 : 2, tip: tight ? 0.8 : 2.2, fade: tight ? 0.5 : 0.2 });
      break;
    }
    case 'short': {
      // Parted. Everything runs away from the parting, higher over the brow, close at the nape.
      const high = (9 + 6 * job.rnd(3)) * (1 - 0.35 * old), at = part * (20 + 12 * job.rnd(4)), back = 180 + part * 14;
      const along = (az: number): readonly [number, number] => { let d = az - at; while (d > 180) d -= 360; while (d < -180) d += 360; const q0 = ease(6, 172, Math.abs(d)), a = [0, 0, 0], z = [0, 0, 0]; way(at, receding(at < 0 ? at + 360 : at) + 7, a); way(back, 63, z); const x = mix(a[0], z[0], q0), y = mix(a[1], z[1], q0) + 0.5 * Math.sin(q0 * Math.PI), w = mix(a[2], z[2], q0), l = Math.hypot(x, y, w); return [Math.atan2(x, w) / RAD, Math.asin(y / l) / RAD]; };
      comb({ cols: N ? 36 : C, rows: N ? 8 : 4, from: along, seam: true, line: receding, thick: (v, az, y, z) => { const top = ease(10, 78, y), front = ease(10, 70, z) * top; return 2.4 + (3.2 + high * 0.55 * top + high * 0.62 * front) * Math.sin(Math.min(1, v * 1.6 + 0.12) * Math.PI / 2) - 3.2 * ease(0.72, 1, v) * (1 - 0.75 * front) * (half(az) > 58 ? 1 : 0.4); }, relief: 3.6, tip: 3.6, bend: az => part * 9 * (half(az) < 90 ? 1 : 0.4), fade: 0.12 });
      break;
    }
    case 'thin': {
      // A horseshoe, and a few strands that will not admit it.
      const rows: number[][] = [], cols = N ? 26 : 12;
      for (let r = 0; r < 6; r++) { const row: number[] = []; for (let i = 0; i <= cols; i++) { const az = 64 + (360 - 128) * i / cols, h = half(az), low = natural(az) - (i & 1 ? -1 : 2), high = curve([[64, 6], [84, 24], [120, 38], [180, 40]], h) - 6 * (1 - old) + (i & 1 ? -2 : 3), v = clamp((r - 0.5) / 4), el = mix(high, low, r === 0 ? -0.03 : r === 5 ? 0.99 : v), end = bump(i / cols, 0.5, 0.56) ** 0.3; const t = r === 0 || r === 5 ? -1.5 : pressed(h, S.at(az, el, 0, p)[1], (r === 1 ? 2.4 : r === 4 ? 3.6 : 7.4) * end * (i & 1 ? 0.62 : 1)); S.at(az, el, t, p); const j = k.vert(p[0], p[1], p[2], v * 0.2, i / cols * 2.6); k.pull(j, B.head, 1); row.push(j); k.scale(j, (i & 1 ? 0.84 : 1.05) * (0.94 + 0.12 * job.rnd(i))); } rows.push(row); }
      for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], false, true);
      if (!hat && N) for (let i = 0; i < 6; i++) {
        // Each strand leaves the thicket over one ear, lies along the skull and gives out before the other.
        const r = job.rnd(30 + i), seg = 9, z0 = mix(0.42, -0.46, i / 5) + 0.05 * (r - 0.5), end = 118 + 34 * job.rnd(40 + i), three: number[][] = [[], [], []];
        k.brush(tint(job.color, 0.88 + 0.2 * r), M.cloth);
        for (let m = 0; m <= seg; m++) {
          const t = m / seg, a = mix(30, end, t) * RAD, wide = (0.052 + 0.02 * r) * Math.sin((0.2 + 0.78 * t) * Math.PI) ** 0.6, z = z0 + 0.1 * Math.sin(t * 2.6 + i * 1.7);
          for (let e = 0; e < 3; e++) { const dz = z + (e - 1) * wide, c = Math.sqrt(Math.max(0.05, 1 - dz * dz)), dx = part * Math.cos(a) * c, dy = Math.sin(a) * c, R0 = S.reach(dx, dy, dz) + (e === 1 ? 2.3 * Math.sin((0.1 + 0.85 * t) * Math.PI) ** 0.5 : -0.5), j = k.vert(dx * R0, S.cy + dy * R0, S.cz + dz * R0, t * 0.2, e * 0.05 + i); k.pull(j, B.head, 1); if (e !== 1) k.scale(j, 0.8); three[e].push(j); }
        }
        k.band(three[0], three[1], false, part < 0); k.band(three[1], three[2], false, part < 0);
      }
      break;
    }
    case 'curls': {
      // Carved one by one: a dark ground, and on it curls the size of a walnut, looser at the edge.
      const line = (az: number) => receding(az) - (job.fem ? 5 * bump(half(az), 125, 40) : 0), big = (job.fem ? 21 : 19) * (1 - 0.2 * kid) * (1 - 0.08 * old) * (hat ? 0.72 : 1), count = N ? (hat ? 150 : 66) : 22, base = [0, 0, 0];
      comb({ cols: N ? 24 : 12, rows: N ? 4 : 3, from: () => [180, 72], line, thick: v => big * 0.42 * (1 - 0.6 * ease(0.7, 1, v)), relief: 0, tip: 0 });
      for (let i = 0; i < count; i++) {
        const el = Math.asin(1 - (i + 0.35) / count * 1.76) / RAD, az = (i * 137.508 + 9 * (job.rnd(300 + i) - 0.5)) % 360, low = line(az); if (el < low + 2) continue; const near = 1 - ease(low + 10, low + 34, el), r = big * (0.84 + 0.34 * job.rnd(340 + i)) * (1 - 0.16 * near) * (N ? 1 : 1.6);
        S.at(az, el, 0, base); if (hat && base[1] > hatRim(hat, half(az)) - 12) continue; curl(k, S, job, base, r, r * (0.62 + 0.2 * job.rnd(380 + i)), big * 0.28 * (1 - near * 0.6), i, dark, lit, N ? 7 : 5);
      }
      break;
    }
    case 'bob': case 'long': {
      const long = job.style === 'long', fringe = (kid > 0.3 && !long) || job.rnd(5) < 0.3;
      drape(k, S, q, job, { long, fringe, front: long ? 40 : 37, hem: long ? -190 - 50 * job.rnd(6) : mix(-70, -56, kid) - 8 * job.rnd(6), full: long ? 11 : 15, part, dark, lit, natural, pressed });
      break;
    }
    case 'locs': {
      comb({ cols: N ? 30 : C, rows: N ? 5 : 3, from: () => [180, 72], line: natural, thick: v => 7 - 3 * ease(0.8, 1, v), relief: 4.6, tip: 1 });
      locs(k, S, q, job, dark, hat);
      break;
    }
    case 'braid': case 'bun': case 'puffs': {
      // Drawn back tight, with the comb marks showing.
      const puffs = job.style === 'puffs', high = job.hat ? -14 : job.rnd(7) < 0.5 ? 34 : 6;
      if (puffs) for (const e of [1, -1]) // Two halves, each gathered to its own side, with a parting between.
        comb({ cols: N ? 26 : 12, rows: N ? 5 : 3, from: () => [e * 92, 43], line: natural, edge: u => { const w = e > 0 ? u : 1 - u; if (w < 0.62) { const a = 180 * w / 0.62; return [e * Math.max(1.2, a), natural(a)]; } const t = (w - 0.62) / 0.38, el = mix(natural(180), 180 - natural(0), t); return el > 90 ? [e * 1.6, 180 - el] : [e * (180 - 1.6 / Math.max(0.25, Math.cos(el * RAD))), el]; }, thick: v => 6 - 3.4 * ease(0.8, 1, v), relief: 2.2, tip: 1 });
      else comb({ cols: N ? 36 : C, rows: N ? 7 : 4, from: () => job.style === 'bun' ? [180, high] : [180, -6], line: natural, thick: (v, az, y) => 4.6 + 5.6 * ease(10, 84, y) * Math.sin(Math.min(1, (1 - v) * 1.7) * Math.PI / 2) - 1.6 * ease(0.86, 1, v) * (half(az) > 60 ? 1 : 0.4), relief: 2.6, tip: 1.8, fade: 0.1 });
      if (job.style === 'bun') bun(k, S, q, job, dark, lit); else if (puffs) puff(k, S, job, dark); else braid(k, S, job, dark, lit);
      break;
    }
  }
  if (job.beard && job.beard !== 'stubble' && !N) farBeard(k, head, job); else if (job.beard && job.beard !== 'stubble') { if (job.beard !== 'moustache') beard(k, head, job, dark, lit); moustache(k, head, job, dark, lit, job.beard === 'moustache' ? 6.4 : 5); }
}

interface Drop { long: boolean; fringe: boolean; front: number; hem: number; full: number; part: number; dark: RGB; lit: RGB; natural: (az: number) => number; pressed: (az: number, y: number, t: number) => number }
/** Hair that hangs, cut as one sheet from the crown to the hem, lined behind so it has weight from every side. */
function drape(k: Clay, S: Scalp, q: Face, job: HairJob, d: Drop) {
  const N = job.near, F = N ? 9 : 5, E = N ? 5 : 3, H = N ? 17 : 7, rows = d.long ? (N ? 13 : 6) : (N ? 11 : 5), p = [0, 0, 0], wide = q.skW + d.full + 1, eq = 16;
  // Columns: the fringe, the edge that frames the face, then round the back.
  const az: number[] = [], end: number[] = [];
  const hemAt = (h: number) => d.hem + (d.long ? 62 * (1 - ease(d.front + 20, 128, h)) : 7 * (1 - ease(d.front + 16, 90, h)));
  for (let i = 0; i < F; i++) { const a = mix(-d.front, d.front, i / (F - 1)); az.push(a); end.push(NaN); }
  for (let i = 1; i <= E; i++) { const t = i / E, a = d.front + 21 * t; az.push(a); S.at(d.front, d.natural(d.front), 0, p); end.push(mix(p[1] - 6, hemAt(a), t ** 0.72)); }
  for (let i = 1; i <= H; i++) { const a = d.front + 21 + (318 - 2 * d.front) * i / (H + 1); az.push(a); end.push(hemAt(a > 180 ? 360 - a : a)); }
  for (let i = E; i >= 1; i--) { const t = i / E, a = 360 - d.front - 21 * t; az.push(a); S.at(d.front, d.natural(d.front), 0, p); end.push(mix(p[1] - 6, hemAt(360 - a), t ** 0.72)); }
  const n = az.length, out: number[][] = [];
  /** Where a strand on this bearing is once it has dropped to height y. */
  const spot = (a: number, y: number, tip: number, lift: number): void => {
    const h = Math.abs(a > 180 ? 360 - a : a), sn = Math.sin(a * RAD), cs = Math.cos(a * RAD);
    if (y > eq) { const el = Math.asin(clamp((y - S.cy) / Math.hypot(q.skW + 22, 8) , -1, 1)) / RAD; S.at(a, el, lift, p); return; }
    S.at(a, Math.asin(clamp((eq - S.cy) / (q.skW + 22), -1, 1)) / RAD, lift, p);
    const R0 = Math.hypot(p[0], p[2] - S.cz), fall = clamp((eq - y) / 90); let R = mix(R0, Math.max(R0, wide * (d.long ? 0.97 : 1.02)), ease(0, 0.6, fall));
    if (!d.long) R -= 14 * ease(0.62, 1, tip); else R *= mix(1, 0.88, ease(0.3, 1, fall));
    let x = sn * R, z = S.cz + cs * R * mix(1, cs < 0 ? 1.04 : 0.9, fall);
    if (d.long) { const g = ease(-55, -140, y); x *= mix(1, 0.72, g); z = mix(z, Math.min(z, -56 - 0.17 * Math.max(0, -y - 90)) - 20 * g * (0.5 + 0.5 * Math.cos((h - 180) * RAD)), g); }
    else if (cs > 0.2) z -= 9 * fall * (h < 62 ? 1 : 0.3);
    p[0] = x; p[1] = y; p[2] = z;
  };
  for (let r = 1; r <= rows; r++) {
    const row: number[] = [], v = r / rows;
    for (let i = 0; i < n; i++) {
      const a = az[i], h = Math.abs(a > 180 ? 360 - a : a), low = end[i], jag = (job.rnd(100 + i) - 0.5) * (d.long ? 16 : d.fringe ? 3 : 5);
      if (low !== low) {
        // Over the brow, or swept off the parting.
        const el = 90 - (90 - (d.fringe ? 8.5 + jag * 0.2 : d.natural(a) + 1)) * v ** 0.93, top = Math.abs(a - d.part * 24) / 22;
        let t = 6 + d.full * 0.42 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.7) + (d.fringe ? 1.6 * ease(0.5, 1, v) : -4.6 * ease(0.7, 1, v)) - (d.fringe ? 0 : 4.5 * Math.max(0, 1 - top) * ease(0.2, 0.5, v)); S.at(a, el, 0, p); t = d.pressed(h, p[1], Math.max(1, t)); S.at(a, el, t, p);
      } else {
        const crown = 116, len = crown - (low + jag), y = crown - len * (v < 0.35 ? v * v * 1.6 + v * 0.36 : mix(0.322, 1, (v - 0.35) / 0.65)), lift = d.pressed(h, y, 7 + d.full * 0.5 * Math.sin(clamp((crown - y) / 105) * Math.PI * 0.6));
        spot(a, y, v, lift);
      }
      const comb = i & 1 ? 0.972 : 1.008, j = k.vert(p[0] * comb, p[1], S.cz + (p[2] - S.cz) * comb, v * 0.2 + job.rnd(i) * 3, i / n * 3.4); row.push(j); hang(k, j, p[1], p[2], d.long);
      k.wash(j, d.lit, 0.36 * bump(v, 0.36, 0.2)); k.scale(j, (i & 1 ? 0.85 : 1.04) * (0.92 + 0.16 * job.rnd(200 + i)));
    }
    out.push(row);
  }
  S.at(0, 90, d.pressed(0, 200, 8), p); const top = k.vert(p[0], p[1], p[2]); k.pull(top, B.head, 1);
  for (let i = 0; i < n; i++) k.tri(top, out[0][i], out[0][(i + 1) % n]);
  for (let r = 0; r + 1 < rows; r++) k.band(out[r], out[r + 1], true, true);
  // The lining: rolled in along the whole edge, then up behind whatever hangs clear of the head.
  k.brush(d.dark, M.cloth);
  const last = out[rows - 1], inner = (row: number[], deep: number, up: number) => row.map((o, i) => { const x = k.p[o * 3], y = k.p[o * 3 + 1], z = k.p[o * 3 + 2], R = Math.hypot(x, z - S.cz), w = 1 - deep / R, front = end[i] !== end[i]; if (front) { S.at(az[i], Math.asin(clamp((y - S.cy) / Math.hypot(R, y - S.cy), -1, 1)) / RAD + 1.5, -1.5, p); } const j = front ? k.vert(p[0], p[1], p[2]) : k.vert(x * w, y + up, S.cz + (z - S.cz) * w); hang(k, j, y, z, d.long); k.ao[j] = 0.5; return j; });
  const lip = inner(last, 8, 2); k.band(last, lip, true, true);
  let below = lip; for (let r = rows - 3; r >= Math.floor(rows * 0.42); r -= 2) { const ring = inner(out[r], 10, 0); k.band(below, ring, true, true); below = ring; }
}
function hang(k: Clay, j: number, y: number, z: number, long: boolean) {
  if (!long) { const t = ease(10, -70, y) * 0.42; k.pull(j, B.head, 1 - t); k.pull(j, B.tail, t); return; }
  const a = ease(-10, -90, y), b = ease(-110, -210, y); void z;
  k.pull(j, B.head, 1 - a); k.pull(j, B.tail, a * (1 - b)); k.pull(j, B.tail2, a * b);
}

/** A single curl: a knob with its crown pushed to one side. */
function curl(k: Clay, S: Scalp, job: HairJob, at: number[], r: number, h: number, lift: number, i: number, dark: RGB, lit: RGB, seg: number) {
  const l = Math.hypot(at[0], at[1] - S.cy, at[2] - S.cz), nx = at[0] / l, ny = (at[1] - S.cy) / l, nz = (at[2] - S.cz) / l; let ax = nz, ay = 0, az = -nx; const m = Math.hypot(ax, az) || 1; ax /= m; az /= m; const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, turn = job.rnd(420 + i) * TAU, tone = 0.86 + 0.3 * job.rnd(460 + i);
  const put = (rr: number, a: number, up: number, side: number) => { const c = Math.cos(a) * rr + Math.cos(turn) * side, s = Math.sin(a) * rr + Math.sin(turn) * side; const j = k.vert(at[0] + ax * c + bx * s + nx * up, at[1] + ay * c + by * s + ny * up, at[2] + az * c + bz * s + nz * up, up * 0.02, a); k.pull(j, B.head, 1); return j; };
  k.brush(job.color, M.cloth); const ring = (rr: number, up: number, side: number, twist: number, c: RGB, ao: number) => Array.from({ length: seg }, (_, e) => { const a = e / seg * TAU + twist, j = put(rr * (1 + 0.09 * Math.sin(a * 2 + i)), a, up, side); k.paint(j, c); k.ao[j] = ao; return j; });
  const r0 = ring(r, lift - 2, 0, 0, tint(dark, 0.9 * tone), 0.5), r1 = ring(r * 0.86, lift + h * 0.62, r * 0.08, 0.3, tint(job.color, tone), 0.95), top = put(0, 0, lift + h, r * 0.2); k.paint(top, blend(tint(job.color, tone * 1.1), lit, 0.5));
  k.band(r1, r0, true, true); for (let e = 0; e < seg; e++) k.tri(top, r1[e], r1[(e + 1) % seg]);
}
interface Lock { a0: number; e0: number; a1: number; e1: number; w: number; h: number; rise: number; seed: number; /** goes over the top at this height */ over?: number }
/** One stroke of the gouge: a leaf of hair, broad at the root and turned up a little at the tip. */
function lock(k: Clay, S: Scalp, job: HairJob, o: Lock) {
  const n = 5, p = [0, 0, 0], g = [0, 0, 0], L: number[] = [], H: number[] = [], Q: number[] = [], tone = 0.9 + 0.24 * job.rnd(700 + o.seed);
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = mix(o.a0, o.a1, t ** 1.2), e = mix(o.e0, o.e1, t) + (o.over ? (o.over - (o.e0 + o.e1) / 2) * Math.sin(t * Math.PI) : 0), up = 2.6 + o.h * Math.sin((0.15 + 0.72 * t) * Math.PI) + o.rise * Math.sin(t * Math.PI * 0.8) * 0.6, wide = o.w * Math.sin((0.24 + 0.74 * t) * Math.PI) ** 0.75 * (i === n ? 0.12 : 1);
    S.at(a, e, up, p); S.at(mix(o.a0, o.a1, Math.min(1.02, t + 0.06) ** 1.2), mix(o.e0, o.e1, t + 0.06), up, g);
    // Across the lock: square to its run and to the skull.
    let dx = g[0] - p[0], dy = g[1] - p[1], dz = g[2] - p[2]; const nx = p[0], ny = p[1] - S.cy, nz = p[2] - S.cz; let cx = dy * nz - dz * ny, cy = dz * nx - dx * nz, cz = dx * ny - dy * nx; const l = Math.hypot(cx, cy, cz) || 1, m = Math.hypot(nx, ny, nz); cx /= l; cy /= l; cz /= l; dx = nx / m; dy = ny / m; dz = nz / m;
    const sink = o.over ? -1 : -3.4; for (const [list, s, h] of [[L, -1, sink], [H, 0.12, 1.6], [Q, 1, sink]] as [number[], number, number][]) { const f = h * (i === n ? 0.3 : 1), j = k.vert(p[0] + cx * wide * 0.5 * s + dx * f, p[1] + cy * wide * 0.5 * s + dy * f, p[2] + cz * wide * 0.5 * s + dz * f, t * 0.1 + o.seed, s * 0.12); k.pull(j, B.head, 1); k.scale(j, tone * (s === 0.12 ? 1.06 : 0.82)); list.push(j); }
  }
  k.band(L, H, false); k.band(H, Q, false);
}
/** Two leaves meeting under the nose. */
function moustache(k: Clay, head: Head, job: HairJob, dark: RGB, lit: RGB, thick: number) {
  const q = head.q, n = 6, p = [0, 0, 0], f = head.f;
  k.brush(job.color, M.cloth);
  for (const s of [1, -1]) {
    const rows: number[][] = [[], [], [], []];
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = s * mix(0, q.moW + 7, t), up = mix(q.baY - 2.6, q.muY - 1, ease(0.25, 1.05, t)), low = mix(q.muY + q.liU * 0.62, q.muY - 6.5, ease(0.45, 1, t)), h = thick * Math.sin((0.2 + 0.74 * t) * Math.PI) * (i === n ? 0.3 : 1);
      for (let r = 0; r < 4; r++) { const v = r / 3, y = mix(up, low, v); p[0] = x; p[1] = y; p[2] = q.muZ; let z = 120; for (let e = 0; e < 14; e++) { const d = f(x, y, z); z -= d; if (Math.abs(d) < 0.05) break; } const lip = q.pout * 0.5 * (1 - t) * (r > 1 ? 1 : 0.4), j = k.vert(x, y - (r === 3 ? 0.8 : 0), z + (r === 0 || r === 3 ? -0.8 : r === 1 ? h * 0.72 : h) + lip, t * 0.1, v * 0.05 + t * 0.4); rows[r].push(j);
        const c = s > 0 ? B.cornL : B.cornR, w = ease(0.3, 1, t) * 0.7; k.pull(j, c, w); k.pull(j, B.lipU, (1 - w) * 0.7); k.pull(j, B.head, (1 - w) * 0.3); k.paint(j, blend(tint(job.color, (i & 1 ? 0.84 : 1.05)), r === 3 ? dark : lit, r === 3 ? 0.5 : 0.16)); }
    }
    for (let r = 0; r < 3; r++) k.band(rows[r], rows[r + 1], false, s > 0);
  }
}

function blob(k: Clay, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, seg: number, rows: number, bone: (j: number) => void, shape: (a: number, e: number) => [number, RGB]) {
  const rings: number[][] = [];
  for (let r = 1; r < rows; r++) { const e = -Math.PI / 2 + Math.PI * r / rows; rings.push(Array.from({ length: seg }, (_, i) => { const a = i / seg * TAU, [m, c] = shape(a, e), j = k.vert(cx + rx * m * Math.cos(e) * Math.sin(a), cy + ry * m * Math.sin(e), cz + rz * m * Math.cos(e) * Math.cos(a), r * 0.02, i / seg); k.paint(j, c); bone(j); return j; })); }
  for (let r = 0; r + 1 < rings.length; r++) k.band(rings[r], rings[r + 1], true);
  bone(k.cap(rings[0], cx, cy - ry, cz, true)); bone(k.cap(rings[rings.length - 1], cx, cy + ry, cz));
}
function bun(k: Clay, S: Scalp, q: Face, job: HairJob, dark: RGB, lit: RGB) {
  const p = [0, 0, 0], high = job.hat ? -14 : job.rnd(7) < 0.5 ? 34 : 6, r = (job.hat ? 23 : 29) * (0.9 + 0.2 * job.rnd(8)) * (job.age < 14 ? 0.8 : 1);
  S.at(180, high, 6, p); k.brush(job.color, M.cloth);
  const seg = job.near ? 14 : 7;
  blob(k, 0, p[1] + (high > 20 ? r * 0.3 : -2), p[2] - r * 0.62, r, r * 0.86, r * 0.84, seg, job.near ? 8 : 4, j => k.pull(j, B.head, 1), (a, e) => { const w = Math.sin(a * 2 + e * 3.2); return [1 + 0.07 * w, blend(tint(job.color, 0.86 + 0.2 * (w * 0.5 + 0.5)), lit, 0.2 * bump(e, 0.7, 0.7))]; });
  void q; void dark;
}
function puff(k: Clay, S: Scalp, job: HairJob, dark: RGB) {
  const p = [0, 0, 0], r = 25;
  for (const s of [1, -1]) {
    S.at(s * 92, 43, 4, p); const l = Math.hypot(p[0], p[1] - S.cy, p[2]), dx = p[0] / l, dy = (p[1] - S.cy) / l, dz = p[2] / l;
    k.brush(job.color, M.cloth);
    blob(k, p[0] + dx * r * 0.84, p[1] + dy * r * 0.8 + 2, p[2] + dz * r - 3, r, r * 0.96, r, job.near ? 13 : 6, job.near ? 8 : 4, j => { k.pull(j, B.head, 1); }, (a, e) => { const w = Math.sin(a * 4 + Math.sin(e * 4) * 2) * Math.cos(e * 5); return [1 + 0.07 * w, blend(tint(job.color, 0.9 + 0.2 * w), dark, 0.1)]; });
    // A ribbon where it is gathered.
    k.brush(job.tie, M.cloth); const u = Math.hypot(dx, dy), ax = [dy / u, -dx / u, 0], bx = [dx * dz / u, dy * dz / u, -u], rows = [0, 1, 2].map(m => Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, w = m === 1 ? 12.5 : 10.5, t = -3 + m * 4; const j = k.vert(p[0] + dx * t + (ax[0] * Math.cos(a) + bx[0] * Math.sin(a)) * w, p[1] + dy * t + (ax[1] * Math.cos(a) + bx[1] * Math.sin(a)) * w, p[2] + dz * t + (ax[2] * Math.cos(a) + bx[2] * Math.sin(a)) * w); k.pull(j, B.head, 1); return j; }));
    k.band(rows[0], rows[1], true); k.band(rows[1], rows[2], true);
  }
}
function braid(k: Clay, S: Scalp, job: HairJob, dark: RGB, lit: RGB) {
  // Three strands read as two rows of leaning lobes. It starts at the nape and comes to rest between the shoulder blades.
  const p = [0, 0, 0], n = job.near ? 8 : 4, seg = job.near ? 8 : 5, long = 205 * (job.age < 14 ? 0.7 : 1); S.at(180, -34, 5, p);
  for (let i = 0; i < n; i++) {
    const t = i / n, len = long / n, z = p[2] - 8 - 17 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5), w = mix(19, 11, t) * (job.age < 14 ? 0.8 : 1);
    for (const s of [1, -1]) {
      const y = p[1] - 2 - t * long - (s > 0 ? 0 : len * 0.5), first = k.n;
      k.brush(job.color, M.cloth);
      blob(k, s * w * 0.4, y, z, w * 0.8, len * 0.78, w * 0.66, seg, job.near ? 6 : 3, j => { k.p[j * 3] -= s * (k.p[j * 3 + 1] - y) * -0.34; const b = ease(-60, -170, k.p[j * 3 + 1]), h = ease(-20, -70, k.p[j * 3 + 1]); k.pull(j, B.head, 1 - h); k.pull(j, B.tail, h * (1 - b)); k.pull(j, B.tail2, h * b); }, (a, e) => [1, blend(tint(job.color, 0.72 + 0.4 * Math.max(0, Math.cos(e - 0.5)) * (0.9 + 0.1 * job.rnd(i * 2 + s))), lit, 0.2 * Math.max(0, -Math.cos(a)) * Math.max(0, Math.cos(e)))]); void first;
    }
  }
  const y = p[1] - long - 2, z = p[2] - 25; k.brush(job.tie, M.cloth); blob(k, 0, y, z, 8.5, 5.5, 8.5, 8, 4, j => k.pull(j, B.tail2, 1), () => [1, job.tie]);
  k.brush(dark, M.cloth); blob(k, 0, y - 17, z, 8, 17, 6.5, 7, 4, j => k.pull(j, B.tail2, 1), (_a, e) => [e < 0 ? 0.8 : 1, job.color]);
}
function locs(k: Clay, S: Scalp, q: Face, job: HairJob, dark: RGB, hat: Look['hat']) {
  // Each one grows out of the scalp, lies along the skull as far as the widest part of it, and falls from there.
  const N = job.near, p = [0, 0, 0], count = N ? 26 : 10, seg = N ? 5 : 3, on = N ? 3 : 1, off = N ? 4 : 2, long = job.fem ? 165 : 92, tied = job.rnd(11) < 0.5, path: number[][] = Array.from({ length: on + off + 1 }, () => [0, 0, 0]), last = on + off;
  for (let i = 0; i < count; i++) {
    const outer = i % 2 === 0, az = 44 + 272 * (i + 0.5) / count + (job.rnd(20 + i) - 0.5) * 8, h = az > 180 ? 360 - az : az, L = long * (0.8 + 0.34 * job.rnd(60 + i)) * (h < 75 ? 0.74 : 1), r = (6.5 + 1.5 * job.rnd(90 + i)) * (N ? 1 : 1.7), a = az * RAD, under = (d: number) => Math.atan2(hatRim(hat, h) + d - S.cy, 94) / RAD, e0 = hat ? under(6) : outer ? 60 : 30, e1 = hat ? under(outer ? -14 : -18) : h < 80 ? 8 : -4, tint_ = 0.86 + 0.42 * job.rnd(40 + i);
    for (let m = 0; m <= on; m++) { const t = m / on; S.at(az + 5 * Math.sin(i * 2.4) * t, mix(e0, e1, t), m === 0 ? hat ? -7 : -4 : (outer ? 10.5 : 6) * (hat ? [0, 0.1, 0.62, 1][m] ?? 1 : 1) + 1.5 * Math.sin(t * Math.PI), p); path[m][0] = p[0]; path[m][1] = p[1]; path[m][2] = p[2]; }
    const [x1, y1, z1] = path[on], R1 = Math.hypot(x1, z1 - S.cz), want = Math.max(R1, q.skW + 13 + (outer ? 6 : 0));
    for (let m = 1; m <= off; m++) {
      const t = m / off, y = y1 - L * t, R = mix(R1, want, Math.min(1, t * 2)), o = path[on + m], g = tied || h > 95 ? ease(-30, -130, y) : 0; o[0] = x1 / R1 * R * (1 - 0.34 * g) + 3.4 * Math.sin(t * 5 + i * 1.7) * t; o[1] = y; const z = S.cz + (z1 - S.cz) / R1 * R; o[2] = mix(z, Math.min(z, -66 - 0.1 * Math.max(0, -y - 90)), g) + 3 * Math.cos(t * 4.3 + i * 2.1) * t;
    }
    k.brush(tint(job.color, tint_, tint_ * 0.97, tint_ * 0.93), M.rope); const rings: number[][] = [];
    for (let m = 0; m <= last; m++) {
      const c = path[m], u = path[Math.max(0, m - 1)], d = path[Math.min(last, m + 1)]; let tx = d[0] - u[0], ty = d[1] - u[1], tz = d[2] - u[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl; const ox = c[0], oy = Math.max(0, c[1] - S.cy), oz = c[2] - S.cz;
      let sx = ty * oz - tz * oy, sy = tz * ox - tx * oz, sz = tx * oy - ty * ox; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl; const nx = sy * tz - sz * ty, ny = sz * tx - sx * tz, nz = sx * ty - sy * tx, w = r * (m === 0 ? 0.6 : m === last ? 0.6 : 0.94 + 0.12 * job.rnd(120 + i * 9 + m) - 0.1 * m / last);
      rings.push(Array.from({ length: seg }, (_, e) => { const b = (e + 0.5) / seg * TAU, C = Math.cos(b) * w, s = Math.sin(b) * w, j = k.vert(c[0] + sx * C + nx * s, c[1] + sy * C + ny * s, c[2] + sz * C + nz * s, m * 0.34, e / seg * 0.12); hang(k, j, c[1], c[2], true); k.scale(j, mix(0.8, 1.14, (m / last) ** 0.7) * (s > 0 ? 1.06 : 0.8)); if (s < 0) k.ao[j] = 0.6; return j; }));
    }
    for (let m = 0; m < last; m++) k.band(rings[m], rings[m + 1], true, true); const c = path[last], j = k.cap(rings[last], c[0], c[1] - 4.5, c[2], true); hang(k, j, c[1] - 4, c[2], true);
  }
  void dark;
}

function farBeard(k: Clay, head: Head, job: HairJob) {
  for (let j = head.from; j < head.to; j++) { const y = k.p[j * 3 + 1], z = k.p[j * 3 + 2], q = head.q, x = Math.abs(k.p[j * 3]); if (z < 5 || y > q.muY + 14 || y < q.chY - 30) continue; if (job.beard === 'moustache' && (y < q.muY + 2 || x > 32)) continue; if (job.beard === 'goatee' && x > 26) continue; k.paint(j, tint(job.color, 0.95)); k.p[j * 3 + 2] += 5; }
}
/** Beards grow from the face itself: the same net, lifted, and cut along the very line where the hair stops. */
function beard(k: Clay, head: Head, job: HairJob, dark: RGB, lit: RGB) {
  const m = mask(), q = head.q, n = m.n, kind = job.beard, map = new Int32Array(n).fill(-1), F = head.from, nor = new Float64Array(n * 3), /** millimetres inside the line, less than nothing outside it */ within = new Float32Array(n).fill(-9);
  for (let i = 0; i < m.tris.length; i += 3) { const a = (F + m.tris[i]) * 3, b = (F + m.tris[i + 1]) * 3, c = (F + m.tris[i + 2]) * 3, p = k.p, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let e = 0; e < 3; e++) { const o = m.tris[i + e] * 3; nor[o] += x; nor[o + 1] += y; nor[o + 2] += z; } }
  for (let i = 0; i < n; i++) {
    const o = (F + i) * 3, x = k.p[o], y = k.p[o + 1], z = k.p[o + 2], a = Math.abs(x), l = m.loop[i], lips = m.kind[i] === 'mouth';
    if (m.kind[i] === 'eye') continue; if (lips && l < 2) { within[i] = -1.4; continue; } if (m.kind[i] === 'nose' && y > q.baY - 2.4) { within[i] = -2; continue; }
    // The cheek line: from the sideburn, down in a curve to the corner of the mouth.
    const cheek = mix(q.muY + 13, -5, clamp((62 - z) / 62) ** 1.3), full = Math.min(cheek - y, z + 8), tash = Math.min(q.moW + 8 - a, q.baY - 2 - y, y - q.muY + 6, z - 50), under = Math.min(q.muY - 12 - y, z - 30), chin = z > 30 ? Math.min(23 - Math.hypot(a * 0.96, y - q.chY + 3), q.muY - y) : -9, strip = Math.min(q.muY - y, y - q.chY + 4, q.moW + 7 - a, a - q.moW + 8);
    let d = kind === 'goatee' ? Math.max(chin, strip) : Math.max(full, tash, under); if (lips && l === 2) d = m.step[i] <= 5 ? Math.min(d, 2.5) : -1.5; within[i] = clamp(d, -20, 40);
  }
  k.brush(job.color, M.cloth);
  const T = kind === 'full' ? 9 + 5.5 * job.rnd(31) : kind === 'goatee' ? 7.5 : 7, unit = (i: number) => Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1;
  // How far each corner is lifted. Hair fills a dimple in the chin and does not follow it down, so the lift is eased out among neighbours.
  const lift = new Float32Array(n * 3); for (let i = 0; i < n; i++) if (within[i] > 0) { const l = unit(i), g = 1 - (1 - clamp(within[i] / 13)) ** 2, h = T * g * (0.88 + 0.26 * job.rnd(400 + i)) * (m.kind[i] === 'edge' ? 0.6 : 1), o = (F + i) * 3; for (let e = 0; e < 3; e++) lift[i * 3 + e] = k.p[o + e] + nor[i * 3 + e] / l * h; lift[i * 3 + 1] -= g * mix(0.8, T * 0.55, ease(q.muY - 4, q.muY - 14, k.p[o + 1])); }
  const sum = new Float32Array(n * 4); for (let pass = 0; pass < 3; pass++) {
    sum.fill(0); for (let i = 0; i < m.tris.length; i++) { const a = m.tris[i], b = m.tris[i % 3 === 2 ? i - 2 : i + 1]; if (within[a] <= 0 || within[b] <= 0) continue; for (const [u, w] of [[a, b], [b, a]]) { for (let e = 0; e < 3; e++) sum[u * 4 + e] += lift[w * 3 + e]; sum[u * 4 + 3]++; } }
    for (let i = 0; i < n; i++) if (sum[i * 4 + 3] > 2) { const f = 0.55 * clamp((within[i] - 3) / 8), l = unit(i), o = (F + i) * 3; let high = 0; for (let e = 0; e < 3; e++) { lift[i * 3 + e] = mix(lift[i * 3 + e], sum[i * 4 + e] / sum[i * 4 + 3], f); high += (lift[i * 3 + e] - k.p[o + e]) * nor[i * 3 + e] / l; } const need = 0.5 * T * clamp(within[i] / 13) - high; if (need > 0) for (let e = 0; e < 3; e++) lift[i * 3 + e] += nor[i * 3 + e] / l * need; }
  }
  const use = (i: number) => {
    if (map[i] >= 0) return map[i];
    const o = (F + i) * 3, j = k.vert(lift[i * 3], lift[i * 3 + 1], lift[i * 3 + 2], k.p[o + 1] * 0.004, k.p[o] * 0.03);
    for (let e = 0; e < 4; e++) { k.bi[j * 4 + e] = k.bi[(F + i) * 4 + e]; k.bw[j * 4 + e] = k.bw[(F + i) * 4 + e]; }
    k.paint(j, blend(tint(blend(job.color, lit, 0.25 * job.rnd(500 + i)), 0.82 + 0.3 * job.rnd(600 + i)), dark, 0.12));
    return map[i] = j;
  };
  // Where an edge of the net crosses the line, the hair comes out of the skin there, thinly.
  const met = new Map<number, number>(), meet = (a: number, b: number) => {
    const key = a < b ? a * n + b : b * n + a, had = met.get(key); if (had !== undefined) return had; const t = within[a] / (within[a] - within[b]), A = (F + a) * 3, C = (F + b) * 3, la = unit(a), lb = unit(b), at = (e: number) => mix(k.p[A + e], k.p[C + e], t) + 0.25 * mix(nor[a * 3 + e] / la, nor[b * 3 + e] / lb, t);
    const j = k.vert(at(0), at(1), at(2), at(1) * 0.004, at(0) * 0.03); for (let e = 0; e < 4; e++) { k.pull(j, k.bi[(F + a) * 4 + e], k.bw[(F + a) * 4 + e] * (1 - t)); k.pull(j, k.bi[(F + b) * 4 + e], k.bw[(F + b) * 4 + e] * t); }
    k.paint(j, blend(job.color, job.skin, 0.42)); met.set(key, j); return j;
  };
  for (let i = 0; i < m.tris.length; i += 3) {
    const v = [m.tris[i], m.tris[i + 1], m.tris[i + 2]], up = v.map(j => within[j] > 0), c = +up[0] + +up[1] + +up[2]; if (!c) continue; if (c === 3) { k.tri(use(v[0]), use(v[1]), use(v[2])); continue; }
    const s = c === 1 ? up.indexOf(true) : up.indexOf(false), a = v[s], b = v[(s + 1) % 3], d = v[(s + 2) % 3]; if (c === 1) k.tri(use(a), meet(a, b), meet(a, d)); else { const x = meet(b, a), y = meet(d, a); k.tri(x, use(b), use(d)); k.tri(x, use(d), y); }
  }
  // A shadow of what was shaved this morning, just outside it.
  for (let i = 0; i < n; i++) if (within[i] <= 0 && within[i] > -9 && m.kind[i] === 'skin') k.wash(F + i, blend(job.color, job.skin, 0.4), 0.3 * (1 + within[i] / 9));
}
