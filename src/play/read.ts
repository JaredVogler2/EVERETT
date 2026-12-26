// The whole game as words. For anyone who would rather read it, for a screen
// reader, for a machine that cannot draw, and for playing with the sound off
// on a bus. Same rules, same choices, nothing left out.
import type { Act } from '../core/scene.ts';
import type { Frame } from './host.ts';
import { linesOf, pairOf, priceOf, type Line } from './print.ts';
import { dress } from './captions.ts';
import type { Sound } from '../audio/types.ts';
import { Grip, isDoor } from './grip.ts';
import { toyFor } from './toys.ts';
import { sign } from './signs.ts';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const VIA: Record<string, string> = { far: 'some way off', radio: 'on the radio', phone: 'on the phone', page: 'written down', wall: 'through the wall', low: 'quietly' };
export class Reader {
  readonly root = el('main', 'read'); private page = el('div', 'read-page'); private acts = el('div', 'read-acts'); private frame: Frame | null = null; private grip = new Grip('grip r-grip'); private beats = el('div', 'r-beats'); private last = 0; sound: Sound | null = null;
  onact: (a: Act, p?: unknown) => Promise<void> = async () => {}; ondoor: (a: Act) => void = () => {};
  constructor(root: HTMLElement) { this.root.hidden = true; this.page.setAttribute('role', 'log'); this.page.setAttribute('aria-live', 'polite'); this.acts.setAttribute('role', 'group'); this.acts.setAttribute('aria-label', 'What you could do'); this.beats.setAttribute('aria-hidden', 'true'); this.grip.onno = () => { const id = this.grip.act?.id; this.offer(this.frame!.view.acts); this.acts.querySelector<HTMLButtonElement>(`[data-id="${id}"]`)?.focus(); }; this.grip.onyes = () => { const a = this.grip.act; if (a) { this.grip.close(); void this.onact(a); } }; this.grip.onpress = () => void this.sound?.unlock(); this.root.append(this.page, this.acts); root.append(this.root); }
  get open() { return !this.root.hidden; }
  show(on: boolean) { this.root.hidden = !on; }
  clear() { this.page.textContent = ''; }
  private line(l: Line, you: string): HTMLElement {
    if (l.kind === 'card') { const [a, b] = l.text.split('\n'), h = el('h2', 'r-card', a); if (b) h.append(el('small', '', b)); return h; }
    const p = el('p', 'r-' + l.kind); if (l.kind === 'note') { if (l.who) p.append(el('b', '', l.who), ' '); const s = el('span', ''); dress(s, l.text); p.append(s); return p; } if (l.kind === 'say') { p.append(el('b', l.who === you ? 'mine' : '', l.who + (l.via && VIA[l.via] ? ` (${VIA[l.via]})` : '') + ': ')); const s = el('span', ''); dress(s, l.text); p.append(s); } else dress(p, l.text); return p;
  }
  /** Add what just happened and what could be done about it. */
  add(f: Frame, chosen?: Act) {
    this.frame = f; const you = f.people[f.view.who]?.first ?? '', name = (p: number) => f.people[p]?.first ?? 'Somebody'; if (chosen) this.page.append(el('p', 'r-did', chosen.say));
    let at: HTMLElement | null = null; for (const b of f.view.beats) {
      if (b.b === 'cut' && b.who) { const h = el('h2', 'r-cut', name(b.who)); at ??= h; this.page.append(h); }
      for (const l of linesOf([b], name)) { const last = this.page.lastElementChild; if (l.kind === 'time' && last?.className === 'r-time') last.remove(); const e = this.line(l, you); at ??= e; this.page.append(e); }
    }
    if (f.view.pair) for (const l of pairOf(f.view.pair)) { const e = this.line(l, you); at ??= e; this.page.append(e); }
    while (this.page.childElementCount > 500) this.page.firstElementChild!.remove(); this.offer(f.view.acts); (at ?? this.page.lastElementChild)?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  /** One more, that nobody in the story had to think of. */
  also(a: Act) { const f = this.frame; if (f && !this.grip.act && !this.acts.querySelector(`[data-id="${a.id}"]`)) this.offer([...f.view.acts, a]); }
  private offer(acts: readonly Act[]) {
    this.acts.textContent = ''; this.grip.close(); acts.forEach((a, i) => {
      const b = el('button', 'r-act' + (a.weigh ? ' weigh' : '') + (a.meta ? ' meta' : '')); b.type = 'button'; b.dataset.id = a.id; const price = priceOf(a); const say = el('span', 'r-say', a.say); if (a.habit) say.prepend(sign(a.habit)); b.append(el('span', 'r-n', String(i + 1)), say); if (price) b.append(el('span', 'r-cost', price)); if (a.aside) b.append(el('span', 'r-aside', a.aside)); if (a.off) { b.append(el('span', 'r-aside', a.off)); b.setAttribute('aria-disabled', 'true'); }
      b.addEventListener('click', () => this.choose(a)); this.acts.append(b);
    });
  }
  choose(a: Act) { if (a.off) return; if (a.meta && !isDoor(a)) { this.ondoor(a); return; } if (a.play || a.weigh) { this.take(a); return; } void this.onact(a); }
  key(n: number): boolean { const b = this.acts.querySelectorAll<HTMLButtonElement>('button')[n - 1]; if (!b) return false; b.click(); b.focus(); return true; }
  /** Once to take hold of it, once to mean it. Anything with a rhythm in it is played here as well. */
  private take(a: Act) {
    this.acts.textContent = ''; this.beats.textContent = ''; const toy = toyFor(a, { still: true, show: () => {}, ring: (k, w) => { if (w || k < 0) return; const i = el('i', 'r-beat'); i.style.setProperty('--k', String(k)); this.beats.append(i); while (this.beats.childElementCount > 24) this.beats.firstElementChild!.remove(); }, play: (cue, o = {}) => { const { where, ...rest } = o; void where; this.sound?.play(cue, rest); } }, p => { if (this.grip.act !== a) return; this.grip.close(); void this.onact(a, p); });
    this.acts.append(this.grip.root, this.beats); this.grip.show(a, toy);
  }
  wait(on: boolean) { this.acts.classList.toggle('busy', on); }
  tick(ms: number) { const dt = Math.min(.1, (ms - this.last) / 1000); this.last = ms; if (this.open && this.grip.toy) { this.grip.toy.tick(ms, dt); this.grip.update(); } }
}
