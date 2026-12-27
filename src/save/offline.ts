// Playing without a network. The worker in public/everett-sw.js does the keeping.
// This side starts it, listens, and never says "ready" on hope: the worker has read
// every file back and compared it first.
//
//   startOffline()                    once, after the first scene is up. Does nothing in development
//   offlineState()                    'unsupported' | 'preparing' | 'ready' | 'update' | 'behind'
//   onOffline(show)                   called with each change. Returns a way to stop
//   playing(true)                     while a game is being played. An update then waits
//   if (await takeUpdate()) …         on the title page, after a save: location.reload()
//
// An update that nobody takes starts by itself the next time every window is closed.
// A browser may take its time over the change and hand this page the old files once
// more. Then the state is 'behind': the files are newer than the page, and one more
// reload, at a moment when nobody is playing, puts it right.
import { homePath } from './names.ts';

export type OfflineState = 'unsupported' | 'preparing' | 'ready' | 'update' | 'behind';
/** Where the browser keeps its workers, if this page may have one. In a sandboxed frame even asking throws. */
function box(): ServiceWorkerContainer | undefined {
  try { return location.protocol.startsWith('http') && !import.meta.env?.DEV ? navigator.serviceWorker : undefined; } catch { return undefined; }
}

let state: OfflineState = box() ? 'preparing' : 'unsupported', busy = false, started = false, tries = 0, pending = false;
let here: ServiceWorkerRegistration | null = null;
const listeners = new Set<(s: OfflineState) => void>(), followed = new WeakSet<ServiceWorker>(), answers = new WeakMap<ServiceWorker, Promise<string | false>>();

export const offlineState = (): OfflineState => state;
export const onOffline = (fn: (s: OfflineState) => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const playing = (on: boolean): void => { busy = on; };

const set = (next: OfflineState): OfflineState => { if (next !== state) { state = next; for (const fn of [...listeners]) fn(next); } return state; };
// The browser can retire a worker between finding it and sending a message.
// A failed handoff must leave the player free to open the existing save.
const ask = (worker: ServiceWorker, what: 'check' | 'switch'): Promise<unknown> => new Promise(done => {
  if (worker.state === 'redundant') return done(false);
  const line = new MessageChannel();
  let open = true;
  const finish = (value: unknown): void => {
    if (!open) return;
    open = false;
    clearTimeout(late);
    worker.removeEventListener('statechange', gone);
    line.port1.close();
    done(value);
  };
  const gone = (): void => { if (worker.state === 'redundant') finish(false); };
  const late = setTimeout(() => finish(false), 60_000);
  worker.addEventListener('statechange', gone);
  line.port1.onmessage = e => finish(e.data);
  line.port1.onmessageerror = () => finish(false);
  try { worker.postMessage(`everett ${what}`, [line.port2]); }
  catch { line.port2.close(); finish(false); }
});
/** Has this worker read every one of its files back? Then the name of its version. Asked once per visit, and again only after a no. */
function whole(worker: ServiceWorker): Promise<string | false> {
  let answer = answers.get(worker);
  if (!answer) { set('preparing'); answer = ask(worker, 'check').then(v => { if (typeof v === 'string') return v; answers.delete(worker); return false; }); answers.set(worker, answer); }
  return answer;
}

/** Another go, a little later each time, and as soon as the network is back. When two minutes have not helped, only the network can wake it. */
function again(): OfflineState {
  if (pending) return state;
  pending = true;
  const go = (): void => { pending = false; clearTimeout(timer); removeEventListener('online', go); void begin(); };
  const last = tries > 4, timer = last ? undefined : setTimeout(go, 1000 * 3 ** tries++);
  addEventListener('online', go);
  return set(last && !here?.active ? 'unsupported' : 'preparing');
}
async function look(): Promise<OfflineState> {
  const worker = here?.active;
  if (!worker) return set('preparing');
  const ok = await whole(worker);
  if (here!.active !== worker) return look();
  if (here!.waiting) return set('update');
  if (!ok) return again();
  const mine = document.querySelector<HTMLMetaElement>('meta[name=everett]')?.content;
  tries = 0; return set(mine && mine !== ok && box()?.controller === worker ? 'behind' : 'ready');
}
function follow(worker: ServiceWorker | null): void {
  if (!worker || followed.has(worker)) return;
  followed.add(worker);
  worker.addEventListener('statechange', () => {
    if (worker.state === 'redundant') { if (!here?.active) again(); } else if (worker.state !== 'activating') void look();
  });
}
async function begin(): Promise<OfflineState> {
  const home = box(); if (!home) return set('unsupported');
  try {
    // Another app may already look after this very directory. Registering here would push it out.
    const scope = new URL(homePath(), location.href), script = new URL('everett-sw.js', scope).href, there = await home.getRegistration(scope);
    const its = there?.scope === scope.href ? (there.active ?? there.waiting ?? there.installing)?.scriptURL : undefined;
    if (its && its !== script) return set('unsupported');
    const reg = await home.register(script, { scope: scope.pathname });
    if (reg !== here) { here = reg; reg.addEventListener('updatefound', () => follow(reg.installing)); }
    follow(reg.installing); follow(reg.waiting);
  } catch (e) { return e instanceof TypeError ? again() : set('unsupported'); }       // a file that did not arrive may still. A browser that says no means it
  return look();
}
export function startOffline(): Promise<OfflineState> {
  if (started) return Promise.resolve(state);
  started = true; return begin();
}
const rest = (ms: number): Promise<void> => new Promise(go => setTimeout(go, ms));
/** Until this page has stopped asking for files, or eight seconds. */
async function hush(): Promise<void> { const asked = (): number => performance.getEntriesByType('resource').length; for (let i = 0, n = -1; i < 20 && n !== asked(); i++) { n = asked(); await rest(400); } }
/** Whether this worker has taken over by then. */
const over = (worker: ServiceWorker, ms: number): Promise<boolean> => new Promise(go => {
  const heard = (): void => { if (worker.state === 'activated') stop(); }, stop = (): void => { clearTimeout(late); worker.removeEventListener('statechange', heard); go(worker.state === 'activated'); }, late = setTimeout(stop, ms);
  worker.addEventListener('statechange', heard); heard();
});
/** Lets the new version in. False while a game is being played, if any other window has the game open, or if `still` says no by the time it matters. When true, reload.
 *
 *  The old worker only leaves when it has nothing to do, and any file it is asked for after it has been told keeps it there for another half a minute. So nobody asks for anything while it is told.
 *  If it stays all the same, what sends it off is a visit to an address it looks after. The page itself must not be that visitor: its request would go to a worker on the way out and could be lost there,
 *  with the page waiting for an answer. An empty frame goes instead. */
export async function takeUpdate(still: () => boolean = () => true): Promise<boolean> {
  const next = here?.waiting; if (!next || busy) return false;
  await hush(); if (busy || !still() || here?.waiting !== next || (await ask(next, 'switch')) !== true) return false;
  if (await over(next, 1500)) return true;
  const frame = document.createElement('iframe'); frame.hidden = true; frame.src = new URL('everett-sw.js', here!.scope).href; document.body.append(frame);
  await over(next, 8000); frame.remove(); return true;
}
