// What the town wrote down about its buildings, and what gets drawn of it.
// The first evening is the way it was drawn. After that, whatever is different
// has to be there in the record, and nothing is looked up or built twice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, HOUR, START } from '../src/core/clock.ts';
import type { View } from '../src/core/scene.ts';
import type { World } from '../src/core/world.ts';
import { workingBays } from '../src/content/tell.ts';
import type { Fabric, PlaceView, TownApi } from '../src/core/town/types.ts';
import { PIECES, type Options } from '../src/render/pieces/index.ts';
import { BAIT } from '../src/render/pieces/landing/plan.ts';
import { M, type Mesh } from '../src/render/kit.ts';
import { CRAFT, H, chained, shutUp, slopeAt } from '../src/render/pieces/yard/plan.ts';
import { TownSet } from '../src/play/set.ts';
import { Host, quickly } from '../src/play/host.ts';
import { LAYOUT, idOf, meaning } from '../src/play/layout.ts';
import { ROWS, kept, onRecord, recorded, SHOWS, wallsOf, type Walls } from '../src/play/walls.ts';
import { town } from './town/kit.ts';

const FAR = ['yardFar', 'landingFar', 'riseFar'], when = (y: number, d = 200, m = 1080) => at(y, d, m);
const look = (seed: number, y: number, d = 200, m = 1080): Walls => { const t = town(seed, y + 1).clone(), w = when(y, d, m); return recorded({ stage: { t: w }, t: w, beats: [] } as unknown as View, t as unknown as TownApi, new Map())[w]; };
const opts = (w: Walls | null): Map<string, Options> => new Map(kept(w));
/** Two of the places a picture shows, as they stood that day, for asking about by hand. */
const place = (o: Partial<PlaceView> & { id: string }): PlaceView => ({ spot: 'floor', kind: 'works', name: o.id, use: 'used', since: 0, event: 0, windows: 'lit', people: 0, inside: 0, who: [], whoEvent: 0, owner: { kind: 'partners', who: 0, event: 0 }, condition: 9, worn: 24, seen: { years: 0, t: 0, event: 0 }, paint: null, sign: null, added: [], ...o }) as unknown as PlaceView;
const fabric = (t: number, ...places: PlaceView[]): Fabric => ({ t, places, streets: [] }) as unknown as Fabric;

