/**
 * Why the purse moved, line by line, until the Jar writes it down.
 *
 * The flat's shop, tills, tickets and wages move `profile.coinsMinor`
 * directly, and the Jar used to catch up with one lump line, "Earned in the
 * flat", for a day of very different things (Lane F, wave 90). Each mover
 * now leaves a note here with its amount; the Jar's next sync writes one
 * Trail line per note and lumps only what nobody explained.
 *
 * In memory only: a note lost to a reload costs a label, never a coin, since
 * the purse itself is the truth and the lump line still balances it.
 */

export interface PurseNote {
  /** Signed, in minor units: positive came in, negative went out. */
  readonly amountMinor: number;
  readonly note: string;
}

let pending: PurseNote[] = [];

/** Leaves a note for a purse movement that has just happened. */
export function notePurse(amountMinor: number, note: string): void {
  if (amountMinor === 0 || note === '') return;
  pending.push({ amountMinor, note });
}

/** Hands over every note left so far, and forgets them. */
export function takePurseNotes(): readonly PurseNote[] {
  const taken = pending;
  pending = [];
  return taken;
}
