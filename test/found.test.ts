// What somebody has found out at the table goes along with the town: into the
// save, the copy and the file, and out of every history, answer and digest.
import assert from 'node:assert/strict';
import test from 'node:test';
import { JO, KIT, RUTH } from '../src/core/evening.ts';
import { founds, POCKET, pocketed, type Found } from '../src/core/found.ts';
import type { GameDoc } from '../src/core/game.ts';
import { HAND } from '../src/content/cards.ts';
import { Host, type Frame } from '../src/play/host.ts';
import { Vault, type KeepAsk, type Keeps, type Label } from '../src/play/pause/vault.ts';
import { check } from '../src/save/check.ts';
import { Drawer } from './save/kit.ts';

const LABEL: Label = { id: 'town-a', turn: 1, build: 'test', reminder: { who: 'Nell', when: '', did: '', where: '' } };
const vault = <K extends KeepAsk>(h: Host, a: K) => h.ask({ k: 'keep', ask: a }) as Promise<Keeps[K['do']]>;
async function tab(disk: Drawer): Promise<Host> { Vault.store = disk; const h = new Host(); assert.equal(await vault(h, { do: 'open', path: '/' }), 'none'); return h; }
/** Somebody does what they'd usually do, until something has come of it. */
async function evening(h: Host, seed = 1): Promise<Frame> { let f = await h.ask({ k: 'start', seed }); for (let i = 0; !f.asks || f.view.scene !== 'under'; i++) { assert.ok(i < 400); f = await h.ask({ k: 'act', a: await h.ask({ k: 'habit' }) }); } return f; }
const say = async (h: Host, ...way: string[]): Promise<Frame> => { let f!: Frame; for (const a of way) f = await h.ask({ k: 'desk', a }); return f; };
const punched = (f: Frame): string[] => String(f.view.stage.sets.desk?.punched ?? '').split(' ').filter(Boolean);
const doc = async (h: Host): Promise<GameDoc> => (await h.ask({ k: 'save' })).doc;
const one = (o: Partial<Found> = {}): Found => ({ k: 'yes', who: KIT, ask: 'Could I have got to her?', say: 'Yes. If Nell had held the boat.', here: 'a', t: 100, ...o });

test('a pocket holds forty, one answer to a question, and nothing that can’t be read', () => {
  assert.deepEqual(founds(undefined), []); assert.deepEqual(founds('yes'), []); assert.deepEqual(founds([null, 4, [], {}, { k: 'maybe', ask: 'a', say: 'b' }, { k: 'no', ask: '', say: 'b' }, { k: 'no', ask: 'a' }]), []);
  assert.deepEqual(founds([{ k: 'no', ask: ' a\u0000\u202eb ', say: 'c\n', who: -3, here: 7, t: NaN, extra: 'x' }]), [{ k: 'no', ask: 'a b', say: 'c', here: '', t: 0 }]); assert.equal(founds([one({ say: 'x'.repeat(9000) })])[0].say.length, 400);
  let all: Found[] = []; for (let i = 0; i < 55; i++) all = pocketed(all, one({ ask: 'Question ' + i })); assert.equal(all.length, POCKET); assert.equal(all[0].ask, 'Question 15'); assert.equal(all.at(-1)!.ask, 'Question 54');
  all = pocketed(all, one({ ask: 'Question 20', k: 'no', say: 'No.' })); assert.equal(all.length, POCKET); assert.equal(all.at(-1)!.say, 'No.'); assert.equal(all.filter(f => f.ask === 'Question 20').length, 1);
  assert.equal(pocketed(pocketed(all, one({ ask: 'Question 20', here: 'b' })), one({ ask: 'Question 20', who: JO })).filter(f => f.ask === 'Question 20').length, 3, 'somebody else’s, or about another history, is another question');
});

