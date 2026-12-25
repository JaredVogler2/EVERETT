// Plain data to bytes and back. JSON carries the shape, and typed arrays travel
// beside it as raw runs. What comes back is rebuilt value by value. Nothing in
// a save is ever executed, merged into something else or taken on trust.
//
//   u32 number of runs · u32 length of the JSON · u32 length of each run · JSON · runs
//
// Little-endian throughout, like every machine a browser runs on.
//
// JSON has no word for some values. Those are written { "$": [kind, …] }, and a
// real key that could be mistaken for one, or for something worse, gets a "$" in front.
import { Refusal } from './words.ts';

export type Bytes = Uint8Array<ArrayBuffer>;
/** Brackets inside brackets. The game needs about twenty. Writing stops a little short of what reading allows. */
export const DEPTH = 64;

type Kind = { readonly BYTES_PER_ELEMENT: number; new(b: ArrayBuffer): ArrayBufferView };
const KINDS = new Map<string, Kind>(Object.entries({ Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array }));
const tag = (v: object): string => Object.prototype.toString.call(v).slice(8, -1);
/** Keys that are kept, but never written bare. */
const awkward = (k: string): boolean => { const c = k.charCodeAt(0); return c === 36 || (c === 99 && k === 'constructor') || (c === 112 && k === 'prototype'); };

export function pack(value: unknown): Bytes {
  const runs: Uint8Array[] = [], trail: (string | number)[] = [];
  const no = (what: string): Refusal => new Refusal('unsaveable', `${trail.join('.') || 'the document'} ${what}`);
  const mark = (v: unknown, depth: number): unknown => {
    switch (typeof v) {
      case 'string': case 'boolean': return v;
      case 'number': return v - v === 0 && !Object.is(v, -0) ? v : { $: ['number', Object.is(v, -0) ? '-0' : String(v)] };
      case 'bigint': return { $: ['bigint', String(v)] };
      case 'undefined': return { $: ['nothing'] };
      case 'object': if (v === null) return v; break;
      default: throw no(`is a ${typeof v}`);
    }
    if (depth >= DEPTH - 8) throw no('goes too deep, or round in a circle');
    if (Array.isArray(v)) {
      let out: unknown[] | null = null;                 // copied only if something inside has to change
      for (let i = 0; i < v.length; i++) {
        const x: unknown = v[i]; trail.push(i); const y = mark(x, depth + 1); trail.pop();
        if (out) out.push(y); else if (y !== x) { out = v.slice(0, i); out.push(y); }
      }
      return out ?? v;
    }
    const name = tag(v);
    if (KINDS.has(name) && ArrayBuffer.isView(v)) { runs.push(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); return { $: [name, runs.length - 1] }; }
    if (name === 'ArrayBuffer') { runs.push(new Uint8Array(v as ArrayBuffer)); return { $: [name, runs.length - 1] }; }
    if (name === 'Map' || name === 'Set') {
      const list: unknown[] = []; let i = 0;
      for (const x of v as Iterable<unknown>) { trail.push(i++); list.push(name === 'Map' ? (x as unknown[]).map(y => mark(y, depth + 4)) : mark(x, depth + 3)); trail.pop(); }
      return { $: [name, list] };
    }
    const proto: unknown = Object.getPrototypeOf(v);
    if (proto !== null && Object.getPrototypeOf(proto) !== null) throw no(`is a ${(v as object).constructor?.name || 'made thing'}, not plain data`);
    const from = v as Record<string, unknown>, keys = Object.keys(from);
    let out: Record<string, unknown> | null = null;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i], x = from[k]; trail.push(k);
      if (k === '__proto__') throw no('is a name that cannot be used');
      const y = x === undefined ? undefined : mark(x, depth + 1), key = awkward(k) ? '$' + k : k;
      if (!out && (y !== x || key !== k)) { out = {}; for (let j = 0; j < i; j++) out[keys[j]] = from[keys[j]]; }
      if (out) out[key] = y;
      trail.pop();
    }
    return out ?? v;
  };
  const tree = mark(value, 0);
  let json: Bytes;
  try { json = new TextEncoder().encode(JSON.stringify(tree)); } catch (e) { throw new Refusal('unsaveable', String(e)); }
  const head = 8 + 4 * runs.length;
  const out = new Uint8Array(runs.reduce((n, r) => n + r.length, head + json.length)), view = new DataView(out.buffer);
  view.setUint32(0, runs.length, true); view.setUint32(4, json.length, true);
  out.set(json, head);
  let at = head + json.length;
  runs.forEach((r, i) => { view.setUint32(8 + 4 * i, r.length, true); out.set(r, at); at += r.length; });
  return out;
}

