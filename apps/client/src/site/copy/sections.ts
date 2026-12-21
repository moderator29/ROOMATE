/**
 * The words of the landing's three picture sections: the cast, the city and
 * the clips. The rest of the landing keeps its own in `story.ts`.
 *
 * The rule in both files is the founder's: nothing here describes something
 * the game does not do. A place or feature that is still being built says
 * so in its status, and nothing carries a date it was not given. Statuses:
 *
 *   - `available`: in the game today;
 *   - `building`: built in the game's code and being finished, not yet
 *     somewhere a player can go;
 *   - `planned`: decided and written down, not started.
 */

import type { StillId } from '../media/Still.tsx';

export type Status = 'available' | 'building' | 'planned';

export const STATUS_LABEL: Readonly<Record<Status, string>> = {
  available: 'Playable now',
  building: 'In the works',
  planned: 'Planned',
};

export interface Place {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly status: Status;
  /** The plot of the map its pin stands on (`world/mapPlan.ts`). */
  readonly plot: string;
  readonly picture: StillId;
  readonly tall?: StillId;
  readonly alt: string;
  readonly things: readonly string[];
}

export const WORLD = {
  title: 'Go outside. It gets bigger.',
  lede: 'It snowed. Colour means you can walk in today. White means we are still digging.',
  mapLabel: 'Map of the city. Drag to look around, or press a place.',
  key: 'Not to scale. Neither is the rent.',
  pick: 'Places in the city',
  explore: 'Go there',
  previous: 'Previous place',
  next: 'Next place',
  building: 'Still being built. You can look, not touch.',
  places: [
    {
      id: 'market-row',
      name: 'Market Row',
      line: 'Your street. Shops below, flats above, somebody shouting in between.',
      status: 'available',
      plot: 'market-row',
      picture: 'market-row',
      tall: 'market-row-tall',
      alt: 'Market Row on a snowy morning, raccoons outside the shops',
      things: ['The market hall, a grocer and a corner shop', 'Clothes, tools and sofas'],
    },
    {
      id: 'flat',
      name: 'Flat 3B',
      line: 'Home. Third floor, slow lift, loud neighbours. You are the neighbours.',
      status: 'available',
      plot: 'home',
      picture: 'flat',
      tall: 'flat-tall',
      alt: 'The kitchen and living room of Flat 3B with the flatmates in it',
      things: ['Cook, sleep, queue for the shower', 'Chores, bills and rent day'],
    },
    {
      id: 'fairlight-square',
      name: 'Fairlight Square',
      line: 'A bandstand, a bar that never shuts and a club in a drained pool.',
      status: 'available',
      plot: 'fairlight-square',
      picture: 'club',
      tall: 'club-tall',
      alt: 'Raccoons dancing in the drained pool of The Deep End',
      things: ['Dance at The Deep End', 'Stay too late at The Long Night'],
    },
    {
      id: 'glasswharf',
      name: 'Glasswharf',
      line: 'Lit fronts, a food court and two showrooms you cannot afford yet.',
      status: 'available',
      plot: 'glasswharf',
      picture: 'glasswharf',
      tall: 'glasswharf-tall',
      alt: 'The plaza at Glasswharf with its lit shopfronts',
      things: ['Eight counters at Forkyard', 'Cars and bikes on Motor Row'],
    },
    {
      id: 'airport',
      name: 'Riverside International',
      line: 'Check in, take your shoes off. You have no shoes. Proceed.',
      status: 'available',
      plot: 'airport',
      picture: 'airport',
      tall: 'airport-tall',
      alt: 'The departures hall with raccoons queueing at check-in',
      things: ['Desks, security and the gate', 'A real flight, in a real seat'],
    },
    {
      id: 'gull-point',
      name: 'Gull Point',
      line: 'One flight away. It has never snowed here and they will tell you so.',
      status: 'available',
      plot: 'gull-point',
      picture: 'coast',
      tall: 'coast-tall',
      alt: 'The beach at Gull Point with raccoons on the sand',
      things: ['Sand, a kiosk and a tram', 'A sunburn that comes home with you'],
    },
    {
      id: 'homes',
      name: 'Better homes',
      line: 'A studio by the river, a glass house, a family stair. Look round. Sigh.',
      status: 'available',
      plot: 'homes',
      picture: 'home',
      tall: 'home-tall',
      alt: 'The living room of a bright house with a fire and a long table',
      things: ['Tern House, twelfth floor', 'Two houses on Fern Close'],
    },
    {
      id: 'station',
      name: 'Riverside Central',
      line: 'The trains already run. The grand hall is still having its hall put in.',
      status: 'building',
      plot: 'station',
      picture: 'station',
      tall: 'station-tall',
      alt: 'A train standing at a platform in Riverside Central',
      things: ['You can ride the train today', 'You cannot loiter on the platform yet'],
    },
    {
      id: 'mall',
      name: 'The mall',
      line: 'Three floors, two escalators and one raccoon going the wrong way.',
      status: 'building',
      plot: 'mall',
      picture: 'mall',
      tall: 'mall-tall',
      alt: 'The atrium of the mall with trees, balconies and an escalator',
      things: ['Shops round a glass atrium', 'A food court with nowhere to sit'],
    },
    {
      id: 'lampside',
      name: 'Lampside',
      line: 'A whole district of bad decisions, lit beautifully.',
      status: 'building',
      plot: 'lampside',
      picture: 'lampside',
      tall: 'lampside-tall',
      alt: 'A wet street in Lampside at night under lit signs',
      things: ['Bars, a late lane, a queue at the door'],
    },
    {
      id: 'park',
      name: 'The Green',
      line: 'Grass, water and half the city pretending to jog.',
      status: 'building',
      plot: 'park',
      picture: 'park',
      tall: 'park-tall',
      alt: 'Raccoons on the lawns of a park by the water',
      things: ['Lawns, benches and a lake'],
    },
  ] as readonly Place[],
} as const;

