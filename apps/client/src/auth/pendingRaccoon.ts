/**
 * The raccoon a visitor picked on the landing page, carried into the game.
 *
 * The landing page calls `rememberRaccoonChoice` when somebody picks one.
 * Sign-up sends it with the code (`flow.ts`), so it is kept on the account
 * itself and follows the player to any device; the game applies it the
 * first time the player arrives (`applyAccountRaccoon` in `AccountGate`).
 * The stored choice is cleared once the account has it.
 */

import { characterIdSchema, type CharacterId } from '@roomate/shared';

const KEY = 'roomate.pending.raccoon';

/** Called by the landing page's picker. */
export function rememberRaccoonChoice(id: CharacterId): void {
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    /* Storage refused: the player picks again in the game. */
  }
}

/** The picked raccoon, if a valid one is waiting. */
export function pendingRaccoon(): CharacterId | null {
  try {
    const parsed = characterIdSchema.safeParse(window.localStorage.getItem(KEY));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function clearPendingRaccoon(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* Nothing to clear. */
  }
}
