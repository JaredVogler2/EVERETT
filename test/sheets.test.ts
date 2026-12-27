import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sheets } from '../src/render/sheets.ts';
import { LAYERS } from '../src/render/surfaces.ts';

const tick = () => new Promise<void>(done => setImmediate(done));
const blob = new Blob();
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
