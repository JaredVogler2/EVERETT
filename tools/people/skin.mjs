// Skin. The CC0 photographs of skin that come with MakeHuman are laid on our
// own sheet and divided by their mean tone, so that what is left is only how
// light and how red each place is: the tone itself is the person's own. Beside
// them lie maps of where lips, scalp, beard, nails and thin places are, made
// from the shape of the plain head, and a few small repeating patterns.
import { join } from 'node:path';
import { readdirSync } from 'node:fs';
import { readPix, sampler, paint, flood, spread } from './pix.mjs';
import { normalsOf, hit, clamp, ease } from './tailor.mjs';
import { dice, ZONES } from './body.mjs';
import { browAt } from './hair.mjs';

const Z = Object.fromEntries(ZONES.map((z, i) => [z, i])), TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, lin = Float32Array.from({ length: 256 }, (_, i) => { const x = i / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
/** The six photographs that everybody's skin is mixed from: young, middling and old, of women and of men. */
export const SKINS = [['young', 'female'], ['middleage', 'female'], ['old', 'female'], ['young', 'male'], ['middleage', 'male'], ['old', 'male']];

/** Rays against a pile of triangles, sorted into boxes. */
export class Boxes {
  constructor(P, tri) { const n = tri.length / 3, id = Array.from({ length: n }, (_, i) => i), mid = id.map(t => [0, 1, 2].map(k => (P[tri[t * 3] * 3 + k] + P[tri[t * 3 + 1] * 3 + k] + P[tri[t * 3 + 2] * 3 + k]) / 3)); const make = l => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const t of l) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const x = P[tri[t * 3 + j] * 3 + k]; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); } if (l.length <= 6) return { lo, hi, l }; const ax = [0, 1, 2].sort((a, b) => hi[b] - lo[b] - hi[a] + lo[a])[0], s = [...l].sort((a, b) => mid[a][ax] - mid[b][ax]), m = s.length >> 1; return { lo, hi, a: make(s.slice(0, m)), b: make(s.slice(m)) }; }; this.root = make(id); this.P = P; this.tri = tri; }
  /** The nearest thing a ray meets within `far`, or null. */
  ray(o, r, far) { let best = far, found = null; const inv = r.map(x => 1 / (Math.abs(x) < 1e-12 ? 1e-12 : x)), go = b => { let t0 = 0, t1 = best; for (let k = 0; k < 3; k++) { const a = (b.lo[k] - o[k]) * inv[k], c = (b.hi[k] - o[k]) * inv[k]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t0 > t1) return; if (b.l) { for (const t of b.l) { const h = hit(o, r, this.P, this.tri[t * 3], this.tri[t * 3 + 1], this.tri[t * 3 + 2]); if (h !== null && h > 1e-5 && h < best) { best = h; found = h; } } } else { go(b.a); go(b.b); } }; go(this.root); return found; }
}
/** How open to the sky every point is, 0..1. */
export function openness(P, tri, pts, N, far = .07, count = 96) { const B = new Boxes(P, tri), out = new Map(); for (const i of pts) { const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], u = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let s = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; const l = Math.hypot(...s); s = s.map(x => x / l); const t = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]], o = [0, 1, 2].map(k => P[i * 3 + k] + n[k] * .0006); let sum = 0; for (let q = 0; q < count; q++) { const z = Math.sqrt(1 - (q + .5) / count), r = Math.sqrt(1 - z * z), a = q * 2.39996, d = [0, 1, 2].map(k => s[k] * Math.cos(a) * r + t[k] * Math.sin(a) * r + n[k] * z), h = B.ray(o, d, far); sum += h === null ? 1 : ease(0, far, h) * .8; } out.set(i, sum / count); } return out; }

