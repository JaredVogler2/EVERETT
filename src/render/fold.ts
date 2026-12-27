// The town as something that was knitted, and can come undone. Two versions of a
// place stand in the same spot. An edge goes over them, row by row, and on one
// side of it there is only the one and on the other side only the other. On its
// way to the edge everything turns to wool: rows first, then stitches, then the
// slits between them, and then the ends, which are red.
//
// Whether a point belongs to one side or the other depends on where it is and
// on nothing else, so whatever is the same in both towns has no seam in it.
import { AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, Vector4, type Material, type Object3D } from 'three';
import { COMMON, MATTER } from './glsl.ts';
import type { Mesh as Cut } from './kit.ts';
import { leafCast, leafMaterial } from './leaves.ts';
import { clearCast, clearMaterial } from './clear.ts';
import { look } from './look.ts';

/** How far one level meter counts toward the edge, against one straight up. */
export const SLOPE = .5;
export const fold = {
  /** What it is all tied to. w is the slope. */ uFoldAt: { value: new Vector4(0, 0, 0, SLOPE) },
  /** Where the edge is, whether there is one, and a clock that stands still when it is asked to. */ uFold: { value: new Vector4(0, 0, 0, 0) },
  /** The color of the ends. */ uFoldHue: { value: new Color(.80, .064, .020) },
};
/** How far out a point is: what is highest and furthest off comes undone first. */
export const away = (x: number, y: number, z: number): number => { const a = fold.uFoldAt.value; return y - a.y + a.w * Math.hypot(x - a.x, z - a.z); };

