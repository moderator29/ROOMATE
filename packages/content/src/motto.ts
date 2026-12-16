/**
 * The motto (DECISIONS, 15 December: the motto lives in the frontend and in
 * the flow).
 *
 * "Slow is smooth. Smooth is fast. But living with these raccoons is never
 * smooth!" It closes the founder's comedy library, and it is the game's
 * comic engine in one line: the calm is the player's, the chaos is the
 * raccoons'. The interface says it in a handful of places on purpose, never
 * as wallpaper:
 *
 *  - the title, in two beats (calm, then the chaos landing);
 *  - loading, which is calm and says only the first half;
 *  - the "Never smooth." stamp, when a comedy beat breaks the calm;
 *  - the sign-off on the end of the day and on a shared clip;
 *  - the foot of the pause sheet and of Settings, in small type.
 *
 * The whole motto runs to fourteen words, past the twelve a line may carry,
 * so it is always set as its two halves, never as one line.
 */

export const MOTTO = {
  /** The first half: the player's calm. */
  calm: 'Slow is smooth. Smooth is fast.',
  /** The second half: the raccoons' answer to it. */
  chaos: 'But living with these raccoons is never smooth!',
  /** The motto's last words, stamped when a comedy beat breaks the calm. */
  stamp: 'Never smooth.',
} as const;

/**
 * Loading is the calm half of the motto, so what turns under it is calm
 * too: plain good sense about flat life, in the game's dry voice, with the
 * wink left to the raccoons. The first seven are the founder's own brand
 * lines (identity prompt, 10 December), which used to be the front door's
 * loading tips; the rest are written to sit beside them. Twelve words or
 * fewer, no figures, no money marks, nothing untrue of the game as it ships.
 */
export const CALM_LINES: readonly string[] = [
  'A little planning goes a long way.',
  'Handle today before tomorrow handles you.',
  "The rent doesn't care about your excuses.",
  'Good plans. Questionable roommates.',
  'Small decisions. Big consequences.',
  'You had a plan. The raccoon had other ideas.',
  'Not every shortcut is actually shorter.',
  'Rent first. Snacks second. Drama whenever.',
  'Tidy as you go. Future you says thanks.',
  'One chore at a time. The sink can wait.',
  'Check the fridge before you blame anyone.',
  'Kettle on. Shoes off. Breathe.',
  /* The one line that is not calm: the twist, so a long wait gets the joke. */
  MOTTO.chaos,
];

/** The motto's clock. Milliseconds. */
export const MOTTO_TIMING = {
  /** On the title: from the calm half landing to the chaos half. */
  titleChaosBeatMs: 1100,
  /** Every clip ends on the motto, held this long. */
  clipEndCardMs: 1500,
  /** The first-run beat: the calm, the twist, the raccoon, then the title. */
  introMottoMs: 4600,
  /** How long a calm line stays on a loading card before the next. */
  calmLineMs: 3200,
  /** How long the stamp holds before it eases away. */
  stampHoldMs: 1900,
  /** The least time between two stamps: rare, so it stays special. */
  stampGapMs: 240_000,
  /** And at most this many in one visit, however long the visit. */
  stampsPerVisit: 3,
} as const;
