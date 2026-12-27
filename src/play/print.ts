// The game as words. The text path, the transcript and the replay tool all say
// the same thing in the same order.
import type { Act, Beat, Pair, Row, View } from '../core/scene.ts';
import { clockText } from '../core/clock.ts';

export interface Line { kind: 'say' | 'see' | 'think' | 'hear' | 'time' | 'card' | 'note'; who?: string; via?: string; text: string }
export type Namer = (pid: number) => string;

/** What sort of thing is being said on the plate. A question needs no heading. */
export const LEAD: Record<Row['k'], string> = { ask: '', keep: 'And still', record: 'What happened', belief: 'What somebody thought', rule: 'How it works', had: 'To go on', hadnt: 'Not to go on', changed: 'Different', gain: 'Gained', loss: 'Lost', took: 'What it took', same: 'Either way', guess: 'You thought', proof: 'Checked' };
/** The heading of one row, and when it was, if that is part of it. */
export const headOf = (r: Pick<Row, 'k' | 't' | 'head'>): string => r.head ?? [LEAD[r.k], r.t === undefined ? '' : clockText(r.t)].filter(Boolean).join(', ');
const rowOf = (r: Row): Line => ({ kind: 'note', ...(headOf(r) ? { who: headOf(r) } : {}), text: r.text });
/** Two histories at one minute, one after the other. */
export const pairOf = (p: Pair): Line[] => p.was === p.now ? [{ kind: 'note', who: headOf({ k: 'same', t: p.t }), text: p.now }] : [{ kind: 'note', who: headOf({ k: p.k, t: p.t }), text: '' }, { kind: 'note', who: p.names[0], text: p.was }, { kind: 'note', who: p.names[1], text: p.now }];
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
    case 'cut':
      if (b.title) return { kind: 'card', text: b.title + (b.sub ? '\n' + b.sub : '') };
      // A fresh point of view can begin before the previous one ended.
      // Match the clock shown on stage, even if no minute has ticked yet.
      return b.fresh && b.who && b.place !== 'under' ? { kind: 'time', text: clockText(b.t) } : null;
    case 'card': return { kind: 'card', text: b.title + (b.sub ? '\n' + b.sub : '') };
    default: return null;
  }
}
/** Lines in order, with runs of clock ticks folded into the last one. */
export function linesOf(beats: readonly Beat[], name: Namer): Line[] {
  const out: Line[] = [];
  for (const b of beats) { if (b.b === 'note') { out.push(...b.rows.map(rowOf)); continue; } const l = lineOf(b, name); if (!l) continue; if (l.kind === 'time' && out.length && out[out.length - 1].kind === 'time') out.pop(); out.push(l); }
  return out;
}
/** What it costs in time, short enough for a label. Nobody plans an afternoon to the minute, so long ones are rounded. */
export function priceOf(a: Act): string { const c = a.cost ?? 0; if (!c) return ''; if (c < 60) return `${c} min`; const m = c < 180 ? Math.round(c / 5) * 5 : Math.round(c / 30) * 30; return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`; }
/** The same, for somebody who is being read to. */
export function priceSaid(a: Act): string { const p = priceOf(a), [, h, m] = /^(?:(\d+) h)? ?(\d+)?(?: min)?$/.exec(p) ?? []; return [h ? `${h} hour${h === '1' ? '' : 's'}` : '', m ? `${m} minute${m === '1' ? '' : 's'}` : ''].filter(Boolean).join(' '); }

const VIA: Record<string, string> = { far: 'some way off', radio: 'on the radio', phone: 'on the phone', page: 'written', wall: 'through the wall', low: 'quietly' };
export function print(v: View, name: Namer, color = true): string {
  const c = (n: number, s: string) => color ? `\x1b[${n}m${s}\x1b[0m` : s, out: string[] = [];
  for (const l of [...linesOf(v.beats, name), ...(v.pair ? pairOf(v.pair) : [])]) {
    if (l.kind === 'say') out.push(`  ${c(1, l.who!)}${l.via ? ` (${VIA[l.via] ?? l.via})` : ''}: ${l.text}`);
    else if (l.kind === 'think') out.push('  ' + c(3, l.text));
    else if (l.kind === 'hear') out.push('  ' + c(36, `♪ ${l.text}`));
    else if (l.kind === 'time') out.push(c(2, `— ${l.text}`));
    else if (l.kind === 'card') out.push(c(1, `\n== ${l.text} ==`));
    else if (l.kind === 'note') out.push('  ' + (l.who ? c(33, `[${l.who}]`) : '') + (l.who && l.text ? ' ' : '') + l.text);
    else out.push('  ' + l.text);
  }
  out.push(c(2, `[${v.key} · ${name(v.who)} · ${clockText(v.t)}]`));
  v.acts.forEach((a, i) => out.push(`   ${i + 1}. ${a.say}${a.weigh ? ' ◆' : ''}${priceOf(a) ? ` (${priceOf(a)})` : ''}${a.aside ? c(2, ` “${a.aside}”`) : ''}${a.off ? c(2, ` — ${a.off}`) : ''}${a.on ? c(2, `  @${a.on}`) : ''}`));
  return out.join('\n');
}
