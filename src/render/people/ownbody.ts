// Your own hand in the flesh: the same body as the figure across the street,
// at the full fineness it was modelled in, and rounded off once more where
// there is room for it. One arm, the left; the right one is a mirror. Lengths
// come from the plan that every grip is worked out on, so what a grip says
// about a fingertip is true of the skin. Plain numbers, no scene.
import { B, KNUCKLE, armAt, knuckleAt, ARM } from './bones.ts';
import { body, raw, OWNFILE } from './data.ts';
import { unbox } from './inflate.ts';
import { kindsOf, type Shape } from './mold.ts';
import { OWN, OWN_BACK, OWN_BONES, ownFinger } from './ownrig.ts';
import { handJoint, type HandShape } from './plan.ts';
import { clamp, mix, ramp } from './rig.ts';

interface Stock { n: number; mean: Float32Array; ways: (Int8Array | Int16Array)[]; mix: Float32Array; bone: Uint8Array; share: Uint8Array; face: Uint16Array; /** across and along the nail, 32 to one */ nail: Int8Array }
let stock: Stock | null = null;
function data(): Stock {
  if (stock) return stock; const { note: m, rows: R } = unbox<{ grain: number; rows: number; wide: number[] }>(raw(OWNFILE)), n = m.rows, back = R.back as Uint16Array, undo = (a: Int8Array | Int16Array): void => { for (let c = 0; c < 3; c++) for (let i = 1, o = c * n + 1, q = c * n; i < n; i++, o++) a[o] += a[q + i - back[i]]; }, mean16 = R.mean as Int16Array; undo(mean16);
  const ways = m.wide.map((_, k) => { const w = R['way' + k] as Int8Array | Int16Array; undo(w); return w; }); return stock = { n, mean: Float32Array.from(mean16, x => x * m.grain), ways, mix: R.mix as Float32Array, bone: R.bone as Uint8Array, share: R.share as Uint8Array, face: R.face as Uint16Array, nail: R.nail as Int8Array };
}

