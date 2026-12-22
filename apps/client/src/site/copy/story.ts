/**
 * Every word in the landing's own sections, in page order. The places, the
 * characters and the clips keep theirs in `sections.ts`.
 *
 * The rule is the same in both files: nothing here describes something the
 * game does not do. What is still being built says so, and nothing carries
 * a date it was not given.
 */

import type { Writer } from './day.ts';
import type { Status } from './sections.ts';

export const FLAT = {
  title: 'This is your flat. Sorry.',
  lede: 'Four raccoons, one fridge and a rota nobody follows.',
  hint: 'Tap anything that looks suspicious.',
  sceneLabel: 'Flat 3B seen from the window: a kitchen, a table and four flatmates',
  spotsLabel: 'Things in the flat',
  spots: [
    {
      id: 'fridge',
      name: 'The fridge',
      line: 'Your shelf is the one that is empty. Label your food. It will not help.',
    },
    {
      id: 'cooker',
      name: 'The cooker',
      line: 'Cook for one and four turn up. Nobody saw who left the pan.',
    },
    {
      id: 'table',
      name: 'The table',
      line: 'Where the bills are opened, read twice and blamed on somebody else.',
    },
    {
      id: 'door',
      name: 'The front door',
      line: 'On rent day, the landlord knocks. On rent day, nobody is home.',
    },
  ],
} as const;

/** The weekly rent on the flat. `story.test.ts` holds it to `ECONOMY`. */
export const RENT_COINS = 1200;

/** One rent jar, and nobody but the player reaching for it: how the game works. */
/** Eleven in the morning. The slogan, as something a thumb finds out for itself. */
export const SHOP_RUN = {
  title: 'He only went for eggs.',
  lede: 'He is walking home. You could hurry him.',
  him: 'Him',
  her: 'The Boss Lady',
  hold: 'Hold to hurry',
  again: 'Go again',
  walked: (time: string): string => `Walked. ${time}. All the eggs.`,
  nearly: (time: string): string => `Hurried a bit. ${time}. All the eggs, just.`,
  hurried: (time: string): string => `Hurried. ${time}. No eggs.`,
  motto: 'Slow is smooth. Smooth is fast.',
  /** For anybody who hears the page: what the picture shows. */
  scene:
    'The Freeloader carries a tall armful of shopping home along Market Row, from The Late Shelf to Number 14. The Boss Lady walks behind him.',
} as const;

export const TOGETHER = {
  /** On the jar. */
  jar: 'RENT',
  title: 'Rent is due. Who has it?',
  lede: '1200 coins, every seven days. Tap a flatmate to ask for their share.',
  friendsLabel: 'Ask a flatmate for the rent',
  friends: [
    {
      id: 'bosslady',
      name: 'The Boss Lady',
      excuse: '“I manage the rent. I do not pay the rent.”',
    },
    { id: 'freeloader', name: 'The Freeloader', excuse: '“I paid last week. In spirit.”' },
    { id: 'boss', name: 'The Boss', excuse: '“Send me an invoice. To my other address.”' },
    {
      id: 'nightowl',
      name: 'The Night Owl',
      excuse: '“It is six in the evening. I just woke up.”',
    },
  ],
  each: 'coins each',
  yours: 'coins, all yours',
  alone: 'So it is you. It is always you.',
  invite: 'Add a real friend',
  again: 'Ask them again',
} as const;

export interface RoadmapItem {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: Status;
}

export const COMING = {
  title: 'Lights on means it is in the game.',
  lede: 'No dates until they are real. Tap a window to look in.',
  pick: 'What is in the game and what is being built',
  key: 'What the windows mean',
  meaning: {
    available: 'Light on: play it today',
    building: 'Half lit: we are building it',
    planned: 'Dark: planned, not started',
  } satisfies Readonly<Record<Status, string>>,
  items: [
    {
      id: 'flat',
      title: 'Life in Flat 3B',
      body: 'Needs, chores, bills, rent day and four flatmates with schedules.',
      status: 'available',
    },
    {
      id: 'nightlife',
      title: 'The Lampside district',
      body: 'More nights out, a tram ride away. The Deep End club is open already.',
      status: 'building',
    },
    {
      id: 'weather',
      title: 'Weather in the city',
      body: 'Snow on every sill, and sleet when rain and snow fall together.',
      status: 'available',
    },
    {
      id: 'pets',
      title: 'Pets',
      body: 'A cat and a dog with their own habits, and opinions about the sofa.',
      status: 'building',
    },
    {
      id: 'seasons',
      title: 'Seasonal events',
      body: 'The city dressed for the time of year, with things to do only then.',
      status: 'planned',
    },
    {
      id: 'travel',
      title: 'Trains and flights',
      body: 'Check in, board and fly. Or take the train, in a seat that fits a raccoon.',
      status: 'available',
    },
    {
      id: 'actions',
      title: 'Real physical actions',
      body: 'Raccoons that actually pick things up, sit properly and carry the shopping.',
      status: 'building',
    },
    {
      id: 'cars',
      title: 'Cars with makers and plates',
      body: 'Buy one on Motor Row, find it in your garage and drive it.',
      status: 'available',
    },
    {
      id: 'mall',
      title: 'The mall',
      body: 'Three floors and escalators, beside the food court you can eat in today.',
      status: 'building',
    },
  ] satisfies readonly RoadmapItem[],
} as const;

