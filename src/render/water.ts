// The Cut. A mirror pass is broken into strips by the ripples, the way a river
// does it, with foam where the boats have been and glitter toward the sun.
import { CustomBlending, DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, Plane, PlaneGeometry, RedFormat, ShaderMaterial, UniformsLib, UniformsUtils, Vector4, WebGLRenderTarget } from 'three';
import type { Object3D, Scene, WebGLRenderer } from 'three';
import { pool } from './around.ts';
import { CLOUDS, COMMON, LIGHT } from './glsl.ts';
import type { Bed } from './kit.ts';
import { look, LAMP_COUNT, none } from './look.ts';
import { PATCH, Waves } from './waves.ts';

export interface Wake { x: number; z: number; heading: number; speed: number; length: number }

// The chart travels in bytes. Some GPUs round a linearly filtered R8
// sample back to a byte, drawing straight steps through ankle-deep water.
// Use the same filterable half floats as the waves for the resident copy.
const DEPTH = Uint16Array.from({ length: 256 }, (_, i) => DataUtils.toHalfFloat(i / 255));

export class Water {
  readonly mesh: Mesh;
  private target: WebGLRenderTarget;
  readonly cam = new PerspectiveCamera(); /** Whether there is a mirror to look in at all. */ get mirrored() { return this.mat.uniforms.uHasMirror as { value: number }; }
  private mat: ShaderMaterial;
  private m = new Matrix4(); private plane = new Plane();
  private reflectTown = true;
  get enabled() { return this.reflectTown; }
  set enabled(on: boolean) {
    if (on === this.reflectTown) return;
    this.reflectTown = on;
    if (!on) { this.clearMirror(); this.target.dispose(); }
  }
  /** Level of the river, metres. Moves with the tide. */
  level = 0;
  hide: Object3D[] = [];

