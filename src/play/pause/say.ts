// What the page says about a town when nobody in it is talking: where you left
// it, what somebody did differently, whose hands a thing has been through, and
// how long ago it was put away. Only words. Nothing here knows about a screen.
import type { Pronoun } from '../../core/cast.ts';
import { clockText, DAY, dateText, dayOf, HOUR, START, YEAR } from '../../core/clock.ts';
import type { Act } from '../../core/scene.ts';
import type { Reminder } from '../../save/types.ts';
import type { Frame, History } from '../host.ts';
import type { About, Kept } from './facts.ts';

const ONES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** Numbers the way they are said. */
export const number = (n: number): string => n < 0 || n > 99 || n % 1 ? String(n) : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
const several = (n: number, what: string) => n === 1 ? `a ${what}` : `${number(n)} ${what}s`;
export const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

// ---- when and where
/** Years since the first evening. Nobody in town has a number for the year. */
const since = (t: number): number => Math.floor((t - START) / YEAR);
/** The same anniversary under the thread and on the saved page. */
export const yearsOn = (t: number): string => {
  const years = since(t);
  if (years < 1) return dayOf(t) === dayOf(START) ? 'that evening' : 'the first year';
  return number(years) + (years === 1 ? ' year on' : ' years on');
};
export const dayText = (t: number): string => dateText(t) + (since(t) > 0 ? `, ${several(since(t), 'year')} on` : '');
export const clockOf = clockText;
export const whenText = (t: number): string => `${dateText(t)}, ${clockText(t)}` + (since(t) > 0 ? `, ${several(since(t), 'year')} on` : '');
const PLACES: Record<string, string> = {
  ferry: 'on the ferry', yardPier: 'on the yard pier', bus: 'at the wheel of the bus', wrenRoom: 'in bed', under: 'under the river', works: 'at the works', hall: 'at the hall', rise: 'on the Rise', kitchen: 'in the yard kitchen', landing: 'on the landing', gusHouse: 'at Gus’s house',
  fair: 'at the fair', yard: 'in the yard', spit: 'out on the spit', row: 'in a rowboat', pier: 'on the pier', bridge: 'on the bridge', home: 'at home', shelter: 'at the bus shelter', front: 'on Front Street', room: 'indoors', square: 'on the square', station: 'at the station',
};
export function whereText(place: string, mark = ''): string {
  if (/^office\./.test(mark)) return 'in the office at the works'; if (/^bay4\./.test(mark)) return 'in Bay Four'; if (place === 'bus' && mark !== 'bus.driver') return 'on the bus';
  return PLACES[place] ?? '';
}
/** Whoever this is about: you, or somebody by name. */
export type Who = 'you' | { first: string; pron: Pronoun };

