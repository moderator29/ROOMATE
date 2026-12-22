/**
 * Eight in the evening: Number 14, from across the road. Every window can be
 * tapped, and answers. Who is in is the building's own record: the four of
 * 3B are home at this hour, 3A is in and has never been seen, the Night
 * Nurse in 3C is on a shift, and 5C has a dog that answers for everybody
 * (`packages/content/src/building/neighbours.ts`).
 */

import type { CharacterId } from '@roomate/content';

/** Somebody at a window, or whatever is there instead. */
export interface Caller {
  /** Nobody, where nobody has ever been seen. */
  readonly who?: CharacterId;
  readonly line: string;
}

export interface NightWindow {
  /** Which window: floors up from the street, and windows along from the left. */
  readonly floor: number;
  readonly along: number;
  readonly lit: boolean;
  /** Seen close to, in this window's own photograph. A second look finds the next caller. */
  readonly close?: '3b-left' | '3b-right' | '3a' | 'cat' | '5c';
  readonly plate?: string;
  readonly callers: readonly [Caller, ...Caller[]];
}

const says = (floor: number, along: number, lit: boolean, line: string): NightWindow => ({
  floor,
  along,
  lit,
  callers: [{ line }],
});

const WINDOWS: readonly NightWindow[] = [
  says(5, 0, true, 'Practising an apology. It is not going well.'),
  {
    floor: 5,
    along: 1,
    lit: true,
    close: 'cat',
    callers: [{ line: 'The cat does not live here. Nobody has liked to say.' }],
  },
  says(5, 2, false, 'Asleep.'),
  says(5, 3, false, 'Also asleep. Louder.'),
  {
    floor: 5,
    along: 4,
    lit: true,
    close: '5c',
    plate: 'Flat 5C',
    callers: [{ line: 'The dog has seen you. The dog is telling everybody.' }],
  },
  says(5, 5, false, 'Out. Allegedly.'),
  says(5, 6, true, 'Watering a plastic plant. With great care.'),
  says(4, 0, true, 'Looking for their glasses. Wearing them.'),
  says(4, 1, true, 'One sock on. Still hunting the other.'),
  says(4, 2, true, 'Blind half down. Nosy, but shy.'),
  says(4, 3, false, 'In. Hiding.'),
  says(4, 4, false, 'Asleep since six.'),
  says(4, 5, false, 'Nobody. Honestly.'),
  says(4, 6, false, 'Shh.'),
  says(3, 0, false, 'Empty. Or very tidy.'),
  {
    floor: 3,
    along: 1,
    lit: true,
    close: '3a',
    plate: 'Flat 3A',
    callers: [{ line: 'Somebody lives here. Only the plant has seen them.' }],
  },
  {
    floor: 3,
    along: 2,
    lit: true,
    close: '3b-left',
    plate: 'Flat 3B',
    callers: [
      { who: 'freeloader', line: 'He is naming the moth. He has narrowed it down to Moth.' },
      { who: 'billpayer', line: 'He turned the light off, to save money. Then on, to check.' },
    ],
  },
  {
    floor: 3,
    along: 3,
    lit: true,
    close: '3b-right',
    plate: 'Flat 3B',
    callers: [
      { who: 'bosslady', line: 'She can see you too. She has written down the time.' },
      { who: 'boss', line: 'He called a meeting. Only he came. He was late.' },
    ],
  },
  { floor: 3, along: 4, lit: false, plate: 'Flat 3C', callers: [{ line: 'On a shift.' }] },
  says(3, 5, false, 'Wrong window.'),
  says(3, 6, false, 'Flowers up. Owner, no.'),
  says(2, 0, false, 'The bulb went. In autumn.'),
  says(2, 1, false, 'Asleep. Until you.'),
  says(2, 2, false, 'Out. The plants are in charge.'),
  says(2, 3, true, 'Explaining the film to somebody asleep.'),
  says(2, 4, true, 'Reading. The same page since Tuesday.'),
  says(2, 5, false, 'Pretending to be out.'),
  says(2, 6, true, 'Talking to the plant. The plant started it.'),
  says(1, 0, false, 'Early start. Early finish.'),
  says(1, 1, true, 'Humming. Nobody knows which song.'),
  says(1, 2, false, 'Asleep in the chair.'),
  /* The lamp nobody explains. Leave it that way. */
  says(1, 3, false, 'A lamp.'),
  says(1, 4, true, 'Built a shelf. Four screws left over.'),
  says(1, 5, true, 'Counting sheep. Lost one.'),
  says(1, 6, true, 'Packing for a trip in March.'),
  says(0, 0, true, 'All you ever see is the parcels.'),
  says(0, 1, true, 'Sorting the post. It is not their post.'),
  says(0, 2, true, 'A very long goodbye. They live together.'),
  says(0, 4, true, 'Dinner for one. Two forks. Hopeful.'),
  says(0, 5, false, 'Storage. It sighed.'),
  says(0, 6, true, 'Writing a note about the noise. Loudly.'),
];

export const NIGHT = {
  title: 'Who is still up?',
  lede: 'Tap a window. Some tell the truth.',
  floors: [
    'Ground floor',
    'First floor',
    'Second floor',
    'Third floor',
    'Fourth floor',
    'Top floor',
  ],
  window: 'window',
  on: 'light on',
  off: 'dark',
  /** The way back across the road. */
  leave: 'Leave them to it',
  end: {
    where: 'Number 9, Fern Close',
    picture:
      'The Landlord alone at his kitchen table, under one lamp. A box of eggs is in front of him and the chair across from him is empty.',
    again: 'Lights back on',
  },
  windows: WINDOWS,
} as const;

/** A window's own name in the page. */
export const windowId = ({ floor, along }: NightWindow): string =>
  `${String(floor)}-${String(along)}`;
