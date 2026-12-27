// Things that came about or did not, and could be asked about afterwards. Each
// has something you can put your finger on, a way to tell, and a thread back.
import { ARI, DELL, HOLLIS, JO, KIT, NELL, RUTH, SIX_PM, went, WREN } from '../core/evening.ts';
import type { Goal } from '../core/butterfly.ts';
import type { Pid } from '../core/cast.ts';
import { clockText } from '../core/clock.ts';
import { SHIFT, type Job } from '../core/shift.ts';
import type { World } from '../core/world.ts';
import { handedFrom, planned as afternoon, THREE_PM } from './hangar.ts';
import { minutesOf } from './tell.ts';

/** One step back along the thread. A record happened. A belief is only what somebody thought. A rule is how the thing works. */
export interface Link { who: Pid; t: number; say: string; /** The commitment behind it, when somebody could have done otherwise. */ key?: string; kind: 'record' | 'belief' | 'rule'; /** The place it is tied to, by moment. */ at: string }
export interface Question extends Goal {
  /** The object on the bench. */
  sign: string;
  /** As a question. */
  ask: string;
  yes: string; no: string;
  /** What to say instead when the plain no isn't quite what happened. */
  but?: (w: World) => string | undefined;
  /** Kept off the opening table until somebody pins it or a comparison changes it. */
  quiet?: boolean;
  thread: (w: World) => Link[];
}
const f = (w: World, k: string) => w.story.flags[k] === true, ev = (w: World) => w.story.evening!, six = (t: number) => clockText(t).replace(/ [ap]m$/, '');
const night = (w: World) => ev(w) !== null, shifted = (w: World) => f(w, 'w18.done');

