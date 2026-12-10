/**
 * How much of the right edge the controls have already taken.
 *
 * `CLAUDE.md` §3: the controls live on the edges and the middle of the
 * screen is the game. The top rung of the right-hand edge is the pause
 * button — the only way out of the flat on a phone — and a world-anchored
 * shout, which floats at about head height, is the one label that lands at
 * that height. At 780x360 one did: the bubble slid until it was on the
 * screen, stopped, and lost its last word behind the button.
 *
 * So the rail is measured off the button itself rather than guessed. Its
 * stylesheet puts it at `var(--safe-right) + var(--s-3)` from the edge at
 * `var(--touch-min)` across — 12 + 44 on a screen with no notch, more on
 * one with a notch, and the rung moves up again under 560px of height. A
 * number copied out of that file would be right at one size and a lie at
 * the next; the element's own box is right at every size, notch included.
 *
 * Measured once per screen size and held: `getBoundingClientRect` makes the
 * browser lay the page out, and the speech layer asks for this every frame.
 */

/** The button that stands on the rung a head-height label reaches. */
const PAUSE = '[data-testid="pause-button"]';

/**
 * Its stylesheet's own numbers, for the screens that have no pause button:
 * the gallery, the multiplayer harness, a test page. `--s-3` + `--touch-min`
 * from `styles/tokens.css`, with no safe-area inset to add because a page
 * without the control has no control to hide behind either.
 */
const UNMEASURED = 12 + 44;

/** How close to the control a label may come, once it has cleared it. */
const CLEARANCE = 8;

interface Measured {
  readonly element: Element;
  readonly width: number;
  readonly height: number;
  readonly rail: number;
}

let held: Measured | null = null;

/**
 * How many pixels in from the right edge a label must stop, in CSS pixels.
 *
 * Call it as often as you like: the box is only read again when the screen
 * has changed size or the button has been replaced.
 */
export function rightControlRail(): number {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const element = document.querySelector(PAUSE);
  if (element === null) return UNMEASURED + CLEARANCE;
  if (
    held !== null &&
    held.element === element &&
    held.width === width &&
    held.height === height
  ) {
    return held.rail;
  }
  const box = element.getBoundingClientRect();
  const rail = Math.max(0, width - box.left) + CLEARANCE;
  held = { element, width, height, rail };
  return rail;
}