// ------------------------------------------------------------- rounding it off
/** A net of four-cornered faces and everything needed to round it off once: corners stay in front, then one point per edge, then one per face. */
interface Net { n: number; /** points after rounding */ all: number; tri: Uint16Array; edge: Uint16Array /* a, b, face or 65535, face */; face: Uint16Array; /** per corner: how many faces, or 0 on the open end */ many: Uint8Array; rim: Int32Array /* the two neighbors along an open end */ }
let nets: [Net, Net] | null = null;
function netOf(): [Net, Net] {
  if (nets) return nets; const { n, face } = data(), F = face.length / 4, key = new Map<number, number>(), edge: number[] = [], many = new Uint8Array(n), rim = new Int32Array(n * 2).fill(-1), fine: number[] = [], rough: number[] = [], on: number[][] = [];
  for (let f = 0; f < F; f++) { const q = [0, 1, 2, 3].map(k => face[f * 4 + k]).filter(i => i !== 65535), e = q.map((a, j) => { const b = q[(j + 1) % q.length], k = Math.min(a, b) * 65536 + Math.max(a, b); let i = key.get(k); if (i === undefined) { key.set(k, i = edge.length / 4); edge.push(a, b, f, 65535); } else edge[i * 4 + 3] = f; return i; }); on.push(e); for (const a of q) many[a]++; rough.push(q[0], q[1], q[2]); if (q.length > 3) rough.push(q[0], q[2], q[3]); }
  const E = edge.length / 4; for (let f = 0; f < F; f++) { const q = [0, 1, 2, 3].map(k => face[f * 4 + k]).filter(i => i !== 65535), m = n + E + f; q.forEach((a, j) => { const x = n + on[f][j], y = n + on[f][(j + q.length - 1) % q.length]; fine.push(a, x, m, a, m, y); }); }
  for (let e = 0; e < E; e++) if (edge[e * 4 + 3] === 65535) for (const [a, b] of [[edge[e * 4], edge[e * 4 + 1]], [edge[e * 4 + 1], edge[e * 4]]]) { many[a] = 0; rim[a * 2 + (rim[a * 2] < 0 ? 0 : 1)] = b; }
  const net = (all: number, tri: number[]): Net => ({ n, all, tri: Uint16Array.from(tri), edge: Uint16Array.from(edge), face, many, rim }); return nets = [net(n, rough), net(n + E + F, fine)];
}
/** k numbers to a point. smooth: corners give way to their neighbors, as places do and shares need not. */
function round(P: Float32Array, k: number, net: Net, smooth: boolean): Float32Array {
  const { n, edge, face, many, rim } = net, E = edge.length / 4, F = face.length / 4, o = new Float32Array(net.all * k); o.set(P.subarray(0, n * k));
  for (let f = 0; f < F; f++) { const m = face[f * 4 + 3] === 65535 ? 3 : 4, t = (n + E + f) * k; for (let j = 0; j < m; j++) { const a = face[f * 4 + j] * k; for (let c = 0; c < k; c++) o[t + c] += P[a + c] / m; } }
  for (let e = 0; e < E; e++) { const a = edge[e * 4] * k, b = edge[e * 4 + 1] * k, t = (n + e) * k, open = edge[e * 4 + 3] === 65535; if (open || !smooth) for (let c = 0; c < k; c++) o[t + c] = (P[a + c] + P[b + c]) / 2; else { const f = (n + E + edge[e * 4 + 2]) * k, g = (n + E + edge[e * 4 + 3]) * k; for (let c = 0; c < k; c++) o[t + c] = (P[a + c] + P[b + c] + o[f + c] + o[g + c]) / 4; } }
  if (!smooth) return o; const Q = new Float32Array(n * k), R = new Float32Array(n * k); for (let f = 0; f < F; f++) for (let j = 0; j < 4; j++) { const a = face[f * 4 + j]; if (a !== 65535) for (let c = 0; c < k; c++) Q[a * k + c] += o[(n + E + f) * k + c]; } for (let e = 0; e < E; e++) for (let j = 0; j < 2; j++) { const a = edge[e * 4 + j]; for (let c = 0; c < k; c++) R[a * k + c] += (P[edge[e * 4] * k + c] + P[edge[e * 4 + 1] * k + c]) / 2; }
  for (let i = 0; i < n; i++) { const m = many[i], t = i * k; if (!m) { const a = rim[i * 2] * k, b = rim[i * 2 + 1] * k; if (a >= 0 && b >= 0) for (let c = 0; c < k; c++) o[t + c] = (P[a + c] + 6 * P[t + c] + P[b + c]) / 8; continue; } for (let c = 0; c < k; c++) o[t + c] = (Q[t + c] / m + 2 * R[t + c] / m + (m - 3) * P[t + c]) / m; }
  return o;
}

