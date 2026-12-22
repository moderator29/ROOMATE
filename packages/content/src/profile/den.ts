/**
 * The Den: the profile and settings tree, as data.
 *
 * Every row of every settings screen is described here, and the screen
 * renders the description. Three reasons it is built that way:
 *
 * - One place says what the game can be told to do, so a setting cannot
 *   exist on a phone and be missing on a tablet.
 * - Search across settings is free: it is a filter over an array.
 * - A row's words, its kind and its order are content, which is where
 *   CLAUDE.md puts tuning. No screen hard-codes a label.
 *
 * Names here follow `docs/world/NAMING.md`. The profile is **the Den**, the
 * wallet is **the Jar**, saving is **the Stash**, the history is **the
 * Trail**, the nightly card is **Lights Out**. Those are ours.
 */

/** What a row does when it is touched. */
export type RowKind =
  /** On or off. */
  | 'switch'
  /** One of a few named choices. */
  | 'choice'
  /** Goes somewhere: another screen, a sheet. */
  | 'open'
  /** Does something once, now. */
  | 'do'
  /** Says something. Not touchable. */
  | 'read';

/** How careful the screen should be with a row. */
export type RowWeight =
  /** Ordinary. */
  | 'plain'
  /** Asks before it happens. */
  | 'asks'
  /** Cannot be undone. Red, and asks twice. */
  | 'grave';

export interface DenRow {
  readonly id: string;
  /** Four words at most. It is a row. */
  readonly label: string;
  /** One line of help under it, when the label cannot carry it alone. */
  readonly hint?: string;
  readonly kind: RowKind;
  readonly weight?: RowWeight;
  /** For a `choice`: the options, in order, first being the default. */
  readonly options?: readonly { readonly id: string; readonly label: string }[];
  /** For an `open`: where it goes. A screen name the router knows. */
  readonly goes?: string;
  /**
   * For a `read`: which fact it shows.
   *
   * The screen resolves it — a version comes from the build, not from
   * content — but the row still has to say which one, or it is a label with
   * nothing beside it.
   */
  readonly reads?: 'version' | 'handle' | 'daysPlayed' | 'level';
}

export interface DenSection {
  readonly id: string;
  readonly title: string;
  /** One line under the heading, where the group needs explaining. */
  readonly note?: string;
  readonly rows: readonly DenRow[];
}

/**
 * The whole tree.
 *
 * Order is deliberate: who you are, then how it looks and sounds, then how
 * it plays, then who may reach you, then the paperwork, then the things that
 * cannot be undone, last and furthest from a thumb.
 */
