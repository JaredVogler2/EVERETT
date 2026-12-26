// The sound, as far as it can be tested without ears: that the family is a
// family, that a rhythm is a list of moments and stays one, that nothing is
// ever quite the same twice unless you ask for it by name, and that a machine
// with no sound card is not a problem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Ambience, around, FAINT, FEW, type Here } from '../src/audio/ambience.ts';
import { away, createSound } from '../src/audio/index.ts';
import { MOST, moments, nth, turnout, when } from '../src/audio/beats.ts';
import { Fader, Reel, turned } from '../src/audio/bank.ts';
import { BEDS, plain, SHARED, STRETCH, stretch } from '../src/audio/beds.ts';
import { Stretch } from '../src/audio/beds/stretch.ts';
import { blow, CEILING, CUES, edge, nameOf, perform, uneven, usual } from '../src/audio/cues.ts';
import { db, Dice, drift, ring, RATE, sig, tape } from '../src/audio/dsp.ts';
import { knob, lean, LIMIT, USUAL } from '../src/audio/desk.ts';
import { labour, Queue, type Made } from '../src/audio/foundry.ts';
import { beating, bent, bronze, FORK, hz, KIN, overtone, pipe, semis, slipped, SPANS, stiffness, TOWN } from '../src/audio/kin.ts';
import { cents, clicks, heard, offset, partials, peakDb, pitch, programme, repeats, shared, strikes } from '../src/audio/measure.ts';
import { carry, house, lateness, slaps, underfoot, type Ear } from '../src/audio/place.ts';
import { answer, impulse, SPACES } from '../src/audio/rooms.ts';
import { compose, finish, fit, inTime, KNOCK, m, ORDER, uncounted, type Phrase } from '../src/audio/score.ts';
import { drain, play } from '../src/audio/playing.ts';
import { KNOCK as TOLD } from '../src/core/rhythm.ts';
import { SPOTS } from '../src/core/places.ts';
import type { Bed, Cue, Theme } from '../src/audio/types.ts';

const cues = Object.keys(CUES) as Cue[], beds = Object.keys(BEDS) as Bed[], themes = Object.keys(ORDER) as Theme[];
const take = (cue: Cue, n = 0) => ({ cue, take: n, ground: 'plank' as const, gentle: false, crowd: 1, second: false });
const near = (a: number, b: number, by: number, what = '') => assert.ok(Math.abs(a - b) <= by, `${what} ${a} is not within ${by} of ${b}`);
const nearest = (list: readonly number[], f: number) => Math.min(...list.map(x => Math.abs(cents(x, f))));

// ---- the family -----------------------------------------------------------------------

test('the bell, the rail and the hall piano stand on the same notes', () => {
  const rail = SPANS.flatMap(s => pipe(s)), D = hz(62), string = Array.from({ length: 9 }, (_, i) => overtone(D, i + 1, stiffness(62)));
  near(TOWN, 587.33, 0.01); near(cents(KIN[0], TOWN / 2), 33.6, 1, 'the hum is sharp of where it should be, by');
  for (const f of KIN.slice(0, 3)) assert.ok(nearest(rail, f) < 12, `no span of rail rings at ${f.toFixed(0)}`);
  for (const f of [KIN[1], KIN[3], KIN[4], KIN[5]]) assert.ok(nearest(string, f) < 22, `the piano has nothing at ${f.toFixed(0)}`);
  assert.ok(nearest([FORK * 2], KIN[3]) < 8, 'the fork agrees with the bell about one thing');
});
test('and when they are struck, that is what is heard', () => {
  const heardIn = (cue: Cue) => partials(perform(take(cue)).l, { from: 0.03, seconds: 0.7, floor: 34, max: 16 }), bell = heardIn('bell');
  for (const f of KIN.slice(0, 5)) assert.ok(bell.some(p => Math.abs(cents(p.f, f)) < 20), `the bell has lost ${f.toFixed(0)}`);
  const own = bell.filter(p => nearest(KIN, p.f) < 40), part = (cue: Cue) => shared(heardIn(cue), own, 40).part; assert.ok(part('wrenchRail') > 0.5); assert.ok(part('pianoNote') > 0.5); assert.ok(part('spoons') < 0.1, 'spoons are nobody’s relation');
});
test('the two halves of a casting disagree by less than an ear can call a second note', () => { const set = bronze(TOWN, new Dice(3)); for (let i = 0; i < 28; i += 2) assert.ok(set[i + 1].f - set[i].f > 0 && set[i + 1].f - set[i].f < 9); });

// ---- the hall piano -------------------------------------------------------------------

