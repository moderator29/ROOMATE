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

export type WorldPoint = readonly [number, number, number];

interface Anchor {
  readonly element: HTMLElement;
  /** Read each frame, so a tag can follow a raccoon that is walking. */
  readonly point: () => WorldPoint;
}

const anchors = new Map<string, Anchor>();

export function setAnchor(id: string, element: HTMLElement, point: () => WorldPoint): void {
  anchors.set(id, { element, point });
}

export function clearAnchor(id: string): void {
  anchors.delete(id);
}

export function eachAnchor(visit: (anchor: Anchor, id: string) => void): void {
  for (const [id, anchor] of anchors) visit(anchor, id);
}
