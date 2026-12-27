// Round the edge of the game: coming in, putting it down, and being sure it is
// all still there. The town itself knows nothing about any of this. It is told
// to stop, and later it is told to go on.
import './pause.css';
import { offlineState, onOffline, playing, startOffline, takeUpdate } from '../../save/offline.ts';
import { named, WORDS } from '../../save/index.ts';
import type { App } from '../app.ts';
import type { Frame } from '../host.ts';
import { linesOf, pairOf } from '../print.ts';
import { lend, type Settings } from '../settings.ts';
import { Door, lit, set, type Way } from './door.ts';
import { button, el, Pad } from './edge.ts';
import { keepsakes } from './keepsakes.ts';
import { likes } from './likes.ts';
import { Others } from './others.ts';
import { Panel, type Heard } from './panel.ts';
import { ASKS, handOver, saves } from './saves.ts';
import { placeLine, told } from './say.ts';
import { Towns } from './towns.ts';
import type { Back, Entry } from './vault.ts';

/** Everybody's first town is the same one, so that two people who have both just met it can talk about it. Every town after that is anybody's guess. */
const FIRST = 1;
const WORDLESS = 'This browser could not draw the town, so it goes on in words.', LOST = 'The picture was lost, so the town goes on in words.';

export class Edge {
  readonly app: App; readonly towns: Towns; readonly panel: Panel; readonly others: Others; door: Door | null = null;
  private deferred: (() => boolean) | null;
  /** `idle` is for a town somebody only wants to look at: a test, a picture, a link to one moment. There is no way in then, and nobody's own towns are touched. */
  constructor(app: App, idle: boolean, deferred: (() => boolean) | null = null) {
    this.deferred = deferred;
    this.app = app; this.towns = new Towns(app, idle); this.others = new Others(app); this.others.onchange = () => { this.towns.touch(); void this.call(); };
    this.panel = new Panel(app, {
      settings: likes(app, { choose: m => this.choose(m), canDraw: () => this.canDraw, again: () => this.redraw() }),
      histories: { ...this.others.section(f => void this.leap(f), () => void this.anew()), aside: () => this.name },
      keepsakes: keepsakes(app), town: saves(app, this.towns, (f, fresh, note) => { void this.enter(f, fresh); this.also(note); }),
    }, () => this.said); this.panel.hold = () => this.gone.open;
    app.doors.pause = () => { this.panel.show(); void this.call(); }; app.doors.histories = () => this.panel.show('histories'); app.doors.keepsakes = () => this.panel.show('keepsakes');
    this.towns.onkept = () => {
      this.panel.refresh();
      if (this.strip && this.savingNote && this.towns.trouble === 'none') {
        // If somebody is tabbing to "Take it with you", leave that button
        // under their hand and replace the warning with the new status.
        this.savingNote = false;
        if (this.strip.contains(document.activeElement)) this.strip.querySelector('p')!.textContent = this.towns.status();
        else this.quiet();
      }
    };
    this.towns.ontrouble = why => {
      if (!this.door?.open) { this.notice(why, ['Take it with you', () => void this.take()]); this.savingNote = true; }
    };
    this.towns.onelsewhere = () => { if (!this.door?.open) this.elsewhere(); };
    this.listen(); this.watch(); this.keys();
  }
  private name = '';
  /** What the history we are in is called. Asked for when somebody might look. */
  private async call() { this.name = await this.others.here(); this.panel.refresh(); }

  // ---- what was just said
  private said: Heard[] = []; private at: Frame | null = null; private from = 0; private fresh = false;
  private add(h: Heard) { this.said.push(h); if (this.said.length > 240) { this.said.splice(0, 80); this.from = Math.max(0, this.from - 80); } }
  /** All of one turn, said out loud or not. On the page it is there at once, and so is whatever was said before somebody came back. */
  private whole(f: Frame) { const name = (p: number) => f.people[p]?.first ?? 'Somebody', you = name(f.view.who); this.said.length = this.from; for (const l of [...linesOf(f.view.beats, name), ...(f.view.pair ? pairOf(f.view.pair) : [])]) if (l.kind !== 'time' && l.kind !== 'card') this.add({ kind: l.kind, text: l.text, ...(l.who ? { who: l.who, mine: l.who === you } : {}), ...(l.via ? { via: l.via } : {}) }); }
  private listen() {
    const app = this.app, before = app.onframe;
    app.onframe = (f, a) => { before(f, a); if (f === this.at) return; this.at = f; if (a) this.add({ kind: 'did', text: told(a.say, 'you', a.on) }); else this.said.length = 0; this.from = this.said.length; if (!app.drawn || (!a && !this.fresh)) this.whole(f); this.fresh = false; };
    this.listenToStage();
  }
  private listenToStage() {
    const c = this.app.captions;
    // On the stage a line counts once somebody has said it.
    if (c) { const note = c.note.bind(c); c.note = s => { note(s); this.add(s); }; }
  }

