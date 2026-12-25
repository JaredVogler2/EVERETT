// Cuts a run of bytes where its own content says to. Two histories that share a
// beginning are cut in the same places until they part, and again after a piece
// has been slipped in between, so whatever they have in common is stored once.
const LEAST = 8 << 10;
/** Under 64 KB, past which Chromium gives every value a file of its own. */
const MOST = 60 << 10;
const SHIFT = 17;                                       // one place in 32,768, so about 34 KB a block
const GEAR = Int32Array.from({ length: 256 }, (_, i) => {
  let h = Math.imul(i + 1, 0x9e3779b1); h = Math.imul(h ^ h >>> 15, 0x85ebca77); h = Math.imul(h ^ h >>> 13, 0xc2b2ae3d); return h ^ h >>> 16;
});

/** Where each block ends. Readers never call this. They go by the sizes written down, so these numbers may change. */
export function cut(bytes: Uint8Array): number[] {
  const ends: number[] = [];
  for (let at = 0; at < bytes.length;) {
    const stop = Math.min(bytes.length, at + MOST);
    let i = Math.min(stop, at + LEAST), h = 0;
    while (i < stop) { h = (h << 1) + GEAR[bytes[i++]] | 0; if (h >>> SHIFT === 0) break; }
    ends.push(at = i);
  }
  return ends;
}
