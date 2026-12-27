// Light for faces. Whoever films somebody in front of a window has a white card
// held up beside the camera, and that is all this is. Once a picture it looks up
// how much light there is on the side of each face that can be seen, how much
// goes past it on every side, and what the eye has got used to; if the face
// would come out too dark, the card gives back some of what goes past. Never
// more than that, so a face at night is still a face at night, and it comes from
// beside the camera and above it, from the side that is the brighter one already,
// so nobody looks lit. It is done with the town's own light and the sun's own
// shadows, as one row of dots, one for everybody.
import { DataTexture, FloatType, HalfFloatType, Matrix4, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type DirectionalLight, type PerspectiveCamera, type Texture, type WebGLRenderer } from 'three';
import { around } from '../around.ts';
import { bounced } from '../bounce/bounce.ts';
import { CLOUDS, COMMON, LIGHT } from '../glsl.ts';
import { LAMP_COUNT, look } from '../look.ts';
import { USED_TO, type Seen } from '../post.ts';
import { B } from './bones.ts';
import { card, eyes, SITTERS, sitters, type Sitter } from './card.ts';

const SUNS = 3, FRAG = /* glsl */`
#define USE_SHADOWMAP
struct DirectionalLightShadow { float shadowBias; float shadowNormalBias; vec2 shadowMapSize; };
uniform DirectionalLightShadow directionalLightShadows[${SUNS}]; uniform highp sampler2DShadow directionalShadowMap[${SUNS}]; const bool receiveShadow=true;
${COMMON}
${CLOUDS}
${LIGHT.replaceAll('NUM_DIR_LIGHT_SHADOWS', String(SUNS))}
${USED_TO}
uniform vec4 uFaces[${SITTERS}], uWays[${SITTERS}]; uniform vec3 uFrom; uniform mat4 uThrough; uniform highp sampler2D uWas; uniform sampler2D uEye, uWide; uniform float uEase, uCave;
void main(){
  int i=int(gl_FragCoord.x); bool where_=gl_FragCoord.y>1.; vec4 F=uFaces[i],W=uWays[i],was=texelFetch(uWas,ivec2(gl_FragCoord.xy),0); float much=abs(W.w); if(much<.002){ gl_FragColor=where_?was:vec4(0.); return; }
  // Straight on, and a cheek to either side.
  vec3 at=F.xyz,up=vec3(0.,1.,0.),C=normalize(uFrom-at),R=normalize(cross(up,C)+vec3(1e-4,0.,0.)),n0=normalize(C+up*.10),n1=normalize(C*.6+R*.8),n2=normalize(C*.6-R*.8);
  airAt(at,n0,0.); float open=mix(mix(.10,1.,F.w),1.,airKnown); vec3 a=page(n0)*open,b=page(n1)*open,c=page(n2)*open,past=(page(C)+page(-C)+page(R)+page(-R)+page(up))*open*.2;
  vec3 sun=uSunColor*smoothstep(-.03,.045,uSun.y); sun*=(castShade(at+R*.05,n0)+castShade(at-R*.05,n0)+castShade(at+up*.06,n0))/3.; a+=sun*max(dot(n0,uSun),0.); b+=sun*max(dot(n1,uSun),0.); c+=sun*max(dot(n2,uSun),0.); past+=sun*.5;
  for(int k=0;k<${LAMP_COUNT};k++){ if(abs(uLampRoom[k]-airRoom)>.5) continue; vec3 l=uLampAt[k].xyz-at; float r=uLampAt[k].w,d2=dot(l,l); if(d2>=r*r) continue; vec3 L=l/sqrt(max(d2,1e-4)),e=uLampTint[k]*reachOf(d2,r); a+=e*clamp((dot(n0,L)+.25)/1.25,0.,1.); b+=e*clamp((dot(n1,L)+.25)/1.25,0.,1.); c+=e*clamp((dot(n2,L)+.25)/1.25,0.,1.); past+=e*.6; }
  vec3 have=(a*1.2+b+c)/3.2; float got=light_(have),round_=light_(past),day=day_();
  if(where_){ float side=clamp((light_(b)-light_(c))/max(light_(b)+light_(c),1e-5)*3.,-1.,1.); side+=(side<0.?-1.:1.)*.35*(1.-abs(side)); vec4 now=vec4(normalize(C*1.15+up*.55+R*side*.85),at.y); gl_FragColor=mix(was,now,W.w<0.?1.:uEase); return; }
  // What a gray card there has to give off to come out as it should on the print: nearly as it is by day, a good stop under by lamplight.
  vec4 q=uThrough*vec4(at,1.); vec2 uv=clamp(q.xy/max(q.w,1e-3)*.5+.5,0.,1.); float lit=texelFetch(uEye,ivec2(0),0).r, wide=log2(light_(textureLod(uWide,uv,0.).rgb)+1e-4)-lit;
  float want=mix(.105,.170,day)/(.18*uExposure*opened_(lit,uCave)*lifted_(wide,uCave)), add=min(max(want-got,0.),.9*got+.5*round_)*much;
  vec3 hue=mix(vec3(1.),(have+past)/max(light_(have+past),1e-5),.55); gl_FragColor=mix(was,vec4(hue*add,1.),W.w<0.?1.:uEase);
}`;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, FAR = new Matrix4().makeTranslation(9, 9, 9).multiply(new Matrix4().makeScale(0, 0, 0));
export class Meter {
  private to: [WebGLRenderTarget, WebGLRenderTarget]; private m: ShaderMaterial; private scene = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private slots: (Sitter | null)[] = Array.from({ length: SITTERS }, () => null); private face = new Vector3();
  constructor() {
    const target = () => new WebGLRenderTarget(SITTERS, 2, { type: HalfFloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false, generateMipmaps: false }), v = () => Array.from({ length: SITTERS }, () => new Vector4()); this.to = [target(), target()];
    const none = new DataTexture(new Float32Array(4), 1, 1, RGBAFormat, FloatType); none.needsUpdate = true;
    this.m = new ShaderMaterial({ vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FRAG, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: { ...look, ...bounced, ...around,
      directionalLightShadows: { value: Array.from({ length: SUNS }, () => ({ shadowBias: 0, shadowNormalBias: 0, shadowMapSize: new Vector2(1, 1) })) }, directionalShadowMap: { value: Array.from({ length: SUNS }, () => null) }, directionalShadowMatrix: { value: Array.from({ length: SUNS }, () => FAR.clone()) },
      uFaces: { value: v() }, uWays: { value: v() }, uFrom: { value: new Vector3() }, uThrough: { value: new Matrix4() }, uWas: { value: none }, uEye: { value: none }, uWide: { value: none }, uEase: { value: 1 }, uCave: { value: 0 }, uShut: { value: 0 }, uHush: { value: 0 } } });
    const q = new Mesh(new PlaneGeometry(2, 2), this.m); q.frustumCulled = false; this.scene.add(q);
  }
  /** Where somebody's eyes are, near enough, whatever their head is doing. */
  private eyesOf(s: Sitter): Vector3 { const M = s.joints.boneMatrices!, m = B.head * 16, [a, b] = s.mine.uBall.value, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2 - .035, z = (a.z + b.z) / 2 + .03; return this.face.set(M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12], M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13], M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]).applyMatrix4(s.mesh.matrixWorld); }
  /** Just before the picture is made. `eye` and `wide` are what the last one came to, `cut` is true when there was no last one worth the name. */
  read(r: WebGLRenderer, camera: PerspectiveCamera, suns: readonly DirectionalLight[], seen: Seen, dt: number): void {
    const u = this.m.uniforms, faces = u.uFaces.value as Vector4[], ways = u.uWays.value as Vector4[], from = u.uFrom.value as Vector3; eyes.camera = camera; eyes.now++; from.setFromMatrixPosition(camera.matrixWorld); const lens = Math.tan(camera.fov * Math.PI / 360) / .488;
    const near: { s: Sitter; d: number }[] = []; for (const s of sitters) if (s.seen >= eyes.now - 2) { const d = this.eyesOf(s).distanceTo(from) * lens; if (d < 22) near.push({ s, d }); } near.sort((a, b) => a.d - b.d); near.length = Math.min(near.length, SITTERS);
    const keep = new Set(near.map(n => n.s)); this.slots.forEach((s, i) => { if (s && !keep.has(s)) { s.mine.uSlot.value = -1; this.slots[i] = null; } }); if (!near.length) return;
    for (const w of ways) w.w = 0;
    for (const { s, d } of near) {
      let i = this.slots.indexOf(s), fresh = seen.cut; if (i < 0) { i = this.slots.indexOf(null); this.slots[i] = s; s.mine.uSlot.value = i; fresh = true; }
      const at = this.eyesOf(s), k = s.mine.uSkull.value.elements, x = from.x - at.x, y = from.y - at.y, z = from.z - at.z, l = Math.hypot(x, y, z) || 1, toward = (k[6] * x + k[7] * y + k[8] * z) / l, much = Math.max(.003, (1 - smooth(9, 22, d)) * smooth(-.25, .45, toward)); faces[i].set(at.x, at.y, at.z, s.mine.uIndoor.value); ways[i].set(k[6], k[7], k[8], fresh ? -much : much);
    }
    const maps = u.directionalShadowMap.value as (Texture | null)[], mats = u.directionalShadowMatrix.value as Matrix4[], of = u.directionalLightShadows.value as { shadowBias: number; shadowNormalBias: number; shadowMapSize: Vector2 }[];
    for (let i = 0; i < SUNS; i++) { const s = suns[i]?.castShadow ? suns[i].shadow : null, map = s?.map?.depthTexture ?? null; maps[i] = map; if (s && map) { mats[i].copy(s.matrix); of[i].shadowBias = s.bias; of[i].shadowNormalBias = s.normalBias; of[i].shadowMapSize.copy(s.mapSize); } else mats[i].copy(FAR); }
    (u.uThrough.value as Matrix4).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uEye.value = seen.eye; u.uWide.value = seen.wide; u.uCave.value = seen.cave; u.uHush.value = seen.hush; u.uShut.value = seen.shut; u.uEase.value = seen.cut ? 1 : 1 - Math.exp(-dt * 3); const [was, now] = this.to; u.uWas.value = was.texture;
    const auto = r.autoClear, due = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(now); r.render(this.scene, this.cam); r.autoClear = auto; r.shadowMap.needsUpdate = due; this.to = [now, was]; card.uMeter.value = now.texture;
  }
  dispose(): void { for (const t of this.to) t.dispose(); this.m.dispose(); }
}
