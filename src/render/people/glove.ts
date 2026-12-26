// What your own two hands are drawn with: the town's paint, a lump of clay as
// a geometry, and matrices for one arm.
import { BufferAttribute, BufferGeometry, DataTexture, FloatType, RGBAFormat, Skeleton, type ShaderMaterial } from 'three';
import { paintMaterial } from '../paint.ts';
import type { Lump } from './clay.ts';

export const geometryOf = (l: Lump): BufferGeometry => {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(l.position, 3)); g.setAttribute('normal', new BufferAttribute(l.normal, 4, true)); g.setAttribute('aColor', new BufferAttribute(l.color, 4, true)); g.setAttribute('aAux', new BufferAttribute(l.aux, 4, true)); g.setAttribute('aUv', new BufferAttribute(l.uv, 2));
  g.setAttribute('skinIndex', new BufferAttribute(l.skinIndex, 4)); g.setAttribute('skinWeight', new BufferAttribute(l.skinWeight, 4, true)); g.setIndex(new BufferAttribute(l.index, 1)); return g;
};

/** Matrices come ready made from the puppet, in the space of the root. All that is left is to hand them over once a frame. */
export class Joints extends Skeleton {
  fresh = true;
  constructor() { super(); const t = new DataTexture(new Float32Array(1024), 16, 16, RGBAFormat, FloatType); this.boneMatrices = t.image.data as unknown as Float32Array; this.boneTexture = t; for (let i = 0; i < 64; i++) this.boneMatrices.set(ONE, i * 16); t.needsUpdate = true; }
  override update(): void { if (this.fresh) { this.boneTexture!.needsUpdate = true; this.fresh = false; } }
}
const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** The town's paint, with two things only people need: they can fade out, grain by grain, and their own sleeves keep out of their eyes. */
export function skinMaterial(indoor = 1): ShaderMaterial {
  const m = paintMaterial({ indoor }); m.uniforms.uGone = { value: 0 }; m.uniforms.uShy = { value: 0 };
  m.fragmentShader = m.fragmentShader.replace('/*first*/', 'float gone=uGone; if(uShy>0.) gone=max(gone,1.-smoothstep(uShy*.62,uShy,distance(vAt,cameraPosition)));\n  if(gone>.004&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<gone) discard;').replace('uniform float uIndoor,', 'uniform float uGone,uShy; uniform float uIndoor,'); return m;
}
