/** The way from where he stands to a floor of Number 14, as the block view offers it. */

import { PORTALS, type PortalDef } from '@roomate/content';

export interface BlockWay {
  readonly portal: PortalDef;
  /** One door and he is on that floor; otherwise it is out to the lift first. */
  readonly direct: boolean;
}

/** Null on the floor he is on already, and for one that does not open. */
export function wayToFloor(here: string, landing: string | null): BlockWay | null {
  if (landing === null || landing === here) return null;
  const from = PORTALS.filter((portal) => portal.from === here && portal.to !== null);
  const straight = from.find((portal) => portal.to === landing);
  if (straight !== undefined) return { portal: straight, direct: true };
  /* From a flat: its own door, onto a landing the lift does serve that floor from. */
  const out = from.find((portal) =>
    PORTALS.some((next) => next.from === portal.to && next.to === landing),
  );
  return out === undefined ? null : { portal: out, direct: false };
}
