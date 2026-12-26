// The part of a person that is never quite still: breath, weight, where they
// are looking, what their face is doing about it, and the little things hands
// do when nobody has asked them for anything.
import { B } from './bones.ts';
import { BROW, FROWN, JAW, LEVEL, LID, LIP, NF, NOD, PITCH, BEND, SMILE, SQUINT, TILT, TURN, TWIST, UPL, UPR, WIDE, WORRY, YAW } from './parts.ts';
import type { Puppet } from './puppet.ts';
import { chase, clamp, glide, hump, luck, mix, qback, qmix, qmul, qput, qturn, ramp, wrapPi, type Arr } from './rig.ts';

const RAD = Math.PI / 180, T = new Float64Array(24);
const IDLES = ['i.nose', 'i.neck', 'i.cuff', 'i.look', 'i.stretch', 'i.brush', 'i.chin', 'i.hair', 'i.pocket', 'i.roll', 'i.sigh', 'i.heel', 'i.nails', 'i.ear'];

export class Mind {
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
  constructor(p: Puppet) { this.p = p; this.wake(); }
  private roll(): number { return luck(this.p.seed ^ 0x5bd1, this.n++); }
  private between(a: number, b: number) { return a + (b - a) * this.roll(); }
  whim() { return this.roll(); }
  get talking() { return this.sT < this.sLen; }
  /** How hard the last syllable was leant on. */ get stress() { return this.emph; }
  /** Over a shoulder, once. */ glance() { if (this.glanced > 0) return; this.glanced = 2.4; this.wander[0] = (this.roll() < 0.5 ? -1 : 1) * this.between(0.7, 1.25); this.wander[1] = this.between(-0.06, 0.12); this.wNextLook = this.between(1.1, 1.7); }
  private glanced = 0; private line = 0;
  /** Along the lines of a page. */ scan(t: number) { const x = (t * 0.62) % 1; this.line = x < 0.88 ? -0.055 + 0.11 * x / 0.88 : 0.055 - 0.11 * (x - 0.88) / 0.12; this.reading = 2; }
  private reading = 0;
  /** Where has it gone? */ search(t: number) { const n = Math.floor(t / 1.15); this.wander[0] = (luck(this.p.seed, 900 + n) - 0.5) * 1.7; this.wander[1] = 0.45 + 0.35 * luck(this.p.seed, 950 + n); this.wNextLook = 1; }
  /** No fidgets while this goes on. */ quietly() { this.idleAt = Math.max(this.idleAt, 3); }

  /** Everything at once where it should be: after a cut. */
  wake() { this.woke = true; this.g.fill(0); this.ws.fill(0); this.weight = this.wt = (luck(this.p.seed, 4) - 0.5) * 1.6; this.ws[0] = this.weight; this.restW = 0; this.rest = 0; this.restNext = this.between(3, 12); this.sLen = 0; this.sT = 0; this.asleep = 0; this.idleAt = this.between(4, 14); this.wNextLook = 0; this.blinkAt = this.between(0.4, 4); this.blinkT = 9; this.bT = this.roll(); }
  settle() { this.wNext = this.between(0.6, 2.4); this.idleAt = this.between(3, 9); this.restNext = this.between(1.5, 7); this.wNextLook = 0.2; }
  /** The root has turned by this much the other way under a head that is minding its own business. */
  spun(d: number) { this.g[0] = wrapPi(this.g[0] + d); }
  speak(seconds: number, energy: number) { this.sT = 0; this.sLen = Math.max(0, seconds); this.sE = clamp(energy, 0, 1); this.syl.fill(0); this.syl[0] = 0.14; this.syl[1] = 0.14; this.phrase = 4 + Math.floor(this.roll() * 5); }
  /** Slow noise of this person's own. */
  drift(i: number) { const t = this.p.clock, a = luck(this.p.seed, 300 + i) * 6.28, b = luck(this.p.seed, 310 + i) * 6.28; return Math.sin(t * 0.71 + a) * 0.6 + Math.sin(t * 1.37 + b) * 0.4; }

