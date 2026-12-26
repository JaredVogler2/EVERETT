// The puppet's joints come from the game itself; the knuckles that only the
// finished skin knows about are numbered after them.
import { NAMES as BODY, KNUCKLES } from '../../src/render/people/bones.ts';
export const NAMES = [...BODY, ...KNUCKLES];
export const BONE = Object.fromEntries(NAMES.map((n, i) => [n, i]));
