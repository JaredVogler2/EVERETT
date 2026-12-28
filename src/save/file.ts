// A town in one file, small enough to mail and readable by nothing but this game.
//
//    0   8  89 45 56 52 54 0D 0A 1A    says what it is, and shows at once if it was handled as text
//    8  u16 version of this wrapping
//   10  u16 1 if what follows is gzipped
//   12  u32 bytes that follow the first 64
//   16  u32 bytes once unzipped
//   20  12  nothing
//   32  32  SHA-256 of the 32 bytes above and of everything after these
//   64      u32 length of the body · body · every block once, in the order the shelves first name it
//
// The checksum catches accidents. It is no signature, so a file that passes it
// is still read as if a stranger had written it.
import type { Limits } from './check.ts';
import { leansOn, outline, type Cargo, type Outline } from './generation.ts';
import { gunzip, Output, type Next } from './inflate.ts';
import type { Bytes } from './pack.ts';
import { sha256 } from './sum.ts';
import { Refusal } from './words.ts';

const MAGIC = [0x89, 0x45, 0x56, 0x52, 0x54, 0x0d, 0x0a, 0x1a], HEAD = 64;
export const WRAPPING = 1;
/** The most deflate can do. A file that promises more is lying. */
const STRETCH = 1032;

const drain = async (s: ReadableStream<Uint8Array>): Promise<Bytes> => new Uint8Array(await new Response(s as ReadableStream<Bytes>).arrayBuffer());
/** The checksum covers the start of the header and the rest of the file, in one run. */
async function seal(head: Uint8Array, rest: Uint8Array): Promise<Uint8Array> {
  const all = new Uint8Array(32 + rest.length); all.set(head.subarray(0, 32)); all.set(rest, 32);
  const subtle = globalThis.crypto?.subtle;
  return subtle ? new Uint8Array(await subtle.digest('SHA-256', all)) : sha256(all);
}

export async function writeFile(cargo: Cargo): Promise<Blob> {
  const blocks = [...cargo.blocks.values()], full = new Uint8Array(blocks.reduce((n, b) => n + b.length, 4 + cargo.body.length));
  new DataView(full.buffer).setUint32(0, cargo.body.length, true);
  let at = 4; for (const b of [cargo.body, ...blocks]) { full.set(b, at); at += b.length; }
  let rest: Bytes = full, zipped = 0;
  if (typeof CompressionStream !== 'undefined') {
    try { const small = await drain(new Blob([full]).stream().pipeThrough(new CompressionStream('gzip'))); if (small.length < full.length) { rest = small; zipped = 1; } } catch { /* plain, then */ }
  }
  const head = new Uint8Array(HEAD), view = new DataView(head.buffer);
  head.set(MAGIC); view.setUint16(8, WRAPPING, true); view.setUint16(10, zipped, true); view.setUint32(12, rest.length, true); view.setUint32(16, full.length, true);
  head.set(await seal(head, rest), 32);
  return new Blob([head, rest], { type: 'application/octet-stream' });
}

async function unzip(data: Bytes, full: number, next: Next): Promise<Bytes> {
  if (typeof DecompressionStream === 'undefined') return gunzip(data, full, next);
  // Some implementations expand an entire input chunk before releasing
  // the first byte. Keep the first reads small enough to cancel promptly.
  let at = 0;
  const input = new ReadableStream<Bytes>({
    pull(s) {
      if (at === data.length) { s.close(); return; }
      const part = data.subarray(at, at + (at < 8192 ? 4096 : 65536));
      at += part.length; s.enqueue(part);
    },
  });
  const out = new Output(full, next), from = input.pipeThrough(new DecompressionStream('gzip')).getReader();
  try {
    for (;;) {
      const { done, value } = await from.read();
      if (done) return out.done();
      out.append(value);
    }
  } catch (e) { from.cancel().catch(() => {}); throw e; }
}

function endOfBody(bytes: Bytes, full: number, limits: Limits): number {
  const body = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true);
  if (body < 8 || 4 + body > full) throw new Refusal('odd', 'no body');
  if (body > limits.body + (8 << 20)) throw new Refusal('huge', `a body of ${body} bytes`);
  return 4 + body;
}

function directory(bytes: Bytes, full: number, limits: Limits) {
  const end = endOfBody(bytes, full, limits);
  const o = outline(bytes.subarray(4, end), limits), need = leansOn(o);
  if (need.reduce((at, [, n]) => at + n, end) !== full) throw new Refusal('odd', 'blocks that do not add up');
  return { o, end, need };
}

/** Reads and measures. Opens nothing, changes nothing. Throws a Refusal. */
export async function readFile(file: Blob, limits: Limits): Promise<{ outline: Outline; blocks: Map<string, Uint8Array> }> {
  if (!file.size) throw new Refusal('empty');
  if (file.size > limits.file) throw new Refusal('huge', `${file.size} bytes`);
  let all: Bytes; try { all = new Uint8Array(await file.arrayBuffer()); } catch (e) { throw new Refusal('unread', String(e)); }
  if (MAGIC.some((b, i) => all[i] !== b)) throw new Refusal('foreign');
  if (all.length < HEAD) throw new Refusal('short');
  const view = new DataView(all.buffer), zipped = view.getUint16(10, true), length = view.getUint32(12, true), full = view.getUint32(16, true);
  if (view.getUint16(8, true) > WRAPPING) throw new Refusal('newerFile', `wrapping ${view.getUint16(8, true)}`);
  const rest = all.subarray(HEAD);
  if (rest.length < length) throw new Refusal('short', `${rest.length} of ${length} bytes`);
  const mark = all.subarray(32, HEAD);
  if (rest.length > length || (await seal(all, rest)).some((b, i) => b !== mark[i])) throw new Refusal('broken');
  if (view.getUint16(8, true) !== WRAPPING || zipped > 1) throw new Refusal('odd', 'a wrapping nobody makes');
  if (full > limits.whole + limits.body) throw new Refusal('huge', `${full} bytes unzipped`);
  if (zipped ? full > rest.length * STRETCH : full !== rest.length) throw new Refusal('odd', 'it says it is longer than it can be');
  if (full < 12) throw new Refusal('odd', 'no body');
  // Reserve four bytes, then the directory, then only the blocks it names.
  // An empty set of shelves needs no third allocation.
  let parsed: ReturnType<typeof directory> | undefined;
  const next = (bytes: Bytes) => {
    if (!bytes.length) return 4;
    if (bytes.length === 4) return endOfBody(bytes, full, limits);
    parsed = directory(bytes, full, limits);
    return full;
  };
  let open: Bytes;
  try { open = zipped ? await unzip(rest, full, next) : rest; }
  catch (e) { if (e instanceof Refusal) throw e; throw new Refusal('odd', String(e)); }
  const { o, end, need } = parsed ?? directory(open, full, limits), blocks = new Map<string, Uint8Array>();
  let at = end;
  for (const [h, n] of need) { blocks.set(h, open.subarray(at, at + n)); at += n; }
  return { outline: o, blocks };
}
