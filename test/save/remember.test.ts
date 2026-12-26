import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, recall, remember } from '../../src/save/remember.ts';

const box = (over: object = {}) => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, ...over }; };
const using = <T>(store: unknown, job: () => T): T => { Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...(store instanceof Error ? { get: () => { throw store; } } : { value: store }) }); try { return job(); } finally { Reflect.deleteProperty(globalThis, 'localStorage'); } };
const KEY = 'everett /everett/ prefs', at = '/everett/';

test('preferences are kept under a name that says whose they are', () => {
  const b = box(); b.m.set('volume', '0'); b.m.set('everett / prefs', '{"volume":0}');
  using(b, () => { assert.deepEqual(recall(at), DEFAULTS); assert.deepEqual(remember({ volume: .4, quality: 'low' }, at), { ...DEFAULTS, volume: .4, quality: 'low' }); remember({ captions: false }, at); assert.deepEqual(recall(at), { ...DEFAULTS, volume: .4, quality: 'low', captions: false }); });
  assert.deepEqual([...b.m.keys()], ['volume', 'everett / prefs', KEY]); assert.equal(b.m.get('volume'), '0');
});

test('one bad value does not spoil the rest', () => {
  const read = (text: string) => { const b = box(); b.m.set(KEY, text); return using(b, () => recall(at)); };
  assert.deepEqual(read('{"volume":"loud","captions":false,"motion":"wild","text":1.5,"quality":"ultra","extra":1}'), { ...DEFAULTS, captions: false, text: 1.5 });
  for (const text of ['', '{', 'null', '5', '[]', '"x"', '{"__proto__":{"volume":0}}', '{"volume":null,"text":{},"captions":1,"motion":["full"]}', '{"volume":1e999}']) assert.deepEqual(read(text), DEFAULTS, text);
  assert.deepEqual(read('{"volume":9,"text":0}'), { ...DEFAULTS, volume: 1, text: .75 }, 'numbers are brought into range');
});

test('what makes no sense is not written either', () => { using(box(), () => { remember({ volume: .5 }, at); assert.deepEqual(remember({ volume: NaN, motion: 'sideways' as never, text: 99, nonsense: 1 } as never, at), { ...DEFAULTS, volume: .5, text: 2 }); assert.equal(localStorage.getItem(KEY), '{"volume":0.5,"text":2}'); }); });

test('a browser that keeps nothing still remembers until the tab closes', () => {
  const full = box({ setItem: () => { throw new DOMException('full', 'QuotaExceededError'); } });
  using(full, () => { remember({ text: 1.25 }, at); assert.equal(recall(at).text, 1.25); });
  using(new Error('SecurityError'), () => { assert.equal(recall(at).text, 1.25); remember({ volume: 0 }, at); assert.deepEqual([recall(at).volume, recall(at).text], [0, 1.25]); });
  const b = box(); using(b, () => { remember({}, at); assert.deepEqual(JSON.parse(b.m.get(KEY)!), { text: 1.25, volume: 0 }, 'and writes it down once it can'); });
});
