// A table on the bed of the river, with the chart of the Cut on it and
// everything that came of that evening standing on one side or the other.
// Nobody is anybody here, and nothing done at the table happens in Bellwether.
// It asks. Other histories get lived through from start to finish until one of
// them answers, and then the two can be looked at from the same spot. There's
// also a stack of bus transfers, with what other people would have asked it.
import { attempt, shaken, smallest, type Change, type Finding, type Goal, type Verdict } from '../core/butterfly.ts';
import { principal, type Pid } from '../core/cast.ts';
import { DAY } from '../core/clock.ts';
import { DELL, HOLLIS, KIT, NELL, RUTH, SIX_PM, WREN } from '../core/evening.ts';
import type { Found } from '../core/found.ts';
import type { Game, Imagined } from '../core/game.ts';
import { Scene, type Act, type Ask, type Decision, type Pair, type Part, type Reply, type Row, type View, type Work } from '../core/scene.ts';
import type { World } from '../core/world.ts';
import { NOON } from './afternoons/index.ts';
import { HAND, slips, type Slip } from './cards.ts';
import { OLD_EVENING, outcome, OUTCOMES, question, SHOCKS, type Link, type Question } from './goals.ts';
import { SHIFT_DAY } from './hangar.ts';
import { apart, MOMENTS, show, spot, tie, together, when } from './moments.ts';
import { shore } from './shore.ts';
import { say as count } from './tell.ts';

/** How somebody gets up from here: back into the water, into the history they found, or into another of their own. */
export type Leave = { k: 'up' } | { k: 'in'; imagined: Imagined } | { k: 'visit'; id: string };
/** What is on the table when it is first looked at. With a `!` in front, that it should not have come about. */
export interface Laid { at?: string; want?: string[]; keep?: string[]; out?: Pid[] }

