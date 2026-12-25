// Little stories nobody wrote, for trying the search where the real scenes never
// go: other people making up their own minds, the same thing decided twice, ways
// that are only open if something else happened, looks that nobody could take in
// another history. Every one is a few scenes over eight yes-or-no facts.
import type { Goal } from '../../src/core/butterfly.ts';
import type { Rig } from '../../src/core/game.ts';
import type { Act, Script } from '../../src/core/scene.ts';
import type { World } from '../../src/core/world.ts';
import { dice, TRAP } from './kit.ts';

type Bits = number;
interface Way { id: string; /** Only open while this fact holds, or while it does not. */ needs?: [bit: number, on: boolean]; flips: Bits; /** Flips this too if they put an odd number to it. */ odd: Bits }
type Step = { t: 'commit'; name: string; ways: Way[]; self: [bit: number, yes: number, no: number]; looks: { id: string; needs?: [number, boolean] }[] } | { t: 'mind'; name: string; ways: Way[]; self: [number, number, number] } | { t: 'if'; bit: number; on: boolean; then: Step[] };
export interface Story { rig: Rig; goals: Goal[]; /** How it is made, for when it goes wrong. */ plan: { scene: string; steps: Step[] }[] }
const bitsOf = (w: World): Bits => Number(w.story.flags.bits ?? 0), has = (b: Bits, n: readonly [number, boolean] | undefined): boolean => !n || (b >> n[0] & 1) === (n[1] ? 1 : 0);

export function madeUp(seed: number): Story {
  const d = dice('made up', seed); let left = 5 + d(2), names = 0;
  const need = (): [number, boolean] | undefined => d(3) ? undefined : [d(8), d(2) === 0], ways = (n: number): Way[] => Array.from({ length: n }, (_, i) => ({ id: 'abc'[i], ...(i && d(2) ? { needs: need() } : {}), flips: 1 << d(8) | (d(2) ? 1 << d(8) : 0), odd: d(4) ? 0 : 1 << d(8) })), self = (n: number): [number, number, number] => [d(8), d(n), d(n)];
  const steps = (deep: number): Step[] => {
    const out: Step[] = []; for (let k = 0; k < 1 + d(2) && left > 0; k++) {
      if (deep < 2 && d(3) === 0) { out.push({ t: 'if', bit: d(8), on: d(2) === 0, then: steps(deep + 1) }); continue; }
      left--; const n = 2 + (d(3) === 0 ? 1 : 0), name = d(5) === 0 && names ? `q${d(names)}` : `q${names++}`;
      out.push(d(4) === 0 ? { t: 'mind', name: 'm' + name, ways: ways(n), self: self(n) } : { t: 'commit', name, ways: ways(n), self: self(n), looks: d(2) ? [{ id: 'look', ...(d(2) ? { needs: need() } : {}) }, { id: 'peer' }] : [] });
    } return out;
  };
  const plan: Story['plan'] = []; for (let i = 0; i < 5 && (left > 0 || i < 2); i++) plan.push({ scene: i ? `s${i}` : 'nell', steps: steps(0) });
  // Now and then the last scene is somewhere they have been before.
  if (plan.length > 2 && d(3) === 0) plan.push({ scene: plan[1].scene, steps: plan[1].steps });
  const stops = plan.map((_, i) => i), scenes: Record<string, Script> = {};
  const run = (steps: Step[]): Script => function* (s) {
    const w = s.world, set = (b: Bits): void => { w.story.flags.bits = bitsOf(w) ^ b; };
    for (const x of steps) {
      if (x.t === 'if') { if (has(bitsOf(w), [x.bit, x.on])) yield* run(x.then)(s); continue; }
      const now = bitsOf(w), own = x.ways[now >> x.self[0] & 1 ? x.self[1] : x.self[2]].id, offered = x.ways.map(o => ({ id: o.id, say: o.id, ...(has(now, o.needs) ? {} : { off: 'Not today.' }) }));
      if (x.t === 'mind') { const key = made(w, `${s.tag}/${x.name}`), chosen = s.mind(key, 5, offered, () => own); set(x.ways.find(o => o.id === chosen)!.flips); continue; }
      for (const looked = new Set<string>(); ;) {
        const looks: Act[] = looked.size < 2 ? x.looks.filter(l => !looked.has(l.id) && has(now, l.needs)).map(l => ({ id: l.id, say: l.id })) : [];
        const { a, p } = yield* s.ask(x.name, [...looks, ...offered.map(o => ({ ...o, weigh: true }))], { self: own, who: 4 }); const way = x.ways.find(o => o.id === a); if (!way) { looked.add(a); continue; }
        set(way.flips); if (typeof p === 'number' && p % 2) set(way.odd); break;
      }
      s.pass(1);
    }
    const n = Number(w.story.flags.at ?? 0) + 1; w.story.flags.at = n; w.story.flags['then' + n] = bitsOf(w);   // what is settled stays settled
    w.story.next = n < plan.length ? plan[n].scene : 'end';
  };
  for (const p of plan) scenes[p.scene] = run(p.steps); scenes.end = function* (s) { for (;;) yield* s.ask('rest', [{ id: 'rest', say: 'Rest' }], { self: 'rest' }); };
  const goals: Goal[] = Array.from({ length: 6 }, (_, i) => { const [a, b, c] = [d(8), d(8), d(8)], kind = d(4), after = 1 + stops[d(stops.length)], f = (n: Bits): boolean => { const x = (n >> a & 1) === 1, y = (n >> b & 1) === 1, z = (n >> c & 1) === 1; return kind === 0 ? x && y : kind === 1 ? x && y && !z : kind === 2 ? x !== y : x && (y || z); }; return { id: `g${i}`, touches: d(2) ? ['x'] : ['y'], settled: w => Number(w.story.flags.at ?? 0) >= after, met: w => f(Number(w.story.flags['then' + after])) }; });
  const no = (): never => { throw new Error(TRAP); }; return { rig: { scenes, town: no, open: no, content: 'made up' }, goals, plan };
}
/** Minds have to have names of their own, however often somebody makes one up. */
const made = (w: World, key: string): string => { const n = w.decisions.filter(d => d.key.split('~~')[0] === key).length; return key.slice(key.indexOf('/') + 1) + (n ? `~~${n + 1}` : ''); };
