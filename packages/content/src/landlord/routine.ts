/**
 * The Landlord's day (the founder, 15 December: "Landlord should have his
 * own room, not always found in the roommates' rooms").
 *
 * He lives at Number 9, Fern Close and works at Keyhole Lettings. His hours
 * there, and his rent round to Number 14 on rent day, are the rota's
 * (`atwork/workers.ts`): this file does not repeat them. He comes to a flat
 * only with a reason:
 *
 * - **rent**: the rota's rent round, on rent day, after the office;
 * - **notice**: the day he serves a notice for arrears, before the office;
 * - **inspection**: a routine inspection every few weeks, late morning;
 * - **complaint**: when the flat's mess has reached the neighbours, on his
 *   Sunday round.
 *
 * Every other hour he is at home, on his way, or at work. The sim decides
 * which (`sim/landlord/whereabouts.ts`); the numbers are here.
 */

/** Why the Landlord is at a flat's door. */
export type LandlordVisitReason = 'rent' | 'notice' | 'inspection' | 'complaint';

/** A window in the day, in hours since midnight. */
export interface HourWindow {
  readonly from: number;
  readonly to: number;
}

export const LANDLORD_ROUTINE = {
  home: {
    /** Asleep until this. */
    wakes: 7,
    /** In the kitchen until this, or until he goes out. */
    breakfastUntil: 10,
    /** Home from work, at the ledger until supper, then the kitchen. */
    ledgerUntil: 19,
    bed: 22.5,
  },
  /** On a day with no office, a late morning at the ledger. */
  dayOff: { from: 10, to: 12 },
  visits: {
    /** The morning a notice is served. Before the office, so it is the first thing. */
    notice: { from: 8.5, to: 9 },
    /** Every `everyDays` days from day `firstDay`, late morning. */
    inspection: { everyDays: 30, firstDay: 30, from: 11, to: 12 },
    /** On Sunday (weekday 6, Monday is 0), if the flat is dirtier than this (0 to 100). */
    complaint: { weekday: 6, cleanlinessBelow: 25, from: 11, to: 11.5 },
  },
  /** The rota's rent round: the workplace and post that mean he is at the door for rent. */
  rentRound: { workplaceId: 'number-14', postId: 'rent-round' },
  /** Which reason wins when two fall at once: the most serious first. */
  precedence: ['notice', 'rent', 'inspection', 'complaint'],
} as const satisfies {
  readonly home: Readonly<Record<string, number>>;
  readonly dayOff: HourWindow;
  readonly visits: Readonly<
    Record<Exclude<LandlordVisitReason, 'rent'>, HourWindow & { readonly [detail: string]: number }>
  >;
  readonly rentRound: { readonly workplaceId: string; readonly postId: string };
  readonly precedence: readonly LandlordVisitReason[];
};

/** What he says at the door, by reason. Twelve words or fewer. */
export const LANDLORD_AT_THE_DOOR: Readonly<Record<LandlordVisitReason, string>> = {
  rent: 'Rent day. I will take it now, thank you.',
  notice: 'Morning. I am here about the arrears.',
  inspection: 'Routine inspection. Do not mind me.',
  complaint: 'The neighbours have mentioned the smell. Again.',
};
