// The part of a person that is never quite still: breath, weight, where they
// are looking, what their face is doing about it, and the little things hands
// do when nobody has asked them for anything.
import { B } from './bones.ts';
import { BODY, body, has } from './data.ts';
import { BROW, FROWN, JAW, LEVEL, LID, LIP, NF, NOD, PITCH, BEND, SMILE, SQUINT, TILT, TURN, TWIST, UPL, UPR, WIDE, WORRY, YAW } from './parts.ts';
import type { Puppet } from './puppet.ts';
import { AWAY, BLINKS, BREATH, DEEP, DOWN, FACE, FIDGETS, HANDS, HEAD, Heart, SHIFTS, SLOW } from './feel.ts';
import { SHUT, utter, VOWEL_SHAPES, type Talk } from './speech.ts';
import { chase, clamp, glide, hump, luck, mix, qback, qmix, qmul, qput, qturn, ramp, wrapPi, type Arr } from './rig.ts';

const RAD = Math.PI / 180, T = new Float64Array(24);
const IDLES = ['i.nose', 'i.neck', 'i.cuff', 'i.look', 'i.stretch', 'i.brush', 'i.chin', 'i.hair', 'i.pocket', 'i.roll', 'i.sigh', 'i.heel', 'i.nails', 'i.ear'];

/** Whoever is shutting their eyes, and for how long yet. Nobody blinks in the very moment somebody beside them does. */
let winking: Mind | null = null, wink = 0;

export class Mind {
  readonly heart = new Heart();
  private p: Puppet; private n = 0;
  /** Which foot the weight is on: 1 left, -1 right. */ weight = 0; private ws = new Float64Array(2); private wt = 0; private wNext = 1;
  /** -1 empty .. 1 full. puff is how out of breath they are. */ breath = 0; private bT = 0; puff = 0;
  /** What idle hands are doing, see stances.ts, and how much. */ rest = 0; restW = 0; private restNext = 6; private restTo = 0;
  asleep = 0;
  // ---- eyes and head: angle and speed for each
  private g = new Float64Array(12); private side = 0; private woke = true; private seen = new Float64Array(3); private wander = new Float64Array(3); private wNextLook = 0.5; private jitter = new Float64Array(3); private work = 1; private workNext = 0; private want = 0;
  private blinkAt = 1.5; private blinkT = 9; private idleAt = 5; private bag: number[] = [];
  // ---- talking
  private sT = 0; private sLen = 0; private sE = 0; private syl = new Float64Array(6); private phrase = 0; private say = new Float64Array(6); private bob = new Float64Array(4); private emph = 0; private lifted = 0;
  /** Gestures add to this each frame. */ readonly E = new Float64Array(NF); readonly F = new Float64Array(NF * 2);
  /** The line being said, how far along in it they are, and when they look away to find the words: until, from, to. */ private talk: Talk | null = null; private ti = 0; private tn = 0; private think = new Float64Array(3); private tone = new Float64Array(6); private wind = 0; private air = 0; private headT = 9; private headKind = 0; private headK = 0;
  /** Looking away from somebody: to one side, up or down, and whether; and when that changes. */ private av = new Float64Array(3); private avT = 3; private lids = 1;
  constructor(p: Puppet) { this.p = p; this.wake(); }
  private roll(): number { return luck(this.p.seed ^ 0x5bd1, this.n++); }
  private between(a: number, b: number) { return a + (b - a) * this.roll(); }
  whim() { return this.roll(); }
  get talking() { return this.sT < this.sLen; } get left() { return Math.max(0, this.sLen - this.sT); } get energy() { return this.sE; }
  /** How hard the last syllable was leant on. */ get stress() { return this.emph; }
  /** How drawn up they are, 0..1. */ get tight() { const w = this.heart.w; return clamp(w[1] * 0.55 + w[3] * 0.45 + w[5] * 0.35 + 0.3 * Math.max(0, this.p.mood.wary), 0, 1); }
  /** Over a shoulder, once. */ glance() { if (this.glanced > 0) return; this.glanced = 2.4; this.wander[0] = (this.roll() < 0.5 ? -1 : 1) * this.between(0.7, 1.25); this.wander[1] = this.between(-0.06, 0.12); this.wNextLook = this.between(1.1, 1.7); }
  private glanced = 0; private line = 0;
  /** Along the lines of a page. */ scan(t: number) { const x = (t * 0.62) % 1; this.line = x < 0.88 ? -0.055 + 0.11 * x / 0.88 : 0.055 - 0.11 * (x - 0.88) / 0.12; this.reading = 2; }
  private reading = 0;
  /** Where has it gone? */ search(t: number) { const n = Math.floor(t / 1.15); this.wander[0] = (luck(this.p.seed, 900 + n) - 0.5) * 1.7; this.wander[1] = 0.45 + 0.35 * luck(this.p.seed, 950 + n); this.wNextLook = 1; }
  /** Eyes up from the work for this long: somebody is being spoken to. */ heed(seconds: number) { this.work = 0; this.workNext = seconds; }
  /** No fidgets while this goes on. */ quietly() { this.idleAt = Math.max(this.idleAt, 3); }

