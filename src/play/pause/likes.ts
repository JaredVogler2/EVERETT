// How each person likes it. Everything here takes hold the moment it is
// touched, behind the dialog where it can be seen, and stays that way.
import type { App } from '../app.ts';
import type { Settings } from '../settings.ts';
import { button, el, id } from './edge.ts';
import type { Section } from './panel.ts';

const percent = (v: number): string => v === 0 ? 'Off' : `${Math.round(v * 100)}%`;
/** On or off, said in words. The box itself is the browser's own, so every kind of reader knows what it is. */
function onOff(text: string, now: boolean, put: (v: boolean) => void): HTMLElement {
  const l = el('label', 'set'), box = el('input'); box.type = 'checkbox'; box.setAttribute('role', 'switch'); box.checked = now; box.addEventListener('change', () => put(box.checked));
  const w = el('span', 'words'); w.setAttribute('aria-hidden', 'true'); w.append(el('b', '', 'On'), el('b', '', 'Off')); l.append(el('span', '', text), box, w); return l;
}
let groups = 0;
/** One of a few. */
function oneOf<T extends string | number>(text: string, of: readonly (readonly [T, string])[], now: T, put: (v: T) => void): HTMLElement {
  const f = el('fieldset', 'set'), row = el('div', 'choices'), name = `set${++groups}`; f.append(el('legend', '', text), row);
  for (const [v, say] of of) { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = name; r.value = String(v); r.checked = v === now; r.addEventListener('change', () => { if (r.checked) put(v); }); l.append(r, el('b', '', say)); row.append(l); } return f;
}
function dial(text: string, [min, max, step]: [number, number, number], now: number, say: (v: number) => string, put: (v: number, e: HTMLElement) => void, done?: () => void): HTMLElement {
  const d = el('div', 'set dial'), l = el('label', '', text), v = el('output', '', say(now)), r = el('input'); r.type = 'range'; r.min = String(min); r.max = String(max); r.step = String(step); r.value = String(now); l.htmlFor = id(r); v.setAttribute('aria-hidden', 'true');
  const show = () => { const n = Number(r.value); v.textContent = say(n); r.setAttribute('aria-valuetext', say(n)); r.style.setProperty('--at', `${(n - min) / (max - min) * 100}%`); return n; }; show(); r.addEventListener('input', () => put(show(), r)); if (done) r.addEventListener('change', done); d.append(l, v, r); return d;
}

export interface Showing { /** Watching it or reading it, from the same moment. */ choose: (mode: Settings['mode']) => void; /** False on a machine that could not draw it, with a way to try again. */ canDraw: () => boolean; again: () => void }
export const likes = (app: App, showing: Showing): Section => ({
  name: 'Settings',
  fill(page, panel) {
    const s = app.settings, set = <K extends keyof Settings>(k: K) => (v: Settings[K]) => { s[k] = v; app.wear(); }, part = (name: string, ...of: HTMLElement[]) => { const g = el('div', 'part'), h = el('h3', '', name); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', id(h)); g.append(h, ...of); page.append(g); };
    // Two seconds of the town, so that loud and quiet mean something.
    let hush: ReturnType<typeof setTimeout> | undefined; const listen = () => { app.sound.wake(); app.sound.play('bell', { gain: .5 }); clearTimeout(hush); hush = setTimeout(() => { if (app.down) app.sound.rest(); }, 2400); };
    const story = showing.canDraw() ? oneOf('The story', [['stage', 'Watch it'], ['read', 'Read it']], s.mode, v => showing.choose(v)) : (() => { const d = el('div', 'set'); d.append(el('p', '', 'This browser could not draw the town, so it goes on in words.'), button('act', 'Try drawing it again', () => showing.again())); return d; })();
    part('Words', story,
      dial('Size of the words', [.8, 2, .1], s.text, v => Math.abs(v - 1) < .01 ? 'As usual' : percent(v), (v, e) => panel.steady(e, () => { s.text = Math.round(v * 10) / 10; app.wear(); })),
      oneOf('Each line stays', [[0, 'Until I say'], [.6, 'Longer'], [1, 'As usual'], [1.6, 'Shorter']], [0, .6, 1, 1.6].reduce((a, b) => Math.abs(b - s.pace) < Math.abs(a - s.pace) ? b : a), v => { const was = s.pace; set('pace')(v); if (!was && v) app.pulse.hurry(); }),
      onOff('Captions for what people say', s.speech, set('speech')), onOff('Captions for sounds', s.sounds, set('sounds')), onOff('Describe what there is to see', s.describe, set('describe')), onOff('Stronger contrast', s.contrast, set('contrast')));
    part('Sound', dial('Everything', [0, 1, .05], s.sound, percent, set('sound'), listen), dial('Music', [0, 1, .05], s.music, percent, set('music'), listen));
    part('Looking around', onOff('Look at whoever is talking', s.turn, set('turn')), dial('How fast you turn', [.2, 3, .1], s.look, v => Math.abs(v - 1) < .01 ? 'As usual' : percent(v), set('look')), onOff('Up and down the other way around', s.invert, set('invert')));
    part('The picture', oneOf('Movement', [['auto', 'Same as this device'], ['full', 'All of it'], ['still', 'Keep still']], s.motion, set('motion')),
      oneOf('Detail', [['auto', 'Whatever runs well'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], s.tier, v => { set('tier')(v); app.draw(v); }));
    return () => { clearTimeout(hush); if (app.down) app.sound.rest(); };
  },
});
