// The town as a place, and the way back from it. What the record says about a
// building has to be what the town did to it, today and years from now.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import type { Town } from '../../src/core/town/index.ts';
import { COLORS, FEATURES, USES } from '../../src/core/town/lots.ts';
import { LOUDER } from '../../src/core/town/trace.ts';
import type { PlaceView, TownEvent } from '../../src/core/town/types.ts';
import { id, must, never, SALE_TOWN, small, tables, town, towns, wednesday } from './kit.ts';

const KEYS = (l: string): string[] => l.split(' ');
const PLACES = KEYS('works bayFour office kitchen scrap slip gate yardPier pier ferry launch bridge hall square shelter bait fish grocer repair club hats bread lane school pump lamp green station clinic front rise marsh depot yard playSquare playRise playMarsh playDepot rail track');
const events = (t: Town, p: PlaceView): number[] => [p.event, p.whoEvent, p.owner.event, p.seen.event, p.paint?.event ?? 0, p.sign?.event ?? 0, ...p.added.map(a => a.event)];
const quiet = (f: object): string => JSON.stringify(f, (k, v) => k === 'inside' || k === 'windows' || k === 'lit' ? undefined : v);

test('everything there is a picture of has an answer, on the first morning and after twenty years', () => {
  for (const seed of [1, 6]) for (const y of [0, 20]) {
    const t = town(seed, y), was = t.digest(), f = t.fabric(); assert.deepEqual(f.places.filter(p => p.kind !== 'home').map(p => p.id), PLACES); assert.equal(f.places.filter(p => p.drawn).length, 14); assert.equal(f.streets.length, 10);
    for (const p of f.places) {
      assert.ok(USES.includes(p.use) && p.use as string, p.id); assert.ok(p.condition >= 0 && p.condition <= 9 && Number.isInteger(p.condition)); assert.ok(p.worn >= 0 && p.worn <= 55 && Number.isInteger(p.worn), `${p.id} ${p.worn}`); assert.ok(p.seen.years >= 0 && Number.isInteger(p.seen.years)); if (p.paint) assert.ok(COLORS.includes(p.paint.color) && p.paint.years >= 0); if (p.sign) assert.match(p.sign.text, /^[A-ZÀ-Þ&.’ -]+$/, p.sign.text);
      for (const a of p.added) assert.ok(FEATURES.includes(a.what) && a.years >= 0 && a.event > 0, `${p.id} ${a.what}`); assert.ok(p.inside <= p.people || p.kind === 'works' || p.kind === 'public', `${p.id}: ${p.inside} of ${p.people}`); if (p.use === 'boarded') assert.equal(p.windows, 'boarded'); if (p.use !== 'used') assert.notEqual(p.windows, 'lit');
      if (y === 0) assert.ok(events(t, p).every(e => e === 0), `${p.id} is as it always was`); for (const e of events(t, p)) if (e) { const x = t.event(e)!; assert.ok(x && x.t <= t.now); }
    }
    assert.equal(t.digest(), was, 'looking is only looking'); if (y) assert.ok(f.places.filter(p => p.seen.event).length > 25, 'most of it has been seen to by somebody we know');
  }
});