// ---------------------------------------------------------- what moves with what
/** Share out between a parent, the half joint and a child, given how much of it is the child's. */
const thirds = (t: number, o: number[]): void => { o[0] = Math.max(0, 1 - 2 * t); o[1] = 1 - Math.abs(2 * t - 1); o[2] = Math.max(0, 2 * t - 1); };
/** Along the arm behind the wrist, z of the way to the elbow (1) and past it: the turn of the hand is shared out down the forearm. */
export function armShares(z: number, w: Float32Array, i: number, k: number, long = .27): void {
  const e = .046 / long; if (z > 1 - e) { const t = clamp((z - 1 + e) / (2 * e), 0, 1), h = [0, 0, 0]; thirds(t, h); w[i + OWN.f0] += k * h[0]; w[i + OWN.elb] += k * h[1]; w[i + OWN.up] += k * h[2]; return; }
  const u = clamp(1 - (z - .08) / .80, 0, 1) * 3, j = Math.min(2, Math.floor(u)); w[i + OWN.f0 + j] += k * (1 - (u - j)); w[i + OWN.f0 + j + 1] += k * (u - j);
}
/** The four strongest of a row of shares, adding up to 255. */
export function pick(w: Float32Array, i: number, si: Uint8Array, sw: Uint8Array, o: number): void {
  let sum = 0; const b = [-1, -1, -1, -1], v = [0, 0, 0, 0]; for (let k = 0; k < OWN_BONES; k++) { const x = w[i + k]; if (x <= v[3]) continue; let j = 3; while (j > 0 && x > v[j - 1]) { v[j] = v[j - 1]; b[j] = b[j - 1]; j--; } v[j] = x; b[j] = k; } for (const x of v) sum += x;
  let left = 255; for (let j = 0; j < 4; j++) { const q = b[j] < 0 ? 0 : Math.floor(v[j] / sum * 255); si[o + j] = b[j] < 0 ? 0 : b[j]; sw[o + j] = q; left -= q; } sw[o] += left;
}
interface Ties { si: Uint8Array; sw: Uint8Array }
const ties: (Ties | null)[] = [null, null];
/** The figure's joints said in the joints of an own arm. The same for everybody. */
function tiesOf(level: 0 | 1, F: number): Ties {
  const old = ties[level]; if (old) return old; const S = data(), n = S.n, w = new Float32Array(n * OWN_BONES), arm = armAt('L'), kn = knuckleAt('L'), chain = [[arm + ARM.th1, arm + ARM.th2, kn + KNUCKLE.th3], [arm + ARM.in1, arm + ARM.in2, kn + KNUCKLE.in3], [kn + KNUCKLE.mi1, kn + KNUCKLE.mi1 + 1, kn + KNUCKLE.mi1 + 2], [kn + KNUCKLE.ri1, kn + KNUCKLE.ri1 + 1, kn + KNUCKLE.ri1 + 2], [kn + KNUCKLE.li1, kn + KNUCKLE.li1 + 1, kn + KNUCKLE.li1 + 2]], to = [[OWN.t1, OWN.t1h, OWN.t2, OWN.t2h, OWN.t3], ...[0, 1, 2, 3].map(f => [0, 1, 2, 3, 4, 5].map(k => ownFinger(f) + k))], h = [0, 0, 0]; const p = plain(F);
  for (let i = 0; i < n; i++) {
    const s = new Map<number, number>(); let sum = 0; for (let k = 0; k < 4; k++) { const v = S.share[k * n + i]; if (v) { s.set(S.bone[k * n + i], (s.get(S.bone[k * n + i]) ?? 0) + v); sum += v; } } const g = (b: number) => (s.get(b) ?? 0) / sum, o = i * OWN_BONES; let digits = 0; for (const c of chain) for (const b of c) digits += g(b); const palm = g(B.handL), hand = palm + digits;
    if (hand > 1e-4) { // wrist: what is not the hand's belongs to the arm
      const q = clamp(hand, 0, 1); thirds(q, h); if (hand < .999) { w[o + OWN.f3] += h[0]; w[o + OWN.wr] += h[1]; } const own = hand < .999 ? h[2] : 1, k = own / hand;
      if (digits < 1e-4) w[o + OWN.hand] += palm * k; else for (let f = 0; f < 5; f++) { const a = chain[f].map(b => g(b) * k), all = a[0] + a[1] + a[2]; if (all < 1e-5) continue; let base = palm * k * (a[0] + a[1] + a[2]) / (digits * k);
        if (f === 0) { w[o + OWN.hand] += base; const t = a[1] + a[2] > 0 && a[0] > 0 ? a[1] / (a[0] + a[1]) : a[0] > 0 ? 0 : 1; if (a[2] <= 0 || a[0] > 0) { thirds(t, h); const m = a[0] + a[1]; w[o + to[0][0]] += h[0] * m; w[o + to[0][1]] += h[1] * m; w[o + to[0][2]] += h[2] * m; w[o + to[0][4]] += a[2]; } else { const m = a[1] + a[2]; thirds(a[2] / m, h); w[o + to[0][2]] += h[0] * m; w[o + to[0][3]] += h[1] * m; w[o + to[0][4]] += h[2] * m; } continue; }
        // knuckle, middle, tip, each with a half joint before it
        const T = to[f]; if (base > 0) { const m = base + a[0]; thirds(a[0] / m, h); w[o + OWN.hand] += h[0] * m; w[o + T[0]] += h[1] * m; w[o + T[1]] += h[2] * m; w[o + T[3]] += a[1]; w[o + T[5]] += a[2]; } else if (a[2] > 0 && a[0] < a[2]) { const m = a[1] + a[2] + a[0]; thirds(a[2] / m, h); w[o + T[3]] += h[0] * m; w[o + T[4]] += h[1] * m; w[o + T[5]] += h[2] * m; } else { const m = a[0] + a[1] + a[2]; thirds((a[1] + a[2]) / m, h); w[o + T[1]] += h[0] * m; w[o + T[2]] += h[1] * m; w[o + T[3]] += h[2] * m; } }
    } else armShares(p[i * 3 + 2] / F, w, o, 1, F);
  }
  const all = level ? round(w, OWN_BONES, netOf()[1], false) : w, m = all.length / OWN_BONES, si = new Uint8Array(m * 4), sw = new Uint8Array(m * 4); for (let i = 0; i < m; i++) pick(all, i * OWN_BONES, si, sw, i * 4); return ties[level] = { si, sw };
}
/** The arm of nobody in particular, F metres from wrist to elbow, for telling how far up it a point is. */
function plain(F: number): Float32Array { const S = data(), n = S.n, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = S.mean[c * n + i]; const g = body(), at = (name: string) => { const r = g.jointAt[name], b = g.blocks[g.block[r]], i = b.rows.indexOf(r), m = b.rows.length; return [b.mean[i], b.mean[m + i], b.mean[m * 2 + i]]; }; lined(P, at('fore'+'L'), at('handL'), at('armL'), F); return P; }

