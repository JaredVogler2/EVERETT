// Two first names and the time it takes to get a reply. Someone who
// wants work can ask where to find it. That is no evidence of a job offer.
import type { Scene } from '../core/scene.ts';
import type { PersonView } from '../core/town/types.ts';
import { pick } from '../core/dice.ts';
import { onTheBench } from './folk.ts';

type Want = PersonView['want']['kind'];
type Stranger = Pick<PersonView, 'first' | 'id' | 'temper'>;
// The short answer, a question in return, something admitted after a pause.
const ANSWERS: Record<Exclude<Want, 'rest'>, [string, string, string]> = {
  work: [
    'Work. I can start with half a day.',
    'A job. Do you know anybody who needs a pair of hands?',
    'Somebody to say, come in Monday. I’d like to have a Monday.',
  ],
  better: [
    'Something better. I know, that narrows it down.',
    'Something else to do. What would you try, if you could start over?',
    'A change. I wonder where I’d get off if I got on.',
  ],
  train: [
    'A chance to learn a trade.',
    'Somebody who’ll let me watch how they do it. How’d you learn?',
    'Enough nerve to put my name down for a class.',
  ],
  move: [
    'Somewhere with a door on the kitchen.',
    'A place to live. You seen any little signs in windows?',
    'A room where I could leave something on the table and come back to it.',
  ],
  mend: [
    'The right words. I need about three.',
    'I need to patch something up. Would you start with sorry?',
    'I keep thinking how I’d start. I think I’d say I’m sorry.',
  ],
  care: [
    'A minute to myself. Then I want to see how somebody’s doing.',
    'I want to check on somebody. How early is too early to call?',
    'I’m trying to think what would help. Maybe just being there.',
  ],
  company: [
    'Anybody, really. You’ll do.',
    'You, looks like. Got a minute?',
    'I wanted to hear somebody say something to me. There you are.',
  ],
  leave: [
    'A way out of Bellwether.',
    'A ride out of town. How far would you go?',
    'I’m seeing what it feels like to sit here and mean to leave.',
  ],
};

export function askAtShelter(s: Scene, visitor: Stranger, resident: Stranger & { want: { kind: Want } }) {
  const { seed } = s.world, me = visitor.id, them = resident.id;
  const [patience, pride, warmth, caution, curiosity] = resident.temper;
  const guarded = caution >= 8 && warmth < 5, quick = patience < 3 || pride > 7;
  const question = pick([
    'What are you waiting for?',
    'Can I ask what you’re waiting on?',
    'What are you waiting on?',
    'What are you waiting on, if you don’t mind?',
  ], seed, 'who else', me, them);
  const name = visitor.first;
  const hello = visitor.temper[3] > 6 ? `Excuse me. I’m ${name}.` : visitor.temper[2] > 5 ? `Hi, I’m ${name}.` : `I’m ${name}.`;
  s.cut('shelter', me, 'shelter.b', { look: `p:${them}` })
    .put(them, 'shelter.bench', { stance: 'sit', gaze: guarded || !quick ? null : `p:${me}` })
    .say(me, hello + ' ' + question, { to: them });

  if (guarded) {
    // A name is as far as this person will go. Keep even the pause
    // and the direction of the eyes independent of the private reason.
    s.rest(1.2).looks(them, `p:${me}`).feels(them, -16, 0)
      .say(them, `I’m ${resident.first}. Can we leave it there?`, { to: me })
      .say(me, 'Sure.', { to: them }).looks(them, null).rest(.7);
    return;
  }
  const want = resident.want.kind;
  const answer = want === 'rest' ? onTheBench(seed, them)
    : ANSWERS[want][quick ? 0 : curiosity >= 6 || warmth >= 7 ? 1 : 2];
  const first = resident.first;
  if (quick) {
    const tag = pick([`${first}, by the way.`, `Oh, I’m ${first}.`, `Name’s ${first}.`], seed, 'introduce', them);
    s.say(them, answer, { to: me }).rest(.55).say(them, tag, { to: me });
  } else if (warmth >= 6) {
    s.looks(them, `p:${me}`).feels(them, 25, 16)
      .say(them, `I’m ${first}. ${answer}`, { to: me });
  } else {
    const tag = pride > 4 ? `${first}. My name’s ${first}.` : `I’m ${first}.`;
    s.rest(.85).looks(them, `p:${me}`).say(them, tag, { to: me })
      .rest(.45).say(them, answer, { to: me });
  }
}