test('every name the record is handed to is a piece of the town', () => {
  const all = new Set([...LAYOUT.map(idOf), ...FAR]); for (const [id] of kept(null)) assert.ok(all.has(id), `${id} is drawn nowhere`); for (const id of FAR) assert.ok(PIECES[id], id);
});
test('no record, and everything is the way it was drawn', () => {
  for (const [id, o] of kept(null)) assert.deepEqual(o, {}, id); assert.ok(!onRecord(START + 18 * HOUR)); assert.ok(onRecord(START + 1440));
});
test('the first evening carries no record at all, and every scene after it does', async () => {
  const h = new Host(), first = await h.ask({ k: 'start', seed: 3 }); assert.deepEqual(first.walls, {}); let f = first, n = 0;
  for (let i = 0; i < 60 && f.view.scene !== 'gus1'; i++) { const a = await h.ask({ k: 'habit' }); f = await h.ask({ k: 'act', a }); for (const t of Object.keys(f.walls ?? {})) assert.ok(onRecord(Number(t)), `${f.view.key} at ${t}`); for (const b of f.view.beats) if (b.b === 'cut' && onRecord(b.t)) { n++; assert.ok(f.walls?.[b.t]?.works, `${f.view.key} is set at ${b.t} and nobody looked`); } }
  assert.equal(f.view.scene, 'gus1'); assert.ok(n > 0); assert.ok(f.walls?.[f.view.stage.t]);
});
test('it is looked up once an hour at most, however often the scene cuts', () => {
  const real = town(1, 10).clone(), t = when(9); let asked = 0, rows = 0; const spy = { fabric: (x: number) => { asked++; return real.fabric(x); }, street: (...a: Parameters<typeof real.street>) => { rows++; return real.street(...a); } } as unknown as TownApi, hours = new Map<number, Walls>();
  const v = { stage: { t }, t: t + 5, beats: [0, 3, 9, 14, 61, 64].map(m => ({ b: 'cut', t: t + m })) } as unknown as View, a = recorded(v, spy, hours); assert.equal(asked, 2); assert.equal(rows, 2 * Object.keys(ROWS).length); assert.equal(a[t], a[t + 14]); recorded(v, spy, hours); assert.equal(asked, 2); assert.equal(rows, 2 * Object.keys(ROWS).length);
});
test('nothing is built again unless something it shows is different', () => {
  // Who is up at that hour is meant to change. Nothing else is.
  const still = (o: Options | undefined) => { const w = JSON.parse(String(o?.walls ?? '{}')) as Walls; for (const k of Object.values(w)) delete k.d; return JSON.stringify([{ ...o, walls: 0 }, w]); };
  for (const seed of [1, 2, 6]) {
    const a = opts(look(seed, 9, 200)), b = opts(look(seed, 9, 200, 1200)), c = opts(look(seed, 9, 207)); let hour = 0, week = 0;
    for (const [id, o] of a) { if (still(b.get(id)) !== still(o)) hour++; if (still(c.get(id)) !== still(o)) week++; } assert.equal(hour, 0, `town ${seed}: ${hour} pieces in two hours`); assert.ok(week <= 4, `town ${seed}: ${week} pieces in a week`);
  }
});
test('a works that shut is chained up for as long as the record says so, unless a scene has somebody in there', () => {
  const t = when(20), event = 9, shut = opts(wallsOf(fabric(t, place({ id: 'works', use: 'boarded', since: when(8), event, bays: 0, sign: { text: 'ASTLEY ESTATES', event } as never, owner: { kind: 'nobody', who: 0, event } as never }))));
  const o = shut.get('hangar')!; assert.ok(shutUp(o)); assert.ok(chained(o)); assert.equal(o.sign, 'astley'); assert.equal(o.since, 9); assert.ok(chained(shut.get('yardGate')!)); assert.equal(shut.get('yardGround')!.lit, 0);
  for (const [id, said] of meaning('hangarInside', { year: 20, bays: 2, four: 'idle' })) if (id === 'hangar' || id === 'yardGate') assert.ok(!shutUp({ ...shut.get(id), ...said }), `${id} is still locked with people at work behind it`);
  const open = opts(wallsOf(fabric(t, place({ id: 'works', bays: 4 })))).get('hangar')!; assert.ok(!shutUp(open)); assert.equal(open.sign, 'works'); assert.equal(open.four, 'busy');
});
test('a concert on the sandbar cannot turn the lights back on at a boarded works', () => {
  const record = opts(wallsOf(fabric(when(15), place({ id: 'works', use: 'boarded', since: when(12), event: 9, bays: 0 }))));
  const wish = new Map(meaning('hangarInside', { year: 15, bays: 0, four: 'band', lamps: 'day' }));
  const set: TownSet = Object.assign(Object.create(TownSet.prototype), { record, wish, now: { area: 'spit' } });
  const shown = (id: string) => set['options'](LAYOUT.find(e => idOf(e) === id)!);
  for (const id of ['hangar', 'yardGate']) assert.ok(chained(shown(id)), id);
  for (const id of ['hangarInside', 'hangarInside.four', 'craft.four']) {
    assert.equal(shown(id).four, 'shut'); assert.equal(shown(id).bays, 0); assert.equal(shown(id).year, 15);
  }
  set.now.area = 'works';
  assert.equal(shown('hangarInside').four, 'band');
  for (const id of ['hangar', 'yardGate']) assert.ok(!shutUp(shown(id)), id);
  set.now.area = 'yard';
  assert.ok(chained(shown('hangar')));
  set.recall(wallsOf(fabric(when(16), place({ id: 'works', bays: 3 }))));
  assert.ok(!shutUp(shown('hangar'))); assert.equal(shown('hangarInside').four, 'band');
});
test('a name on a bench, a tree with its age, and a color go from the record to the piece that shows them', () => {
  const t = when(12), w = wallsOf(fabric(t, place({ id: 'square', added: [{ what: 'bench', name: 'Nils Czerny', years: 3, event: 4, t: when(9) }] as never }), place({ id: 'home:77', drawn: 'dell', paint: { color: 'sage', years: 2, event: 7, t: when(10) } as never, added: [{ what: 'tree', name: 'a pecan', years: 7, event: 5, t: when(5) }] as never }))), o = opts(w);
  assert.deepEqual(JSON.parse(String(o.get('landingGreen')!.walls)).square.a, [['bench', 2, 'Nils Czerny']]); assert.deepEqual(JSON.parse(String(o.get('dellHouse')!.walls)).dell, { y: 24, c: 'sage', f: 2, a: [['tree', 6, 'a pecan']] }); assert.deepEqual(o.get('gusHouse'), {});
});
test('a closing and a reopening move the aircraft with the lights, even across the river', () => {
  const count = (t: number) => t < when(4) ? 3 : t < when(9) ? 0 : t < when(15) ? 2 : 4;
  const lot = (t: number) => place({ id: 'works', bays: count(t) });
  const w = { t: when(15), town: { place: (id: string, t: number) => {
    assert.equal(id, 'works');
    return lot(t);
  } } } as unknown as World;
  for (const year of [1, 4, 9, 15]) {
    const t = when(year), fromPier = opts(wallsOf(fabric(t, lot(t))));
    const inside = new Map(meaning('hangarInside', { year, bays: workingBays(w, 0, t), four: 'band' }));
    assert.equal(inside.get('hangarInside.four')?.four, 'band');
    for (const piece of ['hangar', 'hangarInside', 'hangarInside.bays', 'craft.yellow', 'craft.island', 'craft.mail', 'craft.four']) {
      assert.equal(fromPier.get(piece)?.bays, count(t), piece);
      assert.equal(inside.get(piece)?.bays, count(t), piece);
    }
  }
  assert.equal(workingBays(w), 4);
  assert.equal(workingBays({ town: {} } as World, 0), 0);
});
test('how it already was on the first morning is never passed on as something that happened', () => {
  const t = START + 3 * 1440, w = wallsOf(fabric(t, place({ id: 'hats', use: 'empty', paint: { color: 'river', years: 9, event: 0, t: 0 } as never, sign: { text: 'PYNE & DAUGHTER HATS', event: 0 } as never }))); assert.deepEqual(w.hats, { y: 24 });
});
test('the fourth plane and its job card only go into a working bay, within the wall budget', () => {
  const build = (bays: number, four?: string) => PIECES['craft.four']({ year: 24, bays, ...(four && { four }) });
  const open = build(4), shut = build(3);
  assert.ok(open.anchors['bay4.wing'] && open.anchors['bay4.tag']);
  assert.ok(open.index.length / 3 < 6000);
  // Without its metal skin, the only thing holding the firewall on is
  // the spruce frame. Find the long edges on each side of the cockpit.
  const [x, y, z] = CRAFT.bay4, sides = new Set<number>(), p = open.position;
  for (let i = 0; i < open.index.length; i += 3) {
    const face = [open.index[i], open.index[i + 1], open.index[i + 2]].map(v => v * 3);
    if (!face.every(v => Math.abs(p[v] - x) < .6 && p[v + 1] > y + 1.35)) continue;
    if (face.some(v => Math.abs(p[v + 2] - z - 1.5) < .02) && face.some(v => Math.abs(p[v + 2] - z - 2.3) < .02))
      sides.add(Math.sign(p[face[0]] - x));
  }
  assert.deepEqual(sides, new Set([-1, 1]));
  for (const m of [shut, build(4, 'empty'), build(4, 'band'), build(4, 'shut')]) {
    assert.equal(m.anchors['bay4.tag'], undefined);
    assert.equal(m.anchors['bay4.wing'], undefined);
    assert.equal(m.index.length, shut.index.length);
  }
});
test('upstairs over the bait shop, a dark window and a vacant home are different things', () => {
  const t = when(29);
  function room(people: number, lit = false, shopOpen = true) {
    const w = wallsOf(fabric(t, place({ id: 'bait', use: shopOpen ? 'used' : 'boarded', event: 15 }),
      place({ id: 'home:2', kind: 'home', drawn: 'wren', use: people ? 'used' : 'empty', people,
        event: people ? 0 : 33, since: people ? 0 : when(28), inside: +lit, windows: lit ? 'lit' : 'dark' })));
    const opt = opts(w);
    return { near: PIECES.baitShop(opt.get('baitShop')!), far: PIECES.landingFar(opt.get('landingFar')!) };
  }
  const empty = room(0), away = room(2), home = room(2, true), one = room(1), closed = room(2, true, false);
  for (const lived of [away, home, one]) {
    for (const what of ['marks', 'floors', 'solids'] as const) assert.deepEqual(lived.near[what], empty.near[what]);
  }
  const { bay, stair } = BAIT;
  const count = (m: Mesh, inBox: (x: number, y: number, z: number, mat: number, glow: number) => boolean) => {
    let n = 0;
    for (let i = 0; i < m.position.length / 3; i++) {
      if (inBox(m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2], m.aux[i * 4] & 15, m.aux[i * 4 + 1])) n++;
    }
    return n;
  };
  for (const view of ['near', 'far'] as const) {
    const rail = (m: Mesh) => count(m, (x, y, z, mat) => mat === M.cloth && x < stair.x0 + .2 &&
      z > stair.end && z < stair.z1 && y > BAIT.floor && y < BAIT.floor + 1.2);
    assert.equal(rail(empty[view]), 0);
    assert.ok(rail(one[view]) > 0 && rail(away[view]) > rail(one[view]), view + ' has no wash on the rail');
    assert.equal(rail(away[view]), rail(home[view]));
    const light = (m: Mesh) => count(m, (x, y, z, _, glow) => x < BAIT.x0 && z > bay.z0 && z < bay.z1 &&
      y > bay.sill && y < bay.head + .01 && glow > 0);
    assert.equal(light(empty[view]), 0);
    assert.equal(light(away[view]), 0);
    assert.ok(light(home[view]) > 0 && light(closed[view]) > 0, 'the shop does not control the light upstairs');
  }
  const cloth = (m: Mesh) => count(m, (x, y, z, mat) => x < BAIT.x0 && y < bay.sill + .35 &&
    y > bay.sill && z > bay.z0 && z < bay.z1 && mat === M.cloth);
  assert.equal(cloth(away.near), 0);
  assert.ok(cloth(empty.near) > 0, 'blinds left up after the last tenant');
});

