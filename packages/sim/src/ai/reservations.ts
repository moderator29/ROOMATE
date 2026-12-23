/**
 * Who has claimed which object, and which seat of it.
 *
 * Two raccoons must never use one cooker. An agent claims an object before it
 * walks to it and gives it back when it finishes, gives up or is interrupted;
 * anything already claimed scores zero in `decide`, so the second raccoon
 * picks something else rather than queueing in the doorway.
 *
 * A sofa is the exception that shapes the rest: it is 2.2 m wide and carries
 * two sitters, so a claim has a capacity. One is the old behaviour exactly —
 * the object's own id is the key. More than one and each seat is keyed
 * `sofa#0`, `sofa#1`, which is how two roommates come to sit together
 * without ending up on the same cushion.
 */

/** Slot key to the id of whoever holds it. A slot is an object or its seat. */
export type Reservations = Readonly<Record<string, string>>;

export const NO_RESERVATIONS: Reservations = {};

/** The key one seat of an object is held under. Seat 0 of a one-seater is it. */
export function seatSlot(objectId: string, seat: number, capacity: number): string {
  return capacity <= 1 ? objectId : `${objectId}#${seat}`;
}

/** Whether a slot key belongs to this object: its own id, or one of its seats. */
function isSlotOf(slot: string, objectId: string): boolean {
  return slot === objectId || slot.startsWith(`${objectId}#`);
}

export function holderOf(reservations: Reservations, objectId: string): string | undefined {
  return reservations[objectId];
}

/** Everyone holding any part of this object, in no particular order. */
export function holdersOf(reservations: Reservations, objectId: string): readonly string[] {
  const out: string[] = [];
  for (const [slot, holder] of Object.entries(reservations)) {
    if (isSlotOf(slot, objectId)) out.push(holder);
  }
  return out;
}

/** The seat this claimant holds on this object, or undefined when none. */
export function seatOf(
  reservations: Reservations,
  objectId: string,
  claimantId: string,
): number | undefined {
  for (const [slot, holder] of Object.entries(reservations)) {
    if (holder !== claimantId || !isSlotOf(slot, objectId)) continue;
    const hash = slot.indexOf('#');
    if (hash < 0) return 0;
    const seat = Number.parseInt(slot.slice(hash + 1), 10);
    return Number.isFinite(seat) ? seat : 0;
  }
  return undefined;
}

/** The seats of this object other people are on. */
export function seatsTaken(
  reservations: Reservations,
  objectId: string,
  claimantId: string,
): readonly number[] {
  const out: number[] = [];
  for (const [slot, holder] of Object.entries(reservations)) {
    if (holder === claimantId || !isSlotOf(slot, objectId)) continue;
    const hash = slot.indexOf('#');
    const seat = hash < 0 ? 0 : Number.parseInt(slot.slice(hash + 1), 10);
    out.push(Number.isFinite(seat) ? seat : 0);
  }
  return out;
}

/**
 * Free for this claimant: either there is room left beside whoever is
 * already there, or they are already on it.
 *
 * `capacity` is how many the object takes at once in the pose being asked
 * for, which is why a nap on a half-occupied sofa is refused while a second
 * sit is allowed.
 */
export function isFreeFor(
  reservations: Reservations,
  objectId: string,
  claimantId: string,
  capacity = 1,
): boolean {
  /*
   * The object's own id is the key for a claim on the whole thing — a
   * cooker, or a raccoon lying across the sofa. Nobody joins one of those,
   * however many cushions the sofa has: a sitter did, and sat on the
   * sleeper.
   */
  const whole = reservations[objectId];
  if (whole !== undefined && whole !== claimantId) return false;
  const others = holdersOf(reservations, objectId).filter((holder) => holder !== claimantId);
  return others.length < Math.max(1, capacity);
}

/**
 * Claims the lowest free seat. A claimant who already holds a seat of this
 * object keeps it; one who held a different object lets that go first, as it
 * always did — `releaseAll` is still the caller's to make explicit.
 */
export function reserve(
  reservations: Reservations,
  objectId: string,
  claimantId: string,
  capacity = 1,
): Reservations {
  const held = seatOf(reservations, objectId, claimantId);
  if (held !== undefined && held < Math.max(1, capacity)) return reservations;
  const taken = seatsTaken(reservations, objectId, claimantId);
  for (let seat = 0; seat < Math.max(1, capacity); seat += 1) {
    if (taken.includes(seat)) continue;
    return { ...reservations, [seatSlot(objectId, seat, capacity)]: claimantId };
  }
  return reservations;
}

/** Claims one seat of an object by its number. The caller has seen that it is free. */
export function reserveSeat(
  reservations: Reservations,
  objectId: string,
  seat: number,
  claimantId: string,
  capacity: number,
): Reservations {
  return { ...reservations, [seatSlot(objectId, seat, capacity)]: claimantId };
}

/** Gives back everything this claimant holds. */
export function releaseAll(reservations: Reservations, claimantId: string): Reservations {
  const next: Record<string, string> = {};
  for (const [slot, holder] of Object.entries(reservations)) {
    if (holder !== claimantId) next[slot] = holder;
  }
  return next;
}
