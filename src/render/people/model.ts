// From a look to somebody. A shape is drawn out of everybody's shapes, set to
// their height, its hands laid on the plan that every grip is worked out on;
// then the clothes are put on from the inside out, the hair is grown, and
// whatever cannot be seen is left out. Numbers in, numbers out: no scene, no
// clock, no chance that is not their own. It runs in a worker.
import type { Look, Pronoun } from '../../core/cast.ts';
import type { FigureOptions } from './types.ts';
import { ARM, B, BONES, KNUCKLE, NAMES, SKINNED, armAt, knuckleAt, legAt } from './bones.ts';
import { body, garment, hairFile, hairStyle, BODY, CLOTH, wearFile, type Garment, type Stock } from './data.ts';
import { carry, faceYears, headFor, rest, younger } from './carriage.ts';
import { shapeOf } from './faces.ts';
import { grow, weigh, type Under } from './locks.ts';
import { grown, type Body, type Face } from './measure.ts';
import { mold, normalsOf, upright } from './mold.ts';
import { PART, Pile, type Lump } from './pile.ts';
import { FINGERS, THUMB, handJoint, handShape, type HandShape } from './plan.ts';
import { clamp, mix, ramp } from './rig.ts';
import { nearTri, PLAIN, unitMap } from './units.ts';
import { dressed, hairOf, outside, pieces, type Worn } from './wear.ts';
import { whoIs, type Who } from './who.ts';

export interface SculptOptions extends FigureOptions { pron?: Pronoun; temper?: readonly number[] }
export interface Sculpted {
  lump: Lump;
  /** Rest position of every joint, the knuckles too, metres. */ joints: Float32Array;
  body: Body; who: Who; face: Face; hand: HandShape; worn: Worn[]; hair: { scalp: string | null; beard: string | null; brow: string };
  /** Metres: crown, front of the eyes above the floor, and which way each hand lies at rest: fingers, thumb, back. */
  height: number; eye: [number, number, number]; frames: { L: Float32Array; R: Float32Array };
  /** Each eyeball: middle and radius, metres; and how much larger this head is than the one the face moves were measured on. */ balls: Float32Array; big: number; /** how far the lids stand open above and below the middle of each eye, as angles on the ball */ lids: number[]; /** half the width of an iris, as an angle on the ball */ iris: number;
  years: number; triangles: number[];
}
/** Every file that has to be here before somebody can be shaped. */
export const needs = (o: SculptOptions): string[] => { const who = whoIs(o.look, o.age, o.seed, o.pron, o.temper), { scalp, beard, brow } = hairOf(o.look, who, o.age); return [BODY, ...[scalp, beard, brow, 'lashes'].filter(n => n !== null).map(hairFile), ...pieces(o.look, who, o.age).map(wearFile)]; };

