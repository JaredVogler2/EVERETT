// Everything that is true in Bellwether, as numbers. No behaviour lives here
// beyond keeping lists straight and writing things down.
import { DAY, dayOf, START, YEAR } from '../clock.ts';
import { bits, Digest, roll, word } from '../dice.ts';
import { FIRMS, HERE, hm, KIND, weekday } from './codes.ts';
import { Diary, Log, monthNo, Table, Words } from './store.ts';
import type { PackedTable } from './store.ts';
import { ALL_RUNNING, RUNS } from './travel.ts';
import type { Works } from '../works/index.ts';

export const TIES_EACH = 12, BELIEFS_EACH = 12, MEMORIES_EACH = 8;

export class People extends Table {
  born = new Int32Array(this.cap); gone = new Int32Array(this.cap); fate = new Uint8Array(this.cap);
  first = new Uint16Array(this.cap); last = new Uint16Array(this.cap); pron = new Uint8Array(this.cap);
  /** Five nibbles: patience, pride, warmth, caution, curiosity. */
  temper = new Int32Array(this.cap);
  skills = new Int32Array(this.cap);
  /** The trade they would learn if somebody let them, plus one. */
  aim = new Uint8Array(this.cap);
  /** On one of the county's courses: by day, or two evenings a week for somebody with a job. */
  course = new Uint8Array(this.cap);
  mother = new Int32Array(this.cap); father = new Int32Array(this.cap); partner = new Int32Array(this.cap);
  house = new Int32Array(this.cap); next = new Int32Array(this.cap);
  post = new Int32Array(this.cap);
  /** A place they have said yes to and not started. */
  coming = new Int32Array(this.cap);
  /** Work on their own account: 1 a plot, 2 odd jobs, 3 a stall, 4 lessons. */
  own = new Uint8Array(this.cap);
  retired = new Uint8Array(this.cap);
  /** Out of work and looking since this minute. 0 when not looking. */
  seek = new Int32Array(this.cap);
  health = new Uint8Array(this.cap);
  /** Something that will not mend: 1 a nuisance, 2 cannot do heavy work or walk far, 3 needs somebody. */
  limit = new Uint8Array(this.cap);
  ill = new Int32Array(this.cap);
  /** Times late lately. Fades. */
  late = new Uint8Array(this.cap);
  /** Boats earlier than strictly needed, since being left behind. */
  early = new Uint8Array(this.cap);
  want = new Uint8Array(this.cap); about = new Int32Array(this.cap); where = new Uint8Array(this.cap);
  /** The event that most explains how things are for them now. */
  why = new Int32Array(this.cap);
  /** Newest row of each of their histories. */
  row = new Int32Array(this.cap); gap = new Int32Array(this.cap); tale = new Int32Array(this.cap);
  /** Raised when plans change, so that old wake-ups mean nothing. */
  rBody = new Int32Array(this.cap); rWork = new Int32Array(this.cap); rHeart = new Int32Array(this.cap);
  tTo = new Int32Array(this.cap * TIES_EACH); tKind = new Uint8Array(this.cap * TIES_EACH); tTrust = new Uint8Array(this.cap * TIES_EACH); tWarm = new Uint8Array(this.cap * TIES_EACH); tStrain = new Uint8Array(this.cap * TIES_EACH); tMet = new Int32Array(this.cap * TIES_EACH);
  bFact = new Int32Array(this.cap * BELIEFS_EACH); bValue = new Int32Array(this.cap * BELIEFS_EACH); bSure = new Uint8Array(this.cap * BELIEFS_EACH); bFrom = new Int32Array(this.cap * BELIEFS_EACH); bRoot = new Int32Array(this.cap * BELIEFS_EACH); bEyes = new Int32Array(this.cap * BELIEFS_EACH); bAt = new Int32Array(this.cap * BELIEFS_EACH);
  /** No medium recorded, in the room, on the phone, or named on a notice. */
  bVia = new Uint8Array(this.cap * BELIEFS_EACH);
  mEvent = new Int32Array(this.cap * MEMORIES_EACH); mTone = new Int8Array(this.cap * MEMORIES_EACH); mWith = new Int32Array(this.cap * MEMORIES_EACH);
  /** Nothing but a scene kills them or takes them out of Bellwether before this minute. */
  stay = new Int32Array(this.cap);
  /** What their luck goes by, for anybody who was not here at the start. See `State.lot`. */
  lot = new Int32Array(this.cap);
  /** The event that brought them here, for anybody who was not here at the start: being born, or getting off the train. */
  came = new Int32Array(this.cap);
  /** How they got the job they have, who they are with, and what first made them want the trade they want. Events, or 0. */
  got = new Int32Array(this.cap); pair = new Int32Array(this.cap); hope = new Int32Array(this.cap);
  /** The day somebody else got the job that would have been theirs. */
  lost = new Int32Array(this.cap);
  /** What put the two of them in the same place to begin with, tie by tie. */
  tWhy = new Int32Array(this.cap * TIES_EACH);
  /** The last thing that passed between them that either would mention. */
  tLast = new Int32Array(this.cap * TIES_EACH);
}
/** People who share a front door and a purse. */
export class Houses extends Table {
  home = new Int32Array(this.cap); head = new Int32Array(this.cap); size = new Uint8Array(this.cap);
  cash = new Float64Array(this.cap); car = new Uint8Array(this.cap);
  /** What could not be paid this month, and what is owed on the home altogether. */
  short = new Int32Array(this.cap); owed = new Int32Array(this.cap);
  /** Owed for this month and not yet asked for. */
  due = new Int32Array(this.cap);
  /** The missed payment that started it, and the minute the landlord stops waiting. */
  missed = new Int32Array(this.cap); until = new Int32Array(this.cap);
  why = new Int32Array(this.cap); rRent = new Int32Array(this.cap);
  /** Looking for somewhere else to live since this minute. */
  seek = new Int32Array(this.cap);
  /** The county helps with the rent. It takes a missed payment before anybody fills in the form. */
  help = new Uint8Array(this.cap);
}
export class Homes extends Table {
  spot = new Uint8Array(this.cap); name = new Uint16Array(this.cap); rent = new Int32Array(this.cap); owner = new Int32Array(this.cap); rooms = new Uint8Array(this.cap);
  house = new Int32Array(this.cap); empty = new Int32Array(this.cap);
  /** Day of the month and minute the rent is due. */
  day = new Uint8Array(this.cap); minute = new Uint16Array(this.cap);
  /** Newest routine row lived from here. */
  row = new Int32Array(this.cap);
  /** Not a home anybody rents: a cot, a bunk, a room that comes with the job. */
  kind = new Uint8Array(this.cap);
  /** What emptied it, or put it up. */
  free = new Int32Array(this.cap);
  /** The newest line about it in the record of places. See walls.ts. */
  wall = new Int32Array(this.cap);
  /** Its condition the last time anybody looked, 0 to 9, and one more. 0 when nobody has. */
  fit = new Uint8Array(this.cap);
  /** What luck about it goes by, for one built since the start. See `State.door`. */
  lot = new Int32Array(this.cap);
}
/** A place on somebody's books, filled or not. */
export class Posts extends Table {
  firm = new Uint8Array(this.cap); role = new Uint8Array(this.cap); name = new Uint16Array(this.cap); spot = new Uint8Array(this.cap);
  start = new Int16Array(this.cap); end = new Int16Array(this.cap); days = new Uint8Array(this.cap); wage = new Int32Array(this.cap);
  skill = new Uint8Array(this.cap); trade = new Uint8Array(this.cap); night = new Uint8Array(this.cap); learner = new Uint8Array(this.cap);
  who = new Int32Array(this.cap); since = new Int32Array(this.cap); open = new Int32Array(this.cap); tries = new Uint8Array(this.cap);
  /** 1 once the place itself has gone. */
  shut = new Uint8Array(this.cap);
  why = new Int32Array(this.cap); rev = new Int32Array(this.cap);
  /** Minutes the hours have been moved by, and taken off the end, to suit the only bus there is. */
  moved = new Int16Array(this.cap); cut = new Int16Array(this.cap);
  /** A scene put them there. Before this minute they are not the ones to go. */
  given = new Int32Array(this.cap);
  /** What luck about it goes by, for one made since the start. See `State.desk`. */
  lot = new Int32Array(this.cap);
}
/** Applications for training, kept for good with the reason. */
export class Asks extends Table {
  who = new Int32Array(this.cap); firm = new Uint8Array(this.cap); skill = new Uint8Array(this.cap); t = new Int32Array(this.cap);
  /** 0 waiting, 1 taken on, 2 refused, 3 withdrawn. */
  state = new Uint8Array(this.cap); decided = new Int32Array(this.cap); say = new Uint16Array(this.cap); event = new Int32Array(this.cap); answer = new Int32Array(this.cap); because = new Int32Array(this.cap);
}
export class Vows extends Table {
  from = new Int32Array(this.cap); to = new Int32Array(this.cap); what = new Uint16Array(this.cap); made = new Int32Array(this.cap); due = new Int32Array(this.cap);
  /** 0 open, 1 kept, 2 broken, 3 let go. */
  state = new Uint8Array(this.cap); event = new Int32Array(this.cap); answer = new Int32Array(this.cap); cents = new Int32Array(this.cap);
}
/** What somebody has said will happen on a day that has not come yet. See orders.ts. */
export class Plans extends Table {
  what = new Uint8Array(this.cap); who = new Int32Array(this.cap); to = new Int32Array(this.cap); on = new Int32Array(this.cap);
  a = new Int32Array(this.cap); b = new Int32Array(this.cap); say = new Uint16Array(this.cap);
  /** The event that said so, how often it has been put off, and whether it is over. */
  event = new Int32Array(this.cap); tries = new Uint8Array(this.cap); done = new Uint8Array(this.cap);
}

