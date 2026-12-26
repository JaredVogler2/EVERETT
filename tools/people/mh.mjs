// Reading MakeHuman's own files: the base mesh, the shape targets, the way they
// are mixed, and the things that are bound to the mesh. Nothing in here is
// theirs but the file formats. The data is CC0 (see docs/ASSETS.md).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';

/** An .obj, with quads kept as quads. Corner arrays are [v, v, v, v], with -1 last for a triangle. */
export function readObj(file) {
  const v = [], vt = [], fv = [], ft = [], fg = [], groups = []; let g = -1;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.startsWith('v ')) { const a = line.trim().split(/\s+/); v.push(+a[1], +a[2], +a[3]); }
    else if (line.startsWith('vt ')) { const a = line.trim().split(/\s+/); vt.push(+a[1], +a[2]); }
    else if (line.startsWith('g ')) { const n = line.slice(2).trim(); g = groups.indexOf(n); if (g < 0) { g = groups.length; groups.push(n); } }
    else if (line.startsWith('f ')) {
      const c = line.trim().split(/\s+/).slice(1).map(s => s.split('/')), a = c.map(x => +x[0] - 1), b = c.map(x => x[1] ? +x[1] - 1 : 0);
      if (a.length === 3) { fv.push(a[0], a[1], a[2], -1); ft.push(b[0], b[1], b[2], -1); fg.push(g); }
      else if (a.length === 4) { fv.push(...a); ft.push(...b); fg.push(g); }
      else for (let i = 1; i + 1 < a.length; i++) { fv.push(a[0], a[i], a[i + 1], -1); ft.push(b[0], b[i], b[i + 1], -1); fg.push(g); }
    }
  }
  return { v: Float64Array.from(v), vt: Float64Array.from(vt), fv: Int32Array.from(fv), ft: Int32Array.from(ft), fg: Int16Array.from(fg), groups };
}

/** A shape target: which vertices move, and how far. */
export function readTarget(file) {
  const text = file.endsWith('.gz') ? gunzipSync(readFileSync(file)).toString('utf8') : readFileSync(file, 'utf8'), i = [], d = [];
  for (const line of text.split('\n')) { const s = line.trim(); if (!s || s[0] === '#' || s[0] === '"') continue; const a = s.split(/\s+/); if (a.length < 4) continue; i.push(+a[0]); d.push(+a[1], +a[2], +a[3]); }
  return { i: Int32Array.from(i), d: Float64Array.from(d) };
}

export class Source {
  constructor(dir) { this.dir = dir; this.data = join(dir, 'mpfb'); this.packs = join(dir, 'packs'); this.cache = new Map(); this.base = readObj(join(this.data, '3dobjs/base.obj')); this.count = this.base.v.length / 3; }
  /** By path without its ending, below the targets folder. Null if there is none. */
  target(name) {
    if (this.cache.has(name)) return this.cache.get(name);
    const p = join(this.data, 'targets', name + '.target.gz'), q = join(this.data, 'targets', name + '.target'), t = existsSync(p) ? readTarget(p) : existsSync(q) ? readTarget(q) : null;
    this.cache.set(name, t); return t;
  }
  pack(path) { const k = 'pack:' + path; if (!this.cache.has(k)) this.cache.set(k, readTarget(join(this.packs, path))); return this.cache.get(k); }
  list(dir) { return readdirSync(join(this.data, 'targets', dir)).filter(f => f.includes('.target')).map(f => f.replace(/\.target(\.gz)?$/, '')); }
  mirror() { const m = new Int32Array(this.count).fill(-1); for (const line of readFileSync(join(this.data, 'mesh_metadata/hm08.mirror'), 'utf8').split('\n')) { const a = line.trim().split(/\s+/); if (a.length >= 2) { m[+a[0]] = +a[1]; m[+a[1]] = +a[0]; } } for (let i = 0; i < m.length; i++) if (m[i] < 0) m[i] = i; return m; }
  weights(rig) { return JSON.parse(readFileSync(join(this.data, 'rigs/standard/weights.' + rig + '.json'), 'utf8')).weights; }
  rig(name) { return JSON.parse(readFileSync(join(this.data, 'rigs/standard/rig.' + name + '.json'), 'utf8')); }
  groups() { return JSON.parse(readFileSync(join(this.data, 'mesh_metadata/basemesh_vertex_groups.json'), 'utf8')); }
}
export const addTo = (out, t, w) => { if (!t || !w) return; const { i, d } = t; for (let k = 0; k < i.length; k++) { const o = i[k] * 3; out[o] += w * d[k * 3]; out[o + 1] += w * d[k * 3 + 1]; out[o + 2] += w * d[k * 3 + 2]; } };

