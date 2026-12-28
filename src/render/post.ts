// What a lens and a print do. The town is drawn as light into a picture that
// can hold a sun and a cellar at once; here corners are darkened, bright things
// bleed a little, the eye gets used to the dark, and it is all laid down as a
// photograph.
import { DepthTexture, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, NoBlending, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type IUniform, type PerspectiveCamera, type Texture, type WebGLRenderer } from 'three';
import { COMMON } from './glsl.ts';
import { look } from './look.ts';
import { Soles } from './soles.ts';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
/** Light was squeezed below one so that the edges of bright things could be averaged; this lets it out again. */
const OPEN = /* glsl */`vec3 opened(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.0035); }`;
const LEVELS = 6;
/** How far the eye has opened, by how bright it all is and whether it is in a room; and how much further for a corner that is darker than the rest by so many stops. */
export const USED_TO = /* glsl */`
uniform float uHush, uShut;
/* How much of a day it is. Indoors it starts as soon as there is any light in the window. By day a room is seen by daylight, and the windows may run hot. Lamplight is dimmer, but one gets used to it. Once somebody has put the lamp out it is meant to be dark. */
float day_(){ return max(smoothstep(.02,.30,uDay.y),uShut); }
float opened_(float lit,float cave){ float day=cave*day_(); return clamp(exp2((mix(-2.45,-1.45,day)-lit)*mix(.42,.74,cave)),.60,mix(1.9,mix(mix(9.,2.6,uHush),mix(9.,22.,uShut),day),cave)); }
/* It opens up a little for a dark corner without letting go of the street, and in a room it doesn't open all the way for a window. */
float lifted_(float b,float cave){ return exp2(clamp(-(b+.75)*mix(.26,.50,smoothstep(.0,.22,uDay.y))*mix(1.,.6,cave),0.,1.35)-max(0.,b-1.6)*.40*cave*uShut); }`;

/** What the last picture came to. */
export interface Seen { eye: Texture; wide: Texture; cave: number; shut: number; hush: number; /** There was no last one worth the name. */ cut: boolean }
export interface Finish { /** Corner shade: how many looks round. 0 leaves it out. */ corners: number; bloom: boolean; msaa: number; /** How much of the lost edge to put back. */ sharp: number }

