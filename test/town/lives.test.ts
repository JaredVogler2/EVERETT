// Thirty years of people being born, falling out, moving house and dying, and the sums still come out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { castId } from '../../src/core/cast.ts';
import { joinHouse } from '../../src/core/town/roof.ts';
import type { State } from '../../src/core/town/state.ts';
import type { TownEventKind } from '../../src/core/town/types.ts';
import { faults, small, town, wednesday } from './kit.ts';

test('households, families, homes and jobs agree with one another for thirty years, and no cent goes missing', () => {
  for (const seed of [1, 2]) {
    const t = small(seed), all = t.money().all; for (let y = .25; y <= 30; y += .25) { t.advance(START + Math.round(y * YEAR)); assert.deepEqual(faults(t), [], `seed ${seed}, year ${y}`); }
    const m = t.money(); assert.ok(Math.abs(m.all - all) < .01, `${m.all - all} cents`); assert.ok(m.households > 0); for (const p of t.living()) assert.ok(t.person(p)!.cash >= 0, `${p} owes the tin`);
  }
});

test('a number is one person for good, and what happened stays happened', () => {
  const t = small(3), was = new Map(t.living().map(p => { const v = t.person(p)!; return [p, `${v.first} ${v.last} ${v.born}`] as const; })), early = t.events({ until: START + YEAR }); t.advance(START + YEAR); const year = t.events({ since: START, until: START + YEAR - 1 }).map(e => JSON.stringify(e)); assert.ok(early.length < year.length);
  t.advance(START + 25 * YEAR); for (const [p, who] of was) { const v = t.person(p)!; assert.equal(`${v.first} ${v.last} ${v.born}`, who); } assert.deepEqual(t.events({ since: START, until: START + YEAR - 1 }).map(e => JSON.stringify(e)), year);
  let last = 0, at = -Infinity; for (const e of t.events()) { assert.equal(e.id, last + 1); assert.ok(e.t >= at); for (const w of e.why) { assert.ok(w < e.id); assert.ok(t.event(w)!.t <= e.t); } for (const p of e.who) assert.ok(t.person(p), `${p} was never anybody`); last = e.id; at = e.t; }
  assert.equal(t.person(0), undefined); assert.equal(t.person(39), undefined, 'Etta is not born yet'); assert.equal(t.person(50), undefined); assert.equal(t.person(1e6), undefined); assert.equal(t.event(0), undefined); assert.equal(t.event(last + 1), undefined);
});

test('the dead do not work, marry, or turn up, and can still be asked about', () => {
  const t = town(7, 12), done = new Set(['hired', 'quit', 'letgo', 'retired', 'applied', 'accepted', 'qualified', 'ill', 'well', 'late', 'missed', 'moved', 'evicted', 'partnered', 'parted', 'arrived', 'left', 'rentshort', 'kept', 'gave']); let dead = 0, away = 0, back = 0;
  for (const e of t.events({ kinds: ['died'] })) {
    const p = e.who[0], v = t.person(p)!; dead++; assert.equal(v.died, e.t); assert.equal(v.job, null); assert.equal(v.home, null); assert.deepEqual(v.household, []); assert.equal(v.age, e.n ?? 0, 'the age on the card is the age they were');
    for (const x of t.events({ who: p, since: e.t })) assert.ok(x.t === e.t || !done.has(x.kind), `${p} ${x.kind} after the funeral`); if (dead % 6) continue; assert.equal(t.whereabouts(p, e.t + DAY).doing, 'gone'); assert.notEqual(t.whereabouts(p, e.t - DAY).doing, 'gone', 'and was somewhere the day before');
  }
  for (const e of t.events({ kinds: ['left'] })) for (const p of e.who) { away++; if (t.events({ who: p, since: e.t, kinds: ['arrived'] }).length) back++; else if (away % 25 === 0) assert.equal(t.whereabouts(p, e.t + 3 * DAY).doing, 'gone'); }
  assert.ok(dead > 120 && away > 250 && back > 3, `${dead} ${away} ${back}`); const live = new Set(t.living()); for (const e of t.events({ kinds: ['died'] })) assert.ok(!live.has(e.who[0]));
});

test('no two lives are cut from the same cloth', () => {
  const t = town(7, 12), live = t.living(), share = (l: readonly number[], f: (p: number) => boolean): number => l.filter(f).length / Math.max(1, l.length), aged = (a: number, b: number): number[] => live.filter(p => { const n = t.person(p)!.age; return n >= a && n < b; }), paired = (p: number): boolean => t.person(p)!.ties.some(x => x.kind === 'partner' && !t.person(x.to)!.died), some = (k: TownEventKind): number => t.events({ kinds: [k] }).length;
  assert.ok(live.length > 1700 && live.length < 2700, `${live.length} people`); const young = share(aged(20, 26), paired), settled = share(aged(36, 60), paired), old = share(aged(75, 120), paired); assert.ok(young > .2 && young < .6, `${young} of the young are with somebody`); assert.ok(settled > .6 && settled < .82, `${settled} of the middle-aged`); assert.ok(old > .15 && old < .6, `${old} of the old, who have mostly outlived somebody`);
  for (const [k, lo, hi] of [['born', 200, 450], ['died', 140, 340], ['partnered', 150, 450], ['parted', 40, 220], ['arrived', 100, 800], ['left', 100, 800], ['evicted', 3, 80], ['fellout', 30, 2000], ['madeup', 10, 2000], ['ill', 500, 6000]] as const) assert.ok(some(k) >= lo && some(k) <= hi, `${k}: ${some(k)}`);
  const firsts = new Map<string, number>(); for (const p of live) firsts.set(t.person(p)!.first, 1 + (firsts.get(t.person(p)!.first) ?? 0)); assert.ok(Math.max(...firsts.values()) < 25, 'too many of one name');
});

