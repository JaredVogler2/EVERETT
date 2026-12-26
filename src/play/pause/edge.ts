// Small things the door and the dialog both need: how to make an element, how
// Back finds its way out one step at a time, and a controller for hands that
// are holding one.
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
/** A real button. While what it does is under way it cannot be asked for twice. */
export function button(cls: string, text: string, press: (b: HTMLButtonElement) => unknown): HTMLButtonElement {
  const b = el('button', cls, text); b.type = 'button'; let busy = false;
  b.addEventListener('click', () => { if (busy) return; const r = press(b); if (r instanceof Promise) { busy = true; b.setAttribute('aria-busy', 'true'); void r.catch(e => console.error(e)).finally(() => { busy = false; b.removeAttribute('aria-busy'); }); } }); return b;
}
let last = 0;
/** Words that belong to something: `aria-describedby` and friends need a name to point at. */
export const id = (e: HTMLElement): string => e.id ||= `e${++last}`;

/** Back closes what is open before it leaves the page. The browser keeps the steps and this counts them. */
export class Steps {
  private n = 0; private want = 0; private moving: ReturnType<typeof setTimeout> | null = null; private went: (left: number) => void;
  constructor(went: (left: number) => void) {
    this.went = went; try { if (history.state?.everett) history.replaceState(null, ''); } catch { /* a frame that may not touch its history */ }
    window.addEventListener('popstate', () => { if (this.moving) { this.arrived(); return; } const at = Number(history.state?.everett) || 0; if (at < this.n) { this.n = this.want = at; this.went(at); }
      // Forward would lead to something that has been closed since, so it leads back here.
      else if (at > this.n) this.stride(this.n - at); });
  }
  /** So many things are open now. The browser walks back in its own time, so whatever is asked meanwhile waits for it. */
  to(n: number) { this.want = n; if (!this.moving) this.walk(); }
  private walk() { const n = this.want; try { while (this.n < n) history.pushState({ everett: ++this.n }, ''); if (this.n > n) { const by = n - this.n; this.n = n; this.stride(by); } } catch { this.n = n; } }
  private stride(by: number) { this.moving = setTimeout(() => this.arrived(), 600); history.go(by); }
  private arrived() { if (this.moving) clearTimeout(this.moving); this.moving = null; this.walk(); }
}

/** Everything that can be reached inside something, in order. */
export const reach = (root: ParentNode): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex="0"]')].filter(e => !(e as HTMLButtonElement).disabled && e.offsetParent !== null);
/** Buttons on a controller, for as long as something is open: down and up move, A presses, B goes back. */
export class Pad {
  private on = false; private was: boolean[] = []; private root: () => HTMLElement | null; private back: () => void; private start: () => void;
  constructor(root: () => HTMLElement | null, back: () => void, start: () => void) { this.root = root; this.back = back; this.start = start; const go = () => { if (!this.on && navigator.getGamepads?.().some(g => g?.connected)) { this.on = true; requestAnimationFrame(this.look); } }; addEventListener('gamepadconnected', go); go(); }
  private look = () => {
    const g = navigator.getGamepads().find(p => p?.connected); if (!g) { this.on = false; this.was = []; return; } requestAnimationFrame(this.look); const now = g.buttons.map(b => b.pressed), hit = (i: number) => now[i] && !this.was[i], root = this.root(); this.was = now.length ? now : this.was;
    if (hit(9)) { this.start(); return; } if (!root) return; const list = reach(root), at = list.indexOf(document.activeElement as HTMLElement), here = list[at], step = (d: number) => { const to = list[(at + d + list.length) % list.length]; to?.focus(); to?.scrollIntoView({ block: 'nearest' }); };
    if (hit(12)) step(-1); if (hit(13)) step(1); if (hit(1)) this.back(); if (hit(0)) { if (here) here.click(); else step(1); }
    if (here instanceof HTMLInputElement && here.type === 'range' && (hit(14) || hit(15))) { if (hit(15)) here.stepUp(); else here.stepDown(); here.dispatchEvent(new Event('input', { bubbles: true })); here.dispatchEvent(new Event('change', { bubbles: true })); }
  };
}