// ---- what things are called
/** The thing on the table that stands for it. */
const THING: Record<string, string> = {
  freight: 'A label off a mail sack', show: 'A propeller', apprentice: 'A ring in pencil', child: 'A folding chair', story: 'A wind-up heron', robotics: 'A robot in a paper collar', ari: 'One good sock', train: 'Three punches in a strip', bus: 'The timetable',
  band: 'Two drumsticks', sound: 'Hollis’s pencil', freightReady: 'A label off a mail sack', showReady: 'A propeller', workshop: 'A ring in pencil', kitHome: 'Kit’s bed', joHome: 'Jo’s bed',
};
/** What somebody won't have. */
const NOT: Record<string, string> = {
  freight: 'the island plane has to wait', show: 'he goes home on the bus', apprentice: 'the ring stays', child: 'the chair’s empty', story: 'the lamp goes out first', robotics: 'Pim has to look for Jo', ari: 'Ari misses it', train: 'they miss the train', bus: 'anybody misses the bus',
  band: 'they use the machine', sound: 'Hollis has to look worse', freightReady: 'the island plane isn’t finished', showReady: 'the yellow one isn’t finished', workshop: 'Etta goes without', kitHome: 'Kit sleeps at the yard', joHome: 'Jo sleeps at the yard',
};
/** The place to see it from, when it isn't its own. */
const SEEN: Record<string, string> = { train: 'station', bus: 'landing', kitHome: 'stranded', joHome: 'stranded', sound: 'queue' };
/** What somebody did, as it was and as it might have been. What it took, and where to stand to see it. */
interface Deed { did: string; had: string; took?: string; at?: string }
const deeds = (at: string, all: Record<string, [string, string, string?]>): Record<string, Deed> => Object.fromEntries(Object.entries(all).map(([k, [did, had, took]]) => [k, { did, had, at, ...(took ? { took } : {}) }]));
const HOURS = 'Twenty minutes of Wren’s.', DEEDS: Record<string, Record<string, Deed>> = {
  'nell/bell': deeds('bell', { sail: ['Nell rang off on time', 'Nell had rung off on time', 'Nell, not looking around.'], wait: ['Nell held the boat', 'Nell had held the boat', 'Four minutes, and telling them so to their faces.'] }),
  'kit/token': deeds('token', { keep: ['Kit used the token', 'Kit had used the token', 'Jo’s night, under other people’s coats.'], give: ['Kit gave Jo the token', 'Kit had given Jo the token', 'Kit’s night, under other people’s coats.'] }),
  'ruth/gate': deeds('gate', { leave: ['Ruth went when it says on the shelter', 'Ruth had gone when it says on the shelter', 'Ruth, not looking in the mirror.'], hold: ['Ruth held the bus', 'Ruth had held the bus', 'Three minutes of Ruth’s.'] }),
  'beside/seat': deeds('token', { sit: ['Dell sat down again', 'Dell had sat down again', 'Dell, not looking at anybody.'], up: ['Dell gave up his seat', 'Dell had given up his seat', 'A seat Dell had paid for.'] }),
  'wren18/hollis': deeds('queue', { close: ['Hollis looked as long as it takes', 'Hollis had looked as long as it takes', 'Fifteen minutes nobody had.'], quick: ['Hollis looked a bit less', 'Hollis had looked a bit less', 'Fifteen minutes Hollis wanted.'] }),
  'wren18/first': deeds('order', { freight: ['Wren put the island plane first', 'Wren had put the island plane first'], show: ['Wren put the yellow one first', 'Wren had put the yellow one first'], workshop: ['Wren put Etta first', 'Wren had put Etta first'] }),
  'wren18/bench': deeds('help', { freight: ['Wren laid out the island plane’s bolts', 'Wren had laid out the island plane’s bolts', HOURS], show: ['Wren reamed the yellow one’s pins', 'Wren had reamed the yellow one’s pins', HOURS], workshop: ['Wren sat down with Etta', 'Wren had sat down with Etta', HOURS] }),
  'wren18/until': deeds('stayed', { home: ['Wren hung the coat up and ran', 'Wren had hung the coat up and run', 'A run.'], stay: ['Wren stayed', 'Wren had stayed', 'Wren’s evening.'] }),
};
/** Anything people had to go on, the way they would say it. */
const HAD: Record<string, string> = {
  'someone behind the train': 'somebody behind a train', 'the ferry waited': 'a boat that had waited', 'the ferry has gone': 'a boat that had gone', 'three aboard for the 6:31': 'three people for the 6:31', 'quarter past five': 'quarter past', 'the ring in pencil': 'a ring in pencil', 'Dell would wait': 'Dell, who’d wait if it was him',
  runners: 'two people bent over with their hands on their knees', six: 'six people for the 6:20', busCannotWait: 'Ruth, who’d lost two people that train on Tuesday', tally: 'thirty-one strokes in pencil', pim: 'Pim, practicing on a mop', watch: 'his own name on the board', ferryLate: 'Nell, four behind and saying so', ari: 'Nell, saying there was a boy coming', hopping: 'somebody tall in a window, on one leg', water: 'a lamp on the water', three: 'three punches in a strip',
  'w18.rings': 'what a ring in pencil means', 'w18.job': 'the job nobody put on the board', 'w18.hold': 'a wedding cake with a seat belt on', 'w18.phone': 'a picture of a chair with her name on it', 'w18.feet': 'her ears', 'w18.who': 'forty houses, one man and Etta', 'w18.quiet': 'Hollis, who’d put in to stop at Christmas', 'w18.count': 'nine people and one boat',
};
/** What was there to be known, and wasn't. Only what was so in this history. */
const HADNT: Record<string, [codes: string[], words: string, so?: (w: World) => boolean][]> = {
  'nell/bell': [[['runners'], 'who it was behind the train'], [['six'], 'that all six of hers were for the 6:20'], [['busCannotWait'], 'that Ruth had three for the 6:31']],
  'kit/token': [[['pim'], 'what Jo had told Pim'], [['watch'], 'whose name was on the board for the lamp']],
  'ruth/gate': [[['ferryLate', 'water'], 'that the Soonest was behind', w => w.story.evening!.late], [['ari', 'hopping'], 'that there was a boy on the Rise with one sock on']],
  'wren18/first': [[['w18.rings'], 'what the rings in pencil were for'], [['w18.hold'], 'that there was a cake in it'], [['w18.phone'], 'that her dad wouldn’t let anybody sit in the chair']],
  'wren18/bench': [[['w18.who'], 'that Etta had been waiting since February'], [['w18.phone'], 'that her dad wouldn’t let anybody sit in the chair']],
  'wren18/until': [[['w18.phone'], 'that her dad wouldn’t let anybody sit in the chair']],
  'wren18/hollis': [[['-'], 'that there was a chair with a name on it']],
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), listed = (l: string[], by = 'and') => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${by} ${l[l.length - 1]}`;
const bare = (id: string) => id.replace('!', ''), ask = (id: string) => question(bare(id))!, shift = (q: Question) => q.touches.includes('floor');
/** For the one thing that stayed the same, prefer a promise the player met in the story. */
const loud = (q: Question) => !q.quiet || q.id === 'band' || q.id === 'sound';

// ---- the table
interface Table {
  game: Game; id: string; /** What did happen, to the end of it. */ w: World; made: Decision[];
  want: string[]; keep: string[]; out: Set<Pid>; late: boolean;
  /** Whoever it was going to have to be, and who else was going to feel it. */ guess?: Pid | 0; touch?: string;
  draft: Record<string, string>; found: Finding | null; verdict: Verdict | null; tie: number; /** The one being looked at is one of theirs. */ other?: string;
  pair: Pair | null; halt: () => boolean; turned: Set<string>; /** How many histories to look at before saying how it is going. */ runs: number;
  /** Somebody else's question, picked up off the stack, and the words it has got to by now. */ slip: Slip | null; words: string; /** Any one of these would do. */ any: string[]; /** Nobody after the old evening gets asked. */ before: boolean; eased: Set<string>;
  /** Whatever was being asked before that, to be put back. */ own: { want: string[]; keep: string[]; out: Set<Pid>; late: boolean } | null; /** Whose have been answered. */ told: Set<Pid>;
}
const RUNS = 600;
/** Somewhere to be. Each one says where to go from there. */
type Room = (s: Scene, t: Table) => Part<Room | Leave>;

const ANY = '!any';
const goals = (t: Table): Goal[] => { const any = [...t.any]; return [...[...OUTCOMES, ...new Set([...t.want, ...t.keep].filter(x => x[0] === '!'))].map((x): Goal => { if (typeof x !== 'string') return x; const q = ask(x); return { ...q, id: x, met: (w: World) => !q.met(w) }; }), ...(any.length ? [{ id: ANY, touches: [...new Set(any.flatMap(x => ask(x).touches))], settled: (w: World) => any.every(x => ask(x).settled(w)), met: (w: World) => any.some(x => ask(x).met(w)) }] : [])]; };
/** Everything that has to come about at once. */
const wished = (t: Table): string[] => [...t.want, ...(t.any.length ? [ANY] : [])];
/** A day lived after the shift may come before it in the log. Nobody on
 * that day can change it. Private afternoons have their own outcomes. */
const outside = (d: Decision): boolean => d.t >= SHIFT_DAY + DAY || d.scene.replace(/~.*$/, '') in NOON;
/** What is to be left the way it was, whoever's asking. Nothing anybody did later can have had anything to do with the old evening, so nobody is made to go through it. */
const closed = (t: Table): ((d: Decision) => boolean) => { const old = t.before || [...t.want, ...t.any, ...t.keep].every(x => !shift(ask(x))); return d => t.out.has(d.who) || outside(d) || (old && d.t >= SIX_PM + DAY); };
/** The stack, for this history. */
const deck = (t: Table): Slip[] => slips(t.w, t.made);
/** What has been asked to stay as it was since the slip was picked up. */
const added = (t: Table): string[] => t.keep.filter(x => !t.slip?.keep?.includes(x));
/** The ones it was about. With several that would have done, whichever of them came about. */
const sought = (t: Table, f: Finding | null): string[] => { if (t.other) return []; const got = f ? t.any.filter(x => f.gained.includes(x)) : []; return [...t.want.map(bare), ...(got.length ? got : t.any.slice(0, 1))]; };
const asked = (t: Table) => OUTCOMES.filter(q => q.settled(t.w));
/** Anything not in the list above is told in the words it was offered in. */
const deed = (t: Table, key: string, a: string): Deed => {
  const known = DEEDS[key]?.[a]; if (known) return known; const d = [...t.made, ...(t.found?.imagined.world.decisions ?? [])].find(x => x.key === key), first = d?.who ? new Scene('bench', t.w).name(d.who) : 'Somebody', words = (d?.options.find(o => o.id === a)?.say ?? a).replace(/\.”$/, '”');
  return /^“/.test(words) ? { did: `${first} said ${words}`, had: `${first} had said ${words}` } : { did: `${first} picked “${words}”`, had: `${first} had picked “${words}”` };
};
/** Whoever settled anything, in the order they did. */
const people = (t: Table): Pid[] => [...new Set(t.made.map(d => d.who))];
const theirs = (t: Table, pid: Pid) => t.made.filter(d => d.who === pid);
/** Whoever could still be said to have done something else. */
const able = (t: Table): Pid[] => { const no = closed(t); return people(t).filter(p => theirs(t, p).some(d => !no(d) && !(d.key in t.draft) && d.options.some(o => !o.off && o.id !== d.chosen))); };
/** All three of them have done what they did, so there are years to pull on. */
const open_ = (t: Table): boolean => { const c = t.w.story.choices; return !!(c.pilot && c.runner && c.driver); };
/** Stand at it, or stay there. What is on which side is what is so in whichever history is being shown. */
function lay(s: Scene, t: Table, up = '', now: World = t.w, how: '' | 'spread' | 'held' = ''): void {
  const on = asked(t).filter(q => shift(q) === t.late && (!q.quiet || t.turned.has(q.id) || t.want.map(bare).includes(q.id) || t.keep.map(bare).includes(q.id)));
  if (s.stage.place !== 'under') s.cut('under', 0, 'under.desk', { t: t.w.t, look: up ? `under.desk.${up}` : 'under.desk' }).music('under').set('memory', { on: false }); else s.me({ look: up ? `under.desk.${up}` : how === 'spread' ? 'under.desk.slips' : 'under.desk' });
  const all = deck(t), line = (x: Slip) => `${x.who}|${HAND[x.who]}|${x.ask}`;
  s.set('desk', { late: t.late, things: on.map(q => q.id).join(' '), across: on.filter(q => q.met(now)).map(q => q.id).join(' '), asked: t.want.map(bare).join(' '), kept: (t.slip ? added(t) : t.keep).map(bare).join(' '), out: [...t.out].join(' '), hands: how === 'spread' ? '' : people(t).join(' '), up, slips: all.map(line).join('\n'), spread: how === 'spread', slip: t.slip ? line(t.slip) : '', any: t.any.join(' '), own: (t.slip?.keep ?? []).filter(x => t.keep.includes(x)).join(' '), before: t.before, held: how === 'held', punched: [...t.told].join(' ') });
  // What is being talked about has a thread round it already, and the other end of that goes to where it happened.
  s.set('thread', up ? { on: true, at: `under.desk.${up}`, to: 'chart:' + spot(SEEN[up] ?? up, t.w), from: '' } : how !== 'spread' && how !== 'held' && open_(t) && now === t.w ? { on: true, at: 'under.desk.loose', to: '', from: 'chart:square' } : { on: false });
}
const wanting = (t: Table): Row[] => [
  ...(t.slip ? [{ k: 'ask', text: `${principal(t.slip.who)!.first}: “${t.words}”` } as Row] :
    t.want.map((x): Row => ({ k: 'ask', text: x[0] === '!' ? `${outcome(ask(x), t.w)} Could it have gone the other way?` : ask(x).ask }))),
  ...added(t).map((x): Row => ({ k: 'keep', text: x[0] === '!' ? ask(x).no : ask(x).yes })),
];
/** Picking up a second object adds a question. The first stays on the table. */
const including = (t: Table, id: string): string[] => {
  const tag = ask(id).met(t.w) ? '!' + id : id;
  return t.want.includes(tag) ? t.want : [...t.want.filter(x => bare(x) !== id), tag];
};
const UP: Act = { id: 'up', say: 'Let go', on: 'me', how: 'leave' };

const table: Room = function* (s, t) {
  if (t.own) { Object.assign(t, t.own); t.own = null; } t.slip = null; t.words = ''; t.any = []; t.before = false; lay(s, t); s.note(wanting(t)); const here = asked(t), both = here.some(shift) && here.some(q => !shift(q)), more = t.game.list().length > 1;
  const things = here.filter(q => String(s.stage.sets.desk.things).split(' ').includes(q.id));
  const { a } = yield* s.ask('table', [
    ...things.map((q): Act => ({ id: q.id, say: THING[q.id], aside: outcome(q, t.w), on: `under.desk.${q.id}`, how: 'look' })),
    ...(t.want.length ? [{ id: 'find', say: 'What would it have taken?', on: 'under.desk.river', how: 'turn' } as Act] : []),
    ...(both ? [{ id: 'end', say: t.late ? 'The old evening' : 'Eighteen years along', on: 'under.desk.end', how: 'walk' } as Act] : []),
    { id: 'who', say: 'Who can be asked', aside: t.out.size ? `Not ${listed([...t.out].map(p => s.name(p)), 'or')}` : 'Anybody', on: 'under.desk.hands', how: 'look' },
    { id: 'cards', say: 'What people lie awake with', on: 'under.desk.cards', how: 'take' },
    ...(open_(t) ? [{ id: 'far', say: 'There’s a loose end', aside: 'Twenty years of it', on: 'under.desk.loose', how: 'pull', meta: 'loom', with: { ahead: 20 } } as Act] : []),
    ...(more ? [{ id: 'beside', say: 'Put another evening next to it', on: 'under.desk.other', how: 'put' } as Act] : []), UP,
  ], { self: things[0].id });
  if (a === 'up') return { k: 'up' }; if (a === 'cards') return cards; if (a === 'find') return find; if (a === 'who') return who; if (a === 'beside') return evenings; if (a === 'end') { t.late = !t.late; return table; } return thing(a);
};
/** One of them, close to. */
const thing = (id: string): Room => function* (s, t) {
  const q = ask(id), met = q.met(t.w), tag = met ? '!' + id : id, kept = t.keep.some(x => bare(x) === id), pushed = t.want.includes(tag); t.late = shift(q); lay(s, t, id);
  const protectedByToken = kept ? { off: 'Take the token back first.' } : {};
  s.note([{ k: 'record', text: outcome(q, t.w) }, { k: 'ask', text: met ? 'Could it have gone the other way?' : q.ask }, ...wanting({ ...t, want: t.want.filter(x => x !== tag), keep: t.keep })]);
  const { a } = yield* s.ask('thing', [
    { id: 'find', say: met ? 'What would have stopped it?' : 'What would it have taken?', on: 'under.desk.river', how: 'turn', ...protectedByToken },
    { id: 'thread', say: 'Follow it back', on: 'under.desk.pin', how: 'pull' },
    { id: 'idea', say: 'I think I know', on: 'under.desk.hands', how: 'hold', ...protectedByToken },
    { id: 'push', say: pushed ? 'Put it back where it was' : met ? 'Push it back over' : 'Push it across', ...(pushed ? {} : { aside: 'And ask for something else with it.' }), on: `under.desk.${id}`, how: pushed ? 'take' : 'put', ...protectedByToken },
    ...(met || kept ? [{ id: 'keep', say: kept ? 'Take the token back' : 'Put a token by it', aside: kept ? undefined : 'It stays as it was, whatever else changes.', on: 'under.desk.token', how: kept ? 'take' : 'put' } as Act] : []),
    { id: 'table', say: 'What else is down here', on: 'me', how: 'look' }, UP,
  ], { self: kept ? 'table' : 'find' });
  if (a === 'up') return { k: 'up' }; if (a === 'table') return table; if (a === 'thread') return thread(id, 0);
  if (a === 'keep') { t.keep = kept ? t.keep.filter(x => bare(x) !== id) : [...t.keep, id]; t.want = t.want.filter(x => x !== tag); s.hear(kept ? 'token' : 'tokenPass'); return thing(id); }
  if (a === 'push') { t.want = pushed ? t.want.filter(x => x !== tag) : including(t, id); s.hear('tokenPass'); return table; }
  t.want = including(t, id); t.guess = t.touch = undefined; return a === 'idea' ? whose : find;
};
/** Who may be asked to do something else. */
const who: Room = function* (s, t) {
  lay(s, t); const all = people(t), old = all.filter(p => theirs(t, p).every(d => d.t < SIX_PM + DAY)), late = all.filter(p => !old.includes(p)), shut = (l: Pid[]) => l.every(p => t.out.has(p));
  s.note([{ k: 'ask', text: 'Who could have done something else?' }, ...(t.out.size ? [{ k: 'keep', text: `${listed([...t.out].map(p => s.name(p)))} did what ${t.out.size > 1 ? 'they' : s.name([...t.out][0])} did.` } as Row] : [])]);
  const { a } = yield* s.ask('who', [
    ...all.map((p): Act => ({ id: `p${p}`, say: t.out.has(p) ? `${s.name(p)}, after all` : `Not ${s.name(p)}`, aside: theirs(t, p).map(d => deed(t, d.key, d.chosen).did).join('. ') + '.', on: `under.desk.p${p}`, how: t.out.has(p) ? 'put' : 'take' })),
    ...(old.length > 1 && late.length ? [{ id: 'old', say: shut(old) ? 'Open the old evening up again' : 'Leave the old evening as it was', on: 'under.desk.end', how: 'put' } as Act, { id: 'late', say: shut(late) ? 'Open that afternoon up again' : 'Leave that afternoon as it was', on: 'under.desk.river', how: 'put' } as Act] : []),
    { id: 'table', say: 'That’ll do', on: 'me', how: 'look' },
  ], { self: 'table' });
  if (a === 'table') return table; const l = a === 'old' ? old : a === 'late' ? late : [Number(a.slice(1))], open = shut(l); for (const p of l) if (open) t.out.delete(p); else t.out.add(p); return who;
};

// ---- other people's questions
const cards: Room = function* (s, t) {
  t.own ??= { want: t.want, keep: t.keep, out: t.out, late: t.late }; t.slip = null; t.words = ''; t.want = []; t.any = []; t.keep = []; t.out = new Set(); t.before = false; fresh(t);
  const all = deck(t); lay(s, t, '', t.w, 'spread'); s.see(`${cap(count(all.length))} bus transfers. Somebody’s written on the back of every one of them, and it’s never the same somebody.`).note([{ k: 'ask', text: 'Who’s still up?' }]);
  const { a } = yield* s.ask('cards', [...all.map((x): Act => ({ id: HAND[x.who], say: s.name(x.who), aside: x.ask, on: `under.desk.s${x.who}`, how: 'look' })), { id: 'table', say: 'Put them back', on: 'me', how: 'put' }], { self: 'table' });
  return a === 'table' ? table : card(all.find(x => HAND[x.who] === a)!);
};
const fresh = (t: Table): void => { t.guess = t.touch = undefined; t.draft = {}; t.found = t.verdict = null; t.other = undefined; t.tie = 0; };
/** One of them, close to. What it was about, and what they'd have asked. */
const card = (x: Slip): Room => function* (s, t) {
  fresh(t); t.slip = x; t.words = x.ask; t.want = [...(x.want ?? [])]; t.any = [...(x.any ?? [])]; t.keep = [...(x.keep ?? [])]; t.out = new Set(x.out); t.before = !!x.before; t.eased = new Set();
  const about = x.over[0] ?? x.any?.[0], go = x.turn; t.late = !!about && shift(ask(about)); lay(s, t, '', t.w, 'held');
  s.note([...(go ? [{ k: 'record', text: deed(t, go.key, t.made.find(d => d.key === go.key)!.chosen).did + '.' } as Row] : x.over.map((id): Row => ({ k: 'record', text: outcome(ask(id), t.w) }))), ...wanting(t)]);
  const { a } = yield* s.ask('card', [
    { id: 'idea', say: 'I think I know', on: 'me', how: 'hold' }, go ? { id: 'see', say: go.say, on: 'me', how: 'turn' } : { id: 'find', say: 'What would it have taken?', on: 'me', how: 'turn' },
    { id: 'cards', say: 'Never mind', on: 'me', how: 'put' },
  ], { self: 'cards' });
  if (a === 'cards') return cards; if (go) { t.draft = { [go.key]: go.to }; return a === 'idea' ? touches(tried) : tried; } return a === 'idea' ? whose : find;
};

// ---- the thread
/** Hand over hand, from how it came out to the first thing it hung on. */
const thread = (id: string, i: number, from = -1): Room => function* (s, t) {
  const q = ask(id), links = q.thread(t.w), x: Link | null = i ? links[i - 1] : null, at = x?.at ?? SEEN[id] ?? id, m = MOMENTS[at], then = x?.t ?? when(at, t.w), before = links[i], knot = (l: Link | undefined) => l ? spot(l.at, t.w) : '', here = tie(at, t.w, then);
  const was = s.stage.place === 'under' || from < 0 ? then : s.world.t, gap = then - was; show(s, t.w, at, then, m.near(t.w, then), false, gap < -DAY ? { title: 'Eighteen years earlier' } : gap > DAY ? { title: 'Eighteen years on' } : {});
  s.set('memory', { on: true }).set('thread', { on: true, at: here, to: knot(before), from: i > 1 ? knot(links[i - 2]) : i ? spot(SEEN[id] ?? id, t.w) : '' }); if (from >= 0) s.hear(i > from ? 'winding' : 'peck');
  const want = t.slip ? t.want : including(t, id);
  const changeable = !t.keep.some(x => bare(x) === id) || !!t.slip;
  const d = x?.key ? t.made.find(y => y.key === x.key) : undefined, first = d ? s.name(d.who) : '', face = d && d.who in s.stage.cast ? `p:${d.who}` : here, rows: Row[] = [{ k: x?.kind ?? 'record', t: Math.round(then), text: x?.say ?? outcome(q, t.w) }]; let told = false;
  for (;;) {
    s.note(told ? [...rows, ...toGoOn(d!, t.w, first)] : rows);
    const { a } = yield* s.ask('thread', [
      ...(before ? [{ id: 'earlier', say: i ? 'And before that?' : 'Why?', on: here, how: 'pull' } as Act] : []),
      ...(d && !told ? [{ id: 'knew', say: `What did ${first} have to go on?`, on: face, how: 'look' } as Act] : []),
      ...(d && changeable && !closed({ ...t, want })(d) ? d.options.filter(o => !o.off && o.id !== d.chosen).map((o): Act => ({ id: `if.${o.id}`, say: `What if ${deed(t, d.key, o.id).had}?`, on: face, how: 'turn' })) : []),
      ...(i ? [{ id: 'later', say: 'Back along it', on: 'me', how: 'pull' } as Act] : []),
      { id: 'desk', say: 'Let go of it', on: 'me', how: 'put' },
    ], { self: before ? 'earlier' : 'desk' });
    if (a === 'knew') { told = true; continue; } if (a === 'earlier') return thread(id, i + 1, i); if (a === 'later') return thread(id, i - 1, i); if (a === 'desk') return t.slip ? card(t.slip) : thing(id);
    t.want = want; t.guess = d!.who; t.touch = undefined; t.draft = { [d!.key]: a.slice(3) }; return tried;
  }
};
/** What this person had in front of them, and what they had no way of seeing. */
function toGoOn(d: Decision, w: World, first: string): Row[] {
  const had = d.knew.map(k => HAD[k] ?? k), hadnt = (HADNT[d.key] ?? []).filter(([codes, , so]) => !codes.some(c => d.knew.includes(c)) && (!so || so(w))).map(x => x[1]), off = d.options.filter(o => o.off);
  return [...(had.length ? [{ k: 'had', text: cap(listed(had)) + '.' } as Row] : []), ...(hadnt.length ? [{ k: 'hadnt', text: `Nobody had told ${first} ${listed(hadnt)}.` } as Row] : []), ...off.map((o): Row => ({ k: 'hadnt', text: `${o.say}. ${o.off}` }))];
}

// ---- somebody's own idea
const whose: Room = function* (s, t) {
  const more = Object.keys(t.draft).length > 0, can = able(t), no = closed(t); if (t.slip && can.length === 1) { if (!more) t.guess = can[0]; return what(can[0]); }
  lay(s, t); s.note([...(more ? drafted(t) : []), { k: 'ask', text: more ? 'And who else?' : 'Whose would it have to be?' }]);
  const { a } = yield* s.ask('whose', [
    ...can.map((p): Act => ({ id: `p${p}`, say: s.name(p), aside: theirs(t, p).filter(d => !no(d) && !(d.key in t.draft)).map(d => deed(t, d.key, d.chosen).did).join('. ') + '.', on: `under.desk.p${p}`, how: 'take' })),
    ...(more ? [] : [{ id: 'nobody', say: nay(t), on: 'me', how: 'wait' } as Act]), { id: 'back', say: 'Never mind', on: 'me', how: 'put' },
  ], { self: 'back' });
  if (a === 'back' && t.slip) return card(t.slip); if (a === 'back') { const one = t.want.length === 1 ? bare(t.want[0]) : ''; t.draft = {}; if (one) t.want = []; return one ? thing(one) : table; } if (a === 'nobody') { t.guess = 0; return find; }
  const p = Number(a.slice(1)); if (!more) t.guess = p; return what(p);
};
const nay = (t: Table): string => t.slip?.no ?? 'Nobody could have';
const drafted = (t: Table): Row[] => Object.entries(t.draft).map(([k, a]) => ({ k: 'changed', text: `What if ${deed(t, k, a).had}?` }));
const what = (p: Pid): Room => function* (s, t) {
  const no = closed(t), one = !!t.slip && able(t).length === 1; lay(s, t); const mine = theirs(t, p).filter(d => !(d.key in t.draft) && !no(d)); s.note([...drafted(t), ...mine.map((d): Row => ({ k: 'record', t: d.t, text: deed(t, d.key, d.chosen).did + '.' }))]);
  const acts = mine.flatMap(d => d.options.filter(o => !o.off && o.id !== d.chosen).map((o): Act => ({ id: `${d.key}=${o.id}`, say: `What if ${deed(t, d.key, o.id).had}?`, on: `under.desk.p${p}`, how: 'turn' })));
  const { a } = yield* s.ask('what', [...acts, ...(one && !Object.keys(t.draft).length ? [{ id: 'nobody', say: nay(t), on: 'me', how: 'wait' } as Act] : []), { id: 'back', say: one ? 'Never mind' : 'Somebody else', on: 'me', how: 'put' }], { self: 'back' }); if (a === 'nobody') { t.guess = 0; return find; } if (a === 'back') return one ? card(t.slip!) : whose;
  const [key, to] = a.split('='); t.draft = { ...t.draft, [key]: to }; return tried;
};
const tried: Room = function* (s, t) { void s; const f = yield* through(attempt(t.game, goals(t), t.draft, { id: t.id }), 'Living it through'); t.found = f; t.verdict = null; t.other = undefined; t.tie = 0; if (t.slip?.turn) keep(t, 'yes', came(t, f)); else if (met(t, f)) keep(t, 'idea', `You had it. ${ifOnly(t, f)}`); note(t, f); return watch(0); };
// ---- a punched transfer
/** What was being asked, all of it, in one breath. */
const posed = (t: Table): string => [...(t.slip ? [t.words] : t.want.map(x => x[0] === '!' ? `${outcome(ask(x), t.w)} Could it have gone the other way?` : ask(x).ask)), ...(t.slip ? added(t) : t.keep).map(x => `And this stays: ${x[0] === '!' ? ask(x).no : ask(x).yes}`)].join(' ');
/** Written down and taken along. None of it is anybody's history, so it goes in none. */
const keep = (t: Table, k: Found['k'], say: string): void => { const q = posed(t); if (t.slip) t.told.add(t.slip.who); if (q) t.game.keep({ k, ...(t.slip ? { who: t.slip.who } : {}), ask: q, say, here: t.id, t: t.w.t }); };
const ifOnly = (t: Table, f: Finding): string => f.changes.length ? `If ${listed([...f.changes].sort((a, b) => a.t - b.t).map(c => deed(t, c.key, c.to).had))}.` : 'Nobody had to do anything.';
/** With nothing to look for, whatever was different is the answer. */
const came = (t: Table, f: Finding): string => { const l = steps(t, f).filter(x => x.k === 'gain' || x.k === 'loss').map(x => x.now); return l.length ? l.slice(0, 3).join(' ') : 'Nothing that’s on the table would have been any different.'; };
const proof = (t: Table, v: Verdict): string => v.checked === 1 ? `There’s only one way it could have gone${leaving(t)}, and it didn’t happen.` : `There are ${count(v.checked)} ways it could have gone${leaving(t)}, and it isn’t in ${v.checked === 2 ? 'either' : 'any'} of them.`;
/** Everything that was wanted came about, and everything that was to stay did. */
const met = (t: Table, f: Finding): boolean => wished(t).length > 0 && wished(t).every(x => f.facts[x]) && t.keep.every(x => f.facts[x]);

// ---- looking for it
const WAYS = ['', 'One thing done differently', 'Two things done differently', 'Three things done differently', 'Four things done differently', 'Five things done differently', 'Six things done differently'];
/** The search says how deep it has got. Here that is said the way it would be said out loud. */
function* through<T>(g: Generator<Work, T, void>, say = ''): Part<T> { for (;;) { const r = g.next(); if (r.done) return r.value; yield { ...r.value, say: say || WAYS[Number(r.value.say)] || 'Looking' }; } }
/** Anything nobody had thought to put on the table gets a place there once it has turned up. */
const note = (t: Table, f: Finding) => { for (const id of [...f.lost, ...f.gained]) if (id[0] !== '!') t.turned.add(id); };
// An expanded search belongs only to this question. A new constraint
// or a different question starts with the phone's usual work allowance.
const find: Room = function* (_s, t) { t.runs = RUNS; return search; };
const moreHistories: Room = function* (_s, t) { t.runs *= 3; return search; };
const search: Room = function* (s, t) {
  void s; t.draft = {}; const v = yield* through(smallest(t.game, goals(t), { want: wished(t), keep: t.keep, fixed: closed(t), halt: t.halt, runs: t.made.filter(d => !closed(t)(d)).length > 8 ? t.runs : Infinity }, undefined, t.id)); if (v.why === 'none') keep(t, t.guess === 0 ? 'idea' : 'no', `${t.guess === 0 ? 'You had it' : 'No'}. ${proof(t, v)}`); else if (v.why === 'found' && t.slip) keep(t, 'yes', `Yes. ${ifOnly(t, v.finding!)}`); t.verdict = v; t.tie = 0; t.other = undefined; t.found = v.finding; if (!v.finding) return none; note(t, v.finding); return watch(0);
};
const ways = (t: Table): Finding[] => t.verdict?.finding ? [t.verdict.finding, ...t.verdict.ties] : t.found ? [t.found] : [];
const MORE: Act = { id: 'more', say: 'Keep looking', on: 'under.desk.river', how: 'turn' };
const none: Room = function* (s, t) {
  lay(s, t);
  const v = t.verdict!;
  if (v.why === 'already' || v.why === 'unsettled' || v.why === 'stale') {
    const text = v.why === 'already' ? 'It happened that way. You don’t have to change a thing.'
      : v.why === 'unsettled' ? 'You haven’t got that far yet. Come back when you have.'
      : 'That history moved on while you were looking. Come back to the table and ask again.';
    s.note([...wanting(t), { k: 'proof', text }]);
    const { a } = yield* s.ask('none', v.why === 'stale' ? [UP] : [
      { id: 'table', say: 'Something else, then', on: 'me', how: 'look' }, UP,
    ], { self: 'up' });
    if (a === 'up') return { k: 'up' };
    if (t.slip) return cards;
    t.want = []; return table;
  }
  const over = !v.exact, shut = t.keep.length > 0 || t.out.size > 0 || t.want.length > 1, rather = t.slip?.rather.filter(r => !t.eased.has(r.id)) ?? [];
  s.note([...wanting(t), over ? { k: 'proof', text: v.checked === 1 ? 'We only looked at this history. There are more to try.' : `${cap(count(v.checked))} histories so far, and none of them does it. There are more.` } : { k: 'proof', text: `No. ${proof(t, v)}` }, ...(t.guess !== undefined && !over && (t.slip || t.guess === 0) ? [{ k: 'guess', text: (t.guess ? s.name(t.guess) : nay(t)) + '.' } as Row] : [])]);
  const { a } = yield* s.ask('none', [
    ...(over ? [MORE] : []),
    ...rather.map((r): Act => ({ id: 'or.' + r.id, say: r.say, on: r.on, how: 'take' })), ...(shut ? [...added(t).map((x): Act => ({ id: 'keep.' + x, say: `What if ${x[0] === '!' ? 'that could change' : NOT[x]}?`, on: `under.desk.${bare(x)}`, how: 'take' })), ...(t.slip ? [] : [...t.out]).map((p): Act => ({ id: 'out.' + p, say: `Ask ${s.name(p)} after all`, on: `under.desk.p${p}`, how: 'put' })), ...(t.want.length > 1 && !t.slip ? t.want.map((x): Act => ({ id: 'want.' + x, say: `Without ${THING[bare(x)].charAt(0).toLowerCase()}${THING[bare(x)].slice(1)}`, on: `under.desk.${bare(x)}`, how: 'take' })) : [])] : []),
    { id: 'why', say: over ? 'What happened here?' : 'Why not?', on: t.slip ? 'me' : 'under.desk.chart', how: 'pull' },
    { id: 'table', say: t.slip ? 'Somebody else’s, then' : 'Something else, then', on: 'me', how: 'look' }, UP,
  ], { self: 'table' });
  // Whichever of them didn't come about has the shorter way to the reason.
  if (a === 'up') return { k: 'up' }; if (a === 'more') return moreHistories; if (a === 'why') { const all = [...t.want, ...t.any]; return thread(bare(all.find(x => ask(x).met(t.w) === (x[0] === '!')) ?? all[0]), 0); } if (a === 'table') { if (t.slip) return cards; t.want = []; return table; } const [k, x] = [a.slice(0, a.indexOf('.')), a.slice(a.indexOf('.') + 1)];
  if (k === 'or') { const r = rather.find(y => y.id === x)!; t.keep = [...(r.keep ?? []), ...added(t)]; t.want = [...(r.want ?? [])]; t.any = [...(r.any ?? [])]; t.out = new Set(r.out); t.before = !!r.before; t.words = r.ask; t.eased.add(r.id); t.guess = undefined; }
  if (k === 'keep') t.keep = t.keep.filter(y => y !== x); if (k === 'out') t.out.delete(Number(x)); if (k === 'want') t.want = t.want.filter(y => y !== x); return find;
};

/** Who was let off, in the proof of it. */
const leaving = (t: Table): string => { const l = [...t.out], left = people(t).filter(p => !t.out.has(p)), name = (p: Pid) => principal(p)?.first ?? t.w.town.person(p)?.first ?? 'somebody'; return t.before ? ' before Etta was born' : !l.length ? '' : l.length > 1 && left.length === 1 ? ` with everybody but ${name(left[0])} left out of it` : ` with ${listed(l.map(name))} left out of it`; };

// ---- two histories, one place to stand
interface Step { k: Row['k']; at?: string; t: number; was: string; now: string; /** An outcome nobody asked for. */ more?: true; /** Wanted, and there both ways. */ kept?: boolean }
/** It was so already. Whatever is new gets looked at first. */
const held = (x: Step) => x.k === 'same' && x.kept === true;
function steps(t: Table, f: Finding): Step[] {
  const a = t.w, b = f.imagined.world, wants = sought(t, f), of = (id: string, more?: true): Step => { const q = ask(id), at = SEEN[id] ?? id, was = outcome(q, a), now = outcome(q, b); return { k: q.met(a) === q.met(b) ? 'same' : q.met(b) ? 'gain' : 'loss', at, t: together(at, a, b), was, now, ...(more ? { more } : {}), kept: q.met(a) && q.met(b) }; };
  const choices = f.changes.map((c): Step => {
    const to = deed(t, c.key, c.to);
    return { k: 'changed', ...(to.at ? { at: to.at, t: together(to.at, a, b) } : { t: c.t }),
      was: deed(t, c.key, c.from).did + '.', now: to.did + '.' };
  });
  // Dell's seat and Kit's token are two different decisions about the
  // same place on the boat. They need not have a decision key in common.
  const seat = t.other && lastSeat(a, b);
  if (seat) choices.push({ k: 'changed', at: 'token', t: together('token', a, b), was: seat.was + '.', now: seat.now + '.' });
  return [
    ...choices.sort((x, y) => x.t - y.t),
    ...wants.map(id => of(id)).sort((x, y) => Number(held(x)) - Number(held(y))),
    // The tie-breaker counts these too. Being late can be the same on
    // both sides while finishing the job that night is different.
    ...[...f.gained, ...f.lost].filter(id => id[0] !== '!' && !wants.includes(id)).map(id => of(id, true)),
  ];
}
const watch = (i: number): Room => function* (s, t) {
  const f = t.found!, b = f.imagined.world, all = steps(t, f).filter(x => x.at); if (!all.length) return after; const x = all[i], from = apart(x.at!, t.w, b), rest = all[i + 1], o = new Scene('bench', b.clone());
  show(o, b, x.at!, x.t, from, true); show(s, t.w, x.at!, x.t, from, true); s.set('memory', { on: true }).set('thread', { on: false });
  t.pair = { k: x.k, t: x.t, stage: o.stage, was: x.was, now: x.now, names: t.other ? ['This one', 'That one'] : ['The way it went', 'The other way'] };
  const { a } = yield* s.ask('watch', [
    { id: 'on', say: !rest ? 'All of it' : rest.k === 'changed' ? 'And then?' : x.k === 'changed' ? 'What came of it?' : 'What else?', on: 'me', how: 'walk' },
    ...(rest?.more && !x.more && !t.other && t.touch === undefined ? [{ id: 'else', say: 'I know who else', on: 'me', how: 'hold' } as Act] : []),
    ...(i ? [{ id: 'back', say: 'Back one', on: 'me', how: 'walk' } as Act] : []), ...(rest ? [{ id: 'all', say: 'Skip to the end', on: 'me', how: 'walk' } as Act] : []),
  ], { self: 'on' });
  return a === 'back' ? watch(i - 1) : a === 'else' ? touches(watch(i + 1)) : a === 'all' || !rest ? after : watch(i + 1);
};
/** Say who else is going to feel it, before anybody shows you. */
const touches = (then: Room): Room => function* (s, t) {
  const wants = sought(t, t.found), all = asked(t).filter(q => !q.quiet && !wants.includes(q.id)), here = all.filter(q => shift(q) === t.late); lay(s, t); s.note([{ k: 'ask', text: t.found ? 'What else would be different?' : 'What would be different?' }]);
  const { a } = yield* s.ask('touches', [...here.map((q): Act => ({ id: q.id, say: THING[q.id], aside: outcome(q, t.w), on: `under.desk.${q.id}`, how: 'look' })), ...(all.length > here.length ? [{ id: 'end', say: t.late ? 'Something on the old evening' : 'Something eighteen years along', on: 'under.desk.end', how: 'walk' } as Act] : []), { id: 'nothing', say: 'Nothing', on: 'me', how: 'wait' }, { id: 'skip', say: 'Just show me', on: 'me', how: 'look' }], { self: 'skip' });
  if (a === 'end') { t.late = !t.late; return touches(then); } t.touch = a === 'skip' ? '' : a; return then;
};

// ---- what it comes to
const after: Room = function* (s, t) {
  const f = t.found!, b = f.imagined.world, wants = sought(t, f), all = steps(t, f), all2 = asked(t).filter(q => loud(q) && q.settled(b)), moved = new Set([...f.gained, ...f.lost]), reach = new Set(f.changes.flatMap(c => t.made.find(d => d.key === c.key)?.touches ?? []));
  const done = !t.other && met(t, f), some = wished(t).length > 0, gain = all.filter(x => x.k === 'gain'), loss = all.filter(x => x.k === 'loss'), same = all2.filter(q => !moved.has(q.id) && !wants.includes(q.id)), home = wants[0] ? shift(ask(wants[0])) : t.late, neutral = [same.filter(q => shift(q) === home && q.touches.some(x => reach.has(x))), same.filter(q => shift(q) === home), same].find(l => l.length)?.[0];
  const took = f.changes.map(c => deed(t, c.key, c.to).took).filter((x, i, l): x is string => !!x && l.indexOf(x) === i), first = wants[0] ?? f.gained.find(x => x[0] !== '!') ?? f.lost.find(x => x[0] !== '!'); if (first) t.late = shift(ask(first)); lay(s, t, '', b);
  const broken = t.other ? [] : t.keep.filter(x => !f.facts[x]);
  const release = added(t).filter(x => broken.includes(x));
  const incomplete = t.verdict?.why === 'budget';
  const rows: Row[] = [
    ...(incomplete ? [{ k: 'proof', text: 'This way works. There are more to try. Another might cost less.' } as Row] : []),
    ...broken.map((x): Row => ({ k: 'keep', text: `You asked to keep this. ${x[0] === '!' ? ask(x).no : ask(x).yes}` })),
    ...all.filter(x => x.k === 'changed').map((x): Row => ({ k: 'changed', text: x.now })), ...(all.some(x => x.k === 'changed') ? [] : [{ k: 'same', text: 'The choices these evenings shared went the same way.' } as Row]),
    ...(f.unavailable ?? []).map((c): Row => ({ k: 'proof', text: c.key === 'kit/token' && b.story.choices.seat === 'give'
      ? 'With Dell on the pier, Kit didn’t have to choose who got the token.'
      : `What if ${deed(t, c.key, c.to).had}? That choice never came up.` })),
    ...all.filter(x => x.k === 'same' && !held(x)).map((x): Row => ({ k: 'same', text: x.now })), ...gain.map((x): Row => ({ k: 'gain', text: x.now })), ...all.filter(held).map((x): Row => ({ k: 'same', text: x.now })), ...loss.map((x): Row => ({ k: 'loss', text: x.now })),
    ...(loss.length || !gain.length ? [] : [{ k: 'loss', text: 'Nothing that’s on this table.' } as Row, ...took.map((x): Row => ({ k: 'took', text: x }))]),
    ...(neutral ? [{ k: 'same', text: outcome(neutral, b) } as Row] : []), ...guessed(s, t, f),
  ];
  let extra: Row[] = [], how = false, shook = false; const ties = ways(t).length - 1;
  for (;;) {
    s.note(extra.length ? extra : rows); const lost = f.lost.filter(id => id[0] !== '!' && !wants.includes(id)).slice(0, 3);
    const { a } = yield* s.ask('after', [
      { id: 'in', say: t.other ? 'Go and live in that one' : 'Walk into this one', aside: 'The one you’re in stays as it was.', on: 'under.desk.river', how: 'walk', weigh: true,
        ...(broken.length ? { off: release.length ? 'Take the token back first.' : 'That breaks a promise on the slip.' } : {}) },
      ...release.map((x): Act => ({ id: 'release.' + x, say: 'Take the token back', aside: outcome(ask(x), t.w), on: `under.desk.${bare(x)}`, how: 'take' })),
      ...(incomplete ? [MORE] : []),
      ...(!t.other && !t.verdict && some && (!done || f.changes.length > 1) ? [{ id: 'find', say: done ? 'Could it be done with less?' : 'What would it have taken?', on: 'under.desk.chart', how: 'turn' } as Act] : []),
      ...(!t.other && done ? lost.map((id): Act => ({ id: 'not.' + id, say: `Not if ${NOT[id]}`, on: `under.desk.${id}`, how: 'put' })) : []),
      ...(ties > 0 ? [{ id: 'tie', say: 'There’s another way', aside: ties > 1 ? `${cap(count(ties))} more need as few.` : 'It needs as few.', on: 'under.desk.other', how: 'turn' } as Act] : []),
      ...(!t.verdict && !t.other && able(t).length ? [{ id: 'and', say: t.slip && t.out.size > 1 ? 'And what else?' : 'And if somebody else had, too', on: 'under.desk.hands', how: 'take' } as Act] : []),
      ...(t.verdict && !how ? [{ id: 'how', say: 'How do you know?', on: 'under.desk.chart', how: 'look' } as Act] : []), ...(done && !shook ? [{ id: 'shake', say: 'Would it work every time?', on: 'under.desk.hands', how: 'turn' } as Act] : []), ...(extra.length ? [{ id: 'sum', say: 'What came of it', on: 'under.desk.chart', how: 'look' } as Act] : []),
      // Three people were on that bus for the train, and one of them can be stood next to. Closer than that.
      ...(moved.has('train') ? [{ id: 'shore', say: 'Be one of the three', aside: 'Teo Lisk, with half a sandwich', on: t.late ? 'under.desk.end' : 'under.desk.train', how: 'walk' } as Act] : []),
      { id: 'again', say: 'Show me again', on: 'me', how: 'look' }, { id: 'leave', say: 'Leave it as it was', on: 'me', how: 'put' },
    ], { self: 'leave' });
    if (a === 'shore') { yield* shore(s, b); return after; }
    if (a === 'more') return moreHistories;
    if (a === 'in') return t.other ? { k: 'visit', id: t.other } : { k: 'in', imagined: f.imagined };
    if (a === 'how') { how = true; extra = receipt(t); continue; } if (a === 'sum') { extra = []; how = shook = false; continue; }
    if (a === 'shake') { shook = true; const r = yield* through(shaken(t.game, goals(t), [...wished(t), ...t.keep], Object.fromEntries(f.changes.map(c => [c.key, c.to])), SHOCKS.map(x => x.bend), t.id), 'A slightly different evening'); extra = shaky(r); continue; }
    if (a === 'tie') { t.tie = (t.tie + 1) % ways(t).length; t.found = ways(t)[t.tie]; note(t, t.found); return watch(0); }
    if (a === 'again') return watch(0); if (a === 'find') return find; if (a === 'and') return whose;
    if (a.startsWith('release.')) { t.keep = t.keep.filter(x => x !== a.slice(8)); s.hear('token'); return after; }
    if (a.startsWith('not.')) { t.keep = [...t.keep, a.slice(4)]; return find; }
    if (t.slip) return cards; const one = !t.other && t.want.length === 1 && !t.keep.length ? bare(t.want[0]) : ''; t.draft = {}; t.other = undefined; t.found = null; t.verdict = null; if (one) t.want = []; return one ? thing(one) : table;
  }
};
/** Said back, and left at that. */
function guessed(s: Scene, t: Table, f: Finding): Row[] {
  if (t.other) return []; const out: Row[] = []; void f; if (t.guess !== undefined && t.verdict) out.push({ k: 'guess', text: (t.guess ? s.name(t.guess) : nay(t)) + '.' }); if (t.touch) out.push({ k: 'guess', text: t.touch === 'nothing' ? 'Nothing else.' : THING[t.touch] + '.' }); return out;
}
/** Why anybody should believe it. */
function receipt(t: Table): Row[] {
  const v = t.verdict!, n = v.changes ?? v.layers.length - 1, hits = 1 + v.ties.length, p = (text: string): Row => ({ k: 'proof', text }), WITH = ['', 'One thing', 'Two things', 'Three things', 'Four things', 'Five things', 'Six things', 'Seven things'];
  return [
    p(`${cap(count(v.checked))} histories, each one lived through from the beginning.`),
    ...v.layers.slice(1).map((x, i) => p(`${WITH[i + 1] ?? cap(count(i + 1)) + ' things'} done differently: ${x === 1 ? 'one way' : `${count(x)} ways`}. ${i + 1 < n ? 'None of them does it.' : v.exact ? x === 1 ? 'That’s the one.' : hits === 1 ? 'One of them does it.' : `${cap(count(hits))} of them do it.` : `${cap(count(hits))} ${hits === 1 ? 'does' : 'do'} it so far. There were more to try.`}`)),
    ...(v.ties.length ? [p(v.exact ? 'When two need as few, the one that costs least comes first.' : 'Of the ones we’ve seen, the one that costs least comes first.')] : []), ...(n > 1 && v.needed.every(Boolean) ? [p(`Take back ${n === 2 ? 'either one' : 'any of them'} and it doesn’t happen.`)] : []),
    p('Everybody else did what they did before. If they couldn’t, they did what they’d usually do.'),
  ];
}
const shaky = (r: { held: number; of: number; broke: number[] }): Row[] => [{ k: 'proof', text: `${cap(count(r.of))} evenings, each a little different. It worked in ${r.held === r.of ? 'all of them' : r.held ? count(r.held) : 'none'}.` }, ...(r.held && r.broke.length ? [{ k: 'proof', text: `Not with ${listed(r.broke.slice(0, 3).map(i => SHOCKS[i].say))}.` } as Row] : [])];

// ---- another evening that somebody really lived
const evenings: Room = function* (s, t) {
  lay(s, t); s.note([{ k: 'ask', text: 'Which one?' }]); const all: { id: string; w: World; say: string }[] = [], list = t.game.list().filter(h => h.id !== t.id), here = t.game.here;
  for (const [i, h] of list.entries()) { yield { k: 'work', done: i, of: list.length, say: 'Finding the others' }; yield* through(t.game.visit(h.id), 'Finding the others'); const w = t.game.world; t.game.here = here; all.push({ id: h.id, w, say: h.name || called(t, w) }); }
  const { a } = yield* s.ask('evenings', [...all.map((x, i): Act => ({ id: x.id, say: x.say, ...(all.findIndex(y => y.say === x.say) !== i ? { aside: 'Another one' } : {}), on: `under.desk.h${i}`, how: 'put' })), { id: 'back', say: 'Never mind', on: 'me', how: 'look' }], { self: 'back' });
  const x = all.find(y => y.id === a); if (!x) return table; const facts: Record<string, boolean> = {}, both = OUTCOMES.filter(q => q.settled(t.w) && q.settled(x.w)); for (const q of both) facts[q.id] = q.met(x.w);
  t.found = { changes: parted(t.w, x.w), facts, lost: both.filter(q => q.met(t.w) && !q.met(x.w)).map(q => q.id), gained: both.filter(q => !q.met(t.w) && q.met(x.w)).map(q => q.id), imagined: { world: x.w, changes: {}, log: [], stops: [], from: x.id } }; t.other = x.id; t.verdict = null; t.tie = 0; note(t, t.found); return watch(0);
};
/** Whatever was settled in both, and not the same way. */
const parted = (a: World, b: World): Change[] => a.decisions.flatMap(d => { const e = b.decisions.find(x => x.key === d.key); return e && e.chosen !== d.chosen ? [{ key: d.key, ask: d.ask, who: d.who, t: d.t, from: d.chosen, to: e.chosen }] : []; });
function lastSeat(a: World, b: World) {
  // When both evenings belong to Dell, parted() already compares his answer.
  const seat = (w: World) => w.decisions.find(x => x.key === 'beside/seat');
  const one = seat(a), two = seat(b);
  if (!!one === !!two || (one ?? two)?.chosen !== 'up') return;
  const carrier = (w: World) => w.decisions.find(x => x.key === 'kit/token');
  const x = one ?? carrier(a), y = two ?? carrier(b);
  if (x && y) return { was: DEEDS[x.key][x.chosen].did, now: DEEDS[y.key][y.chosen].did };
}
const called = (t: Table, w: World): string => {
  const changes = parted(t.w, w), c = changes.find(x => DEEDS[x.key]);
  const did = c ? DEEDS[c.key][c.to].did : lastSeat(t.w, w)?.now;
  if (did) return `The one where ${did}`;
  const first = changes[0];
  return first ? `The one where ${deed(t, first.key, first.to).did}` : 'One very like it';
};

// ---- running it
/** Everybody who had a part in either end of it, for the shelf of ready-made questions. */
export const PEOPLE = { NELL, KIT, RUTH, DELL, HOLLIS, WREN } as const;
export { OLD_EVENING };
/**
 * Somebody at the table. Answers come in and pictures go out exactly as they
 * do from the game, but none of it is in anybody's log.
 */
export class Desk {
  private s: Scene; private t: Table; private going!: Part<Leave>; private waiting: Ask | null = null; private game: Game; private laid: Laid; view!: View;
  /** Somebody has had enough of looking. */ halted = false;
  constructor(game: Game, laid: Laid = {}) {
    this.game = game; this.laid = laid; const w = game.lived(); this.s = new Scene('bench', w.clone());
    this.t = { game, id: game.here, w, made: [], want: [...(laid.want ?? [])], keep: [...(laid.keep ?? [])], out: new Set(laid.out), late: false, draft: {}, found: null, verdict: null, tie: 0, pair: null, halt: () => this.halted, turned: new Set(), runs: RUNS, slip: null, words: '', any: [], before: false, eased: new Set(), own: null, told: new Set() };
  }
  /** Back from wherever a loose end went. The table is as it was left. */
  *again(): Generator<Work, View, void> { this.s = new Scene('bench', this.t.w.clone()); this.t.pair = null; this.sit(table); const v = yield* this.run(this.going.next()); if ('k' in v) throw new Error('Nobody sat down'); return v; }
  /** Whether there is anything on the table yet. */
  static ready(w: World): boolean { return OUTCOMES.some(q => q.settled(w)); }
  *open(): Generator<Work, View, void> {
    const t = this.t, { at } = this.laid, over = OUTCOMES.filter(q => q.settled(t.w)); if (!over.length) throw new RangeError('Nothing has come of it yet'); t.late = over.some(shift);
    t.made = (yield* this.game.imagine({}, w => over.every(q => q.settled(w)), { id: t.id })).world.decisions.filter(d => !outside(d));
    // Whatever's been answered about this history before has been punched already.
    for (const f of this.game.found) if (f.here === t.id && deck(t).some(x => x.who === f.who && [x.ask, ...x.rather.map(r => r.ask)].some(q => f.ask.startsWith(q)))) t.told.add(f.who!);
    const s = this.s, room: Room = at && over.some(q => q.id === at) ? thing(at) : table; s.see('A table on the bed of the river, with the chart of the Cut on it. Whatever got across is standing on the town side. Whatever didn’t is still on the yard side, with a lamp let down over it.');
    this.sit(room as Room); const v = yield* this.run(this.going.next()); if ('k' in v) throw new Error('Nobody sat down'); return v;
  }
  private sit(first: Room): void { const s = this.s, t = this.t; let room: Room | Leave = first; this.going = (function* (): Part<Leave> { while (typeof room === 'function') room = yield* room(s, t); return room; })(); }
  *answer(a: string): Generator<Work, View | Leave, void> {
    const act = this.waiting?.acts.find(x => x.id === a); if (!act) throw new RangeError(`There is no "${a}" here`); if (act.off) throw new RangeError(act.off); this.halted = false; 
    // Whatever goes wrong while it looks, the table is still there afterwards.
    try { return yield* this.run(this.going.next({ a })); } catch (x) { this.t.pair = null; this.sit(table); yield* this.run(this.going.next()); throw x; }
  }
  private *run(r: IteratorResult<Ask | Work, Leave>): Generator<Work, View | Leave, void> {
    for (;;) { if (r.done) return r.value; if (r.value.k === 'work') { yield r.value; r = this.going.next(); continue; } this.waiting = r.value; return this.view = this.shown(r.value); }
  }
  private shown(ask: Ask): View {
    const s = this.s, t = this.t, v: View = { scene: 'bench', key: ask.key, who: s.stage.you.pid, t: s.world.t, beats: s.beats, stage: structuredClone(s.stage), acts: ask.acts, ...(t.pair ? { pair: t.pair } : {}) }; s.beats = []; t.pair = null; return v;
  }
}
export type { Reply };
