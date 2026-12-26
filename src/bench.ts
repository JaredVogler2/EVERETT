// Development only. Look at one piece of the town under any light.
//   bench.html?piece=yardPier~hangar(bays=3;sign=closed)@0,0,0,90&t=1088&from=8,3,12&to=0,1,0&fov=45&weather=fair&show=marks,floors,solids,anchors
import { AxesHelper, BoxGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { Stage, type Tier } from './render/stage.ts';
import { look, setLight, type Weather } from './render/look.ts';
import { patchesOf } from './render/bounce/patches.ts';
import { careOf } from './render/care.ts';
import { combed, usually } from './render/kit.ts';
import { sliced } from './render/slices.ts';
import { standing } from './render/leaves.ts';
import { paintMaterial } from './render/paint.ts';
import { fold, take, Yarn } from './render/fold.ts';
import MillWorker from './worker/bounce.ts?worker';
import { chooseLamps, placeLight, type PlacedLight } from './render/lamps.ts';
import { PIECES, type Options } from './render/pieces/index.ts';
import { Undertow } from './render/under.ts';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => q.has(k) ? Number(q.get(k)) : d;
const vec = (k: string, d: number[]) => new Vector3(...(q.get(k)?.split(',').map(Number) ?? d) as [number, number, number]);
const stage = new Stage(document.querySelector('canvas')!, { preserve: true, mill: q.has('nobounce') ? null : () => new MillWorker() });
stage.setTier((q.get('tier') ?? 'high') as Tier);
setLight(num('t', 1088), num('day', 286), (q.get('weather') ?? 'fair') as Weather);
const mat = paintMaterial({ double: q.has('double') });
if (q.has('glow')) mat.uniforms.uGlow.value = num('glow', 1);
// bench.html?piece=in:yardGate(…)~out:yardGate(…)~yardGround&fold=-255,3,0,9 stands two versions of a place on either side of an edge that has got so far from there.
const edge = q.has('fold') ? vec('fold', []) && q.get('fold')!.split(',').map(Number) : null; if (edge) { fold.uFoldAt.value.set(edge[0], edge[1], edge[2], edge[4] ?? .5); fold.uFold.value.set(edge[3], 1, num('time', 12), 0); if (q.has('warm')) fold.uFoldHue.value.setRGB(.86, .50, .14); }
const off: { cut: ReturnType<typeof combed>; mesh: Mesh; share: number }[] = [];
const lamps: PlacedLight[] = [], show = new Set((q.get('show') ?? '').split(','));
let tris = 0;
const t0 = performance.now();
for (const part of (q.get('piece') ?? 'yardPier').split('~')) {
  const side = /^(in|out):/.exec(part)?.[1], hit = /^([\w.]+)(?:\(([^)]*)\))?(?:@(.*))?$/.exec(part.replace(/^(in|out):/, ''));
  const make = hit && PIECES[hit[1]]; if (!make) { document.querySelector('#log')!.textContent = 'no piece ' + part + '\n' + Object.keys(PIECES).join(' '); continue; }
  const opt: Options = Object.fromEntries((hit[2] ?? '').split(';').filter(Boolean).map(s => { const [k, v] = s.split('='); return [k, v === undefined ? true : v === 'true' ? true : v === 'false' ? false : isNaN(Number(v)) ? v : Number(v)]; }));
  usually(...careOf(hit[1], opt)); const m = sliced(combed(make(opt))); if (m.bed) stage.water.bed(m.bed); tris += m.index.length / 3;
  const g = new Group(), mesh = standing(m, mat); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  const [x, y, z, r] = hit[3] ? hit[3].split(',').map(Number) : [0, 0, 0, 0], ry = (r || 0) * Math.PI / 180;
  g.position.set(x, y, z); g.rotation.y = ry; stage.scene.add(g);
  if (edge) { take(mesh, side === 'in' ? 1 : side === 'out' ? -1 : 0); if (side !== 'out') off.push({ cut: m, mesh, share: side ? 5 : 1 }); }
  for (const l of m.lights) lamps.push(placeLight(l, x, y, z, ry)); mesh.updateMatrix(); g.updateMatrix(); if (stage.bounce.on) stage.bounce.part(part, 'land', null, patchesOf(m), m.zones, mesh.geometry.boundingBox!.clone().applyMatrix4(g.matrix), x, y, z, ry);
  const flat = (c: number, o = .35) => new MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: false });
  if (show.has('floors')) for (const f of m.floors) { const p = new Mesh(new PlaneGeometry(f.w, f.d).rotateX(-Math.PI / 2), flat(0x33ff88, .3)); const rise = (f.y1 ?? f.y) - f.y; p.geometry.rotateZ(Math.atan2(rise, f.w)); p.position.set(f.x, (f.y + (f.y1 ?? f.y)) / 2 + .03, f.z); p.rotation.y = f.ry; g.add(p); }
  if (show.has('solids')) for (const f of m.solids) { const p = new Mesh(new BoxGeometry(f.w, f.y1 - f.y0, f.d), flat(0xff3355, .28)); p.position.set(f.x, (f.y0 + f.y1) / 2, f.z); p.rotation.y = f.ry; g.add(p); }
  if (show.has('marks')) for (const k of Object.values(m.marks)) { const p = new Mesh(new ConeGeometry(.16, .5, 8).rotateX(Math.PI / 2), flat(0x3388ff, .9)); p.position.set(k.at[0], k.at[1] + (k.h || .9), k.at[2]); p.rotation.y = k.face; g.add(p); }
  if (show.has('anchors')) for (const a of Object.values(m.anchors)) { const p = new AxesHelper(.25); p.position.set(...a); g.add(p); }
}
const built = performance.now() - t0;
// bench.html?under=gus,wren,cord&time=20&lamps=20 shows the river from underneath.
if (q.has('under')) {
  const u = new Undertow(); stage.scene.add(u.group); stage.sky.visible = stage.water.mesh.visible = false; stage.water.enabled = false; await u.build(async (p, o) => PIECES[p]?.(o) ?? null);
  u.enter(new Vector3(0, 0, 0), num('lamps', 22)); u.offer((q.get('under') ?? '').split(',').filter(Boolean).map(n => 'under.' + n)); if (q.has('notice')) u.notice('under.' + q.get('notice')); await new Promise(r => setTimeout(r, 400)); const e = vec('from', [0, -Undertow.DEEP, 0]); for (let i = 0; i < 120; i++) u.update(.1, num('time', 12) - 12 + i * .1, e);
}
if (q.has('nowater')) { stage.water.mesh.visible = false; stage.water.enabled = false; }
stage.camera.fov = num('fov', 45); stage.camera.updateProjectionMatrix();
stage.camera.position.copy(vec('from', q.has('under') ? [0, -Undertow.DEEP, 0] : [12, 5, 16])); stage.camera.lookAt(vec('to', q.has('under') ? [0, -4.1, -5] : [0, 1, 0]));
look.uTime.value = num('time', 12); look.uWet.value = num('wet', look.uRain.value > 0 ? .5 + .5 * look.uRain.value : 0);
const ahead = stage.camera.getWorldDirection(new Vector3());
chooseLamps(lamps, stage.camera.position, ahead);
if (edge) { const y = new Yarn(num('yarn', 1400)); let s = 7; stage.scene.updateMatrixWorld(true); y.root(off, () => (s = s * 16807 % 2147483647) / 2147483647, stage.camera.position); y.hand.copy(q.has('hand') ? vec('hand', []) : new Vector3(.12, -.16, -.42).applyMatrix4(stage.camera.matrixWorld)); stage.camera.updateMatrixWorld(); y.update(innerHeight * devicePixelRatio, q.has('noyarn') ? 0 : 1); stage.scene.add(y.mesh); }
stage.reach = num('reach', 0); if (q.has('stand')) stage.footing = num('stand', 2.1);
stage.resize();
await stage.dress(); while (stage.matter.waiting || stage.woods.waiting) { stage.matter.tend(8); stage.woods.tend(); await new Promise(r => setTimeout(r, 5)); }
if (stage.bounce.on) { if (q.has('open')) { const [x, z, w, d, h] = q.get('open')!.split(',').map(Number); stage.bounce.open({ id: 'out', body: 'land', x, y: 0, z, w, d, h: h || 24, ry: 0, cells: 1, closed: false, open: true }); } const t = performance.now(); do { stage.bounce.update(stage.camera.position, lamps, .3); await new Promise(r => setTimeout(r, 40)); } while (stage.bounce.waiting && performance.now() - t < 60000); stage.bounce.update(stage.camera.position, lamps, 0); stage.bounce.tag(); console.log('light', (performance.now() - t).toFixed(0), 'ms', stage.bounce.stats.join(' ')); }
for (let i = 0; i < 4; i++) { look.uFade.value = i < 2 ? 1 : 0; look.uTime.value += 1 / 60; stage.post.cut(); stage.render(); }
// bench.html?woods takes the pictures of the far trees, one by one, for tools/matter/woods.mjs.
if (q.has('woods')) { const { portrait } = await import('./render/portrait.ts'), pack = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }; (window as unknown as { portrait: (n: number) => Record<string, string> }).portrait = n => Object.fromEntries(Object.entries(portrait(stage.renderer, n, PIECES.specimen!)).map(([k, v]) => [k, pack(v)])); }
/** Another look at the same thing, for tools/shot.mjs --looks. */
(window as unknown as { again: (from: number[], to: number[], fov?: number, t?: number) => Promise<void> }).again = async (from, to, fov = 45, t) => {
  if (t !== undefined) setLight(t, num('day', 286), (q.get('weather') ?? 'fair') as Weather); const c = stage.camera; c.fov = fov; c.updateProjectionMatrix(); c.position.set(from[0], from[1], from[2]); c.lookAt(to[0], to[1], to[2]); chooseLamps(lamps, c.position, c.getWorldDirection(ahead)); const b = stage.bounce; if (b.on) { do { b.update(c.position, lamps, .3); await new Promise(r => setTimeout(r, 20)); } while (b.waiting); b.update(c.position, lamps, 0); b.tag(); }
  for (let i = 0; i < 4; i++) { look.uFade.value = i < 2 ? 1 : 0; look.uTime.value += 1 / 60; stage.post.cut(); stage.render(); }
};
(window as unknown as { ready: boolean }).ready = true;
if (!q.has('quiet')) document.querySelector('#log')!.textContent = `${q.get('piece')}  ${tris} tris  ${built.toFixed(0)}ms`;