test('a stated number of cents gives a stated beat, and none gives none', () => {
  assert.equal(beating(62, 0), 0); near(beating(62, 12, 2), 2 * hz(62) * (1 - bent(slipped(62, 12).apart)), 0.02);
  for (const c of [6, 12, 24]) assert.ok(beating(62, c * 1.5) > beating(62, c)); for (let k = 40; k < 90; k++) { const s = slipped(k, 20); assert.ok(s.apart < 0 && s.apart >= -20.001 && Math.abs(s.key) <= 11.001); }
  // The level of the D's second partial goes up and down that many times a second.
  const x = drain(play({ theme: 'keeper', n: 0, secs: 5, ends: 5, bars: [0], parts: ['piano'], notes: [{ part: 'piano', t: 0, secs: 5, midi: 62, hit: 0.6 }] }, { detune: 14 })).l, want = beating(62, 14, 2), y = new Float64Array(400); let re = 0, im = 0; const w = 2 * Math.PI * hz(62) * 2 * bent(slipped(62, 14).key + slipped(62, 14).apart / 2) / RATE;
  for (let i = 0; i < 400 * 480; i++) { re += (x[i + 9600] ?? 0) * Math.cos(w * i); im += (x[i + 9600] ?? 0) * Math.sin(w * i); if (i % 480 === 479) { y[(i / 480) | 0] = Math.hypot(re, im); re *= 0.62; im *= 0.62; } }
  let dips = 0; for (let i = 12; i < 212; i++) if (y[i] < Math.min(y[i - 6], y[i + 6]) && y[i] === Math.min(...y.slice(i - 6, i + 7))) dips++; near(dips / 2, want, 1.1, 'beats a second:');
});
test('note maths', () => {
  assert.equal(m('A4'), 69); assert.equal(m('Bb1'), 34); assert.equal(m('F#3'), 54); assert.equal(m('C-1'), 0); assert.throws(() => m('H4')); near(hz(69), 440, 1e-9); near(semis(12), 2, 1e-12); near(bent(1200), 2, 1e-12);
  assert.equal(fit([0, 2, 4, 5, 7, 9, 11], 61), 60); assert.equal(fit([0, 2, 4, 5, 7, 9, 11], 61, 1), 62); assert.equal(fit([0], 60), 60);
});
test('the reed and the strings are in tune with each other', () => {
  const one = (part: 'reed' | 'bass', midi: number, from: number) => { const x = drain(play({ theme: 'band', n: 0, secs: 2, ends: 2, bars: [0], parts: [part], notes: [{ part, t: 0, secs: 1.6, midi, hit: 0.6 }] })).l; return cents(pitch(x, from, 0.35, hz(midi) * 0.7, hz(midi) * 1.5), hz(midi)); };
  for (const k of [53, 62, 70, 77]) assert.ok(Math.abs(one('reed', k, 0.5)) < 14, `reed ${k}: ${one('reed', k, 0.5).toFixed(1)} cents`); for (const k of [34, 41, 46]) assert.ok(Math.abs(one('bass', k, 0.2)) < 14, `bass ${k}`);
});

// ---- time -----------------------------------------------------------------------------

