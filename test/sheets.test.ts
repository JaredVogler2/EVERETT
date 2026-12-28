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
