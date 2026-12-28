// The way in. Somebody new sees the name and one button. Somebody coming back
// sees the place they left, and going on is the first thing there is.
import { look } from '../../render/look.ts';
import type { App } from '../app.ts';
import { button, el, reach } from './edge.ts';

/** A way in, and what is said beside it. */
export interface Way { text: string; aside?: string; go: () => unknown }
export interface Welcome {
  /** Who and where, for somebody coming back. */
  where?: string;
  /** When it was, and the last thing they did. */
  when?: string;
  /** What the keeper has to say, in its own words. */
  note?: string;
  first: Way; more: Way[];
  /** Quietest of all: words instead of pictures, or the other way about. */
  other?: Way;
}
const rest = (ms: number) => new Promise<void>(n => { setTimeout(n, ms); });

export class Door {
  readonly root: HTMLElement; private app: App; private words = el('div', 'door-words'); private wait = el('p', 'door-wait'); private late: ReturnType<typeof setTimeout> | undefined;
  /** Nobody has touched anything yet, so the page may still be changed under them. */
  untouched = true; open = true;
  constructor(app: App) {
    this.app = app; const r = this.root = document.querySelector<HTMLElement>('#door') ?? el('main'); r.id = 'door'; this.wait.setAttribute('role', 'status');
    const delay = el('div', 'door-delay'); delay.append(this.wait);
    r.replaceChildren(r.querySelector('h1') ?? el('h1', '', 'EVERETT'), this.words, delay); if (!r.isConnected) document.body.append(r); document.documentElement.classList.add('door'); app.setDown(true, true);
    this.slowly();
    for (const t of ['pointerdown', 'keydown'] as const) window.addEventListener(t, () => { this.untouched = false; }, { once: true, capture: true });
    // There is one thing to do here, so the two keys everybody tries do it.
    window.addEventListener('keydown', e => { if (!this.open || e.repeat || (e.key !== 'Enter' && e.key !== ' ') || (e.target !== document.body && e.target !== document.documentElement)) return; const b = this.words.querySelector<HTMLElement>('.yes'); if (b) { e.preventDefault(); b.click(); } });
  }
  show(w: Welcome) {
    this.soon();
    const of: HTMLElement[] = []; if (w.where) of.push(el('p', 'door-where', w.where)); if (w.when) of.push(el('p', 'door-when', w.when)); if (w.note) of.push(el('p', 'door-note', w.note)); of.push(this.way(w.first, 'yes'));
    if (w.more.length) { const d = el('div', 'door-more'); for (const m of w.more) d.append(this.way(m, 'row')); of.push(d); } if (w.other) of.push(this.way(w.other, 'act'));
    const had = this.words.contains(document.activeElement); this.root.classList.toggle('known', !!w.where); this.words.replaceChildren(...of); if (w.where || had) this.words.querySelector<HTMLElement>('.yes')?.focus();
  }
  /** One more way in, that nobody could know of until the town was there. Whoever has their finger on another one keeps it. */
  add(w: Way) { this.words.querySelector('.door-more')?.firstElementChild?.after(this.way(w, 'row')); }
  private way(w: Way, cls: string): HTMLButtonElement {
    const b = button(cls, '', async () => {
      // A slow opening leaves time to reach the invisible second button
      // with Tab or a controller. Only one way in can own the town.
      if (!this.open || this.root.classList.contains('going')) return;
      this.root.classList.add('going'); this.words.inert = true; this.slowly();
      try { await w.go(); }
      finally { this.soon(); this.words.inert = false; this.root.classList.remove('going'); }
    });
    b.append(el('span', '', w.text)); if (w.aside) b.append(el('span', 'aside', w.aside)); return b;
  }
  /** Only said when there is something to wait for. */
  private slowly() { clearTimeout(this.late); this.late = setTimeout(() => { this.wait.textContent = 'Opening Bellwether…'; }, 1800); }
  private soon() { clearTimeout(this.late); this.wait.textContent = ''; }
  /** The place they left has come up behind the words. */
  lit() { this.root.classList.add('lit'); }
  get list(): HTMLElement[] { return reach(this.words); }

  /** The card can appear long before the first picture. Keep the river
   * and the wait message until the wheelhouse has some light. A pause,
   * a switch to words or a stalled renderer must still let us out. */
  private async firstLight() {
    const app = this.app, start = app.pulse.now;
    let last = start, moved = performance.now();
    while (app.drawn && !app.down && look.uFade.value > .75) {
      await rest(50);
      // Limit the wait in seconds of playback. Only use wall time to
      // detect a stopped clock on a page somebody is actually viewing.
      if (app.pulse.now - start >= 60) break;
      if (document.hidden || app.pulse.now !== last) { last = app.pulse.now; moved = performance.now(); }
      else if (performance.now() - moved >= 60_000) break;
    }
  }
  /** Into the town. `titled` is when the town is about to say its own name, in the same place and at the same size. */
  async lift(titled: boolean, read?: () => void): Promise<void> {
    if (!this.open) return; this.open = false; const r = this.root, app = this.app, html = document.documentElement, still = app.still; r.classList.add('going'); app.setDown(false); const here = document.activeElement; if (here instanceof HTMLElement && r.contains(here)) here.blur();
    if (titled && app.drawn) {
      r.classList.remove('lit'); this.slowly(); app.ui.inert = true;
      // The town has arrived. If the first draw takes a long time the
      // player can already use this very turn, without starting over.
      let book: HTMLButtonElement | undefined;
      const timer = read && setTimeout(() => {
        if (app.down || !app.drawn) return;
        book = button('act', 'Read the evening now', () => {
          if (app.drawn && !app.down) read();
        });
        // Enter and Space on this button belong to it, not to the scene.
        book.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
        this.wait.after(book);
      }, 8000);
      try { await this.firstLight(); }
      finally { clearTimeout(timer); book?.remove(); this.soon(); app.ui.inert = app.down; }
    }
    html.classList.remove('door');
    if (titled && app.drawn) { r.classList.add('named'); await rest(still ? 60 : 1700); }
    else { r.classList.add('lifting'); await rest(still ? 60 : 600); }
    r.remove(); if (!app.drawn && !app.down) { app.reader.root.tabIndex = -1; app.reader.root.focus({ preventScroll: true }); }
  }
}
/** The picture has come all the way up. Or it has had long enough. */
export async function lit(ms = 6000): Promise<void> { const t = performance.now(); while (look.uFade.value > .02 && performance.now() - t < ms) await rest(50); }
