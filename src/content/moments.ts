// Any minute of the old evening, or of that afternoon, as it stood in one
// history or another. Everybody is put where they had got to by then. Nothing
// here decides anything: it only knows how to look something up and show it.
import { DELL, HOLLIS, INES, ARI, JO, KIT, NELL, PIM, RUTH, SIX_PM, THREE, TOLLY, went, WREN, type EveningFacts } from '../core/evening.ts';
import type { Handle, Scene, Stance } from '../core/scene.ts';
import { RING, type Job } from '../core/shift.ts';
import type { World } from '../core/world.ts';
import { handedFrom, planned, THREE_PM } from './hangar.ts';
import { numbers, who } from './tell.ts';

/** Somewhere to stand, and something to look at. */
export interface Shot { place: string; mark: Handle; look: Handle; on?: string; stance?: Stance }
export interface Moment {
  /** When to look, if all you want is to see how it came out. */
  t: number;
  /** When to look at two of them, if that depends on which two. */
  both?: (a: World, b: World) => number;
  /** Near enough to see whose doing it was. */
  near: (w: World, t: number) => Shot;
  /** Far enough back to see what difference it made. The same spot in every history. */
  wide: Shot;
  /** What the thread is tied to. */
  knot: Handle;
  stage: (s: Scene, w: World, t: number, wide: boolean) => void;
}
const TEO = who('teo'), IMOGEN = who('imogen'), CASS = who('cass'), MAGS = who('mags'), OSRIC = who('osric'), LOTTIE = who('lottie'), EMMETT = who('emmett'), PRIYA = who('priya'), BRAM = who('bram'), TAM = who('tam'), ODIE = who('odie'), FINCH = who('finch'), ETTA = who('etta'), MABEL = who('mabel');
const at = (m: number) => SIX_PM + m, ev = (w: World) => w.story.evening as Omit<EveningFacts, 'record'>;
const gone = (e: Omit<EveningFacts, 'record'>) => e.stayed.includes(DELL);

