import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cases, flag, mark } from '../src/content/cases.ts';
import { rig } from '../src/content/rig.ts';
import { Game, quickly, type Rig } from '../src/core/game.ts';
import { DAY } from '../src/core/clock.ts';
import { Scene } from '../src/core/scene.ts';
import { Town } from '../src/core/town/index.ts';
import type { State } from '../src/core/town/state.ts';
import { hold } from '../src/core/town/talk.ts';
import { newWorld, packWorld, unpackWorld, type World } from '../src/core/world.ts';
import { id, must, small, town } from './town/kit.ts';

test('the story remembers a call differently from hearing it in person', () => {
  const t = town(7, 1), w = newWorld(7, () => t), routes = new Set<string>();
  w.t = t.now;
  for (const p of t.living()) {
    const beliefs = t.beliefs(p).filter(b => b.from && b.via && !routes.has(b.via) && b.sure < 80);
    if (!beliefs.length) continue;
    const offer = cases(w, p, 'free', 100).find(c => c.id === 'rumor');
    if (!offer) continue;
    const by = beliefs.filter(b => t.fact(b.fact)?.subject === offer.who);
    if (by.length !== 1) continue;
    const [b] = by, name = t.person(b.from)!.first;
    if (offer.aside?.startsWith(name + ' ')) {
      const where = b.via === 'phone' ? 'over the phone' : 'in person';
      const sure = b.sure < 45 ? 'I wouldn’t swear to it.' : 'It sounds right to me.';
      assert.equal(offer.aside, name + ' told me ' + where + '. ' + sure);
      routes.add(b.via!);
      if (routes.size === 2) break;
    }
  }
  assert.deepEqual(routes, new Set(['phone', 'room']));
});

const me = id('nell'), source = id('gus'), subject = id('kit');
function shelter(what = 'was let go', seen = true) {
  const t = small(7), w = newWorld(7, () => t);
  const { id: fact } = must(t, { k: 'fact', value: 1, what, subject, seenBy: seen ? [subject, source] : [source] });
  must(t, { k: 'tell', from: source, to: me, fact, sure: 55 });
  return w;
}
function caseOf(w: World, name: string) { return cases(w, me, 'free', 100).find(c => c.id === name); }
function begin(w: World, name: string) {
  const offer = caseOf(w, name);
  assert.ok(offer, name);
  const scene = new Scene('life', w), play = offer.play(scene), question = play.next();
  assert.equal(question.done, false);
  const other = Number(offer.on.slice(2));
  assert.ok(w.town.person(other));
  const answer = (a: string) => {
    const result = play.next({ a });
    assert.ok(result.done);
    return result.value;
  };
  return { scene, offer, question: question.value, other, answer };
}
function later(w: World) {
  w.t += 3 * DAY;
  w.town.advance(w.t);
}
const feelings = (w: World, p: number, about: number) => w.town.person(p)!.ties.find(t => t.to === about);

test('only the two people in the shelter know what was said there', () => {
  const w = shelter(), before = feelings(w, subject, me);
  const { answer, other } = begin(w, 'rumor');
  assert.ok(other !== subject && other !== source);
  assert.equal(answer('tell'), other, 'the person I spent the day with');
  const heard = w.town.beliefs(other).find(b => b.from === me);
  assert.equal(heard?.via, 'room');
  const [receipt] = w.town.events({ who: other, kinds: ['told'] });
  assert.equal(receipt.spot, 'shelter');
  assert.equal(receipt.n, heard.fact);
  assert.ok(receipt.why.includes(heard.root));
  assert.deepEqual(feelings(w, subject, me), before, 'the absent man heard the shelter conversation');
  assert.ok(!w.town.events({ who: subject, kinds: ['met'] }).some(e => e.who.includes(me)));
});

test('a story comes back from the listener who actually heard it, including after a save', () => {
  const w = shelter(), { answer, other } = begin(w, 'rumor');
  answer('tell');
  assert.equal(caseOf(w, 'round'), undefined, 'too early');
  const saved = unpackWorld(packWorld(w), () => small(7), data => Town.unpack(data));
  for (const branch of [w, saved]) {
    later(branch);
    const next = begin(branch, 'round');
    assert.equal(next.other, other);
    const before = feelings(branch, subject, me);
    next.answer('nod');
    assert.deepEqual(feelings(branch, subject, me), before);
    assert.equal(caseOf(branch, 'round'), undefined, 'a single reminder');
  }
  assert.equal(w.digest(), saved.digest());
});

