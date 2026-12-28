// The late shift, played. Every way that evening in March can go, for whoever it
// was that slept at the yard in October: who is asked, what they are offered, what
// they say, who gets home, what is in the town's own book afterward, and whether
// Kit remembers it right when the year is up.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY, dateText } from '../../src/core/clock.ts';
import { Game, quickly, type GameDoc } from '../../src/core/game.ts';
import { rig } from '../../src/content/rig.ts';
import { MARCH } from '../../src/content/march.ts';
import { id, wander } from '../wander.ts';

const GUS = id('gus'), KIT = id('kit'), JO = id('jo'), DELL = id('dell'), HOLLIS = id('hollis'), HERS = ['late', 'cover', 'first', 'owed', 'hollis'], OCTOBER = 'nobody gets left on the wrong side again';
const asks = (g: Game): string => g.view.key.split('/')[1].replace(/#\d+/, ''), heard = (g: Game): string[] => g.view.beats.flatMap(b => ('text' in b && b.text ? [b.text] : []));
interface End { path: string[]; said: string[]; march: string; kit: string }
/** Every way through it from here, and then on to the kitchen in November to ask Kit. */
const opened = (doc: GameDoc): Game => quickly(Game.open(rig(), doc));
function all(g: Game, path: string[], said: string[], out: End[], seen: Set<string>): void {
  const lines = [...said, ...heard(g)];
  if (HERS.includes(asks(g))) { const doc = g.save(), q = asks(g); for (const a of g.view.acts.filter(x => !x.off && !x.meta)) { const h = opened(doc); h.act(a.id); all(h, [...path, `${q}=${a.id}`], lines, out, seen); } return; }
  const w = g.world, book = w.town.events({ since: MARCH, kinds: ['kept', 'broken'], limit: Infinity }).filter(e => e.who[0] === GUS), old = book.filter(e => e.note === OCTOBER), march = String(w.story.flags['g.march']), at = path.join(' ');
  assert.equal(old.length, 1, `${at}: October is settled once`); assert.equal(Math.floor(old[0].t / DAY), MARCH / DAY, `${at}: in March`); assert.equal(old[0].kind, march === 'left' ? 'broken' : 'kept', at);
  const gas = w.town.events({ since: MARCH, kinds: ['gave'], limit: Infinity }).filter(e => e.note === 'gas for the drummer’s skiff');
  const called = path.includes('cover=call');
  assert.deepEqual(gas.map(e => [e.who, e.t, e.n]), called ? [[[DELL], MARCH + 19 * 60 + 7, -600]] : [], at);
  if (called) {
    assert.deepEqual(path.slice(-2), ['late=n' + DELL, 'cover=call'], at);
    assert.equal(march, 'home', at);
    assert.equal(w.town.person(DELL)!.job!.wage, 265_000, at);
  }
  // One token in the tin and one in her pocket. Nothing is handed over twice, and what is handed over comes from somewhere.
  const gave = (what: string) => path.filter((p, i) => p.endsWith('=' + what) && !(p === 'cover=tin' && path[i + 1]?.startsWith('late=')) && !(p === 'cover=tin' && path[i - 1] === `late=n${KIT}`)).length; assert.ok(gave('tin') <= 1 && gave('mine') <= 1, at);
  // Where they were at three in the morning.
  const night = (p: number) => w.town.whereabouts(p, MARCH + DAY + 180), here = [JO, DELL, HOLLIS, GUS].filter(p => night(p).spot === 'floor'), last = path.at(-1);
  assert.deepEqual(here.sort((a, b) => a - b), (march === 'wait' || march === 'home' ? [] : march === 'coats' ? [GUS] : path.includes('hollis=no') ? [HOLLIS] : [Number(path.filter(p => p.startsWith('late=n')).at(-1)!.slice(6))]).sort((a, b) => a - b), `${at}: ${march}`); assert.ok(march !== 'left' || last === 'hollis=no' || last === 'owed=no', at);
  // Eight months is a long way to go for every one of them. Once for each way it ended and whoever it ended with is enough.
  const who = `${march} ${path.filter(p => p.startsWith('late=')).at(-1)}`; if (seen.has(who)) { out.push({ path, said: lines, march, kit: '' }); return; } seen.add(who);
  for (let n = 0; n < 30 && asks(g) !== 'names'; n++) g.act(asks(g) === 'round' && g.view.acts.some(a => a.id === 'crew') ? 'crew' : g.suggest()!); g.act('n' + KIT);
  const line = heard(g).find(t => /^You said/.test(t)); assert.ok(line, at); out.push({ path, said: lines, march, kit: line });
}
const TOWN = 1, ends = new Map<number, End[]>();
for (const [slept, token] of [[JO, 'keep'], [KIT, 'give']] as const) test(`every way the evening in March can go, after ${slept === JO ? 'Jo' : 'Kit'} slept at the yard`, () => {
  const g = wander(slept, 'nell', v => v.view.key.startsWith('gus2/late'), { fixed: { 'nell/bell': 'sail', 'kit/token': token, 'gus1/ride': 'promise', 'gus1/hands': 'dell' }, most: 200, town: TOWN }).game, out: End[] = []; ends.set(slept, out);
  // What they say rests on what they earn, so every one of them has to be on the payroll. For a while Jo was not, in most towns, and answered as somebody with no job.
  for (const p of [KIT, JO, DELL, HOLLIS]) assert.match(String(g.world.town.person(p)?.job?.firm ?? g.world.town.person(p)?.job), /./, `${p} works somewhere`); for (const [p, cents] of [[KIT, 340_000], [JO, 355_000], [DELL, 265_000]]) assert.equal(g.world.town.person(p)!.job!.wage, cents, `what ${p} earns in a month`);
  assert.equal(dateText(g.world.t), 'Thursday, March 16'); all(g, [], [], out, new Set()); assert.ok(out.length > 30, String(out.length));
  for (const e of out) if (e.kit) assert.equal(e.kit, { left: 'You said it wouldn’t happen again. It happened in March.', coats: 'You said it wouldn’t happen again. In March it happened to you.', home: 'You said it wouldn’t happen again, and it hasn’t.', wait: 'You said it wouldn’t happen again. Nobody’s stayed late since.' }[e.march], e.path.join(' '));
  for (const m of ['left', 'coats', 'wait', 'home']) assert.ok(out.some(e => e.march === m), m);
  assert.ok(out.some(e => e.path.includes('cover=call')));
  console.log(out.length, 'routes,', out.filter(e => e.path.includes('cover=call')).length, 'by skiff');
});
test('one wants the money first, one goes by a word, one has to be back, and one goes home whatever is offered', () => {
  const after = (slept: number, ...path: string[]) => { const e = ends.get(slept)!.filter(x => path.every((p, i) => x.path[i] === p)); assert.ok(e.length, path.join(' ')); return e.map(x => x.said.join(' ')); };
  // The same words to the same person on the same evening. In one of them it was her who slept on the coats in October. In the other she has only heard about it.
  for (const t of after(JO, `late=n${JO}`, 'cover=word')) assert.match(t, /Token first\..*I do\. I’ve also slept on your floor\./); for (const t of after(KIT, `late=n${JO}`, 'cover=word')) { assert.doesNotMatch(t, /Token first/); assert.match(t, /I’ll see you across\. All right\./); }
  for (const t of after(JO, `late=n${JO}`, 'cover=word', 'first=word')) assert.match(t, /You’ve got my word\. Not tonight, Gus\./); for (const t of after(KIT, `late=n${JO}`, 'cover=plain')) assert.match(t, /Token first\..*I do\. So did Kit\./);
  for (const slept of [JO, KIT]) {
    for (const t of after(slept, `late=n${JO}`, 'cover=tin')) assert.doesNotMatch(t, /Token first/);                                                // it is already in her hand
    for (const how of ['tin', 'word', 'plain']) for (const t of after(slept, `late=n${KIT}`, 'cover=' + how)) assert.match(t, /It’s bath night/);    // no money makes up for that
    for (const t of after(slept, `late=n${DELL}`, 'cover=word', 'first=word')) assert.match(t, /You’ve got my word\. I’d better not, boss\. I said I’d be back\./);
    for (const t of after(slept, `late=n${DELL}`, 'cover=tin')) assert.doesNotMatch(t, /have the token first/);
  }
});
