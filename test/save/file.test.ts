import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFile } from '../../src/save/file.ts';
import { Refusal } from '../../src/save/words.ts';
import { check, LIMITS } from '../../src/save/check.ts';
import { createKeeper, fileName, WORDS } from '../../src/save/index.ts';
import { blob, body, doc, Drawer, events, flat, forge, join, no, noise, same, seal, sha, utf8 } from './kit.ts';

const keeper = (more: object = {}) => createKeeper({ path: '/t/', store: new Drawer(), ...more });
const bytesOf = async (b: Blob) => new Uint8Array(await b.arrayBuffer());
const u32 = (n: number) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n, true); return b; };
/** One sentence, in words a person would use. */
const plain = (why: string) => { assert.match(why, /^[A-Z][^.!?\n]{8,150}\.$/, why); assert.doesNotMatch(why, /error|undefined|null|NaN|json|byte|checksum|hash|parse|schema|format|invalid|object|exception|IndexedDB|quota|transaction/i, why); };
const trunk = events(1, null, 0, 60_000);
const rich = doc(3, { game: { seed: 7, notes: ['“Tuesday”', NaN], constructor: 'Jo' }, shelves: { year1: trunk, year5: { town: events(2, trunk, 50_000, 60_000), n: 3n }, words: ['a', 'b'] } });

test('every sentence a player might read is one plain sentence', () => { for (const why of Object.values(WORDS)) plain(why); });

test('a town goes out and comes back the same, zipped or not, in new browsers and old', async () => {
  const k = keeper(), names = ['CompressionStream', 'DecompressionStream'] as const, real = names.map(n => Object.getOwnPropertyDescriptor(globalThis, n)!), files: Blob[] = [];
  const without = async <T>(which: readonly string[], job: () => Promise<T>) => { for (const n of which) Reflect.deleteProperty(globalThis, n); try { return await job(); } finally { names.forEach((n, i) => Object.defineProperty(globalThis, n, real[i])); } };
  files.push(await k.exportFile(rich), await without(['CompressionStream'], () => k.exportFile(rich)));
  assert.ok(files[0].size < files[1].size, `${files[0].size} and ${files[1].size}`);
  for (const f of files) for (const which of [[], ['DecompressionStream']]) {
    const r = await without(which, () => keeper().importFile(f));
    assert.ok(r.ok); same(r.doc, rich); assert.equal(r.note, 'Wren, Friday 14 October, 6:08 pm.');
  }
  assert.equal(new TextDecoder().decode((await bytesOf(files[0])).subarray(1, 5)), 'EVRT');
  assert.equal(fileName(doc(1, { reminder: { ...rich.reminder, who: 'Renée O’Dell <b>' } })), 'everett-renee-o-dell-b-2026-09-21.everett');
});

test('the file is what its description says: a writer that shares no code with the reader is understood', async () => {
  const { shelves: _, ...bare } = rich, inner = flat({ ...bare, game: { seed: 7, runs: { $: ['Int32Array', 0] } } }, [new Uint8Array(new Int32Array([5, -6]).buffer)]);
  const shelf = flat({ t: { $: ['Uint8Array', 0] } }, [new Uint8Array(90_000).fill(3)]), a = shelf.subarray(0, 50_000), b = shelf.subarray(50_000);
  const r = await keeper().importFile(blob(forge(inner, {}, [{ name: 'one', size: shelf.length, blocks: [[sha(a), a.length], [sha(b), b.length]] }, { name: 'two', size: shelf.length, blocks: [[sha(a), a.length], [sha(b), b.length]] }], [a, b])));
  assert.ok(r.ok, r.ok ? '' : r.why);
  assert.deepStrictEqual(r.doc.game, { seed: 7, runs: new Int32Array([5, -6]) });
  same(r.doc.shelves, { one: { t: new Uint8Array(90_000).fill(3) }, two: { t: new Uint8Array(90_000).fill(3) } });
});

