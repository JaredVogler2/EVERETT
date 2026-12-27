// Bellwether Air Works. Three planes in, one machine everybody needs, and a payday
// that comes round whether or not anything has been finished.
//
// The town calls week() with the minutes people really worked since the last call,
// payday() once a month, and acts on openings() when it can. set() and loan() are
// what a person can do about it. Everything else is a view and changes nothing.
//
// Money moves only through takeIn() and payOut(). A works that cannot meet a payday
// tries its cash, then the bank, then its owners. After that it stops, and settle.ts
// says who gets what. No date and no chapter can close it.
import type { Pid } from '../cast.ts';
import { DAY, MONTH_DAYS, MONTH_START, START, dayOf, minuteOf } from '../clock.ts';
import { Digest, between, bits, chance, roll } from '../dice.ts';
import { LOSSES, LOST, NO, SHIFT, line, work, type Job, type Shop } from './floor.ts';
import { clamp, cut, share, sum, up } from './money.ts';
import { BOOK, KINDS, activity, air, bank, buyer, callers, doubt, harvest, jigLuck, letting, postmaster, storm, tender, weekNo, weekday, type Air } from './outside.ts';
import { OWNERS, type Cut } from './owners.ts';
import { RANK, waterfall } from './settle.ts';
import { FIRST_HANDS, opening } from './start.ts';
import { TRADES, type ClaimTo, type Hand, type MoneyIn, type MoneyOut, type Opening, type Owner, type Trade, type WorksCause, type WorksClaim, type WorksHold, type WorksMonth, type WorksNews, type WorksOrder, type WorksPolicy } from './types.ts';

// ---- what things cost ----

/** Cents a month for a qualified pair of hands, by day. Nights pay fifteen in the hundred more. */
export const WAGES: Readonly<Record<Trade, number>> = { airframe: 340000, engine: 350000, electrical: 355000, inspect: 450000, machine: 345000, paint: 300000, stores: 265000 };
export const APPRENTICE = 150000;
/** What it comes to when everybody is paid the same. */
const EVERYBODY = 340000;
/** Hands each trade needs to keep 0..4 bays busy by day, and how many more to run a night. */
export const CREWS: Readonly<Record<Trade, readonly number[]>> = { airframe: [1, 5, 9, 14, 18], engine: [4, 5, 6, 8, 9], electrical: [1, 2, 4, 6, 8], inspect: [1, 1, 2, 2, 3], machine: [1, 2, 3, 4, 5], paint: [1, 1, 2, 4, 5], stores: [1, 2, 2, 4, 4] };
const NIGHTS: Readonly<Record<Trade, number>> = { airframe: 4, engine: 1, electrical: 1, inspect: 1, machine: 2, paint: 0, stores: 0 };
const RUNNING = 170000, PER_BAY = 45000, NIGHT = 110000;      // heat, light, insurance: a week
const UPKEEP = [0, 65000, 190000];                             // on the jig: a week
const RENT = 1150000;                                          // a month, as agreed in Year 0
const LET = [600, 720, 850, 1000, 1000];                       // per 1000 of it, by bays. Bay Four came with the lease.
const FARE = 2400;                                             // the launch, after the last ferry
const STAY = 150;                                              // minutes one person stays when they stay
const FIT_OUT = 900000;                                        // opening one more bay
const NEW_JIG = 6500000;
/** Who learns first when there are fewer places than trades. */
const SCARCE: readonly Trade[] = ['inspect', 'electrical', 'engine', 'airframe', 'machine', 'paint', 'stores'];
const PLACES = ['waiting', 'bay', 'bench', 'slip'] as const;
const BENCHES = 4;

// ---- the count of everything that has moved ----

const INS: readonly MoneyIn[] = ['deposits', 'balances', 'drawn', 'lent', 'capital', 'sales'];
const OUTS: readonly MoneyOut[] = ['wages', 'parts', 'rent', 'running', 'upkeep', 'rides', 'hired', 'interest', 'refunds', 'repaid', 'returned', 'owners'];
type BillKind = 'parts' | 'rent' | 'running' | 'upkeep' | 'hired' | 'interest' | 'refunds';
const BILLS: readonly BillKind[] = ['parts', 'rent', 'running', 'upkeep', 'hired', 'interest', 'refunds'];
const COUNTS = [
  'earned', 'kept',                                                          // wages booked to people, and the part a cooperative holds back
  'owe.parts', 'owe.rent', 'owe.running', 'owe.upkeep', 'owe.hired', 'owe.interest', 'owe.refunds', 'waived',
  'invoiced', 'fined', 'applied', 'credited', 'lostDebt', 'discount',        // work billed, deposits used against it, money still to come
  'left.wages', 'left.bills', 'left.bank', 'left.deposit', 'left.owner',     // what a closed works never paid
  'came', 'again', 'undone',                                                 // labour that arrived, was sent back, went home unfinished
  'jigOpen', 'jigUsed', 'jigDown', 'jigIdle',
  'partsBought', 'partsFitted', 'partsSold',
  'callers', 'turned', 'taken', 'finished', 'late', 'cancelled', 'sworn', 'swornLate',
] as const;
const LABOUR = ['given', 'stayed', 'lentIn', 'used', 'taught', 'idle'] as const;
type Count = MoneyIn | MoneyOut | (typeof COUNTS)[number];
const AT = Object.fromEntries([...INS, ...OUTS, ...COUNTS].map((name, i) => [name, i])) as Record<Count, number>;
const LAB = INS.length + OUTS.length + COUNTS.length, SIZE = LAB + LABOUR.length * 7;
const lab = (what: (typeof LABOUR)[number], k: number): number => LAB + LABOUR.indexOf(what) * 7 + k;
const GIVEN = lab('given', 0), STAYED = lab('stayed', 0), LENTIN = lab('lentIn', 0), USED = lab('used', 0), TAUGHT = lab('taught', 0), IDLE = lab('idle', 0);

// ---- what the works remembers ----

/** Money promised to the works. `missed` is how often it has not come. `pays` is not read until the day. */
interface Due { day: number; cents: number; order: number; missed: number; pays: number }
interface Bill { day: number; cents: number; kind: BillKind; order: number }
interface Loan { pid: Pid; cents: number; t: number }
interface Seen { pid: Pid; lot: number; k: number; night: boolean; apprentice: boolean; wage: number; since: number }
export interface State {
  seed: number;
  /** The last day worked. Wages are written up to the start of `paidTo`. `settled` is the last time the owners sat down with the figures, and `billed` what had been invoiced by then. */
  day: number; paidTo: number; settled: number; billed: number;
  open: boolean; notice: number; shut: number; why: string;
  policy: WorksPolicy;
  /** Settings a person made, and the day after which the owners feel free to change them. */
  stand: Record<string, number>;
  cash: number; bank: number;
  jobs: Job[]; past: Job[];
  dues: Due[]; bills: Bill[]; lent: Loan[];
  /** Parts for craft that have gone: [day, kind, units]. */
  coming: [number, number, number][]; shelf: number[];
  owing: Map<Pid, number>; shares: Map<Pid, number>;
  /** What each person kept late makes of a promise here, per 1000. Their own experience, or a friend's. */
  word: Map<Pid, number>; rides: [Pid, number, number][];
  old: WorksClaim[];
  /** What each kind of customer thinks of the place, 0..1000. */
  regard: number[]; mail: boolean; tender: number;
  wear: number; jigBack: number; jigWeek: number; noJig: boolean;
  crew: Seen[]; hands: number[]; payroll: number;
  /** How much of each trade's time finds work, per 1000, and the minutes a week it gives. */
  load: number[]; rate: number[]; jigLoad: number; busy: number; wait: number; short: number[];
  /** Working days since Monday, and where the counts stood then: given and used by trade, then the jig. */
  days: number; then: number[];
  thin: number; crowded: number; bayDay: number; behind: number; stop: boolean; poor: number; began: number;
  /** What an owner with money elsewhere has put in lately, less what they have had out of it. Under zero they are ahead. Fades by a twelfth a month. */
  sunk: number;
  /** Months running that some of the pay has been kept back, and how much of it the last time, per 1000. What somebody has offered for the place, and the last day anybody voted on such a thing. */
  held: number; back: number; offer: number; asked: number;
  /** Until that day the bank lets it ride, whatever is on the bill, as long as the people who have it live here. */
  lets: number;
  /** The day somebody who bought it for the building means to have it empty. */
  wants: number;
  n: Float64Array; mark: Float64Array; atMark: number; from: number;
  months: WorksMonth[];
  post: WorksNews[];
}

/** Pairs of hands by trade: on days, on nights, still learning, and qualified. */
interface Heads { at: number[]; after: number[]; young: number[]; skilled: number[] }
type Reply = { ok: true } | { ok: false; why: string };
const no = (why: string): Reply => ({ ok: false, why });
const yearOf = (day: number): number => Math.floor(day / 365);
const monthOf = (day: number): number => { const d = day % 365; let m = 11; while (MONTH_START[m] > d) m--; return m; };
/** The first day of the month after this one. */
const nextMonth = (day: number): number => { const y = yearOf(day), m = monthOf(day); return m === 11 ? (y + 1) * 365 : y * 365 + MONTH_START[m + 1]; };
export const dollars = (cents: number): string => (cents < 0 ? '-$' : '$') + String(Math.floor(Math.abs(cents) / 100)).replace(/\B(?=(\d{3})+$)/g, ',');
const byPid = (a: [Pid, number], b: [Pid, number]): number => a[0] - b[0];

export class Works {
  private readonly s: State;
  /** Worked out from the seed and the date. Not part of the state. */
  private air: Air | null = null;
  /** The jobs in the order they get the next free hour. Thrown away whenever that could have changed. */
  private row: Job[] | null = null;
  private constructor(s: State) { this.s = s; }

  static create(seed: number): Works {
    const o = opening(seed);
    return new Works({
      seed, day: dayOf(START) - 1, paidTo: 273, settled: 273, billed: 0, open: true, notice: 0, shut: 0, why: '',
      policy: Object.freeze({ bays: 3, night: false, training: 2, ride: 'promise', push: 'oldest', upkeep: 1, owner: 'partners' }), stand: {},
      cash: o.cash, bank: o.bank, jobs: o.jobs, past: [], dues: o.dues, bills: o.bills, lent: [], coming: [], shelf: KINDS.map(() => 0),
      owing: new Map(), shares: new Map(), word: new Map(), rides: [], old: [],
      regard: [760, 780, 740, 700, 800, 800, 1000], mail: true, tender: tender(seed, weekNo(dayOf(START))),
      wear: 340, jigBack: 0, jigWeek: 0, noJig: false,
      crew: [], hands: [...o.hands], payroll: o.payroll, load: TRADES.map(() => 500), rate: o.hands.map(n => n * SHIFT * 5), jigLoad: 400, busy: 3000, wait: 1000, short: TRADES.map(() => 0), days: 0, then: new Array<number>(15).fill(0),
      thin: 0, crowded: 0, bayDay: 0, behind: 0, stop: false, poor: 0, began: 0, sunk: 0, held: 0, back: 0, offer: 0, asked: 0, lets: 0, wants: 0,
      n: new Float64Array(SIZE), mark: new Float64Array(SIZE), atMark: o.cash, from: dayOf(START), months: [], post: [],
    });
  }