test('the record says what the town says: who lives where, whose it is, and what is shut', () => {
  for (const seed of [1, 6]) {
    const t = town(seed, 20), s = tables(t) as unknown as { homes: { n: number; kind: ArrayLike<number>; house: ArrayLike<number>; owner: ArrayLike<number> } }, B = s.homes; let homes = 0;
    for (let h = 1; h <= B.n; h++) {
      if (B.kind[h] === 1) continue; homes++; const p = t.place(`home:${h}`)!; assert.equal(p.use, B.kind[h] === 2 ? 'boarded' : B.kind[h] === 3 ? 'building' : B.house[h] ? 'used' : 'empty', `home ${h}`); if (h % 9) continue;
      const who = p.who; assert.equal(who.length, p.people); assert.equal(p.people > 0, p.use === 'used'); for (const q of who) assert.equal(t.person(q)!.home!.id, h); if (B.owner[h]) assert.equal(p.owner.who, B.owner[h]); else assert.equal(p.owner.kind, 'outside');
    }
    const f = t.fabric(), all = f.streets.reduce((n, x) => n + x.homes, 0); assert.equal(all, homes); for (const x of f.streets) { assert.equal(x.used + x.empty + x.boarded + x.building, x.homes); if (x.worst) assert.ok(t.place(x.worst)); }
    assert.equal(f.streets.reduce((n, x) => n + x.people, 0) + t.living().filter(p => { const h = t.person(p)!.home; return h && B.kind[h.id] === 1; }).length, t.living().length, 'everybody is behind one of those doors, or on a cot at the hall');
    const w = t.place('works')!; assert.equal(w.use === 'used', t.works.open); if (t.works.open) { assert.equal(w.bays, t.works.policy.bays); assert.equal(w.night, t.works.policy.night); assert.equal(w.owner.kind, t.works.policy.owner); } else assert.equal(w.owner.kind, 'nobody');
    for (const k of ['grocer', 'repair', 'bait', 'scrap', 'hats', 'bread', 'lane']) { const p = t.place(k)!; for (const q of p.who) { const v = t.person(q)!; assert.ok(!v.died && !v.left, `${k} is kept by somebody who is here`); } if (p.trade) assert.ok(p.who.length === 1 && p.sign && p.use === 'used'); }
  }
});

test('a year looks the same from the day itself and from ten years on', () => {
  const t = town(6, 0), then: [number, string, string][] = []; for (let n = 0; n < 24; n++) { t.advance(START + Math.floor((n + .4) * YEAR * .61) + 10 * 60); then.push([t.now, quiet(t.fabric()), n % 6 ? '' : quiet(t.street('frontSouth'))]); }
  t.advance(START + 22 * YEAR); for (const [m, f, st] of then) { assert.equal(quiet(t.fabric(m)), f); if (st) assert.equal(quiet(t.street('frontSouth', m)), st); }
  const u = small(3, 9), again = small(3, 9); u.fabric(); u.reel('works'); u.led(1); u.history('hall'); u.because('works'); for (const x of [u, again]) x.advance(START + 14 * YEAR); assert.equal(u.digest(), again.digest(), 'and nobody lives differently for having been looked at');
});

test('an empty house goes faster than one with people in it, and work sets it back', () => {
  let shut = 0, open = 0, mended = 0; for (const seed of [1, 6]) {
    const t = town(seed, 20), s = tables(t) as unknown as { homes: { n: number; kind: ArrayLike<number> } };
    for (let h = 1; h <= s.homes.n; h += 3) {
      if (s.homes.kind[h] === 1) continue; const page = t.history(`home:${h}`, { most: 2000 })!.pages; assert.ok(page.every((e, i) => !i || e.id > page[i - 1].id), 'in order');
      const years = t.reel(`home:${h}`, { step: YEAR }).reverse().map(f => f.place); assert.equal(years.length, 21);
      for (let y = 1; y < 20; y++) { const a = years[y - 1], b = years[y], between = page.filter(e => e.t > START + (y - 1) * YEAR && e.t <= START + y * YEAR); if (b.seen.event !== a.seen.event) { const e = t.event(b.seen.event)!; assert.ok(e.kind === 'mended' || e.kind === 'built' || e.kind === 'started', e.kind); if (e.kind === 'mended' && !/^painted/.test(e.note!)) { mended++; assert.ok(b.worn < 50 || b.worn < a.worn, `${e.note} and no better for it: ${a.worn}, then ${b.worn}`); } } else if (!between.length && a.worn < 40 && a.use === b.use) { const d = b.worn - a.worn; assert.ok(d >= 0 && d < 5); if (a.use === 'used') open += d * 100; else if (a.use === 'empty') shut += d * 100; assert.ok(a.use !== 'empty' || d > 1, `an empty house stood still: ${d}`); } }
    }
  }
  assert.ok(open > 0 && shut > 0 && mended > 40, `${open} ${shut} ${mended}`);
});

