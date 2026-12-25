import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bringForward, FORMAT, reaches, STEPS } from '../../src/save/forward.ts';
import { createKeeper, WORDS } from '../../src/save/index.ts';
import { Refusal } from '../../src/save/words.ts';
import { blob, Drawer, no, same, sha } from './kit.ts';
import { brought, one, steps, zero } from './old.ts';

const file = (name: string) => new Uint8Array(readFileSync(new URL(name, import.meta.url)));
const refused = (fn: () => unknown, kind: string) => assert.throws(fn, (e: unknown) => e instanceof Refusal && e.kind === kind);
const freeze = <T>(v: T): T => { if (typeof v === 'object' && v !== null && !ArrayBuffer.isView(v)) { Object.freeze(v); Object.values(v).forEach(freeze); } return v; };

test('a file from the first real format opens, today and always', async () => {
  const bytes = file('format1.everett'); assert.equal(sha(bytes), '43b805751e2bd45b7624abd46c69a6f3d65f43a895da9ef3d2ef8a6adc67302e', 'the fixture itself has not been touched');
  const r = await createKeeper({ path: '/', store: new Drawer() }).importFile(blob(bytes));
  assert.ok(r.ok, r.ok ? '' : r.why); same(r.doc, { ...one, stamp: { ...one.stamp, format: FORMAT } });
  assert.ok(reaches(1, FORMAT, STEPS), 'every format since the first has a way here');
});

test('a file from an artificial format 0 is brought forward, and the file is not changed', async () => {
  const bytes = file('format0.everett'), sum = '3a4dcbf0ddc353c094440ba2ea4c6e4ad282ac6a77b1d54aa721d68bb334e5d0', given = blob(bytes);
  const r = await createKeeper({ path: '/', store: new Drawer(), format: 1, steps }).importFile(given);
  assert.ok(r.ok, r.ok ? '' : r.why); same(r.doc, brought); assert.equal(r.note, `Wren, Friday evening. ${WORDS.forward}`);
  assert.equal(sha(new Uint8Array(await given.arrayBuffer())), sum); assert.equal(sha(file('format0.everett')), sum);
  assert.equal(no(await createKeeper({ path: '/', store: new Drawer(), format: 1, steps: {} }).importFile(given)), WORDS.older, 'without the step it is refused and not guessed at');
});

test('steps run in order, each on a copy, and the stamp follows', () => {
  const walked: number[] = [], start = freeze({ ...zero, shelves: { a: new Uint8Array([1]) } }), step = (n: number) => (d: { stamp: { format: number }; seen?: number[]; shelves: { a: Uint8Array } }) => { walked.push(n); assert.equal(d.stamp.format, n); d.shelves.a[0]++; return { ...d, seen: [...d.seen ?? [], n] }; };
  const out = bringForward(start, 3, { 0: step(0), 1: step(1), 2: step(2) }) as { stamp: { format: number }; seen: number[]; shelves: { a: Uint8Array } };
  assert.deepEqual([walked, out.seen, out.stamp.format, out.shelves.a[0], start.shelves.a[0], start.stamp.format], [[0, 1, 2], [0, 1, 2], 3, 4, 1, 0]);
  assert.equal(bringForward(out, 3, {}), out, 'nothing to do is nothing done');
});

test('no way forward, no step taken', () => {
  let ran = 0; const step = (d: unknown) => { ran++; return d; };
  refused(() => bringForward(zero, 3, { 0: step, 2: step }), 'older'); assert.equal(ran, 0, 'a gap is found before the first step');
  refused(() => bringForward({ ...zero, stamp: { ...zero.stamp, format: 4 } }, 3, { 0: step }), 'newer');
  refused(() => bringForward(zero, 1, { 0: () => { throw Error('lost'); } }), 'stuck'); refused(() => bringForward(zero, 1, { 0: () => undefined }), 'stuck'); refused(() => bringForward(zero, 1, { 0: d => { d.when = new Date(); return { stamp: 5 }; } }), 'stuck');
  refused(() => bringForward(zero, 1, Object.create({ 0: step }) as Record<number, never>), 'older');
  for (const bad of [null, 5, {}, { stamp: {} }, { stamp: { format: '0' } }, { stamp: { format: -1 } }]) refused(() => bringForward(bad, 1, { 0: step }), 'odd');
});