  get open(): boolean { return this.s.open; }
  get policy(): WorksPolicy { return this.s.policy; }
  get cash(): number { return this.s.cash; }
  /** Months running that some of everybody's pay has been kept back, how much of it the last time, per 1000, and what somebody from outside has offered for the place, until it has been voted on. */
  get held(): number { return this.s.held; }
  get back(): number { return this.s.back; }
  get offer(): number { return this.s.offer; }
  /** Is the bank waiting for its money, because of whose name is on the deed? */
  waits(day: number): boolean { return this.s.open && day < this.s.lets && !OWNERS[this.s.policy.owner].backing; }
  /** The bank gives its word. It is a loan and not a present: every cent of it is still owed the day after. */
  lets(t: number, until: number): Reply {
    const s = this.s; if (!s.open) return no('It is shut. There is nobody to lend to.'); if (s.notice) return no('The notice is up already.'); if (OWNERS[s.policy.owner].backing) return no('They have money of their own.');
    if (until <= t) return no('That is already past.'); s.lets = dayOf(until); return { ok: true };
  }

  clone(): Works {
    const s = this.s, c = new Works({
      ...s, stand: { ...s.stand }, jobs: s.jobs.map(j => ({ ...j, steps: j.steps.map(x => ({ ...x })), lost: j.lost.slice() })), past: s.past.slice(),
      dues: s.dues.slice(), bills: s.bills.slice(), lent: s.lent.slice(), coming: s.coming.slice(), shelf: s.shelf.slice(),
      owing: new Map(s.owing), shares: new Map(s.shares), word: new Map(s.word), rides: s.rides.slice(), old: s.old.slice(),
      regard: s.regard.slice(), crew: s.crew, hands: s.hands.slice(), load: s.load.slice(), rate: s.rate.slice(), short: s.short.slice(), then: s.then.slice(),
      n: s.n.slice(), mark: s.mark, months: s.months.slice(), post: s.post.slice(),
    });
    c.air = this.air;
    return c;
  }

  // ---- the week ----

  /** Works every day since the last call, up to t. A day counts once its shift is over. `minutes` is what people gave in that time,
   *  and is spread evenly over the working days in it. Five calls of a day each come to the same as one call for the week. */
  week(t: number, roster: readonly Hand[], minutes: Readonly<Record<Trade, number>>): WorksNews[] {
    const s = this.s, last = dayOf(t) - (minuteOf(t) >= 540 + SHIFT ? 0 : 1);
    this.see(roster);
    const h = this.heads(), all = TRADES.map(k => Math.max(0, Math.floor(minutes[k] || 0)));
    let days = 0, i = 0;
    for (let d = s.day + 1; d <= last; d++) if (weekday(d) < 5) days++;
    if (!days) all.forEach((m, k) => { s.n[GIVEN + k] += m; s.n[IDLE + k] += m; });
    for (let d = s.day + 1; d <= last; d++) {
      if (d === nextMonth(s.from)) this.turn(d);
      if (weekday(d) === 0) this.monday(d);
      if (weekday(d) < 5) this.shift(d, all, days, i++, h);
      s.day = d;
    }
    return this.flush();
  }
  /** How many pairs of hands each trade has by day and by night. An apprentice is one pair, except where somebody has to sign. */
  private heads(): Heads {
    const h: Heads = { at: [0, 0, 0, 0, 0, 0, 0], after: [0, 0, 0, 0, 0, 0, 0], young: [0, 0, 0, 0, 0, 0, 0], skilled: [0, 0, 0, 0, 0, 0, 0] };
    for (const x of this.s.crew) { if (!x.apprentice || x.k !== NO.inspect) (x.night ? h.after : h.at)[x.k]++; (x.apprentice ? h.young : h.skilled)[x.k]++; }
    return h;
  }

  /** Notices who has come and who has gone. Someone who has gone is owed up to the last day they were seen. */
  private see(roster: readonly Hand[]): void {
    const s = this.s, was = s.crew;
    let same = was.length === roster.length;
    for (let i = 0; same && i < was.length; i++) { const a = was[i], b = roster[i]; same = a.pid === b.pid && a.wage === b.wage && a.since === b.since && a.apprentice === b.apprentice && a.night === (b.shift === 'night') && a.k === NO[b.trade]; }
    if (same && was.length) return;
    if (was.length && s.open) {
      const here = new Set<Pid>();
      for (const h of roster) here.add(h.pid);
      for (const h of was) if (!here.has(h.pid)) this.owe(h.pid, this.earned(h.wage, h.since, s.paidTo, s.day + 1));
    }
    s.crew = roster.map(h => ({ pid: h.pid, lot: h.lot ?? h.pid, k: NO[h.trade], night: h.shift === 'night', apprentice: h.apprentice, wage: h.wage, since: h.since }));
    if (!roster.length && !was.length) return;      // nobody has been introduced yet
    s.hands = [0, 0, 0, 0, 0, 0, 0]; s.payroll = 0;
    for (const h of s.crew) { if (!h.apprentice) s.hands[h.k]++; s.payroll += h.wage; }
  }

  /** Wages from one day up to another. A whole month is the whole wage; part of one rounds down to the cent. */
  private earned(wage: number, since: number, from: number, to: number): number {
    let d = Math.max(from, dayOf(since)), cents = 0;
    while (d < to) { const end = Math.min(to, nextMonth(d)); cents += cut(wage, end - d, MONTH_DAYS[monthOf(d)]); d = end; }
    return cents;
  }
  private owe(pid: Pid, cents: number): void {
    if (cents <= 0) return;
    this.s.owing.set(pid, (this.s.owing.get(pid) ?? 0) + cents); this.s.n[AT.earned] += cents;
  }
  /** Wages people have already worked for and not been paid. Nobody else is paid out of this. */
  private accrued(day: number): number {
    let n = cut(this.s.payroll, Math.max(0, day - this.s.paidTo), 30);
    for (const c of this.s.owing.values()) n += c;
    return n;
  }

  // ---- a working day ----

  private shift(d: number, all: readonly number[], days: number, i: number, h: Heads): void {
    const s = this.s, n = s.n, today: number[] = [], tonight: number[] = [];
    // Teaching comes out of the day before anything is promised to a job. Half an apprentice's time is learning. All of it is, where a signature is wanted.
    for (let k = 0; k < 7; k++) {
      const g = Math.floor(all[k] / days) + (i < all[k] % days ? 1 : 0), heads = h.young[k] + h.skilled[k], taught = h.skilled[k] > 0 && s.open, learners = taught ? cut(g, h.young[k], heads) : 0;
      const lesson = taught ? (k === NO.inspect ? learners : cut(learners, 1, 2)) + Math.min(g - learners, 60 * h.young[k]) : 0, free = taught ? g - lesson : 0, night = s.policy.night && h.after[k] ? cut(free, h.after[k], heads) : 0;
      n[GIVEN + k] += g; n[TAUGHT + k] += lesson; n[IDLE + k] += g - lesson - free;
      today.push(free - night); tonight.push(night);
    }
    if (!s.open) return;
    s.days++;
    this.air = air(s.seed, d, this.air);
    for (const j of callers(s.seed, d, this.air)) this.door(j, d);
    const noon = d * DAY + 720;
    for (const j of s.jobs) if (j.partsDue && j.partsDue <= noon && j.bought) this.part(j);
    if (s.coming.length) s.coming = s.coming.filter(([day, k, units]) => { if (day > d) return true; s.shelf[k] += units; return false; });
    this.seat();
    this.floor(d, 540, today, h.at);
    if (s.policy.night) this.floor(d, 540 + SHIFT, tonight, h.after); else this.stay(d);
    let bays = 0, waiting = 0;
    for (const j of s.jobs) {
      if (j.place === 1) bays++; else if (j.place === 0 && BOOK[j.kind].place === 1) waiting++;
      if (!j.late && j.due < (d + 1) * DAY) { j.late = true; s.n[AT.late]++; if (j.sworn) s.n[AT.swornLate]++; this.say({ t: j.due, kind: 'late', order: j.id, note: j.craft, why: this.cause(j) }); }
    }
    s.busy += Math.trunc((bays * 1000 - s.busy) / 40); s.wait += Math.trunc((waiting * 1000 - s.wait) / 40);
  }

