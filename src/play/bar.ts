// Iron. Three bars: one on its hooks, one on two short posts over a bench, one
// on the floor. They stay where they are until somebody gets hold of one, and
// then where it goes the rest of you has to go. How far it gets was settled
// before you touched it. This is only what that looks like.
import { Mesh, Object3D, Vector3, type BufferAttribute, type BufferGeometry } from 'three';
import { BACK, climb, RACKED, STICK, takes, UNDER, type Which } from '../core/afternoons/lift.ts';
import type { Options } from '../render/pieces/index.ts';
import { clamp, ease, smooth } from './pulse.ts';

type Spot = 'rack' | 'press' | 'floor';
/** In place at the bottom of it, on its way up from where it always stops, or over with. */
type At = '' | 'low' | 'go' | 'down';
const HOOK: Record<Spot, string> = { rack: 'club.bar', press: 'club.pressBar', floor: 'club.floorBar' }, OF: Record<Which, Spot> = { squat: 'rack', bench: 'press', dead: 'floor' };
/** Half the shaft: past here it's plates, and they don't bend. */
const SLEEVE = .68, G = 9.8, bump = (u: number): number => 16 * u * u * (1 - u) * (1 - u), part = (u: number, a: number, b: number): number => smooth(clamp((u - a) / (b - a), 0, 1));

/** One bar. Straight until there's a reason. */
class Bar {
  /** Where it hangs, and the bar itself, which can be somewhere else. */
  readonly hook = new Object3D(); readonly body = new Object3D(); load = 0; real = false; private mesh: Mesh | null = null; private flat: Float32Array | null = null; private drawn = 9;
  /** How far the ends hang below the middle, in meters, and how fast that's changing. Iron rings. */
  sag = 0; private v = 0; private slid = 0;
  constructor() { this.hook.rotation.y = -Math.PI / 2; this.hook.add(this.body); }
  dress(g: BufferGeometry, paint: Mesh['material'], load: number, now: boolean) {
    const m = new Mesh(g, paint); m.castShadow = m.receiveShadow = true; if (this.mesh) { this.body.remove(this.mesh); this.mesh.geometry.dispose(); } this.body.add(m); this.mesh = m; this.flat = Float32Array.from((g.getAttribute('position') as BufferAttribute).array); this.slid = now || !this.load ? 0 : .3; this.load = load; this.drawn = 9;
  }
  get most(): number { return .05 * (this.load / 420) ** 1.5; }
  /** Pull its middle up that far past its ends, and let it have its own opinion about when to stop. */
  bend(to: number, dt: number, still: boolean) {
    if (still) { this.sag = to; this.v = 0; this.slid = 0; } else for (let s = Math.min(dt, .1); s > 1e-5; s -= 1 / 240) { const h = Math.min(s, 1 / 240); this.v += (300 * (to - this.sag) - 7 * this.v) * h; this.sag += this.v * h; }
    this.slid = this.slid < .001 ? 0 : this.slid - Math.min(this.slid, dt * .8 + this.slid * ease(6, dt)); const key = this.sag * 4 + this.slid; if (!this.mesh || !this.flat || Math.abs(key - this.drawn) < .0012) return; this.drawn = key;
    const p = this.mesh.geometry.getAttribute('position') as BufferAttribute, out = p.array as Float32Array, a = this.flat, A = 1.313 * this.sag;
    for (let i = 0; i < a.length; i += 3) {
      const x = a[i], y = a[i + 1], z = a[i + 2], l = Math.abs(x), side = x < 0 ? -1 : 1, on = l > SLEEVE - .005 && y * y + z * z > .0009, d = l < SLEEVE ? A * l * l : A * SLEEVE * SLEEVE + 2 * A * SLEEVE * (l - SLEEVE), lean = 2 * A * Math.min(l, SLEEVE);
      out[i] = x + side * (y * lean + (on ? this.slid : 0)); out[i + 1] = y - d; out[i + 2] = z;
    }
    p.needsUpdate = true;
  }
}

