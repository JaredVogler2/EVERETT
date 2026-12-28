// Development only. The rehearsal room: people in the real light, standing for
// a portrait or doing anything at all.
//   people.html?s={"t":1088,"cam":{"from":[0,1.5,2],"to":[0,1.4,0],"fov":30},"figs":[{"id":4}]}
import { Color, Group, Mesh, Object3D, Vector3 } from 'three';
import { Stage } from './render/stage.ts';
import { look, setLight, type Weather } from './render/look.ts';
import { paintMaterial, toGeometry } from './render/paint.ts';
import { chooseLamps, placeLight, type PlacedLight } from './render/lamps.ts';
import { Kit, M, type V3 } from './render/kit.ts';
import { patchesOf } from './render/bounce/patches.ts';
import { PIECES, type Options } from './render/pieces/index.ts';
import MillWorker from './worker/bounce.ts?worker';
import { PROPS } from './render/props/index.ts';
import { needs, sculpt, type Sculpted, type SculptOptions } from './render/people/model.ts';
import { Shell } from './render/people/shell.ts';
import { bring, body } from './render/people/data.ts';
import { paintOf } from './render/people/ahead.ts';
import { makeFigure, type Person } from './render/people/figure.ts';
import { Hands } from './render/people/own.ts';
import { ownNeeds } from './render/people/ownarm.ts';
import { lookFor } from './render/people/lookfor.ts';
import { B } from './render/people/bones.ts';
import { CAST, LATER, type Look, type Pronoun } from './core/cast.ts';

/** Who: somebody from the cast by id, or, from 64 on, one of the residents. */
interface Who { id?: number; age?: number; look?: Partial<Look>; seed?: number; pron?: Pronoun; far?: boolean; /** 0 near, 1 middling, 2 far, or left to the distance */ level?: number; at?: V3; /** degrees */ face?: number }
type Script = [number, string, ...unknown[]][];
interface Scene {
  t?: number; day?: number; weather?: Weather; indoor?: number; reach?: number; note?: string; name?: string;
  cam?: { from: V3; to: V3; fov?: number };
  /** Look one of them in the eye instead: from how far, from which side (degrees), how much higher, and how far below the eyes to aim. */
  eye?: { who?: number; d: number; yaw?: number; up?: number; drop?: number; fov?: number; side?: number };
  lamps?: [number, number, number, number, number, number?][];
  floor?: boolean; /** a room round the origin, with a window */ room?: { w: number; d: number; h: number; c?: number }; /** pieces of the town: "name(opt=1)@x,y,z,ry" */ set?: string[]; /** a place under the open sky for the light to be worked out in */ open?: [number, number, number, number];
  /** Stand-in scenery: a floor function, boxes [w,h,d,x,y,z,color?] and dots. */ ground?: 'flat' | 'ramp' | 'stairs'; boxes?: number[][]; dots?: V3[];
  /** People in the rest pose, with movements of the face by name and eyes turned [left, down] in degrees. */
  rest?: (Who & { act?: Record<string, number>; eyes?: [number, number] })[];
  /** People who move. `do` is a list of [seconds, verb, ...]: place x y z face stance seat · walk [[x,y,z]..] gait v · turn face s · stance name seat s · clasp 0..8 · act name {..} · gaze [x,y,z] · reach hand [x,y,z] s · hold hand prop grip · speak s energy · mood {..} · stop · deck {x,z,yaw} */
  figs?: (Who & { stance?: string; seat?: number; mood?: Record<string, number>; do?: Script; sky?: number; wheel?: { y: number; z: number; r: number; tilt: number } })[];
  /** Your own hands, seen from `cam`. `do` as above, with: reach hand [x,y,z] grip {seconds,normal,roll,size} · drag hand [x,y,z] s · grip hand grip s · hold hand prop {grip,near,tilt} · leave hand s · rest {L,R} grip · cam from to */
  own?: { id?: number; age?: number; look?: Partial<Look>; seed?: number; sky?: number; do?: Script };
  /** When to look. With several times the answer is a contact sheet, and `follow` keeps the camera beside the first person. */
  at?: number; times?: number[]; cols?: number; cell?: [number, number]; follow?: boolean; clean?: boolean;
}
const RAD = Math.PI / 180, wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const stage = new Stage(document.querySelector('canvas')!, { preserve: true, mill: () => new MillWorker() }); await stage.dress();
// Uploading a sheet releases a slot for the next asynchronous bitmap decode.
// Let that promise run before asking for more, including on a fast local server.
while (stage.matter.waiting || stage.woods.waiting) {
  stage.matter.tend(8);
  stage.woods.tend();
  await wait(5);
}
stage.water.mesh.removeFromParent(); stage.water.enabled = false;
const mat = paintMaterial(), world = new Group(), folk = new Group(); stage.scene.add(world, folk); const hands = new Hands(); stage.scene.add(hands.root); hands.camera = stage.camera;

