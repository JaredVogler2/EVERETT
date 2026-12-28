// Weather overhead. Clouds are real volumes of drop and shadow, but nobody can
// walk round one, so they are drawn into a single wide picture of the whole
// sky, a small piece in each frame, and the sky and the river read it there.
// Where they are goes by the town's own clock: run the day backward and they
// go back too.
import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3, WebGL3DRenderTarget, WebGLRenderTarget, ClampToEdgeWrapping, type WebGLRenderer } from 'three';
import { bits } from '../core/dice.ts';
import { hour, look, none, type Weather } from './look.ts';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', SIDE = 64, COLUMNS = 16, ROWS = 4;
/** Billows, and three sizes of cells to eat away at them. Repeats every way. */
const NOISE = /* glsl */`
uniform float uZ; varying vec2 vUv;
vec3 h33(vec3 p,float n){ p=mod(p,n); uvec3 q=uvec3(ivec3(p))*uvec3(1597334673U,3812015801U,2798796415U); uint h=(q.x^q.y^q.z); q=h*uvec3(1597334673U,3812015801U,2798796415U); return vec3(q)/4294967295.; }
float cells(vec3 p,float n){ p*=n; vec3 i=floor(p),f=p-i; float d=9.; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++) for(int z=-1;z<2;z++){ vec3 g=vec3(x,y,z),r=g+h33(i+g,n)-f; d=min(d,dot(r,r)); } return 1.-min(sqrt(d),1.); }
float grad(vec3 p,float n){ p*=n; vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.); float r=0.; for(int c=0;c<8;c++){ vec3 g=vec3(float(c&1),float((c>>1)&1),float(c>>2)); vec3 w=mix(1.-u,u,g); r+=w.x*w.y*w.z*dot(h33(i+g,n)*2.-1.,f-g); } return r; }
void main(){ vec3 p=vec3(vUv,uZ); float a=0.,s=.5,n=4.; for(int i=0;i<4;i++){ a+=s*grad(p+float(i)*.17,n); s*=.5; n*=2.; } a=clamp(a*1.05+.5,0.,1.);
  float w0=cells(p,4.)*.625+cells(p,8.)*.25+cells(p,16.)*.125, w1=cells(p,8.)*.625+cells(p,16.)*.25+cells(p,32.)*.125; float billow=clamp((a-(1.-w0)*.52)/(1.-(1.-w0)*.52)*1.25,0.,1.); gl_FragColor=vec4(billow,w0,w1,a); }`;

