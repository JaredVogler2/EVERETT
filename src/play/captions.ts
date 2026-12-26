// Words, and where they come from. One line at a time, long enough to read,
// with a small mark when the speaker is behind you.
import type { Beat } from '../core/scene.ts';
import type { Pulse } from './pulse.ts';

export type Kind = 'say' | 'think' | 'hear' | 'see' | 'time' | 'note';
export interface Shown { kind: Kind; text: string; who?: string; mine?: boolean; via?: string }
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
const HOW: Record<string, string> = { radio: 'on the radio', phone: 'on the phone', page: 'written down', wall: 'through the wall', low: 'quietly', far: '' };
/** *word* is the only markup a line may carry. */
export function dress(into: HTMLElement, text: string) { into.textContent = ''; text.split(/(\*[^*]+\*)/).forEach(p => { if (/^\*.+\*$/.test(p)) { const i = document.createElement('em'); i.textContent = p.slice(1, -1); into.append(i); } else if (p) into.append(p); }); }

export class Captions {
  private box = el('div', 'cap'); private line = el('p', 'cap-line'); private name = el('span', 'cap-name'); private words = el('span', 'cap-words'); private side = el('span', 'cap-side');
  private sound = el('p', 'cap-sound'); private clock = el('p', 'cap-clock'); private log: HTMLElement;
  /** Seconds a line stays, by how fast this person reads. 1 is ordinary. */
  pace = 1; sounds = true; describe = false; speech = true; private until = 0; private soundUntil = 0; private clockUntil = 0; private now = 0;
  history: Shown[] = [];
  /** Somebody who would rather say when they have read it. Then every line waits for a tap, a key or this button. */
  waits = false; private up: '' | 'line' | 'sound' = ''; private next = el('button', 'cap-next', 'Next'); private again = false;
  constructor(root: HTMLElement) {
    this.next.type = 'button'; this.next.hidden = true; this.line.append(this.side, this.name, this.words); this.box.append(this.sound, this.line, this.next); root.append(this.box, this.clock);
    // Everything also goes to a quiet list that a screen reader follows in order.
    this.log = el('div', 'heard'); this.log.setAttribute('role', 'log'); this.log.setAttribute('aria-live', 'polite'); this.log.setAttribute('aria-label', 'What is happening'); root.append(this.log);
  }
  static seconds(text: string, pace = 1): number { return Math.max(1.15, .72 + text.replace(/\*/g, '').length * .0475) / pace; }
  note(s: Shown) { this.history.push(s); if (this.history.length > 400) this.history.splice(0, 100); const p = document.createElement('p'); p.textContent = (s.who ? s.who + (s.via && HOW[s.via] ? ', ' + HOW[s.via] : '') + ': ' : '') + s.text.replace(/\*/g, ''); this.log.append(p); while (this.log.childElementCount > 24) this.log.firstChild!.remove(); }
  /** Returns how long to wait before the next line. */
  show(s: Shown): number {
    this.note(s); const t = Captions.seconds(s.text, this.pace); this.up = '';
    if (s.kind === 'hear') { if (this.sounds) { dress(this.sound, s.text); this.sound.classList.add('on'); this.soundUntil = this.now + t + .8; this.up = 'sound'; } return Math.min(t * .55, 1.8); }
    if (s.kind === 'see' && !this.describe) return 0;
    if (s.kind === 'say' && !this.speech) return t; this.up = 'line';
    this.line.className = `cap-line on ${s.kind}${s.mine ? ' mine' : ''}${s.via ? ' via-' + s.via : ''}`; this.name.textContent = s.who ?? ''; this.name.hidden = !s.who; dress(this.words, s.text); this.until = this.now + t + .35; return t;
  }
  /** Long enough to read what is up, or until somebody says that they have. */
  async read(pulse: Pulse, s: number): Promise<void> {
    const up = this.up, b = this.next; this.up = ''; if (!this.waits || !up) return pulse.wait(s); if (up === 'line') this.until = Infinity; else this.soundUntil = Infinity;
    b.onclick = () => pulse.hurry(); b.hidden = false; if (this.again) b.focus({ preventScroll: true }); await pulse.wait(Infinity); this.again = document.activeElement === b; b.hidden = true; if (up === 'line') this.until = this.now + .3; else this.soundUntil = this.now + .8;
  }
  /** -1 left, 1 right, 0 in view, 2 behind. */
  from(where: number) { this.side.textContent = where === -1 ? '‹' : where === 1 ? '›' : where === 2 ? '⌄' : ''; this.side.hidden = where === 0; }
  tick(time: string) { this.clock.textContent = time; this.clock.classList.add('on'); this.clockUntil = this.now + 2.6; }
  update(dt: number) { this.now += dt; if (this.now > this.until) this.line.classList.remove('on'); if (this.now > this.soundUntil) this.sound.classList.remove('on'); if (this.now > this.clockUntil) this.clock.classList.remove('on'); }
  hold(on: boolean) { this.box.classList.toggle('low', on); }
  clear() { this.until = this.soundUntil = 0; this.line.classList.remove('on'); this.sound.classList.remove('on'); }
}
export type { Beat };
