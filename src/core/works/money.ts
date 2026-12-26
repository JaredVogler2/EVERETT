// Whole cents and whole minutes. Every division says which way it rounds.
// Products stay far below 2^53, so floor(a × b / c) is exact; share() checks.

/** a × b ÷ c, rounded down. */
export const cut = (a: number, b: number, c: number): number => Math.floor(a * b / c);
/** a ÷ b, rounded up. */
export const up = (a: number, b: number): number => Math.ceil(a / b);
export const sum = (list: readonly number[]): number => { let n = 0; for (const x of list) n += x; return n; };
export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/** Divides `total` in proportion to `weights`. Rounds everyone down, then hands the odd cents to the
 *  largest remainders. Equal remainders go by lot, so the first name on a list never wins by being first. */
export function share(total: number, weights: readonly number[], lots?: readonly number[]): number[] {
  const whole = sum(weights);
  if (whole <= 0 || total <= 0) return weights.map(() => 0);
  const out: number[] = [], rest: number[] = [];
  let left = total;
  for (const w of weights) {
    let q: number, r: number;
    if (total * w <= Number.MAX_SAFE_INTEGER) { q = Math.floor(total * w / whole); r = total * w - q * whole; }
    else { const p = BigInt(total) * BigInt(w), n = BigInt(whole); q = Number(p / n); r = Number(p % n); }
    out.push(q); rest.push(r); left -= q;
  }
  if (left > 0) {
    const line = weights.map((_, i) => i).sort((a, b) => rest[b] - rest[a] || (lots ? lots[a] - lots[b] : 0) || a - b);
    for (let i = 0; i < left; i++) out[line[i]]++;
  }
  return out;
}
