// The whole game as words. For anyone who would rather read it, for a screen
// reader, for a machine that cannot draw, and for playing with the sound off
// on a bus. Same rules, same choices, nothing left out.
import type { Act } from '../core/scene.ts';
import type { Frame } from './host.ts';
import { linesOf, priceOf, type Line } from './print.ts';
import { dress } from './captions.ts';
import { Strike } from './strike.ts';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const VIA: Record<string, string> = { far: 'some way off', radio: 'on the radio', phone: 'on the phone', page: 'written down', wall: 'through the wall', low: 'quietly' };
export class Reader {
  readonly root = el('main', 'read'); private page = el('div', 'read-page'); private acts = el('div', 'read-acts'); private frame: Frame | null = null; private strike: Strike | null = null; private clock = 0;
  onact: (a: Act, p?: unknown) => Promise<void> = async () => {}; ondoor: (a: Act) => void = () => {}; onstrike: (a: Act, n: number) => void = () => {};
  constructor(root: HTMLElement) { this.root.hidden = true; this.page.setAttribute('role', 'log'); this.page.setAttribute('aria-live', 'polite'); this.acts.setAttribute('role', 'group'); this.acts.setAttribute('aria-label', 'What you could do'); this.root.append(this.page, this.acts); root.append(this.root); }
  get open() { return !this.root.hidden; }
  show(on: boolean) { this.root.hidden = !on; }
  clear() { this.page.textContent = ''; }
  private line(l: Line, you: string): HTMLElement {
    if (l.kind === 'card') { const [a, b] = l.text.split('\n'), h = el('h2', 'r-card', a); if (b) h.append(el('small', '', b)); return h; }
    const p = el('p', 'r-' + l.kind); if (l.kind === 'say') { p.append(el('b', l.who === you ? 'mine' : '', l.who + (l.via && VIA[l.via] ? ` (${VIA[l.via]})` : '') + ': ')); const s = el('span', ''); dress(s, l.text); p.append(s); } else dress(p, l.text); return p;
  }
  /** Add what just happened and what could be done about it. */
  add(f: Frame, chosen?: Act) {
    this.frame = f; const you = f.people[f.view.who]?.first ?? '', name = (p: number) => f.people[p]?.first ?? 'Somebody'; if (chosen) this.page.append(el('p', 'r-did', chosen.say));
    let at: HTMLElement | null = null; for (const b of f.view.beats) {
      if (b.b === 'cut') { const h = el('h2', 'r-cut', name(b.who)); at ??= h; this.page.append(h); }
      for (const l of linesOf([b], name)) { const last = this.page.lastElementChild; if (l.kind === 'time' && last?.className === 'r-time') last.remove(); const e = this.line(l, you); at ??= e; this.page.append(e); }
    }
    while (this.page.childElementCount > 500) this.page.firstElementChild!.remove(); this.offer(f.view.acts); (at ?? this.page.lastElementChild)?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  private offer(acts: readonly Act[]) {
    this.acts.textContent = ''; this.strike = null; acts.forEach((a, i) => {
      const b = el('button', 'r-act' + (a.weigh ? ' weigh' : '') + (a.meta ? ' meta' : '')); b.type = 'button'; b.dataset.id = a.id; const price = priceOf(a); b.append(el('span', 'r-n', String(i + 1)), el('span', 'r-say', a.say)); if (price) b.append(el('span', 'r-cost', price)); if (a.aside) b.append(el('span', 'r-aside', a.aside)); if (a.off) { b.append(el('span', 'r-aside', a.off)); b.setAttribute('aria-disabled', 'true'); }
      b.addEventListener('click', () => this.choose(a)); this.acts.append(b);
    });
  }
  choose(a: Act) { if (a.off) return; if (a.meta) { this.ondoor(a); return; } if (a.play === 'bell' || a.play === 'knock') { this.play(a); return; } if (a.weigh) { this.weigh(a); return; } void this.onact(a); }
  key(n: number): boolean { const b = this.acts.querySelectorAll<HTMLButtonElement>('button')[n - 1]; if (!b) return false; b.click(); b.focus(); return true; }
  /** Once to take hold of it, once to mean it. */
  private weigh(a: Act) { this.acts.textContent = ''; const yes = el('button', 'r-act weigh held', a.say), no = el('button', 'r-act', 'Not yet'); yes.type = no.type = 'button'; yes.dataset.id = a.id + '!'; no.dataset.id = 'back'; yes.addEventListener('click', () => void this.onact(a)); no.addEventListener('click', () => { this.offer(this.frame!.view.acts); this.acts.querySelector<HTMLButtonElement>(`[data-id="${a.id}"]`)?.focus(); }); this.acts.append(yes, no); yes.focus(); }
  private play(a: Act) {
    this.acts.textContent = ''; const row = el('div', 'r-beats'), hit = el('button', 'r-act weigh held strike', a.play === 'bell' ? 'Pull' : 'Knock'), no = el('button', 'r-act', a.play === 'bell' ? 'Let go of the cord' : 'Leave it'); hit.type = no.type = 'button'; hit.dataset.id = a.id + '!'; no.dataset.id = 'back';
    const s = new Strike({ tool: a.play === 'bell' ? 'bell' : 'knock', onstrike: n => { row.append(el('i', 'r-beat')); no.hidden = true; this.onstrike(a, n); }, ondone: beats => { this.strike = null; void this.onact(a, { beats }); } }); this.strike = s;
    hit.addEventListener('pointerdown', e => { e.preventDefault(); s.press(performance.now()); }); hit.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); s.press(performance.now()); } }); hit.addEventListener('click', e => { if (e.detail === 0 && !s.begun) s.press(performance.now()); });
    no.addEventListener('click', () => { this.strike = null; this.offer(this.frame!.view.acts); }); this.acts.append(hit, no, row); hit.focus();
  }
  wait(on: boolean) { this.acts.classList.toggle('busy', on); }
  tick(ms: number) { this.clock = ms; this.strike?.tick(ms); }
}
