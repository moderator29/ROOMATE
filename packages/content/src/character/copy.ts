/**
 * The words the one-panel creator uses.
 *
 * The shell's copy table owns the lines that were there before this screen
 * was rebuilt; these are the ones the board added — the row labels, the
 * stepper arrows and the dice. They live in content, not in the screen, so
 * the panel can be translated with everything else.
 */

export const CREATE_COPY = {
  /** The ribbon across the top of the panel. */
  banner: 'Create your raccoon',
  rowName: 'Name',
  rowRaccoon: 'Raccoon',
  rowStyle: 'Style',
  rowBottoms: 'Bottoms',
  rowAccessories: 'Accessories',
  rowPersonality: 'Personality',
  rowBuild: 'Build',
  /** The dice beside the name field. */
  rollName: 'Roll a name',
  /** The two arrows on every stepper, with the row's own label filled in. */
  stepBack: 'Previous {row}',
  stepOn: 'Next {row}',
  start: 'Start game',
  /** Several accessories on, named by the first: "Cap and 2 more". */
  andMore: '{first} and {n} more',
  /** Said once, under the hero, so the turntable is known to be draggable. */
  turnHint: 'Drag to turn',
} as const;
