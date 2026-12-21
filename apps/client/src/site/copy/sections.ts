/**
 * The words for the places, the characters and the clips. The rest of the
 * landing keeps its words in `story.ts`.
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
