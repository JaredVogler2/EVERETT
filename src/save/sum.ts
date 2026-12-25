// SHA-256, so that a save can be recognised by what it holds. The browser does
// the work where it will. A page on plain http is not given that tool, so the
// same answer can also be had from the code below.
import type { Bytes } from './pack.ts';

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);

/** The long way round. */
export function sha256(data: Uint8Array): Uint8Array {
  const h = new Int32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), w = new Int32Array(64);
  const take = (d: Uint8Array, from: number, to: number): void => {
    for (let p = from; p < to; p += 64) {
      for (let i = 0; i < 16; i++) { const q = p + i * 4; w[i] = d[q] << 24 | d[q + 1] << 16 | d[q + 2] << 8 | d[q + 3]; }
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15], y = w[i - 2];
        w[i] = w[i - 16] + w[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0;
      }
      let [a, b, c, e, f, g, i, j] = h;
      for (let r = 0; r < 64; r++) {
        const t = j + ((f >>> 6 | f << 26) ^ (f >>> 11 | f << 21) ^ (f >>> 25 | f << 7)) + (f & g ^ ~f & i) + K[r] + w[r] | 0;
        const u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
        j = i; i = g; g = f; f = e + t | 0; e = c; c = b; b = a; a = t + u | 0;
      }
      h[0] += a; h[1] += b; h[2] += c; h[3] += e; h[4] += f; h[5] += g; h[6] += i; h[7] += j;
    }
  };
  const whole = data.length - data.length % 64, rest = data.length - whole, tail = new Uint8Array(rest < 56 ? 64 : 128), end = new DataView(tail.buffer);
  take(data, 0, whole);
  tail.set(data.subarray(whole)); tail[rest] = 0x80;
  end.setUint32(tail.length - 8, Math.floor(data.length / 0x20000000)); end.setUint32(tail.length - 4, data.length << 3);
  take(tail, 0, tail.length);
  const out = new Uint8Array(32), view = new DataView(out.buffer);
  h.forEach((x, i) => view.setInt32(i * 4, x));
  return out;
}

const hex = (b: Uint8Array): string => { let s = ''; for (const x of b) s += (x >>> 4).toString(16) + (x & 15).toString(16); return s; };
/** Lets a frame through. */
export const breathe = (): Promise<void> => new Promise(done => setTimeout(done));

/** One hex name for each run of bytes, in order. */
export async function sums(list: readonly Uint8Array[]): Promise<string[]> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) return Promise.all(list.map(async b => hex(new Uint8Array(await subtle.digest('SHA-256', b as Bytes)))));
  const out: string[] = []; let owed = 0;
  for (const b of list) { out.push(hex(sha256(b))); if ((owed += b.length) > 1 << 20) { owed = 0; await breathe(); } }
  return out;
}
export const sum = async (bytes: Uint8Array): Promise<string> => (await sums([bytes]))[0];
