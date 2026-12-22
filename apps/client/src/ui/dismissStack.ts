/**
 * How many sheets and modals are open right now.
 *
 * Escape has two jobs on a desktop keyboard: close the thing on top, and —
 * when there is no thing on top — leave the screen. Both are right, and the
 * only way to get them wrong is to do both at once, which is what a second
 * `window` listener would do. `stopImmediatePropagation` cannot settle it
 * either: it only silences listeners added after the one that calls it, and
 * the router's is added first, before any sheet exists.
 *
 * So the dialogs say out loud that they are open, and the screen's Escape
 * stands down while any of them is. A counter rather than a flag, because
 * a sheet can open a modal over itself.
 */

let open = 0;
const watchers = new Set<() => void>();

function changed(): void {
  for (const watcher of [...watchers]) watcher();
}

/**
 * Hear every dialog opening and closing. The controls use it to come to
 * rest (`input/lifecycle.ts`): a stick held as a sheet opens is let go.
 */
export function onDismissChange(watcher: () => void): () => void {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
}

/** Mark a dialog open. Call the returned function when it closes. */
export function holdDismiss(): () => void {
  open += 1;
  changed();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    open = Math.max(0, open - 1);
    changed();
  };
}

/** Whether anything is layered over the screen. */
export function dismissHeld(): boolean {
  return open > 0;
}

/** For tests, which must not inherit a count from the file before them. */
export function resetDismiss(): void {
  open = 0;
}
