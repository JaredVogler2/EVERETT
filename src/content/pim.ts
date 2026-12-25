// Pim Roe. She hates talking in front of people and she has to ask a whole town
// for something. Three days: a letter with an empty box in it, a day spent
// collecting promises, and ten past six again.
import type { Pid } from '../core/cast.ts';
import { at, clockText } from '../core/clock.ts';
import { pick } from '../core/dice.ts';
import { DELL, HOLLIS, JO, KIT, NELL, PIM, TOLLY } from '../core/evening.ts';
import { KNOCK, spoken, strikes } from '../core/rhythm.ts';
import type { Act, Part, Scene, Script } from '../core/scene.ts';
import { hand, type World } from '../core/world.ts';
import { trade, worksOpen } from './dell.ts';
import { linger, lived } from './gus.ts';
import { runner } from './runner.ts';
import { learn, say, told, who } from './tell.ts';

const PRIYA = who('priya'), HARLAN = who('harlan'), NESSA = who('nessa'), LOTTIE = who('lottie'), CORVIN = who('corvin'), FINCH = who('finch'), TAM = who('tam'), WREN = who('wren'), EMELINE = who('emeline'), WALT = who('walt'), THEA = who('thea'), JUNE = who('june');
export const LETTER20 = at(20, 64), MEETING = at(24, 101), AGAIN = at(34, 287);
const g = (w: World, k: string) => w.story.flags['g.' + k], d = (w: World, k: string) => w.story.flags['d.' + k], p = (w: World, k: string) => w.story.flags['p.' + k];
const put = (s: Scene, k: string, v: number | string | boolean = true) => { s.world.story.flags['p.' + k] = v; };
const here = (w: World, id: Pid): boolean => { const v = w.town.person(id); return !!v && v.died === undefined && v.left === undefined; };
/** The way she has of asking. It is not hers. She got it from a boat. */
const ours = (w: World) => w.story.bell.length ? w.story.bell : [...KNOCK];
const open = (w: World) => worksOpen(w) && w.town.census().worksOpen;
const SEVEN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// ================================================================ The box in the letter
export const pim1: Script = function* (s) {
  const w = s.world, story = w.story, ear = g(w, 'tuner') === 'pim', e = story.evening;
  yield* s.live(at(17, 90)); w.town.tell({ k: 'retire', who: NELL }); w.town.tell({ k: 'hire', who: PIM, firm: 'crossing', role: 'pilot', spot: 'wheelhouse', start: 375, end: 1190, wage: 310_000 });
  yield* s.live(LETTER20 + 17 * 60 + 58); lived(s, PIM);
  s.moor('ferry', 'west').cut('ferry', PIM, 'ferry.nell', { t: LETTER20 + 18 * 60, look: 'ferry.cord', on: 'ferry', stance: 'helm', title: 'Friday', sub: 'Five winters on', weather: 'rain' });
  s.put(NELL, 'ferry.beside', { stance: 'perch', act: 'fold', gaze: 'ferry.ahead' }).put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' }).thing('flask', 'ferry.chart');
  s.see('The wheelhouse of the Soonest, in the rain. Your hand’s on the bell cord. There’s somebody else’s flask on your chart.');
  s.say(NELL, 'I’m not saying anything.', { to: PIM }).say(PIM, 'You’re breathing.').say(NELL, 'I’m allowed to *breathe*.').rest(.6).say(NELL, 'You’re a foot to the left.').say(PIM, 'We’re tied up, Nell.');
  if (ear) {
    s.hear('soft', undefined, { at: 'ferry.deck' }).think('It’s wobbling.');
    const { a } = yield* s.ask('engine', [{ id: 'hand', say: 'Put your hand flat on the engine cover', on: 'ferry.deck', how: 'listen' }, { id: 'leave', say: 'It’s probably the rain', on: 'ferry.ahead', how: 'look' }], { self: 'hand' });
    if (a === 'hand') { s.me({ act: 'listen', at: 'ferry.deck' }).see('Under your palm there are two notes where there ought to be one. They go in and out of each other, slowly.').say(PIM, 'That’s a bearing.').say(NELL, 'It’s always done that.').say(PIM, 'It’s never done that.').rest(1).say(NELL, 'How long?').say(PIM, 'Four years. If I’m nice to it.'); learn(s, 'bearing'); }
    else s.say(NELL, 'What?', { to: PIM }).say(PIM, 'Nothing.');
  } else s.say(NELL, 'She’s got a cough.', { to: PIM }).say(PIM, 'Has she?').say(NELL, 'She’s always had a cough.');
  s.until(LETTER20 + 18 * 60 + 4).put(PRIYA, 'ferry.steps', { gaze: `p:${PIM}` }).hear('step', undefined, { at: 'ferry.steps', beats: [0, 40, 80] }).say(PRIYA, 'I used to sit just down there.', { to: NELL }).say(NELL, 'You used to write things down.').say(PRIYA, 'I’m afraid I still do.');
  s.thing('letter', `p:${PRIYA}`).say(PRIYA, 'It’s the crossing review. They’ve got money for one thing.', { to: PIM }).say(PIM, 'Which thing?').say(PRIYA, 'That’s what the letter asks.');
  s.thing('letter', 'ferry.chart', 'box').see('A letter from the county. CROSSING REVIEW. At the bottom there’s a box, and there’s nothing in the box.');
  s.say(PRIYA, 'One way over the Cut, made to last. Or it goes on the clinic roof, and there’s a bus round by the rail bridge.').say(PIM, 'By when?').say(PRIYA, 'They’d like it settled in four years.').say(NELL, 'That’s quick, for the county.');
  s.say(PRIYA, 'I’ve counted everybody you’ve carried.', { to: PIM }).say(PIM, 'What did it come to?').say(PRIYA, 'Not enough.').rest(1).say(PRIYA, 'I can’t count the ones you didn’t. Nobody writes those down.').looks(NELL, 'ferry.chart').see('Nell looks at the chart, and then very quickly at nothing.');
  const seen = new Set<string>();
  while (s.t < LETTER20 + 18 * 60 + 10) {
    const { a, p: ring } = yield* s.ask('ten', ([
      { id: 'chart', say: 'Look where Nell looked', on: 'ferry.chart', how: 'look', cost: 2 },
      { id: 'nell', say: 'Ask Nell if she misses it', on: `p:${NELL}`, how: 'talk', cost: 2 },
      { id: 'bell', say: 'Ring off', on: 'ferry.cord', how: 'pull', play: 'bell', cost: Math.max(0, LETTER20 + 18 * 60 + 10 - s.t), aside: 'It’s your bell now.' },
    ] as Act[]).filter(x => !seen.has(x.id)), { self: 'bell' });
    seen.add(a);
    if (a === 'chart') { s.see('Down the margin, in pencil, in fives, there are hundreds of little marks. They stop three years ago.').say(PIM, 'What are those?', { to: NELL }).say(NELL, 'Crabs.').say(PIM, 'They’re in *fives*.').say(NELL, 'They come in fives.'); learn(s, 'tally'); }
    else if (a === 'nell') s.say(NELL, 'I miss knowing where I’m meant to be at ten past six.', { to: PIM }).say(PIM, 'You’re here at ten past six.').say(NELL, 'Well, I’ve got to be *somewhere*.');
    else { story.arg.pimBell = strikes(ring, ours(w)); s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: story.arg.pimBell as number[] }); break; }
  }
  s.ride('ferry', LETTER20 + 18 * 60 + 10, LETTER20 + 18 * 60 + 19, 'west').hear('splash', undefined, { at: 'ferry.mooring', gain: .6 }).until(LETTER20 + 18 * 60 + 14).say(NELL, 'Foot to the left.', { to: PIM }).say(PIM, 'There isn’t anything to the left.').say(NELL, 'There’s a *view*.');

  // Eight minutes to midnight. Somebody is on the wrong side.
  s.moor('ferry', 'east').cut('hall', PIM, 'hall.sill', { t: LETTER20 + 23 * 60 + 52, look: 'hall.out', stance: 'sit', weather: 'fair' }).set('hall', { use: 'dark' }).thing('notebook', 'me');
  s.see('The hall with the lights off. You’ve got the room behind the stage, and the window sill. It’s stopped raining. The last launch went at half past ten.');
  s.hear('knock', `From the other side of the water, late and small. ${spoken(ours(w))}.`, { at: 'pier.post', beats: ours(w), gain: .3 }).think('That’s the post.').see('Last summer you screwed a brass knocker to the last post on the yard pier. It was for the children.');
  const { a: got } = yield* s.ask('post', [{ id: 'row', say: 'Get your boots', on: 'hall.door', how: 'walk' }, { id: 'again', say: 'See if they do it again', on: 'hall.sill', how: 'wait', cost: 3 }], { self: 'row' });
  if (got === 'again') { s.rest(2).hear('knock', 'Slower. Whoever it is doesn’t really think there’s anybody.', { at: 'pier.post', beats: ours(w).map(x => Math.round(x * 1.4)), gain: .28 }); yield* s.ask('boots', [{ id: 'row', say: 'Get your boots', on: 'hall.door', how: 'walk' }], { self: 'row' }); }
  const off = s.t + 6; s.ride('rowboat', off, off + 14, 'east').cut('row', PIM, 'row.oars', { t: off, look: 'row.stern', stance: 'sit', on: 'rowboat', weather: 'fair' }).thing('lantern', 'row.lamp', 'lit');
  s.see('A quarter of a mile, and no moon. There’s a lantern by your boots. You row with your back to where you’re going, so all you’ve got to look at is the lights you’ve left.');
  yield* s.ask('row', [{ id: 'row', say: 'Row', on: 'me.hands', how: 'pull', play: 'steer', with: { oars: 1 }, cost: 14 }], { self: 'row' });
  s.moor('rowboat', 'west').cut('pier', PIM, 'pier.boat', { look: 'pier.post', weather: 'fair' }).put(KIT, 'pier.end', { act: 'hold', at: 'pier.post', gaze: `p:${PIM}` });
  s.see('Kit Hallow’s on the end of the pier with his collar up. He’s still holding the knocker, as if he’s been caught with it.').say(KIT, 'I didn’t think anybody’d *come*.', { to: PIM }).say(PIM, 'Then what did you knock for?').say(KIT, 'It had a knocker on it.');
  s.say(KIT, open(w) ? 'We had a float to skin. I looked up and it was twenty-five to.' : g(w, 'bay') === 'sell' ? 'I was rehanging Corvin’s doors. I looked up and it was twenty-five to.' : 'I went to lock up. I got to looking at things.');
  const back = s.t + 1; s.ride('rowboat', back, back + 16, 'west').cut('row', PIM, 'row.oars', { t: back, look: 'row.stern', stance: 'sit', on: 'rowboat', weather: 'fair' }).thing('lantern', 'row.lamp', 'lit').put(KIT, 'row.stern', { stance: 'sit', gaze: `p:${PIM}` });
  const { a: talk } = yield* s.ask('kit', [
    { id: 'first', say: 'Ask if it’s happened to him before', on: `p:${KIT}`, how: 'talk', cost: 8 },
    { id: 'bird', say: 'Ask what’s ticking', on: 'row.pocket', how: 'listen', cost: 8 },
    { id: 'quiet', say: 'Just row', on: 'row.oars', how: 'pull', cost: 8 },
  ], { self: 'first' });
  put(s, 'boatTalk', talk);
  if (talk === 'first') {
    if (e?.late) s.say(KIT, 'Once, nearly. There were two of us running and one token, and Nell Tarrant held the boat.', { to: PIM }).say(PIM, 'What did she get for it?').say(KIT, 'Four minutes late. I never went and thanked her. I thought she knew.');
    else if (e?.crossed === KIT) s.say(KIT, 'Twenty years ago. There were two of us and one token. Jo made me take it.', { to: PIM }).say(PIM, 'What happened to her?').say(KIT, 'She slept across three chairs. She says she had a lovely time.').rest(1).say(KIT, 'She says it every year.');
    else s.say(KIT, 'Twenty years ago. There were two of us and one token. I gave it to Jo.', { to: PIM }).say(PIM, 'What did you do?').say(KIT, 'I made a book out of my own hands. On the office copier.').say(PIM, 'Was it any good?').say(KIT, 'It’s the best thing I’ve ever made.');
  } else if (talk === 'bird') s.thing('heron', `p:${KIT}`).hear('peck', undefined, { at: `p:${KIT}`, beats: [...KNOCK] }).see('He gets it out of his shirt pocket. A little red wind-up heron. It pecks twice, hangs there, and pecks again.').say(KIT, 'That’s number forty-one. It’s never worked.', { to: PIM }).say(PIM, 'It looks as if it’s working.').say(KIT, 'It’s meant to do *four*.');
  else s.see('He puts his hand over the side to see how cold it is, and leaves it there.').rest(3);
  s.say(KIT, 'What happens when you’re asleep?', { to: PIM }).say(PIM, 'I’m not a good sleeper.').say(KIT, 'Say you were.').say(PIM, 'Then somebody else’d come.').say(KIT, 'Who?').rest(1.4).see('You both look at the town. It’s got about nine lights on.').say(KIT, 'I’d do a night.').see('He says it the way you’d hold a door.');
  put(s, 'kit'); w.town.tell({ k: 'feel', who: KIT, about: PIM, trust: 16, warmth: 14 }); w.town.tell({ k: 'evidence', crossing: 'left behind', n: 1, by: PIM });

  // One in the morning, with a pencil.
  s.moor('rowboat', 'east').cut('landing', PIM, 'rail.4', { t: Math.max(s.t + 14, LETTER20 + 1440 + 40), look: 'rail.letter', weather: 'fair' }).thing('letter', 'rail.letter', 'box').see('One lamp still lit on the rail. It’s enough to write by.');
  const { a: plan } = yield* s.ask('plan', [
    { id: 'knock', say: 'A BOAT THAT COMES WHEN YOU KNOCK', on: 'rail.letter', how: 'write', weigh: true, aside: 'Somebody has to be awake. Every night, for ever.' },
    { id: 'bridge', say: 'A BRIDGE', on: 'rail.letter', how: 'write', weigh: true, aside: open(w) ? 'You can’t land a plane under a bridge. And nobody’d need a pilot.' : 'Nobody’d need a pilot.' },
    { id: 'keep', say: 'THE SOONEST, AND TWO MORE SAILINGS', on: 'rail.letter', how: 'write', weigh: true, aside: told(w, PIM, 'bearing') ? 'She’s got four years in her. If you’re nice to her.' : 'She’s older than you are.' },
  ], { self: 'knock', knew: ['the county has money for one thing', 'somebody knocked'], touches: ['ferry', 'works', 'home'] });
  put(s, 'plan', plan); s.me({ act: 'write', at: 'rail.letter' }).hear('pencil', undefined, { at: 'rail.letter' }).think('Now I’ve got to stand up and say it.');
  yield* linger(s, 'Four springs go by', [
    { id: 'post', say: 'Knock on the post on this side', on: 'rail.post', how: 'walk', walk: true, cost: 2 }, { id: 'say', say: 'Practice saying it', on: 'landing.water', how: 'talk', cost: 2 },
  ], x => { if (x === 'post') s.me({ mark: 'landing.head', look: 'rail.post' }).me({ act: 'knock', at: 'rail.post' }).hear('knock', undefined, { at: 'rail.post', beats: ours(w) }).rest(1.4).hear('knock', 'It goes out over the water and doesn’t come back.', { at: 'pier.post', beats: ours(w), gain: .12 }).me({ mark: 'rail.4', look: 'landing.water' }); else s.say(PIM, 'Good evening. My name is—').rest(1.2).hear('heronCall', 'A heron says something short.', { at: 'landing.water' }).say(PIM, 'All right.'); }, undefined, { say: 'Go to bed', on: 'hall.door' });
  s.fade('black', 2); story.next = 'pim2';
};

