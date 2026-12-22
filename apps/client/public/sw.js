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
 *   - The game's own files under /assets/, /fonts/, /basis/ and /vehicles/
 *     (models, sounds, textures) are hand-named, so `coin.mp3` can mean a
 *     different sound tomorrow. They are answered from the cache at once
 *     and re-checked behind the player's back: a second visit opens without
 *     waiting for the network, and a replaced file is right on the visit
 *     after.
 *   - Everything else is network first with the last known copy as the
 *     fallback.
 *   - Films, the account and copilot calls under /api/, and any request for
 *     part of a file, are left to the browser.
 *     An iPhone asks for video in ranges, a range cannot be cached, and
 *     trying to made the film fail.
 *   - The shell files are put in the cache on install, so a cold start
 *     offline shows the game's own boot screen rather than the browser's
 *     dinosaur.
 *
 * Nothing waits for the cache to be written: a file goes to the page as it
 * arrives and is stored on the side. The game
 * server is a WebSocket on another origin and never comes through here.
 *
 * Bump CACHE when the shell list changes; the activate step deletes every
 * other cache this worker owns.
 */

const CACHE = 'roomate-shell-v2';

/** Bundles kept. A build has about a hundred, so this is the last two or three. */
const MAX_BUNDLES = 300;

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

/** The game's own hand-named files: worth answering at once, and re-checking. */
function isGameFile(pathname) {
  return /^\/(assets|fonts|basis|vehicles)\//.test(pathname);
}

/** Drops the oldest bundles, which only builds since replaced still name. */
async function forgetOldBundles(cache) {
  const keys = await cache.keys();
  const bundles = keys.filter((key) => isHashedBuildAsset(new URL(key.url).pathname));
  const extra = bundles.slice(0, Math.max(0, bundles.length - MAX_BUNDLES));
  await Promise.all(extra.map((key) => cache.delete(key)));
}

/** Stores a copy. A full phone is no reason to fail the request it came from. */
async function keep(request, response) {
  try {
    const cache = await caches.open(CACHE);
    await cache.put(request, response);
    if (isHashedBuildAsset(new URL(request.url).pathname)) await forgetOldBundles(cache);
  } catch {
    /* No room: the next visit asks the network again. */
  }
}

/** Fetch, and put a good copy in the cache on the side. */
async function fromNetwork(event) {
  const response = await fetch(event.request);
  if (response.status === 200 && response.type === 'basic') {
    event.waitUntil(keep(event.request, response.clone()));
  }
  return response;
}

async function cacheFirst(event) {
  return (await caches.match(event.request)) ?? fromNetwork(event);
}

async function cacheThenCheck(event) {
  const hit = await caches.match(event.request);
  if (hit === undefined) return fromNetwork(event);
  event.waitUntil(fromNetwork(event).catch(() => undefined));
  return hit;
}

async function networkFirst(event) {
  try {
    return await fromNetwork(event);
  } catch (error) {
    const hit = await caches.match(event.request);
    if (hit) return hit;
    if (event.request.mode === 'navigate') {
      const shell = await caches.match('/');
      if (shell) return shell;
    }
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || /^\/(media|api)\//.test(url.pathname)) return;

  if (isHashedBuildAsset(url.pathname)) event.respondWith(cacheFirst(event));
  else if (isGameFile(url.pathname)) event.respondWith(cacheThenCheck(event));
  else event.respondWith(networkFirst(event));
});
