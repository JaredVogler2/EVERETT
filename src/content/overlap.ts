// The next seat along. Dell Quarles had the place behind the wheelhouse that
// night, close enough to put an elbow through the window. So this is where
// somebody who has already been Nell can come and sit, and watch her do it.
//
// For as long as you only look, it's the evening that happened, in the order
// she did it and no faster. The first thing you do that Dell never did begins
// another evening. In that one everybody makes up their own mind, and the one
// you came from is left exactly as it was.
import { ARI, DELL, evening, JO, KIT, NELL, RUTH, SIX_PM, TOLLY, type Driver, type EveningChoices, type Pilot, type Runner } from '../core/evening.ts';
import { alike, KNOCK, spoken, strikes } from '../core/rhythm.ts';
import type { Act, Part, Scene, Script } from '../core/scene.ts';
import { hand, type World } from '../core/world.ts';
import { aboard, bellText, CLUMP, countingIn, fourBehind, hole, joGoes, kitGoes, oneSock, payFare, rangAhead, ruthHears, ruthRings, toTheirFaces } from './evening.ts';
import { learn, numbers, owe, told, who } from './tell.ts';

const MAGS = who('mags'), OSRIC = who('osric'), LOTTIE = who('lottie'), EMMETT = who('emmett'), PRIYA = who('priya'), TEO = who('teo'), IMOGEN = who('imogen'), CASS = who('cass');
const at = (m: number) => SIX_PM + m;

// ---------------------------------------------------------------- What there is to go back to
export interface Look { a: string; /** How long she took over it, in tenths of a second. */ w: number }
/** An evening, cut down to what the people in it did. Nothing about how it was played goes any further than this. */
export interface Past {
  looks: Look[]; radio: Look; bell: Pilot; held: number; waits: Look[]; beats: number[]; answer: number[];
  token: Runner; gate: Driver; why: string; told: { late: boolean; ari: boolean };
  /** Numbers somebody had moved. */
  moved: Record<string, number>;
}
const EYES = ['quay', 'dell', 'radio', 'chart', 'sock'], SPARE = ['shore', 'late', 'deck'];
export function pastOf(w: World): Past {
  const { trace, choices, flags, bell, answer } = w.story, spare = Math.max(0, numbers(w).ferryReady - 7);
  const took = (key: string, otherwise: string): Look => { const t = trace.find(x => x.key === key); return { a: t?.a ?? otherwise, w: t?.waited ?? 0 }; };
  const list = (key: string, most: number, from: string[]) => { const out: Look[] = []; while (out.length < most && out[out.length - 1]?.a !== 'cord') out.push(took(key + (out.length ? '#' + out.length : ''), from.find(x => !out.some(l => l.a === x)) ?? from[0])); return out; };
  const looks = list('nell/look', spare, EYES), saw = (a: string) => looks.some(l => l.a === a), rang = told(w, RUTH, 'ferryLate'), knew = told(w, RUTH, 'ari');
  const pilot = choices.pilot ?? (saw('quay') && !saw('radio') ? 'wait' : 'sail');
  return {
    looks, radio: took('nell/radio', 'off'), bell: pilot, held: trace.find(x => x.key === 'nell/bell')?.waited ?? 0, waits: list('nell/wait', 2, SPARE), beats: bell.length ? [...bell] : [...KNOCK], answer: [...answer],
    token: choices.runner ?? (pilot === 'wait' ? 'keep' : 'give'), gate: choices.driver ?? (rang || knew ? 'hold' : 'leave'), why: String(flags['evening.ruthWhy'] ?? 'quiet'), told: { late: rang, ari: knew },
    moved: Object.fromEntries(Object.entries(flags).filter((x): x is [string, number] => x[0].startsWith('evening.') && typeof x[1] === 'number' && x[0] !== 'evening.stayed' && x[0] !== 'evening.crossed')),
  };
}

// ---------------------------------------------------------------- What they do about it
/** What she's got to go on when the minute hand drops. */
export interface Goes { runners: boolean; bus: boolean; six: boolean; offered?: boolean }
/**
 * Nell does what she did. She changes her mind if what she knows now would send
 * her the other way, or if the thing she went on that night isn't there any
 * more. The one passenger who's got something to lose telling her he'd wait is
 * enough by itself.
 */
export function nellDoes(then: Goes, now: Goes, did: Pilot): Pilot {
  if (now.offered) return 'wait';
  const would = (g: Goes): Pilot => g.runners && !g.bus ? 'wait' : 'sail', gone = did === 'sail' ? then.six && !now.six : then.runners && !now.runners;
  return would(then) !== would(now) || gone ? would(now) : did;
}
/** Ruth says what she said, unless what she's been told has changed which way she'd say it. */
export function ruthDoes(then: Past['told'], now: Past['told'], did: Driver): Driver {
  const would = (x: Past['told']): Driver => x.late || x.ari ? 'hold' : 'leave';
  return would(then) === would(now) ? did : would(now);
}