const MARCH = /* glsl */`
precision highp sampler3D;
uniform sampler3D uNoise; uniform vec3 uTo; uniform vec2 uGo,uSeed; uniform float uCover,uLow,uTall,uHeavy,uHigh,uBars; uniform int uSteps; varying vec2 vUv;
const float R=6360000.;
float out_(float y,float h){ return -R*y+sqrt(R*R*y*y+2.*R*h+h*h); }
float re(float v,float a,float b){ return clamp((v-a)/(b-a),0.,1.); }
float cloud(vec3 p,float h,float lod,bool fine){
  vec2 g=p.xz+uGo; float wide=textureLod(uNoise,vec3(g/41000.+uSeed,.31),0.).a, local=textureLod(uNoise,vec3(g/13500.+uSeed.yx,.77),0.).a; float cover=clamp(uCover+(wide-.5)*1.5*(1.-uCover*.7)+(local-.5)*.55,0.,1.);
  float body=mix(smoothstep(0.,.10,h)*smoothstep(1.,.30,h),smoothstep(0.,.18,h)*smoothstep(1.,.62,h),uHeavy);
  vec4 n=textureLod(uNoise,vec3(g.x,p.y*1.35,g.y)/5600.,lod); float d=re(n.r*body,1.-cover,1.)*cover; if(d<=0.) return 0.;
  if(fine){ vec4 e=textureLod(uNoise,vec3(g.x,p.y*1.2,g.y)/1150.+.37,lod); float eat=mix(e.b,1.-e.b,clamp(h*3.5,0.,1.)); d=re(d,eat*mix(.42,.18,uHeavy),1.); }
  return d*mix(.7,1.4,h);
}
void main(){
  float y=vUv.y*vUv.y, a=(vUv.x-.5)*6.28318530718, c=sqrt(1.-y*y); vec3 d=vec3(cos(a)*c,y,sin(a)*c); if(y<.0004) y=d.y=.0004;
  float t0=out_(y,uLow),t1=out_(y,uLow+uTall),span=min(t1-t0,26000.),dt=span/float(uSteps); vec3 sum=vec3(0.); float T=1.,far=0.; float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float lod=clamp(log2(dt/110.)*.75,0.,3.), sy=max(uTo.y,.035);
  for(int i=0;i<uSteps;i++){
    float t=t0+(float(i)+jit)*dt; vec3 p=d*t; float up=p.y+dot(p.xz,p.xz)/(2.*R), h=(up-uLow)/uTall; if(h<0.||h>1.) continue; vec3 q=vec3(p.x,up,p.z);
    float n=cloud(q,h,lod,true); if(n<=.003) continue;
    float tau=0.,at=0.,st=55.; for(int j=0;j<6;j++){ at+=st*.5; vec3 l=q+vec3(uTo.x,sy,uTo.z)*at; float hl=(l.y-uLow)/uTall; if(hl<1.&&hl>0.) tau+=cloud(l,hl,min(lod+float(j)*.35,3.),j<3)*st; at+=st*.5; st*=1.75; }
    float k=mix(.030,.042,uHeavy); tau*=k; float e=exp(-n*k*dt*1.0), sun=(exp(-tau)+.52*exp(-tau*.34)+.27*exp(-tau*.11))/1.79; sun*=1.-.45*exp(-n*k*dt*2.-tau*2.);
    float sky=mix(.34,1.,smoothstep(0.,.85,h))*mix(1.,.62,n); float w=T*(1.-e); sum+=vec3(sun,sky,0.)*w; far+=w*t*.001; T*=e; if(T<.012){ T=0.; break; }
  }
  // Ice, much higher: thin veils with a grain in them, and sometimes bars. Most days you would not remark on it.
  if(uHigh>.001){
    float t=out_(y,8200.); vec2 g=d.xz*t+uGo*2.3; vec2 r=vec2(g.x*.94+g.y*.34,-g.x*.34+g.y*.94); float bend=textureLod(uNoise,vec3(r/118000.+uSeed,.15),0.).a, curl=textureLod(uNoise,vec3(r/37000.+uSeed.yx,.62),0.).a; r.y+=(bend-.5)*21000.+(curl-.5)*4200.; r.x+=(curl-.5)*5200.;
    float lodh=clamp(log2(t/16000.)+.4,0.,3.), a1=textureLod(uNoise,vec3(r.x/52000.,r.y/19000.,.55),lodh*.5).a, f=textureLod(uNoise,vec3(r.x/24000.,r.y/6100.,.21),lodh+.4).a, f2=textureLod(uNoise,vec3(r.x/8800.+.3,r.y/2700.,.83),lodh+1.).a, bars=textureLod(uNoise,vec3(r.x/5200.,r.y/9100.,.43),lodh).g;
    float n=re(a1+.30*(uHigh-.5),.46,.92)*(re(f*.66+f2*.34,.32,.86)*.74+.26); n=mix(n,re(bars+(a1-.5)*.7,.42,.78),uBars*re(bend,.45,.62)); n=clamp(n*(.20+.46*uHigh),0.,.52); float w=T*n; sum+=vec3(.86,.95,0.)*w; far+=w*t*.00055; T*=1.-n;
  }
  float A=1.-T; gl_FragColor=vec4(sum.xy,A,far);
}`;
const MIX = 'uniform sampler2D uA,uB; uniform float uK; varying vec2 vUv; void main(){ gl_FragColor=mix(texture2D(uA,vUv),texture2D(uB,vUv),uK); }';