test('only Gus’s lunch puts four bowls on the cloth, within reach and clear of the ledger', () => {
  const plain = PIECES.kitchen({}), meal = PIECES.kitchen({ soup: true });
  assert.deepEqual(plain.marks, meal.marks);
  for (const field of ['position', 'color', 'aux'] as const) {
    assert.deepEqual(meal[field].subarray(0, plain[field].length), plain[field], 'the room changed with the meal');
  }
  const [book, top, middle] = meal.anchors['kitchen.table'], p = meal.position;
  const seats = Array.from({ length: 4 }, (_, i) => meal.marks['kitchen.seat' + i].at);
  const places = new Set<number>();
  const tools = seats[1];
  let bottom = Infinity, handle = -Infinity;
  for (let i = plain.position.length; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    if (z > middle + .45) {
      assert.ok(x > tools[0] + .4 && x < tools[0] + .84 && Math.abs(z - tools[2]) < .145,
        'Jo’s tools are on the bench beside her');
      bottom = Math.min(bottom, y);
      handle = Math.max(handle, y);
      continue;
    }
    assert.ok(y >= top - .002 && y <= top + .12, 'on the cloth');
    assert.ok(Math.abs(z - middle) < .39, 'on the table');
    assert.ok(Math.abs(x - book) > .213 || Math.abs(z - middle) > .16, 'clear of the open book');
    const seat = seats.findIndex(([a, , b]) => Math.hypot(x - a, z - b) < .59);
    assert.notEqual(seat, -1);
    if (y > top + .064 && y < top + .074) places.add(seat);
  }
  assert.equal(places.size, 4);
  assert.ok(Math.abs(bottom - tools[1] - meal.marks['kitchen.seat1'].h!) < .001);
  assert.ok(handle - bottom > .28 && handle - bottom < .35);
  assert.ok(meal.index.length - plain.index.length < 900 * 3);
});