// ---- what somebody did
// A label says "Hold the boat". Afterwards somebody held it.
const PAST: Record<string, string> = Object.fromEntries((
  'be:were blow:blew bring:brought buy:bought catch:caught come:came cut:cut dig:dug do:did draw:drew drink:drank drive:drove eat:ate fall:fell feel:felt find:found fly:flew get:got give:gave go:went hang:hung hear:heard hide:hid hit:hit hold:held keep:kept kneel:knelt lay:laid lead:led leave:left lend:lent let:let lie:lay ' +
  'light:lit lose:lost make:made meet:met pay:paid put:put read:read ride:rode ring:rang rip:ripped rub:rubbed run:ran say:said see:saw sell:sold send:sent set:set sew:sewed shake:shook shut:shut sing:sang sit:sat sleep:slept speak:spoke stand:stood steal:stole sweep:swept swim:swam swing:swung take:took teach:taught tell:told think:thought throw:threw wake:woke wear:wore ' +
  'wind:wound write:wrote carry:carried copy:copied dry:dried empty:emptied hurry:hurried try:tried tie:tied stop:stopped step:stepped drop:dropped tap:tapped pin:pinned hum:hummed nod:nodded slip:slipped wrap:wrapped clap:clapped grab:grabbed plan:planned skip:skipped ' +
  'answer:answered ask:asked breathe:breathed call:called check:checked climb:climbed close:closed count:counted crank:cranked cross:crossed dance:danced drill:drilled drum:drummed face:faced fetch:fetched file:filed fill:filled finish:finished fix:fixed float:floated fold:folded follow:followed hand:handed haul:hauled help:helped knock:knocked laugh:laughed lean:leaned lift:lifted listen:listened lock:locked look:looked ' +
  'mend:mended move:moved offer:offered open:opened paint:painted peel:peeled pick:picked play:played post:posted pour:poured practice:practiced promise:promised pull:pulled push:pushed rap:rapped ream:reamed refuse:refused rest:rested row:rowed save:saved share:shared shout:shouted shove:shoved show:showed sign:signed slow:slowed stack:stacked stamp:stamped start:started stay:stayed steer:steered switch:switched thank:thanked touch:touched trade:traded ' +
  'tune:tuned turn:turned unlock:unlocked use:used visit:visited wait:waited walk:walked warn:warned wash:washed watch:watched wave:waved whistle:whistled wipe:wiped wonder:wondered work:worked'
).split(' ').map(p => p.split(':') as [string, string]));
const past = (verb: string): string => Object.hasOwn(PAST, verb) ? PAST[verb] : '';
const doing = (verb: string): string => /^(let|get|put|sit|run|stop|shut|cut|set|hit|tap|nod|hum|pin|swim|dig)$/.test(verb) ? verb + verb.slice(-1) + 'ing' : verb === 'lie' ? 'lying' : /[^e]e$/.test(verb) && verb !== 'be' ? verb.slice(0, -1) + 'ing' : verb + 'ing';
/** What came after it was over too, by the time anybody says so. */
const LATER: [RegExp, string][] = [
  [/\b(it|he|she|that) goes\b/g, '$1 went'], [/\b(it|he|she|who) gets\b/g, '$1 got'], [/\b(it|he|she|who|what|where|one)(’s| is)\b(?! [a-z]+ed\b)/g, '$1 was'], [/’s for$/, ' was for'], [/\b(you|they|we)(’re| are)\b/g, '$1 were'], [/\bI’m\b/g, 'I was'], [/\b(it|he|she) eats\b/g, '$1 ate'], [/\b(it|he|she) comes\b/g, '$1 came'], [/\bthey do\b/g, 'they did'],
  [/\bwants\b/g, 'wanted'], [/\b(I|you) know\b/g, '$1 knew'], [/ string’s /g, ' string was '], [/’ll\b/g, '’d'], [/\bwon’t\b/g, 'wouldn’t'], [/\bcan’t\b/g, 'couldn’t'],
];
const later = (s: string): string => LATER.reduce((x, [a, b]) => x.replace(a, b), s);
/** "Hold the boat" to "held the boat". Null if it does not begin with something a person does. */
function acted(say: string): string | null {
  const no = /^Don’t ([a-z].*)$/s.exec(say); if (no) return `didn’t ${no[1]}`;
  const m = /^(?:(Just) ([a-z]+)|([A-Z][a-z]+))\b(?!’)(.*)$/s.exec(say); if (!m) return null; const verb = (m[2] ?? m[3]).toLowerCase(), rest = m[4]; if (!past(verb)) return null;
  if (verb === 'see' && /^ (if|what|who|where|how)\b/.test(rest)) return `looked to see${later(rest)}`;
  const stopped = verb === 'stop' && /^: ([a-z]+)\b(.*)$/s.exec(rest); if (stopped) return past(stopped[1]) ? `stopped ${doing(stopped[1])}${stopped[2]}` : null;
  // Two things at once, or one and then the other.
  let r = rest.replace(/( and|, and) (don’t )?([a-z]+)\b/g, (all, and: string, not: string | undefined, v: string) => not ? `${and} didn’t ${v}` : past(v) ? `${and} ${past(v)}` : all).replace(/ as you are$/, ' as you were');
  r = /^(say|tell|shout)$/.test(verb) ? later(r) : r.replace(/ (what|who|whose|if|how|where|before|till|until|while)\b.*$/, later);
  return `${m[1] ? 'just ' : ''}${past(verb)}${r}`;
}
const MINE: [RegExp, string][] = [[/\bI’ve\b/g, 'you’ve'], [/\bI’d\b/g, 'you’d'], [/\bI’m\b/g, 'you’re'], [/\bI’ll\b/g, 'you’ll'], [/\bI\b/g, 'you'], [/\bme\b/g, 'you'], [/\bmyself\b/g, 'yourself'], [/\bmine\b/g, 'yours'], [/\bmy\b/g, 'your'], [/\bMy\b/g, 'Your']];
const THEIRS: Record<Pronoun, [string, string, string, string]> = { she: ['she', 'her', 'herself', 'was'], he: ['he', 'his', 'himself', 'was'], they: ['they', 'their', 'themselves', 'were'] };
/** Said about somebody else, "you" is whoever did it, as long as what comes next is in the past as well. */
const THEN = /\b(you|I)(?=’d\b| (?:had|hadn’t|got|told|knew|could|couldn’t|would|wouldn’t|did|didn’t|made|said|went)\b)/g;
const stopAt = (s: string): string => /[.?!]”?$/.test(s) ? s : s + '.';
/** Labels that say what somebody else is up to. What you did was turn to them. */
const TURNED: [RegExp, string][] = [[/^.+’s at the door$/, 'went to the door'], [/^(\S+) wants the one about (.+)$/, 'told $1 the one about $2'], [/^(\S+?)(?:’s got| wants to know| says keep) .+$/, 'turned to $1']];
const small = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
/** The whole sentence: "Nell held the boat." or "You said, “It has to be six.”" Anything it cannot turn into a deed it quotes. `on` is what the label was on. */
export function told(say: string, who: Who, on = ''): string {
  const s = say.trim(), name = who === 'you' ? 'You' : who.first; if (!s) return '';
  if (/^“.*”$/s.test(s)) return `${name} said, ${stopAt(s.slice(0, -1))}”`;
  if (!/[a-z]/.test(s)) return `${name} wrote “${stopAt(s)}”`;
  const quoted = `${name} picked “${stopAt(s)}”`, turned = TURNED.find(([a]) => a.test(s)); let did = turned ? s.replace(turned[0], turned[1]) : acted(s);
  if (did === null) { const first = /^(.+) first$/.exec(s); if (first) did = `put ${first[1].replace(/^The\b/, 'the')} first`; else if (on.startsWith('under.')) did = `followed ${small(s)}`; else return quoted; }
  if (who === 'you') { did = MINE.reduce((x, [a, b]) => x.replace(a, b), did); return stopAt(`You ${did}`); }
  const [she, her, herself, was] = THEIRS[who.pron]; did = did.replace(/\b(your|my)\b/g, her).replace(/\b(your|my)self\b/g, herself).replace(/^were\b/, was).replace(/\byou were\b/g, `${she} ${was}`).replace(THEN, she); return /\b(I|me|mine|myself|you|yours|yourself)\b/.test(did) ? quoted : stopAt(`${name} ${did}`);
}
/** The same, as the name of something. */
export const titled = (say: string, who: Who): string => told(say, who).replace(/\.(”?)$/, '$1');