// ------------------------------------------------------------- worked out once
interface Lore { /** rows by what they are for */ head: number[]; feet: [number[], number[]]; /** features of the face */ nose: number; chin: number; low: number; lip: number; side: number; /** per row of skin: the nearest points of the hull and their shares, and how much further off than usual they are */ by: Uint16Array; share: Float32Array; gap: Float32Array; /** points of the hull round the forearms */ fore: number[]; hullAt: Uint16Array; /** per hull point: is it trunk, and which limb */ trunk: Uint8Array; hand: { row: number; side: 0 | 1 }[]; /** skin round the eyes */ lids: number[]; /** per corner: how much of the sheet a metre takes; per row: how tightly the skin is bent, and how much light comes through */ dens: Uint8Array; bend: Uint8Array; thin: Uint8Array; /** per row: how much of the sky a tooth sees */ deep: Uint8Array; /** per row: part of an arm or a hand */ arms: Uint8Array; /** per row: 1 on the head, 0 from the root of the neck down */ skull: Float32Array }
let lore: Lore | null = null;
function known(): Lore {
  if (lore) return lore; const S = body(), p = mold(PLAIN), tri = S.tri[0], ends = S.levels[0], zone = new Int8Array(S.skin).fill(-1); let k = 0; for (let t = 0; t < tri.length; t++) { while (t >= ends[k]) k++; const r = S.corner[tri[t]]; if (zone[r] < 0) zone[r] = k; }
  const z = (n: string) => S.zones.indexOf(n), of = (...n: string[]) => { const s = n.map(z), o: number[] = []; for (let r = 0; r < S.skin; r++) if (s.includes(zone[r])) o.push(r); return o; }, head = of('head'), foot = of('foot'), best = (l: number[], f: (r: number) => number) => l.reduce((a, r) => f(r) > f(a) ? r : a, l[0]), X = (r: number) => p[r * 3], Y = (r: number) => p[r * 3 + 1], Z = (r: number) => p[r * 3 + 2], ey = p[S.jointAt.eyeL * 3 + 1];
  const mid = head.filter(r => Math.abs(X(r)) < .004), nose = best(mid.filter(r => Y(r) < ey - .01 && Y(r) > ey - .06), Z), lipsIn = of('mouth'), lip = best(lipsIn.filter(r => Math.abs(X(r)) < .006), Z), chin = best(mid.filter(r => Y(r) < Y(lip) - .02 && Y(r) > Y(lip) - .06), Z), low = best(mid.filter(r => Z(r) > Z(chin) - .03 && Y(r) < Y(lip)), r => -Y(r)), side = best(head.filter(r => Math.abs(Y(r) - ey - .02) < .02), X);
  // Which bit of the hull each piece of skin lies under.
  const pts = S.pts, by = new Uint16Array(S.skin * 3), share = new Float32Array(S.skin * 3), gap = new Float32Array(S.skin), limb = (r: number) => { const x = X(r); return x; }; void limb; const only: number[] = [], inHead = new Set(S.head), inSkirt = new Set(S.skirt); for (const r of pts) if (!inHead.has(r) && !inSkirt.has(r) || r < S.skin && inHead.has(r)) only.push(r);
  for (let r = 0; r < S.skin; r++) { const d = [9, 9, 9], q = [0, 0, 0]; for (const h of only) { const e = (X(h) - X(r)) ** 2 + (Y(h) - Y(r)) ** 2 + (Z(h) - Z(r)) ** 2; if (e < d[2]) { if (e < d[0]) { d[2] = d[1]; q[2] = q[1]; d[1] = d[0]; q[1] = q[0]; d[0] = e; q[0] = h; } else if (e < d[1]) { d[2] = d[1]; q[2] = q[1]; d[1] = e; q[1] = h; } else { d[2] = e; q[2] = h; } } } let sum = 0; const w = d.map(e => 1 / (e + 2e-6)); for (const x of w) sum += x; for (let c = 0; c < 3; c++) { by[r * 3 + c] = q[c]; share[r * 3 + c] = w[c] / sum; } gap[r] = Math.max(0, Math.hypot(...[0, 1, 2].map(k => q.reduce((a, h, c) => a + p[h * 3 + k] * w[c] / sum, 0) - p[r * 3 + k])) - .010); }
  const trunk = new Uint8Array(S.rows), sx = p[S.jointAt.armL * 3], hy = p[S.jointAt.hipL * 3 + 1], sh = p[S.jointAt.armL * 3 + 1]; for (const r of S.hull) { const x = Math.abs(X(r)), y = Y(r); if (y > hy - .06 && y < sh + .02 && x < sx - Math.max(0, .02 + (sh - y) * -.05)) trunk[r] = 1; }
  // arms hang clear of the ribs: anything past the armpit line is an arm
  const ax = p[S.jointAt.armL * 3], ay = sh, ex = p[S.jointAt.elbL * 3], eyy = p[S.jointAt.elbL * 3 + 1]; for (const r of S.hull) if (trunk[r]) { const x = Math.abs(X(r)), y = Y(r), t = (ay - y) / (ay - eyy), line = ax + (ex - ax) * t - .052; if (y < ay - .05 && x > line) trunk[r] = 0; }
  const hand: Lore['hand'] = []; for (const r of of('hand', 'arm')) { let is = 0; for (let c = 0; c < 4; c++) { const b = S.bone[r * 4 + c]; if (S.share[r * 4 + c] && (b >= B.handL && b <= B.fi2L || b >= B.handR && b <= B.fi2R || b >= BONES)) is = 1; } if (is) hand.push({ row: r, side: X(r) > 0 ? 0 : 1 }); }
  const lids = head.concat(of('socket')).filter(r => { const a = Math.abs(X(r)) - p[S.jointAt.eyeL * 3], b = Y(r) - ey, c = Z(r) - p[S.jointAt.eyeL * 3 + 2]; return Math.hypot(a, b, c) < .024; });
  const fore: number[] = []; S.pts.forEach((r, i) => { const s = X(r) > 0 ? 'L' : 'R', a = S.jointAt['elb' + s] * 3, b = S.jointAt['hand' + s] * 3, d = [0, 1, 2].map(c => p[b + c] - p[a + c]), q = [0, 1, 2].map(c => p[r * 3 + c] - p[a + c]), l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, u = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / l2; if (u > .3 && u < .8 && Math.hypot(...q.map((x, c) => x - d[c] * u)) < .08) fore.push(i); });
  // How large the skin is drawn on its sheet, and how tightly it is bent.
  const area = new Float64Array(S.corner.length), sheet = new Float64Array(S.corner.length); for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]], A = S.corner[a] * 3, B2 = S.corner[b] * 3, C2 = S.corner[c] * 3, e = [0, 1, 2].map(i => p[B2 + i] - p[A + i]), f = [0, 1, 2].map(i => p[C2 + i] - p[A + i]), m = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]), n = Math.abs((S.u[b] - S.u[a]) * (S.v[c] - S.v[a]) - (S.u[c] - S.u[a]) * (S.v[b] - S.v[a])) / 8191 ** 2; if (n > .2) continue; for (const i of [a, b, c]) { area[i] += m; sheet[i] += n; } }
  const dens = Uint8Array.from(area, (m, i) => Math.max(1, Math.min(255, Math.round(Math.sqrt(sheet[i] / Math.max(m, 1e-12)) / .02)))), N = normalsOf(p, nearTri()), sum = new Float32Array(S.skin), many = new Float32Array(S.skin); for (let t = 0; t < tri.length; t += 3) for (let i = 0; i < 3; i++) { const a = S.corner[tri[t + i]], b = S.corner[tri[t + (i + 1) % 3]], d = [0, 1, 2].map(k => p[b * 3 + k] - p[a * 3 + k]), n = [0, 1, 2].map(k => N[b * 3 + k] - N[a * 3 + k]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, k = l > 1e-10 ? (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / l : 0; sum[a] += k; sum[b] += k; many[a]++; many[b]++; }
  const wide = sum.map((x, i) => x / Math.max(1, many[i])), bend = Uint8Array.from(wide, k => Math.round(clamp((k - 6) / 90, 0, 1) * 255)), thin = new Uint8Array(S.skin), deep = new Uint8Array(S.skin).fill(255), earZ = z('ear'), front = Math.max(...of('teethU').map(Z)); for (let r = 0; r < S.skin; r++) { if (zone[r] === earZ) thin[r] = Math.round(ramp(.066, .078, Math.abs(X(r))) * 190); else if (zone[r] === z('hand')) thin[r] = Math.round(bend[r] * .10); else if (zone[r] === z('head') && Math.abs(X(r)) < .021 && Math.abs(Y(r) - Y(nose)) < .012 && Z(r) > Z(nose) - .022) thin[r] = 20; if (zone[r] === z('socket')) deep[r] = 120; if (zone[r] >= z('teethU') || zone[r] === z('mouth')) deep[r] = Math.round(clamp(1 - (front - Z(r)) / .034, .04, 1) ** 1.5 * 255); }
  const ny = p[S.jointAt.neck * 3 + 1], hdy = p[S.jointAt.head * 3 + 1], skull = new Float32Array(S.rows); for (let r = 0; r < S.rows; r++) skull[r] = ramp(ny + (hdy - ny) * .30, hdy + .012, Y(r));
  return lore = { skull, arms: Uint8Array.from(zone, k => k === z('arm') || k === z('hand') ? 1 : 0), lids, dens, bend, thin, deep, head, feet: [foot.filter(r => X(r) > 0), foot.filter(r => X(r) < 0)], nose, chin, low, lip, side, by, share, gap, fore, hullAt: Uint16Array.from(only), trunk, hand };
}

// ---------------------------------------------------------------------- layers
/** Where one garment is, on this body. */
interface Laid { w: Worn; g: Garment; /** per point of the hull: how much of its room this garment keeps there */ F: Float32Array; /** per point: how far out it lies, metres */ out: Float32Array; P: Float32Array; N: Float32Array; /** per point: how well hidden, metres inside the edge of what covers it; and how much light gets there */ hid: Float32Array; /** the same for the coarser figures, which nobody stands close enough to to look up a coat */ veil: Float32Array; /** per point: how much it has to go with the leg under it, because it lies on it */ lap: Float32Array | null; open: Float32Array; support?: number[] }
const FAR = 9, eight = (x: number) => x > 60000 ? 0 : Math.min(65535, x * 8);
/** How deep something outer lies over three points of the hull: out[0] how much of it is covered, [1] metres out, [2] metres from the edge. */
function under(S: Stock, l: Laid, a: number, b: number, c: number, u: number, v: number, w: number, s: number, out: Float64Array): void {
  let cov = 0, d = 0, e = 0; const D = l.g.deep, E = l.g.edge, F = l.F, i = S.ptOf[a], j = S.ptOf[b], k = S.ptOf[c]; if (i >= 0 && D[i] !== 255) { cov += u; d += u * D[i] * F[i]; e += u * E[i]; } if (j >= 0 && D[j] !== 255) { cov += v; d += v * D[j] * F[j]; e += v * E[j]; } if (k >= 0 && D[k] !== 255) { cov += w; d += w * D[k] * F[k]; e += w * E[k]; } out[0] = cov; out[1] = cov > 0 ? d / cov * 4e-4 * s : FAR; out[2] = e * 2e-3 * s;
}

/** What each distance is made of: the corners it uses, its outside, and which corners belong to the inside of mouth and eyes. */
interface Distance { corners: number[]; outer: Uint16Array; inside: Uint8Array }
/** How much further down what is covered lies, near, middling and far, because two cloths never bend quite alike: metres. */
const SINK = [.015, .012, .034], HATS = new Set(['cap', 'driver', 'beanie', 'bandana', 'sunhat']), /** a coarse hat on a coarse head needs a little air */ AIR = [0, .0045, .008];
/** Triangles for one person near, middling and far, hair and clothes and all. */
const MOST = [13950, 3450, 868];
let lods: Distance[] | null = null;
function distances(S: Stock): Distance[] { return lods ??= [0, 1, 2].map(k => { const tri = S.tri[k], ends = S.levels[k], seen = new Uint8Array(S.corner.length), inside = new Uint8Array(S.corner.length), corners: number[] = [], outer: number[] = []; let z = 0; for (let t = 0; t < tri.length; t++) { while (t >= ends[z]) z++; const c = tri[t], within = /socket|mouth|teeth|tongue/.test(S.zones[z]); if (!seen[c]) { seen[c] = 1; corners.push(c); } if (within) inside[c] = 1; else outer.push(S.corner[c]); } return { corners, outer: Uint16Array.from(outer), inside }; }); }
// strapOver in tools/people/wardrobe.mjs makes a ribbon over the
// shoulder and two tabs leading to the swinging pouch. They have
// different texture coordinates and bone weights. Find their meeting
// edges in this cut, then stitch each tab to the ribbon after fitting.
function stitches(g: Garment, rows: Uint16Array, P: Float32Array, s: number) {
  const loose = (r: number) => {
    for (let j = 4 * r; j < 4 * r + 4; j++) if (g.bone[j] === B.bag && g.part[j] > 10) return true;
    return false;
  };
  const band = new Set<number>(), tabs = new Set<number>();
  for (let i = 0; i < rows.length; i += 3) {
    const a = rows[i], b = rows[i + 1], c = rows[i + 2];
    if (!loose(a) && !loose(b) && !loose(c)) band.add(a).add(b).add(c);
    else {
      if (!loose(a)) tabs.add(a);
      if (!loose(b)) tabs.add(b);
      if (!loose(c)) tabs.add(c);
    }
  }
  const join = new Map<number, number>();
  for (const a of tabs) {
    let closest = -1, gap = (.042 * s) ** 2;
    for (const b of band) {
      const x = P[3 * a] - P[3 * b], y = P[3 * a + 1] - P[3 * b + 1], z = P[3 * a + 2] - P[3 * b + 2];
      const d = x * x + y * y + z * z;
      if (d < gap) { closest = b; gap = d; }
    }
    if (closest >= 0) { join.set(a, closest); band.delete(closest); }
  }
  return join;
}

// At eye level a strap turning over the shoulder is seen edge-on.
// Give its two long edges a little thickness on the closest cut.
function strapEdge(pile: Pile, start: number, s: number) {
  const { a: tri, n } = pile.runs[1], edges = new Map<number, [number, number]>();
  let top = -Infinity;
  for (let i = start; i < n; i++) top = Math.max(top, pile.p[3 * tri[i] + 1]);
  const high = (v: number) => pile.p[3 * v + 1] > top - .14 * s;
  // A short tote has its buckles close to the shoulder. Stop at the
  // stitched tabs and leave the closed pouch alone.
  const hanging = (v: number) => {
    for (let k = 4 * v; k < 4 * v + 4; k++) if (pile.si[k] === B.bag && pile.sw[k] > 10) return true;
    return false;
  };
  for (let i = start; i < n; i += 3) {
    if (hanging(tri[i]) || hanging(tri[i + 1]) || hanging(tri[i + 2])) continue;
    for (let j = 0; j < 3; j++) {
      const a = tri[i + j], b = tri[i + (j + 1) % 3];
      if (!high(a) || !high(b)) continue;
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      if (!edges.delete(key)) edges.set(key, [a, b]);
    }
  }
  const rim = new Map<number, number>();
  function below(v: number, a: number, b: number) {
    const other = rim.get(v);
    if (other !== undefined) return other;
    const u = pile.inset(v, .004 * s), { p, nor } = pile;
    const x = p[b * 3] - p[a * 3], y = p[b * 3 + 1] - p[a * 3 + 1], z = p[b * 3 + 2] - p[a * 3 + 2];
    const i = v * 4, nx = y * nor[i + 2] - z * nor[i + 1], ny = z * nor[i] - x * nor[i + 2], nz = x * nor[i + 1] - y * nor[i];
    const k = 127 / (Math.hypot(nx, ny, nz) || 1);
    nor[4 * u] = Math.round(nx * k);
    nor[4 * u + 1] = Math.round(ny * k);
    nor[4 * u + 2] = Math.round(nz * k);
    rim.set(v, u);
    return u;
  }
  for (const [a, b] of edges.values()) {
    const u = below(a, a, b), v = below(b, a, b);
    pile.tri(1, a, u, b);
    pile.tri(1, u, v, b);
  }
}

// The simplified shoulder strap was a chord from the collar to the
// bag. Keep the bends, even at a distance. The pouch itself hangs
// from its own bone and can still use the cheapest cut.
function distantBag(g: Garment): Uint16Array {
  const hanging = (c: number) => {
    const at = g.corner[c] * 4;
    for (let j = at; j < at + 4; j++) if (g.bone[j] === B.bag && g.part[j] === 255) return true;
    return false;
  };
  const out: number[] = [];
  for (const k of [1, 2]) {
    const tri = g.tri[k];
    for (let j = 0; j < tri.length; j += 3) {
      const a = tri[j], b = tri[j + 1], c = tri[j + 2];
      const pouch = hanging(a) && hanging(b) && hanging(c);
      if (pouch === (k === 2)) out.push(a, b, c);
    }
  }
  return Uint16Array.from(out);
}
const cuts = new WeakMap<Garment, { tri: Uint16Array; corners: number[]; rows: Uint16Array }[]>();
function distancesOf(g: Garment) {
  let d = cuts.get(g);
  if (!d) cuts.set(g, d = g.tri.map((faces, k) => {
    const tri = g.bag && k === 2 ? distantBag(g) : faces;
    return { tri, corners: [...new Set(tri)], rows: Uint16Array.from(tri, c => g.corner[c]) };
  }));
  return d;
}
const pile = new Pile(), T3 = new Float64Array(3);
// Shoes conceal the coarse cut at the ends of the toes. For bare feet on
// the sand, take the sharp corners off the last few rings before making
// the normals. Keep the ankle, heel and ball of the foot where they are.
let toes: Map<number, number[]> | undefined;
function pads(p: Float32Array, feet: number[][]) {
  if (!toes) {
    toes = new Map(feet.flat().map(v => [v, [] as number[]]));
    const tri = nearTri();
    for (let i = 0; i < tri.length; i += 3) for (let j = 0; j < 3; j++) {
      const a = tri[i + j], b = tri[i + (j + 1) % 3];
      toes.get(a)?.push(b);
    }
  }
  for (const foot of feet) {
    let lo = Infinity, hi = -Infinity;
    for (const v of foot) { const z = p[3 * v + 2]; lo = Math.min(lo, z); hi = Math.max(hi, z); }
    const length = hi - lo, end = hi - .34 * length;
    const next: number[] = [];
    for (const v of foot) {
      const i = 3 * v, z = p[i + 2], near = toes.get(v)!;
      if (z <= end || !near.length) continue;
      let x = 0, y = 0, f = 0;
      for (const w of near) { x += p[3 * w]; y += p[3 * w + 1]; f += p[3 * w + 2]; }
      const soft = .42 * ramp(end, hi - .18 * length, z);
      const low = ramp(.008 * length, .05 * length, p[i + 1]);
      next.push(i, mix(p[i], x / near.length, soft * .65), mix(p[i + 1], y / near.length, soft * low * .45),
        mix(z, f / near.length, soft) - (z - end) * .057);
    }
    for (let j = 0; j < next.length; j += 4) {
      const i = next[j]; p[i] = next[j + 1]; p[i + 1] = next[j + 2]; p[i + 2] = next[j + 3];
    }
  }
}
export function sculpt(opt: SculptOptions): Sculpted {
  const { look, age, seed } = opt, near = opt.detail !== 'far', S = body(), L = known(), who = whoIs(look, age, seed, opt.pron, opt.temper), shape = shapeOf(look, age, who), p = mold(shape), J = S.jointAt, kid = clamp((12 - age) / 6, 0, 1), old = clamp((age - 46) / 38, 0, 1); if (age < 17) younger(S, p, mold({ ...shape, years: faceYears(age) }), L.skull); rested(S, p, atRest(who, kid, old));
  // ---- to their own height, a small person with a head not so very much smaller
  let top = -FAR, floor = FAR; for (const r of L.head) top = Math.max(top, p[r * 3 + 1]); for (const f of L.feet) for (const r of f) floor = Math.min(floor, p[r * 3 + 1]); const h = look.h * grown(age), ny = p[J.neck * 3 + 1], nz = p[J.neck * 3 + 2], hy = p[J.head * 3 + 1] + .015; let s = h / (top - floor), q = 1; const head = top - p[L.low * 3 + 1], right = headFor(age, who.fem, h); for (let i = 0; i < 6; i++) { const is = head * s; q = clamp((is + (right - is) * mix(.65, .9, kid)) / is, .8, 1.25); s = h / (ny - floor + (top - ny) * q); }
  const z0 = p[J.hipL * 3 + 2] * .5 + p[J.hipR * 3 + 2] * .5; for (let r = 0, o = 0; r < S.rows; r++, o += 3) { const y = p[o + 1], t = y > ny ? 1 + (q - 1) * ramp(ny, hy, y) : 1; if (t !== 1) { p[o] *= t; p[o + 1] = ny + (y - ny) * t; p[o + 2] = nz + (p[o + 2] - nz) * t; } p[o] *= s; p[o + 1] = (p[o + 1] - floor) * s; p[o + 2] = (p[o + 2] - z0) * s; }
  carry(S, p, L.skull, { h, age, fem: who.fem, build: look.build, round: who.round, old });
  const at = (n: string, o: number[] = [0, 0, 0]) => { const r = J[n] * 3; o[0] = p[r]; o[1] = p[r + 1]; o[2] = p[r + 2]; return o; };
  // ---- hands, laid on the plan
  const frames = { L: new Float32Array(9), R: new Float32Array(9) }, length = (Math.hypot(...[0, 1, 2].map(c => p[J.tip2L * 3 + c] - p[J.handL * 3 + c])) + Math.hypot(...[0, 1, 2].map(c => p[J.tip2R * 3 + c] - p[J.handR * 3 + c]))) * 500 * 190 / 194.5, hand = handShape(length, age, who.fem, look.build, who.round); layHands(S, L, p, hand, frames);
  if (look.feet === 'barefoot') pads(p, L.feet);
  // ---- everything outward from it
  const nor = normalsOf(p, nearTri()), hull = normalsOf(p, S.hull); { const a = normalsOf(p, S.skirt), b = normalsOf(p, S.head); for (const r of S.skirt) for (let c = 0; c < 3; c++) hull[r * 3 + c] = a[r * 3 + c]; for (const r of S.head) for (let c = 0; c < 3; c++) hull[r * 3 + c] = b[r * 3 + c]; }
  const worn = dressed(look, who, age), laid: Laid[] = worn.map(w => lay(S, w, garment(w.name), p, hull, w.name === 'round' || w.name === 'square' || garment(w.name).head ? s * q : s)); layers(S, laid, hull, s, p);
  // ---- skin: what is covered goes, what is nearly covered draws in
  const cover = new Float32Array(S.skin), /* from further off nobody looks up a skirt, and a knee that sits down must not come through one */ veil = new Float32Array(S.skin), shut = new Float32Array(S.skin).fill(1), dip = p[J.clavL * 3 + 1] - .050 * s, nkx = p[J.neck * 3], nkz = p[J.neck * 3 + 2], looksIn = (r: number) => .060 * s * ramp(dip - .03 * s, dip + .02 * s, p[r * 3 + 1]) * ramp(.165 * s, .11 * s, Math.hypot(p[r * 3] - nkx, p[r * 3 + 2] - nkz)); const armed = L.arms; for (const l of laid) if (!l.g.head && !l.g.bag) { /* a second sleeve is not drawn, so it hides nothing */ const short = laid.some(b => b !== l && outside(l.w, b.w) && !b.g.bag && !b.g.head && longSleeved(b.g)); for (let r = 0; r < S.skin; r++) { const j = r * 3; under(S, l, L.by[j], L.by[j + 1], L.by[j + 2], L.share[j], L.share[j + 1], L.share[j + 2], s, T3); if (T3[0] < .02 || short && armed[r]) continue; T3[2] -= L.gap[r] * s; const f = T3[2] - /* one can look down a collar */ looksIn(r), hem = l.g.skirt && p[j + 1] < p[J.hipL * 3 + 1]; if (T3[0] > .9) { cover[r] = Math.max(cover[r], f - (hem ? .10 : 0)); veil[r] = Math.max(veil[r], f - (hem ? .025 : 0)); } const near2 = clamp(1 - T3[1] / .05, 0, 1) * T3[0]; shut[r] = Math.min(shut[r], 1 - near2 * ramp(-.002, .014, T3[2]) * .75); if (T3[1] < .03) { const k = -.0045 * s * T3[0] * ramp(0, .012, T3[2]); p[j] += nor[j] * k; p[j + 1] += nor[j + 1] * k; p[j + 2] += nor[j + 2] * k; } } }

  // Between two knees there is no cloth to be met, only the other knee. All the same it is in the skirt, and when its owner sits down it would come up through it.
  for (const l of laid) if (l.g.skirt && !l.g.head && /^(skirt|dress)/.test(l.g.name)) { let low = 9; for (let i = 1; i < l.P.length; i += 3) low = Math.min(low, l.P[i]); const top = p[J.hipL * 3 + 1] - .02 * s; for (let r = 0; r < S.skin; r++) { const y = p[r * 3 + 1]; if (y > top || L.arms[r]) continue; const f = y - low; if (f > .036 * s) cover[r] = Math.max(cover[r], .05); if (f > .006 * s) veil[r] = Math.max(veil[r], .05); /* and what is left of it is slimmer than it was */ if (f > 0) { const side = p[r * 3] > 0 ? 'L' : 'R', K = J[('kne' + side) as 'kneL'] * 3, A = J[(y > p[K + 1] ? 'leg' + side : 'foot' + side) as 'legL'] * 3, t = clamp((y - p[K + 1]) / (p[A + 1] - p[K + 1]), 0, 1), w = ramp(0, .045 * s, f) * .55; p[r * 3] = mix(p[r * 3], mix(p[K], p[A], t), w); p[r * 3 + 2] = mix(p[r * 3 + 2], mix(p[K + 2], p[A + 2], t), w); } } }

  // ---- a hat: the skull under it gives way a little, so that neither hair nor skin comes through
  const hats = laid.filter(l => l.g.head && l.w.layer === 9); let cap: Under | null = null; const sunk: number[] = []; if (hats.length) { const g = hats[0].g, deep = new Float32Array(S.rows).fill(FAR), edge = new Float32Array(S.rows); S.pts.forEach((r, i) => { if (g.deep[i] !== 255) { deep[r] = g.deep[i] * 4e-4; edge[r] = g.edge[i] * 2e-3; } }); const rim = new Float32Array(S.rows), on: number[] = []; for (const r of L.head) if (deep[r] < 1) on.push(r); for (const r of L.head) if (!(deep[r] < 1)) { let e = 1; for (const o of on) { const d = (p[o * 3] - p[r * 3]) ** 2 + (p[o * 3 + 1] - p[r * 3 + 1]) ** 2 + (p[o * 3 + 2] - p[r * 3 + 2]) ** 2; if (d < e) e = d; } rim[r] = Math.sqrt(e); } cap = { deep, edge, rim }; for (const r of L.head) if (deep[r] < 1) { const k = -.0055 * s * q * ramp(.002, .016, edge[r]) * ramp(.022, .012, deep[r]); for (let c = r * 3; c < r * 3 + 3; c++) { sunk.push(c, p[c]); p[c] += nor[c] * k; } } }
  // ---- into the pile
  pile.clear(); const map = unitMap(), lod = distances(S), at_ = [new Int32Array(0), new Int32Array(0), new Int32Array(0)];
  for (let k = near ? 0 : 1; k < 3; k++) { const L2 = lod[k]; let P = p; if (k) { P = Float32Array.from(p); for (let r = 0; r < S.skin; r++) if (veil[r] > 0) { const d = SINK[k] * s * ramp(0, .010, veil[r]); P[r * 3] -= nor[r * 3] * d; P[r * 3 + 1] -= nor[r * 3 + 1] * d; P[r * 3 + 2] -= nor[r * 3 + 2] * d; } } const N = k ? upright(P, L2.outer, normalsOf(P, L2.outer)) : nor, to = at_[k] = new Int32Array(S.corner.length); pile.room(L2.corners.length + 64); for (const c of L2.corners) { const r = S.corner[c], v = pile.put(P, L2.inside[c] ? nor : N, r), a = v * 4; to[c] = v; pile.uv[v * 2] = eight(S.u[c]); pile.uv[v * 2 + 1] = eight(S.v[c]); pile.al[a] = pile.al[a + 1] = pile.al[a + 2] = 0; for (let k = 0; k < 4; k++) { pile.si[a + k] = S.bone[r * 4 + k]; pile.sw[a + k] = S.share[r * 4 + k]; } pile.part[a] = PART.skin; pile.part[a + 1] = L.dens[c]; pile.part[a + 2] = L.bend[r]; pile.part[a + 3] = 255; pile.tint[a] = Math.round(shut[r] * L.deep[r]); pile.tint[a + 1] = Math.round(clamp(p[r * 3 + 1] / h, 0, 1) * 255); pile.tint[a + 2] = L.thin[r]; pile.tint[a + 3] = 0; pile.face[v * 2] = map.at[r]; pile.face[v * 2 + 1] = 0; } }
  if (near) { const zU = S.zones.indexOf('teethU'), zT = S.zones.indexOf('tongue'), e = S.levels[0]; for (let t = e[zU - 1]; t < e[zT]; t++) pile.part[at_[0][S.tri[0][t]] * 4] = t < e[zT - 1] ? PART.teeth : PART.gum; }
  for (let k = near ? 0 : 1; k < 3; k++) { const tri = S.tri[k], to = at_[k], run = k === 0 ? 0 : k + 2, base = [.014, .006, .001][k], gone = k ? veil : cover; let z = 0; /* a wrist turns in its cuff and a neck in its collar: more is left there than shows at rest */ for (let t = 0; t < tri.length; t += 3) { while (t >= S.levels[k][z]) z++; const part = S.zones[z], least = part === 'hand' ? 9 : part === 'arm' ? base + [.045, .030, .020][k] : part === 'neck' ? base + [.012, .008, .004][k] : base, a = tri[t], b = tri[t + 1], c = tri[t + 2]; if (gone[S.corner[a]] > least && gone[S.corner[b]] > least && gone[S.corner[c]] > least) continue; pile.tri(run, to[a], to[b], to[c]); } }
  // eyes
  const balls = new Float32Array(8); [['eyeL', 'irisL'], ['eyeR', 'irisR']].forEach(([a, b], i) => { const E = at(a), I = at(b), R = Math.hypot(E[0] - I[0], E[1] - I[1], E[2] - I[2]); balls.set([E[0], E[1], E[2], R], i * 4); for (let k = near ? 0 : 1; k < 3; k++) eyeball(E, R, i ? B.eyeR : B.eyeL, i, k); });
  // clothes
  const lowY = p[J.kneL * 3 + 1], hipY = p[J.hipL * 3 + 1];
  /** How far up the body, 0 at the hip and 1 at the shoulder; and down a sleeve as far as a hanging arm reaches down the side: a band goes round all of it. */
  const shoulderY = p[J.shoL * 3 + 1], seatY = p[J.hips * 3 + 1] - .04 * s, rung = (P: Float32Array, g: Garment, r: number): number => { const x = P[r * 3], y = P[r * 3 + 1], z = P[r * 3 + 2]; let arm = 0; for (let e = 0; e < 4; e++) if (onArm(g.bone[r * 4 + e])) arm += g.part[r * 4 + e]; const k = ramp(70, 190, arm), a = at(x > 0 ? 'shoL' : 'shoR'), b = at(x > 0 ? 'elbL' : 'elbR'), c = at(x > 0 ? 'handL' : 'handR'), l1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), t1 = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / l1, t2 = ((x - b[0]) * (c[0] - b[0]) + (y - b[1]) * (c[1] - b[1]) + (z - b[2]) * (c[2] - b[2])) / l2; return clamp((mix(y, shoulderY - (t2 > 0 && t1 > l1 * .9 ? l1 + t2 : t1), k) - seatY) / (shoulderY - seatY), 0, 1); };
  laid.forEach((l, i) => { const { g } = l, parts = distancesOf(g); for (let k = near ? 0 : 1; k < (l.w.layer === 10 ? 2 : 3 /* nobody sees glasses at fifteen metres */); k++) {
    // coarser cloth bends less closely: what lies under something else goes further down, and every distance has its own outward directions
    const { tri, corners, rows } = parts[k], run = k === 0 ? 1 : k + 2, to = new Int32Array(g.corner.length); let P = l.P, N = l.N; if (k || l.support || l.veil.some(v => v > .004)) { const deep = SINK[k] * s; P = Float32Array.from(l.P); if (HATS.has(g.name)) for (let r = 0; r < g.n; r++) for (let c = 0; c < 3; c++) P[r * 3 + c] += l.N[r * 3 + c] * AIR[k] * s; for (let r = 0; r < g.n; r++) if (l.veil[r] > 0) { const d = deep * ramp(0, .030, l.veil[r]) * /* near by, an undershirt stays where it is: somebody looks into the collar */ (k ? 1 : ramp(hipY + .16 * s, hipY + .06 * s, l.P[r * 3 + 1])); P[r * 3] -= l.N[r * 3] * d; P[r * 3 + 1] -= l.N[r * 3 + 1] * d; P[r * 3 + 2] -= l.N[r * 3 + 2] * d; }
      if (l.support) clearSpans(P, rows, l.support, hipY + .075 * s, shoulderY + .055 * s, p[J.hipL * 3 + 2], s, !!k);
      N = upright(P, rows, normalsOf(P, rows)); } pile.room(corners.length);
    const join = g.bag ? stitches(g, rows, P, s) : null;
    for (const c of corners) { const r = join?.get(g.corner[c]) ?? g.corner[c], v = pile.put(P, N, r), a = v * 4, y = l.P[r * 3 + 1]; to[c] = v; pile.uv[v * 2] = eight(g.u[c]); pile.uv[v * 2 + 1] = eight(g.v[c]); pile.al[a] = pile.al[a + 1] = pile.al[a + 2] = 0; for (let k = 0; k < 4; k++) { pile.si[a + k] = g.bone[r * 4 + k]; pile.sw[a + k] = g.part[r * 4 + k]; } if (l.lap && l.lap[r] > 0) onLap(pile, a, l.lap[r]); pile.part[a] = PART.cloth; pile.part[a + 1] = i; const hang = l.w.name === 'trousers' ? .35 : g.skirt ? ramp(hipY + .05, lowY, y) : .25; pile.part[a + 2] = Math.round(clamp(l.w.loose * hang, 0, 1) * 255); pile.part[a + 3] = 255; pile.tint[a] = Math.round(l.open[r] * 255); pile.tint[a + 1] = Math.round(clamp(y / h, 0, 1) * 255); pile.tint[a + 2] = l.w.mark ? Math.round(rung(l.P, g, r) * 255) : 0; pile.tint[a + 3] = (i * 67 + 31) & 255; pile.face[v * 2] = 65535; pile.face[v * 2 + 1] = 0; }
    const start = pile.runs[run].n;
    for (let t = 0; t < tri.length; t += 3) { const a = tri[t], b = tri[t + 1], c = tri[t + 2], H = k ? l.veil : l.hid, lo = Math.min(H[g.corner[a]], H[g.corner[b]], H[g.corner[c]]); if (lo > [.052, .032, .032][k]) continue; pile.tri(run, to[a], to[b], to[c]); }
    if (g.bag && !k) strapEdge(pile, start, s);
  } });
  // hair
  const cut = hairOf(look, who, age);
  const bones = { head: B.head, tail: B.tail, tail2: B.tail2 }, clear = collar(S, laid, p, hull, s), kink = shape.african > .6, all: [string, boolean][] = []; if (cut.scalp) all.push([cut.scalp, true]); if (cut.beard) all.push([cut.beard, false]); all.push([cut.brow, false]); if (near) all.push(['lashes', false]);
  // Nobody costs more than MOST: under a coat, a bag and a full beard there are fewer, wider locks.
  const keep = [2, 3, 4].map((run, i) => { let loose = 0, fixed = 0; for (const [name, up] of all) { const [a, b] = weigh(hairStyle(name), 1 << i); if (up || name === cut.beard) loose += a; else fixed += a; fixed += b; } const free = MOST[i] - (i ? pile.runs[run].n : pile.runs[0].n + pile.runs[1].n) / 3 - fixed; return loose > free ? clamp(free / loose - .02, .12, 1) : 1; });
  for (const [name, up] of all) { const st = hairStyle(name), soft = name === 'long' || name === 'bob' || name === 'locs' || name === 'braid'; for (const lv of near ? [1, 2, 4] : [2, 4]) grow(pile, lv === 1 ? 2 : lv === 2 ? 3 : 4, st, p, hull0(name, nor, hull), s * q, lv, { bones, keep: up || name === cut.beard ? keep[lv >> 1] : 1, kink: kink && !name.startsWith('brow') && name !== 'lashes', what: up ? 0 : name.startsWith('brow') ? 2 : name === 'lashes' ? 3 : 1, under: up ? cap : null, face: up ? undefined : map.at, clear: up && soft ? clear : undefined, thick: name.startsWith('brow') ? cut.thick : 1, full: up ? cut.full : 1 }); }
  for (let i = 0; i < sunk.length; i += 2) p[sunk[i]] = sunk[i + 1];

  // ---- the floor is where the soles are
  let lift = 0; for (const l of laid) if (l.g.feet && l.w.name !== 'socks') for (let i = 1; i < l.P.length; i += 3) lift = Math.max(lift, -l.P[i]);
  const lump = pile.fire(lift), joints = joined(S, p, hand, frames, h, lift, s * q); for (let i = 0; i < 2; i++) balls[i * 4 + 1] += lift;
  // ---- and what the rest of the game wants to know
  const face = features(L, p, balls, lift, s * q, who), bod = measured(S, L, p, laid, joints, hull, { h: h * 1000, lift, s, q, age, kid: clamp((11 - age) / 8, 0, 1), old: clamp((age - 48) / 34, 0, 1), fem: who.fem, b: look.build, r: who.round, hand: length, face });
  void old; void kid; const E = at('eyeL'), I = at('irisL'); let crown = 0; for (const r of L.head) crown = Math.max(crown, p[r * 3 + 1]);
  return { lump, joints, body: bod, who, face: face.f, hand, worn, hair: { scalp: cut.scalp, beard: cut.beard, brow: cut.brow }, height: crown + lift, eye: [0, E[1] + lift, I[2]], frames, balls, big: s * q, lids: lidsOf(L, p, balls, lift), iris: Math.asin(Math.min(.6, .0059 * Math.pow(s * q, .35) / balls[3])), years: age, triangles: lump.runs.map(r => r[1] / 3) };
}
/** MakeHuman's plain face stares, and frowns while it does. A face at rest has its upper lids a little down, its brows up off its eyes, and most of a smile or most of a sulk in it, depending on whose it is. */
function atRest(who: Who, kid: number, old: number): readonly (readonly [string, number])[] {
  const warm = clamp((who.temper[3] - 1) / 8 * .5 + (who.temper[2] - 1) / 8 * .25 + (who.face.smile ?? 0) * .35 + .15 + kid * .25, 0, 1), lids = mix(.02, .07, kid) + old * .07 + (who.face.lid ?? 0) * .05 + who.odd[1] * .02, glad = mix(.03, .27, warm), brow = mix(-.42, -.80, warm) * (1 - .75 * kid), one = who.odd[2] * .05, up = who.odd[3] * .10;
  return [['eyeBlinkLeft', lids], ['eyeBlinkRight', lids], ['browDownLeft', brow - up], ['browDownRight', brow + up], ['browInnerUp', (.14 + .20 * warm) * (1 - .4 * kid)], ['mouthSmileLeft', glad + one], ['mouthSmileRight', glad - one], ['cheekSquintLeft', glad * .3], ['cheekSquintRight', glad * .3]];
}
function rested(S: Stock, p: Float32Array, units: readonly (readonly [string, number])[]): void { for (const [n, k] of units) { const u = S.units[S.unitAt[n]]; if (!u || !k) continue; for (let i = 0; i < u.rows.length; i++) for (let c = 0; c < 3; c++) p[u.rows[i] * 3 + c] += u.by[i * 3 + c] * u.step * k; } }
/** Up and down the middle of an open eye there is one gap in the skin. */
function lidsOf(L: Lore, p: Float32Array, balls: Float32Array, lift: number): number[] {
  return [0, 1].flatMap(k => { const x = balls[k * 4], y = balls[k * 4 + 1] - lift, z = balls[k * 4 + 2], R = balls[k * 4 + 3], el: number[] = []; for (const r of L.lids) { const a = p[r * 3] - x, b = p[r * 3 + 1] - y, c = p[r * 3 + 2] - z, d = Math.hypot(a, b, c); if (Math.abs(a) < R * .22 && c > R * .45 && d < R * 1.32) el.push(Math.asin(clamp(b / d, -1, 1))); } el.sort((a, b) => a - b); let up = .4, low = -.3, gap = 0; for (let i = 1; i < el.length; i++) if (el[i] - el[i - 1] > gap && el[i] > -.1 && el[i - 1] < .25) { gap = el[i] - el[i - 1]; low = el[i - 1]; up = el[i]; } return [up, low]; });
}
const hull0 = (name: string, fine: Float32Array, coarse: Float32Array): Float32Array => name === 'lashes' ? fine : coarse;

