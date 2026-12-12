/* global self, caches, fetch, URL, Request, Response */
/* Foldorio Offline-First Service Worker (Zero external calls, cache-first shell + lazy chunks) */
const CACHE_VERSION = 'dev';
const CACHE_NAME = `foldorio-offline-${CACHE_VERSION}`;
const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];
/* Populated automatically at Vite build time with all initial + dynamic import() chunks */
const BUILD_ASSETS = [];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Bypass browser HTTP cache for unhashed shell/icon/manifest files during SW install
      // so every new deploy precaches fresh Cloudflare Pages responses, while hashed
      // /assets/* bundles reuse immutable browser cache normally.
      const shellRequests = SHELL_URLS.map((url) => new Request(url, { cache: 'reload' }));
      return cache.addAll([...shellRequests, ...BUILD_ASSETS]);
    }),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('foldorio-offline-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') {
    return;
  }
  const url = new URL(req.url);
  // Skip cross-origin requests, the SW script itself, and Vite dev HMR endpoints
  if (
    url.origin !== self.location.origin ||
    url.pathname === '/sw.js' ||
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@fs') ||
    url.pathname.startsWith('/node_modules')
  ) {
    return;
  }

  // Navigation requests (including /?query or /#s=...): serve cached app shell for Airplane Mode cold-boot
  if (req.mode === 'navigate') {
    event.respondWith(
      caches
        .match('/index.html', { ignoreSearch: true, ignoreVary: true })
        .then((cachedShell) => {
          if (cachedShell) {
            return cachedShell;
          }
          return fetch(req)
            .then((response) => {
              if (response && response.status === 200 && response.type === 'basic') {
                const copy = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
              }
              return response;
            })
            .catch(() => Response.error());
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(req)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return response;
        })
        .catch(() => Response.error());
    }),
  );
});
