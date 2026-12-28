// What people wear has to stay on, and what is underneath has to stay there. A
// seated man in a raincoat once had his shirt and trousers come through his back,
// and caps hung on the neck instead of the head. Pictures from in front showed neither.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Ray, Triangle, Vector3 } from 'three';
import type { Person } from '../src/render/people/figure.ts';
import { makeFigure } from '../src/render/people/index.ts';
import { sculpt, type Sculpted } from '../src/render/people/model.ts';
import { B } from '../src/render/people/bones.ts';
import { PART } from '../src/render/people/pile.ts';
import { garment } from '../src/render/people/data.ts';
import type { Stance } from '../src/render/people/types.ts';
import { CAST, castId, principal, type Look } from '../src/core/cast.ts';
import { whoIs } from '../src/render/people/who.ts';
import { look as sky } from '../src/render/look.ts';
import { spit } from '../src/render/pieces/rise/river.ts';

test('putting on a coat or taking off shoes keeps the same face, eyes and temperament', () => {
  // Props and clothes include a copied look on the way through the shop.
  // Osric used to go from blue eyes to brown when he took his boots off.
  for (const c of CAST) {
    const age = c.age + 15, seed = Math.imul(c.id, 2654435761) >>> 0;
    const identity = (look: Look) => {
      const { id, face, iris, odd, round, temper, seed: key } = whoIs(look, age, seed, c.pron);
      return { id, face, iris, odd, round, temper, key };
    };
    const dressed = identity(c.look);
    assert.equal(dressed.id, c.id, 'every principal has a distinct look');
    assert.deepEqual(identity({ ...c.look, feet: 'barefoot', feetC: c.look.skin, bag: undefined }), dressed);
    assert.deepEqual(identity({ ...c.look, hat: 'beanie', hatC: 0xb9862e, top: 'jacket',
      topC: 0x5e4b3b, underC: c.look.topC }), dressed);
  }
});

const PIXEL = .006, spread = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => { const y = from + (to - from) * (i + .5) / n, a = i * 2.399963, r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; });
/** For every face, the most dots it fills from any of these directions; and for each direction, how many dots the faces fill that were never seen before. */
function seen(P: ArrayLike<number>, idx: readonly number[], from: number[][], before?: Uint32Array): { most: Uint32Array; fresh: number } {
  const most = new Uint32Array(idx.length / 3); let fresh = 0; for (const [dx, dy, dz] of from) {
    const l = Math.hypot(dx, dz) || 1, ux = dz / l, uz = -dx / l, vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux, n = P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const i of idx) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; X[i] = (x * ux + z * uz) / PIXEL; Y[i] = (x * vx + y * vy + z * vz) / PIXEL; Z[i] = x * dx + y * dy + z * dz; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
    const W = Math.ceil(x1 - x0) + 2, H = Math.ceil(y1 - y0) + 2, depth = new Float32Array(W * H).fill(-1e9), whose = new Int32Array(W * H).fill(-1), count = new Uint32Array(most.length);
    for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]], ax = X[a] - x0, ay = Y[a] - y0, bx = X[b] - x0, by = Y[b] - y0, cx = X[c] - x0, cy = Y[c] - y0, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-6) continue; for (let y = Math.ceil(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++) for (let x = Math.ceil(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) { const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const z = Z[a] + u * (Z[b] - Z[a]) + v * (Z[c] - Z[a]), o = y * W + x; if (z > depth[o]) { depth[o] = z; whose[o] = t / 3; } } }
    for (const t of whose) if (t >= 0) count[t]++; let f = 0; for (let t = 0; t < most.length; t++) { most[t] = Math.max(most[t], count[t]); if (before && !before[t]) f += count[t]; } fresh = Math.max(fresh, f);
  } return { most, fresh };
}
const facesAt = (m: Sculpted, k: number): number[] => (k ? [m.lump.runs[k + 2]] : m.lump.runs.slice(0, 3)).flatMap(([a, n]) => Array.from(m.lump.index.subarray(a, a + n)));
/** Every corner where the bones of this moment put it. */
function posed(f: Person, m: Sculpted): Float32Array { const M = f.mesh.skeleton.boneMatrices!, L = m.lump, p = L.position, o = new Float32Array(p.length); for (let i = 0; i < p.length / 3; i++) for (let e = 0; e < 4; e++) { const w = L.skinWeight[i * 4 + e] / 255, b = L.skinIndex[i * 4 + e] * 16; if (w) for (let c = 0; c < 3; c++) o[i * 3 + c] += w * (M[b + c] * p[i * 3] + M[b + 4 + c] * p[i * 3 + 1] + M[b + 8 + c] * p[i * 3 + 2] + M[b + 12 + c]); } return o; }