export const beside: Script = function* (s) {
  const w = s.world, story = w.story, given = story.arg.past as Past | undefined, live = !!given, past = given ?? pastOf(w), back = w.t; delete story.arg.past;
  if (live) Object.assign(story.flags, past.moved);
  const n = numbers(w), sails = at(n.ferryReady), clear = at(n.runnersAt) - 1, saw = (a: string) => past.looks.some(l => l.a === a);
  const then: Goes = { runners: saw('quay'), bus: saw('radio'), six: saw('dell') }, now: Goes = { runners: false, bus: false, six: false, offered: false };
  // What Dell has noticed, where he is, and whether he has done anything yet that he didn't do.
  const dell = { two: false, ari: false, pencil: false, tune: false, up: false, spoke: false }, left = new Set(['two', 'offer', 'bus', 'sock', 'list']); let out = false, stolen = false;
  const nell = (what: string) => { if (live) learn(s, what, NELL); };
  /** Something he never did. While you're only looking on, it's a way out into another evening. */
  const never = (a: Act, aside: string): Act => live ? a : { ...a, walk: undefined, weigh: true, meta: 'fork', with: { door: 'beside' }, aside };
  const wakes = () => { if (live && !out) { out = true; s.set('memory', { on: false }).see('The color comes back into everything.'); } };

  s.moor('ferry', 'west').moor('launch', 'west').moor('bus', 'road').ride('freight', at(4), clear, 'north');
  s.cut('ferry', DELL, 'ferry.dell', { t: at(7), look: `p:${NELL}`, stance: 'sit', weather: 'haze', title: 'Ten past six, again', sub: 'The next seat along', on: 'ferry' });
  aboard(s); s.put(NELL, 'ferry.nellAft', { gaze: 'ferry.ahead' }).put(KIT, 'crossing.kit', { act: 'breathless' }).put(JO, 'crossing.jo', { act: 'breathless' }).thing('timetable', 'me', 'pocket').thing('sock', 'ferry.socks');
  s.set('memory', { on: true }).see('A seat against the back of the wheelhouse. The window’s open, and there’s a ledge, and your hands are already on it. Past them there’s a shelf, and a mug, and one gray sock. Past that is Nell Tarrant. It’s all a bit pale, like something you’ve thought about too often.');
  s.hear('drumRim', 'Tap. Tap-tap. Tap.', { at: 'ferry.dellRail', beats: [...TAP], gain: .6 }).think('Ten past. Nine over. The 6:20. I play at seven.').say(TOLLY, 'Three minutes, Nell.', { via: 'far' });

  // ---- her three minutes
  let hung = false; const had = new Set<string>();
  for (let i = 0; s.t < sails; i++) {
    const plan = past.looks[i] ?? { a: 'cord', w: 0 }; let look = hung ? 'cord' : plan.a;
    if (look === 'dell' && dell.up) look = EYES.find(x => x !== 'dell' && !had.has(x) && !saw(x)) ?? 'cord';   // there's nobody there to ask
    if (!hung) { s.rest(Math.min(3.5, Math.max(.7, plan.w / 10))); begins(s, look, dell.up); }
    if (look === 'cord') hung = true;
    const acts: Act[] = dell.up ? [
      { id: 'watch', say: 'Watch her', on: `p:${NELL}`, how: 'look', cost: 1 },
      { id: 'back', say: 'Go and sit down again', on: 'ferry.dell', how: 'walk', walk: true, cost: 1 },
    ] : [
      { id: 'tap', say: 'Keep tapping', on: 'ferry.dellRail', how: 'drum', play: 'drum', with: { kit: 'crate' }, cost: 1 },
      { id: 'watch', say: 'Watch her', on: `p:${NELL}`, how: 'look', cost: 1 },
      ...(dell.two ? [] : [{ id: 'pier', say: 'Look back down the pier', on: 'crossing.kit', how: 'look', cost: 1 } as Act]),
      ...(dell.tune && !stolen ? [never({ id: 'again', say: 'Play that again', on: 'ferry.dellRail', how: 'drum', cost: 1 }, 'She hasn’t rung it yet.')] : []),
    ];
    if (left.size) acts.push(never({ id: 'say', say: dell.up ? 'Go around to her door' : 'Say something', on: `p:${NELL}`, how: 'talk', cost: 1 }, dell.spoke ? 'That was all I ever said to her.' : i ? 'I still hadn’t said a word.' : 'I never said a word.'));
    if (!dell.up) acts.push(never({ id: 'fore', say: 'Get up and go to the front', on: 'ferry.wing', how: 'walk', walk: true, cost: 1 }, 'I kept my seat.'));
    const r = yield* s.ask('now', acts, { self: dell.up ? 'watch' : 'tap' }), a = r.a; let lost = false;
    if (a === 'tap') {
      dell.tune ||= alike(strikes(r.p, []), past.beats) >= 80;
      if (out && dell.tune && !stolen) { lost = stolen = true; hersFirst(s, past.beats); }
    } else if (a === 'watch') watching(s, look, dell.up);
    else if (a === 'pier') {
      dell.two = true; if (live) learn(s, 'two');
      s.me({ look: 'crossing.kit' }).see('There’s a freight going through at the top of the pier. Between two cars there’s a pair of boots. Then nothing. Then two people bent over with their hands on their knees.').think('Kit and Jo. They were still at it when I locked up the stores.').me({ look: `p:${NELL}` });
    } else if (a === 'again') { wakes(); lost = stolen = true; hersFirst(s, past.beats); }
    else if (a === 'say') { wakes(); lost = true; if (dell.up) s.me({ mark: 'ferry.wing', look: `p:${NELL}` }); stops(s, look); yield* speaks(look === 'cord', look === 'dell'); }
    else if (a === 'fore') {
      wakes(); dell.up = true; lost = look === 'dell';
      s.me({ mark: 'ferry.wing', look: `p:${NELL}` }).looks(NELL, 'me').see(lost ? 'She’s got her mouth open to say something. You get up. You go along the side, past her door, and she watches you go past it, and neither of you says anything.' : 'The bench creaks. You go along the side, past her door. She looks at you, and you look at the water.');
      s.me({ mark: 'ferry.rail3', look: `p:${NELL}` }).see('From the front you can see the back of her head, and past it everything she’s got to look at. Your seat. Five people and a tuba. A clock. A train.');
    } else if (a === 'back') { dell.up = false; s.me({ mark: 'ferry.dell', stance: 'sit', look: `p:${NELL}` }).see('Nobody’s taken it.'); }
    if (!lost) { had.add(look); yield* ends(look); }
    if (look !== 'cord') s.go(NELL, 'ferry.nellAft', { gaze: 'ferry.first' });
    if (i < 3) murmur(s, i, dell.up);
  }

  // ---- ten past
  s.until(sails).hear('tick', 'The minute hand drops.', { at: 'ferry.clock', force: 1 }).looks(TOLLY, `p:${NELL}`);
  s.say(TOLLY, now.runners ? 'That’s ten past. There’s two behind the train.' : 'That’s ten past. I think there’s somebody behind the train.', { via: 'far' }); nell('someone');
  s.does(NELL, 'hold', { at: 'ferry.cord', loop: true }).looks(NELL, dell.up ? 'ferry.dellRail' : 'ferry.clock').see(dell.up ? 'Her hand goes up to the cord. She isn’t looking at the clock. She’s looking at your seat. There’s nobody in it.' : 'Her hand goes up to the cord, and stays there.');
  // She takes as long as she took. If nobody says anything in that time, that's that.
  const chance: Act[] = [{ id: 'still', say: dell.up ? 'Stay where you are' : 'Sit there', on: dell.up ? `p:${NELL}` : 'ferry.dellRail', how: 'wait', with: { after: Math.max(60, Math.min(200, past.held)) } }];
  if (left.size) chance.push(never({ id: 'say', say: dell.up ? 'Go around to her door' : 'Say something', on: `p:${NELL}`, how: 'talk' }, 'I looked at my boots.'));
  const last = yield* s.ask('ten', chance, { self: 'still' });
  if (last.a === 'say') { wakes(); if (dell.up) s.me({ mark: 'ferry.wing', look: `p:${NELL}` }); s.looks(NELL, 'me').rest(.6); yield* speaks(true); s.does(NELL, 'hold', { at: 'ferry.cord', loop: true }).rest(1.4); }
  else if (!(last.p as { by?: string } | undefined)?.by) s.rest(Math.min(9, Math.max(1, past.held / 10)));           // unless the waiting has already been done
  const pilot = live ? s.mind('nell/bell', NELL, [{ id: 'sail', say: 'Ring off' }, { id: 'wait', say: 'Hold the boat' }], () => nellDoes(then, now, past.bell), { knew: ['the clock', 'someone behind the train', ...(now.runners ? ['runners'] : []), ...(now.six ? ['six'] : []), ...(now.bus ? ['busCannotWait'] : []), ...(now.offered ? ['Dell would wait'] : [])], touches: ['ferry', 'bus', 'home'] }) as Pilot : past.bell;
  const beats = stolen ? [...KNOCK] : past.beats, waits = pilot === 'wait', leaves = sails + (waits ? n.wait : 0), lands = leaves + n.ferryMinutes + n.weather;
  if (live) { story.choices.pilot = pilot; story.bell = [...beats]; hand(w, 'token', KIT, 'It was the last one in the Friday tin.', 'the brass token'); hand(w, 'heron', KIT, 'He made it at the kitchen table.', 'the heron'); }
  const rings = () => s.does(NELL, 'pull', { at: 'ferry.cord' }).hear('bell', bellText(beats), { at: 'ferry.bell', beats: [...beats], gain: 1 }), sit = () => { if (dell.up) { dell.up = false; s.me({ mark: 'ferry.dell', stance: 'sit', look: `p:${NELL}` }).see('You go back to your seat. Nobody’s taken it.'); } };
  let runner: Runner = past.token, over = 0;

  if (!waits) {
    rings(); if (stolen) s.see('She only pulls it the once. She lets the bell do the rest.');
    s.does(TOLLY, 'haul', { at: 'ferry.line' }).say(TOLLY, 'Casting off.', { via: 'far' }).ride('ferry', sails, lands, 'west').hear('splash', undefined, { at: 'ferry.mooring', gain: .7 });
    if (now.runners) s.say(NELL, 'Don’t look back, Tolly.').say(TOLLY, 'I wasn’t.', { via: 'far' }).say(NELL, 'You were.');
    else s.looks(TOLLY, 'crossing.kit').say(TOLLY, 'Nell, there was some—', { via: 'far' }).hear('horn', undefined, { gain: .3 });
    sit(); s.until(clear).go(KIT, 'pier.kit', { gait: 'run', meanwhile: true }).go(JO, 'pier.jo', { gait: 'run', meanwhile: true }).until(clear + 2);
    const { a } = yield* s.ask('after', [
      { id: 'look', say: 'Look back', on: 'pier.head', how: 'look' },
      { id: 'clock', say: 'Look at the clock on the landing', on: 'landing.clock', how: 'look' },
    ], { self: 'clock' });
    if (a === 'look') {
      dell.two = true; s.me({ look: 'pier.head' }).see('Two people at the end of the pier, getting smaller. They’ve stopped running. One of them’s still got a hand up. It isn’t a wave.').rest(1.4);
      s.go(NELL, 'ferry.chartSide', { gaze: 'pier.head' }).me({ look: `p:${NELL}` }).rest(.8).does(NELL, 'write', { at: 'ferry.chart' }).hear('pencil', undefined, { at: 'ferry.chart', beats: [0, 80] }).see('Nell’s looking as well. Then she gets the pencil, and leans over the chart, and does two little strokes down the edge of it.').say(NELL, 'Thirty-three.', { via: 'low' });
      dell.pencil = true; nell('tally');
    } else s.me({ look: 'landing.clock' }).see('Quarter past. Four minutes of water, and then a bus.');
  } else {
    s.does(NELL, 'signal').say(NELL, 'Give it a minute.').say(TOLLY, 'How many minutes?', { via: 'far' }).say(NELL, 'Four.'); const away = dell.up; sit();
    if (now.offered) s.say(LOTTIE, 'Who said we’d wait?').say(NELL, 'Dell did.').looks(LOTTIE, 'me').say(LOTTIE, 'Did you ask *me*?', { to: DELL }).say(EMMETT, 'I don’t mind.').say(LOTTIE, 'You never mind, Emmett. You’re only here for the ride.');
    else if (!away) s.say(DELL, 'The bus goes at 6:20.', { to: NELL, via: 'low' }).say(NELL, 'I know when the bus goes.', { to: DELL });
    for (let i = 0; s.t < clear && i < past.waits.length; i++) {
      s.rest(Math.min(2.5, Math.max(.6, past.waits[i].w / 10))); const half = i ? clear - s.t : Math.max(1, Math.ceil((clear - s.t) / 2)), a = past.waits[i].a;
      if (a === 'shore') { if (live) story.flags['evening.shore'] = true; s.go(NELL, 'ferry.sill', { gaze: 'ferry.shore' }).see('She’s looking at the strip of flat water by the slip. There’s a heron in it. She looks at it as if it might be somebody she knows.').rest(1.2); }
      else if (a === 'late') { if (live) learn(s, 'ferryLate', RUTH); s.go(NELL, 'ferry.radioSide', { gaze: 'ferry.radio' }).does(NELL, 'take', { at: 'ferry.radio' }); fourBehind(s, n); }
      else { if (live) story.flags['evening.deck'] = true; s.go(NELL, 'ferry.steps', { gaze: `p:${LOTTIE}` }); toTheirFaces(s); nell('six'); nell('anders'); }
      if (!i) {
        const { a: b } = yield* s.ask('hold', [
          { id: 'tap', say: 'Keep tapping', on: 'ferry.dellRail', how: 'drum', play: 'drum', with: { kit: 'crate' }, cost: half },
          { id: 'pier', say: 'Look back down the pier', on: 'crossing.kit', how: 'look', cost: half },
        ], { self: 'tap' });
        if (b === 'pier') { dell.two = true; s.me({ look: 'crossing.kit' }).see('You can see the end of the train.').me({ look: `p:${NELL}` }); }
      } else s.pass(half);
      s.go(NELL, 'ferry.nellAft', { gaze: 'crossing.kit' });
    }
    s.until(clear).me({ look: 'crossing.kit' }).see('The last car goes through. Behind it there’s a road, and a gate, and two people already running.').go(KIT, 'pier.kit', { gait: 'run', meanwhile: true }).go(JO, 'pier.jo', { gait: 'run', meanwhile: true });
    s.until(leaves); rings(); s.thing('token', `p:${KIT}`, 'palm').thing('heron', `p:${KIT}`, 'pocket').put(TOLLY, 'pier.tolly', { gaze: `p:${KIT}` }).does(TOLLY, 'palm', { loop: true }).me({ mark: 'ferry.steps', stance: 'stand', look: `p:${KIT}` }).say(TOLLY, 'I’ve got six and a tuba. That leaves one seat.', { to: KIT }).does(KIT, 'palm').see('You’ve got up to look over the side. It’s Kit Hallow and Jo Amadi, off the floor. Kit’s holding his hand out flat, and there’s one brass token in it. They look at that, and then they look at each other.');
    const { a } = yield* s.ask('seat', [
      { id: 'sit', say: 'Sit down again', on: 'ferry.dell', how: 'sit', ...(live ? { weigh: true, aside: 'You’ve paid.' } : {}) },
      never({ id: 'up', say: 'Give them your seat', on: `p:${TOLLY}`, how: 'give', ...(live ? { weigh: true, aside: 'You play at seven.' } : {}) }, 'I sat down again, and I didn’t look at anybody.'),
    ], { self: 'sit', knew: ['one token', 'one seat'], touches: ['home', 'club', 'band', 'bus'] });
    if (a === 'up') { wakes(); yield* stays(s, past, now, beats, leaves, lands); return; }
    s.me({ mark: 'ferry.dell', stance: 'sit', look: `p:${KIT}` });
    if (live) runner = s.mind('kit/token', KIT, [{ id: 'keep', say: 'Give Tolly the token' }, { id: 'give', say: 'Put it in Jo’s hand' }], () => past.bell === 'wait' ? past.token : 'keep', { knew: ['one token', 'one seat', 'the ferry waited'], touches: ['home', 'club', 'watch'] }) as Runner;
    over = runner === 'keep' ? KIT : JO; const stayer = runner === 'keep' ? JO : KIT;
    if (runner === 'keep') { payFare(s, 'ferry', 'kit'); kitGoes(s); }
    else { s.thing('token', `p:${JO}`, 'palm').hear('tokenPass', undefined, { at: `p:${JO}` }).does(JO, 'take'); joGoes(s); }
    if (runner === 'give') payFare(s, 'ferry', 'jo');
    s.go(over, 'ferry.next', { stance: 'sit', gaze: `p:${stayer}` });
    s.does(stayer, 'knock', { at: 'pier.rail' }).hear('wrenchRail', `On the pier ${runner === 'keep' ? 'Jo raps the rail with a wrench' : 'Kit raps the rail'}. ${spoken(beats)}.`, { at: 'pier.rail', beats: [...beats], gain: .6 }).ride('ferry', leaves, lands, 'west');
    const { a: b } = yield* s.ask('after', [
      { id: 'look', say: 'Look back', on: 'pier.head', how: 'look' },
      { id: 'clock', say: 'Look at the clock on the landing', on: 'landing.clock', how: 'look' },
    ], { self: 'clock' });
    if (b === 'look') s.me({ look: `p:${stayer}` }).see(`${runner === 'keep' ? 'Jo’s' : 'Kit’s'} still at the end of the pier. ${runner === 'keep' ? 'She’s' : 'He’s'} got both hands in the air, like somebody who’s won something.`).rest(1);
    else s.me({ look: 'landing.clock' }).think('Fourteen. And nine.');
  }

  // As far as she remembers it.
  if (!live) { s.set('memory', { on: true }).fade('under', 2.5); w.t = back; story.next = 'under'; return; }

  // ---- the other evening
  yield* crosses(s, { past, now, dell, beats, over, lands });
  const signal = at(18), kits: { t: number } = { t: at(n.runnersAt) };
  if (!waits) runner = s.mind('kit/token', KIT, [{ id: 'keep', say: 'Give Bram the token' }, { id: 'give', say: 'Put it in Jo’s hand' }], () => past.bell === 'sail' ? past.token : 'give', { knew: ['one token', 'one seat', 'the ferry has gone'], touches: ['home', 'club', 'watch'], ...kits }) as Runner;
  tokens(w, runner, waits); const gate = ruth(s, past, signal);
  const facts = decided(w, { pilot, runner, driver: gate }, n);
  if (s.t < lands - 1) yield* crosses(s, { past, now, dell, beats, over, lands });
  s.until(lands).hear('gangway', undefined, { at: 'landing.step' });
  yield* (facts.busLeft >= lands ? caught(s, facts, dell.ari) : missed(s, now));
  story.next = 'wren';

  // ---------------------------------------------------------------- her three minutes, as they come out
  function* ends(look: string): Part {
    if (look === 'quay') { now.runners = true; nell('runners'); s.see('She comes back in, and gets hold of the wheel with both hands. The boat isn’t going anywhere.'); }
    else if (look === 'dell') {
      s.looks(NELL, 'me'); hole(s);
      const { a } = yield* s.ask('asked', [
        { id: 'same', say: '“I’m not tapping.”', on: `p:${NELL}`, how: 'talk' },
        never({ id: 'other', say: 'Say something else', on: `p:${NELL}`, how: 'talk' }, 'That isn’t what I said.'),
      ], { self: 'same' });
      if (a === 'same') { countingIn(s); dell.spoke = true; now.six = true; nell('six'); } else { wakes(); yield* speaks(false, true); }
    } else if (look === 'radio') {
      now.bus = true; nell('busCannotWait'); ruthRings(s);
      s.see('She’s got her thumb on the button. She isn’t pressing it.').rest(Math.min(4, Math.max(.8, past.radio.w / 10))); ruthHears(s, past.radio.a);
      if (past.radio.a === 'ari') { dell.ari = true; if (live) rangAhead(s); } s.hear('radioOut', undefined, { at: 'ferry.radio' });
    } else if (look === 'chart') { dell.pencil = true; nell('tally'); s.see('She gets to the bottom. Then she goes back to the top and does it again.'); }
    else if (look === 'sock') { dell.ari = true; nell('sock'); if (live) story.flags['evening.sock'] = true; oneSock(s); s.thing('sock', 'ferry.socks'); }
  }
  /** One thing, and then she's got a boat to see to. */
  function* speaks(busy: boolean, asked = false): Part {
    if (!busy && !asked) s.say(DELL, 'Nell.', { to: NELL }).looks(NELL, 'me').say(NELL, 'That’s me.', { to: DELL });
    const lines: Act[] = ([
      { id: 'two', say: '“There’s two people back there.”', weigh: true },
      { id: 'offer', say: '“I’d wait. If it was me.”', weigh: true, aside: 'They’ve got a man with a machine.' },
      { id: 'bus', say: '“Ruth won’t hold it tonight.”', weigh: true, aside: 'She lost two people the train on Tuesday. You were on it.' },
      { id: 'sock', say: '“You’ve only got one of those.”', weigh: true },
      { id: 'list', say: '“What are you counting?”', weigh: true },
    ] as Act[]).filter(x => left.has(x.id) && (x.id === 'two' ? dell.two : x.id === 'offer' ? dell.two || s.t >= sails : x.id === 'list' ? dell.pencil : x.id === 'sock' ? !dell.ari : true)).map(x => ({ on: `p:${NELL}`, how: 'talk', ...x }));
    const { a } = yield* s.ask('say', [...lines, { id: 'nothing', say: '“Nothing.”', on: `p:${NELL}`, how: 'wait', weigh: true }], { self: 'nothing', knew: [...(dell.two ? ['two people behind the train'] : []), 'the 6:20'], touches: ['ferry', 'bus', 'home', 'club'] });
    left.delete(a);
    const seen = () => { s.go(NELL, 'ferry.sill', { gaze: 'crossing.kit' }).rest(1.2); now.runners = true; nell('runners'); };
    if (a === 'two') {
      s.say(DELL, 'There’s two people back there.', { to: NELL });
      if (now.runners) s.say(NELL, 'I know.', { to: DELL }).say(DELL, 'Both of them?').say(NELL, 'I can count to two, Dell.');
      else { s.say(NELL, 'Where?', { to: DELL }).say(DELL, 'Behind the train. You’ve got to wait for a gap.'); seen(); s.say(NELL, 'I can’t see any—').rest(1).say(NELL, 'Well, I can see them *now*.'); }
    } else if (a === 'offer') {
      now.offered = true; nell('offered'); s.say(DELL, 'I’d wait. If it was me.', { to: NELL });
      if (!now.runners) { s.say(NELL, 'For who?', { to: DELL }).say(DELL, 'For them.'); seen(); }
      s.looks(NELL, 'me').say(NELL, 'You’ve got the 6:20.', { to: DELL }).say(DELL, 'They’ve got a machine.').say(NELL, 'Who have?').say(DELL, 'The band. For when I’m late.').say(NELL, 'Is it any good?').say(DELL, 'It never drops one.').rest(1.2).say(NELL, 'That isn’t what I asked.');
      owe(w, { k: 'feel', who: NELL, about: DELL, warmth: 12, trust: 8 });
    } else if (a === 'bus') {
      s.say(DELL, 'Ruth won’t hold it tonight. She lost two people the train on Tuesday. I was on it.', { to: NELL });
      if (now.bus) s.say(NELL, 'She’s just told me that.', { to: DELL }).say(DELL, 'Did she say what they said?').say(NELL, 'No.').say(DELL, 'They said it was all right.');
      else s.say(NELL, 'What did they say?', { to: DELL }).say(DELL, 'They said it was all right.').rest(.8).say(NELL, 'Oh, dear.');
      now.bus = true; nell('busCannotWait');
    } else if (a === 'nothing') s.say(DELL, 'Nothing.', { to: NELL }).say(NELL, 'Nothing to do with me, or just nothing?', { to: DELL }).say(DELL, 'Just nothing.').say(NELL, 'Right you are.');
    else if (busy) s.say(DELL, a === 'sock' ? 'You’ve only got one of those.' : 'What are you counting?', { to: NELL }).say(NELL, 'Not now, Dell.', { to: DELL });
    else if (a === 'sock') { sockTalk(s); dell.ari = true; }
    else s.say(DELL, 'What are you counting?', { to: NELL }).say(NELL, 'Islands.', { to: DELL }).say(DELL, 'You haven’t looked up.').say(NELL, 'I know where they *are*.');
    if (dell.up) s.me({ mark: 'ferry.rail3', look: `p:${NELL}` });
  }
};
const TAP = [0, 42, 63, 104];