// ---------------------------------------------------------------------- places
const standing = new Map<string, Group>(); let lamps: PlacedLight[] = [], here = '';
function raise(id: string, m: ReturnType<Kit['build']>, x = 0, y = 0, z = 0, ry = 0) {
  const g = new Group(), mesh = new Mesh(toGeometry(m), mat); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); g.position.set(x, y, z); g.rotation.y = ry; world.add(g); standing.set(id, g); g.updateMatrix(); for (const l of m.lights) lamps.push(placeLight(l, x, y, z, ry));
  stage.bounce.part(id, 'land', null, patchesOf(m), m.zones, mesh.geometry.boundingBox!.clone().applyMatrix4(g.matrix), x, y, z, ry);
}
function room(r: { w: number; d: number; h: number; c?: number }) {
  const k = new Kit(5), { w, d, h } = r, t = .12; k.paint({ c: 0x7a5f45, m: M.wood, vary: .14 }).boards(w, d, 0, 0, 0, { board: .16 }); const wall = { c: r.c ?? 0xa9b2a0, m: M.wood, vary: .04 };
  k.paint(wall).box(w + t * 2, h, t, 0, 0, -d / 2 - t / 2).box(w + t * 2, h, t, 0, 0, d / 2 + t / 2, { bottom: true }).box(t, h, d, w / 2 + t / 2, 0, 0, { bottom: true });
  // a window in the wall on the left, as you look down +Z
  k.box(t, .9, d, -w / 2 - t / 2, 0, 0).box(t, h - 2.05, d, -w / 2 - t / 2, 2.05, 0, { bottom: true }).box(t, 1.15, d / 2 - .55, -w / 2 - t / 2, .9, -d / 4 - .275).box(t, 1.15, d / 2 - .55, -w / 2 - t / 2, .9, d / 4 + .275);
  k.paint({ c: 0xd8d2c2, m: M.wood, vary: .03 }).box(w + t * 2, .1, d + t * 2, 0, h, 0, { bottom: true }); k.zone('room', w, h, d, 0, 0, 0, .1, 'wood'); return k.build();
}
const FLOOR: Record<string, (x: number, z: number) => number> = { flat: () => 0, ramp: (_x, z) => Math.max(0, Math.min(3, z)) * 0.24, stairs: (_x, z) => Math.max(0, Math.min(7, Math.floor((z - 0.5) / 0.28) + 1)) * 0.175 };
function ground(s: Scene) {
  const k = new Kit(3), wood = { c: 0x8a7159, m: M.wood, vary: 0.16 }; if (s.ground === 'ramp') { k.paint(wood); for (let i = -20; i < 44; i++) { const a = i * 0.14, b = a + 0.135, y = FLOOR.ramp(0, (a + b) / 2) - 0.02; k.beam([-1.2, y, (a + b) / 2], [1.2, y, (a + b) / 2], 0.04, 0.135); } } else if (s.ground === 'stairs') { k.paint(wood).box(2.4, 0.04, 3.5, 0, -0.04, -1.25); for (let i = 0; i < 7; i++) k.box(1.6, 0.175 * (i + 1), i === 6 ? 2 : 0.28, 0, 0, 0.5 + 0.28 * i + (i === 6 ? 1 : 0.14)); } else k.paint(wood).boards(14, 10, 0, 0, 0, { board: 0.2 });
  for (const b of s.boxes ?? []) k.paint({ c: b[6] ?? 0x6f7f78, m: M.wood, vary: 0.05 }).box(b[0], b[1], b[2], b[3], b[4], b[5], { bottom: true }); for (const d of s.dots ?? []) k.paint({ c: 0xe0482a }).ball(0.012, 0.012, 0.012, d[0], d[1], d[2], 8, 6); return k.build();
}
function build(s: Scene) {
  const place = JSON.stringify([s.room, s.set, s.floor, s.open, s.lamps, s.ground, s.boxes, s.dots]); if (place === here) return; for (const [id, g] of standing) { world.remove(g); stage.bounce.stand(id, false); } standing.clear(); lamps = []; here = place;
  if (s.room) raise('room' + place, room(s.room)); else if (s.floor !== false) raise('floor' + place, ground(s));
  for (const p of s.set ?? []) { const [name, at] = p.split('@'), hit = /^([\w.]+)(?:\(([^)]*)\))?$/.exec(name)!, opt: Options = Object.fromEntries((hit[2] ?? '').split(';').filter(Boolean).map(q => { const [k, v] = q.split('='); return [k, v === undefined ? true : isNaN(Number(v)) ? v : Number(v)]; })), [x, y, z, r] = at ? at.split(',').map(Number) : [0, 0, 0, 0]; raise(p, PIECES[hit[1]](opt), x, y, z, (r || 0) * RAD); }
  for (const l of s.lamps ?? []) lamps.push({ x: l[0], y: l[1], z: l[2], r: l[3], p: l[4], c: new Color(l[5] ?? 0xffb765) });
}