test('a rhythm is moments from its own beginning, in order, once each', () => {
  assert.deepEqual(moments([0, 0.34, 1.76]), [0, 0.34, 1.76]); assert.deepEqual(moments([1.76, 0, 0.34]), [0, 0.34, 1.76]); assert.deepEqual(moments([0, 0, 0.001, 0.5]), [0, 0.5]);
  assert.deepEqual(moments([NaN, -1, Infinity, 0.2]), [0.2]); assert.deepEqual(moments([]), []); assert.equal(moments(Array.from({ length: 500 }, (_, i) => i * 0.1)).length, MOST);
  const t = when([0, 0.34, 1.76], 100, { delay: 0.5, late: 0.6, lead: 0.02 }); near(t[0], 101.12, 1e-9); near(t[1] - t[0], 0.34, 1e-9); near(t[2] - t[0], 1.76, 1e-9);
  assert.deepEqual(KNOCK.map(b => Math.round(b * 100)), [...TOLD], 'the band and the bell have been told the same thing');
});
test('three knocks are three knocks and not one of them three times', () => {
  assert.equal(nth(7, 0), 7); const s = [0, 1, 2, 3].map(k => nth(7, k)); assert.equal(new Set(s).size, 4); assert.deepEqual(s, [0, 1, 2, 3].map(k => nth(7, k)));
  const c = CUES.knock, all = Array.from({ length: 200 }, (_, i) => turnout(i, c.takes, c.loose)); assert.equal(new Set(all.map(v => v.take)).size, c.takes); for (const v of all) assert.ok(Math.abs(v.cents) <= c.loose && Math.abs(v.level) <= 0.9 && v.take >= 0 && v.take < c.takes);
  assert.deepEqual(turnout(99, 5, 20), turnout(99, 5, 20)); assert.notDeepEqual(turnout(99, 5, 20), turnout(100, 5, 20));
});
test('anybody’s knock can be danced to', () => {
  assert.deepEqual(inTime(KNOCK, 60 / 88), [0, 0.5, 2.5]); for (const k of [[0, 0.2, 0.4, 0.6], [0, 1, 4], [0, 0.05, 3], [0, 0.31, 0.9, 1.2, 2.2]]) { const t = inTime(k, 60 / 88); assert.equal(t[0], 0); assert.ok(t.every((b, i) => b <= 3.5 && Number.isInteger(b * 2) && (!i || b > t[i - 1])), t.join()); }
  const own = compose('band', 1, 0, 9, [0, 0.25, 0.5, 1.5]).notes.filter(n => n.part === 'drum').map(n => n.t); assert.notDeepEqual(own, compose('band', 1, 0).notes.filter(n => n.part === 'drum').map(n => n.t));
});
test('a knob goes on from where it is, and a reel always knows where it has got to', () => {
  const log: unknown[][] = [], param = { value: 1, cancelScheduledValues: (t: number) => log.push(['cancel', t]), setValueAtTime: (v: number, t: number) => log.push(['set', v, t]), linearRampToValueAtTime: (v: number, t: number) => log.push(['line', v, t]), setTargetAtTime: (v: number, t: number, k: number) => log.push(['slide', v, t, k]) } as unknown as AudioParam;
  const f = new Fader(param, 1); f.line(0, 10, 12); near(f.at(11), 0.5, 1e-9); f.line(1, 11, 12); near(f.at(11), 0.5, 1e-9); near(f.at(11.5), 0.75, 1e-9); f.slide(0, 13, 0.5); near(f.at(13.5), Math.exp(-1), 1e-9); f.tell(11.5);
  assert.deepEqual(log[0], ['cancel', 11.5]); assert.deepEqual(log[1], ['set', 0.75, 11.5]); assert.deepEqual(log[2], ['line', 1, 12]); assert.deepEqual(log[3], ['set', 1, 13]); assert.deepEqual(log[4], ['slide', 0, 13, 0.5]);
  const r = new Reel(5, 100); near(r.pos(7), 102, 1e-9); r.bend(7, 1.5, 2); near(r.pos(9), 104.5, 1e-9); near(r.pos(10), 106, 1e-9); for (const t of [7.1, 8, 8.9, 9.5, 20]) near(r.when(r.pos(t)), t, 1e-6);
});

// ---- things that happen once -----------------------------------------------------------

test('every cue: made in good time, starts and ends at nothing, sits where the table puts it', () => {
  for (const cue of cues) {
    const t = { ...take(cue), crowd: usual(cue) }, x = perform(t).l; assert.ok(x.length > 0.05 * RATE && x.length < 9 * RATE, `${cue} lasts ${(x.length / RATE).toFixed(1)} s`); assert.ok(x.every(Number.isFinite), cue);
    assert.ok(Math.abs(x[0]) < 1e-4 && Math.abs(x[x.length - 1]) < 1e-3, `${cue} does not begin and end quietly`); near(offset(x), 0, 2e-4, cue); const p = peakDb(x), l = heard([x]); assert.ok(p <= CEILING + 0.01, `${cue} peaks at ${p}`); assert.ok(l <= CUES[cue].loud + 0.01 && l > CUES[cue].loud - 4, `${cue} is ${l.toFixed(1)}, not ${CUES[cue].loud}`);
  }
  assert.ok(CEILING + 20 * Math.log10(blow(1)) < -3, 'struck as hard as it goes, still under -3'); near(blow(0.6), 1, 0.005); assert.ok(blow(0) < 0.3 && blow(0.3) < blow(0.6)); assert.ok(edge(600, 0) === 600 && edge(600, 1) > 21000);
});
test('things are as loud as they are next to each other', () => { const order: Cue[] = ['horn', 'bell', 'wrenchRail', 'knock', 'peck', 'step', 'switch', 'page', 'paper', 'tick', 'pencil']; for (let i = 1; i < order.length; i++) assert.ok(CUES[order[i]].loud < CUES[order[i - 1]].loud, `${order[i]} over ${order[i - 1]}`); });
test('the same performance is the same, and another is not', () => {
  for (const cue of ['bell', 'knock', 'peck', 'wrenchRail', 'drum', 'step', 'breath', 'gull'] as const) { const a = perform(take(cue)).l, b = perform(take(cue)).l, c = perform(take(cue, 1)).l; assert.deepEqual(a, b, cue); assert.notDeepEqual(a, c, cue); }
  const hands = Array.from({ length: 12 }, (_, i) => uneven(i)); assert.equal(hands[0], 0); assert.ok(hands.every(v => v >= 0 && v < 1.5)); assert.equal(new Set(hands).size, 12, 'nobody hits a thing twice exactly as hard');
  assert.notEqual(nameOf(take('step')), nameOf({ ...take('step'), ground: 'stone' })); assert.equal(nameOf(take('bell')), nameOf({ ...take('bell'), ground: 'stone' }));
});
test('a run sounds like more hurry than a walk, and stone like stone', () => { const f = (cue: Cue, ground: 'plank' | 'stone' | 'rug') => heard([perform({ ...take(cue), ground }).l]); assert.ok(f('stepRun', 'stone') > f('step', 'stone') + 2); const s = partials(perform({ ...take('step'), ground: 'stone' }).l, { from: 0, seconds: 0.2 }), r = partials(perform({ ...take('step'), ground: 'rug' }).l, { from: 0, seconds: 0.2 }); const mid = (l: typeof s) => l.reduce((a, p) => a + p.f * Math.pow(10, p.db / 10), 0) / l.reduce((a, p) => a + Math.pow(10, p.db / 10), 0); assert.ok(mid(s) > mid(r)); });

