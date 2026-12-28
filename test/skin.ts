// Finished vertices, using the same weights and bone matrices as the shader.
import type { Object3D, SkinnedMesh, Vector3 } from 'three';
import { ARM, armAt, KNUCKLE, knuckleAt } from '../src/render/people/bones.ts';
import type { Side } from '../src/render/people/index.ts';

export type Finger = 'thumb' | 'index' | 'others' | 'palm';
export const bones = (s: Side): Record<Finger, number[]> => { const a = armAt(s), k = knuckleAt(s), { th3, in3, ...rest } = KNUCKLE; return { thumb: [a + ARM.th1, a + ARM.th2, k + th3], index: [a + ARM.in1, a + ARM.in2, k + in3], others: [a + ARM.fi1, a + ARM.fi2, ...Object.values(rest).map(x => k + x)], palm: [a + ARM.hand] }; };
interface Skinned { mesh: SkinnedMesh; root: Object3D; triangles: number }
export class Skin {
  private p: ArrayLike<number>; private si: ArrayLike<number>; private sw: ArrayLike<number>; readonly used: number[]; private f: Skinned;
  constructor(f: Skinned) { this.f = f; const g = f.mesh.geometry; this.p = g.getAttribute('position').array; this.si = g.getAttribute('skinIndex').array; this.sw = g.getAttribute('skinWeight').array; this.used = [...new Set(Array.from(g.index!.array.slice(0, f.triangles * 3)))]; }
  of(b: readonly number[]): number[] { return this.used.filter(i => { let w = 0; for (let e = 0; e < 4; e++) if (b.includes(this.si[i * 4 + e])) w += this.sw[i * 4 + e]; return w >= 128; }); }
  at(i: number, o: Vector3, local = false): Vector3 { const M = this.f.mesh.skeleton.boneMatrices!, x = this.p[i * 3], y = this.p[i * 3 + 1], z = this.p[i * 3 + 2]; o.set(0, 0, 0); for (let e = 0; e < 4; e++) { const w = this.sw[i * 4 + e] / 255; if (!w) continue; const m = this.si[i * 4 + e] * 16; o.x += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); o.y += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); o.z += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]); } return local ? o : o.applyMatrix4(this.f.root.matrixWorld); }
}