// ---------------------------------------------------------------------- people
const kept = new Map<string, Sculpted>(); let shells: { shell: Shell; at: Group; made: Sculpted }[] = [], log: string[] = [];
function order(f: Who): SculptOptions { const id = f.id ?? 4, c = [...CAST, ...LATER].find(p => p.id === id), age = f.age ?? (c ? c.age > 0 ? c.age : 39 : 30), seed = f.seed ?? (c ? c.id : id * 7919); return { look: { ...(c?.look ?? lookFor(id, age, seed, f.pron)), ...f.look }, age, seed, detail: f.far ? 'far' : 'near', pron: f.pron ?? c?.pron, temper: c?.temper }; }
async function shaped(o: SculptOptions, name: string): Promise<Sculpted> { const key = JSON.stringify(o); let m = kept.get(key); if (!m) { await bring(needs(o)); body(); const t0 = performance.now(); m = sculpt(o); log.push(`${name} ${m.triangles.join('+')} ${(performance.now() - t0).toFixed(0)} ms h ${m.height.toFixed(2)}`); if (kept.size > 80) kept.clear(); kept.set(key, m); } return m; }
/** Turn a joint of somebody in the rest pose: left and down, in degrees. */
function tip(p: Shell, m: Sculpted, b: number, yaw: number, pitch: number) { const J = m.joints, ca = Math.cos(yaw * RAD), sa = Math.sin(yaw * RAD), ce = Math.cos(pitch * RAD), se = Math.sin(pitch * RAD), R = [ca, 0, -sa, sa * se, ce, ca * se, sa * ce, -se, ca * ce], x = J[b * 3], y = J[b * 3 + 1], z = J[b * 3 + 2], T = p.joints.boneMatrices!, o = b * 16; for (let q = 0; q < 3; q++) for (let r = 0; r < 3; r++) T[o + q * 4 + r] = R[q * 3 + r]; T[o + 12] = x - (R[0] * x + R[3] * y + R[6] * z); T[o + 13] = y - (R[1] * x + R[4] * y + R[7] * z); T[o + 14] = z - (R[2] * x + R[5] * y + R[8] * z); p.joints.fresh = true; }

