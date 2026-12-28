#!/usr/bin/env node
// Compare archived trees under the same node_modules. The cost of posing a
// body includes the attached instrument, hands and world matrices. No GL,
// stage, crowd, audio, asset loading or timing of the game loop.
// node tools/people/phrase.mjs .cache/control .cache/retake
// node tools/people/phrase.mjs --meal .cache/control .cache/retake
// node tools/people/phrase.mjs --fair .cache/control .cache/retake
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';

async function ensemble(root, scene) {
  const load = file => import(pathToFileURL(resolve(root, 'src', file + '.ts')));
  const { makeFigure } = await load('render/people/figure');
  const { castId, principal } = await load('core/cast');
  if (scene === 'fair') {
    const { Theatre } = await import(pathToFileURL(resolve(root, 'test/theatre.ts')));
    const { fair, fairCrank, contestBird } = await load('render/pieces/landing/fair');
    const { Actors } = await load('play/actors');
    const { Pulse } = await load('play/pulse');
    const set = new Theatre({ fair, fairCrank, fairHeron: contestBird }).set;
    await set.scene('fair', 18, [['fair', { stage: 'during' }]]);
    set.still = false;
    const c = principal(castId('wren')), look = name => set.where(name).at.clone();
    const actors = new Actors(set, makeFigure, new Pulse(), look);
    actors.people = { [c.id]: { ...c, age: c.age + 18, seed: Math.imul(c.id, 2654435761) >>> 0 } };
    const { fig } = actors.put(c.id, 'fair.crank', { act: 'crank', at: 'fair.handle' });
    const eye = look('from.fair').add(new Vector3(0, 1.5, 0));
    // The bike arm is driven by the cast member and followed in world space.
    return { root, players: [{ update: dt => actors.update(dt, eye), root: fig.root, dispose: () => actors.dispose() }] };
  }
  if (scene === 'meal') {
    const { kitchen } = await load('render/pieces/yard/kitchen');
    const { Actors } = await load('play/actors');
    const { Pulse } = await load('play/pulse');
    const room = kitchen({ soup: true }), paint = new MeshBasicMaterial();
    const actors = new Actors({ paint }, makeFigure, new Pulse(), () => new Vector3(...room.anchors['kitchen.table']));
    const diners = ['kit', 'jo', 'hollis', 'dell'].map((who, i) => {
      const c = principal(castId(who)), mark = 'kitchen.seat' + i, seat = room.marks[mark];
      const f = makeFigure({ look: c.look, age: c.age + 1, pron: c.pron,
        seed: Math.imul(c.id, 2654435761) >>> 0, detail: 'near' });
      f.place(new Vector3(...seat.at), seat.face, 'sit', seat.h);
      const toward = room.marks[i % 2 ? 'kitchen.head' : 'kitchen.seat' + (i + 1)];
      f.gaze(new Vector3(...toward.at).add(new Vector3(0, 1.2, 0)));
      actors.cast.set(c.id, { pid: c.id, fig: f, stance: 'sit', mark });
      actors.act(c.id, 'eat', undefined, true);
      return f;
    });
    return { root, players: diners };
  }
  const { PROPS } = await load('render/props/index');
  const { ferryHouse } = await load('render/pieces/ferry');
  const { spit } = await load('render/pieces/rise/river');

  function prop(name) {
    const { position, index, anchors } = PROPS[name]();
    const group = new Group(), mesh = new BufferGeometry();
    mesh.setAttribute('position', new BufferAttribute(position, 3));
    mesh.setIndex(new BufferAttribute(index, 1));
    group.add(new Mesh(mesh));
    for (const [name, at] of Object.entries(anchors)) {
      const obj = new Object3D(); obj.name = name; obj.position.set(...at); group.add(obj);
    }
    return group;
  }

  function actor(name, mark, barefoot) {
    const p = principal(castId(name));
    const look = barefoot ? { ...p.look, feet: 'barefoot', feetC: p.look.skin, bag: undefined } : p.look;
    const f = makeFigure({ look, age: p.age + (barefoot ? 15 : 0), pron: p.pron,
      seed: Math.imul(p.id, 2654435761) >>> 0, detail: 'near' });
    f.place(new Vector3(...mark.at), mark.face, mark.pose, mark.h);
    return f;
  }

  const ferry = ferryHouse(), dell = actor('dell', ferry.marks['ferry.dell'], false);
  dell.gaze(new Vector3(150, 4, 5));
  dell.act('drum', { at: new Vector3(...ferry.anchors['ferry.dellRail']), loop: true, taps: [0, .42, .63, 1.04] });
  const { marks, anchors } = spit({ height: 1, concert: true });
  const eyes = (mark, h) => new Vector3(...marks['spit.' + mark].at).add(new Vector3(0, h, 0));
  const band = [
    ['osric', 'o', 'tuba', 'tubaPlayed', new Vector3(...anchors['spit.drum'])],
    ['cass', 'c', 'brushes', 'casePlayed', eyes('mike', 1.6)],
    ['bix', 'b', 'clarinet', 'clarinet', eyes('c', 1.2)],
    ['june', 'mike', 'sing', null, eyes('drummer', 1.3)],
  ].map(([name, mark, act, instrument, at]) => {
    const f = actor(name, marks['spit.' + mark], true);
    if (instrument) {
      f.hold('R', prop(instrument));
      if (!f.puppet.play) throw Error(name + ' has no instrument');
    }
    if (act === 'brushes') { f.hold('L', prop('brush')); f.hold('R', prop('brush')); }
    f.gaze(at);
    return { f, act };
  });
  return { root, dell, band };
}

const roots = process.argv.slice(2), solo = ['--meal', '--fair'].includes(roots[0]) ? roots.shift().slice(2) : null;
if (!roots.length) throw Error('Give one or more source directories');
const casts = [];
for (const root of roots) casts.push(await ensemble(root, solo));
const count = 660, warm = 1200, runs = 8;
function measure(players, frames) {
  const start = process.threadCpuUsage();
  for (let i = 0; i < frames; i++) for (const f of players) {
    f.update(1 / 30);
    f.root.updateMatrixWorld(true);
  }
  const { user, system } = process.threadCpuUsage(start);
  return (user + system) / frames;
}
const report = { node: process.version, fps: 30, count, warm, runs, unit: 'main thread CPU microseconds per update' };
for (const scene of solo ? [solo] : ['rail', 'rest', 'playing']) {
  const rows = casts.map(({ root, dell, band, players: fixed }) => {
    const players = fixed ?? (scene === 'rail' ? [dell] : band.map(({ f, act }) => {
      f.act(act + (scene === 'rest' ? 'Rest' : ''), { loop: true });
      return f;
    }));
    measure(players, warm);
    return { root, players, values: [] };
  });
  // Balance which build runs first. Keep all samples.
  for (let i = 0; i < runs; i++) {
    for (const row of rows) row.values.push(measure(row.players, count));
    rows.reverse();
  }
  report[scene] = rows.map(({ root, values }) => {
    const all = [...values].sort((a, b) => a - b);
    return { root, median: (all[runs / 2 - 1] + all[runs / 2]) / 2, values };
  });
}
for (const { dell, band, players } of casts) {
  for (const fig of players ?? [dell, ...band.map(({ f }) => f)]) fig.dispose();
}
console.log(JSON.stringify(report, null, 2));
