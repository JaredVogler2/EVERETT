// The page's end of the line to the game: a worker that runs, one that cannot be
// started, one that dies before it has said a word, one that dies in the middle,
// and a long question that is called off. The worker here is a stand-in with a
// real game behind it, and everything it says goes through the same copying.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Host, type Request } from '../src/play/host.ts';
import { Link } from '../src/play/link.ts';
import { wander } from './wander.ts';

interface Note { id: number; ask?: Request; stop?: boolean }
/** Does what src/worker/host.ts does, and can be made to fail. `after` is how many answers it gives first; 0 is a script that would not load. */
class Thread {
  onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: { message: string; preventDefault: () => void }) => void) | null = null; up = true; heard: string[] = []; working = 0; most = 0; given = 0;
  private host = new Host(); private after: number;
  constructor(after = Infinity) { this.after = after; setTimeout(() => (after ? this.say({ id: 0, ok: 'here' }) : this.fail()), 5); }
  private say(m: unknown): void { if (this.up) this.onmessage?.({ data: structuredClone(m) }); }
  private fail(): void { if (this.up) { this.onerror?.({ message: 'it stopped', preventDefault: () => {} }); this.up = false; } }
  terminate(): void { this.up = false; }
  postMessage(m: Note): void {
    const { id, ask, stop } = structuredClone(m); if (!this.up || !this.after) return; if (stop) { this.host.stop(id); return; } this.heard.push(ask!.k);
    this.host.ask(ask!, id, (done, of, say) => { this.working = id; this.say({ id, done, of, say }); }).then(ok => { this.say({ id, ok }); if (++this.given >= this.after) this.fail(); }, (e: Error) => this.say({ id, no: e.message, kind: e.name }));
  }
}
const on = (t: Thread): Worker => t as unknown as Worker;
/** Six answers of the first evening, each of them whatever Nell would do, and what the town comes to. */
async function some(l: Link): Promise<string> { await l.ask({ k: 'start', seed: 3 }); for (let i = 0; i < 6; i++) await l.ask({ k: 'act', a: await l.ask({ k: 'habit' }) }); return l.ask({ k: 'digest' }); }
const plain = some(new Link(null));

