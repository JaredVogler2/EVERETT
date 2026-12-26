// The left hand and arm at the full fineness of the source, for the one
// person whose hands are looked at from forty centimeters: whoever is playing.
// The town gets by with a quarter of this. The faces stay four-cornered, so
// that the game can round them off once more when there is room for it; the
// right hand is the left one in a mirror.
import { join } from 'node:path';
import { jointAt, joints } from './body.mjs';
import { readPix, sampler } from './pix.mjs';
import { basis } from './shapes.mjs';
import { packOwn } from './pack.mjs';

export function own(T, W, log = () => {}) {
  const { base } = T.src, { fv, fg, groups } = base, G = groups.indexOf('body'), n = T.n, top = (i, k) => T.of[i].reduce((s, [b, w]) => s + (k.test(b) ? w : 0), 0), limb = new Uint8Array(n); for (let i = 0; i < n; i++) if (T.R[i * 3] > 0 && T.of[i].length && top(i, /arm|wrist|metac|finger/) > .6 && T.along[i] > .42) limb[i] = 1;
  const faces = []; for (let f = 0; f < fg.length; f++) { if (fg[f] !== G) continue; const q = [0, 1, 2, 3].map(k => fv[f * 4 + k]).filter(i => i >= 0); if (q.every(i => limb[i])) faces.push(q); }
  // ---- one piece, walked outward from a fingertip, so that neighbors are written next to each other
  const at = new Map(); faces.forEach((q, f) => q.forEach(i => { (at.get(i) ?? at.set(i, []).get(i)).push(f); })); let first = 0, far = -1e9; for (const i of at.keys()) if (T.along[i] > far) { far = T.along[i]; first = i; }
  const seen = new Uint8Array(faces.length), way = [], pts = [], id = new Map(), todo = [at.get(first)[0]]; seen[todo[0]] = 1; for (let k = 0; k < todo.length; k++) { const f = todo[k]; way.push(f); for (const i of faces[f]) { if (!id.has(i)) { id.set(i, pts.length); pts.push(i); } for (const g of at.get(i)) if (!seen[g]) { seen[g] = 1; todo.push(g); } } }
  const edge = new Map(); for (const f of way) faces[f].forEach((a, j) => { const b = faces[f][(j + 1) % faces[f].length], k = Math.min(a, b) * 65536 + Math.max(a, b); edge.set(k, (edge.get(k) ?? 0) + 1); }); const rim = [...edge].filter(e => e[1] === 1).map(e => e[0]), next = new Map(); for (const k of rim) for (const [a, b] of [[Math.floor(k / 65536), k % 65536], [k % 65536, Math.floor(k / 65536)]]) (next.get(a) ?? next.set(a, []).get(a)).push(b); let loops = 0; const been = new Set(); for (const a of next.keys()) { if (been.has(a)) continue; loops++; const l = [a]; while (l.length) { const x = l.pop(); if (been.has(x)) continue; been.add(x); l.push(...next.get(x)); } }
  log('own hand:', way.length, 'of', faces.length, 'faces,', pts.length, 'points,', loops, 'open end'); if (loops !== 1) throw new Error('the hand has a hole in it');
  const O = { pts, at: new Map(), joints: {}, jointNames: [], rows: pts.length }, B = basis(T, O, { head: 0, body: 12, fine: .00012 }, (...a) => a[0] === 'body' && log(...a));
  const nail = nails(T, pts, log);
  return packOwn({ face: way.map(f => faces[f].map(i => id.get(i))), basis: B, W: pts.map(i => W[i]), rows: pts.length, nail }, log);
}

/** Where on its nail each point is: -1..1 across, 0 at the cuticle to 1 at the edge that is cut. Far from any nail, far off. */
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function nails(T, pts, log = () => {}) {
  const J = joints(T), at = n => jointAt(T, J[n + 'L'], T.plain), mask = sampler(readPix(join(T.src.dir, 'mpfb/textures/mpfb_fingernails.jpg'), 'L'), 3), { tri, tex } = T.all, P = i => [T.R[i * 3], T.R[i * 3 + 1], T.R[i * 3 + 2]], o = new Int8Array(pts.length * 2).fill(-127);
  const bones = [['th3', 'tip0'], ['in3', 'tip1'], ['mi3', 'tip2'], ['ri3', 'tip3'], ['li3', 'tip4']].map(([a, b]) => { const A = at(a), B = at(b); return { a: A, d: unit(sub(B, A)), l: Math.hypot(...sub(B, A)), got: [] }; }), near = p => { let best = null, low = 1e9; for (const b of bones) { const q = sub(p, b.a), u = Math.max(0, Math.min(b.l, dot(q, b.d))), e = Math.hypot(...sub(q, b.d.map(x => x * u))); if (e < low) { low = e; best = b; } } return [best, low]; }, reach = bones[2].l * .62;
  for (let t = 0; t < tri.length; t += 3) { if (T.R[tri[t] * 3] <= 0) continue; const p = [0, 1, 2].map(k => P(tri[t + k])); if (near(p[0])[1] > reach) continue; const uv = [0, 1, 2].map(k => [T.from[tex[t + k] * 3], T.from[tex[t + k] * 3 + 1]]); for (let i = 0; i < 8; i++) for (let j = 0; j + i < 8; j++) { const u = (i + .33) / 8, v = (j + .33) / 8, w = 1 - u - v, m = k => uv[0][k] * w + uv[1][k] * u + uv[2][k] * v; if (mask(m(0), m(1))[0] > 127) { const q = p[0].map((x, c) => x * w + p[1][c] * u + p[2][c] * v); near(q)[0].got.push(q); } } }
  const most = (l, k) => l.slice().sort((a, b) => a - b)[Math.round((l.length - 1) * k)]; for (const b of bones) { const r = b.got.map(p => { const q = sub(p, b.a), u = dot(q, b.d); return [u, sub(q, b.d.map(x => x * u))]; }); b.up = unit([0, 1, 2].map(c => r.reduce((x, e) => x + e[1][c], 0))); b.side = cross(b.up, b.d); const x = r.map(e => dot(e[1], b.side)); b.mid = (most(x, .01) + most(x, .99)) / 2; b.half = (most(x, .99) - most(x, .01)) / 2; const y = r.map(e => e[0]); b.from = most(y, .004); b.to = most(y, .996); log('nail', b.got.length, 'samples', (b.half * 200).toFixed(1), 'wide', ((b.to - b.from) * 100).toFixed(1), 'long, from', (b.from / b.l).toFixed(2), 'to', (b.to / b.l).toFixed(2)); }
  pts.forEach((i, k) => { const p = P(i), [b, e] = near(p); const q = sub(p, b.a), u = dot(q, b.d), r = sub(q, b.d.map(x => x * u)), x = (dot(r, b.side) - b.mid) / b.half, y = (u - b.from) / (b.to - b.from), put = v => Math.round(Math.max(-3.9, Math.min(3.9, v)) * 32); void e; o[k * 2] = put(x); o[k * 2 + 1] = put(y); });
  return o;
}