  tick(dt: number) {
    const p = this.p, me = p.me, m = p.mood, still = p.mode === 0, idle = p.actName === 'idle'; this.E.fill(0);
    // Breath.
    const hard = p.mode === 2 && !p.spinning ? (p.gait === 'run' ? 1 : p.gait === 'hurry' ? 0.4 : 0) : 0; this.puff += (Math.max(hard, 0) - this.puff) * (1 - Math.exp(-dt / (hard > this.puff ? 5 : 13))); const pant = Math.max(this.puff, p.actName === 'breathless' ? 0.85 : 0);
    this.bT += dt * mix(0.235 + 0.09 * me.kid + 0.03 * Math.max(0, -m.ease), 0.78, pant) * (1 - 0.35 * this.asleep); if (this.bT > 1) this.bT -= Math.floor(this.bT); const q = this.bT; this.breath = q < 0.4 ? -Math.cos(q / 0.4 * Math.PI) : Math.cos((q - 0.4) / 0.6 * Math.PI) * (1 - 0) ;
    this.asleep = clamp(this.asleep + (p.actName === 'sleep' ? dt / 1.4 : -dt / 0.8), 0, 1);
    // Weight goes from one leg to the other, and stays a while.
    this.wNext -= dt; if (this.wNext <= 0) { this.wt = still ? (this.wt > 0 ? -1 : 1) * this.between(0.35, 1) * (1 - 0.45 * me.old) : 0; this.wNext = this.between(4, 10) * (1 - 0.45 * me.kid) * (1 + 0.3 * me.temper.patience); } this.weight = chase(this.ws, 0, still ? this.wt : 0, 2.6, dt);
    // Hands at rest find somewhere to be.
    const free = still && idle && !this.talking && !p.held[0] && !p.held[1] && !p.go[0].on && !p.go[1].on; this.restNext -= dt; if (this.restNext <= 0) { this.restTo = this.choose(); this.restNext = this.between(9, 24); if (p.pose === 'sit' || p.pose === 'perch') { this.rest = this.restTo; p.soften(4.2); } }
    if (p.pose === 'sit' || p.pose === 'perch') this.restW = 1; else { if (!free || this.restTo !== this.rest) { this.restW = Math.max(0, this.restW - dt / (free ? 0.9 : 0.45)); if (this.restW <= 0) this.rest = this.restTo; } else if (this.rest) this.restW = Math.min(1, this.restW + dt / 1.1); }
    this.idleAt -= dt * (still ? 1 : 0); if (this.idleAt <= 0) { this.idleAt = this.between(7, 17) * (1 - 0.3 * me.kid); if (free && p.pose !== 'lie' && p.pose !== 'drive' && p.pose !== 'helm') { if (!this.bag.length) { for (let i = 0; i < IDLES.length; i++) this.bag.push(i); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.roll() * (i + 1)), x = this.bag[i]; this.bag[i] = this.bag[j]; this.bag[j] = x; } } p.do(IDLES[this.bag.pop()!], {}); } }
    this.glanced -= dt; if (this.reading > 0) this.reading--; else this.line = 0; this.blinkT += dt; this.blinkAt -= dt; if (this.blinkAt <= 0) { this.blinkT = 0; const u = this.roll(); this.blinkAt = u < 0.12 ? 0.32 : 1.6 + 5.2 * u * u + 1.2 * this.roll(); }
    this.chatter(dt);
  }
  /** Each person has their own few ways of standing about. */
  private choose(): number {
    const p = this.p, t = p.me.temper, r = this.roll(); if (p.me.kid > 0.5) return r < 0.8 ? 0 : 2; if (p.pose === 'sit' || p.pose === 'perch') return Math.floor(r * 2.99);
    const w = [2.4, 0.9 + 0.5 * t.caution, 0.55 + 0.5 * t.pride + 0.5 * p.me.old, 1 - 0.4 * p.me.fem - 0.8 * p.me.old, 0.8 - 0.5 * p.me.old, 0.35 + 0.5 * t.caution, 0.4 + 0.3 * t.pride]; let s = 0; for (const x of w) s += Math.max(0, x); let a = r * s; for (let i = 0; i < w.length; i++) { a -= Math.max(0, w[i]); if (a <= 0) return i; } return 0;
  }

  /** Breath, talk and looking round, as far as the back is concerned. */
  body(C: Arr) {
    const p = this.p, k = 1 + 3.2 * Math.max(this.puff, p.actName === 'breathless' ? 0.9 : 0), b = this.breath; C[UPL] += 0.016 * b * k; C[UPR] += 0.016 * b * k; C[BEND] -= 0.007 * b * k; C[PITCH] += 0.003 * b * k; if (C[LEVEL] > 0.5) { C[TWIST] += this.g[8]; C[BEND] += this.g[10]; }
    const live = p.mode === 0 ? 1 : 0.3; C[TWIST] += 0.012 * this.drift(4) * live; C[BEND] += 0.006 * this.drift(5) * live;
    C[NOD] += this.bob[0]; C[BEND] += this.bob[0] * 0.18; C[TILT] += this.bob[2]; if (this.talking) { const e = this.sE; C[TURN] += 0.05 * e * this.drift(7); C[TILT] += 0.04 * e * this.drift(8); }
  }

  /** Eyes first, then the head, then the shoulders. */
  head(dt: number) {
    const p = this.p, rig = p.rig, { P, Q } = rig, C = p.C, g = this.g, c = B.chest * 4, n = B.neck * 3, J = rig.J, level = C[LEVEL], me = p.me, m = p.mood;
    qput(Q, c, 0, p.eye[1] - J[n + 1], p.eye[2] * 0.4, T, 0); const ex = P[n] + T[0] * (1 - level) , ey = P[n + 1] + mix(T[1], p.eye[1] - J[n + 1], level), ez = P[n + 2] + T[2] * (1 - level) + 0.05 * p.u * level;
    const cy = Math.atan2(2 * (Q[c] * Q[c + 2] + Q[c + 3] * Q[c + 1]), 1 - 2 * (Q[c] * Q[c] + Q[c + 1] * Q[c + 1])), cp = Math.asin(clamp(2 * (Q[c + 3] * Q[c] - Q[c + 1] * Q[c + 2]), -1, 1)), cr = Math.atan2(2 * (Q[c] * Q[c + 1] + Q[c + 3] * Q[c + 2]), 1 - 2 * (Q[c] * Q[c] + Q[c + 2] * Q[c + 2]));
    // What to look at: the work in hand, then whoever they were told to look at, then the way ahead, then anything.
    const act = p.act, busy = p.actName !== 'idle' && (act.look ?? 0) > 0 && p.env > 0.02; this.workNext -= dt; if (this.workNext <= 0) { this.work = this.roll() < (act.look ?? 0) ? 1 : 0; this.workNext = this.work ? this.between(2.2, 6) : this.between(0.9, 2.2); } const once = !p.actLoop && p.at.on ? (p.actT < (act.hit ?? 0.7) + 0.2 ? 1 : 0) : this.work; let yaw: number, pitch: number, know = true, tx: number, ty: number, tz: number, w = 7.2 - 2.2 * me.old + 1.2 * me.kid + 1.2 * Math.max(0, m.wary) - 1.5 * Math.max(0, m.tired);
    if (busy && once) { if (p.at.on) { tx = p.at.p[0]; ty = p.at.p[1]; tz = p.at.p[2]; } else { const h = act.twoHands ? 0.5 : p.h ? 0 : 1, a = (p.mitts[0].at + 6) * 3, b = (p.mitts[1].at + 6) * 3; tx = P[a] * h + P[b] * (1 - h); ty = P[a + 1] * h + P[b + 1] * (1 - h); tz = P[a + 2] * h + P[b + 2] * (1 - h) + 0.08; } }
    else if (p.look.on) { tx = p.look.p[0]; ty = p.look.p[1]; tz = p.look.p[2]; } else { know = false; tx = ty = tz = 0; }
    if (know) { const x = tx - ex, y = ty - ey, z = tz - ez, far = Math.sqrt(x * x + y * y + z * z); if (Math.abs(tx - this.seen[0]) + Math.abs(ty - this.seen[1]) + Math.abs(tz - this.seen[2]) > 0.6 && this.blinkT > 0.6) { this.blinkT = 0; } this.seen[0] = tx; this.seen[1] = ty; this.seen[2] = tz; this.wNextLook -= dt; if (this.wNextLook <= 0) { this.wNextLook = this.between(0.5, 2.1); const near = clamp(0.05 / Math.max(0.3, far), 0, 0.09); this.jitter[0] = (this.roll() - 0.5) * near * 1.5; this.jitter[1] = (this.roll() - 0.35) * near * 1.6; } if (level > 0.5) { yaw = Math.atan2(x, z); pitch = -Math.atan2(y, Math.sqrt(x * x + z * z)); } else { qback(Q, c, x, y, z, T, 0); yaw = Math.atan2(T[0], T[2]); pitch = -Math.atan2(T[1], Math.sqrt(T[0] * T[0] + T[2] * T[2])); } }
    else {
      this.wNextLook -= dt; const go = p.mode === 2; if (this.wNextLook <= 0) { const u = this.roll(), v = this.roll(), wide = go ? 0.16 : u < 0.2 ? 1 : 0.42; this.wander[0] = (v - 0.5) * 2 * wide * (1 + 0.25 * me.temper.curiosity); this.wander[1] = (go ? 0.10 : 0.05) + 0.12 * this.roll() * (1 + Math.max(0, m.tired) - Math.max(0, m.joy)) - (this.roll() < 0.12 ? 0.25 : 0) + 0.12 * Math.max(0, -m.joy); this.wNextLook = this.between(1, 4.2) * (1 - 0.35 * me.kid); this.jitter[0] = this.jitter[1] = 0; }
      yaw = (level > 0.5 ? (go ? clamp(p.st.lead * 0.95, -0.9, 0.9) : p.C[YAW] * 0.5) : 0) + this.wander[0]; pitch = this.wander[1]; if (p.pose === 'drive' || p.pose === 'helm') { yaw *= 0.45; pitch *= 0.5; } if (p.pose === 'lie') { pitch *= 0.3; yaw *= 0.5; } w *= 0.75;
    }
    if (this.asleep > 0) { yaw *= 1 - this.asleep; pitch = mix(pitch, p.pose === 'lie' ? 0 : 0.62, this.asleep); w = mix(w, 1.6, this.asleep); }
    const from = level > 0.5 ? cy : 0; let d = wrapPi(yaw - from); if (Math.abs(d) > 2.5 && this.side && Math.sign(d) !== this.side) d += this.side * Math.PI * 2; this.side = Math.sign(d) || 1; const over = Math.abs(d) > 1.7 ? 1.15 : 0, h = over ? this.side * over : clamp(d - 0.26 * Math.tanh(d * 2.6), -1.18, 1.18), hp = clamp(pitch - 0.16 * Math.tanh(pitch * 3.6), -0.75, 0.85);
    if (this.woke) { g[0] = from + h; g[2] = hp; g[1] = g[3] = 0; } chase(g, 0, from + h, w, dt); chase(g, 2, hp, w * 0.95, dt);
    const D = wrapPi(yaw - C[YAW]), turnBack = p.pose === 'lie' || this.asleep > 0 ? 0 : p.mode === 2 ? 0.15 : p.pose === 'drive' || p.pose === 'helm' ? 0.35 : 1; chase(g, 8, know ? turnBack * 0.46 * Math.tanh(Math.max(0, Math.abs(D) - 0.38) / 0.95) * Math.sign(D) : 0, 3.6, dt); chase(g, 10, know && p.mode === 0 ? turnBack * 0.16 * Math.max(0, pitch - 0.35) : 0, 3.2, dt); if (this.woke) { g[8] = know ? turnBack * 0.46 * Math.tanh(Math.max(0, Math.abs(D) - 0.38) / 0.95) * Math.sign(D) : 0; g[9] = 0; }
    // The head itself: kept level, with a little of whatever the back is doing.
    const hy = g[0] + C[TURN], hx = g[2] + C[NOD], hr = C[TILT]; let hh = hy, hq = hx, ho = hr; if (level > 0.5) { hh = cy + clamp(wrapPi(hy - cy), -1.25, 1.25); hq = clamp(hx + cp * 0.16, cp - 1.0, cp + 0.82); ho = clamp(hr + cr * 0.22, cr - 0.6, cr + 0.6); qturn(T, 8, hh, hq, ho); } else { qturn(T, 0, hy, hx, hr); qmul(T, 8, Q, c, T, 0); }
    if (level > 0.02 && level < 0.98 && level > 0.5) { qturn(T, 0, wrapPi(hy - cy), hx, hr); qmul(T, 4, Q, c, T, 0); qmix(T, 8, T, 4, T, 8, level); } rig.skull(T, 8);
    // The eyes have already arrived.
    const ey0 = clamp(wrapPi((level > 0.5 ? yaw : yaw) + this.jitter[0] - this.line - hh), -0.62, 0.62) * (1 - this.asleep), ep0 = clamp(pitch + this.jitter[1] - hq, -0.42, 0.52) * (1 - this.asleep) + 0.25 * this.asleep; if (this.woke) { g[4] = ey0; g[6] = ep0; g[5] = g[7] = 0; } if (Math.abs(ey0 - g[4]) > 0.45 && this.blinkT > 1.2) this.blinkT = 0; chase(g, 4, ey0, 62, dt); chase(g, 6, ep0, 62, dt); this.woke = false; this.want = d;
  }

  /** Syllables, in phrases, with a breath between. A mouth is never a metronome. */
  private chatter(dt: number) {
    const { syl, say, bob } = this; let jaw = 0, wide = 0, lip = 0; if (this.talking) {
      this.sT += dt; syl[0] -= dt; let guard = 0; while (syl[0] <= 0 && guard++ < 6) {
        this.phrase--; if (this.phrase < 0) { const long = this.between(0.2, 0.46); syl[0] += long; syl[1] = long; syl[2] = 0; syl[3] = 0; this.phrase = 4 + Math.floor(this.roll() * 8); break; }
        const strong = this.roll() < 0.27, len = this.between(0.115, 0.2) * (strong ? 1.35 : 1) * (1.12 - 0.2 * this.sE); syl[0] += len; syl[1] = len; syl[2] = (strong ? this.between(0.7, 1) : this.between(0.22, 0.66)) * (0.5 + 0.6 * this.sE); syl[3] = (this.roll() - 0.45) * 1.5; syl[4] = this.roll() < 0.3 ? 1 : 0; if (strong) { this.emph = this.between(0.45, 1) * (0.5 + 0.7 * this.sE); if (this.roll() < 0.4) this.lifted = 1; }
      }
      const u = clamp(1 - syl[0] / (syl[1] || 1), 0, 1), end = ramp(this.sLen, this.sLen - 0.18, this.sT); jaw = syl[2] * Math.sin(Math.PI * Math.min(1, u * 1.12)) * end; wide = syl[3] * Math.sin(Math.PI * u) * end; lip = syl[4] * jaw * 0.6;
    } chase(say, 0, jaw, 30, dt); chase(say, 2, wide, 22, dt); chase(say, 4, lip, 26, dt); this.emph *= Math.exp(-dt * 7.5); this.lifted *= Math.exp(-dt * 1.6); chase(bob, 0, this.emph * 0.105, 11, dt); chase(bob, 2, this.talking ? this.lifted * 0.05 * (this.side || 1) : 0, 5, dt);
  }

  expression(dt: number) {
    const p = this.p, rig = p.rig, { Q, P } = rig, E = this.E, F = this.F, m = p.mood, joy = m.joy, sad = Math.max(0, -joy), glad = Math.max(0, joy), tense = Math.max(0, -m.ease), h = B.head, q = p.looks, S = p.body.S / 1000, zz = this.asleep;
    const base = T; base[0] = 0.02 * Math.max(0, m.tired) + 0.05 * zz + 0.1 * Math.max(0, this.puff - 0.3) * (1 + this.breath * 0.4); base[1] = 0.25 * glad; base[2] = 0.62 * glad - 0.4 * sad + 0.1 * Math.max(0, m.ease) - 0.08 * tense + 0.05 * p.me.temper.warmth; base[3] = 0.14 * glad + 0.22 * Math.max(0, m.wary) - 0.2 * Math.max(0, m.tired) + this.lifted * 0.7; base[4] = 0.4 * tense + 0.3 * Math.max(0, m.wary) + 0.1 * sad - 0.12 * glad; base[5] = 0.5 * sad + 0.32 * tense; base[6] = 0.3 * Math.max(0, m.wary) - 0.6 * Math.max(0, m.tired) - 0.12 * sad + this.lifted * 0.2; base[7] = 0.36 * glad + 0.18 * tense; base[8] = 0;
    for (let i = 0; i < NF; i++) chase(F, i * 2, base[i] * (1 - zz * 0.7) + E[i], i === JAW ? 20 : 9, dt); if (this.lastE) { for (let i = 0; i < NF; i++) { F[i * 2] = base[i]; F[i * 2 + 1] = 0; } this.lastE = false; }
    const jaw = clamp(F[JAW * 2] + this.say[0] * 0.62, 0, 1.15), wide = clamp(F[WIDE * 2] + this.say[2], -1, 1), smile = clamp(F[SMILE * 2], -0.8, 1.2), brow = clamp(F[BROW * 2], -1, 1.3), frown = clamp(F[FROWN * 2], -0.3, 1.2), worry = clamp(F[WORRY * 2], -0.3, 1.2), lid = clamp(F[LID * 2], -1, 1), squint = clamp(F[SQUINT * 2], 0, 1.2), lip = clamp(F[LIP * 2] + this.say[4], 0, 1);
    qturn(T, 0, 0, jaw * 0.27, 0); qmul(Q, B.jaw * 4, Q, h * 4, T, 0); rig.hang(B.jaw, h);
    const put = this.shift; for (let i = 0; i < 2; i++) { const k = i ? -1 : 1, up = smile * (smile > 0 ? 5.6 : 4) - jaw * 7.5 * (1 - 0.3 * Math.max(0, smile)); put.call(this, B.cornL + i, k * (2.6 * Math.max(0, smile) + 2.8 * wide), up, -2.2 * Math.max(0, smile) + (wide < 0 ? -2.4 * wide : 0), S, 0); put.call(this, B.browL + i, -k * 2.2 * frown, brow * 5 - frown * 3.2 + worry * 1.4 + (q.s2 * k * 0.5) * brow, 0.6 * frown, S, k * (0.16 * frown - 0.24 * worry - 0.03 * brow)); }
    put.call(this, B.lipU, 0, lip * 3 + Math.max(0, smile) * 0.8, 0, S, 0);
    // Eyes, and lids that go with them.
    const t = this.blinkT, blink = t < 0.075 ? ramp(0, 0.075, t) : t < 0.11 ? 1 : 1 - glide(0.11, 0.27, t), full = (q.eyU + q.eyL * 0.8) * RAD, g = this.g, open = lid > 0 ? -0.09 * lid : -lid * 0.24, up0 = g[6] > 0 ? g[6] * 0.78 : g[6] * 0.45, shut = Math.max(blink, zz > 0.3 ? ramp(0.3, 0.8, zz) : 0);
    for (let i = 0; i < 2; i++) { const e = h * 4, rest = clamp(open + up0 + squint * 0.07 + 0.02 * q.s1 * (i ? -1 : 1), -0.2, full * 0.86); qturn(T, 0, 0, mix(rest, full, shut), 0); qmul(Q, (B.lidUL + i) * 4, Q, e, T, 0); rig.hang(B.lidUL + i, h); qturn(T, 0, 0, clamp(g[6] * 0.34, -0.1, 0.16) - squint * 0.15 - shut * 0.1, 0); qmul(Q, (B.lidDL + i) * 4, Q, e, T, 0); rig.hang(B.lidDL + i, h); qturn(T, 0, g[4] + (this.p.look.on ? (i ? 1 : -1) * 0.012 : 0), g[6], 0); qmul(Q, (B.eyeL + i) * 4, Q, e, T, 0); rig.hang(B.eyeL + i, h); }
    void P;
  }
  private lastE = true;
  /** Nudge a patch of face, in millimetres. */
  private shift(b: number, x: number, y: number, z: number, S: number, roll: number) { const rig = this.p.rig, J = rig.J, j = b * 3; rig.spot(B.head, J[j] + x * S, J[j + 1] + y * S, J[j + 2] + z * S, rig.P, j); if (roll) { qturn(T, 0, 0, 0, roll); qmul(rig.Q, b * 4, rig.Q, B.head * 4, T, 0); } else rig.copy(b, B.head); }
}
void hump;
