// Development only: takes the pictures of trees that the distance is made of.
// For every point of a tree, seen from the side with no perspective: is there
// anything, what color is it, and from which parts of the sky does light get in
// to it past all the other leaves.
import { AdditiveBlending, DoubleSide, FloatType, GLSL3, Group, HalfFloatType, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { AIRY, MATTER, NOISE } from './glsl.ts';
import { combed, type Mesh as Cut } from './kit.ts';
import { KINDS } from './land/kinds.ts';
import { matter } from './matter.ts';
import { toGeometry, TURN } from './paint.ts';

export const SIZE = 1024;
const RAYS = 160, VERT = `in vec4 aColor,aAux,aMore,aEdge; in vec2 aUv; out vec4 vPaint,vSurf,vMore; out vec2 vGrain; out vec3 vAt; ${TURN} void main(){ vPaint=aColor; vSurf=aAux*255.; vMore=aMore; vGrain=aUv; vec4 w=modelMatrix*vec4(position,1.); if(turns(aAux.x*255.,aEdge)) w.xyz=broad(w.xyz,aEdge*32.767,aMore.xz*2.-1.,mat3(modelMatrix),vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const HEAD = `in vec4 vPaint,vSurf,vMore; in vec2 vGrain; in vec3 vAt;\n#define texture2D texture\n${NOISE}${AIRY}${MATTER}\nvec4 skin(out bool leaf){ int id=int(vSurf.x+.5); vec4 k0=kind(id,0); leaf=id>=71&&(id&15)==7; vec4 A=texture(uMatA,vec3(leaf?vGrain:vGrain*k0.yz,k0.x)); if(leaf&&airy(A.a,id,vAt,vMore.y,1.)<.45) discard; return A; }\n`;
const flat = 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
function studio() {
  const film = new WebGLRenderTarget(SIZE, SIZE, { count: 2, type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false }), shade = new WebGLRenderTarget(SIZE, SIZE, { type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false }), sum = new WebGLRenderTarget(SIZE, SIZE, { type: HalfFloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false });
  const look = new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, blending: NoBlending, uniforms: { ...matter }, vertexShader: VERT, fragmentShader: `layout(location=0) out vec4 oBody; layout(location=1) out vec4 oAt; ${HEAD} void main(){ bool leaf; vec4 A=skin(leaf); vec3 body=pow(vPaint.rgb,vec3(2.2))*A.rgb*A.rgb*4.*(leaf?mix(.86,1.14,vMore.y):1.); oBody=vec4(sqrt(clamp(body,0.,1.)),1.); vec3 n=cross(dFdx(vAt),dFdy(vAt)); oAt=vec4(vAt,leaf?1.:2.5+atan(n.x,max(n.z,1e-9))/3.1416); }` });
  const deep = new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, blending: NoBlending, uniforms: { ...matter, uTo: { value: new Vector3() } }, vertexShader: VERT, fragmentShader: `out vec4 o; uniform vec3 uTo; ${HEAD} void main(){ bool leaf; skin(leaf); o=vec4(dot(vAt,uTo),0.,0.,1.); }` });
  const add = new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: AdditiveBlending, uniforms: { uAt: { value: film.textures[1] }, uShade: { value: shade.texture }, uTo: deep.uniforms.uTo, uSide: { value: new Vector3() }, uUp: { value: new Vector3() }, uMid: { value: new Vector3() }, uWide: { value: 1 } }, vertexShader: flat,
    fragmentShader: `in vec2 vUv; out vec4 o; uniform sampler2D uAt,uShade; uniform vec3 uTo,uSide,uUp,uMid; uniform float uWide; void main(){ vec4 p=texture(uAt,vUv); if(p.a<.5) discard; vec3 d=p.xyz-uMid; vec2 q=vec2(dot(d,uSide),dot(d,uUp))/uWide*.5+.5; float me=dot(p.xyz,uTo)+.16,v=0.; for(int i=0;i<4;i++){ vec2 e=(vec2(float(i&1),float(i>>1))-.5)*1.6/${SIZE}.; float s=texture(uShade,q+e).r; v+=s<-900.||me>=s?.25:0.; } if(p.a>1.5){ float a=(p.a-2.5)*3.1416; v*=step(0.,dot(vec3(sin(a),0.,cos(a)),uTo)); } o=vec4(v*uTo,v)/${RAYS}.; }` });
  add.blending = AdditiveBlending; add.premultipliedAlpha = true; add.transparent = true;
  return { film, shade, sum, look, deep, add, quad: new Mesh(new PlaneGeometry(2, 2), add) };
}
let room: ReturnType<typeof studio> | null = null;
export function portrait(r: WebGLRenderer, n: number, grow: (opt: Record<string, string | number | boolean>) => Cut): Record<'body' | 'open', Uint8Array> {
  const { film, shade, sum, look, deep, add, quad } = room ??= studio(), k = KINDS[n], tree = new Mesh(toGeometry(combed(grow(k.opt))), look), scene = new Scene(), turned = new Group(), cam = new OrthographicCamera(-k.half, k.half, k.high, 0, .1, 200), stage = new Scene();
  turned.rotation.y = (k.turn ?? 0) * Math.PI / 180; tree.frustumCulled = quad.frustumCulled = false; turned.add(tree); scene.add(turned); stage.add(quad); cam.position.set(0, 0, 100); r.autoClear = false;
  r.setRenderTarget(film); r.setClearColor(0, 0); r.clear(); r.render(scene, cam); r.setRenderTarget(sum); r.clear();
  // The sun, in a hundred places one after another. What each of them reaches is added up. Leaves are turned every way there is, but a trunk has only the side that can be seen.
  tree.material = deep; const wide = Math.hypot(k.half, k.high / 2) * 1.12, sun = new OrthographicCamera(-wide, wide, wide, -wide, .1, 400), u = add.uniforms; u.uWide.value = wide; u.uMid.value.set(0, k.high / 2, 0);
  for (let i = 0; i < RAYS; i++) {
    const y = 1 - 2 * (i + .5) / RAYS; if (y < -.12) break; const a = i * 2.39996, q = Math.sqrt(1 - y * y), to = u.uTo.value.set(Math.cos(a) * q, y, Math.sin(a) * q); sun.position.copy(u.uMid.value).addScaledVector(to, 150); sun.up.set(0, Math.abs(y) > .9 ? 0 : 1, Math.abs(y) > .9 ? 1 : 0); sun.lookAt(u.uMid.value); sun.updateMatrixWorld(); u.uSide.value.setFromMatrixColumn(sun.matrixWorld, 0); u.uUp.value.setFromMatrixColumn(sun.matrixWorld, 1);
    r.setRenderTarget(shade); r.setClearColor(0, 0); r.clear(); r.render(scene, sun); r.setRenderTarget(sum); r.render(stage, sun);
  }
  const read = (t: WebGLRenderTarget, i: number, f: (v: number, c: number) => number): Uint8Array => { const b = new Float32Array(SIZE * SIZE * 4), o = new Uint8Array(b.length); r.readRenderTargetPixels(t, 0, 0, SIZE, SIZE, b, undefined, i); for (let j = 0; j < b.length; j++) o[j] = Math.max(0, Math.min(255, Math.round(f(b[j], j & 3) * 255))); return o; };
  const plain = new WebGLRenderTarget(SIZE, SIZE, { type: FloatType, depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter }), copy = new ShaderMaterial({ glslVersion: GLSL3, depthTest: false, blending: NoBlending, uniforms: { t: { value: sum.texture } }, vertexShader: flat, fragmentShader: 'in vec2 vUv; out vec4 o; uniform sampler2D t; void main(){ o=texture(t,vUv); }' }); quad.material = copy; r.setRenderTarget(plain); r.clear(); r.render(stage, sun); quad.material = add;
  // Share of the whole round sky that gets in (never more than half: the ground is in the way), and which way most of it comes from.
  const out = { body: read(film, 0, v => v), open: read(plain, 0, (v, c) => c < 3 ? v * 1.5 + .5 : v * 1.6) }; r.setRenderTarget(null); r.autoClear = true; tree.geometry.dispose(); plain.dispose(); copy.dispose(); return out;
}
