/**
 * Asking the phone to stay sideways, and being honest about where it works.
 *
 * Checked on 2026-12-08 rather than remembered, and written down in
 * `docs/DECISIONS.md`:
 *
 *   - **Installed to the home screen on Android.** The manifest's
 *     `orientation` member does the work and this file is not involved.
 *   - **Android in a browser tab.** `screen.orientation.lock` needs the
 *     document to be full screen, and going full screen needs a user
 *     gesture — so the lock is attempted once, on the first tap, and
 *     nowhere else.
 *   - **iPhone, any browser, link or installed.** Safari implements the
 *     orientation interface, its angle, its type and its change event, and
 *     not `lock`. It also ignores the manifest's `orientation`. Nothing
 *     here can turn an iPhone, and nothing here pretends to: the rotate
 *     card is the whole answer there.
 *
 * Every failure is swallowed. A browser that refuses is the normal case,
 * not an error, and a player must never see a message about it.
 */

/**
 * The part of the screen orientation API this file uses.
 *
 * `lock` is not in the DOM library's `ScreenOrientation` because it is not
 * in every engine — which is the entire point of this module — so the shape
 * is named here and reached through a guard rather than through a cast.
 */
interface LockableOrientation {
  lock: (orientation: 'landscape') => Promise<void>;
}

function lockable(orientation: ScreenOrientation): LockableOrientation | null {
  const candidate: unknown = Reflect.get(orientation, 'lock');
  if (typeof candidate !== 'function') return null;
  return orientation as unknown as LockableOrientation;
}

/** True once we have tried, so a second tap does not ask again. */
let attempted = false;

/**
 * Ask for landscape, on a user gesture. Resolves either way, and resolves
 * `false` wherever the browser will not do it — which includes every
 * iPhone there is.
 */
export async function lockLandscape(): Promise<boolean> {
  if (attempted) return false;
  attempted = true;
  const orientation = lockable(window.screen.orientation);
  if (orientation === null) return false;
  try {
    // The lock is only legal in full screen, and full screen is only legal
    // on the gesture this call is already inside.
    if (document.fullscreenElement === null && 'requestFullscreen' in document.documentElement) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    }
    await orientation.lock('landscape');
    return true;
  } catch {
    // A browser that says no is the ordinary case. Nothing to report.
    return false;
  }
}
