// Finger, mouse, keys or a controller. All of them turn the same head and move
// the same feet.
import { clamp } from './pulse.ts';

export interface Wants { look: (dx: number, dy: number) => void; tap: (x: number, y: number) => void; key: (k: string, e: KeyboardEvent) => boolean; press: () => void; first: () => void; pick: (d: 1 | -1) => void; choose: () => void; back: () => void }
export class Input {
  /** Metres a second wanted from the legs. */
  forward = 0; side = 0; quick = false; used = false; speed = 1; invert = false; off = false;
  private down = new Map<number, { x: number; y: number; x0: number; y0: number; far: boolean; t: number }>(); private keys = new Set<string>(); private wants: Wants; private pad: boolean[] = []; private el: HTMLElement; private kill = new AbortController();
  constructor(el: HTMLElement, wants: Wants) {
    this.el = el; this.wants = wants; const o = { signal: this.kill.signal };
    const first = () => { if (!this.used) { this.used = true; wants.first(); } };
    window.addEventListener('pointerdown', first, { ...o, capture: true }); window.addEventListener('keydown', first, { ...o, capture: true });
    el.addEventListener('pointerdown', e => { if (this.off || (e.pointerType === 'mouse' && e.button !== 0)) return; try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ } this.down.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: false, t: performance.now() }); wants.press(); }, o);
    el.addEventListener('pointermove', e => {
      const p = this.down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (!p.far && Math.hypot(p.x - p.x0, p.y - p.y0) < 7) return; p.far = true;
      // Two fingers walk, one finger looks.
      if (this.down.size > 1) { this.forward = clamp(this.forward + dy * -.03, -1.6, 2.6); return; } this.turn(dx, dy);
    }, o);
    const up = (e: PointerEvent) => { const p = this.down.get(e.pointerId); this.down.delete(e.pointerId); if (this.down.size < 2 && !this.keys.size) this.forward = this.side = 0; if (p && !p.far && e.type === 'pointerup' && performance.now() - p.t < 600) wants.tap(e.clientX, e.clientY); };
    el.addEventListener('pointerup', up, o); el.addEventListener('pointercancel', up, o);
    window.addEventListener('keydown', e => {
      if (this.off || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const typing = (e.target as HTMLElement | null)?.closest?.('input,textarea,select,dialog'); if (typing) return;
      if (wants.key(e.key, e)) { e.preventDefault(); return; }
      if (el.hidden) return; // In words, arrow keys scroll the story.
      const k = e.key.toLowerCase(); if (MOVES.has(k)) { this.keys.add(k); e.preventDefault(); } this.quick = e.shiftKey;
    }, o);
    window.addEventListener('keyup', e => { this.keys.delete(e.key.toLowerCase()); this.quick = e.shiftKey; }, o); window.addEventListener('blur', () => { this.keys.clear(); this.down.clear(); this.forward = this.side = 0; }, o);
  }
  /** Dragging moves the world under your finger, by what a finger's width covers. */
  private turn(dx: number, dy: number) { const k = 2.2 / Math.max(320, Math.min(this.el.clientWidth, this.el.clientHeight * 1.4)) * this.speed; this.wants.look(dx * k, dy * k * (this.invert ? -1 : 1)); }
  update(dt: number) {
    const k = this.keys; if (k.size) { this.forward = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0); this.side = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0); const x = (k.has('arrowleft') || k.has('q') ? 1 : 0) - (k.has('arrowright') || k.has('e') ? 1 : 0), y = (k.has('arrowup') ? 1 : 0) - (k.has('arrowdown') ? 1 : 0); if (x || y) this.wants.look(x * dt * 1.7 * this.speed, y * dt * 1.2 * this.speed); this.keyed = true; } else if (this.keyed) { this.keyed = false; this.forward = this.side = 0; }
    this.controller(dt);
  }
  private keyed = false;
  private controller(dt: number) {
    const g = navigator.getGamepads?.().find(p => p?.connected); if (!g) return; const dead = (v: number) => Math.abs(v) < .16 ? 0 : v, [lx, ly, rx, ry] = [0, 1, 2, 3].map(i => dead(g.axes[i] ?? 0)); if (lx || ly) { this.forward = -ly; this.side = lx; this.stick = true; } else if (this.stick) { this.stick = false; this.forward = this.side = 0; }
    if (rx || ry) this.wants.look(-rx * dt * 2.1 * this.speed, -ry * dt * 1.4 * this.speed * (this.invert ? -1 : 1));
    const now = g.buttons.map(b => b.pressed), hit = (i: number) => now[i] && !this.pad[i]; if (now.some(Boolean) && !this.used) { this.used = true; this.wants.first(); }
    if (hit(0)) this.wants.choose(); if (hit(1)) this.wants.back(); if (hit(12) || hit(14) || hit(4)) this.wants.pick(-1); if (hit(13) || hit(15) || hit(5)) this.wants.pick(1); this.quick = !!now[10] || !!now[7]; this.pad = now;
  }
  private stick = false;
  dispose() { this.kill.abort(); }
}
const MOVES = new Set(['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
