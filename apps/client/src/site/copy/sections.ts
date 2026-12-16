/**
 * Every word on the landing below the hero, one block per section, in page
 * order (docs/LANDING-BRIEF.md §5).
 *
 * The rule for this file is the founder's: nothing here describes something
 * the game does not do. A place or feature that is still being built says
 * so in its status, and nothing carries a date it was not given. Statuses:
 *
 *   - `available`: in the game today;
 *   - `building`: built in the game's code and being finished, not yet
 *     somewhere a player can go;
 *   - `planned`: decided and written down, not started.
 */

export type Status = 'available' | 'building' | 'planned';

export const STATUS_LABEL: Readonly<Record<Status, string>> = {
  available: 'Available',
  building: 'In development',
  planned: 'Planned',
};

export const TICKER = {
  label: 'Things overheard in the flat',
  lines: [
    'Rent is coming. It always was.',
    'Somebody finished it and nobody did.',
    'Three ideas for rent. Two are legal.',
    'One jar. Nobody remembers buying it.',
    'Rent paid. The landlord looks almost disappointed.',
    'The fridge is a cold, empty room.',
    'Window shopping is still shopping. Technically.',
    'Payday exists. Somewhere ahead. Allegedly.',
  ],
} as const;

export const GAME = {
  number: '01',
  kicker: 'The game',
  title: 'Four raccoons. One flat. One rent.',
  lede: 'ROOMATE is a 3D life sim in your browser. You move into Flat 3B, above the shops on Market Row, with raccoons who have their own plans for the fridge.',
  chapters: [
    {
      id: 'what',
      label: 'What it is',
      title: 'A life, shared badly.',
      body: 'Eat, sleep, work a shift, pay the bills, argue about the dishes. Then step out into a city that is already busy.',
    },
    {
      id: 'mission',
      label: 'Why we make it',
      title: 'Everyday life, but funnier.',
      body: 'We want the ordinary day to turn into a story: a friendship, a feud, a missing yoghurt, a night out that went too far.',
    },
    {
      id: 'vision',
      label: 'Where it is going',
      title: 'A world worth coming back to.',
      body: 'A living city people want to explore, return to and share, growing one street, one flat and one raccoon at a time.',
    },
  ],
  motto: 'Slow is smooth. Smooth is fast.',
  mottoBody:
    'Plan ahead, pay the rent early, label your food. Living with these raccoons is never smooth anyway.',
} as const;

export interface District {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly status: Status;
  readonly image: string;
  readonly alt: string;
  readonly things: readonly string[];
}

export const WORLD = {
  number: '02',
  kicker: 'The world',
  title: 'Step outside. The city is already up.',
  lede: 'Pick a place. The ones marked available are in the game today; the rest are being built.',
  pick: 'Places in the city',
  explore: 'Play here',
  allPlaces: 'All places',
  building: 'Being built now. Not playable yet.',
  districts: [
    {
      id: 'flat',
      name: 'Flat 3B',
      line: 'Home, technically. A kitchen that works and a rota nobody follows.',
      status: 'available',
      image: '/media/world/flat.webp',
      alt: 'The kitchen of Flat 3B with two raccoons by the fridge',
      things: ['Cook and eat', 'Sleep, shower, queue', 'Chores and bills', 'Argue, make up'],
    },
    {
      id: 'market-row',
      name: 'Market Row',
      line: 'Shops below, flats above, stalls at the end.',
      status: 'available',
      image: '/media/world/market-row.webp',
      alt: 'The corner of Market Row in the snow, raccoons outside the shops',
      things: [
        'The market hall',
        'Grocer and corner shop',
        'Clothes and hardware stalls',
        'The Overnight hotel',
      ],
    },
    {
      id: 'airport',
      name: 'Riverside International',
      line: 'Check in, drop the bag, sit at the gate, fly.',
      status: 'available',
      image: '/media/world/airport.webp',
      alt: 'Raccoons at airport security with their boarding passes',
      things: ['Check-in desks', 'Security', 'The gate and the flight', 'Departures board'],
    },
    {
      id: 'lampside',
      name: 'Lampside',
      line: 'Bright signs, a late lane and a club in the old baths.',
      status: 'building',
      image: '/media/world/lampside.webp',
      alt: 'Late Lane at night with lit signs and string lights',
      things: ['Bars and a club', 'A queue at the door', 'Tickets and late food'],
    },
    {
      id: 'mall',
      name: 'The mall',
      line: 'Escalators, a food court and every shop you need for a new look.',
      status: 'building',
      image: '/media/world/mall.webp',
      alt: 'The mall atrium with trees, escalators and shoppers',
      things: ['Shops on three floors', 'Food court', 'Escalators and lifts'],
    },
    {
      id: 'saltmere',
      name: 'Saltmere',
      line: 'Docks, ferries and cheaper rent along the coast.',
      status: 'building',
      image: '/media/world/saltmere.webp',
      alt: 'A coastal station with a train and the sea beyond',
      things: ['The coast line by train', 'Beach and promenade', 'Ferries'],
    },
    {
      id: 'lake',
      name: 'The lake resort',
      line: 'Loungers, a pool and a sunburn waiting to happen.',
      status: 'building',
      image: '/media/world/lake.webp',
      alt: 'A raccoon by the resort pool with loungers and umbrellas',
      things: ['Pool and loungers', 'Lakeside walks'],
    },
    {
      id: 'park',
      name: 'Podium Park',
      line: 'Lawns, steps and half the city out jogging.',
      status: 'building',
      image: '/media/world/park.webp',
      alt: 'A busy park with raccoons on the lawns and steps',
      things: ['Lawns and steps', 'A crowd on a sunny day'],
    },
    {
      id: 'station',
      name: 'Station Quarter',
      line: 'Platforms, trains and somebody always running for one.',
      status: 'building',
      image: '/media/world/station.webp',
      alt: 'A raccoon on a station platform beside a train',
      things: ['Platforms and trains', 'The ticket hall'],
    },
    {
      id: 'palm-corner',
      name: 'Palm Corner',
      line: 'Palms, cafés and the sky going pink.',
      status: 'building',
      image: '/media/world/palm-corner.webp',
      alt: 'A street corner at dusk with palm trees and lit cafés',
      things: ['Cafés on the corner', 'Dusk light'],
    },
  ] satisfies readonly District[],
} as const;

