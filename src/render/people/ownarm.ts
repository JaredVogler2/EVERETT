// Your own arm, seen from your own eyes. It is the same body as the figure
// across the street, but modelled to be read at forty centimetres: three real
// joints in every finger, nails, a wrist that creases, and the end of whatever
// sleeve this person put on this morning. Plain arrays, no three.js.
//
// The hand lies palm down with its wrist at the origin: fingers along -Z, back
// up along +Y, thumb towards the middle. The arm runs back along +Z.
import type { Look } from '../../core/cast.ts';
import { M } from '../kit.ts';
import { blend, bump, clamp, Clay, ease, luma, mix, rgb, tint, type Lump, type RGB } from './clay.ts';
import { bodyOf } from './body.ts';
import { plainFace, recut } from './face.ts';
import { FINGERS, handJoint, handShape, sculptHand, THUMB, type HandShape } from './hand.ts';
import { whoIs } from './who.ts';

/** Skin as pigment: a little deeper and redder than the swatch, so that full sun does not bleach it. */
const flesh = (hex: number): RGB => { const c = rgb(hex), l = luma(c); return tint(blend(c, [l * 1.05, l * 0.97, l * 1.0], mix(0.30, 0.02, clamp(l * 1.5))), mix(0.98, 0.93, l), mix(0.97, 0.855, l), mix(1.02, 0.83, l)); };
/** Cloth, a little off its darkest and its brightest. */
const hue = (hex: number): RGB => { const c: RGB = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; return [mix(0.035, 0.93, c[0]), mix(0.035, 0.92, c[1]), mix(0.038, 0.9, c[2])]; };
/** Joints of one arm. A half joint turns half way, as in the figures. */
export const OWN = { up: 0, elb: 1, f0: 2, f1: 3, f2: 4, f3: 5, wr: 6, hand: 7, t1: 8, t1h: 9, t2: 10, t2h: 11, t3: 12 } as const;
/** First of a finger's six: half, bone, half, bone, half, bone. */
export const ownFinger = (f: number) => 13 + f * 6;
/** The last one is the shoulder itself. It stays on the body however far the hand has been sent, so a sleeve never comes to an end in the air. */
export const OWN_BACK = 37, OWN_BONES = 38;

export interface OwnArm {
  lump: Lump; /** Rest place of every joint, metres. */ joints: Float32Array; s: 1 | -1; shape: HandShape;
  /** Metres. */ upper: number; fore: number;
  /** From the eyes to this shoulder: right, up, back. */ shoulder: [number, number, number];
  /** 1 for a grown man's hand. */ size: number;
}

const RAD = Math.PI / 180, TAU = Math.PI * 2;
interface Row { z: number; /** clear of the arm */ off: number; c: RGB; ao?: number; mat?: number; /** 0 none .. 1 full folds */ fold?: number; /** per column */ dye?: (j: number, tau: number) => void }