export interface TraitDef {
  readonly id: 'tidiness' | 'temper' | 'appetite' | 'work' | 'fun';
  readonly label: string;
}

export const CHARACTERS = {
  title: 'These are your flatmates. Sorry.',
  lede: 'Push the queue along. They will not like it.',
  queue: 'The raccoons, in a queue. Drag it, or use the arrows.',
  previous: 'Previous raccoon',
  next: 'Next raccoon',
  playable: 'You can be this one',
  inCity: 'You will meet this one',
  flatmate: 'Lives in 3B',
  poke: 'Poke',
  traits: 'Living with this one',
  all: 'See everybody',
  moveIn: 'Move in as',
  yours: 'This is you now',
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
  /** Where its subject stands across the frame, for the upright cut. */
  readonly at: string;
}

export const GAMEPLAY = {
  title: 'Nobody told them they were being filmed.',
  lede: 'The game, running. No trailer tricks.',
  reel: 'Clips from the game. Swipe or use the arrows.',
  previous: 'Previous clip',
  next: 'Next clip',
  pause: 'Pause the clips',
  play: 'Play the clips',
  clips: [
    {
      id: 'door',
      title: 'Outside number 14',
      line: 'Four flatmates. One key. Guess who has it.',
      at: '50%',
    },
    {
      id: 'flat',
      title: 'House meeting',
      line: 'Nobody called it. Everybody came.',
      at: '40%',
    },
    {
      id: 'check-in',
      title: 'The queue at check-in',
      line: 'Four raccoons, no passports, one basketball.',
      at: '36%',
    },
    {
      id: 'gate',
      title: 'Gate one',
      line: 'It was his protein bar. It was in your pocket.',
      at: '42%',
    },
    {
      id: 'take-off',
      title: 'Take-off',
      line: 'Seat belts on. Shoes were never on.',
      at: '46%',
    },
    {
      id: 'kiosk',
      title: 'The Salty Gull',
      line: 'Three stools, one ice cream, no change.',
      at: '52%',
    },
    {
      id: 'club',
      title: 'The Deep End',
      line: 'They drained the pool. Nobody left.',
      at: '30%',
    },
  ] satisfies readonly Clip[],
} as const;
