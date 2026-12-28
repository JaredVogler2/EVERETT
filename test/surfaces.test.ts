// The table of surfaces, the pictures it speaks of, and everything that has been built out of them.
import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'; import { test } from 'node:test';
import { careOf, CARE, ageOf } from '../src/render/care.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { LAYERS, M, REAL, SKINS, TILE } from '../src/render/surfaces.ts';
import { PROPS } from '../src/render/props/index.ts';

test('in shadow the fare still returns light from the field and the struck boat', () => {
  for (const coin of [PROPS.token({ state: 'palm' }), PROPS.token({ down: 1 }), PROPS.token({ far: 1 })]) {
    const finishes = new Set<number>();
    for (let i = 0; i < coin.aux.length; i += 4) {
      const id = coin.aux[i], skin = SKINS[id];
      assert.equal(id & 15, M.brass);
      assert.equal(coin.aux[i + 1], 0, 'the token cannot glow');
      assert.ok(skin.metal && skin.metal > .5 && skin.metal < .85, 'polish without losing diffuse light');
      finishes.add(skin.rough);
    }
    assert.ok(finishes.size > 1, 'the high points wear smooth before the recesses');
  }
});

const here = new URL('../public/matter/', import.meta.url), book = JSON.parse(readFileSync(new URL('matter.json', here), 'utf8')) as Record<string, { at: number; tile: [number, number]; relief: number; rough: number; bytes: number }>;
test('every surface has its picture, in its place, at its size', () => {
  assert.equal(Object.keys(book).length, LAYERS.length); LAYERS.forEach((l, i) => { const b = book[l]; assert.ok(b, 'nothing known about ' + l); assert.equal(b.at, i, l); assert.deepEqual([...TILE[l]], b.tile, l); assert.ok(existsSync(new URL(l + '.webp', here)), l); assert.ok(Math.abs(REAL[l][1] - b.rough) < .011, l + ' roughness'); });
  assert.deepEqual(readdirSync(here).filter(f => f.endsWith('.webp') && !LAYERS.includes(f.slice(0, -5) as never)), ['woods.webp']);
});
// Six megabytes is the budget before the first picture (docs/LOOK.md). The page and its workers take about 1.4 of them.
test('what is needed before the first picture fits, and the rest is not much more', () => {
  const first = /dress\(\)[^\n]*load\(\[([^\]]+)\]/.exec(readFileSync(new URL('../src/render/stage.ts', import.meta.url), 'utf8'))![1].match(/\w+/g)!, woods = statSync(new URL('woods.webp', here)).size; assert.ok(first.length > 10);
  assert.ok(first.reduce((a, l) => a + book[l].bytes, woods) < 4.2e6); assert.ok(Object.values(book).reduce((a, b) => a + b.bytes, woods) < 7.4e6);
});
test('nothing in the town is made of something nobody has heard of', () => {
  for (const [name, piece] of Object.entries(PIECES)) { const m = piece({}); if (!m) continue; const odd = new Set<number>(); for (let i = 0; i < m.aux.length; i += 4) if (!SKINS[m.aux[i]]) odd.add(m.aux[i]); assert.deepEqual([...odd], [], name); }
});
test('years show late, and never run backward', () => { for (let y = 1; y < 90; y++) assert.ok(ageOf(y) >= ageOf(y - 1)); assert.ok(ageOf(3) < .3); assert.ok(ageOf(25) > 1.2); assert.ok(careOf('scrapBins')[0] > careOf('wheelhouse')[0] * 3); for (const n of Object.keys(CARE)) assert.ok(PIECES[n] || ['pier'].includes(n), 'care for something that isn’t there: ' + n); });
