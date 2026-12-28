// A sheet is a little WebP on disk, but over four MiB once opened. Keep the
// backlog compressed when the player is paused or the GPU is busy.
import type { Layer } from './surfaces.ts';

interface Sheet { name: Layer; img: ImageBitmap }
type Decode = (blob: Blob, side: number) => Promise<ImageBitmap>;
const raw: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const decode: Decode = async (b, side) => {
  if (side) {
    try {
      return await createImageBitmap(b, { ...raw, resizeWidth: side, resizeHeight: side, resizeQuality: 'low' });
    } catch {
      // Older implementations can decode WebP but reject resize options.
    }
  }
  return createImageBitmap(b, raw);
};

export class Sheets {
  private read: Decode;
  private queue = new Map<Layer, Blob>();
  private pending = new Set<Layer>();
  private ready: (Sheet & { blob: Blob })[] = [];
  private side = 0;
  private closed = false;
  private active = 0;
  constructor(read: Decode = decode) { this.read = read; }

  get waiting() { return this.pending.size; }
  get resident() { return this.active + this.ready.length; }
  add(name: Layer, b: Blob) {
    // Rebuilding an array needs each layer once, even when that
    // layer was already in the queue.
    if (this.closed || this.pending.has(name)) return;
    this.pending.add(name);
    this.queue.set(name, b);
    this.fill();
  }
  /** Width of the four-cell sheet, including its borders. Zero
   * keeps the original. Never mix two sizes in the new atlas. */
  resize(side: number) {
    if (side === this.side || this.closed) return;
    this.side = side;
    for (const { name, img, blob } of this.ready) {
      img.close();
      this.queue.set(name, blob);
    }
    this.ready.length = 0;
    this.fill();
  }
  take(): Sheet | undefined {
    const next = this.ready.shift();
    if (next) { this.pending.delete(next.name); this.fill(); }
    return next;
  }
  private fill() {
    while (this.queue.size && this.resident < 6) {
      const [name, blob] = this.queue.entries().next().value!;
      this.queue.delete(name);
      this.active++;
      void this.open(name, blob);
    }
  }
  private async open(name: Layer, blob: Blob) {
    const side = this.side;
    try {
      const img = await this.read(blob, side);
      if (this.closed) img.close();
      else if (side !== this.side) {
        img.close();
        this.queue.set(name, blob);
      } else this.ready.push({ name, img, blob });
    } catch (e) {
      // A failed job belongs to the tier that requested it. Keep
      // its replacement queued if we changed tiers in the meantime.
      if (this.closed) return;
      if (side !== this.side) this.queue.set(name, blob);
      else {
        this.pending.delete(name);
        console.warn('surface', name, e);
      }
    } finally { this.active--; this.fill(); }
  }
  close() {
    this.closed = true;
    this.queue.clear(); this.pending.clear();
    for (const s of this.ready) s.img.close();
    this.ready.length = 0;
  }
}
