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
    r.replaceChildren(r.querySelector('h1') ?? el('h1', '', 'EVERETT'), this.words, this.wait); if (!r.isConnected) document.body.append(r); document.documentElement.classList.add('door'); app.setDown(true);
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

  /** Until the town says its own name. However short that is, it is not missed. */
  private async name(ms = 60_000) { let said = named(); const o = new MutationObserver(() => { said ||= named(); }), t = performance.now(); o.observe(this.app.ui, { subtree: true, attributes: true, attributeFilter: ['class'] }); while (this.app.drawn && !said && performance.now() - t < ms) await rest(50); o.disconnect(); }
  /** Into the town. `titled` is when the town is about to say its own name, in the same place and at the same size. */
  async lift(titled: boolean): Promise<void> {
    if (!this.open) return; this.open = false; const r = this.root, app = this.app, html = document.documentElement, still = app.still; r.classList.add('going'); app.setDown(false); const here = document.activeElement; if (here instanceof HTMLElement && r.contains(here)) here.blur();
    if (titled && app.drawn) { r.classList.remove('lit'); this.slowly(); await this.name(); this.soon(); html.classList.remove('door'); r.classList.add('named'); await rest(still ? 60 : 1700); }
    else { html.classList.remove('door'); r.classList.add('lifting'); await rest(still ? 60 : 600); }
    r.remove(); if (!app.drawn) { app.reader.root.tabIndex = -1; app.reader.root.focus({ preventScroll: true }); }
  }
}
/** Is the town saying its own name? */
const named = (): boolean => !!document.querySelector('.card.over.on');
/** The picture has come all the way up. Or it has had long enough. */
export async function lit(ms = 6000): Promise<void> { const t = performance.now(); while (look.uFade.value > .02 && performance.now() - t < ms) await rest(50); }
/** The first evening is ready to be seen, and all that is left is to raise the lights. */
export async function set(app: App, ms = 60_000): Promise<void> { const t = performance.now(); while (app.drawn && !named() && performance.now() - t < ms) await rest(80); }
