/**
 * How a destination stands, said plainly (W-13).
 *
 * The directive's §2: "clearly distinguish built, accessible, planned and
 * locked destinations". The registry already knows three things about a
 * place (`open`, `closed`, `listed`); this names what each one means to a
 * player, adds the fourth (a place that is there and open, but not yet to
 * you), and holds the words the map says for each.
 *
 * The rule that reads these is `packages/sim/src/navigation/standing.ts`.
 */

/**
 * `open`: go there and go in.
 * `built`: it stands in the world and can be seen and walked past; its door is shut.
 * `planned`: on the map so the world reads whole; nothing is there yet, so no journey.
 * `locked`: built and open, but not to this player yet. It says what opens it.
 */
export type DestinationStanding = 'open' | 'built' | 'planned' | 'locked';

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
    meaning: 'It is there. Something of yours opens it.',
    instead: 'Not open to you yet.',
  },
  built: {
    label: 'Built',
    meaning: 'It stands there. The door is shut.',
    instead: 'You can walk past. Nobody answers the door.',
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
 * have no way in at all, which makes them `built`, not `locked`. The first
 * estate gate, student-only wing or members' floor adds its line here.
 */
export const DESTINATION_LOCKS: readonly DestinationLock[] = [];