// ================================================================ Seven hooks
type Yes = Pid;
export const pim2: Script = function* (s) {
  const w = s.world, story = w.story, plan = String(p(w, 'plan')), start = MEETING + 7 * 60 + 40, call = plan === 'knock';
  yield* s.live(start); lived(s, PIM);
  const yes = new Set<Yes>(p(w, 'kit') && here(w, KIT) ? [KIT] : []), terms = new Set<string>(), been = new Set<string>();
  let shown = -1; const lamps = () => { s.set('lanternRail', { hooks: 7, lit: yes.size, year: 24 }); [...yes].slice(0, 7).forEach((x, i) => s.thing('lamp' + i, `rail.${i + 1}`, 'lit')); if (shown >= 0 && shown !== yes.size) s.see(yes.size ? `On the rail: ${[...yes].map(x => s.name(x).toUpperCase()).join(', ')}.` : 'There’s nothing on the rail.'); shown = yes.size; };
  s.moor('ferry', 'east').cut('landing', PIM, 'rail.4', { t: start, look: 'rail.2', title: 'Friday', sub: 'Four springs on', weather: 'fair' });
  s.see(call ? `Seven hooks on the lantern rail, and seven bits of tape. ${SEVEN.map(x => x.slice(0, 3).toUpperCase()).join(', ')}. ${yes.size ? 'There’s one lamp up. It says KIT, on the FRI.' : 'There aren’t any lamps.'}` : `Seven hooks on the lantern rail. You’ve said you won’t go into that hall with fewer than four lamps up. ${yes.size ? 'There’s one. It says KIT.' : 'There aren’t any.'}`); lamps();
  s.put(TAM, 'rail.6', { gaze: `p:${PIM}` }).say(TAM, 'It’s tonight, isn’t it.', { to: PIM }).say(PIM, 'Twenty-five past six.').say(TAM, 'Are you going to be sick?').say(PIM, 'Probably.');
  if (!told(w, PIM, 'bearing')) {
    s.out(TAM).ride('ferry', start + 20, start + 90, 'east').cut('ferry', PIM, 'ferry.nell', { t: start + 26, look: 'ferry.ahead', on: 'ferry', stance: 'helm' }).put(PRIYA, 'ferry.seat6', { stance: 'sit', act: 'write' });
    s.hear('soft', 'The engine stops. It doesn’t cough or anything. It just stops.', { at: 'ferry.deck' }).see('You go by the spit sideways, quite slowly, with fourteen people looking at you.').say(PRIYA, 'Does it often do that?', { to: PIM }).say(PIM, 'It’s never done that.');
    if ((yield* s.ask('drift', [{ id: 'oar', say: 'Get the big oar', on: 'ferry.steps', how: 'walk' }, { id: 'wait', say: 'Wait for the tide to do it', on: 'ferry.ahead', how: 'wait' }], { self: 'oar' })).a === 'oar') { s.me({ mark: 'ferry.stern', look: 'ferry.shore' }); yield* s.ask('scull', [{ id: 'scull', say: 'Pull', on: 'me.hands', how: 'pull', play: 'steer', with: { oars: 1 } }], { self: 'scull' }); s.me({ mark: 'ferry.nell', stance: 'helm', look: `p:${PRIYA}` }); }
    s.until(MEETING + 9 * 60 + 30).say(PRIYA, 'I’ll have to put that in.', { to: PIM }).say(PIM, 'I know.'); put(s, 'broke'); w.town.tell({ k: 'evidence', crossing: 'late', n: 14, by: PRIYA });
  }

  while (s.t < MEETING + 16 * 60 + 30) {
    const h = s.t - MEETING, acts: Act[] = []; const visit = (id: string, say_: string, on: string, ok: boolean, aside?: string, off?: string) => { if (!been.has(id) && ok) acts.push({ id, say: say_, on, how: 'walk', walk: true, cost: 95, ...(aside ? { aside } : {}), ...(off ? { off } : {}) }); };
    s.moor('ferry', 'east').cut('landing', PIM, 'rail.4', { look: 'square.c2', keep: false, weather: 'fair' }); lamps();
    visit('dad', 'Go and hold something for your father', 'landing.tables', here(w, HARLAN) && h < 13 * 60, 'Eleven families put pots in the Cut.');
    visit('night', 'Catch Lottie coming off nights', 'shelter.bench', here(w, LOTTIE) && h < 10 * 60 + 30, 'She’s the one it’s for.');
    visit('works', open(w) ? 'Go over to the works' : 'Go over to the yard', 'ferry.gang', true, call ? 'Somebody has to be able to build it.' : plan === 'bridge' ? 'They’ll hate it.' : 'Half your passengers work there.');
    visit('nell', 'Ask Nell about her crabs', 'rise.foot', here(w, NELL), told(w, PIM, 'tally') ? 'Hundreds of little marks, in fives.' : 'She knows something about that chart.');
    visit('astley', 'See what Corvin Astley wants', 'square.bench', here(w, CORVIN), 'He could pay for all of it.');
    visit('hall', 'See who’s putting the chairs out', 'hall.door', here(w, FINCH) || here(w, WREN));
    const { a } = yield* s.ask('round', [...acts, { id: 'cards', say: 'Write it on cards', on: 'rail.letter', how: 'write', aside: `It’s ${clockText(s.t).replace(/ [ap]m$/, '')}. They start at twenty-five past six.` }], { self: () => ['works', 'dad', 'night', 'hall', 'nell'].find(x => acts.some(y => y.id === x)) ?? 'cards', knew: [...yes].map(x => s.name(x)) });
    if (a === 'cards') break; been.add(a);
    if (a === 'dad') yield* father(s, plan, yes, terms); else if (a === 'night') yield* lottie(s, plan, yes, terms); else if (a === 'works') yield* yard(s, plan, yes, terms); else if (a === 'nell') yield* crabs(s, yes, terms); else if (a === 'astley') yield* astley(s, plan, yes, terms); else yield* chairs(s, plan, yes, terms);
  }

  // Twenty past five. Somebody has come to take theirs down.
  s.cut('landing', PIM, 'rail.4', { t: MEETING + 17 * 60 + 20, look: 'rail.2', weather: 'fair' }); lamps();
  const torn = terms.has('south') && terms.has('steps'), out: Pid | undefined = torn ? HARLAN : [...yes].filter(x => x !== KIT).at(-1) ?? [...yes][0];
  if (torn) {
    s.put(HARLAN, 'rail.3', { gaze: 'rail.2' }).see('Your father’s got his hand on his own lamp.').say(HARLAN, 'You told Corvin Astley it’d stop at his steps.', { to: PIM }).say(PIM, 'Yes.').say(HARLAN, 'That’s north. You told me south.').rest(1);
    const { a } = yield* s.ask('torn', [
      { id: 'dad', say: 'Keep what you told your father', on: `p:${HARLAN}`, how: 'talk', weigh: true, aside: 'Corvin’s the one with the money.' },
      { id: 'astley', say: 'Keep what you told Corvin', on: 'square.bench', how: 'signal', weigh: true, aside: 'Eleven families.' },
      { id: 'sorry', say: 'Tell them both you got it wrong', on: 'rail.2', how: 'put', weigh: true, aside: 'You’d lose the two of them.' },
    ], { self: 'dad', touches: ['coalition', 'trust'] });
    put(s, 'torn', a);
    if (a === 'dad') { yes.delete(CORVIN); terms.delete('steps'); s.say(PIM, 'South. I’ll go and tell him.').say(HARLAN, 'He’ll be all right. He’s got steps.'); }
    else if (a === 'astley') { yes.delete(HARLAN); terms.delete('south'); s.say(PIM, 'It’s the money, Dad.').rest(1).see('He unhooks his lamp and blows it out. He doesn’t slam it or anything. He just takes it home.').thing('lamp1', `p:${HARLAN}`, 'out'); w.town.tell({ k: 'feel', who: HARLAN, about: PIM, trust: -18, strain: 20 }); }
    else { yes.delete(HARLAN); yes.delete(CORVIN); terms.delete('south'); terms.delete('steps'); s.say(PIM, 'I told you both what you wanted. I’m sorry.').say(HARLAN, 'Well. That’s the first sensible thing anybody’s said about it.').see('He takes his lamp down, and looks at it, and lights it again, and stands there holding it.'); put(s, 'sorry'); }
  } else if (out !== undefined && yes.size > 1) {
    const n = s.name(out), why = excuse(w, out); s.put(out, 'rail.3', { gaze: 'rail.2' }).see(`${n}’s standing by the rail with a hand on a lamp. It’s the one that says ${n.toUpperCase()}.`).say(out, why, { to: PIM });
    const { a } = yield* s.ask('back', [
      { id: 'let', say: 'Take it down and give it back', on: 'rail.2', how: 'give', weigh: true, aside: `That’d be ${say(yes.size - 1)}.` },
      { id: 'hold', say: '“You said you would.”', on: `p:${out}`, how: 'hold', weigh: true, aside: `You’ve got ${say(yes.size)}. You said it wouldn’t be fewer than four.` },
    ], { self: 'let', touches: ['coalition', 'trust'] });
    put(s, 'back', a); put(s, 'backWho', out);
    if (a === 'let') { yes.delete(out); s.say(PIM, 'It’s all right. Nobody’s going to read it out.').say(out, 'You could keep the lamp.').say(PIM, 'It’s your lamp.'); w.town.tell({ k: 'feel', who: out, about: PIM, trust: 14, warmth: 12, strain: -10 }); }
    else { s.say(PIM, 'You said you would.').rest(1).say(out, 'I did say that.').see('The lamp stays up. Nobody looks at it.'); w.town.tell({ k: 'feel', who: out, about: PIM, trust: -8, strain: 22 }); }
  }
  lamps(); put(s, 'lamps', yes.size); put(s, 'terms', [...terms].join(' ')); put(s, 'yes', [...yes].join(' '));
  yield* meeting(s, plan, yes, terms);
};

