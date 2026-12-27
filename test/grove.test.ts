// The trees between the porch and the horizon: the list each of them comes
// from, where they stand, and the moment when one goes over into its picture.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, type DataTexture } from 'three';
import { leafCast, leafMaterial } from '../src/render/leaves.ts';
import { grove, groves, planted } from '../src/render/grove.ts';
import { height, pruned, REACHES, reachAt, shore } from '../src/render/land/chart.ts';
import { KIND, KINDS, SHEET, STRIDE } from '../src/render/land/kinds.ts';
import { FULL, nursery } from '../src/render/land/nursery.ts';
import { PIECES } from '../src/render/pieces/index.ts';

const lists = nursery(), high = (kind: number, share: number): number => { let y = 0; const [first, many] = lists.at.subarray(kind * 2, kind * 2 + 2); for (let i = first; i < first + many * share; i++) y = Math.max(y, ((lists.items[i * 8] >> 16) / 32767) * FULL.place); return y; };

test('any beginning of a list is already the whole tree', () => {
  assert.equal(KINDS.length, SHEET.cols * SHEET.rows);
  for (const [i, k] of KINDS.entries()) { if (k.name === 'stand') { assert.equal(lists.at[i * 2 + 1], 0); continue; } assert.ok(lists.at[i * 2 + 1] > 20, `${k.name} ${i}`); assert.ok(high(i, .36) > high(i, 1) * .8, `${k.name} ${i} is cut off at ${high(i, .36).toFixed(1)} of ${high(i, 1).toFixed(1)} m`); assert.ok(high(i, 1) <= k.high, `${k.name} ${i} is higher than its picture`); }
});

test('the town marsh follows the westward bend across the middle of the chart', () => {
  const [town, , yard] = REACHES;
  for (let s = 860; s <= 1300; s += 10) {
    const [wet, firm] = shore(town, s), [opposite] = shore(yard, s);
    assert.ok(height((wet + opposite) / 2, -s) < -3, 'the channel is still open');
    assert.ok(Math.abs(height(-1, -s) - height(1, -s)) < .3, 'no cliff at x = 0');
    for (let i = 1; i <= 20; i++) {
      const x = wet + (firm - wet) * i / 20;
      assert.equal(reachAt(x, -s), town);
      assert.ok(height(x, -s) > .05, `dry marsh at ${x}, ${-s}`);
    }
  }
});

test('nobody grows inside of somebody else, or in a yard', () => {
  const t = PIECES.farShore({}).trees!, at: [number, number][] = []; for (let i = 0; i < t.length; i += STRIDE) { const x = t[i], z = t[i + 2]; assert.ok(!(x > 205 && x < 330 && z > -42 && z < 62), `a tree in town at ${x.toFixed(0)}, ${z.toFixed(0)}`); if (KINDS[t[i + 4]].high > 6) at.push([x, z]); }
  at.sort((a, b) => a[0] - b[0]); for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length && at[j][0] - at[i][0] < 2; j++) assert.ok(Math.hypot(at[j][0] - at[i][0], at[j][1] - at[i][1]) > 2, `two trunks at ${at[i].map(v => v.toFixed(1)).join(', ')}`);
  assert.ok(at.some(([x, z]) => x < 0 && z < -860 && reachAt(x, z) === REACHES[0]), 'trees follow the bend');
  const near = (kind: number) => t.some((_, i) => i % STRIDE === 4 && t[i] === kind && Math.hypot(Math.max(205 - t[i - 4], 0, t[i - 4] - 330), Math.max(-42 - t[i - 2], 0, t[i - 2] - 62)) < 90); for (const k of [KIND.pines, KIND.mixed, KIND.oaks, KIND.hammock]) assert.ok(!near(k), 'a picture of a wood where one could walk up to it');
});

test('a tree goes over into its picture little by little, and is always one or the other', () => {
  let clock = 1000; const was = performance.now; performance.now = () => clock; try {
    planted(lists); const s = grove(new Float32Array([0, 0, -200, 20, KIND.pine, 1, .4, 0, 30, 0, -20, 9, KIND.oak, 1, .7, 0]), { shown: leafMaterial().fragmentShader, cast: leafCast().fragmentShader }), eye = new PerspectiveCamera(52, 1.6, .1, 900), level = () => (s.level as DataTexture).image.data![0], look = (z: number, ms: number): number => { clock += ms; eye.position.set(0, 2, z); eye.updateMatrixWorld(true); assert.ok(s.aim(eye)); return level(); };
    assert.equal(look(0, 16), 0); let far = -(200 - groves.reach - 1), last = look(far, 500); assert.equal(last, 0, 'still too far');
    let steps = 0; for (far -= 6; last < 255; steps++) { const now = look(far, 16); assert.ok(now >= last && now - last < 24, `from ${last} to ${now} in one picture`); last = now; assert.ok(steps < 90); } assert.ok(steps > 20);
    assert.equal(look(far + 4, 16), 255, 'and does not come back for one step'); assert.ok(look(far + 9, 16) < 255); assert.equal(look(0, 16), 0, 'nothing is left of it from far off'); assert.equal(look(far - 30, 5000), 255, 'whoever turns up finds it standing');
  } finally { performance.now = was; }
});

test('a tree beside a road knows which way the road is, and one in the woods has none', () => {
  // Every planted tree stands off the road itself, and is told how far it is to where a truck has to get through.
  const t = PIECES.farShore({}).trees!; let near = 0; for (let i = 0; i < t.length; i += STRIDE) { const p = pruned(t[i], t[i + 2]); if (!p) continue; near++; const [dx, dz, d] = p; assert.ok(d > 0, `a trunk on the road at ${t[i].toFixed(0)}, ${t[i + 2].toFixed(0)}`); assert.ok(Math.abs(Math.hypot(dx, dz) - 1) < 1e-6); const there = pruned(t[i] + dx * (d + .5), t[i + 2] + dz * (d + .5)); assert.ok(there && there[2] < 0, `the way from ${t[i].toFixed(0)}, ${t[i + 2].toFixed(0)} does not lead to a road`); }
  assert.ok(near > 10, `${near} trees by a road`); assert.equal(pruned(-600, 300), null); const [dx, , d] = pruned(236, 10)!; assert.ok(dx > .99 && Math.abs(d - 6.6) < 1e-6, 'Front Street is to the east');
});
