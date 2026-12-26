import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

// Two pages: the home page with all the games (index.html) and the Galaxy Game itself (galaxy/index.html).
// base './' so the built site works from any folder.
export default defineConfig({
  base: './',
  build: {
    outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 2000,
    rollupOptions: { input: { home: at('./index.html'), galaxy: at('./galaxy/index.html') } },
  },
});