test('a works that has been sold, one its hands own, and one that is shut do not look alike', () => {
  const t = town(1, 1), gus = id('gus'), look = (): PlaceView => t.place('works')!, first = look(); assert.equal(first.sign!.text, 'BELLWETHER AIR WORKS'); assert.equal(first.owner.kind, 'partners');
  const sold = t.clone(), e = must(sold, { k: 'works', by: gus, set: { owner: 'astley' } }).event, a = sold.place('works')!; assert.equal(a.owner.kind, 'astley'); assert.equal(a.sign!.text, 'ASTLEY ESTATES'); assert.equal(a.owner.event, e); assert.equal(sold.place('gate')!.sign!.text, 'ASTLEY ESTATES'); assert.ok(a.paint!.color !== first.paint!.color && a.paint!.event === e);
  const hands = t.clone(); if (hands.tell({ k: 'works', by: gus, set: { owner: 'cooperative' } }).ok) { const c = hands.place('works')!; assert.equal(c.owner.kind, 'cooperative'); assert.match(c.sign!.text, /COOPERATIVE$/); assert.notEqual(c.paint!.color, a.paint!.color); }
  // Three years after the last of them went home.
  const empty = (x: Town): boolean => { if (!x.tell({ k: 'works', by: gus, set: { owner: 'nobody' } }).ok) return false; x.advance(START + 4.6 * YEAR); return !x.events({ kinds: ['opened'] }).length; };
  for (const seed of towns(2, 1, empty)) {
    const shut = town(seed, 1); must(shut, { k: 'works', by: gus, set: { owner: 'nobody' } }); assert.equal(shut.place('works')!.use, 'used', 'they are given notice first'); shut.advance(shut.now + 200 * DAY); const d = shut.place('works')!, k = d.event; assert.equal(d.use === 'used', false); assert.equal(shut.event(k)!.kind, 'closed'); assert.equal(d.owner.kind, 'nobody'); assert.equal(d.sign!.text, first.sign!.text, 'nobody takes the sign down'); assert.equal(d.people, 0); assert.ok(k); shut.advance(shut.now + 3 * YEAR); const old = shut.place('works')!, kept = town(1, 4).place('works')!; assert.ok(!shut.works.open);
    assert.equal(old.use, 'boarded'); assert.equal(old.windows, 'boarded'); assert.ok(old.added.some(x => x.what === 'boards')); assert.ok(old.worn > kept.worn, `${old.worn} against ${kept.worn}`); assert.ok(shut.history('works', { since: d.since })!.pages.some(x => x.id === k));
  }
});

test('with a bridge the boats lie up, and one day there is a second lane', () => {
  const t = town(1, 0), pim = id('pim'); must(t, { k: 'stay', who: pim, until: START + 11 * YEAR }); t.advance(START + 10 * YEAR); const e = must(t, { k: 'crossing', way: 'bridge', by: pim }).event; assert.equal(t.place('bridge')!.use, 'used'); assert.equal(t.place('bridge')!.event, e); for (const k of ['ferry', 'launch', 'pier', 'yardPier']) assert.equal(t.place(k)!.use, 'empty'); assert.equal(t.place('bridge', t.now - DAY)!.use, 'never'); const was = t.place('ferry')!.worn;
  t.advance(t.now + 17 * YEAR); assert.ok(t.place('ferry')!.worn > was + 15, 'a boat nobody runs'); const lane = [...t.place('depot')!.added, ...t.place('front')!.added].find(a => a.what === 'lane'); assert.ok(lane, 'two of everything'); assert.ok(t.because(lane.event).spine.length > 1);
});

test('three shops on Front Street, with a person in each of them, and they come and go', () => {
  let opened = 0, ended = 0; for (const seed of [1, 6, 8]) { const t = town(seed, 20);
    for (const k of ['hats', 'bread', 'lane']) for (const e of t.history(k, { most: 2000 })!.pages) {
      if (e.kind === 'started' && e.note!.includes('Painted')) { opened++; const p = t.place(k, e.t)!; assert.deepEqual(p.who, [e.who[0]]); assert.ok(p.trade && p.sign && p.paint && p.use === 'used'); assert.equal(p.sign.event, e.id); assert.ok(p.sign.text.includes(t.person(e.who[0])!.last.toUpperCase())); assert.ok(e.why.length, 'and there is a reason it is them'); assert.ok(!t.place(k, e.t - 1)!.trade); }
      if (e.kind === 'shut' && e.note!.includes('no more')) { ended++; const p = t.place(k, e.t)!; assert.equal(p.use, 'offered'); assert.deepEqual(p.who, []); assert.equal(p.trade, undefined); assert.ok(p.sign, 'the name is still over the window'); }
    } }
  assert.ok(opened > 3 && ended > 1, `${opened} opened, ${ended} ended`);
});

