// Under the river, where it is always ten past six. Every lamp somebody has
// hung out for somebody lets a line of light down through the water. Its own
// four small shaders, sharing the evening's colours with everything above.
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, Points, Quaternion, ShaderMaterial, SphereGeometry, Vector3, Vector4 } from 'three';
import { bits } from '../core/dice.ts';
import { CLOUDS, COMMON } from './glsl.ts';
import { Table } from './desk.ts';
import type { Mesh as Cut } from './kit.ts';
import { look } from './look.ts';
import { toGeometry } from './paint.ts';

const LINES = 24, FOLLOW = 0.085;
const WATER = /* glsl */`
uniform vec4 uHang[${LINES}]; uniform vec3 uHangTint[${LINES}]; uniform vec4 uHull;
vec3 deepAir(vec3 d){
  float up=d.y; vec3 c=mix(vec3(.0007,.0036,.0055),vec3(.0019,.0132,.0158),smoothstep(-.8,.1,up)); c=mix(c,vec3(.0105,.060,.056),smoothstep(.04,1.,up));
  vec2 s=normalize(uSun.xz+1e-5); float to=dot(normalize(d.xz+1e-5),s)*.5+.5; c+=(uSunside*.026+uHigh*.018)*smoothstep(.02,.95,up)*(.35+.65*to*to); return c;
}
vec3 murk(vec3 c,vec3 at,vec3 eye){ vec3 v=at-eye; float d=length(v); return mix(c,deepAir(v/max(d,1e-3)),1.-exp(-d*${FOLLOW})); }
// The net of light that water throws on whatever is under it.
float net(vec2 p,float t){ vec2 q=p*1.45+.35*vec2(vnoise(p*.8+t*.1),vnoise(p*.8+9.)); float a=vnoise(q+vec2(t*.23,-t*.17)), b=vnoise(q*1.37+vec2(-t*.19,t*.21)+4.7); float r=1.-abs(a-b)*3.4; r=max(r,0.); return r*r*r*(.35+.9*vnoise(p*.33-t*.06)); }
`;
const T = 'float t=uTime*(1.-uStill*.94);';

/** Where a line has swung to, this far down. The same sum is done for the light and for whatever hangs in it. */
const SWAY = /* glsl */`
vec3 hang(vec4 l,float down,float t){ float a=l.w; if(a<0.){ float s=.16*sin(3.1416*clamp(down/l.z,0.,1.)); return vec3(l.x+s*sin(t*.33+a*7.),-down,l.y+s*cos(t*.26+a*11.)); } return vec3(l.x+sin(down*.42+t*.33+a)*.030*down+sin(down*.17-t*.19+a*2.3)*.034*down,-down,l.y+cos(down*.36+t*.26+a*1.7)*.028*down); }`;
const sway = (x: number, z: number, a: number, down: number, t: number, out: Vector3): Vector3 => out.set(x + Math.sin(down * .42 + t * .33 + a) * .030 * down + Math.sin(down * .17 - t * .19 + a * 2.3) * .034 * down, -down, z + Math.cos(down * .36 + t * .26 + a * 1.7) * .028 * down);