  // ---- going somewhere
  /** `fresh` is a beginning, and is played from its first moment. Anything else is a town you walk back into. */
  private async enter(f: Frame, fresh: boolean) { const app = this.app; if (!fresh) return app.leap(f); app.performer?.stop(); if (app.drawn) await app.curtain.fade(1, .6); this.fresh = true; return app.begin(f, true); }
  private async leap(go: Promise<Frame>) { try { await this.enter(await go, false); } catch (e) { console.error(e); this.notice('That one could not be opened, so nothing was changed.'); } }
  /** Another go at the first evening. It grows from the very beginning, so nothing that has happened is lost. */
  private async anew() { this.app.performer?.stop(); await this.enter(await this.others.visit(() => this.app.link.ask({ k: 'fork', at: 0, from: 'a' })), true); }
  private async take() { const r = await this.towns.file(); if (r.ok) handOver(r.file, r.name); else this.notice(r.why); }
  /** Let the town move, unheard, until it can be seen. Then it stops again, if something is still in front of it. */
  private async stir(f: Frame, behind: () => boolean) { const app = this.app; app.setDown(false); app.sound.rest(); await app.leap(f); await lit(); if (behind()) app.setDown(true); }

  /** They left while something was still being told, so it is told from its beginning. */
  private async rest(b: Extract<Back, { ok: true }>) { const app = this.app, a = b.prev?.frame.view.acts.find(x => x.id === b.prev!.did); if (!b.prev || app.frame !== b.prev.frame) return; app.setDown(false); if (a && app.drawn) await app.tell(b.frame, a); else await this.enter(b.frame, false); }

  // ---- watching and reading
  private get canDraw() { return !!(this.app.stage || this.deferred) && !this.lost; }
  /** Starting in words leaves the stage unbuilt. Only the first request to watch can create it. */
  private watchHere(): boolean {
    const app = this.app;
    if (this.deferred) {
      const light = this.deferred;
      this.deferred = null;
      if (!light()) { app.wear(); if (this.panel.open) this.panel.go('settings'); return false; }
      this.listenToStage();
    }
    if (!this.canDraw) return false;
    lend(null); app.settings.mode = 'stage'; app.wear();
    return true;
  }
  private choose(mode: Settings['mode']) {
    this.quiet();
    if (mode === 'read') { lend(null); this.words(); }
    else if (this.watchHere() && this.app.frame) void this.stir(this.app.frame, () => this.panel.open);
  }
  /** From here on, the page. It opens at whatever has just happened. */
  private words() { const app = this.app; app.performer?.stop(); app.settings.mode = 'read'; app.wear(); if (this.at) this.whole(this.at); const r = app.reader.root; r.scrollTop = r.scrollHeight; }

  // ---- when the picture goes
  private lost = false;
  private watch() {
    const app = this.app, c = app.canvas; let t: ReturnType<typeof setTimeout> | undefined;
    // Phones take the picture away and give it back a moment later. Only when it stays away do the words take over.
    c.addEventListener('webglcontextlost', () => { this.lost = true; clearTimeout(t); t = setTimeout(() => { if (!this.lost || !app.drawn) return; lend(app.settings.mode); this.words(); if (!this.door?.open) this.notice(LOST, ['Try drawing it again', () => this.redraw()]); }, 1200); });
    c.addEventListener('webglcontextrestored', () => { this.lost = false; });
    app.link.ontrouble = e => { console.error(e); this.notice(`Something went wrong in the town just now.${this.towns.at ? ' It is kept as it was a moment before.' : ''}`, ['Open it again', () => location.reload()]); };
  }
  /** In place if the picture has come back, and from the door if it has not. */
  private redraw() {
    const app = this.app; if (app.stage && !this.lost) { this.choose('stage'); return; } lend(null); app.settings.mode = 'stage'; app.wear();
    if (this.towns.trouble === 'none' || !app.frame?.length) location.reload(); else this.notice(`${this.towns.why} Drawing it again means opening the page again, so take the town with you first.`, ['Take it with you', () => void this.take()], ['Open the page again', () => location.reload()]);
  }

