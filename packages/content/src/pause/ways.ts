/**
 * The map of the game: every screen a player can be sent to, in groups.
 *
 * The game grew a screen at a time and nothing ever drew the whole shape of
 * it, so a player had to remember that the Larder was a kitchen and that the
 * Stash was inside the Jar. This is that shape, written down once.
 *
 * It says what the groups are and what is in them. It does not say what any
 * of it opens: `goes` is a name the client ties to a route, exactly as the
 * Den's tree and `denBindings.ts` are kept apart. A way nothing can answer
 * for yet is never drawn, so nothing here is a button with a hole behind it.
 *
 * Icons are named, never drawn: content holds no components.
 */

/** Which glyph the client draws beside a way. */
export type WayIcon =
  | 'jar'
  | 'trail'
  | 'stash'
  | 'papers'
  | 'work'
  | 'larder'
  | 'life'
  | 'events'
  | 'map'
  | 'kerb'
  | 'shop'
  | 'den'
  | 'mileposts'
  | 'bag'
  | 'wardrobe'
  | 'badges'
  | 'stats'
  | 'flat'
  | 'ranks';

export interface WayDef {
  /** Stable id, and the name the client binds to a route. */
  readonly id: string;
  /** One or two words, under the glyph. */
  readonly label: string;
  /**
   * What is behind this door, in one line.
   *
   * Pause is where a lost player finds out where they can go, and a grid of
   * one-word tiles does not tell them. The line says what the screen holds,
   * never what the game wants from them: twelve words or fewer, and true of
   * the screen as it is today rather than as it is meant to become.
   */
  readonly line: string;
  readonly icon: WayIcon;
}

export interface WayGroupDef {
  readonly id: string;
  /** The heading over the row of tiles. Two words at most. */
  readonly title: string;
  /** What this group is for, in one line. Twelve words or fewer. */
  readonly note: string;
  readonly ways: readonly WayDef[];
}

export const WAYS: readonly WayGroupDef[] = [
  {
    id: 'money',
    title: 'Money',
    note: 'What you have, what is owed, and what you can prove.',
    ways: [
      {
        id: 'jar',
        label: 'The Jar',
        line: 'Your coins, what you owe, and who owes you.',
        icon: 'jar',
      },
      {
        id: 'trail',
        label: 'The Trail',
        line: 'Every coin that moved, newest first.',
        icon: 'trail',
      },
      {
        id: 'stash',
        label: 'The Stash',
        line: 'What you have put by, and what it is for.',
        icon: 'stash',
      },
      {
        id: 'papers',
        label: 'Papers',
        line: 'What you hold on paper, and what you could get.',
        icon: 'papers',
      },
    ],
  },
  {
    id: 'day',
    title: 'The day',
    note: 'Earning it, eating it, and how you are holding up.',
    ways: [
      {
        id: 'work',
        label: 'Work',
        line: 'Shifts going, where they are, what each pays.',
        icon: 'work',
      },
      {
        id: 'larder',
        label: 'The Larder',
        line: 'What is in the kitchen, and what it makes.',
        icon: 'larder',
      },
      {
        id: 'life',
        label: 'Life',
        line: 'How you are holding up, and what would help.',
        icon: 'life',
      },
      {
        id: 'events',
        label: 'Events',
        line: 'The week ahead, your jobs, and what happened.',
        icon: 'events',
      },
    ],
  },
  {
    id: 'out',
    title: 'Out',
    note: 'Leaving the flat, getting across town, spending it.',
    ways: [
      { id: 'map', label: 'Map', line: 'Everywhere you can go, and the fare there.', icon: 'map' },
      { id: 'kerb', label: 'The Kerb', line: 'Stand at the kerb and hail a ride.', icon: 'kerb' },
      {
        id: 'shop',
        label: 'Shop',
        line: 'What is on the shelves, with the price on it.',
        icon: 'shop',
      },
    ],
  },
  {
    id: 'you',
    title: 'You',
    note: 'Who this raccoon is, and how the week has gone.',
    ways: [
      {
        id: 'den',
        label: 'The Den',
        line: 'Your name, your settings and who can reach you.',
        icon: 'den',
      },
      { id: 'bag', label: 'Bag', line: 'Everything this raccoon is carrying.', icon: 'bag' },
      {
        id: 'wardrobe',
        label: 'Wardrobe',
        line: 'What you have on, and what else you own.',
        icon: 'wardrobe',
      },
      {
        id: 'mileposts',
        label: 'Mileposts',
        line: 'The firsts behind you, and the ones ahead.',
        icon: 'mileposts',
      },
      {
        id: 'badges',
        label: 'Badges',
        line: 'What you have earned, and how close the rest is.',
        icon: 'badges',
      },
      {
        id: 'stats',
        label: 'Stats',
        line: 'Days survived, chores done, rent paid.',
        icon: 'stats',
      },
      {
        id: 'flat',
        label: 'Friends',
        line: 'Who you live with, and who else is about.',
        icon: 'flat',
      },
      {
        id: 'ranks',
        label: 'Ranks',
        line: 'How your week scored, against everyone else.',
        icon: 'ranks',
      },
    ],
  },
];
