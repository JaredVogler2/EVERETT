// What you meet when you put the game down: the town, stopped where you left
// it, the last few things anybody said, and a way to carry on. Everything else
// is one step further in and never two.
import { clockText } from '../../core/clock.ts';
import { dress, type Shown } from '../captions.ts';
import type { App } from '../app.ts';
import { button, el, id, reach, Steps } from './edge.ts';
import { dayText, upper, whereText } from './say.ts';

export type Place = 'settings' | 'histories' | 'keepsakes' | 'town';
export interface Section {
  name: string;
  /** Said beside the name, if there is anything to say before going in. */
  aside?: () => string;
  /** Fills a page. What it returns is called when the page is left. */
  fill: (page: HTMLElement, panel: Panel) => void | (() => void);
}
/** Something that was said, or something you did. */
export type Heard = Shown | { kind: 'did'; text: string; who?: string };
const VIA: Record<string, string> = { far: 'some way off', radio: 'on the radio', phone: 'on the phone', page: 'written down', wall: 'through the wall', low: 'quietly' };

export class Panel {
  readonly box = el('dialog', 'down'); private app: App; private sections: Record<Place, Section>; private heard: () => readonly Heard[]; private steps: Steps;
  private head = el('header', 'down-head'); private lines = el('div', 'down-lines'); private list = el('nav', 'down-list'); private page = el('section', 'down-page');
  private at: Place | null = null; private straight = false; private from: Element | null = null; private leave: (() => void) | void = undefined; private escape: (() => boolean) | null = null;
  /** The town may only be picked up again if nothing else is keeping it down. */
  hold: () => boolean = () => false;
  constructor(app: App, sections: Record<Place, Section>, heard: () => readonly Heard[]) {
    this.app = app; this.sections = sections; this.heard = heard; this.steps = new Steps(left => { if (!this.open) return; if (left < 1) this.shut(); else this.first(); });
    this.box.append(this.head, this.lines, this.list, this.page); document.body.append(this.box);
    // At double size the transcript can have a second scroll area around it.
    // Keep the whole box in reach when a keyboard user turns the screen.
    const reveal = () => {
      const box = this.lines.lastElementChild;
      if (box && box === document.activeElement && box.matches(':focus-visible')) box.scrollIntoView({ block: 'nearest' });
    };
    this.lines.addEventListener('focusin', reveal); window.addEventListener('resize', reveal);
    this.box.addEventListener('cancel', e => { if (e.target !== this.box) return; e.preventDefault(); this.back(); }); this.box.addEventListener('close', () => this.closed());
    // Left to the browser, Escape closes all of it at once every so often, however far in somebody is.
    window.addEventListener('keydown', e => { if (!this.open || e.key !== 'Escape' || e.isComposing || this.hold()) return; e.preventDefault(); e.stopImmediatePropagation(); this.back(); }, true);
    // The town is still there behind it. Touching it is as good as saying so.
    this.box.addEventListener('click', e => { if (e.target === this.box && e.detail) this.carryOn(); });
  }
  get open() { return this.box.open; }
  /** Put the game down. `place` goes straight to one page, and then Back goes straight back to the town. */
  show(place?: Place) {
    if (this.open) { if (place) this.go(place); return; } const f = this.app.frame; if (!f) return; this.from = document.activeElement; this.app.setDown(true);
    const v = f.view, who = f.people[v.who]?.first ?? '', where = whereText(v.stage.place, v.stage.you.mark), h = el('h2', '', clockText(v.t)), p = el('p', 'down-place', `${who ? who + (where ? `, ${where}` : '') : upper(where)}. ${dayText(v.t)}.`);
    this.head.replaceChildren(h, p, button('yes', 'Carry on', () => this.carryOn())); this.box.setAttribute('aria-labelledby', `${id(h)} ${id(p)}`);
    this.tell(); this.list.setAttribute('aria-label', 'Other things'); this.list.replaceChildren(...(Object.entries(this.sections) as [Place, Section][]).map(([k, s]) => { const b = button('row', '', () => this.go(k)), a = el('span', 'aside', s.aside?.() ?? ''); b.dataset.go = k; b.append(el('span', '', s.name), a); return b; }));
    this.straight = !!place; this.box.dataset.at = ''; this.page.replaceChildren(); this.box.showModal(); if (place) this.go(place); else { this.steps.to(1); this.box.scrollTop = 0; this.head.querySelector<HTMLElement>('.yes')!.focus({ preventScroll: true }); }
  }
  /** The last things anybody said, oldest first, and open at the end. */
  private tell() {
    const said = this.heard().slice(-60), h = el('h3', '', 'Just now'), box = el('div', 'down-said'), story = el('div', 'transcript'); box.append(story); this.lines.replaceChildren(h, box); this.lines.hidden = !said.length; box.tabIndex = 0; box.setAttribute('role', 'region'); box.setAttribute('aria-labelledby', id(h));
    for (const s of said) { const p = el('p', 'said ' + s.kind + ('mine' in s && s.mine ? ' mine' : '')); if ((s.kind === 'say' || s.kind === 'note') && s.who) { const how = 'via' in s && s.via && VIA[s.via]; p.append(el('b', '', s.who + (how ? ` (${how})` : '')), ' '); } const t = el('span'); dress(t, s.text); p.append(t); story.append(p); }
  }
  /** What a row says about itself may have changed while it was open. */
  refresh() { if (this.open) for (const b of this.list.querySelectorAll<HTMLElement>('.row')) { const s = this.sections[b.dataset.go as Place].aside?.() ?? '', a = b.querySelector('.aside')!; if (a.textContent !== s) a.textContent = s; } }

