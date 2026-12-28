// The things you could do, pinned to the things you would do them to. Real
// buttons, so a keyboard, a finger and a screen reader all find them.
import type { Act } from '../core/scene.ts';
import { priceOf, priceSaid } from './print.ts';
import { crosses, lineTo, place, shorten, SHIRT, type Disc, type Rect } from './labels.ts';
import { clamp } from './pulse.ts';
import { sign } from './signs.ts';

/** Where a thing is on the screen, and how far it reaches to either side of that. `free` is nothing you could point at, `hem` is a person. */
export interface Seen { x: number; y: number; front: boolean; side: -1 | 1; far: number; rx?: number; ry?: number; free?: boolean; hem?: boolean | 'shoulder' }
interface Pin { act: Act; el: HTMLButtonElement; say: HTMLElement; lead: HTMLElement; led: boolean; quiet: boolean; /** For so many seconds it says what it is all the same. */ told: number; x: number; y: number; vx: number; vy: number; rx: number; ry: number; free: boolean; hem: boolean | 'shoulder'; /** From the thing to the words: where they are, and where they are going. */ off: [number, number] | null; aim: [number, number] | null; w: number; h: number; mode: 'near' | 'edge'; born: number; revealAt: number }
const GAP = 4;
// Only the initial directions. A first press turns Nell's head. Once the
// object is visible the complete act and its cost are offered on the spot.
const ways: Record<string, string> = {
  'ferry.port/quay': 'Pier', 'ferry.radio/radio': 'Radio', 'ferry.chart/chart': 'Chart',
  'ferry.socks/sock': 'Sock', 'ferry.cord/cord': 'Bell cord',
};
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
  private width = 0; private height = 0; private column = false;
  private reconsider = 0;
  private crowded = 0;
  /** A label crossing another during a deliberate turn is transient.
   * Keep a list scrollable through the turn and try the new view once. */
  turning(seconds: number) { this.reconsider = this.now + seconds; this.crowded = 0; }
  /** Rotation or a change of type size invalidates measured widths and
   * anchors. Clear imposed widths on both sides before measuring either. */
  refit() {
    this.width = this.height = this.calm = this.crowded = this.reconsider = 0;
    this.column = false; this.root.classList.remove('column');
    for (const p of this.pins) {
      p.el.style.minWidth = '';
      p.w = p.h = 0; p.off = p.aim = null; p.x = p.y = -1;
    }
  }
  constructor(root: HTMLElement) { root.append(this.root); this.root.setAttribute('role', 'group'); this.root.setAttribute('aria-label', 'What you could do'); }
  get acts(): Act[] { return this.pins.map(p => p.act); }
  get count() { return this.pins.length; }
  private waiting: Act[] | null = null;
  private restoreFocus = false;
  private safeFoot = 0;
  get away() { return this.waiting !== null; }
  /** Leave the question where it was asked. Offer a way back until
   * the walker returns. Keep any late discoveries too. */
  detour(way: Act | null) {
    if (way ? this.pins[0]?.act === way : !this.waiting) return;
    const restore = this.waiting ?? this.acts;
    const focused = this.root.contains(document.activeElement);
    this.show(way ? [way] : restore);
    if (way) {
      this.waiting = restore;
      this.root.classList.add('away');
    }
    // A pin is hidden until the first layout. A browser will silently
    // ignore an attempt to focus it before then.
    this.restoreFocus = focused;
  }
  show(acts: readonly Act[]) {
    this.clear(); const many = acts.filter(a => /^under\.desk\.[a-z]/i.test(a.on ?? '') && !FITTINGS.test(a.on!)).length > 3, quiet = (a: Act) => (many || SLIP.test(a.on ?? '')) && a.how === 'look' && /^under\.desk\./.test(a.on ?? '') && !FITTINGS.test(a.on!); acts.forEach((act, i) => this.pin(act, i, quiet(act)));
  }
  /** One more, that nobody in the story had to think of. */
  add(act: Act, told = 0) {
    if (this.waiting) {
      if (!this.waiting.some(a => a.id === act.id)) this.waiting.push(act);
      return;
    }
    if (this.pins.some(p => p.act.id === act.id)) return;
    this.pin(act, this.pins.length, act.meta === 'loom');
    this.pins[this.pins.length - 1].told = told;
  }
  private pin(act: Act, i: number, quiet: boolean) {
      const b = el('button', 'pin edge'), say = el('span', 'pin-say', act.say), price = priceOf(act), lead = el('i', 'pin-lead'); b.type = 'button'; b.dataset.id = act.id; const dot = el('i', 'pin-dot'); b.append(dot, say, lead); if (act.walk) b.classList.add('go'); if (quiet) b.classList.add('quiet', 'open'); if (act.on === 'loom.at') b.classList.add('loose');
      // Something you only thought of because of who you used to be. It has its own mark, wherever the label ends up.
      if (act.habit) { b.classList.add('habit'); dot.append(sign(act.habit)); say.prepend(sign(act.habit)); }
      if (price) b.append(el('span', 'pin-cost', price)); if (act.aside && act.weigh) b.append(el('span', 'pin-aside', act.aside)); if (act.off) { b.setAttribute('aria-disabled', 'true'); b.append(el('span', 'pin-off', act.off)); } if (act.weigh) b.classList.add('weigh'); if (act.meta) b.classList.add('meta');
      b.setAttribute('aria-label', act.say + (price ? `. Takes ${priceSaid(act)}` : '') + (act.aside ? `. ${act.aside}` : '') + (act.off ? `. ${act.off}` : '')); b.setAttribute('aria-keyshortcuts', String(i + 1));
      const delay = i * .07;
      const pin: Pin = { act, el: b, say, lead, led: false, quiet, told: 0, x: -1, y: -1, vx: 0, vy: 0, rx: 10, ry: 10, free: false, hem: false, off: null, aim: null, w: 0, h: 0, mode: 'edge', born: this.now + delay, revealAt: performance.now() + delay * 1000 };
      // A finger that was still drumming when this appeared did not mean this one.
      b.addEventListener('click', e => { e.stopPropagation(); this.pick(pin, !!e.detail); });
      b.addEventListener('pointerenter', () => this.onpoint(act)); b.addEventListener('pointerleave', () => this.onpoint(null)); b.addEventListener('focus', () => this.onpoint(act)); b.addEventListener('blur', () => this.onpoint(null));
      const way = ways[act.on + '/' + act.id];
      if ((way || act.brief) && !(act.id === 'sock' && act.how !== 'take') && !act.habit && !act.off && !act.weigh) {
        if (way) b.dataset.way = way;
        b.dataset.full = b.getAttribute('aria-label')!;
      }
      b.addEventListener('focus', () => { if (this.column) b.scrollIntoView({block:'nearest'}); });
      this.root.append(b); this.pins.push(pin);
  }
  clear() {
    this.waiting = null;
    this.restoreFocus = false;
    this.root.classList.remove('away');
    for (const p of this.pins) p.el.remove();
    this.pins = [];
    this.refit();
    this.taken = null;
    this.onpoint(null);
  }
  // The guard on a fresh offer applies equally to the label and to
  // tapping beside it. A late frame must not turn 300 ms into seconds.
  private pick(p: Pin, pointing = false) {
    // A click can arrive after the question that owned it has gone.
    if (p.el.parentElement !== this.root || !p.el.classList.contains('on')) return;
    if (pointing && this.now < p.born + .3 && performance.now() < p.revealAt + 300) return;
    if (p.act.off) { p.el.classList.remove('no'); void p.el.offsetWidth; p.el.classList.add('no'); return; }
    this.onpick(p.act, p.mode === 'near');
  }
  key(n: number): boolean { const p = this.pins[n - 1]; if (!p?.el.classList.contains('on')) return false; p.el.focus({ preventScroll: true }); this.pick(p); return true; }
  /** A finger that lands beside a label meant the label, and one that lands on the thing itself meant the thing, if there is only one thing to do with it. */
  nudge(x: number, y: number, slack = 26): boolean {
    // The column has its own scrolling hit area. A tap on the scene above
    // it should still reach a visible, unambiguous object.
    let best: Pin | null = null, far = slack; if (!this.column) for (const p of this.pins) { const dx = Math.max(p.x - x, 0, x - p.x - Math.max(p.w, 44)), dy = Math.max(p.y - y, 0, y - p.y - Math.max(p.h, 44)), d = Math.hypot(dx, dy); if (d < far) { far = d; best = p; } }
    if (!best) for (const p of this.pins) if (p.mode === 'near' && !p.free && !this.pins.some(q => q !== p && q.mode === 'near' && q.vx === p.vx && q.vy === p.vy)) { const d = Math.max(Math.abs(p.vx - x) / Math.max(24, Math.min(70, p.rx)), Math.abs(p.vy - y) / Math.max(24, Math.min(70, p.ry))); if (d < 1 && d * slack < far) { far = d * slack; best = p; } }
    // Swallow a stray second tap rather than walking through the label.
    if (best) this.pick(best, true);
    return best !== null;
  }
  by(id: string): Act | undefined { return this.pins.find(p => p.act.id === id)?.act; }
  focusFirst() { this.pins[0]?.el.focus({ preventScroll: true }); }

  /** Lay them out beside what they belong to, clear of it, of one another and of everybody's face. */
  update(dt: number, find: (a: Act) => Seen | null, w: number, h: number, quick = false, avoid: readonly Disc[] = [], card: Rect | null = null, bodies: readonly Rect[] = [], offering = false) {
    if (this.reconsider && this.now + dt >= this.reconsider) {
      this.reconsider = 0;
      if (this.column) this.refit();
    }
    if (w !== this.width || h !== this.height) { this.refit(); this.width = w; this.height = h; }
    this.now += dt;
    const tall = w < 620, compact = (w <= 360 && h <= 680 || h <= 430) && this.pins.some(p => p.act.brief);
    // The fare stays in the open hand below the choices. Edge lists are
    // laid out first, so they need the same clearance as labels on people.
    this.root.classList.toggle('offering', offering);
    // On a wide screen the fingertips reach farther up the picture.
    // Short landscape views still need room for the edge controls.
    const fingers = w >= 900 && h >= 500 ? .445 : h > w ? .36 : .285;
    if (this.away && !this.pins[0].w) this.safeFoot = h - this.root.clientHeight;
    const foot = this.away ? this.safeFoot + 6 : Math.max(this.foot || (tall && !compact ? 118 : 96), offering ? h * fingers : 0);
    const near: Pin[] = [], left: Pin[] = [], right: Pin[] = [], none: Pin[] = [];
    for (const p of this.pins) {
      const s = p.act.on ? find(p.act) : null;
      // Once it is in sight it stays a little longer, so a rocking boat does not make it come and go.
      const was = p.mode, give = was === 'near' ? 16 : 0, ok = s && s.front && s.x > 26 - give && s.x < w - 26 + give && s.y > 30 - give && s.y < h - 40 + give; p.mode = ok ? 'near' : 'edge';
      if (ok) { p.vx = s.x; p.vy = s.y; p.rx = s.rx ?? 10; p.ry = s.ry ?? 10; p.free = !!s.free; p.hem = s.hem ?? false; near.push(p); } else if (s) (s.side < 0 ? left : right).push(p); else none.push(p);
      if (was !== p.mode) {
        p.el.classList.toggle('edge', !ok);
        if (p.quiet) p.el.classList.toggle('open', !ok || this.column);
        p.off = p.aim = null;
        if (!ok) { this.unlead(p); p.el.classList.remove('flip'); }
      }
      const l = !ok && !!s && s.side < 0, r = !ok && !!s && s.side > 0;
      if (!p.w || was !== p.mode || l !== p.el.classList.contains('toLeft') || r !== p.el.classList.contains('toRight')) {
        p.el.classList.toggle('toLeft', l); p.el.classList.toggle('toRight', r);
        const { way, full } = p.el.dataset;
        if (full) {
          const turn = (l || r) && way;
          const short = turn && (tall || h <= 480) && !this.column;
          const brief = ok && compact && !this.column && p.act.brief;
          p.el.classList.toggle('bearing', !!short);
          p.el.classList.toggle('brief', !!brief);
          p.say.textContent = (short && way) || brief || p.act.say;
          const cue = turn ? 'Turn toward ' + way : brief && !full.toLowerCase().includes(brief.toLowerCase()) ? brief : '';
          p.el.setAttribute('aria-label', cue ? cue + (cue.endsWith('?') ? ' ' : '. ') + full : full);
        }
        p.el.style.minWidth = ''; p.w = p.el.offsetWidth; p.h = p.el.offsetHeight;
      }
    }
    if (this.column) { for (const p of this.pins) p.el.classList.add('on'); return; }
    // What is out of sight waits at the side it is on. Everything else stands by its object and keeps clear of the rest.
    const put: Rect[] = [{ x: w - 62, y: 0, w: 62, h: 62 }, ...(card ? [card] : [])], keep = (p: Pin, x: number, y: number, W = Math.max(p.w, 44)) => { const H = Math.max(p.h, 44); this.move(p, x, y, dt, quick); put.push({ x, y, w: W, h: H }); };
    // Belonging to nothing in particular, some stand in a row along the bottom, or in as many rows as it takes.
    const rows: Pin[][] = [], wide = (l: Pin[]) => l.reduce((s, p) => s + Math.max(p.w, 44) + 10, -10), high = (l: Pin[]) => Math.max(...l.map(p => Math.max(p.h, 44))) + 8; for (const p of none) { const r = rows[rows.length - 1]; if (!r || wide([...r, p]) > w - 16) rows.push([p]); else r.push(p); }
    const deep = rows.reduce((s, r) => s + high(r), 0), broad = Math.max(0, ...rows.map(wide)); let at = h - foot - deep; for (const r of rows) { let x = w / 2 - wide(r) / 2; for (const p of r) { keep(p, x, at); x += Math.max(p.w, 44) + 10; } at += high(r); }
    // All of a list is as wide as its longest line, so it reads as one thing.
    // Where the two sides would run into each other, as they do on a phone, the shorter list stands on top of the longer.
    const span = (l: Pin[]) => Math.max(0, ...l.map(p => Math.max(p.w, 44))), tower = (l: Pin[]) => l.reduce((s, p) => s + Math.max(p.h, 44), 0), clash = left.length > 0 && right.length > 0 && span(left) + span(right) + GAP > w, low = tower(left) >= tower(right) ? left : right;
    const stack = (list: Pin[], side: -1 | 1) => { if (!list.length) return; const whole = list.reduce((s, p) => s + Math.max(p.h, 44), 0), W = Math.max(44, ...list.map(p => p.w)), out = W + 8, up = broad && w / 2 - broad / 2 < out ? deep : 0; let y = Math.max(60, h - foot - (tall || up || offering ? 8 : -30) - up - whole - (clash && list !== low ? tower(low) : 0)); for (const p of list) { const m = `${Math.ceil(W)}px`; if (p.el.style.minWidth !== m) p.el.style.minWidth = m; keep(p, side < 0 ? 0 : w - W, y, W); y += Math.max(p.h, 44); } };
    stack(left, -1); stack(right, 1);
    // On a crowded table a thing says what it is only when it is pointed at.
    const words = near.filter(p => {
      if (!p.quiet) return true; const open = p.el.matches(':hover, :focus-visible') || p.told > 0 && this.now < p.born + p.told; if (open !== p.el.classList.contains('open')) { p.el.classList.toggle('open', open); p.off = p.aim = null; p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; } if (open) return true;
      this.unlead(p); this.move(p, clamp(p.vx - 22, 0, w - 44), clamp(p.vy - 22, 0, h - 44), dt, true); put.push({ x: p.vx - 9, y: p.vy - 9, w: 18, h: 18 }); return false;
    });
    // Whatever can be done with one thing is one list, in the order it was written.
    const lists: Pin[][] = []; for (const p of words) { const l = lists.find(l => l[0].vx === p.vx && l[0].vy === p.vy); if (l) l.push(p); else lists.push([p]); }
    // Think it over when something new is said, and once more when the picture has come to rest.
    let sum = 0; for (const l of lists) sum += l[0].vx * 1.7 + l[0].vy; const rest = Math.abs(sum - this.sum) < .6 * lists.length, was = this.calm; this.sum = sum; this.calm = rest ? this.calm + dt : 0; const fresh = lists.some(l => !l[0].aim) || was < .4 && this.calm >= .4;
    // In a short landscape view the first instruction fits on one
    // line. Use the spare room to point to Dell below his fingers.
    const reserve = compact && !tall && !this.foot && !offering ? 82 : foot;
    const spots = place(lists.map(l => ({
      x: l[0].vx, y: l[0].vy, rx: l[0].rx,
      ry: compact && l[0].act.on === 'ferry.cord' ? l[0].ry / 3 : l[0].ry,
      w: Math.max(...l.map(p => Math.max(p.w, 44))),
      h: l.reduce((s, p) => s + Math.max(p.h, 44) + GAP, -GAP),
      was: l[0].aim, free: l[0].free, seated: l[0].hem === 'shoulder',
    })), { w, h, head: 8, foot: reserve }, put, avoid, bodies, fresh);
    lists.forEach((l, i) => {
      const s = spots[i], { vx, vy, free, hem, rx, ry } = l[0], flip = !free && s.x + s.w / 2 < vx; let y = s.y, first: Pin | null = null, least = Infinity; l[0].aim = [s.x - vx, s.y - vy];
      for (const p of l) { const W = Math.max(p.w, 44), H = Math.max(p.h, 44), x = free ? s.x + (s.w - W) / 2 : flip ? s.x + s.w - W : s.x; p.el.classList.toggle('flip', flip); this.stick(p, x - vx, y - vy, dt, quick); const d = Math.abs(clamp(vy, y, y + H) - vy) + Math.abs(clamp(vx, x, x + W) - vx); if (d < least) { least = d; first = p; } y += H + GAP; }
      for (const p of l) if (p === first && !free) this.lead(p, hem, rx, ry, avoid); else this.unlead(p);
    });
    // Stagger in presentation time, even when a draw takes longer
    // than all the labels. The town and its clock are unchanged.
    const ms = performance.now();
    for (const p of this.pins) p.el.classList.toggle('on', this.now >= p.born || ms >= p.revealAt);
    if (this.restoreFocus && this.pins[0]?.el.classList.contains('on')) {
      this.restoreFocus = false;
      this.focusFirst();
    }
    // Full-size type can make it impossible to fit every label. Keep the
    // same focus order, prices and first-press turns, with one scrollable
    // column instead of an unreachable action under another button. Judge
    // destinations, never labels passing each other on the way there.
    if ((tall || h <= 480) && !this.reconsider && !this.foot && !this.pins.some(p => p.quiet && !p.act.meta)) {
      const fixed = put.slice(card ? 2 : 1).filter(r => r.w >= 44);
      const all = fixed.concat(spots);
      const through = spots.some(s => s.line && all.some(r => r !== s && crosses(s.line!, r)));
      const tight = through || all.some((r, i) => r.x < -1 || r.y < 0 || r.x + r.w > w + 1 || r.y + r.h > h - 3 ||
        all.some((q, j) => i < j && q.x < r.x + r.w - 1 && r.x < q.x + q.w - 1 && q.y < r.y + r.h - 1 && r.y < q.y + q.h - 1));
      this.crowded = tight ? this.crowded + dt : 0;
      if (this.crowded >= .24) this.asColumn();
    }
  }
  private asColumn() {
    this.column = true;
    this.root.classList.add('column');
    for (const p of this.pins) {
      this.unlead(p);
      p.el.classList.remove('flip', 'bearing', 'brief');
      p.el.classList.add('open', 'on');
      p.el.style.minWidth = '';
      if (p.el.dataset.full) {
        p.say.textContent = p.act.say;
        if (p.mode === 'near') p.el.setAttribute('aria-label', p.el.dataset.full);
      }
    }
    this.root.scrollTop = 0;
    this.root.querySelector<HTMLElement>(':focus')?.scrollIntoView({block:'nearest'});
  }
  /** For how long nothing has moved, and where it all was. */
  private calm = 0; private sum = 0;
  private unlead(p: Pin) { if (p.led) { p.led = false; p.el.classList.remove('led'); } }
  /** A thin line from the words to what they are about. It starts at the edge of the words, so it never runs through them. */
  private lead(p: Pin, hem: Pin['hem'], rx: number, ry: number, faces: readonly Disc[]) {
    const l = lineTo({ x: p.vx, y: p.vy }, { x: p.x, y: p.y, w: Math.max(p.w, 44), h: Math.max(p.h, 44) }); if (!l) { this.unlead(p); return; } let [x1, y1, x0, y0] = l;
    // Nobody gets a dot in the chest, or in the eye. Theirs ends where they do. So does that of anything large.
    // The sock's reach covers its whole length along the ledge. Its
    // anchor, by contrast, is the cuff. Don't stop up in the window.
    if (!hem && rx > 70 && p.act.on !== 'ferry.socks' && p.act.on !== 'ferry.cord') { rx -= 9; ry -= 9; hem = true; }
    // Keep the text off the whole shoulder, but let the leader reach
    // the sleeve. The next person can be directly behind an elbow.
    if (hem === 'shoulder') { rx *= SHIRT.x; ry *= SHIRT.y; }
    if (hem) [x1, y1] = shorten(l, rx, ry, faces);
    const long = Math.hypot(x1 - x0, y1 - y0); if (long < 5) { this.unlead(p); return; } if (!p.led) { p.led = true; p.el.classList.add('led'); }
    p.lead.style.width = `${long.toFixed(1)}px`; p.lead.style.transform = `translate(${(x0 - p.x).toFixed(1)}px,${(y0 - p.y).toFixed(1)}px) rotate(${Math.atan2(y1 - y0, x1 - x0).toFixed(3)}rad)`;
  }
  /** Beside its object, wherever that goes. Only a change of place beside it takes a moment. */
  private stick(p: Pin, ox: number, oy: number, dt: number, quick: boolean) { const k = quick ? 1 : 1 - Math.exp(-dt * 12); if (!p.off) p.off = p.x < 0 || quick ? [ox, oy] : [p.x - p.vx, p.y - p.vy]; p.off[0] += (ox - p.off[0]) * k; p.off[1] += (oy - p.off[1]) * k; this.move(p, p.vx + p.off[0], p.vy + p.off[1], dt, true); }
  private move(p: Pin, x: number, y: number, dt: number, quick: boolean) { const k = p.x < 0 || quick ? 1 : 1 - Math.exp(-dt * 16); p.x += (x - p.x) * k; p.y += (y - p.y) * k; if (p.x < 0) { p.x = x; p.y = y; } p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }
}