  // ---- things that have to be said while somebody is playing
  private strip: HTMLElement | null = null; private savingNote = false;
  notice(text: string, ...does: [string, () => void][]) { this.quiet(); const d = this.strip = el('div', 'notice'), row = el('div', 'does'); d.setAttribute('role', 'status'); for (const [t, go] of does) row.append(button('act', t, () => { this.quiet(); go(); })); row.append(button('act', 'All right', () => this.quiet())); d.append(el('p', '', text), row); (this.door?.open ? document.body : this.app.ui).append(d); }
  quiet() { this.strip?.remove(); this.strip = null; this.savingNote = false; }
  /** What there is to say about a town that has just been opened, if it is news. That a copy is only in this tab was said where it was picked. */
  private also(note?: string) { if (note && note !== WORDS.held) this.notice(note); }
  /** Another tab has the town. This one stops, and stays where it was until somebody says otherwise. */
  private gone = el('dialog', 'gone');
  private elsewhere() {
    const d = this.gone, no = el('p', 'small'), said = el('p', '', WORDS.elsewhere); no.setAttribute('role', 'status'); this.quiet();
    d.replaceChildren(said, button('yes', 'Play here', async () => { await this.towns.open(); const r = await this.towns.resume(); if (!r.ok) { no.textContent = r.why; return; } this.towns.play(true); d.close(); if (this.panel.open) this.panel.carryOn(() => this.enter(r.frame, false)); else { this.app.setDown(false); void this.enter(r.frame, false); } this.also(r.note); }), no);
    if (!d.isConnected) { d.setAttribute('aria-label', 'Open in another tab'); d.addEventListener('cancel', e => e.preventDefault()); d.addEventListener('close', () => { if (this.towns.taken) this.elsewhere(); }); document.body.append(d); } this.app.setDown(true); if (!d.open) d.showModal();
  }

