/**
 * Which room the shipped game should be standing in, from where the player is.
 *
 * Pure, so the rule is tested without a browser:
 *
 * - **A public place** (the street, a shop, a landing) is shared by
 *   everyone in it: join its room by the place id.
 * - **The player's own flat** is private. It is only a room once there is a
 *   code: one from an invite link, or one the player opened by tapping
 *   Invite. Until then the flat is played alone, with no room open, so a
 *   solo player never costs the server a flat.
 * - **Anywhere else** (a shut neighbour's flat, a place the server does not
 *   share) has no room.
 */

import { isPrivateFlat, isPublicPlace } from '@roomate/content';

export type PlayTarget =
  | { readonly kind: 'none' }
  | { readonly kind: 'place'; readonly area: string }
  | { readonly kind: 'flat'; readonly code: string | null };

export interface TargetInput {
  /** The place the scene is drawing. */
  readonly place: string;
  /** A flat code from the address or from this session, or null. */
  readonly flatCode: string | null;
  /** True once the player has asked to open their flat to a roommate. */
  readonly hosting: boolean;
}

export function playTarget({ place, flatCode, hosting }: TargetInput): PlayTarget {
  if (isPrivateFlat(place)) {
    if (flatCode !== null) return { kind: 'flat', code: flatCode };
    return hosting ? { kind: 'flat', code: null } : { kind: 'none' };
  }
  if (isPublicPlace(place)) return { kind: 'place', area: place };
  return { kind: 'none' };
}

/** A stable key for the target, so the connection is rebuilt only when it changes. */
export function targetKey(target: PlayTarget): string {
  switch (target.kind) {
    case 'none':
      return 'none';
    case 'place':
      return `place:${target.area}`;
    case 'flat':
      return `flat:${target.code ?? 'new'}`;
  }
}
