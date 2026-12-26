// The late shift and the ride home. Somebody with a job to finish asks somebody
// with a ferry to catch. What each of them is up against stays in their own
// pocket. stance() is handed the worker's side and what has been said aloud, and
// has nowhere to look up what is in the till. propose() and honour() are handed
// the till and have nowhere to look up who is waiting at home. evening() is the
// one place that holds both, and it passes each only their own.
//
// Costs are whole cents and round down. An hour of somebody's evening has a price
// they would name if pressed. Some things have none, and those are null.
import { CAST } from '../cast.ts';
import type { Pid } from '../cast.ts';
import { DAY, dayOf, minuteOf } from '../clock.ts';
import { bits } from '../dice.ts';
import { walkMinutes } from '../places.ts';

// ---- what is said aloud ----

/** none: thank you very much. promise: I'll see you right. voucher: here it is, now. */
export type Cover = 'none' | 'promise' | 'voucher';
/** stay: takes it as offered. ask: money first. other: stays, and gets home their own way. leave: goes for the ferry. */
export type Answer = 'stay' | 'ask' | 'other' | 'leave';
export interface Offer {
  id: number; t: number; boss: Pid; worker: Pid;
  /** When the job would be done. */
  until: number;
  /** Cents for the extra hours. These come with the wages and nobody has ever argued about them. */
  pay: number;
  /** Cents the launch wants after the last ferry. */
  fare: number;
  cover: Cover;
  /** 0..9: how much it matters to somebody outside the gate, as far as the worker has been told. */
  matters: number;
  /** What is left in the week's till, if the worker has been shown. */
  shown?: number;
  /** There is a notice on the gate. Neither of them will be here next year. */
  posted?: boolean;
  /** They have asked for the money first and been told no. */
  asked?: boolean;
}
export interface Reply { offer: number; who: Pid; says: Answer; /** cents wanted in the hand first */ wants?: number }

// ---- what is not ----

/** 0..9 each: patience, pride, warmth, caution, curiosity. */
export type Temper = readonly [number, number, number, number, number];
/** Something at home with a time on it. `cost` null: no money makes up for missing it. */
export interface Need { what: string; by: number; cost: number | null }
/** Another way home: a floor to sleep on, a friend with a skiff. `sure` per 1000. */
export interface Way { what: string; cents: number; minutes: number; sure: number }
export interface Worker { pid: Pid; temper: Temper; /** cents on them */ purse: number; /** what an hour of the evening is worth to them */ hour: number; need?: Need; ways?: readonly Way[] }
export interface Boss {
  pid: Pid; temper: Temper; purse: number;
  /** What it costs if the job is not out tonight. */
  late: number;
  /** Evenings like this one still to come in the next year, in hundredths. */
  again: number;
}
/** Somebody else who needs the same money. `cost`: what it comes to if they do not get it. */
export interface Claim { id: number; who: Pid; what: string; cents: number; by: number; cost: number }
export interface Line { id: number; what: 'ride' | 'back' | 'claim'; cents: number; t: number }
/** How an evening ended, in ink. */
export interface Ended { id: number; state: 'kept' | 'broken' | 'done' | 'walked'; paid: number; by: 'till' | 'pocket' | null; t: number }
/** One week's petty cash and the book that goes with it. It is filled on Monday and whatever is left goes back. */
export interface Till { week: number; cents: number; claims: readonly Claim[]; lines: readonly Line[]; nights: readonly Ended[] }

/** Weeks start on Monday. */
export const weekNo = (t: number): number => Math.floor((dayOf(t) + 5) / 7);
export const fill = (t: number, cents: number, claims: readonly Claim[] = []): Till => ({ week: weekNo(t), cents, claims, lines: [], nights: [] });

// ---- what somebody has to go on ----

