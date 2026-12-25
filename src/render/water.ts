// The Cut. A mirror pass is broken into strips by the ripples, the way a river
// does it, with foam where the boats have been and glitter toward the sun.
import { HalfFloatType, LinearFilter, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, ShaderMaterial, Vector4, WebGLRenderTarget } from 'three';
import type { Object3D, Scene, WebGLRenderer } from 'three';
import { CLOUDS, COMMON } from './glsl.ts';
import { look } from './look.ts';
import { shared } from './paint.ts';

export interface Wake { x: number; z: number; heading: number; speed: number; length: number }

export class Water {
  readonly mesh: Mesh;
  private target: WebGLRenderTarget;
  private cam = new PerspectiveCamera();
  private mat: ShaderMaterial;
  private m = new Matrix4();
  enabled = true;
  /** Level of the river, metres. Moves with the tide. */
  level = 0;
  hide: Object3D[] = [];

  constructor(size = 640) {
    this.target = new WebGLRenderTarget(size, size, { minFilter: LinearFilter, magFilter: LinearFilter, type: HalfFloatType, samples: 0 });
    this.mat = new ShaderMaterial({
      uniforms: {
        ...look, uMirror: { value: this.target.texture }, uMirrorMat: { value: new Matrix4() }, uHasMirror: { value: 1 },
        uWakeAt: { value: [new Vector4(0, 9999, 0, 0), new Vector4(0, 9999, 0, 0)] }, uWakeLen: { value: [10, 5] },
        uShore: { value: new Vector4(-240, 214, 0, 0) },
      },
      vertexShader: /* glsl */`
        uniform mat4 uMirrorMat; varying vec3 vAt; varying vec4 vMir;
        void main(){ vec4 w=modelMatrix*vec4(position,1.); vAt=w.xyz; vMir=uMirrorMat*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        ${COMMON}
        ${CLOUDS}
        uniform sampler2D uMirror; uniform float uHasMirror; uniform vec4 uWakeAt[2]; uniform float uWakeLen[2]; uniform vec4 uShore;
        varying vec3 vAt; varying vec4 vMir;
        void main(){
          vec3 eye=cameraPosition, v=vAt-eye; float dist=length(v); vec3 V=v/dist;
          vec2 p=vAt.xz; float t=uTime*.62*(1.-uStill);
          float calm=1./(1.+dist*.0105), fine=1./(1.+dist*.045);
          vec2 w=normalize(uWind.xz);
          vec2 q=vec2(dot(p,w),dot(p,vec2(-w.y,w.x)));
          // Swell, chop and riffle. Each set is longer across the wind than along it.
          vec2 e=vec2(.35,0.);
          #define SURF(P) ( vnoise((P)*vec2(.34,.085)+vec2(-t*.55,t*.05))*1.05 + vnoise((P)*vec2(1.15,.31)+vec2(-t*.95,3.+t*.13))*.42*calm + vnoise((P)*vec2(3.6,1.35)+vec2(-t*1.7,t*.4))*.145*fine )
          float h=SURF(q), hx=SURF(q+e.xy), hy=SURF(q+e.yx);
          vec2 slopeQ=vec2(h-hx,h-hy)/e.x*(1.+.9*uRain);
          vec2 slope=vec2(slopeQ.x*w.x-slopeQ.y*w.y,slopeQ.x*w.y+slopeQ.y*w.x);
          float flat_=mix(.62,.30,smoothstep(10.,260.,dist));
          vec3 n=normalize(vec3(slope.x*flat_,1.,slope.y*flat_));
          if(uRain>.01){ vec2 c=floor(p*2.6); vec2 f=fract(p*2.6)-.5; float r=hash12(c), a=fract(uTime*1.1+r); float ring=smoothstep(.06,.0,abs(length(f)-a*.5))*(1.-a); n.xz+=normalize(f+1e-4)*ring*.32*uRain*fine; n=normalize(n); }
          vec3 R=reflect(V,n); R.y=abs(R.y)+.004;
          float cosv=clamp(-V.y,0.,1.);
          float fres=.035+.965*pow(1.-clamp(dot(-V,n),0.,1.),5.);
          fres=clamp(fres*(1.-.18*smoothstep(0.,.2,cosv)),0.,1.);
          vec3 air=airColor(R); vec4 cl=cloudSoft(normalize(vec3(R.x,R.y+.012,R.z))); { float far_=smoothstep(.05,.36,R.y); cl.a=mix(.34,cl.a,far_)*mix(.42,1.,smoothstep(6.,70.,dist)); cl.rgb=mix(mix(uCloudShade,uCloudLit,.55),cl.rgb,.35+.65*far_); }
          air=mix(air,cl.rgb,cl.a*.92);
          vec3 mirror=air;
          if(uHasMirror>.5){
            vec2 uv=vMir.xy/vMir.w;
            // Broken into strips: long vertical smears, short sideways shifts.
            vec2 shift=vec2(n.x*.055,n.z*.05+abs(n.x)*.03)*(.35+1.4*calm)*vec2(1.,2.1);
            vec4 s=texture2D(uMirror,clamp(uv+shift,vec2(.002),vec2(.998)));
            vec4 s2=texture2D(uMirror,clamp(uv+shift*1.9+vec2(0.,.012),vec2(.002),vec2(.998)));
            s=mix(s,s2,.42);
            mirror=mix(air,s.rgb,s.a);
          }
          // Down into the green. The shallows by each bank are paler.
          float bank=min(p.x-uShore.x,uShore.y-p.x);
          float shoal=1.-smoothstep(-2.,26.,bank);
          float day=dot(uSunColor,vec3(.3,.5,.2))+dot(uShade,vec3(.2,.3,.2));
          vec3 body=uSea*(.75+.6*h)+uSea*vec3(1.5,1.45,.9)*shoal*.8;
          body+=vec3(.0035,.0190,.0145)*day*(.55+.75*smoothstep(.45,1.1,h));
          float through=pow(clamp(dot(normalize(vec3(V.x,0.,V.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.,1.),3.);
          body+=vec3(.010,.052,.030)*day*through*smoothstep(.62,1.15,h);
          vec3 c=mix(body,mirror,fres*.94);
          // Sun path.
          vec3 H=normalize(uSun-V); float nh=max(dot(n,H),0.);
          float s=max(dot(R,uSun),0.);
          float path=pow(s,90.)*1.1+pow(s,900.)*7.;
          float spark=smoothstep(.62,.9,vnoise(q*vec2(6.2,2.1)+vec2(-t*3.1,t))); 
          c+=uSunColor*uDisc*path*(.30+1.5*spark*mix(1.,.4,smoothstep(60.,400.,dist)))*(1.-uRain);
          c+=uSunColor*(1.-uDisc)*pow(s,240.)*2.2*(1.-uRain);
          // Foam behind each hull.
          for(int i=0;i<2;i++){
            vec4 k=uWakeAt[i]; vec2 r=p-k.xy; vec2 dir=vec2(cos(k.z),sin(k.z)); float along=dot(r,dir), side=dot(r,vec2(-dir.y,dir.x)); float L=uWakeLen[i];
            if(abs(along)>140.||abs(side)>60.) continue;
            float back=-(along+L*.42), sp=k.w;
            float lace=vnoise(p*vec2(2.1,2.1)+vec2(0.,uTime*.3))*.6+vnoise(p*6.3)*.4;
            float churn=exp(-abs(side)/(L*.09+max(back,0.)*.04))*smoothstep(-1.5,1.5,back)*exp(-max(back,0.)/(16.+44.*sp));
            float vee=exp(-abs(abs(side)-L*.14-max(back+L*.86,0.)*.24)*1.15)*smoothstep(-L*.94,-L*.80,-along-L*.0)*exp(-max(back+L*.8,0.)/(12.+30.*sp));
            float skirt=exp(-max(abs(side)-L*.155,0.)*2.6)*(1.-smoothstep(L*.46,L*.53,abs(along)));
            float f=(churn*1.25+vee*.8)*sp+skirt*(.10+.26*sp);
            float foam=smoothstep(.36,.86,lace*.8+f*.75)*clamp(f*1.7,0.,1.);
            c=mix(c,(uShade*.75+uSunColor*.24*max(uSun.y+.2,.0)+uSunside*.12)*(.62+.5*lace),foam*.82);
          }
          // A thin restless line where the river meets the wall.
          float lap=smoothstep(2.4,.0,abs(bank-1.0-.6*sin(p.y*.31+t)))*smoothstep(.45,.8,vnoise(p*vec2(1.2,.9)+t*.4)); c+=(uShade*.35+uSunside*.12)*lap*.32;
          c=hazeOver(c,vAt,eye);
          gl_FragColor=vec4(grade(c,gl_FragCoord.xy),1.);
        }`,
    });
    this.mesh = new Mesh(new PlaneGeometry(2600, 2600, 1, 1).rotateX(-Math.PI / 2), this.mat);
    this.mesh.name = 'water'; this.mesh.frustumCulled = false; this.mesh.receiveShadow = false;
  }

