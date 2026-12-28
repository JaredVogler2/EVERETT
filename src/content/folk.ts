// What makes somebody themselves when nobody wrote them. Everything here is
// drawn once from who they are, so the same person is the same in every life:
// what they are like from outside, and what that turns out to be from inside.
import { castId, principal, type Pid } from '../core/cast.ts';
import { pick, roll } from '../core/dice.ts';
import { DELL } from '../core/evening.ts';
import type { PersonView, Tie } from '../core/town/types.ts';
import type { World } from '../core/world.ts';
import { say } from './tell.ts';

export interface Words { s: string; S: string; o: string; p: string; is: string; Is: string; has: string; many: boolean }
const HOW: Record<PersonView['pron'], Words> = {
  she: { s: 'she', S: 'She', o: 'her', p: 'her', is: 'she’s', Is: 'She’s', has: 'she has', many: false },
  he: { s: 'he', S: 'He', o: 'him', p: 'his', is: 'he’s', Is: 'He’s', has: 'he has', many: false },
  they: { s: 'they', S: 'They', o: 'them', p: 'their', is: 'they’re', Is: 'They’re', has: 'they have', many: true },
};
export const how = (v: PersonView): Words => HOW[v.pron];
export const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

/** One small thing about somebody. `it` is what other people would tell you. `me` is what it is like in there. */
interface Quirk { it: string; me: string }
// The third voice is the one you hear on the bench, before either of you knows the other.
const QUIRKS: (Quirk & { bench: string })[] = [
  { it: 'never sits down to eat', me: 'I’m eating standing up. If you sit, you have to stop.',
    bench: 'Just sitting. I eat my supper on my feet, you know. This is the part where I sit.' },
  { it: 'folds everything twice. Receipts, bus tickets, other people’s mail', me: 'I’ve folded this bus ticket so many times it’s a cube.',
    bench: 'Nothing. If I had a ticket by now it’d be folded up small enough to lose.' },
  { it: 'says good night to the stove', me: 'I said good morning to the stove. It’s only fair. I say good night to it.',
    bench: 'A little quiet. At home I talk to the stove.' },
  { it: 'counts stairs out loud', me: 'Eleven stairs. There’ve always been eleven. But you’d want to know.',
    bench: 'For my legs to forget about stairs. I count them. Bad idea.' },
  { it: 'wears a watch on the wrong wrist', me: 'It’s on the wrong wrist because that’s the wrist he wore it on.',
    bench: 'Nothing. I keep checking the time on the wrong wrist.' },
  { it: 'talks to dogs in complete sentences', me: 'There’s a dog outside. I’ve told him I’ll be out presently.',
    bench: 'For a dog to come along. I could do with a decent conversation.' },
  { it: 'draws on envelopes. It’s always the same horse', me: 'I’ve drawn the horse on the electric bill. One day I’ll get the legs.',
    bench: 'I’m trying to draw a horse in my head. I’ve got as far as the knees.' },
  { it: 'has never once finished a cup of coffee', me: 'Three cups on the go. They’re all mine, and they’re all cold.',
    bench: 'I could sit here till a cup of coffee went cold. Easily.' },
  { it: 'does the crossword in pen, and gets it wrong in pen', me: 'Nine down isn’t a word. It is now.',
    bench: 'A word. Five letters. Means take it easy. I want it to be *sleep*.' },
  { it: 'always has a peppermint', me: 'One peppermint left. I’m saving it for somebody.',
    bench: 'Time enough for a peppermint. I like to let it go right down to the little sharp bit.' },
  { it: 'laughs before the joke', me: 'I’ve thought of something funny. I haven’t got to it yet.',
    bench: 'For a joke to come to me. I can feel the laugh.' },
  { it: 'hums. It’s only ever the same four notes', me: 'I’ve got four notes of it. I’d give a lot to know what comes next.',
    bench: 'I’ve got four notes going round. I want to hear what comes after.' },
  { it: 'stands outside your door and coughs, and never knocks', me: 'I don’t like knocking. It seems a lot to ask of a door.',
    bench: 'A quiet minute. I’d knock if I could do it with a cough.' },
  { it: 'puts a hand flat on a table before sitting down at it', me: 'Hand on the table first. You’d do the same for a horse.',
    bench: 'Just a sit. I like to feel the boards take my weight.' },
  { it: 'salts everything. Salted a peach, once', me: 'I’ve salted it. I haven’t tasted it. I know myself.',
    bench: 'For the taste of a peach to come back to me. With salt.' },
  { it: 'wears odd socks, and seems to want you to ask', me: 'One green, one gray. Eleven years, and nobody’s asked.',
    bench: 'Well, I’m resting my feet. You’re allowed to ask about the socks.' },
  { it: 'keeps a list. Nobody’s seen what’s on it', me: 'It’s in my pocket. Number one is FIND THE LIST.',
    bench: 'I ought to put sitting still on my list. Then I could cross something off.' },
  { it: 'reads the last page first', me: 'I’ve read the end. It was the uncle. Now I can enjoy it.',
    bench: 'Just taking a break. Wish I had the last page of a book.' },
  { it: 'carries a tin of nails about, just in case', me: 'I’ve never once needed the nails. That’s how I know they work.',
    bench: 'Nothing that needs fixing, I hope. I’ve got nails on me.' },
  { it: 'can’t walk past a crooked picture', me: 'I straightened that yesterday. Somebody’s doing it on purpose.',
    bench: 'A rest. See, I can sit here and leave crooked things alone.' },
  { it: 'calls every single person “captain”', me: 'I call everybody captain. I’m terrible at names, and you should see their backs go straight.',
    bench: 'A little shore leave, Captain. Right here.' },
  { it: 'has one good coat and will tell you about it', me: 'It’s the good coat. I haven’t told anybody about it yet today.',
    bench: 'Just a spell off my feet. Did I tell you about my good coat?' },
  { it: 'has a very small dog with a very long name', me: 'Admiral Pemberton of the Lower Marsh is asleep on my foot. He weighs six pounds.',
    bench: 'I’m seeing how slow I can say my dog’s name. Admiral Pemberton of the Lower Marsh.' },
  { it: 'has been going to fix that gate for nine years', me: 'I can hear the gate. I’m going to fix the gate.',
    bench: 'I’m taking a minute to think about fixing a gate. I take a lot of those.' },
  { it: 'whistles through a gap in the front teeth', me: 'They offered to fix the gap. But then what would I whistle through?',
    bench: 'For my breath. Then I can whistle you something through this gap.' },
  { it: 'collects the little plastic tags off bread bags', me: 'Four hundred and six of the little plastic tags off bread bags. There was a purple one in March.',
    bench: 'I’m sorting bread tags in my head. By color first, then the little dates.' },
  { it: 'waves at the freight train. Every car', me: 'I wave at the freight. Every car. In case there’s somebody in one.',
    bench: 'For a freight train, maybe. I like to wave. Gives the arm a job.' },
  { it: 'gives directions by things that aren’t there any more', me: 'I told somebody to turn left at the pump that burned down. They were so polite about it.',
    bench: 'Just resting. I could give you directions if you don’t mind a few things missing.' },
  { it: 'can’t whistle, and does', me: 'I’m whistling. It’s mostly air. It’s going very well in here.',
    bench: 'For a tune I can whistle. We may be here some time.' },
  { it: 'saves string', me: 'There’s a drawer that’s all string. I know which piece I’d use for what.',
    bench: 'Nothing. I’m thinking how much string you’d need to go around this bench.' },
];
/** The people you may already have been. From outside, it is only what they do. */
const KNOWN: Record<string, Quirk> = {
  nell: { it: 'is not saying anything', me: 'I’m not saying anything.' }, ari: { it: 'has got one good sock on', me: 'One good sock. The other one’s on a boat.' },
  kit: { it: 'has something ticking in his shirt pocket', me: 'It’s going in my pocket. Two quick, and it waits.' }, wren: { it: 'carries a folding chair about, just in case', me: 'I’ve brought the folding chair. I always bring the folding chair.' },
  ines: { it: 'cuts toast into triangles, whoever it’s for', me: 'I’ve cut it into triangles again. There’s nobody here under thirty.' }, odie: { it: 'is timing it', me: 'Four minutes and eleven seconds. I don’t know what of. I started it by accident.' }, tam: { it: 'is not going to bed', me: 'I’m not tired.' },
  jo: { it: 'does the voice. It’s a robot’s', me: 'I’m doing the voice again. There aren’t any children here.' }, ruth: { it: 'looks in every mirror there is, for whoever’s running', me: 'Nobody’s running. I’ll look again.' }, dell: { it: 'plays the table with two fingers. There’s a hole in the middle of it', me: 'Two fingers. And the hole, where you wait.' },
  pim: { it: 'counts you as you come in', me: 'Four gulls, one dog, me.' }, hollis: { it: 'knocks on things twice and listens to them', me: 'It’s fine. It’s always been fine. I like to know.' }, tolly: { it: 'has got half a rope coiled', me: 'I’ve lost the end of this. It’s got two. You’d think.' },
  finch: { it: 'knows you by your shoes', me: 'New shoes. They’re lying about being new.' }, thea: { it: 'corrects menus. In red', me: 'There’s an apostrophe on that sign, and I’m going to have to go in.' }, priya: { it: 'has written down the time', me: 'I’ve written down the time. I don’t know what for yet.' },
  lottie: { it: 'has got her shoes in her lap', me: 'Shoes off. Nobody look at me.' }, harlan: { it: 'gives you a crab', me: 'I gave them a crab. It’s easier than talking.' }, nessa: { it: 'says your name as if she’s got a register', me: 'I’ve got four Ivos and I love two of them.' }, corvin: { it: 'is pretending not to feed a gull', me: 'I am not feeding it. We happen to have the same lunch.' },
  mags: { it: 'has decided you’re hungry', me: 'They’re hungry. Everybody’s hungry. Look at them.' }, bix: { it: 'has tuned the glasses', me: 'That glass is nearly a G. I can’t leave it like that.' }, cass: { it: 'has a case with a lock on it, and it isn’t a guitar', me: 'Everybody thinks it’s a guitar.' }, june: { it: 'smells of bread, even at weddings', me: 'Up at four. Everybody I love’s asleep. The bread’s not.' },
  osric: { it: 'ducks under doors that are tall enough', me: 'You only have to be wrong about a door once.' }, walt: { it: 'says it’s the pump', me: 'It’ll be the pump.' }, emeline: { it: 'has mud up to the elbow, and a clean collar', me: 'It’s only mud. It’s where the food comes from.' }, loretta: { it: 'hasn’t sat down since breakfast', me: 'If I sit down, that’ll be that.' },
  linus: { it: 'checks his watch against yours', me: 'Theirs is slow. I won’t mention it.' }, teo: { it: 'cuts everything in half and gives you half', me: 'Half’s plenty. The other half’s for somebody.' }, imogen: { it: 'has got her good scarf on', me: 'It’s only a scarf. It’s the one I had on.' }, hob: { it: 'knows what it weighs', me: 'Eleven pounds four. I wasn’t asked.' }, mabel: { it: 'knows what you came in for', me: 'They want candles. They’ll buy a loaf first.' },
  ferris: { it: 'is one move into a game of chess', me: 'It’s been my move since Tuesday.' }, dot: { it: 'has a form for it', me: 'There’s a form. I made it up. It keeps them calm.' }, bram: { it: 'doesn’t say much, and says it twice', me: 'Aye. Aye.' }, emmett: { it: 'rides the boat for the company', me: 'I’m not going anywhere. I’m just going.' }, etta: { it: 'asks what it’s for', me: 'What’s it *for*, though?' },
};
const localQuirk = (seed: number, id: Pid) => pick(QUIRKS, seed, 'quirk', id);
export const onTheBench = (seed: number, id: Pid): string => localQuirk(seed, id).bench;
const quirkOf = (w: World, id: Pid): Quirk => { const p = principal(id); return (p && KNOWN[p.key]) ?? localQuirk(w.seed, id); };
/** What people say about them. */
export const quirk = (w: World, id: Pid): string => `${w.town.person(id)?.first ?? 'Somebody'} ${quirkOf(w, id).it}.`;
export const myQuirk = (w: World, id: Pid): string => quirkOf(w, id).me;