test('the directory has to account for all the cargo before the rest of a stream is read', async t => {
  const b = body(flat(doc()), []), first = join(u32(b.length), b);
  const file = blob(seal(join(first, new Uint8Array(2 << 20))));
  // Force a split in the length word and another in the last byte of the
  // directory. A reader that asks for the rest gets a different error.
  let reads = 0, cancelled = false;
  class Split {
    writable = new WritableStream();
    readable = new ReadableStream({
      pull(s) {
        const part = [first.subarray(0, 1), first.subarray(1, -1), first.subarray(-1)][reads++];
        if (part) s.enqueue(part); else s.error(Error('read past the directory'));
      },
      cancel() { cancelled = true; },
    }, { highWaterMark: 0 });
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'DecompressionStream')!;
  t.after(() => Object.defineProperty(globalThis, 'DecompressionStream', previous));
  Object.defineProperty(globalThis, 'DecompressionStream', { configurable: true, value: Split });
  await assert.rejects(readFile(file, LIMITS), e => e instanceof Refusal && e.detail === 'blocks that do not add up');
  assert.equal(reads, 3);
  assert.ok(cancelled);
});

test('hostile files: each is refused in one plain sentence and nothing is touched', async () => {
  const good = await bytesOf(await keeper().exportFile(rich)), d = (more: object) => { const { shelves: _, ...bare } = rich; return { ...bare, game: { seed: 7 }, ...more }; };
  const without = (k: string) => { const x: Record<string, unknown> = d({}); delete x[k]; return x; };
  const small = utf8('block'), one = [sha(small), small.length], shelf = (more: object) => ({ name: 's', size: small.length, blocks: [one], ...more });
  const table: [name: string, file: Uint8Array | Blob, why?: keyof typeof WORDS][] = [
    ['nothing at all', new Uint8Array(0), 'empty'], ['one byte', new Uint8Array([0x89]), 'foreign'], ['a picture', join(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), new Uint8Array(200)), 'foreign'], ['a web page', utf8('<!doctype html><script>alert(1)</script>'), 'foreign'], ['a save from another game', utf8(JSON.stringify(doc())), 'foreign'],
    ['only the first line', good.subarray(0, 40), 'short'], ['only the header', good.subarray(0, 64), 'short'], ['half of it', good.subarray(0, good.length >> 1), 'short'], ['all but the last byte', good.subarray(0, good.length - 1), 'short'], ['a word on the end', join(good, utf8('hello')), 'broken'],
    ['one bit turned in the middle', good.map((b, i) => i === good.length >> 1 ? b ^ 4 : b), 'broken'], ['one bit turned in the checksum', good.map((b, i) => i === 40 ? b ^ 1 : b), 'broken'], ['one bit turned in the lengths', good.map((b, i) => i === 16 ? b ^ 1 : b), 'broken'], ['mailed as text', utf8(new TextDecoder('latin1').decode(good)), 'foreign'],
    ['wrapped by a newer game', forge(d({}), { wrapping: 2 }), 'newerFile'], ['wrapping zero', forge(d({}), { wrapping: 0 }), 'odd'], ['an unknown way of packing', forge(d({}), { flag: 2 }), 'odd'], ['a town from a newer game', forge({ ...d({}), stamp: { ...rich.stamp, format: 2 }, turn: 'later', extra: 1 }), 'newerFile'], ['a town older than any step', forge(d({ stamp: { ...rich.stamp, format: 0 } })), 'older'],
    ['bigger than any town', { size: LIMITS.file + 1, arrayBuffer: () => { throw Error('should not be read'); } } as unknown as Blob, 'huge'], ['a file that cannot be read', { size: 10, arrayBuffer: () => Promise.reject(new DOMException('moved', 'NotReadableError')) } as unknown as Blob, 'unread'],
    ['a bomb that admits it', seal(utf8('x'), { full: 0xffffffff }), 'huge'], ['a bomb that lies', seal(new Uint8Array(0), { raw: new Uint8Array(gzipSync(new Uint8Array(40_000_000))), full: 5000 }), 'odd'], ['more than gzip can do', seal(utf8('x'), { full: 100_000_000 }), 'odd'], ['shorter than it says', seal(utf8('x'), { full: 900 }), 'odd'], ['noise where gzip should be', seal(utf8('x'), { raw: utf8('not gzip at all, just words') }), 'odd'], ['gzip with something after it', seal(utf8('x'), { raw: join(new Uint8Array(gzipSync(utf8('x'))), small) }), 'odd'], ['plain, with the wrong length', seal(utf8('xxxx'), { zip: false, full: 9 }), 'odd'],
    ['no body', seal(u32(0)), 'odd'], ['a body longer than the file', seal(join(u32(9e6), small)), 'odd'], ['a body that is a list', seal(join(u32(flat([]).length), flat([]))), 'odd'], ['a body of another make', (() => { const b = body(flat(d({})), [], { v: 2 }); return seal(join(u32(b.length), b)); })(), 'odd'],
    ['no JSON', forge(flat('{"stamp":')), 'odd'], ['JSON a mile deep', forge(flat('['.repeat(3e6))), 'odd'], ['not UTF-8', forge(flat(new Uint8Array([34, 0xc3, 0x28, 34]))), 'odd'], ['a list', forge([]), 'odd'], ['a word', forge('"town"'), 'odd'], ['null', forge('null'), 'odd'],
    ['__proto__ at the top', forge(flat(JSON.stringify(d({})).replace('{', '{"__proto__":{"polluted":1},'))), 'odd'], ['__proto__ in the game', forge(flat(JSON.stringify(d({ game: 0 })).replace('"game":0', '"game":{"a":{"__proto__":{"polluted":1}}}'))), 'odd'], ['constructor.prototype in the game', forge(d({ game: { constructor: { prototype: { polluted: 1 } } } })), 'odd'],
    ...['stamp', 'id', 'slot', 'savedAt', 'turn', 'reminder', 'game'].map((k): [string, Uint8Array, 'odd'] => [`no ${k}`, forge(without(k)), 'odd']),
    ...([['turn', -1], ['turn', 1.5], ['turn', '3'], ['turn', 1e300], ['turn', { $: ['number', 'NaN'] }], ['turn', null], ['savedAt', -5], ['savedAt', 9e15], ['savedAt', '2026'], ['id', ''], ['id', 5], ['id', 'x'.repeat(201)], ['id', 'a\u0000b'], ['slot', ''], ['slot', 'x'.repeat(101)], ['slot', ['auto']], ['reminder', 'Wren'], ['reminder', []], ['game', null], ['game', { $: ['nothing'] }], ['stamp', { ...rich.stamp, format: 1.5 }], ['stamp', { ...rich.stamp, format: '1' }], ['stamp', { ...rich.stamp, rules: 7 }], ['stamp', { ...rich.stamp, build: 'x'.repeat(300) }], ['stamp', { ...rich.stamp, format: -1 }], ['shelves', []], ['shelves', 'x']] as [string, unknown][]).map(([k, v]): [string, Uint8Array, 'odd'] => [`${k}: ${JSON.stringify(v).slice(0, 40)}`, forge(d({ [k]: v })), 'odd']),
    ['shelves that are no list', forge(d({}), {}, {}), 'odd'], ['a shelf with no name', forge(d({}), {}, [shelf({ name: 5 })], [small]), 'odd'], ['a shelf called __proto__', forge(d({}), {}, [shelf({ name: '__proto__' })], [small]), 'odd'], ['two shelves with one name', forge(d({}), {}, [shelf({}), shelf({})], [small]), 'odd'], ['a shelf that does not add up', forge(d({}), {}, [shelf({ size: 6 })], [small]), 'odd'], ['a block that is not a checksum', forge(d({}), {}, [shelf({ blocks: [['../../etc', 5]] })], [small]), 'odd'], ['a block with two sizes', forge(d({}), {}, [shelf({ size: 9, blocks: [one, [one[0], 4]] })], [small]), 'odd'], ['a block of no size', forge(d({}), {}, [shelf({ size: 0, blocks: [[one[0], 0]] })]), 'odd'],
    ['a block that is something else', forge(d({}), {}, [shelf({})], [utf8('blocc')]), 'odd'], ['a missing block', forge(d({}), {}, [shelf({})], []), 'odd'], ['a block nobody asked for', forge(d({}), {}, [], [small]), 'odd'], ['a shelf that is not one', forge(d({}), {}, [shelf({})], [small]), 'odd'],
    ['one block claimed until it fills the house', (() => { const b = new Uint8Array(1 << 20), h = sha(b); return forge(d({}), {}, [{ name: 's', size: 300 << 20, blocks: Array(300).fill([h, 1 << 20]) }], [b]); })(), 'odd'],
  ];
  const store = new Drawer(), k = keeper({ store }); await k.save(doc(1)); const before = structuredClone([store.slots, store.gens, store.bodies, store.chunks]);
  for (const [name, file, why] of table) {
    const r = await k.importFile(file instanceof Uint8Array ? blob(file) : file);
    assert.equal(r.ok, false, name); if (r.ok) continue;
    plain(r.why); if (why) assert.equal(r.why, WORDS[why], `${name}: ${r.why}`);
    assert.equal(({} as { polluted?: number }).polluted, undefined, name);
  }
  same([store.slots, store.gens, store.bodies, store.chunks], before);
  assert.ok((await k.importFile(blob(forge(d({}))))).ok, 'and the same forger can write a file that opens');
  assert.ok(table.length > 80, `${table.length} files`);
});