// ---------------------------------------------------------------- Nell, from the other side of the window
function begins(s: Scene, look: string, up: boolean) {
  if (look === 'quay') s.go(NELL, 'ferry.sill', { gaze: 'crossing.kit' }).see('She leans out of the side, and looks back down the pier.');
  else if (look === 'dell') s.go(NELL, 'ferry.shelf', { gaze: 'ferry.dellRail' }).see('She’s come to the window. She’s looking at your hands.');
  else if (look === 'radio') s.hear('radioIn', 'The radio clears its throat.', { at: 'ferry.radio' }).go(NELL, 'ferry.radioSide', { gaze: 'ferry.radio' }).does(NELL, 'take', { at: 'ferry.radio' }).see('She reaches for it.');
  else if (look === 'chart') s.go(NELL, 'ferry.chartSide', { gaze: 'ferry.chart' }).does(NELL, 'read', { at: 'ferry.chart', loop: true }).see('She’s leaning on the chart. Her finger’s going down the edge of it, and her lips are moving.');
  else if (look === 'sock') s.go(NELL, 'ferry.shelf', { gaze: 'ferry.socks' }).does(NELL, 'take', { at: 'ferry.socks' }).thing('sock', `p:${NELL}`, 'held').see(up ? 'She’s picked the sock up off the shelf.' : 'She picks the sock up off the shelf. It’s about a foot from your nose.');
  else s.does(NELL, 'hold', { at: 'ferry.cord', loop: true }).see('She’s got hold of the bell cord. She isn’t pulling it.');
}
/** What there is to see if you're only looking. */
function watching(s: Scene, look: string, up: boolean) {
  s.me({ look: `p:${NELL}` });
  if (look === 'quay') s.see('She’s up on her toes. She’s holding on to the door with one hand, and with the other one she’s counting something, against her leg.');
  else if (look === 'dell') s.see('She’s not cross. She’s listening to it.');
  else if (look === 'radio') s.see('She looks at it for a second before she picks it up, the way you’d look at a dog you didn’t know.');
  else if (look === 'chart') s.see('It isn’t the islands she’s looking at. It’s the edge, where there isn’t any river.');
  else if (look === 'sock') s.see('She turns it over. The heel’s been darned. She puts her thumb in it, to see if it’ll hold.');
  else s.see(up ? 'She’s been standing like that for a while.' : 'She’s holding it the way you’d hold somebody’s hand if you didn’t want them to notice.');
}
/** Somebody has spoken. Whatever she was in the middle of doesn't get done. */
function stops(s: Scene, look: string) {
  if (look === 'quay') s.looks(NELL, 'me').see('She stops, halfway out of the door.');
  else if (look === 'radio') s.looks(NELL, 'me').hear('radioOut', 'The radio waits a bit, and then it gives up.', { at: 'ferry.radio' });
  else if (look === 'chart') s.does(NELL, 'idle').looks(NELL, 'me').see('She keeps one finger on her place. Then she looks at you, and it isn’t on her place any more.');
  else if (look === 'sock') s.looks(NELL, 'me').thing('sock', 'ferry.socks').see('She puts the sock down.');
  else if (look === 'dell') s.looks(NELL, 'me').say(NELL, 'You’ll wear a—', { to: DELL }).say(DELL, 'Can I just—').say(NELL, 'Go on. Mine’ll keep.');
  else s.looks(NELL, 'me').see('She looks around. She doesn’t let go of it.');
}
/** He plays her bell before she's rung it. */
function hersFirst(s: Scene, beats: number[]) {
  s.hear('drumRim', `On the ledge. ${spoken(beats)}.`, { at: 'ferry.dellRail', beats: [...beats], gain: .7 }).looks(NELL, 'me').see('She’s stopped. She hasn’t put anything down. She’s just stopped.').rest(1.2);
  s.say(NELL, 'Where did you get that?', { to: DELL }).say(DELL, 'Get what?').rest(1).say(NELL, 'Nothing. I was going to do that.');
}
/** What you can hear from here that you can't from the wheel. */
function murmur(s: Scene, i: number, up: boolean) {
  const by = up ? { via: 'far' as const } : {};
  if (i === 0) s.say(MAGS, 'Would you mind not sitting on my coat, Osric?', by).say(OSRIC, 'I’m not. The tuba is.', by);
  else if (i === 1) s.say(LOTTIE, 'What time is it?', by).say(EMMETT, 'Nearly ten past.', by).say(LOTTIE, 'It’s *always* nearly ten past.', by);
  else s.say(EMMETT, 'What is it you’re writing?', { to: PRIYA, ...by }).say(PRIYA, 'Who’s on the boat.', by).say(EMMETT, 'I’m on the boat.', by).say(PRIYA, 'I’ve got you.', by);
}
function sockTalk(s: Scene) {
  s.say(DELL, 'You’ve only got one of those.', { to: NELL }).say(NELL, 'I know I have.', { to: DELL }).say(DELL, 'So somebody else has only got one of those.').say(NELL, 'I *know* they have.').rest(.9);
  s.say(NELL, 'It’s my son’s. It’s his first night, at the parcels shed. I’ve sworn on my life I won’t ring ahead.').say(DELL, 'Is he for the 6:20?').say(NELL, 'If he can find a sock.');
}