const TABLES = ['people', 'houses', 'homes', 'posts', 'asks', 'vows', 'plans'] as const;
const LOGS = ['events', 'cast', 'causes', 'days', 'gaps', 'facts', 'boats', 'walls'] as const;
const PLAIN = ['seed', 'now', 'mask', 'boatWhy', 'worksWhy', 'worksOpen', 'worksRev', 'budget', 'worked', 'cutAt', 'petition', 'shutBy', 'talked', 'owned', 'relief', 'schoolFrom', 'boardFrom', 'scheduleFrom', 'dispatchFrom'] as const;
const SMALL = ['account', 'level', 'aimed', 'chief', 'riders', 'left', 'slack', 'asking', 'names', 'tally', 'roots', 'places', 'lack', 'held', 'taken', 'filled', 'shops'] as const;
/** Money that is nobody's here: the rest of the world, and the works, which keeps its own books. */
export const OUTSIDE = FIRMS.length, THE_WORKS = FIRMS.length + 1;

export interface Packed {
  format: 1; plain: Record<string, number>; words: string[]; tables: Record<string, PackedTable>; logs: Record<string, Int32Array>;
  small: Record<string, Int32Array | Float64Array | Uint8Array>; diary: ReturnType<Diary['pack']>; works: object; seekers: Int32Array;
}

