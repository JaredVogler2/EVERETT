// What can be said about a history without telling it again: whose life it has
// come to, what somebody did differently in it, and which things have been
// handed on. Worked out where the game lives and sent to the page as plain data.
import type { Pid, Pronoun } from '../../core/cast.ts';
import { Game, type Cmd } from '../../core/game.ts';
import { SPOTS, type SpotId } from '../../core/places.ts';
import { HAND } from '../../content/cards.ts';
import type { Decision, View, Work } from '../../core/scene.ts';
import type { World } from '../../core/world.ts';

/** The one thing somebody did differently, and what they did in the history this one grew out of. */
export interface Change { first: string; pron: Pronoun; t: number; did: string; /** Nothing if it never came up there. */ other?: string; /** It came up, and there they left it alone. */ never?: true }
export interface About {
  id: string;
  /** Nobody, between one person and the next. */
  first: string; pron: Pronoun; t: number;
  change?: Change;
  /** Somebody looked at something else first, or put it another way. Nothing that was weighed came out differently. */
  small?: true;
  /** Whose question it grew from, and when that was. */
  grew?: { first: string; t: number };
  /** Nothing has been done in it yet. */
  waiting?: boolean;
}
/** A thing, and everybody it has belonged to. */
export interface Kept { id: string; name: string; now: number; trail: { t: number; who: string; how: string }[] }
/** Something found out at the table: whose question it was, and what it came to. */
export interface Punched { /** Whose hand it's in. */ hand: string; /** Nobody, if it was only ever ours. */ first: string; ask: string; say: string; /** It was asked about the history we're in, or about one with a name, or about one that isn't there any more. */ here: boolean; history: string; gone: boolean }
/** How the game knows people by name. */
export type Namer = (w: World, pid: Pid) => { first: string; pron: Pronoun };

const curly = (s: string): string => s.replace(/'/g, '’');
const said = (d: Decision, id: string): string => d.options.find(o => o.id === id)?.say ?? '';

/** One that begins in somebody's seat, with a thing they never did. This is that thing, in the words it was offered in, and whoever did it. */
function* doorOf(g: Game, id: string, name: Namer): Generator<Work, Change | undefined, void> {
  const doc = g.save(), b = doc.branches.find(x => x.id === id)!, its = doc.branches.find(x => x.id === b.from!.id)!.log, part = (k: string) => [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/'))], alike = (x: Cmd | undefined, y: Cmd | undefined) => !!x && !!y && part(x.k)[1] === part(y.k)[1] && x.a === y.a;
  // For as long as they only looked on, both histories say the same. They may have sat there more than once.
  let n = 0; for (let p = 0; p < its.length; p++) if (part(its[p].k)[0].replace(/~\d+$/, '') === b.start!.scene) { let i = 0; while (alike(its[p + i], b.log[i])) i++; n = Math.max(n, i); }
  const did = b.log[n]; if (!did) return undefined; const { view: v, world: w } = yield* Game.open(g.rig, { ...doc, here: id, branches: [{ ...b, log: b.log.slice(0, n) }] }), act = v.acts.find(a => a.id === did.a); if (!act) return undefined;
  const { first, pron } = name(w, v.who); return { first, pron, t: v.t, did: act.say, never: true };
}

/** Reads one history, and the one it grew from. Whoever is playing stays where they are. */
export function* aboutOf(g: Game, id: string, name: Namer): Generator<Work, About, void> {
  const here = g.here, b = g.list().find(x => x.id === id); if (!b) throw new RangeError('No such history');
  // `visit` moves us there. We only want to look, so we come straight back, and before looking anywhere else, so that this life stays warm.
  const look = function* (x: string): Generator<Work, { v: View; w: World }, void> { const v = yield* g.visit(x), w = g.world; g.here = here; return { v, w }; };
  const { v, w } = yield* look(id), who = v.who ? name(w, v.who) : { first: '', pron: 'they' as const }, out: About = { id, first: who.first, pron: who.pron, t: v.t }; if (!b.from) return out;
  if (b.length <= b.from.at) return { ...out, waiting: true, grew: { first: who.first, t: v.t } };
  const door = b.opens && !b.from.at ? yield* doorOf(g, id, name) : undefined; if (door) return { ...out, change: door };
  const first = w.decisions.find(d => g.find(d.key, id) >= b.from!.at); if (first) out.grew = { first: name(w, first.who).first, t: first.t };
  const its = new Map((yield* look(b.from.id)).w.decisions.map(d => [d.key, d])), d = w.decisions.find(x => { const o = its.get(x.key); return o && o.chosen !== x.chosen; });
  if (!d) { const { branches } = g.save(), [mine, its] = [id, b.from.id].map(x => branches.find(y => y.id === x)!.log.slice(b.from!.at)); if (mine.some((c, i) => i < its.length && (c.k !== its[i].k || c.a !== its[i].a))) out.small = true; }
  else { const p = name(w, d.who), other = said(its.get(d.key)!, its.get(d.key)!.chosen), did = said(d, d.chosen); if (did) out.change = { first: p.first, pron: p.pron, t: d.t, did, ...(other ? { other } : {}) }; }
  return out;
}

/** In the order they were found out. */
export function punchedIn(g: Game, name: Namer): Punched[] {
  const all = new Map(g.list().map(h => [h.id, h.name])); return g.found.map(f => ({ hand: f.who === undefined ? 'you' : HAND[f.who] ?? 'you', first: f.who === undefined ? '' : name(g.world, f.who).first, ask: curly(f.ask), say: curly(f.say), here: f.here === g.here, history: all.get(f.here) ?? '', gone: !all.has(f.here) }));
}

/** In the order they came along. */
export function keptIn(w: World, name: Namer): Kept[] {
  const hands = (x: Pid | SpotId): string => typeof x === 'number' ? name(w, x).first : curly(SPOTS[x]?.name ?? x);
  return Object.values(w.story.keepsakes).filter(k => k.trail.length).map(k => ({ id: k.id, name: curly(k.name), now: w.t, trail: k.trail.map(x => ({ t: x.t, who: hands(x.to), how: curly(x.how) })) }));
}