export class Post {
  readonly soles = new Soles();
  readonly picture: WebGLRenderTarget; private corner: WebGLRenderTarget; private smooth: WebGLRenderTarget; private glow: WebGLRenderTarget[] = []; private eyes: [WebGLRenderTarget, WebGLRenderTarget];
  private scene = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: Mesh<PlaneGeometry, ShaderMaterial>; private r: WebGLRenderer; private first = true; private last = 0; private w = 1; private h = 1;
  private mats: Record<'corner' | 'smooth' | 'down' | 'up' | 'eye' | 'out', ShaderMaterial>; finish: Finish = { corners: 3, bloom: true, msaa: 4, sharp: .06 };
  /** What the picture needs from the camera to find its way back into the room. */
  private inv = new Matrix4();
  constructor(r: WebGLRenderer) {
    this.r = r; const half = (o = {}) => new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
    const depth = new DepthTexture(1, 1, UnsignedIntType); depth.minFilter = depth.magFilter = NearestFilter;
    this.picture = half({ depthBuffer: true, samples: 4, depthTexture: depth }); this.corner = half({ type: undefined, minFilter: NearestFilter, magFilter: NearestFilter }); this.smooth = half({ type: undefined, minFilter: NearestFilter, magFilter: NearestFilter });
    for (let i = 0; i < LEVELS; i++) this.glow.push(half()); this.eyes = [half(), half()]; for (const e of this.eyes) e.setSize(1, 1);
    const mat = (fragmentShader: string, uniforms: Record<string, IUniform>) => new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
    const v2 = () => ({ value: new Vector2() }), tex = (): { value: Texture | null } => ({ value: null });
    this.mats = {
      // How much of what is round about can be seen from here (after Jimenez and others, GTAO), at half size.
      corner: mat(/* glsl */`
        uniform highp sampler2D uDepth; uniform mat4 uInv; uniform vec2 uSize; uniform vec4 uProj; uniform float uTurn; uniform int uDirs; varying vec2 vUv;
        vec3 place(vec2 uv){ float z=textureLod(uDepth,uv,0.).r; float w=uProj.x/(z*2.-1.+uProj.y); return vec3((uv*2.-1.)*uProj.zw*w,-w); }
        void main(){
          vec3 p=place(vUv); float far=-p.z; if(far>240.){ gl_FragColor=vec4(1.,1.,1.,1.); return; }
          vec2 e=1./uSize; vec3 l=p-place(vUv-vec2(e.x,0.)), r=place(vUv+vec2(e.x,0.))-p, d=p-place(vUv-vec2(0.,e.y)), u=place(vUv+vec2(0.,e.y))-p; vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u)), V=normalize(-p);
          vec2 at=gl_FragCoord.xy; float noise=fract(52.9829189*fract(dot(at,vec2(.06711056,.00583715)))), jit=fract(noise*7.31+uTurn);
          float reach=min(.55+far*.030,3.2), px=clamp(reach/far/uProj.w*.5*uSize.y,3.,uSize.y*.22), sum=0.;
          for(int i=0;i<uDirs;i++){
            float a=(float(i)+noise)*3.14159265/float(uDirs); vec2 dir=vec2(cos(a),sin(a)); vec3 D=vec3(dir,0.), along=D-dot(D,V)*V, axis=normalize(cross(along,V)); vec3 flat_=n-axis*dot(n,axis); float len=max(length(flat_),1e-4), g=sign(dot(along,flat_))*acos(clamp(dot(flat_/len,V),-1.,1.));
            vec2 best=vec2(-1.);
            for(int s=0;s<5;s++){ float t=(float(s)+jit*.9+.12)/5.; t*=t; vec2 o=dir*max(t*px,1.+float(s))*e; vec3 q1=place(vUv+o)-p,q2=place(vUv-o)-p; float l1=length(q1),l2=length(q2);
              float k1=clamp(1.-(l1-reach*.6)/(reach*.7),0.,1.),k2=clamp(1.-(l2-reach*.6)/(reach*.7),0.,1.); best=max(best,vec2(mix(-1.,dot(q1,V)/max(l1,1e-4),k1),mix(-1.,dot(q2,V)/max(l2,1e-4),k2))); }
            vec2 h=acos(clamp(best.yx,-1.,1.)); h=vec2(g+max(-h.x-g,-1.5708),g+min(h.y-g,1.5708)); vec2 q=.25*(-cos(2.*h-g)+cos(g)+2.*h*sin(g)); sum+=len*(q.x+q.y);
          }
          float ao=clamp(sum/float(uDirs),0.,1.); ao=mix(ao,1.,smoothstep(90.,240.,far)); gl_FragColor=vec4(ao,clamp(far/250.,0.,1.),0.,1.);
        }`, { uDepth: tex(), uInv: { value: this.inv }, uSize: v2(), uProj: { value: new Vector4() }, uTurn: { value: 0 }, uDirs: { value: 3 } }),
      // Four by four, but never across an edge.
      smooth: mat(/* glsl */`
        uniform sampler2D uFrom; uniform highp sampler2D uDepth; uniform vec2 uSize; uniform vec4 uProj; varying vec2 vUv;
        float deep(vec2 uv){ return uProj.x/(textureLod(uDepth,uv,0.).r*2.-1.+uProj.y); }
        void main(){ vec2 e=1./uSize; float z=deep(vUv), sum=0., w=0.; for(int y=-2;y<3;y++) for(int x=-2;x<3;x++){ vec2 q=vUv+vec2(x,y)*e; float a=textureLod(uFrom,q,0.).r, k=exp(-abs(deep(q)-z)/(z*.018+.02))*(3.2-length(vec2(x,y))); sum+=a*k; w+=k; } float q=clamp(z/250.,0.,.9999)*255.; gl_FragColor=vec4(w>1e-4?sum/w:1.,floor(q)/255.,fract(q),1.); }`, { uFrom: tex(), uDepth: tex(), uSize: v2(), uProj: { value: new Vector4() } }),
      down: mat(/* glsl */`
        uniform sampler2D uFrom; uniform vec2 uStep; uniform float uFirst; varying vec2 vUv; ${OPEN}
        vec3 at(vec2 o){ vec3 c=texture2D(uFrom,vUv+o*uStep).rgb; return uFirst>.5?min(opened(c),vec3(42.)):c; }
        float k(vec3 c){ return uFirst>.5?1./(1.+max(c.r,max(c.g,c.b))):1.; }
        void main(){
          vec3 a=at(vec2(-2.,2.)),b=at(vec2(0.,2.)),c=at(vec2(2.,2.)),d=at(vec2(-2.,0.)),e=at(vec2(0.)),f=at(vec2(2.,0.)),g=at(vec2(-2.,-2.)),h=at(vec2(0.,-2.)),i=at(vec2(2.,-2.)),j=at(vec2(-1.,1.)),l=at(vec2(1.,1.)),m=at(vec2(-1.,-1.)),n=at(vec2(1.,-1.));
          vec3 q0=(j+l+m+n)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25; float w0=k(q0)*.5,w1=k(q1)*.125,w2=k(q2)*.125,w3=k(q3)*.125,w4=k(q4)*.125;
          gl_FragColor=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.);
        }`, { uFrom: tex(), uStep: v2(), uFirst: { value: 0 } }),
      up: mat(/* glsl */`
        uniform sampler2D uFrom, uSame; uniform vec2 uStep; uniform float uMix; varying vec2 vUv;
        void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) c+=texture2D(uFrom,vUv+vec2(x,y)*uStep).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(mix(texture2D(uSame,vUv).rgb,c/16.,uMix),1.); }`, { uFrom: tex(), uSame: tex(), uStep: v2(), uMix: { value: .6 } }),
      // How bright it is on the whole, with more said by the middle; and how long it takes to get used to it.
      eye: mat(/* glsl */`
        uniform sampler2D uFrom, uWas; uniform float uEase, uCave, uShut;
        void main(){
          float s=0.,w=0.,ls[144]; for(int y=0,i=0;y<9;y++) for(int x=0;x<16;x++,i++){ vec2 uv=(vec2(x,y)+.5)/vec2(16.,9.); float k=1.-.55*length((uv-.5)*1.6),l=log2(clamp(dot(textureLod(uFrom,uv,0.).rgb,vec3(.2126,.7152,.0722)),.0004,mix(16.,.20,uCave))); ls[i]=l; s+=k*l; w+=k; } s/=w;
          // Nobody in a room goes by the window. What is a good deal brighter than the rest hardly counts, and then less again.
          if(uCave*uShut>.01) for(int turn=0;turn<2;turn++){ float t=0.,v=0.; for(int y=0,i=0;y<9;y++) for(int x=0;x<16;x++,i++){ float k=(1.-.55*length((vec2(x,y)+.5)/vec2(16.,9.)*1.6-.8))*(1.-.92*uCave*uShut*smoothstep(.5,2.3,ls[i]-s)); t+=k*ls[i]; v+=k; } s=t/v; }
          gl_FragColor=mix(texelFetch(uWas,ivec2(0),0),vec4(s,1.,1.,1.),uEase); }`, { uFrom: tex(), uWas: tex(), uEase: { value: 1 }, uCave: { value: 0 }, uShut: { value: 0 } }),
      out: mat(/* glsl */`
        uniform vec4 uWool; uniform vec3 uWoolHue;
        ${COMMON.replace('return c*(1.-uFade);', 'return c*(1.-uFade*(1.-uWool.x));')} ${OPEN}
        uniform sampler2D uPicture, uCorner, uGlowing, uEye; uniform highp sampler2D uDepth; uniform vec4 uProj; uniform vec2 uSize; uniform float uCave; uniform vec3 uHue;
        ${USED_TO}
        // Half as many corners as pixels: take only the ones that are on the same thing.
        vec2 cornered(vec2 uv){ float z=uProj.x/(textureLod(uDepth,uv,0.).r*2.-1.+uProj.y); vec2 n=vec2(textureSize(uCorner,0)), g=uv*n-.5, i=floor(g), f=g-i; vec2 s=vec2(0.); float w=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec4 c=texelFetch(uCorner,ivec2(clamp(i+vec2(x,y),vec2(0.),n-1.)),0); float d=(c.g+c.b/255.)*250., k=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)*exp(-abs(d-z)/(z*.02+.03))+1e-5; s+=c.ra*k; w+=k; } return s/w; } uniform sampler2D uWide; uniform float uCorners, uBloom, uSharp; varying vec2 vUv;
        /** The whole picture as a piece of knitting. Rows are counted from the foot of it, and each one runs the other way from the one below. rgb is its light, a how much of the picture it is in front of. */
        vec4 knitted(vec2 px,float much,float rows){
          float wide=min(uSize.x,uSize.y)/9.5*uWool.w, tall=wide*.74; vec2 g=px-.5*uSize+wide*vec2(.21*sin(uTime*.21),.17*sin(uTime*.17+1.))*(1.-uStill); g.x+=wide*.10*sin(g.y/tall*.9+1.7);
          float u=g.x/wide, col=floor(u), x=u-col-.5, hx=abs(x), v=g.y/tall, y=v-hx*1.7, row=floor(y), fy=y-row, ex=(hx-.25)*4., ey=(fy-.5)*2., h=1.-ex*ex*.86-ey*ey*ey*ey*.80;
          float all=uSize.y/tall, n=row+ceil(all*.5)+2., up=rows*(all+5.), q=up-n, side=mod(n,2.)<1.?clamp(px.x/uSize.x,0.,1.):1.-clamp(px.x/uSize.x,0.,1.), on=step(side,q); // how far along its row the needle is
          float die=hash12(vec2(col,row)), turn=ex*1.3*sign(x)+ey*3.4, ply=.5+.5*sin(turn*5.+die*1.5), hair=vnoise3(vec3(g/wide*23.,die*9.))*.5+vnoise3(vec3(g/wide*61.,3.))*.5; vec2 lean=vec2(ex*sign(x),ey*ey*ey*.8); float lit=clamp(.62+.34*dot(lean,vec2(-.62,.70)),0.,1.3);
          vec3 c=uWoolHue*(.30+.95*ply)*(.70+.60*hair)*lit*mix(.10,1.10,smoothstep(-.18,.55,h)); c+=uWoolHue*vec3(1.,1.6,1.9)*.16*pow(max(0.,h)*hair,3.);
          // Until there is a row on top of it, a stitch is an open loop.
          float open_=1.-step(side+1.,q), a=on*mix(smoothstep(-.42,-.30,h+.10*float(q>1.6)),smoothstep(-.02,.13,h),open_);
          // And the yarn that has come out of the row still has the shape of it, for as long as nobody has pulled it straight.
          float last=floor(up), d=(mod(last,2.)<1.?clamp(px.x/uSize.x,0.,1.):1.-clamp(px.x/uSize.x,0.,1.))-(up-last); if(d>-.004&&rows>.004&&rows<.996){
            float kink=.05+.40*(1.-smoothstep(.0,.42,d)), at=6.2831853*u, y0=v+ceil(all*.5)+2.-last-.86-d*d*5.-kink*sin(at), slope=kink*6.2831853*cos(at)*tall/wide, far=abs(y0)/sqrt(1.+slope*slope)/.20; if(far<1.){ float r=sqrt(1.-far*far), tw=.5+.5*sin(u*46.+y0*9.); c=mix(c,uWoolHue*(.30+.95*tw)*(.35+.80*r)*(.70+.60*hair)*1.05,smoothstep(1.,.86,far)); a=max(a,smoothstep(1.,.90,far)); }
          }
          vec2 e=vUv-.5; c*=1.-1.5*dot(e,e); return vec4(c,max(much,a));
        }
        void main(){
          vec4 p=texture2D(uPicture,vUv); vec3 c=opened(p.rgb);
          if(uSharp>0.){ vec2 e=1./uSize; vec3 a=texture2D(uPicture,vUv+vec2(e.x,0.)).rgb,b=texture2D(uPicture,vUv-vec2(e.x,0.)).rgb,d=texture2D(uPicture,vUv+vec2(0.,e.y)).rgb,f=texture2D(uPicture,vUv-vec2(0.,e.y)).rgb; vec3 lo=min(p.rgb,min(min(a,b),min(d,f))),hi=max(p.rgb,max(max(a,b),max(d,f))); c=opened(clamp(p.rgb+(p.rgb*4.-a-b-d-f)*uSharp,lo,hi)); }
          if(uCorners>.5){
            // Both estimates use the same four depth-aware samples. A
            // shoe can block the lamplight as well as the blue of the sky.
            vec2 cover=cornered(vUv);
            float ao=cover.x, share=clamp(1.-p.a,0.,1.);
            vec3 tinted=mix(vec3(ao),vec3(1.),vec3(.10,.07,.05)*(1.-ao));
            c*=mix(vec3(1.),tinted,share*.92+.08*(1.-share))*mix(.12,1.,cover.y);
          }
          vec4 glow=texture2D(uGlowing,vUv);
          if(uCorners<.5) c*=mix(.12,1.,glow.a);
          if(uBloom>0.) c=mix(c,glow.rgb,uBloom);
          float lit=texelFetch(uEye,ivec2(0),0).r;
          // Under a lamp white paper is white, after a while. Half of the color of the light in a room is lost on whoever is in there, and more of it by day; what is left is what makes it look like lamplight.
          c/=mix(vec3(1.),pow(clamp(uHue,vec3(.12),vec3(2.4)),vec3(mix(.40,mix(.55,.82,uShut),day_()))),uCave); c*=opened_(lit,uCave);
          // What it goes by in a corner is broad and soft, so nothing gets an outline.
          c*=lifted_(log2(light_(textureLod(uWide,vUv,0.).rgb)+1e-4)-lit,uCave);
          vec2 q=vUv-.5; c*=1.-dot(q,q)*.26;
          if(uWool.x>.5){ float rows=max(uWool.z,uFade), all=uStill>.5?max(uWool.y,rows):uWool.y; if(rows>.999) c=vec3(0.); vec4 k=knitted(gl_FragCoord.xy,all,uStill>.5?0.:rows); c=mix(c,k.rgb,k.a); }
          gl_FragColor=vec4(film(c/max(uExposure,1e-4),gl_FragCoord.xy),1.);
        }`, { ...look, uPicture: tex(), uCorner: tex(), uGlowing: tex(), uWide: tex(), uEye: tex(), uDepth: tex(), uProj: { value: new Vector4() }, uSize: v2(), uCave: { value: 0 }, uShut: { value: 0 }, uHue: { value: new Vector3(1, 1, 1) }, uHush: { value: 0 }, uCorners: { value: 1 }, uBloom: { value: .05 }, uSharp: { value: .06 } }),
    };
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.mats.out); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  resize(w: number, h: number) {
    w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); if (w === this.w && h === this.h && this.picture.samples === this.finish.msaa) return; this.w = w; this.h = h;
    if (this.picture.samples !== this.finish.msaa) { this.picture.samples = this.finish.msaa; this.picture.dispose(); } this.picture.setSize(w, h); const a = Math.max(4, w >> 1), b = Math.max(4, h >> 1); this.corner.setSize(a, b); this.smooth.setSize(a, b); for (let i = 0; i < LEVELS; i++) this.glow[i].setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)); this.first = true;
  }
  private pass(m: ShaderMaterial, to: WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  /** The eye starts again somewhere else, and is used to it already. */
  cut(r = this.r) { this.r = r; this.first = true; }
  /** What the last picture came to, for whoever has to know before the next one. */
  get seen(): Seen { return { hush: this.first ? this.hush : this.mats.out.uniforms.uHush.value as number, shut: this.first ? this.shut : this.mats.out.uniforms.uShut.value as number, eye: this.eyes[0].texture, wide: this.mats.out.uniforms.uWide.value as Texture ?? this.glow[3].texture, cave: this.first ? this.cave : this.mats.out.uniforms.uCave.value as number, cut: this.first }; }
  /** 1 when the eye is in a room. It opens a good deal further in there than it ever does in the street. */
  cave = 0;
  /** 1 in a room with four walls and a window, 0 in a wheelhouse, which is mostly windows. */
  shut = 0;
  /** What color the light is in there, taking one corner with another. */
  readonly hue = new Vector3(1, 1, 1);
  /** 1 once somebody has put out a lamp here. */
  hush = 0;
  /** From light to the canvas. */
  develop(camera: PerspectiveCamera, dt: number) {
    const r = this.r, { mats: m, finish: f } = this, pic = this.picture.texture, depth = this.picture.depthTexture, auto = r.autoClear; r.autoClear = false;
    const e = camera.projectionMatrix.elements, proj = (v: Vector4) => v.set(e[14], e[10], 1 / e[0], 1 / e[5]);
    if (f.corners > 0) {
      const u = m.corner.uniforms; u.uDepth.value = depth; u.uSize.value.set(this.corner.width, this.corner.height); proj(u.uProj.value); u.uDirs.value = f.corners; this.pass(m.corner, this.corner);
      const s = m.smooth.uniforms; s.uFrom.value = this.corner.texture; s.uDepth.value = depth; s.uSize.value.set(this.corner.width, this.corner.height); proj(s.uProj.value); this.pass(m.smooth, this.smooth);
      if (depth) this.soles.draw(r, camera, depth, this.smooth.width, this.smooth.height);
    }
    const d = m.down.uniforms; for (let i = 0; i < LEVELS; i++) { const from = i ? this.glow[i - 1] : this.picture; d.uFrom.value = from.texture; d.uStep.value.set(1 / from.width, 1 / from.height); d.uFirst.value = i ? 0 : 1; this.pass(m.down, this.glow[i]); }
    const snap = this.first, [was, now] = this.eyes, y = m.eye.uniforms; y.uFrom.value = this.glow[Math.min(LEVELS - 1, 4)].texture; y.uWas.value = was.texture; y.uCave.value = this.cave; y.uShut.value = this.shut; y.uEase.value = this.first ? 1 : 1 - Math.exp(-dt * 1.5); this.pass(m.eye, now); this.eyes = [now, was]; this.first = false;
    if (f.bloom) { const u = m.up.uniforms; for (let i = LEVELS - 1; i > 0; i--) { const from = this.glow[i], to = this.glow[i - 1]; void to; u.uFrom.value = this.up(i, from).texture; u.uSame.value = this.glow[i - 1].texture; u.uStep.value.set(1 / from.width, 1 / from.height); u.uMix.value = .62; this.pass(m.up, this.room(i - 1)); } }
    // Without corner shading the same depth-tested footprints fit in
    // the unused alpha of the last half-size exposure. Both the down
    // and up passes reset it to one. Keep the light in RGB untouched.
    if (!f.corners && depth) {
      const last = f.bloom ? this.room(0) : this.glow[0];
      if (!f.bloom) r.setRenderTarget(last);
      this.soles.draw(r, camera, depth, last.width, last.height);
    }
    const o = m.out.uniforms, soon = snap ? 1 : 1 - Math.exp(-dt * 1.5); o.uHush.value += (this.hush - o.uHush.value) * soon; o.uCave.value += (this.cave - o.uCave.value) * soon; o.uShut.value += (this.shut - o.uShut.value) * soon; o.uHue.value.lerp(this.hue, snap ? 1 : 1 - Math.exp(-dt * .8)); o.uPicture.value = pic; o.uCorner.value = this.smooth.texture; o.uCorners.value = f.corners > 0 ? 1 : 0; o.uGlowing.value = f.bloom ? this.room(0).texture : this.glow[0].texture; o.uWide.value = f.bloom ? this.room(2).texture : this.glow[3].texture; o.uBloom.value = f.bloom ? .055 : 0; o.uSharp.value = f.sharp; o.uEye.value = now.texture; o.uSize.value.set(this.w, this.h); o.uDepth.value = depth; proj(o.uProj.value); this.pass(m.out, null); r.autoClear = auto;
  }
  /** Only the curtain, with whatever was there last behind it. */
  curtain() { const auto = this.r.autoClear; this.r.autoClear = false; this.mats.out.uniforms.uSize.value.set(this.w, this.h); this.pass(this.mats.out, null); this.r.autoClear = auto; }
  /** The way back up needs somewhere of its own to be drawn. */
  private rooms: WebGLRenderTarget[] = [];
  private room(i: number): WebGLRenderTarget { const g = this.glow[i]; let q = this.rooms[i]; if (!q) q = this.rooms[i] = new WebGLRenderTarget(1, 1, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, generateMipmaps: false }); q.setSize(g.width, g.height); return q; }
  private up(i: number, last: WebGLRenderTarget) { return i === LEVELS - 1 ? last : this.room(i); }
  dispose() { this.soles.dispose(); for (const t of [this.picture, this.corner, this.smooth, ...this.glow, ...this.eyes, ...this.rooms]) t?.dispose(); for (const m of Object.values(this.mats)) m.dispose(); this.quad.geometry.dispose(); }
}