/** Things that could have gone to somebody else, if somebody else had been there instead. */
const PICKED = new Set<number>([KIND.hired, KIND.moved, KIND.partnered, KIND.accepted, KIND.gave, KIND.built, KIND.opened, KIND.started]);
const HOUR = word('what time'), LUCK = word('whose luck'), TOLD = word('which story'), BOOK = 16384;
export class State {
  seed = 0; now = START;
  /** Which sailings run, by bit, and the event that last changed them. */
  mask = ALL_RUNNING; boatWhy = 0;
  worksWhy = 0; worksOpen = 1; worksRev = 0;
  /** Riders a day the county wants to see on a sailing before it stops asking what it costs. */
  budget = 0;
  /** The last day the works was given labour for, the last time a sailing was cut, and names on the paper by the ferry. */
  worked = 0; cutAt = 0; petition = 0;
  /** Which of the works' outside owners have had enough of it, and the words for why the last meeting about it came to nothing. */
  shutBy = 0; talked = 0;
  /** Whose the works is, as far as the town has been told. 0 is Gus and Linus. */
  owned = 0;
  /** When the crossing began using two watches. Zero until an older town moves forward. */
  relief = 1;
  /** First midnight whose school crossings honour absences known by dawn. */
  schoolFrom = START;
  /** The first uncounted morning when work and visits check the walk to the pier. */
  boardFrom = START;
  /** First full day on the new birthday, relief and clinic timetable. */
  scheduleFrom = START;
  /** First full day the late launch has to clear its watch before sailing. */
  dispatchFrom = START;
  people = new People(1); houses = new Houses(1); homes = new Homes(1); posts = new Posts(1); asks = new Asks(1); vows = new Vows(1); plans = new Plans(1);
  /** t, kind|spot|counts, n, words, first in cast, first in causes */
  events = new Log(6);
  /** person, event, that person's one before */
  cast = new Log(3); causes = new Log(1);
  /** Routines with the minute they began to be true. See plan.ts. */
  days = new Log(12);
  /** Times when somebody was not where their routine says. */
  gaps = new Log(8);
  /** subject, what, value, event, t, weight */
  facts = new Log(6);
  /** from, sailings, event */
  boats = new Log(3);
  /** The record of places: the line before about the same place, which place, what, how much, the event that did it, and when it was written. See walls.ts. */
  walls = new Log(6);
  words = new Words();
  diary = new Diary(monthNo(START));
  /** Cents held by each firm, then everywhere else, then what has gone to the works less what came from it.
   *  With the households' cash this always comes to the same total. */
  account = new Float64Array(FIRMS.length + 2);
  /** How trade is for each firm, per 1000. */
  level = new Int32Array(FIRMS.length);
  /** Places each firm wants filled. */
  aimed = new Int32Array(FIRMS.length);
  chief = new Int32Array(FIRMS.length);
  /** Riders on each run on the last twelve counted days, and how many were left on the pier. */
  riders = new Int32Array(RUNS * 12); left = new Int32Array(RUNS * 12);
  /** Minutes a hand at the works loses on an ordinary day, by trade, counted on the last sample day. */
  slack = new Int32Array(7);
  /** Evidence handed in since the last review: counted, left behind, late, petition, then the events it came in with. */
  asking = new Int32Array(24);
  /** One bit for every whole name already used. */
  names = new Uint8Array(0);
  /** Plain counts of things that happened, for the census. */
  tally = new Int32Array(48);
  /** What was decided by somebody the story is about: how many, then the event of each. */
  roots = new Int32Array(64);
  /** The newest line about each place that is not somebody's home. */
  places = new Int32Array(64);
  /** The last few things that went wrong at the works. See trouble.ts and hands.ts. */
  lack = new Int32Array(32);
  /** The one evening a boat or a bus did not go by the board: the day, then which boat, how many minutes and the event, then the same for the bus. */
  held = new Int32Array(8);
  /** The last sixteen people who stopped looking for work because they found some, and the last sixteen front doors somebody moved in behind: where to write next, then who or which, and the event. */
  taken = new Int32Array(1 + 2 * 64); filled = new Int32Array(1 + 2 * 64);
  /** The three places on Front Street that change hands, sixteen numbers each. See shops.ts. */
  shops = new Int32Array(48);
  /** The home last settled on, and what it was that took a better one. Never kept. */
  beaten: { home: number; gone: number[]; friend: number[] } = { home: 0, gone: [], friend: [] };
  /** What everything written down just now comes from, while an order or a plan is being carried out. Never kept. */
  since: number[] = [];
  /** How much had been written down when the thing going on now began. Never kept. */
  fresh = 0;
  works!: Works;
  /** People looking for work, lowest number first. */
  seekers: number[] = [];

