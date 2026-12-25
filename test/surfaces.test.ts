// The table of surfaces, the pictures it speaks of, and everything that has been built out of them.
import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs'; import { test } from 'node:test';
import { careOf, CARE, ageOf } from '../src/render/care.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { LAYERS, REAL, SKINS, TILE } from '../src/render/surfaces.ts';

const here = new URL('../public/matter/', import.meta.url), book = JSON.parse(readFileSync(new URL('matter.json', here), 'utf8')) as Record<string, { at: number; tile: [number, number]; relief: number; rough: number; bytes: number }>;
test('every surface has its picture, in its place, at its size', () => {
  assert.equal(Object.keys(book).length, LAYERS.length); LAYERS.forEach((l, i) => { const b = book[l]; assert.ok(b, 'nothing known about ' + l); assert.equal(b.at, i, l); assert.deepEqual([...TILE[l]], b.tile, l); assert.ok(existsSync(new URL(l + '.webp', here)), l); assert.ok(Math.abs(REAL[l][1] - b.rough) < .011, l + ' roughness'); });
  assert.equal(readdirSync(here).filter(f => f.endsWith('.webp')).length, LAYERS.length);
});
test('the pictures together stay under six megabytes', () => { assert.ok(Object.values(book).reduce((a, b) => a + b.bytes, 0) < 6.1e6); });
test('nothing in the town is made of something nobody has heard of', () => {
  for (const [name, piece] of Object.entries(PIECES)) { const m = piece({}); if (!m) continue; const odd = new Set<number>(); for (let i = 0; i < m.aux.length; i += 4) if (!SKINS[m.aux[i]]) odd.add(m.aux[i]); assert.deepEqual([...odd], [], name); }
});
test('years show late, and never run backward', () => { for (let y = 1; y < 90; y++) assert.ok(ageOf(y) >= ageOf(y - 1)); assert.ok(ageOf(3) < .3); assert.ok(ageOf(25) > 1.2); assert.ok(careOf('scrapBins')[0] > careOf('wheelhouse')[0] * 3); for (const n of Object.keys(CARE)) assert.ok(PIECES[n] || ['pier'].includes(n), 'care for something that isn’t there: ' + n); });