test('the lining above each bank of hangar windows reaches the underside of the pitched roof', () => {
  const { position: p, index } = PIECES.hangarInside({});
  for (const z of [H.z0 + .22, H.z1 - .22]) {
    const seams = new Set<number>();
    for (let i = 0; i < index.length; i += 3) {
      const face = [index[i], index[i + 1], index[i + 2]].map(v => v * 3);
      if (!face.every(v => Math.abs(p[v + 2] - z) < .03) || !face.some(v => p[v + 1] < 8.4)) continue;
      for (const v of face) if (Math.abs(p[v + 1] - slopeAt(z) + .12) < .002) seams.add(Math.floor(p[v]));
    }
    assert.ok(seams.size >= 16, 'meeting the roof along the wall at ' + z);
  }
});
for (const [seed, y] of [[1, 18], [2, 30], [3, 34], [6, 24]] as const) test(`town ${seed} after ${y} years can be built, whole and at a price we can pay`, () => {
  const o = opts(look(seed, y)); let changed = 0;
  for (const [id, x] of o) { const usual = LAYOUT.find(e => idOf(e) === id), piece = usual?.piece ?? id, was = PIECES[piece]({ ...usual?.opt, year: y }), is = PIECES[piece]({ ...usual?.opt, year: y, ...x }); for (const n of [is.position, is.uv]) for (let i = 0; i < n.length; i++) if (!Number.isFinite(n[i])) assert.fail(`${id} has a hole in it at ${i}`); const a = was.index.length / 3, b = is.index.length / 3; if (a !== b) changed++; assert.ok(b < a * 1.45 + 6000, `${id}: ${Math.round(a)} triangles became ${Math.round(b)}`); }
  assert.ok(changed >= 5, `only ${changed} pieces look any different`);
});
test('every place with a picture is shown by some piece', () => {
  const shown = new Set([...Object.values(SHOWS).flat(), 'works', 'gate']), left = Object.keys(look(1, 18)).filter(id => !shown.has(id)); console.log('  in the record and in no picture yet:', left.join(' ')); assert.ok(left.length < 40);
});
test('looking changes nothing in the town', () => {
  const t = town(2, 10).clone(), before = t.digest(); recorded({ stage: { t: when(9) }, t: when(9), beats: [] } as unknown as View, t as unknown as TownApi, new Map()); assert.equal(t.digest(), before);
});
void quickly;