  // Two towns that differ by one answer should only differ in what that answer reached. So nothing here is
  // thrown by how many things have happened, or how many people have come, before it.
  /** What somebody's luck goes by. Whoever was here at the start has their own number. Anybody since has one from how they came. */
  lot(p: number): number { return this.people.lot[p] || p; }
  /** The same for a home, and for a place on somebody's books. */
  door(home: number): number { return this.homes.lot[home] || home; }
  desk(j: number): number { return this.posts.lot[j] || j; }
  /** The same, for somebody who has just come: whose child, or what brought them. */
  luck(a: number, b: number, c: number): number { return bits(this.seed, LUCK, a, b, c) >>> 1 | 1 << 24; }
  /** One story, told apart from the others by whose it is, what it says and when it was. */
  tag(f: number): number { const F = this.facts; return bits(this.seed, TOLD, this.lot(F.get(f, 0)), word(this.words.list[F.get(f, 1)]), this.events.get(F.get(f, 3), 0)); }
  /** Everybody who has ever lived here, each on a page of their own. Worked out again after a copy. */
  private book = new Int32Array(0); private read = 0;
  /** Anybody at all, dead or gone or not. One more name in the book leaves nearly every other draw where it was. */
  anybody(process: number, a: number, b: number, c = 0): number {
    const P = this.people; if (!this.book.length || this.read > P.n) { this.book = new Int32Array(BOOK); this.read = 0; }
    while (this.read < P.n) { const p = ++this.read, l = P.lot[p]; let at = (l ? bits(this.seed, LUCK, l) : p) & BOOK - 1; for (let i = 0; this.book[at] && i < BOOK; i++) at = at + 1 & BOOK - 1; this.book[at] = p; }
    for (let i = 0; i < 160; i++) { const p = this.book[bits(this.seed, process, a, b, (c + Math.imul(i, 0x9e3779b1)) | 0) & BOOK - 1]; if (p) return p; } return 0;
  }
  /** A minute on day d when somebody would really do a thing like that: up, dressed, and not yet in bed. */
  daytime(d: number, key: number, k = 0): number { return d * DAY + hm(8, 20) + roll(760, this.seed, HOUR, key, d, k); }
  /** A minute on day d when there is somebody in the office. */
  office(d: number, key: number, k = 0): number { return d * DAY + hm(9) + roll(450, this.seed, HOUR, key, d, k + 1000); }
  /** People move on a Saturday, before lunch. The first one from t on. */
  saturday(t: number, key: number): number { let d = dayOf(t); while (weekday(d) !== 5) d++; return d * DAY + hm(8, 30) + roll(240, this.seed, HOUR, key, d, 2000); }

