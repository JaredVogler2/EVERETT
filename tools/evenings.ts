#!/usr/bin/env node
// The first evening on paper, for anybody who wants to check it with a pencil.
//   node tools/evenings.ts                        the eight evenings side by side, and the digest of each one played through
//   node tools/evenings.ts --why wait,give,leave  one evening, minute by minute: what happened, to whom, and because of what
//   node tools/evenings.ts --one                  one number changed at a time, and what that does: a slower boat, a later runner, one seat fewer
//   node tools/evenings.ts --order                the same evenings kept in any order, with their keys in any order, lived in pieces of any size
import { principal, type Pid } from '../src/core/cast.ts';
import { START } from '../src/core/clock.ts';
import { ARI, EIGHT, evening, EVENING, eveningWorld, JO, KIT, NELL, PROMISES, RUTH, SIX_PM, type EveningChoices, type EveningNumbers } from '../src/core/evening.ts';
import { Game, quickly } from '../src/core/game.ts';
import { transit, type Happening, type TransitWorld } from '../src/core/transit.ts';
import { rig, settleTown } from '../src/content/rig.ts';
import { Town } from '../src/core/town/index.ts';

settleTown(s => Town.create(s), p => Town.unpack(p));
const args = process.argv.slice(2), at = (k: string): string | undefined => { const i = args.indexOf(`--${k}`); return i < 0 ? undefined : args[i + 1] ?? ''; };
const time = (t: number): string => `6:${String(t - SIX_PM).padStart(2, '0')}`, name = (p: Pid): string => principal(p)?.first ?? String(p), pad = (v: unknown, n: number): string => String(v).padEnd(n);
const said = (c: EveningChoices): string => `${c.pilot} ${c.runner} ${c.driver}`;

/** The whole of an evening through the real scenes. Whatever is not one of the three big answers is what that person would have done. */
export function play(c: EveningChoices, seed = 1): Game {
  const g = Game.create(rig(), seed); for (let n = 0; n < 200 && !g.view.scene.startsWith('under'); n++) { const k = g.view.key, want = k === 'nell/bell' ? c.pilot : k === 'kit/token' ? c.runner : k === 'ruth/gate' ? c.driver : ''; g.act(want && g.view.acts.some(a => a.id === want) ? want : g.suggest()!); } return g;
}
const line = (c: EveningChoices, n: EveningNumbers = EVENING): string => {
  const e = evening(c, n); return [pad(said(c), 17), pad(`${time(e.ferryLeft)}–${time(e.ferryIn)}`, 12), pad(e.crossed ? `${name(e.crossed)}, ${e.ride}, ${time(e.crossedAt)}` : 'nobody', 20), pad(e.story ? 'kept' : 'broken', 8), pad(e.club ? 'kept' : 'broken', 8), pad(`${time(e.busLeft)}–${time(e.stationAt)}`, 12), pad(`${e.six} of 6`, 8), pad(e.ari ? 'on it' : 'missed it', 10), pad(`${e.three} of 3`, 8)].join('  ');
};
const HEAD = [pad('Nell Kit Ruth', 17), pad('ferry', 12), pad('the one place', 20), pad('a story', 8), pad('the hall', 8), pad('bus', 12), pad('the six', 8), pad('Ari', 10), pad('train', 8)].join('  ');

function eight(): void {
  console.log(`${HEAD}  digest of it played through`); const seen = new Set<string>(); for (const c of EIGHT) { const d = play(c).digest(); seen.add(d); console.log(`${line(c)}  ${d}`); }
  console.log(`\n${seen.size} different evenings. Whoever is left with no place sleeps at the yard. The two promises were made before the boat: ${PROMISES().map(p => `${name(p.from)} to ${name(p.to)}, ${p.what}, by ${time(p.due)}, heard by ${p.witnesses.map(name).join(' and ')}`).join('; ')}.`);
}

/** What happened, in the words of the record and nothing more. */
function why(c: EveningChoices): void {
  const { record } = evening(c), l = record.happenings, promise = new Map(PROMISES().map(p => [p.id, p]));
  const tell = (h: Happening): string => { const who = h.who.map(name).join(', '); switch (h.kind) {
    case 'kept': case 'broken': { const p = promise.get(h.promise!)!; return `${h.kind.padEnd(9)} ${name(p.from)}’s promise to ${name(p.to)}: ${p.what}, by ${time(p.due)}. Heard by ${p.witnesses.map(name).join(' and ')}`; }
    default: return `${h.kind.padEnd(9)} ${[h.carrier && `the ${h.carrier}`, who, h.spot && `at ${h.spot}`].filter(Boolean).join(', ')}`; } };
  console.log(`${said(c)}\n`); for (const h of l) console.log(`${String(h.id).padStart(3)}  ${time(h.t)}  ${tell(h)}${h.why.length ? `   because of ${h.why.join(', ')}` : ''}`);
  const g = play(c), w = g.world; console.log(`\nWhat was decided, kept apart from what came of it\n${w.decisions.map(d => `  ${JSON.stringify(d)}`).join('\n')}\n\nThe log, which is all a save needs\n  ${g.save().branches.find(b => b.id === g.here)!.log.map(x => `${x.k}:${x.a}`).join('  ')}\n\nDigest ${g.digest()}`);
}

