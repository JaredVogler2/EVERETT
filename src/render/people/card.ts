// What a coat has to know about the light that is held up for a face, and
// nothing else: where it is written down (meter.ts writes it), whose line of it
// is whose, and what it does to skin and cloth when it gets there.
import type { Camera, IUniform, Matrix3, Object3D, Texture, Vector4 } from 'three';

/** How many people can have one at a time. The nearest come first. */
export const SITTERS = 24;
/** Two rows to everybody: what falls on them, and where it comes from. */
export const card: { uMeter: IUniform<Texture | null> } = { uMeter: { value: null } };
/** Somebody who might be looked at. */
export interface Sitter {
  readonly mesh: Object3D; readonly joints: { boneMatrices: Float32Array | null };
  readonly mine: { uSlot: IUniform<number>; uSkull: IUniform<Matrix3>; uBall: IUniform<Vector4[]>; uIndoor: IUniform<number> };
  /** The last picture they were in the room for. */ seen: number;
}
export const sitters = new Set<Sitter>();
/** Whose eyes count, and how many pictures they have had. */
export const eyes: { camera: Camera | null; now: number } = { camera: null, now: 0 };

/** Nobody works this out for every point of a face. It is the same for the whole of somebody. */
export const CARD_VERT = { head: /* glsl */`
uniform highp sampler2D uMeter; uniform float uSlot; flat varying vec4 vGift, vGiver;`, main: /* glsl */`
  if(uSlot>-.5){ int me=int(uSlot+.5); vGift=texelFetch(uMeter,ivec2(me,0),0); vGiver=texelFetch(uMeter,ivec2(me,1),0); } else { vGift=vec4(0.); vGiver=vec4(0.,1.,0.,0.); }` };
export const CARD_FRAG = /* glsl */`
flat varying vec4 vGift, vGiver;
/** Cloth and hair get some as well, the less the further it is from the face. */
vec3 given_(vec3 n,float soft,float occ){ return vGift.rgb*clamp((dot(n,normalize(vGiver.xyz))+soft)/(1.+soft),0.,1.)*mix(.25,.75,smoothstep(1.25,.22,vGiver.w-vAt.y))*mix(.5,1.,occ); }
`;
