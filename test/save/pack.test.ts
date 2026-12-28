import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { constants, gzipSync } from 'node:zlib';
import { cut } from '../../src/save/cut.ts';
import { gunzip } from '../../src/save/inflate.ts';
import { DEPTH, depthOf, pack, unpack } from '../../src/save/pack.ts';
import { sha256, sum, sums } from '../../src/save/sum.ts';
import { Refusal } from '../../src/save/words.ts';
import { events, flat, noise, same, sha, utf8 } from './kit.ts';

const round = (v: unknown) => unpack(pack(v));
const refused = (fn: () => unknown, detail: RegExp) => assert.throws(fn, (e: unknown) => e instanceof Refusal && detail.test(e.detail));

test('what goes in comes out, including what JSON has no word for', () => {
  const all = {
    text: 'Bellwether · “4 min” \u0000 \ud83d\udea2 \ud800', n: [0, -0, 1.5, -1e-300, 9007199254740991, NaN, Infinity, -Infinity], big: 12345678901234567890n, yes: true, no: null,
    hole: [1, undefined, 3], map: new Map<unknown, unknown>([['a', 1], [{ b: 2 }, new Set([1, new Int8Array([1])])]]), set: new Set(['x', undefined]),
    runs: { a: new Int32Array([1, -2]), b: new Float64Array([Math.PI, NaN, -0]), c: new Uint8ClampedArray([255]), d: new BigUint64Array([18446744073709551615n]), e: new Uint16Array(0), f: new Uint8Array([9, 8]).buffer, g: new Float32Array([.5]), h: new BigInt64Array([-1n]), i: new Int16Array([-5]), j: new Uint32Array([4294967295]), k: new Int8Array([-1]) },
    $: 'a key that looks like a mark', $$: 1, $a: { $: [] }, constructor: 'typed by a player', prototype: { constructor: 2 }, toString: 'fine', '': 0, 10: 'ten', 2: 'two',
  };
  const back = round(all) as typeof all;
  assert.deepStrictEqual(back, all);
  assert.deepStrictEqual(Object.keys(back), Object.keys(all));
  assert.ok(Object.is(back.n[1], -0) && Object.is(back.runs.b[2], -0));
  assert.equal(Object.getPrototypeOf(back), Object.prototype);
});

test('a view stores its own bytes and not the buffer behind it', () => {
  const big = new Int32Array(100_000).fill(7), part = big.subarray(10, 13), bytes = pack({ part });
  assert.ok(bytes.length < 200, `${bytes.length} bytes`);
  const back = (unpack(bytes) as { part: Int32Array }).part;
  assert.deepStrictEqual([...back], [7, 7, 7]); assert.equal(back.buffer.byteLength, 12);
});

test('a copy is taken, and the original is not touched', () => {
  const game = { log: [1, 2], deep: { at: new Uint8Array([1, 2, 3]), n: NaN } }, before = structuredClone(game), bytes = pack(game);
  assert.deepStrictEqual(game, before);
  game.log.push(3); game.deep.at[0] = 99;
  assert.deepStrictEqual(unpack(bytes), before);
});

test('what cannot be written down is refused out loud, with the place it was found', () => {
  refused(() => pack({ game: { branches: [0, { view: () => 1 }] } }), /game\.branches\.1\.view is a function/);
  refused(() => pack({ a: Symbol('x') }), /a is a symbol/);
  refused(() => pack({ when: new Date() }), /when is a Date, not plain data/);
  class Person { name = 'Jo'; } refused(() => pack([new Person()]), /0 is a Person/);
  refused(() => pack(new DataView(new ArrayBuffer(1))), /DataView/);
  const loop: Record<string, unknown> = {}; loop.self = loop; refused(() => pack(loop), /circle/);
  refused(() => pack(JSON.parse('{"a":{"__proto__":{"x":1}}}')), /a\.__proto__ is a name that cannot be used/);
});

