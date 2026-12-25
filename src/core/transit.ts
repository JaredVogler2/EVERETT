// Boats, a bus, legs and a train. Nothing here knows what anybody hopes for.
// People reach places when their feet or a hull gets them there, and a thing
// that has left is gone. Minutes are absolute and whole.
import type { Pid } from './cast.ts';
import type { SpotId } from './places.ts';
import { walkMinutes, WALK } from './places.ts';
import { bits } from './dice.ts';

export type CarrierId = 'ferry' | 'launch' | 'bus' | 'train';
export interface Carrier {
  id: CarrierId;
  from: SpotId; to: SpotId;
  /** The advertised minute. Nothing leaves before it. */
  ready: number;
  /** When whoever is in charge actually lets go. Set by their policy, never by the outcome. */
  leaves: number;
  minutes: number;
  seats: number;
  /** Already sitting down when the evening starts. */
  aboard: Pid[];
  /** Whether a stranger needs a fare to step on. */
  fare: boolean;
}
/** One thing a person means to do next, once they get to where it starts. */
export type Leg = { by: CarrierId } | { walk: SpotId; pace?: number };
export interface Traveller {
  pid: Pid;
  /** Where and when they come into the evening. */
  spot: SpotId; at: number;
  legs: Leg[];
  /** Tries these in order when the first is gone: each replaces the leg that failed. */
  instead?: Leg[][];
  fares: number;
}
export interface Promise_ { id: string; from: Pid; to: Pid; what: string; place: SpotId; due: number; witnesses: Pid[] }
export interface TransitWorld { seed: number; start: number; carriers: Carrier[]; travellers: Traveller[]; promises: Promise_[]; }
export type HappeningKind = 'reach' | 'depart' | 'board' | 'refused' | 'missed' | 'arrive' | 'alight' | 'stranded' | 'kept' | 'broken' | 'aboard';
export interface Happening { id: number; t: number; kind: HappeningKind; who: Pid[]; carrier?: CarrierId; spot?: SpotId; promise?: string; why: number[] }
export interface TransitRecord {
  happenings: Happening[];
  /** Where each person was left, and when they got there. */
  where: Map<Pid, { spot: SpotId; at: number }>;
  rode: Map<Pid, CarrierId[]>;
  left: Map<CarrierId, { at: number; arrives: number; riders: Pid[]; leftBehind: Pid[] }>;
}

interface Due { t: number; phase: number; key: number; seq: number; run: () => void }
/** Arrivals first, then boats, buses and trains let go, then people notice. */
const PHASE = { reach: 0, depart: 2, arrive: 1, judge: 4 } as const;

const problem = (w: TransitWorld): string | null => {
  const whole = (n: number) => Number.isInteger(n);
  const ids = new Set<string>();
  for (const c of w.carriers) {
    if (ids.has(c.id)) return `Two of ${c.id}`; ids.add(c.id);
    if (!whole(c.ready) || !whole(c.leaves) || !whole(c.minutes) || !whole(c.seats)) return `${c.id} needs whole minutes and seats`;
    if (c.leaves < c.ready) return `${c.id} cannot leave before it is ready`;
    if (c.minutes < 0 || c.seats < 0) return `${c.id} has a negative run or no such seats`;
    if (c.aboard.length > c.seats) return `${c.id} starts with more people than seats`;
  }
  const seen = new Set<Pid>();
  for (const c of w.carriers) for (const p of c.aboard) { if (seen.has(p)) return `Person ${p} is in two places`; seen.add(p); }
  for (const p of w.travellers) { if (seen.has(p.pid) && !w.carriers.some(c => c.aboard.includes(p.pid))) return `Person ${p.pid} is in two places`; seen.add(p.pid); if (!whole(p.at)) return `Person ${p.pid} needs a whole minute`; }
  return null;
};