export interface Hung { name: string; piece: string; opt?: Record<string, string | number | boolean>; size: number; down: number; tilt?: [number, number, number]; tint?: number[]; spin?: number }
/** What each thing sounds like from below, and what hangs in its light. */
export const SIGNS: Record<string, Hung> = Object.fromEntries(([
  { name: 'gus', piece: 'bayKey', size: 7, down: 5.0, tint: [1.25, .82, .42] }, { name: 'dell', piece: 'spinnerDrum', size: 1.5, down: 5.3, tint: [1.3, .72, .36] }, { name: 'pim', piece: 'sign', opt: { kind: 'oar' }, size: .92, down: 4.9, tilt: [.12, 0, .34], tint: [1.05, .95, .6] }, { name: 'thea', piece: 'sign', opt: { kind: 'cup' }, size: 1, down: 5.2, tint: [1.2, .9, .58] },
  { name: 'life', piece: 'lantern', opt: { lit: false }, size: 1.9, down: 5.4, tint: [1.2, .8, .42] }, { name: 'run', piece: 'sign', opt: { kind: 'shoes' }, size: 1, down: 5.1, tint: [1.3, .74, .42] }, { name: 'wren', piece: 'heron', size: 6.4, down: 5.2, tint: [1.4, .60, .34] }, { name: 'chair', piece: 'foldingChair', size: .72, down: 5.5, tint: [.85, 1.0, .82], spin: .1 },
  { name: 'cord', piece: 'bellCord', size: 1.9, down: 3.9, tint: [1.5, .55, .30], spin: .06 }, { name: 'boots', piece: 'sign', opt: { kind: 'boots' }, size: .9, down: 5.7, tint: [.85, .95, .7] }, { name: 'timetable', piece: 'folded', size: 3.6, down: 5.6, tilt: [HALF(), 0, 0], tint: [.9, .95, .72] }, { name: 'glass', piece: 'sign', opt: { kind: 'glass' }, size: 1, down: 5.7, tint: [.75, 1.0, .9] },
  { name: 'knocker', piece: 'sign', opt: { kind: 'knocker' }, size: 1, down: 5.6, tint: [1.1, .85, .45] }, { name: 'pencil', piece: 'pencil', size: 5.5, down: 5.6, tilt: [.2, 0, 1.1], tint: [1.05, .9, .5] }, { name: 'ring', piece: 'sign', opt: { kind: 'ring' }, size: 1, down: 5.6, tint: [.95, .95, .75] },
  { name: 'beside', piece: 'sock', size: 3.1, down: 5.2, tint: [.86, .98, 1.02], spin: .16 },
  { name: 'strainer', piece: 'wateringCan', size: 7, down: 5.2, tilt: [.15, 0, -.38], tint: [.69, 1.14, .86], spin: .09 },
  // What people have dropped. All of it hangs a little lower than anything anybody meant.
  { name: 'shelf', piece: 'crate', size: .82, down: 6.3, tint: [.80, .92, .74], spin: .08 },
  { name: 'lost.count', piece: 'clipboard', size: 2.5, down: 5.4, tilt: [.12, 0, .16], tint: [.95, .98, .80] }, { name: 'lost.door', piece: 'robot', opt: { state: 'collar' }, size: 1.05, down: 5.5, tint: [1.2, .74, .42] }, { name: 'lost.hidden', piece: 'keycap', size: 1, down: 5.4, tilt: [.9, .3, .1], tint: [.78, .98, .84] },
  { name: 'lost.knees', piece: 'heron', size: 5.6, down: 5.5, tilt: [0, 0, 1.35], tint: [1.3, .66, .40] }, { name: 'lost.thousand', piece: 'cakeBox', size: 2.1, down: 5.6, tilt: [.24, 0, 0], tint: [1.2, .92, .72] }, { name: 'lost.exclusive', piece: 'folded', size: 3.4, down: 5.5, tilt: [HALF(), 0, .12], tint: [.95, .95, .74] },
  { name: 'lost.mudflat', piece: 'softSign', size: 1, down: 5.5, tilt: [.06, 0, -.10], tint: [1.05, .86, .48] }, { name: 'lost.circle', piece: 'pencil', size: 7.5, down: 5.4, tilt: [.2, 0, .9], tint: [1.05, .9, .5] }, { name: 'lost.cabinet', piece: 'blueDrawer', size: 1, down: 5.6, tilt: [.35, 0, 0], tint: [.72, .92, 1.06] },
  { name: 'lost.flat', piece: 'soonerBoard', size: 1, down: 5.5, tilt: [.05, 0, .07], tint: [1.1, .9, .52] }, { name: 'lost.lowwater', piece: 'oneShoe', size: 1, down: 5.4, tilt: [.2, 0, .25], tint: [1.22, .74, .44] }, { name: 'lost.overnight', piece: 'battery', size: 2.1, down: 5.6, tint: [.86, .96, .86] },
] as Hung[]).map(h => [h.name, h]));
function HALF() { return Math.PI / 2; }
/** Seats in the dark, nearest the middle first. Bearing from straight ahead, and how far. */
const PEOPLE: [number, number][] = [[-.30, 4.6], [.36, 4.9], [-.86, 5.2], [.92, 5.4], [0.02, 6.6], [-1.4, 5.8], [1.45, 6]], SMALL: [number, number][] = [[-.60, 3.5], [.66, 3.6], [1.18, 3.5], [-1.14, 3.6], [.14, 3.7], [-1.7, 3.6]];
const TINY = new Set(['boots', 'timetable', 'glass', 'knocker', 'pencil', 'ring']);
/** The crate hangs under the bell cord. What was in it hangs around it, some high and some low, where all of it can be read at once. The third number is how much lower than its sign says. */
const CRATE: [number, number] = [.06, 5], ROW: [number, number, number][] = [[-.22, 4.2, .3], [.31, 4.3, -.25], [-.53, 3.9, -.4], [.56, 4, .35], [.02, 5.6, -.8]];
const lost = (n?: string): boolean => !!n?.startsWith('lost.');

