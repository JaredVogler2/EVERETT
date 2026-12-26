// Unpacks what tools/people/box.mjs squeezed (RFC 1951, no wrapper). Browsers
// have this built in, but only as a promise, and a body is sometimes wanted now.
const BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], MORE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const AWAY = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], FAR = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

interface Codes { most: number; table: Uint16Array /* symbol << 4 | bits */ }
function codes(lengths: Uint8Array, n: number): Codes {
  let most = 0; const count = new Uint16Array(16), next = new Uint16Array(16); for (let i = 0; i < n; i++) { const l = lengths[i]; count[l]++; if (l > most) most = l; } count[0] = 0; for (let b = 1, c = 0; b < 16; b++) { c = c + count[b - 1] << 1; next[b] = c; }
  const size = 1 << most, table = new Uint16Array(size); for (let i = 0; i < n; i++) { const l = lengths[i]; if (!l) continue; let c = next[l]++, r = 0; for (let b = 0; b < l; b++) { r = r << 1 | c & 1; c >>= 1; } for (let j = r; j < size; j += 1 << l) table[j] = i << 4 | l; } return { most, table };
}
let fixed: [Codes, Codes] | null = null;
const plain = (): [Codes, Codes] => { if (fixed) return fixed; const a = new Uint8Array(288).fill(8); a.fill(9, 144, 256); a.fill(7, 256, 280); return fixed = [codes(a, 288), codes(new Uint8Array(30).fill(5), 30)]; };

export function inflate(src: Uint8Array): Uint8Array {
  let out = new Uint8Array(Math.max(1024, src.length * 4)), o = 0, p = 0, hold = 0, bits = 0; const room = (n: number) => { if (o + n <= out.length) return; const b = new Uint8Array(Math.max(out.length * 2, o + n)); b.set(out.subarray(0, o)); out = b; };
  const take = (n: number): number => { while (bits < n) { hold |= src[p++] << bits; bits += 8; } const v = hold & (1 << n) - 1; hold >>>= n; bits -= n; return v; };
  for (let last = 0; !last;) {
    last = take(1); const kind = take(2);
    if (kind === 0) { hold = 0; bits = 0; const n = src[p] | src[p + 1] << 8; p += 4; room(n); out.set(src.subarray(p, p + n), o); o += n; p += n; continue; } if (kind === 3) throw new Error('not a box');
    let lit: Codes, dis: Codes; if (kind === 1) [lit, dis] = plain(); else {
      const nl = take(5) + 257, nd = take(5) + 1, nc = take(4) + 4, l = new Uint8Array(320); for (let i = 0; i < nc; i++) l[ORDER[i]] = take(3); const c = codes(l, 19); const all = new Uint8Array(nl + nd); for (let i = 0; i < nl + nd;) { while (bits < 15 && p < src.length) { hold |= src[p++] << bits; bits += 8; } const e = c.table[hold & (1 << c.most) - 1]; hold >>>= e & 15; bits -= e & 15; const s = e >> 4; if (s < 16) all[i++] = s; else { const v = s === 16 ? all[i - 1] : 0, n = s === 16 ? 3 + take(2) : s === 17 ? 3 + take(3) : 11 + take(7); all.fill(v, i, i + n); i += n; } }
      lit = codes(all, nl); dis = codes(all.subarray(nl), nd); }
    const lt = lit.table, lm = (1 << lit.most) - 1, dt = dis.table, dm = (1 << dis.most) - 1;
    for (;;) {
      while (bits < 15 && p < src.length) { hold |= src[p++] << bits; bits += 8; } const e = lt[hold & lm]; hold >>>= e & 15; bits -= e & 15; const s = e >> 4; if (s < 256) { if (o >= out.length) room(1); out[o++] = s; continue; } if (s === 256) break;
      const n = BASE[s - 257] + (MORE[s - 257] ? take(MORE[s - 257]) : 0); while (bits < 15 && p < src.length) { hold |= src[p++] << bits; bits += 8; } const f = dt[hold & dm]; hold >>>= f & 15; bits -= f & 15; const d = f >> 4, back = AWAY[d] + (FAR[d] ? take(FAR[d]) : 0); room(n); for (let i = 0; i < n; i++, o++) out[o] = out[o - back];
    }
  }
  return out.subarray(0, o);
}

/** Triangles written as a walk (tools/people/box.mjs): each hangs on an edge of one that came shortly before and brings a corner that is new, was just used, or is named. */
function walked(b: Uint8Array, p: number, n: number, top: number, turns: number, rare: number): Uint16Array {
  const o = new Uint16Array(n), edges: number[] = [], near: number[] = []; let v = p + n / 3, f = v + turns;
  const next = (): number => { const c = b[v++]; let x = top; if (c === 255) { x = b[f] | b[f + rare] << 8; f++; } else if (c) x = near.splice(c - 1, 1)[0]; near.unshift(x); if (near.length > 48) near.pop(); if (x >= top) top = x + 1; return x; }, open = (x: number, y: number): void => { edges.unshift(x * 65536 + y); if (edges.length > 32) edges.pop(); };
  for (let t = 0; t < n; t += 3) { const e = b[p + t / 3]; let x: number, y: number, z: number; if (e === 255) { x = next(); y = next(); z = next(); open(y, x); } else { const k = edges.splice(e, 1)[0]; x = Math.floor(k / 65536); y = k % 65536; z = next(); } open(z, y); open(x, z); o[t] = x; o[t + 1] = y; o[t + 2] = z; }
  return o;
}

export type Rows = Uint8Array | Int8Array | Uint16Array | Int16Array | Uint32Array | Float32Array;
/** A box is a table of names with rows of numbers behind it: see tools/people/box.mjs. */
export function unbox<N>(bytes: Uint8Array): { note: N; rows: Record<string, Rows> } {
  const raw = inflate(bytes), v = new DataView(raw.buffer, raw.byteOffset, raw.length), size = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))) as { table: [string, string, number, number?, number?, number?][]; note: N }, rows: Record<string, Rows> = {}; let p = 4 + size;
  for (const [name, kind, n, known = 0, turns = 0, rare = 0] of head.table) {
    if (kind === 'u16^') { rows[name] = walked(raw, p, n, known, turns, rare); p += n / 3 + turns + rare * 2; continue; }
    const step = kind.endsWith('~'), k = step ? kind.slice(0, -1) : kind;
    if (k === 'f32' || k === 'u32') { const b = raw.slice(p, p + n * 4); p += n * 4; rows[name] = k === 'f32' ? new Float32Array(b.buffer) : new Uint32Array(b.buffer); continue; }
    if (k === 'u8' || k === 'i8') { const a = k === 'u8' ? new Uint8Array(n) : new Int8Array(n); let was = 0; if (step) for (let i = 0; i < n; i++) { const x = raw[p + i]; was += x >>> 1 ^ -(x & 1); a[i] = was; } else a.set(k === 'u8' ? raw.subarray(p, p + n) : new Int8Array(raw.buffer, raw.byteOffset + p, n)); p += n; rows[name] = a; continue; }
    const a = k === 'u16' ? new Uint16Array(n) : new Int16Array(n); let was = 0; for (let i = 0; i < n; i++) { const x = raw[p + i] | raw[p + n + i] << 8; if (step) { was += x >>> 1 ^ -(x & 1); a[i] = was; } else a[i] = x; } p += n * 2; rows[name] = a;
  }
  return { note: head.note, rows };
}
