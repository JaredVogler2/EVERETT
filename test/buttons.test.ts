// Kit offers Jo the token within arm's reach. A button at that distance
// occupies more pixels than someone's face in the distance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { cutOf, sew } from '../src/render/people/ownsleeve.ts';
import { Pile } from '../src/render/people/pile.ts';
import type { Worn } from '../src/render/people/wear.ts';

for (const fine of [true, false]) for (const s of [1, -1] as const) {
  test(`the ${s === 1 ? 'right' : 'left'} cuff buttons face the light at ${fine ? 'full' : 'reduced'} detail`, () => {
    const pile = new Pile(), shape = (r: number) => new Float32Array(60).fill(r);
    const girth = { x: shape(0), y: shape(0), w: shape(36), d: shape(28), step: 12 };
    for (const [name, count] of [['shirt', 1], ['uniform', 2], ['suit', 3]] as const) {
      const worn: Worn = { name, of: 'cotton', layer: 1, color: 0x334444, twoOf: 'metal', two: 0xCDCA98, used: .5, loose: .1 };
      pile.clear();
      sew(pile, [{ worn, index: 0, from: 26, cut: cutOf(name)! }], girth, { s, F: 267, U: 320, u: 1, fine, rnd: () => .5, old: 0 });
      const m = pile.fire(0), vertex = (i: number) => new Vector3().fromArray(m.position, i * 3);
      const normal = (i: number) => new Vector3().fromArray(m.normal, i * 4);
      let backwards = 0, triangles = 0;
      for (let i = 0; i < m.index.length; i += 3) {
        const a = m.index[i], b = m.index[i + 1], c = m.index[i + 2];
        if (m.tint[a * 4 + 2] !== 255) continue;
        triangles++;
        const face = vertex(b).sub(vertex(a)).cross(vertex(c).sub(vertex(a)));
        if (face.dot(normal(a).add(normal(b)).add(normal(c))) <= 0) backwards++;
      }
      assert.equal(triangles, count * (11 * (fine ? 14 : 8) - 2), name);
      assert.equal(backwards, 0, `${name}: ${backwards} out of ${triangles} triangles turned inside out`);
    }
  });
}
