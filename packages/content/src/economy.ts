/**
 * Money, rent and the state of the flat, as numbers.
 *
 * The household owns one balance: rent comes out of it, chores keep the flat
 * out of trouble, and the rules that move either live in
 * `packages/sim/src/economy`.
 */

import { coins } from './money.js';

export const ECONOMY = {
  /**
   * In the jar when a demo house opens. Deliberately short of one rent: the
   * week has to be worked, which is the whole game.
   */
  startBalance: coins(250),
  /** Rent, and how often it falls due. A short lease keeps a demo tense. */
  rentAmount: coins(1200),
  rentEveryDays: 7,
  /** Charged on top when rent day passes unpaid. */
  lateFee: coins(180),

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
  /** What finishing it is worth, in Coins as minor units. */
  readonly reward: number;
}

/**
 * Chores keep the flat liveable and pay a little goodwill, but they are not
 * a living: every chore in the flat, every day for a week, still falls short
 * of one rent. Freelance work is what pays the landlord.
 */
export const CHORES: readonly ChoreDef[] = [
  {
    id: 'dishes',
    label: 'The washing up, before it grows a face.',
    interactionIds: ['sink-wash-up'],
    reward: coins(25),
  },
  {
    id: 'bins',
    label: 'The bins. Someone has to, and it is you.',
    interactionIds: ['bins-out'],
    reward: coins(30),
  },
  {
    id: 'surfaces',
    label: 'The surfaces, currently a museum of mugs.',
    interactionIds: ['tidy-surfaces'],
    reward: coins(20),
  },
  {
    id: 'laundry',
    label: 'The laundry mountain. Bring rope.',
    interactionIds: ['laundry-wash', 'laundry-dry', 'laundry-fold'],
    reward: coins(15),
  },
];

/**
 * Paid work done in the flat: the laptop, the table, the counter.
 *
 * It pays the rent jar, so it is capped: a raccoon who could sit at the
 * laptop all day made the rent trivial in about fifteen real minutes
 * (SYS-115). Two paid jobs a day, and the rest of the week's money is the
 * city's, paid in from the purse.
 */
export const FLAT_WORK = {
  paidPerDay: 2,
  refusal: 'No more gigs today. The clients have gone quiet.',
} as const;

/**
 * What the week's money is tuned to (SYS-093 to SYS-118), held by
 * `packages/sim/src/economy/week.test.ts`.
 *
 * A good day in the flat is every chore and both paid jobs. Rent should take
 * three to four of them: enough that the week has to be worked, never so
 * much that one afternoon pays it.
 */
export const WEEK_MONEY = {
  goodDaysPerRent: { min: 3, max: 4 },
} as const;

/** Copy for the money and flat events. Short, plain, and a little bleak. */
export const ECONOMY_COPY = {
  rentDue: 'Rent day. The jar just got a lot lighter.',
  rentPaid: 'Rent paid. The landlord almost smiled.',
  rentMissed: 'Rent missed. The late fee is not a suggestion.',
  choreDone: 'Chore done. The flat owes you one.',
  flatMessy: 'The flat is turning. You can see the turning.',
  flatGrimy: 'This is no longer a flat. It is a situation.',
} as const;

/**
 * What a roommate is paid for pulling their weight.
 *
 * Chores pay the household jar (see `CHORES` above), and the roommate who
 * actually did one keeps a small cut in their own pocket. That cut is the
 * only money the shell's purse earns, which is why it is a single number
 * here rather than a rule hidden in a screen.
 */
export const PURSE = {
  /** What a new player has in their pocket on the first run. */
  start: coins(320),
  /** Kept by whoever finishes a chore, per chore. */
  choreWage: coins(45),
  /** Paid once for finishing a sim day without the flat going grimy. */
  dayBonus: coins(60),
} as const;

/**
 * The server's own limits on the purse it keeps for each player.
 *
 * `docs/DECISIONS.md` (22 December 2026, "One purse") says why each number
 * is what it is.
 */
export const PURSE_SERVER = {
  /**
   * The most a browser's old balance is believed for in the one-time claim.
   * A number of its own: raising a wage does not raise it. It was three days
   * of honest earning on the tables of 22 December 2026, and
   * `claimCap.test.ts` says how far the tables have moved from it since.
   */
  claimCapMinor: 226_001,
  /** The most owned lines a claim may carry, and the most of one thing. */
  claimLines: 300,
  claimCountPerLine: 99,
  /**
   * The most one player may earn in any hour, across every rule. Three of
   * the best days there are, since a sim day is 36 minutes and an hour can
   * touch three. `income.test.ts` holds it between that and a twentieth more.
   */
  earnPerHourMinor: coins(3200),
  /** How many of a player's lives a purse remembers by their marks. The day's limits, not this, are what hold earning. */
  livesKept: 50,
  /** How many ledger lines a view carries, newest first. */
  entriesShown: 50,
  /** Guest purses one address may open in an hour. */
  guestsPerAddressPerHour: 6,
  /** Purse requests one player may make in ten seconds. */
  requestsPerTenSeconds: 40,
  /**
   * Sim minutes of a day a player must have been in the flat for the room
   * to pay them that day's bonus. Stops a walk-in at midnight collecting a
   * bonus for a day they were not there for.
   */
  dayBonusPresentMinutes: 240,
} as const;

