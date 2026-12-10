import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Injects every built JS/CSS chunk (initial + dynamic import() chunks) into dist/sw.js
 * so Foldorio's offline PWA service worker precaches 100% of lazy export & modal bundles.
 */
function foldorioOfflineSwPrecache(): Plugin {
  let outDir = 'dist';
  let rootDir = process.cwd();
  let precacheFiles: string[] = [];

  return {
    name: 'foldorio-offline-sw-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
      rootDir = config.root;
    },
    generateBundle(_options, bundle) {
      precacheFiles = Object.keys(bundle)
        .filter((fileName) => fileName.endsWith('.js') || fileName.endsWith('.css'))
        .sort()
        .map((fileName) => `./${fileName}`);
    },
    async closeBundle() {
      const swPath = path.resolve(rootDir, outDir, 'sw.js');
      try {
        const raw = await readFile(swPath, 'utf8');
        const injected = raw.replace(
          'const BUILD_ASSETS = [];',
          `const BUILD_ASSETS = ${JSON.stringify(precacheFiles, null, 2)};`,
        );
        await writeFile(swPath, injected, 'utf8');
      } catch {
        // Skip if sw.js is absent in custom test builds
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [foldorioOfflineSwPrecache()],
  server: {
    port: 5175,
    strictPort: true,
    host: '127.0.0.1',
  },
  preview: {
    port: 5175,
    strictPort: true,
    host: '127.0.0.1',
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'three-vendor';
          }
          if (id.includes('/src/catalog/')) {
            return 'catalog-data';
          }
          if (
            id.includes('/src/core/') &&
            !id.includes('/src/core/export/') &&
            !id.includes('/src/core/share/')
          ) {
            return 'core-engine';
          }
          return undefined;
        },
      },
    },
  },
});
