/** True for a player who has asked for less motion: a stage then holds still. */
export const CALM =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