type Side = 'west' | 'river' | 'east' | 'room' | 'hall' | 'platform';
/** The old evening, at one minute, from one side of the river. */
function evening(s: Scene, w: World, t: number, side: Side): void {
  const e = ev(w), n = numbers(w), m = t - SIX_PM, off = gone(e), held = e.late, boat = t < e.ferryIn;
  s.ride('freight', at(4), at(n.runnersAt - 1), 'north').ride('ferry', e.ferryLeft, e.ferryIn, 'west').ride('bus', e.busLeft, e.stationAt, 'road');
  if (e.ride === 'launch') s.ride('launch', at(n.launchReady), e.crossedAt, 'west'); else s.moor('launch', 'west');
  const deck = () => {
    s.put(NELL, 'ferry.nell', t === e.ferryLeft ? { stance: 'helm', act: 'pull', at: 'ferry.cord' } : { stance: 'helm', gaze: held && t < e.ferryLeft ? 'crossing.kit' : 'ferry.ahead' });
    for (const [p, k] of [[EMMETT, 0], [MAGS, 1], [LOTTIE, 3], [OSRIC, 4], [PRIYA, 6]] as const) s.put(p, 'ferry.seat' + k, { stance: 'sit' });
    s.thing('tuba', `p:${OSRIC}`).thing('pie', `p:${MAGS}`); if (!off || m < n.runnersAt) s.put(DELL, 'ferry.dell', { stance: 'sit', act: 'drum', at: 'ferry.dellRail' });
    if (held && m >= n.runnersAt && e.ride === 'ferry') { if (went(e, KIT) && t > e.ferryLeft) s.put(KIT, 'ferry.next', { stance: 'sit' }); if (went(e, JO) && t > e.ferryLeft) s.put(JO, went(e, KIT) ? 'ferry.dell' : 'ferry.next', { stance: 'sit' }); }
    s.put(TOLLY, held && t === e.ferryLeft ? 'pier.tolly' : 'ferry.tolly', held && t === e.ferryLeft ? { act: 'palm' } : {});
  };
  if (side === 'west' || side === 'river') {
    if (boat) deck();
    const launched = e.ride === 'launch' && m >= n.launchReady, kitOver = went(e, KIT), joOver = went(e, JO), by = held ? ['pier.kit', 'pier.jo'] : ['pier.launchKit', 'pier.launchJo'], keep = w.story.choices.runner !== 'give';
    if (!(launched && t >= e.crossedAt)) s.put(BRAM, 'launch.helm', { stance: 'sit' });
    if (m < n.runnersAt) { s.put(KIT, 'crossing.kit', { act: 'breathless' }).put(JO, 'crossing.jo', { act: 'breathless' }); return; }
    const left = held ? t > e.ferryLeft : launched, name = (p: number) => `p:${p}`;
    if (!left || !kitOver) s.put(KIT, by[0], { gaze: left ? (held ? 'ferry' : 'launch') : name(held ? TOLLY : BRAM) }); if (!left || !joOver) s.put(JO, by[1], { gaze: left ? (held ? 'ferry' : 'launch') : name(KIT) });
    if (left && !held) { if (kitOver) s.put(KIT, 'launch.seat1', { stance: 'sit', act: 'write', at: 'launch.seat1' }); if (joOver) s.put(JO, 'launch.seat1', { stance: 'sit' }); }
    if (!left) s.thing('token', keep ? name(KIT) : name(JO), 'palm');
    if (off && m >= n.runnersAt) s.put(DELL, 'pier.head', m >= 60 ? { act: 'drum', at: 'pier.rail' } : { gaze: 'ferry' });
    return;
  }
  if (side === 'east') {
    const away = t >= e.busLeft, seats = [1, 3, 4, 6, 7, 8, 9], six = [DELL, MAGS, OSRIC, LOTTIE, EMMETT, PRIYA].filter(p => p !== DELL || !off);
    if (!away || t < e.busLeft + 1) { s.put(RUTH, 'bus.driver', { stance: 'drive' }); s.put(TEO, 'bus.seat2', { stance: 'sit' }).put(IMOGEN, 'bus.seat0', { stance: 'sit' }).put(CASS, 'bus.seat5', { stance: 'sit' }).thing('case', `p:${CASS}`); }
    if (!boat) {
      s.put(NELL, 'ferry.nell', { stance: 'helm' });
      if (e.six) { if (!away) six.forEach((p, i) => s.put(p, t - e.ferryIn < 1 ? ['landing.step', 'square.c7', 'square.c2', 'bus.outside', 'square.c4', 'square.c5'][i] : `bus.seat${seats[i]}`, t - e.ferryIn < 1 ? { act: 'breathless' } : { stance: 'sit' })); }
      else { for (const [p, k] of [[EMMETT, 'square.c7'], [MAGS, 'shelter.stand'], [OSRIC, 'square.c2'], [LOTTIE, 'square.bench'], [PRIYA, 'shelter.sit0'], ...(off ? [] : [[DELL, 'landing.kerb'] as const])] as const) s.put(p, k, k === 'square.bench' || k === 'shelter.sit0' ? { stance: 'sit' } : { gaze: 'bus.stop' }); }
      if (!e.six || !away) s.thing('tuba', `p:${OSRIC}`);
    }
    if (m >= n.ariAt) { if (!e.ari) s.put(ARI, 'square.c3', { act: m === n.ariAt ? 'breathless' : 'hide' }); else if (!away) s.put(ARI, m === n.ariAt ? 'bus.outside' : 'bus.seat9', m === n.ariAt ? { act: 'breathless' } : { stance: 'sit' }); }
    if (e.ride !== 'none' && t >= e.crossedAt && t < e.crossedAt + 2) { const over = [KIT, JO].filter(p => went(e, p)); over.forEach((p, i) => s.put(p, i ? 'square.c1' : 'landing.kerb', { act: 'breathless' })); }
    return;
  }
  if (side === 'room') {
    const kit = went(e, KIT) && t >= e.crossedAt + 2, dark = m >= n.due && !e.story;
    s.put(WREN, 'wren.bed', { stance: 'lie' }).put(ODIE, 'wren.odie', { stance: 'lie' }).put(TAM, 'wren.tam', { stance: 'lie', act: 'sleep' }).thing('lamp', 'wren.lamp', dark ? 'off' : 'on');
    if (kit && !dark) s.put(KIT, 'wren.bedside', { stance: 'sit', act: 'read', at: 'wren.page', gaze: `p:${WREN}` }).put(INES, 'wren.table1', { stance: 'sit', gaze: `p:${KIT}` }).thing('heron', 'wren.page', 'wound');
    else s.put(INES, dark ? 'wren.door' : 'wren.bedside', dark ? { gaze: `p:${WREN}` } : { stance: 'sit', gaze: `p:${WREN}` });
    if (kit && dark) s.put(KIT, 'wren.bedside', { stance: 'sit', gaze: `p:${WREN}` });
    return;
  }
  if (side === 'hall') {
    s.set('hall', { use: 'club' }).put(PIM, 'hall.stage2', { gaze: e.club ? `p:${JO}` : 'hall.door', act: e.club ? 'wave' : 'talk' }).thing('robot', 'hall.robot', 'collar').put(FINCH, 'hall.finch', { stance: 'sit', gaze: `p:${PIM}` }).put(MABEL, 'hall.c4', { stance: 'sit', gaze: `p:${PIM}` });
    if (went(e, JO) && t >= e.crossedAt + 2) s.put(JO, 'hall.aisle', { gaze: `p:${PIM}`, act: e.club ? 'wave' : 'breathless' });
    return;
  }
  const in_ = e.stationAt <= at(n.train) - 1, there = t >= e.stationAt; s.set('station', { train: t < at(n.train) || (in_ && t <= at(n.train)) ? 'in' : 'gone' });
  if (there) THREE.forEach((p, i) => { if (!(e.three && t >= at(n.train))) s.put(p, ['station.a', 'station.b', 'station.c'][i], { gaze: 'station.train' }); else s.put(p, ['station.in0', 'station.in1', 'station.in2'][i], { gaze: 'station.a' }); }); s.thing('case', there && !e.three ? 'station.c' : null).thing('sandwich', there && !e.three ? `p:${TEO}` : null, 'halves');
}

