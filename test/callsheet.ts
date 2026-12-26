// Everything the scripts ask the stage for, gathered by living through them.
import type { Beat, View } from '../src/core/scene.ts';
import { LAYOUT } from '../src/play/layout.ts';
import type { Mesh } from '../src/render/kit.ts';
import type { Piece } from '../src/render/pieces/index.ts';
import { wander } from './wander.ts';

export class CallSheet {
  /** Name, and one place it was asked for. */
  readonly names = new Map<string, string>(); readonly things = new Map<string, Set<string>>(); readonly sets = new Map<string, Set<string>>(); readonly places = new Map<string, string>(); readonly doing = new Map<string, string>(); readonly cues = new Map<string, string>(); readonly plays = new Map<string, string>(); readonly hows = new Map<string, string>(); readonly rides = new Set<string>(); readonly byPlace = new Map<string, Set<string>>();
  private seen = new Set<string>(); private place = '';
  private name(h: unknown, where: string) { if (typeof h !== 'string' || !h || h === 'me' || /^p:\d+$/.test(h)) return; if (!this.names.has(h)) this.names.set(h, where); let s = this.byPlace.get(this.place); if (!s) this.byPlace.set(this.place, s = new Set()); s.add(h); }
  note(v: View): void {
    const at = v.key + '|' + v.beats.length; void at; const w = v.key;
    for (const b of v.beats as Beat[]) {
      const x = b as unknown as Record<string, unknown>; if (b.b === 'cut') { this.place = b.place; if (!this.places.has(b.place)) this.places.set(b.place, w); }
      for (const k of ['at', 'mark', 'look', 'gaze', 'to'] as const) { if (k === 'at' && b.b === 'clock') continue; if (b.b === 'fade' || (b.b === 'say' && k === 'to')) continue; this.name(x[k], w); }
      if (b.b === 'thing') { let s = this.things.get(b.id); if (!s) this.things.set(b.id, s = new Set()); s.add(String(b.state ?? '')); } if (b.b === 'set') { let s = this.sets.get(b.piece); if (!s) this.sets.set(b.piece, s = new Set()); s.add(JSON.stringify(b.opt)); }
      if (b.b === 'do' && !this.doing.has(b.act)) this.doing.set(b.act, w); if ((b.b === 'be' || b.b === 'me') && typeof x.act === 'string' && !this.doing.has(x.act)) this.doing.set(x.act, w); if (b.b === 'hear' && !this.cues.has(b.cue)) this.cues.set(b.cue, w); if (b.b === 'ride') this.rides.add(b.id);
    }
    for (const a of v.acts) { this.name(a.on, w + '=' + a.id); if (a.play && !this.plays.has(a.play)) this.plays.set(a.play, w + '=' + a.id); if (a.how && !this.hows.has(a.how)) this.hows.set(a.how, w + '=' + a.id); }
  }
  live(seeds: readonly number[], from: string, until: string | ((scenes: string[]) => boolean), most = 1600): this { for (const seed of seeds) wander(seed, from, (_g, s) => typeof until === 'string' ? s.at(-1) === until : until(s), { most, check: v => this.note(v) }); return this; }
}
/** Every mark and anchor there is, from every piece that is laid out. */
export function stage(PIECES: Record<string, Piece>): { marks: Map<string, string>; anchors: Map<string, string>; pieces: Record<string, Mesh> } {
  const marks = new Map<string, string>(), anchors = new Map<string, string>(), pieces: Record<string, Mesh> = {};
  for (const e of LAYOUT) { const p = PIECES[e.piece]; if (!p) continue; const m = p(e.opt); pieces[e.piece] = m; for (const k of Object.keys(m.marks)) marks.set(k, e.piece); for (const k of Object.keys(m.anchors)) anchors.set(k, e.piece); }
  return { marks, anchors, pieces };
}