// ---- distance -------------------------------------------------------------------------

const ear: Ear = { at: [203, 3.5, 0.8], facing: [-1, 0, 0], room: 'open' };
test('two hundred metres of water: late, thin, and answered', () => {
  const c = carry(ear, [3, 5, 0.8], CUES.bell.reach); near(c.late, 0.579, 0.004); assert.ok(c.gain < 0.25 && c.gain > 0.1); assert.ok(c.top < 6000 && c.bottom > 150); near(c.pan, 0, 0.01);
  const back = slaps(ear, [3, 5, 0.8], CUES.bell.reach); assert.equal(back.length, 2); for (const s of back) assert.ok(s.after > 0.05 && s.gain < c.gain && s.top <= 2600); near(lateness(345.6), 1, 0.01);
  assert.deepEqual(slaps({ ...ear, room: 'water' }, [3, 5, 0.8], 34), []);
});
test('the other bank says it once, from where it is, and is done', () => {
  const a = answer({ gain: 0.5, pan: 0.6, top: 2600, bottom: 190 }, 71, RATE), loud = (x: Float32Array, i = 0, j = x.length) => x.subarray(i, j).reduce((e, v) => e + v * v, 0), n = a.l.length; assert.ok(n <= 0.086 * RATE); assert.ok(loud(a.r!) > 4 * loud(a.l), 'on the right');
  assert.ok(loud(a.r!, 0, n / 5) > 0.8 * loud(a.r!), 'most of it at once'); assert.ok(Math.abs(a.l[n - 1]) < 1e-9 && Math.abs(a.r![n - 1]) < 1e-9); assert.ok(peakDb(a.r!) < -6);
});
test('left is left, behind is duller, and a wall is a wall', () => {
  const at = (x: number, z: number) => carry(ear, [x, 3.5, z], 20); assert.ok(at(193, 10).pan < -0.3 && at(193, -10).pan > 0.3, 'facing west, south is on the left'); assert.ok(at(213, 0.8).top < at(193, 0.8).top);
  const hall = SPOTS.hall, outside = carry({ ...ear, at: [230, 3.7, 20] }, [hall.x, 3, 28], 20), inside = carry({ ...ear, at: [230, 4, 36], room: 'wood' }, [hall.x, 3, 28], 20); assert.equal(house([hall.x, 3, hall.z]), 'hall'); assert.ok(outside.gain < inside.gain * 0.6 && outside.top < 1600 && inside.top > 10000);
  assert.ok(away([0, 0, 0], [3, 4, 0]) === 5); const here = carry(ear, undefined, 1); assert.deepEqual([here.gain, here.late, here.pan], [1, 0, 0]);
});
test('boots know where they are', () => { const p = (id: keyof typeof SPOTS, room: Ear['room'] = 'open') => underfoot([SPOTS[id].x, SPOTS[id].y, SPOTS[id].z], room); assert.deepEqual([p('yardPierHead'), p('landing'), p('square'), p('floor', 'iron'), p('catwalk', 'iron'), p('hall', 'wood'), p('ferry'), p('wrenRoom', 'wood')], ['plank', 'plank', 'stone', 'concrete', 'grate', 'board', 'deck', 'board']); assert.equal(underfoot([0, -5, 0], 'water'), 'silt'); });
test('every room answers for as long as it should', () => { for (const which of ['hall', 'cabin', 'iron', 'cloth', 'open', 'water'] as const) { const c = impulse(which, 24000); assert.ok(c.l.length === c.r!.length && c.l.every(Number.isFinite)); assert.notDeepEqual(c.l.slice(0, 4000), c.r!.slice(0, 4000)); let e = 0; for (const v of c.l) e += v * v; near(10 * Math.log10(e), SPACES[which].wet, 1.5, which); } });