test('a parser that is told the truth about the checksum still does not trust the rest: 4,000 spoiled files', async () => {
  const { shelves: _, ...bare } = rich, shelf = flat({ t: { $: ['Uint16Array', 0] } }, [new Uint8Array(new Uint16Array(400).fill(5).buffer)]);
  const inner = body(flat({ ...bare, game: { seed: 7, m: { $: ['Map', [[1, 2]]] }, runs: { $: ['Int32Array', 0] } } }, [new Uint8Array(new Int32Array([5, -6]).buffer)]), [{ name: 'one', size: shelf.length, blocks: [[sha(shelf), shelf.length]] }]);
  const whole = join(u32(inner.length), inner, shelf), r = noise(77), k = keeper(); let opened = 0, refused = 0;
  for (let i = 0; i < 4000; i++) {
    const bad = whole.slice(); for (let n = 1 + r() % 3; n--;) { const at = r() % (r() % 2 ? 60 : bad.length); bad[at] = r() % 3 ? bad[at] ^ 1 << r() % 8 : r(); }
    const cut = r() % 10 ? bad : bad.subarray(0, r() % bad.length), out = await k.importFile(blob(seal(cut, { zip: false })));
    if (out.ok) { opened++; check(out.doc); } else { refused++; plain(out.why); }
  }
  assert.ok(refused > 2000, `${refused} refused, ${opened} harmless`);
  assert.equal(({} as { polluted?: number }).polluted, undefined);
});

