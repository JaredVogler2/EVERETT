// Friday 14 October, Year 0. The numbers of one evening, and what they do to
// thirteen people. The timetable, the weather, the seats and the walking pace
// can all be changed here. No outcome is written down anywhere.
import { castId, type Pid } from './cast.ts';
import { START } from './clock.ts';
import { walkMinutes, WALK } from './places.ts';
import { transit, type Promise_, type TransitRecord, type TransitWorld } from './transit.ts';

export const NELL = castId('nell'), ARI = castId('ari'), KIT = castId('kit'), WREN = castId('wren'), INES = castId('ines'), JO = castId('jo'), RUTH = castId('ruth'), GUS = castId('gus'), LINUS = castId('linus'), DELL = castId('dell'), PIM = castId('pim'), HOLLIS = castId('hollis'), TOLLY = castId('tolly');
const id = castId;
/** Six on the ferry who want the 6:20 bus. */
export const SIX: readonly Pid[] = [DELL, id('mags'), id('osric'), id('lottie'), id('emmett'), id('priya')];
/** Three on the bus who want the 6:31 train. */
export const THREE: readonly Pid[] = [id('teo'), id('imogen'), id('cass')];

export const SIX_PM = START + 18 * 60;
export interface EveningNumbers {
  ferryReady: number; ferryMinutes: number; ferrySeats: number;
  launchReady: number; launchMinutes: number; launchSeats: number;
  busReady: number; busHold: number; busMinutes: number; busSeats: number;
  train: number; runnersAt: number; wait: number; ariAt: number; due: number;
  /** Minutes the weather adds to any crossing. */
  weather: number;
  pace: number; tokens: number;
}
/** Minutes after six. */
export const EVENING: EveningNumbers = {
  ferryReady: 10, ferryMinutes: 9, ferrySeats: 7,
  launchReady: 16, launchMinutes: 16, launchSeats: 1,
  busReady: 20, busHold: 3, busMinutes: 10, busSeats: 10,
  train: 31, runnersAt: 14, wait: 4, ariAt: 22, due: 25,
  weather: 0, pace: WALK, tokens: 1,
};
export type Pilot = 'sail' | 'wait';
export type Runner = 'keep' | 'give';
export type Driver = 'leave' | 'hold';
/** `seat` is for the evenings when somebody who had paid got off again. */
export interface EveningChoices { pilot: Pilot; runner: Runner; driver: Driver; seat?: 'give' }

/** What the evening came to, in the terms people will use when they argue about it. */
export interface EveningFacts {
  ferryLeft: number; ferryIn: number; late: boolean;
  /** Who got the one place across, and on what. When there were two places, whoever has a story to read. */
  crossed: Pid | 0; ride: 'ferry' | 'launch' | 'none'; crossedAt: number; stayed: Pid[];
  busLeft: number; stationAt: number; busCount: number;
  six: number; ari: boolean; three: number;
  story: boolean; club: boolean;
  record: TransitRecord;
}
export const PROMISES = (n: EveningNumbers = EVENING): Promise_[] => [
  { id: 'story', from: KIT, to: WREN, what: 'a story and the bird, before lights out', place: 'wrenRoom', due: SIX_PM + n.due, witnesses: [INES] },
  { id: 'club', from: JO, to: PIM, what: 'to be there when the robot is introduced', place: 'hall', due: SIX_PM + n.due, witnesses: [id('finch')] },
];

