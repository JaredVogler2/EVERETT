// The twelve small machines underneath the afternoons, one to each. What they
// say here is what the scenes read out and what docs/AFTERNOONS.md quotes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CAM, his, pecks } from '../src/core/afternoons/cam.ts';
import { carry, CHARGE, STAIR } from '../src/core/afternoons/carry.ts';
import { CARRIED, COUNTY, counted, PLACES, review, sofar, type Bench } from '../src/core/afternoons/count.ts';
import { dots, LONGEST, waits } from '../src/core/afternoons/hidden.ts';
import { again, climb, EASY, meet, MEET, plates, STICK, takes, type Plan as Lifts } from '../src/core/afternoons/lift.ts';
import { EYE, first, follow, second, shade, third } from '../src/core/afternoons/line.ts';
import { lasts, NIGHT, until, type Load } from '../src/core/afternoons/power.ts';
import { DINNERS, season, WEEKS, type Bargain } from '../src/core/afternoons/season.ts';
import { aground, BAR, FLAT, floats, haul, pole, reaches, risen } from '../src/core/afternoons/tide.ts';
import { enough, fix, ROAD, spare } from '../src/core/afternoons/tire.ts';
import { crowd, late, lay, moved, RINGED, without } from '../src/core/afternoons/week.ts';
import { evening } from '../src/core/evening.ts';
import { clockText } from '../src/core/clock.ts';
import { Game } from '../src/core/game.ts';
import { numbers } from '../src/content/tell.ts';
import { rig } from './wander.ts';

const EBBING = 359, day = (m: number): string => clockText(m), upTo = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i);