  resize(size: number) { this.target.setSize(size, size); }
  setWake(slot: 0 | 1, w: Wake | null) {
    const v = (this.mat.uniforms.uWakeAt.value as Vector4[])[slot];
    if (w) { v.set(w.x, w.z, w.heading, w.speed); (this.mat.uniforms.uWakeLen.value as number[])[slot] = w.length; } else v.set(0, 9999, 0, 0);
  }

  /** Draw the mirrored town. Call before the main pass. */
  reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    this.mesh.position.y = this.level;
    this.mat.uniforms.uHasMirror.value = this.enabled ? 1 : 0;
    if (!this.enabled || camera.position.y < this.level) return;
    const c = this.cam;
    // Reflect the camera about y = level by composing a flip into its matrix.
    const flip = this.m.set(1, 0, 0, 0, 0, -1, 0, 2 * this.level, 0, 0, 1, 0, 0, 0, 0, 1);
    c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false;
    // An odd number of mirrors turns every triangle inside out. Flip x in clip space to put them right.
    c.matrixWorld.multiplyMatrices(flip, camera.matrixWorld);
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    const px = c.projectionMatrix.elements; for (const i of [0, 4, 8, 12]) px[i] *= -1;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const bias = MIRROR_BIAS;
    (this.mat.uniforms.uMirrorMat.value as Matrix4).copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);

    const seen = this.mesh.visible, states = this.hide.map(o => o.visible);
    this.mesh.visible = false; for (const o of this.hide) o.visible = false;
    const sky = scene.getObjectByName('sky'), skySeen = sky?.visible ?? false; if (sky) sky.visible = false;
    shared.uClipY.value = this.level - 0.02;
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    const old = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto;
    shared.uClipY.value = -100;
    this.mesh.visible = seen; this.hide.forEach((o, i) => { o.visible = states[i]; }); if (sky) sky.visible = skySeen;
  }
  dispose() { this.target.dispose(); this.mat.dispose(); this.mesh.geometry.dispose(); }
}
const MIRROR_BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
