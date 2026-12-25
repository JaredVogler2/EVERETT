// Saves. The town belongs to the player and stays on their device.
//
//   const keeper = createKeeper({ validateGame });            // in a worker also { path: homePath() }, asked on the page
//   if (await keeper.open() !== 'none') …                     // say so, offer a copy to take away, and carry on
//   keeper.onElsewhere(() => …)                               // stop, keep the town on screen, offer "Play here"
//
//   await keeper.save(doc)       takes its copy before it returns, so the game may go on changing. Show `why` when it is
//                                not ok. The town is then still held in this tab.
//   await keeper.load('auto')    says `recovered` and a `note` when it had to use the copy before, or lost a checkpoint
//   "Play here"                  await keeper.open(), then load again. The other tab is told.
//   before anything final        await keeper.copy('auto', 'before')
//   await keeper.exportFile(doc) a file to take away, called fileName(doc). It rejects, with a sentence in `message`,
//                                if the game could not read that file again
//   keeper.stay()                from a tap, once there is something to lose. The browser then does not clear it by itself
//
// A town that has lived for thirty years weighs about 7 MB for every branch, and copying ten of those holds up a page
// for two frames. So run the keeper in the worker the game lives in, and no frame waits for a save.
//
// `doc.id` is the town, not the save. It stays the same for as long as the town does. When a town with another id
// moves into a name, the one that lived there is kept as "before". `doc.stamp.format` is always FORMAT.
export { createKeeper, Crash, type Fault, type KeeperOptions, type Point } from './keeper.ts';
export { FORMAT, STEPS, type Step, type Steps } from './forward.ts';
export { homePath, named } from './names.ts';
export { WORDS } from './words.ts';
export type { Validate } from './generation.ts';
export type * from './types.ts';
import type { SaveDoc } from './types.ts';

/** A name for the file a player takes away: "everett-wren-2026-12-25.everett". */
export function fileName(doc: SaveDoc): string {
  const who = doc.reminder.who.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const d = new Date(doc.savedAt), two = (n: number): string => String(n).padStart(2, '0');
  return ['everett', who, `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`].filter(Boolean).join('-') + '.everett';
}
