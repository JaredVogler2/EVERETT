// What people lie awake with. There were always more transfers than anybody
// changed for, and nobody ever used the back of one, so that's where these are
// written: one question each, in the hand of whoever had it. Each is only what
// that person could have asked, about the history they had. None of them says
// what the answer is, and some of them have been asked for eighteen years of a
// thing that couldn't have been any different.
import type { Pid } from '../core/cast.ts';
import { HOLLIS, JO, KIT, NELL, RUTH, WREN } from '../core/evening.ts';
import type { Decision } from '../core/scene.ts';
import type { World } from '../core/world.ts';
import { question } from './goals.ts';
import { who } from './tell.ts';

const ETTA = who('etta'), EMMETT = who('emmett');
/** What to look for, and what to leave alone while looking. */
export interface Wanted { want?: string[]; /** Any one of these would do. */ any?: string[]; keep?: string[]; out?: Pid[]; /** Only what was settled on the old evening. Nobody after that gets asked. */ before?: true }
/** What they might ask instead, once the answer has been no. */
export interface Rather extends Wanted { id: string; say: string; /** How it's put after that. */ ask: string; on: string }
export interface Slip extends Wanted {
  who: Pid; /** In their own hand. */ ask: string;
  /** What it was that kept them up. An outcome, by name. */
  over: string[];
  /** Nothing to look for. Something to go and see. */
  turn?: { key: string; to: string; say: string };
  /** What to say if it wouldn't have mattered what they did. */
  no?: string;
  rather: Rather[];
}
/** Everybody has one name on the table, and it's what the slip is called there too. */
export const HAND: Record<Pid, string> = { [NELL]: 'nell', [KIT]: 'kit', [JO]: 'jo', [RUTH]: 'ruth', [EMMETT]: 'emmett', [HOLLIS]: 'hollis', [WREN]: 'wren', [ETTA]: 'etta' };

/** The ones that belong to this history, in the order things happened to people. */
export function slips(w: World, made: readonly Decision[]): Slip[] {
  const out: Slip[] = [], got = (id: string) => question(id)!.met(w), e = w.story.evening, bodies = [...new Set(made.map(d => d.who))], but = (p: Pid) => bodies.filter(x => x !== p), said = (key: string) => made.find(d => d.key === key)?.chosen;
  if (e) {
    const waited = said('nell/bell') === 'wait';
    out.push({ who: NELL, ask: waited ? 'What if I’d just gone?' : 'What if I’d waited?', over: ['story', 'robotics'].filter(x => !got(x)).slice(0, 1), turn: { key: 'nell/bell', to: waited ? 'sail' : 'wait', say: waited ? 'Go, then' : 'Wait, then' }, rather: [] });
    if (!got('story')) out.push({ who: KIT, ask: 'Could I have got to her, and nobody miss the bus?', over: ['story'], want: ['story', 'bus'], rather: [{ id: 'only', say: 'Say somebody missed it', ask: 'Could I have got to her?', want: ['story'], on: 'under.desk.bus' }] });
    if (!got('robotics')) out.push({ who: JO, ask: 'Could I have got there without taking it off Kit?', over: ['robotics'], want: ['robotics', 'story'], rather: [{ id: 'took', say: 'Say I took it off him', ask: 'Could I have got there?', want: ['robotics'], on: 'under.desk.robotics' }] });
    // She saw him in the mirror, or she had him on the bus and looked at the clock.
    if (!(got('ari') && got('train'))) out.push({ who: RUTH, ask: got('ari') ? 'Could I have waited for him, and still got the three of them their train?' : 'There was a boy running. Could I have had him and the train?', over: ['ari', 'train'].filter(x => !got(x)), want: ['ari', 'train'], rather: [
      ...(got('ari') ? [] : [{ id: 'him', say: 'Just him, then', ask: 'Could I have had him?', want: ['ari'], on: 'under.desk.ari' }]), ...(got('train') ? [] : [{ id: 'three', say: 'Just the three of them, then', ask: 'Could I have got the three of them their train?', want: ['train'], on: 'under.desk.train' }])] });
    const own = ['story', 'robotics', 'ari', 'train', 'bus', 'band'], short = own.filter(x => !got(x));
    if (short.length) out.push({ who: EMMETT, ask: 'Could one of us have had a better night, and nobody a worse one?', over: [], any: short, keep: own.filter(got), rather: [{ id: 'worse', say: 'Say somebody had to have a worse one', ask: 'Could one of us have had a better night?', any: short, on: 'under.desk.token' }] });
  }
  if (w.story.flags['w18.done']) {
    const short = ['child', 'apprentice', 'show', 'freight'].filter(x => !got(x)), chair = got('child'), name = got('apprentice');
    if (short.length) out.push({ who: HOLLIS, ask: 'Was it me?', over: short.slice(0, 2), any: short, out: but(HOLLIS), no: 'It wouldn’t have mattered', rather: [{ id: 'whose', say: 'Whose was it, then?', ask: 'Whose was it, then?', any: short, on: 'under.desk.hands' }] });
    if (!(chair && name)) out.push({ who: WREN, ask: chair ? 'I got there in time. Could Etta have got her name on it, too?' : name ? 'Etta signed it. Could I have been in the chair as well?' : 'Could I have been in the chair, and Etta’s name on it?', over: ['child', 'apprentice'].filter(x => !got(x)), want: ['child', 'apprentice'], out: but(WREN), rather: [{ id: 'help', say: 'Say somebody helped', ask: 'Could it have been done if somebody had helped?', want: ['child', 'apprentice'], on: 'under.desk.hands' }] });
    // Everybody who was in that shop was only ever trying to get through the afternoon. She means before that.
    const lesson = got('workshop') ? 'apprentice' : 'workshop'; if (!name) out.push({ who: ETTA, ask: 'Could anybody have helped before I was born?', over: [lesson], want: [lesson], before: true, rather: [{ id: 'there', say: 'Ask the ones who were there, then', ask: 'Could anybody have helped at all?', want: [lesson], on: 'under.desk.hands' }] });
  }
  return out;
}