/** How many brackets deep a JSON text goes. Read before the parser sees it. */
export function depthOf(json: Uint8Array): number {
  let depth = 0, most = 0;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (c === 34) { while (++i < json.length && json[i] !== 34) if (json[i] === 92) i++; }
    else if (c === 123 || c === 91) { if (++depth > most) most = depth; }
    else if (c === 125 || c === 93) depth--;
  }
  return most;
}

/** Throws a Refusal for anything `pack` would not have written. Every length is checked before it is used. */
export function unpack(bytes: Uint8Array): unknown {
  const odd = (why: string): Refusal => new Refusal('odd', why);
  if (bytes.length < 8) throw odd('too short');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getUint32(0, true), head = 8 + 4 * count, start = head + view.getUint32(4, true);
  if (start > bytes.length) throw odd('lengths run past the end');
  const ends: number[] = []; let at = start;
  for (let i = 0; i < count; i++) { at += view.getUint32(8 + 4 * i, true); if (at > bytes.length) throw odd('a run goes past the end'); ends.push(at); }
  if (at !== bytes.length) throw odd('something is left over');
  const json = bytes.subarray(head, start);
  if (depthOf(json) > DEPTH) throw odd('too deep');
  let tree: unknown;
  try { tree = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(json)); } catch { throw odd('not JSON'); }
  const used = new Uint8Array(count);
  const special = (m: unknown): unknown => {
    if (!Array.isArray(m) || m.length > 2) throw odd('a mark that means nothing');
    const [kind, x] = m as [unknown, unknown];
    if (kind === 'nothing' && m.length === 1) return undefined;
    if (kind === 'number' && (x === 'NaN' || x === 'Infinity' || x === '-Infinity' || x === '-0')) return Number(x);
    if (kind === 'bigint' && typeof x === 'string' && /^-?\d{1,2000}$/.test(x)) return BigInt(x);
    if (kind === 'Set' && Array.isArray(x)) return new Set(x.map(value));
    if (kind === 'Map' && Array.isArray(x)) return new Map(x.map(p => { if (!Array.isArray(p) || p.length !== 2) throw odd('a map without pairs'); return [value(p[0]), value(p[1])] as const; }));
    const make = typeof kind === 'string' ? KINDS.get(kind) : undefined;
    if ((!make && kind !== 'ArrayBuffer') || typeof x !== 'number' || !Number.isInteger(x) || x < 0 || x >= count || used[x]) throw odd('a run that is not there, or is claimed twice');
    used[x] = 1;
    const run = bytes.slice(x ? ends[x - 1] : start, ends[x]).buffer as ArrayBuffer;
    if (!make) return run;
    if (run.byteLength % make.BYTES_PER_ELEMENT) throw odd('a run that does not fit its kind');
    return new make(run);
  };
  const value = (v: unknown): unknown => {
    if (typeof v === 'number') { if (v - v !== 0) throw odd('a number that is not one'); return v; }
    if (typeof v !== 'object' || v === null) return v;
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const x: unknown = v[i], y = value(x); if (y !== x) v[i] = y; } return v; }
    const o = v as Record<string, unknown>, keys = Object.keys(o);
    if (Object.hasOwn(o, '$')) { if (keys.length !== 1) throw odd('a mark with company'); return special(o.$); }
    let renamed = false;
    for (const k of keys) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw odd('a key the game never writes');
      if (k.charCodeAt(0) === 36) { if (!awkward(k.slice(1))) throw odd('a key the game never writes'); renamed = true; }
      const x = o[k], y = value(x); if (y !== x) o[k] = y;
    }
    if (!renamed) return o;
    const out: Record<string, unknown> = {};
    for (const k of keys) out[k.charCodeAt(0) === 36 ? k.slice(1) : k] = o[k];
    return out;
  };
  const out = value(tree);
  if (used.includes(0)) throw odd('a run nobody claimed');
  return out;
}