  /** Someone has come to the door with a broken thing. */
  private door(j: Job, d: number): void {
    const s = this.s, k = BOOK[j.kind].no, place = BOOK[j.kind].place;
    s.n[AT.callers]++;
    const queue = s.jobs.reduce((n, x) => n + (x.place === 0 && BOOK[x.kind].place === place ? 1 : 0), 0);
    // A plane that has to stand on the grass is quoted a later date, and some of them will not have it.
    const known = cut(cut(s.regard[k], place === 1 ? 1000 - this.air!.rival : 1000, 1000), 100 - (place === 1 ? 9 * queue : 4 * queue), 100);
    const heard = j.kind === 'mail' ? s.mail : j.kind === 'group' ? s.policy.owner === 'outside' : doubt(s.seed, j.id) < known;
    if (!heard || s.notice) return;
    if (place === 1 && queue > 1 && j.kind !== 'mail') j.due += 7 * DAY * Math.min(6, up(3 * (queue - 1), Math.max(1, s.policy.bays)));
    const more = OWNERS[s.policy.owner].yes, room = place === 1 ? s.policy.bays > 0 && queue < 3 + s.policy.bays + more : place === 2 ? queue < 6 + more : queue < 1;
    // Head office will not have boat engines or anyone who pays when the crop is in. Linus will not wait for a harvest he cannot afford.
    const wanted = s.policy.owner === 'outside' ? j.kind !== 'boat' && j.kind !== 'duster' : s.policy.owner !== 'linus' || j.kind !== 'duster' || s.cash > 8 * this.burn();
    if (!room || !wanted) { s.n[AT.turned]++; return; }
    s.jobs.push(j); this.row = null; s.n[AT.taken]++; s.n[AT.came] += j.whole; if (j.sworn) s.n[AT.sworn]++;
    if (j.deposit) this.takeIn('deposits', j.deposit);
    // The shelf first, then the suppliers.
    const have = Math.min(s.shelf[k], j.kit);
    s.shelf[k] -= have; j.need = j.kit - have; j.spent += have * BOOK[j.kind].unit;
    if (have) j.partsDue = 0;
    this.buy(j, d);
    this.say({ t: j.taken, kind: 'order', order: j.id, cents: j.price, note: j.craft });
  }
  /** Parts come on thirty days' credit, until they do not. */
  private buy(j: Job, d: number): void {
    const s = this.s, cost = j.need * BOOK[j.kind].unit;
    if (!j.need) { j.bought = true; return; }
    if (s.stop) {
      if (s.cash - this.accrued(d) < cost) { j.bought = false; j.partsDue = Math.max(j.partsDue, (d + 8) * DAY + 600); return; }
      if (!j.bought) j.partsDue = (d + 5) * DAY + 600;
      s.n[AT['owe.parts']] += cost; this.payOut('parts', cost);
    } else { if (!j.bought) j.partsDue = (d + 5) * DAY + 600; this.bill('parts', cost, d + 30, j.id); }
    j.bought = true; j.spent += cost; s.n[AT.partsBought] += j.need; j.need = 0;
  }
  /** The day a part is due. Sometimes the crate is empty. */
  private part(j: Job): void {
    const slip = j.hush.slip;
    if (slip) { j.hush = { ...j.hush, slip: 0 }; const t = j.partsDue; j.partsDue += slip * DAY; this.say({ t, kind: 'part', order: j.id, note: j.part, why: 'not come' }); return; }
    this.say({ t: j.partsDue, kind: 'part', order: j.id, note: j.part }); j.partsDue = 0;
  }
  /** Finds a place for whoever is next. */
  private seat(): void {
    const s = this.s, taken = [0, 0, 0, 0], bays = [false, false, false, false, false];
    for (const j of s.jobs) { taken[j.place]++; if (j.place === 1) bays[j.bay] = true; }
    const most = [0, s.policy.bays, BENCHES, 1], fits = (j: Job): boolean => j.place === 0 && taken[BOOK[j.kind].place] < most[BOOK[j.kind].place];
    if (!taken[0] || !s.jobs.some(fits)) return;
    for (const j of s.jobs.filter(fits).sort(line(s.policy.push, s.policy.first))) {
      const p = BOOK[j.kind].place;
      if (taken[p] >= most[p]) continue;
      j.place = p; taken[p]++;
      if (p === 1) { let b = 1; while (bays[b]) b++; j.bay = b; bays[b] = true; }
    }
  }
  private floor(d: number, from: number, supply: number[], hands: number[]): void {
    const s = this.s, down = s.jigBack > d || s.noJig;
    const shop: Shop = { hands, supply, jig: down ? 0 : SHIFT, broken: down, used: [0, 0, 0, 0, 0, 0, 0], jigUsed: 0, last: [0, 0, 0, 0, 0, 0, 0], lastJig: 0 };
    // With nobody on the books who can sign, or one too few for two months, the county sends someone two days a week and charges for it.
    let lent = 0;
    if (from === 540 && (!hands[NO.inspect] || s.short[NO.inspect] > 1) && (weekday(d) === 1 || weekday(d) === 3) && s.jobs.some(j => j.place && j.steps[0].trade === 'inspect')) {
      lent = 480; shop.hands = hands.slice(); shop.hands[NO.inspect]++; supply[NO.inspect] += lent;
    }
    if (!this.row || s.policy.push === 'easy') this.row = [...s.jobs].sort(line(s.policy.push, s.policy.first));
    for (const j of this.row) {
      const done = work(j, shop);
      if (!j.fitted && !j.steps.some(x => x.part)) { j.fitted = true; s.n[AT.partsFitted] += j.kit; }
      if (done >= 0) this.sign(j, d * DAY + from + done);
    }
    s.n[AT.jigOpen] += SHIFT; s.n[AT.jigUsed] += shop.jigUsed; s.jigWeek += shop.jigUsed; s.n[down ? AT.jigDown : AT.jigIdle] += SHIFT - shop.jigUsed;
    for (let k = 0; k < 7; k++) { s.n[USED + k] += shop.used[k]; s.n[IDLE + k] += supply[k]; }
    if (lent) { const used = lent - Math.min(lent, supply[NO.inspect]); s.n[IDLE + NO.inspect] -= lent - used; s.n[LENTIN + NO.inspect] += used; if (used) this.bill('hired', used * 165, d + 14, 0); }
  }
  /** The last inspector's last minute. Either it goes out or it goes back. */
  private sign(j: Job, t: number): void {
    const s = this.s, odds = (j.kind === 'boat' ? 25 : 45) + cut(s.wear, 1, 14) + OWNERS[s.policy.owner].blame;
    if (j.tries < 3 && chance(odds, 1000, s.seed, 'sent back', j.id, j.tries)) {
      const again = Math.max(60, cut(j.whole, between(3, 11, s.seed, 'how much', j.id, j.tries), 100)), look = Math.max(45, cut(j.whole, 1, 60));
      j.tries++; j.steps = [{ trade: j.kind === 'boat' || j.kind === 'ferry' ? 'engine' : 'airframe', left: again, machine: false }, { trade: 'inspect', left: look, machine: false }];
      j.left = again + look; j.lost[LOST.rework] += again + look; s.n[AT.again] += again + look;
      return;
    }
    this.finish(j, t);
  }
  private finish(j: Job, t: number): void {
    const s = this.s, b = BOOK[j.kind], k = b.no, d = dayOf(t), days = t > j.due ? up(t - j.due, DAY) : 0;
    const fine = cut(j.price, Math.min(200, b.fine * days), 1000), bill = j.price - fine, owed = bill - j.deposit;
    j.done = t; j.place = 0; j.bay = 0; s.jobs = s.jobs.filter(x => x !== j); this.row = null; s.past.push(j); if (s.past.length > 24) s.past.shift();
    s.n[AT.finished]++; s.n[AT.invoiced] += bill; s.n[AT.fined] += fine; s.n[AT.applied] += j.deposit;
    if (b.terms === 0) this.takeIn('balances', owed);
    else { s.n[AT.credited] += owed; s.dues.push({ day: b.terms < 0 ? harvest(d) : d + b.terms, cents: owed, order: j.id, missed: 0, pays: j.hush.pays }); }
    if (days && !j.late) { j.late = true; s.n[AT.late]++; if (j.sworn) s.n[AT.swornLate]++; this.say({ t: j.due, kind: 'late', order: j.id, note: j.craft, why: this.cause(j) }); }
    const small = j.kind === 'boat' ? 2 : 1;
    this.think(k, days ? -cut(Math.min(100, 12 + 4 * days), j.sworn ? 15 : 10, 10 * small) : cut(j.sworn ? 36 : 20, 1, small));
    if (s.policy.first === j.id) { const { first, ...rest } = s.policy; void first; s.policy = Object.freeze(rest); }
    this.say({ t, kind: 'finished', order: j.id, cents: bill, note: j.craft, ...(days ? { why: this.cause(j) } : {}) });
  }
  private think(k: number, by: number): void { const r = this.s.regard; r[k] = clamp(r[k] + by, 0, 1000); }

  /** Ten past six. One promised job could go out if somebody missed the ferry for it. */
  private stay(d: number): void {
    const s = this.s, soon = (d + 4) * DAY;
    const j = s.jobs.filter(x => x.place && x.left <= 2400 && x.due < soon && x.price > 1000000).sort(line('promised', s.policy.first))[0];
    if (!j) return;
    const step = j.steps[0], k = NO[step.trade];
    if (step.part && j.partsDue || step.machine && (s.jigBack > d || s.noJig)) return;
    const wanted = step.machine ? 1 : Math.min(4, up(step.left, STAY));
    let yes = 0;
    // Asked in a different order every evening. Some have somebody to put to bed and cannot be asked twice.
    for (const { h } of s.crew.filter(x => x.k === k && !x.night && !x.apprentice).map(h => ({ h, turn: bits(s.seed, 'asked', h.lot, d) })).sort((a, b) => a.turn - b.turn || a.h.pid - b.h.pid)) {
      if (yes >= wanted) break;
      if (chance(15, 100, s.seed, 'bedtime', h.lot)) continue;
      const trust = s.word.get(h.pid) ?? 620, sure = s.policy.ride === 'voucher' && s.cash - this.accrued(d) >= FARE;
      if (roll(1000, s.seed, 'stays', h.lot, d) >= (sure ? 880 : s.policy.ride === 'none' ? 250 : 150 + cut(trust, 3, 4))) continue;
      yes++;
      this.owe(h.pid, cut(h.wage, STAY * 3, 11700 * 2));      // time and a half; a month is 11,700 minutes
      if (sure) { this.payOut('rides', FARE); this.say({ t: d * DAY + 1090, kind: 'ride', pid: h.pid, order: j.id, cents: FARE, note: 'voucher' }); }
      else if (s.policy.ride !== 'none') { s.rides.push([h.pid, FARE, d]); this.say({ t: d * DAY + 1090, kind: 'ride', pid: h.pid, order: j.id, cents: 0, note: 'promise' }); }
      else this.say({ t: d * DAY + 1090, kind: 'ride', pid: h.pid, order: j.id, cents: 0, note: 'own way' });
    }
    if (!yes) return;
    const done = Math.min(step.left, yes * STAY);
    step.left -= done; j.left -= done; s.n[STAYED + k] += yes * STAY; s.n[USED + k] += done; s.n[IDLE + k] += yes * STAY - done;
    if (step.machine) { s.n[AT.jigOpen] += done; s.n[AT.jigUsed] += done; s.jigWeek += done; }
    if (step.left === 0) { j.steps.shift(); if (!j.fitted && !j.steps.some(x => x.part)) { j.fitted = true; s.n[AT.partsFitted] += j.kit; } if (!j.steps.length) this.sign(j, d * DAY + 1090 + STAY); }
  }

  // ---- Monday ----

