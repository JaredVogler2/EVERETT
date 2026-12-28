// The notice at the pier also lists boats tied up for one evening.
// Count changes to the actual weekly departures, including a whole
// timetable lost or restored when the way over changes.
import { Log } from '../src/core/town/store.ts';
import { ALL_RUNNING, FROM_YARD } from '../src/core/town/travel.ts';

export function boardCount(history: Int32Array): { cut: number; back: number } {
  const boards = Log.open(3, history); // date, mask, event
  let cut = 0, back = 0, before = ALL_RUNNING;
  for (let row = 1; row <= boards.n; row++) {
    const after = boards.get(row, 1);
    for (let i = 0; i < FROM_YARD.length; i++) {
      const bit = 1 << i;
      if ((after ^ before) & bit) {
        if (after & bit) back++;
        else cut++;
      }
    }
    before = after;
  }
  return { cut, back };
}
