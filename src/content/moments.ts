// Any minute of the old evening, or of that afternoon, as it stood in one
// history or another. Everybody is put where they had got to by then. Nothing
// here decides anything: it only knows how to look something up and show it.
import { DELL, HOLLIS, INES, ARI, JO, KIT, NELL, PIM, RUTH, SIX_PM, THREE, TOLLY, went, WREN, type EveningFacts } from '../core/evening.ts';
import type { Handle, Scene, Stance } from '../core/scene.ts';
import { RING, type Job } from '../core/shift.ts';
import type { World } from '../core/world.ts';
import { CLUMP } from './evening.ts';
import { handedFrom, planned, THREE_PM } from './hangar.ts';
import { chalked, numbers, who } from './tell.ts';

/** Somewhere to stand, and something to look at. */
export interface Shot { place: string; mark: Handle; look: Handle; on?: string; stance?: Stance }
export interface Moment {
  /** When to look, if all you want is to see how it came out. */
  t: number | ((w: World) => number);
  /** When to look at two of them, if that depends on which two. */
  both?: (a: World, b: World) => number;
  /** Near enough to see whose doing it was. */
  near: (w: World, t: number) => Shot;
  /** Far enough back to see what difference it made. The same spot in both of them. */
  wide: Shot | ((a: World, b: World) => Shot);
  /** Where the thread is tied, as a place on the chart. */
  knot: Handle | ((w: World) => Handle);
  /** Whoever or whatever it is tied to there, if that depends. */
  tied?: (w: World, t: number) => Handle;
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
  if (side === 'east' && m >= 45) { if (!e.six && !off) s.put(DELL, 'square.bench', { stance: 'sit', act: 'drum', at: 'square.slat' }); return; } // by then they had walked home in six directions, all but one
  if (side === 'east') {
    const away = t > e.busLeft, seats = [1, 3, 4, 6, 7, 8, 9], six = [DELL, MAGS, OSRIC, LOTTIE, EMMETT, PRIYA].filter(p => p !== DELL || !off);
    if (!away || t < e.busLeft + 1) { s.put(RUTH, 'bus.driver', { stance: 'drive' }); s.put(TEO, 'bus.seat2', { stance: 'sit' }).put(IMOGEN, 'bus.seat0', { stance: 'sit' }).put(CASS, 'bus.seat5', { stance: 'sit' }).thing('case', `p:${CASS}`); }
    if (!boat) {
      s.put(NELL, 'ferry.nell', { stance: 'helm' });
      if (e.six) { const running = t - e.ferryIn < 1 && t < e.busLeft - .5; if (!away) six.forEach((p, i) => s.put(p, running ? CLUMP[i] : `bus.seat${seats[i]}`, running ? { act: 'breathless' } : { stance: 'sit' })); }
      else { for (const [p, k] of [[EMMETT, 'kerb.c2'], [MAGS, 'shelter.stand'], [OSRIC, 'square.c2'], [LOTTIE, 'square.bench'], [PRIYA, 'shelter.sit0'], ...(off ? [] : [[DELL, 'landing.kerb'] as const])] as const) s.put(p, k, k === 'square.bench' || k === 'shelter.sit0' ? { stance: 'sit' } : { gaze: 'bus.stop' }); }
      if (!e.six || !away) s.thing('tuba', `p:${OSRIC}`);
    }
    if (m >= n.ariAt) { if (!e.ari) s.put(ARI, 'square.run', m === n.ariAt ? { act: 'breathless' } : { gaze: 'rise.foot' }); else if (!away) s.put(ARI, m === n.ariAt ? 'bus.outside' : 'bus.seat9', m === n.ariAt ? { act: 'breathless' } : { stance: 'sit' }); }
    if (e.ride !== 'none' && t >= e.crossedAt && t < e.crossedAt + 2) { const over = [KIT, JO].filter(p => went(e, p)); over.forEach((p, i) => s.put(p, i ? 'landing.root' : 'landing.step', { act: 'breathless' })); }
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
    if (went(e, JO) && t >= e.crossedAt + 2) s.put(JO, 'hall.seen', { gaze: `p:${PIM}`, act: e.club ? 'wave' : 'breathless' });
    return;
  }
  const train = t < at(n.train) || (e.three && t <= at(n.train)), there = t >= e.stationAt && (train || !e.three); s.set('station', { train: train ? 'in' : 'gone' }); // whoever caught it went with it
  if (there) THREE.forEach((p, i) => { if (!(e.three && t >= at(n.train))) s.put(p, ['station.a', 'station.b', 'station.c'][i], { gaze: 'station.train' }); else s.put(p, ['station.in0', 'station.in1', 'station.in2'][i], { gaze: 'station.a' }); }); s.thing('case', there && !e.three ? 'station.c' : null).thing('sandwich', there && !e.three ? `p:${TEO}` : null, 'halves');
}