test('a remembered topic alone cannot give somebody a line they never heard', () => {
  const w = shelter();
  const a = begin(w, 'rumor');
  a.answer('dont');
  assert.ok(!flag(w, me, 'said'));
  mark(w, me, 'said', subject + '|was let go|' + Math.floor(w.t / DAY));
  later(w);
  assert.equal(caseOf(w, 'round'), undefined);
});

test('a private answer changes no wording, target or available reply until the visit', () => {
  const a = begin(shelter('was let go', true), 'rumor'), b = begin(shelter('was let go', false), 'rumor');
  assert.deepEqual(a.question, b.question);
  assert.deepEqual(a.scene.beats, b.scene.beats);
  assert.equal(a.offer.aside, b.offer.aside);
  a.answer('go');
  b.answer('go');
  assert.notDeepEqual(a.scene.beats, b.scene.beats, 'a missing witness cannot confirm a dismissal');
});

test('ending a relationship says nothing about where somebody now sleeps', () => {
  const { scene, answer } = begin(shelter('has parted from somebody'), 'rumor');
  answer('go');
  assert.doesNotMatch(JSON.stringify(scene.beats), /couch|the apartment/);
});

test('an older note needs one unambiguous telling that day', () => {
  for (const duplicate of [false, true]) {
    const w = shelter(), { answer, other } = begin(w, 'rumor');
    answer('tell');
    const [who, what, day] = String(flag(w, me, 'said')).split('|');
    mark(w, me, 'said', [who, what, day].join('|'));
    if (duplicate) {
      const fact = w.town.beliefs(me).find(b => b.from === source)!.fact;
      assert.ok(w.town.tell({ k: 'tell', from: me, to: id('jo'), fact }).ok);
    }
    later(w);
    assert.equal(caseOf(w, 'round')?.on, duplicate ? undefined : 'p:' + other);
  }
});

test('an unrelated telling or a listener who has died cannot supply the return visit', () => {
  for (const gone of [false, true]) {
    const w = shelter(), { answer, other } = begin(w, 'rumor');
    answer('tell');
    if (gone) assert.ok(w.town.tell({ k: 'die', who: other, spot: 'landing' }).ok);
    else {
      const [who, what, day] = String(flag(w, me, 'said')).split('|');
      const original = w.town.events({ who: source, kinds: ['told'] }).find(e => e.who[1] === me)!;
      mark(w, me, 'said', [who, what, day, original.id].join('|'));
    }
    later(w);
    assert.equal(caseOf(w, 'round'), undefined);
  }
});

test('only an in-person apology involves the subject in the exchange', () => {
  for (const choice of ['own', 'nod', 'tell']) {
    const w = shelter(), first = begin(w, 'rumor');
    first.answer('tell');
    later(w);
    const { answer, other } = begin(w, 'round');
    assert.equal(first.other, other);
    const before = w.town.events({ who: subject, kinds: ['met'] }).length;
    assert.equal(answer(choice), choice === 'tell' ? subject : other);
    assert.equal(w.town.events({ who: subject, kinds: ['met'] }).length > before, choice === 'tell');
    assert.equal(caseOf(w, 'round'), undefined);
  }
});

function school(seen: boolean) {
  const child = id('wren'), t = small(7), w = newWorld(7, () => t);
  const schoolmate = cases(w, child, 'work', 100).find(c => c.id === 'classmate')!.who;
  const { id: fact } = must(t, { k: 'fact', subject, what: 'was let go', value: 1, seenBy: seen ? [subject, schoolmate] : [schoolmate] });
  const offer = cases(w, child, 'work', 100).find(c => c.id === 'classmate')!;
  const scene = new Scene('life', w), play = offer.play(scene), question = play.next().value;
  assert.equal(t.beliefs(child).find(b => b.fact === fact)?.from, schoolmate);
  assert.equal(t.events({ who: child, kinds: ['told'] })[0].spot, 'school');
  assert.doesNotMatch(JSON.stringify(scene.beats), /My mom says/);
  return { scene, question, play };
}