// ---- the old evening
const bell = (w: World): Link => ({ at: 'bell', who: NELL, t: ev(w).ferryLeft, key: 'nell/bell', kind: 'record', say: ev(w).late ? `Nell held the boat until ${six(ev(w).ferryLeft)} for two people behind a train.` : `Nell rang off at ${six(ev(w).ferryLeft)}, on time.` });
const off = (w: World) => ev(w).stayed[0] === DELL;
const token = (w: World): Link => off(w) ? { at: 'token', who: DELL, t: SIX_PM + 14, key: 'beside/seat', kind: 'record', say: 'Kit had one token between two people. Dell Quarles had a seat he’d already paid for, and he got off.' } : ({ at: 'token', who: KIT, t: SIX_PM + 14, key: 'kit/token', kind: 'record', say: ev(w).crossed === KIT ? 'Kit had one token between two people, and used it.' : 'Kit had one token between two people, and put it in Jo’s hand.' });
const gate = (w: World): Link => ({ at: 'gate', who: RUTH, t: SIX_PM + 18, key: 'ruth/gate', kind: 'record', say: ev(w).busLeft > SIX_PM + 20 ? `At 6:18 Ruth told the station ${six(ev(w).busLeft)}, and held the bus.` : `At 6:18 Ruth told the station ${six(ev(w).busLeft)}, and after that the bus had to go.` });
const homeward = (who: Pid, place: string) => (w: World): Link[] => {
  const e = ev(w), over = went(e, who), name = who === KIT ? 'Kit' : 'Jo', out: Link[] = [];
  if (over) out.push({ at: 'ramp', who, t: e.crossedAt, kind: 'record', say: `${name} came up the ramp at ${six(e.crossedAt)}. ${place} is two minutes from the ramp, and it was all over at 6:25.` }, { at: 'crossing', who, t: e.ride === 'ferry' ? e.ferryLeft + 5 : SIX_PM + 24, kind: 'rule', say: e.ride === 'ferry' ? 'The ferry takes nine minutes.' : 'By then there was only the launch, and the launch takes sixteen.' });
  else { if (who === KIT && e.ferryIn < SIX_PM + 25) out.push({ at: 'story', who: WREN, t: e.ferryIn, kind: 'belief', say: 'Wren heard the Soonest come in. As far as she knew, he was on it.' }); out.push({ at: 'stranded', who, t: SIX_PM + 25, kind: 'record', say: `${name} was still on the yard side.` }, { at: 'stranded', who, t: SIX_PM + 25, kind: 'rule', say: 'There was one place left on the boat, and one token between them.' }); }
  out.push(token(w), bell(w)); return out;
};
const EVENING: Question[] = [
  { id: 'story', sign: 'heron', ask: 'Could Kit have been home for the story?', yes: 'Kit got there before the lamp went out.', no: 'The lamp went out at 6:25 and Kit wasn’t there.', touches: ['home'], settled: night, met: w => ev(w).story, thread: homeward(KIT, 'Home') },
  { id: 'robotics', sign: 'collar', ask: 'Could Jo have been there when it started?', yes: 'Jo was standing where Pim could see her.', no: 'Pim looked for Jo, and then she started anyway.', touches: ['club'], settled: night, met: w => ev(w).club, thread: homeward(JO, 'The hall') },
  { id: 'ari', sign: 'sock', ask: 'Could Ari have made his first night?', yes: 'Ari got to work in one good sock.', no: 'Ari was two minutes behind the bus.', touches: ['ari', 'bus'], settled: night, met: w => ev(w).ari, thread: w => [{ at: 'ari', who: ARI, t: SIX_PM + 22, kind: 'record', say: 'Ari ran out into the square at 6:22 in one boot.' }, gate(w)] },
  { id: 'train', sign: 'strip', ask: 'Could all three have caught the train?', yes: 'Three people caught the 6:31.', no: 'Three people stood on the platform and looked at where the 6:31 had been.', touches: ['train', 'bus'], settled: night, met: w => ev(w).three === 3, thread: w => [{ at: 'station', who: RUTH, t: ev(w).stationAt, kind: 'record', say: `The bus got to the station at ${six(ev(w).stationAt)}. The train went at 6:31.` }, { at: 'landing', who: RUTH, t: ev(w).busLeft, kind: 'rule', say: 'It’s ten minutes to the station, and trains don’t wait.' }, gate(w)] },
  { id: 'bus', sign: 'timetable', ask: 'Could all six have caught the bus?', yes: 'Six people off the ferry caught the bus.', no: 'Six people came up the ramp and there wasn’t a bus.', but: w => off(w) ? ev(w).six ? 'Five of them caught it. Dell was on the other side of the river.' : 'Five people came up the ramp and there wasn’t a bus.' : undefined, touches: ['bus', 'ferry'], settled: night, met: w => ev(w).six === 6, thread: w => [{ at: 'landing', who: RUTH, t: Math.max(ev(w).busLeft, ev(w).ferryIn), kind: 'record', say: `The Soonest touched at ${six(ev(w).ferryIn)}. The bus went at ${six(ev(w).busLeft)}.` }, bell(w), gate(w)] },
  { id: 'kitHome', quiet: true, sign: 'heron', ask: 'Could Kit have slept at home?', yes: 'Kit slept in his own bed.', no: 'Kit slept at the yard under other people’s coats.', touches: ['home'], settled: night, met: w => went(ev(w), KIT), thread: w => [token(w)] },
  { id: 'joHome', quiet: true, sign: 'collar', ask: 'Could Jo have slept at home?', yes: 'Jo slept in her own bed.', no: 'Jo slept at the yard under other people’s coats.', touches: ['club'], settled: night, met: w => went(ev(w), JO), thread: w => [token(w)] },
];

