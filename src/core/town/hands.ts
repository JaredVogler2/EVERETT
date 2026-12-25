// When the works belongs to everybody who works there. In a thin month some of the pay stays in the
// till. A good year brings somebody from outside with a number written down. Then one afternoon they
// all stay on after the whistle, and everybody has a hand to put up.
import { DAY, dayOf, YEAR } from '../clock.ts';
import { chance, roll, word } from '../dice.ts';
import type { WorksNews } from '../works/types.ts';
import { AT, FIRM, JOB, KIND, monthNo, WAKE } from './codes.ts';
import { DAY_SHIFT } from './firms.ts';
import type { State } from './state.ts';
import { remember, slot } from './ties.ts';
import { troubles } from './trouble.ts';
import { goesTo, morning, roster } from './work.ts';

const THIN = word('pay kept back'), HANDS = word('show of hands'), PRIDE = 1;
/** Where `s.lack` keeps them: the last time it was written down that pay was kept back, and the last offer. */
const HELD = 24, OFFER = 25;
/** The wake-up for somebody who is going because of it. */
export const SHORT_OF_IT = 0;
const LONG: Record<number, string> = { 6: 'half a year', 12: 'a year', 18: 'a year and a half', 24: 'two years', 36: 'three years' };

/** Payday, and not all of it. The first month is written down, and then the round numbers. After a season of that, whoever could have the whole of it somewhere else begins to go. */
export function keptBack(s: State, n: WorksNews): void {
  const months = Number(n.note), L = s.lack, all = roster(s), P = s.people, m = monthNo(s.now);
  if (months === 1 || LONG[months]) { L[HELD] = s.tell(KIND.works, all.slice(0, 8).map(h => h.pid), { spot: AT.office, n: n.cents, say: months === 1 ? 'some of everybody’s pay kept back' : `${LONG[months]} of pay kept back`, why: [months > 1 ? L[HELD] : 0, s.worksWhy, ...troubles(s, 300, 3)] }); if (months > 1) for (const h of all) remember(s, h.pid, L[HELD], -20, 0); }
  if (months > 2) for (const { pid: p, apprentice } of all) if (!apprentice && chance(Math.floor(s.works.back * 50 / 1000), 1000, s.seed, THIN, s.lot(p), m)) s.diary.add(s.daytime(dayOf(s.now) + 1 + roll(26, s.seed, THIN, s.lot(p), m, 1), s.lot(p)), JOB, WAKE.leave, p, SHORT_OF_IT, P.rWork[p]);
}
/** Why somebody is going, if some of what they earned is still being kept from them. */
export const keptFrom = (s: State): number => s.works.held > 0 ? s.lack[HELD] : 0;

/** Somebody has walked round with the lead hand, and left a number. There are a couple of weeks to talk about it. */
export function offered(s: State, n: WorksNews): void {
  const lead = s.chief[FIRM.works]; s.lack[OFFER] = s.tell(KIND.works, lead ? [lead] : [], { spot: AT.office, n: n.cents, say: 'somebody from outside has made an offer for the works', why: [s.worksWhy] });
  s.diary.add(dayOf(morning(s, 12 + roll(12, s.seed, HANDS, dayOf(s.now)))) * DAY + DAY_SHIFT[1] + 5, JOB, WAKE.vote, 0);
}
/** The wake-up. The lead hand speaks, and whoever has been there longest speaks. Then everybody puts up a hand, for reasons of their own. */
export function ballot(s: State): void {
  const W = s.works, all = roster(s); if (!W.open || !W.offer || W.policy.owner !== 'cooperative' || !all.length) return;
  const P = s.people, J = s.posts, d = dayOf(s.now), cents = W.offer, each = cents / all.length, lead = s.chief[FIRM.works];
  /** How far somebody is for taking it, in a hundred. Head office has no use for a boat engine, and everybody knows it. */
  const wants = (p: number, trade: string, since: number): number => { const h = P.house[p], q = P.partner[p], years = (s.now - since) / YEAR; return 36 + (each > 2000000 ? 8 : each > 1000000 ? 3 : 0) + (W.held ? 14 : 0) + (s.houses.short[h] ? 14 : 0) + (s.age(p) > 56 ? 16 : 0) + (years < 2 ? 10 : years > 7 ? -14 : 0) - (trade === 'engine' ? 15 : 0) - (q && P.post[q] && J.firm[P.post[q]] === FIRM.works ? 10 : 0) - (s.temperOf(p, PRIDE) - 4) * 2; };
  const votes = all.filter(h => !h.apprentice), old = votes.filter(h => h.pid !== lead).sort((a, b) => a.since - b.since || a.pid - b.pid)[0], yes: number[] = [], no: number[] = [];
  const speak = votes.filter(h => h.pid === lead || h === old).map(h => ({ p: h.pid, side: chance(wants(h.pid, h.trade, h.since), 100, s.seed, HANDS, s.lot(h.pid), d) ? 1 : -1 }));
  for (const h of votes) {
    const p = h.pid, own = speak.find(x => x.p === p); let v = wants(p, h.trade, h.since);
    for (const x of speak) { const i = slot(s, p, x.p); v += x.side * (4 + (i < 0 ? 4 : P.tTrust[i] >> 3)); } ((own ? own.side > 0 : chance(v, 100, s.seed, HANDS, s.lot(p), d, 1)) ? yes : no).push(p);
  }
  const goes = yes.length > no.length, offer = s.lack[OFFER], r = W.vote(s.now, yes.length, no.length, lead || votes[0]?.pid || all[0].pid), sold = goes && r.ok;
  const e = s.tell(KIND.works, [...speak.map(x => x.p), ...(goes ? yes : no)].filter((p, i, l) => l.indexOf(p) === i).slice(0, 8), { spot: AT.floor, n: cents, say: `the hands voted, ${yes.length} for selling the works and ${no.length} against${goes && !sold ? '. By then nobody was buying' : ''}`, why: [offer, keptFrom(s)] });
  for (const p of yes) remember(s, p, e, sold ? 20 : -15, 0); for (const p of no) remember(s, p, e, sold ? -45 : 20, 0);
  if (sold) goesTo(s, 'outside', lead, e);
}
