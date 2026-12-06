/**
 * Where each world-anchored element ended up on screen this frame.
 *
 * The projector inside the canvas is the only thing that knows: it has the
 * camera, and it already works the number out in order to move the element.
 * Anything else that needs the same number — the off-screen arrows, for one
 * — used to read it back out of the DOM, with a `document.querySelector` and
 * a regular expression over another component's inline transform, for every
 * tag, every frame. That is work the phone does not need to do, and it is
 * silently fragile: change how the transform is written and the arrows stop,
 * with nothing thrown and nothing logged.
 *
 * So the projector publishes here instead and the readers read. It lives in
 * `overlay/` because neither end may reach into the other: the scene owns
 * the camera, the interface owns the elements, and this is the one number
 * they share.
 *
 * Deliberately a plain mutable record per id, reused frame after frame: this
 * is written sixty times a second and must not allocate.
 */

export interface Placement {
  /** Where the anchor's point is, in CSS pixels from the top left. */
  x: number;
  y: number;
  /** True when the point is behind the camera, so the element is not shown. */
  hidden: boolean;
  /** The frame counter at the last write, so a stale entry can be spotted. */
  stamp: number;
}

const placements = new Map<string, Placement>();
let frame = 0;

/** Called once per frame by the projector, before it publishes anything. */
export function beginPlacementFrame(): void {
  frame += 1;
}

export function publishPlacement(id: string, x: number, y: number, hidden: boolean): void {
  const existing = placements.get(id);
  if (existing) {
    existing.x = x;
    existing.y = y;
    existing.hidden = hidden;
    existing.stamp = frame;
    return;
  }
  placements.set(id, { x, y, hidden, stamp: frame });
}

/**
 * The latest placement for an id, or null if there is none or it was not
 * written this frame — an element that has gone is not an element at 0,0.
 */
export function readPlacement(id: string): Placement | null {
  const found = placements.get(id);
  if (!found || found.stamp !== frame) return null;
  return found;
}

export function clearPlacement(id: string): void {
  placements.delete(id);
}

/** For tests: forget everything and start the frame count again. */
export function resetPlacements(): void {
  placements.clear();
  frame = 0;
}
