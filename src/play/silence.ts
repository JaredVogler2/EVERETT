// What the game sounds like where there is no sound. Also what tests hear.
import type { Sound } from '../audio/types.ts';
export const silence = (): Sound => ({
  unlock: () => Promise.resolve(false), ready: false, muted: true, play() {}, rhythm() {}, bed: () => ({ set() {}, stop() {} }), theme() {}, listen() {}, volume() {}, mute() {}, rest() {}, wake() {}, dispose() {},
});
