// A hand, modelled flat and open. The palm is a closed sleeve of skin whose far
// edge divides into four fingers with real webs between them; the thumb grows
// out of a hole in its side. The same plan serves a figure across the street
// (six-sided fingers) and your own hand at reading distance (sixteen).
import { M } from '../kit.ts';
import { blend, bump, clamp, ease, luma, mix, tint, type Clay, type RGB } from './clay.ts';

const RAD = Math.PI / 180;
/** Millimetres on a hand 190 long: a runs to the fingertips, c towards the thumb, n out of the back. */
export interface FingerPlan { a: number; c: number; n: number; l: [number, number, number]; r: [number, number, number]; spread: number }
export const FINGERS: readonly FingerPlan[] = [
  { a: 10, c: 21, n: -4, l: [49, 32, 26], r: [12.6, 11.4, 10.2], spread: 0 }, // thumb: laid along THUMB instead
  { a: 91, c: 26, n: 1, l: [45, 26, 21.5], r: [10.4, 9.5, 8.3], spread: 3.5 },
  { a: 92, c: 5, n: 3, l: [50, 30, 22.5], r: [10.5, 9.7, 8.4], spread: 0.5 },
  { a: 87, c: -15, n: 1.5, l: [46, 28, 22], r: [9.8, 9.1, 7.9], spread: -3 },
  { a: 77, c: -33, n: -2.5, l: [36, 20, 19.5], r: [8.7, 7.9, 7.0], spread: -8.5 },
];
/** Thumb joints: root, knuckle, middle, tip; and which way its nail looks. */
export const THUMB = { p: [[10, 21, -4], [51, 47, -11.5], [79, 63, -15], [103, 74, -16.5]], up: [-0.44, 0.52, 0.73] } as const;

export interface HandShape { /** wrist to fingertip */ L: number; wide: number; fat: number; joint: number; long: number; kid: number; old: number }
export const handShape = (L: number, age: number, fem: number, build: number, round: number): HandShape => { const kid = clamp((12 - age) / 8), old = clamp((age - 48) / 34); return { L, wide: 1 + 0.10 * (build - 0.45) - 0.045 * fem * (1 - kid) + 0.04 * kid, fat: 1 + 0.13 * (build - 0.45) + 0.10 * round - 0.07 * fem * (1 - kid) + 0.12 * kid - 0.05 * old, joint: 1 - 0.75 * kid + 0.9 * old * (1 - round * 0.5) - 0.2 * fem, long: 1 - 0.08 * kid + 0.02 * fem, kid, old }; };

export interface HandJob {
  seg: 6 | 12 | 16; /** +1 left, -1 right */ s: number; shape: HandShape; skin: RGB;
  /** Put a point given in hand millimetres into the clay's space. */
  place: (a: number, c: number, n: number, out: number[]) => void;
  /** Weights. part 0 palm and wrist, 1..4 a finger, 5 the thumb; x is the way along it from its root joint, in hand millimetres. */
  bind: (j: number, part: number, x: number, a: number, c: number, n: number) => void;
  /** Rows of wrist to add, as distances behind the crease. */
  wrist: readonly number[];
}
export interface HandMade { end: number[]; from: number; to: number }

/** Joint positions for a rig, in the same plan. */
export function handJoint(h: HandShape, f: number, i: number): [number, number, number] {
  const k = h.L / 190;
  if (f === 0) { const p = THUMB.p[i]; return [p[0] * k, p[1] * k * h.wide, p[2] * k]; }
  const F = FINGERS[f], d = i === 0 ? 0 : i === 1 ? F.l[0] : i === 2 ? F.l[0] + F.l[1] : F.l[0] + F.l[1] + F.l[2], t = F.spread * RAD; return [(F.a + d * Math.cos(t) * h.long) * k, (F.c + d * Math.sin(t)) * k * h.wide, F.n * k];
}