/** Which points of a garment hang together, and how many steps each is from the nearest hem (0 is the hem itself, 4 is far enough). The same for everybody, so it is worked out once. */
interface Web { from: Uint32Array; to: Uint16Array; hem: Uint8Array }
const webs = new Map<string, Web>(), BANDS = new Set(['jumper', 'tee', 'longtee', 'nightshirt']);
function webOf(g: Garment): Web {
  const old = webs.get(g.name); if (old) return old; const tri = g.tri[0], next: Set<number>[] = Array.from({ length: g.n }, () => new Set()), count = new Map<number, number>();
  for (let t = 0; t < tri.length; t += 3) for (let j = 0; j < 3; j++) { const a = g.corner[tri[t + j]], b = g.corner[tri[t + (j + 1) % 3]]; next[a].add(b); next[b].add(a); const k = Math.min(a, b) * 65536 + Math.max(a, b); count.set(k, (count.get(k) ?? 0) + 1); }
  const hem = new Uint8Array(g.n).fill(4), along: Set<number>[] = []; for (const [k, n] of count) if (n === 1) { const a = Math.floor(k / 65536), b = k % 65536; hem[a] = hem[b] = 0; (along[a] ??= new Set()).add(b); (along[b] ??= new Set()).add(a); }
  for (let d = 1; d < 4; d++) for (let i = 0; i < g.n; i++) if (hem[i] === 4) for (const q of next[i]) if (hem[q] === d - 1) { hem[i] = d; break; }
  /* a hem only ever follows itself */ const from = new Uint32Array(g.n + 1), to: number[] = []; for (let i = 0; i < g.n; i++) { from[i] = to.length; to.push(...(along[i] ?? next[i])); } from[g.n] = to.length; const w = { from, to: Uint16Array.from(to), hem }; webs.set(g.name, w); return w;
}
/** Under an arm that hangs, cloth that was cut with the arm held out folds over itself, and on a small child the folds come to points; so does the band round a thin neck. Pull them even, but never into the body: `N` are the normals of the skin. */
function smooth(S: Stock, g: Garment, p: Float32Array, N: Float32Array, P: Float32Array, s: number): void {
  const w = webOf(g), a = S.jointAt.armL * 3, e = S.jointAt.elbL * 3, nk = S.jointAt.neck * 3, cy = p[S.jointAt.clavL * 3 + 1], len = Math.hypot(p[e] - p[a], p[e + 1] - p[a + 1]), x = p[a] - .06 * len, y = p[a + 1] - .30 * len, z = p[a + 2], who: number[] = [], how: number[] = [], was = Float32Array.from(P);
  const pull = (n: number) => { const Q = new Float32Array(who.length * 3); for (; n > 0; n--) { for (let j = 0; j < who.length; j++) { const r = who[j], k = how[j], A = w.from[r], B2 = w.from[r + 1], m = B2 - A; let u = 0, v = 0, t = 0; for (let q = A; q < B2; q++) { const o = w.to[q] * 3; u += P[o]; v += P[o + 1]; t += P[o + 2]; } Q[j * 3] = mix(P[r * 3], u / m, k); Q[j * 3 + 1] = mix(P[r * 3 + 1], v / m, k); Q[j * 3 + 2] = mix(P[r * 3 + 2], t / m, k); } for (let j = 0; j < who.length; j++) { const r = who[j] * 3; P[r] = Q[j * 3]; P[r + 1] = Q[j * 3 + 1]; P[r + 2] = Q[j * 3 + 2]; } } };
  for (let i = 0; i < g.n; i++) { const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], pit = .66 * ramp(.60 * len, .26 * len, Math.hypot(Math.abs(X) - x, Y - y, (Z - z) * .7)) * [0, .2, .55, .85, 1][w.hem[i]]; if (pit > .01) { who.push(i); how.push(pit); } } pull(12);
  if (BANDS.has(g.name)) { // the edge round the neck, and everything near goes with it
    who.length = how.length = 0; const round = (i: number) => Math.hypot(P[i * 3] - p[nk], P[i * 3 + 2] - p[nk + 2]); for (let i = 0; i < g.n; i++) if (!w.hem[i] && P[i * 3 + 1] > cy - .06 * s && round(i) < .15 * s) { who.push(i); how.push(.6); } const R = who.map(r => [P[r * 3], P[r * 3 + 1], P[r * 3 + 2]]); pull(14);
    const D = who.map((r, j) => R[j].map((v, c) => P[r * 3 + c] - v)), edge = new Set(who); for (let i = 0; i < g.n && who.length; i++) { if (edge.has(i) || P[i * 3 + 1] < cy - .12 * s || round(i) > .20 * s) continue; let sum = 0, u = 0, v = 0, t = 0, near = 9; for (let j = 0; j < R.length; j++) { const d = Math.hypot(P[i * 3] - R[j][0], P[i * 3 + 1] - R[j][1], P[i * 3 + 2] - R[j][2]) / s, k = Math.exp(-d * d / 4.5e-4) + 1e-9; sum += k; u += D[j][0] * k; v += D[j][1] * k; t += D[j][2] * k; near = Math.min(near, d); } const k = ramp(.075, .018, near) / sum; P[i * 3] += u * k; P[i * 3 + 1] += v * k; P[i * 3 + 2] += t * k; }
  }
  for (let i = 0; i < g.n; i++) { const o = i * 3, dx = P[o] - was[o], dy = P[o + 1] - was[o + 1], dz = P[o + 2] - was[o + 2]; if (!dx && !dy && !dz) continue; const A = g.tie[o] * 3, B2 = g.tie[o + 1] * 3, C = g.tie[o + 2] * 3, v = g.share[i * 2] / 255, q = g.share[i * 2 + 1] / 255, u = 1 - v - q; let nx = N[A] * u + N[B2] * v + N[C] * q, ny = N[A + 1] * u + N[B2 + 1] * v + N[C + 1] * q, nz = N[A + 2] * u + N[B2 + 2] * v + N[C + 2] * q; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const h = (was[o] - p[A] * u - p[B2] * v - p[C] * q) * nx + (was[o + 1] - p[A + 1] * u - p[B2 + 1] * v - p[C + 1] * q) * ny + (was[o + 2] - p[A + 2] * u - p[B2 + 2] * v - p[C + 2] * q) * nz, sunk = -(dx * nx + dy * ny + dz * nz) - Math.max(0, h - .005 * s); if (sunk > 0) { P[o] += nx * sunk; P[o + 1] += ny * sunk; P[o + 2] += nz * sunk; } }
}

