/**
 * Who lives here, as the room shows it (W-10).
 *
 * The directive: "every home should have its own personality". Set dressing
 * was the same whoever lived there. A profile says how tidy a character
 * keeps a home, how fast the washing up comes back, and what of theirs is
 * lying about: the Boss's trophies, the Freeloader's takeaway boxes.
 *
 * `packages/sim/src/life/livedIn.ts` places these on the furniture a home
 * really has and takes them away again as the sim changes.
 *
 * Every item names two things. `look` is the prop it should be (a trophy, a
 * takeaway box): Lane 26's set-dressing lists and Lane 33's approved models
 * key off it. `standIn` is the kind from Lane 7's one list that is drawn
 * until that prop exists, so a home is dressed today and nothing is invented.
 */

import type { ObjectKind } from '../apartment/types.js';
import type { CharacterId } from '../characters.js';

/** Where on the furniture a thing sits. */
export type DressingWhere = 'desk' | 'bedside' | 'table' | 'shelf' | 'counter' | 'floor';

/** Which room: the character's own, or one everybody shares. */
export type DressingRoom = 'own' | 'living' | 'kitchen';

/** When a thing is out. Every rule reads something the sim really holds. */
export type LivedInRule =
  | { readonly kind: 'always' }
  /** The home has got away from them: cleanliness, after their tidiness, under this. */
  | { readonly kind: 'messy'; readonly below: number }
  /** The home is in hand: cleanliness, after their tidiness, at or over this. */
  | { readonly kind: 'tidy'; readonly atLeast: number }
  /** There is money in the jar: at least this, in minor units. */
  | { readonly kind: 'flush'; readonly atLeastMinor: number }
  /** The jar is nearly empty: under this, in minor units. */
  | { readonly kind: 'skint'; readonly belowMinor: number }
  | { readonly kind: 'pet' };

export interface LivedInItemDef {
  readonly id: string;
  /** The prop it should be, for the set-dressing lists. */
  readonly look: string;
  /** The kind drawn until that prop exists. */
  readonly standIn: ObjectKind;
  /** Width, depth, height in metres. */
  readonly size: readonly [number, number, number];
  readonly where: DressingWhere;
  readonly room: DressingRoom;
  readonly when: LivedInRule;
  /** How many of it, at most. One when left out. */
  readonly copies?: number;
}

export interface LivedInProfile {
  /**
   * Added to the home's cleanliness before the mess is judged. The Boss's
   * home reads tidier than the number; the Freeloader's reads worse.
   */
  readonly tidiness: number;
  /** Sim hours after a wash-up before the dishes are piled up again. */
  readonly dishHours: number;
  /** Sim hours after a wash before laundry is lying about again. */
  readonly laundryHours: number;
  readonly items: readonly LivedInItemDef[];
}

export const LIVED_IN_TUNING = {
  /** Cleanliness under which a pile is out when the chore was never done. */
  dishesBelow: 70,
  laundryBelow: 58,
  /** Two things on one surface are at least this far apart, in metres. */
  slotSpacing: 0.24,
  /** Slots are looked for along a top at this step, in metres. */
  slotStep: 0.05,
  /** A slot's centre stays this far in from the ends of a top, in metres. */
  slotInset: 0.12,
  /** A lamp's base is this share of its shade: things go under the shade's edge. */
  lampBase: 0.6,
  /** Nothing is put on a top this high or higher: out of reach, out of sight. */
  highestTop: 1.5,
  /** A floor slot keeps this clear of where a raccoon stands to use a thing. */
  floorClear: 0.55,
} as const;

const always = { kind: 'always' } as const;

/** Things anybody has: a few books, a plant, a mug that went with them. */
const EVERYBODY: readonly LivedInItemDef[] = [
  {
    id: 'own-books',
    look: 'paperback-stack',
    standIn: 'books',
    size: [0.26, 0.2, 0.14],
    where: 'bedside',
    room: 'own',
    when: always,
  },
  {
    id: 'pet-bowl',
    look: 'pet-bowl',
    standIn: 'bowl',
    size: [0.24, 0.24, 0.08],
    where: 'floor',
    room: 'kitchen',
    when: { kind: 'pet' },
  },
];

