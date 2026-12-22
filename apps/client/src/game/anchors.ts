/**
 * World-anchored HUD pieces: the shared register between the DOM layer that
 * draws them and the renderer that knows where they are.
 *
 * Action tags and the emote mark are ordinary DOM, drawn with the same
 * tokens as the rest of the HUD, but they have to sit over a point in the
 * room. So the DOM layer registers an element and where it belongs, and a
 * component inside the canvas projects that point each frame and moves the
 * element. Nothing re-renders: this is a transform on an existing node.
 */

import { clearPlacement } from '../overlay/placements.ts';

export type WorldPoint = readonly [number, number, number];

/** What an anchor asks of the projector beyond being put in the right place. */
export interface AnchorOptions {
  /**
   * True for a mark that is drawn only while the camera is close: the
   * nameplates and the pips on things in reach, which `worldMarks.css` fades
   * out by the room stop.
   *
   * It matters because the projector keeps marks off each other by stepping
   * whichever one would land on an earlier one *upwards*. A mark nobody can
   * see still took part in that, so at the resting camera — where every one
   * of these is at zero opacity — a bubble or a reaction over a raccoon's
   * head was shoved up the screen by half a dozen invisible pips, and ended
   * up at the top edge pointing at nothing. An anchor that is faded out
   * still gets placed; it simply stops reserving the room.
   */
  readonly fadesWithMarks?: boolean;
  /**
   * True for a point somebody only wants to read: nothing is drawn at it, so
   * it reserves no room and pushes no mark aside.
   */
  readonly measures?: boolean;
  /**
   * Called by the projector straight after it moves the element, with the
   * point it put it at. An element that keeps itself on the screen does it
   * here, in the same frame: done in its own animation frame it could run
   * before the projector and slide by last frame's point, which left a stack
   * of chips hanging off the edge while the pair it belongs to walked.
   */
  readonly afterPlace?: (x: number, y: number) => void;
}

interface Anchor {
  readonly element: HTMLElement;
  /** Read each frame, so a tag can follow a raccoon that is walking. */
  readonly point: () => WorldPoint;
  readonly options: AnchorOptions;
}

const anchors = new Map<string, Anchor>();

export function setAnchor(
  id: string,
  element: HTMLElement,
  point: () => WorldPoint,
  options: AnchorOptions = {},
): void {
  anchors.set(id, { element, point, options });
}

/**
 * An anchor and the point the projector last published for it are one thing,
 * so they go together: an element that has been taken off the screen must
 * not leave a point behind for a reader to find.
 */
export function clearAnchor(id: string): void {
  anchors.delete(id);
  clearPlacement(id);
}

export function eachAnchor(visit: (anchor: Anchor, id: string) => void): void {
  for (const [id, anchor] of anchors) visit(anchor, id);
}
