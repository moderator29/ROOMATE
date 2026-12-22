/**
 * Where the flatmates go when they go out, why, and what they come back with.
 *
 * Every place here is one a player can walk into. What somebody brings home is
 * seen in his paws and spoken of; no line names a sum, and nothing here takes
 * a coin from anybody. The rule that turns this into a day is
 * `packages/sim/src/outings`.
 */

import type { Weekday } from '../nightlife/types.js';
import type { CharacterId } from '../characters.js';
import {
  CLOTHING_STALL,
  CORNER_SHOP,
  DEALER,
  GROCER,
  HARDWARE_STALL,
  SHOWROOM,
  SOCIAL_VENUE,
  SQUARE_BLOCK,
} from '../city/places.js';

export interface OutingLines {
  /** Said on the way out of the flat's door. */
  readonly out: string;
  /** What he is up to, for anybody who looks: true, and in one line. */
  readonly doing: string;
  /** Said coming back in. */
  readonly back: string;
}

/** What is in his paws on the way home. */
export type OutingBring =
  'hooks' | 'brochure' | 'carrots' | 'milk' | 'crisps' | 'receipts' | 'whistle' | 'lamp' | 'hat';

/**
 * What of it can be drawn in his paws: the shops' own things (`catalogue`).
 * The rest is only spoken of. It is never the player's, and never for sale.
 */
const IN_HIS_PAWS: Partial<Record<OutingBring, string>> = {
  hooks: 'coat-hooks',
  carrots: 'carrot-bunch',
  milk: 'fresh-milk',
  lamp: 'desk-lamp-warm',
};

export const carriedItem = (bring: OutingBring): string | null => IN_HIS_PAWS[bring] ?? null;

export interface ErrandDef {
  readonly id: string;
  readonly who: CharacterId;
  readonly place: string;
  /** Minutes he stays there. */
  readonly stay: number;
  /** The hours he may set off between, on a day nobody wrote. Null: only ever on a written day. */
  readonly anyDay: { readonly from: number; readonly to: number } | null;
  readonly brings: OutingBring | null;
  readonly lines: OutingLines;
}

/** A shift the rota wrote (`atwork/workers.ts`), as an outing: only the words are here. */
export interface ShiftOuting {
  readonly who: CharacterId;
  readonly workplaceId: string;
  readonly brings: OutingBring | null;
  readonly lines: OutingLines;
}

export const ERRANDS: readonly ErrandDef[] = [
  {
    id: 'one-hook',
    who: 'bosslady',
    place: HARDWARE_STALL,
    stay: 29,
    anyDay: { from: 8, to: 11 },
    brings: 'hooks',
    lines: {
      out: 'I am going out for one hook. Touch nothing.',
      doing: 'Buying one hook. She has a list of walls.',
      back: 'Three hooks and a new rota. You are on both.',
    },
  },
  {
    id: 'a-whistle',
    who: 'bosslady',
    place: CLOTHING_STALL,
    stay: 32,
    anyDay: { from: 9, to: 11.5 },
    brings: 'whistle',
    lines: {
      out: 'Somebody here needs a coat. I will find one.',
      doing: 'Finding somebody a coat. Everybody has a coat.',
      back: 'They had no coats. They had a whistle.',
    },
  },
  {
    id: 'in-talks',
    who: 'boss',
    place: DEALER,
    stay: 42,
    anyDay: { from: 9.5, to: 15 },
    brings: 'brochure',
    lines: {
      out: 'I have a meeting about a car. Nobody call me.',
      doing: 'Standing beside a car until somebody sees him.',
      back: 'We are in talks. I cannot say more.',
    },
  },
  {
    id: 'the-bench',
    who: 'boss',
    place: SQUARE_BLOCK,
    stay: 40,
    anyDay: { from: 14, to: 17 },
    brings: null,
    lines: {
      out: 'I will be on my bench. If anybody asks.',
      doing: 'On his bench, waiting to be recognised.',
      back: 'Nobody recognised me. They were being polite.',
    },
  },
  {
    id: 'no-milk-here',
    who: 'boss',
    place: SHOWROOM,
    stay: 54,
    anyDay: null,
    brings: 'lamp',
    lines: {
      out: 'Milk. Fine. I know a place.',
      doing: 'Asking a furniture showroom for milk.',
      back: 'There was no milk. There was a lamp.',
    },
  },
  {
    id: 'the-right-milk',
    who: 'billpayer',
    place: GROCER,
    stay: 43,
    anyDay: { from: 10, to: 17.5 },
    brings: 'milk',
    lines: {
      out: 'Milk. I wrote it down so it would be true.',
      doing: 'Buying milk. Reading the date. Reading it again.',
      back: 'Milk. The receipt is filed under milk.',
    },
  },
  {
    id: 'the-late-milk',
    who: 'billpayer',
    place: CORNER_SHOP,
    stay: 20,
    anyDay: null,
    brings: 'milk',
    lines: {
      out: 'I am going to the shop. Nobody speak.',
      doing: 'Buying the milk somebody else was sent for.',
      back: 'This is milk. That is a lamp.',
    },
  },
  {
    id: 'just-looking',
    who: 'freeloader',
    place: CORNER_SHOP,
    stay: 30,
    anyDay: { from: 15, to: 21.5 },
    brings: 'crisps',
    lines: {
      out: 'Just going to look at the shop.',
      doing: 'Just looking. He has been looking for a while.',
      back: 'I brought crisps. Well, I brought the bag.',
    },
  },
  {
    id: 'somebody-elses-hat',
    who: 'freeloader',
    place: SOCIAL_VENUE,
    stay: 118,
    anyDay: null,
    brings: 'hat',
    lines: {
      out: 'One drink. I have never had two. Ask anybody.',
      doing: 'Making friends with everybody who has ordered.',
      back: 'This is my hat. It has always been my hat.',
    },
  },
];