const FOLD = /* glsl */`
uniform vec4 uFoldAt, uFold; uniform vec3 uFoldHue; uniform float uFoldSide;
struct Fold { bool in_; float k, red, h, q, lit; vec2 lean; vec3 T; };
/** The rows are as tall on the screen a long way off as they are close by, or near enough. */
Fold foldAt(vec3 p,vec3 n,float dist){
  Fold f; vec2 d=p.xz-uFoldAt.xz; float r=length(d), a=p.y-uFoldAt.y+uFoldAt.w*r, row=.125*exp2(clamp(floor(log2(max(dist,.01)/9.))+1.,0.,5.)), wide=row*1.30, u;
  f.q=(uFold.x-a)/row; f.k=0.; f.red=0.; f.h=1.; f.lean=vec2(0.); f.T=vec3(1.,0.,0.); f.in_=f.q>0.; f.lit=exp(-abs(uFold.x-a)/(.5+.030*dist))*uFold.y;
  if(f.q>30.||f.q<-9.||uFold.y<.5) return f;
  if(abs(n.y)>.7){ float R=exp2(floor(log2(max(r,.5)))), N=max(8.,floor(TAU*R/wide*.5)*2.); u=atan(d.y,d.x)/TAU*N; f.T=vec3(-d.y,0.,d.x)/max(r,.01); }
  else if(abs(n.x)>abs(n.z)){ u=p.z/wide; f.T=vec3(0.,0.,1.); } else u=p.x/wide;
  float v=a/row, col=floor(u), x=fract(u)-.5, hx=abs(x), die=hash12(vec2(col,3.7)), die2=hash12(vec2(col,19.1));
  // Two legs to a stitch, leaning in on each other, and the next one sitting between them.
  float y=v-hx*1.7, fy=fract(y), ex=(hx-.25)*4., ey=(fy-.5)*2.; float h=1.-ex*ex*.86-ey*ey*ey*ey*.80;
  float small=smoothstep(.22,.60,max(fwidth(v),fwidth(u)*.5)); h=mix(h,fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*1.2-.2,small);
  // No row lets go all at once.
  float q=f.q-die*2.6-hash12(vec2(col,floor(y)))*1.1; f.k=smoothstep(30.,17.,f.q)*(1.-small*.5);
  float loose=smoothstep(11.,0.,q); f.in_=q>0.&&h>mix(-1.2,.80,loose*loose);
  if(!f.in_&&die>.52&&f.q>-8.*die2&&q<=0.){ // an end, still hanging on
    float w=.055+.05*die2, off=x-.16*sin(v*1.9+die*40.+uFold.z*2.2)-.10*sin(v*.7+die2*31.); if(abs(off)<w){ f.in_=true; f.red=1.; ex=off/w; h=1.-ex*ex; ey=0.; f.k=1.; }
  }
  f.h=clamp(h,0.,1.); f.red=max(f.red,smoothstep(5.,.5,q)*step(0.,f.q)); f.lean=vec2(ex*sign(x),ey*ey*ey*.8)*mix(1.,.35,small); return f;
}
/** Where it is, for whatever only needs to know which side. */
bool foldIn(vec3 p){ vec2 d=p.xz-uFoldAt.xz; return p.y-uFoldAt.y+uFoldAt.w*length(d)<uFold.x; }`;
const CUT = `\n#if FOLD_CUT\n  if(uFoldSide>0.?!fd.in_:fd.in_) discard;\n#endif\n`;
/** Wool, whatever it was made of a moment ago. Its own colors are still in it. */
const WOOL = /* glsl */`
  if(uFoldSide<0.){ fd.red=0.; if(fd.q>0.) s.albedo*=.30; else s.albedo*=mix(1.,.62,smoothstep(-3.5,0.,fd.q)); } // what is behind the stitches is in their shade
  else if(fd.k>.003&&(fd.in_||uFoldSide==0.)){
    vec3 up=normalize(cross(s.ng,fd.T)); if(up.y+uFoldAt.w*dot(up.xz,normalize(vAt.xz-uFoldAt.xz+1e-4))<0.) up=-up; float k=fd.k, ply=.5+.5*sin((fd.lean.x*1.3+fd.lean.y*3.4)*5.); vec3 wool=mix(s.albedo,vec3(light_(s.albedo)),.10)*(.80+.42*ply)*mix(1.12,.42,smoothstep(.62,.04,fd.h));
    if(uFoldSide==0.) wool*=mix(1.,.30,smoothstep(.34,.0,fd.h)*smoothstep(11.,1.,fd.q)); wool=mix(wool,uFoldHue*(.55+.55*ply),fd.red);
    s.albedo=mix(s.albedo,wool,k); s.rough=mix(s.rough,.96,k); s.metal*=1.-k; s.soft=mix(s.soft,.6,k); s.occ*=mix(1.,.40+.60*smoothstep(-.05,.65,fd.h),k); s.n=normalize(mix(s.n,normalize(s.ng+(fd.T*fd.lean.x+up*fd.lean.y)*.85),k)); known=max(known,fd.red*k);
  }
`;
/** The ends give off a little light of their own, and what they are close to has it on it. */
const LIT = `  c+=uFoldHue*(fd.red*fd.k*1.5*(.25+.75*fd.h)+(uFoldSide<0.?.22:.30)*fd.lit*(.05+light_(s.albedo)*2.))*mix(1.,.55,step(.5,uDirect));\n`;