/** Why somebody who said yes has to say no. Something true, if the town has anything. */
function excuse(w: World, id: Pid): string {
  const v = w.town.person(id), kin = v?.ties.find(t => (t.kind === 'parent' || t.kind === 'partner' || t.kind === 'child') && (w.town.person(t.to)?.health ?? 100) < 45 && w.town.person(t.to)?.died === undefined);
  if (kin) return `It’s ${w.town.person(kin.to)!.first}. ${{ she: 'She’s', he: 'He’s', they: 'They’re' }[w.town.person(kin.to)!.pron]} not well. I can’t be out of the house at night.`;
  if (v?.job && v.job.end > 1200) return 'They’ve put me on lates. I only found out at lunch.';
  if (v && v.short > 0) return 'I’ve taken another job. I’m sorry. It was the rent.';
  return 'I said yes because you asked me. I’ve been trying to think of another reason and I can’t.';
}
const agree = (s: Scene, yes: Set<Yes>, id: Pid, line?: string) => { yes.add(id); if (line) s.say(id, line, { to: PIM }); s.see(`${s.name(id)}’s lamp. You carry it back down to the rail.`); s.world.town.tell({ k: 'promise', from: id, to: PIM, what: 'a lamp on the rail', due: s.t + 60 * 1440 }); };

