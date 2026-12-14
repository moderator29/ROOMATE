/**
 * How a destination stands, said plainly (W-13).
 *
 * The directive's §2: "clearly distinguish built, accessible, planned and
 * locked destinations". Lane 15's registry gives every record a
 * `DestinationStage` (`destinations.ts`). This file adds what a player is
 * told about each stage, and the one thing a stage cannot say by itself:
 * what opens a locked place.
 *
 * The rule that reads these is `packages/sim/src/navigation/standing.ts`.
 */

import type { DestinationStage } from './destinations.js';

/** The registry's own four stages, under the name the map's key uses. */
export type DestinationStanding = DestinationStage;

/** The order the legend reads in: what you can use first. */
export const STANDING_ORDER: readonly DestinationStanding[] = [
  'open',
  'locked',
  'built',
  'planned',
];

export interface StandingCopy {
  /** One word, for the chip. */
  readonly label: string;
  /** What it means, for the legend. Twelve words or fewer. */
  readonly meaning: string;
  /** Said in the place panel instead of a way to go. Null when you can go. */
  readonly instead: string | null;
}

export const STANDING_COPY: Readonly<Record<DestinationStanding, StandingCopy>> = {
  open: {
    label: 'Open',
    meaning: 'Go there and go in.',
    instead: null,
  },
  locked: {
    label: 'Locked',
    meaning: 'It is there. Not open to you yet.',
    instead: 'Not open to you yet.',
  },
  built: {
    label: 'Built',
    meaning: 'It is built. Nothing goes there yet.',
    instead: 'It is built. No way there runs yet.',
  },
  planned: {
    label: 'Planned',
    meaning: 'On the map. Not on the ground yet.',
    instead: 'Nothing is there yet, so nothing goes there.',
  },
};

/** What a locked place asks for. Only things the game can really check. */
export type UnlockNeed =
  | { readonly kind: 'paper'; readonly paper: string }
  | { readonly kind: 'day'; readonly day: number };

export interface DestinationLock {
  /** The `SEED_PLACES` id the lock is on. Everything inside it is locked too. */
  readonly place: string;
  readonly need: UnlockNeed;
  /** How to open it, in the imperative. Twelve words or fewer. */
  readonly how: string;
}

/**
 * The locks in the world today.
 *
 * Empty on purpose. A lock is a promise that something opens the place, and
 * no place in the seed world is gated on a paper or a day yet: the airport
 * boards on the resident card everybody holds, and the neighbours' doors
 * are shut with no way in, so they carry no "how". The first
 * estate gate, student-only wing or members' floor adds its line here.
 */
export const DESTINATION_LOCKS: readonly DestinationLock[] = [];