test('the shoulder strap has an edge even when viewed along the band', () => {
  for (const c of CAST.filter(a => a.look.bag)) {
    const m = sculpt({ look: c.look, age: c.age, pron: c.pron, seed: Math.imul(c.id, 2654435761) >>> 0 });
    const { part, position, skinIndex, skinWeight, uv } = m.lump;
    const bag = m.worn.findIndex(w => garment(w.name).bag);
    const near = facesAt(m, 0);
    const strap = [...new Set(near)].filter(i => part[4 * i] === PART.cloth && part[4 * i + 1] === bag &&
      !skinIndex.subarray(4 * i, 4 * i + 4).includes(B.bag));
    const high = Math.max(...strap.map(i => position[3 * i + 1]));
    const rim = new Set<number>();
    for (let t = 0; t < near.length; t += 3) {
      for (let i = 0; i < 3; i++) {
        const a = near[t + i], b = near[t + (i + 1) % 3];
        if (!strap.includes(a) || position[3 * a + 1] < high - .11) continue;
        if (uv[a * 2] !== uv[b * 2] || uv[a * 2 + 1] !== uv[b * 2 + 1]) continue;
        const d = new Vector3().fromArray(position, a * 3).distanceTo(new Vector3().fromArray(position, b * 3));
        if (d < .0025 || d > .006) continue;
        for (const attr of [skinIndex, skinWeight]) assert.deepEqual(attr.slice(a * 4, a * 4 + 4), attr.slice(b * 4, b * 4 + 4));
        rim.add(a).add(b);
      }
    }
    assert.ok(rim.size >= 8, c.key + ' has a paper-thin strap');
  }
});

test('both tabs meet the shoulder strap and turn with it at all three distances', () => {
  for (const c of CAST.filter(a => a.look.bag)) {
    const m = sculpt({ look: c.look, age: c.age, pron: c.pron, seed: Math.imul(c.id, 2654435761) >>> 0 });
    const { part, position, skinIndex, skinWeight } = m.lump;
    const bag = m.worn.findIndex(w => garment(w.name).bag);
    assert.ok(bag >= 0);
    for (const k of [0, 1, 2]) {
      // The two pieces have their own UVs. At the seam they must have
      // the same position AND skinning or the gap reopens mid-step.
      const seen = new Set<string>(), joins = new Set<string>();
      for (const i of new Set(facesAt(m, k))) {
        const j = 4 * i;
        if (part[j] !== PART.cloth || part[j + 1] !== bag) continue;
        const joints = skinIndex.subarray(j, j + 4);
        if (joints.includes(B.bag)) continue;
        const point = position.subarray(i * 3, i * 3 + 3);
        const signature = [point.join(), joints.join(), skinWeight.subarray(j, j + 4).join()].join('/');
        if (seen.has(signature)) joins.add(signature);
        seen.add(signature);
      }
      assert.equal(joins.size, 4, c.key + ' at cut ' + k);
    }
  }
});

