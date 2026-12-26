// Every body as a sum. MakeHuman mixes ninety-six kinds of people; we keep the
// few dozen directions in which people really differ, one set for heads and
// one for the rest, and the numbers that turn a mix of kinds into those
// directions. Then come the features that make a face somebody's own, and the
// movements of a face, each only where it moves.
import { reroute } from './box.mjs';
import { addTo, macros } from './mh.mjs';
import { dice, eigen, joints, jointAt, kinds, PLAIN, ZONES } from './body.mjs';
import { NAMES } from './bones.mjs';

/** Points in the order they are stored: what the far figure needs first, then the middling, then the near, then the hull. */
export function order(T) {
  for (const l of T.levels) reroute(l, l.zone);
  const seen = new Map(), pts = [], corners = new Map(), cor = [], ends = [], cEnds = [];
  for (const l of [...T.levels].reverse()) { l.tri.forEach((p, k) => { if (!seen.has(p)) { seen.set(p, pts.length); pts.push(p); } }); ends.unshift(pts.length); l.tri.forEach((p, k) => { const c = p + ':' + l.tex[k]; if (!corners.has(c)) { corners.set(c, cor.length); cor.push([seen.get(p), l.tex[k]]); } }); cEnds.unshift(cor.length); }
  const skin = pts.length; for (const p of [...T.hull, ...T.skirt]) if (!seen.has(p)) { seen.set(p, pts.length); pts.push(p); }
  const J = joints(T), jn = [...NAMES.filter(n => J[n]), ...Object.keys(J).filter(n => !NAMES.includes(n))];
  return { pts, at: seen, skin, corners: cor, cornerAt: corners, ends, cEnds, joints: J, jointNames: jn, rows: pts.length + jn.length };
}

/** Rest places of all rows, metres, for a shape of the source. */
export function rowsOf(T, O, v) { const p = T.rest.parts(v), all = T.rest.apply(v), out = new Float64Array(O.rows * 3); O.pts.forEach((i, r) => { for (let c = 0; c < 3; c++) out[r * 3 + c] = all[i * 3 + c] * .1; }); O.jointNames.forEach((n, j) => { const q = jointAt(T, O.joints[n], v, p); for (let c = 0; c < 3; c++) out[(O.pts.length + j) * 3 + c] = q[c] * .1; }); return out; }