function* father(s: Scene, plan: string, yes: Set<Yes>, terms: Set<string>): Part {
  s.me({ mark: 'landing.tables', look: `p:${HARLAN}` }).put(HARLAN, 'landing.crabber', { act: 'pull', at: 'landing.pots' }).say(HARLAN, 'You’re going to ask me something.', { to: PIM }).say(PIM, 'I’m going to ask you something.').say(HARLAN, 'Hold this.').see('It’s a rope. The other end of it’s in the river, and it’s heavy, and some of it’s alive.');
  if (plan === 'bridge') {
    s.say(PIM, 'If there was a bridge.').say(HARLAN, 'A truck at my tables. Every morning. I wouldn’t have to be nice to a bus.').rest(.6).say(HARLAN, 'It’d want to be high. I’m not ducking.');
    const { a } = yield* s.ask('dad', [{ id: 'high', say: '“It’ll be high.”', on: `p:${HARLAN}`, how: 'give', weigh: true, aside: 'High costs more.' }, { id: 'duck', say: '“You’ll have to duck.”', on: `p:${HARLAN}`, how: 'talk', weigh: true }], { self: 'high', touches: ['coalition'] });
    if (a === 'high') { terms.add('high'); agree(s, yes, HARLAN, 'Then I’m for it. Pull.'); } else { s.say(HARLAN, 'I’m sixty-three. I’ve done my ducking.').say(PIM, 'Dad.').say(HARLAN, 'Pull.'); }
  } else if (plan === 'knock') {
    s.say(PIM, 'If there was a boat at night.').say(HARLAN, 'It’d go through my lines.').say(PIM, 'It wouldn’t mean to.').say(HARLAN, 'They never *mean* to.');
    const { a } = yield* s.ask('dad', [
      { id: 'south', say: '“We’ll keep south of the spit.”', on: 'landing.water', how: 'signal', weigh: true, aside: 'It’s three minutes longer. Every time.' },
      { id: 'light', say: '“I’ll put lights on your pots.”', on: 'landing.pots', how: 'light', weigh: true, aside: 'He’s got a hundred and sixty pots.' },
      { id: 'no', say: 'Just hold the rope', on: `p:${HARLAN}`, how: 'hold', weigh: true },
    ], { self: 'south', touches: ['coalition'] });
    if (a === 'south') { terms.add('south'); agree(s, yes, HARLAN, 'South of the spit. Then I’ll do you a Sunday. I’m up at four as it is.'); }
    else if (a === 'light') { terms.add('light'); s.say(HARLAN, 'You’ll do it yourself?').say(PIM, 'I’ll do it now.').pass(95).see('It takes the two of you most of a morning. From the pier it looks as if somebody’s dropped a street in the river.'); agree(s, yes, HARLAN, 'That’s pretty, that is. I’ll do you a Sunday.'); }
    else s.say(HARLAN, 'Are you eating?', { to: PIM }).say(PIM, 'I’m *eating*, Dad.').see('He gives you a crab.');
  } else {
    s.say(PIM, 'Two more sailings. One at six, and one at nine at night.').say(HARLAN, 'Makes no odds to me, love.').say(PIM, 'I need it to make odds.').say(HARLAN, 'Six in the morning, I’m landing. That’s my side of the pier till eight.');
    const { a } = yield* s.ask('dad', [{ id: 'eight', say: '“You can have it till eight.”', on: `p:${HARLAN}`, how: 'give', weigh: true, aside: 'That’s the end of the six o’clock boat.' }, { id: 'no', say: '“It has to be six.”', on: `p:${HARLAN}`, how: 'talk', weigh: true }], { self: 'eight', touches: ['coalition'] });
    if (a === 'eight') { terms.add('eight'); agree(s, yes, HARLAN, 'Then it makes some odds.'); } else s.say(HARLAN, 'Then I’ll be against you. I’ll be nice about it.').say(PIM, 'I know you will.');
  }
}
function* lottie(s: Scene, plan: string, yes: Set<Yes>, terms: Set<string>): Part {
  s.me({ mark: 'shelter.b', look: `p:${LOTTIE}` }).put(LOTTIE, 'shelter.bench', { stance: 'sit', gaze: `p:${PIM}` }).see('Lottie Grae, off the 7:40 bus, with her shoes in her lap.');
  if (plan === 'knock') {
    s.say(LOTTIE, 'How many nights have you got?', { to: PIM }).say(PIM, yes.size ? `${say(yes.size).replace(/^./, c => c.toUpperCase())}.` : 'None, yet.').say(LOTTIE, 'And what happens on the others?').rest(1);
    const { a } = yield* s.ask('lottie', [
      { id: 'me', say: '“I’ll do the others.”', on: `p:${LOTTIE}`, how: 'give', weigh: true, aside: 'You don’t sleep now.' },
      { id: 'truth', say: '“On the others, nobody comes.”', on: `p:${LOTTIE}`, how: 'talk', weigh: true, aside: 'It’s true.' },
    ], { self: 'truth', touches: ['coalition'] });
    if (a === 'me') { terms.add('mine'); s.say(LOTTIE, 'For how long?').say(PIM, 'For ever.').see('She looks at you the way she’d look at a chart.'); agree(s, yes, LOTTIE, 'I’ll do you a Tuesday. I’m doing it so that you don’t.'); }
    else { terms.add('truth'); s.say(LOTTIE, 'Then say that. Out loud, at the thing. Don’t let them think it’s seven.').say(PIM, 'All right.'); agree(s, yes, LOTTIE, 'I’ll do you a Tuesday.'); }
  } else if (plan === 'bridge') {
    s.say(LOTTIE, 'I’d walk home over a plank.', { to: PIM }).say(PIM, 'It’d be a bit better than a plank.').say(LOTTIE, 'At midnight, though. On my own. In the middle of it.');
    const { a } = yield* s.ask('lottie', [{ id: 'lamps', say: '“There’ll be lamps the whole way.”', on: 'rail.4', how: 'signal', weigh: true, aside: 'Somebody’ll have to light them.' }, { id: 'no', say: '“You’ll be all right.”', on: `p:${LOTTIE}`, how: 'talk', weigh: true }], { self: 'lamps', touches: ['coalition'] });
    if (a === 'lamps') { terms.add('lamps'); agree(s, yes, LOTTIE, 'Then yes. Then yes, please.'); } else s.say(LOTTIE, 'People say that to me a lot.').see('She puts her shoes back on.');
  } else {
    s.say(PIM, 'There’d be one at nine at night.', { to: LOTTIE }).say(LOTTIE, 'I start at seven and I finish at three.').rest(1).say(LOTTIE, 'It’s a nice boat, love. It’s never been for me.');
    learn(s, 'notForLottie');
  }
}
function* yard(s: Scene, plan: string, yes: Set<Yes>, terms: Set<string>): Part {
  const w = s.world, running = open(w), skins = trade(w) === 'airframe' && here(w, DELL);
  s.moor('ferry', 'west').set('hangarInside', { year: 24, bays: running ? 3 : 0, four: String(g(w, 'four') ?? 'busy'), lamps: 'day' }).cut('works', PIM, 'bay4.gate', { look: 'bay4.craft', weather: 'fair' });
  if (plan === 'knock') {
    s.put(DELL, 'bay4.work0', { act: skins ? 'hammer' : 'fold', at: 'bay4.craft', gaze: skins ? null : `p:${PIM}` });
    if (skins) { s.see('Dell Quarles has got his ear against the side of a float. He knocks on it, twice, and waits.').say(PIM, 'Can you skin a boat?', { to: DELL }).say(DELL, 'What’s it for?').say(PIM, 'Getting people.').say(DELL, 'I’ve got scrap for two. I’ve got scrap for *three*, if you don’t mind the color.'); terms.add('built'); agree(s, yes, DELL, 'And I’ll do you a Saturday. I’m up anyway.'); }
    else if (here(w, DELL)) {
      s.say(PIM, 'Can you skin a boat?', { to: DELL }).say(DELL, 'I can find you the rivets.').say(PIM, 'Who can put them in?').rest(1.2).say(DELL, g(w, 'words') === 'no' ? 'Nobody. I asked her once if I could learn. She said she wouldn’t wait on it.' : 'There was going to be me.');
      if (here(w, HOLLIS)) {
        s.put(HOLLIS, 'bay4.visitor', { act: 'fold', gaze: `p:${DELL}` }).say(HOLLIS, 'I could show him.').say(DELL, 'I’m forty-eight.').say(HOLLIS, 'I’m seventy-three. We’d better get on.');
        const { a } = yield* s.ask('teach', [{ id: 'year', say: '“How long would it take?”', on: `p:${HOLLIS}`, how: 'talk', weigh: true, aside: 'You’d start with one boat.' }, { id: 'buy', say: '“I’ll buy one in.”', on: `p:${DELL}`, how: 'signal', weigh: true, aside: 'That’s most of the county’s money.' }], { self: 'year', touches: ['coalition', 'training'] });
        if (a === 'year') { terms.add('slow'); s.say(HOLLIS, 'A year. If he listens.').say(DELL, 'I’ve been listening for twenty-eight years. Nobody was saying anything.'); w.town.tell({ k: 'feel', who: DELL, about: HOLLIS, trust: 20, warmth: 14 }); agree(s, yes, DELL, 'I’ll do you a Saturday. I’m up anyway.'); }
        else { terms.add('bought'); s.say(DELL, 'Right. No, that’s quicker.').see('He goes on standing there with his hand on the cold side of the float.'); }
      } else { terms.add('bought'); s.say(PIM, 'I’ll have to buy one in.').say(DELL, 'I’ll do you a Saturday, though. I’m up anyway.'); agree(s, yes, DELL); }
    } else { terms.add('bought'); s.out(DELL).see('There’s a float on a stand with a sheet over it. There’s nobody left who can put a skin on it.'); }
  } else if (plan === 'bridge') {
    if (!running) { s.put(JO, 'bay4.work0', { act: 'watch', gaze: 'bay4.craft' }).say(JO, 'There hasn’t been a plane in here for years. Put a bridge up. Put two up.', { to: PIM }); if (here(w, JO)) agree(s, yes, JO); return; }
    const boss = here(w, HOLLIS) ? HOLLIS : KIT; s.put(boss, 'bay4.work0', { act: 'fold', gaze: `p:${PIM}` }).say(boss, 'Where do I land a plane?', { to: PIM }).say(PIM, 'South of it.').say(boss, 'South of it’s mud.').rest(.8);
    const { a } = yield* s.ask('works', [
      { id: 'opens', say: '“It’ll open. Somebody’ll stand there and open it.”', on: `p:${boss}`, how: 'give', weigh: true, aside: 'Every day, for ever. And there’d have to be a bell.' },
      { id: 'no', say: '“Then you can’t.”', on: `p:${boss}`, how: 'talk', weigh: true, aside: 'Forty houses on the island get their mail by plane.' },
    ], { self: 'opens', touches: ['coalition', 'works'] });
    if (a === 'opens') { terms.add('opens'); agree(s, yes, boss, 'I sign for what I’ve looked at. Show me it open and I’ll sign.'); } else { terms.add('noPlanes'); s.say(boss, 'Then I’ll see you at half past six.', { to: PIM }); }
  } else {
    const boss = here(w, JO) ? JO : here(w, HOLLIS) ? HOLLIS : KIT; s.put(boss, 'bay4.work0', { gaze: `p:${PIM}` });
    if (!running) { s.say(boss, 'There’s nobody over here to carry, Pim. There’s forty windows and a man with a hose.', { to: PIM }); return; }
    s.say(boss, 'We finish at six. The boat goes at ten past. It’s a seven-minute walk if you’re not carrying anything.', { to: PIM }).say(PIM, 'Everybody runs.').say(boss, 'Everybody’s *always* run.');
    const { a } = yield* s.ask('works', [{ id: 'quarter', say: '“Quarter past, then.”', on: `p:${boss}`, how: 'give', weigh: true, aside: 'The bus goes at twenty past, whatever the boat does.' }, { id: 'clock', say: '“You could finish at five to.”', on: `p:${boss}`, how: 'talk', weigh: true }], { self: 'quarter', touches: ['coalition'] });
    if (a === 'quarter') terms.add('quarter'); agree(s, yes, boss, a === 'quarter' ? 'Five minutes. You’ve no idea.' : 'Do you know, nobody’s ever asked.');
  }
}
function* crabs(s: Scene, yes: Set<Yes>, terms: Set<string>): Part {
  const w = s.world, e = w.story.evening, left = e?.stayed[0] ?? JO;
  s.cut('rise', PIM, 'nell.in', { look: `p:${NELL}`, stance: 'sit' }).put(NELL, 'nell.chair', { stance: 'sit', gaze: `p:${PIM}` }).say(NELL, 'I’m not saying anything.', { to: PIM }).say(PIM, 'I’ve come about the crabs.').rest(1.4);
  s.thing('chart', 'nell.table', 'open').see('She gets the chart down off the wall and unrolls it, and puts a sock on each corner.').say(NELL, 'Everybody I went without. Thirty-four years. I used to do it on the way over so that I’d have something to look at.').say(PIM, 'How many?').say(NELL, 'I’ve never added it up. I didn’t want to know.');
  s.see('On the back there’s another list. That one’s times. 6:14. 6:13. 6:16.').say(PIM, 'What’s this side?').say(NELL, 'That’s when I waited.');
  const { a } = yield* s.ask('crabs', [
    { id: 'both', say: 'Ask for both sides', on: 'nell.table', how: 'take', weigh: true, aside: 'It’s every time she was ever late.' },
    { id: 'front', say: 'Ask for the front', on: 'nell.table', how: 'read', weigh: true, aside: 'Nobody’d have to know there’s a back.' },
  ], { self: 'both', touches: ['evidence', 'trust'] });
  terms.add(a === 'both' ? 'both' : 'front');
  if (a === 'both') { s.say(NELL, 'A hundred and four times, I was late.').rest(.8).say(NELL, 'I’d do ninety of them again.'); agree(s, yes, NELL, 'You’ll want somebody to stand up next to it. I’ll put my cap on.'); }
  else { s.say(PIM, 'I could just copy out the front.').rest(1).say(NELL, 'You could do that.').see('She lets you. She goes and stands in the kitchen till you’ve finished.'); }
  w.town.tell({ k: 'evidence', crossing: 'left behind', n: 58, by: PIM });
  if (here(w, left)) { s.say(NELL, `There’s one of them you should ask. ${left === KIT ? 'Kit Hallow' : 'Jo Amadi'}. Only you’d have to ask nicely. I never have.`); terms.add('witness'); put(s, 'witness', left); }
}
function* astley(s: Scene, plan: string, yes: Set<Yes>, terms: Set<string>): Part {
  s.me({ mark: 'square.c2', look: `p:${CORVIN}` }).put(CORVIN, 'square.bench', { stance: 'sit', gaze: `p:${PIM}` }).see('Corvin Astley’s on the bench in the square, in a good coat, feeding a gull he’s pretending not to feed.').say(CORVIN, 'I’ll pay for it.', { to: PIM }).say(PIM, 'For what?').say(CORVIN, 'Whatever it is. I’m seventy-six, and I’ve got a hundred and nine front doors, and I’ve never once made anything that *goes* anywhere.');
  s.say(PIM, 'What would you want?').say(CORVIN, plan === 'bridge' ? 'I’d like it to come down by my buildings.' : 'I’d like it to stop at my steps.').say(CORVIN, 'I’d also accept my name on it. In a *restrained* gold.');
  const { a } = yield* s.ask('astley', [
    { id: 'steps', say: plan === 'bridge' ? '“It can come down by you.”' : '“It can stop at your steps.”', on: `p:${CORVIN}`, how: 'give', weigh: true, aside: terms.has('south') ? 'That’s the north side.' : 'That’s nowhere near the fish tables.' },
    { id: 'name', say: '“You can have your name on it.”', on: `p:${CORVIN}`, how: 'write', weigh: true, aside: 'ASTLEY. On both ends.' },
    { id: 'no', say: '“No, thank you.”', on: 'rail.4', how: 'leave', weigh: true, aside: 'The county might.' },
  ], { self: 'name', touches: ['coalition', 'money'] });
  if (a === 'no') s.say(CORVIN, 'No. I rather thought not.').see('The gull comes back. He looks quite pleased to see it.'); else { terms.add(a); terms.add('money'); agree(s, yes, CORVIN, a === 'name' ? 'How restrained?' : 'Then we understand each other. That hardly ever happens to me.'); }
}
function* chairs(s: Scene, plan: string, yes: Set<Yes>, terms: Set<string>): Part {
  const w = s.world, finch = here(w, FINCH), wren = here(w, WREN); s.cut('hall', PIM, 'hall.door', { look: finch ? `p:${FINCH}` : `p:${WREN}` }).set('hall', { use: 'meeting' });
  if (finch) s.put(FINCH, 'hall.finch', { stance: 'sit', gaze: `p:${PIM}` }); if (wren) s.put(WREN, 'hall.pim', { act: 'carry', gaze: `p:${PIM}` });
  s.me({ mark: 'hall.aisle', look: finch ? `p:${FINCH}` : `p:${WREN}` });
  if (finch) {
    s.say(FINCH, 'I can’t row.', { to: PIM }).say(PIM, 'I know.').say(FINCH, 'I couldn’t see the boat.').say(PIM, 'I *know*, Finch.').say(FINCH, 'I can hear, though. I’m awake at three o’clock every night of my life. It seems a waste.');
    if (plan === 'knock') { s.put(TAM, 'hall.steps', { stance: 'sit' }).say(TAM, 'He could do the hearing and I could do the rowing.').say(FINCH, 'I’d have to wake her up.').say(TAM, 'You’d have to *throw* something.'); if (here(w, TAM)) agree(s, yes, TAM); agree(s, yes, FINCH, 'What day am I?'); }
    else agree(s, yes, FINCH, plan === 'bridge' ? 'I shan’t go over it. I’d just like to hear people doing it.' : 'I’ve set my watch by that bell for forty years. It’s never been right.');
  }
  if (wren) {
    s.say(WREN, 'I’ve got a program that can work out who does which night.', { to: PIM }).say(PIM, 'Is it any good?').say(WREN, 'It’s perfect. Nobody can stand it. So I walked round and asked them instead.').thing('sheet', `p:${WREN}`);
    if (plan === 'knock') { s.see('It’s a sheet of paper with seven columns. She’s put herself in one, in pencil.'); agree(s, yes, WREN); } else s.see('It’s a sheet of paper with everybody in the hall on it, and which side she thinks they’ll sit.');
    if (terms.has('steps') && terms.has('south')) s.say(WREN, 'You’ve got north and south on here.').say(PIM, 'I know.').say(WREN, 'On the same *boat*.');
  }
}