export function eveningWorld(c: EveningChoices, n: EveningNumbers = EVENING, seed = 1): TransitWorld {
  const holder = c.runner === 'keep' ? KIT : JO, up = c.seat === 'give';                 // his fare is in the tin already, so it does for one of them
  const runner = (pid: Pid, home: 'wrenRoom' | 'hall') => ({
    pid, spot: 'yardPierHead' as const, at: SIX_PM + n.runnersAt, fares: pid === holder || up ? n.tokens : 0,
    legs: [{ by: 'ferry' as const }, { walk: home, pace: n.pace }], instead: [[{ by: 'launch' as const }, { walk: home, pace: n.pace }]],
  });
  return {
    seed, start: SIX_PM,
    carriers: [
      { id: 'ferry', from: 'yardPierHead', to: 'landing', ready: SIX_PM + n.ferryReady, leaves: SIX_PM + n.ferryReady + (c.pilot === 'wait' ? n.wait : 0), minutes: n.ferryMinutes + n.weather, seats: n.ferrySeats, aboard: SIX.filter(p => !up || p !== DELL), fare: true },
      { id: 'launch', from: 'yardPierHead', to: 'landing', ready: SIX_PM + n.launchReady, leaves: SIX_PM + n.launchReady, minutes: n.launchMinutes + n.weather, seats: n.launchSeats, aboard: [], fare: true },
      { id: 'bus', from: 'bus', to: 'station', ready: SIX_PM + n.busReady, leaves: SIX_PM + n.busReady + (c.driver === 'hold' ? n.busHold : 0), minutes: n.busMinutes, seats: n.busSeats, aboard: [...THREE], fare: false },
      { id: 'train', from: 'station', to: 'station', ready: SIX_PM + n.train, leaves: SIX_PM + n.train, minutes: 0, seats: 400, aboard: [], fare: false },
    ],
    travellers: [
      ...SIX.map(pid => ({ pid, spot: 'yardPierHead' as const, at: SIX_PM, fares: 0, legs: up && pid === DELL ? [] : [{ walk: 'bus' as const, pace: n.pace }, { by: 'bus' as const }] })),
      ...THREE.map(pid => ({ pid, spot: 'bus' as const, at: SIX_PM, fares: 0, legs: [{ by: 'train' as const }] })),
      runner(KIT, 'wrenRoom'), runner(JO, 'hall'),
      { pid: ARI, spot: 'bus' as const, at: SIX_PM + n.ariAt, fares: 0, legs: [{ by: 'bus' as const }] },
    ],
    promises: PROMISES(n),
  };
}
export function evening(c: EveningChoices, n: EveningNumbers = EVENING, seed = 1): EveningFacts {
  const r = transit(eveningWorld(c, n, seed));
  const ferry = r.left.get('ferry')!, bus = r.left.get('bus')!, train = r.left.get('train')!;
  const over = [KIT, JO].filter(p => (r.rode.get(p) ?? []).length > 0), one = over[0] ?? 0;
  const ride = one ? r.rode.get(one)![0] as 'ferry' | 'launch' : 'none';
  return {
    ferryLeft: ferry.at, ferryIn: ferry.arrives, late: ferry.at > SIX_PM + n.ferryReady,
    crossed: one, ride, crossedAt: ride === 'none' ? 0 : r.left.get(ride)!.arrives, stayed: [KIT, JO, ...(c.seat === 'give' ? [DELL] : [])].filter(p => !over.includes(p)),
    busLeft: bus.at, stationAt: bus.arrives, busCount: bus.riders.length,
    six: SIX.filter(p => bus.riders.includes(p)).length, ari: bus.riders.includes(ARI), three: THREE.filter(p => train.riders.includes(p)).length,
    story: r.happenings.some(h => h.kind === 'kept' && h.promise === 'story'), club: r.happenings.some(h => h.kind === 'kept' && h.promise === 'club'),
    record: r,
  };
}
/** Whether this one of the two got home that night. */
export const went = (e: Pick<EveningFacts, 'crossed' | 'stayed'>, who: Pid): boolean => e.crossed !== 0 && !e.stayed.includes(who);
export const EIGHT: EveningChoices[] = (['sail', 'wait'] as const).flatMap(pilot => (['keep', 'give'] as const).flatMap(runner => (['leave', 'hold'] as const).map(driver => ({ pilot, runner, driver }))));
/** How long the last stretch takes on foot. */
export const homeWalk = (n: EveningNumbers = EVENING) => ({ room: walkMinutes('landing', 'wrenRoom', n.pace), hall: walkMinutes('landing', 'hall', n.pace), bus: walkMinutes('landing', 'bus', n.pace) });
