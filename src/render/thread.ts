// The red thread. It is really there: it goes from one thing to the thing that
// thing hung on, across the river if it has to, and through a wall if there is
// one in the way. However far off it gets it is never thinner than a pencil
// line, and it keeps its color when nothing else does.
import { Color, BufferAttribute, BufferGeometry, DoubleSide, Mesh, PerspectiveCamera, ShaderMaterial, Vector3 } from 'three';
import { COMMON } from './glsl.ts';
import { look } from './look.ts';

const SPAN = 72, KNOT = 34, N = SPAN * 2 + KNOT + 2;
export type Fast = () => Vector3;
export class Thread {
  readonly mesh: Mesh; private at = new Float32Array(N * 2 * 3); private u = new Float32Array(N * 2 * 3); private path: Vector3[] = Array.from({ length: N }, () => new Vector3()); private ends: { from: Fast | null; here: Fast; to: Fast | null } | null = null; private on = 0; private to = 0; private time = 0; still = false;
  constructor() {
    const g = new BufferGeometry(), ix: number[] = []; for (let i = 0; i + 1 < N; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', new BufferAttribute(this.at, 3)); g.setAttribute('aU', new BufferAttribute(this.u, 3)); g.setIndex(ix);
    // Lit by whatever is about, and never quite as dark as what it lies on.
    this.mesh = new Mesh(g, new ShaderMaterial({ side: DoubleSide, uniforms: { ...look, uOn: { value: 0 }, uHue: { value: this.hue } }, vertexShader: 'attribute vec3 aU; varying vec3 vU; varying float vD; void main(){ vU=aU; vec4 v=viewMatrix*vec4(position,1.); vD=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `${COMMON} uniform float uOn; uniform vec3 uHue; varying vec3 vU; varying float vD; void main(){ if(vU.z>uOn) discard; float round=sqrt(max(0.,1.-vU.x*vU.x)); float ply=.5+.5*sin(vU.y*430.+vU.x*2.6); float near=smoothstep(5.,1.2,vD); float k=.42+.58*round; k*=mix(1.,.68+.42*ply,near); known=1.; vec3 c=uHue*k+vec3(.10,.03,.02)*pow(round,6.)*near; gl_FragColor=vec4(grade(c*1.02/max(uExposure,.2),gl_FragCoord.xy),1.); }` })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 4; this.mesh.name = 'thread';
  }
  /** Tied here, with one end going back to what it hung on, and the other to what hangs on it. */
  tie(here: Fast, to: Fast | null, from: Fast | null) { const again = this.ends !== null && this.to > 0; this.ends = { from, here, to }; this.to = 1; if (!again) this.on = this.still ? 1 : 0; }
  cut() { this.to = 0; this.on = 0; this.ends = null; this.leads = ''; this.floor = -Infinity; this.mesh.visible = false; }
  get tied(): boolean { return this.ends !== null; }
  /** Whose it is: red is yours. */ readonly hue = new Color().setRGB(.80, .064, .020);
  /** The name of what the far end is tied to. */ leads = '';
  /** It lies on something, and can't hang any lower than this. */ floor = -Infinity; /** How hard somebody is pulling: 0 not at all, 1 as straight as a rule. */ pull = 0; /** How thick, against one strand. */ ply = 1; /** How much of it hangs down where it is tied to nothing. */ tail = .24;

  private p = new Vector3(); private q = new Vector3(); private a = new Vector3(); private side = new Vector3(); private e = new Vector3();
  update(dt: number, camera: PerspectiveCamera, height: number) {
    if (!this.ends) { this.mesh.visible = false; return; } this.time += this.still ? 0 : dt; this.on = this.still ? 1 : Math.min(1, this.on + dt * .7); const { from, here, to } = this.ends, h = this.p.copy(here()), eye = this.e.setFromMatrixPosition(camera.matrixWorld), t = this.time; let n = 0;
    // Out along the one side, round the knot a few times, and off along the other.
    const line = (end: Vector3, out: boolean) => { const l = end.distanceTo(h), sag = Math.min(1.7, .06 + l * .022) * (1 - this.pull * .94); for (let i = 0; i <= SPAN; i++) { const s = out ? i / SPAN : 1 - i / SPAN, k = s ** 2.1, p = this.path[n++].copy(h).lerp(end, k), slack = 4 * k * (1 - k); p.y -= sag * slack; const w = Math.min(.05, l * .004) * Math.min(1, s * 5) * (1 - s); p.x += Math.sin(s * 13 + t * .7) * w; p.y += Math.sin(s * 9 - t * .9) * w; if (p.y < this.floor) { p.y = this.floor; p.x += .035 * Math.sin(s * 8.5) * slack; p.z += .03 * Math.sin(s * 6.2 + 1) * slack; } } };
    const L = this.tail, blown = Math.max(0, L - .3), tail = (out: boolean) => { const w = blown * (out ? 1 : .62), l = out ? L : L * .8; for (let i = 0; i <= SPAN; i++) { const s = out ? i / SPAN : 1 - i / SPAN, k = s * s; this.path[n++].copy(h).add(this.a.set(Math.sin(s * 3 + t * .8) * .02 * s + w * k * (.34 + .16 * Math.sin(t * 1.3 - s * 2.4)), -l * s * (1 - .12 * w * k), .012 * Math.sin(s * 5) + w * k * .12 * Math.sin(t * .9 - s * 3 + 1))); } };
    if (from) line(this.q.copy(from()), false); else tail(false); const f = this.a.copy(eye).sub(h).setY(0).normalize(), rx = -f.z, rz = f.x; for (let i = 0; i < KNOT; i++) { const a = i / (KNOT - 1) * Math.PI * 2 * 3.5, r = .021 + .006 * Math.sin(i * .9); this.path[n++].set(h.x + rx * Math.cos(a) * r + f.x * (.012 + .004 * Math.sin(a * 2)), h.y + Math.sin(a) * r, h.z + rz * Math.cos(a) * r + f.z * (.012 + .004 * Math.sin(a * 2))); } if (to) line(this.q.copy(to()), true); else tail(true);
    const px = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, height); let run = 0; for (let i = 0; i < n; i++) {
      const p = this.path[i], b = this.path[Math.min(n - 1, i + 1)], c = this.path[Math.max(0, i - 1)], d = p.distanceTo(eye), w = Math.max(.0042 * this.ply, d * px * 1.15 * this.ply); this.side.copy(b).sub(c).cross(this.a.copy(p).sub(eye)); const l = this.side.length(); if (l > 1e-9) this.side.multiplyScalar(w / l); else this.side.set(w, 0, 0); if (i) run += p.distanceTo(c);
      const o = i * 6, along = Math.abs(i - n / 2) / (n / 2); for (const s of [0, 1]) { const m = s ? 1 : -1; this.at[o + s * 3] = p.x + this.side.x * m; this.at[o + s * 3 + 1] = p.y + this.side.y * m; this.at[o + s * 3 + 2] = p.z + this.side.z * m; this.u[o + s * 3] = m; this.u[o + s * 3 + 1] = run; this.u[o + s * 3 + 2] = along; }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.aU.needsUpdate = true; g.setDrawRange(0, (n - 1) * 6); (this.mesh.material as ShaderMaterial).uniforms.uOn.value = this.on < 1 ? this.on ** 1.4 : 2; this.mesh.visible = true;
  }
}
