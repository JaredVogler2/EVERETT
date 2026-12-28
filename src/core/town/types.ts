// What the rest of the game may ask of the town, and what it may do to it.
import type { Firm, Pid, Pronoun, Skill } from '../cast.ts';
import type { SpotId } from '../places.ts';
import type { WorksPolicy } from '../works/types.ts';
import type { Color, Feature, LotKind, Use } from './lots.ts';
export type { Color, Feature, LotKind, Use };

export interface HomeView { id: number; spot: SpotId; name: string; rent: number; owner: Pid | 0; rooms: number }
export interface JobView { firm: Firm; role: string; spot: SpotId; start: number; end: number; wage: number; since: number; apprentice: boolean }
export type TieKind = 'partner' | 'parent' | 'child' | 'sibling' | 'housemate' | 'friend' | 'colleague' | 'neighbour' | 'rival' | 'acquaintance';
/** How `from` holds `to`. The other side keeps its own account. */
export interface Tie { to: Pid; kind: TieKind; former?: 'housemate' | 'neighbour' | 'colleague'; trust: number; warmth: number; strain: number; met: number }   // each 0..100, met is an absolute minute
export interface Whereabouts { pid: Pid; spot: SpotId; doing: 'sleeping' | 'home' | 'working' | 'commuting' | 'school' | 'caring' | 'shopping' | 'visiting' | 'out' | 'waiting' | 'away' | 'gone'; since: number; until: number; with: Pid[]; expectedBy: Pid | 0; note?: string }
export type TownEventKind =
  | 'born' | 'died' | 'arrived' | 'left' | 'moved' | 'evicted' | 'partnered' | 'parted' | 'hired' | 'quit' | 'letgo' | 'retired' | 'applied' | 'accepted' | 'refused' | 'qualified' | 'ill' | 'well'
  | 'missed' | 'late' | 'rentshort' | 'promised' | 'kept' | 'broken' | 'gave' | 'told' | 'met' | 'fellout' | 'madeup' | 'closed' | 'opened' | 'review' | 'timetable' | 'policy' | 'works' | 'played'
  /** What somebody the story is about decided; something new that stands there now; something put right. */
  | 'chose' | 'built' | 'mended'
  /** A gale. Somebody starting a shop, or finding something to do in a place nobody was using. A shop that has given up, or a place with boards over the windows. */
  | 'storm' | 'started' | 'shut'
  /** Something somebody was waiting for, that did not come: nobody about the job, nobody to take the house. */
  | 'nobody';