export const DEN: readonly DenSection[] = [
  {
    id: 'you',
    title: 'You',
    rows: [
      {
        id: 'username',
        label: 'Your handle',
        hint: 'The name other players know you by.',
        kind: 'open',
        goes: 'handle',
      },
      {
        id: 'look',
        label: 'Your look',
        hint: 'Fur, face and what you are wearing.',
        kind: 'open',
        goes: 'wardrobe',
      },
      {
        id: 'spin',
        label: 'Who you were dealt',
        hint: 'Your spin, the odds, and the whole cast.',
        kind: 'open',
        goes: 'spin',
      },
      {
        id: 'about',
        label: 'A line about you',
        hint: 'Twelve words. Everyone sees it.',
        kind: 'open',
        goes: 'blurb',
      },
      {
        id: 'den-book',
        label: 'The den book',
        hint: 'Who came before, and what they left you.',
        kind: 'open',
        goes: 'denbook',
      },
    ],
  },
  {
    id: 'money',
    title: 'Money',
    rows: [
      {
        id: 'jar',
        label: 'The Jar',
        hint: 'Your coins, and what they did.',
        kind: 'open',
        goes: 'jar',
      },
      {
        id: 'trail',
        label: 'The Trail',
        hint: 'Every coin in and out, by day.',
        kind: 'open',
        goes: 'trail',
      },
      {
        id: 'stash',
        label: 'The Stash',
        hint: 'Coins put somewhere you cannot spend them.',
        kind: 'open',
        goes: 'stash',
      },
      {
        id: 'standing',
        label: 'Standing jobs',
        hint: 'Rent and anything else that repeats.',
        kind: 'open',
        goes: 'standing',
      },
      {
        id: 'papers',
        label: 'Papers',
        hint: 'What you are allowed to do, on paper.',
        kind: 'open',
        goes: 'papers',
      },
    ],
  },
  {
    id: 'look',
    title: 'Look and sound',
    rows: [
      {
        id: 'textSize',
        label: 'Text size',
        kind: 'choice',
        // These ids are the ones the save file accepts
        // (`TEXT_SIZES` in `apps/client/src/state/profile.ts`). A row that
        // offered its own spelling wrote a value the schema rejected, and
        // the player's choice silently did not stick.
        options: [
          { id: 'regular', label: 'Normal' },
          { id: 'large', label: 'Large' },
          { id: 'larger', label: 'Largest' },
        ],
      },
      { id: 'music', label: 'Music', kind: 'switch' },
      { id: 'sound', label: 'Sound', kind: 'switch' },
      {
        id: 'haptics',
        label: 'Buzz on touch',
        hint: 'A small kick when something lands.',
        kind: 'switch',
      },
      {
        id: 'reducedMotion',
        label: 'Less movement',
        hint: 'Fewer camera pushes and eases.',
        kind: 'switch',
      },
      { id: 'nameplates', label: 'Names over heads', kind: 'switch' },
    ],
  },
  {
    id: 'controls',
    title: 'Controls',
    rows: [
      {
        id: 'stickMode',
        label: 'Movement stick',
        hint: 'Off still works. You just never see it.',
        kind: 'choice',
        options: [
          { id: 'move', label: 'Move' },
          { id: 'fixed', label: 'Fixed' },
          { id: 'off', label: 'Off' },
        ],
      },
      {
        id: 'stickSide',
        label: 'Stick side',
        hint: 'Which thumb walks.',
        kind: 'choice',
        options: [
          { id: 'left', label: 'Left' },
          { id: 'right', label: 'Right' },
        ],
      },
      {
        id: 'stickSize',
        label: 'Stick size',
        kind: 'choice',
        options: [
          { id: 'medium', label: 'Medium' },
          { id: 'small', label: 'Small' },
          { id: 'large', label: 'Large' },
        ],
      },
      {
        id: 'stickFeel',
        label: 'Stick sensitivity',
        hint: 'Quick runs from a shorter push.',
        kind: 'choice',
        options: [
          { id: 'even', label: 'Normal' },
          { id: 'gentle', label: 'Gentle' },
          { id: 'quick', label: 'Quick' },
        ],
      },
      {
        id: 'stickLook',
        label: 'Stick strength',
        hint: 'How strong it looks over the room.',
        kind: 'choice',
        options: [
          { id: 'clear', label: 'Normal' },
          { id: 'faint', label: 'Faint' },
          { id: 'bold', label: 'Strong' },
        ],
      },
    ],
  },
  {
    id: 'playing',
    title: 'Playing',
    rows: [
      {
        id: 'quality',
        label: 'Picture',
        hint: 'Drop it if the game feels heavy on this phone.',
        kind: 'choice',
        // `GRAPHICS_QUALITIES` in `apps/client/src/state/profile.ts`.
        options: [
          { id: 'auto', label: 'Decide for me' },
          { id: 'high', label: 'Sharp' },
          { id: 'medium', label: 'Even' },
          { id: 'low', label: 'Smooth' },
        ],
      },
      {
        id: 'lightsOut',
        label: 'Lights Out card',
        hint: 'A card at the end of each day.',
        kind: 'switch',
      },
      {
        id: 'hints',
        label: 'Show the hints again',
        hint: 'The two lines that teach the stick and the button.',
        kind: 'do',
      },
    ],
  },
  {
    /*
     * Nosy, the helper (`docs/design/COPILOT.md` §8). The rows and their
     * defaults are Lane 24's; the Den only draws them, and draws the
     * section only while Nosy is in the game.
     */
    id: 'nosy',
    title: 'Nosy',
    note: 'What the helper may read to answer you.',
    rows: [
      {
        id: 'nosyHints',
        label: 'Hints',
        hint: 'A quiet line when something is worth knowing.',
        kind: 'switch',
      },
      {
        id: 'nosyPlace',
        label: 'Use where I am',
        hint: 'For "near me" answers and ideas.',
        kind: 'switch',
      },
      {
        id: 'nosyMoney',
        label: 'Use my money',
        hint: 'Off: money answers stay general.',
        kind: 'switch',
      },
      {
        id: 'nosyWork',
        label: 'Use my work',
        hint: 'Shifts, papers and level, for job answers.',
        kind: 'switch',
      },
      {
        id: 'nosySmarter',
        label: 'Smarter answers',
        hint: 'Sends your question to our server to answer.',
        kind: 'switch',
      },
      {
        id: 'nosyHistory',
        label: 'Keep history',
        hint: 'Off: every chat starts clean.',
        kind: 'switch',
      },
      { id: 'nosyClear', label: 'Clear history', kind: 'do', weight: 'asks' },
    ],
  },
  {
    id: 'others',
    title: 'Other players',
    note: 'Nothing here costs coins, and nothing here is permanent except a block.',
    rows: [
      {
        id: 'whoCanSend',
        label: 'Who may send you coins',
        kind: 'choice',
        options: [
          { id: 'anyone', label: 'Anyone' },
          { id: 'friends', label: 'Friends only' },
          { id: 'nobody', label: 'Nobody' },
        ],
      },
      {
        id: 'whoCanAsk',
        label: 'Who may ask for coins',
        kind: 'choice',
        options: [
          { id: 'friends', label: 'Friends only' },
          { id: 'anyone', label: 'Anyone' },
          { id: 'nobody', label: 'Nobody' },
        ],
      },
      { id: 'blocked', label: 'Blocked players', kind: 'open', goes: 'blocked' },
      {
        id: 'safety',
        label: 'Keeping your coins',
        hint: 'How to spot somebody after them.',
        kind: 'open',
        goes: 'safety',
      },
    ],
  },
  {
    id: 'house',
    title: 'The flat',
    rows: [
      {
        id: 'mileposts',
        label: 'Mileposts',
        hint: 'How far you have come.',
        kind: 'open',
        goes: 'mileposts',
      },
      {
        id: 'whatsNew',
        label: 'What changed',
        hint: 'What we added since you last looked.',
        kind: 'open',
        goes: 'whatsnew',
      },
      { id: 'credits', label: 'Who made this', kind: 'open', goes: 'credits' },
      { id: 'version', label: 'Version', kind: 'read', reads: 'version' },
    ],
  },
  {
    id: 'careful',
    title: 'Careful',
    rows: [
      { id: 'signOut', label: 'Sign out', kind: 'do', weight: 'asks' },
      {
        id: 'wipe',
        label: 'Start again',
        hint: 'Deletes this raccoon and everything they own.',
        kind: 'do',
        weight: 'grave',
      },
    ],
  },
];

/** One section by id. */
export function denSection(id: string): DenSection | undefined {
  return DEN.find((section) => section.id === id);
}

/** One row by id, wherever it is. */
export function denRow(id: string): DenRow | undefined {
  for (const section of DEN) {
    const row = section.rows.find((candidate) => candidate.id === id);
    if (row !== undefined) return row;
  }
  return undefined;
}

/** Every row, flat, for a search box over the settings. */
export function denRows(): readonly DenRow[] {
  return DEN.flatMap((section) => section.rows);
}

/** Rows whose label or hint mentions this, for that search box. */
export function searchDen(query: string): readonly DenRow[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [];
  return denRows().filter(
    (row) =>
      row.label.toLowerCase().includes(needle) || (row.hint ?? '').toLowerCase().includes(needle),
  );
}

/** A choice row's default: the first option. */
export function defaultChoice(id: string): string | undefined {
  return denRow(id)?.options?.[0]?.id;
}