test('anything that can be written can be read: the two depth limits agree', () => {
  const nest = (n: number, leaf: unknown, wrap: (x: unknown) => unknown) => { let v = leaf; for (let i = 0; i < n; i++) v = wrap(v); return v; };
  for (const [name, leaf, wrap] of [['arrays', NaN, (x: unknown) => [x]], ['objects', new Int8Array(1), (x: unknown) => ({ x })], ['maps', undefined, (x: unknown) => new Map([[x, x]])], ['sets', -0, (x: unknown) => new Set([x])]] as const) {
    let most = 0;
    for (let n = 0; n < (name === 'maps' ? 16 : 80); n++) { let bytes; try { bytes = pack(nest(n, leaf, wrap)); } catch { break; } unpack(bytes); most = n; }
    assert.ok(most >= (name === 'maps' || name === 'sets' ? 12 : 50), `${name} to ${most}`);
  }
  assert.equal(depthOf(utf8('{"a":[1,{"]}}":"\\"[[["}]}')), 3);
  assert.equal(DEPTH, 64);
});

test('bytes nobody packed are refused, whatever is wrong with them', () => {
  const ok = new Uint8Array([1, 2, 3, 4]);
  const table: [string, Uint8Array][] = [
    ['nothing', new Uint8Array(0)], ['too short', new Uint8Array(7)], ['lengths past the end', flat('{}', [], [])!.subarray(0, 9)], ['a huge count of runs', new Uint8Array([255, 255, 255, 255, 0, 0, 0, 0, 1])],
    ['a run past the end', flat({ $: ['Uint8Array', 0] }, [ok], [5])], ['bytes left over', flat({ $: ['Uint8Array', 0] }, [ok], [3])], ['not JSON', flat('{a:1}')], ['two values', flat('{}{}')], ['not UTF-8', flat(new Uint8Array([34, 0xff, 34]))], ['a byte order mark', flat('\ufeff{}')],
    ['deep arrays', flat('['.repeat(100_000) + ']'.repeat(100_000))], ['deep objects', flat('{"a":'.repeat(65) + '1' + '}'.repeat(65))], ['a number too big to be one', flat('[1e999]')],
    ['__proto__', flat('{"__proto__":{"polluted":1}}')], ['escaped __proto__', flat('{"$__proto__":{"polluted":1}}')], ['spelled with escapes', flat('{"\\u005f_proto__":{"polluted":1}}')], ['constructor', flat('{"constructor":{"prototype":{"polluted":1}}}')], ['prototype', flat('{"a":[{"prototype":1}]}')], ['an escape that was not needed', flat('{"$a":1}')],
    ['a mark with company', flat('{"$":["nothing"],"a":1}')], ['a mark that is no list', flat('{"$":"Function"}')], ['an unknown kind', flat({ $: ['Function', 0] }, [ok])], ['an inherited kind', flat({ $: ['toString', 0] }, [ok])], ['a run that is not there', flat({ $: ['Uint8Array', 1] }, [ok])], ['a negative run', flat({ $: ['Uint8Array', -1] }, [ok])], ['half a run', flat({ $: ['Uint8Array', .5] }, [ok])], ['a run by name', flat({ $: ['Uint8Array', '0'] }, [ok])],
    ['a run used twice', flat([{ $: ['Uint8Array', 0] }, { $: ['Uint8Array', 0] }], [ok])], ['a run nobody claimed', flat('{}', [ok])], ['three bytes of Int32', flat({ $: ['Int32Array', 0] }, [ok.subarray(1)])],
    ['a number that is a word', flat({ $: ['number', '12'] })], ['a bigint that is code', flat({ $: ['bigint', 'alert(1)'] })], ['a bigint a mile long', flat({ $: ['bigint', '9'.repeat(5000)] })], ['a map without pairs', flat({ $: ['Map', [1]] })], ['too much in a mark', flat({ $: ['nothing', 1, 2] })],
  ];
  for (const [name, bytes] of table) assert.throws(() => unpack(bytes), (e: unknown) => e instanceof Refusal && e.kind === 'odd', name);
  assert.equal(({} as { polluted?: number }).polluted, undefined);
});

test('the slow checksum gives the same answer as the fast one', async () => {
  assert.equal(Buffer.from(sha256(utf8('abc'))).toString('hex'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const r = noise(3);
  for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 128, 1000, 70_001]) { const b = Uint8Array.from({ length: n }, r); assert.equal(Buffer.from(sha256(b)).toString('hex'), sha(b), `${n} bytes`); assert.equal(await sum(b), sha(b)); }
  const real = Object.getOwnPropertyDescriptor(globalThis, 'crypto')!;
  Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: () => {} }, configurable: true });
  try { assert.deepEqual(await sums([utf8('a'), utf8('b')]), [sha(utf8('a')), sha(utf8('b'))]); } finally { Object.defineProperty(globalThis, 'crypto', real); }
});