/** Each point of a hat is tied to the skin nearest to it. For a peak that is a brow and an eyelid, and on a strong brow it came out in waves. Whatever stands off the head keeps the shape it was made in, moved, turned and stretched as a whole. */
const PEAKED = new Set(['cap', 'driver', 'sunhat']), blocked = new Map<string, Float32Array>(); let block: [Float32Array, Float32Array] | null = null;
function stiffen(S: Stock, w: Worn, g: Garment, P: Float32Array, out: Float32Array, s: number): void {
  if (!block) { const p = mold(PLAIN), n = normalsOf(p, S.hull), h = normalsOf(p, S.head); for (const r of S.head) for (let c = 0; c < 3; c++) n[r * 3 + c] = h[r * 3 + c]; block = [p, n]; }
  let T = blocked.get(g.name); if (!T) blocked.set(g.name, T = lay(S, w, g, block[0], block[1], 1, true).P); const mid = [0, 0, 0]; for (let i = 0; i < g.n; i++) for (let c = 0; c < 3; c++) mid[c] += T[i * 3 + c] / g.n;
  const A = Array.from({ length: 4 }, () => new Float64Array(7)), row = [0, 0, 0, 1]; for (let i = 0; i < g.n; i++) { for (let c = 0; c < 3; c++) row[c] = T[i * 3 + c] - mid[c]; for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) A[a][b] += row[a] * row[b]; for (let c = 0; c < 3; c++) A[a][4 + c] += row[a] * P[i * 3 + c]; } }
  for (let a = 0; a < 4; a++) { let top = a; for (let b = a + 1; b < 4; b++) if (Math.abs(A[b][a]) > Math.abs(A[top][a])) top = b; [A[a], A[top]] = [A[top], A[a]]; const d = A[a][a]; if (Math.abs(d) < 1e-12) return; for (let c = a; c < 7; c++) A[a][c] /= d; for (let b = 0; b < 4; b++) if (b !== a) { const k = A[b][a]; if (k) for (let c = a; c < 7; c++) A[b][c] -= k * A[a][c]; } }
  for (let i = 0; i < g.n; i++) { const k = ramp(.006, .014, out[i] / s); if (k <= 0) continue; const x = T[i * 3] - mid[0], y = T[i * 3 + 1] - mid[1], z = T[i * 3 + 2] - mid[2]; for (let c = 0; c < 3; c++) P[i * 3 + c] = mix(P[i * 3 + c], x * A[0][4 + c] + y * A[1][4 + c] + z * A[2][4 + c] + A[3][4 + c], k); }
}
/** Stand a garment on a body. */
function lay(S: Stock, w: Worn, g: Garment, p: Float32Array, N: Float32Array, s: number, plain = false): Laid {
  const P = new Float32Array(g.n * 3), k = CLOTH * s, far = new Float32Array(g.n), free = !g.head && !g.bag && !g.feet, [press, slack] = ROOM[w.name] ?? [.55, .22], F = free ? rest(S, p, N, press, slack, new Float32Array(S.pts.length)) : new Float32Array(S.pts.length).fill(1), share = (r: number) => { const i = S.ptOf[r]; return i < 0 ? 1 : F[i]; }; for (let i = 0; i < g.n; i++) { const a = g.tie[i * 3] * 3, b = g.tie[i * 3 + 1] * 3, c = g.tie[i * 3 + 2] * 3, v = g.share[i * 2] / 255, x = g.share[i * 2 + 1] / 255, u = 1 - v - x, nx = N[a] * u + N[b] * v + N[c] * x, ny = N[a + 1] * u + N[b + 1] * v + N[c + 1] * x, nz = N[a + 2] * u + N[b + 2] * v + N[c + 2] * x, out = g.off[i * 4] * k, near = far[i] = free && out > .0026 * s ? Math.max(.0026 * s, out * (share(a / 3) * u + share(b / 3) * v + share(c / 3) * x)) : out, d = near / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), o = i * 3; P[o] = p[a] * u + p[b] * v + p[c] * x + nx * d + g.off[i * 4 + 1] * k; P[o + 1] = p[a + 1] * u + p[b + 1] * v + p[c + 1] * x + ny * d + g.off[i * 4 + 2] * k; P[o + 2] = p[a + 2] * u + p[b + 2] * v + p[c + 2] * x + nz * d + g.off[i * 4 + 3] * k; }
  if (free) smooth(S, g, p, N, P, s); else if (!plain && PEAKED.has(g.name)) stiffen(S, w, g, P, far, s);
  return { w, g, F, out: far, P, N: new Float32Array(0), hid: new Float32Array(g.n), veil: new Float32Array(g.n), lap: null, open: new Float32Array(g.n).fill(1) };
}
/** Whatever lies further in keeps clear of whatever lies further out, or is not there to be seen. */
/** Around the trunk, as seen from its middle: a map of where a garment hangs, how far out, and how far it is from there to its nearest edge. A coat stands off the small of the back and the seat, and still nothing deep inside it may come through when its wearer sits down. */
interface Tent { out: Float32Array; in: Float32Array }
const TURN = 36, TALL = 84, CELL = .022, onArm = (b: number) => b >= 18 && b <= 29 || b >= 31 && b <= 42 || b >= 60;
const cellOf = (x: number, y: number, z: number, s: number): number => { const h = Math.floor(y / (CELL * s)); if (h < 0 || h >= TALL) return -1; return h * TURN + Math.min(TURN - 1, Math.floor((Math.atan2(x, z) / (2 * Math.PI) + .5) * TURN)); };
function tent(l: Laid, s: number, z0: number): Tent {
  const { g, P } = l, tri = g.tri[1], out = new Float32Array(TURN * TALL), into = new Float32Array(TURN * TALL), th = [0, 0, 0], hy = [0, 0, 0], rr = [0, 0, 0];
  for (let t = 0; t < tri.length; t += 3) { let arm = false; for (let k = 0; k < 3; k++) { const i = g.corner[tri[t + k]], x = P[i * 3], z = P[i * 3 + 2] - z0; let w = 0; for (let e = 0; e < 4; e++) if (onArm(g.bone[i * 4 + e])) w += g.part[i * 4 + e]; if (w > 90) arm = true; th[k] = (Math.atan2(x, z) / (2 * Math.PI) + .5) * TURN - .5; hy[k] = P[i * 3 + 1] / (CELL * s) - .5; rr[k] = Math.hypot(x, z); } if (arm) continue;
    for (let k = 1; k < 3; k++) th[k] -= Math.round((th[k] - th[0]) / TURN) * TURN; const D = (th[1] - th[0]) * (hy[2] - hy[0]) - (th[2] - th[0]) * (hy[1] - hy[0]); if (Math.abs(D) < 1e-6 || Math.max(...th) - Math.min(...th) > TURN / 3) continue;
    for (let h = Math.max(0, Math.ceil(Math.min(...hy))); h <= Math.min(TALL - 1, Math.floor(Math.max(...hy))); h++) for (let a = Math.ceil(Math.min(...th)); a <= Math.floor(Math.max(...th)); a++) { const u = ((a - th[0]) * (hy[2] - hy[0]) - (th[2] - th[0]) * (h - hy[0])) / D, v = ((th[1] - th[0]) * (h - hy[0]) - (a - th[0]) * (hy[1] - hy[0])) / D; if (u < -.02 || v < -.02 || u + v > 1.02) continue; const c = h * TURN + ((a % TURN) + TURN) % TURN; out[c] = Math.max(out[c], rr[0] + u * (rr[1] - rr[0]) + v * (rr[2] - rr[0])); } }
  /* only what closes around the body: an apron does not */ for (let h = 0; h < TALL; h++) { let n = 0; for (let a = 0; a < TURN; a++) if (out[h * TURN + a]) n++; if (n < TURN * .7) out.fill(0, h * TURN, (h + 1) * TURN); }
  const up = CELL * s, across = .026 * s, step = (c: number, h: number, a: number, d: number) => { if (h < 0 || h >= TALL) { into[c] = Math.min(into[c], d); return; } into[c] = Math.min(into[c], into[h * TURN + (a + TURN) % TURN] + d); }; for (let c = 0; c < into.length; c++) into[c] = out[c] ? 9 : 0;
  for (let pass = 0; pass < 2; pass++) { for (let h = 0; h < TALL; h++) for (let a = 0; a < TURN * 2; a++) { const c = h * TURN + a % TURN; if (out[c]) { step(c, h - 1, a, up); step(c, h, a - 1, across); } } for (let h = TALL - 1; h >= 0; h--) for (let a = TURN * 2 - 1; a >= 0; a--) { const c = h * TURN + a % TURN; if (out[c]) { step(c, h + 1, a, up); step(c, h, a + 1, across); } } }
  return { out, in: into };
}
/** Cloth over the thighs is carried by the hip as well, which lets it sink a little where it stands off. Where it lies on the leg that share goes to the leg, or the leg would come through it on a chair. */
function onLap(pile: Pile, a: number, k: number): void {
  for (const [hip, leg] of [[B.hipL, B.hipL + 1], [B.hipR, B.hipR + 1]] as const) { let from = -1, to = -1; for (let e = 0; e < 4; e++) if (pile.sw[a + e]) { if (pile.si[a + e] === hip) from = a + e; else if (pile.si[a + e] === leg) to = a + e; } if (from < 0) continue; if (to < 0) { if (k > .5) pile.si[from] = leg; continue; } const m = Math.round(pile.sw[from] * k); pile.sw[from] -= m; pile.sw[to] += m; }
}
function layers(S: Stock, laid: Laid[], N: Float32Array, s: number, p: Float32Array): void {
  const nk = S.jointAt.neck * 3, cy = p[S.jointAt.clavL * 3 + 1], z0 = p[S.jointAt.hips * 3 + 2], tents = new Map<Laid, Tent>(), tentOf = (l: Laid): Tent => { let t = tents.get(l); if (!t) tents.set(l, t = tent(l, s, z0)); return t; };
  const hipY = p[S.jointAt.hipL * 3 + 1], kneY = p[S.jointAt.kneL * 3 + 1], hipZ = p[S.jointAt.hipL * 3 + 2];
  for (const a of laid) if (a.g.skirt || a.w.name === 'apron') { /* what lies on a lap */
    const g = a.g, legs = laid.filter(b => outside(b.w, a.w) && !b.g.feet && !b.g.bag && !b.g.head), lap = a.lap = new Float32Array(g.n);
    for (let i = 0; i < g.n; i++) { const y = a.P[i * 3 + 1]; if (y > hipY - .05 * s || y < kneY || a.P[i * 3 + 2] < hipZ) continue; let under_ = 0; const v = g.share[i * 2] / 255, w = g.share[i * 2 + 1] / 255; for (const b of legs) { under(S, b, g.tie[i * 3], g.tie[i * 3 + 1], g.tie[i * 3 + 2], 1 - v - w, v, w, s, T3); if (T3[0] > .3) under_ = Math.max(under_, T3[1]); } lap[i] = (1 - ramp(.030 * s, .085 * s, a.out[i] - under_)) * ramp(hipY - .05 * s, hipY - .09 * s, y); }
  }
  for (const a of laid) {
    const g = a.g, outer = g.head || g.bag ? [] : laid.filter(b => outside(a.w, b.w) && !b.g.bag && !b.g.head), over = !!g.fall && outer.length > 0, sleeved = outer.some(b => longSleeved(b.g)), around = g.feet ? [] : outer.filter(b => !b.g.feet && !b.g.over && b.w.name !== 'scarf').map(tentOf);
    for (let i = 0; i < g.n && outer.length; i++) {
      const ta = g.tie[i * 3], tb = g.tie[i * 3 + 1], tc = g.tie[i * 3 + 2], v = g.share[i * 2] / 255, w = g.share[i * 2 + 1] / 255, u = 1 - v - w; let push = 0, hid = 0, veil = 0, open = 1; const out = a.out[i], round = Math.hypot(a.P[i * 3] - p[nk], a.P[i * 3 + 2] - p[nk + 2]), /* one can look down a collar */ by = ramp(cy - .06 * s, cy - .02 * s, a.P[i * 3 + 1]) * ramp(.135 * s, .095 * s, round), /* a collar is buttoned close and goes inside whatever is over it */ snug = over ? g.fall![i] ? 1 : by : 0, me = out - Math.max(0, out - .0030 * s) * .58 * snug; if (snug) push = me - out;
      outer.forEach((b, r) => { under(S, b, ta, tb, tc, u, v, w, s, T3); if (T3[0] < .02) return; const most = T3[1] - ((a.w.layer < 2 ? .0062 : .0032 * Math.min(3, r + 1)) + .0065 * by + /* the further in, the further down: two cloths never bend quite alike */ .0080 * (1 - by) * ramp(.004, .026, T3[2]) + (b.w.name === 'apron' && a.P[i * 3 + 1] < p[S.jointAt.hipL * 3 + 1] + .05 * s ? /* a lap stays under its apron when somebody sits down */ .024 * ramp(.002, .030, T3[2]) : 0)) * s; if (me > most) push = Math.min(push, me - out + (most - me) * Math.min(1, T3[0] * 1.15)); const loose = b.g.skirt && !a.g.feet && T3[1] > .03 ? .10 : 0; if (T3[0] > .6) { hid = Math.max(hid, T3[2] - loose - .034 * s * by); veil = Math.max(veil, T3[2] - loose * .25 - .034 * s * by); } open = Math.min(open, 1 - .7 * T3[0] * ramp(-.004, .02, T3[2]) * clamp(1.3 - T3[1] / .05, 0, 1)); });
      if (a.w.layer < 2 && !g.feet && a.P[i * 3 + 1] < p[S.jointAt.chest * 3 + 1] - .02 * s) hid = Math.max(hid, .06); /* an undershirt is only ever seen at the neck */ if (sleeved) { let f = 0; for (let k = 0; k < 4; k++) if (FOREARM.has(g.bone[i * 4 + k])) f += g.part[i * 4 + k]; if (f > 90) hid = Math.max(hid, .06); } if (around.length) { const x = a.P[i * 3], y = a.P[i * 3 + 1], z = a.P[i * 3 + 2] - z0, c = cellOf(x, y, z, s), low = y < cy - .12 * s; if (c >= 0) { let arm = 0; for (let e = 0; e < 4; e++) if (onArm(g.bone[i * 4 + e])) arm += g.part[i * 4 + e]; if (arm < 60) for (const t of around) if (/* the map is drawn from the middling shape, which is a little smaller than what it stands for */ t.out[c] > Math.hypot(x, z) - .024) { if (low) hid = Math.max(hid, t.in[c] - /* a seat pushes harder than a thigh, and nobody looks in from behind */ (z < 0 ? .020 : .045) * s); veil = Math.max(veil, t.in[c] - .024 * s); } } }
      a.hid[i] = hid; a.veil[i] = Math.max(hid, veil); a.open[i] = open; if (push !== 0) { const A = ta * 3, B2 = tb * 3, C = tc * 3; let nx = N[A] * u + N[B2] * v + N[C] * w, ny = N[A + 1] * u + N[B2 + 1] * v + N[C + 1] * w, nz = N[A + 2] * u + N[B2 + 2] * v + N[C + 2] * w; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; a.P[i * 3] += nx * push; a.P[i * 3 + 1] += ny * push; a.P[i * 3 + 2] += nz * push; }
    }
    // a strap lies on whatever is under it, and over a collar
    if (g.bag || g.over) {
      const below = laid.filter(b => b !== a && !b.g.bag && !b.g.over && !b.g.head && b.w.name !== 'scarf'), near: number[] = [], y1 = g.bag ? p[S.jointAt.hips * 3 + 1] - .05 * s : p[S.jointAt.chest * 3 + 1] - .13 * s, wide = g.bag ? .052 : .034; for (const b of below) if (!b.g.feet && b.w.layer >= 2) for (let j = 1; j < b.P.length; j += 3) if (b.P[j] > y1 && b.hid[(j - 1) / 3] < .02) near.push(b.P[j - 1], b.P[j], b.P[j + 1]);
      if (g.bag) a.support = near;
      let lie: Float32Array | null = null; if (g.bag) { // how far the strap has to come down onto the cloth, and evenly in between where there is none
        const W = webOf(g), known = new Uint8Array(g.n), K = new Float32Array(g.n); for (let i = 0; i < g.n; i++) { let hold = 0, want = 0; for (let k = 0; k < 4; k++) if (g.bone[i * 4 + k] === B.bag) hold += g.part[i * 4 + k]; const v = g.share[i * 2] / 255, w = g.share[i * 2 + 1] / 255; for (const b of below) { under(S, b, g.tie[i * 3], g.tie[i * 3 + 1], g.tie[i * 3 + 2], 1 - v - w, v, w, s, T3); if (T3[0] > .3 && T3[1] < .08) want = Math.max(want, T3[1] + .0095 * s); } if (hold > 40) { known[i] = 1; K[i] = Math.max(0, want - a.out[i]); } else if (want) { known[i] = 1; K[i] = want - a.out[i]; } }
        for (let n = 0; n < 40; n++) for (let i = 0; i < g.n; i++) if (!known[i] || n > 34) { let q = 0; const A = W.from[i], C = W.from[i + 1]; for (let j = A; j < C; j++) q += K[W.to[j]]; if (C > A) K[i] = known[i] ? mix(K[i], q / (C - A), .5) : q / (C - A); } lie = K; }
      for (let i = 0; i < g.n; i++) {
        const ta = g.tie[i * 3], tb = g.tie[i * 3 + 1], tc = g.tie[i * 3 + 2], v = g.share[i * 2] / 255, w = g.share[i * 2 + 1] / 255, u = 1 - v - w, me = a.out[i]; if (!g.bag) { under(S, a, ta, tb, tc, u, v, w, s, T3); if (T3[0] > .5) continue; }
        let want = 0, hold = 0; for (let k = 0; k < 4; k++) if (g.bone[i * 4 + k] === B.bag) hold += g.part[i * 4 + k]; for (const b of below) { under(S, b, ta, tb, tc, u, v, w, s, T3); if (T3[0] > .3 && T3[1] < .08) want = Math.max(want, T3[1] + (g.bag ? .0095 : .0045) * s); } let k = want && !(g.bag && hold > 40) ? want - me : Math.max(0, want - me); if (lie) k = lie[i];
        const A = ta * 3, B2 = tb * 3, C = tc * 3, q = i * 3; let nx = N[A] * u + N[B2] * v + N[C] * w, ny = N[A + 1] * u + N[B2 + 1] * v + N[C + 1] * w, nz = N[A + 2] * u + N[B2 + 2] * v + N[C + 2] * w; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const x0 = a.P[q] + nx * k, y0 = a.P[q + 1] + ny * k, z0 = a.P[q + 2] + nz * k; let up = 0;
        if (hold < 40 && y0 > y1) for (let j = 0; j < near.length; j += 3) { const x = near[j] - x0, y = near[j + 1] - y0, z = near[j + 2] - z0, d = x * nx + y * ny + z * nz; if (d < -.004 * s || d > .034 * s) continue; const far = Math.sqrt(Math.max(0, x * x + y * y + z * z - d * d)) / s; if (far < wide) up = Math.max(up, (d + (g.bag ? .0075 : .0045) * s) * ramp(wide, wide * .55, far)); } k += up;
        a.P[q] += nx * k; a.P[q + 1] += ny * k; a.P[q + 2] += nz * k;
      }
      if (g.bag && !laid.some(b => b.w.name === 'scarf')) {
        atShoulder(a.P, near, p[S.jointAt.shoL * 3 + 1], p[S.jointAt.hipL * 3 + 2], s);
      }
    }
    const boot = g.feet || g.skirt ? undefined : outer.find(b => b.g.feet); if (boot) tuck(S, a, boot, p, s);
    const tri = g.tri[0], rows = pointsOf(g, tri); a.N = upright(a.P, rows, normalsOf(a.P, rows));
  }
}
/** Settle the top bend on the coat without narrowing the strap. Leave
 * room for a scarf, which is dressed separately from the jacket. */
