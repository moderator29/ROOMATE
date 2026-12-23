/**
 * The words the one-panel creator uses.
 *
 * The shell's copy table owns the lines that were there before this screen
 * was rebuilt; these are the ones the board added — the row labels, the
 * stepper arrows and the dice. They live in content, not in the screen, so
 * the panel can be translated with everything else.
 */

export const CREATE_COPY = {
  /** The screen's name, read out for the row of steps. */
  banner: 'Make your raccoon',
  rowName: 'Name',
  rowRaccoon: 'Raccoon',
  rowPersonality: 'Personality',
  /** The one question a new player is asked before the flat. */
  whoMovesIn: 'Who is moving in?',
  /** The dice beside the name field. */
  rollName: 'Roll a name',
  start: 'Move in',
  /** The key that rolls a whole raccoon. */
  surprise: 'Surprise me',
  nameHint: 'What the flat will call you.',
  /** The rows of choices, one word each. */
  steps: { who: 'Who', name: 'Name', look: 'Look', vibe: 'Vibe' },
  /**
   * A face tile holds one line. A name too long for it is said short there;
   * the full name is set wide under the stage the moment he is picked.
   */
  tileNames: { cryptodegen: 'Degen', rider: 'Rider', nurse: 'Nurse' } as Readonly<
    Record<string, string>
  >,
} as const;