function* meeting(s: Scene, plan: string, yes: Set<Yes>, terms: Set<string>): Part {
  const w = s.world, story = w.story, wit = Number(p(w, 'witness') ?? 0) as Pid, stands = terms.has('witness') && here(w, wit), n = yes.size, call = plan === 'knock', mother = here(w, NESSA) ? NESSA : here(w, EMELINE) ? EMELINE : LOTTIE, mom = mother === NESSA;
  s.cut('hall', PIM, 'hall.lectern', { t: MEETING + 18 * 60 + 25, look: 'hall.crowd', weather: 'fair' }).set('hall', { use: 'meeting' }).put(PRIYA, 'hall.table', { stance: 'sit', act: 'write' }).put(mother, 'hall.row1', { stance: 'sit', gaze: `p:${PIM}` }); let i = 0; for (const x of [...yes].filter(x => x !== mother).slice(0, 6)) s.put(x, `hall.row${2 + i++}`, { stance: 'sit', gaze: `p:${PIM}` });
  s.thing('robot', 'hall.robot', 'collar').see('Every chair’s got somebody in it. Somebody’s stood the little cart on the stage behind you, with its paper collar on. You were eight, and it was this floorboard.').hear('cough', undefined, { at: 'hall.crowd' });
  const tried = new Set<string>(); let knocked = false;
  while (!knocked) {
    const { a, p: beats } = yield* s.ask('start', ([
      { id: 'cards', say: 'Read the first card', on: 'hall.cards', how: 'read' },
      { id: 'look', say: 'Find somebody you know', on: 'hall.crowd', how: 'look' },
      { id: 'knock', say: 'Knock on the lectern', on: 'hall.lectern', how: 'knock', play: 'knock' },
    ] as Act[]).filter(x => !tried.has(x.id)), { self: 'knock' });
    tried.add(a);
    if (a === 'cards') s.see('The card says GOOD EVENING. You wrote it in capitals. It doesn’t help.').rest(2.4).say(who('walt'), 'Is she all right?', { via: 'far' });
    else if (a === 'look') s.see(n ? `${[...yes].slice(0, 3).map(x => s.name(x)).join(', ')}. They’re all doing the same face. It’s the face you make at a kid on a diving board.` : 'You don’t know anybody. You’ve known every one of them your whole life.').rest(1);
    else { const mine = strikes(beats, ours(w)); story.arg.pimBell = mine; s.me({ act: 'knock', at: 'hall.lectern' }).hear('knock', undefined, { at: 'hall.lectern', beats: mine }).rest(2.6).hear('knock', 'One, from the back. Then one from the front. Then about sixty.', { at: 'hall.crowd', beats: [0, 40, 52, 58, 61, 66, 71, 75, 80, 88] }).think('Oh. They *know* it.'); knocked = true; }
  }
  if (call) {
    s.say(PIM, 'If you knock on the last post on the yard pier, I come and get you.').say(PIM, 'I’ve done it two hundred and eleven times. I’m quite tired.').rest(.8);
    const { a } = yield* s.ask('nights', [
      { id: 'say', say: n > 6 ? '“I’ve got seven. That’s all of them.”' : `“I’ve got ${say(n)}. It ought to be seven.”`, on: 'hall.crowd', how: 'talk', weigh: true, aside: n > 6 ? 'You’ve counted it nine times.' : terms.has('truth') ? 'You told Lottie you would.' : 'It isn’t seven.' },
      { id: 'most', say: '“It’ll come most nights.”', on: 'hall.cards', how: 'read', weigh: true, aside: 'It’s what’s on the card.' },
    ], { self: 'say', touches: ['coalition', 'trust'] });
    put(s, 'nights', a);
    if (a === 'say') { s.say(PIM, n > 6 ? 'I’ve got seven nights. That’s all of them. I thought I’d have to stand up here and say it wasn’t.' : `I’ve got ${say(n)} ${n === 1 ? 'night' : 'nights'}. It ought to be seven. On the others, nobody comes.`).rest(1.4); if (n < 7) { const extra = pick([JUNE, THEA, EMELINE, WALT, who('bix'), who('cass')].filter(x => here(w, x) && !yes.has(x)), w.seed, 'extra night') as Pid | undefined; if (extra) { s.put(extra, 'hall.row8', { gaze: `p:${PIM}` }).say(extra, 'What do you have to do?', { to: PIM }).say(PIM, 'Wake up.').say(extra, 'Put me down for a wet one. I like a wet one.'); yes.add(extra); } } }
    else { s.say(PIM, 'It’ll come most nights.'); if (terms.has('truth') && yes.has(LOTTIE)) { s.say(LOTTIE, 'How many’s most?', { to: PIM }).rest(1.6).see('She gets up, and says excuse me to the whole of her row, and goes and stands at the back.'); yes.delete(LOTTIE); } }
  } else if (plan === 'bridge') s.say(PIM, 'I’m the pilot. I’m asking you to build the thing that means there isn’t one.').rest(1).say(PIM, 'People run for my boat. I can see their faces. I’d like to stop being something people run for.');
  else s.say(PIM, 'She’s older than I am. She’s late if it’s foggy and she smells of crab. I’d like two more of her.').rest(1).say(who('walt'), 'Two more what?', { via: 'far' }).say(PIM, 'Sailings, Walt.');

  // What is on the table, and who stands up next to it.
  let weight = yes.size * 2;
  if (terms.has('both')) { s.put(NELL, 'hall.table2', { gaze: 'hall.crowd' }).thing('chart', 'hall.table', 'open').say(NELL, 'That’s everybody I went without. The other side’s every time I was late. It’s a hundred and four.').say(PRIYA, 'I’ve got ninety-one.', { to: NELL }).say(NELL, 'Then you missed some.').see('There’s a noise in the hall like a big animal turning over. It’s people laughing without having decided to.'); weight += 3; }
  else if (terms.has('front')) { s.thing('chart', 'hall.table', 'front').say(PRIYA, 'Is there a back to this?', { to: PIM }).rest(1.6).say(PIM, 'Yes.').say(PRIYA, 'I’ve got ninety-one late ones on mine. I’d have liked it if you’d said.').see('She turns your sheet over, and writes on it, *See other side.*'); weight -= 1; }
  if (stands) { s.put(wit, 'hall.aisle', { gaze: 'hall.crowd' }).say(wit, 'I’m one of the pencil marks.').rest(1).say(wit, wit === KIT ? 'I had three kids going to bed over the bait shop and I could see the window. I could *see* it.' : 'I had eight children and a robot waiting for me. It’s right there. It played the wrong note for an hour.'); weight += 3; }
  if (p(w, 'broke')) s.say(PRIYA, 'She did break down this morning. I was on it.').say(PIM, plan === 'keep' ? 'So was I.' : 'That’s sort of my point.'); if (p(w, 'broke')) weight += plan === 'keep' ? -2 : 2;
  if (terms.has('money')) weight += 2; if (terms.has('noPlanes')) weight -= 3; if (terms.has('high')) weight -= terms.has('money') ? 0 : 1; if (terms.has('bought') && !terms.has('money')) weight -= 2;
  s.looks(mother, `p:${PIM}`).say(mother, mom ? 'I’m her mother, so I’ll be quick.' : 'I’ll be quick.').say(mother, 'There’s eleven beds under that clinic roof and four of them have got a bucket. If it’s one thing, it ought to be that.').rest(1.2).see('Nobody says anything. She’s right, is the trouble.');
  const free = call && (terms.has('built') || terms.has('money'));
  const { a: end } = yield* s.ask('close', [
    { id: 'ask', say: 'Ask for it anyway', on: 'hall.crowd', how: 'signal', weigh: true, aside: `${say(yes.size).replace(/^./, c => c.toUpperCase())} ${yes.size === 1 ? 'lamp' : 'lamps'} on the rail.` },
    { id: 'free', say: '“Then mend the roof. We’ll do this for nothing.”', on: `p:${mother}`, how: 'signal', weigh: true, aside: terms.has('built') ? 'Dell’s got scrap for three.' : 'Corvin would have to be very restrained.', ...(free ? {} : { off: call ? 'Somebody’d have to build the boats for nothing.' : plan === 'bridge' ? 'You can’t build a bridge for nothing.' : 'She needs an engine. Nobody’s got one of those for nothing.' }) },
    { id: 'roof', say: '“Then mend the roof.”', on: 'hall.cards', how: 'put', weigh: true, aside: 'You’ve still got a boat with oars.' },
  ], { self: () => free ? 'free' : 'ask', knew: [...terms], touches: ['ferry', 'clinic', 'home'] });
  put(s, 'close', end);
  let won = end === 'free';
  if (end === 'free') s.say(PIM, 'Then mend the roof. We’ll do this for nothing.').rest(1).say(PRIYA, 'I don’t have a box for that.', { to: PIM }).say(PIM, 'Draw one.').see('She does. You can hear the pencil from the back of the hall.');
  else if (end === 'roof') s.say(PIM, 'Then mend the roof.').rest(1.4).looks(mother, `p:${PIM}`).see(mom ? 'Your mother opens her mouth and shuts it again. She’d got a whole other page.' : 'Nobody had expected that. Priya’s pencil stops.');
  else {
    s.say(PRIYA, 'Everybody who wants it, by the piano. Everybody who doesn’t, by the door.').hear('chair', undefined, { at: 'hall.crowd', beats: [0, 20, 25, 40, 48, 60, 61, 75] }).rest(2.4);
    won = weight >= 9; s.set('hall', { use: 'meeting', side: won ? 'piano' : 'door' });
    if (won) s.see(mom ? `It’s the piano. By about ${say(Math.min(40, 3 + weight))} people. Your mother’s still by the door. She’s clapping.` : `It’s the piano. By about ${say(Math.min(40, 3 + weight))} people.`);
    else s.see(mom ? `It’s the door. By ${say(Math.max(2, 14 - weight))}. You look for your mother. She’s by the piano.` : `It’s the door. By ${say(Math.max(2, 14 - weight))}.`);
  }
  const nights = Math.min(7, yes.size + (terms.has('mine') ? 2 : 0) - (terms.has('slow') ? 1 : 0)), way = !won ? 'none' : call ? 'call' : plan === 'bridge' ? 'bridge' : 'boats';
  put(s, 'way', way); put(s, 'cover', Math.max(1, nights)); put(s, 'yes', [...yes].join(' ')); put(s, 'roof', end !== 'ask' || !won);
  w.town.tell({ k: 'crossing', way, by: PIM, ...(way === 'call' ? { nights: Math.max(1, nights) } : {}) } as never);
  if (way === 'boats') for (const m of [400, 1180]) w.town.tell({ k: 'sailing', at: m, running: true, by: PIM });
  w.town.tell({ k: 'remember', who: PIM, with: mother, tone: won ? 70 : 20, note: won ? 'I said it out loud and they knocked back.' : 'I said it out loud and they said no.' });

  if (stands) s.put(wit, 'hall.row5', { stance: 'sit', gaze: 'hall.lectern' }); s.me({ mark: 'hall.aisle', look: 'hall.lectern' }); if (here(w, NELL)) s.put(NELL, 'hall.row4', { stance: 'sit', gaze: 'hall.lectern' });
  yield* linger(s, 'Ten years go by', [
    { id: 'chairs', say: 'Stack the chairs', on: 'hall.row3', how: 'carry', cost: 10 }, ...(here(w, NELL) ? [{ id: 'nell', say: 'Ask Nell how it went', on: `p:${NELL}`, how: 'talk', cost: 5 } as Act] : []), { id: 'rail', say: 'Go and look at the lamps', on: 'hall.door', how: 'walk', cost: 6 },
  ], x => {
    if (x === 'chairs') { s.put(mother, 'hall.row2', { act: 'carry', gaze: `p:${PIM}` }); if (mom) s.say(NESSA, 'I meant it about the roof.', { to: PIM }).say(PIM, 'I know you did.').say(NESSA, 'You were very good.').say(PIM, 'I knocked on a box, Mom.').say(NESSA, 'It was a very good knock.'); else s.say(mother, 'No hard feelings.', { to: PIM }).say(PIM, 'I’ve got a few.').say(mother, 'Pass me that chair.'); }
    else if (x === 'nell') s.say(NELL, 'I’m not saying anything.', { to: PIM }).say(PIM, 'Go on.').say(NELL, 'No. I’m *not saying anything*.').see('She’s got her cap in both hands. She’s looking at it very hard.');
    else { s.cut('landing', PIM, 'rail.4', { look: 'rail.2', weather: 'fair' }); s.set('lanternRail', { hooks: 7, lit: yes.size, year: 24 }).see(yes.size > 3 ? `${say(yes.size).replace(/^./, c => c.toUpperCase())} of them. Under the water there’s ${say(yes.size)} more, all pointing at you.` : yes.size ? `${say(yes.size).replace(/^./, c => c.toUpperCase())}. They look a lot further apart at night.` : 'Seven hooks. The wind’s making them tick.'); }
  }, undefined, { say: 'Put the lights out', on: 'hall.switch' });
  s.fade('black', 2); story.next = 'pim3';
}

