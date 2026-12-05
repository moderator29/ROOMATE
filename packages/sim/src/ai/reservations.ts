/**
 * Who has claimed which object.
 *
 * Two raccoons must never use one cooker. An agent claims an object before it
 * walks to it and gives it back when it finishes, gives up or is interrupted;
 * anything already claimed scores zero in `decide`, so the second raccoon
 * picks something else rather than queueing in the doorway.
 */

/** Object id to the id of whoever holds it. */
export type Reservations = Readonly<Record<string, string>>;

export const NO_RESERVATIONS: Reservations = {};

export function holderOf(reservations: Reservations, objectId: string): string | undefined {
  return reservations[objectId];
}

/** Free for this claimant: either nobody holds it, or they already do. */
export function isFreeFor(
  reservations: Reservations,
  objectId: string,
  claimantId: string,
): boolean {
  const holder = reservations[objectId];
  return holder === undefined || holder === claimantId;
}

export function reserve(
  reservations: Reservations,
  objectId: string,
  claimantId: string,
): Reservations {
  return { ...reservations, [objectId]: claimantId };
}

/** Gives back everything this claimant holds. */
export function releaseAll(reservations: Reservations, claimantId: string): Reservations {
  const next: Record<string, string> = {};
  for (const [objectId, holder] of Object.entries(reservations)) {
    if (holder !== claimantId) next[objectId] = holder;
  }
  return next;
}
