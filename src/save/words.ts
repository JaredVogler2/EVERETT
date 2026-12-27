// Everything the keeper can say to a player. One plain sentence each, because
// it may be read at the worst moment of somebody's evening.
export const WORDS = {
  // Keeping
  blocked: 'This browser is not letting the game keep anything, so the town lasts only while this tab is open.',
  timedOut: 'Saving took too long, so keep this tab open or take a copy with you.',
  private: 'A private window forgets everything when it closes, so take a copy of the town with you.',
  full: 'There is no room left on this device, so the last safe copy was kept.',
  elsewhere: 'The town is open in another tab, so this one has stopped saving.',
  newerHere: 'A newer version of the game looks after the towns here, so this one will not write over them.',
  readback: 'The new copy did not read back the way it was written, so the last safe copy was kept.',
  unsaveable: 'Something in this town could not be written down, so the last safe copy was kept.',
  closed: 'The game has already put its things away, so nothing more was saved.',
  lean: 'There was only room for the story itself, so coming back will take a little longer.',
  // Coming back
  nothing: 'There is no town saved under that name.',
  damaged: 'Every copy of this town is damaged, and they were left as they are.',
  newer: 'A newer version of the game saved this town, so it was left untouched until you update.',
  older: 'This town comes from a version the game can no longer read, so it was left untouched.',
  stuck: 'This town could not be brought forward from an older version, so it was left untouched.',
  earlier: 'The newest copy was damaged, so this is the one before it.',
  slower: 'Some of its checkpoints were damaged, so the first moments may take a little longer.',
  held: 'This copy is only in this tab, so take one with you before you close it.',
  // Files
  empty: 'This file is empty.',
  foreign: 'This is not a town saved from EVERETT.',
  short: 'Part of this file is missing, so nothing was brought in.',
  broken: 'This file was damaged on the way here, so nothing was brought in.',
  huge: 'This file is far bigger than any town, so it was left alone.',
  newerFile: 'A newer version of the game made this file, so update the game and try again.',
  odd: 'This file does not hold a town the game can open, so nothing was brought in.',
  unread: 'The file could not be read from this device.',
  unwritten: 'The copy could not be made in a way the game could read again, so no file was given.',
  forward: 'It came from an older version of the game and was brought forward.',
} as const;
export type Word = keyof typeof WORDS;

/** A polite no. The message is for the player. The detail is for whoever is holding the console. */
export class Refusal extends Error {
  readonly kind: Word | 'game';
  readonly detail: string;
  constructor(kind: Word | 'game', detail = '', sentence?: string) {
    super(sentence ?? (kind === 'game' ? WORDS.odd : WORDS[kind]));
    this.name = 'Refusal'; this.kind = kind; this.detail = detail;
  }
}
