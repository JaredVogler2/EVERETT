// What happens to the money when a works stops. Hands first, then everyone it
// bought or borrowed from on terms, then customers who paid ahead, then the
// people who put their own money in. Nobody in a lower rank sees a cent until
// the rank above has been paid in full. Inside a rank everyone gets the same
// share of what they are owed.
import { share, sum } from './money.ts';
import type { ClaimTo, WorksClaim } from './types.ts';

export const RANK: Record<ClaimTo, 1 | 2 | 3 | 4> = { wages: 1, supplier: 2, landlord: 2, bank: 2, deposit: 3, owner: 4 };

/** Pays claims out of a pot. `lots` settles odd cents. Returns what each claim was paid and what is left over. */
export function waterfall(pot: number, claims: readonly WorksClaim[], lots?: readonly number[]): { paid: number[]; left: number } {
  const paid = claims.map(() => 0);
  let left = pot;
  for (const rank of [1, 2, 3, 4]) {
    const at: number[] = [];
    claims.forEach((c, i) => { if (c.rank === rank) at.push(i); });
    if (!at.length) continue;
    const due = at.map(i => claims[i].cents), give = Math.min(left, sum(due));
    share(give, due, lots && at.map(i => lots[i])).forEach((cents, i) => { paid[at[i]] = cents; });
    left -= give;
  }
  return { paid, left };
}