// ---- things that stay -----------------------------------------------------------------

test('what can be heard from where, at any hour, in any weather', () => {
  const met = new Set<Bed>(), hear = (h: Partial<Here> & Pick<Here, 'at'>) => { const l = around({ facing: [1, 0, 0], room: 'open', minute: 720, ...h }); for (const n of l) met.add(n.bed); return l.map(n => n.bed); };
  for (const s of Object.values(SPOTS)) if (s.bank !== 'away') for (let hour = 0; hour < 24; hour++) for (const weather of ['fair', 'rain', 'storm'] as const) {
    const at = [s.x, s.y + 1.6, s.z] as const, day = hour > 6 && hour < 18, h: Here = { at, facing: [1, 0, 0], room: s.indoors ? house(at) === 'hangar' ? 'iron' : 'wood' : 'open', minute: hour * 60, weather, works: day ? 0.6 : undefined, machine: day ? 0.6 : undefined }, l = around(h), names = hear(h), what = `${s.name}, ${hour}:00, ${weather}: ${names.join(', ')}`;
    assert.ok(l.length > 0 && l.length <= FEW, what); assert.equal(new Set(names).size, names.length, what); for (const n of l) assert.ok(n.loud >= FAINT && n.gain > 0 && (n.at ?? [0]).every(Number.isFinite), what); for (let i = 1; i < l.length; i++) assert.ok(l[i].loud <= l[i - 1].loud, what);
    assert.equal(names.includes('rain'), weather !== 'fair', what); if (weather !== 'fair') assert.ok(!names.includes('crickets'), what); if (hour < 5 || hour > 19) assert.ok(!names.includes('gulls') && !names.includes('wharf'), what); if (hour < 5 || hour > 20) assert.ok(!names.includes('kitchenFan'), what); if (!day) assert.ok(!names.includes('worksBusy') && !names.includes('machine'), what);
  }
  const at = (id: keyof typeof SPOTS): [number, number, number] => [SPOTS[id].x, SPOTS[id].y + 1.6, SPOTS[id].z]; assert.ok(!hear({ at: at('riseTop'), minute: 1380, day: 15 }).includes('crickets'), 'nothing sings in January'); assert.equal(hear({ at: at('riseTop'), minute: 1380 })[1], 'crickets');
  assert.deepEqual(hear({ at: at('floor'), room: 'iron', works: 0.02 })[0], 'worksQuiet', 'everybody is there and nobody has anything to do'); assert.equal(hear({ at: at('hall'), room: 'wood', minute: 1260, crowd: { at: at('hall'), many: 60 } })[0], 'crowd'); assert.equal(hear({ at: [0, -6, 0], room: 'water', weather: 'storm' })[0], 'under');
  assert.equal(hear({ at: at('ferry'), ferry: [-200, 0.5, 7.2] })[0], 'ferryEngine'); assert.equal(hear({ at: at('launch'), launch: [-194, 0.3, -7.3] })[0], 'launchEngine'); assert.equal(hear({ at: at('shelter'), room: 'wood', bus: [233, 3, 9.5] })[0], 'busEngine'); assert.equal(hear({ at: at('yardPierRoot'), train: [-249.5, 3, 0] })[0], 'train'); hear({ at: [260.5, 3.8, 18.2], room: 'wood', minute: 120 });
  assert.deepEqual(beds.filter(b => !met.has(b)), ['surf'], 'the sea is somewhere else');
});
test('standing in a doorway does not start the evening again', () => {
  const log: string[] = [], a = new Ambience({ bed: name => { log.push('+' + name); return { set() {}, stop(s) { log.push(`-${name} ${s}`); } }; } }), night = { facing: [0, 0, 1] as const, minute: 1380 }, out: Here = { ...night, at: [230, 4, 23], room: 'open' }, within: Here = { ...night, at: [230, 4, 26], room: 'wood' };
  let t = 100; for (let i = 0; i < 60; i++) a.update(i & 1 ? within : out, t += 0.5); assert.ok(log.every(x => x[0] === '+') && new Set(log).size === log.length, log.join(' ')); for (let i = 0; i < 60; i++) a.update(within, t += 0.1); assert.ok(log.includes('-wind 2.5'), log.join(' ')); assert.ok(a.now.includes('hallRoom'));
  // And then it is another day, somewhere else.
  log.length = 0; a.update({ ...night, at: [-309, 7.2, -16], room: 'iron', minute: 700, works: 0.8 }, t += 0.3); assert.ok(log.includes('+worksBusy') && log.includes('-hallRoom 0.5'), log.join(' ')); a.stop(); assert.deepEqual(a.now, []);
});
test('Gus’s fridge hums a semitone under the ferry', () => { const hum = (bed: Bed, t: number) => pitch(stretch(bed, t, 3).l, 0.1, 2.6, 52, 66), boat = [30, 40, 47, 52, 60, 66, 100].map(t => hum('ferryEngine', t)); near(cents(boat.reduce((a, b) => a + b, 0) / boat.length, hum('fridge', 47)), 100, 10); });