  // ---- keys and buttons, where nobody else is listening for them
  private keys() {
    const app = this.app; if (!app.input) {
      // On a machine without a picture there is no head to turn, and so nobody listening to the keyboard.
      window.addEventListener('keydown', e => { if (app.input || app.down || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement | null)?.closest?.('input,textarea,select,dialog')) return; if (app.reader.key(e)) e.preventDefault(); else if (e.key === 'Escape') { e.preventDefault(); app.ondoor(null); } });
      for (const t of ['pointerdown', 'keydown'] as const) window.addEventListener(t, () => void app.sound.unlock(), { once: true, capture: true });
    }
    new Pad(() => this.gone.open ? this.gone : this.panel.open ? this.panel.box : this.door?.open ? this.door.root : null, () => { if (this.panel.open) this.panel.back(); }, () => { if (this.gone.open || this.door?.open) return; if (this.panel.open) this.panel.carryOn(); else app.ondoor(null); });
  }

  // ---- the door
  async comeIn(): Promise<void> {
    const door = this.door = new Door(this.app), trouble = await this.towns.open(), list = await this.towns.list().catch((): Entry[] => []), auto = list.find(e => e.slot === 'auto'), note = trouble === 'none' ? undefined : WORDS[trouble]; this.settle();
    if (auto?.good) await this.back(door, auto, list, note); else this.first(door, list, note ?? auto?.why);
  }
  /** Once there is something to lose, the browser is asked not to clear it away by itself. Most decide without a word. One puts a question to the player, so there it waits until they ask for it. */
  private settle() { if (ASKS) return; const ask = () => { if (!this.towns.at) return; removeEventListener('pointerup', ask); removeEventListener('keyup', ask); void this.towns.stay(); }; addEventListener('pointerup', ask); addEventListener('keyup', ask); }
  private begun() { playing(true); this.towns.play(true); }
  private note(given?: string): string | undefined { return [this.canDraw ? '' : WORDLESS, given ?? ''].filter(Boolean).join(' ') || undefined; }
  /** Words instead of pictures, or the other way about. A browser that cannot draw is offered another try. */
  private other(go: () => unknown, returning = false): Way {
    const app = this.app; if (!this.canDraw) return { text: 'Try drawing it again', go: () => this.redraw() };
    return app.drawn ? { text: 'Read it instead of watching it', go: () => { lend(null); this.words(); app.reader.root.scrollTop = 0; return go(); } } : { text: 'Watch it instead of reading it', go: async () => {
      // The saved town may already have been opened as words behind the door.
      await this.rising;
      const back = returning && app.frame;
      if (this.watchHere()) {
        if (back) await this.stir(back, () => !!this.door?.open);
      } else this.notice(WORDLESS);
      return go();
    } };
  }

  /** Somebody new. The evening gets itself ready while they look at the name of it. */
  private first(door: Door, list: Entry[], note?: string) {
    const app = this.app, before = list.find(e => e.slot === 'before' && e.good), ready = this.towns.fresh(FIRST); let played = false;
    const play = async (f: Frame) => { if (played) return; played = app.drawn; await this.enter(f, true); };
    void ready.then(play).then(() => void startOffline()); void ready.then(() => set(app)).then(() => { if (door.open && app.drawn) app.stage!.render(); });
    const draw = (said?: string) => this.show(door, { note: said, first: { text: 'Begin the evening', go }, more: before ? [this.earlier(door, before, draw)] : [], other: this.other(go) });
    const go = async () => { const f = await ready; try { await this.towns.aside(); } catch (e) { draw((e as Error).message); return; } void play(f); this.begun(); await door.lift(true); }; draw(note);
  }
  private show(door: Door, w: Parameters<Door['show']>[0]) { door.show({ ...w, note: this.note(w.note) }); }
  private earlier(door: Door, e: Entry, say: (why: string) => void): Way { return { text: 'The town before this one', aside: placeLine(e.reminder), go: async () => { await this.rising; const r = await this.towns.go('before'); if (!r.ok) { say(r.why); return; } this.begun(); if (this.app.drawn) await this.stir(r.frame, () => false); else await this.enter(r.frame, false); await door.lift(false); this.app.sound.wake(); this.also(r.note); } }; }

  /** The place somebody left, on its way up. Nothing else may move the town until it is there. */
  private rising: Promise<unknown> = Promise.resolve();
  /** A new version coming in. Whoever wants to come in just then waits until that is decided. */
  private turning: Promise<unknown> = Promise.resolve();
  /** A page that is still here some time after it should have gone has been forgotten by the browser on the way. Then it is asked once more. */
  private again() { const go = () => location.reload(); for (const s of [6, 20]) setTimeout(go, s * 1000); this.turning = new Promise(() => {}); go(); }
  /** Somebody coming back. The place they left is already there behind the words. */
  private async back(door: Door, auto: Entry, list: Entry[], note?: string) {
    const app = this.app, there = await this.towns.busy(); let up: Promise<Back> | null = null;
    const mystery: Way = { text: 'A saved mystery', go: async () => { await go(); app.doors.bench?.(null); } }; let asks = false;
    const raise = (): Promise<Back> => up ??= this.towns.resume().then(async b => { if (b.ok) { if (b.frame.asks && app.doors.bench && !asks) { asks = true; door.add(mystery); } await (app.drawn ? this.stir(b.prev?.frame ?? b.frame, () => door.open) : this.enter(b.frame, false)); door.lit(); } return b; });
    const open = async (): Promise<Back> => { await this.turning; if (this.towns.taken) { up = null; await this.towns.open(); } const b = await raise(); if (!b.ok) { up = null; draw(b.why); } return b; };
    const go = async () => { const b = await open(); if (!b.ok) return; this.begun(); void this.rest(b); await door.lift(false); this.also(b.note); };
    const draw = (said?: string) => {
      const r = auto.reminder, more: Way[] = [{ text: 'The first evening again', go: async () => { if (!(await open()).ok) return; this.begun(); void this.anew(); await door.lift(true); } }], before = list.find(e => e.slot === 'before' && e.good && !(e.id === auto.id && e.turn === auto.turn));
      if (asks) more.push(mystery); if (before) more.push(this.earlier(door, before, draw));
      this.show(door, { where: placeLine({ ...r, when: '' }), when: [r.when && r.when + '.', r.did].filter(Boolean).join(' '), note: said, first: { text: 'Go on', go }, more, other: this.other(go, true) });
    };
    draw(there ? 'It is open in another tab. That one will stop if you go on here.' : note); void startOffline();
    // A new version may have been waiting for a moment when nobody is in the middle of anything. This is one.
    // It says no while any other page has the game open, and right after a reload the page that was here before may still count as one. So it is asked a few times.
    let asking = false; const fresh = async () => {
      if (asking) return; asking = true;
      for (const wait of [0, 400, 1500, 4000]) { if (wait) await new Promise(n => setTimeout(n, wait)); const s = offlineState(); if (s !== 'update' && s !== 'behind' || !door.open || !door.untouched || this.lately()) break; if (s === 'behind' || await (this.turning = takeUpdate(() => door.open && door.untouched))) { this.lately(true); this.again(); return; } }
      asking = false;
    }; onOffline(() => void fresh()); void fresh(); if (!there) { this.rising = raise().catch(() => {}); await this.rising; }
  }
  /** One reload is enough, or two if the browser was slow to change over. If there is still something new after that, something else is wrong. */
  private lately(now = false): boolean { try { const k = named('updated'), t = Date.now(), last = (sessionStorage.getItem(k) ?? '').split(' ').map(Number).filter(v => t - v < 60_000); if (now) sessionStorage.setItem(k, [...last, t].join(' ')); return last.length > 1; } catch { return true; } }
}
