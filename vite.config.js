import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

// The pages: the home page with all the games (index.html), the Galaxy Game (galaxy/index.html),
// Traveling Through Time (time/index.html), Above the Clouds (sky/index.html) and Heroes of the Universes (universes/index.html).
// base './' so the built site works from any folder.
export default defineConfig({
  base: './',
  build: {
    target: ['es2020', 'safari14'], // older iPads too
    outDir: 'docs', emptyOutDir: true, chunkSizeWarningLimit: 2000,
    rollupOptions: { input: { home: at('./index.html'), galaxy: at('./galaxy/index.html'), time: at('./time/index.html'), sky: at('./sky/index.html'), universes: at('./universes/index.html') } },
  },
});