// ---- the first shift
const flag = (w: World, k: string) => w.story.flags[k];
function afternoon(s: Scene, w: World, t: number): void {
  const f = planned(w), from = handedFrom(w), m = t - THREE_PM, home = flag(w, 'w18.until') === 'home', left = home && m > f.leaveBy, lesson = f.jobs.find(j => j.id === 'workshop')!, looking = f.jobs.find(j => m >= j.check && m <= j.finish), bench = flag(w, 'w18.bench') as Job, done = (id: Job) => f.jobs.find(j => j.id === id)!.finish;
  s.set('hangarInside', { year: 18, bays: 2, four: 'shut' }).set('floor.clock', { fast: 4 }).set('craft.island', { out: f.freightOnTime && m >= done('freight'), done: !f.freightOnTime && f.freightReleased && m >= done('freight') }).set('craft.yellow', { out: f.showOnTime && m >= done('show'), done: !f.showOnTime && f.showReleased && m >= done('show') });
  if (m < 180) s.put(JO, 'bay2.work0', { act: 'wrench', at: 'bay2.craft' }); if (from.hands && m < 180) s.put(ARI, 'bay2.work1', { act: 'hammer', at: 'bay2.craft' }); if (from.tool && m < 180) s.put(CASS, 'bay1.work0', { act: 'wrench', at: 'bay1.craft' }).thing('case', `p:${CASS}`);
  const teaching = m >= lesson.start && m < lesson.end && !left; s.put(ETTA, 'floor.prep1', { act: teaching ? 'wrench' : 'read', at: 'prep.top' });
  if (looking && looking.finish <= f.cutoff) s.put(HOLLIS, looking.finish === m ? 'floor.time' : 'floor.machine', looking.finish === m ? { act: 'write', at: 'floor.rack' } : { act: 'read', at: 'floor.machineWork' }); else s.put(HOLLIS, 'floor.orders', { gaze: 'floor.board' });
  if (!left) {
    const first = f.jobs[0].end, spot = m <= 0 ? 'floor.board' : home && m === f.leaveBy ? 'floor.coats' : teaching || (bench === 'workshop' && m < first) ? 'floor.prep' : m < first ? (bench === 'freight' ? 'floor.prep' : 'floor.bench2') : 'floor.board';
    s.put(WREN, spot, spot === 'floor.coats' ? { act: 'put', at: 'floor.coat' } : spot === 'floor.board' ? { act: m <= 0 ? 'press' : undefined, at: m <= 0 ? 'floor.pegs' : undefined, gaze: 'floor.pegs' } : spot === 'floor.prep' ? { gaze: teaching || bench === 'workshop' ? `p:${ETTA}` : 'prep.bolts', act: 'wrench', at: bench === 'freight' && !teaching ? 'prep.bolts' : 'prep.top' } : { act: 'wrench', at: 'floor.bench2' });
  } else s.thing('coat', 'floor.coat');
  s.thing('board', 'floor.pegs', JSON.stringify(RING.flatMap(id => { const j = f.jobs.find(x => x.id === id)!; return [j.start, j.end, j.check, j.finish]; })));
}
function fair(s: Scene, w: World): void {
  const there = flag(w, 'w18.fair') === true; s.set('fair', { stage: 'during' });
  s.put(KIT, 'fair.crowd0', { gaze: there ? `p:${WREN}` : 'fair.chair', mood: there ? [40, 80] : [-10, -20] }).put(INES, 'fair.crowd1', { gaze: there ? `p:${WREN}` : 'fair.stand' }).put(ODIE, 'fair.crowd2', { gaze: there ? 'fair.stand' : 'landing.step' }).put(TAM, 'fair.crowd3', { gaze: there ? `p:${WREN}` : 'landing.step' }).put(PIM, 'fair.judge0', { gaze: 'fair.stand' }).put(MABEL, 'fair.judge1', { stance: 'sit', gaze: 'fair.stand' });
  if (there) s.put(WREN, 'fair.crank', { act: 'crank', at: 'fair.handle' }).thing('contestBird', 'fair.stand', 'peck'); else s.thing('contestBird', 'fair.stand');
}
/** Whatever gets to the other side in time for six o’clock, or nearly does. */
function lastBoat(s: Scene, w: World, t: number): void {
  const van = handedFrom(w).van, go = THREE_PM + planned(w).leaveBy, aboard = went(w.story.evening!, DELL) || !gone(ev(w));
  if (van) { s.moor('ferry', 'east').ride('launch', go, go + 16, 'west'); const six = [...(aboard ? [DELL] : []), MAGS, OSRIC, LOTTIE, PRIYA]; six.forEach((p, i) => s.put(p, ['launch.helm', 'launch.seat0', 'launch.seat1', 'launch.seat2', 'launch.seat3'][i], { stance: 'sit' })); }
  else { s.moor('launch', 'west').ride('ferry', go, go + 9, 'west'); s.put(TOLLY, 'ferry.nell', { stance: 'helm' }); }
  if (flag(w, 'w18.until') === 'home' && t <= go) s.put(WREN, 'pier.gang', { act: 'breathless' });
}

