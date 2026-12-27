// What you have hold of: one big button for going through with it, a small one
// for letting go, and for anything that turns, a line to slide along. The same
// three things whether you're looking at the room or reading about it.
import type { Act } from '../core/scene.ts';
import type { Toy } from './toys.ts';

/** A way out into an evening of its own. It takes the same two steps as anything else that can't be taken back, although this can. */
export const isDoor = (a: Act): boolean => a.meta === 'fork';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export class Grip {
  readonly root: HTMLElement; toy: Toy | null = null; act: Act | null = null; private yes: HTMLButtonElement | null = null; private slide: HTMLInputElement | null = null; private now: HTMLElement | null = null; private said = ''; private down = false;
  /** Go through with something that isn't played, or put it down. */
  onyes: () => void = () => {}; onno: () => void = () => {}; onpress: () => void = () => {};
  constructor(cls = 'grip') { this.root = el('div', cls); this.root.setAttribute('role', 'group'); addEventListener('pointerup', () => this.up()); addEventListener('pointercancel', () => this.up()); addEventListener('blur', () => this.up()); }
  get open() { return this.act !== null; }
  show(a: Act, toy: Toy | null) {
    this.close(); this.act = a; this.toy = toy; this.root.setAttribute('aria-label', a.say); const yes = el('button', 'grip-yes' + (toy ? ' strike' : ''), toy ? toy.verb : a.say), no = el('button', 'grip-no', toy ? toy.leave : 'Not yet'); this.yes = yes;
    yes.type = no.type = 'button'; yes.dataset.id = a.id + '!'; no.dataset.id = 'back'; if (a.aside) yes.append(el('span', 'grip-aside', a.aside));
    const press = () => { if (!toy) { this.onyes(); return; } this.onpress(); this.down = true; toy.press(performance.now()); if (this.toy !== toy) return; if (toy.begun) { no.hidden = true; yes.classList.add('going'); } yes.classList.remove('hit'); void yes.offsetWidth; yes.classList.add('hit'); };
    if (toy?.dial) { const d = toy.dial, l = el('label', 'grip-dial'), s = this.slide = el('input', ''); s.type = 'range'; s.min = String(d.min); s.max = String(d.max); s.step = String(d.step); s.value = String(d.value); s.setAttribute('aria-label', d.label); s.setAttribute('aria-valuetext', d.text()); s.addEventListener('input', () => { this.onpress(); toy.turn!(Number(s.value)); }); s.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); this.back(); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); l.append(s); this.root.append(l); }
    // On the stage the glass moves. In words, show the same change without
    // relying on hearing it. The adjustable pin already speaks its own value.
    if (toy?.now !== undefined && (a.play !== 'tune' || this.root.classList.contains('r-grip'))) {
      this.now = el('p', 'grip-note', toy.now);
      if (a.play === 'tune') this.now.classList.add('pitch');
      if (toy.dial) this.now.setAttribute('aria-hidden', 'true'); else this.now.setAttribute('aria-live', 'polite');
      this.root.append(this.now);
    }
    this.root.append(yes);
    if (isDoor(a)) {
      const note = el('p', 'grip-note', 'Another evening starts here. Yours stays as it was.');
      note.id = this.root.classList.contains('r-grip') ? 'read-fork-note' : 'stage-fork-note';
      yes.setAttribute('aria-describedby', note.id);
      this.root.append(note);
    }
    this.root.append(no); this.root.classList.add('on'); this.root.dataset.on = a.on ?? '';
    if (toy) {
      yes.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); yes.focus({ preventScroll: true }); press(); }); yes.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(); }); yes.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.up(); } }); yes.addEventListener('click', e => { if (e.detail === 0 && !this.down) { press(); this.up(); } });
    } else yes.addEventListener('click', () => this.onyes());
    no.addEventListener('click', () => this.back()); (this.slide ?? yes).focus({ preventScroll: true });
  }
  private up() { if (!this.down) return; this.down = false; this.toy?.let?.(performance.now()); }
  pause(on: boolean, ms: number) {
    if (on) this.up(); // A released key in the pause menu won't come back here.
    this.toy?.pause?.(on, ms);
  }
  /** Space, from anywhere. */
  press() { if (!this.yes) return; if (this.toy) { this.onpress(); this.toy.press(performance.now()); const no = this.root.lastElementChild as HTMLElement | null; if (this.toy?.begun && no) no.hidden = true; this.toy?.let?.(performance.now()); } else this.yes.focus(); }
  back() { if (this.act && !this.toy?.begun) this.onno(); }
  /** Dragging across the picture turns whatever turns. A whole width is most of its travel. */
  drag(dx: number): boolean { const d = this.toy?.dial; if (!d) return false; this.toy!.turn!(Math.max(d.min, Math.min(d.max, d.value + dx * (d.max - d.min) * .8))); return true; }
  update() {
    const w = this.yes?.firstChild; if (this.toy && w && w.nodeValue !== this.toy.verb) { w.nodeValue = this.toy.verb; this.yes!.querySelector('.grip-aside')?.remove(); } if (this.now && this.toy?.now !== undefined && this.now.textContent !== this.toy.now) this.now.textContent = this.toy.now;
    const d = this.toy?.dial, s = this.slide; if (!d || !s) return; const v = String(d.value); if (s.value !== v && document.activeElement !== s) s.value = v; const t = d.text(); if (t !== this.said) { this.said = t; s.setAttribute('aria-valuetext', t); } if (s.value !== v && !this.down) s.value = v;
  }
  close() { this.root.textContent = ''; this.root.classList.remove('on'); this.toy = null; this.act = null; this.yes = null; this.slide = null; this.now = null; this.down = false; this.said = ''; }
}