/** A flat's household as the server keeps it between rooms. */
export const HOME_SERVER = {
  /**
   * How long one room's claim on a household lasts without being renewed.
   * A room whose process died stops renewing, and the household is free
   * again after this long.
   */
  leaseSeconds: 60,
  /** The longest a room goes without saving its household, which also renews its claim. */
  saveSeconds: 20,
  /** How many payments into the jar a household remembers, so one is never counted twice. */
  paidInKept: 2000,
  /** The least and the most one payment into the jar may be. */
  payInMinMinor: coins(1),
  payInMaxMinor: coins(5000),
  /** How many raccoons may live in one home, the owner included. */
  maxMembers: 8,
} as const;

/** One letter for a day's work, read off the numbers the sim reported. */
export type DayGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface DayGradeBand {
  readonly grade: DayGrade;
  /** Lowest score, out of 100, that earns this grade. */
  readonly atLeast: number;
  /** One line, twelve words or fewer, said to the player. */
  readonly line: string;
  /**
   * Other ways of saying the same thing. A player finishing seven days in a
   * row should not read the same sentence seven times, so the recap picks
   * one by day number and the whole week reads as if somebody wrote it.
   */
  readonly lines: readonly string[];
}

/**
 * How a day is scored, and what each band is called.
 *
 * The weights add up to 100 and every one of them is something the sim
 * already counts, so a recap never invents a number: chores finished, the
 * state of the flat, the lowest need left standing, and how the rent fund
 * is doing against the next bill.
 */
export const DAY_SCORE_WEIGHTS = {
  chores: 30,
  cleanliness: 25,
  needs: 25,
  rentFund: 20,
} as const;

/** Chores in one day that count as a full house. */
export const DAY_CHORE_TARGET = 4;

/**
 * What a day is worth in experience, and the rule behind the numbers.
 *
 * Coins and experience are **not the same thing**, and nothing may turn one
 * into the other. The founder's directive of 8 December says so outright:
 * coins are earned by work and spent on rent, goods and bills; experience
 * comes from finishing activities, building skills and passing milestones.
 *
 * Until now the day's experience was the day's *score*, and a fifth of that
 * score is how full the rent jar is — so holding money granted experience,
 * and spending it took experience away. A player who bought a van would have
 * paid for it twice: once in coins, and once in levels they never got. The
 * score stays exactly as it is, because it is a judgement of the day and not
 * a currency; experience now comes off the things the player actually did.
 *
 * `work` is deliberately absent: a shift already pays its own experience
 * when it is worked, from the job's own `xp`, and counting it again here
 * would pay twice for one afternoon.
 */
export const DAY_XP = {
  /** Each chore finished. The flat's own unit of effort. */
  perChore: 4,
  /** Getting through the day at all, whatever it took. */
  survived: 6,
  /** Rent settled on the day it fell due. The week's real milestone. */
  rentPaid: 25,
  /** Nothing below critical when the lights went out: looking after yourself. */
  heldTogether: 8,
  /** The need level `heldTogether` asks for. */
  heldTogetherAbove: 35,
} as const;

export const DAY_GRADES: readonly DayGradeBand[] = [
  {
    grade: 'S',
    atLeast: 90,
    line: 'A perfect day in a flat that does not do perfect.',
    lines: [
      'A perfect day in a flat that does not do perfect.',
      'Nothing broke. Nobody argued. Suspicious.',
      'The flat has never looked like this. Enjoy it.',
    ],
  },
  {
    grade: 'A',
    atLeast: 75,
    line: 'Strong day. Somebody even said thank you.',
    lines: [
      'Strong day. Somebody even said thank you.',
      'Good work. The bins went out on their own schedule.',
      'Clean flat, full fridge, nobody crying. A win.',
    ],
  },
  {
    grade: 'B',
    atLeast: 58,
    line: 'Fine. The flat is still standing and so are you.',
    lines: [
      'Fine. The flat is still standing and so are you.',
      'Not bad. The washing up is only a little behind.',
      'Solid day. One mug remains unexplained.',
    ],
  },
  {
    grade: 'C',
    atLeast: 40,
    line: 'Scraped through. The sink has opinions.',
    lines: [
      'Scraped through. The sink has opinions.',
      'Close one. The bin is starting to take up space.',
      'You got away with it. Again.',
    ],
  },
  {
    grade: 'D',
    atLeast: 0,
    line: 'Rough one. Tomorrow is a fresh pile of dishes.',
    lines: [
      'Rough one. Tomorrow is a fresh pile of dishes.',
      'Hard day. Even the plant looks disappointed.',
      'That went badly. The flat noticed.',
    ],
  },
];