  private monday(d: number): void {
    const s = this.s, w = weekNo(d), t = d * DAY + 480;
    for (let k = 0; k < 7; k++) s.regard[k] += Math.trunc(((s.open ? 700 : 300) - s.regard[k]) / 60);
    // How last week went, before anybody forgets.
    const n = s.n, then = s.then;
    if (s.days && s.open) {
      for (let k = 0; k < 7; k++) {
        const given = n[GIVEN + k] - then[k];
        s.rate[k] += Math.trunc((cut(given, 5, s.days) - s.rate[k]) / 4);
        if (given) s.load[k] += Math.trunc((cut(n[USED + k] - then[7 + k], 1000, given) - s.load[k]) / 10);
      }
      s.jigLoad += Math.trunc((cut(n[AT.jigUsed] - then[14], 1000, SHIFT * s.days) - s.jigLoad) / 10);
    }
    s.days = 0;
    for (let k = 0; k < 7; k++) { then[k] = n[GIVEN + k]; then[7 + k] = n[USED + k]; }
    then[14] = n[AT.jigUsed];
    if (!s.open) return;
    if (storm(s.seed, w)) for (const j of s.jobs) if (j.partsDue && j.bought) j.partsDue += between(3, 6, s.seed, 'held up', w) * DAY;
    // The jig.
    if (s.jigBack && s.jigBack <= d) { s.jigBack = 0; this.say({ t, kind: 'mended' }); }
    if (!s.jigBack && !s.noJig && jigLuck(s.seed, w) < 15 + cut(s.wear, s.wear, 2500)) {
      const days = between(4, 11, s.seed, 'jig.days', w) + cut(s.wear, 14, 1000), cost = cut(between(250000, 700000, s.seed, 'jig.cost', w), 500 + s.wear, 1000);
      // Two partners can say yes on the telephone. Forty people have to find the money first, and it is a fortnight at a time.
      let wait = 0; if (OWNERS[s.policy.owner].upfront) { const spare = s.cash - this.accrued(d) - this.burn(); wait = spare >= cost ? 0 : Math.min(8, up(cost - Math.max(0, spare), Math.max(1, cut(this.burn(), 1, 4)))) * 7; }
      s.jigBack = d + days + wait; this.bill('upkeep', cost, d + 30, 0); this.say({ t, kind: 'breakdown', cents: cost, why: s.wear > 550 ? 'run down' : 'wear' }); s.wear = cut(s.wear, 7, 10);
    }
    s.wear = clamp(s.wear + 3 + cut(s.jigWeek, 1, 400) - cut(s.wear, [0, 22, 65][s.policy.upkeep], 1000), 0, 1000); s.jigWeek = 0;
    // Money that was promised.
    if (s.dues.length) s.dues = s.dues.filter(x => !this.collect(x, d)).map(x => (x.day > d ? x : { ...x, day: d + 30, missed: x.missed + 1, pays: x.pays > 0 ? 0 : x.pays }));
    // Lifts home that were promised.
    for (const [pid, cents, day] of s.rides) {
      const kept = s.cash - this.accrued(d) >= cents;
      if (kept) this.payOut('rides', cents); else this.say({ t, kind: 'ride', pid, cents: 0, why: 'broken' });
      this.told(pid, kept, day);
    }
    if (s.rides.length) s.rides = [];
    this.bill('running', this.keepUp(), d + 14, 0);
    if (UPKEEP[s.policy.upkeep]) this.bill('upkeep', UPKEEP[s.policy.upkeep], d + 14, 0);
    for (const j of s.jobs) if (!j.bought) this.buy(j, d);
    this.settle(d);
    if (!s.open) return;
    // Patience.
    for (const j of [...s.jobs]) { const days = Math.floor((t - j.due) / DAY); if (days > j.hush.patience + cut(j.hush.patience, j.whole - j.left, j.whole)) this.lose(j, t); }
    if (w >= s.tender) this.postmaster(w, t);
    if (s.notice && (!s.jobs.length || d - s.notice > 119)) this.close(t, s.why, null);
  }
  /** True when the money has come, or it is plain it never will. */
  private collect(x: Due, d: number): boolean {
    if (x.day > d) return false;
    if (x.pays === 0) { this.takeIn('balances', x.cents); return true; }
    if (x.pays < 0 && x.missed >= 2) { this.s.n[AT.lostDebt] += x.cents; this.say({ t: d * DAY + 480, kind: 'claim', order: x.order, cents: x.cents, note: 'unpaid', why: 'customer' }); return true; }
    return false;
  }
  /** Bills are paid in the order they fell due, and never out of wages somebody has already earned. */
  private settle(d: number): void {
    const s = this.s;
    s.bills.sort((a, b) => a.day - b.day || BILLS.indexOf(a.kind) - BILLS.indexOf(b.kind) || a.order - b.order);
    if (OWNERS[s.policy.owner].backing && !s.notice) { let old = 0; for (const b of s.bills) if (b.day <= d - 28) old += b.cents; this.dip(d * DAY + 480, old + this.accrued(d) - s.cash); }
    else if (this.waits(d)) { let old = 0; for (const b of s.bills) if (b.day <= d - 56) old += b.cents; if (old) this.lean(d, old + this.accrued(d) - s.cash); }
    let spare = s.cash - this.accrued(d), i = 0;
    while (i < s.bills.length && s.bills[i].day <= d && s.bills[i].cents <= spare) { const b = s.bills[i++]; spare -= b.cents; this.payOut(b.kind, b.cents); }
    if (i) s.bills = s.bills.slice(i);
    let parts = 0, worst = 0;
    for (const b of s.bills) if (b.day <= d) { worst = Math.max(worst, d - b.day); if (b.kind === 'parts') parts = Math.max(parts, d - b.day); }
    if (!s.stop && parts > 45) { s.stop = true; this.say({ t: d * DAY + 480, kind: 'notice', note: 'suppliers', why: 'unpaid' }); }
    else if (s.stop && parts <= 14 && d > s.began + (s.old.length ? 364 : 0)) s.stop = false;
    // A quarter behind with everybody, and somebody locks the gate.
    if (worst > 100) this.close(d * DAY + 480, s.notice ? s.why : 'bills', null);
  }
  private bill(kind: BillKind, cents: number, day: number, order: number): void { if (cents > 0) { this.s.bills.push({ day, cents, kind, order }); this.s.n[AT[`owe.${kind}`]] += cents; } }
  /** A customer comes for a craft that is not finished. They pay for half of what has been done. */
  private lose(j: Job, t: number): void {
    const s = this.s, d = dayOf(t), k = BOOK[j.kind].no, worth = cut(cut(j.price, Math.max(0, j.whole - j.left), j.whole), 1, 2);
    this.home(j, t, worth); s.n[AT.cancelled]++;
    // A plane that goes home on a lorry is seen by everyone on the coast road. An engine is not.
    this.think(k, -90); if (j.kind !== 'boat') for (const o of [0, 1, 2]) if (o !== k) this.think(o, -45);
    if (worth < j.deposit) this.bill('refunds', j.deposit - worth, d, j.id);
    this.say({ t, kind: 'cancelled', order: j.id, note: j.craft, why: this.cause(j) });
  }
  /** Takes a craft off the books. Money already put down covers what the work was worth; anything over is paid on the spot. */
  private home(j: Job, t: number, worth: number): void {
    const s = this.s, k = BOOK[j.kind].no;
    j.gone = t; j.place = 0; j.bay = 0; s.jobs = s.jobs.filter(x => x !== j); this.row = null; s.past.push(j); if (s.past.length > 24) s.past.shift();
    s.n[AT.undone] += j.left; s.n[AT.invoiced] += worth; s.n[AT.applied] += j.deposit;
    if (worth > j.deposit) this.takeIn('balances', worth - j.deposit);
    if (!j.fitted) { const late = j.partsDue && j.bought ? 1 : 0; s.shelf[k] += j.kit - j.need - late; if (late) s.coming.push([dayOf(j.partsDue) + 1, k, 1]); }
    if (s.policy.first === j.id) { const { first, ...rest } = s.policy; void first; s.policy = Object.freeze(rest); }
  }
  private postmaster(w: number, t: number): void {
    const s = this.s, held = s.mail;
    s.mail = s.regard[3] + postmaster(s.seed, w) >= (held ? 830 : 960);
    s.tender = tender(s.seed, w);
    if (held || s.mail) this.say({ t, kind: 'notice', note: s.mail ? 'mail contract kept' : 'mail contract lost', ...(s.mail ? {} : { why: s.regard[3] < 640 ? 'late' : 'price' }) });
  }
  /** A promise of a lift was kept or it was not. The one who stayed remembers most. Whoever stayed with them remembers some. */
  private told(pid: Pid, kept: boolean, day: number): void {
    const s = this.s, move = (p: Pid, half: number): void => { const w = s.word.get(p) ?? 620; s.word.set(p, clamp(w + Math.trunc((kept ? (1000 - w) / 5 : -w / 2) / half), 40, 980)); };
    move(pid, 1);
    for (const [other, , same] of s.rides) if (other !== pid && same === day) move(other, 3);
  }

  // ---- the first of the month ----

  private turn(d: number): void {
    const s = this.s, row = this.month(d);
    s.months.push(row); if (s.months.length > 36) s.months.shift();
    s.mark = s.n.slice(); s.atMark = s.cash; s.from = d;
    if (!s.open) return;
    this.bill('rent', this.rent(d), d + 7, 0);
    if (s.bank) this.bill('interest', cut(s.bank, 9, 1200), d + 7, 0);
  }
  /** Looked at again every third year. Half of any change in what the building would fetch goes on the rent. */
  private rent(d: number): number { const y = yearOf(d); return cut(cut(RENT, LET[this.s.policy.bays], 1000), 500 + cut(letting(this.s.seed, y - y % 3), 1, 2), 1000); }
  private month(until: number): WorksMonth {
    const s = this.s, by = (c: Count): number => s.n[AT[c]] - s.mark[AT[c]];
    let result = by('invoiced') - by('earned') - by('rides') - by('lostDebt') - by('discount');
    for (const b of BILLS) if (b !== 'refunds') result -= by(`owe.${b}`);
    return {
      from: s.from * DAY, until: until * DAY, opening: s.atMark, closing: s.cash,
      in: Object.fromEntries(INS.map(h => [h, by(h)])) as Record<MoneyIn, number>, out: Object.fromEntries(OUTS.map(h => [h, by(h)])) as Record<MoneyOut, number>,
      result, taken: by('taken'), finished: by('finished'), late: by('late'),
    };
  }

  // ---- payday ----

