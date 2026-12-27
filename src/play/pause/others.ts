// Every history there is, in words a person would use: whose life it has come
// to, when, and the one thing somebody did differently. Nothing here has a
// number, and the first one is always there.
import type { App } from '../app.ts';
import type { Frame, History } from '../host.ts';
import type { About } from './facts.ts';
import { button, el } from './edge.ts';
import type { Panel, Section } from './panel.ts';
import { lifeLine, nameOf, partingLine } from './say.ts';

const NTH = ['', '', 'the second time', 'the third time', 'the fourth time', 'the fifth time'];
export class Others {
  private app: App; private known = new Map<string, About>(); private gone = new Set<string>(); private list: History[] = [];
  /** Something was named or let go of. */ onchange: () => void = () => {};
  constructor(app: App) { this.app = app; }
  /** What is known holds until one of the two histories it is about has moved on. */
  private key(h: History): string { return `${h.id}:${h.length}|${h.from ? `${h.from.id}:${this.list.find(x => x.id === h.from!.id)?.length}` : ''}`; }
  private async about(h: History): Promise<About> { const k = this.key(h); let a = this.known.get(k); if (!a) { a = await this.app.link.ask({ k: 'about', id: h.id }); this.known.set(k, a); } return a; }
  /** Two histories may be told apart by the same thing. */
  private names(): Map<string, string> { const seen = new Map<string, number>(), out = new Map<string, string>(); for (const h of this.list) { const s = nameOf(h, this.known.get(this.key(h))), n = (seen.get(s) ?? 0) + 1; seen.set(s, n); out.set(h.id, n > 1 && !h.name ? `${s}, ${NTH[n] ?? 'once more'}` : s); } return out; }
  /** What the one we are in is called, if that is known already. */
  async here(): Promise<string> { this.list = await this.app.link.ask({ k: 'histories' }); const h = this.list.find(x => x.here); if (!h || this.list.length < 2) return ''; await this.about(h).catch(() => {}); return this.names().get(h.id) ?? ''; }
  get many(): boolean { return this.list.length - this.gone.size > 1; }

  /** Go and be somewhere else. If nothing was ever done in the one being left, it was only a door held open, and it closes. */
  async visit(go: () => Promise<Frame>): Promise<Frame> {
    const was = (await this.app.link.ask({ k: 'histories' })).find(h => h.here), to = await go();
    if (was?.from && !was.name && was.waiting && to.here !== was.id) {
      await this.app.link.ask({ k: 'drop', id: was.id, onlyIfWaiting: true }).catch(() => {});
    }
    return to;
  }
  /** What was let go of really goes when the page is left. Until then it can be put back. */
  private async sweep() { const ids = [...this.gone]; this.gone.clear(); for (const id of ids) await this.app.link.ask({ k: 'drop', id }); if (ids.length) this.onchange(); }

  section(leap: (f: Promise<Frame>) => void, anew: () => void): Section {
    return { name: 'Other histories', fill: (page, panel) => {
      let left = false; const box = el('ul', 'histories'); page.append(box); const draw = () => { if (!left) this.draw(box, panel, leap); };
      void this.app.link.ask({ k: 'histories' }).then(async l => { this.list = l; draw(); for (const h of l) { if (left) return; try { await this.about(h); } catch (e) { console.warn(e); } draw(); } });
      const more = el('div', 'part'); more.append(button('act', 'The first evening again', () => panel.carryOn(anew)), el('p', 'small', 'It becomes a history of its own. This one stays as it is.')); if (this.app.frame && (this.app.frame.length || this.app.frame.here !== 'a')) page.append(more);
      return () => { left = true; void this.sweep(); };
    } };
  }
  private draw(box: HTMLElement, panel: Panel, leap: (f: Promise<Frame>) => void) {
    const names = this.names(), focus = (document.activeElement as HTMLElement | null)?.closest('li'), was = focus?.dataset.key, which = focus && document.activeElement?.className; if (box.querySelector('form')) return;
    box.replaceChildren(...this.list.map(h => {
      const li = el('li', h.here ? 'here' : ''), a = this.known.get(this.key(h)), name = names.get(h.id)!; li.dataset.key = h.id; li.append(el('h3', '', name)); if (this.gone.has(h.id)) { li.className = 'let-go'; const p = el('p', '', 'Let go of. '); p.append(button('act back-again', 'Put it back', () => { this.gone.delete(h.id); this.draw(box, panel, leap); box.querySelector<HTMLElement>(`[data-key="${h.id}"] button`)?.focus(); })); li.append(p); return li; }
      if (a) { li.append(el('p', '', lifeLine(a))); const parted = h.from ? partingLine(a, names.get(h.from.id) ?? 'The first one') : ''; if (parted) li.append(el('p', 'small', parted)); }
      const does = el('div', 'does'); if (h.here) does.append(el('p', 'small', 'You are here.')); else does.append(button('act go', 'Go there', () => panel.carryOn(() => leap(this.visit(() => this.app.link.ask({ k: 'visit', id: h.id }))))));
      does.append(button('act name', 'Name it', () => this.rename(li, h, name, panel, () => this.draw(box, panel, leap))));
      // The first one, the one we are in, and any that another one grew out of have to stay.
      if (!h.here && h.from && !this.list.some(x => x.from?.id === h.id && !this.gone.has(x.id))) does.append(button('act let', 'Let it go', () => { this.gone.add(h.id); this.draw(box, panel, leap); box.querySelector<HTMLElement>(`[data-key="${h.id}"] button`)?.focus(); }));
      for (const b of does.querySelectorAll('button')) b.setAttribute('aria-label', `${b.textContent}: ${name}`); li.append(does); return li;
    }));
    if (was) box.querySelector<HTMLElement>(`[data-key="${was}"] .${(which || 'act').split(' ').pop()}`)?.focus({ preventScroll: true });
  }
  private rename(li: HTMLElement, h: History, name: string, panel: Panel, over: () => void) {
    const form = el('form', 'naming'), l = el('label', '', 'What should it be called?'), box = el('input'), does = el('div', 'does'); box.type = 'text'; box.maxLength = 60; box.value = name; box.autocomplete = 'off'; box.enterKeyHint = 'done'; l.append(box); const all = li.parentElement!, end = (): boolean => { panel.within(null); form.remove(); over(); all.querySelector<HTMLElement>(`[data-key="${h.id}"] .name`)?.focus(); return true; };
    const keep = el('button', 'act', 'Keep that name'); keep.type = 'submit'; does.append(keep, button('act', 'Leave it', end)); form.append(l, does); form.addEventListener('submit', e => { e.preventDefault(); const to = box.value.trim().replace(/\s+/g, ' '); void this.app.link.ask({ k: 'rename', id: h.id, name: to === name && !h.name ? '' : to }).then(x => { this.list = x; this.onchange(); end(); }); });
    li.querySelector('.does')!.replaceWith(form); panel.within(end); box.focus(); box.select();
  }
}