// ---- where you left it
/** What a save says about itself. */
export function reminderOf(f: Frame, act: Act | null, before?: Reminder): Reminder {
  const v = f.view, y = v.stage.you, who = f.people[v.who]?.first ?? '';
  return { who, when: whenText(v.t), did: act ? told(act.say, 'you', act.on) : before?.did ?? '', where: whereText(v.stage.place, y.mark) };
}
/** "Nell, on the ferry. Friday, October 14, 6:12 pm." Between people there is nobody to name. */
export const placeLine = (r: Reminder): string => [r.who ? r.who + (r.where ? `, ${r.where}` : '') : r.where ? `${upper(r.where)}, between one person and the next` : '', r.when].filter(Boolean).map(stopAt).join(' ');

// ---- when it was put away
/** By the clock on the wall. */
export function ago(then: number, now: number): string {
  const s = Math.max(0, (now - then) / 1000), m = Math.round(s / 60); if (s < 50) return 'just now'; if (m < 2) return 'a minute ago'; if (m < 60) return `${m < 11 ? number(m) : m} minutes ago`;
  const a = new Date(then), b = new Date(now), at = a.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s*([AP])M$/, (_, x: string) => ` ${x.toLowerCase()}m`), day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), days = Math.round((day(b) - day(a)) / 864e5);
  return days === 0 ? (m < 90 ? 'an hour ago' : `at ${at}`) : days === 1 ? `yesterday at ${at}` : `on ${a.toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...(a.getFullYear() === b.getFullYear() ? {} : { year: 'numeric' }) })}`;
}

// ---- other histories
/** What to call a history nobody has named: what was done differently in it. */
export function nameOf(h: Pick<History, 'name' | 'from'>, a?: About): string {
  if (h.name) return h.name; if (!h.from) return 'The first one'; if (a?.change) return titled(a.change.did, a.change); if (!h.from.at) return 'The first evening again';
  return a?.grew?.first ? `${a.grew.first} again, ${clockText(a.grew.t)}` : 'Another one';
}
/** Whose life, and when. */
export const lifeLine = (a: About): string => a.first ? `${a.first}, ${dayText(a.t)}.` : `Between people, ${dayText(a.t)}.`;
/** What the one it grew out of did instead. */
export function partingLine(a: About, parent: string): string {
  const there = parent === 'The first one' ? 'In the first one' : `In “${parent},”`; if (a.waiting) return ''; if (!a.change) return a.small ? 'Only small things are different so far.' : 'The same as before, so far.';
  return `${there}${there.endsWith('”') ? '' : ','} ${a.change.other ? told(a.change.other, a.change) : a.change.never ? `${a.change.pron} didn’t.` : 'it never came up.'}`;
}

// ---- things, and whose hands they have been in
function spanText(min: number): string {
  const y = Math.floor((min + 30 * DAY) / YEAR); if (y > 0) return `for ${several(y, 'year')}`; const m = Math.round(min / (30.4 * DAY)); if (m > 1) return `for ${several(m, 'month')}`;
  const d = Math.round(min / DAY); if (d > 1) return `for ${several(d, 'day')}`; return min >= 12 * HOUR ? 'for a day' : '';
}
/** Half of these are said about somebody who has it now. Once it has gone on, only the ones about how it came still hold. */
const holds = (how: string): boolean => /\b(lives|has had|has|is|keeps)\b/.test(how);
/** One line for each pair of hands: "Gus, for eleven years." and then "Dell." */
export function trailLines(k: Kept): { who: string; how: string }[] {
  return k.trail.map((x, i, all) => {
    const next = all[i + 1], long = spanText((next?.t ?? k.now) - x.t), name = i ? `Then ${x.who}` : upper(x.who), quiet = !long || (!next && (i > 0 || dayOf(k.now) === dayOf(x.t)));
    return { who: `${name}${quiet ? '' : `, ${long}${next ? '' : ' now'}`}.`, how: next && holds(x.how) ? '' : x.how };
  });
}
export const thingName = (name: string): string => upper(name);
