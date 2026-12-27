import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mesh, ShaderMaterial } from 'three';
import { take } from '../src/render/fold.ts';
import { GROVE_VERT } from '../src/render/grove.ts';
import { Kit } from '../src/render/kit.ts';
import { KIND } from '../src/render/land/kinds.ts';
import { standing } from '../src/render/leaves.ts';
import { paintMaterial } from '../src/render/paint.ts';

test('the same live oak can be pulled apart, rejoined and released, at both distances and in shadow', () => {
  const k = new Kit(73);
  k.box(2, 2, 2, 4, 0, -2).plant(KIND.oak, 2, 0, -8, 8);
  const whole = standing(k.build(), paintMaterial());
  const near = whole.getObjectByName('grove'), far = whole.getObjectByName('woods');
  assert.ok(near instanceof Mesh && far instanceof Mesh);
  const ordinary = [near.material, near.customDepthMaterial, far.material] as ShaderMaterial[];
  const [leaves, cast, crown] = ordinary;
  assert.equal(leaves.vertexShader, GROVE_VERT);
  assert.equal(cast.vertexShader, GROVE_VERT);
  for (const side of [1, -1, 0] as const) {
    take(whole, side);
    const shown: unknown = near.material, shade: unknown = near.customDepthMaterial, away: unknown = far.material;
    assert.ok(shown instanceof ShaderMaterial && shade instanceof ShaderMaterial && away instanceof ShaderMaterial);
    for (const m of [shown, away]) {
      assert.equal(m.uniforms.uFoldSide.value, side);
      assert.match(m.fragmentShader, /Fold fd=foldAt\(/);
      assert.doesNotMatch(m.fragmentShader, /float glow=vSurf/);
    }
    assert.equal(shown.vertexShader, leaves.vertexShader);
    assert.equal(away.vertexShader, crown.vertexShader);
    assert.equal(away.uniforms.uLevel, crown.uniforms.uLevel);
    for (const k of ['uPick', 'uPicks', 'uItems', 'uTrees']) {
      assert.ok(leaves.uniforms[k]);
      assert.equal(shown.uniforms[k], leaves.uniforms[k]);
      assert.equal(shade.uniforms[k], cast.uniforms[k]);
    }
    assert.equal(shade.vertexShader, cast.vertexShader);
    if (side) {
      assert.equal(shade.uniforms.uFoldSide.value, side);
      assert.match(shade.fragmentShader, /uFoldAt/);
    } else assert.equal(shade, cast);
  }
  take(whole, null);
  assert.equal(near.material, leaves);
  assert.equal(near.customDepthMaterial, cast);
  assert.equal(far.material, crown);
});
