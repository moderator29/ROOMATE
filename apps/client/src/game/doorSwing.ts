/**
 * How far open every door in the flat is, right now.
 *
 * Two systems need the same answer and must never disagree about it: the
 * animator that turns the leaf, and the shelf of groceries behind it, which
 * is only drawn while there is a gap to see it through. Putting the number
 * in React state would re-render the HUD on every frame of a swing, so it
 * lives here, in one small mutable map, the way `perfStats` and the sway
 * clock already do.
 *
 * Written only by `PropAnimator`. Read by anything that needs to know
 * whether a container is standing open.
 */

/** Object id to how far its leaf is open: 0 shut, 1 wide. */
const open = new Map<string, number>();

/** How far this object's door is open, 0 to 1. Unknown doors are shut. */
export function doorOpen(objectId: string): number {
  return open.get(objectId) ?? 0;
}

/** Say how far a door is open. Shut doors are forgotten rather than stored. */
export function setDoorOpen(objectId: string, fraction: number): void {
  if (fraction <= 0) open.delete(objectId);
  else open.set(objectId, fraction);
}

/**
 * Forget every door. Called when the flat is torn down, so a fridge left
 * open in one session does not come back open in the next.
 */
export function forgetDoors(): void {
  open.clear();
}
