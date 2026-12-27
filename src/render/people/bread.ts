// The torn heel of a roll to go with the red soup. Its origin is the
// pinch between thumb and forefinger. The far edge goes to the lips.
import { Mesh, Object3D, type BufferGeometry, type Material } from 'three';
import { Kit, M, type V3 } from '../kit.ts';
import { toGeometry } from '../paint.ts';

const cache: BufferGeometry[] = [];
const BITE = 54;
const along = (u: number, v: number, w: number): V3 =>
  [(-.857 * u - .515 * v) / 1000, (.515 * u - .857 * v) / 1000, w / 1000];

function bake(cut: number): BufferGeometry {
  const k = new Kit(528 + cut), n = 12;
  const ring = (length: number, wide: number, thick: number, ragged = 0): V3[] => {
    const points: V3[] = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n;
      const edge = 1 + .1 * Math.sin(3 * a + cut) + .03 * Math.sin(5 * a - 1);
      points.push(along(length + ragged * Math.sin(5 * a + cut),
        Math.cos(a) * wide * edge, Math.sin(a) * thick * edge));
    }
    return points;
  };
  const base = ring(-24, 2, 2), crust = ring(19 + cut * 3, 19 + cut, 14, 3);
  const rim = ring(24 + cut * 3, 18, 13, 3), crumb = ring(43, 14, 11, 4);
  k.paint({ c: cut ? 0xad5921 : 0x974118, m: M.paper, vary: .06 });
  k.fan(base, true).skin([base, ring(-20, 13, 9), ring(-8, 18, 13), crust]);
  k.paint({ c: 0xedab5a, m: M.paper, vary: .08 }).skin([crust, rim], { flat: true });
  k.paint({ c: 0xffdf9f, m: M.paper, vary: .07 }).skin([rim, crumb], { flat: true });
  const end = along(BITE, 0, 0);
  for (let i = 0; i < n; i++) {
    k.paint({ c: i % 4 === cut ? 0xebc07f : 0xffecbe, m: M.paper, vary: .05 });
    k.tri(crumb[i], crumb[(i + 1) % n], end);
  }
  return toGeometry(k.build());
}

export function bread(paint: Material, pid: number): Mesh {
  const cut = pid % 2, roll = new Mesh(cache[cut] ??= bake(cut), paint);
  roll.name = 'supper';
  roll.receiveShadow = roll.castShadow = true;
  const tip = new Object3D();
  tip.name = 'bread.bite'; tip.position.set(...along(BITE, 0, 0));
  roll.add(tip);
  return roll;
}
