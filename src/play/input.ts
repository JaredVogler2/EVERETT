// Finger, mouse, keys or a controller. All of them turn the same head and move
// the same feet.
import { clamp } from './pulse.ts';

interface TouchPoint { x: number; y: number; x0: number; y0: number; far: boolean; t: number; done?: boolean }
export interface Wants { zoom: (by: number) => boolean; look: (dx: number, dy: number) => void; tap: (x: number, y: number) => void; key: (k: string, e: KeyboardEvent) => boolean; recenter: () => void; first: () => void; pick: (d: 1 | -1) => void; choose: () => void; back: () => void }
export class Input {
  /** Metres a second wanted from the legs. */
  forward = 0; side = 0; quick = false; used = false; speed = 1; invert = false;
  private stopped = false;
  get off() { return this.stopped; }
  set off(on: boolean) { this.stopped = on; if (on) this.release(); }
  private release() {
    this.keys.clear(); this.down.clear(); this.pair = null; this.forward = this.side = 0;
    this.quick = this.keyed = this.stick = false;
  }
  private down = new Map<number, TouchPoint>(); private keys = new Set<string>(); private wants: Wants; private pad: boolean[] = []; private el: HTMLElement; private kill = new AbortController();
  constructor(el: HTMLElement, wants: Wants) {
    this.el = el; this.wants = wants; const o = { signal: this.kill.signal };
    const first = () => { if (!this.used) { this.used = true; wants.first(); } };
    window.addEventListener('pointerdown', first, { ...o, capture: true }); window.addEventListener('keydown', first, { ...o, capture: true });
    el.addEventListener('pointerdown', e => {
      if (this.off || (e.pointerType === 'mouse' && e.button !== 0)) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ }
      // Neither member of a two-finger walk is a tap. Even a stationary
      // thumb could otherwise spend a minute, or pick up the wrong thing.
      const many = this.down.size > 0;
      for (const p of this.down.values()) p.far = true;
      this.down.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: many, t: performance.now() });
      if (this.down.size === 2) {
        const [a, b] = this.down.values(), span = Math.hypot(b.x - a.x, b.y - a.y);
        a.x0 = a.x; a.y0 = a.y;
        if (span >= 20) this.pair = { a, b, span, last: span, grace: 0 };
      }
    }, o);
    el.addEventListener('pointermove', e => {
      const p = this.down.get(e.pointerId); if (!p || p.done || this.pair) {
        if (p) { p.x = e.clientX; p.y = e.clientY; }
        return;
      }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (!p.far && Math.hypot(p.x - p.x0, p.y - p.y0) < 7) return; p.far = true;
      // Two contacts too close to resolve a pinch can still walk.
      if (this.down.size > 1) { this.forward = clamp(this.forward + dy * -.03, -1.6, 2.6); return; } this.turn(dx, dy);
    }, o);
    const up = (e: PointerEvent) => {
      const p = this.down.get(e.pointerId);
      if (p && this.pair && (p === this.pair.a || p === this.pair.b)) {
        if (e.type === 'pointerup') this.gesture(.05);
        this.pair.a.done = this.pair.b.done = true;
        this.pair = null;
      }
      this.down.delete(e.pointerId);
      if (this.down.size < 2 && !this.keys.size) this.forward = this.side = 0;
      if (!p || p.far || this.off || e.type !== 'pointerup' || Math.hypot(e.clientX - p.x0, e.clientY - p.y0) >= 7) return;
      if (performance.now() - p.t < 600) wants.tap(e.clientX, e.clientY);
      else wants.recenter();
    };
    el.addEventListener('pointerup', up, o); el.addEventListener('pointercancel', up, o); el.addEventListener('lostpointercapture', up, o);
    el.addEventListener('wheel', e => {
      if (this.off || el.hidden || e.ctrlKey || e.metaKey || !e.deltaY) return;
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      if (wants.zoom(clamp(-pixels / 300, -1, 1))) e.preventDefault();
    }, { ...o, passive: false });
    window.addEventListener('keydown', e => {
      if (this.off || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const typing = (e.target as HTMLElement | null)?.closest?.('input,textarea,select,dialog'); if (typing) return;
      if (wants.key(e.key, e)) { e.preventDefault(); return; }
      if (el.hidden) return; // In words, arrow keys scroll the story.
      const k = e.key.toLowerCase(); if (MOVES.has(k)) { this.keys.add(k); e.preventDefault(); } this.quick = e.shiftKey;
    }, o);
    window.addEventListener('keyup', e => { this.keys.delete(e.key.toLowerCase()); this.quick = !this.off && e.shiftKey; }, o); window.addEventListener('blur', () => this.release(), o);
  }
  /** Read the pair together. The browser sends the first finger before
   * the second, sometimes on opposite sides of a frame boundary. */
  private pair: { a: TouchPoint; b: TouchPoint; span: number; last: number; mode?: 'walk' | 'zoom'; grace: number } | null = null;
  private gesture(dt: number) {
    const pair = this.pair;
    if (!pair) return;
    const { a, b } = pair;
    const span = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), shift = a.y + b.y - a.y0 - b.y0;
    if (!pair.mode) {
      const stretch = Math.abs(span - pair.span);
      if (Math.max(stretch, Math.abs(shift)) < 9) return;
      if (Math.min(Math.hypot(a.x - a.x0, a.y - a.y0), Math.hypot(b.x - b.x0, b.y - b.y0)) < 3) {
        pair.grace += dt;
        if (pair.grace < .05) return;
      }
      // Opposing movements change the span. Parallel movements change
      // the centre. Keep that distinction until either finger lifts.
      pair.mode = stretch > Math.abs(shift) * .85 ? 'zoom' : 'walk';
    }
    if (pair.mode === 'walk') this.forward = clamp(-shift * .03, -1.6, 2.6);
    else if (span !== pair.last) this.wants.zoom(Math.log2(span / pair.last));
    pair.last = span;
  }
  /** Dragging moves the world under your finger, by what a finger's width covers. */
  private turn(dx: number, dy: number) { const k = 2.2 / Math.max(320, Math.min(this.el.clientWidth, this.el.clientHeight * 1.4)) * this.speed; this.wants.look(dx * k, dy * k * (this.invert ? -1 : 1)); }
  update(dt: number) {
    if (this.off) return;
    this.gesture(dt);
    const k = this.keys; if (k.size) { this.forward = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0); this.side = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0); const x = (k.has('arrowleft') || k.has('q') ? 1 : 0) - (k.has('arrowright') || k.has('e') ? 1 : 0), y = (k.has('arrowup') ? 1 : 0) - (k.has('arrowdown') ? 1 : 0); if (x || y) this.wants.look(x * dt * 1.7 * this.speed, y * dt * 1.2 * this.speed); this.keyed = true; } else if (this.keyed) { this.keyed = false; this.forward = this.side = 0; }
    this.controller(dt);
  }
  private keyed = false;
  private controller(dt: number) {
    const g = navigator.getGamepads?.().find(p => p?.connected);
    if (!g) {
      if (this.stick && !this.keyed) this.forward = this.side = 0;
      if (this.pad.length) { this.pad = []; this.quick = false; }
      this.stick = false;
      return;
    }
    const dead = (v: number) => Math.abs(v) < .16 ? 0 : v, [lx, ly, rx, ry] = [0, 1, 2, 3].map(i => dead(g.axes[i] ?? 0)); if (lx || ly) { this.forward = -ly; this.side = lx; this.stick = true; } else if (this.stick) { this.stick = false; if (!this.keyed) this.forward = this.side = 0; }
    if (rx || ry) this.wants.look(-rx * dt * 2.1 * this.speed, -ry * dt * 1.4 * this.speed * (this.invert ? -1 : 1));
    const now = g.buttons.map(b => b.pressed), hit = (i: number) => now[i] && !this.pad[i]; if (now.some(Boolean) && !this.used) { this.used = true; this.wants.first(); }
    if (hit(0)) this.wants.choose(); if (hit(1)) this.wants.back(); if (hit(11)) this.wants.recenter(); if (hit(12) || hit(14) || hit(4)) this.wants.pick(-1); if (hit(13) || hit(15) || hit(5)) this.wants.pick(1); this.quick = !!now[10] || !!now[7]; this.pad = now;
  }
  private stick = false;
  dispose() { this.kill.abort(); }
}
const MOVES = new Set(['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