export function basis(T, O, { head = 28, body = 22, fine = .0002 } = {}, log = () => {}) {
  const names = kinds(T), base = rowsOf(T, O, T.src.base.v), D = names.map(n => { const v = Float64Array.from(T.src.base.v); addTo(v, T.src.target(n), 1); const r = rowsOf(T, O, v); for (let i = 0; i < r.length; i++) r[i] -= base[i]; return r; }), K = names.length, at = new Map(names.map((n, i) => [n, i]));
  // ---- a town's worth of people
  const rnd = dice(1741), crowd = [], bell = () => (rnd() + rnd() + rnd()) / 1.5 - 1; for (let s = 0; s < 700; s++) { const years = s % 7 === 0 ? 1 + rnd() * 11 : 1 + rnd() * 93, age = years <= 25 ? Math.max(0, (years - 1) / 48) : .5 + (years - 25) / 130, r = [rnd(), rnd(), rnd()].map(x => x < .35 ? 0 : x * x), m = { male: rnd() < .8 ? Math.round(rnd()) : rnd(), age, muscle: clamp(.5 + bell() * .42), weight: clamp(.52 + bell() * .5), african: r[0], asian: r[1], caucasian: r[2] + 1e-3 }, w = new Float64Array(K); for (const [n, x] of macros(m)) w[at.get(n)] += x; crowd.push(w); }
  const mean = new Float64Array(K); for (const w of crowd) for (let k = 0; k < K; k++) mean[k] += w[k] / crowd.length; const C = new Float64Array(K * K); for (const w of crowd) for (let i = 0; i < K; i++) { const a = w[i] - mean[i]; if (a) for (let j = 0; j < K; j++) C[i * K + j] += a * (w[j] - mean[j]) / crowd.length; }
  const E = eigen(C, K), L = new Float64Array(K * K); for (let j = 0; j < K; j++) { const s = Math.sqrt(Math.max(0, E.values[j])); for (let i = 0; i < K; i++) L[i * K + j] = E.vectors[j][i] * s; }
  // ---- which rows are the head, and how much each matters
  const zones = new Map(); for (const l of T.levels) l.zone.forEach((z, t) => { for (let k = 0; k < 3; k++) { const p = O.at.get(l.tri[t * 3 + k]); if (!zones.has(p) || ZONES[z] === 'head') zones.set(p, ZONES[z]); } });
  const isHead = new Uint8Array(O.rows), care = new Float64Array(O.rows).fill(1); for (let r = 0; r < O.rows; r++) { const z = zones.get(r); if (z && ['head', 'ear', 'socket', 'mouth', 'teethU', 'teethL', 'tongue'].includes(z)) { isHead[r] = 1; care[r] = z === 'head' ? 1 + 3 * Math.max(0, T.N[O.pts[r] * 3 + 2]) : .4; } else if (z === 'hand') care[r] = .8; else if (r >= O.pts.length) { const n = O.jointNames[r - O.pts.length]; if (/^(head|jaw|eye|iris)/.test(n)) { isHead[r] = 1; care[r] = 20; } else care[r] = 8; } }
  const mean3 = Float64Array.from(base); for (let k = 0; k < K; k++) if (mean[k]) for (let i = 0; i < mean3.length; i++) mean3[i] += D[k][i] * mean[k];
  const blocks = [[1, head], [0, body]].map(([h, want]) => {
    const rows = []; for (let r = 0; r < O.rows; r++) if (isHead[r] === h) rows.push(r); const A = new Float64Array(K * K); for (let i = 0; i < K; i++) for (let j = i; j < K; j++) { let s = 0; const a = D[i], b = D[j]; for (const r of rows) s += care[r] * (a[r * 3] * b[r * 3] + a[r * 3 + 1] * b[r * 3 + 1] + a[r * 3 + 2] * b[r * 3 + 2]); A[i * K + j] = A[j * K + i] = s; }
    const M = (X, Y) => { const o = new Float64Array(K * K); for (let i = 0; i < K; i++) for (let k = 0; k < K; k++) { const x = X[i * K + k]; if (x) for (let j = 0; j < K; j++) o[i * K + j] += x * Y[k * K + j]; } return o; }, Tr = X => { const o = new Float64Array(K * K); for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) o[i * K + j] = X[j * K + i]; return o; }, AL = M(A, L), Bm = M(Tr(L), AL), e = eigen(Bm, K), comps = [];
    for (let c = 0; c < want; c++) { const lam = e.values[c], y = e.vectors[c], a = new Float64Array(K); for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) a[i] += L[i * K + j] * y[j]; const s = 1 / Math.sqrt(lam); for (let i = 0; i < K; i++) a[i] *= s; const U = new Float64Array(rows.length * 3); for (let k = 0; k < K; k++) if (a[k]) rows.forEach((r, q) => { for (let x = 0; x < 3; x++) U[q * 3 + x] += D[k][r * 3 + x] * a[k]; }); const f = new Float64Array(K); for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) f[i] += a[j] * A[j * K + i]; /* f . (w - mean) is how much of this direction a mix has */ let big = 0; for (const x of U) big = Math.max(big, Math.abs(x)); let most = 0; for (const w of crowd) { let x = 0; for (let k = 0; k < K; k++) x += f[k] * (w[k] - mean[k]); most = Math.max(most, Math.abs(x)); }
      /* written down no finer than anybody could see in whoever has most of it: a twelfth of a millimetre on a head, a fifth on a body */ const need = Math.ceil(big * most / (h ? .00008 : fine)), wide = need > 127, top = Math.max(6, Math.min(32767, need)), q = (wide ? Int16Array : Int8Array).from(U, x => Math.round(x / big * top)); comps.push({ q, big, wide, f: f.map(x => x * big / top), lam }); }
    return { rows, comps };
  });
  // ---- how good is it?
  const err = []; for (let s = 0; s < 120; s++) { const w = crowd[s * 5], p = Float64Array.from(base), q = Float64Array.from(mean3); for (let k = 0; k < K; k++) if (w[k]) for (let i = 0; i < p.length; i++) p[i] += D[k][i] * w[k]; for (const b of blocks) for (const c of b.comps) { let x = 0; for (let k = 0; k < K; k++) x += c.f[k] * (w[k] - mean[k]); b.rows.forEach((r, i) => { for (let y = 0; y < 3; y++) q[r * 3 + y] += c.q[i * 3 + y] * x; }); } blocks.forEach((b, h) => { let sum = 0, top = 0; for (const r of b.rows) { const d = Math.hypot(p[r * 3] - q[r * 3], p[r * 3 + 1] - q[r * 3 + 1], p[r * 3 + 2] - q[r * 3 + 2]); sum += d; top = Math.max(top, d); } (err[h] ??= []).push([sum / b.rows.length, top]); }); }
  blocks.forEach((b, h) => { const m = err[h].reduce((a, e) => a + e[0], 0) / err[h].length, x = err[h].map(e => e[1]).sort((a, c) => a - c); log(h ? 'body' : 'head', b.rows.length, 'rows', b.comps.length, 'directions,', b.comps.filter(c => c.wide).length, 'of them fine, off by', (m * 1000).toFixed(2), 'mm, worst point', (x[Math.floor(x.length * .5)] * 1000).toFixed(2), 'mm in half of them,', (x[x.length - 1] * 1000).toFixed(2), 'at most'); });
  return { names, base, mean, mean3, blocks, isHead, zones, D };
}
const clamp = x => Math.max(0, Math.min(1, x));