/** What lies under every texel of the sheet: where in the photographs, where on the body, which way out, which zone. */
export function ground(T, size) {
  const n = size * size, g = { size, u: new Float32Array(n).fill(-1), v: new Float32Array(n), x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), nz: new Float32Array(n), ny: new Float32Array(n), nx: new Float32Array(n), zone: new Int8Array(n).fill(-1), open: new Float32Array(n), known: new Uint8Array(n) }, { tri, tex, zone } = T.all, R = T.R.map(x => x * .1), deep = new Float32Array(n).fill(-9), N = normalsOf(R, tri), list = new Set(); tri.forEach((p, k) => { if (zone[k / 3 | 0] <= Z.foot) list.add(p); }); const O = openness(R, tri, list, N);
  for (let t = 0; t < zone.length; t++) { if (zone[t] > Z.foot) continue; const c = [0, 1, 2].map(k => tex[t * 3 + k]), p = [0, 1, 2].map(k => tri[t * 3 + k]); if (T.from[c[0] * 3 + 2]) continue; paint(c.flatMap(i => [T.uv[i * 2] * size, (1 - T.uv[i * 2 + 1]) * size]), size, size, (o, a, b, d, dp) => { if (dp <= deep[o]) return; deep[o] = dp; const m = (A, s, k) => a * A[p[0] * s + k] + b * A[p[1] * s + k] + d * A[p[2] * s + k]; g.u[o] = a * T.from[c[0] * 3] + b * T.from[c[1] * 3] + d * T.from[c[2] * 3]; g.v[o] = a * T.from[c[0] * 3 + 1] + b * T.from[c[1] * 3 + 1] + d * T.from[c[2] * 3 + 1]; g.x[o] = m(R, 3, 0); g.y[o] = m(R, 3, 1); g.z[o] = m(R, 3, 2); g.nx[o] = m(N, 3, 0); g.ny[o] = m(N, 3, 1); g.nz[o] = m(N, 3, 2); g.open[o] = a * (O.get(p[0]) ?? 1) + b * (O.get(p[1]) ?? 1) + d * (O.get(p[2]) ?? 1); g.zone[o] = zone[t]; g.known[o] = 1; }, 1.1); } return g;
}

const hash = (x, y, z = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c), g = q => mix(mix(hash(i, j, q), hash(i + 1, j, q), u), mix(hash(i, j + 1, q), hash(i + 1, j + 1, q), u), v); return mix(g(k), g(k + 1), w); };

