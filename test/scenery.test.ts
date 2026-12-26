// What the scripts say about the scenery, and what they say in words, are about the same place.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { View } from '../src/core/scene.ts';
import { chalked } from '../src/content/tell.ts';
import { idOf, LAYOUT, meaning } from '../src/play/layout.ts';
import type { Options } from '../src/render/pieces/index.ts';
import { wander } from './wander.ts';

type Wish = Map<string, Options>;
const base = (id: string): Options => LAYOUT.find(e => idOf(e) === id)?.opt ?? {}, put = (m: Wish, list: [string, Options][]) => { for (const [id, o] of list) if (LAYOUT.some(e => idOf(e) === id)) m.set(id, { ...(m.get(id) ?? base(id)), ...o }); };
const plain = (m: Wish) => JSON.stringify([...m].map(([id, o]) => [id, Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1)]).sort((a, b) => String(a[0]) < String(b[0]) ? -1 : 1));
const lines = (v: View): string => v.beats.map(b => 'text' in b && b.text || '').join('\n');
/** Four people who don't know what's good for them, over sixty years, each looked at once. */
const seen: View[] = [], walks: number[] = [];
for (const [seed, from, most] of [[1, 'nell', 620], [4, 'gus1', 620], [7, 'pim3', 760], [12, 'pim3', 760], [13, 'wren18', 300]] as const) { walks.push(seen.length); try { wander(seed, from, () => false, { most, check: v => { seen.push({ ...v, stage: structuredClone(v.stage) }); } }); } catch (e) { assert.match(String(e), /never got anywhere/); } }

test('playing on into a story and opening it from a save show the same scenery', () => {
  let now: Wish = new Map(), firsts = 0;
  seen.forEach((v, i) => {
    if (walks.includes(i)) now = new Map();
    for (const b of v.beats) {
      if (b.b === 'cut') { if (b.fresh) { firsts++; now.clear(); for (const [p, o] of b.fresh) put(now, meaning(p, o)); } }
      if (b.b === 'set') put(now, meaning(b.piece, b.opt));
    }
    const kept: Wish = new Map(); for (const [p, o] of Object.entries(v.stage.sets)) put(kept, meaning(p, o as Options));
    assert.equal(plain(now), plain(kept), v.key);
  });
  assert.ok(firsts > 60, `${firsts} stories started`);
});

test('the board says what somebody would read off it', () => {
  const world = (f: Record<string, string>) => ({ story: { flags: f } }) as never;
  assert.deepEqual(chalked(world({}), 0), { note: 'raffle', over: '' });
  assert.deepEqual([0, 4, 24].map(y => chalked(world({ 'g.ride': 'voucher' }), y).note), ['both', 'carry', 'carry']);
  for (const bay of ['shut', 'night', 'crew', 'sell']) { const w = world({ 'g.told': 'board', 'g.bay': bay }); assert.equal(chalked(w, 1).note, 'none'); assert.ok(chalked(w, 1).over && chalked(w, 4).over && !chalked(w, 9).over, bay); assert.equal(chalked(world({ 'g.told': 'board', 'g.bay': bay, 'g.ride': 'voucher' }), 1).note, 'carry'); }
  assert.equal(chalked(world({ 'g.told': 'board', 'g.bay': 'house' }), 1).note, 'raffle', 'She left that till Sunday.');
  let read = 0; for (const v of seen) { const t = lines(v), h = v.stage.sets.hangarInside as { note?: string; over?: string } | undefined; if (/^RAFFLE\. /m.test(t)) { read++; assert.equal(h?.note, 'raffle', v.key); } if (/^IF WE KEEP YOU, WE CARRY YOU/m.test(t)) { read++; assert.ok(h?.note === 'both' || h?.note === 'carry', v.key); } if (/That’s Gus’s writing/.test(t)) { read++; assert.ok(h?.over && t.includes(h.over), v.key); } }
  assert.ok(read, 'Nobody read the board.');
});

