// Everything meets here: the game on its own thread, the town, a pair of eyes,
// a pair of hands, and whoever is holding the phone.
import { Vector3 } from 'three';
import { principal, type Look, type Pronoun } from '../core/cast.ts';
import { JO } from '../core/evening.ts';
import { LAND, type SpotId } from '../core/places.ts';
import type { Act, Pair, View } from '../core/scene.ts';
import { DAY, dayOfYear, minuteOf } from '../core/clock.ts';
import { Ambience, type Here } from '../audio/ambience.ts';
import type { Sound } from '../audio/types.ts';
import { follow } from '../render/people/band.ts';
import type { Hands } from '../render/people/own.ts';
import { PEOPLE } from '../render/around.ts';
import type { Sculpted, SculptOptions } from '../render/people/sculpt.ts';
import { look as light } from '../render/look.ts';
import { Stage, type Tier } from '../render/stage.ts';
import { Actors, type MakeFigure, type Person } from './actors.ts';
import { Captions } from './captions.ts';
import { Crowd } from './crowd.ts';
import { Curtain } from './curtain.ts';
import { Eye } from './eye.ts';
import { Handles, type Seen } from './handles.ts';
import type { Disc, Rect } from './labels.ts';
import { Looking, Plate } from './plate.ts';
import { Seam } from './seam.ts';
import { Rewind } from './rewind.ts';
import { LooseEnd } from './slack.ts';
import type { Frame, Known, Request, Seat } from './host.ts';
import { Input } from './input.ts';
import { Link } from './link.ts';
import { SPUN, YARN, Performer } from './performer.ts';
import { Pulse, clamp, turnBy } from './pulse.ts';
import { PULL, REACH, SMALL } from './layout.ts';
import { Reader } from './read.ts';
import { TownSet } from './set.ts';
import { keepSettings, loadSettings, type Settings } from './settings.ts';
import { Shop } from './shopfront.ts';
import { makeStandin } from './standin.ts';
import { Governor, thisOne } from './govern.ts';
import { Grip, isDoor } from './grip.ts';
import { toyFor } from './toys.ts';
import { Things } from './things.ts';