test('they are only sums: no clocks, no luck that isn’t the town’s, nothing from the outside', () => {
  const dir = new URL('../src/core/afternoons/', import.meta.url), files = readdirSync(dir); assert.equal(files.length, 11);
  for (const f of files) { const t = readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''); assert.doesNotMatch(t, /\bDate\b|\bMath\.(random|sin|cos|tan|exp|log|pow|hypot|sqrt)\b|\*\*|\b(window|document|performance|process|await|async)\b/, f); for (const [, from] of t.matchAll(/from '([^']+)'/g)) assert.match(from, /^\.\.?\/\w+\.ts$/, `${f} reaches for ${from}`); }
});
test('the count: one sheet has the people on it and the other has the minutes, and it takes both', () => {
  for (const night of [{ late: false, left: 0 }, { late: false, left: 2 }, { late: true, left: 0 }, { late: true, left: 1 }]) {
    const t = sofar(night), of = (pencil: boolean, log: boolean) => review({ pencil, log }, t); assert.ok(t.left < COUNTY.refused || night.left, 'on its own the pencil comes up just short');
    assert.deepEqual(of(false, false), { nights: 1, clock: false, refused: 0 }); assert.deepEqual(of(false, true), { nights: 1, clock: true, refused: 0 }, 'her own book, by itself, buys a clock and nothing else');
    assert.equal(of(true, true).nights, 5); assert.equal(of(true, true).clock, true, 'and the clock comes with the boat'); assert.equal(of(true, false).nights, t.left >= COUNTY.refused ? 5 : 1);
  }
  assert.equal(CARRIED.filter(n => n >= COUNTY.floor).length, 1); assert.equal(COUNTY.floor, PLACES, 'it has to be full, and full is all she may carry');
  // Whoever she waits for at ten past six isn't there at twenty to eight.
  const t = sofar({ late: false, left: 2 }), seven = (b: Partial<Bench>) => counted({ dell: false, priya: false, tolly: false, doubt: false, ...b }), nights = (b: Partial<Bench>) => review({ pencil: false, log: false, bench: seven(b) }, t).nights;
  assert.deepEqual([seven({}), seven({ dell: true }), seven({ priya: true }), seven({ dell: true, priya: true }), seven({ priya: true, tolly: true })], [5, 6, 6, 7, 7]);
  assert.equal(nights({ dell: true, priya: true }), 2, 'left standing there, he’s the sixth, and she’s the seventh'); assert.equal(nights({ priya: true }), 1, 'waited for, he’s at home'); assert.equal(nights({ priya: true, tolly: true }), 2); assert.equal(nights({ priya: true, tolly: true, doubt: true }), 1, 'she’s been shown one tonight already that wasn’t anybody');
});
test('low water: she’ll sit down at twenty past two, and she won’t get up till nine', () => {
  for (const m of upTo(EBBING)) assert.ok(pole(BAR.high + m + 1) <= pole(BAR.high + m), 'it only goes out'); const sits = upTo(400).map(m => BAR.high + m).find(aground)!;
  assert.equal(day(sits), '2:20 pm'); assert.equal(day(floats(sits)), '9:21 pm'); assert.ok(!aground(floats(sits)) && aground(floats(sits) - 1));
});
test('knees: there is one number of strokes that’s him, and one too many that isn’t anything', () => {
  assert.deepEqual(upTo(8).filter(his), [3]); assert.deepEqual(pecks(0), [0, 34, 68], 'put right, it goes like a clock'); assert.equal(pecks(CAM.most + 1).length, 2, 'and past that it never comes down');
});
test('a thousand pounds: eight ways to get there, and one of them is true', () => {
  const plans: Lifts[] = []; for (const squat of [350, 355, 365] as const) for (const bench of [220, 225] as const) for (const early of [false, true]) plans.push({ squat, bench, early });
  const made = plans.filter(p => meet(p).made); assert.equal(plans.length, 12); assert.equal(made.length, 8); assert.ok(plans.filter(p => p.squat === 365).every(p => !meet(p).made), 'the big one early is the one that loses it');
  for (const p of made) assert.deepEqual([meet(p).said, meet(p).was], [MEET.goal, MEET.goal - 3 * MEET.short]);
  assert.deepEqual(made.filter(p => p.early && again(p).up), [{ squat: 355, bench: 225, early: true }], 'only one of them has another in it, with real plates');
});
test('and the bar goes where the sum says, at the pace the sum says', () => {
  const lefts = new Set<number>([EASY.left]); for (const squat of [350, 355, 365] as const) for (const bench of [220, 225] as const) for (const early of [false, true]) { const p: Lifts = { squat, bench, early }, m = meet(p); for (const l of [m.squat, m.bench, m.dead, again(p)]) { assert.equal(l.up, l.left >= 0); assert.equal(climb(l.left, takes(l.left)), l.up ? 1 : 0, `${l.said} with ${l.left} over`); lefts.add(l.left); } }
  assert.ok(lefts.size > 8); let slow = 0; for (const left of [...lefts].sort((a, b) => b - a)) {
    let was = climb(left, 0); assert.equal(was, STICK, 'and it always stops to think about it in the same place'); let top = was;
    for (const n of upTo(400)) { const k = climb(left, n * takes(left) / 400); assert.ok(Math.abs(k - was) < .02, 'nothing jumps'); if (left >= 0) assert.ok(k >= was); top = Math.max(top, k); was = k; }
    if (left >= 0) { assert.ok(takes(left) >= slow, 'the less there is over the longer it takes'); slow = takes(left); } else assert.ok(top > STICK && top < STICK + .05, 'nearly');
    assert.ok(takes(left) < 5);
  }
  for (const n of [315, 350, 355, 365, 220, 225, 420, 425, 430, 435]) assert.equal(45 + 2 * plates(n).reduce((a, b) => a + b, 0), n, 'and there are plates for it');
});
test('the cabinet: it isn’t the cabinet that’s heavy', () => {
  const kit = carry({ below: 'kit', full: true }), jo = carry({ below: 'jo', full: true }), out = carry({ below: 'kit', full: false }); assert.deepEqual([kit.rests, jo.rests, out.rests], [[10], [6, 12], []]); assert.deepEqual([kit.minutes, jo.minutes, out.minutes], [11, 16, 14]);
  assert.ok(kit.below > 2 * kit.above, 'whoever is below has two thirds of it'); assert.equal(kit.weight - out.weight, STAIR.drawer * STAIR.drawers); assert.equal(CHARGE, 325);
});
test('what it thinks a door is: the darkest thing in front of it', () => {
  const ends = new Set<string>(); for (const start of upTo(60)) for (const path of ['left', 'right'] as const) for (const pier of ['left', 'right'] as const) ends.add(follow({ start, path, pier })); assert.deepEqual([...ends].sort(), ['bin', 'bus', 'ferry', 'piano']);
  assert.equal(upTo(60).find(m => first(m).goes === 'right'), 30, 'at four o’clock the shadow gets darker than the tape'); assert.ok(shade(30) > EYE.tape && shade(29) <= EYE.tape);
  for (const at of [second, third]) { assert.equal(at('left').goes, 'left'); assert.equal(at('right').goes, 'right'); }
});
test('names hidden: it’s the same evening, minute for minute', () => {
  let n = 0; for (const seed of [1, 3, 8]) { const e = numbers(Game.create(rig(), seed, 'nell').world); for (const pilot of ['sail', 'wait'] as const) for (const runner of ['keep', 'give'] as const) for (const hold of upTo(LONGEST)) {
    const real = evening({ pilot, runner, driver: hold ? 'hold' : 'leave' }, { ...e, busHold: hold }), d = dots(pilot, runner, hold, e); assert.deepEqual([d.three, d.six, d.one], [real.three === 3, real.six, real.ari]); assert.equal(d.late, hold); assert.equal(d.stood, (d.three ? 0 : 3) + 6 - d.six + (d.one ? 0 : 1)); n++;
  }
  for (const runner of ['keep', 'give'] as const) for (const pilot of ['sail', 'wait'] as const) assert.ok(waits(pilot, runner, e).every(d => d.stood > 0), 'however long it waits, somebody is standing there, and all it ever says is LATE'); } assert.equal(n, 72);
});
test('a rival’s flat tire: nine people, one corner, six minutes', () => {
  const at = (w: Parameters<typeof fix>[0], k = false) => spare(fix(w, 9, k).minutes); assert.deepEqual([at('jack'), at('hands'), at('ditch'), at('wait')], [-2, 1, 3, -7]); assert.equal(at('hands', true), 3, 'and four the second time, because they know where to stand');
  assert.ok(enough(8) && !enough(7)); assert.ok(fix('hands', 7).minutes > fix('jack').minutes, 'with too few it’s worse than the jack'); assert.equal(fix('ditch').truck, 'marsh'); assert.equal(ROAD.corner, 900);
});
test('exclusive: two who always help each other, and one that nobody owes', () => {
  const run = (b: Bargain) => upTo(39).map(s => season(b, s + 1)), sum = (b: Bargain, d: 'landing' | 'rise' | 'marsh') => run(b).reduce((n, r) => n + r.missed[d], 0);
  for (const r of run('favors')) { assert.deepEqual([r.missed.landing, r.missed.rise], [0, 0]); assert.ok(r.missed.marsh >= 7, 'never once lent a bus'); assert.equal(r.worst.weeks, r.missed.marsh, 'every one of them in a row'); assert.equal(r.hungry, r.missed.marsh * DINNERS); assert.ok(r.kept > 0, 'while one stood in a shed, being kept for a friend'); }
  for (const b of ['longest', 'hat'] as const) { assert.ok(sum(b, 'landing') + sum(b, 'rise') > 0, 'it costs the other two something'); assert.ok(sum(b, 'marsh') < sum('favors', 'marsh') / 2); }
  for (const r of run('wait')) { assert.deepEqual([r.missed.landing, r.missed.rise], [0, 0]); assert.ok(r.missed.marsh <= 4); } assert.ok(sum('wait', 'marsh') < sum('hat', 'marsh')); assert.equal(WEEKS, 26);
  assert.ok(run('favors').every((r, i) => r.lent < season('wait', i + 1).lent), 'the same three buses');
});
test('two versions overnight: one battery, and it’s the looking that costs', () => {
  const at = (waited: Load['waited'], left: Load['left'], screens: number) => day(until({ waited, left, screens, lamp: false })); assert.deepEqual([at('on', 'on', 2), at('on', 'on', 1), at('on', 'on', 0)], ['1:15 am', '1:54 am', '3:15 am']); assert.deepEqual([at('on', 'off', 1), at('on', 'off', 0), at('slow', 'slow', 1), at('slow', 'slow', 0)], ['3:01 am', '7:00 am', '2:56 am', '6:38 am']);
  for (const screens of [1, 2]) for (const l of [{ waited: 'on', left: 'on' }, { waited: 'on', left: 'off' }, { waited: 'slow', left: 'slow' }] as const) assert.ok(!lasts({ ...l, screens, lamp: false }), 'nothing lasts till morning with somebody watching it'); assert.equal(NIGHT.battery, 300);
});
test('aircraft recovery: the time to lay a plank is before anybody pulls', () => {
  const h = upTo(FLAT.planks).map(haul); assert.deepEqual(h.map(x => x.bogged), [1, 1, 1, 0, 0, 0, 0]); assert.ok(Math.max(...h.slice(3).map(x => x.done)) < Math.min(...h.slice(0, 3).map(x => x.done)), 'the ones that began later were done sooner'); assert.ok(h.every(x => x.saved)); assert.deepEqual([day(h[0].done), day(h[2].done), day(h[6].done)], ['10:14 am', '10:16 am', '10:06 am']);
  assert.equal(day(reaches(FLAT.wheels)), '10:06 am'); assert.ok(h[6].wet === 0 && h[0].wet > 0, 'dry wheels, or wet ones'); assert.ok(risen(FLAT.low) === 0);
});
test('loose: a ring somebody typed as nothing, and everything after it', () => {
  const was = lay('typed'); assert.deepEqual(late(was), []); assert.deepEqual(crowd(was), ['hollis', 'etta', 'jo', 'cass'], 'four people told to be at the same pin at noon'); const behind = was.length - 2;
  for (const p of ['alone', 'teach', 'both'] as const) { const now = lay(p); assert.equal(moved(was, now).length, behind, 'every job below it moves'); assert.ok(moved(was, now).every(m => m.by > 0)); for (const t of now) for (const a of t.after ?? []) assert.ok(now.find(x => x.id === a)!.end <= t.start, `${t.id} waits for ${a}`); }
  assert.deepEqual([late(lay('alone')), late(lay('teach')), late(lay('both'))], [[], ['mail'], ['yellow']], 'somebody waits, and it’s a choice who'); assert.equal(RINGED, 'pins');
  assert.deepEqual([without('alone').done.length, without('teach').done.length, without('both').done.length], [1, 5, 5], 'and in March, with him in bed, it matters which');
});
