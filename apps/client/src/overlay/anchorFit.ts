/**
 * Keeping a world-anchored label on the screen, and honest about it.
 *
 * It lives here, in neither the scene nor the interface, because both ends
 * of the hand-off need it: the canvas projects a point and should clamp the
 * label in the same frame, and the HUD owns the label. Neither folder may
 * reach into the other, so the rule they share sits on its own.
 *
 * `TagProjector` puts each registered element exactly over its point in the
 * room. That is right for the point and wrong for the label: a raccoon at
 * the edge of a 360px screen has half his name cut off by it, and a raccoon
 * who has walked out of shot has a label hanging over a wall.
 *
 * So: a label slides back inside far enough to be read whole, and once the
 * thing it labels is out of frame it is not drawn at all and whatever
 * depends on it falls back. Its width comes from
 * `measured.ts`: read off the page here, once a label a frame, it made the
 * browser lay the page out again each time.
 */

import { sizeOf } from './measured.ts';

/** How close to the edge of the screen a label may come. */
export const MARGIN = 8;

/**
 * How near a bubble's corner its tail may slide: the rounded corner's
 * radius and half the tail, so the tail never hangs off the curve.
 */
export const TAIL_CORNER = 22;

/**
 * How much of each side a caller's own controls have already taken.
 *
 * `CLAUDE.md` §3: the controls live on the edges and the middle of the
 * screen is the game. A label clamped to the screen edge is therefore
 * clamped to the wrong boundary wherever a control stands on that edge —
 * it slides until it is on the screen and then stops, under the control.
 *
 * It is per caller and not one wider `MARGIN` because the two callers want
 * different clearances: a nameplate is a small pill that belongs as close
 * to its raccoon as it can get, and a shout is a wide container whose last
 * word went behind the pause button at 780x360. Left and right, because
 * the game is played sideways and in landscape the notch is on a side.
 */
export interface AnchorInset {
  readonly left: number;
  readonly right: number;
}

/** The screen's own edges: what every caller got before insets existed. */
const SCREEN: AnchorInset = { left: MARGIN, right: MARGIN };

/** Pulls the two numbers out of the transform the projector wrote. */
const TRANSLATE = /translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px/;

/**
 * All the fit asks of a label: how wide it is, and whether it is drawn.
 *
 * Structural rather than `HTMLElement` so the arithmetic can be tested on
 * its own, with no DOM: an element satisfies it as it stands.
 */
export interface AnchorLabel {
  readonly offsetWidth: number;
  readonly style: { readonly visibility: string };
}

export interface AnchorFit {
  /** Where the projector put it, in CSS pixels from the top left. */
  readonly x: number;
  readonly y: number;
  /** How far the label itself should slide to stay readable. */
  readonly shift: number;
  /**
   * How far a bubble's tail slides back the other way, so it still points
   * at the speaker while the box is held inside the screen. It stops short
   * of the box's corners (`TAIL_CORNER`).
   */
  readonly tail: number;
  /** Too far out to be worth drawing: whatever it labels is not in shot. */
  readonly off: boolean;
}

/** A label as the fit asks for it, its width known without laying the page out. */
const labelOf = (element: HTMLElement): AnchorLabel => ({
  offsetWidth: sizeOf(element).width,
  style: element.style,
});

export function fitAnchor(
  element: HTMLElement,
  width: number,
  height: number,
  inset: AnchorInset = SCREEN,
): AnchorFit | null {
  const match = TRANSLATE.exec(element.style.transform);
  if (!match) return null;
  return fitAnchorAt(labelOf(element), Number(match[1]), Number(match[2]), width, height, inset);
}

/**
 * The same, for a caller that already knows where it put the element.
 *
 * Whoever projects the point can work the fit out in the frame it writes
 * the transform, rather than a reader parsing that transform back out one
 * frame later — which is what left a plate a few pixels over the edge while
 * the camera was moving.
 */
export function fitAnchorAt(
  element: AnchorLabel,
  x: number,
  y: number,
  width: number,
  height: number,
  inset: AnchorInset = SCREEN,
): AnchorFit {
  const half = element.offsetWidth / 2;
  /*
   * The two points the label's centre may stand between: its own half-width
   * inside each inset. Swapped through min and max because a label wider
   * than the band between the two insets has no legal centre at all, and
   * the clamp must still hand back one number rather than an empty range.
   */
  const left = inset.left + half;
  const right = width - inset.right - half;
  const low = Math.min(left, right);
  const high = Math.max(left, right);
  const wanted = Math.min(Math.max(x, low), high) - x;

  const hidden = element.style.visibility === 'hidden';
  /*
   * Is the thing it labels in shot at all? That, and not the label's own
   * width, decides whether the label is drawn: a raccoon on camera always
   * gets a readable plate, a raccoon who has walked out of frame gets none.
   */
  const inFrame = x >= 0 && x <= width && y >= 0 && y <= height;
  const off = hidden || !inFrame;

  /*
   * In frame, the label slides as far as it must to clear the edge: an
   * earlier cap left a wide pill sliced by the screen edge with the raccoon
   * it named standing in plain sight. Out of frame it does not slide at
   * all — it is not being drawn, and a slide of several hundred pixels
   * would only throw it across the screen on the way back in.
   */
  const shift = inFrame ? wanted : 0;
  const reach = Math.max(0, half - TAIL_CORNER);
  const tail = shift === 0 ? 0 : Math.min(Math.max(-shift, -reach), reach);

  return { x, y, shift, tail, off };
}

/**
 * Work the fit out and write it onto the element, as the two custom
 * properties the stylesheet reads. Safe to call more than once a frame: it
 * is a pure function of where the element is.
 */
export function applyAnchorFit(
  element: HTMLElement,
  x: number,
  y: number,
  width: number,
  height: number,
  inset: AnchorInset = SCREEN,
): AnchorFit {
  const fit = fitAnchorAt(labelOf(element), x, y, width, height, inset);
  element.style.setProperty('--shift', `${fit.shift.toFixed(0)}px`);
  element.style.setProperty('--tail', `${fit.tail.toFixed(0)}px`);
  element.style.setProperty('--off', fit.off ? '1' : '0');
  return fit;
}