function atShoulder(P: Float32Array, cloth: number[], shoulder: number, mid: number, s: number) {
  for (let i = 0; i < P.length; i += 3) {
    const y = P[i + 1], z = P[i + 2];
    if (y < shoulder + .037 * s || z < mid + .025 * s) continue;
    let gap = (.085 * s) ** 2, to = -1;
    for (let q = 0; q < cloth.length; q += 3) {
      const x = cloth[q] - P[i], dy = cloth[q + 1] - y, dz = cloth[q + 2] - z;
      const d = dy * dy + dz * dz + 2 * x * x;
      if (d < gap) { gap = d; to = q; }
    }
    const d = Math.sqrt(gap);
    if (to < 0 || d <= .016 * s) continue;
    const w = Math.min(.026 * s, d - .016 * s) / d * ramp(shoulder + .037 * s, shoulder + .080 * s, y);
    P[i + 1] += w * (cloth[to + 1] - y);
    P[i + 2] += w * (cloth[to + 2] - z);
  }
}

/** A straight span can run through a pocket even when both ends clear
 * the jacket. Project the nearby cloth onto each span in the plane of
 * the chest. Move both ends together where the cloth comes through.
 * The hanging pouch below the waist must stay free to swing. */
function clearSpans(P: Float32Array, rows: Uint16Array, cloth: number[], low: number, high: number, mid: number, s: number, coarse: boolean) {
  const lifts = new Float32Array(P.length / 3), width = .027 * s, limit = (coarse ? .021 : .011) * s;
  for (let j = 0; j < rows.length; j++) {
    const a = rows[j], b = rows[j % 3 === 2 ? j - 2 : j + 1];
    const x = P[3 * a], y = P[3 * a + 1], z = P[3 * a + 2];
    const u = P[3 * b], v = P[3 * b + 1], w = P[3 * b + 2];
    if (y < low || v < low || Math.min(y, v) > high) continue;
    const side = z > mid ? 1 : -1;
    if (Math.min((z - mid) * side, (w - mid) * side) < .032 * s) continue;
    const dx = u - x, dy = v - y, dz = w - z, length2 = dx * dx + dy * dy;
    if (length2 < (.020 * s) ** 2) continue;
    const bottom = Math.min(y, v) - width, top = Math.max(y, v) + width;
    let push = 0;
    for (let q = 0; q < cloth.length; q += 3) {
      if (cloth[q + 1] < bottom || cloth[q + 1] > top) continue;
      const rx = cloth[q] - x, ry = cloth[q + 1] - y, f = (rx * dx + ry * dy) / length2;
      if (f < .05 || f > .95) continue;
      const distance2 = (rx - dx * f) ** 2 + (ry - dy * f) ** 2;
      if (distance2 > width * width) continue;
      const above = (cloth[q + 2] - z - dz * f) * side;
      if (above < -.004 * s || above > .065 * s) continue;
      push = Math.max(push, (above + .004 * s) * .8 * ramp(width * width, .25 * width * width, distance2));
      if (push >= limit) { push = limit; break; }
    }
    if (push > Math.abs(lifts[a])) lifts[a] = push * side;
    if (push > Math.abs(lifts[b])) lifts[b] = push * side;
  }
  for (let i = 0; i < lifts.length; i++) P[i * 3 + 2] += lifts[i];
}
/** Trousers go into a tall boot: from a hand above its rim they draw in to what the shaft can hold. */
function tuck(S: Stock, a: Laid, b: Laid, p: Float32Array, s: number): void {
  const BINS = 12, turn = (x: number, z: number) => (Math.atan2(z, x) / (Math.PI * 2) + 1) % 1 * BINS;
  for (const side of ['L', 'R'] as const) {
    const k = S.jointAt['kne' + side] * 3, f = S.jointAt['foot' + side] * 3, sg = side === 'L' ? 1 : -1, H = p[k + 1] - p[f + 1], cx = (y: number) => p[f] + (p[k] - p[f]) * (y - p[f + 1]) / H, cz = (y: number) => p[f + 2] + (p[k + 2] - p[f + 2]) * (y - p[f + 1]) / H, top = new Float32Array(BINS).fill(-FAR), wide = new Float32Array(BINS);
    for (let i = 0; i < b.g.n; i++) { const x = b.P[i * 3], y = b.P[i * 3 + 1], z = b.P[i * 3 + 2]; if (x * sg <= 0) continue; const qx = x - cx(y), qz = z - cz(y), n = Math.floor(turn(qx, qz)) % BINS; if (y > top[n]) { top[n] = y; wide[n] = Math.hypot(qx, qz); } }
    const high = Math.max(...top); for (let n = 0; n < BINS; n++) if (top[n] < high - .05 * s) { let l = n, r = n; for (let i = 1; i < BINS && top[l] < high - .05 * s; i++) l = (n + BINS - i) % BINS; for (let i = 1; i < BINS && top[r] < high - .05 * s; i++) r = (n + i) % BINS; top[n] = Math.min(top[l], top[r]); wide[n] = -(Math.abs(wide[l]) + Math.abs(wide[r])) / 2; } for (let n = 0; n < BINS; n++) wide[n] = Math.abs(wide[n]);
    for (let i = 0; i < a.g.n; i++) { const o = i * 3, x = a.P[o], y = a.P[o + 1], z = a.P[o + 2]; if (x * sg <= 0 || y > high + .13 * s) continue; const X = cx(y), Z = cz(y), qx = x - X, qz = z - Z, R = Math.hypot(qx, qz), v = turn(qx, qz) - .5 + BINS, n = Math.floor(v) % BINS, m = (n + 1) % BINS, w = v - Math.floor(v), rim = mix(top[n], top[m], w), room = mix(wide[n], wide[m], w) - .012 * s; if (R <= room) continue; const t = mix(R, room, ramp(rim + .12 * s, rim + .045 * s, y)) / R; a.P[o] = X + qx * t; a.P[o + 2] = Z + qz * t; }
  }
}
/** A second cuff never lies well inside the first. */
const FOREARM = new Set((['L', 'R'] as const).flatMap(s => [ARM.fore, ARM.twi, ARM.hand].map(k => armAt(s) + k))), SLEEVES = new WeakMap<Garment, boolean>();
function longSleeved(g: Garment): boolean { let y = SLEEVES.get(g); if (y === undefined) { const f = known().fore; SLEEVES.set(g, y = f.filter(i => g.deep[i] !== 255).length > f.length * .7); } return y; }
const POINTS = new WeakMap<Garment, Uint16Array>();
/** How much of its room a garment gives up on top of the shoulder, and round the upper arm. Knitting clings, a coat has something in its shoulders. */
const ROOM: Record<string, readonly [number, number]> = { jumper: [.70, .42], cardigan: [.66, .36], tee: [.72, .30], longtee: [.72, .34], nightshirt: [.70, .34], blouse: [.66, .28], shirt: [.70, .28], jacket: [.50, .24], suit: [.35, .20], uniform: [.35, .20], peacoat: [.40, .24], raincoat: [.45, .24], fieldvest: [.45, 0], scarf: [0, 0] };
function pointsOf(g: Garment, tri: Uint16Array): Uint16Array { let r = POINTS.get(g); if (!r) POINTS.set(g, r = Uint16Array.from(tri, c => g.corner[c])); return r; }

