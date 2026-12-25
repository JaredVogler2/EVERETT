// However somebody goes back and forth between towns, none of them is ever lost.
// The real game, the real keeper and the page's own way of moving between towns.
// Only the disk and the browser are not real.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameDoc } from '../src/core/game.ts';
import type { Act } from '../src/core/scene.ts';
import type { App } from '../src/play/app.ts';
import { Host, type Frame } from '../src/play/host.ts';
import { ASIDE, isCopy, Towns } from '../src/play/pause/towns.ts';
import { EARLIER, Vault, type Back, type Label } from '../src/play/pause/vault.ts';
import { Drawer, noise } from './save/kit.ts';

// As much of a browser as the towns need, and a clock that never says the same thing twice.
const closing: (() => void)[] = []; let clock = 1_790_000_000_000; Date.now = () => clock += 1000;
Object.assign(globalThis, { document: { baseURI: 'http://localhost/', hidden: false, addEventListener() {} }, addEventListener: (what: string, f: () => void) => { if (what === 'pagehide') closing.push(f); } });

/** Somebody with the game open in front of them. */
class Somebody {
  readonly host = new Host(); readonly towns: Towns; private app: { link: Host; drawn: boolean; frame: Frame | null; onframe: (f: Frame, a: Act | null) => void };
  private constructor() { closing.length = 0; this.app = { link: this.host, drawn: false, frame: null, onframe: () => {} }; this.towns = new Towns(this.app as unknown as App, false); }
  /** Opens the page: a town that was put away, or the first evening. */
  static async sits(disk: Drawer): Promise<Somebody> { Vault.store = disk; const p = new Somebody(); assert.equal(await p.towns.open(), 'none'); if ((await p.towns.list()).some(e => e.slot === 'auto')) p.enter(await p.towns.resume()); else p.sees(await p.towns.fresh(1)); return p; }
  sees(f: Frame, a: Act | null = null) { this.app.frame = f; this.app.onframe(f, a); }
  enter(r: Back): Extract<Back, { ok: true }> { assert.ok(r.ok); this.sees(r.frame); return r; }
  async does(n: number, pick: () => number) { for (let i = 0; i < n; i++) { const acts = this.app.frame!.view.acts.filter(a => !a.off && !a.meta), a = acts[pick() % acts.length]; this.sees(await this.host.ask({ k: 'act', a: a.id }), a); } }
  /** The town as it stands, once it is safely down. A town nobody has done anything in is not kept, and nobody misses it. */
  async now() { for (const f of closing) f(); await this.towns.list(); await new Promise(r => setTimeout(r, 0)); return this.towns.at ? { id: this.towns.id, at: this.towns.at, digest: await this.host.ask({ k: 'digest' }) } : null; }
}

test('three hundred ways of leaving a town and coming back, and every town is still there', async () => {
  const met = new Set<string>(); for (let seed = 1; seed <= 10; seed++) {
    const r = noise(seed * 7919), disk = new Drawer(), files: { file: Blob; digest: string }[] = [], went: string[] = []; let p = await Somebody.sits(disk), gone: { id: string; at: number; digest: string }[] = [];
    const leaves = async () => { const n = await p.now(); if (n) gone.push(n); }, arrives = (id: string, at: number) => { gone = gone.filter(g => g.id !== id || g.at !== at); };
    for (let i = 0; i < 30; i++) {
      const l = await p.towns.list(), copies = l.filter(e => isCopy(e.slot)), any = copies[r() % Math.max(1, copies.length)], before = l.find(e => e.slot === 'before'), what = ['play', 'new', 'before', 'copy', 'there', 'file', 'bring', 'history', 'close', 'let go', 'before', 'play'][r() % 12]; went.push(what);
      if (what === 'play') await p.does(1 + r() % 3, r);
      else if (what === 'new') { await leaves(); p.sees(await p.towns.leave(1 + r() % 50)); }
      else if (what === 'before' && before) { await leaves(); p.enter(await p.towns.go('before')); arrives(before.id, before.savedAt); }
      else if (what === 'copy') await p.towns.copy(['friday', 'the storm', ''][r() % 3]);
      else if (what === 'there' && any) { await leaves(); p.enter(await p.towns.go(any.slot)); arrives(any.id, any.savedAt); }
      else if (what === 'file') { const f = await p.towns.file(); assert.ok(f.ok); files.push({ file: f.file, digest: await p.host.ask({ k: 'digest' }) }); }
      else if (what === 'bring' && files.length) { const f = files[r() % files.length]; await leaves(); assert.ok((await p.towns.look(f.file)).ok); p.enter(await p.towns.take()); assert.equal(await p.host.ask({ k: 'digest' }), f.digest); }
      // A history that nobody has done anything in is not kept either.
      else if (what === 'history') { p.sees(await p.host.ask({ k: 'fork', at: 0, from: 'a' })); await p.does(1, r); }
      else if (what === 'close') { const was = await p.now(); if (was) { p = await Somebody.sits(disk); assert.equal(await p.host.ask({ k: 'digest' }), was.digest, 'exactly where it was left'); } }
      else if (what === 'let go' && any) { await p.towns.letGo(any.slot); arrives(any.id, any.savedAt); }
      else continue; met.add(what);
      const now = await p.towns.list(), here = await p.now(); for (const g of gone) assert.ok(now.some(e => e.good && e.id === g.id && e.savedAt === g.at) || (here?.id === g.id && here.digest === g.digest), `walk ${seed}: a town is missing after ${went.join(', ')}`);
    }
    // And they are more than names on a list.
    await p.now(); for (const e of await p.towns.list()) { const was = gone.find(g => g.id === e.id && g.at === e.savedAt); if (!was) continue; Vault.store = disk; const h = new Host(); await h.ask({ k: 'keep', ask: { do: 'open', path: '/' } }); assert.ok((await h.ask({ k: 'keep', ask: { do: 'load', slot: e.slot } }) as Back).ok); assert.equal(await h.ask({ k: 'digest' }), was.digest); }
  }
  assert.equal(met.size, 10);
});

