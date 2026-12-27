// Three playthroughs, same town. No world edits or scene fast-forwards.
// node tools/heirs.ts [crew|shut|sell] [--next]   (--next stops at Dell)
import assert from 'node:assert/strict';
import { Game, quickly } from '../src/core/game.ts';
import { yearOf, clockText, dateText } from '../src/core/clock.ts';
import { FIRST_RESIDENT } from '../src/core/cast.ts';
import { id, rig } from '../test/wander.ts';
import type { View } from '../src/core/scene.ts';

const GUS = id('gus'), DELL = id('dell'), THEA = id('thea'), LINUS = id('linus');
const routes = {
  crew: { ride:'voucher', hands:'dell', words:'yours', key:'dell', tell:'go', linus:'thank', plan:'knock' },
  shut: { ride:'none', hands:'me', words:'no', key:'linus', tell:'go', linus:'tin', plan:'bridge' },
  sell: { ride:'promise', hands:'stay', words:'find', key:'jo', tell:'board', linus:'nothing', plan:'keep' },
} as const;
type Route = keyof typeof routes;
const when = (t: number) => 'Y' + yearOf(t) + ' ' + dateText(t) + ' ' + clockText(t);
const what = (v: View) => v.key.replace(/[#~]\d+/g, '');
const claps = (v: View) => v.beats.some(b => b.b === 'do' && b.who === LINUS && b.act === 'clap');

// Change only Dell's answer about Linus. Both histories share the bay.
function tin(game: Game) {
  const original = game.here, before = game.digest(), at = game.log.length, key = game.view.key;
  quickly(game.fork(at, 'Tin'));
  game.act('tin');
  let concert = false;
  const choices: string[] = [];
  while (game.view.scene !== 'under') {
    assert.ok(choices.length < 20);
    const v = game.view;
    if (v.scene === 'dell3') {
      assert.equal(game.world.story.flags['d.forgiven'], false);
      assert.equal(game.world.story.flags['d.deal'], 'share');
      // The first question is still aboard the ferry.
      if (v.stage.place === 'spit') {
        concert = true;
        assert.equal(v.stage.sets.concert?.apart, true);
      }
      assert.ok(!claps(v));
    }
    const a = what(v) === 'dell2/deal' ? 'share' : game.suggest();
    choices.push(what(v) + '=' + a);
    game.act(a);
  }
  assert.ok(concert);
  console.log('    Control, same first', at, 'answers. Tin, share. Linus stayed apart. No clap.', game.digest());
  quickly(game.visit(original));
  assert.equal(game.view.key, key);
  assert.equal(game.digest(), before);
  return choices;
}

function play(bay: Route) {
  const plan = routes[bay], game = Game.create(rig(), 1, 'gus1');
  const choices: Record<string, string[]> = {
    'gus1/ride': [plan.ride], 'gus1/hands': [plan.hands], 'gus1/words': [plan.words],
    'gus2/bay': [bay], 'gus2/tell': [plan.tell], 'gus3/key': [plan.key],
    'under/drift': ['thea','dell','pim'], 'dell2/round': ['chest','band','six'],
    'dell2/linus': [plan.linus], 'dell2/deal': ['share'],
    'pim1/plan': [plan.plan], 'pim3/whose': ['them'],
  };
  const said: string[] = [], scenes = new Set<string>();
  let sibling: string[] | undefined;
  let clapped = false, next = false, last = '', before = 0;
  console.log('\nTown 1, ' + bay);
  const summary = (v: View) => {
    const { story, town } = game.world, c = town.census(), place = town.place?.('works', v.t), key = story.keepsakes.key;
    const name = (p: number | string) => typeof p === 'number' ? town.person(p)?.first ?? p : p;
    const floor = v.stage.sets.hangarInside;
    if (floor && ['gus2','gus3','dell1','dell2','dell3','pim1','pim2'].includes(v.scene)) {
      assert.equal(floor.bays, place?.bays, 'aircraft count at ' + v.key);
      assert.equal(floor.year, yearOf(v.t), 'age of the hangar at ' + v.key);
    }
    console.log(' ', when(v.t), v.key, v.who ? name(v.who) : '—',
      '/', c.worksOpen ? 'open' : 'closed', place?.owner.kind, place?.bays, '/', c.crossing, c.sailings,
      '/ key', key ? name(key.holder) : '—', '/', game.log.length, 'choices');
    if (key) {
      assert.equal(key.holder, key.trail.at(-1)?.to);
      for (let i = 1; i < key.trail.length; i++) {
        assert.equal(key.trail[i - 1].to, key.trail[i].from);
        assert.ok(key.trail[i - 1].t <= key.trail[i].t);
      }
      if (v.scene === 'thea' || v.scene === 'dell1') {
        assert.equal(key.holder, id(plan.key));
        assert.ok(town.person(GUS)?.died && story.flags['g.done']);
        assert.equal(story.flags['g.bay'], bay);
        console.log('   ', key.trail.map(k => name(k.to)).join(' → '), ' /', story.flags['g.ride'], story.flags['g.words'],
          '/ Gus made or settled', town.events({ who:GUS, kinds:['promised','kept','broken'], limit:100 }).map(e => e.kind + ' ' + (e.note ?? e.id)).join(', ') || 'none');
        if (v.scene === 'thea') {
          assert.equal(v.who, THEA);
          assert.ok(!town.person(THEA)?.died);
          console.log('    First sight', v.beats.filter(b => b.b === 'cut').at(-1)?.mark, 'offers', v.acts.map(a => a.id).join(' '));
          next = true;
        } else {
          assert.ok(next);
          assert.equal(v.who, DELL);
        }
      }
    }
    if (v.scene === 'dell3') console.log('    Agreement', story.flags['d.deal'], 'answer', story.flags['d.linus'], 'forgiven', story.flags['d.forgiven']);
  };
  for (let n = 0; n < 400; n++) {
    const v = game.view, {story} = game.world;
    if (last !== v.scene) {
      summary(v); scenes.add(v.scene); last = v.scene;
      if (v.scene === 'dell1' && process.argv.includes('--next')) break;
      if (v.scene === 'life') {
        assert.ok(v.who >= FIRST_RESIDENT && !game.world.town.person(v.who)?.died);
        assert.ok(yearOf(v.t) >= 34);
        assert.ok(['call','bridge','boats','none'].includes(String(story.flags['p.way'])));
        assert.equal(clapped, plan.linus === 'thank');
        console.log('    Vote', story.flags['p.way'], 'supporters', story.flags['p.yes'], 'cover', story.flags['p.cover'], 'Linus clapped', clapped);
        break;
      }
    }
    if (v.scene === 'dell3') {
      clapped ||= claps(v);
      if (v.stage.place === 'spit') assert.equal(v.stage.sets.concert?.apart, plan.linus !== 'thank');
    }
    if (v.scene === 'under' && story.flags['g.done'] && !next) {
      const options = v.acts.filter(a => !a.meta && !a.off).map(a => a.id);
      assert.ok(options.includes('thea') && options.includes('dell'));
      console.log('    Available', options.join(' '));
      before = v.t;
    }
    const key = what(v), preferred = choices[key]?.shift();
    const a = preferred ?? game.suggest();
    if (key === 'dell2/linus' && bay === 'crew') sibling = tin(game);
    else if (sibling) {
      if (v.scene === 'under') {
        assert.equal(sibling.length, 0);
        assert.ok(clapped);
        console.log('    Same answers after the fork. Thanks, share. Linus clapped.', game.digest());
        sibling = undefined;
      } else assert.equal(key + '=' + a, sibling.shift());
    }
    if (preferred) said.push(key + '=' + preferred);
    assert.ok(v.acts.some(x => x.id === a && !x.off && !x.meta), v.key + ' lacks ' + a + ' among ' + v.acts.map(x => x.id));
    game.act(a);
  }
  for (const s of ['gus1','gus2','gus3','thea','dell1']) assert.ok(scenes.has(s), s);
  assert.ok(before > 0);
  if (!process.argv.includes('--next')) for (const s of ['dell2','dell3','pim1','pim2','pim3','life']) assert.ok(scenes.has(s), s);
  console.log('  Guided answers (including matches with defaults)', said.join(' '));
  console.log('  End of test', game.view.key, game.digest());
}
const take = process.argv.slice(2).find(s => !s.startsWith('-'));
if (take) assert.ok(Object.hasOwn(routes,take));
for (const bay of Object.keys(routes) as Route[]) if (!take || take === bay) play(bay);