const made = new WeakMap<Material, Map<number, ShaderMaterial>>();
/** The same paint, leaf or pane, on one side of the edge (1: in here, −1: out there, 0: it is the same in both, and only turns to wool and back). */
export function folded(m: ShaderMaterial, side: -1 | 0 | 1): ShaderMaterial {
  let all = made.get(m); if (!all) made.set(m, all = new Map()); const old = all.get(side); if (old) return old;
  // The grove and loose leaves share a fragment program, but a grove has
  // its own vertex program, bark pass and list of instances. Its distant
  // silhouette has another program and faces the eye instead of a normal.
  const grove = m.defines.GROVE === 1, crown = m.defines.WOODS === 1;
  const leaf = grove || m === leafMaterial(), pane = m === clearMaterial(), cut = side !== 0 || leaf || pane || crown;
  const first = `/*first*/\n  Fold fd=foldAt(vAt,normalize(${crown ? 'vToward' : 'vN'}),length(cameraPosition-vAt));${pane ? '\n  if(fd.k>.35) discard;' : ''}${side || pane ? CUT : ''}`;
  let f = m.fragmentShader.replace('void main(){', `${FOLD}\nvoid main(){`).replace('/*first*/', first); const put = (at: string, s: string): void => { if (!f.includes(at)) throw new Error(`The shader has no place for ${at}`); f = f.replace(at, s + at); };
  const grain = '  c*=uFoldSide<0.&&fd.q>0.?.42:1.; c=mix(c,uFoldHue*.7,fd.red*step(-.5,uFoldSide)); c+=uFoldHue*(fd.red*fd.k*1.4+fd.lit*.30);\n';
  if (grove) put('/*bark*/', grain);
  if (crown) put('/*crown*/', grain);
  else if (leaf) { put('  airAt(vAt,out_,1.);', '  body=mix(body*(uFoldSide<0.&&fd.q>0.?.42:1.),uFoldHue*.7,fd.red*step(-.5,uFoldSide)); rough=mix(rough,.95,fd.k); known=max(known,fd.red);\n'); put('  vec4 h=hazeAt(vAt,eye);', '  c+=uFoldHue*(fd.red*fd.k*1.4+fd.lit*.30);\n'); }
  else if (!pane) { put('  float glow=vSurf.y, on=', WOOL); put('  c+=uAccent.rgb*uLift/', LIT); f = f.replace('if(id==3&&vEdge.z>.12', 'if(id==3&&fd.k<.5&&vEdge.z>.12'); }
  const v = new ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: f, uniforms: { ...m.uniforms, ...fold, uFoldSide: { value: side } }, lights: m.lights, side: m.side, defines: { ...m.defines, FOLD_CUT: cut ? 1 : 0 }, transparent: m.transparent, depthWrite: m.depthWrite, blending: m.blending, blendSrc: m.blendSrc, blendDst: m.blendDst, blendSrcAlpha: m.blendSrcAlpha, blendDstAlpha: m.blendDstAlpha, premultipliedAlpha: m.premultipliedAlpha, alphaToCoverage: m.alphaToCoverage });
  v.shadowSide = m.shadowSide; all.set(side, v); return v;
}
const casts = new WeakMap<ShaderMaterial, Map<number, ShaderMaterial>>();
/** Its shade goes when it goes. Keep the tree's instance list and leaf mask
 * on the depth pass too. A regular pane cannot position a thousand sprays. */
function foldedCast(m: Material | undefined, side: -1 | 1): ShaderMaterial {
  const by = m instanceof ShaderMaterial && (m === leafCast() || m.defines.GROVE === 1) ? m : clearCast();
  let pair = casts.get(by);
  if (!pair) casts.set(by, pair = new Map());
  const old = pair.get(side);
  if (old) return old;
  const main = 'varying vec3 vAt; uniform vec4 uFoldAt, uFold; uniform float uFoldSide;\nvoid main(){ { vec2 d=vAt.xz-uFoldAt.xz; if((vAt.y-uFoldAt.y+uFoldAt.w*length(d)<uFold.x)!=(uFoldSide>0.)) discard; }';
  const v = new ShaderMaterial({
    vertexShader: by.vertexShader, uniforms: { ...by.uniforms, ...fold, uFoldSide: { value: side } },
    side: by.side, defines: { ...by.defines },
    fragmentShader: by === clearCast() ? main + ' gl_FragColor=vec4(1.); }' : by.fragmentShader.replace('void main(){', main),
  });
  pair.set(side, v); return v;
}

