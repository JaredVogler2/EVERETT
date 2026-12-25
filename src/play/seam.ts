// Two histories, from the same spot in the same minute. What happened is on
// the left, and has stopped. The other way it could have gone is on the right,
// and hasn't. The line between them goes wherever it is dragged.
import type { Pair } from '../core/scene.ts';
import { dress } from './captions.ts';
import { smooth } from './pulse.ts';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export class Seam {
  readonly root = el('div', 'seam'); private was = el('canvas', 'seam-was'); private line = el('i', 'seam-line'); private dial = el('input', 'seam-dial'); private flip = el('button', 'seam-flip', 'Flip'); private left = el('p', 'seam-say seam-left'); private right = el('p', 'seam-say seam-right'); private names: [string, string] = ['', '']; private k = 1; private going = 0;
  /** The picture has been shown from one side to the other. */ still = false;
  constructor(root: HTMLElement) {
    this.root.hidden = true; this.was.setAttribute('aria-hidden', 'true'); this.line.setAttribute('aria-hidden', 'true'); this.dial.type = 'range'; this.dial.min = '0'; this.dial.max = '100'; this.dial.step = '1'; this.dial.setAttribute('aria-label', 'How much of each'); this.flip.type = 'button';
    this.dial.addEventListener('input', () => { this.going++; this.put(Number(this.dial.value) / 100); }); this.flip.addEventListener('click', () => void this.sweep(this.k > .5 ? 0 : 1, .5)); this.root.append(this.was, this.line, this.left, this.right, this.dial, this.flip); root.prepend(this.root);
    // Anywhere on the picture will do to drag it by. A touch that goes nowhere turns it over.
    let from: { x: number; k: number; far: boolean } | null = null; this.root.addEventListener('pointerdown', e => { if (e.target !== this.root && e.target !== this.was) return; this.root.setPointerCapture(e.pointerId); this.going++; from = { x: e.clientX, k: this.k, far: false }; });
    this.root.addEventListener('pointermove', e => { if (!from) return; const dx = e.clientX - from.x; if (!from.far && Math.abs(dx) < 6) return; from.far = true; this.put(from.k + dx / Math.max(1, this.root.clientWidth)); });
    const up = (e: PointerEvent) => { const f = from; from = null; if (f && !f.far && e.type === 'pointerup' && !this.root.classList.contains('quiet')) void this.sweep(this.k > .5 ? 0 : 1, .5); }; this.root.addEventListener('pointerup', up); this.root.addEventListener('pointercancel', up);
  }
  get on(): boolean { return !this.root.hidden; }
  /** How much of the foot of the picture is taken up with saying which is which. */
  get tall(): number { return this.on && !this.root.classList.contains('quiet') ? Math.max(this.left.offsetHeight, this.right.offsetHeight) + 18 : 0; }
  /** The way it was, as it is in the picture this very moment. Has to be asked for right after it was drawn. */
  hold(from: HTMLCanvasElement) { this.was.width = from.width; this.was.height = from.height; this.was.getContext('2d')!.drawImage(from, 0, 0); this.put(1); this.root.classList.add('quiet'); this.root.hidden = false; }
  /** The same picture, for a window of another shape. The line stays where it is. */
  refit(from: HTMLCanvasElement) { const k = this.k; this.was.width = from.width; this.was.height = from.height; this.was.getContext('2d')!.drawImage(from, 0, 0); this.put(k); }
  /** And now the other one is standing behind it. */
  async show(p: Pair): Promise<void> {
    this.names = p.names; const say = (e: HTMLElement, name: string, text: string) => { e.replaceChildren(el('b', '', name)); const s = el('span', ''); dress(s, text); e.append(s); }; say(this.left, p.names[0], p.was); say(this.right, p.names[1], p.now); this.root.classList.remove('quiet'); if (this.still) { this.put(.5); return; }
    await new Promise(r => setTimeout(r, 900)); if (!this.on) return; await this.sweep(.5, 1.9);
  }
  private sweep(to: number, s: number): Promise<void> { const mine = ++this.going, from = this.k, t0 = performance.now(); if (this.still) { this.put(to); return Promise.resolve(); } return new Promise(done => { const step = (t: number) => { if (mine !== this.going || !this.on) { done(); return; } const k = Math.min(1, (t - t0) / 1000 / s); this.put(from + (to - from) * smooth(k)); if (k < 1) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); }); }
  /** How far along the line stands: 1 is all of what happened. */
  private put(k: number) { this.k = Math.max(0, Math.min(1, k)); const x = (this.k * 100).toFixed(2); this.root.style.setProperty('--k', x + '%'); this.dial.value = String(Math.round(this.k * 100)); this.dial.setAttribute('aria-valuetext', this.k > .97 ? this.names[0] : this.k < .03 ? this.names[1] : `${this.names[0]}, and from ${x.replace(/\..*/, '')} percent across, ${this.names[1].charAt(0).toLowerCase()}${this.names[1].slice(1)}`); this.root.classList.toggle('all-was', this.k > .92); this.root.classList.toggle('all-now', this.k < .08); }
  clear() { this.going++; this.root.hidden = true; this.was.width = this.was.height = 1; }
}
