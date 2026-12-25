// The offline worker. It keeps one copy of the game, checks every byte of it, and
// then plays from that copy whether or not there is a network.
//
//   install    fetch every file on the list, compare its SHA-256, look again at what
//              was kept, and only then finish. If anything is wrong the older version
//              stays, and what did arrive is still here for the next try
//   activate   comes when no page of the older version is left. Then its files go
//   fetch      answers for files on the list and for nothing else on this host
//
// The list is written in by tools/precache.mjs after a build. Without it this worker
// declines to install. Every name it uses starts with the directory it lives in, and
// it never takes hold of a page that is not the game.
//
// If the game ever moves away, leave a worker with this name at the old address that
// unregisters itself. Until then the old copy goes on being played there.
const LIST = /*LIST*/ null /*END*/;

const HERE = new URL(self.registration.scope), OURS = `everett ${HERE.pathname} files `, SHELF = OURS + (LIST ? LIST.version : 'none');
const LOOSELY = { ignoreSearch: true, ignoreVary: true };
/** A path the way a person would read it, because "@" and "%40" are the same file. */
const plain = path => { try { return decodeURIComponent(path); } catch { return path; } };
const FILES = new Map((LIST ? LIST.files : []).map(([path, sum]) => { const url = new URL(path, HERE); return [plain(url.pathname), { url: url.href, sum }]; }));

/** The file on the list that an address means, or nothing if it is not ours. */
const ours = href => {
  const url = new URL(href);
  return url.origin === HERE.origin ? FILES.get(plain(url.pathname === HERE.pathname ? HERE.pathname + 'index.html' : url.pathname)) : undefined;
};
const right = async (response, sum) => {
  if (!response) return false;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer()));
  return Array.from(hash, x => x.toString(16).padStart(2, '0')).join('') === sum;
};
async function bring(shelf, { url, sum }) {
  if (await right(await shelf.match(url, LOOSELY), sum)) return;
  for (const cache of ['default', 'reload']) {              // what the browser already has will do if it is right. Otherwise go past every cache on the way
    const got = await fetch(url, { cache, credentials: 'same-origin' });
    if (!got.ok || !(await right(got.clone(), sum))) continue;
    const headers = new Headers(got.headers); for (const h of ['content-encoding', 'content-length', 'vary']) headers.delete(h);
    await shelf.put(url, new Response(await got.arrayBuffer(), { headers }));       // a fresh response, free of any redirect it came by
    if (await right(await shelf.match(url, LOOSELY), sum)) return;
  }
  throw Error(`${url} is not the file the list describes.`);
}
/** Ends well only when every file is here and is what it should be. */
async function stage() {
  if (!LIST) throw Error('There is no list of files. Run tools/precache.mjs after the build.');
  const shelf = await caches.open(SHELF), todo = [...FILES.values()], failed = [];
  // One lost file does not stop the others, so that a poor connection gets further with every try. A dead one is given up on.
  await Promise.all([1, 2, 3, 4].map(async () => { for (let next; failed.length < 4 && (next = todo.shift());) await bring(shelf, next).catch(e => failed.push(e)); }));
  if (failed.length) throw failed[0];
}
const pages = async () => (await self.clients.matchAll({ type: 'all', includeUncontrolled: true })).filter(c => c.url.startsWith(HERE.href));
/** Looks after pages that were already open, unless one of them is somebody else's under the same roof. */
const settle = async () => { if ((await pages()).every(c => ours(c.url))) await self.clients.claim(); };

self.addEventListener('install', event => event.waitUntil(stage()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(OURS) && name !== SHELF) await caches.delete(name);
  await settle();
})()));
self.addEventListener('fetch', event => {
  const { request } = event, file = request.method === 'GET' && !request.headers.has('range') ? ours(request.url) : undefined;
  if (file) event.respondWith(caches.match(file.url, { ...LOOSELY, cacheName: SHELF }).catch(() => undefined).then(hit => hit ?? fetch(request)));
});
self.addEventListener('message', event => {
  const reply = event.ports[0]; if (!reply) return;
  // "Is everything here?" Looks at every file again, and mends what is missing if it can. A yes is the name of the version.
  if (event.data === 'everett check') event.waitUntil(stage().then(() => settle().catch(() => {}).then(() => LIST.version), () => false).then(which => reply.postMessage(which)));
  // "May the new version start?" Only if the page that asks is the only one with the game in it.
  if (event.data === 'everett switch') event.waitUntil(pages().then(list => {
    const alone = list.filter(c => c.type === 'window' && ours(c.url)).every(c => c.id === event.source?.id);
    if (alone) self.skipWaiting();
    reply.postMessage(alone);
  }));
});
