// The same people as in threads.ts, for a page that is only one file.
export { default as GameWorker } from './worker/host.ts?worker&inline';
export { default as ShopWorker } from './worker/shop.ts?worker&inline';
export { default as MillWorker } from './worker/bounce.ts?worker&inline';
export { default as FoundryWorker } from './audio/foundry.worker.ts?worker&inline';