/** Something that happened. `why` lists earlier event ids that directly caused it. */
export interface TownEvent { id: number; t: number; kind: TownEventKind; who: Pid[]; spot?: SpotId; n?: number; note?: string; why: number[] }
export interface Memory { event: number; t: number; tone: number; with: Pid }      // tone -100..100
export interface Belief { fact: number; value: number; sure: number; from: Pid | 0; root: number; t: number; /** How this account was obtained. Older memories have no receipt. */ via?: 'room' | 'phone' | 'notice' }
export interface PersonView {
  id: Pid; first: string; last: string; pron: Pronoun; age: number; born: number; died?: number; left?: number;
  home: HomeView | null; household: Pid[]; job: JobView | null; skills: Skill[]; temper: [number, number, number, number, number]; car: boolean;
  /** Household money in cents and this month's shortfall. */
  cash: number; short: number; health: number;
  want: { kind: 'rest' | 'work' | 'better' | 'train' | 'move' | 'mend' | 'care' | 'company' | 'leave'; about: Pid | 0; spot?: SpotId };
  ties: Tie[]; memories: Memory[];
}
export interface Sailing { from: SpotId; at: number; seats: number; days: 'week' | 'all'; running: boolean; /** average riders over the last quarter */ riders: number }
/** Orders from played scenes. Each is checked, journalled and can be refused. `because` names decisions already told with 'chose', and everything the order does is written down as coming from them. */
export type TownCommand = Order & { because?: readonly string[] };
export type Order =
  /** `asked`: Corvin Astley has come and asked for it, and it is the building he wants. He takes it whatever the books say, runs it for some years, and then has it empty. */
  | { k: 'works'; set: Partial<WorksPolicy>; by: Pid; asked?: true }
  | { k: 'loan'; cents: number; by: Pid }
  | { k: 'promise'; from: Pid; to: Pid; what: string; due: number }
  | { k: 'settle'; promise: number; kept: boolean }
  | { k: 'tell'; from: Pid; to: Pid; fact: number; sure?: number; /** A conversation staged in person. */ spot?: SpotId }
  | { k: 'fact'; subject: Pid; what: string; value: number; seenBy: Pid[] }
  | { k: 'feel'; who: Pid; about: Pid; trust?: number; warmth?: number; strain?: number }
  /** `first` is for a first day. `keeps` is whoever has to stay on until they come: somebody of that first name who does the same work there, or failing that whoever's hours end nearest before. */
  | { k: 'late'; who: Pid; minutes: number; why?: string; first?: boolean; keeps?: string } | { k: 'absent'; who: Pid; until: number; at: SpotId }
  | { k: 'hire'; who: Pid; firm: Firm; role: string; start: number; end: number; spot: SpotId; wage: number; apprentice?: boolean } | { k: 'quit'; who: Pid } | { k: 'retire'; who: Pid }
  | { k: 'die'; who: Pid; spot: SpotId } | { k: 'leave'; who: Pid } | { k: 'house'; who: Pid; home: number }
  | { k: 'cash'; who: Pid; cents: number; note: string }
  | { k: 'evidence'; crossing: 'counted' | 'left behind' | 'late' | 'petition'; n: number; by: Pid }
  | { k: 'sailing'; at: number; running: boolean; by: Pid }
  /** What there is for getting over the Cut from now on. `nights` is how many nights a week somebody answers the small boat after eight, 0 to 7, and only means anything with 'call'. */
  | { k: 'crossing'; way: CrossingWay; nights?: number; by: Pid }
  /** Until that minute nothing but a scene kills them or takes them out of Bellwether, and nobody they would have to go with goes either. */
  | { k: 'stay'; who: Pid; until: number }
  /** The place they have now is theirs until that minute, however quiet the month is, and they do not walk out of it either. A scene is waiting to find them there. */
  | { k: 'keeps'; who: Pid; until: number }
  /** Until that minute the bank lets the works ride, for as long as it belongs to people who live here. They do not stop while it does, and nobody from outside comes asking. What they are short of goes on the bill, and the bill is still there afterward. */
  | { k: 'lets'; until: number }
  | { k: 'remember'; who: Pid; with: Pid; tone: number; note: string }
  /** Somebody the story is about has decided something. `key` is the scene and the question, 'ruth/gate'. */
  | { k: 'chose'; who: Pid; key: string; option: string }
  /** Somebody means to come, on a day that has not come yet. `who` is one of the people the story knows and the town has not met, or somebody who went away; left out, it is a stranger. A child is born to `to`. The rest look for a room and for work like anybody else, and give up like anybody else. */
  | { k: 'comes'; who?: Pid; to: Pid; as: 'family' | 'child' | 'sweetheart'; on: number; brings?: boolean; stay?: number; note: string }
  /** Somebody who would have come, and is not going to. `note` is what they write instead, and it comes on the day they would have. The home they would have had stands empty because of it. */
  | { k: 'wont'; who?: Pid; to: Pid; on: number; brings?: boolean; note: string }
  /** One of the people the story knows is on the way, and has a day. Only if `to` lives here by then, with somebody. */
  | { k: 'born'; who: Pid; to: Pid; on: number; stay?: number }
  /** They mean to go, and whoever would go with them. */
  | { k: 'goes'; who: Pid; on: number; note: string }
  /** On that day they go to the works and ask to be taught. */
  | { k: 'asks'; who: Pid; skill: Skill; on: number }
  /** One of today's boats from the yard, or buses to the station, stands for a few minutes. None at all: the bus will not. `at` is when it should go, in minutes after midnight. */
  | { k: 'held'; by: Pid; what: 'boat' | 'bus'; at: number; minutes: number }
  /** Something was shown to the children at the hall this evening. `who` is there to explain it, or was expected and was not. */
  | { k: 'shows'; who: Pid; to: Pid; skill: Skill; there: 'on time' | 'late' | 'no'; note: string }
  /** Out in the cold for longer than they should have been. */
  | { k: 'cold'; who: Pid; minutes: number; note: string };
