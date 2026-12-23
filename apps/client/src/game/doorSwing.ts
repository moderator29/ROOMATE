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
 *
 * Door objects (a flat's front door) also open on approach, in
 * `AutoDoors`. That openness is kept apart (`approachOpen`), so the verb
 * can pick the leaf up where walking up to it left it, and hand it back
 * the same way, without a snap.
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

const approach = new Map<string, number>();

/** How far walking up to it has opened a door object, 0 to 1. */
export function approachOpen(objectId: string): number {
  return approach.get(objectId) ?? 0;
}

/** Written only by `AutoDoors`. */
export function setApproachOpen(objectId: string, fraction: number): void {
  if (fraction <= 0) approach.delete(objectId);
  else approach.set(objectId, fraction);
}

/** The friends' doors somebody has come to: each opens to the one who knocked. */
const answered = new Set<string>();

export function answerDoor(objectId: string): void {
  answered.add(objectId);
}

/** He went away again before he was in. */
export function shutAnswered(objectId: string): void {
  answered.delete(objectId);
}

export function doorAnswered(objectId: string): boolean {
  return answered.has(objectId);
}

/**
 * Forget every door. Called when the flat is torn down, so a fridge left
 * open in one session does not come back open in the next.
 */
export function forgetDoors(): void {
  open.clear();
  approach.clear();
  answered.clear();
}