/** MakeHuman's sliders run 0..1. Which two named ends a value lies between, and how much of each. */
const between = (x, stops) => { for (let k = 0; k + 1 < stops.length; k++) { const [a, an] = stops[k], [b, bn] = stops[k + 1]; if (x <= b || k + 2 === stops.length) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return [[an, 1 - t], [bn, t]].filter(p => p[1] > 1e-6); } } };
export const AGES = [[0, 'baby'], [.1875, 'child'], [.5, 'young'], [1, 'old']], MUSCLE = [[0, 'minmuscle'], [.5, 'averagemuscle'], [1, 'maxmuscle']], WEIGHT = [[0, 'minweight'], [.5, 'averageweight'], [1, 'maxweight']];
/** m = {male, age, muscle, weight, african, asian, caucasian, height, proportions, cup, firm}, each 0..1. Gives [target, weight] pairs. */
export function macros(m) {
  const out = [], sex = [['female', 1 - m.male], ['male', m.male]].filter(p => p[1] > 1e-6), age = between(m.age, AGES), mus = between(m.muscle, MUSCLE), wei = between(m.weight, WEIGHT), races = ['african', 'asian', 'caucasian'], all = races.reduce((s, r) => s + (m[r] ?? 0), 0) || 1;
  for (const [g, a] of sex) for (const [y, b] of age) {
    for (const r of races) if (m[r]) out.push([`macrodetails/${r}-${g}-${y}`, a * b * m[r] / all]);
    for (const [u, c] of mus) for (const [w, d] of wei) {
      const k = a * b * c * d; out.push([`macrodetails/universal-${g}-${y}-${u}-${w}`, k]);
      if (m.height !== .5 && m.height !== undefined) out.push([`macrodetails/height/${g}-${y}-${u}-${w}-${m.height < .5 ? 'min' : 'max'}height`, k * Math.abs(m.height - .5) * 2]);
      if (m.proportions !== .5 && m.proportions !== undefined) out.push([`macrodetails/proportions/${g}-${y}-${u}-${w}-${m.proportions < .5 ? 'uncommon' : 'ideal'}proportions`, k * Math.abs(m.proportions - .5) * 2]);
    }
  }
  return out;
}
export function shape(src, m, extra = []) { const v = Float64Array.from(src.base.v); for (const [n, w] of macros(m)) addTo(v, src.target(n), w); for (const [n, w] of extra) { const t = typeof n === 'string' ? src.target(n) : n; if (!t) throw new Error('no target ' + n); addTo(v, t, w); } return v; }

/** What a garment, a head of hair or a set of teeth is tied to. */
export function readBinding(file) {
  const refs = [], w = [], off = [], scale = {}, gone = new Set(), info = {}; let mode = '';
  for (const raw of readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim(); if (!line || line[0] === '#') continue; const a = line.split(/\s+/);
    if (a[0] === 'verts') { mode = 'verts'; continue; } if (a[0] === 'delete_verts') { mode = 'gone'; continue; } if (a[0] === 'weights' || a[0] === 'bodypart') { mode = ''; continue; }
    if (/^[xyz]_scale$/.test(a[0])) { scale[a[0][0]] = [+a[1], +a[2], +a[3]]; continue; }
    if (mode === 'verts' && /^-?\d/.test(a[0])) { if (a.length === 1) { refs.push(+a[0], +a[0], +a[0]); w.push(1, 0, 0); off.push(0, 0, 0); } else { refs.push(+a[0], +a[1], +a[2]); w.push(+a[3], +a[4], +a[5]); off.push(+(a[6] ?? 0), +(a[7] ?? 0), +(a[8] ?? 0)); } continue; }
    if (mode === 'gone' && /^\d/.test(a[0])) { for (let k = 0; k < a.length; k++) { if (a[k + 1] === '-') { for (let i = +a[k]; i <= +a[k + 2]; i++) gone.add(i); k += 2; } else gone.add(+a[k]); } continue; }
    info[a[0]] = a.slice(1).join(' '); // some files put their material line inside the list of corners
  }
  return { refs: Int32Array.from(refs), w: Float64Array.from(w), off: Float64Array.from(off), scale, gone, info };
}
/** Where a bound thing goes on a body shaped like `v`. */
export function fit(b, v) {
  const n = b.refs.length / 3, out = new Float64Array(n * 3), s = [0, 1, 2].map(c => { const q = b.scale['xyz'[c]]; return q ? Math.abs(v[q[0] * 3 + c] - v[q[1] * 3 + c]) / q[2] : 1; });
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { let x = b.off[i * 3 + c] * s[c]; for (let k = 0; k < 3; k++) x += b.w[i * 3 + k] * v[b.refs[i * 3 + k] * 3 + c]; out[i * 3 + c] = x; }
  return out;
}