/**
 * Coming back. After the first two, the days are the ones `DAILY_STREAK`
 * marks (`story.test.ts` holds them to it), and each page is a joke, not a
 * promise. The database function that counts real days and pays for them is
 * not live, and it pays a wallet play does not spend, so the page says
 * neither that a day is counted nor that one is paid.
 */
export const TOMORROW = {
  title: 'Come back tomorrow.',
  lede: 'The flat keeps your place. Nobody keeps your milk.',
  daysLabel: 'The days on the calendar',
  day: 'Day',
  tear: 'Tear off a page of the calendar',
  pages: [
    { day: 1, who: 'boss', line: 'You moved in. Nobody helped with the boxes.' },
    { day: 2, who: 'freeloader', line: 'You came back. They acted surprised.' },
    { day: 3, who: 'nightowl', line: 'Somebody made you tea. It was your tea.' },
    { day: 7, who: 'freeloader', line: 'A whole week. You have a side of the sofa.' },
    { day: 14, who: 'bosslady', line: 'They have started blaming you by name.' },
    {
      day: 30,
      who: 'boss',
      line: 'A month. The rota has your name on it. Only yours.',
    },
    { day: 60, who: 'nightowl', line: 'You know which stair creaks, and why.' },
    {
      day: 100,
      who: 'freeloader',
      line: 'A hundred days. It was your breakfast all along.',
    },
  ],
} as const;

export interface NewsItem {
  readonly id: 'upright' | 'sleet' | 'travel' | 'bosslady';
  /** Which floor of No. 14 it was said on; the newest is at the top. */
  readonly floor: string;
  readonly date: string;
  readonly dateTime: string;
  readonly title: string;
  readonly body: string;
  /** What was said about it, and which of the four in 3B said it. */
  readonly said: string;
  readonly by: Writer;
}

/** Real updates from the studio's own log (docs/DECISIONS.md), newest first. */
export const NEWS = {
  title: 'Said on the stairs',
  lede: 'Real news, one floor at a time. The lift is thinking about it.',
  /** Shown only on a story less than seven days old on the reader's own clock. */
  fresh: 'This week',
  post: 'Not for you',
  /** On the lift's own display. */
  lift: 'Thinking',
  items: [
    {
      id: 'upright',
      floor: '3',
      date: '21 December 2026',
      dateTime: '2026-12-21',
      title: 'Hold your phone however you like',
      body: 'The game now plays upright, the way a phone is held. Sideways still works.',
      said: 'I was holding it upside down.',
      by: 'freeloader',
    },
    {
      id: 'sleet',
      floor: '2',
      date: '16 December 2026',
      dateTime: '2026-12-16',
      title: 'Sleet comes to the city',
      body: 'Rain and snow now fall together, and the streets go wet and grey.',
      said: 'It is not rain. It is not snow. It is rude.',
      by: 'billpayer',
    },
    {
      id: 'travel',
      floor: '1',
      date: '16 December 2026',
      dateTime: '2026-12-16',
      title: 'Seats at raccoon knee height',
      body: 'Seats on trains and planes are now raccoon high. Both feet on the floor.',
      said: 'My feet touch the floor. Tell nobody I cried.',
      by: 'boss',
    },
    {
      id: 'bosslady',
      floor: 'G',
      date: '15 December 2026',
      dateTime: '2026-12-15',
      title: 'The Boss Lady moves in',
      body: 'Flat 3B gets a fourth flatmate, a clipboard and a whistle.',
      said: 'I have a whistle. You will hear about it.',
      by: 'bosslady',
    },
  ] satisfies readonly NewsItem[],
} as const;

export const EARLY = {
  title: 'Get your name on the bell.',
  lede: 'Leave an email. We write when new places open, and never more than that.',
  label: 'Email address',
  placeholder: 'you@example.com',
  join: 'Ring',
  sending: 'Sending',
  sent: 'Check your inbox. One tap on the link and you are on the list.',
  confirmed: 'You are on the list. See you in the city.',
  expired: 'That link has expired. Leave your email again for a fresh one.',
  bad: 'That email does not look right.',
  failed: 'Could not reach the list just now.',
  retry: 'Try again',
  privacy: 'We only use it for early access. Read the privacy policy.',
  hint: 'Your bell is the gold one.',
  bells: [
    {
      id: 'landlord',
      name: 'The Landlord',
      answer: 'The Landlord says the rent was due yesterday.',
    },
    { id: 'one', name: '1A', answer: '1A is pretending to be out. The telly is on.' },
    { id: 'flat', name: '3B', answer: '3B says the door is broken. It is not broken.' },
  ],
  yours: 'You, soon',
} as const;

export const FAQ_BLOCK = {
  title: 'Questions people ask at 3am',
  all: 'Read every answer',
  /** Behind one of the four doors, for whoever opens them all. */
  bowl: { on: 'friends', label: 'A bowl of cereal', says: 'I was only keeping it cold.' },
} as const;

export const FINAL = {
  title: 'Your turn.',
  lede: 'They ate it again. Come and do something about it.',
  /** On the box beside it, the second morning. */
  play: 'Play now',
  create: 'Create account',
  sceneLabel: 'The four flatmates in the snow outside, looking at you',
} as const;
