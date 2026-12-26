// Development only. The rehearsal room: people under any light, doing anything.
//   people.html?s={"t":1088,"cam":{"from":[0,1.5,2],"to":[0,1.4,0],"fov":30},"figs":[{"id":4}]}
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, Object3D, Vector3 } from 'three';
import { Stage } from './render/stage.ts';
import { look, setLight, type Weather } from './render/look.ts';
import { paintMaterial, toGeometry } from './render/paint.ts';
import { chooseLamps, type PlacedLight } from './render/lamps.ts';
import { Kit, M, type V3 } from './render/kit.ts';
import { Clay, rgb, type Lump } from './render/people/clay.ts';
import { plainFace, type Face } from './render/people/face.ts';
import { sculptHead } from './render/people/head.ts';
import { sculptHair } from './render/people/hair.ts';
import { sculpt } from './render/people/sculpt.ts';
import { handShape, sculptHand } from './render/people/hand.ts';
import { makeFigure, type Person } from './render/people/figure.ts';
import { Hands } from './render/people/own.ts';
import { PROPS } from './render/props/index.ts';
import { bits } from './core/dice.ts';
import { CAST } from './core/cast.ts';
import type { Look } from './core/cast.ts';

interface Scene {
  t?: number; day?: number; weather?: Weather; indoor?: number; reach?: number;
  cam: { from: V3; to: V3; fov?: number };
  lamps?: [number, number, number, number, number, number?][];
  floor?: boolean; note?: string;
  /** Look the first person in the eye instead: from how far, from which side (degrees), how much higher, and how far below the eyes to aim. */
  eye?: { d: number; yaw?: number; up?: number; drop?: number };
  /** principals by id, in the rest pose */
  rest?: { id: number; at?: V3; face?: number; age?: number; far?: boolean; look?: Partial<Look>; seed?: number }[];
  /** bare model hands, open */
  palms?: { s?: number; seg?: 6 | 12 | 16; age?: number; fem?: number; build?: number; round?: number; skin?: number; at?: V3; rot?: V3; L?: number }[];
  /** People who move. `do` is a list of [seconds, verb, ...]: place x y z face stance seat · walk [[x,y,z]..] gait v · turn face s · stance name seat s · act name {..} · gaze [x,y,z] · reach hand [x,y,z] s · hold hand prop grip · speak s energy · mood {..} · stop · deck {x,z,yaw} */
  figs?: { id?: number; age?: number; look?: Partial<Look>; seed?: number; far?: boolean; at?: V3; face?: number; stance?: string; seat?: number; mood?: Record<string, number>; do?: [number, string, ...unknown[]][]; sky?: number; wheel?: { y: number; z: number; r: number; tilt: number } }[];
  /** Your own hands, seen from `cam`. `do` as above, with: reach hand [x,y,z] grip {seconds,normal,roll,size} · drag hand [x,y,z] s · grip hand grip s · hold hand prop {grip,near,tilt} · leave hand s · rest {L,R} grip · cam from to */
  own?: { id?: number; age?: number; look?: Partial<Look>; seed?: number; sky?: number; do?: [number, string, ...unknown[]][] };
  /** Stand-in scenery: a floor function and boxes [w,h,d,x,y,z,colour?]. */
  ground?: 'flat' | 'ramp' | 'stairs'; boxes?: number[][]; dots?: V3[];
  /** When to look. With several times the answer is a contact sheet, and `follow` keeps the camera beside the first person. */
  at?: number; times?: number[]; cols?: number; cell?: [number, number]; follow?: boolean; clean?: boolean;
  heads?: { age?: number; fem?: number; build?: number; round?: number; skin?: number; hair?: number; iris?: number; at?: V3; face?: number; d?: Partial<Face>; style?: Look['style']; hat?: Look['hat']; beard?: Look['beard']; seed?: number }[];
}
const stage = new Stage(document.querySelector('canvas')!, { preserve: true });
stage.water.mesh.removeFromParent(); stage.water.enabled = false;
const mat = paintMaterial(), world = new Group(); stage.scene.add(world);