  private waves = new Waves();
  constructor(size = 640) {
    this.target = new WebGLRenderTarget(size, size, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, type: HalfFloatType, samples: 0, generateMipmaps: true });
    this.mat = new ShaderMaterial({
      lights: true,
      // It is laid over whatever is under it, and nothing of the river is ever in a corner's shade.
      transparent: true, depthWrite: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor,
      uniforms: {
        ...UniformsUtils.clone(UniformsLib.lights), ...look, uMirror: { value: none }, uMirrorMat: { value: new Matrix4() }, uHasMirror: { value: 0 },
        uWakeAt: { value: [new Vector4(0, 9999, 0, 0), new Vector4(0, 9999, 0, 0)] }, uWakeLen: { value: [10, 5] },
        uBed: { value: null as DataTexture | null }, uBedAt: { value: new Vector4(0, 0, 0, 0) }, uWaveA: { value: this.waves.maps[0].texture }, uWaveB: { value: this.waves.maps[1].texture },
        uLampAt: look.uLampAt, uLampTint: look.uLampTint,
      },
      vertexShader: /* glsl */`
        varying vec3 vAt;
        void main(){ vec4 w=modelMatrix*vec4(position,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        #include <common>
        #include <packing>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        ${COMMON}
        ${CLOUDS}
        ${LIGHT}
        uniform sampler2D uMirror, uWaveA, uWaveB; uniform mat4 uMirrorMat; uniform float uHasMirror; uniform vec4 uWakeAt[2]; uniform float uWakeLen[2]; uniform sampler2D uBed; uniform vec4 uBedAt;
        varying vec3 vAt;
        /** What the river shows of the world when it is tilted this way here. */
        vec3 shown(vec3 V,vec3 n,vec3 at,float far,float blur){
          vec3 R=reflect(V,n); R.y=abs(R.y)+.003; R=normalize(R); vec3 c=airColor(R); vec4 cl=cloudSoft(R); c=mix(c,cl.rgb,cl.a);
          if(uHasMirror>.5){ vec4 q=uMirrorMat*vec4(at+R*far,1.); vec2 uv=q.xy/q.w; vec2 e=smoothstep(vec2(0.),vec2(.03),uv)*smoothstep(vec2(0.),vec2(.03),1.-uv); vec4 m=textureLod(uMirror,clamp(uv,.002,.998),blur); c=mix(c,m.rgb/max(m.a,.004),m.a*mix(.0,1.,min(e.x,e.y))); }
          return c;
        }
        void main(){
          vec3 eye=cameraPosition, v=vAt-eye; float dist=length(v); vec3 V=v/dist; vec2 p=vAt.xz; float t=uTime*(1.-uStill*.85);
          vec2 w=normalize(uWind.xz), q=vec2(dot(p,w),dot(p,vec2(-w.y,w.x)));
          // The wind comes in patches. Between them the river is nearly glass.
          float gust=vnoise(vec2(q.x*.016-t*.035,q.y*.031))*.62+vnoise(vec2(q.x*.052-t*.06,q.y*.085)+7.)*.38, breeze=mix(.34,1.30,smoothstep(.30,.70,gust))*(1.+.9*uRain);
          vec2 bq=(p-uBedAt.xy)*uBedAt.zw; float deep=uBedAt.z>0.&&all(lessThan(abs(bq-.5),vec2(.5)))?vAt.y-(texture2D(uBed,bq).r*3.4-2.6):9., bank=deep*4.5, lee=mix(.55,1.,smoothstep(0.,22.,bank)); breeze*=lee;
          vec4 a=texture2D(uWaveA,q/${PATCH[0].size}); vec2 qb=mat2(.921,.390,-.390,.921)*q; vec4 b=texture2D(uWaveB,qb/${PATCH[1].size}); vec2 bs=vec2(dot(b.xy,vec2(.921,.390)),dot(b.xy,vec2(-.390,.921)));
          float ga=mix(.62,1.,breeze)*breeze, gb=breeze; vec2 s=a.xy*ga+bs*gb; float h=a.z*ga, rest=max(a.w-dot(a.xy,a.xy),0.)*ga*ga+max(b.w-dot(b.xy,b.xy),0.)*gb*gb+.0004;
          s=vec2(s.x*w.x-s.y*w.y,s.x*w.y+s.y*w.x);
          // Behind each hull: the wash, and the two long arms that every boat trails at the same angle, whatever its speed.
          float white=0.;
          for(int i=0;i<2;i++){
            vec4 k=uWakeAt[i]; vec2 r=p-k.xy, dir=vec2(cos(k.z),sin(k.z)), out_=vec2(-dir.y,dir.x); float along=dot(r,dir), side=dot(r,out_), L=uWakeLen[i], sp=k.w;
            if(abs(along)>170.||abs(side)>70.) continue;
            float back=-(along-L*.40), aft=-(along+L*.42), lace=vnoise(p*2.1+vec2(0.,t*.3))*.55+vnoise(p*6.3)*.45;
            if(back>0.&&sp>.02){
              float sgn=sign(side), arm=abs(side)-L*.13-back*.354, wide=.7+back*.055, env=exp(-arm*arm/(wide*wide))*exp(-back/(26.+70.*sp))*smoothstep(0.,2.,back); vec2 go=normalize(dir*.574+out_*sgn*-.819); float ph=dot(r,go)*(2.9/(.5+1.6*sp)); float am=.30*sp*env*cos(ph+arm*.8); s+=go*am;
              float inn=smoothstep(back*.354+L*.13,back*.2,abs(side))*exp(-back/(34.+50.*sp)); s+=dir*inn*.055*sp*cos(back*(.72/(.25+sp*sp)));
              s+=(vec2(vnoise(p*1.7+t*.5),vnoise(p*1.7+9.-t*.4))-.5)*.5*sp*exp(-abs(side)/(L*.10+back*.03))*exp(-max(aft,0.)/40.)*smoothstep(-1.,1.,aft);
            }
            float churn=exp(-abs(side)/(L*.075+max(aft,0.)*.030))*smoothstep(-1.2,1.2,aft)*exp(-max(aft,0.)/(10.+38.*sp)), vee=exp(-abs(abs(side)-L*.14-max(back,0.)*.20)*1.5)*smoothstep(-.4,1.,back)*exp(-max(back,0.)/(7.+18.*sp)), skirt=exp(-max(abs(side)-L*.155,0.)*3.4)*(1.-smoothstep(L*.46,L*.52,abs(along)));
            float f=(churn*1.2+vee*.75)*sp+skirt*(.06+.22*sp); white=max(white,smoothstep(.40,.88,lace*.82+f*.72)*clamp(f*1.7,0.,1.));
          }
          if(uRain>.01){ for(int i=0;i<2;i++){ vec2 g=p*(i==0?2.3:3.7)+float(i)*13.7, c=floor(g), f=fract(g)-.5; float r=hash12(c), a1=fract(t*(.9+.3*float(i))+r); f-=(vec2(hash12(c+floor(t*(.9+.3*float(i))+r)),hash12(c+3.3+floor(t*(.9+.3*float(i))+r)))-.5)*.5; float l=length(f), ring=sin((l-a1*.42)*62.)*exp(-pow((l-a1*.42)*17.,2.))*(1.-a1); s+=f/max(l,.02)*ring*.55*uRain/(1.+dist*.09); } rest+=.010*uRain; }
          vec3 n=normalize(vec3(-s.x,1.,-s.y)); float cosv=max(-V.y,.0015), nv=max(dot(n,-V),.02), sig=sqrt(rest);
          // Seen low across the river, the waves that face you hide the ones that don't.
          n=normalize(n+vec3(-V.x,0.,-V.z)*sig*(1.-smoothstep(0.,.45,cosv))*.85);
          float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5)); F=clamp(F,.02,1.);
          float far=4.+dist*.16+34.*smoothstep(20.,260.,dist), blur=clamp(log2(1.+sig*46.)*.9,0.,3.6); vec3 lean=vec3(V.x,0.,V.z)/max(length(V.xz),.05)*sig*.85;
          vec3 mirror=shown(V,n,vAt,far,blur)*.46+shown(V,normalize(n+lean),vAt,far,blur)*.27+shown(V,normalize(n-lean),vAt,far,blur)*.27;
          // Down into it. River water here is the color of strong tea with a little green in it, and you can see about as far as your elbow.
          float shade=castShade(vAt,vec3(0.,1.,0.)); vec3 day=uSunColor*shade*max(uSun.y,0.)*(1.-.45*pow(1.-max(uSun.y,0.),3.))+skyLight(vec3(0.,1.,0.));
          float silt=vnoise(p*.021+3.)*.6+vnoise(p*.083)*.4, shoal=1.-smoothstep(-1.,16.,bank); vec3 stain=mix(vec3(.0165,.0215,.0120),vec3(.040,.036,.020),clamp(silt*.55+shoal*.75,0.,1.));
          vec3 body=day*stain; vec2 to=normalize(uSun.xz+1e-5); float toward=max(dot(normalize(V.xz+1e-5),to),0.);
          body+=uSunColor*shade*vec3(.010,.013,.0045)*pow(toward,3.)*smoothstep(-.01,.055,h)*smoothstep(.02,.25,uSun.y+.12);
          vec3 c=body*(1.-F)+mirror*F;
          // The sun, once for every little wave that happens to be facing right.
          { vec3 H=normalize(uSun-V); float hy=max(H.y,.05); vec2 k=-H.xz/hy+s*0.; vec2 dk=k+s; float m2=max(rest*2.1,.0011), D=exp(-dot(dk,dk)/m2)/(3.14159*m2*hy*hy*hy*hy); float vh=max(dot(-V,H),0.), Fs=.02+.98*pow(1.-vh,5.); c+=uSunColor*shade*3.14159*Fs*min(D,2600.)/max(4.*(cosv+.045),.05)*uDisc; if(uDisc<.5) c+=uSunColor*3.14159*Fs*min(D,900.)/max(4.*(cosv+.05),.05); }
          for(int i=0;i<${LAMP_COUNT};i++){ vec3 l=uLampAt[i].xyz-vAt; float R=uLampAt[i].w*2.6, d2=dot(l,l); if(d2>R*R) continue; vec3 L=l/sqrt(d2), H=normalize(L-V); float hy=max(H.y,.05); vec2 dk=-H.xz/hy+s; float m2=max(rest*2.1,.0011)+.02/(1.+d2); float D=exp(-dot(dk,dk)/m2)/(3.14159*m2*hy*hy*hy*hy); c+=uLampTint[i]*reachOf(d2,R)*3.14159*(.02+.98*pow(1.-max(dot(-V,H),0.),5.))*min(D,300.)/max(4.*(cosv+.05),.05); }
          c=mix(c,(uSunColor*shade*max(uSun.y+.05,0.)*.9+skyLight(vec3(0.,1.,0.)))*.62,white*.80);
          // Where it laps at the bank it is thin, and has bubbles in it.
          float edge=bank+(vnoise(p*vec2(.9,.55)+t*.11)-.5)*.5+.10*sin(p.y*.21+t*.55), thin=smoothstep(-.35,1.1,edge), lap=smoothstep(.55,.0,abs(edge-.12))*smoothstep(.42,.72,vnoise(p*vec2(3.1,2.2)+t*.2)*.6+vnoise(p*8.7)*.4); c=mix(c,(uSunColor*shade*max(uSun.y+.05,0.)+skyLight(vec3(0.,1.,0.)))*.40,lap*.35);
          float whole=clamp(max(max(thin,F),max(white,lap*.5)),0.,1.);
          vec4 hz=hazeAt(vAt,eye); c=mix(c,hz.rgb,hz.a); whole=max(whole,hz.a);
          gl_FragColor=vec4(grade(c,gl_FragCoord.xy)*whole,whole);
        }`,
    });
    this.mesh = new Mesh(new PlaneGeometry(2600, 2600, 1, 1).rotateX(-Math.PI / 2), this.mat);
    this.mesh.name = 'water'; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = -1;
  }

  /** What the ground does under it. */
  bed(b: Bed) {
    const u = this.mat.uniforms;
    let t = u.uBed.value as DataTexture | null;
    if (!t || t.image.width !== b.w || t.image.height !== b.h) {
      t?.dispose();
      t = new DataTexture(new Uint16Array(b.w * b.h), b.w, b.h, RedFormat, HalfFloatType);
      t.minFilter = t.magFilter = LinearFilter; t.unpackAlignment = 1; u.uBed.value = t;
    }
    const data = t.image.data as Uint16Array;
    for (let i = 0; i < data.length; i++) data[i] = DEPTH[b.data[i]];
    t.needsUpdate = true;
    (u.uBedAt.value as Vector4).set(b.x0 - b.size / 2, b.z0 - b.size / 2, 1 / (b.w * b.size), 1 / (b.h * b.size));
  }
  /** The street borrows the river's reflection. Neither can use a picture
   * taken before a resize, a lost context or a switch to sky alone. */
  private clearMirror() {
    this.mirrored.value = 0;
    this.mat.uniforms.uMirror.value = none;
    pool.uPoolAt.value.y = 0;
    pool.uPool.value = none;
  }
  again() { this.clearMirror(); this.waves.again(); }
  resize(size: number) {
    if (this.target.width === size) return;
    this.clearMirror();
    this.target.setSize(size, size);
  }
  setWake(slot: 0 | 1, w: Wake | null) {
    const v = (this.mat.uniforms.uWakeAt.value as Vector4[])[slot];
    if (w) { v.set(w.x, w.z, w.heading, w.speed); (this.mat.uniforms.uWakeLen.value as number[])[slot] = w.length; } else v.set(0, 9999, 0, 0);
  }

  /** Move the waves on. */
  tick(renderer: WebGLRenderer) { this.waves.draw(renderer, look.uTime.value * (1 - look.uStill.value * .85)); }
  /** Draw the mirrored town. Call before the main pass. `flood` is how high water stands in the street, if it does: then the glass is held there, and the river makes do with it. */
  reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, flood: number | null = null) {
    const at = flood ?? this.level;
    this.mesh.position.y = this.level;
    this.clearMirror();
    if (!this.enabled || camera.position.y <= at) return;
    const c = this.cam;
    // Reflect the camera about y = level by composing a flip into its matrix.
    const flip = this.m.set(1, 0, 0, 0, 0, -1, 0, 2 * at, 0, 0, 1, 0, 0, 0, 0, 1);
    c.projectionMatrix.copy(camera.projectionMatrix);
    c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false;
    // An odd number of mirrors turns every triangle inside out. Flip x in clip space to put them right.
    c.matrixWorld.multiplyMatrices(flip, camera.matrixWorld);
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    // The river fades into sky over the last 3% of the mirror (5% on
    // flooded streets). Keep that fade beyond the frame, with a little
    // room for ripples. The projected lookup and oblique clip below must
    // use the very same wider view. Keep the render target at tier size.
    const px = c.projectionMatrix.elements, span = flood === null ? .92 : .88;
    for (let i = 0; i < 16; i += 4) {
      px[i] *= -span;
      px[i + 1] *= span;
    }
    const bias = MIRROR_BIAS;
    (this.mat.uniforms.uMirrorMat.value as Matrix4).copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // Nothing from under the water may show in it: tip the near side of the view until it lies along the surface. (Lengyel's way. A discard in every shader would cost phones their early depth test.)
    const w = this.plane.setComponents(0, 1, 0, (flood === null ? .02 : -.03) - at).applyMatrix4(c.matrixWorldInverse), n = w.normal, sx = (Math.sign(n.x / px[0]) + px[8]) / px[0], sy = (Math.sign(n.y / px[5]) + px[9]) / px[5], k = 2 / (n.x * sx + n.y * sy - n.z + w.constant * (1 + px[10]) / px[14]);
    px[2] = n.x * k; px[6] = n.y * k; px[10] = n.z * k + 1; px[14] = w.constant * k; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();

    const seen = this.mesh.visible, states = this.hide.map(o => o.visible);
    this.mesh.visible = false; for (const o of this.hide) o.visible = false;
    const sky = scene.getObjectByName('sky'), skySeen = sky?.visible ?? false; if (sky) sky.visible = false;
    const old = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(old);
    this.mat.uniforms.uMirror.value = this.target.texture; this.mirrored.value = 1;
    pool.uPool.value = this.target.texture; pool.uPoolMat.value.copy(this.mat.uniforms.uMirrorMat.value as Matrix4); pool.uPoolAt.value.set(at, flood === null ? 0 : 1, 0, 0);
    this.mesh.visible = seen; this.hide.forEach((o, i) => { o.visible = states[i]; }); if (sky) sky.visible = skySeen;
  }
  dispose() { this.clearMirror(); this.waves.dispose(); this.target.dispose(); (this.mat.uniforms.uBed.value as DataTexture | null)?.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}
const MIRROR_BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