/** One pair of eyes: what they saw, who told you, through how many mouths, and how much you make of it, per 1000. */
export interface Eyes { who: Pid; from: Pid; hops: number; kept: boolean; sure: number }
export interface Evidence {
  /** The evening it is about. Every telling of it goes back to the same one. */
  root: number; about: Pid;
  /** What was at stake, and what was put in afterwards to make it right. */
  cents: number; mended: number;
  t: number; cover: Cover;
  how: 'self' | 'saw' | 'heard';
  /** Who actually saw it, in order of number. */
  eyes: readonly Eyes[];
  /** What it adds up to. */
  kept: boolean; sure: number;
}
export type History = readonly Evidence[];

const cut = (a: number, b: number, c: number): number => Math.floor(a * b / c);
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const mix = (per: number, yes: number, no: number): number => Math.floor((per * yes + (1000 - per) * no) / 1000);
const total = (parts: Record<string, number>): number => { let n = 0; for (const k in parts) n += parts[k]; return n; };

/** What is left of a thing in memory. Half the good is gone in a year. The bad takes three. */
const weight = (e: Evidence, t: number): number => {
  const half = e.kept ? 365 : 1095, days = Math.max(0, dayOf(t) - dayOf(e.t));
  return cut(cut(e.sure, clamp(e.cents, 1200, 3600), 2400), half, half + days);
};
/** How much of a broken word has been made good, per 1000. Handing over what was owed is a quarter of it. Three times that is as much as money does. */
export const mending = (e: { cents: number; mended: number }): number => (e.cents > 0 && e.mended >= e.cents ? Math.min(750, cut(e.mended, 250, e.cents)) : 0);
/** How likely this person thinks it is that the other one does what they say, per 1000. It starts from their own nature and moves with what they know. */
export function estimate(temper: Temper, history: History, about: Pid, t: number): number {
  const [, pride, warmth, caution] = temper, open = clamp(540 + 25 * (warmth - 5) - 25 * (caution - 5), 250, 800);
  let good = 0, bad = 0;
  for (const e of history) {
    if (e.about !== about) continue;
    const w = weight(e, t);
    if (e.kept) good += w; else bad += cut(cut(w, 20 + pride, 10), 1000 - mending(e), 1000);
  }
  return Math.floor((2500 * open + 1000 * good) / (2500 + good + bad));
}

// ---- the worker ----

/** Ten past six. */
export const LAST_FERRY = 1090;
const OUT = walkMinutes('floor', 'yardPierHead'), FERRY = 9, COME_ROUND = 6, LAUNCH = 16, UP_THE_STEP = 1;
/** Home by the last ferry, and home by the launch once the job is done. */
export const homeByFerry = (o: Offer): number => dayOf(o.t) * DAY + LAST_FERRY + FERRY + UP_THE_STEP;
export const homeByLaunch = (o: Offer): number => o.until + OUT + COME_ROUND + LAUNCH + UP_THE_STEP;
/** A night on the coats in the yard office, and what it is like to be told one thing and left with another. */
const COATS = 4500, SEVEN = 420;
const sting = (me: Worker): number => 300 + 180 * me.temper[1], face = (me: Worker): number => 60 + 20 * me.temper[1] + 15 * me.temper[2];
/** Being the one who said no. */
const look = (me: Worker, o: Offer): number => 120 + 30 * (me.temper[0] + me.temper[3]) + 12 * me.temper[2] * o.matters;

export type Part = 'evening' | 'need' | 'fare' | 'night' | 'sting' | 'face' | 'look' | 'way' | 'pay';
export type Parts = Partial<Record<Part, number>>;
/** One thing they thought of doing. `cents` is what it comes to; null when no sum would cover it. `parts` add up to it. */
export interface Weighed { answer: Answer; cents: number | null; parts: Parts; note: string }
/** For their own head and for finding faults in it. Nothing here is ever shown to a player. */
export interface Stance { answer: Answer; /** per 1000, that the ride would really be there */ belief: number; considered: Weighed[] }

