/**
 * The people behind the counters.
 *
 * A venue with nobody in it is a vending machine with a roof. The world
 * directive's test for a place is that you can walk in, do a thing and come
 * out changed, and half of what changes is that somebody spoke to you — so
 * every venue has a keeper with a name, a look and lines in the game's own
 * voice.
 *
 * The lines are **written, never generated**, the same rule
 * `packages/content/src/speech.ts` keeps for the flat: twelve words or
 * fewer, plain, dry, and three of each mood so nobody hears the same
 * sentence twice running. `personality` is a `PersonalityId` out of
 * `personalities.ts`, so a keeper is assembled from the systems that already
 * exist rather than a parallel cast.
 *
 * Nothing here names a country, a dish, a brand or a real place. A keeper is
 * a raccoon with a stall, and that reads the same everywhere.
 */

import type { PersonalityId } from '../personalities.js';

export interface KeeperLook {
  /** Flat Lambert colours, matching the flat's material language. */
  readonly fur: string;
  readonly outfit: string;
  readonly trim: string;
}

export interface KeeperDef {
  readonly id: string;
  /** One word. It goes on a chip above a counter. */
  readonly name: string;
  readonly personality: PersonalityId;
  readonly look: KeeperLook;
  readonly lines: {
    readonly greeting: readonly [string, string, string, ...string[]];
    readonly haggle: readonly [string, string, string, ...string[]];
    readonly farewell: readonly [string, string, string, ...string[]];
  };
}

