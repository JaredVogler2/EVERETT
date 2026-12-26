// The things you could do, pinned to the things you would do them to. Real
// buttons, so a keyboard, a finger and a screen reader all find them.
import type { Act } from '../core/scene.ts';
import { priceOf, priceSaid } from './print.ts';
import { clamp } from './pulse.ts';
import { sign } from './signs.ts';

export interface Seen { x: number; y: number; front: boolean; side: -1 | 1; far: number }
interface Pin { act: Act; el: HTMLButtonElement; say: HTMLElement; lead: HTMLElement; led: boolean; quiet: boolean; /** For so many seconds it says what it is all the same. */ told: number; x: number; y: number; vx: number; vy: number; w: number; h: number; mode: 'near' | 'edge'; born: number; order: number }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };

/** Parts of the table itself. Everything else on it is there to be asked about. */
const FITTINGS = /^under\.desk\.(hands|river|end|other|token|chart|cards|loose|[ph]\d+)$/, /** Written on, and small. Somebody's name on top of one would be all you could see of it. */ SLIP = /^under\.desk\.s\d+$/;

export class Handles {
  /** How much along the foot of the picture is kept for words, pixels. Nothing said: as much as a caption takes. */ foot = 0;
  readonly root = el('div', 'handles'); private pins: Pin[] = []; private now = 0;
  /** Something was chosen. `turned` is false when it is out of sight and should be looked at first. */
  onpick: (act: Act, visible: boolean) => void = () => {};
  onpoint: (act: Act | null) => void = () => {};
  taken: Act | null = null;
  constructor(root: HTMLElement) { root.append(this.root); this.root.setAttribute('role', 'group'); this.root.setAttribute('aria-label', 'What you could do'); }
  get acts(): Act[] { return this.pins.map(p => p.act); }
  get count() { return this.pins.length; }
  show(acts: readonly Act[]) {
    this.clear(); const many = acts.filter(a => /^under\.desk\.[a-z]/i.test(a.on ?? '') && !FITTINGS.test(a.on!)).length > 3, quiet = (a: Act) => (many || SLIP.test(a.on ?? '')) && a.how === 'look' && /^under\.desk\./.test(a.on ?? '') && !FITTINGS.test(a.on!); acts.forEach((act, i) => this.pin(act, i, quiet(act)));
  }
  /** One more, that nobody in the story had to think of. */
  add(act: Act, told = 0) { if (this.pins.some(p => p.act.id === act.id)) return; this.pin(act, this.pins.length, act.meta === 'loom'); this.pins[this.pins.length - 1].told = told; }
  private pin(act: Act, i: number, quiet: boolean) {
      const b = el('button', 'pin edge'), say = el('span', 'pin-say', act.say), price = priceOf(act), lead = el('i', 'pin-lead'); b.type = 'button'; b.dataset.id = act.id; const dot = el('i', 'pin-dot'); b.append(dot, say, lead); if (act.walk) b.classList.add('go'); if (quiet) b.classList.add('quiet', 'open'); if (act.on === 'loom.at') b.classList.add('loose');
      // Something you only thought of because of who you used to be. It has its own mark, wherever the label ends up.
      if (act.habit) { b.classList.add('habit'); dot.append(sign(act.habit)); say.prepend(sign(act.habit)); }
      if (price) b.append(el('span', 'pin-cost', price)); if (act.aside && act.weigh) b.append(el('span', 'pin-aside', act.aside)); if (act.off) { b.setAttribute('aria-disabled', 'true'); b.append(el('span', 'pin-off', act.off)); } if (act.weigh) b.classList.add('weigh'); if (act.meta) b.classList.add('meta');
      b.setAttribute('aria-label', act.say + (price ? `. Takes ${priceSaid(act)}` : '') + (act.aside ? `. ${act.aside}` : '') + (act.off ? `. ${act.off}` : '')); b.setAttribute('aria-keyshortcuts', String(i + 1));
      const pin: Pin = { act, el: b, say, lead, led: false, quiet, told: 0, x: -1, y: -1, vx: 0, vy: 0, w: 0, h: 0, mode: 'edge', born: this.now + i * .07, order: i };
      // A finger that was still drumming when this appeared did not mean this one.
      b.addEventListener('click', e => { e.stopPropagation(); if (e.detail && this.now < pin.born + .3) return; this.pick(pin); });
      b.addEventListener('pointerenter', () => this.onpoint(act)); b.addEventListener('pointerleave', () => this.onpoint(null)); b.addEventListener('focus', () => this.onpoint(act)); b.addEventListener('blur', () => this.onpoint(null));
      this.root.append(b); this.pins.push(pin);
  }
  clear() { for (const p of this.pins) p.el.remove(); this.pins = []; this.taken = null; this.onpoint(null); }
  private pick(p: Pin) { if (p.act.off) { p.el.classList.remove('no'); void p.el.offsetWidth; p.el.classList.add('no'); return; } this.onpick(p.act, p.mode === 'near'); }
  key(n: number): boolean { const p = this.pins[n - 1]; if (!p) return false; p.el.focus({ preventScroll: true }); this.pick(p); return true; }
  /** A finger that lands beside a label meant the label. */
  nudge(x: number, y: number, slack = 26): boolean { let best: Pin | null = null, far = slack; for (const p of this.pins) { const dx = Math.max(p.x - x, 0, x - p.x - Math.max(p.w, 44)), dy = Math.max(p.y - y, 0, y - p.y - Math.max(p.h, 44)), d = Math.hypot(dx, dy); if (d < far) { far = d; best = p; } } if (best) this.pick(best); return best !== null; }
  by(id: string): Act | undefined { return this.pins.find(p => p.act.id === id)?.act; }
  focusFirst() { this.pins[0]?.el.focus({ preventScroll: true }); }

