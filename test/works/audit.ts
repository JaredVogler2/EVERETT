// Follows a works about with a second set of books. Every cent, every minute,
// every part and every pair of hands has to be somewhere at the end of the week.
import assert from 'node:assert/strict';
import type { Works } from '../../src/core/works/index.ts';
import { TRADES, type Hand, type WorksNews } from '../../src/core/works/types.ts';

const IN = ['deposits', 'balances', 'drawn', 'lent', 'capital', 'sales'] as const, OUT = ['wages', 'parts', 'rent', 'running', 'upkeep', 'rides', 'hired', 'interest', 'refunds', 'repaid', 'returned', 'owners'] as const;
const OWED = ['parts', 'rent', 'running', 'upkeep', 'hired', 'interest', 'refunds'] as const;
const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const add = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

export class Auditor {
  readonly was: ReturnType<Works['books']>;
  /** What each person has earned and what they have been handed, worked out from the roster and the calendar. */
  readonly earned = new Map<number, number>();
  readonly handed = new Map<number, number>();
  private readonly wage = new Map<number, number>();
  private upTo: number;
  /** Deposits a works that shut still had to give back. */
  private back = 0;
  ran = 0;
  constructor(works: Works, day: number) { this.was = works.books(); this.upTo = day; }

  /** Wages for the days up to this one, a calendar month at a time and rounded down. */
  wages(roster: readonly Hand[], day: number): void {
    for (const h of roster) {
      let cents = 0, d = 0;
      for (let y = 0; d < day; y++) for (let m = 0; m < 12 && d < day; m++) { const from = Math.max(d, this.upTo, Math.floor(h.since / 1440)), to = Math.min(d + MONTHS[m], day); if (to > from) cents += Math.floor(h.wage * (to - from) / MONTHS[m]); d += MONTHS[m]; }
      if (cents) this.earned.set(h.pid, (this.earned.get(h.pid) ?? 0) + cents);
    }
    this.upTo = Math.max(day, this.upTo);
  }
  /** Everything that names a person and moves money. */
  hear(news: readonly WorksNews[], roster: readonly Hand[]): void {
    for (const h of roster) this.wage.set(h.pid, h.wage);
    for (const n of news) {
      if (n.kind === 'ride') { if (n.order) this.earned.set(n.pid!, (this.earned.get(n.pid!) ?? 0) + Math.floor(this.wage.get(n.pid!)! * 450 / 23400)); }
      else if (n.kind === 'paid' && n.pid && n.note !== 'loan') this.hand(n.pid, n.cents!);
    }
  }
  hand(pid: number, cents: number): void { assert.ok(Number.isInteger(cents) && cents > 0, 'pay is whole cents'); this.handed.set(pid, (this.handed.get(pid) ?? 0) + cents); }
  /** Nobody has been paid more or less than they earned, counting what is still owed to them. Not for a works that shares its takings. */
  names(works: Works): void {
    const owed = new Map<number, number>();
    for (const c of works.claims()) if (c.pid && c.to === 'wages') owed.set(c.pid, (owed.get(c.pid) ?? 0) + c.cents);
    for (const [pid, cents] of this.earned) assert.equal((this.handed.get(pid) ?? 0) + (owed.get(pid) ?? 0), cents, `person ${pid}`);
  }

  check(works: Works, note = ''): void {
    const a = this.was, b = works.books(), m = b.moved, say = (what: string) => `${what} ${note}`;
    this.ran++;
    for (const [k, v] of Object.entries(m)) assert.ok(Number.isSafeInteger(v) && (v >= 0), say(`${k} is ${v}`));
    assert.ok(Number.isSafeInteger(b.cash) && b.cash >= 0, say(`cash ${b.cash}`));
    // Cash is what there was, and what came, less what went.
    assert.equal(b.cash, a.cash + add(IN.map(k => m[k])) - add(OUT.map(k => m[k])), say('cash'));
    // Wages: earned, and then paid, held back, still owing, or lost.
    assert.equal(b.owing, m.earned - m.wages - m.kept - m['left.wages'], say('wages'));
    assert.equal(b.deposits, a.deposits + m.deposits - m.applied, say('deposits'));
    assert.equal(b.lent + b.shares, a.lent + a.shares + m.lent + m.kept - m.returned - m['left.owner'], say('money people put in'));
    // Work billed is paid for, owed for, or written off. What is left over is deposits a closed works still had to give back.
    const back = m.applied + m.balances + (b.dues - a.dues) + m.lostDebt + m.discount - m.invoiced - m['owe.refunds'];
    if (works.open) assert.equal(back, this.back, say('invoices')); else { assert.ok(back >= this.back, say('deposits at the end')); this.back = back; }
    // Bills and the bank.
    const spent = m.parts + m.rent + m.running + m.upkeep + m.hired + m.interest + m.refunds + m.repaid;
    assert.equal(b.bills + b.bank, a.bills + a.bank + add(OWED.map(k => m[`owe.${k}`])) + m.drawn + back - spent - m.waived - m['left.bills'] - m['left.bank'] - m['left.deposit'], say('bills'));
    // Minutes, trade by trade.
    TRADES.forEach((trade, k) => { const l = b.labour; assert.equal(l.given[k] + l.stayed[k] + l.lentIn[k], l.used[k] + l.taught[k] + l.idle[k], say(`${trade} minutes`)); for (const list of Object.values(l)) assert.ok(Number.isSafeInteger(list[k]) && list[k] >= 0, say(`${trade} minutes`)); });
    assert.equal(b.left, a.left + m.came + m.again - add(b.labour.used) - m.undone, say('work in the shop'));
    assert.equal(m.jigOpen, m.jigUsed + m.jigDown + m.jigIdle, say('jig'));
    assert.equal(a.parts.held + m.partsBought, m.partsFitted + m.partsSold + b.parts.shelf + b.parts.coming + b.parts.held, say('parts'));
    for (const o of works.orders()) { assert.ok(o.steps.every(s => Number.isSafeInteger(s.left) && s.left > 0), say('steps')); if (!o.done) assert.ok(o.deposit <= o.price, say('deposit')); }
    // One craft to a bay, and nothing in a bay that is not open except what was there when it shut.
    const bays = works.orders().filter(o => o.bay).map(o => o.bay!); assert.equal(new Set(bays).size, bays.length, say('two planes in one bay'));
  }
}
