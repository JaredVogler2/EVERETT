// Development only. The listening room: every sound in the game, one at a time
// or all at once, from anywhere, struck as hard as you like.
// tools/listen.mjs drives the first half of this file; the page is the second.
import { CUES } from './audio/cues.ts';
import { BEDS } from './audio/beds.ts';
import { Ambience, createSound, type Bed, type Cue, type CueOptions, type Held, type Here, type Room, type Theme, type Workings, type XYZ } from './audio/index.ts';
import { ORDER } from './audio/score.ts';

export interface Step {
  /** seconds */ t?: number;
  play?: Cue; rhythm?: Cue; beats?: number[]; bed?: Bed; id?: string; set?: string; stop?: string; theme?: Theme | null; secs?: number;
  o?: CueOptions & { voices?: number; seconds?: number; detune?: number; busy?: number; beats?: number[] };
  ear?: { at: XYZ; facing: XYZ; room: Room }; volume?: [number, number?]; hush?: [number, number?]; mute?: boolean;
}
export interface Errand { name: string; secs: number; steps: Step[]; seed?: number; ear?: Step['ear'] }
export interface Heard { rate: number; ms: number; made: number; nodes: number; faults: readonly string[] }

const HOME: NonNullable<Step['ear']> = { at: [226, 3.7, -2], facing: [-1, 0, 0], room: 'open' };
function act(s: Workings, held: Map<string, Held>, x: Step): void {
  if (x.ear) s.listen(x.ear.at, x.ear.facing, x.ear.room); if (x.volume) s.volume(x.volume[0], x.volume[1]); if (x.hush) s.hush(x.hush[0], x.hush[1]); if (x.mute !== undefined) s.mute(x.mute);
  if (x.play) s.play(x.play, x.o); if (x.rhythm) s.rhythm(x.rhythm, x.beats ?? [0, 0.34, 1.76], x.o); if (x.bed) held.set(x.id ?? x.bed, s.bed(x.bed, x.o)); if (x.set) held.get(x.set)?.set(x.o ?? {}, x.secs); if (x.stop) held.get(x.stop)?.stop(x.secs); if (x.theme !== undefined) s.theme(x.theme, x.o);
}
/** The whole of an errand, worked out faster than it happens, with the same rig the game uses. */
async function render(e: Errand): Promise<{ l: Float32Array; r: Float32Array } & Heard> {
  const t0 = performance.now(), ctx = new OfflineAudioContext(2, Math.ceil(e.secs * 48000), 48000), s = createSound({ context: ctx, seed: e.seed ?? 1 }), held = new Map<string, Held>(), at = new Map<number, Step[]>();
  const q = (t: number) => Math.max(1, Math.round(t * 48000 / 128)) * 128 / 48000; let nodes = 0; act(s, held, { ear: e.ear ?? HOME });
  for (const x of e.steps) if (x.t) { const k = q(x.t); at.set(k, [...(at.get(k) ?? []), x]); } else act(s, held, x);
  for (let t = 0.1; t < e.secs - 0.01; t += 0.1) { const k = q(t); if (!at.has(k)) at.set(k, []); } s.ahead(e.secs + 1);
  for (const [t, list] of at) if (t < e.secs - 0.005) void ctx.suspend(t).then(() => { for (const x of list) act(s, held, x); s.ahead(e.secs + 1); nodes = Math.max(nodes, s.count().nodes); return ctx.resume(); });
  const b = await ctx.startRendering(), c = s.count(); s.dispose(); return { l: b.getChannelData(0), r: b.getChannelData(1), rate: b.sampleRate, ms: performance.now() - t0, made: c.made, nodes, faults: c.faults };
}
/** For the tool: do it, and post the samples to whoever is keeping them. */
async function errand(e: Errand): Promise<Heard> {
  const r = await render(e), both = new Float32Array(r.l.length * 2); both.set(r.l, 0); both.set(r.r, r.l.length);
  await fetch(`/__keep?name=${encodeURIComponent(e.name)}`, { method: 'POST', body: both }); return { rate: r.rate, ms: r.ms, made: r.made, nodes: r.nodes, faults: r.faults };
}
const cues = Object.keys(CUES) as Cue[], beds = Object.keys(BEDS) as Bed[], themes = Object.keys(ORDER) as Theme[];
export interface Bench { errand: typeof errand; cues: Cue[]; beds: Bed[]; themes: Theme[]; sound: Workings; Ambience: typeof Ambience }
const sound = createSound(); (window as unknown as { bench: Bench }).bench = { errand, cues, beds, themes, sound, Ambience };