/** Three pictures of four planes each: [lips, scalp, beard, going bald], [thin, nails, freckles, open], [brow, flush, wet, palm]. */
export function masks(T, h, g) {
  const { size } = g, n = size * size, M = [0, 1, 2].map(() => new Float32Array(n * 4)), tex = join(T.src.dir, 'mpfb/textures'), look = f => sampler(readPix(join(tex, f), 'L'), 4), lips = look('mpfb_lips.jpg'), nf = look('mpfb_fingernails.jpg'), nt = look('mpfb_toenails.jpg'), eye = h.J.eyeL, rnd = dice(77);
  const spots = Array.from({ length: 900 }, () => { const a = (rnd() + rnd() - 1) * 1.35, y = h.eye + mix(-.055, .055, rnd()), r = h.tl.far([0, y, .03], [Math.sin(a), 0, Math.cos(a)], h.fine) ?? .1; return [Math.sin(a) * r, y, .03 + Math.cos(a) * r, .0006 + .0011 * rnd() ** 2, .35 + .65 * rnd()]; }), cells = new Map(), C = .006; for (const s of spots) { const k = [0, 1, 2].map(i => Math.floor(s[i] / C)).join(); (cells.get(k) ?? cells.set(k, []).get(k)).push(s); }
  for (let o = 0; o < n; o++) {
    if (!g.known[o]) continue; const z = g.zone[o], p = [g.x[o], g.y[o], g.z[o]], u = g.u[o], v = g.v[o], wob = (noise3(p[0] * 160, p[1] * 160, p[2] * 160) - .5) * 2, face = z <= Z.ear, set = (m, k, x) => { M[m][o * 4 + k] = clamp(x); };
    set(1, 3, g.open[o]); if (face || z === Z.mouth) set(0, 0, lips(u, v)[0] / 255);
    if (face) {
      const [a, f] = h.polar(p), y0 = h.line(a), over = f < 1.05 ? 1 : (p[1] - y0) / .045; set(0, 1, .5 + .5 * clamp(over + wob * .045, -1, 1));
      // Hair leaves the temples first, then the crown, then the middle, and never the sides and the back.
      const d = Math.abs(a), temple = Math.exp(-(((d - .72) / .34) ** 2) - ((f - 1.02) / .26) ** 2), crown = Math.exp(-((Math.hypot(p[0], p[2] + .045) / .036) ** 2)) * ease(1.6, .6, f), front = ease(1.35, .7, d) * ease(.2, .75, f), top = ease(1.18, .75, f + Math.max(0, d - 1.3) * .22); set(0, 3, clamp(Math.max(temple, crown * .82, front * .62, top * .45) * ease(1.32, 1.05, f + Math.max(0, d - 1.0) * .3)) + wob * .02);
      // Beard: jaw, chin, lip and the front of the neck.
      const e = h.eye, mouth = h.J.lipU[1], hi = d < .30 ? mouth - .012 : mix(mouth - .008, e - .006, ease(.38, .86, d)), rear = mix(.90, 1.20, ease(e - .020, e - .070, p[1])), chin = ease(hi + .010, hi - .010, p[1] + wob * .005) * ease(e - .175, e - .150, p[1]) * ease(rear + .12, rear - .05, d), lip = Math.exp(-(((p[1] - mouth - .0095) / .0062) ** 2)) * ease(.40, .27, Math.abs(p[0]) / .1) * ease(.05, .09, p[2]), sole = Math.exp(-((p[0] / .010) ** 2) - ((p[1] - (mouth - .0195)) / .005) ** 2); set(0, 2, Math.max(chin, lip, sole * .8) * (1 - lips(u, v)[0] / 255));
      set(1, 0, Math.max(.25 * ease(.02, .0, Math.abs(p[1] - e + .042)) * ease(.022, .010, Math.abs(p[0])) * ease(.12, .135, p[2]), .8 * ease(.0125, .006, Math.hypot(Math.abs(p[0]) - eye[0], (p[1] - e) * 1.4) - .012)));
      const cell = [0, 1, 2].map(i => Math.floor(p[i] / C)); let fr = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const s of cells.get([cell[0] + i, cell[1] + j, cell[2] + k].join()) ?? []) fr = Math.max(fr, s[4] * ease(s[3] * 1.35, s[3] * .55, Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]))); set(1, 2, fr * ease(.075, .02, Math.abs(p[1] - e + .018)));
      const x = Math.abs(p[0]), t = (x - .0085) / .0475, by = e + browAt(clamp(t)); set(2, 0, ease(-.10, .06, t) * ease(1.06, .80, t) * ease(.0062, .0015, Math.abs(p[1] - by) + .0015 * ease(.5, 1, t)) * ease(.07, .1, p[2]));
      set(2, 1, Math.max(Math.exp(-(((x - .043) / .017) ** 2) - ((p[1] - e + .040) / .019) ** 2) * .9 * ease(.05, .08, p[2]), Math.exp(-((x / .013) ** 2) - ((p[1] - e + .040) / .013) ** 2) * ease(.115, .135, p[2]), .5 * Math.exp(-((x / .02) ** 2) - ((p[1] - mouth + .042) / .012) ** 2)));
      set(2, 2, Math.max(ease(.0152, .0128, Math.hypot(x - eye[0], (p[1] - e + .001) * 1.75)) * ease(-.2, .6, g.open[o] < .75 ? 1 : 0), .55 * lips(u, v)[0] / 255 * ease(.75, .45, g.open[o])));
    }
    if (z === Z.ear) { set(1, 0, .95); set(2, 1, .55); set(0, 1, 0); set(0, 2, 0); set(1, 2, 0); } if (z === Z.socket) set(2, 1, .7); if (z === Z.mouth) { set(2, 2, 1); set(1, 0, .7); }
    if (z === Z.hand) { set(1, 1, nf(u, v)[0] / 255); const palm = ease(-.12, .40, palmar(T, g, o)); set(2, 3, palm); set(1, 0, .35 * ease(.55, .95, g.open[o])); set(2, 1, .25); }
    if (z === Z.foot) { set(1, 1, nt(u, v)[0] / 255); set(2, 3, ease(.2, .7, -g.ny[o])); }
  }
  for (const m of M) settle(m, 4, g); return M;
}
/** Fill the open floor of a sheet: round the teeth with what the teeth have, everywhere else with skin. */
export function settle(m, n, g) {
  const { size } = g, N = size * size, wet = Uint8Array.from(g.known, (x, o) => x && g.zone[o] === Z.mouth ? 1 : 0), dry = Uint8Array.from(g.known, (x, o) => x && g.zone[o] !== Z.mouth ? 1 : 0), a = flood(Float32Array.from(m), n, size, size, dry), b = spread(Float32Array.from(m), n, size, size, g.known, 8) ?? m; let ring = wet; for (let s = 0; s < 8; s++) { const r = Uint8Array.from(ring); for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) { const o = y * size + x; if (!r[o] && (ring[o - 1] || ring[o + 1] || ring[o - size] || ring[o + size])) r[o] = 1; } ring = r; }
  for (let o = 0; o < N; o++) if (!g.known[o]) { const f = ring[o] ? b : a; for (let c = 0; c < n; c++) m[o * n + c] = f[o * n + c]; } return m;
}
/** How far a place looks out of the palm rather than out of the back of the hand. */
const palmar = (T, g, o) => { const n = T.rest.frame0[2]; return -(g.nx[o] * n[0] + g.ny[o] * n[1] + g.nz[o] * n[2]); };

