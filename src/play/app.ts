// Everything meets here: the game on its own thread, the town, a pair of eyes,
// a pair of hands, and whoever is holding the phone.
import { Vector3 } from 'three';
import { principal, type Look } from '../core/cast.ts';
import type { SpotId } from '../core/places.ts';
import type { Act, View } from '../core/scene.ts';
import { DAY } from '../core/clock.ts';
import type { Sound } from '../audio/types.ts';
import type { FigureOptions, OwnHands } from '../render/people/types.ts';
import { look as light } from '../render/look.ts';
import { Stage, type Tier } from '../render/stage.ts';
import { Actors, type MakeFigure, type Person } from './actors.ts';
import { Captions } from './captions.ts';
import { Curtain } from './curtain.ts';
import { Eye } from './eye.ts';
import { Handles, type Seen } from './handles.ts';
import type { Frame, Known } from './host.ts';
import { Input } from './input.ts';
import { Link } from './link.ts';
import { Performer } from './performer.ts';
import { Pulse, turnBy } from './pulse.ts';
import { Reader } from './read.ts';
import { TownSet } from './set.ts';
import { keepSettings, loadSettings, type Settings } from './settings.ts';
import { Shop } from './shopfront.ts';
import { makeStandin } from './standin.ts';
import type { Strike } from './strike.ts';
import { Things } from './things.ts';
import { inward } from './ground.ts';

