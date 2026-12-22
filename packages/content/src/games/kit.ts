/** The numbers and the words every small game shares. */
export const GAME_KIT = {
  ticksPerSecond: 60,
  /** The hand's place is read once in this many ticks. */
  readEvery: 3,
  /** The hand's place is a whole number from minus this to this. */
  handSteps: 100,
  /**
   * Pixels of thumb from the middle to the end. A slide is a comfortable
   * half-swing; a stir goes all the way round, so its ring is as small as
   * the one drawn.
   */
  thumbReach: { slide: 130, stir: 62 },
  /** Seconds a word stands over the game. */
  popSeconds: 0.9,
  /** Seconds a line about how it is going stays up. */
  lineSeconds: 2.3,
} as const;

/** What a run is for. The purse says which before it starts; each is a way to play, none is a telling-off. */
export type PlayedFor = 'paid' | 'practice' | 'score-only';

export const GAME_KIT_COPY = {
  leave: 'Walk out',
  carryOn: 'Carry on',
  pause: 'Pause',
  best: 'Your best',
  newBest: 'New best',
  again: 'Go again',
  playedFor: {
    paid: 'Pays {wage}. Paid shifts left today: {left}',
    practice: 'Practice: half the experience. Left today: {left}',
    'score-only': 'Just for the score. Show off.',
  } satisfies Readonly<Record<PlayedFor, string>>,
} as const;