  copy(): State {
    const o = new State();
    for (const k of PLAIN) o[k] = this[k];
    for (const k of TABLES) (o as unknown as Record<string, Table>)[k] = this[k].copy();
    for (const k of LOGS) o[k] = this[k].copy();
    for (const k of SMALL) (o as unknown as Record<string, unknown>)[k] = this[k].slice();
    o.words = this.words.copy(); o.diary = this.diary.copy(); o.works = this.works.clone(); o.seekers = this.seekers.slice();
    return o;
  }
  pack(): Packed {
    const plain: Record<string, number> = {}, tables: Packed['tables'] = {}, logs: Packed['logs'] = {}, small: Packed['small'] = {};
    for (const k of PLAIN) plain[k] = this[k];
    for (const k of TABLES) tables[k] = this[k].pack();
    for (const k of LOGS) logs[k] = this[k].pack();
    for (const k of SMALL) small[k] = this[k].slice();
    return { format: 1, plain, words: [...this.words.list], tables, logs, small, diary: this.diary.pack(), works: this.works.pack(), seekers: Int32Array.from(this.seekers) };
  }
  static open(p: Packed, works: (packed: object) => Works): State {
    if (!p || p.format !== 1) throw new RangeError('This is not a town, or it was packed by rules that are not here');
    const o = new State();
    for (const k of PLAIN) o[k] = p.plain[k] ?? 0;
    // A town put away before there was a table, a log or a list has nothing in it.
    for (const k of TABLES) if (p.tables[k]) (o[k] as Table).fill(p.tables[k]);
    for (const k of LOGS) if (p.logs[k]) o[k] = Log.open(o[k].wide, p.logs[k]);
    for (const k of SMALL) if (p.small[k]) { const mine = o[k], c = p.small[k]; if (mine.length > c.length) mine.set(c as never); else (o as unknown as Record<string, unknown>)[k] = c.slice(); }
    o.words = Words.open(p.words); o.diary = Diary.open(p.diary); o.works = works(p.works); o.seekers = [...p.seekers];
    return o;
  }
  /** One short text that changes if anything that matters has. */
  digest(): string {
    const d = new Digest();
    for (const k of PLAIN) if ((k !== 'owned' && k !== 'relief' && k !== 'schoolFrom' && k !== 'boardFrom' && k !== 'scheduleFrom' && k !== 'dispatchFrom') || this[k]) d.int(this[k]);
    for (const k of TABLES) { d.text(k).int(this[k].n); this[k].each((_, c, count) => d.ints(c, count)); }
    for (const k of LOGS) { const l = this[k]; d.text(k).int(l.n); for (let i = 0, left = (l.n + 1) * l.wide; left > 0 && i < l.sheets.length; i++) { d.ints(l.sheets[i], Math.min(left, l.sheets[i].length)); left -= l.sheets[i].length; } }
    for (const k of SMALL) d.ints(this[k]);
    for (const w of this.words.list) d.text(w);
    d.ints(this.diary.pack().rows).ints(this.seekers).text(this.works.digest());
    return d.done();
  }
  get bytes(): { tables: number; logs: number; diary: number } {
    let tables = 0, logs = 0; for (const k of TABLES) tables += this[k].bytes; for (const k of LOGS) logs += this[k].bytes;
    return { tables, logs, diary: this.diary.bytes };
  }

