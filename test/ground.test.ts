// Walks the real town with no screen: every named place can be stood on, and
// you can get to it on foot from somewhere you have a reason to be.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PIECES } from '../src/render/pieces/index.ts';
import { ALIAS, dress, LAYOUT, type Area } from '../src/play/layout.ts';
import { deck, Ground, GIRTH, inward, outward, STEP, type Deck } from '../src/play/ground.ts';
import { BERTH, boatAt, busAt, freightAt, plank } from '../src/play/ride.ts';
import type { V3 } from '../src/render/kit.ts';

function town(at: 'west' | 'east' = 'west') {
  const g = new Ground(), decks: Record<string, Deck> = { land: deck('land'), ferry: deck('ferry'), launch: deck('launch'), bus: deck('bus') }, of = (a: Area) => a === 'ferry' || a === 'launch' || a === 'bus' ? a : 'land';
  for (const id of Object.keys(decks)) { const parts = LAYOUT.filter(e => of(e.area) === id && PIECES[e.piece]).map(entry => ({ entry, cut: PIECES[entry.piece](entry.opt) })); dress(decks[id], parts); if (!parts.length) decks[id].off = true; }
  Object.assign(decks.ferry, { x: BERTH.ferry[at].x, z: BERTH.ferry[at].z }); Object.assign(decks.launch, { x: BERTH.launch[at].x, z: BERTH.launch[at].z }); const b = busAt(undefined, 0); Object.assign(decks.bus, { x: b.x, y: 2.1, z: b.z, ry: b.ry });
  for (const d of Object.values(decks)) g.add(d);
  g.add({ ...plank(at), off: false });
  const where = (name: string): V3 => { for (const d of Object.values(decks)) { const m = d.marks[name] ?? d.marks[ALIAS[name] ?? '']; if (m) { const w = outward(d, ...m.at), f = g.floor(w[0], w[2], w[1] + .3); return [w[0], f?.y ?? w[1], w[2]]; } } throw new Error('Nothing is called ' + name); };
  return { g, decks, where };
}
const length = (w: V3[]) => { let l = 0; for (let i = 1; i < w.length; i++) l += Math.hypot(w[i][0] - w[i - 1][0], w[i][2] - w[i - 1][2]); return l; };
/** Take a planned route with real strides and see where it ends. */
function walk(g: Ground, way: V3[]): V3 { const p = { x: way[0][0], y: way[0][1], z: way[0][2] }; for (let i = 1; i < way.length; i++) for (let n = 0; n < 4000; n++) { const dx = way[i][0] - p.x, dz = way[i][2] - p.z, l = Math.hypot(dx, dz); if (l < .08) break; const s = Math.min(l, .1), x = p.x, z = p.z; if (!g.stride(p, dx / l * s, dz / l * s) || Math.hypot(p.x - x, p.z - z) < 1e-4) break; } return [p.x, p.y, p.z]; }