interface Line { x: number; z: number; /** How much lower it hangs than its sign says. */ dip?: number; long: number; phase: number; tint: Vector3; /** Now, and where it is going. */ on: number; to: number; wide: number; name?: string; obj?: Object3D; rate: number }
export class Undertow {
  readonly group = new Group(); private lines: Line[] = []; private byName = new Map<string, Line>(); private strips: Mesh; private lineAt: InstancedBufferAttribute; private hue: InstancedBufferAttribute; private hull = new Group(); private prop: Object3D | null = null; private fish: InstancedMesh | null = null; private solid: ShaderMaterial;
  private own = { uHang: { value: Array.from({ length: LINES }, () => new Vector4(0, 0, 0, 0)) }, uHangTint: { value: Array.from({ length: LINES }, () => new Vector3()) }, uHull: { value: new Vector4(0, 9999, 0, 0) } };
  private seen = 0; private time = 0; private origin = new Vector3(); private want = new Set<string>(); private signs = new Map<string, Object3D>(); private noticed: string | null = null; ready = false; still = false;
  /** Depth of the eyes, metres. */
  static readonly DEEP = 5.1;
  /** Down on the bed, for anybody who wants to know how else it could have gone. */
  readonly desk: Table; private flare = new Map<number, number>(); private looked = 0;

