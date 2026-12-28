// The scans, made ready for the graphics card. Each arrives as one small sheet:
// how the color varies, how high, how rough, and which spots go first. From
// that two stacks of pictures are drawn, and every surface in town looks itself
// up in them. Until a sheet arrives its place is a plain gray, so a thing is
// its right color from the first moment and only gets more particular.
import { DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Texture, Vector2, WebGLArrayRenderTarget, type WebGLRenderer } from 'three';
import { Sheets } from './sheets.ts';
import { LAYERS, REAL, SKINS, TILE, type Layer } from './surfaces.ts';

/** How many numbers of four each kind of surface takes in the table. */
export const COLS = 6;
const lin = (h: number): [number, number, number] => [16, 8, 0].map(s => ((h >> s & 255) / 255) ** 2.2) as [number, number, number];
function table(): DataTexture {
  const d = new Float32Array(256 * COLS * 4), at = (n: Layer) => LAYERS.indexOf(n);
  for (let id = 0; id < 256; id++) {
    // A kind that nobody has described is the plain sort of its family.
    const s = SKINS[id] ?? SKINS[id & 15], k = s.tile ?? 1, [tu, tv] = TILE[s.base], u = s.under, [uu, uv] = TILE[u?.base ?? s.base], uk = u?.tile ?? 1, m = s.mask, [mu, mv] = TILE[m ?? s.base], c = u?.c === undefined ? [-1, -1, -1] : lin(u.c), o = id * COLS * 4;
    d.set([at(s.base), 1 / (tu * k), 1 / (tv * k), s.map === 'wall' ? 1 : s.map === 'flat' ? 2 : 0], o);
    d.set([u ? at(u.base) : -1, 1 / (uu * uk), 1 / (uv * uk), m ? at(m) : -1], o + 4);
    d.set([s.rough, s.vary ?? .8, s.bump ?? 1, s.metal ?? 0], o + 8);
    d.set([...c, s.wear ?? 0], o + 12);
    d.set([s.rim ?? 0, u?.rough ?? s.rough, u?.metal ?? 0, u?.bump ?? 1], o + 16);
    d.set([(s.held ?? 1) / mu, (s.held ?? 1) / mv, REAL[s.base][2], REAL[u?.base ?? s.base][2]], o + 20);
  }
  const t = new DataTexture(d, 256 * COLS, 1, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
const gray = (): Texture => { const t = new DataArrayTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, 1); t.needsUpdate = true; return t; };
/** Shared by every material that is made of something. */
export const matter = { uMatA: { value: gray() }, uMatB: { value: gray() }, uKinds: { value: table() as Texture } };

/** 1 while the picture being drawn keeps several looks at every pixel, so that a hair can cover a part of one. */
export const leafy = { uFine: { value: 0 } };

const N = 512, G = 8;
const NEUTRAL = new Float32Array([.5, .5, .5, .5]);
/** Somewhere to fetch a file of the game's own from. The all-in-one page fills this with what it carries inside it. */
export const carried: Record<string, string> = {};
export const fileAt = (path: string): string => carried[path] ?? path;

export class Matter {
  private r: WebGLRenderer; private a: WebGLArrayRenderTarget | null = null; private b: WebGLArrayRenderTarget | null = null; private size = 0; private sharp = 4;
  private quad: Mesh<PlaneGeometry, ShaderMaterial>; private scene = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private sheets = new Map<Layer, Blob>(); private todo = new Sheets(); private dirty = 0; private stale = 0; private over = false; private due = 0;
  private deferred = false;
  /** Still on their way. */ get waiting(): number { return this.over ? 0 : this.due + this.todo.waiting + (this.dirty ? 1 : 0); }

  constructor(r: WebGLRenderer) {
    this.r = r;
    this.quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { uSheet: { value: null }, uWhat: { value: 0 }, uPix: { value: new Vector2() }, uMean: { value: .5 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */`
        uniform sampler2D uSheet; uniform int uWhat; uniform vec2 uPix; uniform float uMean; varying vec2 vUv;
        vec4 at(vec2 t,vec2 cell){ return texture2D(uSheet,(vec2(t.x,1.-t.y)*${N}.+${G}.+cell*${N + 2 * G}.)/${2 * (N + 2 * G)}.); }
        void main(){
          if(uWhat==1){ gl_FragColor=vec4(at(vUv,vec2(0.)).rgb,at(vUv,vec2(1.)).g); return; }
          const float e=1./${N}.; vec2 h=vec2(1.,0.);
          vec2 s=vec2(at(vUv+vec2(e,0.),h).g-at(vUv-vec2(e,0.),h).g,at(vUv+vec2(0.,e),h).g-at(vUv-vec2(0.,e),h).g)*uPix;
          vec3 n=normalize(vec3(-s,1.));
          gl_FragColor=vec4(n.xy*.5+.5,clamp(.5+at(vUv,vec2(0.,1.)).g-uMean,0.,1.),at(vUv,h).g);
        }`,
    })); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }

  /** How large each picture is, and how sharp at a slant. Phones get smaller ones. */
  resize(size: number, sharp: number) {
    this.sharp = Math.min(sharp, this.r.capabilities.getMaxAnisotropy()); if (size === this.size) { for (const t of [this.a, this.b]) if (t && t.texture.anisotropy !== this.sharp) { t.texture.anisotropy = this.sharp; t.texture.needsUpdate = false; } return; }
    this.a?.dispose(); this.b?.dispose(); this.size = size;
    // Resize the gutters with the four pictures so the same UVs work
    // on every tier. Preserve the full scan for the largest array.
    this.todo.resize(size < N ? 2 * (N + 2 * G) * size / N : 0);
    const make = () => { const t = new WebGLArrayRenderTarget(size, size, LAYERS.length, { depthBuffer: false, format: RGBAFormat, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: false, anisotropy: this.sharp }); return t; };
    this.a = make(); this.b = make();
    // An empty scan has the same value in all four channels. A buffer
    // clear avoids drawing a full-screen shader for every empty layer on
    // the first visit, a tier change and a restored graphics context.
    const r = this.r, gl = r.getContext() as WebGL2RenderingContext;
    const was = r.getRenderTarget(), face = r.getActiveCubeFace(), level = r.getActiveMipmapLevel();
    for (const target of [this.a, this.b]) for (let i = 0; i < LAYERS.length; i++) {
      r.setRenderTarget(target, i);
      gl.clearBufferfv(gl.COLOR, 0, NEUTRAL);
    }
    r.setRenderTarget(was, face, level); this.mips();
    matter.uMatA.value = this.a.texture; matter.uMatB.value = this.b.texture;
    for (const [name, b] of this.sheets) this.todo.add(name, b);
  }
  private draw(t: WebGLArrayRenderTarget, layer: number) { const r = this.r, was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false; r.setRenderTarget(t, layer); r.render(this.scene, this.cam); r.setRenderTarget(was); r.autoClear = auto; }
  private mips() {
    const gl = this.r.getContext() as WebGL2RenderingContext, st = this.r.state as unknown as { bindTexture(t: number, x: WebGLTexture | null): void; unbindTexture(): void };
    for (const t of [this.a, this.b]) { const x = (this.r.properties.get(t!.texture) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!x) continue; st.bindTexture(gl.TEXTURE_2D_ARRAY, x); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); st.unbindTexture(); }
    this.dirty = this.stale = 0;
    this.deferred = false;
  }

  /** Fetch the sheets, the ones in `first` before any others. Nothing waits for this; a missing one stays gray. */
  async load(first: readonly Layer[] = []): Promise<void> {
    const list = [...new Set([...first, ...LAYERS])].filter(n => !this.sheets.has(n)); this.due += list.length; let i = 0;
    const one = async (): Promise<void> => { while (i < list.length && !this.over) { const name = list[i++]; try { const a = await fetch(fileAt(`matter/${name}.webp`)); if (!a.ok) throw new Error(String(a.status)); const b = await a.blob(); if (!this.over) { this.sheets.set(name, b); this.todo.add(name, b); } } catch (e) { console.warn('surface', name, e); } this.due--; } };
    await Promise.all(Array.from({ length: 6 }, one));
  }
  /** Draw a few of what has come in. Called once for every picture; `most` is higher while nobody can see. */
  tend(most = 1, covered = false): void {
    if (this.over || !this.a || !this.b) return; let n = 0;
    while (n++ < most) {
      const sheet = this.todo.take(); if (!sheet) break;
      const { name, img } = sheet, t = new Texture(img); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true;
      const u = this.quad.material.uniforms, [w, h] = TILE[name], [deep, mean] = REAL[name], layer = LAYERS.indexOf(name); u.uSheet.value = t; u.uPix.value.set(deep / 1000 / (2 * w / N), deep / 1000 / (2 * h / N)); u.uMean.value = mean;
      u.uWhat.value = 1; this.draw(this.a, layer); u.uWhat.value = 2; this.draw(this.b, layer); t.dispose(); img.close(); this.dirty++;
    }
    // Both *whole* arrays are rebuilt together. Behind a closed curtain
    // do that once at the end. If the curtain opens early, flush before
    // the very first picture, then in batches while the rest arrives.
    if (!this.dirty) return;
    if (!this.todo.waiting && !this.due) this.mips();
    else if (covered) this.deferred = true;
    else if (this.deferred || ++this.stale >= 8 || this.dirty >= 8) this.mips();
  }
  /** The graphics card was taken away and has come back empty. */
  again(r = this.r) { this.r = r; const s = this.size; this.size = 0; this.a = this.b = null; this.resize(s, this.sharp); }
  dispose() { this.over = true; this.todo.close(); this.sheets.clear(); this.a?.dispose(); this.b?.dispose(); this.quad.geometry.dispose(); this.quad.material.dispose(); }
}
