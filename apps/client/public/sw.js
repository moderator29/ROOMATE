/*
 * The service worker. Hand-written, no dependency, no build step.
 *
 * Why it exists: `CLAUDE.md` section 3 asks for the game to be installable —
 * "so it can be added to the home screen and opens full screen, in
 * landscape". The manifest and the icons were already here, which is all an
 * iPhone needs for Add to Home Screen. Chrome on Android wants one thing
 * more before it will offer to install a site: a registered service worker
 * with a fetch handler. Without it the manifest is read, the icons are read,
 * and the install prompt never comes.
 *
 * It is deliberately the smallest thing that does that job and one more:
 *
 *   - Navigations go to the network first, so an installed copy picks up a
 *     new build the moment it is deployed and can never pin an old
 *     index.html. Offline, it serves the last one it saw.
 *   - A hashed bundle is cached first and kept: the bytes behind that name
 *     can never change, so there is nothing to re-check. Only the files
 *     Vite itself names qualify, and it names them flat in /assets/.
 *   - Everything else is network first with the last known copy as the
 *     fallback. That deliberately includes /assets/audio/, /assets/raccoon/,
 *     /assets/backdrops/ and /fonts/: those are hand-named files copied
 *     straight out of public/, so `coin.mp3` means a different sound after
 *     anyone replaces it. Cache-first on them would pin the old bytes on
 *     every returning player until CACHE was bumped by hand.
 *   - The shell files are put in the cache on install, so a cold start
 *     offline shows the game's own boot screen rather than the browser's
 *     dinosaur.
 *
 * Every same-origin GET is answered, by one of those two routes. The game
 * server is a WebSocket on another origin and never comes through here.
 *
 * Bump CACHE when the shell list changes; the activate step deletes every
 * other cache this worker owns.
 */

const CACHE = 'roomate-shell-v1';

/*
 * The files a cold offline start needs, and no more. The hashed bundles are
 * not in here on purpose: their names change every build, so a list of them
 * would be wrong the day after it was written. They arrive in the cache the
 * first time they are fetched instead.
 */
const SHELL = [
  '/',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/apple-touch-icon.png',
  '/favicon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // One at a time and never fatal: a shell file that 404s on a preview
      // deployment must not stop the worker installing.
      await Promise.all(
        SHELL.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: 'reload' }));
          } catch {
            /* Not there, not important. */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith('roomate-') && name !== CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

/**
 * True only for a build output Vite itself named and hashed.
 *
 * Vite's default `assetsDir` is flat: `/assets/FlatGame-CH-DdO0s.js`. Files
 * in `public/` are copied through with the names we gave them, and ours sit
 * in subdirectories — `/assets/audio/coin.mp3`. So the absence of a second
 * slash is the test, and it needs no guess about what a hash looks like.
 */
function isHashedBuildAsset(pathname) {
  if (!pathname.startsWith('/assets/')) return false;
  return !pathname.slice('/assets/'.length).includes('/');
}

/** Fetch, and put a good copy in the cache on the way past. */
async function fromNetwork(request) {
  const response = await fetch(request);
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // A file Vite named: the hash in the name IS the version, so cache first
  // and never re-check. Vite writes those flat into /assets/; the nested
  // directories under it (audio, raccoon, backdrops) are public/ copied
  // through verbatim, hand-named, and must not take this route.
  if (isHashedBuildAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(request);
        if (hit) return hit;
        return fromNetwork(request);
      })(),
    );
    return;
  }

  // Everything else — the page itself, the manifest, the icons, the models:
  // network first, last known copy if the network is gone.
  event.respondWith(
    (async () => {
      try {
        return await fromNetwork(request);
      } catch (error) {
        const hit = await caches.match(request);
        if (hit) return hit;
        if (request.mode === 'navigate') {
          const shell = await caches.match('/');
          if (shell) return shell;
        }
        throw error;
      }
    })(),
  );
});