  /** Pays everyone what they have earned up to the start of today, or as much of it as there is. Someone who has left is paid too. */
  payday(t: number, roster: readonly Hand[]): { paid: { pid: Pid; cents: number }[]; news: WorksNews[] } {
    const s = this.s, day = dayOf(t);
    if (!s.open) return { paid: [], news: this.flush() };
    this.see(roster);
    this.book(day);
    const o = OWNERS[s.policy.owner], due = [...s.owing].sort(byPid), total = sum(due.map(x => x[1])), paid = new Map<Pid, number>();
    // A cooperative bends before it breaks. What is held back is still theirs. A month nobody has worked yet has nothing in it to hold back.
    let held = 0;
    if (total && s.policy.owner === 'cooperative') { const w = this.runway(t); held = w < 4 ? 250 : w < o.tight ? 100 : day - s.began < 182 ? 80 : 0; }
    const need = total - cut(total, held, 1000);
    if (s.cash < need) { const room = this.credit(day); if (room > 0) { const c = Math.min(room, need - s.cash); s.bank += c; this.takeIn('drawn', c); } }
    if (o.backing) this.dip(t, need - s.cash); else this.lean(day, need - s.cash);
    const enough = Math.min(s.cash, need);
    // Short once is a bad month, if the money to put it right is already owed to them. Short twice is the end.
    const soon = sum(s.dues.filter(x => x.day <= day + 35 && !x.missed).map(x => x.cents));
    const bends = s.policy.owner === 'cooperative' && enough * 2 >= total;
    if (enough < need && !bends && (s.behind || soon < need - enough)) {
      this.close(t, 'wages', paid);
      return { paid: [...paid].sort(byPid).map(([pid, cents]) => ({ pid, cents })), news: this.flush() };
    }
    s.held = held ? s.held + 1 : 0; s.back = held; if (held) this.say({ t, kind: 'held', cents: total - enough, note: String(s.held) });
    const lots = due.map(x => bits(s.seed, 'lot', x[0])), out = share(enough, due.map(x => x[1]), lots);
    due.forEach(([pid, cents], i) => {
      const rest = cents - out[i];
      if (out[i]) { paid.set(pid, out[i]); }
      if (!rest) s.owing.delete(pid);
      else if (enough === need || bends) { s.owing.delete(pid); s.shares.set(pid, (s.shares.get(pid) ?? 0) + rest); s.n[AT.kept] += rest; }
      else s.owing.set(pid, rest);
    });
    this.payOut('wages', enough);
    if (enough < need) { s.behind = bends ? 0 : s.behind + 1; this.say({ t, kind: 'shortpay', cents: need - enough, why: 'cash' }); } else s.behind = 0;
    // Whatever else is called a payday, the owners sit down with the figures once a month.
    if (day - s.settled < 25) return { paid: [...paid].sort(byPid).map(([pid, cents]) => ({ pid, cents })), news: this.flush() };
    s.settled = day;
    const sales = s.n[AT.invoiced] - s.billed; s.billed = s.n[AT.invoiced];
    if (o.fee && !s.notice) { const fee = cut(sales, o.fee, 1000); if (fee && s.cash > 4 * this.burn()) { this.payOut('owners', fee); s.sunk -= fee; } }
    this.tidy(t, day, paid);
    this.review(t, day);
    return { paid: [...paid].sort(byPid).map(([pid, cents]) => ({ pid, cents })), news: this.flush() };
  }
  /** Writes up what everyone has earned to the start of this day. */
  private book(day: number): void {
    const s = this.s;
    if (day <= s.paidTo) return;
    for (const h of s.crew) this.owe(h.pid, this.earned(h.wage, h.since, s.paidTo, day));
    s.paidTo = day;
  }
  /** What the bank would still lend. */
  private credit(day: number): number {
    const s = this.s, year = this.recent(12);
    if (s.behind || s.old.length) return 0;
    return cut(cut(OWNERS[s.policy.owner].line, bank(s.seed, yearOf(day)), 1000), year.months >= 12 && year.result < 0 ? 650 : 1000, 1000) - s.bank;
  }
  /** While the bank is waiting it puts what is short on the bill, over whatever line there was. */
  private lean(day: number, cents: number): void { if (cents > 0 && this.waits(day)) { this.s.bank += cents; this.takeIn('drawn', cents); } }
  /** After the wages: the bank, then anyone who lent, then the owners. */
  private tidy(t: number, day: number, paid: Map<Pid, number>): void {
    const s = this.s, o = OWNERS[s.policy.owner], burn = this.burn(), w = this.runway(t);
    if (s.bank && s.cash > 6 * burn) { const c = Math.min(s.bank, s.cash - 6 * burn); s.bank -= c; this.payOut('repaid', c); }
    while (s.lent.length && s.cash > 9 * burn && w > o.tight) {
      const l = s.lent[0], c = Math.min(l.cents, s.cash - 9 * burn);
      this.payOut('returned', c); this.say({ t, kind: 'paid', pid: l.pid, cents: c, note: 'loan' });
      if (c === l.cents) s.lent.shift(); else { s.lent[0] = { ...l, cents: l.cents - c }; break; }
    }
    if (s.notice) return;
    if (o.living && w >= o.tight && s.cash > 3 * burn) { this.payOut('owners', o.living); this.say({ t, kind: 'paid', cents: o.living, note: 'owners', to: s.policy.owner }); }
    const over = cut(s.cash - o.reserve * burn, o.take, 1000);
    if (over < 100000 || s.lent.length) return;
    if (s.policy.owner !== 'cooperative') { this.payOut('owners', over); if (o.backing) s.sunk -= over; this.say({ t, kind: 'paid', cents: over, note: 'owners', to: s.policy.owner }); return; }
    // Held-back pay goes home first. The rest is the same for everybody, whatever they earn.
    const owed = [...s.shares].sort(byPid), back = Math.min(over, sum(owed.map(x => x[1]))), give = (pid: Pid, c: number) => { if (c) paid.set(pid, (paid.get(pid) ?? 0) + c); };
    if (back) { share(back, owed.map(x => x[1]), owed.map(x => bits(s.seed, 'lot', x[0]))).forEach((c, i) => { const [pid, had] = owed[i]; give(pid, c); if (had === c) s.shares.delete(pid); else s.shares.set(pid, had - c); }); this.payOut('returned', back); }
    if (over > back && s.crew.length && day - s.began > 364) { const c = Math.floor((over - back) / s.crew.length); if (c) { for (const h of s.crew) give(h.pid, c); this.payOut('owners', c * s.crew.length); } }
  }

  // ---- carrying on, or not ----

  /** Heat, light, insurance, and somebody to answer the telephone. */
  private keepUp(): number { const p = this.s.policy; return RUNNING + p.bays * PER_BAY + (p.night ? NIGHT : 0) + OWNERS[p.owner].desk; }
  /** What a week costs before a single part is bought. */
  private burn(): number { const s = this.s; return cut(s.payroll + this.rent(s.day), 12, 52) + this.keepUp() + UPKEEP[s.policy.upkeep]; }
  private recent(months: number): { months: number; result: number } {
    const s = this.s, now = this.month(s.day + 1), rows = months > 1 ? s.months.slice(-(months - 1)) : [];
    return { months: rows.length + 1, result: now.result + sum(rows.map(r => r.result)) };
  }
  /** Once a month, after the wages, somebody looks at the figures. */
  private review(t: number, day: number): void {
    const s = this.s, o = OWNERS[s.policy.owner], w = this.runway(t), planes = this.queue();
    for (const k of TRADES) { const i = NO[k]; s.short[i] = s.hands[i] < this.wanted(i, false) ? Math.min(12, s.short[i] + 1) : 0; }
    if (s.notice) return;
    // Reasons to stop while everyone can still be paid.
    if (o.quit && !this.waits(day)) { s.poor = w < o.quit ? s.poor + 1 : 0; if (s.poor >= 2 || w < o.tight && this.leftOver(t) < 3 * this.burn()) return this.warn(t, 'careful'); }
    if (s.wants && day >= s.wants && s.policy.owner === 'astley') return this.warn(t, 'worth more empty');
    s.sunk -= s.sunk > 0 ? up(s.sunk, 12) : -up(-s.sunk, 12);
    if (o.backing && monthOf(day) % 3 === 0 && day - s.began > 364 * o.plan) {
      const year = this.recent(12), sales = sum(s.months.slice(-12).map(r => r.in.balances + r.in.deposits));
      const better = s.policy.owner === 'astley' ? year.result + 12 * this.rent(day) < cut(12 * RENT, letting(s.seed, yearOf(day)), 1100) : year.result < cut(sales, 25, 1000);
      s.poor = better ? s.poor + 1 : Math.max(-8, Math.min(0, s.poor) - 1);
      if (s.poor >= o.waits) return this.warn(t, s.policy.owner === 'astley' ? 'worth more empty' : 'head office');
    }
    // Whatever there is to be settled waits for the next meeting, however plain it is.
    const sits = monthOf(day) % o.meets === 0; if (o.meets > 1 && sits) this.offered(t, day);
    if (w < o.tight) { s.thin++; s.crowded = 0; if (sits) this.giveUp(t, o.cuts, w); return; }
    s.thin = 0; if (!sits) return;
    if (s.policy.night && s.jigLoad < 260 && planes < 1000 && this.free('night', day)) { this.change(t, { night: false }, 'slack'); return; }
    if (w <= o.ease || planes < 1200) { s.crowded = 0; if (w > o.ease && s.policy.upkeep < 1 && this.free('upkeep', day)) this.change(t, { upkeep: 1 }, 'better'); return; }
    // Money in hand and planes on the grass, two months running.
    if (++s.crowded < 2) return;
    s.crowded = 0;
    if (s.policy.training < Math.min(2, o.most.training) && this.free('training', day)) this.change(t, { training: s.policy.training + 1 }, 'better');
    else if (!s.policy.night && s.jigLoad > 520 && this.free('night', day)) this.change(t, { night: true }, 'jig');
    else if (s.policy.bays < o.most.bays && this.free('bays', day) && day - s.bayDay > 364 && (o.backing || s.cash > FIT_OUT + 6 * this.burn())) {
      if (o.backing) this.takeIn('capital', FIT_OUT);
      this.bill('upkeep', FIT_OUT, day + 14, 0); this.change(t, { bays: s.policy.bays + 1 }, 'waiting'); }
  }
  /** A good year, and somebody from outside looking for a yard. They say what they would give, and it is for everybody who works there to say. */
  private offered(t: number, day: number): void {
    const s = this.s; if (s.offer || this.waits(day) || day - s.began < 2 * 364 || s.asked && day - s.asked < 3 * 364 || !buyer(s.seed, day)) return; const year = this.recent(12).result; if (year < 5 * this.burn()) return;
    s.offer = cut(year, 2, 1) + 2800000 - s.wear * 1800; this.say({ t, kind: 'offer', cents: s.offer, note: 'outside' });
  }
  /** They have voted. More for it than against, and it goes. */
  vote(t: number, yes: number, against: number, by: Pid): Reply {
    const s = this.s, price = s.offer; if (!price) return no('Nobody has made an offer.'); s.offer = 0; s.asked = dayOf(t); const goes = yes > against; this.say({ t, kind: 'voted', cents: yes, note: String(against), why: goes ? 'sold' : 'kept' }); if (!goes) return { ok: true };
    // The sale is for the offer they voted on. A month can close between
    // the offer and the ballot and materially change the trailing earnings.
    return this.changePolicy(t, { owner: 'outside' }, by, false, price);
  }
  /** What a person decided stands for half a year before the owners touch it. */
  private free(key: string, day: number): boolean { return (this.s.stand[key] ?? 0) <= day; }
  private giveUp(t: number, cuts: readonly Cut[], w: number): void {
    const s = this.s, p = s.policy, day = dayOf(t), dire = w < 3;
    for (const c of cuts) {
      if (!dire && !this.free(c === 'bay' ? 'bays' : c, day)) continue;
      if (c === 'night' && p.night) return this.change(t, { night: false }, 'money');
      if (c === 'training' && p.training > 0) return this.change(t, { training: 0 }, 'money');
      if (c === 'ride' && p.ride !== 'none') return this.change(t, { ride: 'none' }, 'money');
      if (c === 'upkeep' && p.upkeep > 0) return this.change(t, { upkeep: p.upkeep - 1 }, 'money');
      // Somebody who can always find the wages does not shut a bay with a plane in it.
      if (c === 'bay' && p.bays > 2 && (s.busy < p.bays * 1000 - 350 || w < 4 && !OWNERS[p.owner].backing)) return this.change(t, { bays: p.bays - 1 }, 'money');
    }
  }
  private change(t: number, c: Partial<WorksPolicy>, why: string): void { if (c.bays !== undefined) this.s.bayDay = dayOf(t); this.s.policy = Object.freeze({ ...this.s.policy, ...c }); this.say({ t, kind: 'policy', note: note(c), why }); }
  /** An owner with money somewhere else covers what is short. Wages always. After a year of it they have had enough. */
  private dip(t: number, cents: number): void {
    const s = this.s;
    if (cents <= 0) return;
    this.takeIn('capital', cents); s.sunk += cents;
    if (!s.notice && s.sunk > OWNERS[s.policy.owner].backing) this.warn(t, s.policy.owner === 'astley' ? 'worth more empty' : 'head office');
  }
  /** No new work. What is here gets finished, everyone gets paid, then the doors shut. */
  private warn(t: number, why: string, by?: Pid): void {
    const s = this.s;
    s.notice = dayOf(t); s.why = why; this.say({ t, kind: 'notice', note: 'closing', why, ...(by ? { pid: by } : {}) });
    for (const j of [...s.jobs]) if (!j.place && j.left === j.whole) { this.home(j, t, 0); this.bill('refunds', j.deposit, dayOf(t), j.id); s.n[AT.cancelled]++; this.say({ t, kind: 'cancelled', order: j.id, note: j.craft, why: 'closing' }); }
  }