// ---- the page -----------------------------------------------------------------------

const WHERE: Record<string, NonNullable<Step['ear']>> = {
  'On the ferry, halfway': { at: [3, 3.5, 7.2], facing: [-1, 0, 0], room: 'open' }, 'The landing square': HOME, 'The hall': { at: [230, 4, 32], facing: [0, 0, 1], room: 'wood' }, 'The wheelhouse': { at: [-198, 5.4, 7.2], facing: [1, 0, 0], room: 'wood' },
  'The works floor': { at: [-288, 3.7, -16], facing: [1, 0, 0], room: 'iron' }, 'The station bus': { at: [233, 4, 9.5], facing: [1, 0, 0], room: 'cloth' }, 'Under the river': { at: [0, -6, 0], facing: [1, 0, 0], room: 'water' },
};
const SHELVES: readonly [string, string, readonly Cue[]][] = [
  ['The family', 'they share their notes', ['bell', 'wrenchRail', 'pianoNote', 'tuningFork', 'drum', 'knock', 'peck']],
  ['Struck', '', ['drumRim', 'crossingBell', 'phone', 'pianoRoll', 'pianoDamp', 'token', 'tokenPass', 'spoons', 'plates', 'hammer', 'coupling']],
  ['In the hand', '', ['paper', 'page', 'pencil', 'latch', 'peg', 'crank', 'winding', 'flap', 'match', 'lantern', 'kettle', 'switch', 'tick', 'soft', 'typing', 'chair', 'rope', 'bellRope', 'clap']],
  ['Bodies', 'feet follow the floor you are on', ['step', 'stepRun', 'breath', 'laugh', 'sigh', 'cough', 'gull', 'heronCall']],
  ['Large things', '', ['horn', 'whistle', 'doorWood', 'doorIron', 'doorBus', 'airbrake', 'gangway', 'splash', 'radioIn', 'radioOut', 'copier', 'drill', 'press', 'saw', 'undertow']],
];
type Bits = Partial<Record<string, unknown>>;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, o: Bits = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] { const n = document.createElement(tag); for (const [k, v] of Object.entries(o)) if (k in n && !k.includes('-')) (n as unknown as Bits)[k] = v; else n.setAttribute(k, String(v)); n.append(...inside); return n; }
/** A slider that says what it is at. */
function dial(name: string, lo: number, hi: number, at: number, say: (v: number) => string, step = 0.01, moved: (v: number) => void = () => {}): { row: HTMLElement; value: () => number } { const i = el('input', { type: 'range', min: lo, max: hi, step, value: at }), out = el('output', {}, say(at)); i.oninput = () => { out.textContent = say(Number(i.value)); moved(Number(i.value)); }; return { row: el('label', {}, name, i, out), value: () => Number(i.value) }; }
const tick = (name: string, moved: () => void = () => {}) => { const i = el('input', { type: 'checkbox' }); i.onchange = moved; return { row: el('label', { className: 'tick' }, i, name), value: () => i.checked }; };
const group = (name: string, note: string, ...inside: Node[]) => el('fieldset', {}, el('legend', {}, name, ...(note ? [el('small', {}, note)] : [])), ...inside);

