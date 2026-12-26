// From MakeHuman's stance to ours. Theirs stands with the arms out, the feet
// apart and the fingers half closed; ours hangs its arms, stands on feet that
// point straight ahead, and holds its hands flat, the way the grips are
// planned. Every part turns by the same amount for everybody, about joints that
// are themselves averages of points, so the whole step is one sum and every
// shape can be carried through it exactly.
import { FINGERS, THUMB } from '../../src/render/people/plan.ts';

/** The corners of every joint cube. */
export function cubes(base) {
  const { fv, fg, groups } = base, out = {};
  for (let g = 0; g < groups.length; g++) if (groups[g].startsWith('joint-')) out[groups[g].slice(6)] = new Set();
  for (let f = 0; f < fg.length; f++) { const n = groups[fg[f]]; if (n.startsWith('joint-')) for (let k = 0; k < 4; k++) if (fv[f * 4 + k] >= 0) out[n.slice(6)].add(fv[f * 4 + k]); }
  for (const k in out) out[k] = [...out[k]]; return out;
}
// ---- places that are sums of points: [point, share] lists
export const spot = list => list.map(i => [i, 1 / list.length]);
export const blendOf = (...parts) => { const m = new Map(); for (const [l, w] of parts) for (const [i, x] of l) m.set(i, (m.get(i) ?? 0) + x * w); return [...m]; };
export const read = (v, l) => { const o = [0, 0, 0]; for (const [i, w] of l) for (let c = 0; c < 3; c++) o[c] += v[i * 3 + c] * w; return o; };

// ---- small sums with 3 by 3 turns, row by row
export const mul = (a, b) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; };
export const put = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
export const about = (x, y, z, a) => { const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
export const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** The shortest turn from one direction to another, or part of it. */
export const between = (a, b, part = 1) => { a = unit(a); b = unit(b); const c = cross(a, b), s = Math.hypot(...c); return s < 1e-9 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : about(...c, Math.atan2(s, dot(a, b)) * part); };
const frameTurn = (from, to) => { const o = new Array(9).fill(0); for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] += to[k][r] * from[k][c]; return o; };
const halfTurn = m => { const t = Math.max(-1, Math.min(1, (m[0] + m[4] + m[8] - 1) / 2)), a = Math.acos(t); return a < 1e-6 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : about(m[7] - m[5], m[2] - m[6], m[3] - m[1], a / 2); };
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

/** Arms hang this far from the side, and the forearm comes this far forward. */
const HANG = 30 * Math.PI / 180, FORE = 13 * Math.PI / 180, RAD = Math.PI / 180;
/** Stiff parts of one side, in order. */
export const PART = { up: 0, lo: 1, twist: 2, hand: 3, digit: (f, p) => 4 + f * 3 + p, thigh: 19, shin: 20, foot: 21, count: 22 };