export function transit(w: TransitWorld): TransitRecord {
  const wrong = problem(w); if (wrong) throw new RangeError(wrong);
  const out: TransitRecord = { happenings: [], where: new Map(), rode: new Map(), left: new Map() };
  const queue: Due[] = []; let seq = 0;
  const at = (t: number, phase: number, key: number, run: () => void) => { queue.push({ t, phase, key, seq: seq++, run }); };
  const log = (t: number, kind: HappeningKind, who: Pid[], why: number[], more: Partial<Happening> = {}): number => { const id = out.happenings.length; out.happenings.push({ id, t, kind, who, why, ...more }); return id; };
  const carriers = new Map(w.carriers.map(c => [c.id, c])), waiting = new Map<CarrierId, { pid: Pid; since: number; why: number }[]>(w.carriers.map(c => [c.id, []]));
  const plans = new Map(w.travellers.map(p => [p.pid, { legs: [...p.legs], instead: (p.instead ?? []).map(l => [...l]), fares: p.fares }]));
  const cause = new Map<Pid, number>();

  const arrive = (pid: Pid, spot: SpotId, t: number, why: number[]) => {
    out.where.set(pid, { spot, at: t });
    const id = log(t, 'reach', [pid], why, { spot }); cause.set(pid, id);
    next(pid, t);
  };
  const next = (pid: Pid, t: number) => {
    const plan = plans.get(pid), leg = plan?.legs[0]; if (!plan || !leg) return;
    const here = out.where.get(pid)!.spot, why = cause.get(pid)!;
    if ('walk' in leg) {
      plan.legs.shift();
      const m = walkMinutes(here, leg.walk, leg.pace ?? WALK);
      if (m === Infinity) { log(t, 'stranded', [pid], [why], { spot: here }); return; }
      if (m === 0) { arrive(pid, leg.walk, t, [why]); return; }
      at(t + m, PHASE.reach, pid, () => arrive(pid, leg.walk, t + m, [why]));
    } else {
      const c = carriers.get(leg.by); if (!c) throw new RangeError('No such boat or bus: ' + leg.by);
      const gone = out.left.get(leg.by);
      if (gone) { const id = log(t, 'missed', [pid], [why, departures.get(leg.by)!], { carrier: leg.by, spot: here }); cause.set(pid, id); fallback(pid, t); return; }
      waiting.get(leg.by)!.push({ pid, since: t, why });
    }
  };
  /** The plan failed here. Fall back once per alternative, or stop where you stand. */
  const fallback = (pid: Pid, t: number) => {
    const plan = plans.get(pid)!, other = plan.instead.shift();
    if (other) { plan.legs = other; next(pid, t); } else { plan.legs = []; log(t, 'stranded', [pid], [cause.get(pid)!], { spot: out.where.get(pid)!.spot }); }
  };

  const departures = new Map<CarrierId, number>();
  for (const c of w.carriers) {
    for (const pid of c.aboard) { out.where.set(pid, { spot: c.from, at: w.start }); cause.set(pid, log(w.start, 'aboard', [pid], [], { carrier: c.id })); }
    at(c.leaves, PHASE.depart, bits(w.seed, 'let go', c.leaves, c.id.length, c.id.charCodeAt(0)) >>> 8, () => {
      const t = c.leaves, queueing = waiting.get(c.id)!;
      const riders = [...c.aboard], refused: typeof queueing = [];
      // Everyone standing here is seen at once: earliest first, and an even
      // draw for people who came up in the same minute.
      queueing.sort((a, b) => a.since - b.since || bits(w.seed, 'last seat', a.pid, t, c.seats) - bits(w.seed, 'last seat', b.pid, t, c.seats));
      const on: typeof queueing = [];
      for (const q of queueing) {
        const plan = plans.get(q.pid)!;
        if (riders.length + on.length < c.seats && (!c.fare || plan.fares > 0)) { on.push(q); if (c.fare) plan.fares--; } else refused.push(q);
      }
      const dep = log(t, 'depart', [...riders, ...on.map(q => q.pid)], on.map(q => q.why), { carrier: c.id, spot: c.from });
      departures.set(c.id, dep);
      out.left.set(c.id, { at: t, arrives: t + c.minutes, riders: [...riders, ...on.map(q => q.pid)], leftBehind: refused.map(q => q.pid) });
      for (const q of on) { cause.set(q.pid, log(t, 'board', [q.pid], [q.why, dep], { carrier: c.id })); plans.get(q.pid)!.legs.shift(); }
      for (const pid of [...riders, ...on.map(q => q.pid)]) out.rode.set(pid, [...(out.rode.get(pid) ?? []), c.id]);
      for (const q of refused) { cause.set(q.pid, log(t, 'refused', [q.pid], [q.why, dep], { carrier: c.id })); fallback(q.pid, t); }
      waiting.set(c.id, []);
      at(t + c.minutes, PHASE.arrive, bits(w.seed, 'landing', t, c.minutes) >>> 8, () => {
        const all = out.left.get(c.id)!.riders, a = log(t + c.minutes, 'arrive', all, [dep], { carrier: c.id, spot: c.to });
        for (const pid of all) arrive(pid, c.to, t + c.minutes, [a]);
      });
    });
  }
  for (const p of w.travellers) if (!out.where.has(p.pid)) at(p.at, PHASE.reach, p.pid, () => arrive(p.pid, p.spot, p.at, []));
  for (const p of w.promises) at(p.due, PHASE.judge, p.from, () => {
    const now = out.where.get(p.from), kept = now?.spot === p.place;
    log(p.due, kept ? 'kept' : 'broken', [p.from, p.to], cause.has(p.from) ? [cause.get(p.from)!] : [], { promise: p.id, spot: p.place });
  });

  while (queue.length) {
    let i = 0;
    for (let j = 1; j < queue.length; j++) { const a = queue[j], b = queue[i]; if (a.t - b.t || a.phase - b.phase || a.key - b.key || a.seq - b.seq) if ((a.t - b.t || a.phase - b.phase || a.key - b.key || a.seq - b.seq) < 0) i = j; }
    const [due] = queue.splice(i, 1); due.run();
  }
  out.happenings.forEach((h, i) => { h.id = i; });
  return out;
}
/** Everything that led to a happening, nearest first. */
export function because(r: TransitRecord, id: number): Happening[] {
  const seen = new Set<number>(), list: Happening[] = [], open = [id];
  while (open.length) { const n = open.shift()!; for (const w of r.happenings[n].why) if (!seen.has(w)) { seen.add(w); list.push(r.happenings[w]); open.push(w); } }
  return list;
}
