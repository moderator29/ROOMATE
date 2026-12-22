/** The numbers and the words every small game shares. */
export const GAME_KIT = {
  ticksPerSecond: 60,
  /** The hand's place is read once in this many ticks. */
  readEvery: 3,
  /** The hand's place is a whole number from minus this to this. */
  handSteps: 100,
  /** Pixels of thumb from the middle to the end: a comfortable half-swing. */
  thumbReach: 130,
  /** Where one thumb does two things, a touch this short and this still is a tap. */
  tap: { seconds: 0.2, pixels: 10 },
  /** Seconds a word stands over the game. */
  popSeconds: 0.9,
  /** Seconds a line about how it is going stays up. */
  lineSeconds: 2.3,
} as const;

export const GAME_KIT_COPY = {
  leave: 'Walk out',
  carryOn: 'Carry on',
  pause: 'Pause',
  best: 'Your best',
  newBest: 'New best',
  again: 'Go again',
} as const;