export type CrossingWay = 'boats' | 'bridge' | 'call' | 'none';
export type TownReply = { ok: true; event: number; id?: number } | { ok: false; why: string };
export interface Census { t: number; living: number; everLived: number; households: number; homes: number; vacant: number; working: number; seeking: number; children: number; retired: number; carless: number; meanTies: number; bridges: number; solitary: number; events: number; pending: number; worksOpen: boolean; /** Ferry and launch departures that run. None unless the crossing is 'boats'. */ sailings: number; crossing: CrossingWay; short: number }

/** Something true, whoever does or does not know it. `root` is the event it is about. */
export interface Fact { id: number; subject: Pid; what: string; value: number; root: number; t: number; weight: number }
export interface Promised { id: number; from: Pid; to: Pid; what: string; made: number; due: number; state: 'open' | 'kept' | 'broken' | 'forgiven'; event: number; answer?: number }
/** Asking to be taught a trade. `why` is what the answer said. */
export interface Application { id: number; who: Pid; firm: Firm; trade: Skill; t: number; state: 'waiting' | 'accepted' | 'refused' | 'withdrawn'; event: number; decided?: number; why?: string; answer?: number }
/** One stretch of somebody's day. */
export interface Stretch { from: number; until: number; spot: SpotId; doing: Whereabouts['doing']; expectedBy: Pid | 0; note?: string }
/** What one person has on their mind right now. It is only what the town really holds, so most lists are empty most of the time. */
export interface Plate {
  /** Promises still open, by them and to them. */
  promises: Promised[];
  /** Work they have said yes to and not begun; `from` is the first day. People here answer on the spot, so an offer is never left open and there is no list of those. */
  starting?: { firm: Firm; role: string; spot: SpotId; start: number; end: number; wage: number; from: number };
  /** Asked to be taught a trade and not heard back. */
  applied: Application[];
  /** Cents behind on the rent. */
  short: number;
  /** In bed or at the clinic, in this household, themselves included. */
  ill: Pid[];
  /** The day they mean to leave Bellwether, or somebody they would go with does. Things can still change their mind. */
  leaving?: { t: number; why: string };
  /** A day two people have picked to look for a shared home. They may not find one. */
  lookingTogether?: { t: number; with: Pid };
  /** What they have been told in the last sixty days. A story here gets less certain as it travels, never different: `true` is false only when the thing has changed since. */
  heard: { belief: Belief; true: boolean }[];
  /** The last thirty days of anybody they have a tie to, newest first, twelve at most. Not what they were part of themselves, and not who said what to whom. */
  news: TownEvent[];
}