test('every place with a name has a floor under it, and stands clear of the furniture', () => {
  const { g, decks } = town(), bad: string[] = [];
  for (const d of Object.values(decks)) for (const [name, m] of Object.entries(d.marks)) {
    const w = outward(d, ...m.at), f = g.floor(w[0], w[2], w[1] + .3); if (!f) { bad.push(name + ' hangs in the air'); continue; } const seat = m.pose === 'sit' || m.pose === 'perch' ? Math.abs(f.y - w[1] - m.h) : 9; if (Math.abs(f.y - w[1]) > .34 && seat > .12) bad.push(`${name} is ${(w[1] - f.y).toFixed(2)} m off its floor`);
    if (m.pose === 'stand' && g.open(w[0], w[2], f.y + .05) === null) bad.push(name + ' is inside something');
  }
  assert.deepEqual(bad, []);
});
test('a missed ferry can be walked: gate, pier, gangway, deck, steps, wheelhouse', () => {
  // Jo needs room to pass Kit, including the first step off her mark.
  // With 67 cm between the foot paths their eyes came within 21 cm.
  const quay = town();
  for (const [from, wait, to] of [['pier.launchJo', 'pier.launchKit', 'launch.seat1'], ['pier.jo', 'pier.kit', 'ferry.next'],
    ['pier.launchJo', 'pier.byBollard', 'launch.seat1'], ['pier.launchKit', 'pier.byBollard', 'launch.seat1']]) {
    const [x, , z] = quay.where(wait), path = quay.g.way(quay.where(from), quay.where(to));
    assert.ok(path.length >= 2);
    for (let i = 1; i < path.length; i++) {
      const [a, , b] = path[i - 1], u = path[i][0] - a, v = path[i][2] - b;
      const at = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
      const gap = Math.hypot(x - a - at * u, z - b - at * v);
      assert.ok(gap > .85, `${from} passes ${wait} by only ${gap.toFixed(2)} m on the way to ${to}`);
    }
  }
  const { g, where } = quay, legs: [string, string, number, number][] = [['crossing.kit', 'pier.head', 40, 75], ['pier.head', 'ferry.gang', 1, 9], ['ferry.gang', 'ferry.steps', 6, 40], ['ferry.steps', 'ferry.nell', 2, 9], ['ferry.nell', 'crossing.jo', 50, 110]];
  for (const [a, b, least, most] of legs) { const way = g.way(where(a), where(b)), end = walk(g, way), to = where(b), l = length(way); assert.ok(Math.hypot(end[0] - to[0], end[2] - to[2]) < .5 && Math.abs(end[1] - to[1]) < .5, `${a} to ${b} ends at ${end.map(n => n.toFixed(1))}, wanted ${to.map(n => n.toFixed(1))}`); assert.ok(l >= least && l <= most, `${a} to ${b} is ${l.toFixed(1)} m`); }
});
test('a route never goes through a wall, over a rail or up a wall', () => {
  const { g, where } = town(); for (const [a, b] of [['pier.head', 'ferry.nell'], ['ferry.stern', 'ferry.steps'], ['crossing.kit', 'pier.end']] as const) {
    let w: V3[]; try { w = g.way(where(a), where(b)); } catch { continue; } for (let i = 1; i < w.length; i++) { const l = Math.hypot(w[i][0] - w[i - 1][0], w[i][2] - w[i - 1][2]); let y = w[i - 1][1]; for (let s = 0; s <= l; s += .2) { const k = l ? s / l : 0, h = g.open(w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k, w[i - 1][2] + (w[i][2] - w[i - 1][2]) * k, y); assert.notEqual(h, null, `${a} to ${b} is blocked near ${w[i].map(n => n.toFixed(1))}`); assert.ok(Math.abs(h! - y) <= STEP + .11); y = h!; } }
  }
});
test('a body never ends a stride inside something, wherever it blunders', () => {
  const { g, where } = town(); let r = 7; const rand = () => (r = r * 48271 % 2147483647) / 2147483647;
  for (const from of ['pier.head', 'ferry.nell', 'ferry.steps']) { const s = where(from), p = { x: s[0], y: s[1], z: s[2] }; let a = rand() * 6.28; for (let i = 0; i < 1500; i++) { if (i % 9 === 0) a += (rand() - .5) * 2.6; g.stride(p, Math.sin(a) * .11, Math.cos(a) * .11); const f = g.floor(p.x, p.z, p.y); assert.ok(f && Math.abs(f.y - p.y) < .02, `lost the floor near ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); const q = { ...p }; g.clear(q); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < GIRTH * .6, `stuck in something at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}`); } }
});
test('a deck carries its people: the same spot, wherever the boat has got to', () => {
  const { g, decks } = town(), d = decks.ferry, spot = d.marks['ferry.nell'].at; for (const t of [0, 2, 4.5, 7, 9]) { const p = boatAt('ferry', { leaves: 0, arrives: 9, from: 'west' }, t); Object.assign(d, { x: p.x, z: p.z, ry: p.ry }); const w = outward(d, ...spot), f = g.floor(w[0], w[2], w[1] + .2); assert.equal(f?.deck, d); const back = inward(d, ...w); assert.ok(Math.hypot(back[0] - spot[0], back[2] - spot[2]) < 1e-9); }
});
test('boats keep to the water and end up where they said', () => {
  for (const id of ['ferry', 'launch'] as const) for (const from of ['west', 'east'] as const) {
    const trip = { leaves: 10, arrives: id === 'ferry' ? 19 : 26, from }, to = from === 'west' ? 'east' : 'west'; let last = boatAt(id, trip, 10); assert.deepEqual([last.x, last.z], [BERTH[id][from].x, BERTH[id][from].z]);
    for (let t = 10; t <= trip.arrives; t += .01) { const p = boatAt(id, trip, t), v = Math.hypot(p.x - last.x, p.z - last.z) / .6; assert.ok(v < 3.4, `${id} jumps at ${t.toFixed(2)}`); let turn = Math.abs(p.ry - last.ry) % (Math.PI * 2); turn = Math.min(turn, Math.PI * 2 - turn); assert.ok(turn < .11, `${id} spins at ${t.toFixed(2)}`); last = p; }
    const end = boatAt(id, trip, trip.arrives); assert.deepEqual([end.x, end.z], [BERTH[id][to].x, BERTH[id][to].z]);
  }
});
test('the freight blocks the crossing until exactly the minute it is clear', () => {
  const trip = { leaves: 4, arrives: 13, from: 'north' }, cars: { z: number; kind: never; n: number }[] = []; const blocked = (t: number) => { freightAt(trip, t, cars as never); return cars.some(c => Math.abs(c.z) < 7.3); };
  assert.equal(blocked(3.9), false); for (let t = 6; t < 12.98; t += .02) assert.equal(blocked(t), true, 'a hole in the train at ' + t.toFixed(2)); assert.equal(blocked(13.02), false);
});

test('you go around whoever is in the way, wherever there is floor to do it on', () => {
  // Along the front of the piano bench in the Landing. The bench is on one side, and the rest of the room is on the other.
  const { g, where } = town(), y = where('hall.finch')[1], z = 34.05, way = g.way([233.2, y, z], [236.4, y, z]), head: V3 = [234.8, y + 1.55, z - .05];
  const near = (w: V3[]) => { let d = 9; for (let i = 1; i < w.length; i++) for (let k = 0; k <= 60; k++) d = Math.min(d, Math.hypot(w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k / 60 - head[0], w[i - 1][2] + (w[i][2] - w[i - 1][2]) * k / 60 - head[2])); return d; };
  const round = g.past(way, [head]);
  assert.ok(near(way) < .1, 'the straight way goes through somebody'); assert.ok(near(round) > .5, `and this one ${near(round).toFixed(2)} m from them`); assert.deepEqual([round[0], round.at(-1)], [way[0], way.at(-1)]);
  for (let i = 1; i < round.length; i++) assert.ok(g.clearWay(round[i - 1], round[i]), 'on open floor, not over the bench'); assert.ok(round[1][2] < z, 'so it’s the side with the room on it');
  assert.deepEqual(g.past(way, []), way); assert.deepEqual(g.past(way, [[head[0], head[1] + 3, head[2]]]), way, 'somebody upstairs is in nobody’s way');
  assert.deepEqual(g.past(way, [head, [head[0], head[1], head[2] - .62]]), way, 'and with no gap at all you push through');
});