test('the game has the last word on its own document', async () => {
  const say = (word: unknown) => keeper({ validateGame: () => word }), file = await keeper().exportFile(rich);
  for (const yes of [undefined, null, '']) assert.ok((await say(yes).importFile(file)).ok);
  assert.equal(no(await say('Dell has not been born yet in this town.').importFile(file)), 'Dell has not been born yet in this town.');
  assert.equal(no(await say(false).importFile(file)), WORDS.odd);
  assert.equal(no(await keeper({ validateGame: () => { throw Error('oops'); } }).importFile(file)), WORDS.odd);
  let seen: unknown; await keeper({ validateGame: (g: unknown) => { seen = g; } }).importFile(file); same(seen, rich.game);
});

test('nothing is handed over that could not be read again', async () => {
  const roomy = await keeper().exportFile(rich);
  const lean = await keeper({ limits: { file: roomy.size - 1 } }).exportFile(rich), back = await keeper().importFile(lean);
  assert.ok(back.ok && back.doc.shelves === undefined && lean.size < roomy.size, 'it leaves the checkpoints behind first');
  await assert.rejects(keeper({ limits: { file: 200 } }).exportFile(rich), /bigger/);
  await assert.rejects(keeper({ validateGame: () => 'No.' }).exportFile(rich));
  await assert.rejects(keeper().exportFile({ ...rich, game: { f: () => 1 } }));
});

test('words from a file are tidied to one line before anybody shows them', async () => {
  const r = await keeper().importFile(blob(forge({ ...doc(), reminder: { who: ' Wren\u202e\n<b>', when: 5, did: 'x'.repeat(5000), where: '\u0007' } })));
  assert.ok(r.ok); assert.deepEqual({ ...r.doc.reminder, did: r.doc.reminder.did.length }, { who: 'Wren <b>', when: '', did: 300, where: '' }); assert.equal(r.note, 'Wren <b>.');
});
