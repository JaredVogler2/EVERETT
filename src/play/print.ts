// The game as words. The text path, the transcript and the replay tool all say
// the same thing in the same order.
import type { Act, Beat, View } from '../core/scene.ts';
import { clockText } from '../core/clock.ts';

export interface Line { kind: 'say' | 'see' | 'think' | 'hear' | 'time' | 'card'; who?: string; via?: string; text: string }
export type Namer = (pid: number) => string;

/** One beat as a line of text, or nothing when it only matters to the eye. */
export function lineOf(b: Beat, name: Namer): Line | null {
  switch (b.b) {
    case 'say': return { kind: 'say', who: b.as ?? name(b.who), text: b.text, ...(b.via ? { via: b.via } : {}) };
    case 'see': return { kind: 'see', text: b.text };
    case 'think': return { kind: 'think', text: b.text };
    case 'hear': return b.text ? { kind: 'hear', text: b.text } : null;
    case 'go': return b.text ? { kind: 'see', text: b.text } : null;
    case 'do': return b.text ? { kind: 'see', text: b.text } : null;
    case 'thing': return b.text ? { kind: 'see', text: b.text } : null;
    case 'clock': return { kind: 'time', text: clockText(b.t) };
    case 'cut': return b.title ? { kind: 'card', text: b.title + (b.sub ? '\n' + b.sub : '') } : null;
    case 'card': return { kind: 'card', text: b.title + (b.sub ? '\n' + b.sub : '') };
    default: return null;
  }
}
/** Lines in order, with runs of clock ticks folded into the last one. */
export function linesOf(beats: readonly Beat[], name: Namer): Line[] {
  const out: Line[] = [];
  for (const b of beats) { const l = lineOf(b, name); if (!l) continue; if (l.kind === 'time' && out.length && out[out.length - 1].kind === 'time') out.pop(); out.push(l); }
  return out;
}
export const priceOf = (a: Act): string => a.cost ? a.cost === 1 ? '1 min' : a.cost < 180 ? a.cost + ' min' : Math.round(a.cost / 60) + ' h' : '';

const VIA: Record<string, string> = { far: 'some way off', radio: 'on the radio', phone: 'on the phone', page: 'written', wall: 'through the wall', low: 'quietly' };
export function print(v: View, name: Namer, color = true): string {
  const c = (n: number, s: string) => color ? `\x1b[${n}m${s}\x1b[0m` : s, out: string[] = [];
  for (const l of linesOf(v.beats, name)) {
    if (l.kind === 'say') out.push(`  ${c(1, l.who!)}${l.via ? ` (${VIA[l.via] ?? l.via})` : ''}: ${l.text}`);
    else if (l.kind === 'think') out.push('  ' + c(3, l.text));
    else if (l.kind === 'hear') out.push('  ' + c(36, `♪ ${l.text}`));
    else if (l.kind === 'time') out.push(c(2, `— ${l.text}`));
    else if (l.kind === 'card') out.push(c(1, `\n== ${l.text} ==`));
    else out.push('  ' + l.text);
  }
  out.push(c(2, `[${v.key} · ${name(v.who)} · ${clockText(v.t)}]`));
  v.acts.forEach((a, i) => out.push(`   ${i + 1}. ${a.say}${a.weigh ? ' ◆' : ''}${priceOf(a) ? ` (${priceOf(a)})` : ''}${a.aside ? c(2, ` “${a.aside}”`) : ''}${a.off ? c(2, ` — ${a.off}`) : ''}${a.on ? c(2, `  @${a.on}`) : ''}`));
  return out.join('\n');
}