test('two stretches of a place agree about the part they share', () => {
  for (const bed of beds) { const a = stretch(bed, 20, 2.4), b = stretch(bed, 21.6, 0.8), i0 = Math.round(1.6 * RATE); let d = 0, e = 1e-12; for (let i = Math.round(0.12 * RATE); i < b.l.length; i++) { d += (a.l[i0 + i] - b.l[i]) ** 2; e += b.l[i] ** 2; } assert.ok(d / e < 1e-4, `${bed}: ${(10 * Math.log10(d / e)).toFixed(0)} dB apart`); assert.ok(a.l.every(Number.isFinite)); near(offset(a.l), 0, 1e-3, bed); }
  assert.ok(SHARED < STRETCH / 8);
});
test('what goes on for longer than a piece is remembered, not made again, and it makes no difference', () => { for (const bed of ['machine', 'crowd', 'fridge', 'surf', 'wharf'] as const) { const a = stretch(bed, 40, 4, plain(0.9)), b = new Stretch(40, 4, RATE, plain(0.9)); BEDS[bed].make(b); const k = db(BEDS[bed].trim), R = 1 - 2 * Math.PI * 16 / RATE; let d = 0, e = 0, y = 0; for (let i = 1; i < b.n; i++) { y = b.l[i] - b.l[i - 1] + R * y; d += (y * k - a.l[i]) ** 2; e += a.l[i] ** 2; } assert.ok(d / e < 1e-6, `${bed}: ${(10 * Math.log10(d / e)).toFixed(0)} dB`); } });
test('and no two stretches are the same stretch', () => { for (const bed of ['river', 'wind', 'rain', 'worksBusy', 'crowd', 'crickets'] as const) { const x = stretch(bed, 40, 7).l; assert.ok(repeats(x, { probes: 3 }).most < 0.985, bed); } assert.notDeepEqual(tape(1, 0, 4000), tape(1, 4000, 4000)); assert.deepEqual(tape(1, 1000, 500), tape(1, 0, 2000).slice(1000, 1500)); near(drift(4, 7.3, 2), drift(4, 7.3, 2), 0); });
test('a busy shop is louder than an idle one, all the way up', () => { const l = [0, 0.25, 0.5, 0.75, 1].map(busy => { const c = stretch('worksBusy', 30, 9, plain(busy)); return programme([c.l, c.r!]); }); for (let i = 1; i < l.length; i++) assert.ok(l[i] > l[i - 1] + 0.8, l.map(v => v.toFixed(1)).join(' ')); assert.ok(l[4] - l[0] > 8); });
test('a stretch fades up exactly as the last one fades down', () => { const get = (t0: number, rise: boolean) => { let c: Made | undefined; const g = labour({ of: 'bed', bed: 'wharf', t0, secs: 1.5 + SHARED, lap: SHARED, rise, want: plain() }); for (;;) { const s = g.next(); if (s.done) { c = s.value; break; } } return c.l; }; const a = get(12, false), b = get(13.5, true), whole = stretch('wharf', 12, 3.2).l, n = Math.round(SHARED * RATE), i0 = Math.round(1.5 * RATE); let d = 0, e = 0; for (let i = 2400; i < n; i++) { d += (a[i0 + i] + b[i] - whole[i0 + i]) ** 2; e += whole[i0 + i] ** 2; } assert.ok(d / e < 1e-3, `${10 * Math.log10(d / e)}`); });

// ---- the music ------------------------------------------------------------------------