  // ---- writing things down
  /** Something happened, now. Returns its number, which never changes. */
  /** The last time a thing of this kind was written down about somebody, no further back than their last few dozen lines. Or 0. */
  last(p: number, kind: number, most = 60): number { for (let c = this.people.tale[p]; c && most-- > 0; c = this.cast.get(c, 2)) { const e = this.cast.get(c, 1); if (this.kindOf(e) === kind) return e; } return 0; }
  tell(kind: number, who: readonly number[], o: { spot?: number; n?: number; say?: string; why?: readonly number[] } = {}): number {
    this.tally[kind]++; const e = this.events.add(), E = this.events, C = this.cast, W = this.causes, at = C.n + 1, from = W.n + 1; let causes = 0;
    const link = (w: number): void => { if (!(w > 0 && w < e) || causes > 8) return; for (let i = from; i <= W.n; i++) if (W.get(i, 0) === w) return; W.set(W.add(), 0, w); causes++; };
    if (o.why) for (const w of o.why) link(w); for (const w of this.since) link(w);
    // Somebody who was not always here is only in this because they came. It is the last thing to be said, and only where it was a matter of who there was, or where there is nothing else to say.
    if (!causes || PICKED.has(kind)) for (let i = 0; i < who.length && i < 2; i++) link(this.people.came[who[i]]);
    for (const p of who) { const c = C.add(); C.set(c, 0, p); C.set(c, 1, e); C.set(c, 2, this.people.tale[p]); this.people.tale[p] = c; }
    E.set(e, 0, this.now); E.set(e, 1, kind | (o.spot === undefined ? 0 : o.spot + 1) << 8 | who.length << 16 | causes << 24);
    E.set(e, 2, o.n ?? 0); E.set(e, 3, o.say ? this.words.id(o.say) : 0); E.set(e, 4, at); E.set(e, 5, from);
    return e;
  }
  kindOf(e: number): number { return e > 0 ? this.events.get(e, 1) & 255 : -1; }
  /** Writes one more line in a ring. There is one for the last homes to go and one for the last people to find work. */
  latest(ring: Int32Array, id: number, e: number): void { const i = ring[0] % (ring.length >> 1); ring[1 + i * 2] = id; ring[2 + i * 2] = e; ring[0] = i + 1; }
  /** The event, if it was within so many days. Otherwise nobody would mention it. */
  lately(e: number, days: number): number { return e && this.now - this.events.get(e, 0) <= days * DAY ? e : 0; }
  /** What one grown person's money goes back to: how they got the job they have, or how they come to have none. */
  lives(p: number): number { const P = this.people; return P.post[p] || P.own[p] ? P.got[p] : P.why[p]; }

