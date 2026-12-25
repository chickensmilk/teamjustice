import { defineConfig } from 'vite';

// base './' so the built game works from any folder (GitHub Pages serves it under /repo-name/).
export default defineConfig({
  base: './',
  build: { outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 2000 },
});