/** One photograph on our sheet: [how light, how red], 1 and 0 being the mean of the face. */
export function sheet(T, h, g, M, [age, sex], log = () => {}) {
  const { size } = g, n = size * size, name = `${age}_caucasian_${sex}`, dir = join(T.src.packs, 'makehuman_system_assets_cc0/skins', name), pic = readPix(join(dir, readdirSync(dir).find(f => /diffuse.*\.png$/.test(f))), 'RGB'), at = sampler(pic, 1), rgb = new Float32Array(n * 3);
  for (let o = 0; o < n; o++) if (g.known[o]) { const c = at(g.u[o], g.v[o]); for (let k = 0; k < 3; k++) rgb[o * 3 + k] = lin[Math.round(c[k])]; }
  const mean = [0, 0, 0]; let c = 0; for (let o = 0; o < n; o++) if (g.zone[o] === 0 && M[0][o * 4] < .05 && M[0][o * 4 + 1] < .1 && g.z[o] > .05 && M[2][o * 4] < .05 && g.open[o] > .8) { c++; for (let k = 0; k < 3; k++) mean[k] += rgb[o * 3 + k]; } for (let k = 0; k < 3; k++) mean[k] /= c; log(name, 'mean', mean.map(x => (x * 255).toFixed(0)).join(' '));
  const lum = new Float32Array(n), red = new Float32Array(n), m0 = (mean[0] * .3 + mean[1] * .6 + mean[2] * .1); for (let o = 0; o < n; o++) if (g.known[o]) { const r = rgb[o * 3] / mean[0], q = rgb[o * 3 + 1] / mean[1], l = (rgb[o * 3] * .3 + rgb[o * 3 + 1] * .6 + rgb[o * 3 + 2] * .1) / m0; lum[o] = l; red[o] = clamp(Math.log(Math.max(.02, r) / Math.max(.02, q)), -.6, 1.2); }
  // Hands, arms and feet have their own light in the photographs: bring each to its own mean, then let palms be palms.
  for (const zs of [Z.socket, Z.neck, Z.arm, Z.hand, Z.leg, Z.foot].map(z => [z])) { let s = 0, q = 0, k = 0; for (let o = 0; o < n; o++) if (zs.includes(g.zone[o]) && M[1][o * 4 + 1] < .1) { s += lum[o]; q += red[o]; k++; } if (!k) continue; s /= k; q /= k; const want = zs[0] === Z.socket ? .85 : 1, wr = zs[0] === Z.socket ? .22 : zs[0] === Z.hand ? .05 : 0; for (let o = 0; o < n; o++) if (zs.includes(g.zone[o])) { lum[o] = lum[o] / s * want; red[o] += wr - q; } }
  // The scalp is shaved here, and brows and beard are taken off as far as they are painted on.
  const soft = blur(lum, g, 26), sred = blur(red, g, 26); for (let o = 0; o < n; o++) if (g.zone[o] === 0) { const side = ease(.45, .75, Math.abs(Math.atan2(g.x[o], g.z[o] - h.c[2]))), s = ease(mix(.20, .06, side), mix(.50, .28, side), M[0][o * 4 + 1]); if (s) { const near = lum[o] / Math.max(.05, soft[o]); lum[o] = mix(lum[o], 1.0 + (near - 1) * mix(.35, .12, side), s); red[o] = mix(red[o], .02 + (red[o] - sred[o]) * .3, s); } }
  return { lum, red };
}
/** A wide soft mean that stays within what is known. */
function blur(a, g, r) { const { size: S } = g, w = Float32Array.from(g.known), x = Float32Array.from(a, (v, i) => v * w[i]), pass = (src, step, line) => { const o = new Float32Array(src.length); for (let j = 0; j < S; j++) { let s = 0; const at = i => src[j * line + i * step]; for (let i = -r; i < S; i++) { if (i + r < S) s += at(i + r); if (i - r - 1 >= 0) s -= at(i - r - 1); if (i >= 0) o[j * line + i * step] = s; } } return o; }; let A = x, W = w; for (let k = 0; k < 2; k++) { A = pass(pass(A, 1, S), S, 1); W = pass(pass(W, 1, S), S, 1); } return A.map((v, i) => W[i] ? v / W[i] : 0); }