/** Long hair lies on the coat, not in it. */
function collar(S: Stock, laid: Laid[], p: Float32Array, N: Float32Array, s: number): ((x: number, y: number, z: number, o: number[]) => void) | undefined {
  const g = laid.filter(l => !l.g.head && !l.g.bag && !l.g.feet && l.w.name !== 'scarf').map(l => l.g), scarf = laid.find(l => l.w.name === 'scarf')?.g; if (!g.length) return undefined; const J = S.jointAt, y1 = p[J.neck * 3 + 1] + .05 * s, y0 = p[J.chest * 3 + 1] - .10 * s, pts: number[] = [], out: number[] = []; for (const r of S.hull) { if (out[r] !== undefined || p[r * 3 + 1] > y1 || p[r * 3 + 1] < y0) continue; let d = 0; const i = S.ptOf[r]; for (const q of scarf ? [...g, scarf] : g) if (q.deep[i] !== 255) d = Math.max(d, q.deep[i] * 4e-4 * s); out[r] = d; pts.push(r); }
  return (x, y, z, o) => { o[0] = o[1] = o[2] = 0; if (y > y1) return; let e = FAR, r = -1; for (const i of pts) { const a = i * 3, d = (p[a] - x) ** 2 + (p[a + 1] - y) ** 2 + (p[a + 2] - z) ** 2; if (d < e) { e = d; r = i; } } if (r < 0) return; const a = r * 3, d = (x - p[a]) * N[a] + (y - p[a + 1]) * N[a + 1] + (z - p[a + 2]) * N[a + 2], want = out[r] + .004 * s; if (d < want) { const k = (want - d) * ramp(y1, y1 - .04 * s, y); o[0] = N[a] * k; o[1] = N[a + 1] * k; o[2] = N[a + 2] * k; } };
}

