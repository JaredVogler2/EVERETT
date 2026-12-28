import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { WebGLRenderer } from 'three';
import { Matter } from '../src/render/matter.ts';
import { Sheets } from '../src/render/sheets.ts';
import { LAYERS } from '../src/render/surfaces.ts';

const tick = () => new Promise<void>(done => setImmediate(done));
const blob = new Blob();
test('covered uploads rebuild both mip chains once, or as soon as a partial picture becomes visible', () => {
  let calls = 0;
  const gl = { TEXTURE_2D_ARRAY: 0x8c1a, generateMipmap() { calls++; } };
  const m = new Matter({
    state: { bindTexture() {}, unbindTexture() {} },
    properties: { get: () => ({ __webglTexture: {} }) }, getContext: () => gl,
  } as unknown as WebGLRenderer);
  const target = { texture: {}, dispose() {} };
  try {
    // Simulate one outstanding download and layers already transferred.
    Object.assign(m, { a: target, b: target, due: 1, dirty: 8 });
    for (let i = 0; i < 12; i++) m.tend(4, true);
    assert.equal(calls, 0);
    assert.equal(m.waiting, 2);
    Object.assign(m, { due: 0 });
    m.tend(4, true);
    assert.equal(calls, 2);
    assert.equal(m.waiting, 0);
    Object.assign(m, { due: 1, dirty: 1 });
    m.tend(4, true);
    assert.equal(calls, 2);
    m.tend();
    assert.equal(calls, 4);
    assert.equal(m.waiting, 1);
    // In a visible scene a trickle of new detail must still get through.
    Object.assign(m, { dirty: 1 });
    for (let i = 0; i < 7; i++) m.tend();
    assert.equal(calls, 4);
    m.tend();
    assert.equal(calls, 6);
  } finally { m.dispose(); }
});

test('a paused renderer keeps at most six expanded sheets and a resize reuses pending work', async () => {
  let reads = 0, freed = 0;
  const sheets = new Sheets(async () => {
    reads++;
    return { close() { freed++; } } as ImageBitmap;
  });
  for (const name of LAYERS) sheets.add(name, blob);
  await tick();
  assert.equal(reads, 6);
  assert.equal(sheets.waiting, LAYERS.length);
  // Reallocate the atlas part way through painting it.
  for (let i = 0; i < 3; i++) sheets.take()!.img.close();
  for (const name of LAYERS) sheets.add(name, blob);
  const seen = new Set();
  for (let i = 0; i < LAYERS.length; i++) {
    await tick();
    assert.ok(sheets.resident <= 6);
    const s = sheets.take()!;
    seen.add(s.name); s.img.close();
  }
  assert.deepEqual(seen, new Set(LAYERS));
  assert.equal(reads, LAYERS.length + 3);
  assert.equal(freed, reads);
  assert.equal(sheets.waiting, 0);
});

test('closing while a decoder is busy frees both returned and in-flight sheets', async () => {
  let closed = 0;
  const sheets = new Sheets(async () => {
    await tick();
    return { close() { closed++; } } as ImageBitmap;
  });
  for (const l of LAYERS) sheets.add(l, blob);
  await tick();
  sheets.take()!.img.close();
  sheets.close(); sheets.close();
  await tick();
  assert.equal(closed, 7);
  assert.equal(sheets.waiting, 0);
  assert.equal(sheets.resident, 0);
  assert.equal(sheets.take(), undefined);
});

test('a bad WebP cannot block later surfaces or hold the curtain down', async t => {
  const warn = t.mock.method(console, 'warn', () => {});
  let first = true;
  const sheets = new Sheets(async () => {
    if (first) { first = false; throw Error('bad WebP'); }
    return { close() {} } as ImageBitmap;
  });
  sheets.add('grain', blob); sheets.add('steel', blob);
  await tick();
  assert.equal(warn.mock.callCount(), 1);
  assert.equal(sheets.take()?.name, 'steel');
  assert.equal(sheets.waiting, 0);
  sheets.add('grain', blob);
  await tick();
  assert.equal(sheets.take()?.name, 'grain');
});

test('a change to a larger atlas retires both ready and in-flight small sheets within six slots', async () => {
  const reads: { side: number; finish: () => void }[] = [];
  let freed = 0;
  const sheets = new Sheets((_, side) => new Promise(done => {
    reads.push({ side, finish: () => done({ width: side || 1056, close() { freed++; } } as ImageBitmap) });
  }));
  sheets.resize(528);
  const names = LAYERS.slice(0, 8);
  for (const n of names) sheets.add(n, blob);
  assert.equal(reads.length, 6);
  assert.ok(reads.every(r => r.side === 528));
  reads[0].finish(); reads[1].finish();
  await tick();
  sheets.resize(528);
  assert.equal(freed, 0);
  sheets.resize(0);
  assert.equal(freed, 2);
  assert.equal(sheets.resident, 6);
  assert.equal(reads.length, 8);
  for (const n of names) sheets.add(n, blob);
  for (const r of reads.slice(2)) r.finish();
  await tick();
  assert.equal(freed, 6);
  assert.equal(sheets.resident, 6);
  const seen = new Set();
  while (sheets.waiting) {
    for (const r of reads.slice(6)) r.finish();
    await tick();
    const s = sheets.take()!;
    assert.equal(s.img.width, 1056);
    seen.add(s.name);
    s.img.close();
  }
  assert.deepEqual(seen, new Set(names));
  assert.equal(freed, 14);
  assert.equal(reads.length, 14);
});

test('a browser that rejects resize options can still deliver the original sheet', async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'createImageBitmap', original);
    else Reflect.deleteProperty(globalThis, 'createImageBitmap');
  });
  const options: ImageBitmapOptions[] = [];
  let freed = 0;
  Object.defineProperty(globalThis, 'createImageBitmap', {
    configurable: true,
    value: async (source: Blob, opt: ImageBitmapOptions) => {
      assert.equal(source, blob);
      options.push(opt);
      if (opt.resizeWidth) throw new TypeError('resize unsupported');
      return { width: 1056, height: 1056, close() { freed++; } };
    },
  });
  const sheets = new Sheets();
  sheets.resize(528);
  sheets.add('grain', blob);
  await tick();
  const raw = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
  assert.deepEqual(options, [{ ...raw, resizeWidth: 528, resizeHeight: 528, resizeQuality: 'low' }, raw]);
  const sheet = sheets.take();
  assert.equal(sheet?.img.width, 1056);
  assert.equal(sheets.waiting, 0);
  assert.equal(sheets.resident, 0);
  sheet.img.close();
  sheets.close();
  assert.equal(freed, 1);
});

test('a failed full-size decode in flight cannot cancel the replacement on a smaller tier', async t => {
  const warn = t.mock.method(console, 'warn', () => {});
  const sides: number[] = [];
  const sheets = new Sheets(async (_, side) => {
    sides.push(side);
    if (!side) throw Error('original too large');
    return { width: side, close() {} } as ImageBitmap;
  });
  sheets.add('steel', blob);
  sheets.resize(528);
  sheets.add('steel', blob);
  await tick();
  const next = sheets.take();
  assert.deepEqual(sides, [0, 528]);
  assert.equal(next?.img.width, 528);
  assert.equal(warn.mock.callCount(), 0);
  next.img.close();
  assert.equal(sheets.waiting, 0);
  sheets.close();
});
