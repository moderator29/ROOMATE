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
  title: 'Flat 3B. Mind the dishes.',
  lede: 'Home, technically. Four raccoons, one fridge and a rota nobody follows.',
  hint: 'Tap anything that looks suspicious.',
  sceneLabel: 'Flat 3B at night, seen from the window, with the flatmates at home',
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

export interface DayMoment {
  readonly id: string;
  /** Minutes after midnight, for the clock's hands. */
  readonly at: number;
  readonly time: string;
  readonly title: string;
  readonly line: string;
}

export const DAY = {
  title: 'One day in 3B',
  lede: 'Drag the clock, or just keep scrolling.',
  dial: 'Time of day in the flat',
  sceneLabel: 'The flat at',
  moments: [
    {
      id: 'morning',
      at: 7 * 60,
      time: '07:00',
      title: 'The bathroom queue',
      line: 'Four raccoons, one shower. Being first is a personality.',
    },
    {
      id: 'midday',
      at: 13 * 60,
      time: '13:00',
      title: 'Somebody has to work',
      line: 'Take a shift and earn the rent. The Freeloader wishes you luck.',
    },
    {
      id: 'evening',
      at: 18 * 60 + 30,
      time: '18:30',
      title: 'Dinner, allegedly',
      line: 'You bought it and you cooked it. You will be eating a quarter of it.',
    },
    {
      id: 'night',
      at: 22 * 60,
      time: '22:00',
      title: 'House meeting',
      line: 'Chores are on the agenda. So is what happened to the yoghurt.',
    },
    {
      id: 'late',
      at: 27 * 60,
      time: '03:00',
      title: 'One window still on',
      line: 'Everyone is asleep. The fridge light says otherwise.',
    },
  ] satisfies readonly DayMoment[],
} as const;

/** The weekly rent on the flat. `story.test.ts` holds it to `ECONOMY`. */
export const RENT_COINS = 1200;

export const TOGETHER = {
  title: 'Bring real roommates. Split a real bill.',
  lede: 'Invite friends into your flat. Same kitchen, same mess, same rent day.',
  bill: 'Flat 3B, weekly rent',
  rent: 'Rent',
  people: 'Split between',
  each: 'Each of you owes',
  coins: 'coins',
  fewer: 'One roommate fewer',
  more: 'One roommate more',
  verdicts: [
    'Just you. Peaceful. Expensive.',
    'Two of you. One of you will do the dishes.',
    'Three of you. That is a majority vote waiting to happen.',
    'A full flat. Cheapest rent, longest bathroom queue.',
  ],
  points: [
    { id: 'household', text: 'Share one household: the flat, the fridge and the bills.' },
    { id: 'friends', text: 'Add friends, chat in the flat and send each other coins.' },
    { id: 'saves', text: 'Sign in and the flat follows you to any device.' },
  ],
  invite: 'Make an account to invite friends',
  rules: 'Read the house rules',
} as const;

export interface RoadmapItem {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: Status;
}

export const COMING = {
  title: 'Lights on means it is in the game.',
  lede: 'Our building site, honestly drawn. No dates until they are real.',
  pick: 'What is in the game and what is being built',
  key: 'What the windows mean',
  meaning: {
    available: 'Light on: play it today',
    building: 'Half lit: we are building it',
    planned: 'Dark: planned, not started',
  } satisfies Readonly<Record<Status, string>>,
  items: [
    {
      id: 'seasons',
      title: 'Seasonal events',
      body: 'The city dressed for the time of year, with things to do that only happen then.',
      status: 'planned',
    },
    {
      id: 'nightlife',
      title: 'Lampside after dark',
      body: 'Bars, a club in the old baths, a queue at the door and tickets.',
      status: 'building',
    },
    {
      id: 'districts',
      title: 'New districts',
      body: 'The coast at Saltmere, a lake resort, a park and a station quarter.',
      status: 'building',
    },
    {
      id: 'mall',
      title: 'The mall',
      body: 'Three floors of shops, escalators and a food court.',
      status: 'building',
    },
    {
      id: 'pets',
      title: 'Pets',
      body: 'A cat and a dog with their own habits, and opinions about the sofa.',
      status: 'building',
    },
    {
      id: 'actions',
      title: 'Real physical actions',
      body: 'Raccoons that actually pick things up, sit properly and carry the shopping.',
      status: 'building',
    },
    {
      id: 'weather',
      title: 'Weather in the city',
      body: 'Snow on every sill, and sleet when rain and snow fall together.',
      status: 'available',
    },
    {
      id: 'cars',
      title: 'Cars with makers and plates',
      body: 'A showroom on Motor Row, keys, and a car that drives the city.',
      status: 'available',
    },
    {
      id: 'travel',
      title: 'Trains and flights',
      body: 'Check in, board and fly. Or take the train, in a seat that fits a raccoon.',
      status: 'available',
    },
    {
      id: 'flat',
      title: 'Life in Flat 3B',
      body: 'Needs, chores, bills, rent day and four flatmates with schedules.',
      status: 'available',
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
  title: 'News from the building',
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
  title: 'Get your name on the bell',
  lede: 'Leave an email. We write when new places open, and never more than that.',
  label: 'Email address',
  placeholder: 'you@example.com',
  join: 'Put me on the list',
  sending: 'Sending',
  sent: 'Check your inbox. One tap on the link and you are on the list.',
  confirmed: 'You are on the list. See you in the city.',
  expired: 'That link has expired. Leave your email again for a fresh one.',
  bad: 'That email does not look right.',
  failed: 'Could not reach the list just now.',
  retry: 'Try again',
  privacy: 'We only use it for early access. Read the privacy policy.',
  bells: ['The landlord. Do not ring.', '1A', '2A', '3B. Ring twice. Then text.'],
  yours: 'You, soon',
} as const;

export const FAQ_BLOCK = {
  title: 'Before you sign the lease',
  all: 'Read every answer',
} as const;

export const FINAL = {
  title: 'Your room is ready. Sort of.',
  lede: 'Free in your browser, on a phone, a tablet or a computer.',
  play: 'Play now',
  create: 'Create account',
  guide: 'Read how to play',
} as const;