const all = (t: Theme, n = 12, seed = 1): Phrase[] => Array.from({ length: n }, (_, k) => compose(t, seed, k));
test('every phrase is playable by the people in the room', () => {
  const range = { piano: [33, 96], reed: [48, 82], bass: [32, 55], drum: [0, 0], brushes: [0, 0], glass: [36, 82] } as const;
  for (const t of themes) for (const p of all(t)) { assert.ok(p.ends > 3 && p.ends < 24 && p.secs >= p.ends, `${t} ${p.n}: ${p.ends}`); assert.equal(p.bars[0], 0); assert.ok(p.bars.every((b, i) => b < p.secs && (!i || b > p.bars[i - 1])));
    for (const n of p.notes) { const [lo, hi] = range[n.part]; assert.ok(n.midi >= lo && n.midi <= hi, `${t} ${p.n}: ${n.part} ${n.midi}`); assert.ok(n.t >= 0 && n.secs > 0 && n.hit > 0 && n.hit <= 1 && n.t < p.secs, `${t} ${p.n}: ${n.part} at ${n.t}`); assert.ok(ORDER[t].includes(n.part)); }
    // One reed, one mouth.
    const r = p.notes.filter(n => n.part === 'reed').sort((a, b) => a.t - b.t); for (let i = 1; i < r.length; i++) assert.ok(r[i].t - r[i - 1].t > 0.06, `${t} ${p.n}: two reeds at ${r[i].t.toFixed(2)}`); }
});
test('the knock is in all of them, and so is the falling third', () => {
  for (const t of themes) { let found = false; for (const p of all(t, 8)) { const slow = t === 'under' ? 4.2 : 1, lines = ORDER[t].map(part => p.notes.filter(n => n.part === part && n.midi > 0));
    for (const l of lines) for (const a of l) for (const b of l) { if (b.midi !== a.midi || b.t <= a.t + 0.1 || b.t > a.t + 0.6 * slow) continue; for (const c of l) { const wait = (c.t - b.t) / (b.t - a.t), fall = Math.round(a.midi - c.midi); if (wait > 2.6 && wait < 5.2 && (fall === 3 || fall === 4)) found = true; } } } assert.ok(found, `${t} has forgotten`); }
});
test('the same evening is the same evening, and the next is another', () => { for (const t of themes) { assert.deepEqual(compose(t, 5, 3), compose(t, 5, 3)); assert.notDeepEqual(compose(t, 5, 3).notes, compose(t, 6, 3).notes); assert.notDeepEqual(compose(t, 5, 0).notes, compose(t, 5, ORDER[t].length * 8 + 56).notes); } });
test('they can be thinned to one, and the one who stays is the first in the order', () => { for (const t of themes) for (let v = 1; v <= ORDER[t].length; v++) { const p = compose(t, 1, 5, v); assert.ok(p.parts.length <= v); assert.ok(p.notes.length > 0, `${t} with ${v}`); assert.deepEqual([...new Set(p.notes.map(n => n.part))].filter(x => !ORDER[t].slice(0, v).includes(x)), []); } });
test('the quiet ones leave room', () => { for (const t of themes.filter(uncounted)) { const ps = all(t, 8), rest = ps.reduce((s, p) => s + p.secs - p.ends, 0) / ps.reduce((s, p) => s + p.secs, 0); assert.ok(rest > 0.18, `${t} rests ${(rest * 100).toFixed(0)}%`); } });
test('asked to go, they land on the bar line together', () => {
  for (const t of ['band', 'hand', 'home', 'builder'] as const) { const p = compose(t, 1, 5), stop = p.bars[2], f = finish(p, stop); assert.ok(f.notes.every(n => n.t <= stop + 0.07)); assert.ok(f.notes.some(n => Math.abs(n.t - stop) < 0.07), `${t} just stops`); assert.deepEqual(f.notes.filter(n => n.t < stop - 0.1).map(n => n.t), p.notes.filter(n => n.t < stop - 0.1).map(n => n.t)); assert.ok(f.ends > stop && f.ends < stop + 4); }
  const p = compose('band', 1, 2), stop = p.bars[1], a = drain(play(p)).l, b = drain(play(finish(p, stop))).l; let d = 0, e = 0; for (let i = 0; i < (stop - 0.6) * RATE; i++) { d += (a[i] - b[i]) ** 2; e += a[i] ** 2; } assert.ok(d / e < 0.02, 'and what they played on the way there is what they were already playing');
});
test('a phrase is worth hearing: it has a level, no clicks and no weight at nothing', () => { for (const t of themes) { const c = drain(play(compose(t, 1, 1))); assert.ok(c.l.every(Number.isFinite)); near(offset(c.l), 0, 5e-4, t); const l = programme([c.l, c.r]); assert.ok(l < -17 && l > -36, `${t} at ${l.toFixed(1)}`); assert.ok(Math.max(peakDb(c.l), peakDb(c.r)) < -3, t); assert.ok(clicks(c.l).length < 5, `${t}: ${clicks(c.l).length} clicks`); } });

