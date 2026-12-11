import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Injects every built JS/CSS/asset chunk (initial + dynamic import() chunks) and a
 * deterministic build hash into dist/sw.js so Foldorio's offline PWA service worker
 * precaches 100% of lazy export & modal bundles at root `/` for true Airplane Mode cold-boot.
 */
function foldorioOfflineSwPrecache(): Plugin {
  let outDir = 'dist';
  let rootDir = process.cwd();
  let baseUrl = '/';
  let precacheFiles: string[] = [];
  let buildHash = 'dev';

  return {
    name: 'foldorio-offline-sw-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
      rootDir = config.root;
      baseUrl = config.base.endsWith('/') ? config.base : `${config.base}/`;
    },
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle)
        .filter((fileName) => {
          if (fileName.endsWith('.map')) return false;
          return /\.(js|css|svg|png|webp|woff2?|json|wasm)$/i.test(fileName);
        })
        .sort();
      precacheFiles = files.map((fileName) => `${baseUrl}${fileName}`);
      const hash = createHash('sha256');
      for (const fileName of files) {
        const chunk = bundle[fileName];
        hash.update(fileName);
        if (chunk && chunk.type === 'chunk') {
          hash.update(chunk.code);
        } else if (chunk && chunk.type === 'asset') {
          hash.update(typeof chunk.source === 'string' ? chunk.source : Buffer.from(chunk.source));
        }
      }
      buildHash = hash.digest('hex').slice(0, 10);
    },
    async closeBundle() {
      const swPath = path.resolve(rootDir, outDir, 'sw.js');
      try {
        const raw = await readFile(swPath, 'utf8');
        const injected = raw
          .replace(
            "const CACHE_VERSION = 'dev';",
            `const CACHE_VERSION = '${buildHash}';`,
          )
          .replace(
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
  base: '/',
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
