// Contact in the existing half-resolution ambient-occlusion buffer. Rebuild
// the visible surface from depth and measure its distance to the moving sole.
// There is no decal on the dock to trail a foot, bridge a gap or darken the
// river through a plank. The low tier does not allocate a new render pass.
import { CustomBlending, DstAlphaFactor, DstColorFactor, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, Vector4, ZeroFactor, type PerspectiveCamera, type Texture, type WebGLRenderer } from 'three';
import type { Figure } from './people/types.ts';

const LIMIT = 48;
const vertexShader = /* glsl */`
attribute vec4 aHeel, aToe;
varying vec3 vHeel, vStep;
varying float vPower, vScale;
void main(){
  vHeel = aHeel.xyz;
  vStep = aToe.xyz - vHeel;
  vScale = aHeel.w;
  vPower = aToe.w;
  vec3 mid = vHeel + vStep * .5;
  float radius = .24 * vScale + length(vStep) * .5;
  // Expand in the image plane. Account for the near edge of the volume
  // when looking sideways across a large field of view.
  vec2 reach = radius * (1. + abs(mid.xy) / max(.02, -mid.z));
  reach *= max(1., -mid.z / max(.02, -mid.z - radius));
  gl_Position = projectionMatrix * vec4(mid.xy + position.xy * reach, mid.z, 1.);
}`;
const fragmentShader = /* glsl */`
uniform highp sampler2D uDepth;
uniform vec2 uSize;
uniform vec4 uProj;
varying vec3 vHeel, vStep;
varying float vPower, vScale;
void main(){
  vec2 uv = gl_FragCoord.xy / uSize;
  float z = uProj.x / (textureLod(uDepth, uv, 0.).r * 2. - 1. + uProj.y);
  vec3 rel = vec3((uv * 2. - 1.) * uProj.zw, -1.) * z - vHeel;
  float t = clamp(dot(rel, vStep) / max(dot(vStep, vStep), 1.e-7), 0., 1.);
  vec3 d = (rel - t * vStep) / vScale;
  float r = dot(d,d);
  // Almost black where the foot rests, soft at the edge. Keep the ankle
  // itself clear. The existing red channel is the sky fraction. Green
  // and blue hold packed view depth. Alpha is the contact of a foot with
  // the surface below, even where the sky contributes little light.
  float along = dot(d, viewMatrix[1].xyz);
  float weight = (1. - smoothstep(.006, .064, along)) * (1. - smoothstep(.025, .053, r));
  float shade = (.53 * exp(-188. * r) + .20 * exp(-47. * r)) * weight;
  gl_FragColor = vec4(1., 1., 1., 1. - vPower * shade);
}`;

const stream = () => new InstancedBufferAttribute(new Float32Array(LIMIT * 4), 4).setUsage(DynamicDrawUsage);
const sides = ['L', 'R'] as const;
type Cast = Iterable<{ fig: Pick<Figure, 'root' | 'height' | 'sole'> }>;
export class Soles {
  source?: () => Cast;
  enabled = true;
  private readonly heel = stream();
  private readonly toe = stream();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly shape = new InstancedBufferGeometry();
  private readonly color = new ShaderMaterial({
    vertexShader, fragmentShader, depthWrite: false, depthTest: false,
    transparent: true, blending: CustomBlending, blendSrc: DstColorFactor, blendDst: ZeroFactor,
    blendSrcAlpha: DstAlphaFactor, blendDstAlpha: ZeroFactor,
    uniforms: { uDepth: { value: null }, uSize: { value: new Vector2() }, uProj: { value: new Vector4() } },
  });
  private readonly mesh = new Mesh(this.shape, this.color);
  constructor() {
    this.shape.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    this.shape.setIndex([0, 1, 2, 0, 2, 3]);
    this.shape.setAttribute('aHeel', this.heel);
    this.shape.setAttribute('aToe', this.toe);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'sole contact';
  }
  collect(camera: PerspectiveCamera): number {
    const { a, b } = this, e = camera.projectionMatrix.elements, view = camera.matrixWorldInverse;
    let count = 0;
    if (!this.enabled || !this.source) return 0;
    for (const { fig } of this.source()) {
      if (!fig.sole || !fig.root.visible) continue;
      a.setFromMatrixPosition(fig.root.matrixWorld).applyMatrix4(view);
      if (a.z > 1 || a.z < -13 || Math.abs(a.x) > -a.z / e[0] + 2) continue;
      for (const side of sides) {
        const opacity = fig.sole(side, a, b);
        if (!(opacity > .001)) continue;
        a.applyMatrix4(view); b.applyMatrix4(view);
        const z = -(a.z + b.z) * .5, x = Math.abs(a.x + b.x) * .5, y = Math.abs(a.y + b.y) * .5;
        if (z <= .25 || z >= 12 || x > (z + .5) / e[0] + .5 || y > (z + .5) / e[5] + .5) continue;
        const scale = Math.min(1.25, Math.max(.45, fig.height / 1.7));
        this.heel.setXYZW(count, a.x, a.y, a.z, scale);
        this.toe.setXYZW(count, b.x, b.y, b.z, opacity * Math.min(1, (12 - z) / 4));
        if (++count === LIMIT) return count;
      }
    }
    return count;
  }
  draw(r: WebGLRenderer, camera: PerspectiveCamera, depth: Texture, width: number, height: number) {
    this.shape.instanceCount = this.collect(camera);
    if (!this.shape.instanceCount) return;
    this.heel.needsUpdate = this.toe.needsUpdate = true;
    const e = camera.projectionMatrix.elements, u = this.color.uniforms;
    u.uDepth.value = depth;
    u.uSize.value.set(width, height);
    u.uProj.value.set(e[14], e[10], 1 / e[0], 1 / e[5]);
    r.render(this.mesh, camera);
  }
  dispose() {
    this.source = undefined;
    this.shape.dispose();
    this.color.dispose();
  }
}