// ---- The town as a place. Everything in here names the event that left it so. 0 is how it already was on the first morning.
export type PlaceOwner = 'person' | 'partners' | 'linus' | 'cooperative' | 'astley' | 'outside' | 'county' | 'nobody';
/** Something that was not there at first. `years` is how long it has stood, which for a tree is how big it is. `name` is what kind of tree, or whose name is on the bench; `n` is how many swings. */
export interface Added { what: Feature; event: number; t: number; years: number; by?: Pid; name?: string; of?: Pid; n?: number }
export interface PlaceView {
  /** 'works', 'grocer', 'rail', or 'home:45'. `drawn` is the name of the picture, for a home there is one picture of: 'gus', 'rose'. */
  id: string; spot: SpotId; kind: LotKind; name: string; drawn?: string;
  /** What it is being used for, or not, since when, and what made it so. `since` 0 is longer than anybody has written down. */
  use: Use; since: number; event: number;
  /** Boards over them; somebody in there and awake at this minute; or neither. */
  windows: 'boarded' | 'lit' | 'dark';
  /** How many live there or work there, and how many of them are in there and up. */
  people: number; inside: number;
  /** Who lives there, oldest first, or who keeps it. */
  who: Pid[]; whoEvent: number;
  owner: { kind: PlaceOwner; who: Pid | 0; event: number };
  /** 9 is new, 0 is falling down. `worn` says the same in years: how long an ordinary house with people in it goes without being seen to before it looks like this, 0 to 55. */
  condition: number; worn: number;
  /** Whole years since somebody last saw to it, and the event. On the first morning, as many as it looks. */
  seen: { years: number; t: number; event: number };
  /** Nothing when it has never had paint on it. */
  paint: { color: Color; years: number; t: number; event: number } | null;
  sign: { text: string; event: number } | null;
  added: Added[];
  /** Only the works: how many of the four bays were open, and whether there was a night shift. */
  bays?: number; night?: boolean;
  /** Only a shop somebody has opened: what they sell. 'bread', 'haircuts', 'tables and chairs'. */
  trade?: string;
}
/** A street of homes in numbers. `lit` is how many have somebody up and about in them, `fresh` how many were painted within four years, `tallest` the age of the oldest tree anybody planted. */
export interface StreetView { spot: SpotId; name: string; homes: number; used: number; empty: number; boarded: number; building: number; people: number; lit: number; condition: number; worn: number; worst: string; fresh: number; porches: number; ramps: number; trees: number; tallest: number }
export interface Fabric { t: number; places: PlaceView[]; streets: StreetView[] }

// ---- Why, and what came of it.
/** A decision, as it was written down when it was made. `far` is how many steps away it is from what was asked about. The game's own `decisions()` has what they knew at the time, under the same key. */
export interface Chosen { key: string; option: string; event: number; t: number; who: Pid; far: number }
export interface Because {
  /** From what was asked about back to where it began, each of them because of the next. */
  spine: TownEvent[]; ends: 'decision' | 'first morning' | 'nobody wrote down why' | 'too far back';
  /** Every decision there is anywhere behind it, nearest first, and how many things are behind it in all. */
  choices: Chosen[]; behind: number;
}
/** How somebody stood at a minute: here, or not any more, or not yet; behind which door, at what work, with whom; and what made each of those so (0: it was so before anybody wrote it down). `firm` is empty when they work for themselves. */
export interface Stood { who: Pid; is: 'here' | 'left' | 'died' | 'not yet'; home: { id: number; name: string } | null; work: { firm: Firm | ''; role: string } | null; partner: Pid | 0; events: { is: number; home: number; work: number; partner: number } }
/** What two histories were compared by, at one step on the way back from something that is in only one of them.
 *  'record': it is a cause written down in its own town, and is in only one of them as well. All the others are comparisons, and nobody in either town knows of them:
 *  'instead', what happened to the same person, home or place at that same minute in the other town; 'opening', the same place on the books, filled by somebody else; 'home', the same front door; 'place', the same building or stretch of road; 'person', the same person; 'household', somebody behind the same front door; 'works', the works; 'known', somebody they knew; 'street', a home on the same street.
 *  `lot` is whose it was, in either town (`whose` finds them). */
