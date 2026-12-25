// Waiting, on the game's own clock. Put the game down and every pause in it
// stops too. Pick it up and nothing has been missed.
export const smooth = (k: number) => k * k * (3 - 2 * k);
export const clamp = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x;
/** Frame-rate independent approach: how much of the remaining distance to cover. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
/** Shortest way round from a to b. */
export const turnBy = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

interface Waiting { left: number; soft: boolean; test?: () => boolean; step?: (k: number) => void; whole: number; done: () => void }

export class Pulse {
  now = 0;
  private list: Waiting[] = [];
  private add(w: Omit<Waiting, 'done'>): Promise<void> { return new Promise(done => { this.list.push({ ...w, done }); }); }
  /** `soft` waits end early when the player asks for things to hurry along. */
  wait(s: number, soft = true): Promise<void> { return s > 0 ? this.add({ left: s, whole: s, soft }) : Promise.resolve(); }
  until(test: () => boolean, most = 30): Promise<void> { return test() ? Promise.resolve() : this.add({ left: most, whole: most, soft: false, test }); }
  tween(s: number, step: (k: number) => void, soft = false): Promise<void> { if (s <= 0) { step(1); return Promise.resolve(); } step(0); return this.add({ left: s, whole: s, soft, step }); }
  tick(dt: number) {
    this.now += dt;
    if (!this.list.length) return;
    const keep: Waiting[] = [], over: Waiting[] = [];
    for (const w of this.list) { w.left -= dt; w.step?.(clamp(1 - w.left / w.whole, 0, 1)); (w.left <= 0 || w.test?.() ? over : keep).push(w); }
    this.list = keep; for (const w of over) w.done();
  }
  /** Finish every soft wait now. */
  hurry() { for (const w of this.list) if (w.soft) w.left = 0; }
  /** Let go of everything. Whoever was waiting carries on at once. */
  clear() { const l = this.list; this.list = []; for (const w of l) { w.step?.(1); w.done(); } }
}
