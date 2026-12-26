// The afternoons with the walls up. The same checks as every other scene gets,
// from the player's own eyes, and three more that these were caught out by:
// nobody talks to you with their back turned, nothing happens in the dark, and
// nobody works on a thing from the other side of the room.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Vector3 } from 'three';
import { AFTERNOONS, NOON } from '../src/content/afternoons/index.ts';
import { roll } from '../src/core/dice.ts';
import { WREN } from '../src/core/evening.ts';
import { Game } from '../src/core/game.ts';
import type { Beat, View } from '../src/core/scene.ts';
import { SEALED } from '../src/play/between.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { routes, some } from './afternoons-routes.ts';
import { Theatre, type Slip } from './theatre.ts';
import { fiddle, rig } from './wander.ts';

/** What can only be done to a thing by touching it, and how far off that can be: an arm, and a step's lean. */
const TOUCH = new Set(['put', 'take', 'pull', 'push', 'press', 'write', 'type', 'hammer', 'wrench', 'sand', 'stir', 'crank', 'wind', 'drum', 'piano', 'light', 'knock', 'sweep']), ARM = 1.5;
interface House { slips: Slip[]; asks: number; lines: number; place: string; cast: Map<number, { mark: string; stance: string }>; you: { mark: string; stance: string; pid: number }; set: { missing: Set<string>; where(h: string): { at: Vector3; face: number }; top(h: string): unknown }; watch(v: View): Promise<void>; beat(b: Beat, v: View, i: number): Promise<void> }
class Front extends (Theatre as unknown as new (p: typeof PIECES) => House) {
  private black = false; private last: { t: number; place: string } | null = null; private busy = new Map<number, string>(); wrong = new Set<string>();
  override async beat(b: Beat, v: View, i: number): Promise<void> {
    await super.beat(b, v, i); const key = v.key.replace(/#\d+/, '');
    if (b.b === 'fade') this.black = b.to === 'black'; if (b.b === 'clock' && this.last) this.last.t = b.t;
    if (b.b === 'cut') { const p = this.last, near = !!p && b.t - p.t > -1.5 && b.t - p.t <= 12 && !SEALED.has(p.place) && !SEALED.has(b.place); if (!near || b.title) this.black = false; this.last = { t: b.t, place: b.place }; this.busy.clear(); }
    if (b.b === 'fade' && b.to === 'under') this.you = { mark: '', stance: 'lie', pid: this.you.pid };
    // Every place that's named has to be one, even if it's only where a sound comes from.
    if (this.place !== 'under') for (const h of [(b as { at?: unknown }).at, (b as { look?: unknown }).look, (b as { gaze?: unknown }).gaze, (b as { to?: unknown }).to]) if (typeof h === 'string' && h.includes('.') && !/^(me|under)\./.test(h)) { if (b.b === 'thing') this.set.top(h); else this.set.where(h); }
    // Nobody has any hands in the river. A saved history can be opened down there before anybody has been given a pair.
    if (b.b === 'me' && b.act && b.at && this.place === 'under') this.wrong.add(`${key}: a hand put out under the river, for ${b.at}`);
    if (b.b === 'be' && b.mark) this.busy.delete(b.who); if (b.b === 'do' && b.loop) this.busy.set(b.who, b.act);
    if ((b.b === 'me' || b.b === 'do') && b.act && b.at && TOUCH.has(b.act) && !/^me\b/.test(b.at) && this.place !== 'under') {
      const other = /^p:(\d+)$/.exec(b.at), own = b.b === 'me' ? this.you.mark : this.cast.get(b.who)?.mark, it = other ? this.cast.get(Number(other[1]))?.mark : b.at;
      if (own && it) { const p = this.set.where(own).at, q = this.set.where(it).at, d = Math.hypot(p.x - q.x, p.z - q.z); if (d > ARM) this.wrong.add(`${key}: ${b.b === 'me' ? 'you' : b.who} can’t ${b.act} ${b.at} from ${own}, ${d.toFixed(1)} m off`); }
    }
    if (this.black && (b.b === 'say' || b.b === 'see' || b.b === 'think')) this.wrong.add(`${key}: the curtain is still down: ${b.text.slice(0, 40)}`);
    if (b.b !== 'say' || b.who === this.you.pid || this.place === 'under' || this.you.stance === 'lie' || (b.via && b.via !== 'low' && b.via !== 'far')) return;
    // A person with their head under a truck can answer from there. So can one who is holding it up.
    const a = this.cast.get(b.who); if (!a || ['lie', 'crouch', 'kneel'].includes(a.stance) || this.busy.get(b.who) === 'lift') return;
    const w = this.set.where(a.mark), y = this.set.where(this.you.mark), dx = y.at.x - w.at.x, dz = y.at.z - w.at.z, d = Math.hypot(dx, dz); if (d < .3) return;
    const turned = Math.acos(Math.max(-1, Math.min(1, (Math.sin(w.face) * dx + Math.cos(w.face) * dz) / d))) * 180 / Math.PI; if (turned > 110) this.wrong.add(`${key}: ${b.as ?? b.who} at ${a.mark} has their back to ${this.you.mark} (${Math.round(turned)}°): ${b.text.slice(0, 40)}`);
  }
  check(what: string) { assert.ok(this.asks > 2, `${what} asked nothing`); assert.ok(this.lines > 3, `nobody spoke in ${what}`); assert.deepEqual([...this.set.missing], [], 'names nobody has given a place to'); assert.deepEqual(this.slips.map(s => `${s.key}: ${s.what}: ${s.detail}`), []); assert.deepEqual([...this.wrong], []); }
}
/** What another afternoon, or a life, has to have left for some of the lines to be said at all. */
const AFTER: Record<string, Record<string, string | number | boolean>[]> = {
  exclusive: [{ 'a.hidden.left': true }], flat: [{ 'a.thousand.done': true, 'a.thousand.told': true }, { 'a.thousand.done': true, 'a.thousand.told': false }], overnight: [{ 'a.thousand.cake': 'eaten' }], lowwater: [{ 'a.count.clock': true }], cabinet: [{ 'a.door.token': true }, { 'g.done': true, 'g.bay': 'shut' }],
  circle: [{ 'a.overnight.slow': true, 'a.mudflat.rope': 'post' }, { 'a.exclusive.rule': 'wait', 'a.exclusive.signed': false, 'a.mudflat.rope': 'harlan' }],
};
for (const x of AFTERNOONS) test(`${x.id}: everything on offer can be seen and reached, and whoever is talking is facing you`, async () => {
  const th = new Front(PIECES); for (const [i, flags] of [{}, ...(AFTER[x.id] ?? [])].entries()) for (const r of some(routes(x.scene, flags, i ? 40 : 400), i ? 3 : 8)) for (const v of r.views) await th.watch(v); th.check(x.id);
});
test('one after another, in any order, nothing is left standing about from the last one', async () => {
  for (const seed of [1, 2]) {
    const g = Game.create(rig(), seed, 'under', w => { Object.assign(w.story.flags, { 'w18.done': true, 'g.done': true, 'd.done': true }); w.story.keepsakes.heron = { ...w.story.keepsakes.heron, holder: WREN }; }), th = new Front(PIECES), been: string[] = [];
    for (let n = 0; n < 400 && been.length < AFTERNOONS.length; n++) {
      const v = JSON.parse(JSON.stringify(g.view)) as View; await th.watch(v); if (v.scene in NOON && !been.includes(v.scene)) been.push(v.scene); const can = v.acts.filter(a => !a.off && !a.meta), a = can.find(o => o.id === 'shelf') ?? (v.key.includes('/shelf') ? can.filter(o => o.id in NOON || o.id === 'along')[roll(can.filter(o => o.id in NOON || o.id === 'along').length, seed, 'pick', n)] : can[roll(can.length, seed, 'way', n)]); g.act(a.id, a.play ? fiddle(seed, n) : undefined);
    }
    assert.equal(been.length, AFTERNOONS.length, been.join(' ')); th.check('all of them, starting with ' + been[0]);
  }
});
test('and the new checks do catch something', async () => {
  const u = new Front(PIECES), river = JSON.parse(JSON.stringify(Game.create(rig(), 3, 'under').view)) as View; river.beats.push({ b: 'me', act: 'take', at: 'under.shelf' }); await u.watch(river); assert.equal(u.wrong.size, 1, [...u.wrong].join('; '));
  const [r] = routes('lowwater', {}, 1), th = new Front(PIECES), v = JSON.parse(JSON.stringify(r.views[0])) as View; v.beats.push({ b: 'fade', to: 'black', s: 1 }, { ...v.beats.find(b => b.b === 'cut')!, t: v.t + 4, title: undefined } as Beat, { b: 'see', text: 'Nobody can.' }); await th.watch(v); assert.equal(th.wrong.size, 1, [...th.wrong].join('; '));
  const [c] = routes('circle', {}, 1), far = new Front(PIECES), w = JSON.parse(JSON.stringify(c.views[1])) as View; w.beats.push({ b: 'me', act: 'put', at: 'floor.clock' }); await far.watch(w); assert.equal(far.wrong.size, 1, [...far.wrong].join('; '));
});
