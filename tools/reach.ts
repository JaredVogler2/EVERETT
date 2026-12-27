#!/usr/bin/env node
// Whether one answer of the first evening ever reaches somebody the story never
// cast. Two towns that differ in one answer live side by side. Whoever of the
// residents moves, marries, takes or leaves a job, or goes away in the one and
// not in the other counts, if the record leads from there back to the answer.
//   node tools/reach.ts [--seeds 1-20] [--years 10] [--jobs 4]
// One line a town: for each of the three decisions, how many people, with each of
// the four ways the other two can be answered. A 0 is a gap, and is said so.
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { BELL, came, flip, GATE, TOKEN } from '../src/content/came.ts';
import { rig, settleTown } from '../src/content/rig.ts';
import { START, YEAR } from '../src/core/clock.ts';
import { EIGHT, evening, EVENING, type EveningChoices } from '../src/core/evening.ts';
import { Town } from '../src/core/town/index.ts';
import type { TownEvent } from '../src/core/town/types.ts';

const { values: o } = parseArgs({ options: { seeds: { type: 'string', default: '1-20' }, years: { type: 'string', default: '10' }, jobs: { type: 'string', default: '4' }, part: { type: 'string' } } });
const [from, to] = o.seeds.split('-').map(Number), years = Number(o.years), last = to || from, FIRST = 64, most = 60;
const KEYS = [[BELL, 'pilot', 'sail'], [TOKEN, 'runner', 'keep'], [GATE, 'driver', 'leave']] as const, name = (c: EveningChoices): string => `${c.pilot} ${c.runner} ${c.driver}`;
const DID = new Set<string>(['moved', 'partnered', 'parted', 'hired', 'quit', 'left', 'arrived', 'applied', 'fellout', 'qualified', 'started']);

function one(seed: number): string {
  const towns = new Map(EIGHT.map(c => { const t = rig().town(seed) as Town; for (const g of came(c, evening(c), EVENING)) { t.advance(g.t); for (const x of g.tell) t.tell(x); } t.advance(START + years * YEAR); return [name(c), t] as const; }));
  const sign = (t: Town, e: TownEvent): string => `${e.t}|${e.kind}|${e.who.map(p => t.lot!(p)).join()}`, all = new Map([...towns].map(([k, t]) => [k, new Set(t.events({ limit: 1e7 }).map(e => sign(t, e)))] as const)), residents = (rig().town(seed) as Town).census().everLived;
  /** People in this town who did something that never happened in the other one, down to this answer. Counted no further than `most`. */
  const reached = (t: Town, was: Set<string>, key: string): Set<number> => {
    const found = new Set<number>(); for (const p of t.led(key, 99_999)?.people ?? []) { if (found.size >= most) break; if (p.who < FIRST || p.who > residents) continue; for (const e of t.events({ who: p.who, since: START, limit: 1e6 })) if (DID.has(e.kind) && !was.has(sign(t, e)) && t.because(e.id, { to: key })?.ends === 'decision') { found.add(p.who); break; } } return found;
  };
  return `${String(seed).padStart(4)}  ${KEYS.map(([key, field, said]) => EIGHT.filter(c => c[field] === said).map(c => { const d = flip(c, key, field === 'pilot' ? 'wait' : field === 'runner' ? 'give' : 'hold'), a = towns.get(name(c))!, b = towns.get(name(d))!, n = new Set([...reached(a, all.get(name(d))!, key), ...reached(b, all.get(name(c))!, key)]).size; return n >= most ? `${most}+` : String(n); }).map(x => x.padStart(4)).join('')).join('   ')}`;
}
if (o.part) { settleTown(s => Town.create(s), p => Town.unpack(p)); const [k, n] = o.part.split('/').map(Number); for (let s = from; s <= last; s++) if ((s - from) % n === k) process.send!([s, one(s)]); process.disconnect?.(); }
else {
  const rows: [number, string][] = [], jobs = Math.max(1, Number(o.jobs)); await Promise.all(Array.from({ length: jobs }, (_, k) => new Promise<void>((done, no) => { const p = fork(fileURLToPath(import.meta.url), ['--seeds', o.seeds, '--years', o.years, '--part', `${k}/${jobs}`]); p.on('message', m => rows.push(m as [number, string])); p.on('exit', c => (c ? no(new Error(`a part of it stopped with ${c}`)) : done())); })));
  const rest = (field: 'pilot' | 'runner' | 'driver', said: string): string => EIGHT.filter(c => c[field] === said).map(c => (['pilot', 'runner', 'driver'] as const).filter(f => f !== field).map(f => c[f]).join(' ')).join(', ');
  console.log(`Residents nobody cast who do something else within ${years} years, down to one answer. Counted up to ${most}.\nThe four columns are the other two answers.\n  the bell: ${rest('pilot', 'sail')}\n  the token: ${rest('runner', 'keep')}\n  the gate: ${rest('driver', 'leave')}\n\ntown  ${['the bell', 'the token', 'the gate'].map(s => s.padEnd(19)).join('').trimEnd()}`);
  let gaps = 0; for (const [, line] of rows.sort((a, b) => a[0] - b[0])) { console.log(line); gaps += line.slice(5).trim().split(/\s+/).filter(x => x === '0').length; } console.log(`\n${rows.length * 12} pairs, ${gaps} of them reach nobody.`);
}
