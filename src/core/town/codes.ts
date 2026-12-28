// Small numbers for the words the town uses all day.
import { SPOTS } from '../places.ts';
import type { SpotId } from '../places.ts';
import type { Firm, Pronoun, Skill } from '../cast.ts';
import { monthNo, monthStart } from './store.ts';
import type { PersonView, TieKind, TownEventKind, Whereabouts } from './types.ts';

const index = <T extends string>(list: readonly T[]): Record<T, number> => Object.fromEntries(list.map((k, i) => [k, i])) as Record<T, number>;

export const SPOT_IDS = Object.keys(SPOTS) as SpotId[];
export const AT = index(SPOT_IDS);
export const FIRMS: readonly Firm[] = ['works', 'crossing', 'buses', 'parcels', 'bait', 'grocer', 'hall', 'school', 'clinic', 'repair', 'club', 'kitchen', 'scrap', 'astley', 'crab', 'county'];
export const FIRM = index(FIRMS);
export const SKILLS: readonly Skill[] = ['airframe', 'engine', 'electrical', 'inspect', 'machine', 'paint', 'stores', 'boat', 'drive', 'teach', 'care', 'cook', 'trade', 'office', 'music', 'farm', 'build'];
export const SKILL = index(SKILLS);
export const PRONOUNS: readonly Pronoun[] = ['she', 'he', 'they'];
export const SHE = 0, HE = 1, THEY = 2;
export const TIES: readonly TieKind[] = ['partner', 'parent', 'child', 'sibling', 'housemate', 'friend', 'colleague', 'neighbour', 'rival', 'acquaintance'];
export const TIE = index(TIES);
export const KINDS: readonly TownEventKind[] = ['born', 'died', 'arrived', 'left', 'moved', 'evicted', 'partnered', 'parted', 'hired', 'quit', 'letgo', 'retired', 'applied', 'accepted', 'refused', 'qualified', 'ill', 'well', 'missed', 'late', 'rentshort', 'promised', 'kept', 'broken', 'gave', 'told', 'met', 'fellout', 'madeup', 'closed', 'opened', 'review', 'timetable', 'policy', 'works', 'played', 'chose', 'built', 'mended', 'storm', 'started', 'shut', 'nobody'];
export const KIND = index(KINDS);
export type Want = PersonView['want']['kind'];
export const WANTS: readonly Want[] = ['rest', 'work', 'better', 'train', 'move', 'mend', 'care', 'company', 'leave'];
export const WANT = index(WANTS);
export type Doing = Whereabouts['doing'];
export const DOINGS: readonly Doing[] = ['sleeping', 'home', 'working', 'commuting', 'school', 'caring', 'shopping', 'visiting', 'out', 'waiting', 'away', 'gone'];
export const DO = index(DOINGS);

/** Where somebody stands with the town. Rows 39 to 63 were never anybody. */
export const HERE = 0, DEAD = 1, AWAY = 2, NOBODY = 3;

/** What the diary can wake somebody for, and in which order things in the same minute happen. */
export const WAKE = { month: 1, week: 2, payday: 3, sample: 4, november: 5, review: 6, rent: 7, evict: 8, ill: 9, well: 10, die: 11, birth: 12, hire: 13, start: 14, apply: 15, answer: 16, qualify: 17, leave: 18, home: 19, rumour: 20, vow: 21, missed: 22, late: 23, timetable: 24, reopen: 25, courses: 26, couple: 27, part: 28, arrive: 29, words: 30, books: 31, enrol: 32, faces: 33, plan: 34, walls: 35, shop: 36, play: 37, vote: 38, dispatch: 39 } as const;
export const WAKES = Object.keys(WAKE) as (keyof typeof WAKE)[];
export const FIRST = 0, BODY = 1, BOAT = 2, MONEY = 3, JOB = 4, HEART = 5, TALK = 6;

/** Seven bits, Monday first. */
export const WEEKDAYS_ONLY = 0b0011111, EVERY_DAY = 0b1111111;
/** 0 is Monday. `d` is a day number, not a minute. */
export const weekday = (d: number): number => (d + 5) % 7;

/** How far things happen from midnight, said once. */
export const hm = (h: number, m = 0): number => h * 60 + m;
export { monthNo, monthStart };
