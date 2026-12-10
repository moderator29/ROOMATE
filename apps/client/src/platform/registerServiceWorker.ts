/**
 * Register the service worker, in a built game and nowhere else.
 *
 * `CLAUDE.md` section 3: "Installable. Web app manifest and icons, so it can
 * be added to the home screen and opens full screen, in landscape." The
 * manifest and the icons were already shipped; Chrome on Android also wants
 * a service worker with a fetch handler before it offers to install a site,
 * so `public/sw.js` is that worker and this is the one line that starts it.
 *
 * Only in a production build. A worker in front of the dev server caches
 * module graphs that Vite is in the middle of rewriting, and the result is a
 * reload loop nobody can see the cause of.
 *
 * Every failure is swallowed. A browser with no worker support, a private
 * window that refuses one, a page served from a file — all of those are the
 * game running fine without an install prompt, and none of them is something
 * a player should be told about.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (!('serviceWorker' in navigator)) return;
  // After load, so the first frame of the boot screen never waits on it.
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      /* No install prompt on this browser. The game is unaffected. */
    });
  });
}
