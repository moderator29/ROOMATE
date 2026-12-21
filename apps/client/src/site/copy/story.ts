/**
 * Every word in the landing's own sections, in page order. The places, the
 * characters and the clips keep theirs in `sections.ts`.
 *
 * The rule is the same in both files: nothing here describes something the
 * game does not do. What is still being built says so, and nothing carries
 * a date it was not given.
 */

import type { Status } from './sections.ts';

export const FLAT = {
  title: 'This is your flat. Sorry.',
  lede: 'Four raccoons, one fridge and a rota nobody follows.',
  hint: 'Tap anything that looks suspicious.',
  sceneLabel: 'Flat 3B seen from the window: a kitchen, a sofa and the flatmates',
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
      id: 'sofa',
      name: 'The sofa',
      line: 'Seats three. Somebody has been asleep on it since Tuesday.',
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

export const TOGETHER = {
  title: 'Rent is due. Who has it?',
  lede: 'Bring real friends into the flat and split a 1200 coin week. Tap one to send them home.',
  friendsLabel: 'Who is home on rent day',
  friends: [
    { id: 'bosslady', name: 'The Boss Lady' },
    { id: 'freeloader', name: 'The Freeloader' },
    { id: 'boss', name: 'The Boss' },
    { id: 'nightowl', name: 'The Night Owl' },
  ],
  each: 'coins each',
  nobody: 'coins, and nobody home',
  /** By how many are home, none first. */
  verdicts: [
    'Nobody home. The landlord knocks anyway.',
    'Just you. Peaceful. Expensive.',
    'Two of you. One does the dishes. Not that one.',
    'Three of you. Every argument has a winner.',
    'A full flat. Cheapest rent, longest bathroom queue.',
  ],
  invite: 'Make an account to invite friends',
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
      body: 'The city dressed for the time of year, with things to do that only happen then.',
      status: 'planned',
    },
    {
      id: 'districts',
      title: 'New districts',
      body: 'The rest of Saltmere, a lake resort and a park. The beach is open already.',
      status: 'building',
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
      body: 'A showroom on Motor Row, keys, and a car that drives the city.',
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

export interface NewsItem {
  readonly id: string;
  readonly date: string;
  readonly dateTime: string;
  readonly title: string;
  readonly body: string;
  readonly image: string;
}

/** Real updates from the studio's own log (docs/DECISIONS.md), newest first. */
export const NEWS = {
  title: 'Said on the stairs',
  items: [
    {
      id: 'upright',
      date: '21 December 2026',
      dateTime: '2026-12-21',
      title: 'Hold your phone however you like',
      body: 'The game now plays upright. Turn the phone sideways if you want more city.',
      image: '/media/world/flat.webp',
    },
    {
      id: 'sleet',
      date: '16 December 2026',
      dateTime: '2026-12-16',
      title: 'Sleet comes to the city',
      body: 'Rain and snow now fall together, the streets go wet and grey, and nobody owns the right coat.',
      image: '/media/clips/snow.webp',
    },
    {
      id: 'travel',
      date: '16 December 2026',
      dateTime: '2026-12-16',
      title: 'Seats at raccoon knee height',
      body: 'Trains and planes now seat every raccoon at its own size, from the check-in desk to the window seat.',
      image: '/media/world/airport.webp',
    },
    {
      id: 'bosslady',
      date: '15 December 2026',
      dateTime: '2026-12-15',
      title: 'The Boss Lady moves in',
      body: 'Flat 3B gets a fourth flatmate, a clipboard and a whistle. The Boss is staying too.',
      image: '/media/clips/table.webp',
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
} as const;

export const FINAL = {
  title: 'New day. Your turn.',
  lede: 'Free in your browser. Phone, tablet or computer.',
  play: 'Play now',
  create: 'Create account',
  sceneLabel: 'Four raccoons on the step of No. 14, looking at you',
} as const;