test('with a worker, without one, with one that will not start, and with one that dies before it says anything: the same evening', async () => {
  const good = new Link(() => on(new Thread())), none = new Link(() => { throw new Error('not allowed here'); }), dead = new Link(() => on(new Thread(0)));
  assert.equal(good.threaded, true); assert.equal(none.threaded, false); let trouble = 0; dead.ontrouble = () => { trouble++; };
  // What was asked before anybody knew it was dead is asked again, in the same order.
  const all = await Promise.all([some(good), some(none), some(dead)]); assert.deepEqual(all, Array(3).fill(await plain)); assert.equal(dead.threaded, false); assert.equal(trouble, 0, 'nobody has to be told');
});
test('it is asked faster than it can answer: one at a time, in the order they were asked', async () => {
  const t = new Thread(), l = new Link(() => on(t)), order: number[] = []; const asks: Request[] = [{ k: 'start', seed: 3 }, { k: 'habit' }, { k: 'digest' }, { k: 'histories' }, { k: 'habit' }, { k: 'save' }, { k: 'digest' }, { k: 'crowd', spots: ['landing'], t: 0, most: 4 }, { k: 'digest' }];
  const got = await Promise.all(asks.map((a, i) => l.ask(a).then(x => { order.push(i); return x; }))); assert.deepEqual(order, asks.map((_, i) => i)); assert.deepEqual(t.heard, asks.map(a => a.k)); assert.equal(got[2], got[6]); assert.equal(got[6], got[8], 'and asking changes nothing');
  await assert.rejects(l.ask({ k: 'fork', at: 'nobody/asked' }), RangeError); assert.equal(await l.ask({ k: 'digest' }), got[2], 'a question that makes no sense is refused, and the next one is answered');
});
test('it dies in the middle: whatever was waiting hears about it, once, and nothing hangs', async () => {
  const l = new Link(() => on(new Thread(3))), said: string[] = []; l.ontrouble = e => said.push(e.message);
  await l.ask({ k: 'start', seed: 3 }); await l.ask({ k: 'habit' }); const last = await Promise.allSettled([l.ask({ k: 'digest' }), l.ask({ k: 'save' }), l.ask({ k: 'histories' })]);
  assert.deepEqual(last.map(x => x.status), ['fulfilled', 'rejected', 'rejected']); assert.deepEqual(said, ['it stopped']);
  assert.equal(l.threaded, false);
  await assert.rejects(l.ask({ k: 'save' }), /it stopped/);
  assert.deepEqual(said, ['it stopped'], 'a later autosave does not hang or generate another warning');
});
test('closing the page settles outstanding requests and a dead connection cannot answer new questions', async () => {
  const t = new Thread(0), l = new Link(() => on(t));
  const job = l.job({ k: 'start', seed: 3 });
  l.close(); job.stop(); l.close();
  await assert.rejects(job.answer, /closed/);
  await assert.rejects(l.ask({ k: 'digest' }), /closed/);
});
test('a synchronous post failure during loading retries locally, but a live worker losing an answer never replays a decision', async () => {
  const t = new Thread(), l = new Link(() => on(t));
  t.postMessage = () => { throw new Error('unavailable'); };
  assert.equal(await some(l), await plain);
  assert.equal(t.up, false);
  for (const broken of ['send', 'receive']) {
    const w = new Thread(), link = new Link(() => on(w));
    const heard: string[] = [];
    link.ontrouble = e => heard.push(e.message);
    await link.ask({ k: 'start', seed: 3 });
    w.postMessage = () => { if (broken === 'send') throw new Error('failed to send'); };
    const save = link.ask({ k: 'save' });
    if (broken === 'receive') on(w).onmessageerror?.(new MessageEvent('messageerror'));
    await assert.rejects(save, /send/);
    await assert.rejects(link.ask({ k: 'digest' }), /send/);
    assert.equal(w.up, false);
    assert.equal(heard.length, 1);
  }
});
/** Four years after an evening that was played, so that there is something to look into, and it takes a while. */
const later = wander(3, 'nell', (_g, sc) => sc.at(-1) === 'gus3', { most: 300, town: 14 }).game.save();
test('a loose thread must be found afresh after a save is opened', async () => {
  const h = new Host(), ask = { k: 'loose' as const, places: ['works', 'playSquare', 'hats', 'station'] };
  await h.ask({ k: 'open', doc: later });
  const result = await h.ask(ask, 81);
  assert.ok(result);
  let ticks = 0;
  assert.deepEqual(await h.ask(ask, 82, () => ticks++), result);
  assert.equal(ticks, 0, 'within one scene the answer was already there');
  // Same branch letter, same number of scenes. Even the very same save.
  await h.ask({ k: 'open', doc: later });
  await assert.rejects(h.ask(ask, 83, () => { ticks++; h.stop(83); }), /stopped/);
  assert.equal(ticks, 1);
});

for (const threaded of [true, false]) test(`a long question is called off half way, ${threaded ? 'in a worker' : 'on the page'}: it stops, and nothing has happened`, async () => {
  const l = new Link(threaded ? () => on(new Thread()) : null), ask: Request = { k: 'loose', places: ['works', 'playSquare', 'hats', 'station'] }; await l.ask({ k: 'open', doc: later }); const before = await l.ask({ k: 'digest' }); let told = 0, all = 0;
  const j = l.job(ask, () => { if (++told === 2) j.stop(); }), r = await j.answer.then(x => String(x), (e: Error) => e.message); assert.match(r, /^(stopped|null)$/); assert.ok(told >= 2 && told < 12, `${told} times before it stopped`);
  assert.equal(await l.ask({ k: 'digest' }), before); await l.job(ask, () => { all++; }).answer; assert.ok(all > told, `${all} times when it is left alone`); assert.equal(await l.ask({ k: 'digest' }), before, 'looking changes nothing');
  const f = await l.ask({ k: 'act', a: await l.ask({ k: 'habit' }) }); assert.ok(f.view.key, 'and it goes on');
});
