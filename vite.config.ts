import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { outDir: 'dist/game', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1600 },
  worker: { format: 'es' },
  server: { fs: { strict: true } },
});