const props = new Map<string, Group>(), propMat = paintMaterial({ double: false });
function prop(name: string, opt?: Record<string, never>): Group { const g = new Group(), built = PROPS[name] ? (PROPS[name] as (o?: unknown) => ReturnType<typeof stick>)(opt) : stick(name), m = new Mesh(toGeometry(built), propMat); m.castShadow = m.receiveShadow = true; g.add(m); for (const [k, v] of Object.entries(built.anchors)) { const o = new Object3D(); o.name = k; o.position.set(...v); g.add(o); } props.set(name, g); return g; }
function stick(name: string) { const k = new Kit(3); if (name === 'handle') k.paint({ c: 0x7a5236, m: M.wood }).beam([-0.16, 0, 0], [0.16, 0, 0], 0.025, 0.025); else if (name === 'bucket') { k.paint({ c: 0x8c8f8a, m: M.metal }).lathe([[0.1, -0.42], [0.13, -0.16]], 14); k.paint({ c: 0x55524c, m: M.metal }).beam([-0.13, -0.17, 0], [0, 0, 0], 0.006, 0.006).beam([0.13, -0.17, 0], [0, 0, 0], 0.006, 0.006); } else if (name === 'box') k.paint({ c: 0xa07a4c, m: M.wood }).box(0.4, 0.26, 0.3, 0, -0.1, 0, { bottom: true }); else k.paint({ c: 0xb06a5c }).ball(0.03, 0.03, 0.03, 0, 0, 0, 8, 6); return k.build(); }
type Cast = { fig: Person; deck: Group; script: Script; i: number };
const cast: Cast[] = [];
function act(c: Cast, verb: string, a: unknown[]) {
  const f = c.fig, v = (x: unknown) => new Vector3(...x as V3), aim = (o: Record<string, unknown> = {}) => ({ ...o, ...(o.at ? { at: v(o.at) } : {}) });
  switch (verb) {
    case 'clasp': {
      // Settle either order of the two arms in the same instant. Keep the
      // character's usual decision about when to let go on subsequent ticks.
      const way = Number(a[0]);
      if (!Number.isInteger(way) || way < 0 || way > 8) throw Error('Expected a hand position from 0 through 8');
      f.puppet.mind.rest = way;
      f.puppet.mind.restW = way ? 1 : 0;
      f.update(0); f.update(0);
      break;
    }
    case 'place': f.place(new Vector3(a[0] as number, a[1] as number, a[2] as number), (a[3] as number ?? 0) * RAD, a[4] as never, a[5] as number); break; case 'walk': f.walk((a[0] as V3[]).map(v), a[1] as never, a[2] as number); break; case 'turn': f.turn((a[0] as number) * RAD, a[1] as number); break; case 'stance': f.stance(a[0] as never, a[1] as number, a[2] as number); break; case 'stop': f.stop(); break;
    case 'act': f.act(a[0] as never, aim(a[1] as never) as never); break; case 'gaze': f.gaze(a[0] ? v(a[0]) : null); break; case 'reach': f.reach(a[0] as never, a[1] ? v(a[1]) : null, a[2] as number); break; case 'hold': f.hold(a[0] as never, a[1] ? prop(a[1] as string) : null, a[2] as never); break; case 'speak': f.speak(a[0] as number, a[1] as number, a[2] as string); break; case 'mood': f.mood(a[0] as never); break;
    case 'deck': { const d = a[0] as { x?: number; z?: number; yaw?: number }; c.deck.position.set(d.x ?? 0, 0, d.z ?? 0); c.deck.rotation.y = (d.yaw ?? 0) * RAD; break; }
    case 'ghost': f.ghost(a[0] as number); break; case 'hideHead': f.hideHead(!!a[0]); break; case 'steer': f.steer(a[0] as number); break; default: throw new Error('What is ' + verb);
  }
}
let script: Script = [], line = 0, clock = 0;
function mine(verb: string, a: unknown[]) {
  const v = (x: unknown) => new Vector3(...x as V3), h = a[0] as 'L' | 'R'; switch (verb) {
    case 'reach': { const o = (a[3] ?? {}) as Record<string, unknown>; void hands.reach(h, v(a[1]), a[2] as never, { ...o, ...(o.normal ? { normal: v(o.normal) } : {}) } as never); break; } case 'drag': void hands.drag(h, v(a[1]), a[2] as number); break; case 'grip': void hands.grip(h, a[1] as never, a[2] as number); break; case 'hold': hands.hold(h, a[1] ? prop(a[1] as string, a[3] as never) : null, a[2] as never); break; case 'leave': void hands.leave(h, a[1] as number); break;
    case 'rest': { const r = a[0] as Record<string, V3> | null; hands.rest(r && Object.fromEntries(Object.entries(r).map(([k, x]) => [k, v(x)])), a[1] as never, a[2] as never); break; } case 'cam': stage.camera.position.copy(v(a[0])); stage.camera.lookAt(v(a[1])); break; case 'tremble': hands.tremble(a[0] as number); break; default: throw new Error('What is ' + verb);
  }
}
function run(to: number) { const h = 1 / 60; while (clock < to - 1e-6) { const dt = Math.min(h, to - clock); for (const c of cast) { while (c.i < c.script.length && c.script[c.i][0] <= clock + 1e-6) { const [, verb, ...a] = c.script[c.i++]; act(c, verb, a); } c.fig.update(dt); } while (line < script.length && script[line][0] <= clock + 1e-6) { const [, verb, ...a] = script[line++]; mine(verb, a); } hands.update(dt); hands.root.updateMatrixWorld(); clock += dt; } for (const c of cast) while (c.i < c.script.length && c.script[c.i][0] <= clock + 1e-6) { const [, verb, ...a] = c.script[c.i++]; act(c, verb, a); c.fig.update(0); } }