export function sculptHand(k: Clay, job: HandJob): HandMade {
  const { seg, s, shape: H, skin } = job, K = H.L / 190, fine = seg > 6, t = seg === 6 ? 1 : seg / 4, q = seg / 2 - t, dphi = Math.PI * 2 / seg, from = k.n, P = [0, 0, 0], right = s < 0;
  const light = luma(skin), warm = blend(tint(skin, 1.04, 0.72, 0.66), skin, 0.2), deep = tint(skin, 0.7, 0.55, 0.5), palm = blend(skin, blend([0.87, 0.62, 0.53], warm, 0.3), light < 0.5 ? 0.5 : 0.26), nailC = blend(tint(skin, 1.03, 0.96, 0.98), [0.88, 0.66, 0.60], light < 0.5 ? 0.34 : 0.30), vein = blend(skin, [0.42, 0.42, 0.52], 0.4);
  k.brush(skin, M.skin);
  const hold: [number, number, number][] = [];
  /** Add a vertex: position in hand millimetres, u is how palmar it is, 0 back .. 1 palm. */
  const put = (a: number, c: number, n: number, part: number, x: number, u: number): number => { const A = a * K, C = c * K * H.wide, N = n * K; job.place(A, C, N, P); const j = k.vert(P[0], P[1], P[2], c / 1000, a / 1000); hold.push([a, c, n]); k.paint(j, skin); k.wash(j, palm, ease(0.42, 0.72, u) * (part ? 1 : ease(-36, 10, a))); job.bind(j, part, x * K, A, C, N); return j; };

  // ---- fingers
  const ringAt = (f: number, x: number, phi: number, out: number[]) => {
    const F = FINGERS[f], [l1, l2, l3] = F.l, [r0, r1, r2] = F.r, end = l1 + l2 + l3, d1 = l1, d2 = l1 + l2, near = (c: number, w: number) => bump(x, c, w);
    let r = x < l1 ? mix(r0 * 1.04, r1 * 1.02, ease(0, l1, x)) : x < d2 ? mix(r1 * 1.02, r2 * 1.02, ease(l1, d2, x)) : mix(r2 * 1.02, r2 * 0.94, ease(d2, end - 6, x)); r *= H.fat;
    const back = Math.max(0, Math.cos(phi)), belly = Math.max(0, -Math.cos(phi)), side = Math.abs(Math.sin(phi)), jt = H.joint;
    r += (near(d1, 9) * 0.75 + near(d2, 7) * 0.45) * jt * (0.45 + 0.55 * back + 0.3 * side) - 0.5 * jt * (near(l1 * 0.55, 14) + near(l1 + l2 * 0.5, 9)) * back;
    r += belly * (0.95 * near(l1 * 0.62, 15) + 0.9 * near(l1 + l2 * 0.52, 9) + 1.1 * near(d2 + l3 * 0.52, 11) - (fine ? 0.95 : 0) * (near(d1, 3.4) + near(d2, 3.2))) - back * 0.95 * near(d2 + l3 * 0.62, 11);
    const round = end - x; if (round < r2 * 0.95) r *= Math.sqrt(Math.max(0.02, 1 - (1 - round / (r2 * 0.95)) ** 2));
    const sp = F.spread * RAD, w = side * 0 + r * Math.sin(phi) * 1.02, n = r * Math.cos(phi) * 0.97, ax = x * H.long;
    out[0] = F.a + ax * Math.cos(sp) - w * Math.sin(sp); out[1] = F.c + ax * Math.sin(sp) + w * Math.cos(sp); out[2] = F.n + n - 0.0016 * x * x * 0.35 - (round < 8 ? (8 - round) * 0.16 : 0); return out;
  };
  const phiAt = (j: number) => ((t - 1) / 2 - j) * dphi, o = [0, 0, 0], o2 = [0, 0, 0], webX = (f: number) => FINGERS[f].l[0] * 0.47;
  const webs: number[][] = [];
  for (let f = 1; f < 4; f++) webs.push(Array.from({ length: q }, (_, i) => { // shared skin between neighbours, dorsal edge first
    ringAt(f, webX(f) - 1, phiAt(t + i), o); ringAt(f + 1, webX(f + 1) + (FINGERS[f].a - FINGERS[f + 1].a) * 0.55, phiAt(seg - 1 - i), o2); const mid = Math.sin((i + 0.5) / q * Math.PI);
    return put((o[0] + o2[0]) / 2 + (i === 0 ? -4.5 : i === q - 1 ? 1 : -0.5) + mid * 1.5, (o[1] + o2[1]) / 2, (o[2] + o2[2]) / 2 * (0.9), f, webX(f), i / (q - 1));
  }));
  const rowsAt = (f: number): number[] => { const [l1, l2, l3] = FINGERS[f].l, d2 = l1 + l2, end = d2 + l3; return fine ? [l1 * 0.62, l1 * 0.82, l1 - 3.4, l1, l1 + 3.6, l1 + l2 * 0.38, l1 + l2 * 0.7, d2 - 2.6, d2 + 0.4, d2 + 3.4, d2 + l3 * 0.42, d2 + l3 * 0.62, end - 4.6, end - 2, end - 0.55] : [l1, d2 - 1, end - 3.2]; };
  const heads: { d: number[]; p: number[]; u: number[]; r: number[] }[] = [];
  for (let f = 1; f <= 4; f++) {
    const x0 = webX(f), base = (j: number) => { ringAt(f, x0, phiAt(j), o); return put(o[0], o[1], o[2], f, x0, 0.5 - 0.5 * Math.cos(phiAt(j))); };
    const d = Array.from({ length: t }, (_, j) => base(j)), u = f < 4 ? webs[f - 1] : Array.from({ length: q }, (_, i) => base(t + i)), p = Array.from({ length: t }, (_, i) => base(t + q + i)), r = f > 1 ? [...webs[f - 2]].reverse() : Array.from({ length: q }, (_, i) => base(2 * t + q + i));
    heads.push({ d, p, u, r }); let last = [...d, ...u, ...p, ...r]; const F = FINGERS[f], [l1, l2, l3] = F.l, d2 = l1 + l2, end = d2 + l3;
    for (const x of rowsAt(f)) {
      const ring = Array.from({ length: seg }, (_, j) => { const phi = phiAt(j), c = Math.cos(phi), v = put(...(ringAt(f, x, phi, o) as [number, number, number]), f, x, 0.5 - 0.5 * c); const jt = bump(x, l1, 8) + bump(x, d2, 6); k.wash(v, c > 0 ? deep : warm, jt * (c > 0 ? 0.2 : 0.34)); if (fine && c > 0.1 && (Math.abs(x - l1) < 0.5 || Math.abs(x - l1 + 3.4) < 0.5 || Math.abs(x - d2 - 0.4) < 0.5)) { k.wash(v, deep, 0.26 * c * (0.5 + H.joint * 0.5)); k.ao[v] *= 1 - 0.10 * c; } k.wash(v, warm, 0.45 * ease(end - l3, end, x)); if (fine && c < -0.3 && (Math.abs(x - l1) < 1 || Math.abs(x - d2) < 1)) k.ao[v] = 0.72; if (!fine && c > 0.5 && x > d2) k.wash(v, nailC, 0.5); return v; });
      k.band(last, ring, true, !right); last = ring;
    }
    ringAt(f, end, 0, o); ringAt(f, end, Math.PI, o2); const tip = put((o[0] + o2[0]) / 2 + 0.4, (o[1] + o2[1]) / 2, (o[2] + o2[2]) / 2, f, end, 0.7); k.wash(tip, warm, 0.4);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; if (right) k.tri(tip, last[i], last[j]); else k.tri(tip, last[j], last[i]); }
    if (fine) nail(k, (x, phi, lift, out) => { ringAt(f, x, phi, out); const sp = F.spread * RAD; out[2] += lift * Math.cos(phi); out[1] += lift * Math.sin(phi) * Math.cos(sp); }, d2 + l3 * 0.36, end - 1.3, 42 * RAD, (a, c, n, x, col, ao) => { const v = put(a, c, n, f, x, 0); k.paint(v, col); k.ao[v] = ao; k.mat[v] = M.skin; return v; }, nailC, skin, right, seg === 16 ? 6 : 4);
  }

  // ---- palm: from the webs back to the wrist
  const top: number[] = [], X: number[] = [], V: number[] = [];
  const note = (v: number, x: number, dorsal: number) => { top.push(v); X.push(x); V.push(dorsal); };
  const W0 = 42.5, C0 = -3.5, cOf = (f: number, j: number) => { ringAt(f, webX(f), phiAt(j), o); return clamp((o[1] - C0) / W0, -0.965, 0.965); };
  for (let f = 1; f <= 4; f++) { heads[f - 1].d.forEach((v, j) => note(v, cOf(f, j), 1)); if (f < 4) { ringAt(f, webX(f), phiAt(t), o); ringAt(f + 1, webX(f + 1), phiAt(seg - 1), o2); note(webs[f - 1][0], ((o[1] + o2[1]) / 2 - C0) / W0, 1); } }
  heads[3].u.forEach((v, i) => note(v, -1, 1 - 2 * (i + 0.5) / q));
  for (let f = 4; f >= 1; f--) { heads[f - 1].p.forEach((v, j) => note(v, cOf(f, t + q + j), -1)); if (f > 1) { ringAt(f - 1, webX(f - 1), phiAt(t + q - 1), o); ringAt(f, webX(f), phiAt(2 * t + q), o2); note(webs[f - 2][q - 1], ((o[1] + o2[1]) / 2 - C0) / W0, -1); } }
  heads[0].r.forEach((v, i) => note(v, 1, -1 + 2 * (i + 0.5) / q));
  // By distance from the wrist: radial edge, ulnar edge, height of the back, depth of the palm.
  const N = top.length, W = [[112, 38, -44, 8, 8.5], [100, 38.6, -44.8, 10, 11.4], [87, 39, -46, 11.4, 12.8], [66, 38, -45.4, 11.8, 14], [48, 37.4, -42.8, 12.4, 15.4], [31, 35.4, -38, 13.4, 16.8], [15, 32, -33, 14.4, 17], [0, 29, -29, 15, 16], [-14, 28, -28, 15.6, 15.8], [-34, 29, -29, 17, 17.4]] as const;
  const row = (a: number): number[] => { let i = 0; while (i < W.length - 2 && a < W[i + 1][0]) i++; const f = clamp((W[i][0] - a) / (W[i][0] - W[i + 1][0]), 0, 1.4); return [1, 2, 3, 4].map(e => mix(W[i][e], W[i + 1][e], f)); };
  const mcp = (c: number) => { let f = 1; while (f < 4 && c < (FINGERS[f].c + FINGERS[f + 1].c) / 2) f++; return f; };
  const at = (a0: number, i: number, slant: number): number => {
    const x = X[i], v = V[i], F = FINGERS[mcp(C0 + x * W0)], a = a0 + slant * (lineA(x) - 87), [cr, cu, hd, hp] = row(a), w = (cr - cu) / 2, cc = (cr + cu) / 2, side = Math.abs(v) < 0.99, edge = side ? Math.sqrt(Math.max(0, 1 - (v * 0.62) ** 2)) : Math.abs(x) * 0.97, thick = side ? v * 0.56 : v * Math.pow(1 - Math.min(1, Math.abs(x)) ** 2.7, 0.5) * (1 - 0) + v * 0.0, c = cc + Math.sign(x) * w * edge;
    let n = thick >= 0 ? thick * hd : thick * hp;
    if (!side && Math.abs(thick) < 0.52) n = v * 0.52 * (v > 0 ? hd : hp);
    const g = (ca: number, cc2: number, ra: number, rc: number) => Math.exp(-(((a - ca) / ra) ** 2) - ((c - cc2) / rc) ** 2);
    if (v > 0) { for (let f = 1; f <= 4; f++) { const Q = FINGERS[f]; n += (2.9 + 1.2 * H.joint) * g(Q.a - 1, Q.c, 11, 7) * (0.35 + 0.65 * H.joint * 0.8); if (fine) n += (0.35 + 1.5 * H.old) * H.joint * g(Q.a * 0.62, Q.c * 0.72, 26, 2.6); } n -= 1.1 * g(58, -4, 24, 24); }
    else { n -= 6.5 * g(40, 19, 24, 15) + 4.6 * g(36, -23, 26, 12) + 1.7 * g(97, -4, 9, 34); n += 3.4 * g(63, -4, 20, 16); if (fine) n += 0.9 * (Math.exp(-(((a - 78 - 0.22 * c) / 2.6) ** 2)) + Math.exp(-(((a - 64 + 0.18 * c) / 2.4) ** 2)) * (c < 18 ? 1 : 0)); }
    if (H.kid > 0.3 && v > 0) for (let f = 1; f <= 4; f++) n -= 1.9 * H.kid * g(FINGERS[f].a, FINGERS[f].c, 5, 4); // dimples, not knuckles
    const u = 0.5 - 0.5 * v, j = put(a, c, n * mix(1, H.fat, 0.7), 0, a - F.a, u);
    if (v > 0) { const kn = Math.max(...[1, 2, 3, 4].map(f => g(FINGERS[f].a, FINGERS[f].c, 9, 7))); k.wash(j, warm, 0.36 * kn); if (H.old > 0.1 && fine) k.wash(j, vein, 0.45 * H.old * Math.max(g(50, -10, 22, 3), g(58, 12, 20, 3))); } else { k.wash(j, warm, 0.22 * (g(40, 19, 24, 15) + g(36, -23, 26, 12)) + 0.16 * g(98, 0, 9, 40)); if (fine) { const line = Math.min(1, Math.exp(-(((a - 78 - 0.22 * c) / 2.6) ** 2)) + Math.exp(-(((a - 64 + 0.18 * c) / 2.4) ** 2)) + 0.8 * Math.exp(-(((Math.hypot(a - 38, c - 34) - 27) / 2.6) ** 2)) * (a > 20 ? 1 : 0)); k.ao[j] = 1 - 0.16 * g(64, -4, 22, 20) - 0.26 * line; k.wash(j, deep, 0.42 * line); } }
    return j;
  };
  const lineA = (x: number) => { const c = C0 + x * W0; if (c >= FINGERS[1].c) return FINGERS[1].a; for (let f = 1; f < 4; f++) if (c >= FINGERS[f + 1].c) return mix(FINGERS[f + 1].a, FINGERS[f].a, (c - FINGERS[f + 1].c) / (FINGERS[f].c - FINGERS[f + 1].c)); return FINGERS[4].a; };
  const levels: [number, number][] = fine ? [[98, 1], [88, 1], [79, 0.95], [66, 0.7], [50, 0.45], [34, 0.2], [17, 0.05]] : [[88, 0.9], [44, 0.35]];
  const rows: number[][] = [top]; for (const [a, sl] of levels) rows.push(X.map((_, i) => at(a, i, sl)));
  const wrist0 = rows.length; for (const d of [0, ...job.wrist]) rows.push(X.map((_, i) => at(-d, i, 0)));
  // The thumb's hole: the radial side, between the third and the last row of the palm proper.
  const r0 = fine ? 3 : 1, r1 = fine ? 7 : 2, c0 = fine ? N - q - 1 : N - q, cw = fine ? q + 1 : q, col = (i: number) => (c0 + i) % N;
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < N; i++) { const n = (i + 1) % N, h = (i - c0 + N) % N; if (r >= r0 && r < r1 && h < cw) continue; if (right) k.quad(rows[r][i], rows[r + 1][i], rows[r + 1][n], rows[r][n]); else k.quad(rows[r][i], rows[r][n], rows[r + 1][n], rows[r + 1][i]); }
  void wrist0;
  const loop: number[] = []; for (let i = 0; i <= cw; i++) loop.push(rows[r0][col(i)]); for (let r = r0 + 1; r <= r1; r++) loop.push(rows[r][col(cw)]); for (let i = cw - 1; i >= 0; i--) loop.push(rows[r1][col(i)]); for (let r = r1 - 1; r > r0; r--) loop.push(rows[r][col(0)]);

  // ---- thumb
  const m = loop.length, T = THUMB.p, L1 = Math.hypot(T[1][0] - T[0][0], T[1][1] - T[0][1], T[1][2] - T[0][2]), L2 = Math.hypot(T[2][0] - T[1][0], T[2][1] - T[1][1], T[2][2] - T[1][2]), L3 = Math.hypot(T[3][0] - T[2][0], T[3][1] - T[2][1], T[3][2] - T[2][2]), LT = L1 + L2 + L3, lead = cw / 2, Fr = FINGERS[0].r;
  const axis = (x: number, out: number[]) => { const i = x < L1 ? 0 : x < L1 + L2 ? 1 : 2, u = i === 0 ? x / L1 : i === 1 ? (x - L1) / L2 : (x - L1 - L2) / L3, A = T[i], Z = T[i + 1]; for (let e = 0; e < 3; e++) out[e] = mix(A[e], Z[e], u); const w = i === 0 ? ease(0.8, 1.2, u) * 0.5 : i === 1 ? (u < 0.5 ? 0.5 - ease(-0.4, 0.4, u) * 0.5 : 0) : 0; let dx = Z[0] - A[0], dy = Z[1] - A[1], dz = Z[2] - A[2]; void w; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; out[3] = dx; out[4] = dy; out[5] = dz; return out; };
  const D = [0, 0, 0, 0, 0, 0], thumbAt = (x: number, tau: number, out: number[], grow = 1): number => { // returns how palmar
    axis(x, D); const [ax, ay, az, dx, dy, dz] = D; let ex = 1 - dx * dx, ey = -dx * dy, ez = -dx * dz; const l = Math.hypot(ex, ey, ez); ex /= l; ey /= l; ez /= l; // e0 points to the fingers
    const fx = ey * dz - ez * dy, fy = ez * dx - ex * dz, fz = ex * dy - ey * dx, cu = Math.cos(tau), su = Math.sin(tau); // e1 points out of the back
    const vx = ex * cu + fx * su, vy = ey * cu + fy * su, vz = ez * cu + fz * su, U = THUMB.up, ul = Math.hypot(...U), nail2 = (vx * U[0] + vy * U[1] + vz * U[2]) / ul, back = Math.max(0, nail2), belly = Math.max(0, -nail2);
    let r = x < L1 ? mix(Fr[0] * 1.5, Fr[0], ease(0, L1 * 0.9, x)) : x < L1 + L2 ? mix(Fr[0], Fr[1], ease(L1, L1 + L2, x)) : mix(Fr[1], Fr[2], ease(L1 + L2, LT - 6, x)); r *= H.fat;
    r += H.joint * (0.9 * bump(x, L1, 10) + 0.7 * bump(x, L1 + L2, 9)) * (0.4 + 0.6 * back) + belly * (1.5 * bump(x, L1 + L2 + L3 * 0.5, 13) + 0.8 * bump(x, L1 + L2 * 0.5, 12) - (fine ? 1 : 0) * bump(x, L1 + L2, 3.6)) - back * 1.7 * bump(x, L1 + L2 + L3 * 0.62, 13);
    const end = LT - x; if (end < Fr[2]) r *= Math.sqrt(Math.max(0.02, 1 - (1 - end / Fr[2]) ** 2)); r *= grow; const wide = 1 + 0.10 * (1 - nail2 * nail2) * ease(L1, L1 + L2, x);
    out[0] = ax + vx * r * wide; out[1] = ay + vy * r * wide; out[2] = az + vz * r * wide; return 0.5 - 0.5 * nail2;
  };
  const paintThumb = (j: number, x: number, u: number) => { const jt = bump(x, L1, 9) + bump(x, L1 + L2, 7); k.wash(j, u < 0.5 ? deep : warm, 0.24 * jt); k.wash(j, warm, 0.42 * ease(LT - L3, LT, x)); if (fine && u > 0.7 && Math.abs(x - L1 - L2) < 1.5) k.ao[j] = 0.74; if (!fine && u < 0.2 && x > L1 + L2) k.wash(j, nailC, 0.5); };
  let last = loop;
  // From the palm the skin sweeps out to the thumb's knuckle in one go: full over the ball, hollow in the web.
  const start = L1 * (fine ? 0.9 : 0.86), goal: number[][] = loop.map((_, i) => { const g = [0, 0, 0]; const tau = (i - lead) / m * Math.PI * 2; g.push(thumbAt(start, tau, g)); return g; }), base = loop.map(j => [hold[j - from][0], hold[j - from][1], hold[j - from][2]]);
  for (const v of fine ? [0.2, 0.42, 0.64, 0.84] : []) { const ring = loop.map((_, i) => { const tau = (i - lead) / m * Math.PI * 2, g = goal[i], b = base[i], web = Math.max(0, Math.cos(tau)), ball = Math.max(0, -Math.sin(tau)), heel = Math.max(0, -Math.cos(tau)), h = Math.sin(v * Math.PI), e = mix(v, v * v * (3 - 2 * v), 0.5); const j = put(mix(b[0], g[0], e) - 3.2 * web * h, mix(b[1], g[1], e) + (1.5 * heel - 0.6 * web + 1.5 * ball) * h, mix(b[2], g[2], e) - 3.4 * ball * h + 0.6 * h * web, 5, mix(L1 * 0.15, start, v), mix(ball > 0 ? 0.8 : 0.2, g[3], v)); k.wash(j, warm, 0.18 * ball); return j; }); k.band(last, ring, true, right); last = ring; }
  const xs = fine ? [start, L1 + 1, L1 + 5, L1 + L2 * 0.42, L1 + L2 * 0.72, L1 + L2 - 2.4, L1 + L2 + 1, L1 + L2 + 5, L1 + L2 + L3 * 0.42, L1 + L2 + L3 * 0.64, LT - 5, LT - 2.2, LT - 0.6] : [start, L1 + L2, LT - 4];
  for (const x of xs) { const ring = loop.map((_, i) => { const tau = (i - lead) / m * Math.PI * 2, u = thumbAt(x, tau, o), j = put(o[0], o[1], o[2], 5, x, u); paintThumb(j, x, u); return j; }); k.band(last, ring, true, right); last = ring; }
  axis(LT, D); { const j = put(D[0], D[1], D[2], 5, LT, 0.6); k.wash(j, warm, 0.4); for (let i = 0; i < m; i++) { const n = (i + 1) % m; if (right) k.tri(j, last[n], last[i]); else k.tri(j, last[i], last[n]); } }
  if (fine) { // the thumbnail looks along THUMB.up: find the bearing that faces it
    let best = 0, low = 2; for (let i = 0; i < 72; i++) { const u = thumbAt(LT - 12, i / 72 * Math.PI * 2, o); if (u < low) { low = u; best = i / 72 * Math.PI * 2; } }
    nail(k, (x, phi, lift, out) => { thumbAt(x, best - phi, out); const U = THUMB.up; out[0] += U[0] * lift; out[1] += U[1] * lift; out[2] += U[2] * lift; }, L1 + L2 + L3 * 0.34, LT - 1.9, 42 * RAD, (a, c, n, x, color, ao) => { const v = put(a, c, n, 5, x, 0); k.paint(v, color); k.ao[v] = ao; k.mat[v] = M.skin; return v; }, nailC, skin, !right, seg === 16 ? 6 : 4);
  }
  return { end: rows[rows.length - 1], from, to: k.n };
}