// ------------------------------------------------------------------- one person
/** Which way a hand lies: along the forearm, toward the thumb, out of the back. */
function frameOf(e: readonly number[], w: readonly number[]): number[] { let dx = w[0] - e[0], dy = w[1] - e[1], dz = w[2] - e[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; let cx = -dz * dx, cy = -dz * dy, cz = 1 - dz * dz; const m = Math.hypot(cx, cy, cz); cx /= m; cy /= m; cz /= m; return [dx, dy, dz, cx, cy, cz, cy * dz - cz * dy, cz * dx - cx * dz, cx * dy - cy * dx]; }
/** Lay an arm out straight: wrist at the origin, fingers along -Z, back up, thumb toward +X, F metres to the elbow, and the upper arm straight on from there. */
function lined(P: Float32Array, e: readonly number[], w: readonly number[], a: readonly number[], F: number): { s: number; to: (p: readonly number[]) => number[] } {
  const f = frameOf(e, w), len = Math.hypot(e[0] - w[0], e[1] - w[1], e[2] - w[2]), s = F / len, to = (p: readonly number[]): number[] => { const x = p[0] - w[0], y = p[1] - w[1], z = p[2] - w[2]; return [(x * f[3] + y * f[4] + z * f[5]) * s, (x * f[6] + y * f[7] + z * f[8]) * s, -(x * f[0] + y * f[1] + z * f[2]) * s]; };
  const A = to(a), d = [A[0], A[1], A[2] - F], l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l; /* the shortest turn that brings the upper arm in line */ const q = [d[1], -d[0], 0, 1 + d[2]], m = Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] /= m;
  for (let i = 0; i < P.length; i += 3) { const p = to([P[i], P[i + 1], P[i + 2]]), k = ramp(F * .84, F * 1.16, p[2]); if (k > 0) { const x = p[0], y = p[1], z = p[2] - F, tx = 2 * (q[1] * z), ty = 2 * (-q[0] * z), tz = 2 * (q[0] * y - q[1] * x), X = x + q[3] * tx + q[1] * tz, Y = y + q[3] * ty - q[0] * tz, Z = z + q[3] * tz + q[0] * ty - q[1] * tx; p[0] = mix(x, X, k); p[1] = mix(y, Y, k); p[2] = mix(z, Z, k) + F; } P[i] = p[0]; P[i + 1] = p[1]; P[i + 2] = p[2]; }
  return { s, to };
}
const DIGITS = [['th1', 'th2', 'th3', 'tip0'], ['in1', 'in2', 'in3', 'tip1'], ['mi1', 'mi2', 'mi3', 'tip2'], ['ri1', 'ri2', 'ri3', 'tip3'], ['li1', 'li2', 'li3', 'tip4']];
export interface OwnSkin { /** metres, the left arm */ P: Float32Array; /** 0 the thumb .. 4 the little finger, 5 none of them */ digit: Uint8Array; /** The soft side of the palm, by a and c of the plan: how far down it is there, millimeters of the plan. */ under: (a: number, c: number) => number; /** across (-1..1) and along (0..1) the nail */ nail: Float32Array; N: Float32Array; tri: Uint16Array; si: Uint8Array; sw: Uint8Array; /** flesh between bone and palm in the middle of each bone, the thumb first, metres */ flesh: Float64Array }
/** One person's left arm. `mean` are the rest places of their body as mold() gave them; F is their forearm. */
export function ownSkin(shape: Shape, mean: Float32Array, hand: HandShape, F: number, fine: boolean): OwnSkin {
  const S = data(), g = body(), n = S.n, P = new Float32Array(n * 3), w = kindsOf(shape), K = w.length; for (let i = 0; i < K; i++) w[i] -= g.usual[i]; { const p = Float32Array.from(S.mean); S.ways.forEach((q, c) => { let x = 0; for (let i = 0, o = c * K; i < K; i++, o++) x += S.mix[o] * w[i]; if (Math.abs(x) > 1e-12) for (let i = 0; i < p.length; i++) p[i] += q[i] * x; }); for (let i = 0; i < n; i++) { P[i * 3] = p[i]; P[i * 3 + 1] = p[n + i]; P[i * 3 + 2] = p[n * 2 + i]; } }
  const at = (k: string) => { const r = g.jointAt[k + 'L'] * 3; return [mean[r], mean[r + 1], mean[r + 2]]; }, L = lined(P, at('fore'), at('hand'), at('arm'), F);
  // ---- every joint of the hand to where the plan has it, and the flesh with it
  const from = DIGITS.map(d => d.map(k => L.to(at(k)))), goal = DIGITS.map((d, f) => d.map((_, i) => { const q = handJoint(hand, f, i); return [q[1] / 1000, q[2] / 1000, -q[0] / 1000]; })), arm = armAt('L'), kn = knuckleAt('L'), segs = new Map<number, { S: number[]; T: number[]; q: number[]; d: number[]; k: number; wide: number }>();
  DIGITS.forEach((_, f) => { for (let i = 0; i < 3; i++) { const a = [0, 1, 2].map(c => from[f][i + 1][c] - from[f][i][c]), b = [0, 1, 2].map(c => goal[f][i + 1][c] - goal[f][i][c]), la = Math.hypot(...a), lb = Math.hypot(...b), u = a.map(x => x / la), v = b.map(x => x / lb), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0], 1 + u[0] * v[0] + u[1] * v[1] + u[2] * v[2]], m = Math.hypot(...q); segs.set(f === 0 ? [arm + ARM.th1, arm + ARM.th2, kn + KNUCKLE.th3][i] : f === 1 ? [arm + ARM.in1, arm + ARM.in2, kn + KNUCKLE.in3][i] : kn + [0, 0, KNUCKLE.mi1, KNUCKLE.ri1, KNUCKLE.li1][f] + i, { S: from[f][i], T: goal[f][i], q: q.map(x => x / m), d: u, k: lb / la - 1, wide: 1 }); } });
  const roots = DIGITS.map((_, f) => [from[f][0], goal[f][0]]), o = [0, 0, 0]; for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let sum = 0, any = false; for (let k = 0; k < 4; k++) { const b = S.bone[k * n + i]; sum += S.share[k * n + i]; if (S.share[k * n + i] && (b === B.handL || segs.has(b))) any = true; } if (!any) continue; o[0] = o[1] = o[2] = 0;
    for (let k = 0; k < 4; k++) { const wt = S.share[k * n + i] / sum, b = S.bone[k * n + i], G = wt ? segs.get(b) : undefined; if (!wt) continue; if (!G) { let s = 1 / (x * x + y * y + z * z + 2e-5), a = 0, d = 0, c = 0; for (const [q, r] of roots) { const e = 1 / ((x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2 + 2e-5); s += e; a += e * (r[0] - q[0]); d += e * (r[1] - q[1]); c += e * (r[2] - q[2]); } const palm = b === B.handL ? 1 : 0; o[0] += wt * (x + a / s * palm); o[1] += wt * (y + d / s * palm); o[2] += wt * (z + c / s * palm); continue; }
      let rx = x - G.S[0], ry = y - G.S[1], rz = z - G.S[2]; const a = (rx * G.d[0] + ry * G.d[1] + rz * G.d[2]) * G.k; rx += G.d[0] * a; ry += G.d[1] * a; rz += G.d[2] * a; const [q0, q1, q2, q3] = G.q, tx = 2 * (q1 * rz - q2 * ry), ty = 2 * (q2 * rx - q0 * rz), tz = 2 * (q0 * ry - q1 * rx); o[0] += wt * (G.T[0] + rx + q3 * tx + q1 * tz - q2 * ty); o[1] += wt * (G.T[1] + ry + q3 * ty + q2 * tx - q0 * tz); o[2] += wt * (G.T[2] + rz + q3 * tz + q0 * ty - q1 * tx); }
    P[i * 3] = o[0]; P[i * 3 + 1] = o[1]; P[i * 3 + 2] = o[2];
  }
  const net = netOf()[fine ? 1 : 0], Q = fine ? round(P, 3, net, true) : P, N = normals(Q, net.tri), t = tiesOf(fine ? 1 : 0, F);
  // ---- how thick the soft side of each bone is, for whoever closes these fingers on something
  const flesh = new Float64Array(15); for (let f = 0; f < 5; f++) for (let i = 0; i < 3; i++) { const a = goal[f][i], b = goal[f][i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, down = f ? [0, -1, 0] : [-.52, -.73, -.44], m = down[0] * d[0] + down[1] * d[1] + down[2] * d[2], u = down.map((x, c) => x - d[c] * m / l2), ul = Math.hypot(...u); let most = 0; for (let v = 0; v < Q.length; v += 3) { const x = Q[v] - a[0], y = Q[v + 1] - a[1], z = Q[v + 2] - a[2], k = (x * d[0] + y * d[1] + z * d[2]) / l2; if (k < .3 || k > .75) continue; const h = (x * u[0] + y * u[1] + z * u[2]) / ul, ex = x - d[0] * k - u[0] / ul * h, ey = y - d[1] * k - u[1] / ul * h, ez = z - d[2] * k - u[2] / ul * h; if (h > most && h < .020 && ex * ex + ey * ey + ez * ez < 1.6e-5) most = h; } flesh[f * 3 + i] = most; }
  const nail = new Float32Array(n * 2); for (let i = 0; i < n; i++) { nail[i * 2] = S.nail[i] / 32; nail[i * 2 + 1] = S.nail[n + i] / 32; }
  const digit = new Uint8Array(Q.length / 3).fill(5); for (let i = 0; i < digit.length; i++) { const w = [0, 0, 0, 0, 0]; let palm = 0; for (let k = 0; k < 4; k++) { const b = t.si[i * 4 + k], v = t.sw[i * 4 + k]; if (b >= OWN.t1h && b <= OWN.t3) w[0] += v; else if (b >= ownFinger(0) && b < OWN_BACK) w[1 + Math.floor((b - ownFinger(0)) / 6)] += v; else palm += v; } let f = 0; for (let k = 1; k < 5; k++) if (w[k] > w[f]) f = k; if (w[f] > palm * .8) digit[i] = f; }
  const CELL = 4, NX = 34, NY = 30, low = new Float32Array(NX * NY).fill(9), mm = 1000 * 190 / hand.L; for (let i = 0; i < digit.length; i++) { const a = -Q[i * 3 + 2] * mm, c = Q[i * 3] * mm, x = Math.round((a + 8) / CELL), y = Math.round((c + 58) / CELL); if (x < 0 || y < 0 || x >= NX || y >= NY) continue; const o = y * NX + x; low[o] = Math.min(low[o], Q[i * 3 + 1] * mm); } for (let k = 0; k < 2; k++) { const was = low.slice(); for (let o = NX; o < low.length - NX; o++) if (was[o] > 8) { const near = [was[o - 1], was[o + 1], was[o - NX], was[o + NX]].filter(v => v < 8); if (near.length > 1) low[o] = near.reduce((x, y) => x + y, 0) / near.length; } }
  const under = (a: number, c: number): number => { const x = Math.max(0, Math.min(NX - 1.001, (a + 8) / CELL)), y = Math.max(0, Math.min(NY - 1.001, (c + 58) / CELL)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (p: number, q: number) => { const h = low[q * NX + p]; return h > 8 ? -12 : h; }; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  return { under, P: Q, N, tri: net.tri, si: t.si, sw: t.sw, flesh, digit, nail: fine ? round(nail, 2, net, false) : nail };
}
function normals(P: Float32Array, tri: Uint16Array): Float32Array { const N = new Float32Array(P.length); for (let t = 0; t < tri.length; t += 3) { const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
