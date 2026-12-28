import assert from 'node:assert/strict';
import { test } from 'node:test';
import { M } from '../src/render/kit.ts';
import { landingGround } from '../src/render/pieces/landing/ground.ts';
import { SITE } from '../src/render/pieces/landing/plan.ts';

const { position: v, index, normal, aux } = landingGround();
const { x0, z0, z1 } = SITE.island, radius = (z1 - z0) / 2, x = x0 + radius, z = z0 + radius;
const pieces: number[][] = [];
for (let j = 0; j < index.length; j += 3) {
  const a = [index[j], index[j + 1], index[j + 2]];
  if (a.every(i => (aux[i * 4] & 15) === M.ground && v[i * 3] <= x + .001 &&
    Math.abs(v[i * 3 + 1] - SITE.up) < .02 && Math.hypot(v[i * 3] - x, v[i * 3 + 2] - z) < radius)) pieces.push(a);
}

test('the mortar at the shelter faces the sky, right through the round end', () => {
  assert.ok(pieces.length);
  for (const [a, b, c] of pieces) {
    const y = (v[3*b+2] - v[3*a+2]) * (v[3*c] - v[3*a]) - (v[3*b] - v[3*a]) * (v[3*c+2] - v[3*a+2]);
    assert.ok(y > 0 && normal[a * 4 + 1] > 0, 'downward or empty face at ' + a);
  }
  // Look straight down into the joints, also between two bends in the kerb.
  for (let j = 0; j <= 120; j++) {
    const t = j * Math.PI / 120;
    for (const d of [0.25, 1.3, 2.7, 3.93]) {
      const px = x - d * Math.sin(t), pz = z - d * Math.cos(t);
      const inside = (a: number, b: number) => (v[b*3+2] - v[a*3+2]) * (px - v[a*3]) - (v[b*3] - v[a*3]) * (pz - v[a*3+2]) >= -.0001;
      assert.ok(pieces.some(([a, b, c]) => inside(a, b) && inside(b, c) && inside(c, a)), `open at ${px}, ${pz}`);
    }
  }
});

test('a slab cast with a different batch of sand is still concrete and stops at the kerb', () => {
  const slabs = pieces.flat().filter(i => v[3*i+1] > SITE.up - .008);
  assert.ok(slabs.length);
  for (const i of slabs) {
    assert.equal(aux[i * 4] >> 4, 6, 'pavement');
    const dx = x - v[3*i], dz = z - v[3*i+2], turn = Math.PI / 8;
    const a = Math.atan2(dx, dz), mid = (Math.floor(a / turn) + .5) * turn;
    const inset = radius * Math.cos(turn / 2) - (Math.sin(mid) * dx + Math.cos(mid) * dz);
    assert.ok(inset >= .199, 'slab on top of kerb at ' + i);
  }
});