  /** Everything at once where it should be: after a cut. */
  wake() { this.woke = true; this.g.fill(0); this.ws.fill(0); this.weight = this.wt = (luck(this.p.seed, 4) - 0.5) * 1.6; this.ws[0] = this.weight; this.restW = 0; this.rest = 0; this.restNext = this.between(3, 12); this.sLen = 0; this.sT = 0; this.asleep = 0; this.idleAt = this.between(4, 14); this.wNextLook = 0; this.blinkAt = this.between(0.4, 4); this.blinkT = 9; this.bT = this.roll(); this.talk = null; this.air = 0; this.tone.fill(0); this.headT = 9; this.av[2] = 0; this.avT = this.between(1.8, 4.5); this.moved(true); }
  /** The mood is another one. After a cut the body has been in it for a while. */
  moved(cut: boolean) { const h = this.heart; h.aim(this.p.mood); if (!cut) { this.restNext = Math.min(this.restNext, this.between(0.5, 1.6)); return; } h.tick(0, true); if (h.most > 0.35) { this.rest = this.restTo = this.choose(); this.restW = 1; } }
  settle() { this.wNext = this.between(0.6, 2.4); this.idleAt = this.between(3, 9); this.restNext = this.between(1.5, 7); this.wNextLook = 0.2; }
  /** The root has turned by this much the other way under a head that is minding its own business. */
  spun(d: number) { this.g[0] = wrapPi(this.g[0] + d); }
  /** Same person, new skin. Even a blink or half a word carries on. */
  inhabit(p: Puppet): Mind { this.p = p; return this; }
  speak(seconds: number, energy: number, text?: string) {
    this.talk = text && seconds > 0.15 ? utter(text, seconds, 1 + 0.10 * this.p.me.old + 0.12 * this.heart.w[0] + 0.12 * this.heart.w[4] - 0.08 * this.heart.w[1], energy) : null; this.ti = this.tn = 0; const q = this.talk, h = this.think; h.fill(-1);
    if (q) { // They look away to find the words, and come back to finish.
      const S = q.end, far = this.heart.pace(AWAY); if (q.words > 4 && S > 1.5 && this.roll() < 0.72 * Math.min(1.3, far + 0.25)) h[0] = Math.min(S * 0.42, this.between(0.45, 1.15) * Math.min(1.8, 0.7 + 0.3 * far)); const mid = q.stops.filter(x => x.len > 0 && x.at > S * 0.3 && x.at < S - 1.2); if (mid.length && this.roll() < 0.75 * Math.min(1.3, far + 0.2)) { const m = mid[Math.floor(this.roll() * mid.length)]; h[1] = m.at - 0.12; h[2] = Math.min(S - 0.8, m.at + this.between(0.45, 1.05)); } if (h[0] > 0 || h[1] > 0) this.aside(); }
    this.sT = 0; this.sLen = Math.max(0, seconds); this.sE = clamp(energy, 0, 1); this.syl.fill(0); this.syl[0] = 0.14; this.syl[1] = 0.14; this.syl[3] = this.syl[4] = -1; this.phrase = 4 + Math.floor(this.roll() * 5); }
  /** Slow noise of this person's own. */
  drift(i: number) { const t = this.p.clock, a = luck(this.p.seed, 300 + i) * 6.28, b = luck(this.p.seed, 310 + i) * 6.28; return Math.sin(t * 0.71 + a) * 0.6 + Math.sin(t * 1.37 + b) * 0.4; }

