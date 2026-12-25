// The same thing with fewer triangles in it. For the shelf, the crowd, and the
// far end of the room. Points are only ever dropped, never moved, so what is
// left keeps the colour, the shade and the roundness it was finished with.
import { M, type Mesh } from './shop.ts';

interface Thin { /** Only what nobody could miss: no point may move the surface further than this, in millimetres, nor change its colour to speak of. It may stop well short of `most`. */ within?: number; /** With `within`: but no more than this many, whatever it takes. */ cap?: number; /** How far off the original it may get before small loose parts go instead, as a share of its size. */ slack?: number; /** Keep every loose part, however small. */ whole?: boolean }

export function thin(m: Mesh, most: number, opt: Thin = {}): Mesh {
  const T = m.index.length / 3; if (T <= most) return m;
  // Points that touch are one point, whatever their colour. Work in shares of its size.
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m.position.length; i++) { const a = i % 3; if (m.position[i] < lo[a]) lo[a] = m.position[i]; if (m.position[i] > hi[a]) hi[a] = m.position[i]; }
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), n = m.position.length / 3, pid = new Int32Array(n), seen = new Map<string, number>(), X: number[] = [];
  for (let i = 0; i < n; i++) { const k = `${Math.round(m.position[i * 3] * 4e4)},${Math.round(m.position[i * 3 + 1] * 4e4)},${Math.round(m.position[i * 3 + 2] * 4e4)}`; let p = seen.get(k); if (p === undefined) { p = seen.size; seen.set(k, p); X.push((m.position[i * 3] - lo[0]) / size, (m.position[i * 3 + 1] - lo[1]) / size, (m.position[i * 3 + 2] - lo[2]) / size); } pid[i] = p; }
  const V = seen.size, tri: Int32Array = new Int32Array(T * 3), corner = new Int32Array(T * 3), back = new Int32Array(T * 3).fill(-1), dead = new Uint8Array(T); let alive = 0;
  // Cloth and paper have two sides on the same points. Work on one and take the other along.
  const twin = new Map<string, number>();
  for (let t = 0; t < T; t++) {
    const c = [m.index[t * 3], m.index[t * 3 + 1], m.index[t * 3 + 2]], p = c.map(i => pid[i]); if (p[0] === p[1] || p[1] === p[2] || p[0] === p[2]) { dead[t] = 1; continue; }
    const key = [...p].sort((a, b) => a - b).join(), turn = (p[0] < p[1]) !== (p[1] < p[2]) === (p[0] < p[2]), other = twin.get(key + (turn ? 'a' : 'b'));
    if (other !== undefined && back[other * 3] < 0) { for (let j = 0; j < 3; j++) back[other * 3 + j] = c[p.indexOf(tri[other * 3 + j])]; dead[t] = 1; alive++; continue; }
    twin.set(key + (turn ? 'b' : 'a'), t); for (let j = 0; j < 3; j++) { tri[t * 3 + j] = p[j]; corner[t * 3 + j] = c[j]; } alive++;
  }
  const cost2 = (t: number) => back[t * 3] < 0 ? 1 : 2, of: number[][] = Array.from({ length: V }, () => []); for (let t = 0; t < T; t++) if (!dead[t]) for (let j = 0; j < 3; j++) of[tri[t * 3 + j]].push(t);
  const N = [0, 0, 0], normal = (a: number, b: number, c: number) => { const ux = X[b * 3] - X[a * 3], uy = X[b * 3 + 1] - X[a * 3 + 1], uz = X[b * 3 + 2] - X[a * 3 + 2], vx = X[c * 3] - X[a * 3], vy = X[c * 3 + 1] - X[a * 3 + 1], vz = X[c * 3 + 2] - X[a * 3 + 2]; N[0] = uy * vz - uz * vy; N[1] = uz * vx - ux * vz; N[2] = ux * vy - uy * vx; const l = Math.hypot(N[0], N[1], N[2]); if (l > 0) { N[0] /= l; N[1] /= l; N[2] /= l; } return l / 2; };
  const hue = (a: number, b: number) => { let d = 0; for (let j = 0; j < 3; j++) d += ((m.color[a * 4 + j] - m.color[b * 4 + j]) / 255) ** 2; return d + ((m.aux[a * 4 + 1] - m.aux[b * 4 + 1]) / 255) ** 2 * 3 + (m.aux[a * 4] === m.aux[b * 4] ? 0 : 0.5); };

  // How wrong a point can be: planes it should lie on, weighted by how much of them there is.
  const Q = new Float64Array(V * 11), plane = (p: number, a: number, b: number, c: number, d: number, w: number) => { const o = p * 11; Q[o + 10] += w; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const off = (p: number, v: number) => { const o = p * 11, x = X[v * 3], y = X[v * 3 + 1], z = X[v * 3 + 2]; return Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]; };
  const edges = new Map<number, number[]>(), rim = new Set<number>(), key = (a: number, b: number) => a < b ? a * V + b : b * V + a;
  for (let t = 0; t < T; t++) { if (dead[t]) continue; const [a, b, c] = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]], w = normal(a, b, c), d = -(N[0] * X[a * 3] + N[1] * X[a * 3 + 1] + N[2] * X[a * 3 + 2]); for (const p of [a, b, c]) plane(p, N[0], N[1], N[2], d, w + 1e-9); for (let j = 0; j < 3; j++) { const k = key(tri[t * 3 + j], tri[t * 3 + (j + 1) % 3]), l = edges.get(k); if (l) l.push(t * 3 + j); else edges.set(k, [t * 3 + j]); } }
  for (const [k, l] of edges) {
    // Edges of things, and places where one colour stops and another starts, want to stay where they are.
    const open = l.length !== 2; let seam = 0; if (open) rim.add(k); else { const [e, f] = l, a = tri[e], et = Math.floor(e / 3) * 3, ft = Math.floor(f / 3) * 3, at = (o: number, p: number) => corner[o + [0, 1, 2].findIndex(j => tri[o + j] === p)], b = tri[et + (e + 1) % 3]; seam = Math.max(hue(at(et, a), at(ft, a)), hue(at(et, b), at(ft, b))); }
    if (!open && seam < 0.004) continue; const w = open ? 1.5 : Math.min(1.5, seam * 8);
    for (const e of l) { const t = Math.floor(e / 3), a = tri[e], b = tri[t * 3 + (e + 1) % 3]; normal(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]); const ex = X[b * 3] - X[a * 3], ey = X[b * 3 + 1] - X[a * 3 + 1], ez = X[b * 3 + 2] - X[a * 3 + 2], L = Math.hypot(ex, ey, ez) || 1, nx = (ey * N[2] - ez * N[1]) / L, ny = (ez * N[0] - ex * N[2]) / L, nz = (ex * N[1] - ey * N[0]) / L, d = -(nx * X[a * 3] + ny * X[a * 3 + 1] + nz * X[a * 3 + 2]); for (const p of [a, b]) plane(p, nx, ny, nz, d, L * L * w + 1e-9); }
  }

  /** Which finish to wear on arrival: the one most like the one it had, on the side it faces. */
  const dress = (was: number, v: number, x: number, y: number, z: number, list: Int32Array, sign: number) => { let best = -1, least = 1e9; for (const t of of[v]) for (let j = 0; j < 3; j++) { const c = list[t * 3 + j]; if (tri[t * 3 + j] !== v || c < 0) continue; const s = hue(was, c) * 6 + (m.aux[was * 4] === m.aux[c * 4] ? 0 : 9) + 1 - sign * (m.normal[c * 4] * x + m.normal[c * 4 + 1] * y + m.normal[c * 4 + 2] * z) / 127; if (s < least) { least = s; best = c; } } return best < 0 ? was : best; };
  const stamp = new Int32Array(V), gone = new Uint8Array(V), H: number[][] = [], push = (e: number[]) => { H.push(e); let i = H.length - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const top = H[0], last = H.pop()!; if (H.length) { H[0] = last; let i = 0; for (;;) { let s = i; const l = i * 2 + 1; if (l < H.length && H[l][0] < H[s][0]) s = l; if (l + 1 < H.length && H[l + 1][0] < H[s][0]) s = l + 1; if (s === i) break; [H[s], H[i]] = [H[i], H[s]]; i = s; } } return top; };
  const around = (p: number) => { const s = new Set<number>(); for (const t of of[p]) for (let j = 0; j < 3; j++) if (tri[t * 3 + j] !== p) s.add(tri[t * 3 + j]); return s; };
  // Shade may not creep across a face in small steps either, so each point remembers how far it has already been asked to stretch.
  const crept = new Float32Array(V); let step = 0;
  // Ink lies a tenth of a millimetre off the page, so a page may hardly move at all.
  const sheet = new Uint8Array(V); for (let i = 0; i < n; i++) if ((m.aux[i * 4] & 15) === M.paper) sheet[pid[i]] = 1;
  let near = opt.within === undefined ? 0 : (opt.within / 1000 / size) ** 2, price = (u: number, v: number) => { let paint = 0; step = 0; for (const t of of[u]) { const o = t * 3; if (tri[o] === v || tri[o + 1] === v || tri[o + 2] === v) continue; const c = corner[o + (tri[o] === u ? 0 : tri[o + 1] === u ? 1 : 2)]; let least = 1e9; for (const s of of[v]) for (let j = 0; j < 3; j++) if (tri[s * 3 + j] === v) least = Math.min(least, hue(c, corner[s * 3 + j])); if (near) { step = Math.max(step, crept[u] + Math.sqrt(least)); if (step > 0.055) return -1; } paint += normal(tri[o], tri[o + 1], tri[o + 2]) * least; } const e = Math.max(0, off(u, v) + off(v, v)); if (near && e > near * (sheet[u] ? 0.006 : 1) * (Q[u * 11 + 10] + Q[v * 11 + 10])) return -1; return e + paint * 0.0012; };
  const ask = (u: number, v: number) => { const c = price(u, v); if (c >= 0) push([c, u, v, stamp[u], stamp[v], step]); }, offer = (u: number) => { for (const v of around(u)) ask(u, v); };
  for (let p = 0; p < V; p++) if (of[p].length) offer(p);

  const go = (goal: number, limit: number) => {
    const wait: number[][] = []; while (alive > goal && H.length) {
      const e = pop(), [c, u, v] = e; if (gone[u] || gone[v] || stamp[u] !== e[3] || stamp[v] !== e[4]) continue; if (c > limit) { wait.push(e); break; }
      const nu = around(u), nv = around(v); if (!nu.has(v)) continue; const shared = of[u].filter(t => tri[t * 3] === v || tri[t * 3 + 1] === v || tri[t * 3 + 2] === v); let common = 0; for (const p of nu) if (nv.has(p)) common++; if (common > shared.length) continue;
      if (rim.size) { let onRim = false, edge = shared.length !== 2; for (const p of nu) if (rim.has(key(u, p))) { onRim = true; if (p === v) edge = true; } if (onRim && !edge) continue; }
      let ok = true; const stay = of[u].filter(t => !shared.includes(t)); for (const t of stay) { const o = t * 3, a = normal(tri[o], tri[o + 1], tri[o + 2]), [x, y, z] = N, q = [0, 1, 2].map(j => tri[o + j] === u ? v : tri[o + j]), b = normal(q[0], q[1], q[2]); if (b < 1e-10 || (a > 1e-10 && x * N[0] + y * N[1] + z * N[2] < 0.35)) { ok = false; break; } } if (!ok) continue;
      if (!stay.length && of[v].length === shared.length) continue;
      for (const t of stay) { const o = t * 3, j = tri[o] === u ? 0 : tri[o + 1] === u ? 1 : 2, q = [0, 1, 2].map(i => tri[o + i] === u ? v : tri[o + i]); normal(q[0], q[1], q[2]); const [x, y, z] = N; corner[o + j] = dress(corner[o + j], v, x, y, z, corner, 1); if (back[o + j] >= 0) back[o + j] = dress(back[o + j], v, x, y, z, back, -1); }
      for (const t of shared) { dead[t] = 1; alive -= cost2(t); for (let j = 0; j < 3; j++) { const p = tri[t * 3 + j]; if (p !== u) of[p] = of[p].filter(s => s !== t); } }
      for (const p of nu) if (p !== v && rim.has(key(u, p))) rim.add(key(v, p)); for (const t of stay) { const o = t * 3; for (let j = 0; j < 3; j++) if (tri[o + j] === u) tri[o + j] = v; of[v].push(t); }
      for (let i = 0; i < 11; i++) Q[v * 11 + i] += Q[u * 11 + i]; gone[u] = 1; stamp[v]++; crept[v] = Math.max(crept[v], e[5]); offer(v); for (const w of around(v)) ask(w, v);
    } for (const e of wait) push(e);
  };
  const slack = (opt.slack ?? 0.004) ** 2 * 0.02; go(most, near ? 1e9 : slack);
  if (near) { most = Math.max(most, opt.cap ?? 1e9); near = 0; if (alive > most) { H.length = 0; for (let p = 0; p < V; p++) if (!gone[p] && of[p].length) offer(p); } }
  // Still too many. Let the smallest loose parts go: screws, small print, the far side of a stitch.
  if (alive > most && !opt.whole && opt.within === undefined) {
    const up = Array.from({ length: V }, (_, i) => i), root = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < T; t++) if (!dead[t]) { up[root(tri[t * 3])] = root(tri[t * 3 + 1]); up[root(tri[t * 3 + 1])] = root(tri[t * 3 + 2]); }
    const part = new Map<number, { t: number[]; a: number; n: number }>(); let skin = 0; for (let t = 0; t < T; t++) if (!dead[t]) { const r = root(tri[t * 3]), q = part.get(r) ?? { t: [], a: 0, n: 0 }, a = normal(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]); q.t.push(t); q.a += a; q.n += cost2(t); skin += a; part.set(r, q); }
    let lost = 0; for (const q of [...part.values()].sort((a, b) => a.a / (a.n + 4) - b.a / (b.n + 4))) { if (alive <= most * 1.25 || q.a > skin * 0.02 || lost + q.a > skin * 0.14) continue; lost += q.a; for (const t of q.t) { dead[t] = 1; alive -= cost2(t); for (let j = 0; j < 3; j++) { gone[tri[t * 3 + j]] = 1; of[tri[t * 3 + j]] = []; } } }
  }
  go(most, 1e9);

  const list: number[] = [], where: number[] = []; for (let t = 0; t < T; t++) if (!dead[t]) { for (let j = 0; j < 3; j++) { list.push(corner[t * 3 + j]); where.push(tri[t * 3 + j]); } if (back[t * 3] >= 0) for (const j of [0, 2, 1]) { list.push(back[t * 3 + j]); where.push(tri[t * 3 + j]); } }
  const same = new Map<number, number>(), index = new Uint32Array(list.length), keep: number[] = []; list.forEach((c, i) => { const k = c * V + where[i]; let q = same.get(k); if (q === undefined) { q = keep.length; same.set(k, q); keep.push(i); } index[i] = q; });
  const out: Mesh = { ...m, index, position: new Float32Array(keep.length * 3), normal: new Int8Array(keep.length * 4), color: new Uint8Array(keep.length * 4), aux: new Uint8Array(keep.length * 4), uv: new Float32Array(keep.length * 2) };
  keep.forEach((i, d) => { const c = list[i], p = where[i]; for (let j = 0; j < 3; j++) out.position[d * 3 + j] = X[p * 3 + j] * size + lo[j]; out.normal.set(m.normal.subarray(c * 4, c * 4 + 4), d * 4); out.color.set(m.color.subarray(c * 4, c * 4 + 4), d * 4); out.aux.set(m.aux.subarray(c * 4, c * 4 + 4), d * 4); out.uv.set(m.uv.subarray(c * 2, c * 2 + 2), d * 2); });
  return out;
}
