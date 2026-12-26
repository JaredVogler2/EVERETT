// A second opinion on the works. Written from the rules as they would be told
// across a counter, not from the code: words and BigInt and one minute at a
// time, where the works uses arrays and whole shifts. It imports nothing, so a
// mistake in the works cannot be repeated here by accident.

// ---- one month's ledger ----

export interface MonthFacts {
  /** Days are numbered from midnight at the start of Year 0. Day 2 was a Monday. */
  first: number; days: number;
  cash: bigint;
  /** Heat, light and insurance, and the money spent on the jig: billed every Monday, payable a fortnight later. */
  weekly: { running: bigint; upkeep: bigint };
  /** Billed on the first, payable in a week. */
  rent: bigint;
  /** Owed to the bank all month, at nine per cent a year. */
  borrowed: bigint;
  /** Bills already in the drawer on the first: what for, how much, the day they fall due. */
  drawer: { what: string; cents: bigint; due: number }[];
  /** Money already on its way in. */
  coming: { cents: bigint; day: number }[];
  /** People and what they are paid a month. `from` is the first day they were there. */
  people: { name: number; month: bigint; from: number }[];
  /** One plane nearly done: what is still to do in order, who does it, the price, what was put down, days to pay. */
  plane: { todo: [trade: string, minutes: number][]; price: bigint; down: bigint; terms: number };
  /** Of each trade: pairs of hands that fit round the plane, and minutes a day there are to give it. */
  hands: Record<string, { fit: number; minutes: number }>;
}
export interface MonthPage { in: Map<string, bigint>; out: Map<string, bigint>; closing: bigint; wages: Map<number, bigint>; ready: number }

/** One page of the ledger, worked out a day at a time. Nobody is late, nobody comes to the door, and the owners go without. */
export function pageOf(f: MonthFacts): MonthPage {
  const page: MonthPage = { in: new Map(), out: new Map(), closing: f.cash, wages: new Map(), ready: 0 };
  const drawer = f.drawer.map(b => ({ ...b })), coming = f.coming.map(c => ({ ...c })), todo = f.plane.todo.map(([trade, minutes]) => ({ trade, minutes }));
  const write = (side: 'in' | 'out', what: string, cents: bigint): void => { page[side].set(what, (page[side].get(what) ?? 0n) + cents); page.closing += side === 'in' ? cents : -cents; };
  for (let day = f.first; day < f.first + f.days; day++) {
    const name = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][day % 7];
    if (day === f.first) { drawer.push({ what: 'rent', cents: f.rent, due: day + 7 }); if (f.borrowed) drawer.push({ what: 'interest', cents: f.borrowed * 9n / 100n / 12n, due: day + 7 }); }
    if (name === 'Mon') {
      for (const c of coming) if (c.day <= day && c.cents) { write('in', 'balances', c.cents); c.cents = 0n; }
      drawer.push({ what: 'running', cents: f.weekly.running, due: day + 14 }, { what: 'upkeep', cents: f.weekly.upkeep, due: day + 14 });
      for (const b of drawer) if (b.due <= day && b.cents) { write('out', b.what, b.cents); b.cents = 0n; }
    }
    if (name === 'Sat' || name === 'Sun' || !todo.length) continue;
    // The plane, a minute at a time from nine o'clock.
    const left = new Map(Object.entries(f.hands).map(([trade, h]) => [trade, h.minutes]));
    for (let minute = 0; minute < 540 && todo.length; minute++) {
      const job = todo[0], h = f.hands[job.trade], gone = Math.min(h.fit, job.minutes, left.get(job.trade) ?? 0);
      if (!gone) break;
      job.minutes -= gone; left.set(job.trade, left.get(job.trade)! - gone);
      if (!job.minutes) { todo.shift(); if (!todo.length) { page.ready = day; coming.push({ cents: f.plane.price - f.plane.down, day: day + f.plane.terms }); } }
    }
  }
  for (const p of f.people) {
    const there = BigInt(Math.min(f.days, f.first + f.days - p.from)), cents = p.month * there / BigInt(f.days);
    page.wages.set(p.name, cents); write('out', 'wages', cents);
  }
  return page;
}

// ---- who gets what when it stops ----

export interface Owed { name: string; to: 'wages' | 'supplier' | 'landlord' | 'bank' | 'deposit' | 'owner'; cents: bigint; lot: bigint }
/** Four queues. Nobody in a queue is paid until the queue in front has been paid in full. In the last queue
 *  there is money for, everyone gets the same part of what they are owed. Odd cents go to whoever was rounded
 *  down hardest, and between two of those, to the lower lot. */
export function shareOut(pot: bigint, owed: readonly Owed[]): Map<string, bigint> {
  const queues = [['wages'], ['supplier', 'landlord', 'bank'], ['deposit'], ['owner']], got = new Map<string, bigint>();
  for (const queue of queues) {
    const here = owed.filter(o => queue.includes(o.to)), total = here.reduce((n, o) => n + o.cents, 0n);
    if (!total) continue;
    const give = pot < total ? pot : total, odd = here.map(o => ({ o, part: give * o.cents / total, over: give * o.cents % total }));
    let spare = give - odd.reduce((n, x) => n + x.part, 0n);
    odd.sort((a, b) => (a.over === b.over ? (a.o.lot < b.o.lot ? -1 : 1) : a.over > b.over ? -1 : 1));
    for (const x of odd) { const extra = spare > 0n ? 1n : 0n; spare -= extra; got.set(x.o.name, x.part + extra); }
    pot -= give;
  }
  return got;
}

// ---- four planes and one jig ----

export interface Plane { name: string; steps: { trade: string; minutes: number; jig?: true }[] }
export interface Floor { hands: Record<string, number>; minutes: Record<string, number>; fit: Record<string, number> }
export type When = Record<string, { day: number; minute: number }>;

/** Works planes through the shop one minute at a time. Every morning `order` says who is asked first.
 *  A trade's day can be spent on one plane or spread over four. The jig takes one pair of hands and is open nine hours. */
export function through(planes: readonly Plane[], floor: Floor, order: (left: Record<string, number>) => string[], days = 400): When {
  const work = new Map(planes.map(p => [p.name, p.steps.map(s => ({ ...s }))])), out: When = {};
  for (let day = 0; day < days && Object.keys(out).length < planes.length; day++) {
    const purse = { ...floor.minutes }, left: Record<string, number> = {};
    let jig = 540;
    for (const [name, steps] of work) left[name] = steps.reduce((n, s) => n + s.minutes, 0);
    for (const name of order(left)) {
      const steps = work.get(name)!;
      for (let minute = 1; minute <= 540 && steps.length; minute++) {
        const s = steps[0], pairs = s.jig ? 1 : Math.min(floor.fit[s.trade], floor.hands[s.trade]);
        const done = Math.min(pairs, s.minutes, purse[s.trade], s.jig ? jig : Infinity);
        if (!done) break;
        s.minutes -= done; purse[s.trade] -= done; if (s.jig) jig -= done;
        if (!s.minutes) { steps.shift(); if (!steps.length) out[name] = { day, minute }; }
      }
    }
  }
  return out;
}
/** Every order four things can go in. */
export function orders<T>(list: readonly T[]): T[][] { return list.length < 2 ? [[...list]] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [x, ...rest])); }