export interface ApartAbout { by: 'record' | 'instead' | 'opening' | 'home' | 'place' | 'person' | 'household' | 'works' | 'known' | 'street'; place?: string; lot?: number; spot?: SpotId }
/** One step: which of the two histories it is in, what it is there, and how the step before got to it. Numbers in `event` belong to that history. */
export interface ApartStep { side: 'here' | 'there'; event: TownEvent; about: ApartAbout }
/** The way back from something that happened in only one of two histories of the same town, to what somebody decided. `parted` is where the record in its own town runs out: the last step that is written down as a cause and is in only one of them. `both` are its causes, which are the same in the two. `compared` counts the steps that are not in anybody's record. */
export interface Parted { steps: ApartStep[]; parted: ApartStep; both: TownEvent[]; compared: number; ends: 'decision' | 'nobody wrote down why' }
/** Everything that is in only one of the two. `record`: written down all the way back to what was decided, and every step of it is in only that one. `chained`: written down all the way back too, but by way of something that came to pass in both. `compared`: only a comparison gets there. `neither`: nothing does (by kind). `years` counts from the first difference. */
export interface ApartShares { here: number; there: number; record: number; chained: number; compared: number; neither: number; kinds: Partial<Record<TownEventKind, number>>; years: number[] }
/** Somebody it got to: the first time, by what, in how many steps, and how often since. */
export interface Reached { who: Pid; t: number; event: number; far: number; times: number }
/** `events` and `everybody` and `everywhere` are true counts, however short the lists. `years` is how many things came of it in each year after. */
export interface Led { from: number; events: number; years: number[]; people: Reached[]; everybody: number; places: { id: string; t: number; event: number; far: number }[]; everywhere: number }
/** One building, oldest first. `left` is how many small things were left out. */
export interface History { id: string; pages: TownEvent[]; left: number }
/** One look at a place on the way back: how it was then, and what had happened to it since the look before that. In here `inside` is everybody who has any business there, whatever the hour. */
export interface Frame { t: number; place: PlaceView; pages: TownEvent[]; more: number }

export interface TownApi {
  readonly seed: number; readonly now: number;
  advance(to: number, steps?: number): boolean;
  clone(): TownApi;
  person(id: Pid): PersonView | undefined;
  living(): Pid[];
  whereabouts(id: Pid, t: number): Whereabouts;
  present(spot: SpotId, t: number, limit?: number): Whereabouts[];
  events(q?: { since?: number; until?: number; who?: Pid; kinds?: TownEventKind[]; limit?: number }): TownEvent[];
  event(id: number): TownEvent | undefined;
  beliefs(id: Pid): Belief[];
  sailings(): Sailing[];
  tell(c: TownCommand): TownReply;
  census(): Census;
  digest(): string;
  pack(): object;
  fact?(id: number): Fact | undefined;
  promise?(id: number): Promised | undefined;
  applications?(q?: { who?: Pid; since?: number; limit?: number }): Application[];
  homes?(q?: { vacant?: boolean }): HomeView[];
  day?(id: Pid, t: number): Stretch[];
  plate?(id: Pid): Plate | undefined;
  /** The whole town as a place at any minute up to now; one place; one street's homes in order. */
  fabric?(t?: number): Fabric;
  place?(id: string, t?: number): PlaceView | undefined;
  street?(spot: SpotId, t?: number, most?: number): PlaceView[];
  /** What is behind an event, or behind the way a place is at `t`: to the nearest decision, or to the one named. */
  because?(what: number | string, o?: { to?: string; most?: number; t?: number }): Because;
  /** Everybody and everywhere that an event, or a decision by its key, has got to so far. */
  led?(from: number | string, most?: number): Led | undefined;
  history?(id: string, o?: { since?: number; until?: number; most?: number }): History | undefined;
  reel?(id: string, o?: { from?: number; to?: number; step?: number; most?: number; pages?: number }): Frame[];
  chosen?(): Chosen[];
  stood?(who: Pid, t?: number): Stood | undefined;
  lot?(who: Pid): number;
  whose?(lot: number): Pid | 0;
}
