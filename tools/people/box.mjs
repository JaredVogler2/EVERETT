// How the finished data is written down: named rows of numbers behind a short
// table of what they are, squeezed as one piece. src/render/people/data.ts
// reads the same thing back.
import { deflateRawSync } from 'node:zlib';

const KIND = [[Uint8Array, 'u8'], [Int8Array, 'i8'], [Uint16Array, 'u16'], [Int16Array, 'i16'], [Uint32Array, 'u32'], [Float32Array, 'f32']];
/** Numbers that follow on from one another are written as steps, and numbers of two bytes as all their low bytes and then all their high ones: that packs much smaller. */
export const steps = a => ({ steps: a });
/** Triangles are written as a walk: each hangs on an edge of one that came shortly before, and mostly brings a corner that is new or was just used. known: how many corners have been counted already. */
export const walk = (a, known = 0) => ({ walk: a, known });
const EDGES = 32, NEAR = 48, key = (p, q) => p * 65536 + q;
function codes(a, top) {
  const E = [], V = [], F = [], edges = [], near = [], put = v => { const i = near.indexOf(v); if (v === top) V.push(0); else if (i >= 0) V.push(i + 1); else { V.push(255); F.push(v); } if (i >= 0) near.splice(i, 1); near.unshift(v); if (near.length > NEAR) near.pop(); if (v >= top) top = v + 1; }, open = (p, q) => { edges.unshift(key(p, q)); if (edges.length > EDGES) edges.pop(); };
  for (let t = 0; t < a.length; t += 3) { let hit = -1, turn = 0; for (let j = 0; j < 3; j++) { const i = edges.indexOf(key(a[t + j], a[t + (j + 1) % 3])); if (i >= 0 && (hit < 0 || i < hit)) { hit = i; turn = j; } } const x = a[t + turn], y = a[t + (turn + 1) % 3], z = a[t + (turn + 2) % 3]; if (hit < 0) { E.push(255); put(x); put(y); put(z); open(y, x); } else { E.push(hit); edges.splice(hit, 1); put(z); } open(z, y); open(x, z); }
  return { b: Uint8Array.from([...E, ...V, ...F.map(x => x & 255), ...F.map(x => x >> 8)]), turns: V.length, rare: F.length };
}
/** The order in which such a walk goes over a net. ids: three corners per triangle; group: walked one after the other, lowest first. */
export function route(ids, group = null) {
  const n = ids.length / 3, at = new Map(), done = new Uint8Array(n), out = [], g = t => group ? group[t] : 0; for (let t = 0; t < n; t++) for (let j = 0; j < 3; j++) { const k = key(ids[t * 3 + j], ids[t * 3 + (j + 1) % 3]); if (!at.has(k)) at.set(k, []); at.get(k).push(t); }
  for (const now of [...new Set(Array.from({ length: n }, (_, t) => g(t)))].sort((a, b) => a - b)) { let first = 0, edges = []; for (;;) {
    let next = -1, on = -1; for (let i = 0; i < edges.length && next < 0; i++) { next = at.get(edges[i])?.find(t => !done[t] && g(t) === now) ?? -1; on = i; }
    if (next < 0) { while (first < n && (done[first] || g(first) !== now)) first++; if (first === n) break; next = first; on = -1; }
    done[next] = 1; out.push(next); let turn = 0; if (on >= 0) { for (let j = 0; j < 3; j++) if (key(ids[next * 3 + j], ids[next * 3 + (j + 1) % 3]) === edges[on]) turn = j; edges.splice(on, 1); } const [x, y, z] = [0, 1, 2].map(j => ids[next * 3 + (turn + j) % 3]); edges = [key(x, z), key(z, y), ...(on < 0 ? [key(y, x)] : []), ...edges].slice(0, EDGES); } }
  return out;
}
/** A level of detail, everything in it put into that order. */
export function reroute(l, group = null) { const m = new Map(), ids = l.tri.map((p, k) => { const c = p + ':' + l.tex[k]; if (!m.has(c)) m.set(c, m.size); return m.get(c); }), way = route(ids, group), n = way.length; for (const [k, v] of Object.entries(l)) { if (!v || v.length === undefined) continue; if (v.length === n * 3) l[k] = v.constructor.from(way.flatMap(t => [v[t * 3], v[t * 3 + 1], v[t * 3 + 2]])); else if (v.length === n) l[k] = v.constructor.from(way, t => v[t]); else throw new Error('what is ' + k); } return l; }
export function box(items, note = {}) {
  const table = [], parts = []; for (const [name, v] of Object.entries(items)) {
    if (v.walk) { const c = codes(v.walk, v.known); table.push([name, 'u16^', v.walk.length, v.known, c.turns, c.rare]); parts.push(c.b); continue; }
    const step = !!v.steps, a = v.steps ?? v, k = KIND.find(([T]) => a instanceof T); if (!k) throw new Error('what is ' + name); let b;
    if (k[1] === 'f32' || k[1] === 'u32') b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); else {
      const n = a.length, wide = a.BYTES_PER_ELEMENT === 2; b = new Uint8Array(n * (wide ? 2 : 1)); let was = 0; for (let i = 0; i < n; i++) { let x = a[i]; if (step) { const d = x - was; was = x; x = wide ? ((d << 17 >> 16) ^ (d << 16 >> 31)) & 65535 : ((d << 25 >> 24) ^ (d << 24 >> 31)) & 255; } if (wide) { b[i] = x & 255; b[n + i] = x >> 8 & 255; } else b[i] = x & 255; } }
    table.push([name, k[1] + (step ? '~' : ''), a.length]); parts.push(b);
  }
  const head = Buffer.from(JSON.stringify({ table, note })), size = Buffer.alloc(4); size.writeUInt32LE(head.length); return deflateRawSync(Buffer.concat([size, head, ...parts]), { level: 9, memLevel: 9 });
}
