// A distant span may be much narrower than a single pixel. Drawing just the
// few samples that hit its tube turns it into a string of dashes. Use the
// existing tube draw to cover both neighbours and integrate the width at
// the pixel. The sky between two lines still shows through.
import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector4, ZeroFactor } from 'three';
import { COMMON } from './glsl.ts';
import { look } from './look.ts';

const VERT = /* glsl */`
attribute vec4 aEdge, aColor;
uniform vec4 uPort;
varying vec2 vSpan;
varying vec3 vAt, vPaint;
void main() {
  vec3 axis = normalize(mat3(modelMatrix) * aEdge.xyz);
  vec3 spoke = mat3(modelMatrix) * normalize(normal) * (-aEdge.w * 3.2767);
  float r = length(spoke);
  vec3 hub = (modelMatrix * vec4(position, 1.)).xyz - spoke;
  vec3 ray = hub - cameraPosition;
  vec3 across = cross(ray, axis);
  across /= max(1e-6, length(across));
  float pixel = 2. * length(ray) / (projectionMatrix[1][1] * max(1., uPort.w));
  // A triangular section has as little as half a radius on its narrow
  // side. Expand both sides, then shade only the part the cable covers.
  float d = dot(across, normalize(spoke)) * 2. * (r + pixel);
  vAt = hub;
  vSpan = vec2(d, r);
  vPaint = aColor.rgb;
  gl_Position = projectionMatrix * viewMatrix * vec4(hub + across * d, 1.);
}`;

const FRAG = /* glsl */`
#include <common>
${COMMON}
varying vec2 vSpan;
varying vec3 vAt, vPaint;
void main() {
  float d = abs(vSpan.x), r = vSpan.y;
  float w = max(1e-6, length(vec2(dFdx(vSpan.x), dFdy(vSpan.x))));
  float a = clamp((r + .5 * w - d) / w, 0., min(1., 2. * r / w));
  vec3 c = pow(vPaint, vec3(2.2)) * (uShade + uSunColor * .22);
  c = hazeOver(c, vAt, cameraPosition);
  gl_FragColor = vec4(grade(c, gl_FragCoord.xy) * a, a);
}`;

let material: ShaderMaterial | undefined;

export function wireMaterial(): ShaderMaterial {
  if (material) return material;
  const port = new Vector4();
  material = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    // The fourth channel holds the background's share of indirect light.
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    uniforms: { ...look, uPort: { value: port } },
  });
  material.onBeforeRender = renderer => { renderer.getCurrentViewport(port); };
  return material;
}
