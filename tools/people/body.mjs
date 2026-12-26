// The people themselves: which corners of MakeHuman's mesh we keep, how they
// hang on our joints, and the few dozen numbers that every body, every age and
// every face is made of.
import { shape, addTo, macros } from './mh.mjs';
import { Rest, PART, read, spot, blendOf, normals, sub, dot, add } from './rest.mjs';
import { place } from './atlas.mjs';
import { slim } from './slim.mjs';
import { BONE, NAMES } from './bones.mjs';
import { join } from 'node:path';
import { readPix } from './pix.mjs';

export const PLAIN = { male: .5, age: .5, muscle: .5, weight: .5, african: 1, asian: 1, caucasian: 1 };
/** Triangles for each zone of skin, near, middling and far. Nobody shows all of them at once. */
export const WANT = [[3300, 560, 130, 160, 250, 500, 1640, 390, 430, 84, 84, 32], [640, 96, 24, 16, 60, 120, 296, 116, 104, 0, 0, 0], [152, 14, 4, 2, 14, 36, 56, 40, 26, 0, 0, 0]];
/** How much the care for each zone has to be bent for that to come out (found by `node tools/people/build.mjs <source> --tune`). */
export const TUNED = [[3.63, 12.7, .401, .419, .0456, .3, 1.38, .0121, .217, 10.4, 34.3, .716], [5.15, 23.6, 1.75, .0958, .0282, .515, 1.55, .0364, .222, 1e-6, 1e-6, 1e-6], [6.8, 95.4, 43.6, 2.78e-8, .0409, 1.02, 2.53, .0813, .729, 1e-6, 1e-6, 1e-6]];
export const ZONES = ['head', 'ear', 'socket', 'mouth', 'neck', 'arm', 'hand', 'leg', 'foot', 'teethU', 'teethL', 'tongue'];
const Z = Object.fromEntries(ZONES.map((z, i) => [z, i]));
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Numbers of a symmetrical matrix, largest first, by turning one pair at a time. */
export function eigen(A, n) {
  const a = Float64Array.from(A), v = new Float64Array(n * n); for (let i = 0; i < n; i++) v[i * n + i] = 1;
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i * n + j] ** 2; let tr = 0; for (let i = 0; i < n; i++) tr += a[i * n + i] ** 2; if (off < 1e-22 * tr) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { const g = a[p * n + q]; if (Math.abs(g) < 1e-300) continue; const th = (a[q * n + q] - a[p * n + p]) / (2 * g), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c; for (let k = 0; k < n; k++) { const x = a[k * n + p], y = a[k * n + q]; a[k * n + p] = c * x - s * y; a[k * n + q] = s * x + c * y; } for (let k = 0; k < n; k++) { const x = a[p * n + k], y = a[q * n + k]; a[p * n + k] = c * x - s * y; a[q * n + k] = s * x + c * y; } for (let k = 0; k < n; k++) { const x = v[k * n + p], y = v[k * n + q]; v[k * n + p] = c * x - s * y; v[k * n + q] = s * x + c * y; } }
  }
  const o = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[j * n + j] - a[i * n + i]); return { values: o.map(i => a[i * n + i]), vectors: o.map(i => Float64Array.from({ length: n }, (_, k) => v[k * n + i])) };
}

/** A small die of the build's own, so that the same data comes out every time. */
export const dice = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d); seed = Math.imul(seed ^ seed >>> 12, 0x297a2d39); seed ^= seed >>> 15; return (seed >>> 0) / 4294967296; };

