// From everything that was worked out to rows of small numbers.
import { box, reroute, route, steps, walk } from './box.mjs';
import { ZONES } from './body.mjs';
import { four, tails } from './weights.mjs';
import { around } from './tailor.mjs';

/** How finely the distance of cloth from the body is written down, metres: CLOTH in src/render/people/data.ts. */
const GRAIN = 1.5e-4;
const i16 = x => Math.max(-32768, Math.min(32767, Math.round(x)));
/** For each row the row before it that lies nearest: what one does, the other nearly does. */
function before(P, rows) { const par = new Uint16Array(rows.length); rows.forEach((r, i) => { let best = 0, d = Infinity; for (let j = i - 1; j >= 0; j--) { const q = rows[j], e = (P[r * 3] - P[q * 3]) ** 2 + (P[r * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[r * 3 + 2] - P[q * 3 + 2]) ** 2; if (e < d) { d = e; best = j; } } par[i] = best; }); return par; }

export function packBody(T, O, W, basis, features, units, log = () => {}) {
  const items = {}, B = basis, note = { grain: 2e-5, zones: ZONES, joints: O.jointNames, points: O.pts.length, skin: O.skin, ends: O.ends, cEnds: O.cEnds, kinds: B.names.map(n => n.replace('macrodetails/', '')), units: units.map(u => [u.name, u.big, u.rows.length]), features: features.map(f => [f.name, f.less && [f.less.big, f.less.rows.length], f.more && [f.more.big, f.more.rows.length]]), blocks: [] };
  // ---- the mean, and the directions people differ in
  const block = new Uint8Array(O.rows), at = new Uint16Array(O.rows); B.blocks.forEach((b, h) => b.rows.forEach((r, i) => { block[r] = h; at[r] = i; })); items.block = block; const par = B.blocks.map(b => before(B.mean3, b.rows));
  const res = (q, p, wide) => { const n = q.length / 3, o = new (wide ? Int16Array : Int8Array)(q.length); for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) o[c * n + i] = q[i * 3 + c] - (i ? q[p[i] * 3 + c] : 0); return o; };
  B.blocks.forEach((b, h) => { items['before' + h] = Uint16Array.from(par[h], (x, i) => i - x); const m = Int32Array.from({ length: b.rows.length * 3 }, (_, i) => i16(B.mean3[b.rows[i / 3 | 0] * 3 + i % 3] / note.grain / 2.5)); items['mean' + h] = res(m, par[h], true); const wide = b.comps.map(c => +c.wide); note.blocks.push({ rows: b.rows.length, wide }); b.comps.forEach((c, k) => { items[`way${h}_${k}`] = res(c.q, par[h], c.wide); }); items['mix' + h] = Float32Array.from(b.comps.flatMap(c => [...c.f])); });
  items.usual = Float32Array.from(B.mean);
  // ---- features and movements: only the rows that move
  const moves = (list, name) => { const rows = [], q = [[], [], []]; for (const m of list) { const has = new Map(m.rows.map((r, i) => [r, i])); let was = -1; m.rows.forEach((r, i) => { rows.push(r - was - 1); was = r; const b = B.blocks[block[r]], up = b.rows[par[block[r]][at[r]]], j = r === up ? undefined : has.get(up); for (let c = 0; c < 3; c++) q[c].push(m.q[i * 3 + c] - (j === undefined ? 0 : m.q[j * 3 + c])); }); } items[name + 'Row'] = Uint16Array.from(rows); items[name + 'By'] = Int8Array.from([...q[0], ...q[1], ...q[2]]); };
  moves(features.flatMap(f => [f.less, f.more]).filter(Boolean), 'feature'); moves(units, 'unit');
  // ---- what each point of skin answers to
  const bone = new Uint8Array(O.skin * 4), share = new Uint8Array(O.skin * 4); for (let r = 0; r < O.skin; r++) { const w = four(W[O.pts[r]] ?? new Map([[4, 1]])); for (let k = 0; k < 4; k++) { bone[k * O.skin + r] = w.i[k]; share[k * O.skin + r] = w.w[k]; } } items.bone = bone; items.share = share;
  // ---- corners and triangles, zone by zone
  const n = O.corners.length; items.corner = steps(Uint16Array.from(O.corners, c => c[0])); items.u = steps(Uint16Array.from(O.corners, c => Math.round(T.uv[c[1] * 2] * 8191 || 0))); items.v = steps(Uint16Array.from(O.corners, c => Math.round((1 - T.uv[c[1] * 2 + 1]) * 8191 || 0))); void n;
  note.levels = T.levels.map((l, k) => { const tri = [], ends = []; for (let z = 0; z < ZONES.length; z++) { l.zone.forEach((x, t) => { if (x !== z || k && z > ZONES.indexOf('foot')) return; for (let j = 0; j < 3; j++) tri.push(O.cornerAt.get(l.tri[t * 3 + j] + ':' + l.tex[t * 3 + j])); }); ends.push(tri.length); } items['tri' + k] = walk(Uint16Array.from(tri), O.cEnds[k + 1] ?? 0); return ends; });
  const A = around(T); items.pts = steps(Uint16Array.from(A.pts, i => O.at.get(i))); for (const k of ['hull', 'skirt', 'head']) { const a = Uint16Array.from(A[k], i => O.at.get(i)); items[k] = walk(Uint16Array.from(route(a).flatMap(t => [a[t * 3], a[t * 3 + 1], a[t * 3 + 2]]))); }
  const buf = box(items, note); for (const [k, v] of Object.entries(items)) if (!/^way/.test(k)) log(k, (v.steps ?? v.walk ?? v).length, 'numbers', box({ k: v }).length); log('ways', box(Object.fromEntries(Object.entries(items).filter(([k]) => /^way/.test(k)))).length, 'note', JSON.stringify(note).length, 'all', buf.length); return buf;
}

