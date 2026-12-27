// A card for what is known. It stays up while somebody thinks about it, and
// says at the head of every line what sort of thing that line is. Under it, a
// place to say how far a long look has got.
import type { Row } from '../core/scene.ts';
import { dress } from './captions.ts';
import { headOf } from './print.ts';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
/** One line of it, the same wherever it is printed. */
export function rowIn(r: Pick<Row, 'k' | 'text' | 't' | 'head'>, tag: 'p' | 'div' = 'div', last?: Pick<Row, 'k' | 't' | 'head'>): HTMLElement { const d = el(tag, `row-${r.k}`), head = last && headOf(last) === headOf(r) ? '' : headOf(r); if (last && !head) d.classList.add('more'); const s = el('span', 'row-say'); if (head) d.append(el('b', '', head), ' '); dress(s, r.text); d.append(s); return d; }

export class Plate {
  readonly root = el('div', 'plate'); private rows: readonly Row[] = []; private size: { x: number; y: number; w: number; h: number } | null = null;
  private current = -1;
  constructor(root: HTMLElement) {
    this.root.hidden = true; root.append(this.root);
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', 'The record');
    this.root.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) e.stopPropagation();
    });
    new ResizeObserver(() => this.measure()).observe(this.root);
  }
  /** Whatever is on it stays until something else is. */
  show(rows: readonly Row[]): void {
    if (!rows.length) { this.clear(); return; } const same = this.rows.length > 0 && this.rows.length <= rows.length && this.rows.every((r, i) => r.text === rows[i].text && r.k === rows[i].k && r.t === rows[i].t && r.head === rows[i].head), from = same ? this.rows.length : 0; if (!same) { this.current = -1; this.root.replaceChildren(); }
    rows.slice(from).forEach((r, i) => { const d = rowIn(r, 'div', rows[from + i - 1]); d.style.animationDelay = `${(i * .16).toFixed(2)}s`; this.root.append(d); }); this.rows = rows; this.root.hidden = false; this.root.scrollTop = same ? this.root.scrollHeight : 0; this.measure();
  }
  clear(): void { this.rows = []; this.current = -1; this.root.hidden = true; this.root.replaceChildren(); this.size = null; }
  /** Only move the record when changing sides or resizing it. On a short
   * screen the other account can be entirely below the fold. */
  compare(mine: boolean) {
    const i = mine ? 1 : 0;
    if (this.current === i || this.rows[i]?.k !== 'changed') return;
    this.root.children[this.current]?.removeAttribute('aria-current');
    this.root.children[i].setAttribute('aria-current', 'true');
    this.current = i;
    this.reveal();
  }
  private reveal() {
    const r = this.root, active = r.children[this.current] as HTMLElement | undefined;
    if (!active) return;
    if (active.offsetTop < r.scrollTop || active.offsetTop + active.offsetHeight > r.scrollTop + r.clientHeight) {
      r.scrollTop = Math.max(0, active.offsetTop - 8);
    }
  }
  private measure() {
    const r = this.root;
    this.size = r.hidden ? null : { x: r.offsetLeft, y: r.offsetTop, w: r.offsetWidth, h: r.offsetHeight };
    if (!r.hidden && r.scrollHeight > r.clientHeight) { r.tabIndex = 0; this.reveal(); }
    else r.removeAttribute('tabindex');
  }
  /** Where labels should not be. */
  get box() { return this.size; }
}

/** Histories take a moment to live through. After half a second somebody is told how many so far, and can say that is enough. */
export class Looking {
  readonly root = el('div', 'looking'); private what = el('p', 'looking-what'); private count = el('p', 'looking-count'); private line = el('i', 'looking-line'); private stop = el('button', 'looking-stop', 'That’s enough'); private timer: ReturnType<typeof setTimeout> | undefined; private onstop: (() => void) | null = null;
  /** For the river, which lets down a line of light for each one. */
  onstep: (done: number, of: number) => void = () => {};
  constructor(root: HTMLElement) { this.root.hidden = true; this.what.setAttribute('role', 'status'); this.stop.type = 'button'; this.stop.addEventListener('click', () => { this.onstop?.(); this.stop.disabled = true; }); this.root.append(this.what, this.line, this.count, this.stop); root.append(this.root); }
  get on() { return !this.root.hidden; }
  begin(stop: () => void) { this.end(); this.onstop = stop; this.stop.disabled = false; this.timer = setTimeout(() => { this.timer = undefined; if (this.what.textContent) this.root.hidden = false; else this.late = true; }, 450); }
  private late = false;
  step = (done: number, of: number, say?: string) => {
    if (!this.onstop || !say) return; if (this.what.textContent !== say) this.what.textContent = say; this.count.textContent = of > 1 ? `${done} of ${of}` : ''; this.line.style.setProperty('--k', String(of ? done / of : 0)); this.onstep(done, of); if (this.late) { this.late = false; this.root.hidden = false; }
  };
  end() { clearTimeout(this.timer); this.timer = undefined; this.late = false; this.onstop = null; this.root.hidden = true; this.what.textContent = ''; }
}
