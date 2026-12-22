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
  rowAccessories: 'Accessories',
  rowPersonality: 'Personality',
  rowBuild: 'Build',
  /** The dice beside the name field. */
  rollName: 'Roll a name',
  start: 'Move in',
  /** The key that rolls a whole raccoon. */
  surprise: 'Surprise me',
  nameHint: 'What the flat will call you.',
  /** The four rows of choices, one word each. */
  steps: { who: 'Who', name: 'Name', look: 'Look', vibe: 'Vibe' },
} as const;
