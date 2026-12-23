/**
 * A drag on the glass that is the game's own and never the browser's.
 *
 * `touch-action: none` stops the scroll, but some browsers still read a quick
 * slide as a fling, and the first tap after a fling only stops it: the button
 * is pressed and nothing happens. Refusing the moves says the slide is ours,
 * so there is no fling. A tap has no moves and is left alone.
 */

function refuse(event: Event): void {
  if (event.cancelable) event.preventDefault();
}

/** Keeps every slide that begins on `element` for the game. Returns the way to stop. */
export function oursToMove(element: EventTarget): () => void {
  element.addEventListener('touchmove', refuse, { passive: false });
  return () => {
    element.removeEventListener('touchmove', refuse);
  };
}