/** The front of an eyeball, rings about the way it looks. The shader draws the rest. */
function eyeball(E: number[], R: number, bone: number, side: number, level: number): void {
  const rings = [[0, .20, .36, .46, .62, .86, 1.16, 1.5], [0, .34, .62, 1.05, 1.5], [0, 1]][level], n = [16, 9, 6][level], run = level === 0 ? 0 : level + 2, first = pile.n; pile.room(rings.length * (n + 1)); const P = [0, 0, 0], N = [0, 0, 0];
  for (let i = 0; i < rings.length; i++) for (let j = 0; j < (i ? n : 1); j++) { const a = rings[i], b = j / n * Math.PI * 2; let x = Math.sin(a) * Math.cos(b), y = Math.sin(a) * Math.sin(b), z = Math.cos(a); if (level === 2) { /* from afar only what shows between the lids */ x = i * [.80, .42, -.42, -.80, -.42, .42][j]; y = i * [-.02, .25, .25, -.02, -.20, -.20][j]; z = Math.sqrt(1 - x * x - y * y); } N[0] = x; N[1] = y; N[2] = z; P[0] = E[0] + x * R; P[1] = E[1] + y * R; P[2] = E[2] + z * R; const v = pile.put(P, N, 0), o = v * 4; pile.uv[v * 2] = Math.round((x * .5 + .5) * 65535); pile.uv[v * 2 + 1] = Math.round((y * .5 + .5) * 65535); pile.al[o] = 0; pile.al[o + 1] = 0; pile.al[o + 2] = 0; pile.si[o] = bone; pile.si[o + 1] = pile.si[o + 2] = pile.si[o + 3] = 0; pile.sw[o] = 255; pile.sw[o + 1] = pile.sw[o + 2] = pile.sw[o + 3] = 0; pile.part[o] = PART.eye; pile.part[o + 1] = side; pile.part[o + 2] = 0; pile.part[o + 3] = 255; pile.tint[o] = 255; pile.tint[o + 1] = pile.tint[o + 2] = pile.tint[o + 3] = 0; pile.face[v * 2] = 65535; pile.face[v * 2 + 1] = 0; }
  for (let j = 0; j < n; j++) pile.tri(run, first, first + 1 + j, first + 1 + (j + 1) % n); for (let i = 1; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = first + 1 + (i - 1) * n + j, b = first + 1 + (i - 1) * n + (j + 1) % n, c = a + n, d = b + n; pile.tri(run, a, c, b); pile.tri(run, b, c, d); }
}