  /** The end of it. Every claim is met or written down against a name. */
  private close(t: number, why: string, paid: Map<Pid, number> | null): void {
    const s = this.s, day = dayOf(t), orderly = s.notice > 0;
    this.book(day);
    const claims: WorksClaim[] = [], add = (to: ClaimTo, cents: number, who: { pid?: Pid; order?: number } = {}) => { if (cents > 0) claims.push({ to, rank: RANK[to], cents, ...who }); };
    for (const [pid, cents] of [...s.owing].sort(byPid)) add('wages', cents, { pid });
    for (const b of s.bills) add(b.kind === 'rent' ? 'landlord' : b.kind === 'interest' ? 'bank' : b.kind === 'refunds' ? 'deposit' : 'supplier', b.cents, b.order ? { order: b.order } : {});
    add('bank', s.bank);
    // Every craft goes home as it stands. Two fifths of what the work was worth, because somebody else has to finish it.
    for (const j of [...s.jobs]) {
      const worth = cut(cut(j.price, Math.max(0, j.whole - j.left), j.whole), 2, 5);
      this.home(j, t, worth); add('deposit', j.deposit - worth, { order: j.id });
      this.say({ t, kind: 'cancelled', order: j.id, note: j.craft, why: 'closed' });
    }
    // Money still to come is sold to someone with more time.
    if (s.dues.length) { const face = sum(s.dues.map(x => x.cents)), got = cut(face, orderly ? 930 : 780, 1000); s.dues = []; this.takeIn('balances', got); s.n[AT.discount] += face - got; }
    for (const [pid, cents] of [...s.shares].sort(byPid)) add('owner', cents, { pid });
    for (const l of s.lent) add('owner', l.cents, { pid: l.pid });
    // The stores, then the jig, only if somebody would otherwise go short.
    const need = sum(claims.filter(c => c.rank < 4).map(c => c.cents));
    if (s.cash < need) { let got = 0; s.shelf.forEach((units, k) => { got += cut(units * BOOK[KINDS[k]].unit, 1, 2); s.n[AT.partsSold] += units; s.shelf[k] = 0; }); if (got) this.takeIn('sales', got); }
    if (s.cash < need && !s.noJig) { const got = 2800000 - s.wear * 1800; s.noJig = true; this.takeIn('sales', got); this.say({ t, kind: 'sold', cents: got, note: 'jig', why: 'wages' }); }
    // Astley makes it good out of his own pocket. Head office makes good the wages, because it has to.
    if (OWNERS[s.policy.owner].backing) { const cover = sum(claims.filter(c => c.rank < (s.policy.owner === 'astley' ? 4 : 2)).map(c => c.cents)); if (s.cash < cover) this.takeIn('capital', cover - s.cash); }
    const { paid: met, left } = waterfall(s.cash, claims, claims.map((c, i) => bits(s.seed, 'lot', c.pid ?? 0, c.order ?? 0, c.pid || c.order ? 0 : i)));
    const lost: Partial<Record<ClaimTo, number>> = {};
    claims.forEach((c, i) => {
      const got = met[i], short = c.cents - got;
      if (got) {
        const b = c.to === 'supplier' || c.to === 'landlord' || c.to === 'bank' || c.to === 'deposit';
        if (c.to === 'wages') { this.payOut('wages', got); if (paid) paid.set(c.pid!, (paid.get(c.pid!) ?? 0) + got); else this.say({ t, kind: 'paid', pid: c.pid, cents: got, note: 'wages' }); }
        else if (c.to === 'owner') { this.payOut('returned', got); this.say({ t, kind: 'paid', pid: c.pid, cents: got, note: 'loan' }); }
        else if (b) this.payOut(c.to === 'landlord' ? 'rent' : c.to === 'bank' ? 'repaid' : c.to === 'deposit' ? 'refunds' : 'parts', got);
      }
      if (!short) return;
      s.old.push({ ...c, cents: short }); lost[c.to] = (lost[c.to] ?? 0) + short;
      s.n[AT[c.to === 'wages' ? 'left.wages' : c.to === 'owner' ? 'left.owner' : c.to === 'deposit' ? 'left.deposit' : c.to === 'bank' ? 'left.bank' : 'left.bills']] += short;
      if (c.to === 'wages' || c.to === 'owner') this.say({ t, kind: 'claim', pid: c.pid, cents: short, note: c.to });
    });
    for (const to of ['supplier', 'landlord', 'bank', 'deposit'] as const) if (lost[to]) this.say({ t, kind: 'claim', cents: lost[to], note: to });
    if (left) this.payOut('owners', left);
    const last = s.policy.owner;
    s.owing.clear(); s.shares.clear(); s.lent = []; s.bills = []; s.bank = 0; s.rides = []; s.behind = 0; s.held = 0; s.back = 0; s.offer = 0; s.stop = false; s.mail = false;
    s.open = false; s.shut = t; s.why = why; s.notice = 0; s.crew = []; s.payroll = 0; s.hands = [0, 0, 0, 0, 0, 0, 0];
    s.policy = Object.freeze({ bays: 0, night: false, training: 0, ride: 'none', push: s.policy.push, upkeep: 0, owner: 'nobody' });
    this.say({ t, kind: 'closed', cents: left, why, to: last });
  }

  // ---- what a person can do ----