export const SHIFT_OUTINGS: readonly ShiftOuting[] = [
  {
    who: 'billpayer',
    workplaceId: 'venue-corner-shop',
    brings: 'receipts',
    lines: {
      out: 'Two hours of receipts. I have been looking forward to it.',
      doing: 'In the back office, happy, with a calculator.',
      back: 'I brought some home. For later.',
    },
  },
  {
    who: 'freeloader',
    workplaceId: 'market-hall',
    brings: 'carrots',
    lines: {
      out: 'Off to work. Yes, me. Take a picture.',
      doing: 'Carrying crates. Tasting for quality.',
      back: 'Carrots. They fell in with me.',
    },
  },
];

/** The Landlord, when the map finds him: what he is at, by where he is. */
export const LANDLORD_ON_THE_MAP = {
  home: 'At home. Counting something. Possibly you.',
  office: 'At his desk, under a wall of other people’s keys.',
} as const;

/** One line of a written day. `leaves` is the hour he goes out of the door. */
export interface WrittenErrand {
  readonly errand: string;
  readonly leaves: number;
  /** Only when this raccoon is not one of the flatmates that week: somebody has to do it. */
  readonly insteadOf?: CharacterId;
}

export interface WrittenDay {
  readonly errands: readonly WrittenErrand[];
  /** What a shift brings home on this day instead of what it usually does. */
  readonly shiftBrings?: Partial<
    Record<CharacterId, { readonly brings: OutingBring; readonly back: string }>
  >;
}

/** The two days that are written out. Monday is 0. Every other day is drawn from the errands. */
export const WRITTEN_DAYS: Partial<Record<Weekday, WrittenDay>> = {
  1: {
    errands: [
      { errand: 'one-hook', leaves: 8 },
      { errand: 'in-talks', leaves: 9.5 },
      { errand: 'the-right-milk', leaves: 17 + 50 / 60 },
      { errand: 'just-looking', leaves: 21.5 },
    ],
  },
  /*
   * Somebody is sent for milk at lunch and comes home with a lamp. In the
   * evening the Bill-Payer goes for the milk. With no Freeloader in the flat
   * the Boss is sent; with no Bill-Payer the milk is still owed (`milkOwed`).
   */
  5: {
    errands: [
      { errand: 'a-whistle', leaves: 11 + 25 / 60 },
      { errand: 'no-milk-here', leaves: 13 + 20 / 60, insteadOf: 'freeloader' },
      { errand: 'the-bench', leaves: 17.75 },
      { errand: 'the-late-milk', leaves: 20 + 20 / 60 },
      { errand: 'somebody-elses-hat', leaves: 22 },
    ],
    shiftBrings: {
      freeloader: { brings: 'lamp', back: 'There was no milk. There was a lamp.' },
    },
  },
};

export const OUTINGS = {
  /** Minutes between one coming in and the next going out. */
  between: 5,
  /** From the flat to the street, and up again: the stairs, and finding a key. */
  stairs: 3,
  /**
   * Minutes before the hour that he gets up and makes for the door. Past the
   * hour by as much again he is out, whoever is standing in the hall.
   */
  toTheDoor: 14,
  /** Minutes he goes about with what he brought before it is put away. */
  showsIt: 25,
  /** Drawn days: the fewest and the most errands wished for. Not all of them fit. */
  drawn: { least: 2, most: 4 },
  /** The first day anybody goes out: on moving day they are all there to say hello to. */
  from: 2,
  /** Nobody goes anywhere on this weekday. All in is the joke. Sunday is 6. */
  allIn: 6 as Weekday,
  /** Every day, everybody who lives there is home for these hours. */
  allHome: { from: 19 + 40 / 60, to: 20 + 20 / 60 },
  /** A raccoon's own pace on a pavement, metres a real second. */
  pace: 1.4,
} as const;