// ================================================================ Ten past six
export const pim3: Script = function* (s) {
  const w = s.world, story = w.story, way = String(p(w, 'way')), held = p(w, 'back') === 'hold' ? Number(p(w, 'backWho')) as Pid : 0, let_ = p(w, 'back') === 'let' ? Number(p(w, 'backWho')) as Pid : 0, t0 = AGAIN + 17 * 60 + 8;
  yield* s.live(t0); lived(s, PIM);
  if (way === 'boats' || way === 'bridge') s.moor('ferry', 'east'); s.set('lanternRail', { hooks: 7, lit: way === 'none' ? 2 : 5, year: 34 }).set('town', { year: 34, way });
  s.cut('landing', PIM, 'landing.kerb', { t: t0, look: 'landing.water', title: 'Friday', sub: 'Ten autumns on', weather: 'haze' });
  s.see(({
    call: 'Two little boats knock against the town pier, one oxblood and one the color of an airplane. On the last post there’s a brass knocker, worn thin in the middle.',
    bridge: 'A footbridge goes out from the landing, high and narrow, over to the spit and on to the yard. In the middle there’s a hut no bigger than a wardrobe, and a bell.',
    boats: 'The Soonest’s at her berth with a new engine and the same bell. There’s a man painting out the bit of rail where everybody leans.',
    none: 'Nothing’s tied up at the town pier but a rowboat. The ferry berth’s got mussels on it. On the last post there’s a brass knocker, worn thin in the middle.',
  } as Record<string, string>)[way]);
  s.think('Thirty-four years. I was in the hall, trying to think what to say to a robot.');
  // One thing the same, one thing gone, and one thing that nobody asked for.
  const been = new Set<string>();
  while (s.t < AGAIN + 17 * 60 + 58) {
    s.cut('landing', PIM, 'landing.kerb', { look: 'landing.water', weather: 'haze' });
    const { a } = yield* s.ask('walk', ([
      { id: 'post', say: 'Look at the post', on: 'rail.post', how: 'walk', walk: true, cost: 6 },
      { id: 'hill', say: 'Go up past Gus’s', on: 'rise.foot', how: 'walk', cost: 18, walk: true },
      { id: 'hall', say: 'See who’s at the piano', on: 'hall.door', how: 'walk', cost: 14, walk: true },
      { id: 'bench', say: here(w, NELL) ? 'Sit with Nell' : 'Sit where Nell sat', on: 'square.bench', how: 'walk', walk: true, cost: 10 },
      { id: 'go', say: ({ call: 'It’s your night. Go down to the boats', bridge: 'Walk out to the hut', boats: 'Go aboard', none: 'Go and bail the boat' } as Record<string, string>)[way], on: way === 'bridge' ? 'landing.bridge' : way === 'boats' ? 'landing.gangway' : 'landing.head', how: 'walk', walk: true, aside: `It’s ${clockText(s.t).replace(/ pm$/, '')}.` },
    ] as Act[]).filter(x => !been.has(x.id)), { self: () => been.has('post') ? 'go' : 'post' });
    if (a === 'go') break; been.add(a);
    if (a === 'post') { s.me({ mark: 'landing.head', look: 'rail.post' }).see('Somebody’s put another knocker on it, lower down. It’s about as high as your hip. It’s been polished by somebody with small hands and no idea when to stop.').think('I didn’t do that.'); put(s, 'small'); }
    else if (a === 'hill') hill(s); else if (a === 'hall') hallNow(s);
    else if (here(w, NELL)) s.put(NELL, 'square.bench', { stance: 'sit', gaze: 'landing.water' }).me({ mark: 'square.bench1', stance: 'sit', look: `p:${NELL}` }).say(NELL, 'I’m eighty-six. I’m allowed to say something.', { to: PIM }).say(PIM, 'Go on, then.').rest(1.4).say(NELL, 'You were a foot to the left for thirty years.').rest(.8).say(NELL, 'It’s a better line.');
    else s.me({ mark: 'square.bench', stance: 'sit', look: 'landing.water' }).see('There’s a small brass plate on the back of the bench. It says I’M NOT SAYING ANYTHING.');
  }

  const run = runner(w, AGAIN + 18 * 60 + 10), ten = AGAIN + 18 * 60 + 9;
  if (held && way === 'call') s.see(`It isn’t your night. It’s ${s.name(held)}’s. There’s nobody at the boats.`);
  else if (let_ && here(w, let_) && way !== 'none') s.put(let_, 'landing.head', { act: 'coil', gaze: `p:${PIM}` }).say(let_, 'I’ve got it, if you want to sit down.', { to: PIM }).say(PIM, 'You gave your lamp back.').say(let_, 'That was ten years ago. I’ve thought of a reason.');
  if (way === 'boats') s.ride('ferry', NEVER_NOW(s), NEVER_NOW(s) + 9, 'west').moor('ferry', 'west').cut('ferry', PIM, 'ferry.nell', { t: ten, look: 'ferry.port', on: 'ferry', stance: 'helm', weather: 'haze' });
  else if (way === 'bridge') s.cut('bridge', PIM, 'bridge.hut', { t: ten, look: 'bridge.west', weather: 'haze' });
  else s.cut('landing', PIM, 'landing.head', { t: ten, look: 'landing.water', weather: 'haze' });
  s.see(({
    boats: 'The wheelhouse of the Soonest, on the yard side. The cord’s by your right hand. It’s been replaced four times. The handle hasn’t.',
    bridge: 'The hut’s got a stool, a lamp, a lever and a bell cord. Upriver you can hear the island plane, coming home. At ten past you ring, and nobody steps on, and the middle of the bridge goes up.',
    call: 'You’ve got one foot in the boat.', none: 'You’ve got one foot in the boat, and a can to bail with.',
  } as Record<string, string>)[way]);
  s.hear('stepRun', way === 'boats' || way === 'bridge' ? 'Somebody’s running.' : undefined, { at: way === 'bridge' ? 'bridge.west' : 'pier.root', beats: [0, 30, 60, 90, 120, 150, 180, 210], gain: way === 'boats' ? .6 : .3 });
  if (way === 'call' || way === 'none') s.hear('knock', `From the other side, a second and a bit late. ${spoken((story.arg.pimBell as number[] | undefined) ?? ours(w))}.`, { at: 'pier.post', beats: (story.arg.pimBell as number[] | undefined) ?? ours(w), gain: .32 });
  s.until(ten + 1);
  const last = yield* s.ask('last', way === 'boats' || way === 'bridge' ? [
    { id: 'ring', say: 'Ring', on: way === 'boats' ? 'ferry.cord' : 'bridge.cord', how: 'pull', play: 'bell', weigh: true, aside: 'It’s ten past.' },
    { id: 'wait', say: 'Take your hand off the cord', on: way === 'boats' ? 'ferry.cord' : 'bridge.cord', how: 'leave', weigh: true, aside: 'It’s ten past. It’s been ten past before.' },
  ] : [{ id: 'answer', say: 'Knock back', on: 'rail.post', how: 'knock', play: 'knock', weigh: true, aside: 'So that they know.' }, { id: 'row', say: 'Just go', on: 'landing.boat', how: 'leave', weigh: true, aside: 'It’s nine minutes.' }], { self: way === 'boats' || way === 'bridge' ? 'wait' : 'answer', touches: ['ferry', 'home'] });
  put(s, 'last', last.a); const beats = last.a === 'wait' ? [] : strikes(last.p, ours(w)); if (last.a === 'ring') s.hear('bell', undefined, { at: way === 'boats' ? 'ferry.bell' : 'bridge.bell', beats }); else if (last.a === 'answer') s.hear('knock', undefined, { at: 'rail.post', beats });
  story.arg.lastBell = beats.length ? beats : ours(w);

  // The end of this one, if you want it to be. It does not have to be.
  put(s, 'done'); const l = story.lives[story.lives.length - 1]; l.to = s.t; l.end = 'stayed';
  hand(w, 'bell', PIM, 'She has had it since the spring Nell let go of it.', 'The bell');
  const { a: on } = yield* s.ask('whose', [
    { id: 'them', say: 'See who it is', on: way === 'bridge' ? 'bridge.west' : way === 'boats' ? 'ferry.port' : 'landing.water', how: 'look', aside: run ? `${w.town.person(run)!.first} ${w.town.person(run)!.last}. ${w.town.person(run)!.age}.` : undefined },
    { id: 'stay', say: 'Stay as you are', on: 'me', how: 'wait', aside: 'There’s tomorrow.' },
    { id: 'under', say: 'Let go of the cord', on: 'landing.water', how: 'leave', aside: 'Down through the boards.' },
  ], { self: 'them' });
  if (on === 'under') { s.fade('under', 5); story.next = 'under'; return; }
  story.arg.life = on === 'stay' ? PIM : run || PIM; story.arg.entry = on === 'stay' ? 'stay' : way; if (on === 'them') s.hear(way === 'boats' || way === 'bridge' ? 'bell' : 'knock', undefined, { beats: story.arg.lastBell as number[], gain: .5 });
  s.fade('black', 1); story.next = 'life';
};
const NEVER_NOW = (s: Scene) => s.t;
function hill(s: Scene) {
  const w = s.world, house = g(w, 'house') ?? 'let'; s.cut('rise', PIM, 'gus.gate', { look: 'gus.door', weather: 'haze' }).set('gusHouse', { year: 34, after: String(house) });
  if (house === 'keep' && here(w, THEA)) s.put(THEA, 'gus.porch', { act: 'drum', at: 'gus.arm', gaze: `p:${PIM}` }).see('Thea Marrow’s seventy-eight, and she’s in the chair, and her left hand’s going on the arm of it.').say(THEA, 'It’s mostly waiting.', { to: PIM });
  else if (house === 'sell') s.see('Somebody’s painted it blue. There’s a bicycle on the porch and a dog that takes its job seriously.').hear('step', 'The third step’s a C sharp.', { at: 'gus.step', beats: [0] });
  else s.hear('drum', 'Somebody’s kids have got hold of the drum. There’s a hole in the middle of it, where you wait.', { at: 'gus.door', beats: (w.story.arg.song as number[] | undefined) ?? [0, 34, 52, 104, 138] }).see('The porch has got eleven pairs of shoes on it.');
}
function hallNow(s: Scene) {
  const w = s.world, ear = g(w, 'tuner') === 'pim'; s.cut('hall', PIM, 'hall.aisle', { look: 'hall.piano', weather: 'haze' }).set('hall', { use: 'club' });
  const kid = w.town.living().find(x => { const v = w.town.person(x)!; return v.age >= 7 && v.age <= 11 && x > 64 && v.home?.spot.startsWith('front'); });
  if (kid) { const v = w.town.person(kid)!; s.put(kid, 'hall.tuner', { act: 'wrench', at: 'hall.pins' }).hear('pianoNote', ear ? 'One note. It stands up straight.' : 'One note. It leans.', { at: 'hall.piano' }).see(ear ? `Nobody’s asked ${v.first} ${v.last} to do this. ${{ she: 'She’s', he: 'He’s', they: 'They’re' }[v.pron]} got both arms in the piano and a glass of water on the lid.` : `${v.first} ${v.last}’s got both arms in the piano, and a wrench off a bicycle.`); s.say(kid, ear ? 'You’ll think you’ve gone deaf.' : 'What’s wrong with it?', { to: PIM }).say(PIM, ear ? 'Who told you that?' : 'I don’t know. It’s always been like that.').say(kid, ear ? 'Everybody *says* that.' : 'That’s not a *reason*.'); }
  else s.hear('pianoNote', 'One note. Nobody’s there. It’s the cart.', { at: 'hall.piano' });
}