/** The parts other workshops make. Anything missing is simply left out. */
export interface Parts { sound: Sound; figure?: MakeFigure; hands?: () => Hands; look?: (id: number, age: number, seed: number, pron?: Pronoun, kin?: number) => Look; shop: (() => Worker) | null; game: (() => Worker) | null; /** Works out the light in rooms. Without it they are lit by rule of thumb. */ mill?: (() => Worker) | null }
const PLAIN = principal(18)!.look;
const BACK_TO_JO: Act = { id: 'back-to-jo', say: 'Walk back to Jo' };
const STOP_WALKING: Act = { id: 'stop-walking', say: 'Stop walking' };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/** Paper, which is what a place turns into on the way back to the table. */
const PALE: [number, number, number] = [.47, .445, .37];
export class App {
  readonly link: Link; readonly settings: Settings = loadSettings(); readonly pulse = new Pulse(); readonly sound: Sound;
  readonly ui: HTMLElement; readonly canvas: HTMLCanvasElement; readonly reader: Reader; private parts: Parts;
  stage: Stage | null = null; shop!: Shop; set!: TownSet; eye!: Eye; actors!: Actors; things!: Things; hands: Hands | null = null; private ambience!: Ambience; captions!: Captions; handles!: Handles; curtain!: Curtain; performer!: Performer; crowd!: Crowd; input!: Input;
  /** What is known, and how a long look is getting on. */
  /** The years, when somebody has hold of them. */ rewind!: Rewind; /** And the end of them, for as long as nobody has. */ readonly loose: LooseEnd;
  plate!: Plate; looking!: Looking; seam!: Seam; /** The last of what might have been that anybody was shown. */ private other: Pair | null = null;
  frame: Frame | null = null; private people: Record<number, Person> = {}; private asked = 0; private busy = false; private time = 0; private last = 0; private paused = false;
  private held: Act | null = null; private grip = new Grip(); private rings = el('div', 'rings'); private hint = el('p', 'hint'); readonly corner = el('button', 'corner');
  /** For tests and for reading faster than real time. */
  rush = 1; onframe: (f: Frame, act: Act | null) => void = () => {}; frames = 0;
  /** Things that open over the top of the town. Each one says what it is for, and `pause` is what the corner button and Escape open. */
  readonly doors: Partial<Record<'pause' | NonNullable<Act['meta']>, (a: Act | null) => void>> = {};
  ondoor(a: Act | null) { this.loose.stop(); const d = this.doors[a?.meta ?? 'pause']; if (d) d(a); }
  /** Back to one answer, in a history of its own. The one you came from stays as it was. */
  private async again(at: string) {
    if (this.busy) return;
    this.busy = true; this.loose.stop(); this.reader.wait(true);
    try { await this.leap(await this.link.ask({ k: 'fork', at })); }
    catch (e) {
      this.busy = false;
      if (this.drawn) this.back(); else this.reader.offerAgain();
      console.error(e);
    } finally { this.reader.wait(false); }
  }
  private shut = false; private covered = false; private stale = false;
  /** Put the game down. Nothing moves and nothing is heard until it is picked up again. */
  setDown(on: boolean, covered = false) { if (this.shut === on && this.covered === covered) return; this.shut = on; this.covered = covered; this.stale = true; this.ui.inert = on; document.documentElement.classList.toggle('held', on); this.rest(); }
  private rest() {
    this.lateFrames = 0;
    this.pace?.rest();
    const stopped = this.shut || document.hidden, ms = performance.now();
    if (this.input) this.input.off = stopped;
    this.grip.pause(stopped, ms); this.reader.pause(stopped, ms);
    if (stopped) this.sound.rest(); else { this.last = 0; this.sound.wake(); }
  }
  get down(): boolean { return this.shut; }
  /** How finely it is drawn. Seen at once, even while the game is put down. */
  draw(t: Settings['tier']) { this.auto = t === 'auto'; this.pace = null; this.stage?.setTier(t === 'auto' ? thisOne() : t); this.stage?.sharpen(1); this.stale = true; }

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, parts: Parts) {
    this.canvas = canvas; this.ui = ui; this.parts = parts; this.sound = parts.sound; this.link = new Link(parts.game); this.loose = new LooseEnd(r => this.link.job(r)); this.reader = new Reader(ui); this.looking = new Looking(ui);
    this.reader.onact = (a, p) => this.submit(a, p); this.reader.ondoor = a => this.ondoor(a); this.reader.sound = this.sound;
    document.addEventListener('visibilitychange', () => this.rest());
    this.corner.type = 'button'; this.corner.setAttribute('aria-label', 'Pause and settings'); this.corner.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>'; this.corner.addEventListener('click', () => this.ondoor(null));
    ui.append(this.corner); this.wear(); /* Whoever's machine asks for less motion asks it at any time. */ try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { if (this.settings.motion === 'auto') this.wear(); }); } catch { /* An old browser: then from the next time. */ }
  }
  get still(): boolean { return this.settings.motion === 'still' || (this.settings.motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  get drawn(): boolean { return this.stage !== null && this.settings.mode === 'stage'; }

  // ---- getting ready
  /** Build the stage. False if this machine cannot draw it, in which case the words still work. */
  light(tier?: Tier): boolean {
    const first = tier ?? (this.settings.tier === 'auto' ? thisOne() : this.settings.tier); try { this.stage = new Stage(this.canvas, { mill: this.parts.mill, tier: first }); } catch { this.stage = null; this.settings.mode = 'read'; document.documentElement.classList.add('no-stage'); return false; }
    const s = this.stage, shop = this.shop = new Shop(this.parts.shop); this.set = new TownSet(s, shop); this.eye = new Eye(s.camera, this.set); this.captions = new Captions(this.ui); this.plate = new Plate(this.ui); this.seam = new Seam(this.ui); this.looking.onstep = done => this.set.deep.looking(done); this.handles = new Handles(this.ui); this.curtain = new Curtain(this.ui, this.pulse); this.curtain.ready = () => !s.waiting(false); this.ui.append(this.rings, this.grip.root, this.hint); this.grip.onpress = () => { this.chose = performance.now(); void this.sound.unlock(); }; this.grip.onno = () => this.back(); this.grip.onyes = () => { const a = this.held; if (a) { this.gripOff(); void this.submit(a); } }; this.hint.setAttribute('aria-hidden', 'true');
    const make = ((o: SculptOptions, made?: Sculpted) => { const f = (this.parts.figure ?? makeStandin as MakeFigure)(o, made); f.root.traverse(q => q.layers.set(PEOPLE)); return f; }) as MakeFigure; this.actors = new Actors(this.set, make, this.pulse, n => this.performer.point(n), this.parts.figure ? o => shop.person(o) : null); this.things = new Things(this.set, shop, this.actors); this.set.extra = out => this.things.lamps(out);
    if (this.parts.hands) { this.hands = this.parts.hands(); this.hands.camera = s.camera; s.me = this.hands.root; s.water.hide.push(this.hands.root); s.scene.add(this.hands.root); this.things.hands = this.hands; } this.things.later = s => this.pulse.wait(s, false);
    this.actors.eyes = () => this.eye.at; this.actors.me = () => ({ body: this.eye.body, feet: this.eye.feet, yaw: this.eye.yaw }); this.ambience = new Ambience(this.sound); this.actors.onstep = (at, v) => { const d = at.distanceTo(this.eye.at); if (d < 26) this.sound.play(v > 2.7 ? 'stepRun' : 'step', { at: [at.x, at.y, at.z], gain: .7 }); }; this.eye.onstep = (at, v) => this.sound.play(v > 2.7 ? 'stepRun' : 'step', { at: [at.x, at.y, at.z], gain: .5 });
    this.performer = new Performer({ stage: s, set: this.set, eye: this.eye, actors: this.actors, things: this.things, hands: this.hands, captions: this.captions, handles: this.handles, sound: this.sound, pulse: this.pulse, curtain: this.curtain, motion: () => !this.still, turns: this.settings.turn, ring: (at, k) => this.ripple(at, k), plate: this.plate, seam: this.seam, foot: () => {
      const r = this.rewind;
      if (!r?.spool.on) return 0;
      // In portrait the record sits above the subject. On a wide screen
      // it's beside it, and the controls first cover the near foreground.
      if (r.on) return Math.max(0, r.spool.comparisonHeight - (s.camera.aspect < .96 ? 0 : this.canvas.clientHeight * .17));
      return r.spool.tall;
    }, folk: () => this.crowd?.here ?? [] });
    this.crowd = new Crowd({ stage: s, set: this.set, eye: this.eye, actors: this.actors, performer: this.performer, make, sculpt: this.parts.figure ? o => shop.person(o) : null, ask: (spots, t, most) => { this.loose.stop(); return this.link.ask({ k: 'crowd', spots, t, most }); }, who: (pid, k) => this.known(pid, k), frame: () => this.frame?.desk ? null : this.frame, still: () => this.still });
    s.post.soles.source = () => this.crowd.footfalls();
    this.eye.neighbours = () => {
      const heads = this.performer.heads();
      this.crowd.faces(p => heads.push([p.x, p.y, p.z]));
      return heads;
    };
    this.rewind = new Rewind({ ui: this.ui, stage: s, set: this.set, eye: this.eye, actors: this.actors, things: this.things, crowd: this.crowd, performer: this.performer, sound: this.sound, pulse: this.pulse, curtain: this.curtain, captions: this.captions, handles: this.handles, plate: this.plate, make, sculpt: this.parts.figure ? o => shop.person(o) : null, who: (pid, k) => this.known(pid, k), still: () => this.still, act: a => { if (!this.busy) void this.submit(a); } }); this.set.extra = out => { this.things.lamps(out); if (this.rewind.on) this.rewind.loft.lamps(out); }; s.scene.add(this.loose.hang().mesh);
    this.handles.onpick = (a, seen) => this.pick(a, seen); this.handles.onpoint = a => { this.pointed = a?.on ?? null; if (a?.on && !this.held && this.eye.idle > 2.5 && document.activeElement instanceof HTMLButtonElement && matchMedia('(hover: none)').matches === false && document.activeElement.matches(':focus-visible')) this.eye.attend(() => this.performer.sight(a.on!), { rate: 2 }); };
    this.input = new Input(this.canvas, { zoom: by => this.zoom(by), look: (x, y) => { if (this.grip.drag(-x / 2.2)) return; this.eye.drag(x, y); this.handles.turning(.24); this.hint.classList.remove('on'); this.looked = true; }, tap: (x, y) => this.tap(x, y), key: (k, e) => this.key(k, e), recenter: () => this.recenter(), first: () => void this.sound.unlock(), pick: d => this.cycle(d), choose: () => { if (this.performer.playing) { this.hurry(); return; } const b = document.activeElement; if (b instanceof HTMLButtonElement) b.click(); else this.handles.focusFirst(); }, back: () => this.back() });
    this.input.off = this.shut || document.hidden; void s.dress(); this.auto = !tier && this.settings.tier === 'auto'; let fitted: ReturnType<typeof setTimeout> | undefined; const fit = () => { s.resize(this.canvas.clientWidth, this.canvas.clientHeight); this.stale = true; if (this.seam.on) { clearTimeout(fitted); fitted = setTimeout(() => this.performer.refit(), 260); } }; new ResizeObserver(fit).observe(this.canvas); fit(); this.wear(); light.uFade.value = 1;
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.paused = true; }); this.canvas.addEventListener('webglcontextrestored', () => { this.paused = false; this.stale = true; });
    return true;
  }
  /** What a finger, a pointer or the keyboard is resting on. */
  private pointed: string | null = null;
  private looked = false; private told = false; private auto = false;
  /** Put the settings on. */
  wear() {
    this.handles?.refit();
    const s = this.settings, r = document.documentElement; r.style.setProperty('--text', String(s.text)); r.classList.toggle('contrast', s.contrast); r.classList.toggle('still', this.still); keepSettings(s); this.sound.volume(s.sound, s.music);
    if (this.stage) { Object.assign(this.captions, { pace: s.pace || 1, waits: s.pace === 0, sounds: s.sounds, describe: s.describe, speech: s.speech }); this.eye.still = this.set.still = this.seam.still = this.still; if (this.performer) this.performer.turns = s.turn; light.uStill.value = this.still ? 1 : 0; if (this.input) { this.input.speed = s.look; this.input.invert = s.invert; } }
    this.canvas.hidden = !this.drawn; this.reader.show(!this.drawn); r.classList.toggle('reading', !this.drawn); this.stale = true;
  }
  start() { this.last = 0; requestAnimationFrame(t => this.tick(t)); }

  // ---- the game's turn, then yours
  private meet(f: Frame) { if (f.walls && this.set) this.set.known = f.walls; for (const [id, p] of Object.entries(f.people)) { const pid = Number(id), old = this.people[pid]; if (old && old.age === p.age) continue; this.people[pid] = this.known(pid, p); } }
  /** What somebody looks like, from no more than who they are. */
  private known(pid: number, p: Known): Person { const seed = pid * 2654435761 >>> 0; return { first: p.first, last: p.last, age: p.age, seed, pron: p.pron, look: principal(pid)?.look ?? this.parts.look?.(pid, p.age, seed, p.pron, [...p.last].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) >>> 0, 7)) ?? PLAIN }; }
  async begin(f: Frame, fresh: boolean) {
    this.frame = f; this.meet(f); this.onframe(f, null); this.reader.clear(); this.reader.add(f); if (!this.drawn) { void this.seek(f); return; }
    if (fresh) {
      if (!await this.performer.play(f.view, this.people)) return;
    } else {
      await this.performer.open(f.view, this.people);
      await this.crowd.ready();
      // The controls and patience clock belong to the visible question.
      // Nobody has spent their turn waiting for the paint to arrive.
      if (this.frame !== f) return;
      await this.curtain.fade(0, 1);
    }
    if (this.frame === f) this.offer(f.view);
  }
  /** Do one thing and see what comes of it. */
  submit(a: Act, p?: unknown): Promise<void> {
    if (isDoor(a) && typeof a.with?.at === 'string') return this.again(a.with.at);
    const w = Math.round((this.pulse.now - this.asked) * 10);
    return this.turn(this.frame?.desk ? { k: 'desk', a: a.id } : { k: isDoor(a) ? 'enter' : 'act', a: a.id, p, w }, a);
  }
  /** Sit down at the table on the bed of the river, with this on it already. Or take hold of something loose, where it is. */
  sit(a: Act | null, open?: Seat): Promise<void> { return this.turn({ k: 'desk', open }, a); }
  private async turn(r: Extract<Request, { k: 'act' | 'enter' | 'desk' }>, a: Act | null): Promise<void> {
    if (this.busy) return; this.busy = true; this.loose.stop(); if (r.k === 'desk') this.loose.pulled(); const was = this.frame, job = this.link.job(r, this.looking.step); if (r.k === 'desk') { this.looking.begin(job.stop); if (r.a === undefined && !r.open?.place) this.crowd?.clear(); } this.handles?.clear(); this.held = null; this.gripOff(); this.hint.classList.remove('on'); this.reader.wait(true);
    try {
      const f = await job.answer; this.looking.end(); this.frame = f; this.meet(f); this.onframe(f, a); this.reader.add(f, a ?? undefined); this.busy = false; this.reader.wait(false);
      if (!this.loose.same(f)) this.loose.clear(); if (!this.drawn) void this.seek(f); if (this.drawn) { this.performer.done(); this.performer.did = a; if (f.view.pair && f.view.pair.k !== 'changed' && !(this.other?.k === 'gain' && f.view.key.startsWith('watch'))) this.other = f.view.pair; const over = await this.show(f, was, a); if (over && this.frame === f) this.offer(f.view); }
    } catch (e) {
      this.looking.end(); this.busy = false; this.reader.wait(false); console.error(e); const f = this.frame; if (!f || !this.drawn) return;
      // Something broke halfway to the next question. Put the picture where that question is asked, so that nobody has to answer it from the last place.
      try { this.rewind.drop(); await this.performer.open(f.view, this.people); if (this.frame === f) await this.curtain.fade(0, .4); } catch (again) { console.error(again); } if (this.frame === f) this.offer(f.view);
    }
  }
  /** Whoever's turn it is to put this in the picture: somebody pulling on the years, or a scene like any other. */
  private async show(f: Frame, was: Frame | null, a: Act | null): Promise<boolean> {
    const w = this.rewind, gone = (): boolean => this.frame !== f; if (f.loom && /^bench\/(loom|weft|same)\b/.test(f.view.key)) return w.play(f.view, f.loom, gone);
    // Into the knot, where it was decided. Or out of it for good.
    if (f.desk && f.loom) { if (w.on) { await w.into(gone); if (gone()) return false; w.rest(); } const ok = await this.performer.play(f.view, this.people), d = f.view.acts.find(x => x.id.startsWith('if.'))?.on; if (ok && !gone() && d) { w.hang(this.performer.wrist(d)); this.eye.attend(this.performer.both(d), { force: true, rate: 1.1 }); } return ok; }
    if (f.desk && (w.on || was?.loom)) { if (w.on) await this.performer.tint(PALE, 1, .5); if (gone()) return false; w.drop(); return this.performer.play(f.view, this.people); }
    if (w.on || was?.loom) { if (f.view.stage.place !== 'under') await this.curtain.knit(a?.id === 'in' ? SPUN : YARN, 1); else if (w.on) { const p = this.performer, ok = p.surface(f.view, this.people, null); void this.pulse.until(() => p.place === 'under', 20).then(() => w.drop()); return ok; } if (gone()) return false; w.drop(); }
    return was?.desk && !f.desk ? this.performer.surface(f.view, this.people, a?.id === 'in' && !was.loom ? this.other : null) : this.performer.play(f.view, this.people);
  }
  /** Once nothing is going on, look whether there is a loose end anywhere near. It can wait. */
  private async seek(f: Frame): Promise<void> {
    const here = (): boolean => this.frame === f && !this.busy && !this.held, seen = this.drawn, a = await this.loose.seek(f, at => { if (!seen) return 0; const d = at.distanceTo(this.eye.at); return d < 85 && (this.set.zone(this.eye.at)?.sky ?? 1) >= .4 ? d : null; }, async () => { for (let i = 0; i < 5; i++) { await this.pulse.wait(.5, false); if (!here()) return false; } return true; });
    if (!a || !here() || f.desk) { if (a) this.loose.hide(); return; } if (!this.drawn) { this.reader.also(a); return; } this.performer.end.copy(this.loose.at); this.handles.add(a, this.loose.fresh ? 7 : 0);
  }
  /** What came of something, told from the beginning. For somebody who left in the middle of it. */
  async tell(f: Frame, a: Act): Promise<void> { this.handles?.clear(); this.frame = f; this.meet(f); this.onframe(f, a); this.reader.add(f, a); if (!this.drawn) { void this.seek(f); return; } this.performer.done(); this.rewind.drop(); if (await this.performer.play(f.view, this.people) && this.frame === f) this.offer(f.view); }
  /** If none of what could be done is in the picture, turn to the most important of it, no farther than it takes to have it there. Whoever set up the picture had a reason. */
  private face(v: View) {
    if (this.eye.idle < 1.6 || !this.settings.turn || this.performer.place === 'under') return; this.eye.update(0, this.time); const acts = v.acts.filter(a => a.on && !a.off && (!a.meta || isDoor(a)) && !a.on.startsWith('me')), big = acts.filter(a => a.weigh), list = big.length ? big : acts, seen = (a: Act) => { const s = this.see(a), w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!s?.front || s.x < w * .06 || s.x > w * .94 || s.y < 0 || s.y > h) return false; return !/^p:/.test(a.on!) || Math.abs(this.performer.point(a.on!, this.v).project(this.stage!.camera).y) < .9; }; // somebody without a head isn't in the picture
    if (!list.length || v.stage.you.stance === 'drive') return; // A driver keeps the road in front of them.
    // Both halves of a hard choice belong in one picture, if one picture can hold them.
    if (big.length > 1 && !big.every(seen)) { const all = this.eye.gather(big.map(a => () => this.performer.point(a.on!))); if (all) { this.eye.attend(all, { force: true, rate: 1.9 }); return; } }
    if (acts.some(seen)) return; const turn = (a: Act) => { const p = this.performer.point(a.on!); return p ? this.eye.off(p) + (p.distanceTo(this.eye.at) > 8 ? 1.3 : 0) - (/^p:/.test(a.on!) ? .6 : 0) : 9; }, a = [...list].sort((a, b) => turn(a) - turn(b))[0]; // somebody close by before a thing, and nobody at the far end of the building
    this.eye.attend(() => this.performer.point(a.on!), { force: true, rate: 2, edge: .78 });
  }
  /** Somebody else is making up their mind, and takes as long as they took. Nothing goes on without you while you have hold of something, or if you've said you want to be waited for. */
  private async patience(a: Act, f: Frame) { for (let left = Number(a.with!.after) / 10; ;) { await this.pulse.wait(.25, false); if (this.frame !== f) return; if (this.held || this.busy || !this.settings.pace || !this.drawn) continue; left -= .25 * this.settings.pace; if (left <= 0) { void this.submit(a, { by: 'time' }); return; } } }
  private offer(v: View) {
    this.fare = v.key === 'kit/token' ? this.set.where(v.stage.you.mark).at.clone() : null;
    if (this.frame?.loom) { this.asked = this.pulse.now; this.held = null; this.gripOff(); if (this.rewind.on) return; this.rewind.spool.open(0, false, false); this.rewind.spool.offer(v.acts.filter(a => a.on?.startsWith('loom.'))); this.handles.show(v.acts.filter(a => !a.on?.startsWith('loom.'))); this.face(v); return; }
    // They have both heard there is only one seat. Jo notices what
    // Kit has in his hand and looks back up at him without asking.
    if (v.key === 'kit/token' && this.things.mine.R === 'token') {
      this.actors.gaze(JO, 'me');
      this.actors.glance(JO, 'token', .18, 1.08);
    }
    this.asked = this.pulse.now; this.held = null; this.gripOff(); this.eye.peer(null); this.eye.leave(); this.handles.show(v.acts); if (this.frame && !this.frame.desk) void this.seek(this.frame); if (!this.frame?.desk) this.crowd.settle(v); this.face(v); this.captions.hold(true); const soon = v.acts.find(a => a.with?.after !== undefined); if (soon && this.frame) void this.patience(soon, this.frame); if (!this.looked && !this.told && !this.frame?.desk) void this.pulse.wait(4, false).then(() => { if (!this.looked && !this.told && !this.busy && !this.held && !this.performer.playing) { this.told = true; void this.pulse.wait(7, false).then(() => this.hint.classList.remove('on')); this.hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to look. Press and hold to recenter.' : 'Drag to look. R recenters. Tab and Enter choose.'; this.hint.classList.add('on'); } }); }
  /** Go to another history, or open this one somewhere else. */
  async leap(f: Frame) { this.loose.clear(); this.performer?.stop(); this.busy = false; if (this.drawn) await this.curtain.fade(1, .6); this.rewind?.drop(); this.crowd?.clear(); await this.begin(f, false); }

  // ---- choosing
  /** When a label was last touched. It moves off at once, and the second half of a double tap should not land on the floor behind it. */
  private chose = -9e9;
  private fare: Vector3 | null = null;
  /** Kit can cross the yard with the token, but cannot give it to
   * someone from there. Keep a small margin against flicker at the edge. */
  private atPier() {
    if (!this.fare || this.frame?.view.key !== 'kit/token' || this.held || this.busy ||
        this.performer.playing || !this.handles.count) return;
    const d = Math.hypot(this.eye.at.x - this.fare.x, this.eye.at.z - this.fare.z);
    const moving = this.eye.travelling;
    if (this.handles.away ? moving || d > 2.4 : d > 3.2) {
      this.hint.classList.remove('on');
      this.handles.detour(moving ? STOP_WALKING : BACK_TO_JO);
    } else if (this.handles.away) {
      this.handles.detour(null);
      this.chose = performance.now();
    }
  }
  private pick(a: Act, seen: boolean) {
    this.chose = performance.now();
    if (this.busy || this.performer.playing) return; if (a.meta && !isDoor(a)) { this.ondoor(a); return; }
    if (this.eye.travelling) this.eye.land();
    if (a === STOP_WALKING) return;
    if (a === BACK_TO_JO) {
      if (this.fare) {
        this.eye.leave();
        this.eye.walkTo([this.fare.x, this.fare.y, this.fare.z]);
      }
      return;
    }
    if (!seen && a.on && !(this.frame?.desk && this.performer.place === 'under') && !(a.on === 'me' && this.frame?.desk)) { const on = a.on; this.handles.turning(1.1); this.eye.attend(() => this.performer.point(on), { force: true, rate: 3.4 }); return; }
    if (a.play || a.weigh || isDoor(a)) void this.hold(a); else { if (a.on && !a.on.startsWith('me.') && !this.frame?.desk) this.eye.attend(() => this.performer.point(a.on!), { force: true, rate: 2.6 }); void this.submit(a); }
  }
  /** You have hold of it now. Go through with it, or let go. */
  private async hold(a: Act) {
    this.held = a; this.looked = true; this.hint.classList.remove('on'); this.handles.clear(); const toy = toyFor(a, this.performer.bench(a), p => { if (this.held !== a) return; this.performer.toy = null; this.gripOff(); void this.submit(a, p); }); this.performer.toy = toy; this.grip.show(a, toy); await this.performer.take(a);
  }
  private gripOff() { if (this.grip.toy) this.chose = performance.now(); this.grip.close(); }
  private back() { if (!this.held || this.grip.toy?.begun) return; const id = this.held.id; this.performer.release(); this.held = null; this.gripOff(); if (this.frame) { this.handles.show(this.frame.view.acts); this.ui.querySelector<HTMLButtonElement>(`.pin[data-id="${id}"]`)?.focus({ preventScroll: true }); } }
  private cycle(d: 1 | -1) { const b = [...this.ui.querySelectorAll<HTMLButtonElement>('.pin, .grip button')]; if (!b.length) return; const i = b.indexOf(document.activeElement as HTMLButtonElement); b[(i + d + b.length) % b.length]?.focus({ preventScroll: true }); }
  /** A closer look costs no story time. Keep browser zoom shortcuts
   * and scripted close-ups independent of the player's lens. */
  private zoom(by: number) {
    if (!this.drawn || !this.frame || this.frame.desk || this.busy || this.held ||
        this.performer.playing || this.eye.flying || !this.handles.count) return false;
    this.looked = true;
    this.hint.classList.remove('on');
    this.handles.turning(.3);
    this.eye.inspect(by);
    return true;
  }
  /** Look back where the scene began. Don't move anybody, turn a page,
   * spend time, or interrupt the business in the player's hands. */
  private recenter() {
    if (!this.drawn || !this.frame || this.frame.desk || this.busy || this.held ||
        this.performer.playing || this.eye.flying || !this.handles.count) return;
    const v = this.frame.view;
    const outside = (h?: string) => h && h !== 'me' && !h.startsWith('me.') && h !== 'p:' + v.who;
    const look = v.stage.you.look;
    const target = outside(look) ? look : v.acts.find(a => !a.off && !a.meta && outside(a.on))?.on;
    this.looked = true;
    this.hint.classList.remove('on');
    this.eye.peer(null);
    this.eye.focus(0);
    if (target) {
      const to = () => this.performer.sight(target);
      if (this.still) {
        const { yaw, pitch } = this.eye.toward(to());
        this.eye.leave();
        this.eye.yaw = yaw; this.eye.pitch = pitch;
      } else this.eye.attend(to, { force: true, rate: 5.5 });
    } else {
      this.eye.leave();
      this.eye.yaw = this.set.where(v.stage.you.mark).face - this.eye.body.deck.ry;
      this.eye.pitch = 0;
    }
    this.handles.refit();
  }
  private key(k: string, e: KeyboardEvent): boolean {
    if (!this.drawn) return this.reader.key(e) || (k === 'Escape' ? (this.ondoor(null), true) : false);
    if (k === 'Escape') { if (this.held && !this.grip.toy?.begun) this.back(); else this.ondoor(null); return true; } if (this.rewind.key(k)) return true;
    if (k.toLowerCase() === 'r' && !this.held && !this.frame?.desk) { if (!e.repeat) this.recenter(); return true; }
    if (k === '+' || k === '=' || k === '-') return this.zoom(k === '-' ? -.25 : .25);
    if (/^[1-9]$/.test(k) && !this.held) return e.repeat || this.handles.key(Number(k));
    if ((k === ' ' || k === 'Enter') && this.performer.playing) { this.hurry(); return true; }
    if (k === ' ' && e.target === document.body) { if (this.held) this.grip.press(); return true; }
    return false;
  }
  /** Touching the picture: hurry the talk along, or walk to that spot. */
  private hurry() { this.pulse.hurry(); this.eye.hasten(); }
  private tap(x: number, y: number) {
    if (performance.now() - this.chose < 900) return; if (this.performer.playing) { this.hurry(); return; } if (this.held || !this.eye.free) return;
    const r = this.canvas.getBoundingClientRect(); if (this.handles.nudge(x - r.left, y - r.top)) return; const dir = new Vector3((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2, .5).unproject(this.stage!.camera).sub(this.eye.at).normalize(), p = this.eye.at.clone();
    for (let s = 0; s < 260; s++) {
      p.addScaledVector(dir, .16); const f = this.set.ground.floor(p.x, p.z, p.y + .1, .3); if (f && p.y - f.y < .12) {
        this.eye.walkTo([p.x, f.y, p.z]);
        return;
      }
    }
  }
  /** Walking up to a thing that only asks to be walked to. */
  private arrive() { if (this.busy || this.held || this.performer.playing || !this.frame) return; const at = this.eye.world(); for (const a of this.handles.acts) if (a.walk && a.on && !a.off) { const w = this.set.where(a.on); if (Math.hypot(w.at.x - at.x, w.at.z - at.z) < 1.1 && Math.abs(w.at.y - at.y) < 2.4) { this.eye.land(); void this.submit(a); return; } } }

  // ---- drawing
  private v = new Vector3();
  /** Things a long way off that somebody is standing in front of. It takes a clear step to the side to see them again, or a label would come and go as people breathe. */
  private behind = new WeakSet<Act>();
  private see(a: Act): Seen | null {
    if (!a.on || (a.on === 'me' && this.frame?.desk)) return null;
    if (a.on === 'me' || a.on.startsWith('me.')) return { x: this.canvas.clientWidth / 2, y: this.canvas.clientHeight * .74, front: true, side: 1, far: .6, free: true };
    const cam = this.stage!.camera, who = /^p:/.test(a.on);
    if (a.on === 'ferry.cord') this.set.cord.localToWorld(this.v.set(0, -PULL.waist, 0));
    else this.performer.point(a.on, this.v);
    // Following the eyes down a fixed distance can put a dot on a
    // neighbour when someone leans in. Follow the seated torso instead.
    const person = who ? Number(a.on.slice(2)) : 0;
    const seated = who && this.actors.cast.get(person)?.stance === 'sit';
    const chest = seated && this.actors.point(person, 'chest');
    if (chest) this.v.copy(chest);
    else if (who) this.v.y -= Math.min(.42, .1 + .25 * this.v.distanceTo(this.eye.at));
    if (a.on === 'ferry.socks') this.things.part('sock', 'wool')?.getWorldPosition(this.v);
    if (a.on === 'yard.latch') this.things.part('tin', 'mid')?.getWorldPosition(this.v);
    const far = this.v.distanceTo(this.eye.at), side = turnBy(this.eye.yaw, this.eye.toward(this.v).yaw) > 0 ? -1 : 1; this.v.project(cam); let front = this.v.z < 1 && this.v.z > -1 && Math.abs(this.v.x) < 1.6;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (front && this.v.y < -.9 && far < 1.7 && /\.drum$/.test(a.on)) return { x: w / 2, y: h * .74, front: true, side, far, free: true }; // it's in your lap, and nobody looks at their own knees while there are people to look at
    if (front && !who && far > 8) {
      const x = (this.v.x + 1) / 2 * w, y = (1 - this.v.y) / 2 * h;
      const m = this.behind.has(a) ? 26 : 0;
      if (this.bodies.some(b => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m)) {
        this.behind.add(a);
        // A neighbour can stand between us and the road. Once facing it,
        // keep the walking choice available, without pinning the destination
        // to the neighbour's shirt. Looking and reaching still need a view.
        if (a.walk && Math.abs(this.v.x) < .45 && Math.abs(this.v.y) < .5)
          return { x, y, front: true, side, far, free: true };
        front = false;
      } else this.behind.delete(a);
    }
    const k = h / (2 * Math.tan(cam.fov * Math.PI / 360)) / Math.max(.2, far), known = REACH[a.on], [a0, a1] = seated ? [.205, .145] : who ? [.27, .42] : known ?? SMALL, most = Math.min(w, h) * (known ? .6 : .34), t = Math.tan(cam.fov * Math.PI / 360), wide = 1 + (this.v.x * t * cam.aspect) ** 2, high = 1 + (this.v.y * t) ** 2; /* A picture is stretched toward its edges. */ return { x: (this.v.x + 1) / 2 * w, y: (1 - this.v.y) / 2 * h, front: front && this.v.z < 1, side, far, rx: clamp(a0 * k * wide, 9, most), ry: clamp(a1 * k * high, 9, most), hem: seated ? 'shoulder' : who };
  }
  /** Keep the parts of an action that give it away in sight. */
  private bodies: Rect[] = [];
  private faces(w: number, h: number): Disc[] {
    const out: Disc[] = [], bodies: Rect[] = this.bodies = [], cam = this.stage!.camera, k = h / (2 * Math.tan(cam.fov * Math.PI / 360)), add = (p: Vector3, size: number, body = true, labelOnly = false) => { const d = p.distanceTo(this.eye.at); if (d > 26) return; p.project(cam); if (p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1) return; const x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h, m = k / d; out.push({ x, y, r: Math.max(12, size * m), labelOnly }); if (body) bodies.push({ x: x - .25 * m, y: y - .15 * m, w: .5 * m, h: 1.1 * m }); };
    for (const [pid, a] of this.actors.cast) if (pid !== this.performer.you) {
      const e = this.actors.point(pid, 'eyes'); if (e) add(e.clone(), .17);
      if (a.loop === 'palm' && this.things.mine.R === 'token' && a.fig.offeredHand) {
        const p = this.actors.point(pid, a.fig.offeredHand === 'L' ? 'handL' : 'handR');
        if (p) add(p.clone(), .1, false, true);
      }
      if (a.loop === 'drum' && a.on === 'ferry.dellRail') {
        for (const hand of ['handL', 'handR'] as const) {
          const p = this.actors.point(pid, hand); if (p) add(p.clone(), .108, false, true);
        }
      }
    }
    this.crowd.faces(e => add(e, .17));
    if (this.handles.acts.some(a => a.on === 'yard.latch')) {
      const note = this.things.part('tin', 'note');
      if (note) add(note.getWorldPosition(this.v), .106, false, true);
    }
    if (this.eye.body === this.set.bodies.ferry) {
      if (this.set.has('ferry.clock')) add(this.set.where('ferry.clock').at.clone(), .17, false);
      const acts = this.handles.acts;
      if (acts.some(a => a.on === 'ferry.socks')) {
        const wool = this.things.part('sock', 'wool');
        if (wool) add(wool.getWorldPosition(this.v), .076, false, true);
      }
      if (acts.some(a => a.on === 'ferry.cord')) {
        for (const at of [PULL.top, PULL.waist, PULL.foot]) {
          add(this.set.cord.localToWorld(this.v.set(0, -at, 0)), PULL.clear, false);
        }
      }
    }
    return out;
  }
  /** Sound you can see. */
  private ripple(at: Vector3, k = 1) { const cam = this.stage!.camera, p = at.clone().project(cam), w = this.canvas.clientWidth, h = this.canvas.clientHeight, r = el('i', 'ring'), front = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; let x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h; if (!front) { x = turnBy(this.eye.yaw, this.eye.toward(at).yaw) > 0 ? 0 : w; y = h * .45; } r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.setProperty('--k', String(Math.abs(k))); if (k < 0) r.classList.add('in'); this.rings.append(r); r.addEventListener('animationend', () => r.remove()); if (this.rings.childElementCount > 14) this.rings.firstElementChild!.remove(); }
  /** Sharpness first, then the finer light, then a lower presentation rate. */
  private pace: Governor | null = null;
  private govern(ms: number) {
    if (!this.auto || document.hidden) return;
    const s = this.stage!, g = this.pace ??= new Governor(s.tier);
    if (!g.frame(ms, !!this.shop.owing)) return;
    if (g.tier !== s.tier) s.setTier(g.tier);
    s.sharpen(g.scale);
  }
  /** A tool that takes pictures moves the clock itself, in even steps, however long each one takes to draw. `view` stands the camera somewhere nobody is. */
  byHand = false; view: { at: [number, number, number]; to: [number, number, number]; fov?: number } | null = null;
  private lateFrames = 0;
  private tick(now: number) {
    requestAnimationFrame(t => this.tick(t)); if (this.byHand) return;
    const raw = this.last ? now - this.last : 16;
    if (this.drawn && this.last && !this.shut && !this.paused && this.pace && !this.pace.due(raw)) return;
    this.last = now;
    if (this.paused && this.drawn) { this.lateFrames = 0; return; }
    if (this.shut) {
      // A pause panel shows the held scene. The frontispiece covers it
      // completely. Start preparing the town in the workers, but leave
      // its first reflection and draw until the player opens the door.
      if (this.drawn && !this.covered && this.frame) { this.stage!.held(this.stale); this.stale = false; }
      return;
    }
    if (this.drawn) this.govern(raw);
    // The 100 ms cap protects a turn after a pause or a shader compile.
    // If every picture in an uninterrupted scene takes longer, it can
    // also stretch a single line of dialogue to minutes. Let the actors
    // take up to three small steps. Still present only one picture.
    const playing = this.drawn && this.rush === 1 && this.performer?.playing && !this.held;
    this.lateFrames = playing && raw > 100 ? this.lateFrames + 1 : 0;
    if (this.lateFrames >= 3) this.step(Math.min(.3, raw / 1000), true, Math.min(3, Math.ceil(raw / 100)));
    else this.step(Math.min(this.rush > 1 ? .4 : .1, raw / 1000));
  }
  private move(dt: number, fast: number) {
    this.time += dt; this.input.update(dt); if ((this.input.forward || this.input.side) && this.eye.travelling && !this.performer.playing) this.eye.land();
    if (!this.performer.playing && (this.input.forward || this.input.side) && !this.held) { const v = (this.input.quick ? 3.7 : 1.75) * dt; if (this.eye.step(this.input.forward * v, this.input.side * v)) this.arrive(); } else if (this.eye.travelling && !this.performer.playing) this.arrive();
    this.pulse.tick(fast); this.rewind.before(fast); this.performer.step(fast); this.things.update(fast); this.grip.update(); this.set.update(dt, this.performer.t, this.time, this.eye.at, this.eye.ahead); this.actors.update(Math.min(.2, fast), this.eye.at); this.eye.update(fast, this.time); this.rewind.after(fast); this.rewind.foot(); if (this.view) { const c = this.stage!.camera, v = this.view; c.position.set(...v.at); c.up.set(0, 1, 0); c.lookAt(...v.to); if (v.fov) { c.fov = v.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(true); } this.performer.between.update(dt); this.loose.update(dt, this.stage!.camera, this.canvas.clientHeight, this.still); this.crowd.update(fast); if (this.hands) { if (this.frames % 12 === 0) this.hands.sky?.(this.set.zone(this.eye.at)?.sky ?? 1); this.hands.update(fast, this.handles.away && this.things.mine.R === 'token'); } if (this.performer.place === 'under') this.set.deep.notice(this.pointed ?? this.set.deep.facing(this.eye.at, this.eye.ahead));
  }
  /** One step of so many seconds, and a picture of it if wanted. */
  step(dt: number, draw = true, parts = 1) {
    const fast = dt * this.rush; this.reader.tick(performance.now()); if (!this.drawn) { this.pulse.tick(fast); return; }
    for (let i = 0; i < parts; i++) this.move(dt / parts, fast / parts);
    this.atPier();
    if (this.view && this.hands) this.hands.root.visible = false;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.handles.foot = this.frame?.desk ? Math.max(this.seam.tall, this.rewind.spool.tall) + 14 : 0; this.handles.update(dt, a => this.see(a), w, h, this.still, this.faces(w, h), this.plate.box, this.bodies, this.things.mine.R === 'token'); this.captions.update(fast); this.hold2(w, h);
    this.hear(); follow(this.sound.beat ?? null, dt); light.uTime.value = this.still ? 12 : this.time; this.stage!.reach = this.eye.body === this.set.bodies.ferry || this.eye.body === this.set.bodies.bus ? 30 : 0; { const y = this.eye.feet.y; this.stage!.footing = this.eye.body === this.set.bodies.land && y > 2.02 && y < 2.5 ? LAND.bankTop : null; }
    // Still mode freezes shader time, but uploads and lamp fades must finish.
    if (draw) { this.set.rollFreight(); this.stage!.render(this.still ? dt : undefined); }
    this.frames++;
  }
  /** Where the ears are, and what goes on making a noise round there. */
  private hear() {
    const e = this.eye.at, f = this.eye.ahead, room = this.set.now.place === 'under' ? 'water' as const : light.uMemory.value > .5 || this.rewind.on ? 'cloth' as const : this.set.zone(e)?.sound ?? 'open', at: [number, number, number] = [e.x, e.y, e.z], facing: [number, number, number] = [f.x, f.y, f.z], t = this.performer.t, b = this.set.bodies, on = (id: string): [number, number, number] | undefined => { const p = b[id].group.position; return b[id].under ? [p.x, p.y + 1, p.z] : undefined; }; this.sound.listen(at, facing, room);
    const minute = minuteOf(t), shift = minute > 435 && minute < 1005, car = this.set.train(e); const here: Here = { at, facing, room, minute, day: dayOfYear(t), weather: this.performer.weather, ferry: on('ferry'), launch: on('launch'), bus: on('bus') ?? (this.set.trips.bus && !this.set.bodies.bus.deck.off && t > this.set.trips.bus.leaves - 6 && t < this.set.trips.bus.leaves ? [b.bus.group.position.x, 2.8, b.bus.group.position.z] : undefined), ...(car ? { train: car } : {}), ...(shift ? { works: this.set.busy, machine: this.set.busy > 0 ? Math.min(1, this.set.busy * 1.4) : 0 } : {}), ...(this.set.company ? { crowd: this.set.company } : {}) }; this.ambience.update(here, performance.now() / 1000);
  }
  /** The two buttons stay by whatever you have hold of. */
  private hold2(w: number, h: number) { if (!this.held) return; const s = this.see(this.held); let x = w / 2, y = h * .62; if (this.grip.toy) { y = h - this.grip.root.offsetHeight - Math.max(14, h * .03); if (w > 700) x = this.held.play === 'crank' ? w * .2 : this.held.play === 'drum' ? w * .76 : x; } else if (s?.front) { const half = Math.min(w / 2, Math.max(130, this.grip.root.offsetWidth / 2 + 8)); x = Math.max(half, Math.min(w - half, s.x)); y = Math.max(90, Math.min(h - this.grip.root.offsetHeight - 14, s.y + 84)); } this.grip.root.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translateX(-50%)`; }
  /** What day it is where you are, for a save. */
  get when(): number { return this.frame ? this.frame.view.t : 0; }
}
export type { SpotId }; export { DAY };