/** Two ways it could go, one of them `per` times in 1000. */
const blend = (per: number, a: Parts, b: Parts): Parts => { const out: Parts = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)] as Part[])) out[k] = mix(per, a[k] ?? 0, b[k] ?? 0); return out; };
/** Two prices in one. Any chance of a thing beyond price is beyond price. */
const either = (per: number, a: number | null, b: number | null): number | null => (a === null && per > 0 || b === null && per < 1000 ? null : mix(per, a ?? 0, b ?? 0));
const weigh = (answer: Answer, note: string, parts: Parts, lost: number | null): Weighed => {
  const used: Parts = {}; for (const [k, v] of Object.entries({ ...parts, need: lost ?? 0 })) if (v) used[k as Part] = v;
  return { answer, note, parts: used, cents: lost === null ? null : total(used) };
};
/** The evening as arithmetic: everything that is the same whatever they make of the person asking. */
function sums(me: Worker, o: Offer) {
  const left = LAST_FERRY - OUT - minuteOf(o.t), soon = homeByFerry(o), late = homeByLaunch(o), own = me.purse >= o.fare;
  // If a ride does not come they pay their own way across, or they sleep on the coats.
  const back = own ? late + 15 : (dayOf(o.t) + 1) * DAY + SEVEN;
  // A thing that is already missed whatever they do has stopped being a reason.
  const need = me.need && left >= 0 && soon <= me.need.by ? me.need : undefined;
  const missed = (home: number): number | null => (need && home > need.by ? need.cost : 0), hours = (home: number): number => cut(me.hour, Math.max(0, home - soon), 60);
  const ridden: Parts = { evening: hours(late), pay: -o.pay }, stuck: Parts = { evening: hours(own ? back : late), fare: own ? o.fare : 0, night: own ? 0 : COATS, pay: -o.pay };
  return { left, soon, late, back, missed, ridden, stuck, by: (w: Way) => o.until + OUT + w.minutes, way: (w: Way): Parts => ({ evening: hours(o.until + OUT + w.minutes), pay: -o.pay }) };
}

/** What the worker makes of it. Reads the offer, their own evening, and what they know of the person asking. Nothing else. */
export function stance(me: Worker, history: History, o: Offer): Stance {
  const s = sums(me, o);
  let belief = estimate(me.temper, history, o.boss, o.t);
  if (o.posted) belief = cut(belief, 3, 4);                                     // nothing to keep it for
  if (o.shown !== undefined) belief = o.shown < o.fare ? cut(belief, 1, 3) : o.shown >= 2 * o.fare ? belief + cut(1000 - belief, 1, 4) : belief;
  if (o.asked) belief = cut(belief, 1, 2);                                      // it is not there, or somebody does not want to say so
  if (o.cover === 'voucher') belief = 1000;
  const p = o.cover === 'none' ? 0 : belief, let_down: Parts = { ...s.stuck, sting: o.cover === 'promise' ? sting(me) : 0 };
  const considered = [weigh('stay', o.cover, blend(p, s.ridden, let_down), either(p, s.missed(s.late), s.missed(s.back)))];
  const leave = s.left >= 0 ? weigh('leave', 'the ten past six', { look: look(me, o) }, s.missed(s.soon)) : null;
  if (leave) considered.push(leave);
  // With the boat about to go, most people only think of the boat.
  let best = leave;
  if (s.left >= 4 || me.temper[4] > 6 || !leave) for (const w of me.ways ?? []) {
    const way = weigh('other', w.what, { way: w.cents, ...blend(w.sure, s.way(w), s.stuck) }, either(w.sure, s.missed(s.by(w)), s.missed(s.back)));
    considered.push(way); if (!best || cheaper(way, best, 0) < 0) best = way;
  }
  // Asking costs a little face. It takes a minute to ask and a minute to be told, and then there is still the answer to do something about.
  if (o.cover !== 'voucher' && !o.asked && s.left >= 2 && best) {
    const yes = o.shown !== undefined ? (o.shown < o.fare ? 0 : 850) : 250 + cut(belief, 1, 2);
    considered.push(weigh('ask', `${yes} in 1000 they pay`, { ...blend(yes, s.ridden, { ...best.parts, need: 0 }), face: face(me) }, either(yes, s.missed(s.late), best.cents === null ? null : best.parts.need ?? 0)));
  }
  const order = considered.map((c, i) => ({ c, lot: bits(o.id, 'which', me.pid, i) })).sort((a, b) => cheaper(a.c, b.c, a.lot - b.lot));
  return { answer: order[0].c.answer, belief, considered: order.map(x => x.c) };
}
/** Beyond price is dearer than any price. Two alike go by lot. */
const cheaper = (a: Weighed, b: Weighed, lot: number): number => (a.cents === null ? (b.cents === null ? lot : 1) : b.cents === null ? -1 : a.cents - b.cents || lot);