test('blocks cover every byte once and stay within their sizes', () => {
  const r = noise(11);
  for (const b of [new Uint8Array(0), new Uint8Array(1), new Uint8Array(500_000), Uint8Array.from({ length: 700_000 }, r)]) {
    const ends = cut(b); let at = 0;
    for (const [i, end] of ends.entries()) { const n = end - at; assert.ok(n > 0 && n <= 60 << 10 && (n >= 8 << 10 || i === ends.length - 1), `${n}`); at = end; }
    assert.equal(at, b.length);
  }
});

test('histories that share a beginning share its blocks, also when something is slipped in', () => {
  const trunk = events(1, null, 0, 200_000), pieces = (v: unknown) => { const b = pack(v), ends = cut(b); return ends.map((e, i) => ({ h: createHash('sha256').update(b.subarray(i ? ends[i - 1] : 0, e)).digest('hex'), n: e - (i ? ends[i - 1] : 0) })); };
  const store = new Map<string, number>(); let whole = 0;
  for (let branch = 0; branch < 10; branch++) for (const { h, n } of pieces(events(100 + branch, trunk, 180_000, 200_000))) { store.set(h, n); whole += n; }
  const kept = [...store.values()].reduce((a, b) => a + b, 0);
  assert.ok(kept < whole * .35, `ten branches of ${whole} bytes keep ${kept}`);
  // One long column with everything in it, and seventeen numbers more near the front.
  const one = new Int32Array([...trunk.t, ...trunk.who]), two = new Int32Array([...one.subarray(0, 5000), ...one.subarray(0, 17), ...one.subarray(5000)]), first = new Set(pieces(one).map(p => p.h)), second = pieces(two);
  const again = second.filter(p => first.has(p.h)).reduce((a, p) => a + p.n, 0);
  assert.ok(again > one.byteLength * .85, `${again} of ${one.byteLength} bytes found again`);
});

test('the fallback can stop at the end of a notice, even in a repeated run or a stored part', () => {
  const paper = new Uint8Array(1 << 20).fill(32);
  for (const level of [0, 1, 9]) {
    const packed = new Uint8Array(gzipSync(paper, { level })), seen: number[] = [];
    const advance = (soFar: Uint8Array) => {
      assert.deepEqual(soFar, paper.subarray(0, soFar.length));
      seen.push(soFar.length);
      return [4, 115, paper.length][seen.length - 1];
    };
    same(gunzip(packed, paper.length, advance), paper);
    assert.deepEqual(seen, [0, 4, 115]);
    seen.length = 0;
    assert.throws(() => gunzip(packed, paper.length, b => {
      if (b.length === 115) throw Error('there are no shelves here');
      return advance(b);
    }), /no shelves/);
    assert.deepEqual(seen, [0, 4]);
    for (const n of [0, -1, 1.25, NaN, paper.length + 1]) assert.throws(() => gunzip(packed, paper.length, () => n));
  }
});

test('the small gunzip agrees with the real one and never runs off the end', () => {
  const r = noise(5), text = utf8('The ferry is ready to leave. '.repeat(3000)), rough = Uint8Array.from({ length: 90_000 }, r), mixed = Uint8Array.from({ length: 200_000 }, (_, i) => i % 7 ? i >> 5 : r());
  for (const b of [new Uint8Array(0), utf8('a'), text, rough, mixed]) for (const o of [{ level: 0 }, { level: 1 }, { level: 9 }, { strategy: constants.Z_FIXED }, { strategy: constants.Z_HUFFMAN_ONLY }, { strategy: constants.Z_RLE }]) {
    const z = new Uint8Array(gzipSync(b, o));
    same(gunzip(z, b.length), b);
    if (b.length) { assert.throws(() => gunzip(z, b.length - 1)); assert.throws(() => gunzip(z, b.length + 1)); assert.throws(() => gunzip(z.subarray(0, z.length >> 1), b.length)); }
  }
  const z = new Uint8Array(gzipSync(mixed.subarray(0, 5000)));
  for (let i = 0; i < 4000; i++) { const bad = z.slice(); bad[10 + r() % (z.length - 10)] ^= 1 << r() % 8; try { assert.equal(gunzip(bad, 5000).length, 5000); } catch (e) { assert.ok(e instanceof Error); } }
});
