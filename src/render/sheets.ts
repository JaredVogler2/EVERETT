// A sheet is a little WebP on disk, but over four MiB once opened. Keep the
// backlog compressed when the player is paused or the GPU is busy.
import type { Layer } from './surfaces.ts';

interface Sheet { name: Layer; img: ImageBitmap }
type Decode = (blob: Blob) => Promise<ImageBitmap>;
const decode: Decode = b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

export class Sheets {
  private read: Decode;
  private queue = new Map<Layer, Blob>();
  private pending = new Set<Layer>();
  private ready: Sheet[] = [];
  private closed = false;
  private active = 0;
  constructor(read: Decode = decode) { this.read = read; }

  get waiting() { return this.pending.size; }
  get resident() { return this.active + this.ready.length; }
  add(name: Layer, b: Blob) {
    // A quality change needs every layer drawn into a new array. The source
    // bitmap doesn't change size, so jobs already under way can be reused.
    if (this.closed || this.pending.has(name)) return;
    this.pending.add(name);
    this.queue.set(name, b);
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
    try {
      const img = await this.read(blob);
      if (this.closed) img.close();
      else this.ready.push({ name, img });
    } catch (e) {
      this.pending.delete(name);
      console.warn('surface', name, e);
    } finally { this.active--; this.fill(); }
  }
  close() {
    this.closed = true;
    this.queue.clear(); this.pending.clear();
    for (const s of this.ready) s.img.close();
    this.ready.length = 0;
  }
}