export const KEEPERS = {
  pell: {
    id: 'pell',
    name: 'Pell',
    personality: 'hustler',
    look: { fur: '#8d7f72', outfit: '#c86f52', trim: '#e4dccb' },
    lines: {
      greeting: [
        'Early price. The afternoon price is worse.',
        'Crates came in at dawn. Nothing here is old.',
        'Cheapest in the district. I will not be arguing it.',
      ],
      haggle: [
        'The price is the price. The walk was your discount.',
        'I have heard that one. Still no.',
        'Haggle at the corner shop. See how that goes.',
      ],
      farewell: [
        'Mind the crates on your way out.',
        'Be back before four or be back hungry.',
        'Go on then. Next.',
      ],
    },
  },

  mirek: {
    id: 'mirek',
    name: 'Mirek',
    personality: 'nightowl',
    look: { fur: '#6f655c', outfit: '#4e6470', trim: '#e0a53f' },
    lines: {
      greeting: [
        'Open late, priced late. You knew that coming in.',
        'Everything is on that shelf. Nothing is behind this one.',
        'You could have walked to the market. You did not.',
      ],
      haggle: [
        'I do not haggle. I just stay open.',
        'Your discount is the market, and it shuts at four.',
        'No. But I am still here at eleven.',
      ],
      farewell: [
        'The door sticks. Pull it, do not shove it.',
        'See you at some unreasonable hour.',
        'Mind the step.',
      ],
    },
  },

  orla: {
    id: 'orla',
    name: 'Orla',
    personality: 'chill',
    look: { fur: '#9a8a78', outfit: '#6f9f8c', trim: '#e2d6c2' },
    lines: {
      greeting: [
        'Take your time. The crates are not going anywhere.',
        'Everything on the shelves is on the shelves.',
        'Baskets by the door, if your arms give out.',
      ],
      haggle: [
        'I price it once and then I forget about it.',
        'No haggling. It makes the afternoon long.',
        'That is the price. I like it. It is fine.',
      ],
      farewell: ['Mind the crate by the door.', 'Come back when the bag is empty.', 'Go well.'],
    },
  },

  tam: {
    id: 'tam',
    name: 'Tam',
    personality: 'messy',
    look: { fur: '#7d6a58', outfit: '#b8577f', trim: '#e4dccb' },
    lines: {
      greeting: [
        'Everything here fits somebody. Possibly you.',
        'Second hand, honestly priced, mostly clean.',
        'Try it on. The mirror is behind the coats.',
      ],
      haggle: [
        'I am already losing on that one.',
        'No. But the opinion is free.',
        'That is the price of looking like that.',
      ],
      farewell: [
        'Wear it badly. That is the whole point.',
        'Fold it or do not. Not my business.',
        'Go on. You look fine.',
      ],
    },
  },

  bruno: {
    id: 'bruno',
    name: 'Bruno',
    personality: 'hustler',
    look: { fur: '#8a7462', outfit: '#e0a53f', trim: '#5f6b63' },
    lines: {
      greeting: [
        'If it is broken, I sell the thing that fixes it.',
        'Tools on the left, buckets on the right.',
        'Whatever you dropped, I have the replacement.',
      ],
      haggle: [
        'That price has a hammer behind it.',
        'No. It is cheaper than doing the job twice.',
        'Ask me again when it breaks.',
      ],
      farewell: [
        'Do not lose the small one. Everybody loses the small one.',
        'Right. Off you go, builder.',
        'Bring it back if it bends.',
      ],
    },
  },

  noor: {
    id: 'noor',
    name: 'Noor',
    personality: 'chill',
    look: { fur: '#6f6257', outfit: '#8aa8c4', trim: '#d9cdbc' },
    lines: {
      greeting: [
        'Sit on anything. That is what it is for.',
        'Nothing in here is cheap. Everything in here lasts.',
        'The lamps are on so you can see the lamps.',
      ],
      haggle: [
        'This is a showroom, not a market stall.',
        'The price holds. So does the sofa.',
        'No. Come back when the jar is fuller.',
      ],
      farewell: [
        'Measure the corner before you carry it home.',
        'It will not fit in the lift. Nothing ever does.',
        'Mind the doorway.',
      ],
    },
  },
  /** The forecourt on the Row. Sells wheels, and has heard every story. */
  dace: {
    id: 'dace',
    name: 'Dace',
    personality: 'chill',
    look: { fur: '#6f6257', outfit: '#4e6470', trim: '#d9cdbc' },
    lines: {
      greeting: [
        'Everything here runs. Some of it runs quietly.',
        'Start with the bicycle. Most people do.',
        'Have a look. Nothing on this yard bites.',
      ],
      haggle: [
        'The price is on it. It stays on it.',
        'I can wait. The price can wait with me.',
        'Come back with the coins and we will be friends.',
      ],
      farewell: [
        'It is at your kerb before you are.',
        'Mind the first corner. Everyone forgets the first corner.',
        'Bring it back when it stops. Not before.',
      ],
    },
  },

  /**
   * The three who keep the stalls on the Row's own frontage.
   *
   * The market hall has had one keeper since the retail layer was written,
   * and the four counters in front of it had none: the crowd queued at
   * empty tables, which is the single loudest reason
   * `docs/screens/street/day-market-stalls-844x390.jpg` reads as a
   * screensaver rather than a market. Reference lesson 4 — several
   * different things happening at once — starts with somebody being behind
   * each counter. Pell moves out of the hall doorway onto his own crates;
   * these three are the rest of the row.
   */

  /** The coffee cart, two steps from the hall door. Fast, dry, unbothered. */
  juno: {
    id: 'juno',
    name: 'Juno',
    personality: 'hustler',
    look: { fur: '#8a7a6b', outfit: '#3f6b63', trim: '#efe3cc' },
    lines: {
      greeting: [
        'Cart is hot. Queue is short. Make your mind up.',
        'One size. One strength. One price.',
        'You look like you slept badly. I can help.',
      ],
      haggle: [
        'For that money I will think about it. No.',
        'The cart does not argue before noon.',
        'It is already the cheapest thing you will drink today.',
      ],
      farewell: [
        'Do not run with it. They always run with it.',
        'Cup back on the cart when you are done.',
        'Go on. Next.',
      ],
    },
  },

  /** The household stall: buckets, gloves, a plant nobody has bought. */
  rask: {
    id: 'rask',
    name: 'Rask',
    personality: 'chill',
    look: { fur: '#766a5f', outfit: '#8d6f9c', trim: '#ded2c0' },
    lines: {
      greeting: [
        'Everything on this table cleans something.',
        'Gloves on the left. Trouble on the right.',
        'If it is for the kitchen, I have it twice.',
      ],
      haggle: [
        'It is a bucket. There is no deal inside a bucket.',
        'I have priced it against the shop. You are welcome.',
        'No. But I will throw in the advice.',
      ],
      farewell: [
        'Wash it before you use it. Everyone forgets.',
        'Bring it back if it leaks. It will not leak.',
        'Mind the step down off the kerb.',
      ],
    },
  },

  /** The second-hand table. Has met everything on it before. */
  vell: {
    id: 'vell',
    name: 'Vell',
    personality: 'nightowl',
    look: { fur: '#6b6056', outfit: '#a9623f', trim: '#d8cab4' },
    lines: {
      greeting: [
        'All of it worked this morning. Most of it still does.',
        'Pick it up. It does not mind being picked up.',
        'Somebody loved that once. Could be you next.',
      ],
      haggle: [
        'It is second hand. That was the haggle.',
        'Round numbers only. I am tired.',
        'Try me again at four. I get softer.',
      ],
      farewell: [
        'No refunds, but I will listen to the story.',
        'It is yours now. Be kind to it.',
        'Mind how you carry that.',
      ],
    },
  },
} as const satisfies Record<string, KeeperDef>;

export type KeeperId = keyof typeof KEEPERS;