interface Plain { material: Material | Material[]; cast: Material | undefined }
const plain = new WeakMap<Mesh, Plain>();
/** Put something on one side of the edge, or (null) back the way it was. Everything hung on it goes with it. */
export function take(o: Object3D, side: -1 | 0 | 1 | null): void {
  o.traverse(q => {
    if (!(q instanceof Mesh)) return; const m = q as Mesh; let was = plain.get(m); if (!was) { if (side === null) return; plain.set(m, was = { material: m.material, cast: m.customDepthMaterial }); }
    if (side === null) { m.material = was.material; m.customDepthMaterial = was.cast; return; }
    const one = (x: Material): Material => x instanceof ShaderMaterial && x.fragmentShader.includes('/*first*/') && !x.uniforms.uFold ? folded(x, side) : x; m.material = Array.isArray(was.material) ? was.material.map(one) : one(was.material); m.customDepthMaterial = side && m.castShadow ? foldedCast(was.cast, side) : was.cast;
  });
}

// ---- what comes off
const SEG = 16;
/** Everything that has just come off it, on its way to somebody's hand, or out of it. It has no memory: where it is follows from where the edge is. */
export class Yarn {
  readonly mesh: Mesh; private roots: BufferAttribute; private dice: BufferAttribute; private tints: BufferAttribute; readonly most: number;
  readonly hand = new Vector3(); private u = { ...look, ...fold, uHand: { value: this.hand }, uTall: { value: 900 }, uYarn: { value: 1 } };
  constructor(most = 1400) {
    this.most = most; const g = new InstancedBufferGeometry(), s = new Float32Array((SEG + 1) * 2 * 3), ix: number[] = []; for (let i = 0; i <= SEG; i++) for (const k of [0, 1]) s.set([i / SEG, k * 2 - 1, 0], (i * 2 + k) * 3); for (let i = 0; i < SEG; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute('position', new BufferAttribute(s, 3)); g.setIndex(ix); this.roots = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.dice = new InstancedBufferAttribute(new Float32Array(most * 4), 4); this.tints = new InstancedBufferAttribute(new Uint8Array(most * 4), 4, true); g.setAttribute('aRoot', this.roots); g.setAttribute('aDie', this.dice); g.setAttribute('aTint', this.tints); g.instanceCount = 0;
    this.mesh = new Mesh(g, new ShaderMaterial({ side: DoubleSide, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, premultipliedAlpha: true, uniforms: this.u,
      vertexShader: /* glsl */`
        attribute vec4 aRoot, aDie, aTint; uniform vec4 uFoldAt, uFold; uniform vec3 uHand; uniform float uTall, uYarn; varying vec4 vC; varying vec3 vS;
        vec3 path(float w){ // off the wall, up in the air a little, and in to the hand
          w=clamp(w,0.,1.); vec3 d=uFoldAt.xyz-aRoot.xyz; float l=length(d), e=w*w*(3.-2.*w); vec3 side=normalize(cross(d,vec3(0.,1.,0.))+1e-4), p=aRoot.xyz+d*e; float air=pow(w,.8)*(1.-w)*(1.-w)*5.4;
          p+=side*(aDie.x-.5)*l*.42*air+vec3(0.,1.,0.)*((aDie.y-.30)*l*.26*air); p+=(side*sin(w*(8.+8.*aDie.z)+aDie.w*40.-uFold.z*1.4)+vec3(0.,1.,0.)*cos(w*(6.+9.*aDie.y)+aDie.z*37.+uFold.z*1.1))*min(l*.030,.55)*air; return p;
        }
        void main(){
          float s=position.x, gone=(aRoot.w-uFold.x)/(2.4+4.2*aDie.z+.16*aRoot.w), long_=.14+.26*aDie.y, w=gone*(1.+long_)-long_+s*long_; bool on=gone>0.&&gone<1.&&uFold.y>.5;
          vec3 p=path(w), q=path(w+.02); vec4 a=viewMatrix*vec4(p,1.), b=viewMatrix*vec4(q,1.); float near=max(-a.z,.05); vec2 dir=normalize(b.xy/max(-b.z,.05)-a.xy/near+1e-6), off=vec2(-dir.y,dir.x); float px=2.*near/(projectionMatrix[1][1]*uTall), own=.0022+.0016*aDie.w, thick=clamp(own,px*.60,px*1.5);
          a.xy+=off*position.y*thick; gl_Position=on?projectionMatrix*a:vec4(0.,0.,2.,1.); float ends=smoothstep(0.,.16,s)*smoothstep(1.,.90,s)*smoothstep(0.,.10,gone)*smoothstep(1.,.93,gone); vC=vec4(aTint.rgb,ends*uYarn*min(1.,own/px*2.6+.38)); vS=vec3(position.y,w,near);
        }`,
      fragmentShader: /* glsl */`${COMMON}\nuniform vec3 uFoldHue; uniform float uYarn; varying vec4 vC; varying vec3 vS; void main(){ float round=sqrt(max(0.,1.-vS.x*vS.x)), red=smoothstep(.03,.62,vS.y); vec3 own=pow(vC.rgb,vec3(2.2)); known=red; vec3 c=mix(own*.9,uFoldHue*1.35,red)*(.45+.65*round)+uFoldHue*red*.35*pow(round,4.); float a=vC.a*smoothstep(0.,.55,round); gl_FragColor=vec4(grade(c*1.05/max(uExposure,.2),gl_FragCoord.xy)*a,a); }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false; this.mesh.layers.set(2);
  }
  /** Places for it to come off: so many, spread over the skins of these, more of them on whatever is not the same in both. */
  root(parts: readonly { cut: Cut; mesh: Mesh; share: number }[], rnd: () => number, eye: Vector3): void {
    const of = parts.filter(p => p.cut.index.length), all = of.reduce((s, p) => s + p.share, 0) || 1, a = this.roots.array as Float32Array, d = this.dice.array as Float32Array, c = this.tints.array as Uint8Array, v = [new Vector3(), new Vector3(), new Vector3()], p = new Vector3(); let n = 0;
    for (const { cut, mesh, share } of of) {
      mesh.updateWorldMatrix(true, false); const tris = cut.index.length / 3, want = Math.floor(this.most * share / all); for (let i = 0, tried = 0; i < want && n < this.most && tried < want * 8; tried++) {
        const t = Math.floor(rnd() * tris) * 3, id = [cut.index[t], cut.index[t + 1], cut.index[t + 2]]; id.forEach((q, j) => v[j].fromArray(cut.position, q * 3)); const area = p.copy(v[1]).sub(v[0]).cross(v[2].clone().sub(v[0])).length() / 2; if (area < rnd() * rnd() * 1.2) continue; let x = rnd(), y = rnd(); if (x + y > 1) { x = 1 - x; y = 1 - y; }
        p.copy(v[0]).multiplyScalar(1 - x - y).addScaledVector(v[1], x).addScaledVector(v[2], y).applyMatrix4(mesh.matrixWorld); const far = p.distanceTo(eye); if (far > 95 || far < 4.5) continue; a.set([p.x, p.y, p.z, away(p.x, p.y, p.z)], n * 4); d.set([rnd(), rnd(), rnd(), rnd()], n * 4); c.set([cut.color[id[0] * 4], cut.color[id[0] * 4 + 1], cut.color[id[0] * 4 + 2], 255], n * 4); n++; i++;
      }
    }
    this.roots.needsUpdate = this.dice.needsUpdate = this.tints.needsUpdate = true; (this.mesh.geometry as InstancedBufferGeometry).instanceCount = n;
  }
  update(tall: number, much: number): void { this.u.uTall.value = tall; this.u.uYarn.value = much; this.mesh.visible = fold.uFold.value.y > .5 && much > 0; }
}
export const MATTERS = MATTER; export type { BufferGeometry };