export class Rest {
  /** weights: MakeHuman's own, by bone; plain: an ordinary adult in their stance. */
  constructor(base, plain, weights) {
    const n = plain.length / 3; this.n = n; this.cube = cubes(base); const at = this.at = {}, C = k => spot(this.cube[k]);
    this.turn = [[1, 0, 0, 0, 1, 0, 0, 0, 1]]; this.pivot = [null]; this.parent = [-1]; this.seg = Array.from({ length: n }, () => []); /** which digit a point belongs to and how far along it is: for the skin's own weights */ this.digit = [new Map(), new Map()];
    const of = {}; for (const [name, l] of Object.entries(weights)) for (const [i, w] of l) (of[i] ??= []).push([name, w]);
    const N = normals(base, plain);
    for (const [si, s, S] of [[0, 'l', 1], [1, 'r', -1]]) {
      const o = 1 + si * PART.count, J = k => read(plain, C(`${s}-${k}`)), sh = J('shoulder'), el = J('elbow'), wr = J('hand'), hi = J('upper-leg'), kn = J('knee'), an = J('ankle'), ball = read(plain, blendOf([C(`${s}-toe-2-1`), .5], [C(`${s}-toe-3-1`), .5]));
      const up = between(sub(el, sh), [S * Math.sin(HANG), -Math.cos(HANG), -0.02]), l = HANG - 0.07, fore = unit([S * Math.sin(l) * Math.cos(FORE), -Math.cos(l) * Math.cos(FORE), Math.sin(FORE)]), lo = mul(between(put(up, sub(wr, el)), fore), up);
      // The hand: a along the forearm, c (thumb side) as far forward as it can be, n out of the back.
      const knob = f => { const F = FINGERS[f], a = C(`${s}-finger-${f + 1}-1`), b = C(`${s}-finger-${f + 1}-2`), len = Math.hypot(...sub(read(plain, a), read(plain, b))) * 10 * 10, r = F.l[0] * 0.98 / (len / 1); return blendOf([a, r], [b, 1 - r]); };
      const root = {}, W = C(`${s}-hand`); for (let f = 1; f < 5; f++) root[f] = knob(f);
      const mid = root[2], a0 = unit(sub(read(plain, mid), wr)); let c0 = sub(read(plain, root[1]), read(plain, root[4])); c0 = unit(add(c0, a0, -dot(c0, a0))); const n0 = S > 0 ? cross(c0, a0) : cross(a0, c0);
      const a1 = fore, c1 = unit([-a1[2] * a1[0], -a1[2] * a1[1], 1 - a1[2] * a1[2]]), n1 = S > 0 ? cross(c1, a1) : cross(a1, c1), hand = frameTurn([a0, c0, n0], [a1, c1, n1]), world = p => add(add([a1[0] * p[0], a1[1] * p[0], a1[2] * p[0]], c1, p[1]), n1, p[2]);
      root[0] = blendOf([W, 1 - .05], [mid, .05], [root[1], .33], [root[4], -.33]);
      const knots = [0, 1, 2, 3, 4].map(f => [root[f], C(`${s}-finger-${f + 1}-2`), C(`${s}-finger-${f + 1}-3`), C(`${s}-finger-${f + 1}-4`)]); this[`knots${si}`] = knots;
      const twist = mul(halfTurn(mul(hand, transpose(lo))), lo), T = this.turn, P = this.pivot, Q = this.parent; T.push(up, lo, twist, hand); P.push(C(`${s}-shoulder`), C(`${s}-elbow`), C(`${s}-elbow`), W); Q.push(0, o, o, o + 1);
      for (let f = 0; f < 5; f++) for (let p = 0; p < 3; p++) {
        const d0 = put(hand, sub(read(plain, knots[f][p + 1]), read(plain, knots[f][p]))), aim = f ? [Math.cos(FINGERS[f].spread * RAD), Math.sin(FINGERS[f].spread * RAD), 0] : [0, 1, 2].map(i => THUMB.p[p + 1][i] - THUMB.p[p][i]); let m = mul(between(d0, world(aim)), hand);
        if (f === 0) { // the thumb's nail has to look where the plan says
          if (p === 0) this.nail ??= {}; const nail = this.nail[si] ??= thumbNail(plain, N, of, si, knots[0], read), d = unit(world([0, 1, 2].map(i => THUMB.p[3][i] - THUMB.p[2][i]))), was = put(m, nail), flat = v => unit(add(v, d, -dot(v, d))), x = flat(was), y = flat(world(THUMB.up)), ang = Math.atan2(dot(cross(x, y), d), dot(x, y)); m = mul(about(...unit(world(aim)), ang * [0.35, 0.85, 1][p]), m); this.roll = ang / RAD;
        }
        T.push(m); P.push(knots[f][p]); Q.push(p ? o + PART.digit(f, p - 1) : o + PART.hand);
      }
      const th = between(sub(kn, hi), [-S * 0.030, -1, 0.012]), sn = between(sub(an, kn), [-S * 0.004, -1, -0.03]), dir = sub(ball, an), ft = about(0, 1, 0, -Math.atan2(dir[0], dir[2]) + S * 0.05); T.push(th, sn, ft); P.push(C(`${s}-upper-leg`), C(`${s}-knee`), C(`${s}-ankle`)); Q.push(0, o + PART.thigh, o + PART.shin);
      this[`frame${si}`] = [a1, c1, n1]; this.world = world;
      // ---- how each point is shared out
      const kn0 = knots.map(k => k.map(j => read(plain, j))), H = i => { const p = sub([plain[i * 3], plain[i * 3 + 1], plain[i * 3 + 2]], wr); return [dot(p, a0) * 100, dot(p, c0) * 100, dot(p, n0) * 100]; }, knotH = kn0.map(k => k.map(p => { const q = sub(p, wr); return [dot(q, a0) * 100, dot(q, c0) * 100, dot(q, n0) * 100]; })), len = knotH.map(k => [0, 1, 2].map(i => Math.hypot(...sub(k[i + 1], k[i])))); this[`knotH${si}`] = knotH;
      for (let i = 0; i < n; i++) {
        const l = of[i]; if (!l) continue; let g = [0, 0, 0, 0, 0], palm = 0; const mine = S > 0 ? '.L' : '.R'; for (const [b, w] of l) { if (!b.endsWith(mine)) continue; const m = /^finger(\d)-/.exec(b); if (m) g[+m[1] - 1] += w; else if (/^(wrist|metacarpal)/.test(b)) palm += w; }
        const all = palm + g.reduce((a, b) => a + b, 0); if (all <= 0) continue; const p = H(i), dorsal = N[i * 3] * n0[0] + N[i * 3 + 1] * n0[1] + N[i * 3 + 2] * n0[2], v = ease(-0.75, 0.75, dorsal), out = [];
        // Flesh of the palm above a knuckle goes some of the way with the finger over it.
        const near = [1, 2, 3, 4].map(f => Math.exp(-(((p[1] - knotH[f][0][1]) / 8.5) ** 2))), sum = near.reduce((a, b) => a + b, 0) || 1, beyond = ease(55, 78, p[0]) * (1 - ease(38, 52, p[1])); let rest = 1;
        for (let f = 0; f < 5; f++) {
          const m = f ? g[f] / all + palm / all * near[f - 1] / sum * beyond : g[0] / all; if (m < 1e-4) continue; const k = knotH[f], L = len[f]; let x = 0, bestD = 1e9; for (let q = 0; q < 3; q++) { const d = sub(k[q + 1], k[q]), e = sub(p, k[q]); let t = dot(e, d) / (L[q] * L[q]); t = q === 0 ? Math.min(1, t) : q === 2 ? Math.max(0, t) : Math.max(0, Math.min(1, t)); const w = Math.hypot(...sub(e, d.map(z => z * t))); if (w < bestD) { bestD = w; x = (q > 0 ? L[0] : 0) + (q > 1 ? L[1] : 0) + t * L[q]; } }
          const [l1, l2] = L, w1 = f ? mix(ease(9, 27, x), ease(-11, 9, x), v) : ease(2, 30, x), w2 = ease(l1 - 6.5, l1 + 6.5, x), w3 = ease(l1 + l2 - 5.5, l1 + l2 + 5.5, x); out.push([f, 0, m * w1 * (1 - w2)], [f, 1, m * w1 * w2 * (1 - w3)], [f, 2, m * w1 * w2 * w3]); rest -= m * w1;
        }
        this.digit[si].set(i, { share: all, hand: Math.max(0, rest), out: out.filter(e => e[2] > 1e-4), h: p, dorsal });
      }
      for (let i = 0; i < n; i++) { const l = of[i]; if (!l) continue; const mine = S > 0 ? '.L' : '.R', D = this.digit[si].get(i), sg = this.seg[i]; for (const [b, w] of l) { if (!b.endsWith(mine)) continue; if (/^upperarm/.test(b)) sg.push([o, w]); else if (/^lowerarm01/.test(b)) sg.push([o + 1, w]); else if (/^lowerarm02/.test(b)) sg.push([o + 2, w]); else if (/^upperleg/.test(b)) sg.push([o + PART.thigh, w]); else if (/^lowerleg/.test(b)) sg.push([o + PART.shin, w]); else if (/^(foot|toe)/.test(b)) sg.push([o + PART.foot, w]); } if (D) { sg.push([o + PART.hand, D.share * D.hand]); for (const [f, p, w] of D.out) sg.push([o + PART.digit(f, p), D.share * w]); } }
    }
    for (let i = 0; i < n; i++) { const t = this.seg[i].reduce((a, e) => a + e[1], 0); if (t < 0.9999) this.seg[i].push([0, 1 - t]); else if (t > 1.0001) for (const e of this.seg[i]) e[1] /= t; }
  }
  /** Where each stiff part goes, for a body of this shape. */
  parts(v) { const { turn: R, pivot, parent } = this, T = [[0, 0, 0]]; for (let g = 1; g < R.length; g++) { const j = read(v, pivot[g]), q = parent[g], w = add(put(R[q], j), T[q]); T.push(sub(w, put(R[g], j))); } return T; }
  apply(v) {
    const T = this.parts(v), R = this.turn, out = new Float64Array(v.length);
    for (let i = 0; i < this.n; i++) { const p = [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]]; for (const [g, w] of this.seg[i]) { const q = put(R[g], p), t = T[g]; for (let c = 0; c < 3; c++) out[i * 3 + c] += w * (q[c] + t[c]); } } return out;
  }
  /** A place made of points, carried stiffly along with one part. */
  carry(v, list, part, T = this.parts(v)) { return add(put(this.turn[part], read(v, list)), T[part]); }
}
export const transpose = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
/** Smooth normals of the source mesh. */
export function normals(base, v) { const { fv } = base, N = new Float64Array(v.length); for (let f = 0; f < fv.length / 4; f++) { const a = fv[f * 4], b = fv[f * 4 + 1], c = fv[f * 4 + 2], d = fv[f * 4 + 3], P = i => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], n = d >= 0 ? cross(sub(P(c), P(a)), sub(P(d), P(b))) : cross(sub(P(b), P(a)), sub(P(c), P(a))); for (const i of d >= 0 ? [a, b, c, d] : [a, b, c]) for (let k = 0; k < 3; k++) N[i * 3 + k] += n[k]; } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
/** The side of the last joint of the thumb that is flattest and faces away from the fingers: that is where the nail is. */
function thumbNail(v, N, of, side, knots, read) {
  const a = read(v, knots[2]), b = read(v, knots[3]), d = unit(sub(b, a)), l = Math.hypot(...sub(b, a)), bend = unit(cross(sub(read(v, knots[2]), read(v, knots[1])), sub(b, a))), guess = unit(cross(d, bend)); let s = [0, 0, 0];
  for (const i in of) { if (!of[i].some(([n, w]) => n === (side ? 'finger1-3.R' : 'finger1-3.L') && w > .6)) continue; const p = sub([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], a), t = dot(p, d) / l, n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; if (t < .35 || t > .95) continue; const k = dot(n, guess); if (k > .82) s = add(s, n, k * k); } return unit(add(s, d, -dot(s, d)));
}
