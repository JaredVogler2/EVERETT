// Everybody who works out of sight. Each comes as a file of its own, so the
// page is not kept waiting for them. The copy that travels as a single file
// has them folded in instead: see threads.inline.ts and vite.config.ts.
export { default as GameWorker } from './worker/host.ts?worker';
export { default as ShopWorker } from './worker/shop.ts?worker';
export { default as MillWorker } from './worker/bounce.ts?worker';
/** The foundry knows its own way, unless the page has nowhere to fetch it from. */
export const FoundryWorker: (new () => Worker) | null = null;
