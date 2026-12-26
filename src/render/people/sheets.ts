// The pictures people are painted with, on the graphics card. All of them are
// gray WebP files, several planes to a picture; here they are laid out as
// layers that every person shares. A garment gets a layer when somebody first
// puts it on.
import { DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RedFormat, RepeatWrapping, RGBAFormat, RGFormat, UnsignedByteType, type IUniform, type Texture } from 'three';
import { bring, raw } from './data.ts';
import { fine } from './fine.ts';
import { unitTable } from './units.ts';

const page = typeof document !== 'undefined';
/** A phone gets half the texels a side for clothes. */
export const small = page && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700;
export const CLOTH = small ? 256 : 512, SKIN = 1024, MARK = 512, FINE = 256;
const F = 'people/', skinFile = (i: number) => `${F}skin${i}.webp`, wearPic = (n: string) => `${F}wear/${n}.webp`, BASE = [`${F}marks.webp`, `${F}hair.webp`];

function layers(size: number, n: number, rg: boolean, tile: boolean): DataArrayTexture {
  const t = new DataArrayTexture(new Uint8Array(size * size * n * (rg ? 2 : 4)), size, size, n); t.format = rg ? RGFormat : RGBAFormat; t.type = UnsignedByteType; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; if (tile) t.wrapS = t.wrapT = RepeatWrapping; t.onUpdate = () => { sent.add(t); }; return t;
}
/** Once a texture has been sent whole, only what is new in it goes again. */
const sent = new WeakSet<DataArrayTexture>(), fresh = (t: DataArrayTexture, layer: number) => { if (sent.has(t)) t.addLayerUpdate(layer); t.needsUpdate = true; };
const blank = (rg: boolean, rgba: number[]): DataArrayTexture => { const t = layers(1, 1, rg, false); (t.image.data as Uint8Array).set(rgba.slice(0, rg ? 2 : 4)); t.needsUpdate = true; return t; };
/** Uniforms, by reference, the same for everybody. */
export const sheets: Record<'uSkins' | 'uMarks' | 'uCloth' | 'uDetail' | 'uHair' | 'uUnits', IUniform<Texture | null>> = { uSkins: { value: null }, uMarks: { value: null }, uCloth: { value: null }, uDetail: { value: null }, uHair: { value: null }, uUnits: { value: null } };
/** Lines of texels that one half of one movement takes. */
export let unitLines = 1, unitSteps: Float32Array = new Float32Array(0);

let begun = false;
/** Something to draw with before the pictures are here. */
export function begin(): void {
  if (begun || !page) return; begun = true; sheets.uSkins.value = blank(true, [180, 128]); sheets.uMarks.value = blank(false, [0, 0, 0, 255]); sheets.uCloth.value = blank(false, [128, 128, 128, 0]); sheets.uDetail.value = blank(false, [128, 128, 191, 128]); const h = new DataTexture(new Uint8Array([255, 128]), 1, 1, RGFormat, UnsignedByteType); h.unpackAlignment = 1; h.needsUpdate = true; sheets.uHair.value = h;
}
/** The table of face movements needs only the body file. */
export function movements(): void { if (sheets.uUnits.value || !page) return; const u = unitTable(), t = new DataTexture(u.data, u.width, u.height, RGBAFormat, UnsignedByteType); t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; sheets.uUnits.value = t; unitLines = u.lines; unitSteps = u.steps; }