// ----------------------------------------------------------------------- hands
const DIGITS: readonly (readonly [string, string, string, string])[] = [['th1', 'th2', 'th3', 'tip0'], ['in1', 'in2', 'in3', 'tip1'], ['mi1', 'mi2', 'mi3', 'tip2'], ['ri1', 'ri2', 'ri3', 'tip3'], ['li1', 'li2', 'li3', 'tip4']];
/** Which way a hand lies: along the forearm, toward the thumb, out of the back. */
function frameOf(e: number[], w: number[], s: number, o: Float32Array): void { let dx = w[0] - e[0], dy = w[1] - e[1], dz = w[2] - e[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; let cx = -dz * dx, cy = -dz * dy, cz = 1 - dz * dz; const m = Math.hypot(cx, cy, cz); cx /= m; cy /= m; cz /= m; o.set([dx, dy, dz, cx, cy, cz, s * (cy * dz - cz * dy), s * (cz * dx - cx * dz), s * (cx * dy - cy * dx)]); }
/** Bring every joint of the hand to where the plan has it, and the skin with it. */
function layHands(S: Stock, L: Lore, p: Float32Array, shape: HandShape, frames: { L: Float32Array; R: Float32Array }): void {
  for (const side of [0, 1] as const) {
    const X = side ? 'R' : 'L', J = S.jointAt, get = (n: string) => { const r = J[n + X] * 3; return [p[r], p[r + 1], p[r + 2]]; }, W = get('hand'), F = frames[X]; frameOf(get('fore'), W, side ? -1 : 1, F); const plan = (q: readonly number[]) => [0, 1, 2].map(i => W[i] + (F[i] * q[0] + F[3 + i] * q[1] + F[6 + i] * q[2]) / 1000);
    const from = DIGITS.map(d => d.map(get)), to = DIGITS.map((d, f) => d.map((_, i) => plan(handJoint(shape, f, i)))), segs = new Map<number, { S: number[]; T: number[]; q: number[]; d: number[]; k: number }>(), arm = armAt(X), kn = knuckleAt(X), boneOf = (f: number, i: number) => f === 0 ? [arm + ARM.th1, arm + ARM.th2, kn + KNUCKLE.th3][i] : f === 1 ? [arm + ARM.in1, arm + ARM.in2, kn + KNUCKLE.in3][i] : kn + [0, 0, KNUCKLE.mi1, KNUCKLE.ri1, KNUCKLE.li1][f] + i;
    DIGITS.forEach((_, f) => { for (let i = 0; i < 3; i++) { const a = [0, 1, 2].map(c => from[f][i + 1][c] - from[f][i][c]), b = [0, 1, 2].map(c => to[f][i + 1][c] - to[f][i][c]), la = Math.hypot(...a), lb = Math.hypot(...b), u = a.map(x => x / la), v = b.map(x => x / lb), w = 1 + u[0] * v[0] + u[1] * v[1] + u[2] * v[2], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0], w], n = Math.hypot(...q); segs.set(boneOf(f, i), { S: from[f][i], T: to[f][i], q: q.map(x => x / n), d: u, k: lb / la - 1 }); } });
    const roots = DIGITS.map((_, f) => [from[f][0], to[f][0]]), o = [0, 0, 0], move = (bone: number, x: number, y: number, z: number, wt: number) => {
      const g = segs.get(bone); if (!g) { // the palm goes as its knuckles do, less and less toward the wrist
        let sum = 1 / ((x - W[0]) ** 2 + (y - W[1]) ** 2 + (z - W[2]) ** 2 + 2e-5), a = 0, b = 0, c = 0; for (const [q, r] of roots) { const k = 1 / ((x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2 + 2e-5); sum += k; a += k * (r[0] - q[0]); b += k * (r[1] - q[1]); c += k * (r[2] - q[2]); } const palm = bone === arm + ARM.hand ? 1 : 0; o[0] += wt * (x + a / sum * palm); o[1] += wt * (y + b / sum * palm); o[2] += wt * (z + c / sum * palm); return; }
      let rx = x - g.S[0], ry = y - g.S[1], rz = z - g.S[2]; const a = (rx * g.d[0] + ry * g.d[1] + rz * g.d[2]) * g.k; rx += g.d[0] * a; ry += g.d[1] * a; rz += g.d[2] * a; const [i, j, k, w] = g.q, tx = 2 * (j * rz - k * ry), ty = 2 * (k * rx - i * rz), tz = 2 * (i * ry - j * rx); o[0] += wt * (g.T[0] + rx + w * tx + j * tz - k * ty); o[1] += wt * (g.T[1] + ry + w * ty + k * tx - i * tz); o[2] += wt * (g.T[2] + rz + w * tz + i * ty - j * tx); };
    for (const { row, side: s } of L.hand) if (s === side) { const a = row * 3, b = row * 4; o[0] = o[1] = o[2] = 0; let sum = 0; for (let k = 0; k < 4; k++) sum += S.share[b + k]; for (let k = 0; k < 4; k++) if (S.share[b + k]) move(S.bone[b + k], p[a], p[a + 1], p[a + 2], S.share[b + k] / sum); p[a] = o[0]; p[a + 1] = o[1]; p[a + 2] = o[2]; }
    DIGITS.forEach((d, f) => d.forEach((n, i) => { const r = J[n + X] * 3; for (let c = 0; c < 3; c++) p[r + c] = to[f][i][c]; }));
  }
}

/** Joints in the order of the matrices, metres, standing on the floor in their shoes. */
function joined(S: Stock, p: Float32Array, hand: HandShape, frames: { L: Float32Array; R: Float32Array }, h: number, lift: number, big: number): Float32Array {
  const o = new Float32Array(SKINNED * 3), J = S.jointAt, set = (b: number, x: number, y: number, z: number) => { o[b * 3] = x; o[b * 3 + 1] = y + lift; o[b * 3 + 2] = z; }, copy = (b: number, n: string) => { const r = J[n]; if (r === undefined) return false; set(b, p[r * 3], p[r * 3 + 1], p[r * 3 + 2]); return true; };
  NAMES.forEach((n, i) => { if (!copy(i, n)) copy(i, 'head'); }); const ey = p[J.eyeL * 3 + 1], ez = p[J.eyeL * 3 + 2], kn = p[J.kneL * 3 + 1], hy = p[J.hipL * 3 + 1]; set(B.hemF, 0, kn, 0); set(B.hemB, 0, kn, 0); set(B.tail, 0, ey - .040 * big, ez - .150 * big); set(B.tail2, 0, ey - .135 * big, ez - .155 * big); set(B.bag, -h * .11, hy + h * .01, 0);
  for (const s of ['L', 'R'] as const) { // the hands: what the plan says, and the outer three fingers as one
    const a = armAt(s), k = knuckleAt(s), F = frames[s], w = J['hand' + s] * 3, put = (b: number, q: readonly number[]) => set(b, ...[0, 1, 2].map(i => p[w + i] + (F[i] * q[0] + F[3 + i] * q[1] + F[6 + i] * q[2]) / 1000) as [number, number, number]), mean = (i: number) => [0, 1, 2].map(x => (handJoint(hand, 2, i)[x] + handJoint(hand, 3, i)[x] + handJoint(hand, 4, i)[x]) / 3);
    put(a + ARM.th1, handJoint(hand, 0, 0)); put(a + ARM.th2, handJoint(hand, 0, 1)); put(a + ARM.in1, handJoint(hand, 1, 0)); put(a + ARM.in2, handJoint(hand, 1, 1)); put(a + ARM.fi1, mean(0)); put(a + ARM.fi2, mean(1)); put(k + KNUCKLE.th3, handJoint(hand, 0, 2)); put(k + KNUCKLE.in3, handJoint(hand, 1, 2)); for (const [f, n] of [[2, KNUCKLE.mi1], [3, KNUCKLE.ri1], [4, KNUCKLE.li1]] as const) for (let i = 0; i < 3; i++) put(k + n + i, handJoint(hand, f, i));
  }
  void legAt; void FINGERS; void THUMB; return o;
}

/** Where the face has its features. */
function features(L: Lore, p: Float32Array, balls: Float32Array, lift: number, big: number, who: Who): { f: Face; S: number; headZ: number } {
  let top = -FAR; for (const r of L.head) top = Math.max(top, p[r * 3 + 1]); const S = (top - p[L.low * 3 + 1]) * 1000 / 232, ey = balls[1] - lift, headZ = balls[2] * 1000 - 60 * S + 2 * S, y = (r: number) => (p[r * 3 + 1] - ey) * 1000 / S, z = (r: number) => (p[r * 3 + 2] * 1000 - headZ) / S; void big;
  return { S, headZ, f: { muY: y(L.lip), muZ: z(L.lip) + 4, skW: Math.abs(p[L.side * 3]) * 1000 / S, tiY: y(L.nose), tiZ: z(L.nose), chY: y(L.low) + 13, chR: 13, chZ: z(L.chin) - 13, eyU: 7, eyL: 4, s1: who.odd[1], s2: who.odd[1] } };
}
/** The tape measure, over the clothes. */
function measured(S: Stock, L: Lore, p: Float32Array, laid: Laid[], J: Float32Array, N: Float32Array, o: { h: number; lift: number; s: number; q: number; age: number; kid: number; old: number; fem: number; b: number; r: number; hand: number; face: { S: number; headZ: number } }): Body {
  const { h, lift } = o, mm = 1000, hipY = J[B.hipL * 3 + 1] * mm, shY = J[B.clavL * 3 + 1] * mm - h * .008, T = shY - hipY, ys = [-.155, 0, .16, .35, .55, .725, .832].map(t => hipY + t * T), aw: number[] = [], df: number[] = [], db: number[] = [], cz: number[] = [], out = new Float32Array(S.pts.length); const cloth = laid.filter(l => !l.g.head && !l.g.bag && l.w.name !== 'scarf');
  S.pts.forEach((_, i) => { let d = 0; for (const l of cloth) if (l.g.deep[i] !== 255 && l.g.deep[i] < 90) d = Math.max(d, l.g.deep[i] * 4e-4 * o.s); out[i] = d; });
  const far = (y: number, f: (x: number, z: number) => number): number => { let m = -FAR; for (let q = 0; q < S.pts.length; q++) { const r = S.pts[q]; if (!L.trunk[r]) continue; const a = r * 3, Y = (p[a + 1] + lift) * mm; const w = Math.abs(Y - y) / (h * .016); if (w > 1.6) continue; m = Math.max(m, f((p[a] + N[a] * out[q]) * mm, (p[a + 2] + N[a + 2] * out[q]) * mm) - Math.max(0, w - 1) * 8); } return m; };
  for (const y of ys) { const w = far(y, x => Math.abs(x)), f = far(y, (x, z) => Math.abs(x) < h * .05 ? z : -FAR * 100), k = far(y, (x, z) => Math.abs(x) < h * .06 ? -z : -FAR * 100); aw.push((w > 0 ? w : h * .09) - 14); df.push((f > -500 ? f : h * .06) - 22); db.push((k > -500 ? k : h * .06) - 20); cz.push(0); }
  const round = (a: number, b: number, t: number): number => { const A = [J[a * 3], J[a * 3 + 1], J[a * 3 + 2]], D = [J[b * 3] - A[0], J[b * 3 + 1] - A[1], J[b * 3 + 2] - A[2]], l2 = D[0] ** 2 + D[1] ** 2 + D[2] ** 2; let sum = 0, n = 0; for (let q = 0; q < S.pts.length; q++) { const r = S.pts[q]; if (S.skirt.length && r >= S.skin && !L.hullAt.includes(r)) continue; const x = p[r * 3] - A[0], y = p[r * 3 + 1] + lift - A[1], z = p[r * 3 + 2] - A[2], u = (x * D[0] + y * D[1] + z * D[2]) / l2; if (Math.abs(u - t) > .10) continue; const e = Math.hypot(x - D[0] * u, y - D[1] * u, z - D[2] * u); if (e > .16) continue; sum += e + Math.min(.02, out[q]); n++; } return n ? sum / n * mm : h * .03; };
  let tip = .16 * h / mm, heel = .05 * h / mm; const fz = J[B.footL * 3 + 2]; { let a = -FAR, b = FAR; for (const r of L.feet[0]) { a = Math.max(a, p[r * 3 + 2]); b = Math.min(b, p[r * 3 + 2]); } for (const l of laid) if (l.g.feet) for (let i = 0; i < l.P.length; i += 3) if (l.P[i] > 0 && l.P[i + 1] < .03) { a = Math.max(a, l.P[i + 2]); b = Math.min(b, l.P[i + 2]); } if (a > -1) { tip = a - fz; heel = fz - b; } }
  const wrist = round(B.elbL, B.handL, .94);
  return { h, sole: lift * mm, S: o.face.S, age: o.age, kid: o.kid, old: o.old, fem: o.fem, b: o.b, r: o.r, ys, aw, df, db, cz, hipY, hipX: Math.abs(J[B.hipL * 3]) * mm, waistY: hipY + .35 * T, bustY: hipY + .72 * T, bust: 0, headZ: o.face.headZ, hand: o.hand, foot: (tip + heel) * mm, rThi: round(B.hipL, B.kneL, .15), rMid: round(B.hipL, B.kneL, .5), rKnee: round(B.hipL, B.kneL, .97), rWri: wrist, tip, heel };
}
export type { Look };