const LABEL: Label = { id: 'town-x', turn: 9, build: 'test', reminder: { who: 'Nell', when: 'Friday, October 14, 6:07 pm', did: '', where: 'on the ferry' } };
/** A disk with a town on it in which the seventh answer is to a question nobody asks any more. */
async function rewritten(slot: string) {
  const h = new Host(); let f = await h.ask({ k: 'start', seed: 1 }); for (let i = 0; i < 9; i++) f = await h.ask({ k: 'act', a: await h.ask({ k: 'habit' }) }); const { doc } = await h.ask({ k: 'save' }), old: GameDoc = { ...doc, branches: [{ ...doc.branches[0], log: doc.branches[0].log.map((c, i) => i === 6 ? { ...c, k: 'nell/gone' } : c) }] };
  const disk = new Drawer(); let now = old, as = LABEL; Vault.store = disk; const v = new Vault({ now: () => ({ doc: now, shelves: {} }), raise: async () => { throw new Error('not here'); }, seat: () => { throw new Error('not here'); } }), wait = (x: unknown) => (x as { rest: Promise<{ ok?: boolean }> }).rest;
  await wait(v.do({ do: 'open', path: '/' })); await wait(v.do({ do: 'save', as })); if (slot !== 'auto') { await wait(v.do({ do: 'copy', from: 'auto', to: slot })); now = doc; as = { ...LABEL, id: 'town-y' }; await wait(v.do({ do: 'save', as })); } return { disk, whole: Date.now() };
}
test('a town that only opens part of the way is still there as a whole', async () => {
  const warn = console.warn; console.warn = () => {}; try {
    // Coming back to it by the door, and going back to it from another town.
    { const { disk } = await rewritten('auto'), p = await Somebody.sits(disk), l = await p.towns.list(); assert.equal((await p.host.ask({ k: 'save' })).doc.branches[0].log.length, 6); assert.ok(l.some(e => e.slot === 'As it was' && e.good && e.turn === 9)); }
    { const { disk } = await rewritten('before'), p = await Somebody.sits(disk); assert.equal(p.towns.id, 'town-y'); const r = p.enter(await p.towns.go('before')); assert.deepEqual([r.id, r.short, r.note], ['town-x', true, EARLIER]); await p.now(); const l = await p.towns.list(); assert.deepEqual(l.map(e => [e.slot, e.id]).sort(), [['An older town', 'town-x'], ['auto', 'town-x'], ['before', 'town-y']]); assert.equal(l.find(e => e.slot === 'An older town')!.turn, 9); }
  } finally { console.warn = warn; }
});

test('where the town cannot be put aside, nothing takes its place', async () => {
  const disk = new Drawer(), p = await Somebody.sits(disk), r = noise(5); await p.does(3, r); await p.now(); p.sees(await p.towns.leave(4)); await p.does(2, r); const was = await p.now(); assert.ok(was);
  // There is a town before this one already, and the disk will not take another name.
  const point = disk.point.bind(disk); disk.point = async (pen, gen, slots) => { if (slots.some(s => isCopy(s.slot))) throw new DOMException('full', 'QuotaExceededError'); return point(pen, gen, slots); };
  const error = console.error; console.error = () => {}; try { await assert.rejects(p.towns.leave(9), new RegExp(ASIDE)); } finally { console.error = error; } assert.equal(await p.host.ask({ k: 'digest' }), was.digest); assert.equal(p.towns.id, was.id); const l = await p.towns.list(); assert.equal(l.find(e => e.slot === 'auto')!.id, was.id); assert.ok(l.find(e => e.slot === 'before')!.good);
});
