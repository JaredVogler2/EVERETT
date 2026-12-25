// Playing without a network. The worker in public/everett-sw.js does the keeping.
// This side starts it, listens, and never says "ready" on hope: the worker has read
// every file back and compared it first.
//
//   startOffline()                    once, after the first scene is up. Does nothing in development
//   offlineState()                    'unsupported' | 'preparing' | 'ready' | 'update'
//   onOffline(show)                   called with each change. Returns a way to stop
//   playing(true)                     while a game is being played. An update then waits
//   if (await takeUpdate()) …         on the title page, after a save: location.reload()
//
// An update that nobody takes starts by itself the next time every window is closed.
import { homePath } from './names.ts';

export type OfflineState = 'unsupported' | 'preparing' | 'ready' | 'update';
/** Where the browser keeps its workers, if this page may have one. In a sandboxed frame even asking throws. */
function box(): ServiceWorkerContainer | undefined {
  try { return location.protocol.startsWith('http') && !import.meta.env?.DEV ? navigator.serviceWorker : undefined; } catch { return undefined; }
}

let state: OfflineState = box() ? 'preparing' : 'unsupported', busy = false, started = false, tries = 0, pending = false;
let here: ServiceWorkerRegistration | null = null;
const listeners = new Set<(s: OfflineState) => void>(), followed = new WeakSet<ServiceWorker>(), answers = new WeakMap<ServiceWorker, Promise<boolean>>();

export const offlineState = (): OfflineState => state;
export const onOffline = (fn: (s: OfflineState) => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const playing = (on: boolean): void => { busy = on; };

const set = (next: OfflineState): OfflineState => { if (next !== state) { state = next; for (const fn of [...listeners]) fn(next); } return state; };
const ask = (worker: ServiceWorker, what: 'check' | 'switch'): Promise<boolean> => new Promise(done => {
  const line = new MessageChannel(), late = setTimeout(() => done(false), 60_000);
  line.port1.onmessage = e => { clearTimeout(late); line.port1.close(); done(e.data === true); };
  worker.postMessage(`everett ${what}`, [line.port2]);
});
/** Has this worker read every one of its files back? Asked once per visit, and again only after a no. */
function whole(worker: ServiceWorker): Promise<boolean> {
  let answer = answers.get(worker);
  if (!answer) { set('preparing'); answer = ask(worker, 'check').then(ok => { if (!ok) answers.delete(worker); return ok; }); answers.set(worker, answer); }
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
  tries = 0; return set('ready');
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
/** Lets the new version in. False while a game is being played, or if any other window has the game open. When true, reload. */
export async function takeUpdate(): Promise<boolean> {
  const next = here?.waiting; if (!next || busy) return false;
  const active = new Promise<void>(done => { next.addEventListener('statechange', () => { if (next.state === 'activated') done(); }); setTimeout(done, 5000); });
  if (!(await ask(next, 'switch'))) return false;
  await active; return true;
}