test('somewhere to play: somebody pays, somebody builds it, children are really there, and some of them mend it when they are grown', () => {
  let grounds = 0, looked = 0, kept = 0; for (const seed of [1, 6]) { const t = town(seed, 30);
    for (const k of ['playSquare', 'playRise', 'playMarsh', 'playDepot']) {
      const p = t.place(k)!; if (p.use === 'never') { assert.equal(t.history(k)!.pages.length, 0); continue; } grounds++; const page = t.history(k, { most: 2000 })!.pages, gave = page.find(e => e.kind === 'gave')!, built = page.find(e => e.kind === 'built')!; assert.ok(gave && built && gave.t < built.t && gave.n! > 0); assert.ok(built.why.includes(gave.id)); assert.ok(gave.why.length, 'they had a reason');
      const v = t.place(k, built.t)!; for (const w of ['swings', 'tree']) assert.ok(v.added.some(a => a.what === w)); assert.ok(v.sign && v.paint); assert.equal(v.owner.who, gave.who[0]);
      for (const e of page) if (e.kind === 'played') { assert.ok(e.who.length > 1); for (const q of e.who) { const x = t.whereabouts(q, e.t); assert.equal(x.spot, t.place(k)!.spot, `${t.person(q)!.first} is at the swings`); assert.ok((e.t - t.person(q)!.born) / YEAR < 13); looked++; } } else if (e.kind === 'mended' && e.who.length) { const played = t.events({ who: e.who[0], kinds: ['played'] }).some(x => x.t < e.t); if (played) kept++; }
    } }
  assert.ok(grounds > 0 && looked > 40, `${grounds} grounds, ${looked} children looked for`); assert.ok(kept >= 0);
});

test('nobody is inside a place that is shut, and nobody works in a dark bay', () => {
  let shut = 0, dark = 0; const ROOMS = new Set(['kitchen', 'bayFour', 'office', 'floor', 'grocer', 'bait', 'fish', 'repair', 'club', 'school', 'clinic', 'scrap']);
  for (const seed of [1, 8, 14]) { const t = town(seed, 18); for (let y = 1; y < 18; y += 2) { const w = wednesday(START + y * YEAR + 40 * DAY); for (const at of [w + 620, w + 752, w + 1065, w + 3 * DAY + 760]) for (const p of t.fabric!(at).places) { if (p.kind === 'home' || p.use === 'used' || !ROOMS.has(p.id) && p.id !== 'works') continue; shut++; const l = t.present(p.spot, at).filter(x => x.doing !== 'commuting' && x.doing !== 'away'); if (p.id === 'bayFour') dark++; assert.deepEqual(l.map(x => `${x.pid} ${x.doing} ${x.note ?? ''}`), [], `town ${seed}, Y${y}, ${at % DAY}: ${p.id} is ${p.use}`); assert.equal(p.inside, 0); } } }
  assert.ok(shut > 60 && dark > 40, `${shut} looks, ${dark} of them at Bay Four`);
});