test('there’s a plate on the bench once she isn’t there to sit on it', () => {
  let on = 0, off = 0; for (const v of seen) { const t = lines(v), set = (v.stage.sets.landing as { plate?: boolean } | undefined)?.plate; if (/brass plate on the back of the bench/.test(t)) assert.equal(set, true, v.key); if (/I’m eighty-six/.test(t)) assert.equal(set, false, v.key); if (v.scene === 'pim3' || v.scene === 'life') { assert.equal(typeof set, 'boolean', v.key); set ? on++ : off++; } else assert.notEqual(set, true, `${v.key}: she’s still sitting there.`); }
  assert.ok(on && off, `${on} with a plate, ${off} without`);
});

test('nobody runs with one step, and who’s in isn’t news two nights running', () => {
  let runs = 0, homes = 0; const last = new Map<number, string>(), hooks = new Map<string, number>(); let walk = -1;
  seen.forEach((v, i) => {
    if (walks.includes(i)) { walk++; last.clear(); }
    for (const b of v.beats) {
      if (b.b === 'hear' && b.cue === 'stepRun') { runs++; assert.ok((b.beats?.length ?? 0) > 2, `${v.key}: ${b.text ?? 'running'}`); assert.ok(b.beats!.every((x, k, all) => !k || x > all[k - 1]), v.key); }
      if (b.b === 'cut' && v.scene === 'life' && b.place === 'home' && b.mark === 'home.door') { const rest = v.beats.slice(v.beats.indexOf(b) + 1), end = rest.findIndex(x => x.b === 'cut'), line = rest.slice(0, end < 0 ? undefined : end).find(x => x.b === 'see' && /^[^.]* (is|are) in\.$/.test(x.text)), said = line && 'text' in line ? String(line.text) : ''; homes++; if (said) assert.notEqual(last.get(v.who), said, `${v.key}: ${said}`); last.set(v.who, said); }
      if (b.b === 'think' && /^There’s an old one on the end hook/.test(b.text)) { const k = `${walk}:${v.who}`; hooks.set(k, (hooks.get(k) ?? 0) + 1); assert.equal(hooks.get(k), 1, v.key); }
    }
  }); assert.ok(runs > 3 && homes > 12, `${runs} runs, ${homes} times home`);
});

test('what Etta signs is lying there before she signs it', () => {
  const done = seen.filter(v => /She signs for it\./.test(lines(v))); assert.ok(seen.some(v => v.key.startsWith('wren18')));
  for (const v of seen) if (v.scene === 'wren18' && v.beats.some(b => b.b === 'thing' && b.id === 'workOrder')) { const at = v.stage.things.workOrder; if (at) assert.ok(at.at === 'prep.etta' && ['three', 'signed', 'his'].includes(String(at.state)), v.key); }
  for (const v of done) { const i = v.beats.findIndex(b => b.b === 'see' && /She signs for it/.test(b.text)), j = v.beats.findIndex(b => b.b === 'thing' && b.id === 'workOrder' && b.state === 'signed'); assert.ok(j > i, v.key); }
  // When it's him that signs, the ring stays round the line.
  for (const v of seen) if (/He signs for it\. He doesn’t touch the ring\./.test(lines(v))) assert.equal(v.stage.things.workOrder?.state, 'his', v.key);
});

test('whatever’s cranked has a handle on it, and every story lived is another lamp', () => {
  const ARM: Record<string, string> = { 'mud.crank': 'winchArm', 'repair.crank': 'dynamoArm' };
  for (const v of seen) { for (const a of v.acts) if (a.play === 'crank' && a.on !== 'fair.stand') assert.ok(ARM[a.on!] && v.stage.things[ARM[a.on!]], `${v.key}: ${a.on}`); if (v.scene === 'under') { const n = Number((v.stage.sets.under as { lines?: number } | undefined)?.lines); assert.ok(n >= 14 && (n - 14) % 6 === 0, v.key); } }
});