  // ---- lists
  age(p: number): number { return Math.floor((this.now - this.people.born[p]) / YEAR); }
  /** A scene has said they are staying for now. */
  stays(p: number): boolean { return this.people.stay[p] > this.now; }
  /** A scene is waiting to find them at their work. */
  kept(p: number): boolean { return this.stays(p) && this.posts.given[this.people.post[p]] > this.now; }
  here(p: number): boolean { return p > 0 && p <= this.people.n && this.people.fate[p] === HERE; }
  /** A household's members, lowest number first. */
  members(h: number): number[] { const out: number[] = []; for (let p = this.houses.head[h]; p; p = this.people.next[p]) out.push(p); return out; }
  /** Starts or stops somebody looking for work. */
  look(p: number, on: boolean): void {
    const P = this.people, L = this.seekers; if (on === P.seek[p] > 0) return;
    P.seek[p] = on ? this.now : 0; let i = 0; while (i < L.length && L[i] < p) i++;
    if (on) L.splice(i, 0, p); else if (L[i] === p) L.splice(i, 1);
  }
  join(p: number, h: number): void {
    const P = this.people, H = this.houses; P.house[p] = h; H.size[h]++;
    let at = H.head[h]; if (!at || at > p) { P.next[p] = at; H.head[h] = p; return; }
    while (P.next[at] && P.next[at] < p) at = P.next[at];
    P.next[p] = P.next[at]; P.next[at] = p;
  }
  part(p: number): void {
    const P = this.people, H = this.houses, h = P.house[p]; if (!h) return;
    if (H.head[h] === p) H.head[h] = P.next[p]; else { let at = H.head[h]; while (at && P.next[at] !== p) at = P.next[at]; if (at) P.next[at] = P.next[p]; }
    P.next[p] = 0; P.house[p] = 0; H.size[h]--;
  }
  spotOf(p: number): number { const h = this.people.house[p]; return h ? this.homes.spot[this.houses.home[h]] : -1; }
  /** How many one run has left on the pier lately, past the two or three who are always late. */
  packed(run: number): number { const c = this.tally[COUNTED], n = run < 0 ? 0 : Math.min(3, c); let sum = 0; for (let k = 1; k <= n; k++) sum += this.left[run * 12 + (c - k) % 12]; return n ? Math.max(0, Math.round(sum / n) - 3) : 0; }
  temperOf(p: number, i: number): number { return this.people.temper[p] >> i * 4 & 15; }
}
/** Where the count of counted days is kept, after one for every kind of event. */
export const COUNTED = 47;
export const PATIENCE = 0, PRIDE = 1, WARMTH = 2, CAUTION = 3, CURIOSITY = 4;