// ---------------------------------------------------------------- The water
interface Going { past: Past; now: Goes; dell: { two: boolean; ari: boolean; pencil: boolean }; beats: number[]; /** Whoever sat down next to him. */ over: number; lands: number }
/** Whatever's left of nine minutes, until somebody has to make up their mind or the boat gets in. */
function* crosses(s: Scene, o: Going): Part {
  const w = s.world, f = w.story.flags, signal = at(18), before = s.t < signal, until = before ? signal : o.lands - 1, did = (k: string) => f['b.did.' + k] === true;
  while (s.t < until) {
    const room = until - s.t, some = (m: number) => Math.min(m, room);
    const acts: Act[] = ([
      { id: 'drum', say: 'Play something', on: 'ferry.dellRail', how: 'drum', play: 'drum', with: { kit: 'crate' }, cost: some(2) },
      { id: 'count', say: 'Ask what the pencil’s for', on: 'ferry.chart', how: 'talk', cost: some(3) },
      { id: 'sock', say: 'Ask about the sock', on: 'ferry.socks', how: 'talk', cost: some(2) },
      { id: 'radio', say: 'Ask her for the radio', on: 'ferry.radio', how: 'talk', cost: some(1), aside: 'She swore she wouldn’t ring ahead. You didn’t.' },
      { id: 'next', say: o.over === KIT ? 'Ask Kit what’s ticking' : 'Ask Jo about the robot', on: `p:${o.over}`, how: 'talk', cost: some(3) },
      { id: 'quiet', say: 'Don’t say anything', on: `p:${NELL}`, how: 'wait', cost: some(4) },
    ] as Act[]).filter(x => !did(x.id) && (x.id === 'count' ? o.dell.pencil : x.id === 'sock' ? !o.dell.ari : x.id === 'radio' ? o.dell.ari && before && !told(w, RUTH, 'ari') : x.id === 'next' ? o.over > 0 : true));
    if (!acts.length) { s.until(until); return; }
    const r = yield* s.ask('over', acts, { self: acts.some(x => x.id === 'quiet') ? 'quiet' : acts[0].id }); f['b.did.' + r.a] = true;
    if (r.a === 'drum') {
      if (alike(strikes(r.p, []), o.beats) >= 80) { const back = o.past.answer.length ? o.past.answer : [...KNOCK]; s.rest(.9).hear('knock', `On the other side of the window frame. ${spoken(back)}.`, { at: 'ferry.dellRail', beats: [...back], gain: .6 }).say(NELL, 'That’s mine.').say(DELL, 'I know. It’s good.', { to: NELL }); }
      else s.say(OSRIC, 'Do the end again.', { to: DELL }).say(DELL, 'I don’t know what I did.').say(OSRIC, 'No. That was what was good about it.');
    } else if (r.a === 'sock') { sockTalk(s); o.dell.ari = true; }
    else if (r.a === 'quiet') s.me({ look: 'landing.clock' }).rest(3).say(NELL, 'I like this bit.').rest(2);
    else if (r.a === 'count') counting(s, o);
    else if (r.a === 'radio') yield* radio(s);
    else if (o.over === KIT) {
      s.does(KIT, 'wind').thing('heron', `p:${KIT}`, 'wound').hear('peck', 'Peck, peck. The bill hangs in the air. Peck.', { at: `p:${KIT}`, beats: [...KNOCK], gain: .7 }).say(DELL, 'It’s dropped one.', { to: KIT }).say(KIT, 'It’s supposed to do *four*.', { to: DELL }).say(DELL, 'No. Leave it.').rest(1).say(DELL, 'It makes you wait.').thing('heron', `p:${KIT}`, 'pocket');
      f['b.wait'] = true; owe(w, { k: 'feel', who: KIT, about: DELL, warmth: 10, trust: 4 });
    } else {
      s.say(DELL, 'What does it do?', { to: JO }).say(JO, 'It finds the piano, and it plays one note.', { to: DELL }).say(DELL, 'Which note?').say(JO, 'The A.').say(DELL, 'That one’s flat.').say(JO, 'I know. We tuned the robot to it.');
      owe(w, { k: 'feel', who: JO, about: DELL, warmth: 10, trust: 4 });
    }
  }
}
function counting(s: Scene, o: Going) {
  const f = s.world.story.flags; if (o.over) s.go(NELL, 'ferry.chartSide', { gaze: 'pier.head' }).does(NELL, 'write', { at: 'ferry.chart' }).hear('pencil', undefined, { at: 'ferry.chart', beats: [0] });
  s.say(DELL, o.over ? 'You did one.' : 'You did two.', { to: NELL }).say(NELL, 'Islands.', { to: DELL }).say(DELL, 'It’s people.').rest(1.4).say(NELL, 'It’s everybody I went without.');
  s.say(DELL, 'Do you do the ones you waited for?').say(NELL, 'They’d be on the boat.').say(DELL, 'You could do the *time*. On the other side.').rest(1.6).say(NELL, 'Get on with your tapping.').go(NELL, 'ferry.nellAft', { gaze: 'landing.clock' });
  f['b.back'] = true; owe(s.world, { k: 'feel', who: NELL, about: DELL, trust: 8 });
}
/** She swore she wouldn't. Nobody asked him. */
function* radio(s: Scene): Part {
  s.say(DELL, 'You swore. I didn’t.', { to: NELL }).rest(2).go(NELL, 'ferry.radioSide', { gaze: 'landing.clock' }).go(NELL, 'ferry.shelf', { gaze: 'ferry.clock' }).does(NELL, 'give', { at: 'ferry.dellRail' }).see('She doesn’t say anything. She unhooks the radio, and brings it as far as the cord goes, and holds it out through the window, and looks at the clock.');
  const { a } = yield* s.ask('call', [
    { id: 'call', say: 'Take it', on: `p:${NELL}`, how: 'take', weigh: true, aside: 'Somebody tall. One sock.' },
    { id: 'leave', say: 'Shake your head', on: 'ferry.dellRail', how: 'keep', weigh: true, aside: 'He asked her not to.' },
  ], { self: 'leave', knew: ['ari'], touches: ['ari', 'bus', 'train'] });
  if (a === 'leave') { s.say(DELL, 'No. He asked you.', { to: NELL }).rest(1).say(NELL, 'He did.').go(NELL, 'ferry.nellAft', { gaze: 'landing.clock' }); return; }
  s.hear('radioIn', undefined, { at: 'ferry.dellRail' }).say(RUTH, 'Go on.', { via: 'radio' }).say(DELL, 'There’s a boy coming for yours. Tall. One sock.', { via: 'low' }).say(RUTH, 'Who is this?', { via: 'radio' }).say(DELL, 'Nobody. Passenger.').say(RUTH, 'Is that Nell’s boy?', { via: 'radio' });
  s.rest(1).looks(NELL, 'ferry.bell').see('Nell’s looking at the ceiling.').say(DELL, 'I couldn’t say.').say(RUTH, 'Right you are, Passenger.', { via: 'radio' }).hear('radioOut', undefined, { at: 'ferry.dellRail' }).go(NELL, 'ferry.nellAft', { gaze: 'landing.clock' });
  learn(s, 'ari', RUTH); s.world.story.flags['b.passenger'] = true; owe(s.world, { k: 'fact', subject: ARI, what: 'somebodyRangAhead', value: 1, seenBy: [DELL, NELL, RUTH] }); owe(s.world, { k: 'feel', who: NELL, about: DELL, warmth: 10, trust: 6 });
}

