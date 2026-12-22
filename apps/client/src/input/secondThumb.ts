/**
 * Buttons pressed by one thumb while the other is on the stick.
 *
 * A browser makes a click out of one finger alone. With a thumb already on
 * the glass the second one's tap arrives as a pointer down and up and never
 * as a click, so every key in the game went dead while he walked. This makes
 * the click the browser did not: same key, down and up, without a drag. If
 * the browser does send its own, that one is used and this stays quiet.
 */

import { isDrag } from './orbitGesture.ts';
import { KEYS } from './keysOnGlass.ts';

/** How long the browser gets to send its own click, in milliseconds. */
const NATIVE_CLICK_MS = 40;

function keyUnder(event: Event): HTMLElement | null {
  const key = event.target instanceof Element ? event.target.closest(KEYS) : null;
  return key instanceof HTMLElement ? key : null;
}

/** Listen while the stick is on the screen; `walking` says whether a thumb has it. */
export function clickForSecondThumb(walking: () => boolean): () => void {
  const presses = new Map<number, { key: HTMLElement; x: number; y: number }>();
  let clicked: HTMLElement | null = null;

  const down = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch' || event.isPrimary || !walking()) return;
    const key = keyUnder(event);
    if (key === null) return;
    presses.set(event.pointerId, { key, x: event.clientX, y: event.clientY });
  };
  const up = (event: PointerEvent): void => {
    const press = presses.get(event.pointerId);
    presses.delete(event.pointerId);
    if (press === undefined) return;
    if (isDrag(event.clientX - press.x, event.clientY - press.y)) return;
    clicked = null;
    window.setTimeout(() => {
      if (clicked !== press.key && press.key.isConnected) press.key.click();
    }, NATIVE_CLICK_MS);
  };
  const cancel = (event: PointerEvent): void => {
    presses.delete(event.pointerId);
  };
  const click = (event: MouseEvent): void => {
    clicked = keyUnder(event);
  };

  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', cancel, true);
  window.addEventListener('click', click, true);
  return () => {
    window.removeEventListener('pointerdown', down, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', cancel, true);
    window.removeEventListener('click', click, true);
  };
}