export interface TraitDef {
  readonly id: 'tidiness' | 'temper' | 'appetite' | 'work' | 'fun';
  readonly label: string;
}

export const CHARACTERS = {
  number: '03',
  kicker: 'The characters',
  title: 'Everyone in this flat is a character.',
  lede: 'The raccoons you live with, and the city full of others. Pick one.',
  pick: 'Pick a raccoon',
  playable: 'Playable',
  inCity: 'Met in the city',
  flatmate: 'Flatmate in 3B',
  says: 'First thing they say',
  traits: 'How they live',
  traitsNote: 'Read from the game’s own tuning for this raccoon.',
  personality: 'Personality',
  all: 'Meet every raccoon',
  moveIn: 'Move in as',
  yours: 'Your raccoon',
  yoursNote: 'Make an account and they move in with you.',
  traitLabels: [
    { id: 'tidiness', label: 'Tidiness' },
    { id: 'temper', label: 'Temper' },
    { id: 'appetite', label: 'Appetite' },
    { id: 'work', label: 'Work' },
    { id: 'fun', label: 'Fun' },
  ] satisfies readonly TraitDef[],
} as const;

export interface Clip {
  readonly id: string;
  readonly title: string;
  readonly line: string;
  readonly tag: string;
}

export const GAMEPLAY = {
  number: '04',
  kicker: 'Gameplay',
  title: 'Short clips, straight from the game.',
  lede: 'No trailer cuts. These are the game running, captured as it plays.',
  play: 'Play clip',
  pause: 'Pause clip',
  full: 'Watch full screen',
  close: 'Close',
  clips: [
    {
      id: 'fridge',
      title: 'The fridge raid',
      line: 'Food poisoning does not respect office hours.',
      tag: 'Flat life',
    },
    {
      id: 'argue',
      title: 'A small disagreement',
      line: 'Somebody ate somebody’s food. Again.',
      tag: 'Roommates',
    },
    {
      id: 'snow',
      title: 'Snow on Market Row',
      line: 'Winter in the city, and nobody is dressed for it.',
      tag: 'The city',
    },
    {
      id: 'table',
      title: 'House meeting',
      line: 'Chores are on the agenda. Nobody is on the agenda.',
      tag: 'Flat life',
    },
    { id: 'corner', title: 'The corner shop', line: 'Mostly your cereal.', tag: 'The city' },
    {
      id: 'cast',
      title: 'Meet the flat',
      line: 'Four raccoons, four opinions about the rent.',
      tag: 'Characters',
    },
    {
      id: 'aerial',
      title: 'Over the Row',
      line: 'The whole street, the traffic and the weather.',
      tag: 'The city',
    },
  ] satisfies readonly Clip[],
} as const;

export const PILLARS = {
  number: '05',
  kicker: 'What you do',
  title: 'Six ways to spend a day.',
  items: [
    {
      id: 'live',
      title: 'Live together',
      body: 'A real flat with furniture, chores, bills and a rota nobody follows.',
      status: 'available',
    },
    {
      id: 'explore',
      title: 'Explore freely',
      body: 'Streets, shops, a market hall, a hotel and an airport with real flights.',
      status: 'available',
    },
    {
      id: 'build',
      title: 'Build your life',
      body: 'Work shifts, earn coins, pay the rent and decide what is worth buying.',
      status: 'available',
    },
    {
      id: 'express',
      title: 'Express yourself',
      body: 'Get dealt your raccoon, dress it, buy a new look on Market Row.',
      status: 'available',
    },
    {
      id: 'connect',
      title: 'Connect with others',
      body: 'Share a household with friends, chat, send coins, split the bills.',
      status: 'available',
    },
    {
      id: 'unexpected',
      title: 'Expect the unexpected',
      body: 'Pranks, grudges and roommates who remember exactly what you did.',
      status: 'available',
    },
  ] satisfies readonly { id: string; title: string; body: string; status: Status }[],
} as const;