export const LIVED_IN_PROFILES: Readonly<Partial<Record<CharacterId, LivedInProfile>>> = {
  /* The Boss: everything squared away, and the proof of it on show. */
  boss: {
    tidiness: 14,
    dishHours: 30,
    laundryHours: 72,
    items: [
      {
        id: 'boss-trophy',
        look: 'trophy',
        standIn: 'sculpture',
        size: [0.16, 0.16, 0.34],
        where: 'shelf',
        room: 'living',
        when: always,
        copies: 2,
      },
      {
        id: 'boss-desk-trophy',
        look: 'trophy-small',
        standIn: 'sculpture',
        size: [0.12, 0.12, 0.24],
        where: 'desk',
        room: 'own',
        when: always,
      },
      {
        id: 'boss-ledger',
        look: 'ledger-stack',
        standIn: 'books',
        size: [0.3, 0.22, 0.12],
        where: 'desk',
        room: 'own',
        when: always,
      },
      {
        id: 'boss-orchid',
        look: 'orchid',
        standIn: 'plant',
        size: [0.2, 0.2, 0.42],
        where: 'table',
        room: 'living',
        when: { kind: 'flush', atLeastMinor: 60_000 },
      },
      {
        id: 'boss-water',
        look: 'water-carafe',
        standIn: 'bottle',
        size: [0.1, 0.1, 0.26],
        where: 'bedside',
        room: 'own',
        when: { kind: 'tidy', atLeast: 60 },
      },
      ...EVERYBODY,
    ],
  },
  /* The Bill-Payer: paperwork in piles, a mug per pile. */
  billpayer: {
    tidiness: 4,
    dishHours: 18,
    laundryHours: 48,
    items: [
      {
        id: 'bills-pile',
        look: 'bill-pile',
        standIn: 'books',
        size: [0.3, 0.22, 0.08],
        where: 'table',
        room: 'living',
        when: always,
        copies: 2,
      },
      {
        id: 'bills-mug',
        look: 'tea-mug',
        standIn: 'mug',
        size: [0.1, 0.1, 0.1],
        where: 'desk',
        room: 'own',
        when: always,
      },
      {
        id: 'bills-red-letter',
        look: 'final-notice',
        standIn: 'books',
        size: [0.24, 0.18, 0.03],
        where: 'bedside',
        room: 'own',
        when: { kind: 'skint', belowMinor: 10_000 },
      },
      ...EVERYBODY,
    ],
  },
  /* The Freeloader: last night's dinner, and the night before's. */
  freeloader: {
    tidiness: -16,
    dishHours: 6,
    laundryHours: 20,
    items: [
      {
        id: 'free-takeaway',
        look: 'takeaway-box',
        standIn: 'bowl',
        size: [0.22, 0.22, 0.1],
        where: 'table',
        room: 'living',
        when: always,
        copies: 2,
      },
      {
        id: 'free-takeaway-bed',
        look: 'takeaway-box',
        standIn: 'bowl',
        size: [0.2, 0.2, 0.1],
        where: 'bedside',
        room: 'own',
        when: always,
      },
      {
        id: 'free-bottles',
        look: 'fizzy-bottle',
        standIn: 'bottle',
        size: [0.09, 0.09, 0.24],
        where: 'desk',
        room: 'own',
        when: always,
        copies: 2,
      },
      {
        id: 'free-mugs',
        look: 'abandoned-mug',
        standIn: 'mug',
        size: [0.1, 0.1, 0.1],
        where: 'shelf',
        room: 'living',
        when: { kind: 'messy', below: 75 },
        copies: 2,
      },
      {
        id: 'free-bag',
        look: 'takeaway-bag',
        standIn: 'bin-bag',
        size: [0.34, 0.34, 0.4],
        where: 'floor',
        room: 'own',
        when: { kind: 'messy', below: 60 },
      },
      {
        id: 'free-socks',
        look: 'sock-pile',
        standIn: 'slippers',
        size: [0.3, 0.24, 0.08],
        where: 'floor',
        room: 'own',
        when: always,
      },
      ...EVERYBODY,
    ],
  },
  /* The crypto one: screens, and cans to stay up for them. */
  cryptodegen: {
    tidiness: -6,
    dishHours: 10,
    laundryHours: 30,
    items: [
      {
        id: 'degen-second-screen',
        look: 'second-monitor',
        standIn: 'laptop',
        size: [0.34, 0.26, 0.22],
        where: 'desk',
        room: 'own',
        when: always,
        copies: 2,
      },
      {
        id: 'degen-cans',
        look: 'energy-can',
        standIn: 'bottle',
        size: [0.07, 0.07, 0.14],
        where: 'desk',
        room: 'own',
        when: always,
      },
      {
        id: 'degen-fan',
        look: 'rig-fan',
        standIn: 'desk-fan',
        size: [0.26, 0.2, 0.34],
        where: 'bedside',
        room: 'own',
        when: { kind: 'flush', atLeastMinor: 40_000 },
      },
      ...EVERYBODY,
    ],
  },
  /* The Gym Bro: shakers, and a towel that never dries. */
  gymbro: {
    tidiness: 2,
    dishHours: 14,
    laundryHours: 16,
    items: [
      {
        id: 'gym-shaker',
        look: 'protein-shaker',
        standIn: 'bottle',
        size: [0.09, 0.09, 0.22],
        where: 'counter',
        room: 'kitchen',
        when: always,
        copies: 2,
      },
      {
        id: 'gym-kit-bag',
        look: 'kit-bag',
        standIn: 'basket',
        size: [0.45, 0.3, 0.28],
        where: 'floor',
        room: 'own',
        when: always,
      },
      ...EVERYBODY,
    ],
  },
  /* The Night Owl: mugs where the daylight never finds them. */
  nightowl: {
    tidiness: -4,
    dishHours: 12,
    laundryHours: 40,
    items: [
      {
        id: 'owl-mugs',
        look: 'cold-coffee-mug',
        standIn: 'mug',
        size: [0.1, 0.1, 0.1],
        where: 'desk',
        room: 'own',
        when: always,
        copies: 2,
      },
      {
        id: 'owl-lamp',
        look: 'reading-lamp',
        standIn: 'table-lamp',
        size: [0.2, 0.2, 0.36],
        where: 'bedside',
        room: 'own',
        when: always,
      },
      ...EVERYBODY,
    ],
  },
};

/** Somebody with no profile of their own: tidy enough, nothing much of theirs. */
export const DEFAULT_LIVED_IN: LivedInProfile = {
  tidiness: 0,
  dishHours: 16,
  laundryHours: 40,
  items: EVERYBODY,
};

export function livedInProfileOf(character: CharacterId): LivedInProfile {
  return LIVED_IN_PROFILES[character] ?? DEFAULT_LIVED_IN;
}
