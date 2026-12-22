/**
 * Ten in the morning: the rota on the fridge. How a day in the flat is meant
 * to go, hour by hour, and how it goes.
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

export interface DayHour {
  readonly id: string;
  /** As a clock reads it. */
  readonly at: string;
  readonly title: string;
  readonly plan: string;
  /** One real figure of the game's, and what it counts. */
  readonly figure: number;
  readonly unit: string;
  readonly really: string;
}

const F = DAY_FACTS;

export const DAY = {
  title: 'A day, in theory.',
  lede: 'This is the rota on the fridge. Nobody has read the rota.',
  lengthUnit: 'minutes is one whole day in the flat',
  rotaLabel: 'A day in the flat, hour by hour',
  really: 'In practice',
  hours: [
    {
      id: 'wake',
      at: '07:00',
      title: 'Wake up.',
      plan: 'Keep five needs up: food, sleep, a wash, company and your sanity.',
      figure: F.needs,
      unit: 'needs, all of them yours',
      really: 'The shower is taken. It has been taken since six.',
    },
    {
      id: 'chore',
      at: '09:00',
      title: 'Do a chore.',
      plan: `Dishes, bins, surfaces, laundry. Each pays the rent jar ${String(F.choreLow)} to ${String(F.choreHigh)} coins.`,
      figure: F.chores,
      unit: 'chores, every day',
      really: 'The washing up has grown a face. It is not your washing up.',
    },
    {
      id: 'work',
      at: '11:00',
      title: 'Earn something.',
      plan: 'Paid jobs at the laptop. After the second one the clients go quiet.',
      figure: F.gigs,
      unit: 'paid jobs a day',
      really: 'Somebody is using the laptop to watch a film.',
    },
    {
      id: 'out',
      at: '14:00',
      title: 'Go out.',
      plan: 'Shops, a food court, a tram and an airport. All of it wants your coins.',
      figure: F.pocket,
      unit: 'coins in your pocket on day one',
      really: 'You went for milk. You came home with a lamp.',
    },
    {
      id: 'rent',
      at: '18:00',
      title: 'Count the jar.',
      plan: `Rent is ${String(F.rent)} coins every ${String(F.rentEveryDays)} days. Late costs ${String(F.lateFee)} more.`,
      figure: F.jar,
      unit: 'coins in the jar on day one',
      really: 'Everybody has just remembered an errand.',
    },
    {
      id: 'sleep',
      at: '23:00',
      title: 'Go to bed.',
      plan: 'Asleep, the clock runs faster and the morning comes quickly.',
      figure: F.sleepSpeed,
      unit: 'times faster while you sleep',
      really: 'Somebody starts cooking at three.',
    },
  ] as readonly DayHour[],
} as const;