// ---------------------------------------------------------------- What the others did
function tokens(w: World, runner: Runner, held: boolean) {
  const to = held ? TOLLY : who('bram'), keep = runner === 'keep'; w.story.choices.runner = runner;
  hand(w, 'token', keep ? to : JO, keep ? 'Kit paid his way.' : 'Kit put it in her hand.'); if (!keep) hand(w, 'token', to, 'Jo paid her way.');
}
function ruth(s: Scene, past: Past, signal: number): Driver {
  const w = s.world, now = { late: told(w, RUTH, 'ferryLate'), ari: told(w, RUTH, 'ari') };
  const driver = s.mind('ruth/gate', RUTH, [{ id: 'leave', say: 'Say 6:20' }, { id: 'hold', say: 'Say 6:23' }], () => ruthDoes(past.told, now, past.gate), { knew: ['three aboard for the 6:31', ...(now.late ? ['ferryLate'] : []), ...(now.ari ? ['ari'] : [])], touches: ['bus', 'train', 'ari'], t: signal }) as Driver;
  if (driver === 'hold') { w.story.flags['evening.ruthWhy'] = past.why; owe(w, { k: 'feel', who: TEO, about: RUTH, strain: past.why === 'say' ? 10 : 22, trust: past.why === 'say' ? -4 : -12 }); }
  return driver;
}
function decided(w: World, c: EveningChoices, n: ReturnType<typeof numbers>) {
  Object.assign(w.story.choices, c); const { record, ...facts } = evening(c, n); void record; w.story.evening = facts; const f = w.story.flags;
  f['evening.stayed'] = facts.stayed[0]; f['evening.crossed'] = facts.crossed; f['evening.boat'] = facts.ride; return facts;
}
type Facts = ReturnType<typeof decided>;