/** The gray of a picture, top row first. Decoded off the main thread where the browser can. */
async function gray(path: string): Promise<{ w: number; h: number; at: Uint8ClampedArray }> {
  await bring([path]); const map = await createImageBitmap(new Blob([raw(path) as Uint8Array<ArrayBuffer>], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), { width: w, height: h } = map; let g: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null = null;
  if (typeof OffscreenCanvas !== 'undefined') g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); if (!g) { const c = document.createElement('canvas'); c.width = w; c.height = h; g = c.getContext('2d', { willReadFrequently: true }); } if (!g) throw new Error('no canvas'); g.drawImage(map, 0, 0); map.close(); return { w, h, at: g.getImageData(0, 0, w, h).data };
}
/** Bring the plane at (x, y), n texels a side, into one channel of a layer `size` a side. */
function plane(p: { w: number; at: Uint8ClampedArray }, x: number, y: number, n: number, out: Uint8Array, size: number, layer: number, stride: number, channel: number): void {
  const o0 = layer * size * size * stride + channel, at = (i: number, j: number) => p.at[((y + j) * p.w + x + i) * 4];
  if (n === size) { for (let j = 0, o = o0; j < size; j++) { let q = ((y + j) * p.w + x) * 4; for (let i = 0; i < size; i++, o += stride, q += 4) out[o] = p.at[q]; } }
  else if (n > size) { const k = n / size, m = 1 / (k * k); for (let j = 0, o = o0; j < size; j++) for (let i = 0; i < size; i++, o += stride) { let s = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) s += at(i * k + a, j * k + b); out[o] = s * m; } }
  else { const k = n / size; for (let j = 0, o = o0; j < size; j++) { const v = Math.max(0, Math.min(n - 1.001, (j + .5) * k - .5)), b = Math.floor(v), f = v - b; for (let i = 0; i < size; i++, o += stride) { const u = Math.max(0, Math.min(n - 1.001, (i + .5) * k - .5)), a = Math.floor(u), e = u - a; out[o] = (at(a, b) * (1 - e) + at(a + 1, b) * e) * (1 - f) + (at(a, b + 1) * (1 - e) + at(a + 1, b + 1) * e) * f; } } }
}
const once = new Map<string, Promise<void>>(), one = (k: string, f: () => Promise<void>): Promise<void> => { let p = once.get(k); if (!p) { once.set(k, p = f()); p.catch(() => once.delete(k)); } return p; };

const base = () => one('base', async () => {
  const [m, h] = await Promise.all(BASE.map(gray)), M = layers(MARK, 3, false, false), out = M.image.data as Uint8Array; for (let a = 0; a < 3; a++) for (let k = 0; k < 4; k++) plane(m, k * MARK, a * MARK, MARK, out, MARK, a, 4, k); M.needsUpdate = true; sheets.uMarks.value = M;
  const H = new Uint8Array(1024 * 1024 * 2); plane(h, 0, 0, h.w, H, 1024, 0, 2, 0); plane(h, 0, h.w, h.w / 2, H, 1024, 0, 2, 1); const t = new DataTexture(H, 1024, 1024, RGFormat, UnsignedByteType); t.unpackAlignment = 1; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; sheets.uHair.value = t;
  // pores and weaves are drawn here, one kind at a time, with a breath in between
  const D = layers(FINE, 8, false, true); for (const k of fine(FINE, D.image.data as Uint8Array)) { void k; await new Promise(f => setTimeout(f, 0)); } D.needsUpdate = true; sheets.uDetail.value = D;
});
let skins: DataArrayTexture | null = null;
const skin = (i: number) => one('skin' + i, async () => { const p = await gray(skinFile(i)); if (!skins) { skins = layers(SKIN, 6, true, false); (skins.image.data as Uint8Array).fill(128); } const o = skins.image.data as Uint8Array; plane(p, 0, 0, SKIN, o, SKIN, i, 2, 0); plane(p, 0, SKIN, SKIN / 2, o, SKIN, i, 2, 1); fresh(skins, i); sheets.uSkins.value = skins; });

let rack: DataArrayTexture | null = null, room = 0; const slots = new Map<string, number>();
export const slotOf = (name: string): number => slots.get(name) ?? 0;
const cloth = (name: string) => one('wear:' + name, async () => {
  const p = await gray(wearPic(name)), n = p.w / 2; if (!rack || slots.size + 1 >= room) { const more = rack ? room + 12 : 16, t = layers(CLOTH, more, false, false), o = t.image.data as Uint8Array; if (rack) o.set(rack.image.data as Uint8Array); else for (let i = 0; i < CLOTH * CLOTH * 4; i += 4) { o[i] = o[i + 1] = o[i + 2] = 128; } t.needsUpdate = true; rack?.dispose(); rack = t; room = more; sheets.uCloth.value = t; }
  const s = slots.size + 1, o = rack.image.data as Uint8Array; plane(p, 0, 0, n, o, CLOTH, s, 4, 0); plane(p, n, 0, n, o, CLOTH, s, 4, 1); plane(p, 0, n, n, o, CLOTH, s, 4, 2); plane(p, n, n, n, o, CLOTH, s, 4, 3); slots.set(name, s); fresh(rack, s);
});
/** Have everything here that these garments and these sheets of skin are painted with. */
export async function pictures(wear: readonly string[], skinsToo: readonly number[]): Promise<void> { if (!page) return; begin(); await Promise.all([base(), ...skinsToo.map(skin), ...wear.map(cloth)]); }
/** Everything that has to be fetched for them, for whoever wants to know how much that is. */
export const pictureFiles = (wear: readonly string[], skinsToo: readonly number[]): string[] => [...BASE, ...skinsToo.map(skinFile), ...wear.map(wearPic)];
void RedFormat;
