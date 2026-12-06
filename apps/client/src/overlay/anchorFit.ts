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
 * depends on it falls back. Reading `offsetWidth` here is free — the
 * projector only writes transforms, which do not dirty layout.
 */

/** How close to the edge of the screen a label may come. */
const MARGIN = 8;

/** Pulls the two numbers out of the transform the projector wrote. */
const TRANSLATE = /translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px/;

export interface AnchorFit {
  /** Where the projector put it, in CSS pixels from the top left. */
  readonly x: number;
  readonly y: number;
  /** How far the label itself should slide to stay readable. */
  readonly shift: number;
  /** Too far out to be worth drawing: whatever it labels is not in shot. */
  readonly off: boolean;
}

export function fitAnchor(element: HTMLElement, width: number, height: number): AnchorFit | null {
  const match = TRANSLATE.exec(element.style.transform);
  if (!match) return null;
  return fitAnchorAt(element, Number(match[1]), Number(match[2]), width, height);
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
  element: HTMLElement,
  x: number,
  y: number,
  width: number,
  height: number,
): AnchorFit {
  const half = element.offsetWidth / 2;
  const edge = MARGIN + half;
  const low = Math.min(edge, width - edge);
  const high = Math.max(edge, width - edge);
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

  return { x, y, shift, off };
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
): AnchorFit {
  const fit = fitAnchorAt(element, x, y, width, height);
  element.style.setProperty('--shift', `${fit.shift.toFixed(0)}px`);
  element.style.setProperty('--off', fit.off ? '1' : '0');
  return fit;
}
