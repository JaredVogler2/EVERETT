// Black, eyelids and the few titles there are.
import { look } from '../render/look.ts';
import type { Curtain as Contract } from './performer.ts';
import { clamp, smooth, type Pulse } from './pulse.ts';
import type { V3 } from './performer.ts';

const el = (cls: string, text = '') => { const e = document.createElement('div'); e.className = cls; e.textContent = text; return e; };
export class Curtain implements Contract {
  private pulse: Pulse; private top = el('lid lid-top'); private low = el('lid lid-low'); private title = el('card'); private big = el('card-title'); private small = el('card-sub'); private run = 0;
  constructor(root: HTMLElement, pulse: Pulse) { this.pulse = pulse; this.title.append(this.big, this.small); this.title.setAttribute('aria-hidden', 'true'); root.append(this.top, this.low, this.title); this.set(1); }
  /** Whether there is anything to see behind it yet. It waits for that, but not for long. */
  ready: () => boolean = () => true; private patience = 6;
  private async wait(mine: number): Promise<boolean> { const most = this.patience; this.patience = 1.8; await this.pulse.wait(.07, false); await this.pulse.until(() => mine !== this.run || this.ready(), most); return mine === this.run; }
  async fade(to: number, s: number) { const from = look.uFade.value, mine = ++this.run; if (Math.abs(from - to) < .001) return; if (to < .05 && from > .95 && s > .05 && !await this.wait(mine)) return; if (to > .5 && from < .05) this.plain(); else { look.uWool.value.y = look.uWool.value.z = 0; } await this.pulse.tween(s, k => { if (mine === this.run) look.uFade.value = from + (to - from) * smooth(k); }, false); if (mine === this.run) { look.uFade.value = to; if (to < .001) this.plain(); } }
  /** Made of wool, or of nothing. Wool goes on from whatever is there, and is gone for good once it has come undone. */
  get wool(): boolean { return look.uWool.value.x > .5; }
  private plain() { look.uWool.value.set(0, 0, 0, 1); }
  /** So much of the picture has turned to wool, all of it at once. */
  soften(hue: V3, k: number) { look.uWoolHue.value.setRGB(...hue); look.uWool.value.set(k > 0 ? 1 : 0, k, 0, .5 + .5 * k); if (k >= 1) { look.uFade.value = 1; this.run++; } }
  /** Knit the picture over, from the foot of it up. The curtain is down when it is done, and nothing has to be drawn behind it. */
  async knit(hue: V3, s: number) {
    if (look.uFade.value > .95) return; const mine = ++this.run, w = look.uWool.value; look.uWoolHue.value.setRGB(...hue); w.set(1, 0, 0, 1); await this.pulse.tween(s, k => { if (mine === this.run) w.z = k; }, false); if (mine === this.run) { look.uFade.value = 1; w.set(1, 0, 1, 1); }
  }
  private set(open: number) { const away = clamp(open, 0, 1) * 104; this.top.style.transform = `translateY(${-away}%)`; this.low.style.transform = `translateY(${away}%)`; this.top.hidden = this.low.hidden = open >= 1; }
  /** Waking up: a crack, a blink, and then the room. */
  async lids(open: number, s: number) {
    this.set(1 - open); const mine = ++this.run; if (open && look.uFade.value > .95 && !await this.wait(mine)) return; look.uFade.value = 0; this.plain();
    await this.pulse.tween(s, k => this.set(open ? (k < .3 ? .22 * smooth(k / .3) : k < .45 ? .22 * (1 - smooth((k - .3) / .15) * .8) : .044 + .956 * smooth((k - .45) / .55)) : 1 - smooth(k)), false);
  }
  /** `until` is something that has to be ready before anybody sees behind it. */
  async card(title: string, sub = '', s = 3, until: Promise<unknown> | null = null) {
    this.big.textContent = title; this.small.textContent = sub; this.small.hidden = !sub; const over = s === 0;
    if (over) { this.title.className = 'card over on'; void this.pulse.wait(4.6, false).then(() => this.title.classList.remove('on')); return this.fade(0, 1.8); }
    await this.fade(1, .9); this.title.className = 'card on'; await this.pulse.wait(s); if (until) await until; this.title.classList.remove('on'); await this.pulse.wait(this.wool ? .35 : .7); await this.fade(0, this.wool ? 1.5 : 1.1);
  }
  clear() { this.title.classList.remove('on'); this.set(1); }
}