test('a classmate can ask about a parent without supplying a witness at home', () => {
  const a = school(false), b = school(true);
  assert.deepEqual(a.scene.beats, b.scene.beats);
  assert.deepEqual(a.question, b.question);
  assert.ok(a.play.next({ a: 'home' }).done);
  assert.ok(b.play.next({ a: 'home' }).done);
  assert.notDeepEqual(a.scene.beats, b.scene.beats);
  assert.doesNotMatch(JSON.stringify(a.scene.beats), /It’s true/);
});

test('a checkpoint made after the old conversation reopens just like its answers', () => {
  // Keep the old note and a reaction from somebody who was absent in
  // the shortcut. The answers should be enough for a clean reconstruction.
  function version(older: boolean): Rig {
    const game = rig();
    return {
      ...game, town: () => shelter().town, open: data => Town.unpack(data),
      content: older ? 'evening-9' : game.content,
      scenes: {
        *life(s) {
          const rumor = caseOf(s.world, 'rumor')!;
          yield* rumor.play(s);
          if (older) {
            const marker = String(flag(s.world, me, 'said')).split('|');
            mark(s.world, me, 'said', marker.slice(0, 3).join('|'));
            s.world.town.tell({ k: 'feel', who: subject, about: me, strain: 4 });
          }
          s.world.story.next = 'later';
        },
        *later(s) {
          later(s.world);
          yield* caseOf(s.world, 'round')!.play(s);
          s.world.story.next = 'home';
        },
        *home(s) {
          s.cut('home', me, 'home.bed');
          yield* s.ask('bed', [{ id: 'sleep', say: 'Sleep', on: 'home.bed' }], { self: 'sleep' });
        },
      },
    };
  }
  const game = Game.create(version(true), 7, 'life');
  const who = game.view.acts.find(a => a.id === 'tell')!.on;
  game.act('tell');
  const doc = game.save(), saved = game.shelves();
  assert.equal(saved.a.at, 1);
  const next = version(false), fromStop = quickly(Game.open(next, doc, saved)), fromLog = quickly(Game.open(next, doc));
  assert.equal(fromStop.digest(), fromLog.digest());
  assert.deepEqual(fromStop.view, fromLog.view);
  assert.equal(fromStop.view.acts.find(a => a.id === 'own')!.on, who);
  fromStop.act('own');
  fromLog.act('own');
  assert.equal(fromStop.digest(), fromLog.digest());
  assert.equal(quickly(Game.open(next, fromStop.save(), fromStop.shelves())).digest(), fromLog.digest());
  assert.equal(doc.content, 'evening-9');
});

test('asking the person corrects a weaker contrary account and remembers the visit', () => {
  const t = small(7), w = newWorld(7, () => t);
  const { id: fact } = must(t, { k: 'fact', value: 0, what: 'was let go', subject, seenBy: [subject] });
  // Present a conflicting account from different eyes, as in hearing.test.ts.
  assert.ok(hold((t as unknown as { s: State }).s, me, fact, 1, 38, source, 1, 2));
  const { answer, scene } = begin(w, 'rumor');
  assert.equal(answer('go'), subject);
  assert.match(JSON.stringify(scene.beats), /Somebody’s got that wrong/);
  const corrected = t.beliefs(me).find(b => b.fact === fact)!;
  assert.deepEqual([corrected.from, corrected.value, corrected.via], [subject, 0, 'room']);
  assert.equal(caseOf(w, 'rumor'), undefined, 'the denial cannot be retold as a dismissal');
  assert.equal(t.events({ who: me, kinds: ['told'] }).find(e => e.n === fact)?.spot, 'frontNorth');
});

test('all five questions ask the original listener to separate the report from the guess', () => {
  const topics = ['has parted from somebody', 'is with somebody', 'was let go', 'was put out', 'broke a promise'];
  const corrections = new Set<string>();
  for (const topic of topics) {
    const w = shelter(topic), a = begin(w, 'rumor');
    a.answer('tell');
    later(w);
    const b = begin(w, 'round');
    assert.equal(b.other, a.other);
    b.answer('own');
    const spoken = b.scene.beats.filter(b => b.b === 'say');
    assert.equal(spoken.length, 4);
    const [from, guess, repair, accept] = spoken;
    assert.deepEqual(spoken.map(b => b.who), [a.other, a.other, me, a.other]);
    assert.ok(from.text.includes('Kit'));
    assert.ok(guess.text.endsWith('?'));
    assert.ok(accept.text.length > 8);
    corrections.add(repair.text);
  }
  assert.equal(corrections.size, topics.length);
});
