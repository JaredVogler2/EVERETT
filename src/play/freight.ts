// The wheel centres are part of the cars. The pressed rims, inspection
// marks and coil springs only need to be resolved close to the crossing.
// One batch turns with the axles. The other stays on the truck frames.
import { Box3, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, type Camera, type ShaderMaterial, type Vector3 } from 'three';
import { LAND } from '../core/places.ts';
import { Kit, M, type V3 } from '../render/kit.ts';
import { toGeometry } from '../render/paint.ts';
import { CARS, type CarKind } from './ride.ts';

const R = .42;
const position = (r: number, a: number, z: number): V3 => [r * Math.cos(a), r * Math.sin(a), z];
const TAU = Math.PI * 2;

function rims(): Kit {
  const k = new Kit(481);
  for (const turn of [0, Math.PI]) {
    k.push().turn(turn);
    const lip = (r: number, z: number, outer: number, edge: number, color: number) => {
      k.paint({ c: color, m: M.metal, vary: .035 });
      for (let i = 0; i < 24; i++) {
        const a = i * TAU / 24, b = (i + 1) * TAU / 24;
        k.quad(position(r, a, z), position(outer, a, edge), position(outer, b, edge), position(r, b, z));
      }
    };
    lip(.106, .875, .19, .826, 0x4c3b2d);
    lip(.312, .826, .351, .848, 0x302c29);
    lip(.351, .848, .396, .848, 0x574639);
    lip(.396, .848, .417, .824, 0x94877a);
    // A chalk slash runs over the web of the wheel and down to bare steel.
    k.paint({ c: 0xb6aa8d, m: M.paint, vary: .08 });
    k.quad([.233,-.031,.828],[.312,-.008,.828],[.312,.009,.828],[.24,-.012,.828]);
    k.quad([.312,-.008,.828],[.351,.005,.85],[.351,.017,.85],[.312,.009,.828]);
    k.quad([.351,.005,.85],[.392,.018,.85],[.386,.028,.85],[.351,.017,.85]);
    k.pop();
  }
  return k;
}

function suspension(): Kit {
  const k = new Kit(45);
  for (const s of [-1, 1]) {
    for (const q of [-.12, .12]) {
      const wire: V3[] = [];
      for (let n = 0; n <= 24; n++) {
        const a = TAU * n / 6;
        wire.push([q + .071 * Math.cos(a), .25 + .26 * n / 24, s + .071 * Math.sin(a)]);
      }
      k.paint({ c: 0x75675a, m: M.metal, vary: .09 }).tube(wire, .019, 4, false);
    }
    // Journal box covers, the ribs at each side and the catch on the lid.
    for (const q of [-.84, .84]) {
      k.paint({ c: 0x534e45, m: M.metal }).box(.213, .034, .074, q, .452, s * 1.105);
      k.paint({ c: 0x857665, m: M.metal }).box(.052, .069, .038, q, .402, s * 1.117);
      for (const x of [-.102, .102]) k.paint({ c: 0x45362c, m: M.metal }).box(.027, .157, .029, q+x, .334, s*1.103);
    }
  }
  return k;
}

function batch(k: Kit, paint: ShaderMaterial, n: number) {
  const g = toGeometry(k.build());
  g.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4));
  const mesh = new InstancedMesh(g, paint, n);
  // Only submit trucks close to the eye. The parent cars cast their shadows.
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.receiveShadow = true;
  return mesh;
}

interface Car { kind: CarKind; n: number; z: number }

export class RunningGear {
  private view = new Frustum();
  private bounds = new Box3();
  readonly wheels: InstancedMesh;
  readonly trucks: InstancedMesh;
  private m = new Matrix4();
  constructor(paint: ShaderMaterial) {
    this.wheels = batch(rims(), paint, CARS * 4);
    this.trucks = batch(suspension(), paint, CARS * 2);
  }
  update(cars: readonly Car[], bodies: readonly { visible: boolean }[], eye: Vector3, camera?: Camera) {
    const m = this.m, dx = eye.x - LAND.track, dy = eye.y - LAND.bankTop;
    if (camera) this.view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let trucks = 0, wheels = 0;
    for (let i = 0; i < cars.length; i++) {
      if (!bodies[i].visible) continue;
      const car = cars[i], half = car.kind === 'locomotive' ? 4.3 : 4.5;
      for (let j = -1; j <= 1; j += 2) {
        const at = car.z + j * half, dz = at - eye.z;
        if (dx * dx + dy * dy + dz * dz > 21 * 21) continue;
        if (camera) {
          // The car can fill the picture while both trucks are out of
          // sight. Include the journal covers and a full turn of each rim.
          this.bounds.min.set(LAND.track - 1.16, LAND.bankTop, at - 1.28);
          this.bounds.max.set(LAND.track + 1.16, LAND.bankTop + .9, at + 1.28);
          if (!this.view.intersectsBox(this.bounds)) continue;
        }
        m.makeRotationY(-Math.PI / 2).setPosition(LAND.track, LAND.bankTop + .02, at);
        this.trucks.setMatrixAt(trucks++, m);
        for (let side = -1; side <= 1; side += 2) {
          const z = at + side * .84;
          // The marked point at the bottom has zero velocity at contact.
          // Derive phase from travel, not elapsed frames or the mesh slot.
          const angle = -z / R + 1.26 * car.n + j * .71 + side * .4;
          const c = Math.cos(angle), s = Math.sin(angle);
          m.set(0, 0, -1, LAND.track,
                s, c,  0, LAND.bankTop + .02 + R,
                c,-s,  0, z,
                0, 0,  0, 1);
          this.wheels.setMatrixAt(wheels++, m);
        }
      }
    }
    this.wheels.count = wheels;
    this.trucks.count = trucks;
    this.wheels.visible = this.trucks.visible = !!trucks;
    if (trucks) this.wheels.instanceMatrix.needsUpdate = this.trucks.instanceMatrix.needsUpdate = true;
  }
}