/** The parts other workshops make. Anything missing is simply left out. */
export interface Parts { sound: Sound; figure?: MakeFigure; hands?: () => OwnHands; look?: (id: number, age: number, seed: number) => Look; shop: (() => Worker) | null; game: (() => Worker) | null }
const PLAIN = principal(18)!.look;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export class App {
  readonly link: Link; readonly settings: Settings = loadSettings(); readonly pulse = new Pulse(); readonly sound: Sound;
  readonly ui: HTMLElement; readonly canvas: HTMLCanvasElement; readonly reader: Reader; private parts: Parts;
  stage: Stage | null = null; set!: TownSet; eye!: Eye; actors!: Actors; things!: Things; hands: OwnHands | null = null; captions!: Captions; handles!: Handles; curtain!: Curtain; performer!: Performer; input!: Input;
  frame: Frame | null = null; private people: Record<number, Person> = {}; private asked = 0; private busy = false; private time = 0; private last = 0; private paused = false;
  private held: Act | null = null; private strike: Strike | null = null; private grip = el('div', 'grip'); private rings = el('div', 'rings'); private hint = el('p', 'hint'); readonly corner = el('button', 'corner');
  /** For tests and for reading faster than real time. */
  rush = 1; onframe: (f: Frame, act: Act | null) => void = () => {}; ondoor: (a: Act | null) => void = () => {}; frames = 0;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, parts: Parts) {
    this.canvas = canvas; this.ui = ui; this.parts = parts; this.sound = parts.sound; this.link = new Link(parts.game); this.reader = new Reader(ui);
    this.reader.onact = (a, p) => this.submit(a, p); this.reader.ondoor = a => this.ondoor(a); this.reader.onstrike = (a, n) => this.sound.play(a.play === 'bell' ? 'bell' : 'knock', { seed: n });
    this.corner.type = 'button'; this.corner.setAttribute('aria-label', 'Pause and settings'); this.corner.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>'; this.corner.addEventListener('click', () => this.ondoor(null));
    ui.append(this.corner); this.wear();
  }
  get still(): boolean { return this.settings.motion === 'still' || (this.settings.motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  get drawn(): boolean { return this.stage !== null && this.settings.mode === 'stage'; }

  // ---- getting ready
  /** Build the stage. False if this machine cannot draw it, in which case the words still work. */
  light(tier?: Tier): boolean {
    try { this.stage = new Stage(this.canvas); } catch { this.stage = null; this.settings.mode = 'read'; document.documentElement.classList.add('no-stage'); return false; }
    const s = this.stage, shop = new Shop(this.parts.shop); this.set = new TownSet(s, shop); this.eye = new Eye(s.camera, this.set); this.captions = new Captions(this.ui); this.handles = new Handles(this.ui); this.curtain = new Curtain(this.ui, this.pulse); this.ui.append(this.rings, this.grip, this.hint); this.hint.setAttribute('aria-hidden', 'true');
    this.actors = new Actors(this.set, this.parts.figure ?? makeStandin as (o: FigureOptions) => ReturnType<MakeFigure>, this.pulse, n => this.performer.point(n)); this.things = new Things(this.set, shop, this.actors);
    if (this.parts.hands) { this.hands = this.parts.hands(); s.scene.add(this.hands.root); this.things.hands = this.hands; }
    this.performer = new Performer({ stage: s, set: this.set, eye: this.eye, actors: this.actors, things: this.things, hands: this.hands, captions: this.captions, handles: this.handles, sound: this.sound, pulse: this.pulse, curtain: this.curtain, motion: () => !this.still, turns: this.settings.turn, ring: (at, k) => this.ripple(at, k) });
    this.handles.onpick = (a, seen) => this.pick(a, seen); this.handles.onpoint = a => { if (a?.on && !this.held && this.eye.idle > 2.5 && document.activeElement instanceof HTMLButtonElement && matchMedia('(hover: none)').matches === false && document.activeElement.matches(':focus-visible')) this.eye.attend(() => this.performer.point(a.on!), { rate: 2 }); };
    this.input = new Input(this.canvas, { look: (x, y) => { this.eye.drag(x, y); this.hint.classList.remove('on'); this.looked = true; }, tap: (x, y) => this.tap(x, y), key: (k, e) => this.key(k, e), press: () => {}, first: () => void this.sound.unlock(), pick: d => this.cycle(d), choose: () => { const b = document.activeElement; if (b instanceof HTMLButtonElement) b.click(); else this.handles.focusFirst(); }, back: () => this.back() });
    s.setTier(tier ?? (this.settings.tier === 'auto' ? 'high' : this.settings.tier)); this.auto = !tier && this.settings.tier === 'auto'; const fit = () => { s.resize(this.canvas.clientWidth, this.canvas.clientHeight); }; new ResizeObserver(fit).observe(this.canvas); fit(); this.wear(); light.uFade.value = 1;
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.paused = true; }); this.canvas.addEventListener('webglcontextrestored', () => { this.paused = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.sound.rest(); else { this.last = 0; this.sound.wake(); } }); return true;
  }
  private looked = false; private told = false; private auto = false;
  /** Put the settings on. */
  wear() {
    const s = this.settings, r = document.documentElement; r.style.setProperty('--text', String(s.text)); r.classList.toggle('contrast', s.contrast); r.classList.toggle('still', this.still); keepSettings(s); this.sound.volume(s.sound, s.music);
    if (this.stage) { Object.assign(this.captions, { pace: s.pace || 1, sounds: s.sounds, describe: s.describe, speech: s.speech }); this.eye.still = this.set.still = this.still; if (this.performer) this.performer.turns = s.turn; light.uStill.value = this.still ? 1 : 0; if (this.input) { this.input.speed = s.look; this.input.invert = s.invert; } }
    this.canvas.hidden = !this.drawn; this.reader.show(!this.drawn); r.classList.toggle('reading', !this.drawn);
  }
  start() { this.last = 0; requestAnimationFrame(t => this.tick(t)); }

  // ---- the game's turn, then yours
  private meet(k: Record<number, Known>) { for (const [id, p] of Object.entries(k)) { const pid = Number(id), old = this.people[pid]; if (old && old.age === p.age) continue; const seed = pid * 2654435761 >>> 0; this.people[pid] = { first: p.first, last: p.last, age: p.age, seed, look: principal(pid)?.look ?? this.parts.look?.(pid, p.age, seed) ?? PLAIN }; } }
  async begin(f: Frame, fresh: boolean) {
    this.frame = f; this.meet(f.people); this.onframe(f, null); this.reader.clear(); this.reader.add(f); if (!this.drawn) return;
    if (fresh) await this.performer.play(f.view, this.people); else { await this.performer.open(f.view, this.people); void this.curtain.fade(0, 1); } if (this.frame === f) this.offer(f.view);
  }
  /** Do one thing and see what comes of it. */
  async submit(a: Act, p?: unknown): Promise<void> {
    if (this.busy) return; this.busy = true; const w = Math.round((this.pulse.now - this.asked) * 10); this.handles?.clear(); this.held = null; this.gripOff(); this.reader.wait(true);
    try {
      const f = await this.link.ask({ k: 'act', a: a.id, p, w }); this.frame = f; this.meet(f.people); this.onframe(f, a); this.reader.add(f, a); this.busy = false; this.reader.wait(false);
      if (this.drawn) { this.performer.done(); const over = await this.performer.play(f.view, this.people); if (over && this.frame === f) this.offer(f.view); }
    } catch (e) { this.busy = false; this.reader.wait(false); if (this.frame && this.drawn) this.offer(this.frame.view); console.error(e); }
  }
  private offer(v: View) { this.asked = this.pulse.now; this.held = null; this.gripOff(); this.handles.show(v.acts); this.captions.hold(true); if (!this.looked && !this.told) void this.pulse.wait(4, false).then(() => { if (!this.looked && !this.told) { this.told = true; void this.pulse.wait(7, false).then(() => this.hint.classList.remove('on')); this.hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to look around' : 'Drag to look around. Tab and Enter work too.'; this.hint.classList.add('on'); } }); }
  /** Go to another history, or open this one somewhere else. */
  async leap(f: Frame) { this.performer?.stop(); this.busy = false; if (this.drawn) await this.curtain.fade(1, .6); await this.begin(f, false); }

  // ---- choosing
  private pick(a: Act, seen: boolean) {
    if (this.busy || this.performer.playing) return; if (a.meta) { this.ondoor(a); return; }
    if (!seen && a.on) { const on = a.on; this.eye.attend(() => this.performer.point(on), { force: true, rate: 3.4 }); return; }
    if (a.play === 'bell' || a.play === 'knock' || a.weigh) void this.hold(a); else { if (a.on) this.eye.attend(() => this.performer.point(a.on!), { force: true, rate: 2.6 }); void this.submit(a); }
  }
  /** You have hold of it now. Go through with it, or let go. */
  private async hold(a: Act) {
    this.held = a; this.handles.clear(); this.gripOff(); const played = a.play === 'bell' || a.play === 'knock', yes = el('button', 'grip-yes' + (played ? ' strike' : ''), played ? a.play === 'bell' ? 'Pull' : 'Knock' : a.say), no = el('button', 'grip-no', a.play === 'bell' ? 'Let go' : 'Not yet');
    yes.type = no.type = 'button'; yes.dataset.id = a.id + '!'; no.dataset.id = 'back'; if (a.aside) { const s = el('span', 'grip-aside', a.aside); yes.append(s); } this.grip.append(yes, no); this.grip.classList.add('on'); this.grip.dataset.on = a.on ?? '';
    if (played) {
      this.strike = this.performer.beatOut(a, a.with?.lead as number[] | undefined, beats => { this.gripOff(); void this.submit(a, { beats }); }); const s = this.strike, press = () => { if (!s.begun) { no.remove(); yes.classList.add('going'); } s.press(performance.now()); yes.classList.remove('hit'); void yes.offsetWidth; yes.classList.add('hit'); };
      yes.addEventListener('pointerdown', e => { e.preventDefault(); void this.sound.unlock(); press(); }); yes.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); press(); } }); yes.addEventListener('click', e => { if (e.detail === 0 && !s.begun) press(); });
    } else yes.addEventListener('click', () => { this.gripOff(); void this.submit(a); });
    no.addEventListener('click', () => this.back()); yes.focus({ preventScroll: true }); await this.performer.take(a);
  }
  private gripOff() { this.grip.textContent = ''; this.grip.classList.remove('on'); this.strike = null; }
  private back() { if (!this.held || this.strike?.begun) return; const id = this.held.id; this.performer.release(); this.held = null; this.gripOff(); if (this.frame) { this.handles.show(this.frame.view.acts); this.ui.querySelector<HTMLButtonElement>(`.pin[data-id="${id}"]`)?.focus({ preventScroll: true }); } }
  private cycle(d: 1 | -1) { const b = [...this.ui.querySelectorAll<HTMLButtonElement>('.pin, .grip button')]; if (!b.length) return; const i = b.indexOf(document.activeElement as HTMLButtonElement); b[(i + d + b.length) % b.length]?.focus({ preventScroll: true }); }
  private key(k: string, e: KeyboardEvent): boolean {
    if (!this.drawn) return /^[1-9]$/.test(k) ? this.reader.key(Number(k)) : k === 'Escape' ? (this.ondoor(null), true) : false;
    if (k === 'Escape') { if (this.held) this.back(); else this.ondoor(null); return true; }
    if (/^[1-9]$/.test(k) && !this.held) return this.handles.key(Number(k));
    if ((k === ' ' || k === 'Enter') && this.performer.playing) { this.pulse.hurry(); return true; }
    if (k === ' ' && e.target === document.body) { if (this.held) { const b = this.grip.querySelector<HTMLButtonElement>('.grip-yes'); if (this.strike) b?.dispatchEvent(new PointerEvent('pointerdown', { cancelable: true })); else b?.focus(); return true; } return true; }
    return false;
  }
  /** Touching the picture: hurry the talk along, or walk to that spot. */
  private tap(x: number, y: number) {
    if (this.performer.playing) { this.pulse.hurry(); return; } if (this.held || !this.eye.free) return;
    const r = this.canvas.getBoundingClientRect(), dir = new Vector3((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, .5).unproject(this.stage!.camera).sub(this.eye.at).normalize(), p = this.eye.at.clone();
    for (let s = 0; s < 260; s++) {
      p.addScaledVector(dir, .16); const f = this.set.ground.floor(p.x, p.z, p.y + .1, .3); if (f && p.y - f.y < .12) {
        const here = this.eye.world(), way = this.set.ground.way([here.x, here.y, here.z], [p.x, f.y, p.z]), end = way[way.length - 1]; if (Math.hypot(end[0] - p.x, end[2] - p.z) > 1.5) return;
        let l = 0; for (let i = 1; i < way.length; i++) l += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]); const b = Object.values(this.set.bodies).find(o => o.deck === f.deck) ?? this.set.land, frame = b === this.eye.body ? b : this.set.land;
        if (frame !== this.eye.body) { this.eye.yaw += this.eye.body.deck.ry - frame.deck.ry; this.eye.feet.set(...inward(frame.deck, here.x, here.y, here.z)); this.eye.body = frame; } void this.eye.travel(way.map(q => inward(frame.deck, ...q)), frame, l / 2.1); return;
      }
    }
  }
  /** Walking up to a thing that only asks to be walked to. */
  private arrive() { if (this.busy || this.held || this.performer.playing || !this.frame) return; const at = this.eye.world(); for (const a of this.handles.acts) if (a.walk && a.on && !a.off) { const w = this.set.where(a.on); if (Math.hypot(w.at.x - at.x, w.at.z - at.z) < 1.1 && Math.abs(w.at.y - at.y) < 2.4) { void this.submit(a); return; } } }

  // ---- drawing
  private v = new Vector3();
  private see(a: Act): Seen | null {
    if (!a.on) return null; const cam = this.stage!.camera; this.performer.point(a.on, this.v); if (/^p:/.test(a.on)) this.v.y -= .42; const far = this.v.distanceTo(this.eye.at), side = turnBy(this.eye.yaw, this.eye.toward(this.v).yaw) > 0 ? -1 : 1; this.v.project(cam); const front = this.v.z < 1 && this.v.z > -1 && Math.abs(this.v.x) < 1.6;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; return { x: (this.v.x + 1) / 2 * w, y: (1 - this.v.y) / 2 * h, front: front && this.v.z < 1, side, far };
  }
  /** What a label should not cover: faces, and the clock. */
  private faces(w: number, h: number): { x: number; y: number; r: number }[] {
    const out: { x: number; y: number; r: number }[] = [], cam = this.stage!.camera, k = h / (2 * Math.tan(cam.fov * Math.PI / 360)), add = (p: Vector3, size: number) => { const d = p.distanceTo(this.eye.at); if (d > 26) return; p.project(cam); if (p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1) return; out.push({ x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, r: Math.max(12, size * k / d) }); };
    for (const pid of this.actors.cast.keys()) if (pid !== this.performer.you) { const e = this.actors.point(pid, 'eyes'); if (e) add(e.clone(), .17); } if (this.set.has('ferry.clock') && this.eye.body === this.set.bodies.ferry) add(this.set.where('ferry.clock').at, .17); return out;
  }
  /** Sound you can see. */
  private ripple(at: Vector3, k = 1) { const cam = this.stage!.camera, p = at.clone().project(cam), w = this.canvas.clientWidth, h = this.canvas.clientHeight, r = el('i', 'ring'), front = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; let x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h; if (!front) { x = turnBy(this.eye.yaw, this.eye.toward(at).yaw) > 0 ? 0 : w; y = h * .45; } r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.setProperty('--k', String(k)); this.rings.append(r); r.addEventListener('animationend', () => r.remove()); if (this.rings.childElementCount > 14) this.rings.firstElementChild!.remove(); }
  private slow = 0;
  private govern(ms: number) { if (!this.auto || document.hidden) return; this.slow += ms > 24 ? 1 : ms < 18 ? -1 : 0; this.slow = Math.max(-60, this.slow); if (this.slow > 80 && this.stage!.tier !== 'low') { this.stage!.setTier(this.stage!.tier === 'high' ? 'medium' : 'low'); this.slow = -40; } }
  private tick(now: number) {
    requestAnimationFrame(t => this.tick(t)); const raw = this.last ? now - this.last : 16; this.last = now; if (this.paused) return; const dt = Math.min(this.rush > 1 ? .4 : .1, raw / 1000), fast = dt * this.rush; this.reader.tick(performance.now()); if (!this.drawn) { this.pulse.tick(fast); return; }
    this.govern(raw); this.time += dt; this.input.update(dt); if ((this.input.forward || this.input.side) && this.eye.travelling && !this.performer.playing) this.eye.land();
    if (!this.performer.playing && (this.input.forward || this.input.side) && !this.held) { const v = (this.input.quick ? 3.7 : 1.75) * dt; if (this.eye.step(this.input.forward * v, this.input.side * v)) this.arrive(); } else if (this.eye.travelling && !this.performer.playing) this.arrive();
    this.pulse.tick(fast); this.performer.step(fast); this.set.update(dt, this.performer.t, this.time, this.eye.at, this.eye.ahead); this.actors.update(Math.min(.2, fast), this.eye.at); this.eye.update(fast, this.time); this.hands?.update(fast);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.handles.update(dt, a => this.see(a), w, h, this.still, this.faces(w, h)); this.captions.update(fast); this.hold2(w, h);
    const f = this.eye.ahead; this.sound.listen([this.eye.at.x, this.eye.at.y, this.eye.at.z], [f.x, f.y, f.z], this.set.zone(this.eye.at)?.sound ?? 'open'); light.uTime.value = this.still ? 12 : this.time; this.stage!.reach = this.eye.body === this.set.bodies.ferry || this.eye.body === this.set.bodies.bus ? 30 : 0; this.stage!.render(); this.frames++;
  }
  /** The two buttons stay by whatever you have hold of. */
  private hold2(w: number, h: number) { if (!this.held) return; const s = this.see(this.held); let x = w / 2, y = h * .62; if (s?.front) { x = Math.max(130, Math.min(w - 130, s.x)); y = Math.max(90, Math.min(h - (this.strike ? 176 : 150), s.y + 84)); } this.grip.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translateX(-50%)`; }
  /** What day it is where you are, for a save. */
  get when(): number { return this.frame ? this.frame.view.t : 0; }
}
export type { SpotId }; export { DAY };