/** Features of a face: [name, less, more]. A * stands for both sides. */
const P = (dir, n, a = 'decr', b = 'incr') => [n, a ? `${dir}/${n}-${a}` : null, b ? `${dir}/${n}-${b}` : null], E = (n, a, b) => ['eye-' + n, a ? `eyes/*-eye-${n}-${a}` : null, b ? `eyes/*-eye-${n}-${b}` : null], X = (d, n, a = 'decr', b = 'incr') => [n, `${d}/*-${n}-${a}`, `${d}/*-${n}-${b}`];
export const FEATURES = [
  P('nose', 'nose-hump'), P('nose', 'nose-scale-horiz'), P('nose', 'nose-scale-vert'), P('nose', 'nose-scale-depth'), P('nose', 'nose-volume'), P('nose', 'nose-point', 'down', 'up'), P('nose', 'nose-point-width'), P('nose', 'nose-nostrils-width'), P('nose', 'nose-nostrils-angle', 'down', 'up'), P('nose', 'nose-curve', 'concave', 'convex'), P('nose', 'nose-greek'), P('nose', 'nose-width1'), P('nose', 'nose-width2'), P('nose', 'nose-width3'), P('nose', 'nose-base', 'down', 'up'), P('nose', 'nose-flaring'), P('nose', 'nose-septumangle'), P('nose', 'nose-trans', 'down', 'up'),
  P('mouth', 'mouth-scale-horiz'), P('mouth', 'mouth-scale-vert'), P('mouth', 'mouth-upperlip-volume'), P('mouth', 'mouth-lowerlip-volume'), P('mouth', 'mouth-upperlip-height'), P('mouth', 'mouth-lowerlip-height'), P('mouth', 'mouth-cupidsbow'), P('mouth', 'mouth-angles', 'down', 'up'), P('mouth', 'mouth-trans', 'down', 'up'), ['mouth-out', 'mouth/mouth-trans-backward', 'mouth/mouth-trans-forward'], P('mouth', 'mouth-philtrum-volume'), P('mouth', 'mouth-dimples', 'in', 'out'), P('mouth', 'mouth-laugh-lines', 'in', 'out'),
  E('scale', 'decr', 'incr'), E('trans', 'in', 'out'), ['eye-high', 'eyes/*-eye-trans-down', 'eyes/*-eye-trans-up'], E('corner1', 'down', 'up'), E('corner2', 'down', 'up'), E('height1', 'decr', 'incr'), E('height2', 'decr', 'incr'), E('height3', 'decr', 'incr'), E('bag', 'decr', 'incr'), E('eyefold', 'down', 'up'), E('eyefold-angle', 'down', 'up'), E('epicanthus', 'out', 'in'), E('push1', 'in', 'out'), E('push2', 'in', 'out'),
  P('chin', 'chin-bones'), P('chin', 'chin-height'), P('chin', 'chin-jaw-drop'), P('chin', 'chin-prognathism'), P('chin', 'chin-prominent'), P('chin', 'chin-width'), P('chin', 'chin-cleft'), ['chin-triangle', null, 'chin/chin-triangle'],
  X('cheek', 'cheek-bones'), X('cheek', 'cheek-inner'), X('cheek', 'cheek-trans', 'down', 'up'), X('cheek', 'cheek-volume'),
  X('ears', 'ear-scale'), X('ears', 'ear-wing'), X('ears', 'ear-lobe'), X('ears', 'ear-rot', 'backward', 'forward'), X('ears', 'ear-trans', 'down', 'up'), X('ears', 'ear-scale-vert'), ['ear-shape', 'ears/*-ear-shape-round', 'ears/*-ear-shape-pointed'],
  P('eyebrows', 'eyebrows-angle', 'down', 'up'), P('eyebrows', 'eyebrows-trans', 'down', 'up'), ['eyebrows-out', 'eyebrows/eyebrows-trans-backward', 'eyebrows/eyebrows-trans-forward'],
  P('forehead', 'forehead-nubian'), P('forehead', 'forehead-scale-vert'), P('forehead', 'forehead-temple'), P('forehead', 'forehead-trans', 'backward', 'forward'),
  P('head', 'head-age'), P('head', 'head-fat'), P('head', 'head-scale-horiz'), P('head', 'head-scale-vert'), P('head', 'head-scale-depth'), P('head', 'head-back-scale-depth'), ['head-oval', null, 'head/head-oval'], ['head-round', null, 'head/head-round'], ['head-square', null, 'head/head-square'], ['head-rectangular', null, 'head/head-rectangular'], ['head-triangular', 'head/head-invertedtriangular', 'head/head-triangular'], ['head-diamond', null, 'head/head-diamond'],
  P('neck', 'neck-double'), P('neck', 'neck-scale-horiz'), P('neck', 'neck-scale-depth'),
  ...['brown-1', 'eye-3', 'eye-7', 'nose-1', 'nose-4', 'mouth-1', 'mouth-2', 'jaw-1', 'jaw-3', 'cheek-1', 'ear-1'].map(n => ['asym-' + n, `asym/asym-${n}-l`, `asym/asym-${n}-r`]),
  P('torso', 'torso-scale-horiz'), P('stomach', 'stomach-tone'), P('hip', 'hip-scale-horiz'), P('torso', 'measure-shoulder-dist'),
];
/** The movements of a face, in the order the game knows them: ARKit's fifty-two, then fourteen mouths for sounds. */
export const UNITS = ['browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'cheekPuff', 'cheekSquintLeft', 'cheekSquintRight', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight', 'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight', 'jawForward', 'jawLeft', 'jawOpen', 'jawRight', 'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel', 'mouthLeft', 'mouthLowerDownLeft', 'mouthLowerDownRight', 'mouthPressLeft', 'mouthPressRight', 'mouthPucker', 'mouthRight', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'mouthSmileLeft', 'mouthSmileRight', 'mouthStretchLeft', 'mouthStretchRight', 'mouthUpperUpLeft', 'mouthUpperUpRight', 'noseSneerLeft', 'noseSneerRight'];
export const MOUTHS = ['aa_02', 'ao_03', 'ey_eh_uh_04', 'er_05', 'y_iy_ih_ix_06', 'w_uw_07', 'l_14', 's_z_15', 'sh_ch_jh_zh_16', 'th_dh_17', 'f_v_18', 'd_t_n_19', 'k_g_ng_20', 'p_b_m_21'];