/** Every ray starts a little further along than its neighbors, in a pattern that nine of them share out evenly. Seen together they are smooth. */
const CLEAN = `uniform sampler2D uA; varying vec2 vUv; void main(){ vec2 s=1./vec2(textureSize(uA,0)); vec4 c=vec4(0.); for(int x=-1;x<2;x++) for(int y=-1;y<2;y++) c+=texture2D(uA,vec2(vUv.x+float(x)*s.x,clamp(vUv.y+float(y)*s.y,s.y*.5,1.-s.y*.5))); gl_FragColor=mix(c/9.,texture2D(uA,vUv),.12); }`;

interface Kind { cover: number; low: number; tall: number; heavy: number; high: number; bars: number }
const KIND: Record<Weather, Kind> = {
  fair: { cover: .37, low: 1050, tall: 1300, heavy: 0, high: .55, bars: .6 }, haze: { cover: .24, low: 1300, tall: 900, heavy: 0, high: .75, bars: .2 },
  rain: { cover: .86, low: 620, tall: 1700, heavy: 1, high: 0, bars: 0 }, storm: { cover: .92, low: 480, tall: 2600, heavy: .7, high: 0, bars: 0 }, fog: { cover: .62, low: 500, tall: 700, heavy: 1, high: 0, bars: 0 },
};
/** No two days have the same sky, and a day always has its own. */
function todays(day: number, w: Weather): Kind & { seed: [number, number] } { const r = (i: number) => bits(17, day, i) / 4294967296, k = KIND[w]; return { ...k, cover: w === 'fair' ? .24 + .24 * r(0) : k.cover, high: w === 'fair' ? .25 + .7 * r(1) : k.high, bars: k.bars * r(2) * 1.4, seed: [r(3), r(4)] }; }