/** A nail: a curved plate with a pale moon, a free edge, and a fold of skin round it. */
function nail(k: Clay, on: (x: number, phi: number, lift: number, out: number[]) => void, x0: number, x1: number, half: number, put: (a: number, c: number, n: number, x: number, col: RGB, ao: number) => number, color: RGB, skin: RGB, right: boolean, nx: number) {
  const rows: number[][] = [], o = [0, 0, 0], xs = [0, 0.09, 0.3, 0.62, 0.86, 0.975];
  xs.forEach((v, r) => { const row: number[] = []; for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, edge = Math.abs(u) > 0.99, x = mix(x0, x1, v + (r < 2 ? 0.14 * u * u : r > 3 ? -0.17 * u * u : 0)), lift = r === 0 || edge ? -0.7 : r === xs.length - 1 ? 0.55 : 0.34 + 0.2 * (1 - u * u); on(x, -u * half, lift, o); const moon = r <= 2 ? 0.20 * (1 - u * u) : 0, tipw = r >= 4 ? 0.34 : 0; row.push(put(o[0], o[1], o[2], x, r === 0 || edge ? tint(skin, 0.74, 0.6, 0.56) : blend(color, [0.95, 0.88, 0.82], Math.max(moon, tipw)), r === 0 || edge ? 0.7 : 1)); } rows.push(row); });
  for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], false, !right);
}