export interface RoadmapItem {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly status: Status;
}

export const COMING = {
  number: '06',
  kicker: 'What’s coming',
  title: 'The city keeps growing.',
  lede: 'What is in the game, what is being built and what is next. No dates until they are real.',
  filterLabel: 'Show',
  all: 'Everything',
  items: [
    {
      id: 'flat',
      title: 'Life in Flat 3B',
      body: 'Needs, chores, bills, rent day and four flatmates with schedules.',
      status: 'available',
    },
    {
      id: 'travel',
      title: 'Trains and flights',
      body: 'Check in, board and fly; ride the train with a seat that fits a raccoon.',
      status: 'available',
    },
    {
      id: 'cars',
      title: 'Cars with makers and plates',
      body: 'A showroom on Motor Row, keys, and a car that drives the city.',
      status: 'available',
    },
    {
      id: 'weather',
      title: 'Weather in the city',
      body: 'Snow on every sill, and sleet when rain and snow fall together.',
      status: 'available',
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
      id: 'seasons',
      title: 'Seasonal events',
      body: 'The city dressed for the time of year, with things to do that only happen then.',
      status: 'planned',
    },
  ] satisfies readonly RoadmapItem[],
} as const;

export interface NewsItem {
  readonly id: string;
  readonly date: string;
  readonly dateTime: string;
  readonly tag: string;
  readonly title: string;
  readonly body: string;
  readonly image: string;
}

/** Real updates from the studio's own log (docs/DECISIONS.md), newest first. */
export const NEWS = {
  number: '07',
  kicker: 'News',
  title: 'From the studio.',
  lede: 'Development notes, straight from the work.',
  items: [
    {
      id: 'sleet',
      date: '16 December 2026',
      dateTime: '2026-12-16',
      tag: 'The city',
      title: 'Sleet comes to the city',
      body: 'Rain and snow now fall together, the streets go wet and grey, and nobody owns the right coat.',
      image: '/media/clips/snow.webp',
    },
    {
      id: 'travel',
      date: '16 December 2026',
      dateTime: '2026-12-16',
      tag: 'Travel',
      title: 'Seats at raccoon knee height',
      body: 'Trains and planes now seat every raccoon at its own size, from the check-in desk to the window seat.',
      image: '/media/world/airport.webp',
    },
    {
      id: 'crowd',
      date: '16 December 2026',
      dateTime: '2026-12-16',
      tag: 'The city',
      title: 'The busy city',
      body: 'The crowd on the street is now our own raccoon cast, and every car wears a maker’s badge and a plate.',
      image: '/media/clips/aerial.webp',
    },
    {
      id: 'bosslady',
      date: '15 December 2026',
      dateTime: '2026-12-15',
      tag: 'Characters',
      title: 'The Boss Lady moves in',
      body: 'Flat 3B gets a fourth flatmate, a clipboard and a whistle. The Boss is staying too.',
      image: '/media/clips/table.webp',
    },
  ] satisfies readonly NewsItem[],
} as const;

export const FAQ_BLOCK = {
  number: '08',
  kicker: 'Questions',
  title: 'Asked, answered.',
  all: 'Read every answer',
} as const;

export const COMMUNITY = {
  number: '09',
  kicker: 'Together',
  title: 'Better with real roommates.',
  lede: 'Bring your friends into the flat. Everyone sees the same mess.',
  points: [
    {
      id: 'household',
      title: 'One household',
      body: 'Invite friends to share your flat, your fridge and your bills.',
    },
    {
      id: 'friends',
      title: 'Friends and chat',
      body: 'Add friends, talk in the flat, send coins.',
    },
    {
      id: 'saves',
      title: 'Your flat, saved',
      body: 'Sign in and the flat follows you to any device.',
    },
  ],
  rules: 'Read the community rules',
  invite: 'Make an account to invite friends',
} as const;

export const FINAL = {
  kicker: 'Your room is ready',
  title: 'Move in tonight.',
  lede: 'Free in your browser, on a phone held sideways, a tablet or a computer.',
  play: 'Play now',
  create: 'Create account',
  guide: 'Read how to play',
} as const;

export const EARLY = {
  number: '10',
  kicker: 'Early access',
  title: 'Get in before the city fills up.',
  lede: 'Leave an email. We write when new places and features open, and never more than that.',
  label: 'Email address',
  placeholder: 'you@example.com',
  join: 'Get early access',
  sending: 'Sending',
  sent: 'Check your inbox. One tap on the link and you are on the list.',
  confirmed: 'You are on the list. See you in the city.',
  expired: 'That link has expired. Leave your email again for a fresh one.',
  bad: 'That email does not look right.',
  failed: 'Could not reach the list just now.',
  retry: 'Try again',
  privacy: 'We only use it for early access. Read the privacy policy.',
} as const;