  /** Changes how the works is run, from the last day it was worked. Refused when there is no money for it, or when somebody who has to agree does not. */
  set(t: number, change: Partial<WorksPolicy>, by: number, asked = false): Reply {
    return this.changePolicy(t, change, by, asked);
  }
  private changePolicy(t: number, change: Partial<WorksPolicy>, by: number, asked: boolean, accepted?: number): Reply {
    const s = this.s, p = { ...s.policy, ...change }, day = dayOf(t);
    for (const k of Object.keys(p) as (keyof WorksPolicy)[]) if (p[k] === undefined) { if (k === 'first') delete p.first; else Object.assign(p, { [k]: s.policy[k] }); }
    if (!Number.isInteger(p.bays) || p.bays < 0 || p.bays > 4) return no('There are four bays.');
    if (!Number.isInteger(p.training) || p.training < 0) return no('That is not a number of places.');
    if (![0, 1, 2].includes(p.upkeep)) return no('The jig can be left, kept or put right.');
    if (!['none', 'promise', 'voucher'].includes(p.ride) || !['oldest', 'easy', 'promised'].includes(p.push) || !(p.owner in OWNERS)) return no('Nobody here knows what that means.');
    if (p.first !== undefined && !s.jobs.some(j => j.id === p.first)) return no('That job is not on the books.');
    if (!s.open) return this.reopen(t, p, change, by);
    const taking = change.owner !== undefined && (change.owner !== s.policy.owner || s.notice > 0);
    if (taking && p.owner === 'nobody') { if (s.notice) return no('Notice has been given already.'); this.warn(t, 'decided', by); return { ok: true }; }
    if (s.notice && !taking) return no('It is closing. Somebody would have to take it on.');
    // Somebody who has come and asked for it does not say no to his own offer. He has a year in mind for the building, too.
    const his = taking && asked && p.owner === 'astley';
    if (taking && !his && accepted === undefined) { const why = this.unwilling(day, p.owner); if (why) return no(why); }
    // Head office comes with a plan. Every bay lit, all night, for as long as it pays.
    if (taking && p.owner === 'outside') { p.bays = change.bays ?? 4; p.night = change.night ?? true; p.ride = change.ride ?? 'none'; }
    const o = OWNERS[p.owner], fit = Math.max(0, p.bays - s.policy.bays) * FIT_OUT, theirs = taking && o.backing > 0;
    if (p.training > o.most.training) { if (taking) p.training = o.most.training; else return no(p.owner === 'outside' ? 'Head office will pay for one learner.' : 'There is nobody free to teach that many.'); }
    if (fit && !theirs && s.cash - this.accrued(day) < fit) return no(`There is no money to fit out another bay. It takes ${dollars(FIT_OUT)}.`);
    if (taking) this.handOver(t, day, p.owner, by, accepted);
    if (his) s.wants = day + 5 * 364 + between(0, 2 * 364, s.seed, 'wants', day);
    if (fit) { if (theirs) this.takeIn('capital', fit); this.bill('upkeep', fit, day + 14, 0); }
    const said: Partial<WorksPolicy> = {};
    for (const k of Object.keys(change) as (keyof WorksPolicy)[]) if (k !== 'owner' && change[k] !== undefined) Object.assign(said, { [k]: p[k] });
    for (const k of Object.keys(said)) s.stand[k] = day + 182;
    s.policy = Object.freeze(p); this.row = null;
    if (Object.keys(said).length) this.say({ t, kind: 'policy', pid: by, note: note(said) });
    return { ok: true };
  }
  /** Why the other side of the table says no. Empty when they say yes. */
  private unwilling(day: number, to: Owner): string {
    const s = this.s, year = this.recent(12), has = s.policy.owner;
    // First whoever has it now. Nobody sells a thing that is paying, and nobody argues once notice is given.
    if (!s.notice && to !== has) {
      if (has === 'cooperative' && this.runway(day * DAY) >= OWNERS.cooperative.tight) return 'They put it to a show of hands, and kept it.';
      if (has === 'astley' && s.poor <= 0) return 'Astley is not selling. Not while it pays.';
      if (has === 'outside' && s.poor <= 0) return 'Head office does not sell what is paying.';
    }
    if (to === 'cooperative') {
      const heads = s.crew.length || sum(s.hands);
      if (heads < 12) return 'There are not enough people left to carry it.';
      if (s.behind || s.owing.size > heads) return 'Nobody will put their pay into it while pay is owing.';
      return '';
    }
    if (to === 'astley') return year.months >= 6 && cut(year.result, 12, year.months) + 12 * this.rent(day) < cut(12 * RENT, letting(s.seed, yearOf(day)), 1400) ? 'Astley can get more for the building empty.' : '';
    if (to === 'outside') return !buyer(s.seed, day) ? 'Nobody from outside is looking for a yard this season.' : year.months >= 6 && year.result < -40 * this.burn() / 10 ? 'They have seen the books.' : '';
    if (s.policy.owner !== 'partners' && s.policy.owner !== 'linus') return 'They sold their share.';
    return '';
  }
  /** The keys change hands. Debts stay with the building unless the new owner clears them. */
  private handOver(t: number, day: number, to: Owner, by: Pid, accepted?: number): void {
    const s = this.s, rich = to === 'astley' || to === 'outside', had = OWNERS[s.policy.owner];
    // Whoever put money in takes out what the works can do without.
    if (had.backing && s.policy.owner !== to) { const c = s.cash - this.accrued(day) - 4 * this.burn(); if (c > 0) { this.payOut('owners', c); this.say({ t, kind: 'paid', cents: c, note: 'owners', to: s.policy.owner }); } }
    if (to === 'astley') { const owed = sum(s.bills.filter(b => b.kind === 'rent').map(b => b.cents)); s.bills = s.bills.filter(b => b.kind !== 'rent'); s.n[AT.waived] += owed; }
    if (rich) {
      const want = clamp((to === 'outside' ? 10 : 7) * this.burn() - s.cash, 0, 30000000) + (to === 'outside' ? s.bank + sum(s.lent.map(l => l.cents)) : 0);
      if (want) this.takeIn('capital', want);
      if (to === 'outside') { if (s.bank) { this.payOut('repaid', s.bank); s.bank = 0; } for (const l of s.lent) { this.payOut('returned', l.cents); this.say({ t, kind: 'paid', pid: l.pid, cents: l.cents, note: 'loan' }); } s.lent = []; }
    }
    // What the old owners are paid never touches the works' money. `cents` is for the town to hand over.
    const cents = accepted ?? (rich ? Math.max(0, cut(this.recent(12).result, 2, 1)) + 2800000 - s.wear * 1800 : 0);
    this.say({ t, kind: 'sold', pid: by, note: to, cents });
    s.notice = 0; s.poor = 0; s.sunk = 0; s.held = 0; s.back = 0; s.offer = 0; s.wants = 0; s.began = day;
  }
  /** Opening a shut works. It needs a building, a machine, money, and old wages settled. */
  private reopen(t: number, p: WorksPolicy, change: Partial<WorksPolicy>, by: Pid): Reply {
    const s = this.s, day = dayOf(t), owner = change.owner, rich = owner === 'astley' || owner === 'outside';
    if (!owner || owner === 'nobody') return no('It is shut. Somebody would have to take it on.');
    if (this.site(day)) return no('The building is let to a boat store.');
    if (owner === 'outside' && !buyer(s.seed, day)) return no('Nobody from outside is looking for a yard this season.');
    const about = Math.floor(sum((['float', 'survey', 'boat'] as const).map(k => activity(s.seed, k, day))) / 3);
    if (rich && about < 960) return no(owner === 'astley' ? 'Astley says there is not the trade for it.' : 'They looked at the order book and thanked everyone for the coffee.');
    const bays = change.bays ?? 1, wages = sum(s.old.filter(c => c.to === 'wages').map(c => c.cents));
    const hands = sum(TRADES.map(k => CREWS[k][bays])), week = cut(hands * 330000 + RENT, 12, 52) + RUNNING + bays * PER_BAY + OWNERS[owner].desk;
    const cost = 600000 + bays * 500000 + (s.noJig ? NEW_JIG : 300000 + s.wear * 500), need = cost + (owner === 'cooperative' ? 1 : 5) * week;
    if (!rich && wages) return no(`Old wages come first. ${dollars(wages)} is still owing.`);
    if (!rich && s.cash < need) return no(`It would take ${dollars(need)} to open the doors. There is ${dollars(s.cash)}.`);
    // The empty months are written up first. Nobody worked them.
    for (let d = s.day + 1; d < day; d++) { if (d === nextMonth(s.from)) this.turn(d); if (weekday(d) === 0) this.monday(d); s.day = d; }
    if (rich) { this.takeIn('capital', need + wages); this.oldWages(t); }
    Object.assign(s, { open: true, notice: 0, why: '', paidTo: day, settled: day, began: day, bank: 0, noJig: false, wear: s.noJig ? 0 : cut(s.wear, 3, 4), jigBack: 0, thin: 0, crowded: 0, poor: 0, sunk: 0, held: 0, back: 0, offer: 0, asked: 0, wants: 0, behind: 0, busy: 0, wait: 0, stop: s.old.some(c => c.to === 'supplier'), tender: tender(s.seed, weekNo(day)) });
    s.policy = Object.freeze({ bays, night: change.night ?? false, training: Math.min(change.training ?? 0, OWNERS[owner].most.training), ride: change.ride ?? 'promise', push: p.push, upkeep: change.upkeep ?? 1, owner });
    s.hands = TRADES.map(k => CREWS[k][bays]); s.payroll = sum(TRADES.map(k => CREWS[k][bays] * WAGES[k])); s.rate = s.hands.map(n => n * SHIFT * 5);
    this.bill('upkeep', cost, day, 0); this.settle(day);
    this.say({ t, kind: 'reopened', pid: by, note: owner });
    return { ok: true };
  }
  /** Once it has stood empty a while, somebody finds a use for the building. */
  private site(day: number): boolean {
    const s = this.s, from = dayOf(s.shut);
    let until = s.why === 'worth more empty' ? from + (s.wants ? 5110 : 1460) : 0;
    for (let q = Math.floor(from / 91) + 2; q * 91 <= day; q++) if (q * 91 >= until && chance(cut(letting(s.seed, yearOf(q * 91)), 45, 1000), 1000, s.seed, 'let', q)) until = q * 91 + between(1000, 3000, s.seed, 'let.days', q);
    return day < until;
  }
  /** Money put into the works by a person. While it is open it is a loan. When it is shut, old wages are paid out of it first. */
  loan(t: number, cents: number, by: number): Reply {
    const s = this.s;
    if (!Number.isInteger(cents) || cents <= 0) return no('That is not a sum of money.');
    this.takeIn('lent', cents); s.lent.push({ pid: by, cents, t }); this.say({ t, kind: 'loan', pid: by, cents });
    if (!s.open) this.oldWages(t);
    return { ok: true };
  }
  private oldWages(t: number): void {
    const s = this.s, at = s.old.filter(c => c.to === 'wages'), pot = Math.min(s.cash, sum(at.map(c => c.cents)));
    if (!pot) return;
    const out = share(pot, at.map(c => c.cents), at.map(c => bits(s.seed, 'lot', c.pid!)));
    s.old = s.old.filter(c => c.to !== 'wages'); this.payOut('wages', pot); s.n[AT['left.wages']] -= pot;
    at.forEach((c, i) => { if (out[i]) this.say({ t, kind: 'paid', pid: c.pid, cents: out[i], note: 'old wages' }); if (c.cents > out[i]) s.old.push({ ...c, cents: c.cents - out[i] }); });
  }

  // ---- hands wanted ----

  /** How many qualified people of a trade there should be on one shift. */
  private wanted(k: number, night: boolean): number {
    const s = this.s, base = CREWS[TRADES[k]][s.policy.bays];
    if (night) return s.policy.night ? NIGHTS[TRADES[k]] : 0;
    if (OWNERS[s.policy.owner].keeps) return base + (s.load[k] > 800 ? 1 : 0);
    return Math.max(1, base + (s.load[k] > 800 ? 1 : s.load[k] < 230 ? -2 : s.load[k] < 330 ? -1 : 0));
  }
  /** Places to fill and people to let go. Asking changes nothing, so ask as often as you like. With an empty roster this is the whole establishment. */
  openings(t: number, roster: readonly Hand[]): Opening[] {
    const s = this.s, o = OWNERS[s.policy.owner], out: Opening[] = [];
    if (!s.open) return out;
    if (s.notice) {
      // Nobody is kept standing about at the end. When a trade has nothing left to do, it goes home paid.
      const left = TRADES.map(() => 0);
      for (const j of s.jobs) for (const x of j.steps) left[NO[x.trade]] += x.left;
      for (const h of roster) if (!left[NO[h.trade]] || h.apprentice) { const o = out.find(x => x.trade === h.trade && x.shift === h.shift && x.apprentice === h.apprentice); if (o) o.change--; else out.push({ trade: h.trade, shift: h.shift, apprentice: h.apprentice, change: -1, wage: h.wage }); }
      return out;
    }
    // Who was there before anybody asked: one inspector, where there should be two.
    if (!roster.length && !s.crew.length && s.day < dayOf(START)) return [...TRADES.map((trade, k) => ({ trade, shift: 'day' as const, apprentice: false, change: FIRST_HANDS[k], wage: WAGES[trade] })), ...SCARCE.slice(0, 2).map(trade => ({ trade, shift: 'day' as const, apprentice: true, change: 1, wage: APPRENTICE }))];
    const w = this.runway(t), have = TRADES.map(() => [0, 0, 0]);
    for (const h of roster) have[NO[h.trade]][h.apprentice ? 2 : h.shift === 'night' ? 1 : 0]++;
    // Keepers let go only when a bay has gone and the money with it. A cooperative waits until there is nothing left to share.
    const letsGo = !o.keeps || w < (s.policy.owner === 'cooperative' ? 3 : o.tight), hires = w >= Math.min(6, o.tight) || o.backing > 0;
    TRADES.forEach((trade, k) => {
      const level = WAGES[trade] - cut(WAGES[trade] - EVERYBODY, o.level, 1000), wage = level + cut(level, 15 * Math.floor(s.short[k] / 2), 1000);
      for (const night of [false, true]) {
        const gap = this.wanted(k, night) - have[k][night ? 1 : 0], shift = night ? 'night' : 'day', pay = night ? cut(wage, 115, 100) : wage;
        // Nobody is let go in a trade that would leave the works unable to do the job at all.
        if (gap > 0 && (hires || have[k][0] + have[k][1] === 0)) out.push({ trade, shift, apprentice: false, change: gap, wage: pay });
        else if (gap < 0 && (letsGo || night && !s.policy.night)) out.push({ trade, shift, apprentice: false, change: gap, wage: pay });
      }
    });
    let places = s.policy.training - sum(have.map(x => x[2]));
    if (places > 0 && hires) {
      const line = [...SCARCE].sort((a, b) => have[NO[a]][2] - have[NO[b]][2] || (have[NO[a]][0] + have[NO[a]][1]) * CREWS[b][3] - (have[NO[b]][0] + have[NO[b]][1]) * CREWS[a][3] || SCARCE.indexOf(a) - SCARCE.indexOf(b));
      for (const trade of line) if (places > 0 && have[NO[trade]][0] > 0 || !roster.length && places > 0) { out.push({ trade, shift: 'day', apprentice: true, change: 1, wage: APPRENTICE }); places--; }
    } else if (places < 0 && !o.keeps) {
      for (const trade of [...SCARCE].reverse()) { const n = Math.min(-places, have[NO[trade]][2]); if (n > 0) { out.push({ trade, shift: 'day', apprentice: true, change: -n, wage: APPRENTICE }); places += n; } }
    }
    return out;
  }

  // ---- views ----