export class Clouds {
  private noise: WebGL3DRenderTarget | null = null; private three: WebGLRenderTarget[]; private shown: WebGLRenderTarget; private scene = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: Mesh<PlaneGeometry, ShaderMaterial>; private march: ShaderMaterial; private mixer: ShaderMaterial; private clean: ShaderMaterial; private spare: WebGLRenderTarget;
  private piece = 0; private key = ''; private minute = -1e9; private k = 1; private w = 0; private h = 0; private whole = false; private began = 0; private toward = new Vector3();
  constructor() {
    const t = (mips = false) => new WebGLRenderTarget(4, 4, { type: HalfFloatType, format: RGBAFormat, minFilter: mips ? LinearMipmapLinearFilter : LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false, generateMipmaps: mips });
    this.three = [t(), t(), t()]; this.spare = t(); this.shown = t(true); const mat = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) => new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
    this.march = mat(MARCH, { uNoise: { value: null }, uTo: { value: new Vector3() }, uGo: { value: new Vector2() }, uSeed: { value: new Vector2() }, uCover: { value: .4 }, uLow: { value: 1000 }, uTall: { value: 1300 }, uHeavy: { value: 0 }, uHigh: { value: .5 }, uBars: { value: 0 }, uSteps: { value: 34 } });
    this.clean = mat(CLEAN, { uA: { value: null } }); this.mixer = mat(MIX, { uA: { value: null }, uB: { value: null }, uK: { value: 0 } }); this.quad = new Mesh(new PlaneGeometry(2, 2), this.march); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  resize(w: number, h: number, steps: number) {
    this.march.uniforms.uSteps.value = steps;
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    // Keep showing the last complete sky while the new tier draws its tiles.
    for (const t of [...this.three, this.spare]) t.setSize(w, h);
    this.key = ''; this.whole = false;
  }
  private pass(r: WebGLRenderer, m: ShaderMaterial, to: WebGLRenderTarget | WebGL3DRenderTarget, layer = 0) { this.quad.material = m; r.setRenderTarget(to, layer); r.render(this.scene, this.cam); }
  private brew(r: WebGLRenderer) {
    const n = this.noise = new WebGL3DRenderTarget(SIDE, SIDE, SIDE, { format: RGBAFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, depthBuffer: false, generateMipmaps: false }), m = new ShaderMaterial({ vertexShader: VERT, fragmentShader: NOISE, uniforms: { uZ: { value: 0 } }, depthTest: false, depthWrite: false, blending: NoBlending });
    n.texture.wrapR = RepeatWrapping; for (let z = 0; z < SIDE; z++) { m.uniforms.uZ.value = (z + .5) / SIDE; this.pass(r, m, n, z); }
    const gl = r.getContext() as WebGL2RenderingContext, x = (r.properties.get(n.texture) as { __webglTexture?: WebGLTexture }).__webglTexture, st = r.state as unknown as { bindTexture(t: number, x: WebGLTexture | null): void; unbindTexture(): void }; if (x) { st.bindTexture(gl.TEXTURE_3D, x); gl.generateMipmap(gl.TEXTURE_3D); st.unbindTexture(); }
    m.dispose(); this.march.uniforms.uNoise.value = n.texture;
  }
  /** The volume and both panoramas were made entirely on the lost device. */
  again() {
    this.noise = null; this.march.uniforms.uNoise.value = null;
    this.key = ''; this.whole = false; this.piece = 0; this.began = 0;
    look.uClouds.value = none;
  }
  /** Still drawing the first whole sky for this hour. */
  get waiting(): boolean { return !this.whole; }
  private aim() {
    const u = this.march.uniforms, k = todays(hour.day, hour.weather), t = hour.minute * 60, wind = look.uWind.value, l = Math.hypot(wind.x, wind.z); u.uTo.value.copy(look.uDay.value); this.toward.copy(look.uDay.value); u.uGo.value.set(-wind.x / l * t * 5.5, -wind.z / l * t * 5.5); u.uSeed.value.set(...k.seed);
    u.uCover.value = k.cover; u.uLow.value = k.low; u.uTall.value = k.tall; u.uHeavy.value = k.heavy; u.uHigh.value = k.high; u.uBars.value = k.bars; this.minute = hour.minute;
  }
  /** Draw a little more of the next sky. `most` pieces of sixty-four; all of them while nobody can see. */
  tend(r: WebGLRenderer, most: number, covered = false) {
    if (!this.w) return;
    const key = `${hour.day} ${hour.weather}`, jump = key !== this.key || Math.abs(hour.minute - this.minute) > 2.5;
    // Once the new sky can light a reflection, there is no need to
    // march and blend more tiles until somebody sees the weather.
    if (covered && this.whole && !jump) return;
    const was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false; if (!this.noise) this.brew(r);
    if (jump) { this.key = key; this.whole = false; this.piece = 0; this.aim(); }
    const n = COLUMNS * ROWS; let [a, b, c] = this.three; const W = this.w / COLUMNS, H = this.h / ROWS; let left = this.whole ? 1 : most;
    while (left-- > 0) {
      // Outward from the sun, so what gets looked at first is there first.
      const i = this.piece++, x = i % COLUMNS, y = Math.floor(i / COLUMNS); c.scissorTest = true; c.scissor.set(x * W, y * H, W, H); this.pass(r, this.march, c); c.scissorTest = false;
      if (this.piece >= n) {
        this.piece = 0; this.clean.uniforms.uA.value = c.texture;
        this.pass(r, this.clean, this.spare); [c, this.spare] = [this.spare, c];
        if (!this.whole) {
          this.three = [c, a, b]; this.whole = true; this.k = 1; this.began = 0;
          this.shown.setSize(this.w, this.h);
        } else { this.three = [b, c, a]; this.k = 0; }
        this.aim(); break;
      }
    }
    if (this.whole) { this.k = Math.min(1, this.k + 1 / n); const [p, q] = this.began++ < n ? [this.three[0], this.three[0]] : [this.three[0], this.three[1]]; this.show(r, p, q, this.k); }
    r.setRenderTarget(was); r.autoClear = auto;
  }
  private show(r: WebGLRenderer, p: WebGLRenderTarget, q: WebGLRenderTarget, k: number) { const u = this.mixer.uniforms; u.uA.value = p.texture; u.uB.value = q.texture; u.uK.value = k; this.pass(r, this.mixer, this.shown); look.uClouds.value = this.shown.texture; }
  dispose() { this.noise?.dispose(); for (const t of [...this.three, this.spare, this.shown]) t.dispose(); this.march.dispose(); this.clean.dispose(); this.mixer.dispose(); this.quad.geometry.dispose(); }
}