// ---- the first shift
const flag = (w: World, k: string) => w.story.flags[k];
function afternoon(s: Scene, w: World, t: number): void {
  const f = planned(w), from = handedFrom(w), m = t - THREE_PM, home = flag(w, 'w18.until') === 'home', left = home && m > f.leaveBy, lesson = f.jobs.find(j => j.id === 'workshop')!, looking = f.jobs.find(j => m >= j.check && m <= j.finish), bench = flag(w, 'w18.bench') as Job, done = (id: Job) => f.jobs.find(j => j.id === id)!.finish;
  s.set('hangarInside', { year: 18, bays: 2, four: 'shut', ...chalked(w, 18) }).set('floor.clock', { fast: 4 }).set('craft.island', { out: f.freightOnTime && m >= done('freight'), done: !f.freightOnTime && f.freightReleased && m >= done('freight') }).set('craft.yellow', { out: f.showOnTime && m >= done('show'), done: !f.showOnTime && f.showReleased && m >= done('show') });
  if (m < 180) s.put(JO, 'bay2.work0', { act: 'wrench', at: 'bay2.hinge' }); if (from.hands && m < 180) s.put(ARI, 'bay2.pair', { act: 'wrench', at: 'bay2.pins' }); if (from.tool && m < 180) s.put(CASS, 'bay1.work0', { act: 'wrench', at: 'bay1.hinge' }).thing('case', `p:${CASS}`);
  const teaching = m >= lesson.start && m < lesson.end && !left, signs = f.trained && m === lesson.finish; s.put(ETTA, 'floor.prep1', { act: signs ? 'write' : teaching ? 'wrench' : 'read', at: 'prep.etta' }).thing('workOrder', 'prep.etta', f.workshopDone && m >= lesson.finish ? (f.trained ? 'signed' : 'his') : 'three');
  if (looking && looking.finish <= f.cutoff) s.put(HOLLIS, looking.finish !== m ? 'floor.machine' : looking === lesson ? 'prep.far' : 'floor.time', looking.finish !== m ? { act: 'read', at: 'floor.machineWork' } : looking === lesson ? { act: signs ? 'fold' : 'write', at: signs ? undefined : 'prep.etta', gaze: `p:${ETTA}` } : { act: 'write', at: 'floor.rack' }); else if (m < f.cutoff) s.put(HOLLIS, m < 30 ? 'floor.machine' : 'floor.orders', { gaze: 'floor.board' });
  if (!left) {
    const first = f.jobs[0].end, spot = m <= 0 ? 'floor.board' : home && m === f.leaveBy ? 'floor.coats' : teaching ? 'floor.prep' : m < first ? { workshop: 'prep.beside', freight: 'prep.alone', show: 'floor.bench2' }[bench] : 'floor.board';
    s.put(WREN, spot, spot === 'floor.coats' ? { act: 'put', at: 'floor.coat' } : spot === 'floor.board' ? { act: m <= 0 ? 'press' : undefined, at: m <= 0 ? 'floor.pegs' : undefined, gaze: 'floor.pegs' } : spot === 'floor.prep' ? { gaze: `p:${ETTA}`, act: from.lesson === 'jo' ? 'watch' : 'point', at: 'prep.etta' } : spot === 'prep.beside' ? { gaze: `p:${ETTA}`, act: 'point', at: 'prep.etta' } : { act: 'wrench', at: spot === 'prep.alone' ? 'prep.nuts' : 'floor.bench2' });
  } else s.thing('coat', 'floor.coat');
  s.thing('board', 'floor.pegs', JSON.stringify(RING.flatMap(id => { const j = f.jobs.find(x => x.id === id)!; return [j.start, j.end, j.check, j.finish]; })));
}
function fair(s: Scene, w: World): void {
  const there = flag(w, 'w18.fair') === true; s.set('fair', { stage: 'during' });
  s.put(KIT, 'fair.crowd0', { gaze: there ? `p:${WREN}` : 'fair.chair', mood: there ? [40, 80] : [-10, -20] }).put(INES, 'fair.crowd1', { gaze: there ? `p:${WREN}` : 'fair.stand' }).put(ODIE, 'fair.crowd8', { gaze: there ? 'fair.stand' : 'landing.step' }).put(TAM, 'fair.crowd3', { gaze: there ? `p:${WREN}` : 'landing.step' }).put(PIM, 'fair.judge0', { gaze: 'fair.stand' }).put(MABEL, 'fair.judge1', { stance: 'sit', gaze: 'fair.stand' });
  if (there) s.put(WREN, 'fair.crank', { act: 'crank', at: 'fair.handle' }).thing('contestBird', 'fair.stand', 'peck'); else s.thing('contestBird', 'fair.stand');
}
/** Whatever gets to the other side in time for six o’clock, or nearly does. */
function lastBoat(s: Scene, w: World, t: number): void {
  const van = handedFrom(w).van, go = THREE_PM + planned(w).leaveBy, aboard = went(w.story.evening!, DELL) || !gone(ev(w));
  if (van) { s.moor('ferry', 'east').ride('launch', go, go + 16, 'west'); const six = [...(aboard ? [DELL] : []), MAGS, OSRIC, LOTTIE, PRIYA]; six.forEach((p, i) => s.put(p, ['launch.helm', 'launch.seat0', 'launch.seat1', 'launch.seat2', 'launch.seat3'][i], { stance: 'sit' })); }
  else { s.moor('launch', 'west').ride('ferry', go, go + 9, 'west'); s.put(TOLLY, 'ferry.nell', { stance: 'helm' }); }
  if (flag(w, 'w18.until') === 'home' && t <= go) s.put(WREN, van ? 'pier.launchJo' : 'pier.gang', { act: 'breathless' });
}