const lumpGeometry = (l: Lump) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(l.position, 3)); g.setAttribute('normal', new BufferAttribute(l.normal, 4, true)); g.setAttribute('aColor', new BufferAttribute(l.color, 4, true)); g.setAttribute('aAux', new BufferAttribute(l.aux, 4, true)); g.setAttribute('aUv', new BufferAttribute(l.uv, 2)); g.setIndex(new BufferAttribute(l.index, 1)); g.computeBoundingSphere();
  return g;
};
const FLOOR: Record<string, (x: number, z: number) => number> = { flat: () => 0, ramp: (_x, z) => Math.max(0, Math.min(3, z)) * 0.24, stairs: (_x, z) => Math.max(0, Math.min(7, Math.floor((z - 0.5) / 0.28) + 1)) * 0.175 };
const props = new Map<string, Group>(), propMat = paintMaterial({ double: false });
function prop(name: string, opt?: Record<string, never>): Group { const g = new Group(), built = PROPS[name] ? (PROPS[name] as (o?: unknown) => ReturnType<typeof stick>)(opt) : stick(name), m = new Mesh(toGeometry(built), propMat); m.castShadow = m.receiveShadow = true; g.add(m); for (const [k, v] of Object.entries(built.anchors)) { const o = new Object3D(); o.name = k; o.position.set(...v); g.add(o); } props.set(name, g); return g; }
function stick(name: string) { const k = new Kit(3); if (name === 'handle') k.paint({ c: 0x7a5236, m: M.wood }).beam([-0.16, 0, 0], [0.16, 0, 0], 0.025, 0.025); else if (name === 'bucket') { k.paint({ c: 0x8c8f8a, m: M.metal }).lathe([[0.1, -0.42], [0.13, -0.16]], 14); k.paint({ c: 0x55524c, m: M.metal }).beam([-0.13, -0.17, 0], [0, 0, 0], 0.006, 0.006).beam([0.13, -0.17, 0], [0, 0, 0], 0.006, 0.006); } else if (name === 'box') k.paint({ c: 0xa07a4c, m: M.wood }).box(0.4, 0.26, 0.3, 0, -0.1, 0, { bottom: true }); else k.paint({ c: 0xb06a5c }).ball(0.03, 0.03, 0.03, 0, 0, 0, 8, 6); return k.build(); }
type Cast = { fig: Person; deck: Group; script: [number, string, ...unknown[]][]; i: number };
const cast: Cast[] = [];
function act(c: Cast, verb: string, a: unknown[]) {
  const f = c.fig, rad = Math.PI / 180, v = (x: unknown) => new Vector3(...x as V3), aim = (o: Record<string, unknown> = {}) => ({ ...o, ...(o.at ? { at: v(o.at) } : {}) });
  switch (verb) {
    case 'place': f.place(new Vector3(a[0] as number, a[1] as number, a[2] as number), (a[3] as number ?? 0) * rad, a[4] as never, a[5] as number); break; case 'walk': f.walk((a[0] as V3[]).map(v), a[1] as never, a[2] as number); break; case 'turn': f.turn((a[0] as number) * rad, a[1] as number); break; case 'stance': f.stance(a[0] as never, a[1] as number, a[2] as number); break; case 'stop': f.stop(); break;
    case 'act': f.act(a[0] as never, aim(a[1] as never) as never); break; case 'gaze': f.gaze(a[0] ? v(a[0]) : null); break; case 'reach': f.reach(a[0] as never, a[1] ? v(a[1]) : null, a[2] as number); break; case 'hold': f.hold(a[0] as never, a[1] ? prop(a[1] as string) : null, a[2] as never); break; case 'speak': f.speak(a[0] as number, a[1] as number); break; case 'mood': f.mood(a[0] as never); break;
    case 'deck': { const d = a[0] as { x?: number; z?: number; yaw?: number }; c.deck.position.set(d.x ?? 0, 0, d.z ?? 0); c.deck.rotation.y = (d.yaw ?? 0) * rad; break; }
    case 'ghost': f.ghost(a[0] as number); break; case 'hideHead': f.hideHead(!!a[0]); break; case 'steer': f.steer(a[0] as number); break; default: throw new Error('What is ' + verb);
  }
}
const hands = new Hands(); stage.scene.add(hands.root); hands.camera = stage.camera; let script: [number, string, ...unknown[]][] = [], line = 0;
function mine(verb: string, a: unknown[]) {
  const v = (x: unknown) => new Vector3(...x as V3), h = a[0] as 'L' | 'R'; switch (verb) {
    case 'reach': { const o = (a[3] ?? {}) as Record<string, unknown>; void hands.reach(h, v(a[1]), a[2] as never, { ...o, ...(o.normal ? { normal: v(o.normal) } : {}) } as never); break; } case 'drag': void hands.drag(h, v(a[1]), a[2] as number); break; case 'grip': void hands.grip(h, a[1] as never, a[2] as number); break; case 'hold': hands.hold(h, a[1] ? prop(a[1] as string, a[3] as never) : null, a[2] as never); break; case 'leave': void hands.leave(h, a[1] as number); break;
    case 'rest': { const r = a[0] as Record<string, V3> | null; hands.rest(r && Object.fromEntries(Object.entries(r).map(([k, x]) => [k, v(x)])), a[1] as never, a[2] as never); break; } case 'cam': stage.camera.position.copy(v(a[0])); stage.camera.lookAt(v(a[1])); break; case 'tremble': hands.tremble(a[0] as number); break; default: throw new Error('What is ' + verb);
  }
}
let clock = 0;
function run(to: number) { const h = 1 / 60; while (clock < to - 1e-6) { const dt = Math.min(h, to - clock); for (const c of cast) { while (c.i < c.script.length && c.script[c.i][0] <= clock + 1e-6) { const [, verb, ...a] = c.script[c.i++]; act(c, verb, a); } c.fig.update(dt); } while (line < script.length && script[line][0] <= clock + 1e-6) { const [, verb, ...a] = script[line++]; mine(verb, a); } hands.update(dt); hands.root.updateMatrixWorld(); clock += dt; } for (const c of cast) while (c.i < c.script.length && c.script[c.i][0] <= clock + 1e-6) { const [, verb, ...a] = c.script[c.i++]; act(c, verb, a); c.fig.update(0); } }
/** Many small scenes on one sheet. */
async function show(s: Scene & { cells?: Scene[] }) {
  if (!s.cells) return stageOne(s); const [w, h] = s.cell ?? [240, 300], cols = s.cols ?? 6, rows = Math.ceil(s.cells.length / cols), out = document.createElement('canvas'), g = out.getContext('2d')!; out.width = cols * w; out.height = rows * h; stage.renderer.setPixelRatio(1);
  const { cells, ...base } = s; for (let i = 0; i < cells.length; i++) { const c = { ...base, ...cells[i] }; await stageOne(c, [w, h]); const x = i % cols * w, y = Math.floor(i / cols) * h; g.drawImage(stage.renderer.domElement, x, y, w, h); if (c.note) { g.font = '11px monospace'; g.fillStyle = '#000a'; g.fillText(c.note, x + 6, y + 14); g.fillStyle = '#fff'; g.fillText(c.note, x + 5, y + 13); } }
  return { log: `${cells.length} cells`, sheet: out.toDataURL('image/png') };
}
async function stageOne(s: Scene, size?: [number, number]) {
  for (const c of cast) c.fig.dispose(); cast.length = 0; clock = 0; world.clear(); script = (s.own?.do ?? []).slice().sort((a, b) => a[0] - b[0]); line = 0; hands.root.visible = !!s.own; hands.hold('L', null); hands.hold('R', null); hands.rest(null);
  setLight(s.t ?? 1088, s.day ?? 286, s.weather ?? 'fair');
  look.uTime.value = 12; mat.uniforms.uIndoor.value = s.indoor ?? 1;
  let tris = 0; const log: string[] = [];
  if (s.floor !== false) {
    const k = new Kit(3); if (s.ground === 'ramp') { k.paint({ c: 0x8a7159, m: M.wood, vary: 0.16 }); for (let i = -20; i < 44; i++) { const a = i * 0.14, b = a + 0.135; k.beam([-1.2, FLOOR.ramp(0, (a + b) / 2) - 0.02, (a + b) / 2], [1.2, FLOOR.ramp(0, (a + b) / 2) - 0.02, (a + b) / 2], 0.04, 0.135); } } else if (s.ground === 'stairs') { k.paint({ c: 0x8a7159, m: M.wood, vary: 0.16 }).box(2.4, 0.04, 3.5, 0, -0.04, -1.25); for (let i = 0; i < 7; i++) k.box(1.6, 0.175 * (i + 1), i === 6 ? 2 : 0.28, 0, 0, 0.5 + 0.28 * i + (i === 6 ? 1 : 0.14)); } else k.paint({ c: 0x8a7159, m: M.wood, vary: 0.16 }).boards(14, 10, 0, 0, 0, { board: 0.2 });
    for (const b of s.boxes ?? []) k.paint({ c: b[6] ?? 0x6f7f78, m: M.wood, vary: 0.05 }).box(b[0], b[1], b[2], b[3], b[4], b[5], { bottom: true }); for (const d of s.dots ?? []) k.paint({ c: 0xe0482a }).ball(0.012, 0.012, 0.012, d[0], d[1], d[2], 8, 6);
    const m = new Mesh(toGeometry(k.build()), mat); m.receiveShadow = true; world.add(m);
  }
  for (const f of s.rest ?? []) {
    const c = CAST.find(p => p.id === f.id) ?? CAST[2], t0 = performance.now(), r = sculpt({ look: { ...c.look, ...f.look }, age: f.age ?? c.age, seed: f.seed ?? f.id, detail: f.far ? 'far' : 'near' }), ms = performance.now() - t0;
    tris += r.lump.index.length / 3; log.push(`${c.key} ${r.lump.index.length / 3} tris ${r.lump.position.length / 3} v ${ms.toFixed(1)} ms h ${r.height.toFixed(2)}`);
    const m = new Mesh(lumpGeometry(r.lump), mat); m.castShadow = m.receiveShadow = true; m.position.set(...(f.at ?? [0, 0, 0])); m.rotation.y = (f.face ?? 0) * Math.PI / 180; world.add(m);
  }
  for (const h of s.palms ?? []) {
    const k = new Clay(), sd = h.s ?? 1, L = h.L ?? 190; sculptHand(k, { seg: h.seg ?? 16, s: sd, shape: handShape(L, h.age ?? 34, h.fem ?? 0, h.build ?? 0.5, h.round ?? 0.3), skin: rgb(h.skin ?? 0xd6a583), wrist: [14, 34], bind: () => {}, place: (a, c, n, o) => { o[0] = -c * sd / 1000; o[1] = (a - L / 2) / 1000; o[2] = -n / 1000; } });
    tris += k.ni / 3; const m = new Mesh(lumpGeometry(k.fire()), mat); m.castShadow = m.receiveShadow = true; m.position.set(...(h.at ?? [0, 1.5, 0])); const r = h.rot ?? [0, 0, 0]; m.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180, 'YXZ'); world.add(m);
  }
  for (const h of s.heads ?? []) {
    const k = new Clay(), q = { ...plainFace(h.age ?? 34, h.fem ?? 0, h.build ?? 0.5, h.round ?? 0.3), ...h.d };
    const head = sculptHead(k, q, { skin: rgb(h.skin ?? 0xd6a583), hair: rgb(h.hair ?? 0x5a3a26), iris: rgb(h.iris ?? 0x5a3a22), fem: h.fem ?? 0, kid: (h.age ?? 34) < 12 ? 1 : 0, old: Math.max(0, ((h.age ?? 34) - 46) / 38), stubble: h.beard ? 1 : 0, lash: h.fem ? 1 : 0.4 });
    if (h.style) sculptHair(k, head, { style: h.style, color: rgb(h.hair ?? 0x5a3a26), skin: rgb(h.skin ?? 0xd6a583), age: h.age ?? 34, fem: h.fem ?? 0, hat: h.hat, beard: h.beard, rnd: n => bits(h.seed ?? 1, 'hair', n) / 4294967296, tie: rgb(0xb06a5c), near: true });
    tris += k.ni / 3;
    const g = lumpGeometry(k.fire()), m = new Mesh(g, mat); m.scale.setScalar(0.001); m.castShadow = m.receiveShadow = true;
    m.position.set(...(h.at ?? [0, 1.6, 0])); m.rotation.y = (h.face ?? 0) * Math.PI / 180; world.add(m);
  }
  for (const f of s.figs ?? []) {
    const c = CAST.find(p => p.id === (f.id ?? 4))!, t0 = performance.now(), fig = makeFigure({ look: { ...c.look, ...f.look }, age: f.age ?? c.age, seed: f.seed ?? c.id, detail: f.far ? 'far' : 'near' }), deck = new Group(); tris += fig.triangles; log.push(`${c.key} ${fig.triangles} tris ${(performance.now() - t0).toFixed(1)} ms`);
    world.add(deck); deck.add(fig.root); fig.groundAt = (x, z) => FLOOR[s.ground ?? 'flat'](x, z); const at = f.at ?? [0, 0, 0]; fig.place(new Vector3(...at), (f.face ?? 0) * Math.PI / 180, (f.stance ?? 'stand') as never, f.seat); if (f.mood) fig.mood(f.mood); if (f.sky !== undefined) fig.sky(f.sky); if (f.wheel) fig.wheel(f.wheel); cast.push({ fig, deck, script: (f.do ?? []).slice().sort((a, b) => a[0] - b[0]), i: 0 });
  }
  if (s.own) { const c = CAST.find(p => p.id === (s.own!.id ?? 3))!; hands.dress({ ...c.look, ...s.own.look }, s.own.age ?? c.age, s.own.seed ?? c.id); hands.sky(s.own.sky ?? 1); void hands.leave(undefined, 0.01); hands.update(0.2); hands.update(0.2); log.push('own ' + hands.triangles.join(' ')); }
  const lamps: PlacedLight[] = (s.lamps ?? []).map(l => ({ x: l[0], y: l[1], z: l[2], r: l[3], p: l[4], c: new Color(l[5] ?? 0xffb765) }));
  stage.camera.fov = s.cam.fov ?? 40; stage.camera.position.set(...s.cam.from); stage.camera.lookAt(new Vector3(...s.cam.to)); stage.camera.updateProjectionMatrix();
  chooseLamps(lamps, stage.camera.position, stage.camera.getWorldDirection(new Vector3()));
  stage.reach = s.reach ?? 6; const root = cast[0]?.fig.root, home = root ? root.position.clone() : new Vector3(), from = new Vector3(...s.cam.from), to = new Vector3(...s.cam.to), aim = () => { if (!s.follow || !root) return; const d = root.position.clone().sub(home); stage.camera.position.copy(from).add(d); stage.camera.lookAt(to.clone().add(d)); };
  if (s.times && s.times.length > 1) {
    const [w, h] = s.cell ?? [240, 300], cols = s.cols ?? Math.min(8, s.times.length), rows = Math.ceil(s.times.length / cols), out = document.createElement('canvas'), g = out.getContext('2d')!; out.width = cols * w; out.height = rows * h; stage.renderer.setPixelRatio(1); stage.resize(w, h); g.font = '11px monospace'; let first = true;
    s.times.forEach((t, i) => { run(t); aim(); if (first) { stage.render(); first = false; } stage.render(); const x = i % cols * w, y = Math.floor(i / cols) * h; g.drawImage(stage.renderer.domElement, x, y, w, h); if (!s.clean) { g.fillStyle = '#fffc'; g.fillText(t.toFixed(2), x + 5, y + 13); } });
    return { log: log.join('\n'), sheet: out.toDataURL('image/png') };
  }
  if (s.eye && cast[0]) { const f = cast[0].fig, a = (s.eye.yaw ?? 0) * Math.PI / 180 + f.root.rotation.y, y = f.puppet.eye[1], p = f.root.position; from.set(p.x + Math.sin(a) * s.eye.d, p.y + y + (s.eye.up ?? 0), p.z + Math.cos(a) * s.eye.d); to.set(p.x, p.y + y - (s.eye.drop ?? 0), p.z); stage.camera.position.copy(from); stage.camera.lookAt(to); chooseLamps(lamps, stage.camera.position, stage.camera.getWorldDirection(new Vector3())); }
  run(s.at ?? s.times?.[0] ?? 0); aim();
  if (size) stage.resize(...size); else stage.resize(); stage.render(); stage.render();
  document.querySelector('#log')!.textContent = s.note === '' ? '' : `${s.note ?? ''} ${tris} tris`;
  return { log: log.join('\n') };
}
void Object3D;
(window as unknown as { show: typeof show }).show = show;
const q = new URLSearchParams(location.search);
if (q.has('s')) await show(JSON.parse(q.get('s')!));
(window as unknown as { ready: boolean }).ready = true;