/** What they say. It is all anybody else gets. */
export function respond(me: Worker, history: History, o: Offer): Reply {
  const { answer } = stance(me, history, o);
  return { offer: o.id, who: me.pid, says: answer, ...(answer === 'ask' ? { wants: o.fare } : {}) };
}
/** What the evening really came to for the worker, in the parts they reckoned it in. `came`: whether the friend with the skiff turned up. */
export function tally(me: Worker, d: Deal, came = true): Weighed {
  const o = d.offer, s = sums(me, o), asked: Parts = o.asked || d.says === 'ask' ? { face: face(me) } : {}, says = d.says ?? 'leave';
  if (d.state === 'kept') return weigh(says, 'a ride home', { ...s.ridden, ...asked }, s.missed(s.late));
  if (d.state === 'broken') return weigh(says, 'no ride', { ...s.stuck, ...asked, sting: sting(me) }, s.missed(s.back));
  if (d.state === 'done') { const w = me.ways?.find(x => x.what === d.way); return w && came ? weigh(says, w.what, { way: w.cents, ...s.way(w), ...asked }, s.missed(s.by(w))) : weigh(says, 'their own way', { way: w?.cents ?? 0, ...s.stuck, ...asked }, s.missed(s.back)); }
  return weigh('leave', 'the ten past six', { look: look(me, o), ...asked }, s.missed(s.soon));
}

// ---- the one asking ----

const ORDINARY: Temper = [5, 5, 5, 5, 5];
/** The least that can be lost if this much is left for everybody else. Tries every way of sharing it out. */
const goesWithout = (claims: readonly Claim[], cents: number): number => {
  let least = Infinity;
  for (let set = 0; set < 1 << claims.length; set++) { let spent = 0, lost = 0; claims.forEach((c, i) => { if (set >> i & 1) spent += c.cents; else lost += c.cost; }); if (spent <= cents) least = Math.min(least, lost); }
  return least;
};
/** What taking this much out of the till does to the others who need it. */
export const squeeze = (till: Till, cents: number): number => (cents > till.cents ? 1e9 : goesWithout(till.claims, till.cents - cents) - goesWithout(till.claims, till.cents));
/** How likely they think this person is to say yes, per 1000, going by the other times. */
export function willing(seen: History, who: Pid, cover: Cover, t: number): number {
  const open = { voucher: 800, promise: 600, none: 150 }[cover]; let good = 0, all = 0;
  for (const e of seen) if (e.about === who) { const w = cut(weight({ ...e, kept: true }, t), e.cover === cover ? 1000 : 350, 1000); all += w; if (e.kept) good += w; }
  return Math.floor((2500 * open + 1000 * good) / (2500 + all));
}

/** Out of whose money. */
export type Whose = 'till' | 'pocket' | 'no';
export interface Honour { how: Whose; considered: { how: Whose; cents: number; parts: Record<string, number> }[] }
/** It is twenty to nine, the job is out, and a person is standing there with their coat on. Does the ride get paid for?
 *  `mine` is what the one asking remembers of their own word to this person. */
