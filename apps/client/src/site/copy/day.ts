/**
 * Ten in the morning: the rota on the fridge. How a day in the flat is meant
 * to go, hour by hour, and the note a flatmate has stuck over each one.
 *
 * Every figure here is the game's own. The site keeps its copy apart from
 * the game's tables so the landing paints without them; `day.test.ts` holds
 * each number in `DAY_FACTS` to the table it comes from.
 */

export const DAY_FACTS = {
  /** Real minutes one whole day in the flat takes. */
  dayMinutes: 36,
  needs: 5,
  chores: 4,
  /** What the cheapest and the dearest chore pay the rent jar, in coins. */
  choreLow: 15,
  choreHigh: 30,
  /** Paid jobs at the laptop before the clients go quiet. */
  gigs: 2,
  /** In a new player's pocket, in coins. */
  pocket: 320,
  /** In the flat's rent jar on day one, in coins. */
  jar: 250,
  rent: 1200,
  rentEveryDays: 7,
  lateFee: 180,
  /** How many times faster the clock runs while you sleep. */
  sleepSpeed: 12,
} as const;

/** Who writes on the fridge: the four the game houses in 3B. */
export const WRITERS = {
  boss: 'The Boss',
  billpayer: 'The Bill-Payer',
  freeloader: 'The Freeloader',
  bosslady: 'The Boss Lady',
} as const;

export type Writer = keyof typeof WRITERS;

export interface DayHour {
  readonly id: string;
  /** As a clock reads it. */
  readonly at: string;
  readonly title: string;
  readonly plan: string;
  /** One real figure of the game's, and what it counts. */
  readonly figure: number;
  readonly unit: string;
  /** What is stuck over the plan, and by whom. */
  readonly note: string;
  readonly by: Writer;
}

const F = DAY_FACTS;

export const DAY = {
  title: 'A day, in theory.',
  lede: 'This is the rota on the fridge. Nobody has read the rota.',
  lengthUnit: 'minutes is one whole day in the flat',
  /** On the box on top of the fridge. It was breakfast. */
  cereal: 'Was cereal',
  sheet: 'The rota',
  rules: 'Everybody. Every day. No swaps.',
  rotaLabel: 'The rota: a day in the flat, hour by hour',
  /** Read out before a note, which sighted readers see stuck over the plan. */
  noteFrom: (name: string): string => `Note from ${name}:`,
  hours: [
    {
      id: 'wake',
      at: '07:00',
      title: 'Wake up.',
      plan: 'Keep five needs up: food, sleep, a wash, company and your sanity.',
      figure: F.needs,
      unit: 'needs, all of them yours',
      note: 'I am in the shower. I have been since six.',
      by: 'boss',
    },
    {
      id: 'chore',
      at: '09:00',
      title: 'Do a chore.',
      plan: `Dishes, bins, surfaces, laundry. Each pays the rent jar ${String(F.choreLow)} to ${String(F.choreHigh)} coins.`,
      figure: F.chores,
      unit: 'chores, every day',
      note: 'The washing up has a face now. I named it.',
      by: 'freeloader',
    },
    {
      id: 'work',
      at: '11:00',
      title: 'Earn money.',
      plan: 'Paid jobs at the laptop, for the jar. After two, the clients go quiet.',
      figure: F.gigs,
      unit: 'paid jobs a day',
      note: 'Using the laptop. It is a film about work.',
      by: 'boss',
    },
    {
      id: 'out',
      at: '14:00',
      title: 'Go out.',
      plan: 'Shops, a food court, a tram and an airport. All of it wants your coins.',
      figure: F.pocket,
      unit: 'coins in your pocket on day one',
      note: 'We sent you for milk. This is a lamp.',
      by: 'billpayer',
    },
    {
      id: 'rent',
      at: '18:00',
      title: 'Count the jar.',
      plan: `Rent is ${String(F.rent)} coins every ${String(F.rentEveryDays)} days. Late costs ${String(F.lateFee)} more.`,
      figure: F.jar,
      unit: 'coins in the jar on day one',
      note: 'Remembered an errand. Back after the rent.',
      by: 'freeloader',
    },
    {
      id: 'sleep',
      at: '23:00',
      title: 'Go to bed.',
      plan: 'Asleep, the clock runs faster and the morning comes quickly.',
      figure: F.sleepSpeed,
      unit: 'times faster while you sleep',
      note: 'Cooking at three. Stay in bed. Bring a plate.',
      by: 'freeloader',
    },
  ] as readonly DayHour[],
} as const;

/**
 * The bottom door of the same fridge. Staring into it is a real thing to do
 * in the flat (`fridge-open` in `INTERACTIONS`), and so is what happens next
 * (`fridge-raid`); `day.test.ts` holds the page to both.
 */
export const FRIDGE = {
  warning: 'Do not open.',
  warningBy: 'bosslady',
  /** Spelt in loose magnets on the door, by whoever sent you out at 14:00. */
  magnets: 'NO MILK',
  /** The shopping list beside it, on a fridge with room for one. */
  list: ['Milk', 'Milk', 'Not a lamp'],
  open: 'Open the fridge',
  close: 'Close the fridge',
  insideLabel: 'Inside the fridge',
  tub: 'Mine',
  stolenTub: 'Mine now',
  yours: 'Yours',
  you: 'You',
  excuse: 'It was like this when I got here.',
  excuseBy: 'freeloader',
  inside: {
    milk: 'Empty',
    oldMilk: 'Also empty',
    jar: 'Not jam',
    jarToo: 'Still not',
    swan: 'Art',
    cake: 'Whose?',
    pizza: 'Do not count these',
    /** The missing remote (`docs/founder/COMEDY-LIBRARY.md`, 118). */
    drawer: 'Salad only',
    drawerToo: 'Evidence',
  },
  inGame: 'You can do this in the game. Same result.',
} as const;