/** One number at a time. */
function one(): void {
  const c: EveningChoices = { pilot: 'sail', runner: 'keep', driver: 'leave' }, w: EveningChoices = { pilot: 'wait', runner: 'keep', driver: 'hold' }; console.log(`${pad('', 50)}  ${HEAD}`);
  const rows: [string, EveningChoices, Partial<EveningNumbers>][] = [
    ['as it is', c, {}], ['the crossing takes ten minutes', c, { ferryMinutes: 10 }], ['the crossing takes eleven', c, { ferryMinutes: 11 }], ['two minutes of weather', c, { weather: 2 }],
    ['as it is', w, {}], ['they reach the pier at 6:15, a minute late', w, { runnersAt: 15 }], ['they reach it at 6:17, a minute after the launch', w, { runnersAt: 17 }], ['Ari comes at 6:23, the minute the bus leaves', w, { ariAt: 23 }], ['Ari comes at 6:24', w, { ariAt: 24 }], ['the bus has seven seats', w, { busSeats: 7 }],
  ];
  for (const [say, x, n] of rows) console.log(`${pad(say, 50)}  ${line(x, { ...EVENING, ...n })}`);
  let kit = 0; const many = 2000; for (let seed = 1; seed <= many; seed++) { const y = eveningWorld({ pilot: 'wait', runner: 'keep', driver: 'leave' }, EVENING, seed); for (const p of y.travellers) if (p.pid === KIT || p.pid === JO) p.fares = 1; if (transit(y).left.get('ferry')!.riders.includes(KIT)) kit++; }
  console.log(`\nBoth of them with a fare, at the last seat in the same minute, on ${many} evenings: Kit gets it on ${kit} of them and Jo on ${many - kit}.`);
}

/** The same thing in any order. */
function order(): void {
  let state = 12345; const roll = (n: number): number => { state = (Math.imul(state, 1103515245) + 12345) >>> 0; return Math.floor(state / 4294967296 * n); }, mixed = <T>(l: readonly T[]): T[] => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = roll(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const deep = (v: unknown): unknown => Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(mixed(Object.entries(v)).map(([k, x]) => [k, deep(x)])) : v;
  const facts = (w: TransitWorld): string => { const r = transit(w); return JSON.stringify([[...r.where].sort((a, b) => a[0] - b[0]), [...r.left].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [k, v.at, v.arrives, [...v.riders].sort(), [...v.leftBehind].sort()]), r.happenings.filter(h => h.promise).map(h => [h.kind, h.promise, h.t]).sort()]); };
  let shelf = 0, keys = 0, pieces = 0, wrong = 0; for (const c of EIGHT) {
    const w = eveningWorld(c), was = facts(w); for (let i = 0; i < 50; i++) { shelf++; if (facts({ ...w, carriers: mixed(w.carriers), travellers: mixed(w.travellers), promises: mixed(w.promises) }) !== was) wrong++; }
    const g = play(c), d = g.digest(); for (let i = 0; i < 5; i++) { keys++; if (quickly(Game.open(rig(), deep(JSON.parse(JSON.stringify(g.save()))) as ReturnType<Game['save']>)).digest() !== d) wrong++; }
    const whole = Town.create(1), cut = Town.create(1), end = START + 400 * 1440; whole.advance(end); for (let t = START; t < end; pieces++) { t = Math.min(end, t + 1 + roll(9000)); cut.advance(t); cut.whereabouts(ARI, t - 1); cut.whereabouts([NELL, RUTH][roll(2)], t - 1); } if (cut.digest() !== whole.digest()) wrong++;
  }
  console.log(`${shelf} evenings with the boats, the people and the promises kept in another order, ${keys} saves with every key in another place, and eight times four hundred days of the town cut into ${pieces} uneven pieces with somebody looking in after each: ${wrong ? `${wrong} CAME OUT DIFFERENT` : 'all the same'}.`); if (wrong) process.exitCode = 1;
}

if (process.argv[1]?.endsWith('evenings.ts')) {
  const w = at('why'); if (w !== undefined) { const [pilot, runner, driver] = w.split(','), c = EIGHT.find(x => x.pilot === pilot && x.runner === runner && x.driver === driver); if (!c) { console.error('--why wants three answers, like wait,give,leave: sail or wait, keep or give, leave or hold.'); process.exit(1); } why(c); }
  else if (at('one') !== undefined) one(); else if (at('order') !== undefined) order(); else if (args.length) { console.error('There is --why a,b,c, --one and --order.'); process.exit(1); } else eight();
}
