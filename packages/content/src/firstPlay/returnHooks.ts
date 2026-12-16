/**
 * The reasons to come back tomorrow, strongest first. `returnHook` in
 * `packages/sim` shows one at the end of a session, read off the real state:
 * nothing here is invented to pull the player back.
 */

export const RETURN_HOOK_IDS = ['prank-waiting', 'rent-soon', 'streak', 'daily-gag'] as const;

export type ReturnHookId = (typeof RETURN_HOOK_IDS)[number];

export const RETURN_HOOKS = {
  /** Rent this many real days away or fewer is worth a line. */
  rentSoonDays: 2,
  /** A streak this long is worth saving even short of a milestone. */
  streakWorthSaving: 3,
} as const;
