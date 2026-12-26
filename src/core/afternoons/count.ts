// What a county form can see of a boat. Every evening since the first of June
// she either left on time and left somebody, or waited for them and was late.
// One sheet has the people on it and the other has the minutes.

/** One letter an evening, from the sixth of June to the thirteenth of October. A dot is an ordinary evening. A number is people left on the dock, a letter is people waited for: a is one, b is two. */
export const EVENINGS = '....1b1122.21..2.aa2......a11.1...aca....1.a..1...1.a111........1.a.1a11..1....1...1b..aaa1aa.';
/** The five weeks and a day between the first evening and tonight. */
export const SINCE = '.21b.a1...a.1.a.....1.a...';
/** The 7:40 on an average evening, Monday to Friday, out of a boat with thirty-two seats. */
export const CARRIED = [6, 7, 7, 8, 14] as const;
export const COUNTY = { /** Fewer than this a night and a sailing goes. */ floor: 9, /** Unless the boat before it left this many behind in half a year. */ refused: 40, /** More late ones than this and they send a clock. */ late: 12 } as const;

export interface Tally { /** People still on the dock when she looked round. */ left: number; /** Evenings she left late. */ late: number; /** People that got her. */ got: number; /** Evenings with both. */ both: number }
const LETTER = 'abcdef';
export function add(nights: string): Tally {
  const t: Tally = { left: 0, late: 0, got: 0, both: 0 };
  for (const c of nights) { const n = LETTER.indexOf(c) + 1; if (n) { t.late++; t.got += n; } else if (c !== '.') t.left += Number(c); }
  return t;
}
/**
 * Up to tonight. The first evening is the only one there's ever been that was
 * both: two people running, and one seat. After a night like that she keeps
 * time for a while, and that costs somebody as well.
 */
export function sofar(first: { late: boolean; left: number }): Tally {
  const a = add(EVENINGS), b = add(SINCE), extra = first.late ? 1 : 0; return { left: a.left + b.left + first.left + extra, late: a.late + b.late + extra, got: a.got + b.got + extra, both: first.late && first.left > 0 ? 1 : 0 };
}

export interface Papers { /** The pencil, from the edge of the chart. */ pencil: boolean; /** Her own book of when she really went. */ log: boolean }
export interface Finding { /** How many evenings a week the late boat runs. */ nights: number; clock: boolean; refused: number }
export function review(papers: Papers, t: Tally): Finding {
  // On their own, minutes are only minutes. Next to the names of who they were for, they are people too.
  const refused = papers.pencil ? t.left + (papers.log ? t.got : 0) : 0, all = refused >= COUNTY.refused;
  return { nights: all ? 5 : CARRIED.filter(n => n >= COUNTY.floor).length, clock: papers.log && t.late > COUNTY.late, refused };
}