const shot = (place: string, mark: Handle, look: Handle, o: Partial<Shot> = {}): Shot => ({ place, mark, look, ...o });
const eve = (side: Side) => (s: Scene, w: World, t: number) => evening(s, w, t, side), work = (s: Scene, w: World, t: number) => afternoon(s, w, t);
/** Spots nobody in the story had any reason to stand on, each with one thing worth looking at from there. */
const seen = (place: string, name: string): Shot => shot(place, 'from.' + name, 'to.' + name);
/** When Etta’s name went on it, or when somebody might look in to see whether it had. */
const signedAt = (w: World) => { const f = planned(w); return THREE_PM + (f.trained ? f.jobs.find(j => j.id === 'workshop')!.finish : 150); }, lessonOver = (w: World, t: number) => t === THREE_PM + planned(w).jobs.find(j => j.id === 'workshop')!.finish;
/** What Hollis has in front of him. A minute when it isn’t the same in both. */
const looking = (w: World, m: number) => planned(w).jobs.find(j => m >= j.check && m <= j.finish)?.id ?? '';
const unlike = <T>(of: (w: World, m: number) => T, last: number, otherwise: number) => (a: World, b: World) => { for (let m = 0; m < last; m++) if ([0, 1, 6].every(k => of(a, m + k) !== of(b, m + k))) return THREE_PM + m + 1; return THREE_PM + otherwise; };
const bench = (w: World) => flag(w, 'w18.bench') as Job, goes = (w: World) => THREE_PM + planned(w).leaveBy, home = (w: World) => flag(w, 'w18.until') === 'home';
/** Whoever was left on the yard side, and whoever got over. */
const behind = (w: World) => went(ev(w), KIT) ? JO : KIT, across = (w: World) => went(ev(w), KIT) ? KIT : JO, holder = (w: World) => w.story.choices.runner === 'give' ? JO : KIT;
const FLOOR = seen('works', 'floor'), PREP = seen('works', 'prep'), PIER = seen('yardPier', 'pier'), pier = (w: World) => seen('yardPier', ev(w).late ? 'berth' : 'launch');
/** Making the departure and finishing a job are different questions.
 * See both histories when the later one has finished or been put away.
 * A plane can be signed off after its owner has already gone home. */