test('Jo’s tool strap and Ari’s satchel cross the front of the coat without going through a pocket', () => {
  // A vertex test missed the middle of the long spans, especially
  // when a simpler cut replaced the full jacket. Try edges both ways.
  const ray = new Ray(), hit = new Vector3(), centre = new Vector3();
  const crosses = (a: Triangle, b: Triangle) => {
    for (const [p, q] of [[a.a, a.b], [a.b, a.c], [a.c, a.a]]) {
      ray.origin.copy(p);
      ray.direction.subVectors(q, p).normalize();
      if (ray.intersectTriangle(b.a, b.b, b.c, false, hit) && p.distanceToSquared(hit) <= p.distanceToSquared(q)) return true;
    }
    return false;
  };
  for (const key of ['jo', 'ari']) {
    const c = CAST.find(a => a.key === key)!;
    const opt = { look: c.look, age: c.age, pron: c.pron, detail: 'near' as const, seed: Math.imul(c.id, 2654435761) >>> 0 };
    const m = sculpt(opt), f = makeFigure(opt, m), { part, position } = m.lump;
    f.place(new Vector3(), 0, 'stand');
    for (const steps of [0, 55, 85]) {
      for (let j = 0; j < steps; j++) f.update(1 / 30);
      const xyz = steps ? posed(f, m) : position;
      for (const k of [0, 1, 2]) {
        const index = facesAt(m, k), coat: Triangle[] = [], strap: Triangle[] = [];
        const point = (i: number) => new Vector3().fromArray(xyz, index[i] * 3);
        for (let i = 0; i < index.length; i += 3) {
          const at = index[i] * 4;
          if (part[at] !== PART.cloth) continue;
          const name = m.worn[part[at + 1]].name;
          if (name !== 'jacket' && name !== 'toolbag' && name !== 'satchel') continue;
          const face = new Triangle(point(i), point(i + 1), point(i + 2));
          if (name === 'jacket') coat.push(face);
          else {
            face.getMidpoint(centre);
            // Across the chest, clear of the pouch and the bend over the shoulder.
            if (centre.y > 1.1 && centre.y < 1.42 && centre.z > .04 && Math.abs(centre.x) < .18) strap.push(face);
          }
        }
        const where = key + ', cut ' + k + ', steps ' + steps;
        assert.ok(coat.length && strap.length, where);
        for (const band of strap) for (const panel of coat) {
          if (Math.max(panel.a.y, panel.b.y, panel.c.y) < Math.min(band.a.y, band.b.y, band.c.y) ||
              Math.min(panel.a.y, panel.b.y, panel.c.y) > Math.max(band.a.y, band.b.y, band.c.y)) continue;
          assert.ok(!crosses(band, panel) && !crosses(panel, band), where);
        }
      }
    }
    f.dispose();
  }
});

test('when the river wind catches June’s skirt, both calves still go inside the hem', () => {
  const bar = spit({ height: 1, concert: true }), mark = bar.marks['spit.mike'], c = principal(castId('june'))!;
  const opt = { look: { ...c.look, feet: 'barefoot' as const, feetC: c.look.skin, bag: undefined },
    age: c.age + 15, seed: Math.imul(c.id, 2654435761) >>> 0, pron: c.pron, detail: 'near' as const };
  const m = sculpt(opt), f = makeFigure(opt, m);
  f.place(new Vector3(...mark.at), mark.face, mark.pose, mark.h);
  f.act('singRest', { loop: true });
  f.gaze(new Vector3(...bar.marks['spit.drummer'].at).add(new Vector3(0, 1.3, 0)));
  for (let i = 0; i < 90; i++) f.update(1 / 30);
  f.root.updateMatrixWorld(true);
  const xyz = posed(f, m), { position, part } = m.lump;
  const point = (i: number) => new Vector3().fromArray(xyz, i * 3).applyMatrix4(f.root.matrixWorld);
  for (const k of [0, 1, 2]) {
    const vertices = [...new Set(facesAt(m, k))];
    const skirt = vertices.filter(i => part[i * 4] === PART.cloth && m.worn[part[i * 4 + 1]].name === 'skirt');
    const edge = Math.min(...skirt.map(i => position[i * 3 + 1]));
    const legs = vertices.filter(i => part[i * 4] === PART.skin && position[i * 3 + 1] > edge - .12 &&
      position[i * 3 + 1] < edge + .14).map(point);
    const top = Math.max(...legs.map(v => v.y));
    const calves = legs.filter(v => v.y > top - .06);
    const hem = skirt.filter(i => position[i * 3 + 1] < edge + .085).map(i => {
      const start = point(i);
      return { start, at: start.clone(), loose: part[i * 4 + 2] / 255 };
    });
    assert.ok(calves.length >= 2 && hem.length >= 24);
    // The skin under the skirt is trimmed when the model is made. Check
    // the top edge of what remains against the cloth from sixteen sides.
    const views = Array.from({ length: 16 }, (_, i) => {
      const dir = new Vector3(Math.cos(i * Math.PI / 8), 0, Math.sin(i * Math.PI / 8));
      return { dir, inner: Math.max(...calves.map(v => v.dot(dir))) };
    });
    let most = 0, least = Infinity;
    for (let n = 0; n <= 300; n++) {
      // Sample the vertex displacement in shade.ts across the gust in
      // the desktop capture. Keep her pose fixed to isolate the cloth.
      const t = 18 + n / 30;
      for (const { start, at, loose } of hem) {
        const { x, y, z } = start;
        const gust = .55 + .45 * Math.sin(t * .37 + x * .021 + z * .017);
        const a = Math.sin(t * 1.7 + x * .9 + z * .6) + .5 * Math.sin(t * 3.1 + x * 2.3 - z * 1.4 + y);
        at.copy(start).addScaledVector(sky.uWind.value, (a * .055 + .05) * loose ** 2 * gust * 3.2);
        at.y -= Math.abs(a) * .02 * loose;
        most = Math.max(most, at.distanceTo(start));
      }
      for (const { dir, inner } of views) {
        let outer = -Infinity;
        for (const { at } of hem) outer = Math.max(outer, at.dot(dir));
        least = Math.min(least, outer - inner);
      }
    }
    assert.ok(least > .012, 'wind revealed the top of a calf at detail ' + k + ', clearance ' + least);
    assert.ok(most > .025, 'the hem stopped moving at detail ' + k);
  }
  f.dispose();
});

