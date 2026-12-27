// The end of the thread that is in your hand. It runs along the foot of the
// picture with a knot in it for every line of the record, and says the one it
// has got to. The whole picture is there to pull on; the thread is there for
// whoever would rather go straight to a knot.
import type { Act } from '../core/scene.ts';
import type { Leaf } from './pages.ts';
import { clamp } from './pulse.ts';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const NS = 'http://www.w3.org/2000/svg', svg = <K extends keyof SVGElementTagNameMap>(tag: K, cls: string) => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); return e; };
/** What it says, with the words in it that the thread goes through. */
export interface Line { head: string; say: string; more?: string; tie?: readonly string[] }
export const lineOf = (l: Leaf): Line => ({ head: !l.when || l.date.startsWith(l.when.split(' ').pop()!) || /That evening/.test(l.date) ? l.date : `${l.when} · ${l.date}`, say: l.say, ...(l.more ? { more: l.more } : {}), tie: [l.up, l.down].filter((x): x is string => !!x) });

export class Spool {
  readonly root = el('div', 'spool'); private foot = el('div', 'spool-foot'); private words = el('div', 'spool-words'); private head = el('p', 'spool-head'); private line = el('p', 'spool-line'); private more = el('p', 'spool-more'); private names = el('div', 'spool-names');
  private bar = el('div', 'spool-bar'); private art = svg('svg', 'spool-art'); private rest = svg('path', 'spool-rest'); private done = svg('path', 'spool-done'); private knots = svg('g', 'spool-knots'); private bead = el('i', 'spool-bead'); readonly dial = el('input', 'spool-dial'); private acts = el('div', 'spool-acts');
  /** Somebody has hold of the picture. Pixels from where they took hold of it, away from the knot. */
  onpull: (k: 'take' | 'move' | 'let', d: number, speed: number) => void = () => {}; ongo: (stop: number) => void = () => {}; onact: (a: Act) => void = () => {}; onwheel: (d: number) => void = () => {}; ontap: () => void = () => {};
  /** Where the knot is in the picture, which is what a pull is away from. */ knot = { x: 0, y: 0 }; /** Where the finger is, if there is one. */ hand: { x: number; y: number } | null = null; private n = 1; private w = 0; private at = 0; private shown = ''; private flip = false;
  private bottom = 0;
  constructor(root: HTMLElement) {
    this.root.hidden = true; this.art.setAttribute('aria-hidden', 'true'); this.bead.setAttribute('aria-hidden', 'true'); this.art.append(this.rest, this.done, this.knots); this.dial.type = 'range'; this.dial.min = '0'; this.dial.step = '1'; this.dial.setAttribute('aria-label', 'How far back');
    this.words.append(this.head, this.line, this.more); this.bar.append(this.art, this.bead, this.dial); this.foot.append(this.words, this.names, this.bar, this.acts); this.root.append(this.foot); root.prepend(this.root); this.dial.addEventListener('input', () => this.ongo(Number(this.dial.value)));
    let from: { x: number; y: number; px: number; py: number; d: number; v: number; t: number; far: boolean } | null = null; const s = this.root;
    s.addEventListener('pointerdown', e => { if (e.target !== s || from) return; s.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, d: 0, v: 0, t: e.timeStamp, far: false }; this.hand = { x: e.clientX, y: e.clientY }; this.root.classList.add('held'); this.onpull('take', 0, 0); });
    s.addEventListener('pointermove', e => { const f = from; if (!f) return; /* How much farther it is from the knot than it was. Whichever way that is, it is that much thread. */ const k = this.knot, step = Math.hypot(e.clientX - k.x, e.clientY - k.y) - Math.hypot(f.px - k.x, f.py - k.y), dt = Math.max(4, e.timeStamp - f.t); f.d += step; f.v += (step / dt * 1000 - f.v) * Math.min(1, dt / 60); f.px = e.clientX; f.py = e.clientY; f.t = e.timeStamp; if (Math.hypot(e.clientX - f.x, e.clientY - f.y) > 7) f.far = true; this.hand = { x: e.clientX, y: e.clientY }; if (f.far) this.onpull('move', f.d, f.v); });
    const up = (e: PointerEvent) => { const f = from; from = null; this.hand = null; this.root.classList.remove('held'); if (!f) return; if (!f.far && e.type === 'pointerup') { this.onpull('let', 0, 0); this.ontap(); } else this.onpull('let', f.d, e.timeStamp - f.t > 90 ? 0 : f.v); }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    s.addEventListener('wheel', e => { e.preventDefault(); this.onwheel((Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? 400 : 1)); }, { passive: false }); new ResizeObserver(() => this.draw(true)).observe(this.bar);
    // A date can wrap, a longer name can add a line, or a third button
    // can fall below the others. Measure on layout changes, never per frame.
    const room = new ResizeObserver(() => {
      this.bottom = 0;
      if (this.on && this.names.childElementCount) {
        const top = this.words.classList.contains('none') ? this.names : this.head;
        const start = Math.min(top.getBoundingClientRect().top, this.acts.getBoundingClientRect().top);
        this.bottom = Math.ceil(this.root.getBoundingClientRect().bottom - start);
      }
      // Resizing the record also wakes its observer. Let this layout finish.
      requestAnimationFrame(() => {
        const size = this.bottom + 'px';
        if (root.style.getPropertyValue('--comparison') !== size) root.style.setProperty('--comparison', size);
      });
    });
    for (const node of [s, this.foot, this.head, this.line, this.more, this.names, this.acts]) room.observe(node);
  }
  get on(): boolean { return !this.root.hidden; }
  /** How much of the picture it takes up from below. */ get tall(): number { return this.on ? this.foot.offsetHeight : 0; }
  /** So many knots. `gold` is the other town's wool. */
  open(stops: number, gold: boolean, flip: boolean, pair = false): void { this.root.hidden = false; this.root.classList.toggle('pair', pair); this.n = Math.max(1, stops); this.flip = flip; this.root.classList.toggle('gold', gold); this.root.classList.toggle('bare', stops < 1); this.dial.max = String(this.n); this.bar.hidden = stops < 1; this.shown = ''; this.names.replaceChildren(); this.draw(true); }
  close(): void { this.root.hidden = true; this.hand = null; this.acts.replaceChildren(); this.shown = ''; }
  /** What can be done from here, on buttons. */
  offer(acts: readonly Act[]): void { this.acts.replaceChildren(...acts.map(a => { const b = el('button', `spool-act${a.weigh ? ' weigh' : ''}`); b.type = 'button'; b.dataset.id = a.id; b.append(el('span', '', a.say)); if (a.aside) b.append(el('small', '', a.aside)); b.addEventListener('click', () => this.onact(a)); return b; })); }
  /** What it says now. */
  say(l: Line | null): void {
    const key = l ? l.head + l.say : ''; if (key === this.shown) return; this.shown = key; this.words.classList.toggle('none', !l); if (!l) return; this.head.textContent = l.head; this.line.replaceChildren(...tied(l.say, l.tie ?? [])); this.more.textContent = l.more ?? ''; this.more.hidden = !l.more; const w = this.words; w.classList.remove('fresh'); void w.offsetWidth; w.classList.add('fresh'); this.dial.setAttribute('aria-valuetext', `${l.head}. ${l.say}${l.more ? ` ${l.more}` : ''}`);
  }
  /** Exclude the transparent fade and the space kept for longer captions. */
  get comparisonHeight(): number { return this.names.childElementCount ? this.bottom : 0; }
  /** Two towns, and which is which. */
  sides(a: string, b: string, k: number): void {
    if (!this.names.childElementCount) this.names.append(el('b', 'spool-mine', a), el('b', 'spool-theirs', b));
    const current = this.names.children[k < .5 ? 0 : 1];
    if (!current.hasAttribute('aria-current')) {
      this.names.children[k < .5 ? 1 : 0].removeAttribute('aria-current');
      current.setAttribute('aria-current', 'true');
    }
  }
  /** This far along. */
  put(p: number, stop: number): void { this.at = p; if (Number(this.dial.value) !== stop) this.dial.value = String(stop); this.draw(false); }
  /** Where the red bead is, in the page. */
  spot(): { x: number; y: number } { const r = this.bar.getBoundingClientRect(), k = this.side(this.at / this.n); return { x: r.left + this.x(k), y: r.top + this.y(k) }; }
  private side(k: number): number { return clamp(this.flip ? k : 1 - k, 0, 1); }
  private x(k: number): number { return 14 + (this.w - 28) * k; } private y(k: number): number { return 13 + 9 * 4 * k * (1 - k); }
  private draw(whole: boolean): void {
    if (!this.on) return; if (whole) { this.w = this.bar.clientWidth; this.art.setAttribute('viewBox', `0 0 ${this.w} 44`); this.art.setAttribute('width', String(this.w)); this.art.setAttribute('height', '44'); this.knots.replaceChildren(...Array.from({ length: this.n + 1 }, (_, i) => { const c = svg('circle', 'spool-knot'), k = this.side(i / this.n); c.setAttribute('cx', this.x(k).toFixed(1)); c.setAttribute('cy', this.y(k).toFixed(1)); c.setAttribute('r', i && i < this.n ? '2.6' : '4.2'); return c; })); }
    const line = (a: number, b: number): string => { let d = ''; for (let i = 0; i <= 40; i++) { const k = a + (b - a) * i / 40; d += `${i ? 'L' : 'M'}${this.x(k).toFixed(1)} ${this.y(k).toFixed(1)}`; } return d; }, k = this.side(this.at / this.n), end = this.flip ? 0 : 1; if (whole) this.rest.setAttribute('d', line(0, 1)); this.done.setAttribute('d', line(end, k)); this.bead.style.transform = `translate(${this.x(k).toFixed(1)}px,${this.y(k).toFixed(1)}px)`;
  }
}
/** The words two lines have in common are where the one is tied to the other. */
function tied(s: string, ties: readonly string[]): Node[] {
  const cuts: [number, number][] = []; for (const t of ties) { const i = s.indexOf(t); if (i >= 0 && !cuts.some(([a, b]) => i < b && i + t.length > a)) cuts.push([i, i + t.length]); } cuts.sort((a, b) => a[0] - b[0]); const out: Node[] = []; let at = 0; for (const [a, b] of cuts) { if (a > at) out.push(document.createTextNode(s.slice(at, a))); out.push(el('em', 'spool-tie', s.slice(a, b))); at = b; } if (at < s.length) out.push(document.createTextNode(s.slice(at))); return out;
}