const shot = (place: string, mark: Handle, look: Handle, o: Partial<Shot> = {}): Shot => ({ place, mark, look, ...o });
const eve = (side: Side) => (s: Scene, w: World, t: number) => evening(s, w, t, side), work = (s: Scene, w: World, t: number) => afternoon(s, w, t);
const FLOOR = shot('works', 'floor.lockers', 'floor.machineWork');
/** What Hollis has in front of him, so as to find a minute when it isn't the same thing. */
const looking = (w: World, m: number) => planned(w).jobs.find(j => m >= j.check && m <= j.finish)?.id ?? '', unlike = (a: World, b: World) => { for (let m = 0; m < 180; m++) if (looking(a, m) !== looking(b, m) && looking(a, m + 1) !== looking(b, m + 1)) return THREE_PM + m + 1; return THREE_PM + 90; };
const signing = (id: Job): Moment => ({ t: THREE_PM + 120, near: () => shot('works', 'floor.stores', `p:${HOLLIS}`), wide: id === 'show' ? shot('works', 'yard.outside', 'bay1.craft') : shot('works', 'yard.outside', 'bay2.craft'), knot: 'floor.rack', stage: work });
export const MOMENTS: Record<string, Moment> = {
  bell: { t: at(12), near: () => shot('ferry', 'ferry.beside', 'ferry.cord', { on: 'ferry' }), wide: shot('yardPier', 'pier.run2', 'pier.head'), knot: 'ferry.cord', stage: eve('west') },
  token: { t: at(18), near: w => shot('yardPier', ev(w).late ? 'pier.run4' : 'pier.launch', `p:${KIT}`), wide: shot('yardPier', 'pier.run3', 'pier.head'), knot: 'pier.rail', stage: eve('west') },
  gate: { t: at(21), near: () => shot('bus', 'bus.step', `p:${RUTH}`, { on: 'bus' }), wide: shot('landing', 'square.sun', 'bus.stop'), knot: 'bus.radio', stage: eve('east') },
  ramp: { t: at(23), near: () => shot('landing', 'square.c5', 'landing.kerb'), wide: shot('landing', 'square.c5', 'landing.step'), knot: 'landing.step', stage: eve('east') },
  stranded: { t: at(18), near: () => shot('yardPier', 'pier.run4', 'pier.head'), wide: shot('yardPier', 'pier.run3', 'pier.head'), knot: 'pier.rail', stage: eve('west') },
  crossing: { t: at(15), near: w => ev(w).ride === 'launch' ? shot('launch', 'launch.seat3', 'launch.seat1', { on: 'launch', stance: 'sit' }) : shot('ferry', 'ferry.rail2', 'ferry.ahead', { on: 'ferry' }), wide: shot('landing', 'rail.3', 'landing.water'), knot: 'ferry.first', stage: eve('river') },
  landing: { t: at(24), near: () => shot('landing', 'square.sun', 'bus.stop'), wide: shot('landing', 'square.sun', 'bus.stop'), knot: 'timetable', stage: eve('east') },
  ari: { t: at(22), near: () => shot('landing', 'square.c5', 'square.c3'), wide: shot('landing', 'square.sun', 'bus.stop'), knot: 'square.c3', stage: eve('east') },
  station: { t: at(31), near: () => shot('station', 'station.view', 'station.b'), wide: shot('station', 'station.view', 'station.b'), knot: 'station.clock', stage: eve('platform') },
  story: { t: at(25), near: () => shot('wrenRoom', 'wren.table0', 'wren.page'), wide: shot('wrenRoom', 'wren.table0', 'wren.page'), knot: 'wren.lamp', stage: eve('room') },
  robotics: { t: at(25), near: () => shot('hall', 'hall.back', 'hall.robot'), wide: shot('hall', 'hall.back', 'hall.robot'), knot: 'hall.robot', stage: eve('hall') },
  signed: signing('freight'), freight: { ...signing('freight'), t: THREE_PM + 120 }, show: { ...signing('show'), t: THREE_PM + 135 },
  apprentice: { t: THREE_PM + 150, near: () => shot('works', 'floor.aisle', `p:${ETTA}`), wide: FLOOR, knot: 'prep.top', stage: work },
  queue: { t: THREE_PM + 90, both: unlike, near: () => shot('works', 'floor.lockers', 'floor.machineWork'), wide: FLOOR, knot: 'floor.machineWork', stage: work },
  order: { t: THREE_PM, near: () => shot('works', 'floor.time', 'floor.pegs'), wide: shot('works', 'floor.time', 'floor.pegs'), knot: 'floor.pegs', stage: work },
  help: { t: THREE_PM + 10, near: w => shot('works', flag(w, 'w18.bench') === 'show' ? 'floor.stores' : 'floor.aisle', `p:${WREN}`), wide: FLOOR, knot: 'prep.top', stage: work },
  stayed: { t: THREE_PM + 145, both: (a, b) => THREE_PM + Math.max(planned(a).leaveBy, planned(b).leaveBy) + 5, near: () => shot('works', 'floor.lockers', 'floor.coat'), wide: shot('works', 'floor.lockers', 'floor.board'), knot: 'floor.coat', stage: work },
  pair: { t: THREE_PM + 5, near: () => shot('works', 'bay2.work2', 'bay2.craft'), wide: shot('works', 'bay2.work2', 'bay2.craft'), knot: 'bay2.craft', stage: work },
  reamer: { t: THREE_PM + 5, near: () => shot('works', 'bay1.work1', 'bay1.craft'), wide: shot('works', 'bay1.work1', 'bay1.craft'), knot: 'bay1.work0', stage: work },
  lesson: { t: THREE_PM + 60, near: () => shot('works', 'floor.aisle', 'prep.top'), wide: FLOOR, knot: 'prep.top', stage: work },
  boat: { t: THREE_PM + 155, near: () => shot('yardPier', 'pier.run4', 'pier.head'), wide: shot('yardPier', 'pier.run3', 'pier.head'), knot: 'pier.rail', stage: lastBoat },
  child: { t: THREE_PM + 180, near: () => shot('fair', 'fair.crowd8', 'fair.stand'), wide: shot('fair', 'fair.crowd8', 'fair.chair'), knot: 'fair.stand', stage: fair },
  band: { t: at(60), near: () => shot('yardPier', 'pier.run4', 'pier.head'), wide: shot('yardPier', 'pier.run3', 'pier.head'), knot: 'pier.rail', stage: eve('west') },
};
/** A minute when two histories can be told apart from the same spot. */
export const together = (id: string, a: World, b: World): number => MOMENTS[id].both?.(a, b) ?? MOMENTS[id].t;
/** Put a moment up, seen from one spot. */
export function show(s: Scene, w: World, id: string, t: number, from: Shot, wide: boolean, o: { title?: string; sub?: string } = {}): void {
  const m = MOMENTS[id]; s.cut(from.place, 0, from.mark, { t, look: from.look, weather: t < SIX_PM + 1440 ? 'haze' : 'fair', ...(from.on ? { on: from.on } : {}), ...(from.stance ? { stance: from.stance } : {}), ...o }); m.stage(s, w, t, wide);
}