  constructor() {
    const uniforms = { ...look, ...this.own }; this.group.name = 'undertow'; this.group.visible = false;
    const dome = new Mesh(new SphereGeometry(70, 32, 20), new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms, vertexShader: 'varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `${COMMON}${WATER} varying vec3 vDir; void main(){ ${T} vec3 d=normalize(vDir); vec3 c=deepAir(d); float a=atan(d.x,d.z); float s=vnoise(vec2(a*7.+3.,t*.11))*vnoise(vec2(a*17.-t*.05,2.)); c+=(uSunside*.06+vec3(.004,.03,.026))*s*s*2.4*smoothstep(.07,.9,d.y); gl_FragColor=vec4(grade(c,gl_FragCoord.xy),1.); }` })); dome.renderOrder = -10; dome.frustumCulled = false; this.group.add(dome);
    // The river's skin, from the side fish see. Straight up there is a round window of evening. Outside it, only the deep looking back.
    const top = new Mesh(new PlaneGeometry(150, 150, 1, 1).rotateX(Math.PI / 2), new ShaderMaterial({ side: DoubleSide, uniforms, vertexShader: 'varying vec3 vAt; void main(){ vec4 w=modelMatrix*vec4(position,1.); vAt=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `${COMMON}${CLOUDS}${WATER} varying vec3 vAt; void main(){ ${T} vec3 eye=cameraPosition, v=vAt-eye; float dist=length(v); vec3 V=v/dist; vec2 p=vAt.xz; float calm=1./(1.+dist*.05);
        #define SURF(P) ( vnoise((P)*vec2(.42,.16)+vec2(-t*.34,t*.04))*1.05+vnoise((P)*vec2(1.3,.62)+vec2(-t*.6,3.+t*.1))*.42+vnoise((P)*vec2(3.7,2.1)+vec2(-t*1.05,t*.3))*.15*calm )
        float h=SURF(p),hx=SURF(p+vec2(.3,0.)),hy=SURF(p+vec2(0.,.3)); vec2 sl=vec2(h-hx,h-hy)/.3*.27; vec3 n=normalize(vec3(sl.x,-1.,sl.y));
        float c1=max(dot(-V,n),0.),k=1.-1.777*(1.-c1*c1); vec3 R=reflect(V,n),dark=deepAir(R); vec3 up=dark;
        if(k>0.){ vec3 q=refract(V,n,1.333); q.y=abs(q.y)+.02; q=normalize(q); vec3 a=airColor(q); vec4 cl=cloudSoft(q); a=mix(a,cl.rgb,cl.a*.85); up=mix(dark,a*vec3(.50,.78,.72)*.95,smoothstep(0.,.34,k)); }
        float edge=smoothstep(-.10,.0,k)*(1.-smoothstep(.0,.16,k)); up+=(uSunside*.10+vec3(.012,.06,.055))*edge*(.3+.9*h);
        for(int i=0;i<${LINES};i++){ vec3 l=vec3(uHang[i].xy,uHang[i].z); if(l.z<.01) continue; vec2 d=p+sl*1.5-l.xy; float r=dot(d,d); up+=uHangTint[i]*l.z*(exp(-r*5.)*1.7+exp(-r*.75)*.24+.018/(1.+r*.35))*(.55+.75*h); }
        // Her wake is white from underneath.
        { vec2 r=p-uHull.xy, dir=vec2(cos(uHull.z),sin(uHull.z)); float along=dot(r,dir),side=dot(r,vec2(-dir.y,dir.x)); float back=-(along+8.6); float lace=vnoise(p*2.2+vec2(t*.5,0.))*.6+vnoise(p*6.1-vec2(0.,t*.7))*.4; float ch=exp(-abs(side)/(.95+max(back,0.)*.055))*smoothstep(-1.4,1.,back)*exp(-max(back,0.)/22.)*uHull.w; float skirt=exp(-max(abs(side)-3.0,0.)*2.2)*(1.-smoothstep(8.6,10.2,abs(along)))*.5; float f=smoothstep(.34,.92,lace*.7+(ch+skirt)*.62)*clamp((ch+skirt)*1.5,0.,1.); up=mix(up,vec3(.16,.36,.31)+uSunside*.22,f*.72); }
        gl_FragColor=vec4(grade(murk(up,vAt,eye),gl_FragCoord.xy),1.); }` })); top.name = 'skin'; top.frustumCulled = false; this.group.add(top);
    this.solid = new ShaderMaterial({ side: DoubleSide, uniforms, vertexShader: `#include <common>\nattribute vec4 aColor,aAux; uniform float uTime,uStill; varying vec4 vPaint; varying vec3 vAt,vN; varying vec2 vSurf; void main(){ vec3 p=position,nn=normal;
      #ifdef USE_INSTANCING
        p=(instanceMatrix*vec4(p,1.)).xyz; nn=mat3(instanceMatrix)*nn;
      #endif
      vec4 w=modelMatrix*vec4(p,1.); ${T} float loose=aAux.z; if(loose>.003){ float a=sin(t*.7+w.x*.8+w.y*.9+w.z*.6)+.5*sin(t*1.3+w.y*2.1); w.xyz+=vec3(.22,.03,.12)*a*loose; } vAt=w.xyz; vN=normalize(mat3(modelMatrix)*nn); vPaint=aColor; vSurf=aAux.xy; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${COMMON}${WATER} varying vec4 vPaint; varying vec3 vAt,vN; varying vec2 vSurf; void main(){ ${T} vec3 al=pow(vPaint.rgb,vec3(2.2)),n=normalize(vN),e=cameraPosition-vAt; float dist=length(e); vec3 V=e/dist; if(!gl_FrontFacing) n=-n; float m=mod(floor(vSurf.x*255.+.5),16.);
        al*=.80+.4*vnoise3(vAt*3.1); float sink=exp(vAt.y*.085), up=n.y*.5+.5; vec3 day=mix(vec3(.010,.038,.040),vec3(.07,.25,.22)+uSunside*.16+uHigh*.12,up*up)*sink; day+=(uSunside*.30+vec3(.05,.21,.18))*net(vAt.xz+vAt.y*.3,t)*max(n.y+.12,0.)*sink*1.1;
        vec3 warm=vec3(0.); for(int i=0;i<${LINES};i++){ if(uHang[i].z<.01) continue; vec2 d=uHang[i].xy-vAt.xz; float l=length(d); if(l>5.) continue; vec3 L=vec3(d.x,.5,d.y)/max(length(vec3(d.x,.5,d.y)),.01); warm+=uHangTint[i]*uHang[i].z*exp(-l*(1.15+uHang[i].w))*(.30+.70*clamp(dot(n,L)*.6+.4,0.,1.)); }
        vec3 c=al*(day+warm*2.1); float rim=pow(1.-max(dot(n,V),0.),3.); c+=rim*(vec3(.010,.050,.046)*sink+warm*.10); if(m==14.||m==2.||m==3.){ float s=pow(max(dot(n,normalize(V+vec3(0.,1.,0.))),0.),22.); c+=(al*.8+.1)*s*(day*.6+warm*1.5); } c+=al*vSurf.y*1.6;
        gl_FragColor=vec4(grade(murk(c,vAt,cameraPosition),gl_FragCoord.xy),1.); }` });
    // The lines.
    const g = new InstancedBufferGeometry(), N = 72, at = new Float32Array((N + 1) * 2 * 3), ix: number[] = []; for (let i = 0; i <= N; i++) for (const s of [0, 1]) at.set([s * 2 - 1, i / N, 0], (i * 2 + s) * 3); for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', new BufferAttribute(at, 3)); g.setIndex(ix);
    const MOST = 96; this.lineAt = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4); this.hue = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4); const wide = new InstancedBufferAttribute(new Float32Array(MOST), 1); g.setAttribute('aLine', this.lineAt); g.setAttribute('aHue', this.hue); g.setAttribute('aWide', wide); g.instanceCount = 0;
    this.strips = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms, vertexShader: `attribute vec4 aLine,aHue; attribute float aWide; uniform float uTime,uStill; varying vec2 vU; varying vec4 vHue; varying float vDist,vDown,vWob; ${SWAY}
      void main(){ ${T} float down=position.y*aLine.z; vec3 o=modelMatrix[3].xyz,p=hang(aLine,down,t)+o,q=hang(aLine,down+.2,t)+o; vec3 e=cameraPosition-p; float d=length(e); vec3 side=normalize(cross(q-p,e)); float wob=.62+.36*sin(down*1.25-t*1.1+aLine.w*3.)+.24*sin(down*2.7+t*.8+aLine.w); float w=max(aWide*(1.-.35*position.y)*(.62+.55*wob),d*.0095); vWob=wob; p+=side*position.x*w; vU=position.xy; vHue=aHue; vDist=d; vDown=down; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `${COMMON} varying vec2 vU; varying vec4 vHue; varying float vDist,vDown,vWob; void main(){ ${T} float u=abs(vU.x),core=exp(-u*u*110.)*(.40+.75*smoothstep(.2,1.1,vWob)),halo=exp(-u*u*6.)*(1.-u)*.20; float f=fract(vDown*.085-t*.085+vHue.r*7.); float run=exp(-pow((f-.5)*8.,2.)); float grain=.72+.42*vnoise(vec2(vDown*1.7-t*.55,vHue.g*30.)); float s=(core*(.60+.95*run)+halo*(.6+.9*run))*grain*mix(1.,.34,smoothstep(0.,1.,vU.y))*(1.-smoothstep(.86,1.,vU.y))*exp(-vDist*.040); vec3 c=vHue.rgb*vHue.a*s*(1.-uFade)*(1.-uTintWash.a); gl_FragColor=vec4((1.-exp(-c*1.5))*.6,1.); }` })); this.strips.frustumCulled = false; this.strips.renderOrder = 5; this.group.add(this.strips); this.wide = wide;
    // What hangs in any river.
    const M = 420, b = new Float32Array(M * 3), q = new Float32Array(M * 2); for (let i = 0; i < M; i++) { for (let j = 0; j < 3; j++) b[i * 3 + j] = bits(9, i, j) / 4294967296 * 12; q[i * 2] = .35 + bits(9, i, 3) / 4294967296; q[i * 2 + 1] = bits(9, i, 4) / 4294967296; } const mg = new BufferGeometry(); mg.setAttribute('position', new BufferAttribute(b, 3)); mg.setAttribute('aGrain', new BufferAttribute(q, 2));
    const motes = new Points(mg, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms, vertexShader: `attribute vec2 aGrain; uniform float uTime,uStill; varying float vK,vS; void main(){ ${T} vec3 p=position+vec3(t*.05+sin(t*.2+aGrain.y*9.)*.2,-t*.022*aGrain.x,sin(t*.13+aGrain.y*20.)*.25); p=mod(p-cameraPosition,12.)-6.; float d=length(p); vK=smoothstep(6.,3.2,d)*smoothstep(.35,1.1,d)*aGrain.x; vS=aGrain.y; gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.); gl_PointSize=clamp(aGrain.x*26./d,1.5,9.); }`,
      fragmentShader: `${COMMON} varying float vK,vS; void main(){ vec2 p=gl_PointCoord-.5; float a=exp(-dot(p,p)*22.); vec3 c=mix(vec3(.13,.26,.23),vec3(.34,.25,.14),step(.7,vS)); gl_FragColor=vec4(c*a*vK*(1.-uFade)*(1.-uTintWash.a)*.5,1.); }` })); motes.frustumCulled = false; motes.renderOrder = 6; this.group.add(motes); this.group.add(this.hull); this.desk = new Table(this.solid); this.group.add(this.desk.group);
  }
  private wide: InstancedBufferAttribute;

  /** Fetch what it is made of. `cut` builds a piece somewhere out of the way. */
  async build(cut: (piece: string, opt?: Record<string, string | number | boolean>) => Promise<Cut | null>): Promise<void> {
    if (this.ready) return; const mesh = (c: Cut | null) => { const m = new Mesh(c ? toGeometry(c) : new BufferGeometry(), this.solid); m.frustumCulled = true; return m; };
    const [hull, prop, piles, floor, fish] = await Promise.all([cut('deepHull'), cut('deepProp'), cut('deepPiles'), cut('deepFloor'), cut('deepFish'), this.desk.build(cut)]); if (this.ready) return; this.hull.add(mesh(hull)); const p = new Object3D(); p.position.set(-8.62, -.96, 0); p.add(mesh(prop)); this.prop = p; this.hull.add(p); this.group.add(mesh(piles), mesh(floor));
    if (fish) { this.fish = new InstancedMesh(toGeometry(fish), this.solid, 34); this.fish.frustumCulled = false; this.group.add(this.fish); }
    this.cut = cut; this.ready = true;
  }
  private cut: ((piece: string, opt?: Record<string, string | number | boolean>) => Promise<Cut | null>) | null = null;
  /** Arrive. How many lamps are out up there, and whose. */
  enter(at: Vector3, lamps: number) {
    this.origin.copy(at); this.group.position.set(at.x, 0, at.z); this.lines = []; this.byName.clear(); this.want.clear(); this.noticed = null; for (const o of this.signs.values()) o.visible = false; const n = Math.max(6, Math.min(70, lamps));
    // Two loose rows, like the lamps along a pier, and then everybody else.
    for (let i = 0; i < n; i++) {
      const r = (j: number) => bits(41, i, j) / 4294967296, row = i < 18, a = (r(0) - .5) * 5.4, q = 9 + 26 * Math.sqrt(r(1)), x = row ? (i % 2 ? 3.4 : -3.6) + (r(2) - .5) * 1.3 : Math.sin(a) * q, z = row ? -7.6 - Math.floor(i / 2) * 3.5 - r(3) * 1.4 : -Math.cos(a) * q, warm = r(4);
      this.lines.push({ x, z, long: 7.4 + r(5) * 2.2, phase: r(6) * 6.28, tint: new Vector3(1.05 + .25 * warm, .72 + .16 * r(7), .34 + .16 * r(8)), on: 0, to: .42 + .4 * r(9), wide: .26 + .1 * r(10), rate: .25 + .5 * r(11) });
    }
    this.seen = 0; this.group.visible = true; this.offer(this.asked);
  }
  leave() { this.group.visible = false; this.asked = []; this.desk.open = false; }
  /** One more history has been lived through. Somewhere out there a lamp was let down to see by, and taken up again. */
  looking(done: number) { if (this.lines.length && done !== this.looked) { this.looked = done; if (!this.still) this.flare.set((done * 7) % Math.min(this.lines.length, 40), 1); } }
  /** What is wanted, even when it is said before anybody has got down here. */
  private asked: readonly string[] = [];
  /** Which of them you could get hold of just now. */
  offer(names: readonly string[]) {
    this.asked = names; this.desk.offer(names); if (!this.group.visible) return;
    const now = new Set(names.filter(n => n.startsWith('under.') && n.slice(6) in SIGNS).map(n => n.slice(6))); for (const [n, l] of this.byName) if (!now.has(n)) { l.to = 0; if (lost(n)) l.rate = 2.6; }
    for (const n of now) {
      let l = this.byName.get(n); if (!l) { const taken = new Set([...this.byName.values()].filter(o => o.to > 0).map(o => o.long === 0 ? '' : `${o.x.toFixed(2)},${o.z.toFixed(2)}`)), seats = n === 'cord' ? [[-.02, 3.9] as [number, number], ...PEOPLE] : TINY.has(n) ? SMALL : PEOPLE, row = lost(n) ? ROW.find(([a, d]) => !taken.has(`${(Math.sin(a) * d).toFixed(2)},${(-Math.cos(a) * d).toFixed(2)}`)) : undefined, own = n === 'shelf' ? CRATE : row; let x = 0, z = -5; if (own) { x = Math.sin(own[0]) * own[1]; z = -Math.cos(own[0]) * own[1]; } else for (const [a, d] of seats) { x = Math.sin(a) * d; z = -Math.cos(a) * d; if (!taken.has(`${x.toFixed(2)},${z.toFixed(2)}`) && ![...this.byName.values()].some(o => o.to > 0 && o.name !== 'shelf' && !lost(o.name) && Math.abs(Math.atan2(o.x, -o.z) - a) < .2)) break; } const s = SIGNS[n], t = s.tint ?? [1.2, .8, .45]; l = { x, z, dip: row?.[2], long: 9.2, phase: bits(43, n.length, n.charCodeAt(0), n.charCodeAt(1)) / 683565276, tint: new Vector3(t[0], t[1], t[2]), on: 0, to: 1, wide: .46, rate: .8, name: n }; this.byName.set(n, l); this.lines.push(l); void this.fetch(l, s); }
      l.to = 1; if (lost(n)) l.rate = .8;
    } this.want = now;
  }
  private async fetch(l: Line, s: Hung) {
    let o = this.signs.get(s.name); if (!o) { const c = await this.cut?.(s.piece, s.opt); if (!c) return; o = new Object3D(); const m = new Mesh(toGeometry(c), this.solid), b = m.geometry.boundingBox!, mid = b.getCenter(new Vector3()); m.position.copy(mid).negate(); const tilt = new Object3D(); if (s.tilt) tilt.rotation.set(...s.tilt); tilt.add(m); tilt.scale.setScalar(s.size); o.add(tilt); this.signs.set(s.name, o); this.group.add(o); } l.obj = o;
  }
  /** Somebody is looking at this one, or their finger is on it. */
  notice(name: string | null) { this.noticed = name?.startsWith('under.') ? name.slice(6) : null; }
  has(name: string): boolean { return name === 'under.hull' || name.startsWith('under.desk') || this.byName.has(name.slice(6)); }
  /** Where a name is, in the world. */
  where(name: string, out = new Vector3()): Vector3 {
    if (name === 'under.hull') { const p = this.hull.position; out.set(Math.max(-7, Math.min(7, p.x)), -1.1, Math.max(-9, Math.min(-3, p.z))); return out.add(this.group.position); }
    if (name.startsWith('under.desk')) return this.desk.where(name.slice(11), out);
    const l = this.byName.get(name.slice(6)); if (!l) return out.set(0, -Undertow.DEEP, -5).add(this.group.position); return sway(l.x, l.z, l.phase, SIGNS[l.name!].down + (l.dip ?? 0), this.swing, out).add(this.group.position);
  }
  /** The lamp at the top of a line. */
  lamp(name: string, out = new Vector3()): Vector3 { const l = this.byName.get(name.slice(6)); return out.set(l?.x ?? 0, 0, l?.z ?? -5).add(this.group.position); }
  private get swing() { return this.time * (this.still ? .06 : 1); }

  private v = new Vector3(); private m = new Matrix4(); private q = new Quaternion(); private s = new Vector3();
  update(dt: number, time: number, eye: Vector3) {
    if (!this.group.visible) return; this.time = time; this.seen += dt; const t = this.swing;
    // She goes over about once a minute, there and back, and is never in a hurry.
    { const u = ((t / 64 + .335) % 1 + 1) % 1, back = Math.floor(t / 64 + .335) % 2 !== 0, x = (u - .5) * 74 * (back ? -1 : 1), z = back ? -12 : -5.6; this.hull.position.set(x, Math.sin(t * .8) * .03 + .02, z); this.hull.rotation.set(Math.sin(t * .6) * .012, back ? Math.PI : 0, 0); if (this.prop) this.prop.rotation.x = -t * 5.2; this.own.uHull.value.set(x + this.group.position.x, z + this.group.position.z, back ? Math.PI : 0, .9); }
    let n = 0; const at = this.lineAt.array as Float32Array, hue = this.hue.array as Float32Array, w = this.wide.array as Float32Array, desk = this.desk, D = desk.group.position; desk.still = this.still; desk.update(dt, t, this.noticed?.startsWith('desk.') ? this.noticed.slice(5) : null);
    for (const b of desk.beams) if (b.seen && n < 96) { at.set([D.x + b.x, D.z + b.z, -(D.y + b.y), -.3 - Math.abs(b.x * 3.1 + b.z * 7.7) % 5], n * 4); hue.set([b.tint[0], b.tint[1], b.tint[2], b.on * 1.05], n * 4); w[n] = .13 + .05 * b.on; n++; }
    this.lines.forEach((l, i) => { const f = this.flare.get(i); if (f !== undefined) { if (f < .03) this.flare.delete(i); else this.flare.set(i, f * Math.exp(-dt * 2.6)); }
      const wake = l.name ? this.seen > .9 : this.seen > .2 + i * .085, to = wake ? l.to * (l.name && this.noticed ? l.name === this.noticed ? 1.75 : .7 : 1) : 0; l.on += (to - l.on) * (1 - Math.exp(-dt * (l.name && this.noticed ? 3.6 : l.rate * 1.6))); if (l.on < .004 && l.to === 0) { if (l.obj) l.obj.visible = false; }
      if (n < 96) { at.set([l.x, l.z, l.long, l.phase], n * 4); hue.set([l.tint.x, l.tint.y, l.tint.z, l.on * (l.name ? 1.15 : desk.open ? .42 : .62) + (f ?? 0) * 1.3], n * 4); w[n] = l.wide * (l.name ? .9 + .35 * l.on : 1); n++; }
      if (l.obj) { l.obj.visible = l.on > .02; const s = SIGNS[l.name!]; sway(l.x, l.z, l.phase, s.down + (l.dip ?? 0), t, l.obj.position); l.obj.rotation.y = Math.atan2(eye.x - this.group.position.x - l.x, eye.z - this.group.position.z - l.z) + Math.sin(t * (s.spin ?? .22) + l.phase) * .75; l.obj.rotation.z = Math.sin(t * .31 + l.phase * 2) * .07; if (l.name === 'pim') l.obj.rotation.x = Math.sin(t * .9) * .34; if (l.name === 'dell') l.obj.position.y += Math.abs(Math.sin(t * 2.1)) * .02; const k = Math.min(1, l.on * 1.15); l.obj.scale.setScalar(lost(l.name) ? k : .72 + .28 * k); }
    }); this.lineAt.needsUpdate = this.hue.needsUpdate = this.wide.needsUpdate = true; (this.strips.geometry as InstancedBufferGeometry).instanceCount = n;
    // The two dozen that light their surroundings: the ones you could hold, then the nearest.
    const o = this.group.position, order = [...this.lines].filter(l => l.on > .02).sort((a, b) => (b.name ? 1 : 0) - (a.name ? 1 : 0) || Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); const lit = desk.beams.length; for (let i = 0; i < LINES; i++) { const b = desk.beams[i], a = this.own.uHang.value[i], c = this.own.uHangTint.value[i]; if (b) { a.set(D.x + b.x + o.x, D.z + b.z + o.z, b.on, b.tight); c.set(b.tint[0], b.tint[1], b.tint[2]); continue; } const l = order[i - lit]; if (!l) { a.set(0, 9999, 0, 0); continue; } const d = l.name ? SIGNS[l.name].down : 5; sway(l.x, l.z, l.phase, d * .5, t, this.v); a.set(this.v.x + o.x, this.v.z + o.z, l.on * (l.name ? .9 : .55), 0); c.copy(l.tint); }
    if (this.fish) { for (let i = 0; i < this.fish.count; i++) { const f = i / this.fish.count, a = t * .11 + Math.sin(f * 40) * .22 + f * .9, r = 6.4 + Math.sin(f * 17) * 1.1, y = -3.3 + Math.sin(a * 1.7 + f * 9) * .7 + Math.cos(f * 31) * .5; this.v.set(Math.cos(a) * r + 1.2, y, -4.6 + Math.sin(a) * r * .72); const yaw = Math.atan2(-Math.cos(a) * r * .72, -Math.sin(a) * r) + Math.sin(t * 6.5 + f * 50) * .16; this.q.setFromAxisAngle(UP, yaw); this.s.setScalar(1.15 + .5 * Math.sin(f * 23)); this.m.compose(this.v, this.q, this.s); this.fish.setMatrixAt(i, this.m); } this.fish.instanceMatrix.needsUpdate = true; }
  }
  /** Which open line is nearest the middle of the view, if any is. */
  facing(eye: Vector3, ahead: Vector3): string | null { let best: string | null = null, most = .965; for (const n of this.want) { this.where('under.' + n, this.v).sub(eye).normalize(); const d = this.v.dot(ahead); if (d > most) { most = d; best = 'under.' + n; } } return best; }
}
const UP = new Vector3(0, 1, 0);