export function honour(me: Boss, mine: History, till: Till, d: Deal): Honour {
  const [, pride, warmth] = me.temper, o = d.offer, considered: Honour['considered'] = [];
  const add = (how: Whose, parts: Record<string, number>): void => { considered.push({ how, parts, cents: total(parts) }); };
  const next = (kept: boolean): number => estimate(ORDINARY, remember(mine, word(d, kept, o.worker, 'self', 1000, o.until)), me.pid, o.until);
  if (till.cents >= o.fare) add('till', { others: squeeze(till, o.fare) });
  if (me.purse >= o.fare) add('pocket', { own: cut(o.fare, 15 - warmth, 4) });     // it is not their job to pay for the job, and some mind that more than others
  // Fewer yeses next time, on every evening still to come, and each no is a job that goes out late. About half of it wears off as newer evenings cover it.
  add('no', { conscience: 60 * (pride + warmth) + 100 * warmth, future: o.posted ? 0 : cut(me.again * (next(true) - next(false)), Math.min(me.late, 9000), 200000) });
  considered.sort((a, b) => a.cents - b.cents || bits(o.id, 'which', me.pid, a.how.length) - bits(o.id, 'which', me.pid, b.how.length));
  return { how: considered[0].how, considered };
}
/** What is said, before it has been decided how to say it. */
export type Ask = Omit<Offer, 'cover' | 'shown' | 'asked'>;
export interface Proposal { /** null: it can wait for morning */ cover: Cover | null; considered: { cover: Cover | null; cents: number; yes: number }[] }
/** What to offer, going by the till, the job and what this person has said before. */
export function propose(me: Boss, seen: History, mine: History, till: Till, ask: Ask): Proposal {
  const considered: Proposal['considered'] = [{ cover: null, cents: me.late, yes: 0 }], later = honour(me, mine, till, { ...open({ ...ask, cover: 'promise' }), state: 'agreed', says: 'stay' }).considered[0].cents;
  const add = (cover: Cover, then: number): void => { const yes = willing(seen, ask.worker, cover, ask.t); considered.push({ cover, yes, cents: mix(yes, then, me.late) }); };
  if (till.cents >= ask.fare) add('voucher', squeeze(till, ask.fare) + 200 + 100 * me.temper[3]);     // do it for one and you are doing it for all of them
  add('promise', later); add('none', 200 * me.temper[2]);
  considered.sort((a, b) => a.cents - b.cents || bits(ask.id, 'offer', me.pid, a.yes) - bits(ask.id, 'offer', me.pid, b.yes));
  return { cover: considered[0].cover, considered };
}
/** Somebody has asked for the money first. */
export const advance = (me: Boss, till: Till, d: Deal): boolean => till.cents >= d.offer.fare && squeeze(till, d.offer.fare) <= me.late;

// ---- what was agreed, and what came of it ----

/** open: said, not answered. waiting: money wanted first. agreed: staying. no: went home. kept, broken: over. done: over, and no promise was relied on. walked: said yes and left. */
export type DealState = 'open' | 'waiting' | 'agreed' | 'no' | 'kept' | 'broken' | 'done' | 'walked';
export interface Deal { offer: Offer; state: DealState; says: Answer | null; cover: Cover; /** which other way home */ way?: string; /** cents paid for the ride, and out of whose money */ paid: number; by: 'till' | 'pocket' | null; at: number; mended: number }
export interface Both { deal: Deal; till: Till }
export const open = (offer: Offer): Deal => ({ offer, state: 'open', says: null, cover: offer.cover, paid: 0, by: null, at: offer.t, mended: 0 });
export const over = (d: Deal): boolean => d.state !== 'open' && d.state !== 'waiting' && d.state !== 'agreed';