export const alive = (w: World, id: Pid): boolean => { const v = w.town.person(id); return !!v && v.died === undefined && v.left === undefined; };
export const first = (w: World, id: Pid): string => w.town.person(id)?.first ?? principal(id)?.first ?? 'somebody';
/** Ties to people who are still here, warmest first. */
export const near = (w: World, me: Pid, of: (t: Tie, v: PersonView) => boolean = () => true): Tie[] => (w.town.person(me)?.ties ?? []).filter(t => alive(w, t.to) && of(t, w.town.person(t.to)!)).sort((a, b) => b.warmth - a.warmth || a.to - b.to);
export const tieTo = (w: World, me: Pid, to: Pid): Tie | undefined => w.town.person(me)?.ties.find(t => t.to === to);
const by = (v: PersonView, she: string, he: string, they: string) => ({ she, he, they })[v.pron];
/** What I call them in my head. */
export function mine(w: World, me: Pid, to: Pid): string {
  const v = w.town.person(to), t = tieTo(w, me, to); if (!v) return 'somebody';
  if (t?.kind === 'parent') return by(v, 'Mom', 'Dad', v.first); if (t?.kind === 'sibling') return `my ${by(v, 'sister', 'brother', 'twin')}`;
  return v.first;
}
/** What I would call them to somebody else. */
export function ofMine(w: World, me: Pid, to: Pid): string {
  const v = w.town.person(to), t = tieTo(w, me, to); if (!v) return 'somebody';
  if (t?.kind === 'parent') return `my ${by(v, 'mother', 'father', 'folks')}`; if (t?.kind === 'child') return v.age < 18 ? `my ${by(v, 'girl', 'boy', 'youngest')}` : `my ${by(v, 'daughter', 'son', 'eldest')}`; if (t?.kind === 'sibling') return `my ${by(v, 'sister', 'brother', 'twin')}`;
  return v.first;
}
/** What they shout up the stairs at me. */
export function called(w: World, me: Pid, them: Pid): string { const v = w.town.person(me)!; return tieTo(w, me, them)?.kind === 'child' ? by(v, 'Mom', 'Dad', v.first) : v.first; }
/** Several people at once, the way you would say it of your own house. */
export function together(w: World, me: Pid, who: Pid[]): string {
  const kids = who.filter(x => (w.town.person(x)?.age ?? 99) < 18 && tieTo(w, me, x)?.kind === 'child'), rest = who.filter(x => !kids.includes(x)).map(x => mine(w, me, x));
  if (kids.length === 1) rest.push(first(w, kids[0])); else if (kids.length) { const p = new Set(kids.map(x => w.town.person(x)!.pron)); rest.push(p.size > 1 || p.has('they') ? 'the kids' : p.has('she') ? 'the girls' : 'the boys'); }
  return cap(rest.length < 2 ? rest[0] ?? '' : rest.slice(0, -1).join(', ') + ' and ' + rest[rest.length - 1]);
}
export const temper = (w: World, id: Pid) => { const [patience, pride, warmth, caution, curiosity] = w.town.person(id)?.temper ?? [5, 5, 5, 5, 5]; return { patience, pride, warmth, caution, curiosity }; };
/** One of several ways of putting it, the same for the same two people on the same day. */
export const say1 = (w: World, what: string, a: number, b: number, list: readonly string[]): string => pick(list, w.seed, what, a, b, Math.floor(w.t / 1440));
export const coin = (w: World, what: string, a: number, b = 0): boolean => roll(2, w.seed, what, a, b) === 1;