/**
 * The numbers the send guard uses before coins leave a wallet.
 *
 * Tuning, so it lives here: a designer deciding that a fifth of the jar is
 * "most of it" should not have to open a file in `packages/sim`. The rules
 * that read these are in `packages/sim/src/economy/safety.ts`.
 *
 * `sendCapMinor` counts only coins **sent to other players** in one day, not
 * rent and not shopping, which is why it can be this low without ever
 * standing in the way of ordinary life.
 */
export const SEND_GUARD = {
  /** Sending more than this share of the balance asks twice. */
  mostOfItShare: 0.75,
  /** The most that may be sent to other players in one sim day. */
  sendCapMinor: coins(5_000),
  /** Above this, a send to a stranger is worth a second look. */
  strangerCareMinor: coins(50),
  /** Above this, an unexplained send asks for a note. */
  noteWantedMinor: coins(200),
} as const;

/** How many days before rent the nightly card starts mentioning it. */
export const RENT_WARNING_DAYS = 2;

/** What a shop pays for something second-hand, as a share of its price. */
export const RESALE_SHARE = 0.6;

/** The first level costs this much experience; each one after costs more. */
export const XP_BASE = 120;

/** One thing a roommate might ask the player to chip in for. */
export interface RoommateAsk {
  /** The note on the request, in the roommate's voice. Twelve words or fewer. */
  readonly note: string;
  readonly amountMinor: number;
}

/**
 * Roommates ask the player for money, each in their own way. The sim draws
 * one ask a day at most, from the house seed (`roommateAskToday` in
 * `packages/sim/src/economy/asks.ts`), so every machine agrees.
 *
 * - The Freeloader asks most, for the least defensible things.
 * - The Bill-Payer asks for exact shares of real bills, rarely.
 * - The Boss asks for "investments".
 * - The Boss Lady asks for the flat fund, and means it.
 */
export const ROOMMATE_ASKS = {
  /** No more open asks from roommates than this; the next waits. */
  openMax: 2,
  /** An ask nobody answered lapses after this many days. */
  lapseDays: 3,
  byRoommate: {
    freeloader: {
      chancePerDay: 0.35,
      thanks: ['Legend. I will pay you back. Spiritually.', 'You are my favourite. Today.'],
      huff: ['Wow. Okay. I will just starve then.', 'Noted. In my diary. In pen.'],
      asks: [
        { note: 'Snacks. Emergency snacks.', amountMinor: coins(12) },
        { note: 'Bus fare. Probably.', amountMinor: coins(8) },
        { note: 'Lent my charger to someone. Need a new one.', amountMinor: coins(20) },
        { note: 'Your half of the pizza I ate.', amountMinor: coins(15) },
      ],
    },
    billpayer: {
      chancePerDay: 0.12,
      thanks: ['Received. Logged. Thank you.', 'Square. I updated the spreadsheet.'],
      huff: ['I will add it to the tab. With interest.', 'The spreadsheet remembers.'],
      asks: [
        { note: 'Your share of the internet, to the coin.', amountMinor: coins(18) },
        { note: 'Washing-up liquid. Receipt on the fridge.', amountMinor: coins(4) },
      ],
    },
    boss: {
      chancePerDay: 0.15,
      thanks: ['Smart move. You will see returns.', 'Welcome to the team.'],
      huff: ['Your loss. Big loss. Huge.', 'Fine. Less for you later.'],
      asks: [
        { note: 'Investment opportunity. Do not ask questions.', amountMinor: coins(30) },
        { note: 'Team spirit fund. Team is me.', amountMinor: coins(10) },
      ],
    },
    bosslady: {
      chancePerDay: 0.1,
      thanks: ['Thank you. The flat thanks you too.', 'Good. Someone here is an adult.'],
      huff: ['I will remember this at the house meeting.', 'Fine. I will buy it. Again.'],
      asks: [
        { note: 'Flat fund. New mop. The old one knows things.', amountMinor: coins(10) },
        { note: 'Plant food. The plant deserves better.', amountMinor: coins(6) },
      ],
    },
  },
} as const satisfies {
  readonly openMax: number;
  readonly lapseDays: number;
  readonly byRoommate: Readonly<
    Record<
      string,
      {
        readonly chancePerDay: number;
        /** What they say back when you pay. */
        readonly thanks: readonly string[];
        /** What they say back when you turn them down. */
        readonly huff: readonly string[];
        readonly asks: readonly RoommateAsk[];
      }
    >
  >;
};

/**
 * The till's memory.
 *
 * Every purchase carries one intent id, and the receipt it earned is kept so
 * a second tap, a retry or a reload hands the same receipt back instead of
 * charging again. This is how many receipts a save remembers.
 */
export const TILL = {
  receiptsKept: 120,
  /** An intent id is this many letters, digits, dashes or underscores. */
  intentIdMin: 8,
  intentIdMax: 64,
} as const;