// ---- the first shift
const clock = (m: number) => six(THREE_PM + m);
const NAME: Record<Job, string> = { freight: 'the island plane', show: 'the yellow one', workshop: 'Etta’s lesson' };
const order = (w: World): Link => { const j = afternoon(w).jobs.map(x => NAME[x.id]); return { at: 'order', who: WREN, t: THREE_PM, key: 'wren18/first', kind: 'record', say: `Wren put ${j[0]} on the jig first. It only turns one way, so then it was ${j[1]}, and then ${j[2]}.` }; };
const help = (w: World): Link => ({ at: 'help', who: WREN, t: THREE_PM + 10, key: 'wren18/bench', kind: 'record', say: w.story.flags['w18.bench'] === 'workshop' ? 'Wren’s spare twenty minutes went to Etta.' : `Wren’s spare twenty minutes went to ${NAME[w.story.flags['w18.bench'] as Job]}.` });
/** Everybody’s first idea, and some afternoons it’s even true. */
const looked = (w: World): Link => w.story.flags['w18.look'] === 'quick' ? { at: 'queue', who: HOLLIS, t: THREE_PM + 60, key: 'wren18/hollis', kind: 'record', say: 'Hollis looked at everything for five minutes less than he’d have liked.' } : { at: 'queue', who: WREN, t: THREE_PM + 60, key: 'wren18/hollis', kind: 'belief', say: 'Wren thought it was Hollis. She’d asked him if he could look faster.' };
const stayed = (w: World): Link => ({ at: 'stayed', who: WREN, t: THREE_PM + afternoon(w).leaveBy, key: 'wren18/until', kind: 'record', say: w.story.flags['w18.until'] === 'home' ? `At ${clock(afternoon(w).leaveBy)} Wren hung the coat up and ran.` : `At ${clock(afternoon(w).leaveBy)} Wren stayed.` });
/** What the old evening had to do with how long a thing took. */
const inherited = (w: World, id: Job): Link[] => {
  const h = handedFrom(w), n = SHIFT.fit;
  if (id === 'freight') return h.hands ? [{ at: 'pair', who: ARI, t: THREE_PM + 5, kind: 'rule', say: 'Ari and Jo did it together, in an hour.' }, { at: 'ari', who: ARI, t: SIX_PM + 22, kind: 'record', say: 'He’d have quit the first week, he says. But he made his first night, so he had to go back for a second.' }, gate(w)] : [{ at: 'pair', who: JO, t: THREE_PM + 5, kind: 'rule', say: `Jo did it by herself. That’s ${minutesOf(n.freightAlone)}. Two people do it in an hour.` }, { at: 'ari', who: ARI, t: SIX_PM + 22, kind: 'record', say: 'The other person would have been Ari Tarrant. He missed his first night, and never went back to ask for another.' }, gate(w)];
  if (id === 'show') return [{ at: 'reamer', who: HOLLIS, t: THREE_PM + 5, kind: 'rule', say: h.tool ? 'Cass brought the good reamer, thirty miles on the train.' : 'The reamer was older than Wren. The good one’s in a shop thirty miles inland, and nobody here knows anybody there.' }, { at: 'station', who: RUTH, t: SIX_PM + 31, kind: 'record', say: h.tool ? 'Cass knows that shop because once, on the 6:31, they had a case on their knees and a tie on.' : 'Cass was meant to meet them once. There was a case, and a tie, and no train.' }, gate(w)];
  const how = { kit: 'She had it from her dad, on the kitchen table, before she could read.', jo: 'She had it from Jo, who never told her anything.', book: 'She had it from a drawing.', own: 'She’d worked it out alone, from pictures of somebody’s hands.' }[h.lesson];
  return [{ at: 'lesson', who: WREN, t: THREE_PM + 5, kind: 'rule', say: `Wren can teach a bellcrank in ${minutesOf(n.lesson[h.lesson])}. ${how}` }, token(w), bell(w)];
};
/** Everything that was in front of it, in order, back to the start of the shift. */
const lateness = (id: Job, due: number | null) => (w: World): Link[] => {
  const s = afternoon(w), me = s.jobs.findIndex(j => j.id === id), j = s.jobs[me], out: Link[] = [], cut = j.finish > s.cutoff;
  out.push({ at: 'signed', who: HOLLIS, t: THREE_PM + Math.min(j.finish, s.cutoff), kind: 'record', say: cut ? `It would have been ${clock(j.finish)} before Hollis could sign for ${NAME[id]}. Nobody was there.` : `Hollis signed for ${NAME[id]} at ${clock(j.finish)}.${due === null ? '' : ` It was wanted at ${clock(due)}.`}` });
  if (cut) out.push(stayed(w)); if (due !== null && (cut || j.finish > due || w.story.flags['w18.look'] === 'quick')) out.push(looked(w));
  if (j.check > j.end) out.push({ at: 'queue', who: HOLLIS, t: THREE_PM + j.end, kind: 'rule', say: `It came off the jig at ${clock(j.end)} and waited. Hollis was still looking at ${NAME[s.jobs[me - 1].id]}. He looks at one thing at a time.` });
  if (me) out.push(order(w)); out.push(help(w)); for (let i = me; i >= 0; i--) out.push(...inherited(w, s.jobs[i].id)); return once(out);
};
const once = (l: Link[]): Link[] => l.filter((x, i) => l.findIndex(y => y.say === x.say) === i);
const boat = (w: World): Link[] => { const van = handedFrom(w).van; return [{ at: 'boat', who: WREN, t: THREE_PM + afternoon(w).leaveBy, kind: 'rule', say: van ? 'The six have a boat of their own. It goes at twenty-five to.' : 'After the twenty past five there’s nothing until ten past six.' }, { at: 'landing', who: NELL, t: Math.max(ev(w).busLeft, ev(w).ferryIn), kind: 'record', say: van ? 'It’s Dell and Mags and Osric and Lottie and Emmett and Priya. Once they all caught the same bus, and got talking.' : off(w) && ev(w).six ? 'Five of the six caught the same bus once. The other one was drumming on a pier.' : 'Six people once missed the same bus. They walked home in six directions.' }, bell(w), gate(w)]; };
const HANGAR: Question[] = [
  { id: 'freight', sign: 'label', ask: 'Could the island plane have gone at five?', yes: 'The island plane went at five.', no: 'The island plane was still here in the morning.', touches: ['floor'], settled: shifted, met: w => f(w, 'w18.freight'), thread: lateness('freight', SHIFT.freightDue) },
  { id: 'show', sign: 'propeller', ask: 'Could the yellow one have been ready at quarter past?', yes: 'The yellow one went at quarter past.', no: 'The man who came for the yellow one went home on the bus.', touches: ['floor'], settled: shifted, met: w => f(w, 'w18.show'), thread: lateness('show', SHIFT.showDue) },
  { id: 'apprentice', sign: 'ring', ask: 'Could Etta have signed for it herself?', yes: 'Etta signed her own name, and Hollis rubbed out the ring.', no: 'There’s still a ring on the paper.', touches: ['floor', 'teach'], settled: shifted, met: w => f(w, 'w18.trained'), thread: w => [help(w), ...lateness('workshop', null)(w)] },
  { id: 'child', sign: 'chair', ask: 'Could she have been there?', yes: 'Wren turned the crank.', no: 'An empty folding chair.', touches: ['floor', 'fair'], settled: shifted, met: w => f(w, 'w18.fair'), thread: w => { const s = afternoon(w), left = s.jobs.filter(j => j.finish > s.leaveBy).map(j => NAME[j.id]); return [...(s.atFair ? [] : [{ at: 'child', who: KIT, t: THREE_PM + 180, kind: 'belief', say: 'Kit thought she was on her way. He wouldn’t let anybody sit in the chair.' } as Link]), stayed(w), { at: 'order', who: WREN, t: THREE_PM + s.leaveBy, kind: 'record', say: left.length ? `There was still ${left.join(' and ')} to do.` : 'There was nothing left on the board.' }, ...boat(w), order(w), help(w)]; } },
  { id: 'freightReady', quiet: true, sign: 'label', ask: 'Could the island plane have been finished that night?', yes: 'The island plane was finished that night.', no: 'The island plane wasn’t finished.', touches: ['floor'], settled: shifted, met: w => f(w, 'w18.freightReady'), thread: lateness('freight', null) },
  { id: 'showReady', quiet: true, sign: 'propeller', ask: 'Could the yellow one have been finished that night?', yes: 'The yellow one was finished that night.', no: 'The yellow one wasn’t finished.', touches: ['floor'], settled: shifted, met: w => f(w, 'w18.showReady'), thread: lateness('show', null) },
  { id: 'workshop', quiet: true, sign: 'ring', ask: 'Could Etta’s lesson have been finished that night?', yes: 'Etta had her lesson.', no: 'Etta’s lesson had to wait.', touches: ['floor', 'teach'], settled: shifted, met: w => f(w, 'w18.workshop'), thread: lateness('workshop', null) },
];
/** In the study's own order, which is also how ties are listed. */
export const QUESTIONS: readonly Question[] = ['freight', 'show', 'apprentice', 'child', 'story', 'robotics', 'ari', 'train', 'bus', 'freightReady', 'showReady', 'workshop', 'kitHome', 'joHome'].map(id => { const q = [...HANGAR, ...EVENING].find(x => x.id === id)!; return { ...q, thread: (w: World) => once(q.thread(w)) }; });
/** Things nobody in the study ever thought to ask about. */
const OTHERS: Question[] = [
  { id: 'band', quiet: true, sign: 'sticks', ask: 'Could Dell have played at seven?', yes: 'Dell played at seven.', no: 'They used the machine.', but: w => off(w) && (w.story.arg.seven as unknown[] | undefined)?.length ? 'They used the machine. Dell played at seven, on a pier.' : undefined, touches: ['band', 'bus', 'ferry'], settled: night, met: w => ev(w).six > 0 && !off(w), thread: w => off(w) ? [{ at: 'band', who: DELL, t: SIX_PM + 60, kind: 'record', say: 'At seven he was on the wrong side of the river.' }, token(w), bell(w)] : [{ at: 'landing', who: DELL, t: Math.max(ev(w).busLeft, ev(w).ferryIn), kind: 'record', say: `The Soonest touched at ${six(ev(w).ferryIn)}. The bus went at ${six(ev(w).busLeft)}, and he was ${ev(w).six ? 'on it' : 'on the ramp'}.` }, bell(w), gate(w)] },
  { id: 'sound', quiet: true, sign: 'pencil', ask: 'Could Hollis have looked at everything?', yes: 'Hollis had looked at everything he signed for.', no: 'Hollis signed for tail pins he hadn’t looked at.', touches: ['floor'], settled: shifted, met: w => w.story.flags['w18.look'] !== 'quick', thread: w => [looked(w), { at: 'queue', who: HOLLIS, t: THREE_PM + 60, kind: 'rule', say: 'It takes as long as it takes. He can do it quicker by not doing all of it.' }] },
];
/** Everything that can be asked about, and so everything that can be lost by asking. */
export const OUTCOMES: readonly Question[] = [...QUESTIONS, ...OTHERS.map(q => ({ ...q, thread: (w: World) => once(q.thread(w)) }))];
/** What did come of it, in one line. */
export const outcome = (q: Question, w: World): string => q.met(w) ? q.yes : q.but?.(w) ?? q.no;
export const question = (id: string): Question | undefined => OUTCOMES.find(q => q.id === id);
/** Old commitments, for anyone who wants the evening left as it was. */
export const OLD_EVENING = ['nell/bell', 'kit/token', 'ruth/gate'];
/** Slightly different evenings and afternoons, to see whether a thing only worked by a minute. */
export const SHOCKS: { say: string; bend: Record<string, number> }[] = [
  { say: 'a minute more of weather on the water', bend: { 'evening.weather': 1 } }, { say: 'a train one car longer', bend: { 'evening.runnersAt': 15 } }, { say: 'Ari a minute slower with the sock', bend: { 'evening.ariAt': 23 } },
  { say: 'a slower walk up the ramp', bend: { 'evening.pace': 60 } }, { say: 'the station road wet', bend: { 'evening.busMinutes': 11 } }, { say: 'the lamp out a minute early', bend: { 'evening.due': 24 } },
];