  /** Everything on the books, then the last two dozen that have gone. */
  orders(): WorksOrder[] {
    const show = (j: Job): WorksOrder => ({
      id: j.id, customer: j.customer, craft: j.craft, steps: j.steps.map(x => ({ ...x })), partsDue: j.partsDue, taken: j.taken, due: j.due, price: j.price, deposit: j.deposit, spent: j.spent,
      kind: j.kind, whole: j.whole, part: j.part, ...(j.sworn ? { promisedTo: j.kind === 'mail' ? 'the outer islands' : j.customer } : {}), ...(j.done ? { done: j.done } : j.gone ? { gone: j.gone } : { place: PLACES[j.place], ...(j.bay ? { bay: j.bay } : {}) }),
    });
    return [...this.s.jobs.map(show), ...this.s.past.map(show)];
  }
  /** The last so many months, oldest first. The month still running is the last row. */
  ledger(months: number): WorksMonth[] { return months < 1 ? [] : [...(months > 1 ? this.s.months.slice(-(months - 1)) : []), this.month(this.s.day + 1)]; }
  /** Weeks of money left, the way an owner would work it out: what is in the bank account, what is on the floor, what is owed both ways, and nobody new coming through the door. Stops counting at two years. */
  runway(t: number): number {
    const s = this.s, day = dayOf(t);
    if (!s.open) return 0;
    const flow = new Array<number>(105).fill(0), at = (d: number): number => clamp(Math.floor((d - day) / 7), 0, 104);
    for (const x of s.dues) flow[at(x.missed ? x.day + 14 : x.day)] += x.missed ? cut(x.cents, 1, 2) : x.cents;
    for (const b of s.bills) flow[at(b.day)] -= b.cents;
    flow[at(nextMonth(Math.max(day, s.paidTo)))] -= this.accrued(day);
    let free = s.policy.bays - s.jobs.reduce((n, j) => n + (j.place === 1 ? 1 : 0), 0);
    for (const j of s.jobs) {
      const b = BOOK[j.kind], end = day + this.guess(j, day, j.place > 0 || b.place !== 1 || free-- > 0), over = Math.max(0, end - dayOf(j.due));
      flow[at(b.terms < 0 ? harvest(end) : end + b.terms)] += j.price - cut(j.price, Math.min(200, b.fine * over), 1000) - j.deposit;
    }
    const week = this.burn();
    let left = s.cash;
    for (let w = 0; w < 105; w++) { left += flow[w] - week; if (left < 0) return w; }
    return 104;
  }
  /** Calendar days until a job is likely to be out. Half as long again as it should take, which is what it takes. */
  private guess(j: Job, day: number, seated: boolean): number {
    let days = 1;
    for (const x of j.steps) { const k = NO[x.trade], crew = Math.min(x.machine ? 1 : j.place === 2 ? 2 : [9, 5, 5, 2, 4, 4, 4][k], Math.max(1, this.s.hands[k])); days += x.left / (crew * SHIFT); }
    const wait = j.partsDue ? Math.max(0, dayOf(j.partsDue) - day) : 0;
    return Math.max(wait, Math.floor(days * 21 / 10)) + (seated ? 0 : 28);
  }
  /** Everything owed to anybody. After a closure, what was never paid. */
  claims(): WorksClaim[] {
    const s = this.s, out: WorksClaim[] = s.old.map(c => ({ ...c })), add = (to: ClaimTo, cents: number, who: { pid?: Pid; order?: number } = {}) => { if (cents > 0) out.push({ to, rank: RANK[to], cents, ...who }); };
    for (const [pid, cents] of [...s.owing].sort(byPid)) add('wages', cents, { pid });
    for (const b of s.bills) add(b.kind === 'rent' ? 'landlord' : b.kind === 'interest' ? 'bank' : b.kind === 'refunds' ? 'deposit' : 'supplier', b.cents, b.order ? { order: b.order } : {});
    add('bank', s.bank);
    for (const j of s.jobs) add('deposit', j.deposit, { order: j.id });
    for (const [pid, cents] of [...s.shares].sort(byPid)) add('owner', cents, { pid });
    for (const l of s.lent) add('owner', l.cents, { pid: l.pid });
    return out.sort((a, b) => a.rank - b.rank);
  }
  /** What would be left if the doors shut tonight and everybody was paid. Under zero, somebody would not be. The jig is not counted. */
  leftOver(t: number): number {
    const s = this.s, day = dayOf(t);
    let n = s.cash - this.accrued(day) - s.bank + cut(sum(s.dues.map(x => x.cents)), s.notice ? 930 : 780, 1000);
    for (const b of s.bills) n -= b.cents;
    for (const j of s.jobs) n += cut(cut(j.price, Math.max(0, j.whole - j.left), j.whole), 2, 5) - j.deposit;
    s.shelf.forEach((units, k) => { n += cut(units * BOOK[KINDS[k]].unit, 1, 2); });
    for (const c of s.shares.values()) n -= c;
    for (const l of s.lent) n -= l.cents;
    return n;
  }
  private queue(): number { return this.s.wait; }
  /** What holds things up now: the trade, or the machine, with the most work already waiting for it. */
  bottleneck(): WorksHold {
    const s = this.s, need = TRADES.map(() => 0), held: number[] = [], out: WorksHold = { on: 'nothing', days: 0, orders: [] };
    let jig = 0;
    for (const j of s.jobs) { if (!j.place) continue; if (j.partsDue && j.steps[0].part) held.push(j.id); for (const x of j.steps) { need[NO[x.trade]] += x.left; if (x.machine) jig += x.left; } }
    const look = (on: WorksHold['on'], days: number, orders: number[]): void => { if (days > out.days) { out.on = on; out.days = days; out.orders = orders; } };
    const who = (f: (x: Job['steps'][number]) => boolean): number[] => s.jobs.filter(j => j.place && j.steps.some(f)).sort((a, b) => a.due - b.due || a.id - b.id).map(j => j.id);
    TRADES.forEach((trade, k) => { if (need[k]) look(trade, s.rate[k] ? up(need[k] * 5, s.rate[k]) : 99, who(x => x.trade === trade)); });
    if (jig) look('jig', up(jig, s.policy.night ? 2 * SHIFT : SHIFT) + Math.max(0, s.jigBack - s.day), who(x => x.machine));
    if (held.length && out.days < 5) return { on: 'part', days: Math.max(...s.jobs.filter(j => held.includes(j.id)).map(j => dayOf(j.partsDue) - s.day)), orders: held };
    const waiting = s.jobs.filter(j => !j.place).map(j => j.id);
    if (waiting.length && out.days < 5) return { on: 'place', days: out.days, orders: waiting };
    return out;
  }
  /** Where an order's time has gone, worst first. */
  explain(order: number): WorksCause[] {
    const j = this.s.jobs.find(x => x.id === order) ?? this.s.past.find(x => x.id === order), out: WorksCause[] = [];
    if (!j) return out;
    const names = ['part', 'place', 'broken', 'jig', 'stop', 'rework'] as const, ahead = j.ahead ? { order: j.ahead } : {};
    for (let c = 0; c < LOSSES; c++) {
      const minutes = j.lost[c];
      if (!minutes) continue;
      if (c < 6) out.push({ cause: names[c], minutes, ...(c === LOST.jig ? ahead : {}) });
      else if (c < LOST.busy) out.push({ cause: 'hands', trade: TRADES[c - LOST.hands], minutes });
      else out.push({ cause: 'busy', trade: TRADES[c - LOST.busy], minutes, ...ahead });
    }
    return out.sort((a, b) => b.minutes - a.minutes);
  }
  private cause(j: Job): string { const c = this.explain(j.id)[0]; return !c ? 'started late' : c.trade ? `${c.cause} ${c.trade}` : c.cause; }
  /** The auditor's view: every balance, and everything that has ever moved. */
  books(): Books {
    const s = this.s, by = (at: number): number[] => Array.from(s.n.slice(at, at + 7));
    return {
      cash: s.cash, bank: s.bank, dues: sum(s.dues.map(x => x.cents)), bills: sum(s.bills.map(x => x.cents)), owing: sum([...s.owing.values()]), shares: sum([...s.shares.values()]), lent: sum(s.lent.map(x => x.cents)), deposits: sum(s.jobs.map(j => j.deposit)),
      moved: Object.fromEntries([...INS, ...OUTS, ...COUNTS].map(c => [c, s.n[AT[c]]])) as Record<Count, number>,
      labour: { given: by(GIVEN), stayed: by(STAYED), lentIn: by(LENTIN), used: by(USED), taught: by(TAUGHT), idle: by(IDLE) }, left: sum(s.jobs.map(j => j.left)),
      parts: { shelf: sum(s.shelf), coming: sum(s.coming.map(x => x[2])), held: sum(s.jobs.map(j => (j.fitted ? 0 : j.kit - j.need))) },
      regard: Object.fromEntries(KINDS.map((k, i) => [k, s.regard[i]])), wear: s.wear, mail: s.mail,
    };
  }

  // ---- keeping it ----

  digest(): string { return new Digest().data(this.pack()).done(); }
  pack(): object {
    const s = this.s;
    return { v: 1, ...s, owing: [...s.owing].sort(byPid), shares: [...s.shares].sort(byPid), word: [...s.word].sort(byPid), n: Array.from(s.n), mark: Array.from(s.mark), jobs: s.jobs.map(j => ({ ...j, steps: j.steps.map(x => ({ ...x })), lost: j.lost.slice() })) };
  }
  static unpack(p: object): Works {
    const q = structuredClone(p) as Omit<State, 'owing' | 'shares' | 'word' | 'n' | 'mark'> & { v?: number; owing: [Pid, number][]; shares: [Pid, number][]; word: [Pid, number][]; n: number[]; mark: number[] };
    if (q.v !== 1 || !Array.isArray(q.jobs) || q.n?.length !== SIZE) throw new Error('This is not a works that can be opened here.');
    const { v, ...s } = q; void v;
    return new Works({ ...s, held: s.held ?? 0, back: s.back ?? 0, offer: s.offer ?? 0, asked: s.asked ?? 0, lets: s.lets ?? 0, wants: s.wants ?? 0, policy: Object.freeze(s.policy), owing: new Map(q.owing), shares: new Map(q.shares), word: new Map(q.word), n: Float64Array.from(q.n), mark: Float64Array.from(q.mark) });
  }

  private takeIn(head: MoneyIn, cents: number): void { this.s.cash += cents; this.s.n[AT[head]] += cents; }
  private payOut(head: MoneyOut, cents: number): void { this.s.cash -= cents; this.s.n[AT[head]] += cents; }
  private say(n: WorksNews): void { this.s.post.push(n); }
  private flush(): WorksNews[] { const out = this.s.post; this.s.post = []; return out.map((n, i) => ({ n, i })).sort((a, b) => a.n.t - b.n.t || a.i - b.i).map(x => x.n); }
}
export interface Books {
  cash: number; bank: number; dues: number; bills: number; owing: number; shares: number; lent: number; deposits: number;
  moved: Record<Count, number>;
  labour: Record<(typeof LABOUR)[number], number[]>; left: number;
  parts: { shelf: number; coming: number; held: number };
  regard: Record<string, number>; wear: number; mail: boolean;
}
/** A change of policy in as few words as a noticeboard would use. */
const note = (c: Partial<WorksPolicy>): string => Object.entries(c).filter(([, v]) => v !== undefined).map(([k, v]) => `${k} ${v}`).join(', ');