/** Takes money out of the till, once. A second go with the same number finds it already written down. */
export function charge(till: Till, line: Line): Till {
  if (till.lines.some(l => l.id === line.id && l.what === line.what) || line.cents > till.cents) return till;
  return { ...till, cents: till.cents - line.cents, lines: [...till.lines, line] };
}
const written = (till: Till, id: number, what: Line['what']): Line | undefined => till.lines.find(l => l.id === id && l.what === what);
/** The same evening from an old copy, or from the wrong week's book: what is in ink stands. */
const inked = (d: Deal, till: Till): Both | null => {
  const e = till.nights.find(n => n.id === d.offer.id);
  return e ? { deal: { ...d, state: e.state, paid: e.paid, by: e.by, at: e.t }, till } : till.week !== weekNo(d.offer.t) ? { deal: d, till } : null;
};
const prepay = (d: Deal, till: Till, t: number): Both => {
  const now = charge(till, { id: d.offer.id, what: 'ride', cents: d.offer.fare, t }), paid = written(now, d.offer.id, 'ride');
  // An empty till makes a promise of a voucher, whatever was said.
  return { deal: { ...d, state: 'agreed', cover: paid ? 'voucher' : 'promise', paid: paid?.cents ?? 0, by: paid ? 'till' : null, at: t }, till: now };
};
/** The answer is taken. A voucher leaves the till here, before anybody picks up a spanner. */
export function agree(d: Deal, till: Till, r: Reply, t = d.offer.t, way?: string): Both {
  const ink = inked(d, till); if (ink) return ink;
  if (d.state !== 'open' || r.offer !== d.offer.id || r.who !== d.offer.worker) return { deal: d, till };
  const deal: Deal = { ...d, says: r.says, at: t };
  if (r.says === 'leave') return { deal: { ...deal, state: 'no' }, till };
  if (r.says === 'ask') return { deal: { ...deal, state: 'waiting' }, till };
  if (r.says === 'other') return { deal: { ...deal, state: 'agreed', cover: 'none', ...(way ? { way } : {}) }, till };
  return d.cover === 'voucher' ? prepay(deal, till, t) : { deal: { ...deal, state: 'agreed' }, till };
}
/** The money is put in their hand. Or it is not, and they have to think again with a minute less to do it in. Whatever was promised is still promised. */
export function answerAsk(d: Deal, till: Till, yes: boolean, t = d.offer.t + 1): Both {
  const ink = inked(d, till); if (ink) return ink;
  if (d.state !== 'waiting') return { deal: d, till };
  if (yes) { const both = prepay(d, till, t); if (both.deal.paid) return both; }
  return { deal: { ...d, state: 'open', says: null, at: t, offer: { ...d.offer, asked: true, t } }, till };
}
/** The end of the evening. Settled once: doing it again, or from an old copy, or differently, changes nothing and costs nothing. */
export function settle(d: Deal, till: Till, how: Whose, stayed = true, t = d.offer.until): Both {
  const ink = inked(d, till); if (ink) return ink;
  if (d.state !== 'agreed') return { deal: d, till };
  const id = d.offer.id, already = written(till, id, 'ride');
  const end = (state: Ended['state'], paid: number, by: Ended['by'], now: Till): Both => ({ deal: { ...d, state, paid, by, at: t }, till: { ...now, nights: [...now.nights, { id, state, paid, by, t }] } });
  if (!stayed) return end('walked', 0, null, already ? charge(till, { id, what: 'back', cents: -already.cents, t }) : till);
  if (already) return end('kept', already.cents, 'till', till);
  if (d.cover === 'none') return end('done', 0, null, till);
  if (how === 'pocket') return end('kept', d.offer.fare, 'pocket', till);
  const now = how === 'till' ? charge(till, { id, what: 'ride', cents: d.offer.fare, t }) : till, line = written(now, id, 'ride');
  return line ? end('kept', line.cents, 'till', now) : end('broken', 0, null, till);
}
/** Friday. Everybody else who needed the money, in whatever way loses least, until it is gone. */
export function closeTill(till: Till, t: number): { till: Till; met: Claim[]; lost: Claim[] } {
  const want = goesWithout(till.claims, till.cents); let met: Claim[] = [];
  for (let set = 0; set < 1 << till.claims.length; set++) { const pay = till.claims.filter((_, i) => set >> i & 1), spent = pay.reduce((n, c) => n + c.cents, 0); if (spent <= till.cents && till.claims.reduce((n, c) => n + (pay.includes(c) ? 0 : c.cost), 0) === want) { met = pay; break; } }
  let now = till; for (const c of met) now = charge(now, { id: c.id, what: 'claim', cents: c.cents, t });
  return { till: { ...now, claims: [] }, met, lost: till.claims.filter(c => !met.includes(c)) };
}

// ---- what everybody goes home knowing ----