// ---- the desk ---------------------------------------------------------------------------

test('the settings page starts where the mix was made', () => { near(knob(USUAL.all, USUAL.all), 1, 1e-9); near(knob(USUAL.music, USUAL.music), 1, 1e-9); assert.equal(knob(0, 0.8), 0); assert.ok(knob(1, 0.8) < 1.6); assert.ok(20 * Math.log10(knob(0.4, 0.8)) < -9); });
test('nothing gets past -3', () => { for (let x = -4; x <= 4; x += 0.01) assert.ok(Math.abs(lean(x)) < db(-3) + 1e-9); near(lean(0.3), 0.3, 1e-12); near(lean(-0.5), -0.5, 1e-12); assert.ok(LIMIT < CEILING); for (let x = -1; x < 1; x += 0.01) assert.ok(lean(x + 0.01) > lean(x)); });
test('whoever is waiting goes first', () => {
  const q = new Queue(), done: number[] = []; q.add(1, { of: 'phrase', theme: 'band', seed: 1, n: 0, voices: 2, detune: 0 }, 2); q.work(1, id => done.push(id)); q.add(2, { of: 'cue', take: take('knock') }, 0); q.add(3, { of: 'cue', take: take('peck') }, 3); q.add(4, { of: 'cue', take: { ...take('knock'), cue: 'nothing' as Cue } }, 0); q.drop(3); const why: string[] = []; while (q.work(20, (id, made, w) => { done.push(id); if (!made) why.push(w ?? ''); }));
  assert.deepEqual(done, [2, 4, 1]); assert.equal(why.length, 1, 'and somebody asking for nonsense does not stop the shop');
});
test('ringing is what a struck thing does', () => { const x = ring(sig(1), 0, [{ f: 1000, a: 1, d: 0.5 }], Float32Array.of(1)); near(pitch(x, 0.01, 0.1, 400, 2000), 1000, 2); near(strikes(Float32Array.from({ length: 48000 }, (_, i) => i > 9600 ? x[i - 9600] : 0), { above: 300 })[0], 0.2, 0.002); });

// ---- nowhere to play it -----------------------------------------------------------------

test('with no sound card everything can still be asked for', async () => {
  assert.equal((globalThis as { AudioContext?: unknown }).AudioContext, undefined); const s = createSound();
  assert.equal(await s.unlock(), false); assert.equal(s.ready, false); s.play('bell', { at: [1, 2, 3], gain: 1 }); s.rhythm('knock', [0, 0.34, 1.76]); const b = s.bed('river', { gain: 0.5 }); b.set({ gain: 1, busy: 0.4, at: [0, 0, 0] }, 1); b.stop(); s.theme('band', { voices: 3 }); s.theme(null); s.listen([0, 0, 0], [1, 0, 0], 'iron'); s.volume(0.5, 0.5); s.hush(1);
  assert.equal(s.muted, false); s.mute(true); assert.equal(s.muted, true); s.rest(); s.wake(); s.mute(false); s.dispose(); s.dispose(); s.play('bell'); assert.equal(await s.unlock(), false); assert.equal(s.count().nodes, 0);
});

// ---- backward ---------------------------------------------------------------------------

test('a sound played backward comes up out of nothing and stops on the blow', () => {
  const rate = 48000, hit = Float32Array.from({ length: rate * 3 }, (_, i) => Math.exp(-i / (rate * .2)) * Math.sin(i * .11)), back = turned(hit, rate), loud = (x: Float32Array, a: number, b: number) => Math.sqrt(x.subarray(Math.floor(a * x.length), Math.floor(b * x.length)).reduce((s, v) => s + v * v, 0) / Math.max(1, Math.floor((b - a) * x.length)));
  assert.ok(back.length < rate * 1.5 + 1 && back.length > rate * .8, `${(back.length / rate).toFixed(2)} s`); assert.equal(back[back.length - 1], hit[0]); assert.equal(back[back.length - 200], hit[199]); assert.equal(Math.abs(back[0]), 0);
  const parts = [0, .25, .5, .75].map(a => loud(back, a, a + .25)); for (let i = 1; i < 4; i++) assert.ok(parts[i] > parts[i - 1] * 1.5, parts.map(p => p.toFixed(4)).join(' ')); assert.equal(turned(new Float32Array(10), rate).length, 1);
});
