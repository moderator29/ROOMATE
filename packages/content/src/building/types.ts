/**
 * A portal: the one mechanism by which a raccoon leaves one place for another.
 *
 * `docs/world/SCHEMA.md` §9 asks for exactly one of these rather than a code
 * path per door, per stair, per lift and eventually per airport gate. A
 * portal is three facts and nothing else: the thing you walk up to, where it
 * goes, and how long it honestly takes. Where you come out is never written
 * here — it is the destination place's own `arrival`, which is why the same
 * stair serves a flat, a landing and a street with no special cases.
 */

/** How the crossing feels and sounds. The transition reads this, not the id. */
export type PortalKind = 'door' | 'stair' | 'lift' | 'street';

export interface PortalDef {
  readonly id: string;
  /** The place you are standing in. A place id, as `city/places.ts` spells it. */
  readonly from: string;
  /** The object in that place's interior you walk up to. */
  readonly objectId: string;
  readonly kind: PortalKind;
  /**
   * Where it goes, as a place id, or null when it does not open. A portal
   * with no destination must say why: CLAUDE.md §6 and the world directive
   * both forbid a door that refuses a player without a reason.
   */
  readonly to: string | null;
  /** On the button. Four words or fewer; it has to fit a phone. */
  readonly label: string;
  /** Why it will not open. Required when `to` is null, one short line. */
  readonly shutLine?: string;
  /**
   * How long the crossing takes, in seconds. The honest cost of the journey:
   * a door is a step, a flight of stairs is a few seconds, the lift waits.
   */
  readonly seconds: number;
  /**
   * He is put down turned this many degrees to his left, less than none to his
   * right: where a wall at his back leaves the view two sides to look from,
   * he faces a little the way the place goes on, and it takes that side. And
   * so many metres further in, where that side has a wall close by.
   */
  readonly lands?: { readonly turned: number; readonly further?: number };
  /** What the crossing says while it runs: 'Third floor', 'Two flights up'. */
  readonly note?: string;
}