  tick(dt: number) {
    const p = this.p, me = p.me, m = p.mood, still = p.mode === 0, idle = p.actName === 'idle'; this.E.fill(0);
    // Breath.
    const hard = p.mode === 2 && !p.spinning ? (p.gait === 'run' ? 1 : p.gait === 'hurry' ? 0.4 : 0) : 0; this.puff += (Math.max(hard, 0) - this.puff) * (1 - Math.exp(-dt / (hard > this.puff ? 5 : 13))); const pant = Math.max(this.puff, p.actName === 'breathless' ? 0.85 : 0);
    const heart = this.heart; heart.tick(dt); if (winking === this) { if ((wink -= dt) <= 0) winking = null; } else if (winking) { /* somebody who has stopped living does not hold up anybody else */ const c = winking.p.clock; if (c === this.saw) winking = null; else this.saw = c; }
    this.bT += dt * mix((0.235 + 0.09 * me.kid) * heart.pace(BREATH), 0.78, pant) * (1 - 0.35 * this.asleep); if (this.bT > 1) this.bT -= Math.floor(this.bT); const q = this.bT; this.breath = q < 0.4 ? -Math.cos(q / 0.4 * Math.PI) : Math.cos((q - 0.4) / 0.6 * Math.PI); /* grief catches on the way in */ if (heart.w[4] > 0.4 && q < 0.42) this.breath -= 0.55 * heart.w[4] * Math.abs(Math.sin(q / 0.42 * Math.PI * 3)) * (0.5 + 0.5 * Math.sin(p.clock * 0.37)); if (this.air > 0) this.breath = mix(this.breath, this.wind, this.air);
    this.asleep = clamp(this.asleep + (p.actName === 'sleep' ? dt / 1.4 : -dt / 0.8), 0, 1);
    // Weight goes from one leg to the other, and stays a while.
    this.wNext -= dt; if (this.wNext <= 0) { this.wt = still ? (this.wt > 0 ? -1 : 1) * this.between(0.35, 1) * (1 - 0.45 * me.old) * clamp(1 + heart.bearing(7), 0.3, 1.35) : 0; this.wNext = this.between(4, 10) * (1 - 0.45 * me.kid) * (1 + 0.3 * me.temper.patience) / Math.max(0.4, heart.pace(SHIFTS)); } this.weight = chase(this.ws, 0, still ? this.wt : 0, 2.6, dt);
    // Hands at rest find somewhere to be.
    const free = still && idle && !this.talking && !p.held[0] && !p.held[1] && !p.go[0].on && !p.go[1].on; this.restNext -= dt; if (this.restNext <= 0) { this.restTo = this.choose(); this.restNext = this.between(9, 24); if (p.pose === 'sit' || p.pose === 'perch') { this.rest = this.restTo; p.soften(4.2); } }
    if (p.pose === 'sit' || p.pose === 'perch') this.restW = 1; else { if (!free || this.restTo !== this.rest) { this.restW = Math.max(0, this.restW - dt / (free ? 0.9 : 0.45)); if (this.restW <= 0) this.rest = this.restTo; } else if (this.rest) this.restW = Math.min(1, this.restW + dt / 1.1); }
    this.idleAt -= dt * (still ? 1 : 0); if (this.idleAt <= 0) { this.idleAt = this.between(7, 17) * (1 - 0.3 * me.kid) / Math.sqrt(Math.max(0.5, heart.pace(SHIFTS))); if (free && p.pose !== 'lie' && p.pose !== 'drive' && p.pose !== 'helm') { const f = heart.pick(this.roll()), own = f >= 0 && this.roll() < 0.85 ? FIDGETS[f] : null; if (own) { p.do(own[Math.floor(this.roll() * own.length)], {}); this.idleAt *= 0.75; } else { if (!this.bag.length) { for (let i = 0; i < IDLES.length; i++) this.bag.push(i); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.roll() * (i + 1)), x = this.bag[i]; this.bag[i] = this.bag[j]; this.bag[j] = x; } } p.do(IDLES[this.bag.pop()!], {}); } } }
    this.glanced -= dt; this.headT += dt; if (this.reading > 0) this.reading--; else this.line = 0; this.blinkT += dt; this.blinkAt -= dt; if (this.blinkAt <= 0 && this.blink()) { const u = this.roll(); this.blinkAt = u < 0.10 ? 0.36 : (1.5 + 5 * u * u + 1.2 * this.roll()) / (Math.max(0.3, heart.pace(BLINKS)) * (this.talking ? 1.3 : 1)); this.lids = heart.pace(SLOW); }
    if (this.talk) this.recite(dt); else this.chatter(dt); this.air = clamp(this.air + (this.talk && this.sT < this.talk.end ? dt / 0.12 : -dt / 0.9), 0, 1);
  }
  /** Shut the eyes for a moment, unless somebody else is doing it just now. */
  private saw = -1;
  private blink(): boolean { if (this.asleep > 0.3) return true; if (winking && winking !== this && wink > 0) { this.blinkAt = this.between(0.12, 0.35); wink -= 0.02; return false; } winking = this; wink = 0.17; this.blinkT = 0; return true; }
  /** Somewhere that is not the other person's face. */
  private aside() { const h = this.heart, own = luck(this.p.seed, 41), down = h.pace(DOWN), up = this.roll() < 0.30 + 0.45 * own && down < 0.12; this.av[0] = (this.roll() < 0.35 + 0.3 * luck(this.p.seed, 42) ? -1 : 1) * this.between(0.20, 0.44); this.av[1] = up ? -this.between(0.08, 0.22) : this.between(0.05, 0.18) + down; }
  /** Each person has their own few ways of standing about. */
  private choose(): number {
    const p = this.p, t = p.me.temper, r = this.roll(); const h = this.heart, sad = h.w[1] + h.w[4] + h.w[5]; if (p.pose === 'sit' || p.pose === 'perch') return sad > 0.35 && r < 0.85 ? 1 : h.w[3] > 0.4 ? 2 : Math.floor(r * 2.99); if (p.me.kid > 0.5 && h.most < 0.35) return r < 0.8 ? 0 : 2;
    const w = [2.4, 0.9 + 0.5 * t.caution, 0.55 + 0.5 * t.pride + 0.5 * p.me.old, 1 - 0.4 * p.me.fem - 0.8 * p.me.old, 0.8 - 0.5 * p.me.old, 0.35 + 0.5 * t.caution, 0.4 + 0.3 * t.pride, 0, 0]; if (h.most > 0.15) { const k = Math.min(1, h.most * 1.4); for (let i = 0; i < w.length; i++) { let x = 0; for (let f = 0; f < 7; f++) x += h.w[f] * HANDS[f][i]; w[i] = Math.max(0, w[i]) * (1 - k) + 3 * k * x; } } let s = 0; for (const x of w) s += Math.max(0, x); let a = r * s; for (let i = 0; i < w.length; i++) { a -= Math.max(0, w[i]); if (a <= 0) return i; } return 0;
  }

  /** Breath, talk and looking round, as far as the back is concerned. */
  body(C: Arr) {
    const p = this.p, k = (1 + 3.2 * Math.max(this.puff, p.actName === 'breathless' ? 0.9 : 0)) * mix(this.heart.pace(DEEP), 1.5, this.air), b = this.breath; C[UPL] += 0.016 * b * k; C[UPR] += 0.016 * b * k; C[BEND] -= 0.007 * b * k; C[PITCH] += 0.003 * b * k; if (C[LEVEL] > 0.5) { C[TWIST] += this.g[8]; C[BEND] += this.g[10]; }
    const live = p.mode === 0 ? 1 : 0.3; C[TWIST] += 0.012 * this.drift(4) * live; C[BEND] += 0.006 * this.drift(5) * live;
    C[NOD] += this.bob[0]; C[BEND] += this.bob[0] * 0.18; C[TILT] += this.bob[2]; const ht = this.headT; if (ht < 1.6) { const e = this.headK * Math.exp(-1.7 * ht); if (this.headKind === 1) C[TURN] += 0.17 * e * Math.sin(ht * 10.4) * (this.side || 1); else C[NOD] += 0.13 * e * (0.5 - 0.5 * Math.cos(ht * 11.6)); } if (this.heart.w[6] > 0.35 && !this.talking) { /* a laugh that stays in the chest */ const c = p.clock * 0.21 + luck(p.seed, 43), f = c - Math.floor(c); if (f < 0.16) { const x = Math.sin(f * 176) * Math.sin(Math.PI * f / 0.16) * this.heart.w[6]; C[UPL] += 0.026 * x; C[UPR] += 0.026 * x; C[BEND] += 0.010 * x; } } if (this.talking) { const e = this.sE; C[TURN] += 0.05 * e * this.drift(7); C[TILT] += 0.04 * e * this.drift(8); }
  }

  /** Eyes first, then the head, then the shoulders. */
  head(dt: number) {
    const p = this.p, rig = p.rig, { P, Q } = rig, C = p.C, g = this.g, c = B.chest * 4, n = B.neck * 3, J = rig.J, level = C[LEVEL], me = p.me, m = p.mood;
    qput(Q, c, 0, p.eye[1] - J[n + 1], p.eye[2] * 0.4, T, 0); const ex = P[n] + T[0] * (1 - level) , ey = P[n + 1] + mix(T[1], p.eye[1] - J[n + 1], level), ez = P[n + 2] + T[2] * (1 - level) + 0.05 * p.u * level;
    const cy = Math.atan2(2 * (Q[c] * Q[c + 2] + Q[c + 3] * Q[c + 1]), 1 - 2 * (Q[c] * Q[c] + Q[c + 1] * Q[c + 1])), cp = Math.asin(clamp(2 * (Q[c + 3] * Q[c] - Q[c + 1] * Q[c + 2]), -1, 1)), cr = Math.atan2(2 * (Q[c] * Q[c + 1] + Q[c + 3] * Q[c + 2]), 1 - 2 * (Q[c] * Q[c] + Q[c + 2] * Q[c + 2]));
    // What to look at: the work in hand, then whoever they were told to look at, then the way ahead, then anything.
    const act = p.act, busy = p.actName !== 'idle' && (act.look ?? 0) > 0 && p.env > 0.02;
    this.workNext -= dt;
    if (this.workNext <= 0) {
      this.work = this.roll() < (act.look ?? 0) ? 1 : 0;
      this.workNext = this.work ? this.between(2.2, 6) : this.between(.9, 2.2);
    }
    // Dell checks the wood as he lands the first tap. His fingers can
    // keep going while he looks back across the Cut.
    const first = p.at.on && (!p.actLoop || (p.taps?.length && p.look.on));
    const once = first ? p.actT < (act.hit ?? .7) + .2 : this.work;
    let yaw: number, pitch: number, know = true, tx: number, ty: number, tz: number, w = 7.2 - 2.2 * me.old + 1.2 * me.kid + 1.2 * Math.max(0, m.wary);
    if (busy && once) { if (p.at.on) { tx = p.at.p[0]; ty = p.at.p[1]; tz = p.at.p[2]; } else { const h = act.twoHands ? 0.5 : p.h ? 0 : 1, a = (p.mitts[0].at + 6) * 3, b = (p.mitts[1].at + 6) * 3; tx = P[a] * h + P[b] * (1 - h); ty = P[a + 1] * h + P[b + 1] * (1 - h); tz = P[a + 2] * h + P[b + 2] * (1 - h) + 0.08; } }
    else if (p.look.on) { tx = p.look.p[0]; ty = p.look.p[1]; tz = p.look.p[2]; } else { know = false; tx = ty = tz = 0; }
    w *= this.heart.pace(HEAD); this.avert(dt, know && !(busy && once)); const av = this.av, away = av[2], down = know ? 0 : this.heart.pace(DOWN);
    if (know) { const x = tx - ex, y = ty - ey, z = tz - ez, far = Math.sqrt(x * x + y * y + z * z); if (Math.abs(tx - this.seen[0]) + Math.abs(ty - this.seen[1]) + Math.abs(tz - this.seen[2]) > 0.6) { if (this.blinkT > 0.6) this.blink(); av[2] = 0; this.avT = this.between(2.2, 4.8) / clamp(this.heart.pace(AWAY), 0.35, 2.2); } this.seen[0] = tx; this.seen[1] = ty; this.seen[2] = tz; this.wNextLook -= dt; if (this.wNextLook <= 0) { this.wNextLook = this.between(0.5, 2.1); const near = clamp(0.05 / Math.max(0.3, far), 0, 0.09); this.jitter[0] = (this.roll() - 0.5) * near * 1.5; this.jitter[1] = (this.roll() - 0.35) * near * 1.6; } if (level > 0.5) { yaw = Math.atan2(x, z); pitch = -Math.atan2(y, Math.sqrt(x * x + z * z)); } else { qback(Q, c, x, y, z, T, 0); yaw = Math.atan2(T[0], T[2]); pitch = -Math.atan2(T[1], Math.sqrt(T[0] * T[0] + T[2] * T[2])); } }
    else {
      this.wNextLook -= dt; const go = p.mode === 2; if (this.wNextLook <= 0) { const u = this.roll(), v = this.roll(), wide = go ? 0.16 : u < 0.2 ? 1 : 0.42; this.wander[0] = (v - 0.5) * 2 * wide * (1 + 0.25 * me.temper.curiosity); this.wander[1] = (go ? 0.10 : 0.05) + 0.12 * this.roll() - (this.roll() < 0.12 ? 0.25 : 0); this.wNextLook = this.between(1, 4.2) * (1 - 0.35 * me.kid) / Math.max(0.6, Math.sqrt(this.heart.pace(SHIFTS))); this.jitter[0] = this.jitter[1] = 0; }
      yaw = (level > 0.5 ? (go ? clamp(p.st.lead * 0.95, -0.9, 0.9) : p.C[YAW] * 0.5) : 0) + this.wander[0]; pitch = this.wander[1] + down; if (p.pose === 'drive' || p.pose === 'helm') { yaw *= 0.45; pitch *= 0.5; } if (p.pose === 'lie') { pitch *= 0.3; yaw *= 0.5; } w *= 0.75;
    }
    /* the eyes go all the way, the head a third of it */ const ay = av[0] * away, ap = av[1] * away; yaw += ay * 0.32; pitch += ap * 0.32;
    if (this.asleep > 0) { yaw *= 1 - this.asleep; pitch = mix(pitch, p.pose === 'lie' ? 0 : 0.62, this.asleep); w = mix(w, 1.6, this.asleep); }
    const from = level > 0.5 ? cy : 0; let d = wrapPi(yaw - from); if (Math.abs(d) > 2.95 && this.side && Math.sign(d) !== this.side) d += this.side * Math.PI * 2; this.side = Math.sign(d) || 1; const over = Math.abs(d) > 1.7 ? 1.15 : 0, h = over ? this.side * over : clamp(d - 0.26 * Math.tanh(d * 2.6), -1.18, 1.18), hp = clamp(pitch - 0.16 * Math.tanh(pitch * 3.6), -0.75, 0.85);
    if (this.woke) { g[0] = from + h; g[2] = hp; g[1] = g[3] = 0; } chase(g, 0, from + h, w, dt); chase(g, 2, hp, w * 0.95, dt);
    const D = wrapPi(yaw - C[YAW]), seat = p.pose === 'sit' || p.pose === 'perch' ? 0.34 * ramp(1.0, 1.7, Math.abs(D)) : 0, turnBack = p.pose === 'lie' || this.asleep > 0 ? 0 : p.mode === 2 ? 0.15 : p.pose === 'drive' || p.pose === 'helm' ? 0.35 : 1; const back = know ? turnBack * (0.46 * Math.tanh(Math.max(0, Math.abs(D) - 0.38) / 0.95) + /* in a chair the feet stay where they are, so the back does more of it */ seat) * Math.sign(D) : 0; chase(g, 8, back, 3.6, dt); chase(g, 10, know && p.mode === 0 ? turnBack * 0.16 * Math.max(0, pitch - 0.35) : 0, 3.2, dt); if (this.woke) { g[8] = back; g[9] = 0; }
    // The head itself: kept level, with a little of whatever the back is doing.
    const hy = g[0] + C[TURN], hx = g[2] + C[NOD], hr = C[TILT]; let hh = hy, hq = hx, ho = hr; if (level > 0.5) { hh = cy + clamp(wrapPi(hy - cy), -1.25, 1.25); hq = clamp(hx + cp * 0.16, cp - 1.0, cp + 0.82); ho = clamp(hr + cr * 0.22, cr - 0.6, cr + 0.6); qturn(T, 8, hh, hq, ho); } else { qturn(T, 0, hy, hx, hr); qmul(T, 8, Q, c, T, 0); }
    if (level > 0.02 && level < 0.98 && level > 0.5) { qturn(T, 0, wrapPi(hy - cy), hx, hr); qmul(T, 4, Q, c, T, 0); qmix(T, 8, T, 4, T, 8, level); } rig.skull(T, 8);
    // The eyes have already arrived. Over their own shoulder nobody strains them into the corners: they look roughly that way.
    const side = over ? 0.36 : 0.52, ey0 = clamp(wrapPi(yaw + ay * 0.68 + this.jitter[0] - this.line - hh), -side, side) * (1 - this.asleep), ep0 = clamp(pitch + ap * 0.68 + this.jitter[1] - hq, -0.42, 0.52) * (1 - this.asleep) + 0.25 * this.asleep; if (this.woke) { g[4] = ey0; g[6] = ep0; g[5] = g[7] = 0; } if (Math.abs(ey0 - g[4]) > 0.38 && this.blinkT > 1) this.blink(); chase(g, 4, ey0, 62, dt); chase(g, 6, ep0, 62, dt); this.woke = false; this.want = d;
  }

  /** Nobody looks into a face for longer than a few seconds at a time. While they talk it goes with the words, otherwise by itself. */
  private avert(dt: number, watching: boolean): void {
    const a = this.av, h = this.think, far = this.heart.pace(AWAY), was = a[2]; if (!watching || this.asleep > 0) { a[2] = 0; this.avT = Math.max(this.avT, 1.5); return; } this.avT -= dt;
    if (this.talk && this.sT < this.talk.end) { const t = this.sT, on = t < h[0] || t > h[1] && t < h[2]; if (on && !was) this.aside(); a[2] = on ? 1 : 0; this.avT = this.between(1.6, 4); }
    else if (this.avT <= 0) { if (was) { a[2] = 0; this.avT = this.between(2.2, 5.2) / clamp(far, 0.3, 2.8); } else { this.aside(); a[2] = 1; this.avT = this.between(0.4, 1.15) * clamp(0.6 + 0.5 * far, 0.5, 2.4); } }
    if (a[2] !== was && this.blinkT > 0.5 && this.roll() < 0.6) this.blink();
  }
  /** Reading along in a line that was worked out beforehand. */
  private recite(dt: number): void {
    const q = this.talk!, loud = 0.70 + 0.55 * this.sE, { sound, say, bob } = this, t = this.sT += dt, a = t + 0.045; let i = this.ti; while (i + 1 < q.n && a >= q.at[i + 1]) { i++; const s = q.stress[i]; if (s > 0.9 || s > 0.6 && this.roll() < 0.4) this.emph = s * this.between(0.6, 1) * (0.4 + 0.65 * this.sE); } this.ti = i;
    while (this.tn < q.nods.length && t >= q.nods[this.tn].at - 0.06) { const n = q.nods[this.tn++]; if (this.headT > 0.9 || n.k > 0.8) { this.headT = 0; this.headKind = n.kind; this.headK = n.k * (0.7 + 0.5 * this.sE); } }
    const on = q.n > 0 && a >= q.at[0] && t < q.end, u = on ? clamp((a - q.at[i]) / Math.max(0.02, q.len[i]), 0, 1) : 1, shape = on ? q.shape[i] : -1, shut = shape === SHUT, rest = on && shape < 0 && q.jaw[i] === 0, inn = t < q.lead || rest && q.len[i] > 0.15, sip = t < q.lead && q.lead > 0.15 ? 0.30 * hump(-0.02, q.lead * 1.3, t) : rest && q.len[i] > 0.24 ? 0.20 * hump(0, 1.2, u) : 0;
    for (let k = 0; k < SOUNDS; k++) chase(sound, k * 2, k === shape ? q.firm[i] * (k < VOWEL_SHAPES ? Math.min(1.12, loud) : 1) : 0, shut ? 50 : k === shape ? 38 : 27, dt);
    chase(say, 0, on ? q.jaw[i] * loud : 0, shut ? 50 : 32, dt); chase(say, 2, sip, 16, dt); this.wind += ((inn ? 1 : -0.8) - this.wind) * (1 - Math.exp(-dt * (inn ? 10 : 0.6)));
    // A question lifts the brows where it ends, a shout from the start.
    let ask = 0; for (const x of q.stops) if (x.kind === 3 && t > x.at - 0.75 && t < x.at + Math.max(0.3, x.len) + 0.35) ask = 1; const live = t < q.end + 0.7 ? 1 : 0; for (let k = 0; k < 4; k++) this.tone[k] += (q.tone[k] * live - this.tone[k]) * (1 - Math.exp(-dt * 3.2)); this.tone[4] += (ask - this.tone[4]) * (1 - Math.exp(-dt * 8)); this.tone[5] += ((q.shouts ? live : 0) - this.tone[5]) * (1 - Math.exp(-dt * 6));
    this.emph *= Math.exp(-dt * 7.5); chase(bob, 0, this.emph * 0.095, 11, dt); chase(bob, 2, this.tone[4] * 0.05 * (this.side || 1), 5, dt); if (t > q.end + 1.6 && t >= this.sLen) { this.talk = null; }
  }
  /** Syllables, in phrases, with a breath between. A mouth is never a metronome. Every syllable is a consonant that shapes the lips and a vowel that opens them. */
  private chatter(dt: number) {
    const { syl, say, bob, sound } = this; let jaw = 0, vowel = -1, start = -1, a = 0, b = 0; if (this.talking) {
      this.sT += dt; syl[0] -= dt; let guard = 0; while (syl[0] <= 0 && guard++ < 6) {
        this.phrase--; if (this.phrase < 0) { const long = this.between(0.2, 0.46); syl[0] += long; syl[1] = long; syl[2] = 0; syl[3] = syl[4] = -1; this.phrase = 4 + Math.floor(this.roll() * 8); break; }
        const strong = this.roll() < 0.27, len = this.between(0.115, 0.2) * (strong ? 1.35 : 1) * (1.12 - 0.2 * this.sE); syl[0] += len; syl[1] = len; syl[2] = (strong ? this.between(0.7, 1) : this.between(0.3, 0.66)) * (0.5 + 0.6 * this.sE); syl[3] = pick(VOWELS, this.roll()); syl[4] = VOWELS.length + pick(CONSONANTS, this.roll()); if (strong) { this.emph = this.between(0.45, 1) * (0.5 + 0.7 * this.sE); if (this.roll() < 0.4) this.lifted = 1; }
      }
      const u = clamp(1 - syl[0] / (syl[1] || 1), 0, 1), end = ramp(this.sLen, this.sLen - 0.18, this.sT); if (syl[3] >= 0) { vowel = syl[3]; start = syl[4]; const open = Math.sin(Math.PI * Math.min(1, u * 1.12)); a = Math.pow(Math.max(0, open), 0.7) * Math.min(1, 0.35 + 0.75 * syl[2]) * end; b = clamp(1 - u / 0.42, 0, 1) * (0.55 + 0.3 * this.sE) * end; jaw = syl[2] * open * VOWELS[vowel][2] * end; }
    }
    for (let i = 0; i < SOUNDS; i++) chase(sound, i * 2, i === vowel ? a : i === start ? b : 0, 30, dt); chase(say, 0, jaw, 30, dt); this.emph *= Math.exp(-dt * 7.5); this.lifted *= Math.exp(-dt * 1.6); chase(bob, 0, this.emph * 0.105, 11, dt); chase(bob, 2, this.talking ? this.lifted * 0.05 * (this.side || 1) : 0, 5, dt);
  }
  private sound = new Float64Array(SOUNDS * 2);
  /** How far each movement of the face has gone, 0..1, in the order in which the skin has them. */ readonly face = new Float32Array(80);
  /** Blood in the cheeks, over what is always there. */ flush = 0;
  private put(name: string, k: number, most = 1) { const i = at![name]; if (i !== undefined) this.face[i] = clamp(this.face[i] + k, 0, Math.max(most, this.face[i])); }
  /** Left and right are never quite the same on anybody. */
  private pair(name: readonly [string, string], k: number, more = 0) { if (k <= 0) return; this.put(name[0], k * (1 + more)); this.put(name[1], k * (1 - more)); }

  expression(dt: number) {
    const p = this.p, rig = p.rig, { Q } = rig, E = this.E, F = this.F, m = p.mood, h = B.head, zz = this.asleep;
    // The face they have when nothing is the matter; what is the matter comes on top of it, movement by movement.
    const base = T, t0 = p.me.temper, H = this.heart; base.fill(0, 0, NF); base[JAW] = 0.05 * zz + 0.1 * Math.max(0, this.puff - 0.3) * (1 + this.breath * 0.4); base[SMILE] = 0.10 * Math.max(0, m.ease) + 0.05 * t0.warmth - 0.03 * t0.caution; base[BROW] = this.lifted * 0.7; base[FROWN] = 0.05 * t0.caution; base[LID] = this.lifted * 0.2 + 0.06 * t0.curiosity;
    for (let i = 0; i < NF; i++) chase(F, i * 2, base[i] * (1 - zz * 0.7) + E[i], i === JAW ? 20 : 9, dt); if (this.lastE) { for (let i = 0; i < NF; i++) { F[i * 2] = base[i]; F[i * 2 + 1] = 0; } this.lastE = false; }
    const jaw = clamp(F[JAW * 2], 0, 1.15), wide = clamp(F[WIDE * 2], -1, 1), smile = clamp(F[SMILE * 2], -0.8, 1.2), brow = clamp(F[BROW * 2], -1, 1.3), frown = clamp(F[FROWN * 2], -0.3, 1.2), worry = clamp(F[WORRY * 2], -0.3, 1.2), lid = clamp(F[LID * 2], -1, 1), squint = clamp(F[SQUINT * 2], 0, 1.2), lip = clamp(F[LIP * 2], 0, 1);
    // The eyes turn in the head; everything else on it is the skin's to do.
    const t = this.blinkT / this.lids, blink = t < 0.075 ? ramp(0, 0.075, t) : t < 0.11 ? 1 : 1 - glide(0.11, 0.27, t), g = this.g, shut = Math.max(blink, zz > 0.3 ? ramp(0.3, 0.8, zz) : 0);
    for (let b = B.jaw; b <= B.lipU; b++) { if (b === B.eyeL || b === B.eyeR) { qturn(T, 0, g[4] + (p.look.on ? (b === B.eyeR ? 1 : -1) * 0.012 : 0), g[6], 0); qmul(Q, b * 4, Q, h * 4, T, 0); } else rig.copy(b, h); rig.hang(b, h); }
    if (!at) { if (!has(BODY)) return; at = body().unitAt; } const W = this.face, odd = p.odd * 0.14, up = Math.max(0, smile), down = Math.max(0, -smile), live = 1 - zz, see = 1 - shut; W.fill(0);
    this.put('jawOpen', jaw * 0.6 + this.say[0] * 0.2 + this.say[2] * 0.5); this.pair(SMILE_, up * 0.6, odd); this.pair(CHEEK, up * 0.34); this.pair(FROWN_, down * 0.72 + worry * 0.1, -odd); this.put('mouthShrugLower', down * 0.24); this.pair(STRETCH, wide * 0.4); this.put('mouthPucker', -wide * 0.62); this.put('mouthFunnel', -wide * 0.2 + 0.16 * Math.max(0, this.puff - 0.3)); this.pair(LIP_, lip * 0.5);
    this.pair(OUTER, brow * 0.55 + 0.02 * live * (1 + this.drift(9)), odd * 1.4); this.put('browInnerUp', brow * 0.4 + worry * 0.72 + 0.02 * live * (1 + this.drift(10))); this.pair(BROWS, frown * 0.8 - Math.min(0, brow) * 0.35 + worry * 0.08); this.pair(SNEER, frown * 0.1 + lip * 0.2);
    this.pair(BLINK, mix(Math.max(0, -lid) * 0.55, 1, shut)); this.pair(OPEN, lid * 0.75 * see); this.pair(SQUINT_, (squint * 0.62 + up * 0.2) * see); this.pair(LOOKDOWN, g[6] / 0.5 * see); this.pair(LOOKUP, -g[6] / 0.44 * see);
    // What they are going through. A mouth that is talking has less of it.
    const busy = this.talk ? clamp(this.air * 0.8, 0, 1) : this.talking ? 0.8 : 0; for (let f = 0; f < 7; f++) { const k = H.w[f] * live; if (k < 0.02) continue; for (const [name, far, more = 0] of FACE[f]) { const lips = name === 'mouthPress' || name === 'mouthRollLower' || name === 'mouthShrugLower' || name === 'jawForward' || name === 'jawOpen' ? 1 - 0.8 * busy : name === 'mouthSmile' || name === 'mouthFrown' || name === 'mouthStretch' ? 1 - 0.35 * busy : 1, eye = name.startsWith('eye') ? see : 1, x = k * far * lips * eye; /* a feeling may take a brow further than a word does */ const top = name.startsWith('brow') ? 1.5 : 1.1; if (at[name] !== undefined) this.put(name, x, top); else { const o = more * (p.odd < 0 ? -1 : 1); this.put(name + 'Left', x * (1 + o), top); this.put(name + 'Right', x * (1 - o), top); } } }
    const w = this.tone; if (this.talk || w[0] + w[1] + w[2] + w[3] > 0.02) { const g0 = w[0] * live, s0 = w[1] * live, c0 = w[2] * live, a0 = w[3] * live; this.pair(SMILE_, 0.34 * g0, odd); this.pair(CHEEK, 0.30 * g0); this.pair(FROWN_, 0.24 * s0); this.put('browInnerUp', 0.55 * s0 + 0.50 * a0 + 0.45 * w[4] + 0.10 * w[5] + this.emph * 0.16); this.pair(OUTER, 0.10 * g0 + 0.55 * w[4] + 0.22 * w[5] + this.emph * 0.20); this.pair(BROWS, 0.55 * c0 + 0.16 * a0); this.pair(SNEER, 0.22 * c0); this.pair(OPEN, (0.22 * a0 + 0.26 * w[5] + 0.14 * w[4]) * see); if (!this.talk) for (let k = 0; k < 6; k++) w[k] *= Math.exp(-dt * 3); }
    this.flush = 0.75 * H.w[5] + 0.40 * H.w[3] + 0.18 * H.w[4];
    for (let i = 0; i < SOUNDS; i++) { const k = this.sound[i * 2]; if (k > 0.004) this.put(i < VOWELS.length ? VOWELS[i][0] : CONSONANTS[i - VOWELS.length][0], k); }
  }
  private lastE = true;
}