  // ---- in and out
  go(place: Place) {
    this.leave?.(); this.escape = null; this.at = place; this.box.dataset.at = place; const s = this.sections[place], h = el('h2', '', s.name); h.tabIndex = -1; this.page.setAttribute('aria-labelledby', id(h)); this.page.replaceChildren(button('back', 'Back', () => this.back()), h); for (const b of this.list.querySelectorAll<HTMLElement>('.row')) if (b.dataset.go === place) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    this.leave = s.fill(this.page, this); this.steps.to(this.straight ? 1 : 2); this.page.scrollTop = this.box.scrollTop = 0; h.focus({ preventScroll: true });
  }
  private first() { const was = this.at; this.leave?.(); this.leave = undefined; this.escape = null; this.at = null; this.box.dataset.at = ''; this.page.replaceChildren(); this.refresh(); this.steps.to(1); const b = this.list.querySelector<HTMLElement>(`[data-go="${was}"]`); b?.removeAttribute('aria-current'); b?.focus(); }
  /** One step out: a question that is open, then a page, then the whole of it. */
  back() { if (this.escape?.()) return; if (this.at && !this.straight) this.first(); else this.carryOn(); }
  /** While something small is open on a page, such as a name being typed, going back closes that first. */
  within(close: (() => boolean) | null) { this.escape = close; }
  /** Pick the game up again. `then` is somewhere else to be, if it is not to go on from here. */
  private after: (() => unknown) | null = null;
  carryOn(then?: () => unknown) { this.after = then ?? null; this.shut(); }
  private shut() { if (this.open) this.box.close(); }
  private closed() {
    this.leave?.(); this.leave = undefined; this.escape = null; this.at = null; this.page.replaceChildren(); this.steps.to(0); const then = this.after; this.after = null; if (!this.hold()) this.app.setDown(false);
    const was = this.from; this.from = null; if (then) then(); else if (was instanceof HTMLElement && was !== document.body && was.getClientRects().length) was.focus({ preventScroll: true }); else if (!this.app.drawn) this.app.reader.root.focus({ preventScroll: true });
  }
  /** Keep whatever is being touched where it is while the page around it changes size. */
  steady(e: HTMLElement, change: () => void) { const at = e.getBoundingClientRect().top; change(); const by = e.getBoundingClientRect().top - at; for (const s of [this.page, this.box]) if (s.scrollHeight > s.clientHeight + 1) { s.scrollTop += by; break; } }
  /** After something on the page has gone, the nearest thing that is left takes the focus. */
  settle(near: HTMLElement | null) { if (document.activeElement && document.activeElement !== document.body && this.box.contains(document.activeElement)) return; const to = near?.isConnected ? near : reach(this.page)[0]; to?.focus(); }
}