test('hats, scarves round a head and glasses go with the head, and with nothing else', () => {
  for (const name of ['cap', 'driver', 'beanie', 'bandana', 'sunhat', 'round', 'square']) { const g = garment(name); assert.ok(g.head, name); for (let i = 0; i < g.n; i++) { let on = 0, all = 0; for (let e = 0; e < 4; e++) { const w = g.part[i * 4 + e], b = g.bone[i * 4 + e]; all += w; if (b === B.head || b === B.tail || b === B.tail2) on += w; } assert.equal(all, 255, name); assert.equal(on, 255, `${name}: a point of it stays behind when the head turns`); } }
});

test('sitting, sleeping or driving, nobody’s shirt or trousers come through what they wear over them', () => {
  // Seen from all round at rest, whatever is covered is covered. A hem that rides up shows a hand's breadth of what was under it, and more than that is a hole.
  const from = spread(16, -.15, .85), round = spread(70, -1, 1), POSES: [string, Stance, number, boolean, number][] = [['on a chair', 'sit', .45, false, 80], ['asleep', 'lie', .5, true, 60], ['at the wheel', 'drive', .47, false, 80]]; let worst = 0; const bad: string[] = [];
  for (const id of [18, 25, 37, 9, 1, 14, 4, 7]) { const c = principal(id)!, o = { look: c.look, age: c.age, seed: c.id, pron: c.pron, detail: 'near' as const }, m = sculpt(o), cloth = (t: number, idx: readonly number[]) => m.lump.part[idx[t * 3] * 4] === PART.cloth;
    for (const k of [0, 1, 2]) { const idx = facesAt(m, k), rest = seen(m.lump.position, idx, round).most; for (let t = 0; t < rest.length; t++) if (!cloth(t, idx)) rest[t] = 1; /* skin and hair have tests of their own */
      for (const [how, stance, seat, sleeps, most] of POSES) { const f = makeFigure(o, m); f.place(new Vector3(), 0, stance, seat); if (sleeps) f.act('sleep'); for (let i = 0; i < 90; i++) f.update(1 / 30); const cm2 = seen(posed(f, m), idx, from, rest).fresh * PIXEL * PIXEL * 1e4 * /* as on a grown person: a small child is a small target */ (1.72 / m.height) ** 2; if (cm2 > worst) worst = cm2; if (cm2 >= most) bad.push(`${c.key} ${how}, distance ${k}: ${cm2.toFixed(0)} cm²`); f.dispose(); } } }
  assert.ok(worst > 0); assert.deepEqual(bad, [], 'what is underneath comes through');
});