export class Iron {
  readonly bars: Record<Spot, Bar> = { rack: new Bar(), press: new Bar(), floor: new Bar() };
  /** Where it has your eyes, from where they'd be if you were just standing there: forward, and up. */
  readonly bow = new Vector3();
  /** How far apart your hands are on it, from the middle. Nought when they aren't. */
  grip = 0; /** How hard it is just now, nought to one. */ strain = 0;
  private want: { load: Record<Spot, number>; real: boolean; lift: Which | ''; at: At; left: number } = { load: { rack: RACKED.rack, press: RACKED.press, floor: RACKED.floor }, real: false, lift: '', at: '', left: 0 };
  private s = 0; /** Got under it, and how high it is. */ private p = 0; private k = 0; private push = 0; private hand = false; private missed = false; private fell = 0; private v = 0; private fromK = 0;
  private cut: (name: string, o: Options) => Promise<BufferGeometry | null>; private paint: Mesh['material']; private up = false;
  constructor(cut: (name: string, o: Options) => Promise<BufferGeometry | null>, paint: Mesh['material']) { this.cut = cut; this.paint = paint; }

  /** On your back under it. */
  get lying(): boolean { return this.want.lift === 'bench'; }
  /** Whichever one it is that somebody has. */
  get bar(): Bar | null { return this.want.lift ? this.bars[OF[this.want.lift]] : null; }
  async need(hang: (o: Object3D, on: string) => void): Promise<void> { this.up = true; for (const k of Object.keys(HOOK) as Spot[]) hang(this.bars[k].hook, HOOK[k]); await this.load(true); }
  private async load(now: boolean) { if (!this.up) return; await Promise.all((Object.keys(HOOK) as Spot[]).map(async k => { const n = this.want.load[k], real = this.want.real, is = (b: Bar) => b.load === n && b.real === real; if (is(this.bars[k])) return; const g = await this.cut('ironBar', { load: n, real }); if (g && this.want.load[k] === n && this.want.real === real && !is(this.bars[k])) { this.bars[k].dress(g, this.paint, n, now); this.bars[k].real = real; } })); }
  /** What a script says about it. */
  async say(o: Options, now = false): Promise<void> {
    const w = this.want, was = w.lift, at = w.at; for (const k of Object.keys(HOOK) as Spot[]) if (o[k] !== undefined) w.load[k] = Number(o[k]);
    if (o.real !== undefined) w.real = !!o.real; if (o.lift !== undefined) w.lift = String(o.lift) as Which | ''; if (o.left !== undefined) w.left = Number(o.left); if (o.at !== undefined) w.at = String(o.at) as At;
    if (w.lift !== was) this.p = this.k = 0; if (w.lift !== was || w.at !== at) { this.s = 0; this.hand = false; this.fell = 0; this.v = 0; this.missed = w.at === 'down' && w.left < 0; this.fromK = now && w.at === 'down' ? 1 : this.k; } if (now) this.s = 99; await this.load(now);
  }
  /** Worked by hand, as far as the place where it stops. */
  drive(k: number, push: number) { this.hand = true; this.fromK = k; this.push = push; }

