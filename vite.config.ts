import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** Everything in one file, for sending to somebody. tools/portable-game.mjs asks for it. */
const whole = process.env.EVERETT_WHOLE === '1';
const workerPrefix = '\0everett-worker:';

export default defineConfig({
  base: './',
  // Share modules with the main-thread fallbacks. Otherwise each ?worker
  // is a separate build, so keeping the town offline also downloads and
  // stores a second copy of all the stories and scenery. Development and
  // the self-contained workers of the one-file game stay with Vite.
  plugins: whole ? [] : [{
    name: 'everett-shared-workers', apply: 'build', enforce: 'pre',
    resolveId(path, importer) {
      if (!importer?.endsWith('/src/threads.ts')) return;
      const worker = path.match(/^\.\/worker\/(host|shop)\.ts\?worker$/);
      if (worker) return workerPrefix + worker[1];
    },
    load(id) {
      if (!id.startsWith(workerPrefix)) return;
      const name = id.slice(workerPrefix.length);
      const ref = this.emitFile({
        type: 'chunk', name, preserveSignature: 'strict',
        id: fileURLToPath(new URL('./src/worker/' + name + '.ts', import.meta.url)),
      });
      return 'export default function start() { return new Worker(import.meta.ROLLUP_FILE_URL_' + ref + ', { type: "module" }); }';
    },
  }],
  resolve: whole ? { alias: [{ find: /^\.\/threads\.ts$/, replacement: fileURLToPath(new URL('./src/threads.inline.ts', import.meta.url)) }] } : {},
  // Only the frontispiece goes through Vite. The portable book has no site
  // beside it, so its CSS must carry the complete print.
  build: { outDir: 'dist/game', emptyOutDir: true, target: 'es2022', assetsInlineLimit: whole ? (path => path.endsWith('/crossing.webp')) : 0, chunkSizeWarningLimit: 1600 },
  worker: { format: whole ? 'iife' : 'es' },
  // The side-by-side builds, browser binaries and frame sequences can
  // dwarf the source tree. Changes there should never reload gameplay.
  server: { fs: { strict: true }, watch: { ignored: ['**/.cache/**'] } },
});