/** On the bus. */
function* caught(s: Scene, e: Facts, sock: boolean): Part {
  const held = e.busLeft > at(numbers(s.world).busReady), early = e.ferryIn <= at(numbers(s.world).busReady);
  s.cut('bus', DELL, 'bus.seat3', { t: e.ferryIn, look: 'bus.mirror', stance: 'sit', on: 'bus' }).put(RUTH, 'bus.driver', { stance: 'drive' }).put(TEO, 'bus.seat2', { stance: 'sit', act: 'eat', at: 'sandwich' }).put(IMOGEN, 'bus.seat0', { stance: 'sit' }).put(CASS, 'bus.seat5', { stance: 'sit' }).thing('sandwich', `p:${TEO}`, 'halves').thing('case', `p:${CASS}`).thing('timetable', 'me', 'pocket');
  const late = [[MAGS, 4], [OSRIC, 6], [LOTTIE, 7], [EMMETT, 8], [PRIYA, 9]] as const; late.forEach(([p], i) => s.put(p, CLUMP[i], { stance: 'stand' })); for (const [p, m] of late) s.go(p, 'bus.seat' + m, { stance: 'sit', meanwhile: true }).rest(.5);
  s.thing('tuba', `p:${OSRIC}`).say(EMMETT, 'Thank you. Thank you. Thank you.', { to: RUTH }).say(RUTH, 'It’s a bus, Emmett.'); if (!held) s.think('Ten to the station, and five to walk it. That’s ages.');
  if (held && e.ari) {
    if (early) s.until(at(20)).see('6:20 comes, and it goes, and the bus doesn’t. Nobody says anything. The man in front of you starts wrapping up half a sandwich.');
    s.put(ARI, 'rise.step', {}).until(at(22)).go(ARI, 'bus.step', { gait: 'run', meanwhile: true }).hear('stepRun', 'Boot, sock, boot, sock, across the square.', { at: `p:${ARI}`, beats: [0, 40, 74, 114, 148], gain: .8 }).say(ARI, 'Is this the— am I—').say(RUTH, 'Get on, Ari.').say(ARI, 'Did my mother call you?').rest(.8);
    if (told(s.world, RUTH, 'ari') && !s.world.story.flags['b.passenger']) { s.say(RUTH, 'Does your mother look like a woman who calls people?'); learn(s, 'rangAhead', ARI); }
    else { s.say(RUTH, 'No.'); if (s.world.story.flags['b.passenger']) s.me({ look: 'bus.mirror' }).see('In the mirror, Ruth’s looking at you. Then she’s looking at the road.'); else s.say(RUTH, 'Should she have?'); }
    s.go(ARI, 'bus.seat1', { stance: 'sit' });
    if (sock) {
      const { a } = yield* s.ask('sock', [
        { id: 'tell', say: 'Tell him where the other one is', on: `p:${ARI}`, how: 'talk' },
        { id: 'quiet', say: 'Look out of the window', on: 'bus.ahead', how: 'look' },
      ], { self: 'quiet' });
      if (a === 'tell') { s.say(DELL, 'It’s on the boat.', { to: ARI }).say(ARI, 'What is?').say(DELL, 'Your sock.').rest(1.6).say(ARI, 'She *said* she wouldn’t.').say(DELL, 'She didn’t. She just looks at it.'); learn(s, 'rangAhead', ARI); s.world.story.flags['b.sock'] = 'told'; }
      else s.me({ look: 'bus.ahead' }).see('He’s got his foot tucked up behind the other one, so that nobody’ll see. Everybody’s seen.');
    }
  }
  s.until(e.busLeft).ride('bus', e.busLeft, e.stationAt, 'road').hear('airbrake', undefined, { at: 'bus.brake' }).rest(1).hear('drumRim', undefined, { at: 'bus.seat3', beats: [...TAP], gain: .5 }).fade('black', 1.6);
}
/** Three minutes behind one. */
function* missed(s: Scene, now: Goes): Part {
  s.cut('landing', DELL, 'landing.kerb', { t: s.t + 1, look: 'shelter.sign' }); for (const [p, m] of [[EMMETT, 'kerb.c2'], [MAGS, 'shelter.stand'], [OSRIC, 'square.c2'], [LOTTIE, 'square.bench'], [PRIYA, 'shelter.sit0']] as const) s.put(p, m, m === 'square.bench' || m === 'shelter.sit0' ? { stance: 'sit' } : {}); s.thing('tuba', `p:${OSRIC}`);
  s.see('There’s a warm patch where the bus was.').say(EMMETT, 'Well. Who’s for a walk?');
  if (now.offered) s.looks(LOTTIE, 'me').say(LOTTIE, 'He’s been on since five this morning.', { to: DELL }).say(DELL, 'Tell him it was me.', { to: LOTTIE }).say(LOTTIE, 'I was going to.');
  else s.say(LOTTIE, 'Three minutes.').rest(.8).say(MAGS, 'Has anybody got a fork?');
  s.world.story.flags['b.missed'] = true; if (now.offered) owe(s.world, { k: 'feel', who: LOTTIE, about: DELL, strain: 14, trust: -6 });
  const { a } = yield* s.ask('walk', [
    { id: 'go', say: 'Start walking', on: 'rise.foot', how: 'walk', walk: true, aside: 'They might leave you the last song.' },
    { id: 'back', say: 'Look at the boat', on: 'ferry', how: 'look' },
  ], { self: 'go' });
  if (a === 'back') s.put(NELL, 'ferry.nell', { gaze: 'me' }).me({ look: `p:${NELL}` }).see('She’s got both hands on the wheel. The boat isn’t going anywhere.').rest(1.4);
  s.hear('drumRim', undefined, { at: 'me.hands', beats: [...TAP], gain: .4 }).fade('black', 1.6);
}