test('an answer, a proof and an idea that held are all kept, in no history, and are there the next time somebody sits down', async () => {
  const disk = new Drawer(), h = await tab(disk), before = await evening(h), digest = await h.ask({ k: 'digest' }), was = await doc(h); assert.equal('table' in was, false, 'a town where nobody has asked anything is saved as it always was');
  let f = await h.ask({ k: 'desk' }); assert.equal(f.noted, before.noted); assert.deepEqual(punched(f), []);
  // Ruth's comes out as a proof, whatever history it is.
  f = await say(h, 'cards'); const ruth = f.view.acts.find(a => a.id === HAND[RUTH])!; assert.ok(ruth); f = await say(h, HAND[RUTH], 'find'); assert.ok(f.view.key.startsWith('bench/none')); assert.equal(f.noted, (before.noted ?? 0) + 1);
  let list = await h.ask({ k: 'punched' }); assert.equal(list.length, 1); assert.deepEqual([list[0].first, list[0].hand, list[0].ask, list[0].here, list[0].gone], ['Ruth', 'ruth', ruth.aside, true, false]); assert.match(list[0].say, /^No\. There are .* ways it could have gone, and it isn’t in any of them\.$/); assert.ok(f.view.stage.note?.some(r => r.text === list[0].say), 'it’s kept in the words it was said in');
  // The same one again is no news.
  f = await say(h, 'table', HAND[RUTH], 'find'); assert.equal((await h.ask({ k: 'punched' })).length, 1); assert.equal(f.noted, (before.noted ?? 0) + 1); assert.ok(punched(f).includes(String(RUTH)));
  // She'd rather know about one of them, and there's a way.
  const or = f.view.acts.find(a => a.id.startsWith('or.'))!; f = await say(h, or.id); while (f.view.key.startsWith('bench/watch')) f = await say(h, 'all'); list = await h.ask({ k: 'punched' }); assert.equal(list.length, 2); assert.match(list[1].say, /^Yes\. If .* had .*\.$/);
  // Jo's can't be done either, and somebody may have said so first.
  f = await say(h, 'leave', HAND[JO], 'idea', 'nobody'); assert.ok(f.view.key.startsWith('bench/none')); list = await h.ask({ k: 'punched' }); assert.deepEqual([list.length, list[2].first], [3, 'Jo']); assert.match(list[2].say, /^You had it\. There are .* ways it could have gone, and it isn’t in any of them\.$/);
  // With nobody else's slip in hand: say whose it would have had to be, and what they'd have had to do, until one of them holds.
  f = await say(h, 'table', 'table'); const things = f.view.acts.filter(a => /^under\.desk\.(ari|bus|train|robotics|story)$/.test(a.on ?? '')).map(a => a.id), tried: string[] = [], mine = async () => (await h.ask({ k: 'punched' })).filter(x => !x.first);
  for (const x of things) { f = await say(h, x, 'idea'); const all = f.view.acts.filter(a => /^p\d+$/.test(a.id)).map(a => a.id); await say(h, 'back', 'table');
    for (const p of all) { f = await say(h, x, 'idea', p); const could = f.view.acts.filter(a => a.id.includes('=')).map(a => a.id); await say(h, 'back', 'back', 'table'); for (const c of could) { if ((await mine()).length) break; f = await say(h, x, 'idea', p, c); while (f.view.key.startsWith('bench/watch')) f = await say(h, 'all'); tried.push(`${x}: ${c}`); await say(h, 'leave', 'table'); } } }
  list = await h.ask({ k: 'punched' }); assert.deepEqual(list.map(x => x.first), ['Ruth', 'Ruth', 'Jo', ''], `tried ${tried.join(', ')}`); assert.equal(list[3].hand, 'you'); assert.match(list[3].say, /^You had it\. If .* had .*\.$/); assert.equal((await h.ask({ k: 'digest' })), digest, 'nothing in Bellwether knows');
  f = await h.ask({ k: 'desk' }); assert.ok(punched(f).includes(String(RUTH)), 'it’s punched when somebody sits down again');
  const now = await doc(h); assert.deepEqual(now.branches, was.branches); assert.deepEqual(now.table!.length, list.length); for (const x of now.table!) { assert.ok(x.ask && x.say && !/undefined|NaN| {2}|\.\./.test(x.ask + x.say), JSON.stringify(x)); assert.doesNotMatch(x.ask + x.say, /'/); }

  // To the disk and back, as a copy, and as a file.
  assert.ok((await vault(h, { do: 'save', as: LABEL })).ok); assert.ok(await vault(h, { do: 'copy', from: 'auto', to: 'Friday' })); const file = await vault(h, { do: 'file', as: LABEL }); assert.ok(file.ok);
  for (const slot of ['auto', 'Friday']) { const two = await tab(disk), r = await vault(two, { do: 'load', slot }); assert.ok(r.ok); assert.deepEqual(await two.ask({ k: 'punched' }), list, slot); assert.equal(await two.ask({ k: 'digest' }), digest); f = await two.ask({ k: 'desk' }); assert.ok(punched(f).includes(String(RUTH))); }
  const far = await tab(new Drawer()), look = await vault(far, { do: 'bring', file: (file as { file: Blob }).file }); assert.ok(look.ok); const took = await vault(far, { do: 'take' }); assert.ok(took.ok); assert.deepEqual(await far.ask({ k: 'punched' }), list, 'taken along in a file');
});

test('it stays with the town when a history is left, and an old save or a spoiled one opens all the same', async () => {
  const h = await tab(new Drawer()); await evening(h, 2); await h.ask({ k: 'desk' }); await say(h, 'cards', HAND[RUTH], 'find'); const [kept] = await h.ask({ k: 'punched' }); assert.ok(kept.here);
  await h.ask({ k: 'desk', a: 'up' }); await h.ask({ k: 'fork', at: 0 }); let list = await h.ask({ k: 'punched' }); assert.deepEqual(list, [{ ...kept, here: false }]); let f = await h.ask({ k: 'visit', id: 'a' }); assert.ok(f); list = await h.ask({ k: 'punched' }); assert.deepEqual(list, [kept]);
  const d = await doc(h), { table, ...old } = d; assert.ok(table?.length); const digest = await h.ask({ k: 'digest' });
  for (const spoiled of [undefined, null, 'x', 7, {}, [[[]]], [{ k: 'yes' }], Array.from({ length: 9000 }, () => ({}))]) { const two = new Host(); f = await two.ask({ k: 'open', doc: (spoiled === undefined ? old : { ...old, table: spoiled }) as GameDoc }); assert.deepEqual(await two.ask({ k: 'punched' }), []); assert.equal(await two.ask({ k: 'digest' }), digest); assert.ok((await two.ask({ k: 'desk' })).desk); }
  // The keeper lets it through, cleans it, and refuses nothing because of it.
  const whole = (game: unknown) => check({ stamp: { format: 1, rules: '', content: '', build: '' }, id: 'x', slot: 'auto', savedAt: 1, turn: 1, reminder: {}, game }).game as GameDoc;
  assert.deepEqual(whole(d), d); assert.deepEqual(whole(old), old); assert.equal('table' in whole({ ...old, table: 'x' }), false); const messy = { ...old, table: [...table!, { k: 'yes', ask: 'a\u0007b', say: 'c' }, 3] }, clean = whole(messy); assert.equal(clean.table!.length, table!.length + 1); assert.equal(clean.table!.at(-1)!.ask, 'a b'); assert.equal(messy.table.length, table!.length + 2, 'what came in is left as it was');
});