function finished(job: Job, knot: Handle, where: Shot, away?: Shot): Moment {
  const t = (w: World) => {
    const f = planned(w);
    return THREE_PM + Math.min(f.cutoff, f.jobs.find(j => j.id === job)!.finish);
  };
  const outside = (w: World) => job === 'show' ? planned(w).showOnTime : job === 'freight' && planned(w).freightOnTime;
  return {
    t, both: (a, b) => Math.max(t(a), t(b)),
    near: w => away && outside(w) ? away : where,
    wide: (a, b) => away && (outside(a) || outside(b)) ? away : where,
    knot, stage: work,
  };
}
export const MOMENTS: Record<string, Moment> = {
  showReady: finished('show', 'bay1.craft', seen('works', 'yellow'), seen('works', 'compass')),
  freightReady: finished('freight', 'bay2.craft', seen('works', 'island'), seen('works', 'slip')),
  workshop: finished('workshop', 'prep.etta', PREP),
  bell: { t: w => ev(w).ferryLeft, both: () => at(12), near: () => shot('ferry', 'ferry.beside', 'ferry.cord', { on: 'ferry' }), wide: shot('yardPier', 'pier.run2', 'pier.head'), knot: 'ferry.cord', stage: eve('west') },
  token: { t: at(14), both: () => at(18), near: pier, wide: PIER, knot: 'pier.rail', tied: w => `p:${holder(w)}`, stage: eve('west') },
  gate: { t: at(18), both: () => at(21), near: () => shot('bus', 'bus.step', `p:${RUTH}`, { on: 'bus' }), wide: seen('landing', 'stop'), knot: 'bus.radio', stage: eve('east') },
  ramp: { t: w => ev(w).crossedAt, near: () => seen('landing', 'ramp'), wide: seen('landing', 'ramp'), knot: 'landing.step', tied: w => `p:${across(w)}`, stage: eve('east') },
  stranded: { t: at(25), near: pier, wide: PIER, knot: 'pier.rail', tied: w => `p:${behind(w)}`, stage: eve('west') },
  crossing: { t: w => ev(w).ferryLeft + 5, near: w => ev(w).ride === 'launch' ? shot('launch', 'launch.seat3', 'launch.seat1', { on: 'launch', stance: 'sit' }) : shot('ferry', 'ferry.steps', `p:${across(w)}`, { on: 'ferry' }), wide: shot('landing', 'rail.3', 'landing.water'), knot: 'landing.water', tied: w => ev(w).ride === 'none' ? 'ferry.first' : `p:${across(w)}`, stage: eve('river') },
  landing: { t: w => ev(w).six ? Math.max(ev(w).ferryIn, ev(w).busLeft - .3) : ev(w).ferryIn + 1, both: () => at(24), near: () => seen('landing', 'stop'), wide: seen('landing', 'stop'), knot: 'stop.sign', stage: eve('east') },
  ari: { t: at(22), near: () => seen('landing', 'stop'), wide: seen('landing', 'stop'), knot: 'stop.sign', tied: () => `p:${ARI}`, stage: eve('east') },
  station: { t: w => Math.max(at(31), ev(w).stationAt), both: (a, b) => Math.max(at(31), ev(a).stationAt, ev(b).stationAt), near: () => seen('station', 'platform'), wide: seen('station', 'platform'), knot: 'station.clock', stage: eve('platform') },
  story: { t: at(25), near: () => shot('wrenRoom', 'wren.table0', 'wren.page'), wide: shot('wrenRoom', 'wren.table0', 'wren.page'), knot: 'wren.lamp', stage: eve('room') },
  robotics: { t: at(25), near: w => seen('hall', went(ev(w), JO) ? 'hall' : 'stage'), wide: seen('hall', 'hall'), knot: 'hall.robot', stage: eve('hall') },
  signed: { t: THREE_PM + 120, near: (w, t) => lessonOver(w, t) ? PREP : shot('works', 'floor.stores', t < THREE_PM + planned(w).cutoff ? `p:${HOLLIS}` : 'floor.rack'), wide: FLOOR, knot: 'floor.rack', tied: (w, t) => lessonOver(w, t) ? 'prep.etta' : 'floor.rack', stage: work },
  freight: { t: THREE_PM + 120, near: () => seen('works', 'slip'), wide: seen('works', 'slip'), knot: 'slip.rails', stage: work },
  show: { t: THREE_PM + 135, near: () => seen('works', 'compass'), wide: seen('works', 'compass'), knot: 'compass.rim', stage: work },
  apprentice: { t: signedAt, both: (a, b) => signedAt(planned(a).trained ? a : b), near: () => PREP, wide: PREP, knot: 'prep.etta', stage: work },
  queue: { t: THREE_PM + 90, both: unlike(looking, 180, 90), near: () => shot('works', 'from.machine', `p:${HOLLIS}`), wide: FLOOR, knot: 'floor.machineWork', tied: () => `p:${HOLLIS}`, stage: work },
  order: { t: THREE_PM, near: () => seen('works', 'board'), wide: seen('works', 'board'), knot: 'floor.pegs', stage: work },
  help: { t: THREE_PM + 10, near: w => seen('works', { show: 'pins', freight: 'bolts', workshop: 'prep' }[bench(w)]), wide: (a, b) => seen('works', bench(a) === 'show' || bench(b) === 'show' ? 'help' : 'ends'), knot: 'prep.top', tied: () => `p:${WREN}`, stage: work },
  stayed: { t: goes, both: (a, b) => goes(home(a) ? a : b), near: w => seen('works', home(w) ? 'coats' : 'late'), wide: seen('works', 'coats'), knot: 'floor.coat', tied: w => home(w) ? 'floor.coat' : `p:${WREN}`, stage: work },
  pair: { t: THREE_PM + 5, near: () => seen('works', 'tail'), wide: seen('works', 'tail'), knot: 'bay2.hinge', stage: work },
  reamer: { t: THREE_PM + 5, near: () => seen('works', 'reamer'), wide: seen('works', 'reamer'), knot: 'bay1.hinge', stage: work },
  lesson: { t: w => THREE_PM + planned(w).jobs.find(j => j.id === 'workshop')!.start + 12, near: () => PREP, wide: PREP, knot: 'prep.top', stage: work },
  boat: { t: goes, near: w => seen('yardPier', handedFrom(w).van ? 'edge' : 'berth'), wide: PIER, knot: 'pier.rail', tied: w => handedFrom(w).van ? `p:${MAGS}` : 'pier.gang', stage: lastBoat },
  child: { t: THREE_PM + 180, near: () => seen('fair', 'fair'), wide: seen('fair', 'fair'), knot: 'fair.stand', stage: fair },
  band: { t: at(60), near: w => gone(ev(w)) ? seen('yardPier', 'rail') : seen('landing', 'bench'), wide: (a, b) => gone(ev(a)) || gone(ev(b)) ? seen('yardPier', 'rail') : seen('landing', 'bench'), knot: w => gone(ev(w)) ? 'pier.rail' : 'square.slat', tied: w => gone(ev(w)) || !ev(w).six ? `p:${DELL}` : 'square.slat', stage: (s, w, t) => evening(s, w, t, s.stage.place === 'landing' ? 'east' : 'west') },
};
/** When to look at it, in one history. */
export const when = (id: string, w: World): number => { const { t } = MOMENTS[id]; return typeof t === 'number' ? t : t(w); };
/** A minute when two histories can be told apart from the same spot. */
export const together = (id: string, a: World, b: World): number => MOMENTS[id].both?.(a, b) ?? when(id, a);
/** One spot to look at both of them from. */
export const apart = (id: string, a: World, b: World): Shot => { const { wide } = MOMENTS[id]; return typeof wide === 'function' ? wide(a, b) : wide; };
/** Where the thread goes through on the chart, and what it is tied to for anybody standing there. */
export const spot = (id: string, w: World): Handle => { const { knot } = MOMENTS[id]; return typeof knot === 'function' ? knot(w) : knot; };
export const tie = (id: string, w: World, t: number): Handle => MOMENTS[id].tied?.(w, t) ?? spot(id, w);
/** Put a moment up, seen from one spot. */
export function show(s: Scene, w: World, id: string, t: number, from: Shot, wide: boolean, o: { title?: string; sub?: string } = {}): void {
  const m = MOMENTS[id]; s.cut(from.place, 0, from.mark, { t, look: from.look, weather: t < SIX_PM + 1440 ? 'haze' : 'fair', ...(from.on ? { on: from.on } : {}), ...(from.stance ? { stance: from.stance } : {}), ...o }); m.stage(s, w, t, wide);
}