/** One change of shape, only the rows it moves: numbers of 1/127 of its largest step, but no finer than a tenth of a millimetre. */
export function sparse(T, O, add, floor = .00018) {
  const zero = new Float64Array(T.n * 3), v = Float64Array.from(T.plain); add(v); const a = rowsOf(T, O, T.plain0 ??= T.plain), b = rowsOf(T, O, v); let big = 0; for (let i = 0; i < a.length; i++) { b[i] -= a[i]; big = Math.max(big, Math.abs(b[i])); } void zero; big = Math.max(big, .0127);
  const rows = [], q = []; for (let r = 0; r < O.rows; r++) { if (Math.max(Math.abs(b[r * 3]), Math.abs(b[r * 3 + 1]), Math.abs(b[r * 3 + 2])) < floor) continue; rows.push(r); for (let c = 0; c < 3; c++) q.push(Math.round(b[r * 3 + c] / big * 127)); } return { rows, q, big };
}
export function features(T, O, log = () => {}) {
  const pair = n => { if (!n) return null; const l = n.includes('*') ? [n.replace('*', 'l'), n.replace('*', 'r')] : [n]; return sparse(T, O, v => l.forEach(x => { const t = T.src.target(x); if (!t) throw new Error('no target ' + x); addTo(v, t, 1); })); }, out = FEATURES.map(([name, a, b]) => ({ name, less: pair(a), more: pair(b) })); let n = 0; for (const f of out) for (const s of [f.less, f.more]) if (s) n += s.rows.length; log(out.length, 'features,', n, 'moves'); return out;
}
export function units(T, O, log = () => {}) {
  const get = n => T.src.pack(MOUTHS.includes(n) ? `visemes01/targets/visemes/${n}.target` : `faceunits01/targets/faceunits/${n}.target`), out = [...UNITS, ...MOUTHS].map(n => ({ name: n, ...sparse(T, O, v => addTo(v, get(n), 1), .00025) })); log(out.length, 'face units,', out.reduce((s, u) => s + u.rows.length, 0), 'moves, largest', out.reduce((s, u) => Math.max(s, u.rows.length), 0)); return out;
}
void PLAIN;