export function template(src, log = () => {}, tuned = TUNED) {
  const { base } = src, { fv, ft, fg, groups } = base, plain = shape(src, PLAIN), weights = src.weights('default'), rest = new Rest(base, plain, weights), R = rest.apply(plain), N = normals(base, R), n = src.count, twin = src.mirror(), G = k => groups.indexOf(k);
  const top = (l, k) => l.reduce((s, [b, w]) => s + (k.test(b) ? w : 0), 0), of = Array.from({ length: n }, () => []); for (const [b, l] of Object.entries(weights)) for (const [i, w] of l) of[i].push([b, w]);
  // ---- how far down a limb a point lies: 0 shoulder or hip, 1 elbow or knee, 2 wrist or ankle
  const J = (k, seg) => rest.carry(plain, spot(rest.cube[k]), seg), along = new Float64Array(n).fill(-1), limb = (i, a, b, c) => { const p = [R[i * 3], R[i * 3 + 1], R[i * 3 + 2]], u = sub(b, a), v = sub(c, b), s = dot(sub(p, a), u) / dot(u, u), t = dot(sub(p, b), v) / dot(v, v); return s < 1 && t < 0.0001 + (s - 1) * 0 || s < .92 ? Math.min(s, 1) : 1 + Math.max(0, t); };
  const bones = [0, 1].map(s => { const o = 1 + s * PART.count, q = s ? 'r' : 'l'; return { sh: J(`${q}-shoulder`, o), el: J(`${q}-elbow`, o), wr: J(`${q}-hand`, o + 1), hi: J(`${q}-upper-leg`, o + PART.thigh), kn: J(`${q}-knee`, o + PART.thigh), an: J(`${q}-ankle`, o + PART.shin) }; });
  for (let i = 0; i < n; i++) { const s = R[i * 3] >= 0 ? 0 : 1, a = top(of[i], /arm|wrist|metac|finger/), l = top(of[i], /leg|foot|toe/), b = bones[s]; if (a > .5) along[i] = limb(i, b.sh, b.el, b.wr); else if (l > .5) along[i] = limb(i, b.hi, b.kn, b.an); }
  // ---- which patches of skin anybody will ever see
  const cl = J('l-clavicle', 0), tri = [], tex = [], zone = [], uv = [], from = [], keyOf = new Map(), corner = (part, t, right) => { const k = part + ':' + t + (right ? 'r' : ''); let c = keyOf.get(k); if (c === undefined) { c = uv.length / 2; keyOf.set(k, c); const p = place(part, base.vt[t * 2], base.vt[t * 2 + 1], right); uv.push(p[0], p[1]); from.push(base.vt[t * 2], base.vt[t * 2 + 1], right ? 1 : 0); } return c; };
  const flat = (a, b, c) => { const p = i => [R[i * 3], R[i * 3 + 1], R[i * 3 + 2]], u = sub(p(b), p(a)), v = sub(p(c), p(a)); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); };
  const split = (f, z, part, right) => { const q = [0, 1, 2, 3].map(k => fv[f * 4 + k]), t = [0, 1, 2, 3].map(k => ft[f * 4 + k]).map((x, k) => q[k] < 0 ? -1 : part ? corner(part, x, right) : 0), put = (a, b, c) => { tri.push(q[a], q[b], q[c]); tex.push(t[a], t[b], t[c]); zone.push(z); }; if (q[3] < 0) { put(0, 1, 2); return; } const D = (i, j) => Math.hypot(R[q[i] * 3] - R[q[j] * 3], R[q[i] * 3 + 1] - R[q[j] * 3 + 1], R[q[i] * 3 + 2] - R[q[j] * 3 + 2]); if (D(0, 2) <= D(1, 3) + 1e-6) { put(0, 1, 2); put(0, 2, 3); } else { put(0, 1, 3); put(1, 2, 3); } };
  const ears = readPix(join(src.dir, 'mpfb/textures/mpfb_ears.jpg'), 'L'), isEar = (u, v) => ears.data[Math.min(ears.h - 1, Math.floor((1 - v) * ears.h)) * ears.w + Math.min(ears.w - 1, Math.floor(u * ears.w))] > 100;
  // The right shin's picture lies beside the feet's, so a face on the right is judged by the one opposite.
  const faceKey = l => [...l].sort((a, b) => a - b).join(), faceAt = new Map(); for (let f = 0; f < fg.length; f++) faceAt.set(faceKey([0, 1, 2, 3].map(k => fv[f * 4 + k]).filter(i => i >= 0)), f);
  const isFoot = (f, q, right) => { const g = right ? faceAt.get(faceKey(q.map(i => twin[i]))) ?? f : f, t = ft[g * 4]; return base.vt[t * 2] > .19 && base.vt[t * 2] < .367 && base.vt[t * 2 + 1] < .1695; };
  const body = G('body'); for (let f = 0; f < fg.length; f++) {
    const q = [0, 1, 2, 3].map(k => fv[f * 4 + k]).filter(i => i >= 0), t = ft[f * 4], u = base.vt[t * 2], v = base.vt[t * 2 + 1], right = q.reduce((s, i) => s + R[i * 3], 0) < 0;
    if (fg[f] === G('helper-upper-teeth')) { split(f, Z.teethU, null); continue; } if (fg[f] === G('helper-lower-teeth')) { split(f, Z.teethL, null); continue; } if (fg[f] === G('helper-tongue')) { split(f, Z.tongue, null); continue; } if (fg[f] !== body) continue;
    if (u > .64 && v > .148 && !q.some(i => top(of[i], /arm|wrist|metac|finger|shoulder|clavicle/) > .5)) split(f, isEar(u, v) ? Z.ear : Z.head, 'head'); else if (u < .16 && v > .546 && v < .634 && q.every(i => top(of[i], /arm|leg|spine/) < .1)) split(f, Z.socket, 'socket', right); else if (u > .757 && v < .137 && !q.some(i => top(of[i], /wrist|metac|finger/) > .3)) split(f, Z.mouth, 'mouth'); else if (u > .36 && u < .764 && v < .1975 && q.some(i => top(of[i], /wrist|metac|finger/) > .3)) split(f, Z.hand, 'hand', right); else if (isFoot(f, q, right) && q.some(i => top(of[i], /foot|toe/) > .2)) split(f, Z.foot, 'foot', right);
    else { const A = q.every(i => top(of[i], /arm|wrist/) > .92 && along[i] > .28), L = q.every(i => top(of[i], /leg|foot/) > .9 && along[i] > .5), K = q.every(i => { const y = R[i * 3 + 1] - cl[1] - .3; return Math.hypot(R[i * 3] / 1.35, Math.min(0, y) / (R[i * 3 + 2] > .1 ? 1.05 : .75)) < 1; }); /* a bib as deep as an open collar */ if (A) split(f, Z.arm, 'arm', right); else if (L) split(f, Z.leg, 'leg', right); else if (K) split(f, Z.neck, 'neck'); }
  }
  const count = z => zone.filter(x => x === z).length; log('source triangles', ZONES.map((z, i) => z + ' ' + count(i)).join(', '));

  // ---- shapes to be judged by: very different people, and faces that move
  const F = k => src.pack(`faceunits01/targets/faceunits/${k}.target`), who = (m, ...units) => { const v = shape(src, { ...PLAIN, african: 0, asian: 0, ...m }); for (const [u, w] of units) addTo(v, F(u), w); const p = rest.apply(v); for (let i = 0; i < p.length; i++) p[i] *= .1; return p; };
  const S = [who({ male: .5 }), who({ male: 1, age: .62, weight: .7 }, ['jawOpen', .8]), who({ male: 0, age: .9 }, ['eyeBlinkLeft', 1], ['eyeBlinkRight', 1]), who({ male: 1, african: 1, caucasian: 0 }, ['mouthSmileLeft', 1], ['mouthSmileRight', 1], ['browInnerUp', 1]), who({ male: 0, age: .15, asian: 1 }, ['mouthPucker', 1], ['browDownLeft', 1], ['browDownRight', 1])];
  // ---- care: eyelids and lips first, then the rest of the face, then what a sleeve or a head of hair will cover
  const eye = J('l-eye', 0), lips = J('mouth', 0), care = [0, 1, 2].map(stage => { const tune = tuned[stage]; const c = new Float64Array(n).fill(1), zoneOf = new Map(); for (let t = 0; t < zone.length; t++) for (let k = 0; k < 3; k++) { const i = tri[t * 3 + k], z = zoneOf.get(i); if (z === undefined || z === Z.mouth) zoneOf.set(i, zone[t]); }
    for (const [i, z] of zoneOf) { const x = Math.abs(R[i * 3]), y = R[i * 3 + 1], z3 = R[i * 3 + 2], de = Math.hypot((x - eye[0]) * .8, (y - eye[1]) * 1.25), dm = Math.hypot(x * .7, (y - lips[1] + .1) * 1.2), front = ease(-.1, .5, z3 - eye[2] + .55); let k = 1;
      if (z === Z.head) { k = [1.0, .8, 1][stage] + front * [3.2, 2.4, 1.5][stage] * ease(1.5, .7, Math.abs(y - eye[1] + .35)); if (front > .3) k += [26, 7, 1][stage] * ease(.36, .10, de) + [13, 5, 12][stage] * ease(.42, .12, dm); if (y > eye[1] + .75 || front < .1 && y > eye[1] - .7) k *= [.32, .4, 1][stage]; }
      else if (z === Z.ear) k = [1.7, .6, .15][stage]; else if (z === Z.socket) k = [.6, .2, .05][stage]; else if (z === Z.mouth) k = [.10, .02, .001][stage]; else if (z === Z.neck) k = [.8, .5, .3][stage]; else if (z === Z.arm) k = [.35, .4, .5][stage]; else if (z === Z.hand) k = [1.35, 1.1, .8][stage]; else if (z === Z.leg) k = [.35, .4, .5][stage]; else if (z === Z.foot) k = [.10, .2, .3][stage]; else if (z === Z.teethU || z === Z.teethL) k = [1.1, .02, .001][stage]; else k = [.03, .003, .0005][stage]; c[i] = k * tune[z]; } return c; });
  const lev = slim({ tri, tex, shapes: S, care: care[0], careAt: [null, care[1], care[2]], twin, uv: Float64Array.from(uv), want: WANT.map(w => w.reduce((a, b) => a + b, 0)), log });
  const zoneAt = new Map(); for (let t = 0; t < zone.length; t++) for (let k = 0; k < 3; k++) { const c = tri[t * 3 + k] * 8192 * 4 + tex[t * 3 + k]; zoneAt.set(c + ':' + zone[t], 1); }
  // A triangle's zone, from the corners it still has.
  const zoneSets = new Map(); for (let t = 0; t < zone.length; t++) for (let k = 0; k < 3; k++) { const i = tri[t * 3 + k]; (zoneSets.get(i) ?? zoneSets.set(i, new Set()).get(i)).add(zone[t]); }
  const zoneOf = (a, b, c) => { for (const z of zoneSets.get(a)) if (zoneSets.get(b).has(z) && zoneSets.get(c).has(z) && z !== Z.mouth) return z; for (const z of zoneSets.get(a)) if (zoneSets.get(b).has(z) && zoneSets.get(c).has(z)) return z; return [...zoneSets.get(a)][0]; };
  const levels = lev.map(l => ({ tri: l.tri, tex: l.tex, zone: Array.from({ length: l.tri.length / 3 }, (_, t) => zoneOf(l.tri[t * 3], l.tri[t * 3 + 1], l.tri[t * 3 + 2])) })); for (const l of levels) log('level', l.zone.length, ZONES.map((z, i) => z + ' ' + l.zone.filter(x => x === i).length).join(', '));

  // ---- the smooth hull that clothes are tied to, and the skirt round it
  const hullOf = (names, goal) => { const T = []; for (let f = 0; f < fg.length; f++) if (names.includes(groups[fg[f]])) { const q = [0, 1, 2, 3].map(k => fv[f * 4 + k]); T.push(q[0], q[1], q[2]); if (q[3] >= 0) T.push(q[0], q[2], q[3]); } return slim({ tri: T, tex: T.map(() => 0), shapes: [S[0], S[1], S[4]], care: new Float64Array(n).fill(1), twin, want: [goal] })[0].tri; };
  const hull = hullOf(['helper-tights'], 1900), skirt = hullOf(['helper-skirt'], 420); log('hull', hull.length / 3, 'skirt', skirt.length / 3);
  return { src, plain, rest, R, N, twin, uv, from, all: { tri, tex, zone }, levels, hull, skirt, along, of, bones, n, S };
}

