// A thread on a boarded-up building, and what's at the other end of it. Everything it says has to be in the town's own
// record, one thing the reason for the next, and the other town has to be one that was lived through, not one anybody wrote.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { annal, shared } from '../src/content/annals.ts';
import { alone, flip, GATE, madeSo, TWICE } from '../src/content/came.ts';
import { ago, apart, asFar, Loom, loose, made, skeinOf, SPOTS, stamp, stands, told, unlike, type Loose, type Skein, type Stitch } from '../src/content/loom.ts';
import { DAY, START, YEAR } from '../src/core/clock.ts';
import { Game, quickly } from '../src/core/game.ts';
import type { View, Work } from '../src/core/scene.ts';
import type { TownApi, TownEvent } from '../src/core/town/types.ts';
import { id, must, small } from './town/kit.ts';
import { rig } from './wander.ts';

const done = <T>(g: Generator<Work, T, void>): T => quickly(g), room = (v: View): string => v.key.replace(/[~#].*/, '');
/** The town of that number, so many years after that evening, with nobody in the story lifting a finger. */
const lived = (i: number, other = false): TownApi => { const x = TWICE[i]; return done(alone(rig().town(x.seed), other ? flip(x.c, x.key, x.other) : x.c, START + x.year * YEAR)); };
// Reading a thread needs only the first history. Live the other one when
// a test actually follows the thread and asks for a different answer.
const far = new Map<number, TownApi>();
function history(i: number, other = false): TownApi {
  const key = i * 2 + Number(other), known = far.get(key);
  if (known) return known;
  const town = lived(i, other); far.set(key, town); return town;
}
const both = (i: number) => ({ mine: history(i), other: history(i, true) });
/** Somebody at the table on the first evening, and nothing lived since. */
const evening = (seed: number, c = TWICE[0].c): Game => { const g = quickly(Game.start(rig(), seed, 'nell')); let n = 0; while (g.view.scene !== 'under' && n++ < 200) { const v = g.view, want = { 'nell/bell': c.pilot, 'kit/token': c.runner, 'ruth/gate': c.driver }[v.key.replace(/[~#].*/, '')], a = v.acts.find(x => x.id === want && !x.off)?.id; quickly(g.step(a ?? g.suggest())); } return g; };
const pulled = (i: number): { l: Loom; f: Loose; g: Game } => {
  const x = TWICE[i], { mine, other } = both(i), t = mine.now, p = mine.place!(x.place, t)!, event = made(p).find(e => skeinOf(mine, x.place, e, x.key, t))!; assert.ok(event, `${x.place}: nothing leads back`);
  const g = evening(x.seed, x.c), f: Loose = { place: x.place, event, key: x.key, to: x.other, imagined: null, far: { mine, other } }, l = new Loom(g, f); l.fresh = () => rig().town(x.seed); done(l.open()); return { l, f, g };
};

test('what two lines have in common is said in both, in one sentence and a few words', () => {
  assert.deepEqual(shared('Samir Tavares, engine fitter, was let go from the works.', 'Samir Tavares was taken on at the works as an engine fitter.'), ['Samir Tavares', 'Samir Tavares']);
  assert.deepEqual(shared('Ivo’s brother caught his train.', 'Etta was born, to Joelle and Ivo.'), ['Ivo’s', 'Ivo']);
  assert.equal(shared('Nell held the boat.', 'Ruth went at 6:20.'), null); assert.equal(shared('They were taken on. Jo went home.', 'She was taken on. Kit went home.'), null, 'nothing worth a thread');
  const [a, b] = shared('The works was late with the survey plane for Heron Flats Timber. There was no bay free.', 'Heron Flats Timber took the survey plane away from the works unfinished.')!; assert.equal(a, 'Heron Flats Timber'); assert.equal(b, a);
});

test('the time between two things is said the way anybody would say it', () => {
  assert.equal(ago(YEAR - 1, YEAR), 'Yesterday');
  assert.equal(ago(YEAR - 1, YEAR + 4 * DAY), 'Last December');
  assert.equal(ago(START, START + 18 * DAY), 'In October');
  const t = START + 3 * YEAR + 100 * DAY; assert.deepEqual([0, 1, 3, 7, 14, 24, 32, 64, 330, 400, 560, 1100].map(d => apart(t, t + d * DAY, 'before')), ['The same day', 'The day before', 'Three days before', 'A week before', 'Two weeks before', 'Three weeks before', 'A month before', 'Two months before', 'Eleven months before', 'A year before', 'Two years before', 'Three years before']);
  assert.equal(apart(t + 700 * DAY, t, 'after'), 'Two years after'); assert.equal(stamp(START + 18 * 60), 'That evening'); assert.match(stamp(START + 18.5 * YEAR), /^[A-Z][a-z]+, eighteen years on$/); assert.match(ago(t, t + 5 * YEAR), /^Five years ago, in [A-Z][a-z]+$/);
});

test('ten threads: every line is in the record, each because of the next, and all but a few with a word in common', () => {
  let n = 0, none = 0, longest = 0; const ends = new Set<string>();
  for (const [i, x] of TWICE.entries()) {
    const mine = history(i), t = mine.now, p = mine.place!(x.place, t)!, k = made(p).map(e => skeinOf(mine, x.place, e, x.key, t)).find(k => k) as Skein; assert.ok(k, `${x.seed} ${x.place}`); longest = Math.max(longest, k.pages.length); assert.ok(k.pages.length <= 40);
    const on = k.pages.filter(s => s.on), spine = mine.because!(k.pages.find(s => s.on)!.id, { to: x.key })!.spine; assert.equal(spine.at(-1)!.id, on.at(-1)!.id); assert.equal(spine.at(-1)!.note, `${x.key} ${k.option}`); ends.add(on.at(-1)!.say);
    // What was left out of the thread is the same thing over again.
    const have = new Set(on.map(s => s.id)); spine.forEach((e, j) => { if (!have.has(e.id)) assert.equal(spine[j - 1].kind, e.kind, 'left out'); if (j) assert.ok(spine[j - 1].why.includes(e.id)); });
    k.pages.forEach((s, j) => {
      const e = mine.event(s.id) as TownEvent; assert.equal(e.t, s.t); assert.equal(e.kind, s.kind); if (j) assert.ok(k.pages[j - 1].t >= s.t, 'latest first'); assert.ok(s.who.length <= 10); for (const q of s.who) assert.ok(mine.person(q), 'somebody');
      for (const line of [s.say, s.more ?? 'So.', `${s.when}.`, `${s.date}.`]) { assert.match(line, /^[A-Z0-9].*[.]$/, line); assert.doesNotMatch(line, /undefined|null|NaN|someone|'|"|  | ,|\.\./, line); } if (s.up) assert.ok(s.say.includes(s.up)); if (s.down) assert.ok(s.say.includes(s.down));
    });
    on.forEach((s, j) => { if (j) { n++; if (!s.up) { none++; } assert.equal(!!s.up, !!on[j - 1].down); } });
  }
  assert.ok(none / n < .12, `${none} of ${n} have nothing in common`); console.log(`# ten threads, the longest ${longest} rows; ${n - none} of ${n} neighbours share a word`); console.log(`# they end in: ${[...ends].join(' / ')}`);
});

function comparison(i: number): string[] {
  const x = TWICE[i], mine = history(i), other = lived(i, true), p = mine.place!(x.place, mine.now)!;
  const thread = skeinOf(mine, x.place, madeSo(p, x), x.key, mine.now);
  assert.ok(thread);
  return told(mine, other, thread, x.other).slice(0, 2).map(row => row.text);
}

test('the same workers under a different sign still leave a visible difference', () => {
  const mine = small(7), sold = mine.clone();
  must(sold, { k: 'works', by: id('gus'), set: { owner: 'astley' }, asked: true });
  const page: Skein = { place: 'works', name: 'the works', spot: 'floor', key: 'gus2/bay', option: 'house', t: sold.now, pages: [] };
  const before = mine.place('works')!, after = sold.place('works')!;
  assert.equal(before.people, after.people);
  assert.notEqual(before.sign!.text, after.sign!.text);
  const [a, b] = told(mine, sold, page, 'sell');
  assert.ok(a.text.includes(after.sign!.text));
  assert.ok(b.text.includes(before.sign!.text));
});

test('a different sign on two boarded buildings is still visible from the road', () => {
  const town = small(7), sold = town.clone();
  must(sold, { k: 'works', by: id('gus'), set: { owner: 'astley' }, asked: true });
  const before = { ...town.place('works')!, use: 'boarded' as const, since: town.now, people: 0 };
  const after = { ...sold.place('works')!, use: 'boarded' as const, since: sold.now, people: 0 };
  assert.ok(unlike(before, after) >= 25);
  assert.equal(stands(town, before, after, town.now), `It’s boarded up. The sign reads ${before.sign!.text}.`);
  assert.equal(stands(sold, after, before, sold.now), `It’s boarded up. The sign reads ${after.sign!.text}.`);
  const shop = { ...town.place('hats')!, use: 'offered' as const, since: town.now, people: 0 };
  assert.equal(stands(town, { ...shop, sign: null }, shop, town.now), 'It’s for rent. There’s no sign.');
});

test('boards over the windows and a notice to let are different even when nobody is at work', () => {
  const t = small(7), empty = { ...t.place('works')!, use: 'empty' as const, people: 0, since: t.now };
  const letOut = { ...empty, use: 'offered' as const }, shut = { ...empty, use: 'boarded' as const };
  for (const [a, b] of [[empty, letOut], [letOut, shut], [shut, empty]]) {
    assert.ok(unlike(a, b) >= 25); assert.equal(unlike(a, b), unlike(b, a)); assert.equal(unlike(a, a), 0);
  }
  assert.equal(stands(t, letOut, shut, t.now), 'It’s for rent.');
  assert.equal(stands(t, shut, letOut, t.now), 'It’s boarded up.');
  assert.equal(stands(t, empty, letOut, t.now), 'It’s shut.');
});

test('a new playground has its own first year and the swings can come down', () => {
  const town = small(7), first = town.place('playSquare')!;
  const say = (p: typeof first) => stands(town, p, first, town.now);
  assert.equal(say(first), 'It’s rough grass.');
  assert.equal(say({ ...first, use: 'building' }), 'They’re building a playground.');
  const swings = { what: 'swings' as const, n: 2, t: town.now, event: 0, years: 0 };
  assert.equal(say({ ...first, use: 'used', added: [swings] }), 'There are two swings, less than a year old.');
  assert.equal(say({ ...first, use: 'gone' }), 'They’ve taken the swings down.');
});

test('the comparison uses the age on the page and only credits a job somebody held', () => {
  const mine = small(7), other = mine.clone(), ari = id('ari'), bram = id('bram');
  const page: Skein = { place: 'works', name: 'the works', spot: 'floor', key: GATE, option: 'leave', t: mine.now + DAY, pages: [] };
  must(mine, { k: 'quit', who: ari });
  must(mine, { k: 'quit', who: bram });
  must(other, { k: 'quit', who: ari });
  mine.advance(page.t); other.advance(page.t);
  assert.equal(mine.stood(ari, page.t)!.work, null);
  assert.equal(told(mine, mine.clone(), page, 'hold').find(r => r.k === 'same')?.text, 'Ari lives at the same address.');
  const atWork = () => told(mine, other, page, 'hold').find(r => r.k === 'gain')?.text;
  const then = atWork();
  assert.match(then ?? '', /^Bram has work/);
  const there = told(mine, other, page, 'hold');
  assert.deepEqual(mine.stood(ari, page.t)!.home, other.stood(ari, page.t)!.home);
  assert.equal(there.find(r => r.k === 'same')?.text, 'Ari lives at the same address.');
  mine.advance(page.t + 5 * YEAR);
  assert.ok(mine.person(bram)!.age >= 66);
  assert.equal(atWork(), then);
});

test('the comparison says who is in town that day, even if someone is coming tomorrow', () => {
  const earlier = small(7), later = earlier.clone(), ivo = id('ivo'), teo = id('teo'), ari = id('ari');
  const page: Skein = { place: 'works', name: 'the works', spot: 'floor', key: GATE, option: 'leave', t: earlier.now + DAY + 1, pages: [] };
  for (const [town, days] of [[earlier, 1], [later, 2]] as const) {
    must(town, { k: 'comes', who: ivo, to: teo, as: 'family', on: town.now + days * DAY, note: 'to be near his brother' });
    town.advance(page.t);
  }
  assert.equal(earlier.stood(ivo, page.t)?.is, 'here');
  assert.equal(later.person(ivo), undefined);
  const missing = () => told(earlier, later, page, 'hold').find(r => r.k === 'loss')?.text;
  assert.equal(missing(), 'Ivo isn’t in town.');
  later.advance(page.t + DAY);
  assert.equal(later.stood(ivo, later.now)?.is, 'here');
  assert.equal(missing(), 'Ivo isn’t in town.');
  const left = earlier.clone();
  must(left, { k: 'leave', who: ari });
  page.t += DAY; left.advance(page.t); earlier.advance(page.t);
  assert.equal(left.stood(ari, page.t)?.is, 'left');
  assert.equal(told(left, earlier, page, 'hold').find(r => r.k === 'gain')?.text, 'Ari lives in Bellwether.');
});

test('an empty union kitchen and a shop offered for rent are described differently', () => {
  const [empty, open] = comparison(4);
  assert.match(empty, /^It’s empty\./);
  assert.equal(open, 'The union kitchen is open.');
  assert.deepEqual(comparison(6), ['It’s for rent. The sign reads UEDA HATS.', 'It’s for rent. The sign reads TRUONG HATS.']);
});

test('the third plaque at the square and a ramp at the front door are visible in the comparison', () => {
  // The first two benches stand in both towns. Only Konrad’s is new.
  assert.deepEqual(comparison(5), ['There’s no bench for Konrad Oyelaran.', 'There’s a bench with Konrad Oyelaran’s name on it.']);
  assert.deepEqual(comparison(7), ['It’s empty. There’s no ramp at the front.', 'It’s empty. There’s a ramp at the front.']);
});

test('the works in one town, twenty years on: pull it, do the other thing, and leave it as it was', () => {
  const { l, g } = pulled(0), before = g.digest(g.here); assert.equal(room(l.view), 'bench/loom'); assert.equal(l.view.stage.place, 'yard'); assert.ok(l.skein!.pages.length > 12);
  const knot = done(l.answer('end')) as View; assert.equal(room(knot), 'bench/knot'); assert.equal(knot.t, l.at(GATE)!.t, 'at the very minute'); assert.deepEqual(knot.acts.filter(a => a.weigh).map(a => a.id), ['if.hold']);
  const weft = done(l.answer('if.hold')) as View; assert.equal(room(weft), 'bench/weft'); const rows = weft.beats.flatMap(b => b.b === 'note' ? b.rows : []); assert.deepEqual(rows.slice(0, 2).map(r => r.head), ['Ruth held the bus', 'Ruth went at 6:20']); assert.equal(rows[0].text.startsWith('It’s boarded up.'), true);
  assert.ok(rows.some(r => r.k === 'same'));
  for (const r of rows) assert.ok(r.text.length > 0 && r.text.length < 230, r.text);
  // What it says of the other town is what's so in it.
  const { mine, other } = both(0), t = l.skein!.t, a = mine.place!('works', t)!, b = other.place!('works', t)!; assert.equal(a.use, 'used'); assert.equal(a.people, 22); assert.equal(b.use, 'boarded'); assert.ok(unlike(a, b) >= 100); assert.equal(rows[1].text, 'Twenty-two people work there.'); assert.ok(l.weft!.pages.every((s: Stitch, i: number) => other.event(s.id)?.t === s.t && (!i || l.weft!.pages[i - 1].t <= s.t)));
  // Again, from the top, and by the other way out.
  assert.equal(room(done(l.answer('again')) as View), 'bench/loom'); assert.equal(room(done(l.answer('end')) as View), 'bench/knot'); assert.equal(room(done(l.answer('back')) as View), 'bench/loom'); assert.deepEqual(done(l.answer('up')), { k: 'up' }); assert.equal(g.digest(g.here), before, 'nothing has happened');
});

test('the other town is the same one anybody would get by living it again', () => {
  for (const i of [0, 3]) { const { l } = pulled(i), x = TWICE[i]; (l as unknown as { lives: Map<string, unknown> }).lives.clear(); const o = done(l.lived(x.other))!; assert.equal((o as unknown as { digest(): string }).digest(), (both(i).other as unknown as { digest(): string }).digest(), `${x.seed}`); }
});

test('taken out of a history half lived: it was found by living it, it can be gone on with, and the old one is still there', () => {
  let found = 0;
  for (const [seed, until, more] of [[3, 'gus3', 0], [1, 'dell2', 3], [2, 'pim2', 0]] as const) {
    const g = quickly(Game.start(rig(), seed, 'nell')); let n = 0; while (g.view.scene !== until && n++ < 900) quickly(g.step(g.suggest())); for (let i = 0; i < more; i++) quickly(g.step(g.suggest()));
    const w = g.lived(), home = g.here, was = g.digest(home), at = g.view, f = quickly(loose(g, SPOTS, w.t)); if (!f) continue; found++; assert.equal(g.digest(home), was); assert.ok(f.imagined);
    const l = new Loom(g, f), first = done(l.open()); assert.equal(room(first), 'bench/loom'); assert.ok(first.t < at.t + 1 && first.t <= w.town.now, 'nothing that has not happened yet'); const d = l.at(f.key)!; assert.ok(d.t < l.skein!.t);
    done(l.answer('end')); done(l.answer(`if.${f.to}`)); const go = done(l.answer('in')) as { k: 'in'; imagined: Parameters<Game['adopt']>[0] }; assert.equal(go.k, 'in');
    // The same scene, from where it begins, in a town where that one thing was done the other way.
    const id = done(g.adopt(go.imagined, '')); assert.equal(g.here, id); assert.equal(g.view.scene, until, `${seed}: comes out in ${g.view.key}`); assert.equal(g.lived().decisions.find(x => x.key === f.key)!.chosen, f.to); assert.equal(g.digest(home), was, 'the one it grew out of');
    const saved = quickly(Game.open(rig(), JSON.parse(JSON.stringify(g.save())), {})); assert.equal(saved.digest(id), g.digest(id), 'and it can be put away and opened'); quickly(g.visit(home)); assert.equal(g.view.key, at.key);
  }
  assert.ok(found >= 2, `${found} of three had a thread on them`);
});

test('stopped halfway, it is still in your hand; and a thing nobody decided has no thread on it', () => {
  const { l } = pulled(0); (l as unknown as { lives: Map<string, unknown> }).lives.clear(); done(l.answer('end')); const go = l.answer('if.hold'); let r = go.next(), n = 0; while (!r.done) { if (++n === 3) l.halted = true; r = go.next(); } assert.equal(room(r.value as View), 'bench/knot', 'back where it was decided'); assert.equal(room(done(l.answer('if.hold')) as View), 'bench/weft');
  assert.throws(() => done(l.answer('sideways')), RangeError); assert.equal(room(l.view), 'bench/weft');
  const g = evening(5), w = g.lived(); assert.equal(quickly(loose(g, SPOTS, w.t)), null, 'not on the evening itself'); const { mine } = both(0), p = mine.place!('works', mine.now)!; assert.equal(skeinOf(mine, 'works', p.event, 'nell/sideways', mine.now), null); assert.equal(skeinOf(mine, 'works', 0, GATE, mine.now), null);
  assert.equal(asFar({ world: w, changes: {}, log: [], stops: [], from: 'a' }, w, GATE).log.length, 0); assert.match(annal(mine, mine.event(p.event)!), /[.]$/);
  far.clear();
});