  update(dt: number, seen: boolean, still: boolean) {
    const w = this.want, l = w.lift; if (this.hand && w.at === 'low' && l) this.s += dt * 3; this.s += dt; const s = still ? 99 : this.s; let sag = 0, x = 0, y = 0; this.bow.set(0, 0, 0); this.grip = 0; this.strain = 0;
    for (const b of Object.values(this.bars)) b.hook.visible = seen; const b = this.bar;
    if (b && l) {
      const down = UNDER[l], back = BACK[l]; let over = 0;
      if (w.at === 'low') { const a = l === 'dead' ? down : down * .6; this.p = Math.max(this.p, clamp(s / a, 0, 1)); this.k = l === 'dead' ? 0 : 1 - smooth(clamp((s - a) / (down - a), 0, 1)); if (this.hand && s >= down) this.k = this.fromK; if (!this.hand) this.push = l === 'dead' ? 0 : 1; }
      else if (w.at === 'go') { const pre = Math.max(0, STICK - .02 - this.fromK) / .62; this.p = 1; this.k = s < pre ? this.fromK + .62 * s : climb(w.left, s - pre); this.push = 1; }
      else if (w.at === 'down') { this.push = 0; over = clamp(s / (this.missed ? back + .5 : back), 0, 1); this.k = this.missed ? Math.max(0, this.fromK - s * 4) : Math.min(1, this.fromK + s * 2.5); this.p = l === 'dead' ? this.missed ? 1 - part(s, .5, 1.5) : 0 : this.missed ? 1 : 1 - over; }
      else this.p = this.k = 0;
      const p = this.p, k = this.k, held = w.at === 'low' && p > .55 || w.at === 'go'; this.strain = held ? this.hand ? this.push * (.35 + k) : w.at === 'go' && s < takes(w.left) ? .9 - Math.min(.5, Math.max(0, w.left) * .045) : l === 'dead' ? 0 : .3 : 0;
      if (l === 'dead') {
        // Down to it. Then the bar bends, and then there's daylight under the plates.
        const low = smooth(p) * (1 - smooth(k)), top = .55; this.bow.set(-.27 * low, -.68 * low, 0); sag = b.most * (k > 0 ? 1 : smooth(clamp(this.push * 1.6, 0, 1))); x = -.06 * k; y = top * k; if (w.at !== 'down' && p > .35) this.grip = .29;
        if (w.at === 'down' && !this.missed) { this.v += G * dt; this.fell -= this.v * dt; const h = top * this.fromK; if (s > 90) this.fell = -h; if (this.fell < -h) { this.fell = -h; this.v = this.v > .5 ? this.v * -.24 : 0; } y = h + this.fell; x = -.06; sag = 0; this.bow.set(0, -.09 * bump(clamp((s - .2) / 1.6, 0, 1)), 0); }
        y += Math.max(0, b.sag);
      } else if (l === 'squat') {
        // Under it, stand up with it, a step back, and down. You never see it again until it's over.
        const off = .55, duck = p < .3 ? smooth(p / .3) : 1 - part(p, .3, off), on = Math.max(0, p - off) / (1 - off); this.bow.set(.62 * bump(p) + .12 * (1 - k) * smooth(p), -.46 * duck - .6 * (1 - k), 0); if (p > off) { x = .62 * (bump(p) - bump(off)) + .1 * (1 - k); y = .05 * part(p, off, off + .1) - .6 * (1 - k); sag = b.most * smooth(clamp(on * 4, 0, 1)); }
        if (w.at === 'low' && p > .02 && p < .2) this.grip = .42;
        if (this.missed) { const u = smooth(over), x0 = -.41, y0 = -.55; x = x0 * (1 - u); y = y0 * (1 - u) + 1.9 * u * (1 - u); sag = b.most * (1 - part(over, .8, 1)); this.bow.set(.12 * (1 - part(s, 2.2, 3.4)), -.6 * (1 - part(s, 2.2, 3.4)), 0); if (s > 3.4) this.p = 0; }
      } else {
        // Up off the posts, out over you, and down until it's all there is.
        const out = part(p, .3, 1), lift = part(p, 0, .5); x = .36 * out + .1 * (1 - k) * out; y = .16 * lift - .44 * (1 - k); sag = b.most * smooth(clamp(p * 4, 0, 1)); if (this.missed) { x *= 1 - smooth(over); y = y * (1 - smooth(over)) + .3 * bump(over); } if (p > .04 && (w.at !== 'down' || over < .9)) this.grip = .43;
      }
      if (this.strain > .5 && !still && held) y += Math.sin(this.s * 41) * .0022 * this.strain;
      b.body.position.set(0, y, -x);
    }
    for (const c of Object.values(this.bars)) { if (c !== b) { const q = c.body.position; q.multiplyScalar(still ? 0 : 1 - ease(7, dt)); } c.bend(c === b ? sag : 0, dt, still); }
    if (still) this.bow.set(0, 0, 0);
  }
}