export function sculptArm(look: Look, age: number, side: 0 | 1, seed = 1): OwnArm {
  const s = side ? -1 : 1, who = whoIs(look, age, seed), kid = clamp((12 - age) / 6), old = clamp((age - 46) / 38), q = recut(plainFace(age, who.fem, look.build, who.round), who.face, 1 - 0.4 * kid);
  const b = bodyOf({ h: look.h, build: look.build, age, fem: who.fem, round: who.round, sole: 0, crown: q.skY + q.skH, chin: q.chY - q.chR, neck: q.neR }), shape = handShape(b.hand, age, who.fem, look.build, who.round), K = b.hand / 190, F = b.fore, U = b.upper, k = new Clay();
  const skin = flesh(look.skin), warm = blend(tint(skin, 1.05, 0.74, 0.66), skin, 0.1), rnd = (n: number) => who.rnd(1000 + n), J = new Float64Array(OWN_BONES * 3);

  // ---- joints
  const at = (bone: number, a: number, c: number, n: number) => { J[bone * 3] = s * c; J[bone * 3 + 1] = n; J[bone * 3 + 2] = -a; };
  for (const e of [OWN.up, OWN.elb, OWN.f0, OWN.f1, OWN.f2, OWN.f3]) at(e, -F, 0, 0);
  at(OWN_BACK, -(F + U), 0, 0); at(OWN.t1, ...handJoint(shape, 0, 0)); at(OWN.t1h, ...handJoint(shape, 0, 1)); at(OWN.t2, ...handJoint(shape, 0, 1)); at(OWN.t2h, ...handJoint(shape, 0, 2)); at(OWN.t3, ...handJoint(shape, 0, 2));
  for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) { const p = handJoint(shape, f + 1, i); at(ownFinger(f) + i * 2, ...p); at(ownFinger(f) + i * 2 + 1, ...p); }

  // ---- what each bit of skin answers to
  /** Passing a joint: how much is still before it, in its fold, and beyond. */
  const H = [0, 0, 0], past = (x: number, d: number, w: number) => { const u = clamp((x - d + w) / (2 * w)); H[0] = Math.max(0, 1 - 2 * u); H[1] = 1 - Math.abs(2 * u - 1); H[2] = Math.max(0, 2 * u - 1); };
  const finger = (j: number, f: number, x: number, share: number) => { // f 0..3
    const [l1, l2] = FINGERS[f + 1].l, B = ownFinger(f); past(x, 0, 12); k.pull(j, OWN.hand, H[0] * share); k.pull(j, B, H[1] * share); let on = H[2] * share;
    past(x, l1, 8); k.pull(j, B + 1, on * H[0]); k.pull(j, B + 2, on * H[1]); on *= H[2]; past(x, l1 + l2, 6.5); k.pull(j, B + 3, on * H[0]); k.pull(j, B + 4, on * H[1]); k.pull(j, B + 5, on * H[2]);
  };
  const T = THUMB.p, L1 = Math.hypot(T[1][0] - T[0][0], T[1][1] - T[0][1], T[1][2] - T[0][2]), L2 = Math.hypot(T[2][0] - T[1][0], T[2][1] - T[1][1], T[2][2] - T[1][2]);
  /** The arm behind the wrist, z millimetres back. cloth does not give at the wrist. */
  const along = (j: number, z: number, cloth: boolean) => {
    const w = 15 * K; if (z < w && !cloth) { past(z, 0, w); k.pull(j, OWN.hand, H[0]); k.pull(j, OWN.wr, H[1]); k.pull(j, OWN.f3, H[2]); return; }
    const e = 46 * b.h / 1750; if (z > F - e) { past(z, F, e); k.pull(j, OWN.f0, H[0]); k.pull(j, OWN.elb, H[1]); k.pull(j, OWN.up, H[2]); return; }
    const u = clamp(1 - (z - F * 0.08) / (F * 0.80)) * 3, i = Math.min(2, Math.floor(u)); k.pull(j, OWN.f0 + i, 1 - (u - i)); k.pull(j, OWN.f0 + i + 1, u - i);
  };
  const made = sculptHand(k, { seg: 16, s, shape, skin, wrist: [7, 16, 28, 40], place: (a, c, n, o) => { o[0] = s * c; o[1] = n; o[2] = -a; }, bind: (j, part, x, a, c, n) => {
    x /= K; const A = a / K, C = c / (K * shape.wide);
    if (part === 5) { const t = ease(2, 30, x); k.pull(j, OWN.hand, 1 - t); past(x, L1, 9); k.pull(j, OWN.t1, t * H[0]); k.pull(j, OWN.t1h, t * H[1]); const on = t * H[2]; past(x, L1 + L2, 7); k.pull(j, OWN.t2, on * H[0]); k.pull(j, OWN.t2h, on * H[1]); k.pull(j, OWN.t3, on * H[2]); return; }
    if (part) { // the web between two fingers belongs to both, and a little to the palm
      const P = FINGERS[part], d = C - P.c - Math.sin(P.spread * RAD) * x, g = d > 0 ? part - 1 : part + 1, far = x < P.l[0] * 0.5 && g >= 1 && g <= 4 ? ease(P.r[0] * 0.86, P.r[0] * 1.12, Math.abs(d)) : 0;
      if (far > 0) { const hold = 0.3 * far; k.pull(j, OWN.hand, hold); for (const [e, w] of [[part - 1, 1 - far / 2], [g - 1, far / 2]] as const) { const B = ownFinger(e); k.pull(j, B, w * (1 - hold) * 0.5 * far); k.pull(j, B + 1, w * (1 - hold) * (1 - 0.5 * far)); } } else finger(j, part - 1, x, 1); return;
    }
    if (A < 16) { along(j, -a, false); return; }
    let f = 1; while (f < 4 && C < (FINGERS[f].c + FINGERS[f + 1].c) / 2) f++; const ball = n < 0 ? 0.5 * Math.exp(-(((A - 36) / 24) ** 2) - ((C - 27) / 15) ** 2) : 0.16 * Math.exp(-(((A - 40) / 24) ** 2) - ((C - 32) / 10) ** 2); k.pull(j, OWN.t1, ball);
    const nb = C > FINGERS[f].c ? Math.max(1, f - 1) : Math.min(4, f + 1), gap = Math.abs(FINGERS[nb].c - FINGERS[f].c) || 1, w = nb === f ? 0 : clamp(Math.abs(C - FINGERS[f].c) / gap, 0, 0.5); for (const [e, y] of [[f, 1 - w], [nb, w]] as const) finger(j, e - 1, A - FINGERS[e].a, y * (1 - ball));
  } });

  // ---- how thick the arm is, bare
  const girth = (z: number) => { const t = z / F; return t < 0.7 ? mix(b.rWri, b.rFore, ease(0, 0.7, t)) : t < 1 ? mix(b.rFore, b.rElb * 1.04, ease(0.7, 1, t)) : mix(b.rElb * 1.04, b.rArm * 1.04, ease(1, 1 + 0.6 * U / F, t)); };
  const wideAt = (z: number) => mix(28.4 * K * shape.wide, girth(z) * 1.03, ease(0, F * 0.42, z)), deepAt = (z: number) => mix(16.4 * K * mix(1, shape.fat, 0.5), girth(z) * 0.97, ease(0, F * 0.5, z));

  // ---- cloth
  const h = b.h, u = h / 1750, C = { top: hue(look.topC), under: hue(look.underC ?? 0xd9d2c2) }, dark = (c: RGB, n = 0.7): RGB => tint(c, n, n, n * 1.02), top = look.top;
  const f1 = rnd(301) * 6, f2 = rnd(302) * 6, f3 = rnd(303) * 6, limp = 1 + 0.5 * old;
  /** Where the cloth is pushed up into folds: slanting round the arm, more of them towards the elbow. */
  const folds = (z: number, tau: number) => { const v = z / F; return (Math.sin(tau * 2 + v * 11 + f1) * 0.5 + Math.sin(tau - v * 23 + f2) * 0.42 + Math.sin(tau * 3 + v * 15 + f3) * 0.28) * (0.65 + 0.9 * bump(v, 1, 0.34) + 0.35 * bump(v, 0.32, 0.2)) * limp; };
  const even = (n: number, at?: number): number[] => { const t = Array.from({ length: n }, (_, i) => i / n * TAU); if (at !== undefined) { t.push(at - 0.016, at + 0.016); t.sort((a, c) => a - c); } return t; };
  /** Sweep a profile round the arm. The rows are given in the order a finger would trace them, from up inside the cuff, round its edge, and away towards the shoulder. */
  const sweep = (rows: Row[], taus: number[]): number[][] => {
    const out = rows.map(r => { k.brush(r.c, r.mat ?? M.cloth); const w = wideAt(Math.max(0, r.z)) + r.off, d = deepAt(Math.max(0, r.z)) + r.off * 1.04; return taus.map(tau => { const g = r.fold ? r.fold * folds(r.z, tau) * 3.1 * u : 0, x = s * Math.sin(tau) * (w + g), y = Math.cos(tau) * (d + g), j = k.vert(x, y, r.z, tau * w / 1000, r.z / 1000); k.ao[j] = clamp((r.ao ?? 1) * (r.fold ? 1 + 0.075 * Math.min(0, g / u) : 1), 0.2, 1); r.dye?.(j, tau); along(j, r.z, true); return j; }); });
    for (let i = 0; i + 1 < out.length; i++) k.band(out[i], out[i + 1], true, s > 0); return out;
  };
  /** The last of a sleeve, out of sight behind you. */
  const close = (ring: number[], c: RGB) => {
    k.brush(c, M.cloth); const far = ring.map(i => { const j = k.vert(k.p[i * 3], k.p[i * 3 + 1], F + U, 0, (F + U) / 1000); k.ao[j] = 0.7; k.pull(j, OWN_BACK, 1); return j; });
    k.band(ring, far, true, s > 0); const m = k.cap(far, 0, 0, F + U + 14, s < 0); k.ao[m] = 0.4; k.pull(m, OWN_BACK, 1);
  };
  const button = (z: number, tau: number, off: number, r: number, c: RGB, mat: number = M.paint) => {
    const w = wideAt(z) + off, d = deepAt(z) + off * 1.04, cx = s * Math.sin(tau) * w, cy = Math.cos(tau) * d; let nx = s * Math.sin(tau) / w, ny = Math.cos(tau) / d; const l = Math.hypot(nx, ny); nx /= l; ny /= l; const tx = -ny, ty = nx, n = 9, ring = (rr: number, up: number, col: RGB, ao: number) => { k.brush(col, mat); return Array.from({ length: n }, (_, i) => { const e = i / n * TAU, a = Math.cos(e) * rr, zz = Math.sin(e) * rr, j = k.vert(cx + tx * a + nx * up, cy + ty * a + ny * up, z + zz, a / 1000, zz / 1000); k.ao[j] = ao; along(j, z, true); return j; }); };
    const rs = [ring(r, -0.6, tint(c, 0.7), 0.6), ring(r, 1.5, c, 1), ring(r * 0.72, 1.9, tint(c, 1.08), 1), ring(r * 0.62, 1.3, tint(c, 0.86), 0.9), ring(r * 0.2, 1.3, tint(c, 0.5), 0.8)]; for (let i = 0; i + 1 < rs.length; i++) k.band(rs[i], rs[i + 1], true, false); const m = k.cap(rs[4], cx + nx * 1.2, cy + ny * 1.2, z, false); along(m, z, true); k.paint(m, tint(c, 0.45));
  };
  const seamAt = 5.36, buttonAt = 5.02; // under the outside of the wrist, where a cuff does up
  const up = (from: number, off: (z: number) => number, c: RGB, o: { fold?: number; dye?: (j: number, tau: number, z: number) => void; n?: number } = {}): Row[] => { const n = o.n ?? 8, end = F + U * 0.86; return [...Array.from({ length: n }, (_, i) => mix(from, F - 34 * u, i / (n - 1))), F - 8 * u, F + 26 * u, F + 62 * u, end].map(z => ({ z, off: off(z), c, fold: (o.fold ?? 1) * ease(from - 10, from + 34 * u, z), dye: o.dye && ((j: number, tau: number) => o.dye!(j, tau, z)) })); };
  /** A shirt cuff: lining, edge, two rows of stitches, the lap and its button; then the sleeve gathered into it. */
  const shirt = (c: RGB, o: { bare?: boolean; z0?: number; dye?: (j: number, tau: number, z: number) => void } = {}) => {
    const z0 = o.z0 ?? 6 * K, len = 52 * u, o1 = 7.4 * u + 1.2, stitch = tint(c, luma(c) > 0.5 ? 0.74 : 1.36), lap = (j: number, tau: number) => { const d = tau - seamAt; if (Math.abs(d) < 0.02) { k.scale(j, d > 0 ? 0.62 : 1.05); if (d < 0) { const l = Math.hypot(k.p[j * 3], k.p[j * 3 + 1]); k.p[j * 3] *= 1 + 1.7 / l; k.p[j * 3 + 1] *= 1 + 1.7 / l; } } o.dye?.(j, tau, k.p[j * 3 + 2]); }, R = (z: number, off: number, col: RGB, ao = 1, dye: ((j: number, tau: number) => void) | undefined = lap): Row => ({ z: z0 + z, off, c: col, ao, dye });
    const rows = [R(36 * u, o1 - 4, dark(c, 0.8), 0.24, undefined), R(4, o1 - 1.4, dark(c, 0.92), 0.5, undefined), R(0.2, o1 - 0.9, c, 0.85), R(0, o1 + 0.5, tint(c, 1.05), 1), R(0.9, o1 + 1.5, tint(c, 1.04)), R(4.4, o1 + 1.9, c), R(5, o1 + 1.5, stitch), R(5.7, o1 + 1.5, stitch), R(6.3, o1 + 1.9, c), R(len * 0.55, o1 + 2.6, c), R(len - 5.8, o1 + 2.6, c), R(len - 5.2, o1 + 2.2, stitch), R(len - 4.5, o1 + 2.2, stitch), R(len - 3.9, o1 + 2.6, c), R(len, o1 + 2.3, tint(c, 1.03)), R(len + 0.5, o1 + 0.6, c, 0.5)];
    if (o.bare) { sweep(rows, even(18, seamAt)); button(z0 + len * 0.42, buttonAt, o1 + 2.4, 5.2 * u, blend(c, [0.93, 0.9, 0.84], 0.55)); return; }
    // Little pleats where the sleeve is let into the cuff; they lose themselves in the folds.
    const slit = (j: number, tau: number, z: number) => { const d = tau - seamAt, e = ease(z0 + len + 78 * u, z0 + len + 66 * u, z); if (Math.abs(d) < 0.02) k.scale(j, mix(1, d > 0 ? 0.66 : 1.05, e)); const p = bump(z, z0 + len + 6, 30 * u) * Math.sin(tau * 9 + f1); k.ao[j] *= 1 - 0.13 * Math.max(0, -p); const l = Math.hypot(k.p[j * 3], k.p[j * 3 + 1]), g = 1 + 1.5 * u * p / l; k.p[j * 3] *= g; k.p[j * 3 + 1] *= g; o.dye?.(j, tau, z); };
    const body = up(z0 + len + 3, z => u * (9.5 + 7.5 * ease(z0 + len, z0 + len + 46 * u, z) - 2.5 * ease(F * 0.6, F, z)) + 1.4, c, { dye: slit, n: 8 }), last = sweep([...rows, ...body], even(20, seamAt)); close(last[last.length - 1], c); button(z0 + len * 0.42, buttonAt, o1 + 2.4, 5.2 * u, blend(c, [0.93, 0.9, 0.84], 0.55));
  };
  /** A cuff rolled up to the elbow: turned twice, the inside showing. */
  const rolled = (c: RGB, dye?: (j: number, tau: number, z: number) => void) => {
    const z0 = F * 0.80, w = 34 * u, wrong = blend(c, [0.9, 0.87, 0.8], 0.14), R = (z: number, off: number, col: RGB, ao = 1, fold = 0.35): Row => ({ z: z0 + z, off: off * u, c: col, ao, fold, dye: dye && ((j, tau) => dye(j, tau, z0 + z)) });
    const rows = [R(30 * u, 3, dark(c, 0.8), 0.3), R(5, 4.5, dark(c), 0.5), R(0.8, 6, wrong, 0.9), R(0, 9, wrong), R(1.6, 12, wrong), R(w * 0.5, 13.4, wrong, 1, 0.7), R(w - 1.5, 13, wrong, 1, 0.8), R(w, 11.6, wrong, 0.8, 0.8), R(w + 0.6, 10, wrong, 0.55, 0.8), R(w + 2.5, 14.4, c, 1, 0.9), R(w * 1.5, 16, c, 1, 1), R(w * 2.1, 15, c, 1, 1), R(w * 2.1 + 1, 11.5, c, 0.6, 1)];
    const body: Row[] = [F + 34 * u, F + 70 * u, F + U * 0.55, F + U * 0.88].map((z, i) => ({ z, off: (i ? 13 : 13) * u, c, fold: 1, dye: dye && ((j: number, tau: number) => dye(j, tau, z)) })); const last = sweep([...rows, ...body], even(20)); close(last[last.length - 1], c);
  };
  /** Knitted: ribs that hold the wrist, and the sleeve falling soft over them. */
  const knit = (c: RGB) => {
    const z0 = 4 * K, len = 56 * u, rc = dark(c, 0.95), n = 36, R = (z: number, off: number, ao = 1): Row => ({ z: z0 + z, off: off * u + 1, c: rc, ao, dye: (j, tau) => { const e = Math.round(tau / TAU * n) % 2, l = Math.hypot(k.p[j * 3], k.p[j * 3 + 1]), g = 1 + (e ? 0.8 : -0.8) * u / l; k.p[j * 3] *= g; k.p[j * 3 + 1] *= g; k.scale(j, e ? 1.07 : 0.82); } });
    sweep([R(34 * u, 1.6, 0.25), R(5, 3.4, 0.5), R(0.6, 4.4, 0.8), R(0, 6.2), R(2, 7.8), R(len * 0.4, 7.6), R(len, 9)], even(n));
    const soft = (j: number, tau: number, z: number) => { k.scale(j, 0.975 + 0.035 * Math.sin(tau * 11)); void z; }, body = up(z0 + len + 6 * u, z => u * (15 + 3 * ease(F * 0.5, F, z)), c, { fold: 1.35, dye: soft, n: 7 }), last = sweep([{ z: z0 + len + 10 * u, off: 5 * u, c, ao: 0.4 }, { z: z0 + len - 5 * u, off: 9 * u, c, ao: 0.62 }, { z: z0 + len - 9 * u, off: 12.5 * u, c }, { z: z0 + len - 5 * u, off: 16.5 * u, c, fold: 0.4 }, ...body], even(22)); close(last[last.length - 1], c);
  };
  /** Heavy cloth over a shirt: a thick turned edge, a stitched band, buttons that do nothing. */
  const coat = (c: RGB, o: { stand: number; band: boolean; edge: number; brass?: boolean }) => {
    shirt(C.under, { bare: true, z0: 3 * K }); const z0 = 21 * K, st = o.stand * u, e = o.edge, line = tint(c, luma(c) > 0.4 ? 0.7 : 1.4), R = (z: number, off: number, ao = 1, col = c, fold = 0): Row => ({ z: z0 + z, off, c: col, ao, fold }), hem = 46 * u;
    const rows = [R(44 * u, st - 7, 0.22, dark(c, 0.55)), R(6, st - e - 1.4, 0.42, dark(c, 0.62)), R(0.8, st - e, 0.8), R(-0.4, st - e * 0.5), R(0.6, st + 0.4, 1, tint(c, 1.05)), ...(o.band ? [R(hem - 4.4, st + 2.6, 1, c, 0.2), R(hem - 3.8, st + 2.2, 1, line, 0.2), R(hem - 3, st + 2.2, 1, line, 0.2), R(hem, st + 2.8, 1, c, 0.25), R(hem + 0.8, st + 0.2, 0.62, c, 0.25)] : [R(6.4, st + 0.8, 1, c), R(7, st + 0.5, 1, line), R(7.8, st + 0.5, 1, line), R(8.6, st + 0.8, 1, c)])];
    const body = up(z0 + hem + 8, z => st + u * 2.4 * ease(F * 0.4, F * 0.8, z), c, { fold: 0.85, n: 6 }), last = sweep([...rows, ...body], even(22)); close(last[last.length - 1], c);
    if (o.band) for (let i = 0; i < 2; i++) button(z0 + 13 * u + i * 17 * u, buttonAt - 0.05, st + 1.4, 6.2 * u, o.brass ? [0.62, 0.5, 0.26] : dark(c, luma(c) > 0.35 ? 0.42 : 1.9), o.brass ? M.brass : M.paint);
  };
  /** A sleeve that stops above the elbow, or just below it. */
  const short = (c: RGB, z0: number, wide: number) => { const R = (z: number, off: number, ao = 1, col = c, fold = 0.5): Row => ({ z: z0 + z, off: off * u, c: col, ao, fold }), line = tint(c, luma(c) > 0.5 ? 0.76 : 1.3), rows = [R(26 * u, wide - 4, 0.3, dark(c, 0.8)), R(3, wide - 1.6, 0.5, dark(c)), R(0, wide, 0.95), R(1.2, wide + 1.8), R(11, wide + 2.2), R(11.7, wide + 1.8, 1, line), R(12.6, wide + 1.8, 1, line), R(13.4, wide + 2.2), R(40 * u, wide + 1.5, 1, c, 0.8), R(Math.max(52 * u, F + U * 0.88 - z0), wide, 1, c, 1)], last = sweep(rows, even(20)); close(last[last.length - 1], c); };

  // ---- skin that shows between the hand and the sleeve
  const bare = (upTo: number) => {
    const N = made.end.length, tau = made.end.map(j => Math.atan2(s * k.p[j * 3], k.p[j * 3 + 1])), base = made.end.map(j => [k.p[j * 3], k.p[j * 3 + 1]]), veins = clamp(old * 0.8 + (1 - who.fem) * 0.25 * (1 - kid));
    k.brush(skin, M.skin); const ring = (z: number, pick: (i: number) => number, n: number) => Array.from({ length: n }, (_, m) => { const i = pick(m), t = tau[i], e = ease(40 * K, 104 * K, z), v = z / F, bulge = 1 + 0.05 * bump(v, 0.72, 0.4) * Math.max(0, Math.sin(t + 0.5)) + 0.035 * bump(v, 0.6, 0.4) * Math.max(0, -Math.cos(t + 0.6)) - 0.02 * bump(v, 1, 0.14) * Math.max(0, Math.cos(t)), tip = 1 + 0.06 * bump(v, 1.02, 0.12) * Math.max(0, -Math.cos(t - 0.3)), x = mix(base[i][0] * wideAt(z) / wideAt(40 * K), s * Math.sin(t) * wideAt(z) * bulge * tip, e), y = mix(base[i][1] * deepAt(z) / deepAt(40 * K), Math.cos(t) * deepAt(z) * bulge * tip, e), j = k.vert(x, y, z, t * 0.03, z / 1000);
      along(j, z, false); k.wash(j, warm, 0.1 + 0.16 * bump(v, 1, 0.12) * Math.max(0, -Math.cos(t))); if (veins > 0.1) k.wash(j, blend(skin, [0.42, 0.44, 0.56], 0.4), veins * 0.4 * bump(Math.sin(t * 2 + v * 9 + 1), 0.95, 0.3)); k.ao[j] = 1 - 0.55 * ease(upTo - 34 * u, upTo + 4, z); return j; });
    // Half as many columns will do once the wrist is past.
    const n2 = Math.floor(N / 2), a = ring(62 * K, i => i, N), c = ring(90 * K, i => i * 2, n2); k.band(made.end, a, true, s < 0); for (let i = 0; i < n2; i++) { const e = (i + 1) % n2, p = a[i * 2], m = a[i * 2 + 1], r = a[e * 2]; if (s < 0) { k.tri(p, c[i], m); k.tri(m, c[i], c[e]); k.tri(m, c[e], r); } else { k.tri(p, m, c[i]); k.tri(m, c[e], c[i]); k.tri(m, r, c[e]); } }
    let last = c; const zs = [130, 172].map(z => z * K).filter(z => z < upTo - 12); for (const z of [...zs, ...(upTo > F ? [F - 34 * u, F - 10 * u, F + 14 * u, F + 42 * u] : []), upTo + 10 * u].filter((z, i, l) => z > (i ? l[i - 1] : 90 * K) + 4)) { const r = ring(z, i => i * 2, n2); k.band(last, r, true, s < 0); last = r; }
  };

  // ---- what they have on, by the same luck as the figure's
  const checks = () => { const c2 = blend(C.top, luma(C.top) > 0.5 ? [0.3, 0.3, 0.34] : [0.9, 0.86, 0.76], 0.3); return (j: number, tau: number, z: number) => { if (Math.round(z / F * 9) % 3 === 0 !== (Math.round(tau * 2) % 3 === 0)) k.wash(j, c2, 0.5); }; };
  switch (top) {
    case 'tee': bare(F + U * 0.36); short(C.top, F + U * 0.34, 10); break;
    case 'dress': { const half = rnd(95) < 0.5, z = half ? F + U * 0.22 : F * 0.72; bare(z + 12 * u); short(C.top, z, 11); break; }
    case 'shirt': case 'coverall': { const over = top === 'coverall', roll = rnd(88) < (over ? 0.35 : 0.5), dye = !over && rnd(89) < 0.3 ? checks() : undefined; if (roll) { bare(F * 0.8); rolled(C.top, dye); } else shirt(C.top, { dye }); break; }
    case 'vest': if (rnd(88) < 0.6) { bare(F * 0.8); rolled(C.under); } else shirt(C.under); break;
    case 'apron': bare(F * 0.8); rolled(C.under); break;
    case 'jumper': case 'cardigan': knit(C.top); break;
    case 'jacket': coat(C.top, { stand: 15.5, band: true, edge: 4.2 }); break; case 'peacoat': coat(C.top, { stand: 18.5, band: true, edge: 5.4, brass: true }); break; case 'raincoat': coat(C.top, { stand: 18, band: false, edge: 3 }); break;
    case 'nightshirt': { const c2 = blend(C.top, [0.96, 0.92, 0.84], 0.5), stripe = rnd(96) < 0.6, z0 = 16 * K, dye = (j: number, tau: number) => { if (stripe && Math.round(tau / TAU * 24) % 4 === 0) k.wash(j, c2, 0.75); }, R = (z: number, off: number, ao = 1, col = C.top, fold = 0): Row => ({ z: z0 + z, off: off * u, c: col, ao, fold, dye }), rows = [R(34 * u, 9, 0.28, dark(C.top, 0.8)), R(4, 12.4, 0.5, dark(C.top, 0.9)), R(0, 14, 0.95), R(1, 15.6), R(15 * u, 15, 1, C.top, 0.3), R(15.8 * u, 13, 0.7, C.top, 0.3), R(17 * u, 14, 1, C.top, 0.5)], last = sweep([...rows, ...up(z0 + 30 * u, z => u * (17 + 3 * bump(z, z0 + 60 * u, 70 * u)), C.top, { fold: 1.3, dye, n: 7 })], even(24)); close(last[last.length - 1], C.top); }
  }

  const eyeZ = b.headZ + (q.eyZ + q.eyR * 0.5) * b.S, a0 = 17 + 2; // shoL
  k.pack(); for (let i = 0; i < k.n * 3; i++) k.p[i] /= 1000; const joints = new Float32Array(OWN_BONES * 3); for (let i = 0; i < joints.length; i++) joints[i] = J[i] / 1000;
  return { lump: k.fire(), joints, s, shape, upper: U / 1000, fore: F / 1000, shoulder: [-s * b.J[a0 * 3] / 1000, (b.J[a0 * 3 + 1] - b.eyeY) / 1000, (eyeZ - b.J[a0 * 3 + 2]) / 1000], size: K };
}
