import { defineConfig } from 'vite';

/** Everything in one file, for sending to somebody. tools/portable-game.mjs asks for it. */
const whole = process.env.EVERETT_WHOLE === '1';

export default defineConfig({
  base: './',
  resolve: whole ? { alias: [{ find: /^\.\/threads\.ts$/, replacement: new URL('./src/threads.inline.ts', import.meta.url).pathname }] } : {},
  // Only the frontispiece goes through Vite. The portable book has no site
  // beside it, so its CSS must carry the complete print.
  build: { outDir: 'dist/game', emptyOutDir: true, target: 'es2022', assetsInlineLimit: whole ? (path => path.endsWith('/crossing.webp')) : 0, chunkSizeWarningLimit: 1600 },
  worker: { format: whole ? 'iife' : 'es' },
  server: { fs: { strict: true } },
});