// ---------------------------------------------------------------- joints
/** The foremost point of the eyeball that MakeHuman's lids are fitted round. */
const POLE = 14607;
/** Every joint as a place on the body and the stiff part it moves with. */
export function joints(T) {
  const { rest } = T, C = k => spot(rest.cube[k]), out = {}, put = (name, seg, ...parts) => { out[name] = parts.map(([k, w]) => [typeof k === 'string' ? C(k) : k, seg, w]); };
  put('hips', 0, ['pelvis', .75], ['spine-4', .25]); put('spine', 0, ['spine-4', .5], ['spine-3', .5]); put('chest', 0, ['spine-2', .5], ['spine-1', .5]); put('neck', 0, ['neck', .85], ['spine-1', .15]); put('head', 0, ['head', 1]);
  for (const [q, s, o] of [['L', 'l', 1], ['R', 'r', 1 + PART.count]]) {
    const g = k => `${s}-${k}`; put('clav' + q, 0, [g('clavicle'), 1]); for (const n of ['sho', 'arm']) put(n + q, 0, [g('shoulder'), 1]); for (const n of ['elb', 'fore']) put(n + q, o, [g('elbow'), 1]); out['twi' + q] = [[C(g('elbow')), o, .45], [C(g('hand')), o + 1, .55]]; put('hand' + q, o + 1, [g('hand'), 1]);
    const k = rest['knots' + (q === 'L' ? 0 : 1)], D = (f, p) => o + PART.digit(f, p); [['th1', 0, 0], ['th2', 0, 1], ['th3', 0, 2], ['in1', 1, 0], ['in2', 1, 1], ['in3', 1, 2], ['mi1', 2, 0], ['mi2', 2, 1], ['mi3', 2, 2], ['ri1', 3, 0], ['ri2', 3, 1], ['ri3', 3, 2], ['li1', 4, 0], ['li2', 4, 1], ['li3', 4, 2]].forEach(([n, f, p]) => { out[n + q] = [[k[f][p], p ? D(f, p - 1) : o + PART.hand, 1]]; });
    for (const [n, p] of [['fi1', 0], ['fi2', 1]]) out[n + q] = [2, 3, 4].map(f => [k[f][p], p ? D(f, p - 1) : o + PART.hand, 1 / 3]);
    for (let f = 0; f < 5; f++) out[`tip${f}` + q] = [[k[f][3], D(f, 2), 1]];
    for (const n of ['hip', 'leg']) put(n + q, 0, [g('upper-leg'), 1]); for (const n of ['kne', 'shin']) put(n + q, o + PART.thigh, [g('knee'), 1]); put('foot' + q, o + PART.shin, [g('ankle'), 1]); put('toe' + q, o + PART.foot, [g('toe-2-1'), .5], [g('toe-3-1'), .5]);
    put('eye' + q, 0, [g('eye'), 1]); put('iris' + q, 0, [[[q === 'L' ? POLE : T.twin[POLE], 1]], 1]); // a point on the eyeball: how far it is from the middle says how large it is
  }
  return out;
}
export const jointAt = (T, list, v, parts) => { let o = [0, 0, 0]; for (const [l, seg, w] of list) o = add(o, T.rest.carry(v, l, seg, parts), w); return o; };

// ---------------------------------------------------------------- the shapes
/** What every kind of person adds to the plain one, over a chosen list of points and joints. */
export function kinds(T) {
  const names = []; for (const r of ['african', 'asian', 'caucasian']) for (const g of ['female', 'male']) for (const a of ['baby', 'child', 'young', 'old']) names.push(`macrodetails/${r}-${g}-${a}`);
  for (const g of ['female', 'male']) for (const a of ['baby', 'child', 'young', 'old']) for (const u of ['minmuscle', 'averagemuscle', 'maxmuscle']) for (const w of ['minweight', 'averageweight', 'maxweight']) names.push(`macrodetails/universal-${g}-${a}-${u}-${w}`); return names;
}
/** Displacements of the rest pose for a change of the source's shape. */
export function carried(T, target, w = 1) { const v = new Float64Array(T.n * 3); addTo(v, target, w); return v; }
void NAMES; void BONE; void read; void blendOf; void clamp; void macros;