/** What different eyes add up to. Two that agree are surer than one. Two that differ take away from each other. */
const adds = (eyes: readonly Eyes[]): { kept: boolean; sure: number } => {
  let kept = 1000, broken = 1000; for (const e of eyes) if (e.kept) kept = cut(kept, 1000 - e.sure, 1000); else broken = cut(broken, 1000 - e.sure, 1000);
  return { kept: broken >= kept, sure: Math.abs(broken - kept) };
};
const word = (d: Deal, kept: boolean, who: Pid, how: Evidence['how'], sure: number, t = d.at, about = d.offer.boss): Evidence => ({ root: d.offer.id, about, cents: d.offer.fare, mended: d.mended, t, cover: d.cover, how, eyes: [{ who, from: who, hops: 0, kept, sure }], kept, sure });
/** What the two of them take from it. Money in the hand first says little about what a promise from the same person is worth. */
export function lesson(d: Deal): { worker: Evidence | null; boss: Evidence | null } {
  const { boss, worker } = d.offer;
  return {
    worker: d.state === 'kept' ? word(d, true, worker, 'self', d.cover === 'voucher' ? 400 : 1000) : d.state === 'broken' ? word(d, false, worker, 'self', 1000) : null,
    boss: over(d) ? { ...word({ ...d, mended: 0 }, d.state !== 'no' && d.state !== 'walked', boss, 'self', 1000, d.at, worker), cover: d.offer.cover } : null,
  };
}
/** What somebody on the quay can tell from where they are standing. They can see who gets into the launch. They cannot see whose money it was,
 *  so a worker who pays their own way home makes a liar look like a man of his word. */
export function glimpse(d: Deal, who: Pid, sees: 'boarding' | 'left behind' | 'the money'): Evidence | null {
  if (d.state !== 'kept' && d.state !== 'broken' && d.state !== 'done') return null;
  if (sees === 'the money') return d.paid > 0 || d.mended > 0 ? word(d, d.paid > 0, who, 'saw', 850) : null;
  return word(d, sees === 'boarding', who, 'saw', sees === 'boarding' ? 450 : 700);
}
/** Too faint to be worth keeping. */
const FAINT = 60;
/** Somebody says it at a supper table. It arrives a little worse for wear, and the names of whoever saw it come with it. `trust` is how far the listener believes the teller, per 1000. */
export function carry(e: Evidence, teller: Pid, trust: number): Evidence | null {
  const eyes = e.eyes.map(x => ({ ...x, from: teller, hops: x.hops + 1, sure: cut(x.sure, trust, 1250) })).filter(x => x.sure >= FAINT);
  return eyes.length ? { ...e, how: 'heard', eyes, ...adds(eyes) } : null;
}
const rank = { self: 2, saw: 1, heard: 0 }, better = (a: Eyes, b: Eyes): number => b.sure - a.sure || a.hops - b.hops || a.from - b.from || Number(b.kept) - Number(a.kept);
/** Adds a thing to what somebody knows. One evening is one thing, however many people mention it and whatever order they mention it in. What
 *  happened to them stands. Two people who had it from the same pair of eyes count as one, and two pairs of eyes count as two. */
export function remember(history: History, e: Evidence): History {
  const i = history.findIndex(x => x.root === e.root && x.about === e.about);
  if (i < 0) return [...history, e].sort((a, b) => a.root - b.root || a.about - b.about);
  const was = history[i], top = rank[e.how] > rank[was.how] ? e : was, mended = Math.max(e.mended, was.mended), t = Math.min(e.t, was.t);
  let eyes = top.eyes;
  if (top.how !== 'self') { const best = new Map<Pid, Eyes>(); for (const x of [...was.eyes, ...e.eyes]) { const y = best.get(x.who); if (!y || better(x, y) < 0) best.set(x.who, x); } eyes = [...best.values()].sort((a, b) => a.who - b.who); }
  return history.map((h, n) => (n === i ? { ...top, mended, t, eyes, ...adds(eyes) } : h));
}
/** Putting it right afterwards, out of their own pocket. Words cost nothing and are worth it. Less than was owed is an insult and changes nothing;
 *  what was owed is a quarter of the way back; three times that is as far as money goes. It is never as good as having kept it. */