// --------------------------------------------------------------------- pictures
/** The light of the place, before anybody looks. */
async function light() {
  chooseLamps(lamps, stage.camera.position, stage.camera.getWorldDirection(new Vector3())); if (stage.bounce.on) { const t = performance.now(); do { stage.bounce.update(stage.camera.position, lamps, .3); await wait(40); } while (stage.bounce.waiting && performance.now() - t < 40000); stage.bounce.update(stage.camera.position, lamps, 0); stage.bounce.tag(); }
  stage.sky.position.copy(stage.camera.position); look.uFade.value = 1; for (let i = 0; i < 90; i++) { stage.tend(1 / 60); if (!stage.waiting(false)) break; await wait(20); }
}
/** One photograph: the eye of the camera gets used to the light, and then the picture counts. */
function snap(n = 4) { for (let i = 0; i < n; i++) { look.uFade.value = i < n / 2 ? 1 : 0; look.uTime.value += 1 / 60; stage.post.cut(); stage.sky.position.copy(stage.camera.position); stage.render(); } }
/** Many small scenes on one sheet. */
async function show(s: Scene & { cells?: Scene[] }) {
  log = []; if (!s.cells) return one(s); const [w, h] = s.cell ?? [240, 300], cols = s.cols ?? 6, rows = Math.ceil(s.cells.length / cols), out = document.createElement('canvas'), g = out.getContext('2d')!; out.width = cols * w; out.height = rows * h;
  const { cells, ...base } = s; for (let i = 0; i < cells.length; i++) { const c = { ...base, ...cells[i] }; await one(c, [w, h]); const x = i % cols * w, y = Math.floor(i / cols) * h; g.drawImage(stage.renderer.domElement, x, y, w, h); if (c.note) { g.font = '11px monospace'; g.fillStyle = '#000a'; g.fillText(c.note, x + 6, y + 14); g.fillStyle = '#fff'; g.fillText(c.note, x + 5, y + 13); } }
  return { log: log.join(' | '), sheet: out.toDataURL('image/png') };
}
async function one(s: Scene, size?: [number, number]) {
  for (const x of shells) { x.shell.dispose(); x.at.removeFromParent(); } shells = []; for (const c of cast) { c.fig.dispose(); c.deck.removeFromParent(); } cast.length = 0; clock = 0; script = (s.own?.do ?? []).slice().sort((a, b) => a[0] - b[0]); line = 0; hands.root.visible = !!s.own; hands.hold('L', null); hands.hold('R', null); hands.rest(null);
  build(s); setLight(s.t ?? 1088, s.day ?? 286, s.weather ?? 'fair'); look.uTime.value = 12; mat.uniforms.uIndoor.value = propMat.uniforms.uIndoor.value = s.indoor ?? 1; const name = (f: Who) => [...CAST, ...LATER].find(p => p.id === (f.id ?? 4))?.key ?? 'n' + f.id;
  for (const f of s.rest ?? []) {
    const o = order(f), m = await shaped(o, name(f)), p = new Shell(m, o.look); p.level = f.level ?? 0; if (s.indoor !== undefined) p.sky(s.indoor); const g = new Group(); g.position.set(...(f.at ?? [0, 0, 0])); g.rotation.y = (f.face ?? 0) * RAD; g.add(p.node); folk.add(g); shells.push({ shell: p, at: g, made: m }); g.traverse(q => q.layers.set(1));
    if (f.act) { const w = new Float32Array(body().units.length); for (const [k, v] of Object.entries(f.act)) { const i = body().unitAt[k]; if (i === undefined) throw new Error('no unit ' + k); w[i] = v; } p.face(w); } if (f.eyes) for (const b of [B.eyeL, B.eyeR]) tip(p, m, b, f.eyes[0], f.eyes[1]);
  }
  await Promise.all(shells.map(x => x.shell.ready));
  for (const f of s.figs ?? []) {
    const o = order(f), m = await shaped(o, name(f)); await paintOf(o); const fig = makeFigure(o, m), deck = new Group(); folk.add(deck); deck.add(fig.root); fig.root.traverse(q => q.layers.set(1)); fig.groundAt = (x, z) => FLOOR[s.ground ?? 'flat'](x, z); fig.place(new Vector3(...(f.at ?? [0, 0, 0])), (f.face ?? 0) * RAD, (f.stance ?? 'stand') as never, f.seat); if (f.mood) fig.mood(f.mood); if (f.sky !== undefined || s.indoor !== undefined) fig.sky(f.sky ?? s.indoor!); if (f.wheel) fig.wheel(f.wheel);
    const shell = (fig as unknown as { shell: Shell }).shell; if (f.level !== undefined) shell.level = f.level; await shell.ready; cast.push({ fig, deck, script: (f.do ?? []).slice().sort((a, b) => a[0] - b[0]), i: 0 });
  }
  if (s.own) { const o = order(s.own); await bring(ownNeeds(o)); hands.dress(o.look, o.age, o.seed); await hands.ready; hands.sky(s.own.sky ?? s.indoor ?? 1); void hands.leave(undefined, 0.01); hands.update(0.2); hands.update(0.2); log.push('own ' + hands.triangles.join(' ')); }
  const from = new Vector3(), to = new Vector3(), cam = stage.camera; let fov = s.cam?.fov ?? 40; const aim = () => {
    const root = cast[0]?.fig.root; if (s.eye) { const i = s.eye.who ?? 0, e = s.eye, g = shells[i]?.at ?? cast[i - shells.length].fig.root, eye = shells[i]?.made.eye ?? cast[i - shells.length].fig.puppet.eye, p = new Vector3(); if (shells[i]) { p.copy(g.position); p.y += eye[1]; } else cast[i - shells.length].fig.point('eyes', p); const a = (e.yaw ?? 0) * RAD + g.rotation.y, sd = e.side ?? 0; from.set(p.x + Math.sin(a) * e.d + Math.cos(a) * sd, p.y + (e.up ?? 0), p.z + Math.cos(a) * e.d - Math.sin(a) * sd); to.set(p.x + Math.cos(a) * sd, p.y - (e.drop ?? 0), p.z + (shells[i] ? eye[2] * .4 : 0) - Math.sin(a) * sd); fov = e.fov ?? fov; }
    else if (s.cam) { from.set(...s.cam.from); to.set(...s.cam.to); if (s.follow && root) { const d = root.position.clone().sub(home); from.add(d); to.add(d); } } cam.position.copy(from); cam.lookAt(to); };
  const home = cast[0]?.fig.root.position.clone() ?? new Vector3(); aim(); cam.near = .04; cam.fov = fov; stage.reach = s.reach ?? 3; if (s.open) { const [x, z, w, d] = s.open; stage.bounce.open({ id: 'out', body: 'land', x, y: 0, z, w, d, h: 14, ry: 0, cells: 1, closed: false, open: true }); } else stage.bounce.open(null);
  if (s.times && s.times.length > 1) {
    const [w, h] = s.cell ?? [240, 300], cols = s.cols ?? Math.min(8, s.times.length), rows = Math.ceil(s.times.length / cols), out = document.createElement('canvas'), g = out.getContext('2d')!; out.width = cols * w; out.height = rows * h; stage.renderer.setPixelRatio(1); stage.resize(w, h); g.font = '11px monospace'; run(s.times[0]); aim(); cam.updateProjectionMatrix(); await light();
    s.times.forEach((t, i) => { run(t); aim(); snap(i ? 2 : 4); const x = i % cols * w, y = Math.floor(i / cols) * h; g.drawImage(stage.renderer.domElement, x, y, w, h); if (!s.clean) { g.fillStyle = '#fffc'; g.fillText(t.toFixed(2), x + 5, y + 13); } }); return { log: log.join(' | '), sheet: out.toDataURL('image/png') };
  }
  run(s.at ?? s.times?.[0] ?? 0); aim(); if (size) { stage.renderer.setPixelRatio(1); stage.resize(...size); } else stage.resize(); cam.updateProjectionMatrix(); await light(); snap(); const i = stage.renderer.info.render;
  document.querySelector('#log')!.textContent = s.note ?? ''; return { log: `${log.join(' | ')} calls ${i.calls} tris ${i.triangles}` };
}
(window as unknown as { show: typeof show }).show = show;
const q = new URLSearchParams(location.search);
if (q.has('s')) await show(JSON.parse(q.get('s')!));
(window as unknown as { ready: boolean }).ready = true;
