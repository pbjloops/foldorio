/* global self, caches, fetch, URL, Request, Response, Headers */
/* Foldorio Offline-First Service Worker (Zero external calls, cache-first shell + lazy chunks) */
const CACHE_VERSION = 'dev';
const CACHE_NAME = `foldorio-offline-${CACHE_VERSION}`;
// NOTE: Do NOT precache '/index.html' — Cloudflare Pages 308-redirects '/index.html' -> '/',
// and Safari/WebKit rejects navigation responses whose `response.redirected === true`
// ("Response served by service worker has redirections"). Always cache '/' as the app shell.
const SHELL_URLS = [
  '/',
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

/**
 * Safari/WebKit refuses to serve a Response with `redirected === true` to a navigate request.
 * Reconstructing the Response strips the redirect flag cleanly while preserving body & headers.
 */
async function cleanResponse(response) {
  if (!response || !response.redirected) {
    return response;
  }
  const body = await response.arrayBuffer();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers),
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        // Bypass browser HTTP cache for unhashed shell/icon/manifest files during SW install
        // and normalize away any host redirects before storing in Cache Storage.
        await Promise.all(
          SHELL_URLS.map(async (url) => {
            const res = await fetch(new Request(url, { cache: 'reload' }));
            if (!res.ok) {
              throw new Error(`Failed to precache ${url}: HTTP ${res.status}`);
            }
            const clean = await cleanResponse(res);
            await cache.put(url, clean);
          }),
        );
        if (BUILD_ASSETS.length > 0) {
          await cache.addAll(BUILD_ASSETS);
        }
      })
      .then(async () => {
        // If no controlled/open Foldorio tabs are currently alive (e.g. recovering from a broken
        // navigation), activate immediately; otherwise wait so live editing sessions see the
        // non-blocking update toast.
        const windowClients = await self.clients.matchAll({
          includeUncontrolled: true,
          type: 'window',
        });
        if (windowClients.length === 0) {
          await self.skipWaiting();
        }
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

  // Navigation requests (including /?query or /#s=...): serve non-redirected cached '/' shell
  // for Airplane Mode cold-boot and full Safari/WebKit compatibility on Cloudflare Pages.
  if (req.mode === 'navigate') {
    event.respondWith(
      caches
        .match('/', { ignoreSearch: true, ignoreVary: true })
        .then(async (cachedShell) => {
          if (cachedShell && !cachedShell.redirected) {
            return cachedShell;
          }
          const response = await fetch(new Request('/', { cache: 'no-cache' }));
          const clean = await cleanResponse(response);
          if (clean && clean.status === 200 && (clean.type === 'basic' || clean.type === 'default')) {
            const copy = clean.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          }
          return clean;
        })
        .catch(() => Response.error()),
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(req)
        .then(async (response) => {
          const clean = await cleanResponse(response);
          if (clean && clean.status === 200 && (clean.type === 'basic' || clean.type === 'default')) {
            const copy = clean.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return clean;
        })
        .catch(() => Response.error());
    }),
  );
});