test('twelve people each and no more, each side keeping its own account, with close circles and people who join them up', () => {
  const t = town(7, 12), live = t.living(); let uneven = 0, pairs = 0, dear = 0, late = 0; for (const p of live) {
    const v = t.person(p)!; assert.ok(v.ties.length <= 12); assert.equal(new Set(v.ties.map(x => x.to)).size, v.ties.length); assert.ok(v.memories.length <= 8);
    for (const x of v.ties) { assert.notEqual(x.to, p); for (const n of [x.trust, x.warmth, x.strain]) assert.ok(n >= 0 && n <= 100); assert.ok(x.met <= t.now); if (x.warmth > 60) dear++; const back = t.person(x.to)!.ties.find(y => y.to === p); if (back) { pairs++; if (Math.abs(back.warmth - x.warmth) > 3) uneven++; } }
    const mates = v.ties.filter(x => x.kind === 'partner'); assert.ok(mates.length < 2, `${p} is with ${mates.map(x => x.to)}`); for (const m of mates) if (t.person(m.to)!.died) late++; else assert.ok(t.person(m.to)!.ties.some(x => x.kind === 'partner' && x.to === p), `${p} thinks they are with ${m.to}`);
  }
  assert.ok(uneven > pairs / 3, 'people do not feel exactly the same about each other'); assert.ok(dear > live.length); assert.ok(late > 10, 'somebody they lost is still theirs, until there is somebody new'); const c = t.census(); assert.ok(c.bridges > 40 && c.bridges < live.length / 2, `${c.bridges} bridges`); assert.ok(c.solitary > 10 && c.solitary < 300, `${c.solitary} on their own`);
});

test('somebody with nobody still has a day, and a reason', () => {
  const t = town(7, 12), noon = wednesday(t.now - 20 * DAY), alone = t.solitary(); assert.ok(alone.length > 5); let out = 0;
  for (const p of alone.slice(0, 40)) { const day = t.day(p, noon); assert.equal(day[0].from, noon); assert.equal(day.at(-1)!.until, noon + DAY); if (new Set(day.map(x => x.spot)).size > 1) out++; const v = t.person(p)!; assert.ok(v.want.kind); assert.equal(v.household.length, 1); }
  assert.ok(out > Math.min(40, alone.length) / 2, `${out} of them went out`); assert.ok(t.person(castId('dell'))?.id === castId('dell'));
});

test('nobody dies of a bad knee, learns the same thing twice for no reason, or has a small child for a best friend', () => {
  const t = town(7, 12); let ill = 0, courses = 0; for (const e of t.events({ kinds: ['died'], limit: Infinity })) for (const w of e.why.map(x => t.event(x)!)) if (w.kind === 'ill') { ill++; assert.doesNotMatch(w.note!, /\b(knee|wrist|ankle|arm|back|tonsils|ear|burn|cut|fever)\b/); assert.ok(e.note, 'and it is said of what'); }
  assert.ok(ill > 60, `${ill} died of something they had`);
  const given = new Map<string, number>(); for (const a of t.applications({}).filter(x => x.state === 'accepted').sort((x, y) => x.id - y.id)) {
    courses++; const k = `${a.who} ${a.trade}`, was = given.get(k); if (was) { const between = (kinds: TownEventKind[]): number => t.events({ who: a.who, since: was, until: a.t, kinds }).length; assert.ok(between(['left']) || between(['letgo', 'quit']) && !between(['qualified']), `${a.who} was taught ${a.trade} twice without going away in between, or losing the place before the end`); } given.set(k, a.t);
  }
  assert.ok(courses > 100, `${courses} places`); let friends = 0; for (const p of t.living()) { const v = t.person(p)!; if (v.age < 25) continue; for (const x of v.ties) if (x.kind === 'friend') { const o = t.person(x.to)!; friends++; assert.ok(o.age > 13 || o.died !== undefined || o.left !== undefined, `${v.first}, ${v.age}, and ${o.first}, ${o.age}`); } } assert.ok(friends > 1000);
});

test('a car goes along when nobody stays behind to need it', () => {
  const t = town(7), s = (t as unknown as { s: State }).s, P = s.people, H = s.houses, alone = t.living().filter(p => p > 63 && t.person(p)!.age > 24 && H.size[P.house[p]] === 1), drives = alone.find(p => H.car[P.house[p]])!, walks = alone.filter(p => !H.car[P.house[p]] && s.homes.rooms[H.home[P.house[p]]] > 1), pair = t.living().find(p => P.partner[p] > p && H.car[P.house[p]] && H.size[P.house[p]] === 2)!;
  joinHouse(s, [drives], P.house[walks[0]], []); assert.equal(H.car[P.house[walks[0]]], 1, 'theirs now'); assert.equal(t.person(walks[0])!.car, true); const old = P.house[pair]; joinHouse(s, [pair], P.house[walks[1]], []); assert.equal(H.car[P.house[walks[1]]], 0, 'somebody at the old house still needs it'); assert.equal(H.car[old], 1);
});