/** One hand and its arm, by itself: faces of four corners, the mean, the ways people differ in, and what each point answers to. */
export function packOwn({ face, basis: B, W, rows, nail }, log = () => {}) {
  const b = B.blocks[1], par = before(B.mean3, b.rows), grain = 2e-5, items = { back: Uint16Array.from(par, (x, i) => i - x) }, res = (q, wide) => { const n = q.length / 3, o = new (wide ? Int16Array : Int8Array)(q.length); for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) o[c * n + i] = q[i * 3 + c] - (i ? q[par[i] * 3 + c] : 0); return o; };
  items.mean = res(Int32Array.from({ length: rows * 3 }, (_, i) => i16(B.mean3[i] / grain)), true); const wide = b.comps.map(c => +c.wide); b.comps.forEach((c, k) => { items['way' + k] = res(c.q, c.wide); }); items.mix = Float32Array.from(b.comps.flatMap(c => [...c.f])); const bone = new Uint8Array(rows * 4), share = new Uint8Array(rows * 4); W.forEach((m, i) => { const w = four(m); for (let k = 0; k < 4; k++) { bone[k * rows + i] = w.i[k]; share[k * rows + i] = w.w[k]; } }); items.bone = bone; items.share = share; items.face = steps(Uint16Array.from(face.flatMap(q => [q[0], q[1], q[2], q[3] ?? 65535])));
  items.nail = Int8Array.from({ length: rows * 2 }, (_, i) => nail[(i % rows) * 2 + Math.floor(i / rows)]);
  const buf = box(items, { grain, rows, wide }); log('own hand', buf.length, 'bytes'); return buf;
}

/** Points of the part of a shirt that is its turned-down collar. 0 or 255 by point. */
function leaf(g, part, pts) { const on = new Set(), l = g.levels; for (const { tri, tag } of l) tag.forEach((k, t) => { if (k === part) for (let j = 0; j < 3; j++) on.add(tri[t * 3 + j]); }); return Uint8Array.from(pts, p => on.has(p) ? 255 : 0); }

/** One garment. how: how much of it hangs free below the hips; note: what else the modeller should know about it. */
export function packWear(tl, g, { how = 0, ...note } = {}) {
  const { O } = tl, J = tl.men[0].at, P = g.P[0], pts = [], at = new Map(), cor = [], cAt = new Map(), ends = [], cEnds = [], items = {}; for (const l of [...g.levels].reverse()) { reroute(l); l.tri.forEach((p, k) => { if (!at.has(p)) { at.set(p, pts.length); pts.push(p); } const c = p + ':' + l.tex[k]; if (!cAt.has(c)) { cAt.set(c, cor.length); cor.push([at.get(p), l.tex[k]]); } }); ends.unshift(pts.length); cEnds.unshift(cor.length); }
  const n = pts.length, tie = new Uint16Array(n * 3), share = new Uint8Array(n * 2), off = new Int16Array(n * 4), bone = new Uint8Array(n * 4), part = new Uint8Array(n * 4); pts.forEach((p, i) => { const { t, w, d, r } = g.ties.get(p); for (let k = 0; k < 3; k++) { tie[k * n + i] = O.at.get(t[k]); off[(k + 1) * n + i] = i16(r[k] / GRAIN); } off[i] = i16(d / GRAIN); let a = Math.round(w[1] * 255), b = Math.round(w[2] * 255); if (a + b > 255) b = 255 - a; share[i] = a; share[n + i] = b; const f = four(how ? tails(g.w[p], [P[p * 3], P[p * 3 + 1], P[p * 3 + 2]], J, how) : g.w[p]); for (let k = 0; k < 4; k++) { bone[k * n + i] = f.i[k]; part[k * n + i] = f.w[k]; } });
  items.tie = tie; items.share = share; items.off = off; items.bone = bone; items.part = part; items.corner = steps(Uint16Array.from(cor, c => c[0])); items.u = steps(Uint16Array.from(cor, c => Math.round(Math.max(0, Math.min(1, g.uv[c[1] * 2])) * 2047))); items.v = steps(Uint16Array.from(cor, c => Math.round(Math.max(0, Math.min(1, 1 - g.uv[c[1] * 2 + 1])) * 2047)));
  g.levels.forEach((l, k) => { items['tri' + k] = walk(Uint16Array.from(l.tri, (p, j) => cAt.get(p + ':' + l.tex[j])), cEnds[k + 1] ?? 0); }); const c = tl.cover(g), H = tl.pts.length; items.deep = Uint8Array.from({ length: H }, (_, i) => c.d[i] === Infinity ? 255 : Math.min(254, Math.max(0, Math.round(c.d[i] / 4e-4)))); items.edge = Uint8Array.from({ length: H }, (_, i) => Math.min(255, Math.round(c.e[i] / 2e-3)));
  if (note.collar) items.fall = leaf(g, note.collar, pts);
  return box(items, { points: ends, corners: cEnds, texel: +g.texel.toFixed(4), ...note });
}

/** All the hair: every style under its own name. */
export function packHair(L) { const items = {}; for (const k of ['lock', 'tie', 'off', 'share', 'roll', 'open', 'wide', 'solid', 'hang']) items[k] = L[k]; return box(items, {}); }