export function amends(d: Deal, cents: number): { deal: Deal; worker: Evidence | null } {
  if (d.state !== 'broken' || !Number.isInteger(cents) || cents <= 0) return { deal: d, worker: null };
  const deal = { ...d, mended: d.mended + cents };
  return { deal, worker: word(deal, false, d.offer.worker, 'self', 1000) };
}

// ---- nobody watching ----

export interface Evening {
  ask: Ask; worker: Worker; boss: Boss; till: Till;
  /** What the worker knows of the one asking, what the one asking knows of the worker, and what they remember of their own word. */
  knows: History; seen: History; mine: History;
  /** Bills that land on the desk after the asking and before the going home. Nobody knew. */
  comes?: readonly Claim[];
}
export interface Night { offer: Offer | null; deal: Deal | null; till: Till; knows: History; seen: History; mine: History; /** the debugger's copy */ why: { proposal: Proposal; stance: Stance | null; honour: Honour | null } }
/** One evening from the asking to the going home, with nobody playing either of them. */
export function evening(e: Evening): Night {
  const { worker, boss } = e, proposal = propose(boss, e.seen, e.mine, e.till, e.ask), late = (t: Till): Till => (e.comes?.length ? { ...t, claims: [...t.claims, ...e.comes] } : t);
  if (!proposal.cover) return { offer: null, deal: null, till: late(e.till), knows: e.knows, seen: e.seen, mine: e.mine, why: { proposal, stance: null, honour: null } };
  const offer: Offer = { ...e.ask, cover: proposal.cover };
  let thought = stance(worker, e.knows, offer), h: Honour | null = null;
  const reply = (o: Offer): Reply => ({ offer: o.id, who: worker.pid, says: thought.answer }), way = (): string | undefined => (thought.answer === 'other' ? thought.considered[0].note : undefined);
  let both = agree(open(offer), e.till, reply(offer), offer.t, way());
  if (both.deal.state === 'waiting') {
    both = answerAsk(both.deal, both.till, advance(boss, both.till, both.deal));
    if (both.deal.state === 'open') { thought = stance(worker, e.knows, both.deal.offer); both = agree(both.deal, both.till, reply(both.deal.offer), both.deal.offer.t, way()); }
  }
  both = { ...both, till: late(both.till) };
  if (both.deal.state === 'agreed') { if (both.deal.cover === 'promise') h = honour(boss, e.mine, both.till, both.deal); both = settle(both.deal, both.till, h?.how ?? 'till'); }
  const l = lesson(both.deal);
  return { offer, deal: both.deal, till: both.till, knows: l.worker ? remember(e.knows, l.worker) : e.knows, seen: l.boss ? remember(e.seen, l.boss) : e.seen, mine: l.worker ? remember(e.mine, l.worker) : e.mine, why: { proposal, stance: thought, honour: h } };
}

// ---- three people a scene can start from ----

const temper = new Map(CAST.map(p => [p.id, p.temper as Temper]));
/** What somebody from the book has on them on an ordinary weekday. Kit has a six-year-old and a bedtime. Jo has the workshop club on Fridays. Dell knows a drummer with a skiff. */
export function usual(pid: Pid, day: number): Worker {
  const mine = temper.get(pid) ?? ORDINARY, by = day * DAY + 1105, friday = weekNo(day * DAY) * 7 - 1 === day;
  return {
    pid, temper: mine, purse: pid === 12 ? 900 : 1500 + 400 * mine[3], hour: 1300 + 60 * (mine[0] + mine[3]),
    ...(pid === 3 ? { need: { what: 'bedtime', by, cost: null } } : pid === 8 && friday ? { need: { what: 'the club', by, cost: 9000 } } : {}),
    ...(pid === 12 ? { ways: [{ what: 'a skiff that belongs to a drummer', cents: 600, minutes: 45, sure: 700 }] } : {}),
  };
}