  /** Lay them out round what they belong to, without covering one another. */
  update(dt: number, find: (a: Act) => Seen | null, w: number, h: number, quick = false, avoid: readonly { x: number; y: number; r: number }[] = [], card: { x: number; y: number; w: number; h: number } | null = null) {
    this.now += dt; const tall = w < 620, foot = this.foot || (tall ? 118 : 96), near: Pin[] = [], left: Pin[] = [], right: Pin[] = [], none: Pin[] = [];
    for (const p of this.pins) {
      const s = p.act.on ? find(p.act) : null; if (!p.w) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; }
      const ok = s && s.front && s.x > 26 && s.x < w - 26 && s.y > 30 && s.y < h - 40; const was = p.mode; p.mode = ok ? 'near' : 'edge';
      if (ok) { p.vx = s.x; p.vy = s.y; near.push(p); } else if (s) (s.side < 0 ? left : right).push(p); else none.push(p);
      if (was !== p.mode) { p.el.classList.toggle('edge', !ok); if (p.quiet) p.el.classList.toggle('open', !ok); p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; if (!ok) { p.led = false; p.el.classList.remove('led'); } } p.el.classList.toggle('toLeft', !ok && !!s && s.side < 0); p.el.classList.toggle('toRight', !ok && !!s && s.side > 0);
    }
    // What is out of sight waits at the side it is on. Everything else stands by its object and keeps clear of the rest.
    const put: { x: number; y: number; w: number; h: number }[] = [{ x: w - 62, y: 0, w: 62, h: 62 }, ...(card ? [card] : [])], keep = (p: Pin, x: number, y: number) => { const W = Math.max(p.w, 44), H = Math.max(p.h, 44); this.move(p, x, y, dt, quick); put.push({ x, y, w: W, h: H }); };
    // Belonging to nothing in particular, some stand in a row along the bottom, or in as many rows as it takes.
    const rows: Pin[][] = [], wide = (l: Pin[]) => l.reduce((s, p) => s + Math.max(p.w, 44) + 10, -10), high = (l: Pin[]) => Math.max(...l.map(p => Math.max(p.h, 44))) + 8; for (const p of none) { const r = rows[rows.length - 1]; if (!r || wide([...r, p]) > w - 16) rows.push([p]); else r.push(p); }
    const deep = rows.reduce((s, r) => s + high(r), 0), broad = Math.max(0, ...rows.map(wide)); let at = h - foot - deep; for (const r of rows) { let x = w / 2 - wide(r) / 2; for (const p of r) { keep(p, x, at); x += Math.max(p.w, 44) + 10; } at += high(r); }
    const stack = (list: Pin[], side: -1 | 1) => { if (!list.length) return; const whole = list.reduce((s, p) => s + Math.max(p.h, 44) + 6, 0), out = Math.max(...list.map(p => Math.max(p.w, 44))) + 18, up = broad && w / 2 - broad / 2 < out ? deep : 0; let y = Math.max(60, h - foot - (tall || up ? 8 : -30) - up - whole); for (const p of list) { keep(p, side < 0 ? 10 : w - Math.max(p.w, 44) - 10, y); y += Math.max(p.h, 44) + 6; } };
    stack(left, -1); stack(right, 1);
    // The first of a pile lands just under its point, the next above it, and so on outward. Begun in the middle, a pile reads downward in the order it was written.
    const rank = (p: Pin) => { const pile = near.filter(q => q.vx === p.vx && q.vy === p.vy).sort((a, b) => a.order - b.order), i = pile.indexOf(p) - (pile.length >> 1); return i < 0 ? -2 * i - 1 : 2 * i; }, ranks = new Map(near.map(p => [p, rank(p)]));
    near.sort((a, b) => a.vy - b.vy || ranks.get(a)! - ranks.get(b)!);
    for (const p of near) {
      if (p.quiet) { const open = p.el.matches(':hover, :focus-visible') || p.told > 0 && this.now < p.born + p.told; if (open !== p.el.classList.contains('open')) { p.el.classList.toggle('open', open); p.el.classList.remove('flip'); p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; } if (!open) { this.move(p, clamp(p.vx - 22, 0, w - 44), clamp(p.vy - 22, 0, h - 44), dt, quick); put.push({ x: p.vx - 9, y: p.vy - 9, w: 18, h: 18 }); continue; } }
      const W = Math.max(p.w, 44), H = Math.max(p.h, 44), over = p.vx + W > w - 10, right = clamp(p.vx - 16, 8, w - W - 8), left = clamp(p.vx - W + 16, 8, w - W - 8), y0 = clamp(p.vy - H / 2, 8, h - H - foot); let best = { x: over ? left : right, y: y0, flip: over }, cost = Infinity;
      // The nearest gap, tried above, below and then to either side, and not over anybody's face.
      const hits = (x: number, y: number) => put.some(q => x < q.x + q.w + 6 && x + W + 6 > q.x && y < q.y + q.h + 5 && y + H + 5 > q.y);
      const rude = (x: number, y: number) => { let c = 0; for (const f of avoid) { const dx = Math.max(x - f.x, 0, f.x - x - W), dy = Math.max(y - f.y, 0, f.y - y - H); if (dx * dx + dy * dy < f.r * f.r) c += 170; } for (const o of near) if (o !== p && o.vx > x && o.vx < x + W && o.vy > y && o.vy < y + H) c += 30; return c; };
      for (const flip of over ? [true, false] : [false, true]) for (const dx of [0, W * .5, -W * .5, W, -W]) for (let k = 0; k < 9; k++) for (const s of k ? [1, -1] : [1]) { const x0 = flip ? left : right, x = clamp(x0 + dx, 8, w - W - 8), y = y0 + s * k * 22; if (y < 8 || y > h - H - foot) continue; let c = k * 22 + (s < 0 && y < h * .3 ? k * 9 : 0) + Math.abs(x - x0) * .42 + (flip === over ? 0 : 14) + (p.x < 0 ? 0 : Math.min(40, Math.hypot(x - p.x, y - p.y) * .2)); if (c >= cost || hits(x, y)) continue; c += rude(x, y); if (c < cost) { best = { x, y, flip }; cost = c; } }
      // Nothing free anywhere near. Then the nearest gap there is, however far off, and a longer thread.
      if (cost === Infinity) for (let y = 8; y <= h - H - foot; y += 14) for (const x of [8, w - W - 8, (w - W) / 2, right, left]) { const c = Math.hypot(x + W / 2 - p.vx, y + H / 2 - p.vy); if (c < cost && !hits(x, y)) { best = { x, y, flip: x + W / 2 > p.vx === false }; cost = c; } }
      p.el.classList.toggle('flip', best.flip); keep(p, best.x, best.y); this.lead(p, best.flip);
    }
    for (const p of this.pins) p.el.classList.toggle('on', this.now >= p.born);
  }
  /** Pushed well away from what it belongs to, a label keeps hold of it by a thread. */
  private lead(p: Pin, flip: boolean) {
    const x = p.x + (flip ? p.w - 16 : 16), y = p.y + Math.min(p.h, 44) / 2, dx = p.vx - x, dy = p.vy - y, l = Math.hypot(dx, dy), on = l > 30; if (on !== p.led) { p.led = on; p.el.classList.toggle('led', on); } if (!on) return;
    p.lead.style.left = `${(flip ? p.w - 16 : 16).toFixed(1)}px`; p.lead.style.top = `${(Math.min(p.h, 44) / 2).toFixed(1)}px`; p.lead.style.width = `${l.toFixed(1)}px`; p.lead.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
  }
  private move(p: Pin, x: number, y: number, dt: number, quick: boolean) { const k = p.x < 0 || quick ? 1 : 1 - Math.exp(-dt * 16); p.x += (x - p.x) * k; p.y += (y - p.y) * k; if (p.x < 0) { p.x = x; p.y = y; } p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }
}
