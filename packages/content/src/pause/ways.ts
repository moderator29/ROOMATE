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
      { id: 'jar', label: 'The Jar', icon: 'jar' },
      { id: 'trail', label: 'The Trail', icon: 'trail' },
      { id: 'stash', label: 'The Stash', icon: 'stash' },
      { id: 'papers', label: 'Papers', icon: 'papers' },
    ],
  },
  {
    id: 'day',
    title: 'The day',
    note: 'Earning it, eating it, and how you are holding up.',
    ways: [
      { id: 'work', label: 'Work', icon: 'work' },
      { id: 'larder', label: 'Larder', icon: 'larder' },
      { id: 'life', label: 'Life', icon: 'life' },
      { id: 'events', label: 'Events', icon: 'events' },
    ],
  },
  {
    id: 'out',
    title: 'Out',
    note: 'Leaving the flat, getting across town, spending it.',
    ways: [
      { id: 'map', label: 'Map', icon: 'map' },
      { id: 'kerb', label: 'The Kerb', icon: 'kerb' },
      { id: 'shop', label: 'Shop', icon: 'shop' },
    ],
  },
  {
    id: 'you',
    title: 'You',
    note: 'Who this raccoon is, and how the week has gone.',
    ways: [
      { id: 'den', label: 'The Den', icon: 'den' },
      { id: 'bag', label: 'Bag', icon: 'bag' },
      { id: 'wardrobe', label: 'Wardrobe', icon: 'wardrobe' },
      { id: 'mileposts', label: 'Mileposts', icon: 'mileposts' },
      { id: 'badges', label: 'Badges', icon: 'badges' },
      { id: 'stats', label: 'Stats', icon: 'stats' },
      { id: 'flat', label: 'The Flat', icon: 'flat' },
      { id: 'ranks', label: 'Ranks', icon: 'ranks' },
    ],
  },
];