/** The sounds of plain speech: how often each is met, and how far the jaw drops for it. */
const VOWELS: readonly (readonly [string, number, number])[] = [['aa_02', .16, 1], ['ao_03', .12, .8], ['ey_eh_uh_04', .34, .62], ['er_05', .07, .4], ['y_iy_ih_ix_06', .21, .3], ['w_uw_07', .10, .25]];
const CONSONANTS: readonly (readonly [string, number])[] = [['l_14', .13], ['s_z_15', .14], ['sh_ch_jh_zh_16', .05], ['th_dh_17', .09], ['f_v_18', .07], ['d_t_n_19', .27], ['k_g_ng_20', .10], ['p_b_m_21', .15]];
const SOUNDS = VOWELS.length + CONSONANTS.length, both = (n: string): readonly [string, string] => [n + 'Left', n + 'Right'];
const SMILE_ = both('mouthSmile'), CHEEK = both('cheekSquint'), FROWN_ = both('mouthFrown'), PRESS = both('mouthPress'), STRETCH = both('mouthStretch'), LIP_ = both('mouthUpperUp'), OUTER = both('browOuterUp'), BROWS = both('browDown'), SNEER = both('noseSneer'), BLINK = both('eyeBlink'), OPEN = both('eyeWide'), SQUINT_ = both('eyeSquint'), LOOKDOWN = both('eyeLookDown'), LOOKUP = both('eyeLookUp');
function pick(l: readonly (readonly [string, number, number?])[], u: number): number { for (let i = 0; i < l.length; i++) { u -= l[i][1]; if (u <= 0) return i; } return l.length - 1; }
/** Which movement is which, once the data is there. */
let at: Record<string, number> | null = null;
void hump;