function furnish(room: HTMLElement): void {
  const place = el('select', {}, ...Object.keys(WHERE).map(k => el('option', {}, k))), ear = () => WHERE[place.value], here = () => { const e = ear(); sound.listen(e.at, e.facing, e.room); };
  const metres = (v: number) => 0.4 * Math.pow(1100, v), far = dial('Distance', 0, 1, 0.12, v => metres(v) < 10 ? metres(v).toFixed(1) + ' m' : metres(v).toFixed(0) + ' m', 0.005, () => move()), side = dial('Bearing', -180, 180, 20, v => v ? `${Math.abs(v)}° ${v < 0 ? 'left' : 'right'}` : 'ahead', 5, () => move());
  const at = (): XYZ => { const e = ear(), r = metres(far.value()), a = Math.atan2(e.facing[0], -e.facing[2]) + side.value() * Math.PI / 180; return [e.at[0] + r * Math.sin(a), e.at[1] - 0.3, e.at[2] - r * Math.cos(a)]; };
  const force = dial('Force', 0, 1, 0.6, v => v.toFixed(2)), gain = dial('Gain', 0, 1.5, 1, v => v.toFixed(2)), pitch = dial('Pitch', -12, 12, 0, v => (v > 0 ? '+' : '') + v, 1), out = dial('Piano out by', 0, 40, 12, v => v + ' cents', 1), seed = el('input', { type: 'number', placeholder: 'different each time', min: 0 });
  const options = (): CueOptions => ({ at: at(), force: force.value(), gain: gain.value(), pitch: pitch.value(), detune: out.value(), seed: seed.value === '' ? undefined : Number(seed.value) });

  // Somebody's own rhythm. It is finished when they have left it alone for a while.
  let beats = [0, 0.34, 1.76], taps: number[] = [], ends: ReturnType<typeof setTimeout> | undefined; const marks = el('span'), told = el('small'), pad = el('button', { id: 'pad', type: 'button' }, 'Tap a rhythm here', told, marks);
  const show = () => { told.textContent = beats.map(b => b.toFixed(2)).join('  ') + ' s'; const long = Math.max(1, beats[beats.length - 1]); marks.replaceChildren(...beats.map(b => { const i = el('i'); i.style.left = `calc(.7rem + ${(b / long * 88).toFixed(1)}%)`; return i; })); }; show();
  const tapped = (t: number) => { clearTimeout(ends); void sound.unlock(); taps.push(t / 1000); beats = taps.map(x => x - taps[0]); show(); sound.play(last, options()); ends = setTimeout(() => { taps = []; if (beats.length < 2) beats = [0, 0.34, 1.76]; show(); }, 2400); };
  pad.onpointerdown = e => tapped(e.timeStamp); pad.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tapped(e.timeStamp); } };
  let last: Cue = 'bell'; const whole = tick('Every button plays the whole rhythm'), strike = (c: Cue) => { void sound.unlock(); last = c; if (whole.value()) sound.rhythm(c, beats, options()); else sound.play(c, options()); };
  const shelves = SHELVES.map(([name, note, list]) => group(name, note, el('div', { className: 'grid' }, ...list.map(c => { const b = el('button', { type: 'button' }, c, el('small', {}, `${CUES[c].loud} LUFS, ${CUES[c].reach > 999 ? 'everywhere' : CUES[c].reach + ' m'}`)); b.onclick = () => strike(c); return b; }))));

  const going = new Map<Bed, Held>(), placed = tick('Put them at the distance and bearing you chose', () => { for (const [b, h] of going) { h.stop(0.4); going.set(b, sound.bed(b, bedAt(b))); } }), levels = new Map<Bed, () => number>(), work = new Map<Bed, () => number>();
  const bedAt = (b: Bed) => ({ gain: levels.get(b)!(), busy: work.get(b)?.(), at: placed.value() ? at() : undefined }), move = () => { if (placed.value()) for (const h of going.values()) h.set({ at: at() }, 0.1); };
  const stays = beds.map(b => {
    const on = el('button', { type: 'button', 'aria-pressed': false }, b), level = dial('Level', 0, 1.5, 1, () => '', 0.01, v => going.get(b)?.set({ gain: v }, 0.1)), row = [on, level.row]; levels.set(b, level.value); level.row.lastChild!.remove();
    if (BEDS[b].busy) { const busy = dial('Busy', 0, 1, 0.5, () => '', 0.01, v => going.get(b)?.set({ busy: v })); busy.row.lastChild!.remove(); work.set(b, busy.value); row.push(busy.row); }
    on.onclick = () => { void sound.unlock(); const h = going.get(b); if (h) { h.stop(); going.delete(b); } else going.set(b, sound.bed(b, bedAt(b))); on.setAttribute('aria-pressed', String(!h)); }; return el('div', { className: 'stay' }, ...row);
  });

  // Or leave it to the place. Everything with an engine is wherever it would be, and the works are open until six.
  const around = new Ambience(sound), clock = (v: number) => `${Math.floor(v)}:${String(Math.round(v % 1 * 60)).padStart(2, '0')}`, hour = dial('Hour', 0, 23.75, 18.25, clock, 0.25), sky = el('select', {}, ...['fair', 'haze', 'rain', 'storm', 'fog'].map(k => el('option', {}, k))), engines = tick('The ferry has her engine running'), leave = tick('Let the place decide', () => { if (!leave.value()) around.stop(); else void sound.unlock(); }), hears = el('small');
  const placeIt = () => { if (!leave.value()) { hears.textContent = ''; return; } const e = ear(), day = hour.value() > 7 && hour.value() < 18, h: Here = { at: e.at, facing: e.facing, room: e.room, minute: hour.value() * 60, weather: sky.value as Here['weather'], ferry: engines.value() ? [e.at[0] > -150 && e.at[0] < 150 ? e.at[0] : -200, 0.5, 7.2] : undefined, works: day ? 0.7 : undefined, machine: day ? 0.7 : undefined }; around.update(h); hears.textContent = around.now.join(', ') || 'nothing at all'; };
  let tune: Theme | null = null; const many = dial('Players', 1, 6, 6, v => v === 6 ? 'everybody' : String(v), 1, () => again()), theirs = tick('They take up the rhythm you tapped', () => again()), stage = tick('They are on the hall stage', () => { const t = tune; if (!t) return; sound.theme(null, { seconds: 0.2 }); tune = t; again(); });
  const again = () => { if (tune) sound.theme(tune, { voices: many.value() === 6 ? undefined : many.value(), detune: out.value(), beats: theirs.value() ? beats : undefined, at: stage.value() ? [239.5, 4.1, 32.5] : undefined }); };
  const tunes = themes.map(t => { const b = el('button', { type: 'button', 'aria-pressed': false }, t, el('small', {}, ORDER[t].join(', '))); b.onclick = () => { void sound.unlock(); tune = tune === t ? null : t; if (tune) again(); else sound.theme(null); tunes.forEach((x, i) => x.setAttribute('aria-pressed', String(themes[i] === tune))); }; return b; });

  const state = el('p', { id: 'state' }), mute = el('button', { type: 'button', 'aria-pressed': false }, 'Mute'); mute.onclick = () => { sound.mute(!sound.muted); mute.setAttribute('aria-pressed', String(sound.muted)); };
  const loud = dial('Everything', 0, 1, 0.8, v => v.toFixed(2), 0.01, () => sound.volume(loud.value(), music.value())), music = dial('Music', 0, 1, 0.7, v => v.toFixed(2), 0.01, () => sound.volume(loud.value(), music.value())), talk = tick('Somebody is talking', () => sound.hush(talk.value() ? 1 : 0));
  place.onchange = () => { here(); move(); }; here();
  room.append(el('header', {}, el('h1', {}, 'Listening room'), state, mute),
    el('aside', {}, group('Where you are', '', place), group('Where it is, and how it is struck', '', far.row, side.row, force.row, gain.row, pitch.row, out.row, el('label', { className: 'long' }, 'Seed', seed)), group('A rhythm', '', pad, whole.row), group('The desk', '', loud.row, music.row, talk.row)),
    el('section', {}, ...shelves, group('This place, at this hour', 'which of the things below you would hear', leave.row, hears, hour.row, el('label', { className: 'long' }, 'Weather', sky), engines.row), group('Things that stay', '', placed.row, ...stays), group('The band', 'it leaves on a bar line', el('div', { className: 'grid' }, ...tunes), many.row, theirs.row, stage.row)));
  setInterval(() => { placeIt(); const c = sound.count(); state.className = c.faults.length ? 'bad' : ''; state.textContent = c.faults.length ? c.faults.join('; ') : c.state === 'none' ? 'Silent until you touch something.' : `${c.nodes} nodes (${c.most} at most), ${c.cues} ringing, ${c.beds} staying, ${c.shelf} sounds ready in ${(c.bytes / 1e6).toFixed(0)} MB${c.waiting ? `, ${c.waiting} being made` : ''}${c.state === 'running' ? '' : ', ' + c.state}`; }, 250);
}
const room = document.getElementById('room'); if (room) furnish(room);
