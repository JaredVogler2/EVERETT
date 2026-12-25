// A few strikes on a bell, a wall, a pipe or a drum. Kept as whole hundredths
// of a second from the first strike, so that it can be handed from one person
// to the next for thirty years without changing.

/** Two quick, a long wait, one more. What a worn bell does when you pull it once. */
export const KNOCK: readonly number[] = [0, 34, 176];
const MOST = 9, LONGEST = 900;

/** Whatever came back from somebody's hands, made safe. Nothing usable gives the bell's own habit. */
export function strikes(p: unknown, otherwise: readonly number[] = KNOCK): number[] {
  const raw = p && typeof p === 'object' && Array.isArray((p as { beats?: unknown }).beats) ? (p as { beats: unknown[] }).beats : null;
  if (!raw) return [...otherwise];
  const list = raw.filter((x): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= LONGEST).map(x => Math.round(x)).sort((a, b) => a - b), out: number[] = [];
  for (const x of list) if (!out.length || x - out[out.length - 1] >= 6) out.push(x);
  if (!out.length) return [...otherwise];
  const first = out[0], even = out.slice(0, MOST).map(x => x - first);
  return even.length === 1 ? [...otherwise] : even;                 // one pull: the bell finishes it for you
}
export const gaps = (beats: readonly number[]): number[] => beats.slice(1).map((b, i) => b - beats[i]);
/** 0..100. How far you would have to stretch one to lay it over the other. Tempo does not matter, shape does. */
export function alike(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length || a.length < 2) return 0;
  const A = a[a.length - 1] || 1, B = b[b.length - 1] || 1; let off = 0;
  for (let i = 1; i < a.length; i++) off += Math.abs(a[i] * 1000 / A - b[i] * 1000 / B);
  return Math.max(0, Math.round(100 - off / (a.length - 1) / 3));
}
/** For people reading: "Two quick. A long wait. One more." */
export function spoken(beats: readonly number[]): string {
  const g = gaps(beats); if (!g.length) return 'One';
  const long = Math.max(...g), short = Math.min(...g);
  if (long < short * 1.6) return `${WORD[beats.length] ?? 'Many'}${long < 45 ? ' quick' : ', slow and even'}`;
  const runs = [1]; for (const x of g) if (x > (long + short) / 2) runs.push(1); else runs[runs.length - 1]++;
  return runs.map((n, i) => (i ? 'A long wait. ' : '') + (n > 1 ? `${WORD[n] ?? 'Many'} quick` : 'One') + (i ? ' more' : '')).join('. ');
}
const WORD: Record<number, string> = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine' };
