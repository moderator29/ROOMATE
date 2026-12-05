/**
 * Money, rent and the state of the flat, as numbers.
 *
 * The household owns one balance: rent comes out of it, chores keep the flat
 * out of trouble, and the rules that move either live in
 * `packages/sim/src/economy`.
 */

export const ECONOMY = {
  /** Coins in the jar when a demo house opens. One rent, with a little over. */
  startBalance: 320,
  /** Rent, and how often it falls due. A short lease keeps a demo tense. */
  rentAmount: 240,
  rentEveryDays: 7,
  /** Charged on top when rent day passes unpaid. */
  lateFee: 35,
  /** How long the flat survives unpaid rent before the landlord wins. */
  arrearsDaysToEviction: 3,

  /** Flat cleanliness, 0 to 100, starts respectable and falls from there. */
  startCleanliness: 72,
  /**
   * Points of cleanliness lost per occupant per sim hour. Four raccoons take
   * a tidy flat to grim in about two days, which is roughly how long it takes
   * in real life.
   */
  cleanlinessDropPerOccupantHour: 0.55,
  /** Below this the flat looks bad and sanity suffers; below `grimy` it bites. */
  messyBelow: 50,
  grimyBelow: 25,
  /** Sanity lost per sim hour by everyone home while the flat is grimy. */
  grimySanityPerHour: 2,
  cleanlinessMin: 0,
  cleanlinessMax: 100,
} as const;

export type ChoreId = 'dishes' | 'bins' | 'surfaces' | 'laundry';

export interface ChoreDef {
  readonly id: ChoreId;
  /** Player-facing, twelve words or fewer. */
  readonly label: string;
  /** The interactions that count as having done it. */
  readonly interactionIds: readonly string[];
  /** What finishing it is worth on the rota, in coins of goodwill. */
  readonly reward: number;
}

export const CHORES: readonly ChoreDef[] = [
  {
    id: 'dishes',
    label: 'The washing up, before it grows a face.',
    interactionIds: ['sink-wash-up'],
    reward: 8,
  },
  {
    id: 'bins',
    label: 'The bins. Someone has to, and it is you.',
    interactionIds: ['bins-out'],
    reward: 10,
  },
  {
    id: 'surfaces',
    label: 'The surfaces, currently a museum of mugs.',
    interactionIds: ['tidy-surfaces'],
    reward: 6,
  },
  {
    id: 'laundry',
    label: 'The laundry mountain. Bring rope.',
    interactionIds: ['laundry-wash', 'laundry-dry', 'laundry-fold'],
    reward: 7,
  },
];

/** Copy for the money and flat events. Short, plain, and a little bleak. */
export const ECONOMY_COPY = {
  rentDue: 'Rent day. The jar is lighter by two hundred and forty.',
  rentPaid: 'Rent paid. The landlord almost smiled.',
  rentMissed: 'Rent missed. The late fee is not a suggestion.',
  choreDone: 'Chore done. The flat owes you one.',
  flatMessy: 'The flat is turning. You can see the turning.',
  flatGrimy: 'This is no longer a flat. It is a situation.',
} as const;
