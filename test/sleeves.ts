// How far does the drawn hand or sleeve go inside the other clothes?
// This is a conservative envelope. It can count a gap between the legs,
// and cannot see an opening for a pocket. Only measure unladen arms here.
import { Ray, Triangle, Vector3 } from 'three';
import { principal } from '../src/core/cast.ts';
import { ARM, armAt, B } from '../src/render/people/bones.ts';
import { makeFigure, type Gait, type MakeOptions, type Person } from '../src/render/people/index.ts';
import { Skin, bones } from './skin.ts';

function clothes(f: Person) {
  const skin = new Skin(f);
  const waist = new Set(skin.of([B.hips, B.spine, B.chest, B.hipL, B.hipR, B.legL, B.legR, B.hemF, B.hemB]));
  const sides: number[][] = [], sleeves: number[] = [];
  for (const side of ['L', 'R'] as const) {
    const a = armAt(side);
    const h = skin.of(Object.values(bones(side)).flat());
    const s = skin.of([a + ARM.fore, a + ARM.twi, a + ARM.elb]);
    if (!h.length || !s.length) throw Error('Missing arm');
    sides.push(h);
    sleeves.push(...s);
  }
  const ix = f.mesh.geometry.index!.array, pos = new Map<number, Vector3>(), cloth: Triangle[] = [];
  function point(i: number) {
    let p = pos.get(i);
    if (!p) pos.set(i, p = new Vector3());
    return p;
  }
  for (let i = 0; i < f.triangles * 3; i += 3) {
    const a = ix[i], b = ix[i + 1], c = ix[i + 2];
    if (waist.has(a) && waist.has(b) && waist.has(c)) cloth.push(new Triangle(point(a), point(b), point(c)));
  }
  if (!cloth.length) throw Error('Missing body');

  const pose = () => { for (const [i, p] of pos) skin.at(i, p, true); };
  return { skin, sides, sleeves, cloth, pose };
}

function probe(f: Person) {
  const { skin, sides, sleeves, cloth, pose } = clothes(f), hands = sides.flat();
  // Bucket triangles by height. Intersect along both horizontal axes in
  // root space so an arm swinging past the front counts as clear.
  const rows = new Map<number, Triangle[]>(), bin = (y: number) => Math.floor(y * 70);
  const ray = new Ray(), hit = new Vector3(), v = new Vector3();
  function depth(vertices: number[]) {
    let worst = 0;
    for (const i of vertices) {
      skin.at(i, v, true);
      const row = rows.get(bin(v.y));
      if (!row) continue;
      let left = 1, right = -1, back = 1, front = -1;
      for (const { a, b, c } of row) {
        if (v.z >= Math.min(a.z, b.z, c.z) && v.z <= Math.max(a.z, b.z, c.z)) {
          ray.origin.set(-2, v.y, v.z); ray.direction.set(1, 0, 0);
          if (ray.intersectTriangle(a, b, c, false, hit)) { left = Math.min(left, hit.x); right = Math.max(right, hit.x); }
        }
        if (v.x >= Math.min(a.x, b.x, c.x) && v.x <= Math.max(a.x, b.x, c.x)) {
          ray.origin.set(v.x, v.y, -2); ray.direction.set(0, 0, 1);
          if (ray.intersectTriangle(a, b, c, false, hit)) { back = Math.min(back, hit.z); front = Math.max(front, hit.z); }
        }
      }
      worst = Math.max(worst, Math.min(v.x - left, right - v.x, v.z - back, front - v.z));
    }
    return worst;
  }
  return () => {
    pose();
    for (const row of rows.values()) row.length = 0;
    for (const t of cloth) {
      const top = bin(Math.max(t.a.y, t.b.y, t.c.y));
      for (let j = bin(Math.min(t.a.y, t.b.y, t.c.y)); j <= top; j++) {
        if (!rows.has(j)) rows.set(j, []);
        rows.get(j)!.push(t);
      }
    }
    return { hand: depth(hands), sleeve: depth(sleeves) };
  };
}

/** Closest approach of each unladen hand to the drawn clothes in metres.
 * An arm can keep clear of the skirt simply by sticking out too far. */
export function atRest(opt: MakeOptions) {
  const f = makeFigure(opt);
  try {
    f.place(new Vector3(), 0, 'stand');
    for (let i = 0; i < 55; i++) f.update(1 / 30);
    f.puppet.mind.rest = f.puppet.mind.restW = 0;
    for (let i = 0; i < 4; i++) f.update(0);
    const { skin, sides, pose, cloth } = clothes(f), p = new Vector3(), closest = new Vector3();
    pose();
    const space = sides.map(hand => {
      let d = Infinity;
      for (const i of hand) {
        skin.at(i, p, true);
        for (const tri of cloth) {
          const { a, b, c } = tri;
          if (p.y + d < Math.min(a.y, b.y, c.y) || p.y - d > Math.max(a.y, b.y, c.y)) continue;
          d = Math.min(d, tri.closestPointToPoint(p, closest).distanceTo(p));
        }
      }
      return d;
    });
    return { space, ...probe(f)() };
  } finally { f.dispose(); }
}

function figure(id: number, years: number) {
  const c = principal(id)!;
  return makeFigure({ look: c.look, age: c.age + years, seed: Math.imul(c.id, 2654435761) >>> 0, pron: c.pron, detail: 'near' });
}

export function swing(id: number, years = 0) {
  const f = figure(id, years);
  const path = [new Vector3(), new Vector3(-.32, 0, -7.6), new Vector3(-2.2, .6, -7.7)];
  const result: { gait: Gait; frame: number; hand: number; sleeve: number }[] = [];
  try {
    f.place(path[0], -Math.PI / 2);
    const sample = probe(f);
    for (const gait of ['stroll', 'walk', 'hurry', 'run'] as const) {
      f.place(path[0], -Math.PI / 2);
      for (let i = 0; i < 70; i++) f.update(1 / 30);
      const duration = f.walk(path, gait);
      for (let frame = 1; frame <= Math.min(112, Math.ceil(duration * 30)); frame++) {
        f.update(1 / 30);
        result.push({ gait, frame, ...sample() });
      }
    }
    return result;
  } finally { f.dispose(); }
}

/** Sweep the idle blend itself. Hold time and breath still, and give the
 * hand that depends on the opposite elbow a chance to follow it. */
export function idleArms(id: number, years = 0) {
  const f = figure(id, years);
  const result: { way: number; tenth: number; hand: number; sleeve: number }[] = [];
  try {
    f.place(new Vector3(), 0, 'stand');
    const sample = probe(f), m = f.puppet.mind;
    for (let i = 0; i < 40; i++) f.update(1 / 30);
    for (let way = 1; way <= 8; way++) {
      for (let tenth = 0; tenth <= 10; tenth++) {
        m.rest = way;
        m.restW = tenth / 10;
        for (let i = 0; i < 3; i++) f.update(0);
        result.push({ way, tenth, ...sample() });
      }
    }
    return result;
  } finally { f.dispose(); }
}