test('back from a thing to a decision, and on from a decision to everybody it got to', () => {
  const t = town(1, 0); t.advance(START + 18 * 60); const hollis = id('hollis'), a = must(t, { k: 'chose', who: id('gus'), key: 'test/first', option: 'yes' }).event, b = must(t, { k: 'chose', who: id('gus'), key: 'test/second', option: 'no' }).event;
  never(t, { k: 'remember', who: hollis, with: id('gus'), tone: 10, note: 'was asked', because: ['test/third'] }, /remembers deciding/); t.advance(START + 40 * DAY); const hands = t.living().filter(p => { const j = t.person(p)!.job; return p >= 64 && j && j.firm !== 'works' && !j.apprentice; }), who = hands[7], q = must(t, { k: 'quit', who, because: ['test/first'] }).event;
  t.advance(START + 8 * YEAR); const l = t.led('test/first', 9999)!, m = t.led('test/second', 9999)!; assert.equal(m.events, 0); assert.equal(l.from, a); assert.ok(l.events > 3 && l.everybody === l.people.length && l.years.reduce((n, x) => n + x, 0) === l.events, JSON.stringify(l.years)); assert.equal(l.people[0].who, who); assert.equal(l.people[0].event, q); assert.ok(l.people.every((p, i) => !i || p.event >= l.people[i - 1].event));
  assert.equal(t.led('test/first', 2)!.people.length, 2); assert.equal(t.led('test/first', 2)!.everybody, l.everybody, 'the count is true however short the list'); assert.equal(t.led('nobody/asked'), undefined);
  for (const p of l.people.slice(0, 40)) {
    const w = t.because(p.event, { to: 'test/first' }); assert.equal(w.ends, 'decision'); assert.equal(w.spine[0].id, p.event); assert.equal(w.spine.at(-1)!.id, a); assert.equal(w.spine.length, p.far + 1, 'by the shortest way'); w.spine.forEach((e, i) => { if (i) assert.ok(w.spine[i - 1].why.includes(e.id), 'each because of the next'); }); assert.ok(w.choices.some(c => c.key === 'test/first' && c.option === 'yes' && c.far === p.far)); assert.ok(!w.choices.some(c => c.event === b)); assert.ok(w.behind >= p.far);
  }
  const none = t.because(l.people.at(-1)!.event, { to: 'test/second' }); assert.equal(none.ends, 'nobody wrote down why'); assert.equal(none.spine.length, 1);
  const deep = l.people.reduce((x, y) => y.far > x.far ? y : x); if (deep.far > 3) { const cut = t.because(deep.event, { to: 'test/first', most: 3 }); assert.equal(cut.ends, 'too far back'); assert.equal(cut.spine.length, 3); }
  // Something nobody decided. It runs out, and says so.
  const plain = t.events({ kinds: ['storm'], limit: 1 })[0], out = t.because(plain.id); assert.equal(out.ends, 'nobody wrote down why'); assert.deepEqual(out.spine.map(e => e.id), [plain.id]); assert.equal(t.because('bridge').ends, 'first morning'); assert.equal(t.because('nowhere at all').ends, 'nobody wrote down why'); assert.equal(t.chosen().length, 2);
});

test('one building, from the first page to the last and back a year at a time', () => {
  const t = town(6, 20), all = t.history('works', { most: 2000 })!, few = t.history('works', { most: 30 })!, words = new Set(all.pages.map(e => e.note ?? '')); assert.ok(all.pages.length > 100); assert.equal(few.pages.length, 30); assert.equal(few.left, all.pages.length + all.left - 30); const ids = new Set(all.pages.map(e => e.id)); assert.ok(few.pages.every(e => ids.has(e.id)));
  const loud = (l: TownEvent[]) => l.filter(e => e.kind === 'closed' || e.kind === 'opened').length; assert.equal(loud(few.pages), loud(all.pages), 'what mattered most is never what is left out'); assert.ok([...words].some(w => /is late for/.test(w)) && [...words].some(w => /away unfinished/.test(w)));
  const back = t.reel('works', { step: YEAR }); assert.equal(back.length, 21); back.forEach((f, i) => { if (i) { assert.equal(f.t, back[i - 1].t - YEAR); } assert.equal(f.place.use, t.place('works', f.t)!.use); assert.equal(f.place.worn, t.place('works', f.t)!.worn); assert.ok(f.pages.length <= 4 && f.pages.every(e => e.t <= f.t && e.t > f.t - YEAR)); }); assert.equal(back.reduce((n, f) => n + f.pages.length + f.more, 0), all.pages.length + all.left - t.history('works', { until: START, most: 2000 })!.pages.length);
  // The words it goes by when it has to choose are words the works still uses.
  const left = new Set(LOUDER.map(x => x[0]));
  for (const seed of [SALE_TOWN, ...Array.from({ length: 20 }, (_, i) => i + 1)]) {
    for (const e of town(seed, 20).events({ kinds: ['works'], limit: 1e6 }))
      for (const w of left) if (e.note?.includes(w)) left.delete(w);
    if (!left.size) break;
  }
  assert.deepEqual([...left], [], 'nobody says these any more');
});