/** There were three seats' worth of people and one of them could stand up. */
function* stays(s: Scene, past: Past, now: Goes, beats: number[], leaves: number, lands: number): Part {
  const w = s.world, story = w.story, n = numbers(w);
  s.me({ look: `p:${TOLLY}` }).say(DELL, 'Tolly. Give them mine.', { to: TOLLY }).say(TOLLY, 'You’ve *paid*.', { to: DELL }).say(DELL, 'So that’s one paid.').rest(1).does(TOLLY, 'watch').see('Tolly looks at the token, and at you, and at the two of them. He’s doing it on his fingers.').rest(1).say(TOLLY, 'That works.').hear('token', undefined, { at: `p:${TOLLY}` }).thing('token', `p:${TOLLY}`, 'palm');
  s.me({ mark: 'pier.head', look: `p:${JO}` }).say(JO, 'It’s Friday. You play Fridays.', { to: DELL }).say(DELL, 'There’s a machine.', { to: JO }).say(KIT, 'Somebody’s got to sit up with the resin.', { to: DELL }).say(DELL, 'Is it hard?', { to: KIT }).say(KIT, 'There’s a lamp. You look at it at eight, and ten, and two. If it goes blue, you move it.').say(DELL, 'And if it doesn’t go blue?').say(KIT, 'Then you’ve had a nice evening.');
  s.go(KIT, 'ferry.dell', { stance: 'sit', gaze: 'me' }).go(JO, 'ferry.next', { stance: 'sit', gaze: 'me' }).thing('token', `p:${TOLLY}`, 'pocket').put(TOLLY, 'ferry.tolly', {}).does(TOLLY, 'haul', { at: 'ferry.line' }).say(TOLLY, 'Casting off.').ride('ferry', leaves, lands, 'west').hear('splash', undefined, { at: 'ferry.mooring', gain: .7 });
  s.go(NELL, 'ferry.sill', { gaze: 'me' }).me({ look: `p:${NELL}` }).say(NELL, 'What time are you on?', { via: 'far', to: DELL }).say(DELL, 'Seven!', { to: NELL }).say(NELL, 'I’ll leave the window open.', { via: 'far' });
  story.choices.runner = 'keep'; hand(w, 'token', TOLLY, 'It did for two of them. Somebody had already paid, and got off.');
  const { p } = yield* s.ask('rap', [{ id: 'rap', say: 'Rap on the rail for them to go', on: 'pier.rail', how: 'knock', play: 'knock', with: { lead: beats } }], { self: 'rap' }), mine = strikes(p, beats);
  s.rest(1).hear('wrenchRail', `Out on the water, with a wrench, somebody does it back. ${spoken(mine)}.`, { at: 'ferry.stern', beats: [...mine], gain: .5 });

  s.until(at(18)); const gate = ruth(s, past, at(18)); decided(w, { pilot: 'wait', runner: 'keep', driver: gate, seat: 'give' }, n);
  for (const p of [KIT, JO]) owe(w, { k: 'feel', who: p, about: DELL, warmth: 20, trust: 14 }); owe(w, { k: 'feel', who: NELL, about: DELL, warmth: 12, trust: 8 }); owe(w, { k: 'fact', subject: DELL, what: 'gave up his seat', value: 1, seenBy: [NELL, TOLLY, KIT, JO, MAGS] }); void now;
  s.until(lands).me({ mark: 'pier.head', look: 'landing.clock' }).see('You watch her lamp go in under all the other lamps, and after that you can’t tell which one it is.');
  s.until(at(n.due)).hear('pianoNote', 'From over there, one note on a piano.', { at: 'hall.piano', gain: .35 }).think('That’ll be Jo’s robot. That’s a B flat.').rest(1).me({ look: 'wren.outside' }).see('There’s a light on in the window over the bait shop. It doesn’t go out.');
  s.until(at(58)).see('The boat’s gone, and the gulls have gone. It’s just you and a pier.').until(at(60)).think('Seven. That’s me.');
  const r = yield* s.ask('seven', [
    { id: 'play', say: 'Play', on: 'pier.rail', how: 'drum', play: 'drum', with: { kit: 'crate' } },
    { id: 'not', say: 'Put your hands in your pockets', on: 'me.pocket', how: 'keep' },
  ], { self: 'play' });
  if (r.a === 'play') { story.arg.seven = strikes(r.p, TAP); s.rest(1.2).see('It goes out over the water. You leave a space for somebody.').rest(2.4); }
  else s.see('They go on doing it in there.').rest(1.6);
  s.fade('black', 2); story.next = 'wren';
}