const GRADE = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
/** Who I am, the way it goes through your head when you are out of breath. */
export function whoIam(v: PersonView, third = ''): string {
  const what = v.age < 6 ? 'Not at school yet' : v.age < 18 && !v.job ? `${GRADE[v.age - 6]} grade` : v.job ? cap(v.job.role) : 'Between things';
  if (!v.job && v.age >= 65) return `${cap(say(v.age))}. Retired. Nobody’s told my knees.`;
  return `${what}. ${cap(say(v.age))}.${third ? ' ' + third : ''}`;
}

/**
 * What is told about the people you have been. It is always a little wrong,
 * because by now it has been through a good many kitchens.
 */
export function legends(w: World): string[] {
  const f = w.story.flags, out: string[] = [], e = w.story.evening, horse = f['legend.horse'] ? ' On a horse.' : '';
  if (f['g.done']) out.push(f['g.bay'] === 'crew' ? `There was a woman owned the works, and she gave it away over soup.${horse} She was asleep on her porch the next day. That’s how quick it was.` : `There was a woman had the works before it was anything. Gus something. She died with a sign on her chair telling people not to.${horse}`);
  if (f['g.flour'] === 'tin') out.push('You know the tin on the yard gate? It’s never been empty. They say the money’s from an insurance job.');
  if (f['d.done']) out.push(`There was a man who drummed standing on the river. *On* it.${horse} My cousin saw him.`, 'You weren’t here for the band. It was the whole town and a tuba, and nobody drowned.');
  if (f['p.done']) out.push(f['p.way'] === 'bridge' ? 'The bridge? A little girl asked for it. She came into the hall and knocked on the floor three times.' : `It’s that woman on the boat. She used to be mute. Then she hit a table and it all came out.${horse}`);
  if (e) out.push(e.stayed[0] === DELL ? 'There’s a ghost on the yard pier. It only does Fridays. My aunt’s heard it. It’s got sticks.' : e.late ? 'They held the ferry once, for a man with a bird in his shirt. That’s why it’s always late.' : 'Somebody froze to death on that pier once, waiting. Or they were very cold.');
  if (f['g.clock']) out.push('That works clock’s four minutes fast because it was struck by lightning.');
  return out;
}
export const PIMS = castId('pim');
